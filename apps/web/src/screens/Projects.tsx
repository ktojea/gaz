// Вкладка «Проекты» (поиск команды) — вёрстка по gaz.dc.html. На токенах темы.
import { useState, type CSSProperties } from 'react';
import type { Store } from '../state/store';
import type { ProjectCard, ProjectCategory, ProjectStage } from '../api/types';
import { HoverButton, FocusInput } from '../components/Hoverable';
import { PullToRefresh } from '../components/PullToRefresh';
import { IconClose, IconLink, IconPlus } from '../components/icons';
import { CardShell, CardBody, CardHead, CardFooter, Badge, cardTitle, CardActionPrimary, CardActionGhost, CardActionMuted, CardActionDisabled } from '../components/CardKit';

const CAT_LABEL: Record<ProjectCategory, string> = {
  STARTUP: 'Стартап', EDU: 'Учебный', HACK: 'Хакатон', PET: 'Пет-проект', SCI: 'Наука', OTHER: 'Другое',
};
export const PROJECT_CAT_LABEL = CAT_LABEL;
const CAT_ORDER: ProjectCategory[] = ['STARTUP', 'EDU', 'HACK', 'PET', 'SCI', 'OTHER'];
const STAGE_LABEL: Record<ProjectStage, string> = { IDEA: 'Идея', PROTOTYPE: 'Прототип', MVP: 'MVP', LAUNCHED: 'Есть база' };
export const PROJECT_STAGE_LABEL = STAGE_LABEL;
const STAGE_ORDER: ProjectStage[] = ['IDEA', 'PROTOTYPE', 'MVP', 'LAUNCHED'];
const ROLES = ['Фронтенд', 'Бэкенд', 'Fullstack', 'Мобилка', 'ML/Data', 'Дизайнер (UX/UI)', 'Продакт', 'Проджект', 'Маркетинг/SMM', 'Аналитик', 'DevOps', 'Гейм-дизайн', '3D/Motion', 'Копирайтер', 'QA', 'Ментор'];

const svgBase = { display: 'block', flex: 'none' } as const;
function CatGlyph({ cat, size = 15, stroke = 'var(--ink)' }: { cat: ProjectCategory; size?: number; stroke?: string }) {
  const c = { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke, strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, style: svgBase };
  if (cat === 'STARTUP') return <svg {...c}><path d="M12 3c3.5 1.5 5.5 5 5.5 9l-2 4h-7l-2-4c0-4 2-7.5 5.5-9Z" /><circle cx="12" cy="10" r="2" /><path d="M9 20l1.5-2M15 20l-1.5-2" /></svg>;
  if (cat === 'EDU') return <svg {...c}><path d="M12 5l9 4-9 4-9-4 9-4Z" /><path d="M7 11v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-4" /></svg>;
  if (cat === 'HACK') return <svg {...c}><path d="M13 3L5 13h6l-1 8 8-10h-6l1-8Z" /></svg>;
  if (cat === 'PET') return <svg {...c}><path d="M12 20s-6.5-4.2-6.5-9A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 6.5 3c0 4.8-6.5 9-6.5 9Z" /></svg>;
  if (cat === 'SCI') return <svg {...c}><circle cx="12" cy="12" r="2" /><path d="M12 4c5 0 8 3.6 8 8s-3 8-8 8" /><path d="M4.5 8c2.5-4.3 8-6 12-4M19.5 16c-2.5 4.3-8 6-12 4" /></svg>;
  return <svg {...c}><path d="M12 4.5l2.3 4.9 5.2.7-3.8 3.6 1 5.2L12 16.9 7.3 18.4l1-5.2L4.5 9.6l5.2-.7z" /></svg>;
}
function IconClockLine({ size = 14, stroke = 'var(--ink-45)' }: { size?: number; stroke?: string }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={svgBase}><circle cx="12" cy="12" r="7.5" /><path d="M12 8v4.4l3 1.9" /></svg>;
}
function IconSend({ size = 14, stroke = 'var(--ink)' }: { size?: number; stroke?: string }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={svgBase}><path d="M4.5 12L20 4.5 13.5 20l-2.6-6.4L4.5 12Z" /></svg>;
}

