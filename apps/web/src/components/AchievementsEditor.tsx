// Редактор достижений (Профиль → Редактировать), дизайн gaz.dc.html.
// Список с правкой/удалением/переупорядочиванием + боттом-щит редактора одного
// достижения (сетка иконок + текст + описание). Лимит 10.
import { useState, type CSSProperties } from 'react';
import type { AchievementView } from '../api/types';
import { AchIcon, ACH_ICON_KEYS } from '../data/achievementIcons';
import { HoverButton, FocusInput } from './Hoverable';
import { IconPlus, IconClose } from './icons';

const groupLabel: CSSProperties = { font: "600 9.5px/1 'Golos Text',sans-serif", letterSpacing: '.12em', textTransform: 'uppercase', color: 'var(--ink-40)', whiteSpace: 'nowrap' };
const inputStyle: CSSProperties = { width: '100%', height: 46, padding: '0 14px', border: '1px solid var(--line-12)', borderRadius: 13, font: "400 14.5px 'Golos Text',sans-serif", outline: 'none', background: 'var(--surface)', color: 'var(--ink)' };
const focusInk: CSSProperties = { borderColor: 'var(--ink)' };

// Стрелка (вверх/вниз) для переупорядочивания.
function Arrow({ dir, faded }: { dir: 'up' | 'down'; faded?: boolean }) {
  const d = dir === 'up' ? 'M5.5 14.5L12 8l6.5 6.5' : 'M5.5 9.5L12 16l6.5-6.5';
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke={faded ? 'var(--ink-30)' : 'var(--ink)'} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flex: 'none' }}>
      <path d={d} />
    </svg>
  );
}

type Draft = { icon: string; title: string; description: string };

