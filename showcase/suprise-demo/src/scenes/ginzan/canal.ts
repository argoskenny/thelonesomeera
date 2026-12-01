import * as T from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { GeometryBatch, seededRandom, vec } from '../../shared/geometry';
import type { Obstacle, WalkSurface } from '../../shared/types';

const bankY=1.3;
const riverEdge=3;
const walkEdge=7.7;
const zMin=-84, zMax=35;
export const ginzanBridgeCenters=[13,-11,-39,-67] as const;
const bridgeWidths=[2.45,2.16,2.65,2.28];
const bridgeHalf=3.22;
const bridgeFloor=(x:number)=>bankY+.105*Math.max(0,1-(x/bridgeHalf)**2);

function repeatTexture(loader:T.TextureLoader,path:string,color=true){
  const t=loader.load(new URL('../assets/'+path,document.baseURI).href);
  t.wrapS=t.wrapT=T.MirroredRepeatWrapping;
  t.anisotropy=6;
  if(color)t.colorSpace=T.SRGBColorSpace;
  return t;
}

function pavement(pavers:T.Texture,normal:T.Texture,slush:T.Texture,pattern:T.Texture){
  const material=new T.MeshStandardMaterial({
    color:0xf3f2ed,map:pavers,roughness:.62,normalMap:normal,normalScale:new T.Vector2(.62,.62),
  });
  // The cleared path stays wet; granular snow collects along the edges and in hollows.
  material.onBeforeCompile=shader=>{
    shader.uniforms.slushSurface={value:slush};
    shader.uniforms.meltPattern={value:pattern};
    shader.vertexShader='varying vec3 pavingWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n pavingWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='uniform sampler2D slushSurface; uniform sampler2D meltPattern; varying vec3 pavingWorld;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 spot=pavingWorld.xz;
        float bank=abs(spot.x);
        vec2 coarse=texture2D(meltPattern,spot*vec2(.19,.065)).rg;
        vec2 fine=texture2D(meltPattern,spot*vec2(.86,.46)+.24).rg;
        vec3 crystals=texture2D(slushSurface,spot*vec2(.58,.54)+coarse*.11).rgb;
        float railEdge=exp(-max(0.,bank-3.17)*1.32);
        float houseEdge=exp(-max(0.,7.7-bank)*1.94);
        float edge=max(railEdge,houseEdge*.90);
        float coverage=smoothstep(.53,.73,edge*.81+coarse.r*.52+fine.g*.36);
        float ice=smoothstep(.48,.72,coarse.g*.63+fine.r*.37);
        vec3 dirtySnow=mix(crystals,vec3(.81,.82,.83),.20);
        diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.18*ice),dirtySnow,coverage);
      `)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(.66,.19,ice),.79,coverage);')
      .replace('#include <opaque_fragment>',`
        float grazing=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.);
        outgoingLight+=vec3(.13,.14,.145)*(1.-coverage)*ice*(.32+grazing*.68);
        #include <opaque_fragment>
      `);
  };
  material.customProgramCacheKey=()=>'ginzan-melting-pavement-v1';
  return material;
}

type Crest=(t:number)=>{p:T.Vector3;w:number;h:number};
// Thin accumulation wraps onto wood/iron with a soft crest and granular uneven edges.
function windrow(batch:GeometryBatch,material:T.Material,crest:Crest,sections:number,phase:number){
  const pos:number[]=[],uv:number[]=[],ind:number[]=[],colors:number[]=[];
  const profile=[-1,-.77,-.36,.03,.46,.83,1];
  const samples=Array.from({length:sections+1},(_,i)=>crest(i/sections));
  for(let j=0;j<=sections;j++){
    const {p,w,h}=samples[j],before=samples[Math.max(0,j-1)].p,after=samples[Math.min(sections,j+1)].p;
    const dx=after.x-before.x,dz=after.z-before.z,mag=Math.hypot(dx,dz)||1;
    for(let k=0;k<profile.length;k++){
      const a=profile[k],dent=1+.065*Math.sin(j*.83+k*1.47+phase)+.037*Math.sin(j*1.63-k*.71+phase);
      const x=p.x+(dz/mag)*a*w*dent,z=p.z-(dx/mag)*a*w*dent;
      const hump=Math.sqrt(Math.max(0,1-a*a));
      const y=p.y+h*hump*(.91+.09*Math.cos(phase+j*.60+k*.92));
      pos.push(x,y,z);uv.push(x*.68,z*.68);
      const value=.87+.10*hump+.024*Math.sin(phase+j*.42+k*.72);
      colors.push(value*.993,value,value*1.007);
      if(j<sections&&k<profile.length-1){
        const v=j*profile.length+k,n=v+profile.length;
        ind.push(v,n,v+1,v+1,n,n+1);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(ind);g.computeVertexNormals();batch.add(g,material);
}

function horizontalUV(width:number,length:number){
  const g=new T.PlaneGeometry(width,length);
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*width/2.90,uv.getY(i)*length/2.90);
  g.rotateX(-Math.PI/2);
  return g;
}

export function buildCanal(scene:T.Scene){
  const loader=new T.TextureLoader(),batch=new GeometryBatch(),random=seededRandom(59837);
  const root=new T.Group();root.name='Ginzan river, bridges and snow-cleared embankments';scene.add(root);
  const floorMap=repeatTexture(loader,'ginzan/canal/pavers.webp');
  const floorNormal=repeatTexture(loader,'ginzan/canal/pavers-normal.webp',false);
  const slush=repeatTexture(loader,'ginzan/canal/slush.webp');
  const currents=repeatTexture(loader,'ginzan/canal/current.webp');
  const mask=repeatTexture(loader,'ginzan/canal/melt-pattern.webp',false);
  const cedar=repeatTexture(loader,'ginzan/canal/timber.webp');
  const masonry=repeatTexture(loader,'shirasagi/rampart/fieldstone.webp');
  const floor=pavement(floorMap,floorNormal,slush,mask);
  const dam=new T.MeshStandardMaterial({map:masonry,bumpMap:masonry,bumpScale:.095,color:0xc1c1b7,roughness:.94});
  const cap=new T.MeshStandardMaterial({map:floorMap,color:0xbec0be,roughness:.75});
  const timber=new T.MeshStandardMaterial({map:cedar,bumpMap:cedar,bumpScale:.033,color:0xd6ccba,roughness:.60});
  const mossyTimber=new T.MeshStandardMaterial({map:cedar,color:0x9b9985,roughness:.87});
  const iron=new T.MeshStandardMaterial({color:0x383a39,metalness:.42,roughness:.57});
  const bronze=new T.MeshStandardMaterial({color:0x514a3c,metalness:.56,roughness:.47});
  const worn=new T.MeshStandardMaterial({color:0x837c69,metalness:.59,roughness:.41});
  const lampGlass=new T.MeshStandardMaterial({color:0xd2cdc0,emissive:0x887143,emissiveIntensity:.43,metalness:.1,roughness:.34});
  const mantle=new T.MeshBasicMaterial({color:0xffe6b6});
  const crust=repeatTexture(loader,'ginzan/canal/snow-crust.webp');
  const snow=new T.MeshStandardMaterial({map:crust,color:0xfdfefe,vertexColors:true,bumpMap:crust,bumpScale:.031,roughness:.87});
  const capSnow=new T.MeshStandardMaterial({map:crust,color:0xf8fbfc,bumpMap:crust,bumpScale:.008,roughness:.82});
  const surfaces:WalkSurface[]=[],obstacles:Obstacle[]=[];
  const chainSections=new Map<number,{transforms:T.Matrix4[];line:number[]}>();
  const zMid=(zMin+zMax)/2, length=zMax-zMin;
  const Y=vec(0,1,0);
  function blocked(x:number,z:number,w:number,d:number,top:number,min=bankY-.15){
    obstacles.push({x,z,w,d,minY:min,h:top});
  }
  function snowCap(w:number,h:number,d:number,x:number,y:number,z:number){
    const knots=20,positions:number[]=[],uv:number[]=[],indices:number[]=[];
    const phase=(Math.abs(Math.sin(x*5.21+z*2.21))*48);
    // A shallow wind-scoured layer follows the square cornice; its lee edge hangs slightly lower.
    const bands=[{r:1,y:-.27},{r:1.015,y:.045},{r:.82,y:.36},{r:.46,y:.54},{r:.08,y:.56}];
    for(const [row,band] of bands.entries())for(let j=0;j<knots;j++){
      const angle=j*Math.PI*2/knots,c=Math.cos(angle),s=Math.sin(angle);
      const ripple=1+.028*Math.sin(angle*3+phase)+.026*Math.cos(angle*6-phase);
      const dx=Math.sign(c)*Math.abs(c)**.49*w*.50*band.r*ripple;
      const dz=Math.sign(s)*Math.abs(s)**.49*d*.50*band.r*ripple;
      const bend=.10*Math.cos(angle-phase)*band.r+.055*Math.cos(angle*4+phase);
      positions.push(x+dx,y+h*(band.y+bend),z+dz);
      uv.push(.5+dx/w,.5+dz/d);
      if(row===0)continue;
      const hi=row*knots+j,hn=row*knots+(j+1)%knots,lo=hi-knots,ln=hn-knots;
      indices.push(lo,hi,ln,hi,hn,ln);
    }
    const top=positions.length/3;positions.push(x,y+h*.57,z);uv.push(.5,.5);
    for(let j=0;j<knots;j++){const base=(bands.length-1)*knots;indices.push(base+j,top,base+(j+1)%knots);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();batch.add(g,capSnow);
  }

  for(const side of [-1,1]){
    const w=walkEdge-riverEdge,x=side*(walkEdge+riverEdge)/2;
    batch.add(horizontalUV(w,length),floor,x,bankY,zMid);
    surfaces.push({x,z:zMid,w,d:length,y:bankY});
    // Strips of slightly battered masonry continue below the water surface.
    const g=new T.PlaneGeometry(length,2.19,Math.ceil(length/1.15),4);
    const uv=g.attributes.uv,p=g.attributes.position;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*length/3.18,uv.getY(i)*1.14);
    g.rotateY(-side*Math.PI/2);
    for(let i=0;i<p.count;i++){
      const z=p.getZ(i)+zMid,level=(p.getY(i)+1.095)/2.19;
      const joint=.062*Math.sin(z*.91+level*2)+.045*Math.sin(z*2.1-level*4);
      p.setX(i,p.getX(i)+side*(joint-.13*(1-level)));
    }
    g.computeVertexNormals();batch.add(g,dam,side*3.01,.12,zMid);
    batch.box(.31,.19,length,side*3.065,bankY-.07,zMid,cap);
    // Ragged remnants compacted against the underside of the coping interrupt the dark bank edge.
    windrow(batch,snow,t=>{
      const z=zMin+t*length;
      const pocket=T.MathUtils.smoothstep(Math.sin(z*.78+side)+.55*Math.sin(z*2.6),-.71,.42);
      const thick=.019+.14*pocket;
      return {p:vec(side*(2.988+.038*Math.sin(z*1.7)),bankY-.074+.018*Math.sin(z*3.7),z),
        w:thick*(.81+.24*Math.cos(z*2.3)),h:thick*.52};
    },Math.ceil(length*4),2.6*side);
    // Inset drain grates lie below the passing pedestrian's feet on the cleared pavement.
    for(let z=zMin+6+(side>0?5:0);z<zMax-1;z+=12.8){
      const dx=side*(3.89+.10*Math.sin(z));
      batch.box(.33,.032,.60,dx,bankY+.005,z,iron);
      for(let k=0;k<9;k++)batch.box(.275,.015,.027,dx,bankY+.027,z-.239+k*.06,worn);
      for(const s of [-1,1])batch.box(.021,.018,.56,dx+s*.143,bankY+.029,z,bronze);
    }
    // Random-width snow shelf at the river edge, cut through opposite each bridge mouth.
    for(const [i,shelf] of [3.15,7.64].entries()){
      windrow(batch,snow,t=>{
        const z=zMin+t*length;
        let bridgeCut=1;
        for(let k=0;k<ginzanBridgeCenters.length;k++){
          const gap=Math.abs(z-ginzanBridgeCenters[k])-bridgeWidths[k]/2;
          if(i===0)bridgeCut=Math.min(bridgeCut,T.MathUtils.smoothstep(gap,-.10,.66));
        }
        const scale=(i===0?.81:.66)*(.60+.40*Math.sin(z*.80+2.14*side)**2);
        const shape= (.64+.18*Math.sin(z*1.49+side)+.15*Math.sin(z*.40+i*3.7));
        return {p:vec(side*(shelf+.068*Math.sin(z*1.7+side)),bankY-.011,z),
          w:(.12+.31*scale)*Math.max(.015,bridgeCut),h:(.045+.20*shape*scale)*Math.max(.02,bridgeCut)};
      },Math.ceil(length*3.5),i*1.3+side);
    }
  }

  function chainInterval(x:number,z0:number,z1:number,level:number,sag:number,snowy:boolean){
    const dist=z1-z0,count=Math.max(4,Math.round(dist/.078));
    const cell=Math.floor(((z0+z1)/2-zMin)/12),origin=zMin+(cell+.5)*12;
    if(!chainSections.has(origin))chainSections.set(origin,{transforms:[],line:[]});
    const section=chainSections.get(origin)!;
    const center=(t:number)=>vec(x,level-4*sag*t*(1-t),z0+t*dist);
    for(let j=0;j<10;j++){
      const a=center(j/10),c=center((j+1)/10);
      section.line.push(a.x,a.y,a.z-origin,c.x,c.y,c.z-origin);
    }
    for(let i=0;i<count;i++){
      const t=(i+.5)/count,p=center(t);
      const tangent=vec(0,-4*sag*(1-2*t),dist).normalize();
      const rot=new T.Quaternion().setFromUnitVectors(vec(1,0,0),tangent);
      // The oval chain links interlock in alternating planes.
      rot.premultiply(new T.Quaternion().setFromAxisAngle(tangent,(i%2?Math.PI*.50:0)+.12*Math.sin(i*.71)));
      p.z-=origin;
      section.transforms.push(new T.Matrix4().compose(p,rot,vec(.053,.030,.030)));
    }
    if(snowy){
      windrow(batch,snow,t=>{
        const p=center(t);p.y+=.016;
        const d=(.57+.35*Math.sin(t*13+z0*.87)+.10*Math.sin(t*35.6))*
          T.MathUtils.smoothstep(Math.sin(t*17.8+z0*.62),-.91,-.24);
        if(d<.02)p.y-=.020;
        return {p,w:.012+.017*d,h:.006+.021*d};
      },Math.max(10,Math.round(dist*11)),z0*.92);
    }
  }
  function bollard(x:number,z:number){
    const h=.93;
    batch.box(.26,.083,.26,x,bankY+.041,z,iron);
    batch.box(.183,h,.183,x,bankY+h/2,z,iron,.019);
    for(const yy of [.728,.774,.824,.874]){
      batch.box(.217,.021,.217,x,bankY+yy,z,iron);
    }
    batch.box(.237,.054,.237,x,bankY+.928,z,bronze);
    const coat=.90+.12*Math.cos(z*1.33+x);
    snowCap(.253*coat,.049+.011*Math.sin(z*.93),.255*coat,x+.010*Math.sin(z*.71),bankY+.956,z);
  }
  for(const side of [-1,1]){
    const x=side*3.16;
    const breaks=ginzanBridgeCenters.map((z,i)=>[z-bridgeWidths[i]/2-.14,z+bridgeWidths[i]/2+.14]).sort((a,b)=>a[0]-b[0]);
    const ends=[zMin,...breaks.flat(),zMax];
    for(let k=0;k<ends.length;k+=2){
      const lo=ends[k],hi=ends[k+1],n=Math.ceil((hi-lo)/2.15);
      for(let j=0;j<=n;j++){
        const z=lo+(hi-lo)*j/n;
        bollard(x,z);
        if(j===n)break;
        const next=lo+(hi-lo)*(j+1)/n;
        chainInterval(x,z,next,bankY+.729,.172,true);
        chainInterval(x,z,next,bankY+.420,.107,false);
      }
      blocked(x,(lo+hi)/2,.18,hi-lo+.14,bankY+1.0);
    }
  }

  function bridge(z:number,width:number,index:number) {
    const n=34;
    const deck:WalkSurface={x:0,z,w:2*bridgeHalf,d:width,y:bankY,heightAt:x=>bridgeFloor(x)};
    surfaces.push(deck);
    for(let j=0;j<n;j++){
      const xa=-bridgeHalf+j*bridgeHalf*2/n,xb=xa+bridgeHalf*2/n;
      const x=(xa+xb)/2,y=bridgeFloor(x),tilt=Math.atan2(bridgeFloor(xb)-bridgeFloor(xa),xb-xa);
      batch.box(xb-xa-.009,.13,width,x,y-.065,z,j%7===2?mossyTimber:timber,0,new T.Euler(0,0,tilt));
    }
    // Longitudinal stringers, cross beams, end bearing plates and rivet heads.
    for(const s of [-1,1]){
      const railZ=z+s*(width/2-.068);
      for(let j=0;j<8;j++){
        const xa=-bridgeHalf+2*bridgeHalf*j/8,xb=xa+2*bridgeHalf/8;
        batch.beam(vec(xa,bridgeFloor(xa)-.196,railZ),vec(xb,bridgeFloor(xb)-.196,railZ),.26,.20,mossyTimber);
        batch.beam(vec(xa,bridgeFloor(xa)+.151,railZ),vec(xb,bridgeFloor(xb)+.151,railZ),.075,.082,timber);
        batch.beam(vec(xa,bridgeFloor(xa)+.745,railZ),vec(xb,bridgeFloor(xb)+.745,railZ),.075,.087,timber);
        batch.beam(vec(xa,bridgeFloor(xa)+.889,railZ),vec(xb,bridgeFloor(xb)+.889,railZ),.103,.18,timber);
      }
      const bay=1.52;
      for(let j=-2;j<=2;j++){
        const x=j*bay,y=bridgeFloor(x),big=Math.abs(j)===2,post=big?.21:.148;
        batch.box(post,1.02,post,x,y+.45,railZ,timber,.012);
        batch.box(post+.053,.047,post+.053,x,y+.980,railZ,timber);
        snowCap(post+.068,.055,post+.063,x+.007*Math.sin(z+x),y+1.003,railZ);
        batch.box(.188,.185,.034,x,y-.13,railZ+s*.102,iron);
        for(const xx of [-.055,.055])batch.sphere(.022,x+xx,y-.12,railZ+s*.126,worn,vec(1,1,.53));
      }
      const pickets=index===2?31:27;
      for(let j=0;j<pickets;j++){
        const x=-3.02+(j+.5)*6.04/pickets;
        if(Math.abs(x-Math.round(x/bay)*bay)<.105)continue;
        batch.box(.064,.644,.070,x,bridgeFloor(x)+.459,railZ,timber);
      }
      windrow(batch,snow,t=>{
        const x=-bridgeHalf+t*bridgeHalf*2;
        return {p:vec(x,bridgeFloor(x)+.934,railZ),w:.085+.032*(.5+.5*Math.sin(x*4.1+index)),h:.040+.050*(.56+.44*Math.sin(x*2.2+s))};
      },48,z*.15+s);
      // Heavier drift falls inside each balustrade, while the centre remains negotiable.
      windrow(batch,snow,t=>{
        const x=-bridgeHalf+t*bridgeHalf*2;
        return {p:vec(x,bridgeFloor(x)-.008,z+s*(width/2-.17)),w:.147+.081*Math.sin(x*3.2+index)**2,h:.054+.05*Math.cos(x*2.4+s)**2};
      },38,index*1.77+s);
      blocked(0,railZ,bridgeHalf*2,.15,bankY+1.22);
    }
    // Small inset bronze bridge name tablet, readable from the landward end.
    for(const side of [-1,1]){
      const x=side*3.047,y=bridgeFloor(x);
      batch.box(.116,.235,.024,x,y+.710,z+width/2+.036,bronze,.012);
      for(const yy of [-.082,.082])batch.sphere(.012,x,y+.710+yy,z+width/2+.051,worn,vec(1,1,.41));
    }
  }
  ginzanBridgeCenters.forEach((z,i)=>bridge(z,bridgeWidths[i],i));

  function lamp(x:number,z:number,scale:number,twin:boolean){
    batch.at(x,z,0,()=>{
      const ringProfile:[number,number][]=[[.215,0],[.215,.085],[.169,.10],[.158,.17],[.133,.23],[.121,.52],[.094,.568],[.093,.636],[.119,.65],[.083,.722],[.063,.83],[.057,2.31],[.085,2.35],[.088,2.40],[.065,2.45],[.052,2.62]];
      const stem=new T.LatheGeometry(ringProfile.map(([r,y])=>new T.Vector2(r*scale,y*scale)),16);
      batch.add(stem,bronze);
      for(const s of (twin?[-1,1]:[0])){
        const tx=s*.50*scale,ty=2.68*scale;
        if(s) {
          batch.tube([vec(0,2.22*scale,0),vec(s*.23*scale,2.27*scale,0),vec(s*.50*scale,2.48*scale,0),vec(tx,2.65*scale,0)],.031*scale,bronze,12);
          batch.tube([vec(s*.05*scale,2.54*scale,0),vec(s*.22*scale,2.53*scale,0),vec(s*.27*scale,2.41*scale,0)],.022*scale,bronze,7);
        }
        batch.cylinder(.138*scale,.082*scale,.10*scale,tx,ty,0,bronze,8);
        const shape=[new T.Vector2(.090*scale,0),new T.Vector2(.183*scale,.373*scale)];
        const glass=new T.LatheGeometry(shape,4);glass.rotateY(Math.PI/4);
        batch.add(glass,lampGlass,tx,ty+.04*scale,0);
        for(let j=0;j<4;j++){
          const ang=Math.PI/4+j*Math.PI/2,co=Math.cos(ang),si=Math.sin(ang);
          batch.beam(vec(tx+.094*scale*co,ty+.038*scale,.094*scale*si),vec(tx+.184*scale*co,ty+.415*scale,.184*scale*si),.024*scale,.024*scale,bronze);
        }
        batch.cylinder(.225*scale,.186*scale,.045*scale,tx,ty+.428*scale,0,bronze,4,new T.Euler(0,Math.PI/4,0));
        batch.cylinder(.047*scale,.223*scale,.127*scale,tx,ty+.516*scale,0,iron,4,new T.Euler(0,Math.PI/4,0));
        batch.cylinder(.043*scale,.213*scale,.114*scale,tx,ty+.534*scale,0,capSnow,4,new T.Euler(0,Math.PI/4,0));
        batch.sphere(.041*scale,tx,ty+.609*scale,0,bronze);
        // Tiny incandescent burner is discernible from below the frosted lantern.
        batch.sphere(.046*scale,tx,ty+.077*scale,0,mantle,vec(.75,1.15,.75));
      }
    },bankY);
    blocked(x,z,.38*scale,.38*scale,bankY+3.4*scale);
  }
  for(const [i,z] of [30,2,-23,-53,-80].entries())lamp(3.81,z,i===0?.88:1.03,i%3!==2);
  for(const [i,z] of [4,-26,-56,-81].entries())lamp(-3.78,z+(i%2?3.3:0),.92+i%2*.10,i!==2);

  // Two low channel sills interrupt the current, with thin snow on the exposed boulders.
  const rock=new T.MeshStandardMaterial({map:masonry,color:0x93978b,roughness:.83,bumpMap:masonry,bumpScale:.046});
  for(const sill of [-31,-70.5]){
    for(let j=0;j<10;j++){
      if(random()<.20)continue;
      const x=-2.65+j*.58,z=sill+.21*random(),r=.20+.19*random();
      batch.sphere(r,x,-.18+random()*.09,z,rock,vec(1.35,.69,.95));
    }
  }
  for(let j=0;j<52;j++){
    const s=j%2?1:-1,r=.16+random()*.22,x=s*(2.44+random()*.38),z=zMin+random()*length;
    batch.sphere(r,x,-.09-r*.28,z,rock,vec(1.1,.78,1.36));
    if(r>.29&&j%3===0)snowCap(r*1.65,r*.16,r*1.52,x,.075,z);
  }
  batch.flush(root);

  const chainGeo=new T.TorusGeometry(1,.165,3,7);
  const farIron=new T.LineBasicMaterial({color:0x454744});
  for(const [origin,section] of chainSections){
    const chains=new T.InstancedMesh(chainGeo,iron,section.transforms.length);
    section.transforms.forEach((mat,i)=>chains.setMatrixAt(i,mat));
    chains.name='Interlocking iron links';chains.receiveShadow=true;
    const farGeometry=new T.BufferGeometry();
    farGeometry.setAttribute('position',new T.Float32BufferAttribute(section.line,3));
    const detail=new T.LOD();detail.position.z=origin;
    detail.addLevel(chains,0);
    detail.addLevel(new T.LineSegments(farGeometry,farIron),18,.12);
    root.add(detail);
  }
  const reduced=matchMedia('(pointer:coarse)').matches;
  const water=new Water(new T.PlaneGeometry(6.13,length+.5),{
    textureWidth:reduced?320:512,textureHeight:reduced?320:512,
    waterNormals:repeatTexture(loader,'shared/water-normal.jpg',false),waterColor:0x65776e,
    sunDirection:vec(-.44,.89,.18).normalize(),sunColor:0xe4e6e2,distortionScale:1.62,fog:true,clipBias:.003,
  });
  water.name='Ginzan-gawa current';water.rotation.x=-Math.PI/2;water.position.set(0,.006,zMid);
  water.material.uniforms.size.value=9.1;
  water.material.uniforms.currentSurface={value:currents};
  water.material.fragmentShader=water.material.fragmentShader
    .replace('uniform sampler2D normalSampler;','uniform sampler2D normalSampler;uniform sampler2D currentSurface;')
    .replace('vec4 noise = getNoise( worldPosition.xz * size );',
      'vec4 noise=getNoise((worldPosition.xz+vec2(.09*time,-.39*time))*size);')
    .replace('vec3 outgoingLight = albedo;',`
      vec2 river=worldPosition.xz;
      vec2 scroll=vec2(.012,.18)*time;
      vec3 ripple=texture2D(currentSurface,river*vec2(.38,.54)-scroll).rgb;
      vec3 rippleB=texture2D(currentSurface,river*vec2(.62,.49)+vec2(.31,.7)-scroll*.73).rgb;
      float waterLuma=dot(ripple*.68+rippleB*.32,vec3(.299,.587,.114));
      float fineWave=waterLuma-.097;
      float eddy=exp(-abs(river.y+31.)*3.0)+exp(-abs(river.y+70.5)*3.0);
      float froth=smoothstep(.13,.27,waterLuma)*eddy;
      vec3 outgoingLight=mix(albedo,vec3(.19,.21,.20),.21)+vec3(.80,.83,.84)*fineWave+vec3(.31)*froth;
    `);
  // Static snow-covered facades can retain their reflection between camera movements.
  const reflect=water.onBeforeRender.bind(water),lastPose=new T.Matrix4();
  let lastReflect=-Infinity;
  water.onBeforeRender=(...args)=>{
    const camera=args[2],now=performance.now(),delta=now-lastReflect;
    if(delta<65 || (delta<750&&lastPose.equals(camera.matrixWorld)))return;
    reflect(...args);lastPose.copy(camera.matrixWorld);lastReflect=now;
  };
  root.add(water);
  return {surfaces,obstacles,animate:(seconds:number)=>{
    water.material.uniforms.time.value=seconds*.65;
  }};
}
