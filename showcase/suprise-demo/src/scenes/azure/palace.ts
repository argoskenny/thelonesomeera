import * as THREE from 'three';
import { GeometryBatch, seededRandom, vec } from '../../shared/geometry';
import { metricUV } from '../../shared/procedural';
import type { Palette } from './materials';

const tau = Math.PI * 2;
type Mat = THREE.Material;
type Point = [number, number, number];

// A recessed arcade. The front course sits forward of the panes, with a
// continuous inner reveal. Reuse this section for both windows and open arches.
function arcade(width:number, height:number, lift:number, lip:number, recess:number, steps:number) {
  const radius=width/2, spring=height-lift;
  const arch:number[]=[], pane:number[]=[];
  const quad=(out:number[],a:Point,b:Point,c:Point,d:Point)=>out.push(...a,...b,...c,...a,...c,...d);
  let x=radius,y=0,ox=x+lip,oy=0;
  for(let i=0;i<=steps+1;i++){
    const a=Math.min(steps,i)*Math.PI/steps;
    const u=Math.cos(a),v=Math.sin(a),h=i>steps?0:spring;
    const X=u*radius,Y=h+lift*v,OX=X+lip*u,OY=Y+lip*v;
    quad(arch,[x,y,0],[ox,oy,0],[OX,OY,0],[X,Y,0]);
    quad(arch,[x,y,-recess],[x,y,0],[X,Y,0],[X,Y,-recess]);
    quad(arch,[ox,oy,-recess],[OX,OY,-recess],[OX,OY,0],[ox,oy,0]);
    pane.push(x,y,-recess,X,Y,-recess,0,spring*.5,-recess);
    x=X;y=Y;ox=OX;oy=OY;
  }
  pane.push(-radius,0,-recess,radius,0,-recess,0,spring*.5,-recess);
  return [arch,pane].map(arr=>{
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(arr.length*2/3),2));
    g.computeVertexNormals();
    return metricUV(g);
  });
}

