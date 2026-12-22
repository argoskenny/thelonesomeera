// Brass field-guide engravings use the silhouettes and attack colours in the world.
const plate=(color,shape)=>'<svg aria-hidden="true" viewBox="0 0 64 48" style="color:'+color+'" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">'+shape+'</svg>'
const wasp=plate('#77efff',`
 <path d="M25 18 17 10 3 8l3 12 15 6m18-8 8-8 14-2-3 12-15 6M9 14l9 2 4 5m33-7-9 2-4 5M26 31l-10 3-3 6m25-9 10 3 3 6M29 34l3 8 3-8"/>
 <circle cx="32" cy="24" r="10"/><circle cx="32" cy="24" r="5"/><circle cx="32" cy="24" r="2" fill="currentColor"/>
 <path d="M28 14l-3-7m11 7 3-7M22 26h-7m27 0h7"/>`)
const sentry=plate('#ff8768',`
 <path d="M29 5h6l1 7 10 6v15l-8 7H26l-8-7V18l10-6 1-7ZM18 24h-7v9h6m29-9h7v9h-6M2 28h9m42 0h9M26 16h12m-9 20h6"/>
 <path d="m32 19 9 6-9 7-9-7z"/><path d="m32 22 5 3-5 4-5-4z" fill="currentColor"/>`)
const ram=plate('#ffbf61',`
 <path d="M21 17 9 14 4 5l1 15 12 7m26-10 12-3 5-9-1 15-12 7M16 21l9-9h14l9 9-7 11-2 8H25l-2-8-7-11Z"/>
 <path d="m21 21 8 3v4l-6-2zM43 21l-8 3v4l6-2z" fill="currentColor"/>
 <path d="m27 15 5 6 5-6m-13 19 5-3h6l5 3m-11 2v1m6-1v1M32 6v6"/>`)
export function briefing(key,pad,buttons){
 const [a,b,,lt]=buttons
 const line=(symbol,name,detail,keys)=>'<li>'+symbol+'<div><strong>'+name+'</strong><small>'+detail+'</small></div>'+key(...keys)+'</li>'
 return '<section class="brief"><header>第二關　／　進階</header><h2>潮汐要塞</h2>'+
  '<p>帝國封鎖了水閘。穿過渦輪機殿，搭上風暴專列，在繫纜斷電前趕回曙光號。</p><ul>'+
  line(wasp,'虎蜂機兵','跳過藍色低空電索',[pad?a:'Space'])+
  line(sentry,'弧光哨衛','滑過紅色掃射光束',[pad?b:'Ctrl'])+
  line(ram,'破城鐵牛','往兩側閃開直線衝撞',pad?['左搖桿']:['A','D'])+
  '</ul><p class="charge">'+key(pad?lt:'右鍵')+' 鉤住藍心金環，每處可延長登船時間 1 秒。</p></section>'
}
const wall=plate('#fdd08b','<path d="M8 6v36h9V6zM8 18h9M8 30h9M21 36l8-6 4-12 12 4 7-6M34 19l-8-6-6 5m11 9 10 3 4 10"/><circle cx="38" cy="11" r="4"/>')
const hook=plate('#98f6f1','<circle cx="32" cy="13" r="8"/><circle cx="32" cy="13" r="4"/><path d="M32 2v4m0 15v17m-7-6c0 14 17 14 17-1v-5l-5 5m-24-9 6 5 1-7m31 2-6 5-1-7"/>')
const beast=plate('#ff9168','<path d="M6 5l14 11 5-6h14l5 6L58 5l-3 17-7 5-5 13-11 5-11-5-5-13-7-5zM23 30l5 9 4-4 4 4 5-9-9 3zM32 5v19M10 14l9 7m35-7-9 7"/><path fill="currentColor" d="M21 21l8 3v3l-6-1zm22 0-8 3v3l6-1z"/>')
export function forgeBrief(key,pad,[a,b,,lt,rt]){
 const line=(symbol,name,detail,k)=>'<li>'+symbol+'<div><strong>'+name+'</strong><small>'+detail+'</small></div>'+key(k)+'</li>'
 return '<section class="brief"><header>第三關　／　極限</header><h2>熔爐禁區</h2>'+
  '<p>熔爐即將引爆。穿越爐心，突破饕餮的火網，從牠身下滑過，衝出逃生口登上曙光號。</p><ul>'+
  line(wall,'飛簷走壁','貼牆起跳，到牆尾再蹬跳',pad?a:'Space')+
  line(hook,'空中接鉤','在斷口按住，擺向對面再放開',pad?lt:'右鍵')+
  line(beast,'饕餮封鎖','跳斷橋、側移避彈、滑過光束',pad?b:'Ctrl')+
  '</ul><p class="charge">遇到藍色箭紋，起跳後按 '+key(pad?rt:'左鍵')+' 突進。</p></section>'
}
