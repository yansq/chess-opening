import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': '/src',
      '@main': '/src/main',
      '@renderer': '/src/renderer',
      '@shared': '/src/shared',
    },
  },
  build: {
    lib: {
      entry: 'src/main/preload.ts',
      formats: ['cjs'],
      fileName: () => 'preload.js',
    },
    outDir: '.vite/preload',
    rollupOptions: {
      external: ['electron'],
    },
  },
});