const MON = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
function fmtDeadline(iso: string): string {
  const d = new Date(iso);
  return 'до ' + d.getDate() + ' ' + MON[d.getMonth()];
}

function Avatar({ photoUrl, initial, size = 30, radius = 10 }: { photoUrl?: string | null; initial: string; size?: number; radius?: number }) {
  return (
    <div style={{ width: size, height: size, flex: 'none', borderRadius: radius, overflow: 'hidden', background: 'repeating-linear-gradient(135deg,var(--line-12) 0 3px,var(--line-04) 3px 7px)', display: 'grid', placeItems: 'center', font: `700 ${Math.round(size * 0.4)}px 'Wix Madefor Display',sans-serif`, color: 'var(--ink-45)' }}>
      {photoUrl ? <img src={photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : initial}
    </div>
  );
}

const catChip: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 7, padding: '6px 10px', borderRadius: 10, background: 'var(--surface-2)', font: "700 11.5px 'Golos Text',sans-serif", whiteSpace: 'nowrap', color: 'var(--ink)' };
const roleTag: CSSProperties = { padding: '5px 9px', borderRadius: 9, background: 'var(--accent-badge)', color: 'var(--ink)', font: "600 12px 'Golos Text',sans-serif", whiteSpace: 'nowrap' };
const overlay: CSSProperties = { position: 'absolute', inset: 0, zIndex: 9, background: 'var(--surface)', display: 'flex', flexDirection: 'column', animation: 'fu .2s ease-out both' };
const fieldLabel: CSSProperties = { font: "700 12.5px/1 'Golos Text',sans-serif", color: 'var(--ink)', marginBottom: 8 };
const fieldInput: CSSProperties = { width: '100%', height: 50, padding: '0 15px', border: '1px solid var(--line-12)', borderRadius: 14, background: 'var(--surface)', color: 'var(--ink)', outline: 'none', font: "400 15px 'Golos Text',sans-serif" };

