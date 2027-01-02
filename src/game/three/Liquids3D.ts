/**
 * Água e lava vivas: ondas, reflexo do céu, brilho do sol e espuma na margem;
 * lava que escorre com crosta, fendas incandescentes, bolhas e fagulhas.
 */
import * as THREE from 'three';
import { cornerShore } from '../world/Liquids';

export const LIQUID_LEVEL = -0.14;

/** Altura da onda (mesma conta do shader), para boiar junto. */
export function waveHeight(x: number, z: number, t: number): number {
  return 0.028 * Math.sin(x * 1.7 + t * 1.6) + 0.022 * Math.sin(z * 2.3 - t * 1.9) + 0.016 * Math.sin((x + z) * 3.1 + t * 2.6);
}

export interface LiquidUniforms {
  [name: string]: THREE.IUniform;
  uTime: { value: number };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uSky: { value: THREE.Color };
  uLight: { value: THREE.Color };
}

export function createLiquidUniforms(): LiquidUniforms {
  return {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() },
    uSunColor: { value: new THREE.Color(0xffe6c2) },
    uSky: { value: new THREE.Color(0x8fc7ff) },
    uLight: { value: new THREE.Color(0xffffff) },
  };
}

const NOISE = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return 0.55 * noise(p) + 0.3 * noise(p * 2.03 + 7.1) + 0.15 * noise(p * 4.01 + 3.7); }
`;

const VERTEX = (wave: string) => /* glsl */ `
#include <fog_pars_vertex>
uniform float uTime;
attribute float aShore;
varying vec3 vWorld;
varying float vShore;
void main() {
  vec3 p = position;
  float x = p.x, z = p.z, t = uTime;
  p.y += (${wave}) * smoothstep(0.0, 0.34, aShore);
  vShore = aShore;
  vWorld = (modelMatrix * vec4(p, 1.0)).xyz;
  vec4 mvPosition = viewMatrix * vec4(vWorld, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const WATER_FRAGMENT = /* glsl */ `
#include <fog_pars_fragment>
uniform float uTime;
uniform vec3 uSunDir, uSunColor, uSky, uLight;
varying vec3 vWorld;
varying float vShore;
${NOISE}
float ripple(vec2 p) {
  return noise(p * 2.1 + vec2(uTime * 0.55, uTime * 0.31)) + 0.6 * noise(p * 4.3 - vec2(uTime * 0.72, -uTime * 0.44));
}
void main() {
  vec2 p = vWorld.xz;
  float t = uTime;
  // inclinação das ondas grandes (derivada da altura) + marolas
  float dx = 0.048 * cos(p.x * 1.7 + t * 1.6) + 0.05 * cos((p.x + p.y) * 3.1 + t * 2.6);
  float dz = 0.05 * cos(p.y * 2.3 - t * 1.9) + 0.05 * cos((p.x + p.y) * 3.1 + t * 2.6);
  float r = ripple(p);
  dx += (ripple(p + vec2(0.08, 0.0)) - r) * 0.55;
  dz += (ripple(p + vec2(0.0, 0.08)) - r) * 0.55;
  vec3 n = normalize(vec3(-dx, 1.0, -dz));
  vec3 v = normalize(cameraPosition - vWorld);
  float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.0);

  vec3 shallow = vec3(0.04, 0.36, 0.38);
  vec3 deep = vec3(0.005, 0.075, 0.2);
  vec3 color = mix(shallow, deep, smoothstep(0.05, 0.85, vShore)) * uLight;
  // redes de luz no raso
  float c = 1.0 - abs(noise(p * 3.0 + vec2(t * 0.4, -t * 0.25)) - noise(p * 3.0 - vec2(t * 0.3, t * 0.38) + 4.0)) * 3.2;
  color += vec3(0.22, 0.5, 0.45) * pow(clamp(c, 0.0, 1.0), 4.0) * (1.0 - smoothstep(0.2, 0.8, vShore)) * uLight;
  color = mix(color, uSky, clamp(fresnel * 0.85 + 0.04, 0.0, 0.8));
  float glint = pow(max(dot(reflect(-uSunDir, n), v), 0.0), 120.0);
  color += uSunColor * glint * 2.2;
  color += uSunColor * smoothstep(1.3, 1.5, r) * 0.12;

  // espuma: faixa irregular na margem e anéis que vão e vêm
  float edge = vShore + (fbm(p * 2.6 + vec2(t * 0.25, t * 0.18)) - 0.5) * 0.34;
  float foam = 1.0 - smoothstep(0.03, 0.17, edge);
  foam += smoothstep(0.82, 1.0, sin(edge * 34.0 - t * 2.4)) * (1.0 - smoothstep(0.12, 0.42, edge)) * 0.6;
  foam = clamp(foam * (0.6 + noise(p * 9.0 + t) * 0.7), 0.0, 1.0);
  color = mix(color, vec3(0.85, 0.94, 0.97) * uLight, foam);

  float alpha = mix(0.68, 0.94, smoothstep(0.0, 0.8, vShore));
  gl_FragColor = vec4(color, max(alpha, foam));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

const LAVA_FRAGMENT = /* glsl */ `
#include <fog_pars_fragment>
uniform float uTime;
varying vec3 vWorld;
varying float vShore;
${NOISE}
void main() {
  vec2 p = vWorld.xz * 0.85;
  float t = uTime * 0.16;
  vec2 warp = vec2(fbm(p + t), fbm(p - t + 5.2));
  float n = fbm(p * 1.2 + warp * 1.9 + vec2(t, -t * 0.6));
  float pulse = 0.85 + 0.15 * sin(uTime * 1.7 + n * 9.0);
  float crust = smoothstep(0.5, 0.66, n);
  float crack = 1.0 - smoothstep(0.0, 0.07, abs(n - 0.5));
  vec3 molten = mix(vec3(0.75, 0.05, 0.0), vec3(1.5, 0.38, 0.0), smoothstep(0.22, 0.5, n));
  vec3 color = mix(molten * pulse, vec3(0.06, 0.018, 0.012), crust);
  color += vec3(2.2, 1.05, 0.12) * crack * pulse;
  color += vec3(1.6, 0.5, 0.02) * (1.0 - smoothstep(0.0, 0.34, vShore)) * (0.5 + 0.5 * noise(p * 5.0 + uTime));
  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

export function createLiquidMaterial(kind: 'water' | 'lava', uniforms: LiquidUniforms): THREE.ShaderMaterial {
  const water = kind === 'water';
  const material = new THREE.ShaderMaterial({
    // as uniformes de luz são compartilhadas; as de neblina o renderizador preenche
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...uniforms },
    vertexShader: VERTEX(
      water
        ? '0.028 * sin(x * 1.7 + t * 1.6) + 0.022 * sin(z * 2.3 - t * 1.9) + 0.016 * sin((x + z) * 3.1 + t * 2.6)'
        : '0.035 * sin(x * 1.1 + t * 0.7) + 0.03 * sin(z * 1.4 - t * 0.9)'
    ),
    fragmentShader: water ? WATER_FRAGMENT : LAVA_FRAGMENT,
    transparent: water,
    depthWrite: !water,
    fog: true,
  });
  return material;
}

/** Malha das células `cells` (pares tx,tz), com a distância da margem por vértice. */
export function buildLiquidGeometry(cells: number[], dist: Uint8Array, cols: number, sub: number): THREE.BufferGeometry {
  const per = (sub + 1) * (sub + 1);
  const count = cells.length / 2;
  const position = new Float32Array(count * per * 3);
  const shore = new Float32Array(count * per);
  const index: number[] = [];
  let v = 0;
  for (let c = 0; c < count; c++) {
    const tx = cells[c * 2];
    const tz = cells[c * 2 + 1];
    const s00 = cornerShore(dist, cols, tx, tz);
    const s10 = cornerShore(dist, cols, tx + 1, tz);
    const s01 = cornerShore(dist, cols, tx, tz + 1);
    const s11 = cornerShore(dist, cols, tx + 1, tz + 1);
    const first = v;
    for (let j = 0; j <= sub; j++)
      for (let i = 0; i <= sub; i++, v++) {
        const u = i / sub;
        const w = j / sub;
        position.set([tx + u, LIQUID_LEVEL, tz + w], v * 3);
        shore[v] = (s00 * (1 - u) + s10 * u) * (1 - w) + (s01 * (1 - u) + s11 * u) * w;
      }
    for (let j = 0; j < sub; j++)
      for (let i = 0; i < sub; i++) {
        const a = first + j * (sub + 1) + i;
        const b = a + sub + 1;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('aShore', new THREE.BufferAttribute(shore, 1));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return geometry;
}

const BUBBLES = 16;
const EMBERS = 70;
const RINGS = 5;
const dummy = new THREE.Object3D();

/** Bolhas e fagulhas sobre a lava perto do herói; anéis na água ao redor de quem nada. */
export class LiquidFx {
  readonly root = new THREE.Group();
  private bubbles: THREE.InstancedMesh;
  private embers: THREE.InstancedMesh;
  private rings: THREE.Mesh[] = [];
  private bubbleState = Array.from({ length: BUBBLES }, () => ({ x: 0, z: 0, age: 9, life: 1, size: 0.1 }));
  private emberState = Array.from({ length: EMBERS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 9, life: 1 }));
  private spots: Array<[number, number]> = [];
  private spotKey = '';
  private ringClock = 0;

  constructor(private readonly map: Uint8Array, private readonly cols: number) {
    this.bubbles = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.4, 0.02) }),
      BUBBLES
    );
    this.embers = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(1),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.8, 0.1), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }),
      EMBERS
    );
    const ring = new THREE.RingGeometry(0.82, 1, 28);
    ring.rotateX(-Math.PI / 2);
    for (let i = 0; i < RINGS; i++) {
      const mesh = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0, depthWrite: false }));
      mesh.visible = false;
      mesh.renderOrder = 3;
      this.rings.push(mesh);
      this.root.add(mesh);
    }
    this.bubbles.frustumCulled = false;
    this.embers.frustumCulled = false;
    this.root.add(this.bubbles, this.embers);
  }

  private findSpots(x: number, z: number): void {
    const cx = Math.floor(x);
    const cz = Math.floor(z);
    const key = `${cx >> 2},${cz >> 2}`;
    if (key === this.spotKey) return;
    this.spotKey = key;
    this.spots = [];
    for (let tz = cz - 14; tz <= cz + 14; tz++)
      for (let tx = cx - 14; tx <= cx + 14; tx++)
        if (tx >= 0 && tz >= 0 && tx < this.cols && this.map[tz * this.cols + tx] === 2) this.spots.push([tx, tz]);
  }

  private spot(): [number, number] {
    const [tx, tz] = this.spots[Math.floor(Math.random() * this.spots.length)];
    return [tx + Math.random(), tz + Math.random()];
  }

  /** (x, z) = herói; `swimming` solta anéis na água. */
  update(x: number, z: number, t: number, dt: number, swimming: boolean): void {
    this.findSpots(x, z);
    const lava = this.spots.length > 0;
    this.bubbles.visible = lava;
    this.embers.visible = lava;
    if (lava) {
      this.bubbleState.forEach((b, i) => {
        b.age += dt;
        if (b.age >= b.life) {
          [b.x, b.z] = this.spot();
          b.age = -Math.random() * 1.5;
          b.life = 0.7 + Math.random() * 1.2;
          b.size = 0.07 + Math.random() * 0.16;
        }
        const k = Math.max(0, b.age / b.life);
        const s = b.age < 0 ? 0 : b.size * Math.sin(Math.min(1, k * 1.08) * Math.PI * 0.92);
        dummy.position.set(b.x, LIQUID_LEVEL + 0.01, b.z);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        this.bubbles.setMatrixAt(i, dummy.matrix);
      });
      this.emberState.forEach((e, i) => {
        e.age += dt;
        if (e.age >= e.life) {
          [e.x, e.z] = this.spot();
          e.y = LIQUID_LEVEL;
          e.vx = (Math.random() - 0.5) * 0.3;
          e.vz = (Math.random() - 0.5) * 0.3;
          e.vy = 0.5 + Math.random() * 1.1;
          e.age = -Math.random();
          e.life = 0.9 + Math.random() * 1.4;
        }
        if (e.age >= 0) {
          e.x += (e.vx + Math.sin(t * 3 + i) * 0.12) * dt;
          e.y += e.vy * dt;
          e.z += e.vz * dt;
        }
        dummy.position.set(e.x, e.y, e.z);
        dummy.scale.setScalar(e.age < 0 ? 0 : 0.022 * (1 - e.age / e.life));
        dummy.updateMatrix();
        this.embers.setMatrixAt(i, dummy.matrix);
      });
      this.bubbles.instanceMatrix.needsUpdate = true;
      this.embers.instanceMatrix.needsUpdate = true;
    }

    this.ringClock -= dt;
    if (swimming && this.ringClock <= 0) {
      this.ringClock = 0.34;
      const ring = this.rings.find((r) => !r.visible);
      if (ring) {
        ring.visible = true;
        ring.userData.age = 0;
        ring.position.set(x, LIQUID_LEVEL, z);
      }
    }
    for (const ring of this.rings) {
      if (!ring.visible) continue;
      const age = (ring.userData.age += dt) as number;
      ring.position.y = LIQUID_LEVEL + waveHeight(ring.position.x, ring.position.z, t) + 0.012;
      ring.scale.setScalar(0.25 + age * 0.75);
      (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.5 * (1 - age / 1.4));
      if (age >= 1.4) ring.visible = false;
    }
  }

  dispose(): void {
    this.bubbles.geometry.dispose();
    this.embers.geometry.dispose();
    (this.bubbles.material as THREE.Material).dispose();
    (this.embers.material as THREE.Material).dispose();
    this.rings[0].geometry.dispose();
    this.rings.forEach((r) => (r.material as THREE.Material).dispose());
    this.root.removeFromParent();
  }
}

