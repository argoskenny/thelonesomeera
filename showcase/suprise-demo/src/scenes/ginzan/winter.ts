import * as T from 'three';
import { noise, smoothstep } from '../../shared/procedural';
import { seededRandom } from '../../shared/geometry';

const loader = new T.TextureLoader();
function map(name: string, repeat=false) {
  const image=loader.load(new URL('../assets/ginzan/winter/'+name+'.webp',document.baseURI).href);
  image.colorSpace=T.SRGBColorSpace;
  if(repeat) image.wrapS=image.wrapT=T.RepeatWrapping;
  image.anisotropy=4;
  return image;
}

function snowHeight(x:number,z:number) {
  const side=Math.max(0,Math.abs(x)-23.2-(z< -55?2.3*Math.sin(z*.054):0));
  const north=Math.max(0,-z-85.5);
  const south=Math.max(0,z-34.8);
  const d=Math.hypot(side*.94,north*.92+south*.78);
  const broad=noise(x*.013+8,z*.013-3);
  const shoulder=(1-Math.exp(-d*.016))*(43+25*broad);
  const ribs=(noise(x*.047+2,z*.039)-.48)*10+(noise(x*.099,z*.089)-.50)*3.2;
  const steepBank=3.2*smoothstep(5,20,north)+2.4*smoothstep(16,27,north);
  const farRidge=19*smoothstep(65,174,d)*(.38+.62*noise(x*.025,z*.028));
  const fracture=north-4+.135*x+1.65*Math.sin(x*.22)+1.1*Math.cos(x*.31+z*.11);
  const ledge=(smoothstep(4,5.8,fracture)-smoothstep(7.5,13,fracture))*1.74
    +(smoothstep(14,15.3,fracture)-smoothstep(18,24,fracture))*2.30
    +(smoothstep(26,27.6,fracture)-smoothstep(31,36,fracture))*1.45;
  const channelMouth=Math.max(0,-83.96-z,z-34.96);
  const lowIce=(1-smoothstep(.0,3.4,channelMouth))*(1-smoothstep(2.22,3.03,Math.abs(x)));
  return 1.25-1.255*lowIce+shoulder+smoothstep(2,24,d)*ribs+steepBank+farRidge+ledge*(1-smoothstep(18,32,Math.abs(x)));
}

