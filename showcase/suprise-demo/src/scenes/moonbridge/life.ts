import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Position = [number, number, number];
type WalkerModel = 'riverside-walker' | 'evening-walker' | 'commuter';
type Route = { x: number; z: number; direction: 1 | -1; speed: number; scale: number; model: WalkerModel; phase: number };

const routes: Route[] = [
  { x: -1.58, z: 14.1, direction: 1, speed: .77, scale: 1.02, model: 'riverside-walker', phase: .19 },
  { x: .36, z: -3.5, direction: -1, speed: 2.4, scale: 1, model: 'commuter', phase: 0 },
  { x: 2.49, z: -11.1, direction: -1, speed: .87, scale: .98, model: 'evening-walker', phase: .54 },
  { x: 3.33, z: -11.8, direction: -1, speed: .86, scale: .95, model: 'riverside-walker', phase: .79 },
  { x: -2.43, z: -16.3, direction: 1, speed: 1.02, scale: .99, model: 'evening-walker', phase: .28 },
  { x: 1.79, z: -62, direction: 1, speed: .93, scale: .98, model: 'riverside-walker', phase: .62 },
];

function shadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  function softOval(x: number, y: number, width: number, height: number, opacity: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width, height);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, `rgba(2,2,8,${opacity})`);
    gradient.addColorStop(.52, `rgba(2,2,8,${opacity * .72})`);
    gradient.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  softOval(64, 135, 36, 113, .37);
  softOval(64, 152, 32, 45, .32);
  softOval(64, 178, 21, 30, .25);
  softOval(64, 24, 43, 18, .73);
  return new THREE.CanvasTexture(canvas);
}

function lampGlow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  gradient.addColorStop(0, 'rgba(255,250,235,1)');
  gradient.addColorStop(.05, 'rgba(255,200,145,1)');
  gradient.addColorStop(.15, 'rgba(255,67,27,.87)');
  gradient.addColorStop(.37, 'rgba(255,44,12,.24)');
  gradient.addColorStop(1, 'rgba(255,28,8,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 96);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function rod(start: Position, end: Position, radius: number, sides = 8) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = b.clone().sub(a);
  const geometry = new THREE.CylinderGeometry(radius, radius, direction.length(), sides, 1);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
  const middle = a.add(b).multiplyScalar(.5);
  return geometry.translate(middle.x, middle.y, middle.z);
}

function axleRing(radius: number, thickness: number, z: number, y = .342) {
  return new THREE.TorusGeometry(radius, thickness, 8, 56).rotateY(Math.PI / 2).translate(0, y, z);
}

