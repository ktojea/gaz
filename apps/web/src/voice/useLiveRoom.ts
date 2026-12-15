// Реальная LiveKit-беседка (SPEC-VOICE-01 Ф1). Инкапсулирует жизненный цикл Room:
// подключение по короткоживущему токену, публикация/подписка аудио, active-speaker, роли/руки
// из participant-metadata (свой WS-слой не вводим). Состояние комнаты — единый источник для UI.
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AudioPresets,
  ConnectionQuality,
  ConnectionState,
  DisconnectReason,
  Participant,
  RemoteTrack,
  Room,
  RoomEvent,
  Track,
  TrackEvent,
} from 'livekit-client';
import { api } from '../api/client';
import type { VoiceRole } from '../api/types';

// Аудио-профиль беседки: хорошее качество голоса при низкой задержке.
// echo/noise/gain — чистый голос; dtx — не шлём тишину; red — устойчивость к потерям; music — 48к моно.
const MIC_CAPTURE = { echoCancellation: true, noiseSuppression: true, autoGainControl: true } as const;
const MIC_PUBLISH = { dtx: true, red: true, audioPreset: AudioPresets.music } as const;

export type LiveStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'error';

/** Человекочитаемая причина отказа микрофона (getUserMedia/DOMException) — для тоста и диагностики. */
function micErrorText(e: unknown): string {
  const name = (e as { name?: string } | null)?.name || '';
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return 'Нет доступа к микрофону. Разреши доступ Telegram в настройках телефона.';
  if (name === 'NotFoundError') return 'Микрофон не найден.';
  if (name === 'NotReadableError') return 'Микрофон занят другим приложением.';
  return name ? `Не удалось включить микрофон (${name}).` : 'Не удалось включить микрофон.';
}

export interface LiveMember {
  profileId: number;
  name: string;
  photoUrl: string | null;
  role: VoiceRole;
  handRaised: boolean;
  speaking: boolean;
  muted: boolean;
  isLocal: boolean;
  // Идёт переподключение — аватар НЕ убираем, показываем на нём прогресс-кольцо.
  reconnecting: boolean;
}

const pidFromIdentity = (identity: string): number => {
  const m = /^p(\d+)$/.exec(identity);
  return m ? Number(m[1]) : -1;
};

// role === null → в metadata нет валидной роли (пусто/битое). НЕ трактуем как LISTENER,
// иначе на пустой metadata (частой после реконнекта) хост слетал бы в слушатели.
function parseMeta(p: Participant): { role: VoiceRole | null; handRaised: boolean } {
  try {
    const m = JSON.parse(p.metadata || '{}');
    const role: VoiceRole | null =
      m.role === 'HOST' || m.role === 'SPEAKER' || m.role === 'LISTENER' ? m.role : null;
    return { role, handRaised: !!m.handRaised };
  } catch {
    return { role: null, handRaised: false };
  }
}

function toMember(
  p: Participant,
  isLocal: boolean,
  photoMap: Record<number, string>,
  roleOverride?: VoiceRole,
): LiveMember {
  const meta = parseMeta(p);
  // Мик активен = есть опубликованный незамьюченный микрофон-трек (единый сигнал для local/remote).
  const muted = !p.isMicrophoneEnabled;
  const id = pidFromIdentity(p.identity);
  // Роль локального участника берём из токена (metadata может ещё не долететь на первом рендере).
  const role = roleOverride ?? meta.role ?? 'LISTENER';
  return {
    profileId: id,
    name: p.name || 'gaz',
    photoUrl: photoMap[id] ?? null,
    role,
    handRaised: meta.handRaised,
    speaking: p.isSpeaking && !muted,
    muted,
    isLocal,
    // Удалённый участник теряет связь (Lost) → показать кольцо, не убирая аватар.
    reconnecting: !isLocal && p.connectionQuality === ConnectionQuality.Lost,
  };
}

export interface LiveRoom {
  status: LiveStatus;
  error: string | null;
  role: VoiceRole;
  canPublish: boolean;
  muted: boolean;
  audioBlocked: boolean;
  members: LiveMember[];
  connectedAt: number | null;
  toggleMute: () => Promise<void>;
  setHand: (raised: boolean) => Promise<void>;
  grant: (profileId: number, speaker: boolean) => Promise<void>;
  moderate: (profileId: number, action: 'mute' | 'remove') => Promise<void>;
  unlockAudio: () => Promise<void>;
  leave: () => Promise<void>;
}

/**
 * Подключение к беседке-активности. При смене activityId переподключается; при размонтировании —
 * дисконнект (LiveKit-комната закрывается для этого клиента). leave() ещё и уведомляет бэк.
 */
