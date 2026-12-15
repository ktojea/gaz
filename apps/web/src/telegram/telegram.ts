// Инициализация Telegram Mini App SDK.
// Безопасно работает и вне Telegram (dev в обычном браузере) — не падает.
import { init, retrieveLaunchParams } from '@telegram-apps/sdk';

let cachedInitData = '';

// Данные пользователя из Telegram (для предзаполнения профиля).
export type TgUser = { name: string; username?: string; photoUrl?: string };
let cachedUser: TgUser | null = null;

// Пытаемся достать сырой initData (для будущего заголовка Authorization: tma <initData>).
export function getInitData(): string {
  return cachedInitData;
}

// Пользователь Telegram (имя/username/аватар) или null вне Telegram.
export function getTelegramUser(): TgUser | null {
  return cachedUser;
}

// start_param диплинка (напр. "u42" — открыть профиль, "ref42" — реферал). '' если нет.
let cachedStartParam = '';
export function getStartParam(): string {
  return cachedStartParam;
}

type RawTgUser = { first_name?: string; last_name?: string; username?: string; photo_url?: string };
function toTgUser(u: RawTgUser | undefined | null): TgUser | null {
  if (!u) return null;
  const name = [u.first_name, u.last_name].filter(Boolean).join(' ') || u.username || '';
  if (!name && !u.photo_url) return null;
  return { name, username: u.username, photoUrl: u.photo_url };
}

// Парсим пользователя прямо из сырого initData (там `user=<url-encoded JSON>`, snake_case).
// Надёжнее, чем зависеть от window.Telegram.WebApp — работает при любом источнике initData.
function userFromRaw(raw: string): TgUser | null {
  try {
    const userJson = new URLSearchParams(raw).get('user');
    return userJson ? toTgUser(JSON.parse(userJson) as RawTgUser) : null;
  } catch {
    return null;
  }
}

// Открыть личку Telegram с пользователем (@username). Внутри Telegram — через WebApp API,
// иначе — обычная вкладка. Безопасно при пустом/некорректном хэндле.
export function openTelegramLink(usernameOrTg: string): void {
  const handle = (usernameOrTg || '').replace(/^@/, '').trim();
  if (!handle) return;
  const url = 'https://t.me/' + handle;
  try {
    const wa = (window as unknown as { Telegram?: { WebApp?: { openTelegramLink?: (u: string) => void } } })
      .Telegram?.WebApp;
    if (wa?.openTelegramLink) {
      wa.openTelegramLink(url);
      return;
    }
  } catch {
    // no-op
  }
  window.open(url, '_blank');
}

// Открыть системный диалог «Поделиться» Telegram с реф-ссылкой и текстом.
export function openTelegramShare(url: string, text: string): void {
  const shareUrl =
    'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text);
  try {
    const wa = (window as unknown as { Telegram?: { WebApp?: { openTelegramLink?: (u: string) => void } } })
      .Telegram?.WebApp;
    if (wa?.openTelegramLink) {
      wa.openTelegramLink(shareUrl);
      return;
    }
  } catch {
    // no-op
  }
  window.open(shareUrl, '_blank');
}

export function initTelegram(): void {
  try {
    init();
  } catch {
    // Вне Telegram init может кинуть — это нормально для dev в браузере.
  }

  // Готовность + expand вьюпорта, если API доступен.
  try {
    const w = window as unknown as {
      Telegram?: {
        WebApp?: {
          ready?: () => void;
          expand?: () => void;
          initData?: string;
          initDataUnsafe?: { user?: RawTgUser; start_param?: string };
        };
      };
    };
    const wa = w.Telegram?.WebApp;
    if (wa) {
      wa.ready?.();
      wa.expand?.();
      if (wa.initData) cachedInitData = wa.initData;
      const u = toTgUser(wa.initDataUnsafe?.user);
      if (u) cachedUser = u;
      if (wa.initDataUnsafe?.start_param) cachedStartParam = wa.initDataUnsafe.start_param;
    }
    // Вне Telegram / DEV: start_param из query (?startapp= или ?tgWebAppStartParam=).
    if (!cachedStartParam) {
      const q = new URLSearchParams(location.search);
      cachedStartParam = q.get('startapp') || q.get('tgWebAppStartParam') || '';
    }
  } catch {
    // no-op
  }

  // Дублируем попытку получить launch params через SDK.
  try {
    const lp = retrieveLaunchParams();
    const raw = (lp as unknown as { initDataRaw?: string }).initDataRaw;
    if (raw) cachedInitData = raw;
  } catch {
    // no-op вне Telegram
  }

  // DEV-режим: открыть мини-апп в обычном браузере (вне Telegram) по ссылке с
  // подписанным initData: ?initData=<...>. Сохраняем в localStorage, чтобы жил между
  // переходами. Только в dev-сборке (в проде этот блок вырезается).
  if (import.meta.env.DEV && !cachedInitData) {
    try {
      const fromQuery = new URLSearchParams(window.location.search).get('initData');
      if (fromQuery) {
        cachedInitData = fromQuery;
        localStorage.setItem('gaz_dev_initdata', fromQuery);
      } else {
        const saved = localStorage.getItem('gaz_dev_initdata');
        if (saved) cachedInitData = saved;
      }
    } catch {
      // no-op
    }
  }

  // Надёжный источник пользователя: парсим из сырого initData, если ещё не получили.
  if (!cachedUser && cachedInitData) cachedUser = userFromRaw(cachedInitData);
}
