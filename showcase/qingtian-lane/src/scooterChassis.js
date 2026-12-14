import * as THREE from 'three';

// Bearings are on X, travel is +Z. The right-hand silencer faces -X.
// A single material and shape cache serves all nine parked scooters.
const cache=new WeakMap();
const pi=Math.PI, tau=pi*2, sides=[-1,1];

function chassisParts(lib){
  const {mat,paint}=lib;
  const rubber=mat(0x191b20,.66,.04), graphite=mat(0x32343a,.41,.27);
  const steel=mat(0x9ea6ac,.31,.59),chrome=mat(0xd7dfdf,.17,.86);
  const enamel=mat(0x21242a,.277,.41), gap=mat(0x0d0f14,.77,.02);
  const alloy=mat(0x747980,.32,.53), casting=mat(0x52565d,.47,.39);
  const hardware=mat(0xb1a381,.34,.64);
  const calipers=[mat(0x9e3026,.32,.42),mat(0x977544,.35,.54),graphite];
  steel.userData.scooterReflect=1.65;
  chrome.userData.scooterReflect=2.2;
  alloy.userData.scooterReflect=1.45;
  enamel.userData.scooterReflect=1.2;

  // UV s follows the circumference, t goes from one bead to the other.
  // Darkened grooves also modulate the surface normals as the viewer moves.
  const map=paint(2048,384,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,0,h);
    for(const [t,v] of [[0,'#16181b'],[.12,'#27282a'],[.29,'#1f2023'],[.5,'#313237'],
      [.71,'#202125'],[.88,'#25272a'],[1,'#141519']])grad.addColorStop(t,v);
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    let seed=3787;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<56000;i++){
      c.fillStyle=i%3===0?'#cbd4d022':'#0b0f1843';
      c.fillRect(w*random(),h*random(),1+3*random(),1+2*random());
    }
    const pitch=w/24;
    const groove=(draw,d)=>{
      c.save();
      c.translate(-1,1);c.beginPath();draw();c.lineWidth=d+1;c.strokeStyle='#54555a';c.stroke();
      c.translate(1,-1);c.beginPath();draw();c.lineWidth=d;c.strokeStyle='#0c0d11';c.stroke();
      c.restore();
    };
    for(const f of sides){
      c.save();c.translate(0,h/2);c.scale(1,f);
      for(const y of [133,164,174]){
        c.fillStyle='#3c3d43';c.fillRect(0,y,w,1.4);c.fillStyle='#121315';c.fillRect(0,y+2,w,1.6);
      }
      for(let j=-1;j<=24;j++){
        c.save();c.translate(pitch*(j+(f>0?.5:0)),0);
        groove(()=>{c.moveTo(-17,11);c.bezierCurveTo(12,23,31,36,33,61);c.lineTo(44,98)},8);
        groove(()=>{c.moveTo(-16,53);c.quadraticCurveTo(6,61,11,84)},4.4);
        if(j%2===0)groove(()=>{c.moveTo(-16,83);c.lineTo(12,85);c.lineTo(36,113)},4.2);
        c.restore();
      }
      c.font='bold 15px sans-serif';c.fillStyle='#0e1114';
      for(let j=0;j<4;j++){
        c.fillText('90 / 90 – 10      50 J       TUBELESS',22+j*w/4,155);
        c.fillText('ROTATION  ▸ ▸',323+j*w/4,155);
      }
      c.restore();
    }
    groove(()=>{c.moveTo(0,h/2);c.lineTo(w,h/2)},5);
  });
  map.wrapS=THREE.RepeatWrapping;
  // Bake the opposing groove edges into a tangent-space normal texture once.
  // This also keeps the grooves stable when filtering a shrinking tire.
  const W=2048,H=384, gray=map.image.getContext('2d').getImageData(0,0,W,H).data;
  const texels=new Uint8Array(W*H*4);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=(y*W+x)*4, k=((H-1-y)*W+x)*4;
    const dx=(gray[i+(x? -4:4*W-4)]-gray[i+(x<W-1?4:4-4*W)])*.021;
    const dy=(gray[i+(y<H-1?4*W:0)]-gray[i-(y?4*W:0)])*.021;
    const s=127.5/Math.sqrt(1+dx*dx+dy*dy);
    texels[k]=Math.round(127.5+dx*s);
    texels[k+1]=Math.round(127.5+dy*s);
    texels[k+2]=Math.round(127.5+s);
    texels[k+3]=255;
  }
  const normalMap=new THREE.DataTexture(texels,W,H);
  normalMap.wrapS=THREE.RepeatWrapping;
  normalMap.generateMipmaps=true;
  normalMap.magFilter=THREE.LinearFilter;
  normalMap.minFilter=THREE.LinearMipmapLinearFilter;
  normalMap.anisotropy=4;
  normalMap.needsUpdate=true;
  const tire=new THREE.MeshStandardMaterial({map,normalMap,roughness:.435,metalness:.04});
  tire.color.multiplyScalar(1.23);
  tire.userData.scooterReflect=1.31;

  function lathed(profile,n) {
    return new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),n).rotateZ(-pi/2);
  }
  // Flatten the loaded portion of each contact patch by 2.5 mm.
  const tireGeo=lathed([[.132,-.033],[.145,-.041],[.166,-.048],[.181,-.051],
    [.196,-.049],[.208,-.042],[.218,-.03],[.223,-.016],[.225,0],[.223,.016],
    [.218,.03],[.208,.042],[.196,.049],[.181,.051],[.166,.048],[.145,.041],[.132,.033]],48);
  const v=tireGeo.attributes.position;
  for(let i=0;i<v.count;i++)v.setY(i,Math.max(-.2225,v.getY(i)));
  const rimGeo=lathed([[.126,-.034],[.129,-.04],[.139,-.039],[.14,-.034],[.131,-.03],
    [.131,.03],[.14,.034],[.139,.039],[.129,.04],[.126,.034],[.119,.02],[.118,-.02],[.126,-.034]],36);

  // The carrier spokes and rotor cutouts are real silhouettes, not a solid disk.
  const rotor=new THREE.Shape();
  for(let j=0;j<=84;j++){
    const a=j*tau/84,r=.098+.003*Math.cos(14*a);
    rotor[j?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);
  }
  function hole(x,y,r,n) {
    const h=new THREE.Path();
    for(let i=0;i<=n;i++){
      const t=tau*i/n;h[i?'lineTo':'moveTo'](x+r*Math.cos(t),y-r*Math.sin(t));
    }
    rotor.holes.push(h);
  }
  hole(0,0,.033,24);
  for(let i=0;i<7;i++){
    const a=i*tau/7;
    hole(.057*Math.cos(a),.057*Math.sin(a),.016,9);
    for(let j=0;j<4;j++){
      const r=.082+.003*j, t=a+j*.144;
      hole(r*Math.cos(t),r*Math.sin(t),.0024,5);
    }
  }
  const rotorGeo=new THREE.ExtrudeGeometry(rotor,{depth:.0038,bevelEnabled:false}).rotateY(pi/2);
  const bevels=new Map();
  // Cross sections for tapered castings are drawn in (Z,Y), extruded along X.
  function die(points,thickness,r=.002){
    const k=[...points,thickness,r].join();
    if(!bevels.has(k)){
      const outline=new THREE.Shape(points.map(p=>new THREE.Vector2(p[0],p[1])));
      const geo=new THREE.ExtrudeGeometry(outline,{depth:thickness-2*r,bevelEnabled:true,
        bevelThickness:r,bevelSize:r,bevelSegments:1,curveSegments:3});
      geo.translate(0,0,r-thickness/2).rotateY(-pi/2);
      bevels.set(k,geo);
    }
    return bevels.get(k);
  }
  return {rubber,graphite,steel,chrome,enamel,gap,alloy,casting,hardware,calipers,
    tire,tireGeo,rimGeo,rotorGeo,die};
}

