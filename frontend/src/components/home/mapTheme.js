/**
 * 把 OpenFreeMap 的 positron 底圖換成站上目前主題的色系，標籤只留中文。
 *
 * 第一次建地圖時直接改 style JSON 再交給 MapLibre（而不是載入後逐層 setPaintProperty），
 * 第一次畫出來就是對的顏色，不會先閃一下灰色底圖。之後換主題才用 repaintMap 逐層改色。
 */
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

// 每個主題一組底圖色票（id 對應 src/theme/themes.js）
const MAP_PALETTES = {
  // 拿鐵色
  classic: {
    background: '#efe5d8',
    water: '#bfd2d4',
    park: '#d9dcc0',
    wood: '#d3d8b6',
    residential: '#e9ddcc',
    building: '#e1d1bd',
    buildingOutline: '#d3c0a6',
    road: '#fbf7f0',
    roadCasing: '#d9c6ad',
    motorway: '#f2dec0',
    rail: '#cdbb9f',
    boundary: '#c3ad8e',
    label: '#5d4037',
    labelHalo: '#f7f0e6',
    waterLabel: '#557a80',
  },
  // 深焙：深咖啡底、道路像焦糖細線
  night: {
    background: '#1d1511',
    water: '#18262a',
    park: '#1f2519',
    wood: '#1e2418',
    residential: '#221914',
    building: '#2a1f18',
    buildingOutline: '#36281f',
    road: '#3a2b21',
    roadCasing: '#2a1f18',
    motorway: '#5a4130',
    rail: '#3d2f25',
    boundary: '#5b4636',
    label: '#d8c2a6',
    labelHalo: '#1a120d',
    waterLabel: '#7fa3a8',
  },
  'minimal-light': {
    background: '#f4f4f4',
    water: '#dde1e5',
    park: '#e7eae5',
    wood: '#e3e7e0',
    residential: '#eeeeee',
    building: '#e4e4e4',
    buildingOutline: '#d6d6d6',
    road: '#ffffff',
    roadCasing: '#dadada',
    motorway: '#ebebeb',
    rail: '#cfcfcf',
    boundary: '#bdbdbd',
    label: '#3f3f3f',
    labelHalo: '#fafafa',
    waterLabel: '#6b7280',
  },
  'minimal-dark': {
    background: '#121212',
    water: '#1a1e23',
    park: '#171a17',
    wood: '#161916',
    residential: '#161616',
    building: '#1e1e1e',
    buildingOutline: '#2a2a2a',
    road: '#2c2c2c',
    roadCasing: '#1a1a1a',
    motorway: '#3a3a3a',
    rail: '#333333',
    boundary: '#4a4a4a',
    label: '#bdbdbd',
    labelHalo: '#0d0d0d',
    waterLabel: '#7c8a99',
  },
};

const paletteFor = (themeId) => MAP_PALETTES[themeId] || MAP_PALETTES.classic;

// 台灣的 OSM name 本來就是中文；有 zh-Hant 就優先用
const CHINESE_NAME = ['coalesce', ['get', 'name:zh-Hant'], ['get', 'name:zh'], ['get', 'name']];

// 對找咖啡廳沒有幫助、只會讓畫面變雜的圖層
const DROP_LAYER = (id) => id.includes('shield') || id.startsWith('label_country') || id.startsWith('aeroway');

/** 某一個底圖圖層在指定色票下要設的 paint 屬性；不需要改色的圖層回傳 null */
function layerPaint(layer, c) {
  const { id, type } = layer;
  if (type === 'background') return { 'background-color': c.background };
  if (id === 'water') return { 'fill-color': c.water };
  if (id === 'park') return { 'fill-color': c.park };
  if (id === 'landcover_wood') return { 'fill-color': c.wood };
  if (id === 'landuse_residential') return { 'fill-color': c.residential };
  if (id === 'building') return { 'fill-color': c.building, 'fill-outline-color': c.buildingOutline };
  if (id === 'waterway') return { 'line-color': c.water };
  if (type === 'line' && id.includes('casing')) return { 'line-color': c.roadCasing };
  if (type === 'line' && id.startsWith('highway_motorway')) return { 'line-color': c.motorway };
  if (type === 'line' && (id.startsWith('highway') || id.startsWith('road') || id.startsWith('tunnel'))) {
    return { 'line-color': c.road };
  }
  if (type === 'line' && id.startsWith('railway')) return { 'line-color': c.rail };
  if (type === 'line' && id.startsWith('boundary')) return { 'line-color': c.boundary };
  if (type === 'symbol' && layer.layout?.['text-field']) {
    return { 'text-color': id.startsWith('water') ? c.waterLabel : c.label, 'text-halo-color': c.labelHalo };
  }
  return null;
}

/** 從原始 positron style 做出套好主題色的 style（建地圖時用） */
export function applyMapTheme(style, themeId) {
  const c = paletteFor(themeId);
  const themed = structuredClone(style);
  themed.layers = themed.layers.filter((layer) => !DROP_LAYER(layer.id));

  for (const layer of themed.layers) {
    if (layer.type === 'symbol' && layer.layout?.['text-field']) layer.layout['text-field'] = CHINESE_NAME;
    const paint = layerPaint(layer, c);
    if (paint) layer.paint = { ...(layer.paint || {}), ...paint };
  }
  return themed;
}

/** 地圖已經建好時換主題：逐層改底圖顏色，不重新載入樣式（店家圖層、鏡頭位置都保留） */
export function repaintMap(map, themeId) {
  const c = paletteFor(themeId);
  for (const layer of map.getStyle().layers) {
    const paint = layerPaint(layer, c);
    if (!paint) continue;
    for (const [prop, value] of Object.entries(paint)) map.setPaintProperty(layer.id, prop, value);
  }
}

/**
 * 店家圓點 / 聚合圈的顏色：跟 CSS 的圖釘用同一組 token（--solid-bg 等），
 * MapLibre 畫在 canvas 上讀不到 CSS 變數，所以從 <html> 的計算後樣式取值。
 */
export function readPointColors() {
  const css = getComputedStyle(document.documentElement);
  const read = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
  return {
    point: read('--solid-bg', '#4e342e'),
    pointText: read('--on-solid', '#fffaf3'),
    muted: read('--map-point-muted', '#a1887f'),
    ring: read('--pin-ring', '#fffaf3'),
  };
}
