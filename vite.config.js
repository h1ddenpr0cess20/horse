import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { port: 5399, host: '127.0.0.1' },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  worker: { format: 'es' },
});