const FALL_FRAGMENT = /* glsl */ `
#include <fog_pars_fragment>
uniform float uTime;
uniform vec3 uLight;
varying vec2 vUv2;
${NOISE}
void main() {
  // fios de água que descem cada vez mais rápido, espuma na queda
  float fall = vUv2.y * vUv2.y * 0.6 + vUv2.y;
  float streak = fbm(vec2(vUv2.x * 17.0, fall * 2.6 - uTime * 2.4));
  float fine = noise(vec2(vUv2.x * 44.0, fall * 7.0 - uTime * 5.0));
  vec3 color = mix(vec3(0.05, 0.34, 0.46), vec3(0.82, 0.95, 1.0), smoothstep(0.4, 0.75, streak + fine * 0.22));
  color = mix(color, vec3(0.95, 0.99, 1.0), smoothstep(0.72, 1.0, vUv2.y + fine * 0.15));
  float side = smoothstep(0.0, 0.1, vUv2.x) * smoothstep(0.0, 0.1, 1.0 - vUv2.x);
  gl_FragColor = vec4(color * uLight, side * (0.72 + 0.28 * streak));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

const FALL_VERTEX = /* glsl */ `
#include <fog_pars_vertex>
varying vec2 vUv2;
void main() {
  vUv2 = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

/** Rocha irregular com musgo nas faces viradas para cima. */
function rockGeometry(radius: number, squash: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  const point = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    point.fromBufferAttribute(pos, i);
    // mesmo ponto, mesmo deslocamento: a malha não abre frestas
    const bump = Math.sin(point.x * 4.1 + seed) * Math.sin(point.y * 5.3 + seed * 2) * Math.sin(point.z * 4.7 - seed);
    point.multiplyScalar(radius * (1 + bump * 0.32 + Math.sin(point.x * 9 + point.z * 7 + seed) * 0.06));
    pos.setXYZ(i, point.x, point.y * squash, point.z * 0.9);
  }
  geo.computeVertexNormals();
  const normal = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const stone = new THREE.Color(0xb9b2a6);
  const moss = new THREE.Color(0x5f9a34);
  const color = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const patch = 0.5 + 0.5 * Math.sin(pos.getX(i) * 7 + seed) * Math.sin(pos.getZ(i) * 6 - seed);
    color.copy(stone).lerp(moss, THREE.MathUtils.smoothstep(normal.getY(i) + patch * 0.5, 0.5, 0.95));
    colors.set([color.r, color.g, color.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/** Cachoeira de verdade no lugar (x, z): lâmina curva que cai entre rochas, com névoa na base. */
export function createWaterfall(x: number, z: number, uniforms: LiquidUniforms, tier: '1k' | '2k'): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, LIQUID_LEVEL, z);
  const width = 3.4;
  const height = 2.5;
  const sheet = new THREE.PlaneGeometry(width, height, 8, 14);
  const pos = sheet.attributes.position;
  const uv = sheet.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const down = 1 - uv.getY(i);
    // sai quase na horizontal da borda e despenca em arco
    pos.setXYZ(i, pos.getX(i) * (1 + down * 0.12), height * (1 - down * down), down * 1.05);
    uv.setY(i, down);
  }
  sheet.computeBoundingSphere();
  const material = new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: uniforms.uTime, uLight: uniforms.uLight },
    vertexShader: FALL_VERTEX,
    fragmentShader: FALL_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
  });
  const water = new THREE.Mesh(sheet, material);
  water.renderOrder = 3;
  group.add(water);

  const rockMap = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/rock_${tier}.webp`);
  rockMap.wrapS = rockMap.wrapT = THREE.RepeatWrapping;
  rockMap.colorSpace = THREE.SRGBColorSpace;
  const rockMat = new THREE.MeshStandardMaterial({ map: rockMap, vertexColors: true, roughness: 0.95, flatShading: true });
  // [x, y, z, raio, achatamento]
  const rocks: Array<[number, number, number, number, number]> = [
    [-2.35, 0.3, 0.1, 0.9, 1.1], [2.35, 0.3, 0.1, 0.95, 1.1], [-2.2, 1.5, -0.4, 0.85, 1], [2.15, 1.6, -0.45, 0.8, 1],
    [-1.05, 0.9, -0.95, 1.15, 1.2], [1.05, 0.85, -0.95, 1.2, 1.2], [0, 1.25, -1.15, 1.25, 1], [-2.9, 0.1, 0.8, 0.55, 0.8],
    [2.95, 0.05, 0.9, 0.6, 0.8], [-1.55, 2.15, -0.55, 0.55, 0.9], [1.6, 2.2, -0.55, 0.6, 0.9],
  ];
  const rockGeos = rocks.map(([rx, ry, rz, r, squash], i) => {
    const geo = rockGeometry(r, squash, i);
    const rock = new THREE.Mesh(geo, rockMat);
    rock.position.set(rx, ry, rz);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
    return geo;
  });

  const mist = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xeaf8ff, transparent: true, opacity: 0.2, depthWrite: false }),
    22
  );
  mist.frustumCulled = false;
  mist.renderOrder = 4;
  mist.onBeforeRender = () => {
    const t = uniforms.uTime.value;
    for (let i = 0; i < mist.count; i++) {
      const k = (t * (0.55 + (i % 5) * 0.08) + i * 0.137) % 1;
      dummy.position.set(((i * 0.618) % 1 - 0.5) * width * 1.1 + Math.sin(t + i) * 0.08, 0.05 + k * 0.55, 1.05 + ((i * 0.31) % 1) * 0.5 + k * 0.35);
      dummy.scale.setScalar((0.08 + k * 0.24) * (1 - k * 0.5));
      dummy.updateMatrix();
      mist.setMatrixAt(i, dummy.matrix);
    }
    mist.instanceMatrix.needsUpdate = true;
  };
  group.add(mist);
  group.userData.dispose = () => {
    sheet.dispose();
    rockGeos.forEach((g) => g.dispose());
    rockMap.dispose();
    mist.geometry.dispose();
    [material, rockMat, mist.material as THREE.Material].forEach((m) => m.dispose());
  };
  return group;
}
