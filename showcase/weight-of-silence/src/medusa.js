// Pelagia. Distances are in local coordinates. The edge of the umbrella,
// subumbrella and each marginal filament share the exact same moving anchor.
import * as T from 'three'

const surface = /* glsl */`
 uniform float mt, kick, current, systole, jet, phase, farBody;
 varying vec2 st;
 varying vec3 p, n, eye;
 varying vec4 seed4;
 const float tau=6.28318530718;
 vec2 radial(float a){return vec2(cos(a),sin(a));}
 vec3 bell(float a,float f){
   float lobe=cos(16.*a+.13*sin(5.*a)+.08*cos(3.*a));
   float lip=f*f*f*f;
   float swoop=sin(3.*a+mt*.64)+.57*sin(5.*a-.29*mt+.7);
   float theta=1.758*f;
   // The rim turns under and pinches inwards as the mesoglea stretches.
   float contraction=jet+.21*f*sin(phase-.89*f);
   float r=3.05*sin(theta)*(1.-.139*contraction*f-.08*lip*jet);
   r*=1.+f*f*(.019*swoop+.014*lobe-.003*cos(32.*a));
   r+=lip*(.029*sin(a*48.+swoop)+.021*cos(64.*a))+.135*kick*f;
   float y=(1.75+.20*jet+.12*kick)*cos(theta)-.144*f*f;
   y+=f*f*(.084*swoop+.041*lobe)+lip*(.064*lobe-.029*cos(32.*a)+.025*sin(48.*a+swoop));
   vec2 xz=r*radial(a);
   return vec3(xz.x,y,xz.y);
 }
 vec3 advect(float h,float lean){
   // Flow reaches the distal tips after the pressure stroke.
   float lag=h*.63, t=mt*.81-lag;
   return vec3((.44*sin(t-.7)+.24*sin(t*.66+1.7)+.55*current+lean)*h*.33,
      .112*(sin(phase-h*.83)-sin(phase))*min(1.,h),
      h*.129*sin(1.+mt*.34-h*.64));
 }
 void emitVertex(vec3 v){
    p=v;
    vec4 view=modelViewMatrix*vec4(v,1.);
    eye=-view.xyz;
    gl_Position=projectionMatrix*view;
 }
`
const optical = /* glsl */`
 uniform float mt, kick, current, systole, jet, phase, farBody, fade;
 uniform sampler2D field;
 varying vec2 st;
 varying vec3 p, n, eye;
 varying vec4 seed4;
 const float tau=6.28318530718;
 const vec3 pearl=vec3(.63,.85,1.08);
 const vec3 apricot=vec3(1.45,.54,.23);
 const vec3 honey=vec3(1.55,.98,.55);
 const vec3 ember=vec3(1.55,.093,.026);
 float grain(vec2 q){return texture2D(field,q/256.).r;}
 float filament(float x,float w){
   float aa=max(fwidth(x),.0001);
   float d=abs(fract(x+.5)-.5);
   return (1.-smoothstep(w*.4,w+aa*.72,d))*min(1.,w*2./aa);
 }
 vec3 opticalNormal(){
   return normalize(cross(dFdx(eye),dFdy(eye)));
 }
 vec4 light(vec3 rgb, float a){
   // The blue path through the water absorbs red light first.
   rgb*=mix(vec3(1.),vec3(.36,.47,.62),farBody);
   return vec4(rgb,clamp(a,0.,1.)*fade);
 }
`

