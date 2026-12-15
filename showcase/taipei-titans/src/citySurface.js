import * as T from 'three'

// All road markings are drawn at world scale. Local +X points towards Xinyi.
const canvas = (w,h=w)=>{
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  return c.getContext('2d')
}
function texture(ctx,srgb=true) {
  const t = new T.CanvasTexture(ctx.canvas)
  if (srgb) t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=4
  return t
}

function asphalt(rng) {
  const c=canvas(2048,1024), u=2048/40
  c.scale(u,u); c.translate(20,10)
  const rect=(x,z,w,d,color)=>{ c.fillStyle=color; c.fillRect(x,z,w,d) }
  const stripe=(x,z,x2,z2,w,color,dash=[])=>{
    c.setLineDash(dash); c.strokeStyle=color; c.lineWidth=w
    c.beginPath(); c.moveTo(x,z); c.lineTo(x2,z2); c.stroke()
  }
  const white='#d3d6d2',yellow='#f4b238'
  rect(-20,-10,40,20,'#333b41')
  for(let x=-20;x<20;x+=10) {
    for(const k of [-1,1]) {
      // Pavements between the main boulevard and the two slow lanes.
      const z=k*2.95
      rect(x+1.38,z-1.31,7.24,2.62,'#585c61')
      for(let i=0;i<58;i++) stripe(x+1.38+i*.126,z-1.31,x+1.38+i*.126,z+1.31,.011,'#373b3e')
      for(let i=0;i<=13;i++) stripe(x+1.38,z-1.31+.2*i,x+8.62,z-1.31+.2*i,.012,'#31383a')
      rect(x+1.38,z-1.31,7.24,.046,'#983a2d')
      rect(x+1.38,z+1.265,7.24,.046,'#983a2d')
      // Bus bays, two-stage scooter boxes, stop lines, dual centerlines.
      rect(x+1.34,k*1.22-.162,7.32,.325,'#4a5750')
      for(const dz of [.035,.087]) stripe(x+1.34,k*dz,x+8.66,k*dz,.021,yellow)
      for(const dz of [.389,.68,.975]) stripe(x+1.4,k*dz,x+8.58,k*dz,.021,white,[.27,.31])
      for(const dz of [1.03,1.42]) stripe(x+1.4,k*dz,x+8.62,k*dz,.021,white)
      for(const dz of [4.5,5.05,5.33]) stripe(x+1.4,k*dz,x+8.62,k*dz,.024,white,[.3,.32])
      stripe(x+1.4,k*4.78,x+8.62,k*4.78,.026,yellow)
      for(let a=0;a<12;a++){
        const xx=x+1.6+.605*a
        stripe(xx,k*3.8,xx-.22,k*4.17,.018,'#aaa9a3')
        if(a%3===0) for(let g=0;g<7;g++) rect(xx+g*.018,k*1.532,.012,.064,'#10191d')
      }
      const xx=x+5+k*3.36
      rect(xx,k*.09,.045,k*1.32,white)
      rect(xx-k*.34,k*.09,.024,k*1.32,white)
      // Directional arrows and local traffic text.
      c.save(); c.translate(x+5,k*.232); if(k===-1)c.rotate(Math.PI)
      for(let i=0;i<3;i++) {
        const z=i*.293
        rect(1.77,z-.025,.407,.05,white)
        c.fillStyle=white; c.beginPath(); c.moveTo(2.16,z-.072); c.lineTo(2.39,z)
        c.lineTo(2.16,z+.072); c.closePath(); c.fill()
        if(i===0) {rect(1.907,z-.098,.04,.1,white); rect(1.907,z-.108,.135,.04,white)}
      }
      c.translate(1.6,.99); c.rotate(Math.PI/2); c.scale(1,1.67)
      c.textAlign='center'; c.fillStyle=white
      // Draw ideographs at a reliable font size even in browsers with minimum font settings.
      c.scale(.01,.01); c.font='bold 25px sans-serif'
      for(const [i,t] of [...'公車專用'].entries())c.fillText(t,0,i*28)
      c.restore()
    }
    for(const k of [-1,1]){
      for(let i=0;i<26;i++)rect(x+k*1.27-.147,-1.41+i*.11,.294,.057,white)
      for(let i=0;i<19;i++)rect(x-1.09+i*.116,k*1.49-.147,.057,.294,white)
      for(let i=0;i<2;i++)stripe(x+k*(.02+i*.041),1.7,x+k*(.02+i*.041),9.99,.019,yellow)
      for(let i=0;i<2;i++)stripe(x+k*(.02+i*.041),-1.7,x+k*(.02+i*.041),-9.99,.019,yellow)
      for(let i=1;i<=3;i++)for(const a of [-1,1])stripe(x+k*i*.32,a*1.68,x+k*i*.32,a*10,.02,white,[.36,.38])
    }
    for(const angle of [Math.PI/4,-Math.PI/4]){
      c.save(); c.translate(x,0)
      c.beginPath(); c.rect(-.94,-1.197,1.88,2.394); c.clip()
      c.rotate(angle)
      for(let j=-6;j<=6;j++)stripe(-2,j*.29,2,j*.29,.023,'#cd8a33')
      c.restore()
    }
    c.setLineDash([]);c.lineWidth=.025;c.strokeStyle='#cd8a33';c.strokeRect(x-.94,-1.197,1.88,2.394)
  }
  // Worn tire lanes, repair patches, seam cracks and drains.
  for(let i=0;i<335;i++){
    const x=rng()*40-20,z=rng()*12-6
    if(i%8===0) {
      c.beginPath(); c.arc(x,z,.055,0,Math.PI*2)
      c.fillStyle='#222629'; c.fill(); c.strokeStyle='#74736b'; c.lineWidth=.014; c.stroke()
    }else rect(x,z,.12+rng()*.67,.13+rng()*.21,'#18222b28')
  }
  for(const k of [-1,1])for(let i=0;i<4;i++)for(let j=0;j<11;j++){
    const z=k*(.15+i*.293+(rng()-.5)*.075+(j%2)*.127)
    stripe(-20,z,20,z,.03,'#070e1712')
  }
  for(let i=0;i<210;i++){
    let x=rng()*40-20,z=16*rng()-8,dx=(rng()-.5)*.22,dz=(rng()-.5)*.22
    for(let j=0;j<13;j++){
      const xx=x+dx+(rng()-.5)*.122,zz=z+dz+(rng()-.5)*.122
      stripe(x,z,xx,zz,.006+rng()*.017,'#0a101789')
      x=xx; z=zz
    }
  }
  // Scattered aggregate around the median and the cut repairs.
  for(let i=0;i<5400;i++){
    const x=rng()*40-20,z=(rng()>.5?1:-1)*(1.62+(rng()-.5)**3*8)
    rect(x,z,.007+rng()*.035,.009+rng()*.029,rng()<.6?'#171f29ce':'#bdaf945f')
  }
  c.setTransform(1,0,0,1,0,0)
  const raw=c.getImageData(0,0,2048,1024)
  for(let i=0;i<raw.data.length;i+=4) {
    const wear=.68+rng()*.39-(rng()<.09?.35:0)
    for(let k=0;k<3;k++)raw.data[i+k]*=wear
  }
  c.putImageData(raw,0,0)
  return texture(c)
}

