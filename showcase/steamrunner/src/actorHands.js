import * as T from 'three';
import {Forge, TAU, iron, ebony, steel, gold, brass, bronze, copper, hide, leather, cord, wool, black, silk, amber, cyan} from './actorForge.js';

function glove(f,mechanical) {
  f.sweep(leather,[
    [0,0,.023,.031,.027,.34],[0,0,.007,.034,.026,.57],
    [0,0,-.004,.035,.026],[-.003,0,-.027,.041,.025],
    [-.002,-.002,-.056,.044,.023],[0,-.002,-.078,.045,.022],
    [0,-.004,-.094,.041,.017,.6],[0,-.006,-.099,.03,.011,.5]
  ],20,.75);
  f.pin(hide,-.029,-.009,-.048,.025,.024,.035,14);
  // Raised stitched seams fan out over the metacarpals.
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.022, h=i===0||i===3?.015:.019;
    const z=-[.085,.091,.086,.076][i];
    const piston=mechanical && i<3;
    f.sweep(piston?bronze:hide,[
      [x*.69,.016,-.003,.006,.003,.36], [x*.79,h+.001,-.022,.007,.005],
      [x*.94,h-.001,z+.016,.008,.006],[x,h-.003,z,.010,.007,.58]
    ],10);
    if(piston){
      f.pipe(brass,.0039,[[x*.70,.023,-.012],[x*.84,h+.006,-.047]]);
      f.pipe(steel,.0026,[[x*.82,h+.006,-.039],[x,h+.004,z+.011]]);
      f.pipe(gold,.0048,[[x*.825,h+.006,-.042],[x*.84,h+.006,-.047]]);
    }
    f.pipe(black,.0011,[[x*.71-.006,.02,-.011],[x*.78-.007,h+.003,-.025],[x-.008,h+.001,z+.009]],6);
    for(let j=0;j<6;j++){
      const s=j/6;
      const xx=x*(.78+.20*s)-.004, zz=-.023+(z+.032)*s;
      f.pipe(cord,.00043,[[xx,h+.005-.002*s,zz],[xx+.0003,h+.005-.002*s,zz-.004]],5);
    }
    f.pin(black,x,h-.005,z,.011,.009,.014,10,.75);
    f.pin(i%2?bronze:brass,x,h-.002,z,.0098,.0075,.012,12,.77);
    f.pin(piston?brass:iron,x,h+.001,z-.001,.0085,.005,.010,12,.68);
    f.pin(piston?steel:gold,x,h+.006,z+.003,.0017,.001,.0017,6);
  }
  // Leather heel and the double cuff.
  f.band(black,-.002,.039,.016,0,0,.84,22);
  f.band(hide,.001,.041,.012,0,0,.85,22);
  f.band(brass,.004,.0418,.003,0,0,.85,22);
  f.band(bronze,-.006,.041,.0027,0,0,.85,22);
  for(let i=0;i<14;i++){
    const a=TAU*i/14;
    f.pin(gold,.041*Math.cos(a),.035*Math.sin(a),0,.0017,.0017,.0018,6);
  }
}

