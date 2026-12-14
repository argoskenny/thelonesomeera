import * as THREE from 'three';

// The foliage here uses folded, arched leaf blades, so the specimens can be
// inspected from above and either side without camera-facing cards.
export function buildGarden(ctx,lib,poles){
  const {mat,group,mesh,cyl,rod,lathe,paint,contact,ring,tube,box}=lib;
  const rng=ctx.rng(412), tau=Math.PI*2;
  const potColors=[0xaa5535,0x99553b,0xba6d50,0x696c66,0x6c4535,0xa39c86,0x2f5956];
  const wash=paint(512,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#dddbcc');g.addColorStop(.09,'#f2eee9');g.addColorStop(.25,'#bbaea8');
    g.addColorStop(.32,'#f4f4ed');g.addColorStop(.78,'#e2dbd6');g.addColorStop(1,'#776452');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<900;i++){
      c.fillStyle=rng()<.45?'#50352812':'#f7e9dc13';
      c.fillRect(rng()*w,64,1+rng()*4,rng()**4*150);
    }
    for(let i=0;i<8500;i++){
      c.fillStyle=rng()<.5?'#33301933':'#fffbe72a';
      c.fillRect(rng()*w,rng()*h,1+rng()*2,rng()*2);
    }
  });
  const pots=potColors.map((color,i)=>new THREE.MeshStandardMaterial({color,roughness:i===6?.24:.79,map:wash}));
  const soil=mat(0x2c251d,.93), bark=mat(0x5a4730,.82);
  const veinNoise=ctx.rng(28539);
  const veins=paint(128,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0);
    g.addColorStop(0,'#dbd4a2');g.addColorStop(.06,'#ecece2');
    g.addColorStop(.43,'#d9dfc7');g.addColorStop(.5,'#fff9db');
    g.addColorStop(.53,'#ddd8bf');g.addColorStop(.9,'#f5f8f1');g.addColorStop(1,'#b8bc94');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.strokeStyle='#a8b28788';c.lineWidth=1.3;
    for(const f of [-1,1])for(let k=0;k<10;k++){
      const y=k*26+veinNoise()*12;
      c.beginPath();c.moveTo(w/2,y+26);c.quadraticCurveTo(w/2+f*49,y+8,w/2+f*64,y-26);c.stroke();
    }
    for(let i=0;i<1600;i++){
      c.fillStyle=i%4?'#55402a18':'#fffbdc62';
      c.fillRect(veinNoise()*w,veinNoise()*h,1+veinNoise(),1+veinNoise()*3);
    }
  });
  const foliage=new THREE.MeshStandardMaterial({vertexColors:true,map:veins,roughness:.38,side:THREE.DoubleSide});
  const shapes=[
    [[.68,0],[.7,.06],[.89,1.18],[.97,1.19],[1,1.42],[.96,1.48],[.87,1.47],[.86,1.29]],
    [[.64,0],[.68,.11],[.65,.21],[.88,.52],[.97,1.06],[.95,1.19],[1,1.23],[1,1.32],[.89,1.33],[.84,1.14]],
    [[.76,0],[.76,.13],[.82,.14],[.96,1.34],[1,1.36],[1,1.47],[.9,1.49],[.89,1.32]]
  ];
  const leafColors=[
    [0x40562b,0x506f37,0x5a7130,0x7b8f38,0x3e673f],
    [0x375238,0x416a48,0x34613d,0x27513d,0x739449],
    [0x637744,0x546e42,0x496639,0x898e34,0x8b834a],
    [0xa53a49,0xd04268,0x962c52,0xd9597c,0xad263f],
    [0x8a5d33,0x957844,0x643624,0x91804e,0x7e692e]
  ].map(row=>row.map(hex=>new THREE.Color(hex)));
  function leafPatch(parent,fallen=false){
    const xyz=[],colors=[],uv=[],idx=[];
    function leaf(x,y,z,a,L,rad,h,arch,palette,sections=2,blade=false,size=1) {
      const origin=xyz.length/3, dx=Math.cos(a), dz=Math.sin(a);
      const c=leafColors[palette][Math.floor(rng()*5)];
      const base=size*(1.03+rng()*.74);
      const tw=rng()-.5;
      for(let i=0;i<=sections;i++){
        const q=i/sections;
        const w=rad*(i===0?.054:i===sections?.025:Math.sin(q*Math.PI)**(blade?.7:.47));
        const bend=q*(1-q)*4;
        const px=x+L*dx*q+dz*tw*rad*bend, py=y+h*q+arch*bend, pz=z+L*dz*q-dx*tw*rad*bend;
        for(let j=-1;j<=1;j++){
          const height=py+(j===0?.23:tw*j*(q+.42))*w;
          xyz.push(px-w*dz*j,fallen?Math.max(0,height):height,pz+w*dx*j);
          uv.push(.5+.5*j,q);
          const b=base*(j===0?1.12:.93)*(.59+.54*q);
          colors.push(c.r*b,c.g*b,c.b*b);
          if(j<1&&i<sections) {
            const v=origin+i*3+j+1;
            idx.push(v,v+1,v+3,v+3,v+1,v+4);
          }
        }
      }
    }
    function finish(){
      if(!idx.length) return;
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      geo.setIndex(idx); geo.computeVertexNormals();
      mesh(parent,geo,foliage);
    }
    return {leaf,finish};
  }
  function plant(g,base,kind){
    const {leaf,finish}=leafPatch(g);
    const gain=.79+rng()*.52;
    if(kind===0||kind===1){
      // Long strap leaves and pointed canna blades.
      const count=kind?14:27,pal=kind?1:2;
      for(let i=0;i<count;i++){
        const t=i/count, a=i*2.399+rng()*.36;
        const f=gain*(.69+rng()*.61);
        const len=f*(.061+t*(kind?.258:.232));
        const ht=f*(.46-t*(kind?.3:.59));
        const radius=kind?.046+rng()*.036:.008+rng()*.014;
        const x=Math.cos(a)*.065*t, z=Math.sin(a)*.065*t;
        leaf(x,base,z,a,len,radius,ht,.035+t*.144,pal,kind?8:5,true);
      }
    }else{
      const size=kind===3?1.22:.72;
      const crown=(.56+rng()*.36)*gain*size;
      const pal=rng()>.5?1:0;
      const X=(rng()-.5)*.18, Z=(rng()-.5)*.18;
      rod(g,bark,[0,base-.045,0],[X,base+crown,Z],.019,7,.36);
      const count=kind===3?11:9;
      for(let i=0;i<count;i++){
        const t=i/count*.72+.13, a=2.399*i+rng()*.52;
        const reach=(.13+rng()*.17)*size;
        const x=X*t,z=Z*t,y=base+crown*t;
        const dx=Math.cos(a)*reach, dz=Math.sin(a)*reach,dy=(.07+rng()*.227)*gain;
        rod(g,bark,[x,y,z],[x+dx,y+dy,z+dz],.006,5,.4);
        const n=kind===3?12:9;
        for(let j=0;j<n;j++){
          const q=.12+j/n*.88;
          const len=.068+rng()*.064, b=a+(j%2?1.13:-1.13)+rng()*.97-.485;
          leaf(x+dx*q,y+dy*q,z+dz*q,b,len*1.08,len*.327,rng()*.129-.046,.019,pal,3,false,.58+.73*t);
        }
        if(kind===3&&i>1&&rng()<.78)for(let j=0;j<7;j++){
          const b=j*2.399;
          leaf(x+dx,y+dy,z+dz,b,.033+rng()*.044,.019,rng()*.092-.021,.008,3,2,false,1.44);
        }
      }
    }
    finish();
  }
  const chrome=mat(0xabb0af,.28,.68), vinyl=mat(0x283338,.42,.12);
  const teal=mat(0x307b77,.32,.13), enamel=mat(0xae3d2c,.31,.08);
  function bucket(g){
    lathe(g,teal,0,0,0,[[.13,0],[.13,.017],[.164,.288],[.177,.292],[.177,.31],
      [.157,.31],[.124,.029],[.001,.029]],22);
    ring(g,teal,0,.265,0,.163,.006,20).rotation.x=Math.PI/2;
    for(const f of [-1,1])box(g,teal,0,.255,f*.158,.036,.046,.022);
    const arc=Array.from({length:17},(_,i)=>[.051*Math.sin(i*Math.PI/16),
      .255-.165*Math.sin(i*Math.PI/16),.169*Math.cos(i*Math.PI/16)]);
    tube(g,chrome,arc,.004,16);
    tube(g,vinyl,arc.slice(6,11),.012,5,6);
    cyl(g,mat(0x224548,.09,.17),0,.117,0,.135,.009);
    const watering=mat(0x346353,.42);
    for(let i=0;i<3;i++)ring(g,watering,0,.166+i*.022,0,.122,.011,22).rotation.x=Math.PI/2;
    tube(g,watering,[[.096,.211,.036],[.136,.324,.037],[.202,.343,.03],
      [.233,.274,.024],[.229,.083,.016]],.011,13,7);
    rod(g,chrome,[.229,.093,.016],[.226,.024,.011],.014);
    contact(g,0,0,0,.61,.61);
  }
  function stool(g,red){
    const paint=red?enamel:teal;
    for(let i=0;i<(red?2:1);i++){
      const seat=group(g,0,.054*i,0,.09);
      for(const f of [-1,1])for(const t of [-1,1]){
        const foot=[f*.121,.009,t*.121],top=[f*.087,.286,t*.087];
        rod(seat,paint,foot,top,.023,4,1.81).rotateY(Math.PI/4);
        if(t>0)rod(seat,paint,[f*.106,.13,.106],[f*.106,.13,-.106],.011,5);
        box(seat,paint,f*.121,.013,t*.121,.041,.025,.041);
        if(i===0)contact(seat,f*.121,0,t*.121,.119,.119);
      }
      for(const f of [-1,1])box(seat,paint,0,.126,.104*f,.22,.024,.023);
      lathe(seat,paint,0,.297,0,[[.142,-.017],[.16,-.017],[.165,.016],[.157,.022],
        [.023,.02],[.021,.017],[.021,-.012]],20);
      ring(seat,paint,0,.319,0,.108,.003,18).rotation.x=Math.PI/2;
    }
    contact(g,0,0,0,.56,.56);
  }
  function rack(g){
    box(g,vinyl,0,.024,0,.236,.046,.365);
    for(const f of [-1,1])for(const t of [-1,1]){
      rod(g,chrome,[f*.094,.032,t*.159],[f*.094,.406,t*.159],.009);
    }
    for(const y of [.148,.41])for(const f of [-1,1]){
      box(g,chrome,0,y,f*.159,.201,.016,.018);
      box(g,chrome,f*.094,y,0,.018,.016,.333);
    }
    const fabric=[mat(0x834247),mat(0x465662),mat(0xc59660)];
    for(let j=0;j<3;j++){
      const h=group(g,(j-1)*.033,.046,(j-1)*.083,j*1.67+.12);
      h.rotation.z=(j-1)*.099;
      h.rotation.x=(j-1)*.089;
      const len=[.722,.821,.667][j];
      cyl(h,chrome,0,len/2,0,.007,len,1,7);
      for(let k=0;k<7;k++){
        const a=k*tau/7;
        rod(h,fabric[j],[0,.081,0],[.034*Math.cos(a),len-.108+k*.004,.034*Math.sin(a)],.008,5,3.12);
      }
      cyl(h,vinyl,0,len-.213,0,.053,.026,.97,12);
      tube(h,j===2?enamel:vinyl,[[0,len-.104,0],[0,len+.023,0],
        [.03,len+.06,0],[.067,len+.043,0],[.073,len+.013,0]],.013,12,7);
    }
    contact(g,0,0,0,.44,.58);
  }
  const single=g=>stool(g,false),stack=g=>stool(g,true);
  const life={
    main:{7:[1,bucket],8:[0,rack],9:[2,stack],10:[2,single],11:[1,rack],
      14:[1,stack],15:[0,rack],20:[1,bucket],22:[4,single],25:[0,stack]},
    east:{1:[2,stack],4:[0,bucket],7:[0,rack],10:[1,single],12:[4,bucket],
      14:[3,rack],16:[2,stack],20:[1,single],23:[3,bucket],28:[2,rack]},
    south:{2:[1,stack],4:[3,bucket],8:[0,rack]},
    mid:{1:[0,rack],2:[2,stack]},
    north:{1:[1,single],2:[2,bucket],7:[1,rack]}
  };
  for(const lot of ctx.lots){
    // A straight facade can recede from the curb on the outside of a bend.
    // Follow the paving there, and omit pots where a corner pinches it out.
    const center=ctx.streets[lot.street].center;
    const angle=lot.group.rotation.y,sin=Math.sin(angle),cos=Math.cos(angle);
    let previous=-1;
    for(const [i,[offset,z]] of (lot.pots||[]).entries()){
      const station=lot.s+offset*sin-z*cos;
      const slope=(center(station+.01)-center(station-.01))*50;
      const distance=(lot.group.position.x+offset*cos+z*sin-center(station))*lot.side/Math.hypot(1,slope);
      const correction=THREE.MathUtils.clamp(distance,3.043,3.215)-distance;
      const x=offset+lot.side*correction;
      if(Math.abs(x)>3.234)continue;
      const base=lot.group.localToWorld(new THREE.Vector3(x,0,z));
      if(poles.some(p=>p.foot.distanceToSquared(base)<.46*.46))continue;
      const item=life[lot.street]?.[lot.number];
      if(item&&item[0]===i){
        const g=group(lot.group,x,.08,z,lot.side>0?Math.PI:0);
        item[1](g);ctx.obstacle(g,0,0,.187,.19);continue;
      }
      const feature=lot.street==='main'&&((lot.s===4.9&&i===2)||(lot.s===7.05&&i===0)||(lot.s===16.1&&i===4));
      const kind=feature?3:(previous+1+Math.floor(rng()*3))%4;
      previous=kind;
      const g=group(lot.group,x,.08,z,rng()*tau);
      const style=Math.floor(rng()*shapes.length);
      const r=kind===3?.19:(.122+rng()*.065), h=r*(1.02+rng()*.37);
      const pot=lathe(g,pots[Math.floor(rng()*pots.length)],0,0,0,shapes[style],16);
      pot.scale.set(r,h,r);
      if(style!==0) {
        const saucer=lathe(g,style===1?pots[1]:pot.material,0,0,0,
          [[.64,.005],[.832,.005],[.964,.208],[.916,.217],[.779,.102],[.623,.099]],16);
        saucer.scale.setScalar(r);
      }
      const top=h*shapes[style].at(-1)[1];
      cyl(g,soil,0,top,0,r*.876,.022,1,16);
      contact(g,0,0,0,r*3.56,r*3.56);
      plant(g,top,kind);
      ctx.obstacle(g,0,0,r,r);
    }
  }
  // Wind-blown leaves caught in small clusters near the drains.
  for(const street of Object.values(ctx.streets)){
    const cross=street.id!=='main'&&street.id!=='east';
    const count=cross?29:82;
    for(let i=0;i<count;i++){
      const s=cross?4+36*rng():-22+100*rng(),side=rng()>.5?-1:1;
      const g=group(street.frame(s),side*(1.12+rng()**.35*1.21),.003,0);
      const {leaf,finish}=leafPatch(g,true);
      const n=1+Math.floor(8*rng()**2);
      for(let k=0;k<n;k++){
        const len=.049+.107*rng();
        leaf((rng()-.5)*.48,0,(rng()-.5)*.84,rng()*tau,len,len*.26,rng()*.003,.004,rng()>.18?4:2,3);
      }
      finish();
    }
  }
}
