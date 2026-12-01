import * as THREE from 'three';
import {atlasRect,frontage} from './city-batch.js';

const glass = new THREE.MeshStandardMaterial({
  color:0xf0fffc, metalness:.1, roughness:.13, transparent:true, opacity:.14, depthWrite:false,
});
const mirror = new THREE.MeshStandardMaterial({color:0xc7d4cc,metalness:.93,roughness:.12});
const ceramicForm = new THREE.LatheGeometry([[.29,-.5],[.36,-.46],[.36,-.36],[.46,-.14],
  [.5,.13],[.40,.30],[.25,.40],[.26,.47],[.31,.48],[.31,.53],[.22,.53],
  [.22,.46]].map(([radius,y])=>new THREE.Vector2(radius,y)),12);
const sackForm = new THREE.LatheGeometry([[.24,-.5],[.38,-.42],[.46,-.15],[.45,.13],
  [.38,.31],[.23,.41],[.21,.48],[.28,.51]].map(([radius,y])=>new THREE.Vector2(radius,y)),12);
const loafForm=new THREE.SphereGeometry(.5,14,8);
const loafPositions=loafForm.getAttribute('position');
const loafColor=[];
for(let i=0;i<loafPositions.count;i++){
  const x=loafPositions.getX(i),y=loafPositions.getY(i),z=loafPositions.getZ(i);
  const ripple=1+.05*Math.sin(6*x+8*z)*Math.cos(7*z-3*y);
  loafPositions.setXYZ(i,x*ripple,Math.max(-.32,y*ripple),z*ripple);
  const crust=Math.max(0,y)*1.4+.08*Math.cos(21*x-3*y)*Math.cos(19*z);
  loafColor.push(.88-.13*crust,.66-.27*crust,.32-.19*crust);
}
loafForm.setAttribute('color',new THREE.Float32BufferAttribute(loafColor,3));
loafForm.computeVertexNormals();
const bakedCrust=new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true});

const labels=[
  ['包種茶','文山','綠茶'],['高山茶','手採','茶葉'],['鐵觀音','焙火','茗茶'],['烏龍茶','原葉','台灣茶'],
  ['蓬萊米','精選','白米'],['長秈米','碾製','白米'],['圓糯米','新到','糯米'],['糙米','精選','糙米'],
  ['米粉','古早味','乾貨'],['花生糖','手作','點心'],['乾香菇','嚴選','乾貨'],['陳年醬油','釀造','醬料'],
  ['今日出爐','手造','烘焙'],['鳳梨酥','自製','糕餅'],['紅豆麵包','手作','麵包'],['奶油餐包','現烤','烘焙'],
  ['住宿登記','櫃檯','旅社'],['房間鑰匙','寄存','旅社'],['當歸','藥材','飲片'],['枸杞','藥材','飲片'],
  ['甘草','藥材','飲片'],['黃耆','藥材','飲片'],
];
let labelSurface;
function printedStock(){
  if(labelSurface||typeof document==='undefined')return labelSurface;
  const cw=188,ch=94,cols=4,rows=Math.ceil(labels.length/cols);
  const sheet=document.createElement('canvas');sheet.width=cols*cw;sheet.height=rows*ch;
  const ctx=sheet.getContext('2d');
  const backgrounds=['#d4be92','#e1d2ad','#c9a68b','#dcc995'];
  const inks=['#37574b','#8b302a','#443928','#654a32'];
  labels.forEach(([name,stamp,sub],i)=>{
    const x=i%cols*cw,y=Math.floor(i/cols)*ch,ink=inks[i%4];
    ctx.fillStyle=backgrounds[(i+Math.floor(i/4))%4];ctx.fillRect(x,y,cw,ch);
    ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.strokeRect(x+6,y+6,cw-12,ch-12);
    ctx.fillStyle=ink;ctx.fillRect(x+10,y+10,6,ch-20);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 32px "Songti TC", "Noto Serif TC", serif';
    ctx.fillText(name,x+cw*.50,y+ch*.45,cw*.74);
    ctx.font='bold 12px "PingFang TC", sans-serif';
    ctx.fillText(sub+'　｜　'+stamp,x+cw*.50,y+ch*.76);
  });
  const map=new THREE.CanvasTexture(sheet);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  labelSurface=new THREE.MeshLambertMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.15});
  return labelSurface;
}
const paper = ['#e3d7af','#e9e0c9','#c4a35f','#aa4a37','#8eac9e','#526b82','#907c90'];
const enamel = ['#658880','#9e5143','#988956','#6a7486','#c6c0a4','#5f7667'];
const wood = ['#764728','#97613b','#8b5940','#70503b'];
const plaster = ['#c7bdad','#c4baac','#bac0aa','#b8b6a8','#c1b5a1','#bac4bb'];
const trim = ['#53605b','#697168','#685e53','#435250'];
const brass = '#ba9457', iron = '#525a57', chrome = '#b8c0b5';
const halfTurn = Math.PI/2;

