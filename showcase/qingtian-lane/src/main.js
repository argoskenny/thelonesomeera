import * as T from 'three'
import {bakeShadows,glazing} from './shadows.js'
import {buildHouses} from './houses.js'
import {buildLandmarks} from './landmarks.js'
import {buildProps} from './props.js'
import {trees} from './trees.js'
import {makeSurfaces} from './surfaces.js'
import {buildSky} from './sky.js'
import {illuminate} from './lighting.js'
import {road} from './road.js'
import {makeLens} from './lens.js'
import {compact,neighborhood,random,halos} from './world.js'
import {makeWalk} from './walk.js'

const canvas=document.querySelector('canvas')
const msg=document.querySelector('#progress')
const small=matchMedia('(pointer:coarse)').matches
const next=async(t)=>{msg.innerText=t;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}

async function init(){
  await next('載入巷弄材質')
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,alpha:false})
  if(!renderer.extensions.has('EXT_color_buffer_float')&&!renderer.extensions.has('EXT_color_buffer_half_float'))throw Error('此裝置無法開啟 HDR 浮點繪圖，請改用支援 WebGL 2 的瀏覽器。')
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault()
    msg.textContent='正在恢復繪圖環境'
    document.body.classList.remove('ready')
  })
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
  const camera=new T.PerspectiveCamera(65,1,.055,165)
  const ctx=neighborhood(await makeSurfaces()),{scene}=ctx
  await next('搭建街屋與庭院')
  buildHouses(ctx)
  for(const street of Object.values(ctx.streets))ctx.lots.push(...street.lots)
  await next('架設電網與街燈')
  buildProps(ctx)
  buildLandmarks(ctx)
  trees(ctx)
  scene.updateMatrixWorld(true)
  await next('計算天空光與兩次彈射')
  const field=illuminate(ctx)
  compact(scene)
  // Release the pre-batch object trees while the light field is solving.
  for(const street of Object.values(ctx.streets)){
    street.scene.clear()
    street.lots.length=0
  }
  ctx.lots.length=0;ctx.canopies.length=0;ctx.lib=null
  await next('繪製雨後雲層')
  await buildSky(renderer,scene,random(341),small)
  await next('烘焙街廓光影')
  const lighting=await field
  const dome=scene.children.find(o=>o.renderOrder===9000)
  scene.remove(dome)
  bakeShadows(renderer,ctx,lighting,small)
  scene.add(dome)
  await next('捕捉街景倒影')
  glazing(renderer,ctx)
  const pavement=road(ctx,lighting)
  halos(ctx)
  const lens=makeLens(renderer,small)
  const walk=makeWalk(ctx,camera,canvas)
  function resize(){
    const w=innerWidth,h=innerHeight
    const ratio=Math.min(devicePixelRatio,Math.sqrt((small?950000:2600000)/(w*h)))
    const width=Math.round(w*ratio),height=Math.round(h*ratio)
    camera.aspect=w/h;camera.fov=camera.aspect<1?83:65; camera.updateProjectionMatrix()
    pavement.resize(width,height);lens.resize(width,height)
  }
  window.addEventListener('resize',resize)
  resize()
  await next('調整鏡頭曝光')
  let last=performance.now(),t=0
  function frame(now){
    const dt=Math.min(Math.max((now-last)*.001,.001),.09);last=now;t+=dt
    walk.update(dt,t)
    lighting.uBreeze.value=t
    camera.updateMatrixWorld()
    pavement.reflect(renderer,camera,t)
    lens.run(scene,camera,dt,t)
    requestAnimationFrame(frame)
  }
  frame(last)
  await new Promise(r=>requestAnimationFrame(r))
  document.body.classList.add('ready')
  walk.start()
  if(location.search.includes('qa')){
    window.qa={walk,ctx,camera,renderer}
    console.info('Rendered',scene.children.length,'drawables',ctx.lights.length,'practicals')
  }
}
init().catch(e=>{console.error(e);msg.textContent=e.message})
