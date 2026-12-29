/**
 * Golpes por categoria de arma, escritos como poses-chave no esqueleto humanoide do VRM.
 * Direções em (direita, cima, frente) relativas ao tronco. O tempo 0..1 segue o progresso do jogo.
 */
import * as THREE from 'three';
import type { VRM, VRMHumanBoneName } from '@pixiv/three-vrm';
import type { WeaponCategory } from '../../types/game';

type Dir = [number, number, number];
type Arm = [upper: Dir, fore: Dir, blade: Dir];
interface Pose { yaw: number; lean: number; drop: number; R: Arm; L: Arm; step: number }

const pose = (yaw: number, lean: number, drop: number, R: Arm, L: Arm, step = 0.5): Pose => ({ yaw, lean, drop, R, L, step });

// braços reutilizados
const restR: Arm = [[0.35, -1, 0.05], [0.15, -0.6, 0.8], [0, 0.35, 1]];
const restL: Arm = [[-0.35, -1, 0.05], [-0.15, -0.6, 0.8], [0, 0.35, 1]];
const guardL: Arm = [[-0.5, -0.7, 0.4], [0.3, 0.1, 1], [0, 0, 1]];
const openL: Arm = [[-1, -0.35, -0.2], [-0.8, 0, 0.3], [-0.3, 0.5, 1]];
const highR: Arm = [[0.5, 0.9, -0.1], [-0.2, 0.8, -0.5], [0, 0.3, -1]];
const downR: Arm = [[0.15, -0.35, 1], [-0.15, -0.45, 1], [0, -0.55, 1]];
const rightR: Arm = [[1, 0.1, -0.3], [0.9, 0.2, 0.3], [0.8, 0.2, -0.5]];
const leftR: Arm = [[-0.3, -0.1, 1], [-1, 0, 0.4], [-1, 0, -0.1]];
const frontR: Arm = [[0.2, 0, 1], [0, 0, 1], [0, 0.05, 1]];
const chamberR: Arm = [[0.45, -0.7, -0.55], [0, 0.05, 1], [0, 0.05, 1]];
const mirror = (a: Arm): Arm => a.map(([x, y, z]) => [-x, y, z] as Dir) as Arm;
/** Segunda mão no cabo de armas de duas mãos. */
const support = (a: Arm): Arm => [[a[0][0] * 0.3 + 0.45, a[0][1] - 0.15, a[0][2] + 0.6], [a[1][0] * 0.5 + 0.5, a[1][1], a[1][2] + 0.3], a[2]];

const two = (yaw: number, lean: number, drop: number, R: Arm, step = 0.7) => pose(yaw, lean, drop, R, support(R), step);
/** anticipação → golpe → continuação → volta */
type Move = [ready: Pose, hit: Pose, follow: Pose];

const slashR: Move = [pose(-45, 0, 0.02, rightR, guardL), pose(30, 14, 0.07, leftR, openL, 0.9), pose(50, 12, 0.07, leftR, openL, 0.9)];
const slashBack: Move = [pose(50, 5, 0.03, leftR, guardL), pose(-30, 12, 0.06, rightR, openL, 0.8), pose(-50, 10, 0.05, rightR, openL, 0.8)];
const chop: Move = [pose(-20, -12, 0, highR, guardL, 0.3), pose(10, 30, 0.14, downR, openL, 1), pose(18, 34, 0.15, downR, openL, 1)];
const thrust: Move = [pose(-55, 0, 0.05, chamberR, guardL, 0.3), pose(15, 20, 0.12, frontR, openL, 1), pose(20, 22, 0.12, frontR, openL, 1)];
const cast: Move = [
  pose(-30, -8, 0.02, [[0.4, -0.3, -0.3], [0.1, 0.5, 0.6], [0, 1, 0.2]], guardL, 0.2),
  pose(10, 10, 0.07, [[0.2, 0.25, 1], [0, 0.3, 1], [0, 1, 0.5]], [[-0.5, 0, 0.8], [0, 0.1, 1], [0, 0, 1]], 0.7),
  pose(12, 8, 0.06, [[0.25, 0.45, 1], [0, 0.55, 1], [0, 1, 0.2]], [[-0.6, 0, 0.7], [0, 0.2, 1], [0, 0, 1]], 0.7),
];

