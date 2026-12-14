import * as T from 'three';

// Shared typography atlas. Every face has a separate UV rectangle so painted
// signs, papers, labels and the recessed shelving survive the static batching.
function lettering({paint,mesh},rand){
  const face='"PingFang TC","Noto Sans CJK TC","Microsoft JhengHei",sans-serif';
  const ink='"BiauKai","Kaiti TC","DFKai-SB","Noto Serif CJK TC",'+face;
  const atlas={};
  const map=paint(2048,2048,c=>{
    function block(id,x,y,w,h,base,draw,aged=false){
      c.save(); c.translate(x,y); c.beginPath(); c.rect(0,0,w,h); c.clip();
      c.fillStyle=base;c.fillRect(0,0,w,h);
      c.textAlign='center'; c.textBaseline='middle';
      const text=(v,cx,cy,px,col,max=w-6,font=ink)=>{
        c.fillStyle=col;c.font='bold '+px+'px '+font;c.fillText(v,cx,cy,max);
      };
      const line=(d,col,width=2)=>{
        c.strokeStyle=col;c.lineWidth=width;c.strokeRect(d,d,w-2*d,h-2*d);
      };
      draw(text,line,w,h);
      if(aged){
        for(let i=0;i<w*h/132;i++){
          c.fillStyle=i%3?'#351b0d21':'#fff4c43e';
          c.fillRect(rand()*w,rand()*h,.7+2*rand(),1+rand()**6*12);
        }
        const g=c.createLinearGradient(0,0,0,h);
        g.addColorStop(0,'#251e1950');g.addColorStop(.18,'#a5753300');
        g.addColorStop(.84,'#452a1800');g.addColorStop(1,'#24110c46');
        c.fillStyle=g;c.fillRect(0,0,w,h);
        // Drips and impact wear expose the old primer most at a panel's edge.
        const worn=id==='fret'||id==='shrine'||id.startsWith('couplet');
        if(worn){
          for(let i=0;i<w*h/400;i++){
            const x=rand()*w,y=rand()*h;
            const r=.4+rand()**4*(Math.min(x,w-x,y,h-y)<15?6.1:3.35);
            for(let j=0;j<6;j++){
              c.fillStyle=['#351910a4','#b6774194','#5c463198'][j%3];
              c.fillRect(x+rand()*r*2,y+rand()*r,r*rand()+.6,r*rand()+.9);
            }
          }
          for(let i=0;i<w*.08;i++){
            c.fillStyle='#2b0f0534';c.fillRect(rand()*w,0,rand()*6,rand()**2*h*.74);
          }
        }
      }
      c.restore();
      const geo=new T.PlaneGeometry(),uv=geo.attributes.uv;
      for(let i=0;i<4;i++)uv.setXY(i,(x+1+uv.getX(i)*(w-2))/2048,1-(y+1+(1-uv.getY(i))*(h-2))/2048);
      atlas[id]=geo;
    }
    block('shop',0,0,1792,192,'#eadfb6',(txt,line,w,h)=>{
      line(6,'#0d5a58',9);line(16,'#487b6c',2);
      c.fillStyle='#1c625b';c.fillRect(23,23,284,146);c.fillRect(1485,23,284,146);
      txt('南 北 雜 貨',164,66,44,'#fff8cc',258,face);txt('日 用 百 貨',164,129,44,'#fff8cc',258,face);
      txt('冷 飲 冰 品',1627,66,44,'#fff8cc',258,face);txt('米 糧 罐 頭',1627,129,44,'#fff8cc',258,face);
      for(const [i,k] of [...'青田雜貨店'].entries()){
        const x=446+i*225;
        txt(k,x+4,108,150,'#9c815f');txt(k,x,103,150,'#a62318');
      }
      for(const x of [13,319,1470,1779])for(const y of [12,180]){c.fillStyle='#483218';c.beginPath();c.arc(x,y,4,0,7);c.fill();}
    },true);
    block('flag',1792,0,168,592,'#ffefd3',(txt,line,w)=>{
      line(6,'#146c63',10);line(16,'#146c63',2);
      [...'青田雜貨'].forEach((ch,i)=>txt(ch,w/2,88+i*141,125,'#ad2d22',130));
    },true);
    block('shrine',0,192,896,200,'#2b1810',(txt,line,w,h)=>{
      line(5,'#a76a2c',9);line(20,'#f3ba5d',3);line(27,'#ad6925',2);
      for(const x of [46,w-76])for(const y of [37,h-68]){c.strokeStyle='#e8af51';c.lineWidth=4;c.strokeRect(x,y,30,30);}
      [...'祠德福風松'].forEach((ch,i)=>{
        txt(ch,151+i*148,107,130,'#7e401c');txt(ch,148+i*148,102,130,'#ffdb82');
      });
    },true);
    for(const i of [0,1]){
      block('couplet'+i,i*108,392,108,860,'#631f12',(txt,line,w)=>{
        line(5,'#dda353',4);line(12,'#a17d3b',2);
        [...['德澤千家慶太平','福蔭一方民安樂'][i]].forEach((k,j)=>txt(k,w/2,77+118*j,96,'#ffdb82',84));
      },true);
    }
    block('ice',896,192,440,120,'#d5e6d3',(txt,line)=>{
      line(6,'#164f58',7);txt('冰 品 冷 飲',220,65,85,'#063149',371,face);
    },true);
    block('rice',1336,192,448,120,'#e0c28f',(txt,line)=>{
      line(6,'#843d19',4);txt('臺　灣　好　米',224,64,66,'#89371d',385);
    },true);
    block('home',896,312,212,112,'#14704b',(txt,line)=>{
      line(5,'#ede8ca');txt('青 田 街',106,29,28,'#fff4d7',190,face);txt('36  號',106,78,62,'#fff9eb',164,face);
    });
    block('open',1108,312,256,110,'#c33329',(txt,line)=>{
      line(6,'#fff2bf',3);txt('營 業 中',128,57,66,'#fff2d6',224,face);
    });
    block('prices',1364,312,300,268,'#ffdeb1',(txt,line)=>{
      line(7,'#cc3924',3);txt('今日到貨',150,50,51,'#a12214');
      txt('雞蛋　白米',150,115,48,'#34251d');txt('麵線　米粉',150,172,48,'#34251d');txt('冰棒　汽水',150,229,48,'#34251d');
    },true);
    block('cloth',1704,612,280,431,'#f9efd1',(txt,line,w,h)=>{
      c.fillStyle='#264268';c.fillRect(0,0,w,28);
      txt('冰',140,161,226,'#ba2818',232);
      for(let j=0;j<6;j++){
        c.fillStyle=j%2?'#2b6080':'#bddece';c.beginPath();c.moveTo(-1,h);
        for(let x=-1;x<=w+1;x++)c.lineTo(x,291+j*23+Math.sin(x*.057)*8);
        c.lineTo(w+1,h);c.fill();
      }
      const shade=c.createLinearGradient(0,0,w,0);
      for(let i=0;i<10;i++)shade.addColorStop(i/9,i%2?'#fffae016':'#19160839');
      c.fillStyle=shade;c.fillRect(0,0,w,h);
    },true);
    block('clock',1704,1056,278,278,'#d6cda4',(txt,line,w,h)=>{
      c.fillStyle='#f3e5c4';c.beginPath();c.arc(w/2,h/2,135,0,7);c.fill();
      c.save();c.translate(w/2,h/2);
      for(let i=0;i<12;i++){
        txt(String(i||12),Math.sin(i*pi/6)*103,-Math.cos(i*pi/6)*103,30,'#32251d',48,face);
      }
      c.fillStyle='#251e1a';c.rotate(3.39);c.fillRect(-5,-66,10,75);
      c.rotate(-.54);c.fillRect(-3,-91,6,101);c.restore();
    });
    block('checkers',1664,312,128,128,'#bea37e',(txt,line)=>{
      line(8,'#624e36');c.fillStyle='#624e36';
      for(let k=0;k<9;k++){c.fillRect(8+14*k,8,1,112);c.fillRect(8,8+14*k,112,1);}
    });
    // An eight-bay display image supplements the physical bottles and boxes.
    const colors=['#9c3e23','#d49b32','#b74530','#528475','#4c746a','#d6cb94','#594732','#928348','#e1955a'];
    for(let i=0;i<2;i++){
      block('goods'+i,216+i*736,592,736,768,'#42362a',()=>{
        for(let row=0;row<6;row++){
          const y=126+row*128;let x=7;
          while(x<714){
            const bottle=(row+i)%3===0;
            const width=25+rand()*(bottle?17:41),ht=63+rand()*49;
            const shade=colors[Math.floor(rand()*colors.length)];
            c.fillStyle='#160f0b';c.fillRect(x+5,y-ht+5,width,ht);
            if(bottle){
              c.fillStyle=shade;c.beginPath();c.roundRect(x,y-ht+22,width,ht-20,8);c.fill();
              c.fillRect(x+width*.25,y-ht,width*.5,31);c.fillStyle='#d9d8b6';c.fillRect(x+width*.2,y-ht,width*.6,8);
            }else{c.fillStyle=shade;c.fillRect(x,y-ht,width,ht);}
            c.fillStyle=i===1?'#e5e3c8':'#e6c487';c.fillRect(x,y-ht*.68,width,ht*.36);
            c.fillStyle='#624021';c.fillRect(x+2,y-ht*.52,width-4,2);
            c.fillStyle=shade;c.beginPath();c.arc(x+width*.5,y-ht*.53,width*.16,0,7);c.fill();
            c.fillStyle='#fffde934';c.fillRect(x+1,y-ht*.72,4,ht*.69);
            c.fillStyle='#1609004a';c.fillRect(x+width-6,y-ht*.8,6,ht*.8);x+=width+1+rand()*4;
          }
          c.fillStyle='#342015';c.fillRect(0,y-10,736,13);
          c.fillStyle=i?'#c8c4aa':'#906440';c.fillRect(0,y-10,736,6);
          for(let x=30;x<680;x+=120){c.fillStyle='#f0e5b2';c.fillRect(x,y-10,31,8);}
          const g=c.createLinearGradient(0,y-126,0,y);
          g.addColorStop(0,'#130e0dac');g.addColorStop(.26,'#1c110922');g.addColorStop(.8,'#21180d00');g.addColorStop(1,'#150d0a71');
          c.fillStyle=g;c.fillRect(0,y-126,736,126);
        }
      });
    }
    block('ceiling',0,1360,768,592,'#4c4340',()=>{
      const g=c.createRadialGradient(329,114,7,344,118,520);
      g.addColorStop(0,'#fff6c1');g.addColorStop(.3,'#f7bf7d');g.addColorStop(1,'#80402f');
      c.fillStyle=g;c.fillRect(0,0,768,592);
      for(let i=0;i<34;i++){
        const x=23*i;
        const g=c.createLinearGradient(x,0,x+23,0);
        g.addColorStop(0,'#3216096a');g.addColorStop(.52,'#fff5cd07');g.addColorStop(1,'#57290b41');
        c.fillStyle=g;c.fillRect(x,0,23,592);
      }
      c.fillStyle='#44221b80';c.fillRect(486,302,282,290);
      for(let j=0;j<10;j++)c.fillRect(497+j*25,200+rand()*80,17,114);
    });
    // Carved lintel, painted scrolls, peony rosettes and gilded key fret.
    block('fret',768,1360,1248,180,'#154742',(txt,line,w,h)=>{
      line(4,'#f0aa3c',7);line(16,'#993525',11);line(21,'#e8ac46',3);
      for(let k=0;k<12;k++){
        c.save();c.translate(59+103*k,90);
        c.strokeStyle='#d9b372';c.lineWidth=3;c.strokeRect(-43,-46,86,92);
        c.rotate(pi/4);c.fillStyle='#a63721';c.fillRect(-33,-33,66,66);c.strokeRect(-33,-33,66,66);
        for(let i=0;i<8;i++){
          c.rotate(pi*.25);c.fillStyle=i%2?'#2c9492':'#df9470';
          c.beginPath();c.ellipse(0,19,7,12,0,0,7);c.fill();c.stroke();
        }
        c.fillStyle='#ebbe62';c.beginPath();c.arc(0,0,12,0,7);c.fill();c.restore();
      }
    },true);
    block('altar',768,1540,1152,380,'#641b11',(txt,line,w,h)=>{
      line(8,'#da8233',8);line(25,'#ebac3a',4);
      for(let i=0;i<11;i++){
        const x=78+99*i;
        for(let j=0;j<6;j++){
          const y=59+52*j,g=c.createRadialGradient(x,y,0,x,y,24);
          g.addColorStop(0,'#ffe497');g.addColorStop(.43,'#e89233');g.addColorStop(1,'#781b0c');
          c.fillStyle=g;c.fillRect(x-24,y-24,48,48);
        }
      }
      c.fillStyle='#772415';c.fillRect(298,78,556,224);
      txt('福 德 正 神',576,190,128,'#ffcf69',524);
    });
  });
  const mats=[.085,.68,1.32].map(v=>new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,
    emissiveIntensity:v,roughness:.53,color:0xddd4bd}));
  return (g,id,x,y,z,w,h,lit=0,yaw=0)=>{
    const o=mesh(g,atlas[id],mats[lit],x,y,z,w,h,1);
    o.rotation.y=yaw;return o;
  };
}

