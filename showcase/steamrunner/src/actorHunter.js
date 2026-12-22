import * as T from 'three';
import {Forge, TAU, finish, iron, ebony, steel, gold, brass, bronze, copper, hide, leather, wool, black, silk, crimson, amber} from './actorForge.js';

const glass=finish(0x670e13,.38,.11,.47), hot=finish(0xff1806,.15,.13,3.7);
const flare = new T.Mesh(new T.PlaneGeometry(.44,.224),new T.ShaderMaterial({
  vertexShader:`
    varying vec2 point;
    void main(){
      point=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec2 point;
    void main(){
      vec2 uv=vec2(abs(point.x)-.053,point.y);
      float glow=pow(max(0.,1.-length(uv)*9.),2.);
      float streak=pow(max(0.,1.-length(uv*vec2(7.,180.))),2.);
      gl_FragColor=vec4(1.,.025,.006,glow*.71+streak*.57);
    }`,
  transparent:true,depthWrite:false,blending:T.AdditiveBlending
}));
flare.position.set(0,.158,.19);

// The same crowned chevron is stamped on the helmet, shoulder and cuirass.
function insignia(f, x,y,z,r) {
  for(const s of [-1,1]) for(let i=0;i<3;i++) {
    const p=(a,b,w)=>[x+s*a*r,y+(b-i*.147)*r,z,w*r,w*r];
    f.sweep(i===0?gold:brass,[p(.05,-.075,.07),p(.51-i*.137,.109,.075),p(.89-i*.16,.17,.012)],5);
  }
  f.sweep(gold,[[x,y-.66*r,z,.021*r],[x,y-.05*r,z,.164*r],[x,y+.415*r,z,.039*r]],5);
}
function respirator() {
  const f=new Forge();
  f.loft(black,[[0,-.009,0,.069,.079],[0,.057,.012,.091,.102],
    [0,.112,.009,.121,.126],[0,.208,.003,.118,.129],[0,.279,.005,.073,.074]],14,.76);
  for(const s of [-1,1]) {
    f.loft(iron,[
      [s*.108,.204,-.004,.024,.086],
      [s*.111,.145,-.008,.032,.094],
      [s*.109,.092,-.016,.026,.076],
      [s*.089,.053,.009,.019,.053]
    ],10,.6);
    f.pipe(bronze,.051,[[s*.126,.143,-.009],[s*.147,.143,-.009]],12);
    f.pipe(brass,.037,[[s*.141,.143,-.009],[s*.15,.143,-.009]],12);
    f.pipe(black,.029,[[s*.149,.143,-.009],[s*.154,.143,-.009]],10);
    f.pipe(gold,.016,[[s*.15,.143,-.009],[s*.157,.143,-.009]],6);
    // Recessed double oculars, encircled by cooling fins.
    const x=s*.053,y=.161;
    for (const [m,z,r,d] of [
      [leather,.115,.059,.048],[bronze,.13,.056,.034],
      [iron,.146,.053,.019],[brass,.154,.053,.008],
      [gold,.159,.048,.004],[black,.16,.044,.006],
      [crimson,.164,.039,.004],[iron,.166,.036,.004],
      [glass,.169,.032,.006]
    ]) f.band(m,z,r,d,y,x,.91,22);
    f.sweep(crimson,[[x,y,.17,.031,.026,.12],[x,y,.174,.025,.021,.29],
      [x,y,.179,.015,.012,.86],[x,y,.181,.006,.005]],18);
    f.pin(hot,x,y-.001,.181,.007,.007,.002,10);
    f.pin(amber,x-.013,y+.009,.178,.0027,.0024,.0018,7);
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      f.pin(steel,x+.050*Math.cos(a),y+.045*Math.sin(a),.158,.003,.003,.003,5);
    }
    // A plated brow casts an angled shadow over the upper lens.
    f.sweep(ebony,[
      [s*.006,.174,.16,.019,.024],[s*.047,.198,.158,.021,.03],
      [s*.101,.211,.13,.021,.021],[s*.117,.228,.081,.025,.021]
    ],8,.65);
    f.pipe(brass,.004,[[s*.011,.159,.177],[s*.058,.184,.177],[s*.098,.206,.142]],6);
    f.sweep(iron,[[s*.094,.105,.094,.026,.033],[s*.055,.063,.112,.03,.036],[s*.034,.034,.095,.021,.031]],7,.52);
    const line=[[s*.052,.051,.153],[s*.101,.027,.149],[s*.142,-.043,.103],[s*.154,-.065,.041],
      [s*.172,-.06,-.017],[s*.168,-.005,-.112],[s*.136,-.053,-.182]];
    f.pipe(black,.021,line,9);
    const tube=new T.CatmullRomCurve3(line.map(p=>new T.Vector3(...p)));
    for(let i=0;i<17;i++){
      const t=.015+.055*i;
      f.pipe(i===0||i===1||i===15?brass:iron,.0232,[tube.getPoint(t).toArray(),tube.getPoint(t+.017).toArray()],8);
    }
  }
  f.loft(ebony,[[0,.009,.084,.044,.044],[0,.066,.105,.067,.06],[0,.148,.121,.018,.03]],10,.67);
  f.pipe(brass,.005,[[0,.168,.165],[0,.113,.162],[0,.06,.178]],7);
  f.band(bronze,.149,.058,.052,.055);
  f.band(brass,.174,.060,.011,.055,0,1,20);
  f.band(black,.182,.051,.011,.055);
  for(let i=0;i<10;i++){
    const a=TAU*i/10;
    f.pin(steel,.054*Math.cos(a),.055+.054*Math.sin(a),.18,.0025,.0025,.002,6);
  }
  for(let i=-3;i<=3;i++) {
    const x=.012*i,h=Math.sqrt(.047**2-x*x);
    f.pipe(i%2?iron:steel,.0036,[[x,.055-h,.189],[x,.055+h,.189]],6);
  }
  // Flared iron casque, central comb and sharpened steam chimney.
  f.loft(ebony,[[0,.179,-.031,.137,.14,.32],[0,.213,-.018,.151,.168],
    [0,.264,-.017,.147,.164],[0,.309,-.019,.132,.142],[0,.352,-.018,.092,.103],
    [0,.366,-.018,.057,.063],[0,.376,-.018,.016,.016]],20);
  f.loft(iron,[[0,.211,.006,.165,.178,.3],[0,.221,.006,.168,.196],[0,.235,-.005,.152,.163]],20);
  f.loft(brass,[[0,.217,.006,.169,.196,.72],[0,.222,.006,.17,.197],[0,.226,.003,.166,.193]],20);
  f.pipe(gold,.009,[[0,.225,.166],[0,.29,.14],[0,.358,.074],[0,.378,-.017],[0,.348,-.12],[0,.246,-.177]],8);
  for(let i=0;i<14;i++){
    const a=TAU*i/14;
    f.pin(brass,.147*Math.sin(a),.25,-.017+.162*Math.cos(a),.005,.005,.005,6);
  }
  f.band(black,.151,.046,.012,.278,0,.99,12);
  insignia(f,0,.287,.163,.044);
  f.loft(brass,[[0,.351,-.016,.063],[0,.372,-.016,.061],[0,.389,-.016,.032],
    [0,.409,-.016,.036],[0,.414,-.016,.026],[0,.502,-.016,.003]],12);
  return f;
}

