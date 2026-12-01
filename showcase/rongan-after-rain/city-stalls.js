import * as THREE from 'three';
import {atlasRect,frontage} from './city-batch.js';
import {randomFor} from './city-layout.js';

const fabrics=['#9c5745','#476769','#8e8470','#913f36','#586c6a','#a29070','#796558','#59687a','#b08669','#6a6d4b','#b1a38b','#774c49'];
const trim=['#57746e','#8f3c34','#837151','#68685e','#a67a61','#565e66'];
const trayType={grill:1,griddle:7,oven:2,drinks:5,soup:3,fryer:0,dessert:5,steam:2,fruit:4,craft:7,games:4};
const amber=new THREE.Color(1.92,1.19,.65),white=new THREE.Color(1.36,1.52,1.32);

function canopyShape(variant) {
  // A stitched, tensioned tarpaulin: peak, sagging front lip and uneven lower edges.
  const coords=[],uv=[],inds=[];
  const sections=12,depths=8;
  for(let iz=0;iz<=depths;iz++)for(let ix=0;ix<=sections;ix++){
    const x=ix/sections-.5,z=iz/depths-.5;
    const edge=Math.pow(Math.abs(x)*2,2);
    const y=variant===0?.22*(1-Math.abs(z*2))-.055*(1-edge):
      variant===1?.185*Math.cos(z*Math.PI)-.1*z-.062*(1-edge):
      .19*(.5-z)-.048*(1-edge);
    coords.push(x,y+.017*Math.sin(ix*1.07+iz*.48)+.012*Math.sin(ix*2.96),z);uv.push(ix/sections,iz/depths);
    if(ix<sections&&iz<depths){const a=iz*(sections+1)+ix,b=a+1,d=a+sections+1;inds.push(a,d,b,b,d,d+1);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(inds);g.computeVertexNormals();return g;
}
export function marketplaceShapes() {
  const points=[[.015,-.51],[.27,-.45],[.42,-.34],[.49,-.19],[.52,0],[.49,.20],[.42,.34],[.27,.44],[.13,.48],[.01,.49]];
  return {canopy:[0,1,2].map(canopyShape),lantern:new THREE.LatheGeometry(points.map(([x,y])=>new THREE.Vector2(x,y)),16)};
}
export function addLantern(put,geo,x,y,z,size,col='#d97744'){
  put(geo.lantern,'lantern',x,y,z,size,size*1.18,size,col);
  for(const sy of [-.48,.48])put('disk','paint',x,y+sy*size*1.14,z,size*.45,size*.08,size*.45,'#766342');
  
  put('tube','paint',x,y-size*.73,z,.021,size*.36,.021,'#b68651');
}

function foodProps(F,s,m,rng){
  const {put,onTop,plaque}=F,kind=s.kind,idx=trayType[kind],w=s.w;
  const steel='#a6aaa3',plate='#d8d9c8';
  function tray(x,z,l,d,tile=idx){
    put('box','metal',x,1.045,z,l,.095,d,steel);
    onTop(m.food,x,1.098,z,l-.056,d-.055,atlasRect(tile),'#f3ddbd');
  }
  function pot(x,z,r,withLid){
    put('disk','metal',x,1.12,z,r,.32,r,steel);
    put('disk','metal',x,1.295,z,r*1.055,.041,r*1.055,plate);
    put('disk',withLid?'metal':'paint',x,1.314,z,r*.88,.033,r*.88,withLid?steel:'#6b4e31');
    if(withLid)put('globe','paint',x,1.354,z,.12,.065,.08,'#35372f');
    for(const sign of [-1,1])put('box','metal',x+sign*r*.55,1.22,z,r*.17,.055,.11,steel);
  }
  const a=-w*.22,b=w*.19;
  if(kind==='grill' || kind==='griddle'){
    tray(a,.28,.86,.59,kind==='grill'?1:7);
    for(let i=0;i<6;i++){
      const x=a-.32+i*.129;
      put('box','paint',x,1.146,.53,.018,.017,.48,'#b89a62');
      for(let j=0;j<3;j++)put('globe','paint',x+(rng()-.5)*.04,1.15,.25+j*.103,.09,.073,.131,['#854a25','#a57446','#ba8954'][j],rng());
    }
    pot(b,.12,.53,true);
  }else if(kind==='soup'||kind==='steam'||kind==='oven'){
    if(kind==='steam'){
      for(let j=0;j<3;j++){put('disk','paint',a,1.07+j*.116,.25,.63,.108,.63,'#b49368');put('disk','paint',a,1.123+j*.116,.25,.65,.021,.65,'#cbb084');}
      onTop(m.food,a,1.367,.25,.42,.40,atlasRect(2));
    } else if(kind==='soup')pot(a,.24,.72,false);
    tray(b,.27,.64,.52);
    for(let j=0;j<4;j++)put('disk','paint',w*.38,1.061+j*.035,.1,.25,.039,.25,plate);
  }else if(kind==='drinks'||kind==='dessert'){
    tray(a,.24,.68,.51,5);
    for(let j=0;j<3;j++){
      const x=b+(j-1)*.255;
      put('tube','metal',x,1.085,.22,.20,.18,.20,steel);
      put('tube','paint',x,1.30,.22,.20,.34,.20,['#cea565','#92683f','#c4b9a3'][j]);
      put('disk','metal',x,1.487,.22,.225,.044,.225,steel);
    }
    for(let j=0;j<5;j++)put('tube','paint',w*.38,1.08+j*.042,.5,.15,.12,.15,'#eadcc2');
  }else if(kind==='fruit'){
    tray(a,.26,.82,.5,4);
    for(let i=0;i<9;i++)put('globe','paint',b+(i%3-1)*.173,1.13+Math.floor(i/6)*.13,.21+(i%2)*.16,.20,.19,.19,['#b98037','#86914c','#c49656'][i%3]);
  }else if(kind==='fryer'){
    pot(a,.18,.61,false);tray(b,.28,.77,.56,0);
    for(let i=0;i<7;i++)put('globe','paint',b+(rng()-.5)*.54,1.12+rng()*.06,.28+(rng()-.5)*.34,.11+rng()*.09,.085,.12,'#bd8e57');
  }else if(kind==='games'){
    put('box','paint',0,1.02,.24,w*.72,.20,.63,s.type===41?'#497269':'#99774a');
    if(s.type===41){
      put('box','metal',0,1.129,.24,w*.68,.015,.53,'#6f9d91');
      for(let i=0;i<9;i++)put('globe','paint',(rng()-.5)*w*.59,1.145,.24+(rng()-.5)*.43,.092,.026,.037,'#d58242',rng()*6);
    }else{
      for(let i=0;i<14;i++)put('globe','paint',(rng()-.5)*w*.66,1.155,.26+(rng()-.5)*.44,.064,.064,.064,['#a56850','#708f87','#b99659'][i%3]);
    }
  }else{
    for(let i=0;i<8;i++)put('box','paint',(i%4-1.5)*.34,1.07,.18+Math.floor(i/4)*.28,.27,.065,.24,['#93775c','#63786b','#ab9266','#82675d'][i%4],(rng()-.5)*.21);
  }
  if(s.id%3!==2 && kind!=='games' && kind!=='craft'){
    const x=-w*.38;
    put('tube','paint',x,1.144,.40,.136,.26,.136,'#c7b190');
    for(let i=0;i<5;i++)put('box','paint',x+(rng()-.5)*.08,1.34,.40+(rng()-.5)*.08,.011,.21,.012,'#af8c64',0,(rng()-.5)*.34);
  }
  if(s.id%3===1){
    put('box','metal',-w*.37,1.30,.63,.35,.43,.028,'#6d716a',0,-.12);
    plaque(m.sign,-w*.37,1.30,.654,.315,.26,atlasRect(s.type,m.signCols,m.signRows),'#f5e6ba');
  }
}

export function addStalls(batch,city,m,g,geo){
  for(const s of city.stalls){
    const rng=randomFor(731+s.id*43),F=frontage(batch,s),{put,plaque}=F;
    const w=s.w,d=s.d,canopyH=2.52+rng()*.23,canopyD=2.25+rng()*.25;
    const cloth=fabrics[(s.variant+s.id)%fabrics.length],body=trim[(s.id+s.variant)%trim.length];
    // Front counter with metal edging, caster wheels, gas bottle and lower storage.
    put('cabinet','metal',0,.61,.25,w-.07,.70,.91,body);
    for(const x of [-w*.39,w*.39]) {
      put('box','metal',x,.18,.26,.12,.19,.24,'#73736c');
      put('disk','paint',x,.112,.26,.21,.095,.21,'#393c38',0,0,Math.PI/2);
    }
    put('cabinet','metal',0,1.004,.23,w+.09,.075,1.05,'#a5aca5');
    if(m.steel)F.onTop(m.steel,0,1.044,.23,w+.044,.995,[0,0,Math.max(1,w*.81),1],'#d7d8d0');
    for(const side of [-1,1]){
      const corner=F.at(side*((w-.07)/2+.003),0,.25);
      const end=frontage(batch,{x:corner[0],z:corner[2],angle:s.angle+side*Math.PI/2});
      end.plaque(m.fixture,0,.614,.005,.82,.595,atlasRect((s.id+1)%4),'#a7a18e');
    }
    put('box','metal',0,.296,.728,w-.03,.069,.058,'#a4a89e');
    plaque(m.fixture,0,.631,.714,w-.16,.598,atlasRect(s.id%4),'#ddcfb4');
    for(const x of [-w*.47,w*.47])for(const z of [-d*.49,d*.47]){
      put('tube','metal',x,(canopyH+.06)/2,z,.045,canopyH-.08,.045,'#90978f');
    }
    put(geo.canopy[s.variant%3],s.id%4===1?'striped':'tarp',0,canopyH,-.01,w+.24,1.17,canopyD,cloth);
    // Valance, stitched hem and sign position vary between carts.
    put('box',s.id%4===1?'striped':'tarp',0,canopyH-.10,canopyD*.49,w+.23,.215,.045,cloth);
    put('box','paint',0,canopyH-.199,canopyD*.50,w+.24,.032,.035,'#999384');
    const wide=s.id%4!==2,signW=wide?w*.88:w*.62,sy=s.id%3===1?canopyH+.27:canopyH-.018;
    const sz=s.id%3===1?.51:.43;
    put('box','metal',0,sy,canopyD*.50+.038,signW+.047,sz+.047,.069,'#777a71');
    plaque(m.sign,0,sy,canopyD*.50+.075,signW,sz,atlasRect(s.type,g.cols,g.rows));
    for(const x of [-w*.35,w*.35])put('box','metal',x,canopyH-.15,.47,.05,.19,.05,'#a29d8a');
    put('box','metal',0,canopyH-.22,.47,w*.71,.083,.12,'#989b91');
    put('box','glow',0,canopyH-.262,.47,w*.66,.040,.074,s.id%7===4?white:amber);
    if(s.id%4===0 || s.id%7===2){
      const side=s.id%2===0?-1:1;
      addLantern(put,geo,side*w*.47,canopyH-.54,.75,.37,s.id%5===1?'#e8ae69':'#cc6947');
    }
    if(s.id%5===0){
      // Short split noren hang behind the prep space; angled folds catch the task light.
      const curtain=['#80533e','#8a7555','#475f65','#8e4536'][s.id%4];
      put('tube','metal',w*.14,2.18,-d*.51,.039,w*.64,.039,'#898379',0,0,Math.PI/2);
      for(let panel=0;panel<4;panel++){
        const cx=w*(.14+(panel-1.5)*.135);
        put('box','tarp',cx,1.91,-d*.51,w*.125,.52,.024,curtain,panel%2?.16:-.16);
      }
    }
    if(s.id%3===0){
      // An upright printed cloth flag projects perpendicular to the awning.
      const side=s.id%2?1:-1,site=F.at(side*w*.48,0,.88);
      put('tube','metal',side*w*.48,1.75,.88,.025,1.7,.025,'#88897c');
      for(const dir of [-1,1]){
        const banner=frontage(batch,{x:site[0],z:site[2],angle:s.angle+dir*Math.PI/2});
        banner.plaque(m.flag,dir*.105,1.93,dir*.009,.36,1.06,atlasRect(s.type,8,6),'#d9cbae');
      }
    }
    const menu=m.menu[Math.floor(s.type/16)];
    if(menu){
      const side=s.id%2?-1:1,xx=side*w*.335,yy=s.id%4===0?1.83:1.38;
      put('box','paint',xx,yy,.65,.41,.51,.058,'#63594b');
      plaque(menu,xx,yy+.018,.683,.373,.422,atlasRect(s.type%16,4,4),'#fff5db');
    }
    if(menu && (s.id%7===1 || s.id%13===0)){
      const x=-w*.34,z=1.18;
      for(const dir of [-1,1]){
        put('box','paint',x+dir*.242,.50,z,.036,.96,.048,'#876b4f',0,-.08);
        put('box','paint',x+dir*.242,.47,z-.23,.036,.93,.046,'#74614e',0,.18);
      }
      put('box','paint',x,.56,z,.47,.71,.055,'#685745');
      plaque(menu,x,.60,z+.032,.40,.44,atlasRect(s.type%16,4,4),'#e2d6bc');
      plaque(m.sign,x,.30,z+.036,.412,.115,atlasRect(s.type,g.cols,g.rows));
      const pp=F.at(x,0,z);
      city.colliders.push({minX:pp[0]-.25,maxX:pp[0]+.25,minZ:pp[2]-.21,maxZ:pp[2]+.21});
    }
    if((s.kind==='soup'||s.kind==='griddle'||s.kind==='drinks') && s.id%3!==1){
      const xx=w*.31,zz=1.10,red=s.id%2?'#934c40':'#64746b';
      put('cabinet','paint',xx,.40,zz,.38,.075,.35,red);
      for(const side of [-1,1]) for(const end of [-1,1])put('box','paint',xx+side*.134,.20,zz+end*.116,.048,.38,.05,red,0,end*.07,-side*.07);
      const pp=F.at(xx,0,zz);
      city.colliders.push({minX:pp[0]-.19,maxX:pp[0]+.19,minZ:pp[2]-.19,maxZ:pp[2]+.19});
    }
    if(s.id%4===2 && s.kind!=='games'){
      // Acrylic food cabinet frame with a top glaze and slender edge highlights.
      const xx=w*.21;
      for(const side of [-1,1])for(const zz of [.13,.63])put('box','metal',xx+side*.40,1.34,zz,.023,.56,.023,'#8d9991');
      put('box','metal',xx,1.63,.38,.86,.025,.54,'#859991');
      put('box','glow',xx,1.596,.63,.76,.019,.012,'#c5d1bb');
    }
    if(s.kind==='oven'){
      const xx=-w*.22;
      put('globe','paint',xx,1.27,.23,.75,.76,.75,'#795441');
      for(const yy of [1.13,1.43])put('disk','metal',xx,yy,.23,.70,.03,.70,'#706655');
      put('disk','metal',xx,1.59,.23,.58,.077,.58,'#8d826f');
      put('disk','paint',xx,1.637,.23,.45,.02,.45,'#2d2420');
      put('disk','glow',xx,1.65,.23,.29,.014,.29,'#b9633b');
      for(let i=0;i<7;i++){const a=i/7*Math.PI*2;put('globe','paint',xx+Math.cos(a)*.232,1.64,.23+Math.sin(a)*.232,.12,.082,.093,'#c99861',a);}
    }
    if(s.kind==='fruit' || s.kind==='grill' || s.kind==='steam'){
      const xx=w*.28;
      put('cabinet','paint',xx,1.068,.46,.55,.042,.33,'#916b48');
      if(m.wood)F.onTop(m.wood,xx,1.093,.46,.54,.30,[0,0,1,1],'#d4c6ac');
      put('box','metal',xx-.1,1.10,.45,.18,.012,.048,'#8d958e',.23);
      put('box','paint',xx+.048,1.106,.42,.12,.02,.035,'#5a4938',.23);
    }
    if(s.id%5===1 || s.id%7===4){
      const q=s.id%2?1:-1,xx=q*(w*.49+.07),zz=-.07;
      for(let level=0;level<2;level++){
        const y=.105+level*.20;
        put('box','paint',xx,y,zz,.43,.13,.58,level?'#67694b':'#67594c');
        for(let n=0;n<5;n++)put('box','paint',xx,y+.09,zz-.22+n*.11,.47,.064,.045,level?'#7d7a53':'#7b6a53');
      }
      for(let i=0;i<6;i++)put('globe','paint',xx+(i%2-.5)*.14,.45,zz+(Math.floor(i/2)-1)*.15,.14,.13,.15,['#b08d55','#7c8754','#977844'][i%3]);
    }
    if(s.id%3!==1){
      const xx=-w*.40,zz=-.12;
      for(let i=0;i<4;i++)put('disk','paint',xx,1.06+i*.029,zz,.24,.034,.24,i%2?'#b9c1aa':'#d1cfb7');
      put('disk','metal',xx-.1,1.16,zz+.28,.11,.22,.11,'#868e84');
      for(let j=0;j<3;j++)put('tube','metal',xx-.1+(j-1)*.03,1.34,zz+.28,.014,.20,.014,'#7c7f70',0,(j-1)*.16);
    }
    if(s.id%4===3){
      const xx=w*.41,zz=-.22;
      put('box','metal',xx,2.13,zz,.35,.022,.023,'#8e9387');
      for(let j=0;j<3;j++){
        put('tube','metal',xx+(j-1)*.100,1.98,zz,.012,.26,.012,'#959a90');
        put('globe','metal',xx+(j-1)*.10,1.83,zz,.077,.11,.043,'#969b90');
      }
    }
    if(s.id%4===1){
      put('tube','paint',w*.43,.49,-d*.36,.34,.65,.34,'#97978b');
      put('globe','metal',w*.43,.83,-d*.36,.32,.16,.32,'#9a9e94');
      put('box','metal',w*.43,.94,-d*.36,.14,.10,.11,'#766b50');
    }
    foodProps(F,s,m,rng);
  }
  for(const v of city.vending){
    const {put,plaque}=frontage(batch,v),palette=['#446763','#814440','#aac0ad','#9a7d62'];
    put('box','metal',0,.99,0,.91,1.91,.78,palette[v.id%4]);
    for(const x of [-.32,.32])put('box','paint',x,.06,.10,.12,.12,.43,'#3c423d');
    plaque(m.fixture,0,.99,.399,.85,1.83,atlasRect(4+v.id%4),'#fff1d4');
    put('box','glow',0,1.90,.397,.76,.029,.025,'#cfe2d4');
  }
}
