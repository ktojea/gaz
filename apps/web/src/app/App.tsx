// Каркас мини-аппы: хедер, переключатель Лента/Список, экраны, оверлеи, таб-бар, тост.
// Телефонный фрейм, сайдбар «Экраны» и iOS-статусбар из дизайн-дока НЕ реализуются —
// приложение занимает весь вьюпорт Telegram (100vw / 100dvh).
import { useEffect } from 'react';
import { useAppStore } from '../state/store';
import { filterCount } from '../state/selectors';
import { Onboarding } from '../screens/Onboarding';
import { Feed } from '../screens/Feed';
import { List } from '../screens/List';
import { Likes } from '../screens/Likes';
import { Activities } from '../screens/Activities';
import { WhatsNew } from '../screens/WhatsNew';
import { BesedkaRoom } from '../screens/Besedka';
import { Policy } from '../screens/Policy';
import { RELEASES } from '../data/changelog';
import { IconHeart, IconUsers, IconCalendar, IconUser, IconTrophy } from '../components/icons';
import { FiltersSheet } from '../screens/FiltersSheet';
import { FullCard } from '../screens/FullCard';
import { MatchOverlay } from '../screens/MatchOverlay';
import { Leaderboard } from '../screens/Leaderboard';
import { LikesPopup } from '../screens/LikesPopup';
import { Profile } from '../screens/Profile';
import { Edit } from '../screens/Edit';
import { HoverButton } from '../components/Hoverable';
import { IconBack } from '../components/icons';

const ACCENT = 'var(--accent)';
const SEGMENTS = 7;

// «Заряд gaz» — энерго-индикатор в шапке. Заряжается от активности (лайки/мэтчи):
// пун на название (gaz = топливо). По тапу — короткая подсказка.
function ChargeMeter({ liked, matched, dark, onTap }: { liked: number; matched: number; dark: boolean; onTap: (pct: number) => void }) {
  const pct = Math.min(100, liked * 14 + matched * 25);
  const filled = Math.round((pct / 100) * SEGMENTS);
  const full = pct >= 100;
  const emptyBg = dark ? 'rgba(255,255,255,.16)' : 'var(--line-12)';
  return (
    <button
      onClick={() => onTap(pct)}
      aria-label={`Заряд gaz: ${pct}%`}
      style={{ display: 'flex', alignItems: 'center', gap: 7, border: 0, background: 'transparent', padding: '6px 4px', flex: 'none' }}
    >
      <svg viewBox="0 0 24 24" width="17" height="17" fill={ACCENT} stroke="none" style={{ display: 'block', flex: 'none', animation: full ? 'glow 1.4s ease-in-out infinite' : 'none' }}>
        <path d="M13 2L4.5 13.2h6.1L10 22l8.6-11.5h-6.2z" />
      </svg>
      <span style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
        {Array.from({ length: SEGMENTS }).map((_, i) => (
          <span
            key={i}
            style={{
              width: 4,
              height: 13,
              borderRadius: 1.5,
              background: i < filled ? ACCENT : emptyBg,
              transition: 'background .35s ease',
            }}
          />
        ))}
      </span>
    </button>
  );
}

