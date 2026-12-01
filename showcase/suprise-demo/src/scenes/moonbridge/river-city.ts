import * as T from 'three';
import { GeometryBatch, seededRandom } from '../../shared/geometry';
import type { Obstacle, WalkSurface } from '../../shared/types';

type Point = [number, number, number];
const random = seededRandom(9713);
const range = (a: number, b: number) => a + random() * (b - a);
export const riverAsset = (path: string) => new URL('../assets/' + path, document.baseURI).href;
function texture(path: string, repeat = false) {
  const map = new T.TextureLoader().load(riverAsset(path));
  map.colorSpace = T.SRGBColorSpace;
  if (repeat) map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

// The river widens by the park and turns at the eastern end of the waterfront.
function bank(x: number, side: number) {
  const bend = Math.sin(x / 98) * 12 + Math.sin(x / 252) * 15;
  return (side > 0 ? 32 : -118) + bend + side * 7 * (1 - Math.cos(x / 82));
}

export function towpaths(): WalkSurface[] {
  return [-1, 1].map(side => ({
    x: 0, z: bank(0, side), w: 216, d: 95, y: -.035,
    heightAt(x: number, z: number) {
      const t = (z - bank(x, side)) * side;
      if (t >= .1 && t <= 4.52) return -.035;
      // The last section of bridge overlaps the sloping stone at the entrance.
      if (Math.abs(x) <= 4.72 && t >= -1.45 && t < .1) return -.035 + (t - .1) * (.605 / 2.1);
      return undefined;
    },
  }));
}

class Faces {
  positions: number[] = [];
  uvs: number[] = [];
  colors: number[] = [];
  indices: number[] = [];
  quad(corners: Point[], uv: number[], tint: T.Color) {
    const first = this.positions.length / 3;
    for (const p of corners) {
      this.positions.push(...p);
      this.colors.push(tint.r, tint.g, tint.b);
    }
    this.uvs.push(...uv);
    this.indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  mesh(mat: T.Material) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    return new T.Mesh(geometry, mat);
  }
}

function atlasUV(index: number, cols: number, rows: number) {
  const c = index % cols, r = Math.floor(index / cols);
  const x0 = (c + .008) / cols, x1 = (c + .992) / cols;
  const y0 = 1 - (r + .992) / rows, y1 = 1 - (r + .008) / rows;
  return [x0, y0, x1, y0, x1, y1, x0, y1];
}

export function buildCity(scene: T.Scene, obstacles: Obstacle[]) {
  const group = new T.Group();
  group.name = '兩岸河濱公園與住宅街廓';
  const details = new GeometryBatch();
  const apartment = new Faces(), office = new Faces(), foliage = new Faces();
  const meadow = new Faces(), masonry = new Faces(), paving = new Faces();
  const farQuays = new Faces();
  const metal = new T.MeshStandardMaterial({color: 0x494b4a, roughness: .76, metalness: .35});
  const cornice = new T.MeshBasicMaterial({color: 0x222124});
  const rooftop = new T.MeshBasicMaterial({color: 0x17191d});
  const rooftopLight = new T.MeshBasicMaterial({color: new T.Color(1.15,.80,.43)});
  const warm = new T.MeshBasicMaterial({color: new T.Color(2.5,1.9,1.1)});
  const cool = new T.MeshBasicMaterial({color: new T.Color(1.7,2.05,1.92)});
  const lawnMap = texture('hanami/promenade-meadow.webp', true);
  const stoneMap = texture('hanami/promenade-masonry.webp', true);
  const pathMap = texture('shared/concrete-color.jpg', true);
  const glowPositions: number[] = [], glowColors: number[] = [], glowSizes: number[] = [];
  const glow = (x: number, y: number, z: number, color: T.Color, size: number) => {
    glowPositions.push(x,y,z); glowColors.push(color.r,color.g,color.b); glowSizes.push(size);
  };
  // Facades are measured in storeys and bays. The atlas contains sixteen
  // individual floors, so even the shortest waterfront shed has windows at scale.
  const fenestration = seededRandom(1171);
  const borough = (low: number, high: number) => T.MathUtils.lerp(low, high, fenestration());
  const balconySteel = new T.MeshBasicMaterial({color:0x484947});
  const accent = new T.MeshBasicMaterial({color:new T.Color(.70,.55,.33)});
  function building(x: number, z: number, w: number, d: number, h: number, angle: number, residential = false) {
    const cs = Math.cos(angle), sn = Math.sin(angle);
    const corner = (u: number, y: number, v: number): Point => [x + u*cs + v*sn, y, z - u*sn + v*cs];
    const type = Math.floor(fenestration()*8);
    const wall = residential || fenestration()<.88 ? apartment : office;
    const colsWide = borough(1.8, 2.7);
    const floors = Math.max(1,Math.round(h/borough(2.35,2.9)));
    const floorH = h/floors;
    const footprint = [[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]];
    const shade = borough(.77,1.24);
    for(let f=0;f<4;f++) {
      const a=footprint[f], b=footprint[(f+1)%4];
      const bays = Math.max(2,Math.round((f%2 ? d:w)/colsWide));
      const frontShade = shade*[1,.68,.84,.78][f];
      const tint = new T.Color(frontShade,frontShade*borough(.89,1.04),frontShade*borough(.87,1.06));
      const vRows = Math.min(floors,16);
      const rowStart = Math.floor(fenestration()*(17-vRows));
      for(let col=0;col<bays;col+=8) {
        const columns = Math.min(8,bays-col);
        const colStart = Math.floor(fenestration()*(9-columns));
        const ax=T.MathUtils.lerp(a[0],b[0],col/bays),az=T.MathUtils.lerp(a[1],b[1],col/bays);
        const bx=T.MathUtils.lerp(a[0],b[0],(col+columns)/bays),bz=T.MathUtils.lerp(a[1],b[1],(col+columns)/bays);
        const u0=(type%4+(colStart+.03)/8)/4,u1=(type%4+(colStart+columns-.03)/8)/4;
        const v0=1-(Math.floor(type/4)+(rowStart+vRows-.025)/16)/2,v1=1-(Math.floor(type/4)+(rowStart+.025)/16)/2;
        const uv=wall===apartment ? [u0,v0,u1,v0,u1,v1,u0,v1] : [col/10,.13,(col+columns)/10,.13,(col+columns)/10,.13+floors/13,col/10,.13+floors/13];
        wall.quad([corner(ax,.06,az),corner(bx,.06,bz),corner(bx,h,bz),corner(ax,h,az)],uv,tint);
      }
    }
    details.at(x,z,angle,()=>{
      details.box(w+.26,.28,d+.26,0,h,0,cornice);
      const penthouseH = Math.min(3.2,h*.095);
      const penthouseW=w*borough(.24,.53),penthouseD=d*borough(.27,.50);
      const penthouseX=w*borough(-.18,.23),penthouseZ=d*borough(-.18,.18);
      details.box(penthouseW,penthouseH,penthouseD,penthouseX,h+penthouseH/2,penthouseZ,rooftop);
      details.box(penthouseW+.11,.14,penthouseD+.13,penthouseX,h+penthouseH,penthouseZ,cornice);
      if (h>13 && fenestration()<.67) {
        const r=borough(.54,.95);
        details.cylinder(r,r,1.5,-w*.32,h+.91,-d*.22,metal,10);
        details.cylinder(.16,r,.18,-w*.32,h+1.75,-d*.22,metal,10);
      }
      if(h>14 && fenestration()<.35) {
        details.box(w*.90,.095,.16,0,h-.16,d/2+.04,rooftopLight);
        details.box(.15,.095,d*.88,w/2+.04,h-.16,0,rooftopLight);
        if(fenestration()<.47) {
          details.box(penthouseW,.10,.10,penthouseX,h+penthouseH-.02,penthouseZ+penthouseD/2,accent);
        }
      }
      if(h>11 && wall===apartment) {
        const terrace = type===1 || type===3 || type===5 || residential;
        for(const side of [-1,1]){
          const balconyW = w*borough(.19,.38), xOffset=w*side*.28;
          for(let floor=1;floor<floors;floor++){
            const y=floor*floorH;
            if(terrace) {
              details.box(balconyW,.14,.69,xOffset,y,d/2+.20,cornice);
              details.box(balconyW,.09,.12,xOffset,y+.71,d/2+.50,balconySteel);
            } else if(floor%2===0 && side===1) {
              details.box(w*.97,.09,.20,0,y,d/2+.04,cornice);
            }
          }
        }
        for(const offset of [-.47,.47]) {
          details.box(.15,h,.23,w*offset,h/2,d/2,cornice);
        }
      }
    });
  }
  function tree(x: number,z: number, floor: number,height: number, lamp: number) {
    const type = [0,2,3,6][Math.floor(random()*4)];
    const uv=atlasUV(type,4,2);
    const width=height*range(.83,1.2), heading=range(0,Math.PI);
    const tint=new T.Color(.058+lamp*.070,.073+lamp*.074,.083+lamp*.033);
    for(let plane=0;plane<2;plane++) {
      const az=heading+plane*Math.PI*.5;
      const dx=Math.cos(az)*width/2,dz=Math.sin(az)*width/2;
      foliage.quad([[x-dx,floor,z-dz],[x+dx,floor,z+dz],[x+dx,floor+height,z+dz],[x-dx,floor+height,z-dz]],uv,tint);
    }
  }
  for(const side of [-1,1]) {
    // Sloped stone revetment, riparian verge, paved towpath and flood terrace.
    // Bridge abutments meet the flat crest of the embankment at their thresholds.
    const levels=[[-12,-5.68,masonry],[-4,-1.24,masonry],[-2,-.64,meadow],[.1,-.035,paving],[5,-.035,meadow],[16,.10,paving],[20,.1,meadow],[56,.20,meadow],[330,.20,meadow]] as const;
    for(let x=-580;x<580;x+=5) {
      for(let r=0;r<levels.length-1;r++) {
        const [a,ya,faces]=levels[r], [b,yb]=levels[r+1];
        const xEnd=x+5;
        const shore=(xx:number,t:number)=>bank(xx,side)+side*t;
        const shade=.88+.12*Math.sin(x*.032+r);
        faces.quad([[x,ya,shore(x,a)], [xEnd,ya,shore(xEnd,a)], [xEnd,yb,shore(xEnd,b)], [x,yb,shore(x,b)]],
          [x/5,a/5,xEnd/5,a/5,xEnd/5,b/5,x/5,b/5],new T.Color(shade,shade,shade));
      }
    }
    for(let x=-510;x<510;x+=range(6,14)) {
      const row=range(5.3,14.8),tx=x+range(-2,2);
      if (Math.abs(tx)<9) continue;
      const lamp=Math.max(0, 1-Math.abs((x+60)%26-13)/7);
      tree(tx,bank(tx,side)+side*row,.08,range(4.1,9),lamp);
      if(random()<.5) tree(x-1,bank(x,side)+side*range(26,38),.15,range(6,12),0);
    }
    for(let x=-505; x<510;x+=22.6) {
      if(Math.abs(x)<7) continue;
      const z=bank(x,side)+side*4.7, h=range(3,3.8);
      if (Math.abs(x) <= 110) obstacles.push({x, z, w: .20, d: .20, h});
      details.cylinder(.055,.10,h,x,h/2,z,metal,6);
      details.box(.84,.15,.32,x+.29,h,z,metal);
      const lamp=random()<.34?warm:cool;
      details.box(.42,.095,.21,x+.52,h-.108,z,lamp);
      glow(x+.52,h-.14,z,lamp.color,.6);
    }
    // Warm pools between the taller lamps mark landings and towpath steps in
    // small uneven groups. Each light is attached to a waist-high bollard.
    const bollardGlow = [new T.Color(2.8,1.85,.88), new T.Color(2.4,2.18,1.60), new T.Color(1.8,1.98,1.77)];
    for(let cluster=-390;cluster<390;cluster+=borough(12,30)) {
      const count=1+Math.floor(borough(0,4));
      const spacing=borough(1.6,4.8);
      for(let n=0;n<count;n++) {
        const x=cluster+n*spacing;
        if(Math.abs(x)<6.5)continue;
        const z=bank(x,side)+side*borough(.7,2.2);
        if (Math.abs(x) <= 110) obstacles.push({x, z, w: .21, d: .19, h: .76});
        details.box(.13,.74,.14,x,.34,z,metal);
        details.box(.21,.08,.19,x,.72,z,warm);
        glow(x,.76,z,bollardGlow[Math.floor(borough(0,bollardGlow.length))],borough(.31,.72));
      }
    }
    for(let lane=0;lane<3;lane++) {
      let x=-470+range(0,25);
      while (x<475) {
        const w=range(8,24),d=range(8,20);
        const zz=bank(x,side)+side*(lane*45+41+d/2+range(0,17) + (side>0 ? 21:0));
        const h=range(4,12)+(random()<[.18,.52,.44][lane]?range(4,24):0);
        const leftOfEntry=Math.abs(x)<16 && lane===0;
        if(!leftOfEntry) building(x,zz,w,d,h,range(-.16,.16));
        x+=w+range(6,17);
      }
    }
    // Low warehouses / boathouses along a few sections of the public quay.
    for(const x of [-223,-128,59,178,297]) {
      const z=bank(x,side)+side*23;
      building(x,z,range(9,17),range(5,8),range(3,5),range(-.06,.06),true);
    }
  }
  building(122,-167,14,12,35,.045,true);
  building(94,-181,11,10,20,-.075,true);
  building(101,-192,12,12,24,.12,true);
  building(-82,-181,11,10,18,-.11,true);
  building(-34,-196,8,12,15,.085,true);
  building(-26,-188,7,8,13,-.07,true);
  building(17,-195,9,12,17,-.06,true);
  building(28,-191,12,14,18,.10,true);
  // Seven individually masked fragments from the reference each occupy a
  // distinct block, nested between the modelled parks and residential streets.
  // The folded elevations follow the quay instead of turning toward the camera.
  const fragments = [
    { tile:0, px:116, py:62, x:-160, z:-217, scale:.31, angle:.14 },
    { tile:1, px:86, py:63, x:-102, z:-171, scale:.27, angle:.11 },
    { tile:2, px:50, py:66, x:-62, z:-199, scale:.32, angle:-.13 },
    { tile:3, px:87, py:50, x:-31, z:-161, scale:.24, angle:-.10 },
    { tile:4, px:69, py:81, x:37, z:-169, scale:.26, angle:.06 },
    { tile:5, px:52, py:74, x:80, z:-211, scale:.26, angle:.10 },
    { tile:6, px:86, py:99, x:97, z:-173, scale:.24, angle:-.18 },
  ];
  for(const {tile,px,py,x,z,scale,angle} of fragments) {
    const left=((tile%4)*144+4.4)/576;
    const right=((tile%4)*144+3.6+px)/576;
    const top=1-(Math.floor(tile/4)*128+4.4)/256;
    const bottom=1-(Math.floor(tile/4)*128+3.6+py)/256;
    const tint=new T.Color(1.46,1.40,1.30);
    const foot=-.03, roof=foot+py*scale;
    const p=(u:number,y:number):Point=>{
      const along=(u-.5)*px*scale;
      const setback=Math.abs(u-.47)*1.75;
      return [x+along*Math.cos(angle)+setback*Math.sin(angle),y,z-along*Math.sin(angle)+setback*Math.cos(angle)];
    };
    for(const [u0,u1] of [[0,.47],[.47,1]]) {
      const a=T.MathUtils.lerp(left,right,u0),b=T.MathUtils.lerp(left,right,u1);
      farQuays.quad([p(u0,foot),p(u1,foot),p(u1,roof),p(u0,roof)],[a,bottom,b,bottom,b,top,a,top],tint);
    }
  }
  group.add(farQuays.mesh(new T.MeshBasicMaterial({map:texture('moonbridge/river-quays.webp'),
    alphaTest:.5,vertexColors:true,side:T.DoubleSide,toneMapped:false})));
  // Thin tree-covered hills close the long downriver views beyond the parks.
  const hills=new Faces();
  for(let layer=0;layer<2;layer++){
    const radius=455+layer*117;
    const tint=new T.Color(layer?0x171e2a:0x101923);
    function crest(a:number):Point {
      const lumps=Math.pow(Math.abs(Math.sin(a)),2.7);
      const height=4+lumps*(8+12*Math.pow(Math.sin(a*3.0-.2),2)+3*Math.sin(12*a+.5*layer)+1.2*Math.sin(35*a));
      return [Math.sin(a)*radius,height+3*layer,-42-Math.cos(a)*radius];
    }
    for(let i=0;i<220;i++){
      const left=crest(i/220*2*Math.PI),right=crest((i+1)/220*2*Math.PI);
      hills.quad([[left[0],-10,left[2]],[right[0],-10,right[2]],right,left], [0,0,1,0,1,1,0,1],tint);
    }
  }
  group.add(hills.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false,fog:false})));
  group.add(apartment.mesh(new T.MeshBasicMaterial({map:texture('moonbridge/river-elevations.webp'),vertexColors:true})));
  group.add(office.mesh(new T.MeshBasicMaterial({map:texture('neo-taipei/facade.jpg',true),vertexColors:true})));
  group.add(foliage.mesh(new T.MeshBasicMaterial({map:texture('hanami/promenade-copse.webp'),vertexColors:true,alphaTest:.46,side:T.DoubleSide})));
  for(const [faces,map,color] of [[masonry,stoneMap,0x625c58],[meadow,lawnMap,0x526454],[paving,pathMap,0x93908b]] as const){
    group.add(faces.mesh(new T.MeshStandardMaterial({map,color,roughness:.92,vertexColors:true,side:T.DoubleSide})));
  }
  details.flush(group);
  group.traverse(obj=>{obj.castShadow=false;});
  const lamps=new T.BufferGeometry();
  lamps.setAttribute('position',new T.Float32BufferAttribute(glowPositions,3));
  lamps.setAttribute('color',new T.Float32BufferAttribute(glowColors,3));
  lamps.setAttribute('size',new T.Float32BufferAttribute(glowSizes,1));
  const glowMat = new T.ShaderMaterial({
    vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute float size;
      varying vec3 tint;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(2.+490.*size / max(1.,-p.z),2.2,13.);
        tint=color;
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        float alpha=max(0.,exp(-4.*d)-.018);
        gl_FragColor=vec4(tint,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  group.add(new T.Points(lamps,glowMat));
  scene.add(group);
}
