"""帳號刪除要真的刪掉，公開 API 不可回傳使用者 Email。"""

import pytest
from sqlalchemy import text

from app import app, db
from extensions import limiter
from models import (AiQueryLog, BugReport, Cafes, ChatSession, CommunityPost,
                    PostComment, User)


@pytest.fixture
def client():
    app.config['TESTING'] = True
    limiter.enabled = False
    with app.app_context():
        assert db.engine.url.drivername.startswith('sqlite')
        db.create_all()
        db.session.add_all([
            User(id=1, email='a@example.test', name='小明'),
            User(id=2, email='b@example.test', name='小華'),
            User(id=3, email='admin@example.test', name='管理員', is_admin=True),
            Cafes(id=1, name='海邊咖啡'),
        ])
        db.session.commit()
        db.session.add(CommunityPost(id=1, user_id=1, cafe_id=1, rating=5, content='好喝'))
        db.session.commit()
        db.session.add_all([
            CommunityPost(id=2, user_id=1, content='轉發', original_post_id=1),
            PostComment(user_id=2, post_id=1, content='同意'),
            AiQueryLog(user_id=1, model_name='m'),
            BugReport(user_id=1, content='壞掉了'),
            ChatSession(user_id=1, title='t', messages=[]),
        ])
        db.session.commit()
        # SQLite 預設不檢查外鍵，MySQL 會；打開才抓得到刪除順序與漏刪
        db.session.execute(text('PRAGMA foreign_keys=ON'))
        assert db.session.execute(text('PRAGMA foreign_keys')).scalar() == 1
        db.session.commit()
    with app.test_client() as c:
        yield c
    with app.app_context():
        db.session.remove()
        db.session.execute(text('PRAGMA foreign_keys=OFF'))
        db.session.commit()
        db.drop_all()
    limiter.enabled = True


def _login(client, email):
    with client.session_transaction() as s:
        s['user_email'] = email


def _assert_user_one_gone():
    with app.app_context():
        assert db.session.get(User, 1) is None
        assert CommunityPost.query.count() == 0
        assert ChatSession.query.count() == 0
        assert BugReport.query.count() == 0
        # 用量紀錄保留給後台統計，但不再指向任何人
        assert [log.user_id for log in AiQueryLog.query.all()] == [None]


def test_delete_own_account(client):
    _login(client, 'a@example.test')
    r = client.post('/api/user/delete')
    assert r.status_code == 200 and r.get_json()['success']
    _assert_user_one_gone()


def test_admin_delete_user(client):
    _login(client, 'admin@example.test')
    assert client.delete('/api/admin/users/1').status_code == 200
    _assert_user_one_gone()


@pytest.mark.parametrize('email, method, url', [
    ('a@example.test', 'post', '/api/user/delete'),
    ('admin@example.test', 'delete', '/api/admin/users/1'),
])
def test_failed_delete_is_not_reported_as_success(client, monkeypatch, email, method, url):
    def boom():
        raise RuntimeError('db down')

    _login(client, email)
    monkeypatch.setattr(db.session, 'commit', boom)
    r = getattr(client, method)(url)
    monkeypatch.undo()
    assert r.status_code == 500
    assert not r.get_json().get('success')
    with app.app_context():
        assert db.session.get(User, 1) is not None
        assert BugReport.query.count() == 1


@pytest.mark.parametrize('url', [
    '/api/community/posts',
    '/api/community/posts/1',
    '/api/community/posts/1/comments',
    '/api/community/notes',
    '/api/community/notes/1/comments',
])
def test_legacy_community_api_is_gone(client, url):
    assert client.get(url).status_code == 404


def test_public_review_api_hides_emails(client):
    for url in ('/api/cafes/1/reviews', '/api/reviews/1/comments', '/api/cafes/1/reports'):
        r = client.get(url)
        assert r.status_code == 200
        assert '@example.test' not in r.get_data(as_text=True)
