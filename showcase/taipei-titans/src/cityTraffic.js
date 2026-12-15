import * as T from 'three'
import {Batch,ring} from './cityMesh.js'
const {PI,sin,cos,max,min}=Math
const amber=[3.4,1.3,.33],red=[3.9,.032,.008],green=[.004,2.35,.72],head=[2.9,3.1,3.22]
const black=0x111822,metal=0x606569,chrome=0xb3c1c5,glass=0x172838
const front=[6,5.4,4.8],back=[4.5,.012,.01]

// Roadside trees have actual branch geometry and three crossing cutout
// cards per crown. Generate the twig / leaf mask once for all trees.
function leaves(rand){
  const c=document.createElement('canvas');c.width=c.height=256
  const g=c.getContext('2d')
  for(let j=0;j<88;j++){
    const a=rand()*PI*2,d=rand()**.5*104*(.89+.105*cos(5*a))
    const x=128+cos(a)*d,y=130+sin(a)*d*(1+.12*sin(4*a))
    for(let i=0;i<82;i++) {
      const dx=rand()*49-24,dy=rand()*43-21
      const l=22+rand()*17-y*.077
      g.fillStyle='hsl('+(105+rand()*51)+', '+(20+rand()*22)+'%, '+l+'%)'
      g.beginPath();g.ellipse(x+dx,y+dy,1+rand()*4,1+rand()*5,rand()*PI,0,PI*2);g.fill()
    }
  }
  const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace
  return new T.MeshStandardMaterial({map:t,side:T.DoubleSide,alphaTest:.19,roughness:.91,emissive:0x0d1514})
}

