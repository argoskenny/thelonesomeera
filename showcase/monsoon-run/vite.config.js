import { packedHDR } from '../../scripts/pack-hdr.mjs'
import {defineConfig} from 'vite'
export default defineConfig({
  plugins: [packedHDR('clouds.hdr', 'sunset_forest_2k.hdr')],
  base:'./',server:{hmr:false,watch:{ignored:['**/*.jpg','**/*.png','**/frames/**','**/run*/**']}},build:{chunkSizeWarningLimit:1200}})
