import { defineConfig } from 'vite'

export default defineConfig({
  base: '/showcase/taiwan-demolition/',
  build: {
    outDir: '../../public/showcase/taiwan-demolition',
    emptyOutDir: true,
    chunkSizeWarningLimit: 2600,
    rollupOptions: { output: { manualChunks: {
      physics: ['@dimforge/rapier3d-compat'],
      graphics: ['three']
    } } }
  }
})