function furnishing(group,rng,paint,lamp,board) {
  const stone=new Batch(),bulbs=new Batch(),signs=new Batch(),trees=new Batch()
  const props=[],sets=[stone,bulbs,signs,trees]
  // Store the spans of street fixtures in the merged batches so that
  // each can bend independently without a separate draw call.
  function fixture(x,z) {
    const starts=sets.map(s=>s.p.length)
    return ()=>{
      props.push({x,z,age:-1,axis:new T.Vector3(),ranges:sets.map((s,i)=>({
        id:i,start:starts[i],length:s.p.length-starts[i]
      })).filter(r=>r.length)})
    }
  }
  function tree(x,z,h) {
    const finish=fixture(x,z)
    stone.box(x,.264*h,z,.026,.528*h,.026,0x342b29)
    for(let k=0;k<3;k++){
      const a=PI*k/3+x,dx=.412*h*cos(a),dz=.412*h*sin(a)
      stone.rod([x,h*.31,z],[x+dx*.5,h*.59,z+dz*.5],.016,0x3e352d)
      trees.quad([x-dx,.26*h,z-dz],[x+dx,.26*h,z+dz],[x+dx,1.02*h,z+dz],[x-dx,1.02*h,z-dz])
      const u=x+.52*dx,v=z+.52*dz
      trees.quad([u-dz*.51,.42*h,v+dx*.51],[u+dz*.51,.42*h,v-dx*.51],
        [u+dz*.51,.88*h,v-dx*.51],[u-dz*.51,.88*h,v+dx*.51])
    }
    finish()
  }
  function signals(x,z,dir,index) {
    const finish=fixture(x,z)
    stone.box(x,.195,z,.019,.39,.019,metal)
    stone.box(x,.068,z,.032,.136,.032,black)
    for(let i=0;i<4;i++)stone.box(x,.026+.027*i,z,.034,.011,.034,0xb97b28)
    stone.box(x+dir*.354,.371,z,.726,.014,.017,metal)
    stone.rod([x,.278,z],[x+dir*.171,.371,z],.012,metal)
    stone.box(x+dir*.588,.33,z,.155,.068,.042,black)
    for(let i=0;i<3;i++) {
      const a=x+dir*.588+(i-1)*.049
      stone.box(a,.332,z+.025,.04,.04,.025,0x172321,0,.009)
      bulbs.box(a,.332,z+.039,.031,.031,.009,i===0&&dir===1?red:i===2&&dir===-1?green:0x221d1a,0,.006)
    }
    signs.label(index,x+dir*.258,.31,z+.02,.412,.098)
    stone.box(x+dir*.258,.31,z,.419,.103,.034,0x495154)
    stone.box(x,.163,z,.042,.077,.046,black)
    bulbs.box(x,.174,z+.027,.027,.026,.01,dir>0?green:red)
    finish()
  }
  function streetlight(x,z,side) {
    const finish=fixture(x,z)
    stone.box(x,.296,z,.021,.592,.021,metal)
    stone.box(x,.056,z,.035,.112,.035,black)
    stone.rod([x,.586,z],[x,.641,z+side*.166],.017,metal)
    stone.box(x,.641,z+side*.198,.048,.028,.131,metal)
    bulbs.box(x,.624,z+side*.198,.051,.017,.122,rng()<.73?amber:head)
    finish()
  }
  for(let i=-2;i<2;i++){
    const x=10*i
    for(const side of [-1,1]) {
      const z=side*1.73
      // Curb profiles, steel balusters, ventilation cabinets and planters.
      for(const dz of [1.68,4.23,5.74])stone.box(x+5,.009,dz*side,7.19,.019,.075,0x62696a)
      for(let j=0;j<18;j++){
        const u=x+1.69+j*.384
        if(j%7<4){
          stone.box(u,.045,side*1.718,.014,.09,.014,metal)
          stone.box(u+.19,.091,side*1.718,.394,.012,.012,metal)
          stone.box(u+.19,.048,side*1.718,.394,.01,.01,metal)
        }
        if(j%6===2){
          stone.box(u,.081,side*2.094,.119,.162,.082,0x36544f)
          stone.box(u,.171,side*2.094,.127,.023,.095,0x40494d)
        }
        if(j%3===1){
          stone.box(u,.047,side*4.17,.36,.094,.147,0x656261)
          stone.box(u,.12,side*4.17,.357,.065,.144,0x253329,.011,.037)
        }
      }
      for(let j=0;j<4;j++) {
        streetlight(x+1.87+j*2.12,z,-side)
        if(side<0)tree(x+2.21+j*1.84,z-.39,.39+rng()*.32)
      }
      signals(x+side*1.37,z,-side,(i+2)%4)
      signals(x+side*1.37,z*2.53,-side,side<0?29:30)
      for(let j=0;j<8;j++) {
        const u=x+1.74+j*.935
        streetlight(u,side*5.62,-side)
        tree(u+.18+rng()*.24,side*(5.72+rng()*.29),.41+rng()*.48)
      }
      if(side<0){
        for(let j=0;j<=3;j++){
          const u=x+1.49+j*2.33
          stone.box(u,.423,-5.89,.031,.846,.031,0x514b46)
          stone.box(u,.759,-5.89,.22,.026,.03,metal)
          stone.box(u,.513,-5.86,.096,.184,.104,metal,0,.025)
          if(j===3)break
          for(let cable=0;cable<3;cable++)for(let seg=0;seg<8;seg++){
            const point=s=>[u+s*2.33/8,.751-.05*cable-(.052+cable*.029)*sin(PI*s/8),-5.88-.038*cable]
            stone.rod(point(seg),point(seg+1),.007,0x161c20)
          }
        }
      }
      if(i!==0||side<0) {
        const u=x+4.87,v=side*4.02
        stone.box(u,.238,v,.71,.02,.167,metal)
        for(const k of [-1,1])stone.box(u+k*.303,.115,v,.02,.23,.021,metal)
        bulbs.box(u,.214,v,.666,.012,.076,head)
        signs.label(side>0?4:7,u,.168,v+.055,.572,.104)
        stone.box(u,.068,v,.46,.023,.073,black)
      }
    }
  }
  // Irregular roadside fragments break up the broad flat boulevard.
  for(let i=0;i<169;i++) {
    const x=38*rng()-19,z=(rng()>.5?1:-1)*(rng()>.52?1.63:4.27)
    for(let j=0;j<6;j++){
      const d=.014+.084*rng()
      stone.box(x+.32*rng(),d*.153,z+.64*rng()-.32,d*1.36,d*.36,d*.91,
        [0x343437,0x5e5b58,0x282a31,0x948877][j%4],rng()*PI)
    }
  }
  const meshes=[
    stone.add(group,paint,'車站 • 路燈 • 號誌',true),
    bulbs.add(group,lamp,'路燈與信號燈'),
    signs.add(group,board,'道路指標'),
    trees.add(group,leaves(rng),'行道樹')
  ]
  const attrs=meshes.map(m=>m.geometry.attributes)
  for(const item of props)for(const r of item.ranges){
    const a=attrs[r.id]
    r.position=a.position.array.slice(r.start,r.start+r.length)
    r.normal=a.normal.array.slice(r.start,r.start+r.length)
  }
  const v=new T.Vector3(),q=new T.Quaternion()
  function tilt(item,a) {
    q.setFromAxisAngle(item.axis,a)
    for(const r of item.ranges) {
      const {position,normal}=attrs[r.id]
      for(let i=0;i<r.length;i+=3){
        v.fromArray(r.position,i);v.x-=item.x;v.z-=item.z
        v.applyQuaternion(q);v.x+=item.x;v.z+=item.z;if(a!==0)v.y=max(.003,v.y)
        v.toArray(position.array,r.start+i)
        v.fromArray(r.normal,i).applyQuaternion(q).toArray(normal.array,r.start+i)
      }
      for(const attribute of [position,normal]){
        attribute.addUpdateRange(r.start,r.length);attribute.needsUpdate=true
      }
    }
  }
  return {
    impact(x,z,power) {
      for(const item of props) {
        const dx=item.x-x,dz=item.z-z
        if(item.age>=0||Math.hypot(dx,dz)>power*2.24)continue
        item.age=0;item.axis.set(dz,0,-dx).normalize()
      }
    },
    update(dt){
      if(dt<=0)return
      for(const item of props) {
        if(item.age<0||item.age>.72)continue
        item.age+=dt
        const t=min(1,item.age/.55)
        tilt(item,1.47*t*t-.068*sin(max(0,min(1,(item.age-.55)/.17))*PI))
      }
    },
    reset(){
      for(const item of props)if(item.age>=0){tilt(item,0);item.age=-1}
    }
  }
}

