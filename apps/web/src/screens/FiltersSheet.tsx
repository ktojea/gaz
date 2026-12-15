// Нижний шит фильтров: строки-фасеты + под-шиты выбора значений.
// Живой счётчик «Показать N» — общий предикат из selectors (тот же, что в List).
import { useState, type CSSProperties } from 'react';
import {
  CAMPUS,
  FACULTIES,
  INTERESTS,
  INTEREST_CATEGORIES,
  LEVELS,
  OFFER,
  POPULAR_INTERESTS,
  POPULAR_SKILLS,
  PROGRAMS,
  SEEK,
  SKILLS,
  SKILL_CATEGORIES,
  UNIS,
} from '../data/mock';
import type { Store } from '../state/store';
import type { FilterField } from '../state/types';
import { countFiltered } from '../state/selectors';
import { FocusInput, HoverButton } from '../components/Hoverable';
import { TagPicker } from '../components/TagPicker';
import { IconBack, IconChevron } from '../components/icons';

const label: CSSProperties = {
  font: "600 9.5px/1 'Golos Text',sans-serif",
  letterSpacing: '.12em',
  textTransform: 'uppercase',
  color: 'var(--ink-45)',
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

const uniq = (a: string[]) => a.filter((x, i) => a.indexOf(x) === i);

type FacetKind = 'tag' | 'list';
type Facet = {
  field: FilterField;
  title: string;
  kind: FacetKind;
  // Для list-фасетов — универсум значений (зависимо суженный).
  options: string[];
  // Для tag-фасетов — данные для TagPicker.
  popular?: string[];
  categories?: Record<string, string[]>;
  max?: number;
};

export function FiltersSheet({ store }: { store: Store }) {
  const { state, toggleFilter, resetFilters, closeFilters, patch } = store;
  const f = state.filters;

  // Открытый под-шит фасета (или null — список строк).
  const [openFacet, setOpenFacet] = useState<FilterField | null>(null);

  // --- Зависимые универсумы ---
  const uniScope = f.uni.length ? f.uni : Object.keys(FACULTIES);
  const progUniverse = uniq(
    uniScope.reduce<string[]>((a, u) => {
      const byFac = PROGRAMS[u] || {};
      const facs = f.faculty.length ? f.faculty.filter((x) => byFac[x]) : Object.keys(byFac);
      return a.concat(facs.reduce<string[]>((b, fc) => b.concat(byFac[fc] || []), []));
    }, []),
  );
  const campUniverse = uniq(uniScope.reduce<string[]>((a, u) => a.concat(CAMPUS[u] || []), []));

  const facets: Facet[] = [
    { field: 'uni', title: 'Вуз', kind: 'list', options: UNIS },
    { field: 'program', title: 'Направление', kind: 'list', options: progUniverse },
    { field: 'campus', title: 'Кампус', kind: 'list', options: campUniverse },
    { field: 'level', title: 'Уровень', kind: 'list', options: LEVELS },
    { field: 'interests', title: 'Интересы', kind: 'tag', options: INTERESTS, popular: POPULAR_INTERESTS, categories: INTEREST_CATEGORIES },
    { field: 'skills', title: 'Навыки', kind: 'tag', options: SKILLS, popular: POPULAR_SKILLS, categories: SKILL_CATEGORIES },
    { field: 'seek', title: 'Что ищет', kind: 'tag', options: SEEK },
    { field: 'offer', title: 'Чем может', kind: 'tag', options: OFFER },
  ];

  const count = countFiltered(state);
  const showCountLabel = count ? 'Показать ' + count : 'Никого не нашлось';

  const summaryOf = (field: FilterField): string => {
    const n = f[field].length;
    return n === 0 ? 'Все' : String(n);
  };

  const active = openFacet ? facets.find((x) => x.field === openFacet) || null : null;

  return (
    <div onClick={closeFilters} style={{ position: 'absolute', inset: 0, zIndex: 8, background: 'var(--overlay)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ maxHeight: '88%', background: 'var(--surface)', borderRadius: '26px 26px 0 0', display: 'flex', flexDirection: 'column', animation: 'sheet .22s cubic-bezier(.22,1,.36,1) both', overflow: 'hidden' }}>
        {active ? (
          // --- Под-шит выбора значений фасета ---
          <>
            <div style={{ flex: 'none', padding: '16px 20px 12px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid var(--line-07)' }}>
              <HoverButton
                onClick={() => setOpenFacet(null)}
                style={{ display: 'flex', alignItems: 'center', gap: 6, height: 36, padding: '0 12px', border: '1px solid var(--line-14)', borderRadius: 11, background: 'var(--surface)', font: "600 12.5px 'Golos Text',sans-serif", color: 'var(--ink-70)' }}
                hover={{ borderColor: 'var(--ink)', color: 'var(--ink)' }}
              >
                <IconBack size={15} stroke="var(--ink-45)" />
                Назад
              </HoverButton>
              <div style={{ font: "700 18px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>{active.title}</div>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', minHeight: 0 }}>
              {active.kind === 'tag' ? (
                <TagPicker
                  value={f[active.field]}
                  onToggle={(v) => toggleFilter(active.field, v)}
                  options={active.options}
                  popular={active.popular}
                  categories={active.categories}
                  placeholder="Поиск"
                />
              ) : (
                <FacetList
                  values={f[active.field]}
                  options={active.options}
                  onToggle={(v) => toggleFilter(active.field, v)}
                />
              )}
            </div>
            <div style={{ flex: 'none', padding: '12px 20px 18px', borderTop: '1px solid var(--line-07)' }}>
              <button onClick={() => setOpenFacet(null)} style={{ width: '100%', height: 52, border: 0, borderRadius: 16, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 16px 'Golos Text',sans-serif" }}>
                {showCountLabel}
              </button>
            </div>
          </>
        ) : (
          // --- Список строк-фасетов ---
          <>
            <div style={{ flex: 'none', padding: '16px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--line-07)' }}>
              <div style={{ font: "700 20px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>Фильтры</div>
              <button onClick={resetFilters} style={{ height: 36, padding: '0 12px', border: 0, borderRadius: 11, background: 'var(--line-06)', font: "600 12.5px 'Golos Text',sans-serif", color: 'var(--ink-60)' }}>
                Сбросить
              </button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '10px 20px 16px', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {/* Особый переключатель: только люди с моего вуза и направления */}
              <div
                onClick={() => patch({ filterMine: !state.filterMine })}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 58, padding: '12px 4px', borderBottom: '1px solid var(--line-07)', cursor: 'pointer' }}
              >
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', font: "700 15.5px 'Golos Text',sans-serif", color: 'var(--ink)' }}>Только моё направление</span>
                  <span style={{ display: 'block', marginTop: 3, font: "400 11.5px/1.3 'Golos Text',sans-serif", color: 'var(--muted)' }}>Люди с твоего вуза и направления</span>
                </span>
                <span style={{ width: 44, height: 26, borderRadius: 13, background: state.filterMine ? 'var(--accent)' : 'var(--line-12)', position: 'relative', flex: 'none', transition: 'background .15s' }}>
                  <span style={{ position: 'absolute', top: 3, left: state.filterMine ? 21 : 3, width: 20, height: 20, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 3px rgba(16,16,20,.25)', transition: 'left .15s' }} />
                </span>
              </div>
              {facets.map((fc) => {
                const on = f[fc.field].length > 0;
                return (
                  <HoverButton
                    key={fc.field}
                    onClick={() => setOpenFacet(fc.field)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 54, padding: '12px 4px', border: 0, borderBottom: '1px solid var(--line-07)', borderRadius: 0, background: 'transparent', font: "600 15.5px 'Golos Text',sans-serif", color: 'var(--ink)', textAlign: 'left' }}
                    hover={{ background: 'var(--line-04)' }}
                  >
                    <span>{fc.title}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 9, flex: 'none' }}>
                      <span style={{ font: "600 13.5px 'Golos Text',sans-serif", color: on ? 'var(--accent)' : 'var(--muted)' }}>
                        {summaryOf(fc.field)}
                      </span>
                      <IconChevron size={15} stroke="var(--ink-45)" />
                    </span>
                  </HoverButton>
                );
              })}
            </div>
            <div style={{ flex: 'none', padding: '12px 20px 18px', borderTop: '1px solid var(--line-07)' }}>
              <button onClick={closeFilters} style={{ width: '100%', height: 52, border: 0, borderRadius: 16, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 16px 'Golos Text',sans-serif" }}>
                {showCountLabel}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Поисковый список с мультивыбором (для вуза/факультета/направления/кампуса/уровня).
function FacetList({
  values,
  options,
  onToggle,
}: {
  values: string[];
  options: string[];
  onToggle: (v: string) => void;
}) {
  const [query, setQuery] = useState('');
  const q = query.toLowerCase().trim();
  const filtered = q ? options.filter((o) => o.toLowerCase().indexOf(q) >= 0) : options;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <FocusInput
        value={query}
        onChange={setQuery}
        placeholder="Поиск по списку"
        style={inputStyle}
        focusStyle={{ borderColor: 'var(--accent)' }}
      />
      {values.length > 0 && (
        <div>
          <div style={{ ...label, marginBottom: 9 }}>Выбрано · {values.length}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {values.map((val) => (
              <HoverButton
                key={'sel-' + val}
                onClick={() => onToggle(val)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minHeight: 40, padding: '9px 12px', border: 0, borderRadius: 13, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 14px/1.3 'Golos Text',sans-serif", flex: 'none', maxWidth: '100%', textAlign: 'left' }}
              >
                <span>{val}</span>
                <span aria-hidden style={{ opacity: 0.85 }}>✕</span>
              </HoverButton>
            ))}
          </div>
        </div>
      )}
      <div>
        <div style={{ ...label, marginBottom: 9 }}>{q ? 'Результаты' : 'Все'}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {filtered.map((val) => {
            const on = values.indexOf(val) >= 0;
            return on ? (
              <HoverButton key={val} onClick={() => onToggle(val)} style={{ minHeight: 40, padding: '9px 12px', border: 0, borderRadius: 13, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 14px/1.3 'Golos Text',sans-serif", flex: 'none', maxWidth: '100%', textAlign: 'left' }}>
                {val}
              </HoverButton>
            ) : (
              <HoverButton key={val} onClick={() => onToggle(val)} style={{ minHeight: 40, padding: '9px 13px', border: '1px solid var(--line-16)', borderRadius: 13, background: 'transparent', color: 'var(--ink-90)', font: "500 14px/1.3 'Golos Text',sans-serif", flex: 'none', maxWidth: '100%', textAlign: 'left' }} hover={{ borderColor: 'var(--ink)', color: 'var(--ink)' }}>
                {val}
              </HoverButton>
            );
          })}
          {filtered.length === 0 && (
            <div style={{ padding: '10px 2px', font: "400 13px/1.5 'Golos Text',sans-serif", color: 'var(--ink-45)' }}>
              Ничего не нашлось.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