const pi=Math.PI, sides=[-1,1];
function workshop(ctx){
  const lib=ctx.lib, rand=ctx.rng(596341);
  const {mat,glow,mesh,group,box,cyl,rod,egg,tube,ring,lathe}=lib;
  const W=(kind,col)=>ctx.surfaces.wall(kind,col);
  const m={
    cement:W('concrete',0x969990),mortar:W('plaster',0xb5b3a1),tile:W('tile',0x82a398),
    brick:W('brick',0x99513c),wood:W('wood',0x815439),stone:W('concrete',0xb7b8ab),
    shutter:W('metal',0x617880),granite:W('concrete',0x7d8278),
    dark:mat(0x19181a,.68),silver:mat(0xaaa9a0,.34,.54),iron:mat(0x333735,.45,.49),
    brass:mat(0xb4742d,.36,.49),gold:mat(0xe8ad53,.31,.46),rust:mat(0x87311e,.55,.08),
    wine:mat(0x501915,.52,.08),teal:mat(0x17504b,.36,.21),red:mat(0xab2d20,.36,.08),
    jar:mat(0x43523a,.21,.29),glaze:mat(0x386b5a,.34,.22),
    glass:new T.MeshStandardMaterial({color:0x96c1c4,metalness:.37,roughness:.12,transparent:true,opacity:.17,depthWrite:false}),
    neon:glow(0xfffbdf,3.2),warm:glow(0xffbb61,3.3),wick:glow(0xff5816,2.45),
  };
  const sign=lettering(lib,rand);
  const colored=new T.MeshStandardMaterial({vertexColors:true,roughness:.49,side:T.DoubleSide});
  const paintGeo=new Map();
  const pigment=(obj,hex)=>{
    const key=obj.geometry.id+'-'+hex;
    if(!paintGeo.has(key)){
      const geo=obj.geometry.clone(),n=geo.attributes.position.count;
      const col=new T.Color(hex),a=new Float32Array(3*n);
      for(let j=0;j<n;j++)col.toArray(a,j*3);
      geo.setAttribute('color',new T.BufferAttribute(a,3));paintGeo.set(key,geo);
    }
    obj.geometry=paintGeo.get(key);return obj;
  };
  const crate=(g,col,...p)=>pigment(box(g,colored,...p),col);
  const fruit=(g,col,...p)=>pigment(egg(g,colored,...p),col);
  const disc=(g,col,...p)=>pigment(cyl(g,colored,...p),col);
  const pipe=(g,col,...p)=>pigment(rod(g,colored,...p),col);
  const obstacle=(g,x,z,w,d)=>ctx.obstacle(g,x,z,w*.5,d*.5);
  const light=(g,x,y,z,col,power,range,kind='window')=>ctx.light(g,x,y,z,col,power,range,kind);
  function pot(g,x,y,z,size=1){
    const root=group(g,x,y,z);root.scale.setScalar(size);
    cyl(root,m.rust,0,.146,0,.105,.292,1.36);
    cyl(root,m.rust,0,.275,0,.151,.051);
    cyl(root,m.dark,0,.3,0,.134,.011);
    for(let i=0;i<22;i++){
      const a=i*2.4,t=.095+rand()*.17,h=.12+rand()*.32;
      const leaf=fruit(root,[0x506639,0x45652c,0x657f3a,0x364f28][i%4],
        Math.sin(a)*t*.57,.299+h*.47,Math.cos(a)*t*.57,.041,Math.hypot(t,h)*.55,.012,6,4);
      leaf.rotation.order='YXZ';leaf.rotation.y=a;leaf.rotation.x=Math.atan2(t,h);
    }
  }
  function tree(g,x,z,side,s){
    const base=group(g,x,0,z);
    ctx.lots.push({group:base,side,s,trees:[[0,0]],ac:[],pots:[]});
    cyl(base,m.granite,0,.218,0,.85,.249,1,16);
    cyl(base,m.stone,0,.351,0,.895,.095,1,16);
    cyl(base,m.dark,0,.403,0,.736,.018,1,16);
    obstacle(g,x,z,1.66,1.66);
  }
  return {...lib,ctx,rand,m,sign,crate,fruit,disc,pipe,obstacle,light,pot,tree};
}