const umbrellaVS=surface + /* glsl */`
 void main(){
   st=position.xy;
   float u=tau*st.x, f=max(.0002,st.y);
   vec3 v=bell(u,f);
   vec3 ds=bell(u+.002,f)-bell(u-.002,f);
   vec3 dt=bell(u,f+.002)-bell(u,f-.002);
   n=normalize(normalMatrix*normalize(cross(ds,dt)));
   emitVertex(v);
 }
`
const umbrellaFS=optical + /* glsl */`
 void main(){
   float u=st.x, a=u*tau, h=st.y;
   vec3 N=normalize(n), V=normalize(eye);
   float grazing=1.-abs(dot(N,V));
   float F=pow(max(0.,grazing),2.5);
   vec2 coords=vec2(129.*u,41.*h);
   float mottled=grain(coords)*.42+grain(coords*3.1)*.25+grain(coords*8.)*.19+grain(coords*.27)*.14;
   float cells=grain(p.xz*54.+p.y*22.);
   float wrinkle=sin(h*14.+.5*mt+5.*a)*.022+.035*sin(3.*a+2.*h)+.009*(mottled-.5);
   // Sixteen radial canals bifurcate in the outer third of the bell.
   float fork=.269*smoothstep(.33,.86,h);
   float r=u*16.+wrinkle;
   float primary=filament(r,.013);
   float branches=filament(r+fork,.006)+filament(r-fork,.006);
   float flutes=filament(3.*r+.08*sin(h*9.+a*13.),.026);
   float striae=filament(15.*r+.16*sin(h*14.+a*5.),.043);
   float ridges=.5+.5*cos(tau*r);
   float lace=filament(h*82.+.28*cos(a*48.)+mottled,.13);
   float fringe=smoothstep(.78,.99,h);
   float rim=exp(-abs(1.-h)*215.);
   float scallop=filament(h*28.+.11*cos(a*48.)+.25*mottled,.063)*fringe;
   float pin=pow(max(0.,cells),12.)*smoothstep(.38,.75,mottled);
   float streaks=(.69*primary+.44*branches+.32*flutes+.14*striae)*smoothstep(.04,.42,h);
   float relay=pow(max(0.,sin(phase-6.*h+.17*sin(8.*a))),9.);
   float flash=.29+.25*jet+1.7*kick;
   float beat=1.+relay*flash;
   vec3 pearlGlow=mix(pearl, honey, clamp(.23+.78*fringe+.19*sin(5.*h+3.*a),0.,1.));
   vec3 pigment=mix(pearl*.39,apricot*.67, .25+.43*ridges+.32*(1.-h));
   vec3 tissue=pigment*(.32+.38*mottled+.18*lace+.16*striae);
   tissue+=apricot*.13*(1.-smoothstep(.08,.57,h));
   vec3 key=normalize(vec3(-.5,.75,.68));
   vec3 refl=reflect(-V,N);
   float glint=pow(max(0.,dot(refl,key)),24.)+.57*pow(max(0.,dot(refl,normalize(vec3(.91,.32,-.32)))),64.);
   tissue+=pearlGlow*(.51*F+1.14*glint)*(.58+.71*cells);
   tissue+=beat*(streaks*(.44+fringe*.73)*pearlGlow+pin*.95*honey);
   tissue+=beat*(rim*1.52+scallop*.34+fringe*.14)*honey;
   tissue+=ember*(.22+.33*kick)*systole*(1.-h);
   float opacity=.115+.55*F+.13*glint+.14*mottled+.22*fringe+.18*streaks+.43*rim+.19*scallop+.23*pin;
   gl_FragColor=light(tissue,opacity);
 }
`

const webVS=surface+ /* glsl */`
 void main(){
   st=position.xy;
   float a=st.x*tau,s=st.y;
   vec3 rim=bell(a,1.);
   vec3 v=rim*s;
   v.y+=.51*sin(s*3.141593)+.27*(1.-s);
   v.y-=sin(3.141593*s)*(.15*cos(16.*a)+.055*cos(32.*a)+.057*sin(7.*a+phase));
   emitVertex(v);
 }
`
const webFS=optical+ /* glsl */`
 void main(){
   float u=st.x, h=st.y;
   float ring=filament(h*3.91+.065*sin(u*8.*tau),.014);
   float threads=filament(64.*u+.07*sin(h*9.),.044);
   float canal=filament(16.*u,.021);
   float ripple=pow(1.-abs(dot(opticalNormal(),normalize(eye))),2.);
   float patchiness=grain(st*vec2(96.,26.));
   vec3 c=mix(ember*.52,pearl*.27,h)+apricot*(.25*canal+.23*threads+.11*ring+.46*ripple);
   gl_FragColor=light(c*(.77+.46*patchiness),(.09+.13*canal+.05*threads+.20*ripple+.07*ring)*smoothstep(.0,.19,h));
 }
`

