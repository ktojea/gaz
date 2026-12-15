import { useCallback, useEffect, useReducer, useRef } from 'react';
import { ME_START, PEOPLE, type Me, type Person } from '../data/mock';
import { api, USE_MOCK } from '../api/client';
import {
  mockActivities,
  mockActivityDetail,
  mockToggleJoin,
  mockProjects,
  mockProjectDetail,
  mockToggleApply,
} from '../data/activitiesMock';
import type { AchievementView, ActivityCategory, ActivityCreateBody, ProjectCreateBody } from '../api/types';
import type { ProjectFilters } from './types';
import {
  apiCardToMe,
  apiCardToPerson,
  buildCatalogQuery,
  buildProfileBody,
  loadCoreDirectories,
} from '../data/directories';
import { initialState, reducer } from './reducer';
import { getTelegramUser, openTelegramLink, openTelegramShare, getStartParam } from '../telegram/telegram';
import { referralLink, REFERRAL_BOT } from '../data/directories';
import { getUnseenReleases, markReleasesSeen } from '../data/changelog';
import type { AppState, FilterField, MeField, Mode, Screen } from './types';

// --- Персист клиентской памяти реакций (лента/заряд) в localStorage ---
// Профиль и экран — со стороны сервера (сессия), здесь только то, что сервер не помнит
// по-простому: с кем уже провзаимодействовали, мэтчи, видимость, предпочтение режима.
const SESSION_KEY = 'gaz_session_v2';

type PersistedState = Pick<
  AppState,
  'mode' | 'liked' | 'skipped' | 'blocked' | 'matchedIds' | 'hidden' | 'seenLikeIds'
>;

function pickPersisted(s: AppState): PersistedState {
  return {
    mode: s.mode,
    liked: s.liked,
    skipped: s.skipped,
    blocked: s.blocked,
    matchedIds: s.matchedIds,
    hidden: s.hidden,
    seenLikeIds: s.seenLikeIds,
  };
}

// Человекочитаемое сообщение из ошибки API (см. request() в api/client).
// Размер страницы пагинации (лента людей/активностей/проектов).
const PAGE = 20;

// Dev-демо экранов «Симпатии» (?demo=likes): в этом режиме loadLikes не ходит в сеть,
// чтобы не затереть моковые данные пустым ответом. В прод-сборке всегда false.
function isDemoLikes(): boolean {
  try {
    return import.meta.env.DEV && !!new URLSearchParams(location.search).get('demo');
  } catch {
    return false;
  }
}

function apiErrMessage(e: unknown, fallback: string): string {
  const err = (e as { data?: { error?: { message?: string; fields?: Record<string, string> } } })?.data
    ?.error;
  // Если сервер вернул ошибки по полям — показываем их пользователю, а не общий текст.
  if (err?.fields && typeof err.fields === 'object') {
    const msgs = Array.from(new Set(Object.values(err.fields).filter((m): m is string => !!m)));
    if (msgs.length) return msgs.join('. ');
  }
  // Только человеческое сообщение сервера (err.message). Техническое `e.message` наших
  // ошибок — это «API <статус>» (client.ts): его в тост не показываем, берём fallback.
  return err?.message || fallback;
}

// Гидрация начального состояния: память реакций из localStorage, имя/аватар — из Telegram.
function loadInitialState(): AppState {
  const tg = getTelegramUser();
  // Имя в онбординге НЕ предзаполняем — человек вписывает сам. Тянем только аватар.
  const freshMe: Me = { ...ME_START, photoUrl: tg?.photoUrl };
  const base: AppState = { ...initialState, me: freshMe };
  try {
    if (typeof localStorage === 'undefined') return base;
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<PersistedState>;
    if (!saved || typeof saved !== 'object') return base;
    return {
      ...base,
      mode: saved.mode === 'list' || saved.mode === 'feed' ? saved.mode : base.mode,
      liked: Array.isArray(saved.liked) ? saved.liked : [],
      skipped: Array.isArray(saved.skipped) ? saved.skipped : [],
      blocked: Array.isArray(saved.blocked) ? saved.blocked : [],
      matchedIds: Array.isArray(saved.matchedIds) ? saved.matchedIds : [],
      hidden: !!saved.hidden,
      seenLikeIds: Array.isArray(saved.seenLikeIds) ? saved.seenLikeIds : [],
    };
  } catch {
    return base;
  }
}

