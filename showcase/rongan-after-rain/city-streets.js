import * as THREE from 'three';
import {atlasRect,frontage} from './city-batch.js';
import {localAt,randomFor} from './city-layout.js';
import {addLantern} from './city-stalls.js';

function entrance(batch,m,g,geo) {
  const site={x:-47.1,z:-49,angle:-Math.PI/2},{put,plaque}=frontage(batch,site);
  // Steel portal with welded lattice, enamel sign, bulbs and stone footings.
  for(const side of [-1,1]){
    const x=side*4.28;
    put('box','paint',x,.3,0,.53,.60,.56,'#696a5e');
    for(const dz of [-.13,.13])put('tube','metal',x,2.57,dz,.115,5.12,.115,'#786b55');
    for(let y=.69;y<4.50;y+=.44)put('box','metal',x,y,0,.068,.056,.32,'#807461');
    put('box','metal',x-side*.32,4.35,0,.91,.074,.10,'#8c795a',0,0,side*.64);
    addLantern(put,geo,x-side*.74,4.26,.08,.62,'#df8353');
  }
  for(const y of [4.67,5.47])put('box','metal',0,y,0,8.80,.12,.26,'#776a51');
  for(let i=0;i<17;i++)put('box','metal',-4.12+i*.51,5.06,0,.065,.88,.07,'#9b8861',0,0,i%2?.53:-.53);
  put('box','paint',0,5.17,.10,4.97,1.27,.32,'#565448');
  for(const x of [-2.49,2.49])put('box','metal',x,5.17,.27,.049,1.29,.07,'#b29565');
  plaque(m.sign,0,5.17,.275,4.90,1.19,atlasRect(104,g.cols,g.rows));
  const reverse={...site,angle:site.angle+Math.PI};
  frontage(batch,reverse).plaque(m.sign,0,5.17,.068,4.90,1.19,atlasRect(104,g.cols,g.rows));
  for(let i=0;i<17;i++)put('globe','glow',-2.30+i*.286,5.83,.235,.048,.048,.048,'#f5cd86');
}

function scooter(F,x,z,body){
  const {put}=F;
  for(const wheel of [-.54,.54]){
    put('ring','paint',x,.286,z+wheel,.53,.53,.93,'#343737',Math.PI/2);
    put('disk','metal',x,.286,z+wheel,.278,.096,.278,'#8e9794',0,0,Math.PI/2);
  }
  put('globe','paint',x,.52,z-.36,.47,.49,.85,body);
  put('globe','paint',x,.68,z-.29,.45,.16,.73,'#383a36');
  put('box','paint',x,.35,z+.22,.37,.074,.75,'#454943');
  put('globe','metal',x,.63,z+.47,.43,.72,.26,body,0,-.24);
  put('box','metal',x,.96,z+.49,.31,.18,.20,body);
  put('box','glow',x,.96,z+.596,.19,.07,.018,'#cccbb9');
  put('box','metal',x,1.02,z+.44,.66,.034,.071,'#6c756d');
  for(const side of [-1,1]){
    put('tube','metal',x+side*.26,1.13,z+.45,.018,.26,.018,'#838783',0,0,-side*.26);
    put('globe','metal',x+side*.30,1.25,z+.45,.14,.080,.045,'#777f79');
  }
}

