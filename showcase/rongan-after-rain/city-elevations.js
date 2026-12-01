import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {frontage} from './city-batch.js';
import {randomFor} from './city-layout.js';

const upperBase = 3.52;
const storey = 2.7;
const wallThickness = .235;

// World-space mapping keeps tile and aggregate sizes constant on beams, piers and reveals.
export function makeMasonryMaterials(atlas) {
  const finishes = [
    {name:'Glazed porcelain tile', size:[1.42,1.25], roughness:.43, tile:[.18,.09]},
    {name:'Lime render', size:[2.2,1.85], roughness:.94},
    {name:'Kiln-fired brick', size:[1.63,1.3], roughness:.88, tile:[.23,.067]},
    {name:'Washed pebble dash', size:[1.15,1.08], roughness:.87},
  ];
  return finishes.map((finish,index) => {
    const mat = new THREE.MeshStandardMaterial({roughness:finish.roughness,metalness:index === 0 ? .035 : 0});
    mat.name = finish.name;
    mat.customProgramCacheKey = () => 'rongan-masonry-' + index + (atlas ? '-photo' : '-mineral');
    mat.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec3 masonryPoint;\n' + shader.vertexShader.replace('#include <project_vertex>', `
        vec4 wallPosition = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wallPosition = instanceMatrix * wallPosition;
        #endif
        masonryPoint = (modelMatrix * wallPosition).xyz;
        #include <project_vertex>`);
      shader.fragmentShader = `
        varying vec3 masonryPoint;
        uniform sampler2D mineralMap;
        float mineralNoise(vec2 p) {
          vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
          vec4 h=fract(sin(dot(i,vec2(41.3,293.1))+vec4(0.,41.3,293.1,334.4))*12987.192);
          return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
        }
      ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 an=abs(cross(dFdx(masonryPoint),dFdy(masonryPoint)));
        vec2 coord=an.y>max(an.x,an.z)?masonryPoint.xz:(an.x>an.z?masonryPoint.zy:masonryPoint.xy);
        float patina=mineralNoise(coord*vec2(.78,.14))*.065+mineralNoise(coord*vec2(7.3,.54))*.030;
        diffuseColor.rgb*=.955+patina;
        ${atlas ? `
          vec2 continuous=coord/vec2(${finish.size.join(',')});
          vec2 origin=vec2(${(index % 2)*.5},${index < 2 ? .5 : 0});
          vec2 mineralUV=origin+vec2(.002)+fract(continuous)*.496;
          vec3 mineral=textureGrad(mineralMap,mineralUV,dFdx(continuous)*.496,dFdy(continuous)*.496).rgb;
          diffuseColor.rgb*=mix(vec3(.38),mineral*1.48,.84);` :
          finish.tile ? `
          vec2 grid=coord/vec2(${finish.tile.join(',')});
          grid.x+=${index === 2 ? '.5*mod(floor(grid.y),2.)' : '0.'};
          vec2 seam=abs(fract(grid-.5)-.5)/max(fwidth(grid),vec2(.001));
          float grout=1.-smoothstep(0.,1.05,min(seam.x,seam.y));
          diffuseColor.rgb*=1.-.20*grout;` : ''}
      `);
      shader.uniforms.mineralMap={value:atlas || null};
    };
    return mat;
  });
}

const palettes = [
  {finish:0, wall:'#d0d5bd', edge:'#a4a99b', iron:'#385048', sash:'#8e958b'},
  {finish:1, wall:'#d9c7b4', edge:'#ab9785', iron:'#514c44', sash:'#a59b88'},
  {finish:2, wall:'#e0beaa', edge:'#b8ae99', iron:'#42413b', sash:'#827d6e'},
  {finish:0, wall:'#aac6c3', edge:'#8eaca6', iron:'#4f635e', sash:'#7d8c87'},
  {finish:3, wall:'#c1c3b1', edge:'#a4a797', iron:'#5c6458', sash:'#8a8f80'},
  {finish:1, wall:'#d9d4bf', edge:'#afa89c', iron:'#554a43', sash:'#797c75'},
  {finish:0, wall:'#cebcb1', edge:'#a89489', iron:'#6b5649', sash:'#928883'},
  {finish:3, wall:'#b9c4c4', edge:'#a3acaa', iron:'#47575b', sash:'#929b9b'},
];
const darkRooms = ['#252d2d','#333337','#29332e','#30393b','#38413f'];
const litRooms = ['#a17f57','#a09178','#b99a75','#918775','#a8a890'];
const drapes = ['#857562','#85908a','#ab9c7e','#ac9c8b','#a5b3a7'];
const unitBox = new THREE.BoxGeometry(1,1,1);

