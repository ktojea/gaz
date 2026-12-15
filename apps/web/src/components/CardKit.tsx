// Единый дизайн базовых элементов карточек раздела «Активности» (события / проекты / беседки).
// Общее для всех: контейнер, чип-статус, заголовок, подвал «аватар + автор + счётчик + действие».
// Специфика (какие чипы, тело, тексты) остаётся в самих карточках — здесь только общий каркас.
import type { CSSProperties, ReactNode } from 'react';
import { HoverButton, HoverDiv } from './Hoverable';
import { IconUsers } from './icons';

// ── Стили-токены (единые размеры/типографика) ──
export const cardChip: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px', borderRadius: 10, background: 'var(--surface-2)', font: "700 11.5px 'Golos Text',sans-serif", whiteSpace: 'nowrap', color: 'var(--ink)' };
export const cardMeta: CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, font: "600 11.5px 'Golos Text',sans-serif", color: 'var(--ink-70)', whiteSpace: 'nowrap' };
export const cardTitle: CSSProperties = { font: "700 17.5px/1.22 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em', textWrap: 'pretty' };

// Единый бейдж (категория/стадия/тег/статус) — один стиль на все карточки. icon — опционально.
export function Badge({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return <span style={cardChip}>{icon}{children}</span>;
}

const shellBase: CSSProperties = { flex: 'none', borderRadius: 20, overflow: 'hidden' };

// Контейнер карточки. accent — для «живого» состояния (зелёная беседка).
export function CardShell({ accent = false, children, style }: { accent?: boolean; children: ReactNode; style?: CSSProperties }) {
  const skin: CSSProperties = accent
    ? { border: '1px solid var(--accent-chip-border)', background: 'var(--accent-chip-bg)' }
    : { border: '1px solid var(--line-10)', background: 'var(--surface)' };
  return <HoverDiv style={{ ...shellBase, ...skin, ...style }} hover={accent ? {} : { borderColor: 'var(--fill-28)' }}>{children}</HoverDiv>;
}

// Кликабельное тело карточки (шапка + заголовок + описание). Открывает деталь/вход.
export function CardBody({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} style={{ display: 'block', width: '100%', border: 0, padding: '14px 14px 0', background: 'transparent', textAlign: 'left', cursor: 'pointer', color: 'inherit' }}>
      {children}
    </button>
  );
}

// Шапка карточки: чипы слева, мета (время) справа.
export function CardHead({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>{left}</div>
      {right && <span style={{ ...cardMeta, flex: 'none' }}>{right}</span>}
    </div>
  );
}

// Аватар автора — единый: скруглённый квадрат, fallback на инициал.
export function CardAvatar({ photoUrl, name, size = 30 }: { photoUrl?: string | null; name: string; size?: number }) {
  const initial = (name || '?').charAt(0);
  return (
    <div style={{ width: size, height: size, flex: 'none', borderRadius: 10, overflow: 'hidden', background: 'repeating-linear-gradient(135deg,var(--line-12) 0 3px,var(--line-04) 3px 7px)', display: 'grid', placeItems: 'center', font: `700 ${Math.round(size * 0.4)}px 'Wix Madefor Display',sans-serif`, color: 'var(--ink-45)' }}>
      {photoUrl ? <img src={photoUrl} alt="" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : initial}
    </div>
  );
}

// Подвал карточки — ЕДИНЫЙ формат для всех типов:
//   аватар · «Имя · Вуз» · строка-счётчик (👥 N) · действие.
export function CardFooter({ photoUrl, name, uni, count, action }: { photoUrl?: string | null; name: string; uni?: string | null; count?: ReactNode; action: ReactNode }) {
  return (
    <div style={{ padding: '12px 14px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
      <CardAvatar photoUrl={photoUrl} name={name} />
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ font: "600 12.5px/1.2 'Golos Text',sans-serif", whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}{uni ? ' · ' + uni : ''}</div>
        {count != null && (
          <div style={{ marginTop: 2, display: 'flex', alignItems: 'center', gap: 5, font: "500 11.5px 'Golos Text',sans-serif", color: 'var(--muted)', whiteSpace: 'nowrap' }}>
            <IconUsers size={13} stroke="var(--ink-45)" />{count}
          </div>
        )}
      </div>
      {action}
    </div>
  );
}

// ── Кнопка-действие карточки (единые размеры) ──
const actionBase: CSSProperties = { flex: 'none', height: 40, borderRadius: 13, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 6 };

export function CardActionPrimary({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return <HoverButton onClick={onClick} style={{ ...actionBase, padding: '0 16px', border: 0, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 13px 'Golos Text',sans-serif" }} hover={{ background: 'var(--accent-strong)' }}>{children}</HoverButton>;
}
export function CardActionGhost({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return <HoverButton onClick={onClick} style={{ ...actionBase, padding: '0 14px', border: '1px solid var(--line-14)', background: 'var(--surface-2)', color: 'var(--ink)', font: "600 12.5px 'Golos Text',sans-serif" }} hover={{ borderColor: 'var(--ink)' }}>{children}</HoverButton>;
}
export function CardActionMuted({ children }: { children: ReactNode }) {
  return <span style={{ ...actionBase, padding: '0 13px', border: '1px solid var(--line-14)', color: 'var(--muted)', font: "600 12.5px 'Golos Text',sans-serif" }}>{children}</span>;
}
export function CardActionDisabled({ children }: { children: ReactNode }) {
  return <span style={{ ...actionBase, padding: '0 13px', background: 'var(--line-06)', color: 'var(--ink-45)', font: "600 12.5px 'Golos Text',sans-serif" }}>{children}</span>;
}