export function useLiveRoom(activityId: number | null, onError?: (msg: string) => void): LiveRoom {
  const roomRef = useRef<Room | null>(null);
  const photoMapRef = useRef<Record<number, string>>({});
  const connectedAtRef = useRef<number | null>(null);
  // Намерение по своему мику: true = «хочу говорить». Если трек замьютился при true — это внешний мут (ведущий).
  const micIntentRef = useRef(false);
  // Роль из токена — авторитетна для локального участника (хост=автор, постоянно).
  const tokenRoleRef = useRef<VoiceRole>('LISTENER');
  // Грейс-период: недавно отвалившиеся участники (profileId → снимок+время). Показываем ~7с
  // с индикатором проблемы связи — вдруг переподключатся (частый кейс на мобильных).
  const recentlyLeftRef = useRef<Map<number, { member: LiveMember; at: number }>>(new Map());
  const [, setTick] = useState(0);
  const rerender = useCallback(() => setTick((t) => t + 1), []);

  const [status, setStatus] = useState<LiveStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<VoiceRole>('LISTENER');
  const [canPublish, setCanPublish] = useState(false);
  // Autoplay-политика: мобильные глушат звук до жеста. true → нужен тап, чтобы услышать.
  const [audioBlocked, setAudioBlocked] = useState(false);
  // Явное состояние своего микрофона — источник истины для UI (не полагаемся на пересчёт в рендере).
  const [micOn, setMicOn] = useState(false);

  useEffect(() => {
    if (activityId == null) return;
    let cancelled = false;
    const room = new Room({ adaptiveStream: true, dynacast: true });
    roomRef.current = room;

    // Воспроизведение удалённого аудио: livekit-client НЕ играет его сам — трек надо attach()
    // к <audio> в DOM. Держим элементы, чтобы снять при отписке/выходе.
    const audioEls = new Set<HTMLMediaElement>();
    const attachAudio = (track: RemoteTrack) => {
      if (track.kind !== Track.Kind.Audio) return;
      const el = track.attach();
      el.setAttribute('data-lk-voice', '');
      (el as HTMLAudioElement).autoplay = true;
      el.style.display = 'none';
      document.body.appendChild(el);
      audioEls.add(el);
    };
    const detachAudio = (track: RemoteTrack) => {
      if (track.kind !== Track.Kind.Audio) return;
      track.detach().forEach((el) => {
        el.remove();
        audioEls.delete(el);
      });
    };

    // Аватары: LiveKit несёт имя, но не фото — тянем из детальной и МЕРЖИМ (не затираем),
    // обновляя при подключении новых участников.
    const refreshPhotos = async () => {
      try {
        const d = await api.activity(activityId);
        const map = { ...photoMapRef.current };
        for (const v of d.voiceParticipants) if (v.photoUrl) map[v.profileId] = v.photoUrl;
        photoMapRef.current = map;
        rerender();
      } catch {
        /* без аватаров — покажем инициалы */
      }
    };

    const onLocalMeta = (p?: Participant) => {
      if (p && roomRef.current && p.identity === roomRef.current.localParticipant.identity) {
        const meta = parseMeta(p);
        // Хост (автор) — постоянная роль; не понижаем по metadata. Иначе применяем только валидную роль.
        if (tokenRoleRef.current === 'HOST') {
          setRole('HOST');
          setCanPublish(true);
        } else if (meta.role !== null) {
          setRole(meta.role);
          setCanPublish(meta.role !== 'LISTENER');
        }
      }
      rerender();
    };

    // Телеметрия реконнектов (#4b): шлём причину/качество на бэк для админ-мониторинга. Best-effort.
    let lastQualitySent = 0;
    const sendTelemetry = (event: string, reason?: string, quality?: string) => {
      void api.voiceTelemetry(activityId, event, reason, quality).catch(() => {});
    };

    // Синхронизировать индикатор своего мика с реальным состоянием трека.
    const syncMic = () => {
      if (!cancelled && roomRef.current) setMicOn(roomRef.current.localParticipant.isMicrophoneEnabled);
    };

    // Слушать события САМОГО микрофонного трека — надёжнее Room-геттера (ловит и мут ведущим).
    const boundMicTracks = new WeakSet<object>();
    const bindMicTrack = () => {
      const pub = roomRef.current?.localParticipant.getTrackPublication(Track.Source.Microphone);
      const track = pub?.track;
      if (!track || boundMicTracks.has(track)) return;
      boundMicTracks.add(track);
      track.on(TrackEvent.Muted, () => {
        if (cancelled) return;
        // Замьютило, хотя мы хотели говорить → это ведущий выключил нам микрофон.
        if (micIntentRef.current) {
          micIntentRef.current = false;
          onError?.('Ведущий выключил тебе микрофон.');
        }
        setMicOn(false);
        rerender();
      });
      track.on(TrackEvent.Unmuted, () => { if (!cancelled) { setMicOn(true); rerender(); } });
    };

    const GRACE_MS = 7000;
    room
      .on(RoomEvent.ParticipantConnected, (p) => {
        // Вернулся — убираем из грейс-периода.
        const pid = pidFromIdentity(p.identity);
        if (pid >= 0) recentlyLeftRef.current.delete(pid);
        void refreshPhotos();
        rerender();
      })
      .on(RoomEvent.ParticipantDisconnected, (p) => {
        // Держим аватар ещё GRACE_MS с меткой reconnecting — вдруг переподключится.
        const ghost = toMember(p, false, photoMapRef.current);
        ghost.reconnecting = true;
        recentlyLeftRef.current.set(ghost.profileId, { member: ghost, at: Date.now() });
        setTimeout(() => {
          const e = recentlyLeftRef.current.get(ghost.profileId);
          if (e && Date.now() - e.at >= GRACE_MS) {
            recentlyLeftRef.current.delete(ghost.profileId);
            if (!cancelled) rerender();
          }
        }, GRACE_MS + 100);
        rerender();
      })
      .on(RoomEvent.ActiveSpeakersChanged, () => rerender())
      .on(RoomEvent.ConnectionQualityChanged, (q, p) => {
        // Телеметрия качества локального участника (троттлинг 30с) — только poor/lost.
        if (p && roomRef.current && p.identity === roomRef.current.localParticipant.identity) {
          const now = Date.now();
          if ((q === ConnectionQuality.Poor || q === ConnectionQuality.Lost) && now - lastQualitySent > 30_000) {
            lastQualitySent = now;
            sendTelemetry(q === ConnectionQuality.Lost ? 'quality_lost' : 'quality_poor', undefined, String(q));
          }
        }
        rerender();
      })
      .on(RoomEvent.TrackMuted, () => { syncMic(); rerender(); })
      .on(RoomEvent.TrackUnmuted, () => { syncMic(); rerender(); })
      .on(RoomEvent.TrackSubscribed, (track) => { attachAudio(track); rerender(); })
      .on(RoomEvent.TrackUnsubscribed, (track) => { detachAudio(track); rerender(); })
      .on(RoomEvent.LocalTrackPublished, () => { bindMicTrack(); syncMic(); rerender(); })
      .on(RoomEvent.LocalTrackUnpublished, () => { syncMic(); rerender(); })
      .on(RoomEvent.ParticipantMetadataChanged, (_prev, p) => onLocalMeta(p))
      .on(RoomEvent.AudioPlaybackStatusChanged, () => {
        if (!cancelled) { setAudioBlocked(!room.canPlaybackAudio); rerender(); }
      })
      .on(RoomEvent.ConnectionStateChanged, (st) => {
        if (st === ConnectionState.Connected) setStatus('connected');
        else if (st === ConnectionState.Reconnecting) {
          setStatus('reconnecting');
          sendTelemetry('reconnecting');
        }
      })
      .on(RoomEvent.Reconnected, () => {
        if (cancelled) return;
        setStatus('connected');
        // Роль хоста могла «слететь» — переустанавливаем из токена (авторитетно).
        setRole(tokenRoleRef.current);
        setCanPublish(tokenRoleRef.current !== 'LISTENER');
        // Мик после full-reconnect не восстанавливается сам — вернём, если хотели говорить.
        if (micIntentRef.current) {
          void roomRef.current?.localParticipant
            .setMicrophoneEnabled(true, MIC_CAPTURE, MIC_PUBLISH)
            .then(syncMic)
            .catch(() => {});
        }
        sendTelemetry('reconnected');
        rerender();
      })
      .on(RoomEvent.Disconnected, (reason) => {
        if (cancelled) return;
        setStatus('idle');
        sendTelemetry('disconnected', reason != null ? DisconnectReason[reason] : undefined);
      });

    (async () => {
      try {
        setStatus('connecting');
        setError(null);
        const t = await api.voiceToken(activityId);
        if (cancelled) return;
        // Прямой UDP на мобильном NAT держится ~15с и умирает → livekit делает full-reconnect по кругу.
        // Форсируем TURN-relay (переживает NAT/файрволы, в т.ч. по TLS) — стабильнее для мобильных.
        await room.connect(t.url, t.token, { rtcConfig: { iceTransportPolicy: 'relay' } });
        if (cancelled) {
          void room.disconnect();
          return;
        }
        connectedAtRef.current = Date.now();
        tokenRoleRef.current = t.role;
        setRole(t.role);
        setCanPublish(t.canPublish);
        // Микрофон НЕ включаем автоматически: getUserMedia в Telegram-webview требует явного
        // жеста пользователя (SR-43 mic-consent) и иначе виснет, растягивая подключение.
        // Спикер/хост входят приглушёнными и включают мик кнопкой (toggleMute).
        // Разблокировать проигрывание (может требовать жеста — тогда покажем подсказку).
        try {
          await room.startAudio();
        } catch {
          /* нужен жест — ловим через audioBlocked */
        }
        setAudioBlocked(!room.canPlaybackAudio);
        await refreshPhotos();
        setStatus('connected');
        rerender();
      } catch (e) {
        if (!cancelled) {
          setError('Не удалось подключиться к беседке');
          setStatus('error');
          onError?.('Не удалось подключиться к беседке. Проверь доступ к микрофону.');
        }
      }
    })();

    return () => {
      cancelled = true;
      room.removeAllListeners();
      void room.disconnect();
      audioEls.forEach((el) => el.remove());
      audioEls.clear();
      recentlyLeftRef.current.clear();
      roomRef.current = null;
      connectedAtRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activityId]);

  const members: LiveMember[] = [];
  const room = roomRef.current;
  if (room && (status === 'connected' || status === 'reconnecting')) {
    // Локальному участнику проставляем mute из явного micOn (надёжнее пересчёта в рендере).
    const localMember = toMember(room.localParticipant, true, photoMapRef.current, role);
    localMember.muted = !micOn;
    localMember.speaking = micOn && room.localParticipant.isSpeaking;
    localMember.reconnecting = status === 'reconnecting';
    members.push(localMember);
    room.remoteParticipants.forEach((p) => members.push(toMember(p, false, photoMapRef.current)));
    // Добавляем недавно отвалившихся (грейс ~7с), которых сейчас нет в комнате — с меткой reconnecting.
    const present = new Set(members.map((m) => m.profileId));
    const now = Date.now();
    recentlyLeftRef.current.forEach((e, pid) => {
      if (!present.has(pid) && now - e.at < 7000) members.push({ ...e.member, reconnecting: true });
    });
  }
  const muted = !micOn;

  // Разблокировать воспроизведение звука (autoplay-политика) — вызываем из любого жеста.
  const unlockAudio = useCallback(async () => {
    const r = roomRef.current;
    if (!r) return;
    try {
      await r.startAudio();
      setAudioBlocked(!r.canPlaybackAudio);
    } catch {
      /* ещё не жест — подсказка останется */
    }
  }, []);

  const toggleMute = useCallback(async () => {
    const r = roomRef.current;
    if (!r) return;
    const next = !micOn; // намерение от нашего UI-состояния (геттер лагает по событиям)
    micIntentRef.current = next; // помним намерение (для детекта мута ведущим)
    setMicOn(next); // оптимистично — кнопка флипается мгновенно
    try {
      // getUserMedia на iOS требует, чтобы включение мика было ПЕРВЫМ шагом жеста (без await до него).
      await r.localParticipant.setMicrophoneEnabled(next, MIC_CAPTURE, MIC_PUBLISH);
      setMicOn(r.localParticipant.isMicrophoneEnabled); // примирение с фактом
      void unlockAudio(); // приём звука разблокируем уже после включения мика
    } catch (e) {
      setMicOn(!next); // откат оптимистичного состояния
      onError?.(micErrorText(e));
    }
    rerender();
  }, [micOn, onError, rerender, unlockAudio]);

  const setHand = useCallback(
    async (raised: boolean) => {
      if (activityId == null) return;
      void unlockAudio(); // жест слушателя — разблокируем приём звука
      try {
        await api.voiceHand(activityId, raised);
      } catch {
        onError?.('Не получилось поднять руку.');
      }
    },
    [activityId, onError, unlockAudio],
  );

  const grant = useCallback(
    async (profileId: number, speaker: boolean) => {
      if (activityId == null) return;
      try {
        await api.voiceGrant(activityId, profileId, speaker);
      } catch {
        onError?.('Не получилось изменить роль участника.');
      }
    },
    [activityId, onError],
  );

  const moderate = useCallback(
    async (profileId: number, action: 'mute' | 'remove') => {
      if (activityId == null) return;
      try {
        await api.voiceModerate(activityId, profileId, action);
      } catch {
        onError?.('Не получилось применить модерацию.');
      }
    },
    [activityId, onError],
  );

  const leave = useCallback(async () => {
    if (activityId == null) return;
    try {
      await api.voiceLeave(activityId);
    } catch {
      /* всё равно дисконнектимся локально */
    }
    void roomRef.current?.disconnect();
  }, [activityId]);

  return {
    status,
    error,
    role,
    canPublish,
    muted,
    audioBlocked,
    members,
    connectedAt: connectedAtRef.current,
    toggleMute,
    setHand,
    grant,
    moderate,
    unlockAudio,
    leave,
  };
}
