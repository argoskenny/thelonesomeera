import {
  Vector3 as V, Color, BufferGeometry, Float32BufferAttribute,
  Mesh, MeshStandardMaterial, DoubleSide, DataTexture,
  RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace
} from 'three';

const { sin, cos, abs, max, min, sqrt, PI, exp } = Math;
const TAU = 2 * PI;
const up = new V(0,1,0);
const X = new V(1,0,0);
const rng = seed => () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296);
const mix = (a,b,t) => a + (b-a)*t;
const clamp = a => max(0,min(a,1));

// Periodic, multi-scale grime. The paint chips and oxide halos share the same contour.
function patina() {
  const n = 512, r = rng(7781);
  const data = new Uint8Array(n*n*4);
  const noise = (steps) => {
    const values = Float32Array.from({length: steps*steps},r);
    return (u,v) => {
      const x = u * steps, y = v * steps, i = x|0, j = y|0;
      const i1 = (i+1)%steps, a = j*steps, b = (j+1)%steps*steps;
      return mix(mix(values[a+i],values[a+i1],x-i),mix(values[b+i],values[b+i1],x-i),y-j);
    };
  };
  const [coarse,mid,fine,dirt,grain] = [5,17,53,119,257].map(noise);
  for (let y=0, i=0; y<n; y++) for (let x=0; x<n; x++) {
    const u = x/n, v = y/n;
    const a = coarse(u,v), b = mid(u,v), c = fine(u,v), d = dirt(u,v), e = grain(u,v);
    const streak = fine((4*u)%1, v);
    const f = a*.28+b*.19+c*.20+d*.13+e*.11+r()*.09;
    const oxide = clamp((f-.539)*32);
    const chip = clamp((f-.592)*75);
    const p = 166 + a*48 - b*19 + c*29 + d*20 + e*35 + r()*35 - streak*52 - chip*91;
    data[i++] = min(255,p);
    data[i++] = min(255,p*(1-.29*oxide));
    data[i++] = min(255,p*(1-.46*oxide));
    data[i++] = 255;
  }
  const tex = new DataTexture(data,n,n);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return new MeshStandardMaterial({ vertexColors:true, map:tex, side:DoubleSide, metalness:.16, roughness:.81 });
}

// One static indexed mesh per wreck, with separate normals for the rolled edges and gaps.
class Sheet {
  positions = [];
  colors = [];
  uv = [];
  faces = [];
  warp = null;
  constructor() { this.palette = new Map(); }
  vertex(p,hex,projection) {
    if (!this.palette.has(hex)) this.palette.set(hex,new Color(hex));
    const col = this.palette.get(hex);
    const {x,y,z} = p;
    this.uv.push((projection === 'x' ? z : x)*.91,(projection === 'y' ? z : y)*.91);
    const light = this.warp ? this.warp(p) : 1;
    this.colors.push(col.r*light,col.g*light,col.b*light);
    this.positions.push(p.x,p.y,p.z);
  }
  skin(cols,rows,get,hex,axis='x',hole=null) {
    const first = this.positions.length/3, w = cols+1;
    for (let j=0; j<=rows; j++) for (let i=0; i<=cols; i++) {
      this.vertex(get(i/cols,j/rows),hex,axis);
      if (!j || !i || hole?.(i,j)) continue;
      const k = first + j*w + i;
      this.faces.push(k-w-1,k-w,k, k-w-1,k,k-1);
    }
  }
  panel(a,b,c,d,hex,axis) {
    this.skin(1,1,(s,t)=>t ? (s ? c.clone() : d.clone()) : (s ? b.clone() : a.clone()),hex,axis);
  }
  rod(a,b,ra,hex,rb=ra,sides=6) {
    const axis = b.clone().sub(a).normalize();
    const v = new V().crossVectors(axis,abs(axis.y)>.9?X:up).normalize();
    const w = new V().crossVectors(axis,v);
    this.skin(sides,1,(u,t) => {
      const radius = t ? rb : ra;
      return (t ? b : a).clone().addScaledVector(v,radius*cos(TAU*u)).addScaledVector(w,radius*sin(TAU*u));
    },hex,abs(axis.x)>.5?'x':'z');
  }
  pipe(path,r,col,sides=5) {
    for (let i=1;i<path.length;i++) this.rod(path[i-1],path[i],r,col,r,sides);
  }
  attach(scene,material,x=0,z=0,yaw=0,name='Street') {
    if (!this.faces.length) return;
    const g = new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(this.positions,3));
    g.setAttribute('color',new Float32BufferAttribute(this.colors,3));
    g.setAttribute('uv',new Float32BufferAttribute(this.uv,2));
    g.setIndex(this.faces);
    g.computeVertexNormals();
    const mesh = new Mesh(g,material);
    mesh.name = name;
    mesh.position.set(x,0,z);
    mesh.rotation.y = yaw;
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
}