function addSnowGround(scene:T.Scene) {
  const powder=map('powder',true);
  const mat=new T.MeshStandardMaterial({map:powder,color:0xd4d9df,roughness:.94,
    vertexColors:true, bumpMap:powder,bumpScale:.024});
  // The cliff is a part of the ground mesh itself. A local projection preserves
  // the rock strata across steep folds without a second intersecting surface.
  const headwall=map('headwall');
  mat.onBeforeCompile=shader=>{
    shader.uniforms.bluff={value:headwall};
    shader.vertexShader='varying vec3 bankPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n bankPoint=position;');
    shader.fragmentShader='uniform sampler2D bluff;varying vec3 bankPoint;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`#include <map_fragment>
        vec2 bankUV=vec2(bankPoint.x/64.+.5,(-87.8-bankPoint.z+.09*bankPoint.x+.53*sin(bankPoint.x*.21))/43.5);
        float area=smoothstep(0.,.15,bankUV.x)*(1.-smoothstep(.85,1.,bankUV.x));
        area*=smoothstep(.02,.18,bankUV.y)*(1.-smoothstep(.79,.99,bankUV.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(bluff,bankUV).rgb*.87,area);
      `);
  };
  const axis=(sections:number[][])=>{
    const values:number[]=[];
    for (const [start,end,step] of sections){
      const count=Math.ceil((end-start)/step);
      for(let i=0;i<count;i++)values.push(T.MathUtils.lerp(start,end,i/count));
    }
    values.push(sections[sections.length-1][1]);return values;
  };
  const xs=axis([[-345,-32,3.8],[-32,-7.68,.92],[-7.68,7.68,.88],[7.68,32,.92],[32,345,3.8]]);
  const zs=axis([[-380,-148,3.8],[-148,-83.96,.88],[-83.96,34.96,2.15],[34.96,300,3.8]]);
  const pos:number[]=[],cl:number[]=[],uv:number[]=[],idx:number[]=[];
  for(let j=0;j<zs.length;j++)for(let i=0;i<xs.length;i++){
    const x=xs[i],z=zs[j],y=snowHeight(x,z);
    pos.push(x,y,z);uv.push((x+.23*y)/2.9,z/3.1);
    const powderLight=.87+.09*noise(x*.095,z*.086)+.06*noise(x*.028,z*.030);
    cl.push(powderLight*.99,powderLight,powderLight*1.015);
    if(i+1===xs.length||j+1===zs.length)continue;
    if(x>=-7.68&&x<7.68&&z>=-83.96&&z<34.96)continue;
    const a=j*xs.length+i,b=a+xs.length;idx.push(a,b,a+1,b,b+1,a+1);
  }
  const g=new T.BufferGeometry();g.setIndex(idx);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(cl,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;mesh.name='Unbroken valley snowpack and gorge bluff';scene.add(mesh);
}

function addMountainBowl(scene:T.Scene) {
  // A photographic slope is projected onto each receding mountain face. Its toe
  // and crest remain a few hundred metres apart as the viewer flies over town.
  const columns=96,rows=23;
  for(let section=0;section<3;section++) {
    const pos:number[]=[],uv:number[]=[],idx:number[]=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
      const u=i/columns,v=j/rows,a=(section+u)*Math.PI*2/3-Math.PI;
      const toe=196+21*Math.sin(3*a-.4)+14*Math.sin(7*a+2.0);
      const depth=216+38*Math.cos(4*a+.8)+19*Math.sin(9*a);
      const grooved=13*Math.sin(13*a+6*v)+8*Math.cos(15*a-5*v);
      const r=toe+v*depth+Math.sin(v*Math.PI)*grooved;
      const height=-.9+r*Math.tan(v*(.428+.020*Math.sin(2*a)+.022*Math.cos(5*a)));
      pos.push(Math.sin(a)*r,height,-20-Math.cos(a)*r);uv.push(u,v);
      if(i<columns&&j<rows){
        const n=j*(columns+1)+i,b=n+columns+1;idx.push(n,n+1,b,n+1,b+1,b);
      }
    }
    const g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const mat=new T.MeshBasicMaterial({map:map('ridge-'+section),side:T.DoubleSide,toneMapped:false,fog:false});
    const mesh=new T.Mesh(g,mat);mesh.name='Mountain forests across the gorge';scene.add(mesh);
  }
  const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,toneMapped:false,
    uniforms:{horizon:{value:new T.Color(0xe8eaec)}, zenith:{value:new T.Color(0xdce0e5)}},
    vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;uniform vec3 horizon,zenith;
      float h(vec2 p){return fract(sin(dot(p,vec2(147.3,227.2)))*42758.2);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){
        vec3 ray=normalize(dir);float altitude=max(ray.y,0.);vec2 c=ray.xz/(altitude+.26);
        float cloud=n(c*3.0)*.62+n(c*6.9+6.)*.28+n(c*17.3)*.10;
        vec3 grey=mix(horizon,zenith,smoothstep(.43,.98,altitude));
        grey+=vec3((cloud-.5)*.075*smoothstep(.38,.8,altitude));
        gl_FragColor=vec4(grey,1.);
        #include <colorspace_fragment>
      }`});
  const sky=new T.Mesh(new T.SphereGeometry(960,32,17),skyMat);
  sky.name='Overcast snow sky';sky.renderOrder=-5;scene.add(sky);
}

