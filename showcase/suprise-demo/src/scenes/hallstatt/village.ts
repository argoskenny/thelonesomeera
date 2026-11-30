import * as T from 'three';
import type { Obstacle } from '../../shared/types';
import { groundY, shoreX } from './land';
import { VillageMesh, atlasUV, villageMaterials } from './village-mesh';
import type { Ink, Materials, Point, UV } from './village-mesh';

type Kind = 'chalet'|'gallery'|'yellow'|'coral'|'ochre'|'inn'|'cream'|'barn';
type House = {
  x:number;z:number; angle:number; w:number; d:number; floors:number; kind:Kind; seed:number;
  lakeGable:boolean; row:number; water:boolean;
};
type Spec = [z:number, inland:number, frontage:number, depth:number, floors:number, kind:Kind, gableLake:boolean];
const palettes:Record<Kind,[Ink, Ink, Ink]> = {
  chalet:['#eadfca','#957765','#4c5748'],gallery:['#fcf3df','#a3876f','#71584a'],
  yellow:['#ffe99c','#886249','#629491'],coral:['#eb7964','#785b50','#437861'],
  ochre:['#e2ba87','#8f745d','#86654c'],inn:['#f8efdf','#80664f','#737260'],
  cream:['#fbf5e8','#927862','#818976'],barn:['#aa9278','#90775d','#645446']
};
const WATERFRONT:Spec[]=[
  [22,8.9,7.1,5.5,2,'chalet',false],[14.0,11.5,7.5,5.6,2,'gallery',true],
  [5.2,9.0,8.3,5.9,2,'gallery',false],[-3.7,12.0,7.5,6.2,2,'inn',true],
  [-13.2,9.8,8.2,5.8,3,'yellow',false],[-21.9,8.9,6.4,5.2,2,'chalet',true],
  [-28.9,10.5,5.85,5.6,2,'barn',false],[-36.3,9.3,5.65,4.25,1,'inn',false],
  [-65.3,9.2,7.35,5.6,3,'cream',true],[-74.3,9.9,8.3,6.12,2,'ochre',false],
  [-83.0,9.5,7.35,5.5,2,'cream',true],[-69.9,10.8,3.7,4.0,2,'inn',true],
  [-79.0,11.6,3.8,4.3,2,'gallery',true],[-90.3,11.3,6.4,4.85,3,'cream',false],
  [-97.7,10.0,5.7,4.7,2,'yellow',true]
];
const TERRACE:Spec[]=[
  [25.3,22.3,7.5,5.6,2,'ochre',false],[16.1,22.0,7.6,5.45,2,'inn',true],
  [6.9,22.2,7.5,5.7,2,'chalet',false],[-5.0,27,7.55,5.75,3,'coral',false],
  [-40.2,24.0,7.3,5.8,2,'gallery',true],[-49.3,22.1,7.2,5.6,2,'cream',false],
  [-58.5,23.3,7.7,5.9,2,'ochre',true],[-68.3,23.1,7.3,5.8,2,'chalet',true],
  [-78.3,23.0,6.8,5.5,2,'inn',false],[-87,23.4,6.2,5.0,2,'barn',true]
];
const UPPER:Spec[]=[
  [23.1,33.1,7.5,5.8,2,'chalet',true],[13.1,36.0,7.5,5.7,2,'gallery',false],
  [3.1,39.3,8.2,5.8,3,'yellow',false],[-7.65,38.7,7.4,5.75,2,'barn',true],
  [-19.6,39.0,7.3,5.65,2,'ochre',true],[-31.35,39.8,7.8,5.7,2,'chalet',false],
  [-41.7,38.0,7.2,5.4,2,'ochre',true],[-58.2,35.8,7.3,5.55,2,'barn',false],
  [-75.9,36.9,7.1,5.8,2,'cream',true]
];
const BOATHOUSES:Spec[]=[[-28.8,-1.91,4.1,3.45,1,'barn',true],[-68,-1.96,4.14,3.45,1,'barn',false]];
const SLOPE:Spec[]=[
  [20.0,17.9,4.35,3.8,1,'barn',true],[9.9,17.5,4.7,3.8,2,'ochre',false],
  [-.3,17.6,4.8,3.4,1,'chalet',true],[-12.4,16.6,4.65,3.3,2,'gallery',true],
  [-45.5,17.7,4.95,3.8,2,'cream',true],
  [-63.0,16.65,4.35,3.7,1,'barn',true],[-81.0,17.1,4.8,3.5,1,'inn',true]
];

