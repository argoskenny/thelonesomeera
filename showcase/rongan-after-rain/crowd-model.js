import * as THREE from 'three';

// One shared photographic wardrobe and face atlas, twelve portraits from the same studio setup.
// Body measurements are in metres. Joint numbering is shared by geometry and the gait shader.
const STYLES = [
  // Portrait, garment, shirt, trousers, bottom cut, accessory.
  [0,0,'#343940','#272b30',0,'pack'], [4,4,'#be937e','#2c3545',0,'tote'],
  [1,3,'#7893a0','#55514a',1,''], [7,4,'#a87f8c','#544e4b',1,''],
  [2,2,'#ded8c6','#3b4c67',2,'pack'], [5,3,'#8b9072','#353c43',0,''],
  [8,0,'#d8ab4b','#435b69',2,''], [9,2,'#d4a4a0','#717f96',3,''],
  [3,1,'#899a9f','#606052',1,'cap'], [6,0,'#e1dbd3','#485465',3,'pack'],
  [10,5,'#596970','#3e4145',1,''], [11,4,'#aa6551','#504035',0,'tote'],
  [4,2,'#a7bbc0','#62778a',0,''], [0,1,'#627567','#333a37',2,''],
  [3,3,'#c8c1aa','#6c6860',1,''], [5,4,'#9a786e','#4b4944',3,'tote'],
  [6,5,'#7f9aaa','#344059',2,''], [2,0,'#92725b','#424353',0,'pack'],
  [8,2,'#a5b4ae','#455c70',2,'cap'], [9,0,'#b692ae','#596d82',2,'pack'],
  [1,1,'#545e78','#706651',1,''], [10,3,'#b7aba0','#4c5154',0,''],
  [7,3,'#9b82a0','#5e5a58',1,''], [11,2,'#b4afb0','#4e536c',0,'tote'],
  [4,5,'#6e897e','#534c42',1,'pack'], [0,5,'#9b856d','#242c34',0,''],
  [1,0,'#8a5150','#4c5357',2,'cap'], [6,2,'#ddd2ac','#43566d',3,''],
  [3,4,'#766d67','#5b5a50',1,''], [5,0,'#d3bab1','#57595f',3,''],
  [2,1,'#c7cdd2','#363b48',0,''], [7,5,'#ab787b','#5c6062',1,'tote'],
  // Cooks, drink sellers, stall owners and shop attendants.
  [10,7,'#d6b49a','#45494b',0,'cap'], [11,6,'#a25848','#374047',1,''],
  [1,7,'#608d7e','#4f5047',1,''], [5,6,'#c3a484','#484a45',0,'cap'],
  [3,7,'#a9b9be','#4c4f49',1,''], [4,6,'#a7b4b0','#394554',0,''],
  [0,7,'#a18b72','#575249',1,'cap'], [7,6,'#9b6d70','#4e4e4b',1,''],
  [11,7,'#c4b598','#394556',0,'cap'], [1,3,'#8c9691','#4d4d46',1,''],
  [5,4,'#ae8c7b','#4a4752',1,''], [10,1,'#6c807c','#5c564b',0,''],
];

export const lookCount = STYLES.length;
export const visitorLooks = 32;
const tau = Math.PI * 2;
const unit = '#ffffff';
const skinShades = ['#b5866d','#aa7a61','#c09078','#b69279','#cb9983','#bd927a',
  '#c79a82','#c39783','#c89a7d','#c69479','#a8755b','#bc8973'];
const hairShades = ['#242020','#2d2726','#242120','#aaa39a','#272022','#2b2425',
  '#292324','#b1a9a6','#282220','#2c2221','#4b413f','#302828'];
const heights = [1.77,1.70,1.69,1.65,1.64,1.57,1.61,1.54,1.25,1.21,1.68,1.59];

