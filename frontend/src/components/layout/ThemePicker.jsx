import { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { THEMES } from '../../theme/themes';

/**
 * 導覽列上的主題選單。未登入也能用，所以獨立一顆鈕，不放在頭像選單裡。
 * 鍵盤：方向鍵在選項間移動、Enter / 空白鍵套用、Esc 關閉並回到按鈕。
 */
export default function ThemePicker() {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const itemRefs = useRef([]);

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return undefined;
    // 打開時焦點放在目前的主題上
    const current = Math.max(0, THEMES.findIndex((t) => t.id === theme));
    itemRefs.current[current]?.focus();

    const onPointer = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
    // 只在打開的那一刻決定焦點，換主題時不要把焦點搶回來
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onMenuKeyDown = (e) => {
    const items = itemRefs.current.filter(Boolean);
    const index = items.indexOf(document.activeElement);
    const move = (to) => {
      e.preventDefault();
      items[(to + items.length) % items.length]?.focus();
    };
    if (e.key === 'ArrowDown') move(index + 1);
    else if (e.key === 'ArrowUp') move(index - 1);
    else if (e.key === 'Home') move(0);
    else if (e.key === 'End') move(items.length - 1);
    else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const choose = (id) => {
    setTheme(id);
    close();
  };

  const currentLabel = THEMES.find((t) => t.id === theme)?.label ?? '';

  return (
    <div className="theme-picker" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="theme-picker-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`切換主題，目前是${currentLabel}`}
        title="切換主題"
        onClick={() => setOpen((v) => !v)}
      >
        <Palette size={20} aria-hidden="true" />
      </button>

      {open && (
        <div className="theme-picker-pop" role="menu" aria-label="選擇主題" onKeyDown={onMenuKeyDown}>
          <div className="theme-picker-title" aria-hidden="true">主題</div>
          {THEMES.map((t, i) => {
            const active = t.id === theme;
            return (
              <button
                key={t.id}
                ref={(el) => { itemRefs.current[i] = el; }}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                tabIndex={-1}
                className={`theme-option${active ? ' active' : ''}`}
                onClick={() => choose(t.id)}
              >
                <span
                  className="theme-swatch"
                  aria-hidden="true"
                  style={{
                    '--sw-bg': t.swatch.bg,
                    '--sw-surface': t.swatch.surface,
                    '--sw-block': t.swatch.block,
                    '--sw-accent': t.swatch.accent,
                  }}
                >
                  <span className="theme-swatch-surface" />
                  <span className="theme-swatch-block" />
                  <span className="theme-swatch-dot" />
                </span>
                <span className="theme-option-text">
                  <span className="theme-option-label">{t.label}</span>
                  <span className="theme-option-desc">{t.description}</span>
                </span>
                <Check className="theme-option-check" size={18} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
