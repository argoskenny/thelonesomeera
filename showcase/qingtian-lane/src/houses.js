import * as THREE from 'three';

// The lane is laid out in metres. Each parcel has its own tangent frame.
// The two rows have independent boundaries so gates and ridges never line up.
const plots = [
  // End of frontage, floors, construction, depth to facade, gate offset, tree offset.
  [
    [-14,3,'tile',4.2,-1.3], [-7,2,'brick',6.25,.28,-2.56],
    [1.9,3,'plaster',4.1,-1.8], [12.2,1,'wood',7.2,2.55,-1.65],
    [20,2,'tile',4.03,.95], [27,3,'plaster',5.8,-1.4,2],
    [37,2,'brick',6.55,2.5,-2.25], [43,4,'tile',3.95,-.95],
    [51,1,'wood',6.9,-1.6,1.8], [60,3,'tile',4.25,1.85],
    [68,2,'plaster',6.2,-1.55,1.8], [77,3,'brick',4.3,1.95],
  ],
  [
    [-13,1,'wood',6.8,1.9,-2.3], [-6,4,'tile',4.35,-.66],
    [1.3,2,'plaster',5.95,.85,-1.7], [8.5,2,'tile',3.96,1.1],
    [15.3,4,'plaster',5.8,-1.35,1.9], [25,2,'tile',6.8,2.2,-1.9],
    [33,3,'brick',4.91,-1.6], [40],
    [48.3,3,'tile',4.2,1.6], [58,2,'brick',6.6,-2.4,2.1],
    [66,4,'plaster',4,-1.9], [77,2,'tile',6.25,2.7,-2.3],
  ],
];
// The smaller lane has its own rhythm of two-storey walk-ups, painted
// courtyard walls, terraced houses and low timber garden homes.
const eastern = [
  [
    [-14.4,2,'tile',4.04,1.41],[-7.2,3,'plaster',5.84,-1.3,1.76],
    [1.15,2,'brick',4.12,-2],[10.65,1,'wood',6.94,-2.15,1.82],
    [18.05,2,'tile',6.25,1.42,-1.68],[25.8,4,'tile',4.12,-1.38],
    [33,2,'plaster',4.86,1.48],[40],
    [49.2,3,'brick',4.17,-2.3],[56.33,2,'plaster',4.02,1.21],
    [63.8,2,'tile',5.75,-1.5,1.64],[70,3,'brick',3.95,-1.13],
    [77,2,'tile',4.16,1.2],
  ],
  [
    [-21.3,2,'plaster',4.18,-1.52],[-13.6,3,'tile',6.03,1.41,-1.93],
    [-4.4,2,'brick',6.57,-2.17,2.3],[2.85,3,'tile',3.94,1.4],
    [11.23,2,'plaster',4.06,-1.46],[19.62,2,'brick',6.02,1.72,-2.37],
    [26.8,3,'plaster',3.96,1.6],[33.95,2,'tile',4.35,-1.35],
    [43.12,1,'wood',6.69,-1.96,2.12],[51.6,4,'tile',4.14,1.6],
    [61.2,1,'wood',7.07,2.2,-1.99],[69.16,2,'plaster',4.17,-1.8],
    [76.35,3,'brick',5.96,1.38,-1.78],[84,3,'tile',4.36,-1.32],
  ],
];
const streets={main:'青田街十二巷',east:'青田街十六巷',south:'青田街',mid:'青田街十二巷五弄',north:'松風巷'};
const sideStreets=['south','mid','north'];
const streetSeed={main:0,east:612,south:374,mid:761,north:893};

const unit = new THREE.BoxGeometry();
const rectangle = new THREE.PlaneGeometry();
const pipe = new THREE.CylinderGeometry(1,1,1,8,1);
const drum = new THREE.CylinderGeometry(1,1,1,24,1);
const ring = new THREE.TorusGeometry(1,.024,4,22);
const hoop = new THREE.TorusGeometry(1,.08,4,10);
const yAxis = new THREE.Vector3(0,1,0);
const signs = [-1,1];

function paint(w,h,draw) {
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  return map;
}

// Opaque surfaces inside recessed rooms: a shaded back wall, hanging lights,
// shelving, curtain folds and silhouettes. The jambs, sliding sashes,
// plant shelves, iron grilles and lamps in front are actual geometry.
function roomMaterial(i,rng) {
  const lit=i<7, cool=i===5, blind=i===3 || i===8;
  const map=paint(512,384,(c,w,h)=>{
    const fill=(col,x,y,a,b)=>{ c.fillStyle=col; c.fillRect(x,y,a,b); };
    const lampX=110+270*rng(), lampY=40+60*rng();
    const lamp=c.createRadialGradient(lampX,lampY,12,lampX,lampY,380);
    const palette=lit?(cool?['#fffbe1','#dfdbbc','#737e79','#475558']:['#fff4cf','#ffcf89','#dc7b43','#844631']):['#52606b','#3b4550','#273338','#192128'];
    for(let j=0;j<4;j++)lamp.addColorStop([0,.22,.58,1][j],palette[j]);
    fill(lamp,0,0,w,h);
    const wall=70+rng()*110;
    fill('#411b172c',0,0,wall,h);
    fill('#35171636',wall,0,4,h);
    fill('#250f131d',0,0,w,17);
    fill('#2318143b',0,16,w,6);
    fill('#23191b44',0,243,w,141);
    fill('#27191477',w-134,119,128,275);
    for(let row=0;row<3;row++){
      fill('#190d0dd9',w-142,row*64+108,142,6);
      let x=w-130;
      for(let j=0;j<10;j++) {
        const n=7+rng()*7, height=15+40*rng();
        fill(['#1a17189f','#51312398','#302321d0','#ab8e6e7d'][j%4],x,row*64+172-height,n,height);
        x+=n+1;
      }
    }
    if(lit && i!==1){
      fill('#542f28',lampX-1,0,2,lampY-10);
      c.fillStyle=cool?'#f7fff4':'#fffcde';
      c.beginPath(); c.ellipse(lampX,lampY,32,18,0,0,Math.PI*2); c.fill();
      fill('#885336',lampX-12,lampY-20,24,4);
      fill('#4432373b',lampX-38,lampY-8,76,2);
    }
    // A distant rubber plant and its pot behind the drapes.
    const bx=65+100*rng();
    fill('#3c2519bf',bx-19,279,38,47);
    fill('#251d16bf',bx-23,272,46,12);
    for(let j=0;j<9;j++) {
      const x=bx+rng()*106-53, y=181+80*rng();
      c.strokeStyle='#1f1916aa'; c.lineWidth=2.4;
      c.beginPath(); c.moveTo(bx,280); c.quadraticCurveTo(bx,y+8,x,y); c.stroke();
      c.fillStyle='#28231bc7';
      c.beginPath(); c.ellipse(x,y,17,7,(x-bx)*.026,0,Math.PI*2); c.fill();
    }
    for(const side of signs){
      const stop=(i===1?300:36+165*rng());
      let x=0;
      while(x<stop){
        const width=12+20*rng(),p=side<0?x:w-x-width;
        const fold=c.createLinearGradient(p,0,p+width,0);
        const tint=lit?(cool?'#9a968b':'#aa6742'):'#272c35';
        fold.addColorStop(0,tint+'cb'); fold.addColorStop(.25,tint+'98');
        fold.addColorStop(.81,tint+'63'); fold.addColorStop(.96,'#23151188');
        fill(fold,p,5,width,h); x+=width-.25;
      }
    }
    if(blind){
      for(let y=0;y<h*.84;y+=11){
        fill(lit?'#ffe2aa9b':'#24354383',0,y,w,8);
        fill('#32261e99',0,y+7,w,2);
      }
    }
    const shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#100d1081'); shade.addColorStop(.12,'#58352b0a');
    shade.addColorStop(.65,'#3e1d1600'); shade.addColorStop(1,'#0a1117bd');
    fill(shade,0,0,w,h);
    for(let n=0;n<1900;n++) fill('#cabb9740',rng()*w,rng()*h,rng()*2,rng()*2);
  });
  return new THREE.MeshStandardMaterial({
    color:lit?0x302a21:0x506170,metalness:lit?.03:.35,roughness:lit?.56:.23,
    emissiveMap:map,emissive:0xffffff,emissiveIntensity:lit?[2.4,1.4,3.3,1.75,1.65,1.35,2.6][i]:.68
  });
}

