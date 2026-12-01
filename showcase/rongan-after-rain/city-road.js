import * as THREE from 'three';
import {localAt} from './city-layout.js';

const width = 148, depth = 138, tile = 6;
const columns = Math.ceil(width / tile), rows = Math.ceil(depth / tile);
const lampColours = [
  [1, .68, .40],        // tungsten task lights
  [.72, .89, 1],        // fluorescent cases
  [1, .80, .58],        // street lamps
];

function streetLights(city) {
  const lamps = [];
  function lamp(position, height, colour, power, reach, angle, halfLength) {
    const axisX = Math.cos(angle) * halfLength, axisZ = -Math.sin(angle) * halfLength;
    lamps.push({...position, height, colour, power, reach, axisX, axisZ});
  }

  for (const stall of city.stalls) {
    lamp(localAt(stall, 0, .47), 2.36, stall.id % 7 === 4 ? 1 : 0, 7.6, 12, stall.angle, stall.w * .33);
  }
  for (const machine of city.vending) {
    lamp(localAt(machine, 0, .40), 1.67, 1, 2.7, 7, machine.angle, .36);
  }
  for (const z of [-49, 0, 49]) {
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1;
      lamp({x:-55 + i * 15.6, z:z + side * (5.91 - 1.38)}, 5.27, i % 3 ? 2 : 1, 14, 18, Math.PI/2, .18);
    }
  }
  return lamps;
}

function floatTexture(data, width, height) {
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
  texture.needsUpdate = true;
  return texture;
}

// A tile keeps every light whose footprint intersects it. The smooth falloff
// reaches zero inside that footprint, including when crossing into another tile.
function localLightTable(lamps) {
  const cells = Array.from({length: columns * rows}, () => []);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const left = col * tile - width / 2, top = row * tile - depth / 2;
      for (const lamp of lamps) {
        const dx = Math.max(left - lamp.x, 0, lamp.x - left - tile);
        const dz = Math.max(top - lamp.z, 0, lamp.z - top - tile);
        if (dx * dx + dz * dz < lamp.reach * lamp.reach) cells[row * columns + col].push(lamp);
      }
    }
  }
  const slots = Math.max(...cells.map(cell => cell.length));
  const stride = 1 + slots * 2, data = new Float32Array(stride * cells.length * 4);
  cells.forEach((cell, row) => {
    const offset = row * stride * 4;
    data[offset] = cell.length;
    cell.forEach((lamp, index) => {
      const start = offset + (1 + index * 2) * 4;
      data.set([lamp.x, lamp.height, lamp.z, lamp.reach], start);
      data.set([lamp.colour, lamp.power, lamp.axisX, lamp.axisZ], start + 4);
    });
  });
  return {texture:floatTexture(data, stride, cells.length), slots};
}

// The first moment of incident light gives the direction and strength of a soft
// human shadow. Opposing stall lights cancel in the middle of a busy street.
export function groundShadowField(city) {
  const step=2, w=width/step, h=depth/step;
  const moments=new Float32Array(w*h*3);
  for(const lamp of streetLights(city)){
    const cx=(lamp.x+width/2)/step-.5, cz=(lamp.z+depth/2)/step-.5;
    const range=Math.ceil(lamp.reach/step);
    for(let z=Math.max(0,Math.floor(cz-range));z<=Math.min(h-1,Math.ceil(cz+range));z++){
      for(let x=Math.max(0,Math.floor(cx-range));x<=Math.min(w-1,Math.ceil(cx+range));x++){
        const dx=(x-cx)*step,dz=(z-cz)*step, pd=dx*dx+dz*dz;
        const f=Math.min(1,pd/(lamp.reach*lamp.reach));
        const dist2=pd+lamp.height*lamp.height;
        const energy=lamp.power*lamp.height*Math.pow(1-f*f,2)/Math.pow(dist2,1.5);
        const i=(z*w+x)*3;
        moments[i]+=energy*dx/lamp.height; moments[i+1]+=energy*dz/lamp.height; moments[i+2]+=energy;
      }
    }
  }
  const pixels=new Uint8Array(w*h*4);
  for(let i=0;i<w*h;i++){
    const energy=moments[i*3+2], weight=.32+energy;
    const dx=moments[i*3]/weight,dz=moments[i*3+1]/weight;
    pixels[i*4]=Math.round((.5+.5*THREE.MathUtils.clamp(dx,-1,1))*255);
    pixels[i*4+1]=Math.round((.5+.5*THREE.MathUtils.clamp(dz,-1,1))*255);
    pixels[i*4+2]=Math.round(Math.min(1,energy)*255);pixels[i*4+3]=255;
  }
  const texture=new THREE.DataTexture(pixels,w,h);
  texture.magFilter=texture.minFilter=THREE.LinearFilter;texture.needsUpdate=true;
  return {texture,extent:new THREE.Vector2(width,depth)};
}