// Prefabricated assemblies share one mesh and one instancing draw for each shape.
function assembly(members) {
  const pieces = members.map(([x,y,z,w,h,d,tilt=0,pitch=0]) => {
    const piece=unitBox.clone();
    piece.scale(w,h,d);
    if(tilt)piece.rotateZ(tilt);
    if(pitch)piece.rotateX(pitch);
    piece.translate(x,y,z);
    return piece;
  });
  const geometry=mergeGeometries(pieces);
  for(const piece of pieces)piece.dispose();
  return geometry;
}

function sashFrame(twoLeaves) {
  const rails=[
    [0,-.482,0,1,.036,1],[0,.482,0,1,.036,1],
    [-.488,0,0,.024,.93,1],[.488,0,0,.024,.93,1],
    [0,.27,.06,.96,.027,.72],
  ];
  if(twoLeaves)rails.push([-.017,0,-.05,.025,.94,.72],[.017,-.09,.06,.019,.74,.76]);
  else rails.push([0,-.10,.04,.022,.72,.8]);
  return assembly(rails);
}

function balconyRail(enclosed) {
  // Local +Z is streetward. Side returns join the wall at -Z.
  const members=[];
  const levels=enclosed?[-.46,-.10,.45]:[-.42,.07,.46];
  for(const y of levels){
    members.push([0,y,.46,.99,.038,.08]);
    for(const s of [-1,1])members.push([s*.487,y,0,.025,.038,.96]);
  }
  const bars=enclosed?9:7;
  for(let i=0;i<bars;i++)members.push([i/(bars-1)-.5,0,.466,.012,.94,.051]);
  for(const s of [-1,1]){
    members.push([s*.488,0,0,.013,.93,.055],[s*.488,0,-.46,.022,.95,.056]);
  }
  return assembly(members);
}

function louverShape() {
  const blades=[];
  for(let i=0;i<6;i++)blades.push([0,(i+.5)/6-.5,.01,1,.067,.78]);
  blades.push([-.476,0,-.13,.048,1,.60],[.476,0,-.13,.048,1,.60]);
  return assembly(blades);
}

function draperyShape() {
  const positions=[],indices=[];
  for(let i=0;i<=24;i++){
    const x=i/24-.5,z=.34*Math.cos(i*Math.PI/2);
    positions.push(x,-.48+.014*Math.cos(i*1.4),z,x,.5,z);
    if(i<24){const j=i*2;indices.push(j,j+2,j+1,j+1,j+2,j+3);}
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}

function litWallShape() {
  const wall=new THREE.PlaneGeometry(1,1,10,8);
  const points=wall.attributes.position,colors=[];
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i);
    // Indirect room light grows warmer and brighter towards its ceiling fixture.
    const light=.37+.45*Math.exp(-4*((x+.15)**2+(y-.27)**2))+.14*(y+.5);
    colors.push(light*1.05,light,light*.88);
  }
  wall.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return wall;
}

function indoorPlantShape() {
  const positions=[],indices=[];
  for(let i=0;i<11;i++){
    const theta=i*2.39996,r=.24+.16*(i%3),tip=.30+.14*(i%5);
    const dx=Math.cos(theta),dz=Math.sin(theta);
    const midX=r*.60*dx,midZ=r*.60*dz,base=positions.length/3;
    positions.push(0,-.5,0, midX-.072*dz,tip*.71-.40,midZ+.072*dx,
      midX,tip*.75-.34,midZ, midX+.072*dz,tip*.71-.40,midZ-.072*dx,
      r*dx,tip-.50,r*dz);
    indices.push(base,base+2,base+1, base,base+3,base+2,
      base+1,base+2,base+4, base+2,base+3,base+4);
  }
  const leaves=new THREE.BufferGeometry();
  leaves.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  leaves.setIndex(indices);leaves.computeVertexNormals();
  return leaves;
}

