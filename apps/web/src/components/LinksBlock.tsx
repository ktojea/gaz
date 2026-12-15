// Блок «Ссылки»: кликабельные <a> с нормализацией href и коротким текстом (домен/путь).
import type { CSSProperties } from 'react';
import { IconLink } from './icons';

// Нормализуем href: если нет протокола — подставляем https://.
export function normalizeHref(raw: string): string {
  const s = raw.trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^\/\//.test(s)) return 'https:' + s;
  return 'https://' + s;
}

// Короткий подпись: домен без www + первый сегмент пути (если есть).
export function shortLinkLabel(raw: string): string {
  const s = raw.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  return s.replace(/\/+$/, '');
}

const linkChip: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  maxWidth: '100%',
  padding: '5px 11px 5px 9px',
  borderRadius: 999,
  background: 'var(--line-05)',
  border: '1px solid var(--line-10)',
  color: 'var(--accent-strong)',
  font: "600 13.5px/1.2 'Golos Text',sans-serif",
  textDecoration: 'none',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  cursor: 'pointer',
};

const labelStyle: CSSProperties = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  textDecoration: 'underline',
  textUnderlineOffset: 2,
};

// Список ссылок-чипов. links — уже отфильтрованные непустые строки.
export function LinksBlock({ links }: { links: string[] }) {
  const clean = links.map((l) => l.trim()).filter(Boolean);
  if (clean.length === 0) return null;
  return (
    <>
      {clean.map((l, i) => (
        <a
          key={i}
          href={normalizeHref(l)}
          target="_blank"
          rel="noreferrer noopener"
          style={linkChip}
          title={normalizeHref(l)}
          onClick={(e) => e.stopPropagation()}
        >
          <IconLink size={14} stroke="var(--accent-strong)" />
          <span style={labelStyle}>{shortLinkLabel(l)}</span>
        </a>
      ))}
    </>
  );
}