export function buildPalace(scene:THREE.Scene,m:Palette):void {
  const b=new GeometryBatch(true), random=seededRandom(93793);
  const box=b.box.bind(b), cyl=b.cylinder.bind(b), beam=b.beam.bind(b);
  const stone=m.stone, chalk=m.light, sand=m.trim, gold=m.gold;
  const paint=(source:THREE.MeshStandardMaterial,color:number)=>{
    const mat=source.clone();
    mat.color.setHex(color);
    return mat;
  };
  const rose=paint(stone,0xc59188), cliff=paint(m.dark,0x564858);
  const moss=paint(m.dark,0x273f34), leaf=paint(m.wall,0x5e7839);
  const copper=paint(m.roof,0xab5129), lead=paint(m.slate,0x29515a);
  copper.metalness=.49;
  copper.roughness=.73;
  const eave=paint(m.bronze,0x59311e);
  const lamp=new THREE.MeshStandardMaterial({color:0xffe6a2,emissive:0xff852a,emissiveIntensity:3.4});
  const cyan=new THREE.MeshStandardMaterial({color:0xaffeef,emissive:0x09ebff,emissiveIntensity:5.5});
  const goldPane=new THREE.MeshStandardMaterial({color:0xffb26c,emissive:0xff6b23,emissiveIntensity:1.2});
  const lights:number[]=[], colors:number[]=[], sizes:number[]=[];
  function glow(x:number,y:number,z:number,r:number,blue=false){
    lights.push(x,y,z);sizes.push(r);
    if(blue)colors.push(.04,.7,1);else colors.push(1,.34,.079);
  }

  const arches=new Map<string, THREE.BufferGeometry[]>();
  function opening(x:number,y:number,z:number,w:number,h:number,lit:Mat|null,trim:Mat,detail=false){
    const key=w+' '+h;
    let section=arches.get(key);
    if(!section){
      section=arcade(w,h,Math.min(w*.67,h*.48),w*.124,w*.116,detail?8:5);
      arches.set(key,section);
    }
    b.add(section[0].clone(),trim,x,y,z+.125*w);
    if(lit) b.add(section[1].clone(),lit,x,y,z+.125*w);
    if(detail){
      box(w*1.34,.15,w*.25,x,y-.06,z+.11*w,trim);
      box(w*.044,h-.074,w*.05,x,y+h*.5,z+.055*w,m.bronze);
      for(const f of [.26,.64])box(w,.066,w*.054,x,y+h*f,z+.06*w,gold);
    }
  }
  function profile(x:number,y:number,z:number,points:number[][],mat:Mat,n=12){
    b.add(new THREE.LatheGeometry(points.map(([r,h])=>new THREE.Vector2(r,h)),n),mat,x,y,z);
  }
  function ring(x:number,y:number,z:number,r:number,h:number,mat:Mat,n=16) {
    cyl(r,r,h,x,y,z,mat,n);
  }
  function bush(x:number,y:number,z:number,size:number){
    const shape=new THREE.IcosahedronGeometry(1,size>1.68?1:0);
    shape.scale(size,.44*size,size*.8);
    b.add(shape,random()<.68?moss:leaf,x,y,z,new THREE.Euler(random()*.36,random()*tau,random()*.3));
  }
  function vines(x:number,y:number,z:number,w:number){
    for(let i=0;i<w*1.7;i++){
      const q=x+w*(random()-.5),depth=z+random()*.5,len=random()**2*4;
      bush(q,y+random()*.36,depth,.38+random()*.7);
      if(len>.75){
        beam(vec(q,y,depth),vec(q-.34,y-len,depth-.05),.094,.085,moss);
        for(let j=0;j<6;j++)bush(q-j*.058,y-j*.16*len,depth,.18+random()*.22);
      }
    }
  }
  // Faceted basalt columns are cut back near the base, leaving the
  // courtyards and the long south viaduct cantilevered over the gorge.
  function crag(x:number,z:number,r:number,h:number){
    const n=10,levels=13;
    const g=new THREE.CylinderGeometry(r,r*.65,h+4,n,levels,true);
    const pos=g.attributes.position;
    for(let i=0;i<(n+1)*(levels+1);i++){
      const j=Math.floor(i/(n+1)),k=i%(n+1)%n;
      const q=1+.101*Math.sin(4*k+x)+.085*Math.sin(.77*j+5*k+z)+.06*Math.cos(.92*j);
      pos.setXYZ(i,pos.getX(i)*q,pos.getY(i)+Math.sin(15*k+j)*1.8,pos.getZ(i)*q);
    }
    g.computeVertexNormals();
    b.add(metricUV(g,3.3),random()<.6?cliff:m.dark,x,h*.5-2,z);
    cyl(r*.89,r*.87,1.1,x,h-.28,z,moss,10);
    for(let i=0;i<24;i++){
      const theta=random()*tau;
      bush(x+.93*r*Math.cos(theta),h-.7-random()*2,z+.91*r*Math.sin(theta),.8+random()*1.6);
    }
  }
  for(const [x,z,r,h] of [[56,-14,20,68],[41,-7,9,61],[69,-8,12,70],[61,-28,15,66],
    [39,-23,8,66],[38,2,6,59],[44,8,7,60],[63,5,8,56],[74,-25,9,64],[46,-33,9,61],
    [76,-8,6,62],[52,7,6,57],[33,-15,3,53],[39,12,3,49]])crag(x,z,r,h);

  function roof(x:number,z:number,y:number,r:number,h:number,n:number,mat:Mat){
    const shell=[[.97,0],[1.15,.024],[1.155,.059],[1.06,.063],[.96,.1],[.815,.345],[.87,.349],[.84,.38],
      [.78,.381],[.64,.52],[.465,.675],[.533,.68],[.498,.705],[.43,.71],[.23,.88],[.14,.98]];
    profile(x,y,z,shell.map(([s,t])=>[s*r,t*h]),mat,n);
    for(const [s,t] of [[1.162,.054],[.868,.364],[.518,.694],[.17,.96]]){
      ring(x,y+t*h,z,s*r,.14,gold,n);
    }
    for(const [s,t] of [[1.153,.024],[.855,.346],[.522,.678]]){
      ring(x,y+t*h,z,s*r,.16,eave,n);
    }
    for(let i=0;i<n;i++) b.at(x,z,tau*i/n,()=>{
      if(r>3.4){
        const a=1.049*r;
        box(.26,.44,.42,0,y-.34,a,stone);
        box(.36,.21,.55,0,y-.177,a,sand);
        cyl(.09,.18,.55,0,y-.72,a,rose,6);
        b.add(new THREE.OctahedronGeometry(.126),gold,0,y-1.024,a);
      }
      if(r>2.9&&i%2===0){
        const a=.88*r;
        box(.53,h*.159,.73,0,y+.162*h,a,stone);
        box(.62,.083,.89,0,y+.242*h,a,sand);
        cyl(.013,.536,.091*h,0,y+.287*h,a,eave,5);
        opening(0,y+.111*h,a+.37,.308,h*.117,i%6===0?goldPane:m.glass,rose);
      }

      beam(vec(0,y+.1*h,.961*r),vec(0,y+.37*h,.817*r),.08,.09,m.bronze);
      beam(vec(0,y+.37*h,.817*r),vec(0,y+.69*h,.455*r),.08,.09,m.bronze);
      beam(vec(0,y+.69*h,.455*r),vec(0,y+.96*h,.16*r),.08,.09,m.bronze);
    });
    if(r>2.15){
      ring(x,y+h+.26,z,r*.11,.57,eave,8);
      ring(x,y+h+.07,z,r*.143,.11,gold,8);
    }
    profile(x,y+h*.96,z,[[.165*r,0],[.18*r,.25],[.085*r,.46],[.066*r,.72],[.127*r,.93],[.07*r,1.18],[.008,1.6+r*.6]],gold,8);
  }

  // The number of stone bays is matched to the sides of the drum. Place
  // each window tangent to its own wall so there is no intersecting glass.
  function tower(x:number,z:number,y:number,top:number,r:number,n:number,rows:number,
    height:number,material:Mat,cap:Mat,ornate=false){
    const face=r*Math.cos(Math.PI/n),w=r*Math.sin(Math.PI/n)*1.22;
    const row=(top-y-.67)/rows;
    ring(x,(top+y)/2,z,r,top-y,material,n);
    for(let k=0;k<rows;k++){
      const y0=y+row*k;
      ring(x,y0,z,r*1.084,.37,ornate?sand:stone,n);
      ring(x,y0+.24,z,r*1.045,.115,m.dark,n);
      for(let i=0;i<n;i++) b.at(x,z,tau*(i+.5)/n,()=>{
        const lit=random()<.085?goldPane:m.glass;
        opening(0,y0+.78,face+.012,w,row-1.42,lit,ornate?chalk:sand,ornate&&k===rows-1);
        if(!ornate||k!==rows-1){
          box(w,.083,.049,0,y0+.374*row,face+.07,m.bronze);
          box(w,.073,.057,0,y0+.73*row,face+.07,m.bronze);
          if(r>3.4) box(.061,row-1.53,.064,0,y0+row*.5,face+.07,m.bronze);
        }
        if(ornate){
          const u=r*Math.sin(Math.PI/n);
          box(.24,row,.28,u,y0+row/2,face+.035,sand);
          box(.41,.32,.46,u,y0+row-.32,face+.028,chalk);
        }
      });
    }
    ring(x,top-.64,z,r*1.03,.32,sand,n);
    ring(x,top-.34,z,r*1.12,.34,stone,n);
    ring(x,top-.075,z,r*1.16,.13,m.bronze,n);
    roof(x,z,top,r,height,n,cap);
  }
  // Two stepped terraces, a high keep, and flanking copper lanterns.
  box(38,10,30,55,65,-12,m.wall);
  box(38.8,.67,30.8,55,69.92,-12,sand);
  box(39,.19,31,55,70.33,-12,m.dark);
  box(26,32,20,56,84,-13,stone);
  for(const h of [74,90,99.8])box(27,.72,21,56,h,-13,sand);
  tower(56,-16,92,126,7.7,16,5,14,chalk,copper,true);
  tower(44,-22,67,113,5.1,12,6,11,stone,lead,true);
  tower(49,-9,95,119,3.25,10,4,9,chalk,copper);
  tower(62,-8,95,116,3.7,10,3,10,sand,lead);
  tower(70,-18,67,114,5.8,12,6,14,stone,copper,true);
  tower(75,-9,61,96,3.7,10,4,8,rose,lead);
  tower(67,-30,62,96,5.4,12,4,9,sand,lead);
  tower(56,-32,62,113,4.4,10,6,13,rose,copper);
  tower(41,-31,61,95,3.5,10,4,11,stone,copper);
  tower(38,-12,60,100,4.3,12,5,8,chalk,copper,true);
  tower(40,-1,60,104,3.6,10,5,10,sand,lead,true);
  tower(36,-26,56,87,2.27,8,3,7,rose,copper);
  tower(37,6,54,82,2.66,8,3,7,stone,lead);
  tower(70,3,56,91,4.7,12,4,9,rose,copper,true);
  tower(63,5,59,95,4.3,12,4,11,sand,copper,true);

  // Warm western loggia. Canted walls frame a great lancet and a
  // wheel of amber glints beneath a ridged copper gable.
  function gallery(x:number,z:number,y:number,width:number,h:number,bays:number,depth:number,rows:number){
    const stride=width/bays, bay=h/rows;
    box(width,h,depth,x,y+h*.5,z-depth*.5,rose);
    for(let j=0;j<rows;j++){
      const sill=y+bay*j;
      box(width+.73,.18,depth+.72,x,sill+.16,z-depth*.5,m.dark);
      box(width+.84,.36,depth+.84,x,sill+.5,z-depth*.5,sand);
      for(let i=0;i<bays;i++){
        const u=x-width*.5+stride*(i+.5);
        opening(u,sill+1,z+.018,stride*.65,bay-1.42,random()<.13?goldPane:m.glass,chalk,true);
      }
      for(let i=0;i<=bays;i++){
        const u=x-width*.5+stride*i;
        box(.36,bay,.43,u,sill+bay*.5,z+.28,sand);
        box(.57,.43,.66,u,sill+bay-.97,z+.24,chalk);
        box(.53,.096,.64,u,sill+bay-1.24,z+.24,gold);
      }
    }
    box(width+.75,.57,depth+1,x,y+h-.08,z-depth*.5,sand);
    box(width+1.21,.23,depth+1.5,x,y+h+.27,z-depth*.5,stone);
  }
  function gable(x:number,z:number,y:number,w:number,depth:number,peak:number){
    const side=Math.hypot(w/2,peak);
    const slope=Math.atan(peak/(w/2));
    const shape=new THREE.Shape();
    shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,peak);shape.closePath();
    const g=new THREE.ExtrudeGeometry(shape,{bevelEnabled:false,depth});
    b.add(metricUV(g),stone,x,y,z-depth);
    for(const sign of [-1,1]){
      const turn=new THREE.Euler(0,0,-slope*sign);
      box(side+.96,.42,depth+1,x+sign*w*.25,y+peak*.5+.31,z-depth*.5,lead,0,turn);
      box(side+1.1,.29,.56,x+sign*w*.25,y+peak*.5+.22,z+.49,sand,0,turn);
      for(let i=0;i<depth;i+=.94)
        box(side+.92,.068,.06,x+sign*w*.25,y+peak*.5+.64,z-i,sign<0?gold:m.bronze,0,turn);
    }
    box(.35,.45,depth+1.34,x,y+peak+.62,z-depth*.5,gold);
  }
  b.at(50,3.7,-.235,()=>{
    gallery(0,0,65,18,37,6,9,5);
    gable(0,0,102.37,18.7,9.7,8.8);
    for(const sign of [-1,1]){
      tower(sign*9.03,.15,65,105,1.52,8,5,7.1,chalk,copper);
      tower(sign*7.1,3.2,59,87,1.61,8,3,6.1,sand,lead);
    }
    for(let k=-4;k<=4;k++){
      const h=6.14-Math.abs(k)*1.24;
      opening(k*1.44,103.34,.019,.94,h,k===0?goldPane:m.glass,sand,true);
    }
    for(const sign of [-1,1]){
      for(let i=0;i<14;i++){
        const x=sign*(i+.32)*.66;
        box(.35,.39,.51,x,111.63-Math.abs(x)*.939,.38,sand,0,new THREE.Euler(0,0,-sign*.754));
        box(.26,.31,.36,x,101.31,.16,chalk);
      }
      box(.53,3.84,.72,sign*8.73,103.94,.24,rose);
      cyl(.04,.54,2.13,sign*8.73,106.9,.24,m.bronze,8);
    }
    cyl(.026,.51,3.28,0,113.24,.35,gold,8);
    // Forward chapel with solid mouldings and a glazed tracery wheel.
    gallery(0,3,64,10.7,15,4,7.2,2);
    box(10.7,14,6.1,0,86,-.05,stone);
    gable(0,3,93,10.75,7,6.5);
    box(11.45,.41,7.6,0,93,-.21,sand);
    opening(0,80,3.017,7.37,12.22,m.glass,sand);
    for(let k=-2;k<=2;k++)
      opening(k*1.27,80,3.2,.92,4.9-Math.abs(k)*.2,k===0?lamp:goldPane,m.bronze,true);
    for(const radius of [.51,2.09,2.54,2.79])
      b.torus(radius,.113,0,88.18,3.64,radius===2.79?stone:gold,new THREE.Euler(),32);
    for(let k=0;k<12;k++){
      const a=tau*k/12,s=Math.sin(a),c=Math.cos(a);
      beam(vec(s*.4,88.18+c*.4,3.7),vec(s*2.75,88.18+c*2.75,3.7),.11,.13,sand);
      b.torus(.35,.064,s*1.565,88.18+c*1.565,3.64,gold,new THREE.Euler(),10);
      b.add(new THREE.CircleGeometry(.3,10),k%2?lamp:goldPane,s*1.565,88.18+c*1.565,3.56);
    }
    b.add(new THREE.CircleGeometry(.55,14),lamp,0,88.18,3.57);
    for(const q of [-1,1]){
      box(.67,22.6,.86,q*5.08,85.75,3.2,chalk);
      cyl(.09,.65,3.2,q*5.08,98.5,3.2,copper,6);
      beam(vec(q*5.08,94.4,3.14),vec(q*8.58,85.35,3.14),.56,.61,sand);
    }
    for(const [i,h] of [[0,4.15],[1,3],[2,1.73]]){
      for(const s of i?[1,-1]:[1])opening(s*i*1.39,93.96,3.02,.85,h,m.glass,sand);
    }
  });
  glow(49.14,88.18,7.8,11);

  // Reverse elevation and eastern halls remain finished when orbiting the palace.
  b.at(56,-22.95,Math.PI,()=>{
    gallery(0,0,70,27.5,31,9,4.6,4);
    gable(0,0,101.36,27.5,5,6.1);
    for(let i=-5;i<=5;i++)
      opening(i*1.9,101.92,.03,1.25,4.29-Math.abs(i)*.59,m.glass,sand);
  });
  b.at(69,-12,Math.PI/2,()=>{
    gallery(0,0,70,21,30,7,8,4);
    gable(0,0,100.4,21,7.86,4.8);
    for(let k=-4;k<=4;k++)opening(k*1.65,100.91,.04,.91,3.3-Math.abs(k)*.5,m.glass,sand);
  });
  b.at(42.96,-13,-Math.PI/2,()=>{
    gallery(0,0,70,20,31,7,6,4);
    gable(0,0,101.4,20,6,6);
  });

  // Flying buttresses tie the beacon gallery to the central complex.
  function link(left:number,right:number,y:number,z:number,w:number){
    const radius=(right-left)*.5;
    for(const p of [-1,1]){
      const arc=new THREE.TorusGeometry(radius,.434,4,16,Math.PI);
      arc.scale(1,.78,.91);
      b.add(arc,stone,left+radius,y-.78*radius-.43,z+p*w*.48);
      box(right-left,.14,.18,left+radius,y+1.02,z+p*w*.48,gold);
      for(let i=0;i<right-left;i+=.78)box(.17,1.02,.17,left+i,y+.53,z+p*w*.48,sand);
    }
    box(right-left,.53,w,left+radius,y-.26,z,m.wall);
    box(right-left,.14,w+.14,left+radius,y,z,sand);
  }
  // Sky observatory. The vane at the underside picks up the colder light
  // of the river, mirrored by slim vertical inlays in the supporting shaft.
  const lx=31.8,lz=-5.6;
  tower(lx,lz,91,109.3,2.53,10,3,7.6,chalk,copper,true);
  link(lx,40,91.8,lz,1.84);
  link(lx,39,101.2,lz,1.5);
  profile(lx,57,lz,[[.08,0],[.59,5],[.58,23.8],[1.64,25],[1.58,25.55],[1.12,26.17],[1.67,30.54],
    [2.49,32.87],[3.01,33.3],[3.01,34.49]],m.bronze,12);
  ring(lx,90.6,lz,3.15,.43,chalk,12);
  ring(lx,87.27,lz,1.84,.28,gold,12);
  ring(lx,82.81,lz,1.7,.38,sand,12);
  for(let j=0;j<8;j++)b.at(lx,lz,tau*j/8,()=>{
    box(.13,17.92,.12,0,72.1,.57,j%2?sand:cyan);
    beam(vec(0,82,1.08),vec(0,89.8,2.6),.19,.17,gold);
    b.add(new THREE.OctahedronGeometry(1).scale(.52,1.45,.63),cyan,0,85.46,1.63);
  });
  glow(lx-1,85.52,lz+2.35,13,true);
  glow(lx-1.71,85.52,lz-1.32,9,true);

  // Deep arched piers, rooted in the lower gorge, carry the south terrace.
  b.at(54,12.3,-.172,()=>{
    box(32,2.07,6.34,0,62.4,-1.85,m.wall);
    box(32.9,.46,6.79,0,63.6,-1.85,sand);
    box(33,.16,6.96,0,63.91,-1.85,m.dark);
    for(let k=-2;k<2;k++){
      const mid=8*k+4;
      for(const v of [.96,-3.11]){
        const arc=new THREE.TorusGeometry(4.06,.66,5,18,Math.PI);
        arc.scale(1,1.77,1.22);
        b.add(arc,stone,mid,54,v);
        const crown=new THREE.TorusGeometry(4.54,.173,4,18,Math.PI);
        crown.scale(1,1.77,1.23);
        b.add(crown,sand,mid,54,v+1);
        for(let i=-3;i<=3;i++){
          const h=Math.sqrt(16-i*i)*1.73;
          box(1,8.22-h,1.15,mid+i,58+h*.5,v,m.wall);
        }
        box(.77,4.27,1.65,mid,59.9,v+.03,sand);
      }
      vines(mid,63.88,1.46,6.43);
    }
    for(let k=-2;k<=2;k++){
      const u=k*8;
      box(2.71,51,5.67,u,36,-1.37,m.wall);
      box(1.56,49,1.42,u,36,.9,stone);
      for(const h of [34,48.39,53.94,60.79])box(3.25,1.01,6.42,u,h,-1.02,sand);
      for(const h of [50.24,58.19])
        opening(u,h-2,1.63,1.18,4.36,m.glass,sand);
      box(1.21,2.14,1.22,u,65.04,1,stone);
      box(1.48,.29,1.54,u,66.25,1,sand);
      cyl(.66,.44,.73,u,66.75,1,m.bronze,8);
      cyl(.031,.39,1.44,u,67.68,1,lamp,8);
    }
    for(let i=-15;i<16;i+=.49)box(.15,1.12,.19,i,64.56,1.19,stone);
    box(32,.23,.32,0,65.22,1.2,sand);
    // Broad staircase climbing six metres to the high court.
    for(let j=0;j<32;j++) {
      const h=(j+1)*.201;
      box(7,h,.348,0,63.97+h/2,-1.7-j*.338,j%2?sand:stone);
    }
    for(const x of [-3.7,3.7]){
      beam(vec(x,65,-1.7),vec(x,71.43,-12.3),.39,.44,sand);
      for(let j=0;j<16;j++)box(.21,1.65,.23,x,64.44+j*.402,-1.7-j*.676,rose);
    }
  });
  tower(35.72,12.86,37,65.23,2.47,8,3,4.19,rose,copper);
  tower(69.65,13.6,29,65.64,2.52,8,3,5.4,sand,lead);

  // Amber beacon. Narrow reflected strips accent the vertical proportions.
  const bx=59.02,bz=12.83;
  profile(bx,62,bz,[[2,0],[2,1.84],[1.47,2.55],[1.26,3.61],[1.26,13.96],[1.82,15.06],[2.42,15.41],[2.42,16.13]],rose,10);
  for(const [h,r] of [[64.62,1.91],[67.2,1.47],[74.1,1.43],[77.22,2.34],[78.15,2.73]])
    ring(bx,h,bz,r,.26,gold,10);
  for(let j=0;j<10;j++)b.at(bx,bz,tau*(j+.5)/10,()=>{
    opening(0,67.68,1.206,.53,5.99,j%3===0?goldPane:m.glass,sand);
    beam(vec(0,74.1,1.31),vec(0,78.31,2.74),.27,.23,m.bronze);
    cyl(.04,.24,1.5,0,78.99,2.48,gold,6);
  });
  for(let j=0;j<7;j++){
    const x=bx+.67*Math.sin(tau*j/7),z=bz+.67*Math.cos(tau*j/7);
    b.add(new THREE.OctahedronGeometry(1).scale(.58,1.32+random(),.66),lamp,x,79.54,z);
  }
  profile(bx,78.13,bz,[[.44,0],[1.1,1.66],[.74,2.48],[.51,3.58],[.05,5.31]],lamp,10);
  glow(bx,80.77,bz+1.4,16);
  glow(bx-1.27,80.97,bz-.57,11);
  // South entry: the city stair ends at (41,77,19). Keep the centre
  // unobstructed up to the bronze doors at z=14.05.
  b.at(41,19,0,()=>{
    const front=new THREE.Euler();
    box(8.21,1.43,12.3,0,76.28,-6,stone);
    box(8.64,.32,12.83,0,76.41,-6,sand);
    box(8.82,.29,12.91,0,75.62,-6,m.dark);
    box(7.5,13.94,8.4,0,68.55,-7.79,rose);
    for(let i=-3;i<=3;i++)
      opening(i,66.2,-3.55,.72,7.32,i===0?goldPane:m.glass,sand,true);
    box(8.13,.54,8.8,0,65.71,-7.84,sand);
    box(8.37,.19,9.04,0,65.39,-7.84,eave);
    box(7.94,.42,8.64,0,65.12,-7.84,stone);
    for(let i=-3;i<=3;i++)box(.56,.71,.64,i,64.65,-3.66,sand);
    box(7.66,.36,8.52,0,61.62,-7.79,sand);
    for(const q of [-1,1]){
      beam(vec(q*2.92,55.6,-8.54),vec(q*2.92,61.66,-4.34),1.04,.87,m.wall);
      profile(q*2.92,53.4,-8.41,[[.35,0],[.88,1.94],[.63,2.33],[.67,7.32],[1.23,8.18]],stone,8);
      for(const h of [56.12,59.74,61.18])ring(q*2.92,h,-8.41,.89,.29,gold,8);
    }
    for(const q of [-1,1]){
      beam(vec(q*3.28,66.62,-3.92),vec(q*3.28,75.66,-.36),.72,.96,sand);
      beam(vec(q*3.28,71.49,-3.43),vec(q*3.28,75.66,-.47),.36,.32,m.dark);
      box(.72,12,1,q*3.29,69.64,-3.65,chalk);
    }
    // Marble insets under the porch. The centre floor is flush with the last step.
    for(let i=-3;i<=3;i++) for(let j=0;j<7;j++){
      box(.849,.046,.777,i*.86,77.001,-.18-j*.79,(i+j)%2?stone:m.wall);
    }
    for(const q of [-1,1]) {
      box(.08,.078,6.11,q*2.111,76.991,-2.87,gold);
      box(1.16,1.17,4.42,q*3.5,77.52,-2.33,m.wall);
      box(1.21,.24,4.52,q*3.5,78.21,-2.33,sand);
      box(.38,5.7,4.84,q*3.67,80.16,-2.64,stone);
      for(const z of [-.33,-2.51,-4.73]){
        const x=q*2.78;
        box(1.12,.37,1.08,x,77.22,z,m.dark);
        box(.95,.89,.94,x,77.75,z,sand);
        profile(x,78.19,z,[[.51,0],[.51,.12],[.37,.2],[.39,.31],[.27,.43],
          [.255,3.51],[.37,3.66],[.34,3.85],[.47,3.98],[.47,4.18]],chalk);
        for(const h of [78.47,81.88,82.29])ring(x,h,z,.476,.084,gold,12);
        box(1.21,.31,1.14,x,82.53,z,sand);
        for(let j=0;j<10;j++){
          const a=j*tau/10;
          ring(x+.269*Math.sin(a),80.13,z+.269*Math.cos(a),.034,3.1,rose,5);
        }
      }
      const u=q*3.58;
      profile(u,78.16,.08,[[.39,0],[.36,.16],[.19,.32],[.13,1.29],[.39,1.54],[.42,1.77],[.04,1.83]],m.bronze,10);
      cyl(.33,.23,1.07,u,80.37,.08,lamp,8);
      cyl(.04,.49,.57,u,81.19,.08,lead,8);
      for(let j=0;j<8;j++){
        const a=j*tau/8;
        beam(vec(u+.25*Math.sin(a),79.81,.08+.25*Math.cos(a)),
          vec(u+.35*Math.sin(a),80.93,.08+.35*Math.cos(a)),.033,.041,m.bronze);
      }
      ring(u,80.93,.08,.47,.095,gold,8);
      glow(41+u,80.37,19.41,4.9);
    }
    // A timber gate faced in aged bronze, with studs, bosses and raised panels.
    box(7.6,8.81,5.23,0,81.4,-7.73,rose);
    opening(0,77,-5.08,4.04,6.81,lead,sand);
    for(const q of [-1,1]){
      const x=q*.993;
      box(1.968,4.67,.235,x,79.345,-5.046,m.bronze);
      for(const y of [77.9,79.62,81.14]){
        const h=y===81.14?.93:1.43;
        box(1.631,h,.086,x,y,-4.91,lead);
        for(const side of [-1,1]){
          box(1.719,.071,.073,x,y+side*h*.5,-4.84,gold);
          box(.066,h,.07,x+side*.817,y,-4.84,gold);
          b.add(new THREE.OctahedronGeometry(.106),gold,x+side*.817,y+side*h*.5,-4.79);
        }
        b.torus(.24,.04,x,y,-4.83,gold,front,16);
        b.add(new THREE.OctahedronGeometry(.19),m.bronze,x,y,-4.83);
      }
      b.torus(.137,.03,q*.373,78.55,-4.69,gold,front,12);
      box(.13,.095,.26,q*.373,78.706,-4.753,gold);
    }
    b.add(new THREE.CircleGeometry(1.71,24,0,Math.PI),goldPane,0,81.72,-4.93);
    for(let i=0;i<=10;i++){
      const t=i*Math.PI/10;
      beam(vec(0,81.73,-4.85),vec(1.78*Math.cos(t),81.73+1.78*Math.sin(t),-4.85),.11,.12,m.bronze);
    }
    b.add(new THREE.TorusGeometry(1.63,.082,5,24,Math.PI),gold,0,81.73,-4.76);
    // Side lights and corbelled bands are visible from the river.
    for(const q of [-1,1])b.at(3.83*q,-6.04,q*Math.PI/2,()=>{
      for(let i=-2;i<=2;i++){
        opening(i*1.36,68,-.055,.94,6.5,i?m.glass:goldPane,sand,true);
        opening(i*.98-1.43*q,78,.014,.64,4.47,m.glass,sand);
        box(.34,.96,.47,i*1.36,75.05,.05,stone);
      }
      box(7.41,.4,.44,-1.12*q,67.39,.08,sand);
      box(7.64,.12,.43,-1.12*q,67.08,.09,m.dark);
    });
    for(let i=-6;i<=6;i++){
      box(.34,.25,.43,i*.646,83.12,.38,chalk);
      box(.18,.37,.21,i*.646,82.925,.38,rose);
    }
    box(7.83,.52,7.44,0,83.11,-3.37,sand);
    box(8.64,.4,7.62,0,83.46,-3.37,stone);
    box(8.88,.18,7.83,0,83.75,-3.37,m.bronze);
    // Open span with a pair of scroll-shaped spandrels under the tympanum.
    for(const z of [-.26,-2.54]){
      b.add(new THREE.TorusGeometry(2.762,.31,7,24,Math.PI).scale(1,.73,1),chalk,0,80.88,z);
      for(const q of [-1,1]){
        b.add(new THREE.TorusGeometry(.57,.126,7,14).scale(1,.84,1),sand,q*2.14,82.42,z);
        b.add(new THREE.OctahedronGeometry(.29),gold,q*2.14,82.42,z);
      }
    }
    gable(0,.37,83.83,8.82,8.34,3.63);
    b.add(new THREE.CircleGeometry(1.16,24),lead,0,85.48,.434);
    b.torus(1.17,.148,0,85.48,.57,sand,front,24);
    b.torus(.86,.062,0,85.48,.62,gold,front,24);
    b.add(new THREE.OctahedronGeometry(.42),cyan,0,85.48,.6);
    glow(41,85.48,19.92,4.61,true);
    for(let i=0;i<8;i++){
      const t=i*tau/8;
      beam(vec(.53*Math.cos(t),85.48+.53*Math.sin(t),.59),
        vec(.834*Math.cos(t),85.48+.834*Math.sin(t),.59),.083,.11,gold);
    }
    for(const q of [-1,1]) {
      for(const y of [76.27,83.63])vines(q*3.21,y,.6,1.67);
      cyl(.04,.38,2.39,q*4.07,85.21,.13,m.bronze,8);
    }
  });

  // A shaded lower ambulatory and tiered, mossy ledges around the west face.
  b.at(35.9,-11.16,-Math.PI/2,()=>{
    gallery(0,0,53.3,32,14,11,6.7,2);
    for(let i=-15;i<17;i+=4) {
      box(.89,21,1.47,i,57.69,.65,stone);
      box(1.21,.43,1.71,i,64.87,.78,sand);
      box(1.15,.69,1.66,i,68.33,.78,sand);
      cyl(.1,.61,2.51,i,69.93,.78,copper,8);
      box(.68,1.15,.79,i+1.99,67.96,0,m.wall);
      vines(i+1.93,67.74,.55,3.77);
    }
    box(32,.14,.26,0,68.72,0,gold);
    for(let k=0;k<54;k++)
      box(.183,1.4,.26,-15.9+.6*k,68.02,.03,sand);
  });
  for(let i=0;i<41;i++){
    const t=tau*i/41,cz=-12+20*Math.cos(t),cx=54+21*Math.sin(t);
    const y=24+29*random(),r=2.12+random()*2.4;
    const g=new THREE.CylinderGeometry(r,r*(.62+random()*.48),y+7,7,7,true);
    const pos=g.attributes.position;
    for(let j=0;j<64;j++){
      const k=j%8%7,row=Math.floor(j/8);
      const s=.75+.134*Math.sin(row*1.758+k*4.345)+.148*Math.sin(cx+k*12.9);
      pos.setXYZ(j,pos.getX(j)*s,pos.getY(j)+Math.sin(k*2.1+i)*.93,pos.getZ(j)*s);
    }
    g.computeVertexNormals();
    b.add(metricUV(g,3.46),i%3===0?moss:cliff,cx,(y-7)/2,cz);
    cyl(r*.742,r*.81,1.1,cx,y-.34,cz,moss,7);
    for(let j=0;j<24;j++){
      const theta=random()*tau;
      bush(cx+.83*r*Math.cos(theta),y+.19-random()**2*3,cz+.83*r*Math.sin(theta),.35+1.08*random());
    }
  }
  b.flush(scene);

  // View-facing halo quads in one transparent pass. Existing depth rejects
  // halos when the observer crosses behind a tower, avoiding screen flares.
  const p:number[]=[],uv:number[]=[],c:number[]=[],s:number[]=[];
  for(let i=0;i<sizes.length;i++)for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
    p.push(...lights.slice(i*3,i*3+3));uv.push(u,v);c.push(...colors.slice(i*3,i*3+3));s.push(sizes[i]);
  }
  const halo=new THREE.BufferGeometry();
  halo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  halo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  halo.setAttribute('glowColor',new THREE.Float32BufferAttribute(c,3));
  halo.setAttribute('size',new THREE.Float32BufferAttribute(s,1));
  const additive=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute float size;
    attribute vec3 glowColor;
    varying vec2 coord;varying vec3 tint;
    void main(){
      vec4 point=modelViewMatrix*vec4(position,1.);
      coord=uv;tint=glowColor*smoothstep(0.,4.,-point.z);
      point.xy+=size*.5*uv;
      gl_Position=projectionMatrix*point;
    }`,
    fragmentShader:`varying vec2 coord;varying vec3 tint;
    void main(){
      float r=length(coord);
      gl_FragColor=vec4(tint,(exp(-6.3*r)*1.17+.09*exp(-4.*r*r))*(1.-smoothstep(.68,1.,r)));
    }`
  });
  scene.add(new THREE.Mesh(halo,additive));
}
