// «Симпатии» — редизайн (дизайн 9a/9c). Дизайн карточек — единый с лентой/списком:
//  • Разбор по одному (queue): карточка как в ленте (CardHead + MatchBadge + CardSections).
//  • Список (list): компактные карточки как в каталоге (чипы Ищет/Может), вкладки.
// Всплывашка при заходе живёт отдельно (LikesPopup) и ведёт сюда в режим разбора.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Store } from '../state/store';
import { cardOf } from '../state/selectors';
import type { Card } from '../state/types';
import { HoverButton, HoverDiv } from '../components/Hoverable';
import { PullToRefresh } from '../components/PullToRefresh';
import { Marquee } from '../components/Marquee';
import { CardHead, CardSections, MatchBadge } from '../components/CardSections';
import { IconHeart, IconClose, IconBack, IconSearch, IconUp } from '../components/icons';

// Чипы компактной карточки — 1:1 со списком каталога (List.tsx).
const listHotChip: CSSProperties = { display: 'inline-block', padding: '2px 8px', borderRadius: 999, fontWeight: 700, color: 'var(--ink)', background: 'var(--accent-chip-bg)', border: '1px solid var(--accent-chip-border)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: '0 1 auto', minWidth: 0 };
const listColdChip: CSSProperties = { display: 'inline-block', padding: '2px 8px', borderRadius: 999, color: 'var(--ink-62)', background: 'var(--line-05)', border: '1px solid var(--line-10)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: '0 1 auto', minWidth: 0 };
const listMoreChip: CSSProperties = { display: 'inline-block', padding: '2px 8px', borderRadius: 999, fontWeight: 700, color: 'var(--ink-60)', background: 'var(--line-06)', border: '1px solid var(--line-10)', whiteSpace: 'nowrap', flex: 'none' };

// Полная карточка в режиме разбора — профиль целиком со всеми секциями (как FullCard),
// прокручивается в области разбора. Без «читать дальше» и без обрезки «о себе».
function QueueCard({ card }: { card: Card }) {
  return (
    <div style={{ padding: '2px 2px 6px' }}>
      <CardHead card={card} />
      <MatchBadge card={card} />
      <div style={{ marginTop: 18, font: "400 15.5px/1.55 'Golos Text',sans-serif", textWrap: 'pretty' }}>{card.about}</div>
      <div style={{ marginTop: 20 }}>
        <CardSections card={card} />
      </div>
    </div>
  );
}

// Режим разбора: прогресс + текущая карточка + ✕ / ♥.
function Queue({ cards, total, onLike, onSkip }: { cards: Card[]; total: number; onLike: (id: number) => void; onSkip: (id: number) => void }) {
  const current = cards[0];
  const done = total - cards.length;
  const idx = Math.min(done + 1, total);
  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 'none', padding: '12px 20px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
        {Array.from({ length: total }).map((_, i) => (
          <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i <= done ? 'var(--ink)' : 'var(--line-14)' }} />
        ))}
        <span style={{ font: "700 11px 'Golos Text',sans-serif", color: 'var(--muted)', whiteSpace: 'nowrap' }}>{idx} / {total}</span>
      </div>

      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '14px 22px 0' }}>
        {current && <QueueCard card={current} />}
        <div style={{ height: 14 }} />
      </div>

      <div style={{ flex: 'none', padding: '10px 22px 18px', display: 'flex', gap: 9 }}>
        <HoverButton onClick={() => current && onSkip(current.id)} style={{ flex: 1, height: 56, border: '1px solid var(--line-12)', borderRadius: 18, background: 'var(--surface)', font: "700 15px 'Golos Text',sans-serif", color: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }} hover={{ borderColor: 'var(--ink)' }}>
          <IconClose size={20} stroke="var(--ink-55)" />Пропустить
        </HoverButton>
        <HoverButton onClick={() => current && onLike(current.id)} style={{ flex: 1, height: 56, border: 0, borderRadius: 18, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 15px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }} hover={{ background: 'var(--accent-strong)' }}>
          <IconHeart size={19} stroke="var(--on-accent)" />В ответ
        </HoverButton>
      </div>
    </div>
  );
}

