import * as T from 'three';
import type { Obstacle } from '../../shared/types';
import { VillageMesh, atlasUV } from '../hallstatt/village-mesh';
import type { Ink, Point, UV } from '../hallstatt/village-mesh';

type Style='signed'|'lantern'|'lattice'|'plaster'|'charcoal'|'shop'|'vermilion';
type Plan=[z:number,width:number,depth:number,front:number,floors:number,style:Style];
type Inn={z:number;width:number;depth:number;front:number;floors:number;style:Style;side:number;id:number};
const right:Plan[]=[
  [30.8,10.9,6.7,8.1,3,'charcoal'],[17.5,12.7,7.3,11.0,2,'vermilion'],[1.9,12.5,7.6,8.0,3,'signed'],
  [-10.9,12.2,7.8,8.68,3,'lantern'],[-23.8,12.0,6.8,7.89,2,'plaster'],[-35.4,10.5,7.4,8.73,3,'lattice'],
  [-46.7,10.9,7.0,8.08,2,'shop'],[-58.8,12.5,7.6,7.89,3,'plaster'],[-71.2,11.4,6.9,8.4,3,'lattice'],
  [-81.6,8.1,6.4,8.0,2,'charcoal']
];
const left:Plan[]=[
  [30.6,11.6,6.5,7.89,2,'shop'],[19.0,10.85,7.6,7.84,3,'charcoal'],[7.1,12.05,7.1,8.14,2,'lattice'],
  [-5.5,12.1,7.5,8.65,3,'plaster'],[-17.3,10.55,6.6,7.96,2,'shop'],[-28.5,10.7,7.5,8.2,3,'lantern'],
  [-40.5,12.4,7.2,8.01,3,'charcoal'],[-53.1,11.9,6.6,8.5,2,'shop'],[-65.5,12.1,7.2,7.9,3,'lattice'],
  [-78.3,12.35,7.35,8.37,2,'plaster']
];

function materials(){
  const texture=(path:string,repeat=false,srgb=true)=>{
    const t=new T.TextureLoader().load(new URL('../assets/'+path,document.baseURI).href);
    t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;
    if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
    return t;
  };
  const local=(name:string,repeat=false)=>texture('ginzan/inns/'+name+'.webp',repeat);
  const std=(params:T.MeshStandardMaterialParameters)=>new T.MeshStandardMaterial({vertexColors:true,...params});
  const wood=local('cedar',true),snow=local('snow',true);
  return {
    wood:std({map:wood,bumpMap:wood,bumpScale:.028,roughness:.68}),
    render:std({map:texture('hallstatt/village/limewash.webp',true),roughness:.91}),
    stone:std({map:texture('hanami/promenade-masonry.webp',true),roughness:.89}),
    metal:std({roughness:.56,metalness:.24}), dark:std({roughness:.82}),
    tile:std({map:texture('shirasagi/keep-kawara.webp',true),roughness:.59,side:T.DoubleSide}),
    snow:std({map:snow,bumpMap:snow,bumpScale:.04,roughness:.88,side:T.DoubleSide}),
    print:std({map:local('joinery'),roughness:.78}),
    window:new T.MeshBasicMaterial({map:local('joinery'),vertexColors:true}),
    glass:std({map:local('winter-glass'),roughness:.39,metalness:.12}),
    emblem:std({map:local('house-emblems'),roughness:.77}),
    plaques:std({map:local('street-plaques'),roughness:.74}),
    cloth:std({map:local('noren'),roughness:1,side:T.DoubleSide}),
    lamp:new T.MeshBasicMaterial({vertexColors:true})
  };
}
type M=ReturnType<typeof materials>;
const styles:Record<Style,[Ink,Ink,Ink]>={
  signed:['#77665b','#43362e','#dcd6c6'],lantern:['#867365','#51453a','#e0d8c7'],
  lattice:['#736052','#4b3b31','#d3c7b1'],plaster:['#947d66','#665345','#eee9da'],
  charcoal:['#343033','#242228','#d4d1c8'],shop:['#8b755f','#58483b','#d7caba'],
  vermilion:['#645047','#473e3b','#ae7773']
};
const white='#fafcfe', cold='#dce5eb';
const rectUV:UV[]=[[0,0],[1,0],[1,1],[0,1]];
function stripUV(index:number,cols:number,rows:number){return atlasUV(index,cols,rows);}

