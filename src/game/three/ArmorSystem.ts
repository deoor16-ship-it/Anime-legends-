/**
 * Armaduras modulares: peças 3D (MIT, github.com/holokat/game-assets) presas aos ossos do herói.
 * Novo conjunto = nova entrada em SETS; nova peça = arquivo em public/models/armor.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { VRM, VRMHumanBoneName } from '@pixiv/three-vrm';
import type { EquipmentSlot, OutfitId } from '../../types/game';

/** Uma peça equipada no inventário, além do traje do peitoral. */
/** Material da peça: couro (leves), placas (pesadas), malha (arcanas) ou couro com espinhos (bestiais). */
export type GearStyle = 'leather' | 'plate' | 'chain' | 'beast';
export interface Gear { slot: EquipmentSlot; style: GearStyle; tint: number }

interface ArmorSet { pieces: string[]; base: number; trim: number; glow?: number; metal: number; rough: number }

const pieces = (mat: string, ...names: string[]) => names.map((n) => `${mat}_${n}`);
const SETS: Record<OutfitId, ArmorSet> = {
  casual: { pieces: pieces('leather', 'wrists', 'waist', 'feet'), base: 0x2a1d1c, trim: 0x8d96a8, metal: 0.35, rough: 0.55 },
  shadow_warrior: { pieces: pieces('leather', 'chest', 'wrists', 'waist', 'legs', 'feet'), base: 0x17151f, trim: 0xa3162c, metal: 0.45, rough: 0.45 },
  celestial_knight: { pieces: pieces('plate', 'chest', 'wrists', 'waist', 'legs', 'feet'), base: 0xc9d3e6, trim: 0xe0b14a, metal: 0.85, rough: 0.28 },
  arcane_warrior: { pieces: [...pieces('chain', 'chest', 'wrists', 'waist', 'legs', 'feet'), 'cloth_back'], base: 0x2b3f8f, trim: 0x66d9ff, glow: 0x1b6fa8, metal: 0.55, rough: 0.4 },
  crimson_demon: { pieces: [...pieces('plate', 'chest', 'wrists', 'waist', 'legs', 'feet'), 'plate_back'], base: 0x3a0a10, trim: 0xff3b30, glow: 0x8a0f08, metal: 0.75, rough: 0.32 },
  divine_guardian: { pieces: [...pieces('plate', 'chest', 'wrists', 'waist', 'legs', 'feet'), 'plate_back'], base: 0xf2eee0, trim: 0xffc93c, glow: 0x8a6510, metal: 0.8, rough: 0.22 },
};

type P = [number, number, number];
/** Trechos do corpo no espaço das peças (y para cima, altura ~8,2) e os ossos correspondentes. */
interface Segment { bone: VRMHumanBoneName; end: VRMHumanBoneName; a: P; b: P; girth: number; depth: number }
const segments: Segment[] = [
  { bone: 'upperChest', end: 'neck', a: [0, 5.3, 0], b: [0, 6.55, 0], girth: 0.182, depth: 0.232 },
  { bone: 'hips', end: 'spine', a: [0, 4.1, 0], b: [0, 4.8, 0], girth: 0.172, depth: 0.205 },
];
for (const [s, side] of [[-1, 'left'], [1, 'right']] as const) {
  // no espaço do VRM 0.x o lado esquerdo fica em -x (depois de girar a peça 180°)
  const x = (v: number) => -s * v;
  segments.push(
    { bone: `${side}UpperArm`, end: `${side}LowerArm`, a: [x(1.2), 6.15, 0], b: [x(1.52), 4.95, 0], girth: 0.2, depth: 0.2 },
    { bone: `${side}LowerArm`, end: `${side}Hand`, a: [x(1.52), 4.95, 0], b: [x(1.76), 4.0, 0.05], girth: 0.2, depth: 0.2 },
    { bone: `${side}UpperLeg`, end: `${side}LowerLeg`, a: [x(0.55), 4.0, 0], b: [x(0.66), 2.2, 0], girth: 0.2, depth: 0.19 },
    { bone: `${side}LowerLeg`, end: `${side}Foot`, a: [x(0.66), 2.2, 0], b: [x(0.76), 0.45, 0], girth: 0.2, depth: 0.19 },
    { bone: `${side}Foot`, end: `${side}Toes`, a: [x(0.87), 0.45, 0], b: [x(0.89), 0.08, 0.6], girth: 0.2, depth: 0.2 }
  );
}