// All poses share the same indexed topology. Leather bellows and nail plates
// flex with the fingers instead of leaving gaps when the hand opens.
function fingers(closed,mechanical,runner=false) {
  const f = new Forge();
  for(let i=0;i<5;i++){
    const thumb=i===4, w=[.0116,.0117,.0106,.0095,.0131][i];
    const point=[thumb?-.04:(i-1.5)*.022,-(thumb?.013:.005),-[.085,.091,.086,.076,.049][i]];
    const knots=[[...point,w,w,.56]];
    const side=(i-1.5)*(closed?.018:.17);
    const d=[.097,.099,.092,.076,.078][i];
    let last;
    for(let j=0;j<3;j++){
      // Relaxed running fist. Curl the fingertips under the palm and
      // lay the thumb across the index finger instead of gripping a line.
      const a=runner
        ? (thumb?[.88,.76,.31]:[1.14+i*.102,2.72+i*.059,4.04+i*.076])[j]
        : thumb
        ? (closed?[.76,.97,.78]:[.383,.34,.32])[j]
        : (closed?[.49+i*.159,1.77+i*.125,2.93]:[-.082+i*.125,.172+i*.134,.413+i*.129])[j];
      const h=runner&&thumb?[-.48,.48,1.07][j]:thumb?(closed?[-.17,.39,.83]:[-.81,-.57,-.23])[j]:side;
      const dir=new T.Vector3(Math.sin(h)*Math.cos(a),-Math.sin(a),-Math.cos(a)*Math.cos(h));
      const normal=new T.Vector3(Math.sin(h)*Math.sin(a),Math.cos(a),-Math.cos(h)*Math.sin(a));
      if (thumb) normal.set(-.91,.411,.02);
      const l=d*[.456,.297,.247][j], r=w*(1-j*.084);
      const pos=(k,b=0)=>[0,1,2].map((v)=>point[v]+(v===0?dir.x:v===1?dir.y:dir.z)*l*k+(v===0?normal.x:v===1?normal.y:normal.z)*b);
      knots.push([...pos(.19),r*.96,r,.84],[...pos(.54),r*.925,r],[...pos(.82),r,r,1]);
      if(j!==2) knots.push([...pos(.94),r*1.052,r*1.101],[...pos(1),r*.98,r*.99,.49]);
      else knots.push([...pos(.966),r*.78,r*.84],[...pos(1.066),r*.36,r*.4]);
      f.sweep(mechanical&&i<3?brass:j===2?bronze:hide,[
        [...pos(.12,r*.72),r*.65,r*.26,.43],
        [...pos(.27,r*.81),r*.81,r*.35],
        [...pos(.61,r*.83),r*.79,r*.31],
        [...pos(.78,r*.71),r*.61,r*.27,.65]
      ],8,.7);
      if (j===0 || j===2) {
        const ring=(i===0||i===4)&&j===0;
        f.sweep(ring?gold:iron,[
          [...pos(.206),r*1.04,r*1.089,.64],[...pos(.246),r*1.09,r*1.135],
          [...pos(.331),r*1.09,r*1.135],[...pos(.361),r*1.031,r*1.067,.77]
        ],10);
      }
      last=pos(1);
      point.splice(0,3,...last);
    }
    f.sweep(leather,knots,10,.84);
  }
  return f;
}

