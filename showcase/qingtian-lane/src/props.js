// Street furniture. Metric coordinates in each lot; utility spans are in world space.
import * as THREE from 'three';
import { buildVehicles } from './propsVehicles.js';
import { buildGarden } from './propsGardens.js';
import { SOUTH, MID, NORTH } from './layout.js';

export function buildProps(ctx) {
  const pi = Math.PI, V = THREE.Vector3;
  const rand = ctx.rng(19371);
  const geos = new Map(), mats = new Map();
  function memo(g,k,f){ if(!g.has(k)) g.set(k, f()); return g.get(k); }
  function mat(color,roughness=.62,metalness=.09) {
    return memo(mats,[color,roughness,metalness].join('|'),()=>new THREE.MeshStandardMaterial({color,roughness,metalness}));
  }
  function glow(color,intensity){
    return new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(intensity)});
  }
  function paint(w,h,draw) {
    const c=document.createElement('canvas');
    c.width=w; c.height=h;
    draw(c.getContext('2d'),w,h);
    const t=new THREE.CanvasTexture(c);
    t.anisotropy=4;
    t.colorSpace=THREE.SRGBColorSpace;
    return t;
  }
  function group(p,x=0,y=0,z=0,rot=0) {
    const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=rot; p.add(g); return g;
  }
  function mesh(p,geo,m,x=0,y=0,z=0,w=1,h=1,d=1){
    const o=new THREE.Mesh(geo,m);
    o.position.set(x,y,z); o.scale.set(w,h,d); p.add(o); return o;
  }
  const cube=new THREE.BoxGeometry(), plane=new THREE.PlaneGeometry();
  const box=(p,m,x,y,z,w,h,d)=>mesh(p,cube,m,x,y,z,w,h,d);
  const quad=(p,m,x,y,z,w,h)=>mesh(p,plane,m,x,y,z,w,h,1);
  // Different numbers on each registration plate and utility tag can still
  // share one material. Inset the UVs to avoid filtering the adjacent label.
  function atlas(items,cols,w,h,draw){
    const rows=Math.ceil(items.length/cols),cells=[];
    const map=paint(cols*w,rows*h,c=>{
      items.forEach((value,i)=>{
        const u=i%cols,v=Math.floor(i/cols);
        c.save();c.translate(u*w,v*h);
        c.beginPath();c.rect(0,0,w,h);c.clip();
        draw(c,w,h,value);c.restore();
        const geo=plane.clone(),uv=geo.attributes.uv;
        for(let j=0;j<uv.count;j++){
          uv.setXY(j,(u+(1.5+uv.getX(j)*(w-3))/w)/cols,
            (rows-v-1+(1.5+uv.getY(j)*(h-3))/h)/rows);
        }
        cells.push(geo);
      });
    });
    return {map,cells,face:(p,m,i,x,y,z,w,h)=>mesh(p,cells[i],m,x,y,z,w,h,1)};
  }
  const ring=(p,m,x,y,z,r,t,n=16,tub=5)=>mesh(p,
    memo(geos,'r'+[t/r,n,tub],()=>new THREE.TorusGeometry(1,t/r,tub,n)),m,x,y,z,r,r,r);
  const egg=(p,m,x,y,z,w,h,d,n=10,k=6)=>mesh(p,
    memo(geos,'e'+[n,k],()=>new THREE.SphereGeometry(1,n,k)),m,x,y,z,w,h,d);
  const cyl=(p,m,x,y,z,r,h,top=1,n=12,open=false)=>mesh(p,
    memo(geos,'c'+[top,n,open],()=>new THREE.CylinderGeometry(top,1,1,n,1,open)),m,x,y,z,r,h,r);
  function rod(p,m,a,b,r,n=6,top=1){
    const A=new V(...a), B=new V(...b), D=B.clone().sub(A);
    const o=cyl(p,m,...A.lerp(B,.5).toArray(),r,D.length(),top,n,true);
    o.quaternion.setFromUnitVectors(new V(0,1,0),D.normalize());
    return o;
  }
  function tube(p,m,points,r,n=10,k=5){
    const curve = new THREE.CatmullRomCurve3(points.map(t=>new V(...t)));
    return mesh(p,new THREE.TubeGeometry(curve,n,r,k),m);
  }
  function lathe(p,m,x,y,z,profile,seg=16) {
    const geo=memo(geos,'l'+[...profile,seg],()=>new THREE.LatheGeometry(profile.map(t=>new THREE.Vector2(...t)),seg));
    return mesh(p,geo,m,x,y,z);
  }
  const shade = new THREE.MeshBasicMaterial({
    map: paint(128,128,c=>{
      const grad=c.createRadialGradient(64,64,0,64,64,64);
      grad.addColorStop(0,'rgba(0,0,0,.82)'); grad.addColorStop(.46,'rgba(0,0,0,.5)');
      grad.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=grad;c.fillRect(0,0,128,128);
    }),transparent:true,depthWrite:false
  });
  function contact(p,x,y,z,w,d){quad(p,shade,x,y+.003,z,w,d).rotation.x=-pi/2;}
  const lib={mat,glow,group,mesh,box,quad,ring,egg,cyl,rod,tube,lathe,paint,contact,atlas,clearGate};
  ctx.lib=lib;
  const poles=buildGrid(ctx,lib,rand);
  addCompressors(ctx,lib);
  buildGarden(ctx,lib,poles);
  buildVehicles(ctx,lib,poles);
}