function houses():House[] {
  return [WATERFRONT,TERRACE,UPPER,BOATHOUSES,SLOPE].flatMap((list,row)=>list.map(([z,inland,frontage,depth,floors,kind,lakeGable],i)=>{
    const seed=row*37+i*11+6;
    const slope=(shoreX(z+1)-shoreX(z-1))/2;
    const stretch=Math.hypot(1,slope);
    let setback=inland;
    if(row===0)setback+=(stretch-1)*2;
    if(row===1)setback=Math.max(27.30,inland)+(stretch-1)*4;
    if(row===3)setback*=stretch;
    const facing= -Math.PI/2+Math.atan(slope)+Math.sin(seed*3.17)*.115;
    return {x:shoreX(z)+setback,z,angle:facing+(lakeGable?0:Math.PI/2),w:lakeGable?frontage:depth,
      d:lakeGable?depth:frontage,floors,kind,seed,lakeGable,row,water:row===3};
  }));
}
export function villageFootprints() {return houses().map(h=>({x:h.x,z:h.z,radius:Math.hypot(h.w,h.d)/2+.27}));}

function framedWindow(b:VillageMesh,m:Materials,h:House,x:number,y:number,w:number,height:number,id:number,showShutters:boolean,rich:boolean) {
  const [,wood,shutter]=palettes[h.kind];
  const l=x-w/2,r=x+w/2,bottom=y-height/2,top=y+height/2;
  const reveals = '#9c9080';
  b.face([[l,bottom,-.15],[l,bottom,0],[l,top,0],[l,top,-.15]],m.render,reveals);
  b.face([[r,bottom,0],[r,bottom,-.15],[r,top,-.15],[r,top,0]],m.render,reveals);
  b.face([[l,top,0],[r,top,0],[r,top,-.15],[l,top,-.15]],m.wood,'#605146');
  const frame=(h.kind==='coral'||h.kind==='cream'||id%5===0)?'#e6dcc7':wood;
  b.box(x,y,-.175,w+.015,height+.02,.060,m.wood,frame);
  if(h.kind==='yellow'&&id%4===2) {
    b.flat(x,y,-.135,w-.11,height-.13,m.paint,'#7ca4a1');
    for(let k=1;k<8;k++)b.flat(x,bottom+height*k/8,-.13,w*.82,.017,m.paint,'#628c83');
  } else if(id%8===3) {
    b.flat(x,y,-.135,w-.11,height-.13,m.print,'#e2dad1',{uv:atlasUV(8)});
  } else {
    const variant=id%5;
    const u=.035+variant*.067,v=.035+(id%3)*.027;
    const uv:UV[]=[[u,v],[u+.65,v],[u+.65,v+.85],[u,v+.85]];
    b.flat(x,y,-.132,w-.13,height-.13,m.glass,id%3===0?'#9d9c9a':'#c4bfb4',{uv});
  }
  for(const sign of [-1,1])b.box(x+sign*(w/2+.025),y,.014,.065,height+.105,.076,m.wood,frame);
  b.box(x,top+.018,.022,w+.15,.068,.084,m.wood,frame);
  b.box(x,bottom-.032,.045,w+.21,.080,.165,m.render,h.kind==='yellow'?'#c1a77a':'#c5baa5');
  b.box(x,y,-.10,.036,height-.09,.053,m.wood,frame);
  if(rich||id%3===0)b.box(x,y+.14*height,-.10,w-.105,.031,.05,m.wood,frame);
  if (!showShutters) return;
  const sw=Math.min(w*.40,.38);
  for(const sign of [-1,1]){
    const sx=x+sign*(w/2+sw/2+.081);
    b.box(sx,y,.055,sw,height+.035,.071,h.kind==='coral'?m.paint:m.wood,shutter);
    if(rich) {
      for(let j=1;j<8;j++){
        const py=bottom+(height*j)/8;
        b.flat(sx,py,.093,sw*.77,.020,m.paint,'#393e33');
      }
      for(const level of [-.36,.36])b.box(sx,y+level*height,.104,sw*.93,.037,.020,m.metal,'#625e50');
    }
  }
}
function door(b:VillageMesh,m:Materials,x:number,w:number,ht:number,h:House) {
  const wood=palettes[h.kind][1];
  b.box(x,ht/2,-.07,w+.025,ht+.03,.17,m.wood,'#55483b');
  b.flat(x,ht*.53,.022,w*.83,ht*.82,m.wood,wood,{vertical:true});
  for(const k of [-1,1])b.box(x+k*w*.23,ht*.39,.040,w*.34,ht*.48,.037,m.wood,wood);
  b.flat(x,ht*.74,.058,w*.66,ht*.28,m.glass,'#877f76',{uv:[[.08,.33],[.64,.33],[.64,.94],[.08,.94]]});
  b.box(x+w*.29,1.01,.095,.13,.027,.055,m.metal,'#b7a581');
  b.box(x,.075,.10,w+.18,.15,.33,m.masonry,'#d3c6b5');
}
function flowers(b:VillageMesh,m:Materials,x:number,y:number,z:number,width:number,id:number) {
  b.box(x,y,z,width,.145,.21,m.wood,'#685042');
  b.flat(x,y+.16,z+.115,width*1.16,.39,m.plants,'#f3efda',{uv:atlasUV(id%3,3,1)});
  b.flat(x+.035,y+.18,z-.03,width*1.07,.35,m.plants,'#c7c6a7',{uv:atlasUV((id+1)%3,3,1)});
}