const black = 0x211e1b, voidColor = 0x0e0e0e, steel = 0x948e80, iron = 0x473e34;
const oxide = 0x663f2e, trim = 0xbcb6a6, charcoal = 0x353330;
const sides = [-1,1];
const line = (n,fn) => Array.from({length:n+1},(_,i)=>fn(i/n));

// Fluted pressed-steel rims, scorched rubber, missing caps, and flattened lower tires.
function wheel(b,side,z,stripped,slump) {
  const height = stripped ? .213 : .286;
  function at(d,rad,phi) {
    const h = rad*sin(phi);
    return new V(side*(.769+d+h*slump),max(.005,height+h),z+rad*cos(phi));
  }
  function turn(profile,col,n=24) {
    b.skin(n,profile.length-1,(u,t)=>{
      const [d,rad] = profile[Math.round(t*(profile.length-1))];
      return at(d,rad,TAU*u);
    },col);
  }
  if (!stripped) {
    turn([[-.098,.212],[-.098,.268],[-.064,.318],[.056,.318],[.09,.292],[.105,.253],[.084,.203]],charcoal);
    turn([[.104,.253],[.11,.258],[.101,.268]],black);
    turn([[.081,.209],[.101,.213],[.097,.225]],black);
    for (let j=0;j<28;j++) {
      const a = TAU*j/28;
      b.panel(at(.059,.32,a),at(-.06,.32,a+.056),at(-.06,.32,a+.083),at(.059,.32,a+.026),voidColor);
    }
  }
  turn([[-.09,.21],[.092,.21],[.093,.199],[.058,.182],[.02,.162],[.05,.126],[.068,.092],[.068,.045],[.09,.044],[.09,0]],stripped?oxide:steel);
  turn([[.093,.202],[.096,.208],[.091,.216]],trim);
  for (let j=0;j<10;j++) {
    const a = TAU*j/10;
    b.skin(8,1,(u,t)=> {
      const radial = .14 + .02*t*cos(u*TAU);
      const p = at(.056-.02*t*cos(u*TAU),radial,a);
      p.y += t*.02*sin(u*TAU)*cos(a);
      p.z -= t*.02*sin(u*TAU)*sin(a);
      return p;
    },voidColor);
    if (j%2===0) b.rod(at(.063,.066,a),at(.082,.066,a),.011,iron,.009,6);
  }
  turn([[.092,.037],[.101,.032],[.101,0]],iron,12);
}