const trades = [
  [/宮|福德堂|香舖/,'shrine'], [/旅社/,'hotel'], [/理髮|髮廊/,'barber'],
  [/鐘錶|眼鏡|銀樓/,'watch'], [/機車|車業|車行|五金|水電|鎖印|電料|燈飾|漁具/,'workshop'],
  [/西服|布行|布莊|鈕釦|洋傘|皮鞋|修鞋|洗衣/,'textile'], [/唱片|文具|書局/,'book'],
  [/花坊/,'florist'], [/照相|攝影|刻印/,'photo'], [/郵局|會館|診所|合作社|戲院/,'hall'],
  [/藥行|茶莊|茶園|茶室|陶器/,'jars'], [/麵|食|餅|米店|冰果/,'kitchen'],
];

function shopKind(name) {
  return trades.find(([pattern])=>pattern.test(name))?.[1] ?? 'grocer';
}

// Each bay uses metres measured from its front edge. The same solid() placements
// produce the collision volumes, so an open doorway remains open to the player.
function clock(k,x,y,z,size) {
  k.part('disk','metal',x,y,z,size,.10,size,brass,0,halfTurn);
  k.part('disk','paint',x,y,z+.055,size*.86,.017,size*.86,'#e5ddc4',0,halfTurn);
  k.box('paint',x-.037,y+.024,z+.072,size*.34,.019,.014,iron,0,0,-.39);
  k.box('paint',x+.009,y+.075,z+.073,.019,size*.38,.014,iron,0,0,-.2);
}

function cabinet(k,x,z,w,h,d,tint) {
  k.solid('box','paint',x,h/2+.12,z,w,h,d,tint);
  k.box('paint',x,.17,z+d*.03,w-.10,.12,d-.07,'#594b3d');
  k.box('paint',x,h+.14,z,w+.07,.07,d+.08,'#ab9372');
  k.grain(x,h*.53+.11,z+d/2+.003,w-.075,h-.13,'#b3a08a');
  k.top(x,h+.177,z,w-.025,d-.015,'#d7c3a0');
}

function glassCase(k,x,z,w,exhibit) {
  cabinet(k,x,z,w,.50,.69,'#7c6551');
  const top=1.19;
  for(const side of [-1,1]){
    for(const edge of [-1,1])k.box('metal',x+side*(w/2-.035),.93,z+edge*.31,.04,.55,.04,chrome);
    k.box(glass,x+side*(w/2-.02),.92,z,.018,.50,.59,'#d4e2da');
  }
  k.box(glass,x,.93,z+.315,w-.07,.51,.016,'#e9f4ee');
  k.box(glass,x,top,z,w,.025,.65,'#edf8f1');
  k.box('metal',x,top,z+.32,w,.035,.03,chrome);
  k.box('glow',x,1.15,z-.28,w*.89,.018,.022,'#e8d9ac');
  if(exhibit==='pastry'){bakeryTrays(k,x,z,w);return;}
  for(let i=0;i<4;i++) {
    const px=x+(i-1.5)*w*.21;
    if(exhibit==='watch'){
      k.box('paint',px,.76,z,.23,.11,.24,i%2?'#bb9b85':'#514842');
      k.part('disk','metal',px,.823,z,.105,.026,.105,brass);
    }else if(exhibit==='photo'){
      k.box('paint',px,.78,z,.21,.16,.095,iron);
      k.part('disk','metal',px,.78,z+.065,.115,.07,.115,'#393c36',0,halfTurn);
    }
  }
}

function bakeryTrays(k,x,z,w){
  for(let row=0;row<2;row++){
    const y=.70+row*.225;
    k.box('metal',x,y,z,w*.91,.035,.51,'#a29779');
    k.box('metal',x,y+.017,z+.249,w*.91,.055,.022,chrome);
    for(let i=0;i<5;i++){
      const px=x+(i-2)*w*.158,rz=z+(i%2?.07:-.055);
      k.part(loafForm,bakedCrust,px,y+.08,rz,w*.145,.173,.25,row?'#fff4d5':'#efce9e',i*.19);
      for(let slit=0;slit<2;slit++)
        k.part('globe','paint',px+(slit-.5)*.08,y+.157,rz,.023,.009,.085,'#dfbc8b',-.36);
    }
  }
  k.stockLabel(x, .52,z+.349,w*.56,.105,12);
}

