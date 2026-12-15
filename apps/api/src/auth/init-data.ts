import { createHmac } from 'node:crypto';
import type { TelegramIdentity } from './auth-context';

export interface InitDataResult {
  ok: boolean;
  identity?: TelegramIdentity;
  reason?: 'missing' | 'bad_signature' | 'expired' | 'malformed';
}

/**
 * Проверка Telegram Mini App initData (SR-01, SPEC-API §Модель авторизации).
 * Алгоритм Telegram:
 *   secret = HMAC_SHA256(key="WebAppData", msg=botToken)
 *   hash   = HMAC_SHA256(key=secret, msg=data_check_string)  // hex
 * data_check_string — пары "key=value", отсортированные по key, кроме hash, через '\n'.
 * Дополнительно проверяется срок годности auth_date относительно ttlSeconds.
 */
export function verifyInitData(
  rawInitData: string | undefined,
  botToken: string,
  ttlSeconds: number,
  now: number = Date.now(),
): InitDataResult {
  if (!rawInitData) return { ok: false, reason: 'missing' };
  if (!botToken) return { ok: false, reason: 'bad_signature' };

  const params = new URLSearchParams(rawInitData);
  const hash = params.get('hash');
  if (!hash) return { ok: false, reason: 'malformed' };

  const pairs: string[] = [];
  params.forEach((value, key) => {
    if (key !== 'hash') pairs.push(`${key}=${value}`);
  });
  pairs.sort();
  const dataCheckString = pairs.join('\n');

  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const computed = createHmac('sha256', secret).update(dataCheckString).digest('hex');
  if (computed !== hash) return { ok: false, reason: 'bad_signature' };

  const authDate = Number(params.get('auth_date'));
  if (!Number.isFinite(authDate)) return { ok: false, reason: 'malformed' };
  if (now / 1000 - authDate > ttlSeconds) return { ok: false, reason: 'expired' };

  const userRaw = params.get('user');
  if (!userRaw) return { ok: false, reason: 'malformed' };
  try {
    const u = JSON.parse(userRaw) as {
      id: number;
      username?: string;
      first_name?: string;
      last_name?: string;
      photo_url?: string;
    };
    return {
      ok: true,
      identity: {
        id: u.id,
        username: u.username,
        firstName: u.first_name,
        lastName: u.last_name,
        photoUrl: u.photo_url,
        // start_param из deep-link (реферальная метка ref<id>); может отсутствовать.
        startParam: params.get('start_param') ?? undefined,
      },
    };
  } catch {
    return { ok: false, reason: 'malformed' };
  }
}