function bicycle() {
  const bike = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color: 0x384853, metalness: .73, roughness: .29 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xa4adb0, metalness: .82, roughness: .33 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: .75 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x222225, roughness: .88 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb27f37, metalness: .39, roughness: .49 });
  function batch(parent: THREE.Group, pieces: THREE.BufferGeometry[], mat: THREE.Material) {
    const merged = mergeGeometries(pieces);
    const mesh = new THREE.Mesh(merged, mat);
    parent.add(mesh);
    pieces.forEach(piece => piece.dispose());
  }
  const front: Position = [0, .342, .56];
  const rear: Position = [0, .342, -.52];
  const crank: Position = [0, .33, .06];
  const seat: Position = [0, .747, -.145];
  const head: Position = [0, .81, .386];
  const crown: Position = [0, .687, .416];
  const painted = [rod(crank, seat, .021), rod(seat, head, .019), rod(crank, crown, .028), rod(head, crown, .024)];
  const bright: THREE.BufferGeometry[] = [
    rod(seat, [0,.822,-.178], .014), rod(head, [0,.94,.356], .016),
    rod([0,.94,.356], [0,.968,.467], .013), rod([-.245,.964,.47],[.245,.964,.47],.011),
    rod([-.235,.952,.464],[-.19,.907,.491],.006), rod([.235,.952,.464],[.19,.907,.491],.006),
    rod(front, [.085,.342,.56], .013), rod(rear, [.085,.342,-.52], .015),
  ];
  for (const side of [-1, 1]) {
    const dropout: Position = [side * .073,.342,-.52];
    const fork: Position = [side * .054,.342,.56];
    painted.push(rod(dropout, seat, .011),rod(dropout, crank, .013),rod(crown, fork, .013));
  }
  bright.push(rod([.062,.368,-.52],[.062,.402,.06],.004,6),rod([.062,.266,.06],[.062,.31,-.52],.004,6));
  batch(bike, painted, frame);
  batch(bike, bright, metal);
  const seatTop = new THREE.SphereGeometry(1, 16, 9).scale(.095,.038,.132).translate(0,.824,-.133);
  batch(bike, [
    seatTop, rod([-.262,.964,.47],[-.17,.964,.47],.018),
    rod([.17,.964,.47],[.262,.964,.47],.018),
    new THREE.BoxGeometry(.07,.036,.041).translate(0,.729,-.22),
  ], dark);
  const wheels: THREE.Group[] = [];
  for (const [,y,z] of [rear, front]) {
    const wheel = new THREE.Group();
    wheel.position.set(0, y, z);
    bike.add(wheel);
    wheels.push(wheel);
    batch(wheel, [axleRing(.326,.016,0,0)], rubber);
    const spokes = [axleRing(.305,.0065,0,0), rod([-.043,0,0],[.043,0,0],.020)];
    for (let i = 0; i < 28; i++) {
      const ang = i / 28 * Math.PI * 2;
      const x = i % 2 ? .032 : -.032;
      const anchor = ang + (i % 4 < 2 ? .64 : -.64);
      spokes.push(rod([x,.024*Math.cos(anchor),.024*Math.sin(anchor)],[0,.303*Math.cos(ang),.303*Math.sin(ang)],.00185,5));
    }
    batch(wheel, spokes, metal);
    batch(wheel, [new THREE.BoxGeometry(.008,.054,.013).translate(0,.215,-.095)], brass);
  }
  const chainring = axleRing(.069,.005,0,0).translate(.063,.33,.06);
  batch(bike,[chainring], metal);
  const arms = new THREE.Group();
  arms.position.set(...crank);
  bike.add(arms);
  batch(arms,[rod([.064,0,0],[.112,.158,0],.007),rod([-.064,0,0],[-.112,-.158,0],.007)],metal);
  const pedals: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(.076,.019,.061),dark);
    pedal.position.set(side*.137,side*.158,0);
    arms.add(pedal);
    pedals.push(pedal);
  }
  const rearLight = new THREE.Mesh(
    new THREE.BoxGeometry(.049,.019,.022),
    new THREE.MeshBasicMaterial({color: new THREE.Color(4,.025,.009), toneMapped:false}),
  );
  rearLight.position.set(0,.729,-.247);
  bike.add(rearLight);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map:lampGlow(), transparent:true, opacity:.77, depthWrite:false, toneMapped:false, blending:THREE.AdditiveBlending,
  }));
  halo.position.set(0,.729,-.266);
  halo.scale.set(.47,.47,1);
  bike.add(halo);
  const reflector = new THREE.Mesh(new THREE.BoxGeometry(.037,.026,.022),new THREE.MeshBasicMaterial({color:0xf4efdb}));
  reflector.position.set(0,.948,.488);
  bike.add(reflector);
  return { bike, animate(distance: number, phase: number) {
    wheels.forEach(wheel => { wheel.rotation.x = distance / .342; });
    arms.rotation.x = phase;
    pedals.forEach(pedal => { pedal.rotation.x = -phase; });
  }};
}

function detourWeight(z: number, centre: number, halfLength: number, approach: number) {
  const t = THREE.MathUtils.clamp((Math.abs(z-centre)-halfLength)/approach, 0, 1);
  return .5 + .5*Math.cos(t*Math.PI);
}

