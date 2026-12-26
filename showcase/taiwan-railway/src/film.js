// Resolve in a compressive luma/chroma space. The history stores log Z,
// allowing disocclusion tests even when the previous camera was in motion.
export const temporalPass=`
  layout(location=1) out highp vec4 motion;
  uniform sampler2D lit,previous,sceneDepth,surface,transforms;
  uniform mat4 stationary;
  uniform vec2 pixel,jitterDelta;
  uniform float feedback;

  vec3 encode(vec3 c) {
    float y=dot(c,vec3(.25,.5,.25));
    return vec3(y,.5*(c.r-c.b),c.g-y)/(1.+y);
  }
  vec3 decode(vec3 c) {
    return max(vec3(c.x-c.z+c.y,c.x+c.z,c.x-c.z-c.y),0.)/max(.02,1.-c.x);
  }
  vec3 tap(vec2 offset) {
    return encode(texture2D(lit,v+offset*pixel).rgb);
  }
  void main() {
    vec4 now=texture2D(lit,v);
    float d=texture2D(sceneDepth,v).r;
    int layer=int(texture2D(surface,v).b*255.+.5);
    vec4 ndc=vec4(vec3(v,d)*2.-1.,1.);
    vec4 prior=stationary*ndc;
    bool track=layer==255;
    bool leaves=layer==254;
    if(layer!=0 && !track && !leaves) {
      mat4 transform=mat4(texelFetch(transforms,ivec2(0,layer),0),
        texelFetch(transforms,ivec2(1,layer),0),
        texelFetch(transforms,ivec2(2,layer),0),
        texelFetch(transforms,ivec2(3,layer),0));
      prior=transform*ndc;
    }
    vec2 at=.5+.5*prior.xy/max(.001,prior.w);
    vec2 velocity=(v-at)/pixel-jitterDelta;
    // Store history on the unjittered grid. A motionless pixel must
    // integrate its subpixel samples, not blur the history every frame.
    at=v-velocity*pixel;
    vec4 old=texture2D(previous,at);
    vec3 a=tap(vec2(0.,-1.)),b=tap(vec2(0.,1.));
    vec3 c=tap(vec2(-1.,0.)),e=tap(vec2(1.,0.));
    vec3 center=encode(now.rgb);
    vec3 avg=(a+b+c+e+center)*.2;
    vec3 var5=.2*(a*a+b*b+c*c+e*e+center*center)-avg*avg;
    vec3 sigma=sqrt(max(var5,0.));
    vec3 limit=sigma*1.55+vec3(.005,.003,.003);
    vec3 history=encode(old.rgb);
    vec3 range=(history-avg)/limit;
    float clipScale=max(1.,max(abs(range.x),max(abs(range.y),abs(range.z))));
    history=avg+(history-avg)/clipScale;
    float change=abs(history.x-center.x);
    float speed=length(velocity);
    float weight=feedback*mix(.91,.66,smoothstep(0.,9.,speed));
    weight*=1.-.7*smoothstep(.06,.29,change);
    float expected=now.a+log2(max(.001,prior.w))*.0625;
    float dz=abs(old.a-expected);
    float edge=clamp(2.*sigma.x,0.,1.);
    float moving=smoothstep(.06,1.8,speed);
    weight*=1.-smoothstep(.0016,.007,dz)*mix(.32,1.,moving);
    // Sub-pixel silhouettes (wires, thin poles) alternate foreground and
    // background depths. Allow accumulation at static, high-contrast edges.
    if(dz>.007 && speed<.06) {
      history=mix(history,encode(old.rgb),.65+.35*edge);
      weight=feedback*.77;
    }
    // A distant spray covers hundreds of subpixel leaves. Reproject the
    // static canopy with a little more history, but reject exposed background
    // and nearby fast-moving foliage. The rail layer remains independent.
    if(leaves){
      float stable=smoothstep(.528,.636,now.a)*(1.-smoothstep(1.6,7.,speed));
      stable*=(1.-smoothstep(.003,.013,dz))*(1.-smoothstep(.056,.19,change));
      history=mix(history,encode(old.rgb),stable*.57);
      weight=mix(weight,.92*feedback,stable*.84);
    }
    // At grazing angles the rail head and bed may exchange coverage
    // every jitter sample. Keep subpixel energy for slow-moving track
    // pixels, but reject genuine disocclusions and rapid camera pans.
    if(track) {
      float stable=(1.-smoothstep(.25,2.2,speed))*(1.-smoothstep(.012,.031,dz));
      history=mix(history,encode(old.rgb),.9*stable);
      weight=mix(weight,.94*feedback,stable);
    }
    if(prior.w<.0 || any(greaterThan(abs(at-.5),vec2(.5))))weight=0.;
    gl_FragColor=vec4(decode(mix(center,history,weight)),now.a);
    // Signed screen velocity, quarter-pixel units. The next pass never
    // samples the jitter or any previous-frame blur.
    motion=vec4(clamp(round(velocity*4.)*feedback,-127.,127.)/255.+128./255.,0.,1.);
  }
`

