/**
 * Personagens anime em VRM (materiais MToon: cel shading, rim light e contorno)
 * com animações CC0 (Quaternius / KinemIQ) redirecionadas para o esqueleto humanoide.
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRM, VRMLoaderPlugin, VRMUtils, type VRMHumanBoneName } from '@pixiv/three-vrm';
import type { CharacterAnimState } from './Character3DBuilder';
import type { OutfitId, WeaponCategory } from '../../types/game';
import { combatClip, type MoveName } from './CombatPoses';
import { equipArmor, type Armor, type Gear } from './ArmorSystem';
import { isLikelyMobile } from './PerformanceLodSystem';
import { placeFoot } from './LegIk';

const CLIPS = {
  idle: 'Idle_relaxed', walk: 'Walk_forwards', run: 'Run_jog_forwards', attack: 'Sword_slash',
  roll: 'Dodge_roll', block: 'Block_with_the_sword', jump: 'Jump_in_the_air', hurt: 'Hit_to_the_chest', death: 'Death_fall_backwards',
  sprint: 'Run_sprint', takeoff: 'Jump_take_off', land: 'Jump_landing',
} as const;
/** Corridas, arrancada e rolamento convertidos do Mixamo (tools/anim/convert_mixamo.mjs). Só o herói usa. */
const MIXAMO = { run_free: 'run', run_sword: 'run_sword', start: 'start', dive: 'roll' } as const;
/** Clipes da Universal Animation Library 2 (Quaternius, CC0). Só o herói usa; salto e pouso substituem os antigos. */
const UAL = {
  slash1: 'Sword_Regular_A', slash2: 'Sword_Regular_B', slash3: 'Sword_Regular_C', guard: 'Sword_Block',
  takeoff: 'NinjaJump_Start', jump: 'NinjaJump_Idle_Loop', land: 'NinjaJump_Land',
  drink: 'Consume', open: 'Chest_Open', wake: 'LayToIdle',
} as const;
type ClipKey = keyof typeof CLIPS | keyof typeof MIXAMO | keyof typeof UAL;
/** Armas que golpeiam com os cortes gravados; as demais seguem nas poses por categoria. */
const BLADES: ReadonlySet<string> = new Set(['Espadas Duplas', 'Katana', 'Lâminas Mágicas', 'Espada e Escudo', 'Armas Espirituais']);
/** Gestos fora de combate: sem correção de punho nem de pernas. */
const GESTURES: ReadonlySet<ClipKey> = new Set<ClipKey>(['drink', 'open', 'wake']);
const TAKEOFF_SECONDS = 0.22;

/** Espelha um clipe humanoide (esquerda ↔ direita), para o golpe da segunda espada. */
function mirrorClip(vrm: VRM, clip: THREE.AnimationClip): THREE.AnimationClip {
  const nameOf = new Map<string, VRMHumanBoneName>();
  for (const bone of Object.values(BONES)) {
    const node = vrm.humanoid.getNormalizedBoneNode(bone);
    if (node) nameOf.set(node.name, bone);
  }
  const tracks = clip.tracks.map((track) => {
    const copy = track.clone();
    const [name, prop] = track.name.split('.');
    const bone = nameOf.get(name);
    const other = bone?.replace(/^(left|right)/, (side) => (side === 'left' ? 'right' : 'left')) as VRMHumanBoneName | undefined;
    const node = other && vrm.humanoid.getNormalizedBoneNode(other);
    if (node) copy.name = `${node.name}.${prop}`;
    if (prop === 'quaternion') for (let i = 0; i < copy.values.length; i += 4) {
      copy.values[i + 1] *= -1;
      copy.values[i + 2] *= -1;
    }
    return copy;
  });
  return new THREE.AnimationClip(`${clip.name}_mirror`, clip.duration, tracks);
}
const RUNS: ReadonlySet<ClipKey> = new Set<ClipKey>(['walk', 'run', 'sprint', 'run_free', 'run_sword']);
const RANGED: ReadonlySet<string> = new Set(['Arco', 'Grimório', 'Cajado Arcano']);
const START_SECONDS = 0.28;

interface MixamoClip { duration: number; rot: Record<string, number[]>; hips: number[] }

async function mixamoClip(name: string, vrm: VRM): Promise<THREE.AnimationClip> {
  const data = JSON.parse(new TextDecoder().decode(await fetchOnce(`anim/mixamo/${name}.json`))) as MixamoClip;
  const flip = vrm.meta.metaVersion === '0' ? -1 : 1;
  const frames = data.hips.length;
  const times = Array.from({ length: frames }, (_, i) => (data.duration * i) / (frames - 1));
  const tracks: THREE.KeyframeTrack[] = [];
  for (const [bone, values] of Object.entries(data.rot)) {
    const node = vrm.humanoid.getNormalizedBoneNode(bone as VRMHumanBoneName);
    if (!node) continue;
    // componentes x e z trocam de sinal nos modelos VRM 0.x
    tracks.push(new THREE.QuaternionKeyframeTrack(`${node.name}.quaternion`, times, values.map((v, i) => (i % 4 === 0 || i % 4 === 2 ? v * flip : v))));
  }
  const hips = vrm.humanoid.getNormalizedBoneNode('hips')!;
  const restY = vrm.humanoid.normalizedRestPose.hips?.position?.[1] ?? hips.position.y;
  tracks.push(new THREE.VectorKeyframeTrack(`${hips.name}.position`, times, data.hips.flatMap((y) => [0, y * restY, 0])));
  return new THREE.AnimationClip(name, data.duration, tracks);
}

/** Como cada arma é carregada: direção da lâmina parado e onde a segunda mão segura o cabo (m). */
const CARRY: Partial<Record<WeaponCategory, { aim: [number, number, number]; support?: number; raise?: boolean }>> = {
  'Espadão': { aim: [0.55, 0.75, 0.3], support: -0.14, raise: true },
  Katana: { aim: [0.15, 0.2, -1], support: -0.13, raise: true },
  'Lança': { aim: [0.1, 0.35, -1], support: -0.34, raise: true },
  'Cajado Arcano': { aim: [0, 1, -0.12], raise: true },
};

