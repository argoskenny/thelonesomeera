import {chromium} from 'playwright-core'
import {fileURLToPath} from 'node:url'
const dir=new URL('../../checks/',import.meta.url)
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
 const page=await browser.newPage({viewport:{width:1600,height:900}})
 page.on('console',m=>console.log(m.text().slice(-2600)))
 page.on('pageerror',m=>console.log(m))
 await page.goto(new URL('../Steamrunner.html',import.meta.url).href)
 await page.waitForFunction(()=>window.go!=null,undefined,{timeout:12000})
 for(const s of process.argv.slice(2).map(Number)){
    console.log(s,await page.evaluate(s=>window.go(s),s))
    await page.screenshot({path:fileURLToPath(new URL('ingame'+s+'.jpg',dir)),quality:91})
 }
}finally{await browser.close()}
