// Кнопка «Сообщить о проблеме» + нижний шит с формой.
// Обещание фикса ≤24ч — копия в шите. Отправка: на моках просто подтверждаем,
// с реальным API — POST /feedback (алерт админу в Telegram уходит на бэке).
import { useState, type CSSProperties } from 'react';
import { api, USE_MOCK } from '../api/client';
import { HoverButton } from './Hoverable';

const ACCENT = 'var(--accent)';

function IconLifebuoy() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="var(--ink)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3.4" />
      <path d="M5 5l4.2 4.2M14.8 14.8L19 19M19 5l-4.2 4.2M9.2 14.8L5 19" />
    </svg>
  );
}

export function ReportProblem({ flash }: { flash: (t: string) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async () => {
    const msg = text.trim();
    if (!msg || sending) return;
    setSending(true);
    try {
      if (!USE_MOCK) await api.feedback(msg);
      setOpen(false);
      setText('');
      flash('Спасибо! Обращение отправлено. Починим в течение 24 часов.');
    } catch {
      flash('Не удалось отправить. Попробуй ещё раз чуть позже.');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div style={{ background: 'var(--surface)', borderRadius: 20, padding: 6 }}>
        <HoverButton
          onClick={() => setOpen(true)}
          style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 54, padding: '0 14px', border: 0, background: 'transparent', borderRadius: 15, textAlign: 'left', color: 'var(--ink)' }}
          hover={{ background: 'var(--line-04)' }}
        >
          <span style={{ width: 30, height: 30, flex: 'none', borderRadius: 9, background: 'var(--line-06)', display: 'grid', placeItems: 'center' }}>
            <IconLifebuoy />
          </span>
          <span style={{ minWidth: 0 }}>
            <span style={{ display: 'block', font: "600 14.5px 'Golos Text',sans-serif" }}>Сообщить о проблеме</span>
            <span style={{ display: 'block', marginTop: 2, font: "400 11.5px 'Golos Text',sans-serif", color: 'var(--muted)' }}>Починим не дольше 24 часов</span>
          </span>
        </HoverButton>
      </div>

      {open && (
        <div
          onClick={() => !sending && setOpen(false)}
          style={backdrop}
        >
          <div onClick={(e) => e.stopPropagation()} style={sheet}>
            <div style={{ width: 40, height: 4, borderRadius: 2, background: 'var(--line-16)', margin: '0 auto 16px' }} />
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ font: "800 22px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.04em' }}>Сообщить о проблеме</div>
              <HoverButton onClick={() => !sending && setOpen(false)} style={{ border: 0, background: 'transparent', font: "600 13px 'Golos Text',sans-serif", color: 'var(--muted)', padding: 4 }} hover={{ color: 'var(--ink)' }}>Закрыть</HoverButton>
            </div>

            <div style={promise}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: ACCENT, flex: 'none', marginTop: 5 }} />
              <span>Прочитаем и починим <b>не дольше 24 часов</b> с момента обращения.</span>
            </div>

            <textarea
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, 2000))}
              placeholder="Что не так? Опиши, что делал и что пошло не так — чем подробнее, тем быстрее починим."
              style={textarea}
            />
            <div style={{ marginTop: 6, textAlign: 'right', font: "400 11px 'Golos Text',sans-serif", color: 'var(--ink-40)' }}>{text.length} / 2000</div>

            <HoverButton
              onClick={submit}
              disabled={!text.trim() || sending}
              style={{
                marginTop: 12, width: '100%', height: 54, border: 0, borderRadius: 16,
                background: text.trim() && !sending ? ACCENT : 'var(--line-10)',
                color: text.trim() && !sending ? 'var(--on-accent)' : 'var(--ink-40)',
                font: "700 16px 'Golos Text',sans-serif",
              }}
              hover={text.trim() && !sending ? { filter: 'brightness(.96)' } : {}}
            >
              {sending ? 'Отправляем…' : 'Отправить'}
            </HoverButton>
          </div>
        </div>
      )}
    </>
  );
}

const backdrop: CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 40,
  background: 'var(--overlay)',
  display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
  animation: 'fu .18s ease-out both',
};
const sheet: CSSProperties = {
  background: 'var(--surface)', borderRadius: '24px 24px 0 0', padding: '14px 20px 28px',
  animation: 'sheet .26s cubic-bezier(.32,.72,0,1) both',
  maxHeight: '82%', overflowY: 'auto',
};
const promise: CSSProperties = {
  marginTop: 14, display: 'flex', gap: 9, alignItems: 'flex-start',
  padding: '12px 14px', borderRadius: 14, background: 'var(--line-04)',
  font: "400 13px/1.45 'Golos Text',sans-serif", color: 'var(--ink-75)',
};
const textarea: CSSProperties = {
  marginTop: 16, width: '100%', minHeight: 120, resize: 'none',
  padding: 15, border: '1px solid var(--line-14)', borderRadius: 16,
  outline: 'none', font: "400 15px/1.45 'Golos Text',sans-serif", color: 'var(--ink)',
  background: 'var(--surface)', boxSizing: 'border-box',
};
