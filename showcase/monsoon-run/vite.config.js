import {defineConfig} from 'vite'
export default defineConfig({base:'./',server:{hmr:false,watch:{ignored:['**/*.jpg','**/*.png','**/frames/**','**/run*/**']}},build:{chunkSizeWarningLimit:1200}})
