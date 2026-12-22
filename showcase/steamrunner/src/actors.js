import * as T from 'three';
import {gauntlet} from './actorHands.js';
import {Forge, TAU, iron, ebony, steel, brass, bronze, gold, hide, leather, wool, black, silk, cord} from './actorForge.js';
export {createHunter} from './actorHunter.js';

const {damp,clamp,lerp}=T.MathUtils;
const sat=x=>clamp(x,0,1);

// The coat and lower body keep their own horizon, independent of camera pitch.
// Only the lower body moves into the frame during a feet-first slide.
function uniform(parent){
  const waist=new T.Group();
  parent.add(waist);
  const coat=new Forge();
  coat.loft(wool,[
    [0,-.25,.056,.197,.136,.37],[0,-.127,.041,.156,.118],
    [0,-.101,.042,.159,.112],[0,-.065,.04,.149,.119],
    [0,-.006,.039,.163,.122],[0,.097,.04,.17,.12],[0,.145,.041,.177,.14],
    [0,.217,.048,.191,.151],[0,.268,.039,.202,.163],[0,.443,.09,.229,.155,.45]
  ],16,.8);
  for(let i=0;i<3;i++){
    const y=.142+i*.049;
    coat.loft(i===1?ebony:iron,[[0,y,-.011,.148,.095,.5],[0,y+.02,-.013,.16,.113],[0,y+.061,-.011,.154,.109]],12,.68);
    coat.pipe(bronze,.005,[[-.116,y+.012,-.107],[0,y+.009,-.131],[.116,y+.012,-.107]],8);
  }
  for(const [y,m,r] of [[0,hide,.166],[.043,leather,.168],[.057,silk,.17],[.084,silk,.171]]) {
    coat.loft(m,[[0,y-.014,.036,r,.13,.7],[0,y,.035,r+.004,.136],[0,y+.021,.03,r,.13]],16,.77);
  }
  coat.band(brass,-.103,.044,.016,.023,0,.82,10);
  coat.band(ebony,-.115,.035,.011,.023,0,.83,10);
  coat.pin(gold,0,.024,-.122,.013,.017,.009,8,.5);
  for(const s of [-1,1]){
    for(let j=0;j<2;j++){
      const x=s*(.079+j*.067);
      coat.pin(leather,x,-.014,-.088+j*.026,.035,.069,.035,8,.5);
      coat.pin(hide,x,.016,-.119+j*.026,.036,.029,.014,8,.4);
      coat.pin(brass,x,.006,-.13+j*.026,.008,.008,.005,6);
    }
  }
  const chest=coat.mesh(waist);
  const boot=new Forge();
  boot.loft(wool,[
    [0,.04,0,.075,.087,.4],[0,-.11,0,.085,.104],[0,-.237,0,.077,.089],
    [0,-.27,-.01,.083,.093],[0,-.299,0,.063,.076],[0,-.354,0,.073,.082],
    [0,-.412,.01,.065,.067],[0,-.474,.011,.058,.067,.48]
  ],14);
  boot.loft(leather,[[0,-.16,0,.087,.099],[0,-.18,0,.086,.1],[0,-.21,0,.083,.099]],14);
  boot.pin(brass,0,-.184,-.102,.033,.022,.005,8,.28);
  boot.pin(iron,0,-.397,-.048,.067,.081,.055,12,.62);
  boot.pin(brass,0,-.392,-.098,.039,.054,.011,10,.66);
  boot.pin(ebony,0,-.39,-.106,.034,.049,.009,10,.66);
  boot.loft(leather,[
    [0,-.438,.014,.063,.069],[0,-.471,.02,.077,.077],
    [0,-.505,.024,.066,.071],[0,-.69,.024,.051,.049],
    [0,-.733,.018,.059,.052],[0,-.785,.012,.053,.054]
  ],14);
  boot.pin(black,0,-.821,-.045,.064,.047,.121,12,.63);
  boot.pin(iron,0,-.792,-.106,.067,.046,.069,12,.69);
  boot.pin(steel,0,-.797,-.135,.063,.036,.044,12,.66);
  const left=boot.mesh(waist),right=left.clone();
  waist.add(right);
  left.position.set(-.093,-.074,0);right.position.set(.093,-.074,0);
  return {waist,left,right,chest};
}