const litWall=litWallShape();
const roomLight=new THREE.MeshBasicMaterial({vertexColors:true});
const blinds=assembly(Array.from({length:9},(_,i)=>[0,(i+.5)/9-.5,0,1,.058,.37,0,-.38]));
const leaves=indoorPlantShape();
blinds.userData.detailDistance=45;
leaves.userData.detailDistance=34;
const windowShapes = [sashFrame(false),sashFrame(true)];
const openRail = balconyRail(false);
const ironCage = balconyRail(true);
const louver = louverShape();
const curtain = draperyShape();
for (const shape of windowShapes) shape.userData.detailDistance=58;
openRail.userData.detailDistance=58;
ironCage.userData.detailDistance=52;
louver.userData.detailDistance=35;
curtain.userData.detailDistance=49;
const glass = new THREE.MeshStandardMaterial({
  color:0xffffff,metalness:.48,roughness:.22,envMapIntensity:1.08,transparent:true,
  opacity:.32,depthWrite:false,
});
glass.name='Window glass';
const curtainMaterial=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide});
curtainMaterial.name='Folded window fabric';

function isPartySide(building, side) {
  if(side!==1 && side!==3)return false;
  if(building.id<48){
    const end=building.id%4;
    const east=(side===1) === (Math.cos(building.angle)>0);
    return east?end<3:end>0;
  }
  if(building.id<56)return side===1?building.id<55:building.id>48;
  return false;
}

function room(face,b,roomIndex,x,bottom,z,width,height,recess,lit,palette,random) {
  const {put}=face, y=bottom+height/2;
  const glassZ=z-recess,backZ=glassZ-.73;
  const roomColor=lit?litRooms[roomIndex%litRooms.length]:darkRooms[roomIndex%darkRooms.length];
  if(lit){
    put(litWall,roomLight,x,y,backZ+.041,width,height,1,roomColor);
  }else{
    put('box','dark',x,y,backZ,width,height,.08,roomColor);
  }
  const roomDepth=z-wallThickness+.014-backZ;
  const returnZ=backZ+roomDepth/2;
  for(const side of [-1,1]){
    put('box','paint',x+side*width*.492,y,returnZ,.046,height,roomDepth,lit?'#ac9780':'#5b6057');
  }
  put('box','paint',x,bottom+.025,returnZ,width,.05,roomDepth,'#6a6257');
  put('box','paint',x,bottom+height-.024,returnZ,width,.05,roomDepth,'#8d8273');
  // One leaf slides inside the other. An open bay exposes the actual sill and room behind.
  const opened=roomIndex%4===1;
  const paneWidth=opened?width*.49:width*.969;
  const paneX=opened?x+width*.24:x;
  put('box',glass,paneX,y,glassZ-.052,paneWidth,height*.95,.022,lit?'#bdaf88':'#6f979b');
  put(windowShapes[b.style%2],'metal',x,y,glassZ+.007,width,height,.083,palette.sash);
  if(lit || roomIndex%5===0){
    const side=roomIndex%2?1:-1;
    const clothWidth=width*(.20+random()*.36);
    put(curtain,curtainMaterial,x+side*(width/2-clothWidth/2-.09),y+.008,glassZ-.22,
      clothWidth,height*.95,.17,drapes[roomIndex%drapes.length]);
  }
  if(roomIndex%6===2){
    const shade=height*(.34+random()*.43);
    put(blinds,'paint',x,bottom+height-shade/2,glassZ-.112,width*.93,shade,.12,'#a3a291');
    put('box','metal',x,bottom+height-.026,glassZ-.119,width*.97,.055,.1,'#a1a093');
  }
  if(lit){
    if(roomIndex%3!==0){
      put('box','glow',x-width*.16,bottom+height*.85,backZ+.091,width*.32,.042,.09,'#f5dbaf');
    }
    if(roomIndex%3===1){
      put('box','paint',x+width*.25,bottom+height*.27,backZ+.21,width*.29,height*.50,.33,'#897762');
      put('box','metal',x+width*.23,bottom+height*.38,backZ+.39,.12,.021,.03,'#a8a18c');
    }else if(roomIndex%3===2){
      put('box','paint',x+width*.12,bottom+height*.38,backZ+.19,width*.55,.046,.28,'#806d53');
      for(let item=0;item<3;item++){
        put('box','paint',x+width*.08+item*.072,bottom+height*.40+.11,backZ+.23,
          .054,.22+item*.025,.15,['#8c6254','#68796e','#9a896a'][item],0,0,(item-1)*.07);
      }
    }
  }
  if(roomIndex%11===0){
    const plantX=x-width*.27,plantZ=glassZ+.012;
    put('tube','paint',plantX,bottom+.088,plantZ,.23,.17,.23,'#a5775d');
    put(leaves,curtainMaterial,plantX,bottom+.39,plantZ,.55,.51,.53,'#59705a');
  }
}

