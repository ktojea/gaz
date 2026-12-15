// Кнопки обратной связи в сообщении-дожиме и их callback_data (общее для бота и нотификаций).

export const CB_PROBLEM = 'nb_problem';
export const CB_BORING = 'nb_boring';

// Причины «не интересно» — показываются как кнопки после нажатия «Не интересно».
export const BORING_REASONS: Array<{ data: string; label: string }> = [
  { data: 'nb_r1', label: 'Нет моих людей / пусто' },
  { data: 'nb_r2', label: 'Не понял, зачем это' },
  { data: 'nb_r3', label: 'Просто листаю, не сейчас' },
];

/** Клавиатура двух кнопок обратной связи (проблема / не интересно). */
export function feedbackRow() {
  return [
    { text: '⚠️ Проблема', callback_data: CB_PROBLEM },
    { text: '😐 Не интересно', callback_data: CB_BORING },
  ];
}

/** Клавиатура из причин «не интересно» (по одной в строке). */
export function boringKeyboard() {
  return BORING_REASONS.map((r) => [{ text: r.label, callback_data: r.data }]);
}
