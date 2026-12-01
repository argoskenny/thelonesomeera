const entries = [
  ['oven','胡椒餅','爐邊的第一口','At the charcoal oven','爐壁還留著炭火的熱。師傅掀開鐵蓋，用長夾把黏在爐壁上的餅一個個取下來。','Heat rises from the clay oven as the baker lifts the sesame buns from its walls, one by one.'],
  ['inn','榕安大旅社','七樓的紅招牌','Seven storeys of neon','抬頭看，鐵窗一路疊到七樓。旅社的紅字映在對街玻璃上，過了路口還看得見。','Look up past seven floors of window grilles. The hotel’s red sign reaches across the street in the shop windows.'],
  ['tea','冬瓜茶','茶桶裡的琥珀色','Winter melon amber','大茶桶一字排開，冰塊撞上杯緣。攤主順手把找零壓在濕漉漉的不鏽鋼檯面上。','Ice clicks against the rim of a cup. Behind the tea urns, the vendor slides change across the damp steel counter.'],
  ['fish','撈金魚','紙網入水以前','Before the paper touches water','塑膠矮凳貼著水池排成一圈。小魚在燈管底下拐了個彎，握著紙網的手也跟了過去。','Low plastic stools circle the pool. A fish turns under the light and a small hand follows with a paper scoop.'],
  ['temple','福安宮','廟埕的香火','Incense after rain','雨水順著龍柱的鱗片落下。走到廟門口，油鍋聲遠了一點，香爐旁還有人合掌。','Rain runs down the scales of a carved dragon. At the temple gate the fryers sound further away. Someone still stands by the incense pot.'],
  ['garage','明昌機車行','尾巷還亮著','The last light on the lane','騎樓底下，師傅還在收工具。半扇鐵門拉下來，地上的積水留著日光燈的白光。','The mechanic puts away the last tools. Under a half-closed shutter, fluorescent light lingers in a puddle.'],
];

export const notes = entries.map(([id, match, zh, en, text, english]) => ({id, match, zh, en, text, english}));
export function bindNotes(city) {
  return notes.map(note => {
    const site = [...city.stalls, ...city.buildings].find(item => item.name.includes(note.match));
    const front = site.frontage;
    // Project onto the street running along this frontage, including at corners.
    const facesEastOrWest=Math.abs(Math.sin(site.angle))>.5;
    const roadPoints = city.roads.filter(road=>facesEastOrWest ? road.x1===road.x2 : road.z1===road.z2).map(road => ({
      x: Math.min(Math.max(front.x,Math.min(road.x1,road.x2)),Math.max(road.x1,road.x2)),
      z: Math.min(Math.max(front.z,Math.min(road.z1,road.z2)),Math.max(road.z1,road.z2)),
    }));
    const point = roadPoints.sort((a,b)=>Math.hypot(a.x-front.x,a.z-front.z)-Math.hypot(b.x-front.x,b.z-front.z))[0];
    return {...note, site, ...point, yaw: Math.atan2(point.x-site.x,point.z-site.z)};
  });
}

export function paintMap(canvas, city, player, stops, seen, selected = -1, mini = false) {
  const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  const scale = Math.min((w-18)/140,(h-14)/126);
  const px=x=>w/2+x*scale, pz=z=>h/2+z*scale;
  c.fillStyle=mini?'#19241e':'#e8dfca'; c.fillRect(0,0,w,h);
  for (const road of city.roads) {
    c.strokeStyle=mini?'#465045':'#ccc4b0';c.lineWidth=road.width*scale;
    c.beginPath();c.moveTo(px(road.x1),pz(road.z1));c.lineTo(px(road.x2),pz(road.z2));c.stroke();
  }
  for(const b of city.buildings){
    c.fillStyle=mini?'#67705e':'#9c9f87';
    c.fillRect(px(b.minX),pz(b.minZ),Math.max(1,b.width*scale),Math.max(1,b.depth*scale));
  }
  for(const s of city.stalls){
    c.fillStyle=mini?'#d0b583':'#9e7753';const width=(Math.abs(Math.cos(s.angle))>.5?s.w:s.d)*scale;
    const height=(s.w+s.d)*scale-width;c.fillRect(px(s.x)-width/2,pz(s.z)-height/2,width,height);
  }
  stops.forEach((s,i)=>{
    const r=mini?(selected===i?5:2.5):12;
    c.fillStyle=selected===i?'#a63721':seen.has(s.id)?'#47634d':mini?'#efe1b5':'#fcf3dc';
    c.strokeStyle=mini?'#242c25':'#585745';c.lineWidth=1.5;
    c.beginPath();c.arc(px(s.x),pz(s.z),r,0,Math.PI*2);c.fill();c.stroke();
    if(!mini){c.fillStyle=selected===i||seen.has(s.id)?'#fffaed':'#3b3b30';c.font='bold 13px system-ui';c.textAlign='center';c.fillText(String(i+1),px(s.x),pz(s.z)+4.5);}
  });
  if(player){
    c.save();c.translate(px(player.x),pz(player.z));c.rotate(-player.yaw);
    c.beginPath();c.moveTo(0,-12);c.lineTo(7,8);c.lineTo(0,5);c.lineTo(-7,8);c.closePath();
    c.fillStyle='#ffd481';c.strokeStyle='#282d21';c.lineWidth=2;c.fill();c.stroke();c.restore();
  }
  if(!mini){c.textAlign='left';c.fillStyle='#535745';c.font='bold 13px monospace';c.fillText('↑ N',12,21);}
}

export function mapHit(canvas, event, stops){
  const rect=canvas.getBoundingClientRect();
  const x=(event.clientX-rect.left)*canvas.width/rect.width, y=(event.clientY-rect.top)*canvas.height/rect.height;
  const scale=Math.min((canvas.width-18)/140,(canvas.height-14)/126);
  return stops.findIndex(s=>Math.hypot(canvas.width/2+s.x*scale-x,canvas.height/2+s.z*scale-y)<24);
}
