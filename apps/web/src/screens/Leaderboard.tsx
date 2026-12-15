// Рейтинг по приглашённым (кубок в шапке): топ пригласивших + твоё место.
import type { CSSProperties } from 'react';
import type { Store } from '../state/store';
import type { LeaderboardEntry } from '../api/types';
import { HoverButton } from '../components/Hoverable';
import { IconClose, IconUsers, IconCopy } from '../components/icons';

const rankColors: Record<number, string> = { 1: 'var(--accent)', 2: 'var(--accent-badge)', 3: 'var(--accent-badge)' };

function Row({ e }: { e: LeaderboardEntry }) {
  const medal = e.rank <= 3;
  const badge: CSSProperties = {
    width: 30,
    height: 30,
    flex: 'none',
    borderRadius: 10,
    display: 'grid',
    placeItems: 'center',
    font: "800 13px 'Wix Madefor Display',sans-serif",
    background: medal ? (rankColors[e.rank] || 'var(--line-06)') : 'var(--line-06)',
    color: e.rank === 1 ? 'var(--on-accent)' : 'var(--ink)',
  };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '11px 12px', borderRadius: 15, background: e.isMe ? 'var(--accent-badge)' : 'var(--surface)', border: e.isMe ? '1px solid var(--accent-border)' : '1px solid var(--line-08)' }}>
      <div style={badge}>{e.rank}</div>
      <div style={{ width: 38, height: 38, flex: 'none', borderRadius: 12, overflow: 'hidden', background: 'repeating-linear-gradient(135deg,var(--line-12) 0 3px,var(--line-04) 3px 7px)', display: 'grid', placeItems: 'center', font: "700 15px 'Wix Madefor Display',sans-serif", color: 'var(--ink-45)' }}>
        {e.photoUrl ? <img src={e.photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} referrerPolicy="no-referrer" /> : (e.name || '?').charAt(0)}
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ font: "700 15px/1.1 'Wix Madefor Display',sans-serif", letterSpacing: '-.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {e.name}{e.isMe ? <span style={{ color: 'var(--muted)', fontWeight: 600, fontSize: '0.72em' }}>{' '}· ты</span> : null}
        </div>
        <div style={{ marginTop: 2, font: "500 11.5px 'Golos Text',sans-serif", color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.username ? '@' + e.username : 'без ника'}</div>
      </div>
      <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 5, font: "800 15px 'Wix Madefor Display',sans-serif", color: 'var(--ink)' }}>
        <IconUsers size={14} stroke="var(--ink-45)" />
        {e.referralCount}
      </div>
    </div>
  );
}

export function Leaderboard({ store }: { store: Store }) {
  const { state, closeLeaderboard, invite } = store;
  const d = state.leaderboard;

  return (
    <div onClick={closeLeaderboard} style={{ position: 'absolute', inset: 0, zIndex: 15, background: 'var(--overlay)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ maxHeight: '88%', background: 'var(--surface-2)', borderRadius: '26px 26px 0 0', display: 'flex', flexDirection: 'column', overflow: 'hidden', animation: 'sheet .22s cubic-bezier(.22,1,.36,1) both' }}>
        <div style={{ flex: 'none', padding: '16px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--line-07)', background: 'var(--surface)' }}>
          <div>
            <div style={{ font: "800 20px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>Рейтинг</div>
            <div style={{ marginTop: 3, font: "500 12px 'Golos Text',sans-serif", color: 'var(--muted)' }}>Кто больше зовёт своих на кампус</div>
          </div>
          <HoverButton onClick={closeLeaderboard} style={{ width: 34, height: 34, border: '1px solid var(--line-12)', borderRadius: 11, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}><IconClose size={16} /></HoverButton>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px 16px', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {!d && <div style={{ padding: 30, textAlign: 'center', color: 'var(--muted)', font: "500 13.5px 'Golos Text',sans-serif" }}>Загрузка…</div>}

          {d && d.top.map((e) => <Row key={e.id} e={e} />)}

          {d && d.top.length === 0 && (
            <div style={{ marginTop: 26, textAlign: 'center', font: "400 13.5px/1.5 'Golos Text',sans-serif", color: 'var(--ink-45)', padding: '0 24px' }}>
              Пока никто никого не пригласил. Стань первым — позови своих, и займёшь вершину рейтинга.
            </div>
          )}
        </div>

        {d && (
          <div style={{ flex: 'none', padding: '12px 16px 16px', borderTop: '1px solid var(--line-10)', background: 'var(--surface)' }}>
            <div style={{ padding: '13px 15px', borderRadius: 16, background: 'var(--surface-strong)', color: 'var(--on-strong)', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ font: "500 12px 'Golos Text',sans-serif", opacity: 0.7 }}>Твоё место</div>
                <div style={{ marginTop: 3, font: "800 18px/1 'Wix Madefor Display',sans-serif" }}>
                  {d.me.rank ? '#' + d.me.rank + ' · ' + d.me.referralCount + ' пригл.' : 'Пока не в рейтинге'}
                </div>
              </div>
              <HoverButton onClick={invite} style={{ flex: 'none', height: 40, padding: '0 15px', border: 0, borderRadius: 13, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 13.5px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', gap: 7 }} hover={{ background: 'var(--accent-strong)' }}>
                <IconCopy size={15} stroke="var(--on-accent)" />
                Пригласить
              </HoverButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
