import { packedHDR } from '../../scripts/pack-hdr.mjs'
import { defineConfig } from 'vite'
export default defineConfig({
  plugins: [packedHDR('maps/sky.hdr')],
})