function detourWidth(z: number, cycling: boolean) {
  // Keep the entire bicycle clear before its front wheel reaches each obstruction.
  const island = .98*detourWeight(z, -12, 5.1, 5.4);
  const steelFoot = 2.28*detourWeight(z, -65.6, 4.7, 8);
  const approach = cycling ? 1.30*detourWeight(z, 22, 3.3, 4.6) : 0;
  return island + steelFoot + approach;
}

// Travel in both directions with a half-circle at each end, retaining position and heading through turns.
function followRoute(root: THREE.Object3D, route: Route, distance: number) {
  const low = -112, high = 30, radius = .28;
  const straight = high-low, turn = Math.PI*radius;
  const initial = route.direction === 1 ? route.z-low : straight+turn+high-route.z;
  const along = (initial+distance) % (2*(straight+turn));
  if (along < straight) {
    root.position.set(route.x,0,low+along); root.rotation.y = 0;
  } else if (along < straight+turn) {
    const angle=(along-straight)/radius;
    root.position.set(route.x+radius*(1-Math.cos(angle)),0,high+radius*Math.sin(angle)); root.rotation.y=angle;
  } else if (along < 2*straight+turn) {
    root.position.set(route.x+radius*2,0,high-(along-straight-turn)); root.rotation.y=Math.PI;
  } else {
    const angle=(along-2*straight-turn)/radius;
    root.position.set(route.x+radius*(1+Math.cos(angle)),0,low-radius*Math.sin(angle)); root.rotation.y=Math.PI+angle;
  }
  const {x,z} = root.position;
  // Retain the order of the lanes as the path narrows towards the railings.
  const shift = Math.sign(x)*(1-Math.min(Math.abs(x)/4.42,1));
  const cycling = route.model === 'commuter';
  root.position.x += shift*detourWidth(z,cycling);
  const slope = shift*(detourWidth(z+.05,cycling)-detourWidth(z-.05,cycling))/.10;
  root.rotation.y += Math.atan(slope);
}

export function buildLife(scene: THREE.Scene): (dt: number) => void {
  const loader = new GLTFLoader();
  const shade = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, toneMapped:false });
  const floor = new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const actors: Array<(dt:number)=>void> = [];
  for (const model of new Set(routes.map(route=>route.model))) {
    const uri = new URL(`../assets/moonbridge/life/${model}.glb`,document.baseURI).href;
    loader.load(uri, gltf => {
      for (const route of routes.filter(route => route.model === model)) {
        const actor = new THREE.Group();
        const person = cloneRig(gltf.scene);
        person.position.y = model === 'evening-walker' ? -.05 : model === 'riverside-walker' ? .009 : 0;
        actor.scale.setScalar(route.scale);
        actor.add(person);
        person.traverse(part => { if (part instanceof THREE.Mesh) part.castShadow = true; });
        const mixer = new THREE.AnimationMixer(person);
        const clip = gltf.animations[0];
        const action = mixer.clipAction(clip).play();
        action.time = route.phase*clip.duration;
        const cycle = model === 'commuter' ? bicycle() : undefined;
        if (cycle) actor.add(cycle.bike);
        scene.add(actor);
        const shadow = new THREE.Mesh(floor,shade);
        shadow.scale.set(cycle ? 1.32 : .91,1,cycle ? 2.90 : 2.45);
        shadow.rotation.y = -.87;
        scene.add(shadow);
        let distance=0;
        const advance = (dt:number) => {
          mixer.update(dt*(cycle ? 1.05 : route.speed/.98));
          distance += route.speed*dt;
          followRoute(actor,route,distance);
          cycle?.animate(distance,action.time/clip.duration*Math.PI*2);
          const offset = shadow.scale.z*.409;
          shadow.position.set(actor.position.x+Math.sin(shadow.rotation.y)*offset,.019,actor.position.z+Math.cos(shadow.rotation.y)*offset);
        };
        advance(0);
        actors.push(advance);
      }
    });
  }
  return dt => { actors.forEach(advance => advance(dt)); };
}
