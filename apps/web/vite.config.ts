import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Конфиг Vite для мини-аппы gaz.
// Папка design-reference — эталон дизайна, в сборку не входит (лежит вне src).
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    // Локальная разработка: /api проксируем на локальный NestJS (same-origin, как в проде через nginx).
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  preview: {
    host: true,
    port: 5173,
  },
});
