// Провайдер темы (светлая/тёмная) на CSS-переменных.
// Хранит выбор в localStorage['gaz_theme'] и ставит data-theme на #root и <html>.
// Если выбора ещё нет — показывает модалку первого выбора (см. ThemePicker в App/main).
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Theme = 'light' | 'dark';
const STORAGE_KEY = 'gaz_theme';

type ThemeCtx = {
  theme: Theme; // текущая применённая тема
  chosen: boolean; // сделан ли явный выбор (иначе показываем модалку)
  setTheme: (t: Theme) => void; // выбрать/сменить тему (сохраняется)
};

const Ctx = createContext<ThemeCtx | null>(null);

function readStored(): Theme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

function systemPref(): Theme {
  try {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

// Применяем тему к корню: и на <html>, и на #root — стили работают в любом случае.
function apply(theme: Theme) {
  const root = document.documentElement;
  const app = document.getElementById('root');
  root.setAttribute('data-theme', theme);
  if (app) app.setAttribute('data-theme', theme);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const stored = readStored();
  // Пока выбор не сделан — показываем предпросмотр по системной теме (или её же в модалке).
  const [theme, setThemeState] = useState<Theme>(stored ?? systemPref());
  const [chosen, setChosen] = useState<boolean>(stored != null);

  useEffect(() => {
    apply(theme);
  }, [theme]);

  const setTheme = useCallback((t: Theme) => {
    try {
      localStorage.setItem(STORAGE_KEY, t);
    } catch {
      /* приватный режим — просто не сохранится */
    }
    setThemeState(t);
    setChosen(true);
  }, []);

  const value = useMemo<ThemeCtx>(() => ({ theme, chosen, setTheme }), [theme, chosen, setTheme]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
