// TITAN 02 — TAIPEI DOME. Local +Z faces the opponent. Dimensions in 20 m units.
// All moving shells use actual wedges cut out of the arena's double-curved surface.
import * as T from 'three';

const PI=Math.PI, TAU=2*PI, H=PI/2, {sin,cos,abs,min,max,sqrt}=Math;
const vec=(x,y,z)=>new T.Vector3(x,y,z), rot=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
const sat=t=>min(1,max(0,t)), mix=(a,b,t)=>a+(b-a)*t;
function smooth(a,b,t) { t=sat((t-a)/(b-a));return t*t*(3-2*t) }
function bind(parent,name,x=0,y=0,z=0) {
  const n=new T.Group(); n.position.set(x,y,z);n.name=name;parent.add(n);return n;
}
// Entries encode sRGB base, metal fraction, microfacet roughness, emission, coating.
const gun=[0x25313c,.81,.36], carbon=[0x101b26,.65,.43], rubber=[0x0b1016,.34,.62],
      steel=[0x73838c,.87,.3], alloy=[0xb9c5c8,.89,.25], oxide=[0x485965,.74,.46],
      chrome=[0xd4e0ec,.96,.165], brass=[0xcc8945,.8,.29], safety=[0xee5512,.55,.36],
      pearl=[0xe1e5df,.54,.295], ceramic=[0xabbaba,.65,.35], glass=[0x1c3846,.58,.14],
      vent=[0xff4a08,.2,.27,2.95], ember=[0xff9614,.35,.25,6.3], hot=[0xffce64,.21,.24,10.4],
      cabin=[0xffcb82,.2,.2,1.1], ice=[0xc4eeff,.2,.23,1.35];
