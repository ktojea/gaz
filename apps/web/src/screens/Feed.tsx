// Лента (feed): крупные карточки со scroll-snap, кнопки лайк/пропуск/написать.
import { useEffect } from 'react';
import type { Store } from '../state/store';
import { cardOf, filterPeople } from '../state/selectors';
import { CardHead, CardSections, MatchBadge } from '../components/CardSections';
import { HoverButton } from '../components/Hoverable';
import { IconChevron, IconChevronUp, IconClose, IconHeart } from '../components/icons';

export function Feed({ store }: { store: Store }) {
  const { state, like, skip, write, open, resetSkipped, loadMorePeople } = store;
  const me = state.me;
  // В ленте прячем тех, с кем уже провзаимодействовали. Различаем лайк и пропуск:
  //  - лайкнутых (серверный likedByMe или клиентский liked) прячем всегда;
  //  - серверный пропуск (reactedByMe && !likedByMe) прячем, пока не нажали «Вернуть пропущенных»;
  //  - пропуск этой сессии (client skipped) прячем всегда — иначе только что свайпнутый вернётся.
  const feedPeople = filterPeople(state).filter((p) => {
    const likedAny = p.likedByMe || state.liked.indexOf(p.id) >= 0;
    const serverSkip = !!p.reactedByMe && !p.likedByMe;
    const sessionSkip = state.skipped.indexOf(p.id) >= 0;
    return !likedAny && !sessionSkip && (state.revealSkipped || !serverSkip);
  });
  const feed = feedPeople.map((p, i) => ({ card: cardOf(p, me), isFirst: i === 0 }));

  // Свайп бесконечный: когда колода подходит к концу — тихо подтягиваем следующую страницу.
  useEffect(() => {
    if (feedPeople.length < 5 && state.peopleCursor && !state.loadingMore) void loadMorePeople();
  }, [feedPeople.length, state.peopleCursor, state.loadingMore, loadMorePeople]);

  if (feed.length === 0) {
    return (
      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', gap: 14, padding: '0 40px' }}>
          <div style={{ width: 76, height: 76, borderRadius: 26, background: 'repeating-linear-gradient(135deg,var(--line-09) 0 3px,var(--line-03) 3px 7px)' }} />
          <div style={{ font: "700 22px/1.1 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>Ты пролистал всех</div>
          <div style={{ font: "400 13.5px/1.5 'Golos Text',sans-serif", color: 'var(--muted)' }}>
            Новые появятся сами. Или загляни в список — там видно всех, включая пропущенных.
          </div>
          <HoverButton onClick={resetSkipped} style={{ minHeight: 46, padding: '0 18px', border: '1px solid var(--line-14)', borderRadius: 14, background: 'var(--surface)', font: "600 14px 'Golos Text',sans-serif" }}>
            Вернуть пропущенных
          </HoverButton>
        </div>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, overflowY: 'auto', scrollSnapType: 'y mandatory', minHeight: 0 }}>
      {feed.map(({ card, isFirst }) => (
        <div
          key={card.id}
          onClick={() => open(card.id)}
          style={{ height: '100%', overflow: 'hidden', scrollSnapAlign: 'start', scrollSnapStop: 'always', display: 'flex', flexDirection: 'column', position: 'relative', cursor: 'pointer' }}
        >
          {/* Карточка-сводка: контент клипается (без внутреннего скролла), свайп ведёт
              к следующему человеку; всё подробное — по тапу (полный профиль). */}
          <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', padding: '8px 22px 6px' }}>
          <CardHead card={card} />
          <MatchBadge card={card} />
          <div style={{ marginTop: 18 }}>
            <div style={{ font: "400 15.5px/1.55 'Golos Text',sans-serif", display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', textWrap: 'pretty' }}>
              {card.about}
            </div>
            <HoverButton onClick={(e) => { e.stopPropagation(); open(card.id); }} style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 5, border: 0, background: 'transparent', padding: '2px 0', font: "700 13.5px 'Golos Text',sans-serif", color: 'var(--ink)' }} hover={{ opacity: 0.6 }}>
              Читать дальше
              <IconChevron />
            </HoverButton>
          </div>
          <div style={{ marginTop: 20 }}>
            <CardSections card={card} compact />
          </div>
          </div>
          <div style={{ flex: 'none', padding: '10px 22px 18px', display: 'flex', gap: 9, alignItems: 'center' }}>
            {card.hasTg ? (
              <HoverButton onClick={(e) => { e.stopPropagation(); write(card.tg, card.id); }} style={{ flex: 1, height: 56, border: 0, borderRadius: 18, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 15.5px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }} hover={{ background: 'var(--surface-strong-hover)' }}>
                Написать в Telegram
              </HoverButton>
            ) : (
              <div style={{ flex: 1, minHeight: 56, border: '1px solid var(--line-12)', borderRadius: 18, background: 'var(--surface-2)', color: 'var(--ink-60)', font: "500 12.5px/1.3 'Golos Text',sans-serif", padding: '0 14px', display: 'flex', alignItems: 'center', textAlign: 'left' }}>
                Прямой ссылки в Telegram нет — лайкни, и если ответит взаимно, свяжетесь
              </div>
            )}
            <HoverButton onClick={(e) => { e.stopPropagation(); skip(card.id); }} style={{ width: 56, height: 56, flex: 'none', border: '1px solid var(--line-12)', borderRadius: 18, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}>
              <IconClose size={20} />
            </HoverButton>
            <HoverButton onClick={(e) => { e.stopPropagation(); like(card.id); }} style={{ width: 56, height: 56, flex: 'none', border: 0, borderRadius: 18, background: 'var(--accent)', display: 'grid', placeItems: 'center' }} hover={{ background: 'var(--accent-strong)' }}>
              <IconHeart />
            </HoverButton>
          </div>
          {isFirst && (
            <div style={{ position: 'absolute', right: 22, bottom: 88, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, pointerEvents: 'none' }}>
              <span style={{ animation: 'up 1.6s ease-in-out infinite', display: 'grid', placeItems: 'center' }}>
                <IconChevronUp />
              </span>
              <span style={{ font: "600 9.5px 'Golos Text',sans-serif", letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-30)' }}>
                листай
              </span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
