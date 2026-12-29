/**
 * Stands: espíritos guerreiros no estilo JoJo. Corpo musculoso (manequim CC0 das animações)
 * vestido com máscara, coroa, ombreiras, manoplas com cravos, joelheiras, tabardo,
 * emblema no peito, auréola e fiapos de aura. A paleta e a coroa mudam por arquétipo.
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { StandArchetypeId } from '../../types/game';
import { reach } from './AnimeCharacter';

interface Look {
  body: number; plate: number; trim: number; mask: number; glow: number; eye: number; cloth: number;
  corona?: number;
  crown: 'solar' | 'horns' | 'halo' | 'bolt' | 'flame' | 'gear' | 'ice';
  wings?: boolean;
}

export const STAND_LOOKS: Record<StandArchetypeId, Look> = {
  eclipse: { body: 0x2c1a48, plate: 0x6a3aa0, trim: 0xf0bd4e, corona: 0xffa63d, mask: 0xb9bcc9, glow: 0xb45cff, eye: 0xd9f4ff, cloth: 0x4a1d6b, crown: 'solar' },
  caos: { body: 0x2a0f45, plate: 0x3d1668, trim: 0xc084fc, mask: 0x1c1230, glow: 0xe879f9, eye: 0x67e8f9, cloth: 0x1e0a33, crown: 'horns' },
  ordem: { body: 0xd9dee8, plate: 0xf4f6fb, trim: 0xd9a520, mask: 0xf8fafc, glow: 0xffd75e, eye: 0xff5a4f, cloth: 0xc9ccd6, crown: 'halo' },
  vazio: { body: 0x14306e, plate: 0x1f4aa8, trim: 0x9fd8ff, mask: 0x0b1736, glow: 0x38bdf8, eye: 0xbfeaff, cloth: 0x0f1f4a, crown: 'halo' },
  divino: { body: 0xf3e6c4, plate: 0xfffaf0, trim: 0xe8b52b, mask: 0xfff4d6, glow: 0xffe27a, eye: 0x7dd3fc, cloth: 0xfff0c2, crown: 'halo', wings: true },
  cronos: { body: 0x0f4c48, plate: 0x13655e, trim: 0xe9c85a, mask: 0xd8c27a, glow: 0x2dd4bf, eye: 0xff6b57, cloth: 0x0b3331, crown: 'gear' },
  tempestade: { body: 0x2a2a86, plate: 0x3b3bb5, trim: 0xfbe25a, mask: 0x9aa0c8, glow: 0xfff27a, eye: 0xfff7b0, cloth: 0x17174d, crown: 'bolt' },
  fenix: { body: 0x7a1f12, plate: 0xb53412, trim: 0xffc94d, mask: 0xf0b35a, glow: 0xff7a1a, eye: 0xfff6d5, cloth: 0x8a1c0c, crown: 'flame', wings: true },
  abismo: { body: 0x10204f, plate: 0x23336f, trim: 0xa9e8ff, mask: 0x8fb7d8, glow: 0x7dd3fc, eye: 0xf0a6ff, cloth: 0x150f3d, crown: 'ice' },
};

const CLIPS = { idle: 'Idle_relaxed', strike: 'Sword_slash' } as const;
let assets: Promise<{ rig: GLTF; clips: THREE.AnimationClip[] }> | null = null;
const url = (f: string) => `${import.meta.env.BASE_URL}models/anim/${f}.glb`;

/** O manequim é recarregado por instância (ossos próprios); o navegador guarda o arquivo em cache. */
function loadAssets() {
  const loader = new GLTFLoader();
  assets = Promise.all([loader.loadAsync(url('KinemIQ_Mannequin')), loader.loadAsync(url(CLIPS.idle)), loader.loadAsync(url(CLIPS.strike))])
    .then(([rig, idle, strike]) => ({
      rig,
      // só rotações: a posição é decidida pelo jogo
      clips: [idle, strike].map((g) => {
        const clip = g.animations[0].clone();
        clip.tracks = clip.tracks.filter((t) => t.name.endsWith('.quaternion') && !/(thumb|index|middle|ring|pinky)_/.test(t.name));
        return clip;
      }),
    }));
  return assets;
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class StandModel {
  readonly root = new THREE.Group();
  private disposables: Array<{ dispose(): void }> = [];
  private faded: Array<{ material: THREE.Material; opacity: number }> = [];
  private mixer!: THREE.AnimationMixer;
  private actions: THREE.AnimationAction[] = [];
  private bones = new Map<string, THREE.Object3D>();
  private wisps: Array<{ mesh: THREE.Mesh; base: Float32Array; phase: number }> = [];
  private embers!: THREE.Points;
  private halo = new THREE.Group();
  private time = 0;
  private punch = 0;

  private constructor(private look: Look, private light: boolean) {}

  static async load(arch: StandArchetypeId, height: number, light: boolean): Promise<StandModel> {
    const { rig, clips } = await loadAssets();
    const stand = new StandModel(STAND_LOOKS[arch] ?? STAND_LOOKS.caos, light);
    stand.build(rig.scene, clips, height);
    return stand;
  }

  private keep<T extends { dispose(): void }>(x: T): T {
    this.disposables.push(x);
    return x;
  }

  private toon(color: number, glow = 0.12): THREE.MeshToonMaterial {
    const steps = this.keep(new THREE.DataTexture(new Uint8Array([55, 140, 255]), 3, 1, THREE.RedFormat));
    steps.needsUpdate = true;
    const m = this.keep(new THREE.MeshToonMaterial({ color, gradientMap: steps, emissive: this.look.glow, emissiveIntensity: glow, side: THREE.DoubleSide }));
    // luz de contorno espiritual
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uRim = { value: new THREE.Color(this.look.glow) };
      shader.fragmentShader = 'uniform vec3 uRim;\n' + shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        'gl_FragColor.rgb += uRim * pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0) * 0.55;\n#include <dithering_fragment>'
      );
    };
    this.faded.push({ material: m, opacity: 0.97 });
    m.transparent = true;
    return m;
  }

  private shine(color: number, opacity = 1, additive = false): THREE.MeshBasicMaterial {
    const m = this.keep(new THREE.MeshBasicMaterial({
      color, transparent: true, opacity, side: THREE.DoubleSide,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !additive,
    }));
    this.faded.push({ material: m, opacity });
    return m;
  }

  private build(source: THREE.Object3D, clips: THREE.AnimationClip[], height: number): void {
    const body = source;
    const L = this.look;
    body.updateMatrixWorld(true);
    body.traverse((o) => this.bones.set(o.name, o));
    const skin = this.toon(L.body);
    const meshes: THREE.SkinnedMesh[] = [];
    body.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh); });
    for (const mesh of meshes) {
      mesh.frustumCulled = false;
      if (mesh.name === 'SuperHero_Male') {
        mesh.material = skin;
        if (!this.light) {
          // contorno de anime: casca invertida presa ao mesmo esqueleto
          const ink = this.shine(0x0c0614);
          ink.side = THREE.BackSide;
          ink.onBeforeCompile = (s) => {
            s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.006;');
          };
          const outline = new THREE.SkinnedMesh(mesh.geometry, ink);
          outline.bind(mesh.skeleton, mesh.bindMatrix);
          outline.frustumCulled = false;
          mesh.parent!.add(outline);
        }
      } else mesh.visible = false; // o rosto fica por baixo da máscara
    }
    this.root.add(body);
    this.armor();
    this.root.scale.setScalar(height / 1.77);

    this.mixer = new THREE.AnimationMixer(body);
    this.actions = clips.map((c) => this.mixer.clipAction(c));
    this.actions[0].play();
    this.actions[1].play().setEffectiveWeight(0);
  }

  private pos(bone: string): THREE.Vector3 {
    return this.bones.get(bone)!.getWorldPosition(V());
  }

  /** Cria a peça na pose de repouso (espaço do modelo) e prende ao osso. */
  private put(bone: string, geo: THREE.BufferGeometry, mat: THREE.Material, at: THREE.Vector3, scale = V(1, 1, 1), rot?: THREE.Euler | THREE.Quaternion): THREE.Mesh {
    const mesh = new THREE.Mesh(this.keep(geo), mat);
    mesh.position.copy(at);
    mesh.scale.copy(scale);
    if (rot instanceof THREE.Quaternion) mesh.quaternion.copy(rot);
    else if (rot) mesh.rotation.copy(rot);
    mesh.updateMatrixWorld(true);
    this.bones.get(bone)!.attach(mesh);
    return mesh;
  }

  private armor(): void {
    const L = this.look;
    const plate = this.toon(L.plate, 0.14);
    const trim = this.toon(L.trim, 0.1);
    trim.emissive.setHex(L.trim);
    const mask = this.toon(L.mask, 0.06);
    const cloth = this.toon(L.cloth, 0.15);
    const glow = this.shine(L.glow);
    const eye = this.shine(L.eye);
    const dark = this.shine(0x07030d);
    const Y = V(0, 1, 0);
    const along = (dir: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(Y, dir.clone().normalize());
    const ball = () => new THREE.SphereGeometry(1, 16, 12);
    const cone = (seg = 6) => new THREE.ConeGeometry(1, 1, seg);
    const ring = (r: number, t: number) => new THREE.TorusGeometry(r, t, 8, 28);

    // cabeça: capacete, máscara angulosa, olhos e coroa
    const head = this.pos('Head').add(V(0, 0.09, 0.015));
    this.put('Head', ball(), plate, head.clone().add(V(0, 0.012, -0.008)), V(0.104, 0.122, 0.118));
    this.put('Head', ball(), mask, head.clone().add(V(0, -0.035, 0.066)), V(0.074, 0.074, 0.066));
    this.put('Head', cone(4), mask, head.clone().add(V(0, -0.082, 0.104)), V(0.04, 0.06, 0.028), new THREE.Euler(Math.PI, 0, 0));
    for (const s of [-1, 1]) {
      this.put('Head', ball(), dark, head.clone().add(V(s * 0.033, -0.008, 0.123)), V(0.029, 0.016, 0.008), new THREE.Euler(0, 0, s * 0.32));
      this.put('Head', ball(), eye, head.clone().add(V(s * 0.033, -0.009, 0.129)), V(0.024, 0.0085, 0.005), new THREE.Euler(0, 0, s * 0.32));
      this.put('Head', ring(0.028, 0.008), trim, head.clone().add(V(s * 0.102, -0.02, 0)), V(1, 1, 1), new THREE.Euler(0, Math.PI / 2, 0));
    }
    this.put('Head', ring(0.103, 0.012), trim, head.clone().add(V(0, 0.045, 0)), V(1, 1.1, 1), new THREE.Euler(Math.PI / 2 - 0.12, 0, 0));
    const spikes: Array<[number, number, number]> = { // [ângulo, altura, inclinação]
      solar: [[0, 0.17, 0.05], [0.55, 0.13, 0.35], [-0.55, 0.13, 0.35], [1.15, 0.1, 0.6], [-1.15, 0.1, 0.6]],
      horns: [[0.9, 0.2, 0.55], [-0.9, 0.2, 0.55]],
      halo: [[0, 0.11, 0.1], [0.8, 0.08, 0.3], [-0.8, 0.08, 0.3]],
      bolt: [[0.5, 0.21, 0.3], [-0.5, 0.21, 0.3], [1.4, 0.14, 0.7], [-1.4, 0.14, 0.7]],
      flame: [[0, 0.22, -0.2], [0.45, 0.17, 0.1], [-0.45, 0.17, 0.1], [0.95, 0.12, 0.4], [-0.95, 0.12, 0.4]],
      gear: [[0, 0.08, 0], [1.05, 0.08, 0.2], [-1.05, 0.08, 0.2], [2.1, 0.08, 0.2], [-2.1, 0.08, 0.2]],
      ice: [[0, 0.19, 0], [0.7, 0.14, 0.45], [-0.7, 0.14, 0.45], [1.5, 0.16, 0.75], [-1.5, 0.16, 0.75]],
    }[L.crown] as Array<[number, number, number]>;
    for (const [a, h, tilt] of spikes) {
      const dir = V(Math.sin(a) * tilt, 1, Math.cos(a) * tilt * 0.4).normalize();
      const root = head.clone().add(V(Math.sin(a) * 0.095, 0.062, Math.cos(a) * 0.1));
      this.put('Head', cone(5), trim, root.addScaledVector(dir, h / 2), V(0.022, h, 0.014), along(dir));
    }
    this.put('Head', ball(), dark, head.clone().add(V(0, 0.075, 0.114)), V(0.03, 0.03, 0.018));
    this.put('Head', ring(0.033, 0.008), trim, head.clone().add(V(0, 0.075, 0.118)));

    // auréola atrás da cabeça (disco do eclipse com coroa de luz)
    const halo = this.halo;
    halo.position.copy(head).add(V(0, 0.09, -0.2));
    halo.add(new THREE.Mesh(this.keep(new THREE.CircleGeometry(0.2, 32)), dark));
    halo.add(new THREE.Mesh(this.keep(new THREE.RingGeometry(0.2, 0.222, 40)), this.shine(L.trim)));
    halo.add(new THREE.Mesh(this.keep(new THREE.RingGeometry(0.215, 0.29, 40)), this.shine(L.corona ?? L.glow, 0.55, true)));
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const ray = new THREE.Mesh(this.keep(cone(3)), this.shine(L.trim, 0.55, true));
      const len = i % 2 ? 0.07 : 0.13;
      ray.position.set(Math.cos(a) * (0.22 + len / 2), Math.sin(a) * (0.22 + len / 2), -0.005);
      ray.rotation.z = a - Math.PI / 2;
      ray.scale.set(0.012, len, 0.004);
      halo.add(ray);
    }
    halo.updateMatrixWorld(true);
    this.bones.get('Head')!.attach(halo);

    // peito: peitoral, emblema do astro, colar e veias de energia
    const chest = this.pos('spine_03').add(V(0, 0.04, 0));
    const front = chest.z + 0.14;
    this.put('spine_03', ring(0.098, 0.014), trim, V(0, chest.y + 0.145, chest.z + 0.012), V(1, 1, 1), new THREE.Euler(Math.PI / 2 + 0.25, 0, 0));
    this.put('spine_03', ball(), dark, V(0, chest.y + 0.02, front), V(0.056, 0.056, 0.02));
    this.put('spine_03', ring(0.062, 0.012), trim, V(0, chest.y + 0.02, front + 0.012));
    this.put('spine_03', new THREE.TorusGeometry(0.043, 0.006, 6, 20, Math.PI * 1.2), glow, V(0, chest.y + 0.012, front + 0.022), V(1, 1, 1), new THREE.Euler(0, 0, Math.PI * 0.9));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dir = V(Math.cos(a), Math.sin(a), 0);
      this.put('spine_03', cone(4), trim, V(0, chest.y + 0.02, front + 0.006).addScaledVector(dir, 0.092), V(0.015, i % 2 ? 0.04 : 0.065, 0.008), along(dir));
    }
    const vein = (bone: string, points: Array<[number, number, number]>) =>
      this.put(bone, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => V(...p))), 12, 0.0045, 4), glow, V());
    for (const s of [-1, 1]) {
      vein('spine_03', [[s * 0.15, chest.y + 0.09, front - 0.035], [s * 0.1, chest.y - 0.01, front - 0.006], [s * 0.035, chest.y - 0.08, front - 0.012]]);
      vein('spine_01', [[s * 0.075, 1.17, 0.15], [s * 0.045, 1.08, 0.14], [s * 0.06, 0.99, 0.13]]);
    }

    // cintura: cinturão, fivela e tabardo
    const hips = this.pos('pelvis');
    this.put('pelvis', ring(0.142, 0.024), trim, V(0, hips.y + 0.075, hips.z + 0.012), V(1.05, 0.88, 1), new THREE.Euler(Math.PI / 2, 0, 0));
    this.put('pelvis', new THREE.OctahedronGeometry(1), plate, V(0, hips.y + 0.07, hips.z + 0.15), V(0.06, 0.066, 0.025));
    this.put('pelvis', new THREE.OctahedronGeometry(1), glow, V(0, hips.y + 0.07, hips.z + 0.175), V(0.022, 0.03, 0.012));
    const tabard = (w: number, len: number) => {
      const shape = new THREE.Shape();
      shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(w * 0.62, -len * 0.78); shape.lineTo(0, -len); shape.lineTo(-w * 0.62, -len * 0.78);
      shape.closePath();
      return shape;
    };
    const flap = (w: number, len: number, x: number, z: number, tilt: number, yaw: number) => {
      const rot = new THREE.Euler(tilt, yaw, 0, 'YXZ');
      const at = V(x, hips.y + 0.055, z);
      this.put('pelvis', new THREE.ShapeGeometry(tabard(w, len)), cloth, at, V(1, 1, 1), rot);
      const edge = tabard(w, len).getPoints().map((p) => V(p.x, p.y, 0.004));
      this.put('pelvis', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, false, 'catmullrom', 0), 40, 0.007, 4), trim, at.clone(), V(1, 1, 1), rot);
    };
    flap(0.14, 0.52, 0, hips.z + 0.185, -0.04, 0);
    flap(0.2, 0.62, 0, hips.z - 0.16, 0.2, Math.PI);
    flap(0.12, 0.45, 0.2, hips.z - 0.02, -0.1, Math.PI / 2);
    flap(0.12, 0.45, -0.2, hips.z - 0.02, -0.1, -Math.PI / 2);

    for (const [s, sign] of [['l', 1], ['r', -1]] as const) {
      // ombreiras em camadas com medalhão
      const shoulder = this.pos(`upperarm_${s}`);
      const tilt = new THREE.Euler(0, 0, -sign * 0.45);
      const out = V(sign * 0.045, 0.028, 0);
      this.put(`upperarm_${s}`, new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), plate, shoulder.clone().add(out), V(0.172, 0.145, 0.158), tilt);
      this.put(`upperarm_${s}`, ring(0.17, 0.018), trim, shoulder.clone().add(out).add(V(sign * -0.008, -0.018, 0)), V(1.01, 0.94, 1), new THREE.Euler(Math.PI / 2, sign * 0.45, 0, 'YXZ'));
      this.put(`upperarm_${s}`, ring(0.038, 0.012), trim, shoulder.clone().add(out).add(V(sign * 0.04, 0.025, 0.148)));
      this.put(`upperarm_${s}`, ball(), dark, shoulder.clone().add(out).add(V(sign * 0.04, 0.025, 0.142)), V(0.03, 0.03, 0.018));
      this.put(`upperarm_${s}`, cone(4), trim, shoulder.clone().add(V(sign * 0.11, 0.16, -0.01)), V(0.03, 0.11, 0.022), new THREE.Euler(0, 0, -sign * 0.6));

      // manoplas com cravos
      const elbow = this.pos(`lowerarm_${s}`);
      const wrist = this.pos(`hand_${s}`);
      const arm = wrist.clone().sub(elbow);
      const q = along(arm);
      const len = arm.length();
      const at = (t: number) => elbow.clone().addScaledVector(arm, t);
      this.put(`lowerarm_${s}`, new THREE.CylinderGeometry(0.071, 0.05, len * 0.74, 10), plate, at(0.6), V(1, 1, 1), q);
      for (const [t, r] of [[0.24, 0.072], [0.96, 0.052]]) {
        this.put(`lowerarm_${s}`, ring(r, 0.012), trim, at(t), V(1, 1, 1), q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))));
      }
      this.put(`lowerarm_${s}`, new THREE.OctahedronGeometry(1), glow, at(0.52).add(V(sign * 0.066, 0, 0.012)), V(0.018, 0.045, 0.024), q);
      this.put(`lowerarm_${s}`, cone(4), trim, at(0.22).add(V(sign * 0.085, 0.015, -0.01)), V(0.02, 0.085, 0.02), new THREE.Euler(0, 0, -sign * 0.9));
      const knuckle = this.pos(`middle_01_${s}`);
      const hand = knuckle.clone().sub(wrist);
      this.put(`hand_${s}`, ball(), plate, wrist.clone().addScaledVector(hand, 0.55), V(0.05, 0.062, 0.058), along(hand));
      for (const finger of ['index', 'middle', 'ring', 'pinky']) {
        const k = this.pos(`${finger}_01_${s}`);
        this.put(`hand_${s}`, cone(4), trim, k.clone().addScaledVector(hand.clone().normalize(), 0.022), V(0.012, 0.038, 0.012), along(hand));
      }

      // pernas: placas nas coxas, joelheiras, grevas e botas
      const hip = this.pos(`thigh_${s}`);
      const knee = this.pos(`calf_${s}`);
      const ankle = this.pos(`foot_${s}`);
      const thigh = knee.clone().sub(hip);
      const shin = ankle.clone().sub(knee);
      const side = V(sign, 0, 0);
      this.put(`thigh_${s}`, ball(), plate, hip.clone().addScaledVector(thigh, 0.36).addScaledVector(side, 0.052).add(V(0, 0, 0.03)), V(0.04, 0.16, 0.072), along(thigh.clone().negate()));
      this.put(`thigh_${s}`, ring(0.042, 0.008), trim, hip.clone().addScaledVector(thigh, 0.34).addScaledVector(side, 0.092).add(V(0, 0, 0.03)), V(1, 1, 1), new THREE.Euler(0, Math.PI / 2, 0));
      this.put(`calf_${s}`, new THREE.OctahedronGeometry(1), mask, knee.clone().add(V(0, 0, 0.082)), V(0.052, 0.082, 0.036));
      this.put(`calf_${s}`, new THREE.CylinderGeometry(0.074, 0.056, shin.length() * 0.66, 10), plate, knee.clone().addScaledVector(shin, 0.56), V(1, 1, 1), along(shin.clone().negate()));
      for (const t of [0.25, 0.88]) {
        this.put(`calf_${s}`, ring(t < 0.5 ? 0.075 : 0.058, 0.012), trim, knee.clone().addScaledVector(shin, t), V(1, 1, 1), along(shin).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))));
      }
      vein(`calf_${s}`, [knee.clone().addScaledVector(shin, 0.3).add(V(0, 0, 0.078)).toArray(), knee.clone().addScaledVector(shin, 0.75).add(V(0, 0, 0.064)).toArray()]);
      const ball_ = this.pos(`ball_${s}`);
      const foot = ball_.clone().sub(ankle).setY(0);
      const boot = ankle.clone().addScaledVector(foot, 0.65).setY(0.05);
      this.put(`foot_${s}`, ball(), plate, boot, V(0.067, 0.056, 0.14), new THREE.Euler(0, Math.atan2(foot.x, foot.z), 0));
      this.put(`foot_${s}`, cone(4), mask, ankle.clone().addScaledVector(foot, 1.45).setY(0.035), V(0.04, 0.09, 0.026), along(foot));
    }

    this.auras();
  }

  /** Fiapos etéreos subindo dos ombros e brasas em volta dos braços e pernas. */
  private auras(): void {
    const L = this.look;
    const count = L.wings ? 6 : 4;
    for (let i = 0; i < count; i++) {
      const sign = i % 2 ? -1 : 1;
      const wing = L.wings && i >= 4;
      const k = Math.floor(i / 2);
      const points = wing
        ? [V(sign * 0.08, 1.38, -0.16), V(sign * 0.45, 1.75, -0.3), V(sign * 0.95, 1.9, -0.34), V(sign * 1.25, 1.55, -0.3)]
        : k === 0
          ? [V(sign * 0.3, 1.46, -0.05), V(sign * 0.5, 1.72, -0.2), V(sign * 0.3, 1.98, -0.22), V(sign * 0.46, 2.18, -0.16)]
          : [V(sign * 0.2, 1.0, -0.16), V(sign * 0.45, 0.78, -0.24), V(sign * 0.5, 0.45, -0.3), V(sign * 0.75, 0.28, -0.25)];
      const curve = new THREE.CatmullRomCurve3(points);
      const n = 28;
      const pos: number[] = [];
      const index: number[] = [];
      for (let j = 0; j <= n; j++) {
        const t = j / n;
        const p = curve.getPoint(t);
        const w = (wing ? 0.22 : 0.075) * Math.sin(Math.PI * Math.min(0.96, t + 0.04));
        pos.push(p.x, p.y + w, p.z, p.x, p.y - w, p.z);
        if (j < n) index.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
      }
      const geo = this.keep(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(index);
      const mesh = new THREE.Mesh(geo, this.shine(wing ? L.trim : L.glow, wing ? 0.5 : 0.24, true));
      mesh.frustumCulled = false;
      this.root.add(mesh);
      this.wisps.push({ mesh, base: Float32Array.from(pos), phase: i * 1.7 });
    }
    const n = this.light ? 30 : 70;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos.set([(Math.random() < 0.5 ? -1 : 1) * (0.22 + Math.random() * 0.3), Math.random() * 1.7, (Math.random() - 0.5) * 0.4], i * 3);
    }
    const geo = this.keep(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = this.keep(new THREE.PointsMaterial({ color: L.glow, size: 0.035, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.faded.push({ material: mat, opacity: 0.85 });
    this.embers = new THREE.Points(geo, mat);
    this.embers.frustumCulled = false;
    this.root.add(this.embers);
  }

  private curl(): void {
    for (const [s, sign] of [['l', 1], ['r', -1]] as const) {
      // eixo dos nós dos dedos, na pose de repouso
      for (const finger of ['index', 'middle', 'ring', 'pinky', 'thumb']) {
        for (const part of [1, 2, 3]) {
          const key = `${finger}_0${part}_${s}`;
          const bone = this.bones.get(key);
          if (!bone) continue;
          let rest = this.fingerRest.get(key);
          if (!rest) {
            const q = bone.quaternion.clone();
            const world = bone.getWorldQuaternion(new THREE.Quaternion()).invert();
            const axis = this.pos(`index_01_${s}`).sub(this.pos(`pinky_01_${s}`)).normalize().applyQuaternion(world);
            rest = { q, axis, angle: -sign * (finger === 'thumb' ? 0.45 : 1.3) };
            this.fingerRest.set(key, rest);
          }
          bone.quaternion.copy(rest.q).multiply(new THREE.Quaternion().setFromAxisAngle(rest.axis, rest.angle));
        }
      }
    }
  }
  private fingerRest = new Map<string, { q: THREE.Quaternion; axis: THREE.Vector3; angle: number }>();

  /** Rajada de socos: os braços se alternam em direção ao alvo. */
  private barrage(amount: number): void {
    const forward = V(0, 0, 1).applyQuaternion(this.root.getWorldQuaternion(new THREE.Quaternion()));
    const right = V(1, 0, 0).applyQuaternion(this.root.getWorldQuaternion(new THREE.Quaternion()));
    const scale = this.root.getWorldScale(V()).y;
    for (const [s, sign, phase] of [['l', 1, 0], ['r', -1, Math.PI]] as const) {
      const shoulder = this.pos(`upperarm_${s}`);
      const hit = Math.max(0, Math.sin(this.punch + phase)) ** 0.5 * amount;
      const target = shoulder.clone()
        .addScaledVector(forward, (0.14 + 0.36 * hit) * scale)
        .addScaledVector(right, sign * (0.14 - 0.1 * hit) * scale)
        .add(V(0, (-0.12 + 0.08 * hit) * scale, 0));
      reach(this.bones.get(`upperarm_${s}`)!, this.bones.get(`lowerarm_${s}`)!, this.bones.get(`hand_${s}`)!, target);
    }
  }

  update(dt: number, state: { striking: boolean; ultimate: boolean; opacity: number }): void {
    this.time += dt;
    const fighting = state.striking || state.ultimate;
    this.punch += dt * (state.ultimate ? 30 : 22);
    this.actions[0].setEffectiveWeight(1);
    this.mixer.update(dt);
    this.curl();
    this.root.updateMatrixWorld(true);
    if (fighting) this.barrage(1);
    else this.guard();
    this.halo.rotateZ(dt * 0.35);
    for (const w of this.wisps) {
      const attr = w.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        const t = Math.floor(i / 2) / 28;
        const sway = Math.sin(this.time * 2.4 + w.phase + t * 6) * 0.07 * t;
        attr.setXYZ(i, w.base[i * 3] + sway, w.base[i * 3 + 1] + sway * 0.6, w.base[i * 3 + 2] + sway);
      }
      attr.needsUpdate = true;
    }
    const e = this.embers.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < e.count; i++) e.setY(i, (e.getY(i) + dt * (0.25 + (i % 5) * 0.07)) % 1.85);
    e.needsUpdate = true;
    for (const { material, opacity } of this.faded) material.opacity = opacity * state.opacity;
  }

  /** Postura do esboço: um punho erguido à frente, o outro fechado ao lado. */
  private guard(): void {
    const q = this.root.getWorldQuaternion(new THREE.Quaternion());
    const scale = this.root.getWorldScale(V()).y;
    const target = this.pos('upperarm_l').add(V(0.1, -0.08, 0.24).multiplyScalar(scale).applyQuaternion(q));
    target.y += Math.sin(this.time * 2) * 0.012 * scale;
    reach(this.bones.get('upperarm_l')!, this.bones.get('lowerarm_l')!, this.bones.get('hand_l')!, target);
  }

  dispose(): void {
    this.mixer.stopAllAction();
    for (const d of this.disposables) d.dispose();
    this.root.removeFromParent();
  }
}