function cuirass(){
  const f=new Forge();
  f.loft(wool,[[0,-.148,-.023,.215,.143,.42],[0,.044,0,.176,.139],
    [0,.187,0,.169,.139],[0,.422,.004,.232,.156],[0,.538,-.003,.23,.123],
    [0,.58,0,.081,.095]],14,.77);
  for(const s of [-1,1]){
    // Split coat flaps stream backwards independently of the knees.
    f.loft(wool,[
      [s*.171,-.553,-.473,.146,.024,.38],[s*.151,-.274,-.253,.129,.042],
      [s*.148,-.088,-.137,.089,.086],[s*.14,.094,-.083,.045,.078]
    ],8,.61);
    f.pipe(silk,.009,[[s*.03,-.54,-.475],[s*.033,-.253,-.246],[s*.039,-.084,-.142]],6);
    f.loft(iron,[[s*.091,.264,.091,.064,.048,.62],[s*.107,.361,.109,.104,.064],
      [s*.103,.474,.091,.127,.074],[s*.109,.534,.067,.105,.051]],10,.59);
    f.pipe(brass,.0065,[[s*.004,.28,.152],[s*.165,.315,.165],[s*.212,.402,.143],[s*.188,.515,.124]],6);
    // Boiler tanks and caged red inspection lamps on the back.
    const x=s*.111;
    f.loft(iron,[[x,.116,-.163,.062],[x,.172,-.18,.085],[x,.493,-.18,.085],[x,.547,-.167,.07],[x,.631,-.169,.049]],12);
    for(const [y,m,r] of [[.177,bronze,.09],[.34,brass,.09],[.47,brass,.09],[.523,copper,.08],[.608,gold,.06]]) {
      f.pipe(m,r,[[x,y,-.18],[x,y+.023,-.18]],10);
    }
    f.pipe(crimson,.018,[[x,.207,-.263],[x,.307,-.263]],8);
    f.pipe(crimson,.018,[[x,.374,-.263],[x,.443,-.263]],8);
    f.pipe(copper,.017,[[x,.536,-.182],[s*.232,.578,-.132],[s*.227,.46,0]],8);
    f.pipe(hide,.022,[[s*.108,.543,.104],[s*.145,.421,.179],[s*.134,.321,.152],[s*.095,.085,.143]]);
    for(let j=0;j<4;j++)f.pin(gold,s*(.143-.016*j),.389-j*.07,.188-.007*j,.008,.008,.008,6);
    f.pin(hide,s*.177,.03,.105,.048,.066,.056,8,.46);
    f.pin(brass,s*.177,.048,.163,.009,.009,.008,6);
  }
  for(let j=0;j<3;j++){
    const y=.141+.055*j;
    f.loft(j%2?iron:ebony,[[0,y-.027,.062,.138,.082,.34],[0,y,.061,.147,.097],[0,y+.049,.059,.142,.089]],10,.6);
  }
  f.loft(leather,[[0,.014,0,.19,.153],[0,.056,0,.197,.166],[0,.112,0,.191,.154]],12,.62);
  f.pin(brass,0,.068,.158,.058,.047,.023,8,.36);
  f.pin(ebony,0,.067,.176,.044,.035,.01,8,.37);
  f.loft(silk,[[0,.475,.016,.148,.121],[0,.541,.021,.172,.148],[0,.583,.016,.153,.122],[0,.65,.01,.097,.103]],16);
  f.pin(bronze,0,.408,.173,.083,.089,.021,10);
  f.band(ebony,.19,.068,.012,.411);
  insignia(f,0,.426,.201,.064);
  return f;
}