const BASIC: Record<WeaponCategory, [Move, Move, Move]> = {
  'Espadas Duplas': [
    [pose(-35, 0, 0.02, rightR, restL), pose(30, 12, 0.07, leftR, openL, 0.9), pose(45, 10, 0.06, leftR, openL, 0.9)],
    [pose(35, 0, 0.02, restR, mirror(rightR)), pose(-30, 12, 0.07, openL.map(([x, y, z]) => [-x, y, z]) as Arm, mirror(leftR), 0.9), pose(-45, 10, 0.06, mirror(openL), mirror(leftR), 0.9)],
    [pose(0, -14, 0, highR, mirror(highR), 0.3), pose(0, 30, 0.14, downR, mirror(downR), 1), pose(0, 34, 0.15, rightR, mirror(rightR), 1)],
  ],
  Katana: [
    [pose(55, 18, 0.13, [[-0.25, -0.7, 0.5], [-1, -0.25, 0.3], [-0.5, -0.2, -1]], [[-0.5, -0.8, -0.1], [0.2, -0.3, 0.9], [0, 0, 1]], 0.9),
     pose(-40, 16, 0.12, rightR, openL, 1), pose(-55, 14, 0.11, rightR, openL, 1)],
    [two(-40, 0, 0.03, highR), two(30, 24, 0.12, downR, 1), two(45, 24, 0.12, leftR, 1)],
    [two(0, -15, 0, highR, 0.3), two(0, 34, 0.16, downR, 1), two(0, 36, 0.17, downR, 1)],
  ],
  'Espadão': [
    [two(-65, 0, 0.08, rightR), two(40, 20, 0.14, leftR, 1), two(70, 18, 0.13, leftR, 1)],
    [two(65, 4, 0.08, leftR), two(-35, 18, 0.14, rightR, 1), two(-65, 16, 0.13, rightR, 1)],
    [two(0, -22, 0.02, highR, 0.3), two(0, 45, 0.24, downR, 1), two(0, 48, 0.25, downR, 1)],
  ],
  'Lâminas Mágicas': [slashR, slashBack, cast],
  'Lança': [
    [two(-60, 0, 0.07, chamberR), two(10, 18, 0.13, frontR, 1), two(14, 20, 0.13, frontR, 1)],
    [two(-55, 10, 0.12, [[0.4, -0.8, -0.4], [0.1, -0.3, 1], [0, -0.2, 1]]), two(5, 14, 0.1, [[0.2, 0.2, 1], [0, 0.35, 1], [0, 0.3, 1]], 1), two(5, 8, 0.08, [[0.25, 0.4, 1], [0, 0.6, 1], [0, 0.55, 1]], 1)],
    [two(-70, 0, 0.08, rightR), two(45, 16, 0.15, leftR, 1), two(75, 16, 0.14, leftR, 1)],
  ],
  'Espada e Escudo': [
    [pose(-40, 0, 0.04, rightR, guardL), pose(30, 12, 0.08, leftR, guardL, 0.8), pose(42, 10, 0.08, leftR, guardL, 0.8)],
    // pancada de escudo
    [pose(45, 0, 0.08, chamberR, [[-0.6, -0.6, -0.2], [0, 0, 1], [0, 0, 1]], 0.3), pose(-30, 22, 0.13, chamberR, mirror(frontR), 1), pose(-35, 22, 0.13, chamberR, mirror(frontR), 1)],
    [pose(-25, -10, 0, highR, guardL, 0.3), pose(15, 28, 0.15, downR, guardL, 1), pose(20, 30, 0.15, downR, guardL, 1)],
  ],
  'Cajado Arcano': [cast, slashR, chop],
  'Grimório': [
    cast,
    [pose(25, -5, 0.02, guardL, restL, 0.2), pose(-20, 8, 0.06, rightR, [[-0.3, -0.2, 1], [0.1, 0.2, 1], [0, 0, 1]], 0.6), pose(-25, 8, 0.06, rightR, guardL, 0.6)],
    [pose(0, 12, 0.14, mirror(guardL), guardL, 0.3), pose(0, -16, 0, highR, mirror(highR), 0.4), pose(0, -18, 0, highR, mirror(highR), 0.4)],
  ],
  Arco: ((): [Move, Move, Move] => {
    const aim: Arm = [[-0.05, 0.05, 1], [0, 0.02, 1], [0, 0, 1]];
    const draw: Arm = [[0.9, 0.15, -0.35], [-0.85, 0.05, 0.5], [0, 0, 1]];
    const loose: Arm = [[0.9, 0.1, -0.5], [0.3, -0.1, -0.6], [0, 0, 1]];
    const shot = (up: number): Move => [pose(-55, -up, 0.05, draw, aim, 0.6), pose(-60, -up, 0.06, loose, aim, 0.6), pose(-55, -up, 0.05, loose, aim, 0.6)];
    return [shot(0), shot(6), shot(18)];
  })(),
  'Armas Espirituais': [slashR, [slashBack[0], pose(-20, 14, 0.08, openL, mirror(leftR), 0.9), pose(-35, 12, 0.07, openL, mirror(leftR), 0.9)], cast],
};

export type MoveName = 'atk1' | 'atk2' | 'atk3' | 'atk_spin' | 'atk_thrust' | 'atk_plunge' | 'cast';