export const bloomPass=`
  uniform sampler2D source,sceneDepth;
  uniform vec2 pitch,sunUV;
  uniform float first,glare;
  uniform vec3 sunTint;
  vec3 tap(vec2 offset) {
    vec3 c=texture2D(source,v+pitch*offset).rgb;
    if(first<.5)return c;
    float b=max(c.r,max(c.g,c.b));
    float knee=clamp(b-.64,0.,.94);
    float light=max(b-1.11,knee*knee/1.88);
    return c*(min(light,6.)/max(b,.001));
  }
  void main() {
    vec3 bright=.25*(tap(vec2(-1.,-1.))+tap(vec2(1.,1.))+
                      tap(vec2(-1.,1.))+tap(vec2(1.,-1.)));
    if(glare>.01) {
      float shafts=0.;
      float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      for(int i=0;i<14;i++) {
        vec2 q=mix(v,sunUV,(float(i)+jitter)*.055);
        if(any(greaterThan(abs(q-.5),vec2(.5))))break;
        shafts+=smoothstep(.99984,.99999,texture2D(sceneDepth,q).r);
      }
      bright+=glare*sunTint*shafts*.085*exp(-3.2*distance(sunUV,v));
    }
    gl_FragColor=vec4(bright,1.);
  }
`

export const finishPass=`
  uniform sampler2D resolved,velocity,glow1,glow2,glow3,drops;
  uniform bool showDrops;
  uniform vec2 scale;
  uniform mat4 eyeToCab;
  vec3 refractGlass(vec3 c,float depth) {
    vec3 direction=mat3(eyeToCab)*vec3((v*2.-1.)*scale,-1.);
    if(direction.z>=-.01)return c;
    vec3 origin=eyeToCab[3].xyz;
    float distanceToGlass=(-1.292-origin.z)/direction.z;
    if(depth<distanceToGlass-.02)return c;
    vec3 hit=origin+direction*distanceToGlass;
    vec2 uv=(hit.xy-vec2(0.,2.643))/vec2(2.54,1.052)+.5;
    if(any(greaterThan(abs(uv-.5),vec2(.5))))return c;
    vec4 drop=texture2D(drops,uv);
    if(drop.a<.003)return c;
    vec2 unit=1./vec2(textureSize(drops,0));
    vec2 slope=vec2(texture2D(drops,uv+vec2(unit.x,0.)).a-texture2D(drops,uv-vec2(unit.x,0.)).a,
                    texture2D(drops,uv+vec2(0.,unit.y)).a-texture2D(drops,uv-vec2(0.,unit.y)).a);
    vec3 ray=refract(vec3(0.,0.,-1.),normalize(vec3(slope*2.,1.)),.75);
    vec3 behind=texture2D(resolved,v+.035*ray.xy/scale).rgb;
    float lens=smoothstep(.01,.24,drop.a);
    return mix(c,behind,.88*lens)*(1.-.76*drop.a)+drop.rgb*drop.a*.69;
  }
  uniform vec2 pixel;
  uniform float exposure,shutter,inside,evening,cloud;
  uniform int tier;
  void main() {
    vec4 center=texture2D(resolved,v);
    vec2 vel=(texture2D(velocity,v).rg*255.-128.)*.25;
    float len=length(vel);
    vec3 c=center.rgb;
    float z=exp2((center.a-.25)*16.);
    if(shutter>0. && len>.9 && z>1.45) {
      vec2 travel=vel*pixel*min(shutter,12./len);
      float total=1.;
      int count=tier==2?6:4;
      for(int i=0;i<6;i++){
        if(i>=count)break;
        float slice=(float(i)+.5)/float(count)-.5;
        vec4 s=texture2D(resolved,v+travel*slice);
        float w=1.-smoothstep(.002,.018,abs(s.a-center.a));
        c+=s.rgb*w;
        total+=w;
      }
      c/=total;
    } else {
      // Mild reconstruction sharpening for instruments, contact wires and
      // distant detail. Only restore contrast where there is no smear.
      vec3 near4=texture2D(resolved,v+vec2(pixel.x,0.)).rgb+
        texture2D(resolved,v-vec2(pixel.x,0.)).rgb+
        texture2D(resolved,v+vec2(0.,pixel.y)).rgb+
        texture2D(resolved,v-vec2(0.,pixel.y)).rgb;
      c+=clamp(.21*(c-near4*.25),-.18*c,.17*c);
    }
    if(showDrops)c=refractGlass(c,z);
    vec3 halo=texture2D(glow1,v).rgb*.45+texture2D(glow2,v).rgb*.34+texture2D(glow3,v).rgb*.39;
    float exterior=smoothstep(1.1,2.5,z);
    c+=halo*mix(.058,.136,exterior);
    // Balance the diffuse skylight separately from sunlit highlights.
    float l=dot(c,vec3(.2126,.7152,.0722));
    float shade=1.-smoothstep(.025,.31,l);
    vec3 lift=mix(vec3(.88,.974,1.055),vec3(.93,1.,1.06),cloud);
    vec3 sun=mix(vec3(1.065,1.023,.955),vec3(1.09,.998,.91),evening);
    c*=mix(vec3(1.),mix(sun,lift,shade),exterior*(1.-.58*inside));
    c=mix(c,vec3(l),.055*exterior);
    c+=vec3(.0019,.0029,.0044)*shade;
    vec2 lens=(v-.5)*1.36;
    float corner=dot(lens,lens);
    c*=exposure*(1.035-.27*corner*corner);
    gl_FragColor=vec4(max(vec3(0.),c),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    gl_FragColor.rgb+=vec3((noise-.5)/255.);
  }
`
