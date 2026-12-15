// Моки раздела «Активности» (события + проекты) — витрина для локального просмотра без бэка.
// Включаются в USE_MOCK-режиме (см. store). Состояние join/apply мутабельно на уровне модуля,
// чтобы отклик по кнопке жил между ре-рендерами. Аватары — pravatar (демо).
import type {
  ActivityAuthor,
  ActivityCard,
  ActivityDetail,
  ActivityParticipantLite,
  ProjectCard,
  ProjectDetail,
} from '../api/types';

const av = (n: number) => `https://i.pravatar.cc/160?img=${n}`;

function author(id: number, name: string, uni: string, abbr: string, img: number): ActivityAuthor {
  return { id, name, username: null, photoUrl: av(img), university: { id, name: uni, abbreviation: abbr } };
}
function part(id: number, name: string, img: number): ActivityParticipantLite {
  return { id, name, username: null, photoUrl: av(img) };
}

// Смещение времени от «сейчас» в часах → ISO (для eventAt/deadline).
const inHours = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();

const A_HSE = author(9001, 'Полина', 'Высшая школа экономики', 'ВШЭ', 47);
const A_MIPT = author(9002, 'Никита', 'МФТИ', 'МФТИ', 12);
const A_ITMO = author(9003, 'Кай', 'ИТМО', 'ИТМО', 33);
const A_MSU = author(9004, 'Соня', 'МГУ', 'МГУ', 45);
const A_BMSTU = author(9005, 'Артём', 'МГТУ им. Баумана', 'Бауманка', 68);

// Все моки — обычные события (EVENT); voice-поля добиваются дефолтами ниже.
let ACTIVITIES: ActivityCard[] = ([
  {
    id: 5001, title: 'Разбираем System Design перед собесами', description: 'Сядем на пару часов, прогоним классику: дизайн ленты, шортенер, чат. Приноси свои вопросы с интервью.',
    category: 'STUDY', place: 'Библиотека ФКН, ауд. 505', eventAt: inHours(28), capacity: 6, coverUrl: null,
    participantsCount: 4, joined: false, isMine: false, author: A_HSE,
  },
  {
    id: 5002, title: 'Утренний забег вдоль Москвы-реки', description: '5–7 км в спокойном темпе, потом кофе. Уровень любой — ждём и тех, кто только начинает.',
    category: 'SPORT', place: 'Парк Горького, у главного входа', eventAt: inHours(15), capacity: null, coverUrl: null,
    participantsCount: 9, joined: false, isMine: false, author: A_MIPT,
  },
  {
    id: 5003, title: 'Квартирник: акустика и настолки', description: 'Гитара, чай, «Codenames» и «Каркассон». Приноси что-нибудь к столу.',
    category: 'PARTY', place: 'Общага МФТИ, корп. 9, комн. 312', eventAt: inHours(52), capacity: 12, coverUrl: null,
    participantsCount: 12, joined: false, isMine: false, author: A_MIPT,
  },
  {
    id: 5004, title: 'Турнир по Dota 2, 5×5', description: 'Собираем два состава, играем на выбывание. Дискорд скину участникам.',
    category: 'GAMES_CULTURE', place: 'Онлайн · Discord', eventAt: inHours(72), capacity: 10, coverUrl: null,
    participantsCount: 6, joined: false, isMine: false, author: A_ITMO,
  },
  {
    id: 5005, title: 'Готовимся к коллоквиуму по матану', description: 'Ряды, пределы, непрерывность. Прорешаем прошлогодние варианты вместе.',
    category: 'STUDY', place: 'Зона Г, 2 этаж', eventAt: inHours(20), capacity: 8, coverUrl: null,
    participantsCount: 3, joined: false, isMine: false, author: A_MSU,
  },
  {
    id: 5006, title: 'Барахолка студенческих гаджетов', description: 'Продаём и меняем: клавиатуры, микроконтроллеры, книги. Бесплатный вход.',
    category: 'OTHER', place: 'Атриум ГЗ', eventAt: inHours(96), capacity: null, coverUrl: null,
    participantsCount: 5, joined: false, isMine: true, author: A_BMSTU,
  },
] as Omit<ActivityCard, 'kind' | 'liveStatus' | 'speakerCapacity' | 'liveCount'>[]).map((a) => ({
  ...a,
  kind: 'EVENT' as const,
  liveStatus: null,
  speakerCapacity: null,
  liveCount: 0,
}));

