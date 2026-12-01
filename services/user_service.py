import logging
from database import db
from models import User, UserShopState, ChatSession, ChatFeedback, UserQuizResult, ShopStateEvent, BlindBox, CafeSwipe, CommunityPost, PostLike, PostComment, CommunityNote, CommunityLike, CommunityComment, AiQueryLog, BugReport

def delete_user_data(user_id):
    """永久刪除使用者與其資料。失敗時整筆回滾並往上拋，呼叫端不可回報成功。"""
    try:
        # 刪除與此使用者相關的所有按讚和留言
        PostLike.query.filter_by(user_id=user_id).delete()
        PostComment.query.filter_by(user_id=user_id).delete()
        CommunityLike.query.filter_by(user_id=user_id).delete()
        CommunityComment.query.filter_by(user_id=user_id).delete()

        # 刪除便利貼 (必須先清空「所有」其他使用者對這些便利貼的按讚和留言)
        user_notes = CommunityNote.query.filter_by(user_id=user_id).all()
        for note in user_notes:
            CommunityLike.query.filter_by(note_id=note.id).delete()
            CommunityComment.query.filter_by(note_id=note.id).delete()
            db.session.delete(note)

        # 刪除貼文 (必須先清空讚和留言，並斷開 repost 關聯)
        posts = CommunityPost.query.filter_by(user_id=user_id).all()
        for post in posts:
            PostLike.query.filter_by(post_id=post.id).delete()
            PostComment.query.filter_by(post_id=post.id).delete()
            CommunityPost.query.filter_by(original_post_id=post.id).update({CommunityPost.original_post_id: None})
            db.session.delete(post)

        # 刪除聊天紀錄與測驗
        ChatSession.query.filter_by(user_id=user_id).delete()
        ChatFeedback.query.filter_by(user_id=user_id).delete()
        UserQuizResult.query.filter_by(user_id=user_id).delete()

        # 刪除收藏、護照流水帳與盲盒
        ShopStateEvent.query.filter_by(user_id=user_id).delete()
        BlindBox.query.filter_by(user_id=user_id).delete()
        CafeSwipe.query.filter_by(user_id=user_id).delete()
        UserShopState.query.filter_by(user_id=user_id).delete()

        # 回報內容可能含個資，直接刪除；用量紀錄只有 token 與耗時，
        # 解除與使用者的關聯後保留，後台統計不受影響
        BugReport.query.filter_by(user_id=user_id).delete()
        AiQueryLog.query.filter_by(user_id=user_id).update({AiQueryLog.user_id: None})

        # 這些資料表跟 User 之間沒有 relationship()，SQLAlchemy 不會自己排刪除順序，
        # 先把子資料送進資料庫，最後才刪使用者，否則會撞外鍵
        db.session.flush()

        # 刪除使用者
        user = db.session.get(User, user_id)
        if user:
            db.session.delete(user)

        db.session.commit()
    except Exception:
        db.session.rollback()
        logging.exception(f"Error deleting user data for {user_id}")
        raise
