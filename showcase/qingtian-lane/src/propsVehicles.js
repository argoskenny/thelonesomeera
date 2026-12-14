import { buildScooters } from './scooters.js';
import * as THREE from 'three';

// Rounded rectangular coachwork lofted through calibrated horizontal sections.
// A section stores height, half beam, rear and front extents in metres.
export function buildVehicles(ctx,lib,poles){
  const {mat,glow,group,mesh,box,quad,ring,egg,cyl,rod,tube,paint,contact}=lib;
  const pi=Math.PI, sides=[-1,1];
  const tire=mat(0x1d1e21,.75,0), trim=mat(0x15191c,.37,.22),
    black=mat(0x090b0e,.82,.06), hard=mat(0x393d42,.54,.34),
    metal=mat(0x858c8f,.32,.62), chrome=mat(0xe7e7e1,.16,.83),
    glass=mat(0x222e3a,.104,.54), red=mat(0xac1d17,.26,.38),
    amber=mat(0xea7631,.28,.26), white=mat(0xe3e1d9,.29,.31);
  const shapes=new Map();
  function loft(p,m,rows,power=.4,count=32) {
    const key=[...rows,power,count].join(',');
    if(!shapes.has(key)){
      const pos=[],uv=[],indices=[];
      const pow=t=>Math.sign(t)*Math.abs(t)**power;
      for(let i=0;i<rows.length;i++){
        const [y,x,back,front]=rows[i];
        for(let j=0;j<count;j++){
          const a=j/count*pi*2, u=pow(Math.sin(a)),v=pow(Math.cos(a));
          pos.push(x*u,y,back+(v+1)*.5*(front-back));
          uv.push(j/count,i/(rows.length-1));
          if(i>0){
            const a0=(i-1)*count+j,a1=(i-1)*count+(j+1)%count;
            indices.push(a0,a1,a0+count,a0+count,a1,a1+count);
          }
        }
      }
      const top=(rows.length-1)*count;
      for(let j=1;j<count-1;j++)indices.push(0,j+1,j,top,top+j,top+j+1);
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(indices);geo.computeVertexNormals();shapes.set(key,geo);
    }
    return mesh(p,shapes.get(key),m);
  }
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
  function wheel(p,x,z,dir){
    const r=.326, w=.215;
    const g=group(p,x,r-.003,z,dir*pi/2);
    const n=32;
    ring(g,tire,0,0,0,r*.829,r*.171,n,14).scale.z=w*.829/.342;
    cyl(g,hard,0,0,0,r*.703,w*.78,1,n).rotation.x=pi/2;
    const h=w*.466;
    ring(g,metal,0,0,h,r*.645,r*.031,n).rotation.z=.1;
    cyl(g,black,0,0,h*.92,r*.627,.012,1,n).rotation.x=pi/2;
    cyl(g,metal,0,0,h*1.08,r*.152,.029,1,12).rotation.x=pi/2;
    // Inset brake rotor with a two-tone alloy wheel and a raised sidewall.
    ring(g,hard,0,0,.107,.271,.0025,n,4);
    ring(g,black,0,0,.098,.293,.004,n,4);
    ring(g,chrome,0,0,.105,.213,.004,n,4);
    cyl(g,hard,0,0,.101,.167,.007,1,24).rotation.x=pi/2;
    cyl(g,chrome,0,0,.125,.029,.008,1,16).rotation.x=pi/2;
    box(g,hard,-.129,.064,.105,.05,.107,.014);
    for(let k=0;k<5;k++){
      const a=k*2*pi/5, c=Math.cos(a),s=Math.sin(a);
      const spoke=group(g,0,0,0);spoke.rotation.z=a;
      box(spoke,metal,.071,0,.113,.094,.048,.028);
      for(const sign of sides){
        box(spoke,metal,.147,.024*sign,.109,.128,.024,.016).rotation.z=sign*.254;
        box(spoke,chrome,.147,.024*sign,.118,.126,.009,.002).rotation.z=sign*.254;
      }
      cyl(g,trim,.038*c,.038*s,.124,.008,.006,1,6).rotation.x=pi/2;
    }
    contact(p,x,0,z,w*2.2,r*2.4);
  }

  function car(){
    const g=group(ctx.frame(32),.69,0,0,.036);
    ctx.obstacle(g,0,0,.932,2.182);
    const body=mat(0x83939f,.201,.52), head=glow(0xfff2d6,8), core=glow(0xfffbea,28);
    body.userData.carReflect=1.64;
    const tail=glow(0xff3120,1.6);
    contact(g,0,0,0,2.88,6.07);
    loft(g,trim,[[.14,.692,-1.96,1.87],[.165,.83,-2.1,2.05],[.239,.869,-2.126,2.129],[.24,.802,-2,2]],.342,48);
    const shell=[[.187,.799,-2.068,2.021],[.245,.863,-2.138,2.143],[.328,.873,-2.168,2.154],
      [.45,.865,-2.151,2.121],[.487,.876,-2.168,2.14],[.632,.871,-2.155,2.123],
      [.737,.84,-2.141,2.036],[.749,.839,-2.139,2.032],[.796,.826,-2.127,1.92],
      [.854,.816,-2.107,1.481],[.901,.811,-2.011,1.153],[.931,.781,-1.729,.937],
      [.941,.75,-1.716,.94]];
    const panes=[[.87,.805,-1.996,1.212],[.932,.803,-1.962,1.1],[1.112,.761,-1.689,.773],
      [1.338,.695,-1.344,.353],[1.395,.686,-1.219,.212],[1.422,.613,-1.19,.184]];
    loft(g,body,shell,.28,56);
    const beads=ctx.rng(75122);
    const glassBump=paint(2048,384,(c,w,h)=>{
      c.fillStyle='#777';c.fillRect(0,0,w,h);
      for(let i=0;i<6800;i++){
        const x=beads()*w,y=beads()*h,r=.13+beads()**4*2.16;
        c.beginPath();c.ellipse(x,y,r,r*(1+beads()**6*3),0,0,pi*2);
        c.fillStyle=i%7?'#a7a7a7':'#cdcdcd'; c.fill();
      }
    });
    glassBump.colorSpace=THREE.NoColorSpace;
    const windshield=new THREE.MeshStandardMaterial({color:0x1c2a38,metalness:.54,roughness:.143,
      bumpMap:glassBump,bumpScale:.34});
    windshield.userData.carReflect=3.25;
    loft(g,windshield,panes,.285,48);
    loft(g,body,[[1.363,.68,-1.28,.299],[1.394,.697,-1.237,.244],[1.433,.644,-1.145,.148],
      [1.471,.488,-1.087,.069],[1.48,.241,-.9,-.123]],.462,40);
    // Horizontal strips matching the rounded transverse section of the bumper.
    function nose(x,y,depth){
      const k=shell.findIndex(row=>row[0]>=y),a=shell[k-1],b=shell[k],t=(y-a[0])/(b[0]-a[0]);
      const w=a[1]+t*(b[1]-a[1]),rear=a[2]+t*(b[2]-a[2]),front=a[3]+t*(b[3]-a[3]);
      const u=Math.min(.999,Math.abs(x/w));
      return [x,y,depth+rear+(front-rear)*.5*(1+(1-u**(2/.28))**.14)];
    }
    function strip(m,ranges,depth,steps=18){
      const pos=[],idx=[],uv=[];
      for(let i=0;i<ranges.length;i++){
        const [y,a,b]=ranges[i];
        for(let j=0;j<=steps;j++){
          const q=j/steps,n=pos.length/3;
          pos.push(...nose(a+(b-a)*q,y,depth));uv.push(q,i/(ranges.length-1));
          if(i<ranges.length-1&&j<steps)idx.push(n,n+1,n+steps+1,n+steps+1,n+1,n+steps+2);
        }
      }
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(idx);geo.computeVertexNormals();mesh(g,geo,m);
    }
    for(const f of sides){
      for(const z of [-1.331,1.327]){
        const a=group(g,f*.878,.321,z,f*pi/2);
        egg(a,black,0,0,.005,.361,.36,.012,22,12);
        const pts=Array.from({length:13},(_,i)=>[.362*Math.cos(pi*i/12),.361*Math.sin(pi*i/12),.016]);
        tube(a,trim,pts,.013,18,5);
        wheel(g,f*.801,z,f);
      }
      // Trace the pillars and panel shut-lines along the actual body sections.
      function skin(rows,y,z,lift=.002){
        const hi=rows.findIndex(a=>a[0]>=y),a=rows[hi-1],b=rows[hi],q=(y-a[0])/(b[0]-a[0]);
        const w=a[1]+q*(b[1]-a[1]),rear=a[2]+q*(b[2]-a[2]),front=a[3]+q*(b[3]-a[3]);
        const v=Math.min(.999,Math.abs((z-rear)/(front-rear)*2-1));
        const p=rows===panes?.285:.28;
        return [f*(w*(1-v**(2/p))**(p*.5)+lift),y,z];
      }
      function pillar(m,yz,r){
        tube(g,m,yz.map(([y,z])=>skin(panes,y,z,-r*.31)),r,18,8);
      }
      pillar(chrome,[[.916,.997],[.917,.524],[.918,-.273],[.928,-1.25],[.972,-1.616]],.012);
      pillar(trim,[[.917,.982],[1.115,.648],[1.289,.323],[1.375,.156]],.049);
      pillar(body,[[.91,1.016],[1.115,.67],[1.289,.35],[1.39,.165]],.038);
      pillar(body,[[.91,-1.753],[1.05,-1.548],[1.28,-1.24],[1.399,-1.077]],.079);
      pillar(trim,[[.921,-.221],[1.11,-.273],[1.396,-.345]],.044);
      pillar(trim,[[.929,-1.149],[1.11,-1.062],[1.381,-.972]],.021);
      pillar(trim,[[1.347,-1.113],[1.363,-.665],[1.367,-.251],[1.361,.159]],.018);
      const seam=path=>tube(g,trim,path.map(([y,z])=>skin(shell,y,z)),.0045,22,5);
      seam([[.927,-.22],[.851,-.218],[.632,-.206],[.487,-.196],[.329,-.193],[.28,-.193]]);
      seam([[.925,.941],[.778,.893],[.61,.874],[.416,.843],[.307,.816],[.283,.724],[.28,-.754],
        [.337,-.88],[.556,-1.08],[.721,-1.157],[.924,-1.151]]);
      tube(g,metal,[[f*.863,.313,-.928],[f*.879,.269,0],[f*.853,.311,.936]],.013);
      for(const z of [-1.003,-.072]){
        egg(g,hard,...skin(shell,.795,z),.018,.034,.108);
        egg(g,chrome,...skin(shell,.795,z,.024),.021,.018,.09);
      }
      rod(g,trim,[f*.792,.961,.728],[f*.943,1.018,.721],.038);
      egg(g,body,f*.959,1.051,.723,.117,.063,.082,14,8);
      egg(g,glass,f*.973,1.05,.678,.097,.049,.047,12);
      tube(g,trim,[[f*.733,.928,1.023],[f*.716,.856,1.472],[f*.657,.804,1.86],[f*.503,.751,2.023]],.006,14);
      rod(g,trim,[f*.613,.944,1.078],[f*.079,.962,1.063],.009);
      // Tapered reflector bowls, indicator corners and bright projector beams.
      const signRows=arr=>arr.map(([y,a,b])=>f>0?[y,a,b]:[y,-b,-a]);
      strip(trim,signRows([[.538,.433,.628],[.563,.401,.743],[.623,.364,.78],
        [.7,.406,.811],[.724,.45,.805],[.751,.755,.792]]),.02);
      strip(chrome,signRows([[.55,.451,.632],[.576,.406,.734],[.622,.383,.769],
        [.699,.441,.797],[.727,.679,.79]]),.025);
      strip(hard,signRows([[.561,.482,.624],[.585,.434,.73],[.654,.426,.777],[.694,.505,.77]]),.028);
      tube(g,head,[[.411,.606],[.442,.568],[.603,.556],[.721,.586],[.768,.623]].map(([x,y])=>nose(f*x,y,.037)),.009,16);
      const l=group(g,...nose(f*.581,.628,.041),f*.281);
      egg(l,chrome,0,0,-.008,.096,.068,.023,16,8);
      egg(l,head,0,0,.003,.073,.051,.022,16,8);
      egg(l,core,0,0,.019,.047,.038,.016,14,8);
      ring(l,metal,0,0,.016,.062,.005,18);
      egg(l,head,-f*.102,.002,.015,.036,.029,.013);
      const indicator=group(g,...nose(f*.757,.662,.037),f*1.02);
      egg(indicator,amber,0,0,0,.053,.026,.014);
      ctx.light(l,0,0,.069,0xfff3d8,9,8,'headlight');
      strip(black,signRows([[.23,.559,.729],[.255,.517,.781],[.366,.559,.797],[.397,.598,.777]]),.015);
      tube(g,chrome,[[.566,.244],[.742,.265],[.774,.374]].map(([x,y])=>nose(f*x,y,.022)),.009,9);
      const fog=group(g,...nose(f*.661,.319,.022),f*.391);
      egg(fog,metal,0,0,0,.062,.052,.019);
      egg(fog,glass,0,0,.011,.046,.043,.017);
      ring(fog,chrome,0,0,.017,.049,.004);
      const rear=group(g,f*.628,.718,-2.075,-f*.32);
      egg(rear,red,0,0,0,.254,.108,.081,14,8);
      egg(rear,tail,0,.013,-.046,.209,.041,.053,12);
      box(g,trim,f*.79,.255,-2.003,.153,.074,.012);
    }
    const grille=(m,rows,z)=>strip(m,rows.map(([y,w])=>[y,-w,w]),z);
    grille(trim,[[.472,.299],[.494,.332],[.633,.422],[.7,.48],[.716,.434]],.017);
    for(let i=0;i<5;i++){
      const y=.502+i*.036,w=.309+i*.024;
      grille(hard,[[y,w],[y+.014,w+.004]],.026);
    }
    tube(g,chrome,[[-.473,.703],[-.331,.645],[-.171,.625],[0,.582],[.171,.625],[.331,.645],[.473,.703]]
      .map(([x,y])=>nose(x,y,.033)),.013,24,7);
    egg(g,trim,0,.621,2.161,.085,.063,.019);
    ring(g,chrome,0,.621,2.183,.059,.007,24).scale.x=.08;
    grille(black,[[.22,.472],[.25,.508],[.326,.468],[.39,.431]],.018);
    for(let i=0;i<4;i++)grille(hard,[[.243+i*.041,.472-i*.015],[.25+i*.041,.469-i*.015]],.025);
    plate(g,'BKL-7206',.438,2.186);
    plate(g,'BKL-7206',.517,-2.172,-1);
    ring(g,chrome,0,.756,-2.15,.042,.007);
    egg(g,tail,0,1.343,-1.334,.18,.011,.019);
    egg(g,trim,0,1.462,-.902,.043,.047,.081);
    rod(g,trim,[0,1.469,-.916],[0,1.619,-1.111],.008,6,.56);
    cyl(g,metal,.565,.185,-2.099,.048,.144).rotation.x=pi/2;
    cyl(g,black,.565,.185,-2.174,.042,.012).rotation.x=pi/2;
  }
  car();

  buildScooters(ctx,lib,loft);
}