export function AchievementsEditor({ items, onChange }: { items: AchievementView[]; onChange: (items: AchievementView[]) => void }) {
  // edit === null — редактор закрыт; -1 — новое; i≥0 — правка существующего.
  const [edit, setEdit] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft>({ icon: 'trophy', title: '', description: '' });

  const openNew = () => { setDraft({ icon: 'trophy', title: '', description: '' }); setEdit(-1); };
  const openEdit = (i: number) => { const a = items[i]; setDraft({ icon: a.icon, title: a.title, description: a.description || '' }); setEdit(i); };
  const close = () => setEdit(null);

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = items.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next.map((a, k) => ({ ...a, position: k })));
  };
  const remove = (i: number) => onChange(items.filter((_, k) => k !== i).map((a, k) => ({ ...a, position: k })));

  const save = () => {
    const title = draft.title.trim();
    if (!title) return;
    const item: AchievementView = { icon: draft.icon, title, description: draft.description.trim() || null, position: 0 };
    let next: AchievementView[];
    if (edit === -1) next = [...items, item];
    else next = items.map((a, k) => (k === edit ? item : a));
    onChange(next.map((a, k) => ({ ...a, position: k })));
    close();
  };

  const canAdd = items.length < 10;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
        <div style={groupLabel}>Достижения</div>
        <div style={{ font: "500 11px 'Golos Text',sans-serif", color: 'var(--ink-40)' }}>{items.length} / 10</div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {items.map((a, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 12px', border: '1px solid var(--line-10)', borderRadius: 15, background: 'var(--surface)' }}>
            <div style={{ width: 34, height: 34, flex: 'none', borderRadius: 11, background: 'var(--surface-2)', display: 'grid', placeItems: 'center' }}>
              <AchIcon icon={a.icon} size={18} stroke="var(--ink)" />
            </div>
            <button onClick={() => openEdit(i)} style={{ flex: 1, minWidth: 0, border: 0, background: 'transparent', padding: 0, textAlign: 'left', cursor: 'pointer' }}>
              <div style={{ font: "600 13.5px/1.25 'Golos Text',sans-serif", color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.title}</div>
              <div style={{ marginTop: 3, font: "400 11px/1.35 'Golos Text',sans-serif", color: a.description ? 'var(--ink-55)' : 'var(--ink-40)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.description || 'Без описания'}</div>
            </button>
            <div style={{ display: 'flex', gap: 3, flex: 'none' }}>
              {i > 0 ? (
                <HoverButton onClick={() => move(i, -1)} style={arrowBtn} hover={{ background: 'var(--line-12)' }}><Arrow dir="up" /></HoverButton>
              ) : (
                <span style={{ ...arrowBtn, background: 'var(--line-04)' }}><Arrow dir="up" faded /></span>
              )}
              {i < items.length - 1 ? (
                <HoverButton onClick={() => move(i, 1)} style={arrowBtn} hover={{ background: 'var(--line-12)' }}><Arrow dir="down" /></HoverButton>
              ) : (
                <span style={{ ...arrowBtn, background: 'var(--line-04)' }}><Arrow dir="down" faded /></span>
              )}
              <HoverButton onClick={() => remove(i)} style={arrowBtn} hover={{ background: 'var(--line-12)' }}>
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="var(--danger)" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}><path d="M5.5 7.5h13M9.5 7.5v-2h5v2M7 7.5l.8 12h8.4l.8-12" /></svg>
              </HoverButton>
            </div>
          </div>
        ))}

        {items.length === 0 && (
          <div style={{ padding: '16px 14px', border: '1px dashed var(--line-16)', borderRadius: 15, background: 'var(--surface-2)', font: "400 13px/1.5 'Golos Text',sans-serif", color: 'var(--ink-60)', textWrap: 'pretty' }}>
            Пока пусто. Достижение — это то, что ты сам считаешь достижением: победа, проект, разряд, публикация.
          </div>
        )}

        {canAdd ? (
          <HoverButton onClick={openNew} style={{ alignSelf: 'flex-start', minHeight: 44, padding: '11px 15px', border: '1px dashed var(--line-16)', borderRadius: 14, background: 'transparent', font: "600 13.5px 'Golos Text',sans-serif", color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }} hover={{ borderColor: 'var(--ink)', background: 'var(--surface-2)' }}>
            <IconPlus size={16} stroke="var(--ink)" />Добавить достижение
          </HoverButton>
        ) : (
          <div style={{ font: "500 11.5px/1.5 'Golos Text',sans-serif", color: 'var(--ink-55)' }}>Максимум 10. Удали одно, чтобы добавить новое.</div>
        )}
      </div>

      {edit !== null && (
        <div onClick={close} style={{ position: 'absolute', inset: 0, zIndex: 20, background: 'var(--overlay)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: 'var(--surface)', borderRadius: '24px 24px 0 0', padding: '14px 20px 20px', maxHeight: '90%', display: 'flex', flexDirection: 'column', animation: 'sheet .24s cubic-bezier(.22,1,.36,1) both', boxShadow: '0 -12px 40px var(--shadow-strong)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div style={{ font: "800 20px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.04em' }}>{edit === -1 ? 'Новое достижение' : 'Достижение'}</div>
              <HoverButton onClick={close} style={{ width: 34, height: 34, border: '1px solid var(--line-12)', borderRadius: 11, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}><IconClose size={16} /></HoverButton>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <div style={{ ...groupLabel, marginBottom: 10 }}>Иконка</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
                  {ACH_ICON_KEYS.map((key) => {
                    const on = draft.icon === key;
                    return (
                      <HoverButton key={key} onClick={() => setDraft((d) => ({ ...d, icon: key }))} style={{ aspectRatio: '1', border: on ? '0' : '1px solid var(--line-12)', borderRadius: 13, background: on ? 'var(--accent)' : 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={on ? {} : { borderColor: 'var(--ink)' }}>
                        <AchIcon icon={key} size={20} stroke={on ? 'var(--on-accent)' : 'var(--ink)'} />
                      </HoverButton>
                    );
                  })}
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
                  <div style={groupLabel}>Текст</div>
                  <div style={{ font: "500 11px 'Golos Text',sans-serif", color: 'var(--ink-40)' }}>{draft.title.length} / 60</div>
                </div>
                <FocusInput value={draft.title} onChange={(v) => setDraft((d) => ({ ...d, title: v.slice(0, 60) }))} placeholder="Напр. Победитель хакатона" style={inputStyle} focusStyle={focusInk} />
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
                  <div style={groupLabel}>Описание</div>
                  <div style={{ font: "500 11px 'Golos Text',sans-serif", color: 'var(--ink-40)' }}>необязательно · {draft.description.length} / 300</div>
                </div>
                <FocusInput multiline value={draft.description} onChange={(v) => setDraft((d) => ({ ...d, description: v.slice(0, 300) }))} placeholder="Что за достижение, детали (раскроется по тапу)" style={{ ...inputStyle, height: 90, padding: '12px 14px', resize: 'none', font: "400 14px/1.45 'Golos Text',sans-serif" }} focusStyle={focusInk} />
              </div>
            </div>

            <div style={{ flex: 'none', marginTop: 16, display: 'flex', gap: 10 }}>
              {edit !== -1 && (
                <HoverButton onClick={() => { remove(edit); close(); }} style={{ flex: 'none', height: 52, padding: '0 18px', border: '1px solid var(--line-14)', borderRadius: 16, background: 'var(--surface)', color: 'var(--danger)', font: "700 15px 'Golos Text',sans-serif" }} hover={{ borderColor: 'var(--danger)' }}>Удалить</HoverButton>
              )}
              <HoverButton onClick={save} style={{ flex: 1, height: 52, border: 0, borderRadius: 16, background: draft.title.trim() ? 'var(--surface-strong)' : 'var(--line-10)', color: draft.title.trim() ? 'var(--on-strong)' : 'var(--ink-42)', font: "700 16px 'Golos Text',sans-serif", cursor: draft.title.trim() ? 'pointer' : 'not-allowed' }} hover={draft.title.trim() ? { background: 'var(--surface-strong-hover)' } : {}}>
                {edit === -1 ? 'Добавить' : 'Сохранить'}
              </HoverButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const arrowBtn: CSSProperties = { width: 30, height: 30, flex: 'none', border: 0, borderRadius: 9, background: 'var(--line-06)', display: 'grid', placeItems: 'center' };
