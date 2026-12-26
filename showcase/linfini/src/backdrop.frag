varying vec2 uv0;
uniform sampler2D silk, citrus, flower, wood, mirror;
uniform float t, p, aspect, finale, foot, sea, tintMix, mobile;
uniform vec2 offset, focus;
uniform vec3 tint;
#include <common>
float pulse(float d,float w) { return exp(-abs(d/w)); }
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00583))));}
vec3 silkWorld(vec2 uv){
  vec2 pos=uv-.5;
  float zoom=1.+smoothstep(.04,.35,p)*.52-.42*smoothstep(.62,.78,p);
  vec2 st=pos*min(vec2(1.),vec2(aspect/1.777,1.777/aspect))*.94/zoom;
  st+=vec2(.5,.497)+offset*.012;
  st.y+=.009*sin(st.x*8.+t*.28)+.023*sin(st.x*5.+t*.15);
  st.y+=sea*.009*sin(st.x*38.-t*.93+st.y*15.);
  vec3 satin=texture2D(silk,st).rgb;
  float strength=dot(satin,vec3(.34,.5,.16));
  vec3 glow=tint*pow(strength,.83)*1.3;
  vec3 color=mix(satin,glow,tintMix*.87);
  float behindText=smoothstep(.62,.73,p)*smoothstep(.37,.59,uv.x);
  if(mobile>.5) behindText=smoothstep(.62,.73,p)*(1.-smoothstep(.28,.62,uv.y));
  else {
    // Flag the brightest fold just under the inspection controls.
    float shade=1.-smoothstep(.0,.14,abs(uv.y-.175));
    shade*=1.-smoothstep(.07,.23,abs(uv.x-.308));
    behindText=max(behindText,.84*shade*smoothstep(.62,.73,p));
  }
  return color*(.88-.72*behindText-.28*smoothstep(.14,.25,p)*(1.-smoothstep(.28,.52,p)));
}
vec3 notes(vec2 uv){
  float change=smoothstep(.43,.47,p), last=smoothstep(.53,.57,p);
  vec2 pos=uv-.5;
  vec2 st=pos*(.964+.017*sin(t*.23))+.5+offset*.009;
  if(mobile>.5) st=vec2(st.y,1.-st.x);
  vec2 a=st-.5;
  float z=.98-.1*smoothstep(.36,.47,p);
  vec3 color=texture2D(citrus,a*z+.5).rgb;
  if(change>0.){
    float petal=.995-.1*smoothstep(.43,.57,p);
    color=mix(color,texture2D(flower,.5+a*petal).rgb,change);
  }
  if(last>0.){
    float smoke=smoothstep(.5,1.,st.x);
    st.x+=smoke*(.014*sin(13.*st.y-t*.6)+.02*sin(st.y*9.+t*.26));
    color=mix(color,texture2D(wood,.5+(st-.5)*(1.-.11*smoothstep(.53,.66,p))).rgb,last);
  }
  return color*(.44+.56*smoothstep(0.,.155,min(uv.y,1.-uv.y)));
}
vec3 eclipse(vec2 uv){
  vec2 pt=(uv-focus)*vec2(aspect,1.);
  float radius=mix(.467,.291,mobile);
  pt.y-=mix(-.067,-.039,mobile);
  float d=length(pt)-radius;
  float spot=exp(-5.*distance(pt,vec2(-radius*.53,radius*.86)));
  float power=smoothstep(-.02,.32,pt.y)*(.17+spot*1.7);
  vec3 col=tint*(pulse(d,.002)*1.6+pulse(d,.014)*.5+pulse(d,.065)*.27)*power;
  col+=tint*.054*pulse(d,.21)*pulse(pt.y,.5);
  // Horizon and ripples on polished black water. Reflection rendered with
  // the same filmback and a mirrored model, including its own refraction.
  float floorY=focus.y-foot;
  float v=uv.y-floorY;
  if(v<.135) {
    float r=length(vec2(pt.x, v*8.4));
    float phase=25.*r-t*1.1+.7*sin(pt.x*23.+t*.8)+.58*cos(v*98.+pt.x*8.);
    float ripple=sin(phase)+sin(phase*1.34+.73*t)*.39;
    float flare=.48+.42*cos(13.*pt.x+3.*r+t*.4)+.16*sin(41.*pt.x+r*2.);
    float flicker=.5+.5*cos(pt.x*19.-t*.72+r*2.);
    float narrow=pulse(ripple+.21,.061)*pulse(v,.109)*pow(flicker,4.);
    float ring=(.21+1.19*pow(.5+.5*sin(10.*pt.x+2.1*r-t*.63),4.))*(1.54*narrow+pulse(ripple,.246)*pulse(v,.074)*smoothstep(.17,.44,r)*max(0.,flare));
    float contact=1.-.93*pulse(v,.032)*(1.-smoothstep(.14,.34,abs(pt.x)));
    col=mix(col,tint*(.041*pulse(v,.19)+ring*vec3(2.3,1.97,1.32))*contact,1.-smoothstep(.065,.135,v));
    if(v<.045){
      vec2 refracted=uv+vec2(.004*ripple,.006*sin(phase+t))*smoothstep(.0,.094,-v);
      vec4 image=texture2D(mirror,refracted);
      vec3 reflected=linearToOutputTexel(vec4(ACESFilmicToneMapping(image.rgb),1.)).rgb;
      col=mix(col,reflected*(.72+.12*ripple)*pulse(v,.13),image.a*.91);
    }
  }
  return col;
}
void main(){
  vec3 col=vec3(0.);
  float note=smoothstep(.34,.382,p)*(1.-smoothstep(.611,.661,p));
  if(note<1. && finale<1.) col=silkWorld(uv0);
  if(note>0.) col=mix(col,notes(uv0),note);
  if(finale>0.) col=mix(col,eclipse(uv0),finale);
  gl_FragDepth=1.;
  col+=.015*(hash(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(col,1.);
}