function keysFor(category: WeaponCategory, move: MoveName): Array<[number, Pose]> {
  const basic = BASIC[category] ?? BASIC['Espadas Duplas'];
  const both = category === 'Espadas Duplas' || category === 'Armas Espirituais';
  if (move === 'atk_spin') {
    const L = both ? mirror(rightR) : openL;
    return [0, 0.15, 0.3, 0.45, 0.6, 0.75].map((t, i) => [t, pose([-60, 60, 180, 300, 360, 380][i], 10, 0.1, rightR, L, 0.4)] as [number, Pose]);
  }
  if (move === 'atk_plunge') {
    const up = pose(0, -20, 0, highR, mirror(highR), 0.2);
    const down = pose(0, 50, 0.3, downR, both ? mirror(downR) : support(downR), 1);
    return [[0, up], [0.35, up], [0.55, down], [0.85, down]];
  }
  const source = move === 'cast' ? cast : move === 'atk_thrust' ? thrust : basic[move === 'atk1' ? 0 : move === 'atk2' ? 1 : 2];
  const [ready, hit, follow] = source;
  return [[0.16, ready], [0.4, hit], [0.68, follow]];
}

const RIGHT = new THREE.Vector3(1, 0, 0);
const DOWN = new THREE.Vector3(0, -1, 0);
const UP = new THREE.Vector3(0, 1, 0);
const FRONT = new THREE.Vector3(0, 0, -1); // VRM 0.x olha para -Z
const vec = ([r, u, f]: Dir) => new THREE.Vector3(r, u, -f).normalize();
const from = (a: THREE.Vector3, b: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(a, b);

function solve(p: Pose): Map<VRMHumanBoneName, THREE.Quaternion> {
  const out = new Map<VRMHumanBoneName, THREE.Quaternion>();
  const yaw = THREE.MathUtils.degToRad(p.yaw);
  const turn = (a: number) => new THREE.Quaternion().setFromAxisAngle(UP, a);
  const lean = (deg: number) => new THREE.Quaternion().setFromAxisAngle(RIGHT, -THREE.MathUtils.degToRad(deg));
  // giros completos vão no quadril; torções curtas se distribuem pelo tronco
  const spin = Math.abs(p.yaw) > 90;
  out.set('hips', turn(spin ? yaw : yaw * 0.4));
  out.set('spine', turn(spin ? 0 : yaw * 0.3).multiply(lean(p.lean * 0.6)));
  out.set('chest', turn(spin ? 0 : yaw * 0.3).multiply(lean(p.lean * 0.4)));

  for (const [side, arm, rest] of [['right', p.R, RIGHT], ['left', p.L, RIGHT.clone().negate()]] as const) {
    const upper = from(rest, vec(arm[0]));
    const fore = from(rest, vec(arm[1]));
    const forward = FRONT.clone().applyQuaternion(fore);
    const hand = from(forward, vec(arm[2])).multiply(fore);
    out.set(`${side}UpperArm`, upper);
    out.set(`${side}LowerArm`, upper.clone().invert().multiply(fore));
    out.set(`${side}Hand`, fore.clone().invert().multiply(hand));
  }

  const s = p.step;
  const legs: Array<[string, Dir, Dir]> = [
    ['right', [0.1, -1, 0.6 * s], [0.02, -1, -0.05 * s]],
    ['left', [-0.1, -1, -0.45 * s], [-0.02, -1, -0.55 * s]],
  ];
  for (const [side, thigh, shin] of legs) {
    const upper = from(DOWN, vec(thigh));
    out.set(`${side}UpperLeg` as VRMHumanBoneName, upper);
    out.set(`${side}LowerLeg` as VRMHumanBoneName, upper.clone().invert().multiply(from(DOWN, vec(shin))));
    out.set(`${side}Foot` as VRMHumanBoneName, from(DOWN, vec(shin)).invert());
  }
  return out;
}

const stance = pose(0, 4, 0.02, restR, restL, 0.3);

export function combatClip(vrm: VRM, category: WeaponCategory, move: MoveName): THREE.AnimationClip {
  const keys: Array<[number, Pose]> = [[0, stance], ...keysFor(category, move)];
  // termina em pé, na mesma direção em que o giro parou
  keys.push([1, move === 'atk_spin' ? pose(360, 4, 0.02, restR, restL, 0.3) : stance]);
  const times = keys.map(([t]) => t);
  const solved = keys.map(([, p]) => solve(p));
  const tracks: THREE.KeyframeTrack[] = [];
  for (const bone of solved[0].keys()) {
    const node = vrm.humanoid.getNormalizedBoneNode(bone);
    if (!node) continue;
    tracks.push(new THREE.QuaternionKeyframeTrack(`${node.name}.quaternion`, times, solved.flatMap((m) => m.get(bone)!.toArray())));
  }
  const hips = vrm.humanoid.getNormalizedBoneNode('hips')!;
  tracks.push(new THREE.VectorKeyframeTrack(`${hips.name}.position`, times,
    keys.flatMap(([, p]) => [hips.position.x, hips.position.y * (1 - p.drop), hips.position.z])));
  return new THREE.AnimationClip(`${category}:${move}`, 1, tracks);
}
