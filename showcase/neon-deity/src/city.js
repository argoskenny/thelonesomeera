import * as THREE from 'three'

// All dimensions are expressed in world space. The skyline plan is drawn on
// the z=0 reference plane and unprojected into nine actual streets.
function marquees() {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const names = ['電脳神殿','永夜','零界通信','記憶再生','幻光','未来工業','極楽','新東京']
  const subs = ['ORACLE','NIGHT','SIGNAL','RECALL','PRISM','NEXT','EDEN','TOKYO']
  names.forEach((name, idx) => {
    ctx.save()
    ctx.translate(idx * 256 + 128, 0)
    ctx.textAlign = 'center'
    ctx.strokeStyle = ctx.fillStyle = '#fff'
    ctx.lineWidth = 3
    if (idx%2 === 0) ctx.strokeRect(-116, 14, 232, 996)
    if (idx%3 === 1) {
      ctx.strokeRect(-112, 25, 224, 974)
      ctx.fillRect(-96, 220, 192, 4)
      ctx.fillRect(-96, 857, 192, 4)
    }
    for (let j=0; j<3; j++) {
      ctx.save()
      ctx.translate(0, 114)
      ctx.rotate(Math.PI * j/3)
      ctx.beginPath()
      ctx.ellipse(0, 0, 72, 26, 0, 0, Math.PI*2)
      ctx.stroke()
      ctx.restore()
    }
    ctx.font = (idx%3===2 ? '600 158px "Songti TC",serif' : '600 154px "Hiragino Sans","PingFang TC",sans-serif')
    Array.from(name).forEach((letter,k) => ctx.fillText(letter, 0, 256+638*(k+.5)/name.length+48))
    ctx.font = 'bold 44px monospace'
    ctx.fillText(subs[idx], 0, 960)
    ctx.restore()
  })
  const tex = new THREE.CanvasTexture(canvas)
  tex.anisotropy = 4
  return tex
}

const vertexShader = /* glsl */`
attribute vec4 origin, spin, sizeType, ink;
uniform float clock, overload, ascend, burst, energy;
varying vec3 n, wpos, paint;
varying vec2 surface, st;
varying vec4 info;

vec3 rotateQ(vec3 p, vec4 q) {
  return p + 2. * cross(q.xyz, cross(q.xyz, p) + p*q.w);
}
mat2 turn(float a) { float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
void main() {
  float id = origin.w;
  float type = sizeType.w;
  vec3 center = origin.xyz;
  vec3 p = rotateQ(position * sizeType.xyz, spin);
  n = rotateQ(normal,spin);
  if (type >= 5.) {
    // One instance id per shuttle. Follow several independent air lanes.
    float vel = (.4+1.6*fract(id*795.5)) * sign(id-.5);
    float dist = 42. * fract(id*10.7 + clock*vel/42.)-21.;
    center.x += dist;
    center.y += dist*(fract(id*413.)-.5)*.25 + .1*sin(clock*1.4+id*44.);
    center.z += dist*.17;
    type -= 5.;
  }
  float dispersion = smoothstep(.06,.99,overload*.66 + ascend*.72);
  // Massive support structures resist the storm longer than loose cladding.
  float inertia = smoothstep(2.,11.,max(max(sizeType.x,sizeType.y),sizeType.z));
  dispersion *= (.28 + .72 * id) * (1.-.79*inertia);
  float flash = floor(clock*6.+id);
  float glitch = step(.93,fract(id*171.2+flash*.278)) * overload;
  center.x += glitch*.64*sin(id*900.);
  float speed = id*54. + clock*.83;
  float flank = sign(origin.x);
  center += vec3(sin(speed)*1.8, fract(id*207.2)*6.4+.3,cos(speed)*1.6)*dispersion;
  center.xy = turn(dispersion*flank*(-.16 - .31*id + .08*sin(clock))) * center.xy;
  p.xy = turn(dispersion * (id-.5)*5.)*p.xy;
  p.yz = turn(dispersion * sin(speed))*p.yz;
  // As the skyline lifts, route debris into two flanking currents behind
  // the idol. Break broad wall sections down first to reveal the wiring.
  float lift=smoothstep(.02,.50,overload);
  float newZ = mix(center.z,min(-3.55,center.z),lift);
  center.xy *= (12.-newZ)/(12.-center.z);
  center.z=newZ;
  float margin=(12.-center.z)*(.31+id*.10);
  center.x=mix(center.x,flank*max(abs(center.x),margin),lift);
  float width=max(max(sizeType.x,sizeType.y),sizeType.z);
  p*=mix(1.,min(.80,.22/max(.01,width)),smoothstep(.06,.88,overload));
  p *= 1.-smoothstep(.1,.99,ascend)*(id*.6+.4);
  center.xy *= 1.-energy*.025+burst*.06;
  wpos = center+p;
  vec3 dim = sizeType.xyz;
  surface = (uv-.5) * vec2(abs(normal.x)>.5?dim.z:dim.x,abs(normal.y)>.5?dim.z:dim.y);
  st = uv;
  paint = ink.rgb;
  info = vec4(type, id, ink.w, glitch);
  gl_Position = projectionMatrix * viewMatrix * vec4(wpos, 1.);
  if (ascend*1.28 + id*.28>1.25) gl_Position = vec4(2.,2.,2.,1.);
}`