export function ProjectFeedCard({ p, store }: { p: ProjectCard; store: Store }) {
  const rolesTop = p.roles.slice(0, 3);
  const more = p.roles.length - rolesTop.length;
  const applies = p.applicationsCount + ' ' + (p.applicationsCount === 1 ? 'отклик' : p.applicationsCount < 5 && p.applicationsCount > 0 ? 'отклика' : 'откликов');
  const action = p.isMine ? (
    <CardActionMuted>Твой проект</CardActionMuted>
  ) : p.applied ? (
    <CardActionGhost onClick={() => store.openProject(p.id)}>Ты откликнулся</CardActionGhost>
  ) : p.closed ? (
    <CardActionDisabled>Набор закрыт</CardActionDisabled>
  ) : (
    <CardActionPrimary onClick={() => store.openProject(p.id)}>Откликнуться</CardActionPrimary>
  );
  return (
    <CardShell>
      <CardBody onClick={() => store.openProject(p.id)}>
        <CardHead
          left={
            <>
              <Badge icon={<CatGlyph cat={p.category} />}>{CAT_LABEL[p.category]}</Badge>
              <Badge>{STAGE_LABEL[p.stage]}</Badge>
            </>
          }
          right={p.deadline ? <><IconClockLine />{fmtDeadline(p.deadline)}</> : undefined}
        />
        <div style={{ marginTop: 12, ...cardTitle }}>{p.title}</div>
        <div style={{ marginTop: 6, font: "400 13.5px/1.45 'Golos Text',sans-serif", color: 'var(--ink-60)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', textWrap: 'pretty' }}>{p.about}</div>
        <div style={{ marginTop: 11, display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <span style={{ flex: 'none', marginTop: 4, font: "700 11.5px 'Golos Text',sans-serif", color: 'var(--ink)' }}>Ищу:</span>
          <span style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {rolesTop.map((r) => <span key={r} style={roleTag}>{r}</span>)}
            {more > 0 && <span style={{ ...roleTag, background: 'var(--line-05)', color: 'var(--ink-60)' }}>+{more}</span>}
          </span>
        </div>
      </CardBody>
      <CardFooter photoUrl={p.author.photoUrl} name={p.isMine ? 'Ты' : p.author.name} uni={p.author.university?.abbreviation || p.author.university?.name} count={applies} action={action} />
    </CardShell>
  );
}

const REPORT_REASONS = ['Спам или реклама', 'Обман, сбор денег', 'Неприемлемый контент', 'Не про учёбу и проекты', 'Другое'];

function DetailOverlay({ store }: { store: Store }) {
  const p = store.state.projectDetail;
  const [menu, setMenu] = useState(false);
  const [msg, setMsg] = useState('');
  if (!p) return null;
  return (
    <div style={overlay}>
      <div style={{ flex: 'none', padding: '14px 18px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderBottom: '1px solid var(--line-07)' }}>
        <span style={catChip}><CatGlyph cat={p.category} />{CAT_LABEL[p.category]}</span>
        <div style={{ display: 'flex', gap: 7, flex: 'none', position: 'relative' }}>
          {!p.isMine && (
            <HoverButton onClick={() => setMenu((v) => !v)} style={{ height: 36, padding: '0 12px', border: '1px solid var(--line-12)', borderRadius: 12, background: 'var(--surface)', font: "600 12.5px 'Golos Text',sans-serif", color: 'var(--muted)', whiteSpace: 'nowrap' }} hover={{ borderColor: 'var(--ink)', color: 'var(--ink)' }}>Пожаловаться</HoverButton>
          )}
          <HoverButton onClick={store.closeProjectDetail} style={{ width: 36, height: 36, border: '1px solid var(--line-12)', borderRadius: 12, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}><IconClose size={17} /></HoverButton>
          {menu && (
            <div style={{ position: 'absolute', right: 0, top: 42, zIndex: 5, width: 220, padding: 6, background: 'var(--surface)', border: '1px solid var(--line-12)', borderRadius: 14, boxShadow: '0 14px 40px var(--shadow-strong)', display: 'flex', flexDirection: 'column', gap: 2 }}>
              {REPORT_REASONS.map((r) => (
                <HoverButton key={r} onClick={() => { setMenu(false); store.reportProject(p.id, r); }} style={{ textAlign: 'left', minHeight: 40, padding: '9px 12px', border: 0, borderRadius: 10, background: 'transparent', font: "500 13.5px 'Golos Text',sans-serif", color: 'var(--ink)' }} hover={{ background: 'var(--line-05)' }}>{r}</HoverButton>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px 10px', minHeight: 0 }}>
        {p.closed && <div style={{ display: 'inline-flex', marginBottom: 12, padding: '6px 10px', borderRadius: 9, background: 'var(--line-06)', color: 'var(--ink-62)', font: "700 11.5px 'Golos Text',sans-serif" }}>Набор закрыт</div>}
        <div style={{ font: "800 27px/1.08 'Wix Madefor Display',sans-serif", letterSpacing: '-.045em', textWrap: 'pretty' }}>{p.title}</div>
        <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 14px', font: "500 12.5px 'Golos Text',sans-serif", color: 'var(--muted)' }}>
          <span>{STAGE_LABEL[p.stage]}</span>
          {p.deadline && <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><IconClockLine />{fmtDeadline(p.deadline)}</span>}
        </div>
        <div style={{ marginTop: 16, font: "400 14.5px/1.55 'Golos Text',sans-serif", color: 'var(--ink-90)', textWrap: 'pretty', whiteSpace: 'pre-wrap' }}>{p.about}</div>

        <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--line-09)' }}>
          <div style={{ ...fieldLabel, marginBottom: 9 }}>Кого ищу</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {p.roles.map((r) => <span key={r} style={{ ...roleTag, padding: '7px 11px', borderRadius: 11, fontSize: 13 }}>{r}</span>)}
          </div>
        </div>

        {p.links.length > 0 && (
          <div style={{ marginTop: 18, paddingTop: 18, borderTop: '1px solid var(--line-09)' }}>
            <div style={{ ...fieldLabel, marginBottom: 9 }}>Ссылки</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              {p.links.map((l) => (
                <a key={l} href={/^https?:\/\//.test(l) ? l : 'https://' + l} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 7, maxWidth: '100%', padding: '8px 12px', border: '1px solid var(--line-12)', borderRadius: 11, font: "500 12.5px 'Golos Text',sans-serif", color: 'var(--ink)' }}>
                  <IconLink size={14} stroke="var(--ink-45)" /><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l}</span>
                </a>
              ))}
            </div>
          </div>
        )}

        <div style={{ marginTop: 18, paddingTop: 18, borderTop: '1px solid var(--line-09)', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div onClick={p.isMine ? undefined : () => store.open(p.author.id)} style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 12, cursor: p.isMine ? 'default' : 'pointer' }}>
            <Avatar photoUrl={p.author.photoUrl} initial={(p.author.name || '?').charAt(0)} size={42} radius={14} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ font: "700 15px/1.15 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>{p.isMine ? 'Ты' : p.author.name}</div>
              <div style={{ marginTop: 3, font: "500 11.5px 'Golos Text',sans-serif", color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Автор · {p.author.university?.abbreviation || p.author.university?.name}</div>
            </div>
          </div>
          {!p.isMine && p.author.username && (
            <HoverButton onClick={() => store.write('@' + p.author.username)} style={{ flex: 'none', height: 40, padding: '0 14px', border: 0, borderRadius: 13, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 13px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }} hover={{ background: 'var(--surface-strong-hover)' }}>Написать</HoverButton>
          )}
        </div>

        {p.isMine && (
          <div style={{ marginTop: 18, paddingTop: 18, borderTop: '1px solid var(--line-09)' }}>
            <div style={{ ...fieldLabel, marginBottom: 9 }}>Откликнулись · {p.applicationsCount}</div>
            {p.applications.length === 0 && <div style={{ font: "400 13.5px/1.5 'Golos Text',sans-serif", color: 'var(--ink-45)' }}>Пока никто не откликнулся. Обычно первые приходят в течение дня.</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {p.applications.map((a) => (
                <div key={a.applicant.id} style={{ display: 'flex', gap: 11, alignItems: 'flex-start' }}>
                  <div onClick={() => store.open(a.applicant.id)} style={{ flex: 1, minWidth: 0, display: 'flex', gap: 11, alignItems: 'flex-start', cursor: 'pointer' }}>
                    <Avatar photoUrl={a.applicant.photoUrl} initial={(a.applicant.name || '?').charAt(0)} size={34} radius={11} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 7, minWidth: 0 }}>
                        <span style={{ font: "600 13.5px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }}>{a.applicant.name}</span>
                        <span style={{ font: "500 11px 'Golos Text',sans-serif", color: 'var(--ink-45)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.applicant.university?.abbreviation || ''}</span>
                      </div>
                      {a.message && <div style={{ marginTop: 5, font: "400 13px/1.45 'Golos Text',sans-serif", color: 'var(--ink-75)', textWrap: 'pretty' }}>{a.message}</div>}
                    </div>
                  </div>
                  {a.applicant.username && (
                    <HoverButton onClick={() => store.write('@' + a.applicant.username)} style={{ flex: 'none', width: 34, height: 34, border: '1px solid var(--line-12)', borderRadius: 11, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}><IconSend /></HoverButton>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {!p.isMine && !p.applied && !p.closed && (
          <div style={{ marginTop: 18, paddingTop: 18, borderTop: '1px solid var(--line-09)' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, marginBottom: 9 }}>
              <div style={fieldLabel}>Сообщение автору</div>
              <div style={{ font: "500 11px 'Golos Text',sans-serif", color: 'var(--ink-40)' }}>опц. · {msg.length} / 500</div>
            </div>
            <FocusInput multiline value={msg} onChange={(v) => setMsg(v.slice(0, 500))} placeholder="Коротко: что умеешь и сколько времени готов вкладывать" style={{ ...fieldInput, height: 80, padding: '13px 15px', resize: 'none' }} focusStyle={{ borderColor: 'var(--ink)' }} />
          </div>
        )}
      </div>

      <div style={{ flex: 'none', padding: '12px 20px 18px', borderTop: '1px solid var(--line-07)', display: 'flex', gap: 9 }}>
        {p.isMine ? (
          <>
            <button onClick={() => store.toggleProjectClosed(p.id, !p.closed)} style={{ flex: 1, height: 54, borderRadius: 17, border: p.closed ? 0 : '1px solid var(--line-14)', background: p.closed ? 'var(--surface-strong)' : 'var(--surface)', color: p.closed ? 'var(--on-strong)' : 'var(--ink)', font: "700 15.5px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }}>{p.closed ? 'Открыть набор' : 'Закрыть набор'}</button>
            <button onClick={() => store.deleteProject(p.id)} style={{ flex: 'none', height: 54, padding: '0 16px', border: '1px solid var(--line-14)', borderRadius: 17, background: 'var(--surface)', color: 'var(--danger)', font: "700 15px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }}>Удалить</button>
          </>
        ) : p.applied ? (
          <button onClick={() => store.withdrawProject(p.id)} style={{ flex: 1, height: 54, border: '1px solid var(--line-14)', borderRadius: 17, background: 'var(--surface-2)', color: 'var(--ink)', font: "700 16px 'Golos Text',sans-serif" }}>Отозвать отклик</button>
        ) : p.closed ? (
          <button disabled style={{ flex: 1, height: 54, border: 0, borderRadius: 17, background: 'var(--line-10)', color: 'var(--ink-35)', font: "700 16px 'Golos Text',sans-serif", cursor: 'not-allowed' }}>Набор закрыт</button>
        ) : (
          <button onClick={() => store.applyProject(p.id, msg.trim() || undefined)} style={{ flex: 1, height: 54, border: 0, borderRadius: 17, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 16px 'Golos Text',sans-serif" }}>Откликнуться</button>
        )}
      </div>
    </div>
  );
}

function CreateOverlay({ store, onClose }: { store: Store; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [cat, setCat] = useState<ProjectCategory>('STARTUP');
  const [stage, setStage] = useState<ProjectStage>('IDEA');
  const [roles, setRoles] = useState<string[]>([]);
  const [about, setAbout] = useState('');
  const [links, setLinks] = useState<string[]>(['']);
  const [deadlineOn, setDeadlineOn] = useState(false);
  const [deadline, setDeadline] = useState('');
  const toggleRole = (r: string) => setRoles((rs) => (rs.includes(r) ? rs.filter((x) => x !== r) : rs.length < 16 ? [...rs, r] : rs));
  const ready = title.trim() && about.trim() && roles.length > 0 && !store.state.busy;
  const blocked = !title.trim() ? 'Впиши название' : !roles.length ? 'Укажи, кого ищешь' : 'Опиши проект';

  const submit = async () => {
    if (!ready) return;
    const ok = await store.createProject({
      title: title.trim(), about: about.trim(), category: cat, stage, roles,
      links: links.map((l) => l.trim()).filter(Boolean),
      deadline: deadlineOn && deadline ? new Date(deadline).toISOString() : null,
    });
    if (ok) onClose();
  };

  return (
    <div style={overlay}>
      <div style={{ flex: 'none', padding: '14px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--line-07)' }}>
        <div style={{ font: "800 21px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.04em' }}>Новый проект</div>
        <HoverButton onClick={onClose} style={{ width: 36, height: 36, border: '1px solid var(--line-12)', borderRadius: 12, background: 'var(--surface)', display: 'grid', placeItems: 'center' }} hover={{ borderColor: 'var(--ink)' }}><IconClose size={17} /></HoverButton>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px 10px', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div style={fieldLabel}>Название</div>
          <FocusInput value={title} onChange={(v) => setTitle(v.slice(0, 120))} placeholder="Напр.: сервис аренды учебников" style={fieldInput} focusStyle={{ borderColor: 'var(--ink)' }} />
        </div>
        <div>
          <div style={fieldLabel}>Категория</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            {CAT_ORDER.map((c) => {
              const on = cat === c;
              return (
                <HoverButton key={c} onClick={() => setCat(c)} style={{ flex: 'none', minHeight: 40, padding: '10px 13px', border: on ? 0 : '1px solid var(--line-12)', borderRadius: 13, background: on ? 'var(--accent)' : 'var(--surface)', color: on ? 'var(--on-accent)' : 'var(--ink-70)', font: on ? "700 13.5px 'Golos Text',sans-serif" : "500 13.5px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap' }} hover={on ? {} : { borderColor: 'var(--ink)', color: 'var(--ink)' }}>
                  <CatGlyph cat={c} stroke={on ? 'var(--on-accent)' : 'var(--ink-45)'} />{CAT_LABEL[c]}
                </HoverButton>
              );
            })}
          </div>
        </div>
        <div>
          <div style={fieldLabel}>Стадия</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            {STAGE_ORDER.map((s) => {
              const on = stage === s;
              return (
                <HoverButton key={s} onClick={() => setStage(s)} style={{ flex: 'none', minHeight: 40, padding: '10px 14px', border: on ? 0 : '1px solid var(--line-12)', borderRadius: 13, background: on ? 'var(--surface-strong)' : 'var(--surface)', color: on ? 'var(--on-strong)' : 'var(--ink-70)', font: on ? "700 13.5px 'Golos Text',sans-serif" : "500 13.5px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }} hover={on ? {} : { borderColor: 'var(--ink)', color: 'var(--ink)' }}>{STAGE_LABEL[s]}</HoverButton>
              );
            })}
          </div>
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ font: "700 12.5px/1 'Golos Text',sans-serif", color: 'var(--ink)' }}>Кого ищу</div>
            <div style={{ font: "500 11px 'Golos Text',sans-serif", color: 'var(--ink-40)' }}>{roles.length} / 16</div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            {ROLES.map((r) => {
              const on = roles.includes(r);
              return (
                <HoverButton key={r} onClick={() => toggleRole(r)} style={{ flex: 'none', minHeight: 38, padding: '9px 13px', border: on ? 0 : '1px solid var(--line-12)', borderRadius: 12, background: on ? 'var(--accent)' : 'var(--surface)', color: on ? 'var(--on-accent)' : 'var(--ink-70)', font: on ? "700 13px 'Golos Text',sans-serif" : "500 13px 'Golos Text',sans-serif", whiteSpace: 'nowrap' }} hover={on ? {} : { borderColor: 'var(--ink)', color: 'var(--ink)' }}>{r}</HoverButton>
              );
            })}
          </div>
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ font: "700 12.5px/1 'Golos Text',sans-serif", color: 'var(--ink)' }}>Описание</div>
            <div style={{ font: "500 11px 'Golos Text',sans-serif", color: 'var(--ink-40)' }}>{about.length} / 1000</div>
          </div>
          <FocusInput multiline value={about} onChange={(v) => setAbout(v.slice(0, 1000))} placeholder="Что делаете, на какой стадии, чего ждёте от людей" style={{ ...fieldInput, height: 104, padding: '13px 15px', resize: 'none' }} focusStyle={{ borderColor: 'var(--ink)' }} />
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ font: "700 12.5px/1 'Golos Text',sans-serif", color: 'var(--ink)' }}>Ссылки</div>
            <div style={{ font: "500 11px 'Golos Text',sans-serif", color: 'var(--ink-40)' }}>опц. · до 3</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {links.map((l, i) => (
              <FocusInput key={i} value={l} onChange={(v) => setLinks((ls) => ls.map((x, j) => (j === i ? v : x)))} placeholder={i === 0 ? 'github.com/... или figma.com/...' : 'ещё ссылка'} style={{ ...fieldInput, height: 46 }} focusStyle={{ borderColor: 'var(--ink)' }} />
            ))}
            {links.length < 3 && (
              <HoverButton onClick={() => setLinks((ls) => [...ls, ''])} style={{ alignSelf: 'flex-start', minHeight: 40, padding: '10px 14px', border: '1px dashed var(--line-16)', borderRadius: 13, background: 'transparent', font: "500 13px 'Golos Text',sans-serif", color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 7 }}><IconPlus stroke="var(--muted)" />ещё ссылка</HoverButton>
            )}
          </div>
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10 }}>
            <div style={{ font: "700 12.5px/1 'Golos Text',sans-serif", color: 'var(--ink)' }}>Дедлайн набора</div>
            <button onClick={() => setDeadlineOn((v) => !v)} style={{ border: 0, background: 'transparent', padding: 0, display: 'flex', alignItems: 'center' }}>
              <span style={{ width: 42, height: 24, borderRadius: 12, background: deadlineOn ? 'var(--accent)' : 'var(--line-12)', position: 'relative', display: 'inline-block' }}>
                <span style={{ position: 'absolute', top: 3, left: deadlineOn ? 21 : 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 3px rgba(16,16,20,.25)', transition: 'left .15s' }} />
              </span>
            </button>
          </div>
          {deadlineOn && <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} style={{ ...fieldInput, padding: '0 12px' }} />}
        </div>
      </div>
      <div style={{ flex: 'none', padding: '12px 20px 18px', borderTop: '1px solid var(--line-07)' }}>
        {store.state.busy ? (
          <button disabled style={{ width: '100%', height: 54, border: 0, borderRadius: 17, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 16px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, cursor: 'progress' }}>
            <span style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid rgba(255,255,255,.35)', borderTopColor: '#fff', animation: 'spin .7s linear infinite', display: 'inline-block' }} />Публикуем
          </button>
        ) : ready ? (
          <button onClick={submit} style={{ width: '100%', height: 54, border: 0, borderRadius: 17, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 16px 'Golos Text',sans-serif" }}>Опубликовать</button>
        ) : (
          <button disabled style={{ width: '100%', height: 54, border: 0, borderRadius: 17, background: 'var(--line-10)', color: 'var(--ink-35)', font: "700 16px 'Golos Text',sans-serif", cursor: 'not-allowed' }}>{blocked}</button>
        )}
      </div>
    </div>
  );
}

function FiltersSheet({ store }: { store: Store }) {
  const f = store.state.projFilters;
  const chip = (on: boolean, accent?: boolean): CSSProperties => ({ flex: 'none', minHeight: 38, padding: '9px 13px', borderRadius: 12, border: on ? 0 : '1px solid var(--line-12)', background: on ? (accent ? 'var(--accent)' : 'var(--surface-strong)') : 'var(--surface)', color: on ? (accent ? 'var(--on-accent)' : 'var(--on-strong)') : 'var(--ink-70)', font: on ? "700 13px 'Golos Text',sans-serif" : "500 13px 'Golos Text',sans-serif", whiteSpace: 'nowrap' });
  return (
    <div onClick={store.closeProjFilters} style={{ position: 'absolute', inset: 0, zIndex: 12, background: 'var(--overlay)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ maxHeight: '88%', background: 'var(--surface)', borderRadius: '26px 26px 0 0', display: 'flex', flexDirection: 'column', animation: 'sheet .22s cubic-bezier(.22,1,.36,1) both', overflow: 'hidden' }}>
        <div style={{ flex: 'none', padding: '16px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--line-07)' }}>
          <div style={{ font: "800 20px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>Фильтры проектов</div>
          <button onClick={store.resetProjFilters} style={{ height: 36, padding: '0 12px', border: 0, borderRadius: 11, background: 'var(--line-06)', font: "600 12.5px 'Golos Text',sans-serif", color: 'var(--ink-60)' }}>Сбросить</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <div style={{ ...fieldLabel, marginBottom: 8 }}>Категория</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              {CAT_ORDER.map((c) => <HoverButton key={c} onClick={() => store.setProjFilters({ category: f.category === c ? null : c })} style={chip(f.category === c)}>{CAT_LABEL[c]}</HoverButton>)}
            </div>
          </div>
          <div>
            <div style={{ ...fieldLabel, marginBottom: 8 }}>Стадия</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              {STAGE_ORDER.map((s) => <HoverButton key={s} onClick={() => store.setProjFilters({ stage: f.stage === s ? null : s })} style={chip(f.stage === s)}>{STAGE_LABEL[s]}</HoverButton>)}
            </div>
          </div>
          <div>
            <div style={{ ...fieldLabel, marginBottom: 8 }}>Кого ищут</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              {ROLES.map((r) => <HoverButton key={r} onClick={() => store.setProjFilters({ role: f.role === r ? null : r })} style={chip(f.role === r, true)}>{r}</HoverButton>)}
            </div>
          </div>
          <div>
            <div style={{ ...fieldLabel, marginBottom: 8 }}>Где ищут</div>
            <button onClick={() => store.setProjFilters({ mineUni: !f.mineUni })} style={{ width: '100%', minHeight: 52, padding: '0 15px', border: '1px solid var(--line-12)', borderRadius: 14, background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, font: "600 14px 'Golos Text',sans-serif", color: 'var(--ink)', textAlign: 'left' }}>
              Только мой вуз
              <span style={{ width: 42, height: 24, borderRadius: 12, background: f.mineUni ? 'var(--accent)' : 'var(--line-12)', position: 'relative', display: 'inline-block', flex: 'none' }}>
                <span style={{ position: 'absolute', top: 3, left: f.mineUni ? 21 : 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 3px rgba(16,16,20,.25)', transition: 'left .15s' }} />
              </span>
            </button>
          </div>
        </div>
        <div style={{ flex: 'none', padding: '12px 20px 18px', borderTop: '1px solid var(--line-07)' }}>
          <button onClick={store.closeProjFilters} style={{ width: '100%', height: 52, border: 0, borderRadius: 16, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 16px 'Golos Text',sans-serif" }}>Показать</button>
        </div>
      </div>
    </div>
  );
}

export function Projects({ store }: { store: Store }) {
  const { state } = store;
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, position: 'relative' }}>
      <PullToRefresh onRefresh={store.loadProjects} onScrollNearEnd={store.loadMoreProjects} style={{ flex: 1, minHeight: 0 }} contentStyle={{ padding: '8px 20px 84px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {state.projects.map((p) => <ProjectFeedCard key={p.id} p={p} store={store} />)}
        {state.loadingMore && state.projectsCursor && (
          <div style={{ flex: 'none', textAlign: 'center', padding: '4px 0', font: "500 12.5px 'Golos Text',sans-serif", color: 'var(--muted)' }}>Загрузка…</div>
        )}
        {state.projects.length === 0 && (
          <div style={{ marginTop: 52, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 14, padding: '0 30px' }}>
            <div style={{ width: 72, height: 72, borderRadius: 24, background: 'var(--surface-2)', display: 'grid', placeItems: 'center' }}>
              <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="var(--ink-35)" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={svgBase}><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.6 10.8c.5.4.9 1 1 1.7l.1.5h5l.1-.5c.1-.7.5-1.3 1-1.7A6 6 0 0 0 12 3Z" /></svg>
            </div>
            <div style={{ font: "700 21px/1.15 'Wix Madefor Display',sans-serif", letterSpacing: '-.03em' }}>Пока пусто</div>
            <div style={{ font: "400 13.5px/1.5 'Golos Text',sans-serif", color: 'var(--muted)' }}>Опубликуй проект — и собери команду среди своих на кампусе.</div>
            <button onClick={() => setCreateOpen(true)} style={{ minHeight: 46, padding: '0 18px', border: 0, borderRadius: 14, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "600 14px 'Golos Text',sans-serif" }}>Создать проект</button>
          </div>
        )}
      </PullToRefresh>

      <button onClick={() => setCreateOpen(true)} style={{ position: 'absolute', right: 18, bottom: 18, zIndex: 4, height: 52, padding: '0 20px 0 16px', border: 0, borderRadius: 17, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 15px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 10px 26px var(--shadow-strong)' }}>
        <IconPlus stroke="var(--on-strong)" />Проект
      </button>

      {createOpen && <CreateOverlay store={store} onClose={() => setCreateOpen(false)} />}
      {state.projectDetail && <DetailOverlay store={store} />}
      {state.projFiltersOpen && <FiltersSheet store={store} />}
    </div>
  );
}