function mooringLine(group){
  const line=new Forge();
  line.pipe(hide,.012,[[0,-.88,0],[0,.88,0]]);
  for(let i=0;i<4;i++){
    const strand=[];
    for(let k=0;k<=320;k++){
      const a=(k/19+i*.25)*TAU;
      strand.push([.009*Math.sin(a),(k-160)*.005,.009*Math.cos(a)]);
    }
    line.pipe(i===2?hide:cord,.0077,strand,6);
  }
  for (const y of [-.18,.31]){
    line.pipe(iron,.0194,[[0,y-.032,0],[0,y+.032,0]],14);
    for(let k=-2;k<=2;k++) line.pipe(k===0?brass:bronze,.0213,[[0,y+k*.013-.005,0],[0,y+k*.013+.005,0]],14);
  }
  const mesh=line.mesh(group);
  mesh.position.z=-.531; mesh.visible=false;
  return mesh;
}

export function createArms(camera) {
  const group = new T.Group();
  group.name='Chronometer & harpoon';
  camera.add(group);
  const {left,right,waist,chest}=uniform(group), rope=mooringLine(group);
  const arms=[gauntlet(group,-1),gauntlet(group,1)];
  const [grapple,boiler]=arms;
  const target=new T.Vector3(), inverse=new T.Quaternion();
  let pump=0, pace=0;
  let phase=.42, run=0, sky=0, hook=0, slide=0, wall=0, roll=0;
  let pressure=1, fall=0, reach=0, thrust=0, impact=0, victory=0, caught=0;
  function update(p,t,dt) {
    const step=clamp(dt??1/60,0,.06);
    const speed=p.speed||0;
    const pitch=p.pitch||0;
    const gain=(v,next,k=15)=>damp(v,next,k,step);
    const air=!(p.ground||p.slide>.15||p.wall||p.mantle);
    slide=gain(slide,p.slide||0,21);
    sky=gain(sky,+air,9);
    wall=gain(wall,p.wall||0,13);
    hook=gain(hook,+!!p.hook,18);
    victory=gain(victory,+!!p.win,9);
    caught=gain(caught,+!!p.dead,10);
    reach=gain(reach,p.mantle||0,26);
    thrust=Math.max(gain(thrust,0,8),p.dash||0);
    impact=Math.max(gain(impact,0,12),p.land||0);
    pressure=gain(pressure,p.charge??1,17);
    fall=gain(fall,sat(-p.vy*.083),8);
    const across=(p.vx||0)*Math.cos(p.yaw||0)-(p.vs||0)*Math.sin(p.yaw||0);
    roll=gain(roll,clamp(across*.039,-.32,.32),9);
    const walking=sat(speed/10)*(1-slide)*(1-.77*air)*(1-Math.max(hook,reach,caught,victory));
    run=gain(run,walking,9);
    phase+=step*(4.2+Math.min(10,speed)*.84)*sat(speed*.52)*(1-slide*.86);
    const a=Math.sin(phase), b=Math.cos(phase), breath=Math.sin(t*2.89);
    // Ground gait is a separate layer. Leave the underlying aerial and
    // equipment poses running so the cable origin and jet never inherit it.
    const equipped=p.hook||p.dash>0||p.win||p.dead;
    const running=p.ground&&!p.wall&&!p.mantle&&!(p.slide>.05);
    const drive=running?sat((speed-1)/4)*(1-Math.max(hook,thrust,reach,slide)):0;
    pump=equipped?0:gain(pump,drive,running?13:22);
    pace=gain(pace,sat((speed-6)/6.7),12);
    const narrow=Math.min(1,camera.aspect/1.58);
    const framing=clamp(Math.tan(camera.fov*Math.PI/360)/.743,.82,1.18);
    waist.visible=pitch<-.45 || slide>.12;
    rope.visible=!!p.win;
    const swing=Math.sin(t*3.5)*.07*victory;
    rope.rotation.z=swing;
    if(waist.visible) {
      chest.scale.y=1-slide*.66;
      waist.rotation.set(-pitch*(1-.75*slide),.08*run*a,wall*.11);
      waist.position.set(0,-.77+.287*slide,.36-.376*slide).applyEuler(waist.rotation);
      left.rotation.set(.111+a*run*.53+sky*.47+slide*1.39,.11,-.047);
      right.rotation.set(.104-a*run*.53-sky*.31+slide*1.27,-.105,.047);
    }
    boiler.needle.rotation.z=2.38-4.76*pressure+.019*breath+.025*a*run;
    boiler.emit(thrust,t);
    grapple.jaws.visible=!p.hook;
    let hookYaw=.16,hookPitch=.15;
    if(p.hook?.isVector3) {
      camera.getWorldQuaternion(inverse).invert();
      camera.getWorldPosition(target);
      target.sub(p.hook).negate().applyQuaternion(inverse).normalize();
      hookYaw=clamp(target.x*.75+.075,-.32,.56);
      hookPitch=clamp(target.y*.66+.11,-.23,.67);
    }
    // The wrist is the root of each first-person rig. Relative displacements
    // avoid snapping when e.g. a wall run, dash and grapple overlap.
    for(let i=0;i<2;i++) {
      const {arm,digits}=arms[i];
      const side=i?1:-1;
      const beat=a*side, lift=b*side, brace=sat(wall*side), other=sat(-wall*side);
      let x=.246 + (i?-.005:.011) + .014*beat*run + .019*roll*side;
      let y=-.211 + (i?.026:-.012) + breath*.003 + (.037*beat+.013*lift)*run;
      let z=-.392 - .004*breath - (.054*beat-.013*lift)*run;
      let tilt=.139 + .16*lift*run, turn=(i?.439:.517) + .21*beat*run, twist=(i?.193:.108)+.118*lift*run;
      let grip=(i?.41:.63)+.165*run+.05*breath;
      // The opposite leg leads. Bent elbows carry the wrist forward and
      // inward on the upswing, then back past the hip on a lower arc.
      if(pump>.0001){
        const driveArm=beat*(.68+.32*pace);
        const lag=lift*(.68+.32*pace);
        x=lerp(x,.263-.037*driveArm-.016*lag+.019*roll*side,pump);
        y=lerp(y,-.253+.067*driveArm-.018*lag+.003*breath,pump);
        z=lerp(z,-.333-.063*driveArm-.016*lag,pump);
        tilt=lerp(tilt,.388+.261*driveArm-.042*lag,pump);
        turn=lerp(turn,.255+.057*driveArm-.052*lag,pump);
        twist=lerp(twist,-1.31+.218*driveArm+.083*lag,pump);
      }
      x+=.039*sky+.009*fall; y+=.03*sky+.019*fall; z-=.055*sky;
      tilt+=sky*(.07+.12*side)+.23*fall; turn-=sky*.265; twist+=sky*.27;
      grip-=sky*.57;
      x+=brace*.079+other*.021; y+=brace*.111-other*.017; z-=brace*.071;
      turn-=brace*.91+other*.19; tilt+=brace*.38; twist+=brace*1.69;
      grip-=brace*.63;
      x+=slide*(i?.008:.052); y+=slide*(i?.018:-.029); z+=slide*(i?.014:-.035);
      turn+=slide*(i?.45:-.82); twist+=slide*(i?.39:.46); grip-=slide*.52;
      x-=impact*.024; y-=impact*.062; z-=impact*.047;
      tilt-=impact*.22; grip-=impact*.43;
      x-=reach*.075; y+=reach*.085; z-=reach*.059;
      turn=lerp(turn,.35,reach); tilt=lerp(tilt,.264,reach); twist=lerp(twist,.11,reach);
      grip=lerp(grip,.19,reach);
      if(!i){
        x=lerp(x,.147,hook); y=lerp(y,-.119+hookPitch*.071,hook); z=lerp(z,-.485,hook);
        turn=lerp(turn,hookYaw,hook); tilt=lerp(tilt,hookPitch,hook); twist=lerp(twist,-.1,hook);
        grip=lerp(grip,.81,hook);
      }else{
        x-=thrust*.035; y+=thrust*.069; z+=thrust*.054; tilt+=.24*thrust;
        turn+=.133*thrust; twist+=.114*thrust; grip=lerp(grip,.91,thrust);
      }
      const finalPose=Math.max(caught,victory);
      x=lerp(x,.045+.167*caught,finalPose);
      y=lerp(y,.026+.062*side-.15*caught,finalPose); z=lerp(z,-.443,finalPose);
      turn=lerp(turn,.29,finalPose); tilt=lerp(tilt,.712,finalPose); twist=lerp(twist,-.93,finalPose);
      grip=lerp(grip,.92*victory,finalPose);
      arm.position.set(side*x*narrow*framing-(y+.061)*swing,y*framing,z);
      arm.rotation.set(tilt,side*turn,side*twist+roll*.21,'YXZ');
      const fist=pump*(1-impact)*(1-.36*sky);
      digits.morphTargetInfluences[0]=sat(grip)*(1-fist);
      digits.morphTargetInfluences[1]=fist;
    }
  }
  return {group,update,muzzle:grapple.muzzle};
}