const fragmentShader = /* glsl */`
uniform float clock, overload, ascend, beat, awake, burst, energy;
uniform sampler2D signs;
varying vec3 n, wpos, paint;
varying vec2 surface, st;
varying vec4 info;

float hash(vec2 p){
  vec3 x=fract(p.xyx*vec3(.113,.101,.093));
  x+=dot(x,x.zxy+19.19);
  return fract((x.x+x.y)*x.z);
}
void main() {
  float type=info.x, id=info.y, pattern=info.z;
  vec2 grid = surface*vec2(24.,19.2)*(1.+.37*fract(id*71.));
  vec2 aa = max(fwidth(grid),.001);
  vec2 cell = floor(grid);
  vec2 uv = abs(fract(grid)-.5);
  vec2 edge = min(st,1.-st);
  float side = smoothstep(-3.,4.,wpos.x);
  float dist = max(0.,-wpos.z);
  float far = 1.-exp(-dist*.033);
  float haze = (1.-exp(-dist*.015))*1.14;
  float turnOn = 1.+awake*(.52+beat*.62)+.63*energy+1.7*burst;
  float surge = smoothstep(.85,1.,sin(wpos.y*1.71-clock*2.7+wpos.x*.1));
  vec3 glow = paint * turnOn * (1.+(.5*awake+overload)*surge);
  vec3 sky = mix(vec3(.01,.123,.18),vec3(.098,.066,.172),side);
  vec3 key = normalize(vec3(-wpos.x,3.5-wpos.y,-.5-wpos.z));
  float ndl = max(0.,dot(n,key));
  vec3 base = vec3(.0008,.0024,.0048) + sky*(.02+.18*ndl)*(.2+.8*fract(id*7.6));
  vec3 col = base;
  if (type < 1.5) {
    // Metallic wall panels. Building groups share the same chilled skylight;
    // windows are allocated by suite, floor and individual light fixture.
    float fac = hash(vec2(floor(grid.x*.333),floor(grid.y*.25)) + id);
    float floorRnd = hash(vec2(cell.y,id+.7));
    float rnd = hash(cell+id*25.);
    float profile = fract(pattern*1.83+.27);
    vec2 inset = vec2(.33+.1*step(.58,profile),.11+.135*step(.38,profile));
    vec2 win = 1.-smoothstep(inset-aa*.5,inset+aa*.5,uv);
    float aperture = mix(win.x*win.y, 4.*inset.x*inset.y, smoothstep(.62,1.4,max(aa.x,aa.y)));
    vec2 ribs = abs(fract(grid*vec2(.25,.20))-.5);
    float bevel = smoothstep(.44,.49,ribs.x);
    float seam = smoothstep(.35,.45,ribs.y);
    col *= (.76+.36*fac+.2*rnd) * (1.-seam*.36-bevel*.45);
    col += sky*ndl*bevel*.2 * (1.-seam);
    float rim = 1.-smoothstep(.0,.022,min(edge.x,edge.y));
    col += sky*rim*(ndl*.52+.058);
    // Rooftop hardware picks up a raking blue specular highlight.
    vec3 H = normalize(key + normalize(cameraPosition-wpos));
    col += vec3(.045,.116,.17)*pow(max(0.,dot(H,n)),24.)*(.14+fac*.86);
    if (type < .5 && abs(n.y)<.8) {
      float on = smoothstep(.67,.94,rnd*.67+fac*.44+floorRnd*.25-.12);
      float lit = on * (.24+1.24*pow(rnd,7.)) * (1.-.91*seam);
      vec3 cold = mix(glow, vec3(.21,.3,.42), .4);
      vec3 light = mix(cold,vec3(.6,.32,.16)*turnOn,step(.89,fac));
      float serial = step(.96,floorRnd) * step(.21,rnd);
      col += aperture * (light*lit + .003 + glow*serial*.53) * (1.-bevel*.87);
      float shaft = step(.9,hash(vec2(floor(grid.x*1.5),id*13.)));
      col += glow*shaft*(.034+.07*surge)*(1.-seam);
    }
  } else if (type < 2.5) {
    col = glow*(.6+.4*abs(n.z));
    if (pattern>.5) col *= mix(.02,1.,step(.33,fract(surface.x*8.+surface.y*6.)));
  } else if (type < 3.5) {
    if (n.z>.5) {
      vec2 coords = vec2((st.x+pattern)*.125, st.y);
      float lettering = texture2D(signs,coords).r;
      float scan = .86 + .14*sin(wpos.y*222.-clock*4.);
      float band = 1.-smoothstep(.0,.062,abs(fract(st.y-clock*.18)-.5));
      col = glow*(.011+smoothstep(.22,.66,lettering)*scan*(1.+.38*band));
      col *= 1.-.88*overload*step(.73,hash(vec2(floor(clock*9.+id),floor(st.y*21.))));
    }
  } else {
    col = glow * (.06 + pow(max(0.,sin(clock*2.6+id*77.)),7.));
  }
  vec3 fog = sky * (.93+.65*smoothstep(-8.,0.,wpos.y/(1.+dist*.08)));
  col = mix(col,fog*.95,haze);
  col += vec3(.012,.03,.07) * far*far;
  col += mix(vec3(1.,.014,.07),vec3(.006,.7,1.),step(.67,id))*info.w*.28;
  col = mix(col,col.bgr*vec3(1.7,.28,1.12),overload*(.6+.3*surge));
  if (ascend > .001) {
    float decay = ascend*1.28 + id*.28;
    col += glow*max(0.,decay-.94)*.72;
    col *= 1.-smoothstep(.47,1.25,decay);
  }
  gl_FragColor = vec4(col,1.);
}`

