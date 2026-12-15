# syntax=docker/dockerfile:1

# --- build: статика Vite (VITE_* пекутся на этапе сборки) ---
FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
ARG VITE_API_URL=""
ARG VITE_USE_MOCK="false"
ENV VITE_API_URL=$VITE_API_URL VITE_USE_MOCK=$VITE_USE_MOCK
RUN pnpm --filter @gaz/web build

# --- dev: vite --host :5173 (для docker-compose.yml) ---
FROM node:22-alpine AS dev
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install
EXPOSE 5173
CMD ["pnpm", "--filter", "@gaz/web", "dev"]

# --- prod: nginx со статикой + SPA-fallback + прокси /api ---
FROM nginx:1.27-alpine AS prod
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
