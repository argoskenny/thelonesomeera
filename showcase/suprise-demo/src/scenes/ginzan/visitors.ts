import * as T from 'three';
import type { WalkSurface } from '../../shared/types';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GeometryBatch, seededRandom, vec } from '../../shared/geometry';

const guests = [
  { model:'Female_02', x:-.76,z:13.63,turn:-1.15,coat:'#ad263d',umbrella:'#dad7cb' },
  { model:'Male_02', x:1.25,z:12.73,turn:-1.80,coat:'#605b5c',umbrella:'#393b45' },
  { model:'Female_01', x:3.97,z:12.39,turn:2.94,coat:'#dfc1b7',umbrella:'' },
  { model:'Female_02', x:5.34,z:4.4,turn:-1.3,coat:'#556672',umbrella:'#72aeb2' },
  { model:'Male_02', x:-4.6,z:-14,turn:.7,coat:'#555953',umbrella:'' },
  { model:'Female_01', x:-1.0,z:-39.6,turn:.28,coat:'#8a7161',umbrella:'#b1a183' },
  { model:'Male_02', x:3.98,z:-45,turn:-1.9,coat:'#655446',umbrella:'' },
  { model:'Female_02', x:-5.97,z:-62,turn:2.94,coat:'#826558',umbrella:'#4b565a' },
];
export const guestObstacles=guests.map(({x,z})=>({x,z,w:.47,d:.43,h:3.1}));

