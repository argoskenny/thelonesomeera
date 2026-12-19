import * as T from 'three'

// Tabulate planar null orbits once in units of Schwarzschild radius. For a
// distant observer, u = 1/r, u'' + u = 3u²/2 and u'(0) = 1/impact parameter.
// Concentrate samples at the capture boundary b = sqrt(27)/2. The fragment
// program can then gather multiple images of the same evolving gas sheet.
function paths() {
  const w = 1536, h = 512, d = 3 * Math.PI / (h - 1)
  const data = new Uint8Array(w*h*4)
  for (let i=0;i<w;i++) {
    const v = i/(w-1)*2-1
    const b = Math.sqrt(27)*.5 * (1+(v>0?9:1)*v*v*v)
    let u=0, speed=1/Math.max(.00001,b), exit=0
    for (let j=0;j<h;j++) {
      const k=(j*w+i)*4
      const f=Math.round(u*65535)
      data[k]=f>>8; data[k+1]=f&255
      if (u===1||exit) continue
      const mid=speed+.5*d*u*(1.5*u-1)
      u+=d*mid
      speed=mid+.5*d*u*(1.5*u-1)
      if(u>=1)u=1
      if(u<0){exit=d*(j+1-u/(d*mid));u=0}
    }
    // Outgoing direction, used to lens the star field.
    data[i*4+2]=Math.round(127.5*(1+Math.sin(exit)))
    data[i*4+3]=Math.round(127.5*(1+Math.cos(exit)))
  }
  const tx = new T.DataTexture(data,w,h)
  tx.minFilter=tx.magFilter=T.LinearFilter
  tx.needsUpdate=true
  return tx
}

function turbulence() {
  let seed=2189
  const bytes = new Uint8Array(512*512*4)
  for(let i=0;i<bytes.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    bytes[i]=seed>>>24
  }
  const tex=new T.DataTexture(bytes,512,512)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}

