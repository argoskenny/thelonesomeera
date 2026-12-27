// Usage: node test/compare.mjs <before directory> <after directory> <output.html>
// An offline viewer of the original, unmodified JPEGs produced by look.mjs.
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const [, , before, after, output] = process.argv
const frames = {}
async function records(dir) {
  return JSON.parse(await readFile(join(dir, 'shots.json'), 'utf8'))
}
const [a, b] = await Promise.all([records(before), records(after)])
const fields = ['time', 'mode', 'hits', 'night', 'position', 'lens', 'rotation', 'hands', 'quality']
for (const id of Object.keys(a)) {
  for (const key of fields) {
    const original = [a[id][key]].flat(2)
    const next = [b[id][key]].flat(2)
    assert.equal(original.length, next.length)
    original.forEach((v, i) => assert.ok(v === next[i] || Math.abs(v - next[i]) < 1e-8, id + ' differs in ' + key))
  }
  frames[id] = await Promise.all(
    [before, after].map(
      async (dir) => 'data:image/jpeg;base64,' + (await readFile(join(dir, id + '.jpg'))).toString('base64'),
    ),
  )
}
console.log('Matched', Object.keys(frames).length, 'poses and camera transforms')
const html = `<!doctype html>
<html lang="zh-Hant"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>西門町街頭藝人模擬器 · Before / After</title>
<style>
*{box-sizing:border-box}body{background:#0e0b16;color:#fff5da;margin:0;font:600 14px/1.4 system-ui,"PingFang TC",sans-serif}
main{display:grid;place-items:center;align-content:center;gap:12px;padding:14px 8px;min-height:100svh}
header,nav,footer{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px}
h1{font-size:clamp(15px,3.9vw,22px);letter-spacing:.05em;margin:0 10px 0 0}
button,select{appearance:none;cursor:pointer;background:#251e34;border:1px solid #554866;border-radius:8px;padding:8px 12px;color:inherit;font:inherit}
select{background:#373043 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='8'%3E%3Cpath fill='none' stroke='white' d='M1 1l6 6 6-6'/%3E%3C/svg%3E") no-repeat right 10px center;padding-right:32px}
button[aria-pressed=true]{background:#ffd554;border-color:#ffd554;color:#211526}
#comparison{width:min(100%,1440px,calc((100svh - 178px)*16/9));position:relative;background:#171021;aspect-ratio:16/9;overflow:hidden;border-radius:8px;--split:50%;touch-action:none;cursor:ew-resize}
#comparison.phone{aspect-ratio:390/844;width:min(100%,780px,calc((100svh - 178px)*390/844))}
img,input{position:absolute;inset:0;width:100%;height:100%;display:block;margin:0;pointer-events:none}
#new{clip-path:inset(0 0 0 var(--split))}
input{opacity:0;cursor:ew-resize}
#comparison:focus-within{outline:solid 3px #ffdc64}
i{position:absolute;background:#ffe8a0;box-shadow:0 0 6px #15112180;top:0;bottom:0;width:2px;left:var(--split);transform:translateX(-50%);pointer-events:none}
i::after{content:"‹  ›";white-space:pre;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);border-radius:50%;background:#ffdc64;color:#1b1026;text-align:center;font:bold 21px/34px system-ui;width:34px;box-shadow:0 2px 10px #100b19a0}
footer{font-size:12px;gap:14px;color:#ced0e1}footer button{border-color:transparent;color:#ffe698}
@media(max-width:420px){button,select{font-size:12px;padding:9px}select{padding-right:29px}main{gap:9px}}
</style>
<main>
<header><h1>西門町街頭藝人模擬器</h1><select id="device" aria-label="視窗大小 / View">
<option value="desktop">桌機</option><option value="phone">手機</option></select><button id="lang">EN</button></header>
<nav><button data-scene="menu">主選單</button><button data-scene="balls">三球交叉</button><button data-scene="fire">火把危機</button><button data-scene="taiwan">台味大亂鬥</button></nav>
<div id="comparison"><img id="old" alt="升級前 / Before"><img id="new" alt="升級後 / After"><i></i><input id="wipe" type="range" min="0" max="100" value="50" step="0.1" aria-label="升級前畫面比例 / Original view percentage"></div>
<footer><button id="before">升級前</button><span id="hint">左右拖曳比較</span><button id="after">升級後</button></footer>
</main>
<script>
const photos=__PHOTOS__
const byId=id=>document.getElementById(id)
const view=byId('comparison'), device=byId('device'), wipe=byId('wipe')
const tabs=Array.from(document.querySelectorAll('nav button'))
let scene='fire', en=false
function slide(p) {
 wipe.value=p
 view.style.setProperty('--split',wipe.value+'%')
}
function select(){
  const pair=photos[device.value+'-'+scene]
  byId('old').src=pair[0];byId('new').src=pair[1]
  view.classList.toggle('phone',device.value==='phone')
  tabs.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.scene===scene)))
  slide(50)
}
function drag(e){
 if(view.hasPointerCapture(e.pointerId)){
  const box=view.getBoundingClientRect()
  slide((e.clientX-box.left)*100/box.width)
 }
}
device.value=innerWidth<760?'phone':'desktop'
device.onchange=select
tabs.forEach(button=>button.onclick=()=>{scene=button.dataset.scene;select()})
wipe.oninput=()=>slide(wipe.value)
view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);drag(e)}
view.onpointermove=drag
byId('before').onclick=()=>slide(100)
byId('after').onclick=()=>slide(0)
const labels=Array.from(document.querySelectorAll('h1,option,nav button,footer button,footer span'))
const zh=labels.map(el=>el.textContent)
const english=['Ximending Busker Simulator','Desktop','Phone','Menu','Balls','Torches','Taiwan','Before','Drag to compare','After']
byId('lang').onclick=()=>{
 en=!en;document.documentElement.lang=en?'en':'zh-Hant'
 labels.forEach((el,i)=>el.textContent=(en?english:zh)[i])
 byId('lang').textContent=en?'中':'EN'
}
select()
</script></html>`
await writeFile(output, html.replace('__PHOTOS__', JSON.stringify(frames)))