function bakehouse(k,bay){
  const {w,back}=bay,x=-w*.27,z=back+.53;
  cabinet(k,-w*.20,back+.55,w*.51,.76,.81,'#929387');
  const width=Math.min(1.6,w*.30),depth=.71;
  // Two hollow baking decks. The trays, amber oven lamps and loaf silhouettes
  // sit behind the metal door frames.
  k.box('metal',x,1.58,z-depth/2,width,1.31,.055,'#4d5351');
  for(const side of [-1,1])
    k.box('metal',x+side*(width/2-.026),1.58,z,.052,1.31,depth,'#858c85');
  for(let level=0;level<2;level++){
    const y=1.02+level*.59;
    k.box('metal',x,y,z,width,.095,depth,'#7f8680');
    k.box('paint',x,y+.09,z+.03,width-.15,.041,.52,'#80664d');
    for(let i=0;i<4;i++)
      k.part(loafForm,bakedCrust,x+(i-1.5)*width*.18,y+.17,z+.03,.23,.19,.28,'#f0c78e');
    k.box('metal',x,y+.04,z+.36,width,.095,.06,chrome);
    k.box('metal',x,y+.49,z+.36,width,.065,.06,chrome);
    k.box(glass,x,y+.27,z+.358,width-.13,.37,.015,'#beac89');
    k.box('metal',x,y+.45,z+.41,width*.70,.033,.044,iron);
    k.box('glow',x+width*.39,y+.22,z,.031,.16,.035,'#d79a5b');
  }
  k.box('metal',x,2.15,z,width,.10,depth,'#93998f');
  const bx=-w*.023;
  k.part(ceramicForm,'metal',bx,1.08,back+.64,.40,.28,.40,chrome);
  k.part('tube','paint',bx,1.005,back+.32,.12,.47,.12,'#bb8b56',0,0,halfTurn);
  k.box('paint',w*.24,2.02,back+.095,w*.37,.91,.13,'#7d5f45');
  for(let i=0;i<3;i++)k.stockLabel(w*.24+(i-1)*w*.11,2.02,back+.166,w*.105,.38,13+i);
  glassCase(k,w*.26,back+1.60,w*.34,'pastry');
}

function riceShop(k,bay){
  const {w,back}=bay;
  for(let i=0;i<3;i++){
    const bw=Math.min(1.0,w*.19),x=-w*.13+(i-1)*bw*1.07,z=back+1.78;
    k.solid('box','paint',x,.46,z,bw,.60,.79,'#99805b');
    k.grain(x,.47,z+.397,bw-.025,.47,'#c7b594');
    k.part('globe','paint',x,.746,z,bw*.96,.30,.71,['#d6c7a5','#c8b28e','#af8f67'][i]);
    for(const side of [-1,1]){
      k.box('paint',x+side*(bw*.5-.026),.79,z,.052,.14,.84,'#987349');
      k.box('paint',x,.79,z+side*.4,bw,.14,.052,'#ab8c65');
    }
    k.stockLabel(x,.57,z+.405,bw*.56,.18,4+i);
  }
  k.box('paint',0,.76,back+.078,w-.39,1.24,.11,'#8d7352');
  k.grain(0,.76,back+.137,w-.44,1.16,'#ae9f76');
  k.box('paint',0,1.41,back+.10,w-.32,.083,.17,'#866846');
  const sx=w*.29,sz=back+1.9;
  cabinet(k,sx,sz,w*.237,.62,.65,'#8d7551');
  k.part('cabinet','paint',sx,.89,sz,.54,.20,.40,'#648171');
  k.part('tube','paint',sx,1.03,sz,.24,.26,.24,'#718b76');
  k.part('disk','metal',sx,1.11,sz+.105,.36,.13,.36,chrome,0,halfTurn);
  k.part('disk','paint',sx,1.11,sz+.184,.315,.036,.315,'#ded4aa',0,halfTurn);
  k.box('paint',sx+.025,1.15,sz+.208,.018,.125,.009,'#a44c35',0,0,-.44);
  k.part(ceramicForm,'metal',sx,1.28,sz-.04,.49,.14,.45,chrome);
  k.box('paint',-w*.23,2.19,back+.09,w*.47,.89,.12,'#756142');
  for(let i=0;i<3;i++)k.stockLabel(-w*.23+(i-1)*w*.14,2.19,back+.155,w*.13,.39,4+i);
  for(let i=0;i<5;i++){
    const x=(i-2)*Math.min(.62,w*.11),z=back+.52+(i%2)*.13,col=i%2?'#bba47c':'#d4c299';
    k.solid(sackForm,'tarp',x,.59,z,.61,.85,.61,col,0,0,(i-2)*.035);
    k.part('disk','paint',x,1.01,z,.29,.025,.29,'#a98963');
    k.stockLabel(x,.59,z+.27,.28,.18,4+i%4);
  }
}

function teaStock(k,bay){
  const {w,back,id}=bay,herbal=/藥/.test(bay.name);
  if(herbal){
    cabinet(k,-w*.12,back+.25,w*.67,2.14,.43,'#805a36');
    for(let j=0;j<3;j++)for(let i=0;i<5;i++){
      const x=-w*.12+(i-2)*w*.119,y=.54+j*.64;
      k.box('paint',x,y,back+.48,w*.11,.51,.085,wood[(i+j)%4]);
      k.stockLabel(x,y+.085,back+.527,w*.075,.15,18+(i+j)%4);
      k.box('metal',x,y-.093,back+.549,.083,.036,.041,brass);
    }
  }else{
    shelf(k,-w*.13,back+.31,w*.65,'jars',id);
    for(let j=0;j<3;j++)for(let i=0;i<5;i++){
      const x=-w*.13+(i-2)*w*.111,z=back+.60;
      const h=.27+((i+j)%2)*.075,y=.49+j*.63+h/2;
      k.part('tube','metal',x,y,z,.22,h,.22,enamel[(i+j+id)%6]);
      k.part('disk','metal',x,y+h*.51,z,.23,.029,.23,brass);
      k.stockLabel(x,y,z+.112,.137,.10,(i+j)%4);
    }
  }
  cabinet(k,w*.23,back+1.77,w*.33,.79,.75,'#7f6245');
  for(let i=0;i<3;i++){
    const x=w*.23+(i-1)*.24,z=back+1.77;
    k.part(ceramicForm,'paint',x,1.034,z,.21,.20,.21,i%2?'#8e9279':'#afac8c');
  }
  k.stockLabel(w*.23,.63,back+2.15,w*.20,.22,herbal?18:1);
}

