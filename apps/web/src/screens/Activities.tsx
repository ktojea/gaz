// Раздел «Активности» — вёрстка по дизайну gaz.dc.html (чип-категория + время, без обложки;
// детальная и создание — полноэкранные оверлеи). Цвета — на токенах темы (свет/тьма).
import { useState, type CSSProperties } from 'react';
import type { Store } from '../state/store';
import type { ActivityCategory } from '../api/types';
import { HoverButton, FocusInput } from '../components/Hoverable';
import { PullToRefresh } from '../components/PullToRefresh';
import { Projects, ProjectFeedCard } from './Projects';
import { Besedka } from './Besedka';
import { IconHistory, IconClose, IconPin, IconPlus } from '../components/icons';
import { CardShell, CardBody, CardHead, CardFooter, Badge, cardTitle, CardActionPrimary, CardActionGhost, CardActionMuted, CardActionDisabled } from '../components/CardKit';

const CAT_LABEL: Record<ActivityCategory, string> = {
  SPORT: 'Спорт',
  STUDY: 'Учёба',
  PARTY: 'Тусовка',
  GAMES_CULTURE: 'Игры·культура',
  OTHER: 'Другое',
};
const CAT_ORDER: ActivityCategory[] = ['SPORT', 'STUDY', 'PARTY', 'GAMES_CULTURE', 'OTHER'];

const svgBase = { display: 'block', flex: 'none' } as const;

// Моно-иконки категорий (1:1 из дизайна).
function CatGlyph({ cat, size = 15, stroke = 'var(--ink)' }: { cat: ActivityCategory; size?: number; stroke?: string }) {
  const common = { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke, strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, style: svgBase };
  if (cat === 'SPORT') return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="M12 4c2.6 2.2 3.6 5 3.6 8s-1 5.8-3.6 8M4.4 9.5c2.4 1.2 5 1.7 7.6 1.7s5.2-.5 7.6-1.7" /></svg>;
  if (cat === 'STUDY') return <svg {...common}><path d="M4.5 5.5A2 2 0 0 1 6.5 4H19v14H6.5a2 2 0 0 0-2 2V5.5Z" /><path d="M9 8.5h6" /></svg>;
  if (cat === 'PARTY') return <svg {...common}><path d="M6 4.5h12l-5 6.5v6.5M8.5 20.5h7" /></svg>;
  if (cat === 'GAMES_CULTURE') return <svg {...common}><rect x="4.5" y="4.5" width="15" height="15" rx="3.5" /><circle cx="9.5" cy="9.5" r="1.1" /><circle cx="14.5" cy="14.5" r="1.1" /></svg>;
  return <svg {...common}><path d="M12 4.5v4M12 15.5v4M4.5 12h4M15.5 12h4M7 7l2.4 2.4M14.6 14.6L17 17M17 7l-2.4 2.4M9.4 14.6L7 17" /></svg>;
}
function IconClockLine({ size = 14, stroke = 'var(--ink-45)' }: { size?: number; stroke?: string }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={svgBase}><circle cx="12" cy="12" r="7.5" /><path d="M12 8v4.4l3 1.9" /></svg>;
}
function IconSend({ size = 14, stroke = 'var(--ink)' }: { size?: number; stroke?: string }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={svgBase}><path d="M4.5 12L20 4.5 13.5 20l-2.6-6.4L4.5 12Z" /></svg>;
}
function IconCheckLine({ size = 15, stroke = 'var(--ink)' }: { size?: number; stroke?: string }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={svgBase}><path d="M4.5 12.5l5.5 5.5L20 6.5" /></svg>;
}

