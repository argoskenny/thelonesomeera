// Two depth-resolved layers. Gather premultiplied radiance and coverage
// through the same pupil so defocusing a petal never produces a black seam.
uniform sampler2D product, productZ, subject, subjectZ;
uniform vec4 aperture, focus; // texel, pupil, near mark / clipping planes, dioptres, far mark
uniform float opacity, strength;
uniform bool portrait;
varying vec2 uv0;
float distanceToEye(float d) {
  return focus.x*focus.y/(focus.y-d*(focus.y-focus.x));
}
vec4 pupil(sampler2D image,sampler2D depths,float mark,float gain) {
  float d=texture2D(depths,uv0).r;
  float z=d>=1.?mark:distanceToEye(d);
  float radius=min(.031/aperture.y,aperture.z*abs(focus.z-1./z))*gain;
  float lod=max(0.,log2(max(1.,radius*.5)));
  vec4 result=textureLod(image,uv0,lod);
  if(radius>.5){
    vec2 r=aperture.xy*radius;
    vec2 p=vec2(.952,.306);
    for(int i=0;i<SAMPLES;i++){
      vec2 st=uv0+r*p*sqrt((float(i)+.5)/float(SAMPLES));
      result+=textureLod(image,st,lod);
      p=mat2(-.737369,.67549,-.67549,-.737369)*p;
    }
    result/=float(SAMPLES+1);
  }
  return result;
}
void main(){
  float margin=portrait?smoothstep(.358,.446,1.-uv0.y):smoothstep(.452,.554,uv0.x);
  float vignette=1.-strength*margin;
  vec4 farImage=pupil(product,productZ,focus.w,smoothstep(0.,.1,strength));
  farImage.rgb*=1.-strength*.56;
  vec4 frame=farImage;
  if(opacity>.001){
    vec4 leaf=pupil(subject,subjectZ,aperture.w,1.);
    leaf*=opacity*(1.-margin);
    frame=leaf+farImage*(1.-leaf.a);
  }
  if(frame.a<.001)discard;
  gl_FragColor=vec4(frame.rgb/frame.a,frame.a*vignette);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Negative fill behind the wordmark and the small inspection controls.
  float top=smoothstep(portrait?.854:.835,.97,uv0.y);
  float bottom=1.-smoothstep(.025,.165,uv0.y);
  float controls=portrait?
    smoothstep(.27,.414,abs(uv0.x-.5))*(1.-smoothstep(.05,.16,abs(uv0.y-.69))):
    (1.-smoothstep(.0,.08,abs(uv0.y-.17)))*(1.-smoothstep(.078,.19,abs(uv0.x-.308)));
  gl_FragColor.rgb*=1.-strength*(.63*max(top,bottom)+.39*controls);
}