function bottle(k,x,base,z,height,color) {
  const width=height*.37;
  k.part('tube','paint',x,base+height*.35,z,width,height*.68,width,color);
  k.part('tube','metal',x,base+height*.76,z,width*.54,height*.17,width*.54,'#aba78f');
  k.part('disk','paint',x,base+height*.90,z,width*.61,height*.12,width*.61,'#c0ad8f');
}

function shelf(k,x,z,w,kind,id){
  k.solid('box','paint',x,1.25,z-.18,w,2.24,.13,wood[id%4]);
  for(const side of [-1,1])k.box('paint',x+side*(w/2-.035),1.28,z,.065,2.28,.46,'#806244');
  for(let level=0;level<3;level++){
    const y=.46+level*.63;
    k.box('paint',x,y,z,w,.054,.48,'#ac8f67');
    k.box('paint',x,y-.035,z+.23,w,.055,.035,'#72583f');
    const count=Math.min(8,Math.max(4,Math.floor(w/.33)));
    for(let i=0;i<count;i++){
      const seed=id*19+i*13+level*7,cell=w/(count+.65);
      const px=x+(i-(count-1)/2)*cell;
      const h=(kind==='book'?.32:.25)+(seed%6)*.033;
      const base=y+.03, color=paper[seed%paper.length];
      if(kind==='book'){
        k.box('paint',px,base+h/2,z+.035,cell*.83,h,.25,color,0,0,(seed%3-1)*.04);
        k.box('paint',px,base+h*.72,z+.165,cell*.57,.025,.008,'#e0d0b1');
      }else if(kind==='jars'){
        k.part(ceramicForm,'paint',px,base+h*.51,z+.04,cell*.76,h,cell*.76,enamel[seed%6]);
        k.part('disk','paint',px,base+h*1.04,z+.04,cell*.53,.035,cell*.53,wood[seed%4]);
      }else if(i%3===0){
        bottle(k,px,base,z+.03,h+.08,['#7e5439','#687f61','#9b793f'][level]);
      }else{
        k.box('paint',px,base+h*.5,z+.03,cell*.72,h,.22,color);
        k.stockLabel(px,base+h*.54,z+.143,cell*.56,h*.46,8+(seed%4));
      }
    }
  }
}

function stool(k,x,z,tint) {
  k.solid('tube','metal',x,.33,z,.30,.43,.30,'#757a6b');
  k.part('disk','paint',x,.575,z,.43,.085,.43,tint);
}

function barber(k,bay) {
  const {w,back,id}=bay;
  const x=-w*.23,z=back+1.68;
  k.solid('disk','metal',x,.25,z,.71,.12,.71,chrome);
  k.part('tube','metal',x,.45,z,.21,.33,.21,iron);
  k.solid('box','paint',x,.73,z,.74,.24,.69,enamel[id%6]);
  k.box('paint',x,1.12,z-.32,.68,.71,.17,enamel[id%6],0,-.10);
  k.box('paint',x,1.57,z-.33,.40,.23,.18,'#5e5048');
  for(const side of [-1,1])k.box('metal',x+side*.39,.95,z,.09,.09,.56,chrome);
  k.box('metal',x,.43,z+.45,.49,.06,.26,chrome);
  cabinet(k,x,back+.32,w*.48,.64,.52,wood[id%4]);
  k.box('paint',x,1.72,back+.064,w*.45,1.50,.11,'#97683e');
  k.box(mirror,x,1.72,back+.13,w*.45-.13,1.36,.024,'#d2d1b3');
  for(let i=0;i<4;i++)bottle(k,x+(i-1.5)*.19,.83,back+.36,.25+i*.033,enamel[(id+i)%6]);
  // Helical enamel barber pole on a cream cylinder.
  const px=w*.42;
  k.part('tube','paint',px,1.80,-.20,.16,.69,.16,'#e7ddc5');
  for(let i=0;i<9;i++){
    const a=i*.8;
    k.box('paint',px+.073*Math.sin(a),1.50+i*.072,-.20+.073*Math.cos(a),.083,.085,.025,'#a4493f',a,0,-.38);
  }
  k.part('globe','glow',px,2.22,-.20,.21,.19,.21,'#d7d7b9');
}