function balcony(face,x,y,z,w,profile,style,masonry) {
  const {put}=face;
  const enclosed=style===4;
  const projection=enclosed?.72:style===6?.62:.90;
  put('box',masonry,x,y+.10,z+projection*.47,w,.19,projection+.12,profile.edge);
  const railHeight=enclosed?1.79:1;
  if(style===3){
    put('box',masonry,x,y+.53,z+projection-.09,w,.65,.17,profile.wall);
    for(const s of [-1,1])put('box',masonry,x+s*(w/2-.085),y+.53,z+projection*.51,.17,.65,projection-.13,profile.wall);
  }
  put(enclosed?ironCage:openRail,'metal',x,y+.19+railHeight/2,z+projection*.50,w*.98,railHeight,projection,profile.iron);
  if(enclosed){
    put('box','metal',x,y+2.07,z+projection*.50,w+.15,.081,projection+.12,'#6e7871',0,-.055);
  }
}

function sideWall(face,b,span,z,wall,profile,side) {
  const {put}=face, height=b.h-upperBase;
  put('box',wall,0,upperBase+height/2,z-wallThickness/2,span,height,wallThickness,profile.wall);
  // Solid dividing walls show weathered masonry and slab seams above the neighbour's roof.
  for(let floor=1;floor<b.floors;floor++){
    const base=upperBase+(floor-1)*storey;
    put('box','paint',0,base+.12,z+.014,span,.070,.045,profile.edge);
  }
  for(const s of [-1,1])put('box','paint',s*(span/2-.12),upperBase+height/2,z-.018,.20,height,.12,profile.edge);
  if((side+b.id)%3===0){
    const x=span*.28;
    put('box','metal',x,b.h-.64,z+.035,.68,.47,.065,'#404b46');
    put(louver,'metal',x,b.h-.64,z+.086,.63,.42,.091,profile.sash);
  }
}

