// Общие секции карточки (Ищет / Может / Темы / Сейчас) и шапка — как в эталоне.
import { useState, type CSSProperties, type ReactNode } from 'react';
import type { Card } from '../state/types';
import { IconBriefcase, IconClock, IconLink, IconSearch, IconTopics, IconUp, IconUsers } from './icons';
import { LinksBlock } from './LinksBlock';
import { Marquee } from './Marquee';
import { AvatarButton } from './PhotoViewer';
import { AchievementSection } from './AchievementSection';

const rowStyle: CSSProperties = {
  display: 'flex',
  gap: 12,
  padding: '12px 0',
  borderTop: '1px solid var(--line-10)',
};
const iconWrap: CSSProperties = {
  width: 24,
  height: 24,
  flex: 'none',
  marginTop: 1,
  display: 'grid',
  placeItems: 'center',
};
const rowTitle: CSSProperties = {
  font: "700 12.5px/1 'Golos Text',sans-serif",
  color: 'var(--ink)',
  whiteSpace: 'nowrap',
};
const tagsWrap: CSSProperties = {
  marginTop: 6,
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 8,
  font: "500 14px/1.5 'Golos Text',sans-serif",
};
// inline-block (не inline-flex): text-overflow работает только в блочном контейнере.
// maxWidth не даёт одиночному длинному тегу вылезти за карточку — режем многоточием.
const chipBase: CSSProperties = {
  display: 'inline-block',
  padding: '4px 11px',
  borderRadius: 999,
  whiteSpace: 'nowrap',
  lineHeight: 1.2,
  maxWidth: '100%',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
};
const hotTag: CSSProperties = {
  ...chipBase,
  fontWeight: 700,
  color: 'var(--ink)',
  background: 'var(--accent-chip-bg)',
  border: '1px solid var(--accent-chip-border)',
};
const coldTag: CSSProperties = {
  ...chipBase,
  color: 'var(--ink-62)',
  background: 'var(--line-05)',
  border: '1px solid var(--line-10)',
};
const moreTag: CSSProperties = {
  ...chipBase,
  fontWeight: 700,
  color: 'var(--ink-60)',
  background: 'var(--line-06)',
  border: '1px solid var(--line-10)',
};
// В ленте (compact) чипы могут ужиматься, «+N» не ужимается — как в списке.
const denseChipOverride: CSSProperties = { flex: '0 1 auto', minWidth: 0 };
const denseMoreOverride: CSSProperties = { flex: 'none' };

// В компактной ленте не показываем стену чипов: берём топ-N (сначала «горячие»),
// остальное сворачиваем в пилюлю «+N». В полном шите (compact=false) — всё, с переносом.
const COMPACT_MAX = 4;
function capTags(hot: string[], cold: string[], max: number) {
  const hotShown = hot.slice(0, max);
  const coldShown = cold.slice(0, Math.max(0, max - hotShown.length));
  const rest = hot.length + cold.length - hotShown.length - coldShown.length;
  return { hotShown, coldShown, rest };
}

export function InfoRow({
  icon,
  title,
  children,
  lastBorder,
  dense,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  lastBorder?: boolean;
  // dense — единая одна строка (без переноса), чтобы категории занимали одинаковое место
  dense?: boolean;
}) {
  const rowBase = lastBorder ? { ...rowStyle, borderBottom: '1px solid var(--line-10)' } : rowStyle;
  return (
    <div style={rowBase}>
      <div style={iconWrap}>{icon}</div>
      <div style={{ minWidth: 0, ...(dense ? { overflow: 'hidden', width: '100%' } : {}) }}>
        <div style={rowTitle}>{title}</div>
        <div style={dense ? { ...tagsWrap, flexWrap: 'nowrap', overflow: 'hidden', height: 26 } : tagsWrap}>{children}</div>
      </div>
    </div>
  );
}

