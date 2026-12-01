/**
 * 店家資訊的共用小工具：營業狀態文字、官網/社群連結、電話連結。
 * 店家卡、店家列表、店家專屬畫面都用同一套，顯示才會一致。
 */

/** 營業狀態：營業中 / 今日公休 / 休息中；沒有營業時間資料就回傳空字串 */
export function openLabel(cafe) {
  if (cafe.is_open_now === true) return '營業中';
  if (cafe.today_hours === '今日公休') return '今日公休';
  if (cafe.is_open_now === false) return '休息中';
  return '';
}

/** 只接受 http(s) 開頭的網址，避免資料裡的奇怪字串變成可點的連結 */
export function websiteUrl(cafe) {
  return /^https?:\/\//i.test(cafe.website || '') ? cafe.website : '';
}

/** 依網址判斷是粉專、IG、LINE 還是官網 */
export function websiteLabel(url) {
  if (/facebook\.com/i.test(url)) return 'Facebook 粉專';
  if (/instagram\.com/i.test(url)) return 'Instagram';
  if (/lin\.ee|line\.me/i.test(url)) return 'LINE';
  return '官方網站';
}

/** tel: 連結只留數字和 +，例如「03-123 4567」→ tel:031234567 */
export function telHref(phone) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}
