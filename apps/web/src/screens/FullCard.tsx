// Полная карточка — нижний шит (bottom sheet, анимация sheet + drag-to-close).
// Меню: пожаловаться/заблокировать.
import { useRef, useState } from 'react';
import type { Store } from '../state/store';
import { cardOf } from '../state/selectors';
import { CardHead, CardSections, MatchBadge } from '../components/CardSections';
import { HoverButton } from '../components/Hoverable';
import { IconBack, IconClose, IconDots, IconHeart } from '../components/icons';

// Порог перетаскивания вниз, после которого шит закрывается.
const CLOSE_THRESHOLD = 90;

// Причины жалобы (пункт 4).
const REPORT_REASONS = ['Спам или реклама', 'Оскорбления', 'Фейковый профиль', 'Неуместный контент', 'Другое'];

export function FullCard({ store }: { store: Store }) {
  const { state, closeCard, toggleMenu, report, block, likeCard, skipCard, write } = store;
  const [reportOpen, setReportOpen] = useState(false);
  const [drag, setDrag] = useState(0); // текущее смещение шита вниз, px
  const dragging = useRef(false);
  const startY = useRef(0);
  const openP = state.openCard;
  if (!openP) return null;
  const card = cardOf(openP, state.me);

  // Drag-to-close: жест начинается на «ручке»/хедере шита. Тянем вниз пальцем/мышью —
  // если увели больше порога, зовём closeCard, иначе шит «отпружинивает» на место.
  const onPointerDown = (e: React.PointerEvent) => {
    dragging.current = true;
    startY.current = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    const dy = e.clientY - startY.current;
    setDrag(dy > 0 ? dy : 0); // тянем только вниз
  };
  const onPointerUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    if (drag > CLOSE_THRESHOLD) closeCard();
    else setDrag(0);
  };

  return (
    <div
      onClick={closeCard}
      style={{ position: 'absolute', inset: 0, zIndex: 15, background: 'var(--overlay)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          maxHeight: '92%',
          background: 'var(--surface)',
          borderRadius: '26px 26px 0 0',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          transform: drag ? `translateY(${drag}px)` : undefined,
          transition: dragging.current ? 'none' : 'transform .22s cubic-bezier(.22,1,.36,1)',
          animation: 'sheet .24s cubic-bezier(.22,1,.36,1) both',
          boxShadow: '0 -12px 40px var(--shadow-strong)',
        }}
      >
        {/* Ручка + хедер — зона захвата для drag-to-close */}
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          style={{ flex: 'none', touchAction: 'none', cursor: 'grab' }}
        >
          <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0 2px' }}>
            <span style={{ width: 40, height: 4, borderRadius: 2, background: 'var(--line-14)' }} />
          </div>
          <div style={{ padding: '6px 20px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderBottom: '1px solid var(--line-07)' }}>
            <HoverButton onClick={closeCard} style={{ height: 40, padding: '0 14px 0 10px', border: '1px solid var(--line-12)', borderRadius: 13, background: 'var(--surface)', font: "600 13.5px 'Golos Text',sans-serif", whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 6 }} hover={{ borderColor: 'var(--ink)' }}>
              <IconBack size={16} />
              Назад
            </HoverButton>
            <HoverButton onClick={toggleMenu} style={{ width: 40, height: 40, border: '1px solid var(--line-12)', borderRadius: 13, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}>
              <IconDots />
            </HoverButton>
          </div>
        </div>

        {state.menuOpen && (
          <div style={{ position: 'absolute', right: 20, top: 66, zIndex: 5, width: 210, padding: 6, background: 'var(--surface)', border: '1px solid var(--line-12)', borderRadius: 16, boxShadow: '0 14px 40px var(--shadow-strong)', display: 'flex', flexDirection: 'column', gap: 2, animation: 'fu .16s ease-out both' }}>
            <HoverButton onClick={() => { toggleMenu(); setReportOpen(true); }} style={{ textAlign: 'left', minHeight: 42, padding: '10px 12px', border: 0, borderRadius: 11, background: 'transparent', font: "500 14px 'Golos Text',sans-serif", color: 'var(--ink)' }} hover={{ background: 'var(--line-05)' }}>
              Пожаловаться
            </HoverButton>
            <HoverButton onClick={block} style={{ textAlign: 'left', minHeight: 42, padding: '10px 12px', border: 0, borderRadius: 11, background: 'transparent', font: "500 14px 'Golos Text',sans-serif", color: 'var(--danger)' }} hover={{ background: 'var(--line-05)' }}>
              Заблокировать
            </HoverButton>
          </div>
        )}

        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 22px 10px', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <CardHead card={card} />
        <MatchBadge card={card} />
        {/* Полный профиль — «о себе» открыто целиком, без «читать дальше» (пункт 2). */}
        <div style={{ marginTop: 18, font: "400 15.5px/1.55 'Golos Text',sans-serif", textWrap: 'pretty' }}>
          {card.about}
        </div>
        <div style={{ marginTop: 20 }}>
          <CardSections card={card} />
        </div>
        </div>

        <div style={{ flex: 'none', padding: '12px 20px 18px', borderTop: '1px solid var(--line-07)', display: 'flex', gap: 9 }}>
        {card.hasTg ? (
          <button onClick={() => write(card.tg, card.id)} style={{ flex: 1, height: 54, border: 0, borderRadius: 17, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 15px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }}>
            Написать в Telegram
          </button>
        ) : (
          <div style={{ flex: 1, minHeight: 54, border: '1px solid var(--line-12)', borderRadius: 17, background: 'var(--surface-2)', color: 'var(--ink-60)', font: "500 12.5px/1.25 'Golos Text',sans-serif", padding: '0 12px', display: 'flex', alignItems: 'center', textAlign: 'left' }}>
            Прямой ссылки в Telegram нет — лайкни, и если ответит взаимно, свяжетесь
          </div>
        )}
        {card.likedByMe || state.liked.indexOf(card.id) >= 0 ? (
          <div style={{ flex: 'none', height: 54, padding: '0 16px', display: 'flex', alignItems: 'center', gap: 8, border: 0, borderRadius: 17, background: 'var(--accent-badge)', color: 'var(--ink)', font: "700 14px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }}>
            <IconHeart size={18} />Ты лайкнул
          </div>
        ) : (
          <>
            <button onClick={skipCard} style={{ width: 54, height: 54, flex: 'none', border: '1px solid var(--line-12)', borderRadius: 17, background: 'var(--surface)', display: 'grid', placeItems: 'center' }}>
              <IconClose size={20} />
            </button>
            <button onClick={likeCard} style={{ width: 54, height: 54, flex: 'none', border: 0, borderRadius: 17, background: 'var(--accent)', display: 'grid', placeItems: 'center' }}>
              <IconHeart />
            </button>
          </>
        )}
        </div>
      </div>

      {reportOpen && (
        <div
          onClick={(e) => { e.stopPropagation(); setReportOpen(false); }}
          style={{ position: 'absolute', inset: 0, zIndex: 10, background: 'var(--overlay)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ background: 'var(--surface)', borderRadius: '24px 24px 0 0', padding: '14px 20px 24px', animation: 'sheet .24s cubic-bezier(.22,1,.36,1) both', boxShadow: '0 -12px 40px var(--shadow-strong)' }}>
            <div style={{ width: 40, height: 4, borderRadius: 2, background: 'var(--line-14)', margin: '0 auto 14px' }} />
            <div style={{ font: "800 20px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.04em', marginBottom: 4 }}>Причина жалобы</div>
            <div style={{ font: "400 13px/1.4 'Golos Text',sans-serif", color: 'var(--muted)', marginBottom: 14 }}>Выбери, что не так — отправим модераторам.</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {REPORT_REASONS.map((r) => (
                <HoverButton key={r} onClick={() => { setReportOpen(false); report(r); closeCard(); }} style={{ textAlign: 'left', minHeight: 50, padding: '0 16px', border: '1px solid var(--line-12)', borderRadius: 14, background: 'var(--surface)', font: "600 14.5px 'Golos Text',sans-serif", color: 'var(--ink)' }} hover={{ borderColor: 'var(--ink)', background: 'var(--line-04)' }}>
                  {r}
                </HoverButton>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