// A packed repeatable field. R = basin height, G/B = capillary ripples.
function roadField(rng) {
  const n=512,w=canvas(n), pixels=w.createImageData(n,n)
  const field=new Float32Array(n*n)
  for(let oct=0;oct<8;oct++){
    const d=4<<oct, grid=Float32Array.from({length:d*d},()=>rng()-.5)
    for(let j=0;j<n;j++){
      const v=j*d/n, y=Math.floor(v), fy=v-y, a=y*d,b=((y+1)%d)*d
      for(let i=0;i<n;i++){
        const u=i*d/n,x=Math.floor(u),x1=(x+1)%d,fx=u-x
        const p=grid[a+x]*(1-fx)+grid[a+x1]*fx,q=grid[b+x]*(1-fx)+grid[b+x1]*fx
        field[j*n+i]+=(p*(1-fy)+q*fy)*Math.pow(.68,oct)
      }
    }
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++) {
    const at=j*n+i
    pixels.data[at*4]=128+field[at]*178
    pixels.data[at*4+1]=128+530*(field[at]-field[j*n+(i+1)%n])+(rng()-.5)*78
    pixels.data[at*4+2]=128+530*(field[at]-field[((j+1)%n)*n+i])+(rng()-.5)*78
    pixels.data[at*4+3]=255
  }
  w.putImageData(pixels,0,0)
  return texture(w,false)
}