// Deep storefront, open arcade and two occupied floors. The vertical lightbox
// is readable in both directions along the street.
function grocer(a){
  const {ctx,rand,m,sign,box,cyl,quad,tube,ring,rod,egg,group,crate,fruit,disc,contact,light,obstacle,pot}=a;
  const g=group(ctx.scene,22,0,28.9,pi);
  box(g,m.cement,0,-.103,-8,16.12,.396,16.04);
  obstacle(g,0,-9.78,16,12.56);
  for(const s of sides){
    box(g,m.tile,s*7.89,1.85,-8,.255,3.73,16);
    obstacle(g,s*7.89,-1.75,.26,3.5);
  }
  box(g,m.mortar,0,1.78,-11.74,16,3.6,8.54);
  box(g,m.tile,0,6.72,-8.17,15.94,6.52,15.72);
  box(g,m.stone,0,3.49,-7.98,15.91,.285,15.96);
  // Recessed service bay and the adjacent stair gate.
  box(g,m.mortar,5.81,1.76,-5.55,4.35,3.45,4.32);
  box(g,m.shutter,6.27,1.52,-3.35,2.56,2.85,.08);
  for(let i=0;i<34;i++){
    box(g,i===0?m.iron:m.shutter,6.27,.158+i*.082,-3.299,2.58,.019,.031).rotation.x=-.22;
  }
  box(g,m.dark,4.38,1.56,-3.36,1.07,2.94,.08);
  for(const x of [3.83,4.92,7.64])box(g,m.tile,x,1.67,-3.37,.14,3.2,.23);
  for(let i=0;i<14;i++)box(g,m.silver,3.904+i*.073,1.55,-3.305,.019,2.81,.021);
  for(const y of [.148,1.18,2.4,2.94])box(g,m.silver,4.38,y,-3.27,1.01,.036,.052);
  box(g,m.iron,4.39,.62,-3.27,1.03,1.03,.035);
  box(g,m.silver,4.51,1.18,-3.223,.102,.19,.052);
  sign(g,'home',3.83,1.85,-3.239,.32,.176);
  for(const x of [-7.72,-3.5,3.57,7.72]){
    box(g,m.tile,x,1.807,-.26,.39,3.42,.45);
    box(g,m.granite,x,.435,-.26,.429,.68,.484);
    box(g,m.stone,x,.781,-.26,.445,.068,.491);
    box(g,m.cement,x,3.18,-.26,.55,.38,.59);
    obstacle(g,x,-.26,.43,.49);
    contact(g,x,.096,-.26,.83,.89);
  }
  for(let i=0;i<19;i++)box(g,m.granite,-7.65+i*.855,.0954,-1.795,.006,.001,3.38);
  for(let i=0;i<4;i++)box(g,m.granite,0,.0954,-.87*(i+1),15.76,.001,.006);
  box(g,m.cement,0,3.23,-.26,15.96,.324,.48);
  box(g,m.iron,-1.99,3.612,.042,11.49,1.224,.278);
  box(g,m.silver,-1.99,3.612,.183,11.42,1.174,.04);
  sign(g,'shop',-1.99,3.612,.21,11.33,1.126,1);
  for(const x of [-7.42,-5.4,-2.25,.08,2.43,3.44]){
    box(g,m.iron,x,4.21,-.137,.054,.066,.663);
    rod(g,m.iron,[x,4.21,.089],[x,4.68,-.352],.021);
  }
  for(const y of [3.35,4.61])box(g,m.iron,3.32,y,.45,.073,.072,1.61);
  box(g,m.teal,3.32,3.99,.921,.217,2.48,.739);
  for(const s of sides)sign(g,'flag',3.32+s*.115,3.99,.921,.688,2.398,2,s*pi/2);
  for(const y of [2.78,3.991,5.195])box(g,m.iron,3.32,y,.921,.251,.049,.752);
  light(g,3.185,3.51,.944,0xffddae,1.55,4.8);
  // Shop behind planes of clear glass. Low shelves in front and physical
  // aisles in the middle create parallax against the stock at the back.
  const products=[0xc87932,0x9f3022,0xc1a358,0x225755,0x7e9952,0x9d6835,0xe0cca0,0x84393b,0xe2b651];
  function shelf(x,z,len,tiers,depth=.34,drink=false){
    const count=Math.floor((len-.06)/(drink?.107:.157));
    for(const s of sides)box(g,m.iron,x+s*(len*.5-.012),.16+tiers*.145,z,.027,tiers*.29+.09,depth);
    for(let j=0;j<=tiers;j++){
      const y=.168+j*.29;
      box(g,drink?m.silver:m.wood,x,y,z,len,.04,depth);
      if(j===tiers)continue;
      for(let i=0;i<count;i++){
        const xx=x+((i+.5)/count-.5)*(len-.05),h=.152+rand()*.086;
        const col=products[(j*3+Math.floor(i/4)+Math.floor(rand()*2))%products.length];
        if(drink||j===0){
          const r=.033+rand()*.009,bz=z+.066;
          disc(g,col,xx,y+.02+h*.4,bz,r,h*.8,1,8);
          disc(g,col,xx,y+.02+h*.881,bz,r,h*.162,.41,8);
          disc(g,i%2?0xe8d9a6:0xc23625,xx,y+.02+h*.982,bz,r*.42,h*.048,1,8);
          disc(g,[0xd5d3b6,0xbc442b,0xf5d183][j%3],xx,y+.02+h*.42,bz,r+.0015,h*.35,1,8,true);
        }else{
          const w=(len-.07)/count*.9;
          crate(g,col,xx,y+.02+h/2,z+.021,w,h,.19);
          crate(g,0xf4dfab,xx,y+.02+h*.57,z+.118,w*.78,h*.38,.004);
          crate(g,col,xx,y+.02+h*.58,z+.121,w*.45,h*.105,.005);
        }
      }
    }
  }
  for(let i=0;i<6;i++){
    const x=-6.78+i*1.865;
    box(g,m.wood,x,1.47,-7.39,1.84,2.865,.133);
    sign(g,'goods'+(i%2),x,1.45,-7.31,1.765,2.59,1);
    for(const s of sides)box(g,m.wood,x+s*.921,1.45,-7.148,.058,2.74,.4);
    for(let j=0;j<7;j++)box(g,m.wood,x,.153+j*.43,-7.16,1.81,.034,.37);
  }
  for(const x of [-7.635,-6.9,-5,-3.12,-1.32,1.4,3.56]){
    box(g,m.silver,x,1.59,-3.5,.068,2.98,.102);
  }
  box(g,m.silver,-2.067,3.03,-3.52,11.31,.17,.27);
  for(const y of [.156,2.384,2.948])box(g,m.silver,-2.062,y,-3.465,11.23,.065,.132);
  for(let i=0;i<16;i++)box(g,m.iron,-7.61+i*.73,2.685,-3.469,.025,.53,.052);
  for(const x of [-4.494,2.456]){
    const len=x<0?6.311:2.031;
    box(g,m.tile,x,.398,-3.55,len,.607,.149);
    box(g,m.stone,x,.722,-3.54,len,.084,.24);
    quad(g,m.glass,x,1.844,-3.518,len,2.167);
  }
  for(const s of sides){
    const x=.037+s*.673;
    quad(g,m.glass,x,1.245,-3.54,1.292,2.109);
    for(const dx of [-.637,.637])box(g,m.silver,x+dx,1.23,-3.48,.047,2.196,.082);
    box(g,m.iron,x,.243,-3.48,1.271,.136,.062);
    box(g,m.teal,x,1.006,-3.464,1.265,.063,.078);
    tube(g,m.silver,[[s*.092,1.05,-3.431],[s*.092,1.078,-3.357],[s*.092,1.378,-3.357],[s*.092,1.407,-3.431]],.014,10);
  }
  sign(g,'open',-.72,1.66,-3.459,.575,.244,1).rotation.z=-.055;
  sign(g,'prices',-1.746,1.651,-3.458,.551,.492,1).rotation.z=.02;
  for(const x of [-4.98,-2.64])shelf(x,-4.044,2.11,6);
  shelf(2.476,-5.542,1.754,5);
  box(g,m.wood,.086,.612,-6.16,2.821,1.02,.721);
  box(g,m.stone,.086,1.13,-6.16,2.994,.079,.82);
  box(g,m.dark,-.31,1.303,-6.149,.473,.256,.41);
  for(const x of [-6.04,-2.16,1.79,5.98]){
    const z=x>5?-1.9:-4.905;
    box(g,m.silver,x,3.263,z,1.74,.095,.18);
    for(const dz of [-.051,.051])box(g,m.neon,x,3.201,z+dz,1.635,.041,.042);
    light(g,x,2.918,z,0xffe4af,x>5?3.5:7.5,5.65);
  }
  for(const x of [-5.58,.06]){
    box(g,m.iron,x,3.066,-.517,1.926,.113,.175);
    box(g,m.neon,x,2.996,-.517,1.805,.047,.086);
    light(g,x,2.816,-.693,0xffe5b5,4.81,5.6,'door');
  }
  // Double-door cold cabinet and a lidded ice chest in the arcade.
  const fridge=2.367;
  box(g,m.teal,fridge,1.184,-3.228,1.82,2.178,.407);
  box(g,m.dark,fridge,1.128,-3.006,1.733,1.78,.04);
  sign(g,'goods1',fridge,1.12,-2.979,1.692,1.705,1);
  for(const s of sides){
    box(g,m.silver,fridge+s*.876,1.184,-2.795,.073,2.178,.528);
    box(g,m.neon,fridge+s*.817,1.116,-2.739,.022,1.698,.037);
    quad(g,m.glass,fridge+s*.41,1.122,-2.516,.776,1.696);
    tube(g,m.silver,[[fridge+s*.09,.81,-2.501],[fridge+s*.09,.853,-2.431],[fridge+s*.09,1.479,-2.431],[fridge+s*.09,1.509,-2.501]],.016);
  }
  box(g,m.silver,fridge,1.115,-2.522,.081,1.738,.057);
  shelf(fridge,-2.775,1.61,6,.32,true);
  box(g,m.teal,fridge,.178,-2.78,1.836,.17,.576);
  box(g,m.teal,fridge,2.115,-2.786,1.837,.36,.574);
  sign(g,'ice',fridge,2.113,-2.488,1.735,.326,1);
  light(g,fridge,1.72,-2.479,0xd4f9ff,1.47,2.86);
  obstacle(g,fridge,-2.953,1.837,1.049);
  box(g,m.stone,-6.56,.563,-2.883,1.8,.934,.934);
  box(g,m.teal,-6.56,.202,-2.883,1.838,.165,.962);
  for(const s of sides){
    box(g,m.silver,-6.56+s*.442,1.055,-2.883,.87,.053,.924);
    box(g,m.iron,-6.56+s*.442,1.094,-2.489,.32,.036,.042);
  }
  sign(g,'ice',-6.56,.638,-2.412,1.416,.411,1);
  obstacle(g,-6.56,-2.883,1.849,.96);
  // Wire crates, red stools, produce and a scale.
  for(let j=0;j<4;j++){
    const x=-5.161+j*.911,z=-2.815;
    const col=[0x397675,0xc59835,0x894a28,0xa63521][j];
    for(let k=0;k<2;k++){
      const y=.118+k*.324;
      crate(g,col,x,y,z,.846,.048,.675);
      for(const s of sides){
        crate(g,col,x+s*.401,y+.163,z,.046,.304,.671);
        for(let l=0;l<4;l++)crate(g,col,x,y+.061+l*.087,z+s*.328,.85,.05,.024);
        for(let l=0;l<4;l++)crate(g,col,x-.31+l*.207,y+.164,z+s*.322,.026,.294,.022);
      }
    }
    crate(g,0x4e462d,x,.618,z,.782,.059,.616);
    for(let k=0;k<20;k++){
      const xx=x+(k%5-2)*.141+rand()*.015,zz=z+(Math.floor(k/5)-1.5)*.14,yy=.721+rand()*.008;
      fruit(g,[0xe8a23c,0xb04c31,0xa8ba4d,0xd5bd87][j],xx,yy,zz,.077,.079,.074,7,4);
    }
    crate(g,0xffedba,x,.67,z+.352,.279,.108,.006);
    contact(g,x,.096,z,1.08,.964);
    obstacle(g,x,z,.869,.688);
  }
  for(const x of [-6.727,4.843]){
    const z=x<0?-1.226:-2.374;
    disc(g,0x9a2620,x,.534,z,.213,.072,.939,14);
    for(let j=0;j<4;j++){
      const t=j*pi/2+.5;
      const p=r=>[x+Math.sin(t)*r,z+Math.cos(t)*r];
      const lo=p(.195),hi=p(.14);
      rod(g,m.red,[lo[0],.096,lo[1]],[hi[0],.509,hi[1]],.032,6);
    }
    ring(g,m.red,x,.292,z,.168,.012,16).rotation.x=pi/2;
    obstacle(g,x,z,.395,.395);contact(g,x,.096,z,.611,.611);
  }
  for(const [x,z,s] of [[-7.24,-.52,1.42],[3.14,-.431,1.18],[6.904,-2.936,1.57]]){
    pot(g,x,.095,z,s); obstacle(g,x,z,.309*s,.309*s);
  }
  // Printed ice flag, packs of dried fruit suspended on wires and a clock.
  rod(g,m.iron,[-7.759,2.671,-1.602],[-6.854,2.671,-1.602],.016,8);
  rod(g,m.iron,[-7.762,2.857,-1.602],[-7.293,2.671,-1.602],.012,6);
  sign(g,'cloth',-7.243,2.244,-1.602,.57,.866,1).rotation.z=.027;
  for(const x of [-2.941,-2.728,-2.515,1.214]){
    const len=x>0?4:5;
    rod(g,m.iron,[x,2.397,-3.386],[x,2.26-len*.197,-3.367],.006,5);
    for(let j=0;j<len;j++){
      const y=2.175-j*.197;
      const col=products[(j+Math.round(8*x+64))%products.length];
      crate(g,col,x,y,-3.334,.172,.184,.054).rotation.z=.073*Math.sin(x*39+j);
      crate(g,0xeed9ae,x,y-.014,-3.303,.131,.091,.011);
      crate(g,col,x,y-.009,-3.296,.084,.027,.004);
    }
  }
  box(g,m.wood,-7.723,2.054,-2.628,.068,.511,.511);
  sign(g,'clock',-7.681,2.054,-2.628,.476,.476,0,pi/2);
  for(const x of [4.978,5.494]){
    const count=x<5?2:1;
    for(let j=0;j<count;j++){
      const y=.095+.322*(j+.5);
      crate(g,j===0?0x967655:0xb29271,x,y,-3.012,.503,.322,.472);
      crate(g,0x9b805f,x,y,-2.773,.071,.321,.009);
      crate(g,0xe6dcbd,x+.113,y+.038,-2.767,.138,.076,.008);
    }
    obstacle(g,x,-3.012,.51,.474);
  }
  // Cantilevered balconies with tiled parapets, rain pipes and rooftop tanks.
  for(let level=0;level<2;level++){
    const y=level?7.03:4.218;
    box(g,m.stone,0,y+.105,-.013,15.384,.212,.734);
    box(g,m.granite,0,y+.25,.223,15.362,.16,.154);
    for(const x of [-5.864,-1.974,1.975,5.837]){
      box(g,m.iron,x,y+1.566,-.263,2.892,1.971,.117);
      if((x<0)!==!!level){
        sign(g,'ceiling',x,y+1.566,-.191,2.706,1.825,level?1:2);
        light(g,x,y+1.414,.015,0xffaa62,1.17,4.76);
      }else box(g,m.teal,x,y+1.566,-.191,2.706,1.825,.048);
      for(let i=0;i<5;i++)box(g,m.silver,x-1.392+i*.696,y+1.566,-.137,.037,1.89,.068);
      for(const f of [.618,1.953,2.498])box(g,m.silver,x,y+f,-.137,2.833,.052,.056);
      for(let k=0;k<19;k++)box(g,m.iron,x-1.374+k*.153,y+1.59,.019,.015,1.973,.018);
      for(const f of [.658,1.876,2.54])box(g,m.iron,x,y+f,.019,2.862,.021,.023);
      box(g,m.shutter,x,y+2.671,.075,3.232,.066,1.109).rotation.x=.157;
      for(const s of sides)rod(g,m.iron,[x+s*1.425,y+2.603,.576],[x+s*1.425,y+2.96,-.315],.017);
      if(x<0&&!level)for(let j=0;j<3;j++)pot(g,x-.63+j*.473,y+.212,-.007,.773+j*.082);
    }
    if(level)for(let i=0;i<91;i++)box(g,m.silver,-7.464+i*.166,y+.686,.308,.018,.927,.018);
    if(level)box(g,m.silver,0,y+1.162,.308,15.032,.059,.051);
  }
  for(const x of [-7.695,-3.931,3.951,7.683]){
    cyl(g,m.silver,x,5.13,-.164,.056,9.952,1,9);
    tube(g,m.silver,[[x,.223,-.164],[x,.16,-.164],[x,.122,-.068],[x,.065,.022]],.056,7,7);
    for(let j=0;j<6;j++)cyl(g,m.iron,x,1.326+1.563*j,-.164,.066,.053,1,9);
    if(Math.abs(x)<5)for(const y of [.665,1.326,2.889])box(g,m.iron,x-Math.sign(x)*.134,y,-.164,.273,.037,.052);
  }
  box(g,m.cement,0,10.087,-7.91,15.46,.246,15.223);
  box(g,m.tile,0,10.492,-.49,15.47,.62,.185);
  box(g,m.stone,0,10.824,-.49,15.509,.081,.253);
  box(g,m.mortar,3.73,11.201,-6.03,5.576,2.162,5.041);
  box(g,m.shutter,3.73,12.314,-6.03,6.057,.145,5.495);
  for(const x of [-5.274,-3.498]){
    cyl(g,m.silver,x,11.305,-2.16,.769,2.085,1,22);
    for(let j=0;j<6;j++)cyl(g,m.iron,x,10.399+j*.371,-2.16,.79,.049,1,22);
    egg(g,m.silver,x,12.345,-2.16,.775,.192,.775,18,7);
    cyl(g,m.silver,x,12.536,-2.16,.281,.103);
  }
}