// Enamel address plaques and red Spring Festival papers share one texture.
function enamel() {
  const numbers={};
  const labels=[];
  for(const [id,count] of Object.entries({main:25,east:28,south:10,mid:6,north:10})){
    numbers[id]={};
    for(let n=id==='main'?0:1;n<=count;n++){
      numbers[id][n]=30+labels.length;
      labels.push([streets[id],n || '1之1']);
    }
  }
  const map=paint(2048,1536,(c)=>{
    const face='"PingFang TC","Noto Sans CJK TC","Microsoft JhengHei",sans-serif';
    for(let n=0;n<labels.length;n++){
      const [street,number]=labels[n];
      c.save(); c.translate(n%8*256,Math.floor(n/8)*128);
      c.fillStyle=n%7===1?'#185f8b':'#08785d'; c.fillRect(0,0,256,128);
      c.strokeStyle='#e7ebda'; c.lineWidth=3;
      c.beginPath(); c.roundRect(6,6,244,116,9); c.stroke();
      c.textAlign='center'; c.fillStyle='#f3f4de';
      c.font='700 26px '+face; c.fillText(street,128,37,219);
      c.font='bold 83px Arial'; c.fillText(String(number),128,110,114);
      c.font='bold 22px '+face; c.fillText('號',201,106);
      for(const x of [15,241]){
        c.fillStyle='#a2a38f'; c.beginPath(); c.arc(x,64,4,0,7); c.fill();
        c.fillStyle='#273326'; c.fillRect(x-2,63,5,2);
      }
      c.restore();
    }
    c.translate(0,512);
    const lines=['花開富貴迎春到','竹報平安納福來','年年順景財源廣','歲歲平安福壽多'];
    for(let n=0;n<4;n++){
      c.save(); c.translate(n*64,768);
      c.fillStyle=n>1?'#a62f24':'#b82c23'; c.fillRect(0,0,64,256);
      c.strokeStyle='#e28538'; c.lineWidth=2;
      c.strokeRect(4,3,56,250);
      c.textAlign='center'; c.fillStyle=n<2?'#251516':'#ffca6b';
      c.font='bold 32px "BiauKai","Kaiti TC",'+face;
      Array.from(lines[n]).forEach((ch,j)=>c.fillText(ch,32,32+35*j,50));
      c.restore();
    }
    c.fillStyle='#aa271f'; c.fillRect(256,768,256,256);
    c.save(); c.translate(384,896); c.rotate(Math.PI/4); c.fillStyle='#eab755';
    c.textAlign='center'; c.font='bold 156px "BiauKai","Kaiti TC",'+face;
    c.fillText('福',0,58,184);
    c.restore();
    c.fillStyle='#c8c9b9'; c.fillRect(512,768,512,256);
    c.fillStyle='#313934'; c.fillRect(535,799,319,82);
    c.fillStyle='#5b281e'; c.fillRect(783,804,64,73);
    c.font='bold 67px monospace'; c.fillStyle='#ede8dc'; c.fillText('02846.3',552,862);
    c.font='bold 38px Arial'; c.fillStyle='#222a29'; c.fillText('kWh',880,853);
    c.font='bold 34px '+face; c.fillText('電 度 表',540,931);
    c.font='28px monospace'; c.fillText('No. 3875021',730,926);
    for(let n=0;n<113;n++)c.fillRect(535+4*n,953,n%3===0?3:1,46);
  });
  const mat=new THREE.MeshStandardMaterial({map,roughness:.44,metalness:.07});
  const panels=Array(24);
  function panel(x,y,w,h) {
    const g=rectangle.clone(),uv=g.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setXY(j,(x+1+uv.getX(j)*(w-2))/2048,1-(y+1+(1-uv.getY(j))*(h-2))/1536);
    return g;
  }
  for(let n=0;n<4;n++)panels.push(panel(n*64,1280,64,256));
  panels.push(panel(256,1280,256,256));
  panels.push(panel(512,1280,512,256));
  for(let n=0;n<labels.length;n++)panels.push(panel(n%8*256,Math.floor(n/8)*128,256,128));
  return {mat,panels,numbers};
}

function palette(ctx){
  const wall=(kind,col)=>ctx.surfaces.wall(kind,col);
  const steel=(color,roughness=.42,metalness=.48)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const lit=(color,strength)=>new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(strength)});
  return {
    plaster:[0xb5b3a1,0xdccfb5,0x9aa9a4].map(c=>wall('plaster',c)),
    tile:[0xcab39e,0xa17865,0xc1c6b4,0xd2c4ac].map(c=>wall('tile',c)),
    brick:[0x99513c,0xae6950].map(c=>wall('brick',c)),
    wood:[0x815439,0x5e4434].map(c=>wall('wood',c)),
    cement:[0xb7b8ab,0x969990,0x7d8278].map(c=>wall('concrete',c)),
    celadon:wall('tile',0x82a398), mist:wall('plaster',0xc1c9c5), slate:wall('tile',0x687f81),
    seafoam:wall('plaster',0x8eada7), oyster:wall('tile',0xd4d3c1),
    fabric:[0xe0ded1,0x879eb3,0xa97d6b].map(c=>steel(c,.91,0)),
    gate:[0x496363,0x593b31,0x707b75,0x3a5159].map(c=>wall('metal',c)),
    shutters:[0x7d8d89,0x617880,0x88867a].map(c=>wall('metal',c)),
    oxidized:wall('metal',0x734931), blue:wall('metal',0x405d65),
    graphite:steel(0x272b2d), brass:steel(0xbc955b,.31,.65), red:steel(0xa93927,.49,.3),
    black:steel(0x131d22,.65,.16), iron:steel(0x394449), dark:steel(0x0b1014,.97,0),
    chrome:steel(0xb1b7b3,.28,.71), aluminium:steel(0x8d9999), pvc:steel(0xbebdb0,.61,.06),
    roof:wall('metal',0x485456), ridge:steel(0x475253,.59,.16), grate:steel(0x554f44,.48,.55),
    white:lit(0xffdaa3,6.2), tube:lit(0xffedc2,3.8),
    leaves:new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.58}),
    enamel:enamel(),rooms:Array.from({length:10},(_,i)=>roomMaterial(i,ctx.rng(123+i))),
  };
}

function toolkit(group,side){
  function put(geo,m,d,h,z,depth,height,width){
    const mesh=new THREE.Mesh(geo,m);
    mesh.position.set(side*d,h,z);
    mesh.scale.set(depth,height,width);
    group.add(mesh); return mesh;
  }
  const b=(m,d,h,z,D,H,W)=>put(unit,m,d,h,z,D,H,W);
  const cyl=(m,d,h,z,r,H,geo=pipe)=>put(geo,m,d,h,z,r,H,r);
  function rod(m,d,y,z,d2,y2,z2,r,geo=pipe){
    const line=new THREE.Vector3(side*(d2-d),y2-y,z2-z);
    const obj=put(geo,m,(d+d2)/2,(y+y2)/2,(z+z2)/2,r,line.length(),r);
    obj.quaternion.setFromUnitVectors(yAxis,line.normalize()); return obj;
  }
  function panel(m,d,y,z,w,h,geo=rectangle){
    const mesh=put(geo,m,d,y,z,w,h,1);
    mesh.rotation.y=-side*Math.PI/2; return mesh;
  }
  return {b,cyl,put,rod,panel};
}

// Open concrete channels, partially bridged by precast lids and slotted
// cast-iron grids. Each section follows the local slope of the street curve.
function gutters(ctx,m){
  const rand=ctx.rng(628+streetSeed[ctx.id]), group=new THREE.Group();
  ctx.scene.add(group);
  const runNorth=ctx.id==='main'||ctx.id==='east';
  for(const side of signs){
    const {b}=toolkit(group,side);
    // At a junction the longitudinal curbs own the 1.63 m corner returns.
    // The transverse curbs start exactly at the back edge of those returns.
    const outer=ctx.id==='main'?side<0:ctx.id==='east'?side>0:
       ctx.id==='south'?side>0:ctx.id==='north'&&side<0;
    const intervals=runNorth?(outer?[[-29,84]]:[[-23,34],[39,78]]):
      (outer?[[-1.5,45.5]]:[[(ctx.id==='mid'?2:1)+4.13,43-4.13]]);
    for(const [from,to] of intervals){
      const count=Math.round((to-from)*2),step=(to-from)/count;
      for(let i=0;i<count;i++){
        const start=from+i*step,end=start+step;
        const x0=ctx.center(start),x1=ctx.center(end),slope=(x1-x0)/step;
        const length=step;
        const piece=(mat,d,y,w,h,gap=0,offset=0)=>{
          const shape=b(mat,((x0+x1)*.5-slope*offset)*side+d,y,-start-step*.5+offset,w,h,length-gap);
          // The street mesh has transverse sections parallel to X. Shearing
          // these lids onto the same sections avoids overlaps at tight bends.
          shape.updateMatrix();
          shape.matrixAutoUpdate=false;
          shape.matrix.elements[8]=-slope*(length-gap);
          return shape;
        };
        const cover=rand()>.32?m.cement[1]:m.cement[2];
        const raised=rand()*.003;
        piece(m.dark,2.67,-.155,.38,.115);
        piece(m.cement[2],2.531,-.105,.066,.223);
        piece(m.cement[2],2.816,-.107,.078,.228);
        piece(m.cement[2],2.677,-.078,.265,.04);
        piece(m.cement[2],3.47,-.103,1.266,.313);
        piece(m.cement[rand()<.15?0:1],3.49,.037,1.281,.086,.003);
        // A thin arris, exposed where old slabs meet the curb.
        piece(m.cement[0],2.889,.043,.079,.081,.006);
        const p=(i===0||i===count-1)?0:(Math.round(2*start)+44+(side>0?6:11))%19;
        if(p<3 || (i%13===0 && rand()<.45)){
          for(const d of [2.565,2.674,2.783])piece(m.grate,d,-.009,.016,.038,.003);
          for(let k=-4;k<=4;k++)piece(m.grate,2.674,-.005,.239,.036,length-.022,k*.0555);
        } else if(p!==3 || rand()<.68){
          // Split slab around the lifting holes so a close look sees real depth.
          piece(cover,2.677,-.014+raised,.242,.049,.079);
          for(const a of signs){
            piece(cover,2.586,-.014+raised,.06,.049,length-.036,a*(length*.5-.023));
            piece(cover,2.768,-.014+raised,.06,.049,length-.036,a*(length*.5-.023));
          }
        }
      }
    }
  }
}

