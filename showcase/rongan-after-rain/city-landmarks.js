import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {frontage} from './city-batch.js';

function roofProfile(x,z,width,depth,rise){
  const u=x/(width/2), v=Math.min(1,Math.abs(z/(depth/2)));
  return rise*Math.pow(1-v,1.72) + .48*Math.pow(Math.abs(u),4)*(.55+.45*v);
}

// The curved clay courses, raised ridge and rafter ends share the same roof profile.
function tiledRoof(front,width,depth,rise,eaveY,centerZ){
  const {put}=front;
  const courses=Math.ceil(width/.19),nx=courses*6,nz=Math.ceil(depth/.21);
  const positions=[],indices=[],colours=[];
  const tile=new THREE.Color();
  for(let iz=0;iz<=nz;iz++){
    const z=(iz/nz-.5)*depth;
    for(let ix=0;ix<=nx;ix++){
      const x=(ix/nx-.5)*width;
      const rib=.052*(1+Math.cos(ix*Math.PI/3))*.5;
      positions.push(x,roofProfile(x,z,width,depth,rise)+rib,z);
      const shade=.84+.10*Math.cos(Math.floor(ix/6)*41.2)+.025*Math.cos(iz*12.9);
      tile.set('#708271').multiplyScalar(shade);colours.push(tile.r,tile.g,tile.b);
      if(ix<nx && iz<nz){
        const i=ix+(nx+1)*iz;
        indices.push(i,i+nx+1,i+1,i+1,i+nx+1,i+nx+2);
      }
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));g.setIndex(indices);g.computeVertexNormals();
  const glaze=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.06,side:THREE.DoubleSide});
  put(g,glaze,0,eaveY,centerZ,1,1,1,'#ffffff');
  const curve=(points,r,mat,col)=>{
    const local=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    put(new THREE.TubeGeometry(local,points.length*3,r,7,false),mat,0,eaveY,centerZ,1,1,1,col);
  };
  for(const edge of [-1,1]){
    const z=edge*depth/2;
    const ends=Array.from({length:13},(_,i)=>{const x=width*(i/12-.5);return [x,roofProfile(x,z,width,depth,rise)-.04,z];});
    curve(ends,.10,'paint','#813c31');
    curve(ends.map(([x,y,z])=>[x,y-.105,z-.02*edge]),.048,'metal','#b7995d');
    // Exposed round tile ends make the eaves read in silhouette from the street.
    for(let i=0;i<=courses;i++){
      const x=(i/courses-.5)*width;
      put('tube','paint',x,eaveY+roofProfile(x,z,width,depth,rise)+.024,centerZ+z,.101,.10,.101,'#77816a',0,Math.PI/2);
    }
  }
  const ridge=Array.from({length:15},(_,i)=>{
    const x=width*(i/14-.5),u=Math.abs(i/7-1);
    return [x,rise+.14+.66*u**4,0];
  });
  curve(ridge,.107,'paint','#9e6850');
  for(const s of [-1,1]){
    // Forked swallowtail ridge tips project above the adjoining tiled townhouses.
    const x=width/2,y=rise+.75;
    curve([[s*(x-.34),y-.23,0],[s*x,y,0],[s*(x+.21),y+.28,.04],[s*(x+.27),y+.48,.13]],.070,'paint','#a95642');
    curve([[s*(x-.18),y-.16,0],[s*(x+.04),y+.02,-.05],[s*(x+.18),y+.21,-.19]],.045,'paint','#ba9162');
  }
}

export function addTempleRoofs(batch,b){
  const f=b.d/2,front=frontage(batch,b),{put}=front;
  tiledRoof(front,b.w+.41,b.d*.76,1.22,b.h+.38,-.38);
  tiledRoof(front,b.w+.68,2.48,.67,3.57,f+.28);
  for(const s of [-1,1]){
    const x=s*b.w*.40;
    for(let tier=0;tier<3;tier++){
      put('box','paint',x,2.98+tier*.16,f+.56,.47+tier*.29,.16,.62+tier*.19,'#904e34');
      put('box','paint',x,3.055+tier*.16,f+.56,.34+tier*.32,.055,.70+tier*.22,'#b58d52');
    }
  }
}

const glyphs=[
  ['1,3 4,3','2.5,1 2.5,9','2.5,3 1,7','2.5,4 4,6','6.5,.7 7.2,1.5','4.6,3.2 4.6,2 9.4,2 9.1,3.1','6.2,3.2 4.8,4.5','7.8,3.2 9.2,4.5','4.2,6.5 6.9,4.4 9.6,6.5','5.2,6.5 8.7,6.5 8.7,9 5.2,9 5.2,6.5'],
  ['4.4,.7 5.3,1.7','1.2,3.5 1.2,2.2 8.9,2.2 8.5,3.5','4.2,3.4 2.8,6.3 7.1,7.8 8.4,8.8','1.1,5 9,5','7.4,5.1 6.6,6.5 5,7.8 2,8.9'],
  ['1,3.8 9,3.8','5.1,.7 5,3.6 4.2,5.7 2.8,7.7 1,9','5,4 6,5.9 7.1,7.6 9,9'],
  ['2,1 2.9,2','1,2.9 4.8,2.9','2.4,3.1 2.3,5.7 1.7,7.5 .9,9','2.4,4.9 4.1,4.9 3.8,8.4 3.2,9 2.6,8.4','6.3,1 5.3,3.3 4.6,4.1','5.9,2.5 9.3,2.5','8.7,3.6 7.2,4.4 5.4,5.1','6,4.9 6,8.9 7.3,8.1','7.1,4.6 7.5,6.4 8.6,8.1 9.6,8.9','9.2,5.1 7.7,6.2'],
  ['2.1,.8 3,1.7','1.1,2.6 4.3,2.6 3.5,4.2 1.1,6.3','2.9,4.8 2.9,9','3,4.8 4.6,6.2','5.1,4 9.2,4','7.1,1 7.1,8.5','4.7,8.6 9.6,8.6']
];

export function addHotelNeon(batch,b){
  const {put}=frontage(batch,b);
  const x=-b.w*.33, z=b.d/2+.96, y=b.h-4.9;
  const h=6.25,w=1.42;
  for(const side of [-1,1]){
    put('box','metal',x,y+side*h*.4,z-.53,.13,.13,1.2,'#655e56');
    put('box','metal',x+side*w*.5,y,z,.044,h+.05,.22,'#b48777');
  }
  put('box','paint',x,y,z,w,h,.24,'#682e2c');
  const sockets=[],tubes=[];
  glyphs.forEach((strokes,index)=>{
    const cy=2.35-index*1.17;
    for(const stroke of strokes){
      const points=stroke.split(' ').map(pair=>{
        const [u,v]=pair.split(',').map(Number);
        return new THREE.Vector3((u-5)*.115,cy+(5-v)*.116,0);
      });
      const path=new THREE.CurvePath();
      for(let i=1;i<points.length;i++)path.add(new THREE.LineCurve3(points[i-1],points[i]));
      sockets.push(new THREE.TubeGeometry(path,Math.max(3,points.length*3),.034,6,false));
      tubes.push(new THREE.TubeGeometry(path,Math.max(3,points.length*3),.022,6,false));
    }
  });
  put(mergeGeometries(sockets),'paint',x,y,z+.144,1,1,1,'#a44637');
  put(mergeGeometries(tubes),'glow',x,y,z+.171,1,1,1,new THREE.Color(3.8,.58,.31));
  for(const chip of [...sockets,...tubes])chip.dispose();
}
