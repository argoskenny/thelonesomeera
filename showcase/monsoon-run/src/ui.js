import {course,clamp,seed,smooth} from './course.js'
const {PI,sin,cos,max,min,abs,round}=Math
const amber='#ffbd16',white='#f7f6ef',ink='#0f1414'
const face='"Geist", "PingFang TC","Microsoft JhengHei",sans-serif'
const mono='"Mono",monospace',anton='"Anton",Impact,sans-serif'
const pad=(n,p=2)=>String(n).padStart(p,'0')
export const clock=t=>!Number.isFinite(t)?'--:--.---':pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))+'.'+pad(Math.floor(t*1000)%1000,3)

function wordmark(){
  const canvas=document.createElement('canvas')
  canvas.width=1352;canvas.height=676
  const ctx=canvas.getContext('2d'),rand=seed(1234)
  ctx.setTransform(1,0,-.194,1,115,0)
  ctx.fillStyle=white;ctx.font='346px '+anton;ctx.letterSpacing='-4px'
  ctx.fillText('MONSOON',4,317,1225)
  ctx.font='363px '+anton;ctx.fillStyle=amber;ctx.fillText('RUN',10,643,538)
  ctx.globalCompositeOperation='destination-out'
  for(let i=0;i<36000;i++){
   let x=rand()*1300,y=rand()*673
   let a=.015+rand()**5*.74
   ctx.fillStyle='rgba(0,0,0,'+a+')'
   ctx.fillRect(x,y,rand()**4*7+.3,rand()*3.3)
   if(i%12===0){
    ctx.fillStyle='rgba(0,0,0,'+a*.64+')'
    ctx.fillRect(x,y,2+rand()**3*71,.5+rand()*2)
   }
  }
  return canvas
}
const notes=course.bends.map(([s,b,deg])=>({s,b,dir:Math.sign(deg),label:abs(deg)>90?'髮夾彎':abs(deg)>43?'急彎':'彎',speed:abs(deg)>90?45:abs(deg)>43?65:80}))
notes.push({s:235,b:259,label:'深水　窄橋'},{s:974,b:996,label:'涉水'},{s:1380,b:1400,label:'涉水'},{s:2268,b:2284,label:'涉水'},{s:course.length,b:course.length+10,label:'終點'})
notes.sort((a,b)=>a.s-b.s)
export async function interfaceLayer(){
 await Promise.all(['340px Anton','600 18px Geist','15px Mono'].map(f=>document.fonts.load(f)))
 const title=wordmark(),canvas=document.querySelector('#ui'),c=canvas.getContext('2d')
 let W,H,S,areas=[],hover='',pointer=[-1,-1],action=()=>{},small=false
 function resize(w,h){
  const dpi=min(2,devicePixelRatio,2560/w)
  canvas.width=round(w*dpi);canvas.height=round(h*dpi)
  small=w/h<1.14
  S=small?canvas.width/800:min(canvas.width/1480,canvas.height/900)
  W=canvas.width/S;H=canvas.height/S
  c.setTransform(S,0,0,S,0,0)
 }
 function get(x,y){
  return areas.find(a=>x>=a.x&&y>=a.y&&x<=a.x+a.w&&y<=a.y+a.h)?.name||''
 }
 function move(e){
   pointer=[e.clientX*W/innerWidth,e.clientY*H/innerHeight];hover=get(...pointer)
   canvas.style.cursor=hover?'pointer':'default'
 }
 canvas.addEventListener('pointermove',move)
 canvas.addEventListener('pointerdown',e=>{move(e);if(hover)action(hover)})
 canvas.addEventListener('pointerleave',()=>{hover='';pointer=[-1,-1]})
 const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const poly=(pts,color,stroke=0)=>{
  c.beginPath();for(const [x,y] of pts)c.lineTo(x,y)
  if(stroke){c.lineWidth=stroke;c.strokeStyle=color;c.stroke()}else{c.closePath();c.fillStyle=color;c.fill()}
 }
 const slash=(x,y,w,h,col,k=.179)=>poly([[x+k*h,y],[x+w+k*h,y],[x+w,y+h],[x,y+h]],col)
 const text=(str,x,y,size,color=white,bold=600,font=face,align='left',spacing=0)=>{
  c.font=bold+' '+size+'px '+font;c.textBaseline='middle';c.textAlign=align;c.fillStyle=color
  const label=window.tleLanguage?.text(String(str)) ?? String(str)
  const translated=label!==String(str)
  c.letterSpacing=(translated?0:spacing)+'px'
  if(translated)c.fillText(label,x,y,Math.max(size*3,c.measureText(String(str)).width*1.35))
  else c.fillText(label,x,y)
  c.letterSpacing='0px'
 }
 const line=(x,y,a,b,col,w=1)=>poly([[x,y],[a,b]],col,w)
 const arc=(x,y,r,a,b,col,k=2)=>{
   c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=k;c.strokeStyle=col;c.stroke()
 }
 const gradient=(a,b,d,e,stops)=>{
  const g=c.createLinearGradient(a,b,d,e)
  for(let [p,col] of stops)g.addColorStop(p,col)
  box(0,0,W,H,g)
 }
 const stripes=(x,y,h=25,col=amber)=>{
  for(let i=0;i<3;i++)slash(x+i*h*.41,y,h*.265,h,col,.32)
 }
 function icon(kind,x,y,scale,col){
   c.save();c.translate(x,y);c.scale(scale,scale);c.lineJoin='round';c.lineCap='round'
   const path=(p,w=2)=>poly(p,col,w)
   if(kind==='keys'){
     path([[-14,-9],[14,-9],[14,9],[-14,9],[-14,-9]],1.8)
     for(let j=-1;j<=0;j++)for(let i=-2;i<=2;i++)box(i*5-1,j*5-1,2.3,2.3,col)
     line(-6,5,6,5,col,1.8)
   }else if(kind==='sound'||kind==='mute'){
    path([[-12,-4],[-7,-4],[0,-10],[0,10],[-7,4],[-12,4],[-12,-4]])
    if(kind==='sound'){for(let r of [7,12])arc(0,0,r,-.79,.79,col,2.1)}
    else{line(5,-4,13,4,col,2.2);line(5,4,13,-4,col,2.2)}
   }else if(kind==='pause'){
     box(-7,-9,4.7,18,col);box(2.4,-9,4.7,18,col)
   }else if(kind==='expand'||kind==='shrink'){
     for(let j=0;j<4;j++){c.rotate(PI/2);path(kind==='expand'?[[4,-11],[11,-11],[11,-4]]:[[4,-11],[4,-4],[11,-4]])}
   }else if(kind==='time'){
     arc(0,1,10,0,2*PI,col);line(-3,-13,3,-13,col,2);line(0,1,4,-4,col,2);line(8,-7,10,-9,col,2)
   }else if(kind==='trophy'){
     path([[-8,-10],[8,-10],[7,-3],[5,2],[0,5],[-5,2],[-7,-3],[-8,-10]])
     path([[-8,-8],[-13,-8],[-12,-3],[-7,0]]);path([[8,-8],[13,-8],[12,-3],[7,0]])
     line(0,5,0,10,col,2);line(-5,11,5,11,col,2)
   }else if(kind==='flag'){
     for(let j=0;j<3;j++)for(let i=0;i<4;i++)if((i+j)%2===0)box(-9+i*5,-10+j*5,5,5,col)
     line(-10,-10,-10,11,col,2)
   }else if(kind==='rain'){
     arc(-6,0,6,PI*.52,PI*1.53,col)
     arc(1,-3,7,PI*1.09,PI*2.01,col);arc(9,1.5,4.5,-PI*.57,PI*.5,col)
     line(-6,6,9,6,col,2);line(-4,10,-7,15,col,2);line(3,10,0,15,col,2);line(10,10,7,15,col,2)
   }
   c.restore()
 }
 function control(key,sym,x,y){
   let hot=hover===key
   slash(x-24,y-24,47,46,hot?'#f9bb21':'rgba(9,15,15,.59)',.09)
   icon(sym,x+1,y,.84,hot?ink:white)
   areas.push({x:x-24,y:y-24,w:50,h:49,name:key})
 }
 function button(name,label,x,y,w,main=false,key=''){
   const hot=hover===name,h=main?70:62
   const col=main?ink:white
   if(main){
    slash(x,y,w,h,hot?'#ffda66':amber)
    slash(x+w+6,y,5,h,amber)
    slash(x+w+16,y,3,h,amber)
    poly([[x+33,y+25],[x+33,y+45],[x+49,y+35]],ink)
    text(label,x+68,y+36,23,ink,900,face,'left',3)
    if(key){
      c.strokeStyle='#2920089e';c.lineWidth=1.5;c.beginPath();c.roundRect(x+w-84,y+20,65,29,4);c.stroke()
      text(key,x+w-51,y+36,14,ink,800,mono,'center',.5)
    }
   }else{
    slash(x,y,w,h,hot?'#3b4546ed':'#0a1112c9')
    if(name==='help')icon('keys',x+34,y+h*.5,.85,amber)
    text(label,x+w/2+(name==='help'?20:4),y+h/2+1,19,col,700,face,'center',2)
   }
   areas.push({x,y,w:w+11,h,name})
 }
 function menu(g){
   gradient(0,0,W,0,[[0,'#030a0cf0'],[.26,'#0310159e'],[.64,'#03101400']])
   gradient(0,0,0,H,[[0,'#0312194e'],[.24,'#04141900'],[.64,'#00000000'],[1,'#020809bd']])
   const x=small?50:W*.061,y=small?H*.098:Math.max(68,H*.49-270)
   const w=small?579:min(632,W*.383)
   const factor=w/602
   c.save();c.translate(x,y);c.scale(factor,factor)
   stripes(36,-10,26)
   text('暴雨林道',90,4,26,white,850,face,'left',13)
   c.drawImage(title,-11,34,627,313.5)
   text('SS 01',10,383,18,amber,800,mono,'left',1)
   line(94,373,94,393,'#cfe2dd78',1.4)
   text((course.length/1000).toFixed(2)+' KM',115,383,18,white,600,mono,'left',1)
   line(223,373,223,393,'#cfe2dd78',1.4)
   text(course.checks.length+' 個檢查點',245,383,17,white,600,face,'left',2)
   c.restore()
   const by=small?H-258:y+factor*451
   button('start','開始挑戰',x-1,by,288,true,g.touch?'':g.pad?'A':'ENTER')
   button('help','操作說明',x+333,by+4,181)
   const bot=H-57
   if(!small){
    icon('rain',x+12,bot-3,.81,'#d1dddb')
    text('暴雨',x+43,bot,16,'#e9efec',600,face,'left',3)
    text('/',x+112,bot,16,'#91a49f',500,mono)
    text('黃昏',x+143,bot,16,'#e9efec',600,face,'left',3)
   }
   const rx=W-(small?52:W*.048)
   icon('trophy',rx-264,bot,.84,amber)
   text('最佳紀錄',rx-237,bot,16,white,600,face,'left',2)
   text(clock(g.best),rx,bot,21,white,600,mono,'right')
   control('sound',g.mute?'mute':'sound',rx-61,65)
   control('full',document.fullscreenElement?'shrink':'expand',rx,65)
 }
 function help(g){
   box(0,0,W,H,'#030a0dd9')
   const x=W/2-310,y=H/2-312
   stripes(x,y+3,29);text('操作說明',x+64,y+18,31,white,900,face,'left',5)
   const rows=[['加速','W  /  ↑','RT'],['煞車、倒車','S  /  ↓','LT'],['轉向','A  D  /  ←  →','左搖桿'],['手煞車','Space','A'],['切換視角','C','Y'],['車輛復位  +3 秒','R','X'],['暫停、繼續','Esc  /  P','選單'],['重新挑戰','N','檢視']]
   if(g.touch){
     const labels=['油門','煞車（停車後長按倒車）','◀  /  ▶','手煞車','視角','復位','暫停 / 繼續駕駛','暫停 → 重新挑戰']
     rows.forEach((row,i)=>{row[1]=labels[i];row[2]=''})
   }
   for(const [j,arr] of [g.touch?['操作','觸控','']:['操作','鍵盤','Xbox'],...rows].entries()){
    const yy=y+93+j*53
    for(let k=0;k<3;k++)text(arr[k],x+[0,256,540][k],yy,j?19:16,j?white:amber,650)
    line(x,yy+26,x+620,yy+26,'#ffffff2e')
   }
   button('back','返回',x+158,y+580,271,true,g.touch?'':g.pad?'B':'ESC')
 }
 function meter(g){
   const v=g.car,gear=v.gear,rpm=clamp(v.rpm/8000)
   c.save();c.translate(g.touch?W/2:W-165,H-139)
   if(g.touch&&small)c.scale(.78,.78)
   const bg=c.createRadialGradient(0,0,4,0,0,164)
   bg.addColorStop(0,'#04090bbb');bg.addColorStop(.68,'#03090a80');bg.addColorStop(1,'#04090b00')
   box(-169,-169,338,338,bg)
   const a=PI*.875,len=PI*1.245
   for(let j=0;j<42;j++){
     const f=j/42
     arc(0,0,104,a+len*f,a+len*(f+.0195),f<rpm?f>.8?'#ff6337':amber:f>.8?'#ff583b91':'#f6faf765',f<rpm?7:5)
   }
   arc(0,0,94,a,a+len,'#f6faf742',1.4)
   c.save();c.transform(1,0,-.093,1,0,0)
   text(String(round(Math.hypot(v.v,v.lateral)*3.6)),0,1,81,white,400,anton,'center')
   c.restore()
   text('KM/H',-3,64,15,white,750,mono,'center',2)
   slash(54,39,37,37,amber)
   text(v.body?'N':gear<0?'R':Math.abs(v.v)<.3?'N':String(gear),76,59,25,ink,400,anton,'center')
   c.restore()
 }
 function note(g){
  const s=g.car.s
  const next=notes.find(n=>n.s>s-6)
  if(!next||next.s-s>max(65,g.car.v*4.6))return
  const delta=max(0,Math.ceil((next.s-s)/5)*5)
  const {dir,label}=next
  const scale=small?.84:1
  c.save();c.translate(W/2-80,g.touch&&innerWidth<390?150:45);c.scale(scale,scale)
  const sharp=label==='髮夾彎',bg=sharp?'#ff6037':amber
  slash(0,0,162,55,'#060c0dc4')
  slash(0,0,55,55,bg)
  c.save();c.translate(32,27)
  if(dir){
   c.scale(dir,1);c.strokeStyle=ink;c.lineWidth=4.6;c.lineJoin='round';c.lineCap='round'
   c.beginPath();c.moveTo(-9,15)
   if(sharp){c.lineTo(-9,-4);c.bezierCurveTo(-9,-18,11,-18,11,-4);c.lineTo(11,10);c.stroke();poly([[3,3],[11,11],[19,3]],ink,4)}
   else{c.lineTo(-1,-3);c.lineTo(14,-10);c.stroke();poly([[2,-14],[14,-10],[10,2]],ink,4)}
  }else icon(label==='終點'?'flag':'rain',0,-1,1.1,ink)
  c.restore()
  text((dir?dir>0?'右':'左':'')+label,110,17,15,white,700,face,'center',1)
  text(delta+' m',110,39,17,white,750,mono,'center')
  c.restore()
 }
 function race(g){
  gradient(0,0,0,H,[[0,'#020b0b86'],[.24,'#020b0b00'],[.77,'#00000000'],[1,'#00060660']])
  const x=49,y=62
  c.shadowColor='rgba(0,0,0,.62)';c.shadowBlur=7
  icon('time',x+11,y,.96,amber)
  text(clock(g.elapsed),x+38,y+1,29,white,650,mono)
  c.shadowBlur=0
  const d=clamp(g.car.s/course.length)
  const len=223
  box(x,y+34,len,3,'#ffffff55');box(x,y+34,len*d,3,amber)
  for(const s of course.checks)box(x+len*s/course.length-1.25,y+30,2.5,11,g.car.s>s?amber:white)
  text('檢查點  '+g.cp+' / '+course.checks.length,x,y+60,15,white,650,face,'left',1)
  text((g.car.s<0?0:g.car.s/1000).toFixed(2)+' KM',x+len,y+60,15,white,650,mono,'right')
  if(!g.touch)control('pause','pause',W-68,64)
  if(!g.hide){
   meter(g)
   if(g.phase==='race'&&!g.car.body)note(g)
  }
  let label=g.message
  if(g.car.crash>.55)label=g.car.settled>.12?'翻覆　即將復位':g.touch?'點按復位':g.pad?'X　車輛復位':'R　車輛復位'
  if(label&&g.msg>0||g.car.crash>.55){
    const y=H*.207
    const width=clamp(label.length*22+62,198,434)
    slash((W-width)/2,y-8,width,48,'#061012ca')
    text(label,W/2,y+17,18,amber,750,face,'center',1)
  }
  if(g.phase==='count'||g.elapsed<.64){
    c.save()
    const n=g.phase==='count'?Math.ceil(g.timer):0
    c.translate(W*.5,H*.355);c.transform(1,0,-.14,1,0,0)
    const p=n?n-g.timer:g.elapsed
    c.globalAlpha=1-smooth(p,n?.74:.25,n?1:.64)
    c.shadowBlur=28;c.shadowColor='#08151a'
    text(n?String(n):'GO',0,0,(n?141:110)+max(0,.19-p)*211,n?white:amber,400,anton,'center')
    c.restore()
    if(n)text(g.touch?'按住油門加速':g.pad?'RT  加速':'按住 W 或 ↑ 加速',W/2,H*.355+121,20,white,700,face,'center',2)
  }
 }
 function panel(g){
   const done=g.phase==='finish'
   gradient(0,0,W,0,[[0,'#040c0eed'],[.44,'#061014be'],[1,'#040a0b48']])
   const x=small?56:W*.106,y=H*.5-224
   stripes(x,y,24)
   text(done?'賽段完成':'已暫停',x+59,y+14,26,white,850,face,'left',4)
   text(clock(g.elapsed),x,y+121,88,white,400,anton)
   text(done?(g.record?'刷新最佳紀錄':'最佳紀錄   '+clock(g.best)):'賽段進度   '+Math.floor(clamp(g.car.s/course.length)*100)+'%',x+4,y+206,20,amber,800)
   text('檢查點   '+g.cp+' / '+course.checks.length+'      復位罰時   +'+g.penalty+' 秒',x+4,y+249,18,white,600)
   button(done?'start':'pause',done?'重新挑戰':'繼續駕駛',x,y+311,295,true,g.touch?'':g.pad?'A':'ENTER')
   button('home','回主選單',x+342,y+315,172)
   if(!done){
    button('restart','重新挑戰',x,y+405,168)
    button('help','操作說明',x+195,y+405,179)
   }
   control('sound',g.mute?'mute':'sound',W-130,65)
   control('full',document.fullscreenElement?'shrink':'expand',W-69,65)
 }
 function draw(g){
   c.clearRect(0,0,W,H);c.save();areas=[];c.lineCap='butt'
   if(g.phase==='help')help(g)
   else if(g.phase==='menu')menu(g)
   else if(g.phase==='pause'||g.phase==='finish')panel(g)
   else if(!g.hide||g.phase==='count')race(g)
   if(g.phase==='race'){
     const blackout=max(smooth(g.car.settled,.72,.94),smooth(g.fade,0,.255))
     if(blackout>0){
       c.globalAlpha=blackout
       box(0,0,W,H,'#060e10')
     }
   }
   c.restore()
 }
 return {draw,resize,canvas,onAction:fn=>action=fn}
}
