import * as THREE from 'three';
import { parkedScooter, parkedBicycle } from './traffic-actors.js';

// A single shared, mipmapped grain field for painted steel, stone and paving.
// Projection in local metres keeps joints parallel to the kerb on diagonal roads.
export function createStreetMaterial() {
  const material = new THREE.MeshLambertMaterial();
  const bytes = new Uint8Array(256 ** 2);
  let seed = 841;
  for (let i = 0; i < bytes.length; ++i) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    bytes[i] = seed >>> 24;
  }
  const grain = new THREE.DataTexture(bytes, 256, 256, THREE.RedFormat);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.generateMipmaps = true;
  grain.magFilter = THREE.LinearFilter;
  grain.minFilter = THREE.LinearMipmapLinearFilter;
  grain.needsUpdate = true;
  material.addEventListener('dispose', () => grain.dispose());
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grainField = { value: grain };
    shader.vertexShader = 'varying vec3 vStone; varying vec2 vWalk; varying float vGround;\n' +
      shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        vec3 here = (instanceMatrix * vec4(transformed, 1.)).xyz;
        vec3 dim = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vStone = here;
        vWalk = (transformed.xz + .5) * dim.xz;
        vGround = dim.x > 1.95 && dim.y < .25 && dim.z > .95 && normal.y > .95 && here.y > .125 ? 1. : 0.;
      `);
    shader.fragmentShader = `
      varying vec3 vStone;
      varying vec2 vWalk;
      varying float vGround;
      uniform sampler2D grainField;
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      if (vStone.y > .102) {
        vec2 coord = vStone.xz + vec2(.42,1.) * vStone.y;
        float rough = texture2D(grainField, coord * .42).r;
        float stain = texture2D(grainField, coord * .021).r;
        float dust = texture2D(grainField, coord * .004).r;
        float contact = smoothstep(.12,1.1,vStone.y);
        float amount = .59 + .23 * contact + .23*(rough-.5) + .19*(stain-.5) + .26*(dust-.5);
        if (vGround > .5) {
          vec2 tiles = vWalk / vec2(.4,.8);
          vec2 fw = max(fwidth(tiles),vec2(.006));
          vec2 joint = abs(fract(tiles + .5)-.5);
          vec2 sep = smoothstep(vec2(0.), fw + .015, joint);
          float edge = mix(min(sep.x,sep.y), 1., smoothstep(.1,.47,max(fw.x,fw.y)));
          float slab = texture2D(grainField, (floor(tiles) + .5) / 256.).r;
          amount *= (.61 + .39*edge) * (.91+.33*slab);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb,vec3(.28,.56,.16))), .36);
        }
        diffuseColor.rgb *= amount;
      }
    `);
  };
  return material;
}

// Static positions, with near and far batches updated only when crossing the
// movement threshold. Physics is still registered by city.js at every site.
export function createParking(group) {
  const sites = [], batches = new Map();
  const pose = new THREE.Object3D();
  function add(x, z, yaw, seed, bicycle = false) {
    pose.position.set(x, bicycle ? .302 : .154, z);
    pose.rotation.set(0, yaw, bicycle ? 0 : -.084, 'YXZ');
    pose.updateMatrix();
    sites.push({ x, z, key: bicycle ? 8 : seed & 7, matrix: pose.matrix.clone() });
  }
  function batchFor(key, far) {
    const id = key + (far ? 10 : 0);
    if (batches.has(id)) return batches.get(id);
    const { geometry, material } = key === 8 ? parkedBicycle(far) : parkedScooter(key, far);
    const mesh = new THREE.InstancedMesh(geometry, material, sites.filter((p) => p.key === key).length);
    mesh.name = key === 8 ? '共享單車' : '路邊機車';
    mesh.receiveShadow = true;
    mesh.castShadow = !far;
    mesh.count = 0;
    group.add(mesh);
    batches.set(id, mesh);
    return mesh;
  }
  let lastX = Infinity, lastZ = Infinity, survey;
  function update({ x, z }, overview = false) {
    if (survey === overview && Math.hypot(x-lastX, z-lastZ) < 3) return;
    lastX = x;
    lastZ = z;
    survey = overview;
    for (const mesh of batches.values()) mesh.count = 0;
    for (const site of sites) {
      const distance = Math.hypot(site.x - x, site.z - z);
      if (distance > 156 && !overview) continue;
      const mesh = batchFor(site.key, overview || distance > 43);
      mesh.setMatrixAt(mesh.count++, site.matrix);
    }
    for (const mesh of batches.values()) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
    }
  }
  return { add, update };
}

// A shallow paved apron between the curb and the recessed shop entrances.
// Draw before the street to keep the horizon-sized base out of the depth buffer.
export function pavedApron(span) {
  const material = new THREE.MeshLambertMaterial({ color: 0x99968b, depthWrite: false });
  material.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec2 vPavement;\n' + s.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vPavement = vec2(position.x, position.y) * 2.;
    `);
    s.fragmentShader = 'varying vec2 vPavement;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 uv = vPavement;
      vec2 fw = max(fwidth(uv), vec2(.005));
      vec2 edge = smoothstep(vec2(0.),fw+.015,abs(fract(uv + .5)-.5));
      float grain = fract(sin(dot(floor(uv), vec2(34.8,12.3))) * 47395.25);
      float tile = (.61+.39*min(edge.x,edge.y))*(.81+.28*grain);
      diffuseColor.rgb *= mix(tile, .92, smoothstep(.08,.35,max(fw.x,fw.y)));
    `);
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(span, span, 96, 96), material);
  ground.rotation.x = -Math.PI/2;
  ground.renderOrder = -3;
  return ground;
}

// Bake warm spill onto the tiles once for all shop windows, independent of
// streaming order. A metre per texel is enough for diffuse light on pavement.
export function addShopLighting(group, lots, material, bounds) {
  const size = 1024;
  const origin = new THREE.Vector2(
    (bounds.minX + bounds.maxX - size) / 2,
    (bounds.minZ + bounds.maxZ - size) / 2,
  );
  const pixels = new Uint8Array(size * size);
  const lamps = [];
  for (const { x, z, a, w, d, eatery, office, seed } of lots) {
    if (office || (!eatery && seed % 4 === 0)) continue;
    const nx = Math.sin(a), nz = Math.cos(a);
    const bays = Math.max(1, Math.round(w / 6.25));
    for (let j = 0; j < bays; j++) {
      const along = w * ((j + .5) / bays - .5);
      const u = x + (d / 2 + .3) * nx + nz * along - origin.x;
      const v = z + (d / 2 + .3) * nz - nx * along - origin.y;
      const power = eatery ? 244 : 55 + (seed + j) % 95;
      for (let i = Math.floor(u) - 4; i <= u + 4; i++) {
        for (let k = Math.floor(v) - 4; k <= v + 4; k++) {
          const rr = (i + .5 - u) ** 2 + (k + .5 - v) ** 2;
          const id = i + k * size;
          pixels[id] = Math.min(255, pixels[id] + power * Math.exp(-rr / 5.2));
        }
      }
    }
    if (eatery) {
      for (const side of [-1,1]) {
        lamps.push([x + nx * (d / 2 + .9) + nz * w * side * .37,
          2.22, z + nz * (d / 2 + .9) - nx * w * side * .37]);
      }
    }
  }
  const glow = new THREE.DataTexture(pixels, size, size, THREE.RedFormat);
  glow.minFilter = glow.magFilter = THREE.LinearFilter;
  glow.needsUpdate = true;
  const compile = material.onBeforeCompile;
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    shader.uniforms.litPaving = { value: glow };
    shader.uniforms.pavingOrigin = { value: origin };
    shader.fragmentShader = 'uniform sampler2D litPaving; uniform vec2 pavingOrigin;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        if (vStone.y < 3.2) {
          float spill = texture2D(litPaving, (vStone.xz - pavingOrigin) / 1024.).r;
          outgoingLight += vec3(.21,.085,.023) * spill * (1. - smoothstep(.2,3.2,vStone.y));
        }
        #include <opaque_fragment>
      `);
  };
  material.addEventListener('dispose', () => glow.dispose());

  // A turned profile gives the lantern a ribbed paper body and brass caps.
  const profile = [new THREE.Vector2(.075, -.265), new THREE.Vector2(.075, -.23)];
  for (let i = 0; i <= 24; i++) {
    const t = i / 12 - 1;
    profile.push(new THREE.Vector2(.205 * Math.sqrt(1 - .8*t*t) - .009*(i%2), t*.23));
  }
  profile.push(new THREE.Vector2(.075,.23), new THREE.Vector2(.075,.27),
    new THREE.Vector2(.008,.27), new THREE.Vector2(.008,.48));
  const geometry = new THREE.LatheGeometry(profile, 14);
  const positions = geometry.attributes.position;
  const colours = new Float32Array(positions.count * 3);
  const tint = new THREE.Color();
  for (let i = 0; i < positions.count; i++) {
    const y = Math.abs(positions.getY(i));
    if (y >= .229) tint.setHex(0x694124);
    else tint.setRGB(1., .24 - .86*y, .016);
    tint.multiplyScalar(i % 2 ? .74 : 1).toArray(colours, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  const paper = new THREE.MeshBasicMaterial({ vertexColors: true });
  const lanterns = new THREE.InstancedMesh(geometry, paper, lamps.length);
  lanterns.name = '餐館簷下燈籠';
  const matrix = new THREE.Matrix4();
  lamps.forEach((pos, i) => lanterns.setMatrixAt(i, matrix.makeTranslation(...pos)));
  group.add(lanterns);
}