function addRockShelves(scene:T.Scene) {
  const rng=seededRandom(5419),rockMap=map('gorge-strata');
  const rock=new T.MeshStandardMaterial({color:0x9b9a99,roughness:.93,map:rockMap,flatShading:false});
  const powder=new T.MeshStandardMaterial({color:0xdde1e3,roughness:.88});
  const geoms=[0,1,2].map(variant=>{
    const g=new T.SphereGeometry(1,15,9),p=g.getAttribute('position');
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const facet=1+.12*Math.sin(x*9+z*8+variant)+.065*Math.cos(y*13+z*5);
      const squish=Math.sign(y)*Math.pow(Math.abs(y),.54);
      p.setXYZ(i,x*facet,squish*(.95+.08*Math.sin(x*12.+variant)),z*facet);
    }
    g.computeVertexNormals();return g;
  });
  const rocks:T.Matrix4[][]=[[],[],[]],caps:T.Matrix4[][]=[[],[],[]];
  const dummy=new T.Object3D();
  function place(x:number,z:number,r:number,h:number,angle:number) {
    const y=snowHeight(x,z),variant=Math.floor(rng()*3);
    dummy.position.set(x,y+.07,z);dummy.rotation.set((rng()-.5)*.14,angle,(rng()-.5)*.12);
    const depth=r*(.43+.30*rng());
    dummy.scale.set(r,h,depth);dummy.updateMatrix();rocks[variant].push(dummy.matrix.clone());
    dummy.position.y+=h*.70;
    dummy.scale.set(r*(.96+.065*rng()),h*.42+.12,depth*.97);
    dummy.updateMatrix();caps[variant].push(dummy.matrix.clone());
  }
  // Free erratics at the foot of the bluff have tumbled out of its rock seams.
  for(const [x,z,r,h,angle] of [[-13,-94,1.65,.51,-.8],[8.1,-99.2,1.36,.78,.45],
    [-9.3,-105.6,1.57,.61,-1.36],[15.6,-99.1,1.9,.74,.19],[-2.8,-93.8,.69,.32,.84]])
    place(x,z,r,h,angle);
  for(let i=0;i<145;i++){
    const x=(rng()>.5?1:-1)*(23.6+rng()*62),z=-154+rng()*241;
    place(x,z,.52+rng()*2.35,.44+rng()*1.32,rng()*Math.PI);
  }
  for(let i=0;i<3;i++){
    const bodies=new T.InstancedMesh(geoms[i],rock,rocks[i].length);
    const snowcaps=new T.InstancedMesh(geoms[(i+1)%3],powder,caps[i].length);
    rocks[i].forEach((m,j)=>bodies.setMatrixAt(j,m)); caps[i].forEach((m,j)=>snowcaps.setMatrixAt(j,m));
    bodies.receiveShadow=snowcaps.receiveShadow=true;
    bodies.name='Exposed river slate';snowcaps.name='Accumulated snow on the rock ledges';
    scene.add(bodies,snowcaps);
  }
}

