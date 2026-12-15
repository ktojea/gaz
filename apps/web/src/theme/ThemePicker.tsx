// Модалка выбора темы при первом заходе. Появляется, пока в localStorage нет выбора.
// Мини-превью-плашки в стиле приложения (хедер + карточка + акцентная кнопка).
import { useState, type CSSProperties } from 'react';
import { useTheme, type Theme } from './theme';

// Палитры превью — фиксированные (не зависят от активной темы), чтобы обе плашки
// показывали, как реально выглядит светлая и тёмная тема.
const PREVIEW: Record<Theme, { bg: string; surface: string; ink: string; muted: string; line: string }> = {
  light: { bg: '#eceae4', surface: '#fff', ink: '#101014', muted: 'rgba(16,16,20,.5)', line: 'rgba(16,16,20,.1)' },
  dark: { bg: '#0f1013', surface: '#17181c', ink: '#f4f4f6', muted: 'rgba(244,244,246,.52)', line: 'rgba(255,255,255,.13)' },
};
const ACCENT = 'oklch(.86 .2 130)';

function Preview({ variant }: { variant: Theme }) {
  const p = PREVIEW[variant];
  return (
    <div style={{ borderRadius: 14, overflow: 'hidden', background: p.bg, border: `1px solid ${p.line}` }}>
      {/* хедер */}
      <div style={{ height: 22, background: p.surface, borderBottom: `1px solid ${p.line}`, display: 'flex', alignItems: 'center', padding: '0 8px' }}>
        <span style={{ font: "800 10px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.045em', color: p.ink }}>gaz</span>
      </div>
      {/* карточка */}
      <div style={{ padding: 8 }}>
        <div style={{ background: p.surface, borderRadius: 10, padding: 8, display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span style={{ width: 16, height: 16, borderRadius: 5, background: p.line, flex: 'none' }} />
            <span style={{ flex: 1, height: 6, borderRadius: 3, background: p.ink, opacity: 0.85 }} />
          </div>
          <span style={{ width: '80%', height: 4, borderRadius: 2, background: p.muted }} />
          <span style={{ width: '60%', height: 4, borderRadius: 2, background: p.muted }} />
          <span style={{ marginTop: 3, height: 14, borderRadius: 6, background: ACCENT }} />
        </div>
      </div>
    </div>
  );
}

export function ThemePicker() {
  const { theme, setTheme } = useTheme();
  const [pick, setPick] = useState<Theme>(theme);

  const options: { key: Theme; label: string }[] = [
    { key: 'light', label: 'Светлая' },
    { key: 'dark', label: 'Тёмная' },
  ];

  return (
    <div style={backdrop}>
      <div style={card}>
        <div style={{ font: "800 24px/1.05 'Wix Madefor Display',sans-serif", letterSpacing: '-.045em', color: 'var(--ink)' }}>
          Как тебе удобнее?
        </div>
        <div style={{ marginTop: 8, font: "400 13.5px/1.45 'Golos Text',sans-serif", color: 'var(--muted)' }}>
          Выбери тему оформления. Поменять можно позже в профиле.
        </div>

        <div style={{ marginTop: 18, display: 'flex', gap: 12 }}>
          {options.map((o) => {
            const on = pick === o.key;
            return (
              <button
                key={o.key}
                onClick={() => setPick(o.key)}
                style={{
                  flex: 1,
                  border: on ? `2px solid ${ACCENT}` : '2px solid var(--line-12)',
                  borderRadius: 18,
                  background: 'transparent',
                  padding: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  cursor: 'pointer',
                }}
              >
                <Preview variant={o.key} />
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{ font: "600 14px 'Golos Text',sans-serif", color: 'var(--ink)' }}>{o.label}</span>
                  <span
                    style={{
                      width: 18,
                      height: 18,
                      flex: 'none',
                      borderRadius: '50%',
                      border: on ? `5px solid ${ACCENT}` : '2px solid var(--line-16)',
                      boxSizing: 'border-box',
                    }}
                  />
                </span>
              </button>
            );
          })}
        </div>

        <button
          onClick={() => setTheme(pick)}
          style={{
            marginTop: 20,
            width: '100%',
            height: 54,
            border: 0,
            borderRadius: 17,
            background: ACCENT,
            color: 'var(--on-accent)',
            font: "700 16px 'Golos Text',sans-serif",
          }}
        >
          Продолжить
        </button>
      </div>
    </div>
  );
}

const backdrop: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 100,
  background: 'var(--overlay)',
  display: 'flex',
  alignItems: 'flex-end',
  justifyContent: 'center',
  padding: 16,
  animation: 'fu .2s ease-out both',
};
const card: CSSProperties = {
  width: '100%',
  maxWidth: 460,
  background: 'var(--surface)',
  borderRadius: 26,
  padding: '22px 20px 20px',
  animation: 'sheet .26s cubic-bezier(.32,.72,0,1) both',
};