// Door offsets are in the tilted lot frame, not in the road's coordinates.
function clearGate(street,side,target,space,reach){
  const free=s=>street.lots.every(lot=>{
    if(lot.side!==side)return true;
    const a=lot.group.rotation.y;
    const d=lot.s-lot.gate*Math.cos(a)+side*3.38*Math.sin(a);
    return Math.abs(s-d)>space+(lot.gateW||1.3)*.5;
  });
  if(free(target))return target;
  for(let i=1;i*.07<=reach;i++)for(const dir of [-1,1]){
    const candidate=target+dir*i*.07;
    if(free(candidate))return candidate;
  }
  return target;
}

function buildGrid(ctx,lib,rand) {
  const {mat,glow,group,mesh,box,ring,egg,cyl,rod,tube,lathe,paint,contact,atlas}=lib;
  const dark=mat(0x212327,.54,.25), wire=mat(0x171922,.73,.05), steel=mat(0x6c7271,.46,.52);
  const ferrite=mat(0x4c3730,.22,.21), ceramic=mat(0xa8baba,.28,.08), fastener=mat(0x77736b,.53,.42);
  const cap=ctx.surfaces.wall('metal',0x778985), poleMat=ctx.surfaces.wall('concrete',0xaea9a0);
  const hood=mat(0x365053,.3,.47), bulb=glow(0xffb062,12), lens=glow(0xffde97,20);
  const stripes=new THREE.MeshStandardMaterial({roughness:.78,map:paint(512,768,(c,w,h)=>{
    c.fillStyle='#151618';c.fillRect(0,0,w,h);
    for(let i=-2;i<11;i++) {
      c.fillStyle=i%3===0?'#dca83d':'#e2b03a';
      c.beginPath();c.moveTo(-1,i*108);c.lineTo(w+1,(i-3)*108);
      c.lineTo(w+1,(i-3)*108+56);c.lineTo(-1,i*108+56);c.fill();
    }
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#1a130c80');g.addColorStop(.11,'#1a130c11');g.addColorStop(.72,'#1a130c22');
    g.addColorStop(1,'#2e2419c0'); c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<11000;i++){
      c.fillStyle=rand()<.5?'#bfb6a540':'#281c1666'; c.fillRect(rand()*w,rand()*h,rand()*3,rand()**6*12+1);
    }
    for(let i=0;i<26;i++){
      c.fillStyle='#5c4a3c33'; c.fillRect(rand()*w,0,rand()*11,rand()**3*200);
    }
  })});
  const poles=[],{main,east,south,mid,north}=ctx.streets;
  const tags=atlas(Array.from({length:30},(_,i)=>i+1),6,208,338,(c,w,h,number)=>{
    c.fillStyle='#264a51'; c.fillRect(0,0,w,h);
    c.strokeStyle='#d3d9cb'; c.lineWidth=4;c.strokeRect(8,8,w-16,h-16);
    c.fillStyle='#e1e4d7'; c.textAlign='center';
    c.font='bold 37px sans-serif';c.fillText('青 田',w/2,56);
    c.font='bold 106px sans-serif';c.fillText('支',w/2,163);
    c.font='bold 102px sans-serif';c.fillText(String(10+number),w/2,264);
    c.font='bold 26px monospace';c.fillText('A31 B '+(70+number),w/2,308);
  });
  const label=new THREE.MeshStandardMaterial({map:tags.map});
  function pole(street,side,s,H,lit,tx,high,fixed=false) {
    if(!fixed)s=clearGate(street,side,s,.28,1.75);
    const frame=street.frame(s);
    const p=group(frame,side*3.012,0,0,side>0?Math.PI:0);
    ctx.obstacle(p,0,0,.19,.19);
    poles.push({s,side,p,H,high,street:street.id,foot:p.localToWorld(new THREE.Vector3())});
    // Prestressed tapered concrete and a chipped striped protective sleeve.
    cyl(p,poleMat,0,(H+.06)/2,0,.178,H-.06,.57,20);
    cyl(p,stripes,0,.857,0,.183,1.534,.936,24,true);
    cyl(p,dark,0,.111,0,.19,.061,.97,20);
    contact(p,0,.08,0,.61,.61);
    for(const y of [1.733,1.95,2.45,4.43,5.28,5.81,H-1.39,H-.72,H-.21]){
      const r=.184-y*.0075;
      cyl(p,fastener,0,y,0,r,.037,1,14,true);
      box(p,steel,r-.006,y,0,.038,.055,.095);
    }
    const tag=group(p,0,1.84,0,1.02);
    box(tag,steel,0,0,.17,.153,.24,.018);
    tags.face(tag,label,poles.length-1,0,0,.181,.145,.232);
    for(const y of [-.105,.105]) egg(tag,steel,0,y,.184,.006,.006,.004,6,4);
    // Cable guard, saddle clips, junction housing and small switch covers.
    rod(p,steel,[.1,.08,-.17],[.076,5.85,-.115],.023);
    for(const y of [.46,1.13,2.7,3.84,4.9]) box(p,fastener,.085,y,-.163+y*.008,.067,.037,.064);
    box(p,cap,.21,2.56,0,.156,.39,.263);
    box(p,steel,.294,2.56,0,.02,.37,.244);
    box(p,dark,.307,2.59,0,.01,.075,.14);
    for(let i=0;i<5;i++) box(p,dark,.305,2.41+i*.014,0,.01,.006,.095);
    tube(p,dark,[[.223,2.36,.02],[.178,2.23,.028],[.149,2.23,.055],[.129,2.6,.087]],.012,9);
    for(let j=0;j<(high?15:9);j++){
      const y=3.12+j*.407, f=j%2?1:-1;
      if(j<2&&fixed&&(s<0||s>75))continue;
      rod(p,fastener,[0,y,f*.08],[0,y,f*.301],.015);
      box(p,steel,0,y,f*.296,.045,.042,.018);
    }
    function crossbar(y,L,x){
      box(p,fastener,x,y,.083,L,.095,.089);
      box(p,steel,x,y+.052,.082,L,.011,.103);
      rod(p,steel,[.024,y-.69,.079],[x+L*.37,y,.082],.025);
      for(const off of [-1,1]) box(p,steel,x+off*(L/2-.08),y,.132,.039,.04,.021);
    }
    function insulator(x,y,z,scale=1) {
      const f=group(p,x,y,z); f.scale.setScalar(scale);
      cyl(f,steel,0,.081,0,.027,.206,1,8);
      cyl(f,ferrite,0,.148,0,.049,.113,.94,10);
      for(let j=0;j<3;j++) cyl(f,j===0?ceramic:ferrite,0,.088+j*.046,0,.079-j*.004,.04,.62,10,true);
      cyl(f,ferrite,0,.232,0,.06,.039,.97,10);
    }
    if(high){
      crossbar(H-.15,1.94,.632);
      for(const x of [.25,.855,1.443])insulator(x,H-.093,.083);
      if(tx){
        crossbar(H-.98,1.42,.541);
        // Pole-top transformer with two connection lugs, straps and service drops.
        for(const dy of [1.51,2.126]){
          box(p,steel,.309,H-dy,.008,.58,.075,.142);
          cyl(p,fastener,0,H-dy,0,.133,.067,1,14,true);
        }
        const bucket=group(p,.555,H-1.799,.015);
        cyl(bucket,cap,0,0,0,.274,.796,.991,22);
        for(const y of [-.41,.29,.402])cyl(bucket,steel,0,y,0,.293,.03,1,22);
        cyl(bucket,cap,0,.429,0,.287,.042,.938,22);
        for(let j=0;j<8;j++){
          const a=j*.42-1.47;
          box(bucket,steel,.285*Math.cos(a),0,.285*Math.sin(a),.078,.52,.013).rotation.y=-a;
        }
        for(const x of [-.1,.1])insulator(.555+x,H-1.36,.015,.87);
        for(const x of [.25,.855,1.443]) {
          tube(p,wire,[[x,H+.119,.085],[x,H+.11,.47],[x*.91,H-.42,.632],[.556+(x-.855)*.15,H-.93,.39],[.556+(x-.855)*.15,H-1.178,.024]],.011,13);
        }
        for(let i=0;i<3;i++){
          const z=(i-1)*.084;
          tube(p,wire,[[.61,H-2.2,z],[.83,H-2.28,z+.12],[.675,H-2.675-.09*i,z+.18],[.17,6.69,z+.08]],.014,12);
        }
      }
    }
    crossbar(6.58,.911,.201);
    for(const x of [-.173,.23,.579]) insulator(x,6.638,.082,.68);
    // Telephone cable spools, small lashings and different-height drop anchors.
    for(const y of [5.83,6.06,6.255]){
      box(p,dark,.17,y,0,.155,.079,.13);
      cyl(p,ceramic,.238,y,0,.042,.076,1,8);
    }
    for(let i=0;i<3;i++)ring(p,wire,.254+i*.023,5.74,.22,.229+i*.009,.013,20).rotation.y=Math.PI*.5;
    tube(p,wire,[[.262,5.73,.445],[.242,6.1,.4],[.26,6.226,.061],[.233,6.21,-.35]],.014);
    box(p,dark,.18,6.14,-.19,.149,.31,.245);
    if(lit){
      const y=5.48+(s===7.5?0:rand()*.38-.19);
      const g=group(p,0,y,0);
      tube(g,hood,[[.12,-.49,0],[.32,-.22,0],[.82,.104,0],[1.24,.185,0],[1.434,.113,0],[1.449,.018,0]],.037,18,8);
      tube(g,hood,[[.125,-.85,0],[.375,-.45,0],[.72,-.146,0],[1.081,.009,0],[1.2,.182,0]],.021,12);
      rod(g,hood,[.15,-.78,0],[.149,-.241,0],.04);
      box(g,steel,.168,-.491,0,.11,.628,.096);
      ring(g,hood,.508,-.191,0,.098,.014);
      cyl(g,hood,1.45,.005,0,.073,.171,.83);
      lathe(g,hood,1.45,0,0,[[.001,-.209],[.295,-.205],[.302,-.184],[.251,-.164],[.132,-.091],[.093,-.038],[.002,-.038]],24);
      ring(g,steel,1.45,-.197,0,.297,.013,28).rotation.x=Math.PI/2;
      cyl(g,bulb,1.45,-.21,0,.261,.012,1,24);
      egg(g,lens,1.45,-.203,0,.189,.156,.189,16,9);
      for(let j=0;j<3;j++)ring(g,hood,1.45,-.218,0,.193,.006,16).rotation.y=j*Math.PI/3;
      ctx.light(g,1.45,-.317,0,0xffad5f,38,11,'lamp');
    }
    return poles.at(-1);
  }
  const right=[pole(main,1,-22.47,9.7,true,false,true,true),pole(main,1,7.5,9.9,true,true,true,true),
    pole(main,1,32.1,9.5,true,false,true,true),pole(main,1,61.3,10.3,true,true,true),
    pole(main,1,77.47,9.7,true,false,true,true)];
  const left=[pole(main,-1,-6.3,7.54,true,false,false),pole(main,-1,20.5,7.92,true,false,false,true),
    pole(main,-1,48.9,7.42,true,false,false),pole(main,-1,74,7.8,false,false,false)];
  function anchor(p,x,y,z=0) {return p.localToWorld(new THREE.Vector3(x,y,z));}
  function span(a,b,sag,r,swirl=0){
    const n=Math.min(31,Math.max(9,Math.ceil(a.distanceTo(b)*1.07)));
    const curve=new THREE.QuadraticBezierCurve3(a,a.clone().lerp(b,.5).add(new THREE.Vector3(swirl,-2*sag,swirl*.25)),b);
    // Centre each cable over its own block for spatial batching and culling.
    const m=curve.getPoint(.5),geometry=new THREE.TubeGeometry(curve,n,r,5);
    geometry.translate(-m.x,-m.y,-m.z);
    mesh(ctx.scene,geometry,wire,m.x,m.y,m.z);
    return curve;
  }
  function circuit(row){
    for(let i=1;i<row.length;i++){
      const a=row[i-1],b=row[i];
      const factor=Math.min(1,a.foot.distanceTo(b.foot)*.066);
      if(a.high&&b.high)for(const x of [.25,.855,1.443]){
        span(anchor(a.p,x,a.H+.118,.083),anchor(b.p,x,b.H+.118,.083),factor*(.57+rand()*.24),.018);
      }
      for(const x of [-.173,.23,.579]){
        span(anchor(a.p,x,6.774,.082),anchor(b.p,x,6.774,.082),factor*(.66+rand()*.442),.015);
      }
      for(let j=0;j<5;j++){
        const major=j===0||j===3;
        const y=[5.83,6.04,6.245,6.25,6.071][j], x=.231+(j-2)*.013;
        const c=span(anchor(a.p,x,y),anchor(b.p,x,y),factor*(.43+.13*j+rand()*.313),major?.026:.011,rand()*.27-.09);
        if(major) {
          const knots=Math.floor(a.foot.distanceTo(b.foot)*.4)+6;
          for(let k=1;k<knots;k++){
            const t=k/knots,w=k===2?.009:.001;
            rod(ctx.scene,dark,c.getPoint(t-w).toArray(),c.getPoint(t+w).toArray(),k===2?.051:.028,6);
          }
        }
      }
    }
  }
  function cross(a,b){
    const n=rand()<.45?2:3;
    for(let j=0;j<n;j++)span(anchor(a.p,.237,6.06+j*.19),anchor(b.p,.237,6.06+j*.19),.632+rand()*.482,j===1?.021:.013);
  }
  circuit(right);circuit(left);
  for(const [a,b] of [[0,1],[1,1],[1,2],[2,2],[3,3]])cross(left[a],right[b]);
  // The older single-storey house has a separate riser fixed to the fascia.
  // Unequal slack in the copper and telephone drops creates a woven silhouette.
  const old=main.lots.find(l=>l.side<0&&Math.abs(l.s-7.05)<.2);
  if(old){
    const g=group(old.group,-6.027,0,3.125);
    cyl(g,steel,0,3.928,0,.032,2.016,1,10);
    cyl(g,fastener,0,4.935,0,.044,.061,.87);
    box(g,steel,-.127,3.343,0,.33,.08,.13);
    rod(g,fastener,[-.221,3.345,-.46],[0,4.05,0],.019);
    rod(g,fastener,[-.221,3.345,.46],[0,4.05,0],.019);
    tube(g,wire,[[0,2.961,0],[-.03,2.792,0],[-.53,2.696,.086],[-1.2,2.814,.053]],.021);
    const feed=[
      [6.774,4.898,.87,.015,.579],
      [6.06,4.607,.754,.023,.237],
      [5.83,4.614,.946,.011,.237]
    ];
    for(const [y,h,sag,r,x] of feed){
      const z=y>6.6?0:y>6?-.083:.074;
      const end=anchor(g,.088,h,z);
      const curve=span(anchor(right[1].p,x,y),end,sag,r,z*2.2);
      rod(g,fastener,[0,h,0],[.12,h,z],.025);
      for(let j=0;j<3;j++) cyl(g,ceramic,.084,h-.048+j*.039,z,.055,.029,.75,9);
      if(r>.018){
        for(const t of [.108,.134,.448,.587,.815,.952]){
          const w=t===.448?.015:.0028;
          rod(ctx.scene,dark,curve.getPoint(t-w).toArray(),curve.getPoint(t+w).toArray(),t===.448?.042:.032,7);
        }
        const a=curve.getPoint(.145),b=curve.getPoint(.116);
        const bottom=a.clone().lerp(b,.51);
        bottom.y-=.165;
        tube(ctx.scene,wire,[a.toArray(),bottom.toArray(),b.toArray()],.009,9);
      }
    }
  }
  const inner=[pole(east,-1,-22.47,10.03,true,false,true,true),pole(east,-1,3.7,9.56,true,true,true),
    pole(east,-1,33.08,9.95,true,false,true,true),pole(east,-1,55.6,10.2,true,true,true),
    pole(east,-1,77.47,9.77,true,false,true,true)];
  const outer=[pole(east,1,-8.25,7.46,true,false,false),pole(east,1,17.7,7.86,true,false,false),
    pole(east,1,43.55,7.52,false,false,false),pole(east,1,68.9,7.38,false,false,false)];
  circuit(inner);circuit(outer);
  for(const [a,b] of [[0,0],[0,1],[1,1],[1,2],[2,3],[3,3],[3,4]])cross(outer[a],inner[b]);
  // Each east-west feeder terminates at existing corner poles. Narrow
  // residential frontages carry the power lines rather than the open plazas.
  for(const [street,side,k,a,b,c] of [[south,-1,0,11.3,20.5,33.2],
      [mid,1,2,12.65,22.75,31.48],[north,1,4,10.7,23.3,33.7]]){
    const p=pole(street,side,a,9.74,true,k===0,true);
    const q=pole(street,side,c,9.66,true,k===4,true);
    circuit([right[k],p,q,inner[k]]);
    const spur=pole(street,k===2?-side:side,b,7.7,false,false,false);
    cross(p,spur);cross(spur,q);
  }
  junctions(ctx,lib,poles);
  for(const lot of ctx.lots){
    if(!lot.wire) continue;
    const {s,side,group:g,wire:w}=lot;
    const pos=anchor(g,...w);
    const choices=poles.filter(t=>t.street===lot.street&&t.H).sort((a,b)=>
      Math.abs(a.s-s)-Math.abs(b.s-s)+(a.side===side?-2:0)-(b.side===side?-2:0));
    const p=choices[rand()<.24&&Math.abs(choices[1].s-s)<15?1:0];
    span(anchor(p.p,.24,6.245),pos,.29+rand()*.69,.012,.24-rand()*.48);
    if(rand()<.69)span(anchor(p.p,.237,6.05),pos,.352+rand()*.65,.007,.26-rand()*.52);
  }
  return poles;
}

