import { defineConfig } from 'vite';

export default defineConfig({
  base: '/showcase/rongan-after-rain/',
  build: {
    outDir: '../../public/showcase/rongan-after-rain',
    emptyOutDir: true,
    rollupOptions: {
      output: { manualChunks: { three: ['three'] } },
    },
  },
});
