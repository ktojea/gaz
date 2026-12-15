// Типы ответов бэкенда (проекции из apps/api: profile/catalog/auth/reactions).
// Держим ровно те поля, что реально возвращает сервер (см. toCard/toCompact).

/** Достижение в публичной проекции карточки (SPEC-ACH-01). */
export interface AchievementView {
  icon: string;
  title: string;
  description: string | null;
  position: number;
}

export interface Dir {
  id: number;
  name: string;
}

export interface ApiUniversity {
  id: number;
  name: string;
  abbreviation: string | null;
}

/** Полная публичная карточка (session.me, swipe, /catalog/cards/:id, /me/profile). */
export interface ApiCard {
  id: number;
  name: string;
  username: string | null;
  photoUrl: string | null;
  university: ApiUniversity;
  direction: Dir;
  campus: Dir | null;
  course: string | null;
  educationLevel: string;
  gender: string | null;
  age: number | null;
  jobStatus: string | null;
  company: string | null;
  about: string;
  workingOn: string | null;
  links: string[];
  referralCount: number;
  // Только в проекциях каталога: моя реакция на карточку (запрет повторного лайка).
  likedByMe?: boolean;
  reactedByMe?: boolean;
  // Только в /me/likes (SR-33): видел ли я этот входящий лайк ранее (для всплывашки «новые симпатии»).
  seen?: boolean;
  interests: Dir[];
  skills: Dir[];
  lookingFor: Dir[];
  canHelp: Dir[];
  achievements?: AchievementView[];
}

export interface MatchItem {
  matchId: number;
  createdAt: string;
  user: ApiCard;
}

// Пагинированные ответы симпатий/мэтчей (keyset по id, nextCursor — число или null).
export interface LikesResponse {
  items: ApiCard[];
  nextCursor: number | null;
}
export interface MatchesResponse {
  items: MatchItem[];
  nextCursor: number | null;
}

// SR-34: карточка «открывшего мой Telegram» = публичная карточка + метаданные перехода.
export interface ApiOpenerCard extends ApiCard {
  openedAt: string; // ISO — последний переход в мой ТГ
  opensCount: number; // сколько раз открывал
}
// Keyset-курсор здесь — строка "<ISO>~<id>" (см. SPEC-CTC-01 §3.1).
export interface OpenersResponse {
  items: ApiOpenerCard[];
  nextCursor: string | null;
}
// SR-36: резолв @ника в карточку.
export interface ByUsernameResponse {
  card: ApiCard;
}

export interface ShowcaseItem {
  name: string;
  uni: string;
  photoUrl: string | null;
  line: string;
}

export interface LeaderboardEntry {
  rank: number;
  id: number;
  name: string;
  username: string | null;
  photoUrl: string | null;
  referralCount: number;
  isMe: boolean;
}
export interface LeaderboardResponse {
  top: LeaderboardEntry[];
  me: { rank: number | null; referralCount: number };
  totalRanked: number;
}

export interface SessionResponse {
  role: 'guest' | 'student';
  me: ApiCard | null;
  telegram: {
    id: number;
    username: string | null;
    firstName: string | null;
    photoUrl: string | null;
  };
}

export interface ReactionResponse {
  type: 'LIKE' | 'SKIP';
  match: boolean;
  matchedUser: ApiCard | null;
}

export interface ListResponse {
  items: ApiCard[];
  nextCursor: string | null;
  // Общее число подходящих под фильтры людей (для счётчика «Показать N»),
  // не зависит от текущей страницы пагинации.
  total: number;
}

// ─── Активности ───
export type ActivityCategory = 'SPORT' | 'STUDY' | 'PARTY' | 'GAMES_CULTURE' | 'OTHER';

export interface ActivityAuthor {
  id: number;
  name: string;
  username: string | null;
  photoUrl: string | null;
  university: ApiUniversity;
}

export interface ActivityParticipantLite {
  id: number;
  name: string;
  username: string | null;
  photoUrl: string | null;
}

// Тип активности и голосовые роли (SPEC-VOICE-01).
export type ActivityKind = 'EVENT' | 'VOICE';
export type VoiceLiveStatus = 'SCHEDULED' | 'LIVE' | 'ENDED';
export type VoiceRole = 'HOST' | 'SPEAKER' | 'LISTENER';

export interface VoiceParticipant {
  profileId: number;
  name: string;
  username: string | null;
  photoUrl: string | null;
  role: VoiceRole;
  handRaised: boolean;
}

export interface VoiceTokenResponse {
  url: string;
  token: string;
  room: string;
  role: VoiceRole;
  canPublish: boolean;
}

export interface ActivityCard {
  id: number;
  // kind по умолчанию 'EVENT' на старых записях/бэке; VOICE — беседка.
  kind: ActivityKind;
  title: string;
  description: string | null;
  category: ActivityCategory | null;
  place: string | null;
  eventAt: string;
  capacity: number | null;
  coverUrl: string | null;
  participantsCount: number;
  joined: boolean;
  isMine: boolean;
  author: ActivityAuthor;
  // Дельта VOICE: для событий null/0.
  liveStatus: VoiceLiveStatus | null;
  speakerCapacity: number | null;
  liveCount: number;
}

export interface ActivityDetail extends ActivityCard {
  participants: ActivityParticipantLite[];
  voiceParticipants: VoiceParticipant[];
}

export interface ActivityListResponse {
  items: ActivityCard[];
  nextCursor: string | null;
  total: number;
}

export interface ActivityCreateBody {
  kind?: ActivityKind;
  title: string;
  description?: string;
  // Для VOICE необязательны (беседка онлайн).
  category?: ActivityCategory;
  place?: string;
  eventAt: string;
  capacity?: number | null;
  speakerCapacity?: number | null;
}

// ─── Проекты ───
export type ProjectCategory = 'STARTUP' | 'EDU' | 'HACK' | 'PET' | 'SCI' | 'OTHER';
export type ProjectStage = 'IDEA' | 'PROTOTYPE' | 'MVP' | 'LAUNCHED';

export interface ProjectCard {
  id: number;
  title: string;
  about: string;
  category: ProjectCategory;
  stage: ProjectStage;
  roles: string[];
  links: string[];
  deadline: string | null;
  closed: boolean;
  createdAt: string;
  applicationsCount: number;
  applied: boolean;
  isMine: boolean;
  author: ActivityAuthor;
}

export interface ProjectApplicationItem {
  applicant: ActivityAuthor;
  message: string | null;
  createdAt: string;
}

export interface ProjectDetail extends ProjectCard {
  applications: ProjectApplicationItem[];
}

export interface ProjectListResponse {
  items: ProjectCard[];
  nextCursor: string | null;
  total: number;
}

export interface ProjectCreateBody {
  title: string;
  about: string;
  category: ProjectCategory;
  stage: ProjectStage;
  roles: string[];
  links?: string[];
  deadline?: string | null;
}

export interface SwipeResponse {
  items: ApiCard[];
  nextCursor: string | null;
}