const fs=/* glsl */`
uniform sampler2D orbits,scatter,underlay;
uniform float clock,aspect,enter,outro,charge,blast,hit,beat,resolution;
uniform vec2 cursor,focus;
varying vec2 uvp;
const float PI=3.14159265;
const float TAU=6.28318531;
const float crit=2.59807621;
mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float cloud(vec2 q){
  vec3 v=texture2D(scatter,q*.002).rgb-.5;
  float a=texture2D(scatter,q*.008+v.xy*.0017).b-.5;
  float b=texture2D(scatter,q*.024).g-.5;
  return max(.0,.45+.67*v.x+.4*a+.26*b);
}
float radius(float s,float phi){
  vec2 v=texture2D(orbits,vec2(s,(.5+511.*phi/(3.*PI))/512.)).rg;
  return 1./max(.00001,dot(v,vec2(256.,1.))/257.);
}
float stars(vec2 p){
  vec2 cell=floor(p);
  vec4 dice=textureLod(scatter,(cell+.5)/512.,0.);
  vec2 q=fract(p)-.2-.6*dice.xy;
  float z=dot(q,q);
  return max(0.,(dice.z-.76)*4.)*exp(-z*(42.+76.*dice.y))*(.045+1.7*pow(dice.w,14.));
}
vec3 disk(float r,float angle,float impact,float phase,float lod){
  // Co-rotating layers of magnetised gas. Periodic turbulence in azimuth
  // eliminates the texture seam and bounds the orbital shear over time.
  float l=log(r);
  float az=angle/TAU + clock*.024 - .049*l + phase;
  vec2 a=vec2(az,l);
  vec3 fog=textureLod(scatter,a*vec2(8.,34.)/512.,0.).rgb-.5;
  float rib=l+.026*fog.x+.007*sin(4.*angle-1.41*clock+l*13.);
  vec2 eddy=vec2(az+clock*.011+fog.z*.022,rib);
  float n=textureLod(scatter,eddy*vec2(24.,104.)/512.,lod).g-.5;
  eddy.y+=n*.006;
  float mid=textureLod(scatter,eddy*vec2(48.,296.)/512.,lod+.6).b-.5;
  float grain=textureLod(scatter,eddy*vec2(138.,830.)/512.,lod+1.7).r-.5;
  float fine=textureLod(scatter,eddy*vec2(312.,1918.)/512.,lod+2.6).a-.5;
  float filaments=.5+.5*cos(225.*rib+4.1*n+1.1*mid);
  float lanes=exp2(fog.y*1.26+1.69*n+2.*mid+1.81*grain+1.25*fine);
  float fall=smoothstep(2.39,3.34,r)*(1.-smoothstep(8.,25.,r));
  // Blend subpixel filaments towards their mean energy, suppressing
  // the moiré otherwise visible on the edge-on foreground sheet.
  float sparks=mix(pow(filaments,10.),.1762,smoothstep(-2.3,-.1,lod));
  float flux=fall*pow(3.4/r,2.09)*(.44+lanes*.61+sparks*.79);
  // Doppler beaming and gravitational redshift across the two limbs.
  float temp=sqrt(max(.0,1.-1.5/r))/max(.38,1.-.68*impact/(r*sqrt(r)));
  float shifted=clamp(.73*temp+.17*flux-.067*(r-3.),0.,1.);
  vec3 heat=mix(vec3(1.,.112,.031),vec3(1.23,.64,.26),shifted);
  heat=mix(heat,vec3(1.42,1.14,.79),smoothstep(.79,1.16,temp)*.67);
  return heat*flux*(.34+.74*temp*temp);
}
// Trace rays through the breaking city. The radial fold images the remaining
// crystal around the rim while differential rotation winds cables into arcs.
vec3 infall(vec2 xy,vec2 anchor,float scale,float stage){
  float dist=max(.00001,length(xy));
  vec2 frame=vec2(aspect,1.);
  float inner=smoothstep(.22,.52,stage);
  float drag=smoothstep(.0,.81,stage);
  float outer=smoothstep(.14,.84,stage);
  float window=1.-smoothstep(.23,.59,length(uvp-.5));
  float closeup=1./(1.+dist*dist*17.);
  float twist=drag*(.42+2.72*closeup)+inner*.48*exp(-abs(dist-scale)*16.);
  float fold=1.-inner*min(.99,scale*scale/(dist*dist+.000012));
  vec2 bent=spin(-twist*window)*xy*fold*(1.+.36*outer*window);
  vec2 uv=(bent+anchor)/frame+.5;
  float rim=exp(-abs(dist-scale)*36.);
  vec2 path=vec2(-bent.y,bent.x)/frame*(.014+.047*rim)*drag*window;
  // Tapered orbital motion blur, strongest right at the photon ring.
  vec3 city=texture2D(underlay,uv).rgb*.34;
  city+=.235*(texture2D(underlay,uv+path*.39).rgb+texture2D(underlay,uv-path*.39).rgb);
  city+=.095*(texture2D(underlay,uv+path).rgb+texture2D(underlay,uv-path).rgb);
  vec2 transmission=1.-smoothstep(vec2(.38),vec2(.5),abs(uv-.5));
  float clip=transmission.x*transmission.y;
  float wall=1.-smoothstep(.27,.93,stage+.22*dist);
  float shadow=mix(1.,smoothstep(-.002,.009,dist-scale*inner),smoothstep(.245,.37,stage));
  city=mix(city,vec3(1.,.26,.044)*dot(city,vec3(.86,.52,.55)),drag*.81);
  return city*wall*shadow*mix(1.,clip,smoothstep(0.,.33,stage))*(1.+rim*inner*.65);
}
void main(){
  vec2 anchor=mix(focus,cursor*vec2(.021,.013),smoothstep(.31,.88,enter));
  vec2 xy=(uvp-.5)*vec2(aspect,1.)-anchor;
  float growth=.025+.975*smoothstep(.18,.995,enter);
  float scale=.166*min(1.,1.52*aspect)*(growth*(1.-.16*charge+.24*blast)+.27*outro);
  vec2 p=xy;
  p/=scale;
  float distanceToCore=max(.00001,length(p));
  float roll=.136+.038*sin(clock*.279)+.055*cursor.x+.43*outro+.084*charge
             -.61*(1.-smoothstep(.21,.94,enter));
  p=spin(-roll+outro*.54*log(distanceToCore+.1))*p;
  vec2 v=p/distanceToCore;
  float b=distanceToCore-1.;
  float s=(.5+1535.*(.5+.5*sign(b)*pow(abs(b)/(b>0.?9.:1.),1./3.)))/1536.;
  vec2 exitRay=texture2D(orbits,vec2(s,0.)).ba*2.-1.;
  // A line of sight can cross the emitting plane three times. The second
  // and third intersections form the thin inverted images at the limb.
  float tilt=.098+.019*sin(clock*.36)+.052*cursor.y+.045*charge
             +.64*(1.-smoothstep(.24,.85,enter));
  float phi=atan(tilt,-v.y);
  float az=atan(cos(phi),v.x*sin(phi)+.00001);
  float r=radius(s,phi);
  float r2=radius(s,phi+PI);
  float r3=radius(s,phi+TAU);
  float lod=log2(max(.00001,fwidth(log(r))*79.));
  float lod2=log2(max(.00001,fwidth(log(r2))*79.));
  float impact=p.x*crit;
  vec3 light=vec3(.0);
  if(r<25. && r>2.39)light=disk(r,az,impact,.0,lod);
  if(r2<25. && r2>2.39)light+=disk(r2,az+PI,impact,.0,lod2)*.58;
  if(r3<25. && r3>2.39)light+=disk(r3,az,impact,.0,.2)*.43;
  // Thin caustic, warm corona and the cool, gravitationally warped sky.
  float width=max(.006,1.6/(resolution*scale));
  vec3 gold=vec3(1.,.46,.115);
  light+=gold*(2.32*exp(-abs(b)/width)+.108*exp(-abs(b)*22.))*(1.+.48*v.x);
  light+=gold*.051*exp(-abs(p.y)*6.7)*exp(-abs(p.x)*.38);
  float outside=smoothstep(.0,.033,b);
  float grav=atan(exitRay.x,-exitRay.y);
  vec2 unwarped=v*(distanceToCore+.52*grav)+cursor*.08;
  float neb=cloud(unwarped*vec2(1.4,2.6)+vec2(.031*clock,4.));
  vec3 smoke=mix(vec3(.23,.054,.018),vec3(.027,.045,.144),smoothstep(-3.,1.,p.y-.23*p.x));
  vec3 sky=smoke*(.035+neb*neb*.35)*exp(-.27*abs(p.y));
  float dust=stars(unwarped*15.+clock*.013)+.46*stars(unwarped*37.+5.);
  sky+=vec3(.87,.84,1.)*dust*smoothstep(.2,1.88,b);
  light+=sky*outside;
  light*=.55+.56*charge+.76*blast+.13*hit+.027*beat;
  float heat=smoothstep(.32,.94,enter);
  light=mix(light*vec3(1.67,.064,.16),light,heat);
  light=mix(light,light.bgr*vec3(.67,.54,1.13)+vec3(.28,.013,.12)*light.r,outro);
  if(enter<1.){
    vec3 city=infall(xy,anchor,scale,enter);
    float ignition=smoothstep(.14,.48,enter);
    light*=ignition*(.72+.28*heat);
    light+=city;
  }
  gl_FragColor=vec4(light,1.-outro);
}`