export function boulevard(scene,rng){
  const glows=[new T.Vector4(-8,6,0,0),new T.Vector4(8,5,0,0)]
  const field=roadField(rng)
  const mat=new T.MeshStandardMaterial({map:asphalt(rng),roughness:1,metalness:.1,envMapIntensity:.21})
  mat.onBeforeCompile=s=>{
    s.uniforms.roadField={value:field}
    s.uniforms.engines={value:glows}
    s.fragmentShader=`
    uniform sampler2D roadField;
    uniform vec4 engines[2];
    // The beam intersects an analytic proxy around each reactor. Its width
    // stretches towards grazing incidence, including rough-surface diffusion.
    vec3 reflectEngine(vec3 p, vec3 ray, vec4 emitter, vec3 tint) {
      vec3 delta=emitter.xyz-p;
      float travel=max(0.,dot(delta,ray));
      vec3 sep=delta-travel*ray;
      float radius=dot(sep.xz,sep.xz)*1.4+sep.y*sep.y*.35;
      return tint*(emitter.w/(1.+radius*1.4))*(.34+.66*smoothstep(0.,3.,travel));
    }
    `+s.fragmentShader
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      vec3 f=texture2D(roadField,vMapUv*vec2(6.,3.)).rgb;
      vec3 grit=texture2D(roadField,vMapUv*vec2(33.,18.)).rgb;
      float humidity=smoothstep(.57,.89,f.r+.18*(grit.r-.5));
      float roughnessFactor=mix(.87,.24,humidity)+.14*(f.g-.5);
      float paintMask=smoothstep(.051,.34,diffuseColor.r);
      diffuseColor.rgb *= (.53+.52*f.r+.48*grit.r+.28*f.b);
    `).replace('#include <normal_fragment_maps>',`
      vec2 ripple=(f.gb+grit.gb-1.)*mix(.31,.11,humidity);
      normal=normalize(normal+mat3(viewMatrix)*vec3(ripple.x,0.,ripple.y));
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      vec3 point=cameraPosition - vViewPosition*mat3(viewMatrix);
      vec3 streak=reflectEngine(point,ray,engines[0],vec3(.025,.66,.88))+
                  reflectEngine(point,ray,engines[1],vec3(.95,.18,.016));
      float span=(-6.-point.z)/min(-.01,ray.z);
      float sx=point.x+ray.x*span;
      float sv=point.y+ray.y*span;
      float strip=pow(max(0.,.5+.5*cos(3.2*sx)),6.)*smoothstep(0.,.3,sv)*(1.-smoothstep(.5,3.,sv));
      streak+=mix(vec3(.08,.24,.28),vec3(.72,.2,.04),.5+.5*cos(sx*1.93))*strip;
      totalEmissiveRadiance+=streak*(.13+.49*humidity)*(.22+.68*f.g);
    `).replace('#include <opaque_fragment>',`
       float streetShade=1.-.81*smoothstep(4.8,9.5,-point.z);
       float reflectance=mix(.11,.53,humidity);
       outgoingLight=(totalDiffuse*(.94+.45*paintMask) + totalSpecular*reflectance + totalEmissiveRadiance)*streetShade;
       #include <opaque_fragment>
    `)
  }
  const geo=new T.PlaneGeometry(200,100)
  const uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*5,uv.getY(i)*5)
  const street=new T.Mesh(geo,mat)
  street.name='忠孝大道 • wet boulevard'
  street.rotation.x=-Math.PI/2; street.receiveShadow=true
  scene.add(street)
  return (fighters)=>{
    if(!fighters)return
    for(let i=0;i<2;i++) {
      const f=fighters[i]
      glows[i].set(f.x,(f.y||0)+(i===0?6.6:5.4),f.z,f.transform??1)
    }
  }
}

// Glazing patterns made of mullions, light strips, blind slats, balcony
// parapets and silhouettes. Repetition period is 32 storeys.
export function facade(style,rng) {
  const c=canvas(768,1024)
  const pick=a=>a[Math.floor(rng()*a.length)]
  const rect=(x,y,w,d,color)=>{c.fillStyle=color; c.fillRect(x,y,w,d)}
  const residential=style===3, old=style===4
  const frame=['#687a88','#46555c','#807b70','#998c79','#875f50'][style]
  rect(0,0,768,1024,frame)
  const cool=['#638293','#aec1b6','#a3d1e1','#d1e0d7','#e3eef3']
  const warm=['#e6ae72','#bc7950','#edba75','#ffd68e','#f3e0bb','#bea279','#ffefcf']
  const glass=['#334453','#263d4b','#172932','#304351','#546566','#283c4f','#57656b']
  for(let row=0;row<32;row++){
    const y=row*32
    const bright=.04+rng()*.31, cold=rng()<.38, block=pick([1,2,2,3,4])
    let sun=0,lit=false,room='',hall=pick(glass)
    for(let k=0;k<32;k++){
      const x=k*24
      if(k%block===0||residential||old) {
        lit=rng()<bright; room=lit?pick(cold?cool:warm):pick(glass)
        sun=.16+rng()*.36
      }
      let w=style===2?19:23,h=residential?17:old?21:style===1?28:24
      rect(x,y,w,h,room)
      rect(x,y,w,2,lit?'#fff2cb98':'#15242b89')
      rect(x,y+h-4,w,4,'#08172463')
      if(!lit) {
        rect(x,y+2,w,h-3,'#18304321')
        rect(x,y+h,w,30-h,hall)
        if(rng()<.34)rect(x+1,y+3,6,h-6,'#9eb3b32b')
      }
      if(rng()<sun) {
        const n=2+Math.floor(rng()*5)
        for(let j=0;j<n;j++)rect(x+1,y+2+j*2,w-2,1,'#27334499')
      }
      if(lit)for(let j=0;j<3;j++){
        const h0=rng()*10
        rect(x+1+rng()*12,y+h-h0,rng()*9,h0,'#1a2126a7')
      }
      if(k%3===0||style===2)rect(x+w-1,y,2,32,'#9cabb7a5')
      if(k%6===0&&style===1)rect(x+w-3,y,2,32,'#5a6c78')
      if(old||residential){
        rect(x+10,y,1,h,'#293340')
        rect(x,y+18,24,2,'#aaa299')
        rect(x,y+20,24,3,'#131a24')
        rect(x,y+23,24,3,'#2636417f')
        if(rng()<.3) {
          rect(x+6,y+15,12,8,'#242729')
          rect(x+6,y+14,11,7,'#8b9290')
          rect(x+7,y+15,6,5,'#3c4248')
        }
      }
    }
    if(!residential&&!old) {
      rect(0,y+28,768,2,'#b9d0da70')
      rect(0,y+30,768,2,'#081220b0')
    }
  }
  // Wash marks trailing below sills and irregular sun-bleached mullions.
  for(let k=0;k<1700;k++){
    const x=Math.floor(rng()*768),y=Math.floor(rng()*32)*32
    rect(x,y,1+3*rng(),6+101*rng(),rng()<.78?'#09121a33':'#9d906c26')
  }
  const m=new T.MeshStandardMaterial({map:texture(c),vertexColors:true,
    roughness:residential||old?.77:.32,metalness:residential||old?.13:.44,envMapIntensity:.72})
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
      float mask=smoothstep(.18,.5,max(sampledDiffuseColor.r,sampledDiffuseColor.g));
      vec3 cityP=cameraPosition-vViewPosition*mat3(viewMatrix);
      float skyLight=smoothstep(.3,12.,cityP.y);
      vec3 windowTint=mix(vec3(.5,.51,.51),vec3(1.18,1.33,1.41),skyLight);
      totalEmissiveRadiance+=mask*diffuseColor.rgb*.67;
      diffuseColor.rgb *= windowTint;
      totalEmissiveRadiance+=diffuseColor.rgb*skyLight*.36;
    `)
  }
  return m
}

