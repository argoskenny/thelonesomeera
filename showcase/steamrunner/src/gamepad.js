// W3C standard layout. Radial dead zones preserve the direction of diagonals.
function stick(x=0,y=0,curve=1){
 const r=Math.hypot(x,y)
 if(r<=.16)return [0,0]
 const gain=Math.pow(Math.min(1,(r-.16)/.81),curve)/r
 return [x*gain,y*gain]
}
export function controller(){
 let index=-1,previous=[],lastDirection=0,repeat=0,blocked=false
 const state={active:false,connected:false,ps:false}
 function reset(){
   Object.assign(state,{x:0,y:0,rx:0,ry:0,jump:false,slide:false,boost:false,hook:false,hold:false,sprint:false,start:false,back:false,direction:0,lost:false})
 }
 state.poll=now=>{
   reset()
   if(blocked||!navigator.getGamepads)return state
   let pads
   try{pads=navigator.getGamepads()}catch{blocked=true;pads=[]}
   const pad=Array.from(pads).find(p=>p?.connected&&p.mapping==='standard'&&(index<0||p.index===index))
   if(!pad){
     state.lost=state.active&&index>=0
     state.connected=state.active=false
     index=-1;previous=[];lastDirection=0
     return state
   }
   if(index<0){
     index=pad.index;state.connected=true;state.active=true
     state.ps=/054c|playstation|dualshock|dualsense|sony/i.test(pad.id)
   }
   const b=pad.buttons.map(k=>k.pressed||k.value>.42)
   const edge=n=>!!b[n]&&!previous[n]
   const [x,y]=stick(pad.axes[0],pad.axes[1])
   const [rx,ry]=stick(pad.axes[2],pad.axes[3],1.65)
   if(x||y||rx||ry||b.some(Boolean))state.active=true
   const dir=b[12]||y<-.55?-1:b[13]||y>.55?1:b[14]||x<-.55?-2:b[15]||x>.55?2:0
   if(dir&&(dir!==lastDirection||now>=repeat)){
     state.direction=dir;repeat=now+(dir===lastDirection?130:370)
   }
   lastDirection=dir
   Object.assign(state,{x,y,rx,ry,jump:edge(0),slide:b[1],back:edge(1),sprint:b[4]||b[10],
     boost:edge(7),hook:edge(6),hold:b[6],start:edge(9)})
   previous=b
   return state
 }
 return state
}

export function navigate(pad,page,command){
 const main=document.querySelector('#main')
 const items=[...main.querySelectorAll('[data-action],input,.selected')]
 if(!items.length)return
 const old=main.querySelector('.pad-focus')
 if(!pad.active){old?.classList.remove('pad-focus');return}
 if(pad.back&&page!=='home'){
   const back=main.querySelector('.back')
   if(back)back.click()
   else command(page==='pause'?'resume':'home')
   return
 }
 if(pad.start&&page==='pause'){command('resume');return}
 let n=Math.max(0,items.indexOf(old))
 const dir=pad.direction
 if(Math.abs(dir)===1)n=(n+dir+items.length)%items.length
 let item=items[n]
 if(Math.abs(dir)===2){
   if(item.type==='range'){
     item.value=Number(item.value)+Math.sign(dir)*5
     item.dispatchEvent(new Event('input',{bubbles:true}))
   }else if(item.dataset.option){
     const next=dir>0?item.nextElementSibling:item.previousElementSibling
     if(next){next.click();item=next}
   }
 }
 if(old!==item){
  old?.classList.remove('pad-focus')
  item.classList.add('pad-focus')
  item.scrollIntoView({block:'nearest'})
 }
 if((pad.jump||pad.start)&&item.dataset.action)item.click()
}
