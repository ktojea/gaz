import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url(),
  // Токен бота живёт только на сервере (НФТ-006). В dev может быть пустым —
  // тогда проверка initData вернёт 401 (см. auth/init-data.ts).
  TELEGRAM_BOT_TOKEN: z.string().default(''),
  INITDATA_TTL_SECONDS: z.coerce.number().int().positive().default(86_400),
  // Токен админ-панели метрик (x-admin-token). Пустой → панель закрыта для всех.
  ADMIN_TOKEN: z.string().default(''),
  // Токен только для просмотра (гостевой доступ проверяющего): агрегаты панели
  // (metrics/system/voice-telemetry, только GET). Пустой → гостевого доступа нет.
  ADMIN_VIEWER_TOKEN: z.string().default(''),
  // Telegram chat id админа для алертов (обращения о проблемах). Пустой → алерты не шлются.
  ADMIN_CHAT_ID: z.string().default(''),
  // Секрет вебхука Telegram (заголовок X-Telegram-Bot-Api-Secret-Token). Пустой → проверка отключена.
  TELEGRAM_WEBHOOK_SECRET: z.string().default(''),
  // URL мини-аппы для кнопки в /start.
  WEBAPP_URL: z.string().default('https://gaz.myzgin.tech'),
  // Username бота для диплинков в мини-апп (t.me/<bot>?startapp=u<id>). Без ведущего @.
  BOT_USERNAME: z.string().default('gaz_hse_bot'),
  // LiveKit (беседка, SPEC-VOICE-01). Пустые → voice-токены не выдаются (503). Секреты вне git.
  LIVEKIT_URL: z.string().default(''), // wss://rtc.gaz.myzgin.tech
  LIVEKIT_API_KEY: z.string().default(''),
  LIVEKIT_API_SECRET: z.string().default(''),
});

export type Env = z.infer<typeof EnvSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = EnvSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Некорректная конфигурация окружения: ${parsed.error.message}`);
  }
  return parsed.data;
}
