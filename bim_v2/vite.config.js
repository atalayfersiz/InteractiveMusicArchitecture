import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  optimizeDeps: {
    exclude: ['web-ifc'],
  },
  build: {
    target: 'esnext',
  },
  server: {
    port: 5173,
    fs: {
      allow: ['..'],
    },
  },
});
