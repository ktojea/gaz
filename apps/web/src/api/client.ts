// Тонкий HTTP-клиент под контракт SPEC-API-01.
// VITE_USE_MOCK оставлен для локальной разработки; в проде 'false' — работаем на реальном API.
import { getInitData } from '../telegram/telegram';

import type {
  AchievementView,
  ActivityCard,
  ActivityCreateBody,
  ActivityDetail,
  ActivityListResponse,
  ApiCard,
  ApiUniversity,
  Dir,
  LeaderboardResponse,
  LikesResponse,
  OpenersResponse,
  ByUsernameResponse,
  ListResponse,
  MatchesResponse,
  ProjectCard,
  ProjectCreateBody,
  ProjectDetail,
  ProjectListResponse,
  ReactionResponse,
  SessionResponse,
  ShowcaseItem,
  SwipeResponse,
  VoiceParticipant,
  VoiceTokenResponse,
} from './types';

export const USE_MOCK = (import.meta.env.VITE_USE_MOCK ?? 'true') !== 'false';
const API_URL = import.meta.env.VITE_API_URL ?? '';
const BASE = API_URL.replace(/\/$/, '') + '/api/v1';

type Query = Record<string, string | number | string[] | number[] | undefined>;

function buildQuery(q?: Query): string {
  if (!q) return '';
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) {
    if (v == null) continue;
    if (Array.isArray(v)) v.forEach((x) => params.append(k, String(x)));
    else params.set(k, String(v));
  }
  const s = params.toString();
  return s ? '?' + s : '';
}

async function request<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
  const headers: Record<string, string> = {
    // Транспорт идентичности Telegram Mini App
    Authorization: 'tma ' + getInitData(),
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(BASE + path + buildQuery(query), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => null)) as T;
  if (!res.ok) {
    throw Object.assign(new Error('API ' + res.status), { status: res.status, data });
  }
  return data;
}

// Типы тел/ответов держим широкими — детальная схема появится при интеграции.
export interface ProfileBody {
  name: string;
  universityId: number;
  directionId: number;
  campusId?: number | null;
  // course (год) больше не собирается — уровень образования пишем в educationLevel.
  educationLevel: string;
  gender?: string;
  age?: number | null;
  interestIds: number[];
  skillIds?: number[];
  lookingForIds: number[];
  canHelpIds?: number[];
  about: string;
  workingOn?: string;
  jobStatus?: string;
  company?: string;
  links?: string[];
}

export interface ListFilters extends Query {
  universityIds?: number[];
  directionIds?: number[];
  campusIds?: number[];
  educationLevels?: string[];
  course?: string;
  interestIds?: number[];
  skillIds?: number[];
  lookingForIds?: number[];
  canHelpIds?: number[];
  q?: string;
  limit?: number;
  cursor?: string;
}