function balcony(b:VillageMesh,m:Materials,h:House,y:number,w:number,depth:number,closed:boolean,id:number) {
  const wood=palettes[h.kind][1], rail='#a1886d';
  b.box(0,y-.09,depth/2,w+.16,.18,depth+.10,m.wood,wood);
  for(const x of [-w*.39,0,w*.39]){
    b.box(x,y-.22,depth*.44,.13,.19,depth+.28,m.wood,'#695342');
    b.at(x,0,0,Math.PI/2,()=>b.brace(-.06,y-.67,depth*.78,y-.18,0,.105,.115,m.wood,wood));
  }
  if(closed) {
    b.box(0,y+.38,depth,w+.10,.66,.105,m.wood,wood);
    b.flat(0,y+.36,depth+.056,w,.56,m.print,'#cabda8',{uv:atlasUV(id%2===0?2:0)});
  } else {
    b.box(0,y+.15,depth,w,.105,.07,m.wood,wood);
    const count=Math.max(4,Math.round(w/.20));
    for(let i=1;i<count;i++){
      const x=-w/2+i*w/count, w0=.045, w1=id%2?.073:.058;
      const shape:Point[]=[[x-w0,y+.15,depth],[x+w0,y+.15,depth],[x+w1,y+.33,depth],
        [x+w0*.57,y+.47,depth],[x+w1,y+.65,depth],[x+w0,y+.79,depth],
        [x-w0,y+.79,depth],[x-w1,y+.65,depth],[x-w0*.57,y+.47,depth],[x-w1,y+.33,depth]];
      // Each half of the pierced timber profile is convex along its central axis.
      for(let j=0;j<4;j++){
        const lowL=j===0?shape[0]:shape[10-j],lowR=shape[1+j],highR=shape[2+j],highL=shape[9-j];
        b.face([lowL,lowR,highR,highL],m.wood,rail);
      }
    }
  }
  b.box(0,y+.82,depth,w+.19,.092,.135,m.wood,rail);
  for(const s of [-1,1]){
    b.box(s*w/2,y+.82,depth*.50,.10,.092,depth+.08,m.wood,rail);
    b.box(s*w/2,y+.44,depth,.12,.89,.12,m.wood,wood);
    for(let k=1;k<4;k++)b.box(s*w/2,y+.43,depth*k/4,.051,.69,.049,m.wood,rail);
  }
  if(id%3!==1)flowers(b,m,0,y+.72,depth+.10,w*.58,id);
}