// Блок секций «Ищет / Может / Темы / Сейчас» для полной карточки и ленты.
// compact — режим для ленты: чипы не заворачиваются стеной, лишнее прячется в «+N».
export function CardSections({ card, compact }: { card: Card; compact?: boolean }) {
  const seek = compact ? capTags(card.seekHot, card.seekCold, COMPACT_MAX) : null;
  const offer = compact ? capTags(card.offerHot, card.offerCold, COMPACT_MAX) : null;
  // В компактной ленте показываем только сводку (Ищет/Может/Темы). Работа/Сейчас/Ссылки —
  // только в полном профиле, чтобы карточка-сводка всегда влезала в экран.
  const showWork = !compact && card.hasWork;
  const showNow = !compact && card.hasNow;
  const showLinks = !compact && card.hasLinks;
  const showAch = !compact && (card.achievements?.length ?? 0) > 0;
  const topicsLast = compact || (!showWork && !showNow && !showLinks && !showAch);

  // Чипы: в ленте (compact) первым ужимается ПОСЛЕДНИЙ (flexShrink 30 — многоточие у него),
  // но остальные тоже могут чуть ужаться (flexShrink 1), чтобы при сильном переполнении
  // ни один чип не резался краем карточки/экрана.
  const renderChips = (hot: string[], cold: string[]) => {
    const items = [...hot.map((t) => ({ t, hot: true })), ...cold.map((t) => ({ t, hot: false }))];
    return items.map((x, i) => {
      const isLast = i === items.length - 1;
      const base = x.hot ? hotTag : coldTag;
      const style = compact ? { ...base, ...denseChipOverride, flexShrink: isLast ? 30 : 1 } : base;
      return (
        <span key={i} style={style}>
          {x.t}
        </span>
      );
    });
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <InfoRow icon={<IconSearch />} title="Ищет" dense={compact}>
        {renderChips(seek ? seek.hotShown : card.seekHot, seek ? seek.coldShown : card.seekCold)}
        {seek && seek.rest > 0 && <span style={compact ? { ...moreTag, ...denseMoreOverride } : moreTag}>+{seek.rest}</span>}
      </InfoRow>
      <InfoRow icon={<IconUp />} title="Может" dense={compact}>
        {renderChips(offer ? offer.hotShown : card.offerHot, offer ? offer.coldShown : card.offerCold)}
        {offer && offer.rest > 0 && <span style={compact ? { ...moreTag, ...denseMoreOverride } : moreTag}>+{offer.rest}</span>}
      </InfoRow>
      <InfoRow icon={<IconTopics />} title="Темы" lastBorder={topicsLast} dense={compact}>
        <span
          style={
            compact
              ? { color: 'var(--ink-70)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }
              : { color: 'var(--ink-70)' }
          }
        >
          {card.topicsLine}
        </span>
      </InfoRow>
      {showWork && (
        <InfoRow icon={<IconBriefcase />} title="Работа" lastBorder={!showNow && !showLinks && !showAch}>
          <span style={{ color: 'var(--ink-70)' }}>{card.workLine}</span>
        </InfoRow>
      )}
      {showNow && (
        <InfoRow icon={<IconClock />} title="Сейчас" lastBorder={!showLinks && !showAch}>
          <span
            style={
              compact
                ? { color: 'var(--ink-70)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }
                : { color: 'var(--ink-70)' }
            }
          >
            {card.nowLine}
          </span>
        </InfoRow>
      )}
      {showLinks && (
        <InfoRow icon={<IconLink />} title="Ссылки" lastBorder={!showAch}>
          <LinksBlock links={card.links} />
        </InfoRow>
      )}
      {showAch && <AchievementSection items={card.achievements} lastBorder />}
    </div>
  );
}

// Бейдж «N совпадений · пара»
export function MatchBadge({ card }: { card: Card }) {
  if (!card.hasMatch) return null;
  return (
    <div
      style={{
        marginTop: 14,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        alignSelf: 'flex-start',
        padding: '7px 11px',
        borderRadius: 11,
        background: 'var(--accent-badge)',
      }}
    >
      <span
        style={{
          font: "700 10.5px 'Golos Text',sans-serif",
          letterSpacing: '.06em',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
          flex: 'none',
          color: 'var(--ink)',
        }}
      >
        {card.matchLabel}
      </span>
      <span
        style={{
          font: "500 12px 'Golos Text',sans-serif",
          color: 'var(--ink-60)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {card.matchPair}
      </span>
    </div>
  );
}

// Шапка карточки: аватар-паттерн + имя + мета
export function CardHead({ card }: { card: Card }) {
  const [refInfo, setRefInfo] = useState(false);
  return (
    <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
      <AvatarButton
        initial={card.initial}
        photoUrl={(card as { photoUrl?: string }).photoUrl}
        style={{
          width: 56,
          height: 56,
          flex: 'none',
          borderRadius: 18,
          background:
            'repeating-linear-gradient(135deg,var(--line-10) 0 3px,var(--line-03) 3px 7px)',
          display: 'grid',
          placeItems: 'center',
          font: "700 20px 'Wix Madefor Display',sans-serif",
          color: 'var(--ink-45)',
        }}
      >
        {card.initial}
      </AvatarButton>
      <div style={{ minWidth: 0, flex: 1, overflow: 'hidden' }}>
        <Marquee trackStyle={{ font: "800 30px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.05em' }}>
          {card.name}{card.age ? <span style={{ color: 'var(--muted)', fontWeight: 600, fontSize: '0.72em' }}>,{' '}{card.age}</span> : null}
        </Marquee>
        <Marquee
          style={{ marginTop: 6 }}
          trackStyle={{
            font: "500 12.5px/1.35 'Golos Text',sans-serif",
            color: 'var(--muted)',
          }}
        >
          {card.meta}{card.levelLabel ? ' · ' + card.levelLabel : ''}
        </Marquee>
      </div>
      {(card.referralCount ?? 0) > 0 && (
        <span style={{ flex: 'none', position: 'relative' }}>
          <span
            onClick={(e) => { e.stopPropagation(); setRefInfo((v) => !v); }}
            title={`Пригласил(а) ${card.referralCount}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 12, background: 'var(--accent-badge)', color: 'var(--ink)', font: "700 13px 'Golos Text',sans-serif", cursor: 'pointer' }}
          >
            <IconUsers size={14} stroke="var(--ink)" />
            {card.referralCount}
          </span>
          {refInfo && (
            <span
              onClick={(e) => { e.stopPropagation(); setRefInfo(false); }}
              style={{ position: 'absolute', top: 'calc(100% + 6px)', right: 0, zIndex: 5, width: 210, padding: '9px 11px', borderRadius: 12, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "400 11.5px/1.45 'Golos Text',sans-serif", boxShadow: '0 8px 22px var(--shadow-strong)' }}
            >
              Сколько человек зашли в gaz по приглашению этого пользователя.
            </span>
          )}
        </span>
      )}
    </div>
  );
}
