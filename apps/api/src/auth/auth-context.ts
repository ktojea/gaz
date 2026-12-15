import type { Role } from '@gaz/shared';

/** Данные пользователя из Telegram initData (проверенные). */
export interface TelegramIdentity {
  id: number;
  username?: string;
  firstName?: string;
  lastName?: string;
  photoUrl?: string;
  /** start_param из deep-link (реферальная метка, напр. "ref42"). */
  startParam?: string;
}

/** Контекст запроса, который кладёт TmaAuthGuard в request.auth. */
export interface AuthContext {
  telegram: TelegramIdentity;
  role: Role;
  /** id профиля в нашей БД (null у гостя). */
  profileId: number | null;
  /** true, если профиль забанен. */
  banned: boolean;
}

// Расширение Express Request
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}
