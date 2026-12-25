import { packedHDR } from '../../scripts/pack-hdr.mjs'
import {defineConfig} from 'vite'
export default defineConfig({
  plugins: [packedHDR('assets/clouds.hdr', 'assets/sunset_forest_2k.hdr')],
  base:'./',
  server:{hmr:false},
  build:{chunkSizeWarningLimit:1100}
})