function vambrace(f) {
  const sleeve=[
    [0,0,.145,.047],[0,0,.166,.058,.056,.39],[0,0,.179,.066,.063],
    [.001,-.002,.185,.059,.058,.48],[.002,-.002,.193,.065,.067],
    [.003,-.003,.202,.055,.055,.34],[.004,-.005,.23,.054,.055,.35],
    [.005,-.006,.238,.065,.063],[.006,-.007,.243,.059,.058,.52],
    [.006,-.008,.258,.068,.067],[.007,-.01,.279,.066,.065,.67],
    [.008,-.019,.299,.071,.065],[.01,-.021,.31,.067,.061,.44],
    [.012,-.028,.336,.067,.066],[.018,-.044,.391,.069,.073],
    [.026,-.097,.5,.087],[.03,-.26,.687,.108]
  ];
  f.sweep(wool,sleeve,20);
  f.sweep(silk,[[.003,-.003,.198,.059,.059,.51],[.003,-.003,.201,.067,.067],
    [.003,-.004,.209,.065,.064,.73],[.004,-.004,.216,.068,.069],
    [.004,-.004,.227,.065,.067],[.004,-.005,.232,.059,.057,.43]],20);
  f.band(brass,.211,.068,.003,-.004,.004,1,20);
  f.sweep(iron,[[0,0,.008,.035],[0,0,.021,.044],[0,0,.064,.049],[0,0,.154,.057],[0,0,.18,.053]],24);
  for(const [z,r] of [[.013,.043],[.032,.0465],[.127,.056],[.165,.060]]){
    f.band(black,z,r,.015);
    f.band(brass,z,r+.002,.009);
    f.band(gold,z-.002,r+.0027,.0019);
    f.band(bronze,z+.003,r+.003,.0021);
  }
  // Longitudinal bolted plates with weathered trim.
  for(let i=0;i<10;i++) {
    const a=TAU*i/10, c=Math.cos(a), s=Math.sin(a);
    const p=(z,r)=>[r*c,r*s,z];
    f.pipe(i%2?bronze:gold,.00134,[p(.018,.044),p(.046,.048),p(.152,.057),p(.16,.058)],6);
    for(const [z,r] of [[.023,.044],[.137,.0565]]) f.pin(brass,...p(z,r),.0023,.0023,.0023,6);
  }
  for(let i=0;i<2;i++) {
    const a=i*.313+.91, c=Math.cos(a), s=Math.sin(a);
    const p=(z,r)=>[r*c,r*s,z];
    f.pipe(black,.006,[p(.01,.039),p(.032,.054),p(.124,.066),p(.169,.056)]);
    f.pipe(i?copper:brass,.0043,[p(.013,.042),p(.032,.057),p(.127,.069),p(.164,.06)]);
    for(let k=0;k<4;k++){
      const z=.036+.028*k;
      f.pipe(steel,.0064,[p(z,.057+k*.0034),p(z+.004,.057+k*.0034)]);
    }
  }
  f.band(leather,.154,.062,.022);
  f.band(hide,.152,.063,.012);
  for(let i=0;i<5;i++){
    const a=1.1+i*.49;
    f.pin(brass,.064*Math.cos(a),.064*Math.sin(a),.152,.0034,.0034,.0034,8);
  }
}

function grapnel(f,arm){
  const x=-.022,y=.047;
  const bands=[
    [iron,.038,.0205,.153],[ebony,.062,.0228,.090],
    [brass,.014,.024,.012],[gold,.009,.025,.0032],
    [bronze,-.008,.0217,.009],[cyan,-.017,.021,.006],
    [iron,-.032,.022,.021],[steel,-.042,.019,.034],
    [brass,-.055,.022,.011],[gold,-.06,.023,.004],
    [ebony,-.062,.019,.007],[iron,.112,.025,.013]
  ];
  for(const [m,z,r,d] of bands) f.band(m,z,r,d,y,x,1,18);
  for(let j=0;j<11;j++){
    const z=.024+j*.0066;
    f.band(j%3===0?brass:bronze,z,.024,.0023,y,x);
  }
  // Braced steel bow and uncoiling cable.
  for (const s of [-1,1]) {
    f.pipe(brass,.003,[[x+s*.017,.020,.104],[x+s*.024,.049,.086],[x+s*.018,.064,.022],[x+s*.014,.061,-.044]]);
    f.pin(steel,x+s*.023,.051,.078,.0047,.0047,.0047,8);
  }
  const jaws=new T.Group();
  arm.add(jaws); jaws.position.set(x,y,-.062);
  const j=new Forge();
  j.sweep(iron,[[0,0,.01,.013],[0,0,-.016,.013],[0,0,-.038,.001]],10);
  for(let i=0;i<3;i++) {
    const a=TAU*i/3+.23;
    const p=(r,z)=>[Math.cos(a)*r,Math.sin(a)*r,z];
    j.sweep(brass,[[...p(.010,-.021),.005],[...p(.019,-.014),.0065],[...p(.024,-.005),.004],[...p(.025,.008),.0005]],8,.71);
    j.pin(gold,...p(.019,-.014),.003,.003,.003,7);
  }
  j.mesh(jaws);
  const muzzle=new T.Object3D();
  arm.add(muzzle); muzzle.position.copy(jaws.position);
  // High tension cable reel exposed on the inside of the arm.
  for(let k=0;k<11;k++){
    const x=-.049-k*.0024;
    f.pipe(k===0||k===10?brass:k===8?cyan:steel,k===0||k===10?.029:.024,[[x,.003,.078],[x-.0022,.003,.078]],20);
  }
  f.pipe(bronze,.017,[[-.074,.003,.078],[-.078,.003,.078]],12);
  f.pipe(gold,.007,[[-.077,.003,.078],[-.081,.003,.078]],6);
  f.pipe(steel,.0024,[[-.07,.026,.078],[-.067,.037,.058],[-.054,.041,.031],[-.042,.048,.027]],6);
  return {muzzle,jaws};
}