function canopyCloth(base:string) {
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=320;
  const ctx=canvas.getContext('2d')!, random=seededRandom(parseInt(base.slice(1),16));
  ctx.fillStyle=base;ctx.fillRect(0,0,256,320);
  // Folds brighten the centre of each gore; the stitches at the rib retain their darker wet edge.
  const folds=ctx.createLinearGradient(0,0,256,0);
  folds.addColorStop(0,'#26272940');folds.addColorStop(.08,'#26272915');
  folds.addColorStop(.49,'#ffffff28');folds.addColorStop(.91,'#2627290a');folds.addColorStop(1,'#26272944');
  ctx.fillStyle=folds;ctx.fillRect(0,0,256,320);
  const floral=base==='#dad7cb';
  if(floral||base==='#393b45'){
    for(let i=0;i<85;i++){
      const x=random()*256,y=random()*320,r=1+random()*3.8;
      ctx.fillStyle=floral?['#51746688','#7d929e99','#bf8c9199'][i%3]:'#d4c4c965';
      for(let j=0;j<4;j++){const t=j*Math.PI/2;ctx.beginPath();
        ctx.ellipse(x+Math.cos(t)*r,y+Math.sin(t)*r,r*.67,r*1.13,t,0,Math.PI*2);ctx.fill();}
    }
  }
  for(let i=0;i<2300;i++){
    ctx.fillStyle=i%3?'#ffffff30':'#ffffff80';
    const x=random()*256,y=random()*320,r=.24+random()**3*1.55;
    ctx.beginPath();ctx.ellipse(x,y,r*1.44,r,0,0,Math.PI*2);ctx.fill();
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return new T.MeshStandardMaterial({map:texture,roughness:.62,side:T.DoubleSide});
}
function parasol(batch:GeometryBatch, fabric:T.Material, metal:T.Material, binding:T.Material) {
  // Cut each gore between the bent ribs, with a small dip in the free edge.
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  const point=(angle:number,t:number,across:number)=>{
    const chord=1-.066*Math.sin(Math.PI*across);
    const r=.65*t*chord;
    return vec(.19+r*Math.cos(angle),2.06-.31*t*t-.027*Math.sin(Math.PI*across)*t, .11+r*Math.sin(angle));
  };
  for(let s=0;s<8;s++){
    const first=positions.length/3;
    for(let j=0;j<=6;j++)for(let i=0;i<=5;i++){
      const t=j/6,u=i/5,p=point((s+u)*Math.PI/4,t,u);
      positions.push(p.x,p.y,p.z);uv.push(u,t);
      if(i<5&&j<6){const a=first+j*6+i;indices.push(a,a+1,a+6,a+1,a+7,a+6);}
    }
    const rib=Array.from({length:5},(_,j)=>point(s*Math.PI/4,j/4,0));
    batch.tube(rib,.004,binding,9);batch.beam(vec(.19,1.80,.11),rib[2],.006,.006,metal);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  batch.add(g,fabric);
  batch.cylinder(.006,.006,.94,.19,1.62,.11,metal,8);
  batch.tube([vec(.19,1.22,.11),vec(.19,1.13,.11),vec(.15,1.11,.11),vec(.13,1.15,.11)],.013,binding,8);
  batch.sphere(.022,.19,2.077,.11,metal,vec(.7,1.45,.7));
}
function winterParka(batch:GeometryBatch, color:string, height:number, hoodUp:boolean) {
  const cloth=new T.MeshStandardMaterial({color,roughness:.87,side:T.DoubleSide,vertexColors:true});
  const vertices:number[]=[],uv:number[]=[],tone:number[]=[],indices:number[]=[];
  const profile=[[.345,.225,.174],[.4,.234,.167],[.52,.225,.153],[.62,.191,.150],[.72,.206,.162],[.79,.207,.145],[.825,.124,.115]];
  for(let j=0;j<43;j++){
    const h=.345+.48*j/42;
    const k=Math.max(1,profile.findIndex(p=>p[0]>=h-.000001));
    const a=profile[k-1],b=profile[k],t=Math.min(1,(h-a[0])/(b[0]-a[0]));
    for(let i=0;i<=32;i++){
      const ang=i/32*Math.PI*2, stitch=.5+.5*Math.cos(h*99+Math.cos(ang)*.66);
      const bulge=.009*stitch-.004*Math.cos(ang*11+h*13);
      vertices.push(Math.sin(ang)*(a[1]+(b[1]-a[1])*t+bulge),h*height+.009*Math.cos(ang*4)*(1-j/42),Math.cos(ang)*(a[2]+(b[2]-a[2])*t+bulge)-.008);
      uv.push(i/32,j/42);
      const tint=.96-.075*Math.pow(1-stitch,4)-.105*Math.exp(-Math.pow(Math.sin(ang/2)/.042,2));
      tone.push(tint,tint,tint);
      if(j<42&&i<32){const n=j*33+i;indices.push(n,n+1,n+33,n+1,n+34,n+33);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(tone,3));g.setIndex(indices);g.computeVertexNormals();batch.add(g,cloth);
  const trim=new T.MeshStandardMaterial({color:new T.Color(color).multiplyScalar(.77),roughness:.9,side:T.DoubleSide});
  if(hoodUp){
    const hood=new T.SphereGeometry(1,28,18,Math.PI*.69,Math.PI*1.62);
    hood.scale(.165,.199,.182);hood.rotateY(-.25);
    batch.add(hood,trim,.014,height-.112,-.036);
    const seam=new T.MeshStandardMaterial({color:new T.Color(color).multiplyScalar(.59),roughness:.96});
    for(const x of [-.078,.086]){
      const points=[];
      for(let j=0;j<11;j++){
        const theta=.12+2.7*j/10;
        points.push(vec(x,height-.112+.175*Math.cos(theta),-.038-.152*Math.sin(theta)));
      }
      batch.tube(points,.0037,seam,16);
    }
    const neck=new T.TorusGeometry(.117,.028,7,26);
    neck.scale(1.12,.91,.92);
    batch.add(neck,trim,.014,height-.252,-.02,new T.Euler(Math.PI*.52,0,0));
  } else {
    const collar=new T.TorusGeometry(.112,.035,8,28);
    collar.scale(1,.84,1);batch.add(collar,trim,0,height*.825,-.015,new T.Euler(Math.PI*.53,0,0));
  }
}
export async function addGuests(scene:T.Scene, surfaces:WalkSurface[]) {
  const gltf=await new GLTFLoader().loadAsync(new URL('../assets/hanami/visitors.glb',document.baseURI).href);
  const batch=new GeometryBatch(), metal=new T.MeshStandardMaterial({color:'#676d71',metalness:.64,roughness:.31});
  const binding=new T.MeshStandardMaterial({color:'#47474a',roughness:.8});
  const coats = new Map<string,T.MeshStandardMaterial>();
  for(const guest of guests){
    const ground=surfaces.find(s=>Math.abs(guest.x-s.x)<=s.w/2 && Math.abs(guest.z-s.z)<=s.d/2);
    const foot=ground?.heightAt?.(guest.x,guest.z)??ground?.y??1.30;
    const original=gltf.scene.getObjectByName(guest.model) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
    const torso=original.geometry.clone(), pos=torso.getAttribute('position');
    const height=guest.model==='Male_02'?1.775:guest.model==='Female_01'?1.61:1.678;
    const coat=coats.get(guest.coat)??new T.MeshStandardMaterial({map:original.material.map,roughness:.88});
    coats.set(guest.coat,coat);
    coat.onBeforeCompile=shader=>{
      shader.uniforms.winterTint={value:new T.Color(guest.coat)};
      shader.vertexShader='varying vec3 garmentPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngarmentPosition=position;');
      shader.fragmentShader='uniform vec3 winterTint; varying vec3 garmentPosition;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        float h=garmentPosition.y / ${height.toFixed(3)};
        float hem=smoothstep(.445,.46,h)*(1.-smoothstep(.802,.858,h));
        float shade=dot(diffuseColor.rgb,vec3(.22,.68,.10));
        float seam=1.-.07*pow(.5+.5*cos(h*101.),9.);
        diffuseColor.rgb=mix(diffuseColor.rgb,winterTint*(.5+1.1*sqrt(shade))*seam,hem);
      `);
    };
    coat.customProgramCacheKey=()=>guest.coat;
    for(let i=0;i<pos.count;i++){
      const y=pos.getY(i),h=y/height;
      if(h>.44 && h<.84){const ease=Math.min(1,(h-.44)*35,(.84-h)*32),puff=1+ease*(.095+.022*Math.cos(h*101));
        pos.setXYZ(i,pos.getX(i)*puff,y,pos.getZ(i)*puff);}
    }
    torso.computeVertexNormals();const person=new T.Mesh(torso,coat);
    person.position.set(guest.x,foot+.005,guest.z);person.rotation.y=guest.turn;person.castShadow=person.receiveShadow=true;scene.add(person);
    if(guest.coat==='#ad263d'||guest.coat==='#dfc1b7') {
      batch.at(guest.x,guest.z,guest.turn,()=>winterParka(batch,guest.coat,height,!guest.umbrella),foot);
    }
    if(guest.umbrella)batch.at(guest.x,guest.z,guest.turn,()=>{
      parasol(batch,canopyCloth(guest.umbrella),metal,binding);
    },foot);
  }
  batch.flush(scene);
}
