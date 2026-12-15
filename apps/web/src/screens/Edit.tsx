// Редактирование профиля: строки-ссылки на шаги онбординга + поля о себе/работа.
import { COMPANIES, COMPANY_STATUSES, ME_DEMO, STATUSES } from '../data/mock';
import type { Store } from '../state/store';
import { FocusInput, HoverButton } from '../components/Hoverable';
import { CompanyPicker } from '../components/CompanyPicker';
import { AchievementsEditor } from '../components/AchievementsEditor';
import { IconChevron, IconPlus } from '../components/icons';

const groupLabel = {
  font: "600 9.5px/1 'Golos Text',sans-serif",
  letterSpacing: '.12em',
  textTransform: 'uppercase' as const,
  color: 'var(--ink-40)',
  whiteSpace: 'nowrap' as const,
};

export function Edit({ store }: { store: Store }) {
  const { state, setMe, patch, setLink, addLink, setAchievements, goProfileSaved } = store;
  const me = state.me;
  const links = me.links || [''];

  const editRows = [
    { label: 'Вуз', value: me.uni || ME_DEMO.uni, step: 1 },
    { label: 'Факультет', value: me.faculty || ME_DEMO.faculty, step: 2 },
    { label: 'Направление', value: me.program || ME_DEMO.program, step: 3 },
    { label: 'Кампус', value: me.campus || ME_DEMO.campus || '—', step: 4 },
    { label: 'Уровень образования', value: me.level || ME_DEMO.level, step: 5 },
    { label: 'Интересы и навыки', value: (me.interests && me.interests.length ? me.interests : ME_DEMO.interests).join(', '), step: 7 },
    {
      label: 'Что ищу · чем могу',
      value:
        (me.seek && me.seek.length ? me.seek : ME_DEMO.seek).length +
        ' + ' +
        (me.offer && me.offer.length ? me.offer : ME_DEMO.offer).length +
        ' тегов',
      step: 8,
    },
  ];

  return (
    <>
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px 8px', minHeight: 0 }}>
        <div style={{ font: "700 24px/1.05 'Wix Madefor Display',sans-serif", letterSpacing: '-.035em' }}>Профиль</div>
        <div style={{ marginTop: 6, font: "400 13px/1.45 'Golos Text',sans-serif", color: 'var(--muted)' }}>
          Вуз, направление, курс и теги — только выбором из списка. Свободный текст — имя, «о себе», «над чем работаю» и ссылки.
        </div>
        <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {editRows.map((r) => (
            <HoverButton key={r.label} onClick={() => patch({ screen: 'onboarding', step: r.step, onbEdit: true })} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, width: '100%', textAlign: 'left', minHeight: 58, padding: '12px 15px', border: '1px solid var(--line-10)', borderRadius: 16, background: 'var(--surface)' }} hover={{ borderColor: 'var(--ink)' }}>
              <span style={{ minWidth: 0 }}>
                <span style={{ ...groupLabel, display: 'block' }}>{r.label}</span>
                <span style={{ display: 'block', marginTop: 5, font: "500 14px/1.3 'Golos Text',sans-serif" }}>{r.value}</span>
              </span>
              <span style={{ flex: 'none', display: 'grid', placeItems: 'center' }}>
                <IconChevron size={16} stroke="var(--ink-30)" />
              </span>
            </HoverButton>
          ))}
          <div>
            <div style={{ ...groupLabel, marginBottom: 8 }}>Пол</div>
            <div style={{ display: 'flex', gap: 8 }}>
              {(['мужской', 'женский'] as const).map((g) => {
                const on = me.gender === g;
                return (
                  <HoverButton key={g} onClick={() => setMe('gender', g)} style={{ flex: 1, minHeight: 46, border: on ? 0 : '1px solid var(--line-14)', borderRadius: 14, background: on ? 'var(--accent)' : 'var(--surface)', color: on ? 'var(--on-accent)' : 'var(--ink)', font: on ? "700 14.5px 'Golos Text',sans-serif" : "500 14.5px 'Golos Text',sans-serif" }} hover={on ? {} : { borderColor: 'var(--ink)' }}>
                    {g.charAt(0).toUpperCase() + g.slice(1)}
                  </HoverButton>
                );
              })}
            </div>
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
              <div style={groupLabel}>Возраст</div>
              <div style={{ font: "500 11px 'Golos Text',sans-serif", color: 'var(--ink-40)' }}>необязательно</div>
            </div>
            <FocusInput
              value={me.age != null ? String(me.age) : ''}
              onChange={(v) => { const n = v.replace(/\D/g, '').slice(0, 3); setMe('age', n ? Number(n) : undefined); }}
              placeholder="Сколько тебе лет"
              style={{ width: '100%', height: 48, padding: '0 15px', border: '1px solid var(--line-12)', borderRadius: 14, font: "400 14.5px 'Golos Text',sans-serif", outline: 'none', background: 'var(--surface)', color: 'var(--ink)' }}
              focusStyle={{ borderColor: 'var(--ink)' }}
            />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
              <div style={groupLabel}>О себе</div>
              <div style={{ font: "500 11px 'Golos Text',sans-serif", color: 'var(--ink-40)', whiteSpace: 'nowrap' }}>{(me.about || '').length} / 300</div>
            </div>
            <FocusInput
              multiline
              value={me.about}
              onChange={(v) => setMe('about', v.slice(0, 300))}
              style={{ width: '100%', height: 104, padding: '13px 15px', border: '1px solid var(--line-12)', borderRadius: 14, font: "400 14.5px/1.45 'Golos Text',sans-serif", resize: 'none', outline: 'none', background: 'var(--surface)', color: 'var(--ink)' }}
              focusStyle={{ borderColor: 'var(--ink)' }}
            />
          </div>
          <div>
            <div style={{ ...groupLabel, marginBottom: 8 }}>Над чем работаю</div>
            <FocusInput
              value={me.working}
              onChange={(v) => setMe('working', v.slice(0, 120))}
              style={{ width: '100%', height: 48, padding: '0 15px', border: '1px solid var(--line-12)', borderRadius: 14, font: "400 14.5px 'Golos Text',sans-serif", outline: 'none', background: 'var(--surface)', color: 'var(--ink)' }}
              focusStyle={{ borderColor: 'var(--ink)' }}
            />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
              <div style={groupLabel}>Ссылки</div>
              <div style={{ font: "500 11px 'Golos Text',sans-serif", color: 'var(--ink-40)', whiteSpace: 'nowrap' }}>опц. · до 3</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {links.map((l, i) => (
                <FocusInput
                  key={i}
                  value={l}
                  onChange={(v) => setLink(i, v.slice(0, 300))}
                  placeholder={i === 0 ? 'github.com/ты' : 'ещё ссылка'}
                  style={{ width: '100%', height: 46, padding: '0 15px', border: '1px solid var(--line-12)', borderRadius: 14, font: "400 14px 'Golos Text',sans-serif", outline: 'none', background: 'var(--surface)', color: 'var(--ink)' }}
                  focusStyle={{ borderColor: 'var(--ink)' }}
                />
              ))}
              {links.length < 3 && (
                <HoverButton onClick={addLink} style={{ alignSelf: 'flex-start', minHeight: 40, padding: '10px 14px', border: '1px dashed var(--line-16)', borderRadius: 13, background: 'transparent', font: "500 13px 'Golos Text',sans-serif", color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 7 }} hover={{ borderColor: 'var(--ink)', color: 'var(--ink)' }}>
                  <IconPlus />
                  ещё ссылка
                </HoverButton>
              )}
            </div>
          </div>
          <AchievementsEditor items={me.achievements || []} onChange={(items) => setAchievements(items)} />
          <div>
            <div style={{ ...groupLabel, marginBottom: 8 }}>Работа / статус</div>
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
        </div>
      </div>
      <div style={{ flex: 'none', padding: '12px 20px 18px', borderTop: '1px solid var(--line-07)', display: 'flex', gap: 10 }}>
        <button onClick={goProfileSaved} style={{ flex: 1, height: 52, border: 0, borderRadius: 16, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 16px 'Golos Text',sans-serif" }}>
          Сохранить
        </button>
      </div>
    </>
  );
}