segments.push({ bone: 'head', end: 'head', a: [0, 7.28, 0], b: [0, 8.2, 0], girth: 0.232, depth: 0.25 });
const HEAD = segments[segments.length - 1];
const SLOT_PIECE: Partial<Record<EquipmentSlot, string>> = { capacete: 'head', luvas: 'wrists', calcas: 'legs', botas: 'feet' };

/** Colar, amuleto e anel: pequenos demais para os modelos, feitos aqui. */
function jewel(vrm: VRM, gear: Gear): THREE.Object3D | null {
  const ring = gear.slot === 'anel';
  const bone = vrm.humanoid.getRawBoneNode(ring ? 'rightIndexProximal' : 'upperChest');
  const neck = vrm.humanoid.getRawBoneNode('neck');
  if (!bone || !neck) return null;
  const gold = new THREE.MeshStandardMaterial({ color: 0xe9c46a, metalness: 0.9, roughness: 0.25 });
  const stone = new THREE.MeshStandardMaterial({ color: gear.tint, emissive: gear.tint, emissiveIntensity: 0.7, roughness: 0.15 });
  const group = new THREE.Group();
  if (ring) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.003, 8, 20), gold);
    band.rotation.y = Math.PI / 2;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.006), stone);
    gem.position.y = 0.012;
    group.add(band, gem);
    group.position.x = -0.012;
  } else {
    // frente do corpo é -z no VRM 0.x
    const amulet = gear.slot === 'amuleto';
    const drop = amulet ? 0.17 : 0.09;
    const chain = new THREE.CatmullRomCurve3(
      [[0.055, 0.02, -0.04], [0.035, -drop * 0.6, -0.105], [0, -drop, -0.12], [-0.035, -drop * 0.6, -0.105], [-0.055, 0.02, -0.04]]
        .map((p) => new THREE.Vector3(...(p as P)))
    );
    const cord = new THREE.Mesh(new THREE.TubeGeometry(chain, 32, 0.004, 6), gold);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(amulet ? 0.028 : 0.018), stone);
    gem.position.set(0, -drop - 0.015, -0.125);
    gem.scale.y = 1.35;
    group.add(cord, gem);
    group.position.copy(neck.position);
    group.position.y -= 0.1;
    group.position.z -= 0.012;
  }
  bone.add(group);
  group.userData.materials = [gold, stone];
  return group;
}

const SPIKE_BONES: Partial<Record<EquipmentSlot, VRMHumanBoneName[]>> = {
  capacete: ['head'], luvas: ['leftLowerArm', 'rightLowerArm'], calcas: ['leftUpperLeg', 'rightUpperLeg'],
  botas: ['leftLowerLeg', 'rightLowerLeg'], capa: ['leftUpperArm', 'rightUpperArm'],
};

/** Espinhos de osso nas peças bestiais; na cabeça viram dois chifres. */
function spikes(vrm: VRM, gear: Gear): THREE.Object3D[] {
  return (SPIKE_BONES[gear.slot] ?? []).flatMap((name, i) => {
    const bone = vrm.humanoid.getRawBoneNode(name);
    if (!bone) return [];
    const head = gear.slot === 'capacete';
    const material = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.45, emissive: gear.tint, emissiveIntensity: 0.15 });
    const group = new THREE.Group();
    for (const side of head ? [-1, 1] : [i === 0 ? -1 : 1]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.022, head ? 0.16 : 0.09, 6), material);
      if (head) {
        spike.position.set(side * 0.085, 0.19, 0);
        spike.rotation.z = -side * 0.6;
      } else {
        spike.position.x = side * 0.07;
        spike.rotation.z = -side * Math.PI * 0.5;
      }
      group.add(spike);
    }
    group.userData.materials = [material];
    bone.add(group);
    return [group];
  });
}