// Экран-заглушка на время старта и при ошибке подключения (напр. открыто вне Telegram).
function BootScreen({ error }: { error: string | null }) {
  return (
    <div style={{ width: '100%', height: '100%', background: 'var(--bg)', color: 'var(--ink)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: '0 40px', textAlign: 'center' }}>
      <div style={{ font: "800 30px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.05em' }}>gaz</div>
      {error ? (
        <div style={{ font: "400 14px/1.5 'Golos Text',sans-serif", color: 'var(--muted)', maxWidth: 300 }}>{error}</div>
      ) : (
        <div style={{ font: "400 13px 'Golos Text',sans-serif", color: 'var(--muted)' }}>Загружаем…</div>
      )}
    </div>
  );
}

export function App() {
  const store = useAppStore();
  const { state } = store;
  const screen = state.screen;
  const mode = state.mode;

  // Скрыть клавиатуру: тап вне активного поля снимает фокус (иначе на мобильных её нечем убрать).
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const ae = document.activeElement as HTMLElement | null;
      if (!ae || (ae.tagName !== 'INPUT' && ae.tagName !== 'TEXTAREA')) return;
      const t = e.target as HTMLElement | null;
      // Тап по самому полю (или внутри него) фокус не снимает.
      if (t && (t === ae || t.closest('input,textarea') === ae)) return;
      ae.blur();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);

  if (state.booting || state.bootError) return <BootScreen error={state.bootError} />;

  const isOnb = screen === 'onboarding';
  const isCat = screen === 'catalog';
  const isFeed = isCat && mode === 'feed';
  const isList = isCat && mode === 'list';
  const isActivities = screen === 'activities' && !state.openId;
  const isLikes = screen === 'likes' && !state.openId;
  const isProf = screen === 'profile' && !state.openId;
  const isEdit = screen === 'edit';
  const showTabs = isCat || screen === 'activities' || screen === 'likes' || screen === 'profile' || screen === 'edit';
  const showBack = isOnb ? state.step > 0 : screen === 'edit' || !!state.openId;
  const fc = filterCount(state);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', background: 'var(--surface)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Внутриэкранный хедер (лого gaz + back + меню-иконки). На велком-экране онбординга (шаг 0) скрыт — там свой hero. */}
      {!(isOnb && state.step === 0) && (
      <div
        style={{
          height: 52,
          flex: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 18px 0 20px',
          borderBottom: '1px solid var(--line-07)',
          background: 'var(--surface)',
          color: 'var(--ink)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          {showBack && (
            <button onClick={store.backStep} style={{ width: 30, height: 30, flex: 'none', border: 0, background: 'var(--line-06)', borderRadius: 9, padding: 0, display: 'grid', placeItems: 'center' }}>
              <IconBack stroke={'var(--ink)'} />
            </button>
          )}
          <div style={{ font: "800 21px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.045em' }}>gaz</div>
        </div>
        {!isOnb && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {state.onboarded && (
              <button
                onClick={store.openLeaderboard}
                aria-label="Рейтинг по приглашённым"
                style={{ width: 34, height: 34, flex: 'none', border: 0, background: 'transparent', display: 'grid', placeItems: 'center', padding: 0 }}
              >
                <IconTrophy size={20} stroke="var(--ink)" />
              </button>
            )}
            {state.onboarded && (
              <button
                onClick={() => store.goLikes('list')}
                aria-label="Симпатии"
                style={{ position: 'relative', width: 34, height: 34, flex: 'none', border: 0, background: 'transparent', display: 'grid', placeItems: 'center', padding: 0 }}
              >
                <IconHeart size={20} stroke="var(--ink)" />
                {state.likesPeople.length > 0 && (
                  <span style={{ position: 'absolute', top: -1, right: -1, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 8, background: 'var(--accent)', color: 'var(--on-accent)', display: 'grid', placeItems: 'center', font: "700 10px 'Golos Text',sans-serif" }}>
                    {state.likesPeople.length}{state.likesCursor != null ? '+' : ''}
                  </span>
                )}
              </button>
            )}
            <ChargeMeter
              liked={state.liked.length}
              matched={state.matchedIds.length}
              dark={false}
              onTap={(pct) => store.flash(`Заряд gaz: ${pct}%. Копится от лайков и мэтчей — на полном твоя карточка ловит буст среди людей.`)}
            />
          </div>
        )}
      </div>
      )}

      {/* Область экранов + оверлеи */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {isOnb && <Onboarding store={store} />}

        {isCat && (
          <>
            {/* Переключатель Лента / Список + кнопка Фильтры */}
            <div style={{ flex: 'none', padding: '12px 20px 10px', display: 'flex', gap: 8, alignItems: 'center' }}>
              <div style={{ display: 'flex', padding: 3, background: 'var(--line-06)', borderRadius: 13, flex: 1 }}>
                {(['feed', 'list'] as const).map((m) => {
                  const on = mode === m;
                  const label = m === 'feed' ? 'Лента' : 'Список';
                  return on ? (
                    <button key={m} onClick={() => store.setMode(m)} style={{ flex: 1, height: 38, border: 0, borderRadius: 10, background: 'var(--surface)', color: 'var(--ink)', font: "600 13.5px 'Golos Text',sans-serif", boxShadow: '0 1px 3px var(--line-12)' }}>
                      {label}
                    </button>
                  ) : (
                    <button key={m} onClick={() => store.setMode(m)} style={{ flex: 1, height: 38, border: 0, borderRadius: 10, background: 'transparent', color: 'var(--muted)', font: "500 13.5px 'Golos Text',sans-serif" }}>
                      {label}
                    </button>
                  );
                })}
              </div>
              {isCat && (
                <HoverButton onClick={store.openFilters} style={{ height: 44, padding: '0 14px', flex: 'none', border: '1px solid var(--line-12)', borderRadius: 13, background: 'var(--surface)', font: "600 13.5px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', gap: 7 }} hover={{ borderColor: 'var(--ink)' }}>
                  Фильтры
                  {fc > 0 && (
                    <span style={{ minWidth: 20, height: 20, padding: '0 6px', borderRadius: 7, background: 'var(--accent)', color: 'var(--on-accent)', display: 'grid', placeItems: 'center', font: "700 11px 'Golos Text',sans-serif" }}>
                      {fc}
                    </span>
                  )}
                </HoverButton>
              )}
            </div>
            {isFeed && <Feed store={store} />}
            {isList && <List store={store} />}
          </>
        )}

        {isActivities && <Activities store={store} />}
        {isLikes && <Likes store={store} />}
        {isProf && <Profile store={store} />}
        {isEdit && <Edit store={store} />}

        {/* Оверлеи */}
        {state.openId != null && <FullCard store={store} />}
        {state.filtersOpen && <FiltersSheet store={store} />}
        {state.match && <MatchOverlay store={store} />}

        {/* Обновления: авто-попап непросмотренного + список из профиля */}
        {state.unseenReleases.length > 0 && !isOnb && (
          <WhatsNew releases={state.unseenReleases} heading="Что нового" cta="Понятно" onClose={store.dismissWhatsNew} />
        )}
        {state.changelogOpen && (
          <WhatsNew releases={RELEASES} heading="Обновления" cta="Закрыть" onClose={store.closeChangelog} />
        )}
        {/* Политика доступна всегда, в т.ч. на онбординге (ссылка с велком-экрана). */}
        {state.policyOpen && (
          <Policy
            onClose={store.closePolicy}
            canDelete={state.onboarded}
            onDelete={() => { store.closePolicy(); void store.deleteProfile(); }}
          />
        )}
        {state.leaderboardOpen && <Leaderboard store={store} />}
        {state.likesPopup && <LikesPopup store={store} />}

        {/* Тост (flash) */}
        {state.toast && (
          <div style={{ position: 'absolute', left: 16, right: 16, bottom: 16, zIndex: 12, padding: '13px 15px', background: 'var(--surface-strong)', color: 'var(--on-strong)', borderRadius: 16, font: "500 13.5px/1.4 'Golos Text',sans-serif", boxShadow: '0 12px 34px var(--shadow-strong)', animation: 'fu .2s ease-out both' }}>
            {state.toast}
          </div>
        )}
      </div>

      {/* Таб-бар Люди / Симпатии / Профиль */}
      {showTabs && (
        <div style={{ flex: 'none', height: 66, borderTop: '1px solid var(--line-07)', display: 'flex', padding: '8px 20px 12px', gap: 8, background: 'var(--surface)' }}>
          {([
            { key: 'catalog', label: 'Люди', Icon: IconUsers, on: isCat, badge: 0, go: () => store.patch({ screen: 'catalog', openId: null }) },
            { key: 'activities', label: 'Активности', Icon: IconCalendar, on: screen === 'activities', badge: state.activitiesTotal + state.projectsTotal, go: () => store.goActivities() },
            { key: 'profile', label: 'Профиль', Icon: IconUser, on: screen === 'profile' || screen === 'edit', badge: 0, go: () => store.patch({ screen: 'profile', openId: null }) },
          ] as const).map((t) => {
            const color = t.on ? 'var(--ink)' : 'var(--ink-42)';
            return (
              <button key={t.key} onClick={t.go} style={{ position: 'relative', flex: 1, border: 0, borderRadius: 14, background: t.on ? 'var(--line-06)' : 'transparent', font: t.on ? "700 12px 'Golos Text',sans-serif" : "500 12px 'Golos Text',sans-serif", color, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                {t.badge > 0 && (
                  <span style={{ position: 'absolute', top: 2, left: '50%', transform: 'translateX(6px)', minWidth: 16, height: 16, padding: '0 4px', borderRadius: 8, background: 'var(--accent-strong)', color: '#fff', font: "700 10px/16px 'Golos Text',sans-serif", textAlign: 'center', boxSizing: 'border-box' }}>
                    {t.badge > 99 ? '99+' : t.badge}
                  </span>
                )}
                <t.Icon size={19} stroke={t.on ? 'var(--accent-strong)' : 'var(--ink-40)'} />
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Беседка (голосовая) — глобальный оверлей: развёрнутая сцена или свёрнутый мини-бар.
          На уровне App, чтобы свёрнутый звонок жил при переходах между разделами. */}
      <BesedkaRoom store={store} />
    </div>
  );
}