/**
 * Ritmo de cada golpe: [fração do tempo do jogo, fração da animação].
 * Pesadas demoram a armar e descem de uma vez; katana saca num lampejo.
 */
const TIMING: Partial<Record<WeaponCategory, Array<[number, number]>>> = {
  'Espadão': [[0, 0], [0.5, 0.18], [0.64, 0.45], [1, 1]],
  Katana: [[0, 0], [0.34, 0.16], [0.44, 0.46], [1, 1]],
  'Lança': [[0, 0], [0.32, 0.16], [0.46, 0.42], [1, 1]],
  'Cajado Arcano': [[0, 0], [0.45, 0.2], [0.62, 0.42], [1, 1]],
  'Grimório': [[0, 0], [0.4, 0.18], [0.6, 0.42], [1, 1]],
};

function retime(category: WeaponCategory, p: number): number {
  const curve = TIMING[category];
  if (!curve) return p;
  for (let i = 1; i < curve.length; i++) {
    const [t0, a0] = curve[i - 1];
    const [t1, a1] = curve[i];
    if (p <= t1) return a0 + ((p - t0) / (t1 - t0)) * (a1 - a0);
  }
  return 1;
}

/** Cinemática inversa curta (CCD): leva a mão até o ponto do cabo. */
export function reach(upper: THREE.Object3D, lower: THREE.Object3D, hand: THREE.Object3D, target: THREE.Vector3): void {
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const delta = new THREE.Quaternion();
  const world = new THREE.Quaternion();
  for (let i = 0; i < 6; i++) {
    for (const bone of [lower, upper]) {
      bone.updateWorldMatrix(true, true);
      bone.getWorldPosition(a);
      const from = hand.getWorldPosition(b).sub(a).normalize();
      delta.setFromUnitVectors(from, target.clone().sub(a).normalize());
      bone.getWorldQuaternion(world).premultiply(delta);
      bone.quaternion.copy(bone.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world));
    }
  }
}

const BONES: Record<string, VRMHumanBoneName> = {
  pelvis: 'hips', spine_01: 'spine', spine_02: 'chest', spine_03: 'upperChest', neck_01: 'neck', Head: 'head',
};
for (const [s, side] of [['l', 'left'], ['r', 'right']] as const) {
  const map: Record<string, string> = {
    clavicle: 'Shoulder', upperarm: 'UpperArm', lowerarm: 'LowerArm', hand: 'Hand',
    thigh: 'UpperLeg', calf: 'LowerLeg', foot: 'Foot', ball: 'Toes',
  };
  for (const [k, v] of Object.entries(map)) BONES[`${k}_${s}`] = `${side}${v}` as VRMHumanBoneName;
  // VRM 0.x: o polegar usa Metacarpal/Proximal/Distal
  const fingers: Array<[string, string, string[]]> = [
    ['thumb', 'Thumb', ['Metacarpal', 'Proximal', 'Distal']],
    ...(['index', 'middle', 'ring', 'pinky'] as const).map(
      (f) => [f, f === 'pinky' ? 'Little' : f[0].toUpperCase() + f.slice(1), ['Proximal', 'Intermediate', 'Distal']] as [string, string, string[]]
    ),
  ];
  for (const [src, dst, parts] of fingers)
    parts.forEach((p, i) => (BONES[`${src}_0${i + 1}_${s}`] = `${side}${dst}${p}` as VRMHumanBoneName));
}

/** Celular: sem passe de contorno (metade das chamadas de desenho) e texturas de no máximo 512 px. */
function lighten(scene: THREE.Object3D): void {
  const done = new Set<THREE.Texture>();
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (Array.isArray(mesh.material)) {
      const [surface, ...rest] = mesh.material;
      if (rest.length && rest.every((m) => (m as { isOutline?: boolean }).isOutline)) {
        rest.forEach((m) => m.dispose());
        mesh.material = surface;
        mesh.geometry.clearGroups();
      }
    }
    for (const material of [mesh.material].flat()) {
      const m = material as unknown as Record<string, unknown>;
      for (const key of ['map', 'shadeMultiplyTexture', 'normalMap', 'emissiveMap', 'matcapTexture']) {
        const tex = m[key] as THREE.Texture | null | undefined;
        if (!tex?.image || done.has(tex)) continue;
        done.add(tex);
        const img = tex.image as ImageBitmap;
        const k = 512 / Math.max(img.width, img.height);
        if (!(k < 1)) continue;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * k);
        canvas.height = Math.round(img.height * k);
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
        tex.dispose();
        tex.image = canvas;
        tex.needsUpdate = true;
      }
    }
  });
}

const SWIM_BONES: VRMHumanBoneName[] = [
  'hips', 'spine', 'chest', 'neck', 'head', 'leftShoulder', 'rightShoulder', 'leftUpperArm', 'rightUpperArm', 'leftLowerArm', 'rightLowerArm',
  'leftHand', 'rightHand', 'leftUpperLeg', 'rightUpperLeg', 'leftLowerLeg', 'rightLowerLeg', 'leftFoot', 'rightFoot',
];

const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

const base = () => `${import.meta.env.BASE_URL}models/`;
const files = new Map<string, Promise<ArrayBuffer>>();
const fetchOnce = (path: string) => {
  let p = files.get(path);
  if (!p) {
    p = fetch(base() + path).then((r) => {
      if (!r.ok) throw new Error(`${path}: ${r.status}`);
      return r.arrayBuffer();
    });
    p.catch(() => files.delete(path));
    files.set(path, p);
  }
  return p;
};

