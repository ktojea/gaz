/**
 * HTML-дашборд метрик. Токен вводится на странице, хранится в localStorage, шлётся
 * в заголовке x-admin-token. Графики — ApexCharts (CDN). Структура — вкладки:
 * Обзор / Аудитория / Пользователи / Логи.
 */
export const DASHBOARD_HTML = /* html */ `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>gaz · админка</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Wix+Madefor+Display:wght@500;600;700;800&family=Golos+Text:wght@400;500;600;700&display=swap" rel="stylesheet" />
<script src="https://cdn.jsdelivr.net/npm/apexcharts@3.54.1/dist/apexcharts.min.js"></script>
<style>
  :root {
    color-scheme: light;
    --bg:#eceae4; --surface:#fff; --surface-2:#f6f5f1; --strong:#101014; --strong-hover:#000;
    --ink:#101014; --muted:rgba(16,16,20,.5); --ink-70:rgba(16,16,20,.7); --ink-45:rgba(16,16,20,.45);
    --on-strong:#fff; --on-accent:#101014;
    --accent:oklch(0.86 0.2 130); --accent-strong:oklch(0.8 0.2 130);
    --accent-badge:oklch(0.94 0.11 130); --accent-border:oklch(0.82 0.18 130);
    --line-16:rgba(16,16,20,.16); --line-12:rgba(16,16,20,.12); --line-10:rgba(16,16,20,.1);
    --line-07:rgba(16,16,20,.07); --line-05:rgba(16,16,20,.05);
    --danger:oklch(0.5 0.2 25);
    --disp:'Wix Madefor Display',system-ui,sans-serif;
    --sans:'Golos Text',system-ui,sans-serif;
  }
  * { box-sizing: border-box; -webkit-tap-highlight-color:transparent; }
  body { margin:0; font:15px/1.45 var(--sans); background:var(--bg); color:var(--ink); -webkit-font-smoothing:antialiased; }
  a { color:var(--ink); }
  input, button, select, textarea { font:inherit; color:var(--ink); }
  input, select { padding:9px 13px; border-radius:12px; border:1px solid var(--line-12); background:var(--surface); }
  input:focus, select:focus, textarea:focus { outline:none; border-color:var(--ink); }
  button { cursor:pointer; padding:9px 15px; border-radius:12px; border:1px solid var(--line-12); background:var(--surface); font-weight:600; transition:border-color .15s, background .15s, color .15s; }
  button:hover { border-color:var(--ink); }
  button.primary { background:var(--strong); border-color:var(--strong); color:var(--on-strong); }
  button.primary:hover { background:var(--strong-hover); }
  button.ghost { background:transparent; }

  /* Липкая шапка + вкладки */
  .appbar { position:sticky; top:0; z-index:20; background:rgba(236,234,228,.82); backdrop-filter:blur(12px); border-bottom:1px solid var(--line-10); }
  .topbar { display:flex; gap:10px; align-items:center; padding:13px 20px; max-width:1120px; margin:0 auto; flex-wrap:wrap; }
  .brand { display:flex; align-items:center; gap:9px; font:800 19px/1 var(--disp); letter-spacing:-.03em; }
  .brand .dot { width:16px; height:16px; border-radius:6px; background:var(--accent); flex:none; }
  .brand .sub { color:var(--muted); font-weight:600; letter-spacing:0; }
  .spacer { flex:1; }
  .updated { color:var(--muted); font-size:12.5px; white-space:nowrap; }
  .iconbtn { width:40px; height:40px; padding:0; display:grid; place-items:center; font-size:17px; }
  .tabs { display:flex; gap:6px; overflow-x:auto; padding:0 16px 10px; max-width:1120px; margin:0 auto; scrollbar-width:none; }
  .tabs::-webkit-scrollbar { display:none; }
  .tab { padding:9px 16px; border-radius:13px; border:1px solid transparent; background:transparent; color:var(--muted); font-weight:600; white-space:nowrap; }
  .tab:hover { color:var(--ink); }
  .tab.on { color:var(--on-strong); background:var(--strong); border-color:var(--strong); }

  main { padding:22px 20px 64px; max-width:1120px; margin:0 auto; }
  .status { color:var(--muted); padding:64px 0; text-align:center; }

  .sec-head { margin:8px 0 16px; }
  .sec-head h2 { font:800 24px/1.05 var(--disp); color:var(--ink); letter-spacing:-.03em; margin:0; }
  .sec-head p { color:var(--muted); font-size:13.5px; margin:6px 0 0; }
  h3 { font:600 12px/1 var(--sans); color:var(--muted); text-transform:uppercase; letter-spacing:.06em; margin:26px 0 11px; }

  .muted { color:var(--muted); font-size:13px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(160px,1fr)); gap:12px; margin:0 0 8px; }
  .card { background:var(--surface); border:1px solid var(--line-10); border-radius:18px; padding:16px 17px; }
  .card .label { color:var(--muted); font-size:11.5px; text-transform:uppercase; letter-spacing:.05em; font-weight:600; }
  .card .val { font:800 28px/1 var(--disp); margin-top:9px; letter-spacing:-.03em; }
  .card .sub { color:var(--muted); font-size:12px; margin-top:5px; }
  .card.hl { background:var(--accent-badge); border-color:var(--accent-border); }

  .panel { background:var(--surface); border:1px solid var(--line-10); border-radius:20px; padding:15px 17px; }
  .cols { display:grid; grid-template-columns:1.4fr 1fr; gap:14px; }
  @media(max-width:820px){ .cols{ grid-template-columns:1fr; } }

  .tablewrap { border:1px solid var(--line-10); border-radius:18px; overflow:auto; background:var(--surface); }
  table { width:100%; border-collapse:collapse; min-width:520px; }
  td, th { text-align:left; padding:11px 14px; border-bottom:1px solid var(--line-07); white-space:nowrap; }
  tbody tr:last-child td { border-bottom:0; }
  tbody tr:hover td { background:var(--surface-2); }
  th { color:var(--muted); font-weight:600; font-size:11px; text-transform:uppercase; letter-spacing:.04em; background:var(--surface-2); position:sticky; top:0; }
  .err { color:var(--danger); }

  .log { display:flex; align-items:center; gap:9px; padding:10px 6px; border-bottom:1px solid var(--line-07); font-size:13.5px; }
  .log:last-child { border-bottom:0; }
  .log .dot { width:8px; height:8px; border-radius:50%; flex:none; }
  .log .lw { font-weight:700; }
  .log .lt { margin-left:auto; color:var(--muted); font-size:12px; white-space:nowrap; }
  .logs { max-height:560px; overflow:auto; }
  .elog { display:flex; align-items:flex-start; gap:10px; padding:12px 6px; border-bottom:1px solid var(--line-07); font-size:13px; }
  .elog:last-child { border-bottom:0; }
  .elog .badge { flex:none; font:700 11px/1 ui-monospace,monospace; padding:5px 8px; border-radius:8px; margin-top:1px; }
  .elog .b422 { background:#fbe6b0; color:#7a5300; }
  .elog .b4xx { background:#ece0fb; color:#5b3ba6; }
  .elog .b5xx { background:#fbd9cf; color:#a3341c; }
  .elog .body { min-width:0; flex:1; }
  .elog .msg { font-weight:700; }
  .elog .meta { color:var(--muted); font-size:12px; margin-top:2px; word-break:break-all; }
  .elog .fields { color:#8a5a00; font:12px/1.4 ui-monospace,monospace; margin-top:4px; white-space:pre-wrap; word-break:break-word; }
  .elog .lt { flex:none; color:var(--muted); font-size:12px; white-space:nowrap; }

  .filters { display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap; align-items:center; }
  .filters button.on { background:var(--accent); border-color:var(--accent); color:var(--on-accent); }
  .loadmore { margin-top:12px; }

  /* Кастомный дропдаун под стиль приложения */
  .dd { position:relative; display:inline-block; }
  .dd-btn { display:flex; align-items:center; gap:8px; padding:9px 13px; border:1px solid var(--line-12); border-radius:12px; background:var(--surface); color:var(--ink); font-weight:600; cursor:pointer; white-space:nowrap; }
  .dd-btn:hover { border-color:var(--ink); }
  .dd-caret { color:var(--muted); font-size:10px; margin-left:2px; }
  .dd.open .dd-btn { border-color:var(--ink); }
  .dd-menu { position:absolute; z-index:30; top:calc(100% + 5px); left:0; min-width:100%; background:var(--surface); border:1px solid var(--line-12); border-radius:14px; padding:6px; box-shadow:0 14px 34px rgba(16,16,20,.14); display:none; white-space:nowrap; }
  .dd.open .dd-menu { display:block; }
  .dd-opt { padding:9px 12px; border-radius:10px; cursor:pointer; font-weight:500; font-size:14px; }
  .dd-opt:hover { background:var(--surface-2); }
  .fb-chip { display:inline-flex; align-items:center; gap:6px; padding:6px 11px; border-radius:999px; background:var(--surface-2); border:1px solid var(--line-10); font-size:12.5px; font-weight:600; }

  /* Раздел сообщений: две колонки, шаги, чипы, telegram-превью */
  .msg-grid { display:grid; grid-template-columns:1fr 1fr; gap:16px; align-items:start; }
  @media(max-width:900px){ .msg-grid{ grid-template-columns:1fr; } }
  .step { display:flex; align-items:center; gap:9px; margin:0 0 12px; }
  .step-num { width:23px; height:23px; flex:none; border-radius:50%; background:var(--strong); color:var(--on-strong); font:800 12px/1 var(--disp); display:grid; place-items:center; }
  .step-t { font:800 15px/1 var(--disp); letter-spacing:-.02em; }
  .subpanel { border:1px solid var(--line-10); border-radius:18px; padding:15px; background:var(--surface); display:flex; flex-direction:column; gap:11px; }
  .field { display:flex; flex-direction:column; gap:5px; }
  .field > label { font:600 11.5px/1 var(--sans); color:var(--muted); text-transform:uppercase; letter-spacing:.04em; }
  .tpl-row { display:flex; gap:7px; flex-wrap:wrap; }
  .tpl-chip { padding:7px 12px; border-radius:999px; border:1px solid var(--line-12); background:var(--surface-2); color:var(--ink); font-weight:600; font-size:12.5px; cursor:pointer; }
  .tpl-chip:hover { border-color:var(--ink); }
  .tpl-chip.on { background:var(--accent); border-color:var(--accent); color:var(--on-accent); }
  .tg-wrap { background:var(--bg); border-radius:16px; padding:14px; border:1px solid var(--line-10); }
  .tg-bubble { background:var(--surface); border-radius:16px 16px 16px 5px; padding:11px 13px; box-shadow:0 1px 2px rgba(16,16,20,.06); font:400 14px/1.45 var(--sans); white-space:pre-wrap; word-break:break-word; }
  .tg-bubble.empty { color:var(--muted); font-style:italic; }
  .tg-btns { margin-top:7px; display:flex; flex-direction:column; gap:4px; }
  .tg-btn { background:var(--surface); border:1px solid var(--line-10); border-radius:10px; padding:9px; text-align:center; font:600 13px var(--sans); box-shadow:0 1px 2px rgba(16,16,20,.05); }
  .tg-btnrow { display:flex; gap:4px; }
  .tg-btnrow .tg-btn { flex:1; }
</style>
</head>
<body>
<div class="appbar">
  <div class="topbar">
    <div class="brand"><span class="dot"></span>gaz<span class="sub">· админка</span></div>
    <div class="spacer"></div>
    <span class="updated" id="ts"></span>
    <input id="token" type="password" placeholder="токен доступа" style="width:170px" />
    <button class="primary" onclick="save()">Войти</button>
    <button class="ghost iconbtn" onclick="load()" title="Обновить">&#8635;</button>
  </div>
  <nav class="tabs" id="tabs" hidden>
    <button class="tab on" data-tab="overview" onclick="showTab('overview')">Обзор</button>
    <button class="tab" data-tab="audience" onclick="showTab('audience')">Аудитория</button>
    <button class="tab" data-tab="users" onclick="showTab('users')">Пользователи</button>
    <button class="tab" data-tab="monitor" onclick="showTab('monitor')">Мониторинг</button>
    <button class="tab" data-tab="logs" onclick="showTab('logs')">Логи</button>
  </nav>
</div>

<main>
  <div id="status" class="status">Введите админ-токен, чтобы войти.</div>

  <div id="content" hidden>
    <!-- ОБЗОР -->
    <section data-panel="overview">
      <div class="sec-head"><h2>Обзор</h2><p>Ключевые показатели за последние 24 часа и динамика.</p></div>
      <div class="grid" id="last24"></div>

      <div class="cols" style="margin-top:16px">
        <div>
          <h3>Активность за 14 дней</h3>
          <div class="panel"><div id="chartActivity" style="min-height:270px"></div></div>
        </div>
        <div>
          <h3>Топ вузов</h3>
          <div class="panel"><div id="chartUni" style="min-height:270px"></div></div>
        </div>
      </div>

      <h3>Беседки · голосовой нетворкинг</h3>
      <div class="grid" id="voiceCards"></div>
      <div class="panel logs" id="voiceLive" style="margin-top:6px"></div>

      <h3>Воронка · где отваливаются</h3>
      <div class="panel"><div id="chartFunnel" style="min-height:240px"></div></div>

      <h3>Онбординг · до какого шага доходят</h3>
      <div class="panel"><div id="chartOnb" style="min-height:360px"></div></div>

      <h3>Последние действия (24ч)</h3>
      <div class="panel logs" id="recent"></div>
    </section>

    <!-- АУДИТОРИЯ -->
    <section data-panel="audience" hidden>
      <div class="sec-head"><h2>Аудитория</h2><p>Все, кто заходил в бота или мини-апку — в том числе без профиля.</p></div>
      <div class="grid" id="vistotals"></div>

      <div class="msg-grid" style="margin:16px 0">
        <!-- ЛЕВО: получатели -->
        <div class="subpanel">
          <div class="step"><span class="step-num">1</span><span class="step-t">Кому отправить</span></div>
          <div class="field">
            <label>Аудитория</label>
            <div class="dd" id="dd-audience" data-v="guests" style="align-self:flex-start">
              <button type="button" class="dd-btn" onclick="ddToggle('dd-audience')"><span class="dd-val">Гости (без профиля)</span><span class="dd-caret">▾</span></button>
              <div class="dd-menu">
                <div class="dd-opt" onclick="ddPick('dd-audience','guests','Гости (без профиля)')">Гости (без профиля)</div>
                <div class="dd-opt" onclick="ddPick('dd-audience','onboarded','С профилем')">С профилем</div>
                <div class="dd-opt" onclick="ddPick('dd-audience','all','Все посетители')">Все посетители</div>
              </div>
            </div>
          </div>
          <div class="filters" style="margin-bottom:0">
            <div class="field"><label>Источник</label>
              <div class="dd" id="dd-source" data-v="">
                <button type="button" class="dd-btn" onclick="ddToggle('dd-source')"><span class="dd-val">все</span><span class="dd-caret">▾</span></button>
                <div class="dd-menu">
                  <div class="dd-opt" onclick="ddPick('dd-source','','все')">все</div>
                  <div class="dd-opt" onclick="ddPick('dd-source','bot','бот')">бот</div>
                  <div class="dd-opt" onclick="ddPick('dd-source','app','мини-апка')">мини-апка</div>
                </div>
              </div>
            </div>
            <div class="field"><label>Этап онбординга</label>
              <div class="dd" id="dd-step" data-v="">
                <button type="button" class="dd-btn" onclick="ddToggle('dd-step')"><span class="dd-val">любой</span><span class="dd-caret">▾</span></button>
                <div class="dd-menu">
                  <div class="dd-opt" onclick="ddPick('dd-step','','любой')">любой</div>
                  <div class="dd-opt" onclick="ddPick('dd-step','none','не начал')">не начал</div>
                  <div class="dd-opt" onclick="ddPick('dd-step','1','начал (шаг ≥1)')">начал (шаг ≥1)</div>
                  <div class="dd-opt" onclick="ddPick('dd-step','6','дошёл до имени (≥6)')">дошёл до имени (≥6)</div>
                  <div class="dd-opt" onclick="ddPick('dd-step','7','дошёл до интересов (≥7)')">дошёл до интересов (≥7)</div>
                  <div class="dd-opt" onclick="ddPick('dd-step','9','дошёл до «о себе» (≥9)')">дошёл до «о себе» (≥9)</div>
                  <div class="dd-opt" onclick="ddPick('dd-step','10','дошёл до финала (10)')">дошёл до финала (10)</div>
                </div>
              </div>
            </div>
          </div>
          <div class="filters" style="margin-bottom:0">
            <input id="nudge-q" placeholder="поиск: имя, @username или id" style="flex:1;min-width:170px" oninput="nudgeReset()" />
            <input id="nudge-days" type="number" min="1" placeholder="за N дней" style="width:120px" oninput="nudgeReset()" />
          </div>
          <button class="primary" onclick="nudgeLoad()" style="align-self:flex-start">Показать список</button>

          <div id="nudge-listwrap" hidden>
            <div style="height:1px;background:var(--line-07);margin:2px 0 10px"></div>
            <div class="step"><span class="step-num">2</span><span class="step-t">Получатели</span></div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px">
              <label style="display:flex;align-items:center;gap:7px;cursor:pointer;font-weight:600;font-size:13px"><input type="checkbox" id="nudge-all" checked onchange="nudgeToggleAll()" style="width:16px;height:16px" /> Выбрать всех</label>
              <span id="nudge-selcount" class="muted"></span>
            </div>
            <div class="tablewrap" style="max-height:320px">
              <table><thead><tr><th></th><th>Имя</th><th>Username</th><th>Профиль / этап</th><th>Сообщ.</th><th>Визит</th><th>Доставка</th></tr></thead><tbody id="nudge-list"></tbody></table>
            </div>
          </div>
        </div>

        <!-- ПРАВО: сообщение -->
        <div class="subpanel">
          <div class="step"><span class="step-num">3</span><span class="step-t">Сообщение</span></div>
          <div class="field">
            <label>Готовые шаблоны</label>
            <div class="tpl-row">
              <span class="tpl-chip" id="tpl-0" onclick="setNudgeTpl(0)">Профиль за минуту</span>
              <span class="tpl-chip" id="tpl-1" onclick="setNudgeTpl(1)">Свои на вузе</span>
              <span class="tpl-chip" id="tpl-2" onclick="setNudgeTpl(2)">Один шаг</span>
              <span class="tpl-chip" id="tpl-3" onclick="setNudgeTpl(3)">Заверши анкету</span>
            </div>
          </div>
          <div class="field">
            <label>Текст</label>
            <textarea id="nudge-text" rows="5" oninput="nudgeReset();nudgeClearTpl();nudgePv()" placeholder="Напиши сообщение или выбери шаблон выше." style="width:100%;box-sizing:border-box;padding:12px 14px;border-radius:14px;border:1px solid var(--line-12);background:var(--surface-2);color:var(--ink);font:inherit;resize:vertical"></textarea>
          </div>
          <label class="fb-chip" style="cursor:pointer;align-self:flex-start"><input type="checkbox" id="nudge-fb" checked onchange="nudgePv()" style="width:15px;height:15px" /> кнопки «Проблема / Не интересно»</label>
          <div class="field">
            <label>Превью в Telegram</label>
            <div class="tg-wrap">
              <div class="tg-bubble empty" id="tg-text">Текст сообщения появится здесь…</div>
              <div class="tg-btns" id="tg-btns"></div>
            </div>
          </div>
          <button class="primary" onclick="nudgeSend()" id="nudge-send" style="align-self:flex-start">Отправить выбранным</button>
          <div id="nudge-result" class="muted"></div>
        </div>
      </div>

      <h3>Заявки «не нашёл свой вуз» <span id="ur-open" class="muted"></span></h3>
      <div class="panel logs" id="ur-list" style="max-height:360px"></div>

      <h3>Почему не проходят · обратная связь</h3>
      <div class="grid" id="fb-totals"></div>
      <div class="panel logs" id="fb-list" style="max-height:420px;margin-top:6px"></div>

      <div class="filters">
        <button id="vf-all" class="on" onclick="setVisFilter('')">Все</button>
        <button id="vf-app" onclick="setVisFilter('app')">Мини-апка</button>
        <button id="vf-bot" onclick="setVisFilter('bot')">Бот</button>
      </div>
      <div class="tablewrap">
        <table><thead><tr><th>Имя</th><th>Username</th><th>Telegram ID</th><th>Источник</th><th>Заходов</th><th>Профиль / этап</th><th>Дожимов</th><th>Первый визит</th><th>Последний</th></tr></thead><tbody id="visitors"></tbody></table>
      </div>
      <div class="loadmore"><button id="vismore" onclick="loadVisitors(false)" hidden>Показать ещё</button></div>
    </section>

    <!-- ПОЛЬЗОВАТЕЛИ -->
    <section data-panel="users" hidden>
      <div class="sec-head"><h2>Пользователи</h2><p>Профили, вовлечённость, модерация и справочники.</p></div>
      <h3>Профили</h3>
      <div class="grid" id="users"></div>
      <h3>Вовлечённость · всего</h3>
      <div class="grid" id="engagement"></div>
      <h3>Модерация · обращения · справочники</h3>
      <div class="grid" id="ops"></div>
      <h3>Люди (последние 500)</h3>
      <div class="tablewrap">
        <table><thead><tr><th></th><th>Имя</th><th>Username</th><th>Telegram ID</th><th>Статус</th></tr></thead><tbody id="people"></tbody></table>
      </div>
    </section>

    <!-- МОНИТОРИНГ -->
    <section data-panel="monitor" hidden>
      <div class="sec-head"><h2>Мониторинг</h2><p>Ресурсы VPS, статус контейнеров, причины переподключений и действия.</p></div>
      <h3>Ресурсы VPS</h3>
      <div class="grid" id="sysCards"></div>
      <h3>Контейнеры</h3>
      <div class="panel logs" id="sysContainers"></div>
      <h3>Переподключения беседки (24ч)</h3>
      <div class="grid" id="rcCounts"></div>
      <div class="panel logs" id="rcFeed" style="max-height:360px;margin-top:6px"></div>
      <h3>Действия</h3>
      <div class="filters">
        <button onclick="actBackup()">⬇ Бэкап БД</button>
        <button onclick="actEndVoice()">⛔ Завершить все беседы</button>
        <button onclick="actPrune()">🧹 Освободить место (образы + кэш сборки)</button>
      </div>
      <div id="actStatus" class="muted" style="padding:8px 2px"></div>
    </section>

    <!-- ЛОГИ -->
    <section data-panel="logs" hidden>
      <div class="sec-head"><h2>Логи ошибок</h2><p>Серверные ошибки 4xx / 5xx — чтобы ловить проблемы пользователей.</p></div>
      <div class="filters">
        <button id="lf-all" class="on" onclick="setLogFilter('')">Все</button>
        <button id="lf-validation" onclick="setLogFilter('validation')">Валидация (422)</button>
        <button id="lf-server" onclick="setLogFilter('server')">Ошибки сервера (5xx)</button>
      </div>
      <div class="panel logs" id="errlogs"></div>
      <div class="loadmore"><button id="logmore" onclick="loadLogs(false)" hidden>Показать ещё</button></div>
    </section>
  </div>
</main>

<script>
  const $ = (id) => document.getElementById(id);
  window._ch = {};
  function save(){ localStorage.setItem('gaz_admin_token', $('token').value.trim()); load(); }
  function card(label, val, sub, hl){ return '<div class="card'+(hl?' hl':'')+'"><div class="label">'+label+'</div><div class="val">'+val+'</div>'+(sub?'<div class="sub">'+sub+'</div>':'')+'</div>'; }
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function ago(iso){ const s=(Date.now()-new Date(iso).getTime())/1000; if(s<10)return 'только что'; if(s<60)return Math.floor(s)+' с назад'; if(s<3600)return Math.floor(s/60)+' мин назад'; if(s<86400)return Math.floor(s/3600)+' ч назад'; return Math.floor(s/86400)+' д назад'; }
  function fmt(iso){ return new Date(iso).toLocaleString('ru-RU', {day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}); }
  // Секунды → «2 ч 15 мин» / «12 мин» / «45 с» — компактно для метрики времени.
  function dur(sec){ sec=Math.max(0,Math.round(sec||0)); if(sec<60)return sec+' с'; const m=Math.floor(sec/60); if(m<60)return m+' мин'; const h=Math.floor(m/60); const mm=m%60; return h+' ч'+(mm?' '+mm+' мин':''); }
  function chart(id, opts){ if(typeof ApexCharts==='undefined'){ $(id).innerHTML='<div class="muted">график недоступен (нет сети для CDN)</div>'; return; } if(window._ch[id]) window._ch[id].destroy(); const c=new ApexCharts($(id), opts); c.render(); window._ch[id]=c; }

  function showTab(name){
    document.querySelectorAll('[data-panel]').forEach(s=>{ s.hidden = s.getAttribute('data-panel')!==name; });
    document.querySelectorAll('.tab').forEach(b=>{ b.classList.toggle('on', b.getAttribute('data-tab')===name); });
    // Графики на скрытой вкладке рендерятся 0-шириной — при возврате просим Apex пересчитать.
    if(name==='overview') setTimeout(()=>window.dispatchEvent(new Event('resize')), 40);
  }

  const KIND={ open:['заход','#3b82f6'], chat:['чат','#16a34a'], signup:['регистрация','#8b5cf6'], like:['лайк','#d97706'], match:['мэтч','#ef4444'], activity:['активность','#0891b2'], join:['участие','#6366f1'] };
  const PALETTE=['#3b82f6','#16a34a','#d97706','#ef4444','#8b5cf6'];
  const ONB_LABELS={1:'Вуз',2:'Факультет',3:'Направление',4:'Кампус',5:'Уровень',6:'Имя и пол',7:'Интересы',8:'Ищу / могу',9:'О себе',10:'Финальный экран'};
  const BASE={ chart:{ toolbar:{show:false}, background:'transparent', fontFamily:"'Golos Text',sans-serif" }, theme:{mode:'light'}, grid:{borderColor:'rgba(16,16,20,.1)'}, tooltip:{theme:'light'} };

  async function load(){
    const token = localStorage.getItem('gaz_admin_token') || $('token').value.trim();
    if(!token){ $('status').textContent = 'Введите админ-токен.'; return; }
    $('status').textContent = 'Загрузка…';
    try {
      const r = await fetch('/api/v1/admin/metrics', { headers: { 'x-admin-token': token } });
      if(!r.ok){ throw new Error(r.status===401?'Неверный токен':('Ошибка '+r.status)); }
      const m = await r.json();
      render(m);
      // Роль по токену: гостю («только просмотр») — одна вкладка «Обзор».
      let role = 'admin';
      try { const ra = await fetch('/api/v1/admin/access', { headers: { 'x-admin-token': token } }); role = (await ra.json()).role || 'admin'; } catch(_){}
      const guest = role !== 'admin';
      document.querySelectorAll('.tab').forEach((b) => { b.hidden = guest && b.getAttribute('data-tab') !== 'overview'; });
      if (guest) showTab('overview');
      if (!guest) {
        try { const ru = await fetch('/api/v1/admin/users', { headers: { 'x-admin-token': token } }); if(ru.ok) renderPeople(await ru.json()); } catch(_){}
        loadLogs(true);
        loadVisitors(true);
        loadFeedback();
        loadUniRequests();
        loadMonitor();
        nudgePv();
      }
      $('status').hidden = true; $('content').hidden = false; $('tabs').hidden = false;
    } catch(e){ $('content').hidden = true; $('tabs').hidden = true; $('status').hidden = false; $('status').innerHTML = '<span class="err">'+e.message+'</span>'; }
  }

  // ── Мониторинг: ресурсы VPS + телеметрия реконнектов ──
  function tk(){ return localStorage.getItem('gaz_admin_token') || $('token').value.trim(); }
  async function loadMonitor(){
    try {
      const [sr, tr] = await Promise.all([
        fetch('/api/v1/admin/system', { headers: { 'x-admin-token': tk() } }),
        fetch('/api/v1/admin/voice-telemetry', { headers: { 'x-admin-token': tk() } }),
      ]);
      if(sr.ok) renderSystem(await sr.json());
      if(tr.ok) renderTelemetry(await tr.json());
    } catch(_){}
  }
  function renderSystem(s){
    s = s||{};
    const cpu=s.cpu||{}, mem=s.mem||{}, disk=s.disk||{};
    $('sysCards').innerHTML =
      card('CPU', (cpu.loadPct!=null?cpu.loadPct+'%':'—'), (cpu.cores||0)+' ядер', (cpu.loadPct||0)>=85) +
      card('RAM', (mem.pct!=null?mem.pct+'%':'—'), (mem.usedGb||0)+' / '+(mem.totalGb||0)+' ГБ', (mem.pct||0)>=85) +
      card('Диск', (disk.pct!=null?disk.pct+'%':'—'), (disk.usedGb||0)+' / '+(disk.totalGb||0)+' ГБ', (disk.pct||0)>=85) +
      card('Uptime', dur(s.uptimeSec||0));
    const cs = s.containers||[];
    $('sysContainers').innerHTML = cs.length
      ? cs.map(function(c){ var ok=c.state==='running'; return '<div class="log"><span class="dot" style="background:'+(ok?'#16a34a':'#ef4444')+'"></span><span class="lw">'+esc(c.name)+'</span>&nbsp;'+esc(c.status||c.state)+'</div>'; }).join('')
      : '<div class="muted" style="padding:10px 12px">нет данных (docker недоступен)</div>';
  }
  function renderTelemetry(t){
    t = t||{};
    const counts = t.counts24h||[];
    $('rcCounts').innerHTML = counts.length
      ? counts.map(function(c){ return card(c.event, c.count); }).join('')
      : card('Реконнектов 24ч', 0, 'тихо');
    const rec = t.recent||[];
    const reasons = (t.reasons24h||[]).slice(0,5).map(function(r){ return esc(r.reason)+' ('+r.count+')'; }).join(', ');
    $('rcFeed').innerHTML = (reasons?'<div class="muted" style="padding:6px 12px">Причины: '+reasons+'</div>':'') + (rec.length
      ? rec.map(function(e){ var col=e.event==='reconnected'?'#16a34a':(e.event==='disconnected'?'#ef4444':'#d97706'); return '<div class="log"><span class="dot" style="background:'+col+'"></span><span class="lw">'+esc(e.event)+'</span>&nbsp;'+esc(e.reason||e.quality||'')+' · id'+(e.profileId||'?')+'<span class="lt">'+ago(e.at)+'</span></div>'; }).join('')
      : '<div class="muted" style="padding:10px 12px">Переподключений за 24ч нет.</div>');
  }

  // ── Действия ──
  async function actEndVoice(){
    if(!confirm('Завершить ВСЕ беседы? Все живые комнаты закроются.')) return;
    $('actStatus').textContent='Завершаю…';
    try { const r=await fetch('/api/v1/admin/actions/end-all-voice',{method:'POST',headers:{'x-admin-token':tk()}}); const j=await r.json(); $('actStatus').textContent = r.ok?('Закрыто комнат: '+(j.ended||0)):('Ошибка '+r.status); loadMonitor(); }
    catch(e){ $('actStatus').textContent='Ошибка сети'; }
  }
  async function actPrune(){
    if(!confirm('Освободить место: удалить неиспользуемые образы и весь build cache. Образы работающих контейнеров не тронутся. Минус: следующая сборка на деплое будет медленнее. Продолжить?')) return;
    $('actStatus').textContent='Чищу…';
    try { const r=await fetch('/api/v1/admin/actions/prune-images',{method:'POST',headers:{'x-admin-token':tk()}}); const j=await r.json(); $('actStatus').textContent = r.ok?('Освобождено: '+(j.reclaimedMb||0)+' МБ (образы '+(j.imagesMb||0)+' + кэш '+(j.cacheMb||0)+')'):('Ошибка '+r.status); loadMonitor(); }
    catch(e){ $('actStatus').textContent='Ошибка сети'; }
  }
  async function actBackup(){
    $('actStatus').textContent='Готовлю бэкап…';
    try {
      const r=await fetch('/api/v1/admin/actions/db-backup',{method:'POST',headers:{'x-admin-token':tk()}});
      if(!r.ok){ $('actStatus').textContent='Ошибка '+r.status; return; }
      const blob=await r.blob(); const url=URL.createObjectURL(blob); const a=document.createElement('a');
      a.href=url; a.download='gaz-'+new Date().toISOString().slice(0,10)+'.sql.gz'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      $('actStatus').textContent='Бэкап скачан.';
    } catch(e){ $('actStatus').textContent='Ошибка сети'; }
  }

  function render(m){
    $('ts').textContent = 'обновлено ' + new Date(m.generatedAt).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
    const l = m.last24h||{};
    $('last24').innerHTML =
      card('Заходов', l.opens||0) +
      card('Уникальных · DAU', l.dau||0) +
      card('Новых профилей', l.signups||0) +
      card('Пролистываний', l.swipes||0, 'лайки+пропуски', true) +
      card('Лайков', l.likes||0) +
      card('Мэтчей', l.matches||0) +
      card('Время в приложении', dur(l.timeSec), 'в среднем '+dur(l.avgPerUserSec)+' на человека', true);
    $('users').innerHTML = card('Всего', m.users.total) + card('Активных', m.users.active) + card('Скрытых', m.users.hidden) + card('Забанено', m.users.banned) + card('Новых 7д', m.users.new7d);
    const swipesTotal = (m.engagement.likes||0) + (m.engagement.skips||0);
    $('engagement').innerHTML = card('Пролистываний', swipesTotal, 'лайки+пропуски', true) + card('Лайков', m.engagement.likes) + card('Пропусков', m.engagement.skips) + card('Мэтчей', m.engagement.matches) + card('Время в приложении', dur(m.engagement.timeTotalSec), 'за всё время', true);
    $('ops').innerHTML = card('Жалоб открыто', m.moderation.reportsOpen, 'всего: '+m.moderation.reportsTotal) + card('Блокировок', m.moderation.blocks) + card('Обращений', (m.feedback&&m.feedback.open)||0, 'всего: '+((m.feedback&&m.feedback.total)||0)) + card('Вузов', m.directories.universities) + card('Направлений', m.directories.directions);

    renderActivity(m.activity);
    renderUni(m.topUniversities);
    renderVoice(m.voice);
    renderFunnel(m.funnel);
    renderOnb(m.onboardingFunnel);
    renderRecent(m.recent);
  }

  function renderVoice(v){
    v = v || {};
    $('voiceCards').innerHTML =
      card('В эфире сейчас', v.liveNow||0, 'живых беседок', true) +
      card('Беседок всего', v.roomsTotal||0, 'создано: '+(v.roomsCreated||0)) +
      card('Входов', v.joins||0, 'уник.: '+(v.uniqueJoiners||0)) +
      card('Взяли слово', v.speaks||0, 'слушатель→спикер');
    const live = v.liveRooms||[];
    $('voiceLive').innerHTML = live.length
      ? live.map(function(r){ return '<div class="log"><span class="dot" style="background:#cbf05a"></span><span class="lw">'+esc(r.title||'')+'</span>&nbsp;— '+esc(r.host||'')+' · '+(r.liveCount||0)+' в беседке'+(r.speakerCapacity!=null?(' · спикеров до '+(r.speakerCapacity+1)):'')+'</div>'; }).join('')
      : '<div class="muted" style="padding:10px 12px">Сейчас никто не в эфире</div>';
  }

  function renderOnb(f){
    f = f||[];
    // Подпись: шаг + % «дошли от предыдущего», чтобы видеть, где отваливаются.
    const cats = f.map((s,i)=>{ const p = i>0&&f[i-1].count>0 ? Math.round(s.count/f[i-1].count*100)+'%' : ''; return s.label + (p?' · '+p:''); });
    // Цвет: первый (открыли) и последний (создали профиль) — акцентные, шаги — ровным тоном.
    const colors = f.map((s)=> s.key==='opened'||s.key==='created' ? '#101014' : '#3b82f6');
    chart('chartOnb', Object.assign({}, BASE, {
      chart: Object.assign({}, BASE.chart, {type:'bar', height:360}),
      series:[{name:'Уникальных',data:f.map(s=>s.count)}],
      plotOptions:{bar:{horizontal:true, borderRadius:6, distributed:true, barHeight:'70%'}},
      colors:colors,
      xaxis:{categories:cats}, dataLabels:{enabled:true}, legend:{show:false},
    }));
  }

  function renderActivity(a){
    a = a||[];
    const cats = a.map(d=>d.date.slice(8,10)+'.'+d.date.slice(5,7));
    chart('chartActivity', Object.assign({}, BASE, {
      chart: Object.assign({}, BASE.chart, {type:'area', height:270}),
      series:[ {name:'Открытия',data:a.map(d=>d.opens)}, {name:'Регистрации',data:a.map(d=>d.signups)}, {name:'Лайки',data:a.map(d=>d.likes)}, {name:'Мэтчи',data:a.map(d=>d.matches)} ],
      colors:PALETTE.slice(0,4),
      xaxis:{categories:cats}, stroke:{curve:'smooth',width:2}, dataLabels:{enabled:false},
      fill:{type:'gradient',gradient:{opacityFrom:.4,opacityTo:.05}}, legend:{position:'top'},
    }));
  }
  function renderUni(u){
    u = u||[];
    chart('chartUni', Object.assign({}, BASE, {
      chart: Object.assign({}, BASE.chart, {type:'donut', height:270}),
      series:u.map(x=>x.profiles), labels:u.map(x=>x.name),
      colors:PALETTE, legend:{position:'bottom'},
    }));
  }
  function renderFunnel(f){
    f = f||[];
    const cats = f.map((s,i)=>{ const c = i>0&&f[i-1].count>0 ? Math.round(s.count/f[i-1].count*100)+'%' : ''; return s.label + (c?' · '+c:''); });
    chart('chartFunnel', Object.assign({}, BASE, {
      chart: Object.assign({}, BASE.chart, {type:'bar', height:240}),
      series:[{name:'Людей',data:f.map(s=>s.count)}],
      plotOptions:{bar:{horizontal:true, borderRadius:6, distributed:true, barHeight:'60%'}},
      colors:PALETTE,
      xaxis:{categories:cats}, dataLabels:{enabled:true}, legend:{show:false},
    }));
  }
  function renderRecent(r){
    r = r||[];
    $('recent').innerHTML = r.map(x=>{ const k=KIND[x.kind]||['·','#8b93a7']; return '<div class="log"><span class="dot" style="background:'+k[1]+'"></span><span class="lw">'+esc(x.who)+'</span>&nbsp;'+esc(x.text)+'<span class="lt">'+ago(x.at)+'</span></div>'; }).join('') || '<div class="muted" style="padding:10px">За 24 часа действий не было.</div>';
  }

  // ── Логи ошибок ──
  var logFilter = '', logBefore = null;
  function setLogFilter(f){
    logFilter = f;
    ['all','validation','server'].forEach(k=>{ var b=$('lf-'+k); if(b) b.classList.toggle('on', (k==='all'?'':k)===f); });
    loadLogs(true);
  }
  function logRow(x){
    var cls = x.status===422 ? 'b422' : (x.status>=500 ? 'b5xx' : 'b4xx');
    var who = x.username ? '@'+esc(x.username) : (x.telegramId ? 'tg:'+esc(x.telegramId) : 'гость');
    var fields = x.fields ? '<div class="fields">'+esc(x.fields)+'</div>' : '';
    return '<div class="elog"><span class="badge '+cls+'">'+x.status+'</span>'
      + '<div class="body"><div class="msg">'+esc(x.message)+'</div>'
      + '<div class="meta">'+esc(x.method)+' '+esc(x.path)+' · '+esc(x.code)+' · '+who+'</div>'
      + fields + '</div>'
      + '<span class="lt">'+ago(x.at)+'</span></div>';
  }
  async function loadLogs(reset){
    var token = localStorage.getItem('gaz_admin_token') || $('token').value.trim();
    if(!token) return;
    if(reset){ logBefore = null; $('errlogs').innerHTML = '<div class="muted" style="padding:10px">Загрузка…</div>'; }
    var url = '/api/v1/admin/logs?' + (logFilter?('only='+logFilter+'&'):'') + (logBefore?('before='+logBefore):'');
    try {
      var r = await fetch(url, { headers: { 'x-admin-token': token } });
      if(!r.ok) throw new Error('Ошибка '+r.status);
      var d = await r.json();
      var html = (d.items||[]).map(logRow).join('');
      if(reset){ $('errlogs').innerHTML = html || '<div class="muted" style="padding:10px">Ошибок не зафиксировано.</div>'; }
      else { $('errlogs').insertAdjacentHTML('beforeend', html); }
      logBefore = d.nextBefore;
      $('logmore').hidden = !d.nextBefore;
    } catch(e){ if(reset) $('errlogs').innerHTML = '<div class="err" style="padding:10px">'+e.message+'</div>'; }
  }

  // ── Посетители ──
  var visFilter = '', visBefore = null;
  function setVisFilter(f){
    visFilter = f;
    ['all','app','bot'].forEach(k=>{ var b=$('vf-'+k); if(b) b.classList.toggle('on', (k==='all'?'':k)===f); });
    loadVisitors(true);
  }
  function visRow(v){
    var nudge = v.nudgeCount>0 ? ('<span title="'+(v.lastNudgedAt?fmt(v.lastNudgedAt):'')+'">'+v.nudgeCount+'</span>') : '<span class="muted">—</span>';
    var prof = v.onboarded
      ? '<span style="color:#15803d;font-weight:700">создан</span>'
      : (v.lastStep ? '<span title="последний незавершённый этап">шаг '+v.lastStep+' · '+esc(ONB_LABELS[v.lastStep]||'')+'</span>' : '<span class="muted">не начал</span>');
    return '<tr><td>'+esc(v.name||'—')+'</td><td>'+(v.username?('@'+esc(v.username)):'—')+'</td><td>'+esc(v.telegramId)+'</td>'
      + '<td>'+(v.source==='bot'?'бот':'мини-апка')+'</td><td>'+v.opens+'</td>'
      + '<td>'+prof+'</td>'
      + '<td>'+nudge+'</td>'
      + '<td class="muted">'+fmt(v.firstSeen)+'</td><td class="muted">'+fmt(v.lastSeen)+'</td></tr>';
  }
  async function loadVisitors(reset){
    var token = localStorage.getItem('gaz_admin_token') || $('token').value.trim();
    if(!token) return;
    if(reset){ visBefore = null; $('visitors').innerHTML = '<tr><td class="muted" colspan="9">Загрузка…</td></tr>'; }
    var url = '/api/v1/admin/visitors?' + (visFilter?('source='+visFilter+'&'):'') + (visBefore?('before='+visBefore):'');
    try {
      var r = await fetch(url, { headers: { 'x-admin-token': token } });
      if(!r.ok) throw new Error('Ошибка '+r.status);
      var d = await r.json();
      if(reset && d.totals){ var t=d.totals; $('vistotals').innerHTML = card('Всего заходило', t.all) + card('С профилем', t.onboarded) + card('Гостей', t.guests, null, true) + card('Из мини-апки', t.app) + card('Из бота', t.bot); }
      var html = (d.items||[]).map(visRow).join('');
      if(reset){ $('visitors').innerHTML = html || '<tr><td class="muted" colspan="9">Пока никого.</td></tr>'; }
      else { $('visitors').insertAdjacentHTML('beforeend', html); }
      visBefore = d.nextBefore;
      $('vismore').hidden = !d.nextBefore;
    } catch(e){ if(reset) $('visitors').innerHTML = '<tr><td class="err" colspan="9">'+e.message+'</td></tr>'; }
  }

  // ── Дожим гостей ──
  var NUDGE_TPL = [
    'Ты заглянул в gaz, но не собрал профиль. Это займёт минуту — и тебя увидят те, с кем есть о чём списаться на кампусе. Загляни и попробуй.',
    'На твоём вузе в gaz уже собираются свои. Заполни короткий профиль — и находи тех, кто ищет именно тебя.',
    'Ты в одном шаге от gaz: остался короткий профиль. Минута — и можно листать людей и события рядом.',
    'Ты начал анкету в gaz, но не закончил. Остались буквально пара шагов — вернись и заверши, и тебя сразу начнут находить твои на кампусе.'
  ];
  var nudgeArmed = false;
  var nudgeItems = [];
  var nudgeDelivery = {}; // telegramId -> 'sent' | текст причины недоставки
  function nudgeClearTpl(){ [0,1,2,3].forEach(function(i){ var e=$('tpl-'+i); if(e) e.classList.remove('on'); }); }
  function setNudgeTpl(i){ $('nudge-text').value = NUDGE_TPL[i]||''; nudgeClearTpl(); var c=$('tpl-'+i); if(c) c.classList.add('on'); nudgeArmed=false; nudgeResult(''); nudgePv(); }
  function nudgeReset(){ nudgeArmed=false; nudgeResult(''); }
  function nudgeResult(t){ $('nudge-result').textContent = t; }
  function nudgePv(){
    var t = ($('nudge-text').value||'').trim();
    var el = $('tg-text');
    if(el){ if(t){ el.textContent = t; el.classList.remove('empty'); } else { el.textContent = 'Текст сообщения появится здесь…'; el.classList.add('empty'); } }
    var fb = $('nudge-fb') && $('nudge-fb').checked;
    var btns = '<div class="tg-btn">Открыть gaz</div>';
    if(fb) btns += '<div class="tg-btnrow"><div class="tg-btn">⚠️ Проблема</div><div class="tg-btn">😐 Не интересно</div></div>';
    if($('tg-btns')) $('tg-btns').innerHTML = btns;
  }
  // Кастомные дропдауны
  function ddToggle(id){ var el=$(id); var open=el.classList.contains('open'); document.querySelectorAll('.dd.open').forEach(function(d){d.classList.remove('open');}); if(!open) el.classList.add('open'); }
  function ddPick(id,v,label){ var el=$(id); el.dataset.v=v; el.querySelector('.dd-val').textContent=label; el.classList.remove('open'); nudgeReset(); }
  function ddVal(id){ var el=$(id); return el?(el.dataset.v||''):''; }
  document.addEventListener('click', function(e){ if(!e.target.closest || !e.target.closest('.dd')) document.querySelectorAll('.dd.open').forEach(function(d){d.classList.remove('open');}); });

  function nudgeQS(){
    var a=ddVal('dd-audience'), s=ddVal('dd-source'), st=ddVal('dd-step');
    var q=($('nudge-q').value||'').trim(), d=$('nudge-days').value;
    var p=[];
    if(a) p.push('audience='+a);
    if(s) p.push('source='+s);
    if(st) p.push('step='+encodeURIComponent(st));
    if(q) p.push('q='+encodeURIComponent(q));
    if(d) p.push('sinceDays='+Number(d));
    return p.join('&');
  }

  function nudgeRowHtml(v){
    var step = v.onboarded
      ? '<span style="color:#15803d;font-weight:700">профиль</span>'
      : (v.lastStep ? ('шаг '+v.lastStep+' · '+esc(ONB_LABELS[v.lastStep]||'')) : '<span class="muted">не начал</span>');
    var nud = v.nudgeCount>0 ? ('<span title="'+(v.lastNudgedAt?fmt(v.lastNudgedAt):'')+'">'+v.nudgeCount+'</span>') : '<span class="muted">—</span>';
    return '<tr>'
      + '<td><input type="checkbox" class="nudge-cb" checked value="'+esc(v.telegramId)+'" onchange="nudgeSync()" style="width:16px;height:16px" /></td>'
      + '<td>'+esc(v.name||'—')+'</td>'
      + '<td>'+(v.username?('@'+esc(v.username)):'—')+'</td>'
      + '<td class="muted">'+step+'</td>'
      + '<td>'+nud+'</td>'
      + '<td class="muted">'+fmt(v.lastSeen)+'</td>'
      + '<td>'+deliveryCell(v.telegramId)+'</td></tr>';
  }
  function deliveryCell(id){
    var d = nudgeDelivery[id];
    if(!d) return '<span class="muted">—</span>';
    if(d==='sent') return '<span style="color:#15803d;font-weight:700">✓ отправлено</span>';
    return '<span style="color:#a3341c;font-weight:600" title="'+esc(d)+'">✕ '+esc(d)+'</span>';
  }
  function nudgeCbs(){ return Array.prototype.slice.call(document.querySelectorAll('.nudge-cb')); }
  function nudgeSelectedIds(){ return nudgeCbs().filter(function(c){return c.checked;}).map(function(c){return c.value;}); }
  function nudgeSync(){
    var cbs = nudgeCbs(), sel = nudgeSelectedIds().length;
    var all = $('nudge-all'); if(all){ all.checked = sel>0 && sel===cbs.length; }
    $('nudge-selcount').textContent = 'выбрано ' + sel + ' из ' + cbs.length;
    var sb = $('nudge-send'); if(sb) sb.textContent = sel>0 ? ('Отправить '+sel+' выбранным') : 'Отправить выбранным';
    nudgeArmed = false; // изменил выбор → подтверждение сбрасывается
  }
  function nudgeToggleAll(){ var on = $('nudge-all').checked; nudgeCbs().forEach(function(c){ c.checked = on; }); nudgeSync(); }

  async function nudgeLoad(){
    var token = localStorage.getItem('gaz_admin_token') || $('token').value.trim(); if(!token) return;
    nudgeArmed = false; nudgeDelivery = {}; nudgeResult('Загрузка списка…');
    try {
      var r = await fetch('/api/v1/admin/nudge/preview?'+nudgeQS(), { headers:{'x-admin-token':token} });
      if(!r.ok) throw new Error('Ошибка '+r.status);
      var d = await r.json();
      nudgeItems = d.items||[];
      $('nudge-listwrap').hidden = false;
      $('nudge-list').innerHTML = nudgeItems.map(nudgeRowHtml).join('') || '<tr><td class="muted" colspan="7">Под фильтр никто не попал.</td></tr>';
      if($('nudge-all')) $('nudge-all').checked = true;
      nudgeSync();
      var extra = d.count>d.shown ? (' · показаны первые '+d.shown) : '';
      nudgeResult('Найдено гостей: '+d.count+extra);
    } catch(e){ nudgeResult('Ошибка: '+e.message); }
  }

  async function nudgeSend(){
    var token = localStorage.getItem('gaz_admin_token') || $('token').value.trim(); if(!token) return;
    var text = $('nudge-text').value.trim();
    if(!text){ nudgeResult('Введите текст сообщения.'); return; }
    var ids = nudgeSelectedIds();
    if(!ids.length){ nudgeResult('Никто не выбран — нажми «Показать список» и отметь получателей.'); return; }
    if(!nudgeArmed){ nudgeArmed = true; nudgeResult('Отправить '+ids.length+' выбранным? Нажми «Отправить выбранным» ещё раз.'); return; }
    nudgeArmed = false; nudgeResult('Отправка '+ids.length+'…');
    try {
      var fb = $('nudge-fb') ? $('nudge-fb').checked : false;
      var r = await fetch('/api/v1/admin/nudge', { method:'POST', headers:{'x-admin-token':token,'content-type':'application/json'}, body: JSON.stringify({ message: text, telegramIds: ids, withFeedback: fb }) });
      var d = await r.json();
      // Отмечаем доставку построчно: выбранные — «отправлено», провалившиеся — с причиной.
      ids.forEach(function(id){ nudgeDelivery[id] = 'sent'; });
      (d.failures||[]).forEach(function(f){ nudgeDelivery[f.telegramId] = f.reason || 'не доставлено'; });
      $('nudge-list').innerHTML = nudgeItems.map(nudgeRowHtml).join('');
      nudgeSync();
      var line = '<b>Готово:</b> доставлено '+d.sent+' из '+d.total+' · не доставлено '+d.failed;
      if(d.failures && d.failures.length){
        var byReason = {};
        d.failures.forEach(function(f){ byReason[f.reason]=(byReason[f.reason]||0)+1; });
        var reasons = Object.keys(byReason).map(function(k){return esc(k)+' — '+byReason[k];}).join(' · ');
        line += '<div class="muted" style="margin-top:6px">Не доставлено: '+reasons+' — причина видна в колонке «Доставка».</div>';
      }
      $('nudge-result').innerHTML = line;
      loadVisitors(true);
    } catch(e){ nudgeResult('Ошибка: '+e.message); }
  }

  // ── Обратная связь по кнопкам дожима ──
  function fbRow(x){
    var who = x.username?('@'+esc(x.username)):(x.name?esc(x.name):('tg:'+esc(x.telegramId)));
    var body = x.kind==='problem'
      ? '<span class="badge b5xx">проблема</span> '+esc(x.text||'')
      : '<span class="badge b422">не интересно</span> '+esc(x.reason||'');
    var right;
    if(x.kind==='problem'){
      right = x.resolved
        ? '<span class="lt" style="color:#15803d;font-weight:700" title="'+(x.resolvedAt?fmt(x.resolvedAt):'')+'">✓ решено</span>'
        : '<button onclick="resolveFb('+x.id+')" style="padding:6px 11px;font-size:12px;white-space:nowrap">Решено</button>';
    } else {
      right = '<span class="lt">'+ago(x.at)+'</span>';
    }
    return '<div class="elog"><div class="body"><div class="msg">'+who+' <span class="muted" style="font-weight:400">· '+ago(x.at)+'</span></div><div class="meta">'+body+'</div></div>'+right+'</div>';
  }
  async function resolveFb(id){
    var token = localStorage.getItem('gaz_admin_token') || $('token').value.trim(); if(!token) return;
    try {
      var r = await fetch('/api/v1/admin/nudge/feedback/'+id+'/resolve', { method:'POST', headers:{'x-admin-token':token} });
      var d = await r.json();
      loadFeedback();
    } catch(e){}
  }
  async function loadFeedback(){
    var token = localStorage.getItem('gaz_admin_token') || $('token').value.trim(); if(!token) return;
    try {
      var r = await fetch('/api/v1/admin/nudge/feedback', { headers:{'x-admin-token':token} });
      if(!r.ok) return;
      var d = await r.json();
      $('fb-totals').innerHTML = card('Проблем', (d.totals&&d.totals.problems)||0, null, ((d.totals&&d.totals.problems)>0)) + card('«Не интересно»', (d.totals&&d.totals.boring)||0);
      var summary = (d.reasons||[]).length ? '<div class="muted" style="padding:6px 4px 10px">Причины «не интересно»: '+(d.reasons.map(function(x){return esc(x.reason||'—')+' — '+x.count;}).join(' · '))+'</div>' : '';
      $('fb-list').innerHTML = summary + ((d.items||[]).map(fbRow).join('') || '<div class="muted" style="padding:10px">Пока ответов нет.</div>');
    } catch(e){}
  }

  // ── Заявки «не нашёл свой вуз» ──
  function urRow(x){
    var who = x.username?('@'+esc(x.username)):(x.name?esc(x.name):('tg:'+esc(x.telegramId)));
    var dir = x.direction ? ('<div class="meta">Направление: '+esc(x.direction)+'</div>') : '';
    var right = x.done
      ? '<span class="lt" style="color:#15803d;font-weight:700" title="'+(x.doneAt?fmt(x.doneAt):'')+'">✓ добавлен</span>'
      : '<button onclick="urDone('+x.id+')" style="padding:6px 11px;font-size:12px;white-space:nowrap">Готово</button>';
    return '<div class="elog"><div class="body"><div class="msg">'+esc(x.university)+'</div><div class="meta">'+who+' · '+ago(x.at)+'</div>'+dir+'</div>'+right+'</div>';
  }
  async function loadUniRequests(){
    var token = localStorage.getItem('gaz_admin_token') || $('token').value.trim(); if(!token) return;
    try {
      var r = await fetch('/api/v1/admin/uni-requests', { headers:{'x-admin-token':token} });
      if(!r.ok) return;
      var d = await r.json();
      $('ur-open').textContent = d.openCount>0 ? ('· открытых: '+d.openCount) : '';
      $('ur-list').innerHTML = (d.items||[]).map(urRow).join('') || '<div class="muted" style="padding:10px">Заявок пока нет.</div>';
    } catch(e){}
  }
  async function urDone(id){
    var token = localStorage.getItem('gaz_admin_token') || $('token').value.trim(); if(!token) return;
    try { await fetch('/api/v1/admin/uni-requests/'+id+'/done', { method:'POST', headers:{'x-admin-token':token} }); loadUniRequests(); } catch(e){}
  }

  function avatar(u){ if(u.photoUrl) return '<img src="'+u.photoUrl+'" style="width:28px;height:28px;border-radius:8px;object-fit:cover" referrerpolicy="no-referrer" />'; return '<span style="width:28px;height:28px;border-radius:8px;background:var(--line-10);display:inline-grid;place-items:center;font:700 12px sans-serif;color:var(--muted)">'+esc((u.name||'?').charAt(0))+'</span>'; }
  function renderPeople(list){ $('people').innerHTML = (list||[]).map(u => '<tr><td>'+avatar(u)+'</td><td>'+esc(u.name||'')+'</td><td>'+(u.username?('@'+esc(u.username)):'—')+'</td><td>'+u.telegramId+'</td><td>'+u.status+'</td></tr>').join('') || '<tr><td class="muted" colspan="5">нет пользователей</td></tr>'; }

  if(localStorage.getItem('gaz_admin_token')){ $('token').value = localStorage.getItem('gaz_admin_token'); load(); }
  setInterval(() => { if(!$('content').hidden) load(); }, 30000);
</script>
</body>
</html>`;