const petalsVS=surface+ /* glsl */`
 attribute vec4 state;
 void main(){
   seed4=state;
   st=position.xy;
   float u=st.x*2.-1.,f=st.y;
   float level=floor(state.w/8.);
   float a=state.w*tau/8.+level*.40+.09*(state.x-.5)+.09*sin(mt*.41)+.37*f;
   float width=sqrt(max(0.,sin(pow(f,.88)*3.14159)));
   float breath=.13*systole+.18*kick;
   float len=(1.34-.293*level)*(.86+.24*state.y);
   float r=.089+f*len*(1.+breath-.18*u*u*width)-.26*f*f*f;
   a+=u*(.60*width)+.16*pow(f,2.);
   float y=.265+(.19+.24*level)*f-.44*width+.16*u*u*width;
   y+=.065*sin(a*9.+f*5.+phase*.33)*f+.21*(state.z-.48)*f;
   y+=breath*(f-.6);
   emitVertex(vec3(cos(a)*r,y,sin(a)*r));
 }
`
const petalsFS=optical+ /* glsl */`
 void main(){
   float u=st.x*2.-1.,f=st.y;
   vec3 N=opticalNormal();
   float rim=pow(1.-abs(dot(N,normalize(eye))),1.6);
   float veins=filament(11.*u+.32*sin(7.*f+u*3.),.07);
   float glow=pow(abs(u),7.)+.62*pow(f,12.);
   float fleck=grain(61.*st);
   float fold=.43+.22*N.y+.26*fleck+.7*rim;
   vec3 c=mix(vec3(.22,.001,.011),vec3(1.47,.029,.022),fold*.71);
   c+=vec3(.94,.089,.035)*(glow+.28*veins+rim*.43);
   c+=vec3(1.6,.17,.025)*exp(-f*5.);
   c*=.69+.53*systole+.77*kick;
   gl_FragColor=light(c,.74+.24*glow);
 }
`

const heartVS=surface+ /* glsl */`
 void main(){
   st=position.xy;
   float a=st.x*tau, b=st.y*tau*.5;
   float r=.43*(.97+.23*systole+.36*kick+.023*cos(8.*a)*sin(b));
   vec3 v=vec3(cos(a)*sin(b),cos(b)*1.12,sin(b)*sin(a))*r;
   emitVertex(v+vec3(.0,.252,.0));
 }
`
const heartFS=optical+ /* glsl */`
 void main(){
   float fres=abs(dot(opticalNormal(),normalize(eye)));
   float spark=grain(19.*p.xy+17.*p.zz);
   vec3 c=mix(ember,vec3(6.3,.41,.096),pow(fres,4.));
   c*=.86+.51*systole+2.1*kick+.39*spark;
   gl_FragColor=light(c,.94*pow(fres,2.3));
 }
`