function workshop(k,bay) {
  const {w,back,id}=bay;
  cabinet(k,w*.16,back+.52,w*.62,.74,.82,'#727366');
  k.box('paint',w*.16,1.78,back+.09,w*.64,1.51,.10,'#725d42');
  for(let i=0;i<7;i++){
    const x=w*.16+(i-3)*w*.083,y=1.64+(i%3)*.11;
    k.box('metal',x,y,back+.17,.041,.36,.05,chrome,0,0,(i%3-1)*.17);
    k.part('disk','metal',x,y+.17,back+.17,.105,.047,.105,chrome,0,halfTurn);
  }
  k.box('metal',w*.25,.99,back+.52,.37,.20,.23,'#4e6761');
  const x=-w*.31,z=back+1.75;
  // Circular cross-sections and sidewalls read from the street as a stack of tyres.
  k.solid('box','dark',x,.41,z,.65,.50,.58,'#282a27');
  for(let i=0;i<3;i++)k.part('ring','paint',x,.24+i*.16,z,.80,.80,.91,'#343733',0,halfTurn);
  if(/機車|車業|車行/.test(bay.name)){
    const px=w*.17,pz=back+2.43;
    // The restoration bay has a scooter on its centre stand.
    k.solid('box','metal',px,.49,pz,.49,.14,1.34,iron);
    for(const end of [-1,1]){
      k.part('ring','paint',px,.45,pz+end*.59,.60,.60,1,'#323532',halfTurn);
      k.part('disk','metal',px,.45,pz+end*.59,.36,.11,.36,chrome,0,0,halfTurn);
    }
    k.part('globe','paint',px,.68,pz-.31,.55,.42,.82,enamel[id%6]);
    k.part('globe','paint',px,.89,pz-.31,.51,.14,.80,'#49443b');
    k.part('globe','metal',px,.76,pz+.47,.47,.62,.28,enamel[id%6],0,-.15);
    k.box('metal',px,1.09,pz+.54,.68,.05,.09,iron);
    k.box('paint',px,1.12,pz+.61,.30,.14,.12,'#b3bcb1');
    k.box('glow',px,1.12,pz+.675,.21,.075,.016,'#c3c2aa');
  }else if(id%2===0){
    k.solid('box','paint',w*.28,.57,-1.12,.72,.81,.49,'#8f4842');
    for(let i=0;i<4;i++)k.box('metal',w*.28,.39+i*.14,-.865,.57,.024,.034,chrome);
  }
}

function textiles(k,bay) {
  const {w,back,id}=bay;
  k.solid('box','paint',-w*.21,.34,back+.46,w*.46,.40,.65,'#795b40');
  for(let j=0;j<8;j++){
    const x=-w*.22+(j-3.5)*w*.052,h=1.04+(j%3)*.22;
    k.part('tube','paint',x,.55+h*.46,back+.46,.2,h,.23,paper[(id+j)%7],0,(j%3-1)*.075,(j%4-1.5)*.047);
  }
  const x=w*.27,z=back+1.36;
  k.solid('box','paint',x,.53,z,w*.28,.74,.84,'#70523a');
  k.box('paint',x,.94,z,w*.30,.09,.90,'#ae855a');
  // Cast-iron sewing machine with a clear throat between the post and needle.
  k.box('metal',x,.998,z,.65,.045,.28,iron);
  k.box('metal',x+.22,1.14,z,.15,.29,.19,iron);
  k.box('metal',x,1.27,z,.54,.104,.17,iron);
  k.box('metal',x-.20,1.16,z,.065,.16,.085,iron);
  k.part('disk','metal',x+.34,1.26,z,.23,.071,.23,iron,0,0,halfTurn);
}

function shrine(k,bay) {
  const {w,back}=bay;
  k.box('paint',0,1.61,back+.095,w*.84,2.83,.14,'#742f23');
  for(const side of [-1,1]){
    k.part('tube','paint',side*w*.33,1.56,back+.33,.22,2.66,.22,'#ab4731');
    for(const y of [.47,2.45])k.part('disk','metal',side*w*.33,y,back+.33,.27,.10,.27,brass);
  }
  k.box('paint',0,2.83,back+.37,w*.79,.18,.43,'#94502f');
  cabinet(k,0,back+.83,w*.63,.90,.92,'#81472d');
  k.box('paint',0,1.17,back+.84,.85,.12,.59,'#885832');
  k.part('globe','metal',0,1.43,back+.84,.57,.46,.40,brass);
  k.part('globe','metal',0,1.76,back+.84,.40,.53,.34,'#bb9149');
  k.part('globe','paint',0,2.13,back+.84,.23,.29,.22,'#c9a069');
  k.part('disk','metal',0,2.30,back+.84,.33,.07,.30,brass);
  for(const side of [-1,1]){
    k.part(ceramicForm,'paint',side*w*.22,1.31,back+.87,.28,.43,.28,'#607f78');
    k.part('tube','glow',side*w*.20,1.68,back+.88,.058,.35,.058,'#e6b555');
  }
  const z=back+2.01;
  k.solid('box','paint',0,.68,z,1.64,1.03,.62,'#713e2a');
  k.box('paint',0,1.22,z,1.77,.10,.71,'#955e37');
  k.part(ceramicForm,'metal',0,1.40,z,.42,.31,.42,brass);
  for(let i=0;i<5;i++)k.part('tube','paint',(i-2)*.035,1.69,z,.011,.33,.011,'#bd8057',0,(i-2)*.049);
}

