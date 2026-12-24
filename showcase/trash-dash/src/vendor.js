import * as T from 'three'
import { group, mesh, egg, lit, rod, loft, pi, bake, paper, panel } from './kit.js'
import { pedestrian, grippingHands, socket } from './pedestrian.js'

// The head, hair, spectacles and whiskers share the neck motion. Keep
// the apron separate so its hem can lag behind the vendor's steps.
export function vendor(root,a){
  const person=pedestrian(root,a.man)
  const {actor,skull}=person
  actor.position.z=-1.032
  const hands=grippingHands(person,[1,-1])
  actor.traverse(o=>{
    if(!o.isSkinnedMesh||!o.material.map)return
    o.material=o.material.clone()
    o.material.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 restPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        restPoint=position;
        float waist=exp(-pow(abs(position.y-1.013)*5.,2.));
        transformed.z+=waist*.044*smoothstep(.0,.08,position.z);
        transformed.x*=1.+.078*waist;
      `)
      s.fragmentShader='varying vec3 restPoint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        float gray=smoothstep(1.617,1.693,restPoint.y);
        float strand=sin(restPoint.x*1401.+sin(restPoint.z*111.)*2.);
        float temples=smoothstep(.056,.083,abs(restPoint.x))*smoothstep(1.591,1.63,restPoint.y);
        float hair=max(temples,gray)*(1.-smoothstep(.07,.18,diffuseColor.r));
        diffuseColor.rgb+=vec3(.132,.134,.137)*hair*(.63+.17*strand);
        if(restPoint.y>1.476)diffuseColor.rgb*=vec3(.94,.79,.69);
      `)
    }
  })
  const head=socket(skull)
  for(const i of [-1,1]){
    const frame=mesh(head,new T.TorusGeometry(.033,.0036,6,26),0x302521,i*.037,.119,.134)
    frame.scale.y=.698
    frame.rotation.y=.16*i
    rod(head,0x2b2522,[i*.069,.124,.126],[i*.093,.128,.004],.0034)
    const lip=egg(head,0x412f26,i*.014,.065,.149,.018,.0067,.009)
    lip.rotation.z=-i*.22
    lip.rotation.y=i*.37
    egg(head,0x625955,i*.09,.131,.033,.009,.031,.033)
  }
  rod(head,0x33221b,[-.008,.122,.133],[.008,.122,.133],.0026)
  bake(head,lit(0xffffff,.61))
  const apron=group(actor)
  const denim=lit(0x1f4252,.86)
  denim.side=T.DoubleSide
  // A continuous front panel with a flared hem. Keep the top over the
  // moving shirt and the lower edge ahead of the forward knee.
  const rows=[
    [.584,.22,.344],[.606,.22,.342],[.764,.213,.295],[.887,.206,.254],
    [.958,.208,.245],[1.051,.2,.244],[1.109,.16,.243],
    [1.224,.153,.235],[1.267,.153,.227]
  ]
  const cloth=new T.PlaneGeometry(1,1,20,rows.length-1)
  const p=cloth.attributes.position
  for(let i=0;i<p.count;i++){
    const [y,width,z]=rows[rows.length-1-Math.floor(i/21)]
    const u=(i%21)/10-1
    p.setXYZ(i,u*width,y+.006*Math.sin(6*u+y*4),z-.076*u*u+.004*Math.cos(14*u+y*5))
  }
  cloth.computeVertexNormals()
  mesh(apron,cloth,denim)
  mesh(apron,loft([[.939,.193,.162,.063],[.959,.194,.162,.064],
    [.978,.192,.158,.064]],32),denim)
  for(const s of [-1,1]){
    rod(apron,denim,[s*.159,.958,.144],[s*.2,.938,.181],.018)
    rod(apron,denim,[0,.964,-.093],[s*.056,.859,-.118],.012)
  }
  const towel=lit(0xffedd0,.85)
  for(const s of [-1,1]){
    const curve=new T.CatmullRomCurve3([new T.Vector3(s*.138,1.166,.229),
      new T.Vector3(s*.14,1.308,.203),new T.Vector3(s*.116,1.395,.142),
      new T.Vector3(s*.084,1.437,.069),new T.Vector3(s*.096,1.401,.003)])
    mesh(apron,new T.TubeGeometry(curve,22,.032,10),towel)
  }
  const patch=lit(0xffffff,.9,0,paper(256,128,(c,w,h)=>{
    c.fillStyle='#244154'
    c.fillRect(0,0,w,h)
    c.fillStyle='#ffe6b1'
    c.textAlign='center'
    c.font='bold 80px sans-serif'
    c.fillText('古早味',128,93,232)
  }))
  panel(apron,patch,0,1.136,.254,.184,.089)
  for(const s of [-1,1])rod(root,0x999a97,[s*.393,.902,-.398],[s*.393,1,-.678],.022)
  rod(root,0x393737,[-.41,1,-.678],[.41,1,-.678],.023)
  for(const [i,side] of person.sides.entries()){
    hands[i].position.set(side.sign*.281,1,.354)
  }
  return (distance,time)=>{
    apron.position.y=person.move(distance,time,'cart')
    apron.rotation.y=.014*Math.cos(distance*2*pi/.91)
  }
}
