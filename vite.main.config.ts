import { defineConfig } from 'vite';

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
      entry: 'src/main/index.ts',
      formats: ['cjs'],
      fileName: () => 'index.js',
    },
    outDir: '.vite/main',
    rollupOptions: {
      external: ['electron', 'better-sqlite3'],
    },
  },
});