// Enamel lane blades and the paired orange mirrors opposite the two T junctions.
function junctions(ctx,lib,poles){
  const {atlas,mat,group,box,cyl,rod,ring,egg,mesh,paint,quad,contact}=lib;
  const pi=Math.PI;
  const names=[
    ['青田街12巷','Ln. 12, Qingtian St.'],
    ['青田街16巷','Ln. 16, Qingtian St.'],
    ['青田街','Qingtian St.'],
    ['青田街12巷5弄','Aly. 5, Ln. 12, Qingtian St.'],
    ['松風巷','Songfeng Ln.']
  ];
  const signs=atlas(names,1,1024,290,(c,w,h,[name,en])=>{
    const grad=c.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#126148');grad.addColorStop(.32,'#147d5e');
    grad.addColorStop(1,'#106548');
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    c.beginPath();c.roundRect(13,13,w-26,h-26,25);
    c.strokeStyle='#eaeade';c.lineWidth=10;c.stroke();
    c.fillStyle='#faf9ec';c.textAlign='center';
    c.font='bold 151px "PingFang TC","Noto Sans TC",sans-serif';
    c.fillText(name.length===3?name.split('').join('　'):name,w*.5,164,w-122);
    c.font='bold 68px Arial,sans-serif';
    c.fillText(en,w*.5,246,w-128);
  });
  const enamel=new THREE.MeshStandardMaterial({map:signs.map,roughness:.4,metalness:.13});
  const steel=mat(0x6c7271,.46,.52),sink=mat(0x212327,.54,.25);
  const fastener=mat(0x77736b,.53,.42);
  const orange=mat(0xd96329,.42,.2);
  orange.side=THREE.DoubleSide;
  const mirror=mat(0xc7d3d7,.045,.98);
  mirror.userData.scooterReflect=1.84;mirror.userData.parkingS=MID;mirror.userData.parkingStreet='mid';
  const alert=new THREE.MeshStandardMaterial({map:paint(160,640,(c,w,h)=>{
    c.fillStyle='#e6e6d8';c.fillRect(0,0,w,h);
    c.strokeStyle='#cf3a24';c.lineWidth=10;c.strokeRect(7,7,w-14,h-14);
    c.fillStyle='#2f2c2a';c.font='bold 116px sans-serif';c.textAlign='center';
    [...'注意來車'].forEach((txt,i)=>c.fillText(txt,80,137+i*141));
  })});
  const shell=new THREE.SphereGeometry(.74,42,11,0,pi*2,0,.526);
  const visor=new THREE.CylinderGeometry(.392,.407,.188,34,1,true,-1.35,2.7);
  function post(street,side,s,material,h){
    const p=group(street.frame(s),side*3.02);
    cyl(p,material,0,.08+h*.5,0,.043,h,1,14);
    cyl(p,sink,0,.102,0,.114,.048,1,12);
    cyl(p,fastener,0,.183,0,.069,.155,.78,12);
    contact(p,0,.08,0,.42,.42);
    ctx.obstacle(p,0,0,.1,.1);
    poles.push({street:street.id,side,s,p,foot:p.localToWorld(new THREE.Vector3())});
    return p;
  }
  function blade(parent,id,dir,height,yaw,r){
    const base=group(parent,0,height,0,yaw);
    const width=id===3?1.541:id<2?1.342:1.136,h=.377;
    const mid=dir*(r+width/2+.062);
    cyl(base,fastener,0,0,0,r,.098,1,20);
    box(base,steel,r*dir,0,0,.242,.089,.06);
    box(base,fastener,mid,0,0,width+.012,h+.012,.034);
    for(const f of [-1,1]){
      const panel=group(base,mid,0,f*.018,f<0?pi:0);
      signs.face(panel,enamel,id,0,0,0,width,h);
      for(const x of [-1,1])for(const y of [-1,1]){
        egg(panel,steel,x*(width/2-.044),y*.119,.001,.007,.007,.004,6,4);
      }
    }
  }
  function trafficMirror(p,side){
    const base=group(p,0,2.612,0,-side*pi/2);
    box(base,steel,0,0,0,.992,.057,.054);
    for(const f of [-1,1]){
      const x=.447*f;
      rod(base,steel,[0,-.268,0],[x,0,0],.016,7);
      cyl(base,steel,x,0,.006,.04,.114,1,9);
      const arm=group(base,x,0,.006,f*.612);
      box(arm,steel,0,0,.14,.054,.048,.295);
      const disc=group(arm,0,.018,.247);disc.rotation.x=.211;
      cyl(disc,orange,0,0,-.067,.217,.12,1.792,32).rotation.x=pi/2;
      ring(disc,orange,0,0,0,.38,.023,40,8);
      ring(disc,sink,0,0,.006,.371,.009,40,6);
      mesh(disc,shell,mirror,0,0,-.74*Math.cos(.526)).rotation.x=pi/2;
      mesh(disc,visor,orange,0,0,.066).rotation.x=-pi/2;
    }
    const warning=group(base,0,-1.151,.058);
    box(warning,steel,0,0,0,.17,.651,.032);
    quad(warning,alert,0,0,.017,.163,.644);
    for(const y of [-.292,.292])cyl(warning,fastener,0,y,.022,.008,.012,1,6).rotation.x=pi/2;
  }
  for(const [i,street] of [ctx.streets.main,ctx.streets.east].entries()){
    const side=i?-1:1;
    for(const [k,s] of [SOUTH,MID,NORTH].entries()){
      const tee=s===MID;
      const corner=tee?post(street,side,s+3.03,steel,3.373):
        poles.find(t=>t.street===street.id&&t.side===side&&Math.abs(t.s-s)<3.2).p;
      const mount=group(corner,0,0,0,-corner.rotation.y);
      const r=tee?.053:.173;
      blade(mount,2+k,side,tee?2.706:3.19,0,r);
      blade(mount,i,s===NORTH?1:-1,tee?3.145:3.645,-pi/2,r);
      if(tee){
        const site=clearGate(street,-side,MID,.27,1.83);
        trafficMirror(post(street,-side,site,orange,2.684),-side);
      }
    }
  }
}