function parcel(ctx,m,side,start,plot,no,number=no,corner=0){
  const [end,levels,kind,front,gate,tree]=plot, s=(start+end)*.5;
  const seed=streetSeed[ctx.id]+(ctx.id==='main'&&number!==no?171:0);
  const group=ctx.frame(s), rand=ctx.rng(347+no*217+seed+number-no), pick=a=>a[Math.floor(a.length*rand())];
  if(corner){
    group.rotation.y=0;
    group.position.x=ctx.center(corner>0?start:end);
  }
  const {b,cyl,put,rod,panel}=toolkit(group,side);
  const angle=group.rotation.y;
  const toZ=(cut,d)=>((s-cut)+Math.sin(angle)*side*d)/Math.cos(angle);
  const z0=toZ(end,3.55), z1=toZ(start,3.55), mid=(z0+z1)*.5, width=z1-z0;
  const court=front>5, timber=kind==='wood', hero=!seed&&(no===7 || no===8);
  const gateW=court?(timber?1.74:1.55):1.78;
  const lot={group,side,s,width,gate,gateW,street:ctx.id,number:number||'1之1',trees:tree===undefined?[]:[[side*(timber?4.62:4.42),tree]],pots:[],ac:[]};
  ctx.lots.push(lot);
  const original=hero && !timber?m.tile[1]:pick(m[kind]);
  // Different generations of facade and parapet repairs. Lower-storey
  // glaze is often retained after an upper floor is rendered and repainted.
  const finishes={
    1:[m.slate,m.oyster],3:[m.cement[1],m.seafoam],5:[m.tile[3],m.plaster[2]],
    9:[m.celadon,m.mist],10:[m.plaster[2],m.oyster,m.seafoam],11:[m.cement[1],m.tile[3]],
    12:[m.oyster,m.slate],13:[m.brick[0],m.plaster[1]],14:[m.celadon,m.mist,m.oyster],
    15:[m.slate,m.tile[0],m.mist],16:[m.plaster[0],m.seafoam],
    18:[m.cement[1],m.oyster],19:[m.tile[0],m.plaster[1]],20:[m.brick[1],m.cement[0]],
    21:[m.seafoam,m.oyster],22:[m.plaster[0],m.cement[1],m.mist],
    23:[m.cement[0],m.celadon,m.seafoam],24:[m.tile[3],m.oyster],
  }[no] || [original];
  const storeyWall=i=>finishes[Math.min(i,finishes.length-1)];
  let outer=storeyWall(0);
  const boundary=timber?m.brick[1]:court?pick([...m.cement,...m.brick]):outer;
  const surround=({10:m.cement[0],12:m.cement[1],16:m.cement[2],20:m.cement[1],24:m.cement[0]})[no]||boundary;
  const trim=pick([m.cement[0],m.cement[1],m.tile[3]]);
  const sash=timber?m.wood[1]:pick([m.aluminium,m.graphite,m.chrome]);
  const post=timber?m.cement[1]:pick(m.cement);
  const grille=no%3===1?m.iron:m.graphite, steeldoor=pick(m.gate);
  const storey=timber?3.24:3.05+.16*rand(),roof=storey*levels+.15;
  const maxZ=toZ(start,front)-.1, minZ=toZ(end,front)+.1;
  const zMid=(maxZ+minZ)/2, span=maxZ-minZ;
  const sign=(index,d,y,z,w,h)=>panel(m.enamel.mat,d,y,z,w,h,m.enamel.panels[index]);
  const light=(d,h,z,warm,r,p,t)=>ctx.light(group,side*d,h,z,warm,p,r,t);

  // Creepers follow selected ledges. Leaves fold along the midrib, with
  // separate tones at the stem and at the outer tip.
  const plant=ctx.rng(18847+290*no+seed*19+number-no);
  function vines(d,y,z,w,drop,target=group,normal=side){
    const position=[],color=[],index=[];
    const tone=new THREE.Color();
    const add=(p,k)=>{
      position.push(normal*p.x,p.y,p.z);
      color.push(k*tone.r,k*tone.g,k*tone.b);
    };
    function leaf(p,theta,size){
      const axis=new THREE.Vector3(-.22-plant()*.57,-Math.cos(theta),Math.sin(theta)).normalize();
      const v=new THREE.Vector3(plant()-.5,Math.sin(theta),Math.cos(theta)).normalize();
      const l=size*(.72+.49*plant()), width=l*(.21+.15*plant());
      const n=position.length/3;
      tone.setHex([0x486936,0x648343,0x3f5d37,0x74954e,0x314f37][Math.floor(plant()*5)]).multiplyScalar(.48+.73*plant());
      // Curved margins and an arch along the midrib of a trailing heart-shaped leaf.
      for(let j=0;j<=5;j++){
        const f=j*.2;
        const center=p.clone().addScaledVector(axis,l*f);
        center.y+=l*(.114*Math.sin(f*Math.PI)-.12*f*f);
        const half=width*[.07,.92,1,.81,.47,.015][j];
        const left=center.clone().addScaledVector(v,-half),right=center.clone().addScaledVector(v,half);
        left.y-=.21*half;right.y-=.31*half;
        if(j===1){left.addScaledVector(axis,-l*.14);right.addScaledVector(axis,-l*.14)}
        add(left,.57+.27*f);add(center,.80+.38*f);add(right,.54+.21*f);
        if(j<5){
          const k=n+j*3;
          index.push(k,k+1,k+3,k+3,k+1,k+4,k+1,k+2,k+4,k+4,k+2,k+5);
        }
      }
    }
    const density=Math.ceil(w*9.2);
    for(let i=0;i<density;i++){
      const t=(i+plant())/density;
      const length=.094+drop*Math.sin(t*3.14)*(.28+plant()**2*.86);
      let last=new THREE.Vector3(d+.124,y-.067,z+(t-.5)*w);
      const step=4+Math.floor(length/.069);
      const offset=plant()*.08;
      for(let j=0;j<=step;j++){
        const f=j/step;
        const p=new THREE.Vector3(d-offset-.027*Math.sin(4*f),y+.08-length*f,last.z+.034*(plant()-.5));
        const n=position.length/3;
        tone.setHex(0x49482d);
        add(last,.83);add(last.clone().add(new THREE.Vector3(0,0,.008)),1);
        add(p,.83);add(p.clone().add(new THREE.Vector3(0,0,.008)),1);
        index.push(n,n+1,n+2,n+2,n+1,n+3);
        if(j===0)leaf(p,2.2+plant()*2,.143);
        for(const a of signs)leaf(p,a*(.59+plant()*.93),.08+plant()*.086);
        last=p;
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
    g.setIndex(index);g.computeVertexNormals();
    target.add(new THREE.Mesh(g,m.leaves));
  }

  function utilityBox(d,z){
    b(m.iron,d-.053,1.503,z,.139,.381,.255);
    b(m.aluminium,d-.13,1.502,z,.047,.356,.242);
    b(m.black,d-.158,1.539,z,.036,.146,.199);
    sign(29,d-.179,1.545,z,.174,.112);
    b(m.iron,d-.169,1.718,z,.129,.046,.282).rotation.z=side*.12;
    for(const a of signs){
      b(m.graphite,d-.159,1.366,z+a*.091,.014,.019,.023);
      cyl(m.pvc,d-.057,2.338,z+a*.057,.016,1.29);
      cyl(m.iron,d-.057,2.01,z+a*.057,.022,.041);
      rod(m.pvc,d-.057,2.969,z+a*.057,d+.159,2.996,z+a*.057,.016);
    }
  }

  function casting(d,y,z,w,h,bars,lattice,metal=grille){
    const step=w/bars;
    for(const a of signs){
      b(metal,d,y+a*h*.5,z,.038,.038,w+.04);
      b(metal,d,y,z+a*w*.5,.038,h,.037);
    }
    for(let j=1;j<bars;j++)b(metal,d,y,z-w*.5+step*j,.019,h,.019);
    if(!lattice){
      b(metal,d,y+h*.23,z,.027,.024,w);
      return;
    }
    for(const a of signs)b(metal,d,y+a*step*.55,z,.031,.024,w);
    for(let j=0;j<bars;j++){
      const p=z-w*.5+step*(j+.5);
      if(j%2===1){
        const o=put(hoop,metal,d,y,p,step*.475,step*.5,step*.475);
        o.rotation.y=Math.PI*.5;
      } else {
        for(const a of signs){
          b(metal,d,y+a*step*.26,p-step*.24,.018,step*.736,.014).rotation.x=a*.755;
          b(metal,d,y+a*step*.26,p+step*.24,.018,step*.736,.014).rotation.x=-a*.755;
        }
      }
    }
  }

  function canopy(d,y,z,w,depth,color,corrugated=true){
    const tilt=.135;
    b(color,d-depth*.5,y-depth*.065,z,depth,.054,w).rotation.z=side*tilt;
    b(grille,d-depth,y-.15*depth,z,.052,.094,w+.025);
    if(corrugated){
      const n=Math.ceil(w/.16);
      for(let j=0;j<=n;j++)b(color,d-.5*depth,y-depth*.065+.033,z+w*(j/n-.5),depth,.031,.027).rotation.z=side*tilt;
    }
    for(const a of signs){
      b(grille,d-depth*.45,y-depth*.058-.056,z+a*(w*.5-.12),depth*.92,.059,.04).rotation.z=side*tilt;
      rod(grille,d+.026,y-.49,z+a*(w*.5-.12),d-depth*.8,y-.059-.108*depth,z+a*(w*.5-.12),.017);
    }
  }

  function room(d,base,z,w,level,style,forcedBright=false){
    const entry=style==='entry', balcony=style==='balcony';
    const lower=entry?.14:balcony?.25:(hero?.77:.63)+.23*rand();
    const top=timber?2.64:(hero?2.52:2.59)+.14*rand(),height=top-lower,y=base+lower+height*.5;
    const lit=forcedBright || rand()<(level===0?.69:.43);
    const roomId=lit?(forcedBright?2:Math.floor(rand()*7)):7+Math.floor(rand()*3);
    const elbow=lit && level===0 && ctx.id==='south';
    const id=elbow && number===10 ? 5 : elbow && number===2 ? 1 : roomId;
    const depth=entry?.43:.26;
    const metal=entry?m.graphite:sash;
    // Beam and sill around a genuine reveal in the facade.
    b(outer,d+.32,base+lower*.5,z,.64,lower,w);
    b(outer,d+.32,base+(storey+top)*.5,z,.64,storey-top,w);
    for(const a of signs) {
      b(metal,d+.042,y,z+a*(w/2-.036),.13,height,.073);
      b(metal,d+.035,y+a*(height/2-.029),z,.14,.058,w);
    }
    b(trim,d-.049,base+lower-.045,z,.21,.09,w+.124);
    panel(m.rooms[id],d+depth,y,z,w+.001,height+.003);
    if(lit)light(d-.28,y+.23,z,id===5?0xffdeb5:0xffab65,4.6,forcedBright?2.12:1.38,'window');
    const panes=w>2.7?4:w>1.77?3:2;
    for(let k=1;k<panes;k++) {
      const lateral=z-w*.5+k*w/panes;
      b(metal,d+.037,y,lateral,.098,height,.046);
      b(metal,d+.059,y,lateral+.032,.073,height,.025);
    }
    b(metal,d+.03,base+top-(timber?.29:.38),z,.107,.042,w);
    if(balcony || entry || timber)b(metal,d+.041,base+.91,z,.097,.041,w);
    if(style==='cage'){
      const depth=.33;
      b(grille,d-.155,base+lower-.01,z,.39,.048,w+.16);
      casting(d-depth,y,z,w+.13,height+.04,Math.round(w/.157),rand()>.48);
      for(const a of signs){
        for(const h of [lower,lower+height*.5,top])b(grille,d-.16,base+h,z+a*(w*.5+.063),.355,.029,.029);
        b(grille,d-.156,y,z+a*(w*.5+.063),.022,height,.02);
      }
      canopy(d,base+top+.14,z,w+.35,.52,pick([m.blue,m.oxidized,m.roof]),level<2);
    }
    if(style==='balcony'){
      const reach=court?.94:.8,face=d-reach;
      b(trim,d-reach*.5,base+.026,z,reach,.19,w+.52);
      b(grille,face-.012,base+.068,z,.034,.031,w+.53);
      for(const a of signs){
        b(outer,d-.5*reach,base+.54,z+a*(w/2+.184),reach,.9,.15);
        b(trim,d-.5*reach,base+1.014,z+a*(w/2+.184),reach+.092,.064,.18);
        b(grille,d-.5*reach,base+1.193,z+a*(w/2+.19),reach,.042,.047);
      }
      if(no%3===0){
        b(outer,face+.092,base+.52,z,.184,.81,w+.214);
        b(trim,face+.06,base+.959,z,.235,.069,w+.24);
      }else{
        casting(face+.032,base+.615,z,w+.23,.96,Math.round(w/.155),level<3);
      }
      for(const a of [-1,0,1])b(grille,face+.03,base+1.043,z+a*(w/2+.11),.033,.3,.028);
      b(m.chrome,face+.031,base+1.194,z,.045,.044,w+.464);
      if(level===1 && no%3!==2 || level===2 && no%4===2){
        const planterZ=z-.23*w;
        b(m.oxidized,face-.102,base+1.09,planterZ,.207,.216,.861);
        b(m.wood[0],face-.106,base+1.178,planterZ,.236,.049,.882);
        for(const a of signs){
          b(m.graphite,face-.084,base+.977,planterZ+a*.338,.295,.043,.034);
          b(m.graphite,face+.044,base+1.086,planterZ+a*.338,.035,.237,.034);
        }
        vines(face-.212,base+1.187,planterZ,.82,.67);
      }
      if(level===1 && [3,9,12,15,18,19].includes(no)){
        // Metal clothes-drying rack with cotton towels.
        for(const a of signs){
          rod(m.iron,d-.31,base+2.83,z+a*w*.42,d-.51,base+2.16,z+a*w*.42,.013);
          b(m.iron,d-.18,base+2.827,z+a*w*.42,.39,.038,.038);
        }
        rod(m.chrome,d-.51,base+2.16,z-w*.48,d-.51,base+2.16,z+w*.48,.017);
        const count=w>2.36?3:2;
        for(let j=0;j<count;j++){
          const tw=Math.min(w*.265,.49+.09*plant()), th=.51+.42*plant();
          const offset=z+w*.76*((j+.5)/count-.5);
          if(j===0 || j===2 && no%2===1){
            const pivot=base+2.105, radius=Math.min(.204,tw*.47);
            for(const a of signs){
              rod(m.aluminium,d-.51,pivot,offset,d-.51,pivot-.122,offset+a*radius,.007);
              rod(m.aluminium,d-.51,pivot-.122,offset+a*radius,d-.51,pivot-.121,offset,.007);
            }
            rod(m.aluminium,d-.51,pivot,offset,d-.51,pivot+.067,offset,.008);
            continue;
          }
          const geom=new THREE.PlaneGeometry(tw,th,10,6);
          const v=geom.attributes.position;
          for(let k=0;k<v.count;k++){
            const u=v.getX(k),f=.5-v.getY(k)/th;
            const fold=Math.sin(u*38+f)*.019+Math.sin(u*61)*.009;
            v.setXYZ(k,u+.026*f*f,v.getY(k)+f*.022*Math.sin(u*17),.011+fold*(.29+.95*f)+f*.067);
          }
          geom.computeVertexNormals();
          const towel=panel(m.fabric[(j+no)%3],d-.51,base+2.162-th*.5,offset,1,1,geom);
          towel.material.side=THREE.DoubleSide;
          for(const a of signs)b(m.chrome,d-.52,base+2.178,offset+a*tw*.35,.051,.073,.022);
        }
      }else if((level+no)%2===1){
        const p=z+.29*w;
        for(let j=0;j<2;j++){
          const y=base+.258+j*.291;
          b(j?m.blue:m.gate[2],d-.393,y,p,.494,.268,.611);
          b(m.cement[0],d-.393,y+.14,p,.518,.031,.633);
          b(m.iron,d-.642,y+.041,p,.021,.054,.173);
        }
      }
    }
  }

  // Clearances along the exact bend; avoid the two street-light bases.
  for(const a of signs){
    const extent=(a>0?z1-gate:gate-z0);
    const n=Math.min(Math.floor((extent-gateW*.5-.51)/.475),hero?6:1+Math.floor(rand()*4));
    for(let j=0;j<n;j++){
      const z=gate+a*(gateW*.5+.59+.5*j);
      const x=(court?3.105:3.17)+rand()*.056;
      const roadS=s-Math.cos(angle)*z+Math.sin(angle)*side*x;
      if(ctx.id==='main'&&Math.abs(roadS-(side>0?7.5:20.5))<.56)continue;
      // A corner facade is square to the cross street. Its sidewalk still
      // curves, so place each planter against the actual curb profile.
      const bias=corner ? ctx.center(roadS)-group.position.x : 0;
      lot.pots.push([side*x+bias,z]);
    }
  }
  b(m.cement[1],front+3,-.061,zMid,2*(front-.53),.265,span+.21);
  for(let i=0;i<levels;i++){
    const h=storey+(i===levels-1?.15:0);
    b(storeyWall(i),front+4.87,i*storey+.5*h,zMid,8.48,h,span);
  }

  function entry(d){
    const pillarW=.33,gd=gateW*.5, top=timber?2.29:2.45;
    const bright=hero || no%4!==2;
    const hinge=gate>mid?-1:1;
    const papers=no===7 || court && no%5===0;
    const postZ=gate+hinge*(gd+pillarW*.5);
    const arch=timber?m.wood[1]:steeldoor;
    for(const a of signs){
      const p=gate+a*(gd+pillarW*.5);
      b(post,d+.175,top*.5,p,.4,top,pillarW);
      b(m.cement[2],d+.164,.22,p,.43,.35,pillarW+.04);
      b(trim,d+.148,top-.12,p,.46,.092,pillarW+.07);
      b(arch,d+.092,1.18,gate+a*(gd-.034),.13,2.1,.067);
      if(papers)sign(24+(a*side>0?0:1)+(no%2)*2,d-.028,1.19,p-a*.053,.111,.78);
    }
    b(arch,d+.093,2.204,gate,.13,.104,gateW);
    b(post,d+.23,top-.091,gate,.47,.182,gateW+.016);
    b(m.cement[0],d+.12,.107,gate,.62,.063,gateW+.06);
    // Twin glazed leaves, decorative ironwork, vertical pulls and kick plates.
    const leaf=gd-.082;
    const inset=court?.155:.28;
    for(const a of signs){
      const p=gate+a*(gd*.5-.029);
      b(arch,d+inset,.54,p,.081,.84,leaf);
      b(m.iron,d+inset-.044,.555,p,.025,.636,leaf-.14);
      b(arch,d+inset-.079,.555,p,.05,.565,leaf-.212);
      b(arch,d+inset,1.54,p-a*(leaf*.5-.014),.07,1.215,.046);
      b(arch,d+inset,1.54,p+a*(leaf*.5-.014),.07,1.215,.046);
      b(arch,d+inset,2.114,p,.087,.073,leaf);
      if(court){
        if(timber){
          b(arch,d+inset+.06,1.48,p,.08,1.1,leaf);
          for(let k=1;k<6;k++)b(m.wood[0],d+inset-.01,1.52,p+leaf*((k-.5)/5-.5),.055,1.101,leaf/5-.011);
          for(const h of [1.01,1.931]){
            b(m.iron,d+inset-.049,h,p+a*.239,.023,.055,.31);
            cyl(m.iron,d+inset-.084,h,p+a*.381,.031,.127);
            for(const k of [.16,.29])b(m.brass,d+inset-.062,h,p+a*k,.016,.025,.026);
          }
        }else{
          for(let k=0;k<8;k++)b(steeldoor,d+inset+.019,1.037+k*.118,p,.065,.086,leaf);
          casting(d+inset-.044,1.527,p,leaf-.038,1.112,5,false);
        }
      }else{
        const pane=rectangle.clone(),uv=pane.getAttribute('uv');
        for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)*.5+(a*side>0?.5:0));
        panel(m.rooms[bright?(no%2?4:1):8],d+inset+.033,1.53,p,leaf,1.21,pane);
        casting(d+inset-.024,1.521,p,leaf-.032,1.1,5,true);
      }
      const pull=gate+a*.094;
      rod(m.brass,d+inset-.17,.904,pull,d+inset-.17,1.216,pull,.016);
      for(const h of [.916,1.204])rod(m.brass,d+inset-.166,h,pull,d+inset-.044,h,pull,.019);
      if(timber)sign(28,d+inset-.039,1.48,p,.21,.21).rotateZ(Math.PI/4);
    }
    const cap=top+.048;
    if(court){
      b(trim,d+.104,cap,gate,.83,.122,gateW+.95);
      if(timber){
        for(const a of signs){
          b(m.roof,d+.08+a*.334,cap+.175,gate,.757,.1,gateW+1.17).rotation.z=-side*a*.294;
          for(let k=-9;k<=9;k++)rod(m.ridge,d+.08,cap+.32,gate+k*.153,d+.08+a*.71,cap+.103,gate+k*.153,.045);
          b(m.wood[1],d+.08+a*.627,cap+.031,gate,.069,.079,gateW+1.129);
          for(let j=-7;j<=7;j++){
            b(m.wood[0],d+.075+a*.455,cap+.048,gate+.188*j,.369,.061,.068).rotation.z=-side*a*.27;
          }
          const edge=gate+a*1.459;
          b(m.roof,d+.08,cap+.332,edge,.261,.238,.092);
          rod(m.ridge,d+.08,cap+.475,edge-.069,d+.08,cap+.475,edge+.069,.073);
          rod(m.ridge,d+.08,cap+.342,edge,d+.08,cap+.342,edge+a*.074,.097);
          rod(m.ridge,d+.08,cap+.342,edge+a*.073,d+.08,cap+.342,edge+a*.083,.064);
        }
        rod(m.ridge,d+.08,cap+.356,gate-1.48,d+.08,cap+.356,gate+1.48,.084);
        for(let j=-9;j<=9;j++){
          const p=gate+j*.153;
          rod(m.ridge,d-.608,cap+.093,p,d-.677,cap+.093,p,.061);
          rod(m.roof,d-.676,cap+.093,p,d-.681,cap+.093,p,.043);
        }
      }
    }else{
      b(post,d+.37,(storey+top)*.5,gate,.71,storey-top,gateW+.665);
      canopy(d+.061,top+.394,gate,gateW+.97,.945,no%3===0?m.blue:m.oxidized,true);
    }
    // Address, door buzzer and a spring-loaded letter box on the adjoining pier.
    b(m.black,d-.031,1.762,postZ,.027,.172,.307);
    sign(m.enamel.numbers[ctx.id][number],d-.046,1.762,postZ,.296,.163);
    const callZ=gate-hinge*(gd+pillarW*.5+(papers?.084:0));
    b(m.iron,d-.054,1.318,callZ,.063,.25,.113);
    b(m.chrome,d-.091,1.32,callZ,.015,.236,.1);
    for(let k=0;k<5;k++)b(m.graphite,d-.101,1.353+.012*k,callZ,.008,.005,.071);
    b(m.black,d-.104,1.259,callZ,.019,.041,.047);
    b(m.brass,d-.114,1.26,callZ,.009,.026,.031);
    if(court){
      const boxZ=gate+hinge*(gd+.526),mail=d+.014;
      b(m.iron,mail+.061,1.139,boxZ,.149,.24,.248);
      b(no%3===0?m.iron:no%4===2?m.blue:m.red,mail-.1,1.136,boxZ,.203,.344,.281);
      b(m.graphite,mail-.161,1.334,boxZ,.184,.051,.316).rotation.z=side*.13;
      b(m.black,mail-.209,1.239,boxZ,.017,.029,.224);
      b(m.pvc,mail-.206,1.111,boxZ,.015,.051,.102);
      b(m.brass,mail-.212,1.026,boxZ,.03,.022,.022);
    }else{
      for(let i=0;i<levels;i++){
        const h=1.401-i*.158;
        b(m.iron,d-.048,h,postZ,.054,.147,.269);
        b(m.aluminium,d-.079,h,postZ,.019,.134,.261);
        b(m.black,d-.093,h+.036,postZ,.013,.032,.208);
        b(m.pvc,d-.093,h-.023,postZ-hinge*.054,.013,.034,.066);
        b(m.brass,d-.093,h-.023,postZ+hinge*.093,.019,.021,.022);
      }
    }
    const bulbZ=timber?postZ:gate, bulbD=d-(timber?.196:.152), bulbY=timber?2.107:2.394;
    const fluorescent=!timber && no%3===2;
    if(fluorescent){
      b(m.chrome,d-.035,bulbY+.11,gate,.285,.092,.844);
      rod(bright?m.tube:m.pvc,bulbD+.027,bulbY+.045,gate-.394,bulbD+.027,bulbY+.045,gate+.394,.036);
      for(const a of signs)b(m.iron,bulbD+.027,bulbY+.074,gate+.39*a,.099,.137,.047);
      b(m.graphite,bulbD-.076,bulbY+.144,gate,.184,.029,.913).rotation.z=side*.11;
    }else{
      b(m.iron,d-.058,bulbY+.041,bulbZ,.228,.168,.105);
      b(bright?m.white:m.pvc,bulbD,bulbY,bulbZ,.147,.222,.181);
      for(const a of signs){
        b(m.graphite,bulbD,bulbY+.126*a,bulbZ,.226,.042,.243);
        b(m.iron,bulbD-.078,bulbY,bulbZ+a*.084,.013,.223,.013);
      }
    }
    if(bright)light(bulbD-(fluorescent?.009:.074),bulbY+(fluorescent?.045:0),bulbZ,
                     fluorescent?0xffcf94:0xffb068,4.77,hero?3.05:2.61,'door');
  }

  function fence(){
    const d=3.424+rand()*.066,baseH=timber?1.58:.93+rand()*.62;
    const open=no%3===0 || no===12;
    for(const a of signs){
      const from=gate+a*(gateW*.5+.321), to=(a>0?z1:z0)+a*.032;
      const length=Math.abs(to-from), z=(from+to)*.5;
      const segment=length/Math.max(1,Math.ceil(length/2.76));
      b(surround,d+.134,baseH*.5,z,.264,baseH,length);
      b(m.cement[2],d+.12,.179,z,.305,.272,length+.016);
      b(trim,d+.116,baseH+.043,z,.346,.107,length+.024);
      b(m.cement[2],d+.121,baseH-.029,z,.312,.047,length+.012);
      for(let j=0;j<length/segment-.05;j++){
        const p=from+a*((j+1)*segment-.069);
        b(post,d+.122,(baseH+.214)*.5,p,.348,baseH+.214,.187);
        b(trim,d+.122,baseH+.229,p,.407,.074,.25);
        if(open || timber)casting(d+.096,baseH+.327,from+a*((j+.5)*segment-.009),segment-.089,.467,Math.round(segment/.162),open);
      }
      if(length>2.1 && tree!==undefined && Math.sign(tree-gate)===a){
        const vineWidth=Math.min(length-1.1,timber?3.26:1.87);
        vines(d-.057,baseH+(open || timber?.56:.103),z+.34*a,vineWidth,timber?1.27:.89);
      }
      if(no===7 && a>0)vines(d-.059,baseH+.555,z+.11,Math.min(1.45,length-.1),1.24);
      b(surround,(front+d+.1)*.5,baseH*.5,to-a*.105,front-d+.154,baseH,.164);
      if(a===corner){
        const span=front-d, height=baseH+.046;
        const p=to-a*.105,center=(front+d)*.5;
        b(trim,center,height,p,span+.073,.107,.276);
        b(m.cement[2],center,.174,p,span+.079,.266,.218);
        for(const k of [.44,.898]){
          const u=d+k*span;
          b(post,u,.5*(height+.121),p,.181,height+.121,.254);
          b(trim,u,height+.132,p,.232,.056,.303);
        }
        const edge=new THREE.Group();
        edge.position.set(side*center,0,p);
        edge.rotation.y=a*Math.PI*.5;
        group.add(edge);
        vines(-.144,height+.088,-.17,.91,.88,edge,1);
      }
    }
    entry(d);
  }
  function shutter(d,z,w){
    const material=pick(m.shutters);
    b(m.iron,d+.237,1.48,z,.081,2.86,w);
    b(outer,d+.313,(2.54+storey)*.5,z,.628,storey-2.54,w);
    for(const a of signs){
      b(m.chrome,d+.051,1.37,z+a*(w*.5-.038),.104,2.59,.075);
      b(m.black,d+.038,1.37,z+a*(w*.5-.093),.101,2.59,.024);
    }
    for(let k=0;k<30;k++){
      b(material,d+.131,.159+k*.08,z,.063,.079,w-.15).rotation.z=side*.085;
      b(material,d+.093,.131+k*.08,z,.023,.023,w-.195);
      if(k>=20 && k%2===0)for(let j=0;j<7;j++){
        b(m.dark,d+.097,.162+k*.08,z+w*((j-3)*.115+(k%4===0?.028:-.028)),.011,.032,.098);
      }
    }
    b(m.iron,d+.06,.119,z,.135,.067,w-.09);
    for(const a of signs)b(m.chrome,d+.047,.43,z+a*w*.24,.103,.043,.194);
    canopy(d,2.764,z,w+.065,.709,no%2?m.blue:m.roof);
  }
  if(court){
    fence();
    const doorZ=gate, windowZ=doorZ>zMid?(minZ+doorZ-.75)*.5:(maxZ+doorZ+.75)*.5;
    const roomWidth=Math.min(3.81,Math.abs(doorZ-windowZ)*2-2.115);
    const apertures=[[doorZ,1.54,'entry'],[windowZ,roomWidth,timber?'wood':'cage']].sort((a,b)=>a[0]-b[0]);
    let startZ=minZ;
    for(const [z,w,t] of apertures){
      const edge=z-w*.5;
      b(outer,front+.315,.5*storey,(edge+startZ)*.5,.63,storey,edge-startZ);
      room(front,0,z,w,0,t,hero || t==='entry');
      startZ=z+w*.5;
    }
    b(outer,front+.315,.5*storey,(maxZ+startZ)*.5,.63,storey,maxZ-startZ);
    if(timber)for(let k=0;k<5;k++){
      const z=minZ+.055+k*(span-.11)/4;
      if(Math.abs(z-doorZ)>.885)b(m.wood[1],front-.377,1.664,z,.135,3.244,.145);
    }
  }else{
    const d=front-.292;
    entry(d);
    for(const a of signs){
      const from=gate+a*(gateW*.5+.327),to=a>0?maxZ:minZ;
      const length=Math.abs(to-from),z=(from+to)*.5;
      if(length<1.34) {
        b(outer,front+.266,storey*.5,z,.737,storey,length);
        if(length>.417)utilityBox(front-.105,from+.16*a);
        continue;
      }
      const w=length-.34;
      for(const k of signs)b(outer,front+.27,storey*.5,z+k*(length*.5-.083),.76,storey,.171);
      if(no%3===2 && w>2)shutter(front,z,w);
      else{
        room(front,0,z,w,0,'cage',hero);
        b(outer,front-.04,.287,z,.09,.408,w+.07);
      }
    }
  }

  const divide=zMid+(no%2===0?-.39:.46);
  for(let level=1;level<levels;level++){
    outer=storeyWall(level);
    const base=level*storey;
    b(trim,front-.033,base-.063,zMid,.184,.167,span+.073);
    const offset=hero?.524:.404, between=hero?1.454:1.331;
    for(const a of signs){
      const edge=a>0?maxZ:minZ, z=divide+a*between*.5;
      const width=Math.abs(edge-z)-offset;
      b(outer,front+.315,base+.5*storey,edge-a*offset*.5,.63,storey,offset+.005);
      const balcony=(level+no)%3!==0 && a===(no%2===0?1:-1);
      room(front,base,(edge-a*offset+z)*.5,width,level,balcony?'balcony':(no+level)%4===1?'glass':'cage',
           hero && a===-1 || level===1 && no%5===0 && a===1);
    }
    b(outer,front+.315,base+storey*.5,divide,.63,storey,between+.005);
    if(level===1 || rand()<.64)lot.ac.push([side*front,base+1.3+rand()*.36,divide-.075]);
    // Vent in a side elevation, visible over the next garden.
    if(level>1 || !court)for(const a of signs){
      if(a===corner)continue;
      const z=(a>0?maxZ:minZ)+a*.026;
      const d=front+1.89;
      b(m.graphite,d,base+1.78,z,1.2,1.18,.1);
      b(m.rooms[(no+level)%5===1?1:9],d,base+1.78,z+a*.055,1.08,1.055,.023);
      b(sash,d,base+1.78,z+a*.083,.044,1.072,.048);
      b(trim,d,base+1.156,z+a*.037,1.3,.091,.223);
      b(m.roof,d,base+2.423,z+a*.162,1.364,.07,.412).rotation.x=a*.11;
    }
  }
  // Independent utility risers with metal retaining bands and an outlet elbow.
  for(const a of signs){
    const z=(a>0?maxZ:minZ)-a*.151;
    const d=front-.174,r=a>0?.057:.042,mat=a>0?m.pvc:m.aluminium;
    cyl(mat,d,(roof+.23)*.5,z,r,roof-.353);
    for(let j=0;j<levels*2;j++){
      const y=.65+j*storey*.5;
      cyl(m.iron,d,y,z,r+.009,.05);
      b(m.iron,d+.088,y,z,.19,.038,.049);
      cyl(mat,d,y+.058,z,r+.005,.078);
    }
    rod(mat,d,.314,z,d-.187,.141,z,r);
    rod(mat,d,roof-.08,z,d+.217,roof+.139,z,r);
  }
  if(levels>1){
    const z=minZ+.32,y=storey+2.487,d=front-.263;
    b(grille,d+.142,y,z,.328,.044,.049);
    cyl(m.iron,d,y+.084,z,.022,.178);
    for(let j=0;j<3;j++)cyl(m.pvc,d,y+.054+j*.04,z,.052,.035);
    lot.wire=[side*d,y+.116,z];
    if(!court){
      const j=front-.142,h=storey+.295;
      // Separated telephone drops, conduit and a small distribution box.
      for(let i=0;i<2;i++){
        const out=j-i*.052;
        const u=z+.082+i*.032;
        rod(grille,d,y+.115,z,out,y-.063,u,.012);
        rod(grille,out,y-.063,u,out,h+.061*i,u,.013);
        let py=h+i*.061,p=u;
        for(let k=1;k<=6;k++){
          const q=u+((maxZ-.218)-u)*k/6;
          const yy=h+.061*i-.111*Math.abs(Math.sin(k*Math.PI/3));
          rod(grille,out,py,p,out,yy,q,.015);
          p=q;py=yy;
        }
        b(m.iron,out+.103,py,p,.227,.044,.044);
      }
      for(const u of [z+.091,zMid,maxZ-.282])b(m.aluminium,j+.034,h+.021,u,.243,.157,.031);
      b(m.iron,j,h+.091,z+.035,.137,.34,.229);
      b(m.gate[2],j-.081,h+.091,z+.035,.059,.302,.215);
      for(let i=0;i<4;i++)b(m.graphite,j-.113,h+.011+i*.023,z+.033,.014,.009,.126);
    }
  }
  if(no===9 && !seed){
    // The flank of the first apartment is exposed above the low garden roof.
    const d=front+4.14,y=storey+1.828,z=maxZ+.024;
    b(m.iron,d,y,z,1.892,1.391,.082);
    b(m.rooms[3],d,y,z+.051,1.764,1.264,.027);
    for(const k of [-1,0,1])b(sash,d+k*.446,y,z+.078,.044,1.278,.057);
    b(sash,d,y+.317,z+.079,1.81,.041,.047);
    b(trim,d,y-.752,z+.111,2.011,.114,.327);
    b(m.blue,d,y+.891,z+.282,2.128,.069,.622).rotation.x=.189;
    for(let j=-6;j<=6;j++)b(m.graphite,d+.151*j,y,z+.251,.026,1.448,.032);
    for(const a of signs){
      b(m.iron,d,y+.679*a,z+.233,1.958,.037,.046);
      b(m.iron,d+a*.921,y+.691,z+.118,.033,.035,.282);
      b(m.iron,d+a*.921,y-.699,z+.118,.033,.035,.282);
      rod(m.iron,d+a*.891,y+.439,z+.073,d+a*.891,y+.802,z+.476,.018);
    }
    cyl(m.aluminium,d+1.353,roof*.5,z+.073,.051,roof);
    for(let j=0;j<5;j++)b(m.iron,d+1.353,.461+j*1.381,z+.061,.136,.047,.187);
    const pole=d+1.367;
    cyl(m.aluminium,pole,roof+1.293,z-.378,.023,2.426);
    for(let k=0;k<5;k++)rod(m.aluminium,pole+.548-.269*k,roof+2.423,z-.851+.057*k,
                                pole+.548-.269*k,roof+2.423,z+.087-.057*k,.012);
    rod(m.iron,pole-.68,roof+2.423,z-.378,pole+.695,roof+2.423,z-.378,.019);
  }
  if(timber){
    // Timber gable, ridge caps and rounded tile seams.
    const grain=m.wood[1], slope=.337, eave=front-.96, depth=10.96;
    b(grain,front+3.96,roof+.05,zMid,9.86,.22,span+.53);
    b(m.wood[0],front+4.7,roof+.44,zMid,6.88,.86,span-.033);
    b(grain,front+4.7,roof+1.09,zMid,3.455,.665,span-.039);
    for(const a of signs){
      const d=eave+(2+a)*depth*.25;
      b(m.roof,d,roof+.897,zMid,depth*.25*2/Math.cos(slope),.119,span+.78).rotation.z=-a*side*slope;
      const n=Math.floor((span+.61)/.237);
      for(let j=0;j<=n;j++){
        const z=zMid+(j/n-.5)*(span+.61);
        rod(m.ridge,eave+depth*.5,roof+1.931,z,eave+(1+a)*depth*.5,roof+.02,z,.059);
      }
      for(let j=0;j<13;j++){
        const t=(j+.35)/13;
        b(m.ridge,eave+depth*(.5+.5*t*a),roof+1.911-1.916*t,zMid,.091,.042,span+.728);
      }
    }
    rod(m.ridge,eave+depth*.5,roof+1.993,minZ-.48,eave+depth*.5,roof+1.993,maxZ+.48,.132);
    b(grain,eave+.02,roof-.047,zMid,.192,.196,span+.79);
    for(const a of signs){
      const p=eave+depth*.5;
      const z=zMid+a*(span*.5+.311);
      // Close the triangular gable behind the projecting fascia, including
      // the narrow spaces visible from the crossing street below.
      const face=new THREE.BufferGeometry(),gableZ=zMid+a*(span*.5+.059);
      face.setAttribute('position',new THREE.Float32BufferAttribute([
        side*p-depth*.5,roof-.013,gableZ,
        side*p+depth*.5,roof-.013,gableZ,
        side*p,roof+1.87,gableZ
      ],3));
      face.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,1],2));
      face.setIndex(a>0?[0,1,2]:[0,2,1]);face.computeVertexNormals();
      group.add(new THREE.Mesh(face,m.wood[0]));
      const orient=gableZ+a*.044;
      b(grain,p,roof+.11,orient,9.88,.139,.121);
      for(const k of [-2,-1,0,1,2]){
        const height=1.69-Math.abs(k)*.435;
        b(grain,p+k*1.25,roof+height*.5,orient,.137,height,.162);
      }
      b(m.iron,p,roof+.762,orient+.092*a,1.317,.67,.073);
      for(let k=0;k<8;k++)b(grain,p,roof+.514+k*.073,orient+.144*a,1.217,.047,.061).rotation.x=a*.254;
      for(const k of signs){
        b(grain,p+k*depth*.25,roof+.816,z,depth*.535,.19,.153).rotation.z=-k*side*slope;
        b(m.ridge,p+k*depth*.25,roof+.956,z,depth*.535,.095,.147).rotation.z=-k*side*slope;
      }
      b(m.roof,p,roof+1.886,z,.436,.409,.232);
      rod(m.ridge,p,roof+2.064,z,p,roof+2.064,z+a*.217,.162);
      rod(m.ridge,p,roof+2.064,z+a*.215,p,roof+2.064,z+a*.268,.091);
    }
    rod(m.iron,eave-.065,roof-.153,minZ-.342,eave-.065,roof-.153,maxZ+.332,.052);
    for(let j=0;j<10;j++)b(m.iron,eave+.015,roof-.163,minZ+(span-.23)*j/9,.237,.056,.041);
  }else{
    b(trim,front+4.308,roof+.045,zMid,9.585,.188,span+.628);
    b(outer,front+.026,roof+.369,zMid,.215,.605,span);
    b(trim,front+.026,roof+.693,zMid,.304,.079,span+.061);
    for(const a of signs)b(outer,front+4.536,roof+.363,zMid+a*(span*.5-.102),9.067,.591,.204);
    if(no%3!==0){
      const z=zMid+(no%2===0?-1.15:1.08);
      const d=front+4.34;
      b(no%3===1?m.blue:m.oxidized,d,roof+1.123,z,4.256,2.035,3.409);
      b(m.roof,d-.32,roof+2.196,z,5.46,.093,4.014).rotation.z=side*.041;
      b(m.iron,d-3.013,roof+2.034,z,.104,.184,4.024);
      for(let j=-10;j<=10;j++)b(m.ridge,d-2.148,roof+1.09,z+.165*j,.041,1.949,.037);
      b(m.graphite,d-2.196,roof+1.268,z,.079,.853,1.792);
      b(m.rooms[no%4===0?1:7],d-2.245,roof+1.268,z,.036,.743,1.684);
      b(m.iron,d-2.276,roof+1.268,z,.049,.755,.051);
      for(const a of signs)b(m.aluminium,d-2.852,roof+1.103,z+1.872*a,.053,1.958,.055);
    }
    const x=front+1.341, z=zMid+(no%2===0?1:-1)*(span*.5-1.08), r=.629;
    for(const a of signs){
      for(const k of signs)b(m.iron,x+a*.373,roof+.473,z+k*.373,.066,.704,.066);
      rod(m.iron,x-.359,roof+.177,z+a*.369,x+.365,roof+.721,z+a*.369,.024);
    }
    cyl(m.chrome,x,roof+1.432,z,r,1.466,drum);
    for(const h of [.732,.975,1.272,1.575,1.887,2.134]){
      const o=put(ring,m.aluminium,x,roof+h,z,r,r,r); o.rotation.x=Math.PI*.5;
    }
    cyl(m.chrome,x,roof+2.174,z,.538,.113,drum);
    cyl(m.iron,x,roof+2.256,z,.22,.105);
    cyl(m.pvc,x+.727,roof+1.131,z,.031,2.085);
    rod(m.pvc,x+.727,roof+2.16,z,x+.535,roof+2.055,z,.032);
    if(no%2===0){
      const d=front+2.969, p=zMid-(span*.5-.411);
      cyl(m.iron,d,roof+1.998,p,.027,3.854);
      rod(m.aluminium,d-.822,roof+3.818,p,d+.96,roof+3.818,p,.017);
      for(let j=0;j<6;j++)rod(m.aluminium,d-.705+j*.272,roof+3.823,p-.443+j*.045,d-.705+j*.272,roof+3.823,p+.443-j*.045,.012);
    }
  }
  if(corner) {
    // This end wall belongs to the same building as the main facade; the
    // rotated bay assembly looks down the intersecting street.
    const g=new THREE.Group();
    g.position.set(side*(front+4.61),0,corner>0?maxZ:minZ);
    g.rotation.y=corner*Math.PI*.5;
    group.add(g);
    cornerBays(ctx,g,m,storey,levels,storeyWall,timber,no+seed,vines);
  }
  return group.position.x+side*(front+9.11);
}