export function createCity(scene) {
  let rng=12848
  function random() {
    rng=(Math.imul(rng,1664525)+1013904223)>>>0
    return rng/4294967296
  }
  const range=(a,b)=>a+(b-a)*random()
  const choose=items=>items[Math.floor(random()*items.length)]
  const scale=(rgb,k)=>rgb.map(c=>c*k)
  const blue=[.028,.39,.82], ice=[.024,.83,1.26], pink=[1.48,.018,.38]
  const red=[2.91,.002,.013], violet=[.41,.05,1.05], white=[.53,.76,1.]
  const columns={origin:[],spin:[],sizeType:[],ink:[]}
  const identity=new THREE.Quaternion()
  const up = new THREE.Vector3(0,1,0)
  function box(x,y,z,wx,wy,wz,type=1,color=blue,variant=0,q=identity,id=random()) {
    columns.origin.push(x,y,z,id)
    columns.spin.push(q.x,q.y,q.z,q.w)
    columns.sizeType.push(wx,wy,wz,type)
    columns.ink.push(...color,variant)
  }
  function beam(a,b,r,type=1,color) {
    const dir=new THREE.Vector3().subVectors(b,a)
    const midpoint=new THREE.Vector3().addVectors(a,b).multiplyScalar(.5)
    const len=dir.length()
    const q=new THREE.Quaternion().setFromUnitVectors(up,dir.normalize())
    box(...midpoint,r,len,r,type,color,0,q)
  }
  function wire(a,b,sag,rad=.01) {
    let p=a
    for(let i=1;i<=16;i++) {
      const n=a.clone().lerp(b,i/16)
      n.y-=Math.sin(Math.PI*i/16)*sag
      beam(p,n,rad)
      p=n
    }
  }
  function spire(x,y,z,h,w,color) {
    box(x,y+h*.22,z,w,h*.44,w)
    box(x,y+h*.58,z,w*.39,h*.8,w*.39)
    box(x,y+h*.89,z,w*.12,h*.45,w*.12)
    if (w>.06) {
      for(let j=0;j<4;j++) {
        box(x,y+h*(.53+j*.091),z,w*.71,.024,w*.71, j===1?2:1,scale(color,.7))
      }
    }
    box(x,y+h*1.11,z,.018,.024,.018,4,scale(red,2.5))
  }
  function tower(px,py,z,width,level,sign=-1) {
    const k=(12-z)/12
    const x=px*k, y=py*k, w=width*k, d=w*range(.51,.92)
    const dir = x<0 ? 1:-1
    const tone=x<0?choose([ice,blue,white,blue]):choose([violet,blue,pink,white])
    const tint=scale(tone,range(.18,.57))
    const accent=choose([tone,tone,red,blue])
    const pattern=random()
    const near=level>=2
    const tiers=near ? 4 : level+1
    let yy=y
    for(let i=0;i<tiers;i++) {
      const h=i===tiers-1?yy+10*k:range(.42,1.36)*w
      if(h<=0 || yy < -6.8*k) break
      const tw=w*(i===0?range(.52,.89):range(.85,1.07))
      const td=d*(i===0?.73:1)
      const xx=x+dir*(w-tw)*range(-.4,.4)
      const face=z+td*.5
      box(xx,yy-h*.5,z,tw,h,td,0,tint,pattern)
      box(xx,yy-.035*k,z,tw*1.035,.07*k,td*1.04)
      if(level>0 || random()>.68) {
        const band=near?.013:.022
        box(xx,yy-.093*k,z,tw*1.007,band*k,td*1.012,2,scale(accent,range(.18,.92)),random())
      }
      if(near) {
        for(let j=0;j<4;j++) {
          const fx=xx+tw*(j/3-.5)
          box(fx,yy-h*.5,face,tw*range(.014,.036),h,.11*k)
          if(random()>.61)
            box(fx,yy-.29*h,face+.058*k,.013*k,h*.45,.012*k,2,scale(accent,.72),random())
        }
        for(let j=0;j<7;j++) {
          const bh=range(.008,.022)*k
          box(xx,yy-h*range(.05,.94),face,tw*range(.9,1.06),bh,.11*k)
        }
        // Projecting service towers, ventilation grilles, parapets.
        const fx=xx-dir*tw*.29
        box(fx,yy-h*.5,face+.065*k,tw*.135,h*.92,.16*k)
        for(let j=0;j<14;j++) {
          const by=yy-h*.12-j*.037*k
          if(by<yy-h)break
          box(fx,by,face+.15*k,tw*.13,.009*k,.014*k,j%5===0?2:1,scale(tone,.65))
        }
        if (i===0) {
          const state=rng
          // Roof handrails, switchgear and a slender bundle of exposed ducts.
          for(let j=0;j<14;j++){
            const xj=xx+tw*(j/13-.5)
            box(xj,yy+.029*k,face,.009*k,.068*k,.009*k)
            const h2=range(.035,.21)*k
            box(xj,yy+h2*.5,face-.09*k,range(.018,.064)*k,h2,.062*k)
            if(j%4===0)box(xj,yy+h2,face-.055*k,.025*k,.009*k,.009*k,2,scale(white,.9))
          }
          box(xx,yy+.062*k,face,tw,.008*k,.009*k)
          for(let j=0;j<3;j++){
            const xp=xx+dir*(tw*.25+j*.029*k)
            box(xp,yy-.48*h,face+.046*k,.016*k,.93*h,.019*k)
            box(xp,yy-.52*h,face+.058*k,.006*k,.81*h,.007*k,2,scale(tone,.14))
          }
          rng=state
        }
      }
      yy-=h
    }
    const cap=w*range(.19,.47)
    box(x,y+.052*k,z,cap,.13*k,d*.55)
    const masts = near ? 7 : 1
    for(let j=0;j<masts;j++) {
      if(j===0 && level===0 && random()>.38) break
      const xx=x+range(-.26,.26)*w
      const zz=z+range(-.21,.21)*d
      const h=range(.28,1.32)*k*(j===0?1:.46)
      spire(xx,y,zz,h,j===0?.067*k:.018*k,tone)
    }
    if(sign!==-1) {
      const sw=Math.min(.53*k,w*.31)
      const sx=x+dir*w*.455
      const sy=y-sw*2.7
      const sz=z+d*.5+.27*k
      const light=sign===0 ? scale(ice,1.26) : sign===1 ? scale(pink,1.02) :
        sign===4?scale(red,.42):scale(choose([ice,pink,violet]),.98)
      box(sx,sy,sz,sw*1.13,sw*4.24,.18*k)
      box(sx,sy,sz+.102*k,sw,sw*4,.03*k,3,light,sign)
      for(let j=0;j<5;j++) {
        box(sx-dir*sw*.5,sy+sw*(j-2),sz-.24*k,sw*1.18,.054*k,.4*k)
      }
      box(sx-dir*sw*.65,sy,sz,sw*.047,sw*4.21,.07*k,2,scale(light,.47))
    }
    return new THREE.Vector3(x,y-.33*k,z)
  }

  // A canyon descends below the central figure. Distant structures are kept
  // physically smaller than the towers flanking the camera.
  for(const z of [-62,-41,-28,-19,-12,-7]) {
    const factor=1-Math.abs(z)/68
    const step=.44+factor*.42
    for(let x=-15;x<15;x+=step*range(.83,1.27)) {
      const y=-3.24+Math.max(Math.abs(x)-1.6,0)*.29-factor*1.38+range(-1.8,.68)
      if(y < -5.58) continue
      tower(x,y,z+random(),range(.69,1.25)*step, z>-22?1:0,
        z>-30 && Math.abs(x)>4 && random()>.81?choose([2,3,5,6,7]):-1)
    }
  }

  for(const dir of [-1,1]) {
    const district=[
      [12,3.54,-3.2,2.37,5],
      [10.25,1.01,-3.1,1.48,-1],
      [8.68,dir<0?-2.38:-1.65,-3.8,1.72,-1],
      [7.31,dir<0?-3.06:-2.42,-2.84,1.38,-1],
      [6.31,dir<0?-2.18:-2.7,-2.27,1.23,dir<0?0:1],
      [5.26,dir<0?-3.08:-1.78,-2.2,1.04,dir<0?-1:2],
      [4.36,dir<0?-2.24:-3.6,-2.64,.82,dir<0?4:-1],
      [3.45,-3.95+random()*.61,-2.81,.81,-1],
      [2.72,-4.12,-2.76,.64,-1],
      [1.96,-4.71,-3.1,.56,-1],
      [1.34,-5.04,-3.47,.59,-1]
    ]
    let last
    district.forEach(([x,y,z,w,id],j)=>{
      const top=tower(x*dir,y,z,w,2,id)
      if(last && j<8) {
        for(let l=0;l<3;l++){
          wire(last,top,range(.36,1.72),.008+l*.003)
        }
      }
      last=top
    })
    tower(dir*9.42,dir<0?-1.74:-1.6,.69,1.92,2,dir<0?6:3)
    tower(dir*8.23,dir<0?-3.6:-3.95,1.78,2.08,2,-1)
    tower(dir*6.64,-4.17+range(-.48,.48),1.43,1.31,2,-1)
    tower(dir*5.38,-4.43,2.12,1.12,2,-1)
    tower(dir*4.21,-4.79,1.52,.97,2,-1)
    tower(dir*3.28,-4.96,1.72,.96,2,-1)
    for(let j=0;j<7;j++) {
      const a=new THREE.Vector3(dir*range(15.2,17), range(-2.3,2.8),range(.1,1.62))
      const [tx,ty,tz]=district[4+j%3]
      const k=(12-tz)/12
      const b=new THREE.Vector3(dir*tx*k, (ty-range(.3,.87))*k, tz)
      wire(a,b,range(.21,1.4),range(.006,.026))
    }
    // Suspended guideways and their running lights.
    for(let j=0;j<3;j++) {
      const a=new THREE.Vector3(dir*11,-2.13-j*.84,2.17)
      const b=new THREE.Vector3(dir*4.26,-5.58-j*.5,-2.81)
      beam(a,b,.032)
      a.y+=.105
      b.y+=.105
      beam(a,b,.015,2,scale(dir<0?blue:pink,.32))
      for(let l=0;l<27;l++) {
        const m=a.clone().lerp(b,l/27)
        box(...m,.017,.023,.025,2,scale(white,1.24))
      }
      const state=rng
      const c=a.clone(),d=b.clone()
      c.y-=.068
      d.y-=.068
      beam(c,d,.017)
      for(let l=0;l<70;l++){
        const top=a.clone().lerp(b,l/70)
        const foot=a.clone().lerp(b,(l+1)/70)
        foot.y-=.105
        beam(top,foot,.012)
        if(l%4===0) {
          const bracket=top.clone()
          bracket.y-=.142
          beam(top,bracket,.016)
        }
      }
      rng=state
    }
  }
  for(let j=0;j<135;j++) {
    const id=random()
    const z=range(-13,1)
    const y=j<108?range(-6.48,-2.3):range(-1.8,3.22)
    const vel=Math.sign(id-.5)
    const f=range(.31,1.22)
    const tone=choose([ice,white,red,pink])
    const part=(x,dy,dz,w,h,d,type,color)=>box(x*f*vel,y+dy*f,z+dz*f,w*f,h*f,d*f,5+type,color,0,identity,id)
    part(0,0,0,.17,.038,.067,1)
    part(.018,.024,0,.094,.021,.043,1)
    part(.082,0,.022,.053,.019,.05,2,scale(white,3.67))
    part(-.087,.002,.019,.041,.022,.05,2,scale(tone,2.72))
    part(-.167,.005,.019,.147,.008,.01,2,scale(tone,.47))
  }
  const unit=new THREE.BoxGeometry()
  const geometry=new THREE.InstancedBufferGeometry()
  geometry.index=unit.index
  for(const key of ['position','uv','normal']) geometry.setAttribute(key,unit.attributes[key])
  geometry.instanceCount=columns.origin.length/4
  // Submit nearer geometry first to minimize the shading cost of the
  // overlapping streets and service modules behind it.
  const order=Array.from({length:geometry.instanceCount},(_,i)=>i)
  order.sort((a,b)=>columns.origin[b*4+2]-columns.origin[a*4+2])
  for(const [key,values] of Object.entries(columns)){
    const sorted = new Float32Array(values.length)
    for(let i=0;i<order.length;i++) {
      for(let j=0;j<4;j++) sorted[4*i+j]=values[4*order[i]+j]
    }
    geometry.setAttribute(key,new THREE.InstancedBufferAttribute(sorted,4))
  }
  const uniforms={signs:{value:marquees()}}
  for(const key of ['clock','overload','ascend','beat','awake','burst','energy']) uniforms[key]={value:0}
  const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms})
  const mesh=new THREE.Mesh(geometry,material)
  mesh.name='新東京 | suspended district'
  mesh.frustumCulled=false
  scene.add(mesh)
  return s=>{
    mesh.visible = s.transcend < .995
    uniforms.clock.value=s.t
    uniforms.overload.value=s.overload
    uniforms.ascend.value=s.transcend
    uniforms.awake.value=s.awake
    uniforms.beat.value=s.pulse
    uniforms.burst.value=s.blast
    uniforms.energy.value=s.charge
  }
}
