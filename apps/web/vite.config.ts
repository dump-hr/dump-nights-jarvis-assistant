import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, path.resolve(import.meta.dirname, '../..'), '');
  const apiPort = env['PORT'] || 4000;

  return {
    plugins: [react()],
    base: '/',
    resolve: {
      alias: { '@': path.resolve(import.meta.dirname, 'src') },
    },
    server: {
      proxy: {
        '/api': {
          target: `http://localhost:${apiPort}`,
          changeOrigin: true,
        },
      },
    },
    optimizeDeps: {
      include: ['@jarvis/dto'],
    },
    build: {
      commonjsOptions: {
        include: [/node_modules/, /packages\/dto/],
      },
    },
  };
});
