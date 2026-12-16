// Мэтч (оверлей, анимации pop/fu). Взаимная симпатия + «Написать в Telegram».
import type { CSSProperties } from 'react';
import type { Store } from '../state/store';
import { cardOf, meCardOf } from '../state/selectors';

const avatar: CSSProperties = {
  width: 88,
  height: 88,
  borderRadius: 29,
  overflow: 'hidden',
  background: 'repeating-linear-gradient(135deg,rgba(16,16,20,.16) 0 3px,rgba(16,16,20,.05) 3px 7px)',
  display: 'grid',
  placeItems: 'center',
  font: "700 30px 'Wix Madefor Display',sans-serif",
  color: 'rgba(16,16,20,.5)',
  border: '2px solid var(--accent)',
};

// Аватар: фото если есть, иначе инициал.
function Avatar({ initial, photoUrl, style }: { initial: string; photoUrl?: string; style: CSSProperties }) {
  return (
    <div style={style}>
      {photoUrl ? (
        <img src={photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      ) : (
        initial
      )}
    </div>
  );
}

export function MatchOverlay({ store }: { store: Store }) {
  const { state, closeMatch, writeMatch } = store;
  if (!state.match) return null;
  const meCard = meCardOf(state.me);
  const matchP = cardOf(state.match, state.me);

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 9, background: 'var(--accent)', color: '#101014', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 26px', textAlign: 'center', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', position: 'relative', height: 96 }}>
        <Avatar initial={meCard.initial} photoUrl={meCard.photoUrl} style={{ ...avatar, animation: 'pop .4s ease-out both' }} />
        <Avatar initial={matchP.initial} photoUrl={matchP.photoUrl} style={{ ...avatar, marginLeft: -18, animation: 'pop .4s .08s ease-out both' }} />
      </div>
      <div style={{ font: "800 46px/0.92 'Wix Madefor Display',sans-serif", letterSpacing: '-.05em', animation: 'fu .35s .1s ease-out both' }}>ВЗАИМНО</div>
      <div style={{ font: "500 15px/1.45 'Golos Text',sans-serif", maxWidth: 270, animation: 'fu .35s .16s ease-out both' }}>
        {matchP.name} тоже лайкнул тебя. {matchP.matchLine}
      </div>
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 9, marginTop: 6, animation: 'fu .35s .22s ease-out both' }}>
        <button onClick={writeMatch} style={{ width: '100%', height: 54, border: 0, borderRadius: 17, background: '#101014', color: '#fff', font: "700 16px 'Golos Text',sans-serif" }}>
          Написать в Telegram
        </button>
        <div style={{ font: "500 12px/1.4 'Golos Text',sans-serif", color: 'rgba(16,16,20,.65)', margin: '-4px 0 2px' }}>
          С чего начать: напиши, что зацепило в анкете
        </div>
        <button onClick={closeMatch} style={{ width: '100%', height: 48, border: 0, borderRadius: 15, background: 'rgba(16,16,20,.1)', font: "600 14px 'Golos Text',sans-serif" }}>
          Потом — сохранится в «Взаимных»
        </button>
      </div>
    </div>
  );
}
