uniform mat4 projectionMatrix;
uniform sampler2D lightMap;
uniform sampler2D foreground, foregroundZ, background, backgroundZ;
uniform mat4 toFront, toBack;
uniform float mirrored, bounce;
uniform sampler2D satin;
uniform float decoration;
uniform vec2 botanicalExposure;
uniform sampler2D inside;
uniform sampler2D letters;
uniform mat4 modelMatrix;
uniform vec3 absorb;
uniform vec3 dye;
uniform vec3 metal;
uniform float sweep;
uniform float studioAngle;
uniform float noir;
uniform float clockTime;
#ifdef LIQUID
  varying vec4 surface;
#endif
varying vec3 P;
varying vec3 N;
varying vec3 world;
varying vec3 localView;
varying vec4 clip;

float sq(float x) { return x*x; }
float lobe(float d, float w) {return exp(-sq(d/w));}
float fresnel(float cosine, float f0) {
  return f0+(1.-f0)*pow(clamp(1.-cosine,0.,1.),5.);
}
vec3 studio(vec3 r) {
  vec2 uv=vec2(atan(r.z,r.x)*.159154943+studioAngle,asin(clamp(r.y,-1.,1.))*.318309886)+.5;
  return texture2D(lightMap,uv).rgb;
}
float film(vec3 p) {
  return fract(52.982*fract(dot(p,vec3(.06711,.00583,.0311))));
}
float ink(vec2 st,float face) {
  vec2 masks=texture2D(letters,st).rg;
  return mix(masks.g,masks.r,face);
}
// Intersect a ray inside the convex crystal with the six faces and the
// three families of chamfer planes. Each row folds the opposite facets
// into the ray's octant. Use the shortest positive distance for the exit.
vec4 nextFacet(vec3 x,vec3 dir) {
  vec3 signD=sign(dir);
  vec3 d=abs(dir)+.000001;
  vec3 g=vec3(1.2,1.22,.67)-x*signD;
  vec3 k=g/d;
  vec3 cut=(g+g.yzx-vec3(.135,.152,.16))/(d+d.yzx);
  vec4 hit=vec4(1.,0.,0.,k.x);
  if(k.y<hit.w) hit=vec4(0.,1.,0.,k.y);
  if(k.z<hit.w) hit=vec4(0.,0.,1.,k.z);
  if(cut.x<hit.w) hit=vec4(.7071,.7071,0.,cut.x);
  if(cut.y<hit.w) hit=vec4(0.,.7071,.7071,cut.y);
  if(cut.z<hit.w) hit=vec4(.7071,0.,.7071,cut.z);
  return vec4(hit.xyz*signD,max(hit.w,.001));
}
vec3 facets(vec3 ray,vec3 tint) {
  vec3 x=P+vec3(0.,1.22,0.);
  vec3 energy=vec3(1.), illumination=vec3(0.);
  for(int i=0;i<3;i++){
    vec4 h=nextFacet(x,ray);
    x+=h.w*ray;
    // Slightly curved inner mould at the heel and edges.
    vec3 n=normalize(h.xyz+(.032+.06*abs(x.y))*sin(3.1*x.yzx+.41*x.zxy));
    float cosine=clamp(dot(n,ray),0.,1.);
    float disc=1.-2.298*(1.-cosine*cosine);
    float tr=disc<=0.?0.:1.-fresnel(sqrt(max(0.,disc)),.042);
    vec3 exitDir=1.516*ray-(1.516*cosine-sqrt(max(0.,disc)))*n;
    vec3 probe=studio(normalize(mat3(modelMatrix)*exitDir));
    float lip=min(1.2-abs(x.x),1.22-abs(x.y));
    float strip=lobe(lip-.14,.009)+.56*lobe(lip-.025,.006);
    illumination+=energy*(tr*probe*.126+metal*strip*.42);
    energy*=tint*(1.-tr)*.875;
    ray=reflect(ray,n);
    x=clamp(x,vec3(-1.199,-1.219,-.669),vec3(1.199,1.219,.669));
  }
  return illumination;
}