function coveredLoggia(b:VillageMesh,m:Materials,h:House,width:number,height:number) {
  const [plaster,wood]=palettes[h.kind], porchDepth=.91;
  const count=width>6.8?3:2,pitch=width/count;
  b.flat(0,height*.5,-porchDepth,width,height,m.render,plaster,{shade:[.50,.50,.66,.66]});
  b.box(0,.07,-porchDepth*.49,width,.14,porchDepth,m.masonry,'#d6c9b9');
  for (let i=0;i<count;i++){
    const cx=-width/2+(i+.5)*pitch;
    const span=pitch*.78, spring=height*.68, crown=height*.87;
    b.at(cx,0,-porchDepth+.02,0,()=>{
      if(i===0)door(b,m,0,.93,1.89,h);
      else framedWindow(b,m,h,0,1.18,1.02,1.16,21+i,false,true);
    });
    for(const side of [-1,1])b.box(cx+side*(span/2+(pitch-span)/4),height/2,-.10,
      (pitch-span)/2,height,.20,m.render,plaster);
    for(let k=0;k<12;k++) {
      const left=(k/12*2-1),right=((k+1)/12*2-1);
      const xa=cx+left*span/2,xb=cx+right*span/2;
      const ya=spring+(crown-spring)*Math.sqrt(1-left*left),yb=spring+(crown-spring)*Math.sqrt(1-right*right);
      b.face([[xa,ya,0],[xb,yb,0],[xb,height,0],[xa,height,0]],m.render,plaster);
      b.face([[xa,ya,-.19],[xb,yb,-.19],[xb,yb,0],[xa,ya,0]],m.render,'#b1a289');
    }
  }
  for(const s of [-1,1])b.box(s*(width/2-.08),height/2,-porchDepth*.5,.16,height,porchDepth,m.render,plaster);
  b.box(0,height-.065,.04,width+.10,.115,.16,m.wood,wood);
}

function entranceBay(b:VillageMesh,m:Materials,h:House,x:number,upper:boolean) {
  const cottage=h.kind==='coral',w=cottage?2.15:1.57,d=cottage?1.12:.77;
  const base=upper?2.42:0,height=upper?1.54:1.94;
  const walls=cottage?'#d5a267':'#a38b6b',over=.15;
  b.at(x,base,0,0,()=>{
    b.box(0,height/2,d/2,w,height,d,m.wood,walls);
    if(upper) {
      b.flat(0,height*.59,d+.01,w*.86,height*.59,m.print,'#f0dbbd',{uv:atlasUV(3)});
      for(const side of [-1,1]){
        b.box(side*w*.32,height*.59,d+.033,.048,height*.62,.065,m.wood,'#816746');
        b.at(side*w/2,height*.58,d*.54,side*Math.PI/2,()=>b.flat(0,0,.014,d*.72,height*.55,m.glass,'#aba391',{uv:[[0,0],[1,0],[1,1],[0,1]]}));
      }
    } else b.at(0,0,d+.012,0,()=>door(b,m,0,w*.63,height*.93,h));
    const hw=w/2+over, front=d+over, top=height+.56;
    b.face([[-hw,height,front],[hw,height,front],[0,top,d*.29]],m.slate,'#e9ded2');
    for(const s of [-1,1]) {
      const p:Point[]=[[s*hw,height,front],[0,top,d*.29],[0,top,-.08],[s*hw,height,-.08]];
      if(s>0)p.reverse();b.face(p,m.slate,'#e7e1d6');
    }
    b.box(0,height-.04,front,w+2*over,.089,.069,m.wood,'#746047');
    if(upper)b.box(0,-.12,d*.5,w+.13,.22,d+.12,m.wood,'#8d714f');
  });
}

