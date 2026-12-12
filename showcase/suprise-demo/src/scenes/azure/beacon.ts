import * as T from 'three';
import { GeometryBatch, seededRandom, vec } from '../../shared/geometry';
import type { Palette } from './materials';

const tau=2*Math.PI;

// Sweep the silhouette in its own vertical plane. Varying the section along
// the spline lets the same casting process shape antlers, coils and whiskers.
function casting(path:number[][], steps:number, sides=9){
  const curve = new T.CatmullRomCurve3(path.map(([x,y,z])=>vec(x,y,z)));
  const points:number[]=[], indices:number[]=[], uv:number[]=[];
  for(let i=0;i<=steps;i++){
    const t=i/steps,p=curve.getPoint(t),v=curve.getTangent(t);
    const u=vec(v.y,-v.x,0).normalize(),w=v.clone().cross(u);
    const f=t*(path.length-1),k=Math.min(Math.floor(f),path.length-2);
    const r=T.MathUtils.lerp(path[k][3],path[k+1][3],f-k);
    for(let j=0;j<=sides;j++){
      const a=tau*j/sides,q=p.clone().addScaledVector(u,r*Math.cos(a)).addScaledVector(w,r*Math.sin(a));
      points.push(q.x,q.y,q.z);uv.push(j/sides,t*3);
      if(i>0&&j>0){
        const h=i*(sides+1)+j;
        indices.push(h-sides-2,h-sides-1,h-1,h-1,h-sides-1,h);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();return g;
}

export function buildBeacon(scene:T.Scene,m:Palette):void{
  const b=new GeometryBatch(true),rng=seededRandom(397);
  const promontory=new T.Group();
  promontory.name='Observatory of the tide dragon';
  promontory.position.x=-2;scene.add(promontory);
  const box=b.box.bind(b),cyl=b.cylinder.bind(b),add=b.add.bind(b);
  const copper=m.bronze.clone();copper.color.setHex(0x3d746a);copper.metalness=.55;
  const leaf=new T.MeshStandardMaterial({color:0x446523,roughness:.95});
  const moss=leaf.clone();moss.color.setHex(0x1b442b);
  const gem=new T.MeshStandardMaterial({color:0x009b85,emissive:0x00ffc6,emissiveIntensity:1.85,metalness:.25,roughness:.24});
  const flame=new T.MeshStandardMaterial({color:0xffd18a,emissive:0xff7b16,emissiveIntensity:3.4});
  const amber=new T.MeshStandardMaterial({color:0xffbd72,emissive:0xff720a,emissiveIntensity:.84,roughness:.24});
  const halo=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const r=Math.hypot(x-31.5,y-31.5)/31.5;
    halo.set([255,255,255,Math.round(255*Math.pow(Math.max(0,1-r),2.4))],(y*64+x)*4);
  }
  const tex=new T.DataTexture(halo,64,64);tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  function glow(x:number,y:number,z:number,size:number,color:number){
    const light=new T.Sprite(new T.SpriteMaterial({map:tex,color,transparent:true,depthWrite:false,
      toneMapped:false,blending:T.AdditiveBlending}));
    light.scale.set(size,size,1); light.position.set(x,y,z); promontory.add(light);
  }
  const front=new T.Euler(0,0,0);
  const ring=(r:number,d:number,x:number,y:number,z:number,mat:T.Material,n=28)=>b.torus(r,d,x,y,z,mat,front,n);
  const sculpture=(points:number[][],material:T.Material,n=16)=>add(casting(points,n),material);

  // A tide dragon grips the two gimbals of the navigators' orrery.
  b.at(-17,82,.42,()=>{
    const spindle=[[.82,-7],[.82,-6.76],[.6,-6.62],[.55,-6.16],[.43,-6.03],[.42,-5.72],
      [.28,-5.64],[.21,-4.8],[.16,-4.68],[.09,-2.15],[.24,-1.91],[.25,-1.62],[.41,-1.31]];
    add(new T.LatheGeometry(spindle.map(([x,y])=>new T.Vector2(x,y)),24),copper);
    for(const [y,r] of [[-6.78,.81],[-6.16,.58],[-5.7,.46],[-4.72,.24],[-1.76,.28]]){
      cyl(r,r,.09,0,y,0,m.gold,18);
    }
    for(let i=0;i<8;i++)b.at(0,0,tau*i/8,()=>{
      b.sphere(.086,0,-5.98,.44,gem,vec(1,1.7,.5));
      b.beam(vec(0,-5.54,.27),vec(0,-4.84,.21),.044,.05,m.gold);
    });
    const spine=[[1.39,.1,0,.04],[.93,.98,-.03,.31],[.02,1.27,-.03,.34],[-.89,.84,-.02,.26],
      [-1.27,-.18,0,.24],[-.83,-1.01,.04,.27],[.05,-1.57,.13,.32],[.58,-2.15,.02,.26],[.36,-2.75,-.22,.23],
      [-.53,-3.11,-.06,.18],[-.75,-3.73,.13,.15],[-.09,-4.08,.23,.13],[.55,-3.97,.2,.09],[.61,-3.66,.21,.07],[.39,-3.65,.2,.005]];
    sculpture(spine,copper,88);
    // Overlapping lozenge scales follow the tangent of the casting, on both faces.
    const axis=new T.CatmullRomCurve3(spine.map(([x,y,z])=>vec(x,y,z)));
    for(let i=0;i<52;i++){
      const t=.092+i*.0133,p=axis.getPoint(t),v=axis.getTangent(t);
      const a=t*(spine.length-1),j=Math.floor(a);
      const r=T.MathUtils.lerp(spine[j][3],spine[j+1][3],a-j);
      const q=vec(v.y,-v.x,0).normalize(),w=v.clone().cross(q);
      for(let k=0;k<9;k++){
        const theta=(k+.5*(i%2))*tau/9;
        const d=q.clone().multiplyScalar(Math.cos(theta)).addScaledVector(w,Math.sin(theta));
        const spot=p.clone().addScaledVector(d,r*.985);
        const basis=new T.Matrix4().makeBasis(v,d.clone().cross(v),d);
        const g=new T.OctahedronGeometry(1).scale(.159,r*.42,.033);
        g.applyMatrix4(basis);
        add(g,i%9===4?m.gold:k===4?m.bronze:copper,spot.x,spot.y,spot.z);
      }
    }
    sculpture([[-.26,-1.51,.36,.045],[.53,-2.1,.32,.05],[.52,-2.57,.05,.04],[-.53,-3.04,.13,.03],[-.77,-3.66,.29,.014]],m.gold);
    for(let j=0;j<14;j++){
      const a=.16+j*.269,dx=Math.cos(a),dy=Math.sin(a),r=1.31;
      const h=.42+.54*Math.max(dy,0);
      sculpture([[r*dx,r*dy,-.18,.125],[dx*(r+.18)-dy*.09,dy*(r+.18)+dx*.09,-.2,.09],
        [dx*(r+h)-dy*.28,dy*(r+h)+dx*.28,-.35,.003]],j%3?copper:m.gold,8);
      b.sphere(.058,1.25*dx,1.25*dy,.247,m.gold);
    }
    for(const side of [-1,1]){
      const s=side;
      sculpture([[.84,.94,.14*s,.14],[.55,1.6,.19*s,.084],[.61,2.03,.32*s,.001]],m.gold,10);
      sculpture([[1.37,.46,.12*s,.043],[1.93,.41,.35*s,.035],[2.11,-.12,.49*s,.016],[1.93,-.32,.57*s,.001]],m.gold,12);
      b.sphere(.145,1.11,.79,s*.33,m.bronze,vec(1.22,.84,.55));
      b.sphere(.079,1.14,.8,s*.397,gem);
      b.sphere(.057,1.69,.36,s*.19,m.shadow);
      sculpture([[.6,1.17,s*.18,.07],[1.15,.98,s*.39,.058],[1.51,.57,s*.27,.01]],m.gold,10);
    }
    b.sphere(.4,1.06,.73,0,copper,vec(1.27,.9,1));
    sculpture([[1,.71,0,.33],[1.45,.57,0,.225],[1.72,.31,0,.23],[1.73,.22,0,.04]],copper);
    sculpture([[1.04,.52,0,.12],[1.26,.25,0,.121],[1.65,.12,0,.05]],m.bronze);
    ring(.98,.096,0,0,0,m.bronze);ring(.89,.036,0,0,.081,m.gold);
    ring(.69,.02,0,0,.023,gem,48);
    add(new T.TorusGeometry(.89,.055,6,36),m.gold,0,0,0,new T.Euler(.23,1.01,.37));
    add(new T.TorusGeometry(.88,.043,6,36),copper,0,0,0,new T.Euler(1.26,-.65,.14));
    for(let i=0;i<12;i++){
      const a=tau*i/12,dx=Math.cos(a),dy=Math.sin(a);
      b.beam(vec(.39*dx,.39*dy,.1),vec(.99*dx,.99*dy,.01),.057,.067,m.gold);
      add(new T.OctahedronGeometry(.083),gem,dx,dy,.085);
    }
    b.sphere(.41,0,0,.06,gem); ring(.439,.054,0,0,.1,m.gold,40);
    for(let i=0;i<60;i++){
      const a=tau*i/60,dx=Math.cos(a),dy=Math.sin(a);
      const inner=i%5?.795:.76;
      b.beam(vec(inner*dx,inner*dy,.108),vec(.876*dx,.876*dy,.108),.018,.024,m.gold);
    }
    for(const s of [-1,1]){
      for(let i=0;i<4;i++){
        const x=1.377+i*.074;
        cyl(.027,.004,.084,x,.253-i*.024,s*.095,m.trim,6);
      }
      sculpture([[1.07,.85,.23*s,.112],[.68,1.12,.54*s,.053],[.33,1.27,.73*s,.001]],copper);
      sculpture([[1.11,.89,.24*s,.035],[.79,1.2,.53*s,.026],[.39,1.34,.73*s,.001]],m.gold,9);
      sculpture([[1.14,.53,.22*s,.042],[1,.2,.4*s,.031],[1.27,-.15,.55*s,.026],[1.19,-.42,.64*s,.001]],copper,10);
    }
    for(const r of [.95,1.6,1.72]){
      b.torus(r,.026,0,-6.862,0,m.gold,undefined,50);
    }
    for(let i=0;i<24;i++)b.at(0,0,i*tau/24,()=>{
      const h=i%6===0?.88:i%3===0?.65:.35;
      const inlay=new T.OctahedronGeometry(1).scale(.096,.024,h*.48);
      add(inlay,i%3?m.gold:copper,0,-6.86,1.1+h*.48);
    });
  },89);
  glow(-16.78,89,82.54,5.1,0x02ffc5);

  function vine(x:number,y:number,z:number,n:number){
    const bend=.6*(rng()-.5),phase=rng()*tau;
    for(let j=0;j<n;j++){
      const dx=x+Math.sin(j*.6+phase)*.13+bend*j/n;
      const size=.085+rng()*.136;
      const g=new T.OctahedronGeometry(size);
      g.scale(.48,1,.35);
      add(g,rng()>.54?leaf:moss,dx,y-j*.105,z+rng()*.18,
        new T.Euler(.16+rng()*.84,rng()*1.8,(j%2?1:-1)*(.3+rng()*.88)));
    }
  }
  function lamp(x:number,y:number,z:number){
    cyl(.12,.22,.64,x,y+.32,z,copper,8);
    cyl(.19,.12,.16,x,y+.72,z,m.gold,8);
    cyl(.15,.25,.25,x,y+.9,z,m.bronze,8);
    b.sphere(.2,x,y+1.31,z,flame,vec(.87,1.72,.87));
    for(const v of [-1,1])ring(.43,.035,x,y+1.34,z+.06*v,m.gold,16);
    cyl(0,.1,.43,x,y+1.94,z,m.gold,8);
  }
  function arch(y:number,z:number,width:number,straight:number,lit:boolean,thin=false){
    const r=width/2;
    const pane=lit?amber:m.glass;
    box(width,straight,.155,0,y+straight*.5,z,pane);
    add(new T.CircleGeometry(r,12,0,Math.PI),pane,0,y+straight,z+.078);
    add(new T.RingGeometry(r,r+.16,15,1,0,Math.PI),m.trim,0,y+straight,z+.16);
    if(!thin){
      add(new T.TorusGeometry(r+.17,.091,5,16,Math.PI),m.wall,0,y+straight,z+.111);
      for(let j=1;j<12;j++){
        const a=Math.PI*j/12,c=Math.cos(a),s=Math.sin(a);
        b.beam(vec(c*r,y+straight+r*s,z+.17),vec(c*(r+.24),y+straight+(r+.24)*s,z+.17),.027,.091,m.dark);
      }
      for(const v of [-1,1]){
        add(new T.TorusGeometry(r*.43,.031,4,12,Math.PI),m.bronze,v*r*.49,y+straight,z+.154);
        for(let i=0;i<3;i++){
          const yy=y+(i+.16)*straight/3;
          b.beam(vec(0,yy,z+.121),vec(r*.86*v,yy+straight*.16,z+.121),.023,.022,m.bronze);
          b.beam(vec(r*.86*v,yy+straight*.16,z+.121),vec(0,yy+straight*.33,z+.121),.023,.022,m.bronze);
        }
      }
      ring(.149,.033,0,y+straight+.32,z+.158,m.bronze,14);
      box(.26,.31,.42,0,y+straight+r+.146,z+.109,m.trim);
    }
    for(const v of [-1,1]){
      box(.15,straight,.31,(r+.075)*v,y+straight*.5,z+.091,m.trim);
      if(!thin)cyl(.107,.165,straight,(r+.26)*v,y+straight*.5,z+.15,m.wall,7);
      box(thin?.21:.41,.17,.41,v*(r+.16),y+straight,z+.09,m.light);
    }
    box(width+.56,.21,.48,0,y-.074,z+.085,m.wall);
    box(.084,straight+r,.113,0,y+(straight+r)/2,z+.122,m.bronze);
    for(const h of [.46,1])box(width,.067,.11,0,y+straight*h,z+.122,m.bronze);
  }

  b.at(-20,82,0,()=>{
    // Octagonal gatehouse on the rock, with a timber lantern story and a
    // darker masonry base. The top landing is open all the way around.
    cyl(4.1,5.8,53,0,25.5,0,m.dark,12);
    for(let i=0;i<12;i++)b.at(0,0,tau*i/12,()=>{
      const h=41+rng()*14;
      cyl(.75,2.1,h,0,h/2-1,4.55,i%3?m.dark:m.wall,6);
    });
    for(const [r1,r2,y,h,mat] of [
      [5.1,4.1,52,2,m.wall],[5.14,5.14,54,.4,m.trim],[4.82,4.82,54.4,13.6,m.wall],
      [5.1,5.25,68,.31,m.trim],[4.23,5.36,68.31,1.4,m.roof],[4.28,4.28,69.71,.2,m.gold],
      [4.2,4.2,69.91,9.7,m.dark],[4.9,4.22,79.61,1.28,m.wall],[5.32,4.9,80.89,.32,m.trim],
      [5.33,5.33,81.21,.22,m.bronze],[5.6,5.33,81.43,.32,m.wall],[5.6,5.6,81.75,.25,m.trim],
      [5.49,5.49,82,.13,m.dark],
    ] as const)cyl(r1,r2,h,0,y+h/2,0,mat,12);
    for(let i=0;i<12;i++)b.at(0,0,(i+.5)*tau/12,()=>{
      if(i!==1)arch(71.1,4.075,1.18,2.6,i%3!==1);
      arch(75.96,4.075,1.2,2.15,i%3!==2);
      for(const y of [54.86,59.46,64.06])arch(y,4.68,1.14,2.13,rng()>.54,true);
      box(.43,13.5,.35,1.24,61.2,4.52,m.trim);
      box(.38,9.9,.33,1.07,74.9,3.99,m.wall);
      for(const y of [58.89,63.5])box(2.57,.3,.53,0,y,4.61,m.trim);
      b.beam(vec(1.06,78.4,4),vec(1.36,81.55,5.21),.32,.4,m.wall);
      for(let j=0;j<5;j++)vine((rng()-.5)*2.58,81.58,5.4,5+Math.round(rng()*21));
      for(const y of [69.97,74.98,75.33,79.22])box(2.26,.11,.316,0,y,4.045,m.bronze);
      for(let j=0;j<6;j++){
        const x=-1.17+j*.47;
        b.beam(vec(x,81.03,5.04),vec(x,81.57,5.31),.17,.24,m.wall);
      }
      b.beam(vec(0,68.3,5.365),vec(0,69.72,4.232),.069,.08,copper);
      b.beam(vec(1.39,68.3,5.21),vec(1.12,69.72,4.132),.069,.08,copper);
      // Pierced, heart-shaped brass parapets.
      for(let j=-1;j<=1;j++){
        const x=j*.9;
        for(const v of [-1,1]){
          b.tube([vec(x,82.32,5.25),vec(x+v*.28,82.87,5.25),vec(x+v*.21,83.14,5.25),vec(x,83,5.25)],.053,copper,8);
        }
        cyl(.046,.083,.68,x,82.54,5.25,m.bronze,5);
        add(new T.OctahedronGeometry(.105),j?m.gold:gem,x,82.71,5.25);
      }
      box(2.83,.088,.127,0,83.17,5.25,m.gold);
      cyl(.094,.157,1.38,1.407,82.77,5.25,m.bronze,6);
      add(new T.OctahedronGeometry(.17).scale(1,1.64,1),m.gold,1.407,83.48,5.25);
    });
    // The easterly feeder spills onto a separate animated water sheet.
    b.at(0,-2,Math.PI/2,()=>{
      box(2.95,.36,2.8,0,72.8,3.6,m.dark);
      box(2.5,.035,1.8,0,72.98,4.08,copper);
      for(const v of [-1,1]){
        box(.34,.73,2.3,v*1.42,73.11,3.95,m.wall);
        box(.4,.16,2.45,v*1.42,73.53,3.95,m.trim);
        b.beam(vec(v*1.41,70.5,3.56),vec(v*1.41,72.85,4.93),.55,.52,m.wall);
      }
    });
    for(let j=0;j<84;j++)b.at(0,0,.53-j*.079,()=>{
      const h=70-j*.171;
      box(.56,.29,1.5,0,h-.145,5.78,m.wall);
      box(.57,.095,1.53,0,h-.036,5.79,m.trim);
      cyl(.04,.056,1.06,0,h+.46,6.49,copper,6);
      b.beam(vec(-.259,h+.95,6.49),vec(.259,h+1.12,6.49),.077,.093,m.bronze);
      if(j%7===0)b.beam(vec(0,h-.28,6.38),vec(0,h-2.06,4.57),.25,.25,m.dark);
    });
    b.at(0,0,Math.PI/4,()=>{
      box(2.65,.31,2.773,0,69.844,5.055,m.wall);
      box(2.72,.133,2.829,0,69.939,5.055,m.trim);
      for(const s of [-1,1]){
        b.beam(vec(1.085*s,66.72,4.16),vec(1.085*s,69.82,6.29),.28,.38,m.dark);
        box(.192,.88,.201,1.23*s,70.43,6.32,copper);
        cyl(.13,.21,.16,1.23*s,70.95,6.32,m.gold,7);
        vine(1.23*s,69.89,6.48,24);
      }
      for(let i=0;i<9;i++)cyl(.028,.049,.88,i*.27-1.08,70.43,6.32,copper,6);
      box(2.49,.108,.13,0,70.92,6.32,m.bronze);
      box(1.82,2.92,.34,0,71.46,4.178,m.shadow);
      for(let i=0;i<9;i++)box(.183,2.92,.154,(i-4)*.187,71.46,4.326,copper);
      add(new T.CircleGeometry(.86,20,0,Math.PI),amber,0,72.92,4.16);
      add(new T.TorusGeometry(.916,.104,6,24,Math.PI),m.trim,0,72.92,4.23);
      for(let i=1;i<9;i++){
        const a=i*Math.PI/9;
        b.beam(vec(0,72.92,4.22),vec(Math.cos(a)*.86,72.92+Math.sin(a)*.86,4.22),.055,.054,m.bronze);
      }
      for(const s of [-1,1])cyl(.135,.161,2.92,.917*s,71.46,4.295,m.trim,7);
      box(1.76,.121,.21,0,70.24,4.329,m.bronze);
      box(1.76,.121,.21,0,72.83,4.329,m.bronze);
      for(const s of [-1,1])ring(.077,.026,.164*s,71.31,4.439,m.gold,10);
    });
    b.at(0,0,.15,()=>{
      box(2.27,.24,2.25,0,55.68,5.55,m.wall);
      box(2.29,.111,2.27,0,55.76,5.55,m.trim);
      for(const x of [-.84,.84])b.beam(vec(x,52.96,4.46),vec(x,55.55,6.45),.28,.36,m.dark);
      for(let i=0;i<8;i++)cyl(.029,.049,1.03,i*.3-1.05,56.3,6.55,copper,5);
      box(2.32,.09,.13,0,56.84,6.55,m.bronze);
      lamp(-1.03,55.8,6.54);
    });
    lamp(2.4,69.91,5.87);
    lamp(-2.81,82.12,4.04);
  });
  glow(-17.55,71.3,88.17,4.42,0xff8326);
  glow(-22.8,83.44,86.39,3.6,0xff8b20);

  const spires=[[-30,75,64,4.1],[-26,65,60,3.8],[-36,66,68,4.8],[-32,86,60,4.2],[-39,80,63,3.5]];
  for(const [x,z,h,r] of spires)b.at(x,z,.23,()=>{
    cyl(r,r*1.24,h,0,h/2,0,m.wall,8);
    for(const y of [h-12.4,h-8.35,h-4.3,h-.32])cyl(r+.29,r+.24,.4,0,y,0,m.trim,8);
    for(let i=0;i<8;i++)b.at(0,0,tau*(i+.5)/8,()=>{
      for(let j=1;j<=3;j++)arch(h-4*j+.15,r*.925,1.24,2.1,rng()>.726,true);
      box(.41,12.5,.52,Math.sin(Math.PI/8)*r,h-6.52,r*.902,m.stone);
      if(i%2===0)vine(.81,h-.1,r+.28,22);
    });
    cyl(.15,r+.47,9.5,0,h+4.75,0,m.roof,8);
    cyl(0,.22,2.74,0,h+10.78,0,m.gold,8);
    for(let j=0;j<18;j++){
      const band=T.MathUtils.lerp(r+.49,.15,j/18);
      cyl(band+.042,band+.08,.084,0,h+9.5*j/18,0,j%5?m.roof:copper,8);
    }
    for(let i=0;i<8;i++)b.at(0,0,tau*i/8,()=>{
      b.beam(vec(0,h,r+.49),vec(0,h+9.52,.15),.092,.094,copper);
    });
  });
  b.flush(promontory);
}