function cornerBays(ctx,g,m,step,levels,wall,timber,seed,vines){
  const {b,cyl,rod,panel}=toolkit(g,1);
  const random=ctx.rng(548+seed*117);
  const sash=timber?m.wood[1]:seed%3?m.aluminium:m.iron;
  const roof=timber?m.roof:seed%2?m.blue:m.oxidized;
  const sign=seed%2?1:-1;
  const cut=timber?.85:.37;
  b(m.cement[1],-.047,.184,0,.134,.276,8.93);
  for(let floor=0;floor<levels;floor++){
    const base=floor*step;
    const l=floor===0;
    const fixtures=l?2:3;
    b(wall(floor),-.048,base+step-.131,0,.159,.254,8.97);
    b(m.cement[1],-.127,base+step-.045,0,.211,.082,8.99);
    for(let j=0;j<fixtures;j++){
      const t=j/(fixtures-1)-.5;
      const z=sign*t*(l?4.24:5.71);
      const isGarage=l && j===0 && !timber && seed%3!==0;
      const isDoor=l && !isGarage && j===0;
      const width=isGarage?3.36:isDoor?2.191:l?2.757:1.711+.26*random();
      const lo=base+(j===0&&l?.159:.73+random()*.19);
      const hi=base+2.465,height=hi-lo,y=(hi+lo)*.5;
      b(m.graphite,-.044,y,z,.117,height+.091,width+.099);
      for(const a of signs){
        b(sash,-.115,y,z+a*width*.5,.149,height+.124,.079);
        b(sash,-.107,y+a*height*.5,z,.131,.063,width+.108);
      }
      b(m.cement[0],-.143,lo-.058,z,.335,.118,width+.224);
      if(isGarage){
        const finish=m.shutters[(seed>>>1)%3];
        for(let k=0;k<24;k++){
          const sy=lo+(k+.5)*height/24;
          b(finish,-.11,sy,z,.039,height/24-.003,width-.078).rotation.z=.133;
          if(k>15 && k%2)for(let i=-3;i<=3;i++)b(m.black,-.137,sy,z+.412*i-(k%4===1?.127:0),.022,.028,.102);
        }
        for(const a of signs)b(m.aluminium,-.157,lo+.22,z+a*.88,.081,.053,.218);
      }else{
        const bright=(l&&j===1)||random()<.42;
        const id=bright?Math.floor(7*random()):7+Math.floor(3*random());
        panel(m.rooms[id],-.105,y,z,width-.032,height-.044);
        if(bright)ctx.light(g,-.31,y+.17,z,id===5?0xffedc8:0xffb275,1.21,4.31,'window');
        const n=isDoor||width>2.6?4:3;
        for(let k=1;k<n;k++)b(sash,-.148,y,z+width*(k/n-.5),.104,height,.048);
        b(sash,-.156,hi-.381,z,.107,.037,width);
        if(isDoor){
          b(sash,-.158,lo+.316,z,.123,.625,width-.05);
          b(sash,-.166,lo+.722,z,.109,.063,width-.042);
          b(sash,-.182,y,z,.084,height,.041);
          for(const a of signs){
            const p=z+a*.112;
            cyl(m.brass,-.223,lo+1.061,p,.018,.366);
            for(const k of signs)rod(m.brass,-.094,lo+1.061+k*.16,p,-.23,lo+1.061+k*.16,p,.016);
          }
          b(m.cement[1],-.252,.111,z,.52,.079,width+.137);
        }else{
          const bars=Math.round(width/.159);
          for(let k=0;k<=bars;k++)b(m.iron,-.268,y,z+width*(k/bars-.5),.019,height+.038,.019);
          for(const a of signs){
            b(m.iron,-.268,y+a*height*.5,z,.041,.044,width+.078);
            b(m.iron,-.268,y+a*.184,z,.024,.023,width+.052);
            for(const p of signs)b(m.iron,-.182,y+a*height*.5,z+p*width*.5,.2,.046,.042);
          }
          if(floor===1 && j===seed%3){
            const p=z+sign*.167;
            b(m.oxidized,-.254,lo+.001,p,.267,.211,.812);
            b(m.gate[1],-.263,lo+.095,p,.302,.034,.852);
            for(const a of signs)b(m.iron,-.198,lo-.117,p+a*.32,.407,.04,.036);
            vines(-.408,lo+.089,p,.79,.488,g,1);
          }
        }
      }
      b(roof,-.171,hi+.158,z,.496,.052,width+.358).rotation.z=.137;
      b(m.iron,-.403,hi+.111,z,.047,.084,width+.381);
      if(l)for(const a of signs)rod(m.iron,-.013,hi-.261,z+a*(width*.5+.12),-.389,hi+.104,z+a*(width*.5+.12),.018);
    }
    if(l){
      b(m.cement[2],-.089,1.692,0,.179,2.865,.419);
      b(m.iron,-.211,1.532,0,.122,.467,.312);
      b(m.aluminium,-.291,1.532,0,.055,.413,.281);
      b(m.graphite,-.325,1.606,0,.021,.13,.217);
      panel(m.enamel.mat,-.339,1.606,0,.196,.096,m.enamel.panels[29]);
      for(let i=-1;i<=1;i++)b(m.iron,-.324,1.463+i*.024,0,.012,.009,.184);
      for(const a of signs)cyl(m.pvc,-.232,2.311,a*.069,.019,1.163);
      b(m.iron,-.163,2.823,0,.343,.127,.388);
      b(m.tube,-.251,2.729,0,.088,.076,.316);
      ctx.light(g,-.291,2.727,0,0xffcd91,1.58,3.92,'door');
    }
  }
  const h=levels*step+.121;
  for(const a of signs){
    const z=a*(4.45-cut*.54);
    cyl(m.aluminium,-.133,h*.5,z,.048,h);
    for(let i=0;i<levels*2;i++){
      const y=.416+i*step*.5;
      b(m.iron,-.066,y,z,.166,.052,.086);
      cyl(m.iron,-.133,y,z,.059,.054);
    }
    rod(m.pvc,-.129,.261,z,-.291,.116,z,.051);
  }
  const z=-sign*3.782;
  b(roof,-.076,1.023,z,.174,.872,.395);
  for(let k=0;k<8;k++)b(m.iron,-.168,.738+k*.076,z,.018,.029,.323);
  for(let j=0;j<2;j++){
    const y=step-.433+j*.069;
    for(let k=0;k<5;k++){
      const height=t=>y-.085*Math.sin(t*.63);
      rod(m.black,-.189,height(k),-4.213+1.682*k,-.189,height(k+1),-4.213+1.682*(k+1),.011);
    }
  }
}

