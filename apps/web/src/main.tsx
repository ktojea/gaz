import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { initTelegram } from './telegram/telegram';
import { ThemeProvider, useTheme } from './theme/theme';
import { ThemePicker } from './theme/ThemePicker';
import './styles/global.css';

// Готовим Telegram-вьюпорт (безопасно вне Telegram — не падает).
initTelegram();

// Корень: провайдер темы + приложение + модалка первого выбора темы.
function Root() {
  const { chosen } = useTheme();
  return (
    <>
      <App />
      {!chosen && <ThemePicker />}
    </>
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <ThemeProvider>
        <Root />
      </ThemeProvider>
    </StrictMode>,
  );
}
