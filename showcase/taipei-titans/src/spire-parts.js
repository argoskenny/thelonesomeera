// Tower envelope and armour, built in local metres / 20. Each flared bay has
// two structural leaves per face. The same forged leaves become the vambraces,
// greaves, pectoral armour, shoulder wings and dorsal flight brakes.
import {iron,black,steel,silver,bronze,gold,jade,ocean,glass,flux,white,red,ice,yellow} from './spire-metal.js'
const {PI,sin,cos}=Math, Q=PI/2, sides=[-1,1]
export function curtain(f,w,W,h,s,stories=8,ruyi=true){
 const r=w*.5, b=-h*.5,t=-b,flare=(W-w)*s, d=(W-w)
 const x0=-r+Math.min(flare,0),x1=r+Math.max(flare,0)
 f.face([[-r,b,0],[r,b,0],[x1,t,d],[x0,t,d]],glass,11,stories)
 f.face([[r,b,-.07],[-r,b,-.07],[x0,t,d-.07],[x1,t,d-.07]],iron)
 f.box(0,b+.042,-.04,w,.09,.12,black)
 f.box(flare*.5,t-.058,d-.03,W,.09,.145,ocean)
 f.box(flare*.5,t-.025,d+.02,W,.03,.09,silver)
 f.box(flare*.5,t-.105,d+.031,W*.965,.014,.025,ice)
 for(const j of [0,.46,.92,1]){
  const a=s*(j*w-r),c=s*(W*j-r)
  f.rod([a,b,0],[c,t,d],j===1?.038:.014,j===1?gold:steel,4)
 }
 for(let k=1;k<stories;k++){
  let p=k/stories
  f.box(flare*.5*p,b+h*p,d*p+.005,w*(1-p)+W*p,.011,.026,k%2?ocean:steel)
 }
 if(!ruyi)return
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
 f.hub(-s*w*.662,.55,.204,.146,silver,8)
 f.hub(-s*w*.666,-.517,.189,.092,bronze,6)
}
export function coin(f,r=.58){
 f.local(0,0,0,Q,0,0,()=>{
  f.tube(0,0,0,r,.09,bronze,32,r*.93,r*.67)
  f.tube(0,.055,0,r*.93,.025,gold,32,r*.92,r*.86)
  f.tube(0,.07,0,r*.76,.019,gold,32,r*.76,r*.7)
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
 const y=lower?0:-.71
 f.foil([[-.42,y-.027],[-.3,y+.366],[0,y+.512],[.3,y+.366],[.42,y-.027],[0,y-.825]],.55,.391,ocean,.105,silver)
 f.foil([[-.318,y+.07],[0,y+.244],[.318,y+.07],[0,y-.392]],.608,.11,iron,.06,gold)
 for(const i of sides)f.rod([0,y-.154,.627],[i*.28,y+.068,.627],.027,flux,5)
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
  f.foil([[-.62,y+.12],[.62,y+.12],[.266,y-.146],[-.266,y-.146]],.805,.19,i%2?jade:ocean,.07)
 }
 for(const s of sides){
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
  f.rod([s*.59,.162,1.017],[s*1.29,.549,1.017],.033,white,5)
  for(let j=0;j<5;j++){
   f.rod([s*(.684+.086*j),-.32+.08*j,.961],[s*(.865+.088*j),-.1+.08*j,.961],.036,steel,4)
  }
  f.rod([s*.58,.747,.474],[s*.776,1.293,-.189],.147,steel)
  f.rod([s*.771,1.135,-.163],[s*.854,1.524,-.675],.14,gold,6,.012)
  f.box(s*.615,0,-.993,.76,1.75,.579,[iron,silver],.083)
  f.tube(s*.632,-.831,-1,.299,.436,bronze,10,.238)
  f.tube(s*.632,-1.06,-1,.226,.07,flux,10)
 }
 f.local(0,0,.95,Q,0,0,()=>{
  f.tube(0,-.039,0,.739,.258,iron,24,.735,.51)
  f.tube(0,.067,0,.635,.061,flux,24,.641,.567)
  f.tube(0,.085,0,.417,.096,black,24)
  f.tube(0,.129,0,.299,.058,gold,20,.271)
  f.tube(0,.174,0,.23,.07,flux,16,.196)
  f.tube(0,.223,0,.15,.039,white,12,.135)
  for(let j=0;j<32;j++)f.local(0,0,0,0,2*PI*j/32,0,()=>{
   f.box(0,.127,.684,.097,.059,.109,j%4===0?gold:steel,.018)
   if(j%4===0)f.tube(0,.156,.68,.033,.039,black,6)
  })
 })
}
export function helm(f){
 f.box(0,.019,-.12,1.028,1.125,.985,[iron,steel],.224,.956)
 f.box(0,.25,-.065,1.112,.576,1.14,[ocean,silver],.177,.886)
 f.tube(0,.618,-.094,.384,.183,iron,12,.299)
 f.tube(0,.713,-.094,.311,.082,gold,12,.248)
 f.foil([[-.384,-.102],[-.204,-.575],[0,-.669],[.204,-.575],[.384,-.102],[0,.154]],.572,.326,iron,.078,silver)
 for(const s of sides){
  const P=(p,...args)=>f.foil(p.map(([x,y])=>[x*s,y]),...args)
  P([[.075,-.172],[.561,.142],[.583,-.106],[.204,-.412]],.632,.179,jade,.069,silver)
  P([[.022,.129],[.55,.306],[.436,-.07],[.092,-.184]],.66,.18,black,.057,steel)
  P([[.043,.033],[.48,.161],[.364,.007],[.129,-.065]],.69,.058,white,.079,flux)
  P([[0,.08],[.214,.502],[.634,.286],[.522,.19]],.696,.301,ocean,.084,silver)
  P([[.077,.224],[.856,.918],[.602,.467],[.099,.109]],.737,.166,gold,.124,silver)
  P([[.439,.292],[.646,.486],[.718,-.256],[.452,-.577],[.346,-.266]],.501,.694,ocean,.07,silver)
  P([[.175,.296],[.586,.378],[.501,.253],[.237,.239]],.708,.054,iron,.083,bronze)
  P([[.211,-.202],[.564,.048],[.53,-.158],[.247,-.361]],.649,.077,iron,.081,gold)
  P([[.337,-.218],[.524,-.054],[.501,-.15],[.33,-.281]],.657,.021,jade,.065,steel)
  P([[.491,.186],[.642,.294],[.666,-.306],[.525,-.418]],.581,.192,iron,.128,steel)
  for(let j=0;j<4;j++){
   const x=s*(.576+.009*j)
   f.rod([x-.043*s,.063-.087*j,.595],[x+.039*s,.112-.087*j,.595],.026,j===3?gold:silver,4)
  }
  f.hub(s*.513,.325,.707,.061,silver,6)
  f.rod([s*.153,.353,.734],[s*.618,.75,.734],.018,bronze,4)
  f.rod([s*.395,-.346,.522],[s*.312,-.544,.471],.026,silver,6)
  f.local(.548*s,.112,-.082,0,s*Q,0,()=>f.hub(0,0,0,.346,gold,10))
  f.local(.596*s,.093,-.045,0,s*Q,0,()=>{
   f.hub(0,0,.074,.265,steel,12)
   for(let j=0;j<4;j++){
    f.box(s*(.374-.028*j),.285-.132*j,.067,.148,.074,.118,iron,.032)
    f.box(s*(.374-.028*j),.291-.132*j,.128,.117,.032,.026,j===3?ice:steel)
   }
  })
  f.rod([s*.401,.084,-.417],[s*.823,1.127,-.847],.093,gold,6,.01)
  for(let j=0;j<4;j++)f.rod([s*(.261-.025*j),-.256-.068*j,.601],[s*.042,-.387-.055*j,.613],.018,steel,5)
 }
 f.foil([[0,.71],[-.167,.234],[0,-.266],[.167,.234]],.765,.478,bronze,.102,gold)
 f.foil([[0,.544],[-.064,.28],[0,.087],[.064,.28]],.799,.079,white,.14,jade)
 f.foil([[0,-.112],[-.114,-.517],[0,-.675],[.114,-.517]],.681,.225,jade,.091,gold)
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
 if(!elbow){
  f.box(0,.233,-.063,1.251,.942,1.164,[jade,steel],.213,.873)
  f.local(s*.59,.246,0,0,s*Q,0,()=>f.hub(0,0,0,.5,bronze,12))
  f.box(0,.62,-.057,.919,.188,.957,iron,.13)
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
  f.rod([-s*.245,-.565,z],[-s*.41,-.565,z],.051,silver,7)
  f.rod([-s*.412,-.565,z],[-s*.426,-.565,z],.032,black,6)
  f.rod([s*.322,-.424,z],[s*.39,-.424,z],.069,iron,8)
  f.rod([s*.391,-.424,z],[s*.411,-.424,z],.043,gold,6)
  f.box(-s*.351,-.36,z,.047,.152,.106,steel,.017)
  f.box(s*.373,-.173,z,.057,.246,.132,iron,.018)
  f.box(s*.402,-.17,z,.027,.152,.041,i===1?flux:steel)
 }
 f.box(-s*.312,-.206,.255,.293,.395,.26,ocean,.05)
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
