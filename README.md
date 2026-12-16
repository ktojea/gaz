# gaz — Telegram Mini App для нетворкинга студентов

Знакомства и нетворк студентов внутри Telegram: анкета, лента по вузам и направлениям,
симпатии, мэтчи с уведомлениями в боте, чат по взаимной симпатии, голосовые комнаты,
достижения и панель метрик для владельца. Работает в проде: https://gaz.myzgin.tech
(бот: [@gaz_hse_bot](https://t.me/gaz_hse_bot)).

## Структура

```
gaz/
├─ apps/
│  ├─ api/                     # NestJS + Prisma: REST API, админ-панель, webhook бота
│  └─ web/                     # React Mini App (Vite, Telegram WebApp SDK)
├─ packages/
│  └─ shared/                  # общие zod-схемы и типы DTO (api + web)
├─ prisma/                     # schema.prisma + seed (вузы и направления)
├─ docker/                     # Dockerfile'ы (api, web, livekit)
├─ docs/                       # презентации проекта
├─ docker-compose.yml          # локальный стенд: db + api + web
├─ docker-compose.prod.yml     # прод: db + api + web
└─ docker-compose.livekit.yml  # LiveKit для голосовых комнат
```

## Что внутри

- **Аутентификация**: проверка подписи Telegram `initData` (HMAC-SHA256, `Authorization: tma`),
  guards онбординга, TTL сессии. Юнит-тесты на позитив и подделку подписи.
- **Онбординг и профиль**: пошаговое заполнение, поиск своего вуза и направления (заявка на
  добавление, если вуза нет), скрытие профиля.
- **Каталог**: лента карточек с фильтрами по вузу и направлению, счётчик «открывали профиль».
- **Симпатии**: реакции LIKE/SKIP, взаимный лайк → мэтч + уведомления обоим в бот,
  экран «Симпатии», чат по мэтчу.
- **Голосовые комнаты**: запланированные аудиовстречи на LiveKit (self-host).
- **Достижения**: кастомные ачивки в профиле.
- **Админ-панель** (`/api/v1/admin/dashboard`): воронка (открыли → профиль → лайки → мэтчи →
  чат), аудитория, мониторинг сервера, логи ошибок, дожим-рассылки. Два уровня доступа:
  полный `ADMIN_TOKEN` и гостевой `ADMIN_VIEWER_TOKEN` «только просмотр агрегатов».

## Запуск (Docker)

```bash
cp .env.example .env          # заполнить TELEGRAM_BOT_TOKEN
docker compose up --build     # поднимет db + api, применит миграции
# API: http://localhost:3000/api/v1   ·  Swagger: /api/v1/docs
```

## Запуск локально (без Docker)

```bash
pnpm install
pnpm shared:build
pnpm db:generate
pnpm db:migrate               # нужен запущенный Postgres
pnpm db:seed
pnpm api:dev
```

## Тесты

```bash
pnpm --filter @gaz/api test   # юнит-тесты сервисов (auth, каталог, реакции, админ-guard и др.)
```