const PARTICIPANTS: Record<number, ActivityParticipantLite[]> = {
  5001: [part(1, 'Полина', 47), part(2, 'Марк', 13), part(3, 'Лиза', 5), part(4, 'Влад', 60)],
  5002: [part(5, 'Никита', 12), part(6, 'Аня', 31), part(7, 'Тимур', 8)],
};

let PROJECTS: ProjectCard[] = [
  {
    id: 6001, title: 'Ищу команду на True Tech Hack', about: 'Идея — ассистент для разбора счётчиков ЖКХ по фото. Есть прототип распознавания, нужен фронт и дизайн.',
    category: 'HACK', stage: 'PROTOTYPE', roles: ['Frontend', 'Дизайнер'], links: ['https://truetechhack.ru'], deadline: inHours(120),
    closed: false, createdAt: inHours(-30), applicationsCount: 3, applied: false, isMine: false, author: A_ITMO,
  },
  {
    id: 6002, title: 'Agrotech: сервис прогноза урожайности', about: 'MVP на проде, первые платящие фермеры. Ищу ML-инженера докрутить модель по спутниковым снимкам.',
    category: 'STARTUP', stage: 'MVP', roles: ['ML-инженер', 'Backend'], links: [], deadline: null,
    closed: false, createdAt: inHours(-80), applicationsCount: 5, applied: false, isMine: false, author: A_HSE,
  },
  {
    id: 6003, title: 'Бот для трекинга привычек', about: 'Пет-проект на Flutter. Ядро готово, хочу довести до релиза в сторах — нужен второй мобильщик.',
    category: 'PET', stage: 'PROTOTYPE', roles: ['Flutter-разработчик'], links: ['https://github.com'], deadline: null,
    closed: false, createdAt: inHours(-12), applicationsCount: 1, applied: false, isMine: false, author: A_MIPT,
  },
  {
    id: 6004, title: 'NLP-исследование по русскому языку', about: 'Готовим статью про суммаризацию новостей. Нужен ещё один человек в ML и лингвист для разметки.',
    category: 'SCI', stage: 'IDEA', roles: ['ML', 'Лингвист'], links: [], deadline: inHours(240),
    closed: false, createdAt: inHours(-50), applicationsCount: 2, applied: false, isMine: false, author: A_MSU,
  },
  {
    id: 6005, title: 'Курс по алгоритмам для первокурсников', about: 'Запустили бесплатный курс, 200+ студентов. Ищу менторов вести семинары по разбору задач.',
    category: 'EDU', stage: 'LAUNCHED', roles: ['Ментор'], links: [], deadline: null,
    closed: false, createdAt: inHours(-100), applicationsCount: 8, applied: true, isMine: true, author: A_BMSTU,
  },
];

// ─── Доступ + мутации (для откликов по кнопке) ───
export function mockActivities(opts?: { category?: string | null; mine?: boolean }): ActivityCard[] {
  let items = ACTIVITIES;
  if (opts?.mine) items = items.filter((a) => a.isMine || a.joined);
  if (opts?.category) items = items.filter((a) => a.category === opts.category);
  return items.map((a) => ({ ...a }));
}
export function mockActivityDetail(id: number): ActivityDetail | undefined {
  const a = ACTIVITIES.find((x) => x.id === id);
  if (!a) return undefined;
  return { ...a, participants: PARTICIPANTS[id] ? [...PARTICIPANTS[id]] : [], voiceParticipants: [] };
}
export function mockToggleJoin(id: number, join: boolean): void {
  ACTIVITIES = ACTIVITIES.map((a) =>
    a.id === id ? { ...a, joined: join, participantsCount: Math.max(0, a.participantsCount + (join ? 1 : -1)) } : a,
  );
}

export function mockProjects(opts?: { category?: string | null; stage?: string | null; mine?: boolean }): ProjectCard[] {
  let items = PROJECTS;
  if (opts?.mine) items = items.filter((p) => p.isMine || p.applied);
  if (opts?.category) items = items.filter((p) => p.category === opts.category);
  if (opts?.stage) items = items.filter((p) => p.stage === opts.stage);
  return items.map((p) => ({ ...p }));
}
export function mockProjectDetail(id: number): ProjectDetail | undefined {
  const p = PROJECTS.find((x) => x.id === id);
  if (!p) return undefined;
  return { ...p, applications: [] };
}
export function mockToggleApply(id: number, apply: boolean): void {
  PROJECTS = PROJECTS.map((p) =>
    p.id === id ? { ...p, applied: apply, applicationsCount: Math.max(0, p.applicationsCount + (apply ? 1 : -1)) } : p,
  );
}