export function buildLandmarks(ctx){
  const a=workshop(ctx);
  grocer(a);
  courtyard(a);
}

function courtyard(a){
  const {ctx,m,sign,box,cyl,group,disc,fruit,contact,obstacle,pot,tree}=a;
  const g=group(ctx.scene,22,0,-83.9);
  box(g,m.cement,0,-.105,-8.548,20.09,.374,17.12);
  // Varied courses of honed granite and narrow sawn joints.
  for(let j=0;j<12;j++)for(let i=0;i<20;i++){
    const tile=a.rand();
    box(g,tile<.12?m.granite:tile<.38?m.stone:m.cement,i-9.5,.071,-.328-j*.657,.996,.048,.653);
  }
  // The first riser starts at z=-6.0045. Keep the edge of a walker's
  // collision cylinder in front of that nosing, across the full court.
  obstacle(g,0,-11.5,20,11);
  for(const s of sides){
    box(g,m.mortar,9.854*s,1.493,-8.5,.302,3.015,17);
    box(g,m.brick,9.645*s,.406,-8.5,.182,.718,17);
    box(g,m.granite,9.854*s,3.014,-8.5,.474,.135,17);
    for(let j=0;j<7;j++)box(g,m.stone,9.689*s,1.54,-.21-j*2.638,.415,3.06,.322);
    obstacle(g,9.758*s,-3,.468,6);
    const x=s*7.375;
    box(g,m.mortar,x,2.096,-12.41,5.13,4.17,8.12);
    box(g,m.shutter,x,4.232,-12.19,5.182,.153,8.6).rotation.x=-.029;
    for(const dx of [-1.14,1.14]){
      box(g,m.iron,x+dx,2.027,-8.334,1.696,1.746,.137);
      sign(g,'ceiling',x+dx,2.028,-8.254,1.562,1.584,s<0?0:1);
      for(let k=-4;k<=4;k++)box(g,m.silver,x+dx+k*.174,2.028,-8.197,.019,1.621,.031);
      box(g,m.iron,x+dx,1.971,-8.194,1.648,.043,.052);
    }
  }
  box(g,m.mortar,0,3.607,-16.129,20.07,7.255,1.677);
  box(g,m.granite,0,7.238,-16.133,20.09,.114,1.839);
  tree(g,-7.568,-2.986,1,87);
  tree(g,7.917,-6.092,-1,90);
  // Chess set and four mushroom stools under the tree.
  const table=group(g,6.128,.095,-2.888);
  cyl(table,m.granite,0,.086,0,.306,.169,1,16);
  cyl(table,m.stone,0,.361,0,.214,.552,.764,12);
  cyl(table,m.stone,0,.691,0,.622,.114,1,28);
  sign(table,'checkers',0,.751,0,.571,.571).rotation.x=-pi/2;
  for(let i=0;i<9;i++)disc(table,i%2?0xe1d4bb:0x242226,((i*5)%8-4)*.062,.759,(i-4)*.062,.019,.015,1,9);
  contact(table,0,.002,0,.779,.779);
  obstacle(table,0,0,1.11,1.11);
  for(let i=0;i<4;i++){
    const x=Math.sin(.372+i*pi/2)*.996,z=Math.cos(.372+i*pi/2)*.996;
    cyl(table,m.granite,x,.194,z,.168,.388,.794);
    cyl(table,m.stone,x,.418,z,.212,.087,1,16);
    obstacle(table,x,z,.398,.398);
    contact(table,x,.002,z,.635,.635);
  }
  for(let i=0;i<7;i++){
    const x=-8.967+i*.524;
    pot(g,x,.095,-5.538+i%2*.334,.731+.95*a.rand());
  }
  obstacle(g,-7.391,-5.388,3.65,.861);
  const benchZ=-1.732;
  for(const x of [-8.493,-6.813]){
    box(g,m.granite,x,.287,benchZ,.239,.386,.433);
  }
  box(g,m.stone,-7.653,.535,benchZ,2.299,.13,.59);
  obstacle(g,-7.653,benchZ,2.299,.591);
  for(const x of [8.938,9.28]){
    pot(g,x,.095,-.663,1.395);obstacle(g,x,-.663,.453,.453);
  }
  // Entrance plinth, stepped threshold, and flanking single-storey wings.
  for(let j=0;j<4;j++){
    box(g,j%2?m.stone:m.granite,0,.179+.16*j,-10.492-.156*j,8.28-.21*j,.172,8.975-.312*j);
  }
  for(const s of sides){
    box(g,m.brick,s*3.757,2.336,-11.532,.377,3.378,6.7);
    box(g,m.brick,s*2.755,2.34,-8.504,1.967,3.338,.606);
    box(g,m.granite,s*2.776,1.105,-8.408,2.031,.882,.741);
  }
  box(g,m.wine,0,2.358,-13.852,7.656,3.629,.598);
  box(g,m.wine,0,3.731,-10.482,7.783,.244,6.934);
  sanctum(a,g);
  roof(a,g);
}