function shoulder(){
  const f=new Forge();
  f.loft(wool,[[0,.038,0,.06],[0,-.041,0,.097],[0,-.235,0,.068],[0,-.299,0,.055]],10);
  f.loft(ebony,[[.022,-.096,0,.119,.14,.47],[.017,-.043,0,.127,.14],
    [.012,.019,0,.118,.133],[.009,.074,0,.09,.091],[.002,.103,0,.035,.04]],12);
  f.loft(brass,[[.025,-.094,0,.119,.14],[.025,-.082,0,.126,.144],[.019,-.068,0,.126,.143]],12);
  f.loft(silk,[[.014,-.175,0,.089,.101],[.011,-.153,0,.096,.109],[.008,-.116,0,.089,.104]],12);
  f.pipe(bronze,.018,[[.067,-.126,.046],[.058,-.281,.044]]);
  f.pipe(steel,.014,[[.061,-.153,-.057],[.044,-.292,-.051]]);
  f.pipe(iron,.063,[[.066,-.302,0],[-.068,-.302,0]],10);
  f.pipe(brass,.048,[[.063,-.302,0],[.081,-.302,0]],10);
  f.pipe(steel,.027,[[.079,-.302,0],[.089,-.302,0]],6);
  insignia(f,.024,-.012,.141,.045);
  return f;
}
function claw(){
  const f=new Forge();
  f.loft(iron,[[0,-.004,0,.047],[0,-.056,0,.081],[0,-.206,0,.056],[0,-.282,0,.044]],10);
  for(const s of [-1,1]){
    f.pipe(copper,.017,[[s*.061,-.04,.021],[s*.046,-.178,.017]]);
    f.pipe(steel,.012,[[s*.053,-.128,.018],[s*.042,-.25,.02]]);
  }
  for(const [y,r,m] of [[-.042,.084,brass],[-.146,.075,bronze],[-.232,.059,brass],[-.264,.058,gold]])
    f.pipe(m,r,[[0,y,0],[0,y-.018,0]],10);
  f.pin(ebony,0,-.325,0,.051,.074,.064,10,.72);
  for(let j=0;j<4;j++){
    const z=(j-1.5)*.033;
    f.sweep(brass,[[.023,-.347,z,.018],[.016,-.402,z*1.21,.016],[-.008,-.448,z*1.29,.012],[-.045,-.465,z*1.25,.002]],7,.73);
    f.pin(iron,.025,-.39,z*1.17,.019,.024,.017,6);
  }
  f.sweep(gold,[[0,-.303,.051,.022],[-.04,-.341,.089,.02],[-.084,-.398,.064,.003]],7);
  f.pipe(ebony,.034,[[.041,-.281,-.047],[.055,-.352,-.068],[.064,-.555,-.118]],7);
  f.sweep(steel,[[.059,-.328,-.049,.008,.044],[.075,-.462,-.083,.006,.039],[.042,-.604,-.067,.002,.002]],6);
  return f;
}
function thigh(){
  const f=new Forge();
  f.loft(wool,[[0,.046,0,.079],[0,-.071,0,.107],[0,-.234,-.012,.091],[0,-.381,0,.076],[0,-.443,0,.061]],10);
  f.pipe(hide,.109,[[0,-.186,0],[0,-.222,0]],10);
  f.pipe(iron,.1,[[0,-.266,0],[0,-.294,0]],10);
  f.pipe(brass,.016,[[.089,-.179,.023],[.068,-.415,.03]]);
  f.pipe(steel,.078,[[.078,-.435,0],[-.069,-.435,0]],10);
  f.pipe(brass,.052,[[.078,-.435,0],[.089,-.435,0]],10);
  return f;
}
function shin(){
  const f=new Forge();
  f.loft(iron,[[0,.028,0,.062],[0,-.072,0,.081],[0,-.146,-.017,.077],[0,-.31,0,.061],[0,-.398,0,.055]],10);
  f.pin(bronze,0,-.03,.067,.077,.097,.044,9,.68);
  f.pin(ebony,0,-.03,.083,.069,.089,.04,9,.63);
  for(const side of [-1,1]) {
    f.pipe(steel,.019,[[side*.066,-.055,.003],[side*.044,-.354,-.019]],8);
    f.pipe(copper,.024,[[side*.059,-.21,-.012],[side*.047,-.37,-.023]],8);
  }
  f.pin(leather,0,-.412,.033,.077,.071,.143,10,.72);
  f.pin(steel,0,-.439,.127,.081,.051,.092,10,.62);
  f.pin(black,0,-.475,.063,.083,.029,.154,10,.61);
  return f;
}

