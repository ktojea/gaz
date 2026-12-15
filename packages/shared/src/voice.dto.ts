import { z } from 'zod';

/** Роль участника беседки (SPEC-VOICE-01 SR-35). */
export const VoiceRoleSchema = z.enum(['HOST', 'SPEAKER', 'LISTENER']);
export type VoiceRole = z.infer<typeof VoiceRoleSchema>;

/** Жизненный цикл беседки (SR-39). */
export const VoiceLiveStatusSchema = z.enum(['SCHEDULED', 'LIVE', 'ENDED']);
export type VoiceLiveStatus = z.infer<typeof VoiceLiveStatusSchema>;

/**
 * Ответ на выдачу LiveKit access-token (SR-36).
 * `canPublish` дублирует grant в токене для удобства клиента (listener → false).
 */
export interface VoiceTokenResponse {
  url: string;
  token: string;
  room: string;
  role: VoiceRole;
  canPublish: boolean;
}

/** Поднять/опустить руку (SR-35), listener. */
export const VoiceHandSchema = z.object({ raised: z.boolean() });
export type VoiceHandInput = z.infer<typeof VoiceHandSchema>;

/** Хост выдаёт/забирает право говорить (SR-35). */
export const VoiceGrantSchema = z.object({
  profileId: z.number().int().positive(),
  speaker: z.boolean(),
});
export type VoiceGrantInput = z.infer<typeof VoiceGrantSchema>;

/** Хост-модерация: заглушить или удалить участника (SR-37/41). */
export const VoiceModerateSchema = z.object({
  profileId: z.number().int().positive(),
  action: z.enum(['mute', 'remove']),
});
export type VoiceModerateInput = z.infer<typeof VoiceModerateSchema>;

/** Телеметрия соединения беседки (мониторинг реконнектов). */
export const VoiceTelemetrySchema = z.object({
  event: z.enum(['reconnecting', 'reconnected', 'disconnected', 'quality_poor', 'quality_lost']),
  reason: z.string().trim().max(48).optional(),
  quality: z.string().trim().max(16).optional(),
});
export type VoiceTelemetryInput = z.infer<typeof VoiceTelemetrySchema>;

/** Участник беседки в проекции комнаты/детальной карточки. */
export interface VoiceParticipant {
  profileId: number;
  name: string;
  username: string | null;
  photoUrl: string | null;
  role: VoiceRole;
  handRaised: boolean;
}
