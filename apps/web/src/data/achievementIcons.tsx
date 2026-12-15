// Иконки достижений (SPEC-ACH-01): ключ → single-path SVG. Единый стиль апки
// (stroke 1.7, viewBox 24). Набор ключей = AchievementIconEnum на бэке (@gaz/shared).
// Графика — черновая (заменит дизайнер); функционально набор полный.
import type { CSSProperties } from 'react';

export const ACH_ICON_PATHS = {
  trophy: 'M8 4.5h8v4a4 4 0 0 1-8 0v-4M8 6H5.5v1.6A2.4 2.4 0 0 0 8 10M16 6h2.5v1.6A2.4 2.4 0 0 1 16 10M12 12.5v3.5M8.5 19.5h7',
  medal: 'M9.5 4l2.5 4 2.5-4M12 20a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 14.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z',
  star: 'M12 4l2.3 4.9 5.2.6-3.9 3.6 1 5.3L12 16.4 7.4 18.9l1-5.3L4.5 9.5l5.2-.6z',
  crown: 'M4 8l3.5 8h9L20 8l-4.5 3.5L12 6l-3.5 5.5z',
  fire: 'M12 3c2 3 4 4 4 8a4 4 0 0 1-8 0c0-2 1-3 2-4 0 1.2.8 1.8 1.3 2 .3-2-1-3.5.7-6z',
  target: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 11.8a.2.2 0 1 0 0 .4.2.2 0 0 0 0-.4z',
  rocket: 'M12 3c3 2 4.5 6 4.5 9.5L12 16l-4.5-3.5C7.5 9 9 5 12 3zM12 8.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM7.5 14L6 16l2 .5M16.5 14L18 16l-2 .5M9.5 17c0 2 2.5 3 2.5 3s2.5-1 2.5-3',
  bulb: 'M9.5 16a5.5 5.5 0 1 1 5 0v1.5h-5zM9.5 19h5M10.5 21h3',
  flag: 'M6.5 4v16M6.5 5h10l-2 3.5 2 3.5h-10',
  sparkle: 'M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7z',
  code: 'M9 7l-5 5 5 5M15 7l5 5-5 5',
  brush: 'M14.5 4.5l5 5-7.5 7.5c-1 1-2.5 1-3.5 0s-1-2.5 0-3.5zM6 15c-2 .5-2 4-3 5 1 0 4.5 0 5-3',
  pen: 'M4 20l1.2-4.2L16 5l3 3L8.2 18.8zM14.5 6.5l3 3',
  book: 'M5 5.5A1.5 1.5 0 0 1 6.5 4H18v13H6.5A1.5 1.5 0 0 0 5 18.5zM5 18.5A1.5 1.5 0 0 1 6.5 17H18v3H6.5A1.5 1.5 0 0 1 5 18.5z',
  graduation: 'M3 9.5l9-3.5 9 3.5-9 3.5zM7 11.5v3.5c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-3.5M20.5 10v4.5',
  mic: 'M12 4a2.5 2.5 0 0 1 2.5 2.5V11a2.5 2.5 0 0 1-5 0V6.5A2.5 2.5 0 0 1 12 4zM6.5 11a5.5 5.5 0 0 0 11 0M12 16.5V20M9 20h6',
  camera: 'M4 8.5h3L8.3 6.5h7.4L17 8.5h3v10H4zM12 9.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  music: 'M9 17.5V6l9-2v11.5M9 17.5a2.5 2 0 1 1-5 0 2.5 2 0 0 1 5 0zM18 15.5a2.5 2 0 1 1-5 0 2.5 2 0 0 1 5 0z',
  ball: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8l3.8 2.8-1.5 4.5h-4.6L8.2 10.8z',
  chess: 'M9 20h6M8.5 20l.5-5h6l.5 5M9 15l-.5-3h7l-.5 3M10 12V9M14 12V9M9 9h6l-1-3-2 1.5L10 6z',
  flask: 'M9.5 4h5M11 4v5.5L6.5 17a2 2 0 0 0 1.8 3h7.4a2 2 0 0 0 1.8-3L13 9.5V4M8.5 15h7',
  briefcase: 'M4 8.5h16v10H4zM9 8.5V6.5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6.5v2M4 13h16',
  handshake: 'M3.5 11l4-3.5 3 1.5h3l4 3.5M3.5 11v3l3.5 3 2-2 2 1.5 2.5-1 3.5-4v-2.5M10.5 9l2 2',
  heart: 'M12 20s-6.5-4-6.5-9A4 4 0 0 1 12 7.5 4 4 0 0 1 18.5 11c0 5-6.5 9-6.5 9z',
} as const;

/** Ключ иконки достижения (должен совпадать с AchievementIconEnum на бэке). */
export type AchievementIcon = keyof typeof ACH_ICON_PATHS;

/** Порядок ключей для сетки выбора. */
export const ACH_ICON_KEYS = Object.keys(ACH_ICON_PATHS) as AchievementIcon[];

/** Иконка достижения по ключу. Неизвестный ключ → трофей (обратная совместимость). */
export function AchIcon({ icon, size = 15, stroke = 'var(--ink-62)', style }: { icon: string; size?: number; stroke?: string; style?: CSSProperties }) {
  const d = ACH_ICON_PATHS[icon as AchievementIcon] ?? ACH_ICON_PATHS.trophy;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flex: 'none', ...style }}>
      <path d={d} />
    </svg>
  );
}
