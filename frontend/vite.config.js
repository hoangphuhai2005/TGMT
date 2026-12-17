import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Khi chạy dev: chuyển tiếp /api sang api_server.py (cổng 8000)
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
});
