import { defineConfig } from 'vite';

export default defineConfig({
  // Relative URLs so the bundle also runs from capacitor:// and file-like origins.
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
});
