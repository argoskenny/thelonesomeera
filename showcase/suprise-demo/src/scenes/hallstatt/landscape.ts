import * as THREE from 'three';
import { noise, smoothstep } from '../../shared/procedural';
import { addWoods } from './landscape-woods';
import { groundY, shoreX, stairRun, stairStartZ, stairWidth, stairX } from './land';

const loader = new THREE.TextureLoader();

function surfaceMap(file: string) {
  const map = loader.load(new URL('../assets/hallstatt/landscape/' + file, document.baseURI).href);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Each lake-facing fold has a wooded toe, projecting rock ribs, and a crest
// hundreds of metres farther back. The photographs describe those surfaces.
function massifPoint(angle: number, v: number) {
  const sn = Math.sin(angle), cs = Math.cos(angle);
  const cove = 56 * Math.sin(3 * angle + .9) + 37 * Math.sin(5 * angle - .6);
  const toe = 323 + cove + 15 * Math.cos(11 * angle);
  const shoulder = 275 + 67 * Math.sin(4 * angle) + 35 * Math.cos(7 * angle);
  const fold = Math.sin(Math.PI * v) * (20 * Math.sin(14 * angle + 3 * v)
    + 9 * Math.cos(25 * angle - 9 * v));
  const r = toe + shoulder * v + fold;
  const northernWall=(.5+.5*Math.cos(angle+.10))**3;
  const inclination = .475 + .032 * Math.cos(2 * angle) + .017 * Math.cos(5 * angle - .83) - .190*northernWall;
  const h = -1.6 + r * Math.tan(inclination * v);
  return [sn * r - 11, h, 21 - cs * r];
}

function addMassifs(scene: THREE.Scene) {
  const width = 108, height = 24;
  ['west', 'north', 'east'].forEach((name, sector) => {
    const pos: number[] = [], tex: number[] = [], idx: number[] = [];
    for (let j = 0; j <= height; j++) {
      for (let i = 0; i <= width; i++) {
        const u = i / width, v = j / height;
        const angle = -Math.PI + (sector + u) * 2 * Math.PI / 3;
        pos.push(...massifPoint(angle, v));
        tex.push(u, v);
        if (i === width || j === height) continue;
        const a = j * (width + 1) + i, b = a + width + 1;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
    g.setIndex(idx);
    const m = new THREE.MeshBasicMaterial({
      map: surfaceMap('massif-' + name + '.webp'), side: THREE.DoubleSide, fog: false, toneMapped: false,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.name = 'Limestone massif · ' + name;
    scene.add(mesh);
  });
}

const localNorth = -150, localSouth = 92, backEdge = 149;
export function woodedShore(z: number) {
  if (z >= localNorth && z <= localSouth) return shoreX(z);
  const edge = z < localNorth ? localNorth : localSouth;
  const distance = z - edge;
  if (z < localNorth) return shoreX(edge) - distance * .88 + 7 * Math.sin(distance * .030);
  return shoreX(edge) + distance * .13 + 8.0 * Math.sin(distance * .028);
}

export function woodedHeight(x: number, z: number) {
  const d = x - woodedShore(z);
  const sampledZ = THREE.MathUtils.clamp(z, localNorth, localSouth);
  const sampledD = Math.min(d, backEdge);
  const atBoundary = groundY(shoreX(sampledZ) + sampledD, sampledZ);
  const beyond = Math.max(0, d - backEdge);
  const extension = beyond * (.65 + .21 * Math.sin(z * .019) + .08 * Math.sin(d * .041));
  const outside = Math.abs(z - sampledZ);
  const outriders = smoothstep(0, 65, outside);
  const shoreSlope = Math.max(0, d) * .94 * (1 + .22 * Math.sin(z * .028))
      + 6 * Math.sin(d * .097 + z * .037) * smoothstep(2, 34, d);
  const ridge=THREE.MathUtils.lerp(atBoundary + extension, shoreSlope, outriders);
  // The northern bank curves into a low alluvial shoulder. The open valley here
  // exposes the far cliff behind the lakeside church.
  if(z < localNorth) {
    const low=1.0+Math.max(0,d)*(.035+.075*smoothstep(120,290,d));
    return THREE.MathUtils.lerp(atBoundary+extension*.19,low,smoothstep(0,37,outside));
  }
  return ridge;
}

function addWoodedSpurs(scene: THREE.Scene) {
  const map = surfaceMap('alpine-woods.webp');
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshBasicMaterial({map, vertexColors:true, side:THREE.DoubleSide, toneMapped:false});
  const localPatch = {z0:localNorth,z1:localSouth,d0:40,d1:backEdge};
  const sections = [
    localPatch, {z0: localNorth, z1: localSouth, d0: backEdge, d1: 390},
    {z0: -395, z1: localNorth, d0: -2, d1: 390},
    {z0: localSouth, z1: 325, d0: -2, d1: 390},
  ];
  for (const patch of sections) {
    const nr = Math.ceil((patch.z1 - patch.z0) / 3.5), nc = Math.ceil((patch.d1 - patch.d0) / 3.5);
    const pos: number[] = [], tex: number[] = [], colors: number[] = [], idx: number[] = [];
    for(let r = 0; r <= nr; r++) {
      const z = THREE.MathUtils.lerp(patch.z0, patch.z1, r / nr);
      for(let c = 0; c <= nc; c++) {
        const d = THREE.MathUtils.lerp(patch.d0, patch.d1, c / nc);
        const x = woodedShore(z) + d;
        const y = woodedHeight(x, z) + (patch === localPatch ? .14 : .015) - 1.35 * (1 - smoothstep(-2, 2, d));
        pos.push(x, y, z);
        tex.push((z+.31*x)/51+.13*Math.sin(x*.027)+.08*Math.sin(z*.019),
          (y+.29*d)/52+.09*Math.cos(z*.028));
        const value = .74 + .25 * noise(x * .015, z * .025) + .08 * noise(x * .06, z * .04);
        colors.push(value, value * 1.03, value * .91);
        if(r < nr && c < nc){
          const a = r * (nc + 1) + c, b = a + nc + 1;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(idx);g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, mat);mesh.name = 'Forested Alpine spur';scene.add(mesh);
  }
}

function addTerraceClimbers(scene:THREE.Scene) {
  const ivy=surfaceMap('mountain-copse.webp');ivy.wrapS=ivy.wrapT=THREE.RepeatWrapping;
  const material=new THREE.MeshLambertMaterial({map:ivy,vertexColors:true,side:THREE.DoubleSide});
  const pos:number[]=[],uv:number[]=[],cl:number[]=[],indices:number[]=[];
  for(const [z0,z1,center] of [[-101,-79,17.2],[-83,-56,18],[-63,-43,16.1],[-38,-15,17.8],[-19,-2,17],[-6,20,17.6],[17,40,16.8],[38,53,18.4]]){
    const rows=Math.ceil((z1-z0)*2),cols=12,base=pos.length/3;
    for(let j=0;j<=rows;j++){
      const v=j/rows,z=z0+(z1-z0)*v;
      const wid=Math.pow(Math.sin(v*Math.PI),.52)*(2.5+noise(z*.27,center)*1.27);
      for(let i=0;i<=cols;i++){
        const u=i/cols,d=THREE.MathUtils.clamp(center+Math.sin(z*.36)*.61+(2*u-1)*wid,14.15,20.86);
        const x=shoreX(z)+d;
        const tuft=.04+.26*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)*noise(z*.8,d*1.6);
        const y=groundY(x,z)+tuft;
        pos.push(x,y,z);uv.push(z/2.75+.08*Math.sin(d),y/2.24);
        const c=.75+noise(z*.37,d*.41)*.22;cl.push(c*.70,c*.83,c*.67);
        if(i<cols&&j<rows){
          const besideSteps=z>=stairStartZ-.45 && z<=stairStartZ+stairRun+.45 && Math.abs(x-stairX(z))<stairWidth*.5+.55;
          if(besideSteps)continue;
          const a=base+j*(cols+1)+i,b=a+cols+1;
          indices.push(a,b,a+1,b,b+1,a+1);
        }
      }
    }
  }
  const g=new THREE.BufferGeometry();g.setIndex(indices);
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.computeVertexNormals();
  const ivyBed=new THREE.Mesh(g,material);ivyBed.name='Climbing ivy on the garden terraces';
  ivyBed.receiveShadow=true;scene.add(ivyBed);
}

function addCloudCeiling(scene: THREE.Scene) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite:false, fog:false, toneMapped:false,
    uniforms: {
      horizon:{value:new THREE.Color(0xd6d9dc)},zenith:{value:new THREE.Color(0xd5d8db)},
    },
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;uniform vec3 horizon,zenith;
      float hash(vec2 p){return fract(sin(dot(p,vec2(135.7,253.3)))*42858.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
      void main(){
        vec3 d=normalize(dir); float h=max(0.,d.y);
        vec2 p=d.xz/(h+.3);
        float cloud=n(p*3.)*.53+n(p*6.7+8.)*.28+n(p*14.5)*.14+n(p*32.)*.05;
        vec3 col=mix(horizon,zenith,h);
        col+=vec3((cloud-.49)*.18)*smoothstep(.42,.77,h);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  const vault = new THREE.Mesh(new THREE.SphereGeometry(1230, 36, 20),material);
  vault.name='Overcast sky above the Salzkammergut';vault.renderOrder=-10;
  scene.add(vault);
}

function addDriftingMist(scene:THREE.Scene) {
  const material = new THREE.ShaderMaterial({
    transparent:true, side:THREE.DoubleSide, depthWrite:false, toneMapped:false,
    uniforms:{clock:{value:0}, air:{value:new THREE.Color(0xe1e4e1)}},
    vertexShader:`attribute float phase; varying vec2 st; varying float offset;
      void main(){st=uv;offset=phase;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;varying float offset;uniform vec3 air;uniform float clock;
      float h(vec2 p){return fract(sin(dot(p,vec2(67.43,287.23)))*41459.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){
        vec2 p=st*vec2(5.4,2.05)+vec2(offset+clock*.017,offset*.17-clock*.002);
        float t=n(p)*.55+n(p*2.1)*.29+n(p*4.5)*.12+n(p*9.6)*.04;
        float shape=max(0.,1.-dot((st-.5)*vec2(2.,2.),(st-.5)*vec2(2.,2.)));
        float a=shape*shape*smoothstep(.34,.71,t)*.205;
        gl_FragColor=vec4(air,a);
        #include <colorspace_fragment>
      }`,
  });
  const pos:number[]=[],uv:number[]=[],phase:number[]=[],idx:number[]=[];
  // Curved banks of cloud hug different physical folds, so they move against the crags.
  const banks=[[-.37,.53,330,94,49],[.06,.48,369,135,48],[-.82,.62,366,78,41],
    [-1.69,.43,335,102,33],[-2.67,.36,361,73,42],[2.30,.47,352,88,42],[1.47,.52,370,124,51]];
  banks.forEach(([bearing,arc,radius,y,h],k)=>{
    const steps=13,base=pos.length/3;
    for(let i=0;i<=steps;i++) {
      const u=i/steps,angle=bearing+(u-.5)*arc;
      const elevation=y+8*Math.sin(u*5.0+k);
      for(const v of [0,1]){
        pos.push(-11+radius*Math.sin(angle),elevation+(v-.5)*h,21-radius*Math.cos(angle));
        uv.push(u,v);phase.push(k*1.39);
      }
      const a=base+i*2;if(i<steps)idx.push(a,a+2,a+1,a+1,a+2,a+3);
    }
  });
  const g=new THREE.BufferGeometry();g.setIndex(idx);
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('phase',new THREE.Float32BufferAttribute(phase,1));
  const mist=new THREE.Mesh(g,material);mist.name='Moving banks of low cloud';
  // Draw with other translucent world geometry after opaque forest and buildings.
  scene.add(mist);
  return (seconds:number)=>{material.uniforms.clock.value=seconds;};
}

export function buildLandscape(scene: THREE.Scene) {
  addCloudCeiling(scene);addMassifs(scene);addWoodedSpurs(scene);addTerraceClimbers(scene);
  addWoods(scene,woodedShore,woodedHeight);
  return addDriftingMist(scene);
}
