/**
 * 網站主題清單。實際色票在 src/themes.css（<html data-theme="…">）。
 *
 * index.html 有一段內嵌腳本會在第一次繪製前先套上主題（避免閃一下預設色），
 * 那段腳本無法 import 這個檔案；新增或改 id / themeColor 時兩邊要一起改。
 */
export const THEMES = [
  {
    id: 'classic',
    label: '經典咖啡',
    description: '拿鐵奶泡底，濃縮咖啡色點綴',
    // 瀏覽器網址列 / PWA 狀態列顏色（沿用原本 manifest 的設定）
    themeColor: '#d5bea4',
    // 選單裡的小預覽：頁面底、面板、深色方塊、強調色
    swatch: { bg: '#ddccb9', surface: '#fffaf3', block: '#4e342e', accent: '#8b5a2b' },
  },
  {
    id: 'night',
    label: '深夜咖啡',
    description: '深焙咖啡豆底，琥珀焦糖點綴',
    themeColor: '#16100c',
    swatch: { bg: '#16100c', surface: '#261c16', block: '#2b1f18', accent: '#e0ab6c' },
  },
  {
    id: 'minimal-light',
    label: '極簡白',
    description: '淺灰白底，黑色重點',
    themeColor: '#f2f2f2',
    swatch: { bg: '#f2f2f2', surface: '#ffffff', block: '#171717', accent: '#171717' },
  },
  {
    id: 'minimal-dark',
    label: '極簡黑',
    description: '純黑底，白色重點',
    themeColor: '#0a0a0a',
    swatch: { bg: '#0a0a0a', surface: '#171717', block: '#1c1c1c', accent: '#fafafa' },
  },
];

export const DEFAULT_THEME = 'classic';
export const THEME_STORAGE_KEY = 'cafematch-theme';

const THEME_BY_ID = Object.fromEntries(THEMES.map((t) => [t.id, t]));

export const isThemeId = (id) => Object.prototype.hasOwnProperty.call(THEME_BY_ID, id);

/** 讀取使用者存下來的主題；沒存過、或存了已不存在的主題就用預設 */
export function readStoredTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemeId(saved)) return saved;
  } catch {
    // 無痕模式或封鎖網站資料時 localStorage 會丟錯：當作沒存過
  }
  return DEFAULT_THEME;
}

export function storeTheme(id) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch {
    // 存不了就只在這次瀏覽有效
  }
}

/** 把主題套到 <html> 上，並同步瀏覽器網址列顏色 */
export function applyTheme(id) {
  const theme = THEME_BY_ID[id] || THEME_BY_ID[DEFAULT_THEME];
  document.documentElement.dataset.theme = theme.id;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme.themeColor);
}