export const CORE_PRELOAD_MODELS: ReadonlyArray<{ path: string; label: string }> = [
  { path: 'deoor.glb', label: 'Carregando modelo de Deoor...' },
  { path: 'corrompido.glb', label: 'Invocando o Guardião Corrompido...' },
  { path: 'anim/KinemIQ_Mannequin.glb', label: 'Preparando esqueleto de animação...' },
  { path: 'anim/Idle_with_a_sword.glb', label: 'Carregando postura de combate...' },
  { path: 'anim/Run_jog_forwards.glb', label: 'Carregando movimentação...' },
  { path: 'anim/Sword_slash.glb', label: 'Afinando golpes de espada...' },
  { path: 'anim/Dodge_roll.glb', label: 'Carregando esquivas e saltos...' },
  { path: 'anim/ual2.glb', label: 'Ensinando novos golpes a Deoor...' },
  { path: 'npc/lyra.glb', label: 'Reunindo moradores de Valdora...' },
  { path: 'npc/borin.glb', label: 'Preparando a forja de Borin...' },
  { path: 'npc/eron.glb', label: 'Despertando Eron e o Altar...' },
];

export async function preloadCoreModelAssets(
  onProgress?: (fraction: number, label: string) => void
): Promise<void> {
  const total = CORE_PRELOAD_MODELS.length;
  let completed = 0;
  onProgress?.(0, CORE_PRELOAD_MODELS[0]?.label ?? 'Carregando Eldoria...');

  await Promise.all(
    CORE_PRELOAD_MODELS.map(async (item) => {
      try {
        await fetchOnce(item.path);
      } catch {
        // Fallback rigs handle missing assets gracefully
      } finally {
        completed += 1;
        onProgress?.(completed / total, item.label);
      }
    })
  );
}

async function loadGltf(path: string, vrm = false): Promise<GLTF> {
  const loader = new GLTFLoader();
  if (vrm) loader.register((parser) => new VRMLoaderPlugin(parser));
  return loader.parseAsync(await fetchOnce(path), base());
}

/**
 * O manequim das animações descansa com braços e pernas em ângulo diferente da T-pose do VRM.
 * Para cada osso, calcula a rotação que alinha o segmento do VRM ao do manequim.
 */
function restCorrections(rest: GLTF, vrm: VRM, flip: number): Map<string, THREE.Quaternion> {
  const corrections = new Map<string, THREE.Quaternion>();
  const at = (name: string) => rest.scene.getObjectByName(name)!.getWorldPosition(new THREE.Vector3());
  for (const s of ['l', 'r']) {
    const chains = [
      ['upperarm', 'lowerarm', 'hand', 'middle_01'],
      ['thigh', 'calf', 'foot'],
    ];
    for (const chain of chains) {
      let last = new THREE.Quaternion();
      for (let i = 0; i < chain.length - 1; i++) {
        const from = `${chain[i]}_${s}`;
        const to = `${chain[i + 1]}_${s}`;
        const child = vrm.humanoid.getNormalizedBoneNode(BONES[to] ?? BONES[`middle_01_${s}`]);
        if (!child) continue;
        const target = child.position.clone().normalize();
        const source = at(to).sub(at(from)).normalize();
        source.x *= flip;
        source.z *= flip;
        last = new THREE.Quaternion().setFromUnitVectors(target, source);
        corrections.set(from, last);
      }
      // mãos e dedos herdam a correção do antebraço
      if (chain[0] === 'upperarm') {
        corrections.set(`hand_${s}`, last);
        for (const f of ['thumb', 'index', 'middle', 'ring', 'pinky'])
          for (let i = 1; i <= 3; i++) corrections.set(`${f}_0${i}_${s}`, last);
      }
    }
  }
  return corrections;
}