// The soffit and top skin of each roof are distinct. Snow has volume and an uneven
// overhanging lip even when the visitor flies above the ridge or under the eaves.
function roof(b:VillageMesh,m:M,w:number,d:number,y:number,rise:number,id:number,hip:number,heavy:boolean,irimoya=false){
  const N=Math.max(7,Math.ceil(w/.64)),P=6,cut=1/3;
  function point(u:number,v:number,side:number,snow=false):Point{
    const radius=w/2-hip*(irimoya?Math.min(1,v/cut):v);
    const x=u*radius,z=side*d*.5*(1-v);
    const upturn=.14*Math.pow(Math.abs(u),4)*Math.pow(1-v,1.4);
    const surface=y+rise*Math.pow(v,1.16)+upturn;
    if(!snow)return [x,surface,z];
    const wave=(Math.sin(x*1.79+id)*.48+Math.sin(x*.81+v*7.1+id)*.36+Math.cos(x*2.26-v*5.0)*.16);
    const pocket=Math.max(0,Math.sin(x*.87+v*4.9+id*1.2))**2;
    const depth=(heavy?.14:.065)+(heavy?.076:.031)*wave+(heavy?.20:.059)*pocket+.06*Math.sin(v*Math.PI);
    return [x+u*.037,surface+depth,z+side*(.052+.045*wave+.12*pocket)*(1-v)];
  }
  for(const side of [-1,1]){
    for(let i=0;i<N;i++)for(let k=0;k<P;k++){
      const ua=2*i/N-1,ub=2*(i+1)/N-1,va=k/P,vb=(k+1)/P;
      const skin=[point(ua,va,side,true),point(ub,va,side,true),point(ub,vb,side,true),point(ua,vb,side,true)];
      if(side<0)skin.reverse();
      b.face(skin,m.snow,white);
      if(k===0){
        const baseA=point(ua,0,side),baseB=point(ub,0,side),topA=point(ua,0,side,true),topB=point(ub,0,side,true);
        const edge=[baseA,baseB,topB,topA];if(side<0)edge.reverse();b.face(edge,m.snow,cold);
        const fascia=[baseA,baseB,[baseB[0],baseB[1]-.13,baseB[2]],[baseA[0],baseA[1]-.13,baseA[2]]] as Point[];
        if(side>0)fascia.reverse();b.face(fascia,m.wood,'#66554a');
      }
    }
    const under=[point(-1,0,side),point(1,0,side),point(1,1,side),point(-1,1,side)];
    if(side>0)under.reverse();b.face(under,m.wood,'#564a43');
  }
  for(const s of [-1,1]){
    const xs=s*w/2,xr=s*(w/2-hip);
    if(irimoya){
      const lower=[point(s,0,1,true),point(s,0,-1,true),point(s,cut,-1,true),point(s,cut,1,true)];
      if(s<0)lower.reverse();b.face(lower,m.snow,white);
      const start=point(s,cut,1),base=start[1]-.08,span=d*(1-cut);
      b.at(xr-s*.10,base,0,s*Math.PI/2,()=>{
        const peak=y+rise-base;
        b.face([[-span/2,0,0],[span/2,0,0],[0,peak,0]],m.render,'#ebe7de');
        b.box(0,.049,.037,span+.04,.139,.135,m.wood,'#51453d');
        for(const a of [-1,1]){
          b.brace(a*(span/2+.09),-.038,0,peak+.036,.15,.17,.21,m.wood,'#554942');
          b.brace(a*(span/2-.12),.12,0,peak-.13,.083,.069,.10,m.wood,'#776b5f');
          b.brace(a*span*.22,.10,a*span*.34,.25,.066,.042,.063,m.wood,'#69594c');
        }
      });
      continue;
    }
    // Both edges follow the same sagging snow vertices as the side slopes.
    for(let k=0;k<P;k++){
      const va=k/P,vb=(k+1)/P;
      const end:Point[]=[point(s,va,1,true),point(s,va,-1,true),point(s,vb,-1,true)];
      if(k<P-1)end.push(point(s,vb,1,true));
      if(s<0)end.reverse();
      b.face(end,hip>.32?m.snow:m.wood,hip>.32?white:'#69594c');
    }
    b.box(xs,y+.079,0,.104,.14,d+.04,m.wood,'#665950');
  }
  b.box(0,y+rise+.079,0,Math.max(.3,w-2*hip)+.20,.13,.20,m.tile,'#605b54');
  b.box(0,y+rise+.163,0,Math.max(.3,w-2*hip)+.16,.067,.24,m.snow,cold);
}