// Sloped bed, rolled tile ribs, round tile ends, carved rafters and ridges all
// use the same eave curve. Rising corners are real geometry from every angle.
function roof(a,g){
  const {m,mesh,cyl,tube,rod,egg,fruit,box,ring,lathe,rand}=a;
  const ridgeZ=-10.864;
  const point=(s,u,v,dh=0)=>[
    u*(4.914-.642*v),
    3.937+1.765*(.348*v+.652*v*v)+.126*u*u+(.468+.209*v)*u**6+dh,
    ridgeZ+s*(4.559+.19*u**4)*(1-v)
  ];
  const rows=(n,path)=>Array.from({length:n+1},(_,i)=>path(i/n));
  for(const s of sides){
    const p=[],idx=[],uv=[];
    for(let j=0;j<=15;j++)for(let i=0;i<=58;i++){
      const k=p.length/3;
      p.push(...point(s,i/29-1,j/15));uv.push(i/58,j/15);
      if(i&&j)idx.push(k-60,k-59,k,k-60,k,k-1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(s>0?idx:idx.reverse());geo.computeVertexNormals();
    mesh(g,geo,m.teal);
    const down=geo.clone();down.setIndex(Array.from(geo.index.array).reverse());down.computeVertexNormals();
    mesh(g,down,m.wine,0,-.073,0);
    for(let j=0;j<15;j++){
      const pts=rows(28,t=>point(s,2*t-1,j/15,.011));
      tube(g,j%3?m.glaze:m.teal,pts,.018,28,4);
    }
    for(let i=0;i<=58;i++){
      const u=i/29-1,pts=rows(11,t=>point(s,u,t,.027));
      tube(g,i%9?m.glaze:m.teal,pts,.066,11,6);
      if(s<0)continue;
      const [x,y,z]=pts[0];
      cyl(g,m.glaze,x,y,z+.013,.076,.103,1,10).rotation.x=pi/2;
      cyl(g,m.brass,x,y,z+.068,.052,.011,1,9).rotation.x=pi/2;
      egg(g,m.teal,x,y,z+.078,.031,.03,.015,6,4);
      if(i%2===0){
        rod(g,m.rust,point(s,u,.015,-.186),point(s,u,.32,-.174),.078,7);
        egg(g,m.gold,x,y-.196,z-.061,.036,.036,.038,6,4);
      }
    }
    for(const [dh,r,mat] of [[-.078,.092,m.rust],[-.15,.032,m.gold],[-.245,.061,m.wine]]){
      tube(g,mat,rows(32,t=>point(s,t*2-1,0,dh)),r,32,6);
    }
    for(const side of sides){
      const eave=rows(18,t=>point(s,side,t,.088));
      tube(g,m.rust,eave,.141,18,7);
      tube(g,m.brass,eave.map(v=>[v[0],v[1]+.119,v[2]]),.044,18,5);
      const p=eave[0];
      tube(g,m.rust,[p,[p[0]+side*.231,p[1]+.091,p[2]+s*.195],
        [p[0]+side*.43,p[1]+.374,p[2]+s*.273],[p[0]+side*.498,p[1]+.565,p[2]+s*.298]],.082,8,7);
      egg(g,m.gold,p[0]+side*.498,p[1]+.577,p[2]+s*.298,.083,.116,.083,8,5);
    }
  }
  const ridge=rows(48,t=>point(1,t*2-1,1,.157));
  tube(g,m.rust,ridge,.238,48,9);
  for(const dh of [.248,-.094]){
    tube(g,m.gold,ridge.map(p=>[p[0],p[1]+dh,p[2]+.175]),.042,48,5);
  }
  for(const s of sides){
    const base=point(1,s,1,.162);
    const arc=(x,y,z=0)=>[s*x,base[1]+y,ridgeZ+z];
    const fork=[base,arc(4.56,.184),arc(4.885,.543),arc(5.043,1.013)];
    tube(g,m.rust,fork,.139,12,7);
    tube(g,m.gold,fork.map(([x,y,z])=>[x,y,z+.128]),.041,12,5);
    tube(g,m.glaze,[arc(4.035,-.024),arc(4.379,-.025),arc(4.82,.139),arc(5.225,.495)],.093,12,6);
    for(const [x,y] of [[5.043,1.013],[5.225,.495]])egg(g,m.gold,...arc(x,y),.11,.154,.11,8,6);
    // Cut porcelain dragons with alternating glazed scales, horns and claws.
    const d=(x,y,z=.035)=>[s*x,5.84+y,ridgeZ+z];
    const body=[d(.72,1.078),d(1.13,.904),d(1.239,.468),d(1.698,.274),
      d(2.29,.758),d(2.69,.691),d(3.06,.464),d(3.585,.842),d(3.826,1.267)];
    tube(g,m.teal,body,.131,28,8);
    tube(g,m.gold,body.map(([x,y,z])=>[x,y-.054,z+.097]),.046,28,5);
    const coiled=new T.CatmullRomCurve3(body.map(p=>new T.Vector3(...p)));
    for(let j=0;j<30;j++){
      const p=coiled.getPointAt(j/30);
      fruit(g,[0x568260,0xba7032,0x2e7882][j%3],p.x,p.y+.029,p.z+.107,.086,.089,.04,7,4);
      rod(g,m.rust,[p.x,p.y+.074,p.z],[p.x+.089*s,p.y+.221+rand()*.109,p.z],.078,5,.085);
    }
    egg(g,m.glaze,...d(.768,1.061),.231,.188,.188,12,7);
    egg(g,m.gold,...d(.578,1.015,.112),.162,.089,.099,9,6);
    egg(g,m.rust,...d(.606,.917,.119),.159,.049,.077,9,5);
    egg(g,m.stone,...d(.743,1.123,.214),.062,.063,.041,8,5);
    egg(g,m.dark,...d(.726,1.128,.25),.027,.027,.017,7,4);
    for(const v of [-1,1]){
      const z=v*.119;
      tube(g,m.gold,[d(.781,1.181,z),d(.984,1.324,z),d(1.262,1.444,z),d(1.316,1.585,z)],.034,8,5);
      tube(g,m.brass,[d(.604,1.019,z),d(.44,.827,z),d(.497,.644,z),d(.711,.594,z)],.016,8,4);
    }
    for(const x of [1.351,2.571]){
      tube(g,m.gold,[d(x,.551),d(x-.087,.317,.251),d(x-.241,.243,.331)],.049,8,5);
      for(let j=-1;j<=1;j++)rod(g,m.gold,d(x-.241,.243,.331),d(x-.369,.133+j*.069,.356),.028,5,.09);
    }
  }
  lathe(g,m.teal,0,5.96,ridgeZ,[[.312,0],[.313,.129],[.186,.208],[.117,.49],[.183,.576],[.229,.622]],16);
  egg(g,m.rust,0,6.749,ridgeZ,.25,.245,.25,18,10);
  ring(g,m.gold,0,6.748,ridgeZ,.242,.026,24).rotation.x=pi/2;
  for(const s of [-1,0,1])rod(g,m.gold,[s*.08,6.899,ridgeZ],[s*.192,7.272-.124*Math.abs(s),ridgeZ],.093,6,.044);
}

function guardian(a,parent,side){
  const {m,group,box,cyl,egg,ring,rod,tube,contact}=a;
  const g=group(parent,side*2.782,.095,-5.855,side*.236);
  a.obstacle(g,0,0,.954,.955);contact(g,0,.002,0,1.382,1.382);
  for(const [y,w,h,mat] of [[.053,.943,.106,m.granite],[.143,.855,.091,m.stone],
    [.343,.745,.322,m.cement],[.536,.824,.067,m.stone],[.621,.921,.116,m.granite]]){
    box(g,mat,0,y,0,w,h,w);
  }
  ring(g,m.brass,0,.339,.378,.103,.019,14);
  // Seated lion, bent haunches, oversized pierced jaws and curled mane.
  egg(g,m.stone,0,1.076,-.066,.263,.409,.276,12,8).rotation.x=.316;
  for(const f of sides){
    egg(g,m.stone,f*.181,.904,-.198,.16,.213,.192);
    egg(g,m.cement,f*.168,.748,-.145,.134,.078,.229);
    const z=side===f?.29:.19;
    const h=side===f?.94:.764;
    rod(g,m.stone,[f*.165,1.26,.016],[f*.166,h,z],.127,9,.72);
    egg(g,m.stone,f*.166,h,z,.112,.087,.135);
    for(let j=-1;j<=1;j++)egg(g,m.stone,f*.166+j*.053,h-.019,z+.09,.037,.054,.064,7,5);
    if(side===f){
      egg(g,m.granite,f*.171,.792,z,.112,.112,.112,10,7);
      ring(g,m.stone,f*.171,.792,z,.105,.015,13).rotation.y=.586;
    }
  }
  tube(g,m.stone,[[.02,.894,-.251],[.118*side,1.044,-.381],[.186*side,1.221,-.379],
    [.223*side,1.257,-.254]],.061,9);
  egg(g,m.stone,0,1.454,.084,.316,.291,.263,15,10);
  for(let i=0;i<18;i++){
    const t=i*pi/9,x=Math.cos(t)*.304,y=1.455+Math.sin(t)*.289;
    egg(g,m.cement,x,y,.028,.093,.095,.114,8,5);
    ring(g,m.stone,x,y,.124,.048,.019,8,4);
  }
  for(const f of sides){
    egg(g,m.stone,f*.225,1.625,.017,.115,.157,.091).rotation.z=-f*.64;
    egg(g,m.granite,f*.119,1.504,.302,.081,.074,.064);
    egg(g,m.stone,f*.119,1.505,.342,.052,.053,.048);
    egg(g,m.dark,f*.118,1.51,.382,.024,.026,.017,8,5);
    egg(g,m.stone,f*.138,1.583,.296,.145,.049,.073).rotation.z=f*.39;
    egg(g,m.stone,f*.085,1.417,.355,.123,.075,.087);
    for(let j=0;j<3;j++)egg(g,m.stone,f*(.168+.03*j),1.356-j*.052,.284,.071,.081,.056,7,4);
  }
  egg(g,m.cement,0,1.459,.431,.079,.048,.046);
  egg(g,m.dark,0,1.312,.332,.159,.074,.057);
  egg(g,m.stone,0,1.247,.298,.179,.068,.12);
  for(const f of sides)rod(g,m.stone,[f*.086,1.368,.383],[f*.089,1.299,.391],.022,7,.22);
  tube(g,m.rust,[[-.263,1.231,.051],[-.163,1.159,.226],[0,1.137,.276],[.165,1.159,.226],[.263,1.234,.054]],.031,12);
  egg(g,m.brass,0,1.089,.269,.047,.067,.051);
}

// Worn vermilion lacquer. Reuse the same porous and runoff fields as the
// neighbouring walls. The exposed primer is chalkier than intact lacquer.
function wornLacquer(ctx) {
  const base=ctx.surfaces.wall('plaster',0xc03b23),coat=base.clone();
  coat.defines={...base.defines,AGE_DEPTH:'0.0018',AGE_STAIN:'0.72'};
  coat.roughness=.414;
  coat.metalness=.036;
  coat.customProgramCacheKey=()=> 'shrine-lacquer';
  coat.onBeforeCompile=(shader,renderer)=>{
    base.onBeforeCompile(shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',`
    {
      vec3 wpCoat=cameraPosition-vViewPosition*mat3(viewMatrix);
      vec2 pCoat=vec2(wpCoat.x+.819*wpCoat.z,wpCoat.y);
      vec3 flake=texture2D(ageTexture,pCoat*.756).rgb;
      vec3 scratch=texture2D(ageTexture,pCoat.yx*2.818).rgb;
      float footWear=1.-smoothstep(1.08,1.849,wpCoat.y);
      float ageCoat=flake.b*.69+scratch.b*.23+.39*(scratch.r-.5)+flake.g*.23+.114*footWear;
      float undercoat=smoothstep(.782,.842,ageCoat);
      float wood=smoothstep(.856,.883,ageCoat);
      vec3 wear=mix(vec3(.341,.158,.077),vec3(.073,.035,.018),wood);
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.08-.343*flake.g-.18*footWear),
                           wear*(.58+.82*scratch.r),undercoat);
      roughnessFactor=mix(roughnessFactor,.854,undercoat);
    }
    #include <lights_physical_fragment>`);
  };
  return coat;
}

function sanctum(a,g){
  const {m,group,sign,paint,lathe,rod,tube,cyl,egg,ring,box,fruit,light,pot}=a;
  const lacquered=wornLacquer(a.ctx);
  const paper=paint(512,304,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#701103');grad.addColorStop(.24,'#de3111');
    grad.addColorStop(.54,'#ff5824');grad.addColorStop(.81,'#cb270c');grad.addColorStop(1,'#6b0e04');
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    for(let k=0;k<30;k++){
      const x=k*w/30;
      c.fillStyle='#68160873';c.fillRect(x,0,2.4,h);
      c.fillStyle='#ffc66b3d';c.fillRect(x+2.5,0,2,h);
    }
    for(const y of [27,36,260,269]){
      c.fillStyle='#edac51';c.fillRect(0,y,w,4);
    }
    c.textAlign='center';c.textBaseline='middle';c.font='bold 53px "BiauKai","Kaiti TC","PingFang TC",serif';
    for(let i=0;i<4;i++){
      [...(i%2?'合境平安':'福德正神')].forEach((ch,j)=>{
        const x=i*128;
        c.fillStyle='#572114';c.fillText(ch,x+2,73+53*j,49);
        c.fillStyle='#ffd76d';c.fillText(ch,x,71+53*j,49);
        if(i===0)c.fillText(ch,512,71+53*j,49);
      });
    }
  });
  const lacquer=new T.MeshStandardMaterial({map:paper,emissiveMap:paper,emissive:0xffffff,
    emissiveIntensity:1.42,roughness:.466,color:0xcbb69e});
  function lantern(x,y,z,scale,dist){
    const hang=group(g,x,y,z);
    rod(hang,m.iron,[0,.213*scale,0],[0,dist,0],.009,5);
    const lamp=group(hang,0,0,0,.011);
    lamp.scale.setScalar(scale);
    lathe(lamp,lacquer,0,0,0,[[.087,-.211],[.161,-.179],[.211,-.113],[.229,-.039],
      [.229,.039],[.212,.108],[.17,.173],[.09,.211]],20);
    for(const s of sides){
      cyl(lamp,m.brass,0,s*.219,0,.099,.035,1,14);
      cyl(lamp,m.wine,0,s*.242,0,.076,.025,1,14);
    }
    cyl(lamp,m.gold,0,-.293,0,.023,.083);
    cyl(lamp,m.red,0,-.394,0,.048,.154,.482,10);
    cyl(lamp,m.gold,0,-.342,0,.034,.017);
  }
  const pair=[-3.465,-1.747,1.747,3.465];
  for(const x of pair){
    cyl(g,m.stone,x,.912,-7.273,.263,.356,1,10);
    cyl(g,m.granite,x,1.108,-7.273,.23,.093,1,14);
    cyl(g,lacquered,x,2.236,-7.273,.174,2.36,.945,24);
    for(const y of [1.166,1.241,3.049,3.131,3.259])cyl(g,m.gold,x,y,-7.273,.181,.031,1,18);
    box(g,m.wine,x,3.31,-7.273,.472,.162,.493);
    for(let j=0;j<3;j++){
      box(g,j===1?m.teal:lacquered,x,3.42+j*.136,-7.273,.654+j*.29,.132,.612+j*.204);
      box(g,m.gold,x,3.478+j*.136,-7.273,.656+j*.29,.023,.615+j*.204);
    }
    for(const s of sides){
      rod(g,m.rust,[x,2.997,-7.273],[x+s*.649,3.541,-7.233],.079,8,1.29);
      egg(g,m.teal,x+s*.404,3.321,-7.17,.131,.139,.075);
      egg(g,m.gold,x+s*.404,3.321,-7.096,.081,.081,.031);
    }
  }
  box(g,lacquered,0,3.572,-6.956,8.226,.472,.532);
  sign(g,'fret',0,3.596,-6.677,8.19,.435,1);
  box(g,m.wine,0,3.447,-6.622,2.827,.791,.157);
  sign(g,'shrine',0,3.433,-6.531,2.755,.715,1);
  for(const side of sides){
    box(g,m.wine,side*1.747,2.12,-7.083,.314,2.17,.077);
    sign(g,'couplet'+(side>0?1:0),side*1.747,2.12,-7.037,.291,2.099,1);
    for(const x of [2.019,3.501])box(g,m.stone,x*side,2.182,-8.144,.138,3.02,.168);
    sign(g,'fret',side*2.765,1.784,-8.181,1.343,.274,1);
    box(g,m.wine,side*2.761,2.572,-8.057,1.255,1.159,.123);
    ring(g,m.gold,side*2.761,2.572,-7.961,.472,.048,22,5);
    ring(g,m.teal,side*2.761,2.572,-7.933,.394,.035,22,5);
    for(let j=0;j<8;j++){
      const t=j*pi*.25;
      egg(g,j%2?m.glaze:m.brass,side*2.761+.225*Math.sin(t),2.572+.225*Math.cos(t),-7.904,.072,.142,.046,8,5).rotation.z=-t;
    }
    egg(g,m.gold,side*2.761,2.572,-7.905,.105,.105,.065);
    guardian(a,g,side);
    lantern(side*2.633,2.761,-6.584,1.54,.63);
    light(g,side*2.633,2.61,-6.461,0xff7639,3.19,4.262,'door');
    pot(g,side*3.528,.749,-7.824,1.512);
    for(const x of [1.39,1.543]){
      box(g,lacquered,x*side,2.169,-9.268,.147,2.879,2.021);
      for(let j=0;j<5;j++)cyl(g,m.gold,x*side,1.213+j*.444,-8.245,.035,.08,1,8).rotation.x=pi/2;
    }
    // Suspended rows flank the approach, with real fixings at both ends.
    const anchor=side*5.206;
    cyl(g,m.iron,anchor,2.076,-.837,.046,3.961,1,8);
    cyl(g,m.granite,anchor,.338,-.837,.164,.49,1,8);
    egg(g,m.brass,anchor,4.111,-.837,.086,.12,.086);
    a.obstacle(g,anchor,-.837,.326,.326);
    const cable=t=>[anchor-side*1.112*t,4.014-.354*Math.sin(t*pi)-.168*t,-.837-5.767*t];
    tube(g,m.iron,Array.from({length:13},(_,j)=>cable(j/12)),.012,16,5);
    for(let j=0;j<7;j++){
      const [x,y,z]=cable((j+.56)/7.36);
      lantern(x,y-.283,z,.725,.284);
      if(j===1||j===5)light(g,x,y-.48,z,0xff713e,1.44,3.62);
    }
    // Stepped votive stands glow on either side of the altar.
    for(const x of [1.032,1.295]){
      cyl(g,m.brass,side*x,1.482,-9.664,.121,1.462,.749,10);
      for(let j=0;j<5;j++){
        const y=1.721+j*.157;
        cyl(g,m.wine,side*x,y,-9.664,.128,.049,1,10);
        cyl(g,m.wick,side*x,y+.072,-9.664,.1,.096,.876,12);
        cyl(g,m.gold,side*x,y+.118,-9.664,.118,.019,1,10);
      }
    }
  }
  // Raised table, seated earth god and gilded aureole.
  box(g,m.wine,0,1.172,-10.428,3.185,.889,1.255);
  box(g,m.wood,0,1.652,-10.428,3.278,.112,1.376);
  box(g,m.wine,0,2.412,-11.064,3.734,2.829,.33);
  sign(g,'altar',0,3.073,-10.884,3.371,1.126,1);
  box(g,m.brass,0,1.737,-10.209,1.196,.128,.869);
  ring(g,m.gold,0,2.417,-10.661,.618,.062,36,6);
  for(let j=0;j<=17;j++){
    const t=(j/17-.5)*4.027;
    const q=r=>[r*Math.sin(t),2.417+r*Math.cos(t),-10.687];
    rod(g,m.brass,q(.566),q(.799+(j%2)*.098),.048,6,.098);
  }
  egg(g,m.red,0,2.034,-10.224,.383,.404,.277,16,9);
  for(const f of sides){
    egg(g,m.gold,f*.218,1.916,-10.078,.25,.193,.311,12,8);
    egg(g,m.wine,f*.258,1.759,-9.902,.115,.112,.208);
    tube(g,m.rust,[[f*.212,2.301,-10.222],[f*.397,2.171,-10.133],[f*.279,2.046,-9.923]],.12,10,8);
    egg(g,m.gold,f*.268,2.093,-9.902,.088,.101,.087);
    tube(g,m.gold,[[0,2.079,-9.938],[f*.082,2.212,-9.977],[f*.149,2.361,-10.039]],.027);
    egg(g,m.brass,f*.171,2.491,-10.152,.043,.069,.044);
    egg(g,m.dark,f*.063,2.487,-9.999,.025,.011,.016,8,4);
    egg(g,m.stone,f*.071,2.531,-10.009,.067,.017,.025,9,5).rotation.z=f*.22;
    egg(g,m.stone,f*.047,2.403,-9.976,.071,.026,.038).rotation.z=-f*.26;
  }
  egg(g,m.brass,0,2.482,-10.167,.171,.195,.174,14,10);
  egg(g,m.brass,0,2.44,-9.981,.034,.046,.032,9,5);
  for(let j=-4;j<=4;j++){
    const x=j*.021;
    tube(g,m.stone,[[x,2.372,-10.009],[x*.977,2.242,-9.974],[x*.36-.026,2.126+Math.abs(x),-9.925]],.022,6);
  }
  cyl(g,m.gold,0,2.646,-10.167,.207,.076,.986,16);
  egg(g,m.rust,0,2.695,-10.167,.172,.113,.166,12,7);
  egg(g,m.gold,0,2.798,-10.167,.054,.074,.054);
  egg(g,m.glaze,0,2.642,-9.971,.038,.042,.026);
  rod(g,m.brass,[.294,1.756,-9.852],[.349,2.495,-9.878],.021,8);
  egg(g,m.gold,.349,2.505,-9.878,.048,.057,.048);
  light(g,0,2.769,-9.356,0xffbd69,5.39,4.47);
  // Offerings are placed at the edge of the porch, behind the censer.
  box(g,m.wine,0,1.128,-8.234,2.44,.771,.587);
  box(g,m.brass,0,1.558,-8.234,2.571,.112,.69);
  sign(g,'fret',0,1.184,-7.923,2.303,.428,1);
  for(const f of sides){
    cyl(g,m.stone,.758*f,1.636,-8.227,.15,.049,1.212);
    for(let j=0;j<5;j++)fruit(g,0xe5922e,.758*f+.103*Math.sin(j*pi*.4),1.715,
      -8.227+.103*Math.cos(j*pi*.4),.061,.061,.061,8,5);
    fruit(g,0xe68a2d,.758*f,1.798,-8.227,.068,.067,.068,9,5);
    cyl(g,m.wine,.989*f,1.793,-8.258,.041,.359,1,10);
    egg(g,m.wick,.989*f,2.006,-8.258,.029,.063,.029);
  }
  // Leave the front foot behind the top stair's nosing. The upper landing
  // starts at z=-6.941, with a surface elevation of 0.745 m.
  const burner=group(g,0,.823,-7.44);
  const bronze=a.ctx.surfaces.wall('metal',0x926236);
  cyl(burner,m.granite,0,-.057,0,.485,.064,1,8);
  cyl(burner,m.stone,0,-.018,0,.459,.038,1,8);
  a.contact(burner,0,.001,0,.939,.939);
  lathe(burner,bronze,0,0,0,[[.001,.21],[.208,.213],[.321,.258],[.397,.389],
    [.421,.532],[.38,.652],[.432,.692],[.441,.731],[.354,.741],[.324,.579]],24);
  for(let j=0;j<3;j++){
    const t=j*2*pi/3;
    const x=.311*Math.sin(t),z=.311*Math.cos(t);
    cyl(burner,bronze,x,.022,z,.083,.049,.946,8);
    cyl(burner,m.brass,x,.048,z,.074,.022,.921,9);
    rod(burner,bronze,[x,.024,z],
      [.221*Math.sin(t),.324,.221*Math.cos(t)],.061,8,1.625);
  }
  for(let i=0;i<17;i++){
    const t=(i-8)*.173;
    egg(burner,m.brass,.426*Math.sin(t),.463,.426*Math.cos(t),.021,.025,.021,7,4);
  }
  ring(burner,m.brass,0,.463,.437,.079,.014,18,6);
  egg(burner,bronze,0,.463,.433,.075,.074,.017,14,7);
  for(let j=0;j<6;j++){
    const t=j*pi/3;
    egg(burner,m.gold,.039*Math.sin(t),.463+.039*Math.cos(t),.451,.012,.027,.009,7,4).rotation.z=-t;
  }
  for(const y of [.364,.547,.702])ring(burner,m.gold,0,y,0,.412,.023,26,5).rotation.x=pi/2;
  for(const f of sides)tube(burner,m.gold,[[.374*f,.449,0],[.551*f,.605,0],[.515*f,.817,0],
    [.58*f,.871,0],[.611*f,.824,0]],.037,14,6);
  cyl(burner,m.cement,0,.652,0,.338,.057,1,16);
  for(let i=0;i<16;i++){
    const p=[.176*(a.rand()-.5),.662,.169*(a.rand()-.5)],end=[p[0]*1.74,.801+a.rand()*.275,p[2]*1.63];
    rod(burner,i%2?m.red:m.wood,p,end,.006,5);
    if(i%3===1)egg(burner,m.wick,...end,.008,.01,.008,5,3);
  }
  light(g,0,2.817,-7.472,0xffbc6b,4.024,4.367);
}