export function buildPerson(look, distant = false) {
  const [face,shirt,shirtColor,pants,cut,accessory] = STYLES[look];
  const skin = skinShades[face], hair = hairShades[face];
  const feminine = [4,5,6,7,9,11].includes(face);
  const child = face === 8 || face === 9;
  const stocky = [1,5,10,11].includes(face);
  const width = (feminine ? .91 : 1) * (stocky ? 1.09 : 1);
  const px=[], coordinates=[], palette=[], textureKind=[], profileCoords=[], joints=[], triangles=[];
  const tColor = new THREE.Color();
  function surface(rows, settings = {}) {
    const { sides:fullSides=12, cx=0, cz=0, joint=0, color=unit, image=0, uv=()=>[.5,.5],
      start=-Math.PI, end=Math.PI, shape, sideUV } = settings;
    const sides = distant ? Math.max(4,Math.ceil(fullSides*.42)) : fullSides;
    if(distant && rows.length>5) rows=rows.filter((_,index)=>index===0 || index===rows.length-1 || index%2===1);
    const offset = px.length / 3;
    const bareSkin = image===0 && color===skin;
    tColor.set(color);
    for (let h=0;h<rows.length;h++) {
      const [y,rx,rz,ox=0,oz=0] = rows[h];
      for (let j=0;j<=sides;j++) {
        const theta = start+(end-start)*j/sides;
        const x0 = Math.sin(theta)*rx;
        let x=cx+x0+ox, z=cz+Math.cos(theta)*rz+oz;
        if (shape) [x,z]=shape(x,z,y,theta);
        px.push(x,y,z); palette.push(tColor.r,tColor.g,tColor.b);
        coordinates.push(...(bareSkin ? atlas(face,.68+.04*Math.sin(theta),.59+.04*Math.sin(y*38+theta*.2)) : uv(x,y,z,theta,h)));
        profileCoords.push(...(sideUV ? sideUV(x,y,z,theta) : [0,0,0]));
        textureKind.push(bareSkin ? 4 : image); joints.push(joint);
        if (h && j) {
          const a=offset+(h-1)*(sides+1)+j-1, b=a+sides+1;
          triangles.push(a,a+1,b,a+1,b+1,b);
        }
      }
    }
  }
  const atlas=(cell,u,v)=>[(cell%4 + Math.max(.006,Math.min(.994,u)))/4,(2-Math.floor(cell/4)+1-Math.max(.006,Math.min(.994,v)))/3];
  const clothUV = (cell,u,v)=>atlas(cell,u,v);
  function oval(cx,cy,cz,rx,ry,rz,color,joint=0,sides=10) {
    const rings=[];
    for (let i=0;i<=6;i++) {
      const lat=i/6*Math.PI-Math.PI*.5, c=Math.max(.001,Math.cos(lat));
      rings.push([cy+Math.sin(lat)*ry,rx*c,rz*c]);
    }
    surface(rings,{cx,cz,joint,color,sides});
  }

  for (const sign of [-1,1]) {
    const hip=sign*.102*width, upper = sign<0?1:3, lower=upper+1;
    const track=(x,y)=>clothUV(cut+8,sign<0?.345+(x-hip)*1.4:.659+(x-hip)*1.4,.05+(1-y)/.935*.86);
    const thigh=[
      [.425,.065,.074], [.47,.075,.080], [.55,.078,.086],
      [.69,.092,.108], [.795,.095,.108], [.844,.085,.099], [.895,.051,.068],
    ];
    const legCloth={cx:hip,cz:0,color:pants,image:2,uv:track,sides:12};
    if (cut===2 || cut===3) {
      surface([[.405,.052,.055],[.455,.063,.064],[.55,.068,.073],[.67,.070,.080],[.82,.075,.082]],
        {cx:hip,color:skin,joint:upper});
      if (cut===2) surface([[.49,.087,.091],[.502,.089,.092],...thigh.slice(3)],{...legCloth,joint:upper});
    } else surface(thigh,{...legCloth,joint:upper});
    const bare = cut===2 || cut===3;
    surface([[.102,bare?.036:.066,bare?.044:.072],[.118,bare?.040:.067,bare?.045:.074],
      [.19,bare?.040:.068,bare?.045:.069],[.31,bare?.059:.075,bare?.065:.079],
      [.39,bare?.063:.070,bare?.066:.076],[.455,bare?.061:.073,bare?.065:.078],
      [.484,bare?.059:.074,bare?.064:.077]],
    {...legCloth,color:bare?skin:pants,image:bare?0:2,joint:lower});
    const shoes = look%4===0 ? '#c6c0ac' : look%4===1 ? '#6c655b' : '#404044';
    surface([[.014,.058,.129,0,.043],[.027,.064,.14,0,.044],[.04,.065,.137,0,.046]],
      {cx:hip,joint:lower,color:'#b7b1a6'});
    surface([[.034,.063,.137,0,.046],[.061,.063,.132,0,.041],[.074,.060,.121,0,.037],
      [.088,.052,.105,0,.029],[.109,.047,.062,0,.0],[.139,.041,.048]],
      {cx:hip,joint:lower,color:shoes});
    if(!distant && look%4!==1) for (let lace=0;lace<3;lace++) {
      const y=.091+lace*.008, z=.116-lace*.024;
      oval(hip,y,z,.036-lace*.002,.003,.005,look%4===0?'#dfd8c6':'#777471',lower,8);
    }
  }
  if(cut!==3) surface([[.822,.063*width,.085],[.842,.138*width,.101],[.869,.170*width,.114],[.91,.159*width,.11]],
    {image:2,color:pants,sides:16,uv:(x,y)=>clothUV(cut+8,.5+x*1.3,.10+(.91-y)*.84)});
  if (cut===3) {
    surface([[.49,.253*width,.178],[.515,.25*width,.176],[.72,.235*width,.167],[.90,.21*width,.154],[.96,.163*width,.126]],
      {image:2,color:pants,uv:(x,y)=>clothUV(11,.5+x*1.45,.08+(.96-y)*1.86),sides:18});
  }
  const torsoRows=[[.845,.215,.149],[.858,.217,.152],[.93,.207,.147],[1.002,.164,.13],
    [1.10,stocky?.181:.155,stocky?.151:.123],[1.20,.182,.137],[1.30,.202,.139],
    [1.38,.209,.120],[1.423,.179,.098],[1.458,.067,.063]];
  const clothMap=(x,y,z,a)=>clothUV(shirt,Math.cos(a)>0?.5+x/(width*.66):.53+x/(width*.96),.04+(1.45-y)/.61*.84);
  surface(torsoRows.map(([y,rx,rz])=>[y,rx*width,rz]),{sides:18,image:2,color:shirtColor,uv:clothMap});
  if (shirt===6 || shirt===7) {
    const apronColor = shirtColor;
    surface([[.666,.184*width,.055,0,.106],[.78,.188*width,.055,0,.105],
      [.85,.182*width,.060,0,.106],[.945,.171*width,.058,0,.102]],
      {sides:14,color:apronColor,image:2,uv:(x,y)=>clothUV(shirt,.50+x*1.35,.86-(y-.67)*.55)});
  }
  surface([[1.408,.075,.07],[1.442,.071,.067],[1.486,.056,.055],[1.55,.06,.063]],
    {color:skin,sides:12});

  for (const sign of [-1,1]) {
    const shoulder=sign*.197*width, upper=sign<0?5:7, lower=upper+1;
    const ax=sign*.055, elbow=shoulder+ax;
    const sleeveLong=shirt===4 || shirt===5;
    const sleeveUV=(x,y,z,a)=>clothUV(shirt,.5+sign*(.19+.05*Math.sin(a)),.18+(1.395-y)*.66);
    surface([[1.065,.044,.050,ax],[1.102,.050,.052,ax],[1.19,.052,.059,ax*.75],[1.29,.061,.069,ax*.46],[1.38,.066,.068,0]],
      {cx:shoulder,joint:upper,color:skin});
    surface([...(sleeveLong?[[1.054,.058,.060,ax],[1.11,.058,.064,ax]]:[]),
      [sleeveLong?1.19:1.213,.07,.074,ax*.68],[1.29,.073,.078,ax*.48],[1.367,.075,.078,0],
      [1.405,.057,.061,-sign*.012],[1.421,.018,.031,-sign*.029]],
      {cx:shoulder,joint:upper,color:shirtColor,image:2,uv:sleeveUV});
    surface([[.828,.029,.037,sign*.011,.028],[.87,.034,.041,sign*.012,.025],
      [.94,.041,.049,sign*.009,.017],[1.004,.051,.055,sign*.004,.009],[1.084,.046,.051,0,0],[1.113,.042,.047]],
      {cx:elbow,joint:lower,color:skin});
    if(sleeveLong) surface([[.845,.041,.046,sign*.012,.028],[.87,.046,.050,sign*.012,.025],
      [.978,.050,.057,sign*.006,.008],[1.067,.057,.062],[1.10,.055,.061]],{cx:elbow,joint:lower,color:shirtColor,image:2,uv:sleeveUV});
    oval(elbow+sign*.011,.797,.032,.028,.054,.041,skin,lower);
    if(!distant) for(let finger=0;finger<4;finger++){
      const py=.755+(finger===0 || finger===3?.004:0);
      oval(elbow+sign*.013,py,.013+finger*.012,.012,.023,.009,skin,lower,7);
    }
    oval(elbow-sign*.011,.789,.066,.015,.038,.017,skin,lower,7);
    if(accessory==='tote' && sign===1) {
      for(const oz of [-.012,.064])
        surface([[.61,.012,.012],[.7,.012,.012],[.765,.011,.011]],{cx:elbow+.028,cz:oz,joint:lower,color:'#a99a79',sides:6});
      surface([[.37,.041,.091],[.39,.048,.111],[.59,.045,.128],[.63,.036,.108]],
        {cx:elbow+.05,cz:.03,joint:lower,color:'#b3a382'});
    }
  }

  // Three-dimensional skull, nose bridge, cheeks and brow receive the front portrait.
  const skull=[[1.48,.032,.042,0,.011],[1.503,.054,.068,0,.008],[1.535,.069,.086],
    [1.566,.078,.090],[1.597,.083,.095],[1.625,.086,.095],[1.65,.087,.098],
    [1.68,.086,.097],[1.71,.078,.088],[1.737,.061,.066],[1.755,.027,.030],[1.76,.002,.004]];
  const gauss=n=>Math.exp(-n*n);
  function features(x,z,y,a) {
    const front=Math.max(0,Math.cos(a));
    const nose=(.012*gauss((y-1.622)/.047)+.023*gauss((y-1.586)/.016))*gauss(x/.018);
    const cheeks=.006*gauss((Math.abs(x)-.046)/.027)*gauss((y-1.593)/.023);
    const brow=.005*gauss((y-1.642)/.012)-.004*gauss((y-1.623)/.009);
    return [x,z+front*front*(nose+cheeks+brow)];
  }
  surface(skull,{sides:36,joint:9,image:1,shape:features,
    uv:(x,y)=>atlas(face,.50+x*3.13,.954-(y-1.48)*3.285),
    sideUV:(x,y,z,a)=>{
      const w=Math.max(0,Math.min(1,(.70-Math.cos(a))/.72));
      const jaw=Math.max(0,(1.545-y)/.065);
      return [...atlas(face,.445+z*3.44+jaw*.13,.95-(y-1.48)*3.23),w*w*(3-2*w)];
    }});
  for(const sign of [-1,1]){
    surface([[1.563,.003,.006],[1.572,.010,.010],[1.588,.011,.013],[1.609,.009,.014],[1.617,.004,.008]],
      {cx:sign*.084,cz:-.002,joint:9,sides:10,image:3,uv:(x,y,z)=>atlas(face,.425+z*3.9,.60-(y-1.59)*3.1)});
  }
  if(feminine && [4,6,9,11].includes(face)) {
    oval(0,1.592,-.095,.050,.062,.051,hair,9,10);
    if(face===6 || face===9) oval(0,1.52,-.111,.031,.079,.033,hair,9,9);
  }
  if(accessory==='cap') {
    const capColor = shirt>=6 ? '#686760' : '#656967';
    surface([[1.663,.093,.103],[1.676,.093,.104],[1.72,.085,.093],[1.75,.059,.063],[1.765,.012,.017]],
      {sides:16,color:capColor,joint:9});
    oval(0,1.666,.088,.084,.009,.074,capColor,9,12);
  }
  if(accessory==='pack') {
    surface([[.981,.079,.044],[1.016,.112,.061],[1.15,.125,.073],[1.277,.111,.065],[1.325,.072,.047]],
      {cz:-.139,joint:0,color:look%3===1?'#6c5744':'#3c4745'});
    for(const sign of [-1,1]) {
      surface([[1.043,.015,.014,sign*.146,.058],[1.17,.016,.014,sign*.145,.104],
        [1.31,.018,.012,sign*.125,.115],[1.396,.020,.016,sign*.119,.085],[1.42,.021,.020,sign*.12,.027]],
        {sides:7,color:'#494642'});
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setIndex(triangles);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(px,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(coordinates,2));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(palette,3));
  geometry.setAttribute('surfaceMap',new THREE.Float32BufferAttribute(textureKind,1));
  geometry.setAttribute('profileCoords',new THREE.Float32BufferAttribute(profileCoords,3));
  geometry.setAttribute('bodyJoint',new THREE.Float32BufferAttribute(joints,1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return {geometry,height:heights[face]+(look%3-1)*.016,child,elder:[3,7].includes(face),width};
}
