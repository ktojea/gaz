// Экран онбординга (шаги 0..10). Цвета — на токенах темы (светлая/тёмная).
import { useEffect, useState, type CSSProperties } from 'react';
import {
  CAMPUS,
  COMPANIES,
  COMPANY_STATUSES,
  FACULTIES,
  INTERESTS,
  INTEREST_CATEGORIES,
  LEVELS,
  OFFER,
  POPULAR_INTERESTS,
  POPULAR_SKILLS,
  PROGRAMS,
  SEEK,
  SKILLS,
  SKILL_CATEGORIES,
  STATUSES,
  UNIS,
  suggestFor,
} from '../data/mock';
import type { Store } from '../state/store';
import { FocusInput, HoverButton } from '../components/Hoverable';
import { TagPicker } from '../components/TagPicker';
import { CompanyPicker } from '../components/CompanyPicker';
import { IconPlus, IconCheck, IconSwap, IconClose, IconChevron } from '../components/icons';

const kickerStyle: CSSProperties = {
  font: "600 9.5px/1 'Golos Text',sans-serif",
  letterSpacing: '.14em',
  textTransform: 'uppercase',
  color: 'var(--ink-45)',
};
const groupLabel: CSSProperties = {
  font: "600 9.5px/1 'Golos Text',sans-serif",
  letterSpacing: '.12em',
  textTransform: 'uppercase',
  color: 'var(--ink-45)',
  whiteSpace: 'nowrap',
};
const hintStyle: CSSProperties = {
  font: "500 11px 'Golos Text',sans-serif",
  color: 'var(--muted)',
  whiteSpace: 'nowrap',
};
const inputStyle: CSSProperties = {
  width: '100%',
  padding: '0 15px',
  border: '1px solid var(--line-16)',
  borderRadius: 14,
  background: 'var(--surface-2)',
  color: 'var(--ink)',
  outline: 'none',
  height: 46,
  font: "400 15px 'Golos Text',sans-serif",
};
const focusAccent: CSSProperties = { borderColor: 'var(--accent)' };
// Спокойный фокус без зелёной рамки — для полей ввода в боттом-щите.
const focusNeutral: CSSProperties = { borderColor: 'var(--ink-45)' };

const ONB = [
  { kicker: 'gaz · для своих на кампусе', title: 'Найди своих за один тап', sub: 'Все студенты — сразу, открыто. Никаких лимитов, гейтов и лишних анкет.', next: 'Погнали' },
  { kicker: 'Шаг 1 из 10', title: 'Где ты учишься?', sub: 'Список закрытый — если вуза нет, напиши админам.', next: 'Дальше' },
  { kicker: 'Шаг 2 из 10', title: 'Какой факультет?', sub: 'Список зависит от вуза.', next: 'Дальше' },
  { kicker: 'Шаг 3 из 10', title: 'Какое направление?', sub: 'Список зависит от выбранного факультета.', next: 'Дальше' },
  { kicker: 'Шаг 4 из 10', title: 'Какой кампус?', sub: 'По желанию — список зависит от вуза. Можно пропустить.', next: 'Дальше' },
  { kicker: 'Шаг 5 из 10', title: 'Уровень образования', sub: '', next: 'Дальше' },
  { kicker: 'Шаг 6 из 10', title: 'Как тебя звать?', sub: '', next: 'Дальше' },
  { kicker: 'Шаг 7 из 10', title: 'Чем увлекаешься?', sub: 'Интересы — обязательно, навыки — если хочешь.', next: 'Дальше' },
  { kicker: 'Шаг 8 из 10', title: 'Что ищу и чем могу помочь', sub: 'Это ядро gaz: по этой паре другие видят, где вы пересекаетесь.', next: 'Дальше' },
  { kicker: 'Шаг 9 из 10', title: 'Пара слов о себе', sub: 'Без резюме. Как рассказал бы в курилке.', next: 'Дальше' },
  { kicker: 'Готово', title: 'gaz — знакомиться!', sub: '', next: 'К людям' },
];

const BLOCKED = ['', 'Выбери вуз', 'Выбери факультет', 'Выбери направление', '', 'Выбери уровень', 'Впиши имя и укажи пол', 'Выбери хотя бы 1 интерес', 'Выбери, что ищешь', 'Заполни «о себе»', ''];

