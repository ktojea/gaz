// Модалка обновлений: используется и как авто-попап «что нового» (непросмотренные релизы),
// и как список всех обновлений из профиля. Список прокручивается, если релизов несколько.
import type { Release } from '../data/changelog';
import { HoverButton } from '../components/Hoverable';

export function WhatsNew({
  releases,
  heading,
  cta,
  onClose,
}: {
  releases: Release[];
  heading: string;
  cta: string;
  onClose: () => void;
}) {
  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, zIndex: 20, background: 'var(--overlay)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ maxHeight: '86%', display: 'flex', flexDirection: 'column', background: 'var(--surface)', borderRadius: '26px 26px 0 0', animation: 'sheet .22s cubic-bezier(.22,1,.36,1) both', overflow: 'hidden' }}>
        <div style={{ flex: 'none', padding: '14px 20px 10px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', paddingBottom: 10 }}><span style={{ width: 40, height: 4, borderRadius: 2, background: 'var(--line-14)' }} /></div>
          <div style={{ font: "800 24px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.04em' }}>{heading}</div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '4px 20px 8px', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {releases.map((r) => (
            <div key={r.v} style={{ padding: 16, background: 'var(--surface-2)', borderRadius: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ flex: 'none', padding: '3px 8px', borderRadius: 8, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 11px 'Golos Text',sans-serif" }}>v{r.version}</span>
                <span style={{ marginLeft: 'auto', flex: 'none', whiteSpace: 'nowrap', font: "400 11px 'Golos Text',sans-serif", color: 'var(--muted)' }}>{r.date}</span>
              </div>
              <div style={{ marginTop: 8, font: "700 16px 'Golos Text',sans-serif" }}>{r.title}</div>
              <ul style={{ margin: '10px 0 0', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {r.items.map((it, i) => (
                  <li key={i} style={{ display: 'flex', gap: 9, font: "400 13.5px/1.45 'Golos Text',sans-serif", color: 'var(--ink-90)' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', flex: 'none', marginTop: 6 }} />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div style={{ flex: 'none', padding: '12px 20px 20px', borderTop: '1px solid var(--line-07)' }}>
          <HoverButton onClick={onClose} style={{ width: '100%', height: 52, border: 0, borderRadius: 16, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 16px 'Golos Text',sans-serif" }} hover={{ background: 'var(--surface-strong-hover)' }}>
            {cta}
          </HoverButton>
        </div>
      </div>
    </div>
  );
}
