// All scene and history samples are linear HDR. Conversion to the display
// transfer function happens only at the end of the lens pass.
export const resolve = /* glsl */ `
  uniform sampler2D radiance, field, previous;
  uniform vec2 pixel;
  uniform float weight;

  // Five-tap Catmull-Rom reconstruction. The negative outer lobes
  // compensate for the blur of repeated bilinear reprojection.
  vec4 historyAt(vec2 p){
    vec2 coord=p/pixel;
    vec2 base=floor(coord-.5)+.5;
    vec2 f=coord-base;
    vec2 a=f*(-.5+f*(1.-f*.5));
    vec2 b=1.+f*f*(-2.5+1.5*f);
    vec2 c=f*(.5+f*(2.-1.5*f));
    vec2 d=f*f*(-.5+.5*f);
    vec2 bc=b+c;
    vec2 mid=(base+c/bc)*pixel;
    vec4 center=texture(previous,mid);
    vec3 sides=texture(previous,vec2((base.x-1.)*pixel.x,mid.y)).rgb*a.x*bc.y
              +texture(previous,vec2((base.x+2.)*pixel.x,mid.y)).rgb*d.x*bc.y
              +texture(previous,vec2(mid.x,(base.y-1.)*pixel.y)).rgb*a.y*bc.x
              +texture(previous,vec2(mid.x,(base.y+2.)*pixel.y)).rgb*d.y*bc.x;
    return vec4((center.rgb*bc.x*bc.y+sides)/(bc.x+bc.y-bc.x*bc.y),center.a);
  }

  // For moving silhouettes, a history sample can contain the entire
  // street behind the object. Integrate along the edge in this frame.
  vec3 spatialAA(vec3 rgb,float speed) {
    vec2 halfPx=pixel*.5;
    vec3 weights=vec3(.25,.5,.25);
    float tl=dot(texture(radiance,uv+halfPx*vec2(-1,1)).rgb,weights);
    float tr=dot(texture(radiance,uv+halfPx).rgb,weights);
    float bl=dot(texture(radiance,uv-halfPx).rgb,weights);
    float br=dot(texture(radiance,uv+halfPx*vec2(1,-1)).rgb,weights);
    float hi=max(max(tl,tr),max(bl,br));
    float lo=min(min(tl,tr),min(bl,br));
    vec2 tangent=vec2(tl+tr-bl-br,tl+bl-tr-br);
    tangent*=pixel*min(14.,1./(max(abs(tangent.x),abs(tangent.y))+.0001));
    vec3 a=texture(radiance,uv+tangent*.67).rgb;
    vec3 b=texture(radiance,uv-tangent*.67).rgb;
    vec3 result=(a+b)*.5;
    float mixAA=smoothstep(.18,.64,(hi-lo)/(.085+hi));
    return mix(rgb,result,mixAA*mix(.43,.68,smoothstep(.2,3.,speed)));
  }

  vec3 encode(vec3 rgb) {
    return vec3(dot(rgb,vec3(.25,.5,.25)),(rgb.r-rgb.b)*.5,rgb.g*.5-(rgb.r+rgb.b)*.25);
  }
  vec3 decode(vec3 v) {
    return vec3(v.x+v.y-v.z,v.x+v.z,v.x-v.y-v.z);
  }
  void main(){
    vec3 motion=texture(field,uv).xyz;
    vec3 now=texture(radiance,uv).rgb;
    vec2 at=uv-motion.xy;
    vec4 last=historyAt(at);
    vec3 center=encode(now);
    vec3 lo=center,hi=center,avg=vec3(0.);
    for(int i=0;i<4;i++){
      vec2 o=i==0?vec2(-1,0):i==1?vec2(1,0):i==2?vec2(0,-1):vec2(0,1);
      vec3 sampleColor=encode(texture(radiance,uv+o*pixel).rgb);
      avg+=sampleColor*.25;
      lo=min(lo,sampleColor);
      hi=max(hi,sampleColor);
    }
    // Clip into a local luminance/chroma box, rather than accumulating
    // background colour when a hand reveals a previously hidden surface.
    vec3 old=encode(last.rgb);
    float speed=length(motion.xy/pixel);
    float depthError=abs(last.a-motion.z)/max(.1,motion.z);
    float reject=smoothstep(.009,.048,depthError)*mix(.14,1.,smoothstep(.3,1.8,speed));
    float flicker=abs(center.x-old.x)/(.1+max(center.x,old.x));
    float keep=weight*mix(.84,.36,smoothstep(.0,3.,speed));
    keep*=1.-reject;
    keep*=1.-.81*smoothstep(.12,.84,flicker)*smoothstep(.3,2.,speed);
    if(any(lessThan(at,vec2(0.)))||any(greaterThan(at,vec2(1.))))keep=0.;
    vec3 stable=decode(clamp(old,lo,hi));
    float detail=1.-smoothstep(.23,.67,(hi.x-lo.x)/(hi.x+.14));
    float sharpen=detail*mix(.79,.18,smoothstep(5.8,12.,motion.z));
    vec3 fresh=now+sharpen*(now-decode(avg));
    if((hi.x-lo.x)>.25*(hi.x+.08))fresh=spatialAA(fresh,speed);
    color=vec4(max(vec3(0.),mix(fresh,stable,keep)),motion.z);
  }
`