function addCompressors(ctx,lib) {
  const {mat,group,box,quad,ring,rod,tube,paint}=lib;
  const rand=ctx.rng(630);
  const grille=new THREE.MeshStandardMaterial({roughness:.58,metalness:.19,map:paint(512,512,c=>{
    c.translate(256,256);
    const g=c.createRadialGradient(0,0,1,0,0,256);
    g.addColorStop(0,'#313538');g.addColorStop(.7,'#494e4f');g.addColorStop(1,'#080e11');
    const circle=(r,col,w)=>{c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.strokeStyle=col;c.lineWidth=w;c.stroke()};
    c.fillStyle=g;c.fillRect(-256,-256,512,512);
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2); c.fillStyle='#848785';c.beginPath();
      c.moveTo(0,0);c.bezierCurveTo(30,-41,41,-214,153,-138);c.quadraticCurveTo(199,-51,210,-19);
      c.quadraticCurveTo(71,35,0,0);c.fill();
    }
    for(let i=0;i<20;i++){
      c.rotate(Math.PI/10);c.fillStyle='#131a1d';c.fillRect(0,0,5,266);
      c.fillStyle='#c6c6ba';c.fillRect(-1,0,3,265);
    }
    for(let i=40;i<247;i+=12){circle(i,'#23272a',6);circle(i+2,'#d1cdbb',3.5)}
    circle(21,'#b4b5a9',42);
    circle(33,'#e2e4dc',3);
    circle(338,'#d3d0c1',192);
    circle(249,'#a2a299',8);
    for(let i=0;i<400;i++){ c.fillStyle='#5c4a3537';c.fillRect(rand()*512-256,rand()*512-256,1+rand()*3,rand()**4*50); }
  })});
  const brand=['日新','涼 風','清新'].map((name,i)=>new THREE.MeshStandardMaterial({map:paint(256,100,c=>{
    c.fillStyle='#dad8cc';c.fillRect(0,0,256,100);
    c.fillStyle=['#0e5673','#17554a','#993c25'][i];c.fillRect(0,0,256,75);c.fillRect(0,83,256,8);
    c.fillStyle='#e7e7df';c.font='bold 54px sans-serif';c.textAlign='center';c.fillText(name,128,59);
  })}));
  const rubber=mat(0x34302d), tubeMat=mat(0xb0aa93), metal=mat(0x898682,.37,.41);
  const enamel=[0xd1ccb8,0xddded7,0xbab5a5].map(c=>ctx.surfaces.wall('metal',c));
  const pale=mat(0xc0beb0,.49,.2);
  for(const lot of ctx.lots) for(const [x,y,z] of lot.ac||[]){
    const g=group(lot.group,x,y,z,-Math.PI/2*lot.side);
    const i=Math.floor(rand()*3), shell=enamel[i];
    const scale=.84+rand()*.16;
    g.scale.setScalar(scale);
    box(g,shell,0,0,.221,.856,.567,.334);
    box(g,metal,0,-.285,.221,.859,.02,.334);
    box(g,pale,0,.29,.22,.872,.022,.347);
    box(g,rubber,.146,0,.389,.007,.556,.003);
    quad(g,grille,-.141,0,.392,.532,.532);
    ring(g,pale,-.141,0,.399,.255,.009,26,4);
    for(const u of [-1,1]){
      box(g,pale,-.141+.12*u,0,.406,.01,.454,.014);
      box(g,metal,u*.29,-.25,.01,.044,.625,.035);
      box(g,metal,u*.29,-.333,.223,.047,.048,.453);
      rod(g,metal,[u*.29,-.576,.004],[u*.29,-.341,.373],.019,4);
      box(g,rubber,u*.29,-.301,.23,.084,.027,.281);
      box(g,rubber,u*.429,.016,.199,.005,.406,.207);
      for(let k=0;k<7;k++) box(g,shell,u*.434,.016,.104+k*.033,.01,.426,.016);
    }
    for(let k=0;k<7;k++)box(g,metal,.27,-.218+k*.022,.393,.168,.01,.008);
    quad(g,brand[i],.281,.184,.396,.194,.075);
    box(g,shell,.45,-.178,.25,.074,.165,.144);
    tube(g,tubeMat,[[.452,-.205,.251],[.479,-.414,.283],[.551,-.509,.195],[.575,-.446,.067],[.572,.137,.051],[.563,.262,0]],.034,13,7);
    tube(g,rubber,[[.444,-.136,.2],[.454,-.582,.224],[.569,-.618,.163],[.573,-.312,.043],[.552,.102,.008]],.012,10);
  }
}
