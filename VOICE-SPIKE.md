# Беседка — Ф0-спайк (gate №1): микрофон + LiveKit в Telegram-webview

Цель одного вечера: доказать, что **захват микрофона и двусторонний звук через LiveKit работают
внутри реального Telegram Mini App на iOS И Android**. Зелёный результат → делаем Ф1 (модель,
REST, экран, self-host в prod-стеке). Красный → фолбэк из SPEC-VOICE-01 §10.

Что уже в репозитории (готово):
- `docker/livekit/livekit.yaml` + `docker-compose.livekit.yml` — self-host LiveKit (host-сеть, встроенный TURN).
- Бэк: `apps/api/src/voice/` — `POST /api/v1/voice/spike-token` (LiveKit-токен по initData) + `POST /api/v1/voice/webhook` (no-op на Ф0). Env: `LIVEKIT_URL/API_KEY/API_SECRET`.
- Фронт: экран `VoiceSpike` — кнопка «🎙 Проверить связь (Ф0-спайк)» в разделе Активности → Беседка. Реальный `getUserMedia` + LiveKit.

---

## Шаги (делает владелец — это его VPS/DNS/устройства)

### 1. DNS
A-запись `rtc.myzgin.tech` → `153.80.242.59`. Дождаться распространения (`dig rtc.myzgin.tech`).

### 2. Ключи LiveKit (секреты — не в git)
```bash
KEY=$(openssl rand -hex 8); SECRET=$(openssl rand -hex 32)
echo "LIVEKIT_API_KEY=$KEY"; echo "LIVEKIT_API_SECRET=$SECRET"
```
Добавить в `/opt/gaz/.env` (на VPS): `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, и
`LIVEKIT_URL=wss://rtc.myzgin.tech`.

### 3. TLS для rtc-поддомена (системный nginx + certbot)
```bash
certbot --nginx -d rtc.myzgin.tech
```
nginx-site `rtc.myzgin.tech`: проксировать WSS на LiveKit (:7880):
```nginx
location / {
  proxy_pass http://127.0.0.1:7880;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_read_timeout 3600s;
}
```

### 4. Firewall (открыть на VPS)
- **UDP** `7882`, `50000-50100` (медиа), `3478` (TURN) — критично для звука.
- **TCP** `7881` (RTC-fallback), `5349` (TURN/TLS). 443 уже открыт (nginx).
- `7880` — только localhost (за nginx), наружу НЕ открывать.

### 5. Деплой
```bash
# из репозитория (как обычный цикл): rsync в /opt/gaz, затем на VPS:
docker compose -f docker-compose.livekit.yml up -d          # LiveKit
docker compose -f docker-compose.prod.yml build api web && docker compose -f docker-compose.prod.yml up -d
docker logs -f gaz-livekit-1     # проверить, что стартовал без ошибок ключей/TLS
```

### 6. Тест (сам гейт)
Открыть gaz в Telegram на **iOS** и **Android** (два устройства/аккаунта) → **Активности → Беседка →
«🎙 Проверить связь» → «Начать проверку»** на обоих. Разрешить микрофон.

**Критерии зелёного (все должны выполниться):**
- [ ] запрос доступа к микрофону появляется и принимается (оба устройства);
- [ ] «На связи · ещё 1 в комнате» на обоих;
- [ ] звук идёт в обе стороны (говоришь на одном — слышно на другом);
- [ ] сворачивание/разворачивание Telegram и потеря сети → авто-реконнект восстанавливает звук.

Особое внимание: **iOS** (известный баг захвата медиа в webview) и **Android** (повторные диалоги
разрешений). Если хоть один — красный → §10 SPEC (внешний браузер / нативный голосовой чат TG).

---

## Заметки/риски
- **TURN TLS** — самая хрупкая часть self-host. Если звук не идёт на мобильном интернете (а на
  Wi-Fi идёт) — почти всегда TURN/UDP: проверить открытые UDP-порты и `use_external_ip`.
- Токен спайка живёт 15 мин, комната фиксированная `gaz-spike`, все могут говорить (роли — в Ф1).
- Экран спайка временный (кнопка с пунктиром) — уберём после гейта.
- `LIVEKIT_*` пустые → эндпоинт вернёт 503 «ещё не подключены» (безопасная деградация).