function lodging(k,bay) {
  const {w,back}=bay;
  if(bay.index%2===1){
    // Second bay of the hotel's entrance forms an adjoining waiting lounge.
    const x=-w*.25,z=back+1.6;
    k.solid('box','paint',x,.45,z,w*.34,.43,.72,'#785849');
    k.box('paint',x,.86,z-.29,w*.35,.56,.18,'#80634d');
    for(const side of [-1,1]){
      k.part('cabinet','paint',x+side*w*.081,.704,z,w*.154,.110,.58,'#ad8171');
      k.part('cabinet','paint',x+side*w*.081,.94,z-.194,w*.15,.39,.136,'#a17b68',0,-.09);
    }
    for(const side of [-1,1])k.box('paint',x+side*w*.177,.72,z,.10,.24,.70,'#926a4c');
    k.solid('box','metal',w*.25,.33,back+1.47,.78,.16,1.00,brass);
    for(const side of [-1,1]){
      k.part('tube','metal',w*.25+side*.33,1.04,back+1.12,.048,1.37,.048,brass);
      k.part('disk','paint',w*.25+side*.30,.22,back+1.81,.16,.081,.16,iron,0,0,halfTurn);
    }
    k.box('metal',w*.25,1.73,back+1.12,.72,.051,.054,brass);
    k.box('paint',w*.25,.69,back+1.50,.58,.56,.35,'#8d6952');
    k.box('metal',w*.25,.99,back+1.50,.15,.052,.041,iron);
    return;
  }
  cabinet(k,-w*.15,back+1.64,w*.52,.97,.81,'#75503a');
  k.stockLabel(-w*.15,.79,back+2.053,Math.min(1.12,w*.28),.30,16);
  k.stockLabel(-w*.16,2.51,back+.229,.79,.18,17);
  k.part('globe','metal',-w*.04,1.18,back+1.67,.17,.08,.17,brass);
  k.box('paint',-w*.23,1.169,back+1.78,.54,.038,.35,'#d9c9a3',-.12);
  k.box('paint',-w*.23,1.193,back+1.78,.022,.010,.34,'#9d8b67',-.12);
  const lx=-w*.33,lz=back+1.57;
  k.part('disk','metal',lx,1.19,lz,.24,.055,.24,brass);
  k.part('tube','metal',lx,1.39,lz,.032,.37,.032,brass);
  k.part('globe','paint',lx,1.60,lz,.37,.18,.22,'#65846f');
  k.box('glow',lx,1.54,lz+.03,.26,.022,.13,'#f6db99');
  k.box('paint',-w*.16,1.97,back+.13,w*.41,.89,.17,'#794f34');
  for(let i=0;i<5;i++)for(let j=0;j<2;j++){
    const x=-w*.16+(i-2)*w*.069,y=1.80+j*.34;
    k.box('dark',x,y,back+.23,w*.055,.23,.018,'#413c32');
    k.box('metal',x,y-.054,back+.25,.032,.072,.025,brass);
  }
  clock(k,w*.26,2.37,back+.15,.52);
  k.solid('box','paint',w*.32,.48,back+1.98,w*.23,.41,1.34,'#765847');
  k.box('paint',w*.40,.86,back+1.98,.13,.56,1.37,'#856c52');
}