#ifdef OUTER
// Parallax-corrected local reflections. Intersect a ray with the projected
// depth field of a real sprig, in the same linear space as the HDR lighting.
vec4 botanical(vec3 origin, vec3 ray, mat4 capture, sampler2D colour, sampler2D distanceMap, float lod) {
  if(decoration<.002) return vec4(0.);
  if(mirrored>.5) {
    origin.y=-3.585-origin.y;
    ray.y=-ray.y;
  }
  vec3 a=(capture*vec4(origin,1.)).xyz;
  vec3 b=mat3(capture)*ray;
  if(b.z<.035 || a.z>.2) return vec4(0.);
  vec2 slope=.5*b.xy/b.z;
  vec2 uv=.5+.5*a.xy-a.z*slope;
  if(max(abs(uv.x-.5),abs(uv.y-.5))>.498) return vec4(0.);
  float z=texture2D(distanceMap,uv).r;
  vec2 shift=slope*(2.*z-1.);
  // Near a silhouette limit the correction to the neighbouring texels to
  // avoid holes when a petal passes in front of another in the capture.
  if(z<1.) uv+=shift/(2.5+23.*length(shift));
  vec4 light=textureLod(colour,uv,lod);
  float frame=1.-smoothstep(.45,.499,max(abs(uv.x-.5),abs(uv.y-.5)));
  float cover=frame*smoothstep(.04,.22,b.z)*(1.-smoothstep(-.06,.13,a.z));
  return light*(decoration*cover);
}
vec4 nearPlant(vec3 origin,vec3 ray,float lod){
  return botanicalExposure.x*botanical(origin,ray,toFront,foreground,foregroundZ,lod);
}
vec4 farPlant(vec3 origin,vec3 ray,float lod){
  return botanicalExposure.y*botanical(origin,ray,toBack,background,backgroundZ,lod);
}
vec3 garden(vec3 origin, vec3 ray) {
  vec3 plant=ray.z>0.?nearPlant(origin,ray,1.5).rgb:farPlant(origin,ray,1.25).rgb;
  if(ray.z>-.18) return plant;
  float travel=max(0.,origin.z+1.55)/-ray.z;
  vec4 projected=projectionMatrix*viewMatrix*vec4(origin+ray*travel,1.);
  vec2 uv=.5+.5*projected.xy/projected.w;
  vec2 st=abs(uv-.5);
  float frame=1.-smoothstep(.46,.497,max(st.x,st.y));
  vec2 cloth=(uv-.5)*vec2(.86,.82)+.5+ray.xy*.29;
  float fold=texture2D(satin,cloth).r;
  return plant+frame*.48*fold*fold*mix(vec3(1.),sqrt(dye),.56);
}

