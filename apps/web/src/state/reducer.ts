import { ME_START, type Me } from '../data/mock';
import type { AppState, FilterField, Filters, MeField } from './types';

// Начальное состояние — как state в Component (prototype-state.js)
export const initialState: AppState = {
  screen: 'onboarding',
  step: 0,
  mode: 'feed',
  liked: [],
  skipped: [],
  blocked: [],
  me: ME_START,
  dictQuery: '',
  q: '',
  openId: null,
  menuOpen: false,
  filtersOpen: false,
  filters: { uni: [], faculty: [], program: [], campus: [], level: [], interests: [], skills: [], seek: [], offer: [] },
  filterMine: false,
  revealSkipped: false,
  match: null,
  hidden: false,
  toast: null,
  myId: null,
  likesPeople: [],
  matchesPeople: [],
  likesCursor: null,
  matchesCursor: null,
  openersPeople: [],
  openersCursor: null,
  likesView: 'list',
  likesPopup: null,
  seenLikeIds: [],
  actTab: 'events',
  activities: [],
  activityDetail: null,
  activitiesTotal: 0,
  projectsTotal: 0,
  voiceRooms: [],
  voiceRoomId: null,
  voiceMinimized: false,
  voiceTopic: '',
  voiceFiltersOpen: false,
  actCategory: null,
  actMineOnly: false,
  actFiltersOpen: false,
  projects: [],
  projectDetail: null,
  projFilters: { category: null, stage: null, role: null, mineUni: false },
  projFiltersOpen: false,
  peopleCursor: null,
  activitiesCursor: null,
  projectsCursor: null,
  loadingMore: false,
  myPanelOpen: false,
  myActivities: [],
  myProjects: [],
  people: [],
  catalogTotal: 0,
  openCard: null,
  matchedIds: [],
  onboarded: false,
  onbEdit: false,
  unseenReleases: [],
  changelogOpen: false,
  policyOpen: false,
  leaderboardOpen: false,
  leaderboard: null,
  onbShowcase: [],
  booting: true,
  bootError: null,
  busy: false,
};

const emptyFilters = (): Filters => ({
  uni: [],
  faculty: [],
  program: [],
  campus: [],
  level: [],
  interests: [],
  skills: [],
  seek: [],
  offer: [],
});

// Все действия портированы из обработчиков Component.
export type Action =
  | { type: 'PATCH'; patch: Partial<AppState> }
  | { type: 'SET_ME'; key: keyof Me; value: Me[keyof Me] }
  | { type: 'MERGE_ME'; patch: Partial<Me> }
  | { type: 'TOGGLE_ME'; field: MeField; value: number | string; max?: number }
  | { type: 'TOGGLE_FILTER'; field: FilterField; value: string }
  | { type: 'RESET_FILTERS' }
  | { type: 'SET_LINK'; index: number; value: string }
  | { type: 'ADD_LINK' }
  | { type: 'PUSH_LIKED'; id: number }
  | { type: 'PUSH_SKIPPED'; id: number }
  | { type: 'PUSH_BLOCKED'; id: number }
  | { type: 'PUSH_MATCHED'; id: number };

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'PATCH':
      return { ...state, ...action.patch };

    case 'SET_ME':
      return { ...state, me: { ...state.me, [action.key]: action.value } };

    case 'MERGE_ME':
      return { ...state, me: { ...state.me, ...action.patch } };

    // toggle(field, val, max) — тумблер тега с ограничением max
    case 'TOGGLE_ME': {
      const arr = ((state.me[action.field] as (number | string)[]) || []).slice();
      const i = arr.indexOf(action.value);
      if (i >= 0) arr.splice(i, 1);
      else if (!action.max || arr.length < action.max) arr.push(action.value);
      else return state;
      return { ...state, me: { ...state.me, [action.field]: arr } };
    }

    // toggleFilter(field, val)
    case 'TOGGLE_FILTER': {
      const arr = state.filters[action.field].slice();
      const i = arr.indexOf(action.value);
      if (i >= 0) arr.splice(i, 1);
      else arr.push(action.value);
      return { ...state, filters: { ...state.filters, [action.field]: arr } };
    }

    case 'RESET_FILTERS':
      return { ...state, filters: emptyFilters(), q: '', filterMine: false };

    case 'SET_LINK': {
      const a = (state.me.links || ['']).slice();
      a[action.index] = action.value;
      return { ...state, me: { ...state.me, links: a } };
    }

    case 'ADD_LINK':
      return { ...state, me: { ...state.me, links: (state.me.links || ['']).concat(['']) } };

    case 'PUSH_LIKED':
      return { ...state, liked: state.liked.concat([action.id]) };

    case 'PUSH_SKIPPED':
      return { ...state, skipped: state.skipped.concat([action.id]) };

    case 'PUSH_BLOCKED':
      return { ...state, blocked: state.blocked.concat([action.id]) };

    case 'PUSH_MATCHED':
      return state.matchedIds.indexOf(action.id) >= 0
        ? state
        : { ...state, matchedIds: state.matchedIds.concat([action.id]) };

    default:
      return state;
  }
}