export function signs() {
  const ctx=canvas(2048,1024)
  const words=[
    ['市政府','CITY HALL  ↑'],['松高路','SONGGAO RD.  →'],['信義路','XINYI RD.  ←'],['忠孝東路','ZHONGXIAO E. RD.'],
    ['國父紀念館','BL17  •  捷運站'],['臺北大巨蛋','TAIPEI DOME'],['松山文創','SONGSHAN'],['市府轉運站','BUS STATION'],
    ['永和豆漿','現磨豆乳 ｜ 24H'],['小林眼鏡','VISION  LAB'],['信義藥局','＋  PHARMACY'],['牛肉麵','大碗・紅燒'],
    ['福興茶行','高山烏龍'],['東區書店','BOOKS'],['松菸咖啡','COFFEE'],['臺北旅店','CITY  HOTEL'],
    ['信義百貨','XINYI  SQUARE'],['星光影城','CINEMA'],['城市銀行','METRO BANK'],['中華電器','數位生活'],
    ['鮮奶茶','大杯 45'],['慢活超商','OPEN  24H'],['全家福','便當  •  快餐'],['生鮮市場','DAILY  FRESH'],
    ['南山廣場','NAN  SHAN'],['東區商場','TAIPEI  EAST'],['臺北市政府','TAIPEI CITY HALL'],['松山菸廠','SONGSHAN'],
    ['東方商旅','GRAND  HOTEL'],['光復南路','GUANGFU S. RD.'],['仁愛路','REN’AI RD.  →'],['台北信義','XINYI  •  TPE']
  ]
  words.forEach(([title,sub],i)=>{
    const x=(i%4)*512,y=Math.floor(i/4)*128
    const bg=i<4||i===29||i===30?'#075944':i===4?'#085ba4':
      ['#8f3028','#0c404b','#204669','#392f26','#413a30','#2a2427','#234e47','#102538'][i%8]
    ctx.fillStyle=bg;ctx.fillRect(x,y,512,128)
    ctx.strokeStyle='#fff4d26b'; ctx.lineWidth=2; ctx.strokeRect(x+6,y+6,500,116)
    ctx.fillStyle=i%4===3&&i>7?'#ffba72':'#ffebce'
    ctx.textAlign='center';ctx.font='800 73px "PingFang TC", "Microsoft JhengHei", sans-serif'
    ctx.fillText([...title].join(' '),x+256,y+78,465)
    ctx.font='bold 26px sans-serif';ctx.fillStyle='#e6e9da';ctx.fillText(sub,x+256,y+111)
  })
  const mat=new T.MeshBasicMaterial({map:texture(ctx),color:new T.Color(.83,.75,.67),side:T.DoubleSide})
  return mat
}
