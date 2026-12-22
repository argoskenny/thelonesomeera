// Sweep irregular elliptical profiles in bone space. Each finished bone has one
// indexed buffer; finish attributes allow leather, emissive glass, and brass to
// share the draw call. Distances are metres.
import * as T from 'three';

export const TAU = 2 * Math.PI;
export function finish(hex, metal, rough, glow = 0) {
  const c = new T.Color(hex);
  return [c.r, c.g, c.b, metal, rough, glow];
}

export const iron = finish(0x34414a, .78, .32),
  ebony = finish(0x151f24, .61, .4),
  steel = finish(0x9bacb5, .84, .28),
  gold = finish(0xeab66a, .79, .245),
  brass = finish(0xb67737, .77, .345),
  bronze = finish(0x714327, .74, .41),
  copper = finish(0xbc5634, .68, .33),
  hide = finish(0x42271f, .05, .50),
  leather = finish(0x241b1b, .08, .46),
  cord = finish(0xb5885a, .1, .63),
  wool = finish(0x1c292e, .04, .79),
  black = finish(0x100f12, .13, .54),
  silk = finish(0x9d1718, .16, .46),
  crimson = finish(0xf40703, .3, .19, 1.07),
  amber = finish(0xff8632, .18, .16, 3.1),
  cyan = finish(0x4aefff, .23, .22, 2.2);

function distress() {
  const size = 256;
  const pix = new Uint8Array(size * size * 4);
  let seed = 783;
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  for (let i = 0; i < pix.length; i += 4) {
    pix[i] = Math.floor(random() * 255);
    pix[i + 1] = Math.floor(random() * 255);
    pix[i + 2] = random() < .009 ? 255 : 0;
    pix[i + 3] = 255;
  }
  for (let i = 0; i < 930; i++) {
    let x = random() * size, y = random() * size;
    const a = random() ** 3 * TAU, length = 4 + random() ** 4 * 91, strength = random() * 192;
    for (let k = 0; k < length; k++) {
      pix[((Math.floor(y) & 255) * size + (Math.floor(x) & 255)) * 4 + 2] = strength * (1 - k / length);
      x += Math.cos(a); y += Math.sin(a);
    }
  }
  const map = new T.DataTexture(pix, size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipMapLinearFilter; map.magFilter = T.LinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}

const surface = new T.MeshStandardMaterial({vertexColors:true});
let grit;
surface.onBeforeCompile = shader => {
  shader.uniforms.toolMarks = {value: grit ??= distress()};
  const vars = 'varying vec3 vFinish, vLocal, vFace;\n';
  shader.vertexShader = vars + 'attribute vec3 finish;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>', `#include <begin_vertex>
    vFinish = finish;
    vLocal = position;
    vFace = normal;`);
  shader.fragmentShader = vars + 'uniform sampler2D toolMarks;\n' + shader.fragmentShader.replace(
    '#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
    vec3 weights = vFace * vFace;
    weights /= max(dot(weights, vec3(1.)), 0.0001);
    vec3 uv3 = vLocal * 4.2;
    vec3 wear = texture2D(toolMarks, uv3.zy).rgb * weights.x
              + texture2D(toolMarks, uv3.xz).rgb * weights.y
              + texture2D(toolMarks, uv3.xy).rgb * weights.z;
    float grime = texture2D(toolMarks, (uv3.xy + vec2(.48,.82)*uv3.z)*.094).r;
    metalnessFactor = vFinish.x;
    roughnessFactor = clamp(vFinish.y + (wear.g-.5)*.24 + wear.b*.3 + (grime-.5)*.25, .08, .95);
    totalEmissiveRadiance += diffuseColor.rgb * vFinish.z;
    diffuseColor.rgb *= .64 + wear.r*.36 + grime*.36;
    diffuseColor.rgb += vec3(.15,.124,.097) * wear.b * (.29+vFinish.x);`
  );
};

export class Forge {
  constructor() {
    this.position = []; this.color = []; this.finish = []; this.index = [];
  }
  vertex(x,y,z, m, light) {
    this.position.push(x,y,z);
    this.color.push(m[0]*light, m[1]*light, m[2]*light);
    this.finish.push(m[3],m[4],m[5]);
  }
  // Knot [x,y,z,half-width,half-depth,occlusion]. The initial frame is
  // parallel transported so trim and creases never twist along the sweep.
  loft(m, path, n=12, e=1) {
    return this.sweep(m,path,n,e,[0,Math.sign(path.at(-1)[1]-path[0][1]),0]);
  }
  sweep(m, path, n=12, e=1, axis=null) {
    const base = this.position.length/3;
    const t = new T.Vector3(), u = new T.Vector3(1,0,0), v = new T.Vector3();
    for (let j=0;j<path.length;j++) {
      const k=path[j], prev=path[Math.max(0,j-1)], next=path[Math.min(path.length-1,j+1)];
      if (axis) t.fromArray(axis);
      else t.set(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]).normalize();
      if(!j && Math.abs(t.x)>.94) u.set(0,0,1);
      v.crossVectors(t,u).normalize(); u.crossVectors(v,t);
      const offset = base+j*n;
      for(let i=0;i<n;i++){
        const a=(i+.5)*TAU/n, c=Math.cos(a), s=Math.sin(a);
        const x=Math.sign(c)*Math.pow(Math.abs(c),e)*k[3], y=Math.sign(s)*Math.pow(Math.abs(s),e)*(k[4]??k[3]);
        this.vertex(k[0]+u.x*x+v.x*y, k[1]+u.y*x+v.y*y, k[2]+u.z*x+v.z*y, m, k[5]??1);
        const a0=offset+i,a1=offset+(i+1)%n;
        if(j) this.index.push(a0-n,a1-n,a0, a1-n,a1,a0);
      }
    }
    const tip = base+n*(path.length-1);
    for(let i=1;i<n-1;i++) this.index.push(base,base+i+1,base+i,tip,tip+i,tip+i+1);
    return this;
  }
  pipe(m, r, points, n=8) { return this.sweep(m, points.map(p => [...p.slice(0,3),r]),n); }
  pin(m, x,y,z,rx,ry,rz,n=10,e=1) {
    const path=[];
    const count = Math.max(4,n>>1);
    for(let i=0;i<=count;i++){
      const a=(i/count-.5)*3.10;
      path.push([x,y+Math.sin(a)*ry,z,rx*Math.cos(a),rz*Math.cos(a)]);
    }
    return this.sweep(m,path,n,e);
  }
  band(m,z,r,d,y=0,x=0,ratio=1,n=16){
    const f=Math.min(.0013,d*.22,r*.15);
    return this.sweep(m,[[z-d*.5,r-f,.67],[z-d*.5+f,r,1],[z+d*.5-f,r,1],[z+d*.5,r-f,.79]].map(
      ([z0,r0,l])=>[x,y,z0,r0,r0*ratio,l]
    ),n);
  }
  mesh(parent, ...poses) {
    const g = new T.BufferGeometry();
    for (const key of ['position','color','finish']) g.setAttribute(key,new T.Float32BufferAttribute(this[key],3));
    g.setIndex(this.index); g.computeVertexNormals();
    for(const morph of poses) {
      const alt=new T.BufferGeometry();
      alt.setAttribute('position',new T.Float32BufferAttribute(morph.position,3));
      alt.setIndex(g.index); alt.computeVertexNormals();
      (g.morphAttributes.position??=[]).push(alt.attributes.position);
      (g.morphAttributes.normal??=[]).push(alt.attributes.normal);
    }
    const mesh = new T.Mesh(g,surface);
    parent?.add(mesh);
    return mesh;
  }
}
