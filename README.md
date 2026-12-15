# gaz — Telegram Mini App для знакомства студентов

Монорепозиторий приложения «gaz». Требования и спецификации — по методологии RENAR
(см. [`tz-studconnect.md`](tz-studconnect.md) и [`studconnect-artifacts/`](studconnect-artifacts/)).

## Структура

```
gaz/
├─ apps/
│  └─ api/          # NestJS + Prisma (реализует SPEC-API-01)
├─ packages/
│  └─ shared/       # общие zod-схемы/типы DTO (для api и будущего web)
├─ prisma/          # schema.prisma (SPEC-DATA-01) + seed
├─ docker/          # api.Dockerfile (multi-stage)
├─ docker-compose.yml
├─ tz-studconnect.md
└─ studconnect-artifacts/   # BR / SR / SPEC / BACKEND-PLAN / INDEX
```

Статус кода — **скелет по BACKEND-PLAN, фазы 0–3**: инфраструктура, модель данных,
аутентификация по `initData` и справочники реализованы; профиль (запись), каталог,
реакции и модерация — заглушки с TODO, указывающими фазу плана.

## Что уже работает
- Каркас NestJS, единая модель ошибок, zod-валидация, throttler, OpenAPI (`/api/v1/docs`), health-пробы.
- Prisma-схема всех сущностей SPEC-DATA-01 + seed (НИУ ВШЭ + направление «ИИ в маркетинге и управлении продуктом»).
- Аутентификация: проверка подписи Telegram `initData` (`src/auth/init-data.ts` + юнит-тесты), `TmaAuthGuard`, `OnboardedGuard`, `GET /api/v1/auth/session`.
- Справочники: `GET /api/v1/directories/*` (только активные записи).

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
pnpm db:migrate               # создаст миграции в чистой БД (нужен запущенный Postgres)
pnpm db:seed
pnpm api:dev
```

## Тесты

```bash
pnpm --filter @gaz/api test   # включает init-data.spec.ts (позитив + негативы SR-01)
```

## Дальше по плану
Реализация фаз 4–10 из [`studconnect-artifacts/BACKEND-PLAN.md`](studconnect-artifacts/BACKEND-PLAN.md):
профиль (запись) → каталог (2 режима + фильтры) → реакции/мэтчи → модерация →
сквозные механизмы → приёмка (TC) → прод-контейнеризация.
