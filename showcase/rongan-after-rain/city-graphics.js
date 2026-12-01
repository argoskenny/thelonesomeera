import * as THREE from 'three';
import {randomFor,stallTypes} from './city-layout.js';

const CJK='"Songti TC","Noto Serif TC","PMingLiU",serif';
const SANS='"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';
const inks=[['#d4cfaa','#392e27','#9c2924'],['#263c38','#e2d1a3','#e7aa5e'],['#9b342b','#f3d899','#f4bd74'],['#ddd5ac','#365f64','#b44238'],['#3f4a62','#f7e6c8','#a8b8c3'],['#bfa16b','#4b322d','#682e1f'],['#58654b','#f4e8b3','#b9d9bd'],['#312d2d','#d4ad78','#e3ba83']];
const names=['陳記','阿嬤的','三代','阿忠','老林','手作','阿芳','林家','黃記','阿珠'];
const epithets=['現點現做','古早風味','手工製作','傳統口味','炭火慢炊','自家製造'];
function canvas(w,h) {
  const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')];
}
function texture(c){
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
function wear(ctx,x,y,w,h,rng,n=110){
  for(let k=0;k<n;k++){
    ctx.fillStyle=k%3?'rgba(34,27,20,.10)':'rgba(230,216,183,.12)';
    ctx.fillRect(x+rng()*w,y+rng()*h,.7+rng()*2.8,.7+rng()*3);
  }
}
function paintSign(ctx,x,y,w,h,label,i,sub,english,mode=''){
  const rng=randomFor(608+i), ink=inks[i%inks.length];
  const bgcolor=mode==='gate'?'#272b28':ink[0], text=mode==='gate'?'#f1d6a2':ink[1];
  ctx.save();ctx.translate(x,y);ctx.fillStyle=bgcolor;ctx.fillRect(0,0,w,h);
  const grad=ctx.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,'rgba(255,241,198,.16)');grad.addColorStop(.55,'rgba(255,245,219,0)');grad.addColorStop(1,'rgba(35,24,17,.23)');
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle=ink[2];ctx.lineWidth=2;ctx.strokeRect(4,4,w-8,h-8);
  ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.fillStyle=text;
  const mainSize=Math.min(h*.56,w*.82/label.length);
  ctx.font='750 '+mainSize+'px '+(i%4===1?SANS:CJK);
  ctx.shadowColor='rgba(42,27,17,.28)';ctx.shadowOffsetY=1.7;ctx.fillText(label,w/2,h*.48,w*.86);
  ctx.shadowOffsetY=0;ctx.font='bold '+Math.round(h*.11)+'px '+SANS;
  ctx.fillText(sub+'　 ·　 '+english.toUpperCase(),w/2,h*.81,w*.83);
  for(const xx of [9,w-9])for(const yy of [9,h-9]){
    ctx.fillStyle='rgba(35,28,24,.66)';ctx.beginPath();ctx.arc(xx,yy,1.9,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(250,235,202,.6)';ctx.fillRect(xx-.8,yy-.8,1.2,1);
  }
  wear(ctx,1,1,w-2,h-2,rng);
  ctx.restore();
}

export function streetGraphics(city) {
  const specials=[['榕 安 夜 市','歡迎光臨','RONGAN NIGHT MARKET'],['榕 安 北 街','榕安夜市','NORTH MARKET STREET'],['福 德 廟 埕','榕安夜市','TEMPLE SQUARE'],['南 街 食 堂','榕安夜市','SOUTH STREET KITCHENS']];
  const strips=[...stallTypes.map(([n,en],i)=>[n,names[i%names.length]+'　'+epithets[i%epithets.length],en]),
    ...city.buildings.map((b,i)=>[b.name,'榕安　　'+(i+3)+' 番地',b.en]),...specials];
  const cols=4,rows=Math.ceil(strips.length/cols);
  const [panel,pc]=canvas(cols*440,rows*108);
  strips.forEach(([label,sub,en],i)=>paintSign(pc,(i%cols)*440,Math.floor(i/cols)*108,440,108,label,i,sub,en,i===104?'gate':''));
  const [vertical,vc]=canvas(8*100,8*380);
  city.buildings.forEach((b,i)=>{
    const x=i%8*100,y=Math.floor(i/8)*380;
    const ink=inks[(i+3)%inks.length],hotel=b.floors===7;
    vc.save();vc.translate(x,y);
    vc.fillStyle=hotel?'#9c302b':ink[0];vc.fillRect(0,0,100,380);
    vc.strokeStyle=hotel?'#efcba1':ink[2];vc.lineWidth=2.4;vc.strokeRect(4,4,92,372);
    vc.fillStyle=hotel?'#ffdfab':ink[1];vc.textAlign='center';vc.textBaseline='middle';
    const letters=[...b.name],step=Math.min(76,325/letters.length);
    vc.font='bold '+step*.87+'px '+CJK;
    letters.forEach((ch,idx)=>vc.fillText(ch,50,185+(idx-(letters.length-1)/2)*step,77));
    vc.font='bold 9px '+SANS;vc.fillText(hotel?'HOTEL · ROOMS':'榕 安 街',50,362);
    wear(vc,0,0,100,380,randomFor(i+61),160);vc.restore();
  });
  const [ac,acCtx]=canvas(180,105);
  acCtx.fillStyle='#a8a295';acCtx.fillRect(0,0,180,105);
  const fan=acCtx.createRadialGradient(58,56,1,58,56,44);fan.addColorStop(0,'#706c5f');fan.addColorStop(.8,'#454641');fan.addColorStop(1,'#88877a');
  acCtx.fillStyle=fan;acCtx.beginPath();acCtx.arc(58,56,43,0,Math.PI*2);acCtx.fill();
  for(let i=3;i<44;i+=4){acCtx.strokeStyle='#aaa899';acCtx.lineWidth=1.25;acCtx.beginPath();acCtx.arc(58,56,i,0,Math.PI*2);acCtx.stroke();}
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;acCtx.beginPath();acCtx.moveTo(58,56);acCtx.lineTo(58+Math.cos(a)*44,56+Math.sin(a)*44);acCtx.stroke();}
  acCtx.fillStyle='#5c675f';acCtx.fillRect(123,18,34,7);acCtx.fillStyle='#d8d4c2';acCtx.fillRect(125,20,22,2);
  for(let i=0;i<13;i++){acCtx.fillStyle=i%2?'#757871':'#b4b0a0';acCtx.fillRect(119,37+i*4,44,1.4);}
  wear(acCtx,0,0,180,105,randomFor(82),500);
  const [flag,fc]=canvas(8*100,6*384);
  stallTypes.forEach(([label],i)=>{
    const x=i%8*100,y=Math.floor(i/8)*384;fc.save();fc.translate(x,y);
    const inks=[['#e7d9b7','#543126'],['#963c2d','#f1dfb6'],['#d4bc8c','#364e51'],['#d1d0ad','#722f2a']];
    const [bg,fg]=inks[i%4];fc.fillStyle=bg;fc.fillRect(0,0,100,384);
    fc.fillStyle=fg;fc.fillRect(1,0,4,384);fc.fillRect(94,0,2,384);
    fc.textAlign='center';fc.textBaseline='middle';fc.font='bold 12px '+SANS;fc.fillText(names[i%names.length],50,29);
    const step=Math.min(65,272/label.length);fc.font='bold '+step+'px '+CJK;
    [...label].forEach((ch,n)=>fc.fillText(ch,50,191+(n-(label.length-1)/2)*step,74));
    fc.font='bold 12px '+SANS;fc.fillText('現  做',50,354);wear(fc,0,0,100,384,randomFor(i+805),200);fc.restore();
  });
  const [lantern,lc]=canvas(256,128);lc.fillStyle='#f6d4ac';lc.fillRect(0,0,256,128);
  const shade=lc.createLinearGradient(0,0,0,128);shade.addColorStop(0,'rgba(83,32,17,.62)');shade.addColorStop(.34,'rgba(210,118,48,.02)');shade.addColorStop(.65,'rgba(250,191,137,0)');shade.addColorStop(1,'rgba(83,32,17,.6)');
  lc.fillStyle=shade;lc.fillRect(0,0,256,128);
  for(let y=0;y<=128;y+=7){lc.fillStyle='rgba(105,48,25,.27)';lc.fillRect(0,y,256,1);}
  for(let x=0;x<256;x+=32){lc.fillStyle='rgba(106,52,36,.17)';lc.fillRect(x,0,1,128);}
  lc.textAlign='center';lc.textBaseline='middle';lc.font='bold 29px '+CJK;lc.fillStyle='rgba(88,40,27,.62)';lc.fillText('榕',65,63);lc.fillText('安',190,63);
  const [awning,aw]=canvas(256,256);
  aw.fillStyle='#ddddd5';aw.fillRect(0,0,256,256);const rr=randomFor(2991);
  for(let i=0;i<12000;i++){
    const x=rr()*256,y=rr()*256;aw.fillStyle=i%2?'rgba(43,44,40,.15)':'rgba(255,251,235,.22)';
    aw.fillRect(x,y,.6+rr()*2,.7+rr()*3);
  }
  for(let x=0;x<=256;x+=32){aw.fillStyle='rgba(60,58,55,.16)';aw.fillRect(x,0,1.4,256);}
  const cloth=texture(awning);cloth.wrapS=cloth.wrapT=THREE.RepeatWrapping;
  const [woven,wc]=canvas(256,256);wc.drawImage(awning,0,0);
  for(let i=0;i<8;i++){wc.fillStyle=i%4===0?'rgba(100,60,48,.40)':'rgba(84,78,70,.19)';if(i%2===0)wc.fillRect(i*32,0,16,256);}
  const striped=texture(woven);striped.wrapS=striped.wrapT=THREE.RepeatWrapping;
  return {striped,panel:texture(panel),cols,rows,vertical:texture(vertical),ac:texture(ac),flag:texture(flag),lantern:texture(lantern),cloth};
}