function facade(b:VillageMesh,m:Materials,h:House,width:number,floorH:number,face:number,foundation:number) {
  const [stucco,wood]=palettes[h.kind];
  const lake=h.lakeGable?face===0:face===3;
  const detailed=lake||face===0||face===1;
  const primary=h.kind==='gallery'||h.kind==='chalet'||h.kind==='barn';
  const bays=Math.max(2,Math.round(width/(h.kind==='barn'?2.6:2.45)));
  const step=width/bays;
  b.flat(0,-foundation/2,0,width,foundation,m.masonry,'#bcad9e',{shade:[.52,.58,.91,.89]});
  for(let floor=0;floor<h.floors;floor++) {
    const bottom=floor*floorH,top=bottom+floorH;
    const wooden=(primary && (floor===h.floors-1||h.kind==='barn'))||(h.kind==='coral'&&floor===h.floors-1);
    const shell=wooden?m.wood:m.render, tint=wooden?wood:stucco;
    if(floor===0 && lake && !h.water && h.row===0 && (h.kind==='gallery'||(h.kind==='inn'&&h.floors>1))) {
      coveredLoggia(b,m,h,width,floorH);
      continue;
    }
    const wall=(x:number,y:number,w:number,hh:number,lum:number[]=[])=>b.flat(x,y,0,w,hh,shell,tint,
      {vertical:wooden && (h.kind==='barn'||face%2===0),shade:lum.length?lum:undefined});
    for(let j=0;j<bays;j++) {
      const x=(j+.5)*step-width/2, id=h.seed+floor*5+face*11+j;
      const isDoor=floor===0 && j===(h.seed%2?0:Math.floor((bays-1)/2)) && lake;
      const ww=isDoor?1.0:Math.min(step*(.39+.06*(id%4)),wooden?1.36:1.19);
      const ht=isDoor?1.95:(wooden?1.11:1.29);
      const base=isDoor?bottom+.05:bottom+.68;
      const wy=base+ht/2;
      const flank=(step-ww)/2;
      wall(x, bottom+(base-bottom)/2,step,base-bottom,[.82,.83,1,1]);
      wall(x,(base+ht+top)/2,step,top-base-ht,[1,1,.78,.79]);
      for(const s of [-1,1])wall(x+s*(ww+flank)/2,wy,flank,ht);
      if(isDoor)door(b,m,x,ww,ht,h);
      else {
        const shutters=!wooden&&(h.kind==='coral'||h.kind==='ochre'||(h.kind==='cream'&&face%2===0));
        framedWindow(b,m,h,x,wy,ww,ht,id,shutters,detailed);
        if(!wooden && detailed && floor>0 && id%5===0)flowers(b,m,x,base-.115,.15,ww*1.06,id);
      }
    }
    if(wooden||h.kind==='coral'){
      b.box(0,bottom+.052,.031,width+.08,.10,.08,wooden?m.wood:m.render,wooden?'#675446':'#f0e0c7');
      for(const s of [-1,1])b.box(s*(width/2-.068),bottom+floorH/2,.026,.134,floorH,.069,wooden?m.wood:m.render,wooden?'#716150':'#f3e5d1');
    }
    const balconyFloor=floor===1 && (lake || (face===0&&h.kind==='gallery'));
    const upperBalcony=h.floors===3 && floor===2 && lake && h.kind!=='coral';
    if((balconyFloor||upperBalcony) && h.kind!=='barn' && (detailed||lake)) {
      if(h.kind==='yellow') {
        if(face%2===0 || lake)b.at(width*.25,0,0,0,()=>balcony(b,m,h,bottom+.013,width*.44,.79,true,h.seed+floor));
      } else if(h.kind!=='coral' && (h.kind!=='inn'||h.seed%3===0)) {
        const span=h.kind==='gallery'?.90:(h.seed%2?.51:.75);
        b.at((h.seed%2?-.10:.05)*width,0,0,0,()=>balcony(b,m,h,bottom+.01,width*span,h.seed%2?.64:.88,h.kind==='gallery',h.seed+face+floor));
      }
    }
    if(wooden&&floor===h.floors-1&&h.kind==='gallery'&&lake) {
      // A projecting glassed-in gallery runs along the lake-facing facade.
      const gw=width*.82;
      b.box(0,bottom+floorH*.57,.28,gw,floorH*.64,.54,m.wood,wood);
      b.flat(0,bottom+floorH*.60,.552,gw-.14,floorH*.48,m.print,'#d8cbb8',{uv:atlasUV(h.seed%2?4:1)});
      for(let sx=-gw/2+.04;sx<gw/2;sx+=gw/5)b.box(sx,bottom+floorH*.58,.572,.062,floorH*.61,.085,m.wood,'#78614c');
      b.box(0,bottom+floorH*.92,.36,gw+.18,.10,.85,m.wood,'#6f5945');
    }
  }
  if(lake&&h.kind==='coral')entranceBay(b,m,h,-width*.21,true);
  if(lake&&h.row===0&&(h.kind==='yellow'||h.kind==='cream'))entranceBay(b,m,h,-width*.24,false);
  if(lake&&!h.lakeGable&&h.floors>1&&(h.kind==='gallery'||h.kind==='chalet'||h.kind==='coral')) {
    // A cross gable ties the projecting lake gallery into the main pitched roof.
    b.at((h.kind==='coral'?.21:-.15)*width,0,0,0,()=>{
      const wide=width*(h.kind==='coral'?.48:.61),near=.89,back=-1.85,low=h.floors*floorH-.31,tip=low+wide*.49;
      b.box(0,low-.33,near*.49,wide,.69,near,m.wood,wood);
      b.flat(0,low-.30,near+.009,wide*.88,.47,m.print,'#eaddc9',{uv:atlasUV(1)});
      b.face([[-wide*.5,low,near],[wide*.5,low,near],[0,tip,near]],m.wood,wood,
        [[0,0],[0,wide/2.3],[(tip-low)/2.3,wide/4.6]]);
      for(const k of [-1,1]) {
        const pts:Point[]=[[k*(wide*.5+.13),low,near+.15],[0,tip+.06,near+.15],[0,tip+.06,back],[k*(wide*.5+.13),low,back]];
        if(k>0)pts.reverse();b.face(pts,m.shingles,'#f1e8d9');
        b.brace(k*(wide*.5+.13),low,0,tip+.03,near+.15,.079,.106,m.wood,'#715744');
      }
      b.flat(0,low+.23,near+.018,wide*.32,.38,m.print,'#d7ceb6',{uv:atlasUV(15)});
    });
  }
}

