// Всплывашка «новые симпатии» при заходе (дизайн 8a). Показывается один раз на одних
// и тех же людях — логика дедупа в сторе (seenLikeIds). Ведёт в разбор по одному.
import type { Store } from '../state/store';
import type { Person } from '../data/mock';
import { HoverButton } from '../components/Hoverable';
import { IconClose, IconChevron } from '../components/icons';

function count(n: number): [string, string] {
  const w = n === 1 ? 'симпатия' : n < 5 ? 'симпатии' : 'симпатий';
  const wait = n === 1 ? 'ждёт' : 'ждут';
  return [w, wait];
}

function Stack({ people }: { people: Person[] }) {
  const shown = people.slice(0, 3);
  return (
    <div style={{ display: 'flex', flex: 'none' }}>
      {shown.map((p, i) => (
        <div
          key={p.id}
          style={{ width: 36, height: 36, borderRadius: 12, marginLeft: i === 0 ? 0 : -11, overflow: 'hidden', background: 'repeating-linear-gradient(135deg,rgba(255,255,255,.22) 0 3px,rgba(255,255,255,.07) 3px 7px)', border: '2px solid var(--ink)', display: 'grid', placeItems: 'center', font: "700 13px 'Wix Madefor Display',sans-serif", color: 'rgba(255,255,255,.6)' }}
        >
          {p.photoUrl ? <img src={p.photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : p.name.charAt(0)}
        </div>
      ))}
    </div>
  );
}

export function LikesPopup({ store }: { store: Store }) {
  const people = store.state.likesPopup;
  if (!people || people.length === 0) return null;
  const n = people.length;
  const [w, wait] = count(n);
  const names = people.slice(0, 3).map((p) => p.name).join(', ');
  const mutual = store.state.matchesPeople.length;

  const sub =
    mutual > 0
      ? `${mutual === 1 ? 'Одна уже взаимная' : mutual + ' уже взаимных'} — можно писать хоть сейчас.`
      : n === 1
      ? 'Кто-то ответил тебе симпатией — загляни, вдруг это твой человек.'
      : 'Загляни — вдруг среди них тот, кого ты ищешь.';

  return (
    <div
      onClick={store.dismissLikesPopup}
      style={{ position: 'absolute', inset: 0, zIndex: 30, background: 'var(--overlay-strong)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 20px' }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', maxWidth: 360, padding: '26px 22px 22px', borderRadius: 28, background: 'var(--ink)', color: '#fff', position: 'relative', animation: 'pop .28s cubic-bezier(.22,1,.36,1) both' }}
      >
        <HoverButton
          onClick={store.dismissLikesPopup}
          style={{ position: 'absolute', top: 16, right: 16, width: 32, height: 32, border: 0, borderRadius: 11, background: 'rgba(255,255,255,.12)', display: 'grid', placeItems: 'center' }}
          hover={{ background: 'rgba(255,255,255,.2)' }}
        >
          <IconClose size={15} stroke="rgba(255,255,255,.6)" />
        </HoverButton>

        <div style={{ font: "600 10.5px/1 'Golos Text',sans-serif", letterSpacing: '.16em', textTransform: 'uppercase', color: 'var(--accent)' }}>новые симпатии</div>

        <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ font: "800 92px/0.7 'Wix Madefor Display',sans-serif", letterSpacing: '-.07em', color: 'var(--accent)', display: 'flex', alignItems: 'center' }}>{n}</div>
          <div style={{ font: "800 32px/0.95 'Wix Madefor Display',sans-serif", letterSpacing: '-.05em' }}>{w}<br />{wait} тебя</div>
        </div>

        <div style={{ marginTop: 16, font: "400 14.5px/1.5 'Golos Text',sans-serif", color: 'rgba(255,255,255,.6)', textWrap: 'pretty' }}>{sub}</div>

        <div style={{ marginTop: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Stack people={people} />
          <span style={{ font: "500 12.5px 'Golos Text',sans-serif", color: 'rgba(255,255,255,.5)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{names}</span>
        </div>

        <HoverButton
          onClick={store.openLikesFromPopup}
          style={{ marginTop: 20, width: '100%', height: 56, border: 0, borderRadius: 18, background: 'var(--accent)', color: 'var(--on-accent)', font: "700 16.5px 'Golos Text',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          hover={{ background: 'var(--accent-strong)' }}
        >
          Перейти в симпатии
          <IconChevron size={18} stroke="var(--on-accent)" />
        </HoverButton>
      </div>
    </div>
  );
}
