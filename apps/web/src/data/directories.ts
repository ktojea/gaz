// Слой сопряжения UI (строки/индексы) ↔ бэкенд (числовые id справочников).
//
// UI-словари (вузы, факультеты, направления, кампусы, интересы, навыки, SEEK/OFFER)
// остаются в mock.ts и служат витриной онбординга. Здесь мы:
//   1) грузим реальные справочники с бэка и строим карты имя→id;
//   2) переводим выбор пользователя (имена/индексы) в тело профиля (id);
//   3) адаптируем карточки API обратно в Person/Me, чтобы переиспользовать selectors.
//
// Факультет на бэке не хранится (направления плоские). Мы держим его как клиентскую
// подсказку: сужаем список направлений в онбординге по mock-таблице и восстанавливаем
// факультет из направления при показе своего профиля.
import { api, type ListFilters, type ProfileBody } from '../api/client';
import type { ApiCard, ApiUniversity, Dir } from '../api/types';
import { OFFER, PROGRAMS, SEEK, UNIS, type Me, type Person } from './mock';
import type { Filters } from '../state/types';

// Ярлык вуза в UI (mock) ↔ аббревиатура из сида, где они расходятся.
const UNI_LABEL_TO_ABBR: Record<string, string> = {
  'МГТУ им. Баумана': 'Бауманка',
  'НИТУ МИСИС': 'МИСИС',
};

interface Loaded {
  universities: ApiUniversity[];
  interests: Dir[];
  skills: Dir[];
  lookingFor: Dir[];
  canHelp: Dir[];
  directionsByUni: Map<number, Dir[]>;
  campusesByUni: Map<number, Dir[]>;
}

const loaded: Loaded = {
  universities: [],
  interests: [],
  skills: [],
  lookingFor: [],
  canHelp: [],
  directionsByUni: new Map(),
  campusesByUni: new Map(),
};

// Карты имя→id для тегов (наполняются в loadCoreDirectories).
const interestIdByName = new Map<string, number>();
const skillIdByName = new Map<string, number>();
const lookingForIdByName = new Map<string, number>();
const canHelpIdByName = new Map<string, number>();

// Вуз: ярлык UI → сущность API и обратно (id → ярлык UI).
const uniByLabel = new Map<string, ApiUniversity>();
const labelByUniId = new Map<number, string>();

function indexTags(list: Dir[], map: Map<string, number>) {
  map.clear();
  for (const d of list) map.set(d.name, d.id);
}

function indexUniversities() {
  uniByLabel.clear();
  labelByUniId.clear();
  for (const label of UNIS) {
    const abbr = UNI_LABEL_TO_ABBR[label] ?? label;
    const uni =
      loaded.universities.find((u) => u.abbreviation === abbr) ??
      loaded.universities.find((u) => (u.name || '').includes(label));
    if (uni) {
      uniByLabel.set(label, uni);
      labelByUniId.set(uni.id, label);
    }
  }
}

/** Загрузка вузов и справочников тегов — один раз при старте (до онбординга). */
export async function loadCoreDirectories(): Promise<void> {
  const [universities, interests, skills, lookingFor, canHelp] = await Promise.all([
    api.universities(),
    api.interests(),
    api.skills(),
    api.lookingFor(),
    api.canHelp(),
  ]);
  loaded.universities = universities;
  loaded.interests = interests;
  loaded.skills = skills;
  loaded.lookingFor = lookingFor;
  loaded.canHelp = canHelp;
  indexTags(interests, interestIdByName);
  indexTags(skills, skillIdByName);
  indexTags(lookingFor, lookingForIdByName);
  indexTags(canHelp, canHelpIdByName);
  indexUniversities();
}

/** Догрузка направлений и кампусов конкретного вуза (кэшируется). */
export async function ensureUniChildren(uniId: number): Promise<void> {
  if (!loaded.directionsByUni.has(uniId)) {
    loaded.directionsByUni.set(uniId, await api.directions(uniId));
  }
  if (!loaded.campusesByUni.has(uniId)) {
    loaded.campusesByUni.set(uniId, await api.campuses(uniId));
  }
}

/** Ярлык вуза в стиле UI для карточки другого пользователя. */
function labelOfUniversity(u: ApiUniversity): string {
  return labelByUniId.get(u.id) ?? u.abbreviation ?? u.name;
}

/** Факультет, к которому в mock-таблице относится направление (для показа своего профиля). */
function facultyOfProgram(uniLabel: string, program: string): string {
  const byFac = PROGRAMS[uniLabel] || {};
  for (const [faculty, programs] of Object.entries(byFac)) {
    if (programs.includes(program)) return faculty;
  }
  return '';
}

// Индексы наборов SEEK/OFFER по имени (обратный маппинг для карточек API).
const seekIndexByName = new Map(SEEK.map((name, i) => [name, i] as const));
const offerIndexByName = new Map(OFFER.map((name, i) => [name, i] as const));