function roof(b:VillageMesh,m:Materials,h:House,eave:number,rise:number) {
  const [,wood]=palettes[h.kind];
  const over=h.water?.21:.38, half=h.w/2+over, front=h.d/2+over, ridge=eave+rise;
  const hipped=!h.water && (h.seed%6===1 || h.kind==='ochre');
  const inset=hipped?Math.min(front*.6,half*.77):0;
  const seamRoof=(h.kind==='gallery'&&h.lakeGable)||h.row===4&&h.seed%2===0||h.kind==='yellow'&&h.row===2;
  const weathered=h.water||h.kind==='barn'||h.kind==='chalet'&&h.seed%3===1;
  const skin=seamRoof?m.zinc:weathered?m.shingles:m.slate;
  const tint:Ink=['#fff6e9','#d5d8d9','#e2dfd7','#f1ece7','#fff8e6'][h.seed%5];
  const slant=Math.hypot(half,rise);
  for(const side of [-1,1]){
    const eaveA:Point=[side*half,eave,front],eaveB:Point=[side*half,eave,-front];
    const ridgeA:Point=[0,ridge,front-inset],ridgeB:Point=[0,ridge,-front+inset];
    const points=[eaveA,ridgeA,ridgeB,eaveB];
    if(side>0)points.reverse();
    const uv:UV[]=points.map(([x,,z])=>[z/2.82+(h.seed%3)*.38,(1-Math.abs(x)/half)*slant/2.82]);
    b.face(points,skin,tint,uv,points.map(([x])=>x===0?1.05:.94));
    b.box(side*half,eave-.076,0,.12,.15,front*2,m.wood,'#64594a');
    b.box(side*(half+.033),eave-.044,0,.10,.074,front*2+.07,m.metal,'#6c6c64');
    if(seamRoof&&!hipped){
      for(let z=-front+.39;z<front;z+=.64)b.brace(side*half,eave+.026,0,ridge+.026,z,.034,.035,m.metal,'#a9aca8');
    }
  }
  for(const sign of [-1,1]){
    if(hipped) {
      const pts:Point[]=[[-half,eave,front*sign],[half,eave,front*sign],[0,ridge,(front-inset)*sign]];
      if(sign<0)pts.reverse();
      b.face(pts,skin,tint,pts.map(([x,y])=>[x/2.82,(y-eave)*1.25/2.82]));
      b.box(0,eave-.073,front*sign,half*2,.14,.12,m.wood,'#655847');
      continue;
    }
    b.at(0,0,sign*h.d/2,sign>0?0:Math.PI,()=>{
      const gableTop=ridge-.12, gableEave=eave+.14;
      const pts:Point[]=[[-h.w/2,gableEave,0],[h.w/2,gableEave,0],[0,gableTop,0]];
      const painted=h.kind==='cream'||(h.kind==='yellow'&&h.seed%2===0);
      b.face(pts,painted?m.render:m.wood,painted?palettes[h.kind][0]:wood,
        pts.map(([x,y])=>[y/2.4,x/2.4]),[.86,.84,.78]);
      b.flat(0,eave+.03,.002,h.w,.32,painted?m.render:m.wood,painted?palettes[h.kind][0]:wood,{shade:[1,1,.9,.9]});
      for(const s of [-1,1]){
        b.brace(s*half,eave-.047,0,ridge-.044,over,.118,.116,m.wood,'#5c5043');
        // Lower bargeboard, partly tucked below the roof edge.
        b.brace(s*half*.97,eave-.095,0,ridge-.162,over-.07,.093,.13,m.wood,'#947a60');
      }
      if(h.water)return;
      const windowH=Math.min(.91,rise*.37),windowY=eave+.32+windowH/2;
      for(const x of h.w>6.3?[-.49,.49]:[0]){
        const ww=h.w>6.3?.64:.78;
        b.box(x,windowY,.042,ww+.12,windowH+.10,.11,m.wood,wood);
        b.flat(x,windowY,.104,ww,windowH,m.print,'#ece2d4',{uv:atlasUV(15)});
        b.box(x,windowY-windowH/2-.04,.12,ww+.12,.07,.14,m.wood,'#8b7966');
      }
      if(!painted) {
        b.box(0,eave+.05,.08,h.w+.04,.113,.13,m.wood,'#5e4b3c');
        for(const sx of [-h.w*.26,h.w*.26])b.box(sx,eave+rise*.21,.043,.078,rise*.42,.087,m.wood,'#685647');
        for(const sx of [-1,1])b.brace(0,eave+.28,sx*h.w*.23,eave+rise*.47,.057,.07,.09,m.wood,'#6a5544');
      }
    });
  }
  b.box(0,ridge+.023,0,.17,.095,2*(front-inset)+.12,m.metal,'#797a71');

  if(!h.water){
    const sx=.22*h.w*(h.seed%2?1:-1),sz=h.d*(h.seed%2?-.23:.19);
    const chimneySize=h.kind==='yellow'?.51:.39;
    const floor=eave+rise*(1-Math.abs(sx)/half)-.22, top=floor+1.05+(h.seed%5)*.12;
    b.box(sx,(floor+top)/2,sz,chimneySize,top-floor,chimneySize*.86,m.render,h.seed%4===0?'#ab8a76':'#d1cabc');
    b.box(sx,top+.035,sz,chimneySize+.12,.09,chimneySize*.86+.12,m.masonry,'#bdafa2');
    b.box(sx,top+.15,sz,chimneySize*.55,.20,chimneySize*.52,m.metal,'#635b52');
    if(h.seed%3===2)b.box(sx,top+.266,sz,chimneySize*.72,.044,chimneySize*.69,m.metal,'#72706a');
  }
  if(h.d>5.6 && !h.water && h.seed%3!==1){
    const s=h.lakeGable?1:-1, sx=s*h.w*.347, offset=h.d*(h.seed%3===0?.17:-.10);
    const base=eave+rise*(1-Math.abs(sx)/half)-.14;
    b.at(sx,base,offset,s*Math.PI/2,()=>{
      const shedDormer=h.kind==='gallery'||(h.seed%5===2&&h.row===0);
      const w=shedDormer?2.3:1.21,d=1.24,wall=.70,peak=1.16;
      b.box(0,wall/2,-d*.52,w,wall,d,m.wood,wood);
      b.flat(0,wall*.53,.003,w*.69,wall*.74,m.print,'#d8cdbf',{uv:atlasUV(3)});
      if(shedDormer){
        b.face([[-w/2-.09,wall+.05,.13],[w/2+.09,wall+.05,.13],[w/2+.09,peak,-d],[-w/2-.09,peak,-d]],m.zinc,'#ece9df');
        b.box(0,wall+.015,.14,w+.18,.085,.083,m.wood,'#7d6855');
        return;
      }
      b.face([[-w/2,wall,0],[w/2,wall,0],[0,peak,0]],m.wood,wood);
      for(const sign of [-1,1]){
        const pts:Point[]=[[sign*(w/2+.105),wall,.11],[0,peak+.045,.11],[0,peak+.045,-d],[sign*(w/2+.105),wall,-d]];
        if(sign>0)pts.reverse();b.face(pts,m.slate,tint);
        b.brace(sign*(w/2+.1),wall,0,peak,.11,.066,.086,m.wood,'#706051');
      }
    });
  }
}

