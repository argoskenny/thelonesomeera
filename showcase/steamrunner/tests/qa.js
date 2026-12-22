import {drive} from './driver.mjs'
// Included only by node build.mjs --check, compiled out of the player release.
export function installTests({game,view,audio,command,canvas,getMode}){
 const keys={},samples=[],events=[]
 let ticks=0,held=false
 const qa={game,view,audio,command,getMode,playing:false,rate:1,drawOnce:false,samples,events,
 input(){
    if(ticks++%2)return
    const i=drive(game,qa.path)
    const desired={KeyW:i.forward,KeyA:i.side===-1,KeyD:i.side===1,ShiftLeft:i.sprint,ControlLeft:i.crouch,Space:i.jump}
    for(const code in desired){
     if(!!keys[code]!==!!desired[code])window.dispatchEvent(new KeyboardEvent(desired[code]?'keydown':'keyup',{code}))
     keys[code]=desired[code]
    }
    if(i.grapple&&!held){
     canvas.dispatchEvent(new MouseEvent('mousedown',{button:2,bubbles:true}));held=true
    }
    if(!game.p.hook&&!i.grapple&&held){
     canvas.dispatchEvent(new MouseEvent('mouseup',{button:2,bubbles:true}));held=false
    }
    if(i.boost)canvas.dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true}))
 },
 frame(raw){
   if(qa.playing){
    const {w,h,calls,tris}=view.stats()
    samples.push([raw,game.t,game.p.s,w,h,calls,tris,game.p.act])
   }
 },
 run(path,rate=1){
   qa.playing=true;qa.path=path;qa.rate=rate
   samples.length=events.length=0
   ticks=0;held=false;for(const k in keys)keys[k]=false
 },
 state(){
   const g=game,p=g.p
   return {level:g.level,charged:g.charged.size,win:p.win,deaths:g.deaths,t:g.t,counts:g.counts,s:p.s,x:p.x,y:p.y,speed:p.speed,act:p.act,cp:g.cp,why:g.why,mode:getMode(),locked:document.pointerLockElement===canvas,...view.stats()}
 }}
 const fn=game.emit.bind(game)
 game.emit=(type,...rest)=>{events.push([type,game.t,game.p.s]);fn(type,...rest)}
 window.sr=qa
 return qa
}