function infrastructure(batch,city,m,g,geo) {
  const rng=randomFor(829),P=batch.put;
  // Sidewalk aprons and curb markings surround each block without crossing a lane.
  for(const d of city.districts) {
    P('box','paint',d.x,.013,d.z,27.5,.066,36.46,'#5e615a');
    for(const sign of [-1,1]){
      for(let i=0;i<11;i++){
        const x=d.x-12.7+i*2.54;
        P('box','paint',x,.048,d.z+sign*18.19,2.46,.057,.16,i%4?'#975347':'#827971');
      }
      for(let i=0;i<12;i++){
        const z=d.z-16.55+i*3.0;
        P('box','paint',d.x+sign*13.69,.045,z,.14,.053,2.91,i%5?'#8e5144':'#8a8074');
      }
    }
  }
  for(const z of [-49,0,49])for(const x of [-60,-20,20,60]){
    // Markings stop at the pedestrian market, with sparse zebra bands at crossings.
    if(z!==-49)for(const stripe of [-2,-1,0,1,2]){
      for(const side of [-1,1])P('box','paint',x+side*4.0,.002,z+stripe*.86,1.83,.009,.36,'#929188');
    }
    for(const sign of [-1,1]){
      P('box','metal',x+sign*5.9,.012,z+sign*5.9,.85,.018,.32,'#5d645e');
      for(let j=0;j<9;j++)P('box','dark',x+sign*5.9-.32+j*.08,.024,z+sign*5.9,.036,.006,.23,'#323a35');
    }
  }
  for(const z of [-49,0,49])for(let i=0;i<8;i++) {
    const x=-55+i*15.6,side=i%2?1:-1,site={x,z:z+side*5.91,angle:side===1?Math.PI:0},{put}=frontage(batch,site);
    put('tube','metal',0,2.65,0,.115,5.30,.115,'#768078');
    put('disk','metal',0,.22,0,.21,.44,.21,'#7a8075');
    put('box','metal',0,5.29,.63,.079,.076,1.35,'#85938a',0,-.115);
    put('globe','metal',0,5.34,1.38,.37,.12,.56,'#717d75');
    put('box','glow',0,5.273,1.38,.22,.032,.38,i%3?'#ffe1a9':'#d3e4d4');
  }
  // Distribution lines run parallel to the street, with drooping service spurs.
  for(const z of [-54.8,-42.8,-5.9,5.9,43.2,54.8]){
    const points=[-63,-36,-9,17,44,65];
    for(let k=0;k<points.length;k++){
      const x=points[k];P('tube','paint',x,3.58,z,.17,7.16,.17,'#777568');
      P('box','metal',x,6.76,z,.20,.095,1.36,'#79766c');
      for(const off of [-.50,0,.50]){
        P('tube','paint',x,6.88,z+off,.125,.19,.125,'#a6ab96');
        if(k>0)batch.cable([points[k-1],6.97,z+off],[x,6.97,z+off],.55+Math.abs(off)*.32,12);
      }
      if(k%2===1)batch.cable([x,6.64,z],[x+5.4,4.43,z+(z<0?-3.4:3.4)],.39,7);
    }
  }
  for(const x of [-47,-31,-7,9,32,50]){
    const z=-49,span=5.9;
    batch.cable([x,5.29,z-span],[x+.8,5.17,z+span],.69,14);
    const F=frontage(batch,{x,z,angle:0});
    for(let i=0;i<7;i++){
      const t=(i+.5)/7,cy=5.29*(1-t)+5.17*t-.69*4*t*(1-t)-.22;
      addLantern(F.put,geo,.80*t,cy,(t*2-1)*span,.33,i%3===2?'#e1b078':'#ba6045');
    }
  }
  for(const b of city.buildings.filter(b=>b.id%5===0||b.name==='明昌機車行')){
    const pos=localAt(b,-b.w*.31,b.d/2+.90);
    const site={...pos,angle:b.angle+.21};
    scooter(frontage(batch,site),0,0,['#7c574d','#718880','#555a68','#8e8977'][b.id%4]);
    city.colliders.push({minX:site.x-.32,maxX:site.x+.32,minZ:site.z-.77,maxZ:site.z+.77});
  }
  for(const s of city.stalls.filter(s=>s.type===41)){
    const F=frontage(batch,s);
    for(const x of [-.8,0,.8]){
      F.put('box','paint',x,.37,1.05,.34,.082,.31,'#95574a');
      for(const side of [-1,1])F.put('box','paint',x+side*.125,.19,1.05,.04,.31,.24,'#965f50');
    }
    F.put('ring','paint',s.w*.40,1.17,.44,.18,.18,.16,'#d0c3a3',0,-Math.PI/2);
    F.put('box','paint',s.w*.40,1.17,.62,.019,.024,.21,'#c7ae85');
  }
  const shrine=city.buildings.find(b=>b.name==='福安宮'),T=frontage(batch,shrine),z=shrine.d/2+1.01;
  T.put('disk','metal',0,.70,z,.61,.36,.52,'#947953');T.put('disk','metal',0,.92,z,.69,.075,.59,'#9d8053');
  for(let i=0;i<8;i++)T.put('tube','paint',(rng()-.5)*.35,1.06,z+(rng()-.5)*.21,.012,.27,.012,'#b47853');
  for(const sign of [-1,1])for(let i=0;i<18;i++){
    const a=i*.60;
    T.put('globe','paint',sign*shrine.w*.4+.175*Math.sin(a),.78+i*.088,shrine.d/2+.54+.18*Math.cos(a),.11,.13,.092,'#9a875d');
  }
  const garage=city.buildings.find(b=>b.name==='明昌機車行'),G=frontage(batch,garage);
  for(let i=0;i<10;i++)G.put('box','metal',garage.w*.19,2.12+i*.076,garage.d/2+.45,garage.w*.49,.066,.065,i%2?'#878b80':'#787e73');
  entrance(batch,m,g,geo);
}

export function addStreets(batch,city,m,g,geo){infrastructure(batch,city,m,g,geo);}