function wreck(scene,material,{x,z,yaw=0},id) {
  const b = new Sheet(), r = rng((id+337)*6745);
  const body = [0x918170,0x66747a,0x786459,0x818472,0x9d8e75][id%5];
  const crushed = id%3 === 1;
  const dentAt = r()>.5 ? 1 : -1;
  const roofDip = .065 + r()*.16;
  const hole = id%2 === 0;
  const rear = 1.275, front = -1.306;
  for (const side of sides) for (const pos of [front,rear]) {
    const bare = pos===front && (side===dentAt || crushed);
    wheel(b,side,pos,bare, bare ? -.27 : -.047);
    b.rod(new V(0,.25,pos),new V(side*.7,.25,pos),.052,black);
  }
  b.warp = p => {
    const {x,y,z} = p;
    const roof = clamp((y-.79)*1.75);
    const dent = exp(-((x-dentAt*.46)**2*3.5+(z+.05)**2*4.2));
    const bend = clamp((-z-1.36)*1.23);
    const crumple = bend*bend*(crushed ? 1 : .18);
    const fold = .5*sin(21*z+4*x) + .3*cos(28*x+9*y) + .2*sin(39*y-15*z);
    p.x -= dentAt*(roof*dent*.12 + crumple*.093);
    p.x += .011*fold + .028*fold*dent;
    p.y += (1.32-z)*-.014 - roof*(roofDip*dent+.028*fold) + crumple*(.073*fold-.04);
    p.z += crumple*(.115+.11*fold);
    const soot = .66*exp(-((z+1.44)**2*2.1 + (x-.33*dentAt)**2*2));
    const burn = clamp((hole ? .85 : .54) - ((z+1.25)**2 + (x-.072)**2)*1.25 + fold*.21);
    return max(.06,.62+.38*clamp(y*1.9) - soot - .45*dent - burn + .122*fold);
  };
  const width = z => .861-.16*max(0,abs(z)-1.6)**2*3.3;
  const belt = z => .814-.113*max(0,abs(z)-1.23)**2 - .235*max(0,z-1.25)**2;
  const bottom = z => {
    const dz = min(abs(z-front),abs(z-rear));
    return dz>.386 ? .235 : .275+sqrt(.386**2-dz*dz);
  };
  const wall = (s,y,z) => new V(s*(width(z)-.062*(1-y)**2-.047*y**6),mix(bottom(z),belt(z),y),z);
  const along = t => mix(-2.015,2.012,t);
  b.panel(new V(-.66,.221,-1.93),new V(.66,.221,-1.93),new V(.66,.221,1.9),new V(-.66,.221,1.9),black,'y');
  for (const s of sides) {
    // Side skins roll back into deep wheel wells and over the upper shoulder.
    b.skin(88,8,(u,v)=>wall(s,v,along(u)),body);
    b.skin(84,1,(u,v)=>wall(s,0,along(u)).add(new V(-s*v*.22,0,0)),iron);
    b.skin(78,4,(u,v)=>{
      const p = wall(s,1,along(u));
      p.x = mix(p.x,.64*s,v);
      p.y += .036*sin(v*PI/2);
      return p;
    },body,'y');
    for (const wz of [front,rear]) {
      b.skin(26,2,(u,v)=>{
        const z = wz + (.388+v*.03)*cos(u*PI);
        return new V(s*(width(z)-.02+.033*sin(PI*v)),.27+(.388+v*.03)*sin(u*PI),z);
      },body);
      b.skin(26,1,(u,v)=>new V(.642*s,mix(.22,.747,v),wz+mix(-.42,.42,u)),black);
    }
    b.pipe(line(26,t=>wall(s,.865,along(t)).add(new V(s*.011,0,0))),.0095,steel);
    b.pipe(line(8,t=>wall(s,.06,mix(-.93,.89,t)).add(new V(s*.02,0,0))),.026,iron);
    for (const zz of [-.792,.11,.937]) {
      b.pipe(line(8,t=>wall(s,t,zz+.025*sin(PI*t)).add(new V(s*.008,0,0))),.006,black,4);
    }
    for (const zz of [-.035,.735]) {
      b.rod(new V(s*.867,.641,zz-.099),new V(s*.867,.641,zz+.048),.014,trim,.021);
      b.rod(new V(s*.86,.644,zz+.048),new V(s*.816,.644,zz+.048),.02,steel);
    }
    // Hood louvers and door mirror stalks.
    for (let i=0;i<6;i++) {
      const zz = -1.13+i*.041;
      b.rod(wall(s,.96,zz),wall(s,.64,zz-.022),.009,black);
    }
    b.rod(new V(s*.78,.84,-.652),new V(s*.918,.916,-.606),.013,steel);
    if (s!==dentAt) b.rod(new V(s*.926,.937,-.601),new V(s*.926,.937,-.58),.056,iron,.067,12);
  }
  // Gaping hood with a charred cavity, and a separate boot lid.
  b.skin(25,21,(u,v)=>{
    const zz = mix(-2.017,-.784,v);
    const p = new V(mix(-.64,.64,u), belt(zz)+.034+.067*sin(PI*u)+.07*(1-v)**2*(.5+dentAt*(u-.5)),zz);
    if (hole && (u-.56)**2+(v-.55)**2<.11) {
      p.x += (r()-.5)*.044;
      p.y += (r()-.5)*.109;
      p.z += (r()-.5)*.038;
    }
    return p;
  },body,'y',(i,j)=>hole && ((i-14)**2+(j-12)**2<21+(i*j)%17));
  b.panel(new V(-.68,.57,-2.01),new V(.68,.57,-2.01),new V(.68,.57,-.76),new V(-.68,.57,-.76),voidColor,'y');
  if (hole) {
    for (let k=-3;k<=3;k++) b.rod(new V(-.26,.694,-1.39+k*.062),new V(.38,.69,-1.39+k*.062),.038,k===-2 ? oxide : iron);
    b.pipe([new V(.31,.64,-1.74),new V(.26,.829,-1.52),new V(.18,.852,-1.42),new V(-.085,.65,-1.15)],.022,iron);
  }
  b.skin(14,8,(u,v)=>{
    const zz = mix(1.28,2.012,v);
    return new V(mix(-.64,.64,u),belt(zz)+.036+.067*sin(PI*u),zz);
  },body,'y');
  // Blackened interior, exposed steering column and springs.
  for (const s of sides) {
    b.panel(new V(s*.7,.22,-.8),new V(s*.715,.84,-.8),new V(s*.715,.84,1.32),new V(s*.7,.22,1.32),black);
    b.skin(6,4,(u,v)=>new V(s*(.064+u*.575),.433+v*.55-.052*(u-.5)**2,.018+.15*v-.035*sin(u*PI)),charcoal);
    for (let j=0;j<5;j++) b.rod(new V(s*(.105+j*.111),.502,.029),new V(s*(.105+j*.111),.975,.151),.0095,iron);
  }
  b.panel(new V(-.72,.83,-.79),new V(.72,.83,-.79),new V(.74,.61,-.474),new V(-.74,.61,-.474),black,'z');
  b.rod(new V(-.373,.542,-.681),new V(-.373,.836,-.367),.027,iron);
  const ring = line(16,t=>new V(-.373+.175*sin(t*TAU),.836+.126*cos(t*TAU),-.367-.119*cos(t*TAU)));
  b.pipe(ring,.015,black);
  b.rod(ring[4],ring[12],.013,steel);
  b.panel(new V(-.733,.418,.82),new V(.733,.418,.82),new V(.733,.925,1.069),new V(-.733,.925,1.069),black,'z');

  // Cabin tapers toward the roof. Window reveals are empty except for glass shards.
  const cabin = (s,t,z) => new V(s*mix(.722,.606,t),.844+.50*t,z);
  for (const s of sides) {
    const a = cabin(s,0,-.813), top = cabin(s,1,-.401), end = cabin(s,1,.701), c = cabin(s,0,1.309);
    b.rod(a,top,.048,body,.038);
    b.rod(top,end,.036,steel);
    b.rod(a,c,.028,trim);
    b.rod(cabin(s,0,.13),cabin(s,1,.108),.038,body,.031);
    b.rod(cabin(s,0,1.021),cabin(s,1,.59),.026,iron);
    b.panel(cabin(s,0,1.021),cabin(s,1,.59),end,c,body);
    for (const zn of [-.77,.163]) {
      for (let k=0;k<5;k++) {
        const start = zn+k*.086;
        const tip = cabin(s,.024+r()*.137,start+.078);
        b.panel(cabin(s,0,start),tip,tip,cabin(s,0,start+.081),0x6d7772);
      }
    }
  }
  for (const side of sides) {
    const at = (u,v)=>cabin(u,v,side===-1?mix(-.813,-.401,v):mix(1.309,.701,v));
    b.rod(at(-1,0),at(1,0),.034,steel);
    b.rod(at(-1,1),at(1,1),.035,body);
    if (id%2===0) b.rod(at(0,0),at(0,1),.014,steel);
    for (let j=0;j<12;j++) {
      const u = j/6-1;
      const t = at(u+.15,r()*.18+u*u*.19);
      b.panel(at(u,0),t,t,at(u+.167,0),0x66706e,'z');
    }
  }
  b.skin(17,14,(u,v)=>new V(mix(-.625,.625,u),1.345+.086*sin(PI*u)*(.5+sin(PI*v)*.5),mix(-.408,.709,v)),body,'y',
    (i,j)=>crushed && (i-9)**2+(j-9)**2<17+(i*j)%13);

  // Splayed bumper, curved nose, fluted grille and broken headlamps.
  for (const s of sides) {
    const zz = s*2.011;
    b.skin(20,5,(u,v)=>new V(mix(-.721,.721,u),mix(.237,belt(zz)+.076*sin(u*PI),v),zz),body,'z');
    const bumper = line(13,u=>new V(mix(-.851,.851,u),.337+.045*sin(u*4)+(crushed&&s===-1 ? -.091*u : 0),s*(2.097-.139*(2*u-1)**6)));
    b.pipe(bumper,.048,steel,7);
    for (const sign of sides) {
      b.rod(new V(sign*.392,.344,zz),new V(sign*.392,.344,s*2.107),.031,iron);
      b.rod(new V(sign*.392,.284,s*2.098),new V(sign*.392,.416,s*2.098),.027,steel);
    }
  }
  const grill = (u,v,d)=>new V(mix(-1,1,u)*(.275+.071*v),.405+.347*v,-2.044-.036*sin(PI*u)+d);
  b.skin(16,4,(u,v)=>grill(u,v,0),black,'z');
  for (let i=0;i<=18;i++) {
    if (i===6 || (crushed && i>9 && i<15)) continue;
    b.rod(grill(i/18,0,-.007),grill(i/18,1,-.007),.0085,steel);
  }
  for (const h of [0,1]) b.pipe(line(10,u=>grill(u,h,-.015)),.015,trim);
  for (const s of sides) {
    const light = (z,rr)=>new V(s*.548,.655+rr[0],z+rr[1]);
    b.rod(light(-1.945,[0,0]),light(-2.065,[0,0]),.157,body,.127,18);
    b.rod(light(-2.065,[0,0]),light(-2.067,[0,0]),.124,trim,.106,18);
    b.rod(light(-2.064,[0,0]),light(-2.059,[0,0]),.109,voidColor,0,18);
    if (s!==dentAt) b.rod(light(-2.07,[0,0]),light(-2.094,[0,0]),.099,steel,0,14);
    b.rod(new V(s*.576,.48,2.002),new V(s*.576,.48,2.048),.064,steel,.05,12);
    b.rod(new V(s*.576,.48,2.048),new V(s*.576,.48,2.061),.051,0x732a20,0,12);
  }
  b.panel(new V(-.23,.401,2.033),new V(.23,.401,2.033),new V(.23,.518,2.033),new V(-.23,.518,2.033),black,'z');
  for (let i=0;i<9;i++) {
    const u = -.201+i*.048;
    b.rod(new V(u,.427,2.041),new V(u+.01,.49,2.041),.007,steel);
    if (i%3===0) b.rod(new V(u,.49,2.041),new V(u+.027,.49,2.041),.006,steel);
  }
  b.attach(scene,material,x,z,yaw,'Burned saloon');
}