function awning(b:VillageMesh,m:M,width:number,y:number,projection:number,id:number,pale:boolean,blackened=false){
  const count=Math.max(5,Math.round(width/.6)),back=-.13;
  const yAt=(x:number,z:number)=>y+.24*(1-z/projection)+.13*Math.pow(Math.abs(x/(width/2)),5);
  for(let j=0;j<count;j++){
    const a=width*(j/count-.5),c=width*((j+1)/count-.5),za=projection+.036*Math.sin(j*1.9+id),zc=projection+.036*Math.sin((j+1)*1.9+id);
    const aa=yAt(a,0),ac=yAt(c,0),ea=yAt(a,za),ec=yAt(c,zc);
    const thick=.085;
    b.face([[a,ea,za],[c,ec,zc],[c,ac,back],[a,aa,back]],m.tile,'#796d61');
    b.face([[a,aa-.074,back],[c,ac-.074,back],[c,ec-.074,zc],[a,ea-.074,za]],m.wood,blackened?'#262529':'#544438');
    const snowA=ea+thick+.090*Math.max(0,Math.sin(j*1.2+id))**2,snowC=ec+thick+.090*Math.max(0,Math.sin((j+1)*1.2+id))**2;
    b.face([[a,snowA,za+.026],[c,snowC,zc+.026],[c,ac+.08,back],[a,aa+.08,back]],m.snow,white);
    b.face([[a,ea,za+.022],[c,ec,zc+.022],[c,snowC,zc+.026],[a,snowA,za+.026]],m.snow,cold);
    b.face([[a,ea-.13,za],[c,ec-.13,zc],[c,ec,zc],[a,ea,za]],m.wood,blackened?'#332f31':'#645346');
    b.box((a+c)/2,(ea+ec)/2-.14,projection*.53,.081,.094,projection+.09,m.wood,blackened?'#302c2c':pale?'#8b7b66':'#54443c');
  }
}

function grille(b:VillageMesh,m:M,x:number,y:number,z:number,w:number,h:number,wood:Ink,spacing:number){
  const count=Math.min(23,Math.max(3,Math.floor(w/spacing)));
  for(let i=0;i<=count;i++)b.box(x+(i/count-.5)*w,y,z,.027,h,.036,m.wood,wood);
  b.box(x,y+h*.49,z,w+.04,.054,.055,m.wood,wood);
  b.box(x,y-h*.49,z,w+.04,.070,.055,m.wood,wood);
}
function glazing(b:VillageMesh,m:M,x:number,y:number,z:number,w:number,h:number,id:number,style:Style,near:boolean){
  const [wood,dark]=styles[style], type=id%7;
  b.flat(x,y,z-.047,w,h,m.dark,'#332d27');
  if(type===1||type===5) {
    b.flat(x,y,z-.02,w-.048,h-.045,m.glass,type===1?'#c1bdae':'#98988d',{uv:rectUV});
  }else{
    const island=[0,4,2,5,3,6,13][type];
    b.flat(x,y,z-.02,w-.036,h-.042,m.window,type===0?'#e9e3d9':'#d6cfc4',{uv:atlasUV(island)});
  }
  for(const s of [-1,1])b.box(x+s*(w/2-.028),y,z+.015,.062,h,.088,m.wood,dark);
  for(const s of [-1,1])b.box(x,y+s*(h/2-.025),z+.016,w,.061,.09,m.wood,wood);
  if(type===4 && near) grille(b,m,x,y,z+.07,w-.05,h-.059,wood,.121);
  else {
    const sections=type===6?3:2;
    for(let p=1;p<sections;p++)b.box(x+(p/sections-.5)*w,y,z+.026,.041,h-.05,.056,m.wood,wood);
    b.box(x,y+h*(type===2?.22:-.19),z+.029,w-.04,.041,.063,m.wood,wood);
    if(near&&type===3)for(const s of [-1,1])b.box(x+s*w*.26,y,z+.018,.022,h-.07,.036,m.wood,wood);
  }
}
function balcony(b:VillageMesh,m:M,w:number,y:number,depth:number,style:Style,id:number,closed:boolean){
  const [wood,dark]=styles[style];
  b.box(0,y-.115,depth*.48,w+.11,.20,depth+.16,m.wood,dark);
  if(closed){
    b.box(0,y+.27,depth,w,.49,.10,m.wood,wood);
    b.flat(0,y+.27,depth+.062,w-.14,.39,m.print,style==='plaster'?'#ddd5bc':'#baae9c',{uv:atlasUV(3)});
  }else{
    b.box(0,y+.19,depth,w,.060,.061,m.wood,wood);
    const sections=Math.max(3,Math.round(w/.43));
    for(let j=0;j<=sections;j++)b.box((j/sections-.5)*w,y+.45,depth,.051,.67,.055,m.wood,wood);
  }
  b.box(0,y+.62,depth,w+.07,.052,.074,m.wood,dark);
  b.box(0,y+.80,depth,w+.14,.086,.119,m.wood,wood);
  for(const sign of [-1,1]){
    b.box(sign*w/2,y+.43,depth,.092,.90,.096,m.wood,dark);
    b.box(sign*w/2,y+.80,depth*.51,.083,.082,depth+.065,m.wood,wood);
  }
  if(id%3!==0)b.box(0,y+.853,depth,w*.91,.037,.103,m.snow,cold);
}

