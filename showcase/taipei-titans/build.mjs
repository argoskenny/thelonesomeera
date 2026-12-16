import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
const dev=process.argv.includes('--qa')
const opts={tsconfigRaw:{},bundle:true,minify:true,write:false,target:'es2022',loader:{'.wav':'binary','.jpg':'dataurl','.hdr':'binary','.woff2':'dataurl'},legalComments:'inline'}
const [js,css]=await Promise.all([build({...opts,entryPoints:['src/main.js'],define:{__QA__:String(dev)}}),build({...opts,entryPoints:['src/main.css']})])
const files=['three','@fontsource/anton','@fontsource/ibm-plex-mono','@fontsource/barlow-condensed']
const notices=files.map(n=>n+'\n'+read('node_modules/'+n+'/LICENSE','utf8')).join('\n')
const html=read('index.html','utf8').replace('/*JS*/',()=>js.outputFiles[0].text).replace('/*CSS*/',()=>css.outputFiles[0].text)+'\n<!--\n'+notices.replaceAll('--','—')+'\n-->'
mkdirSync('dist',{recursive:true})
write(dev?'tests/.qa.html':'dist/index.html',html)
console.log(dev?'QA':'Release',(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB')
