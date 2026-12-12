// Ground plan in metres. West of the nave the freight line crosses an old
// foundry yard. The two streets on the east open onto the covered market.
export const edge=55.57
export const north=-38.5,south=38.5
const {PI,sin,cos,hypot,atan2}=Math
const iron=0x313632,oxide=0x664336,soot=0x413d37
export const wrecks=[
  [-23,22,.56],[-33,12,-.8],[-20,-1,-1.4],[-30,-27,.83],[-49,-31,-1.95],
  [23,27,-.77],[31,6,1.63],[50,22.8,.44],[27,-12.7,.42],[40,-32,-1.03],[49,-4,2.43]
].map(([x,z,yaw])=>({x,z,yaw}))
export const furniture=[
  [-27,32,.1],[-27.7,10,.04],[-26,-7,-.13],[-28.5,-24,.17],
  [23,31],[26,14],[24,-7],[24.5,-28],[48,-29],[47,12],[45,32],[50,-10],
  [-53,-22],[-52,4],[-50,27],[-34,31],[-42,-32],[-21,-31]
].map(([x,z,lean])=>({x,z,lean:lean||0,kind:lean?'pole':'lamp'}))
export const firesites=[
  [-23.6,21,.77,.98],[-52.8,6,.08,.86],[-30.75,-27.7,.8,1.12],[-36,34,1.36,1.04],
  [-19.07,-1.26,.81,.78],[49.53,21.73,.75,1.12],[32.87,6.04,.52,.96],
  [40.96,-32.6,.74,.73],[51,-3.42,.15,.64],[23.8,-14,.08,.51]
].map(([x,z,y,size])=>({x,z,y,size}))

