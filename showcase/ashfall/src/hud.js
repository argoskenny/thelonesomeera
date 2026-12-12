import {objectives,APPROACH,DEFENSE} from './mission.js'
import {Vector3} from 'three'
const $=id=>document.getElementById(id)
const text=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s}
const {min,max,round}=Math
const directions=['N','NE','E','SE','S','SW','W','NW']
const clip=(v,lo,hi)=>max(lo,min(hi,v))
export function hud(touch) {
  const compass=$('compass').firstElementChild
  compass.replaceChildren()
  const marks=Array.from({length:23},()=>compass.appendChild(document.createElement('span')))
  let feedLife=0,kill=false,hitLife=0
  function feedback(message,life=1.55){
    text('feed',message)
    feedLife=life
  }
  function hit(fatal){
    hitLife=fatal?.26:.14
    kill=fatal
  }
  function update(dt,p,camera,stage,kills,total,target,locked){
    const deg=-p.yaw*180/Math.PI
    for(let j=0;j<marks.length;j++){
      const k=Math.floor(deg/5)+j-11,angle=(k%72+72)%72
      const mark=marks[j]
      mark.style.left=(50+(k*5-deg))+'%'
      const content=angle%9===0?directions[angle/9]:angle%3===0?String(angle*5):''
      if(content!==mark.textContent)mark.textContent=content
    }
    text('chapter','0'+(stage+1)+'  /  '+objectives[stage].name)
    text('objective',stage===DEFENSE&&p.outside?'返回教堂撤離區':objectives[stage].objective)
    text('remaining',stage===DEFENSE?(p.outside?'倒數暫停　':'撤離倒數　')+p.countdown+' 秒':stage===APPROACH?'已清空街區':'擊倒  '+kills+' / '+total)
    text('clip',String(p.ammo).padStart(2,'0'))
    text('reserve',String(p.reserve))
    $('mag').style.clipPath='inset(0 '+(100-p.ammo/30*100)+'% 0 0)'
    $('clip').style.color=p.ammo<=6?'#ffaf45':'white'
    text('health',String(Math.ceil(p.hp)))
    $('vitals').style.color=p.hp<36?'#ff684b':'white'
    $('vitals').querySelector('i').style.width=p.hp+'%'
    $('injury').style.opacity=clip((.53-p.hp*.006)+p.pain*.74,0,.95)
    $('damage').style.opacity=p.pain
    $('damage').style.transform='translate(-50%,-50%) rotate('+(p.bearing+p.yaw)+'rad)'
    $('crosshair').style.setProperty('--d',(7+5*p.move+9*p.kick)+'px')
    $('crosshair').style.opacity=p.reload||p.run>.45?0:clip(1-p.aim*1.3,0,1)
    hitLife-=dt;feedLife-=dt
    $('hit').style.opacity=clip(hitLife*12,0,1)
    $('hit').style.color=kill?'#ff6735':'white'
    $('feed').style.opacity=clip(feedLife*3,0,1)
    text('tip',stage===DEFENSE&&p.turnAround?'後方有敵軍，轉身面向廣場':p.reload?'換彈中':p.ammo<=6&&p.reserve?(touch?'點按換彈':'[ R ]　換彈'):!locked&&!touch&&p.time>2?'點擊畫面鎖定視角　／　方向鍵轉向':p.time<5?(touch?'左側移動　右側滑動瞄準':'W A S D　移動　　 滑鼠左鍵　射擊　　 右鍵　瞄準'):'')
    const m=$('marker')
    m.hidden=!target
    if(target){
      const spot=new Vector3(target.x,target.bend?1.05:stage===APPROACH?1.1:2.42,target.z)
      const distance=Math.hypot(target.x-camera.position.x,target.z-camera.position.z)
      const ndc=spot.project(camera)
      const behind=ndc.z>1
      m.style.left=(behind?(ndc.x>0?6:94):clip(ndc.x*50+50,6,94))+'%'
      m.style.top=(behind?48:clip(50-ndc.y*50,14,79))+'%'
      m.lastElementChild.textContent=(target.bend?'途經  ':'')+max(1,round(distance))+' M'
    }
  }
  return {update,hit,feedback,reset(){feedLife=hitLife=0}}
}
