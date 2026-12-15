import type { Me, Person } from '../data/mock';
import type { ActivityCard, ActivityCategory, ActivityDetail, LeaderboardResponse, ProjectCard, ProjectCategory, ProjectDetail, ProjectStage, ShowcaseItem } from '../api/types';

export interface ProjectFilters {
  category: ProjectCategory | null;
  stage: ProjectStage | null;
  role: string | null;
  mineUni: boolean;
}
import type { Release } from '../data/changelog';

// Экраны и режимы каталога — как в prototype-state.js
export type Screen = 'onboarding' | 'catalog' | 'activities' | 'likes' | 'profile' | 'edit';
export type Mode = 'feed' | 'list';

export type MeField = 'interests' | 'skills' | 'seek' | 'offer';
export type FilterField =
  | 'uni'
  | 'faculty'
  | 'program'
  | 'campus'
  | 'level'
  | 'interests'
  | 'skills'
  | 'seek'
  | 'offer';

export type Filters = Record<FilterField, string[]>;

// Полное состояние приложения (соответствует state в Component)
export interface AppState {
  screen: Screen;
  step: number;
  mode: Mode;
  liked: number[];
  skipped: number[];
  blocked: number[];
  me: Me;
  dictQuery: string;
  q: string;
  openId: number | null;
  menuOpen: boolean;
  filtersOpen: boolean;
  filters: Filters;
  // «Моё направление» — показывать только людей с моего вуза и направления
  filterMine: boolean;
  // «Вернуть пропущенных»: показывать в ленте ранее пропущенных (серверный skip),
  // не трогая лайкнутых. Сбрасывается при перезаходе; новые пропуски сессии всё равно прячутся.
  revealSkipped: boolean;
  match: Person | null;
  hidden: boolean;
  toast: string | null;

  // ── Данные с бэкенда ──
  // id моего профиля (для реферальной ссылки).
  myId: number | null;
  // Входящие симпатии (кто лайкнул меня) и взаимные — для экрана «Симпатии».
  likesPeople: Person[];
  matchesPeople: Person[];
  // Курсоры пагинации симпатий/мэтчей (id последней подгруженной записи; null = больше нет).
  likesCursor: number | null;
  matchesCursor: number | null;
  // SR-34: раздел «Открывали профиль» — кто переходил в мой ТГ через gaz. Курсор — строка "<ISO>~<id>".
  openersPeople: Person[];
  openersCursor: string | null;
  // Режим экрана «Симпатии»: 'queue' — разбор входящих по одному, 'list' — список с вкладками.
  likesView: 'list' | 'queue';
  // Всплывашка «новые симпатии» при заходе (null = скрыта). Хранит людей для превью.
  likesPopup: Person[] | null;
  // id входящих симпатий, которые уже показывали во всплывашке (чтобы не дёргать повторно).
  seenLikeIds: number[];
  // ── Активности ──
  // Вкладка раздела: события или проекты.
  actTab: 'events' | 'projects' | 'voice';
  activities: ActivityCard[];
  activityDetail: ActivityDetail | null;
  // Счётчики раздела (с сервера) для бейджа в таб-баре: сумма показывается над кнопкой «Активности».
  activitiesTotal: number;
  projectsTotal: number;
  // ── «Беседка» (голосовые комнаты, LiveKit, SPEC-VOICE-01 Ф1) ──
  // Список беседок (kind=VOICE): LIVE + запланированные.
  voiceRooms: ActivityCard[];
  // Открытая беседка (оверлей) = id активности, или null. Реальное состояние комнаты — в useLiveRoom.
  voiceRoomId: number | null;
  // Беседка свёрнута в мини-бар (звонок идёт, можно листать приложение).
  voiceMinimized: boolean;
  // Фильтр беседки: '' — все, 'live' — только эфир, иначе тег-тема. + открытие шита фильтров.
  voiceTopic: string;
  voiceFiltersOpen: boolean;
  actCategory: ActivityCategory | null;
  actMineOnly: boolean;
  // Шит фильтров событий (как в проектах).
  actFiltersOpen: boolean;
  // ── Проекты ──
  projects: ProjectCard[];
  projectDetail: ProjectDetail | null;
  projFilters: ProjectFilters;
  projFiltersOpen: boolean;
  // ── Курсоры пагинации (keyset). null = следующей страницы нет. ──
  peopleCursor: string | null;
  activitiesCursor: string | null;
  projectsCursor: string | null;
  // Идёт догрузка «Показать ещё» (блокируем повторные клики).
  loadingMore: boolean;
  // ── «Мои» (нижний шит-архив): мои события/проекты, включая прошедшие/закрытые ──
  myPanelOpen: boolean;
  myActivities: ActivityCard[];
  myProjects: ProjectCard[];
  // Загруженный каталог людей (лента/список строятся из него через selectors).
  people: Person[];
  // Общее число людей, подходящих под текущие фильтры (с сервера, не зависит от
  // подгруженной страницы) — для счётчика «Показать N».
  catalogTotal: number;
  // Полная карточка, открытая в оверлее (тянется по тапу из списка/ленты).
  openCard: Person | null;
  // id, с кем случился взаимный мэтч (для индикатора «заряда» и статистики).
  matchedIds: number[];
  // Профиль уже существует на сервере → повторная отправка идёт через PATCH.
  onboarded: boolean;
  // Правка одного поля из «Редактировать»: онбординг-шаг открыт точечно, кнопка — «Готово».
  onbEdit: boolean;
  // Непросмотренные релизы (попап «что нового») и открытый список changelog.
  unseenReleases: Release[];
  changelogOpen: boolean;
  // Модалка политики обработки данных (152-ФЗ: свободный доступ + основание обработки).
  policyOpen: boolean;
  // Рейтинг по приглашённым (кубок в шапке).
  leaderboardOpen: boolean;
  leaderboard: LeaderboardResponse | null;
  // Реальные профили для велком-экрана онбординга (витрина).
  onbShowcase: ShowcaseItem[];
  // Стартовая загрузка (сессия + справочники) и её ошибка (напр. вне Telegram).
  booting: boolean;
  bootError: string | null;
  // Идёт сетевой запрос (сабмит онбординга/сохранение) — блокируем кнопки.
  busy: boolean;
}

// Производная (вычисленная) карточка человека — аналог cardOf()
export interface Card extends Person {
  initial: string;
  meta: string;
  metaShort: string;
  levelLabel: string;
  seekHot: string[];
  seekCold: string[];
  offerHot: string[];
  offerCold: string[];
  hasMatch: boolean;
  matchLabel: string;
  matchShort: string;
  hasSeekHot: boolean;
  hasOfferHot: boolean;
  seekHotLine: string;
  offerHotLine: string;
  matchLine: string;
  hasTg: boolean;
  noTg: boolean;
  hasLinks: boolean;
  hotTags: string[];
  seekTopHot: string[];
  seekTopCold: string[];
  offerTopHot: string[];
  offerTopCold: string[];
  matchCount: number;
  uniLevel: string;
  topicsLine: string;
  nowLine: string;
  hasNow: boolean;
  matchPair: string;
  coldTags: string[];
  workLine: string;
  hasWork: boolean;
}