function seekIndices(dirs: Dir[]): number[] {
  return dirs.map((d) => seekIndexByName.get(d.name)).filter((i): i is number => i !== undefined);
}
function offerIndices(dirs: Dir[]): number[] {
  return dirs.map((d) => offerIndexByName.get(d.name)).filter((i): i is number => i !== undefined);
}

/** Полная карточка API → Person (для selectors: cardOf/фильтры). */
export function apiCardToPerson(c: ApiCard): Person {
  const uni = labelOfUniversity(c.university);
  return {
    id: c.id,
    name: c.name,
    uni,
    faculty: facultyOfProgram(uni, c.direction.name),
    program: c.direction.name,
    campus: c.campus?.name ?? '',
    level: c.educationLevel,
    interests: c.interests.map((d) => d.name),
    skills: c.skills.map((d) => d.name),
    seek: seekIndices(c.lookingFor),
    offer: offerIndices(c.canHelp),
    about: c.about,
    working: c.workingOn ?? '',
    links: c.links ?? [],
    tg: c.username ? '@' + c.username : '',
    status: c.jobStatus ?? '',
    company: c.company ?? '',
    photoUrl: c.photoUrl ?? undefined,
    referralCount: c.referralCount ?? 0,
    gender: c.gender ?? '',
    age: c.age ?? undefined,
    likedByMe: !!c.likedByMe,
    reactedByMe: !!c.reactedByMe,
    seen: c.seen,
    achievements: c.achievements ?? [],
  };
}

/** Своя карточка API → Me (для экранов «Профиль»/«Редактировать»). */
export function apiCardToMe(c: ApiCard): Me {
  const uni = labelOfUniversity(c.university);
  return {
    name: c.name,
    uni,
    faculty: facultyOfProgram(uni, c.direction.name),
    program: c.direction.name,
    campus: c.campus?.name ?? '',
    level: c.educationLevel,
    interests: c.interests.map((d) => d.name),
    skills: c.skills.map((d) => d.name),
    seek: seekIndices(c.lookingFor),
    offer: offerIndices(c.canHelp),
    about: c.about,
    working: c.workingOn ?? '',
    links: c.links && c.links.length ? c.links : [''],
    status: c.jobStatus ?? '',
    company: c.company ?? '',
    photoUrl: c.photoUrl ?? undefined,
    referralCount: c.referralCount ?? 0,
    gender: c.gender ?? '',
    age: c.age ?? undefined,
    achievements: c.achievements ?? [],
  };
}

/**
 * Переводит клиентские фильтры (имена/индексы из mock-витрины) в query каталога с id
 * справочников — для СЕРВЕРНОЙ фильтрации (SR-13/19). Направления/кампусы нужных вузов
 * догружаются ленико (ensureUniChildren). Пустые фасеты не добавляют параметров.
 *   - filterMine: только мой вуз + направление (перекрывает выбор вуза/направления);
 *   - q: поиск по имени/«о себе» (на сервере);
 *   - level → educationLevels (значения enum как есть).
 */
export async function buildCatalogQuery(
  filters: Filters,
  q: string,
  filterMine: boolean,
  me: Me,
): Promise<ListFilters> {
  const idsFromNames = (names: string[], map: Map<string, number>) =>
    names.map((n) => map.get(n)).filter((id): id is number => id !== undefined);

  let uniIds = (filters.uni ?? [])
    .map((label) => uniByLabel.get(label)?.id)
    .filter((id): id is number => id !== undefined);

  // Направления/кампусы — только если соответствующий фасет выбран (иначе не грузим).
  let dirIds: number[] = [];
  let campIds: number[] = [];
  const needDir = (filters.program ?? []).length > 0;
  const needCamp = (filters.campus ?? []).length > 0;
  if (needDir || needCamp) {
    const scopeUniIds = uniIds.length ? uniIds : loaded.universities.map((u) => u.id);
    await Promise.all(scopeUniIds.map((id) => ensureUniChildren(id)));
    const dirMap = new Map<string, number>();
    const campMap = new Map<string, number>();
    for (const id of scopeUniIds) {
      for (const d of loaded.directionsByUni.get(id) ?? []) if (!dirMap.has(d.name)) dirMap.set(d.name, d.id);
      for (const c of loaded.campusesByUni.get(id) ?? []) if (!campMap.has(c.name)) campMap.set(c.name, c.id);
    }
    dirIds = idsFromNames(filters.program ?? [], dirMap);
    campIds = idsFromNames(filters.campus ?? [], campMap);
  }

  // «Только моё направление» — перекрывает выбор вуза/направления моими значениями.
  if (filterMine) {
    const myUni = me.uni ? uniByLabel.get(me.uni) : undefined;
    if (myUni) {
      uniIds = [myUni.id];
      await ensureUniChildren(myUni.id);
      const myDir = (loaded.directionsByUni.get(myUni.id) ?? []).find((d) => d.name === me.program);
      dirIds = myDir ? [myDir.id] : dirIds;
    }
  }

  const levels = filters.level ?? [];
  const interestIds = idsFromNames(filters.interests ?? [], interestIdByName);
  const skillIds = idsFromNames(filters.skills ?? [], skillIdByName);
  const lookingForIds = idsFromNames(filters.seek ?? [], lookingForIdByName);
  const canHelpIds = idsFromNames(filters.offer ?? [], canHelpIdByName);
  const query = q.trim();

  const nz = (a: number[]) => (a.length ? a : undefined);
  return {
    universityIds: nz(uniIds),
    directionIds: nz(dirIds),
    campusIds: nz(campIds),
    educationLevels: levels.length ? levels : undefined,
    interestIds: nz(interestIds),
    skillIds: nz(skillIds),
    lookingForIds: nz(lookingForIds),
    canHelpIds: nz(canHelpIds),
    q: query || undefined,
  };
}