const coat=(color,v=1)=>[color[0],color[1],color[2],color[3]||0,v];
const tintCache=new Map();
// Three stencils in a single texture atlas. Channels store recess AO, copper
// striping, white unit markings and the backlit slots between sliding panels.
function livery(){
  const n=512,bytes=new Uint8Array(n*n*4*4);
  function put(i,c,v){bytes[i+c]=v}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(x+.5)/n,v=(y+.5)/n,z=abs(u-.5);
    const line=v+max(0,z-.218)*.434;
    const lower=v+z*.295;
    const seam=min(abs(v-.111),abs(u-.089),abs(u-.911),abs(line-.946));
    const notch=(z>.32&&z<.417&&v>.32&&v<.379)||(z<.094&&v>.053&&v<.183);
    for(let mode=0;mode<4;mode++){
      let i=(x+(y+mode*n)*n)*4;
      put(i,0,Math.floor(mix(205,0,smooth(.002,.016,seam))));
      if(notch||v<.025||v>.984||z>.48||line>.962)put(i,0,218);
      if(z>.041&&z<.289&&v>.136&&v<.164){
        put(i,0,190);if((x%11)>3)put(i,1,197);
      }
      if(z<.047&&v>.063&&v<.156){
        put(i,0,232);if((y%9)>3)put(i,3,151);
      }
      if(z>.28&&z<.411&&line>.853&&line<.936){
        put(i,0,209);if(((x+y)%23)>10)put(i,1,251);
      }
      if(z>.424&&z<.439&&v>.314&&v<.719) put(i,0,204);
      if(mode===0)continue;
      if(mode===1){
        if(lower>.684&&lower<.821)put(i,0,236);
        if(lower>.702&&lower<.753)put(i,1,236);
        if(lower>.778&&lower<.795&&z<.295)put(i,3,168);
        if(z<.135&&v>.47&&v<.544){
          put(i,0,234);
          if(z<.118&&y%8>4)put(i,3,207);
        }
      }else if(mode===2){
        const t=abs(v-.491),edge=max(z-.215,t-.227,(t+z-.366)*.707);
        if(edge<.029)put(i,0,236);
        if(edge<.02&&edge>.01)put(i,1,240);
        if(t<.129&&z<.16&&z>.009){
          const a=z-.009;
          if(u<.5 ? a<.034||a>.114||t>.094 :
             t>.094||t<.017||(v<.491?a>.114:a<.034)) put(i,2,239);
        }
        if(z<.148&&v>.654&&v<.677)put(i,1,x%23>4?238:0);
        if(line>.757&&line<.852)put(i,0,226);
        if(line>.782&&line<.826)put(i,1,241);
        if(line>.871&&line<.885)put(i,0,183);
      }else{
        if(z<.126&&v>.211&&v<.647){
          put(i,0,241);
          if(z<.087&&v>.24&&v<.601&&y%29<10)put(i,3,169);
          if(z>.109&&v>.241&&v<.619)put(i,1,169);
        }
        if(line>.771&&line<.862)put(i,0,231);
        if(line>.787&&line<.848)put(i,1,244);
      }
    }
  }
  const atlas=new T.DataTexture(bytes,n,n*4,T.RGBAFormat);
  atlas.generateMipmaps=true;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter;
  atlas.needsUpdate=true;return atlas;
}
function material(state,rand){
  const w=512,data=new Uint8Array(w*w*4);
  const noise=Array.from({length:256*256},rand);
  const n=(x,y)=>noise[(x&255)+256*(y&255)];
  const sample=(x,y)=>{
    let i=Math.floor(x),j=Math.floor(y);
    return mix(mix(n(i,j),n(i+1,j),x-i),mix(n(i,j+1),n(i+1,j+1),x-i),y-j);
  };
  for(let y=0,i=0;y<w;y++)for(let x=0;x<w;x++,i+=4) {
    let fine=rand(),mottle=.52*sample(x/64,y/64)+.27*sample(x/16,y/16)+.21*sample(x/4,y/4);
    data[i]=255*(.44*fine+.56*mottle);
    data[i+1]=255*(.73*mottle+.27*sample(x/3,y/64));
    data[i+2]=255*(.33*fine+.67*sample(x/24,y/2));
    data[i+3]=255;
  }
  for(let j=0;j<600;j++) {
    let x=rand()*w,y=rand()*w,a=rand()*TAU,l=2+42*rand()**4;
    for(let k=0;k<l;k++) {
      const i=4*((Math.floor(x)&511)+512*(Math.floor(y)&511));
      data[i]=rand()>.42?243:19;data[i+2]=214;
      x+=cos(a);y+=sin(a);
    }
  }
  const scuff=new T.DataTexture(data,w,w,T.RGBAFormat);
  scuff.wrapS=scuff.wrapT=T.RepeatWrapping;scuff.magFilter=T.LinearFilter;
  scuff.minFilter=T.LinearMipmapLinearFilter;scuff.generateMipmaps=true;scuff.needsUpdate=true;
  const atlas=livery();
  const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:1,roughness:1});
  mat.name='TD-02 titanium / steel / anodized copper';
  mat.onBeforeCompile=s=>{
    s.uniforms.domeMarks={value:atlas};s.uniforms.domeWear={value:scuff}; s.uniforms.domeState={value:state};
    s.vertexShader='attribute vec4 finish; varying vec4 td; varying vec2 shellUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\ntd=finish; shellUV=uv;');
    s.fragmentShader='uniform sampler2D domeMarks; uniform sampler2D domeWear; uniform vec4 domeState; varying vec4 td; varying vec2 shellUV;\n'+s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 patina=texture2D(domeWear,shellUV).rgb;
        float damage=smoothstep(.52,.83,patina.g+.33*(1.-domeState.y))*(1.-domeState.y);
        float seam=0.;
        float abrasion=smoothstep(.619,.75,patina.g)*.49+smoothstep(.734,.882,patina.r)*.32;
        vec4 marking=vec4(0.);
        if(td.w>.5){
          vec2 sheet=shellUV.xy*vec2(13.,16.);
          vec2 uv2=vec2(shellUV.x,.25*(shellUV.y+td.w-1.));
          marking=texture2D(domeMarks,uv2)*smoothstep(.24,.74,domeState.z);
          marking*=1.-.74*abrasion;
          sheet.x+=.5*floor(sheet.y);
          vec2 wall=abs(fract(sheet)-.5);
          vec2 edges=smoothstep(vec2(.465)-.5*fwidth(sheet),vec2(.495)+.5*fwidth(sheet),wall);
          seam=max(edges.x,edges.y)*clamp(1.2-max(fwidth(sheet).x,fwidth(sheet).y),0.,1.);
        }
        float dirt=.71*abrasion+.197*smoothstep(.5,.776,patina.g);
        diffuseColor.rgb *= max(.073,1. + .59*(patina.r-.5)+.33*(patina.g-.5)-.72*damage-.51*seam-dirt);
        diffuseColor.rgb *= 1.-marking.r;
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.789,.129,.023),marking.g);
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.851,.872,.843),marking.b);
        diffuseColor.rgb += vec3(.065,.021,.007)*damage;
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
         roughnessFactor=clamp(td.y+.23*(patina.b-.5)+.27*damage+.16*seam+.22*abrasion+.13*marking.r,.12,.95);`)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
         metalnessFactor=td.x*(1.-.46*damage-.22*marking.r);`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
         float power=td.z>2. ? domeState.x : mix(1.,.38,domeState.z);
         totalEmissiveRadiance+=diffuseColor.rgb*td.z*power;
         totalEmissiveRadiance+=vec3(2.66,.511,.042)*marking.a*domeState.x;`);
  };
  return mat;
}

// A rigid link is baked to one mesh, including all bolts, hydraulic cuffs and lights.
// Chamfered plates retain hard machined edges and geometric specular bevels.
function batch(parent,mat){
  let a=[],normal=[],color=[],finish=[],uv=[],idx=[];
  let shift=vec(),q=rot();
  const v=(x,y,z)=>vec(x,y,z).applyQuaternion(q).add(shift);
  function face(points,m,tex=null){
    const p=points[0],nn=vec().subVectors(points[1],p).cross(vec().subVectors(points[2],p)).normalize();
    const origin=a.length/3;
    if(!tintCache.has(m[0]))tintCache.set(m[0],new T.Color(m[0]));
    const c=tintCache.get(m[0]);
    for(let k=0;k<points.length;k++) {
      const pt=points[k];
      a.push(pt.x,pt.y,pt.z);normal.push(nn.x,nn.y,nn.z);color.push(c.r,c.g,c.b);
      finish.push(m[1],m[2],m[3]||0,m[4]||0);
      if(tex)uv.push(...tex[k]);else uv.push(.32*(pt.x+.59*pt.z)+1,.37*(pt.y-.57*pt.z)+1);
      if(k>1)idx.push(origin,origin+k-1,origin+k);
    }
  }
  function mount(x,y,z,r) {
    shift.set(x,y,z);if(!r)q.identity();else if(r.isQuaternion)q.copy(r);else q.copy(rot(...r));
  }
  function panel(m,x,y,z,w,h,d,cut=0,bevel=0,r=null) {
    mount(x,y,z,r);
    const loop=(i,z)=>{
      let b=w/2-i,c=h/2-i,g=min(cut,b*.85,c*.85);
      return g>0?[v(-b+g,-c,z),v(b-g,-c,z),v(b,-c+g,z),v(b,c-g,z),v(b-g,c,z),v(-b+g,c,z),v(-b,c-g,z),v(-b,-c+g,z)]:
                 [v(-b,-c,z),v(b,-c,z),v(b,c,z),v(-b,c,z)];
    };
    const top=loop(bevel,d/2),edge=bevel?loop(0,d/2-bevel):top,bot=loop(0,-d/2);
    face(top,m);face(bot.slice().reverse(),m);
    for(let i=0;i<bot.length;i++){
      let j=(i+1)%bot.length;
      face([bot[i],bot[j],edge[j],edge[i]],m);
      if(bevel)face([edge[i],edge[j],top[j],top[i]],m===gun||m===oxide?steel:m);
    }
  }
  // Axle axis = local +Z. Optional through-bore for bearing and flywheel rings.
  function axle(m,x,y,z,ro,d,r=null,n=12,ri=0,rt=ro) {
    mount(x,y,z,r);
    let u=[],b=[],g=[],k=[];
    for(let j=0;j<n;j++){
      let x=cos(TAU*(j+.5)/n),y=sin(TAU*(j+.5)/n);
      u.push(v(x*rt,y*rt,d/2)); b.push(v(x*ro,y*ro,-d/2));
      if(ri){g.push(v(x*ri,y*ri,d/2));k.push(v(x*ri,y*ri,-d/2))}
    }
    if(!ri){face(u,m);face(b.slice().reverse(),m)}
    for(let i=0;i<n;i++) {
      let j=(i+1)%n;
      face([b[i],b[j],u[j],u[i]],m);
      if(ri){
        face([g[i],u[i],u[j],g[j]],m);
        face([b[i],k[i],k[j],b[j]],m);
        face([k[j],k[i],g[i],g[j]],m);
      }
    }
  }
  function rod(m,p,l,r,n=6) {
    const d=vec().subVectors(l,p),c=vec().lerpVectors(p,l,.5);
    axle(m,c.x,c.y,c.z,r,d.length(),rot().setFromUnitVectors(vec(0,0,1),d.normalize()),n);
  }
  function bake(){
    const g=new T.BufferGeometry();
    for(let [key,src,size] of [['position',a,3],['normal',normal,3],['color',color,3],['finish',finish,4],['uv',uv,2]]){
      g.setAttribute(key,new T.Float32BufferAttribute(src,size));
    }
    g.setIndex(idx);g.computeBoundingSphere();
    let mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;
    mesh.name=parent.name+'.skin';parent.add(mesh);return mesh;
  }
  return {face,panel,axle,rod,bake,count:()=>a.length/3};
}

const Y=[H,0,0],X=[0,H,0],B=[0,PI,0];
function bearing(b,x,y,z,r,s=1){
  let a=[0,H*s,0];
  b.axle(rubber,x,y,z,r,.14,a,16);
  b.axle(steel,x+s*.065,y,z,r*.93,.1,a,16,r*.68);
  b.axle(vent,x+s*.121,y,z,r*.73,.03,a,16,r*.62);
  b.axle(gun,x+s*.115,y,z,r*.6,.12,a,10);
  b.axle(chrome,x+s*.177,y,z,r*.29,.09,a,8);
  for(let i=0;i<8;i++) b.axle(i%4?carbon:brass,x+s*.13,y+r*.81*cos(i*PI/4),z+r*.81*sin(i*PI/4),r*.065,.045,a,6);
}
function piston(b,p,d,r) {
  const point=t=>vec().lerpVectors(p,d,t);
  b.rod(chrome,p,d,r*.69,9);
  b.rod(gun,p,point(.61),r*1.32,10);
  b.rod(steel,point(.56),point(.64),r*1.41,10);
  b.rod(brass,point(.44),point(.5),r*1.38,10);
  b.rod(oxide,point(.91),d,r*1.42,8);
}
function grille(b,x,y,z,w,h,n,m=steel,back=false){
  const s=back?-1:1;
  b.panel(rubber,x,y,z,w,h,.11,.045);
  for(let i=0;i<n;i++)b.panel(m,x,y+h*((i+.5)/n-.5),z+s*.063,w*.91,h/n*.44,.075,0,0,[s*.35,0,0]);
}

function bodywork(base,spine,chest,head,rotor,mat) {
  let b=batch(base,mat);
  b.panel(gun,0,0,0,2.37,.94,1.48,.38,.11);
  b.axle(steel,0,.37,0,1.07,.29,Y,12);
  b.panel(oxide,0,-.09,.66,1.28,1.04,.53,.31,.09);
  b.panel(pearl,0,-.12,.917,.79,.74,.22,.2,.055);
  for(let s of [-1,1]){
    b.panel(safety,s*.785,.16,.705,.51,.21,.25,.045,.035);
    b.axle(gun,s*.85,-.06,0,.62,.84,X,12);
    bearing(b,s*1.25,-.06,0,.47,s);
  }
  b.bake();b=batch(spine,mat);
  for(let j=0;j<7;j++) b.axle(j%2?carbon:steel,0,j*.196,0,.86+.055*j,.195,Y,14);
  for(let s of [-1,1]){
    piston(b,vec(s*.78,.14,-.34),vec(s*1.56,1.6,-.45),.19);
    piston(b,vec(s*.88,.12,.21),vec(s*1.37,1.55,.38),.132);
    b.rod(safety,vec(s*.61,.1,.66),vec(s*.98,1.42,.73),.087,8);
    for(let j=0;j<3;j++)b.panel(j===2?ceramic:oxide,s*(.38+.062*j),.29+j*.35,.89+j*.09,.84+j*.115,.43,.33,.087,.052,[-.2,s*.2,s*.19]);
  }
  for(let j=0;j<3;j++){
    const y=.293+.346*j,z=1.076+j*.092;
    for(let s of [-1,1]){
      b.panel(gun,s*(.378+j*.043),y,z,.573,.11,.063,.031,.01,[-.22,s*.202,s*.191]);
      b.panel(j===2?vent:brass,s*(.373+j*.043),y,z+.029,.314,.044,.051,.014,.009,[-.22,s*.202,s*.191]);
      b.axle(carbon,s*(.679+.093*j),y+.055,z-.057,.062,.037,[0,s*.202,s*.191],6);
    }
  }
  b.bake();b=batch(chest,mat);
  b.panel(gun,0,.13,0,3.74,2.14,2.01,.58,.24);
  b.panel(carbon,0,.33,-.71,3.15,1.97,1.46,.37,.18,B);
  b.axle(oxide,0,.79,.06,1.22,.69,Y,16);
  b.axle(rubber,0,1.09,.1,.86,.47,Y,16);
  b.axle(chrome,0,1.23,.18,.64,.27,Y,16);
  for(let s of [-1,1]) {
    b.axle(steel,s*1.97,.45,0,.63,.94,X,12);
    b.axle(vent,s*2.05,.45,0,.67,.089,X,12);
    b.panel(oxide,s*1.33,.65,.72,1.61,1.42,1.03,.29,.13,[.158,s*.24,s*.17]);
    b.panel(safety,s*1.3,.01,1.084,1.39,.162,.19,.039,.032,[0,s*.32,s*.23]);
    b.panel(ember,s*1.1,.36,1.24,.76,.056,.1,0,0,[0,s*.29,s*.2]);
    for(let i=0;i<4;i++){
      b.panel(i===2?safety:steel,s*(1.75-i*.228),-.436-i*.05,.73+i*.08,.165,.52,.27,.053,.029,[.15,s*.41,-s*.42]);
      b.axle(oxide,s*(1.5-i*.14),.57+i*.096,-1.17,.155,1.49,Y,10);
    }
    b.panel(oxide,s*1.62,.52,-.75,.72,1.97,.73,.14,.083,B);
    b.axle(carbon,s*1.62,1.455,-.75,.32,.38,Y,12);
    b.axle(steel,s*1.62,1.65,-.75,.36,.165,Y,12,.26);
    b.axle(vent,s*1.62,1.61,-.75,.238,.061,Y,12);
    grille(b,s*1.66,.51,-1.131,.51,1.43,8,steel,true);
    b.panel(pearl,s*1.17,1.073,.744,.58,.56,.94,.12,.058,[.24,s*.3,s*.21]);
  }
  // Pressure vessel, stacked segmented flywheel and iris.
  b.axle(carbon,0,.035,1.083,.935,.55,null,24);
  b.axle(steel,0,.035,1.323,.854,.28,null,24,.685);
  b.axle(safety,0,.035,1.42,.876,.056,null,24,.824);
  b.axle(vent,0,.035,1.394,.697,.07,null,32,.527);
  b.axle(gun,0,.035,1.414,.48,.17,null,24,.34);
  b.axle(ember,0,.035,1.48,.326,.056,null,28);
  b.axle(hot,0,.035,1.511,.211,.043,null,20);
  for(let i=0;i<16;i++){
    const t=TAU*i/16;
    b.axle(carbon,.779*cos(t),.035+.779*sin(t),1.467,.047,.04,null,6);
  }
  b.bake();b=batch(rotor,mat);
  for(let i=0;i<12;i++) {
    let t=TAU*i/12;
    b.panel(i%3?alloy:brass,.59*sin(t),.59*cos(t),0,.101,.268,.112,.024,.016,[0,0,-t+.29]);
    b.panel(steel,.36*sin(t),.36*cos(t),.004,.055,.173,.069,0,0,[0,0,-t+.36]);
  }
  b.bake();b=batch(head,mat);
  b.panel(gun,0,.07,0,1.29,1.21,1.23,.29,.11);
  b.panel(oxide,0,.029,.41,1.27,1.06,.74,.232,.13);
  b.panel(rubber,0,.117,.76,1.05,.418,.193,.097,.034);
  b.panel(ceramic,0,.44,.074,1.43,.67,1.44,.253,.11);
  b.panel(pearl,0,.47,.46,.88,.693,.92,.19,.073,[.18,0,0]);
  // An air intake, brass pressure lines and asymmetric telemetry crown.
  b.panel(gun,0,.588,.779,.289,.516,.409,.057,.047,[.151,0,0]);
  b.panel(oxide,0,.526,.966,.234,.389,.087,.053,.029,[.151,0,0]);
  for(let j=0;j<3;j++) b.panel(j===0?vent:brass,0,.448+.071*j,1.026-j*.007,.137,.034,.034,.006,.004,[.136,0,0]);
  b.panel(gun,0,.834,.013,.285,.102,.927,.037,.022);
  for(let j=0;j<6;j++) b.panel(steel,0,.893,.362-.132*j,.248,.068,.049,.016,.013);
  b.panel(oxide,0,-.117,.943,.141,.312,.119,.047,.029);
  b.panel(brass,0,-.127,1.012,.092,.127,.045,.019,.013);
  b.panel(alloy,0,-.31,.714,.68,.603,.424,.126,.075,[-.15,0,0]);
  grille(b,0,-.333,.929,.414,.349,5,oxide);
  for(let s of [-1,1]) {
    b.panel(oxide,s*.348,.421,.797,.317,.266,.211,.063,.048,[.177,s*.219,s*.21]);
    b.panel(gun,s*.351,.459,.898,.259,.107,.039,.019,.012,[.181,s*.219,s*.214]);
    b.panel(vent,s*.352,.467,.917,.157,.034,.026,.008,0,[.181,s*.219,s*.214]);
    b.panel(brass,s*.473,.712,.096,.079,.134,.812,.021,.026,[.023,s*.057,-s*.132]);
    b.panel(oxide,s*.482,.643,.503,.106,.262,.154,.031,.029,[.268,s*.072,-s*.038]);
    for(let j=0;j<4;j++){
      b.panel(steel,s*.655,.477,-.267+j*.156,.194,.294,.126,.031,.029,[-.31,s*.069,s*.31]);
      b.panel(gun,s*.414,-.039-j*.087,.845-j*.018,.147,.053,.046,.016,.006,[.212,s*.374,-s*.136]);
    }
    b.rod(brass,vec(s*.559,-.312,.658),vec(s*.465,-.618,.503),.038,7);
    b.rod(steel,vec(s*.47,-.571,.496),vec(s*.266,-.571,.799),.049,8);
    b.axle(oxide,s*.308,-.485,.886,.079,.08,null,8);
    b.axle(brass,s*.308,-.485,.931,.037,.035,null,6);
    b.panel(vent,s*.255,.108,.861,.514,.153,.079,.038,0,[0,s*.106,s*.187]);
    b.panel(hot,s*.263,.104,.91,.401,.073,.035,.022,0,[0,s*.106,s*.187]);
    b.panel(pearl,s*.281,.276,.8,.657,.173,.262,.051,.025,[.19,s*.184,s*.186]);
    b.panel(gun,s*.252,.219,.922,.48,.034,.043,.011,.009,[.21,s*.178,s*.183]);
    b.axle(carbon,s*.461,.316,.921,.044,.047,null,8);
    b.axle(alloy,s*.461,.316,.948,.022,.023,null,6);
    b.panel(steel,s*.427,-.19,.627,.291,.604,.45,.075,.053,[0,s*.412,-s*.275]);
    b.panel(safety,s*.566,-.17,.559,.089,.431,.21,.036,.017,[0,s*.412,-s*.275]);
    bearing(b,s*.647,.016,.043,.401,s);
    b.panel(oxide,s*.723,.44,-.239,.179,.86,.36,.079,.058,[-.382,0,-s*.12]);
    b.panel(ember,s*.716,.74,-.183,.073,.155,.096,0,0,[-.39,0,-s*.12]);
  }
  b.bake();
}

function limbs(s,chest,pelvis,mat) {
  const side=s>0?'L':'R';
  const shoulder=bind(chest,side+' shoulder shield',s*2.27,.475,0);
  const upper=bind(chest,side+' clavicle',s*2.27,.475,0),lower=bind(upper,side+' ram',0,-1.772,0),
        palm=bind(lower,side+' grip',0,-1.611,0),hand=bind(palm,side+' knuckles',0,-.628,.03),
        thigh=bind(pelvis,side+' femur',s*.881,0,0),shin=bind(thigh,side+' tibia',0,-1.773,0),
        guard=bind(shin,side+' sliding greave'),
        boot=bind(shin,side+' heel',0,-1.623,0),foot=bind(boot,side+' sole',0,-.481,.211);
  let b=batch(shoulder,mat);
  b.axle(oxide,0,.01,0,.808,1.239,X,16);
  b.panel(gun,s*.101,.159,0,1.656,1.526,1.757,.415,.184);
  b.panel(ceramic,s*.111,.183,0,1.74,1.456,1.97,.321,.122);
  b.panel(oxide,s*.104,.116,.922,1.39,.876,.324,.193,.049);
  grille(b,s*.13,.15,1.092,.946,.414,4,steel);
  b.panel(safety,s*.102,-.248,1.056,1.172,.112,.151,.023,.024);
  bearing(b,s*.929,.121,.013,.714,s);
  for(let i=0;i<3;i++) {
    const h=.263+i*.224;
    b.panel(carbon,s*.98,h,-.178,.34,.125,1.241,.041,.04);
    b.panel(steel,s*1.141,h,-.17,.135,.093,1.049,.011,.02);
  }
  b.bake();b=batch(upper,mat);
  b.axle(gun,0,-.946,0,.477,1.344,Y,12);
  for(let j=0;j<5;j++) b.axle(j===2?brass:steel,0,-.82-.146*j,0,.514,.072,Y,12);
  for(let u of [-1,1])for(let v of [-1,1]){
    piston(b,vec(u*.424,-.49,v*.451),vec(u*.346,-1.54,v*.339),.14);
  }
  b.panel(oxide,s*.271,-.937,.438,.863,.773,.344,.107,.06,[.16,s*.3,-s*.073]);
  b.axle(steel,0,-1.772,0,.48,1.213,X,16);
  bearing(b,s*.6,-1.772,0,.46,s);
  b.bake();b=batch(lower,mat);
  b.axle(carbon,0,-.959,0,.738,1.445,Y,12);
  b.panel(gun,0,-.916,0,1.514,1.404,1.226,.287,.145);
  b.panel(oxide,s*.112,-.902,.38,1.523,1.281,.71,.247,.086);
  for(let u of [-1,1]){
    b.axle(steel,u*.576,-.909,-.43,.193,1.31,Y,8);
    b.panel(safety,u*.591,-.758,.517,.158,.883,.273,.047,.043);
  }
  for(let j=0;j<3;j++)b.axle(j===1?vent:chrome,0,-1.252-.143*j,0,.829,.083,Y,12);
  for(let j=0;j<6;j++){
    b.panel(j%2?steel:gun,0,-.523-.127*j,.732,.852,.082,.176,.018,.021,[-.305,0,0]);
  }
  b.bake(); b=batch(palm,mat);
  b.axle(oxide,0,.023,0,.63,.562,Y,10);
  b.axle(chrome,0,-.073,0,.709,.097,Y,12);
  b.axle(brass,0,-.201,0,.714,.051,Y,12);
  b.panel(gun,0,-.494,.004,1.423,1.173,1.355,.306,.093);
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.401,y=-.779+.067*abs(i-1.5);
    b.panel(steel,x,y,-.035,.389,.764,1.277,.111,.051,[.127,0,0]);
    b.panel(oxide,x,y-.32,-.141,.377,.383,.659,.067,.058,[-.09,0,0]);
    b.panel(ceramic,x,y-.297,-.32,.39,.536,.76,.079,.039,[.162,0,0]);
    b.panel(gun,x,y-.394,.303,.382,.446,.444,.074,.05,[-.197,0,0]);
    b.axle(steel,x,y-.568,.267,.163,.13,Y,8);
    b.axle(vent,x,y-.637,.267,.134,.024,Y,8,.078);
    b.axle(carbon,x,y-.652,.267,.066,.029,Y,6);
    b.panel(oxide,x,y-.562,-.287,.228,.097,.39,.037,.025,[.162,0,0]);
    b.panel(safety,x,y-.619,-.217,.133,.038,.226,.019,0,[.162,0,0]);
    b.panel(oxide,x,y,-.642,.24,.761,.22,.064,.039,[.061,0,0]);
    b.panel(safety,x,y-.141,.47,.321,.248,.328,.06,.031,[-.21,0,0]);
    b.panel(gun,x,y+.184,.502,.325,.382,.259,.086,.062);
    b.panel(ember,x,y+.192,.641,.196,.055,.022);
  }
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.361;
    b.rod(steel,vec(x,-.361,-.587),vec(x,-.914,-.741),.091,8);
    b.axle(gun,x,-.937,-.746,.117,.183,null,8);
    b.axle(brass,x,-.937,-.846,.063,.033,null,8);
  }
  bearing(b,s*.728,-.627,-.183,.412,s);
  b.panel(oxide,-s*.578,-.489,.416,.521,.562,.99,.163,.067,[.308,.274*s,-s*.1]);
  b.panel(steel,-s*.391,-.588,.727,.589,.47,.414,.145,.037,[.184,s*.173,-s*.334]);
  b.axle(gun,-s*.405,-.597,.932,.162,.063,null,10);
  b.axle(brass,-s*.405,-.597,.973,.11,.024,null,8);
  b.axle(oxide,-s*.405,-.597,.988,.062,.022,null,6);
  b.bake(); b=batch(thigh,mat);
  b.axle(gun,0,-.909,0,.593,1.553,Y,12);
  for(let v of [-1,1]) for(let u of [-1,1]){
    piston(b,vec(u*.518,-.247,v*.407),vec(u*.431,-1.585,v*.376),.138);
  }
  b.panel(oxide,0,-.959,.257,1.285,1.241,.824,.235,.119,[.049,s*.081,-s*.173]);
  b.panel(gun,0,-.829,.618,1.063,1.228,.347,.163,.095,[.109,s*.151,-s*.166]);
  for(let j=0;j<4;j++)b.panel(j===0?safety:steel,0,-.639-.168*j,.791,.682,.095,.12,.027,.023,[.21,0,-s*.163]);
  b.axle(steel,0,-1.773,0,.5,1.349,X,14);
  bearing(b,s*.665,-1.773,0,.512,s);b.bake();
  b=batch(shin,mat);
  b.panel(gun,0,-.831,0,1.328,1.224,1.187,.22,.127);
  b.axle(oxide,0,-1.217,0,.593,.445,Y,10);
  b.panel(pearl,0,-.094,.563,1.215,1.105,.715,.287,.129,[-.25,s*.12,.062*s]);
  b.panel(oxide,0,.017,.879,.792,.484,.196,.113,.051,[-.27,s*.081,.089*s]);
  b.panel(ember,0,.076,.975,.473,.065,.055,0,0,[-.226,s*.067,.085*s]);
  for(let u of [-1,1]){
    b.panel(oxide,u*.445,-.11,.879,.128,.487,.149,.029,.023,[-.23,.107*s,-u*.124]);
    b.axle(gun,u*.432,-.023,.947,.042,.049,null,6);
    b.panel(brass,u*.301,-.295,.889,.113,.242,.087,.026,.014,[-.25,.118*s,-u*.243]);
  }
  grille(b,0,-.807,.704,.492,.423,4,steel);
  b.panel(oxide,0,-.887,.538,.87,.701,.337,.127,.075);
  for(let v of [-1,1]){
    piston(b,vec(v*.577,-.137,-.571),vec(v*.457,-1.632,-.654),.155);
    b.panel(safety,v*.486,-.704,.599,.124,.561,.159,.044,.026,[0,0,.174*v]);
  }
  b.bake(); b=batch(boot,mat);
  b.axle(gun,0,0,0,.386,1.276,X,12);
  bearing(b,s*.623,0,0,.355,s);
  b.panel(rubber,0,-.372,.287,1.629,.223,2.37,.093,.045);
  b.panel(gun,0,-.146,.311,1.583,.452,2.334,.131,.078);
  b.panel(oxide,0,.095,.074,1.412,.592,1.897,.166,.076,[.092,0,0]);
  for(let u of [-1,1]){
    b.panel(ceramic,u*.392,-.021,1.008,.771,.555,.946,.126,.085,[.195,0,0]);
    b.panel(safety,u*.41,-.138,1.469,.398,.102,.088,.032,.023);
    for(let i=0;i<7;i++) b.panel(steel,u*.805,-.268,-.666+.306*i,.078,.222,.178,0,0,[.264,0,0]);
  }
  b.bake();return {s,upper,shoulder,lower,palm,hand,thigh,shin,guard,boot,foot};
}

// Surface parameterization. The tension ring is a saddle, not a level oval.
// A sector's local basis is the same on both the arena and armor, so no mesh
// or material ever changes at deployment. Its docking bracket follows the bone.
function sector(root,mat,anchor,side,row,index,count,start,end,mount,rand) {
  const angle=side*PI*(index+.5)/count,span=PI/count;
  const facade=row===3;
  const latitude=(start+end)/2;
  function surface(a,t) {
    const sinA=sin(a),cosA=cos(a),eave=1.058+.261*cos(2*a)-.105*cosA;
    if(facade) return vec(6.674*sinA, mix(eave+.02,.012,t),5.036*cosA);
    const f=sin(t);
    return vec(7.047*sinA*f,1.058+2.812*cos(t)+(eave-1.058)*f*f,5.392*cosA*f-.119*cos(t));
  }
  const origin=surface(angle,latitude);
  const tangent=surface(angle+.0002,latitude).sub(origin).normalize();
  const up=surface(angle,latitude-.0002).sub(origin).normalize();
  const normal=tangent.clone().cross(up).normalize();up.crossVectors(normal,tangent).normalize();
  const q=rot().setFromRotationMatrix(new T.Matrix4().makeBasis(tangent,up,normal));
  const inv=q.clone().invert();
  const link=bind(root,'TD / '+['crown','canopy','shell','atrium'][row]+' '+side+'.'+index);
  const b=batch(link,mat),steps=facade?9:row===0?7:row===1?7:8,rows=facade?1:7;
  const point=(u,v,offset=0)=>surface(angle+span*(u-.5)*.997,mix(start,end,v)).sub(origin).applyQuaternion(inv).add(vec(0,0,offset));
  function plane(m,x0,y0,x1,y1,h=0) {
    const points=[point(x0,y1,h),point(x1,y1,h),point(x1,y0,h),point(x0,y0,h)];
    const uv=([u,v])=>[u,v];
    b.face(points,m,[[x0,y1],[x1,y1],[x1,y0],[x0,y0]].map(uv));
  }
  const hinges=[];
  for(let x=0;x<steps;x++){
   hinges.push(b.count());
   for(let y=0;y<rows;y++){
    const u=x/steps,v=y/rows,U=(x+1)/steps,V=(y+1)/rows;
    if(facade){
      plane(glass,u,v,U,V);
      for(let j=0;j<4;j++){
        let r=rand(); if(r>.63)continue;
        plane(r<.35?cabin:r<.48?ice:oxide,u+.008,.09+j*.218,U-.008,.216+j*.218,.012);
      }
      if(x%2===0)b.rod(steel,point(u,.93,.029),point(U,.047,.029),.018,4);
      if(x%2===1)b.rod(steel,point(u,.047,.029),point(U,.93,.029),.018,4);
      b.rod(ceramic,point(u,.004,.019),point(u,.996,.019),.021,4);
    } else {
      let roll=rand();
      const stencil=(row===0&&index===0)?2:(row===1&&index===3)?3:
          (row===1&&index===1||row===2&&index===2)?4:(row===2&&index===0||row===1&&index===2)?2:1;
      plane(coat(roll<.031?[0xb0bbbb,.59,.33]:roll<.195?[0xc4cdd0,.58,.33]:[0xd3d9dc,.56,.327],stencil),u,v,U,V);
    }
    const p=point(u,v),l=point(u,V),r=point(U,v),d=point(U,V);
    const depth=facade?-.183:-.085;
    const a=point(u,v,depth),c=point(u,V,depth),f=point(U,v,depth),g=point(U,V,depth);
    b.face([a,f,g,c],x%2?gun:oxide);
    if(y===0)b.face([a,p,r,f],steel);
    if(y===rows-1)b.face([l,c,g,d],steel);
    if(x===0)b.face([a,c,l,p],steel);
    if(x===steps-1)b.face([r,d,g,f],steel);
    if(x===0||x===steps-1){
      let t=x===0?.006:.994;
      b.rod(alloy,point(t,v,.004),point(t,V,.004),.013,4);
    }
    if(y===rows-1){
      b.rod(row===2?pearl:steel,l,d,facade?.055:.021,5);
      if(row===2||facade) {
        let h=row===2?-.115:.076;
        b.rod(oxide,point(u,1,h),point(U,1,h),.079,5);
        b.rod(row===2?cabin:steel,point(u,1,h+.054),point(U,1,h+.054),.023,4);
      }
    }
    if(y===0&&facade){
      b.rod(pearl,p,r,.081,5);
      b.rod(ice,point(u,0,.08),point(U,0,.08),.016,4);
    }
  }
   if(!facade){
      const u=x/steps,U=(x+1)/steps;
      for(let k=0;k<2;k++){
        b.rod(steel,point(u,k?1-u:u,-.125),point(U,k?1-U:U,-.125),.042,5);
      }
      // Recessed seam clips, exposed hinge at eave and intersection.
      if(x===1||x===steps-2){
        const p=point((u+U)/2,.948,.008);
        b.panel(oxide,p.x,p.y,p.z,.093,.11,.034,.019,.007);
        b.axle(alloy,p.x,p.y,p.z+.023,.021,.023,null,6);
      }
   }
  }
  hinges.push(b.count());
  const mesh=b.bake(),{position,normal:ns}=mesh.geometry.attributes;
  const rest=position.array.slice(),restN=ns.array.slice();
  const middle=Math.floor((steps-1)/2),cuts=[];
  for(let dx of [-1,1]){
    for(let x=middle+dx;x>=0&&x<steps;x+=dx) {
      const u=(dx<0?x+1:x)/steps, pivot=point(u,.5,-.045);
      const axis=point(u,0).sub(point(u,1)).normalize();
      const angle=dx*(row===0?.246:row===1?.321:row===2?.252:.207);
      cuts.push({x,pivot,axis,angle,dx});
    }
  }
  // The locking louvres are transformed as rigid strips about each longitudinal
  // seam. Ancestor transforms accumulate from the centre out to both lips.
  let foldAt=-1;
  const twist=rot(),p=vec(),translation=vec(),spin=rot();
  function fold(f){
    if(f===foldAt)return;foldAt=f;
    for(let {x,pivot,axis,angle,dx} of cuts){
      if(x===middle+dx){spin.identity();translation.set(0,0,0)}
      p.copy(pivot).applyQuaternion(spin);translation.add(p);
      twist.setFromAxisAngle(axis,angle*f);spin.multiply(twist);
      p.copy(pivot).applyQuaternion(spin);translation.sub(p);
      for(let i=hinges[x]*3;i<hinges[x+1]*3;i+=3){
        p.fromArray(rest,i).applyQuaternion(spin).add(translation).toArray(position.array,i);
        p.fromArray(restN,i).applyQuaternion(spin).toArray(ns.array,i);
      }
    }
    position.needsUpdate=ns.needsUpdate=true;
  }
  const [x,y,z,pitch,yaw,roll=0]=mount;
  return {anchor,link,origin,q,fold,dock:vec(x*side,y,z),hinge:rot(pitch,side*yaw,side*roll),
    row,side,dir:vec(sin(angle),0,cos(angle)),order:index/count};
}
function hull(root,chest,base,sides,mat,rand){
  const shells=[];
  for(const {s,upper,shoulder,lower,thigh,shin,guard,boot} of sides) {
    // In order from the broadside toward the rear service entrance.
    let docks=[
      [chest,1.528,.592,1.281,-.362,.487,.214],
      [shoulder,.007,1.316,.128,-1.494,.031,.011],
      [shoulder,1.146,.784,-.064,-.866,1.623,.003],
      [chest,1.122,1.283,-.72,-1.273,2.793,-.052]
    ];
    function split(row,start,end){
      docks.forEach(([bone,...pose],i)=>shells.push(sector(root,mat,bone,s,row,i,docks.length,start,end,pose,rand)));
    }
    split(0,.157,.618);
    docks=[
      [base,1.205,-.095,.502,-.287,1.047,-.039],
      [lower,.961,-.813,-.027,-.131,1.552,.068],
      [shoulder,.172,1.009,.704,-.883,.162,.032],
      [shoulder,1.332,.257,.013,-.409,1.553,.016],
      [shoulder,.137,.719,-1.002,-.57,2.872,-.041],
      [chest,1.351,.234,-1.361,-.318,2.616,-.272],
      [chest,.737,-.287,-1.457,.177,2.914,.291]
    ];
    split(1,.618,1.09);
    docks=[
      [guard,.864,-.692,.367,-.066,1.327,-.047],
      [thigh,.826,-.813,.187,-.117,1.376,-.061],
      [lower,.598,-.803,.683,-.114,.667,.021],
      [shoulder,1.089,-.394,.035,-.336,1.614,.066],
      [shoulder,1.19,.157,-.604,-.383,2.168,.009],
      [lower,.68,-.797,-.622,-.124,2.413,-.045],
      [shin,.117,-.683,-.807,.026,3.068,.011],
      [thigh,.291,-.779,-.667,.19,2.732,.091],
      [base,.912,.041,-.763,.27,2.438,-.242]
    ];
    split(2,1.09,H);
    docks=[
      [boot,.602,.399,.112,-.449,1.56,.026],
      [shin,.218,-.64,-.622,.07,3.01,.143],
      [lower,.146,-.879,-.731,-.233,3.05,.026],
      [shoulder,.032,.029,-.979,.093,3.12,-.14],
      [base,.658,.067,-.691,.128,2.872,.018],
      [chest,.849,-.185,-1.52,.016,2.863,.28],
      [chest,1.728,.456,-.392,-.11,1.864,.108],
      [thigh,.511,-.796,-.48,.118,2.263,.092],
      [shoulder,.067,.71,-.197,-1.372,2.898,.265]
    ];
    split(3,0,1);
  }
  const link=bind(root,'TD / retractable crown');
  let b=batch(link,mat);
  for(let j=0;j<36;j++){
    const dot=(a,r,z)=>vec(1.111*cos(a)*r,.876*sin(a)*r,z);
    const a=j*TAU/36,c=(j+1)*TAU/36;
    b.face([dot(a,.66,.03),dot(a,1,0),dot(c,1,0),dot(c,.66,.03)],j%3?ceramic:alloy);
    b.face([dot(a,1,-.133),dot(c,1,-.133),dot(c,1,0),dot(a,1,0)],gun);
    b.face([dot(c,1,-.133),dot(a,1,-.133),vec(0,0,-.133)],oxide);
    b.face([dot(a,.66,.03),dot(c,.66,.03),vec(0,0,.03)],pearl);
  }
  b.axle(steel,0,0,.043,.556,.018,null,32,.493);
  b.axle(glass,0,0,.041,.489,.017,null,32);
  b.axle(cabin,0,0,.057,.364,.016,null,24,.333);
  b.axle(steel,0,0,.069,.239,.029,null,24);
  b.bake();
  shells.push({link,anchor:chest,origin:vec(0,3.838,-.116),q:rot(-H,0,0),dock:vec(0,.504,-1.826),hinge:rot(-.136,PI,0),row:-1,side:1,dir:vec(0,0,-1),order:0});
  const armature=batch(bind(root,'hydraulic service stock'),mat);
  armature.axle(steel,0,0,.5,.058,1,null,8);
  armature.axle(oxide,0,0,.215,.096,.43,null,8);
  armature.axle(brass,0,0,.42,.107,.079,null,8);
  armature.axle(gun,0,0,.918,.075,.164,null,8);
  const stock=armature.bake();
  const rams=new T.InstancedMesh(stock.geometry,mat,shells.length);
  rams.name='TD / deployment cylinders';rams.frustumCulled=false;rams.castShadow=true;
  root.remove(stock.parent);root.add(rams);
  const basePoint=vec(),strut=vec(),fwd=vec(0,0,1),qRam=rot(),ramScale=vec(1,1,1);
  const wp=vec(),wq=rot(),inv=new T.Matrix4(),m=new T.Matrix4(),unit=vec();
  return function deploy(f) {
    // All targets are resolved in arena-local space. The parent can place/turn
    // the entire titan freely, including during the transformation.
    root.updateWorldMatrix(true,true);
    inv.copy(root.matrixWorld).invert();
    let part=0;
    for(let {link,anchor,origin,q,dock,hinge,row,side,dir,order,fold} of shells){
      m.multiplyMatrices(inv,anchor.matrixWorld);
      m.decompose(wp,wq,unit);basePoint.copy(wp);wp.add(unit.copy(dock).applyQuaternion(wq));wq.multiply(hinge);
      if(f>=1){link.position.copy(wp);link.quaternion.copy(wq);if(fold)fold(1)}else{
      const off=[0,.039,.095,.164,.098][row+1]+abs(order-.49)*.087;
      const launch=smooth(off,off+.34,f),guide=smooth(off+.225,.79+off,f);
      const twist=smooth(off+.124,.814+off,f);
      const rise=[6.32,4.96,4.13,2.46,.97][row+1],out=[1.32,1.26,2.15,1.92,1.33][row+1];
      link.position.copy(origin).addScaledVector(dir,out*launch);
      link.position.y+=rise*launch+(1-guide)*.187*launch*sin(f*12+order*6);
      link.position.lerp(wp,guide);
      const end=min(.995,.79+off);
      const snap=smooth(end-.093,end-.038,f)*(1-smooth(end-.038,end+.004,f));
      link.position.addScaledVector(dir,.143*snap);
      link.quaternion.copy(q).slerp(wq,twist);
      link.rotateX((row===3?.54:-.271)*sin(PI*twist));
      link.rotateZ(side*.199*sin(PI*guide));
      if(fold)fold(smooth(off+.272,off+.727,f));
      }
      strut.set(0,0,-.11).applyQuaternion(link.quaternion).add(link.position).sub(basePoint);
      ramScale.z=strut.length();qRam.setFromUnitVectors(fwd,strut.normalize());
      rams.setMatrixAt(part++,m.compose(basePoint,qRam,ramScale));
    }
    rams.instanceMatrix.needsUpdate=true;
  };
}

// Planar two-link leg IK with an outward knee pole. The ankle stays level
// independently of the hip compression and foot lift on the swing stroke.
function plant(a,pelvis,lift,x,z,crouch) {
  const {s,thigh,shin,boot}=a;
  const delta=vec(x-pelvis.position.x-s*.881,.481+lift-pelvis.position.y,z-pelvis.position.z);
  const d=min(3.395,max(.178,delta.length())),u=delta.normalize();
  let pole=vec(s*(.23+.24*crouch),0,1);
  pole.addScaledVector(u,-pole.dot(u)).normalize();
  const q=(d*d+1.773**2-1.623**2)/(2*d);
  const knee=u.clone().multiplyScalar(q).addScaledVector(pole,sqrt(max(0,1.773**2-q*q)));
  const down=vec(0,-1,0);
  thigh.quaternion.setFromUnitVectors(down,knee.clone().normalize());
  const shinWorld=rot().setFromUnitVectors(down,u.clone().multiplyScalar(d).sub(knee).normalize());
  shin.quaternion.copy(thigh.quaternion).invert().multiply(shinWorld);
  const shinIncline=vec(0,1,0).applyQuaternion(shinWorld.clone().invert());
  const clear=smooth(.41,.915,Math.hypot(shinIncline.x,shinIncline.z));
  a.guard.position.copy(shinIncline).multiplyScalar(.472*clear);
  a.guard.rotation.x=-.056*crouch;
  boot.quaternion.copy(shinWorld).invert().multiply(rot(-lift*.31,s*.19,0));
}

// Per-side targets [upper pitch, yaw, abduction, elbow, wrist roll]. Negative
// pitch drives a forward swing in the model's local coordinate frame.
function arm(a,k,p,gait,swing,braced,deploy) {
  const {s,upper,shoulder,lower,palm}=a,lead=s===1;
  const r=[.032+s*.137+s*.471*gait,-s*.186,s*.271,-.749-.154*s-.093*s*gait,.061*s];
  const pose=(w,z)=>{for(let j=0;j<5;j++)r[j]=mix(r[j],z[j],w)};
  const thrust=[-1.488,-s*.301,s*.132,-.149,0];
  const guard=[-.786,-s*.426,s*.172,-1.665,.156*s];
  const wide=[.215,-s*.04,s*.77,-1.02,s*.172];
  let wind=smooth(0,.256,p)*(1-smooth(.261,.445,p)), hit=smooth(.254,.445,p)*(1-smooth(.592,.979,p));
  switch(k) {
    case 'guard':pose(braced,guard);break;
    case 'dodge':pose(sin(PI*p),[.607,.138*s,s*.671,-.672,.14*s]);break;
    case 'hit':pose(sin(PI*sqrt(p)),[.317,-s*.156,s*.713,-.486,.421*s]);break;
    case 'down':case 'rise':case 'loss':
      pose(swing,[lead?-.894:.537,-s*.211,s*.587,lead?-.496:-.275,-.451*s]);break;
    case 'win':
      pose(smooth(0,.71,p),lead?[-2.55,-.115,.189,-.569,.061]:[-.118,.53,-.42,-1.144,-.116]);break;
    case 'light1':
      pose(wind,lead?[.574,-.117,.309,-1.244,.129]:guard);
      pose(hit,lead?thrust:[.356,.294,-.314,-1.263,-.091]);break;
    case 'light2':
      pose(wind,lead?guard:[-.42,-.814,-.907,-1.481,-.239]);
      pose(hit,lead?[.47,-.09,.391,-1.01,.12]:[-1.64,.25,-.487,-.483,.275]);break;
    case 'light3':
      pose(wind,lead?[.72,-.311,.452,-.6,.266]:guard);
      pose(hit,lead?[-1.572,-.445,.214,-1.105,.227]:wide);break;
    case 'heavy':
      pose(wind,lead?[-2.98,-.363,.174,-1.116,.196]:[-.55,.364,-.545,-.583,.34]);
      pose(hit,lead?[-1.553,-.231,.023,-.135,-.142]:[.49,.42,-.536,-.664,.261]);break;
    case 'special1':
      pose(smooth(0,.211,p)*(1-smooth(.551,.974,p)),lead?[-.446,.342,.389,-1.59,-.183]:[.435,-.214,-.57,-.619,.164]);break;
    case 'special2':case 'ult':{
      const superHit=k==='ult';
      pose(wind,superHit?[-2.972,-s*.104,s*.117,-.617,.258*s]:lead?[-2.754,-.297,.349,-1.046,.112]:wide);
      pose(smooth(.264,.449,p)*(1-smooth(.651,.969,p)),superHit||lead?[-1.324,-s*.263,s*.034,-.157,-s*.258]:[.262,-.31,-.654,-.477,.289]);break;
    }
    case 'special3':
      pose(smooth(0,.172,p),wide);
      pose(smooth(.172,.371,p),[-1.324,-s*.173,s*.071,-.206,-s*.142]);
      pose(smooth(.371,.552,p),[-1.837,-s*.214,s*.119,-.557,-s*.263]);
      pose(smooth(.554,.679,p),[-1.22,-s*.133,s*.092,-.096,-s*.213]);
      pose(smooth(.698,1,p),[.107,-s*.186,s*.271,-.749-.154*s,.061*s]);break;
  }
  const folded=1-smooth(.356,.827,deploy);
  pose(folded,[.15,-s*.431,s*.324,-1.502,-s*.216]);
  const release=smooth(.467,.7,deploy)*(1-smooth(.702,.939,deploy));
  pose(release,[-.341,-s*.066,s*.881,-.916,s*.073]);
  shoulder.rotation.set(.143*r[0],.206*r[1],s*.066+.289*r[2],'YXZ');
  shoulder.position.y=.475+.224*max(0,-r[0]-.874)+.085*abs(r[2]);
  upper.rotation.set(r[0],r[1],r[2],'YXZ');lower.rotation.set(r[3],0,-s*.088);palm.rotation.set(.073,0,r[4]);
}

export function createDome(){
  let seed=1897;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const state=new T.Vector4(.8,1,0,0),mat=material(state,rand);
  const root=new T.Group();root.name='02 / TAIPEI DOME';
  const rig=bind(root,'arena lift'),pelvis=bind(rig,'pelvis'),spine=bind(pelvis,'vertebrae',0,.31,0),
        chest=bind(spine,'chest',0,1.847,0),core=bind(chest,'reactor',0,.035,1.522),
        rotor=bind(chest,'flywheel',0,.035,1.504),head=bind(chest,'helmet',0,1.69,.416);
  bodywork(pelvis,spine,chest,head,rotor,mat);
  const left=limbs(1,chest,pelvis,mat),right=limbs(-1,chest,pelvis,mat),sides=[left,right];
  const deploy=hull(root,chest,pelvis,sides,mat,rand);
  const tip=bind(left.palm,'impact cap',0,-1.168,0);
  // Blend interrupted actions from the actually rendered pose. A parry has
  // a shorter transition than a normal strike to preserve its timing window.
  const joints=[pelvis,spine,chest,head,...sides.flatMap(a=>[a.upper,a.shoulder,a.lower,a.palm])];
  const heels=sides.map(()=>({from:vec(),to:vec()}));
  const start=joints.map(j=>({p:vec(),q:rot()}));
  let previous='',blend=1,span=.128,previousF=0;
  function update({time=0,dt=0,transform:f=1,action:k='idle',phase:p=0,walk=0,speed=0,hp=1,charge=0,strafe=0}={}){
    if(dt>0&&dt<.12&&previousF===1&&f===1&&previous!==k){
      joints.forEach((j,i)=>{start[i].p.copy(j.position);start[i].q.copy(j.quaternion)});
      heels.forEach(h=>h.from.copy(h.to));
      blend=0;span=(k==='hit'||k==='guard')?.075:k==='loss'?.17:.119;
    }
    if(f<1||previousF<1||dt>=.12)blend=1;
    previous=k;previousF=f;
    const motion=k==='move'||k==='idle'?min(1,Math.hypot(speed,strafe)):0;
    const gait=cos(walk)*motion,breath=sin(time*1.706);
    const guard=k==='guard'?smooth(0,.621,p):0,dash=k==='dodge'?sin(PI*p):0;
    const shutdown=k==='loss'?smooth(.14,.734,p):0;
    const down=k==='down'?smooth(.085,.653,p):k==='rise'?1-smooth(.057,.971,p):shutdown;
    const hit=k==='hit'?sin(PI*sqrt(p)):(k==='down'||k==='loss')?sin(PI*sat(p/.373)):0;
    const wind=smooth(0,.256,p)*(1-smooth(.261,.445,p)),strike=smooth(.254,.445,p)*(1-smooth(.592,.979,p));
    let yaw=.079+.153*gait,pitch=.083+.017*breath+.101*motion,roll=-.067*gait;
    let compression=.16*motion+.065*motion*cos(2*walk)+.024*(1-breath),drive=.041*breath;
    compression+=.479*guard+.792*dash+1.744*down+.174*hit;
    pitch+=.18*guard+.233*dash+.613*down-.491*hit;
    roll+=.18*down-.153*hit-.157*dash; yaw+=.231*hit;
    switch(k) {
      case 'light1':yaw+=.277*wind-.441*strike;drive+=.271*strike;pitch+=.108*strike;break;
      case 'light2':yaw-=.674*wind-.473*strike;drive+=.256*strike;roll-=.144*strike;break;
      case 'light3':compression+=.694*wind;pitch+=.282*wind-.198*strike;yaw+=.531*wind-.593*strike;drive+=.453*strike;break;
      case 'heavy':compression+=.199*wind+.536*strike;pitch+=-.314*wind+.408*strike;yaw+=.493*wind-.447*strike;roll-=.217*strike;break;
      case 'special1':{
        const rush=smooth(0,.221,p)*(1-smooth(.55,.982,p));
        compression+=.773*rush;yaw-=.944*rush;pitch+=.501*rush;drive+=.533*rush;roll-=.166*rush;break;
      }
      case 'special2':case 'ult':{
        const slam=smooth(.266,.45,p)*(1-smooth(.654,.996,p));
        compression+=(k==='ult'?.965:.817)*slam+.329*wind;pitch+=1.034*slam-.314*wind;drive+=.409*slam;
        if(k==='special2'){yaw+=.361*wind-.379*slam;roll-=.14*slam}
        break;
      }
      case 'special3':{
        const grab=smooth(.14,.369,p)*(1-smooth(.37,.55,p)),hoist=smooth(.37,.55,p)*(1-smooth(.55,.679,p)),slam=smooth(.55,.68,p)*(1-smooth(.724,1,p));
        compression+=.393*grab+1.049*slam;pitch+=.264*grab-.237*hoist+.894*slam;drive+=.213*grab+.28*slam;break;
      }
      case 'down':case 'loss':case 'rise':drive-=.879*down;break;
      case 'win':pitch-=.236*smooth(0,.64,p);yaw-=.163*smooth(0,.72,p);break;
    }
    if(k==='loss'){
      const drop=smooth(.677,.949,p);
      pitch+=.138*drop;roll+=.074*drop;
      compression+=.088*sin(PI*smooth(.638,.819,p));
    }
    const lift=smooth(.225,.699,f),unlock=smooth(.667,.903,f),latch=smooth(.832,.91,f)*(1-smooth(.91,1,f));
    rig.position.y=-6.422*(1-lift);
    pitch+=.317*(1-unlock)+.123*latch;
    compression+=1.475*(1-unlock)+.213*latch;
    pelvis.position.set(.156*motion*sin(walk)+.181*down,3.685-compression,drive);
    spine.rotation.set(pitch*.561,yaw*.39,roll*.413,'YXZ');
    chest.rotation.set(pitch*.439,yaw*.61,roll*.587,'YXZ');
    head.rotation.set(-pitch*.711+.093*down-.071*hit+.477*shutdown,-yaw*.763+.028*sin(time*.84),-roll*.593,'YXZ');
    head.position.y=1.689-.348*(1-smooth(.617,.856,f))-.117*guard;
    rotor.rotation.z=time*.633+f*TAU*1.7+charge*.183;
    const energy=k==='ult'?smooth(0,.301,p)*(1-smooth(.528,.937,p)):0;
    let power=(.956+.273*charge+.079*sin(4*time)+1.633*energy)*smooth(.143,.634,f);
    if(k==='loss')power*=1-smooth(.384,.957,p)*(.962+.038*sin(67*p));
    state.set(power,hp,f,time);
    for(const a of sides) {
      const s=a.s,step=s*Math.asin(.993*cos(walk))/1.4524,float=max(0,-s*sin(walk));
      const lead=k==='light2'?-1:1;
      const advance=k.startsWith('light')||k==='heavy'||k==='special3';
      const stepIn=smooth(.055,.403,p),recover=smooth(.573,.929,p);
      const attackFoot=advance?sin(PI*(lead===s?stepIn:recover)):0;
      const span=1.183+.094*guard+.137*dash+.211*down;
      const x=s*span+.941*step*strafe*motion;
      const z=s*.266+1.168*step*speed*motion+s*.574*down+
          (advance?(lead===s?.29:-.457)*(stepIn-recover):0);
      heels[a===left?0:1].to.set(x,float*.421*motion+.353*attackFoot,z);
      arm(a,k,p,gait,down,guard,f);
    }
    if(blend<1){
      blend=min(1,blend+dt/span);
      const hold=1-smooth(0,1,blend);
      joints.forEach((j,i)=>{j.position.lerp(start[i].p,hold);j.quaternion.slerp(start[i].q,hold)});
    }
    // An interpolated rotation can bury a heel in the road. Blend targets
    // then solve both knees against the blended hip, preserving contact.
    heels.forEach(({from,to},i)=>{
      to.lerp(from,1-smooth(0,1,blend));
      plant(sides[i],pelvis,to.y,to.x,to.z,min(1,compression))
    });
    deploy(f);
  }
  update();
  return {root,update,handL:left.hand,handR:right.hand,footL:left.foot,footR:right.foot,head,core,tip};
}