function miscellaneous(k,bay,kind) {
  const {w,back,id}=bay;
  if(kind==='watch'||kind==='photo'){
    glassCase(k,-w*.19,back+1.65,w*.49,kind);
    if(kind==='watch'){
      for(let i=0;i<4;i++)clock(k,(i-1.5)*w*.16,1.98+(i%2)*.22,back+.15,.38+.09*(i%3));
    }else{
      for(let i=0;i<3;i++){
        const x=(i-1)*w*.24;
        k.box('paint',x,2.04,back+.09,.68,.85,.09,'#675443');
        k.box(mirror,x,2.04,back+.15,.55,.70,.02,'#819384');
      }
    }
  }else if(kind==='kitchen'){
    cabinet(k,-w*.20,back+.55,w*.51,.76,.81,'#929387');
    {
      const x=-w*.25,z=back+.58;
      k.part('tube','metal',x,1.11,z,.55,.33,.55,chrome);
      k.part('disk','metal',x,1.28,z,.59,.06,.59,chrome);
      k.part('globe','paint',x,1.33,z,.10,.07,.10,iron);
      for(let i=0;i<4;i++)k.part('disk','paint',-w*.05,.98+i*.037,z,.27,.038,.27,'#dad9c2');
      const sx=w*.24;
      k.solid('box','paint',sx,.64,back+1.63,w*.28,.90,.69,'#917552');
      stool(k,sx,back+2.42,enamel[id%6]);
    }
  }else if(kind==='florist'){
    for(let j=0;j<5;j++){
      const x=(j-2)*w*.155,z=back+(j%2?1.25:.67);
      k.solid(ceramicForm,'metal',x,.47,z,.47,.66,.47,chrome);
      for(let i=0;i<4;i++){
        const a=i*2.1+j,px=x+Math.cos(a)*.15,pz=z+Math.sin(a)*.15,h=.34+.07*(i%3);
        k.part('tube','paint',px,.82+h/2,pz,.027,h,.027,'#547151');
        k.part('globe','paint',px,.84+h,pz,.18,.14,.18,paper[(i+j+1)%7]);
      }
    }
  }else if(kind==='hall'&&/戲院/.test(bay.name)&&bay.index%2===1){
    for(let i=0;i<3;i++){
      const x=(i-1)*w*.24,z=back+1.63;
      k.solid('box','paint',x,.56,z,.70,.21,.57,'#934f44');
      k.box('paint',x,.90,z-.26,.68,.62,.15,'#86483e',0,-.09);
      k.part('tube','metal',x,.36,z,.12,.27,.12,iron);
      k.box('paint',x-.37,.74,z,.077,.076,.58,wood[id%4]);
    }
  }else if(kind==='hall'){
    cabinet(k,-w*.20,back+.94,w*.50,.95,.77,'#858376');
    k.box('metal',w*.24,1.76,back+.19,w*.31,.98,.31,'#80877e');
    for(let i=0;i<6;i++){
      const x=w*.24+(i%3-1)*w*.085,y=1.58+Math.floor(i/3)*.38;
      k.box('paint',x,y,back+.36,w*.076,.29,.02,'#b1b4a4');
      k.box('dark',x,y+.049,back+.377,w*.045,.023,.012,iron);
    }
    stool(k,w*.26,back+1.46,enamel[id%6]);
  }else{
    shelf(k,-w*.13,back+.31,w*.62,kind,id);
    cabinet(k,w*.22,back+1.75,w*.37,.76,.72,wood[id%4]);
    if(kind==='book'){
      for(let i=0;i<5;i++)k.box('paint',w*.22,.93+i*.047,back+1.73,.42,.046,.28,paper[(id+i)%7],(i%3-1)*.03);
    }else{
      for(let i=0;i<3;i++)bottle(k,w*.22+(i-1)*.26,.94,back+1.78,.27+i*.04,enamel[(id+i)%6]);
    }
  }
}

function sideWall(k,b,side,room,wall){
  const x=side*(b.w/2-.105),z=b.d/2-room/2;
  // Small party-wall gaps stay solid. The exposed corner bays have a real side aperture.
  const worldEdge=b.id%4===0?-1:b.id%4===3?1:0;
  const exposed=b.id>=56||(b.id<48 && side*Math.sign(Math.cos(b.angle))===worldEdge)||
    b.id===48&&side===-1||b.id===55&&side===1;
  if(!exposed){
    k.solid('box',wall,x,1.76,z,.21,3.52,room,'#aea998');
    return;
  }
  const opening=Math.min(2.3,room*.52),end=(room-opening)/2;
  for(const sign of [-1,1])k.solid('box',wall,x,1.76,z+sign*(room-end)/2,.21,3.52,end,'#b5af9e');
  k.solid('box',wall,x,.52,z,.21,1.04,opening,'#b5af9e');
  k.box(wall,x,3.14,z,.21,.76,opening,'#b5af9e');
  k.solid('box',glass,x,1.90,z,.026,1.72,opening,'#d7e5d7');
  for(const y of [1.08,2.28,2.72])k.box('metal',x,y,z,.12,.055,opening+.08,iron);
  for(const unit of [-.5,0,.5])k.box('metal',x,1.88,z+unit*opening,.11,1.70,.045,iron);
  k.box('paint',x+side*.08,1.03,z,.32,.095,opening+.16,'#918779');
}

