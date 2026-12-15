// Раздел «Беседка» (голосовые комнаты) — дизайн gaz.dc.html (экран 11a — тёмная сцена).
// Ф1: реальные данные (kind=VOICE) + звук через LiveKit (useLiveRoom). SPEC-VOICE-01.
// Здесь: под-вкладка со списком беседок + плашка «Сейчас общаются» + оверлей открытой беседки.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { Store } from '../state/store';
import type { ActivityCard } from '../api/types';
import { HoverButton, FocusInput } from '../components/Hoverable';
import { IconClose, IconPlus } from '../components/icons';
import { CardShell, CardBody, CardHead, CardFooter, Badge, cardTitle, CardActionPrimary } from '../components/CardKit';
import { useLiveRoom, type LiveMember } from '../voice/useLiveRoom';

const shortUni = (a: ActivityCard['author']) => a.university?.abbreviation || a.university?.name || undefined;
const isLive = (r: ActivityCard) => r.liveStatus === 'LIVE';

// ── Иконки (инлайн из дизайна) ──
function IconMic({ size = 19, stroke = '#101014', off = false }: { size?: number; stroke?: string; off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flex: 'none' }}>
      {off ? (
        <path d="M9.5 8.2V7a2.5 2.5 0 0 1 5 0v4M12 14.5a3 3 0 0 0 2.6-1.6M6.5 11.5a5.5 5.5 0 0 0 8.3 4.8M5.2 5.2l13.6 13.6" />
      ) : (
        <path d="M8 11.5V7a1.5 1.5 0 0 1 3 0v4.5M11 11.5V5.5a1.5 1.5 0 0 1 3 0v6M14 11.5V7.5a1.5 1.5 0 0 1 3 0v6c0 3.4-2.2 5.8-5.5 5.8S6 16.9 6 13.5v-2a1.5 1.5 0 0 1 2-1.4" />
      )}
    </svg>
  );
}
function IconHandUp({ size = 12, stroke = '#101014' }: { size?: number; stroke?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flex: 'none' }}>
      <path d="M8 11.5V7a1.5 1.5 0 0 1 3 0v4.5M11 11.5V5.5a1.5 1.5 0 0 1 3 0v6M14 11.5V7.5a1.5 1.5 0 0 1 3 0v6c0 3.4-2.2 5.8-5.5 5.8S6 16.9 6 13.5v-2a1.5 1.5 0 0 1 2-1.4" />
    </svg>
  );
}
function IconClock({ size = 14, stroke = 'var(--ink-45)' }: { size?: number; stroke?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flex: 'none' }}>
      <circle cx="12" cy="12" r="7.5" /><path d="M12 8v4.4l3 1.9" />
    </svg>
  );
}
function IconChevronDown({ size = 18, stroke = '#fff' }: { size?: number; stroke?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flex: 'none' }}>
      <path d="M6 9.5l6 6 6-6" />
    </svg>
  );
}
const initialOf = (name: string) => (name || '?').charAt(0);

// ══════════════════════════════ Под-вкладка «Беседка» (список) ══════════════════════════════

