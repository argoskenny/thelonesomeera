import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI, {sin, cos, abs, sqrt, exp} = Math;
const V = (x,y,z)=>new T.Vector3(x,y,z);
const add = (v,a)=>v.clone().add(a);
const lerp = (a,b,t)=>a+(b-a)*t;
const mix = (a,b,t)=>a.clone().lerp(b,t);
const S = [-1,1];
const up = V(0,1,0), across = V(1,0,0);
const std = (c,r=.36,m=.2,p={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,...p,side:T.DoubleSide});
const lit = (c,i)=>std(c,.19,.04,{emissive:c,emissiveIntensity:i});
function canvas(w,h,fn,linear=false){
  const b=document.createElement('canvas'); b.width=w; b.height=h;
  fn(b.getContext('2d'),w,h);
  const t=new T.CanvasTexture(b); t.anisotropy=4;
  t.colorSpace=linear?T.NoColorSpace:T.SRGBColorSpace;
  return t;
}
function stamp(w,h,fn){
  return std(0xffffff,.39,.11,{map:canvas(w,h,fn),alphaTest:.37,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
}
function lettering(c,s,x,y,h,color,width){
  c.font='italic 1000 '+h+'px Arial, sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillStyle=color; c.fillText(s,x,y,width);
}
function badge(c,x,y,l,color){
  c.fillStyle=color;
  for(let i=0;i<3;i++){
    let u=x+l*(i*.34-.35),v=y+l*(1-i)*.15;
    c.beginPath(); c.moveTo(u-l*.22,v+l*.32); c.lineTo(u+l*.04,v-l*.32); c.lineTo(u+l*.28,v-l*.32); c.lineTo(u+.02*l,v+l*.32); c.fill();
  }
}
// Each static subassembly has one draw per finish. Body, wheel and suspension
// batches use the same coordinate convention as the suspension contact solver.
function batch(group){
  const parts=new Map();
  function part(g,m){
    if(!parts.has(m))parts.set(m,[]);
    if(g.index)g=g.toNonIndexed();
    parts.get(m).push(g);
    return g;
  }
  function patch(m,n,k,at,flipU=false,flipV=false){
    const g=new T.PlaneGeometry(1,1,n,k),{position,uv}=g.attributes;
    for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
      let a=i/n,b=j/k,id=j*(n+1)+i,q=at(a,b);
      position.setXYZ(id,q.x,q.y,q.z); uv.setXY(id,flipU?1-a:a,flipV?1-b:b);
    }
    g.computeVertexNormals(); return part(g,m);
  }
  function plate(m,a,b,c,d){return patch(m,1,1,(s,t)=>mix(mix(a,b,s),mix(c,d,s),t))}
  function box(m,x,y,z,w,h,d,r=0,ax=0,ay=0,az=0){
    let g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d);
    return part(g.rotateX(ax).rotateY(ay).rotateZ(az).translate(x,y,z),m);
  }
  function pipe(m,a,b,r,n=8,end=r){
    const g=new T.CylinderGeometry(end,r,a.distanceTo(b),n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,b.clone().sub(a).normalize()));
    return part(g.translate(...mix(a,b,.5).toArray()),m);
  }
  function tube(m,points,r,n=6,s=points.length*2){
    return part(new T.TubeGeometry(new T.CatmullRomCurve3(points),s,r,n,false),m);
  }
  function ring(m,center,r,t,axis=across,n=40){
    const g=new T.TorusGeometry(r,t,8,n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,0,1),axis));
    return part(g.translate(...center.toArray()),m);
  }
  // Components with the same response to light share a single physical
  // material, baking each part's linear pigment into its vertices.
  function tint(material,finishes){
    const items=[];
    for(const m of finishes){
      for(const geo of parts.get(m)||[]){
        const n=geo.attributes.position.count;
        const c=new T.BufferAttribute(new Float32Array(n*3),3);
        for(let i=0;i<n;i++)c.setXYZ(i,m.color.r,m.color.g,m.color.b);
        geo.setAttribute('color',c);
        items.push(geo);
      }
      parts.delete(m);
    }
    if(items.length)parts.set(material,items);
  }
  function commit(){
    for(const [m,geos] of parts){
      let g=mergeGeometries(geos),mesh=new T.Mesh(g,m);
      mesh.castShadow=mesh.receiveShadow=true;
      group.add(mesh);
      for(const a of geos)a.dispose();
    }
    parts.clear();
  }
  return {part,patch,plate,box,pipe,tube,ring,commit,tint};
}