function noren(b:VillageMesh,m:M,x:number,y:number,z:number,w:number,id:number){
  const which=id%4;
  b.box(x,y+.065,z,w+.19,.048,.053,m.wood,'#9f8e71');
  const n=4;
  for(let i=0;i<n;i++){
    const a=i/n,c=(i+1)/n,xx=x+w*((i+.5)/n-.5),h=.59+.035*Math.cos(id+i);
    const u=(s:number)=>(which+.018+s*.964)/4;
    b.flat(xx,y-h/2,z+.016*Math.sin(i+id),w/n-.012,h,m.cloth,'#e2d9cb',
      {uv:[[u(a),.01],[u(c),.01],[u(c),.97],[u(a),.97]]});
  }
}
function wallLamp(b:VillageMesh,m:M,x:number,y:number,z:number,id:number){
  b.box(x,y+.19,z+.12,.09,.055,.26,m.metal,'#423d37');
  b.box(x,y,z+.24,.17,.33,.15,m.lamp,id%2?'#f0dcb4':'#ede6d5');
  for(const s of [-1,1]){
    b.box(x+s*.093,y,z+.33,.022,.36,.026,m.metal,'#594f43');
    b.box(x,y+s*.180,z+.24,.219,.035,.203,m.metal,'#554c40');
  }
}

function streetLevel(b:VillageMesh,m:M,inn:Inn,w:number,h:number,isFront:boolean){
  const [wood,dark,plaster]=styles[inn.style],id=inn.id;
  const deep=isFront?.61:.20,bays=Math.max(2,Math.round(w/2.15)),pitch=w/bays;
  const doorBay=(id+1)%bays,near=Math.abs(inn.z-8)<41,shop=inn.style==='shop'||inn.style==='lantern';
  b.flat(0,h/2,-deep-.006,w,h,m.wood,wood,{vertical:true,shade:[.65,.65,.78,.78]});
  b.box(0,.096,-deep*.45,w,.18,deep+.34,m.stone,'#afa69b');
  for(let i=0;i<bays;i++){
    const x=(i+.5)*pitch-w/2,clear=pitch-.16,code=id*7+i;
    b.box(x-pitch/2+.04,h/2,.032,.128,h,.16,m.wood,dark);
    if(isFront&&i===doorBay){
      b.box(x,1.08,-deep+.06,clear*.89,2.13,.14,m.wood,'#4b4034');
      glazing(b,m,x,1.17,-deep+.147,clear*.79,1.72,code+2,inn.style,true);
      if(near)grille(b,m,x,1.14,-deep+.208,clear*.66,1.48,wood,.101);
      b.box(x+clear*.28,.96,-deep+.246,.037,.18,.035,m.metal,'#b9a997');
      noren(b,m,x,2.18,.09,clear*.88,inn.id);
      wallLamp(b,m,x+clear*.51,1.88,.096,code);
      b.box(x,.086,.15,clear*.96,.13,.36,m.stone,'#d5d0c5');
    }else if((code%4===0||inn.style==='charcoal'&&code%2===0)&&!shop){
      b.flat(x,h*.47,-deep+.006,clear,h*.88,m.wood,wood,{vertical:code%2===0,shade:[.73,.79,1,.96]});
      if(near&&isFront){
        for(let j=0;j<9;j++)b.box(x+clear*(j/8-.50),h*.47,-deep+.045,.028,h*.87,.056,m.wood,dark);
        b.box(x,.27,-deep+.063,clear+.025,.079,.066,m.wood,dark);
      }
    }else{
      const bottom=shop?.48:.64,vh=1.36;
      b.flat(x,bottom/2,-deep+.009,clear,bottom,m.wood,wood,{vertical:true});
      glazing(b,m,x,bottom+vh/2,-deep+.032,clear,vh,code,inn.style,near);
      if(near&&shop&&code%3===0)grille(b,m,x,bottom+vh*.5,-deep+.12,clear*.45,vh-.07,wood,.085);
      b.flat(x,(bottom+vh+h)/2,-deep+.010,clear,h-bottom-vh,m.render,plaster,{shade:[.85,.85,.64,.64]});
    }
  }
  b.box(w/2-.02,h/2,.036,.15,h,.17,m.wood,dark);
  b.box(0,h-.125,.035,w+.15,.23,.25,m.wood,dark);
  if(near&&inn.style==='charcoal'&&isFront){
    // Surface conduit, an old meter cabinet, and brackets are prominent under
    // the overhang next to the starting viewpoint.
    const x=w*.28;
    b.box(x,1.23,.18,.63,1.02,.29,m.metal,'#777c78');
    b.flat(x,1.23,.332,.60,.99,m.print,'#d0d3c9',{uv:atlasUV(10)});
    b.box(x+.15,1.98,.113,.052,.52,.078,m.metal,'#89867c');
    b.box(x+.023,2.24,.12,.32,.052,.07,m.metal,'#7f7b71');
    b.box(x-.10,2.43,.14,.22,.36,.19,m.metal,'#9d9c90');
    b.box(x-.72,.46,.21,.42,.85,.30,m.wood,'#514b43');
    b.box(x-.72,.92,.22,.47,.058,.36,m.metal,'#696963');
    b.box(x+.64,h*.51,.071,.107,h,.10,m.metal,'#3b3b3a');
    for(const y of [.38,1.54,2.38])b.box(x+.64,y,.092,.15,.042,.13,m.metal,'#86847d');
  }
}

