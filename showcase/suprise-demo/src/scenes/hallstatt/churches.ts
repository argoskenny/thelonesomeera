import * as T from 'three';
import { GeometryBatch, vec } from '../../shared/geometry';
import type { Obstacle } from '../../shared/types';
import { groundY, shoreX } from './land';

type Opening = { x:number; y:number; w:number; h:number; type:'point'|'round'|'slit'|'door'|'belfry' };

// A notch in the southwest wall receives the top tread of the shore stair.
const yardY=10.586;
const yardOutline:[number,number][]=[
  [10.94,-23.8],[11.62,-25.48],[14.48,-25.48],[15.34,-24.58],[16.58,-24.58],
  [17.28,-25.55],[24.55,-25.55],[25.25,-24.81],[30.95,-24.65],[31.4,-23.96],
  [31.4,-17.12],[30.5,-16.48],[23.55,-16.48],[23.35,-13.60],[18.15,-13.60],
  [18.16,-15.49],[14.46,-15.66],[12.32,-16.03],[10.78,-17.16],[10.55,-19.18],
];
export function churchyardHeightAt(x:number,z:number):number|undefined {
  if(x<10.54||x>31.41||z< -25.56||z> -13.59) return;
  let inside=false;
  for(let i=0,j=yardOutline.length-1;i<yardOutline.length;j=i++){
    const [ax,az]=yardOutline[i],[bx,bz]=yardOutline[j];
    if((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
  }
  return inside?yardY:undefined;
}

function archContour<P extends T.Path>(path:P, x:number, y:number, w:number, h:number, pointed:boolean):P {
  const radius = w/2, spring = h-(pointed ? w*.82 : radius);
  path.moveTo(x-radius,y);
  path.lineTo(x+radius,y);
  path.lineTo(x+radius,y+spring);
  if(pointed) {
    path.quadraticCurveTo(x+radius*.96,y+h-w*.32,x,y+h);
    path.quadraticCurveTo(x-radius*.96,y+h-w*.32,x-radius,y+spring);
  } else {
    path.absarc(x,y+spring,radius,0,Math.PI,false);
  }
  path.closePath();
  return path;
}

function textured(loader:T.TextureLoader, name:string, color:string, roughness:number, metalness=0){
  const tex=loader.load(new URL('../assets/hallstatt/churches/'+name+'.webp',document.baseURI).href);
  tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;
  tex.anisotropy=8;
  return new T.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:name==='limestone'?.036:.012,color,roughness,metalness});
}

function prism(shape:T.Shape, depth:number, scale=2.8) {
  const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:7});
  g.translate(0,0,-depth);
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)/scale,uv.getY(i)/scale);
  return g;
}

function slopedQuad(vertices:T.Vector3[],uvs:number[]) {
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices.flatMap(v=>[v.x,v.y,v.z]),3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
  return g;
}

