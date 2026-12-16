// Industrial fittings of TD-02. All shapes are emitted into their host's
// rigid batch, so the deployed machine still uses the original draw calls.
import {Vector3} from 'three'
const point=(...v)=>new Vector3(...v)
const H=Math.PI/2, {cos,sin}=Math, up=[H,0,0]
const sides=[-1,1]

export function domeForge({gun,carbon,rubber,steel,alloy,oxide,chrome,brass,safety,pearl,ceramic,glass,vent,ember,hot,cabin,ice}){
 // Riveted plate with a milled lip. Sloped cap planes continue the curve
 // of the structural shell. Outlines are convex, in local XY.
 function cast(b,m,outline,z,depth,bevel=.07,slope=0,camber=0){
  const n=outline.length
  let cx=0,cy=0,area=0
  for(let i=0;i<n;i++){
   const [x,y]=outline[i],[a,c]=outline[(i+1)%n]
   cx+=x/n;cy+=y/n;area+=x*c-a*y
  }
  if(area<0)outline=outline.slice().reverse()
  const ring=(inset,back)=>outline.map(([x,y])=>{
   const u=x+(cx-x)*inset,v=y+(cy-y)*inset
   return point(u,v,z+u*slope+v*camber-back)
  })
  const cap=ring(bevel,0),rim=ring(0,Math.min(.034,depth*.23)),base=ring(.023,depth)
  b.face(cap,m)
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   b.face([base[i],base[j],rim[j],rim[i]],i%3?gun:carbon)
   b.face([rim[i],rim[j],cap[j],cap[i]],i%2?steel:alloy)
  }
  b.face(base.reverse(),gun)
 }
 function hose(b,path,r,m=carbon,n=7){
  for(let i=1;i<path.length;i++){
   const a=point(...path[i-1]),d=point(...path[i])
   const p=t=>a.clone().lerp(d,t)
   b.rod(m,p(-.06),p(1.06),r,n)
   const cuff=(i===1||i===path.length-1)
   b.rod(cuff?steel:gun,p(-.04),p(cuff?.28:.16),r*1.23,n)
   if(cuff)b.rod(brass,p(.16),p(.21),r*1.32,n)
  }
 }
 // Exposed hydraulic cylinder, seal, oiler and guide rod.
 function jack(b,from,to,r){
  const a=point(...from),d=point(...to),at=t=>a.clone().lerp(d,t)
  b.rod(chrome,a,d,r*.77,9)
  b.rod(oxide,a,at(.532),r*1.29,10)
  for(const [m,k,l,w] of [[gun,0,.18,1.45],[brass,.32,.35,1.38],[steel,.45,.57,1.46],[rubber,.57,.61,1.14],[steel,.86,.93,1.19],[gun,.93,1,1.49]]){
   b.rod(m,at(k),at(l),w*r,8)
  }
  const guide=point(0,0,r*1.31)
  b.rod(steel,at(.12).add(guide),at(.495).add(guide),r*.198,6)
 }
 function optic(b,x,y,z,r,powered=true){
  b.axle(gun,x,y,z,r,.093,null,16,0,r*.921)
  b.axle(alloy,x,y,z+.048,r*.898,.025,null,16,r*.718)
  b.axle(rubber,x,y,z+.062,r*.699,.033,null,16,r*.453)
  b.axle(powered?hot:glass,x,y,z+.069,r*.455,.017,null,16)
  b.axle(powered?ice:oxide,x-r*.157,y+r*.119,z+.083,r*.127,.012,null,8)
 }
 function bridge(b){
  // Low observation deck with armoured overhang. Offset the primary optical
  // head, split-level bridge windows and service mast to avoid a facial mask.
  b.axle(steel,0,-.382,-.078,.614,.25,up,20)
  b.axle(rubber,0,-.289,-.056,.664,.086,up,24)
  b.panel(gun,0,-.062,-.011,1.502,.663,1.217,.165,.106)
  cast(b,oxide,[[-.745,.058],[-.536,-.312],[.409,-.345],[.712,-.164],[.724,.105]],.864,.655,.079,0,.233)
  b.panel(rubber,0,.096,.672,1.398,.315,.529,.087,.034)
  cast(b,steel,[[-.794,.195],[-.667,.341],[-.325,.469],[.47,.414],[.769,.311],[.764,.194]],1.025,1.122,.088,0,-.38)
  cast(b,oxide,[[-.621,.362],[-.397,.525],[.126,.579],[.547,.432],[.616,.318]],.899,1.215,.09,-.077,-.81)
  b.panel(ceramic,-.167,.531,-.029,.826,.113,.829,.036,.023,[.079,.048,.039])
  b.panel(carbon,-.214,.604,-.011,.563,.063,.364,.023,.011)
  for(let i=0;i<8;i++)b.panel(steel,-.448+i*.065,.644,.018,.034,.039,.268,0,0,[0,.12,.21])
  b.panel(gun,-.37,.051,.911,.594,.416,.211,.079,.047)
  optic(b,-.43,.047,1.032,.152)
  // Sun hood and two protective lips shadow the calibration lens.
  for(const s of sides){
    b.panel(gun,-.431,.048+s*.093,1.131,.294,.102,.099,.022,.017,[-s*.149,0,0])
    b.panel(steel,-.433,.046+s*.066,1.181,.234,.018,.038)
  }
  optic(b,-.195,.109,1.024,.068,false)
  optic(b,-.191,-.042,1.023,.061)
  b.panel(steel,.291,.069,.958,.738,.237,.096,.038,.027)
  b.panel(rubber,.291,.077,1.013,.697,.186,.043,.047)
  for(let i=0;i<7;i++){
    const x=.009+i*.094
    b.panel(i===1||i===4?cabin:i===2?ember:glass,x,.092,1.042,.078,.101,.044,0,0,[.24,0,0])
    b.panel(steel,x,.023,1.058,.078,.012,.021)
    b.panel(gun,x+.043,.094,1.077,.019,.138,.017)
    if(i%2===0)b.axle(brass,x,.206,.971,.016,.041,null,6)
  }
  // Double-seal collar and cheek returns carrying the signal umbilicals.
  for(const s of sides){
    const pts=a=>a.map(([x,y])=>[x*s,y])
    cast(b,gun,pts([[.671,.135],[.661,.327],[.784,.388],[.909,.223],[.891,-.074],[.665,-.24]]),1.324,.857,.104,-s*.702)
    b.panel(steel,s*.801,.067,.094,.243,.562,.515,.078,.033,[.031,.055*s,.119*s])
    b.axle(carbon,s*.861,.074,.085,.257,.219,[0,s*H,0],16)
    b.axle(steel,s*.979,.074,.085,.211,.059,[0,s*H,0],16,.124)
    b.axle(brass,s*.988,.074,.085,.098,.066,[0,s*H,0],8)
    for(let j=0;j<3;j++){
      const x=s*(.55+j*.073),y=.037*j
      hose(b,[[x,-.112,.771],[x,-.256-y,.851],[s*(.79+.047*j),-.337-y,.61],[s*(.808+.036*j),-.319-y,.319],[s*.594,-.49,.184]],.036,j===1?oxide:carbon)
    }
    b.panel(oxide,s*.522,.332,-.311,.37,.337,.664,.074,.051,[.024,.12*s,-.17*s])
    b.panel(rubber,s*.597,.401,-.348,.189,.242,.56,.039,.027)
    for(let i=0;i<6;i++)b.panel(steel,s*.604,.527,-.558+i*.087,.155,.03,.047)
    for(let j=0;j<4;j++){
      const x=s*(.099+j*.121)
      b.panel(steel,x,-.227,.826,.057,.188,.089,.018,.012,[.366,0,s*-.117])
      b.axle(gun,x,-.226,.871,.018,.042,null,6)
    }
  }
  // An offset mast, short telemetry whips and a fixed sensor housing.
  b.panel(gun,.427,.532,-.331,.325,.236,.366,.069,.03)
  b.axle(steel,.442,.639,-.328,.134,.233,up,14)
  b.axle(carbon,.442,.76,-.328,.149,.064,up,14)
  b.panel(oxide,.425,.818,-.333,.434,.107,.123,.033,.022,[0,.27,0])
  b.panel(glass,.442,.821,-.26,.356,.048,.029,0,0,[0,.27,0])
  for(let j=0;j<3;j++){
    const x=-.645+j*.103,h=[.41,.234,.157][j]
    b.axle(steel,x,.46,-.382,.041,.312,up,7)
    b.rod(gun,point(x,.57,-.385),point(x,.56+h,-.479),.014,5)
    if(!j)b.axle(vent,x,.56+h,-.479,.023,.035,up,6)
  }
 }
 function boiler(b){
  // Pressure bulkhead. A load-bearing collar frames horizontal inspection
  // ports into a rotating drum behind two banks of offset heat exchangers.
  b.axle(carbon,0,.035,1.069,.89,.602,null,28)
  b.axle(oxide,0,.035,1.344,.841,.161,null,28,.662)
  b.axle(rubber,0,.035,1.416,.647,.08,null,32)
  b.axle(vent,0,.035,1.443,.396,.039,null,32,.196)
  b.axle(ember,0,.035,1.477,.196,.039,null,32)
  b.axle(hot,0,.035,1.519,.097,.055,null,28)
  for(let j=0;j<7;j++){
    const y=.426-j*.129,w=.437-Math.abs(3-j)*.036
    for(let s of sides){
      b.panel(oxide,s*(w*.5+.064),y,1.591,w,.049,.106,0,0,[.386,0,0])
      b.panel(steel,s*(w*.5+.064),y+.022,1.647,w,.019,.019)
    }
  }
  for(let j=0;j<4;j++) {
    const x=(j-1.5)*.141
    b.panel(gun,x,.042,1.611,.03,.87,.071)
    b.panel(j===1?brass:oxide,x,.048,1.641,.019,.829,.037)
  }
  for(let s of sides){
    const pts=a=>a.map(([x,y])=>[s*x,y])
    cast(b,gun,pts([[.371,.309],[.538,.667],[.891,.861],[.947,-.383],[.621,-.802],[.368,-.33]]),1.717,.499,.071,-s*.099)
    cast(b,steel,pts([[.391,.287],[.514,.551],[.596,.562],[.602,-.485],[.517,-.469],[.397,-.295]]),1.731,.141,.113,-s*.082)
    cast(b,oxide,pts([[.624,.504],[.945,.707],[1.022,.367],[.991,-.239],[.695,-.579]]),1.824,.286,.071,-s*.227)
    cast(b,ceramic,pts([[.032,.531],[.718,.618],[1.072,.831],[.976,1.134],[.072,.979]]),1.827,.46,.061,-s*.095,-.28)
    cast(b,steel,pts([[.073,.587],[.664,.673],[.897,.774],[.695,.841],[.096,.726]]),1.896,.203,.1,-s*.107,-.205)
    cast(b,gun,pts([[.015,-.441],[.419,-.413],[.741,-.731],[.497,-.862],[.016,-.784]]),1.688,.523,.086,-s*.11,.126)
    // Vertical bolting rails, high pressure feed and sliding gates.
    for(let i=0;i<5;i++){
      const y=-.338+i*.191
      b.axle(carbon,s*.517,y,1.707,.045,.049,null,8)
      b.axle(alloy,s*.517,y,1.735,.025,.051,null,6)
      b.panel(gun,s*.324,y+.719,1.651,.047,.057,.099,0,0,[0,0,-s*.2])
    }
    for(let j=0;j<4;j++){
      const y=.272-j*.146
      b.panel(carbon,s*.756,y,1.675,.249,.112,.081,.017,.012,[0,.166*s,0])
      b.panel(j===1?brass:steel,s*.749,y+.013,1.728,.184,.033,.036,0,0,[0,.166*s,0])
    }
    jack(b,[s*.496,-.624,1.528],[s*1.393,-.737,1.62],.07)
    for(let i=0;i<3;i++){
      const y=i*.077,x=s*(.828+.097*i)
      hose(b,[[x,-.401,1.522],[x,-.582,1.754],[s*(.792+y),-.761-y,1.714],
          [s*(.588+y),-.854-y,1.593],[s*.397,-.873-y,1.183]],.037,i===1?brass:carbon)
    }
    jack(b,[s*.667,.786,1.542],[s*.847,1.569,1.007],.109)
    // Triangular bridge abutments running into the sternum and shoulder gantry.
    cast(b,oxide,pts([[.647,.833],[.76,1.476],[.824,1.692],[1.281,1.466],[1.548,.911],[1.396,.692]]),1.904,.394,.047,-s*.206,-.23)
    cast(b,gun,pts([[.855,1.224],[.918,1.552],[1.218,1.391],[1.287,1.106],[1.114,1.05]]),1.967,.215,.077,-s*.21,-.229)
    for(let j=0;j<4;j++){
      const x=s*(.939+j*.079)
      b.panel(j===0?safety:steel,x,1.331-.039*j,1.518,.047,.23,.047,0,0,[-.249,0,-s*.13])
    }
    for(let j=0;j<2;j++){
      const y=1.031+.082*j
      hose(b,[[s*.902,y,1.473],[s*1.114,y-.12,1.48],[s*1.369,y-.135,1.369],[s*1.627,y-.04,1.227]],.036,j?brass:gun)
    }
    // Engine hood, side triplex risers with protective cross braces.
    for(let j=0;j<2;j++){
      const x=s*(1.158+j*.374),z=-1.019+j*.098,h=1.891-j*.231
      b.axle(gun,x,1.242,z,.221,.873,up,14)
      b.axle(steel,x,h-.195,z,.178,.368,up,14)
      for(let k=0;k<3;k++)b.axle(k===1?brass:oxide,x,h-.301+k*.096,z,.211,.059,up,14)
      b.axle(steel,x,h,z,.197,.08,up,16,.141)
      b.axle(carbon,x,h-.02,z,.133,.043,up,12)
    }
    b.rod(steel,point(.736*s,1.194,-1.187),point(s*1.447,1.518,-1.219),.046,8)
  }
  cast(b,oxide,[[-.208,.674],[-.221,.898],[-.125,1.137],[.178,1.117],[.231,.733],[0,.599]],1.848,.495,.057,0,-.183)
  b.panel(rubber,0,.891,1.708,.275,.254,.067,.036,.013)
  for(let j=0;j<4;j++) b.panel(j===0?brass:alloy,0,.793+.065*j,1.741,.251,.037,.067,0,0,[.26,0,0])
  for(let j=0;j<5;j++) b.panel(j===3?ember:steel,(j-2)*.073,-.584,1.621,.033,.213,.047,0,0,[.14,0,.19])
 }
 function flywheel(b){
  b.axle(gun,0,0,0,.497,.05,null,34,.412)
  for(let i=0;i<22;i++){
    const a=i*Math.PI/11
    b.panel(i%4?oxide:brass,.38*sin(a),.38*cos(a),0,.051,.221,.072,0,0,[0,0,-a+.423])
  }
 }
 // Replace illuminated hubs with a load pin, jaw plates, shear bolts and
 // a half-closed caliper. A narrow copper ring remains visible through gaps.
 function pivot(b,x,y,z,r,s){
   const aim=[0,H*s,0]
   b.axle(carbon,x,y,z,r,.189,aim,20)
   b.axle(steel,x+s*.098,y,z,r*.944,.093,aim,20,.683*r)
   b.axle(brass,x+s*.138,y,z,r*.718,.045,aim,20,.643*r)
   b.axle(oxide,x+s*.116,y,z,r*.65,.134,aim,18,0,r*.521)
   b.axle(gun,x+s*.183,y,z,r*.417,.058,aim,12,.189*r)
   b.axle(steel,x+s*.207,y,z,r*.17,.029,aim,8)
   for(let i=0;i<12;i++) {
     const t=Math.PI*i/6,a=y+r*.801*cos(t),d=z+r*.801*sin(t)
     if(i%3!==1)b.axle(carbon,x+s*.148,a,d,r*.065,.033,aim,6)
     else b.panel(i===4?safety:gun,x+s*.132,a,d,r*.357,r*.563,.163,.024,.015,[t,s*H,0])
   }
   b.panel(steel,x+s*.237,y,z,r*.137,r*.526,.081,.013,.009,[s*.54,s*H,0])
 }
 function yoke(b,s){
  // Frame and intercooler hang beneath the leading edge of the curved roof.
  const pts=a=>a.map(([x,y])=>[s*x,y])
  cast(b,gun,pts([[-.552,.311],[-.433,.894],[.372,1.014],[.975,.666],[1.103,.097],[.717,-.314],[-.067,-.431]]),1.48,.51,.079,-s*.148,-.092)
  cast(b,oxide,pts([[-.461,.188],[-.362,.626],[.489,.743],[.836,.599],[.906,.071],[.312,-.169],[-.288,-.124]]),1.561,.261,.085,-s*.152,-.089)
  cast(b,rubber,pts([[-.256,.148],[-.229,.531],[.456,.603],[.666,.487],[.696,.151],[.175,.007],[-.231,.055]]),1.615,.145,.044,-s*.149,-.063)
  for(let i=0;i<8;i++){
    const x=-.112+.095*i
    b.panel(i%3===1?steel:oxide,s*x,.316+.045*x,1.616-x*.149,.045,.427,.127,0,0,[-.06,.42*s,-.142*s])
  }
  for(let j=0;j<2;j++){
    const y=.21+j*.189
    b.rod(steel,point(-.293*s,y,1.712),point(.701*s,y+.064,1.553),.018,5)
    const d=j*.133
    hose(b,[[s*(.633+d),.711,1.189],[s*(.868+d),.57,1.37],[s*(1.027+d),.321,1.3],[s*(1.027+d),.011,1.077],[s*.916,-.199,.838]],.064,j?gun:brass)
  }
  for(const x of [-.371,.775])jack(b,[x*s,-.146,1.598-x*.197],[s*(x+.102),.736,1.557-x*.207],.054)
  for(let j=0;j<3;j++){
   const x=.197+j*.153
   b.panel(j===0?ceramic:oxide,s*x,1.218,-.227,.128,.367,1.327,.049,.019,[.119,.043*s,-.07*s])
   b.panel(gun,s*x,1.404,-.384,.084,.066,.679,0,0,[.119,.043*s,0])
  }
  // Service rails and lifting eyes near the long cantilevered outer skirt.
  for(let j=0;j<2;j++){
   const z=-.291+.648*j
   jack(b,[s*1.049,.648,z],[s*1.67,-.667,z-.048],.066)
   b.axle(steel,s*1.658,-.693,z-.054,.132,.138,[0,s*H,0],12,.063)
  }
 }
 function arm(b,s){
  for(let i=0;i<3;i++){
   const x=.408+.114*i
   hose(b,[[s*x,-.49,.239],[s*(x+.118),-.874,.529],[s*(x+.137),-1.183,.481],[s*x,-1.553,.316]],.049,i===1?brass:rubber)
  }
  jack(b,[-s*.413,-.616,.519],[-s*.566,-1.639,.471],.079)
 }
 function gauntlet(b,s){
  for(let i=0;i<3;i++){
    const x=.829+.132*i,z=.572-.23*i
    jack(b,[s*x,-.177,z+.188],[s*(x+.038),-1.426,z-.119],.083)
    b.panel(oxide,s*x,-.308,z+.187,.23,.289,.192,.036,.026,[0,s*.619,-s*.022])
    b.axle(carbon,s*(x+.071),-.326,z+.286,.047,.055,[0,s*.621,0],7)
  }
  for(let j=0;j<5;j++) {
    const y=-.311-.207*j
    b.panel(gun,-s*.035,y,.983,.651,.178,.158,.037,.017,[.081,s*.093,.016])
    b.panel(j===2?steel:oxide,-s*.039,y+.034,1.055,.564,.093,.111,0,0,[.307,s*.091,0])
    b.axle(alloy,-s*.289,y-.031,1.087,.036,.033,null,6)
  }
  for(let j=0;j<2;j++){
    const x=.461+.139*j
    hose(b,[[-s*x,-.386,.596],[-s*(x+.078),-.753,.793],[-s*(x+.149),-1.227,.658],[-s*x,-1.552,.43]],.067,j?gun:brass)
  }
 }
 function fist(b,s){
  // Raised knuckle runners, segmented finger returns and wrist gimbal.
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.401,y=-.779+.067*Math.abs(j-1.5)
    b.panel(oxide,x,y-.439,.524,.306,.312,.168,.069,.03,[-.108,0,0])
    b.panel(gun,x,y-.458,.594,.238,.25,.11,.028,.013,[-.109,0,0])
    for(let i=0;i<3;i++){
      b.panel(steel,x+(i-1)*.076,y-.47,.647,.048,.187,.051,0,0,[-.211,0,0])
    }
    b.panel(steel,x,y-.508,-.096,.296,.116,.402,.031,.014)
    for(const u of sides) b.axle(gun,x+.128*u,y-.488,-.143,.044,.057,[0,H,0],6)
    jack(b,[x,-.217,-.614],[x,-.857,-.79],.061)
  }
  for(let i=0;i<3;i++){
    const z=-.454+.242*i
    b.panel(oxide,s*.722,-.371,z,.298,.866,.209,.031,.018,[0,0,.177*s])
    b.axle(steel,s*.871,-.479,z,.083,.121,[0,s*H,0],8)
  }
  b.panel(gun,.221*s,-.329,.718,.696,.289,.101,.029,.013)
  for(let j=0;j<6;j++)b.panel(j===2?brass:steel,s*(j*.094-.017),-.329,.783,.066,.222,.065,0,0,[0,0,-.144*s])
 }
 function thigh(b,s){
   for(let i=0;i<2;i++){
     const x=.198+i*.22
     jack(b,[-s*x,-.236,.798],[-s*(x+.175),-1.531,.672],.087)
     hose(b,[[s*x,-.336,.666],[s*(x+.155),-.618,.899],[s*(x+.161),-1.22,.907],[s*x,-1.525,.558]],.047)
   }
 }
 function greave(b,s){
   // The knee shoe forms a bridge across the shell without occluding its curve.
   const pts=a=>a.map(([x,y])=>[s*x,y])
   cast(b,gun,pts([[-.674,.252],[-.418,.441],[.023,.49],[.512,.251],[.469,-.342],[-.163,-.649],[-.648,-.271]]),1.098,.58,.084,-s*.041,-.151)
   cast(b,steel,pts([[-.528,.276],[-.145,.353],[.369,.225],[.328,-.187],[-.186,-.412],[-.525,-.217]]),1.166,.242,.097,-s*.093,-.172)
   b.panel(rubber,-s*.093,.028,1.184,.544,.432,.146,.059,.013,[-.177,.091*s,0])
   for(let i=0;i<4;i++)b.panel(i===3?brass:oxide,-s*.092,.164-i*.096,1.257+i*.014,.469,.052,.087,0,0,[.219,.081*s,0])
   for(let j=0;j<2;j++){
      const x=.481+j*.156
      jack(b,[-s*x,-.036,.756],[-s*(x-.114),-1.46,.886],.095)
      b.panel(oxide,-s*x,-.42,.809,.242,.132,.411,.043,.02)
      const z=.562-.321*j
      jack(b,[s*.649,-.11,z],[s*.851,-1.29,z+.213],.083)
   }
 }
 function toe(b,s){
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.379
    b.panel(steel,x,-.077,1.463,.33,.339,.183,.047,.025,[.221,0,0])
    b.panel(carbon,x,-.138,1.569,.283,.109,.051,.022,.012)
    for(const u of sides)b.axle(brass,x+.087*u,-.138,1.606,.029,.043,null,6)
    b.panel(gun,x,.159,1.141,.282,.198,.701,.061,.028,[.233,0,0])
    b.panel(oxide,x,.265,1.061,.211,.086,.451,0,0,[.233,0,0])
  }
  jack(b,[s*.744,.159,.307],[s*.727,-.007,1.222],.079)
 }
 // Attach fittings to the actual moving roof strips. Each hatch remains
 // inside one strip and travels with its hinges when the canopy separates.
 function service(b,at,row,index,side,x,steps){
   const inner=side>0?x:steps-x-1
   const equipment=row===0?index<3:row===1?[1,2,3,5].includes(index):[0,1,2,3].includes(index)
   if(!equipment)return
   const loc=(j,v,z)=>at((x+j)/steps,v,z)
   const patch=(u,v,U,V,h,d,m)=>{
     let loop=(i,h)=>[loc(u+i,V-i*.14,h),loc(U-i,V-i*.14,h),loc(U-i,v+i*.14,h),loc(u+i,v+i*.14,h)]
     const p=loop(0,h-d),q=loop(.034,h)
     b.face(q,m)
     for(let j=0;j<4;j++){
       let k=(j+1)%4
       b.face([p[j],p[k],q[k],q[j]],j===2?steel:gun)
     }
   }
   // A row of roof penetrations becomes cut-out relief beside the shoulder.
   const middle=Math.floor(steps/2)
   if(inner===middle+1||inner===middle+(side===1?-1:-2)){
     const offset=row===0&&index===0?.293:.438+(index%2)*.131
     const h=.067
     patch(.056,offset-.199,.944,offset+.169,h,.126,oxide)
     patch(.145,offset-.17,.855,offset+.14,h+.029,.049,carbon)
     if(inner>middle){
       for(let j=0;j<7;j++){
         const v=offset-.144+j*.042
         patch(.19,v,.81,v+.024,h+.047,.025,j===5&&side>0?brass:steel)
       }
     }else{
       patch(.201,offset-.148,.799,offset+.117,h+.043,.041,ceramic)
       for(const i of [.297,.703])for(const j of [-.119,.089]) {
         b.rod(gun,loc(i,offset+j,h+.033),loc(i,offset+j,h+.059),.017,6)
       }
       patch(.27,offset-.033,.73,offset-.002,h+.068,.045,steel)
     }
   }
   // Folded eave beam and exposed triangular webs behind the shell.
   const a=row===0?.966:.943
   if(row<2){
     const A=loc(.013,a,-.079),B=loc(.987,a,-.079)
     const C=loc(.013,a-.022,-.201),D=loc(.987,a-.022,-.201)
     b.rod(oxide,C,D,.024,5)
     b.rod(steel,inner%2?A:B,inner%2?D:C,.015,5)
     b.rod(gun,A,C,.022,5)
   }
   // Hinges and captive catches along the hem.
   if(inner%2===0){
     patch(.203,.859,.797,.989,.038,.059,gun)
     b.rod(steel,loc(.094,.935,.047),loc(.906,.935,.047),.027,7)
     b.rod(inner===0?brass:oxide,loc(.274,.935,.047),loc(.589,.935,.047),.039,7)
   }
 }
 return {service,bridge,boiler,flywheel,pivot,yoke,arm,gauntlet,fist,thigh,greave,toe}
}
