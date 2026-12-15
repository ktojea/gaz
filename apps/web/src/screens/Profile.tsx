// Мой профиль: карточка meCard, скрыть/показать, удалить, редактировать.
import { useState, type CSSProperties } from 'react';
import type { Store } from '../state/store';
import { meCardOf } from '../state/selectors';
import { HoverButton } from '../components/Hoverable';
import { Marquee } from '../components/Marquee';
import { AvatarButton } from '../components/PhotoViewer';
import { ReportProblem } from '../components/ReportProblem';
import { IconBriefcase, IconChevron, IconClock, IconCopy, IconLink, IconSearch, IconTopics, IconUp, IconUsers } from '../components/icons';
import { LinksBlock } from '../components/LinksBlock';
import { AchievementSection } from '../components/AchievementSection';
import { useTheme } from '../theme/theme';

const rowStyle: CSSProperties = { display: 'flex', gap: 12, padding: '12px 0', borderTop: '1px solid var(--line-09)' };
const iconWrap: CSSProperties = { width: 24, height: 24, flex: 'none', marginTop: 1, display: 'grid', placeItems: 'center' };
const rowTitle: CSSProperties = { font: "700 12.5px/1 'Golos Text',sans-serif", color: 'var(--ink)', whiteSpace: 'nowrap' };
const tagsWrap: CSSProperties = { marginTop: 6, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, font: "500 13.5px/1.5 'Golos Text',sans-serif" };
// inline-block + maxWidth: длинный тег не вылазит за карточку, а режется многоточием
const chip: CSSProperties = { display: 'inline-block', padding: '4px 11px', borderRadius: 999, background: 'var(--line-05)', border: '1px solid var(--line-10)', whiteSpace: 'nowrap', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' };

export function Profile({ store }: { store: Store }) {
  const { state, toggleHidden, goEdit, patch } = store;
  const [refInfo, setRefInfo] = useState(false);
  const { theme, setTheme } = useTheme();
  const isDark = theme === 'dark';
  const meCard = meCardOf(state.me);
  const hidden = state.hidden;
  // seek/offer в meCard хранятся как строки-теги (см. meCardOf)
  const seekTags = meCard.seek as unknown as string[];
  const offerTags = meCard.offer as unknown as string[];

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px 22px', minHeight: 0, background: 'var(--surface-2)', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ font: "800 26px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.045em' }}>Мой профиль</div>
        {hidden ? (
          <span style={{ padding: '5px 9px', borderRadius: 8, background: 'var(--line-10)', color: 'var(--ink-60)', font: "700 10px 'Golos Text',sans-serif", letterSpacing: '.06em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Скрыт</span>
        ) : (
          <span style={{ padding: '5px 9px', borderRadius: 8, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 10px 'Golos Text',sans-serif", letterSpacing: '.06em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>На виду</span>
        )}
      </div>

      <div style={{ padding: 18, background: 'var(--surface)', borderRadius: 22, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', gap: 13, alignItems: 'center' }}>
          <AvatarButton initial={meCard.initial} photoUrl={(meCard as { photoUrl?: string }).photoUrl} style={{ width: 52, height: 52, flex: 'none', borderRadius: 17, background: 'repeating-linear-gradient(135deg,var(--line-10) 0 3px,var(--line-03) 3px 7px)', display: 'grid', placeItems: 'center', font: "700 19px 'Wix Madefor Display',sans-serif", color: 'var(--ink-45)' }}>
            {meCard.initial}
          </AvatarButton>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ font: "800 24px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.045em' }}>{meCard.name}{meCard.age ? <span style={{ color: 'var(--muted)', fontWeight: 700, fontSize: '0.72em' }}>, {meCard.age}</span> : null}</div>
              {meCard.gender && (
                <span style={{ flex: 'none', padding: '3px 9px', borderRadius: 8, background: 'var(--line-06)', color: 'var(--ink-60)', font: "600 11px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }}>
                  {meCard.gender.charAt(0).toUpperCase() + meCard.gender.slice(1)}
                </span>
              )}
            </div>
            <Marquee style={{ marginTop: 5 }} trackStyle={{ font: "500 12px/1.3 'Golos Text',sans-serif", color: 'var(--muted)' }}>
              {meCard.meta}{meCard.levelLabel ? ' · ' + meCard.levelLabel : ''}
            </Marquee>
          </div>
        </div>
        <div style={{ marginTop: 16, font: "400 14px/1.5 'Golos Text',sans-serif", color: 'var(--ink-90)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', textWrap: 'pretty' }}>
          {meCard.about}
        </div>
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column' }}>
          <div style={rowStyle}>
            <div style={iconWrap}><IconSearch /></div>
            <div style={{ minWidth: 0 }}>
              <div style={rowTitle}>Ищу</div>
              <div style={tagsWrap}>{seekTags.map((t, i) => <span key={i} style={chip}>{t}</span>)}</div>
            </div>
          </div>
          <div style={rowStyle}>
            <div style={iconWrap}><IconUp /></div>
            <div style={{ minWidth: 0 }}>
              <div style={rowTitle}>Могу</div>
              <div style={tagsWrap}>{offerTags.map((t, i) => <span key={i} style={chip}>{t}</span>)}</div>
            </div>
          </div>
          <div style={rowStyle}>
            <div style={iconWrap}><IconTopics /></div>
            <div style={{ minWidth: 0 }}>
              <div style={rowTitle}>Темы</div>
              <div style={tagsWrap}><span style={{ color: 'var(--ink-70)' }}>{meCard.topicsLine}</span></div>
            </div>
          </div>
          {meCard.hasWork && (
            <div style={rowStyle}>
              <div style={iconWrap}><IconBriefcase /></div>
              <div style={{ minWidth: 0 }}>
                <div style={rowTitle}>Работа</div>
                <div style={tagsWrap}><span style={{ color: 'var(--ink-70)' }}>{meCard.workLine}</span></div>
              </div>
            </div>
          )}
          {meCard.hasNow && (
            <div style={rowStyle}>
              <div style={iconWrap}><IconClock /></div>
              <div style={{ minWidth: 0 }}>
                <div style={rowTitle}>Сейчас</div>
                <div style={tagsWrap}><span style={{ color: 'var(--ink-70)' }}>{meCard.nowLine}</span></div>
              </div>
            </div>
          )}
          {meCard.hasLinks && (
            <div style={rowStyle}>
              <div style={iconWrap}><IconLink /></div>
              <div style={{ minWidth: 0 }}>
                <div style={rowTitle}>Ссылки</div>
                <div style={tagsWrap}><LinksBlock links={meCard.links} /></div>
              </div>
            </div>
          )}
          <AchievementSection items={meCard.achievements} />
        </div>
      </div>

      <div style={{ background: 'var(--surface)', borderRadius: 20, padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 44, height: 44, flex: 'none', borderRadius: 14, background: 'var(--accent-badge)', display: 'grid', placeItems: 'center', color: 'var(--ink)' }}>
            <IconUsers size={20} stroke="var(--ink)" />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ font: "700 15px 'Golos Text',sans-serif" }}>Приглашено друзей</div>
            <div style={{ marginTop: 2, font: "400 11.5px/1.35 'Golos Text',sans-serif", color: 'var(--muted)' }}>Видно другим в твоей карточке</div>
          </div>
          <HoverButton onClick={() => setRefInfo((v) => !v)} aria-label="Что это значит" style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 6, border: 0, background: 'transparent', padding: 0 }} hover={{ opacity: 0.7 }}>
            <span style={{ font: "800 22px 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em', color: 'var(--ink)' }}>{meCard.referralCount ?? 0}</span>
            <span style={{ width: 18, height: 18, flex: 'none', borderRadius: '50%', border: '1.5px solid var(--ink-30)', color: 'var(--ink-45)', display: 'grid', placeItems: 'center', font: "700 11px 'Golos Text',sans-serif" }}>?</span>
          </HoverButton>
        </div>
        {refInfo && (
          <div style={{ padding: '11px 13px', background: 'var(--surface-2)', borderRadius: 13, font: "400 12.5px/1.5 'Golos Text',sans-serif", color: 'var(--muted)' }}>
            Это сколько человек зашли в gaz по твоей ссылке-приглашению. Число видно другим в твоей карточке — как знак, что ты зовёшь своих и тебе доверяют. Чтобы оно росло, жми «Пригласить друзей» и делись ссылкой.
          </div>
        )}
        <HoverButton onClick={store.invite} style={{ width: '100%', height: 46, border: 0, borderRadius: 13, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 14px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }} hover={{ background: 'var(--surface-strong-hover)' }}>
          <IconCopy size={16} stroke="var(--on-strong)" />
          Пригласить друзей
        </HoverButton>
      </div>

      <div style={{ background: 'var(--surface)', borderRadius: 20, padding: 6, display: 'flex', flexDirection: 'column' }}>
        <HoverButton onClick={goEdit} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 54, padding: '0 14px', border: 0, background: 'transparent', borderRadius: 15, font: "600 14.5px 'Golos Text',sans-serif", textAlign: 'left' }} hover={{ background: 'var(--line-04)' }}>
          Редактировать профиль
          <span style={{ display: 'grid', placeItems: 'center' }}><IconChevron size={16} stroke="var(--ink-30)" /></span>
        </HoverButton>
        <div style={{ height: 1, background: 'var(--line-07)', margin: '0 14px' }} />
        <HoverButton onClick={store.openChangelog} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 54, padding: '0 14px', border: 0, background: 'transparent', borderRadius: 15, font: "600 14.5px 'Golos Text',sans-serif", textAlign: 'left' }} hover={{ background: 'var(--line-04)' }}>
          Что нового
          <span style={{ display: 'grid', placeItems: 'center' }}><IconChevron size={16} stroke="var(--ink-30)" /></span>
        </HoverButton>
        <div style={{ height: 1, background: 'var(--line-07)', margin: '0 14px' }} />
        <HoverButton onClick={store.openPolicy} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 54, padding: '0 14px', border: 0, background: 'transparent', borderRadius: 15, font: "600 14.5px 'Golos Text',sans-serif", textAlign: 'left' }} hover={{ background: 'var(--line-04)' }}>
          Обработка данных
          <span style={{ display: 'grid', placeItems: 'center' }}><IconChevron size={16} stroke="var(--ink-30)" /></span>
        </HoverButton>
        <div style={{ height: 1, background: 'var(--line-07)', margin: '0 14px' }} />
        <HoverButton onClick={store.openBot} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 54, padding: '0 14px', border: 0, background: 'transparent', borderRadius: 15, font: "600 14.5px 'Golos Text',sans-serif", textAlign: 'left' }} hover={{ background: 'var(--line-04)' }}>
          Наш бот в Telegram
          <span style={{ display: 'flex', alignItems: 'center', gap: 7, flex: 'none' }}>
            <span style={{ font: "500 13px 'Golos Text',sans-serif", color: 'var(--muted)' }}>@gaz_hse_bot</span>
            <IconLink size={16} stroke="var(--ink-30)" />
          </span>
        </HoverButton>
        <div style={{ height: 1, background: 'var(--line-07)', margin: '0 14px' }} />
        <HoverButton onClick={() => patch({ screen: 'onboarding', step: 0 })} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 54, padding: '0 14px', border: 0, background: 'transparent', borderRadius: 15, font: "600 14.5px 'Golos Text',sans-serif", textAlign: 'left' }} hover={{ background: 'var(--line-04)' }}>
          Пройти онбординг заново
          <span style={{ display: 'grid', placeItems: 'center' }}><IconChevron size={16} stroke="var(--ink-30)" /></span>
        </HoverButton>
        <div style={{ height: 1, background: 'var(--line-07)', margin: '0 14px' }} />
        <HoverButton onClick={() => setTheme(isDark ? 'light' : 'dark')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 54, padding: '0 14px', border: 0, background: 'transparent', borderRadius: 15, font: "600 14.5px 'Golos Text',sans-serif", textAlign: 'left' }} hover={{ background: 'var(--line-04)' }}>
          Тёмная тема
          {isDark ? (
            <span style={{ width: 42, height: 24, borderRadius: 12, background: 'var(--accent)', position: 'relative', display: 'inline-block', flex: 'none' }}>
              <span style={{ position: 'absolute', top: 3, left: 21, width: 18, height: 18, borderRadius: '50%', background: 'var(--surface)', boxShadow: '0 1px 3px rgba(16,16,20,.25)' }} />
            </span>
          ) : (
            <span style={{ width: 42, height: 24, borderRadius: 12, background: 'var(--line-12)', position: 'relative', display: 'inline-block', flex: 'none' }}>
              <span style={{ position: 'absolute', top: 3, left: 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 3px rgba(16,16,20,.25)' }} />
            </span>
          )}
        </HoverButton>
        <div style={{ height: 1, background: 'var(--line-07)', margin: '0 14px' }} />
        <HoverButton onClick={toggleHidden} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 54, padding: '0 14px', border: 0, background: 'transparent', borderRadius: 15, font: "600 14.5px 'Golos Text',sans-serif", textAlign: 'left' }} hover={{ background: 'var(--line-04)' }}>
          Скрыть профиль
          {hidden ? (
            <span style={{ width: 42, height: 24, borderRadius: 12, background: 'var(--accent)', position: 'relative', display: 'inline-block', flex: 'none' }}>
              <span style={{ position: 'absolute', top: 3, left: 21, width: 18, height: 18, borderRadius: '50%', background: 'var(--surface)', boxShadow: '0 1px 3px rgba(16,16,20,.25)' }} />
            </span>
          ) : (
            <span style={{ width: 42, height: 24, borderRadius: 12, background: 'var(--line-12)', position: 'relative', display: 'inline-block', flex: 'none' }}>
              <span style={{ position: 'absolute', top: 3, left: 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 3px rgba(16,16,20,.25)' }} />
            </span>
          )}
        </HoverButton>
      </div>

      <ReportProblem flash={store.flash} />

      <div style={{ font: "400 11.5px/1.6 'Golos Text',sans-serif", color: 'var(--ink-45)' }}>
        Скрытый профиль не виден другим, но данные остаются. Удалить профиль можно в «Обработке данных».
      </div>
    </div>
  );
}
