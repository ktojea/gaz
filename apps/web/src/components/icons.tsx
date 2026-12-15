// SVG-иконки, перенесённые 1:1 из эталона (screen-1a.template.html).
import type { CSSProperties } from 'react';

const base: CSSProperties = { display: 'block', flex: 'none' };

type P = { size?: number; stroke?: string; style?: CSSProperties };

// Обмен «ищу ⇄ могу» — две встречные стрелки (замена эмодзи ↔).
export function IconSwap({ size = 28, stroke = 'var(--accent-strong)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M4 8.5h13" />
      <path d="M14 5.5l3 3-3 3" />
      <path d="M20 15.5H7" />
      <path d="M10 12.5l-3 3 3 3" />
    </svg>
  );
}

export function IconBack({ size = 17, stroke = 'var(--ink)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M14.5 5.5L8 12l6.5 6.5" />
    </svg>
  );
}

export function IconDots({ size = 16, fill = 'var(--muted)', style }: P & { fill?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={fill} stroke="none" style={{ ...base, ...style }}>
      <circle cx="5" cy="12" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="19" cy="12" r="1.6" />
    </svg>
  );
}

export function IconClose({ size = 16, stroke = 'var(--muted)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </svg>
  );
}

// Двое людей — для счётчика приглашённых.
export function IconUsers({ size = 16, stroke = 'var(--ink)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
      <path d="M16 5.2a3.2 3.2 0 0 1 0 6.1" />
      <path d="M17.5 14.2c2.2.5 3.8 2.3 3.8 4.8" />
    </svg>
  );
}

// Закладка — «Мои» (список своих событий/проектов).
export function IconBookmark({ size = 18, stroke = 'var(--ink)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M6 4.5h12a1 1 0 0 1 1 1V20l-7-4-7 4V5.5a1 1 0 0 1 1-1Z" />
    </svg>
  );
}

// Часы с круговой стрелкой — «мои / история».
export function IconHistory({ size = 18, stroke = 'var(--ink)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  );
}

// Один человек — для вкладки «Профиль».
export function IconUser({ size = 16, stroke = 'var(--ink)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 19.5c0-3.6 3.1-6 7-6s7 2.4 7 6" />
    </svg>
  );
}

// Копировать — две карточки внахлёст.
export function IconCopy({ size = 16, stroke = 'var(--on-strong)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <rect x="9" y="9" width="11" height="11" rx="2.5" />
      <path d="M15 5.5H6A2.5 2.5 0 0 0 3.5 8v9" />
    </svg>
  );
}

// ── Иконки для активностей ──
export function IconCalendar({ size = 15, stroke = 'currentColor', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
    </svg>
  );
}
export function IconPin({ size = 15, stroke = 'currentColor', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M12 21c4.5-4 6.5-7 6.5-10a6.5 6.5 0 1 0-13 0c0 3 2 6 6.5 10z" />
      <circle cx="12" cy="11" r="2.3" />
    </svg>
  );
}
export function IconBall({ size = 18, stroke = '#fff', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 6.5l3.8 2.8-1.5 4.5h-4.6L8.2 9.3z" />
      <path d="M12 6.5V3.5M15.8 9.3l2.8-1M14.3 13.8l1.8 2.4M9.7 13.8l-1.8 2.4M8.2 9.3l-2.8-1" />
    </svg>
  );
}
export function IconBook({ size = 18, stroke = '#fff', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M12 6c-1.8-1.2-4-1.8-6.5-1.8V17c2.5 0 4.7.6 6.5 1.8 1.8-1.2 4-1.8 6.5-1.8V4.2C16 4.2 13.8 4.8 12 6z" />
      <path d="M12 6v12.8" />
    </svg>
  );
}
export function IconGlass({ size = 18, stroke = '#fff', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M5 4h14l-6 8v6M13 18h4M13 18h-4M5 4l8 8" />
    </svg>
  );
}
export function IconGamepad({ size = 18, stroke = '#fff', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <rect x="2.5" y="7.5" width="19" height="9.5" rx="4.75" />
      <path d="M7 11v3M5.5 12.5h3M15.5 12h.01M18 13.5h.01" />
    </svg>
  );
}
export function IconStar({ size = 18, stroke = '#fff', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M12 4l2.3 4.9 5.2.7-3.8 3.6 1 5.2L12 16.9 7.3 18.4l1-5.2L4.5 9.6l5.2-.7z" />
    </svg>
  );
}

export function IconSearch({ size = 19, stroke = 'var(--ink-62)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <circle cx="11" cy="11" r="6" />
      <path d="M15.4 15.4L21 21" />
    </svg>
  );
}

export function IconUp({ size = 19, stroke = 'var(--ink-62)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M12 15.5V4.5M7 9.5L12 4.5l5 5" />
      <path d="M4.5 19.5h15" />
    </svg>
  );
}

export function IconTopics({ size = 19, stroke = 'var(--ink-62)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M9.5 4.5L7.5 19.5M16.5 4.5l-2 15M4.5 9.5h15M3.5 14.5h15" />
    </svg>
  );
}

export function IconClock({ size = 19, stroke = 'var(--ink-62)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <circle cx="12" cy="12" r="7.5" />
      <path d="M12 8v4.4l3 1.9" />
    </svg>
  );
}

export function IconBriefcase({ size = 19, stroke = 'var(--ink-62)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <rect x="3.5" y="7.5" width="17" height="12" rx="2.5" />
      <path d="M8.5 7.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5M3.5 12.5h17" />
    </svg>
  );
}

// Кубок — рейтинг по приглашённым.
export function IconTrophy({ size = 20, stroke = 'var(--ink)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M6 4h12v4a6 6 0 0 1-12 0V4Z" />
      <path d="M6 6H4a2 2 0 0 0 0 4h2M18 6h2a2 2 0 0 1 0 4h-2" />
      <path d="M9.5 14.5 9 18h6l-.5-3.5M8 21h8M10 21v-2M14 21v-2" />
    </svg>
  );
}

export function IconHeart({ size = 22, stroke = 'var(--on-accent)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M12 20s-7-4.3-7-9.4A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 7 3.4C19 15.7 12 20 12 20Z" />
    </svg>
  );
}

export function IconChevron({ size = 15, stroke = 'var(--ink)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M9.5 5.5L16 12l-6.5 6.5" />
    </svg>
  );
}

export function IconChevronUp({ size = 18, stroke = 'var(--ink-35)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M5.5 14.5L12 8l6.5 6.5" />
    </svg>
  );
}

export function IconPlus({ size = 15, stroke = 'rgba(255,255,255,.55)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M12 5.5v13M5.5 12h13" />
    </svg>
  );
}

export function IconLink({ size = 19, stroke = 'var(--ink-62)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M10 13.5a3.5 3.5 0 0 0 5 0l2.5-2.5a3.5 3.5 0 0 0-5-5l-1.3 1.3" />
      <path d="M14 10.5a3.5 3.5 0 0 0-5 0L6.5 13a3.5 3.5 0 0 0 5 5l1.3-1.3" />
    </svg>
  );
}

export function IconCheck({ size = 44, stroke = 'var(--on-accent)', style }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ ...base, ...style }}>
      <path d="M4.5 12.5l5.5 5.5L20 6.5" />
    </svg>
  );
}