// Make the two perimeter rows and the four rows around the inner blocks.
// The corner houses expose their full side elevation, and determine the
// exact space left for the transverse houses between them.
function longRows(ctx,m,rowset){
  const ends=[];
  for(const i of [0,1]){
    const side=signs[i],inside=(ctx.id==='main'&&side===1)||(ctx.id==='east'&&side===-1);
    let start=inside?-22:-29;
    if(!inside&&ctx.id==='main'){
      parcel(ctx,m,-1,-29,[-22,2,'plaster',4.08,-1.22],18,0);
      start=-22;
    }
    rowset[i].forEach((plot,j)=>{
      const end=plot[0];
      const corner=inside?(start===-22||start===40?1:end===33||end===77?-1:0):0;
      const number=j*2+i+1;
      const design=ctx.id==='main'?number:[18,12,4,20,5,15,13,16,10,11,19,14,22,3,23,21,24,17,3,6,12,1,5,10,14,9,21,22][number-1];
      if(plot.length>1){
        const edge=parcel(ctx,m,side,start,plot,design,number,corner);
        if(corner)ends.push(edge);
      }
      start=end;
    });
    if(!inside&&ctx.id==='main')parcel(ctx,m,-1,77,[84,2,'tile',4.19,1.45],12,25);
  }
  return ends;
}