function vehicle(kind) {
  const b=new Batch()
  const wheel=(x,y,z,r,w)=>{
    const q=[[.4,1],[1,.4],[1,-.4],[.4,-1],[-.4,-1],[-1,-.4],[-1,.4],[-.4,1]]
    const wheelFace=(z,r)=>q.map(([a,d])=>[x+a*r,y+d*r,z])
    const a=wheelFace(z-w/2,r),c=wheelFace(z+w/2,r)
    b.span(a,c,black)
    b.cap(c.reverse(),black); b.cap(a,black)
    b.cap(wheelFace(z+w*.521,r*.56).reverse(),metal); b.cap(wheelFace(z-w*.521,r*.56),metal)
  }
  if(kind==='scooter') {
    for(const s of [-1,1])wheel(.044*s,.018,0,.018,.014)
    b.box(0,.027,0,.081,.014,.029,metal)
    b.box(-.023,.04,0,.066,.029,.032,0x542c2a)
    b.box(-.027,.056,0,.069,.015,.033,black)
    b.rod([.036,.03,0],[.028,.077,0],.017,0x542c2a,.029)
    b.box(.022,.075,0,.012,.011,.052,black)
    b.box(.037,.073,0,.011,.014,.019,front)
    b.box(-.057,.047,0,.006,.009,.019,back)
    return b.geometry()
  }
  const bus=kind==='bus',taxi=kind==='taxi'
  const color=bus?0xe4dfce:taxi?0xf3ab11:kind==='silver'?0x95a3ad:0x2a3540
  const w=bus?.62:.254,d=bus?.146:.112,r=bus?.031:.019
  b.box(0,bus?.066:.039,0,w,bus?.084:.047,d,color,0,.014,true)
  b.box(0,.024,0,w+.006,.018,d-.004,metal)
  if(bus) {
    b.box(0,.132,0,w,.065,d,glass,0,.012)
    b.box(0,.173,0,w,.023,d,color,0,.014)
    b.box(-.056,.19,0,.21,.021,.122,metal)
    b.box(0,.073,0,w+.005,.035,d+.005,0x177069)
    for(let i=0;i<8;i++)b.box((i-3.5)*.079,.131,0,.009,.066,d+.003,metal)
    for(let k of [-1,1])b.box(.2,.132,k*d*.51,.138,.015,.007,amber)
  }else {
    b.span(ring(-.006,.06,0,.181,.107,0,.015),ring(-.018,.102,0,.113,.09,0,.013),glass)
    b.box(-.018,.103,0,.114,.008,.092,color,0,.016)
    b.box(-.016,.078,0,.009,.04,.105,color)
    b.box(-.118,.068,0,.022,.01,.093,color)
    if(taxi)b.box(-.017,.113,0,.019,.016,.054,amber)
  }
  for(const s of [-1,1]){
    for(const k of [-1,1])wheel(k*w*.313,r,s*d*.475,r,.018)
    b.box(w*.5,bus?.059:.048,s*d*.3,.009,.014,.029,front)
    b.box(-w*.5,bus?.064:.049,s*d*.321,.01,.016,.026,back)
    b.box(w*.272,.074,s*d*.538,.023,.01,.019,metal)
  }
  return b.geometry()
}

