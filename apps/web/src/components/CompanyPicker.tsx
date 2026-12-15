// Одиночный выбор компании со свободным вводом (открытый список, в отличие от вузов).
// Поиск сужает список COMPANIES; если точного совпадения нет — строка «Написать: „…“»,
// которая сохраняет произвольный текст как значение. Хранится как строка. Токены темы.
import { useMemo, useState, type CSSProperties } from 'react';
import { FocusInput, HoverButton } from './Hoverable';

export type CompanyPickerProps = {
  value?: string;
  onChange: (v: string | undefined) => void;
  options: string[];
  placeholder?: string;
};

const label: CSSProperties = {
  font: "600 9.5px/1 'Golos Text',sans-serif",
  letterSpacing: '.12em',
  textTransform: 'uppercase',
  color: 'var(--ink-45)',
  whiteSpace: 'nowrap',
};
const inputStyle: CSSProperties = {
  width: '100%',
  padding: '0 15px',
  border: '1px solid var(--line-16)',
  borderRadius: 14,
  background: 'var(--surface-2)',
  color: 'var(--ink)',
  outline: 'none',
  height: 46,
  font: "400 15px 'Golos Text',sans-serif",
};
const chipOn: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 7,
  minHeight: 40,
  padding: '9px 12px',
  border: 0,
  borderRadius: 13,
  background: 'var(--accent)',
  color: 'var(--on-accent)',
  font: "700 14px 'Golos Text',sans-serif",
  flex: 'none',
  cursor: 'pointer',
};
const chipOff: CSSProperties = {
  minHeight: 40,
  padding: '9px 13px',
  border: '1px solid var(--line-16)',
  borderRadius: 13,
  background: 'transparent',
  color: 'var(--ink-90)',
  font: "500 14px 'Golos Text',sans-serif",
  flex: 'none',
};
const chipOffHover: CSSProperties = { borderColor: 'var(--ink)', color: 'var(--ink)' };
// Чип «Написать: „…“» — акцентная рамка, чтобы читалось как отдельное действие.
const chipWrite: CSSProperties = {
  minHeight: 40,
  padding: '9px 13px',
  border: '1px solid var(--accent-chip-border)',
  borderRadius: 13,
  background: 'var(--accent-chip-bg)',
  color: 'var(--ink)',
  font: "600 14px 'Golos Text',sans-serif",
  flex: 'none',
};

function norm(s: string) {
  return s.toLowerCase().trim();
}

const LIST_LIMIT = 60;

export function CompanyPicker({ value, onChange, options, placeholder }: CompanyPickerProps) {
  const [query, setQuery] = useState('');
  const q = norm(query);
  const trimmed = query.trim();

  const filtered = useMemo(
    () => (q ? options.filter((o) => norm(o).indexOf(q) >= 0) : options),
    [options, q],
  );

  // Точное совпадение запроса с опцией (без учёта регистра) — тогда «Написать» не нужно.
  const exact = useMemo(
    () => trimmed.length > 0 && options.some((o) => norm(o) === q),
    [options, q, trimmed],
  );
  // «Написать» показываем, когда есть непустой запрос и он не совпадает точно с опцией.
  const showWrite = trimmed.length > 0 && !exact;

  const shown = filtered.slice(0, LIST_LIMIT);
  const rest = filtered.length - shown.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <FocusInput
        value={query}
        onChange={setQuery}
        placeholder={placeholder || 'Поиск компании'}
        style={inputStyle}
        focusStyle={{ borderColor: 'var(--accent)' }}
      />

      {/* Выбранная компания */}
      {value ? (
        <div>
          <div style={{ ...label, marginBottom: 9 }}>Выбрано</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <HoverButton onClick={() => onChange(undefined)} style={chipOn}>
              <span>{value}</span>
              <span aria-hidden style={{ font: "700 13px 'Golos Text',sans-serif", opacity: 0.85 }}>
                ✕
              </span>
            </HoverButton>
          </div>
        </div>
      ) : null}

      {/* Список / результаты поиска + свободный ввод */}
      <div>
        <div style={{ ...label, marginBottom: 9 }}>{q ? 'Результаты' : 'Компании'}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {showWrite && (
            <HoverButton
              onClick={() => {
                onChange(trimmed);
                setQuery('');
              }}
              style={chipWrite}
            >
              Написать: «{trimmed}»
            </HoverButton>
          )}
          {shown.map((val) => {
            const on = value === val;
            return on ? (
              <HoverButton key={val} onClick={() => onChange(undefined)} style={chipOn}>
                <span>{val}</span>
                <span aria-hidden style={{ font: "700 13px 'Golos Text',sans-serif", opacity: 0.85 }}>
                  ✕
                </span>
              </HoverButton>
            ) : (
              <HoverButton
                key={val}
                onClick={() => {
                  onChange(val);
                  setQuery('');
                }}
                style={chipOff}
                hover={chipOffHover}
              >
                {val}
              </HoverButton>
            );
          })}
          {rest > 0 && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '9px 13px',
                font: "500 13px 'Golos Text',sans-serif",
                color: 'var(--ink-45)',
              }}
            >
              …и ещё {rest}. Уточни поиск.
            </span>
          )}
          {!showWrite && shown.length === 0 && (
            <div style={{ padding: '10px 2px', font: "400 13px/1.5 'Golos Text',sans-serif", color: 'var(--ink-45)' }}>
              Ничего не нашлось.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
