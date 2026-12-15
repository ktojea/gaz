import { z } from 'zod';

/** Курс — единый enum (решение плана §1: числовые курсы + GRADUATE). */
export const CourseSchema = z.enum([
  'COURSE_1',
  'COURSE_2',
  'COURSE_3',
  'COURSE_4',
  'COURSE_5',
  'COURSE_6',
  'GRADUATE',
]);
export type Course = z.infer<typeof CourseSchema>;

export const ProfileStatusSchema = z.enum(['ACTIVE', 'HIDDEN', 'BANNED']);
export type ProfileStatus = z.infer<typeof ProfileStatusSchema>;

/**
 * Уровень образования — таксономия продукта (UI), заменившая «1–6 курс».
 * Хранится строкой; значения — ярлыки онбординга.
 */
export const EducationLevelSchema = z.enum([
  'бакалавриат',
  'специалитет',
  'магистратура',
  'аспирантура',
]);
export type EducationLevel = z.infer<typeof EducationLevelSchema>;

/** Пол — таксономия продукта (UI-ярлыки). */
export const GenderSchema = z.enum(['мужской', 'женский']);
export type Gender = z.infer<typeof GenderSchema>;

/** «Работа / статус» — свободный ярлык онбординга (одиночный выбор). */
export const JobStatusSchema = z.enum([
  'Учусь',
  'В поиске',
  'Стажируюсь',
  'Работаю',
  'Фриланс',
  'Своё дело',
]);
export type JobStatus = z.infer<typeof JobStatusSchema>;

export const ReactionTypeSchema = z.enum(['LIKE', 'SKIP']);
export type ReactionType = z.infer<typeof ReactionTypeSchema>;

export const RoleSchema = z.enum(['guest', 'student']);
export type Role = z.infer<typeof RoleSchema>;