const loader = new GLTFLoader();
const files = new Map<string, Promise<THREE.Group>>();
const loadPiece = (name: string) => {
  let p = files.get(name);
  if (!p) {
    p = loader.loadAsync(`${import.meta.env.BASE_URL}models/armor/${name}.glb`).then((g) => g.scene);
    p.catch(() => files.delete(name));
    files.set(name, p);
  }
  return p;
};

function distanceTo(point: THREE.Vector3, s: Segment): number {
  const line = new THREE.Line3(new THREE.Vector3(...s.a), new THREE.Vector3(...s.b));
  return line.closestPointToPoint(point, true, new THREE.Vector3()).distanceTo(point);
}

export interface Armor { dispose(): void }

/** Deve ser chamado com o personagem em pose de repouso (`rest`: posições dos ossos em vrm.scene). */
export async function equipArmor(
  vrm: VRM,
  rest: Map<VRMHumanBoneName, THREE.Matrix4>,
  outfit: OutfitId,
  gear: Gear[] = []
): Promise<Armor> {
  const set = SETS[outfit] ?? SETS.casual;
  const make = (color: number) =>
    new THREE.MeshStandardMaterial({
      color, metalness: set.metal, roughness: set.rough, side: THREE.DoubleSide,
      emissive: set.glow ?? 0x000000, emissiveIntensity: color === set.trim ? 0.9 : 0.12,
    });
  const base = make(set.base);
  const trim = make(set.trim);
  const added: THREE.Object3D[] = [];
  // peças equipadas substituem as do traje e usam a cor do próprio item
  const wanted = new Map<string, THREE.Material | null>(set.pieces.map((p) => [p, null]));
  const gearMaterials: THREE.Material[] = [];
  for (const item of gear) {
    const part = item.slot === 'capa' ? 'back' : SLOT_PIECE[item.slot];
    if (!part) continue;
    for (const name of wanted.keys()) if (name.endsWith(`_${part}`)) wanted.delete(name);
    const heavy = item.style === 'plate';
    const arcane = item.style === 'chain';
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(item.tint).multiplyScalar(0.75), metalness: heavy ? 0.8 : arcane ? 0.6 : 0.25,
      roughness: heavy ? 0.3 : arcane ? 0.38 : 0.65, side: THREE.DoubleSide,
      emissive: arcane ? item.tint : 0x000000, emissiveIntensity: arcane ? 0.3 : 0,
    });
    gearMaterials.push(material);
    // não há elmo nem capa de malha: usa o de couro e a capa de tecido
    const kind = item.style === 'beast' ? 'leather' : item.style === 'chain' && part === 'head' ? 'leather' : item.style;
    wanted.set(item.slot === 'capa' ? 'cloth_back' : `${kind}_${part}`, material);
  }
  const names = [...wanted.keys()];
  const sources = await Promise.all(names.map(loadPiece));
  // o cabelo atravessaria o elmo
  const hair: THREE.Object3D[] = [];
  if (gear.some((g) => g.slot === 'capacete'))
    vrm.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && [mesh.material].flat().some((m) => /hair/i.test(m.name))) hair.push(o);
    });
  hair.forEach((o) => (o.visible = false));
  for (const item of gear) {
    if (item.slot !== 'colar' && item.slot !== 'amuleto' && item.slot !== 'anel') continue;
    const piece = jewel(vrm, item);
    if (piece) added.push(piece);
  }
  for (const item of gear) if (item.style === 'beast') added.push(...spikes(vrm, item));
  const turn = new THREE.Matrix4().makeRotationY(Math.PI);

  sources.forEach((source, index) => {
    const name = names[index];
    const own = wanted.get(name);
    source.updateMatrixWorld(true);
    source.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      // a "calça" da peça cobre a perna inteira e não dobra no joelho: a do modelo já basta
      if (/trouser/i.test(`${mesh.name} ${mesh.parent?.name}`)) return;
      const center = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3()).applyMatrix4(turn);
      // cintura, peito e capa são do tronco; o resto vai para o trecho mais próximo
      let seg: Segment;
      if (name.endsWith('_head')) seg = HEAD;
      else if (name.endsWith('_waist')) seg = segments[1];
      else if (name.endsWith('_back') || (name.endsWith('_chest') && Math.abs(center.x) < 0.95)) seg = segments[0];
      else {
        // cada tipo de peça só pode ir para os ossos da sua região
        const region = name.endsWith('_legs') ? /Leg$/ : name.endsWith('_feet') ? /Foot$/ : /Arm$/;
        seg = segments
          .filter((c) => region.test(c.bone))
          .reduce((a, b) => (distanceTo(center, b) < distanceTo(center, a) ? b : a));
      }
      const from = rest.get(seg.bone);
      const to = rest.get(seg.end) ?? rest.get(seg.bone);
      if (!from || !to) return;
      const a = new THREE.Vector3(...seg.a);
      const armorDir = new THREE.Vector3(...seg.b).sub(a);
      const v0 = new THREE.Vector3().setFromMatrixPosition(from);
      const boneDir = new THREE.Vector3().setFromMatrixPosition(to).sub(v0);
      if (boneDir.lengthSq() < 1e-6) boneDir.set(0, 0, -0.1);
      // tronco e botas não giram com o osso: só acompanham a posição
      const torso = seg === segments[0] || seg === segments[1] || seg === HEAD || seg.bone.endsWith('Foot');
      const length = torso ? (seg === HEAD ? 0.23 : 0.2) : boneDir.length() / armorDir.length();
      // gira a partir de "para baixo" para a frente da peça continuar sendo a frente
      const down = new THREE.Vector3(0, -1, 0);
      const fit = new THREE.Matrix4()
        .makeTranslation(v0.x, v0.y, v0.z)
        .multiply(new THREE.Matrix4().makeRotationFromQuaternion(
          new THREE.Quaternion().setFromUnitVectors(down, torso ? down : boneDir.clone().normalize())))
        .multiply(new THREE.Matrix4().makeScale(seg.girth, length, seg.depth))
        .multiply(new THREE.Matrix4().makeRotationFromQuaternion(
          new THREE.Quaternion().setFromUnitVectors(torso ? down : armorDir.clone().normalize(), down)))
        .multiply(new THREE.Matrix4().makeTranslation(-a.x, -a.y, -a.z))
        .multiply(turn)
        .multiply(mesh.matrixWorld);
      const bone = vrm.humanoid.getRawBoneNode(seg.bone);
      if (!bone) return;
      const metalName = (mesh.material as THREE.Material).name;
      const part = new THREE.Mesh(mesh.geometry, /edge|trim|gold|accent/i.test(metalName) ? trim : (own ?? base));
      part.matrixAutoUpdate = false;
      part.matrix.copy(from).invert().multiply(fit);
      part.castShadow = true;
      part.frustumCulled = false;
      bone.add(part);
      added.push(part);
    });
  });

  return {
    dispose() {
      added.forEach((o) => {
        o.removeFromParent();
        o.traverse((c) => (c as THREE.Mesh).geometry?.dispose());
        (o.userData.materials as THREE.Material[] | undefined)?.forEach((m) => m.dispose());
      });
      hair.forEach((o) => (o.visible = true));
      gearMaterials.forEach((m) => m.dispose());
      base.dispose();
      trim.dispose();
    },
  };
}
