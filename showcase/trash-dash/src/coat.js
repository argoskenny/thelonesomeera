import * as T from 'three'
import { smooth } from './chase.js'
import { rng } from './kit.js'

// One continuous surface per animal. Dimensions in metres, +Z forward.
// Evaluate each rounded muscle only in its own neighbourhood.
export function sculpt(shape,step,nx,ny,nz) {
  const plane=nx*ny
  const distance=new Float32Array(plane*nz).fill(1)
  const ox=-(nx-1)*step/2,oy=-4*step,oz=-Math.floor(nz*.4)*step
  function muscle(x,y,z,rx,ry,rz,angle=0,blend=.018){
    const c=Math.cos(angle),s=Math.sin(angle),radius=Math.min(rx,ry,rz)
    const edge=1+(step*1.7+blend)/radius
    const bx=rx*edge,by=(Math.abs(ry*c)+Math.abs(rz*s))*edge,bz=(Math.abs(ry*s)+Math.abs(rz*c))*edge
    const left=Math.max(0,Math.floor((x-bx-ox)/step)),right=Math.min(nx-1,(x+bx-ox)/step)
    const low=Math.max(0,Math.floor((y-by-oy)/step)),high=Math.min(ny-1,(y+by-oy)/step)
    for(let k=Math.max(0,Math.floor((z-bz-oz)/step));k<=Math.min(nz-1,(z+bz-oz)/step);k++){
      const dz=oz+k*step-z
      for(let j=low;j<=high;j++){
        const dy=oy+j*step-y
        const m=((dy*c+dz*s)/ry)**2+((dz*c-dy*s)/rz)**2
        if(m>edge*edge)continue
        for(let i=left;i<=right;i++){
          const key=k*plane+j*nx+i
          const a=distance[key],b=(Math.sqrt(m+((ox+i*step-x)/rx)**2)-1)*radius
          const t=Math.max(0,blend-Math.abs(b-a))
          distance[key]=Math.min(a,b)-.25*t*t/blend
        }
      }
    }
  }
  shape(muscle)
  // Surface nets, one vertex at the mean of the intersected cube edges.
  // A shared vertex per cell gives smooth normals across all the joints.
  const offsets=[0,1,nx,nx+1,plane,plane+1,plane+nx,plane+nx+1]
  const lattice=new Uint32Array(distance.length),pos=[],index=[]
  const edges=[]
  for(let a=0;a<8;a++)for(let axis=1;axis<=4;axis*=2){
    if(!(a&axis))edges.push([a,a+axis])
  }
  function quad(q,u,v){
    const a=lattice[q],b=lattice[q-u],c=lattice[q-u-v],d=lattice[q-v]
    if(distance[q]<0)index.push(a,b,c,a,c,d)
    else index.push(a,c,b,a,d,c)
  }
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const q=k*plane+j*nx+i
    if(Math.abs(distance[q])>step*1.86)continue
    let x=0,y=0,z=0,n=0
    for(const [a,b] of edges){
      const u=distance[q+offsets[a]],v=distance[q+offsets[b]]
      if((u<0)===(v<0))continue
      const t=u/(u-v)
      x+=a&1?1:(b&1)*t
      y+=a&2?1:((b>>1)&1)*t
      z+=a&4?1:((b>>2)&1)*t
      n++
    }
    if(!n)continue
    lattice[q]=pos.length/3
    pos.push(ox+step*(i+x/n),oy+step*(j+y/n),oz+step*(k+z/n))
    if((distance[q]<0)!==(distance[q+1]<0))quad(q,nx,plane)
    if((distance[q]<0)!==(distance[q+nx]<0))quad(q,plane,1)
    if((distance[q]<0)!==(distance[q+plane]<0))quad(q,1,nx)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function dogShape(muscle){
  // Pelvis, tucked flank, ribs, brisket, withers and neck.
  muscle(0,.414,-.211,.103,.106,.121)
  muscle(0,.431,-.083,.091,.083,.199,.03,.049)
  muscle(0,.395,.084,.111,.132,.202,.106,.041)
  muscle(0,.389,.18,.097,.136,.116,-.095,.038)
  muscle(0,.471,.15,.09,.068,.144,-.082,.03)
  muscle(0,.497,.227,.095,.17,.091,.651,.035)
  muscle(0,.554,.276,.082,.126,.081,.66,.023)
  // Occiput, forehead, bridge of the nose, flews and lower jaw.
  muscle(0,.609,.332,.088,.096,.108,-.142,.022)
  muscle(0,.625,.38,.071,.072,.072,.23,.012)
  muscle(0,.593,.442,.048,.047,.087,.087,.014)
  muscle(0,.545,.424,.038,.025,.086,.184,.008)
  for(const side of [-1,1]){
    muscle(.05*side,.584,.37,.042,.056,.067,.31,.016)
    muscle(.042*side,.64,.405,.029,.023,.034,.32,.008)
    muscle(.022*side,.578,.47,.032,.034,.059,.137,.01)
    // Scapula, upper arm, forearm, wrist and pastern.
    const x=.072*side
    muscle(x,.415,.167,.045,.111,.078,.19,.023)
    muscle(x,.333,.151,.042,.097,.044,.43,.018)
    muscle(x,.261,.126,.032,.056,.035,.05,.013)
    muscle(x,.188,.15,.023,.108,.025,-.149,.01)
    muscle(x,.127,.159,.019,.08,.021,-.098,.009)
    muscle(x,.082,.162,.024,.028,.025,.21,.007)
    muscle(x,.055,.175,.021,.039,.022,-.495,.008)
    // Gluteus, thigh, stifle, calf, Achilles tendon and rear pastern.
    muscle(x,.391,-.21,.053,.118,.093,.028,.022)
    muscle(x,.343,-.179,.048,.107,.069,-.61,.019)
    muscle(x,.291,-.144,.034,.055,.044,-.216,.014)
    muscle(x,.226,-.193,.032,.097,.036,.669,.016)
    muscle(x,.183,-.234,.021,.075,.023,.669,.008)
    muscle(x,.134,-.266,.023,.033,.025,.08,.008)
    muscle(x,.085,-.247,.019,.068,.021,-.367,.009)
    for(const z of [.194,-.222]){
      muscle(x,.032,z,.034,.028,.043,-.26,.008)
      for(let toe=0;toe<4;toe++){
        const u=toe-1.5
        muscle(x+u*.016,.018,z+.039-.006*u*u,.011,.016,.022,.1,.003)
      }
    }
  }
}

const rust=new T.Color(0xb47440),warm=new T.Color(0xd5a16c),umber=new T.Color(0x5c3522)
const ivory=new T.Color(0xf0debb),black=new T.Color(0x231e1c)
const shade=new T.Color()
function pigment(px,y,z,r){
  const x=Math.abs(px),hair=(r()-.5)*.014
  const back=smooth((y-.43)/.102)*smooth((.29-z)/.19)
  const belly=smooth((.355-y-.065*Math.abs(z)-x*.41+hair)/.08)
  const bib=smooth((z-.199-x*1.4+hair)/.06)*smooth((.524-y)/.058)
  const socks=smooth((.106+.026*Math.sin(19*z+px*23)+hair-y)/.043)
  shade.copy(rust).lerp(warm,.2+.22*Math.cos(12*z+5*y))
  shade.lerp(umber,back*(.51+r()*.33))
  shade.lerp(ivory,Math.max(.63*belly*smooth((y-.14)/.073),bib,socks))
  shade.lerp(black,smooth((z-.406+hair)/.086)*smooth((.642-y)/.065))
  const eye=((x-.055)/.032)**2+((y-.619)/.027)**2+((z-.424)/.04)**2
  shade.lerp(black,.96*smooth(1.39-eye))
  const brow=((x-.046)/.025)**2+((y-.648)/.013)**2+((z-.422)/.03)**2
  shade.lerp(warm,.91*smooth(1.24-brow))
  shade.lerp(black,.72*smooth((.067-x)/.049)*smooth((.3-y)/.1))
  return shade.multiplyScalar(.83+r()*.32)
}

// Store smooth skin weights once. Bones 0..2 drive pelvis, thorax and head,
// then each of the four legs has an upper, lower, pastern and paw frame.
function bind(x,y,z,ids,weights){
  const chest=smooth((z+.135)/.248)
  const head=smooth((.8*(y-.455)+.64*(z-.267))/.114)
  const front=z>0
  const limb=3+(front?0:8)+(x>0?4:0)
  const outer=smooth((Math.abs(x)-.018)/.064)
  // The sternum and groin bridge the legs. Hold the centre line on
  // the spine, tapering to the limb weights only at the armpits.
  const centre=smooth(Math.abs(x)/.065)
  const taper=smooth((y-.208)/.093)
  const width=front?.087:.124
  const shoulder=smooth((width-Math.abs(z-(front?.15:-.187)))/.067)
  const limbMix=smooth((.343+.094*outer-y)/.148)*(1-taper+taper*centre*shoulder)
  const knee=front?.267:.286,hock=front?.084:.133
  let seg=0,mix=smooth((knee+.071-y)/.14)
  if(y<hock+.047){seg=1;mix=smooth((hock+.032-y)/.066)}
  if(y<.056){seg=2;mix=smooth((.056-y)/.032)}
  if(head>0){
    ids.push(1,2,0,0)
    weights.push(1-head,head,0,0)
  }else{
    ids.push(0,1,limb+seg,limb+seg+1)
    weights.push((1-chest)*(1-limbMix),chest*(1-limbMix),limbMix*(1-mix),limbMix*mix)
  }
}

let skin
export function coat(){
  return skin??=furGeometry(sculpt(dogShape,.007,47,118,169),bind,pigment,1,.416)
}

export function furGeometry(g,bind,pigment,scale,face){
  const r=rng(181)
  const p=g.attributes.position,n=g.attributes.normal
  const position=Array.from(p.array),normal=Array.from(n.array),colors=[],ids=[],weights=[],faces=Array.from(g.index.array)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    bind(x,y,z,ids,weights)
    const tint=pigment(x,y,z,r)
    colors.push(tint.r,tint.g,tint.b)
  }
  // Tapered guard hairs follow the lay of the coat, using the root's
  // weights and normals. They break up the outline in grazing light.
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(y<.173*scale||z>face||r()>.62)continue
    const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i)
    const spread=scale*(.0013+r()*.0016)
    const length=scale*(.007+.01*r())*(z>face*.75?.53:1)
    const start=position.length/3
    const gain=.59+r()*.78
    for(let j=-1;j<=1;j++){
      const d=j===0?length:-.001
      const w=j*spread
      position.push(x+nx*d*.51+ny*w,y+(ny*.57-.5)*d-nx*w,z+(nz*.49-.68)*d+w*ny)
      normal.push(nx,ny,nz)
      for(let c=0;c<3;c++)colors.push(colors[i*3+c]*gain)
      for(let c=0;c<4;c++){ids.push(ids[i*4+c]);weights.push(weights[i*4+c])}
    }
    faces.push(start,start+1,start+2)
  }
  const skin=new T.BufferGeometry()
  skin.setAttribute('position',new T.Float32BufferAttribute(position,3))
  skin.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  skin.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  skin.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
  skin.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  skin.setIndex(faces)
  return skin
}