// Юзернейм бота для реферальных deep-link'ов.
export const REFERRAL_BOT = 'gaz_hse_bot';

/** Реферальная ссылка: открывает мини-апп с меткой ref<id> (start_param). */
export function referralLink(profileId: number): string {
  return `https://t.me/${REFERRAL_BOT}?startapp=ref${profileId}`;
}

/** Известные значения «работа/статус» — остальное на бэк не отправляем (enum). */
const JOB_STATUSES = new Set(['Учусь', 'В поиске', 'Стажируюсь', 'Работаю', 'Фриланс', 'Своё дело']);

/**
 * Собирает тело профиля из Me: переводит имена/индексы в id справочников.
 * Требует, чтобы направления/кампусы вуза были загружены (ensureUniChildren).
 * Кидает Error с человекочитаемым текстом, если что-то не сматчилось.
 */
export async function buildProfileBody(me: Me): Promise<ProfileBody> {
  const uni = uniByLabel.get(me.uni);
  if (!uni) throw new Error('Не удалось определить вуз. Выбери его из списка заново.');
  await ensureUniChildren(uni.id);

  const directions = loaded.directionsByUni.get(uni.id) ?? [];
  const direction = directions.find((d) => d.name === me.program);
  if (!direction) throw new Error('Не удалось определить направление. Выбери его из списка заново.');

  const campuses = loaded.campusesByUni.get(uni.id) ?? [];
  const campus = me.campus ? campuses.find((c) => c.name === me.campus) : undefined;

  const idsFromNames = (names: string[], map: Map<string, number>) =>
    names.map((n) => map.get(n)).filter((id): id is number => id !== undefined);

  const interestIds = idsFromNames(me.interests || [], interestIdByName);
  const skillIds = idsFromNames(me.skills || [], skillIdByName);
  const lookingForIds = (me.seek || [])
    .map((i) => lookingForIdByName.get(SEEK[i]))
    .filter((id): id is number => id !== undefined);
  const canHelpIds = (me.offer || [])
    .map((i) => canHelpIdByName.get(OFFER[i]))
    .filter((id): id is number => id !== undefined);

  // Если выбор есть, но ни один тег не сопоставился со справочником — говорим об этом
  // сразу понятным текстом, а не отдаём серверу пустой список (иначе «Минимум 1 …» в конце).
  if ((me.interests || []).length > 0 && interestIds.length === 0)
    throw new Error('Не удалось сохранить интересы. Открой шаг «Интересы» и выбери их заново.');
  if ((me.seek || []).length > 0 && lookingForIds.length === 0)
    throw new Error('Не удалось сохранить «что ищу». Открой шаг и выбери заново.');

  const status = (me.status || '').trim();
  const company = (me.company || '').trim();
  const workingOn = (me.working || '').trim();

  return {
    name: (me.name || '').trim(),
    universityId: uni.id,
    directionId: direction.id,
    campusId: campus ? campus.id : null,
    educationLevel: me.level,
    gender: me.gender === 'мужской' || me.gender === 'женский' ? me.gender : undefined,
    age: typeof me.age === 'number' && me.age >= 14 && me.age <= 100 ? me.age : undefined,
    interestIds,
    skillIds,
    lookingForIds,
    canHelpIds,
    about: (me.about || '').trim(),
    workingOn: workingOn || undefined,
    jobStatus: JOB_STATUSES.has(status) ? status : undefined,
    company: company || undefined,
    // Ссылки сохраняем как ввёл пользователь (без проверки формата). Кликабельность
    // обеспечивает LinksBlock — он подставляет https:// при рендере.
    links: (me.links || []).map((l) => (l || '').trim()).filter(Boolean),
  };
}