/** The lakeside stone church and hillside limewashed parish church have separately modelled naves and bell towers. */
export function buildChurches(scene:T.Scene):Obstacle[] {
  const b=new GeometryBatch(), loader=new T.TextureLoader();
  const stone=textured(loader,'limestone','#fffaf0',.89);
  const plaster=textured(loader,'limewash','#fffaed',.93);
  const dressed=textured(loader,'limewash','#dec9aa',.82);
  const copper=textured(loader,'copper','#a49a8d',.71,.27);
  const slate=textured(loader,'slate','#d3d3c9',.85);
  const hillSlate=textured(loader,'slate','#e3e2cf',.92);
  const wood=new T.MeshStandardMaterial({color:'#624935',roughness:.86});
  const metal=new T.MeshStandardMaterial({color:'#5b5147',roughness:.67,metalness:.38});
  const brass=new T.MeshStandardMaterial({color:'#c1a360',roughness:.44,metalness:.60});
  const dark=new T.MeshStandardMaterial({color:'#272820',roughness:.98});
  const glass=new T.MeshStandardMaterial({color:'#686e63',roughness:.28,metalness:.23});
  const clocks=['lake-clock','hill-clock'].map(name=>{
    const t=loader.load(new URL('../assets/hallstatt/churches/'+name+'.webp',document.baseURI).href);
    t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
    return new T.MeshStandardMaterial({map:t,roughness:.81});
  });
  const obstacles:Obstacle[]=[];
  function boxBlock(x:number,y:number,z:number,w:number,d:number,height:number,angle=0) {
    const co=Math.abs(Math.cos(angle)),si=Math.abs(Math.sin(angle));
    obstacles.push({x,z,w:w*co+d*si,d:w*si+d*co,minY:y-.25,h:y+height});
  }

  function inset(o:Opening) {
    const {w,h,x,y,type}=o, pointed=type==='point';
    const reveal = .20;
    // The molded surround projects forward; the opening includes a stone reveal before the glazing.
    const ring=archContour(new T.Shape(),x,y-.07,w+.21,h+.19,pointed);
    ring.holes.push(archContour(new T.Path(),x,y,w,h,pointed));
    b.add(prism(ring,.095),dressed,0,0,.065);
    const face=archContour(new T.Shape(),x,y,w,h,pointed);
    b.add(new T.ShapeGeometry(face,7),type==='door'?wood:type==='slit'||type==='belfry'?dark:glass,0,0,-reveal);
    b.box(w+.32,.11,.34,x,y-.065,-.025,dressed);
    if(type==='slit') return;
    if(type==='door') {
      for(let k=1;k<9;k++) {
        const cx=(k/9-.5)*w;
        const height=h-w/2+Math.sqrt(Math.max(0,(w/2)**2-cx*cx));
        b.box(.014,height-.04,.015,x+cx,y+height/2,-reveal+.018,metal);
      }
      b.box(.038,h-.05,.036,x,y+h/2,-reveal+.033,metal);
      for(const side of [-1,1]) for(const yy of [.24,.67]) {
        b.box(w*.36,.057,.044,x+side*w*.27,y+h*yy,-reveal+.04,metal);
        for(const shift of [-.125,.125]) b.sphere(.025,x+w*(side*.27+shift),y+h*yy,-reveal+.07,brass);
      }
      b.torus(.067,.014,x+w*.09,y+h*.445,-reveal+.083,brass,new T.Euler(0,0,0),12);
    } else if(type==='belfry') {
      for(let j=0;j<5;j++) b.box(w*.95,.088,.085,x,y+.16+j*(h-w*.6-.16)/5,-reveal+.041,wood,0,new T.Euler(-.37,0,0));
    } else {
      const spring=h-(pointed?w*.82:w*.5);
      const mullions=w>1.1?2:1;
      for(let j=1;j<=mullions;j++) {
        const dx=w*(j/(mullions+1)-.5);
        b.box(.048,spring,.085,x+dx,y+spring/2,-reveal+.069,dressed);
        b.beam(vec(x+dx,y+spring,-reveal+.069),vec(x,y+h-.06,-reveal+.069),.043,.081,dressed);
      }
      for(let gy=.35;gy<spring;gy+=.38) b.box(w-.04,.017,.03,x,y+gy,-reveal+.033,metal);
      for(let gx=-w*.5+.20;gx<w*.49;gx+=.23) b.box(.014,spring,.025,x+gx,y+spring/2,-reveal+.026,metal);
      b.box(w-.025,.05,.088,x,y+spring,-reveal+.065,dressed);
    }
  }

  // Positive local Z is outside. All arches are cut through the masonry mesh.
  function elevation(x:number,z:number,angle:number,w:number,h:number,rise:number,mat:T.Material,openings:Opening[]) {
    b.at(x,z,angle,()=>{
      const profile=new T.Shape();
      profile.moveTo(-w/2,-.15);profile.lineTo(w/2,-.15);profile.lineTo(w/2,h);
      if(rise>0) profile.lineTo(0,h+rise);
      profile.lineTo(-w/2,h);profile.closePath();
      for(const o of openings) profile.holes.push(archContour(new T.Path(),o.x,o.y,o.w,o.h,o.type==='point'));
      b.add(prism(profile,.33,mat===stone?2.8:3.8),mat);
      for(const o of openings) inset(o);
    });
  }

  function ridgeRoof(w:number,d:number,eave:number,rise:number,mat:T.Material) {
    const x=w/2,z=d/2,total=Math.hypot(x,rise);
    for(const side of [-1,1]) {
      const strip=side<0?
        [vec(-x,eave,-z),vec(-x,eave,z),vec(0,eave+rise,z),vec(0,eave+rise,-z)]:
        [vec(0,eave+rise,-z),vec(0,eave+rise,z),vec(x,eave,z),vec(x,eave,-z)];
      b.add(slopedQuad(strip,[0,side<0?0:total/3,d/3,side<0?0:total/3,d/3,side<0?total/3:0,0,side<0?total/3:0]),mat);
      b.box(.13,.17,d,side*x,eave-.046,0,wood);
      b.cylinder(.085,.085,d,side*(x+.025),eave-.015,0,metal,9,new T.Euler(Math.PI/2,0,0));
      for(const end of [-z,z]) b.beam(vec(0,eave+rise,end),vec(side*x,eave,end),.11,.13,metal);
    }
    b.cylinder(.065,.065,d+.06,0,eave+rise+.018,0,metal,10,new T.Euler(Math.PI/2,0,0));
  }

  // hipped square roofs and spires, with actual hips and seams between each stage.
  function hipped(half:number, y:number, halfTop:number,topY:number,mat:T.Material, offsetZ=0) {
    const corners=(r:number,ey:number)=>[vec(-r,ey,r+offsetZ),vec(r,ey,r+offsetZ),vec(r,ey,-r+offsetZ),vec(-r,ey,-r+offsetZ)];
    const lo=corners(half,y),hi=corners(halfTop,topY);
    for(let j=0;j<4;j++) {
      const k=(j+1)%4;
      b.add(slopedQuad([lo[j],lo[k],hi[k],hi[j]],[0,0,half*.86,0,half*.86,(topY-y)/3,0,(topY-y)/3]),mat);
      b.beam(lo[j],hi[j],.039,.04,metal);
    }
  }
  function clock(y:number,r:number,upper=false){
    b.add(new T.CircleGeometry(r,64),clocks[upper?1:0],0,y,.045);
    b.torus(r+.032,upper?.104:.065,0,y,.054,dressed,new T.Euler(0,0,0),36);
    b.torus(r-.014,.024,0,y,.066,metal,new T.Euler(0,0,0),36);
  }
  function terminal(y:number,tall:number){
    b.cylinder(.015,.037,tall,0,y+tall/2,0,metal,8);
    b.sphere(.13,0,y+tall*.55,0,brass);
    b.box(.42,.038,.037,0,y+tall*.87,0,brass);
  }
  const lakeZ=-52, lakeX=shoreX(lakeZ)+8, lakeY=groundY(lakeX,lakeZ)+.15;
  const lakeAngle=.22, naveW=6.35,naveD=12.4;
  const tx=2.84,tz=3.57,towerW=3.54;
  const localPos=(x:number,z:number)=>({x:lakeX+x*Math.cos(lakeAngle)+z*Math.sin(lakeAngle),z:lakeZ-x*Math.sin(lakeAngle)+z*Math.cos(lakeAngle)});
  b.at(lakeX,lakeZ,lakeAngle,()=>{
    b.at(-.96,-.68,0,()=>{
      b.box(naveW+.40,.82,naveD+.36,0,.22,0,stone);
      const naveH=6.23,rise=3.05;
      for(const side of [-1,1]){
        const windows:Opening[]=[-4.25,-1.40,1.40,4.25].map(x=>({x,y:2.05,w:1.04,h:2.69,type:'round'}));
        elevation(side*naveW/2,0,side*Math.PI/2,naveD,naveH,0,stone,windows);
        b.box(.16,.23,naveD+.1,side*(naveW/2+.005),naveH-.12,0,dressed);
      }
      elevation(0,naveD/2,0,naveW,naveH,rise,stone,[{x:0,y:2.48,w:1.21,h:2.56,type:'round'},{x:0,y:6.82,w:.20,h:.87,type:'slit'}]);
      elevation(0,-naveD/2,Math.PI,naveW,naveH,rise,stone,[{x:0,y:.15,w:1.40,h:2.43,type:'door'},{x:0,y:4.07,w:1.1,h:2.0,type:'round'}]);
      ridgeRoof(naveW+.42,naveD+.44,naveH+.025,rise+.05,slate);
      // Narrow sandstone buttresses punctuate the lakeside nave.
      for(const side of [-1,1]) for(const z of [-6.05,-2.8,0,2.8,6.05]){
        b.box(.38,4.75,.35,side*(naveW/2+.07),2.42,z,stone);
        b.box(.45,.115,.42,side*(naveW/2+.075),4.80,z,dressed);
      }
    });
    b.at(tx,tz,0,()=>{
      const shaftH=14.42, gable=2.82;
      b.box(towerW+.30,.69,towerW+.3,0,.12,0,stone);
      for(let side=0;side<4;side++){
        const angle=side*Math.PI/2;
        const sx=Math.sin(angle)*towerW/2,sz=Math.cos(angle)*towerW/2;
        const openings:Opening[]=[-.67,0,.67].map(x=>({x,y:11.68,w:.43,h:1.27,type:'belfry'}));
        openings.push({x:0,y:8.5,w:.15,h:.64,type:'slit'});
        if(side===0) openings.push({x:0,y:.16,w:1.09,h:2.10,type:'door'});
        else openings.push({x:0,y:3.3,w:.16,h:.80,type:'slit'});
        elevation(sx,sz,angle,towerW,shaftH,gable,stone,openings);
        b.at(sx,sz,angle,()=>{
          clock(14.72,.57);
          b.box(1.43,.072,.20,0,15.46,.025,dressed);
          b.box(.064,.51,.07,0,15.89,.017,dressed);
          for(const s of [-1,1]) b.beam(vec(s*towerW/2,shaftH,.038),vec(0,shaftH+gable,.038),.073,.095,dressed);
        });
      }
      for(const gy of [7.34,13.88]){
        b.box(towerW+.15,.12,towerW+.15,0,gy,0,dressed);
        b.box(towerW+.12,.053,towerW+.12,0,gy-.078,0,metal);
      }
      for(const side of [-1,1]) {
        b.box(.12,.12,towerW+.12,side*(towerW/2+.015),1.05,0,dressed);
        b.box(1.04,.12,.12,side*(towerW/2-.46),1.05,towerW/2+.015,dressed);
      }
      b.box(towerW+.12,.12,.12,0,1.05,-towerW/2-.015,dressed);
      // Four pierced stone gables overlap the eight copper spire facets.
      const sections=8, outer=towerW*.484,pointY=28.20;
      for(let j=0;j<sections;j++) {
        // A square ring with raised midpoints nests directly behind the four masonry gables.
        const a=j*Math.PI/4, c=(j+1)*Math.PI/4;
        const foot=(ang:number,i:number)=>{
          const factor=outer/Math.max(Math.abs(Math.cos(ang)),Math.abs(Math.sin(ang)));
          return vec(Math.sin(ang)*factor,shaftH+(i%2===0?gable-.04:0),Math.cos(ang)*factor);
        };
        const p=foot(a,j),q=foot(c,j+1);
        const g=new T.BufferGeometry().setFromPoints([p,q,vec(0,pointY,0)]);
        g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,4.7],2));g.computeVertexNormals();
        b.add(g,copper);
        b.beam(p,vec(0,pointY,0),.044,.04,metal);
      }
      terminal(pointY,.68);
    });
  },lakeY);
  const naveCenter=localPos(-.96,-.68),towerCenter=localPos(tx,tz);
  boxBlock(naveCenter.x,lakeY,naveCenter.z,naveW,naveD,9.34,lakeAngle);
  boxBlock(towerCenter.x,lakeY,towerCenter.z,towerW,towerW,28.85,lakeAngle);

  const upperZ=-20.6,upperX=shoreX(upperZ)+26.5,upperY=groundY(upperX,upperZ)+.12;
  const upperAngle=-1.56,w=6.7,d=16.5,h=6.5,rise=4.1;
  const yardShape=new T.Shape();
  for(let i=0;i<yardOutline.length;i++){
    const [x,z]=yardOutline[i];
    if(i===0)yardShape.moveTo(x,-z);else yardShape.lineTo(x,-z);
  }
  yardShape.closePath();
  const deck=new T.ShapeGeometry(yardShape);
  const deckUV=deck.attributes.uv;
  for(let i=0;i<deckUV.count;i++)deckUV.setXY(i,deckUV.getX(i)/3.8,deckUV.getY(i)/3.8);
  deck.rotateX(-Math.PI/2);
  b.add(deck,dressed,0,yardY,0);
  for(let i=0;i<yardOutline.length;i++){
    const [ax,az]=yardOutline[i],[cx,cz]=yardOutline[(i+1)%yardOutline.length];
    const dist=Math.hypot(cx-ax,cz-az),segments=Math.ceil(dist/1.1);
    for(let j=0;j<segments;j++){
      const ta=j/segments,tc=(j+1)/segments;
      const x0=ax+(cx-ax)*ta,z0=az+(cz-az)*ta,x1=ax+(cx-ax)*tc,z1=az+(cz-az)*tc;
      const y0=Math.min(yardY-.18,groundY(x0,z0)-.60),y1=Math.min(yardY-.18,groundY(x1,z1)-.60);
      // The mildly battered rubble wall meets the local grade continuously.
      b.add(slopedQuad([vec(x1,y1,z1),vec(x0,y0,z0),vec(x0,yardY,z0),vec(x1,yardY,z1)],
        [tc*dist/3,y1/3,ta*dist/3,y0/3,ta*dist/3,yardY/3,tc*dist/3,yardY/3]),stone);
    }
    if(i<1 || i>=17) {
      const len=Math.hypot(cx-ax,cz-az),angle=Math.atan2(az-cz,cx-ax);
      b.at((ax+cx)/2,(az+cz)/2,angle,()=>{
        b.box(len+.04,.26,.27,0,yardY+.11,0,stone);
        b.box(len+.04,.065,.32,0,yardY+.26,0,dressed);
        const count=Math.ceil(len/1.5);
        for(let j=0;j<=count;j++)b.cylinder(.027,.038,.47,-len/2+len*j/count,yardY+.49,0,metal,8);
        b.box(len,.038,.04,0,yardY+.72,0,metal);
      });
      for(let k=0;k<segments;k++) {
        const t=(k+.5)/segments;
        boxBlock(ax+(cx-ax)*t,yardY,az+(cz-az)*t,len/segments,.26,.74,angle);
      }
    }
  }
  b.at(upperX,upperZ,upperAngle,()=>{
    b.box(w+.53,.77,d+.46,0,.14,0,stone);
    for(const side of [-1,1]){
      const bays:Opening[]=[-6.85,-2.3,2.3,6.85].map(x=>({x,y:2.35,w:1.12,h:3.42,type:'point'}));
      elevation(side*w/2,0,side*Math.PI/2,d,h,0,plaster,bays);
      b.box(.27,.23,d+.1,side*(w/2+.008),h-.07,0,dressed);
      for(const z of [-d/2,-4.57,0,4.57,d/2]){
        b.box(.40,4.99,.39,side*(w/2+.055),2.51,z,plaster);
        b.box(.48,.14,.46,side*(w/2+.064),5.02,z,dressed);
      }
    }
    // The choir closes in three facets below a half-hipped roof.
    const apse=[[-w/2,d/2],[-w*.21,d/2+1.72],[w*.21,d/2+1.72],[w/2,d/2]];
    for(let j=0;j<3;j++) {
      const [ax,az]=apse[j],[cx,cz]=apse[j+1];
      const span=Math.hypot(cx-ax,cz-az),angle=Math.atan2(az-cz,cx-ax);
      elevation((ax+cx)/2,(az+cz)/2,angle,span,h,0,plaster,[{x:0,y:1.91,w:1.01,h:3.83,type:'point'}]);
      b.at((ax+cx)/2,(az+cz)/2,angle,()=>{
        b.box(span+.10,.70,.39,0,.15,-.065,stone);
        b.box(span+.09,.12,.41,0,.51,-.066,dressed);
      });
      const outer=(x:number,z:number)=>vec(x*1.049,h+.035,d/2+.02+(z-d/2)*1.075);
      const a=outer(ax,az),c=outer(cx,cz),ridge=vec(0,h+rise+.065,d/2+.24);
      const triangle=new T.BufferGeometry().setFromPoints([a,c,ridge]);
      triangle.setAttribute('uv',new T.Float32BufferAttribute([0,0,span/3,0,span/6,rise/3],2));
      triangle.computeVertexNormals();b.add(triangle,hillSlate);
      b.beam(a,c,.12,.12,metal);b.beam(a,ridge,.073,.08,metal);
      if(j<2) b.box(.26,4.82,.27,cx,2.43,cz,plaster);
    }
    elevation(0,-d/2,Math.PI,w,h,rise,plaster,[{x:0,y:.15,w:1.60,h:3.0,type:'door'},{x:0,y:4.19,w:1.04,h:2.8,type:'point'}]);
    ridgeRoof(w+.48,d+.50,h+.045,rise+.02,hillSlate);
    // Two small dormer vents and the ridge finial break the silhouette.
    for(const z of [-4.25,3.72]) {
      b.at(-w*.439,z,0,()=>{
        b.box(.46,.53,.56,0,h+.86,0,wood);
        b.box(.63,.065,.65,0,h+1.16,0,slate,0,new T.Euler(0,0,.27));
        for(let i=0;i<3;i++) b.box(.035,.029,.40,-.244,h+.73+i*.086,0,dressed);
      });
    }
    b.at(0,d/2+.15,0,()=>terminal(h+rise+.035,.53));
    // Small projecting sacristy with its own eaves and stone entry steps.
    b.at(4.10,1.65,Math.PI/2,()=>{
      const sw=3.6,sd=3.62,sh=3.51;
      for(const side of [-1,1]) elevation(side*sw/2,0,side*Math.PI/2,sd,sh,0,plaster,[{x:0,y:1.18,w:.77,h:1.58,type:'round'}]);
      elevation(0,sd/2,0,sw,sh,1.12,plaster,[{x:0,y:.13,w:1.09,h:2.26,type:'door'}]);
      ridgeRoof(sw+.29,sd+.31,sh+.02,1.14,slate);
      b.box(1.63,.13,.70,0,.008,sd/2+.23,dressed);
    });
    // The stepped copper cap rises over the inland side of the nave.
    b.at(-2.05,1.85,0,()=>{
      const tw=4.08,th=12.62;
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2,x=Math.sin(a)*tw/2,z=Math.cos(a)*tw/2;
        elevation(x,z,a,tw,th,0,plaster,[{x:0,y:8.12,w:.52,h:1.31,type:'belfry'}]);
        b.at(x,z,a,()=>{
          for(const side of [-1,1]) b.box(.28,4.3,.14,side*(tw/2-.20),th-1.99,.015,dressed);
          clock(11.98,.61,true);
          // The head of the clock breaks upward into the bowed cornice.
          const arch:T.Vector3[]=[];
          for(let i=0;i<=18;i++) {
            const an=Math.PI*i/18;
            arch.push(vec(Math.cos(an)*.88,11.96+Math.sin(an)*.88,.104));
          }
          b.tube(arch,.08,dressed,20);
        });
      }
      for(const [y,size,thickness] of [[10.85,tw+.17,.14],[12.60,tw+.18,.13],[12.75,tw+.32,.12]]) {
        b.box(size,thickness,size,0,y,0,dressed);
      }
      const layers=[
        [2.39,12.78,2.03,13.05],[2.03,13.05,1.78,13.64],[1.78,13.64,1.67,14.01],
        [2.00,14.31,1.60,14.56],[1.60,14.56,1.29,15.15],[1.29,15.15,1.22,15.47],
        [1.53,15.54,.98,15.84],[.98,15.84,.69,16.22],[.69,16.22,.64,16.41],
        [.78,16.52,.45,16.85],[.45,16.85,.23,17.23],[.23,17.23,.075,17.75],
      ];
      b.box(3.40,.33,3.40,0,14.16,0,wood);
      b.box(2.48,.15,2.48,0,15.48,0,wood);
      b.box(1.26,.17,1.26,0,16.45,0,metal);
      for(const [r,y,rt,yt] of layers) hipped(r,y,rt,yt,copper);
      terminal(17.75,.68);
    });
  },upperY);
  function upperBox(lx:number,lz:number,width:number,depth:number,height:number){
    const co=Math.cos(upperAngle),si=Math.sin(upperAngle);
    boxBlock(upperX+lx*co+lz*si,upperY,upperZ-lx*si+lz*co,width,depth,height,upperAngle);
  }
  upperBox(0,.86,w,d+1.72,h+rise);
  upperBox(4.10,1.65,3.62,3.6,4.73);
  upperBox(-2.05,1.85,4.08,4.08,18.44);
  const group=new T.Group();
  group.name='Waterfront and hillside churches';
  b.flush(group);scene.add(group);
  return obstacles;
}
