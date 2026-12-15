# syntax=docker/dockerfile:1

# --- build: install всего воркспейса + сборка shared/api + prisma client ---
FROM node:22-alpine AS build
WORKDIR /app
# openssl — prisma; python3/make/g++ — опциональная нативная сборка ssh2 (транзитив dockerode).
RUN apk add --no-cache openssl python3 make g++
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm db:generate \
 && pnpm --filter @gaz/shared build \
 && pnpm --filter @gaz/api build

# --- dev: hot reload (для docker-compose.yml) ---
FROM node:22-alpine AS dev
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install && pnpm db:generate && pnpm --filter @gaz/shared build
EXPOSE 3000
CMD ["sh", "-c", "pnpm --filter @gaz/shared build && npx prisma db push --skip-generate && pnpm --filter @gaz/api start:dev"]

# --- prod: минимальный рантайм ---
FROM node:22-alpine AS prod
WORKDIR /app
ENV NODE_ENV=production
# openssl — prisma; postgresql-client — pg_dump для бэкапа БД из админки.
RUN apk add --no-cache openssl postgresql-client
RUN corepack enable
# Копируем весь workspace из build — сохраняются pnpm-симлинки node_modules пакетов.
COPY --from=build /app ./
EXPOSE 3000
# Схема применяется через db push (миграций пока нет), затем старт.
CMD ["sh", "-c", "npx prisma db push --skip-generate && node apps/api/dist/main.js"]