// Cast-iron fluted bases, hexagonal lantern frames and ornamental finials.
function lamp(b,P,broken) {
  const metal = 0x484b47;
  const lathe = (profile,color,count=10) => {
    b.skin(count,profile.length-1,(u,v)=>{
      const [height,radius] = profile[Math.round(v*(profile.length-1))];
      return P(radius*cos(TAU*u),height,radius*sin(TAU*u));
    },color,'z');
  };
  lathe([[-.1,.205],[.16,.205],[.17,.176],[.24,.158],[.26,.142],[.77,.129],[.81,.15],[.87,.129],[.93,.08],[1,.071],[3.36,.044],[3.46,.08]],metal,12);
  for (let k=0;k<8;k++) {
    const a = TAU*k/8;
    b.rod(P(.137*cos(a),.284,.137*sin(a)),P(.124*cos(a),.735,.124*sin(a)),.012,iron);
  }
  for (const [y,r] of [[.25,.166],[.76,.152],[.923,.095],[1.06,.079],[3.06,.067],[3.35,.072]]) {
    b.rod(P(0,y),P(0,y+.028),r,iron,r,10);
  }
  b.rod(P(-.42,3.16),P(.42,3.16),.019,metal);
  for (const s of sides) {
    b.rod(P(s*.418,3.16),P(s*.462,3.16),.044,metal,.014);
    b.pipe(line(6,t=>P(s*(.046+.216*(1-cos(PI*t*.5))),2.92+.24*sin(PI*t*.5))),.013,iron);
  }
  lathe([[3.425,.065],[3.50,.16],[3.535,.17],[3.56,.146]],metal,6);
  lathe([[3.56,.039],[3.634,.071],[3.71,.066],[3.747,.004]],broken?iron:trim,8);
  const frame = (i,v)=>P((.15+.086*v)*cos(i*PI/3),3.53+.438*v,(.15+.086*v)*sin(i*PI/3));
  for (let i=0;i<6;i++) {
    b.rod(frame(i,0),frame(i,1),.014,metal);
    b.rod(frame(i,1),frame(i+1,1),.019,metal);
    if (i%3===0 && !broken) b.panel(frame(i,1),frame(i+1,1),frame(i+1,.79),frame(i,.31),0x6e756f);
  }
  lathe([[3.964,.268],[4.005,.261],[4.044,.221],[4.151,.08],[4.188,.065],[4.195,.031],[4.245,.049],[4.348,0]],metal,6);
}

