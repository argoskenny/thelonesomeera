import { defineConfig } from 'vite'
export default defineConfig({
  optimizeDeps: { exclude: ['three/addons/loaders/KTX2Loader.js'] },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/three/build/')) return 'three'
          if (id.includes('/gsap/')) return 'motion'
        },
      },
    },
  },
})