function gallery(b:VillageMesh,m:M,inn:Inn,w:number,base:number,height:number,level:number,face:number){
  const [wood,dark,plaster]=styles[inn.style],front=face===0,side=face===1||face===3;
  const detailed=front||(side&&Math.abs(inn.z)<40),near=detailed&&inn.z>-43;
  const id=inn.id+level*5+face*11, creamy=inn.style==='plaster'||inn.style==='lantern';
  const bays=Math.max(2,Math.round(w/(creamy?2.20:2.65))),step=w/bays;
  const sill=base+.45,head=base+height*.82,gh=head-sill;
  b.flat(0,base+height/2,-.18,w,height,m.wood,wood,{shade:[.81,.82,.72,.72]});
  b.flat(0,base+.16,.001,w,.32,creamy?m.render:m.wood,creamy?plaster:wood,{shade:[.71,.72,.92,.93]});
  b.box(0,base+.03,.048,w+.11,.10,.16,m.wood,dark);
  for(let i=0;i<bays;i++){
    const x=(i+.5)*step-w/2,code=id+i,clear=step-.19;
    const opaque=face===2?code%3===0:(inn.style==='charcoal'&&code%3!==1)||
      (inn.style==='vermilion'&&code%3!==2)||(inn.style==='plaster'&&level===2&&i===0);
    if(opaque){
      b.flat(x,base+height*.53,-.014,clear,height*.90,creamy?m.render:m.wood,creamy?plaster:wood,
        {vertical:true,shade:[.78,.79,.68,.70]});
      if(near)for(let j=1;j<6;j++)b.box(x+clear*(j/6-.5),base+height*.51,.015,.024,height*.84,.044,m.wood,dark);
    }else{
      const margin=creamy?.16:.06;
      b.flat(x,base+.30,-.026,clear,.59,creamy?m.render:m.wood,creamy?plaster:wood,{shade:[.86,.87,.98,.98]});
      glazing(b,m,x,(sill+head)/2,-.047,clear-margin*2,gh,code,inn.style,near);
      if(creamy){
        for(const s of [-1,1])b.flat(x+s*(clear-margin)/2,(sill+head)/2,-.025,margin,gh,m.render,plaster);
      }
      b.flat(x,(head+base+height)/2,-.019,clear,base+height-head,creamy?m.render:m.wood,creamy?plaster:wood,
        {vertical:!creamy,shade:[1,1,.54,.54]});
      if(near)b.box(x,sill-.044,.035,clear+.08,.086,.17,m.wood,wood);
    }
    b.box(x-step/2+.012,base+height/2,.036,.138,height,.18,m.wood,dark);
  }
  b.box(w/2-.04,base+height/2,.035,.145,height,.16,m.wood,dark);
  b.box(0,base+height-.105,.05,w+.12,.20,.23,m.wood,dark);
  if(front&&level===1 && !['charcoal','vermilion','shop'].includes(inn.style)){
    const span=w*(inn.style==='signed'?.57:inn.style==='lantern'?.72:inn.style==='lattice'?.38:.50);
    b.at(inn.style==='signed'?-w*.17:(id%2?.12:-.16)*w,0,0,0,
      ()=>balcony(b,m,span,base+.05,inn.style==='plaster'?.71:.43,inn.style,id,creamy));
  }else if(front&&level>1&&id%2===0&&inn.style!=='signed'&&inn.style!=='charcoal'){
    b.at(w*.20,0,0,0,()=>balcony(b,m,w*.44,base+.05,.34,inn.style,id,false));
  }
  if((inn.style==='signed'&&(front||face===1)&&level===2)||
     (front&&level===Math.max(1,inn.floors-1)&&inn.style==='lattice')) {
    const span=Math.min(w*.45,2.45),desired=front?w*.20:-w*.18;
    b.at(desired,base+.38,0,0,()=>{
      b.box(0,gh*.50,.26,span,gh,.53,m.wood,wood);
      b.flat(0,gh*.51,.539,span-.09,gh-.11,m.print,'#f8e9d2',{uv:atlasUV(1)});
      grille(b,m,0,gh*.50,.572,span-.075,gh-.076,'#9d886d',.082);
      for(const a of [-1,1])b.at(a*span*.50,gh*.52,.24,a*Math.PI/2,
        ()=>b.flat(0,0,.012,.41,gh-.16,m.print,'#d7c7b2',{uv:atlasUV(8)}));
      b.box(0,-.042,.28,span+.16,.105,.63,m.wood,dark);
      b.box(0,gh+.035,.30,span+.15,.086,.66,m.wood,dark);
    });
  }
  if(detailed && level===1 && level<inn.floors-1 && inn.style!=='vermilion') {
    if(inn.style==='signed'||inn.style==='charcoal'){
      awning(b,m,w+.37,base+height-.045,front?.91:.53,id,creamy,inn.style==='charcoal');
    }else if(front){
      const width=w*(inn.style==='lattice'?.64:.76);
      b.at(w*(id%2?-.085:.09),0,0,0,()=>awning(b,m,width,base+height-.055,.68,id,creamy));
    }
  }
}