// Each oral arm is a folded, widening membrane. The folds get progressively
// shorter towards the hem, where there is more tissue than the spine can hold.
const armsVS=surface+ /* glsl */`
 attribute vec4 state;
 vec3 foldArm(float f,float s){
   float h=f*(3.08+state.y*3.52);
   float a=state.w*2.399963+state.z*.36;
   float twist=a+.73*h+.38*sin(h*1.7-mt*.42+state.y*5.)+.29*sin(.42*mt);
   vec3 foot=vec3(.0,-.17-h,.0);
   float reach=.33+.68*f*state.x+.27*sin(h*1.78+a-mt*.55)*f;
   foot.xz=radial(a+.42*h+.72*f*sin(h*1.4-mt*.41))*reach;
   foot+=advect(h,state.z-.5);
   float ww=(.22+.31*state.x)*pow(max(.0,1.-f),.45)*(.83+.21*sin(2.*h+a))*(.53+.47*smoothstep(.0,.22,f));
   float edge=abs(s)*abs(s);
   float bend=(36.+state.x*31.)*f+3.*s+a+1.42*sin(12.*f+a)+.46*mt;
   float ruffle=sin(bend)*.61+.29*sin(1.89*bend+.74*mt)+.15*sin(2.82*bend+1.3*s);
   vec2 off=radial(twist)*s*ww*(1.+.25*ruffle*edge);
   off+=radial(twist+1.570796)*ww*(.25*sin(12.*f+2.7*s+a)+edge*ruffle);
   foot.y+=ww*edge*(.29*cos(bend)+.13*sin(1.91*bend));
   foot.xz+=off;
   foot.y-=.23*jet*pow(1.-f,4.);
   return foot;
 }
 void main(){
   seed4=state; st=position.xy;
   float f=min(st.y,.9997),s=2.*st.x-1.;
   vec3 foot=foldArm(f,s);
   vec3 ds=foldArm(f,s+.002)-foot;
   vec3 dt=foot-foldArm(f-.00027,s);
   n=normalize(normalMatrix*normalize(cross(ds,dt)));
   emitVertex(foot);
 }
`
const armsFS=optical+ /* glsl */`
 void main(){
   vec3 N=normalize(n);
   vec3 V=normalize(eye);
   float h=st.y, s=2.*st.x-1.;
   float lacy=grain(st*vec2(29.,128.));
   float edge=pow(abs(s),8.);
   float folded=1.-abs(dot(N,V));
   float glow=clamp(.16+abs(N.y)*.38+folded*.44+.20*edge,0.,1.);
   float spine=filament(s*3.7+.23*sin(19.*h),.057);
   vec3 c=mix(vec3(.22,.042,.047),apricot*.67,.12+.54*glow+.19*seed4.y);
   c=mix(c,pearl*.37,h*.81);
   c*=.45+.84*glow+.27*lacy;
   c+=(.548*edge+.084*spine)*mix(honey,pearl,h);
   c+=ember*(.43*systole+.29)*exp(-h*6.);
   float glowWave=pow(.5+.5*cos(phase-h*12.),4.);
   c*=.75+.31*glowWave+.63*kick;
   gl_FragColor=light(c,(.27+.25*folded+.24*edge)*(.97-h*.61));
 }
`

const fringeVS=surface+ /* glsl */`
 attribute vec4 state;
 void main(){
   seed4=state; st=position.xy;
   float a=state.w, f=st.y;
   float h=f*(2.36+6.91*state.y);
   float width=.007+.015*state.z*state.z;
   vec3 v=bell(a,1.);
   // The lower ends follow an earlier shape of the pulsating rim.
   float lag=phase-h*.92;
   float shift=.5+.5*sin(lag);
   float undulation=.33*state.x+.29;
   float turn=mt*undulation+a*3.1-h*(1.04+state.z);
   float trail=(1.-exp(-h*1.6));
   float radius=length(v.xz)+trail*(.49*(jet-shift)+.13*cos(turn*2.62)+.087*sin(h*4.8+phase+a*13.));
   radius+=h*(.22*state.x-.18)+.25*sin(turn)*trail;
   radius+=.28*kick*sin(f*3.14159);
   float theta=a+h*(state.x-.5)*.13+.056*trail*cos(turn);
   v.xz=radial(theta)*radius;
   v.y-=h;
   v+=advect(h,.27*(state.x-.5));
   vec4 view=modelViewMatrix*vec4(v,1.);
   float taper=mix(1.,.18,smoothstep(.07,1.,f));
   float thread=width*taper*length(modelViewMatrix[0].xyz)*(1.+farBody*.75);
   float axis=turn*.7-.72*h+state.y*5.;
   vec2 side=vec2(1.,.39*cos(axis));
   float span=max(thread,-view.z*.00068);
   seed4.y=thread/max(.000001,span);
   view.xy+=(st.x*2.-1.)*side*span;
   p=v;eye=-view.xyz;gl_Position=projectionMatrix*view;
 }
`
const fringeFS=optical+ /* glsl */`
 void main(){
   float h=st.y,w=abs(st.x*2.-1.);
   float wave=.5+.5*sin(phase-h*17.+seed4.w*2.);
   float beads=pow(.5+.5*sin(h*397.+seed4.z*27.),12.);
   float outshine=pow(wave,6.);
   vec3 c=mix(apricot*.73,pearl*.68,clamp(.25*h+.7*seed4.x,0.,1.));
   c+=honey*(.51*beads+.22*outshine);
   c*=.76+.31*systole+kick*.95;
   float alpha=(.29+.20*seed4.z+.10*beads+.17*outshine)*(1.-.75*h);
   alpha*=1.-smoothstep(.89,1.,h);
   gl_FragColor=light(c,alpha*(1.-.84*w*w)*sqrt(seed4.y));
 }
`

