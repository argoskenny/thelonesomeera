import { defineConfig } from 'vite'
import { packedHDR } from '../../scripts/pack-hdr.mjs'

export default defineConfig({
  plugins: [packedHDR('summer.hdr')],
  server: { fs: { allow: ['..'] } },
  build: {
    chunkSizeWarningLimit: 750,
    rollupOptions: { output: { manualChunks: id => id.includes('node_modules/three/') ? 'engine' : undefined } }
  }
})