export function chassis(g,lib,kind) {
  if(!cache.has(lib))cache.set(lib,chassisParts(lib));
  const {mat,group,mesh,box,ring,cyl,rod,tube,lathe,contact}=lib;
  const {rubber,graphite,steel,chrome,enamel,gap,alloy,casting,hardware,calipers,
    tire,tireGeo,rimGeo,rotorGeo,die}=cache.get(lib);
  const Y=.2225,front=.647,rear=-.552;
  const version=Math.abs(Math.floor(kind||0))%3;
  const wheelCoat=[enamel,casting,graphite][version];
  function axle(p,m,x,y,z,r,w,n=12){
    return cyl(p,m,x,y,z,r,w,1,n).rotation.z=-pi/2;
  }
  function band(p,m,x,y,z,r,width,n=28){
    ring(p,m,x,y,z,r,width,n,5).rotation.y=pi/2;
  }
  function bolt(p,x,y,z,r=.006,m=steel){
    axle(p,m,x,y,z,r,.0065,6);
  }
  function wheel(z,isFront){
    const p=group(g,0,Y,z);
    mesh(p,tireGeo,tire,0,0,0,isFront?.946:1.045,1,1);
    mesh(p,rimGeo,wheelCoat);
    for(const f of sides){
      band(p,version===1?steel:alloy,f*.039,0,0,.135,.0024,32);
      band(p,rubber,f*.046,0,0,.153,.0012,32);
    }
    rod(p,rubber,[-.008,-.085,.091],[-.026,-.065,.07],.004,7);
    rod(p,steel,[-.026,-.065,.07],[-.034,-.059,.067],.0035,7);
    const n=[5,6,5][version],sweep=version===0?.006:.016;
    const spoke=die([[-.012,.029],[.013,.029],[.013+sweep,.087],[.022+sweep,.12],
      [.002+sweep,.122],[-.01+sweep,.091]],.027,.0025);
    for(let k=0;k<n;k++){
      const carrier=group(p);
      carrier.rotation.x=tau*k/n+(isFront?.12:-.54);
      mesh(carrier,spoke,wheelCoat);
      if(version===1){
        const face=die([[-.004,.039],[.004,.039],[.011+sweep,.119],[.001+sweep,.121]],.004,.001);
        for(const f of sides)mesh(carrier,face,alloy,f*.014);
      }
      if(version!==1){
        const arm=die([[.006,.054],[.009,.082],[-.01,.121],[-.024,.12]],.018,.002);
        mesh(carrier,arm,version===2?alloy:wheelCoat);
      }
    }
    axle(p,wheelCoat,0,0,0,isFront?.041:.066,.078,24);
    axle(p,alloy,0,0,0,.029,.109,16);
    axle(p,steel,0,0,0,.012,.197,12);
    if(isFront){
      // Some of these cast wheels use a right-hand brake carrier.
      if(version!==2)p.scale.x=-1;
      mesh(p,rotorGeo,steel,.05,0,0);
      axle(p,casting,.041,0,0,.049,.017,20);
      for(let j=0;j<5;j++){
        const a=j*tau/5+.28;
        bolt(p,.055,.042*Math.cos(a),.042*Math.sin(a),.005,chrome);
      }
      // Piston casting, narrow pads and the hydraulic hose behind the fork leg.
      const brake=group(p,.052,.059,-.064);
      brake.rotation.x=.667;
      const castingGeo=die([[-.038,-.01],[-.022,-.024],[.021,-.024],[.038,-.014],
        [.038,.012],[.026,.023],[-.023,.023],[-.038,.012]],.041,.004);
      mesh(brake,castingGeo,calipers[version]);
      for(const z of [-.015,.015]){
        axle(brake,calipers[version],.02,.001,z,.014,.009,12);
        bolt(brake,.026,.001,z,.004,hardware);
      }
      for(const y of [.007,.011,.015])box(brake,steel,.024,y,0,.002,.0015,.043);
      rod(p,casting,[.063,.039,-.057],[.081,.074,-.034],.011,6);
      tube(p,rubber,[[.059,.074,-.084],[.086,.097,-.123],[.097,.203,-.103],[.083,.34,-.139]],.0048,11);
    }
    contact(g,0,0,z,.269,.39);
    contact(g,0,0,z,.143,.173);
  }
  wheel(front,true); wheel(rear,false);
  contact(g,0,0,-.03,.967,2.055);

  // Telescoping fork with gaiters and cast axle clamps.
  for(const f of sides){
    const leg=group(g,f*.084,Y,front);
    leg.rotation.x=-.446;
    cyl(leg,enamel,0,.095,0,.021,.219,.94,12);
    cyl(leg,chrome,0,.282,0,.014,.197,1,12);
    cyl(leg,alloy,0,.199,0,.023,.019,1,12);
    cyl(leg,rubber,0,.216,0,.024,.017,.87,12);
    cyl(leg,casting,0,.036,0,.022,.012,1,12);
    cyl(leg,chrome,0,.185,0,.021,.003,1,12);
    const boot=[];
    for(let i=0;i<7;i++)boot.push([.018,.231+.016*i],[.022,.236+.016*i],[.022,.24+.016*i]);
    lathe(leg,rubber,0,0,0,boot,10);
    axle(leg,enamel,0,0,0,.021,.039,12);
    axle(leg,alloy,f*.02,0,0,.014,.006,12);
    bolt(leg,f*.025,0,0,.011,chrome);
    axle(leg,gap,f*.029,0,0,.004,.002,8);
    box(leg,steel,0,.154,-.022,.023,.034,.012);
    bolt(leg,f*.013,.154,-.023,.005);
  }
  rod(g,graphite,[-.092,.541,.497],[.092,.541,.497],.024,10);

  // The rear dampers lean forward under the seat, with a continuous helical
  // spring between the upper and lower seats. Both ends meet real pivots.
  function spring(p,m,y0,y1,radius,coils,wire){
    const points=[],n=coils*10;
    for(let i=0;i<=n;i++){
      const t=i/n,angle=tau*t*coils;
      points.push([radius*Math.cos(angle),y0+t*(y1-y0),radius*Math.sin(angle)]);
    }
    tube(p,m,points,wire,n,5);
  }
  for(const f of sides){
    const strut=group(g,f*.109,.243,-.566);
    strut.rotation.x=.204;
    const coil=version===2?mat(0x80332b,.31,.43):enamel;
    axle(strut,alloy,0,0,0,.021,.062,12);
    bolt(strut,f*.033,0,0,.012,hardware);
    cyl(strut,casting,0,.069,0,.017,.135,1,10);
    cyl(strut,chrome,0,.204,0,.009,.166,1,10);
    for(const y of [.087,.239]){
      cyl(strut,steel,0,y,0,.031,.009,1,12);
      cyl(strut,graphite,0,y+.009,0,.03,.009,1,12);
    }
    spring(strut,coil,.095,.24,.025,9,.0048);
    cyl(strut,rubber,0,.264,0,.023,.04,.71,12);
    axle(strut,alloy,0,.294,0,.018,.044,10);
    bolt(strut,f*.023,.294,0,.011);
  }
  // Compact engine block and cooling shroud between the floor and swingarm.
  const motor=group(g,0,.219,-.242);
  axle(motor,casting,0,0,0,.112,.264,20);
  axle(motor,graphite,-.135,0,0,.094,.031,18);
  axle(motor,gap,-.153,0,0,.077,.008,18);
  band(motor,alloy,-.16,0,0,.077,.004,20);
  for(let j=0;j<12;j++){
    const fin=group(motor);fin.rotation.x=tau*j/12;
    box(fin,graphite,-.162,.046,.003,.009,.069,.007).rotation.x=.219;
  }
  axle(motor,graphite,-.161,0,0,.03,.018,14);
  for(let j=0;j<5;j++)box(motor,alloy,0,-.009,.061+.014*j,.165,.114,.006);
  box(motor,graphite,0,-.013,.119,.139,.104,.069);
  const arm=die([[-.07,-.011],[-.023,-.045],[.152,-.037],[.328,-.075],[.367,-.039],
    [.334,.046],[.279,.077],[.214,.052],[.032,.039],[-.04,.047]],.021,.006);
  mesh(g,arm,casting,-.079,Y,rear);
  rod(g,steel,[-.09,.249,-.558],[-.102,.272,-.279],.01,7);
  axle(g,alloy,-.086,Y,rear,.033,.042,16);
  bolt(g,-.112,Y,rear,.015,hardware);

  // Left-side CVT with two intersecting belt-pulley housings, a kick lever,
  // a raised rib, and a separate black intake box just above the back wheel.
  const cvt=group(g,.119,.222,-.395);
  const belt=die([[-.247,-.024],[-.223,-.068],[-.179,-.084],[-.052,-.078],
    [.073,-.092],[.161,-.093],[.217,-.074],[.239,-.034],[.237,.014],
    [.206,.061],[.159,.091],[.101,.096],[-.069,.071],[-.172,.079],
    [-.217,.061],[-.244,.025]],.092,.009);
  mesh(cvt,belt,graphite);
  mesh(cvt,belt,casting,-.025,0,0).scale.set(.65,1.065,1.034);
  axle(cvt,graphite,.044,0,-.157,.082,.036,24);
  axle(cvt,casting,.062,0,-.157,.076,.009,22);
  mesh(cvt,die([[-.237,-.029],[-.156,-.024],[-.111,-.013],[-.103,.008],[-.115,.021],[-.236,.024]],.012,.003),
    graphite,.066,0,0);
  rod(cvt,casting,[.047,.046,-.131],[.047,-.011,.188],.006,5,.68);
  for(const [y,z] of [[-.054,-.207],[.061,-.17],[.076,.08],[.064,.191],
    [-.064,.194],[-.081,.099],[-.061,-.05]])bolt(cvt,.048,y,z,.0056,alloy);
  const filter=die([[-.212,-.035],[-.201,.013],[-.166,.059],[-.067,.068],
    [.124,.04],[.159,.016],[.138,-.05],[-.138,-.048]],.065,.008);
  mesh(cvt,filter,graphite,-.008,.154,-.028);
  mesh(cvt,filter,enamel,.027,.154,-.028).scale.set(.29,.95,.982);
  for(const [y,z] of [[.127,-.211],[.192,-.151],[.171,.093],[.126,.059]])
    bolt(cvt,.038,y,z,.0064,gap);
  rod(cvt,casting,[.039,.14,-.208],[.039,.155,.062],.005,5,.32);
  tube(cvt,rubber,[[0,.15,.093],[.011,.129,.19],[.016,.071,.233],[.009,.037,.254]],.035,9,8);
  for(let j=0;j<7;j++)cyl(cvt,graphite,.011,.045+.012*j,.246-.007*j,.038,.007,1,10).rotation.x=-.5;
  axle(cvt,steel,.052,-.044,-.028,.016,.029,10);
  rod(cvt,enamel,[.066,-.044,-.028],[.087,.129,.06],.009,7);
  rod(cvt,alloy,[.087,.129,.06],[.092,.135,.122],.01,7);
  rod(cvt,rubber,[.092,.135,.085],[.092,.135,.158],.013,8);

  // A slightly heat-stained downpipe, rolled silencer seams, recessed outlet
  // and a vented double-wall guard follow the upward angle of the pipe.
  const bronze=mat(0x685145,.48,.54);
  tube(g,bronze,[[-.078,.177,-.132],[-.107,.127,-.157],[-.147,.098,-.208],
    [-.177,.109,-.263],[-.187,.148,-.337],[-.187,.173,-.39]],.022,14,9);
  for(const z of [-.477,-.617]){
    rod(g,casting,[-.082,.243,z],[-.183,.235,z],.016,7);
  }
  const exhaust=group(g,-.187,.139,-.319);
  exhaust.rotation.x=-1.244;
  lathe(exhaust,enamel,0,0,0,[[.02,0],[.029,.009],[.05,.041],[.065,.086],
    [.069,.113],[.071,.388],[.069,.412],[.057,.439],[.028,.442]],22);
  for(const y of [.096,.113,.391,.403]){
    cyl(exhaust,alloy,0,y,0,.071,.006,1,20,true);
  }
  cyl(exhaust,casting,0,.44,0,.058,.012,.93,20);
  cyl(exhaust,gap,0,.449,0,.041,.006,1,18);
  const tip=group(exhaust,0,.451,0);
  tip.rotation.x=-.32;
  lathe(tip,alloy,0,0,0,[[.022,-.003],[.021,.024],[.019,.026],[.016,.026],[.015,.019]],18);
  cyl(tip,gap,0,.012,0,.016,.009,1,18);
  for(let i=0;i<3;i++){
    const a=tau*i/3;
    cyl(exhaust,alloy,.048*Math.cos(a),.448,.048*Math.sin(a),.004,.006,1,6);
  }
  const guard=die([[-.03,.033],[-.048,.071],[-.055,.115],[-.059,.283],[-.054,.382],
    [-.049,.397],[-.037,.413],[-.019,.419],[.018,.418],[.034,.412],[.05,.396],
    [.058,.377],[.067,.288],[.063,.183],[.05,.1],[.016,.032],[-.008,.028]],.021,.006);
  mesh(exhaust,guard,version===2?casting:alloy,-.066,0,0);
  const raised=die([[-.036,.067],[-.045,.303],[-.03,.377],[.032,.363],
    [.043,.271],[.023,.112],[.007,.077]],.015,.004);
  mesh(exhaust,raised,graphite,-.077,0,0);
  tube(exhaust,steel,[[-.078,.089,.044],[-.078,.187,.059],[-.078,.286,.063],
    [-.078,.372,.054],[-.078,.401,.038]],.0025,14);
  for(let j=0;j<3;j++){
    const z=-.024+.018*j,y=.119+.014*j;
    const vent=die([[z,y],[z+.011,y+.031],[z+.011,.327],[z,.339]],.006,.0014);
    mesh(exhaust,vent,gap,-.085,0,0);
    rod(exhaust,alloy,[-.087,y+.034,z+.012],[-.087,.321,z+.012],.0018,4);
  }
  for(const y of [.088,.369]){
    axle(exhaust,gap,-.084,y,-.008,.012,.006);
    bolt(exhaust,-.088,y,-.008,.007,chrome);
    bolt(exhaust,-.092,y,-.008,.0032,gap);
  }

  // Loaded centre stand, lift pedal, return spring and the folded side stand.
  axle(g,casting,0,.148,-.22,.019,.226,12);
  for(const f of sides){
    rod(g,enamel,[f*.104,.151,-.22],[f*.138,.013,-.259],.013,8,.82);
    bolt(g,f*.115,.148,-.22,.011,chrome);
    box(g,graphite,f*.138,.006,-.26,.051,.012,.062);
    contact(g,f*.138,0,-.26,.14,.177);
  }
  rod(g,enamel,[-.124,.061,-.245],[.124,.061,-.245],.01);
  tube(g,enamel,[[.137,.012,-.26],[.17,.021,-.275],[.202,.064,-.317],[.227,.063,-.348]],.01,8);
  box(g,casting,.23,.065,-.345,.047,.013,.072).rotation.z=-.241;
  const returnSpring=group(g,.111,.046,-.24);
  returnSpring.rotation.x=.837;
  rod(returnSpring,steel,[0,0,0],[0,.154,0],.003,5);
  spring(returnSpring,alloy,.019,.121,.007,9,.0018);
  rod(g,enamel,[.144,.153,-.064],[.158,.108,-.244],.009);
  bolt(g,.152,.15,-.066,.009,hardware);
}
