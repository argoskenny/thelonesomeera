import {build} from 'esbuild'
import fs from 'node:fs'
import http from 'node:http'
const read = file=>fs.readFileSync(file, 'utf8')
async function pack(){
 const {outputFiles} = await build({tsconfigRaw:{},entryPoints:['src/main.js'],bundle:true,minify:true,loader:{'.png':'dataurl'},format:'iife',write:false,legalComments:'inline',target:'es2022'})
 const font = (name,weight)=>'data:font/woff2;base64,'+fs.readFileSync('node_modules/@fontsource/'+name+'/files/'+name+'-latin-'+weight+'-normal.woff2').toString('base64')
 const css=read('src/style.css').replace('LOGOFONT',font('orbitron',600)).replace('BODYFONT',font('space-grotesk',500))
 const html=read('src/index.html').replace('/*STYLE*/',()=>css).replace('/*CODE*/',()=>outputFiles[0].text.replace(/<\/script/ig,'<\\/script'))
 const out='../../public/showcase/neon-deity'
 fs.mkdirSync(out,{recursive:true})
 const licenses=['Three','Orbitron','SpaceGrotesk'].map(n=>read('licenses/'+n+'.txt')).join('\n')
 fs.writeFileSync(out+'/index.html',html+'\n<!--\n'+licenses.replaceAll('--','—')+'\n-->')
 fs.copyFileSync('art/cover.webp',out+'/cover.webp')
 console.log('Standalone build ready')
}
await pack()
if(process.argv.includes('--serve')){
 let timer
 for(const dir of ['art','src'])fs.watch(dir,()=>{clearTimeout(timer);timer=setTimeout(()=>pack().catch(console.error),150)})
 http.createServer((req,res)=>{
   if(!/^\/(\?|$|NEON-DEITY.html)/.test(req.url)){res.writeHead(404);res.end();return}
   res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'})
   fs.createReadStream('../../public/showcase/neon-deity/index.html').pipe(res)
 }).listen(4189,'127.0.0.1',()=>console.log('http://127.0.0.1:4189/'))
}
