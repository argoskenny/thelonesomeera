import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/showcase/forme/',
  plugins: [react()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 620,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          motion: ['gsap', 'gsap/ScrollTrigger', 'lenis'],
          ui: ['react', 'react-dom'],
        },
      },
    },
  },
})
