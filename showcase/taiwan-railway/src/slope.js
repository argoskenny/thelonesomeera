import * as T from 'three'
import { ease, random } from './route.js'
import { village, roadAt, loadTexture } from './terrain.js'

// Layer irregular sprays over a recessed centre. The core holds coverage
// at grazing angles and when the very finest twigs have mipmapped away.
function cluster(seed,lightweight) {
  const r=random(seed)
  const pos=[], shade=[], patch=[], index=[]
  const count=lightweight?7:14
  const vertex=(x,y,z,tone,u=0,v=0,edge=0)=>{
    pos.push(x,y,z)
    shade.push(tone,tone,tone)
    patch.push(u,v,edge)
  }
  const n=8
  vertex(0,-.25,0,.15)
  for(let k=0;k<2;k++){
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n+k*.21
      const d=(.315+r()*.15)*(k?.77:1)
      vertex(d*Math.cos(a),k*.45+.025+r()*.19,d*Math.sin(a),k?.78:.33)
      const u=1+i, v=1+(i+1)%n
      if(k)index.push(u,u+n,v, v,u+n,v+n)
      else index.push(0,u,v)
    }
  }
  const tip=pos.length/3, top=1+n
  vertex(.04,.77,-.08,1)
  for(let i=0;i<n;i++)index.push(top+i,tip,top+(i+1)%n)
  // Outward leaning shoots on successive forks, with lobed cross sections.
  for(let j=0;j<count;j++){
    const f=j/(count-1), angle=j*2.4+r()*.58
    const c=Math.cos(angle), q=Math.sin(angle)
    const span=(.367+.136*r())*(1-.86*f*f)
    const h=-.061+.7*f+.16*r()
    const w=(.55+r()*.34)*(lightweight?1.23:1)
    const up=.625+r()*.256, tilt=.033+r()*.35, roll=(r()-.5)*.3
    const light=.56+.43*f+.19*r()
    const au=r()>.43?.5:0, av=r()<.5?.5:0
    const steps=lightweight?2:3
    const first=pos.length/3
    for(let k=0;k<=2;k++){
      const t=k/2
      for(let i=0;i<=steps;i++){
        const u=i/steps, a=u*2-1
        const side=w*a*(.52-.096*t)
        const d=span+tilt*(t-.47)+(.14-.19*a*a)*w-.37*(t-.5)**2
        const y=h+up*(t-.43)+roll*side-.094*a*a
        vertex(c*d-q*side,y,q*d+c*side,light*(.56+.53*t),au+.005+.49*u,av+.005+.49*t,1)
        if(i&&k){
          const b=first+k*(steps+1)+i
          index.push(b-steps-2,b-1,b,b-steps-2,b,b-steps-1)
        }
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  g.setAttribute('crownTile',new T.Float32BufferAttribute(patch,3))
  g.setIndex(index)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

export function slopeLibrary(){
  return [cluster(4672,false),cluster(21049,false),cluster(52481,true),cluster(8907,true)]
}

export function canopyMaterial(scan,wind) {
  const fringe=loadTexture('crown.webp')
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide})
  mat.userData.foliage=true
  mat.userData.rainResponse=true
  mat.customProgramCacheKey=()=>'hillside'
  mat.onBeforeCompile=shader=>{
    shader.uniforms.slopePhoto={value:scan}
    shader.uniforms.fringe={value:fringe}
    shader.uniforms.plantEye=wind.eye
    shader.uniforms.plantClimate=wind.climate
    shader.uniforms.plantFlow=wind.flow
    const io='varying vec3 canopyPoint, clusterUV; uniform vec4 plantClimate;\n'
    shader.vertexShader=io+'attribute vec3 crownTile; uniform vec3 plantFlow, plantEye;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 origin=instanceMatrix[3].xyz;
        vec3 fixedPoint=(instanceMatrix*vec4(position,1.)).xyz;
        clusterUV=crownTile;
        canopyPoint=fixedPoint;
        float range=length(origin.xz-plantEye.xy)/plantEye.z;
        // Submerge relief into the same textured hillside well before
        // releasing its streaming sector. Jitter never affects this mix.
        float fade=1.-smoothstep(382.,596.,range);
        float breeze=sin(dot(fixedPoint.xz,vec2(.265,.093))-2.17*plantFlow.z);
        vec2 wind=plantFlow.xy*(.014*plantClimate.x*breeze*max(position.y,0.));
        transformed.xz+=vec2(dot(normalize(instanceMatrix[0].xz),wind),
                              dot(normalize(instanceMatrix[2].xz),wind));
        transformed*=fade;
        transformed.y-=.18*(1.-fade);
      `)
    shader.fragmentShader=io+'uniform sampler2D slopePhoto, fringe;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        // Two oblique projections provide consistent leaf scale on both
        // horizontal crowns and the nearly vertical faces of rock gullies.
        vec3 p=canopyPoint;
        vec2 a=vec2(.88*p.x+.48*p.z,.77*p.y+.37*p.x-.69*p.z);
        vec2 b=vec2(p.z-.34*p.x,.74*p.y-.38*p.x);
        vec4 scan=texture2D(fringe,clusterUV.xy,.15);
        vec3 grain=texture2D(slopePhoto,a*.017+.29,.27).rgb;
        float edge=clusterUV.z;
        vec2 guard=abs(fract(clusterUV.xy*2.)*2.-1.);
        float opacity=scan.a*(1.-smoothstep(.83,.99,max(guard.x,guard.y)));
        if(edge>.5 && opacity<.34)discard;
        vec3 leaf=texture2D(slopePhoto,b*.022,.35).rgb;
        vec3 green=mix(leaf*.7+grain*.3,scan.rgb*vec3(1.36,1.06,1.22)+grain*.28,edge);
        float facets=green.g;
        diffuseColor.rgb*=green*vec3(1.,1.02,.96)*(1.-.24*plantClimate.z);
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 up=mat3(viewMatrix)*vec3(0.,1.,0.);
        vec3 relief=vec3(dFdx(facets),dFdy(facets),0.);
        normal=normalize(normal*.38+up*.72-relief*.81);
        roughnessFactor=.94-.29*plantClimate.z;
      `).replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        reflectedLight.directSpecular*=.16;
        reflectedLight.indirectSpecular*=.21;
      `)
  }
  return mat
}

// Sample the actual triangles of the streamed hillside. At ridge distances
// evaluating the analytic height field between grid vertices can put a
// whole tree in mid-air. The diagonal matches terrainChunk's winding.
export function surfaceSample(land,i,j,u,t,out) {
  const {positions,columns}=land, k=(i*columns.length+j)*3
  const b=k+3,c=k+columns.length*3,d=c+3
  const f=Math.min(u,t), p=u>t?b:c, g=Math.abs(t-u)
  const base=1-f-g
  for(let a=0;a<3;a++)out[a]=positions[k+a]*base+positions[d+a]*f+positions[p+a]*g
  const step=columns[j+1]-columns[j]
  const rise=(u>t?positions[b+1]-positions[k+1]:positions[d+1]-positions[c+1])/step
  const along=(u>t?positions[d+1]-positions[b+1]:positions[c+1]-positions[k+1])/(land.rows[i+1]-land.rows[i])
  return Math.sqrt(rise*rise+along*along)
}

export function slopeForest(land,trees,quality) {
  const {rows,columns}=land
  const start=rows[0], end=rows.at(-1)
  const low=quality===0, r=random(91887+Math.imul(start,139))
  const p=[0,0,0], mats=trees.mats
  // Jittered stands: spacing increases with distance from the railway.
  // Use local slope and drainage to keep rock outcrops and water open.
  for(const [left,right,spacing] of [[-584,-215,12.65],[-215,-76,7.4],[-76,-19,4.28],[38,153,7.62],[18,38,5.8]]){
    const shore=left===18
    const space=spacing*(low?1.24:1)
    const nx=Math.ceil((right-left)/space),ns=Math.ceil((end-start)/space)
    for(let k=0,j=0;k<nx;k++){
      const center=left+(k+.5)*(right-left)/nx
      for(let l=0,i=0;l<ns;l++){
        const x=center+(r()-.5)*.93*(right-left)/nx
        const s=start+(l+.04+.92*r())*(end-start)/ns
        while(columns[j+1]<x)j++
        while(columns[j]>x)j--
        while(rows[i+1]<s)i++
        const f=(x-columns[j])/(columns[j+1]-columns[j])
        const t=(s-rows[i])/(rows[i+1]-rows[i])
        const slope=surfaceSample(land,i,j,f,t,p)
        const y=p[1]
        if(y<3.2 || (x>-38 && x<38 && village(s)>.22))continue
        if(shore&&roadAt(s))continue
        const patch=Math.sin(.061*s+.07*x)+.69*Math.cos(.099*s-.158*x)+.53*Math.sin(.321*s+.23*x)
        const inland=ease(120,273,-x)
        const habitat=1.03+.17*patch-(.78-.61*inland)*ease(1.2,3.88,slope)
        // A lower wind-pruned thicket continues beyond the detailed
        // seaward trees without covering the shore or blocking the view.
        if(r()>habitat*(shore?.66+.28*patch:1))continue
        const shelter=1-(.48-.31*inland)*ease(.98,3.7,slope)
        const size=space*(1.22+r()*.85+.17*patch)*shelter*(shore?.67:1+.09*inland)
        const height=Math.min(16,size*(.52+.33*r()))*(shore?.51:.86+.116*patch)
        const light=(.8+.36*r()+.11*patch)*(.89+.15*shelter)*(1-.14*inland)
        const colour=new T.Color().setRGB(.84+.45*r(),.92+.16*r(),.97+.51*r()).multiplyScalar(light)
        const n=(r()>.5?1:0)+(low||shore||x< -164?2:0)
        trees.place(mats.slope[n],mats.canopy,p,r()*6.283,size,height,colour,false,611)
      }
    }
  }
}