function signBox(b:VillageMesh,m:M,inn:Inn,base:number){
  const x=inn.width*.29;
  b.at(x,base+.24,1.12,0,()=>{
    const w=.92,d=1.07,h=1.89;
    b.box(0,h/2,0,w,h,d,m.wood,'#50473c');
    b.box(0,h+.04,0,w+.16,.13,d+.17,m.wood,'#685d51');
    b.box(0,h+.123,0,w+.21,.052,d+.20,m.snow,white);
    b.box(0,.01,0,w+.14,.13,d+.15,m.wood,'#56493b');
    // South face is the one seen squarely from the opening view.
    b.at(w/2+.012,0,0,Math.PI/2,()=>b.flat(0,h/2,0,d*.89,h*.88,m.emblem,'#fffcf3',{uv:stripUV(2,2,2)}));
    b.flat(0,h/2,d*.5+.012,w*.88,h*.90,m.emblem,'#f3f1eb',{uv:stripUV(3,2,2)});
    b.at(-w/2-.012,0,0,-Math.PI/2,()=>b.flat(0,h/2,0,d*.89,h*.88,m.emblem,'#ece8dd',{uv:stripUV(2,2,2)}));
    for(const dx of [-.27,.27])b.box(dx,h+.27,-.36,.065,.54,.073,m.metal,'#57534c');
    b.box(0,h+.48,-.51,.68,.071,1.19,m.metal,'#625c51');
  });
}

function roofPavilion(b:VillageMesh,m:M,inn:Inn,eave:number,rise:number){
  const hero=inn.style==='signed',w=hero?4.78:2.35,d=hero?2.18:2.04,h=hero?1.46:1.00;
  const z=-inn.depth*.55,x=hero?-inn.width*.025:inn.width*-.21;
  b.at(x,eave+rise+(hero?.56:-.15),z,0,()=>{
    if(hero)b.box(0,-.52,0,w*.96,1.09,d*.96,m.wood,'#5e5147');
    b.box(0,h/2,0,w,h,d,m.wood,'#66584b');
    if(hero){
      b.flat(0,h*.51,d/2+.012,w*.95,h*.88,m.emblem,'#f8f3e9',{uv:stripUV(0,2,2)});
      b.at(w/2+.008,0,0,Math.PI/2,()=>b.flat(0,h*.54,0,d*.89,h*.79,m.emblem,'#e7e2d6',{uv:stripUV(1,2,2)}));
    }else{
      for(const s of [-1,1]){
        b.at(0,0,s*d/2,s===1?0:Math.PI,()=>glazing(b,m,0,h*.52,.026,w*.64,h*.65,3,'plaster',false));
        b.at(s*w/2,0,0,s*Math.PI/2,()=>glazing(b,m,0,h*.53,.026,d*.57,h*.61,8,'plaster',false));
      }
    }
    roof(b,m,w+.56,d+.65,h+.07,hero?.54:.43,inn.id,hero?.20:.68,true);
    if(hero)for(const sx of [-1,1]){
      b.brace(sx*(w*.42),h+.59,sx*(w*.55),h+.80,0,.098,.15,m.tile,'#5a5951');
    }
  });
}