function exhaust(f){
  for(let k=0;k<3;k++){
    const a=k*.525-.1, x=.052*Math.cos(a), y=.052*Math.sin(a);
    for(const [m,z,r,d] of [
      [bronze,.096,.014,.123],[iron,.072,.015,.071],[brass,.041,.016,.011],
      [gold,.036,.017,.0023],[copper,.093,.016,.012],[steel,.129,.013,.051],
      [bronze,.149,.016,.015],[gold,.157,.017,.005],[black,.16,.014,.004],[amber,.162,.009,.003]
    ]) f.band(m,z,r,d,y,x);
    for(let i=0;i<5;i++) f.band(i===2?amber:brass,.05+.0073*i,.0159,.0038,y,x);
  }
  f.pipe(copper,.004,[[.024,.049,.064],[.018,.062,.06],[-.012,.062,.044],[-.023,.048,.041]]);
  f.pipe(copper,.0037,[[-.043,-.006,.017],[-.059,-.002,.038],[-.060,.013,.066],[-.043,.017,.085]]);
  for(const [m,z,r,d] of [
    [black,.03,.012,.049],[steel,.022,.011,.023],[brass,.016,.013,.009],
    [gold,.033,.012,.005],[iron,.043,.014,.015],[cyan,.054,.013,.006],
    [brass,.064,.015,.012],[gold,.07,.016,.004],[ebony,.073,.012,.004]
  ]) f.band(m,z,r,d,.055,.008);
}

