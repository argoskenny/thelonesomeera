// UVs in the local frame of a machined face. Written before folding so the
// damage and seams stay registered to individual roof strips as they hinge.
import * as T from 'three'
const plate={}
export async function stock(diff,arm,normal) {
 const loader=new T.TextureLoader()
 await Promise.all(Object.entries({diff,arm,normal}).map(async ([name,url])=>{
   const t=await loader.loadAsync(url)
   t.name='Metal Plate 02 / '+name
   t.wrapS=t.wrapT=T.RepeatWrapping
   t.anisotropy=4
   plate[name]=t
 }))
}
export function surfaceUV(out,points,n) {
 const x=Math.abs(n.x),y=Math.abs(n.y),z=Math.abs(n.z)
 const [u,v]=y>=x&&y>=z?['x','z']:x>z?['z','y']:['x','y']
 const rectangular=points.length===4
 const w=rectangular?points[0].distanceTo(points[1]):0
 const h=rectangular?points[0].distanceTo(points[3]):0
 for(let i=0;i<points.length;i++){
   const p=points[i]
   out.push(p[u]+.137,p[v]+.271,w*(i===1||i===2?1:-1),h*(i>1?1:-1))
 }
}
// A photographic layer supplies plate oxidation, roughness and surface normal.
// Over it, edge wear is driven by the distance from the actual plate perimeter.
export function plating(shader,dome) {
 Object.assign(shader.uniforms,{plateBase:{value:plate.diff},plateARM:{value:plate.arm},plateN:{value:plate.normal}})
 shader.vertexShader='attribute vec4 stockUV; varying vec4 st; varying vec2 wh;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 st=stockUV; wh=abs(st.zw);
 #ifdef USE_INSTANCING
 st.xy+=vec2(.359,.71)*float(gl_InstanceID);
 #endif`)
 shader.fragmentShader=`uniform sampler2D plateBase,plateARM,plateN;
 varying vec4 st; varying vec2 wh;
 vec3 rollNormal(vec3 vpos,vec3 N,vec2 uv, vec2 relief){
   vec3 a=cross(dFdy(-vpos),N),b=cross(N,dFdx(-vpos));
   vec2 du=dFdx(uv),dv=dFdy(uv);
   vec3 t=a*du.x+b*dv.x,v=a*du.y+b*dv.y;
   float size=inversesqrt(max(1.e-15,max(dot(t,t),dot(v,v))));
   return normalize(N+(relief.x*t+relief.y*v)*size);
 }
 `+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   float hull=${dome?'1.-step(.01,td.z)':'1.-step(.1,abs(finish.z))'};
   float glassPanel=${dome?'0.':'step(.1,-finish.z)'};
   vec2 sheetUV=st.xy*.57;
   vec3 coat=texture2D(plateBase,sheetUV).rgb;
   vec3 arm=texture2D(plateARM,sheetUV).rgb;
   vec3 relief=texture2D(plateN,sheetUV).rgb*2.-1.;
   vec2 md=.5*max(vec2(0.),wh-abs(st.zw));
   float dist=min(md.x,md.y);
   float width=max(.001,fwidth(dist));
   float edge=(1.-smoothstep(.002,.016+width,dist))*smoothstep(.047,.19,min(wh.x,wh.y));
   float erosion=clamp((coat.g-.32)*4.3,-.76,.85);
   float corrosion=clamp((coat.r-coat.b-.061)*7.+.05,0.,.7);
   float crack=clamp(1.-arm.r,0.,1.);
   float bright=clamp(edge*(.37+erosion)+max(erosion-.44,0.)*.38,0.,1.);
   diffuseColor.rgb*=mix(1.,max(.13,(1.+erosion*.75)*(1.-.79*crack)),hull+.16*glassPanel);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.138,.072,.037),corrosion*.64*hull);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.54,.535,.49),bright*hull*.83);
   roughnessFactor=clamp(roughnessFactor+hull*(.47*(arm.g-.56)+crack*.17-bright*.22),.115,.91);
   metalnessFactor=clamp(metalnessFactor+hull*(.14*(arm.b-.62)-.29*corrosion+.12*bright),0.,1.);
   normal=rollNormal(vViewPosition,normal,sheetUV,relief.xy*(hull*1.85+glassPanel*.15));
 `)
}