function smallRows(ctx,m,left,right){
  function pair(side,from,to,designs,offset=0){
    const mid=(from+to)*.5;
    const no=side<0?1:2;
    parcel(ctx,m,side,from,[mid,...designs[0].slice(1)],designs[0][0],no+offset);
    parcel(ctx,m,side,mid,[to,...designs[1].slice(1)],designs[1][0],no+offset+2);
  }
  if(ctx.id==='south'){
    pair(-1,left[0],right[0],[[15,3,'tile',4.02,-1.21],[20,2,'brick',5.93,1.17,-1.19]]);
    pair(1,-2.5,14,[[11,2,'plaster',4.04,1.21],[14,3,'tile',5.91,-1.72,1.81]]);
    pair(1,30,46.5,[[21,2,'plaster',6.16,-1.71,1.72],[13,3,'brick',4.11,1.74]],6);
  }else if(ctx.id==='mid'){
    pair(1,left[1],right[1],[[22,2,'brick',4.24,1.41],[11,3,'plaster',4.26,-1.48]]);
    pair(-1,left[2],right[2],[[3,2,'tile',6.21,1.46,-1.73],[18,2,'tile',4.02,-1.49]]);
  }else{
    pair(1,left[3],right[3],[[10,3,'plaster',6.08,1.26,-1.67],[23,3,'brick',4.21,-1.22]]);
    parcel(ctx,m,-1,-2.5,[4.83,3,'tile',4.27,-1.23],18,1);
    parcel(ctx,m,-1,4.83,[12,2,'tile',6.11,-1.34,1.74],16,3);
    parcel(ctx,m,-1,32,[39.23,2,'plaster',5.97,1.28,-1.62],20,7);
    parcel(ctx,m,-1,39.23,[46.5,2,'brick',4.15,1.35],5,9);
  }
}

