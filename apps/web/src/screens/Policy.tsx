// Политика обработки персональных данных (152-ФЗ): короткий понятный текст.
// Открывается с велком-экрана (основание обработки — продолжение пользования) и из профиля
// (требование свободного доступа). Не юр-заключение — финальные формулировки за юристом,
// оператор/контакт подставить реальные.
import { useState } from 'react';
import { HoverButton } from '../components/Hoverable';

// Блоки политики. Держим коротко и по делу — без канцелярита.
const BLOCKS: { h: string; p: string }[] = [
  {
    h: 'Что мы храним',
    p: 'Только то, что ты сам указал: имя и аватар из Telegram, username, вуз, факультет, направление и кампус, уровень образования, пол и возраст, интересы и навыки, «что ищу» и «чем помогу», пару слов о себе и ссылки.',
  },
  {
    h: 'Зачем',
    p: 'Чтобы показывать твою карточку другим студентам и находить, где ваши интересы сходятся. Больше ни для чего — мы не продаём и не передаём данные третьим лицам и не используем их для рекламы.',
  },
  {
    h: 'Кому видно',
    p: 'Твою анкету видят другие пользователи gaz — в этом весь смысл сервиса. Связь идёт напрямую в Telegram; номер телефона мы не собираем и не показываем.',
  },
  {
    h: 'Основание',
    p: 'Продолжая пользоваться gaz, ты соглашаешься на обработку этих данных ради работы сервиса. Согласие можно отозвать в любой момент — удалив профиль.',
  },
  {
    h: 'Твои права',
    p: 'Данные можно в любой момент отредактировать в разделе «Профиль». Удалить профиль — здесь, ниже: после удаления мы стираем твою анкету. Вопросы по данным — через бота @gaz_hse_bot.',
  },
];

export function Policy({ onClose, canDelete = false, onDelete }: { onClose: () => void; canDelete?: boolean; onDelete?: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, zIndex: 30, background: 'var(--overlay)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ maxHeight: '86%', display: 'flex', flexDirection: 'column', background: 'var(--surface)', borderRadius: '26px 26px 0 0', animation: 'sheet .22s cubic-bezier(.22,1,.36,1) both', overflow: 'hidden' }}>
        <div style={{ flex: 'none', padding: '14px 20px 10px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', paddingBottom: 10 }}><span style={{ width: 40, height: 4, borderRadius: 2, background: 'var(--line-14)' }} /></div>
          <div style={{ font: "800 24px/1 'Wix Madefor Display',sans-serif", letterSpacing: '-.04em' }}>Обработка данных</div>
          <div style={{ marginTop: 8, font: "400 13.5px/1.5 'Golos Text',sans-serif", color: 'var(--muted)' }}>Коротко и честно — что происходит с тем, что ты заполнил.</div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '4px 20px 8px', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {BLOCKS.map((b) => (
            <div key={b.h} style={{ padding: 16, background: 'var(--surface-2)', borderRadius: 18 }}>
              <div style={{ font: "700 15px 'Golos Text',sans-serif" }}>{b.h}</div>
              <div style={{ marginTop: 7, font: "400 13.5px/1.5 'Golos Text',sans-serif", color: 'var(--ink-90)' }}>{b.p}</div>
            </div>
          ))}

          {canDelete && onDelete && (
            confirm ? (
              <div style={{ padding: 16, background: 'var(--surface-2)', borderRadius: 18, border: '1px solid var(--danger)' }}>
                <div style={{ font: "700 14.5px 'Golos Text',sans-serif", color: 'var(--danger)' }}>Удалить профиль и данные?</div>
                <div style={{ marginTop: 7, font: "400 13px/1.5 'Golos Text',sans-serif", color: 'var(--muted)' }}>Твоя анкета сотрётся, вернёшься в онбординг. Отменить нельзя.</div>
                <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                  <HoverButton onClick={() => setConfirm(false)} style={{ flex: 1, height: 46, border: '1px solid var(--line-14)', borderRadius: 13, background: 'var(--surface)', font: "600 14px 'Golos Text',sans-serif" }} hover={{ borderColor: 'var(--ink)' }}>Отмена</HoverButton>
                  <HoverButton onClick={onDelete} style={{ flex: 1, height: 46, border: 0, borderRadius: 13, background: 'var(--danger)', color: '#fff', font: "700 14px 'Golos Text',sans-serif" }} hover={{ opacity: 0.9 }}>Удалить</HoverButton>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setConfirm(true)}
                style={{ alignSelf: 'center', marginTop: 2, padding: '8px 4px', border: 0, background: 'transparent', cursor: 'pointer', font: "500 13px 'Golos Text',sans-serif", color: 'var(--ink-45)', textDecoration: 'underline', textUnderlineOffset: 3 }}
              >
                Удалить профиль и данные
              </button>
            )
          )}
        </div>

        <div style={{ flex: 'none', padding: '12px 20px 20px', borderTop: '1px solid var(--line-07)' }}>
          <HoverButton onClick={onClose} style={{ width: '100%', height: 52, border: 0, borderRadius: 16, background: 'var(--surface-strong)', color: 'var(--on-strong)', font: "700 16px 'Golos Text',sans-serif" }} hover={{ background: 'var(--surface-strong-hover)' }}>
            Понятно
          </HoverButton>
        </div>
      </div>
    </div>
  );
}
