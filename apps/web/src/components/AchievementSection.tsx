// Секция «Достижения» в карточке профиля (своей и чужой) — дизайн gaz.dc.html.
// Компактные чипы [иконка · текст]; чип с описанием — кнопка с шевроном, тап
// открывает всплывашку с иконкой, названием и описанием. Чип без описания — span.
import { useState, type CSSProperties } from 'react';
import type { AchievementView } from '../api/types';
import { AchIcon } from '../data/achievementIcons';
import { HoverButton } from './Hoverable';
import { IconClose } from './icons';

const rowStyle: CSSProperties = { display: 'flex', gap: 12, padding: '12px 0', borderTop: '1px solid var(--line-10)' };
const chipBase: CSSProperties = { display: 'flex', alignItems: 'center', gap: 7, flex: 'none', maxWidth: '100%', minWidth: 0, minHeight: 34, padding: '7px 11px', borderRadius: 11, background: 'var(--line-05)', font: "600 12.5px 'Golos Text',sans-serif", color: 'var(--ink-75)' };
const titleClip: CSSProperties = { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };

export function AchievementSection({ items, lastBorder }: { items: AchievementView[] | undefined; lastBorder?: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!items || items.length === 0) return null;
  const style = lastBorder ? { ...rowStyle, borderBottom: '1px solid var(--line-10)' } : rowStyle;
  const active = open != null ? items[open] : null;
  return (
    <div style={style}>
      <div style={{ width: 24, height: 24, flex: 'none', marginTop: 1, display: 'grid', placeItems: 'center' }}>
        <AchIcon icon="trophy" size={19} stroke="var(--ink-62)" />
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ font: "700 12.5px/1 'Golos Text',sans-serif", color: 'var(--ink)', whiteSpace: 'nowrap' }}>Достижения</div>
        <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {items.map((a, i) =>
            a.description ? (
              <HoverButton
                key={i}
                onClick={(e) => { e.stopPropagation(); setOpen(i); }}
                style={{ ...chipBase, border: 0, textAlign: 'left' }}
                hover={{ background: 'var(--line-10)' }}
              >
                <AchIcon icon={a.icon} size={15} />
                <span style={titleClip}>{a.title}</span>
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="var(--ink-45)" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flex: 'none' }}>
                  <path d="M9.5 5.5L16 12l-6.5 6.5" />
                </svg>
              </HoverButton>
            ) : (
              <span key={i} style={chipBase}>
                <AchIcon icon={a.icon} size={15} />
                <span style={titleClip}>{a.title}</span>
              </span>
            ),
          )}
        </div>
      </div>

      {active && (
        <div
          onClick={(e) => { e.stopPropagation(); setOpen(null); }}
          style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'var(--overlay)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 24px' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 340, background: 'var(--surface)', borderRadius: 24, padding: '20px 20px 22px', boxShadow: '0 20px 50px var(--shadow-strong)', animation: 'pop .24s cubic-bezier(.22,1,.36,1) both' }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 13 }}>
              <div style={{ width: 48, height: 48, flex: 'none', borderRadius: 15, background: 'var(--accent-badge)', display: 'grid', placeItems: 'center' }}>
                <AchIcon icon={active.icon} size={24} stroke="var(--ink)" />
              </div>
              <div style={{ minWidth: 0, flex: 1, alignSelf: 'center' }}>
                <div style={{ font: "800 19px/1.15 'Wix Madefor Display',sans-serif", letterSpacing: '-.02em', textWrap: 'pretty' }}>{active.title}</div>
              </div>
              <HoverButton onClick={() => setOpen(null)} style={{ width: 32, height: 32, flex: 'none', border: '1px solid var(--line-12)', borderRadius: 11, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}>
                <IconClose size={15} />
              </HoverButton>
            </div>
            {active.description && (
              <div style={{ marginTop: 14, font: "400 14.5px/1.55 'Golos Text',sans-serif", color: 'var(--ink-75)', textWrap: 'pretty' }}>{active.description}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