// The base is a thick prism. Follow rays to the opposite bevel, through
// the concave underside and back toward the rounded liquid reservoir.
vec3 baseOptics(vec3 pos, vec3 ray, vec3 tint) {
  vec3 x=pos+vec3(0.,1.22,0.);
  vec3 energy=vec3(1.), radiance=vec3(0.);
  for(int i=0;i<3;i++) {
    vec4 hit=nextFacet(x,ray);
    vec3 end=x+hit.w*ray;
    // The push-up inside the bearing ring. Intersect the raised flat then
    // use its radial profile to recover the curved transition and normal.
    if(ray.y<-.001 && end.y<-1.15) {
      float top=(-1.152-x.y)/ray.y;
      vec2 a=x.xz+max(0.,top)*ray.xz;
      vec2 d=abs(a)-vec2(.823,.293);
      float h=1.-smoothstep(-.053,.082,max(d.x,d.y));
      float t=(-1.22+.068*h-x.y)/ray.y;
      if(t>0. && t<hit.w) {
        end=x+t*ray;
        vec2 g=sign(a)*vec2(smoothstep(-.024,.024,d.x-d.y),smoothstep(-.024,.024,d.y-d.x));
        hit=vec4(normalize(vec3(-g.x*3.36*h*(1.-h),-1.,-g.y*3.36*h*(1.-h))),t);
      }
    }
    // A Fresnel return at the curved crystal/perfume interface carries
    // a coloured, inverted image of the fill into the foot.
    float t=clamp((-.833-x.y)/max(ray.y,.00001),0.,hit.w);
    vec3 pool=x+t*ray;
    vec2 edge=max(abs(pool.xz)-vec2(.844,.362),vec2(0.))/.145;
    float r=length(edge);
    float enters=smoothstep(.0,.06,ray.y)*smoothstep(-.012,.019,end.y+.833)*(1.-smoothstep(.82,1.04,r));
    vec3 poolN=normalize(vec3(-sign(pool.x)*edge.x,1.,-sign(pool.z)*edge.y));
    float glancing=abs(dot(ray,poolN));
    float reflected=fresnel(glancing,.00265);
    float rim=lobe(glancing-.435,.06)+.32*lobe(r-.83,.096);
    vec3 stain=exp(-absorb*(.08+.46*glancing));
    radiance+=energy*enters*(stain*(.26+.55*rim)+dye*(.12+.65*rim));
    energy*=mix(vec3(1.),tint*(reflected+.14),enters);
    x=end;
    // Slight mould variation keeps grazing caustics off perfectly parallel lines.
    vec3 n=normalize(hit.xyz+.035*sin(vec3(4.6*x.z+2.*x.x,4.1*x.x+2.2*x.z,5.4*x.x-11.*x.y)));
    float cosine=clamp(dot(ray,n),0.,1.);
    float disc=1.-2.298*(1.-cosine*cosine);
    float transmit=smoothstep(-.054,.088,disc)*(1.-fresnel(sqrt(max(disc,0.)),.042));
    vec3 exitRay=normalize(mat3(modelMatrix)*(1.516*ray-(1.516*cosine-sqrt(max(disc,0.)))*n));
    vec3 exitPoint=(modelMatrix*vec4(x-vec3(0.,1.22,0.),1.)).xyz;
    vec3 softbox=studio(exitRay);
    softbox=softbox/(1.+.29*softbox);
    vec3 objectLight=garden(exitPoint,exitRay);
    float stepY=x.y+1.22;
    float shoulder=.152+.025*x.x*x.x+.011*sin(x.x*4.);
    float beam=stepY-shoulder;
    float cut=.48*lobe(beam,.009)+.25*lobe(beam+.024,.01)+.15*lobe(beam-.048,.023);
    float flag=.17+.83*sq(cos(2.9*x.x+1.2*x.z+12.*studioAngle));
    vec3 light=softbox*(.049+.099*flag)+objectLight*.83;
    light+=tint*(cut*(.11+.79*flag)+.012*lobe(beam-.022,.083));
    light+=dye*(.031+.49*lobe(beam-.119,.014))*flag;
    radiance+=energy*(transmit*light+.08*tint*lobe(disc,.044));
    energy*=exp(-vec3(.054,.039,.083)*hit.w)*(1.-transmit)*.89;
    if (max(energy.r,energy.g)<.012) break;
    ray=reflect(ray,n);
    x=clamp(x,vec3(-1.199,-1.219,-.669),vec3(1.199,1.219,.669));
  }
  return radiance;
}
#endif
void main() {
  vec3 v=normalize(localView);
  vec3 n=normalize(N);
  #ifdef OUTER
    float lower=1.-smoothstep(-2.28,-1.93,P.y);
    vec2 warp=vec2(.013*P.x+.003*sin(11.*P.x+2.*P.y),.045*sin(16.*P.y+1.8*sq(P.x))+.011*cos(4.3*P.x));
    n=normalize(n+vec3(warp,0.)*lower*abs(n.z));
  #endif
  vec3 wN=normalize(mat3(modelMatrix)*n);
  vec3 I=normalize(world-cameraPosition);
  float facing=abs(dot(v,n));
  float f=fresnel(facing,.042);
  vec3 reflection=studio(reflect(I,wN));
  vec3 outColor;
  #ifdef BACK
    vec3 ray=refract(I,-wN,.66);
    vec3 through=studio(ray);
    outColor=through*.008+reflection*(.007+f*.055)+.001*metal;
  #endif
  #ifdef WELL
    // Polished inner wall. Fresnel at the void is strongest above the fill line.
    float edge=1.-abs(n.z);
    outColor=reflection*(f+.055*edge)*.17+metal*.0035;
    outColor+=dye*lobe(P.y+.235,.054)*(.004+.13*abs(n.x));
  #endif
  #ifdef LIQUID
    // Beer–Lambert path to the exit slab, in the liquid's local coordinates.
    vec3 ray=refract(v,n,1./1.368);
    vec3 q=P+vec3(0.,1.193,0.);
    vec3 dir=mix(vec3(-1.),vec3(1.),step(vec3(0.),ray));
    vec3 dist=(vec3(.99,.86,.508)+vec3(0.,.173*step(0.,ray.y),0.)-q*dir)/max(abs(ray),vec3(.00001));
    float path=max(0.,min(dist.x,min(dist.y,dist.z)));
    float depth=surface.z;
    float riseRate=ray.y-dot(surface.xy,ray.xz);
    if (riseRate>0.) path=min(path,max(0.,depth)/riseRate);
    vec3 light=exp(-absorb*path);
    float x=abs(P.x);
    float y=P.y+2.055;
    float shoulder=1.-abs(n.z);
    float foot=exp(-9.*max(0.,y));
    float vein=.055+.42*lobe(x-.94,.03)+.68*foot;
    vec3 transmission=studio(mat3(modelMatrix)*ray)*.032+vec3(.086+.068*q.y+.052*P.x);
    outColor=light*transmission*(1.-.83*shoulder);
    outColor+=dye*(.017+vein*.22+foot*.31+shoulder*.06)*mix(1.,.021,noir);
    float fillet=length(max(vec2(x-.844,.195-y),0.)/vec2(.145,.195));
    float caustic=lobe(fillet-.91,.049)*.47+lobe(fillet-.8,.15)*.092;
    float focus=.06+1.21*sq(sin(P.x*2.+P.y*1.8+.54+v.x*6.));
    outColor+=dye*(.036*vein*shoulder+caustic*focus);
    outColor+=reflection*fresnel(facing,.008)*(.018+.072*shoulder);
    // Rim of the liquid touching the rounded glass. Light through the long
    // section is absorbed, near the tangent it escapes in a narrow ribbon.
    float angle=clamp(abs(dot(n,ray)),0.,1.);
    float limb=lobe(facing-.53,.28);
    float strip=.16+.84*sq(sin(P.y*2.+P.x+v.x*4.+studioAngle*14.));
    vec3 backlight=studio(mat3(modelMatrix)*reflect(ray,n));
    outColor+=limb*strip*(dye*.15+sqrt(dye)*min(backlight,vec3(2.))*.07);
    outColor+=dye*foot*focus*(.32*lobe(angle-.79,.05)+.13*lobe(fillet-.66,.09));
    // The reflected softbox, bright meniscus and shadow underneath all move
    // with the interface. The wetting line disappears against the shoulder.
    float air=smoothstep(-.018,.035,surface.w);
    float liquidFace=smoothstep(.12,.7,n.y);
    float width=clamp(fwidth(depth),.001,.006);
    float wet=lobe(depth+.021,.003+width)+.14*lobe(depth+.006,.014);
    float glint=.34+.66*sq(sin(3.*P.x+1.6*P.z+3.*v.x+5.*surface.x));
    vec3 normalFluid=normalize(vec3(-surface.x,1.,-surface.y));
    vec3 reflectedAir=studio(mat3(modelMatrix)*reflect(ray,normalFluid));
    float tangent=abs(dot(normalFluid,ray));
    float line=lobe(depth-.002,.003+width*.55);
    float fold=lobe(depth-.034-tangent*.036,.017+.03*tangent);
    outColor*=1.-.65*air*lobe(depth-.011,.013);
    float glancing=pow(1.-tangent,3.);
    outColor+=air*wet*(metal*.28+dye*.089)*glint;
    outColor+=air*line*glint*(vec3(.029)+.096*metal+.08*min(vec3(1.6),reflectedAir));
    outColor+=air*fold*glint*(.049*dye+.018*min(reflectedAir,vec3(1.)))*(1.-liquidFace);
    outColor+=air*liquidFace*glancing*sqrt(dye)*(.083*lobe(P.z-.298,.075)+.039*glint);
    float farEdge=smoothstep(.32,.49,abs(P.z));
    float reflectedStrip=lobe(P.z-.415-.18*surface.x,.048)+.62*lobe(P.z+.435+.12*surface.y,.028);
    vec3 sheen=metal*(.012+.33*reflectedStrip)*(.18+glint)+dye*(.012+.08*farEdge);
    outColor+=air*liquidFace*(sheen+min(reflection,vec3(2.))*.09);
  #endif
  #ifdef OUTER
    vec3 ray=refract(I,wN,1./1.516);
    // Project the path inside the solid wall into the separate interior pass.
    // Thickness varies from .152 at the front face to .376 at the heel.
    float heel=1.-smoothstep(-2.142,-2.017,P.y);
    float wall=mix(.152,.376,heel);
    vec3 shift=mat3(viewMatrix)*(ray-I)*(wall/max(.42,abs(dot(ray,wN))));
    vec2 offset=vec2(projectionMatrix[0][0],projectionMatrix[1][1])*shift.xy*.5/clip.w;
    vec2 center=clip.xy/clip.w*.5+.5;
    vec2 st=center+offset;
    vec2 dispersion=offset*.016;
    vec4 reservoir=texture2D(inside,st);
    vec3 inner=vec3(texture2D(inside,st+dispersion).r,reservoir.g,texture2D(inside,st-dispersion).b);
    vec3 facet=abs(n);
    float cut=1.-max(facet.x,max(facet.y,facet.z));

    float crown=smoothstep(-.22,-.12,P.y);
    float side=smoothstep(.943,1.13,abs(P.x));
    float depth=max(heel,max(side,crown));
    vec3 through=studio(ray);
    vec3 baseTint=mix(vec3(1.),sqrt(dye),.28);
    vec3 transmitted=inner*exp(-wall*(1.-baseTint)*1.6);
    // Slender flags and diffusers light the edges but leave the central
    // negative fill intact. Glints migrate across the prism as it turns.
    float u=abs(P.x), y=P.y+2.44;
    float flow=sin(P.x*3.+v.x*5.+clockTime*.32);
    float roll=P.x+.25*P.y-.44*v.x;
    float shine=.035+.965*sq(sin(P.y*1.52+P.x*1.3+v.x*4.));

    outColor=transmitted*(1.-f)*mix(.74,.18,depth);
    outColor+=reflection*f*(.21+.16*depth+cut*2.1)*mix(1.,shine,depth);
    outColor+=through*(.002+.012*depth+.057*cut)*baseTint;
    if(depth+cut>.005 && heel<.999) {
      vec3 reflected=facets(normalize(ray*mat3(modelMatrix)),baseTint);
      outColor+=reflected*(.025+depth*(.16+cut*1.15))*shine*(1.-heel);
      outColor+=garden(world,ray)*side*(1.-heel)*.37;
    }
    // Integrate the footprint of a pixel across the critical-angle line.
    // A single ray here can jump from a lit panel to total internal reflection.
    vec3 localRay=normalize(ray*mat3(modelMatrix));
    vec3 aperture=dFdy(localRay)*.36+dFdx(localRay)*.22;
    vec3 dp=dFdy(P)*.36+dFdx(P)*.22;
    if(heel>.001) {
      vec3 base=baseOptics(P,localRay,baseTint);
      #ifdef HIGH_SAMPLES
        base+=baseOptics(P+dp,normalize(localRay+aperture),baseTint);
        base+=baseOptics(P-dp,normalize(localRay-aperture),baseTint);
        base/=3.;
      #endif
      outColor=outColor*(1.-.62*heel)+heel*base*(1.-f)*(.84-.32*cut);
    }
    float seam=lobe(u-1.031+.038*v.x*sign(P.x),.008)*(.34+.33*sin(y*3.3+v.x*5.));
    float ridge=lobe(u-1.19,.005)*(.74+.74*cos(P.y*4.-v.y*5.));
    float rim=lobe(u-1.015,.005)+lobe(u-1.165,.004);
    float bend=pow(u*.9,4.)*.038-.019*sin(2.5*P.x+2.2*v.x+.4*flow);
    float spot=lobe(P.x-.25-v.x,.48)+.8*lobe(P.x+.92-v.x,.19);
    float caustic=lobe(y-.107-bend,.007)*(.05+.71*spot)+lobe(y-.155-.57*bend,.019)*spot*.21;
    outColor+=metal*(ridge+caustic+rim*shine*.62)+dye*seam;
    outColor+=baseTint*(lobe(y-.018,.004)+lobe(P.y+.019,.005))*(.86+.74*flow);
    outColor+=baseTint*(lobe(y-.151,.003)+lobe(P.y+.15,.005))*(.135+.123*flow);
    outColor+=metal*lobe(roll-.56,.36)*(.007+.14*cut+.035*heel)*(.7+.3*flow);
    outColor+=metal*(.048+.93*depth)*lobe(roll-sweep,.119)*2.;
    outColor+=vec3(.006)*lobe(roll+.95,.31);
    // Focused strips returned by the curved well. The specular peaks sit
    // at different depths from the external facet reflections.
    float gutter = 1.016 + .034*v.x*sign(P.x) + .009*sin(y*2.4+v.x);
    float strip = lobe(u-gutter,.013)+.13*lobe(u-gutter,.046);
    float torch = lobe(y-.61-v.x*.48,.28) + .61*lobe(y-2.+v.x,.29);
    float insideBase = .354+.074*pow(u,4.)-.084*v.y+.007*sin(P.x*5.+v.x*4.);
    float glint = lobe(y-insideBase,.004) + .19*lobe(y-insideBase,.02);
    float face = smoothstep(.05,.29,abs(P.z));
    float flash = lobe(y-.24-.065*roll,.076)*lobe(u-1.034,.091);
    float catchLight = lobe(u-.884+.17*y+.16*v.x,.175)*smoothstep(1.25,2.62,y);
    outColor+=face*(dye*strip*torch*1.62+metal*glint*spot*.59+baseTint*flash*(.16+cut*1.5+ridge*.69));
    outColor+=face*(dye*lobe(y-.211,.041)*(.015+.07*spot)+metal*catchLight*.038);
    outColor+=baseTint*lobe(u-1.092+.07*v.x*sign(P.x),.014)*(.04+.48*torch)*depth;
    // The near spray is reflected at the polished face and again at the
    // curved inside of the wall. Use separate origins for the two returns.
    if(decoration>.001){
      vec3 frontRay=reflect(I,wN);
      vec4 leaf=nearPlant(world,frontRay,1.08+cut);
      vec3 edgeN=normalize(n+vec3((.26+.068*noir)*sign(P.x)*smoothstep(.385,1.12,u),
                           -.275*smoothstep(1.26,2.25,-P.y),0.)*facet.z);
      vec3 returnRay=reflect(I,normalize(mat3(modelMatrix)*edgeN));
      vec4 echo=nearPlant(world+ray*wall,returnRay,1.73);
      float flank=1.-(1.-smoothstep(.32,1.07,u))*(1.-smoothstep(1.42,2.22,-P.y));
      float soft=1.-smoothstep(.14,1.2,dot(outColor,vec3(.25,.65,.1)));
      outColor*=1.-.22*leaf.a*soft;
      vec3 reflected=(leaf.rgb*min(.44,(1.28+1.54*flank)*f)+echo.rgb*(.084+.038*noir)*flank*baseTint)*bounce;
      outColor+=reflected/(1.+2.9*reflected)*(.26+.74*soft)*(.71+.29*flank);

      // A second path bends through the curved well towards the distant
      // flowers. A grazing ray crosses a shorter column of coloured juice.
      vec4 exitHit=nextFacet(P+vec3(0.,1.22,0.),localRay);
      vec3 exitPoint=world+ray*exitHit.w;
      vec3 exitN=normalize(mat3(modelMatrix)*exitHit.xyz);
      vec3 exitRay=refract(ray,-exitN,1.516);
      float clearPath=dot(exitRay,exitRay);
      vec3 bendN=mat3(modelMatrix)*vec3(sign(P.x)*smoothstep(.44,1.12,u),
                         .68*smoothstep(-.9,-.19,P.y),0.);
      vec3 refracted=normalize(mix(ray,exitRay,.68*clearPath)+bendN*.19*flank);
      vec4 bloom=farPlant(exitPoint,refracted,1.22);
      vec3 filterLight=exp(-absorb*(1.-depth)*(.17+.56*exitHit.w)*(1.-.64*flank));
      outColor*=1.-.34*bloom.a*soft;
      outColor+=bloom.rgb*filterLight*(.14+.19*depth)*(.36+.64*clearPath);

      // The radius of the inner shoulder compresses a wider field of view
      // into the faceted rim. The interior pass packs the moving wet edge
      // in alpha so the shift below the meniscus follows the actual liquid.
      vec2 well=vec2(P.x,P.y+1.135);
      vec2 curve=sign(well)*smoothstep(vec2(.23),vec2(.955),abs(well));
      float rounded=smoothstep(.24,.77,length(curve))*(1.-.79*depth)*facet.z;
      if(rounded>.002) {
        float wet=smoothstep(.1,.95,reservoir.a);
        float lip=4.*wet*(1.-wet);
        vec2 shiftWet=curve*mix(vec2(.337,.341),vec2(.394,.441),wet);
        shiftWet.y-=.062*lip;
        shiftWet.x+=.018*sin(P.y*17.+P.x*2.)*wet;
        vec3 pupil=mat3(modelMatrix)*vec3(shiftWet,0.);
        vec3 wide=normalize(mix(I,ray,.54)+pupil);
        vec4 spray=farPlant(world,wide,1.18+.48*wet);
        #ifdef HIGH_SAMPLES
          vec3 chroma=pupil*(.011+.015*lip);
          spray.r=farPlant(world,wide+chroma,1.25+.48*wet).r;
          spray.b=farPlant(world,wide-chroma,1.25+.48*wet).b;
        #endif
        vec3 light=spray.rgb*mix(baseTint,filterLight,.31+.29*wet)*(.21*bounce);
        outColor*=1.-spray.a*rounded*.33;
        outColor+=light*rounded*soft;
      }
    }
    // The inset meniscus bends the side-light around the inside corner.
    vec2 innerEdge=abs(vec2(P.x+.04*v.x,P.y+1.119+.045*v.y))-vec2(.821,.763);
    float contour=length(max(innerEdge,0.))+min(max(innerEdge.x,innerEdge.y),0.)-.159;
    float kicker=.13+.87*lobe(P.x-.47-v.x*.7,.73);
    float pool=lobe(contour-.009,.006)+.096*lobe(contour+.017,.032);
    outColor+=face*pool*kicker*dye*smoothstep(.32,2.04,-P.y);
    float corner=lobe(u-1.081,.084)*lobe(y-.175,.105);
    outColor+=corner*baseTint*(1.5*lobe(u+y*.61-1.163,.007)+.44*lobe(u-y*.54-.96,.009));
    float filigree = lobe(y-.086+.047*flow,.007)+lobe(y-.14-.018*flow,.017);
    outColor+=dye*filigree*heel*(.039+.34*lobe(P.x-.59-.4*v.x,.304));
    // Caustic image of the raised internal floor displaced by the exit pupil.
    float arc = .245+.075*sq(u)-.073*v.y+.036*sin(3.8*P.x-3.7*v.x);
    float focusA=lobe(P.x-.36+v.x,.49)+.66*lobe(P.x+.85+v.x,.27);
    outColor+=face*heel*(dye*.31+metal*.16)*focusA*(lobe(y-arc,.006)+.28*lobe(y-arc-.01,.02));
    // Occlusion from the crimp and the ridged gold collar on the shoulder.
    float collar=length(P.xz);
    float shade=1.-smoothstep(.36,.61,collar);
    outColor*=1.-.89*shade*smoothstep(-.12,.0,P.y);
    // Foil with a slightly proud bevel and a reverse acid etch.
    if (facet.z>.97) {
      float front=step(0.,P.z);
      vec2 coord=vec2(sign(P.z)*P.x,P.y+1.17)/1.9+.5;
      float mask=ink(coord,front);
      float embossed=ink(coord+vec2(.0008,-.001),front)-ink(coord-vec2(.0008,-.001),front);
      float beam=.53+.47*cos(roll*7.+v.x*9.+clockTime*.26);
      vec3 leaf=metal*(.42+beam*.78+film(P*8411.)*.16+1.4*lobe(roll-sweep,.22));
      leaf*=1.+.74*embossed;
      outColor=mix(outColor,leaf*mix(.49,1.,front),mask);
      outColor+=metal*max(0.,embossed)*.08;
    }
  #endif
  gl_FragColor=vec4(max(outColor,vec3(0.)),1.);
  #ifdef LIQUID
    gl_FragColor.a=.27+.73*smoothstep(-.016,.078,surface.z);
  #endif
  #if defined(BACK) || defined(WELL)
    gl_FragColor.a=0.;
  #endif
  #ifdef OUTER
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  #endif
}
