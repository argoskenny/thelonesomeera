import * as T from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GeometryBatch, seededRandom, vec } from '../../shared/geometry';
import type { Obstacle } from '../../shared/types';

const pathStart=-235, pathEnd=70, benchZ=[10,-17,-46,-78,-121,-166,42];
const waterY=-.86;

/** Lateral origin of the shared asphalt, promenade and planted embankment. */
export function pathX(z:number):number {
  const t=Math.max(0,-z-5);
  return -.86*(t-17*(1-Math.exp(-t/17)));
}
const derivative=(z:number)=>.86*(1-Math.exp(-Math.max(0,-z-5)/17));
const yaw=(z:number)=>Math.atan(derivative(z));
const railingX=(z:number)=>pathX(z)+4.28;

export function riverObstacles():Obstacle[] {
  const stoneSeats:Obstacle[]=[];
  for(const z of benchZ){
    const a=yaw(z),c=Math.cos(a),s=Math.sin(a);
    for(let k=0;k<4;k++){
      const dz=((k+.5)/4-.5)*1.14;
      stoneSeats.push({x:pathX(z)+2.78+s*dz,z:z+c*dz,w:.44*c+.285*s,d:.44*s+.285*c,h:.50});
    }
  }
  // Short rail sections follow the curve without cutting corners off the narrow promenade.
  for(let lo=pathStart;lo<pathEnd;){
    const hi=Math.min(pathEnd,lo+Math.min(2,.43/Math.max(.04,derivative(lo)))),centre=(lo+hi)/2;
    stoneSeats.push({x:railingX(centre),z:centre,w:.21,d:hi-lo+.03,h:.70});
    lo=hi;
  }
  return stoneSeats;
}
function photo(loader:T.TextureLoader,path:string,srgb=true,repeat=true){
  const tex=loader.load(new URL('../assets/'+path,document.baseURI).href);
  tex.anisotropy=6;
  if(repeat)tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;
  if(srgb)tex.colorSpace=T.SRGBColorSpace;
  return tex;
}
// Generate ribbons in longitudinal coordinates so markings and kerbs follow the identical bend.
function band(offsets:number[],from:number,to:number,step:number,height:(x:number,z:number)=>number,meters:number) {
  const coords:number[]=[],uv:number[]=[],lanes:number[]=[],indices:number[]=[];
  const count=Math.ceil((to-from)/step),w=offsets.length;
  let length=0,prevX=pathX(from),prevZ=from;
  for(let j=0;j<=count;j++){
    const z=from+(to-from)*j/count,cx=pathX(z);
    length+=Math.hypot(cx-prevX,z-prevZ);prevX=cx;prevZ=z;
    for(let i=0;i<w;i++){
      const dx=offsets[i],y=height(dx,z);
      coords.push(cx+dx,y,z);uv.push(dx/meters,length/meters);lanes.push(dx,length);
      if(j<count&&i<w-1){const a=j*w+i,b=a+w;indices.push(a,b,a+1,b,b+1,a+1);}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('roadCoord',new T.Float32BufferAttribute(lanes,2));
  g.setIndex(indices);g.computeVertexNormals();return g;
}

const skyAccess=/* glsl */`
float deckBand(float v,float lo,float hi){
  return smoothstep(lo-2.8,lo+1.3,v)*(1.-smoothstep(hi-1.3,hi+2.8,v));
}
float deckCover(vec2 p){
  return max(deckBand(p.y+p.x*.065,-17.5,2.),deckBand(p.y+p.x*.047,7.83,29.83));
}
`;
function roadMaterial(loader:T.TextureLoader){
  const road=new T.MeshStandardMaterial({
    map:photo(loader,'riverbend/river/road-fines.webp'),
    normalMap:photo(loader,'riverbend/river/road-fines-normal.webp',false),normalScale:new T.Vector2(.21,.21),
    color:0xffffff,roughness:.91,
  });
  road.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 roadCoord; varying vec2 vRoad; varying vec2 roadWorld;\n'+shader.vertexShader
      .replace('#include <project_vertex>','#include <project_vertex>\n vRoad=roadCoord;roadWorld=(modelMatrix*vec4(transformed,1.)).xz;');
    shader.fragmentShader='varying vec2 vRoad;varying vec2 roadWorld;\n'+skyAccess+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        float coal=dot(diffuseColor.rgb,vec3(.3,.55,.15));
        vec3 tarmac=vec3(.158,.148,.145)+vec3(.64,.61,.56)*(coal-.16);
        vec2 aa=max(fwidth(vRoad),vec2(.001));
        float left=1.-smoothstep(.045-aa.x,.045+aa.x,abs(vRoad.x+1.995));
        float right=1.-smoothstep(.057-aa.x,.057+aa.x,abs(vRoad.x-1.80));
        float dash=1.-smoothstep(1.10-aa.y,1.10+aa.y,abs(mod(vRoad.y+.74,4.25)-2.125));
        float middle=(1.-smoothstep(.047-aa.x,.047+aa.x,abs(vRoad.x)))*dash;
        float pits=.91+.09*smoothstep(.055,.174,coal);
        diffuseColor.rgb=mix(tarmac,vec3(.85,.84,.80)*pits,clamp(left+right,0.,1.));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.590,.184)*pits,middle);
        diffuseColor.rgb*=1.-.18*deckCover(roadWorld);
      `);
  };
  road.customProgramCacheKey=()=>'riverbend-asphalt-v1';
  return road;
}

function addShrubs(scene:T.Scene,loader:T.TextureLoader,b:GeometryBatch) {
  const map=photo(loader,'riverbend/river/shore-sprays.webp',true,false);
  const leaf=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.39,color:0xe4eacc,emissive:0x11160b});
  const bark=new T.MeshStandardMaterial({color:0x665441,roughness:.94});
  const rnd=seededRandom(93442);
  const clusters=[
    [5.32,9.5,1.0],[5.77,10.55,1.15],[5.72,11.7,1.02],[6.45,9.8,1.08],[6.55,12.0,.86],
    [5.43,13.15,.69],[5.68,7.89,.82],[6.05,7.08,.56],[6.30,14.55,.74],
    [6.41,29.1,.66],[6.88,30.05,.83],[6.64,31.4,.75],
    [6.92,-27.2,.50],[6.34,-28.1,.60],[6.67,-29.7,.58],
    [6.02,-53.1,.68],[6.64,-54.8,.78],[6.32,-76.7,.75],[6.28,-97.2,.69],
    [6.12,-120.4,.60],[6.25,-123.3,.64],[6.74,-155.4,.68],
  ];
  const sprays:T.Matrix4[][]=Array.from({length:6},()=>[]);
  const temp=new T.Object3D(),up=vec(0,1,0),tints:T.Color[][]=Array.from({length:6},()=>[]);
  for(const [offset,z,scale] of clusters){
    const x=pathX(z)+offset,foot=foreshore(offset,z)-.018;
    const branchCount= Math.abs(z-10)<6?21:13;
    for(let j=0;j<branchCount;j++){
      const angle=j*2.39996+rnd()*.42;
      const reach=(.25+.68*rnd())*scale;
      const height=(.62+.76*rnd())*scale;
      const root=vec(x+(rnd()-.5)*.17,foot,z+(rnd()-.5)*.18);
      const knee=root.clone().add(vec(Math.cos(angle)*reach*.43,height*.41,Math.sin(angle)*reach*.43));
      const end=root.clone().add(vec(Math.cos(angle)*reach,height*.83,Math.sin(angle)*reach));
      b.beam(root,knee,.016*scale,.019*scale,bark);
      b.beam(knee,end,.008*scale,.010*scale,bark);
      for(let k=0;k<6;k++){
        const u=.10+.86*rnd(),pivot=k===0?root.clone().lerp(knee,.52+u*.45):knee.clone().lerp(end,u);
        const bearing=angle+(rnd()-.5)*3.5;
        const dir=vec(Math.cos(bearing)*(.24+.62*rnd()),.45+.67*rnd(),Math.sin(bearing)*(.24+.62*rnd())).normalize();
        const twigHeight=(.31+.28*rnd())*scale;
        const slot=Math.floor(rnd()*6);
        temp.position.copy(pivot);
        temp.quaternion.setFromUnitVectors(up,dir);
        temp.rotateY(bearing+rnd()*2.3);
        temp.scale.set(twigHeight*(.71+.32*rnd()),twigHeight,twigHeight);
        temp.updateMatrix();sprays[slot].push(temp.matrix.clone());
        tints[slot].push(new T.Color().setRGB(.68+.26*rnd(),.70+.28*rnd(),.64+.26*rnd()));
      }
    }
  }
  for(let slot=0;slot<6;slot++){
    // Individual leafy twigs have depth and a curved central rib. They point away from woody branches in 3D.
    const g=new T.PlaneGeometry(1,1,3,4);g.translate(0,.5,0);
    const p=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<p.count;i++){
      const xx=p.getX(i),yy=p.getY(i);
      p.setZ(i,(.075*(1-4*xx*xx)+.14*yy*yy)*Math.sin(Math.PI*yy*.63));
      uv.setXY(i,((slot%3)+.004+uv.getX(i)*.992)/3,1-(Math.floor(slot/3)+.004+(1-uv.getY(i))*.992)/2);
    }
    g.computeVertexNormals();
    const mesh=new T.InstancedMesh(g,leaf,sprays[slot].length);
    sprays[slot].forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,tints[slot][i]);});
    mesh.name='Coastal shrub leaflets';mesh.receiveShadow=true;mesh.castShadow=true;scene.add(mesh);
  }
}

function foreshore(offset:number,z:number){
  const wash=.14*Math.sin(z*.36)+.095*Math.sin(z*.83+.36)+.055*Math.sin(z*1.82);
  const d=Math.max(0,offset-4.33);
  return -.075-.188*d-.047*Math.sin(d*.80)+wash*Math.min(.88,d*.42);
}

export function buildRiver(scene:T.Scene):(time:number)=>void {
  const loader=new T.TextureLoader(),rand=seededRandom(8004),batch=new GeometryBatch(),props=new T.Group();
  props.name='Riverside engineering and seats';
  const tex=(name:string,srgb=true)=>photo(loader,'riverbend/river/'+name+'.webp',srgb);
  const agg=tex('aggregate'),aggN=tex('aggregate-normal',false),paverColor=tex('pavers');
  const rust=tex('pipe'),mud=tex('foreshore');
  const stone=new T.MeshStandardMaterial({map:agg,normalMap:aggN,normalScale:new T.Vector2(.43,.43),roughness:.86});
  const grout=new T.MeshStandardMaterial({map:agg,color:0x8d8a79,roughness:.98});
  const pipe=new T.MeshStandardMaterial({map:rust,bumpMap:rust,bumpScale:.012,roughness:.81,metalness:.16});
  const oxidized=new T.MeshStandardMaterial({color:0x855133,roughness:.86,metalness:.10});
  const path=new T.MeshStandardMaterial({map:paverColor,normalMap:tex('pavers-normal',false),normalScale:new T.Vector2(.50,.50),roughness:.92});
  const silt=new T.MeshStandardMaterial({map:mud,bumpMap:mud,bumpScale:.036,roughness:.91});
  const stoneUV=.46,postProfile=[
    [.158,.006],[.173,.019],[.174,.047],[.166,.12],[.165,.433],[.167,.467],
    [.162,.473],[.163,.483],[.180,.488],[.187,.499],[.187,.514],
    [.183,.550],[.169,.595],[.143,.634],[.108,.665],[.055,.683],[0,.688],
  ];
  // Different UV scales preserve a fine aggregate grain on individual precast bollards.
  const postGeometry=new T.LatheGeometry(postProfile.map(([r,y])=>new T.Vector2(r,y)),24);
  const postUv=postGeometry.attributes.uv;
  for(let i=0;i<postUv.count;i++){
    const ring=i%postProfile.length;
    postUv.setXY(i,postUv.getX(i)*2*Math.PI*.168/stoneUV,postProfile[ring][1]/stoneUV);
  }
  const footingGeometry=new T.CylinderGeometry(.21,.221,.030,20);
  const collarGeometry=new T.CylinderGeometry(.053,.055,.049,12);
  const linkGeometry=new T.CylinderGeometry(.041,.045,1,12);
  const uvs=linkGeometry.attributes.uv;
  for(let i=0;i<uvs.count;i++)uvs.setXY(i,uvs.getX(i)*.64,uvs.getY(i)*3.24);
  const postXform:T.Matrix4[]=[],padXform:T.Matrix4[]=[],linkXform:T.Matrix4[]=[],collarXform:T.Matrix4[]=[];
  const ip=new T.Object3D(),up=vec(0,1,0),spacing=1.13;
  let previous:T.Vector3|null=null;
  for(let z=pathStart+.13;z<=pathEnd;){
    const x=railingX(z),base=vec(x,.002,z),current=vec(x,.445,z);
    ip.position.copy(base);ip.rotation.set(0,rand()*Math.PI*2,0);ip.scale.setScalar(1);
    ip.updateMatrix();postXform.push(ip.matrix.clone());
    ip.position.y=.012;ip.updateMatrix();padXform.push(ip.matrix.clone());
    if(previous){
      const run=current.clone().sub(previous),dist=run.length(),angle=new T.Quaternion().setFromUnitVectors(up,run.clone().normalize());
      const centre=previous.clone().lerp(current,.5);
      linkXform.push(new T.Matrix4().compose(centre,angle,vec(1,dist,1)));
      for(const end of [-1,1]){
        const point=centre.clone().addScaledVector(run,end*(.5-.174/dist));
        collarXform.push(new T.Matrix4().compose(point,angle,vec(1,1,1)));
      }
    }
    previous=current;
    z+=spacing/Math.hypot(1,derivative(z));
  }
  function instances(geometry:T.BufferGeometry,material:T.Material,matrices:T.Matrix4[],name:string,cast=true){
    const mesh=new T.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
    mesh.name=name;mesh.castShadow=cast;mesh.receiveShadow=true;props.add(mesh);
  }
  instances(postGeometry,stone,postXform,'Washed aggregate domed bollards');
  instances(footingGeometry,grout,padXform,'Weathering around post bases',false);
  instances(linkGeometry,pipe,linkXform,'Iron guard pipe');
  instances(collarGeometry,oxidized,collarXform,'Patinated pipe sockets',false);
  function surface(geometry:T.BufferGeometry,material:T.Material,name:string){
    const mesh=new T.Mesh(geometry,material);mesh.name=name;mesh.receiveShadow=true;scene.add(mesh);
  }
  surface(band([-2.2,2.2],pathStart,pathEnd,.83,()=>0,3.15),roadMaterial(loader),'Riverside cycle lane');
  surface(band([2.20,4.36],pathStart,pathEnd,.83,()=>.006,1.84),path,'Ochre concrete paver promenade');
  surface(band([4.21,4.52],pathStart,pathEnd,.83,()=>.012,1.2),grout,'Precast riverside plinth');
  const curbTransforms:T.Matrix4[]=[];
  const curbSize=.91;
  for(let z=pathStart;z<pathEnd;){
    const nz=Math.min(pathEnd,z+curbSize/Math.hypot(1,derivative(z)));
    const from=vec(pathX(z)+2.18,.003,z),to=vec(pathX(nz)+2.18,.003,nz),mid=from.clone().lerp(to,.5);
    ip.position.copy(mid);ip.rotation.set(0,yaw(mid.z),0);ip.scale.set(.095,.050,from.distanceTo(to)-.011);ip.updateMatrix();
    curbTransforms.push(ip.matrix.clone());z=nz;
  }
  instances(new T.BoxGeometry(1,1,1),grout,curbTransforms,'Narrow verge edging',false);
  const bankOffsets=Array.from({length:27},(_,i)=>4.34+i*.34);
  surface(band(bankOffsets,pathStart,pathEnd,.62,foreshore,1.90),silt,'Tidal silt, gravels and windfall');
  for(const z of benchZ){
    batch.at(pathX(z)+2.78,z,yaw(z),()=>{
      batch.box(.407,.068,1.03,0,.034,0,grout,.015);
      // Monolithic low stones set lengthwise beside the road, as in the reference.
      const bench=new RoundedBoxGeometry(.44,.452,1.14,2,.018);
      const p=bench.attributes.position,n=bench.attributes.normal,uv=bench.attributes.uv;
      for(let k=0;k<p.count;k++){
        const ax=Math.abs(n.getX(k)),ay=Math.abs(n.getY(k));
        uv.setXY(k,(ax>.6?p.getZ(k):p.getX(k))/stoneUV,(ay>.6?p.getZ(k):p.getY(k))/stoneUV);
      }
      batch.add(bench,stone,0,.274,0);
    });
  }
  const weeds=new T.MeshBasicMaterial({map:photo(loader,'hanami/promenade-sprays.webp',true,false),color:0x93a164,alphaTest:.47,side:T.DoubleSide});
  const tuft:T.Matrix4[]=[];
  for(let j=0;j<1500;j++){
    const z=pathStart+(pathEnd-pathStart)*rand(),kerb=j%3===0?4.35:2.235;
    const size=.039+.105*rand()**2;
    const offset=kerb+(rand()-.5)*.13;
    ip.position.set(pathX(z)+offset,kerb>4?-.032:.005,z);
    ip.rotation.set(0,rand()*Math.PI*2,0);ip.scale.set(size*(1.0+.46*rand()),size,1);ip.updateMatrix();tuft.push(ip.matrix.clone());
  }
  const weedsG=new T.PlaneGeometry(1,1);weedsG.translate(0,.5,0);
  const tu=weedsG.attributes.uv;
  for(let k=0;k<tu.count;k++)tu.setXY(k,(.014+tu.getX(k)*.966)/3,.015+tu.getY(k)*.97);
  instances(weedsG,weeds,tuft,'Grass in joints',false);
  addShrubs(scene,loader,batch);
  batch.flush(props);scene.add(props);
  // The reflector is clipped by the sloped mud flat at the near shore.
  const coords:number[]=[],indices:number[]=[],uv:number[]=[];
  for(let z=-284,j=0;z<=254;z+=2,j++){
    const near=pathX(z)+4.31,far=325;
    coords.push(near,-z,0,far,-z,0);uv.push(0,j,1,j);
    if(j>0){const i=j*2;indices.push(i-2,i,i-1,i,i+1,i-1);}
  }
  const waterGeo=new T.BufferGeometry();
  waterGeo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  waterGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));waterGeo.setIndex(indices);waterGeo.computeVertexNormals();
  const small=matchMedia('(pointer:coarse)').matches;
  const water=new Water(waterGeo,{
    textureWidth:small?384:672,textureHeight:small?256:448,
    waterNormals:photo(loader,'shared/water-normal.jpg',false),waterColor:0x727d79,
    sunDirection:vec(-.32,.87,-.28).normalize(),sunColor:0xdbe3e7,distortionScale:.83,
    fog:true,clipBias:.004,
  });
  water.name='Tidal river and reflected viaducts';water.position.y=waterY;water.rotation.x=-Math.PI/2;
  water.material.uniforms.size.value=5.8;
  water.material.uniforms.wavelets={value:photo(loader,'hallstatt/lake-wavelets.webp',false)};
  water.material.uniforms.tidalMud={value:mud};
  water.material.fragmentShader=water.material.fragmentShader
    .replace('uniform sampler2D normalSampler;','uniform sampler2D normalSampler;uniform sampler2D wavelets;uniform sampler2D tidalMud;\n'+skyAccess)
    .replace('vec4 noise = getNoise( worldPosition.xz * size );','vec4 noise=getNoise((worldPosition.xz+vec2(.018,-.13)*time)*size);')
    .replace('vec3 outgoingLight = albedo;',`
      vec2 river=worldPosition.xz;
      float t=max(0.,-river.y-5.);
      float nearX=-.86*(t-17.*(1.-exp(-t/17.)));
      float offshore=river.x-nearX;
      float shallow=1.-smoothstep(6.55,13.0,offshore);
      float c1=texture2D(wavelets,river*vec2(.11,.24)+vec2(.008,-.030)*time).r-.49;
      float c2=texture2D(wavelets,vec2(river.x*.18+river.y*.023,river.y*.32-river.x*.039)-vec2(.010,.026)*time).r-.49;
      float under=deckCover(river)*.68;
      vec3 bottom=texture2D(tidalMud,river*.51).rgb*vec3(1.21,1.19,1.13);
      vec3 diffuseWater=mix(vec3(.275,.305,.305),bottom,shallow*.50);
      float mirror=mix(.23,.82,pow(1.-theta,1.45));
      vec3 outgoingLight=mix(diffuseWater*(1.-under*.50),reflectionSample*.93+vec3(.018,.020,.022),mirror);
      outgoingLight+=vec3(.085,.097,.103)*(c1*.62+c2*.35)*exp(-distance*.004);
      outgoingLight*=1.-(1.-getShadowMask())*.20;
    `);
  const reflect=water.onBeforeRender.bind(water),pose=new T.Matrix4();
  let last=-Infinity;
  water.onBeforeRender=(...args)=>{
    const camera=args[2],stamp=performance.now();
    if(stamp-last<55||(stamp-last<750&&camera.matrixWorld.equals(pose)))return;
    reflect(...args);pose.copy(camera.matrixWorld);last=stamp;
  };
  scene.add(water);
  return (seconds:number)=>{water.material.uniforms.time.value=seconds*.49;};
}