function buildHouse(b:VillageMesh,m:Materials,h:House):Obstacle {
  const floorH = h.kind==='barn'?2.00:(h.kind==='coral'?2.30:2.34+.075*(h.seed%4));
  const eave = h.floors*floorH;
  const rise = Math.max(1.05,h.w*(h.water?.245:h.kind==='inn'?.27:.29+.051*(h.seed%5)));
  const y=h.water?.73:groundY(h.x,h.z)+.17;
  const foundation=h.water?.26:h.row===0?.55:3.8;
  b.at(h.x,y,h.z,h.angle,()=>{
    if(h.water) {
      // Pier foundations remain open to the lake between their individual oak piles.
      for(const x of [-h.w*.42,h.w*.42])for(const z of [-h.d*.41,0,h.d*.41])
        b.box(x,-.76,z,.22,1.75,.24,m.wood,'#6c6656');
      b.box(0,-.075,0,h.w+.20,.15,h.d+.22,m.wood,'#736650');
    }
    for(let side=0;side<4;side++){
      const front=side===0||side===2,sign=side<2?1:-1;
      b.at(front?0:sign*h.w/2,0,front?sign*h.d/2:0,side*Math.PI/2,()=>{
        facade(b,m,h,front?h.w:h.d,floorH,side,foundation);
      });
    }
    roof(b,m,h,eave,rise);
  });
  const c=Math.abs(Math.cos(h.angle)),s=Math.abs(Math.sin(h.angle));
  const worldWidth=c*h.w+s*h.d,worldDepth=s*h.w+c*h.d;
  let west=h.x-worldWidth/2,east=h.x+worldWidth/2;
  const banks=[-.5,0,.5].map(t=>shoreX(h.z+t*worldDepth));
  // The collision system accepts axis-aligned rectangles. At the headland an
  // untrimmed corner would jut across a winding public lane outside the actual wall.
  if(h.row===0)west=Math.max(west,Math.max(...banks)+4.48);
  if(h.row===1)west=Math.max(west,Math.max(...banks)+23.53);
  if(h.water)east=Math.min(east,Math.min(...banks)-.15);
  return {x:(west+east)/2,z:h.z,w:Math.max(.36,east-west),d:worldDepth,minY:h.water?-.9:Math.max(0,y-foundation),h:y+eave+rise};
}

