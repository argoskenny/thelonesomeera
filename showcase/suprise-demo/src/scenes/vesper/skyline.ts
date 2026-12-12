import * as THREE from 'three';
import { seededRandom } from '../../shared/geometry';
import type { Palette } from './materials';

const { sin, cos, PI, hypot, round, max, min } = Math;
const tau = PI * 2;
type Point = [number, number, number];
type Finish = 'masonry' | 'dress' | 'slate' | 'lead' | 'gold' | 'tracery' | 'enamel';
type Course = [radius: number, height: number, finish?: Finish, light?: number];

// Two storeys of paired lancets. Repeating whole bays per facet keeps the
// mouldings continuous when a tower changes from a square to an octagon.
function lancets() {
  const width = 768, height = 1024;
  const pixels = new Uint8Array(width*height*4);
  const rand = seededRandom(909);
  // Invert the quadratic sides of each lancet once per scanline. The
  // normalized half-width is 2t-t² and its height is 1.48t+.17t².
  function halfWidth(y: number, radius: number, top: number, base: number) {
    if (y<top || y>=base) return -1;
    const h = (y-top)/radius;
    const t = min(1,2*h/(1.48+Math.sqrt(1.48**2+.68*h)));
    return radius*t*(2-t);
  }
  const frame = [
    [99,38,460,0x80786c], [94,33,444,0xfffaee], [86,43,436,0x63584c],
    [80,49,442,0xeee0c6], [74,58,435,0x32313c],
  ];
  for (let k=0; k<6; k++) {
    const stones = Array.from({length:80},()=>round(202+rand()*35));
    const lit = [rand()>.84,rand()>.84];
    for(let y=0;y<512;y++) {
      const row = y>>5;
      const widths = frame.map(([r,top,base])=>halfWidth(y+.5,r,top,base));
      const outer = halfWidth(y+.5,37,171,432), inner = halfWidth(y+.5,30,182,424);
      const ao = 1-.49*max(0,1-y/51)-.17*max(0,1-Math.abs(y-466)/52);
      const t = min(1,max(0,(y-210)/175));
      const pane = [
        (38+round(t*39))<<16 | (39+round(t*53))<<8 | (55+round(t*51)),
        (131+round(t*108))<<16 | (103+round(t*78))<<8 | (75+round(t*26)),
      ];
      for(let x=0;x<256;x++){
        const px = (k%3)*256+x, py = height-1-((k<3?0:512)+y);
        const index = (py*width+px)*4;
        const dx = Math.abs(x+.5-128);
        const block = x+(row%2)*32;
        const v = stones[row*5+(block>>6)];
        let rgb = block%64===63 || y%32===31 ? 0xaaa59d : v<<16 | (v-3)<<8 | (v-8);
        let shade = ao;
        for(let i=frame.length-1;i>=0;i--) if(dx<=widths[i]){
          rgb=frame[i][3]; shade=1; break;
        }
        const u=Math.abs(dx-36);
        if(u<=outer) rgb=0xafa493;
        if(u<=inner) rgb=0x161524;
        if(u<23 && y>=229 && y<420){
          rgb = u<2 || (y-230)%38<4 ? 0x181725 : pane[Number(lit[x>>7])];
        }
        if(y>109 && y<179 && dx<35) {
          const dy = Math.abs(y+.5-144);
          const side = (dx-17)**2+dy**2, upright = (dy-17)**2+dx**2;
          if ((side>121 && side<289) || (upright>121 && upright<289)) rgb=0xded3be;
        }
        if(y>=441&&y<469) {rgb=y<448?0xfff3db:0x675d52;shade=1;}
        if(y>=494) {rgb=y<499?0x777064:0xfff6e6;shade=1;}
        pixels[index]=(rgb>>16)*shade;
        pixels[index+1]=((rgb>>8)&255)*shade;
        pixels[index+2]=(rgb&255)*shade;
        pixels[index+3]=255;
      }
    }
  }
  const texture = new THREE.DataTexture(pixels,width,height);
  texture.generateMipmaps = true;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function finishes(m: Palette) {
  const palette = {
    masonry: m.wall.clone(), dress: m.trim.clone(), slate: m.slate.clone(),
    lead: m.roof.clone(), gold: m.gold.clone(), tracery: m.stone.clone(),
    enamel: m.glass.clone(),
  };
  palette.tracery.map = lancets();
  palette.tracery.normalMap = null;
  palette.tracery.bumpMap = palette.tracery.map;
  palette.tracery.bumpScale = .13;
  for(const mat of Object.values(palette)) mat.vertexColors = true;
  return palette;
}

// Bake each compass sector into a small set of indexed buffers. Faces use
// separate vertices at arrises so the slate and cut stone stay sharply faceted.
class Batch {
  private position: number[] = [];
  private uv: number[] = [];
  private color: number[] = [];
  private index: number[] = [];
  face(a: Point, b: Point, c: Point, d: Point, value: number, width: number, height: number, u=0, v=0) {
    const i = this.position.length/3;
    this.position.push(...a,...b,...c,...d);
    this.uv.push(u,v,u+width,v,u+width,v+height,u,v+height);
    const lower = value*(height>1?.85:1);
    this.color.push(lower,lower,lower,lower,lower,lower,value,value,value,value,value,value);
    if(a!==b) this.index.push(i,i+1,i+2);
    if(c!==d) this.index.push(i,i+2,i+3);
  }
  addTo(scene: THREE.Scene, material: THREE.Material, name: string) {
    if (!this.index.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(this.position,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(this.color,3));
    geometry.setIndex(this.index);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry,material);
    mesh.name = name;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
}

export function buildSkyline(scene: THREE.Scene, m: Palette) {
  const mats = finishes(m);
  const rand = seededRandom(751812);
  const range = (lo:number,hi:number) => lo+(hi-lo)*rand();

  for(let sector=0; sector<4; sector++) {
    const batches = new Map<Finish,Batch>();
    function batch(key:Finish){
      let b = batches.get(key);
      if (!b) { b=new Batch(); batches.set(key,b); }
      return b;
    }

    // Each course describes the material leading to the next profile point.
    // A zero radius closes the base, a crown, or the point of a needle.
    function sweep(x:number,z:number,n:number,yaw:number,profile:Course[],tint=1,depth=1) {
      const cs = cos(yaw), sn = sin(yaw);
      let last:Point[] = [];
      for(let j=0;j<profile.length;j++) {
        const [r,y] = profile[j];
        const row:Point[] = [];
        const center:Point = [x,y,z];
        for(let k=0;k<n;k++){
          const a = (k-.5)*tau/n;
          const dx = r*sin(a), dz = r*cos(a)*depth;
          row.push(r?[x+dx*cs+dz*sn,y,z+dz*cs-dx*sn]:center);
        }
        if(j>0){
          const [radius,start,mat='masonry',light=1] = profile[j-1];
          const run = hypot(r-radius,y-start);
          const windowed = mat==='tracery';
          const h = windowed ? max(1,round(run/8))/2 : run/5;
          const target = batch(mat);
          for(let k=0;k<n;k++) {
            const next=(k+1)%n, p=last[k], q=last[next], l=row[k], t=row[next];
            const side = max(hypot(p[0]-q[0],p[2]-q[2]),hypot(t[0]-l[0],t[2]-l[2]));
            target.face(p,q,t,l,light*tint,windowed?max(1,round(side/4.2))/3:side/5,h,
              windowed?(k%3)/3:0,windowed?(k%2)/2:0);
          }
        }
        last=row;
      }
    }

    function needle(x:number,z:number,r:number,base:number,top:number,bright:number) {
      const neck = base+(top-base)*.54;
      sweep(x,z,5,0,[
        [0,base,'masonry'],[r,base,'dress'],[r*.79,neck,'gold'],
        [r,neck+.4,'lead'],[r*.1,top-2.4,'gold'],[0,top],
      ],bright);
    }

    function turret(x:number,z:number,r:number,top:number,bright:number,ornate=false){
      const n = rand()<.38?4:rand()<.5?6:8;
      const yaw = range(-.44,.44);
      const variation = cos(x*.23+z);
      const eaves = top-min(top*.48,r*range(3.8,6.9));
      top+=r*(.82+variation*.78);
      r*=.755+.086*variation;
      const courses:Course[]=[
        [0,-5,'masonry'],[r*1.09,-5,'masonry'],[r,eaves*.49,'tracery'],
        [r,eaves*.83,'dress'],[r*1.08,eaves*.83+.65,'tracery'],
        [r*1.08,eaves-.8,'dress'],[r*1.14,eaves,rand()<.7?'lead':'slate'],
        [r*.84,eaves+(top-eaves)*.16,'lead'],[r*.065,top-6,'gold'],
        [r*.046,top-5.8,'lead'],[0,top],
      ];
      sweep(x,z,n,yaw,courses,bright*(.49+.23*sin(x*.59-z)));
      if(ornate){
        for(let k=0;k<n;k+=n===4?1:2){
          const angle = yaw+(k-.5)*tau/n;
          needle(x+r*sin(angle),z+r*cos(angle),r*.17,eaves*.66,eaves+r*1.9,bright);
        }
      }
    }

    // A covered gallery with a pointed masonry arch, open on both sides.
    function bridge(x0:number,z0:number,x1:number,z1:number,y:number,span:number) {
      const length=hypot(x1-x0,z1-z0);
      const dx=(x1-x0)/length,dz=(z1-z0)/length;
      const point=(x:number,h:number,d:number):Point=>[x0+dx*x-dz*d,y+h,z0+dz*x+dx*d];
      const stone=batch('masonry'), trim=batch('dress'), ledge=batch('lead');
      const start=(length-span)*.5;
      const down=(s:number)=>-span*(.065+.58*(1-Math.sqrt(1-s*s))+.17*s);
      for(let i=0;i<20;i++){
        const a=start+i*span/20,b=start+(i+1)*span/20;
        const ha=down(Math.abs(i-10)/10),hb=down(Math.abs(i-9)/10);
        for(const side of [-1,1]){
          const d=side*2.6;
          const p=point(a,ha,d),q=point(b,hb,d),s=point(a,0,d),t=point(b,0,d);
          if(side===1) stone.face(p,q,t,s,.98,.6,.65);
          else stone.face(q,p,s,t,.98,.6,.65);
          const first=side===1?a:b,last=side===1?b:a;
          const low=side===1?ha:hb,high=side===1?hb:ha;
          const ridge=side*2.73;
          trim.face(point(first,low,ridge),point(last,high,ridge),
            point(last,high+.62,d),point(first,low+.62,d),i%2===0?.87:1,.3,.25);
          trim.face(point(first,low,d),point(last,high,d),
            point(last,high,ridge),point(first,low,ridge),.7,.3,.25);
        }
        stone.face(point(a,ha,-2.6),point(b,hb,-2.6),point(b,hb,2.6),point(a,ha,2.6),.61,.4,1.5);
      }
      for(const x of [start,length-start]){
        const [px,,pz] = point(x,0,0);
        sweep(px,pz,4,-Math.atan2(dz,dx),[
          [0,-5,'masonry'],[2.7,-5,'masonry'],[2.4,y+down(1)-2,'dress'],
          [2.8,y+down(1),'masonry'],[2.8,y,'dress'],[0,y],
        ],.84,1.6);
      }
      for(const [lo,hi,surface] of [[0,.6,trim],[.6,4.8,batch('tracery')],[4.8,5.4,trim]] as const){
        for(const side of [-1,1]){
          const d = side*(lo===.6?2.35:2.85);
          const left = side===1?0:length,right=length-left;
          surface.face(point(left,lo,d),point(right,lo,d),point(right,hi,d),point(left,hi,d),1,
            round(length/4)/3,.5);
        }
      }
      for(const [height,d] of [[0,2.85],[.6,-2.85],[4.8,2.85],[5.4,3.1]]){
        trim.face(point(0,height,-d),point(length,height,-d),
          point(length,height,d),point(0,height,d),.82,length/4,1);
      }
      for (const side of [-1,1]){
        const d=3.1*side,left=side===1?0:length,right=length-left;
        ledge.face(point(left,5.4,d),point(right,5.4,d),point(right,9,0),point(left,9,0),1,length/6,1);
        const bays=round(length/4);
        for(let i=1;i<bays;i++){
          const [px,,pz]=point(length*i/bays,0,side*2.38);
          sweep(px,pz,4,-Math.atan2(dz,dx),[
            [.46,y+.5,'dress'],[.35,y+4.3,'gold'],[.52,y+4.9,'dress'],[0,y+5.1],
          ]);
        }
      }
    }

    function dial(x:number,z:number,y:number,yaw:number,r:number) {
      const point=(angle:number,radius:number,depth:number):Point=>[
        x+cos(yaw)*sin(angle)*radius+sin(yaw)*depth,
        y+cos(angle)*radius,
        z-sin(yaw)*sin(angle)*radius+cos(yaw)*depth,
      ];
      const center=point(0,0,0);
      for(let i=0;i<48;i++){
        const a=tau*i/48,b=tau*(i+1)/48;
        // Set the dial clear of the corner piers on a projecting drum.
        batch('masonry').face(point(a,r*1.12,-.21),point(b,r*1.12,-.21),
          point(b,r*1.12,-r*.82),point(a,r*1.12,-r*.82),1,.24,.55);
        batch('enamel').face(center,center,point(b,r,0),point(a,r,0),.4,1,1);
        batch('gold').face(point(a,r*.94,.19),point(b,r*.94,.19),point(b,r*1.04,.19),point(a,r*1.04,.19),1,.3,.3);
        batch('dress').face(point(a,r*1.04,.19),point(b,r*1.04,.19),point(b,r*1.12,-.21),point(a,r*1.12,-.21),1,.3,.3);
        const mark = i%4===0?.043:.012, radius=i%4===0?.69:.81;
        batch('gold').face(point(a-mark,r*radius,.05),point(a+mark,r*radius,.05),
          point(a+mark,r*.88,.05),point(a-mark,r*.88,.05),1,.2,.4);
      }
      for(const [a,size] of [[-.88,.56],[1.01,.84]]){
        batch('gold').face(point(a-PI/2,.17,.13),point(a+PI/2,.17,.13),point(a+.028,r*size,.13),point(a-.028,r*size,.13),1,.2,1);
      }
    }

    // Raised seams run on each arris. The little gables project through the
    // roof slope, breaking up the long unlit faces of the larger spires.
    function dormers(x:number,z:number,r:number,yaw:number,n:number,eaves:number,top:number) {
      const knee=eaves+(top-eaves)*.13;
      for(let k=0;k<n;k++){
        const angle=yaw+k*tau/n;
        const vertex=(a:number,u:number,y:number,d:number):Point=>[
          x+cos(a)*u+sin(a)*d,y,z-sin(a)*u+cos(a)*d,
        ];
        const edge=angle-PI/n;
        for(const [y1,y2,r1,r2] of [[eaves,knee,1.16,.91],[knee,top-10,.91,.065]]){
          const a=vertex(edge,-.145*r1,y1,r*r1+.04);
          const b=vertex(edge,.145*r1,y1,r*r1+.04);
          const c=vertex(edge,.145*r2,y2,r*r2+.04);
          const d=vertex(edge,-.145*r2,y2,r*r2+.04);
          batch('dress').face(a,b,c,d,.46,.16,(y2-y1)/4);
        }
        const w=r*sin(PI/n)*.56,h=r*.6;
        const face=r*cos(PI/n)*1.16+.21;
        const pt=(u:number,y:number,z=0)=>vertex(angle,u,eaves+y,face+z);
        const cap=pt(0,h);
        batch('dress').face(pt(-w,-.87),pt(w,-.87),cap,cap,.85,w/2,h/4);
        const recess=pt(0,h*.68,.075);
        batch('enamel').face(pt(-w*.61,-.44,.075),pt(w*.61,-.44,.075),recess,recess,.48,.5,.5);
        for(const side of [-1,1]){
          const back=-r*.48, a=side===1?.13:back, b=side===1?back:.13;
          batch('slate').face(pt(side*w,-.87,a),pt(side*w,-.87,b),pt(0,h,b),pt(0,h,a),.9,1,h/4);
          const l=side===1?0:-w,t=side===1?w:0;
          const lo=side===1?h:-.87,hi=side===1?-.87:h;
          batch('gold').face(pt(l,lo-.27,.13),pt(t,hi-.27,.13),
            pt(t,hi,.13),pt(l,lo,.13),1,1,.1);
        }
      }
    }

    function highTower(x:number,z:number,r:number,top:number,eaves:number,n:number,clock=false) {
      const yaw=clock?-.27:range(-.31,.31);
      const variation=cos(x*.42+z*.56);
      r*=clock?.85:.77+.072*variation;
      top+=clock?4:7+5*variation;
      if (!clock) eaves-=r*(.21+.19*variation);
      const base=eaves-r*3.1;
      sweep(x,z,n,yaw,[
        [0,-5,'masonry'],[r*1.1,-5,'masonry'],[r*1.1,base*.63,'tracery',.83],
        [r*1.07,base,'dress'],[r*1.17,base+1.1,'masonry'],
        [r*1.17,base+2,'dress'],[r,base+2.3,'tracery'],
        [r,eaves-r*1.42,'dress'],[r*1.08,eaves-r*1.36,'gold'],
        [r*1.08,eaves-r*1.31,'tracery'],[r*1.04,eaves-2.4,'dress'],
        [r*1.14,eaves-1,'masonry'],[r*1.15,eaves-.58,'gold'],
        [r*1.12,eaves,'dress'],[0,eaves],
      ],clock?.73:.68+.27*sin(x*.08+1.7));
      for(let j=0;j<n;j++) {
        const phi=yaw+(j-.5)*tau/n;
        const offset=(v:number):[number,number]=>[x+sin(phi)*v*r,z+cos(phi)*v*r];
        const [cx,cz]=offset(1.04);
        const h=eaves+(j%2?1.34:2.26)*r;
        sweep(cx,cz,5,phi,[
          [0,-5,'masonry'],[r*.23,-5,'masonry'],[r*.19,base-2,'dress'],
          [r*.225,base+.4,'masonry'],[r*.148,base+2.4,'dress'],
          [r*.148,eaves-1,'gold'],[r*.174,eaves,'tracery'],
          [r*.135,eaves+r*.43,'dress'],[r*.145,eaves+r*.48,'lead'],
          [r*.024,h-4,'gold'],[0,h],
        ]);
        if(clock&&j%2===0) {
          const angle=yaw+j*tau/n;
          const d=r*1.14;
          dial(x+sin(angle)*d,z+cos(angle)*d,eaves-r*2.13,angle,r*.31);
        }
        if(n===4||r>9.5){
          const [lx,lz]=offset(1.6);
          needle(lx,lz,r*.14,base*.66,base+r*1.65,.94);
          sweep(lx,lz,5,phi,[[0,-5,'masonry'],[r*.2,-5,'dress'],[r*.14,base*.7,'masonry'],[0,base*.7]]);
          const p=(v:number,y:number,w:number):Point=>[
            x+sin(phi)*v*r+cos(phi)*w*r,y,z+cos(phi)*v*r-sin(phi)*w*r,
          ];
          for(let i=0;i<8;i++){
            const a=i/8,b=(i+1)/8;
            const arch=(s:number,t:number,w:number)=>p(1.09+.51*s,base+r*(.83-.96*s-.6*s*s+t),w);
            const f=batch('dress');
            f.face(arch(a,0,.05),arch(a,0,-.05),arch(b,0,-.05),arch(b,0,.05),1,.4,.4);
            f.face(arch(a,-.14,-.05),arch(a,-.14,.05),arch(b,-.14,.05),arch(b,-.14,-.05),.72,.4,.4);
            for(const side of [-.05,.05]){
              const l=side>0?b:a,t=side>0?a:b;
              f.face(arch(l,-.14,side),arch(t,-.14,side),arch(t,0,side),arch(l,0,side),1,.4,.4);
            }
          }
        }
      }
      if(clock){
        const y=eaves+r*1.31;
        for(let k=0;k<12;k++){
          const angle=k*tau/12;
          const px=x+sin(angle)*r*.69,pz=z+cos(angle)*r*.69;
          sweep(px,pz,6,angle,[[1.3,eaves,'dress'],[.93,eaves+2,'dress'],[.93,y-4,'masonry'],[2.27,y,'dress'],[0,y]]);
        }
        sweep(x,z,24,yaw,[
          [0,y,'masonry'],[r*.84,y,'gold'],[r*.85,y+.75,'lead'],
          [r*.78,y+5,'lead'],[r*.61,y+9,'lead'],[r*.24,y+13,'gold'],
          [r*.22,y+13.4,'lead'],[r*.19,y+19,'gold'],[r*.21,y+19.35,'lead'],
          [r*.046,y+21,'gold'],[0,top],
        ]);
      }else{
        const h=top-eaves;
        dormers(x,z,r,yaw,n,eaves,top);
        sweep(x,z,n,yaw,[
          [0,eaves,'dress'],[r*1.16,eaves,'slate'],
          [r*.91,eaves+h*.13,'lead'],[r*.065,top-10,'gold'],
          [r*.08,top-9.6,'lead'],[r*.037,top-9,'gold'],[0,top],
        ]);
      }
    }

    const north=sector===0;
    const world=(u:number,d:number):[number,number]=>{
      if(north) return [u,-d];
      if(sector===1) return [d,u];
      if(sector===2) return [-u,d];
      return [-d,-u];
    };
    // Keep a notch to the west of the twins and raise the eastern citadel
    // in terraces. The far ridge is lower than the individual landmarks.
    const crown=(u:number)=>{
      if(!north) return 128+34*sin(u*.021+sector)+14*cos(u*.051);
      const gap=Math.exp(-(((u+105)/42)**2));
      return 134+min(55,max(0,u*.25))+14*sin(u*.037)-51*gap;
    };
    const radialStart=sector===2?320:sector===0?290:295;
    const extent=north?455:sector===2?448:305;
    const landmarks=[
      [-245,375,9,164,105,6],[-170,365,8,134,94,6],
      [-56,325,13.3,145,95,4],[-29,325,10.7,130,91,4],
      [0,330,8.7,152,116,8],[55,340,13.8,178,119,8],
      [91,332,11.6,133,97,6],[124,368,8,173,124,6],
      [155,355,13.2,211,168,8],[179,335,10.2,160,112,6],
      [214,374,9.4,187,139,4],[246,366,11,197,141,6],
    ];

    for(let layer=0;layer<3;layer++){
      for(let u=-extent;u<extent;){
        const width=min(extent+6-u,range(18,39));
        const pos=u+width/2;
        u+=width-.8;
        const depth=layer===0?14:range(17,29);
        const d=radialStart+depth/2+layer*(sector===2?46:52)+range(0,layer?18:4);
        const [x,z]=world(pos,d);
        const cap=crown(pos);
        const h=min(cap*.71,range(31,55)+layer*cap*.123);
        const r=width/Math.SQRT2, yaw=sector*PI/2;
        sweep(x,z,4,yaw,[
          [0,-5,'masonry'],[r,-5,'masonry'],[r,h*.56,'dress'],
          [r,h*.56+.9,'tracery'],[r,h-1,'dress'],[r*1.05,h,'slate'],
          [r*.74,h+depth*.42,'lead'],[0,h+depth*.62],
        ],range(.64,.98),depth/width);
        if(layer===0){
          const [tx,tz]=world(u,d-3);
          turret(tx,tz,range(4.2,6.8),min(cap*.82,h+range(17,37)),range(.65,1.03));
        }
      }
    }
    // Stagger interlocking lines of spires to avoid concentric silhouettes
    // when the viewer flies off the initial axis.
    for(let layer=0;layer<3;layer++){
      for(let u=-extent;u<extent;u+=range(north?11:17,north?21:28)){
        const spacing=north?66:sector===2?32:43;
        const d=radialStart+range(27,62)+layer*spacing;
        const [x,z]=world(u,d);
        const r=range(3.4,layer===1?11.5:8);
        if(north&&landmarks.some(([lx,ld,lr])=>hypot(x-lx,d-ld)<lr+r+3)) continue;
        const peak=crown(u);
        const h=peak*range(.54,.93)+layer*4;
        turret(x,z,r,h,range(.45,.88)-layer*.07,rand()<.25);
      }
    }

    if(north){
      for(const [x,d,r,top,eaves,n] of landmarks) highTower(x,-d,r,top,eaves,n,x===155);
      bridge(-56,-325,-29,-325,77,13);
      bridge(-29,-325,0,-330,67,16);
      bridge(0,-330,55,-340,81,39);
      bridge(55,-340,91,-332,79,17);
      bridge(124,-368,155,-355,109,17);
      bridge(155,-355,179,-335,96,14);
      bridge(214,-374,246,-366,126,20);
      for(const [u,d,h] of [
        [-233,330,125],[-215,326,119],[-187,368,159],[-157,335,120],
        [-139,370,94],[14,336,128],[30,329,126],[42,341,150],
        [66,342,154],[75,363,140],[109,329,124],[136,349,157],
        [163,371,165],[198,368,172],[225,335,164],[237,380,191],
      ]) turret(u,-d,range(3.6,5.3),h,.82,true);

      // The abbeys form two dense ridges with a lower saddle between them.
      // Dark outer keeps carry clusters of delicate unequal steeples.
      const abbeys = [
        [-324,399,8,160],[-287,425,6,202],[-260,395,7,145],[-245,453,8,131],
        [-221,391,5,154],[-204,403,6,136],[-196,456,8,170],[-176,423,5,142],
        [-162,416,4,137],[-148,433,7,152],[-134,402,6,123],[-127,444,4,112],
        [-112,406,3,98],[-98,429,4,103],[-83,410,4,110],[-66,454,5,122],
        [-43,412,4,118],[-15,396,4,119],[21,388,5,144],[38,410,4,126],
        [54,446,5,140],[87,417,6,134],[100,394,5,143],[125,398,4,154],
        [137,417,6,178],[144,402,5,150],[161,460,8,191],[196,419,5,174],
        [201,396,7,158],[216,405,7,181],[243,413,6,199],[263,430,7,189],
        [274,393,6,201],[302,404,8,161],[312,417,5,195],[337,435,8,192],
      ];
      for (const [x,d,r,top] of abbeys){
        const yaw=sin(x-d), eaves=top-r*(5.35+yaw*1.33),dark=.21+.085*yaw;
        sweep(x,-d,6,yaw,[
          [0,-5,'masonry'],[r*1.12,-5,'masonry'],[r*1.09,eaves*.71,'tracery'],
          [r,eaves-1.4,'dress'],[r*1.08,eaves,'lead'],[r*.56,eaves+(top-eaves)*.36,'lead'],
          [r*.074,top-8,'gold'],[r*.046,top-7.6,'lead'],[0,top],
        ],dark);
        for(const side of [-1,1]){
          const px=x+side*r*1.15,pz=-d+side*r*.28;
          needle(px,pz,r*.387,eaves*.56,eaves+r*(2+side*1.43*yaw),dark);
          sweep(px,pz,4,yaw,[[0,-5,'masonry'],[r*.63,-5,'masonry'],[r*.44,eaves*.64,'masonry'],[0,eaves*.64]],dark);
        }
      }
    } else {
      for(let i=0;i<5;i++){
        const u=(i-2)*extent*.39+range(-29,29), d=radialStart+range(26,55);
        const [x,z]=world(u,d),[bx,bz]=world(u+42,d+14);
        const h=crown(u)*1.18;
        highTower(x,z,range(8,13),h,h*.68,i%2?6:4);
        turret(bx,bz,7,h*.89,.74,true);
        bridge(x,z,bx,bz,h*.42,31);
      }
    }
    for(const [key,group] of batches) group.addTo(scene,mats[key],`Vesper / Upper ward ${sector} / ${key}`);
  }
}