function contactTexture(city) {
  const pixelsPerMetre = 6;
  const canvas = document.createElement('canvas');
  canvas.width = width * pixelsPerMetre;
  canvas.height = depth * pixelsPerMetre;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  function footprint(site, w, d, offset, softness, opacity) {
    const point = localAt(site, 0, offset);
    ctx.save();
    ctx.translate((point.x + width / 2) * pixelsPerMetre, (point.z + depth / 2) * pixelsPerMetre);
    ctx.rotate(-site.angle);
    ctx.filter = 'blur(' + softness * pixelsPerMetre + 'px)';
    ctx.fillStyle = 'rgba(0,0,0,' + opacity + ')';
    ctx.fillRect(-w * pixelsPerMetre / 2, -d * pixelsPerMetre / 2, w * pixelsPerMetre, d * pixelsPerMetre);
    ctx.restore();
  }
  for (const stall of city.stalls) {
    footprint(stall, stall.w, .96, .24, .32, .83);
    for (const sign of [-1, 1]) {
      footprint({...localAt(stall, sign * stall.w * .39, .26), angle:stall.angle}, .31, .31, 0, .10, .8);
    }
  }
  for (const m of city.vending) footprint(m, .98, .92, 0, .17, .93);
  for (const b of city.buildings) footprint(b, b.w, b.d, 0, .62, .88);
  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

const vertexShader = `
  varying vec3 surface;
  void main() {
    surface = (modelMatrix * vec4(position, 1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(surface, 1.);
  }
`;

const fragmentShader = `
  uniform sampler2D stone, slopes, roughnessMap, lightTable, contacts;
  varying vec3 surface;
  float hash(vec2 p) {
    p=fract(p*vec2(.1031,.11369)); p+=dot(p,p.yx+19.19); return fract(p.x*p.y);
  }
  float noise2(vec2 p) {
    vec2 cell=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),
               mix(hash(cell+vec2(0,1)),hash(cell+1.),f.x),f.y);
  }
  const vec3 lampTint[3]=vec3[3](LAMP_TINTS);
  void main(){
    vec2 metres=surface.xz;
    vec2 uv=metres/1.52;
    mat2 rotateGrain=mat2(.8,.6,-.6,.8);
    vec2 coarseUV=rotateGrain*metres/2.97+vec2(.37,.82);
    vec3 aggregate=texture2D(stone,uv).rgb;
    #ifndef LOW_DETAIL
      float mixGrain=.22+.32*noise2(metres*.44);
      aggregate=mix(aggregate,texture2D(stone,coarseUV).rgb,mixGrain);
    #endif
    float macro=.58*noise2(metres*vec2(.31,.50)+5.)+.28*noise2(metres*.99)+.14*noise2(metres*2.5);
    float wet=smoothstep(.34,.76,macro);
    float rough=mix(.76,.40,wet);
    vec2 slope=vec2(0.);
    #ifndef LOW_DETAIL
      rough+=(texture2D(roughnessMap,uv).g-.5)*.14;
      slope=texture2D(slopes,uv).rg*2.-1.;
    #endif
    // Filter the microscopic slopes as their screen footprint approaches a pixel.
    float footprint=max(length(dFdx(metres)),length(dFdy(metres)));
    float detail=1.-smoothstep(.03,.20,footprint);
    vec3 N=normalize(vec3(-slope.x,0.,-slope.y)*mix(.32,.19,wet)*detail+vec3(0.,1.,0.));
    vec3 V=normalize(cameraPosition-surface);
    vec3 mirrorRay=reflect(-V,N);
    float NdotV=max(.035,dot(N,V));
    float a2=pow(clamp(rough,.30,.79),4.);
    vec2 grid=(metres+vec2(HALF_WIDTH,HALF_DEPTH))/TILE;
    ivec2 cell=clamp(ivec2(floor(grid)),ivec2(0),ivec2(COLUMNS-1,ROWS-1));
    int row=cell.y*COLUMNS+cell.x;
    int count=int(texelFetch(lightTable,ivec2(0,row),0).r+.5);
    vec3 diffuse=vec3(.21,.24,.29),glints=vec3(0.);
    for(int i=0; i<SLOTS; i++){
      if(i>=count)break;
      vec4 emitter=texelFetch(lightTable,ivec2(1+i*2,row),0);
      vec3 delta=emitter.xyz-surface;
      float planarDist2=dot(delta.xz,delta.xz);
      if(planarDist2>=emitter.w*emitter.w)continue;
      vec4 source=texelFetch(lightTable,ivec2(2+i*2,row),0);
      float dist2=dot(delta,delta);
      vec3 L=delta*inversesqrt(dist2);
      float attenuation=1.-smoothstep(.33,1.,planarDist2/(emitter.w*emitter.w));
      vec3 incoming=lampTint[int(source.x+.5)]*(source.y*attenuation/(dist2+.85));
      diffuse+=incoming*max(0.,dot(N,L))*.67;
      // Reflect the width and orientation of the actual fluorescent strip.
      vec2 halfAxis=source.zw;
      vec2 intercept=mirrorRay.xz*(delta.y/max(.04,mirrorRay.y))-delta.xz;
      delta.xz+=halfAxis*clamp(dot(intercept,halfAxis)/dot(halfAxis,halfAxis),-1.,1.);
      L=normalize(delta);
      float NdotL=max(0.,dot(N,L));
      // A finite emitter broadens the dielectric GGX highlight at close range.
      vec3 H=normalize(V+L);
      float nh=clamp(dot(N,H),0.,1.), vh=clamp(dot(V,H),0.,1.);
      float effectiveA2=min(1., a2+.12/dist2);
      float d=1.+(effectiveA2-1.)*nh*nh;
      float distribution=effectiveA2/(3.141593*d*d);
      float visibility=.5/max(.02,NdotL*sqrt(effectiveA2+(1.-effectiveA2)*NdotV*NdotV)
                                 +NdotV*sqrt(effectiveA2+(1.-effectiveA2)*NdotL*NdotL));
      float fresnel=.025+.975*pow(1.-vh,5.);
      glints+=incoming*(NdotL*distribution*visibility*fresnel);
    }
    vec2 insideEdge=vec2(HALF_WIDTH,HALF_DEPTH)-abs(metres);
    vec2 contactUV=vec2(.5+metres.x/(2.*HALF_WIDTH),.5-metres.y/(2.*HALF_DEPTH));
    float ao=mix(1.,texture2D(contacts,contactUV).r,smoothstep(0.,.8,min(insideEdge.x,insideEdge.y)));
    vec3 base=aggregate*mix(.80,.44,wet)*diffuse*mix(.40,1.,ao);
    // Aggregate projects through a thin water film, breaking up the brightest streaks.
    float rivulet=noise2(metres*vec2(4.1,6.5))*.60+noise2(metres*10.3)*.40;
    float intactFilm=mix(.40,smoothstep(.27,.78,rivulet),1.-smoothstep(.055,.19,footprint));
    float filmWeight=mix(.36,1.,intactFilm)*mix(.21,.69,wet);
    vec3 sheen=glints/(1.+glints*2.0)*filmWeight;
    vec3 skylight=vec3(.009,.013,.020)*wet*pow(1.-NdotV,3.);
    vec3 result=base+(sheen+skylight)*ao;
    float distanceToEye=length(cameraPosition-surface);
    float fog=1.-exp(-.000061*distanceToEye*distanceToEye);
    result=mix(result,vec3(.022,.029,.040),fog);
    gl_FragColor=vec4(result,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function addRoad(scene,city,assets) {
  const table=localLightTable(streetLights(city));
  const material=new THREE.ShaderMaterial({
    name:'Wet aggregate under market lights',
    defines:{
      HALF_WIDTH:(width/2).toFixed(1), HALF_DEPTH:(depth/2).toFixed(1), TILE:tile.toFixed(1),
      COLUMNS:columns, ROWS:rows, SLOTS:table.slots,
      LAMP_TINTS:lampColours.map(rgb=>'vec3('+rgb.map(x=>x.toFixed(2)).join(',')+')').join(','),
    },
    uniforms:{
      stone:{value:assets.asphalt}, slopes:{value:assets.asphaltNormal},
      roughnessMap:{value:assets.asphaltRoughness}, lightTable:{value:table.texture},
      contacts:{value:contactTexture(city)},
    },
    vertexShader,fragmentShader,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(316,316),material);
  road.name='Rain-darkened asphalt';
  road.rotation.x=-Math.PI/2;
  road.position.y=-.005;
  scene.add(road);
  return {
    setQuality(quality) {
      const low = quality === 'low';
      if (low === Boolean(material.defines.LOW_DETAIL)) return;
      if (low) material.defines.LOW_DETAIL = 1;
      else delete material.defines.LOW_DETAIL;
      material.needsUpdate = true;
    },
  };
}
