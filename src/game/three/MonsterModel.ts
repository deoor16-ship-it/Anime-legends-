/**
 * Monstros humanoides com modelo e animações próprias: esqueletos KayKit (CC0),
 * cada tipo com porte, cor e arma diferentes.
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { CharacterAnimState } from './Character3DBuilder';

interface Look { file: string; height: number; tint: number; eyes: number; right?: string; left?: string; strike: string; clips?: Partial<Record<ClipRole, string>> }
type ClipRole = 'idle' | 'walk' | 'run' | 'hurt' | 'death';

const SKELETON_CLIPS: Record<ClipRole, string> = { idle: 'Idle_Combat', walk: 'Running_A', run: 'Running_A', hurt: 'Hit_A', death: 'Death_A' };
const animalClips = (hurt = 'Idle_HitReact_Left'): Record<ClipRole, string> => ({
  idle: 'AnimalArmature|Idle', walk: 'AnimalArmature|Walk', run: 'AnimalArmature|Gallop', hurt: `AnimalArmature|${hurt}`, death: 'AnimalArmature|Death',
});
export const MONSTER_LOOKS: Record<string, Look> = {
  wolf: { file: '../animals/Wolf', height: 1.3, tint: 0x9aa0b4, eyes: 0xffd23c, strike: 'AnimalArmature|Attack', clips: animalClips() },
  cow: { file: '../animals/Cow', height: 1.5, tint: 0xffffff, eyes: 0, strike: 'AnimalArmature|Attack_Headbutt', clips: animalClips() },
  // no lugar das antigas galinhas de blocos
  chicken: { file: '../animals/Fox', height: 0.7, tint: 0xffffff, eyes: 0, strike: 'AnimalArmature|Attack', clips: animalClips() },
  goblin: { file: 'rogue', height: 1.45, tint: 0x8fd06a, eyes: 0xffd23c, right: 'blade', strike: '1H_Melee_Attack_Chop' },
  goblin_archer: { file: 'minion', height: 1.4, tint: 0xa9d66f, eyes: 0xffd23c, right: 'crossbow', strike: '1H_Ranged_Shoot' },
  ruin_guardian: { file: 'warrior', height: 2.3, tint: 0xc9b98f, eyes: 0x5fe0ff, right: 'axe', left: 'shield_small_a', strike: '1H_Melee_Attack_Chop' },
  void_guardian: { file: 'mage', height: 2.3, tint: 0x9d80ff, eyes: 0xe05cff, right: 'staff', strike: 'Spellcast_Shoot' },
  dungeon_flame_boss: { file: 'warrior', height: 3.4, tint: 0xff7a45, eyes: 0xffe14a, right: 'axe', left: 'shield_small_a', strike: '1H_Melee_Attack_Chop' },
};

const loader = new GLTFLoader();
const files = new Map<string, Promise<GLTF>>();
const load = (name: string) => {
  let p = files.get(name);
  if (!p) {
    p = loader.loadAsync(`${import.meta.env.BASE_URL}models/monsters/${name}.glb`);
    p.catch(() => files.delete(name));
    files.set(name, p);
  }
  return p;
};

export interface CreatureModel {
  readonly root: THREE.Group;
  update(anim: CharacterAnimState, dt: number): void;
  dispose(): void;
}

export class MonsterModel implements CreatureModel {
  readonly root = new THREE.Group();
  private mixer: THREE.AnimationMixer;
  private actions = new Map<string, THREE.AnimationAction>();
  private current: THREE.AnimationAction | null = null;
  private materials: THREE.Material[] = [];

  private constructor(private look: Look, gltf: GLTF, weapons: Array<[string, GLTF]>) {
    const model = clone(gltf.scene) as THREE.Group;
    const size = new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3());
    for (const [slot, weapon] of weapons) model.getObjectByName(slot)?.add(weapon.scene.clone());
    model.traverse((o) => {
      o.frustumCulled = false;
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      const material = (mesh.material as THREE.MeshStandardMaterial).clone();
      if (/eyes/i.test(mesh.name)) {
        material.emissive.setHex(look.eyes);
        material.emissiveIntensity = 1.6;
      } else material.color.multiply(new THREE.Color(look.tint));
      mesh.material = material;
      this.materials.push(material);
    });
    this.root.scale.setScalar(look.height / size.y);
    this.root.add(model);
    this.mixer = new THREE.AnimationMixer(model);
    for (const clip of gltf.animations) this.actions.set(clip.name, this.mixer.clipAction(clip));
    const death = this.actions.get((look.clips ?? SKELETON_CLIPS).death!);
    death?.setLoop(THREE.LoopOnce, 1);
    if (death) death.clampWhenFinished = true;
  }

  static async create(kind: string): Promise<CreatureModel> {
    if (kind === 'slime') return new SlimeModel();
    const look = MONSTER_LOOKS[kind];
    const slots = ([['handslotr', look.right], ['handslotl', look.left]] as const).filter(([, w]) => w);
    const [gltf, ...weapons] = await Promise.all([load(look.file), ...slots.map(([, w]) => load(w!))]);
    return new MonsterModel(look, gltf, slots.map(([slot], i) => [slot, weapons[i]]));
  }

  update(anim: CharacterAnimState, dt: number): void {
    const clips = { ...SKELETON_CLIPS, ...this.look.clips };
    const name =
      anim === 'windup' || anim === 'recover' ? this.look.strike
      : anim === 'run' || anim === 'walk' || anim === 'hurt' || anim === 'death' ? clips[anim]
      : clips.idle;
    const next = this.actions.get(name) ?? this.actions.get(clips.idle)!;
    const strike = name === this.look.strike;
    if (next !== this.current) {
      next.reset().play();
      if (this.current) next.crossFadeFrom(this.current, 0.14, false);
      this.current = next;
    }
    // o golpe arma devagar (aviso ao jogador) e termina no momento do dano
    next.paused = false;
    next.timeScale = !strike ? 1 : anim === 'windup' ? 0.55 : 1.5;
    this.mixer.update(dt);
  }

  dispose(): void {
    this.mixer.stopAllAction();
    this.root.removeFromParent();
    this.materials.forEach((m) => m.dispose());
  }
}

/** Slime de gelatina: corpo liso translúcido que achata e estica, com núcleo brilhante e rosto. */
export class SlimeModel implements CreatureModel {
  readonly root = new THREE.Group();
  private body = new THREE.Group();
  private owned: Array<{ dispose(): void }> = [];
  private t = Math.random() * 6;
  private dead = 0;

