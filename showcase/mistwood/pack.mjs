// Produce a self-contained HTML build. Blob URLs keep Three's loaders and
// texture decoders identical on file: and on the development server.
import { build } from 'esbuild'
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises'
import { extname } from 'node:path'
const read = path=>readFile(path,'utf8')
const mime={'.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.hdr':'application/octet-stream','.glb':'model/gltf-binary'}
const assets={}
for(const path of (await readdir('public/assets',{recursive:true})).sort()) {
  if(!mime[extname(path)])continue
  const data=await readFile('public/assets/'+path)
  assets['./assets/'+path.replaceAll('\\','/')]=[mime[extname(path)],data.toString('base64')]
}
const licenses=[]
for(const path of ['ASSETS.md','AUDIO-LICENSES.md','TERRAIN-LICENSES.md','FOREST-LICENSES.md','THREE-LICENSE.txt'])licenses.push(await read(path))
const css=await read('src/style.css')
const bundle=await build({entryPoints:['src/main.js'],platform:'browser',target:'es2022',format:'iife',minify:true,bundle:true,write:false,legalComments:'inline'})
const js=bundle.outputFiles[0].text
const start=`
  (() => {
    const bytes=${JSON.stringify(assets)}, urls=new Map();
    globalThis.mistwoodAsset=path=>{
      if(!Object.hasOwn(bytes,path))return path;
      if(urls.has(path))return urls.get(path);
      const [type,encoded]=bytes[path];
      const raw=atob(encoded);
      const data=new Uint8Array(raw.length);
      for(let j=0;j<raw.length;j++)data[j]=raw.charCodeAt(j);
      const src=URL.createObjectURL(new Blob([data],{type}));
      urls.set(path,src);bytes[path]=null;
      return src;
    };
  })();
`
const page=(await read('index.html'))
  .replace('<link rel="stylesheet" href="./src/style.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="./src/main.js"></script>',()=>
    '<script type="text/plain" id="credits">'+licenses.join('\n\n')+'</script>\n<script>'+start+js.replace(/<\/script/gi,'<\\/script')+'</script>')
await mkdir('standalone',{recursive:true})
await writeFile('standalone/Mistwood.html',page)
console.log(Object.keys(assets).length,'resources,', (Buffer.byteLength(page)/1048576).toFixed(2),'MiB')