function support(b,P,damaged) {
  const wood = 0x675340;
  b.rod(P(0,-.11),P(0,6.94),.155,wood,.093,10);
  for (let j=0;j<9;j++) {
    const a = j*TAU/9;
    const p = y=>P(.093*cos(a),y,.093*sin(a));
    b.rod(p(6.92),p(6.98+(damaged ? .27 : .04)*sin(3.6*a)**2),.041,wood,.002,4);
  }
  for (const y of [.26,.33,1.05,5.71,6.08,6.21]) {
    const r = .16-y*.0085;
    b.rod(P(0,y),P(0,y+.039),r,iron,r,10);
  }
  const cross = x => 6.51+(damaged ? .31 : .01)*x;
  const A = (x,h=0) => P(x,cross(x)+h,.095);
  b.rod(A(-1.09),A(1.09),.086,wood,.086,4);
  for (const s of sides) b.rod(P(0,5.87,.093),A(s*.819),.022,iron);
  return [-.899,.185,.889].map(d=>{
    b.rod(A(d),A(d,.241),.021,black);
    for (const h of [.109,.164,.22]) b.rod(A(d,h),A(d,h+.051),.081,0xada598,.049,8);
    return A(d,.256);
  });
}

function furniture(scene,material,poles) {
  const b = new Sheet();
  const route = poles.filter(p=>p.kind==='pole');
  let prev, wires, heading = 0;
  let poleIndex = 0, lampIndex = 0;
  for (const post of poles) {
    const {x,z,kind,lean=0} = post;
    const cable = kind==='pole';
    const next = route[poleIndex+1];
    const gap = prev ? Math.hypot(x-prev.x,z-prev.z) : Infinity;
    if (cable && gap>28) heading = next && Math.hypot(x-next.x,z-next.z)<=28 ? Math.atan2(next.x-x,next.z-z) : 0;
    const angle = cable ? heading : 0;
    const P = (dx,h,dz=0) => {
      const a = dx*cos(angle)+dz*sin(angle);
      return new V(x+a*cos(lean)-h*sin(lean),h*cos(lean)+a*sin(lean),z-dx*sin(angle)+dz*cos(angle));
    };
    if (!cable) {
      lamp(b,P,(lampIndex++%3)===1);
      continue;
    }
    const tips = support(b,P,abs(lean)>.19 || poleIndex%4===2);
    if (wires && gap<=28) {
      for (let j=0;j<3;j++) {
        const sag = gap*[.059,.11,.074][j];
        const linePoints = line(19,t=>{
          const p = wires[j].clone().lerp(tips[j],t);
          p.y -= 4*t*(1-t)*sag;
          p.x += .115*sin(t*PI);
          return p;
        });
        b.pipe(linePoints,.014,black,4);
      }
    } else if (wires) {
      const end = wires[0];
      b.pipe(line(15,t=>end.clone().add(new V(.69*t+.69*sin(t*PI),-t*3.65,.316*sin(4*t)))),.012,black,4);
    }
    wires = tips;
    prev = post;
    poleIndex++;
  }
  b.attach(scene,material,0,0,0,'Streetlights and wires');
}

export function street(scene,cars=[],poles=[]) {
  if (!cars.length && !poles.length) return;
  const material = patina();
  cars.forEach((car,index)=>wreck(scene,material,car,index));
  furniture(scene,material,poles);
}
