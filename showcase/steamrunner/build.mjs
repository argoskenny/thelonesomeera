import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'

const check=process.argv.includes('--check')
const [source,css,license]=await Promise.all(
  ['src/index.html','src/style.css','node_modules/three/LICENSE'].map(f=>readFile(f,'utf8'))
)
const bundle=await build({
  entryPoints:['src/main.js'],bundle:true,write:false,minify:true,
  format:'iife',target:'es2021',loader:{'.jpg':'dataurl','.png':'dataurl'},
  define:{'QA':JSON.stringify(check)}
})
const game=bundle.outputFiles[0].text.replaceAll('</script','<\\/script')
if(!check&&game.includes('window.sr=')) throw new Error('Test harness leaked into release')
const html=source.replace('/*STYLE*/',()=>css).replace('/*GAME*/',()=>game)
  .replace('</body>',()=>('<!-- Three.js r180\n'+license+'-->\n</body>'))
await writeFile(check?'Steamrunner.check.html':'Steamrunner.html',html)

if(!check&&process.argv.includes('--publish')){
  const {copyFile,mkdir}=await import('node:fs/promises')
  const out='../../public/showcase/steamrunner'
  await mkdir(out,{recursive:true})
  await writeFile(out+'/index.html',html.replace(/[ \t]+$/gm,''))
  await copyFile('cover.webp',out+'/cover.webp')
}
