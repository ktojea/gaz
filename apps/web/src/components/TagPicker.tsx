// Гибридный пикер тегов: поиск + выбранные чипы + популярное + подсказки + категории.
// Контролируемый, без глобального состояния (локальный useState для поиска и режима).
import { useMemo, useState, type CSSProperties } from 'react';
import { FocusInput, HoverButton } from './Hoverable';
import { IconBack, IconChevron } from './icons';

export type TagPickerProps = {
  value: string[];
  onToggle: (v: string) => void;
  options: string[];
  popular?: string[];
  suggestions?: string[];
  categories?: Record<string, string[]>;
  max?: number;
  placeholder?: string;
};

const label: CSSProperties = {
  font: "600 9.5px/1 'Golos Text',sans-serif",
  letterSpacing: '.12em',
  textTransform: 'uppercase',
  color: 'var(--ink-45)',
  whiteSpace: 'nowrap',
};
const hint: CSSProperties = {
  font: "500 11px 'Golos Text',sans-serif",
  color: 'var(--muted)',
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

// Приглушённый чип-подсказка (популярное/контекст), чуть отличается от базового.
const chipHot: CSSProperties = {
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

export function TagPicker({
  value,
  onToggle,
  options,
  popular,
  suggestions,
  categories,
  max,
  placeholder,
}: TagPickerProps) {
  const [query, setQuery] = useState('');
  // Режим просмотра по категориям: null — обычный, иначе имя выбранной категории или '' (список категорий).
  const [catMode, setCatMode] = useState<string | null>(null);

  const q = norm(query);
  const atLimit = typeof max === 'number' && value.length >= max;

  // Фильтрация по подстроке.
  const filtered = useMemo(
    () => (q ? options.filter((o) => norm(o).indexOf(q) >= 0) : options),
    [options, q],
  );

  // Популярное — только когда поиск пуст.
  const popularShown = useMemo(() => {
    if (q || !popular || !popular.length) return [];
    return popular.filter((p) => options.indexOf(p) >= 0);
  }, [popular, options, q]);

  // Контекстные подсказки — только когда поиск пуст, и не дублируем уже выбранное.
  const suggShown = useMemo(() => {
    if (q || !suggestions || !suggestions.length) return [];
    return suggestions.filter((s) => options.indexOf(s) >= 0);
  }, [suggestions, options, q]);

  const canToggle = (v: string) => value.indexOf(v) >= 0 || !atLimit;

  const renderChip = (val: string, key: number | string, variant: 'on' | 'off' | 'hot') => {
    const on = value.indexOf(val) >= 0;
    if (on) {
      return (
        <HoverButton key={key} onClick={() => onToggle(val)} style={chipOn}>
          <span>{val}</span>
          <span aria-hidden style={{ font: "700 13px 'Golos Text',sans-serif", opacity: 0.85 }}>
            ✕
          </span>
        </HoverButton>
      );
    }
    const disabled = !canToggle(val);
    const base = variant === 'hot' ? chipHot : chipOff;
    return (
      <HoverButton
        key={key}
        onClick={() => !disabled && onToggle(val)}
        disabled={disabled}
        style={disabled ? { ...base, opacity: 0.4, cursor: 'not-allowed' } : base}
        hover={variant === 'off' && !disabled ? chipOffHover : undefined}
      >
        {val}
      </HoverButton>
    );
  };

  // --- Режим «По категориям» ---
  if (categories && catMode !== null) {
    const catNames = Object.keys(categories);
    // Список категорий.
    if (catMode === '') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <HoverButton
              onClick={() => setCatMode(null)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, height: 36, padding: '0 12px', border: '1px solid var(--line-14)', borderRadius: 11, background: 'var(--surface)', font: "600 12.5px 'Golos Text',sans-serif", color: 'var(--ink-70)' }}
              hover={{ borderColor: 'var(--ink)', color: 'var(--ink)' }}
            >
              <IconBack size={15} stroke="var(--ink-45)" />
              Назад
            </HoverButton>
            <div style={label}>Категории</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {catNames.map((name) => {
              const chosen = (categories[name] || []).filter((t) => value.indexOf(t) >= 0).length;
              return (
                <HoverButton
                  key={name}
                  onClick={() => setCatMode(name)}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 50, padding: '12px 16px', border: '1px solid var(--line-14)', borderRadius: 15, background: 'var(--surface)', font: "600 15px 'Golos Text',sans-serif", color: 'var(--ink)' }}
                  hover={{ borderColor: 'var(--ink)' }}
                >
                  <span>{name}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={hint}>{chosen ? chosen : '—'}</span>
                    <IconChevron size={15} stroke="var(--ink-45)" />
                  </span>
                </HoverButton>
              );
            })}
          </div>
        </div>
      );
    }
    // Просмотр внутри категории.
    const items = categories[catMode] || [];
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <HoverButton
            onClick={() => setCatMode('')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, height: 36, padding: '0 12px', border: '1px solid var(--line-14)', borderRadius: 11, background: 'var(--surface)', font: "600 12.5px 'Golos Text',sans-serif", color: 'var(--ink-70)' }}
            hover={{ borderColor: 'var(--ink)', color: 'var(--ink)' }}
          >
            <IconBack size={15} stroke="var(--ink-45)" />
            Назад
          </HoverButton>
          <div style={label}>{catMode}</div>
          {typeof max === 'number' && <div style={{ ...hint, marginLeft: 'auto' }}>{value.length} / {max}</div>}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {items.map((val, i) => renderChip(val, i, 'off'))}
        </div>
      </div>
    );
  }

  // --- Обычный режим ---
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Поиск + тоггл категорий */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <div style={{ flex: 1 }}>
          <FocusInput
            value={query}
            onChange={setQuery}
            placeholder={placeholder || 'Поиск'}
            style={inputStyle}
            focusStyle={{ borderColor: 'var(--accent)' }}
          />
        </div>
        {categories && (
          <HoverButton
            onClick={() => setCatMode('')}
            style={{ height: 46, padding: '0 14px', flex: 'none', border: '1px solid var(--line-16)', borderRadius: 14, background: 'var(--surface)', font: "600 12.5px 'Golos Text',sans-serif", color: 'var(--ink-70)', whiteSpace: 'nowrap' }}
            hover={{ borderColor: 'var(--ink)', color: 'var(--ink)' }}
          >
            По категориям
          </HoverButton>
        )}
      </div>

      {/* Выбранное */}
      {value.length > 0 && (
        <div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 9 }}>
            <div style={label}>Выбрано</div>
            {typeof max === 'number' && <div style={hint}>{value.length} / {max}</div>}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {value.map((val, i) => renderChip(val, 'sel-' + i, 'on'))}
          </div>
        </div>
      )}

      {/* Контекстные подсказки */}
      {suggShown.length > 0 && (
        <div>
          <div style={{ ...label, marginBottom: 9 }}>Тебе может подойти</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {suggShown.map((val, i) => renderChip(val, 'sug-' + i, 'hot'))}
          </div>
        </div>
      )}

      {/* Популярное (только при пустом поиске) */}
      {popularShown.length > 0 && (
        <div>
          <div style={{ ...label, marginBottom: 9 }}>Популярное</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {popularShown.map((val, i) => renderChip(val, 'pop-' + i, 'off'))}
          </div>
        </div>
      )}

      {/* Полный список / результаты поиска */}
      <div>
        <div style={{ ...label, marginBottom: 9 }}>{q ? 'Результаты' : 'Все'}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {filtered.map((val, i) => renderChip(val, i, 'off'))}
          {filtered.length === 0 && (
            <div style={{ padding: '10px 2px', font: "400 13px/1.5 'Golos Text',sans-serif", color: 'var(--ink-45)' }}>
              Ничего не нашлось по запросу.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
