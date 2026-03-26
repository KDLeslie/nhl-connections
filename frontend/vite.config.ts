/* Purpose: Run the frontend app locally and proxy API requests to the backend service. */
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        changeOrigin: true,
        target: 'http://localhost:3100'
      },
      '/ws': {
        changeOrigin: true,
        target: 'ws://localhost:3100',
        ws: true
      }
    }
  }
});
