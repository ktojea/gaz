// Список + поиск: компактные карточки. Фильтрация — общий предикат filterPeople.
import { useState } from 'react';
import type { Store } from '../state/store';
import { cardOf, filterPeople } from '../state/selectors';
import { FocusInput, HoverButton, HoverDiv } from '../components/Hoverable';
import { Marquee } from '../components/Marquee';
import { PullToRefresh } from '../components/PullToRefresh';
import { IconHeart, IconSearch, IconUp } from '../components/icons';

// Похоже ли на telegram-хендл (латиница/цифры/подчёркивание, 5–32) — тогда ищем по нику.
const looksLikeHandle = (s: string) => /^@?[A-Za-z0-9_]{5,32}$/.test(s.trim());

// Тег может ужиматься с многоточием (flex 0 1 auto + ellipsis); «+N» — в приоритете,
// не ужимается и всегда виден (flex none).
const listHotChip = { display: 'inline-block', padding: '2px 8px', borderRadius: 999, fontWeight: 700, color: 'var(--ink)', background: 'var(--accent-chip-bg)', border: '1px solid var(--accent-chip-border)', whiteSpace: 'nowrap' as const, overflow: 'hidden', textOverflow: 'ellipsis' as const, flex: '0 1 auto', minWidth: 0 };
const listColdChip = { display: 'inline-block', padding: '2px 8px', borderRadius: 999, color: 'var(--ink-62)', background: 'var(--line-05)', border: '1px solid var(--line-10)', whiteSpace: 'nowrap' as const, overflow: 'hidden', textOverflow: 'ellipsis' as const, flex: '0 1 auto', minWidth: 0 };
const listMoreChip = { display: 'inline-block', padding: '2px 8px', borderRadius: 999, fontWeight: 700, color: 'var(--ink-60)', background: 'var(--line-06)', border: '1px solid var(--line-10)', whiteSpace: 'nowrap' as const, flex: 'none' };