const WELCOME = [
  { n: '1', t: 'Все на виду сразу', d: 'Видно всех — свайпы не обязательны.' },
  { n: '2', t: 'Пара «ищу» и «могу»', d: 'Подсветим, где вы пересекаетесь.' },
  { n: '3', t: 'Один тап до чата', d: 'Кнопка ведёт прямо в личку Telegram.' },
];

type Row = { label: string; on: boolean; pick: () => void };
// Секция пикера в онбординге (шаги 6 и 7).
type PickerGroup = {
  title: string;
  hint: string;
  value: string[];
  options: string[];
  onToggle: (v: string) => void;
  popular?: string[];
  suggestions?: string[];
  categories?: Record<string, string[]>;
  max?: number;
};

// Велком-экран онбординга (дизайн 5a): тёмный hero с «живым каталогом» за спиной.
// Статичный фолбэк, если витрина реальных профилей ещё не загрузилась / пуста.
const HERO_FALLBACK = [
  { initial: 'Т', title: 'Тимур · МФТИ', line: 'ищет хакатон-тиму', url: null as string | null },
  { initial: 'А', title: 'Аня · ВШЭ', line: 'даёт дизайн', url: null as string | null },
  { initial: 'К', title: 'Кай · ИТМО', line: 'ищет сооснователя', url: null as string | null },
  { initial: 'Л', title: 'Лиза · ВШЭ', line: 'даёт тексты', url: null as string | null },
];

