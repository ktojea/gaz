// Полноэкранный просмотр фото/аватара. Самодостаточный компонент: локальный useState,
// без изменения глобального состояния. Открывается через кнопку-аватар (см. AvatarButton).
// Если есть photoUrl — показываем картинку, иначе увеличенный плейсхолдер с инициалом.
import { useState, type CSSProperties, type ReactNode } from 'react';
import { IconClose } from './icons';

function Viewer({ initial, photoUrl, onClose }: { initial: string; photoUrl?: string; onClose: () => void }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(8,8,10,.92)',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        animation: 'fu .16s ease-out both',
      }}
    >
      <button
        onClick={onClose}
        aria-label="Закрыть"
        style={{
          position: 'absolute',
          top: 18,
          right: 18,
          width: 44,
          height: 44,
          border: 0,
          borderRadius: 14,
          background: 'rgba(255,255,255,.14)',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
        }}
      >
        <IconClose size={22} stroke="rgba(255,255,255,.9)" />
      </button>
      {photoUrl ? (
        <img
          src={photoUrl}
          alt=""
          onClick={(e) => e.stopPropagation()}
          style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 20, objectFit: 'contain' }}
        />
      ) : (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            width: 'min(70vw, 320px)',
            height: 'min(70vw, 320px)',
            borderRadius: 40,
            background: 'repeating-linear-gradient(135deg,rgba(255,255,255,.14) 0 4px,rgba(255,255,255,.05) 4px 9px)',
            display: 'grid',
            placeItems: 'center',
            font: "800 120px 'Wix Madefor Display',sans-serif",
            color: 'rgba(255,255,255,.75)',
          }}
        >
          {initial}
        </div>
      )}
    </div>
  );
}

// Кнопка-обёртка для аватара: делает его кликабельным и открывает полноэкранный вьюер.
export function AvatarButton({
  initial,
  photoUrl,
  style,
  children,
}: {
  initial: string;
  photoUrl?: string;
  style: CSSProperties;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  // Если картинка не загрузилась (битый URL / нет доступа) — откатываемся на инициал.
  const [broken, setBroken] = useState(false);
  const showImg = !!photoUrl && !broken;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        style={{ border: 0, padding: 0, background: 'transparent', cursor: 'pointer', overflow: 'hidden', ...style }}
      >
        {showImg ? (
          <img
            src={photoUrl}
            alt=""
            onError={() => setBroken(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', borderRadius: 'inherit' }}
          />
        ) : (
          children
        )}
      </button>
      {open && <Viewer initial={initial} photoUrl={showImg ? photoUrl : undefined} onClose={() => setOpen(false)} />}
    </>
  );
}