function addTrees(scene:T.Scene) {
  const treeMap=map('snow-trees');
  const material=new T.ShaderMaterial({side:T.DoubleSide,fog:true,toneMapped:false,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),tree:{value:treeMap}},
    vertexShader:`attribute vec4 root;attribute vec4 crown; varying vec2 st;varying float lightness;
      #include <common>
      #include <fog_pars_vertex>
      void main(){
        vec3 base=root.xyz;float w=root.w,h=crown.x;
        vec3 toEye=normalize(cameraPosition-(base+vec3(0.,h*.48,0.)));
        vec3 right=normalize(vec3(toEye.z+.00005,0.,-toEye.x));
        vec3 up=normalize(mix(vec3(0,1,0),normalize(cross(toEye,right)),smoothstep(.32,.97,toEye.y)*.85));
        float u=position.x+.5,v=position.y+.5;
        vec3 world=base+right*(position.x*w)+up*v*h;
        world+=vec3(toEye.x,0.,toEye.z)*(.105*w*sin(3.14159*u)*sin(3.14159*v));
        st=vec2((mod(crown.y,3.)+mix(u,1.-u,crown.z))/3.,(v+1.-floor(crown.y/3.))*.5);
        lightness=crown.w*mix(.73,1.04,smoothstep(0.,.82,v));
        vec4 mvPosition=viewMatrix*vec4(world,1.);gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`uniform sampler2D tree;varying vec2 st;varying float lightness;
      #include <common>
      #include <fog_pars_fragment>
      void main(){
        vec4 c=texture2D(tree,st);if(c.a<.34) discard;
        gl_FragColor=vec4(c.rgb*lightness,1.);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`});
  const template=new T.PlaneGeometry(1,1,3,4),rng=seededRandom(8854);
  type Stand={roots:number[];crowns:number[];box:T.Box3};
  const stands=new Map<string,Stand>(),p=new T.Vector3();
  function plant(x:number,z:number,kind:number,height:number,treeWidth:number) {
    const y=snowHeight(x,z)-.14,key=Math.floor(x/82)+','+Math.floor(z/82);
    let stand=stands.get(key);
    if(!stand){stand={roots:[],crowns:[],box:new T.Box3()};stands.set(key,stand);}
    const h=height*(kind===2||kind===4?1.13:1);
    stand.roots.push(x,y,z,treeWidth);
    stand.crowns.push(h,kind,rng()>.5?1:0,.86+rng()*.23);
    stand.box.expandByPoint(p.set(x-treeWidth*.6,y-.09,z-treeWidth*.6));
    stand.box.expandByPoint(p.set(x+treeWidth*.6,y+h+.20,z+treeWidth*.6));
  }
  for(let zi=-246;zi<=171;zi+=5.15) for(let xi=-170;xi<=170;xi+=5.15){
    const x=xi+(rng()-.5)*4.9,z=zi+(rng()-.5)*4.9;
    const town=z> -88.8 && z<38.2;
    if(town && Math.abs(x)<25.1)continue;
    // The rock terraces at the mouth of the gorge remain visible between trees.
    if(Math.abs(x)<17&&z> -112&&z< -87)continue;
    const pocket=noise(x*.039,z*.044);
    if(rng()<.17+.29*pocket)continue;
    const t=rng(),kind=t<.39?0:t<.56?5:t<.69?1:t<.82?2:t<.91?4:3;
    const h=(kind===0?10.8:kind===5?8.1:kind===3?4.3:7.3)+
      rng()*(kind===3?3.6:6.4)+2.3*noise(x*.023,z*.033);
    // The transparent cells have real photographic aspect (the cedar is narrow
    // inside its square), so all cells are instanced on near-square curved cards.
    plant(x,z,kind,h,h*(.91+.23*rng()));
  }
  for(const [x,z,s,k] of [[-28,17,14,0],[29,7,15,5],[25,-21,12,2],[-29,-35,13,1],[-20,-91,12,4],[20,-91,11,3],[-13,-113,11,5],[8,-118,15,0]]){
    plant(x,z,k,s,s);
  }
  for(const stand of stands.values()){
    const g=new T.InstancedBufferGeometry();g.setAttribute('position',template.attributes.position);
    g.index=template.index;g.setAttribute('root',new T.InstancedBufferAttribute(new Float32Array(stand.roots),4));
    g.setAttribute('crown',new T.InstancedBufferAttribute(new Float32Array(stand.crowns),4));g.instanceCount=stand.roots.length/4;
    g.boundingBox=stand.box;g.boundingSphere=stand.box.getBoundingSphere(new T.Sphere());
    const mesh=new T.Mesh(g,material);mesh.name='Snow-laden sugi, fir and deciduous trees';scene.add(mesh);
  }
}

function addValleyMist(scene:T.Scene) {
  const material=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{clock:{value:0},air:{value:new T.Color(0xe3e5e7)}},
    vertexShader:`attribute float seed;varying vec2 st;varying float phase;
      void main(){st=uv;phase=seed;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 air;uniform float clock;varying vec2 st;varying float phase;
      float hash(vec2 p){return fract(sin(dot(p,vec2(79.7,285.3)))*43571.4);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        vec2 p=st*vec2(4.8,2.)+vec2(clock*.014+phase,-clock*.002+phase*2.);
        float cloud=n(p)*.59+n(p*2.19)*.29+n(p*4.58)*.12;
        vec2 c=(st-.5)*2.;float edge=max(0.,1.-dot(c,c));
        gl_FragColor=vec4(air,edge*edge*smoothstep(.21,.68,cloud)*.26);
        #include <colorspace_fragment>
      }`});
  const p:number[]=[],uv:number[]=[],ph:number[]=[],idx:number[]=[];
  const banks=[
    [3,15,-111,103,18,.13],[-9,35,-153,93,22,-.12],[-56,28,-49,87,18,1.12],
    [63,34,-25,84,19,-1.22],[4,18,80,102,19,.14],[-49,28,32,72,18,.97],
  ];
  banks.forEach(([x,y,z,w,h,angle],k)=>{
    const columns=12,base=p.length/3;
    for(let i=0;i<=columns;i++){
      const u=i/columns,d=(u-.5)*w;
      for(const v of [0,1]){
        p.push(x+Math.cos(angle)*d,y+.09*d*Math.sin(u*3.2+k)+(v-.5)*h,z+Math.sin(angle)*d+4*Math.sin(u*Math.PI));
        uv.push(u,v);ph.push(k*1.73);
      }
      const a=base+i*2;if(i<columns)idx.push(a,a+2,a+1,a+1,a+2,a+3);
    }
  });
  const geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('seed',new T.Float32BufferAttribute(ph,1));
  const mist=new T.Mesh(geo,material);mist.name='Spindrift among the cedar stands';scene.add(mist);
  return (t:number)=>{material.uniforms.clock.value=t;};
}

function snowFall(scene:T.Scene,band:'close'|'street'|'valley') {
  const near=band!=='valley',close=band==='close';
  const n=close?1860:near?12200:23900;
  const rng=seededRandom(close?13719:near?16654:22571);
  const seeds=new Float32Array(n*3),motion=new Float32Array(n*4);
  for(let i=0;i<n;i++){
    seeds.set([rng(),rng(),rng()],i*3);
    // A small minority of irregular aggregations catch the eye near the lens.
    const size=close?.0020+.0079*Math.pow(rng(),1.65):near?.0082+.025*Math.pow(rng(),1.9):.024+.044*Math.pow(rng(),1.9);
    motion.set([size,.71+1.17*rng(),rng()*6.28,rng()],i*4);
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(seeds,3));
  geometry.setAttribute('motion',new T.BufferAttribute(motion,4));
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{clock:{value:0},volume:{value:close?new T.Vector3(5.8,5.8,5.8):near?new T.Vector3(18,14,18):new T.Vector3(63,34,63)},
      around:{value:new T.Vector3()},screenHeight:{value:720},foreground:{value:near?1:0}},
    vertexShader:`uniform float clock,screenHeight,foreground;uniform vec3 around,volume;attribute vec4 motion;
      varying float alpha,phase,spin,blur,tone;
      void main(){
        phase=motion.z;float variant=motion.w;
        float t=clock*(.72+.40*variant),fall=motion.y;
        float gust=sin(clock*.22+position.z*5.)*.19;
        vec3 drift=vec3(t*(.26+variant*.29)+sin(t*(.80+variant)+phase)*(.15+.18*variant)+gust,
          -clock*fall,
          t*(.11+.09*variant)+cos(t*1.17+phase)*(.11+.11*variant));
        vec3 local=mod(position*volume+drift-around+volume*.5,volume)-volume*.5;
        vec3 p=around+local;
        vec4 mv=viewMatrix*vec4(p,1.);float depth=-mv.z;
        float focal=screenHeight*projectionMatrix[1][1]*.5;
        float px=focal*motion.x/max(.22,depth);
        blur=foreground*(1.-smoothstep(.70,2.80,depth))*.96;
        spin=phase+sin(t*(.82+variant)*.83+phase)*1.2;
        gl_PointSize=clamp(max(1.55,px)*(1.+blur*.80),1.55,18.);
        gl_Position=projectionMatrix*mv;
        float threshold=mix(0.35,0.58,foreground);
        float visible=smoothstep(.17,threshold,depth)*(1.-smoothstep(.84,1.0,length(local.xz/(volume.x*.50))));
        visible*=1.-smoothstep(.77,1.,abs(local.y)/(volume.y*.50));
        // Flakes settle at grade and stay outside the covered ryokan galleries.
        float lane=smoothstep(2.75,3.4,abs(p.x));
        visible*=smoothstep(mix(-.03,1.23,lane),mix(.09,1.45,lane),p.y);
        float inside=step(7.66,abs(p.x))*(1.-step(24.4,abs(p.x)))*step(-83.,p.z)*(1.-step(33.,p.z));
        visible*=1.-inside*(1.-smoothstep(8.5,12.,p.y));
        alpha=visible*mix(.44,1.,variant)*mix(.86,1.0,foreground)*(1.-blur*.30);
        tone=mix(.54,.995,smoothstep(.04,.76,variant));
      }`,
    fragmentShader:`varying float alpha,phase,spin,blur,tone;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        mat2 rot=mat2(cos(spin),-sin(spin),sin(spin),cos(spin));p=rot*p;
        p.x*=1.12+.29*sin(phase);
        float theta=atan(p.y,p.x);
        float rim=.86+.085*sin(3.*theta+phase)+.047*sin(5.*theta-phase);
        float shape=1.-smoothstep(rim-(.22+.32*blur),rim+.14,length(p));
        vec3 color=mix(vec3(.46,.51,.56),vec3(.985,.991,1.),tone);
        gl_FragColor=vec4(color,alpha*shape);
        #include <colorspace_fragment>
      }`});
  const layer=new T.Points(geometry,material);layer.frustumCulled=false;
  layer.name=near?'Windblown foreground snowflakes':'Snowfall across the river valley';layer.renderOrder=6;
  const viewport=new T.Vector4();
  layer.onBeforeRender=renderer=>{material.uniforms.screenHeight.value=renderer.getCurrentViewport(viewport).w;};
  scene.add(layer);
  return (t:number,camera:T.Camera)=>{
    material.uniforms.clock.value=t;
    camera.getWorldPosition(material.uniforms.around.value);
  };
}

export function buildWinter(scene:T.Scene): (seconds:number,camera:T.Camera)=>void {
  addMountainBowl(scene);addSnowGround(scene);addRockShelves(scene);addTrees(scene);
  const mist=addValleyMist(scene),close=snowFall(scene,'close'),street=snowFall(scene,'street'),valley=snowFall(scene,'valley');
  return (seconds,camera)=>{mist(seconds);valley(seconds,camera);street(seconds,camera);close(seconds,camera);};
}