function gabledPorch(b:VillageMesh,m:M,width:number,y:number,front:number,back:number,rise:number,id:number,plaster:boolean){
  const hw=width/2,top=y+rise,wood=plaster?'#594b42':'#615041';
  b.face([[-hw,y,front],[hw,y,front],[0,top,front]],plaster?m.render:m.wood,plaster?'#e5e1d6':'#796756');
  for(const s of [-1,1]){
    const e=s*(hw+.16);
    const roofFace:Point[]=[[e,y,front+.18],[0,top+.09,front+.18],[0,top+.09,back],[e,y,back]];
    if(s>0)roofFace.reverse();
    b.face(roofFace,m.tile,'#746c61');
    b.face(roofFace.map(([x,yy,z])=>[x+.047*s*Math.abs(x/hw),yy+.105+.045*(1+Math.sin(z*2+id)),z+.035]),m.snow,white);
    b.brace(e,y-.037,0,top+.022,front+.19,.16,.14,m.wood,wood);
    b.brace(e*.91,y+.10,0,top-.115,front+.126,.061,.086,m.wood,'#8b7f71');
    b.brace(s*hw*.34,y+.084,s*hw*.59,y+.24,front+.065,.053,.095,m.wood,wood);
  }
  b.box(0,y+.04,front+.077,width+.07,.128,.14,m.wood,wood);
  b.box(0,top+.075,(front+back)/2,.109,.086,front-back+.36,m.tile,'#595952');
}

function streetPlaque(b:VillageMesh,m:M,inn:Inn,y:number){
  const tile=inn.id%6,w=inn.style==='shop'?.31:.48,h=inn.style==='shop'?.98:1.83;
  b.at(inn.width*(inn.id%2?.34:-.35),y,inn.style==='shop'?.34:.46,0,()=>{
    b.box(0,0,0,w,h,.13,m.wood,'#695946');
    b.flat(0,0,.071,w*.96,h*.98,m.plaques,'#f1eadd',{uv:stripUV(tile,6,1)});
    b.box(0,h*.51,.014,w+.07,.075,.19,m.wood,'#625548');
    b.box(0,h*.51+.058,.018,w+.085,.051,.22,m.snow,cold);
    for(const level of [h*.38,-h*.32])b.box(0,level,-.23,.064,.065,.47,m.metal,'#625e54');
  });
}

