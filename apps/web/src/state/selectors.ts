import { OFFER, SEEK, type Me, type Person } from '../data/mock';
import type { AppState, Card } from './types';

// Глагольная форма статуса для «работа»-строки (напр. «Стажируется в Яндексе»).
// Компанию ставим в форме «в <Компания>» — для узнаваемости не склоняем название.
const WORK_VERB: Record<string, string> = {
  Работаю: 'Работает',
  Стажируюсь: 'Стажируется',
  Фриланс: 'Фрилансит',
  'Своё дело': 'Своё дело',
  Учусь: 'Учится',
  'В поиске': 'В поиске',
};

// Производная «работа / статус»-подпись из status + company.
// Пусто → ''. Есть компания → «<Глагол> в <Компания>»; иначе просто статус/компания.
export function workLineOf(status?: string, company?: string): string {
  const s = (status || '').trim();
  const c = (company || '').trim();
  if (!s && !c) return '';
  if (!c) return s;
  if (!s) return c;
  const verb = WORK_VERB[s];
  // Для «Своё дело» / «В поиске» / «Учусь» с компанией — соединяем через « · ».
  if (s === 'Своё дело' || s === 'В поиске' || s === 'Учусь') return s + ' · ' + c;
  return (verb || s) + ' в ' + c;
}

// cardOf(p) — дословный порт из prototype-state.js.
// showMatchBadges по умолчанию true (в реальной аппе бейджи всегда показываем).
export function cardOf(p: Person, me: Me, showMatchBadges = true): Card {
  const mo = me.offer || [];
  const ms = me.seek || [];
  const seekHot = p.seek.filter((i) => mo.indexOf(i) >= 0).map((i) => SEEK[i]);
  const seekCold = p.seek.filter((i) => mo.indexOf(i) < 0).map((i) => SEEK[i]);
  const offerHot = p.offer.filter((i) => ms.indexOf(i) >= 0).map((i) => OFFER[i]);
  const offerCold = p.offer.filter((i) => ms.indexOf(i) < 0).map((i) => OFFER[i]);
  const n = seekHot.length + offerHot.length;
  const word = n === 1 ? 'совпадение' : n < 5 ? 'совпадения' : 'совпадений';
  const badges = showMatchBadges !== false;

  return {
    ...p,
    initial: p.name.charAt(0),
    meta:
      p.uni +
      (p.faculty ? ' · ' + p.faculty : '') +
      ' · ' +
      p.program +
      (p.campus ? ' · ' + p.campus : ''),
    metaShort: p.uni + ' · ' + p.program,
    levelLabel: p.level || '',
    seekHot: badges ? seekHot : [],
    seekCold: badges ? seekCold : p.seek.map((i) => SEEK[i]),
    offerHot: badges ? offerHot : [],
    offerCold: badges ? offerCold : p.offer.map((i) => OFFER[i]),
    hasMatch: badges && n > 0,
    matchLabel: n + ' ' + word,
    matchShort: n + ' ×',
    hasSeekHot: seekHot.length > 0,
    hasOfferHot: offerHot.length > 0,
    seekHotLine: seekHot.join(', '),
    offerHotLine: offerHot.join(', '),
    matchLine: offerHot.length ? 'Он может: ' + offerHot.join(', ') + '.' : 'Вы ищете похожее.',
    hasTg: !!p.tg,
    noTg: !p.tg,
    hasLinks: p.links.length > 0,
    hotTags: badges && n > 0 ? [seekHot[0] || offerHot[0]] : [],
    seekTopHot: seekHot.slice(0, 1),
    seekTopCold: seekHot.length ? [] : p.seek.slice(0, 1).map((i) => SEEK[i]),
    offerTopHot: offerHot.slice(0, 1),
    offerTopCold: offerHot.length ? [] : p.offer.slice(0, 1).map((i) => OFFER[i]),
    matchCount: n,
    uniLevel: p.uni + (p.faculty ? ' · ' + p.faculty : '') + (p.level ? ' · ' + p.level : ''),
    topicsLine: p.interests.concat(p.skills).join(' · '),
    nowLine: p.working || '',
    hasNow: !!p.working,
    matchPair: offerHot.length
      ? 'он тебе — ' + offerHot[0]
      : seekHot.length
      ? 'ты ему — ' + seekHot[0]
      : '',
    coldTags: p.interests.slice(0, 2),
    workLine: workLineOf(p.status, p.company),
    hasWork: !!workLineOf(p.status, p.company),
  };
}

// visible() — загруженные с бэка люди, кроме заблокированных
export function visible(state: AppState): Person[] {
  return state.people.filter((p) => state.blocked.indexOf(p.id) < 0);
}

// Люди для показа в ленте/списке. Фильтры и поиск теперь применяет СЕРВЕР
// (loadCatalog шлёт их в query и перезагружает каталог при смене) — здесь остаётся
// только клиентское исключение заблокированных (blocked хранится локально).
export function filterPeople(state: AppState): Person[] {
  return visible(state);
}

// Число людей, подходящих под текущие фильтры (для «Показать N»).
// Берём серверный total (не длину подгруженной страницы) — иначе счёт «плывёт» при пагинации.
export function countFiltered(state: AppState): number {
  return state.catalogTotal;
}

// Число активных условий фильтра
export function filterCount(state: AppState): number {
  const base = (Object.keys(state.filters) as (keyof AppState['filters'])[]).reduce(
    (n, k) => n + state.filters[k].length,
    0,
  );
  return base + (state.filterMine ? 1 : 0);
}

// Карточка «моего профиля». Данные — только реальные из профиля пользователя.
// Никаких ME_DEMO-фолбэков: пустые опциональные поля (работа/сейчас/компания/ссылки)
// остаются пустыми и скрываются флагами hasNow/hasWork/hasLinks.
export function meCardOf(me: Me): Card {
  const base: Person = {
    id: 0,
    name: me.name,
    uni: me.uni,
    faculty: me.faculty,
    program: me.program,
    campus: me.campus,
    level: me.level,
    interests: me.interests || [],
    skills: me.skills || [],
    seek: me.seek || [],
    offer: me.offer || [],
    about: me.about,
    working: me.working,
    links: (me.links || []).map((l) => l.trim()).filter(Boolean),
    tg: '@me',
    status: me.status,
    company: me.company,
    photoUrl: me.photoUrl,
    referralCount: me.referralCount ?? 0,
    gender: me.gender,
    age: me.age,
    achievements: me.achievements ?? [],
  };
  const card = cardOf(base, me);
  // seek/offer у своей карточки показываем как читаемые строки-теги
  card.seek = (me.seek || []).map((i) => SEEK[i]) as unknown as number[];
  card.offer = (me.offer || []).map((i) => OFFER[i]) as unknown as number[];
  return card;
}
