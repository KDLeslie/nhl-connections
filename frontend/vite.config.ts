/* Purpose: Run the frontend app locally and proxy API requests to the backend service. */
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

function shouldIgnoreProxySocketError(error: unknown) {
  if (!(error instanceof Error)) {
    return false;
  }

  const nodeError = error as NodeJS.ErrnoException;
  return nodeError.code === 'EPIPE' || nodeError.code === 'ECONNRESET';
}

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
        ws: true,
        configure(proxy) {
          proxy.on('error', (error) => {
            if (shouldIgnoreProxySocketError(error)) {
              return;
            }

            // Keep non-transient proxy failures visible during local development.
            console.error('[vite-proxy] websocket proxy error', error);
          });
        }
      }
    }
  }
});
