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
import { equipArmor, type Armor } from './ArmorSystem';
import { isLikelyMobile } from './PerformanceLodSystem';

const CLIPS = {
  idle: 'Idle_relaxed', walk: 'Walk_forwards', run: 'Run_jog_forwards', attack: 'Sword_slash',
  roll: 'Dodge_roll', jump: 'Jump_in_the_air', hurt: 'Hit_to_the_chest', death: 'Death_fall_backwards',
} as const;
type ClipKey = keyof typeof CLIPS;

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
function retarget(source: GLTF, rest: GLTF, vrm: VRM): THREE.AnimationClip {
  const clip = source.animations[0];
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
  private outfit: OutfitId | null = null;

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
      if (key === 'death') {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      }
      this.actions.set(key, action);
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
        async (k) => [k, retarget(await loadGltf(`anim/${CLIPS[k]}.glb`), rest, vrm)] as [ClipKey, THREE.AnimationClip]
      )
    );
    return new AnimeCharacter(vrm, clips, height);
  }

  /** Troca o conjunto de armadura visível. */
  async wear(outfit: OutfitId): Promise<void> {
    if (outfit === this.outfit) return;
    this.outfit = outfit;
    const armor = await equipArmor(this.vrm, this.restBones, outfit);
    if (this.outfit !== outfit) return armor.dispose();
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
    const key = `${this.style}:${move}`;
    let action = this.combat.get(key);
    if (!action) {
      action = this.mixer.clipAction(combatClip(this.vrm, this.style!, move));
      this.combat.set(key, action);
    }
    return action;
  }

  /** `progress` (0..1) sincroniza golpes e esquivas com o tempo de combate do jogo. */
  update(anim: CharacterAnimState, progress: number, dt: number): void {
    const key = clipFor(anim);
    const isMove = this.style !== null && (anim.startsWith('atk') || anim === 'cast');
    const next = isMove ? this.combatAction(anim as MoveName) : (this.actions.get(key) ?? this.actions.get('idle')!);
    if (next !== this.current) {
      next.reset().play();
      if (this.current) next.crossFadeFrom(this.current, isMove ? 0.06 : 0.14, false);
      this.current = next;
    }
    const scrubbed = isMove || key === 'attack' || key === 'roll';
    next.paused = scrubbed;
    if (scrubbed) next.time = THREE.MathUtils.clamp(anim === 'windup' ? 0.22 : progress, 0, 0.999) * next.getClip().duration;
    this.mixer.update(dt);
    this.vrm.update(dt);
  }

  dispose(): void {
    this.outfit = null;
    this.armor?.dispose();
    this.mixer.stopAllAction();
    this.root.removeFromParent();
    VRMUtils.deepDispose(this.vrm.scene);
  }
}