// Extract a soft shoulder, then gather at two spatial scales.
export const glare = /* glsl */ `
  uniform sampler2D source;
  uniform vec2 radius;
  uniform float knee;
  void main(){
    vec3 sum=vec3(0.);
    for(int i=0;i<4;i++){
      vec2 d=vec2((i&1)==1?1.:-1.,i<2?-1.:1.);
      vec3 value=texture(source,uv+d*radius).rgb;
      float bright=max(value.r,max(value.g,value.b));
      sum+=min(vec3(9.),value)*smoothstep(knee*.48,knee+.01,bright);
    }
    color=vec4(sum*.25,1.);
  }
`

export const finish = /* glsl */ `
  uniform sampler2D image, field, tight, wide;
  uniform vec2 pixel;
  uniform float shutter, night, quality, focalPixels;
  uniform mat4 inverseLens;
  uniform vec3 sources[2], irradiance[2];
  // Integrate two soft volumes around the real shop emitters. Stop the
  // camera ray at the first surface, including hands and airborne props.
  vec3 scatter(float depth){
    vec3 view=(inverseLens*vec4(uv*2.-1.,1.,1.)).xyz;
    vec3 ray=normalize(view);
    float distance=-depth/ray.z;
    vec3 result=vec3(0.);
    for(int i=0;i<2;i++){
      float along=dot(ray,sources[i]);
      vec3 radial=sources[i]-ray*along;
      float profile=exp2(-dot(radial,radial)*.31);
      result+=irradiance[i]*(profile*smoothstep(-3.6,3.6,distance-along));
    }
    return result;
  }
  const vec3 luma=vec3(.2126,.7152,.0722);

  // Opposing horizon samples cancel the slope of the flat pavement.
  // Range is in scene metres, independent of render resolution.
  float horizon(vec2 offset,float z,float radius){
    float a=z-texture(field,uv+offset).z;
    float b=z-texture(field,uv-offset).z;
    float bend=clamp((a+b)*.74/radius-.08,0.,1.);
    return bend*(1.-smoothstep(radius*.9,radius*3.,max(abs(a),abs(b))));
  }
  float visibility(float z) {
    if(quality<.5 || z>14.)return 1.;
    vec2 p=pixel*focalPixels/max(1.,z);
    float occ=horizon(p*vec2(.03,0.),z,.03)+horizon(p*vec2(0.,.03),z,.03);
    occ+=horizon(p*vec2(.06,.06),z,.085)+horizon(p*vec2(-.06,.06),z,.085);
    if(quality>1.5)occ+=horizon(p*vec2(.145,.045),z,.15)+horizon(p*vec2(-.045,.145),z,.15);
    return 1.-min(.46,occ*.116);
  }

  vec3 lens(vec4 sample0){
    vec3 sum=sample0.rgb;
    float z=sample0.a;
    float count=1.;
    vec2 delta=texture(field,uv).xy*shutter;
    float magnitude=length(delta/pixel);
    delta*=min(1.,.012/pixel.y/max(1.,magnitude));
    float coc=smoothstep(6.6,18.,z)*max(1.,.0019/pixel.y);
    if(magnitude>1.25 || coc>.31){
      // A finite shutter along the screen velocity, with a small defocus
      // disc behind the stage. Depth gate both sides of every silhouette.
      vec2 direction=vec2(.79,.61);
      for(int j=0;j<6;j++){
        float t=(float(j)+(j<3?0.:1.))/6.-.5;
        vec2 d=delta*t+direction*pixel*coc;
        vec4 tap=texture(image,uv+d);
        float w=1.-smoothstep(.013,.055,abs(tap.a-z)/max(.1,z));
        sum+=w*tap.rgb;
        count+=w;
        direction=mat2(.5,.866025,-.866025,.5)*direction;
      }
    }
    return sum/count;
  }

  vec3 film(vec3 linear){
    // ACES filmic fit with a gentle saturation trim after the shoulder.
    vec3 x=max(vec3(0.),linear);
    vec3 mapped=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
    float y=dot(mapped,luma);
    mapped=mix(vec3(y),mapped,1.025);
    return clamp(mapped,0.,1.);
  }
  vec3 srgb(vec3 c){
    return mix(1.055*pow(c,vec3(1./2.4))-.055,c*12.92,lessThanEqual(c,vec3(.0031308)));
  }
  void main(){
    vec4 s=texture(image,uv);
    vec3 hdr=lens(s)*visibility(s.a);
    float distance=max(0.,s.a-5.5);
    float fog=1.-exp(-distance*.016);
    vec3 haze=mix(vec3(.031,.062,.134),vec3(.04,.045,.108),night);
    hdr=mix(hdr,haze,fog);
    if(quality>.5 && s.a>7.)hdr+=scatter(s.a);
    hdr*=mix(vec3(1.),mix(vec3(.83,.8,.93),vec3(.52,.67,.88),night),smoothstep(6.,16.,s.a));
    vec3 aureole=texture(tight,uv).rgb*.061+texture(wide,uv).rgb*.182;
    hdr+=aureole*mix(.33,1.,smoothstep(5.3,7.5,s.a));
    vec2 q=uv*2.-1.;
    float falloff=1.-.22*smoothstep(.46,1.9,dot(q,q));
    hdr*=falloff*(.81-.085*night);
    vec3 rgb=srgb(film(hdr));
    float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    color=vec4(rgb+(noise-.5)*.0038,1.);
  }
`
