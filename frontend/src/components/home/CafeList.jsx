import { useMemo } from 'react';
import { Clock, ExternalLink, Globe, MapPin, Phone, Star } from 'lucide-react';
import CafePhoto from '../cafe/CafePhoto';
import { openLabel, telHref, websiteLabel, websiteUrl } from '../cafe/cafeInfo';
import './CafeList.css';

/** AI 推薦的店依名次排最前面，其餘依 Google 評分由高到低（沒有評分的排最後） */
function sortCafes(cafes, recommendedIds) {
  const rank = new Map(recommendedIds.map((id, i) => [id, i]));
  return [...cafes].sort((a, b) => {
    const ra = rank.has(a.id) ? rank.get(a.id) : Infinity;
    const rb = rank.has(b.id) ? rank.get(b.id) : Infinity;
    if (ra !== rb) return ra - rb;
    return (b.google_rating ?? -1) - (a.google_rating ?? -1);
  });
}

function CafeListItem({ cafe, rank, onSelect, onHover }) {
  const status = openLabel(cafe);
  const website = websiteUrl(cafe);
  // 公休時營業狀態已經寫了「今日公休」，不再重複營業時間
  const hours = cafe.today_hours && cafe.today_hours !== '今日公休' ? cafe.today_hours : '';
  const open = () => onSelect(cafe.id);

  return (
    <li
      className="cafe-list-item"
      onMouseEnter={() => onHover(cafe.id)}
      onMouseLeave={() => onHover(null)}
    >
      {/* 照片和店名都能打開店家；照片不進 Tab 順序，鍵盤只停在店名一次 */}
      <button type="button" className="cafe-list-photo" onClick={open} tabIndex={-1} aria-hidden="true">
        <CafePhoto cafe={cafe} alt="" />
      </button>

      <div className="cafe-list-body">
        <div className="cafe-list-head">
          <button type="button" className="cafe-list-name" onClick={open}>
            {cafe.name}
          </button>
          {rank != null && <span className="cafe-list-badge">AI 推薦 {rank}</span>}
        </div>

        <div className="cafe-list-meta">
          {status && <span className={`cafe-list-open ${cafe.is_open_now ? 'open' : ''}`}>{status}</span>}
          {hours && (
            <span className="cafe-list-hours">
              <Clock size={13} aria-hidden="true" /> {hours}
            </span>
          )}
          {cafe.google_rating != null && (
            <span className="cafe-list-rating" aria-label={`Google ${cafe.google_rating.toFixed(1)} 顆星，${cafe.google_review_count} 則評論`}>
              <Star size={13} fill="currentColor" aria-hidden="true" />
              {cafe.google_rating.toFixed(1)}
              <span className="cafe-list-count" aria-hidden="true">（{cafe.google_review_count}）</span>
            </span>
          )}
        </div>

        {(cafe.map_url || website || cafe.phone) && (
          <div className="cafe-list-links">
            {cafe.map_url && (
              <a href={cafe.map_url} target="_blank" rel="noopener noreferrer" aria-label={`在 Google 地圖查看 ${cafe.name}（另開新視窗）`}>
                <MapPin size={14} aria-hidden="true" />
                <span className="cafe-list-link-text">Google 地圖</span>
              </a>
            )}
            {website && (
              <a href={website} target="_blank" rel="noopener noreferrer" aria-label={`${cafe.name} 的${websiteLabel(website)}（另開新視窗）`}>
                <Globe size={14} aria-hidden="true" />
                <span className="cafe-list-link-text">{websiteLabel(website)}</span>
                <ExternalLink className="cafe-list-link-ext" size={12} aria-hidden="true" />
              </a>
            )}
            {cafe.phone && (
              <a href={telHref(cafe.phone)} aria-label={`打電話給 ${cafe.name}：${cafe.phone}`}>
                <Phone size={14} aria-hidden="true" />
                <span className="cafe-list-link-text">{cafe.phone}</span>
              </a>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

/**
 * 地圖區塊的「列表模式」：和地圖套用同一組篩選，一家一列簡要顯示
 * 照片、店名、營業狀態、Google 評分，以及 Google 地圖／社群／電話連結。
 * 點照片或店名打開店家專屬畫面。
 */
export default function CafeList({ cafes, recommendedIds = [], isLoading, onSelect, onHover, hidden = false }) {
  const sorted = useMemo(() => sortCafes(cafes, recommendedIds), [cafes, recommendedIds]);
  const rankOf = useMemo(() => new Map(recommendedIds.map((id, i) => [id, i + 1])), [recommendedIds]);

  if (isLoading) {
    return (
      <div className="cafe-list-scroll" aria-busy="true" hidden={hidden}>
        <ul className="cafe-list">
          {Array.from({ length: 6 }, (_, i) => <li key={i} className="cafe-list-item skeleton" aria-hidden="true" />)}
        </ul>
      </div>
    );
  }

  return (
    <div className="cafe-list-scroll" hidden={hidden}>
      <p className="cafe-list-summary" role="status">
        共 {sorted.length} 家{recommendedIds.length > 0 && '，AI 推薦的排在最前面'}
      </p>
      {sorted.length === 0 ? (
        <p className="cafe-list-empty">沒有符合篩選條件的店，換個篩選試試看</p>
      ) : (
        <ul className="cafe-list">
          {sorted.map((cafe) => (
            <CafeListItem
              key={cafe.id}
              cafe={cafe}
              rank={rankOf.get(cafe.id)}
              onSelect={onSelect}
              onHover={onHover}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