function sheet(cols, rows, count, random, strand) {
 const g = count ? new T.InstancedBufferGeometry() : new T.BufferGeometry()
 const pos = new Float32Array((cols+1)*(rows+1)*3)
 const index=[]
 for(let y=0;y<=rows;y++) for(let x=0;x<=cols;x++){
   const i=y*(cols+1)+x
   pos[3*i]=x/cols
   pos[3*i+1]=y/rows
   if(y<rows&&x<cols)index.push(i,i+1,i+cols+1,i+1,i+cols+2,i+cols+1)
 }
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setIndex(index)
 if(count){
   const instance=new Float32Array(count*4)
   for(let i=0;i<count;i++)
     instance.set([random(),random(),random(),strand?Math.PI*2*(i+.41*random())/count:i],4*i)
   g.setAttribute('state',new T.InstancedBufferAttribute(instance,4))
   g.instanceCount=count
 }
 return g
}

export function createMedusa(u, seed=1, small=false){
 const group=new T.Group()
 group.name='Pelagia'
 let key=(seed*15277)>>>0
 const random=()=>((key=(Math.imul(1664525,key)+1013904223)>>>0)/4294967296)
 const step=2.21+random()*.43, offset=random()*6.283
 const uni={field:u.field,mt:{value:0},kick:{value:0},current:{value:0},phase:{value:0},
            jet:{value:0},systole:{value:0},farBody:{value:small?1:0},fade:{value:1}}
 function layer(name,vs,fs,cols,rows,count=0){
   const g=sheet(cols,rows,count,random,vs===fringeVS)
   const mat=new T.ShaderMaterial({
     uniforms:uni,vertexShader:vs,fragmentShader:fs,transparent:true,
     depthWrite:false,side:T.DoubleSide,forceSinglePass:true
   })
   const part=new T.Mesh(g,mat)
   part.name=name
   part.renderOrder=(small?20:30)+group.children.length
   part.frustumCulled=false
   group.add(part)
 }
 layer('Marginal filaments',fringeVS,fringeFS,1,small?46:142,small?32:96)
 layer('Oral arms',armsVS,armsFS,small?6:20,small?69:232,small?4:7)
 layer('Canals',webVS,webFS,small?92:224,small?8:23)
 layer('Petaloid gonads',petalsVS,petalsFS,small?5:15,small?6:18,small?9:24)
 layer('Heart',heartVS,heartFS,small?16:56,small?10:29)
 layer('Umbrella',umbrellaVS,umbrellaFS,small?128:384,small?22:61)
 function update(t,pulse=0,windX=0,opacity=1){
   uni.mt.value=t+offset
   uni.phase.value=t*step+offset
   const s=.5+.5*Math.sin(uni.phase.value)
   uni.jet.value=s*s*(3.-2.*s)
   uni.systole.value=Math.pow(.5+.5*Math.cos(t*3.9269908169872414+(small?offset:0)),3)
   uni.kick.value=pulse
   uni.current.value=windX
   uni.fade.value=opacity
 }
 update(0)
 return {group,update}
}