  constructor() {
    const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
      this.owned.push(geo, mat);
      return new THREE.Mesh(geo, mat);
    };
    // gota: base achatada e topo levemente pontudo
    const geo = new THREE.SphereGeometry(0.55, 40, 28);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 0.55;
      const widen = y < 0 ? 1.12 : 1 - y * y * 0.12;
      const lift = y < 0 ? y * 0.45 : y * 0.9 + Math.pow(y, 6) * 0.22;
      pos.setXYZ(i, pos.getX(i) * widen, lift * 0.55, pos.getZ(i) * widen);
    }
    geo.computeVertexNormals();
    const skin = mesh(geo, new THREE.MeshPhysicalMaterial({
      color: 0x4ade80, emissive: 0x0b5d2e, emissiveIntensity: 0.55, roughness: 0.12,
      clearcoat: 1, transparent: true, opacity: 0.82,
    }));
    skin.position.y = 0.25;
    skin.castShadow = true;
    const core = mesh(new THREE.SphereGeometry(0.17, 20, 14), new THREE.MeshBasicMaterial({ color: 0xd9ffb0 }));
    core.position.set(0, 0.25, -0.06);
    this.body.add(core, skin);
    for (const side of [-1, 1]) {
      const eye = mesh(new THREE.SphereGeometry(0.085, 16, 12), new THREE.MeshBasicMaterial({ color: 0x0c1a14 }));
      eye.position.set(side * 0.18, 0.37, 0.5);
      eye.scale.set(0.85, 1.25, 0.5);
      const shine = mesh(new THREE.SphereGeometry(0.028, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      shine.position.set(side * 0.18 + 0.03, 0.43, 0.548);
      this.body.add(eye, shine);
    }
    this.root.add(this.body);
  }

  update(anim: CharacterAnimState, dt: number): void {
    this.t += dt;
    let squash = Math.sin(this.t * 3) * 0.05;
    let hop = 0;
    let lean = 0;
    if (anim === 'walk' || anim === 'run') {
      const k = Math.abs(Math.sin(this.t * 6));
      hop = k * 0.32;
      squash = (k - 0.45) * 0.34;
    } else if (anim === 'windup') squash = -0.3;
    else if (anim === 'recover') { squash = 0.3; lean = 0.35; hop = 0.18; }
    else if (anim === 'hurt') squash = Math.sin(this.t * 40) * 0.2;
    this.dead = anim === 'death' ? Math.min(1, this.dead + dt * 2.5) : 0;
    const flat = 1 - this.dead * 0.85;
    this.body.scale.set((1 - squash * 0.6) * (1 + this.dead * 0.7), (1 + squash) * flat, (1 - squash * 0.6) * (1 + this.dead * 0.7));
    this.body.position.set(0, hop, lean);
  }

  dispose(): void {
    this.root.removeFromParent();
    this.owned.forEach((o) => o.dispose());
  }
}
