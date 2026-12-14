import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Metres in vehicle coordinates. The positive Z axis points towards the lamps.
export function buildSedan(ctx,lib){
  const {mat,glow,group,mesh,box,quad,ring,egg,cyl,rod,tube,lathe,paint,contact}=lib;
  const pi=Math.PI, sides=[-1,1], sin=Math.sin, cos=Math.cos;
  const mix=(a,b,t)=>a+(b-a)*t;
  const clamp=t=>Math.min(1,Math.max(0,t));
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
  const sq=x=>x*x;
  const g=group(ctx.frame(32),.69,0,0,.036);
  ctx.obstacle(g,0,0,.932,2.182);
  const tire=mat(0x202125,.71,.025),trim=mat(0x171b1f,.38,.18),
    black=mat(0x090b0e,.82,.06),hard=mat(0x42464c,.51,.38),
    metal=mat(0xa7adb2,.29,.58),chrome=mat(0xededeb,.175,.81),
    glass=mat(0x344052,.12,.66),red=mat(0x981019,.2,.28),
    amber=mat(0xff9021,.21,.32),silver=mat(0xe5e8ee,.22,.61);
  function polished(color,roughness,metalness,reflect){
    const m=new THREE.MeshStandardMaterial({color,roughness,metalness});
    m.userData.carReflect=reflect;
    return m;
  }
  const body=polished(0x99a8b3,.203,.46,1.72);
  const enamel=polished(0x15191d,.154,.43,1.32);
  body.side=enamel.side=THREE.DoubleSide;
  const gap=mat(0x181b1d,.65,.14);
  const led=glow(0xff2312,1.97),dim=glow(0xea1007,.56);
  const head=glow(0xfff5df,4.3),core=glow(0xfff7de,17);
  const rain=ctx.rng(75122);
  const beads=paint(1024,512,(c,w,h)=>{
    c.fillStyle='#808080';c.fillRect(0,0,w,h);
    for(let i=0;i<4150;i++){
      const x=rain()*w,y=rain()*h,r=.16+rain()**5*1.42;
      c.beginPath();c.ellipse(x,y,r,r*(1+rain()**8*2.2),0,0,pi*2);
      c.fillStyle=i%4?'#a0a0a0':'#c7c7c7';c.fill();
    }
  });
  beads.colorSpace=THREE.NoColorSpace;
  const windows=polished(0x1d2b38,.108,.52,3.05);
  Object.assign(windows,{side:THREE.DoubleSide,transparent:true,opacity:.684,bumpMap:beads,bumpScale:.16});
  // A regular patch with explicit winding. Shared parametric edges let glass,
  // seals and stamped panels meet without overlapping the entire body.
  function patch(m,n,k,point,reverse=false,normalAt){
    const pos=[],uv=[],idx=[];
    for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
      const u=i/n,v=j/k;
      pos.push(...point(u,v));uv.push(u,v);
      if(i<n&&j<k){
        const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;
        if(reverse)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    if(normalAt){
      const {position,normal}=geo.attributes;
      for(let i=0;i<position.count;i++){
        const v=normalAt(position.getY(i),position.getZ(i)).normalize();
        normal.setXYZ(i,v.x,v.y,v.z);
      }
    }
    return mesh(g,geo,m);
  }
  const path=(m,fn,r,n=24)=>tube(g,m,Array.from({length:n+1},(_,i)=>fn(i/n)),r,n,6);
  function plate(p,text,y,z,dir=1,w=.38){
    const g=group(p,0,y,z,dir<0?pi:0);
    box(g,trim,0,0,0,w+.016,w*.45,.028);
    const plateMat=new THREE.MeshStandardMaterial({map:paint(400,163,(c,w,h)=>{
      c.fillStyle='#e5e3d9'; c.fillRect(0,0,w,h);
      c.strokeStyle='#4f5556';c.lineWidth=4;c.strokeRect(7,7,w-14,h-14);
      c.fillStyle='#20242a'; c.font='bold 108px sans-serif';c.textAlign='center';
      c.fillText(text,200,124,371);
      c.fillStyle='#61656b';c.fillRect(76,15,17,9);c.fillRect(307,15,17,9);
    })});
    quad(g,plateMat,0,0,.015,w,w*.41);
    for(const f of sides){
      const x=f*w*.288;
      egg(g,metal,x,w*.149,.015,.007,.007,.005,8,4);
    }
  }
  const axle=1.301, half=1.724, radius=.352;
  const belt=z=>.915-.055*z-.008*z*z;
  const arch=(d,y)=>Math.hypot(d,Math.max(0,y-.313));
  function width(y,z){
    // Ease out the shoulder at the tangency to the rounded bumper.
    let station=Math.abs(z);
    if(station>1.57)station-=sq(station-1.57)/.308;
    const r=arch(station-axle,y);
    const h=belt(z)-y;
    return .863-.033*sq(station/1.87)-.054*sq((y-.54)/.54)
      -.032*smooth((.27-y)/.09)-.038*smooth((.085-h)/.085)
      +.012*Math.exp(-sq((h-.119)/.032))+.008*Math.exp(-sq((y-.314)/.041))
      +.029*Math.exp(-sq((r-.365)/.086));
  }
  const side=(f,z,y,d=0)=>[f*(width(y,z)+d),y,z];
  function wheel(x,z,f){
    const w=group(g,x,.311,z,f*pi/2);
    // A radiused shoulder and a nearly flat tread, with inset brake disc.
    lathe(w,tire,0,0,0,[[.196,-.082],[.23,-.1],[.271,-.101],[.301,-.092],
      [.312,-.074],[.313,.074],[.301,.092],[.269,.102],[.231,.101],[.2,.082]],64).rotation.x=pi/2;
    const disc=(m,d,r,h,n=48)=>cyl(w,m,0,0,d,r,h,1,n).rotation.x=pi/2;
    disc(black,.021,.225,.109);
    disc(hard,.077,.17,.009);disc(enamel,.084,.076,.007);
    box(w,hard,-.128,.02,.084,.05,.118,.03);
    for(const r of [.216,.224,.265,.287])ring(w,trim,0,0,r>.28?.098:.102,r,.0017,60);
    for(const d of [-.051,-.019,.019,.051])ring(w,black,0,0,d,.311,.0028,64);
    for(let i=0;i<57;i++){
      const t=i*2*pi/57;
      for(const s of sides)rod(w,black,[.313*cos(t),.313*sin(t),s*.041],
        [.31*cos(t+.048),.31*sin(t+.048),s*.08],.0024,4);
    }
    ring(w,metal,0,0,.096,.202,.012,56,9);
    ring(w,silver,0,0,.105,.209,.0038,64);
    disc(metal,.104,.052,.024,32);disc(chrome,.118,.027,.005);
    disc(enamel,.122,.02,.002);
    for(let j=0;j<5;j++){
      const a=j*2*pi/5;
      const hub=group(w);hub.rotation.z=a;
      box(hub,metal,.066,0,.106,.072,.048,.025);
      for(const s of sides){
        box(hub,metal,.143,s*.029,.101,.128,.023,.024).rotation.z=.284*s;
        box(hub,silver,.143,s*.029,.114,.128,.013,.003).rotation.z=.284*s;
      }
      cyl(hub,trim,.032,.023,.117,.01,.004,1,10).rotation.x=pi/2;
      cyl(hub,silver,.032,.023,.12,.006,.006,1,6).rotation.x=pi/2;
    }
    contact(g,x,0,z,.56,.71);
    contact(g,x,0,z,.31,.423);
  }
  contact(g,0,0,0,3.09,6.36);
  for(const z of [-1.36,0,1.36])contact(g,0,0,z,2.53,2.93);
  box(g,black,0,.345,0,1.21,.401,3.94);
  box(g,black,0,.269,0,1.55,.163,1.88);
  for(const f of sides){
    // Break the side skin at each wheel opening. The same arc generates
    // the rolled lip, the return into the wheel well, and its dark liner.
    function flank(zAt,yAt,n){
      patch(body,n,36,(u,t)=>{
        const z=zAt(u);
        return side(f,z,mix(yAt(u),belt(z),t));
      },f>0,(y,z)=>{
        // Centre differences keep reflections continuous across the three
        // side panels, including the vertical tangents at the arch ends.
        const step=.0005;
        return new THREE.Vector3(f*2*step,width(y-step,z)-width(y+step,z),
          width(y,z-step)-width(y,z+step));
      });
    }
    const flat=(a,b,n)=>flank(u=>mix(a,b,u),()=>.175,n);
    flat(-half,-axle-radius,7);flat(-axle+radius,axle-radius,52);flat(axle+radius,half,7);
    for(const e of sides){
      patch(trim,6,5,(u,t)=>side(f,e*mix(axle+radius,half,u),.175+t*.048,.003),f*e>0);
      box(g,black,f*.696,.224,e*1.803,.218,.104,.239);
    }
    for(const z of [-axle,axle]){
      const arc=u=>z-radius*cos(pi*u),top=u=>.313+radius*sin(pi*u);
      flank(arc,top,48);
      function lip(u){
        const t=clamp((u-.1)/.8);
        return [arc(t),top(t)-Math.max(0,Math.abs(u-.5)-.4)*1.38];
      }
      patch(black,60,2,(u,t)=>{
        const [a,y]=lip(u);return [f*mix(width(y,a),.592,t),y,a];
      },f<0);
      path(body,u=>{const [a,y]=lip(u);return side(f,a,y,-.003)},.009,60);
      // Close the inboard face too. Otherwise the opposite pavement is
      // visible between the tread and fender when viewed at axle height.
      patch(black,48,1,(u,t)=>[f*.596,mix(.174,top(u),t),arc(u)],f>0);
      wheel(f*.751,z,f);
    }
    patch(trim,64,5,(u,t)=>side(f,mix(-.95,.95,u),.175+t*.048,.005),f>0);
    for(const z of [-axle,axle]){
      box(g,black,f*.745,.196,z-.349,.186,.109,.015);
    }
    path(metal,t=>side(f,mix(-.886,.886,t),.222,.002),.004);
  }
  // All four pillars share the windscreen rake and the same curved waist.
  function edge(e,t){
    return e>0?mix(.976,.095,t)+.079*sin(pi*t):mix(-1.59,-.958,t)-.093*sin(pi*t);
  }
  function cab(f,z,t,d=0){
    const y=mix(belt(z),1.387-.046*sq(z+.435),t);
    const w=mix(width(belt(z),z),.651-.027*sq(z+.435),t)+.025*sin(pi*t);
    return [f*(w+d),y,z];
  }
  function screen(e,u,t,d=0){
    const [w,y,z]=cab(1,edge(e,t),t);
    const curve=1-u*u;
    return [u*w,y+curve*(.024+.026*t)+d*.84,z+e*(curve*(.126-.05*t)+d*.55)];
  }
  function roof(u,t){
    const a=screen(-1,u,1),b=screen(1,u,1);
    return [mix(a[0],b[0],t)+u*.009*sin(pi*t),
      mix(a[1],b[1],t)+sin(t*pi)*(.026+.022*(1-u*u)),mix(a[2],b[2],t)];
  }
  patch(body,48,20,(u,t)=>roof(u*2-1,t),true);
  for(const e of sides){
    const front=e>0;
    const w=front?.911:.862;
    const windowBand=(m,a,b,l,r,n,k)=>patch(m,n,k,(u,v)=>screen(e,mix(l,r,u),mix(a,b,v)),!front);
    windowBand(windows,.064,.947,-w,w,46,21);
    windowBand(enamel,0,.064,-w,w,46,3);
    windowBand(enamel,.947,1,-w,w,46,3);
    for(const f of sides){
      const rim=w+.018;
      windowBand(enamel,0,1,Math.min(f*w,f*rim),Math.max(f*w,f*rim),3,22);
      windowBand(body,0,1,Math.min(f*rim,f),Math.max(f*rim,f),5,22);
      path(body,t=>screen(e,f,t,-.005),.012);
      if(front)path(trim,t=>roof(f*.895,t),.006);
      if(front){
        const blade=u=>screen(1,mix(f*.85,f*.075,u),.065+.014*sin(pi*u),.009);
        path(trim,blade,.0085);
        rod(g,trim,screen(1,f*.235,.014,.015),blade(.46),.011);
      }
    }
    if(!front){
      for(let j=0;j<11;j++)path(hard,u=>screen(-1,(u-.5)*1.684,.138+j*.071,.001),.00074);
      path(led,u=>screen(-1,(u-.5)*.42,.907,.003),.008);
    }
  }
  const lower=t=>edge(-1,t)+.284-.158*t;
  const upper=t=>edge(1,t)-.085-.028*t;
  const upright=t=>-.168-.143*t;
  for(const f of sides){
    function band(m,a,b,l,r,n,k){
      patch(m,n,k,(u,v)=>{
        const t=mix(a,b,v);
        return cab(f,mix(l(t),r(t),u),t);
      },f>0);
    }
    const A=upper,C=lower;
    band(body,0,1,t=>edge(-1,t),C,14,32);
    band(body,0,1,A,t=>edge(1,t),6,32);
    band(enamel,0,.049,C,A,42,3);band(trim,.93,1,C,A,42,3);
    const bars=[C,t=>C(t)+.032,t=>-.936+.187*t,t=>-.903+.187*t,
      t=>upright(t)-.061,t=>upright(t)+.057,t=>A(t)-.04,t=>A(t)];
    for(let i=0;i<7;i++)band(i%2?windows:enamel,.049,.93,bars[i],bars[i+1],i%2?26:4,24);
    path(metal,u=>cab(f,mix(C(0),A(0),u),.013,.004),.006);
    path(gap,t=>cab(f,upright(t),t,.002),.003);
    path(gap,t=>cab(f,-1.216+.316*t,t,.002),.0032);
    path(trim,t=>cab(f,mix(C(.943),A(.943),t),.943,.001),.006);
    path(gap,t=>cab(f,A(t),t,.001),.004);
    // Project every shut line onto the stamping rather than cutting corners.
    function seam(points){
      const curve=new THREE.CatmullRomCurve3(points.map(([z,y])=>new THREE.Vector3(z,y,0)));
      path(gap,t=>{const v=curve.getPointAt(t);return side(f,v.x,v.y,.001)},.0037,96);
    }
    seam([[-1.216,belt(-1.216)],[-1.288,.84],[-1.262,.728],[-1.102,.658],
      [-.918,.461],[-.841,.295],[-.76,.269],[.78,.268],[.853,.314],[.89,.571],[.894,belt(.894)]]);
    seam([[-.168,belt(-.168)],[-.15,.59],[-.156,.268]]);
    path(gap,t=>side(f,mix(.894,half,t),belt(mix(.894,half,t))-.012,.001),.003);
    for(const a of [-1,1]){
      path(gap,t=>side(f,a*mix(axle+(a>0?.202:.311),half,t),mix(a>0?.605:.473,belt(a*half)-.011,t),.001),.003);
    }
    for(const z of [-1.006,-.008]){
      const y=belt(z)-.152;
      egg(g,hard,...side(f,z,y),.008,.035,.101,28,12);
      for(const a of sides)egg(g,body,...side(f,z+a*.081,y,.013),.022,.019,.028,16,8);
      path(metal,t=>side(f,z+(t-.5)*.178,y+.009*(t-.5),.022+sin(t*pi)*.013),.012,16);
      egg(g,black,...side(f,z-.08,y,.034),.003,.006,.006);
    }
    if(f<0)path(gap,t=>{
      const p=a=>Math.sign(a)*Math.abs(a)**.42;
      return side(f,-1.50+p(cos(2*pi*t))*.102,.803+p(sin(2*pi*t))*.086,.002);
    },.003,42);
    // Triangular sail and fold joint, two-tone mirror case and recessed glass.
    egg(g,trim,...cab(f,.718,.093),.048,.062,.102,18,10);
    rod(g,trim,[f*.795,.937,.724],[f*.941,.986,.681],.029,12);
    const mirror=group(g,f*.966,1.011,.672,-f*.185);
    egg(mirror,trim,0,0,0,.13,.073,.085,26,14);
    egg(mirror,body,0,.014,.01,.131,.066,.082,26,14);
    egg(mirror,enamel,0,0,-.046,.118,.061,.048,22,12);
    egg(mirror,glass,0,0,-.064,.111,.054,.034,24,14);
    egg(mirror,silver,f*.079,0,.067,.042,.006,.009,16,8);
  }
  // Geometry behind the tinted glass. The window openings are hollow.
  const cloth=mat(0x323335,.9,.01);
  box(g,black,0,.763,-.332,1.506,.107,2.603);
  for(const f of sides){
    path(trim,t=>cab(f,mix(-1.39,.848,t),0,-.027),.028,32);
  }
  box(g,trim,0,.874,-1.34,1.34,.133,.53);
  egg(g,trim,0,.813,.691,.708,.078,.281,32,14);
  const seatBack=new RoundedBoxGeometry(.437,.462,.151,4,.073);
  const headrest=new RoundedBoxGeometry(.253,.193,.151,4,.062);
  for(const f of sides){
    for(const z of [-1.016,-.164]){
      mesh(g,seatBack,cloth,f*.366,.849,z).rotation.x=-.2;
      for(const a of sides)rod(g,metal,[f*.366+a*.066,1.041,z-.034],[f*.366+a*.066,1.184,z-.051],.007);
      mesh(g,headrest,cloth,f*.366,z<-.5?1.134:1.192,z-.052).rotation.x=-.135;
    }
  }
  ring(g,trim,-.371,.921,.438,.164,.019,40,8).rotation.x=-.34;
  egg(g,black,-.371,.919,.438,.079,.066,.054);
  rod(g,trim,screen(1,0,.897,-.025),[0,1.258,.338],.015);
  box(g,trim,0,1.259,.336,.241,.074,.043);
  egg(g,trim,0,1.439,-.884,.042,.028,.082);
  rod(g,trim,[0,1.455,-.89],[0,1.612,-1.116],.006,8,.4);

  // Both bumpers, lamps, grilles and lines follow the same wraparound ends.
  // Angle zero is the centre. Each side wall terminates at +/- pi/2.
  function end(e,a,y,d=0){
    const s=sin(a),c=Math.max(0,cos(a)),front=e>0;
    const z=half*e;
    const rise=front?.405-.075*sq((y-.37)/.43)-.027*smooth((y-.68)/.12):
      .425-.048*sq((y-.48)/.52)+.016*smooth((y-.93)/.03);
    const recess=front?0:.053*(1-smooth((Math.abs(s)-.28)/.21))*smooth((y-.489)/.05)*(1-smooth((y-.712)/.044));
    return [s*(width(y,z)+d),y,e*(half+rise*c**.62+(.017*Math.exp(-sq((y-.46)/.028))-recess)*c+d*c)];
  }
  const rim=(e,a)=>end(e,a,belt(e*half)+.021*cos(a));
  function deck(e,u,t){
    const a=u*pi/2,A=screen(e,sin(a),0),B=rim(e,a);
    const z=mix(A[2],B[2],t);
    const crown=sin(pi*t)*(.022+.011*cos(a))*(1-u**6);
    const crease=.011*Math.exp(-sq((Math.abs(u)-.423+.109*t)/.076))*sin(pi*t);
    return [mix(A[0],B[0],t),mix(A[1],B[1],t)+crown+crease,z];
  }
  for(const e of sides){
    patch(body,96,48,(u,t)=>{
      const a=pi*(u-.5);return end(e,a,mix(.175,rim(e,a)[1],t));
    },e<0);
    patch(body,96,24,(u,t)=>deck(e,2*u-1,t),e>0);
    // Blend each outer edge of the hood and boot lid down to the shoulder.
    for(const f of sides){
      patch(body,32,6,(u,t)=>{
        const A=deck(e,f,u),B=side(f,A[2],belt(A[2]));
        return A.map((v,i)=>mix(v,B[i],t));
      },f*e<0);
      path(gap,t=>deck(e,f*(e>0?.657-.24*t:.643-.079*t),t),.0038,32);
    }
    path(gap,t=>deck(e,t*2-1,.006),.0034,60);
    path(gap,t=>rim(e,pi*(t-.5)*.697),.003,48);
    patch(trim,68,5,(u,t)=>end(e,(u-.5)*pi,.175+t*.048,.003),e<0);
  }
  // Strip profiles store wrap angle, lower and upper edges of each lens.
  function ribbon(e,f,m,rows,d){
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i];
      patch(m,Math.max(3,Math.ceil((b[0]-a[0])*32)),4,(u,t)=>{
        const angle=mix(a[0],b[0],u),y=mix(mix(a[1],b[1],u),mix(a[2],b[2],u),t);
        return end(e,f*angle,y,d);
      },e*f<0);
    }
  }
  const trace=(e,f,m,arr,d,r)=>tube(g,m,arr.map(([a,y])=>end(e,f*a,y,d)),r,36,7);
  const panel=(e,m,y0,y1,w0,w1,d)=>patch(m,52,10,(u,t)=>end(e,(u*2-1)*mix(w0,w1,t),mix(y0,y1,t),d),e<0);
  panel(1,enamel,.531,.717,.259,.598,.004);
  for(let j=0;j<5;j++){
    const y=.552+j*.029,w=.249+j*.042;
    panel(1,hard,y,y+.005,w,w+.006,.007);
  }
  panel(1,black,.221,.514,.531,.798,.005);
  for(let j=0;j<9;j++){
    const y=.234+j*.031;
    panel(1,hard,y,y+.01,.52+j*.028,.53+j*.028,.009);
  }
  for(const f of sides){
    trace(1,f,metal,[[0,.224],[.32,.224],[.506,.224],[.572,.263],[.657,.372]],.01,.005);
    ribbon(1,f,trim,[[.389,.589,.603],[.518,.566,.696],[.83,.564,.738],[1.08,.601,.748],[1.36,.716,.748],[1.425,.744,.747]],.006);
    ribbon(1,f,chrome,[[.421,.59,.603],[.53,.576,.687],[.83,.577,.724],[1.07,.613,.737],[1.356,.73,.738]],.011);
    ribbon(1,f,hard,[[.47,.6,.612],[.634,.584,.684],[.87,.59,.71],[1.064,.63,.72],[1.244,.711,.723]],.015);
    ribbon(1,f,amber,[[1.064,.652,.679],[1.219,.697,.719],[1.30,.726,.729]],.02);
    trace(1,f,head,[[.445,.598],[.544,.584],[.84,.585],[1.025,.618],[1.133,.66]],.024,.005);
    trace(1,f,chrome,[[0,.571],[.194,.58],[.32,.631],[.516,.691],[.843,.733],[1.348,.742]],.013,.009);
    const l=group(g,...end(1,f*.789,.652,.023),f*.346);
    egg(l,chrome,0,0,-.006,.082,.065,.026,28,16);
    egg(l,enamel,0,0,.009,.062,.057,.018,24,12);
    ring(l,silver,0,0,.022,.051,.006,36,8);
    egg(l,head,0,0,.023,.045,.045,.019,28,14);
    egg(l,core,0,0,.04,.027,.027,.007,20,10);
    egg(l,metal,-f*.105,-.013,-.002,.044,.042,.02,20,12);
    egg(l,head,-f*.105,-.013,.016,.026,.024,.017,20,12);
    ctx.light(l,0,0,.062,0xfff2d8,9,8,'headlight');
    ribbon(1,f,trim,[[.755,.25,.259],[.87,.243,.393],[1.017,.246,.49],[1.087,.249,.49],[1.185,.28,.405],[1.224,.311,.334]],.009);
    trace(1,f,metal,[[.781,.259],[.89,.254],[1.044,.259],[1.157,.285],[1.196,.34]],.014,.006);
    for(let j=0;j<3;j++){
      const y=.397+.019*j;
      ribbon(1,f,hard,[[.909+.027*j,y,y+.007],[1.12,y+.011,y+.018]],.01);
    }
    const fog=group(g,...end(1,f*.982,.337,.012),f*.533);
    egg(fog,black,0,0,-.012,.072,.065,.027,24,14);
    egg(fog,metal,0,0,-.004,.061,.057,.023,22,14);
    egg(fog,glass,0,0,.011,.047,.045,.015,22,14);
    ring(fog,chrome,0,0,.018,.047,.0038,32);
    ring(fog,hard,0,0,.022,.032,.0025,28);
    egg(fog,metal,0,.011,.025,.017,.007,.003,16,10);
    // Two sections of the rear light unit straddle the boot aperture.
    ribbon(-1,f,gap,[[.344,.731,.738],[.473,.728,.816],[.896,.718,.884],[1.135,.693,.894],[1.463,.765,.878],[1.55,.853,.859]],.005);
    ribbon(-1,f,red,[[.361,.739,.746],[.476,.737,.807],[.899,.726,.875],[1.129,.704,.882],[1.455,.771,.868],[1.526,.848,.855]],.011);
    ribbon(-1,f,silver,[[.475,.746,.749],[.703,.747,.782],[.921,.744,.788],[1.26,.754,.791],[1.341,.79,.794]],.016);
    ribbon(-1,f,amber,[[1.06,.752,.778],[1.215,.753,.781],[1.276,.778,.783]],.019);
    for(let j=0;j<29;j++){
      const a=.715+.019*j;
      ribbon(-1,f,hard,[[a,.753,.779],[a+.004,.753,.779]],.021);
    }
    for(const off of [0,.018,.036]){
      trace(-1,f,dim,[[.463,.761],[.52,.785+off*.25],[.89,.803+off],[1.144,.806+off],[1.372,.821+off*.61]],.02,.006);
    }
    trace(-1,f,led,[[.397,.748],[.49,.797],[.643,.825],[.968,.862],[1.165,.866],[1.451,.851]],.021,.007);
    for(let i=0;i<17;i++){
      const a=.744+i*.033;
      egg(g,led,...end(-1,f*a,.818+.013*sin(i*pi/16),.026),.005,.005,.005,8,5);
    }
    trace(-1,f,gap,[[.885,.98],[.879,.866],[.853,.728],[.764,.574],[.657,.487],[.482,.478],[.23,.477],[0,.477]],.006,.0044);
    path(gap,t=>end(-1,f*(.858+.023*t),.715+t*.166,.027),.004);
    ribbon(-1,f,trim,[[.592,.245,.249],[.74,.228,.287],[1.16,.23,.34],[1.314,.261,.306]],.006);
    ribbon(-1,f,red,[[.635,.245,.249],[.754,.238,.279],[1.151,.241,.325],[1.24,.266,.297]],.013);
    for(const a of [.34,.872]){
      const sensor=group(g,...end(-1,f*a,.399,.002),-f*a*.41);
      ring(sensor,hard,0,0,0,.014,.002,14);
    }
  }
  // Badge, plate holders, rear camera and license lights.
  for(const e of sides){
    const y=e>0?.62:.839;
    const badge=group(g,...end(e,0,y,.013),e>0?0:pi);
    egg(badge,enamel,0,0,0,.081,.057,.018,26,14);
    ring(badge,chrome,0,0,.014,.051,.0055,36,8).scale.x=.074;
    tube(badge,silver,[[-.048,.019,.02],[-.02,.01,.021],[0,-.016,.022],[.02,.01,.021],[.048,.019,.02]],.005,18);
  }
  // Edge of the number-plate recess and latch.
  for(const f of sides){
    trace(-1,f,hard,[[.37,.716],[.318,.67],[.29,.554],[.24,.528],[.006,.528]],.003,.002);
  }
  panel(-1,chrome,.709,.731,.367,.385,.009);
  panel(-1,trim,.691,.708,.328,.367,.009);
  egg(g,black,...end(-1,0,.698,.018),.018,.013,.018);
  for(const f of sides)egg(g,glow(0xffe8be,1.1),...end(-1,.159*f,.695,.017),.026,.004,.006);
  box(g,trim,0,.414,2.127,.415,.173,.038);
  plate(g,'BKL-7206',.414,2.152,1,.376);
  box(g,black,0,.608,-2.081,.384,.166,.037);
  plate(g,'BKL-7206',.608,-2.104,-1,.369);
  box(g,black,.515,.177,-1.738,.313,.106,.413);
  cyl(g,metal,.561,.165,-1.926,.045,.328,1,32).rotation.x=pi/2;
  cyl(g,black,.561,.165,-2.091,.04,.003,1,32).rotation.x=pi/2;
}
