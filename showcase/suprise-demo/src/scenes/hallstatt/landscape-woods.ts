import * as THREE from 'three';
import { seededRandom } from '../../shared/geometry';
import { noise, smoothstep } from '../../shared/procedural';
import { groundY, shoreX, stairRun, stairStartZ, stairWidth, stairX } from './land';
import { villageFootprints } from './village';
import { churchyardHeightAt } from './churches';

const lots=villageFootprints();
const touchesHouse=(x:number,z:number,margin:number)=>lots.some(h=>Math.abs(x-h.x)<h.radius+margin && Math.hypot(x-h.x,z-h.z)<h.radius+margin);

const asset = (file:string) => new URL('../assets/'+file,document.baseURI).href;
type Height = (x:number,z:number)=>number;

function woodlandMaterial(map:THREE.Texture) {
  const fogUniforms = THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
  return new THREE.ShaderMaterial({
    uniforms:{...fogUniforms,canopy:{value:map}},fog:true,side:THREE.DoubleSide,toneMapped:false,
    vertexShader:`attribute vec4 root; attribute vec4 species;
      varying vec2 st;varying vec3 tint;
      #include <common>
      #include <fog_pars_vertex>
      void main(){
        vec3 view=normalize(cameraPosition-(root.xyz+vec3(0.,.45*species.x,0.)));
        vec3 right=normalize(vec3(view.z+.0001,0.,-view.x));
        vec3 up=normalize(mix(vec3(0.,1.,0.),normalize(cross(view,right)),.82*smoothstep(.28,.96,view.y)));
        float u=position.x+.5,v=position.y+.5;
        vec3 pos=root.xyz+right*position.x*root.w+up*v*species.x;
        pos+=vec3(view.x,0.,view.z)*root.w*.115*sin(3.14159*u)*sin(3.14159*v);
        st=vec2((mod(species.y,4.)+mix(u,1.-u,species.z))*.25,(1.-floor(species.y/4.)+v)*.5);
        float light=species.w*mix(.69,1.04,smoothstep(.02,.80,v));
        tint=vec3(light*1.03,light*1.015,light*.92);
        vec4 mvPosition=viewMatrix*vec4(pos,1.);gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`uniform sampler2D canopy;varying vec2 st;varying vec3 tint;
      #include <common>
      #include <fog_pars_fragment>
      void main(){vec4 s=texture2D(canopy,st); if(s.a<.37)discard;
        gl_FragColor=vec4(s.rgb*tint,1.);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

function addTreeStands(scene: THREE.Scene, shore:(z:number)=>number, height:Height) {
  const map=new THREE.TextureLoader().load(asset('hanami/promenade-copse.webp'));
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=3;
  const material=woodlandMaterial(map);
  const template=new THREE.PlaneGeometry(1,1,3,3), random=seededRandom(751417);
  interface Chunk {roots:number[]; canopy:number[]; box:THREE.Box3}
  const chunks=new Map<string,Chunk>();
  const point=new THREE.Vector3();
  function recordTree(x:number,y:number,z:number,w:number,h:number,kind:number,flip:number,light:number) {
    const key=Math.floor(x/74)+','+Math.floor(z/82);
    let chunk=chunks.get(key);
    if(!chunk){chunk={roots:[],canopy:[],box:new THREE.Box3()};chunks.set(key,chunk);}
    chunk.roots.push(x,y-.16,z,w);
    chunk.canopy.push(h,kind,flip,light);
    chunk.box.expandByPoint(point.set(x-w*.63,y-.5,z-w*.63));
    chunk.box.expandByPoint(point.set(x+w*.63,y+h+.3,z+w*.63));
  }
  function plant(z:number,d:number) {
    const x=shore(z)+d,y=height(x,z);
    const nearSettlement=z>=-103&&z<=48;
    if(nearSettlement && d<49 && touchesHouse(x,z,2.1))return;
    const variation=noise(x*.038+7,z*.033);
    const spruce=random()<.13+.46*smoothstep(74,200,d)+variation*.08;
    const kind=spruce?7:[0,2,3,5,6][Math.floor(random()*5)];
    const northern=smoothstep(-122,-55,z);
    const h=((spruce?4.7:2.75)+(1.7+2.4*variation)*random())*(.56+.44*northern);
    const w=h*(spruce?.48+random()*.19:.68+random()*.36);
    recordTree(x,y,z,w,h,kind,random()>.5?1:0,.49+.34*random()+.14*variation);
  }
  // The near hillside is a continuous mixed beech and spruce forest. Higher,
  // inaccessible slopes use broader spacing with a photographic forest-floor base.
  for(let z=-335;z<255;z+=4.25) {
    const local=z>=-150&&z<=92;
    let d=local?38.5:3.3;
    while(d<294) {
      const spacing=3.9+1.8*smoothstep(80,210,d);
      const along=z+(random()-.5)*3.9, inland=d+(random()-.5)*spacing*.87;
      const gaps=noise(d*.053,z*.054);
      const northernGap=(1-smoothstep(-130,-65,z))*.26;
      const selective= .55 + .20*gaps + northernGap;
      if(random()>selective)plant(along,inland);
      d+=spacing;
    }
  }
  // Headlands at either end of the built waterfront fold back into woodland.
  for(const [from,to] of [[-151,-105],[49,94]]) {
    for(let z=from;z<to;z+=4.7)for(let d=5;d<45;d+=4.5) {
      if(d<14&&z>-111&&z<58)continue;
      if(random()>(z<0?.81:.53))plant(z+random()*3,d+random()*3);
    }
  }
  // Mature plot trees break the waterfront roofline, with space between their trunks
  // and the doors, stair, and accessible upper church precinct.
  const gardens=[
    [-76.2,5.55,5.7,3.7,3],[-67.65,5.47,6.65,4.05,0],
    [-60.05,9.7,6.75,3.85,3],[-42.55,6.8,6.45,3.78,2],[-59.4,18.5,4.85,3.0,6],
    [-19.5,12.95,4.95,2.45,7],[-9.05,19.18,4.75,3.3,0],
    [4.55,18.45,5.5,3.55,6],[14.75,18.6,4.45,2.75,5],[-74,19.5,5.05,2.9,2],
  ];
  for(const [z,d,h,w,kind] of gardens){
    const x=shoreX(z)+d;
    if(touchesHouse(x,z,.14) || churchyardHeightAt(x,z)!==undefined)continue;
    if(z>stairStartZ-1 && z<stairStartZ+stairRun+1 && Math.abs(x-stairX(z))<stairWidth*.5+1)continue;
    recordTree(x,groundY(x,z)+.03,z,w,h,kind,random()>.5?1:0,.83+.16*random());
  }
  for(const chunk of chunks.values()) {
    const g=new THREE.InstancedBufferGeometry();
    g.setAttribute('position',template.attributes.position);g.index=template.index;
    g.setAttribute('root',new THREE.InstancedBufferAttribute(new Float32Array(chunk.roots),4));
    g.setAttribute('species',new THREE.InstancedBufferAttribute(new Float32Array(chunk.canopy),4));
    g.instanceCount=chunk.roots.length/4;
    g.boundingBox=chunk.box;
    g.boundingSphere=chunk.box.getBoundingSphere(new THREE.Sphere());
    const forest=new THREE.Mesh(g,material);forest.name='Beech and spruce stand';
    scene.add(forest);
  }
}

function addGardenShrubs(scene:THREE.Scene) {
  const random=seededRandom(13111985);
  const patchMap=new THREE.TextureLoader().load(asset('hanami/promenade-thicket.webp'));
  patchMap.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshBasicMaterial({map:patchMap,side:THREE.DoubleSide,alphaTest:.39,vertexColors:true});
  const pos:number[]=[], uv:number[]=[], colors:number[]=[], indices:number[]=[];
  const joints:THREE.Matrix4[]=[],leaves:THREE.Matrix4[]=[],leafTints:THREE.Color[]=[];
  const matrix=new THREE.Matrix4(),quat=new THREE.Quaternion(),euler=new THREE.Euler();
  const origin=new THREE.Vector3(),scale=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  function branch(base:THREE.Vector3,end:THREE.Vector3,r:number) {
    const axis=end.clone().sub(base);
    quat.setFromUnitVectors(up,axis.clone().normalize());
    joints.push(matrix.compose(origin.copy(base).lerp(end,.5),quat,scale.set(r,axis.length(),r)).clone());
  }
  function shrub(z:number,d:number,r:number,leaved:boolean) {
    const x=shoreX(z)+d,y=groundY(x,z)-.065;
    if(touchesHouse(x,z,r*.18) || churchyardHeightAt(x,z)!==undefined)return;
    if(z>=stairStartZ-1 && z<=stairStartZ+stairRun+1 && Math.abs(x-stairX(z))<stairWidth*.5+r)return;
    const kind=random()>.30?3:0,phase=random()*2*Math.PI;
    const breadth=r*(1.52+.22*random()),h=r*(.94+.32*random());
    for(let j=0;j<3;j++){
      const angle=phase+j*Math.PI/3,dx=Math.cos(angle)*breadth/2,dz=Math.sin(angle)*breadth/2;
      const base=pos.length/3,shade=.82+random()*.15;
      pos.push(x-dx,y+h,z-dz,x-dx,y,z-dz,x+dx,y,z+dz,x+dx,y+h,z+dz);
      uv.push((kind+.02)/4,.985,(kind+.02)/4,.008,(kind+.98)/4,.008,(kind+.98)/4,.985);
      colors.push(shade,shade*.98,shade*.80,shade*.61,shade*.64,shade*.49,shade*.61,shade*.64,shade*.49,shade,shade*.98,shade*.80);
      indices.push(base,base+1,base+2,base,base+2,base+3);
    }
    if(!leaved)return;
    const base=new THREE.Vector3(x,y+.04,z);
    // Real branching and blade-shaped leaves at the quay edge withstand side-on inspection.
    for(let i=0;i<7;i++) {
      const a=i*2.399+phase,reach=(.24+.35*random())*r;
      const tip=new THREE.Vector3(x+Math.cos(a)*reach,y+h*(.78+.43*random()),z+Math.sin(a)*reach);
      const bend=base.clone().lerp(tip,.46);bend.x-=Math.cos(a)*r*.10;
      branch(base,bend,.029*r);branch(bend,tip,.017*r);
      for(let j=0;j<11;j++){
        const t=(j+.45)/11,stem=bend.clone().lerp(tip,t);
        const tilt=a+(j%2===0?-1:1)*(.77+.29*random());
        const end=stem.clone().add(new THREE.Vector3(Math.cos(tilt)*r*.15,r*.025,Math.sin(tilt)*r*.15));
        branch(stem,end,.0065*r);
        for(let k=0;k<3;k++){
          const heading=tilt+(k-1)*.67;
          const s=r*(.077+.045*random());
          origin.copy(end);origin.x+=Math.cos(heading)*s*.31;origin.z+=Math.sin(heading)*s*.31;
          quat.setFromEuler(euler.set(-.91+random()*.42,heading,random()*.4,'YXZ'));
          leaves.push(matrix.compose(origin,quat,scale.set(s*.84,s*1.42,s)).clone());
          const value=.83+random()*.36;
          leafTints.push(new THREE.Color().setRGB(value*1.24,value*1.29,value*.68));
        }
      }
    }
  }
  // The first row stays landward of the clear pedestrian strip.
  for(let z=19.5;z<=36;z+=1.1+random()*.82)shrub(z,5.12+random()*.71,.55+random()*.55,true);
  for(const [anchor,direction] of [[-61.4,1],[-44.3,1],[-8.5,-1],[5.4,1],[13.7,-1]]){
    for(let j=0;j<3;j++)shrub(anchor+j*.65*direction,anchor<-40?11.9:16.7,.58+random()*.37,false);
  }
  for(const anchor of [-93,-72,-39,-8,9,38,50]) {
    for(let j=0;j<7;j++) {
      const z=anchor+(random()-.5)*7.1;
      shrub(z,15.1+random()*3.0,.80+random()*1.19,Math.abs(z-20)<23&&j%3===0);
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);
  const shrubs=new THREE.Mesh(g,material);shrubs.name='Hillside and quay hedges';scene.add(shrubs);
  const branches=new THREE.InstancedMesh(new THREE.CylinderGeometry(.65,1,1,5),new THREE.MeshLambertMaterial({color:0x564d30}),joints.length);
  joints.forEach((m,i)=>branches.setMatrixAt(i,m));branches.name='Garden shrub stems';scene.add(branches);
  const leafMap=new THREE.TextureLoader().load(asset('aerie/leaf.png'));
  leafMap.colorSpace=THREE.SRGBColorSpace;
  const blades=new THREE.PlaneGeometry(1,1,2,2),p=blades.getAttribute('position');
  for(let i=0;i<p.count;i++)p.setZ(i,(1-2*Math.abs(p.getX(i)))*.075+.12*p.getY(i)**2);
  blades.computeVertexNormals();
  const leavesMesh=new THREE.InstancedMesh(blades,new THREE.MeshLambertMaterial({
    map:leafMap,alphaTest:.43,side:THREE.DoubleSide,color:0xfff5be,
  }),leaves.length);
  leaves.forEach((m,i)=>{leavesMesh.setMatrixAt(i,m);leavesMesh.setColorAt(i,leafTints[i]);});
  leavesMesh.name='Individual beech and hazel leaves';scene.add(leavesMesh);
}

export function addWoods(scene:THREE.Scene, shore:(z:number)=>number, height:Height) {
  addTreeStands(scene,shore,height);addGardenShrubs(scene);
}
