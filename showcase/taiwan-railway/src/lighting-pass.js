// Linear HDR throughout. All lengths here are metres in camera space.
export const lightingPass=`
  uniform sampler2D sceneColor,sceneDepth,surface;
  uniform vec2 clipRange,scale,lensShift;
  uniform vec3 sunView,worldUp,sunTint,horizon;
  uniform float airDensity,daylight,phase,wet,inside;
  uniform vec2 portal;
  uniform int tier,carCount;
  uniform mat4 cars[5];
  // The body blocks a large portion of the sky below the solebar, even
  // when a wheel or bogie is outside the visible screen-space kernel.
  float trainShelter(vec3 p) {
    float occ=0.;
    for(int i=0;i<5;i++) {
      if(i>=carCount)break;
      vec3 q=(cars[i]*vec4(p,1.)).xyz;
      float vertical=smoothstep(-1.2,-.31,q.y)*(1.-smoothstep(.18,1.09,q.y));
      float body=(1.-smoothstep(.8,1.98,abs(q.x)))*(1.-smoothstep(9.1,10.43,abs(q.z)));
      float bogie=1.-smoothstep(.8,2.28,abs(abs(q.z)-6.971));
      occ=max(occ,vertical*body*(.75+.18*bogie));
    }
    return occ*(1.-smoothstep(28.,43.,-p.z));
  }

  float depthAt(vec2 uv) {
    float z=texture2D(sceneDepth,uv).r;
    return clipRange.x/(1.-z*(1.-clipRange.x/clipRange.y));
  }
  vec3 eye(vec2 uv,float z) {
    return vec3((uv*2.-1.+lensShift)*scale,-1.)*z;
  }
  vec2 project(vec3 p) {
    return .5-.5*(p.xy/(p.z*scale)+lensShift);
  }
  float margin(vec2 p) {
    vec2 d=min(p,1.-p);
    return min(d.x,d.y);
  }

  // Solid angle of nearby geometry. Reject samples behind the tangent
  // plane and use the physical search radius to reject off-surface halos.
  float obscurance(vec3 p,vec3 n,float seed) {
    float z=-p.z;
    int taps=tier==2?12:(tier==1?8:5);
    float radius=min(z*.24,1.35);
    vec2 range=.5*radius/(scale*z);
    float a=6.2831853*seed;
    vec2 d=vec2(cos(a),sin(a));
    float sum=0.;
    for(int i=0;i<12;i++){
      if(i>=taps)break;
      float t=(float(i)+.55)/float(taps);
      vec2 uv=v+d*range*(.035+.965*t*t);
      vec3 delta=eye(uv,depthAt(uv))-p;
      float r2=dot(delta,delta);
      float weight=max(0.,1.-r2/(radius*radius));
      float slope=dot(delta,n)*inversesqrt(.000001+r2);
      sum+=weight*max(0.,slope-.115);
      d=mat2(-.73737,.67549,-.67549,-.73737)*d;
    }
    return min(.65,2.7*sum/float(taps))*(1.-smoothstep(38.,100.,z));
  }

  // Screen-space march towards the key light for gaps smaller than the
  // directional shadow map texels (wheel flanges, rails, dark trim).
  float contact(vec3 p,vec3 n,float seed) {
    float len=clamp(-p.z*.055,.026,.72);
    float facing=dot(n,sunView);
    if(facing<=.0 || daylight<.01 || -p.z>64.) return 0.;
    int taps=tier==2?6:3;
    float occluder=0.;
    for(int i=0;i<6;i++) {
      if(i>=taps)break;
      float t=(float(i)+.6+seed*.45)/float(taps);
      vec3 q=p+sunView*len*t+n*len*.034;
      vec2 uv=project(q);
      float gap=-q.z-depthAt(uv);
      float occ=smoothstep(.014,.063,gap/len)*(1.-smoothstep(.3,.74,gap/len));
      occluder=max(occluder,occ*(1.-.58*t)*smoothstep(0.,.04,margin(uv)));
    }
    return occluder*smoothstep(.02,.38,facing)*(1.-smoothstep(25.,64.,-p.z));
  }

  // Screen-space specular for near polished surfaces. The forward BRDF
  // already integrated the HDR probe, so replace only the visible part.
  vec3 reflection(vec3 c,vec3 p,vec3 n,float gloss,float seed) {
    float z=-p.z;
    if(gloss<.59 || z>66. || z<1.45 || tier==0) return c;
    vec3 view=normalize(-p);
    vec3 ray=reflect(-view,n);
    float nv=max(0.,dot(n,view));
    float fresnel=.045+.955*pow(1.-nv,5.);
    int count=tier==2?16:9;
    float stepSize=.035+z*.018;
    vec3 a=p+n*stepSize*.52;
    vec3 b=a+ray*stepSize*(.7+seed*.56);
    for(int i=0;i<16;i++) {
      if(i>=count || b.z>-.15)break;
      vec2 hit=project(b);
      float border=margin(hit);
      if(border<0.) break;
      float diff=-b.z-depthAt(hit);
      float thickness=min(1.2,stepSize*.74+.055);
      if(diff>0. && diff<thickness) {
        // Refine the bracket before measuring coverage and incidence.
        for(int j=0;j<3;j++) {
          vec3 mid=.5*(a+b);
          if(-mid.z>depthAt(project(mid))) b=mid;
          else a=mid;
        }
        hit=project(b);
        float match=1.-smoothstep(.035,thickness,abs(-b.z-depthAt(hit)));
        float trust=smoothstep(0.,.10,border)*match*smoothstep(.59,.86,gloss);
        vec3 sampleLight=min(texture2D(sceneColor,hit).rgb,vec3(4.));
        return mix(c,sampleLight,trust*min(.8,fresnel+.09*wet));
      }
      a=b;
      stepSize*=1.26;
      b+=ray*stepSize;
    }
    return c;
  }
  void main() {
    vec3 c=texture2D(sceneColor,v).rgb;
    vec4 info=texture2D(surface,v);
    float z=depthAt(v);
    vec3 p=eye(v,z);
    vec3 ray=normalize(p);
    float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+phase);
    if(info.a>.005 && z<100.) {
      vec2 xy=info.rg*2.-1.;
      vec3 n=normalize(vec3(xy,sqrt(max(.001,1.-dot(xy,xy)))));
      float occ=obscurance(p,n,seed);
      float shadow=contact(p,n,seed);
      c=reflection(c,p,n,info.a,seed);
      if((info.b<.001 || info.b>.999) && z<43. && carCount>0)c*=1.-trainShelter(p);
      c*=1.-occ*vec3(1.05,1.,.94);
      c*=1.-daylight*shadow*vec3(.43,.39,.34);
    }
    // Integrate a humidity layer whose density falls exponentially with
    // height. Fade out at the far sky where the dome owns the horizon.
    if(z>4. && z<3600.) {
      float path=length(p);
      float h=clamp(dot(p,worldUp)*.006,-1.5,5.);
      float avg=abs(h)<.01?1.:(1.-exp(-h))/h;
      float optical=max(path-6.,0.)*avg*airDensity;
      float fwd=max(dot(ray,sunView),0.);
      float mie=.026/pow(1.55-1.455*fwd,1.5);
      float fog=1.-exp(-optical);
      vec3 inScatter=horizon+sunTint*mie*daylight;
      c=mix(c,inScatter,fog*(1.-smoothstep(810.,1750.,z)));
    }
    // Dark-adapted vision sees the exterior through the portal before
    // the exposure of the camera catches up.
    if(portal.x>0. && portal.x<210. && inside>0.) {
      float beyond=smoothstep(portal.x-1.,portal.x+10.,z);
      float wash=inside*beyond*(1.-smoothstep(86.,210.,portal.x));
      c=c*(1.+wash*18.)+wash*vec3(.24,.22,.195);
    }
    gl_FragColor=vec4(max(c,0.),clamp(log2(z)*.0625+.25,0.,1.));
  }
`