// A chamber on top of the wrist releases a flash of condensed steam
// backwards. The individual wisps share a single camera-facing particle draw.
function steamJet(parent) {
  const geo=new T.BufferGeometry(), positions=[], indices=[];
  for(let j=0;j<24;j++){
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]) positions.push(x,y,j/24);
    const n=j*4;
    indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);
  const mat=new T.ShaderMaterial({
    uniforms:{power:{value:0},time:{value:0}},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 st;
      varying float age;
      uniform float time;
      void main(){
        age=fract(position.z+time*5.);
        float phi=position.z*81.;
        vec2 jitter=vec2(cos(phi),sin(phi))*.037*age;
        vec3 offset=vec3(.008,.055,.074)+vec3(-.025,.081,.111)*age+vec3(jitter,0.);
        vec4 view=modelViewMatrix*vec4(offset,1.);
        view.xy+=position.xy*(.011+age*.047);
        st=mat2(cos(phi),-sin(phi),sin(phi),cos(phi))*position.xy;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying vec2 st;
      varying float age;
      uniform float power;
      void main(){
        float haze=max(0.,1.-dot(st,st)+sin(st.x*12.)*sin(st.y*9.)*.14);
        float alpha=haze*haze*(1.-age)*power;
        gl_FragColor=vec4(mix(vec3(.29,1.62,2.5),vec3(1.17,1.22,1.23),smoothstep(.07,.43,age)),alpha*.53);
      }`
  });
  const jet=new T.Mesh(geo,mat);
  jet.frustumCulled=false;jet.visible=false;
  parent.add(jet);
  return (power,time)=>{
    jet.visible=power>.028;
    mat.uniforms.power.value=power;
    mat.uniforms.time.value=time;
  };
}

// Enameled dial in its own local plane, facing the bearer. All graduations
// are generated numerically to keep the pointer aligned with the red zone.
function enamel() {
  if(typeof document==='undefined') return new T.MeshBasicMaterial({color:0xf8ddae});
  const c=document.createElement('canvas'); c.width=c.height=512;
  const g=c.getContext('2d'); g.translate(256,256);
  const shade=g.createRadialGradient(-24,-10,90,0,0,258);
  shade.addColorStop(0,'#ffeaba'); shade.addColorStop(.77,'#dec599'); shade.addColorStop(1,'#6b442e');
  g.fillStyle=shade; g.fillRect(-256,-256,512,512);
  for(const [r,color,line] of [[226,'#372924',4],[219,'#553920',2],[121,'#8a7148',2],[65,'#b88956',2]]){
    g.strokeStyle=color;g.lineWidth=line;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();
  }
  g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<=60;i++){
    const a=(i/60-.5)*4.76;
    const col=i<=10?'#aa2016':i>=49?'#006165':'#281d1d';
    g.save();g.rotate(a);
    g.fillStyle=col;
    g.fillRect(i%5?-1.75:-4,-216,i%5?3.5:8,i%5?21:38);
    if(!(i%10)){
      g.translate(0,-149);g.rotate(-a);g.font='bold 46px serif';g.fillText(String(i/5),0,0);
    }
    g.restore();
  }
  g.fillStyle='#381a0b'; g.font='bold 33px serif';g.fillText('BAR',0,100);
  g.font='bold 23px serif';g.fillText('IMPERIAL',0,-85);
  for(const side of [-1,1]){
    g.save();g.scale(side,1);g.translate(0,159);
    for(let k=0;k<3;k++){
      g.beginPath();g.moveTo(0,k*9);g.lineTo(60-k*12,-16+k*9);
      g.lineTo(50-k*12,-6+k*9); g.lineTo(0,8+k*9);g.fill();
    }
    g.restore();
  }
  const map=new T.CanvasTexture(c); map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map,toneMapped:false});
}
function watch(arm){
  const dial=new T.Group();
  arm.add(dial);
  dial.position.set(-.042,.035,.077);
  const n=new T.Vector3(-.756,.60,.28).normalize();
  dial.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(n,new T.Vector3(),new T.Vector3(-.13,.93,-.16)));
  const f=new Forge();
  for(const [m,z,r,d] of [
    [black,-.007,.040,.013],[bronze,.000,.041,.011],
    [brass,.004,.0418,.007],[gold,.0065,.0423,.0016],
    [iron,.0098,.039,.0057],[gold,.012,.0388,.0029],[bronze,.013,.0358,.0023]
  ]) f.band(m,z,r,d,0,0,1,40);
  const rim=[];
  for(let i=0;i<=48;i++) rim.push([.034*Math.cos(i*TAU/48),.034*Math.sin(i*TAU/48),.0146]);
  f.pipe(gold,.00134,rim,8);
  for(let i=0;i<8;i++){
    const a=TAU*(i+.5)/8,x=.037*Math.cos(a),y=.037*Math.sin(a);
    f.band(steel,.014,.0016,.0018,y,x,1,8);
    f.pipe(black,.00022,[[x-.0009,y-.0005,.0149],[x+.0009,y+.0005,.0149]],4);
  }
  f.mesh(dial);
  const face=new T.Mesh(new T.CircleGeometry(.034,48),enamel());
  dial.add(face);face.position.z=.01435;
  const needle=new Forge();
  needle.sweep(silk,[[0,-.009,0,.002,.001],[0,0,0,.0027,.001],[0,.027,0,.0004,.0005]],6);
  needle.band(bronze,.0008,.004,.0028);
  needle.band(gold,.0022,.0024,.0015);
  const pointer=needle.mesh(dial);pointer.position.z=.0154;
  return pointer;
}

export function gauntlet(group,side) {
  const arm=new T.Group();
  group.add(arm); arm.scale.x=side;
  const shell=new Forge();
  glove(shell,side>0);
  vambrace(shell);
  const equipment=side<0?grapnel(shell, arm):{needle:watch(arm),emit:steamJet(arm)};
  if(side>0) exhaust(shell);
  shell.mesh(arm);
  const digits=fingers(false,side>0).mesh(arm,fingers(true,side>0),fingers(true,side>0,true));
  return {arm, digits, ...equipment};
}