// Строка чипов Ищет/Может (как в списке каталога).
function ChipRow({ icon, hot, cold, total }: { icon: ReactNode; hot: string[]; cold: string[]; total: number }) {
  const rest = total - (hot.length + cold.length);
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', font: "500 12.5px 'Golos Text',sans-serif", minWidth: 0, overflow: 'hidden' }}>
      {icon}
      {hot.map((t, i) => <span key={'h' + i} style={listHotChip}>{t}</span>)}
      {cold.map((t, i) => <span key={'c' + i} style={listColdChip}>{t}</span>)}
      {rest > 0 && <span style={listMoreChip}>+{rest}</span>}
    </div>
  );
}

// Компактная карточка (как в каталоге): слева аватар+имя, справа чипы + действие.
function CompactCard({ card, onOpen, tag, action }: { card: Card; onOpen: () => void; tag?: ReactNode; action: ReactNode }) {
  return (
    <HoverDiv style={{ display: 'flex', flex: 'none', border: '1px solid var(--line-10)', borderRadius: 18, overflow: 'hidden', background: 'var(--surface)' }} hover={{ borderColor: 'var(--fill-28)' }}>
      <HoverButton onClick={onOpen} style={{ width: 130, flex: 'none', minWidth: 0, overflow: 'hidden', padding: '14px 12px', background: 'var(--surface-2)', border: 0, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 9, cursor: 'pointer' }} hover={{ background: 'var(--line-09)' }}>
        <div style={{ width: 40, height: 40, flex: 'none', borderRadius: 13, overflow: 'hidden', background: 'repeating-linear-gradient(135deg,var(--line-12) 0 3px,var(--line-04) 3px 7px)', display: 'grid', placeItems: 'center', font: "700 15px 'Wix Madefor Display',sans-serif", color: 'var(--ink-45)' }}>
          {card.photoUrl ? <img src={card.photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : card.initial}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Marquee style={{ flex: 1, minWidth: 0 }} trackStyle={{ font: "700 16px/1.05 'Wix Madefor Display',sans-serif", letterSpacing: '-.035em' }}>{card.name}{card.age ? <span style={{ color: 'var(--muted)', fontWeight: 600, fontSize: '0.72em' }}>, {card.age}</span> : null}</Marquee>
            {tag}
          </div>
          <Marquee style={{ marginTop: 4 }} trackStyle={{ font: "500 11px/1.35 'Golos Text',sans-serif", color: 'var(--muted)' }}>{card.uniLevel}</Marquee>
        </div>
      </HoverButton>
      <div onClick={onOpen} style={{ flex: 1, padding: '14px 13px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10, minWidth: 0, cursor: 'pointer' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <ChipRow icon={<IconSearch size={15} stroke="var(--ink-45)" />} hot={card.seekTopHot} cold={card.seekTopCold} total={card.seek.length} />
          <ChipRow icon={<IconUp size={15} stroke="var(--ink-45)" />} hot={card.offerTopHot} cold={card.offerTopCold} total={card.offer.length} />
        </div>
        <div style={{ display: 'flex', gap: 7 }}>{action}</div>
      </div>
    </HoverDiv>
  );
}

// Список (9c): вкладки «Взаимные» / «Тебя лайкнули» / «Открывали профиль».
function LikesList({ store, likes, matches, openers }: { store: Store; likes: Card[]; matches: Card[]; openers: Card[] }) {
  const [tab, setTab] = useState<'mutual' | 'incoming' | 'openers'>(matches.length === 0 && likes.length > 0 ? 'incoming' : 'mutual');
  const { open, likeBack, skipBack, write, loadLikes, loadMoreLikes, loadMoreMatches, loadMoreOpeners } = store;
  const loadMore = () => { void loadMoreLikes(); void loadMoreMatches(); void loadMoreOpeners(); };

  const Tab = ({ id, label, n }: { id: 'mutual' | 'incoming' | 'openers'; label: string; n: number }) => {
    const on = tab === id;
    return (
      <HoverButton
        onClick={() => setTab(id)}
        style={{ height: 36, padding: '0 13px', display: 'flex', alignItems: 'center', borderRadius: 12, border: on ? '0' : '1px solid var(--line-12)', background: on ? 'var(--surface-strong)' : 'transparent', color: on ? 'var(--on-strong)' : 'var(--ink-70)', font: on ? "700 12.5px 'Golos Text',sans-serif" : "500 12.5px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }}
        hover={on ? {} : { borderColor: 'var(--ink)' }}
      >
        {label} · {n}
      </HoverButton>
    );
  };

  return (
    <>
      <div style={{ flex: 'none', padding: '12px 20px 10px', display: 'flex', gap: 7, overflowX: 'auto' }}>
        <Tab id="mutual" label="Взаимные" n={matches.length} />
        <Tab id="incoming" label="Тебя лайкнули" n={likes.length} />
        <Tab id="openers" label="Открывали профиль" n={openers.length} />
      </div>
      <PullToRefresh onRefresh={() => { void loadLikes(); }} onScrollNearEnd={loadMore} style={{ flex: 1, minHeight: 0 }} contentStyle={{ padding: '2px 20px 18px', display: 'flex', flexDirection: 'column', gap: 9 }}>
        {tab === 'mutual' && (
          <>
            {matches.map((c) => (
              <CompactCard
                key={c.id}
                card={c}
                onOpen={() => open(c.id)}
                action={
                  c.hasTg ? (
                    <HoverButton onClick={(e) => { e.stopPropagation(); write(c.tg, c.id); }} style={{ flex: 1, height: 38, border: 0, borderRadius: 12, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 12px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }} hover={{ background: 'var(--surface-strong-hover)' }}>
                      Написать в Telegram
                    </HoverButton>
                  ) : (
                    <div style={{ flex: 1, height: 38, border: '1px solid var(--line-12)', borderRadius: 12, background: 'var(--surface-2)', color: 'var(--muted)', font: "500 11.5px 'Golos Text',sans-serif", display: 'grid', placeItems: 'center', whiteSpace: 'nowrap' }}>Нет ссылки</div>
                  )
                }
              />
            ))}
            {matches.length === 0 && (
              <div style={{ padding: '18px 2px', font: "400 13.5px/1.5 'Golos Text',sans-serif", color: 'var(--ink-45)' }}>
                Взаимных пока нет. Лайкни в ответ тех, кто симпатизирует, — и появится чат.
              </div>
            )}
          </>
        )}
        {tab === 'incoming' && (
          <>
            {likes.map((c) => (
              <CompactCard
                key={c.id}
                card={c}
                onOpen={() => open(c.id)}
                action={
                  <>
                    <HoverButton onClick={(e) => { e.stopPropagation(); void skipBack(c.id); }} style={{ flex: 'none', width: 38, height: 38, border: '1px solid var(--line-12)', borderRadius: 12, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}>
                      <IconClose size={16} stroke="var(--ink-40)" />
                    </HoverButton>
                    <HoverButton onClick={(e) => { e.stopPropagation(); likeBack(c.id); }} style={{ flex: 1, height: 38, border: 0, borderRadius: 12, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 12px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, whiteSpace: 'nowrap' }} hover={{ background: 'var(--accent-strong)' }}>
                      <IconHeart size={15} stroke="var(--on-accent)" />В ответ
                    </HoverButton>
                  </>
                }
              />
            ))}
            {likes.length === 0 && (
              <div style={{ padding: '18px 2px', font: "400 13.5px/1.5 'Golos Text',sans-serif", color: 'var(--ink-45)' }}>
                Пока никто не лайкнул. Лайкай сам — люди отвечают взаимностью.
              </div>
            )}
          </>
        )}

        {tab === 'openers' && (
          <>
            {openers.map((c) => (
              <CompactCard
                key={c.id}
                card={c}
                onOpen={() => open(c.id)}
                action={
                  c.hasTg ? (
                    <HoverButton onClick={(e) => { e.stopPropagation(); write(c.tg, c.id); }} style={{ flex: 1, height: 38, border: 0, borderRadius: 12, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 12px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }} hover={{ background: 'var(--surface-strong-hover)' }}>
                      Написать в Telegram
                    </HoverButton>
                  ) : (
                    <div style={{ flex: 1, height: 38, border: '1px solid var(--line-12)', borderRadius: 12, background: 'var(--surface-2)', color: 'var(--muted)', font: "500 11.5px 'Golos Text',sans-serif", display: 'grid', placeItems: 'center', whiteSpace: 'nowrap' }}>Нет ссылки</div>
                  )
                }
              />
            ))}
            {openers.length === 0 && (
              <div style={{ padding: '18px 2px', font: "400 13.5px/1.5 'Golos Text',sans-serif", color: 'var(--ink-45)' }}>
                Пока никто не переходил в твой Telegram через gaz. Когда кто-то откроет твой чат из карточки — появится здесь.
              </div>
            )}
          </>
        )}


        {store.state.loadingMore && (store.state.likesCursor != null || store.state.matchesCursor != null || store.state.openersCursor != null) && (
          <div style={{ textAlign: 'center', padding: '2px 0 4px', font: "500 12.5px 'Golos Text',sans-serif", color: 'var(--muted)' }}>Загрузка…</div>
        )}
      </PullToRefresh>
    </>
  );
}

export function Likes({ store }: { store: Store }) {
  const { state, setLikesView } = store;
  const me = state.me;
  const likes = useMemo(() => state.likesPeople.map((p) => cardOf(p, me)), [state.likesPeople, me]);
  const matches = useMemo(() => state.matchesPeople.map((p) => cardOf(p, me)), [state.matchesPeople, me]);
  const openers = useMemo(() => state.openersPeople.map((p) => cardOf(p, me)), [state.openersPeople, me]);

  // Локально отвеченные в разборе id (карточка исчезает сразу, без перезагрузки).
  const [answered, setAnswered] = useState<number[]>([]);
  const answeredSet = useMemo(() => new Set(answered), [answered]);
  const queue = useMemo(() => likes.filter((c) => !answeredSet.has(c.id)), [likes, answeredSet]);
  const totalRef = useRef(0);

  const inQueue = state.likesView === 'queue';

  useEffect(() => {
    if (inQueue) {
      totalRef.current = likes.length;
      setAnswered([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inQueue]);

  const isDemo = import.meta.env.DEV && !!new URLSearchParams(location.search).get('demo');
  useEffect(() => {
    if (inQueue && totalRef.current > 0 && queue.length === 0) {
      setLikesView('list');
      if (!isDemo) void store.loadLikes();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inQueue, queue.length]);

  const queueShown = inQueue && queue.length > 0;

  const answer = (id: number, like: boolean) => {
    if (like) store.like(id);
    else store.skip(id);
    setAnswered((a) => (a.indexOf(id) >= 0 ? a : [...a, id]));
  };

  const subtitle = queueShown
    ? `${totalRef.current} всего · разбери по одному`
    : matches.length + likes.length === 0
    ? 'Пока пусто'
    : 'Новых нет · всё разобрано';

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', background: 'var(--surface-2)' }}>
      <div style={{ flex: 'none', padding: '14px 18px 12px 20px', display: 'flex', alignItems: 'center', gap: 11, borderBottom: '1px solid var(--line-07)', background: 'var(--surface)' }}>
        {queueShown && (
          <HoverButton onClick={() => setLikesView('list')} style={{ width: 32, height: 32, flex: 'none', border: 0, borderRadius: 11, background: 'var(--line-06)', display: 'grid', placeItems: 'center' }} hover={{ background: 'var(--line-10)' }}>
            <IconBack size={17} stroke="var(--ink)" />
          </HoverButton>
        )}
        <div style={{ minWidth: 0 }}>
          <div style={{ font: "800 19px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.04em' }}>Симпатии</div>
          <div style={{ marginTop: 4, font: "500 11.5px 'Golos Text',sans-serif", color: 'var(--ink-60)', whiteSpace: 'nowrap' }}>{subtitle}</div>
        </div>
      </div>

      {queueShown ? (
        <Queue
          cards={queue}
          total={totalRef.current || likes.length}
          onLike={(id) => answer(id, true)}
          onSkip={(id) => answer(id, false)}
        />
      ) : (
        <LikesList store={store} likes={likes} matches={matches} openers={openers} />
      )}
    </div>
  );
}
