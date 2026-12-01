import * as THREE from 'three';
import {localAt,randomFor} from './city-layout.js';

// Static contact occlusion around the actual shop walls, display cases and counters.
// Height fading below limits it to the floors and the junctions at the base of fixtures.
function shopContacts(city){
  const width=640,height=600,worldW=148,worldD=138;
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,width,height);
  ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=3.9;
  ctx.fillStyle='#5f5f5f';
  for(const b of city.colliders){
    const x=(b.minX/worldW+.5)*width,y=(.5-b.maxZ/worldD)*height;
    ctx.fillRect(x,y,(b.maxX-b.minX)*width/worldW,(b.maxZ-b.minZ)*height/worldD);
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.NoColorSpace;return texture;
}

// At street level many fixtures share one shader lookup. The texture stores the
// direction and colour of the nearest task light at each point in the market.
export function bakeShopLights(city,materials) {
  const lamps=city.stalls.map(s=>({...localAt(s,0,.28),warm:s.id%7!==4,h:2.55})).concat(city.vending.map(m=>({...localAt(m,0,.52),warm:false,h:1.64})));
  // Each open retail bay has a ceiling strip inside, in addition to the light under its eave.
  for(const b of city.buildings){
    const count=Math.max(1,Math.round(b.w/7.1));
    const room=Math.min(4.82,b.d*.73);
    for(let i=0;i<count;i++){
      const x=(i+.5-count/2)*b.w/count;
      const warm=(b.id+i)%3!==0;
      lamps.push({...localAt(b,x,b.d/2-room*.55),warm,h:3.1});
      lamps.push({...localAt(b,x,b.d/2+.49),warm,h:2.9});
    }
  }
  const n=192,bytes=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const x=((i%n+.5)/n-.5)*148,z=((Math.floor(i/n)+.5)/n-.5)*138;
    let best=null,distance=Infinity;
    for(const l of lamps){const d=(l.x-x)**2+(l.z-z)**2;if(d<distance){distance=d;best=l;}}
    const offset=i*4,encode=v=>Math.round(THREE.MathUtils.clamp(v/32+.5,0,1)*255);
    bytes[offset]=encode(best.x-x);bytes[offset+1]=encode(best.z-z);bytes[offset+2]=Math.round(best.h/4*255);
    bytes[offset+3]=best.warm?255:0;
  }
  const lookup=new THREE.DataTexture(bytes,n,n);lookup.needsUpdate=true;
  const contacts=shopContacts(city);
  for(const mat of new Set(materials.filter(Boolean))){
    const prepareSurface=mat.onBeforeCompile.bind(mat);
    const surfaceKey=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>surfaceKey+'-market-fixtures';
    mat.onBeforeCompile=(shader,renderer)=>{
      prepareSurface(shader,renderer);
      shader.uniforms.shopLightField={value:lookup};
      shader.uniforms.shopContactField={value:contacts};
      shader.vertexShader='varying vec3 marketWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 actualPos=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          actualPos=instanceMatrix*actualPos;
        #endif
        marketWorld=(modelMatrix*actualPos).xyz;`);
      shader.fragmentShader='varying vec3 marketWorld; uniform sampler2D shopLightField,shopContactField;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 fieldUV=marketWorld.xz/vec2(148.,138.)+.5;
        vec2 cell=(floor(fieldUV*192.)+.5)/192.;
        vec4 data=texture2D(shopLightField,cell);
        vec2 delta=(data.rg-.5)*32.+(cell-fieldUV)*vec2(148.,138.);
        vec3 ray=vec3(delta.x,data.b*4.-marketWorld.y,delta.y);
        float distance2=dot(ray,ray);
        vec3 lv=normalize(mat3(viewMatrix)*ray);
        // Bounce from the shop's walls fills the recess; ceiling slabs screen the floor above.
        float indoors=smoothstep(2.77,3.00,data.b*4.);
        float bounce=mix(.22,.38,indoors);
        float floorMask=mix(1.,1.-smoothstep(3.20,3.66,marketWorld.y),indoors);
        float weight=mix(4.7,8.4,indoors)/(1.0+distance2)*mix(bounce,1.,max(0.,dot(normal,lv)))*floorMask;
        vec3 warmth=mix(vec3(.79,1.03,1.06),vec3(1.25,.83,.51),data.a);
        vec2 edge=vec2(74.,69.)-abs(marketWorld.xz);
        float inside=smoothstep(0.,1.8,min(edge.x,edge.y));
        outgoingLight+=diffuseColor.rgb*warmth*weight*inside;
        float contact=texture2D(shopContactField,fieldUV).r;
        float foot=(1.-smoothstep(.19,.96,marketWorld.y))*inside;
        outgoingLight*=1.-.55*(1.-contact)*foot;
        #include <opaque_fragment>`);
    };
  }
}