function crater(rng) {
  const c=document.createElement('canvas');c.width=c.height=512
  const g=c.getContext('2d')
  const rad=g.createRadialGradient(256,256,0,256,256,222)
  rad.addColorStop(0,'#060708fb');rad.addColorStop(.36,'#100f10dc');rad.addColorStop(1,'#15161300')
  g.fillStyle=rad;g.fillRect(0,0,512,512)
  for(let i=0;i<42;i++) {
    const a=i*PI/21,d=rng()*146+71
    let x=256,y=256
    for(let k=0;k<11;k++) {
      const dx=x+d*cos(a)/11+18*rng()-9,dy=y+d*sin(a)/11+18*rng()-9
      g.lineWidth=(11-k)*.44
      g.beginPath();g.moveTo(x,y);g.lineTo(dx,dy);g.strokeStyle='#06090bef';g.stroke()
      x=dx;y=dy
      if(rng()>.38)g.fillStyle='#100e10b5'
      else g.fillStyle='#82705d78'
      g.fillRect(x+rng()*20,y+rng()*20,rng()*7,rng()*6)
    }
  }
  const map=new T.CanvasTexture(c); map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
}

export function streetLife(group,rng,paint,lamp,board) {
  const fixtures=furnishing(group,rng,paint,lamp,board)
  const dummy=new T.Object3D()
  const fleet=[],loose=[]
  const marks=new T.InstancedMesh(new T.PlaneGeometry(),crater(rng),32)
  marks.count=0; marks.frustumCulled=false; marks.name='路面龜裂'; group.add(marks)
  let burned=0
  function instances(g,m,n,name) {
    const mesh=new T.InstancedMesh(g,m,n)
    mesh.name=name; mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    return mesh
  }
  const trafficMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.34})
  trafficMaterial.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
    if(max(max(vColor.r,vColor.g),vColor.b)>1.1)totalEmissiveRadiance+=vColor.rgb;
    `)
  }
  const kinds=['taxi','silver','navy','bus','scooter']
  const rows=[.213,.538,.835,1.223,4.642,5.171]
  const cars=kinds.map(()=>[])
  for(const sign of [-1,1])for(let row=0;row<rows.length;row++){
    const n=row===3?4:row===2?13:8
    const lane=[]
    for(let i=0;i<n;i++) {
      const x=-21+42*(i+.16+rng()*.54)/n
      const type=row===3?3:row===2?4:Math.floor(rng()*3)
      const vehicle={x,z:rows[row]*sign,sign,v:sign*(.97-.095*row),lane,length:type===3?.64:type===4?.145:.285}
      cars[type].push(vehicle);lane.push(vehicle)
    }
  }
  for(let i=-2;i<2;i++)for(let j=0;j<9;j++)
    cars[4].push({x:i*10+2.02+j*.097,z:4.02,sign:1,v:0})
  kinds.forEach((kind,i)=>{
    const list=cars[i],mesh=instances(vehicle(kind),trafficMaterial,list.length,kind)
    mesh.castShadow=true
    for(const a of list){
      a.start=a.x;a.yaw=a.v?a.sign>0?0:PI:PI*.28
    }
    fleet.push({mesh,list})
  })
  function particleSet(g,m,n,name) {
    const mesh=instances(g,m,n,name)
    const pool={mesh,list:Array.from({length:n},()=>({active:false})),cursor:0}
    loose.push(pool)
    return pool
  }
  const chunks=particleSet(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({color:0x393736,roughness:.91}),240,'路面碎塊')
  const chips=particleSet(new T.TetrahedronGeometry(1),new T.MeshStandardMaterial({color:0xa6c9d4,metalness:.67,roughness:.11}),220,'玻璃碎片')
  function throwParticle(pool,x,y,z,s,vx,vy,vz) {
    const p=pool.list[pool.cursor++%pool.list.length]
    Object.assign(p,{active:true,x,y,z,s,vx,vy,vz,r:rng()*5,w:rng()*12-6})
  }
  function shatter(x,h,z,w) {
    for(let i=0;i<63;i++)throwParticle(chips,x+(rng()-.5)*w,h*(.44+.5*rng()),z+.035,.019+rng()*.061,rng()*3-1.5,rng()*2.67,rng()*3.11)
  }
  function fling(a,dx,dz,d,speed) {
    a.vx=dx*speed/max(.35,d);a.vz=dz*speed/max(.35,d);a.vy=speed*(.65+rng()*.72)
    a.w=(rng()-.5)*14;a.damaged=true
  }
  function impact(x,z,power) {
    fixtures.impact(x,z,power)
    for(const {list} of fleet)for(const a of list) {
      const dx=a.x-x,dz=a.z-z,d=Math.hypot(dx,dz)
      if(d>power*1.88+.36||a.y>.08)continue
      const speed=max(1.62,3.21*power-d*.65)
      fling(a,dx,dz,d,speed)
    }
    const r=power*.91+.52
    dummy.position.set(x,.006+(burned%32)*.00009,z)
    dummy.rotation.set(-PI/2,0,rng()*PI*2)
    dummy.scale.set(r*1.55,r*1.29,1);dummy.updateMatrix()
    marks.setMatrixAt(burned++%32,dummy.matrix);marks.count=min(32,burned);marks.instanceMatrix.needsUpdate=true
    for(let i=0;i<11+power*11;i++){
      const a=i*2.4, v=.38+power*rng()*1.64,s=.018+rng()*.085
      throwParticle(chunks,x+.19*cos(a),s,z+.19*sin(a),s,v*cos(a),power*2.1*rng(),v*sin(a))
    }
  }
  function update(dt,time,fighters) {
    fixtures.update(dt)
    dummy.scale.setScalar(1)
    for(const {mesh,list} of fleet){
      for(let i=0;i<list.length;i++) {
        const a=list[i]
        if(!a.damaged && a.v) {
          // Approach the footprint in a queue. A dashing titan can launch
          // vehicles before the larger impact wave reaches the street.
          let gap=2
          for(const b of a.lane) {
            if(a===b||b.damaged)continue
            const lead=(b.x-a.x)*a.sign
            if(lead>0)gap=min(gap,lead-.5*(a.length+b.length)-.079)
          }
          if(fighters)for(const f of fighters){
            const dx=a.x-f.x,dz=a.z-f.z,dist=Math.hypot(dx,dz)
            const radius=1.35+(1-(f.transform??1))*(f.id===1?5.23:.98)
            if(dist<1.27 && f.transform===1 && Math.hypot(f.vx||0,f.vz||0)>2.1) {
              fling(a,dx,dz,dist,3.42)
              break
            }
            if(Math.abs(dz)<radius && dx*a.sign<0)gap=min(gap,-dx*a.sign-radius-.23)
          }
          a.x+=a.v*dt*min(1,max(0,gap*2.5))
          if(a.x>21)a.x-=42
          if(a.x< -21)a.x+=42
        }else if(a.y>.001||a.vy>0) {
          a.x+=a.vx*dt;a.z+=a.vz*dt;a.y+=a.vy*dt;a.vy-=13.8*dt;a.rot+=a.w*dt
          if(a.y<=0){
            a.vy=Math.abs(a.vy)>.85?-a.vy*.22:0;a.vx*=.23;a.vz*=.23
            a.y=0;a.rot=Math.round(a.rot/PI)*PI
          }
        }
        dummy.position.set(a.x,a.y+(cos(a.rot)<0?.092:0),a.z)
        dummy.rotation.set(a.rot,a.yaw+a.rot*.24,sin(a.rot)*.7)
        dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
    for(const {mesh,list} of loose) {
      let count=0
      for(const a of list) {
        if(!a.active)continue
        if(a.y>a.s*.31||a.vy>0) {
          a.x+=a.vx*dt;a.z+=a.vz*dt;a.y+=a.vy*dt;a.vy-=12.1*dt;a.r+=a.w*dt
          if(a.y<a.s*.31) {
            a.y=a.s*.31;a.vy=Math.abs(a.vy)>1?-a.vy*.23:0;a.vx*=.37;a.vz*=.37
          }
        }
        dummy.position.set(a.x,a.y,a.z)
        dummy.rotation.set(a.r,a.r*1.72,a.r*.55)
        dummy.scale.set(a.s,a.s*(mesh===chips.mesh?.13:.49),a.s*.76)
        dummy.updateMatrix();mesh.setMatrixAt(count++,dummy.matrix)
      }
      mesh.count=count;mesh.instanceMatrix.needsUpdate=count>0
    }
  }
  function reset(){
    fixtures.reset()
    for(const {list} of fleet)for(const a of list) {
      if(a.startZ==null)a.startZ=a.z
      Object.assign(a,{x:a.start,z:a.startZ,rot:0,y:0,damaged:false,vx:0,vy:0,vz:0})
    }
    for(const p of loose) {
      p.cursor=0
      for(const a of p.list)a.active=false
    }
    marks.count=burned=0
    update(0)
  }
  reset()
  return {update,reset,shatter,impact}
}