export function Besedka({ store }: { store: Store }) {
  const [createOpen, setCreateOpen] = useState(false);
  const rooms = store.state.voiceRooms;
  const onlyLive = store.state.voiceTopic === 'live';
  const live = rooms.filter(isLive);
  const scheduled = onlyLive ? [] : rooms.filter((r) => r.liveStatus === 'SCHEDULED');
  const nothing = live.length === 0 && scheduled.length === 0;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, position: 'relative' }}>
      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0, padding: '4px 20px 84px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {live.map((r) => <LivePlashka key={r.id} r={r} store={store} />)}

        {scheduled.length > 0 && (
          <div style={{ marginTop: live.length ? 6 : 0, font: "700 9.5px/1 'Golos Text',sans-serif", letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--ink-45)', padding: '4px 2px' }}>
            Запланированные
          </div>
        )}
        {scheduled.map((r) => <ScheduledCard key={r.id} r={r} store={store} />)}

        {nothing && (
          <div style={{ marginTop: 52, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 14, padding: '0 30px' }}>
            <div style={{ width: 72, height: 72, borderRadius: 24, background: 'var(--surface-2)', display: 'grid', placeItems: 'center' }}>
              <IconMic size={30} stroke="var(--ink-35)" />
            </div>
            <div style={{ font: "700 21px/1.15 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>{onlyLive ? 'Сейчас никто не общается' : 'Пока тихо'}</div>
            <div style={{ font: "400 13.5px/1.5 'Golos Text',sans-serif", color: 'var(--muted)' }}>{onlyLive ? 'Сбрось фильтр или собери свою беседку.' : 'Собери свою беседку — позови людей поговорить голосом.'}</div>
          </div>
        )}
      </div>

      <button
        onClick={() => setCreateOpen(true)}
        style={{ position: 'absolute', right: 18, bottom: 18, zIndex: 4, height: 52, padding: '0 20px 0 16px', border: 0, borderRadius: 17, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 15px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 10px 26px var(--shadow-strong)' }}
      >
        <IconPlus stroke="var(--on-strong)" />Собрать беседку
      </button>

      {createOpen && <CreateBesedka store={store} onClose={() => setCreateOpen(false)} />}
      {store.state.voiceFiltersOpen && <BesedkaFilters store={store} />}
    </div>
  );
}

// Шит фильтров беседки: только статус (эфир). Темы/теги у беседок нет.
function BesedkaFilters({ store }: { store: Store }) {
  const on = store.state.voiceTopic === 'live';
  return (
    <div onClick={store.closeVoiceFilters} style={{ position: 'absolute', inset: 0, zIndex: 10, background: 'var(--overlay)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: 'var(--surface)', borderRadius: '26px 26px 0 0', padding: '14px 20px 22px', animation: 'sheet .22s cubic-bezier(.22,1,.36,1) both' }}>
        <div style={{ display: 'flex', justifyContent: 'center', paddingBottom: 12 }}><span style={{ width: 40, height: 4, borderRadius: 2, background: 'var(--line-14)' }} /></div>
        <div style={{ font: "800 20px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>Фильтры</div>
        <div style={{ marginTop: 12, font: "700 11px/1 'Golos Text',sans-serif", letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-45)' }}>Статус</div>
        <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button onClick={() => store.setVoiceTopic(on ? '' : 'live')} style={{ flex: 'none', height: 38, padding: '0 14px', border: on ? '1px solid var(--ink)' : '1px solid var(--line-12)', borderRadius: 12, background: on ? 'var(--surface-strong)' : 'var(--surface)', color: on ? 'var(--on-strong)' : 'var(--ink-70)', font: "600 13px 'Golos Text',sans-serif", cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: on ? 'var(--on-strong)' : 'var(--accent-strong)', flex: 'none' }} />Только живые
          </button>
        </div>
        <button onClick={store.closeVoiceFilters} style={{ marginTop: 20, width: '100%', height: 52, border: 0, borderRadius: 16, cursor: 'pointer', background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 15px 'Golos Text',sans-serif" }}>Показать</button>
      </div>
    </div>
  );
}

// Плашка «Сейчас общаются» — живая беседка (общий каркас карточки, accent-скин).
function LivePlashka({ r, store }: { r: ActivityCard; store: Store }) {
  const enter = () => store.openVoiceRoom(r.id);
  return (
    <CardShell accent>
      <CardBody onClick={enter}>
        <CardHead left={<Badge icon={<span style={{ width: 7, height: 7, flex: 'none', borderRadius: '50%', background: 'var(--accent-strong)', animation: 'pls 1.8s ease-out infinite' }} />}>Идёт</Badge>} />
        <div style={{ marginTop: 12, ...cardTitle }}>{r.title}</div>
      </CardBody>
      <CardFooter
        photoUrl={r.author.photoUrl}
        name={r.author.name}
        uni={shortUni(r.author)}
        count={`${r.liveCount} в беседке`}
        action={<CardActionPrimary onClick={enter}>Войти</CardActionPrimary>}
      />
    </CardShell>
  );
}

function IconBell({ size = 15, stroke = 'var(--ink)', fill = 'none' }: { size?: number; stroke?: string; fill?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={fill} stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flex: 'none' }}>
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6" /><path d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  );
}
function IconCheck({ size = 15, stroke = 'var(--ink)' }: { size?: number; stroke?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flex: 'none' }}>
      <path d="M4.5 12.5l5 5L20 6.5" />
    </svg>
  );
}

// Карточка запланированной беседки. «Напомнить» → «Напомним» (клиентский тумблер; пуш шлёт бэк).
function ScheduledCard({ r, store }: { r: ActivityCard; store: Store }) {
  const [reminded, setReminded] = useState(r.joined);
  const toggle = () => {
    const next = !reminded;
    setReminded(next);
    void store.remindVoice(r.id, next);
    store.flash(next ? 'Напомним, когда беседка начнётся.' : 'Напоминание отключено.');
  };
  const remind = (
    <HoverButton
      onClick={toggle}
      style={{ flex: 'none', height: 40, padding: '0 14px', border: reminded ? '1px solid var(--accent)' : '1px solid var(--line-14)', borderRadius: 13, background: reminded ? 'var(--accent-chip-bg)' : 'var(--surface)', color: 'var(--ink)', font: "600 12.5px 'Golos Text',sans-serif", whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 6 }}
      hover={{ borderColor: 'var(--ink)' }}
    >
      {reminded ? <IconCheck size={14} stroke="var(--ink)" /> : <IconBell size={14} stroke="var(--ink)" />}
      {reminded ? 'Напомним' : 'Напомнить'}
    </HoverButton>
  );
  return (
    <CardShell>
      <div style={{ padding: '14px 14px 0' }}>
        <CardHead left={<Badge>Беседка</Badge>} right={<><IconClock size={14} stroke="var(--ink-45)" />{shortWhen(r.eventAt)}</>} />
        <div style={{ marginTop: 12, ...cardTitle }}>{r.title}</div>
      </div>
      <CardFooter photoUrl={r.author.photoUrl} name={r.author.name} uni={shortUni(r.author)} action={remind} />
    </CardShell>
  );
}

// ══════════════════════════════ Форма «Собрать беседку» ══════════════════════════════

const formOverlay: CSSProperties = { position: 'absolute', inset: 0, zIndex: 10, background: 'var(--surface)', display: 'flex', flexDirection: 'column', animation: 'fu .2s ease-out both' };
const fLabel: CSSProperties = { font: "700 12.5px/1 'Golos Text',sans-serif", color: 'var(--ink)', marginBottom: 8 };
const fInput: CSSProperties = { width: '100%', height: 50, padding: '0 15px', border: '1px solid var(--line-12)', borderRadius: 14, background: 'var(--surface)', color: 'var(--ink)', outline: 'none', font: "400 15px 'Golos Text',sans-serif" };

function shortWhen(v: string): string {
  const d = new Date(v);
  if (isNaN(d.getTime())) return 'по расписанию';
  const time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const now = new Date();
  const tom = new Date(now); tom.setDate(now.getDate() + 1);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (same(d, now)) return 'сегодня ' + time;
  if (same(d, tom)) return 'завтра ' + time;
  const MON = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  return d.getDate() + ' ' + MON[d.getMonth()] + ', ' + time;
}

function CreateBesedka({ store, onClose }: { store: Store; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [startNow, setStartNow] = useState(true);
  const [when, setWhen] = useState('');
  const [cap, setCap] = useState(6);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const t = title.trim();
    if (!t) return store.flash('Добавь тему беседки.');
    if (!startNow && !when) return store.flash('Укажи время старта.');
    // startNow → старт сейчас (бэк допускает eventAt≈сейчас для VOICE); иначе — выбранное время.
    const startAtIso = startNow ? new Date().toISOString() : new Date(when).toISOString();
    setBusy(true);
    const id = await store.createVoiceRoom({ title: t, startAtIso, speakerCapacity: cap, startNow });
    setBusy(false);
    if (id != null) onClose();
  };

  return (
    <div style={formOverlay}>
      <div style={{ flex: 'none', padding: '14px 18px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderBottom: '1px solid var(--line-07)' }}>
        <span style={{ font: "800 18px 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>Собрать беседку</span>
        <HoverButton onClick={onClose} style={{ width: 36, height: 36, border: '1px solid var(--line-12)', borderRadius: 12, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}><IconClose size={17} /></HoverButton>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px 10px', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div>
          <div style={fLabel}>Тема</div>
          <FocusInput value={title} onChange={setTitle} placeholder="О чём говорим?" style={fInput} />
        </div>

        <div>
          <div style={fLabel}>Когда</div>
          <div style={{ display: 'flex', padding: 3, background: 'var(--line-06)', borderRadius: 13 }}>
            {([[true, 'Начать сейчас'], [false, 'Запланировать']] as const).map(([k, label]) => {
              const on = startNow === k;
              return (
                <button key={label} onClick={() => setStartNow(k)} style={{ flex: 1, height: 40, border: 0, borderRadius: 10, cursor: 'pointer', background: on ? 'var(--surface)' : 'transparent', color: on ? 'var(--ink)' : 'var(--muted)', font: on ? "700 13.5px 'Golos Text',sans-serif" : "500 13.5px 'Golos Text',sans-serif", boxShadow: on ? '0 1px 3px var(--line-12)' : 'none' }}>{label}</button>
              );
            })}
          </div>
          {!startNow && (
            <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} style={{ ...fInput, marginTop: 10 }} />
          )}
        </div>

        <div>
          <div style={fLabel}>Мест для спикеров: {cap}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <HoverButton onClick={() => setCap((c) => Math.max(2, c - 1))} style={{ width: 44, height: 44, border: '1px solid var(--line-12)', borderRadius: 13, background: 'var(--surface)', font: "700 20px 'Golos Text',sans-serif", display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}>−</HoverButton>
            <div style={{ flex: 1, textAlign: 'center', font: "700 17px 'Wix Madefor Display',sans-serif" }}>{cap}</div>
            <HoverButton onClick={() => setCap((c) => Math.min(12, c + 1))} style={{ width: 44, height: 44, border: '1px solid var(--line-12)', borderRadius: 13, background: 'var(--surface)', font: "700 20px 'Golos Text',sans-serif", display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}>+</HoverButton>
          </div>
        </div>
      </div>

      <div style={{ flex: 'none', padding: '12px 20px 18px', borderTop: '1px solid var(--line-07)' }}>
        <button onClick={submit} disabled={busy} style={{ width: '100%', height: 52, border: 0, borderRadius: 16, cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.6 : 1, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 15px 'Golos Text',sans-serif" }}>
          {busy ? 'Создаём…' : startNow ? 'Начать беседку' : 'Запланировать'}
        </button>
      </div>
    </div>
  );
}

// ══════════════════════════════ Оверлей открытой беседки (дизайн 11a) ══════════════════════════════

const scene: CSSProperties = { position: 'absolute', inset: 0, zIndex: 11, background: '#101014', color: '#fff', display: 'flex', flexDirection: 'column', animation: 'fu .2s ease-out both' };

// Минуты с момента подключения (тикают раз в 30с).
function useElapsedMin(connectedAt: number | null): number {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 30_000);
    return () => clearInterval(t);
  }, []);
  if (connectedAt == null) return 0;
  return Math.max(0, Math.floor((Date.now() - connectedAt) / 60_000));
}

// Свёрнутая беседка: компактный бар над таб-баром. Звонок идёт, приложение листается.
function BesedkaMiniBar({ store, room }: { store: Store; room: ReturnType<typeof useLiveRoom> }) {
  const card = store.state.voiceRooms.find((r) => r.id === store.state.voiceRoomId);
  const elapsed = useElapsedMin(room.connectedAt);
  return (
    <div style={{ position: 'absolute', left: 12, right: 12, bottom: 76, zIndex: 11, display: 'flex', alignItems: 'center', gap: 8, padding: '9px 10px 9px 13px', background: '#101014', color: '#fff', borderRadius: 16, boxShadow: '0 12px 34px var(--shadow-strong)', animation: 'fu .2s ease-out both' }}>
      <button onClick={store.expandVoiceRoom} style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 10, border: 0, background: 'transparent', color: '#fff', cursor: 'pointer', padding: 0, textAlign: 'left' }}>
        <span style={{ width: 8, height: 8, flex: 'none', borderRadius: '50%', background: 'var(--accent)', animation: 'pls 1.8s ease-out infinite' }} />
        <span style={{ minWidth: 0 }}>
          <span style={{ display: 'block', font: "700 13.5px/1.2 'Golos Text',sans-serif", whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{card?.title ?? 'Беседка'}</span>
          <span style={{ display: 'block', marginTop: 2, font: "500 11px 'Golos Text',sans-serif", color: 'rgba(255,255,255,.6)' }}>идёт {elapsed} мин · нажми, чтобы открыть</span>
        </span>
      </button>
      {room.canPublish && (
        <button onClick={() => void room.toggleMute()} aria-label={room.muted ? 'Включить микрофон' : 'Выключить микрофон'} style={{ width: 38, height: 38, flex: 'none', borderRadius: 12, border: 0, cursor: 'pointer', background: room.muted ? 'rgba(255,255,255,.12)' : 'var(--accent)', display: 'grid', placeItems: 'center' }}>
          <IconMic size={18} stroke={room.muted ? '#fff' : '#101014'} off={room.muted} />
        </button>
      )}
      <button onClick={() => void room.leave().then(store.closeVoiceRoom)} aria-label="Выйти из беседки" style={{ width: 38, height: 38, flex: 'none', borderRadius: 12, border: 0, cursor: 'pointer', background: 'rgba(255,80,80,.16)', display: 'grid', placeItems: 'center' }}>
        <IconClose size={16} stroke="#ff6b6b" />
      </button>
    </div>
  );
}

export function BesedkaRoom({ store }: { store: Store }) {
  const { state } = store;
  const activityId = state.voiceRoomId;
  const flash = store.flash;
  const room = useLiveRoom(activityId, flash);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [hostTarget, setHostTarget] = useState<LiveMember | null>(null);
  const [leaving, setLeaving] = useState(false);
  const elapsed = useElapsedMin(room.connectedAt);

  if (activityId == null) return null;
  if (state.voiceMinimized) return <BesedkaMiniBar store={store} room={room} />;

  const card = state.voiceRooms.find((r) => r.id === activityId);
  const isHost = room.role === 'HOST';
  const connecting = room.status === 'connecting';
  const me = room.members.find((m) => m.isLocal);
  // Показать себя сразу: пока LiveKit не отдал локального участника — рисуем из профиля + роли из токена.
  const selfGhost: LiveMember | null = !me
    ? {
        profileId: state.myId ?? -1,
        name: state.me.name || 'Ты',
        photoUrl: state.me.photoUrl ?? null,
        role: room.role,
        handRaised: false,
        speaking: false,
        muted: room.muted,
        isLocal: true,
        reconnecting: room.status === 'reconnecting',
      }
    : null;
  const meView = me ?? selfGhost;
  const allMembers = selfGhost ? [selfGhost, ...room.members] : room.members;
  // Ведущий всегда первым в «Говорят» (стабильно), дальше — спикеры в текущем порядке.
  const speakers = allMembers
    .filter((m) => m.role === 'HOST' || m.role === 'SPEAKER')
    .sort((a, b) => Number(b.role === 'HOST') - Number(a.role === 'HOST'));
  const listeners = allMembers.filter((m) => m.role === 'LISTENER');
  const speakerCap = card?.speakerCapacity ?? null;
  const total = allMembers.length;
  const othersCount = allMembers.filter((m) => !m.isLocal).length;

  const doLeave = () => {
    if (leaving) return;
    setLeaving(true);
    setConfirmLeave(false);
    void room.leave().then(store.closeVoiceRoom);
  };

  // Тап по участнику — нетворк-мост (SR-38): открыть профиль. Хост — контекстные действия.
  const tapPerson = (p: LiveMember) => {
    if (p.isLocal) return;
    if (isHost) {
      if (p.role === 'LISTENER' && p.handRaised) { void room.grant(p.profileId, true); return; }
      if (p.role !== 'LISTENER') { setHostTarget(p); return; }
    }
    store.open(p.profileId);
  };

  return (
    <div style={scene} onClick={() => void room.unlockAudio()}>
      {/* Autoplay заблокирован (мобильные глушат звук до жеста) — подсказка тапнуть. */}
      {room.audioBlocked && (
        <button
          onClick={() => void room.unlockAudio()}
          style={{ position: 'absolute', left: 12, right: 12, top: 12, zIndex: 8, height: 44, border: 0, borderRadius: 13, background: 'var(--accent)', color: '#101014', font: "700 13.5px 'Golos Text',sans-serif", cursor: 'pointer' }}
        >
          🔊 Нажми, чтобы включить звук
        </button>
      )}
      {/* Шапка */}
      <div style={{ flex: 'none', padding: '16px 18px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 12px', borderRadius: 11, background: 'rgba(255,255,255,.1)', font: "700 11.5px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }}>
          <span style={{ width: 7, height: 7, flex: 'none', borderRadius: '50%', background: room.status === 'reconnecting' ? '#ffb020' : 'var(--accent)', animation: 'pls 1.8s ease-out infinite' }} />
          {room.status === 'connecting' ? 'подключаюсь…' : room.status === 'reconnecting' ? 'переподключение…' : `идёт ${elapsed} мин`}
        </span>
        <HoverButton
          onClick={() => setConfirmLeave(true)}
          style={{ height: 40, padding: '0 15px', display: 'flex', alignItems: 'center', gap: 7, border: '1px solid rgba(255,255,255,.22)', borderRadius: 13, background: 'transparent', color: '#fff', font: "600 13.5px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }}
          hover={{ borderColor: 'rgba(255,255,255,.5)' }}
        >
          <IconClose size={15} stroke="#fff" />{isHost ? 'Завершить' : 'Выйти'}
        </HoverButton>
      </div>

      {/* Заголовок + мета */}
      <div style={{ flex: 'none', padding: '14px 18px 0' }}>
        <div style={{ font: "800 25px/1.16 'Wix Madefor Display',sans-serif", letterSpacing: '-.045em', textWrap: 'pretty' }}>{card?.title ?? 'Беседка'}</div>
        <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8, font: "500 12.5px 'Golos Text',sans-serif", color: 'rgba(255,255,255,.72)' }}>
          {card && <span>Ведёт {card.author.name}</span>}
          {card && <span style={{ width: 3, height: 3, borderRadius: '50%', background: 'rgba(255,255,255,.4)' }} />}
          <span>{total} в беседке</span>
        </div>
      </div>

      {/* Сцена: Говорят / Слушают */}
      <div style={{ flex: 1, padding: '20px 18px 0', minHeight: 0, overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
          <span style={{ font: "600 9.5px/1 'Golos Text',sans-serif", letterSpacing: '.14em', textTransform: 'uppercase', color: 'rgba(255,255,255,.55)' }}>Говорят</span>
          <span style={{ font: "600 11px/1 'Golos Text',sans-serif", color: 'rgba(255,255,255,.7)', whiteSpace: 'nowrap' }}>{speakers.length}{speakerCap != null ? ` из ${speakerCap + 1}` : ''}</span>
        </div>
        <div style={{ marginTop: 15, display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '18px 10px' }}>
          {speakers.map((p) => <SpeakerCell key={p.profileId} p={p} onTap={() => tapPerson(p)} />)}
          {connecting && speakers.length === 0 && [0, 1, 2].map((i) => <SkeletonCell key={'sks' + i} size={74} />)}
        </div>

        <div style={{ marginTop: 26, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
          <span style={{ font: "600 9.5px/1 'Golos Text',sans-serif", letterSpacing: '.14em', textTransform: 'uppercase', color: 'rgba(255,255,255,.55)' }}>Слушают</span>
          <span style={{ font: "600 11px/1 'Golos Text',sans-serif", color: 'rgba(255,255,255,.7)', whiteSpace: 'nowrap' }}>{listeners.length}</span>
        </div>
        <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '15px 8px', paddingBottom: 8 }}>
          {listeners.map((p) => <ListenerCell key={p.profileId} p={p} onTap={() => tapPerson(p)} />)}
          {connecting && listeners.length === 0 && [0, 1, 2, 3].map((i) => <SkeletonCell key={'sk' + i} size={52} />)}
        </div>

        {/* Пустая комната (подключились, но кроме себя никого) — мягкая подсказка. */}
        {!connecting && othersCount === 0 && (
          <div style={{ marginTop: 22, textAlign: 'center', font: "400 13px/1.5 'Golos Text',sans-serif", color: 'rgba(255,255,255,.5)', padding: '0 24px' }}>
            Ждём, пока подтянутся собеседники…
          </div>
        )}
      </div>

      {/* Панель роли: «Свернуть» + основное действие */}
      <div style={{ flex: 'none', padding: '13px 18px 22px', borderTop: '1px solid rgba(255,255,255,.1)', display: 'flex', alignItems: 'center', gap: 9 }}>
        <button
          onClick={store.minimizeVoiceRoom}
          aria-label="Свернуть беседку"
          style={{ flex: 'none', height: 54, padding: '0 16px', borderRadius: 17, border: '1px solid rgba(255,255,255,.22)', background: 'transparent', color: '#fff', cursor: 'pointer', font: "700 14px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <IconChevronDown size={18} stroke="#fff" />Свернуть
        </button>
        {room.role === 'LISTENER' ? (
          <button
            onClick={() => void room.setHand(!(meView?.handRaised ?? false))}
            style={{ flex: 1, height: 54, borderRadius: 17, border: 0, cursor: 'pointer', background: meView?.handRaised ? 'var(--accent)' : '#fff', color: '#101014', font: "700 15.5px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9 }}
          >
            <IconHandUp size={19} stroke="#101014" />{meView?.handRaised ? 'Рука поднята' : 'Поднять руку'}
          </button>
        ) : (
          <button
            onClick={() => void room.toggleMute()}
            style={{ flex: 1, height: 54, borderRadius: 17, border: 0, cursor: 'pointer', background: room.muted ? '#fff' : 'var(--accent)', color: '#101014', font: "700 15.5px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9 }}
          >
            <IconMic size={19} stroke="#101014" off={room.muted} />{room.muted ? 'Микрофон выключен' : 'Говоришь'}
          </button>
        )}
      </div>

      {/* Хост-действия над спикером (SR-37): заглушить / в слушатели / убрать / профиль */}
      {hostTarget && (
        <div onClick={() => setHostTarget(null)} style={{ position: 'absolute', inset: 0, zIndex: 6, background: 'rgba(0,0,0,.5)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#1b1b20', borderRadius: '22px 22px 0 0', padding: '16px 18px 24px', animation: 'sheet .2s ease-out both' }}>
            <div style={{ font: "800 17px 'Wix Madefor Display',sans-serif", color: '#fff' }}>{hostTarget.name}</div>
            <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <SheetBtn onClick={() => { void room.moderate(hostTarget.profileId, 'mute'); setHostTarget(null); }}>Заглушить микрофон</SheetBtn>
              <SheetBtn onClick={() => { void room.grant(hostTarget.profileId, false); setHostTarget(null); }}>Вернуть в слушатели</SheetBtn>
              <SheetBtn onClick={() => { store.open(hostTarget.profileId); setHostTarget(null); }}>Открыть профиль</SheetBtn>
              <SheetBtn danger onClick={() => { void room.moderate(hostTarget.profileId, 'remove'); setHostTarget(null); }}>Убрать из беседки</SheetBtn>
            </div>
          </div>
        </div>
      )}

      {/* Подтверждение выхода/завершения */}
      {confirmLeave && (
        <div onClick={() => setConfirmLeave(false)} style={{ position: 'absolute', inset: 0, zIndex: 5, background: 'rgba(0,0,0,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 28px' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 340, background: '#1b1b20', borderRadius: 22, padding: '22px 20px', animation: 'fu .16s ease-out both' }}>
            <div style={{ font: "800 19px 'Wix Madefor Display',sans-serif", color: '#fff', textAlign: 'center' }}>{isHost ? 'Завершить беседку?' : 'Выйти из беседки?'}</div>
            <div style={{ marginTop: 8, font: "400 13.5px/1.5 'Golos Text',sans-serif", color: 'rgba(255,255,255,.6)', textAlign: 'center' }}>{isHost ? 'Беседка закроется для всех участников — это не отменить.' : 'Всегда можно вернуться, пока беседка идёт.'}</div>
            <div style={{ marginTop: 18, display: 'flex', gap: 10 }}>
              <button onClick={() => setConfirmLeave(false)} style={{ flex: 1, height: 48, borderRadius: 14, border: '1px solid rgba(255,255,255,.2)', background: 'transparent', color: '#fff', cursor: 'pointer', font: "700 14.5px 'Golos Text',sans-serif" }}>Остаться</button>
              <button onClick={doLeave} style={{ flex: 1, height: 48, borderRadius: 14, border: 0, background: '#ff5a5a', color: '#fff', cursor: 'pointer', font: "700 14.5px 'Golos Text',sans-serif" }}>{isHost ? 'Завершить' : 'Выйти'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SheetBtn({ children, onClick, danger }: { children: ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} style={{ width: '100%', height: 50, borderRadius: 14, border: '1px solid rgba(255,255,255,.14)', background: 'transparent', color: danger ? '#ff6b6b' : '#fff', cursor: 'pointer', font: "700 14.5px 'Golos Text',sans-serif" }}>
      {children}
    </button>
  );
}

// Ячейка спикера — крупный кружок (74px), активный спикер с пульсом, замьюченный с бейджем.
function SpeakerCell({ p, onTap }: { p: LiveMember; onTap: () => void }) {
  const isHost = p.role === 'HOST';
  const ringActive = p.speaking;
  return (
    <button onClick={onTap} style={{ border: 0, background: 'transparent', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 9, padding: 0 }}>
      <span style={{ position: 'relative', display: 'block' }}>
        <span
          style={{
            width: 74, height: 74, borderRadius: '50%', display: 'grid', placeItems: 'center', overflow: 'hidden',
            font: "700 26px 'Wix Madefor Display',sans-serif", color: ringActive ? '#fff' : 'rgba(255,255,255,.88)',
            background: ringActive ? 'rgba(203,240,90,.14)' : 'rgba(255,255,255,.07)',
            border: `2px solid ${ringActive ? 'var(--accent)' : 'rgba(255,255,255,.16)'}`,
            animation: ringActive ? 'pls 1.6s ease-out infinite' : undefined,
            opacity: p.reconnecting ? 0.5 : 1,
          }}
        >
          {p.photoUrl ? <img src={p.photoUrl} alt="" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : initialOf(p.name)}
        </span>
        {p.reconnecting && <ReconnectRing size={74} />}
        {p.muted && (
          <span style={{ position: 'absolute', right: -1, bottom: -1, width: 26, height: 26, borderRadius: '50%', background: '#101014', border: '1.5px solid rgba(255,255,255,.22)', display: 'grid', placeItems: 'center' }}>
            <IconMic size={14} stroke="rgba(255,255,255,.85)" off />
          </span>
        )}
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
        <span style={{ font: "600 12.5px 'Golos Text',sans-serif", color: '#fff' }}>{p.isLocal ? 'Ты' : p.name}</span>
        {isHost && <span style={{ font: "700 9.5px 'Golos Text',sans-serif", letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--accent)' }}>ведущий</span>}
      </span>
    </button>
  );
}

// Ячейка слушателя — мельче (52px), поднятая рука → бейдж.
function ListenerCell({ p, onTap }: { p: LiveMember; onTap: () => void }) {
  return (
    <button onClick={onTap} style={{ border: 0, background: 'transparent', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7, padding: 0 }}>
      <span style={{ position: 'relative', display: 'block' }}>
        <span style={{ width: 52, height: 52, borderRadius: '50%', overflow: 'hidden', background: 'rgba(255,255,255,.06)', border: '1.5px solid rgba(255,255,255,.12)', display: 'grid', placeItems: 'center', font: "700 18px 'Wix Madefor Display',sans-serif", color: 'rgba(255,255,255,.7)', opacity: p.reconnecting ? 0.5 : 1 }}>
          {p.photoUrl ? <img src={p.photoUrl} alt="" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : initialOf(p.name)}
        </span>
        {p.reconnecting && <ReconnectRing size={52} />}
        {p.handRaised && (
          <span style={{ position: 'absolute', right: -3, top: -3, width: 22, height: 22, borderRadius: '50%', background: 'var(--accent)', border: '1.5px solid #101014', display: 'grid', placeItems: 'center' }}>
            <IconHandUp size={12} stroke="#101014" />
          </span>
        )}
      </span>
      <span style={{ font: "500 11px 'Golos Text',sans-serif", color: 'rgba(255,255,255,.72)' }}>{p.isLocal ? 'Ты' : p.name}</span>
    </button>
  );
}

// Скелетон-ячейка (пока идёт подключение и участники не подтянулись): кружок + подпись с шиммером.
function SkeletonCell({ size }: { size: number }) {
  const shimmer: CSSProperties = {
    background: 'linear-gradient(100deg, rgba(255,255,255,.05) 30%, rgba(255,255,255,.13) 50%, rgba(255,255,255,.05) 70%)',
    backgroundSize: '200% 100%',
    animation: 'shimmer 1.4s linear infinite',
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: size >= 74 ? 9 : 7 }}>
      <span style={{ width: size, height: size, borderRadius: '50%', ...shimmer }} />
      <span style={{ width: Math.round(size * 0.7), height: 9, borderRadius: 5, ...shimmer }} />
    </div>
  );
}

// Прогресс-кольцо поверх аватара, пока участник переподключается (аватар остаётся на месте).
function ReconnectRing({ size }: { size: number }) {
  return (
    <span
      style={{
        position: 'absolute', left: 0, top: 0, width: size, height: size, borderRadius: '50%',
        border: '2.5px solid rgba(255,255,255,.25)', borderTopColor: '#fff',
        animation: 'spin .8s linear infinite', pointerEvents: 'none', boxSizing: 'border-box',
      }}
    />
  );
}
