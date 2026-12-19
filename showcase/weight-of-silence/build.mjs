import {mkdirSync, copyFileSync} from 'node:fs'
import {build} from 'esbuild'
import {readFileSync as read, writeFileSync} from 'node:fs'
const {outputFiles}=await build({tsconfigRaw:{},entryPoints:['src/main.js'],bundle:true,write:false,format:'iife',target:'es2022',minify:true,loader:{'.webp':'dataurl','.bin':'binary'}})
const html=read('src/page.html','utf8').replace('ROMAN',()=>read('assets/roman.woff2').toString('base64')).replace('/*BUNDLE*/',()=>outputFiles[0].text.replaceAll('</script','<\\/script'))
const license=['THREE-LICENSE.txt','OFL.txt'].map(name=>read('assets/'+name,'utf8')).join('\n')
writeFileSync('index.html',html+'\n<!--\n'+license.replaceAll('--','—')+'\n-->')
console.log('Built index.html',Math.round(html.length/1e4)/100,'MB')

const output = '../../public/showcase/weight-of-silence'
mkdirSync(output, { recursive: true })
copyFileSync('index.html', output + '/index.html')
copyFileSync('assets/cover.webp', output + '/cover.webp')