function buildingRecipe(b,k) {
  const f=b.d/2, room=Math.min(4.82,b.d*.73),back=f-room;
  const kind=shopKind(b.name),wall=b.id%3?'stucco':'tile';
  const core=b.d-room;
  k.solid('box',wall,0,1.76,-b.d/2+core/2,b.w,3.52,core,plaster[b.id%6]);
  // The space between the rear core and the street is hollow.
  k.box(b.id%3===1?'tile':'aggregate',0,.073,f-room/2,b.w,.146,room,'#9f9d8d');
  k.box('stucco',0,3.39,f-room/2,b.w,.26,room,'#ccc7b1');
  for(const side of [-1,1])sideWall(k,b,side,room,wall);

  const bays=Math.max(1,Math.round(b.w/7.1)),w=b.w/bays;
  // One vertical pier at each bay edge: no duplicate faces or coincident columns.
  for(let i=0;i<=bays;i++){
    const x=(i-bays*.5)*w+(i===0?.13:i===bays?-.13:0);
    k.solid('box','tile',x,1.65,f-.14,.25,3.30,.30,'#b8b7a6');
    k.box('aggregate',x,.31,f-.13,.29,.43,.35,'#8f8b7e');
  }
  for(let i=0;i<bays;i++){
    const center=(i+.5-bays/2)*w;
    const local=k.offset(center,f);
    const id=b.id+i, bay={id,w,index:i,back:-room+.02,name:b.name};
    local.box('metal',0,3.00,-.12,w-.20,.33,.44,trim[b.id%4]);
    for(let j=0;j<4;j++)local.box('metal',0,2.88+j*.064,.111,w-.30,.036,.038,'#81867c');
    local.box('paint',0,3.14,.21,w-.07,.13,.97,plaster[(b.id+3)%6]);
    local.box('metal',0,2.97,.49,w*.55,.055,.10,iron);
    local.box('glow',0,2.93,.49,w*.53,.034,.065,id%4?'#ffe7b7':'#d8e9dd');
    local.box('metal',0,3.18,-room*.55,w*.52,.065,.16,iron);
    local.box('glow',0,3.13,-room*.55,w*.49,.044,.10,id%3?'#f6d69e':'#dbe7d9');
    if(b.id%5!==1)local.box('aggregate',0,.081,.295,w-.07,.162,.67,'#9a9280');
    if(kind==='watch'||kind==='book'||kind==='photo'||kind==='hotel'||kind==='hall'){
      // Stock window on the right, door open beside it.
      const left=w*.09,right=w*.43,mid=(right+left)/2;
      local.solid('box',wall,mid,.41,-.24,right-left,.70,.16,plaster[id%6]);
      local.solid('box',glass,mid,1.73,-.24,right-left,1.97,.027,'#dce6dd');
      for(const x of [left,mid,right])local.box('metal',x,1.72,-.235,.045,2.03,.082,trim[id%4]);
      for(const y of [.76,2.41,2.70])local.box('metal',mid,y,-.238,right-left+.05,.045,.085,trim[id%4]);
    }else{
      for(const side of [-1,1])local.box('metal',side*(w/2-.19),1.61,-.115,.065,2.66,.12,iron);
    }
    if(kind==='shrine')shrine(local,bay);
    else if(kind==='hotel')lodging(local,bay);
    else if(kind==='barber')barber(local,bay);
    else if(kind==='textile')textiles(local,bay);
    else if(kind==='workshop')workshop(local,bay);
    else if(/米店/.test(b.name))riceShop(local,bay);
    else if(/餅/.test(b.name))bakehouse(local,bay);
    else if(kind==='jars' && !/陶器/.test(b.name))teaStock(local,bay);
    else miscellaneous(local,bay,kind);
  }
  // Back door, transom grille and rain lip are visible in the service lanes.
  const rx=b.w*.24,rz=-f-.016;
  k.box('paint',rx,1.11,rz,1.04,2.18,.07,trim[b.id%4]);
  k.box('metal',rx,1.07,rz-.047,.91,2,.045,'#79867d');
  k.box('metal',rx+.32,1.05,rz-.078,.12,.04,.05,chrome);
  for(let i=0;i<4;i++)k.box('metal',rx,2.35+i*.07,rz-.03,.88,.036,.075,iron);
  k.box('metal',rx,2.68,rz-.11,1.18,.066,.35,'#7e847c');
}

const masonryIndex={tile:0,stucco:1,brick:2,aggregate:3};
const noop=()=>{};

function renderKit(front,m,lateral=0,outward=0){
  function part(shape,material,x,y,z,w,h,d,tint,yaw=0,pitch=0,roll=0){
    const surface=typeof material==='string'&&Object.hasOwn(masonryIndex,material)
      ? (m.masonry?.[masonryIndex[material]]??'paint') : material;
    front.put(shape,surface,lateral+x,y,outward+z,w,h,d,tint,yaw,pitch,roll);
  }
  return {
    part,solid:part,
    stockLabel(x,y,z,w,h,id){
      const surface=printedStock();
      if(surface)front.plaque(surface,lateral+x,y,outward+z,Math.min(w,h*2.5),Math.min(h,w*.58),
        atlasRect(id,4,Math.ceil(labels.length/4),.012));
    },
    box:(...args)=>part('box',...args),
    grain(x,y,z,w,h,tint){
      if(m.wood)front.plaque(m.wood,lateral+x,y,outward+z,w,h,[0,0,w*1.12,h*1.12],tint);
    },
    top(x,y,z,w,d,tint){
      if(m.wood)front.onTop(m.wood,lateral+x,y,outward+z,w,d,[0,0,w*1.12,d*1.12],tint);
    },
    offset:(x,z)=>renderKit(front,m,lateral+x,outward+z),
  };
}

export function addShopFloor(batch,b,m) {
  buildingRecipe(b,renderKit(frontage(batch,b),m));
}

export function shopColliders(b) {
  const boxes=[],cos=Math.cos(b.angle),sin=Math.sin(b.angle);
  function capture(lateral,outward) {
    return {
      box:noop,part:noop,grain:noop,top:noop,stockLabel:noop,
      solid(shape,material,x,y,z,w,h,d,tint,yaw=0){
        const a=b.angle+yaw,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
        const rx=(c*w+s*d)/2,rz=(s*w+c*d)/2;
        const cx=b.x+cos*(x+lateral)+sin*(z+outward),cz=b.z-sin*(x+lateral)+cos*(z+outward);
        boxes.push({minX:cx-rx,maxX:cx+rx,minZ:cz-rz,maxZ:cz+rz});
      },
      offset:(x,z)=>capture(lateral+x,outward+z),
    };
  }
  buildingRecipe(b,capture(0,0));
  return boxes;
}
