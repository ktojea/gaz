import { z } from 'zod';

// Достижения (SPEC-ACH-01): кастомные, до 10 на профиль. Иконка — ключ из закрытого
// набора (без эмодзи, рендер SVG-компонентами на клиенте). Набор расширяется добавлением
// ключей — обратная совместимость сохраняется.
export const AchievementIconEnum = z.enum([
  'trophy', 'medal', 'star', 'crown', 'fire', 'target', 'rocket', 'bulb', 'flag', 'sparkle',
  'code', 'brush', 'pen', 'book', 'graduation', 'mic', 'camera', 'music', 'ball', 'chess',
  'flask', 'briefcase', 'handshake', 'heart',
]);
export type AchievementIcon = z.infer<typeof AchievementIconEnum>;
/** Массив допустимых ключей иконок (для рендера сетки выбора на клиенте). */
export const ACHIEVEMENT_ICONS = AchievementIconEnum.options;

/** Одно достижение: иконка + текст (обяз.) + описание (необяз., раскрывается по тапу). */
export const AchievementItemSchema = z.object({
  icon: AchievementIconEnum,
  title: z.string().trim().min(1, 'Впиши текст достижения').max(60, 'Не длиннее 60 символов'),
  description: z.string().trim().max(300, 'Не длиннее 300 символов').optional(),
});
export type AchievementItemInput = z.infer<typeof AchievementItemSchema>;

/** Атомарная замена всего списка достижений (add/edit/delete/reorder одним PUT). */
export const AchievementsWriteSchema = z.object({
  items: z.array(AchievementItemSchema).max(10, 'Не больше 10 достижений'),
});
export type AchievementsWriteInput = z.infer<typeof AchievementsWriteSchema>;

/** Публичная проекция достижения (в карточке и в /me/achievements). */
export interface AchievementView {
  icon: AchievementIcon;
  title: string;
  description: string | null;
  position: number;
}
