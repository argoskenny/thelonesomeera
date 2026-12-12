import * as T from 'three';
import {skyLight} from './weather';
import {seededRandom,vec} from '../../shared/geometry';

export function waterworks(scene:T.Scene,waves:T.Texture,sky:T.Texture,touch:boolean){
  const mirror=new T.PerspectiveCamera(),project=new T.Matrix4(),clock={value:0};
  const target=new T.WebGLRenderTarget(touch?384:768,touch?256:512,{depthBuffer:true});
  const ocean=new T.Mesh(new T.PlaneGeometry(2250,2250),new T.ShaderMaterial({
    uniforms:{clock,portSky:{value:sky},project:{value:project},waves:{value:waves},shore:{value:target.texture}},
    vertexShader:`
      varying vec3 world; varying vec4 reflected;
      uniform mat4 project;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;reflected=project*p;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 world;varying vec4 reflected;
      uniform sampler2D waves,shore,portSky;
      ${skyLight}
      uniform float clock;
      void main(){
        vec2 pos=world.xz;
        vec3 V=cameraPosition-world;
        float range=length(V);
        V=normalize(V);
        float t=clock*.046;
        vec2 a=texture2D(waves,pos*.049+vec2(t*.39,t*.93)).xy;
        vec2 b=texture2D(waves,-pos.yx*.089+vec2(-.27*t,.82*t)).yx;
        vec2 c=texture2D(waves,pos*.008+vec2(.06*t,.16*t)).xy;
        vec2 slope=(a+b+c-1.5)*vec2(.49,.62);
        vec3 N=normalize(vec3(slope.x,1.,slope.y));
        vec2 uv=(reflected.xy/reflected.w)*.5+.5+slope*min(.12,1.5/max(1.,range));
        vec3 reflectedColor=texture2D(shore,clamp(uv,.001,.999)).rgb;
        vec3 light=normalize(vec3(-.08,.18,-1.));
        float fres=.17+.66*pow(1.-max(0.,dot(N,V)),3.);
        float glitter=pow(max(0.,dot(N,normalize(V+light))),148.);
        float path=exp(-abs(V.x-.048)*10.);
        vec3 deep=mix(vec3(.004,.09,.132),vec3(.002,.44,.43),clamp(.45+.65*slope.x+.21*cos(.45*world.x)+.1*sin(.27*world.z),.0,1.));
        vec3 color=mix(deep,reflectedColor,fres)+vec3(.96,.90,.79)*glitter*1.8;
        color+=path*vec3(.12,.13,.12)*smoothstep(82.,240.,range);
        color=mix(color,vec3(.49,.75,.91)+path*.51,smoothstep(112.,680.,range));
        color=mix(color,skyAt(-V),smoothstep(473.,995.,range));
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  ocean.rotation.x=-Math.PI/2;
  scene.add(ocean);
  falls(scene,waves,clock);
  let prev=-Infinity;
  const last=new T.Matrix4(),projection=new T.Matrix4();
  const aim=vec(0,0,0),plane=new T.Vector4(),q=new T.Vector4();
  return (camera:T.PerspectiveCamera,time:number,renderer:T.WebGLRenderer)=>{
    clock.value=time;
    camera.updateMatrixWorld();
    const changed=!projection.equals(camera.projectionMatrix);
    const moving=!last.equals(camera.matrixWorld);
    if(!changed&&!moving&&time-prev<1.5)return;
    if(!changed&&moving&&time-prev<(touch?.42:.17)&&time!==prev)return;
    last.copy(camera.matrixWorld);projection.copy(camera.projectionMatrix);prev=time;
    mirror.position.copy(camera.position);mirror.position.y*=-1;
    camera.getWorldDirection(aim);aim.y*=-1;
    mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);mirror.up.y*=-1;
    mirror.lookAt(aim.add(mirror.position));
    mirror.updateMatrixWorld();
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    // Put the near clipping plane exactly on the surface. This eliminates
    // subterranean foundations that would otherwise fill the mirror.
    // Inverse-transpose of the view matrix times the horizontal plane (0,1,0,.015).
    const world=mirror.matrixWorld.elements;
    plane.set(world[1],world[5],world[9],world[13]+.015);
    const e=mirror.projectionMatrix.elements;
    q.set((Math.sign(plane.x)+e[8])/e[0],(Math.sign(plane.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
    plane.multiplyScalar(2/plane.dot(q));
    e[2]=plane.x;e[6]=plane.y;e[10]=plane.z+1;e[14]=plane.w;
    project.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const previous=renderer.getRenderTarget();
    ocean.visible=false;
    try{
      renderer.setRenderTarget(target);
      renderer.render(scene,mirror);
    }finally{
      renderer.setRenderTarget(previous);
      ocean.visible=true;
    }
  };
}

function falls(scene:T.Scene,waves:T.Texture,clock:{value:number}){
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,
    uniforms:{waves:{value:waves},clock},
    vertexShader:`
      varying vec2 v;uniform float clock;
      void main(){
        v=uv;
        vec3 p=position;
        p.x+=.11*sin(uv.x*33.+uv.y*12.+clock*1.7)*uv.y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 v;uniform sampler2D waves;uniform float clock;
      void main(){
        vec2 p=vec2(v.x*1.6,v.y*1.7-clock*.86);
        float w=texture2D(waves,p).r*.69+texture2D(waves,p*2.1).g*.31;
        float edge=smoothstep(.0,.19,min(v.x,1.-v.x)+.12*(w-.54));
        vec3 light=mix(vec3(.06,.68,.74),vec3(.9,.98,1.),smoothstep(.38,.75,w+v.y*.10));
        gl_FragColor=vec4(light,edge*(.21+w)*(.96-.68*smoothstep(.78,1.,v.y)));
      }`,
  });
  const geometry=new T.PlaneGeometry(1,1,16,42);
  const positions=geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
    const s=geometry.attributes.uv.getX(i)-.5,t=geometry.attributes.uv.getY(i);
    positions.setXYZ(i,-17.38+8.95*t+.31*Math.sin(t*2.4+s*2.5),73.07-73.16*t*t,80+s*(2.41+2.19*t*t)+.22*t*Math.sin(t*4.));
  }
  const cascade=new T.Mesh(geometry,mat);
  scene.add(cascade);
  const random=seededRandom(87);
  const data=Float32Array.from({length:3*550},()=>random());
  const spray=new T.BufferGeometry();
  spray.setAttribute('position',new T.BufferAttribute(data,3));
  const droplets=new T.Points(spray,new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float clock;
      void main(){
        float t=fract(position.x+clock*.228);
        vec3 p=vec3(-17.+(8.6+position.y*1.83)*t,73.-73.*t*t,80.+(position.z-.5)*(2.45+t*3.));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp(125.*(.25+position.y)*t/max(.1,-eye.z),.85,12.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`void main(){gl_FragColor=vec4(.39,.84,.94,.41*max(0.,1.-length(gl_PointCoord-.5)*2.));}`,
  }));
  droplets.frustumCulled=false;
  scene.add(droplets);
}
