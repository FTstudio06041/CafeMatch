import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { THEME_STORAGE_KEY, applyTheme, isThemeId, readStoredTheme, storeTheme } from '../theme/themes';
import { runViewTransition } from '../utils/viewTransition';

const ThemeContext = createContext({ theme: 'classic', setTheme: () => {} });

/**
 * 網站主題（經典咖啡 / 深夜咖啡 / 極簡白 / 極簡黑）。
 * 存在這台裝置的 localStorage；其他分頁換主題時這裡也會跟著換。
 */
export function ThemeProvider({ children }) {
  // index.html 的內嵌腳本已經先套好了，這裡讀同一份設定，React 接手後不會再變一次
  const [theme, setThemeState] = useState(readStoredTheme);

  useLayoutEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // 同一個瀏覽器的其他分頁換了主題：跟著換
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === THEME_STORAGE_KEY && isThemeId(e.newValue)) setThemeState(e.newValue);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setTheme = useCallback((next) => {
    if (!isThemeId(next)) return;
    storeTheme(next);
    // 整頁淡入新配色（不支援或開了「減少動態效果」就直接換）
    runViewTransition('theme', () => {
      applyTheme(next);
      flushSync(() => setThemeState(next));
    });
  }, []);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext);