let library;
function parts(){
  if(!library){
    library=new Map();
    for(const part of [respirator,cuirass,shoulder,claw,thigh,shin]) {
      const mesh=part().mesh();
      mesh.castShadow=mesh.receiveShadow=true;
      library.set(part,mesh);
    }
  }
  return library;
}

export function createHunter(){
  const lib=parts(), group=new T.Group();
  group.name='Imperial tracker';
  function attach(parent,part,x,y,z,s=1){
    const mesh=lib.get(part).clone();
    parent.add(mesh);
    mesh.position.set(x,y,z);
    mesh.scale.x=s;
    return mesh;
  }
  const root=new T.Group();
  group.add(root);
  const torso=attach(root,cuirass,0,0,0), head=attach(torso,respirator,0,.592,.028);
  head.add(flare.clone());
  const limbs=[-1,1].map(s=>{
    const arm=attach(torso,shoulder,s*.257,.471,0,s),
          fore=attach(arm,claw,0,-.303,0),
          leg=attach(root,thigh,s*.112,0,0,s),
          foot=attach(leg,shin,0,-.435,0);
    return {s,arm,fore,leg,foot};
  });
  // Five local support points approximate the leather sole and the toe cap.
  // Preserve the airborne interval between strides while preventing the boots
  // from crossing the roof plane at foot strike.
  const shoe=new T.Matrix4(), support=[
    [-.474,-.089],[-.498,-.058],[-.504,.063],[-.498,.187],[-.475,.215]
  ];
  let phase=0,last=-1,air=0,reach=0,duck=0;
  function update(t,speed=0,airborne=false,grabbing=false,lowBeam=false){
    const dt=last<0||t<last?1/60:Math.min(.1,t-last);
    if(last<0) phase=t*8;
    last=t;
    const run=Math.min(1,Math.abs(speed)*.14);
    phase+=dt*(6+Math.min(12,Math.abs(speed))*.62)*run;
    air=T.MathUtils.damp(air,airborne?1:0,16,dt);
    reach=T.MathUtils.damp(reach,grabbing?1:0,grabbing?14:7,dt);
    duck=T.MathUtils.damp(duck,lowBeam&&!grabbing?1:0,lowBeam?55:14,dt);
    const a=Math.sin(phase),b=Math.cos(phase),w=run*(1-air)*(1-reach)*(1-duck);
    root.position.set(.023*b*w,.936-.023*w+.022*Math.cos(2*phase)*w-.012*reach+.005*Math.sin(t*4)-.597*duck,.092*reach-.27*duck);
    torso.rotation.set(.049+.247*w+.154*air+.295*reach+1.23*duck,.272*w*a-.137*reach,.071*w*b);
    head.rotation.set(-torso.rotation.x+.027*b+.079*reach+.29*duck,-torso.rotation.y*.83,-torso.rotation.z*.72);
    for(const {s,arm,fore,leg,foot} of limbs) {
      const stride=a*s*w;
      const lift=Math.max(0,b*s);
      leg.rotation.set(-.061+stride*.79-w*.281+air*(s*.784-.43)-reach*(.275+.333*s)-1.41*duck,s*.08,s*.053);
      foot.rotation.set(.088+w*(.377+lift*1.131)+.913*air+.45*reach+2.76*duck,0,0);
      arm.rotation.set(.11-stride*.83+.126*w-air*(.18+s*.53)-reach*(1.33+.077*s)-.813*duck,s*(.04-.128*w-.279*reach),s*(.178+.11*w+.51*air+.073*reach));
      fore.rotation.set(-.29-.87*w+.12*stride-.51*air-.057*reach-1.95*duck,0,-.164-.14*w-.18*reach);
      if(air<.8){
        leg.updateMatrix();foot.updateMatrix();
        const m=shoe.multiplyMatrices(leg.matrix,foot.matrix).elements;
        for(const [y,z] of support) root.position.y=Math.max(root.position.y,-m[13]-m[5]*y-m[9]*z);
      }
    }
  }
  update(0);
  last=-1;
  return {group,update};
}