export function addUpperWalls(batch,b,m) {
  const origin=frontage(batch,b);
  const style=b.id===56?7:b.style;
  const profile=palettes[style],wall=m.masonry?.[profile.finish] ?? 'paint';
  const stone=m.masonry?.[1] ?? 'paint';
  const isTemple=b.name==='福安宮';
  for(let floor=1;floor<b.floors;floor++){
    const y=upperBase+(floor-1)*storey;
    origin.put('box','paint',0,y+.081,0,b.w-2*wallThickness+.02,.15,b.d-2*wallThickness+.02,profile.edge);
  }
  for(let side=0;side<4;side++){
    const face=frontage(batch,{...b,angle:b.angle+side*Math.PI/2});
    const span=side%2?b.d-2*wallThickness:b.w;
    const z=side%2?b.w/2:b.d/2;
    if(isPartySide(b,side)){
      sideWall(face,b,span,z,wall,profile,side);
      continue;
    }
    const {put}=face;
    const isFront=side===0;
    const bayPitch=isFront?(style===7?2.55:3.32):side===2?3.92:4.25;
    const bays=Math.max(1,Math.round(span/bayPitch));
    const pitch=span/bays;
    const random=randomFor(17891+b.id*169+side*439);
    const floorModes=[];
    for(let column=0;column<bays;column++)floorModes.push(random());
    for(let floor=1;floor<b.floors;floor++){
      const base=upperBase+(floor-1)*storey;
      const balconyFloor=isFront && [0,3,4,6].includes(style) && (b.id+floor)%4!==2;
      const sill=balconyFloor?.37:style===2?.87:style===7?.66:.74;
      const head=style===7?2.30:2.26;
      const height=head-sill;
      put('box',wall,0,base+sill/2,z-wallThickness/2,span,sill,wallThickness,profile.wall);
      put('box',wall,0,base+(head+storey)/2,z-wallThickness/2,span,storey-head,wallThickness,profile.wall);
      if(style===2 || style===5 || style===7){
        put('box',stone,0,base+.12,z+.031,span+.038,.12,.12,profile.edge);
      }
      const clearWidth=Math.min(pitch*(isFront?.74:.57),style===7?2.08:2.65);
      const pierWidth=pitch-clearWidth;
      // Half-width end piers preserve the full width of every corner reveal.
      for(let edge=0;edge<=bays;edge++){
        const end=edge===0||edge===bays;
        const x=(edge-bays/2)*pitch+(edge===0?pierWidth/4:edge===bays?-pierWidth/4:0);
        put('box',wall,x,base+(sill+head)/2,z-wallThickness/2,end?pierWidth/2:pierWidth,height,wallThickness,profile.wall);
      }
      for(let column=0;column<bays;column++){
        const x=(column+.5-bays/2)*pitch;
        const index=b.id*29+floor*11+column*3+side*5;
        const hasDeck=balconyFloor && (bays===1 || column===(b.id%2?0:bays-1) || style===3);
        const recess=style===7?.39:hasDeck?.31:.21+floorModes[column]*.085;
        const lit=random()<(isFront?.30:.19) || (b.id===56 && (floor+column)%3===0);
        room(face,b,index,x,base+sill,z,clearWidth,height,recess,lit,profile,random);
        put('box',stone,x,base+sill-.025,z+.056,clearWidth+.14,.095,.235,profile.edge);
        if(hasDeck){
          balcony(face,x,base,z,pitch-.13,profile,style,stone);
        }else if(isFront && (style===1 || isTemple)){
          put(ironCage,'metal',x,base+sill+height*.49,z+.15,clearWidth*.99,height*.92,.32,
            isTemple?'#71483c':profile.iron);
        }else if(isFront && (style===6 || style===2) && floorModes[column]>.32){
          put('box','metal',x,base+head+.060,z+.23,clearWidth+.37,.08,.60,style===2?'#99735f':'#708c80',0,.11);
        }
        if(isFront && style===5){
          for(const s of [-1,1])put('box',stone,x+s*(clearWidth*.5+.105),base+1.49,z+.11,.13,2.08,.29,profile.edge);
        }
      }
    }
    // Cornices and parapets give the street a stepped, nonuniform roofline.
    put('box',wall,0,b.h-.07,z-wallThickness/2,span,.15,wallThickness,profile.wall);
    const parapet=style===5?.60:style===2?.44:.25;
    put('box',stone,0,b.h+parapet/2,z-.085,span,parapet,.17,profile.edge);
    put('box',stone,0,b.h+parapet+.035,z-.07,span+.06,.07,.27,profile.wall);
    if(isFront && (style===2 || style===5)){
      put('box',stone,0,b.h+parapet+.14,z-.12,span*.51,.23,.22,profile.wall);
      put('box',stone,0,b.h+parapet+.32,z-.12,span*.28,.15,.24,profile.wall);
    }
  }
}