export function districts({stone,plain,curb,shops,homes,mill,station,arcade,building,solid,wall,debris,shade,R}){
  const put=(x,z,yaw,w,h,mat,tone=0xdedbd4,back=true)=>{
    const a=cos(yaw),b=sin(yaw)
    const p=(u,y,v=0)=>[x+a*u+b*v,y,z-b*u+a*v]
    const box=(m,u,y,v,W,H,D,c)=>m.box(...p(u,y,v),W,H,D,c,yaw)
    mat.quad(p(-w/2,0),p(w/2,0),p(w/2,h),p(-w/2,h),tone,.003,.997,.004,.997,.73)
    if(back){
      solid(x-b*4,z-a*4,w,8,h,yaw)
      box(stone,0,h*.5,-4.06,w,h,8,0x6d625a)
      box(stone,0,h+.08,-4,w+.2,.18,8.45,0x766e65)
    }
    shade(x,z,w*1.45,5,.89,yaw)
    for(const s of [-1,1]){
      box(stone,s*(w/2-.16),h/2,.086,.32,h,.26,0xada598)
      box(plain,s*(w/2-.49),h*.483,.14,.103,h*.963,.104,iron)
    }
    box(stone,0,h-.12,.15,w,.27,.62,0xbeb9ac)
    box(stone,0,.19,.08,w,.38,.23,0x888075)
    if(mat===arcade){
      box(stone,0,h*.39,.17,w,.21,.49,0xb6ab9b)
      for(let j=0;j<8;j++){
        const x0=w*((j+.5)/8-.5)
        for(const v of [.419,.717]){
          box(stone,x0,v*h,.13,w*.081,.112,.33,0xc1b6a3)
          if(R(0,1)<.42){
            box(plain,x0,v*h+.48,.264,w*.08,.04,.04,iron)
            for(let k=-4;k<=4;k++)box(plain,x0+k*w*.009,v*h+.24,.264,.023,.47,.023,iron)
          }
        }
      }
    }else if(mat===mill){
      for(let j=-2;j<=2;j++){
        box(stone,w*j/6,h*.5,.07,.25,h,.28,0xb48970)
      }
      for(let j=0;j<6;j++){
        const u=(j-2.5)*w/6
        const v=R(0,1.35)
        box(stone,u,h+v/2,-.3,w*.167,v,.57,0x907263)
        box(plain,u,h+v,-.34,w*.169,.102,.83,0x4c463f)
        if(j%2)box(plain,u,h+v+.49,-.4,.048,1.28,.05,iron)
      }
    }
  }
  // The inner blocks have exposed side and rear elevations. Their collision
  // is already registered at the main street frontage.
  for(const s of [-1,1]){
    const yaw=PI/2*s
    put(s*16.24,23,yaw,15,10.05,s<0?mill:arcade,0xb5b2a7,false)
    put(s*16.24,-5.18,yaw,13.8,9.2,s<0?homes:shops,0xb9afa5,false)
    put(s*12.2,15.37,PI,8.08,9.45,homes,0xb6ada5,false)
    put(s*12.2,1.8,0,8.08,10.47,homes,0x998f82,false)
    put(s*12.2,30.56,0,8.08,8.91,homes,0xb2a797,false)
    put(s*20.7,-16.77,PI,8.15,9.42,homes,0xb1a595,false)
    put(s*24.74,-16.78,yaw,9.34,9.82,homes,0xc9b1a0,false)
    put(s*20.7,-12.07,0,8.15,9.25,homes,0xc0b59f,false)
    // Lower sections of the ring of tenements backing the station and cafe.
    const w=(edge-8.25)/3
    for(let j=0;j<3;j++){
      const x=s*(8.25+w*(j+.5))
      if(s===-1&&j!==0)put(x,south,PI,w,9.7+j*.68,mill)
      else if(j===2)put(x,south,PI,w,10.98,arcade)
      else building(x,south,PI,w,12.2+j*1.1,j+s+11)
    }
  }
  for(let j=0;j<4;j++){
    const w=(south-north)*.25,z=north+w*(j+.5)
    if(j===0||j===3)building(-edge,z,PI/2,w,13+j,11+j)
    else put(-edge,z,PI/2,w,j===2?11.7:9.2,mill,j===2?0xaca09c:0xddd8cb)
    if(j===1||j===3)put(edge,z,-PI/2,w,10.75,arcade,j===1?0xd3cec7:0xcabfb5)
    else building(edge,z,-PI/2,w,12.6+j,17+j)
  }
  const span=(edge-21)
  put(-21-span/2,north,0,span,15.7,station)
  put(21+span/4,north,0,span/2,10.38,arcade)
  building(21+span*.75,north,0,span/2,14.55,14)
  // Broken wrought iron street portals frame the cross streets.
  for(const s of [-1,1]){
    const x=12*s
    for(const z of [2.5,14.8]){
      stone.box(x,2.94,z,2.25,5.88,1.24,0xaaa090)
      solid(x,z,2.25,1.24,5.88)
      for(const y of [.35,4.85,5.78])stone.box(x,y,z,2.52,.35,1.52,0xbeb39d)
    }
    for(const y of [5.3,6.63])plain.box(x,y,8.65,.24,.18,12.4,iron)
    for(let j=0;j<10;j++){
      plain.box(x,5.96,3.25+1.19*j,.133,.13,1.8,iron,0,(j%2?1:-1)*.83)
    }
    for(const k of [-1,1]){
      plain.box(x,4.35,8.65+4.62*k,.16,.16,3.97,iron,0,-.56*k)
      stone.box(x,2.24,8.65+5.47*k,1.5,4.48,.27,0xbeb5a5)
    }
  }
  // Roof and cast-iron columns at the station. A strip of old sashed glass
  // remains along the edge of the broken canopy.
  for(let i=0;i<9;i++){
    const x=-54+i*3.85
    plain.box(x,5.44,-35.14,.15,.15,6.9,iron,0,.07)
    if(i%2===0){
      plain.box(x,2.62,-32.6,.19,5.24,.19,iron)
      for(const k of [-1,1])plain.box(x+k*.52,4.56,-32.6,1.67,.132,.1,iron,0,0,k*.92)
      stone.box(x,.33,-32.6,.57,.66,.57,0xa5a39c)
      solid(x,-32.6,.46,.46,5.45)
    }
    if(i===8)continue
    for(let j=0;j<7;j++){
      const z=-38+j*.94
      if((j+2*i)%7===0||R(0,1)<.19)continue
      stone.box(x+1.93,5.62-(z+35)*.07,z,3.82,.073,.89,0x627070,0,.07)
    }
  }
  for(const y of [5.2,5.67])plain.box(-38.6,y,-32.6,31.1,.091,.16,iron)
  for(let j=0;j<54;j++)plain.box(-53.7+j*.57,5.44,-32.6,.09,.65,.079,iron,0,0,j%2?.81:-.81)
  for(const k of [-1,1]){
    const x=-38.5+k*15.8
    for(const y of [1.35,10.15,15.94])stone.box(x,y,north,3.43,.56,1.75,0xc9bbae)
    stone.box(x,8.6,north-.49,3.19,17.2,1.95,0xd2cab7)
    stone.box(x,16.82,north,3.71,.44,1.97,0xb2ad95)
  }
  // Tracks and three stranded freight wagons.
  function wheel(x,y,z,r,w,c){
    for(let i=0;i<14;i++){
      const point=(t,k)=>[x+k*w*.5,y+sin(t*PI/7)*r,z+cos(t*PI/7)*r]
      plain.quad(point(i,-1),point(i,1),point(i+1,1),point(i+1,-1),c)
      for(const k of [-1,1]){
        const mid=[x+k*w*.5,y,z]
        plain.quad(point(i+(k===1?1:0),k),point(i+(k===1?0:1),k),mid,mid,c)
      }
    }
  }
  for(const x of [-38.5,-46]){
    for(let i=0;i<86;i++)curb.box(x,.016,35-i*.76,2.66,.05,.24,0x73553e,0,0,0,1)
    for(const k of [-1,1]){
      plain.box(x+k*.79,.054,2.7,.132,.095,65,0x584b3e)
      plain.box(x+k*.79,.109,2.7,.083,.025,65,0x887f70)
    }
    for(const z of [-29.6,35]){
      solid(x,z,2.4,.43,.86)
      plain.box(x,.795,z,2.4,.32,.25,0x593a2d)
      for(const i of [-1,1])plain.box(x+.78*i,.43,z,.15,.91,.15,iron)
    }
  }
  for(const [x,z,c] of [[-38.5,21,0x87462c],[-46,1,0x35433c],[-38.5,-14.4,0x584032]]){
    shade(x,z,6,17,.98);shade(x,z,4.6,13,.93)
    solid(x,z,3.07,10.8,3.9)
    stone.box(x,2.42,z,3.04,2.87,10.67,c,0,0,0,6.3)
    plain.box(x,1.04,z,3.21,.35,10.9,iron)
    for(let t=-4;t<=4;t++)plain.box(x+.375*t,4.14-.019*t*t,z,.392,.127,11.06,0x4e4a43,0,0,-t*.114)
    for(let k=-1;k<=1;k+=2){
      const side=x+1.56*k
      for(let y=1.31;y<3.86;y+=.25)plain.box(side,y,z,.06,.022,10.68,soot)
      for(let t=-4;t<=4;t++)plain.box(side,2.59,z+1.306*t,.112,2.88,.127,iron)
      for(const t of [-1,1]){
        plain.box(side,2.48,z+3.2*t,.092,.126,4.7,iron,0,t*.53)
        for(const m of [-.6,.6]){
          wheel(x+k*.805,.54,z+t*3.86+m,.454,.172,iron)
          wheel(x+k*.89,.54,z+t*3.86+m,.196,.086,oxide)
        }
      }
      stone.box(side+.1*k,2.54,z-.22,.108,2.5,2.63,0x6e6a5e)
      plain.box(side+.166*k,2.55,z-1.32,.068,.54,.064,0x2d2928)
      plain.box(x,1.56,z+5.39*k,3,.14,.11,iron)
    }
  }
  // Independent brick machine shop. Its chimneys give the western side
  // a recognisable skyline even from the opposite side of town.
  const block=(x,z,w,d,h,facade,tint)=>{
    solid(x,z,w,d,h)
    stone.box(x,h/2,z,w-.16,h,d-.16,tint)
    for(const k of [-1,1]){
      put(x,z+k*d/2,k<0?PI:0,w,h,facade,tint,false)
      put(x+k*w/2,z,k*PI/2,d,h,d>11?facade:homes,tint,false)
    }
  }
  block(-26.75,-.6,12.9,10.5,8.2,mill,0xbaa59a)
  for(const [x,z,r,h] of [[-30,-3,1.33,23.6],[-24,-.3,1.08,18.2],[-59,11,1.93,26.3]]){
    for(let j=0;j<16;j++){
      const pt=(k,y,a)=>[x+sin(k*PI/8)*a,y,z+cos(k*PI/8)*a]
      for(const [low,high,ra,rb,c] of [[0,h,r,r*.68,0x91604c],[h,h+.74,r*.84,r*.82,0x544945],[h+.74,h+1.1,r*.93,r*.93,0x665147]]){
        stone.quad(pt(j,low,ra),pt(j+1,low,ra),pt(j+1,high,rb),pt(j,high,rb),c,j/8,(j+1)/8,0,(high-low)/4)
      }
    }
  }
  block(36.45,19.6,15.32,11.55,10.8,arcade,0xc2b8ac)
  // Market hall. Transverse steel trusses, daylight through the collapsed
  // pitched roof, alternating faded canvas on abandoned produce counters.
  const hallX=39.6
  for(let i=0;i<=6;i++){
    const z=-26.2+i*3.85
    plain.box(hallX,5.21,z,16,.15,.13,iron)
    for(const k of [-1,1]){
      const x=hallX+7.6*k
      plain.box(x,2.72,z,.18,5.44,.18,iron)
      stone.box(x,.39,z,.59,.78,.59,0xb9b3a9)
      solid(x,z,.51,.51,5.4)
      shade(x,z,2,2,.68)
      plain.box(x-k*.73,4.51,z,2.09,.16,.13,iron,0,0,-k*.78)
      plain.box(hallX+k*4,6.72,z,8.72,.16,.16,iron,0,0,-k*.36)
      if(i%2===0)for(let j=0;j<8;j++){
        const h=3.02-.357*j
        plain.box(hallX+k*(j+.38),5.2+h/2,z,.085,h,.09,iron)
        plain.box(hallX+k*(j+.87),5.2+h/2,z,.077,hypot(h,.98),.085,iron,0,0,k*atan2(.98,h))
      }
      if(i===6)continue
      for(let j=0;j<=8;j++){
        const u=j+.15
        plain.box(hallX+u*k,8.27-u*.38,z+1.925,.059,.088,3.91,iron)
        if(R(0,1)<.19||i+j<3||(i===4&&k>0))continue
        stone.box(hallX+u*k,8.28-u*.38,z+1.925,1.069,.057,3.79,0x54706c,0,0,-k*.36)
      }
    }
  }
  for(const [x,z,tint] of [[34,-23,0x964a38],[44.9,-19,0x65897b],[34.2,-10.6,0x74857d],[45,-7,0x98553d],[39,10,0x864233],[25,19,0x867548]]){
    solid(x,z,3.65,1.62,.98);shade(x,z,6,4.4,.93)
    stone.box(x,.433,z,3.55,.86,1.51,0x815f43)
    for(const k of [-1,1]){
      plain.box(x,.73,z+k*.785,3.6,.23,.078,0x554334)
      for(const j of [-1,1]){
        plain.box(x+1.73*k,1.58,z+j*.742,.093,3.16,.083,0x433933)
        plain.box(x+1.73*k,2.92,z,.08,.065,2.32,0x443a2d)
      }
      for(let j=0;j<12;j++){
        if(j===2&&x>42)continue
        const col=j%2?0xdcd0ae:tint
        const u=x+(j-5.5)*.345
        stone.box(u,3.12,z+k*.66,.347,.065,1.48,col,0,.417*k,0,1.4)
        stone.box(u,2.72,z+k*1.326,.347,.31,.054,col,0,0,0,1.4)
      }
    }
    for(let j=-1;j<2;j++)crate(x+j*1.02,.88,z,.86,.24,.97,.07*j)
  }
  function crate(x,y,z,w,h,d,yaw){
    const a=sin(yaw),b=cos(yaw)
    stone.box(x,y+h/2,z,w,h,d,0x967655,yaw,0,0,1.6)
    for(const j of [-1,1]){
      plain.box(x+j*a*d*.51,y+h*.5,z+j*b*d*.51,w,.09,.067,0x4f3f2c,yaw,0,.4)
      for(const k of [-1,1])plain.box(x+j*a*d*.493+k*w*.42*b,y+h*.5,z+j*b*d*.493-k*w*.42*a,.091,h,.086,0x584933,yaw)
    }
    if(y===0){solid(x,z,w,d,h,yaw);shade(x,z,w*2.6,d*2.6,.91,yaw)}
  }
  for(const [x,z] of [[-35,-25],[-47,-21],[-31,18],[-23,31],[-22,-18],[-52,14],[19,16],[24,2],[41,-13],[51,-27],[34,30]]){
    for(let j=0;j<3;j++)crate(x+j*1.16,0,z+R(-.2,.2),1.05,j===1?1.65:.92,1.16,R(-.14,.14))
  }
  for(const a of [
    [-32,29,4,1.31,.91,-.4],[-21,14,5,1.05,1,.1],[-47,17.8,6,1.56,1.33,-.13],
    [-32,-9,4,1.25,.87,.72],[-51,-13,4.8,1.4,1.1,-.3],[-21,-32,3.5,1.45,.94,.13],
    [-24,-24.5,4.5,1.14,1.1,.5],[23,-31,3.3,1.32,.87,-.1],[28.35,-21,5.7,1.48,1.19,1.24],
    [36.5,-2.1,4.9,.92,.87,.16],[46.9,2.3,4.36,1.5,1.1,-.47],[19,9.3,3,1.03,.88,.11],
    [22.6,32.6,6.5,1.13,1,.23],[49,31.3,5,1.21,1.08,-.67],[28,10,3.35,1.27,1.06,-.41]
  ])wall(...a)
  for(const k of [-1,1]){
    for(let j=0;j<40;j++){
      const x=k*R(17,edge-1.4),z=R(north+2,south-1)
      debris(x,z,R(.7,2.55),16,R(.05,.22))
    }
    for(let j=0;j<36;j++){
      const x=k*R(17,edge-1),z=R(north+1,south-1)
      debris(j%3?x:k*(edge-.85),j%3?(j%2?north+1:south-.9):z,R(1.2,3),31,R(.16,.58))
    }
    for(let i=0;i<70;i++){
      const x=k*R(16.5,edge-1),z=R(north+1,south-1)
      curb.box(x,.043,z,R(.55,2.94),.097,R(.1,.24),0x856347,R(0,PI),0,R(-.08,.08),1.28)
    }
  }
}
