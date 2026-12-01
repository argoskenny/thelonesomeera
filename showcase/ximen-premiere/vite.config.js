import { defineConfig } from 'vite';

export default defineConfig({
  base: '/showcase/ximen-premiere/',
  build: {
    outDir: '../../public/showcase/ximen-premiere',
    emptyOutDir: true,
    rollupOptions: { output: { manualChunks: { three: ['three'] } } },
  },
});