const WD = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
function formatWhen(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const tom = new Date(now); tom.setDate(now.getDate() + 1);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  if (same(d, now)) return 'сегодня ' + time;
  if (same(d, tom)) return 'завтра ' + time;
  return d.getDate() + ' ' + MON[d.getMonth()].slice(0, 3) + ', ' + time;
}
function formatWhenFull(iso: string): string {
  const d = new Date(iso);
  const wd = WD[d.getDay()];
  const time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  return wd.charAt(0).toUpperCase() + wd.slice(1) + ', ' + d.getDate() + ' ' + MON[d.getMonth()] + ' · ' + time;
}

function Avatar({ photoUrl, initial, size = 30, radius = 10 }: { photoUrl?: string | null; initial: string; size?: number; radius?: number }) {
  return (
    <div style={{ width: size, height: size, flex: 'none', borderRadius: radius, overflow: 'hidden', background: 'repeating-linear-gradient(135deg,var(--line-12) 0 3px,var(--line-04) 3px 7px)', display: 'grid', placeItems: 'center', font: `700 ${Math.round(size * 0.4)}px 'Wix Madefor Display',sans-serif`, color: 'var(--ink-45)' }}>
      {photoUrl ? <img src={photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : initial}
    </div>
  );
}

const catChip: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 7, padding: '6px 10px', borderRadius: 10, background: 'var(--surface-2)', font: "700 11.5px 'Golos Text',sans-serif", whiteSpace: 'nowrap', color: 'var(--ink)' };
const overlay: CSSProperties = { position: 'absolute', inset: 0, zIndex: 9, background: 'var(--surface)', display: 'flex', flexDirection: 'column', animation: 'fu .2s ease-out both' };
const fieldLabel: CSSProperties = { font: "700 12.5px/1 'Golos Text',sans-serif", color: 'var(--ink)', marginBottom: 8 };
const fieldInput: CSSProperties = { width: '100%', height: 50, padding: '0 15px', border: '1px solid var(--line-12)', borderRadius: 14, background: 'var(--surface)', color: 'var(--ink)', outline: 'none', font: "400 15px 'Golos Text',sans-serif" };

function FeedCard({ a, store }: { a: import('../api/types').ActivityCard; store: Store }) {
  const full = a.capacity != null && a.participantsCount >= a.capacity && !a.joined && !a.isMine;
  const countLabel = a.capacity != null ? `${a.participantsCount}/${a.capacity} идут` : `${a.participantsCount} идут · без лимита`;
  const action = a.isMine ? (
    <CardActionMuted>Ты организатор</CardActionMuted>
  ) : a.joined ? (
    <CardActionGhost onClick={() => store.openActivity(a.id)}><IconCheckLine />Ты идёшь</CardActionGhost>
  ) : full ? (
    <CardActionDisabled>Мест нет</CardActionDisabled>
  ) : (
    <CardActionPrimary onClick={() => store.joinActivity(a.id)}>Я с вами</CardActionPrimary>
  );
  return (
    <CardShell>
      <CardBody onClick={() => store.openActivity(a.id)}>
        <CardHead left={<Badge icon={<CatGlyph cat={a.category ?? 'OTHER'} />}>{CAT_LABEL[a.category ?? 'OTHER']}</Badge>} right={<><IconClockLine />{formatWhen(a.eventAt)}</>} />
        <div style={{ marginTop: 12, ...cardTitle }}>{a.title}</div>
        <div style={{ marginTop: 7, display: 'flex', gap: 7, alignItems: 'center', font: "500 12.5px 'Golos Text',sans-serif", color: 'var(--ink-60)' }}>
          <IconPin size={15} stroke="var(--ink-45)" />
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.place}</span>
        </div>
      </CardBody>
      <CardFooter photoUrl={a.author.photoUrl} name={a.author.name} uni={a.author.university?.abbreviation || a.author.university?.name} count={countLabel} action={action} />
    </CardShell>
  );
}

const REPORT_REASONS = ['Спам или реклама', 'Неуместный контент', 'Обман/небезопасно', 'Другое'];

