/**
 * Monstros humanoides com modelo e animações próprias: esqueletos KayKit (CC0),
 * cada tipo com porte, cor e arma diferentes.
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { CharacterAnimState } from './Character3DBuilder';

interface Look { file: string; height: number; tint: number; eyes: number; right?: string; left?: string; strike: string }
export const MONSTER_LOOKS: Record<string, Look> = {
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

export class MonsterModel {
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
    const death = this.actions.get('Death_A');
    death?.setLoop(THREE.LoopOnce, 1);
    if (death) death.clampWhenFinished = true;
  }

  static async create(kind: string): Promise<MonsterModel> {
    const look = MONSTER_LOOKS[kind];
    const slots = ([['handslotr', look.right], ['handslotl', look.left]] as const).filter(([, w]) => w);
    const [gltf, ...weapons] = await Promise.all([load(look.file), ...slots.map(([, w]) => load(w!))]);
    return new MonsterModel(look, gltf, slots.map(([slot], i) => [slot, weapons[i]]));
  }

  update(anim: CharacterAnimState, dt: number): void {
    const name =
      anim === 'windup' || anim === 'recover' ? this.look.strike
      : anim === 'run' || anim === 'walk' ? 'Running_A'
      : anim === 'hurt' ? 'Hit_A'
      : anim === 'death' ? 'Death_A'
      : 'Idle_Combat';
    const next = this.actions.get(name) ?? this.actions.get('Idle_Combat')!;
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