export function createHorizon(scene){
  const uniforms={orbits:{value:paths()},scatter:{value:turbulence()},cursor:{value:new T.Vector2()},
    underlay:{value:null},focus:{value:new T.Vector2()}}
  for(const key of ['clock','aspect','enter','outro','charge','blast','hit','beat','resolution'])uniforms[key]={value:0}
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 uvp;void main(){uvp=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:fs
  })
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),material)
  plane.frustumCulled=false
  plane.renderOrder=0
  plane.layers.set(1)
  plane.name='HORIZON | photon orbits'
  scene.add(plane)
  function update(s,camera){
    const enter=T.MathUtils.clamp(s.progress-3,0,1)
    const outro=T.MathUtils.smoothstep(s.progress,4.08,4.94)
    plane.visible=enter>0&&outro<1
    const target=uniforms.cursor.value
    target.x=T.MathUtils.damp(target.x,s.mx,2.7,s.dt)
    target.y=T.MathUtils.damp(target.y,s.my,2.7,s.dt)
    if(!plane.visible)return
    uniforms.focus.value.set(s.focusX||0,s.focusY||0)
    for(const [k,v] of Object.entries({clock:s.t,aspect:camera.aspect,enter,outro,
      charge:s.charge,blast:s.blast,hit:s.hit,beat:s.pulse,resolution:s.height}))uniforms[k].value=v
  }
  update.underlay=uniforms.underlay
  return update
}