function DetailOverlay({ store }: { store: Store }) {
  const a = store.state.activityDetail;
  const [menu, setMenu] = useState(false);
  if (!a) return null;
  const full = a.capacity != null && a.participantsCount >= a.capacity && !a.joined && !a.isMine;
  const countLabel = a.capacity != null ? `${a.participantsCount}/${a.capacity} идут` : `${a.participantsCount} идут · без лимита`;
  const uni = a.author.university?.abbreviation || a.author.university?.name || '';
  return (
    <div style={overlay}>
      <div style={{ flex: 'none', padding: '14px 18px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderBottom: '1px solid var(--line-07)' }}>
        <span style={catChip}><CatGlyph cat={a.category ?? 'OTHER'} />{CAT_LABEL[a.category ?? 'OTHER']}</span>
        <div style={{ display: 'flex', gap: 7, flex: 'none', position: 'relative' }}>
          {!a.isMine && (
            <HoverButton onClick={() => setMenu((v) => !v)} style={{ height: 36, padding: '0 12px', border: '1px solid var(--line-12)', borderRadius: 12, background: 'var(--surface)', font: "600 12.5px 'Golos Text',sans-serif", color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }} hover={{ borderColor: 'var(--ink)', color: 'var(--ink)' }}>Пожаловаться</HoverButton>
          )}
          <HoverButton onClick={store.closeActivity} style={{ width: 36, height: 36, border: '1px solid var(--line-12)', borderRadius: 12, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}><IconClose size={17} /></HoverButton>
          {menu && (
            <div style={{ position: 'absolute', right: 0, top: 42, zIndex: 5, width: 210, padding: 6, background: 'var(--surface)', border: '1px solid var(--line-12)', borderRadius: 14, boxShadow: '0 14px 40px var(--shadow-strong)', display: 'flex', flexDirection: 'column', gap: 2 }}>
              {REPORT_REASONS.map((r) => (
                <HoverButton key={r} onClick={() => { setMenu(false); store.reportActivity(a.id, r); }} style={{ textAlign: 'left', minHeight: 40, padding: '9px 12px', border: 0, borderRadius: 10, background: 'transparent', font: "500 13.5px 'Golos Text',sans-serif", color: 'var(--ink)' }} hover={{ background: 'var(--line-05)' }}>{r}</HoverButton>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px 10px', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div style={{ font: "800 26px/1.08 'Wix Madefor Display',sans-serif", letterSpacing: '-.04em', textWrap: 'pretty' }}>{a.title}</div>
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start', font: "500 13.5px/1.4 'Golos Text',sans-serif" }}>
              <span style={{ marginTop: 2 }}><IconClockLine size={16} stroke="var(--muted)" /></span><span>{formatWhenFull(a.eventAt)}</span>
            </div>
            <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start', font: "500 13.5px/1.4 'Golos Text',sans-serif" }}>
              <span style={{ marginTop: 2 }}><IconPin size={16} stroke="var(--muted)" /></span><span>{a.place}</span>
            </div>
          </div>
        </div>

        {a.description && <div style={{ font: "400 14.5px/1.55 'Golos Text',sans-serif", color: 'var(--ink-90)', textWrap: 'pretty', whiteSpace: 'pre-wrap' }}>{a.description}</div>}

        <div style={{ padding: 14, border: '1px solid var(--line-10)', borderRadius: 18, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div onClick={a.isMine ? undefined : () => store.open(a.author.id)} style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 12, cursor: a.isMine ? 'default' : 'pointer' }}>
            <Avatar photoUrl={a.author.photoUrl} initial={(a.author.name || '?').charAt(0)} size={44} radius={15} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ font: "700 15.5px/1.15 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>{a.author.name}</div>
              <div style={{ marginTop: 3, font: "500 11.5px 'Golos Text',sans-serif", color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.isMine ? 'Организатор · это ты' : 'Организатор · ' + uni}</div>
            </div>
          </div>
          {!a.isMine && a.author.username && (
            <HoverButton onClick={() => store.write('@' + a.author.username)} style={{ flex: 'none', height: 40, padding: '0 14px', border: 0, borderRadius: 13, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 13px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }} hover={{ background: 'var(--surface-strong-hover)' }}>Написать</HoverButton>
          )}
        </div>

        <div>
          <div style={{ font: "700 12.5px/1 'Golos Text',sans-serif", color: 'var(--ink)', marginBottom: 10 }}>Участники · {countLabel}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {a.participants.length === 0 && <div style={{ font: "400 13px 'Golos Text',sans-serif", color: 'var(--ink-45)', padding: '4px 0' }}>Пока никто не присоединился — будь первым.</div>}
            {a.participants.map((m) => {
              const isMe = m.id === store.state.myId;
              return (
                <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '9px 0', borderBottom: '1px solid var(--line-07)' }}>
                  <div onClick={isMe ? undefined : () => store.open(m.id)} style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 11, cursor: isMe ? 'default' : 'pointer' }}>
                    <Avatar photoUrl={m.photoUrl} initial={(m.name || '?').charAt(0)} size={34} radius={11} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ font: "600 13.5px/1.2 'Golos Text',sans-serif", whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.name}</div>
                      {m.username && <div style={{ marginTop: 2, font: "500 11px 'Golos Text',sans-serif", color: 'var(--ink-45)' }}>@{m.username}</div>}
                    </div>
                  </div>
                  {isMe ? (
                    <span style={{ flex: 'none', padding: '5px 9px', borderRadius: 9, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 11px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }}>это ты</span>
                  ) : m.username ? (
                    <HoverButton onClick={() => store.write('@' + m.username)} style={{ flex: 'none', height: 34, padding: '0 12px', border: '1px solid var(--line-12)', borderRadius: 11, background: 'var(--surface)', font: "600 12px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }} hover={{ borderColor: 'var(--ink)' }}><IconSend />Написать</HoverButton>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div style={{ flex: 'none', padding: '12px 20px 18px', borderTop: '1px solid var(--line-07)' }}>
        {a.isMine ? (
          <button onClick={() => store.deleteActivity(a.id)} style={{ width: '100%', height: 54, border: '1px solid var(--line-14)', borderRadius: 17, background: 'var(--surface)', color: 'var(--danger)', font: "700 16px 'Golos Text',sans-serif" }}>Удалить активность</button>
        ) : a.joined ? (
          <button onClick={() => store.leaveActivity(a.id)} style={{ width: '100%', height: 54, border: '1px solid var(--line-14)', borderRadius: 17, background: 'var(--surface-2)', color: 'var(--ink)', font: "700 16px 'Golos Text',sans-serif" }}>Я не пойду</button>
        ) : full ? (
          <button disabled style={{ width: '100%', height: 54, border: 0, borderRadius: 17, background: 'var(--line-10)', color: 'var(--ink-35)', font: "700 16px 'Golos Text',sans-serif", cursor: 'not-allowed' }}>Мест нет</button>
        ) : (
          <button onClick={() => store.joinActivity(a.id)} style={{ width: '100%', height: 54, border: 0, borderRadius: 17, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 16px 'Golos Text',sans-serif" }}>Я с вами</button>
        )}
      </div>
    </div>
  );
}

function CreateOverlay({ store, onClose }: { store: Store; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [cat, setCat] = useState<ActivityCategory>('SPORT');
  const [place, setPlace] = useState('');
  const [when, setWhen] = useState('');
  const [noLimit, setNoLimit] = useState(false);
  const [cap, setCap] = useState('12');
  const [desc, setDesc] = useState('');
  const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const ready = title.trim() && place.trim() && when && !store.state.busy;
  const blocked = !title.trim() ? 'Впиши заголовок' : !place.trim() ? 'Укажи место' : 'Укажи время';

  const submit = async () => {
    if (!ready) return;
    const ok = await store.createActivity({
      title: title.trim(), description: desc.trim() || undefined, category: cat, place: place.trim(),
      eventAt: new Date(when).toISOString(), capacity: noLimit ? null : Math.max(1, parseInt(cap || '1', 10)),
    });
    if (ok) onClose();
  };

  return (
    <div style={overlay}>
      <div style={{ flex: 'none', padding: '14px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--line-07)' }}>
        <div style={{ font: "800 21px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.04em' }}>Новая активность</div>
        <HoverButton onClick={onClose} style={{ width: 36, height: 36, border: '1px solid var(--line-12)', borderRadius: 12, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}><IconClose size={17} /></HoverButton>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px 10px', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div style={fieldLabel}>Что делаем</div>
          <FocusInput value={title} onChange={(v) => setTitle(v.slice(0, 70))} placeholder="Например: волейбол на Воробьёвых" style={fieldInput} focusStyle={{ borderColor: 'var(--ink)' }} />
        </div>
        <div>
          <div style={fieldLabel}>Категория</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            {CAT_ORDER.map((c) => {
              const on = cat === c;
              return (
                <HoverButton key={c} onClick={() => setCat(c)} style={{ flex: 'none', minHeight: 40, padding: '10px 13px', border: on ? 0 : '1px solid var(--line-12)', borderRadius: 13, background: on ? 'var(--accent)' : 'var(--surface)', color: on ? 'var(--on-accent)' : 'var(--ink-70)', font: on ? "700 13.5px 'Golos Text',sans-serif" : "500 13.5px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap' }} hover={on ? {} : { borderColor: 'var(--ink)', color: 'var(--ink)' }}>
                  <CatGlyph cat={c} stroke={on ? 'var(--on-accent)' : 'var(--ink-45)'} />{CAT_LABEL[c]}
                </HoverButton>
              );
            })}
          </div>
        </div>
        <div>
          <div style={fieldLabel}>Где</div>
          <FocusInput value={place} onChange={(v) => setPlace(v.slice(0, 80))} placeholder="Корпус, аудитория, парк, адрес" style={fieldInput} focusStyle={{ borderColor: 'var(--ink)' }} />
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={fieldLabel}>Когда</div>
            <input type="datetime-local" min={nowLocal} value={when} onChange={(e) => setWhen(e.target.value)} style={{ ...fieldInput, padding: '0 12px' }} />
          </div>
          <div style={{ width: 138, flex: 'none' }}>
            <div style={fieldLabel}>Лимит</div>
            <div style={{ display: 'flex', gap: 7 }}>
              {noLimit ? (
                <div style={{ flex: 1, height: 50, display: 'flex', alignItems: 'center', padding: '0 12px', border: '1px solid var(--line-12)', borderRadius: 14, background: 'var(--surface-2)', font: "600 14px 'Golos Text',sans-serif", color: 'var(--muted)' }}>без лимита</div>
              ) : (
                <input type="number" min={1} inputMode="numeric" value={cap} onChange={(e) => setCap(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))} placeholder="12" style={{ ...fieldInput, flex: 1, minWidth: 0, padding: '0 12px' }} />
              )}
              <button onClick={() => setNoLimit((v) => !v)} style={{ width: 50, height: 50, flex: 'none', border: '1px solid var(--line-12)', borderRadius: 14, background: 'var(--surface)', font: "600 17px 'Golos Text',sans-serif", color: 'var(--ink)' }}>{noLimit ? '12' : '∞'}</button>
            </div>
          </div>
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ font: "700 12.5px/1 'Golos Text',sans-serif", color: 'var(--ink)' }}>Детали</div>
            <div style={{ font: "500 11px 'Golos Text',sans-serif", color: 'var(--ink-40)' }}>опц. · {desc.length} / 300</div>
          </div>
          <FocusInput multiline value={desc} onChange={(v) => setDesc(v.slice(0, 300))} placeholder="Что взять с собой, как найти, кому подойдёт" style={{ ...fieldInput, height: 96, padding: '13px 15px', resize: 'none' }} focusStyle={{ borderColor: 'var(--ink)' }} />
        </div>
      </div>

      <div style={{ flex: 'none', padding: '12px 20px 18px', borderTop: '1px solid var(--line-07)' }}>
        {store.state.busy ? (
          <button disabled style={{ width: '100%', height: 54, border: 0, borderRadius: 17, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 16px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, cursor: 'progress' }}>
            <span style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid rgba(255,255,255,.35)', borderTopColor: '#fff', animation: 'spin .7s linear infinite', display: 'inline-block' }} />Публикуем
          </button>
        ) : ready ? (
          <button onClick={submit} style={{ width: '100%', height: 54, border: 0, borderRadius: 17, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 16px 'Golos Text',sans-serif" }}>Опубликовать</button>
        ) : (
          <button disabled style={{ width: '100%', height: 54, border: 0, borderRadius: 17, background: 'var(--line-10)', color: 'var(--ink-35)', font: "700 16px 'Golos Text',sans-serif", cursor: 'not-allowed' }}>{blocked}</button>
        )}
      </div>
    </div>
  );
}

function MyPanel({ store }: { store: Store }) {
  const isProj = store.state.actTab === 'projects';
  const events = store.state.myActivities;
  const projects = store.state.myProjects;
  const empty = isProj ? projects.length === 0 : events.length === 0;
  return (
    <div onClick={store.closeMyPanel} style={{ position: 'absolute', inset: 0, zIndex: 12, background: 'var(--overlay)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ maxHeight: '88%', background: 'var(--surface-2)', borderRadius: '26px 26px 0 0', display: 'flex', flexDirection: 'column', animation: 'sheet .22s cubic-bezier(.22,1,.36,1) both', overflow: 'hidden' }}>
        <div style={{ flex: 'none', padding: '16px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--line-07)', background: 'var(--surface)' }}>
          <div style={{ font: "800 20px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>{isProj ? 'Мои проекты' : 'Мои события'}</div>
          <HoverButton onClick={store.closeMyPanel} style={{ width: 34, height: 34, border: '1px solid var(--line-12)', borderRadius: 11, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}><IconClose size={16} /></HoverButton>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '14px 20px 22px', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {isProj
            ? projects.map((p) => <ProjectFeedCard key={p.id} p={p} store={store} />)
            : events.map((a) => <FeedCard key={a.id} a={a} store={store} />)}
          {empty && (
            <div style={{ marginTop: 30, textAlign: 'center', font: "400 13.5px/1.5 'Golos Text',sans-serif", color: 'var(--ink-45)', padding: '0 20px' }}>
              {isProj ? 'Ты пока не создавал проектов и никуда не откликался.' : 'Ты пока не создавал событий и никуда не вступал.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EventFiltersSheet({ store }: { store: Store }) {
  const { state } = store;
  const chip = (on: boolean): CSSProperties => ({ flex: 'none', minHeight: 38, padding: '9px 13px', borderRadius: 12, border: on ? 0 : '1px solid var(--line-12)', background: on ? 'var(--surface-strong)' : 'var(--surface)', color: on ? 'var(--on-strong)' : 'var(--ink-70)', font: on ? "700 13px 'Golos Text',sans-serif" : "500 13px 'Golos Text',sans-serif", whiteSpace: 'nowrap' });
  return (
    <div onClick={store.closeActFilters} style={{ position: 'absolute', inset: 0, zIndex: 12, background: 'var(--overlay)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ maxHeight: '88%', background: 'var(--surface)', borderRadius: '26px 26px 0 0', display: 'flex', flexDirection: 'column', animation: 'sheet .22s cubic-bezier(.22,1,.36,1) both', overflow: 'hidden' }}>
        <div style={{ flex: 'none', padding: '16px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--line-07)' }}>
          <div style={{ font: "800 20px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>Фильтры событий</div>
          <button onClick={() => { store.setActCategory(null); if (state.actMineOnly) store.toggleActMineOnly(); }} style={{ height: 36, padding: '0 12px', border: 0, borderRadius: 11, background: 'var(--line-06)', font: "600 12.5px 'Golos Text',sans-serif", color: 'var(--ink-60)' }}>Сбросить</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <div style={{ font: "700 12.5px/1 'Golos Text',sans-serif", color: 'var(--ink)', marginBottom: 8 }}>Категория</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              <HoverButton onClick={() => store.setActCategory(null)} style={chip(state.actCategory === null)}>Все</HoverButton>
              {CAT_ORDER.map((c) => <HoverButton key={c} onClick={() => store.setActCategory(state.actCategory === c ? null : c)} style={chip(state.actCategory === c)}>{CAT_LABEL[c]}</HoverButton>)}
            </div>
          </div>
          <div>
            <div style={{ font: "700 12.5px/1 'Golos Text',sans-serif", color: 'var(--ink)', marginBottom: 8 }}>Где</div>
            <button onClick={store.toggleActMineOnly} style={{ width: '100%', minHeight: 52, padding: '0 15px', border: '1px solid var(--line-12)', borderRadius: 14, background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, font: "600 14px 'Golos Text',sans-serif", color: 'var(--ink)', textAlign: 'left' }}>
              Только мой вуз
              <span style={{ width: 42, height: 24, borderRadius: 12, background: state.actMineOnly ? 'var(--accent)' : 'var(--line-12)', position: 'relative', display: 'inline-block', flex: 'none' }}>
                <span style={{ position: 'absolute', top: 3, left: state.actMineOnly ? 21 : 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 3px rgba(16,16,20,.25)', transition: 'left .15s' }} />
              </span>
            </button>
          </div>
        </div>
        <div style={{ flex: 'none', padding: '12px 20px 18px', borderTop: '1px solid var(--line-07)' }}>
          <button onClick={store.closeActFilters} style={{ width: '100%', height: 52, border: 0, borderRadius: 16, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 16px 'Golos Text',sans-serif" }}>Показать</button>
        </div>
      </div>
    </div>
  );
}

export function Activities({ store }: { store: Store }) {
  const { state } = store;
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, position: 'relative' }}>
      {/* Переключатель Событие/Проекты/Беседка — всегда во всю ширину (единый вид во всех табах). */}
      <div style={{ flex: 'none', padding: '12px 20px 6px' }}>
        <div style={{ display: 'flex', padding: 3, background: 'var(--line-06)', borderRadius: 13 }}>
          {([['events', 'События'], ['projects', 'Проекты'], ['voice', 'Беседка']] as const).map(([k, label]) => {
            const on = state.actTab === k;
            return (
              <button key={k} onClick={() => store.setActTab(k)} style={{ flex: 1, height: 38, border: 0, borderRadius: 10, background: on ? 'var(--surface)' : 'transparent', color: on ? 'var(--ink)' : 'var(--muted)', font: on ? "700 13.5px 'Golos Text',sans-serif" : "500 13.5px 'Golos Text',sans-serif", boxShadow: on ? '0 1px 3px var(--line-12)' : 'none' }}>{label}</button>
            );
          })}
        </div>
      </div>
      {/* Архив + Фильтры — единая строка под шапкой для всех вкладок (у «Беседки» — без архива). */}
      {(() => {
        const isVoice = state.actTab === 'voice';
        const isProj = state.actTab === 'projects';
        const pf = state.projFilters;
        const badge = isVoice
          ? (state.voiceTopic ? 1 : 0)
          : isProj
          ? (pf.category ? 1 : 0) + (pf.stage ? 1 : 0) + (pf.role ? 1 : 0) + (pf.mineUni ? 1 : 0)
          : (state.actCategory ? 1 : 0) + (state.actMineOnly ? 1 : 0);
        const onFilters = isVoice ? store.openVoiceFilters : isProj ? store.openProjFilters : store.openActFilters;
        return (
          <div style={{ flex: 'none', padding: '0 20px 8px', display: 'flex', gap: 8, alignItems: 'center' }}>
            {!isVoice && (
              <HoverButton onClick={store.openMyPanel} aria-label="Мои" style={{ flex: 'none', width: 44, height: 44, border: '1px solid var(--line-12)', borderRadius: 13, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}>
                <IconHistory size={20} stroke="var(--ink-70)" />
              </HoverButton>
            )}
            <HoverButton onClick={onFilters} style={{ flex: 1, height: 44, padding: '0 14px', border: '1px solid var(--line-12)', borderRadius: 13, background: 'var(--surface)', font: "600 13.5px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, whiteSpace: 'nowrap' }} hover={{ borderColor: 'var(--ink)' }}>
              Фильтры
              {badge > 0 && <span style={{ minWidth: 20, height: 20, padding: '0 6px', borderRadius: 7, background: 'var(--accent)', color: 'var(--on-accent)', display: 'grid', placeItems: 'center', font: "700 11px 'Golos Text',sans-serif" }}>{badge}</span>}
            </HoverButton>
          </div>
        );
      })()}

      {state.actTab === 'voice' ? (
        <Besedka store={store} />
      ) : state.actTab === 'projects' ? (
        <Projects store={store} />
      ) : (
      <>
      {/* Лента */}
      <PullToRefresh onRefresh={store.loadActivities} onScrollNearEnd={store.loadMoreActivities} style={{ flex: 1, minHeight: 0 }} contentStyle={{ padding: '4px 20px 84px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {state.activities.map((a) => <FeedCard key={a.id} a={a} store={store} />)}
        {state.loadingMore && state.activitiesCursor && (
          <div style={{ flex: 'none', textAlign: 'center', padding: '4px 0', font: "500 12.5px 'Golos Text',sans-serif", color: 'var(--muted)' }}>Загрузка…</div>
        )}
        {state.activities.length === 0 && (
          <div style={{ marginTop: 52, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 14, padding: '0 30px' }}>
            <div style={{ width: 72, height: 72, borderRadius: 24, background: 'var(--surface-2)', display: 'grid', placeItems: 'center' }}>
              <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="var(--ink-35)" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={svgBase}><rect x="4" y="6" width="16" height="14" rx="3" /><path d="M4 10.5h16M9 4v3.5M15 4v3.5" /></svg>
            </div>
            <div style={{ font: "700 21px/1.15 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>Пока пусто</div>
            <div style={{ font: "400 13.5px/1.5 'Golos Text',sans-serif", color: 'var(--muted)' }}>Создай первую активность — её увидят все, кто листает эту вкладку.</div>
            <button onClick={() => setCreateOpen(true)} style={{ minHeight: 46, padding: '0 18px', border: 0, borderRadius: 14, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "600 14px 'Golos Text',sans-serif" }}>Создать активность</button>
          </div>
        )}
      </PullToRefresh>

      {/* FAB */}
      <button onClick={() => setCreateOpen(true)} style={{ position: 'absolute', right: 18, bottom: 18, zIndex: 4, height: 52, padding: '0 20px 0 16px', border: 0, borderRadius: 17, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 15px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 10px 26px var(--shadow-strong)' }}>
        <IconPlus stroke="var(--on-strong)" />Создать
      </button>

      {createOpen && <CreateOverlay store={store} onClose={() => setCreateOpen(false)} />}
      {state.activityDetail && <DetailOverlay store={store} />}
      {state.actFiltersOpen && <EventFiltersSheet store={store} />}
      </>
      )}

      {state.myPanelOpen && <MyPanel store={store} />}
    </div>
  );
}