/** `rest` é o manequim em T-pose; os arquivos de animação não guardam a pose de repouso. */
function retarget(source: GLTF, rest: GLTF, vrm: VRM, clip = source.animations[0]): THREE.AnimationClip {
  rest.scene.updateMatrixWorld(true);
  const flip = vrm.meta.metaVersion === '0' ? -1 : 1;
  const srcHips = rest.scene.getObjectByName('pelvis')!.getWorldPosition(new THREE.Vector3()).y;
  const scale = (vrm.humanoid.normalizedRestPose.hips?.position?.[1] ?? srcHips) / srcHips;
  const tracks: THREE.KeyframeTrack[] = [];
  const fix = restCorrections(rest, vrm, flip);
  const identity = new THREE.Quaternion();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  for (const track of clip.tracks) {
    const [name, prop] = track.name.split('.');
    const bone = BONES[name];
    const node = bone && vrm.humanoid.getNormalizedBoneNode(bone);
    const src = rest.scene.getObjectByName(name);
    if (!node || !src?.parent) continue;
    if (prop === 'quaternion') {
      const restInv = src.getWorldQuaternion(new THREE.Quaternion()).invert();
      const parentRest = src.parent.getWorldQuaternion(new THREE.Quaternion());
      const boneFix = fix.get(name) ?? identity;
      const parentFix = (fix.get(src.parent.name) ?? identity).clone().invert();
      const values = Array.from(track.values);
      for (let i = 0; i < values.length; i += 4) {
        q.fromArray(values, i).premultiply(parentRest).multiply(restInv);
        q.x *= flip;
        q.z *= flip;
        q.premultiply(parentFix).multiply(boneFix);
        values.splice(i, 4, q.x, q.y, q.z, q.w);
      }
      tracks.push(new THREE.QuaternionKeyframeTrack(`${node.name}.quaternion`, Array.from(track.times), values));
    } else if (prop === 'position' && bone === 'hips') {
      const values = Array.from(track.values);
      for (let i = 0; i < values.length; i += 3) {
        v.fromArray(values, i).applyMatrix4(src.parent.matrixWorld);
        // só o balanço vertical: quem move o personagem é o jogo
        values.splice(i, 3, 0, v.y * scale, 0);
      }
      tracks.push(new THREE.VectorKeyframeTrack(`${node.name}.position`, Array.from(track.times), values));
    }
  }
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

function clipFor(anim: CharacterAnimState): ClipKey {
  if (anim.startsWith('atk') || anim === 'cast' || anim === 'windup') return 'attack';
  if (anim === 'roll' || anim === 'dodge') return 'roll';
  if (anim === 'jump' || anim === 'fall') return 'jump';
  if (anim === 'recover') return 'idle';
  return anim as ClipKey;
}

export class AnimeCharacter {
  readonly root = new THREE.Group();
  private mixer: THREE.AnimationMixer;
  private actions = new Map<ClipKey, THREE.AnimationAction>();
  private current: THREE.AnimationAction | null = null;
  /** Define os golpes; sem categoria, usa o corte genérico (NPCs e chefe). */
  style: WeaponCategory | null = null;
  private combat = new Map<string, THREE.AnimationAction>();
  private restBones = new Map<VRMHumanBoneName, THREE.Matrix4>();
  private armor: Armor | null = null;
  private outfit: string | null = null;
  private held: Array<{ side: 'left' | 'right'; open: boolean }> = [];
  private stride = new Map<ClipKey, number>();
  private lastPos: THREE.Vector3 | null = null;
  private speed = 0;
  /** Chamado quando um pé toca o chão andando ou correndo. */
  onStep: ((running: boolean) => void) | null = null;
  private contacts = new Map<ClipKey, number[]>();
  private stepKey: ClipKey | null = null;
  private stepPhase = 0;
  private startTimer = 0;
  private wasStill = true;
  private carry: (typeof CARRY)[WeaponCategory];
  private mainGrip: THREE.Object3D | null = null;
  private landTimer = 0;
  private wasAirborne = false;
  private takeoffTimer = 0;
  private mirrored: THREE.AnimationAction | null = null;
  private flask: THREE.Object3D | null = null;
  /** Altura do chão (mundo) em (x, z); quando existe, os pés acompanham o relevo. */
  ground: ((x: number, z: number) => number) | null = null;
  private socks: THREE.Object3D[] = [];
  private swimming = false;
  private swimPhase = 0;
  private swimBlend = 0;

  private constructor(readonly vrm: VRM, clips: Array<[ClipKey, THREE.AnimationClip]>, height: number) {
    const size = new THREE.Box3().setFromObject(vrm.scene).getSize(new THREE.Vector3());
    this.root.scale.setScalar(height / size.y);
    this.root.add(vrm.scene);
    // pose de repouso de cada osso, no espaço do modelo: base para encaixar armaduras
    this.root.updateMatrixWorld(true);
    const inverse = vrm.scene.matrixWorld.clone().invert();
    for (const name of Object.values(BONES).concat('neck')) {
      const bone = vrm.humanoid.getRawBoneNode(name);
      if (bone) this.restBones.set(name, inverse.clone().multiply(bone.matrixWorld));
    }
    // o AnimationMixer só encontra os ossos normalizados se estiverem na cena
    vrm.scene.add(vrm.humanoid.normalizedHumanBonesRoot);
    this.mixer = new THREE.AnimationMixer(vrm.scene);
    for (const [key, clip] of clips) {
      const action = this.mixer.clipAction(clip);
      if (key === 'death' || key === 'block') {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      }
      this.actions.set(key, action);
      if (key === 'guard' || key === 'takeoff' || GESTURES.has(key)) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      }
      if (key === 'slash1') this.mirrored = this.mixer.clipAction(mirrorClip(vrm, clip));
      if (RUNS.has(key)) {
        this.stride.set(key, this.strideSpeed(action));
        this.contacts.set(key, this.footContacts(action));
      }
    }
  }

  /** Velocidade (unidades/s) em que os pés do ciclo não escorregam no chão. */
  private strideSpeed(action: THREE.AnimationAction): number {
    const foot = this.vrm.humanoid.getNormalizedBoneNode('leftFoot')!;
    const hips = this.vrm.humanoid.getNormalizedBoneNode('hips')!;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    let min = Infinity;
    let max = -Infinity;
    action.play();
    for (let i = 0; i < 24; i++) {
      action.time = (i / 24) * action.getClip().duration;
      this.mixer.update(0);
      this.root.updateMatrixWorld(true);
      const z = this.vrm.scene.worldToLocal(foot.getWorldPosition(a)).z - this.vrm.scene.worldToLocal(hips.getWorldPosition(b)).z;
      min = Math.min(min, z);
      max = Math.max(max, z);
    }
    action.stop();
    return (2 * (max - min) * this.root.scale.x) / action.getClip().duration;
  }

  /** Coloca a arma dentro da palma (não no pulso) e marca a mão para fechar os dedos. */
  equip(weapon: THREE.Object3D, category: WeaponCategory, side: 'left' | 'right'): void {
    const hand = this.vrm.humanoid.getRawBoneNode(`${side}Hand`);
    if (!hand) return;
    const middle = this.vrm.humanoid.getRawBoneNode(`${side}MiddleProximal`);
    const palm = middle ? middle.position.clone().multiplyScalar(0.85) : new THREE.Vector3(side === 'right' ? 0.07 : -0.07, 0, 0);
    palm.y -= 0.022;
    const shield = category === 'Espada e Escudo' && side === 'left';
    const flat = category === 'Grimório';
    const sock = new THREE.Group();
    // lâminas e hastes saem pelo lado do polegar; arco e escudo ficam em pé
    sock.rotation.set(category === 'Arco' || flat || shield ? 0 : -Math.PI / 2, shield ? Math.PI : 0, 0);
    sock.position.copy(palm);
    if (flat) sock.position.y -= 0.05;
    sock.scale.setScalar(0.92 / this.root.scale.x);
    sock.add(weapon);
    hand.add(sock);
    this.socks.push(sock);
    if (side === 'right') {
      this.carry = CARRY[category];
      this.mainGrip = weapon;
    }
    this.held = this.held.filter((h) => h.side !== side).concat({ side, open: flat });
  }

  unequipAll(): void {
    this.held = [];
    this.socks = [];
    this.carry = undefined;
    this.mainGrip = null;
  }

  /** Dedos em volta do cabo; a animação base deixa a mão aberta. */
  private closeHands(): void {
    for (const { side, open } of this.held) {
      const s = side === 'right' ? -1 : 1;
      const curl = open ? 0.25 : 1.35;
      for (const finger of ['Index', 'Middle', 'Ring', 'Little']) {
        for (const part of ['Proximal', 'Intermediate', 'Distal']) {
          const bone = this.vrm.humanoid.getNormalizedBoneNode(`${side}${finger}${part}` as VRMHumanBoneName);
          bone?.quaternion.setFromAxisAngle(Z, s * curl);
        }
      }
      const thumb = this.vrm.humanoid.getNormalizedBoneNode(`${side}ThumbProximal`);
      thumb?.quaternion.setFromAxisAngle(Y, s * (open ? 0.1 : 0.6));
    }
  }

  /** Instantes do ciclo (0..1) em que cada pé encosta no chão, medidos na própria animação. */
  private footContacts(action: THREE.AnimationAction): number[] {
    const times: number[] = [];
    const v = new THREE.Vector3();
    const steps = 90;
    action.play();
    for (const side of ['left', 'right'] as const) {
      const foot = this.vrm.humanoid.getNormalizedBoneNode(`${side}Foot`)!;
      const heights = Array.from({ length: steps }, (_, i) => {
        action.time = (i / steps) * action.getClip().duration;
        this.mixer.update(0);
        this.root.updateMatrixWorld(true);
        return this.vrm.scene.worldToLocal(foot.getWorldPosition(v)).y;
      });
      const min = Math.min(...heights);
      const floor = min + (Math.max(...heights) - min) * 0.18;
      const hit = heights.findIndex((h, i) => h <= floor && heights[(i + steps - 1) % steps] > floor);
      if (hit >= 0) times.push(hit / steps);
    }
    action.stop();
    return times;
  }

  private detectStep(key: ClipKey): void {
    const action = this.actions.get(key);
    if (!action) return;
    const phase = (action.time / action.getClip().duration) % 1;
    const last = this.stepKey === key ? this.stepPhase : phase;
    this.stepKey = key;
    this.stepPhase = phase;
    const crossed = (t: number) => (phase >= last ? t > last && t <= phase : t > last || t <= phase);
    if (this.contacts.get(key)?.some(crossed)) this.onStep?.(key !== 'walk');
  }

  /** Armas longas: antebraço à frente do corpo, em guarda. */
  private raiseArm(): void {
    const upper = this.vrm.humanoid.getNormalizedBoneNode('rightUpperArm')!;
    const lower = this.vrm.humanoid.getNormalizedBoneNode('rightLowerArm')!;
    const rest = new THREE.Vector3(1, 0, 0);
    const u = new THREE.Quaternion().setFromUnitVectors(rest, new THREE.Vector3(0.25, -1, -0.15).normalize());
    const f = new THREE.Quaternion().setFromUnitVectors(rest, new THREE.Vector3(-0.35, -0.05, -1).normalize());
    upper.quaternion.copy(u);
    lower.quaternion.copy(u.invert().multiply(f));
  }

  /** Segunda mão no cabo das armas de duas mãos. */
  private supportHand(key: ClipKey): void {
    const offset = this.carry?.support;
    if (offset === undefined || !this.mainGrip || key === 'roll' || key === 'dive' || key === 'death' || key === 'sprint') return;
    const bone = (n: VRMHumanBoneName) => this.vrm.humanoid.getRawBoneNode(n)!;
    this.mainGrip.updateWorldMatrix(true, false);
    const target = this.mainGrip.localToWorld(new THREE.Vector3(0, offset, 0));
    const hand = bone('leftHand');
    reach(bone('leftUpperArm'), bone('leftLowerArm'), hand, target);
    // quem segura é a palma, não o pulso: desconta a distância entre os dois
    const middle = this.vrm.humanoid.getRawBoneNode('leftMiddleProximal');
    if (!middle) return;
    for (let pass = 0; pass < 2; pass++) {
      hand.updateWorldMatrix(true, true);
      const wrist = hand.getWorldPosition(new THREE.Vector3());
      const palm = middle.getWorldPosition(new THREE.Vector3()).sub(wrist).multiplyScalar(0.85);
      reach(bone('leftUpperArm'), bone('leftLowerArm'), hand, target.clone().sub(palm));
    }
  }

  /** Gira o punho para a arma apontar para a frente nas poses de locomoção. */
  private alignGrip(): void {
    for (const { side, open } of this.held) {
      const lower = this.vrm.humanoid.getNormalizedBoneNode(`${side}LowerArm`);
      const hand = this.vrm.humanoid.getNormalizedBoneNode(`${side}Hand`);
      if (!lower || !hand) continue;
      // tudo no espaço do modelo (ossos normalizados têm repouso identidade)
      const chain = new THREE.Quaternion();
      for (let o: THREE.Object3D | null = hand; o && o !== this.vrm.humanoid.normalizedHumanBonesRoot; o = o.parent) chain.premultiply(o.quaternion);
      const axis = new THREE.Vector3(side === 'right' ? 1 : -1, 0, 0).applyQuaternion(chain);
      const have = (open ? new THREE.Vector3(0, -1, 0) : new THREE.Vector3(0, 0, -1)).applyQuaternion(chain).projectOnPlane(axis);
      const aim = side === 'right' ? this.carry?.aim : undefined;
      const want = (open ? new THREE.Vector3(0, 1, 0) : aim ? new THREE.Vector3(...aim) : new THREE.Vector3(0, 0.15, -1)).projectOnPlane(axis);
      if (have.lengthSq() < 1e-4 || want.lengthSq() < 1e-4) continue;
      have.normalize();
      want.normalize();
      const angle = Math.atan2(new THREE.Vector3().crossVectors(have, want).dot(axis), have.dot(want));
      // metade no antebraço e metade no punho, para a pele não torcer
      const local = new THREE.Vector3(side === 'right' ? 1 : -1, 0, 0);
      lower.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(local, angle / 2));
      const inHand = axis.clone().applyQuaternion(chain.clone().invert());
      hand.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(inHand, angle / 2));
      // armas longas: o punho completa a inclinação que a torção sozinha não alcança
      if (aim) {
        const now = new THREE.Quaternion();
        for (let o: THREE.Object3D | null = hand; o && o !== this.vrm.humanoid.normalizedHumanBonesRoot; o = o.parent) now.premultiply(o.quaternion);
        const bend = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 0, -1).applyQuaternion(now),
          new THREE.Vector3(...aim).normalize()
        );
        hand.quaternion.copy(now.clone().multiply(hand.quaternion.clone().invert()).invert().multiply(bend.multiply(now)));
      }
    }
  }

  /** As animações de origem abrem e arqueiam as pernas; alinha coxa e canela vistas de frente. */
  private straightenLegs(): void {
    for (const side of ['left', 'right'] as const) {
      const thigh = this.vrm.humanoid.getNormalizedBoneNode(`${side}UpperLeg`);
      const shin = this.vrm.humanoid.getNormalizedBoneNode(`${side}LowerLeg`);
      const foot = this.vrm.humanoid.getNormalizedBoneNode(`${side}Foot`);
      if (!thigh || !shin || !foot) continue;
      const target = side === 'right' ? 0.035 : -0.035;
      const before = thigh.quaternion.clone().multiply(shin.quaternion);
      const knee = shin.position.clone().applyQuaternion(thigh.quaternion);
      thigh.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(Z, target - Math.atan2(knee.x, -knee.y)));
      const ankle = foot.position.clone().applyQuaternion(shin.quaternion).applyQuaternion(thigh.quaternion);
      const fix = new THREE.Quaternion().setFromAxisAngle(Z, target - Math.atan2(ankle.x, -ankle.y));
      const inThigh = thigh.quaternion.clone().invert();
      shin.quaternion.premultiply(inThigh.clone().multiply(fix).multiply(thigh.quaternion));
      // o pé continua apontando como antes
      const after = thigh.quaternion.clone().multiply(shin.quaternion);
      foot.quaternion.premultiply(after.invert().multiply(before));
    }
  }

  /** Porte de guerreiro: tronco, braços e coxas mais largos, sem mudar a altura. */
  brawn(): void {
    const bone = (n: VRMHumanBoneName) => this.vrm.humanoid.getRawBoneNode(n);
    bone('upperChest')?.scale.set(1.13, 1, 1.12);
    bone('neck')?.scale.set(1 / 1.04, 1, 1 / 1.04);
    for (const side of ['left', 'right'] as const) {
      bone(`${side}Shoulder`)?.scale.set(1 / 1.08, 1.04, 1);
      bone(`${side}UpperArm`)?.scale.set(1, 1.14, 1.14);
      bone(`${side}Hand`)?.scale.set(1, 1 / 1.1, 1 / 1.1);
      bone(`${side}UpperLeg`)?.scale.set(1.09, 1, 1.09);
      bone(`${side}Foot`)?.scale.set(1 / 1.05, 1, 1 / 1.05);
    }
  }

  static async load(file: string, height: number, only?: ClipKey[]): Promise<AnimeCharacter> {
    const gltf = await loadGltf(file, true);
    const vrm = gltf.userData.vrm as VRM;
    VRMUtils.rotateVRM0(vrm);
    vrm.scene.traverse((o) => {
      o.frustumCulled = false;
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
    files.delete(file); // o arquivo cru não precisa ficar na memória
    if (isLikelyMobile()) lighten(vrm.scene);
    const rest = await loadGltf('anim/KinemIQ_Mannequin.glb');
    const clips = await Promise.all(
      (only ?? (Object.keys(CLIPS) as ClipKey[])).map(
        async (k) => [k, retarget(await loadGltf(`anim/${CLIPS[k as keyof typeof CLIPS]}.glb`), rest, vrm)] as [ClipKey, THREE.AnimationClip]
      )
    );
    if (!only) {
      for (const [key, name] of Object.entries(MIXAMO) as Array<[keyof typeof MIXAMO, string]>) {
        try {
          clips.push([key, await mixamoClip(name, vrm)]);
        } catch (e) {
          console.warn(`Animação ${name} indisponível:`, e);
        }
      }
      try {
        const library = await loadGltf('anim/ual2.glb'); // serve de fonte e de pose de repouso
        for (const [key, name] of Object.entries(UAL) as Array<[keyof typeof UAL, string]>) {
          const source = library.animations.find((a) => a.name === name);
          if (source) clips.push([key, retarget(library, library, vrm, source)]);
        }
      } catch (e) {
        console.warn('Animações extras indisponíveis:', e);
      }
    }
    return new AnimeCharacter(vrm, clips, height);
  }

  /** Troca o conjunto de armadura visível. */
  async wear(outfit: OutfitId, gear: Gear[] = []): Promise<void> {
    const key = outfit + gear.map((g) => `|${g.slot}:${g.style}:${g.tint}`).join('');
    if (key === this.outfit) return;
    this.outfit = key;
    const armor = await equipArmor(this.vrm, this.restBones, outfit, gear);
    if (this.outfit !== key) return armor.dispose();
    this.armor?.dispose();
    this.armor = armor;
  }

  /** Prende um objeto à mão, compensando a escala do personagem. */
  hold(object: THREE.Object3D, side: 'left' | 'right'): void {
    const hand = this.vrm.humanoid.getRawBoneNode(`${side}Hand`);
    if (!hand) return;
    object.scale.multiplyScalar(1 / this.root.scale.x);
    hand.add(object);
  }

  private combatAction(move: MoveName): THREE.AnimationAction {
    // cortes capturados para as lâminas: direita, esquerda (espelhado nas duplas) e o finalizador
    if (BLADES.has(this.style!) && (move === 'atk1' || move === 'atk2' || move === 'atk3')) {
      const recorded =
        move === 'atk1' ? this.actions.get('slash1')
        : move === 'atk2' ? (this.style === 'Espadas Duplas' ? this.mirrored : this.actions.get('slash2'))
        : this.actions.get('slash3');
      if (recorded) return recorded;
    }
    const key = `${this.style}:${move}`;
    let action = this.combat.get(key);
    if (!action) {
      action = this.mixer.clipAction(combatClip(this.vrm, this.style!, move));
      this.combat.set(key, action);
    }
    return action;
  }

  /** Frasco do Elixir Carmesim na mão que leva à boca. */
  private showFlask(): void {
    if (this.flask) return;
    const hand = this.vrm.humanoid.getRawBoneNode('leftHand');
    const middle = this.vrm.humanoid.getRawBoneNode('leftMiddleProximal');
    if (!hand || !middle) return;
    const flask = new THREE.Group();
    const glass = new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x7f1d1d, roughness: 0.2, transparent: true, opacity: 0.92 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), glass);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.05, 8), glass);
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.018, 8), new THREE.MeshStandardMaterial({ color: 0x8b5a2b }));
    neck.position.y = 0.06;
    cork.position.y = 0.092;
    flask.add(body, neck, cork);
    flask.position.copy(middle.position).multiplyScalar(0.9);
    flask.position.y -= 0.035;
    flask.scale.setScalar(1 / this.root.scale.x);
    hand.add(flask);
    this.flask = flask;
  }

  /** Pés no relevo: cada um sobe ou desce conforme o chão sob ele, e o quadril acompanha o mais baixo. */
  private plantFeet(): void {
    if (!this.ground) return;
    this.root.updateWorldMatrix(true, true);
    const at = this.root.getWorldPosition(new THREE.Vector3());
    const base = this.ground(at.x, at.z);
    const legs = (['left', 'right'] as const).map((side) => {
      const thigh = this.vrm.humanoid.getRawBoneNode(`${side}UpperLeg`)!;
      const shin = this.vrm.humanoid.getRawBoneNode(`${side}LowerLeg`)!;
      const foot = this.vrm.humanoid.getRawBoneNode(`${side}Foot`)!;
      const pos = foot.getWorldPosition(new THREE.Vector3());
      const lift = THREE.MathUtils.clamp(this.ground!(pos.x, pos.z) - base, -0.22, 0.22);
      return { thigh, shin, foot, pos, lift };
    });
    if (legs.every((l) => Math.abs(l.lift) < 0.008)) return;
    const drop = Math.min(0, ...legs.map((l) => l.lift));
    const scale = this.root.getWorldScale(new THREE.Vector3()).y;
    this.vrm.scene.position.y = drop / scale;
    this.root.updateWorldMatrix(true, true);
    const front = this.vrm.meta.metaVersion === '0' ? -1 : 1;
    const forward = new THREE.Vector3(0, 0, front).applyQuaternion(this.vrm.scene.getWorldQuaternion(new THREE.Quaternion()));
    for (const l of legs) {
      const target = l.pos.clone();
      target.y += l.lift;
      placeFoot(l.thigh, l.shin, l.foot, target, forward);
    }
  }

  /** Nado: crawl quando avança, pernadas para boiar quando parado. `waterline` é a altura da água no grupo pai. */
  swim(dt: number, waterline: number): void {
    const pos = this.root.getWorldPosition(new THREE.Vector3());
    if (this.lastPos && dt > 0) {
      const v = Math.hypot(pos.x - this.lastPos.x, pos.z - this.lastPos.z) / dt;
      if (v < 40) this.speed += (v - this.speed) * Math.min(1, dt * 8);
    }
    this.lastPos = pos;
    if (!this.swimming) {
      this.swimming = true;
      this.mixer.stopAllAction();
      this.current = null;
      this.vrm.scene.position.y = 0;
      this.socks.forEach((s) => (s.visible = false));
    }
    this.swimBlend += ((this.speed > 0.35 ? 1 : 0) - this.swimBlend) * Math.min(1, dt * 5);
    const k = this.swimBlend;
    this.swimPhase += dt * (2.6 + 2.4 * k);
    const t = this.swimPhase;
    const f = this.vrm.meta.metaVersion === '0' ? -1 : 1;
    const bone = (n: VRMHumanBoneName) => this.vrm.humanoid.getNormalizedBoneNode(n);
    for (const n of SWIM_BONES) bone(n)?.quaternion.identity();

    const tilt = THREE.MathUtils.lerp(0.14, 1.32, k);
    bone('hips')?.rotation.set(f * tilt, k * Math.sin(t) * 0.16, 0);
    bone('neck')?.rotation.set(-f * tilt * 0.38, 0, 0);
    bone('head')?.rotation.set(-f * tilt * 0.38, 0, 0);

    for (const side of ['left', 'right'] as const) {
      const s = side === 'right' ? -f : f;
      const phase = t + (side === 'right' ? 0 : Math.PI);
      // braçada: à frente, puxa por baixo, volta por cima
      const crawl = new THREE.Vector3(s * 0.24, Math.cos(phase), Math.sin(phase) * f).normalize();
      // boiando: braços abertos remando
      const tread = new THREE.Vector3(s, -0.32 + Math.sin(phase) * 0.16, f * (0.3 + Math.cos(phase) * 0.28)).normalize();
      const dir = tread.lerp(crawl, k).normalize();
      bone(`${side}UpperArm`)?.quaternion.setFromUnitVectors(new THREE.Vector3(s, 0, 0), dir);
      bone(`${side}LowerArm`)?.quaternion.setFromAxisAngle(Y, -s * f * THREE.MathUtils.lerp(0.9, 0.35 + Math.max(0, -Math.sin(phase)) * 0.9, k));
      const kick = Math.sin(phase * THREE.MathUtils.lerp(1, 2.6, k));
      bone(`${side}UpperLeg`)?.rotation.set(-f * THREE.MathUtils.lerp(0.35 + kick * 0.35, kick * 0.34, k), 0, 0);
      bone(`${side}LowerLeg`)?.rotation.set(f * THREE.MathUtils.lerp(0.75 - kick * 0.35, 0.22 + Math.max(0, kick) * 0.35, k), 0, 0);
    }
    this.closeHands();
    this.vrm.update(dt);
    // parado a água fica no peito; nadando, o corpo deita na superfície
    const hips = (this.vrm.humanoid.normalizedRestPose.hips?.position?.[1] ?? 1) * this.root.scale.y;
    this.root.position.y = waterline - THREE.MathUtils.lerp(hips * 1.3, hips * 0.98, k) + Math.sin(t * 1.3) * 0.03;
  }

  private stopSwimming(): void {
    if (!this.swimming) return;
    this.swimming = false;
    for (const n of SWIM_BONES) this.vrm.humanoid.getNormalizedBoneNode(n)?.quaternion.identity();
    this.socks.forEach((s) => (s.visible = true));
  }

  /** `progress` (0..1) sincroniza golpes e esquivas com o tempo de combate do jogo. */
  update(anim: CharacterAnimState, progress: number, dt: number): void {
    // velocidade real no mundo: decide andar/correr e o ritmo dos passos
    const pos = this.root.getWorldPosition(new THREE.Vector3());
    if (this.lastPos && dt > 0) {
      const v = Math.hypot(pos.x - this.lastPos.x, pos.z - this.lastPos.z) / dt;
      // em "metros do personagem": desconta a escala do grupo pai
      const local = v / (this.root.getWorldScale(new THREE.Vector3()).x / this.root.scale.x || 1);
      if (local < 40) this.speed += (local - this.speed) * Math.min(1, dt * 12);
    }
    this.lastPos = pos;
    this.stopSwimming();
    this.vrm.scene.position.y = 0;
    let key = clipFor(anim);
    const airborne = key === 'jump';
    if (this.wasAirborne && !airborne) this.landTimer = 0.22;
    if (airborne && !this.wasAirborne) this.takeoffTimer = TAKEOFF_SECONDS;
    this.takeoffTimer = airborne ? Math.max(0, this.takeoffTimer - dt) : 0;
    this.wasAirborne = airborne;
    this.landTimer = Math.max(0, this.landTimer - dt);
    const locomotion = key === 'idle' || key === 'walk' || key === 'run';
    if (locomotion) {
      if (this.speed > 5.4 && this.actions.has('sprint')) key = 'sprint';
      else if (this.speed > 2.4 && this.actions.has('run')) key = 'run';
      else if (this.speed > 0.25) key = 'walk';
      else key = this.landTimer > 0 && this.actions.has('land') ? 'land' : 'idle';
    }
    // herói: corrida própria (com ou sem lâmina) e arrancada ao sair da parada
    const running = key === 'run' || key === 'sprint';
    if (running && this.wasStill && this.actions.has('start')) this.startTimer = START_SECONDS;
    this.startTimer = running ? Math.max(0, this.startTimer - dt) : 0;
    this.wasStill = locomotion && key === 'idle';
    if (running) {
      const armed = this.held.length > 0 && !RANGED.has(this.style ?? '');
      const own: ClipKey = this.startTimer > 0 ? 'start' : armed ? 'run_sword' : 'run_free';
      if (this.actions.has(own)) key = own;
    }
    if (anim === 'roll' && this.actions.has('dive')) key = 'dive'; // a esquiva curta segue com o rolamento antigo
    if (this.takeoffTimer > 0 && this.actions.has('takeoff')) key = 'takeoff';
    if (key === 'block' && BLADES.has(this.style ?? '') && this.actions.has('guard')) key = 'guard';
    const isMove = this.style !== null && (anim.startsWith('atk') || anim === 'cast');
    const next = isMove ? this.combatAction(anim as MoveName) : (this.actions.get(key) ?? this.actions.get('idle')!);
    if (next !== this.current) {
      next.reset().play();
      if (this.current) next.crossFadeFrom(this.current, isMove ? 0.06 : 0.14, false);
      this.current = next;
    }
    const rolling = key === 'roll' || key === 'dive';
    const gesture = GESTURES.has(key);
    const scrubbed = isMove || key === 'attack' || rolling || key === 'start' || key === 'takeoff' || key === 'guard' || gesture;
    next.paused = scrubbed;
    const stride = this.stride.get(key);
    next.timeScale = stride ? THREE.MathUtils.clamp(this.speed / stride, 0.6, 1.9) : 1;
    const length = next.getClip().duration;
    if (key === 'takeoff') next.time = (1 - this.takeoffTimer / TAKEOFF_SECONDS) * 0.4 * length;
    else if (key === 'guard') next.time = Math.min(progress * 4, 1) * 0.3 * length; // ergue a lâmina e segura
    else if (gesture) next.time = THREE.MathUtils.clamp(progress, 0, 0.999) * length;
    else if (key === 'start') next.time = (1 - this.startTimer / START_SECONDS) * 0.7 * next.getClip().duration;
    else if (scrubbed) next.time = THREE.MathUtils.clamp(anim === 'windup' ? 0.22 : isMove && this.style ? retime(this.style, progress) : progress, 0, 0.999) * next.getClip().duration;
    this.mixer.update(dt);
    const mocap = key === 'run_free' || key === 'run_sword' || key === 'start';
    if (!isMove && !rolling && !gesture && key !== 'death' && key !== 'guard' && key !== 'takeoff' && key !== 'jump') {
      // as capturas do Mixamo já têm as pernas certas
      if (!mocap) this.straightenLegs();
      if (key !== 'attack') {
        if (this.carry?.raise && key !== 'sprint' && !mocap) this.raiseArm();
        this.alignGrip();
      }
    }
    if (!gesture) this.closeHands();
    this.socks.forEach((s) => (s.visible = !gesture)); // mãos livres para beber, abrir e levantar
    if (key === 'drink') this.showFlask();
    if (this.flask) this.flask.visible = key === 'drink';
    this.vrm.update(dt);
    if (!gesture) this.supportHand(key);
    if (key === 'idle' || key === 'land' || isMove || key === 'block') this.plantFeet();
    else if (RUNS.has(key) && this.speed < 2.4) this.plantFeet();
    if (this.onStep && RUNS.has(key)) this.detectStep(key);
    else this.stepKey = null;
  }

  dispose(): void {
    this.outfit = null;
    this.armor?.dispose();
    this.mixer.stopAllAction();
    this.root.removeFromParent();
    VRMUtils.deepDispose(this.vrm.scene);
  }
}
