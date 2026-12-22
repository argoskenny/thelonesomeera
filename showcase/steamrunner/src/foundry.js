import {softenBoundary} from './shadows.js'
import * as T from 'three'
import {createDressing,rooftop} from './ironwork.js'
import {Bricklayer as B,paint,ink,girder,steel,copper,bronze,brass,gold,stone,ash,roof,masonry,ironClad,mahogany,tank,patina,clock,lantern,hot,red,cloth,belfry,residences} from './cityMasonry.js'
import {LIGHT,SLATE,IRON,BOILER,randomStream} from './cityMaterials.js'
import {center,surface,pressure} from './course.js'
import flooring from '../assets/iron.png'
const pi=Math.PI,rnd=randomStream(11684)
const vermilion=paint(0xe72e17,IRON,.04,.1),ruby=paint(0x8a1712,BOILER,.34),cream=paint(0xffedb3,LIGHT,.23,.76)
const black=paint(0x1f2226,LIGHT,.34)
const rivet=(b,x,y,z,r=.073)=>b.at(x,y,z,0,()=>b.drum(0,0,0,r,.047,brass,8,r*.82),pi/2)
function turn(b,x,y,z,r,t,col,n=28){
 b.at(x,y,z,0,()=>b.drum(0,0,0,r,t,col,n),pi/2)
}
function wheel(b,r,depth,teeth,color){
 const nd=teeth*2
 for(let i=0;i<nd;i++){
   const a=i*2*pi/nd
   b.at(0,0,0,0,()=>{
     b.box(r*.84,0,0,r*.22,5.98*r/nd,depth,color)
     b.box(r*.91,0,0,r*.02,5.98*r/nd,depth*1.05,brass)
     if(i%2===0){
      b.box(r*.955,0,0,r*.13,5*r/nd,depth*.88,steel)
      rivet(b,r*.808,0,depth*.51,r*.024)
     }
   },0,a)
 }
 for(let i=0;i<8;i++) b.at(0,0,0,0,()=>{
   b.box(0,r*.46,0,r*.11,.63*r,depth*.86,color)
   b.box(0,r*.48,0,r*.044,.61*r,depth*.9,bronze)
 },0,i*pi/4)
 turn(b,0,0,0,r*.28,depth*1.25,ink)
 turn(b,0,0,0,r*.24,depth*1.4,brass)
 turn(b,0,0,0,r*.17,depth*1.46,bronze,12)
 turn(b,0,0,0,r*.078,depth*1.5,steel,8)
}
function chain(b,x,z,y,len){
 b.drum(x,y+len/2,z,.045,len,ink,6)
 for(let j=0;j<len;j+=1)b.drum(x,y+j,z,.072,.235,bronze,7)
}
function lamp(b,x,y,z,height=1){
 b.at(x,y,z,0,()=>{
   b.drum(0,height/2,0,.045,height,bronze,8)
   b.drum(0,.12,0,.147,.24,ink,8,.094)
   for(const h of [.23,height-.1,height])b.drum(0,h,0,.106,.05,brass,8)
   b.drum(0,height+.21,0,.105,.35,lantern,8,.16)
   for(const i of [-1,1])for(const j of [-1,1])b.tie(.077*i,height+.02,.077*j,.11*i,height+.39,.11*j,.022,bronze)
   b.drum(0,height+.4,0,.215,.124,ink,8,.08)
   b.drum(0,height+.49,0,.097,.063,brass,8)
   b.drum(0,height+.56,0,.05,.113,bronze,8,0)
 })
}
function chevron(b,x,y,z,r,up=1){
 for(const side of [-1,1])b.tie(x+side*r*.65,y-r*.22*up,z,x,y+r*.23*up,z,.14*r,cream,.026)
}
function boiler(b,x,y,z,r,h){
 b.at(x,y,z,0,()=>{
   b.drum(0,h*.47,0,r,h*.94,tank,18,r,true,3,h/2)
   b.drum(0,h,0,r,h*.12,mahogany,18,.7*r)
   b.drum(0,h*1.08,0,.7*r,h*.04,bronze,18,.48*r)
   for(const k of [.06,.24,.83,.94])b.drum(0,h*k,0,r*1.035,.12,brass,18)
   for(const k of [-.65,.72]){
     const d=Math.sqrt(1-k*k)*r+.13
     b.drum(r*k,h*.61,d,.096,h*1.22,copper,9)
     for(let i=.4;i<h;i+=1)b.drum(r*k,i,d,.13,.108,brass,9)
   }
   const level=h*.55
   turn(b,0,level,r,r*.38,.21,ink)
   turn(b,0,level,r+.103,r*.32,.07,brass)
   turn(b,0,level,r+.17,r*.245,.083,lantern)
   for(let i=-2;i<=2;i++)b.box(0,level+i*.078*r,r+.23,r*.61,.05,.08,bronze)
 })
}
const arc=paint(0x66ebff,LIGHT,.02,5.4)
function rainDeck(texture,storm){
 const m=new T.MeshPhysicalMaterial({map:texture,bumpMap:texture,bumpScale:.042,roughness:.56,metalness:.48,clearcoat:.23,clearcoatRoughness:.31})
 m.onBeforeCompile=s=>{
    softenBoundary(s)
  s.uniforms.stormDeck={value:storm}
  s.fragmentShader='uniform bool stormDeck;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
    vec2 rainUV=vMapUv*.18;
    float wet=smoothstep(.07,.139,texture2D(map,rainUV).g+.26*texture2D(map,vMapUv*.87).g);
    float roughnessFactor=mix(.61,.236,wet);
    diffuseColor.rgb*=mix(vec3(.59,.94,1.25),vec3(.36,.52,.68),wet);`)
   .replace('#include <opaque_fragment>',`
    // Distant reflected lanterns broken up by puddle ripples.
    vec3 refl=normalize(reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix));
    float sunDot=max(dot(refl,normalize((stormDeck?vec3(.189,.419,-1.):vec3(.284,.324,-1.)))),0.);
    outgoingLight+=keyVisibility*wet*pow(sunDot,30.)*(stormDeck?vec3(.093,.31,.59):vec3(.8,.32,.095))*.58;
    if(stormDeck){
      // Long light streaks broken up by oil and riveted plates.
      float streak=pow(1.-abs(refl.x),8.);
      float bars=pow(abs(sin((refl.x+refl.y*.13)*17.)),14.);
      outgoingLight+=vec3(.13,.37,.47)*wet*streak*bars*max(0.,-refl.z)*.27;
    }
    outgoingLight=outgoingLight/(1.+outgoingLight*.23);
    #include <opaque_fragment>`)
 }
 return m
}
function makeRamp(mesh,d){
 mesh.rotation.x=-Math.PI*.5+Math.atan2(d.end-d.y,d.b-d.a)
 mesh.position.set(d.x,(d.y+d.end)*.5,-center(d))
 mesh.receiveShadow=true
}
function frame(b,d,storm=false){
 const {a,b:end,w,type,x}=d,half=w/2,L=end-a
 const high=type==='roof'||type==='tower'
 b.at(x,(d.y+d.end)/2,-center(d),0,()=>{
   if(type==='roof')rooftop(b,d)
   if(high){
    b.box(0,-14.56,0,w-.4,28,L-.29,residences[(Math.abs(a)*7)%5|0],Math.round(w/3.3),7,Math.round(L/3.3))
    for(const u of [-1,1]){
     b.box(0,-.62,u*(L*.5-.1),w,.18,.18,copper)
     b.box(u*(half-.19),-.4,0,.47,.64,L,masonry,1,1,L/4)
    }
   }
   b.box(0,-.332,0,w,.64,L,high?masonry:girder,w/4,.5,L/4)
   for(const side of [-1,1]){
    const e=side*(half-.18)
    b.box(e,-.052,0,.38,.11,L,bronze,1,1,L*.55)
    b.box(e-side*.31,.002,0,.034,.018,L,brass)
    b.box(e-side*.42,.002,0,.016,.018,L,brass)
    b.box(e+side*.2,-.29,0,.12,.4,L,ink,1,1,L/4)
    if(!high){
     b.at(e,-.59,0,0,()=>{
       b.drum(0,0,0,.16,L,copper,10,.16,true,1,L*.26)
       for(let f=-L/2+.28;f<L/2;f+=1.88)b.drum(0,f,0,.211,.119,brass,10)
     },pi/2)
     for(let z=-L/2+1.15;z<L/2-1;z+=2.4){
       b.box(e,-1.6,z,.24,2.05,.24,steel)
       b.tie(e,-.49,z-1.22,e,-2.5,z+1.22,.15,bronze)
       b.tie(e,-.49,z+1.22,e,-2.5,z-1.22,.15,bronze)
     }
     b.box(e,-2.56,0,.34,.28,L,girder)
    }
    for(let z=-L/2+.5;z<L/2;z+=.54)b.drum(e,.007,z,.056,.04,brass,6)
    if(type==='lift'){
     for(const z of [-L/2+.76,L/2-.76]){
       const rise=storm?6.45:18
       chain(b,e,z,-.35,rise)
       if(storm){
         turn(b,e,rise-.35,z,.4,.81,bronze,14)
         turn(b,e,rise-.35,z,.27,.88,brass,14)
         b.box(e,rise-.35,z,.38,.36,1.18,ink)
       }
     }
    }
    if(type==='walk'){
     for(let i=-L/2;i<=L/2;i+=1.5)b.box(e,.35,i,.075,.9,.08,ink)
     b.box(e,.8,0,.07,.077,L,copper)
    }
    if(type!=='break'&&type!=='walk'){
      if(L>12&&type!=='train')lamp(b,e+side*.22,0,L*.5-.92,high?1.52:.68)
      if(type!=='train')for(let f=-L/2+3;f<L/2-3;f+=5.6)b.box(e,.025,f,.136,.035,.48,lantern)
    }
   }
   if(type==='lift'&&storm){
     for(const z of [-L/2+.76,L/2-.76])b.box(0,6.38,z,w+.64,.35,.53,steel)
   }
   if(type==='train'){
     for(let k=-6;k<=6;k+=3){
       b.box(0,.007,k,4.83,.032,.19,girder)
       for(let side of [-1,1]){
        b.box(side*1.8,.03,k,.81,.038,.093,bronze)
        b.drum(side*2.26,.021,k,.089,.067,brass,8)
       }
     }
     b.box(0,-2.5,0,6.46,4.3,L-.14,mahogany,2,1,5)
     for(let side of [-1,1]){
      b.box(3.13*side,-.95,0,.54,.29,L,bronze)
      b.box(2.57*side,.033,0,.17,.071,L,brass)
      for(let f=-6;f<=6;f+=2){
       b.box(3.24*side,-2.5,f,.066,1.7,1.4,brass)
       b.box(3.28*side,-2.5,f,.07,1.47,1.2,lantern)
       for(let h of [-.4,.4])b.box(3.33*side,-2.5+h,f,.058,.089,1.3,ink)
       b.box(2.94*side,.028,f,.52,.077,1.27,girder)
       for(let k=-3;k<=3;k++)b.box(2.94*side,.074,f+.16*k,.36,.03,.068,ink)
      }
      b.box(0,-.122,side*(L*.5-.12),w,.35,.26,copper)
     }
   }
   if(type==='break'){
      for(let i=-2;i<3;i++)b.box(0,.002,i*L/5,w-.8,.017,.1,bronze)
   }
   if(type!=='train'&&type!=='break'&&type!=='walk'){
    for(const side of [-1,1]){
     const edge=side*(L*.5-.13)
     b.box(0,-.08,edge,w,.18,.26,brass,w,.5)
     for(let f=-half+.4;f<=half-.4;f+=.38)b.drum(f,.013,edge,.046,.018,bronze,6)
    }
    if(type!=='lift'){
     for(const s of [-1,1])b.box(s*(half-.9),-.19,L/2,.94,.54,.062,ruby)
     b.box(0,-.25,L/2,1.96,.54,.062,ruby)
     chevron(b,0,-.25,L/2+.05,.83)
    }
   }
 },Math.atan2(d.end-d.y,L))
}
// Clock mechanism and the breach at the start.
function aperture(b){
 b.at(0,4,-4.95,0,()=>{
  for(const side of [-1,1]){
   b.box(side*5.86,3.4,0,3.9,17,1,masonry,2,5,1)
   for(let i=0;i<3;i++)b.drum(side*(4.35+i*.46),3.6,.5,.26,11,i===1?bronze:stone,12)
   for(const h of [.19,1.25,6,9])b.box(side*5.03,h,.34,2.7,.22,1.15,brass)
   for(const h of [.73,3.32,5])lamp(b,side*4.3,h,1.16,.18)
   b.drum(side*3.8,3.8,-.4,.119,9,bronze,12)
   b.box(side*3.66,3.4,.7,.64,7,.23,ink)
   b.box(side*3.56,3.4,.96,.29,7,.13,copper)
   for(let n=0;n<8;n++)b.box(side*3.56,n,.97,.38,.11,.18,brass)
  }
  for(let i=0;i<28;i++){
    b.at(0,3.7,0,0,()=>{
     b.box(0,4.6,0,.55,2.4,1,masonry)
     b.box(0,3.61,.6,.42,.59,.23,bronze)
     b.box(0,3.4,.71,.39,.1,.17,brass)
    },0,-pi/2+pi*(i+.5)/28)
  }
  b.box(0,11.8,0,13,7,1.5,belfry,2,1)
  for(let i=0;i<59;i++){
   const ang=rnd()*pi*2
   if(Math.cos(ang)<-.65&&Math.abs(Math.sin(ang))<.69)continue
   b.at(0,3.33,0,0,()=>{
     const size=.35+rnd()*1.36
     b.quad([-.44,3.89,.1],[.46,3.93,.1],[.12,3.32,.1],[0,3.65-size,.1],i%3?patina:steel)
   },0,ang)
  }
  for(let i=0;i<72;i++){
    const r=rnd()*.26
    b.at((rnd()-.5)*7,.038,1+rnd()*4,rnd()*pi,()=>b.box(0,0,0,r,.025,r*.54,i%3?steel:brass))
  }
 })
}
function crossing(b,o){
 const h=o.top-o.y,w=o.w,L=o.b-o.a
 b.at(o.x,o.y,-o.s,0,()=>{
  if(o.type==='steam'){
   b.box(0,.02,0,w,.072,.71,bronze)
   for(let j=-w*.47;j<w*.48;j+=.184)b.box(j,.061,0,.096,.034,.57,ink)
   return
  }
  if(o.type==='vault'){
    b.box(0,h/2,0,w,h,L,girder,w/2)
    for(let j=0;j<w;j+=1.48){
     const x=j-w/2+.3
     b.box(x,h/2,0,.16,h+.07,L+.12,copper)
     for(let y=.2;y<h;y+=.39)rivet(b,x,y,L*.5+.067)
    }
    b.box(0,h-.076,0,w+.1,.172,L+.12,brass,w/2)
    b.box(0,h*.53,L*.5+.09,1.64,h*.96,.039,vermilion)
    for(let j=0;j<2;j++)chevron(b,0,h*(.39+j*.3),L*.5+.143,.77)
  }else if(o.type==='slide'){
    b.box(0,h*.5,0,w,h,L,ironClad,w/4,1,L/3)
    for(let j=0;j<3;j++)b.box(0,h*j*.49+.21,0,w,.26,L+.16,bronze,w/4)
    for(let j=0;j<w;j+=1.44){
      const x=j-w/2+.27
      b.box(x,h*.5,0,.28,h,L+.23,girder)
      for(const y of [.54,h-.41])rivet(b,x,y,L/2+.13)
    }
    for(let s of [-1,1]){
      b.box(s*(w*.5-.2),1.33,0,.38,5,L+.23,ink)
      b.box(s*(w*.33),.1,L*.5+.13,w*.19,.11,.1,lantern)
      b.box(s*(w*.5-.2),-.44,L*.5+.17,.15,1,.11,red)
    }
    b.box(0,.091,0,w,.19,L+.13,brass,w/3)
    b.box(0,1.05,L*.5+.14,2,2.1,.11,ruby)
    for(let j=0;j<3;j++)chevron(b,0,.49+j*.52,L*.5+.21,1,-1)

  }else if(o.type==='wall'){
    b.box(0,h*.5,0,w,h,L,ironClad,1,2,L/3)
    for(let y of [.1,3.7,4.1,6.15,7.65])b.box(0,y,0,w+.08,.12,L,brass,1,1,L/3)
    for(let z=-L/2+.5;z<L/2;z+=1.8){
      b.box(0,5.1,z,w+.11,1.85,.11,bronze)
      b.box(0,5.1,z,w+.15,.17,1.8,ruby)
      for(let side of [-1,1])b.tie(0,5.1+.48*side,z+.24,0,5.1,z-.4,w+.18,cream,.12)
    }
  }
 })
}
function gantry(b,s,w,h=14,depth=1.8){
 b.at(0,0,-s,0,()=>{
  for(const side of [-1,1]){
   for(const f of [-1,1]){
    b.box(side*w*.5,-6,f*depth*.5,.54,h*2+12,.56,ink,1,8)
    b.box(side*w*.5,-6,.31+f*depth*.5,.23,h*2+12,.11,copper)
   }
   for(let y=h;y> -22;y-=3.6){
    b.box(side*w*.5,y,0,.76,.31,depth+1,bronze)
    b.tie(side*w*.5,y,-depth*.5,side*w*.5,y-3.6,depth*.5,.29,girder)
    b.tie(side*w*.5,y,depth*.5,side*w*.5,y-3.6,-depth*.5,.29,girder)
   }
   b.tie(side*w*.5,h-4,0,side*(w*.5-5),h,0,.52,steel)
   b.drum(side*w*.5,h+2.8,0,.15,3.65,copper)
   b.drum(side*w*.5,h+4.6,0,.25,.52,red)
   b.box(side*w*.5,h-.18,depth*.5+.56,1.25,5,.045,cloth)
  }
  for(let i=0;i<=2;i+=2)b.box(0,h+i,0,w+.9,.34,depth+.3,bronze,w/2)
  for(let i=-w*.5;i<w*.5-.8;i+=2)for(let j of [-1,1]){
    b.tie(i,h,depth*.5,i+2,h+2,depth*.5,.24,girder)
    b.tie(i+2,h,depth*.5,i,h+2,depth*.5,.22,steel)
  }
  for(let x=-w*.3;x<=w*.3;x+=w*.15)b.box(x,h-.2,.7,.52,.18,.22,lantern)
 })
}
function railway(b,s){
 b.at(0,-6,-s,0,()=>{
  for(let x of [-2.5,2.5,-13,-8]){
   b.box(x,-.8,0,.48,1.82,32,ink,1,1,4)
   b.box(x,.05,0,.36,.2,32,steel)
   b.box(x,-1.7,0,.74,.22,32,bronze)
  }
  for(let i=-16;i<16;i++)b.box(-5.2,-.26,i,17,.27,.34,girder)
  for(let side of [-1,1]){
    b.box(side*8,12.6,0,.047,.047,32,ink)
    b.box(side*8,13.46,0,.047,.047,32,ink)
  }
 })
}
function marker(b,d,next){
 // A raised brass inlay and paired vermilion cloth mark the lip of a jump.
 const z=-d.b,x=Math.max(d.x-d.w*.5+1.6,Math.min(d.x+d.w*.5-1.6,next.x)),rot=Math.atan2(x-next.x,Math.max(5,next.a-d.b))
 b.at(x,d.end+.018,z,rot,()=>{
   for(const s of [-1,1]){
    b.box(s*.91,0,1.38,.25,.036,2.7,vermilion)
    b.box(s*1.08,.01,1.38,.044,.028,2.74,brass)
    b.box(s*.91,-.49,-.015,.25,1,.035,vermilion)
   }
   for(let i=0;i<3;i++)b.at(0,.039,.82+i*.51,0,()=>chevron(b,0,0,0,.81),-pi/2)
 },Math.atan2(d.end-d.y,d.b-d.a))
}
export async function createRoute(scene,c,material,sheet){
 const b=new B(),pieces=[],motors=[],flashes=[],vents=[]
 sheet??=await new T.TextureLoader().loadAsync(flooring)
 sheet.colorSpace=T.SRGBColorSpace;sheet.wrapS=sheet.wrapT=T.RepeatWrapping;sheet.anisotropy=8
 const inside=c.level===3,storm=c.level===2,plate=rainDeck(sheet,storm)
 const base=new T.Group()
 base.name="Course "+c.level
 scene.add(base)
 function save(mesh,s,shadow=true,d=null){
   base.add(mesh);pieces.push({mesh,s,shadow,d,x:mesh.position.x,y:mesh.position.y,z:mesh.position.z})
   return mesh
 }
 function bake(name,s,d=null){return save(b.build(material,name),s,true,d)}
 let opening
 if(c.level===1){aperture(b);opening=bake('Broken clock face',0)}
 for(const d of c.decks){
   const type=d.type,l=d.b-d.a,r=(type==='train'||type==='target'||type==='airship'||type==='break'||type==='lift')?d:null
   if(type==='train') {d.a=-7.825;d.b=7.825}
   const L=Math.hypot(d.end-d.y,d.b-d.a)
   const plane=new T.PlaneGeometry(d.w,L)
   const u=plane.attributes.uv
   for(let n=0;n<u.count;n++)u.setXY(n,u.getX(n)*d.w*.28,u.getY(n)*L*.28)
   const m=new T.Mesh(plane,plate);makeRamp(m,d)
   save(m,center(d),false,r)
   frame(b,d,storm)
   if(type==='target'){
     for(const z of [-d.a,-d.b]){
       b.box(0,.012,z,d.w,.023,.39,ink)
       for(let j=-9;j<=9;j++)b.tie(j*.5-.12,.037,z-.18,j*.5+.12,.037,z+.18,.18,brass,.02)
     }
   }
   const next=c.decks.find(k=>k!==d&&k.type!=='walk'&&k.type!=='train'&&k.a>=d.b-.01)
   if(d.type!=='walk'&&d.type!=='train'&&d.type!=='break'&&next&&next.a-d.b>1)marker(b,d,next)
   if((inside||storm)&&type!=='train'&&type!=='walk'){
     b.at(d.x,(d.y+d.end)*.5,-center(d),0,()=>{
       for(const side of [-1,1]){
         const x=side*(d.w/2-.61)
         for(let z=-L/2+.94;z<L/2-.5;z+=4.2){
           b.box(x,.013,z,.099,.024,1.16,ink)
           b.box(x,.031,z,.043,.018,1.04,inside?lantern:arc)
         }
       }
       if(inside?c.boosts.some(o=>o.a===d.b):d.b===293||d.b===786)for(const side of [-1,1]){
         for(let j=0;j<3;j++){
           const z=-L/2+3.65+.59*j
           b.tie(1.15*side,.04,z+.47,0,.04,z,.16,arc,.035)
         }
       }
     },Math.atan2(d.end-d.y,d.b-d.a))
   }
   if(inside&&next?.type==='target')marker(b,d,next)
   if(d.b===1833)marker(b,d,{a:1840,x:0})
   bake('Rooftop '+d.type,center(d),r)
 }
 for(const o of c.blocks){
   if(o.type==='gear'){
    wheel(b,o.w/2,1.03,24,copper)
    const m=bake('Cutting mill',o.s);m.position.set(o.x,o.y+o.w*.355,-o.s)
    motors.push({m,s:o.s,rate:-2.72})
    b.box(o.x,o.y+.09,-o.s,o.w,.17,1.2,ink)
    for(let q of [-1,1])b.box(o.x+q*(o.w*.5-.12),o.y+.15,-o.s,.107,.24,1.29,red)
   }else crossing(b,o)
   if(o.type==='steam')vents.push(o)
   const part=bake('Obstacle '+o.type,o.s)
   if(inside&&o.s>1400)part.userData.bossBarrier=o
 }
 for(const a of c.anchors){
   if(a.rope)continue
   if(!inside)gantry(b,a.s,26,a.y+4)
   chain(b,a.x,-a.s,a.y,inside?22:4)
   turn(b,a.x,a.y,-a.s,1,.42,bronze)
   turn(b,a.x,a.y,-a.s,.81,.47,ink)
   turn(b,a.x,a.y,-a.s,.59,.55,a.coupling?arc:lantern)
   turn(b,a.x,a.y,-a.s,.4,.61,a.coupling?ink:bronze)
   turn(b,a.x,a.y,-a.s,.25,.7,a.coupling?arc:lantern)
   if(a.coupling)for(let i=0;i<12;i++){
     b.at(a.x,a.y,-a.s,0,()=>{
       b.box(0,1.09,0,.18,.35,.32,girder)
       b.box(0,1.09,.17,.11,.25,.05,arc)
     },0,i*pi/6)
   }
   for(let j of [-1,1]){
     b.box(a.x+1.32*j,a.y-.59,-a.s,.57,2.69,.039,cloth)
     b.tie(a.x,a.y+1.19,-a.s,a.x+1.3*j,a.y+.68,-a.s,.14,brass)
   }
   const crane=bake('Grapnel crane',a.s)
   if(inside&&a.s>1400)crane.userData.bossBarrier=a
 }
 for(const f of c.forks){
   if(f.walk===null)continue
   // Slow route secured by suspension stays.
   for(let side of [-1,1]){
    const x=f.walk+side*1.91
    for(let k=0;k<2;k++){
      const s=k?f.a:f.b
      b.drum(x,f.y+1.5,-s,.076,3.2,brass)
      b.tie(x,f.y+3.04,-s,x,f.y+1,-center(f),.054,ink)
      b.drum(x,f.y+3.09,-s,.128,.3,lantern)
    }
   }
   bake('Suspension',f.a)
 }
 for(let s=920;!inside&&s<=1280;s+=32){
   railway(b,s)
   gantry(b,s,30,12.9)
   if(s%96===24){
    for(let j of [-1,1]){
     b.box(j*12,3,-s,7,19,17,masonry,2,4,5)
     b.box(0,11.8,-s,30,2.1,17,ironClad,6,1,4)
     for(let n=-8;n<9;n+=2){
      b.box(j*8.5,6.6,-s+n,.5,.35,.25,lantern)
      b.box(j*8.32,5.6,-s+n,.38,11.3,.46,copper)
     }
    }
   }
   bake('Express piers',s)
 }
 // Condenser towers and piston wheels close beside the course.
 for(let s=24;!inside&&s<1845;s+=24){
  if(s>913&&s<1286||storm&&(s<460||s%48===0))continue
  const act=Math.floor(s/460),side=(s%48===0?1:-1)
  const w=c.path(s)
  const x=side*Math.max(13+side*w.x,12)+rnd()*side*2
  if(act===1||act===3||s%96===24){
    const y=(rnd()-.53)*9
    b.box(x,y-17,-s,7,34,12,residences[1],2,8,3)
    for(const j of [-1,1]){
     b.drum(x+j*3.43,y-9,-s+6,.25,20,copper,10)
     for(let l=0;l<16;l+=3)b.drum(x+j*3.43,y-l,-s+6,.32,.15,brass,10)
    }
    b.box(x,y-.71,-s,7.7,.36,12.46,bronze)
    b.box(x,y,-s,7.6,.26,12.62,steel)
    boiler(b,x,y,-s,2.55,4+rnd()*6)
    for(let k=0;k<3;k++){
     const xx=x+side*(k-1)*1.55
     b.drum(xx,y+2.4,-s+4,.54,9.4,copper)
     b.drum(xx,y+7,-s+4,.7,.53,bronze)
     b.drum(xx,y+7.26,-s+4,.61,.04,ink)
     for(let z=0;z<6;z++)b.drum(xx,y+z*1.1,-s+4,.62,.18,brass)
     flashes.push({x:xx,y:y+7.26,s:s-4})
    }
    if(act===1||act===3){
     b.at(x,y-2.55,-s+5.5,0,()=>{
      b.drum(0,0,0,.47,21,copper,12)
      for(let k=-10;k<=10;k+=2)b.drum(0,k,0,.63,.17,brass,12)
     },0,pi/2)
    }
    bake('Smelter',s)
    if(act===1||s%96===24){
     const r=2.7+2.4*rnd()
     wheel(b,r,.91,30,mahogany)
     const m=bake('Flywheel',s)
     m.position.set(x-side*4.66,y+1.04,-s+4.7)
     m.rotation.y=-side*.86
     motors.push({m,s,rate:side*1.16})
    }
  }
  if(act===1&&s%96===48||act===3&&s%96===0&&s<1800){
    gantry(b,s,33,13)
    bake('Drydock',s)
  }
 }
 // The passing westbound express shares the wind and rail corridor.
 const commuter=[]
 for(let i=0;!inside&&i<7;i++){
   frame(b,{x:-10.5,a:-7.825,b:7.825,w:6,y:-1,end:-1,type:'train'})
   if(i===0){
    turn(b,-10.5,-3.2,7.95,2.2,.6,ink)
    turn(b,-10.5,-3.2,8.26,1.94,.2,copper)
    turn(b,-10.5,-3.2,8.41,1.72,.2,bronze)
    turn(b,-10.5,-2.42,8.6,.46,.4,lantern)
    for(let j of [-1,1])turn(b,-10.5+1.4*j,-4.5,8.31,.34,.48,red)
    b.drum(-10.5,.12,4,.61,3.4,ink,12,.87)
    b.drum(-10.5,1.61,4,.98,.33,brass,12)
   }
   const m=b.build(material,'Westbound express');base.add(m);commuter.push(m)
 }
 const dress=inside?()=>{}:createDressing(base,material,c)
 return {base,sheet,vents,flashes,update(s,t,quality,menu){
   dress(s,t,quality)
   const cutoff=[140,151,172][quality]
   for(const q of pieces){
    const {mesh:m,d}=q
    if(d?.type==='train'){
      q.s=d.front-7.825
      m.position.z=-q.s
    }else if(d?.type==='target'){
      m.position.y=q.y-d.drop
      const spin=Math.min(1.53,d.drop*.116)
      m.rotation.z=spin
      m.position.x=q.x+Math.sin(spin)*1.3
    }else if(d?.type==='airship'){
      m.position.set(q.x+(d.flyX||0),q.y+(d.flyY||0),q.z-(d.flyS||0))
    }else if(d?.type==='lift')m.position.x=q.x+d.x-d.baseX
    else if(d?.type==='break'){
     m.position.y=q.y-d.drop
     m.rotation.z=Math.sin(q.s)*.029*Math.min(5,d.drop)
    }
    const distance=d?.type==='airship'?0:Math.abs(s-q.s)
    m.visible=distance<cutoff&&(!menu||m!==opening)
    m.receiveShadow=true;m.castShadow=q.shadow
   }
   for(const q of motors)q.m.rotation.z=q.rate*t
   for(let i=0;i<commuter.length;i++){
     const m=commuter[i],cs=1300-(t*38%494)+i*16.1
     m.castShadow=m.receiveShadow=true;m.position.z=-cs;m.visible=Math.abs(s-cs)<110&&cs>888&&cs<1326
   }
 }}
}