function WelcomeHero({ onStart, people, onPolicy }: { onStart: () => void; people: { name: string; uni: string; photoUrl: string | null; line: string }[]; onPolicy: () => void }) {
  const items = people && people.length
    ? people.map((p) => ({ initial: (p.name || '?').charAt(0), title: p.name + (p.uni ? ' · ' + p.uni : ''), line: p.line, url: p.photoUrl }))
    : HERO_FALLBACK;
  return (
    <div style={{ flex: 1, minHeight: 0, background: 'var(--bg)', color: 'var(--ink)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 'none', padding: '26px 22px 0' }}>
        <div style={{ font: "800 22px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.05em' }}>gaz</div>
        <div style={{ marginTop: 22, font: "800 40px/0.98 'Wix Madefor Display',sans-serif", letterSpacing: '-.055em', textWrap: 'pretty' }}>Свои находятся<br />за пару минут</div>
        <div style={{ marginTop: 14, font: "400 14.5px/1.5 'Golos Text',sans-serif", color: 'var(--muted)', textWrap: 'pretty' }}>Каждый здесь написал, что ищет и чем может помочь. Ты видишь, где сходится, и пишешь напрямую.</div>
      </div>
      <div style={{ flex: 1, marginTop: 22, padding: '0 22px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {items.map((c, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 14px', borderRadius: 17, background: 'var(--surface)', opacity: Math.max(0.45, 1 - i * 0.15) }}>
              <div style={{ width: 38, height: 38, flex: 'none', borderRadius: 13, overflow: 'hidden', background: 'repeating-linear-gradient(135deg,var(--line-16) 0 3px,var(--line-05) 3px 7px)', display: 'grid', placeItems: 'center', font: "700 14px 'Wix Madefor Display',sans-serif", color: 'var(--ink-45)' }}>
                {c.url ? <img src={c.url} alt="" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : c.initial}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ font: "600 14px/1.2 'Golos Text',sans-serif", whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.title}</div>
                <div style={{ marginTop: 3, font: "600 12px 'Golos Text',sans-serif", color: 'var(--accent-strong)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.line}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 120, background: 'linear-gradient(to bottom,transparent,var(--bg))' }} />
      </div>
      <div style={{ flex: 'none', padding: '0 22px 22px' }}>
        <button onClick={onStart} style={{ width: '100%', height: 56, border: 0, borderRadius: 18, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 16.5px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          Начать
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="var(--on-accent)" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flex: 'none' }}><path d="M9.5 5.5L16 12l-6.5 6.5" /></svg>
        </button>
        {/* Основание обработки ПД (152-ФЗ): implied consent — продолжение = согласие. */}
        <div style={{ marginTop: 12, textAlign: 'center', font: "400 11.5px/1.45 'Golos Text',sans-serif", color: 'var(--ink-45)' }}>
          Продолжая, ты соглашаешься с{' '}
          <span onClick={onPolicy} style={{ color: 'var(--ink-70)', textDecoration: 'underline', cursor: 'pointer' }}>обработкой данных</span>
        </div>
      </div>
    </div>
  );
}

// Высота, которую занимает экранная клавиатура (по visualViewport). Нужна, чтобы
// поднять боттом-щит над клавиатурой — поля ввода не перекрываются.
function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => {
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setInset(kb > 80 ? kb : 0); // мелкие изменения (адресная строка) игнорируем
    };
    vv.addEventListener('resize', onResize);
    vv.addEventListener('scroll', onResize);
    onResize();
    return () => {
      vv.removeEventListener('resize', onResize);
      vv.removeEventListener('scroll', onResize);
    };
  }, []);
  return inset;
}

// Боттом-щит «Не нашёл свой вуз»: ввод вуза + направления. Поднимается над клавиатурой.
function UniRequestSheet({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (uni: string, dir: string) => Promise<boolean>;
}) {
  const kb = useKeyboardInset();
  const [uni, setUni] = useState('');
  const [dir, setDir] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const canSend = uni.trim().length >= 2 && !busy;

  const submit = async () => {
    if (!canSend) return;
    setBusy(true);
    const ok = await onSubmit(uni, dir);
    setBusy(false);
    if (ok) setSent(true);
  };

  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, zIndex: 25, background: 'var(--overlay)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--surface-2)',
          borderRadius: '26px 26px 0 0',
          padding: '18px 18px calc(20px + env(safe-area-inset-bottom))',
          transform: `translateY(-${kb}px)`,
          transition: 'transform .18s ease',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          animation: 'sheet .22s cubic-bezier(.22,1,.36,1) both',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ font: "800 20px/1.05 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>
              {sent ? 'Заявка отправлена' : 'Не нашёл свой вуз?'}
            </div>
            <div style={{ marginTop: 5, font: "500 12.5px/1.4 'Golos Text',sans-serif", color: 'var(--muted)' }}>
              {sent ? 'Добавим в течение 24 часов' : 'Впиши название — добавим за 24 часа'}
            </div>
          </div>
          <HoverButton onClick={onClose} style={{ width: 34, height: 34, flex: 'none', border: '1px solid var(--line-12)', borderRadius: 11, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}>
            <IconClose size={16} />
          </HoverButton>
        </div>

        {sent ? (
          <>
            <div style={{ padding: 14, border: '1px solid var(--accent-border)', borderRadius: 16, background: 'var(--accent-badge)', font: "500 13.5px/1.45 'Golos Text',sans-serif", color: 'var(--ink)' }}>
              Спасибо! Добавим твой вуз в течение 24 часов — загляни попозже. Пока можешь выбрать любой близкий из списка.
            </div>
            <HoverButton onClick={onClose} style={{ height: 52, border: 0, borderRadius: 16, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 15px 'Golos Text',sans-serif" }} hover={{ background: 'var(--surface-strong-hover)' }}>
              Понятно
            </HoverButton>
          </>
        ) : (
          <>
            <FocusInput value={uni} onChange={setUni} placeholder="Название вуза" style={inputStyle} focusStyle={focusNeutral} />
            <FocusInput value={dir} onChange={setDir} placeholder="Направление (по желанию)" style={inputStyle} focusStyle={focusNeutral} />
            <HoverButton
              onClick={submit}
              style={{ height: 52, border: 0, borderRadius: 16, background: canSend ? 'var(--accent)' : 'var(--line-10)', color: canSend ? 'var(--on-accent)' : 'var(--ink-42)', font: "700 15px 'Golos Text',sans-serif", cursor: canSend ? 'pointer' : 'not-allowed', transition: 'background .15s ease' }}
              hover={canSend ? { background: 'var(--accent-strong)' } : {}}
            >
              {busy ? 'Отправляем…' : 'Отправить заявку'}
            </HoverButton>
          </>
        )}
      </div>
    </div>
  );
}

export function Onboarding({ store }: { store: Store }) {
  const { state, setMe, mergeMe, toggle, nextStep, backStep, patch, setLink, addLink, loadShowcase, submitUniRequest } = store;
  const me = state.me;
  const step = state.step;
  const cfg = ONB[step] || ONB[0];

  // «Не нашёл свой вуз» (шаг 1): триггер открывает боттом-щит, sent — стойкое подтверждение.
  const [uniReqOpen, setUniReqOpen] = useState(false);
  const [uniReqSent, setUniReqSent] = useState(false);

  // Витрина реальных профилей для велкома: догружаем, если показываем экран 0 и её ещё нет
  // (напр. повторный вход в онбординг у уже зарегистрированного — boot её не грузил).
  useEffect(() => {
    if (step === 0 && !state.onbEdit && state.onbShowcase.length === 0) loadShowcase();
  }, [step, state.onbEdit, state.onbShowcase.length, loadShowcase]);

  // Экран 0 — велком (дизайн 5a): живой каталог за спиной + «Начать».
  if (step === 0 && !state.onbEdit) return <WelcomeHero onStart={nextStep} people={state.onbShowcase} onPolicy={store.openPolicy} />;

  const need = [
    true,
    !!me.uni,
    !!me.faculty,
    !!me.program,
    true, // кампус — необязателен
    !!me.level,
    !!(me.name || '').trim() && !!me.gender,
    (me.interests || []).length >= 1,
    (me.seek || []).length >= 1,
    (me.about || '').trim().length > 0,
    true,
  ];
  const canNext = !!need[step];

  // Строки-опции: вуз(1) → факультет(2) → направление+кампус(3) → уровень(4)
  const dq = state.dictQuery.toLowerCase();
  const uniRows: Row[] = UNIS.filter((u) => u.toLowerCase().indexOf(dq) >= 0).map((u) => ({
    label: u,
    on: me.uni === u,
    pick: () => {
      mergeMe({ uni: u, faculty: '', program: '', campus: '' });
      patch({ dictQuery: '' });
    },
  }));
  const facRows: Row[] = (FACULTIES[me.uni] || [])
    .filter((fac) => fac.toLowerCase().indexOf(dq) >= 0)
    .map((fac) => ({
      label: fac,
      on: me.faculty === fac,
      pick: () => {
        mergeMe({ faculty: fac, program: '' });
        patch({ dictQuery: '' });
      },
    }));
  const progRows: Row[] = ((PROGRAMS[me.uni] || {})[me.faculty] || [])
    .filter((p) => p.toLowerCase().indexOf(dq) >= 0)
    .map((p) => ({ label: p, on: me.program === p, pick: () => setMe('program', p) }));
  const campRows: Row[] = (CAMPUS[me.uni] || []).map((c) => ({
    label: c,
    on: me.campus === c,
    pick: () => setMe('campus', me.campus === c ? '' : c),
  }));
  const levelRows: Row[] = LEVELS.map((l) => ({
    label: l.charAt(0).toUpperCase() + l.slice(1),
    on: me.level === l,
    pick: () => setMe('level', l),
  }));

  let rows: Row[] = [];
  if (step === 1) rows = uniRows;
  if (step === 2) rows = facRows;
  if (step === 3) rows = progRows;
  if (step === 4) rows = campRows;
  if (step === 5) rows = levelRows;
  const hasSearch = step === 1 || step === 2 || step === 3;
  const hasRows = step >= 1 && step <= 5;

  // Группы-пикеры для шагов 6 (интересы/навыки) и 7 (ищу/могу).
  // seek/offer в состоянии хранятся индексами — оборачиваем toggle в перевод label↔index.
  const idxValue = (field: 'seek' | 'offer', dict: string[]): string[] =>
    (me[field] || []).map((i) => dict[i]);
  const idxToggle = (field: 'seek' | 'offer', dict: string[], max?: number) => (v: string) => {
    const i = dict.indexOf(v);
    if (i >= 0) toggle(field, i, max);
  };

  let pickerGroups: PickerGroup[] = [];
  if (step === 7)
    pickerGroups = [
      {
        title: 'Интересы',
        hint: (me.interests || []).length + ' / 8',
        value: me.interests || [],
        options: INTERESTS,
        onToggle: (v) => toggle('interests', v, 8),
        popular: POPULAR_INTERESTS,
        suggestions: suggestFor('interests', me.faculty, me.program),
        categories: INTEREST_CATEGORIES,
        max: 8,
      },
      {
        title: 'Навыки',
        hint: (me.skills || []).length + ' / 10',
        value: me.skills || [],
        options: SKILLS,
        onToggle: (v) => toggle('skills', v, 10),
        popular: POPULAR_SKILLS,
        suggestions: suggestFor('skills', me.faculty, me.program),
        categories: SKILL_CATEGORIES,
        max: 10,
      },
    ];
  if (step === 8)
    pickerGroups = [
      {
        title: 'Что ищу',
        hint: 'обязательно',
        value: idxValue('seek', SEEK),
        options: SEEK,
        onToggle: idxToggle('seek', SEEK),
      },
      {
        title: 'Чем могу помочь',
        hint: 'опционально',
        value: idxValue('offer', OFFER),
        options: OFFER,
        onToggle: idxToggle('offer', OFFER),
      },
    ];

  const linkFields = (me.links || ['']).map((l, i) => ({
    value: l,
    ph: i === 0 ? 'github.com/ты' : 'ещё ссылка',
    set: (v: string) => setLink(i, v.slice(0, 300)),
  }));
  const canAddLink = (me.links || ['']).length < 3;

  const meSeekLine = (me.seek && me.seek.length ? me.seek : [1, 4, 6]).map((i) => SEEK[i]).join(', ');
  const meOfferLine = (me.offer && me.offer.length ? me.offer : [1, 5, 6]).map((i) => OFFER[i]).join(', ') || '—';

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, background: 'var(--bg)', color: 'var(--ink)' }}>
      {/* Полоски прогресса */}
      <div style={{ flex: 'none', display: 'flex', gap: 4, padding: '16px 22px 6px' }}>
        {ONB.map((_, i) => (
          <span
            key={i}
            style={{ flex: 1, height: 3, borderRadius: 2, background: i <= step ? 'var(--accent)' : 'var(--line-16)' }}
          />
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 22px 8px', minHeight: 0 }}>
        <div style={kickerStyle}>{cfg.kicker}</div>
        <div style={{ marginTop: 12, font: "800 38px/0.98 'Wix Madefor Display',sans-serif", letterSpacing: '-.05em', textWrap: 'pretty', ...(step === 8 ? { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 } : {}) }}>
          {step === 8 ? (
            <>
              <span>Что ищу</span>
              <IconSwap size={32} style={{ marginTop: 2 }} />
              <span>чем могу помочь</span>
            </>
          ) : (
            cfg.title
          )}
        </div>
        {cfg.sub && (
          <div style={{ marginTop: 12, font: "400 14px/1.45 'Golos Text',sans-serif", color: 'var(--muted)', textWrap: 'pretty' }}>
            {cfg.sub}
          </div>
        )}

        {/* Шаг 0 — welcome */}
        {step === 0 && (
          <div style={{ marginTop: 26, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {WELCOME.map((b) => (
              <div key={b.n} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: 14, background: 'var(--surface)', borderRadius: 16 }}>
                <div style={{ width: 26, height: 26, flex: 'none', borderRadius: 8, background: 'var(--accent)', color: 'var(--on-accent)', display: 'grid', placeItems: 'center', font: "700 12px 'Wix Madefor Display',sans-serif" }}>
                  {b.n}
                </div>
                <div>
                  <div style={{ font: "600 14px/1.25 'Golos Text',sans-serif" }}>{b.t}</div>
                  <div style={{ marginTop: 3, font: "400 12.5px/1.4 'Golos Text',sans-serif", color: 'var(--muted)' }}>{b.d}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Поиск по списку */}
        {hasSearch && (
          <div style={{ marginTop: 20 }}>
            <FocusInput
              value={state.dictQuery}
              onChange={(v) => patch({ dictQuery: v })}
              placeholder="Поиск по списку"
              style={inputStyle}
              focusStyle={focusAccent}
            />
          </div>
        )}

        {/* Строки-опции */}
        {hasRows && (
          <div style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {/* maxWidth: длинное название (факультет/направление) не вылазит за экран,
                а переносится на следующую строку внутри кнопки — целиком, без обрезки */}
            {rows.map((r, i) =>
              r.on ? (
                <HoverButton key={i} onClick={r.pick} style={{ minHeight: 50, padding: '13px 18px', border: 0, borderRadius: 16, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 15px/1.3 'Golos Text',sans-serif", flex: 'none', maxWidth: '100%', textAlign: 'left' }}>
                  {r.label}
                </HoverButton>
              ) : (
                <HoverButton key={i} onClick={r.pick} style={{ minHeight: 50, padding: '13px 18px', border: '1px solid var(--line-16)', borderRadius: 16, background: 'transparent', color: 'var(--ink)', font: "500 15px/1.3 'Golos Text',sans-serif", flex: 'none', maxWidth: '100%', textAlign: 'left' }} hover={{ borderColor: 'var(--ink)' }}>
                  {r.label}
                </HoverButton>
              ),
            )}
            {rows.length === 0 && (
              <div style={{ padding: '16px 2px', font: "400 13.5px/1.5 'Golos Text',sans-serif", color: 'var(--ink-45)' }}>
                Ничего не нашлось. Свой вариант вписать нельзя — списки закрытые, но админы их пополняют.
              </div>
            )}
          </div>
        )}

        {/* Шаг 1 — «Не нашёл свой вуз?»: заметный триггер → боттом-щит с заявкой */}
        {step === 1 && (
          <div style={{ marginTop: 18 }}>
            {uniReqSent ? (
              <div style={{ padding: 14, border: '1px solid var(--accent-border)', borderRadius: 16, background: 'var(--accent-badge)', font: "500 13.5px/1.45 'Golos Text',sans-serif", color: 'var(--ink)' }}>
                Заявка отправлена. Добавим твой вуз в течение 24 часов — загляни попозже. Пока можешь выбрать любой близкий из списка.
              </div>
            ) : (
              <HoverButton
                onClick={() => setUniReqOpen(true)}
                style={{
                  width: '100%',
                  padding: '13px 15px',
                  border: '1px solid var(--line-14)',
                  borderRadius: 16,
                  // Слой 1 — holo-блик цветом темы (--accent через color-mix), слой 2 — стеклянная база.
                  background:
                    'linear-gradient(110deg, transparent 16%, color-mix(in srgb, var(--accent) 12%, transparent) 32%, color-mix(in srgb, var(--accent) 30%, transparent) 46%, color-mix(in srgb, var(--accent) 12%, transparent) 60%, transparent 78%), var(--surface-2)',
                  backgroundSize: '260% 100%, 100% 100%',
                  backgroundRepeat: 'no-repeat',
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22)',
                  animation: 'holo 3.6s linear infinite',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  textAlign: 'left',
                }}
                hover={{ borderColor: 'var(--ink-45)' }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ font: "600 14px 'Golos Text',sans-serif", color: 'var(--ink)' }}>Не нашёл свой вуз?</div>
                  <div style={{ marginTop: 2, font: "500 12px/1.35 'Golos Text',sans-serif", color: 'var(--muted)' }}>Впиши его — добавим в течение 24 часов</div>
                </div>
                <IconChevron size={16} stroke="var(--ink-45)" style={{ flex: 'none' }} />
              </HoverButton>
            )}
          </div>
        )}

        {/* Шаг 6 — аватар + имя */}
        {step === 6 && (
          <>
            <div style={{ marginTop: 22, display: 'flex', gap: 14, alignItems: 'center', padding: 16, background: 'var(--surface)', borderRadius: 18 }}>
              <div style={{ width: 64, height: 64, flex: 'none', borderRadius: 20, overflow: 'hidden', background: 'repeating-linear-gradient(135deg,var(--line-16) 0 3px,var(--line-05) 3px 7px)', display: 'grid', placeItems: 'center', font: "700 22px 'Wix Madefor Display',sans-serif", color: 'var(--ink-45)' }}>
                {me.photoUrl ? (
                  <img src={me.photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  (me.name || 'Я').charAt(0)
                )}
              </div>
              <div style={{ font: "400 12px/1.45 'Golos Text',sans-serif", color: 'var(--muted)' }}>
                Аватар подтянулся из Telegram.
                <br />
                Загружать фото тут не нужно.
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <div style={{ ...groupLabel, marginBottom: 8 }}>Имя</div>
              <FocusInput
                value={me.name}
                onChange={(v) => setMe('name', v.slice(0, 120))}
                placeholder="Твоё имя"
                style={{ ...inputStyle, height: 52, font: "500 16px 'Golos Text',sans-serif" }}
                focusStyle={focusAccent}
              />
            </div>
            <div style={{ marginTop: 16 }}>
              <div style={{ ...groupLabel, marginBottom: 8 }}>Пол</div>
              <div style={{ display: 'flex', gap: 8 }}>
                {(['мужской', 'женский'] as const).map((g) => {
                  const on = me.gender === g;
                  return on ? (
                    <HoverButton key={g} onClick={() => setMe('gender', g)} style={{ flex: 1, minHeight: 50, border: 0, borderRadius: 16, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 15px 'Golos Text',sans-serif" }}>
                      {g.charAt(0).toUpperCase() + g.slice(1)}
                    </HoverButton>
                  ) : (
                    <HoverButton key={g} onClick={() => setMe('gender', g)} style={{ flex: 1, minHeight: 50, border: '1px solid var(--line-16)', borderRadius: 16, background: 'transparent', color: 'var(--ink)', font: "500 15px 'Golos Text',sans-serif" }} hover={{ borderColor: 'var(--ink)' }}>
                      {g.charAt(0).toUpperCase() + g.slice(1)}
                    </HoverButton>
                  );
                })}
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={groupLabel}>Возраст</div>
                <div style={hintStyle}>необязательно</div>
              </div>
              <FocusInput
                value={me.age != null ? String(me.age) : ''}
                onChange={(v) => { const n = v.replace(/\D/g, '').slice(0, 3); setMe('age', n ? Number(n) : undefined); }}
                placeholder="Сколько тебе лет"
                style={{ ...inputStyle }}
                focusStyle={focusAccent}
              />
            </div>
          </>
        )}

        {/* Шаги 6 и 7 — пикеры тегов */}
        {pickerGroups.length > 0 && (
          <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 26 }}>
            {pickerGroups.map((g) => (
              <div key={g.title}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
                  <div style={groupLabel}>{g.title}</div>
                  <div style={hintStyle}>{g.hint}</div>
                </div>
                <TagPicker
                  value={g.value}
                  onToggle={g.onToggle}
                  options={g.options}
                  popular={g.popular}
                  suggestions={g.suggestions}
                  categories={g.categories}
                  max={g.max}
                  placeholder="Поиск"
                />
              </div>
            ))}
          </div>
        )}

        {/* Шаг 9 — о себе / над чем работаю / ссылки */}
        {step === 9 && (
          <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={groupLabel}>О себе</div>
                <div style={hintStyle}>{(me.about || '').length} / 300</div>
              </div>
              <FocusInput
                multiline
                value={me.about}
                onChange={(v) => setMe('about', v.slice(0, 300))}
                placeholder="Пара строк по-человечески: чем горишь, что делаешь, зачем ты здесь"
                style={{ width: '100%', height: 112, padding: '13px 15px', border: '1px solid var(--line-16)', borderRadius: 14, background: 'var(--surface-2)', color: 'var(--ink)', font: "400 14.5px/1.45 'Golos Text',sans-serif", resize: 'none', outline: 'none' }}
                focusStyle={focusAccent}
              />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={groupLabel}>Над чем работаю</div>
                <div style={hintStyle}>опц. · {(me.working || '').length} / 120</div>
              </div>
              <FocusInput
                value={me.working}
                onChange={(v) => setMe('working', v.slice(0, 120))}
                placeholder="Например: пилю бота для расписания"
                style={{ ...inputStyle, height: 48, font: "400 14.5px 'Golos Text',sans-serif" }}
                focusStyle={focusAccent}
              />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={groupLabel}>Работа / статус</div>
                <div style={hintStyle}>опционально</div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {STATUSES.map((s) => {
                  const on = me.status === s;
                  return on ? (
                    <HoverButton key={s} onClick={() => setMe('status', '')} style={{ minHeight: 40, padding: '9px 14px', border: 0, borderRadius: 13, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 14px 'Golos Text',sans-serif", flex: 'none' }}>
                      {s}
                    </HoverButton>
                  ) : (
                    <HoverButton key={s} onClick={() => setMe('status', s)} style={{ minHeight: 40, padding: '9px 14px', border: '1px solid var(--line-16)', borderRadius: 13, background: 'transparent', color: 'var(--ink-90)', font: "500 14px 'Golos Text',sans-serif", flex: 'none' }} hover={{ borderColor: 'var(--ink)', color: 'var(--ink)' }}>
                      {s}
                    </HoverButton>
                  );
                })}
              </div>
              {(!me.status || COMPANY_STATUSES.indexOf(me.status) >= 0) && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ ...groupLabel, marginBottom: 8 }}>Компания</div>
                  <CompanyPicker
                    value={me.company || undefined}
                    onChange={(v) => setMe('company', (v || '').slice(0, 120))}
                    options={COMPANIES}
                    placeholder="Поиск компании — или впиши свою"
                  />
                </div>
              )}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={groupLabel}>Ссылки</div>
                <div style={hintStyle}>опц. · до 3</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {linkFields.map((l, i) => (
                  <FocusInput
                    key={i}
                    value={l.value}
                    onChange={l.set}
                    placeholder={l.ph}
                    style={{ ...inputStyle, height: 46, font: "400 14px 'Golos Text',sans-serif" }}
                    focusStyle={focusAccent}
                  />
                ))}
                {canAddLink && (
                  <HoverButton onClick={addLink} style={{ alignSelf: 'flex-start', minHeight: 40, padding: '10px 14px', border: '1px dashed var(--line-16)', borderRadius: 13, background: 'transparent', font: "500 13px 'Golos Text',sans-serif", color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 7 }}>
                    <IconPlus />
                    ещё ссылка
                  </HoverButton>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Шаг 10 — готово */}
        {step === 10 && (
          <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 18 }}>
            <div style={{ width: 96, height: 96, borderRadius: 32, background: 'var(--accent)', color: 'var(--on-accent)', display: 'grid', placeItems: 'center', animation: 'pop .45s ease-out both' }}>
              <IconCheck />
            </div>
            <div style={{ font: "400 14px/1.5 'Golos Text',sans-serif", color: 'var(--muted)', maxWidth: 280 }}>
              Все открыты сразу — никаких лимитов и очередей. Можно листать всех прямо сейчас.
            </div>
            <div style={{ width: '100%', padding: 16, background: 'var(--surface)', borderRadius: 18, textAlign: 'left' }}>
              <div style={{ ...groupLabel, marginBottom: 8 }}>Твоя пара</div>
              <div style={{ font: "500 13.5px/1.5 'Golos Text',sans-serif" }}>
                Ищу: <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{meSeekLine}</span>
              </div>
              <div style={{ font: "500 13.5px/1.5 'Golos Text',sans-serif" }}>
                Могу: <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{meOfferLine}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Кнопки Назад / Дальше (в режиме точечной правки — «Отмена» / «Готово») */}
      <div style={{ flex: 'none', padding: '14px 22px 20px', display: 'flex', gap: 10, alignItems: 'center', background: 'var(--bg)' }}>
        {(step > 0 || state.onbEdit) && (
          <HoverButton onClick={backStep} style={{ height: 54, padding: '0 20px', flex: 'none', border: '1px solid var(--line-16)', borderRadius: 17, background: 'transparent', font: "600 15px 'Golos Text',sans-serif", color: 'var(--ink)', whiteSpace: 'nowrap' }} hover={{ borderColor: 'var(--ink)' }}>
            {state.onbEdit ? 'Отмена' : 'Назад'}
          </HoverButton>
        )}
        {canNext ? (
          <HoverButton
            onClick={state.onbEdit ? () => patch({ screen: 'edit', onbEdit: false, step: 0, dictQuery: '' }) : nextStep}
            style={{ flex: 1, height: 54, border: 0, borderRadius: 17, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 16px 'Golos Text',sans-serif", letterSpacing: '-.01em', whiteSpace: 'nowrap' }}
            hover={{ background: 'var(--accent-strong)' }}
          >
            {state.onbEdit ? 'Готово' : cfg.next}
          </HoverButton>
        ) : (
          <button style={{ flex: 1, height: 54, border: 0, borderRadius: 17, background: 'var(--line-10)', color: 'var(--ink-42)', font: "700 16px 'Golos Text',sans-serif", cursor: 'not-allowed', whiteSpace: 'nowrap' }} disabled>
            {BLOCKED[step] || 'Заполни поле'}
          </button>
        )}
      </div>

      {/* Боттом-щит «Не нашёл свой вуз» — поверх всего экрана, над клавиатурой */}
      {uniReqOpen && (
        <UniRequestSheet
          onClose={() => setUniReqOpen(false)}
          onSubmit={async (uni, dir) => {
            const ok = await submitUniRequest(uni, dir);
            if (ok) setUniReqSent(true);
            return ok;
          }}
        />
      )}
    </div>
  );
}