export function List({ store }: { store: Store }) {
  const { state, open, write, patch, resetFilters, loadCatalog, loadMorePeople, searchByUsername } = store;
  const me = state.me;
  // Сообщение «не нашёл по @нику» — под поиском (SR-36).
  const [nickMsg, setNickMsg] = useState('');

  const list = filterPeople(state).map((p) => cardOf(p, me));

  // Enter в поиске: если ввод похож на @ник — резолвим профиль и открываем карточку,
  // иначе остаётся обычная фильтрация по имени/«о себе» (она живая, по вводу).
  const onSearchEnter = async () => {
    const q = state.q.trim();
    if (!looksLikeHandle(q)) return;
    const handle = q.replace(/^@/, '');
    const ok = await searchByUsername(handle);
    setNickMsg(ok ? '' : `Не нашёл в gaz пользователя @${handle}. Возможно, он не зарегистрирован или сменил ник.`);
  };

  return (
    <>
      <div style={{ flex: 'none', padding: '0 20px 10px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <FocusInput
          value={state.q}
          onChange={(v) => { patch({ q: v }); if (nickMsg) setNickMsg(''); }}
          onKeyDown={(e) => { if (e.key === 'Enter') void onSearchEnter(); }}
          placeholder="Имя, «о себе» или @ник в Telegram"
          style={{ width: '100%', height: 46, padding: '0 14px', border: '1px solid var(--line-12)', borderRadius: 14, font: "400 14.5px 'Golos Text',sans-serif", outline: 'none', background: 'var(--surface)', color: 'var(--ink)' }}
          focusStyle={{ borderColor: 'var(--ink)' }}
        />
        {nickMsg && (
          <div style={{ font: "500 12px 'Golos Text',sans-serif", color: 'var(--ink-55)', padding: '0 2px' }}>{nickMsg}</div>
        )}
      </div>
      <PullToRefresh onRefresh={loadCatalog} onScrollNearEnd={loadMorePeople} style={{ flex: 1, minHeight: 0 }} contentStyle={{ padding: '0 20px 16px', display: 'flex', flexDirection: 'column', gap: 9 }}>
        {list.map((p) => (
          <HoverDiv key={p.id} style={{ display: 'flex', flex: 'none', border: '1px solid var(--line-10)', borderRadius: 18, overflow: 'hidden', background: 'var(--surface)' }} hover={{ borderColor: 'var(--fill-28)' }}>
            <HoverButton onClick={() => open(p.id)} style={{ width: 130, flex: 'none', minWidth: 0, overflow: 'hidden', padding: '14px 12px', background: 'var(--surface-2)', border: 0, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 9, cursor: 'pointer' }} hover={{ background: 'var(--line-09)' }}>
              <div style={{ width: 40, height: 40, flex: 'none', borderRadius: 13, overflow: 'hidden', background: 'repeating-linear-gradient(135deg,var(--line-12) 0 3px,var(--line-04) 3px 7px)', display: 'grid', placeItems: 'center', font: "700 15px 'Wix Madefor Display',sans-serif", color: 'var(--ink-45)' }}>
                {p.photoUrl ? (
                  <img src={p.photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                ) : (
                  p.initial
                )}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Marquee style={{ flex: 1, minWidth: 0 }} trackStyle={{ font: "700 16px/1.05 'Wix Madefor Display',sans-serif", letterSpacing: '-.035em' }}>{p.name}{p.age ? <span style={{ color: 'var(--muted)', fontWeight: 600, fontSize: '0.72em' }}>, {p.age}</span> : null}</Marquee>
                  {p.hasMatch && (
                    <span style={{ minWidth: 18, height: 18, padding: '0 5px', flex: 'none', borderRadius: 6, background: 'var(--accent)', color: 'var(--on-accent)', display: 'grid', placeItems: 'center', font: "700 10.5px 'Golos Text',sans-serif" }}>
                      {p.matchCount}
                    </span>
                  )}
                </div>
                <Marquee style={{ marginTop: 4 }} trackStyle={{ font: "500 11px/1.35 'Golos Text',sans-serif", color: 'var(--muted)' }}>{p.uniLevel}</Marquee>
              </div>
            </HoverButton>
            <div onClick={() => open(p.id)} style={{ flex: 1, padding: '14px 13px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10, minWidth: 0, cursor: 'pointer' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', font: "500 12.5px 'Golos Text',sans-serif", minWidth: 0, overflow: 'hidden' }}>
                  <IconSearch size={15} stroke="var(--ink-45)" />
                  {p.seekTopHot.map((t, i) => (
                    <span key={i} style={listHotChip}>{t}</span>
                  ))}
                  {p.seekTopCold.map((t, i) => (
                    <span key={i} style={listColdChip}>{t}</span>
                  ))}
                  {p.seek.length - (p.seekTopHot.length + p.seekTopCold.length) > 0 && (
                    <span style={listMoreChip}>+{p.seek.length - (p.seekTopHot.length + p.seekTopCold.length)}</span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', font: "500 12.5px 'Golos Text',sans-serif", minWidth: 0, overflow: 'hidden' }}>
                  <IconUp size={15} stroke="var(--ink-45)" />
                  {p.offerTopHot.map((t, i) => (
                    <span key={i} style={listHotChip}>{t}</span>
                  ))}
                  {p.offerTopCold.map((t, i) => (
                    <span key={i} style={listColdChip}>{t}</span>
                  ))}
                  {p.offer.length - (p.offerTopHot.length + p.offerTopCold.length) > 0 && (
                    <span style={listMoreChip}>+{p.offer.length - (p.offerTopHot.length + p.offerTopCold.length)}</span>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 7 }}>
                {p.hasTg ? (
                  <HoverButton onClick={(e) => { e.stopPropagation(); write(p.tg, p.id); }} style={{ flex: 1, height: 38, border: 0, borderRadius: 12, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 12px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }} hover={{ background: 'var(--surface-strong-hover)' }}>
                    В Telegram
                  </HoverButton>
                ) : (
                  <button onClick={(e) => { e.stopPropagation(); open(p.id); }} style={{ flex: 1, height: 38, border: '1px solid var(--line-14)', borderRadius: 12, background: 'var(--surface-2)', color: 'var(--ink)', font: "600 11.5px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }}>
                    Контакт скрыт
                  </button>
                )}
                {p.likedByMe ? (
                  <div title="Ты уже лайкнул" style={{ width: 38, height: 38, flex: 'none', border: 0, borderRadius: 12, background: 'var(--accent)', display: 'grid', placeItems: 'center' }}>
                    <IconHeart size={16} stroke="var(--on-accent)" />
                  </div>
                ) : (
                  <HoverButton onClick={(e) => { e.stopPropagation(); open(p.id); }} style={{ width: 38, height: 38, flex: 'none', border: '1px solid var(--line-12)', borderRadius: 12, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}>
                    <IconHeart size={16} stroke="var(--ink-40)" />
                  </HoverButton>
                )}
              </div>
            </div>
          </HoverDiv>
        ))}
        {list.length === 0 && (
          <div style={{ marginTop: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 13, padding: '0 26px' }}>
            <div style={{ font: "700 21px/1.1 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>Под такой фильтр никого</div>
            <div style={{ font: "400 13.5px/1.5 'Golos Text',sans-serif", color: 'var(--muted)' }}>
              Сними пару условий — скорее всего, мешает курс или кампус.
            </div>
            <button onClick={resetFilters} style={{ minHeight: 46, padding: '0 18px', border: 0, borderRadius: 14, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "600 14px 'Golos Text',sans-serif" }}>
              Сбросить фильтры
            </button>
          </div>
        )}
        {state.loadingMore && state.peopleCursor && (
          <div style={{ flex: 'none', textAlign: 'center', padding: '6px 0 2px', font: "500 12.5px 'Golos Text',sans-serif", color: 'var(--muted)' }}>Загрузка…</div>
        )}
      </PullToRefresh>
    </>
  );
}
