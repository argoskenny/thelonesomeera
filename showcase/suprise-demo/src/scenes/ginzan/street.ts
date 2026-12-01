import * as T from 'three';
import { GeometryBatch, seededRandom, vec } from '../../shared/geometry';

const basin={x:6.78,z:-18.8}, floor=1.3;
export const streetObstacles=[{x:basin.x,z:basin.z,w:1.42,d:2.2,h:1.83},{x:-7.43,z:19.2,w:1.20,d:3.64,h:6.78}];
export function addStreetDetails(scene:T.Scene){
  const b=new GeometryBatch(),rng=seededRandom(78179);
  const surface=(color:string,roughness=.84)=>new T.MeshStandardMaterial({color,roughness});
  const brass=surface('#8e7d58',.4),timber=surface('#69523d'),pale=surface('#b59c71'),char=surface('#292b2d'),snow=surface('#f3f3f4'),red=surface('#b93735');
  const graniteMap=new T.TextureLoader().load(new URL('../assets/shirasagi/rampart/stair-granite.webp',document.baseURI).href);
  graniteMap.wrapS=graniteMap.wrapT=T.RepeatWrapping;graniteMap.colorSpace=T.SRGBColorSpace;
  const stone=new T.MeshStandardMaterial({map:graniteMap,color:'#9c9e9c',roughness:.83});
  // Weathered service bay attached to the camera-side inn. Boxes, clips and conduits
  // stand proud of the timber, so their depth is still visible when passing beneath the eaves.
  const wallTexture=new T.TextureLoader().load(new URL('../assets/ginzan/inns/cedar.webp',document.baseURI).href);
  wallTexture.wrapS=wallTexture.wrapT=T.MirroredRepeatWrapping;wallTexture.colorSpace=T.SRGBColorSpace;
  const panels=new T.MeshStandardMaterial({map:wallTexture,roughness:.78,color:'#484144',bumpMap:wallTexture,bumpScale:.02});
  const hatchTexture=new T.TextureLoader().load(new URL('../assets/ginzan/service-hatch.webp',document.baseURI).href);
  hatchTexture.colorSpace=T.SRGBColorSpace;
  const hatchMat=new T.MeshStandardMaterial({map:hatchTexture,roughness:.59});
  const tin=surface('#666765',.55), graphite=surface('#313335',.56);
  b.at(-7.48,19.2,Math.PI/2,()=>{
    b.box(3.42,4.65,.96,0,2.325,0,panels);
    for(let j=0;j<=16;j++)b.box(.019,4.65,.04,-1.71+j*.213,2.325,.494,graphite);
    b.box(3.74,.28,1.52,0,4.72,.16,panels);
    b.box(3.77,.075,1.55,0,4.89,.16,tin);
    b.box(3.78,.045,.126,0,4.94,.84,snow,.012);
    b.box(.57,.91,.29,-.63,1.66,.63,tin,.018);
    b.plane(.52,.85,-.63,1.66,.78,hatchMat);
    // The upstream-facing hatch and louvres read from the street entrance.
    b.box(.19,.88,.63,-1.797,1.82,.13,tin,.014);
    b.plane(.56,.81,-1.90,1.82,.13,hatchMat,-Math.PI/2);
    for(let j=0;j<6;j++)b.box(.025,.018,.39,-1.907,1.49+j*.038,.13,graphite);
    b.box(.17,.28,.41,-1.79,3.05,.17,tin,.012);
    for(const z of [-.19,.45]){
      b.cylinder(.027,.027,2.71,-1.75,2.72,z,graphite,12);
      b.cylinder(.032,.032,.025,-1.75,3.53,z,tin,12);
    }
    b.box(.42,.32,.25,-.84,2.84,.63,tin,.011);
    for(const x of [-1.23,.89]){
      b.cylinder(.045,.045,3.92,x,2.13,.57,graphite,14);
      for(const y of [.59,1.52,2.78,3.65])b.cylinder(.052,.052,.028,x,y,.57,tin,14);
      b.tube([vec(x,4.07,.57),vec(x,4.18,.60),vec(x+.13,4.32,.76),vec(x+.15,4.48,.80)],.044,char);
    }
    for(let j=0;j<4;j++)
      b.tube([vec(-.91+.04*j,2.71,.65),vec(-1.08+.04*j,2.36-.035*j,.74),vec(-.87+.04*j,2.20,.64),vec(-.59+.036*j,2.22,.61),vec(-.53+.035*j,2.09,.61)],.009,graphite,10);
    for(const x of [-.82,-.43])b.box(.024,.031,.014,x,2.026,.79,char,.006);
  },floor);
  for(const [x,z] of [[-3.72,2.7],[-3.68,-4.7],[-7.05,-1],[5.9,-59]]){
    b.at(x,z,.11,()=>{
      b.box(.35,.048,.35,0,.024,0,char,.016);
      b.cylinder(.035,.127,.43,0,.256,0,red,20);
      b.cylinder(.079,.096,.078,0,.225,0,snow,20);
      b.cylinder(.043,.060,.078,0,.386,0,snow,20);
      b.cylinder(.036,.044,.027,0,.48,0,red,18);
    },floor);
  }
  b.at(basin.x,basin.z,0,()=>{
    b.box(1.36,.25,2.13,0,.125,0,stone,.035);
    for(const sign of [-1,1]){
      b.box(.14,.22,2.13,sign*.609,.33,0,stone,.025);b.box(1.12,.22,.15,0,.33,sign*.994,stone,.025);
      b.box(.142,.033,2.02,sign*.612,.45,0,snow,.015);
    }
    const pool=surface('#526762',.13);b.box(1.09,.013,1.85,0,.339,0,pool);
    b.box(.21,.89,.24,.37,.84,-.8,timber,.02);
    b.cylinder(.055,.056,.43,.37,1.16,-.59,brass,20,new T.Euler(Math.PI/2,0,0));
    b.cylinder(.018,.021,.817,.37,.75,-.39,new T.MeshStandardMaterial({color:'#c9dcdb',transparent:true,opacity:.63,roughness:.17}),8);
    b.beam(vec(-.48,.52,.50),vec(.43,.52,.63),.041,.035,pale);b.cylinder(.085,.073,.07,.44,.54,.63,pale,20);
    for(let i=0;i<3;i++)b.box(.15,.078,.86,-.25+i*.162,.51,-.55,timber,.012);
  },floor);
  for(const [x,z] of [[-7.04,18.2],[-7.05,6.4],[7.11,-6.1],[6.98,-43.8],[-6.92,-33.6]]){
    b.at(x,z,rng()*.3,()=>{
      b.cylinder(.23,.16,.38,0,.19,0,timber,16);
      b.cylinder(.214,.21,.029,0,.28,0,char,16);b.sphere(.204,0,.379,0,snow,vec(1,.21,1));
      for(let i=0;i<9;i++){
        const dx=(rng()-.5)*.46,dz=(rng()-.5)*.43,h=.5+rng()*.53;
        b.tube([vec(dx*.16,.37,dz*.2),vec(dx*.56,h*.84,dz*.68),vec(dx,h,dz)],.007,timber,6);
        for(let j=0;j<3;j++){const y=h-.065*j;b.beam(vec(dx*.8,y-.055,dz*.8),vec(dx+.05*(j%2?1:-1),y+.06,dz+.048),.007,.006,timber);}
      }
    },floor);
  }
  b.flush(scene);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d')!;
  for(let i=0;i<74;i++){
    const a=rng()*Math.PI*2,r=Math.pow(rng(),.75)*33,x=64+r*Math.cos(a),y=64+r*Math.sin(a);
    const g=ctx.createRadialGradient(x,y,0,x,y,12+rng()*16);
    g.addColorStop(0,'rgba(245,249,249,.17)');g.addColorStop(1,'rgba(245,249,249,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const sources=[basin,{x:2.44,z:9},{x:-2.31,z:-28}];
  const wisps=sources.flatMap((s,k)=>Array.from({length:7},(_,i)=>{
    const mat=new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,color:0xf7f9ff});
    const sp=new T.Sprite(mat);scene.add(sp);return {sp,s,k,phase:i/7,spin:rng()*6.28};
  }));
  return (time:number)=>{for(const {sp,s,k,phase,spin} of wisps){
    const t=(time*.125+phase)%1,size=(k===0?.40:.66)+t*1.25;
    sp.position.set(s.x+t*.33+Math.sin(spin+t*5)*.12,(k===0?1.66:.26)+t*(k===0?1.65:1.42),s.z+t*.35);
    sp.scale.set(size,size*.88,1);sp.material.rotation=spin+t*.65;sp.material.opacity=(k===0?.29:.19)*Math.sin(t*Math.PI);
  }};
}
