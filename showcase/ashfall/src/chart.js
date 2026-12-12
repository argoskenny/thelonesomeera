import {sectors,objectives,APPROACH,DEFENSE} from './mission.js'

// Draw on pause only. The map shares the town's collision footprints and
// the player's clearance, so the line follows the same bends as the HUD.
export function drawChart(solids,nav,p,stage,destination){
  const c=document.getElementById('chart').getContext('2d')
  const gold='#ffad42',ice='#95eeff'
  c.save()
  c.setTransform(10,0,0,10,580,405)
  c.fillStyle='#353c3e'
  c.fillRect(-58,-40.5,116,81)
  function line(x,z,x2,z2,color,width){
    c.beginPath();c.moveTo(x,z);c.lineTo(x2,z2)
    c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  for(let x=-50;x<=50;x+=10)line(x,-41,x,41,'#ffffff18',.13)
  for(let z=-30;z<=30;z+=10)line(-58,z,58,z,'#ffffff18',.13)
  for(const x of [-46,-38.5]){
    for(let z=-29;z<35;z++)line(x-1.22,z,x+1.22,z,'#161e20',.26)
    for(const k of [-.79,.79])line(x+k,-29,x+k,35,'#93918a',.16)
  }
  c.strokeStyle='#839092'
  for(const {x,z,w,d,h,yaw=0} of solids){
    c.save();c.translate(x,z);c.rotate(-yaw)
    c.fillStyle=h<3?'#707675':'#14191b'
    c.fillRect(-w/2,-d/2,w,d)
    c.lineWidth=.16
    c.strokeRect(-w/2,-d/2,w,d)
    c.restore()
  }
  c.textAlign='center';c.textBaseline='middle'
  c.font='600 3.48px "PingFang TC", sans-serif'
  const positions=[[0,28],[-36,34],[-38,-33],[0,-16],[39,-33],[36,20]]
  for(const [i,[x,z]] of positions.entries()){
    const active=stage===i||stage>=APPROACH&&i===3
    c.lineWidth=.93;c.lineJoin='round'
    const name=sectors[i].name
    c.strokeStyle='#11171aea';c.strokeText(name,x,z)
    c.fillStyle=active?gold:'#d6d7d2';c.fillText(name,x,z)
  }
  c.fillStyle='#fcfdfb'
  c.fillText('N',52,-34)
  line(52,-38,52,-36.5,'#ffffff',.5)
  const goal=nav.move({x:destination.x,z:destination.z},0,0,.365)
  if(stage===DEFENSE){
    c.beginPath();c.arc(goal.x,goal.z,9,0,2*Math.PI)
    c.strokeStyle=gold;c.lineWidth=.24;c.stroke()
  }
  c.beginPath();c.moveTo(p.at.x,p.at.z)
  let from=p.at
  for(let i=0;i<48;i++){
    const next=nav.guide(from,goal)
    if(!next)break
    c.lineTo(next.x,next.z)
    if(next.x===goal.x&&next.z===goal.z)break
    from=next
  }
  c.strokeStyle=gold;c.lineWidth=.46
  c.setLineDash([1.1,.69]);c.stroke();c.setLineDash([])
  c.save();c.translate(goal.x,goal.z);c.rotate(Math.PI/4)
  c.fillStyle='#1e1711';c.fillRect(-1.5,-1.5,3,3);c.strokeRect(-1.5,-1.5,3,3)
  c.restore()
  c.translate(p.at.x,p.at.z);c.rotate(-p.yaw)
  c.beginPath();c.moveTo(0,-3.1);c.lineTo(2.2,2.3);c.lineTo(0,1.4);c.lineTo(-2.2,2.3);c.closePath()
  c.strokeStyle='#11191a';c.lineWidth=.75;c.stroke()
  c.fillStyle=ice;c.fill()
  c.restore()
  document.getElementById('chartGoal').textContent=objectives[stage].objective
}
