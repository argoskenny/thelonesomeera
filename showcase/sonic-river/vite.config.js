import { defineConfig } from 'vite'
import { packedHDR } from '../../scripts/pack-hdr.mjs'

export default defineConfig({
  plugins: [packedHDR('summer.hdr')],
  base: '/showcase/sonic-river/',
  server: { fs: { allow: ['..'] } },
  build: {
    outDir: '../../public/showcase/sonic-river',
    emptyOutDir: true,
    chunkSizeWarningLimit: 800,
    rollupOptions: { output: { manualChunks: { graphics: ['three'] } } }
  }
})
