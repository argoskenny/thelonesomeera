// Tower envelope and armour, built in local metres / 20. Each flared bay has
// two structural leaves per face. The same forged leaves become the vambraces,
// greaves, pectoral armour, shoulder wings and dorsal flight brakes.
import {iron,black,steel,silver,bronze,gold,jade,ocean,glass,flux,white,red,ice,yellow} from './spire-metal.js'
const {PI,sin,cos}=Math, Q=PI/2, sides=[-1,1]
export function curtain(f,w,W,h,s,stories=8,ruyi=true){
 const r=w*.5, b=-h*.5,t=-b,flare=(W-w)*s, d=(W-w)
 const x0=-r+Math.min(flare,0),x1=r+Math.max(flare,0)
 f.face([[-r,b,0],[r,b,0],[x1,t,d],[x0,t,d]],glass,15,stories)
 f.face([[r,b,-.07],[-r,b,-.07],[x0,t,d-.07],[x1,t,d-.07]],iron)
 f.box(0,b+.042,-.04,w,.09,.12,black)
 f.box(flare*.5,t-.058,d-.03,W,.09,.145,ocean)
 f.box(flare*.5,t-.025,d+.02,W,.03,.09,silver)
 f.box(flare*.5,t-.105,d+.031,W*.965,.014,.025,ice)
 for(const j of [0,.20,.40,.60,.80,1]){
  const a=s*(j*w-r),c=s*(W*j-r)
  f.rod([a,b,0],[c,t,d],j===1?.029:.009,j===1?bronze:steel,4)
 }
 for(let k=1;k<stories;k++){
  let p=k/stories
  f.box(flare*.5*p,b+h*p,d*p+.005,w*(1-p)+W*p,.011,.026,k%2?ocean:steel)
 }
 if(!ruyi)return
 // Steel outrigger loads transfer into a second frame behind the curtain wall.
 // Only the reinforced end bays carry an external diagonal.
 const post=(u,v,offset)=>[s*((w+v*d)*u-r),b+h*v,d*v+offset]
 const m=post(.754,.49,.029)
 for(const v of [.078,.902]){
  f.rod(post(.977,v,.045),m,.026,steel,5)
  f.rod(post(.932,v,.057),post(.719,.49,.046),.011,iron,4)
  f.rod(post(.012,v,.019),post(.27,.49,.021),.013,iron,4)
 }
 f.box(...m,.141,.184,.086,iron,.024)
 f.box(m[0],m[1],m[2]+.049,.071,.122,.025,silver)
 for(let j=0;j<4;j++){
  const p=post(.953,.142+j*.224,.06)
  f.box(...p,.101,.123,.102,iron,.013)
  f.box(p[0],p[1],p[2]+.051,.054,.049,.024,steel)
 }
 for(let j=0;j<8;j++)f.box(flare*.5+W*(.083*j-.29),t-.063,d+.071,.052,.069,.077,j%3?steel:bronze)
 // Each service lip has an inset cover, fasteners and a channeled rail.
 f.box(flare*.5,t-.121,d-.002,W*.957,.065,.068,black)
 f.box(flare*.5,t-.115,d+.033,W*.451,.018,.012,ice)
 for(let j=0;j<4;j++){
  let x=s*(.326+j*.314-r)
  f.box(x,t-.072,d+.064,.079,.131,.08,iron,.011)
  f.box(x,t-.069,d+.11,.041,.056,.014,steel)
  f.box(x,t-.056,d+.118,.023,.015,.008,j===3?yellow:gold)
 }
 for(const j of sides){
  f.rod([j*(r-.055),b,0],[j*(r-.055)+(j===s?flare:0),t,d],.021,iron,5)
 }
 f.box(0,b+.069,.028,w-.062,.084,.068,iron)
 f.box(0,b+.069,.064,w-.22,.032,.013,steel)
 f.box(s*.376,b+.069,.076,.186,.017,.012,yellow)
 // Finial and hooked bronze scrolls on the outer four corner ribs
 f.rod([s*r,b,.014],[s*(W-r+.09),t+.07,d+.098],.024,bronze,6,.063)
 f.rod([s*(W-r+.066),t-.027,d+.065],[s*(W-r+.115),t+.15,d+.133],.055,silver,5,.008)
 f.local(-s*r,t-.10,d+.062,Q,0,0,()=>{
  f.tube(s*.109,.009,-.014,.097,.046,gold,12,.097,.064)
  f.tube(s*.109,.014,-.014,.051,.04,ocean,10)
 })
 f.rod([s*(.032-r),t+.077,d+.068],[s*(.237-r),t-.16,d+.068],.033,bronze,5)
 f.rod([s*(.237-r),t-.16,d+.068],[s*(.05-r),t-.255,d+.068],.03,gold,5,.005)
}
// These inset skids lie beneath the windows in building form. As the trusses
// extend they rotate out of the elevator shaft onto the arms and legs.
export function skid(f,s,forearm){
 const w=forearm?.486:.555
 const plate=(pts,z,d,col,b,edge)=>f.foil(pts.map(([x,y])=>[s*x*w,y]),z,d,col,b,edge)
 plate([[-.94,.794],[-.451,.52],[-.272,-.54],[-.701,-.928],[-1.096,-.192]],.172,.25,iron,.086,silver)
 plate([[-.858,.648],[-.546,.414],[-.417,-.478],[-.632,-.718],[-.779,-.315]],.193,.103,jade,.122,steel)
 plate([[-.974,.563],[-.644,.305],[-.543,-.306],[-.702,-.5]],.213,.089,black,.069,bronze)
 f.rod([-s*.803*w,.322,.225],[-s*.662*w,-.287,.225],.024,flux,5)
 plate([[-.774,.832],[.963,.756],[.616,.431],[-.398,.296]],.108,.214,iron,.093,silver)
 plate([[.661,.729],[.94,.714],[.471,-.232],[.004,-.493]],.138,.163,ocean,.052,steel)
 f.rod([s*w*.75,.567,.163],[s*w*.31,-.095,.163],.018,bronze,5)
 for(let k=0;k<5;k++){
  const x=(-.349+.196*k)*w*s
  f.rod([x,.463+.022*k,.134],[x+.056*s,.641,.134],.026,steel,4)
 }
 // Load-bearing lateral booms and bifurcated valve block with hoses
 // follow the skew of each sliding panel. Fill only the forward half.
 const z=forearm?.158:.252
 f.foil([[.097*s,.403],[.407*s,.533],[.536*s,.137],[.184*s,-.628],[-.134*s,-.677]],z,.172,ocean,.089,steel)
 for(let j=0;j<3;j++){
  const x=s*(.169+j*.096)
  ram(f,[x,.327,z+.04],[x-s*.239,-.484+j*.044,z+.029],.029)
 }
 f.rod([s*.429,.303,z+.067],[s*.253,-.227,z+.055],.034,bronze,6)
 for(let j=0;j<2;j++)hose(f,[[s*(.303+j*.083),-.187,z+.029],[s*(.137+j*.059),-.563,z+.034],[-s*.088,-.717-j*.069,z+.027],[-s*.286,-.651-j*.074,z-.044]],.032,j?steel:black)
 f.hub(s*.306,.397,z+.034,.113,iron,8)
 f.foil([[s*.113,-.497],[s*.439,-.306],[s*.39,-.754],[s*.24,-.835],[s*.024,-.636]],z+.023,.186,iron,.071,silver)
 for(let j=0;j<4;j++)f.box(s*(.182+.047*j),-.631+j*.024,z+.046,.028,.172,.061,steel)
 f.hub(-s*w*.662,.55,.204,.146,silver,8)
 f.hub(-s*w*.666,-.517,.189,.092,bronze,6)
}
export function coin(f,r=.58){
 f.local(0,0,0,Q,0,0,()=>{
  f.tube(0,0,0,r,.09,bronze,32,r*.93,r*.67)
  f.tube(0,.055,0,r*.93,.025,gold,32,r*.92,r*.86)
  f.tube(0,.07,0,r*.76,.019,gold,32,r*.76,r*.7)
  // Radial bearings inset into the four ancient medallions. The outer
  // race is slotted and the central square still reads clearly at distance.
  f.tube(0,-.039,0,r*1.18,.129,iron,40,r*1.151,r*.901)
  f.tube(0,.047,0,r*1.134,.049,steel,40,r*1.094,r*1.055)
  f.tube(0,.092,0,r*.821,.057,black,32,r*.801,r*.754)
  for(let j=0;j<28;j++)f.local(0,0,0,0,j*PI/14,0,()=>{
   const lock=j%7===0
   f.box(0,.093,r*1.032,lock?.136:.069,lock?.159:.08,lock?.254:.131,lock?steel:j%2?iron:bronze)
   f.tube(0,lock?.184:.144,r*1.023,lock?.037:.017,.032,lock?black:silver,6)
   if(lock){
    f.box(0,.138,r*.814,.097,.098,.142,iron,.021)
    f.box(0,.188,r*.814,.054,.022,.091,silver)
   }
  })
  for(let i=0;i<4;i++)f.local(0,0,0,0,i*Q,0,()=>{
   f.box(0,.018,r*.473,r*1.11,.102,r*.24,bronze)
   f.box(0,.078,r*.428,r*.83,.057,r*.077,gold)
   f.box(r*.52,.067,r*.517,r*.139,.063,r*.15,gold)
   f.box(0,.082,r*.548,r*.34,.015,.028,ice)
  })
 })
}
function wires(f,a,b,s,c=gold){
 f.rod(a,b,s,silver)
 const k=a.map((v,i)=>v*.42+b[i]*.58)
 f.rod(a,k,s*1.55,iron)
 f.rod(a.map((v,i)=>v*.47+b[i]*.53),k,s*1.7,c)
}
export function shoe(f,s){
 f.box(0,-.31,.23,1.21,.34,1.94,[iron,steel],.22,.97)
 f.box(0,-.127,.17,1.08,.29,1.71,[ocean,steel],.19,.91)
 f.rod([-.5,0,0],[.5,0,0],.35,iron,12)
 f.local(s*.52,0,0,0,s*Q,0,()=>f.hub(0,0,0,.31,silver,8))
 for(let j=0;j<5;j++){
  f.box(0,-.41,.95-j*.36,1.29,.124,.208,black,.04)
  for(const i of sides)f.box(i*.622,-.29,.95-j*.36,.04,.077,.092,steel)
 }
 for(const i of sides){
  f.box(i*.36,-.09,.728,.55,.45,.78,[jade,steel],.08,.83,0,-.095)
  f.box(i*.36,-.153,1.116,.34,.053,.02,ice)
  f.box(i*.36,-.245,1.146,.44,.04,.025,gold)
  f.box(i*.319,.024,.83,.547,.341,.692,[iron,steel],.082,.842,0,-.178)
  for(let j=0;j<4;j++){
   const x=i*(.141+.104*j)
   f.rod([x,.181,.716],[x,.009,1.191],.031,steel,5)
   f.box(x,-.087,1.173,.061,.107,.057,j===3?bronze:steel,.013)
  }
  ram(f,[i*.507,-.147,-.633],[i*.563,.237,.116],.056)
  f.local(.608*i,-.008,-.538,0,i*Q,0,()=>{
   f.foil([[-.274,-.285],[-.188,.225],[.191,.181],[.282,-.168],[.167,-.314]],.142,.299,iron,.062,steel)
   f.hub(0,-.052,.145,.132,steel,8)
  })
  wires(f,[i*.24,-.07,.37],[i*.26,.171,-.09],.063)
 }
}
export function leg(f,s,lower){
 const len=lower?2.23:2.12
 f.rod([0,-.1,0],[0,-len,0],lower?.414:.498,iron,10,.317)
 f.rod([-.57,0,0],[.57,0,0],.377,black,16)
 f.local(s*.556,0,0,0,s*Q,0,()=>f.hub(0,0,0,.365,gold,10))
 for(const i of sides){
  f.rod([i*.325,-.38,-.29],[i*.237,-len+.22,-.23],.084,steel)
  f.rod([i*.319,-.56,-.29],[i*.29,-.931,-.266],.136,bronze)
  wires(f,[i*.375,-.264,.201],[i*.252,-len+.27,.25],.09)
 }
 for(let j=0;j<8;j++)f.tube(0,-.465-j*.161,0,.435-j*.009,.06,j===2?gold:steel,10)
 const P=(pts,...args)=>f.foil(pts.map(([x,y])=>[x*s,y]),...args)
 if(lower){
  // Hinged knee protector and a broad cross-pin carried by both clevises.
  f.rod([-.676,0,0],[.676,0,0],.303,iron,16)
  for(const side of sides){
   f.local(side*.624,0,0,0,Q*side,0,()=>{
    f.hub(0,0,.076,.283,steel,10)
    for(let j=0;j<7;j++){
     const a=(j-3)*.386
     f.rod([.31*sin(a),.31*cos(a),.082],[.377*sin(a),.377*cos(a),.082],.041,iron,5)
    }
   })
   ram(f,[.389*side,.043,.698],[.47*side,-1.419,.642],.066)
   hose(f,[[.421*side,-.318,.72],[.546*side,-.564,.667],[.554*side,-.916,.587],[.511*side,-1.387,.609]],.043,black,bronze)
  }
  P([[-.462,.124],[-.313,.425],[.32,.407],[.52,.054],[.258,-.49],[-.297,-.478]],.86,.553,iron,.114,steel)
  f.local(0,.151,.84,-.303,0,0,()=>{
   P([[-.348,-.146],[-.266,.241],[.223,.291],[.416,-.116],[.271,-.216]],.153,.214,jade,.094,silver)
   studs(f,-.203,.176,.156,.138,4,.023)
   f.box(-s*.103,.022,.159,.294,.05,.019,black)
   f.box(s*.196,.022,.172,.129,.031,.035,bronze)
  })
  P([[-.317,-.19],[.313,-.151],[.245,-.747],[.04,-1.396],[-.172,-1.181]],.864,.291,ocean,.062,steel)
  P([[-.179,-.292],[.164,-.293],[.141,-.61],[.041,-1.133],[-.11,-.776]],.897,.074,black,.065,bronze)
  for(let j=0;j<7;j++)f.box(0,-.351-.081*j,.919,.262-.018*j,.043,.069,j===1?silver:steel)
  f.local(-s*.544,-1.119,-.13,0,-s*Q,s*.106,()=>{
   f.foil([[-.375,-.424],[-.355,.569],[.169,.547],[.349,.283],[.285,-.491],[-.12,-.531]],.123,.214,iron,.054,steel)
   f.foil([[-.279,-.263],[-.286,.432],[.073,.466],[.243,.112],[.165,-.421]],.158,.129,ocean,.062,silver)
   for(let j=0;j<3;j++)ram(f,[-.196+j*.117,.371,.198],[-.178+j*.11,-.37,.184],.037)
   f.hub(-.033,.471,.154,.113,steel,6)
  })
  f.box(0,-1.679,.514,.884,.394,.427,iron,.121,.83)
  f.box(0,-1.677,.748,.573,.121,.083,steel,.036)
  for(let j=0;j<4;j++)f.box(-.194+.131*j,-1.677,.807,.063,.079,.069,black)
 }else{
  P([[-.505,-.211],[-.372,-.064],[.498,-.112],[.48,-.577],[-.128,-1.697],[-.334,-1.497]],.724,.319,ocean,.078,steel)
  P([[-.409,-.487],[.378,-.29],[.291,-.579],[-.151,-1.498],[-.302,-1.167]],.786,.095,iron,.051,silver)
  for(let j=0;j<3;j++){
   const x=s*(-.308+.129*j)
   ram(f,[x,-.555+j*.028,.812],[x+s*.097,-1.485+j*.202,.775],.045)
  }
  f.rod([s*.497,-.446,.737],[s*.037,-1.48,.721],.078,steel,6)
  hose(f,[[s*.319,-.747,.871],[s*.421,-.41,.873],[s*.532,-.284,.783],[s*.536,-.128,.46]],.041,black)
  f.hub(s*.227,-.411,.824,.128,steel,8)
 }
 for(let j=0;j<2;j++){
  const x=s*(.428+j*.126)
  ram(f,[x,-.412,-.579],[x*.82,-len+.246,-.561],.061)
  hose(f,[[x,-.432,-.524],[x,-.627,-.749],[x*.93,-1.123,-.81],[x*.82,-len+.323,-.626]],.039,j?black:steel)
 }
}
export function waist(f){
 f.box(0,.033,0,1.96,.758,1.284,[iron,steel],.26,.86)
 f.box(0,.133,0,2.07,.186,1.316,[ocean,gold],.291)
 f.foil([[-.622,.266],[.622,.266],[.294,-.467],[0,-.651],[-.294,-.467]],.723,.301,jade,.09,gold)
 f.hub(0,.032,.758,.24,gold,8)
 f.tube(0,.926,0,.621,1.52,black,12)
 for(let i=0;i<6;i++){
  let y=.467+i*.217
  f.tube(0,y,0,.692+i*.017,.112,i===1?gold:steel,12,.743+i*.019)
  for(const s of sides){
   f.rod([s*.51,y+.041,.777],[s*.425,y-.104,.866],.045,iron,6)
   f.rod([s*.56,y+.056,.802],[s*.44,y-.106,.884],.018,silver,6)
   f.box(s*.162,y-.041,.824,.266,.048,.067,black)
   f.box(s*.162,y-.038,.864,.222,.018,.019,steel)
  }
  f.foil([[-.62,y+.12],[.62,y+.12],[.266,y-.146],[-.266,y-.146]],.805,.19,i%2?jade:ocean,.07)
 }
 for(const s of sides){
  // Staggered abdominal service covers frame the belly ram.
  for(let j=0;j<3;j++){
   const x=s*(.49+j*.123)
   hose(f,[[x,.404,.722],[x+s*.097,.771,.83],[x+s*.138,1.121,.883],[x+s*.148,1.38,.783],[x+s*.111,1.601,.503]],.058,j===2?bronze:black)
  }
  f.local(s*.812,-.054,.671,-.144,s*.259,s*.188,()=>{
   f.foil([[-.351,.483],[.312,.486],[.411,.127],[.286,-.591],[-.178,-.736],[-.348,-.117]],.242,.292,iron,.078,steel)
   f.foil([[-.312,.396],[.266,.384],[.28,.053],[-.201,-.362]],.307,.127,jade,.085,silver)
   f.hub(.075*s,.208,.314,.133,steel,8)
   for(let j=0;j<4;j++)f.box(-.089+.073*j,-.396,.286,.043,.202,.084,steel)
  })
  wires(f,[s*.765,.2,.369],[s*.897,1.76,.017],.114)
  f.rod([s*.738,.21,-.392],[s*.821,1.559,-.325],.144,steel)
 }
}
export function breast(f){
 f.box(0,.012,-.1,1.86,2.054,1.642,[iron,steel],.33,1.27)
 f.box(0,.36,-.25,2.367,.94,1.594,[ocean,steel],.278,1.09)
 f.box(0,.13,-.147,2.392,1.336,1.68,[jade,steel],.26)
 f.tube(0,.97,0,.464,1.22,iron,12)
 for(let j=0;j<5;j++)f.tube(0,1.055+j*.12,0,.501,.049,j%2?bronze:steel,12)
 for(const s of sides){
  for(let j=0;j<3;j++){
   const x=s*(.259+j*.077)
   hose(f,[[x,1.316,.157],[x+s*.066,1.161,.457],[x+s*.119,1.083,.683],[x+s*.227,.779,.791]],.039,j===1?steel:black)
  }
  ram(f,[s*.571,.916,.617],[s*.396,1.427,.157],.064)
 }
 f.foil([[-1.298,.741],[-.857,-.404],[0,-1.09],[.857,-.404],[1.298,.741]],.824,.43,ocean,.065,silver)
 for(const s of sides){
  const P=(pts,...args)=>f.foil(pts.map(([x,y])=>[x*s,y]),...args)
  P([[.387,.351],[1.302,.835],[1.294,.068],[.74,-.561]],.947,.414,iron,.053,gold)
  P([[.432,.53],[1.302,.921],[1.181,.36],[.61,.078]],1.005,.235,jade,.058,silver)
  P([[.136,.889],[1.131,1.027],[.569,.67],[.063,.539]],1.017,.296,iron,.113,steel)
  f.rod([s*.146,.675,1.041],[s*.731,.884,1.041],.026,bronze,5)
  f.hub(s*.866,.877,1.029,.08,silver,5)
  for(let j=0;j<4;j++){
   const x=s*(.21+j*.113)
   f.rod([x,.736+j*.04,1.064],[x,.824+j*.029,1.064],.016,silver,4)
  }
  for(let j=0;j<3;j++){
   const u=.665+j*.167,v=.207+j*.092
   f.rod([s*u,v,1.027],[s*(u+.132),v+.073,1.027],.018,j===0?white:ice,5)
  }
  for(let j=0;j<4;j++){
   const x=s*(1.05+.075*j)
   wires(f,[x,.948,.659],[x,.558,1.014-j*.048],.036,steel)
  }
  for(let j=0;j<2;j++){
   const path=[[s*.43,-.4,1.01],[s*.665,-.7,.94],[s*.914,-.587,.86],[s*1.05,-.19,.77]]
   for(let i=1;i<path.length;i++)
    f.rod(path[i-1].map((v,k)=>k===1?v+j*.091:v),path[i].map((v,k)=>k===1?v+j*.091:v),.048,j?steel:black)
  }
  for(let j=0;j<5;j++){
   f.rod([s*(.684+.086*j),-.32+.08*j,.961],[s*(.865+.088*j),-.1+.08*j,.961],.036,steel,4)
  }
  f.rod([s*.58,.747,.474],[s*.776,1.293,-.189],.147,steel)
  f.rod([s*.771,1.135,-.163],[s*.854,1.524,-.675],.14,gold,6,.012)
  // High-pressure trunk line and a hinged, split breastplate. The edge
  // sits clear of the glass bays to give the shoulder a different profile.
  f.local(0,0,0,0,s*.144,0,()=>{
   P([[.411,.793],[.773,1.044],[1.132,.946],[1.181,.503],[.881,.177],[.679,.317]],1.265,.31,iron,.079,steel)
   P([[.513,.783],[.784,.977],[1.079,.913],[1.113,.637],[.79,.46]],1.327,.127,jade,.082,silver)
   P([[.708,.799],[.831,.91],[1.054,.871],[1.057,.685],[.924,.576]],1.349,.067,black,.084,steel)
   for(let j=0;j<6;j++){
    const x=s*(.779+j*.048)
    f.rod([x,.781-.034*j,1.367],[x+s*.036,.857-.011*j,1.371],.017,steel,4)
   }
   f.hub(s*.68,.711,1.337,.086,silver,7)
   f.rod([s*.862,.437,1.297],[s*1.142,.621,1.298],.031,bronze,5)
   f.rod([s*.883,.404,1.303],[s*1.149,.582,1.303],.013,ice,5)
   P([[.698,-.134],[1.16,.337],[1.169,-.198],[.806,-.742],[.527,-.61]],1.182,.307,ocean,.061,silver)
   P([[.786,-.137],[1.112,.201],[1.097,-.108],[.794,-.577],[.667,-.553]],1.208,.14,black,.068,steel)
   for(let j=0;j<5;j++){
    const x=s*(.743+j*.07)
    f.rod([x,-.486+.091*j,1.242],[x+s*.044,-.243+.091*j,1.221],.043,j===1?bronze:steel,4)
   }
   for(let j=0;j<3;j++){
    const x=.379+j*.074
    hose(f,[[s*x,-.55,1.121],[s*(x+.133),-.699-j*.055,1.231],[s*(x+.376),-.784-j*.058,1.149],[s*(x+.58),-.712-j*.069,.896],[s*(x+.65),-.351,.675]],.048,j===1?steel:black)
   }
  })
  // Raised collar links the tower's central mast to the damped shoulder yoke.
  f.local(s*.737,1.043,.114,0,s*.147,-s*.173,()=>{
   P([[-.195,-.193],[-.251,.172],[-.106,.399],[.247,.336],[.443,.044],[.282,-.211]],.609,.774,iron,.093,steel)
   for(let j=0;j<3;j++){
    const x=s*(-.115+j*.109)
    ram(f,[x,.051,.618],[x+s*.152,.363,-.389],.044)
    f.rod([x,.047,.626],[x*.749,-.212,.836],.053,j===2?silver:steel,7)
   }
   f.rod([s*.331,.036,.446],[s*.249,.293,-.554],.064,bronze,7)
  })
  for(let j=0;j<4;j++){
   const x=s*(.186+.081*j)
   f.rod([x,.579,1.022],[x,.861,1.191],.042,iron,7)
   f.rod([x,.839,1.179],[x,.977,.697],.041,j===2?bronze:steel,7)
  }
  f.box(s*.615,0,-.993,.76,1.75,.579,[iron,silver],.083)
  f.tube(s*.632,-.831,-1,.299,.436,bronze,10,.238)
  f.tube(s*.632,-1.06,-1,.226,.07,flux,10)
 }
 // Inset annular turbine and stator ring behind the coin.
 f.local(0,.007,1.036,Q,0,0,()=>{
  f.tube(0,-.058,0,.829,.164,iron,40,.796,.631)
  f.tube(0,.139,0,.404,.094,steel,32,.362,.236)
  for(let j=0;j<24;j++)f.local(0,0,0,0,j*PI/12,0,()=>{
   f.local(0,.171,.327,0,.432,0,()=>{
    f.box(0,0,0,.036,.083,.143,j%4?iron:bronze)
    f.box(0,.059,-.009,.018,.041,.119,j%6?steel:flux)
   })
  })
 })
 f.local(0,0,.95,Q,0,0,()=>{
  f.tube(0,-.039,0,.739,.258,iron,24,.735,.51)
  f.tube(0,.067,0,.635,.061,flux,24,.641,.567)
  f.tube(0,.085,0,.417,.096,black,24)
  f.tube(0,.129,0,.299,.058,gold,20,.271)
  f.tube(0,.174,0,.23,.07,flux,16,.196)
  f.tube(0,.223,0,.135,.039,white,24,.128)
  f.tube(0,.25,0,.249,.067,steel,32,.236,.122)
  f.tube(0,.29,0,.204,.036,black,32,.19,.099)
  for(let j=0;j<12;j++)f.local(0,0,0,0,2*PI*j/12,0,()=>{
   f.box(0,.288,.197,.046,.071,.12,j%3?iron:bronze)
   f.box(0,.312,.141,.035,.031,.061,j%3?steel:white)
  })
  for(let j=0;j<32;j++)f.local(0,0,0,0,2*PI*j/32,0,()=>{
   f.box(0,.127,.684,.097,.059,.109,j%4===0?gold:steel,.018)
   if(j%4===0)f.tube(0,.156,.68,.033,.039,black,6)
  })
 })
}
// Tangential pipe runs use a single continuous bore between the crimp collars.
// Rolled hex ends leave flats for the contrasting sleeves.
function hose(f,pts,r,c=black,cuff=steel){
 for(let j=1;j<pts.length;j++){
  const a=pts[j-1],b=pts[j]
  f.rod(a,b,r,c,7)
  if(j===1||j===pts.length-1){
   const m=a.map((v,k)=>v+(b[k]-v)*(j===1?.42:.61))
   f.rod(j===1?a:m,j===1?m:b,r*1.31,cuff,7)
  }
 }
}
function ram(f,a,b,r){
 const at=u=>a.map((v,k)=>v+(b[k]-v)*u)
 f.rod(a,b,.69*r,silver,10)
 for(const [u,v,k,c] of [[0,.49,1.22,iron],[.075,.14,1.32,steel],[.43,.51,1.33,bronze],[.51,.573,1.09,steel],[.88,1,1.17,iron]]){
  f.rod(at(u),at(v),k*r,c,9)
 }
}
function sensor(f,x,y,z,r,face){
 f.local(x,y,z,Q,0,0,()=>{
  f.tube(0,-.26*r,0,1.14*r,.61*r,black,18)
  f.tube(0,.06*r,0,r,.19*r,steel,18,.98*r,.83*r)
  f.tube(0,.11*r,0,.78*r,.17*r,iron,16,.65*r)
  f.tube(0,.213*r,0,.56*r,.08*r,face===white?ocean:face,16,.46*r)
  f.tube(0,.269*r,0,.328*r,.04*r,face===ice?ocean:white,12)
  if(face===white){
   f.tube(0,.242*r,0,.674*r,.134*r,bronze,24,.661*r,.538*r)
   for(let j=0;j<16;j++)f.local(0,0,0,0,PI*j/8,0,()=>{
    f.box(0,.175*r,r*.891,.018,.055,.031,j%2?iron:silver)
   })
  }
 })
}
function studs(f,x,y,z,spacing,n,r=.018,c=silver){
 for(let j=0;j<n;j++)f.rod([x+j*spacing,y,z-.017],[x+j*spacing,y,z+.016],r,c,6)
}
export function helm(f){
 // The upper mechanical floors form a low, forward-leaning instrument pod.
 // The mast emerges behind the pod on a separate stepped thrust bearing.
 f.box(0,-.18,-.084,.826,.738,.827,[iron,black],.169,.936,0,.105)
 f.local(0,.046,-.29,-.142,0,0,()=>{
  f.tube(0,.182,0,.439,.582,iron,16,.342)
  for(let i=0;i<4;i++)f.tube(0,.361+i*.088,0,.435-.026*i,.051,i===2?bronze:steel,20)
  f.tube(0,.691,0,.316,.148,iron,16,.263,.21)
 })
 f.box(0,.048,.151,.932,.567,.926,[ocean,steel],.156,.881,0,-.38)
 for(const s of sides){
  const P=(pts,...args)=>f.foil(pts.map(([x,y])=>[s*x,y]),...args)
  // Roof clamps wrap around a sloping bonnet instead of a flat helmet.
  f.local(0,.26,.509,-.631,s*.219,0,()=>{
   P([[.012,-.043],[.029,.433],[.301,.468],[.532,.109],[.481,-.054]],.068,.189,jade,.071,steel)
   P([[.042,.004],[.053,.37],[.146,.348],[.186,.001]],.104,.067,iron,.081,silver)
   studs(f,s*.224,.082,.071,s*.064,3)
  })
  f.rod([s*.233,.208,.652],[s*.199,.536,-.151],.038,steel,6)
  f.rod([s*.274,.214,.608],[s*.242,.493,-.152],.026,bronze,6)
  f.local(.393*s,.066,.009,0,s*Q,0,()=>{
   const p=pts=>pts.map(([x,y])=>[s*x,y])
   f.foil(p([[-.524,.171],[-.205,.427],[.227,.436],[.491,.139],[.422,-.157],[-.338,-.23]]),.071,.211,iron,.078,steel)
   f.foil(p([[-.376,.152],[-.193,.371],[.195,.38],[.312,.156],[.185,.091]]),.106,.084,ocean,.066,silver)
   f.hub(0,.017,.113,.205,steel,10)
   for(let j=0;j<6;j++)f.box(s*(.217+.036*j),.027+j*.016,.121,.021,.216,.081,j===2?bronze:steel)
   f.rod([s*.14,.153,.108],[s*.281,.53,.087],.038,iron,7)
   f.rod([s*.24,.418,.096],[s*.406,s>0?.704:.886,.084],.015,silver,6,.006)
  })
  for(let j=0;j<3;j++){
   const x=s*(.413+j*.062)
   hose(f,[[s*(.29+.061*j),-.23,.493],[x,-.405,.491],[x,-.494,.241-j*.061],[x,-.447,-.146],[s*.392,-.163,-.214]],.027,j===1?steel:black)
  }
  // Independent lower fork of the optical gimbal.
  P([[.184,-.454],[.331,-.202],[.456,-.248],[.351,-.548],[.283,-.583]],.571,.285,steel,.056,iron)
  f.rod([s*.331,-.497,.429],[s*.356,-.264,.586],.034,bronze,7)
 }
 // Recessed mechanical shutter. One large survey lens on the left,
 // two small off-axis cameras, protective hoops and a rangefinder rail.
 f.foil([[-.478,-.034],[-.409,.22],[.427,.184],[.464,-.091],[.273,-.266],[-.303,-.302]],.647,.295,black,.043,steel)
 f.foil([[-.413,.168],[.418,.157],[.483,.222],[-.378,.257]],.736,.194,iron,.053,silver)
 sensor(f,-.124,-.022,.714,.163,white)
 sensor(f,.174,.025,.685,.084,flux)
 sensor(f,.308,.023,.685,.058,ice)
 f.box(.217,-.124,.664,.338,.104,.109,iron,.022)
 f.box(.201,-.109,.725,.198,.021,.018,flux)
 studs(f,.106,-.147,.724,.069,4,.013)
 f.box(-.353,-.01,.668,.076,.187,.106,steel,.019)
 f.box(-.353,.016,.728,.028,.067,.014,yellow)
 for(const j of [0,1])hose(f,[[-.356,.147,.704],[-.303,.157,.782],[.329,.149,.782],[.414,.087,.68]].map(([x,y,z])=>[x,y-j*.349,z-.058*j]),.019,steel)
 for(let j=0;j<5;j++)f.rod([-.286,-.259-j*.042,.573-.042*j],[.268,-.241-j*.042,.567-.042*j],.027,j%2?black:steel,4)
}
export function arm(f,s,elbow){
 let len=elbow?1.65:1.54
 f.rod([0,.045,0],[0,-len,0],elbow?.335:.404,iron,12,.302)
 f.rod([-.475,0,0],[.475,0,0],.385,black,14)
 f.local(.462*s,0,0,0,Q*s,0,()=>f.hub(0,0,0,.391,silver,10))
 for(const j of sides){
  wires(f,[j*.252,-.239,.224],[j*.232,-len+.176,.219],.075)
  f.rod([j*.276,-.24,-.202],[j*.208,-len+.113,-.191],.094,steel)
 }
 for(let j=0;j<5;j++)f.tube(0,-.488-j*.174,0,.38-j*.011,.054,j===4?gold:steel,10)
 f.foil([[-.346,-.331],[.346,-.331],[.213,-1.16],[0,-1.32],[-.213,-1.16]],.42,.206,ocean,.08,gold)
 f.rod([0,-.44,.448],[0,-1.035,.448],.022,flux,5)
 const P=(pts,...args)=>f.foil(pts.map(([x,y])=>[s*x,y]),...args)
 if(!elbow){
  f.box(0,.233,-.063,1.251,.942,1.164,[jade,steel],.213,.873)
  f.local(s*.59,.246,0,0,s*Q,0,()=>f.hub(0,0,0,.5,bronze,12))
  f.box(0,.62,-.057,.919,.188,.957,iron,.13)
  // Deep, chamfered saddle and return lip span the upper two outer bays.
  // A recessed intercooler occupies the triangular void above the actuators.
  P([[-.562,.338],[-.317,.817],[.297,1.196],[.727,.866],[.634,-.218],[.355,-.309]],.827,.423,iron,.057,steel)
  P([[-.497,.427],[-.217,.847],[.289,1.171],[.662,.86],[.568,.629],[.055,.349]],.913,.216,ocean,.084,silver)
  P([[-.415,.484],[-.117,.839],[.311,1.086],[.472,.899],[.127,.542]],.95,.126,black,.084,steel)
  for(let j=0;j<7;j++){
   const x=-.322+j*.086,y=.498+.061*j
   f.rod([s*x,y,.983],[s*(x+.147),y+.171,.983],.042,j===5?bronze:steel,4)
  }
  P([[.031,.325],[.617,.697],[.67,.16],[.447,-.202],[.201,-.139]],.893,.242,steel,.043,iron)
  P([[.099,.294],[.507,.537],[.576,.283],[.396,-.067],[.258,-.023]],.927,.149,jade,.065,silver)
  f.hub(s*.364,.251,.929,.178,iron,10)
  for(let j=0;j<2;j++){
   const x=.519+.103*j
   ram(f,[s*x,.934,.85],[s*(x+.074),.013,.827],.049)
   hose(f,[[s*x,.966,.846],[s*x,1.082,.791],[s*(x+.031),1.209,.487],[s*(x+.031),1.234,-.28],[s*x,.729,-.57]],.052,j?iron:steel)
  }
  for(const i of sides){
   f.rod([i*.27,.984,-.233],[i*.27,1.152,.292],.083,steel,6)
   for(let j=0;j<2;j++)ram(f,[i*(.161+j*.181),-.211,.389],[i*(.115+j*.154),-1.274,.367],.063)
  }
  f.box(s*.245,1.112,.155,.351,.158,.731,black,.047,.94)
  for(let j=0;j<6;j++)f.box(s*.245,1.222,.435-.113*j,.313,.111,.056,steel,.014)
  f.box(s*.517,.013,.945,.125,.146,.047,iron)
  f.box(s*.516,.038,.974,.086,.013,.016,yellow)
 }else{
  // The forearm has distinct extensor and flexor sides. A deep sliding
  // bridge carries the glass armour without obscuring the wrist collar.
  P([[-.462,-.288],[-.267,.161],[.548,.137],[.59,-.341],[.143,-1.369],[-.103,-1.324]],.793,.332,iron,.067,steel)
  P([[-.39,-.248],[-.218,.096],[.418,.073],[.446,-.183],[.177,-.397]],.836,.123,jade,.049,silver)
  P([[.203,-.518],[.557,-.234],[.491,-.644],[.165,-1.366],[.046,-1.122]],.843,.187,ocean,.082,steel)
  for(let j=0;j<3;j++){
   const x=s*(-.258+.146*j)
   ram(f,[x,-.306,.827],[x+s*.206,-1.088-.086*j,.812],.052)
   hose(f,[[x,-.273,.859],[x,-.117,.976],[x,.141,.962],[x,.211,.682]],.037,j===0?bronze:black)
  }
  f.hub(s*.279,-.076,.877,.139,steel,8)
  f.rod([s*.407,-.583,.883],[s*.19,-1.018,.888],.027,silver,5)
  for(let j=0;j<7;j++){
   const a=PI*(j-3)/9,x=.581*sin(a),z=.592*cos(a)
   f.local(x,-1.472,z,0,a,0,()=>{
    f.box(0,0,0,.182,.311,.279,iron,.032,.921)
    f.box(0,-.041,.156,.107,.176,.047,j===3?bronze:steel,.017)
    f.box(0,.016,.185,.071,.022,.021,black)
   })
  }
  f.local(-s*.48,-.814,0,-.06,-s*Q,-s*.081,()=>{
   f.foil([[-.455,-.487],[-.294,.175],[.207,.587],[.477,.465],[.416,.012],[-.096,-.529]],.219,.253,iron,.066,silver)
   f.foil([[-.238,-.256],[-.289,.071],[.237,.501],[.302,.223]],.257,.086,steel,.063,iron)
   for(let j=0;j<2;j++){
    const x=-.411+.122*j
    ram(f,[x,-.438,.254],[x+.518,.284,.292],.039)
   }
   f.hub(.196,.259,.309,.136,steel,7)
   hose(f,[[.266,.367,.21],[.436,.328,.297],[.378,-.143,.289],[-.088,-.551,.169]],.041)
  })
  f.tube(0,-1.564,0,.604,.132,steel,16,.648,.432)
 }
}
export function fist(f,s){
 f.box(0,-.173,0,.637,.646,.721,[iron,steel],.109,.856)
 f.box(s*.281,-.171,0,.179,.417,.684,jade,.059)
 f.tube(0,.082,0,.345,.163,iron,12)
 f.tube(0,.121,0,.355,.059,gold,12)
 for(let i=0;i<4;i++){
  const z=i*.201-.31
  f.box(s*.131,-.425,z,.39,.329,.176,[steel,iron],.05)
  f.box(-s*.13,-.514,z,.29,.221,.181,[silver,iron],.048)
  f.box(-s*.256,-.396,z,.183,.238,.183,iron,.031)
  f.box(s*.315,-.437,z,.044,.104,.098,gold)
  f.rod([-s*.194,-.281,z],[-s*.434,-.334,z],.084,iron,8)
  f.box(-s*.382,-.479,z,.123,.244,.164,steel,.038,.821)
  f.box(-s*.451,-.491,z,.051,.196,.122,iron,.021,.936)
  f.box(-s*.482,-.505,z,.028,.113,.089,steel,.008)
  f.rod([-s*.245,-.565,z],[-s*.41,-.565,z],.051,silver,7)
  f.rod([-s*.412,-.565,z],[-s*.426,-.565,z],.032,black,6)
  f.rod([s*.322,-.424,z],[s*.39,-.424,z],.069,iron,8)
  f.rod([s*.391,-.424,z],[s*.411,-.424,z],.043,gold,6)
  f.box(-s*.351,-.36,z,.047,.152,.106,steel,.017)
  const ext=.063*Math.sin(i*1.215)
  f.local(s*.382,-.181-ext,z,0,0,-s*(.23-ext),()=>{
   f.box(0,.01,0,.131,.387,.176,iron,.04,.774)
   f.box(s*.055,.013,0,.076,.292,.147,jade,.028)
   f.rod([s*.102,-.063,0],[s*.102,.098,0],.026,silver,6)
  })
  f.rod([s*.217,-.591-ext,z-.081],[s*.217,-.591-ext,z+.081],.099,steel,8)
  f.rod([s*.328,-.482-ext,z],[s*.408,-.516-ext,z],.094,iron,8)
  f.rod([s*.391,-.509-ext,z],[s*.436,-.528-ext,z],.043,silver,6)
  hose(f,[[s*.17,.161,z],[s*.357,.062,z],[s*.381,-.09,z]],.043,i===0?steel:black)
 }
 f.box(-s*.312,-.206,.255,.293,.395,.26,ocean,.05)
 f.rod([-s*.347,-.09,.238],[-s*.419,-.311,.399],.142,iron,9)
 f.rod([-s*.419,-.311,.399],[-s*.264,-.512,.393],.124,steel,9)
 f.box(-s*.335,-.418,.454,.155,.243,.123,iron,.043,.795,-s*.11)
 f.hub(0,-.201,.384,.211,steel,7)
}
export function edge(f){
 f.rod([0,0,-.793],[0,0,.417],.091,iron,10)
 for(let i=0;i<7;i++)f.rod([0,0,-.773+i*.151],[0,0,-.739+i*.151],.107,bronze)
 f.rod([0,-.596,.464],[0,.576,.464],.127,bronze,6)
 f.local(0,0,0,0,Q,0,()=>{
  f.hub(-.46,0,0,.225,gold)
  for(const s of sides)f.local(0,0,0,s<0?PI:0,0,0,()=>{
   f.foil([[-.46,.152],[-3.716,.084],[-4.538,-.139],[-.46,-.184]],.052,.061,steel,.032,silver)
   f.foil([[-.59,.078],[-3.525,.008],[-4.287,-.103],[-.59,-.099]],.073,.036,ice,.032,gold)
   f.rod([-.65,-.188,.043],[-4.539,-.139,.043],.046,white,5,.008)
   f.rod([-.79,.13,.043],[-3.718,.084,.043],.029,flux,5,.013)
   for(let j=0;j<7;j++)f.rod([-.818-j*.292,-.067,.078],[-.933-j*.292,.05,.078],.023,j<3?gold:flux,4)
  })
 })
}