function makeInn(b:VillageMesh,m:M,inn:Inn):Obstacle{
  const {width:w,depth:d,side,style,id}=inn;
  const height=style==='signed'?[2.78,2.57,2.37]:style==='lantern'?[2.83,2.91,2.62]:
    style==='plaster'?[3.03,2.65,2.24]:style==='lattice'?[2.48,2.34,2.25]:
    style==='shop'?[2.50,2.27,2.18]:style==='charcoal'?[2.83,2.56,2.30]:[2.36,2.19,2.21];
  const eave=height.slice(0,inn.floors).reduce((a,c)=>a+c,0);
  const rise=style==='signed'?2.08:style==='plaster'?1.84:style==='lattice'?1.58:.98+.15*(id%4);
  const heading=-side*Math.PI/2;
  const fb=side*inn.front;
  b.at(fb,1.30,inn.z,heading,()=>{
    b.box(0,-.11,-d/2,w+.05,.22,d+.08,m.stone,'#a49788');
    const walls:[number,number,number,number][]=[[0,0,0,w],[w/2,-d/2,Math.PI/2,d],[0,-d,Math.PI,w],[-w/2,-d/2,-Math.PI/2,d]];
    walls.forEach(([x,z,a,span],face)=>b.at(x,0,z,a,()=>{
      streetLevel(b,m,inn,span,height[0],face===0);
      let levelBase=height[0];
      for(let level=1;level<inn.floors;level++){
        const recess=face===0&&level===inn.floors-1?(style==='lantern'?.60:style==='plaster'?.38:style==='lattice'?.29:0):0;
        b.at(0,0,-recess,0,()=>gallery(b,m,inn,span,levelBase,height[level],level,face));
        if(recess>.01)for(const s of [-1,1])b.box(s*(span/2-.055),levelBase+height[level]/2,-recess/2,.12,height[level],recess+.04,m.wood,styles[style][1]);
        levelBase+=height[level];
      }
      if(face===0 || face===1&&style==='signed'){
        const deep=style==='charcoal'?1.38:(style==='shop'?1.12:.85);
        const short=style==='plaster'||style==='lattice'||style==='shop';
        const aw=short?span*(style==='shop'?.63:.74):span+.28;
        const offset=short?span*(id%2?.12:-.10):0;
        b.at(offset,0,0,0,()=>awning(b,m,aw,height[0]-.026,deep,id,style==='plaster',style==='charcoal'));
        if(face===0){
          for(let sx=offset-aw/2+.33;sx<offset+aw/2-.07;sx+=2.65){
            b.at(sx,0,0,Math.PI/2,()=>b.brace(-.10,height[0]-.57,deep*.78,height[0]-.14,0,.090,.104,m.wood,styles[style][1]));
          }
        }
      }
    }));
    b.at(0,0,-d*.50,0,()=>roof(b,m,w+.97,d+1.18,eave+.055,rise,id,style==='signed'?1.48:(id%3===0?1.54:.25),true,style==='signed'));
    if(style==='signed'||style==='lantern')roofPavilion(b,m,inn,eave,rise);
    if(style==='signed'){
      signBox(b,m,inn,height[0]+.16);
      b.at(w*.18,0,0,0,()=>gabledPorch(b,m,w*.44,eave+.49,-.28,-d*.51,1.18,id,true));
      b.at(-w*.23,0,0,0,()=>gabledPorch(b,m,2.73,height[0]+.02,1.00,-.43,.59,id,false));
    }else if((style==='lantern'||style==='lattice')&&id%2===0){
      b.at(-w*.17,0,0,0,()=>gabledPorch(b,m,2.72,height[0]+.025,.92,-.48,.64,id,false));
    }
    if(style==='lantern'||style==='plaster'||style==='shop')streetPlaque(b,m,inn,height[0]-.095);
    if(style==='vermilion'){
      // Low wall and snowy tiles in front of the set-back timber annex.
      const z=inn.front-7.86;
      b.at(-w*.13,0,z,0,()=>{
        b.box(0,.96,0,w,1.92,.26,m.render,'#a17470');
        b.box(0,.14,.12,w+.04,.28,.07,m.stone,'#b7aaa0');
        b.box(0,1.97,0,w+.17,.12,.38,m.tile,'#726660');
        b.box(0,2.065,0,w+.20,.092,.42,m.snow,cold);
        for(let x=-w*.48;x<w*.49;x+=w*.22)b.box(x,1.0,.15,.103,2.0,.079,m.wood,'#70534c');
      });
    }
    // One daylight pipe and band clamps carry the gutter past the timber facade.
    const pipeX=w/2-.18;
    b.box(pipeX,eave*.49,.11,.070,eave*.98,.079,m.metal,style==='charcoal'?'#393d40':'#716d62');
    for(let y=1.1;y<eave;y+=2.08)b.box(pipeX,y,.14,.099,.039,.086,m.metal,'#a19e91');
    if(id%3!==1){
      b.box(-w*.21,eave+rise*.56,-d*.72,.36,1.10,.36,m.metal,'#67655d');
      b.box(-w*.21,eave+rise*.56+.58,-d*.72,.45,.071,.45,m.snow,cold);
    }
  });
  return {x:fb+side*d/2,z:inn.z,w:d,d:w,minY:1.16,h:1.30+eave+rise+(style==='signed'?2.0:1)};
}

export function buildInns(scene:T.Scene):Obstacle[] {
  const b=new VillageMesh(),m=materials(),group=new T.Group();
  group.name='Timber ryokans of the snowbound river street';
  const result:Obstacle[]=[];
  for(const [side,row] of [[1,right],[-1,left]] as const){
    row.forEach(([z,width,depth,front,floors,style],i)=>{
      result.push(makeInn(b,m,{z,width,depth,front,floors,style,side,id:i+(side>0?13:42)}));
    });
  }
  // The timber annex is set back from a low masonry wall facing the river.
  result.push({x:7.86,z:right[1][0]-right[1][1]*.13,w:.30,d:right[1][1],minY:1.30,h:3.45});
  b.finish(group);scene.add(group);
  return result;
}