export const api = {
  // Аутентификация и сессия
  session: () => request<SessionResponse>('GET', '/auth/session'),

  // Беседка (SPEC-VOICE-01). Ф0-спайк: токен для тестовой LiveKit-комнаты.
  voiceSpikeToken: (room?: string) =>
    request<{ url: string; token: string; room: string }>('POST', '/voice/spike-token', { room }),

  // Беседка Ф1: комната как раздел активности (activities/:id/voice/*).
  voiceToken: (activityId: number) =>
    request<VoiceTokenResponse>('POST', `/activities/${activityId}/voice/token`),
  voiceHand: (activityId: number, raised: boolean) =>
    request<{ ok: true }>('POST', `/activities/${activityId}/voice/hand`, { raised }),
  voiceGrant: (activityId: number, profileId: number, speaker: boolean) =>
    request<VoiceParticipant[]>('POST', `/activities/${activityId}/voice/grant`, { profileId, speaker }),
  voiceModerate: (activityId: number, profileId: number, action: 'mute' | 'remove') =>
    request<{ ok: true }>('POST', `/activities/${activityId}/voice/moderate`, { profileId, action }),
  voiceLeave: (activityId: number) =>
    request<void>('DELETE', `/activities/${activityId}/voice/session`),
  // Телеметрия реконнектов (SPEC-VOICE-01 §мониторинг): причина/качество для админ-панели.
  voiceTelemetry: (activityId: number, event: string, reason?: string, quality?: string) =>
    request<void>('POST', `/activities/${activityId}/voice/telemetry`, { event, reason, quality }),

  // Справочники
  universities: (q?: string) => request<ApiUniversity[]>('GET', '/directories/universities', undefined, { q }),
  directions: (universityId: number, q?: string) =>
    request<Dir[]>('GET', '/directories/directions', undefined, { universityId, q }),
  campuses: (universityId: number, q?: string) =>
    request<Dir[]>('GET', '/directories/campuses', undefined, { universityId, q }),
  interests: (q?: string) => request<Dir[]>('GET', '/directories/interests', undefined, { q }),
  skills: (q?: string) => request<Dir[]>('GET', '/directories/skills', undefined, { q }),
  lookingFor: () => request<Dir[]>('GET', '/directories/looking-for'),
  canHelp: () => request<Dir[]>('GET', '/directories/can-help'),

  // Профиль (CRUD своего)
  getProfile: () => request<ApiCard>('GET', '/me/profile'),
  createProfile: (body: ProfileBody) => request<ApiCard>('POST', '/me/profile', body),
  updateProfile: (body: Partial<ProfileBody>) => request<ApiCard>('PATCH', '/me/profile', body),
  // Достижения (SPEC-ACH-01): атомарная замена всего списка.
  saveAchievements: (items: { icon: string; title: string; description?: string }[]) =>
    request<AchievementView[]>('PUT', '/me/achievements', { items }),
  hideProfile: () => request<ApiCard>('POST', '/me/profile/hide'),
  unhideProfile: () => request<ApiCard>('POST', '/me/profile/unhide'),
  deleteProfile: () => request<void>('DELETE', '/me/profile'),

  // Каталог
  swipe: (limit = 30, cursor?: string) =>
    request<SwipeResponse>('GET', '/catalog/swipe', undefined, { limit, cursor }),
  list: (filters: ListFilters) => request<ListResponse>('GET', '/catalog/list', undefined, filters),
  card: (userId: number) => request<ApiCard>('GET', '/catalog/cards/' + userId),

  // Реакции. Бэк ждёт верхний регистр LIKE/SKIP.
  react: (targetUserId: number, type: 'LIKE' | 'SKIP') =>
    request<ReactionResponse>('PUT', '/reactions/' + targetUserId, { type }),
  leaderboard: () => request<LeaderboardResponse>('GET', '/me/leaderboard'),
  showcase: () => request<ShowcaseItem[]>('GET', '/catalog/showcase'),
  matches: (cursor?: number) => request<MatchesResponse>('GET', '/me/matches', undefined, { cursor }),
  likes: (cursor?: number) => request<LikesResponse>('GET', '/me/likes', undefined, { cursor }),
  // SR-34: кто переходил в мой Telegram через gaz (курсор — строка "<ISO>~<id>").
  openers: (cursor?: string) => request<OpenersResponse>('GET', '/me/tg-openers', undefined, { cursor }),
  // SR-36: поиск профиля по telegram-нику (404 → не найден).
  byUsername: (username: string) =>
    request<ByUsernameResponse>('GET', '/profiles/by-username/' + encodeURIComponent(username.replace(/^@/, ''))),
  // SR-33: пометить входящие симпатии просмотренными (без actorId — все непросмотренные).
  likesSeen: (actorId?: number[]) =>
    request<{ updated: number }>('POST', '/me/likes/seen', actorId ? { actorId } : {}),

  // Активности
  activities: (q?: Query) => request<ActivityListResponse>('GET', '/activities', undefined, q),
  myActivities: () => request<ActivityCard[]>('GET', '/activities/mine'),
  activity: (id: number) => request<ActivityDetail>('GET', '/activities/' + id),
  createActivity: (body: ActivityCreateBody) => request<ActivityDetail>('POST', '/activities', body),
  deleteActivity: (id: number) => request<void>('DELETE', '/activities/' + id),
  joinActivity: (id: number) => request<ActivityDetail>('PUT', '/activities/' + id + '/join'),
  leaveActivity: (id: number) => request<void>('DELETE', '/activities/' + id + '/join'),
  reportActivity: (id: number, reason: string) => request<unknown>('POST', '/activities/' + id + '/report', { reason }),

  // Проекты
  projects: (q?: Query) => request<ProjectListResponse>('GET', '/projects', undefined, q),
  myProjects: () => request<ProjectCard[]>('GET', '/projects/mine'),
  project: (id: number) => request<ProjectDetail>('GET', '/projects/' + id),
  createProject: (body: ProjectCreateBody) => request<ProjectDetail>('POST', '/projects', body),
  deleteProject: (id: number) => request<void>('DELETE', '/projects/' + id),
  applyProject: (id: number, message?: string) => request<ProjectDetail>('PUT', '/projects/' + id + '/apply', { message }),
  withdrawProject: (id: number) => request<void>('DELETE', '/projects/' + id + '/apply'),
  closeProject: (id: number, closed: boolean) => request<ProjectDetail>('POST', '/projects/' + id + '/close', { closed }),
  reportProject: (id: number, reason: string) => request<unknown>('POST', '/projects/' + id + '/report', { reason }),

  // Событие для воронки метрик (open / chat_click / time и т.п.). Тихое, best-effort.
  // target — адресат для chat_click (с кем открыт чат): хэндл всегда, profileId где известен.
  event: (type: string, value?: number, target?: { handle?: string; profileId?: number }) =>
    request<void>('POST', '/events', { type, value, targetHandle: target?.handle, targetProfileId: target?.profileId }),

  // Обращения о проблемах (алерт админу в Telegram; SLA ≤24ч)
  feedback: (message: string) => request<unknown>('POST', '/feedback', { message }),

  // Заявка «не нашёл свой вуз» из онбординга (гость).
  uniRequest: (university: string, direction?: string) =>
    request<{ ok: boolean }>('POST', '/uni-request', { university, direction: direction || undefined }),

  // Модерация
  report: (targetUserId: number, reason: string) =>
    request<unknown>('POST', '/reports', { targetUserId, reason }),
  block: (targetUserId: number) => request<unknown>('PUT', '/blocks/' + targetUserId),
  unblock: (targetUserId: number) => request<void>('DELETE', '/blocks/' + targetUserId),
};