export function airEffects(scene,city){
  const positions=[],sizes=[],colors=[],modes=[],phases=[],rng=randomFor(555);
  function particle(x,y,z,w,h,tint,alpha,mode){
    positions.push(x,y,z);sizes.push(w,h);const c=new THREE.Color(tint);
    colors.push(c.r,c.g,c.b,alpha);modes.push(mode);phases.push(rng()*6.28);
  }
  for(const s of city.stalls){
    const warm=s.id%7!==4;
    for(const dx of [-.5,0,.5]){
      const q=localAt(s,dx,.51);
      particle(q.x,2.34,q.z,.76,.57,warm?'#ffd8a0':'#dcefe8',.19,0);
    }
    if(['steam','fryer','soup','oven','grill','griddle'].includes(s.kind)){
      const t=localAt(s,-s.w*.22,.23);
      for(let j=0;j<2;j++)particle(t.x+(rng()-.5)*.16,1.76+j*.18,t.z+(rng()-.5)*.11,.92,1.25,'#e2dcc8',.27,j+1);
    }
    if(s.id%4===0 || s.id%7===2){
      const l=localAt(s,(s.id%2===0?-1:1)*s.w*.47,.75);
      particle(l.x,2.11,l.z,.95,.90,'#ffb268',.17,0);
    }
  }
  const g=new THREE.InstancedBufferGeometry();
  const plane=new THREE.PlaneGeometry(1,1);g.index=plane.index;g.setAttribute('position',plane.attributes.position);g.setAttribute('uv',plane.attributes.uv);
  g.setAttribute('origin',new THREE.InstancedBufferAttribute(new Float32Array(positions),3));
  g.setAttribute('size',new THREE.InstancedBufferAttribute(new Float32Array(sizes),2));
  g.setAttribute('tint',new THREE.InstancedBufferAttribute(new Float32Array(colors),4));
  g.setAttribute('mode',new THREE.InstancedBufferAttribute(new Float32Array(modes),1));
  g.setAttribute('phase',new THREE.InstancedBufferAttribute(new Float32Array(phases),1));g.instanceCount=modes.length;
  const mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{clock:{value:0}},
    vertexShader:`attribute vec3 origin;attribute vec2 size;attribute vec4 tint;attribute float mode,phase;
      varying vec2 v;varying vec4 t;varying float m,p;
      void main(){v=uv;t=tint;m=mode;p=phase;
        vec4 pos=modelViewMatrix*vec4(origin,1.);pos.xy+=position.xy*size;gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`uniform float clock;varying vec2 v;varying vec4 t;varying float m,p;
      float hash(vec2 v){return fract(sin(dot(v,vec2(91.4,197.7)))*42123.13);}
      float noise2(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
      void main(){float a;
        if(m<.5){float r=length((v-.5)*2.);a=exp(-r*r*7.)*(1.-smoothstep(.65,1.,r));}
        else{
          vec2 q=v;q.x+=(sin(v.y*7.+clock*.8+p)*.071+sin(v.y*13.-clock*.4+p)*.027)*v.y;
          float w=.12+.26*v.y;float edge=1.-smoothstep(.02,w,abs(q.x-.51));
          vec2 flow=vec2(q.x*7.+p,q.y*6.-clock*.72);
          float n=noise2(flow)*.60+noise2(flow*2.18)*.30+noise2(flow*4.6)*.10;
          a=edge*smoothstep(.28,.76,n)*smoothstep(.01,.34,v.y)*(1.-smoothstep(.52,.99,v.y));
        }
        gl_FragColor=vec4(t.rgb,t.a*a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=3;scene.add(mesh);
  return dt=>{mat.uniforms.clock.value+=dt;};
}
