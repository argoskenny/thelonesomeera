import { defineConfig } from 'vite'

export default defineConfig({
  base: '/showcase/linfini/',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: { three: ['three'], motion: ['gsap', 'gsap/ScrollTrigger', 'lenis'] },
      },
    },
  },
})