// Хук-стор: состояние + все обработчики. Данные — с реального бэкенда (SPEC-API-01).
export function useAppStore() {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const booted = useRef(false);
  // Актуальный снимок state для асинхронных обработчиков (замыкания видят старый state).
  const stateRef = useRef(state);
  stateRef.current = state;

  // Синхронные флаги «идёт догрузка» на каждый поток: onScroll срабатывает часто,
  // а stateRef.loadingMore обновляется только после ре-рендера → иначе были бы дубли-запросы.
  const inflight = useRef({ people: false, activities: false, projects: false, likes: false, matches: false, openers: false });

  const patch = useCallback((p: Partial<AppState>) => dispatch({ type: 'PATCH', patch: p }), []);

  // flash(t) — тост с автоскрытием ~2.6с
  const flash = useCallback((t: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    dispatch({ type: 'PATCH', patch: { toast: t } });
    toastTimer.current = setTimeout(() => {
      dispatch({ type: 'PATCH', patch: { toast: null } });
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  // Персист памяти реакций.
  useEffect(() => {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(SESSION_KEY, JSON.stringify(pickPersisted(state)));
    } catch {
      /* приватный режим / переполнение — молча игнорируем */
    }
  }, [state.mode, state.liked, state.skipped, state.blocked, state.matchedIds, state.hidden, state.seenLikeIds]);

  // Загрузка каталога (лента + список строятся из state.people через selectors).
  const loadCatalog = useCallback(async () => {
    if (USE_MOCK) {
      dispatch({ type: 'PATCH', patch: { people: [], peopleCursor: null, catalogTotal: 0 } });
      return;
    }
    try {
      const s = stateRef.current;
      // Фильтры/поиск считает сервер (SR-19): переводим выбор в id и шлём в query.
      const filters = await buildCatalogQuery(s.filters, s.q, s.filterMine, s.me);
      const r = await api.list({ ...filters, limit: PAGE });
      dispatch({
        type: 'PATCH',
        patch: { people: r.items.map(apiCardToPerson), peopleCursor: r.nextCursor, catalogTotal: r.total },
      });
    } catch (e) {
      flash(apiErrMessage(e, 'Не удалось загрузить людей.'));
    }
  }, [flash]);

  // Догрузка следующей страницы людей (кнопка «Показать ещё»).
  // Шлём те же фильтры + курсор — страница остаётся в рамках текущего фильтра.
  const loadMorePeople = useCallback(async () => {
    const s = stateRef.current;
    if (!s.peopleCursor || inflight.current.people) return;
    inflight.current.people = true;
    dispatch({ type: 'PATCH', patch: { loadingMore: true } });
    try {
      const filters = await buildCatalogQuery(s.filters, s.q, s.filterMine, s.me);
      const r = await api.list({ ...filters, limit: PAGE, cursor: s.peopleCursor });
      dispatch({
        type: 'PATCH',
        patch: {
          people: stateRef.current.people.concat(r.items.map(apiCardToPerson)),
          peopleCursor: r.nextCursor,
          catalogTotal: r.total,
          loadingMore: false,
        },
      });
    } catch (e) {
      dispatch({ type: 'PATCH', patch: { loadingMore: false } });
      flash(apiErrMessage(e, 'Не удалось загрузить ещё.'));
    } finally {
      inflight.current.people = false;
    }
  }, [flash]);

  // Смена фильтров/поиска/«моё направление» → перезагрузка каталога с сервера (SR-19).
  // Дебаунс (набор текста в поиске не спамит запросами). Первый прогон пропускаем —
  // начальную загрузку делает бутстрап/переход в каталог.
  const catalogReloadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const catalogReloadFirst = useRef(true);
  const catalogFilterSig = JSON.stringify({ f: state.filters, q: state.q.trim(), m: state.filterMine });
  useEffect(() => {
    if (catalogReloadFirst.current) {
      catalogReloadFirst.current = false;
      return;
    }
    if (catalogReloadTimer.current) clearTimeout(catalogReloadTimer.current);
    catalogReloadTimer.current = setTimeout(() => void loadCatalog(), 300);
    return () => {
      if (catalogReloadTimer.current) clearTimeout(catalogReloadTimer.current);
    };
  }, [catalogFilterSig, loadCatalog]);

  // Входящие симпатии + взаимные — для экрана «Симпатии» (первая страница).
  // Возвращает свежий список входящих (для проверки всплывашки без гонки со stateRef).
  const loadLikes = useCallback(async (): Promise<Person[]> => {
    // В демо-режиме не трогаем сеть — оставляем моковые данные как есть.
    if (isDemoLikes()) return stateRef.current.likesPeople;
    try {
      const [likes, matches, openers] = await Promise.all([api.likes(), api.matches(), api.openers()]);
      const likesPeople = likes.items.map(apiCardToPerson);
      dispatch({
        type: 'PATCH',
        patch: {
          likesPeople,
          matchesPeople: matches.items.map((m) => apiCardToPerson(m.user)),
          likesCursor: likes.nextCursor,
          matchesCursor: matches.nextCursor,
          // SR-34: доп. поля openedAt/opensCount кладём поверх Person (пройдут насквозь в Card).
          openersPeople: openers.items.map((o) => ({ ...apiCardToPerson(o), openedAt: o.openedAt, opensCount: o.opensCount })),
          openersCursor: openers.nextCursor,
        },
      });
      return likesPeople;
    } catch {
      /* тихо — экран покажет пусто */
      return [];
    }
  }, []);

  // Догрузка симпатий (бесконечная прокрутка на экране «Симпатии»).
  const loadMoreLikes = useCallback(async () => {
    const s = stateRef.current;
    if (s.likesCursor == null || inflight.current.likes) return;
    inflight.current.likes = true;
    dispatch({ type: 'PATCH', patch: { loadingMore: true } });
    try {
      const r = await api.likes(s.likesCursor);
      dispatch({
        type: 'PATCH',
        patch: { likesPeople: stateRef.current.likesPeople.concat(r.items.map(apiCardToPerson)), likesCursor: r.nextCursor, loadingMore: false },
      });
    } catch {
      dispatch({ type: 'PATCH', patch: { loadingMore: false } });
    } finally {
      inflight.current.likes = false;
    }
  }, []);

  // Догрузка мэтчей.
  const loadMoreMatches = useCallback(async () => {
    const s = stateRef.current;
    if (s.matchesCursor == null || inflight.current.matches) return;
    inflight.current.matches = true;
    dispatch({ type: 'PATCH', patch: { loadingMore: true } });
    try {
      const r = await api.matches(s.matchesCursor);
      dispatch({
        type: 'PATCH',
        patch: { matchesPeople: stateRef.current.matchesPeople.concat(r.items.map((m) => apiCardToPerson(m.user))), matchesCursor: r.nextCursor, loadingMore: false },
      });
    } catch {
      dispatch({ type: 'PATCH', patch: { loadingMore: false } });
    } finally {
      inflight.current.matches = false;
    }
  }, []);

  // SR-34: догрузка ленты «Открывали профиль» (курсор — строка).
  const loadMoreOpeners = useCallback(async () => {
    const s = stateRef.current;
    if (s.openersCursor == null || inflight.current.openers) return;
    inflight.current.openers = true;
    dispatch({ type: 'PATCH', patch: { loadingMore: true } });
    try {
      const r = await api.openers(s.openersCursor);
      dispatch({
        type: 'PATCH',
        patch: {
          openersPeople: stateRef.current.openersPeople.concat(
            r.items.map((o) => ({ ...apiCardToPerson(o), openedAt: o.openedAt, opensCount: o.opensCount })),
          ),
          openersCursor: r.nextCursor,
          loadingMore: false,
        },
      });
    } catch {
      dispatch({ type: 'PATCH', patch: { loadingMore: false } });
    } finally {
      inflight.current.openers = false;
    }
  }, []);

  // SR-36: поиск профиля по @нику → открыть карточку. Возвращает true, если найден.
  const searchByUsername = useCallback(async (username: string): Promise<boolean> => {
    const u = username.trim().replace(/^@/, '');
    if (!u) return false;
    try {
      const { card } = await api.byUsername(u);
      dispatch({ type: 'PATCH', patch: { openId: card.id, openCard: apiCardToPerson(card), menuOpen: false } });
      return true;
    } catch {
      return false;
    }
  }, []);

  // ── Активности ──
  const loadActivities = useCallback(
    async (override?: { category?: ActivityCategory | null; mine?: boolean }) => {
      const s = stateRef.current;
      const category = override && 'category' in override ? override.category : s.actCategory;
      const mine = override && 'mine' in override ? override.mine : s.actMineOnly;
      if (USE_MOCK) {
        const items = mockActivities({ category, mine });
        dispatch({ type: 'PATCH', patch: { activities: items, activitiesCursor: null, activitiesTotal: items.length } });
        return;
      }
      try {
        const q: Record<string, string | number> = { limit: PAGE };
        if (category) q.category = category;
        if (mine) q.mine = 1;
        const r = await api.activities(q);
        dispatch({ type: 'PATCH', patch: { activities: r.items, activitiesCursor: r.nextCursor, activitiesTotal: r.total } });
      } catch (e) {
        flash(apiErrMessage(e, 'Не удалось загрузить активности.'));
      }
    },
    [flash],
  );

  // Догрузка следующей страницы событий (с учётом текущих фильтров).
  const loadMoreActivities = useCallback(async () => {
    const s = stateRef.current;
    if (!s.activitiesCursor || inflight.current.activities) return;
    inflight.current.activities = true;
    dispatch({ type: 'PATCH', patch: { loadingMore: true } });
    try {
      const q: Record<string, string | number> = { limit: PAGE, cursor: s.activitiesCursor };
      if (s.actCategory) q.category = s.actCategory;
      if (s.actMineOnly) q.mine = 1;
      const r = await api.activities(q);
      dispatch({
        type: 'PATCH',
        patch: { activities: stateRef.current.activities.concat(r.items), activitiesCursor: r.nextCursor, activitiesTotal: r.total, loadingMore: false },
      });
    } catch (e) {
      dispatch({ type: 'PATCH', patch: { loadingMore: false } });
      flash(apiErrMessage(e, 'Не удалось загрузить ещё.'));
    } finally {
      inflight.current.activities = false;
    }
  }, [flash]);

  const goActivities = useCallback(() => {
    dispatch({ type: 'PATCH', patch: { screen: 'activities', openId: null, menuOpen: false } });
    void loadActivities();
  }, [loadActivities]);

  const setActCategory = useCallback(
    (category: ActivityCategory | null) => {
      dispatch({ type: 'PATCH', patch: { actCategory: category } });
      void loadActivities({ category, mine: stateRef.current.actMineOnly });
    },
    [loadActivities],
  );

  const toggleActMineOnly = useCallback(() => {
    const next = !stateRef.current.actMineOnly;
    dispatch({ type: 'PATCH', patch: { actMineOnly: next } });
    void loadActivities({ mine: next, category: stateRef.current.actCategory });
  }, [loadActivities]);

  const openActFilters = useCallback(() => dispatch({ type: 'PATCH', patch: { actFiltersOpen: true } }), []);
  const closeActFilters = useCallback(() => dispatch({ type: 'PATCH', patch: { actFiltersOpen: false } }), []);

  const openActivity = useCallback(
    (id: number) => {
      dispatch({ type: 'PATCH', patch: { myPanelOpen: false } });
      if (USE_MOCK) {
        const d = mockActivityDetail(id);
        if (d) dispatch({ type: 'PATCH', patch: { activityDetail: d } });
        else flash('Не удалось открыть активность.');
        return;
      }
      api
        .activity(id)
        .then((d) => dispatch({ type: 'PATCH', patch: { activityDetail: d } }))
        .catch(() => flash('Не удалось открыть активность.'));
    },
    [flash],
  );
  const closeActivity = useCallback(() => dispatch({ type: 'PATCH', patch: { activityDetail: null } }), []);

  const createActivity = useCallback(
    async (body: ActivityCreateBody): Promise<boolean> => {
      dispatch({ type: 'PATCH', patch: { busy: true } });
      try {
        await api.createActivity(body);
        void api.event('activity_created').catch(() => {});
        dispatch({ type: 'PATCH', patch: { busy: false } });
        flash('Активность создана!');
        await loadActivities();
        return true;
      } catch (e) {
        dispatch({ type: 'PATCH', patch: { busy: false } });
        flash(apiErrMessage(e, 'Не удалось создать активность.'));
        return false;
      }
    },
    [flash, loadActivities],
  );

  const joinActivity = useCallback(
    async (id: number) => {
      if (USE_MOCK) {
        mockToggleJoin(id, true);
        dispatch({ type: 'PATCH', patch: { activityDetail: mockActivityDetail(id) ?? null } });
        void loadActivities();
        flash('Ты в деле — увидимся!');
        return;
      }
      try {
        const d = await api.joinActivity(id);
        void api.event('activity_join').catch(() => {});
        dispatch({ type: 'PATCH', patch: { activityDetail: d } });
        void loadActivities();
      } catch (e) {
        flash(apiErrMessage(e, 'Не удалось присоединиться.'));
      }
    },
    [flash, loadActivities],
  );

  const leaveActivity = useCallback(
    async (id: number) => {
      if (USE_MOCK) {
        mockToggleJoin(id, false);
        dispatch({ type: 'PATCH', patch: { activityDetail: mockActivityDetail(id) ?? null } });
        void loadActivities();
        return;
      }
      try {
        await api.leaveActivity(id);
        const d = await api.activity(id).catch(() => null);
        dispatch({ type: 'PATCH', patch: { activityDetail: d } });
        void loadActivities();
      } catch (e) {
        flash(apiErrMessage(e, 'Не удалось выйти.'));
      }
    },
    [flash, loadActivities],
  );

  const deleteActivity = useCallback(
    async (id: number) => {
      try {
        await api.deleteActivity(id);
        dispatch({ type: 'PATCH', patch: { activityDetail: null } });
        flash('Активность удалена.');
        void loadActivities();
      } catch (e) {
        flash(apiErrMessage(e, 'Не удалось удалить.'));
      }
    },
    [flash, loadActivities],
  );

  const reportActivity = useCallback(
    async (id: number, reason: string) => {
      try {
        await api.reportActivity(id, reason);
        flash('Жалоба отправлена. Разберёмся.');
      } catch (e) {
        flash(apiErrMessage(e, 'Не удалось отправить жалобу.'));
      }
    },
    [flash],
  );

  // ── Проекты ──
  const loadProjects = useCallback(
    async (override?: ProjectFilters) => {
      const f = override || stateRef.current.projFilters;
      if (USE_MOCK) {
        const items = mockProjects({ category: f.category, stage: f.stage, mine: f.mineUni });
        dispatch({ type: 'PATCH', patch: { projects: items, projectsCursor: null, projectsTotal: items.length } });
        return;
      }
      try {
        const q: Record<string, string | number> = { limit: PAGE };
        if (f.category) q.category = f.category;
        if (f.stage) q.stage = f.stage;
        if (f.role) q.role = f.role;
        if (f.mineUni) q.mine = 1;
        const r = await api.projects(q);
        dispatch({ type: 'PATCH', patch: { projects: r.items, projectsCursor: r.nextCursor, projectsTotal: r.total } });
      } catch (e) {
        flash(apiErrMessage(e, 'Не удалось загрузить проекты.'));
      }
    },
    [flash],
  );

  // Догрузка следующей страницы проектов (с учётом текущих фильтров).
  const loadMoreProjects = useCallback(async () => {
    const s = stateRef.current;
    if (!s.projectsCursor || inflight.current.projects) return;
    inflight.current.projects = true;
    dispatch({ type: 'PATCH', patch: { loadingMore: true } });
    try {
      const f = s.projFilters;
      const q: Record<string, string | number> = { limit: PAGE, cursor: s.projectsCursor };
      if (f.category) q.category = f.category;
      if (f.stage) q.stage = f.stage;
      if (f.role) q.role = f.role;
      if (f.mineUni) q.mine = 1;
      const r = await api.projects(q);
      dispatch({
        type: 'PATCH',
        patch: { projects: stateRef.current.projects.concat(r.items), projectsCursor: r.nextCursor, projectsTotal: r.total, loadingMore: false },
      });
    } catch (e) {
      dispatch({ type: 'PATCH', patch: { loadingMore: false } });
      flash(apiErrMessage(e, 'Не удалось загрузить ещё.'));
    } finally {
      inflight.current.projects = false;
    }
  }, [flash]);

  // «Мои» (нижний шит): мои события/проекты, включая прошедшие/закрытые.
  const openMyPanel = useCallback(() => {
    dispatch({ type: 'PATCH', patch: { myPanelOpen: true } });
    const isProj = stateRef.current.actTab === 'projects';
    if (USE_MOCK) {
      dispatch({ type: 'PATCH', patch: isProj ? { myProjects: mockProjects({ mine: true }) } : { myActivities: mockActivities({ mine: true }) } });
      return;
    }
    (isProj ? api.myProjects() : api.myActivities())
      .then((items) => dispatch({ type: 'PATCH', patch: isProj ? { myProjects: items as any } : { myActivities: items as any } }))
      .catch((e) => flash(apiErrMessage(e, 'Не удалось загрузить «Мои».')));
  }, [flash]);
  const closeMyPanel = useCallback(() => dispatch({ type: 'PATCH', patch: { myPanelOpen: false } }), []);

  // ── «Беседка» (LiveKit, SPEC-VOICE-01 Ф1) ──
  // Список беседок: kind=VOICE (LIVE + запланированные). Реальное состояние комнаты — в useLiveRoom.
  const loadVoiceRooms = useCallback(async () => {
    try {
      const r = await api.activities({ kind: 'VOICE', limit: PAGE });
      dispatch({ type: 'PATCH', patch: { voiceRooms: r.items } });
    } catch (e) {
      flash(apiErrMessage(e, 'Не удалось загрузить беседки.'));
    }
  }, [flash]);

  const setActTab = useCallback(
    (tab: 'events' | 'projects' | 'voice') => {
      dispatch({ type: 'PATCH', patch: { actTab: tab } });
      if (tab === 'projects') void loadProjects();
      else if (tab === 'events') void loadActivities();
      else if (tab === 'voice') void loadVoiceRooms();
    },
    [loadProjects, loadActivities, loadVoiceRooms],
  );

  // Создать беседку (kind=VOICE). startNow → eventAt≈сейчас; иначе — плановое время (ISO).
  const createVoiceRoom = useCallback(
    async (input: { title: string; startAtIso: string; speakerCapacity: number; startNow: boolean }): Promise<number | null> => {
      try {
        const card = await api.createActivity({
          kind: 'VOICE',
          title: input.title,
          eventAt: input.startAtIso,
          speakerCapacity: input.speakerCapacity,
        });
        await loadVoiceRooms();
        if (input.startNow) {
          dispatch({ type: 'PATCH', patch: { voiceRoomId: card.id, voiceMinimized: false } });
        } else {
          flash('Беседка запланирована — придёт напоминание перед стартом.');
        }
        return card.id;
      } catch (e) {
        flash(apiErrMessage(e, 'Не удалось создать беседку.'));
        return null;
      }
    },
    [flash, loadVoiceRooms],
  );

  // «Напомнить» о запланированной беседке = записаться участником (ActivityParticipant):
  // на старте бэк пушит именно записавшимся (SR-40). Обновляем список, чтобы поднять флаг joined.
  const remindVoice = useCallback(
    async (id: number, on: boolean) => {
      try {
        if (on) await api.joinActivity(id);
        else await api.leaveActivity(id);
        await loadVoiceRooms();
      } catch (e) {
        flash(apiErrMessage(e, 'Не удалось изменить напоминание.'));
      }
    },
    [flash, loadVoiceRooms],
  );

  // Открыть/закрыть беседку (подключение к LiveKit ведёт useLiveRoom по voiceRoomId).
  const openVoiceRoom = useCallback((id: number) => {
    dispatch({ type: 'PATCH', patch: { voiceRoomId: id, voiceMinimized: false } });
  }, []);
  const closeVoiceRoom = useCallback(() => {
    dispatch({ type: 'PATCH', patch: { voiceRoomId: null, voiceMinimized: false } });
    void loadVoiceRooms();
  }, [loadVoiceRooms]);
  // Свернуть беседку в мини-бар / развернуть обратно (звонок продолжается).
  const minimizeVoiceRoom = useCallback(() => dispatch({ type: 'PATCH', patch: { voiceMinimized: true } }), []);
  const expandVoiceRoom = useCallback(() => dispatch({ type: 'PATCH', patch: { voiceMinimized: false } }), []);
  // Фильтр беседки (тема/эфир) + шит фильтров.
  const setVoiceTopic = useCallback((topic: string) => dispatch({ type: 'PATCH', patch: { voiceTopic: topic } }), []);
  const openVoiceFilters = useCallback(() => dispatch({ type: 'PATCH', patch: { voiceFiltersOpen: true } }), []);
  const closeVoiceFilters = useCallback(() => dispatch({ type: 'PATCH', patch: { voiceFiltersOpen: false } }), []);

  const openProject = useCallback(
    (id: number) => {
      dispatch({ type: 'PATCH', patch: { myPanelOpen: false } });
      if (USE_MOCK) {
        const d = mockProjectDetail(id);
        if (d) dispatch({ type: 'PATCH', patch: { projectDetail: d } });
        else flash('Не удалось открыть проект.');
        return;
      }
      api
        .project(id)
        .then((d) => dispatch({ type: 'PATCH', patch: { projectDetail: d } }))
        .catch(() => flash('Не удалось открыть проект.'));
    },
    [flash],
  );
  const closeProjectDetail = useCallback(() => dispatch({ type: 'PATCH', patch: { projectDetail: null } }), []);

  const createProject = useCallback(
    async (body: ProjectCreateBody): Promise<boolean> => {
      dispatch({ type: 'PATCH', patch: { busy: true } });
      try {
        await api.createProject(body);
        dispatch({ type: 'PATCH', patch: { busy: false } });
        flash('Проект опубликован!');
        await loadProjects();
        return true;
      } catch (e) {
        dispatch({ type: 'PATCH', patch: { busy: false } });
        flash(apiErrMessage(e, 'Не удалось опубликовать проект.'));
        return false;
      }
    },
    [flash, loadProjects],
  );

  const applyProject = useCallback(
    async (id: number, message?: string) => {
      if (USE_MOCK) {
        mockToggleApply(id, true);
        dispatch({ type: 'PATCH', patch: { projectDetail: mockProjectDetail(id) ?? null } });
        void loadProjects();
        flash('Отклик отправлен автору.');
        return;
      }
      try {
        const d = await api.applyProject(id, message);
        dispatch({ type: 'PATCH', patch: { projectDetail: d } });
        void loadProjects();
      } catch (e) {
        flash(apiErrMessage(e, 'Не удалось откликнуться.'));
      }
    },
    [flash, loadProjects],
  );

  const withdrawProject = useCallback(
    async (id: number) => {
      if (USE_MOCK) {
        mockToggleApply(id, false);
        dispatch({ type: 'PATCH', patch: { projectDetail: mockProjectDetail(id) ?? null } });
        void loadProjects();
        return;
      }
      try {
        await api.withdrawProject(id);
        const d = await api.project(id).catch(() => null);
        dispatch({ type: 'PATCH', patch: { projectDetail: d } });
        void loadProjects();
      } catch (e) {
        flash(apiErrMessage(e, 'Не удалось отозвать отклик.'));
      }
    },
    [flash, loadProjects],
  );

  const toggleProjectClosed = useCallback(
    async (id: number, closed: boolean) => {
      try {
        const d = await api.closeProject(id, closed);
        dispatch({ type: 'PATCH', patch: { projectDetail: d } });
        void loadProjects();
      } catch (e) {
        flash(apiErrMessage(e, 'Не удалось изменить набор.'));
      }
    },
    [flash, loadProjects],
  );

  const deleteProject = useCallback(
    async (id: number) => {
      try {
        await api.deleteProject(id);
        dispatch({ type: 'PATCH', patch: { projectDetail: null } });
        flash('Проект удалён.');
        void loadProjects();
      } catch (e) {
        flash(apiErrMessage(e, 'Не удалось удалить.'));
      }
    },
    [flash, loadProjects],
  );

  const reportProject = useCallback(
    async (id: number, reason: string) => {
      try {
        await api.reportProject(id, reason);
        flash('Жалоба отправлена. Разберёмся.');
      } catch (e) {
        flash(apiErrMessage(e, 'Не удалось отправить жалобу.'));
      }
    },
    [flash],
  );

  const openProjFilters = useCallback(() => dispatch({ type: 'PATCH', patch: { projFiltersOpen: true } }), []);
  const closeProjFilters = useCallback(() => dispatch({ type: 'PATCH', patch: { projFiltersOpen: false } }), []);
  const setProjFilters = useCallback(
    (patch: Partial<ProjectFilters>) => {
      const next = { ...stateRef.current.projFilters, ...patch };
      dispatch({ type: 'PATCH', patch: { projFilters: next } });
      void loadProjects(next);
    },
    [loadProjects],
  );
  const resetProjFilters = useCallback(() => {
    const next: ProjectFilters = { category: null, stage: null, role: null, mineUni: false };
    dispatch({ type: 'PATCH', patch: { projFilters: next } });
    void loadProjects(next);
  }, [loadProjects]);

  // --- Бутстрап: справочники + сессия (один раз, StrictMode-safe) ---
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    (async () => {
      try {
        // DEV-only мок-бут для просмотра UI без бэкенда (?mock=1): пропускаем сеть,
        // входим onboarded сразу в раздел «Активности» → вкладка «Беседка».
        // В прод-сборке (import.meta.env.DEV=false) блок вырезается.
        if (import.meta.env.DEV && new URLSearchParams(location.search).get('mock') === '1') {
          dispatch({
            type: 'PATCH',
            patch: { me: { ...ME_START, name: 'Ты' }, myId: 0, onboarded: true, screen: 'activities', actTab: 'voice', booting: false },
          });
          return;
        }

        // Dev-демо экранов «Симпатии»: ?demo=likes наполняет входящие/взаимные/открывавших
        // из мока, форсирует onboarded-состояние и показывает всплывашку. Работает даже без
        // локального профиля/бэкенда. В прод-сборке (import.meta.env.DEV=false) блок вырезается.
        const demo = import.meta.env.DEV ? new URLSearchParams(location.search).get('demo') : null;

        // В demo-режиме сеть best-effort: без локального бэка справочники/сессия могут не
        // ответить — это не должно ронять превью (падаем в гостя s.me=null).
        let s: Awaited<ReturnType<typeof api.session>>;
        try {
          await loadCoreDirectories();
          s = await api.session();
        } catch (e) {
          if (!demo) throw e;
          s = { me: null } as Awaited<ReturnType<typeof api.session>>;
        }
        void api.event('open').catch(() => {}); // событие воронки (best-effort)
        if (demo === 'likes' || demo === '1') {
          const av = (n: number) => `https://i.pravatar.cc/160?img=${n}`;
          // Демо-достижения (SPEC-ACH-01) — чтобы увидеть чипы в карточках.
          const A = (icon: string, title: string, description?: string): AchievementView => ({ icon, title, description: description ?? null, position: 0 });
          const demoPerson = (id: number, img: number, ach: AchievementView[]): Person =>
            ({ ...(PEOPLE.find((p) => p.id === id) as Person), photoUrl: av(img), achievements: ach.map((a, i) => ({ ...a, position: i })) });
          const likesDemo = [
            demoPerson(5, 47, [A('trophy', 'Победитель кейс-чемпионата', 'Changellenge Cup Russia 2025 — 1 место в финансовом кейсе.'), A('graduation', 'Красный диплом'), A('flag', 'Волонтёр Олимпиады')]),
            demoPerson(2, 12, [A('code', 'Хакатон VK — 2 место'), A('star', 'Топ-10 на Codeforces Round')]),
            demoPerson(7, 45, [A('mic', 'Спикер TEDxYouth', 'Выступление про право и ИИ, 300+ зрителей.'), A('book', 'Публикация в студ. журнале')]),
          ];
          const matchesDemo = [
            demoPerson(8, 13, [A('rocket', 'Запустил стартап', 'Пет-проект вырос в MVP с первыми платящими пользователями.'), A('medal', 'GameJam — гран-при')]),
            demoPerson(1, 44, [A('brush', 'Дизайн-система для НКО'), A('camera', 'Персональная фотовыставка')]),
          ];
          // SR-34 демо: кто «переходил в мой ТГ» — с временем и счётчиком переходов.
          const minsAgo = (m: number) => new Date(Date.now() - m * 60000).toISOString();
          const openersDemo: Person[] = [
            { ...demoPerson(3, 32, [A('flask', 'Грант на исследование'), A('book', 'Соавтор статьи')]), openedAt: minsAgo(4), opensCount: 2 },
            { ...demoPerson(6, 15, [A('ball', 'КМС по волейболу')]), openedAt: minsAgo(48), opensCount: 1 },
            { ...demoPerson(4, 25, [A('briefcase', 'Стажировка в Яндексе'), A('chess', 'Разряд по шахматам')]), openedAt: minsAgo(26 * 60), opensCount: 3 },
          ];
          const meAch = [A('trophy', 'Победитель хакатона', 'HSE Hack 2025 — первое место, проект по студ-нетворкингу.'), A('fire', 'Разряд по плаванию')].map((a, i) => ({ ...a, position: i }));
          const meBase: Me = s.me ? apiCardToMe(s.me) : { ...ME_START, name: 'Ты', seek: [1, 4, 6], offer: [1, 5, 6] };
          const meDemo: Me = { ...meBase, achievements: meAch };
          dispatch({
            type: 'PATCH',
            patch: {
              me: meDemo,
              myId: s.me?.id ?? 0,
              onboarded: true,
              screen: 'likes',
              booting: false,
              likesPeople: likesDemo,
              matchesPeople: matchesDemo,
              openersPeople: openersDemo,
              seenLikeIds: [],
              likesPopup: likesDemo,
              likesView: 'list',
            },
          });
          if (s.me) await loadCatalog();
          return;
        }

        if (s.me) {
          dispatch({
            type: 'PATCH',
            patch: { me: apiCardToMe(s.me), myId: s.me.id, onboarded: true, screen: 'catalog', booting: false },
          });
          await loadCatalog();
          // Счётчики раздела «Активности» (события+проекты) для бейджа в таб-баре — best-effort.
          void Promise.all([api.activities({ limit: 1 }), api.projects({ limit: 1 })])
            .then(([a, p]) => dispatch({ type: 'PATCH', patch: { activitiesTotal: a.total, projectsTotal: p.total } }))
            .catch(() => {});
          // Грузим симпатии и, если есть новые (непоказанные) — всплывашка при заходе.
          void loadLikes().then((likes) => maybeShowLikesPopup(likes));
          dispatch({ type: 'PATCH', patch: { unseenReleases: getUnseenReleases() } });
          // Диплинк ?startapp=u<id> (SPEC-CTC-01 §5): открыть карточку профиля.
          const um = /^u(\d+)$/.exec(getStartParam());
          if (um) {
            const pid = Number(um[1]);
            void api.card(pid)
              .then((c) => dispatch({ type: 'PATCH', patch: { openId: pid, openCard: apiCardToPerson(c) } }))
              .catch(() => {});
          }
        } else {
          const tg = getTelegramUser();
          dispatch({
            type: 'PATCH',
            patch: {
              me: { ...ME_START, photoUrl: tg?.photoUrl },
              onboarded: false,
              screen: 'onboarding',
              booting: false,
            },
          });
          // Витрина реальных профилей для велком-экрана (гость).
          loadShowcase();
        }
      } catch (e) {
        const status = (e as { status?: number })?.status;
        const msg =
          status === 401
            ? 'Открой приложение из Telegram — через кнопку у бота @gaz_hse_bot.'
            : apiErrMessage(e, 'Не удалось подключиться к серверу. Попробуй позже.');
        dispatch({ type: 'PATCH', patch: { booting: false, bootError: msg } });
      }
    })();
  }, [loadCatalog, loadLikes]);

  // --- Метрика «время в приложении»: раз в 30с шлём накопленные секунды ---
  // Считаем только активное (видимое) время: при уходе в фон/закрытии — досылаем остаток.
  useEffect(() => {
    let lastBeat = performance.now();
    const flush = () => {
      const now = performance.now();
      const secs = Math.round((now - lastBeat) / 1000);
      lastBeat = now;
      if (secs > 0 && secs <= 600) void api.event('time', secs).catch(() => {});
    };
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') flush();
    }, 30000);
    const onVis = () => {
      if (document.visibilityState === 'hidden') flush();
      else lastBeat = performance.now();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flush);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', flush);
    };
  }, []);

  // go(screen, extra) — переход на экран, закрывает меню
  const go = useCallback((screen: Screen, extra?: Partial<AppState>) => {
    dispatch({ type: 'PATCH', patch: { screen, menuOpen: false, ...(extra || {}) } });
  }, []);

  // Переход на «Симпатии» с обновлением данных. view — режим экрана (список/разбор).
  const goLikes = useCallback((view: 'list' | 'queue' = 'list') => {
    dispatch({ type: 'PATCH', patch: { screen: 'likes', openId: null, menuOpen: false, likesView: view } });
    void loadLikes();
  }, [loadLikes]);

  const setLikesView = useCallback((view: 'list' | 'queue') => {
    dispatch({ type: 'PATCH', patch: { likesView: view } });
  }, []);

  // Всплывашка «новые симпатии» (SR-33): показываем при заходе только те входящие лайки,
  // которые пользователь ещё НЕ видел. Источник истины — серверный признак `seen`
  // (`GET /me/likes`), устойчивый к очистке localStorage / смене устройства. Локальный
  // `seenLikeIds` — лишь быстрый кэш на случай повторного вызова до ответа сервера.
  // Показанные лайки сразу помечаем просмотренными на сервере (`POST /me/likes/seen`),
  // чтобы всплывашка по ним больше не появлялась.
  const maybeShowLikesPopup = useCallback((likesPeople: Person[]) => {
    const s = stateRef.current;
    const seenLocal = new Set(s.seenLikeIds);
    // Уже отвеченные (лайкнул/скипнул в этой памяти) тоже не показываем.
    const answered = new Set([...s.liked, ...s.skipped]);
    // `seen !== true` — новый (undefined трактуем как непросмотренный для обратной совместимости).
    const fresh = likesPeople.filter(
      (p) => p.seen !== true && !seenLocal.has(p.id) && !answered.has(p.id),
    );
    if (fresh.length === 0) return;
    const freshIds = fresh.map((p) => p.id);
    // Локальный кэш показанных id (ограничиваем, чтобы не рос бесконечно).
    const nextSeen = Array.from(new Set([...s.seenLikeIds, ...freshIds])).slice(-500);
    dispatch({ type: 'PATCH', patch: { likesPopup: fresh, seenLikeIds: nextSeen } });
    // Персистентная отметка на сервере — best-effort, не блокирует UI.
    void api.likesSeen(freshIds).catch(() => {});
  }, []);

  const dismissLikesPopup = useCallback(() => {
    dispatch({ type: 'PATCH', patch: { likesPopup: null } });
  }, []);

  // Тап «Перейти в симпатии» во всплывашке → закрыть и открыть разбор по одному.
  const openLikesFromPopup = useCallback(() => {
    dispatch({ type: 'PATCH', patch: { likesPopup: null, screen: 'likes', openId: null, menuOpen: false, likesView: 'queue' } });
    void loadLikes();
  }, [loadLikes]);

  const setMe = useCallback((key: keyof Me, value: Me[keyof Me]) => {
    dispatch({ type: 'SET_ME', key, value });
  }, []);
  const mergeMe = useCallback((p: Partial<Me>) => dispatch({ type: 'MERGE_ME', patch: p }), []);

  const toggle = useCallback((field: MeField, value: number | string, max?: number) => {
    dispatch({ type: 'TOGGLE_ME', field, value, max });
  }, []);
  const toggleFilter = useCallback((field: FilterField, value: string) => {
    dispatch({ type: 'TOGGLE_FILTER', field, value });
  }, []);
  const setMode = useCallback((mode: Mode) => dispatch({ type: 'PATCH', patch: { mode } }), []);

  const setLink = useCallback(
    (index: number, value: string) => dispatch({ type: 'SET_LINK', index, value }),
    [],
  );
  const addLink = useCallback(() => dispatch({ type: 'ADD_LINK' }), []);

  // Достижения (SPEC-ACH-01): черновик списка в me.achievements; сохраняется вместе
  // с профилем (отдельный PUT в submitProfile).
  const setAchievements = useCallback(
    (items: NonNullable<Me['achievements']>) => dispatch({ type: 'MERGE_ME', patch: { achievements: items } }),
    [],
  );

  // --- Отправка профиля (завершение онбординга / сохранение) ---
  const submitProfile = useCallback(
    async (opts: { toCatalog: boolean; okText: string }) => {
      const me = stateRef.current.me;
      const onboarded = stateRef.current.onboarded;
      dispatch({ type: 'PATCH', patch: { busy: true } });
      try {
        const body = await buildProfileBody(me);
        const card = onboarded ? await api.updateProfile(body) : await api.createProfile(body);
        // Достижения — отдельным PUT (при онбординге их ещё не редактируют).
        let savedAch = card.achievements ?? [];
        if (onboarded) {
          try {
            savedAch = await api.saveAchievements(
              (me.achievements ?? []).map((a) => ({ icon: a.icon, title: a.title, description: a.description || undefined })),
            );
          } catch (e) {
            flash(apiErrMessage(e, 'Профиль сохранён, но достижения — нет. Проверь их.'));
          }
        }
        // Новичку не показываем историю обновлений — помечаем всё просмотренным.
        if (!onboarded) markReleasesSeen();
        dispatch({
          type: 'PATCH',
          patch: {
            me: { ...apiCardToMe(card), achievements: savedAch },
            myId: card.id,
            onboarded: true,
            busy: false,
            ...(onboarded ? {} : { unseenReleases: [] }),
            ...(opts.toCatalog ? { screen: 'catalog', step: 0 } : { screen: 'profile' }),
          },
        });
        flash(opts.okText);
        if (opts.toCatalog) await loadCatalog();
        return true;
      } catch (e) {
        dispatch({ type: 'PATCH', patch: { busy: false } });
        flash(apiErrMessage(e, 'Не удалось сохранить профиль. Проверь поля.'));
        return false;
      }
    },
    [flash, loadCatalog],
  );

  // --- Онбординг ---
  const nextStep = useCallback(() => {
    const s = stateRef.current;
    const step = s.step;
    if (s.busy) return;
    if (step >= 10) {
      void submitProfile({
        toCatalog: true,
        okText: s.onboarded ? 'Профиль обновлён.' : 'Профиль создан. Все люди открыты сразу.',
      });
      return;
    }
    const next = step + 1;
    // Воронка онбординга: отмечаем достигнутый шаг (только новичок, не точечная правка).
    if (!s.onboarded && !s.onbEdit) void api.event('onb_step_' + next);
    dispatch({ type: 'PATCH', patch: { step: next, dictQuery: '' } });
  }, [submitProfile]);

  const backStep = useCallback(() => {
    const s = stateRef.current;
    if (s.screen === 'onboarding') {
      // Точечная правка одного поля — «Назад» возвращает в «Редактировать», а не листает анкету.
      if (s.onbEdit) {
        dispatch({ type: 'PATCH', patch: { screen: 'edit', onbEdit: false, step: 0, dictQuery: '' } });
        return;
      }
      if (s.step > 0) dispatch({ type: 'PATCH', patch: { step: s.step - 1, dictQuery: '' } });
      return;
    }
    if (s.openId) {
      dispatch({ type: 'PATCH', patch: { openId: null, openCard: null, menuOpen: false } });
      return;
    }
    if (s.screen === 'edit') {
      go('profile');
      return;
    }
    go('catalog');
  }, [go]);

  // --- Реакции ---
  // Лайк цели: оптимистично прячем из ленты, затем шлём на сервер; взаимный → оверлей мэтча.
  const reactLike = useCallback(
    async (id: number) => {
      // Уже лайкнут в этой сессии — не шлём повторно (сервер идемпотентен, но UX не должен дёргать).
      if (stateRef.current.liked.indexOf(id) >= 0) return;
      dispatch({ type: 'PUSH_LIKED', id });
      try {
        const r = await api.react(id, 'LIKE');
        if (r.match && r.matchedUser) {
          dispatch({ type: 'PUSH_MATCHED', id });
          dispatch({ type: 'PATCH', patch: { match: apiCardToPerson(r.matchedUser) } });
        } else {
          flash('Лайк улетел. Если ответит взаимно — покажем.');
        }
      } catch (e) {
        flash(apiErrMessage(e, 'Не удалось поставить лайк.'));
      }
    },
    [flash],
  );

  const reactSkip = useCallback(
    async (id: number) => {
      dispatch({ type: 'PUSH_SKIPPED', id });
      try {
        await api.react(id, 'SKIP');
      } catch {
        /* пропуск — не критично, тихо игнорируем сеть */
      }
    },
    [],
  );

  const like = useCallback((id: number) => void reactLike(id), [reactLike]);
  const skip = useCallback((id: number) => void reactSkip(id), [reactSkip]);

  // Лайк в ответ с экрана «Симпатии»: лайкаем и обновляем списки (взаимный → оверлей).
  const likeBack = useCallback(
    async (id: number) => {
      await reactLike(id);
      void loadLikes();
    },
    [reactLike, loadLikes],
  );

  // Пропуск с экрана «Симпатии»: скипаем и обновляем список, чтобы карточка исчезла.
  const skipBack = useCallback(
    async (id: number) => {
      await reactSkip(id);
      void loadLikes();
    },
    [reactSkip, loadLikes],
  );

  const write = useCallback(
    (tg: string, targetId?: number) => {
      if (!tg) {
        flash('У этого человека нет прямой ссылки в Telegram.');
        return;
      }
      void api.event('chat_click', undefined, { handle: tg, profileId: targetId }).catch(() => {});
      openTelegramLink(tg);
    },
    [flash],
  );

  // Открыть полную карточку. Список отдаёт полные карточки — берём из кэша, иначе тянем.
  const open = useCallback((id: number) => {
    const cached = stateRef.current.people.find((p) => p.id === id);
    dispatch({ type: 'PATCH', patch: { openId: id, openCard: cached ?? null, menuOpen: false } });
    if (!cached) {
      api
        .card(id)
        .then((c) => dispatch({ type: 'PATCH', patch: { openCard: apiCardToPerson(c) } }))
        .catch(() => dispatch({ type: 'PATCH', patch: { openId: null } }));
    }
  }, []);

  // --- Полная карточка (оверлей) ---
  const closeCard = useCallback(
    () => dispatch({ type: 'PATCH', patch: { openId: null, openCard: null, menuOpen: false } }),
    [],
  );
  const toggleMenu = useCallback(
    () => dispatch({ type: 'PATCH', patch: { menuOpen: !stateRef.current.menuOpen } }),
    [],
  );

  const report = useCallback(
    (reason?: string) => {
      const id = stateRef.current.openId;
      dispatch({ type: 'PATCH', patch: { menuOpen: false } });
      if (id == null) return;
      api.report(id, reason || 'Другое').catch(() => {});
      flash(reason ? `Жалоба отправлена: «${reason}». Разберёмся.` : 'Жалоба ушла модераторам.');
    },
    [flash],
  );

  const block = useCallback(() => {
    const id = stateRef.current.openId;
    if (id == null) return;
    dispatch({ type: 'PUSH_BLOCKED', id });
    dispatch({ type: 'PATCH', patch: { openId: null, openCard: null, menuOpen: false } });
    api.block(id).catch(() => {});
    flash('Заблокирован. Вы больше не увидите друг друга.');
  }, [flash]);

  const likeCard = useCallback(() => {
    const id = stateRef.current.openId;
    if (id == null) return;
    dispatch({ type: 'PATCH', patch: { openId: null, openCard: null } });
    void reactLike(id);
  }, [reactLike]);

  const skipCard = useCallback(() => {
    const id = stateRef.current.openId;
    if (id == null) return;
    dispatch({ type: 'PATCH', patch: { openId: null, openCard: null } });
    void reactSkip(id);
  }, [reactSkip]);

  // --- Мэтч (оверлей) ---
  const closeMatch = useCallback(() => dispatch({ type: 'PATCH', patch: { match: null } }), []);
  const writeMatch = useCallback(() => {
    const m = stateRef.current.match;
    dispatch({ type: 'PATCH', patch: { match: null } });
    if (m?.tg) {
      void api.event('chat_click', undefined, { handle: m.tg, profileId: m.id }).catch(() => {});
      openTelegramLink(m.tg);
    }
  }, []);

  // --- Фильтры (клиентские: применяются к загруженному каталогу) ---
  const openFilters = useCallback(() => dispatch({ type: 'PATCH', patch: { filtersOpen: true } }), []);
  const closeFilters = useCallback(() => dispatch({ type: 'PATCH', patch: { filtersOpen: false } }), []);
  const resetFilters = useCallback(() => dispatch({ type: 'RESET_FILTERS' }), []);
  // «Вернуть пропущенных»: чистим клиентские пропуски сессии И раскрываем серверные
  // (иначе они остаются скрыты по reactedByMe даже после очистки массива).
  const resetSkipped = useCallback(
    () => dispatch({ type: 'PATCH', patch: { skipped: [], revealSkipped: true } }),
    [],
  );

  // --- Профиль ---
  const toggleHidden = useCallback(async () => {
    const wasHidden = stateRef.current.hidden;
    dispatch({ type: 'PATCH', patch: { hidden: !wasHidden } });
    try {
      if (wasHidden) await api.unhideProfile();
      else await api.hideProfile();
      flash(wasHidden ? 'Ты снова на виду.' : 'Профиль скрыт. Данные сохранены.');
    } catch (e) {
      dispatch({ type: 'PATCH', patch: { hidden: wasHidden } });
      flash(apiErrMessage(e, 'Не удалось изменить видимость.'));
    }
  }, [flash]);

  const deleteProfile = useCallback(async () => {
    try {
      await api.deleteProfile();
    } catch (e) {
      flash(apiErrMessage(e, 'Не удалось удалить профиль.'));
      return;
    }
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(SESSION_KEY);
    } catch {
      /* игнорируем */
    }
    const tg = getTelegramUser();
    dispatch({
      type: 'PATCH',
      patch: {
        screen: 'onboarding',
        step: 0,
        onboarded: false,
        me: { ...ME_START, photoUrl: tg?.photoUrl },
        liked: [],
        skipped: [],
        blocked: [],
        matchedIds: [],
        hidden: false,
        people: [],
        openId: null,
        openCard: null,
      },
    });
    flash('Профиль удалён. Ты снова новичок.');
  }, [flash]);

  // Пригласить: копируем реферальную ссылку в буфер обмена (фолбэк — диалог «Поделиться»).
  const invite = useCallback(async () => {
    const id = stateRef.current.myId;
    if (!id) {
      flash('Ссылка появится после создания профиля.');
      return;
    }
    const link = referralLink(id);
    try {
      await navigator.clipboard.writeText(link);
      flash('Ссылка скопирована — делись с друзьями!');
    } catch {
      openTelegramShare(link, 'Заходи в gaz — тут студенты находят своих на кампусе.');
    }
  }, [flash]);

  // «Что нового»: закрыть попап (пометить релизы просмотренными) / открыть-закрыть список.
  const dismissWhatsNew = useCallback(() => {
    markReleasesSeen();
    dispatch({ type: 'PATCH', patch: { unseenReleases: [] } });
  }, []);
  const openChangelog = useCallback(() => dispatch({ type: 'PATCH', patch: { changelogOpen: true } }), []);
  const closeChangelog = useCallback(() => dispatch({ type: 'PATCH', patch: { changelogOpen: false } }), []);
  const openPolicy = useCallback(() => dispatch({ type: 'PATCH', patch: { policyOpen: true } }), []);
  const closePolicy = useCallback(() => dispatch({ type: 'PATCH', patch: { policyOpen: false } }), []);

  // Рейтинг по приглашённым (кубок).
  const openLeaderboard = useCallback(() => {
    dispatch({ type: 'PATCH', patch: { leaderboardOpen: true } });
    api.leaderboard()
      .then((d) => dispatch({ type: 'PATCH', patch: { leaderboard: d } }))
      .catch(() => flash('Не удалось загрузить рейтинг.'));
  }, [flash]);
  const closeLeaderboard = useCallback(() => dispatch({ type: 'PATCH', patch: { leaderboardOpen: false } }), []);

  // Заявка «не нашёл свой вуз» из онбординга.
  const submitUniRequest = useCallback(
    async (university: string, direction: string): Promise<boolean> => {
      const u = university.trim();
      if (u.length < 2) { flash('Впиши название вуза.'); return false; }
      try {
        await api.uniRequest(u, direction.trim() || undefined);
        flash('Спасибо! Добавим твой вуз в течение 24 часов — загляни попозже.');
        return true;
      } catch (e) {
        flash(apiErrMessage(e, 'Не удалось отправить заявку.'));
        return false;
      }
    },
    [flash],
  );

  // Витрина реальных профилей для велком-экрана онбординга.
  const loadShowcase = useCallback(() => {
    api.showcase()
      .then((items) => dispatch({ type: 'PATCH', patch: { onbShowcase: items } }))
      .catch(() => {});
  }, []);

  // Открыть самого бота в Telegram.
  const openBot = useCallback(() => openTelegramLink(REFERRAL_BOT), []);

  const goEdit = useCallback(() => go('edit'), [go]);
  const goProfileSaved = useCallback(() => {
    void submitProfile({ toCatalog: false, okText: 'Сохранено.' });
  }, [submitProfile]);

  return {
    state,
    flash,
    patch,
    go,
    setMe,
    mergeMe,
    toggle,
    toggleFilter,
    setMode,
    setLink,
    addLink,
    setAchievements,
    nextStep,
    backStep,
    like,
    skip,
    likeBack,
    skipBack,
    goLikes,
    setLikesView,
    dismissLikesPopup,
    openLikesFromPopup,
    loadLikes,
    loadMoreLikes,
    loadMoreMatches,
    loadMoreOpeners,
    searchByUsername,
    loadCatalog,
    loadMorePeople,
    loadActivities,
    loadMoreActivities,
    goActivities,
    setActCategory,
    toggleActMineOnly,
    openActFilters,
    closeActFilters,
    openMyPanel,
    closeMyPanel,
    openActivity,
    closeActivity,
    createActivity,
    joinActivity,
    leaveActivity,
    deleteActivity,
    reportActivity,
    setActTab,
    loadVoiceRooms,
    createVoiceRoom,
    remindVoice,
    openVoiceRoom,
    closeVoiceRoom,
    minimizeVoiceRoom,
    expandVoiceRoom,
    setVoiceTopic,
    openVoiceFilters,
    closeVoiceFilters,
    loadProjects,
    loadMoreProjects,
    openProject,
    closeProjectDetail,
    createProject,
    applyProject,
    withdrawProject,
    toggleProjectClosed,
    deleteProject,
    reportProject,
    openProjFilters,
    closeProjFilters,
    setProjFilters,
    resetProjFilters,
    write,
    open,
    closeCard,
    toggleMenu,
    report,
    block,
    likeCard,
    skipCard,
    closeMatch,
    writeMatch,
    openFilters,
    closeFilters,
    resetFilters,
    resetSkipped,
    toggleHidden,
    deleteProfile,
    invite,
    openBot,
    dismissWhatsNew,
    openChangelog,
    closeChangelog,
    openPolicy,
    closePolicy,
    openLeaderboard,
    closeLeaderboard,
    loadShowcase,
    submitUniRequest,
    goEdit,
    goProfileSaved,
  };
}

export type Store = ReturnType<typeof useAppStore>;
