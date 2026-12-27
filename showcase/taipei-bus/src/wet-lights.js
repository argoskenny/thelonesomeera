import * as T from 'three'

// For each light, intersect the ray from its virtual image below the
// asphalt to the camera with y=0. The reflection stretches along this ray,
// even when crossing traffic moves sideways relative to the driver.
export function wetLamps() {
  const detail=new T.TextureLoader().load('./asphalt-roughness.webp')
  detail.wrapS=detail.wrapT=T.RepeatWrapping
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    polygonOffset:true,polygonOffsetFactor:-1,
    uniforms:{asphaltGloss:{value:detail}},
    vertexShader:`
      varying vec3 intensity;
      varying vec2 pavement;
      varying vec3 beamSpace;
      void main(){
        vec2 source=instanceMatrix[3].xz;
        vec2 ray=cameraPosition.xz-source;
        vec2 forward=-instanceMatrix[2].xz;
        float range=max(length(ray),.01);
        ray/=range;
        float height=instanceMatrix[1].y;
        float centre=range*height/(height+abs(cameraPosition.y));
        float width=clamp(.42+.042*centre,.36,1.13);
        float reach=min(17.,1.5+1.96*centre);
        float along=(.5+position.z)*reach;
        float across=position.x*width*2.;
        pavement=source+ray*along+vec2(ray.y,-ray.x)*across;
        beamSpace=vec3(position.x*2.,along,centre);
        float cutoff=smoothstep(-.04,.89,dot(forward,ray));
        intensity=instanceColor*cutoff*(1.-smoothstep(42.,78.,range))*step(.01,cameraPosition.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(pavement.x,.018,pavement.y,1.);
      }`,
    fragmentShader:`
      uniform sampler2D asphaltGloss;
      varying vec3 intensity;
      varying vec2 pavement;
      varying vec3 beamSpace;
      void main() {
        vec2 coord=(pavement-vec2(280.,-200.))*vec2(140.,-140.)/1900.;
        float rough=texture2D(asphaltGloss,coord).g;
        float breakup=texture2D(asphaltGloss,coord*4.7).g;
        float across=beamSpace.x+(breakup-.5)*.37;
        float along=(beamSpace.y-beamSpace.z)/(.51+.59*beamSpace.z);
        float facet=clamp(1.8-1.63*rough+1.8*(breakup-.5),.07,2.);
        float mainLobe=exp(-22.*across*across-along*along*2.4);
        float wideLobe=exp(-5.*across*across-along*along*.98);
        float shape=mainLobe*.74+wideLobe*.16;
        float mask=smoothstep(.02,.38,beamSpace.y)*(1.-smoothstep(14.,17.,beamSpace.y));
        gl_FragColor=vec4(intensity*shape*mask*facet,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}
