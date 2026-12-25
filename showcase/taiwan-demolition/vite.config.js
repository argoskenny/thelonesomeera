import { packedHDR } from '../../scripts/pack-hdr.mjs'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [packedHDR('summer.hdr')],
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
