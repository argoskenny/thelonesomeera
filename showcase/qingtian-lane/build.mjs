import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
async function bundle(){
  const b=await build({
    entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',target:'es2020',
    loader:{'.png':'dataurl','.webp':'dataurl','.jpg':'dataurl'},write:false,legalComments:'inline'
  })
  const three=readFileSync('node_modules/three/LICENSE','utf8')
  const txt=readFileSync('src/page.html','utf8').replace('<!-- APP -->',()=>'<script>'+b.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>')
  return Buffer.from(txt.replace('<!-- LICENSE -->',()=>'<!--\n'+three+'\n-->'))
}
if(process.argv.includes('--serve')){
  const port=Number(process.env.PORT||4397)
  createServer(async(req,res)=>{
    if(req.url.split('?')[0]!=='/'){res.writeHead(404);res.end();return}
    try{
      const html=await bundle()
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Length':html.length})
      res.end(html)
    }catch(e){res.writeHead(500);res.end(String(e))}
  }).listen(port,'127.0.0.1',()=>console.log('After Rain • http://127.0.0.1:'+port))
}else{
  const b=await bundle()
  writeFileSync('AfterRain.html',b)
  console.log('AfterRain.html • '+(b.length/1048576).toFixed(2)+' MiB')
}
