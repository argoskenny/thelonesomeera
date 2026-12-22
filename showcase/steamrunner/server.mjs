import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const port=Number(process.env.PORT||4317)
createServer(async (req,res)=>{
 if(!['/','/index.html','/Steamrunner.html'].includes(req.url.split('?')[0])){ res.writeHead(404); res.end();return }
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
 res.end(await readFile(new URL('./Steamrunner.html',import.meta.url)))
}).listen(port,'127.0.0.1',()=>console.log('STEAMRUNNER http://127.0.0.1:'+port+'/'))
