// Self contained file: the loader receives ordinary Blob URLs, including the
// GLB and Web Audio data, so file:// does not need cross-origin requests.
import {build} from 'esbuild'
import fs from 'node:fs'
const js=await build({entryPoints:['src/main.js'],write:false,bundle:true,format:'iife',target:'es2022',minify:true,legalComments:'inline'})
const types={webp:'image/webp',jpg:'image/jpeg',png:'image/png',glb:'model/gltf-binary',wav:'audio/wav',hdr:'application/octet-stream'}
let html=fs.readFileSync('index.html','utf8')
let assets={},credits=[]
for(const file of fs.readdirSync('public',{recursive:true}).sort()){
 const path='public/'+file
 if(!fs.statSync(path).isFile())continue
 const bytes=fs.readFileSync(path),ext=file.split('.').at(-1)
 const name=file.replaceAll('\\','/')
 if(['md','txt'].includes(ext))credits.push(name+'\n'+bytes.toString('utf8'))
 if(ext==='woff2')html=html.replace('url(/'+name+')','url(data:font/woff2;base64,'+bytes.toString('base64')+')')
 if(types[ext])assets['./'+name]=[types[ext],bytes.toString('base64')]
}
const code=`globalThis.__monsoonAssets=Object.create(null);
for(const [key,[type,data]] of Object.entries(${JSON.stringify(assets)})){
 const s=atob(data),bytes=new Uint8Array(s.length);
 for(let i=0;i<bytes.length;i++)bytes[i]=s.charCodeAt(i);
 __monsoonAssets[key]=URL.createObjectURL(new Blob([bytes],{type}));
}
`+js.outputFiles[0].text
html=html.replace('<script type="module" src="./src/main.js"></script>',()=>'<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>\n<pre hidden>'+credits.join('\n\n').replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre>')
fs.mkdirSync('offline',{recursive:true})
fs.writeFileSync('offline/Monsoon-Run.html',html)
console.log(Object.keys(assets).length,'assets,',html.length,'characters')