function infill(ctx,m){
  const {b}=toolkit(ctx.scene,1);
  // The four exterior elbows join two existing facades at a clipped corner.
  // A narrow service door and downpipe occupy the diagonal face.
  for(const sx of signs)for(const sz of signs){
    const x=sx<0?1:43,z=sz<0?-80.5:25.5;
    const g=new THREE.Group();
    g.position.set(x,0,z);g.rotation.y=Math.atan2(-sz,sx);
    ctx.scene.add(g);
    const {b:trim,cyl}=toolkit(g,1);
    const outer=sz<0?m.cement[1]:m.tile[2], height=6.25+(sx<0?.08:0);
    const face=5.419;
    b(outer,x+sx*5.34,height*.5,z+sz*4.647,2.092,height,2.362);
    b(outer,x+sx*3.88,height*.5,z+sz*5.34,.828,height,2.092);
    trim(outer,face+.863,height*.5,0,1.726,height,1.299);
    for(const y of [.205,3.094,height-.116]){
      trim(m.cement[0],face+.011,y,0,.11,.159,1.32);
    }
    trim(m.iron,face-.022,1.271,0,.115,1.814,.738);
    trim(sx===sz?m.gate[2]:m.gate[0],face-.082,1.268,0,.054,1.741,.653);
    for(let k=0;k<6;k++)trim(m.graphite,face-.116,1.652+k*.051,0,.026,.018,.493);
    trim(m.chrome,face-.12,1.068,-.199,.043,.11,.064);
    trim(m.iron,face-.104,2.236,0,.276,.037,.883).rotation.z=.105;
    cyl(m.pvc,face-.094,.51*height,.488,.057,height*.961);
    for(const y of [.456,2.46,3.982,5.926])trim(m.iron,face-.056,y,.488,.207,.045,.14);
    trim(m.iron,face-.022,4.419,0,.115,1.187,.599);
    trim(m.rooms[sx===1?8:9],face-.08,4.419,0,.022,1.062,.537);
    trim(m.aluminium,face-.106,4.586,0,.029,.046,.564);
  }
  // Deep party walls keep the thin spaces between neighbouring buildings
  // shaded, even at the end of a long sightline along the lane.
  for(const x of [-11.5,55.7])b(m.cement[2],x,2.589,-27.5,1.6,5.812,140);
  // Leave the shop and shrine courtyards unobstructed all the way to
  // their actual rear walls, including the portions beyond the playable floor.
  for(const [s,x0,x1] of [[-38.85,14,30],[94,12,32]]){
    b(m.cement[2],(x0-12)*.5,2.036,-s,x0+12,4.727,1.6);
    b(m.cement[2],(x1+56)*.5,2.036,-s,56-x1,4.727,1.6);
  }
  for(const [s,length] of [[5.5,46],[58.5,30.1]]){
    b(m.cement[2],22.86,1.56,-s,23.2,3.908,length);
    b(m.cement[1],23,3.61,-s,20,.442,length-2);
  }
}

export function buildHouses(ctx){
  const m=palette(ctx);
  const {main,east}=ctx.streets;
  for(const id of Object.keys(streets))gutters(ctx.streets[id],m);
  const left=longRows(main,m,plots),right=longRows(east,m,eastern);
  for(const id of sideStreets)smallRows(ctx.streets[id],m,left,right);
  infill(ctx,m);
}