// Red is dry clods, green a clear water bead height field, blue mineral speckle.
// Project in assembly space to avoid stretching detail over small body parts.
function roadFilm(){
  let rng=781324;
  function rand(){rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296}
  const tex=canvas(768,768,(c,w,h)=>{
    c.fillStyle='black'; c.fillRect(0,0,w,h);
    const pixels=c.getImageData(0,0,w,h);
    for(let i=2;i<pixels.data.length;i+=4)pixels.data[i]=rand()*250;
    c.putImageData(pixels,0,0);
    c.globalCompositeOperation='lighter';
    for(let i=0;i<420;i++){
      const x=rand()*w,y=rand()*h,l=.8+rand()**3*11;
      for(let j=0;j<34;j++){
        const f=rand()**2,s=l*(1-f)*rand()+.23;
        c.fillStyle='rgba(255,0,0,'+(.04+.75*rand())+')';
        c.beginPath(); c.ellipse(x+(rand()-.5)*l*f*9,y+(rand()-.5)*l*f*16,s*.8,s*1.12,rand()*.38,0,PI*2);c.fill();
      }
    }
    for(let i=0;i<5500;i++){
      const x=rand()*w,y=rand()*h,r=1+rand()**4*3.3;
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'#00ff00');g.addColorStop(.72,'#008800');g.addColorStop(1,'#000000');
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
  },true);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  const dirt={value:.03},weather={value:new T.Vector2(0,0)};
  function coat(...materials){
    for(const m of materials){
      m.onBeforeCompile=(s)=>{
        s.uniforms.roadMud=dirt;
        s.uniforms.filmWeather=weather;
        s.uniforms.filmMap={value:tex};
        s.vertexShader='varying vec3 filmP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n filmP=position;');
        s.fragmentShader='uniform float roadMud; uniform vec2 filmWeather; uniform sampler2D filmMap; varying vec3 filmP;\n'+s.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 filmUV=vec2(filmP.x+filmP.z*.67,filmP.y-abs(filmP.z)*.91);
          vec3 beads=texture2D(filmMap,filmUV*1.1).rgb;
          vec3 stains=texture2D(filmMap,filmUV*.36).rgb;
          vec3 speck=texture2D(filmMap,filmUV*.173+filmP.z*.17).rgb;
          float creep=filmWeather.x*.014+filmP.x*.007+filmWeather.y*.007;
          float beadsH=.72*beads.g+.51*texture2D(filmMap,filmUV*vec2(1.52,.92)+vec2(.23,creep)).g;
          float coatWeight=clamp(roadMud * (1.61-filmP.y*.90)+.08,0.,1.);
          float mudMix=clamp(coatWeight*(.24+stains.r*.8+speck.r*.43+beads.r*1.26+beads.b*.22),0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.106,.054,.024)*(.45+.82*beads.b),mudMix);
        `).replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor,.54,mudMix);
          roughnessFactor*=1.-.61*beadsH;
        `).replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          normal=normalize(normal+vec3(dFdx(beadsH),dFdy(beadsH),0.)*.52*(1.-mudMix));
        `);
      };
    }
  }
  return {coat,dirt,weather};
}

export function createCar(){
  const root=new T.Group(),body=new T.Group(),wheels=[],arms=[],spinners=[];
  root.name='Kestrel 07 AWD'; root.add(body);
  const {patch,plate,box,pipe,tube,ring,commit}=batch(body);
  const paint=std(0xffb207,.223,.22), carbon=std(0x262932,.35,.35), black=std(0x0e1216,.51,.13);
  const seal=std(0x080a0d,.59,.11), steel=std(0x9ca2ab,.26,.83), darkSteel=std(0x525862,.32,.77);
  const white=std(0xf0ede3,.31,.25), red=std(0xf22d13,.31,.35), amber=std(0xe77d04,.29,.37);
  const glass=std(0x17242b,.125,.33,{transparent:true,opacity:.78,envMapIntensity:1.46});
  glass.forceSinglePass=true;
  const tyre=std(0x242423,.64,.025), tread=std(0x302e2b,.62,.04), rim=std(0x7f6b52,.29,.77);
  const brakeLED=lit(0xff1010,4), led=lit(0xff1606,3.5), orange=lit(0xff5200,2.6), lamp=lit(0xffefca,4), smoked=std(0x521016,.16,.39);
  const alloy=std(0xffffff,.331,.72,{vertexColors:true});
  const rubber=std(0xffffff,.611,.028,{vertexColors:true});
  const damper=std(0xffffff,.321,.46,{vertexColors:true});
  const {coat,dirt,weather}=roadFilm(); coat(paint,carbon,black,glass,amber,white,darkSteel,rubber,alloy);
  const race=stamp(512,448,(c,w,h)=>{
    c.fillStyle='#f3f2ec'; c.fillRect(0,0,w,h);
    c.fillStyle='#10141a';c.fillRect(9,9,w-18,h-18);
    lettering(c,'M O N S O O N',w/2,57,60,'#ffbc06',420);
    c.fillStyle='#f8f8f3'; c.fillRect(9,98,w-18,h-107);
    lettering(c,'07',w/2-8,300,407,'#101318',473);
  });
  const rear=stamp(1024,192,(c,w,h)=>{
    badge(c,518,58,91,'#ffb010'); lettering(c,'K  E  S  T  R  E  L',w/2,150,83,'white',813);
  });
  const wind=stamp(512,288,(c,w,h)=>{
    lettering(c,'07',152,118,236,'#ffae05',291);
    lettering(c,'A W D   /   T 1',154,257,43,'#fafaf4',265);
  });
  const sponsor=stamp(640,144,(c,w,h)=>{
    badge(c,73,74,120,'#ffe3a2'); lettering(c,'KESTREL',387,82,108,'white',483);
  });
  const license=stamp(480,138,(c,w,h)=>{
    c.fillStyle='#f0ebd3';c.fillRect(0,0,w,h);
    c.strokeStyle='#262321';c.lineWidth=10;c.strokeRect(11,11,w-22,h-22);
    lettering(c,'M R • 0 7',242,76,106,'#171914',415);
  });
  coat(race,sponsor,license);
  // Cross sections of the monocoque. All seams and painted flashes follow the
  // same shell as the arches, waist and belt line.
  const stations=[
    [-2.15,.945,.964],[-2.06,1.005,1.012],[-1.83,1.066,1.067],
    [-1.39,1.086,1.102],[-.95,1.04,1.139],[-.71,.993,1.153],
    [-.22,.968,1.17],[.52,.987,1.194],[.91,1.039,1.215],
    [1.38,1.087,1.238],[1.88,1.078,1.243],[2.15,1.019,1.197]];
  function profile(z,i){
    let k=1;while(k<stations.length-1&&z>stations[k][0])k++;
    let a=stations[k-1],b=stations[k],s=(z-a[0])/(b[0]-a[0]);
    return lerp(a[i],b[i],s);
  }
  function arch(z){let x=abs(z)-1.39; return .445+sqrt(Math.max(0,.607**2-x*x))}
  function bulge(z){return exp(-((abs(z)-1.39)**2)*4.4)}
  function top(x,z,h=0){
    const u=abs(x),w=profile(z,1),a=profile(z,2);
    return V(x*w,a+.035-.089*u*u*u*u+.074*bulge(z)*exp(-((u-.84)**2)*54)+h,z);
  }
  function flank(d,z,t,out=0){
    let w=profile(z,1),a=top(1,z).y,b=arch(z);
    return V(d*(w+.014*sin(t*PI)-.049*t*t+.068*t*bulge(z)+out),lerp(a,b,t),z);
  }
  function side(d,z,y,out=0){return flank(d,z,(top(1,z).y-y)/(top(1,z).y-arch(z)),out)}
  for(let [a,b] of [[-2.15,-.88],[1.812,2.15]])patch(paint,40,31,(i,j)=>top(2*i-1,lerp(a,b,j)));
  patch(black,20,13,(i,j)=>V((i-.5)*1.8,1.036,-.9+2.761*j));
  for(const d of S){
    patch(paint,9,52,(i,j)=>top(d*(.838+.162*i),-.90+j*2.74));
    patch(black,28,6,(i,j)=>V(d*(.814+.019*j),1.04+.17*j,-.86+i*2.671));
    // Stamped doors, front and rear wheel covers, riveted extensions.
    patch(paint,118,8,(i,j)=>flank(d,i*4.3-2.15,j));
    patch(carbon,60,1,(i,j)=>flank(d,i*4.3-2.15,1-j*.13,.003));
    patch(carbon,14,8,(i,j)=>side(d,lerp(-.75,.67,i)+.13*j,.50+j*.18,.012));
    patch(amber,10,1,(i,j)=>side(d,lerp(-.76,.63,i),.48+j*.031,.015));
    patch(race,20,12,(i,j)=>side(d,lerp(-.562,.07,i),.528+j*.552,.017),d>0);
    patch(sponsor,12,4,(i,j)=>side(d,lerp(.118,.678,i),.548+j*.127,.025),d>0);
    for(let k=0;k<3;k++){
      patch(k===2?white:black,3,7,(i,j)=>side(d,.115+k*.122+.086*i+.325*j,.692+j*.467,.005));
    }
    for(let x of [-.71,.645]){
      tube(seal,Array.from({length:8},(_,i)=>flank(d,x+.034*sin(i*.46),i/7,.003)),.0065);
    }
    box(black,d,1.057,.444,.032,.035,.189,.014);
    box(steel,d*1.019,1.06,.429,.012,.018,.121,.004);
    box(carbon,d*.972,.419,0,.12,.101,1.56,.03);
    pipe(darkSteel,V(d*1.036,.393,-.708),V(d*1.036,.393,.708),.034);
    for(let z0 of [-1.39,1.39]){
      function flare(t,r,o){
        let a=t*PI, z=z0+r*cos(a), b=.445+r*sin(a);
        return V(d*(profile(z,1)+o),b,z);
      }
      patch(black,38,3,(t,j)=>flare(t,.611-j*.005,.084-j*.49));
      patch(black,38,2,(t,j)=>flare(t,.613*j,-.451));
      patch(carbon,38,5,(t,j)=>flare(t,.597+.076*j,.089-.066*j*j));
      patch(paint,38,3,(t,j)=>flare(t,.673+.025*j,.023-.027*j));
      for(let i=0;i<=10;i++){
        let p=flare(i/10,.644,.064);
        pipe(steel,p,add(p,V(d*.011,0,0)),.009,6);
      }
      // Flexible rubber guards hang behind the contact patch, well clear of the road.
      let bz=z0+.525;
      patch(black,7,7,(i,j)=>V(d*(.79+i*.34),.266+.361*j+.015*cos(i*5),bz+.066*(1-j)**2+.021*sin(3*i)));
      box(carbon,d*.939,.572,bz+.029,.374,.065,.027,.009);
      for(let i=0;i<4;i++)box(steel,d*(.81+i*.09),.571,bz+.045,.014,.014,.009);
      if(z0>0)patch(sponsor,6,2,(i,j)=>V(d*(.811+.298*i),.297+.072*j,bz+.073),d<0);
    }
    patch(carbon,8,27,(i,j)=>top(d*(.285+.162*i+.108*j),-2.15+j*1.236,.004));
    patch(white,2,27,(i,j)=>top(d*(.483+.029*i+.108*j),-2.15+j*1.236,.005));
    tube(seal,Array.from({length:14},(_,i)=>top(d*.708,-2.144+.087*i,.003)),.005);
    for(let i=0;i<5;i++){
      let z=-1.66+.065*i;
      box(black,d*.574,top(.548,z).y+.015,z,.221,.029,.052,.009,.24,-d*.1,d*.093);
    }
    const lock=top(d*.81,-1.789,.008);
    box(black,lock.x,lock.y,lock.z,.056,.021,.096,.008);
    pipe(steel,lock,add(lock,V(0,.017,0)),.014);
    ring(darkSteel,add(lock,V(0,.017,.003)),.018,.003,up,14);
  }
  box(black,0,.702,.02,1.516,.583,3.49,.103);
  box(darkSteel,0,.397,0,1.381,.126,3.8,.051);
  box(seal,0,.899,.171,1.796,.32,2.27,.09);
  // Tapered glazed canopy and interior safety cell.
  const roof=(x,z,h=0)=>V(.718*x,1.747-.06*x**4-.031*((z-.282)/.78)**2+h,z);
  const windshield=(x,k,front,h=0)=>{
    let z=front?-.983:1.888,b=front?-.337:1.067;
    let a=top(.866*x,z+(front?.078:-.058)*x*x),e=roof(x,b);
    let p=mix(a,e,k); p.y+=sin(PI*k)*.034+h;
    return p;
  };
  patch(paint,28,20,(i,j)=>roof(2*i-1,lerp(-.337,1.067,j)));
  for(let front of [false,true]){
    let w=(u,v,h)=>windshield(u,v,front,h);
    for(let a of [0,.951])patch(seal,28,3,(i,j)=>w(2*i-1,a+j*(a ? .049 : .08),.006));
    for(let d of S)patch(seal,4,8,(i,j)=>w(d*(.925+i*.075),j,.006));
    patch(glass,32,14,(i,j)=>w(1.874*i-.937,.072+j*.885,.011));
    // Holes beneath the glass give a readable dark silhouette of the safety cage.
    patch(front?sponsor:wind,18,9,(i,j)=>front?w(.52-1.04*i,.746+.185*j,.015):w(-.841+.564*i,.411+.442*j,.017));
    for(let d of S){
      patch(paint,5,10,(i,j)=>w(d*(.948+.06*i),j,.013));
      tube(black,Array.from({length:8},(_,i)=>w(d*.924,i/7,.019)),.014);
      if(front)patch(carbon,4,19,(i,j)=>roof(d*(.275+.148*i),lerp(-.337,1.067,j),.003));
    }
  }
  patch(race,12,12,(i,j)=>roof(-.434+.868*i,.739-j*.596,.008));
  for(const d of S){
    function windowPoint(s,t,h=0){
      const z=lerp(-.905,1.83,s),q=mix(top(.866*d,z),roof(d,lerp(-.337,1.067,s)),t);
      q.x+=d*(.017*sin(PI*t)+h);return q;
    }
    for(let a of [0,.916])patch(seal,23,2,(i,j)=>windowPoint(i,a+.084*j,.007));
    for(let [a,b] of [[0,.036],[.526,.583],[.939,1]])patch(seal,3,8,(i,j)=>windowPoint(lerp(a,b,i),j,.006));
    for(let [l,r] of [[.027,.533],[.579,.943]]){
      patch(glass,12,7,(i,j)=>windowPoint(lerp(l,r,i),lerp(.077,.922,j),.018));
    }
    patch(paint,3,9,(i,j)=>windowPoint(.934+.071*i,j,.023));
    tube(paint,Array.from({length:17},(_,i)=>windowPoint(i/16,.977,.019)),.021);
    tube(black,Array.from({length:17},(_,i)=>windowPoint(i/16,.034,.022)),.022);
    pipe(black,V(d*.88,1.18,-.634),V(d*1.103,1.255,-.604),.031);
    box(carbon,d*1.124,1.289,-.637,.232,.129,.148,.046,.14,d*.26);
    box(paint,d*1.124,1.322,-.642,.226,.071,.151,.033,.1,d*.26);
    box(steel,d*1.118,1.281,-.568,.182,.085,.016,.008,.12,d*.26);
    tube(white,[V(d*.75,.7,-.64),V(d*.79,1.059,-.7),V(d*.585,1.522,-.221),V(d*.585,1.514,.978),V(d*.631,.86,1.45)],.032);
    pipe(white,V(d*.613,1.558,.84),V(-d*.628,1.102,1.539),.032);
    box(black,d*.413,1.20,.387,.49,.723,.165,.068,-.17);
    box(seal,d*.413,1.476,.446,.253,.266,.199,.057);
    pipe(red,V(d*.345,.838,.053),V(d*.343,1.404,.356),.05);
    // Crew helmets, tinted visors, shoulder harnesses and radio leads.
    const hx=.413*d;
    patch(white,22,13,(i,j)=>V(hx+.145*sin(i*PI*2)*sin(j*PI),1.415-.17*cos(j*PI),.174+.164*cos(i*PI*2)*sin(j*PI)));
    patch(seal,18,6,(i,j)=>V(hx+.15*sin((i-.5)*3.14)*sin((.41+j*.18)*PI),1.426-.17*cos((.41+j*.18)*PI),.174-.171*cos((i-.5)*3.14)*sin((.41+j*.18)*PI)));
    box(carbon,hx,1.186,.168,.426,.303,.267,.119);
    for(let dx of [-.113,.113])pipe(red,V(hx+dx,1.265,.297),V(hx+dx*.7,1.098,-.013),.031);
    tube(seal,[V(hx+d*.138,1.375,.164),V(hx+d*.157,1.324,.343),V(hx+d*.147,1.143,.441)],.01);
  }
  box(black,0,1.099,-.681,1.49,.158,.388,.047);
  ring(black,V(-.413,1.246,-.336),.151,.021,V(0,.3,.92));
  for(let d of S)pipe(black,V(-.413,1.246,-.336),V(-.413+d*.151,1.246,-.336),.019);
  box(carbon,0,1.78,-.243,1.285,.146,.173,.041);
  for(let i=-6;i<=6;i++){
    let x=i*.094;
    box(steel,x,1.784,-.332,.082,.087,.023,.011);
    box(lamp,x,1.786,-.344,.061,.061,.012,.005);
  }
  for(let d of S)box(black,d*.545,1.733,-.239,.054,.162,.182,.023);
  pipe(black,V(.23,1.71,.893),V(.23,1.993,1.153),.009,6,.004);
  // Front and rear impact modules taper toward the rocker. A layered lamp
  // stack keeps the reflectors and individual light guides visible up close.
  function endcap(d,x,y,o=0){
    return V(x*(1-.05*(1-y)),y,d*(2.15+.041*(1-x*x)+o-.102*Math.max(.64-y,0)));
  }
  for(let d of S){
    patch(paint,25,8,(i,j)=>{
      let a=top(2*i-1,d*2.15);
      let p=endcap(d,a.x,lerp(.487,a.y,j));
      return mix(p,a,j**8);
    });
    const shift=d<0?0:.062;
    box(black,0,.523+shift,d*2.069,d>0?1.36:1.862,.201,.215,.062);
    box(carbon,0,.485+shift,d*2.185,d>0?1.397:1.772,.15,.136,.041);
    box(darkSteel,0,.39+shift,d*2.07,d>0?.728:1.192,.097,.375,.037,-d*.20);
    for(let i=-3;i<=3;i++){
      box(black,i*(d>0?.084:.14),.424+shift,d*2.247,.057,.052,.021,.006);
    }
    for(let u of S){
      // Molded endcap turns close the body seam at a glancing angle.
      patch(paint,5,11,(i,j)=>{
        const a=top(u,d*2.15),b=endcap(d,a.x,lerp(.487,a.y,j));
        return mix(flank(u,d*2.15,1-j),mix(b,a,j**8),i);
      });
      box(black,u*.906,.726,d*2.061,.213,.513,.195,.044);
      box(carbon,u*.924,.702,d*2.154,.179,.339,.059,.023);
      for(let j=0;j<4;j++)box(seal,u*.926,.607+j*.061,d*2.186,.131,.037,.019,.008);
      ring(red,V(u*.509,.483+shift,d*2.271),.049,.015,V(0,0,1),16);
      box(red,u*.509,.518+shift,d*2.232,.092,.062,.081,.019);
    }
  }
  box(seal,0,.798,-2.181,.997,.379,.067,.033);
  box(black,0,.714,-2.206,1.474,.213,.044,.021);
  for(let j=0;j<6;j++)box(carbon,0,.635+j*.037,-2.232,1.391,.014,.012);
  for(let i=-13;i<=13;i++)box(black,i*.052,.722,-2.239,.009,.196,.008);
  box(carbon,0,.934,-2.217,1.117,.149,.033,.016);
  plate(rear,V(.364,.854,-2.237),V(-.364,.854,-2.237),V(.364,1.006,-2.237),V(-.364,1.006,-2.237));
  for(let d of S){
    box(black,d*.721,.917,-2.17,.484,.193,.097,.04,-.075,-d*.143,d*.063);
    for(let i=0;i<3;i++){
      let x=d*(.589+i*.123),y=.918+.008*i,z=-2.213+.017*i;
      pipe(steel,V(x,y,z+.014),V(x,y,z-.032),.054,14,.052);
      pipe(lamp,V(x,y,z-.031),V(x,y,z-.036),.038,14);
    }
    box(lamp,d*.718,.989,-2.22,.393,.017,.019,.007,0,-d*.143,d*.063);
    box(orange,d*.914,.949,-2.193,.022,.095,.017,.006,0,0,d*.136);
  }
  // Rear clamshell, recessed tail strip, diffuser, exhaust and high wing.
  function tail(x,l,b,h,o=0){
    return endcap(1,x,b+l*h+.025*x*x,.022+o-.026*x**8);
  }
  patch(black,40,6,(i,j)=>tail(1.954*i-.977,j,.929,.211,0));
  for(const u of [0,1])patch(carbon,40,3,(i,j)=>tail(1.954*i-.977,u,.929,.211,-j*.043));
  for(const d of S){
    // Wing pylons, hatch joint, recessed panel clips and scalloped returns.
    patch(black,5,5,(i,j)=>tail(d*.977,j,.929,.211,-i*.046));
    tube(seal,Array.from({length:13},(_,i)=>top(d*(.759+.1*i/12),1.747+.033*i,.004)),.006);
    for(let z of [1.931,2.071]){
      box(carbon,d*.59,1.248,z,.121,.035,.124,.013);
      pipe(steel,V(d*.625,1.252,z),V(d*.625,1.277,z),.011,6);
    }
    const clip=top(d*.913,2.05);
    pipe(black,clip,add(clip,V(0,.015,0)),.038,12);
    box(steel,clip.x,clip.y+.018,clip.z,.042,.009,.011,.003);
    patch(black,12,4,(i,j)=>side(d,1.319+.556*i+.072*j,1.117+j*.06,.007));
    for(let a=0;a<5;a++)patch(carbon,3,2,(i,j)=>side(d,1.416+.074*a+.022*i+.062*j,1.114+j*.065,.023));
  }
  patch(carbon,26,4,(i,j)=>tail(1.658*i-.829,j,.635,.252,.008));
  for(let u of [0,1])patch(black,28,2,(i,j)=>tail(1.658*i-.829,u,.635,.252,.008-j*.044));
  patch(rear,14,3,(i,j)=>tail(.779*i-.3895,j,.963,.164,.011));
  patch(license,10,3,(i,j)=>tail(.506*i-.253,j,.694,.149,.016));
  for(let d of S){
    patch(smoked,14,4,(i,j)=>tail(d*(.423+i*.54+.031*j),j,.95,.169,.009));
    // Luminous boomerang and vented triple slash.
    patch(led,21,2,(i,j)=>tail(d*(.444+i*.51+.015*j),j,1.074,.029,.019));
    patch(brakeLED,18,2,(i,j)=>tail(d*(.503+i*.393+.017*j),j,.987,.019,.02));
    for(let n=0;n<3;n++)patch(brakeLED,3,3,(i,j)=>tail(d*(.629+n*.102+i*.048+.05*j),j,1.011,.056,.024));
    patch(led,3,3,(i,j)=>tail(d*(.876+i*.034+.047*j),j,.979,.111,.019));
    patch(orange,6,1,(i,j)=>tail(d*(.546+i*.224),j,.642,.019,.023));
    for(let j=0;j<4;j++)box(seal,d*(.354+j*.048),.767,2.231,.025,.131,.009,0,0,0,d*.196);
    // Titanium tips, rolled lip and recessed bore.
    let x=d*.66,y=.787;
    pipe(darkSteel,V(x,y,2.149),V(x,y,2.265),.099,26,.087);
    pipe(seal,V(x,y,2.265),V(x,y,2.268),.081,26);
    ring(steel,V(x,y,2.268),.085,.008,V(0,0,1),28);
    for(let j=0;j<3;j++)box(black,d*(.257+.118*j),.503,2.178,.03,.114,.131,.012,-.245);
    box(carbon,d*.589,1.35,1.956,.044,.297,.191,.017,.231);
    box(black,d*.589,1.484,2.021,.112,.068,.153,.014,-.228);
    for(let k of S){
      const x=d*.239,y=.768+k*.055;
      pipe(steel,V(x,y,2.197),V(x,y,2.24),.008,8);
    }
    pipe(darkSteel,V(d*.588,1.27,1.667),V(d*.588,1.514,2.069),.022);
    box(black,d*1.064,1.559,2.016,.037,.24,.403,.018,-.22);
    box(paint,d*1.084,1.582,2.017,.007,.048,.378,0,-.22);
    box(amber,d*1.084,1.53,2.009,.007,.016,.378,0,-.22);
  }
  const airfoil=(i,j,h=0)=>V((i-.5)*2.122,1.511+.086*j+.049*(2*i-1)**4-.024*sin(PI*j)+h,1.852+.33*j-.055*(2*i-1)**2);
  for(let k of [0,-.043])patch(carbon,24,5,(i,j)=>airfoil(i,j,k));
  patch(black,24,1,(i,j)=>airfoil(i,0,-.043*j));
  patch(paint,24,1,(i,j)=>airfoil(i,1,-.043*j));
  patch(sponsor,12,3,(i,j)=>airfoil(.27+.46*i,.834-.691*j,.005));
  box(black,0,1.492,2.103,.382,.061,.064,.02);
  box(brakeLED,0,1.496,2.136,.341,.024,.016,.007);
  pipe(black,V(.462,1.254,1.829),V(-.068,1.302,1.84),.013);
  pipe(seal,V(-.124,1.315,1.847),V(.613,1.301,1.822),.009);
  // Differentials, central drive shaft and suspension hard points.
  pipe(darkSteel,V(0,.398,-1.39),V(0,.398,1.39),.061);
  for(let z of [-1.39,1.39]){
    box(carbon,0,.407,z,.52,.29,.408,.099);
    ring(darkSteel,V(0,.401,z+.208),.128,.018,V(0,0,1),18);
    for(let d of S){
      tube(black,[V(d*.267,.355,z),V(d*.461,.316,z+.061),V(d*.672,.429,z+.421)],.038);
      box(black,d*.593,.758,z,.133,.291,.374,.039);
    }
  }
  // Geometric radii are shared across lamp bezels and covers as well as the
  // paint so the rear corners read as a single formed and trimmed panel.
  commit();
  for(const mesh of body.children){
    const pos=mesh.geometry.attributes.position;
    const normal=mesh.geometry.attributes.normal;
    for(let i=0;i<pos.count;i++){
      let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      if(y>1.28||abs(x)<.755||abs(z)<1.89)continue;
      let u=Math.min(1.28,(abs(x)-.755)/.298),v=Math.min(1.26,(abs(z)-1.89)/.32);
      const sx=Math.sign(x),sz=Math.sign(z);
      const nx=normal.getX(i),nz=normal.getZ(i);
      pos.setXYZ(i,x-sx*.066*u*v*v,y,z-sz*.098*v*u*u);
      let n=V(nx*(1-.31*u*u)+nz*sx*sz*.658*u*v,normal.getY(i),nz*(1-.22*v*v)+nx*sx*sz*.412*u*v).normalize();
      normal.setXYZ(i,n.x,n.y,n.z);
    }
    mesh.castShadow=[black,paint,carbon,glass,seal].includes(mesh.material);
  }

  // Wheel axes run along local X. Tires have a rounded section, staggered
  // shoulder blocks, sidewall rings, vents, recessed beadlocks and brake discs.
  const wheelText=stamp(512,96,(c,w,h)=>{
    lettering(c,'T E R R A   •   A/T',w/2,55,76,'#cabfa8',483);
  });
  function buildWheel(side){
    const shell=new T.Group(), g=batch(shell);
    const contour=[
      [-.161,.257],[-.178,.279],[-.186,.317],[-.18,.361],[-.157,.399],[-.133,.411],
      [-.106,.413],[.106,.413],[.133,.411],[.157,.399],[.18,.361],[.186,.317],[.178,.279],[.161,.257]
    ];
    g.patch(tyre,50,contour.length-1,(i,j)=>{
      const [x,r]=contour[Math.round(j*(contour.length-1))];
      return V(x,r*cos(i*PI*2),r*sin(i*PI*2));
    });
    for(let i=0;i<41;i++){
      for(let d of S){
        let a=(i+.19*d)*PI*2/41;
        g.part(new T.BoxGeometry(.112,.046,.052).rotateY(d*.26).translate(d*.124,.408,0).rotateX(a),tread);
        // Rotate blocks around the axle after the local chevron skew.
        let b=(i+.42+.12*d)*PI*2/41;
        g.part(new T.BoxGeometry(.108,.027,.045).rotateY(-d*.51).translate(d*.047,.421,0).rotateX(b),tread);
        g.part(new T.BoxGeometry(.044,.063,.039).rotateZ(-d*.47).translate(d*.163,.384,0).rotateX(a),tyre);
      }
    }
    g.pipe(black,V(-.162,0,0),V(.138,0,0),.263,42);
    g.pipe(darkSteel,V(.138,0,0),V(.15,0,0),.199,42);
    g.ring(steel,V(.15,0,0),.162,.012);
    g.ring(rim,V(.178,0,0),.247,.022);
    g.ring(steel,V(.182,0,0),.266,.006);
    g.ring(tyre,V(.18,0,0),.346,.006);
    g.ring(tyre,V(.185,0,0),.29,.005);
    for(let j=0;j<12;j++){
      const a=j*PI*2/12;
      g.part(new T.BoxGeometry(.042,.173,.04).rotateX(.11).translate(.169,.145,0).rotateX(a),rim);
      for(let k=0;k<2;k++){
        const q=a+k*PI/12,v=V(.193,.246*cos(q),.246*sin(q));
        g.pipe(steel,v,add(v,V(.012,0,0)),.009,6);
      }
      if(j%2===0){
        const v=V(.197,.053*cos(a),.053*sin(a));
        g.pipe(steel,v,add(v,V(.019,0,0)),.012,6);
      }
    }
    for(let d of [0,PI])g.patch(wheelText,30,2,(i,j)=>{
      let a=d+side*(i-.5)*.99,r=.294+.046*j; return V(.187,r*cos(a),-r*sin(a));
    });
    g.pipe(rim,V(.116,0,0),V(.199,0,0),.081,22);
    g.pipe(black,V(.199,0,0),V(.211,0,0),.037,18);
    g.tint(rubber,[tyre,tread]);
    g.tint(alloy,[black,steel,darkSteel,rim]);
    g.commit(); return shell;
  }
  const wheelPrototypes=[buildWheel(-1),buildWheel(1)];
  for(let z of [-1.39,1.39])for(let d of S){
    const wheel=new T.Group(),spinner=new T.Group(),detail=wheelPrototypes[(d+1)/2].clone();
    detail.scale.x=d;
    for(const m of detail.children)m.castShadow=m.material===rubber||m.material===alloy;
    wheel.position.set(d*.94,.435,z);
    spinner.add(detail);wheel.add(spinner);root.add(wheel);
    wheels.push(wheel);spinners.push(spinner);
    const arm=new T.Group(),g=batch(arm);
    arm.position.set(d*.316,.372,z);
    for(let u of S)for(let v of S){
      g.pipe(v<0?darkSteel:carbon,V(0,v*.099,.17*u),V(d*.486,v*.061+.042,0),v<0?.035:.024);
    }
    g.pipe(steel,V(-d*.25,.043,0),V(d*.529,.043,0),.032);
    for(let i=0;i<=4;i++){
      g.pipe(black,V(d*(.315+.025*i),.043,0),V(d*(.332+.025*i),.043,0),.056+.005*i);
    }
    g.tint(damper,[darkSteel,carbon,steel,black]);
    g.commit(); root.add(arm);
    const spring=new T.Group(),p=batch(spring);
    spring.position.set(d*.556,.929,z+.094);spring.rotation.z=d*.307;
    p.pipe(steel,V(0,0,0),V(0,-.529,0),.032);
    p.pipe(amber,V(0,-.119,0),V(0,-.488,0),.044);
    p.tube(red,Array.from({length:61},(_,i)=>V(.071*sin(i*.704),-.04-.0064*i,.071*cos(i*.704))),.011,5,70);
    p.tint(damper,[steel,amber,red]);
    p.commit();root.add(spring);
    // Exposed secondary damper from the rear axle to the inner bulkhead.
    let secondary;
    if(z>0){
      secondary=new T.Group();const q=batch(secondary);
      secondary.position.set(.358*d,.561,1.821);
      q.pipe(steel,V(0,0,0),V(0,-.496,0),.028);
      q.pipe(amber,V(0,-.01,0),V(0,-.251,0),.051);
      q.pipe(darkSteel,V(0,-.232,0),V(0,-.269,0),.059);
      q.tube(red,Array.from({length:47},(_,i)=>V(.066*sin(i*.709),-.094-.0061*i,.066*cos(i*.709))),.012,5,55);
      q.tint(damper,[steel,amber,red,darkSteel]);
      q.commit();root.add(secondary);
    }
    arms.push({arm,spring,d,secondary});
    for(let node of [spring,arm,secondary])if(node)for(let mesh of node.children)mesh.castShadow=false;
  }
  function update({time=0,speed=0,spin=0,steer=0,brake=0,mud=0,travel=[]}={}){
    weather.value.set(time,Math.abs(speed));
    dirt.value=mud;
    brakeLED.emissiveIntensity=2.45+8.2*brake;
    led.emissiveIntensity=3.72+2.9*brake;
    for(let i=0;i<4;i++){
      const t=travel[i]||0,w=wheels[i],{arm,spring,d,secondary}=arms[i];
      w.position.y=.435+t;
      w.rotation.y=i<2?-steer:0;
      spinners[i].rotation.x=-spin;
      arm.rotation.z=d*Math.atan2(t,.56);
      spring.scale.y=1-t*1.85;
      if(secondary){
        secondary.rotation.z=d*Math.atan2(.414,.246-t);
        secondary.scale.y=Math.hypot(.414,.246-t)/.496;
      }
    }
  }
  update();
  return {root,body,wheels,update};
}