function gardenWalls(b:VillageMesh,m:Materials) {
  // Short stretches of dry-stone garden wall follow individual lots. Their returns
  // disappear into the slope, away from the open quayside and the diagonal stairs.
  const walls=[[16.0,23.9,5.5],[18.7,14.5,5.9],[18.5,3.5,6.8],[15.7,-5.7,4.4],
    [19.2,-17.4,6.1],[16.6,-46.0,6.4],[19.0,-54.1,6.3],[16.15,-68.1,4.6],[18.3,-76.4,4.8]];
  for(const [offset,z,length] of walls) {
    const slope=(shoreX(z+1)-shoreX(z-1))/2;
    const x=shoreX(z)+offset,y=groundY(x,z);
    b.at(x,y,z,-Math.PI/2+Math.atan(slope),()=>{
      b.box(0,-.24,0,length,1.7,.45,m.masonry,'#cdccc1');
      b.box(0,.66,0,length+.08,.12,.51,m.masonry,'#d7d7cd');
      for(const s of [-1,1])b.box(s*length/2,.34,-.74,.37,1.08,1.74,m.masonry,'#acae9b');
      if(z<0 && offset>18) {
        for(let sx=-length*.45;sx<length*.48;sx+=1.46)b.box(sx,1.01,-.02,.061,.73,.061,m.metal,'#747970');
        b.box(0,1.32,-.02,length,.045,.047,m.metal,'#8a8f83');
      }
    });
  }
}
export function buildVillage(scene:T.Scene):Obstacle[] {
  const group=new T.Group();
  group.name='Salzkammergut lakefront and hillside homes';
  const batch=new VillageMesh(),materials=villageMaterials();
  const obstacles=houses().map(h=>buildHouse(batch,materials,h));
  gardenWalls(batch,materials);
  batch.finish(group);
  scene.add(group);
  return obstacles;
}
