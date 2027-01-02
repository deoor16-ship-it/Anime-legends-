import * as THREE from 'three';
import { OutfitId, Rarity, StandArchetypeId, WeaponCategory } from '../../types/game';
import {
  createAnatomicalTorsoGeometry,
  createCurvedHairStrandGeometry,
  createDrapedClothGeometry,
  createFoliageCanopyClusterGeometry,
  createOrganicHeadGeometry,
  createOrganicLatheGeometry,
  createOrganicSlimeGeometry,
  createSculptedBootGeometry,
  createSculptedRockGeometry,
} from './OrganicGeometry';
import { applyStylizedAnimeOutlines, enhanceMaterialStylizedAnime } from './StylizedAnimeShader';
import { buildWeapon3DModel, BuiltWeapon3D } from './Weapon3DBuilder';

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'atk1'
  | 'atk2'
  | 'atk3'
  | 'atk_spin'
  | 'atk_plunge'
  | 'atk_thrust'
  | 'dodge'
  | 'roll'
  | 'block'
  | 'jump'
  | 'fall'
  | 'cast'
  | 'hurt'
  | 'death'
  | 'windup'
  | 'recover'
  | 'drink'
  | 'open'
  | 'wake';

export type NpcRole3D =
  | 'lyra'
  | 'borin'
  | 'eron'
  | 'explorer'
  | 'villager_a'
  | 'villager_b'
  | 'farmer';

export type AnimalKind3D = 'cow' | 'chicken';

export type MonsterKind3D =
  | 'slime'
  | 'wolf'
  | 'goblin'
  | 'goblin_archer'
  | 'ruin_guardian'
  | 'void_guardian'
  | 'boss_guardian'
  | 'dungeon_flame_boss'
  | 'training_dummy';

export interface Character3DRig {
  kind: 'player' | 'stand' | 'npc' | 'animal' | 'monster';
  archetypeKey: string;
  height3d: number;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  /** Pelvis / center-of-mass pivot (hips) for grounded somersaults & hip sway */
  hipsPivot?: THREE.Group;
  torsoPivot: THREE.Group;
  neckPivot?: THREE.Group;
  headPivot: THREE.Group;
  leftShoulderPivot?: THREE.Group;
  rightShoulderPivot?: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftElbowPivot?: THREE.Group;
  rightElbowPivot?: THREE.Group;
  leftWristPivot?: THREE.Group;
  rightWristPivot?: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot?: THREE.Group;
  rightKneePivot?: THREE.Group;
  leftAnklePivot?: THREE.Group;
  rightAnklePivot?: THREE.Group;
  /** Optional 2nd pair of legs for quadrupeds (wolf / cow) */
  rearLeftLegPivot?: THREE.Group;
  rearRightLegPivot?: THREE.Group;
  /** Dynamic rear hair tufts */
  hairBackPivot?: THREE.Group;
  /** Scarf tail, cape hem, animal tail, or wing flap group */
  tailPivot?: THREE.Group;
  /** Meshes hidden only during 1st-person view so torso/legs/feet/arms/weapons remain visible */
  firstPersonHideObjs?: THREE.Object3D[];
  /** Right-hand floating spellcasting rune sigil for Grimório / Cajado Arcano */
  castSigilObj?: THREE.Object3D;
  /** Animated facial expression pivots & meshes */
  leftEyePivot?: THREE.Group;
  rightEyePivot?: THREE.Group;
  leftBrowMesh?: THREE.Mesh;
  rightBrowMesh?: THREE.Mesh;
  mouthMesh?: THREE.Mesh;
  blinkTimer?: number;
  /** Held weapon attachments for proper disposal */
  attachedWeapons: BuiltWeapon3D[];
  /** Materials that support status-effect or white hit-flash tinting */
  tintables: Array<{
    mat: THREE.MeshStandardMaterial;
    baseColor: number;
    baseEmissive: number;
    baseEmissiveIntensity: number;
  }>;
  /** Local animation clock phase */
  animPhase: number;
  /** Internal smooth pose cache for fluid bone interpolation (zero-GC) */
  smoothPose?: CharacterPoseAngles;
  smoothYaw?: number;
  wasAirborne?: boolean;
  landSquashTimer?: number;
  dispose: () => void;
}

export interface CharacterPoseAngles {
  bodyLiftY: number;
  bodyTiltX: number;
  bodySpinX: number;
  bodySpinY: number;
  hipsRotY: number;
  hipsRotZ: number;
  torsoRotY: number;
  torsoRotX: number;
  torsoRotZ: number;
  neckNodX: number;
  neckTurnY: number;
  headNodX: number;
  headTurnY: number;
  leftLegX: number;
  rightLegX: number;
  leftKneeX: number;
  rightKneeX: number;
  leftAnkleX: number;
  rightAnkleX: number;
  leftShoulderZ: number;
  rightShoulderZ: number;
  leftArmX: number;
  leftArmZ: number;
  rightArmX: number;
  rightArmZ: number;
  leftElbowX: number;
  rightElbowX: number;
  leftWristX: number;
  leftWristZ: number;
  rightWristX: number;
  rightWristZ: number;
  hairWaveX: number;
  scarfWaveX: number;
  squashY: number;
}

export interface CharacterAnimateParams {
  anim: CharacterAnimState;
  actionProgress: number; // 0..1 within attack/dodge/cast/windup
  weaponCategory?: WeaponCategory;
  facingRad: number;
  actionFlip?: boolean;
  isFirstPerson?: boolean;
  firstPersonPitch?: number;
  isQuadruped?: boolean;
  isSlime?: boolean;
  isBoss?: boolean;
  isFloating?: boolean;
  hitFlash?: boolean;
  statusTint?: number | null;
  tintOverride?: number | null;
  opacity?: number;
}

// ---------------------------------------------------------------------------
// Shared Reusable Organic Geometry Bank (Zero-leak across hundreds of rigs)
// ---------------------------------------------------------------------------
interface SharedCharGeos {
  sphere12: THREE.SphereGeometry;
  sphereLow: THREE.SphereGeometry;
  chamferBar: THREE.BufferGeometry;
  rockChunk: THREE.BufferGeometry;
  cyl8: THREE.BufferGeometry;
  cyl10: THREE.BufferGeometry;
  hairLock: THREE.BufferGeometry;
  hairLockLong: THREE.BufferGeometry;
  cone6: THREE.ConeGeometry;
  cone8: THREE.ConeGeometry;
  octa: THREE.OctahedronGeometry;
  torusThin: THREE.TorusGeometry;
  torusHalo: THREE.TorusGeometry;
  torsoHero: THREE.BufferGeometry;
  torsoStand: THREE.BufferGeometry;
  torsoNpc: THREE.BufferGeometry;
  pelvis: THREE.BufferGeometry;
  thigh: THREE.BufferGeometry;
  calf: THREE.BufferGeometry;
  upperArm: THREE.BufferGeometry;
  forearm: THREE.BufferGeometry;
  neck: THREE.BufferGeometry;
  headAnime: THREE.BufferGeometry;
  headStand: THREE.BufferGeometry;
  capeDrape: THREE.BufferGeometry;
  coattailDrape: THREE.BufferGeometry;
  scarfDrape: THREE.BufferGeometry;
  boot: THREE.BufferGeometry;
  slimeBody: THREE.BufferGeometry;
  quadrupedBody: THREE.BufferGeometry;
  shieldHeater: THREE.BufferGeometry;
  golemPlate: THREE.BufferGeometry;
  armorDome: THREE.BufferGeometry;
}

let sharedGeos: SharedCharGeos | null = null;
function getGeos(): SharedCharGeos {
  if (!sharedGeos) {
    const shieldShape = new THREE.Shape();
    shieldShape.moveTo(-0.17, 0.22);
    shieldShape.quadraticCurveTo(0, 0.26, 0.17, 0.22);
    shieldShape.lineTo(0.15, -0.04);
    shieldShape.quadraticCurveTo(0.11, -0.18, 0, -0.25);
    shieldShape.quadraticCurveTo(-0.11, -0.18, -0.15, -0.04);
    shieldShape.closePath();
    const shieldHeater = new THREE.ExtrudeGeometry(shieldShape, {
      depth: 0.036,
      steps: 1,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.014,
      bevelSegments: 2,
    });
    shieldHeater.translate(0, 0, -0.018);
    shieldHeater.computeVertexNormals();

    const plateShape = new THREE.Shape();
    plateShape.moveTo(-0.42, -0.42);
    plateShape.lineTo(0.42, -0.42);
    plateShape.lineTo(0.46, 0.32);
    plateShape.quadraticCurveTo(0, 0.48, -0.46, 0.32);
    plateShape.closePath();
    const golemPlate = new THREE.ExtrudeGeometry(plateShape, {
      depth: 0.72,
      steps: 1,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 2,
    });
    golemPlate.translate(0, 0, -0.36);
    golemPlate.computeVertexNormals();

    const barShape = new THREE.Shape();
    const bw = 0.42;
    const bh = 0.42;
    const br = 0.08;
    barShape.moveTo(-bw + br, -bh);
    barShape.lineTo(bw - br, -bh);
    barShape.quadraticCurveTo(bw, -bh, bw, -bh + br);
    barShape.lineTo(bw, bh - br);
    barShape.quadraticCurveTo(bw, bh, bw - br, bh);
    barShape.lineTo(-bw + br, bh);
    barShape.quadraticCurveTo(-bw, bh, -bw, bh - br);
    barShape.lineTo(-bw, -bh + br);
    barShape.quadraticCurveTo(-bw, -bh, -bw + br, -bh);
    const chamferBar = new THREE.ExtrudeGeometry(barShape, {
      depth: 0.84,
      steps: 1,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 2,
    });
    chamferBar.translate(0, 0, -0.42);
    chamferBar.computeVertexNormals();

    const quadBody = createOrganicLatheGeometry(
      [
        [0.01, -0.46],
        [0.2, -0.34],
        [0.24, -0.1],
        [0.23, 0.14],
        [0.26, 0.32],
        [0.2, 0.44],
        [0.01, 0.48],
      ],
      14
    );
    quadBody.rotateX(Math.PI * 0.5);
    quadBody.computeVertexNormals();

    const armorDome = new THREE.SphereGeometry(0.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
    armorDome.computeVertexNormals();

    sharedGeos = {
      sphere12: new THREE.SphereGeometry(0.5, 16, 12),
      sphereLow: new THREE.SphereGeometry(0.5, 12, 10),
      chamferBar,
      rockChunk: createSculptedRockGeometry(5, 0.52, 1),
      cyl8: createOrganicLatheGeometry(
        [
          [0.44, -0.5],
          [0.5, -0.2],
          [0.5, 0.2],
          [0.44, 0.5],
        ],
        12
      ),
      cyl10: createOrganicLatheGeometry(
        [
          [0.48, -0.5],
          [0.52, -0.15],
          [0.48, 0.2],
          [0.42, 0.5],
        ],
        14
      ),
      hairLock: createCurvedHairStrandGeometry(0.24, 0.056, 0.032, 0.036, 7),
      hairLockLong: createCurvedHairStrandGeometry(0.38, 0.068, 0.038, 0.062, 9),
      cone6: new THREE.ConeGeometry(0.5, 1, 10),
      cone8: new THREE.ConeGeometry(0.5, 1, 12),
      octa: new THREE.OctahedronGeometry(0.5, 1),
      torusThin: new THREE.TorusGeometry(0.5, 0.085, 8, 20),
      torusHalo: new THREE.TorusGeometry(0.5, 0.022, 8, 32),
      torsoHero: createAnatomicalTorsoGeometry(0.31, 0.43, 0.245, 0.47, 18),
      torsoStand: createAnatomicalTorsoGeometry(0.35, 0.58, 0.285, 0.57, 20),
      torsoNpc: createAnatomicalTorsoGeometry(0.32, 0.38, 0.23, 0.45, 16),
      pelvis: createOrganicLatheGeometry(
        [
          [0.01, -0.07],
          [0.14, -0.04],
          [0.18, 0.03],
          [0.16, 0.08],
          [0.01, 0.09],
        ],
        14,
        { scaleZ: 0.72 }
      ),
      thigh: createOrganicLatheGeometry(
        [
          [0.054, -0.26],
          [0.068, -0.16],
          [0.082, -0.06],
          [0.08, 0.01],
          [0.04, 0.035],
        ],
        14
      ),
      calf: createOrganicLatheGeometry(
        [
          [0.048, -0.23],
          [0.056, -0.15],
          [0.072, -0.07],
          [0.064, 0],
          [0.042, 0.025],
        ],
        14
      ),
      upperArm: createOrganicLatheGeometry(
        [
          [0.046, -0.2],
          [0.058, -0.11],
          [0.064, -0.035],
          [0.056, 0.02],
        ],
        12
      ),
      forearm: createOrganicLatheGeometry(
        [
          [0.042, -0.175],
          [0.054, -0.095],
          [0.058, -0.02],
          [0.044, 0.015],
        ],
        12
      ),
      neck: createOrganicLatheGeometry(
        [
          [0.062, 0],
          [0.052, 0.065],
          [0.056, 0.135],
        ],
        12
      ),
      headAnime: createOrganicHeadGeometry(0.24, 0.68, 0.045, 20, 16),
      headStand: createOrganicHeadGeometry(0.215, 0.76, 0.06, 20, 16),
      capeDrape: createDrapedClothGeometry(0.38, 0.58, 0.62, 0.028, 3, 0.12, 12, 8),
      coattailDrape: createDrapedClothGeometry(0.18, 0.28, 0.39, 0.018, 2, 0.09, 8, 6),
      scarfDrape: createDrapedClothGeometry(0.135, 0.19, 0.42, 0.016, 2, 0.11, 8, 6),
      boot: createSculptedBootGeometry(0.145, 0.088, 0.23),
      slimeBody: createOrganicSlimeGeometry(0.47, 0.7),
      quadrupedBody: quadBody,
      shieldHeater,
      golemPlate,
      armorDome,
    };
  }
  return sharedGeos;
}

// ---------------------------------------------------------------------------
// Pure Helpers (Tested in Character3DBuilder.test.ts)
// ---------------------------------------------------------------------------

/**
 * Converts a Phaser 2D facing vector (dx = +East, dy = +South) to Three.js Y rotation
 * for models authored facing +Z forward.
 */
export function resolveRigFacingYaw(dx: number, dy: number): number {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return 0;
  if (Math.abs(dx) < 1e-5 && Math.abs(dy) < 1e-5) return 0;
  return Math.atan2(dx, dy);
}

/**
 * Computes deterministic articulated joint rotations & bounce for any character state.
 */
export function setFirstPersonMode(rig: Character3DRig, enabled: boolean): void {
  if (!rig.firstPersonHideObjs) return;
  for (let i = 0; i < rig.firstPersonHideObjs.length; i++) {
    rig.firstPersonHideObjs[i].visible = !enabled;
  }
}

export function computeCharacterAnimPose(
  anim: CharacterAnimState,
  phaseRad: number,
  actionProgress: number,
  weaponCategory?: WeaponCategory,
  actionFlip = false,
  isFirstPerson = false,
  firstPersonPitch = 0
): CharacterPoseAngles {
  const p = Math.max(0, Math.min(1, actionProgress));
  const sinW = Math.sin(phaseRad);
  const cosW = Math.cos(phaseRad);
  const flipSign = actionFlip ? -1 : 1;

  const pose: CharacterPoseAngles = {
    bodyLiftY: 0,
    bodyTiltX: 0,
    bodySpinX: 0,
    bodySpinY: 0,
    hipsRotY: 0,
    hipsRotZ: 0,
    torsoRotY: 0,
    torsoRotX: 0,
    torsoRotZ: 0,
    neckNodX: 0,
    neckTurnY: 0,
    headNodX: 0,
    headTurnY: 0,
    leftLegX: 0,
    rightLegX: 0,
    leftKneeX: 0.08,
    rightKneeX: 0.08,
    leftAnkleX: -0.05,
    rightAnkleX: -0.05,
    leftShoulderZ: 0.06,
    rightShoulderZ: -0.06,
    leftArmX: 0.14,
    leftArmZ: 0.22,
    rightArmX: 0.14,
    rightArmZ: -0.22,
    leftElbowX: -0.32,
    rightElbowX: -0.32,
    leftWristX: 0,
    leftWristZ: 0,
    rightWristX: 0,
    rightWristZ: 0,
    hairWaveX: 0.06 + Math.sin(phaseRad * 0.7) * 0.04,
    scarfWaveX: 0.14 + Math.sin(phaseRad * 0.7) * 0.09,
    squashY: 1,
  };

  // Weapon-specific idle guard posture
  if (weaponCategory === 'Espadão') {
    pose.rightArmX = -0.35;
    pose.rightArmZ = -0.32;
    pose.rightElbowX = -0.58;
    pose.rightWristX = -0.18;
    pose.leftArmX = -0.25;
    pose.leftElbowX = -0.42;
    pose.torsoRotY = -0.18;
    pose.hipsRotY = 0.08;
  } else if (weaponCategory === 'Katana') {
    pose.rightArmX = 0.28;
    pose.rightArmZ = -0.28;
    pose.rightElbowX = -0.45;
    pose.rightWristX = -0.2;
    pose.leftArmX = 0.2;
    pose.leftElbowX = -0.52;
    pose.torsoRotY = 0.15;
    pose.hipsRotY = -0.08;
  } else if (weaponCategory === 'Cajado Arcano') {
    pose.rightArmX = -0.45;
    pose.rightArmZ = -0.22;
    pose.rightElbowX = -0.62;
  } else if (weaponCategory === 'Grimório') {
    // Open Grimório cradled steadily in LEFT hand while RIGHT hand is poised to cast spells!
    pose.leftArmX = -0.74;
    pose.leftArmZ = 0.18;
    pose.leftElbowX = -0.78;
    pose.leftWristX = 0.24;
    pose.leftWristZ = 0.18;
    pose.rightArmX = -0.38;
    pose.rightArmZ = -0.24;
    pose.rightElbowX = -0.68;
  } else if (weaponCategory === 'Arco') {
    pose.leftArmX = -0.55;
    pose.leftArmZ = 0.12;
    pose.leftElbowX = -0.28;
    pose.rightArmX = 0.25;
    pose.rightElbowX = -0.42;
  } else if (weaponCategory === 'Espada e Escudo') {
    pose.leftArmX = -0.45;
    pose.leftArmZ = 0.28;
    pose.leftElbowX = -0.78;
    pose.rightArmX = 0.18;
    pose.rightElbowX = -0.4;
  } else if (weaponCategory === 'Lança') {
    pose.rightArmX = -0.22;
    pose.rightArmZ = -0.22;
    pose.rightElbowX = -0.48;
    pose.torsoRotY = -0.14;
  } else if (weaponCategory === 'Espadas Duplas' || weaponCategory === 'Lâminas Mágicas' || weaponCategory === 'Armas Espirituais') {
    pose.leftElbowX = -0.46;
    pose.rightElbowX = -0.46;
    pose.leftWristZ = 0.12;
    pose.rightWristZ = -0.12;
  }

  switch (anim) {
    case 'idle': {
      pose.bodyLiftY = Math.sin(phaseRad * 0.65) * 0.025;
      pose.hipsRotZ = Math.sin(phaseRad * 0.35) * 0.025;
      pose.torsoRotX = Math.sin(phaseRad * 0.65) * 0.038;
      pose.neckNodX = Math.sin(phaseRad * 0.65 + 0.3) * 0.03;
      pose.neckTurnY = Math.sin(phaseRad * 0.28) * 0.05;
      pose.headNodX = Math.sin(phaseRad * 0.65 + 0.5) * 0.04;
      pose.headTurnY = Math.sin(phaseRad * 0.28) * 0.08;
      pose.rightArmX += Math.sin(phaseRad * 0.65) * 0.06;
      pose.leftArmX -= Math.sin(phaseRad * 0.65) * 0.05;
      pose.rightElbowX -= Math.sin(phaseRad * 0.65) * 0.05;
      pose.leftElbowX -= Math.sin(phaseRad * 0.65) * 0.05;
      pose.hairWaveX = 0.08 + Math.sin(phaseRad * 0.85) * 0.05;
      pose.scarfWaveX = 0.16 + Math.sin(phaseRad * 0.85) * 0.11;
      break;
    }
    case 'walk': {
      pose.leftLegX = sinW * 0.62;
      pose.rightLegX = -sinW * 0.62;
      // Knee bends cleanly during swing phase (when thigh lifts forward or trails back)
      pose.leftKneeX = Math.max(0.06, -cosW * 0.58 + 0.22);
      pose.rightKneeX = Math.max(0.06, cosW * 0.58 + 0.22);
      pose.leftAnkleX = Math.sin(phaseRad + 0.8) * 0.24;
      pose.rightAnkleX = -Math.sin(phaseRad + 0.8) * 0.24;
      pose.hipsRotY = sinW * 0.09;
      pose.hipsRotZ = cosW * 0.04;
      pose.leftArmX = -sinW * 0.46;
      pose.rightArmX = sinW * 0.4 + (weaponCategory === 'Espadão' ? -0.25 : 0);
      pose.leftElbowX = -0.35 - Math.max(0, -sinW) * 0.35;
      pose.rightElbowX = -0.35 - Math.max(0, sinW) * 0.35;
      pose.leftShoulderZ = 0.06 + sinW * 0.04;
      pose.rightShoulderZ = -0.06 + sinW * 0.04;
      pose.bodyLiftY = Math.abs(cosW) * 0.065;
      pose.torsoRotX = 0.11;
      pose.torsoRotY += -sinW * 0.12;
      pose.torsoRotZ = cosW * 0.04;
      pose.neckNodX = -0.04;
      pose.headNodX = Math.abs(cosW) * 0.04;
      pose.hairWaveX = 0.22 + Math.sin(phaseRad * 1.4) * 0.09;
      pose.scarfWaveX = 0.4 + Math.sin(phaseRad * 1.4) * 0.18;
      break;
    }
    case 'run': {
      pose.leftLegX = sinW * 0.98;
      pose.rightLegX = -sinW * 0.98;
      pose.leftKneeX = Math.max(0.1, -cosW * 0.92 + 0.38);
      pose.rightKneeX = Math.max(0.1, cosW * 0.92 + 0.38);
      pose.leftAnkleX = Math.sin(phaseRad + 0.7) * 0.34;
      pose.rightAnkleX = -Math.sin(phaseRad + 0.7) * 0.34;
      pose.hipsRotY = sinW * 0.14;
      pose.hipsRotZ = cosW * 0.06;
      pose.leftArmX = -sinW * 0.85;
      pose.rightArmX = sinW * 0.72;
      pose.leftArmZ = 0.28;
      pose.rightArmZ = -0.28;
      pose.leftElbowX = -0.78 - Math.max(0, -sinW) * 0.42;
      pose.rightElbowX = -0.78 - Math.max(0, sinW) * 0.42;
      pose.leftWristX = -0.15;
      pose.rightWristX = -0.15;
      pose.leftShoulderZ = 0.1;
      pose.rightShoulderZ = -0.1;
      pose.bodyLiftY = Math.abs(cosW) * 0.11;
      pose.torsoRotX = 0.3;
      pose.torsoRotY += -sinW * 0.16;
      pose.torsoRotZ = cosW * 0.06;
      pose.neckNodX = -0.12;
      pose.headNodX = -0.1;
      pose.hairWaveX = 0.48 + Math.sin(phaseRad * 2.0) * 0.14;
      pose.scarfWaveX = 0.82 + Math.sin(phaseRad * 2.0) * 0.26;
      break;
    }
    case 'atk1': {
      const swing = Math.sin(p * Math.PI);
      const sweep = (p - 0.5) * 2.2 * flipSign;
      if (weaponCategory === 'Lança') {
        pose.hipsRotY = -0.25;
        pose.torsoRotY = -0.45;
        pose.rightArmX = -1.52 * swing;
        pose.rightElbowX = -0.12;
        pose.rightWristX = -0.35 * swing;
        pose.torsoRotX = 0.32 * swing;
        pose.leftLegX = -0.52 * swing;
        pose.leftKneeX = 0.45 * swing;
        pose.rightLegX = 0.48 * swing;
        pose.rightKneeX = 0.16;
      } else if (weaponCategory === 'Arco') {
        pose.torsoRotY = 0.58;
        pose.neckTurnY = -0.26;
        pose.headTurnY = -0.26;
        pose.leftArmX = -1.42;
        pose.leftArmZ = 0.08;
        pose.leftElbowX = -0.08;
        pose.rightArmX = -1.25 + (1 - swing) * 0.35;
        pose.rightArmZ = -0.35;
        pose.rightElbowX = -1.15;
      } else {
        pose.hipsRotY = sweep * 0.32;
        pose.torsoRotY = sweep * 0.82;
        pose.torsoRotX = 0.26 * swing;
        pose.rightShoulderZ = -0.22 * swing;
        pose.rightArmX = -1.38 * swing - 0.22;
        pose.rightArmZ = -1.0 * sweep;
        pose.rightElbowX = -0.28 - (1 - swing) * 0.45;
        pose.rightWristX = -0.32 * swing;
        pose.rightWristZ = -0.25 * sweep;
        pose.leftArmX = weaponCategory === 'Espadas Duplas' || weaponCategory === 'Lâminas Mágicas'
          ? -1.0 * swing
          : 0.38;
        pose.leftElbowX = -0.55;
        pose.leftLegX = -0.34 * swing;
        pose.leftKneeX = 0.36 * swing;
        pose.rightLegX = 0.32 * swing;
      }
      pose.hairWaveX = 0.35;
      pose.scarfWaveX = 0.64;
      break;
    }
    case 'atk2': {
      const swing = Math.sin(p * Math.PI);
      const sweep = (0.5 - p) * 2.45 * flipSign;
      pose.hipsRotY = sweep * 0.36;
      pose.torsoRotY = sweep * 0.92;
      pose.torsoRotX = 0.26 * swing;
      pose.torsoRotZ = sweep * 0.08;
      pose.rightShoulderZ = -0.2 * swing;
      pose.leftShoulderZ = 0.2 * swing;
      pose.rightArmX = -1.45 * swing;
      pose.rightArmZ = 0.95 * sweep;
      pose.rightElbowX = -0.3;
      pose.rightWristX = -0.38 * swing;
      pose.leftArmX = -1.25 * swing;
      pose.leftArmZ = -0.85 * sweep;
      pose.leftElbowX = -0.3;
      pose.leftWristX = -0.34 * swing;
      pose.leftLegX = 0.38 * swing;
      pose.leftKneeX = 0.18;
      pose.rightLegX = -0.38 * swing;
      pose.rightKneeX = 0.42 * swing;
      pose.hairWaveX = 0.42;
      pose.scarfWaveX = 0.72;
      break;
    }
    case 'atk3': {
      // Heavy overhead slam / cross finisher
      const windup = p < 0.35 ? p / 0.35 : 1;
      const slam = p < 0.35 ? 0 : (p - 0.35) / 0.65;
      const arc = -2.35 * windup + slam * 2.95;
      pose.rightArmX = arc;
      pose.rightElbowX = -0.65 * windup - 0.1 * slam;
      pose.rightWristX = -0.45 * slam;
      pose.leftArmX = weaponCategory === 'Espadas Duplas' || weaponCategory === 'Lâminas Mágicas' ? arc : -0.6 * windup + slam * 0.8;
      pose.leftElbowX = -0.55 * windup - 0.15 * slam;
      pose.rightShoulderZ = -0.25 * windup;
      pose.leftShoulderZ = 0.25 * windup;
      pose.torsoRotX = -0.25 * windup + slam * 0.66;
      pose.leftLegX = -0.35 * slam;
      pose.leftKneeX = 0.48 * slam;
      pose.rightLegX = 0.25 * slam;
      pose.bodyLiftY = Math.sin(p * Math.PI) * 0.2;
      pose.squashY = slam > 0.75 ? 0.9 : 1;
      pose.hairWaveX = 0.5;
      pose.scarfWaveX = 0.84;
      break;
    }
    case 'atk_spin': {
      // 360-degree whirlwind dash-slash
      pose.bodySpinY = p * Math.PI * 2 * flipSign;
      pose.torsoRotX = 0.24;
      pose.rightShoulderZ = -0.32;
      pose.leftShoulderZ = 0.32;
      pose.rightArmX = -1.15;
      pose.rightArmZ = -1.1;
      pose.rightElbowX = -0.18;
      pose.rightWristZ = -0.35;
      pose.leftArmX = -1.05;
      pose.leftArmZ = 1.05;
      pose.leftElbowX = -0.18;
      pose.leftWristZ = 0.35;
      pose.leftLegX = 0.32;
      pose.leftKneeX = 0.35;
      pose.rightLegX = -0.32;
      pose.rightKneeX = 0.35;
      pose.bodyLiftY = Math.sin(p * Math.PI) * 0.14;
      pose.hairWaveX = 0.56;
      pose.scarfWaveX = 1.05;
      break;
    }
    case 'atk_plunge': {
      // Aerial diving slam attack
      pose.bodyTiltX = 0.45;
      pose.torsoRotX = 0.38;
      pose.rightArmX = -2.2 + p * 2.6;
      pose.leftArmX = -1.9 + p * 2.2;
      pose.rightElbowX = -0.22;
      pose.leftElbowX = -0.22;
      pose.rightWristX = -0.4 * p;
      pose.leftLegX = -0.58;
      pose.leftKneeX = 0.85;
      pose.rightLegX = 0.25;
      pose.rightKneeX = 0.35;
      pose.squashY = p > 0.8 ? 0.84 : 1.06;
      pose.hairWaveX = 0.62;
      pose.scarfWaveX = 1.1;
      break;
    }
    case 'atk_thrust': {
      // Piercing forward dash-thrust (Lança / Katana pierce)
      const thrust = Math.sin(p * Math.PI);
      pose.hipsRotY = -0.28 * thrust;
      pose.torsoRotY = -0.52 * thrust;
      pose.torsoRotX = 0.38 * thrust;
      pose.rightArmX = -1.62 * thrust;
      pose.rightArmZ = -0.15;
      pose.rightElbowX = -0.06;
      pose.rightWristX = -0.4 * thrust;
      pose.leftArmX = 0.55 * thrust;
      pose.leftElbowX = -0.65;
      pose.leftLegX = -0.62 * thrust;
      pose.leftKneeX = 0.64 * thrust;
      pose.rightLegX = 0.58 * thrust;
      pose.rightKneeX = 0.15;
      pose.hairWaveX = 0.5;
      pose.scarfWaveX = 0.92;
      break;
    }
    case 'cast': {
      const raise = Math.sin(p * Math.PI);
      pose.rightArmX = -1.68 * raise - 0.4;
      pose.leftArmX = -1.58 * raise - 0.3;
      pose.leftArmZ = 0.58 * raise;
      pose.rightArmZ = -0.58 * raise;
      pose.leftShoulderZ = 0.25 * raise;
      pose.rightShoulderZ = -0.25 * raise;
      pose.leftElbowX = -0.35;
      pose.rightElbowX = -0.35;
      pose.bodyLiftY = 0.14 * raise;
      pose.torsoRotX = -0.16 * raise;
      pose.neckNodX = -0.14 * raise;
      pose.hairWaveX = 0.48 * raise;
      pose.scarfWaveX = 0.88;
      break;
    }
    case 'dodge': {
      pose.bodyTiltX = 0.46;
      pose.torsoRotZ = 0.14 * flipSign;
      pose.hipsRotZ = 0.1 * flipSign;
      pose.leftLegX = -0.55;
      pose.leftKneeX = 0.72;
      pose.rightLegX = 0.62;
      pose.rightKneeX = 0.32;
      pose.leftArmX = 0.72;
      pose.rightArmX = 0.72;
      pose.leftElbowX = -0.75;
      pose.rightElbowX = -0.75;
      pose.hairWaveX = 0.55;
      pose.scarfWaveX = 1.02;
      break;
    }
    case 'roll': {
      // Tucked aerodynamic somersault rotating cleanly around hips center-of-mass!
      pose.bodySpinX = p * Math.PI * 2;
      pose.torsoRotX = 0.62;
      pose.neckNodX = 0.38;
      pose.headNodX = 0.42;
      pose.leftLegX = -1.22;
      pose.rightLegX = -1.22;
      pose.leftKneeX = 1.75;
      pose.rightKneeX = 1.75;
      pose.leftAnkleX = 0.35;
      pose.rightAnkleX = 0.35;
      pose.leftArmX = -1.16;
      pose.rightArmX = -1.16;
      pose.leftElbowX = -1.42;
      pose.rightElbowX = -1.42;
      pose.bodyLiftY = Math.sin(p * Math.PI) * 0.44;
      pose.hairWaveX = 0.4;
      pose.scarfWaveX = 0.7;
      break;
    }
    case 'jump': {
      pose.leftLegX = -0.64;
      pose.leftKneeX = 0.92;
      pose.leftAnkleX = 0.28;
      pose.rightLegX = 0.32;
      pose.rightKneeX = 0.42;
      pose.rightAnkleX = 0.22;
      pose.leftArmX = -0.98;
      pose.rightArmX = -0.82;
      pose.leftElbowX = -0.58;
      pose.rightElbowX = -0.58;
      pose.leftShoulderZ = 0.2;
      pose.rightShoulderZ = -0.2;
      pose.torsoRotX = -0.08;
      pose.squashY = 1.08;
      pose.hairWaveX = 0.45;
      pose.scarfWaveX = 0.78;
      break;
    }
    case 'fall': {
      pose.leftLegX = -0.28 + Math.sin(phaseRad * 1.6) * 0.12;
      pose.leftKneeX = 0.52;
      pose.rightLegX = 0.28 - Math.sin(phaseRad * 1.6) * 0.12;
      pose.rightKneeX = 0.38;
      pose.leftArmZ = 0.82;
      pose.rightArmZ = -0.82;
      pose.leftArmX = -0.35;
      pose.rightArmX = -0.35;
      pose.leftElbowX = -0.42;
      pose.rightElbowX = -0.42;
      pose.leftShoulderZ = 0.28;
      pose.rightShoulderZ = -0.28;
      pose.hairWaveX = 0.62;
      pose.scarfWaveX = 1.04;
      break;
    }
    case 'windup': {
      const charge = Math.min(1, p);
      pose.torsoRotX = -0.28 * charge;
      pose.rightArmX = -1.75 * charge;
      pose.leftArmX = -1.35 * charge;
      pose.rightElbowX = -0.65 * charge;
      pose.leftElbowX = -0.55 * charge;
      pose.leftKneeX = 0.36 * charge;
      pose.rightKneeX = 0.36 * charge;
      pose.squashY = 1 - 0.15 * charge;
      break;
    }
    case 'recover': {
      pose.torsoRotX = 0.26 * (1 - p);
      pose.rightArmX = 0.42 * (1 - p);
      pose.leftKneeX = 0.22 * (1 - p);
      pose.rightKneeX = 0.22 * (1 - p);
      break;
    }
    case 'hurt': {
      pose.torsoRotX = -0.4;
      pose.neckNodX = -0.18;
      pose.headNodX = -0.24;
      pose.leftArmZ = 0.68;
      pose.rightArmZ = -0.68;
      pose.leftElbowX = -0.65;
      pose.rightElbowX = -0.65;
      break;
    }
    case 'death': {
      pose.bodyTiltX = -Math.PI * 0.48;
      pose.bodyLiftY = 0.14;
      pose.leftKneeX = 0.25;
      pose.rightKneeX = 0.4;
      pose.squashY = 0.85;
      break;
    }
  }

  // Grimório rule: keep LEFT hand steadily holding & reading the open book while RIGHT hand casts!
  if (weaponCategory === 'Grimório' && anim !== 'roll' && anim !== 'death' && anim !== 'dodge') {
    const idleFloat = Math.sin(phaseRad * 0.9) * 0.04;
    pose.leftArmX = -0.76 + idleFloat;
    pose.leftArmZ = 0.2;
    pose.leftElbowX = -0.82;
    pose.leftWristX = 0.24;
    pose.leftWristZ = 0.2;
    if (anim === 'atk1' || anim === 'atk2' || anim === 'atk3' || anim === 'cast') {
      const surge = Math.sin(p * Math.PI);
      pose.rightArmX = -1.42 * surge - 0.35;
      pose.rightArmZ = anim === 'atk2' ? (0.5 - p) * 1.4 : -0.35;
      pose.rightElbowX = -0.22 - (1 - surge) * 0.4;
      pose.rightWristX = -0.25 * surge;
      pose.leftArmX = -0.88 - surge * 0.12;
    }
  }

  // First-Person Viewmodel Framing: keep weapons, hands, spells & walking feet cleanly visible in view!
  if (isFirstPerson && anim !== 'roll' && anim !== 'death') {
    const pitchFollow = Math.max(-0.35, Math.min(0.45, -firstPersonPitch * 0.45));
    pose.torsoRotX = Math.min(0.06, pose.torsoRotX * 0.2);
    // Negative leftArmZ pushes left arm outward (-X), positive rightArmZ pushes right arm outward (+X)
    pose.leftShoulderZ = -0.1;
    pose.rightShoulderZ = 0.1;
    pose.leftArmZ = -0.2;
    pose.rightArmZ = 0.2;
    if (anim === 'idle' || anim === 'walk' || anim === 'run') {
      pose.rightArmX = Math.min(-0.62, pose.rightArmX * 0.35 - 0.68) + pitchFollow;
      pose.leftArmX = Math.min(-0.56, pose.leftArmX * 0.35 - 0.62) + pitchFollow;
      pose.rightElbowX = -0.46;
      pose.leftElbowX = -0.44;
      if (weaponCategory === 'Grimório') {
        pose.leftArmX = -0.82 + pitchFollow * 0.6;
        pose.leftArmZ = -0.14;
        pose.leftElbowX = -0.64;
      } else if (weaponCategory === 'Arco') {
        pose.leftArmX = -0.76 + pitchFollow * 0.6;
        pose.leftArmZ = -0.12;
      }
    } else {
      pose.rightArmX = Math.min(-0.42, pose.rightArmX - 0.28) + pitchFollow * 0.4;
      pose.leftArmX = Math.min(-0.38, pose.leftArmX - 0.24) + pitchFollow * 0.4;
    }
  }

  return pose;
}

// ---------------------------------------------------------------------------
// Material & Rig Helper Utilities
// ---------------------------------------------------------------------------

let sharedChainmailTex: THREE.CanvasTexture | null = null;
let sharedHairStrandTex: THREE.CanvasTexture | null = null;
let sharedSkinGrainTex: THREE.CanvasTexture | null = null;

function getSkinGrainTexture(): THREE.CanvasTexture | null {
  if (sharedSkinGrainTex) return sharedSkinGrainTex;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 420; i++) {
    const x = (i * 29) % 64;
    const y = (i * 47) % 64;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(20,20,20,0.12)';
    ctx.fillRect(x, y, 1 + (i % 2), 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  sharedSkinGrainTex = tex;
  return tex;
}

function getChainmailBumpTexture(): THREE.CanvasTexture | null {
  if (sharedChainmailTex) return sharedChainmailTex;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#505050';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 6) {
    const off = ((y / 6) % 2) * 3;
    for (let x = 0; x < 64; x += 6) {
      ctx.strokeStyle = '#d4d4d8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc((x + off) % 64, y + 3, 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#27272a';
      ctx.fillRect((x + off) % 64, y + 2, 1, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  sharedChainmailTex = tex;
  return tex;
}

function getHairStrandTexture(): THREE.CanvasTexture | null {
  if (sharedHairStrandTex) return sharedHairStrandTex;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#5a5a64';
  ctx.fillRect(0, 0, 128, 128);
  // Crisp vertical sleek hair strands so each individual fiber reads under directional & specular light
  for (let x = 0; x < 128; x += 2) {
    const hash = ((x * 37) + 19) % 100;
    const lum = 78 + Math.floor(hash * 1.45);
    ctx.fillStyle = `rgb(${lum},${lum},${Math.min(255, lum + 6)})`;
    ctx.fillRect(x, 0, 1, 128);
    if (x % 6 === 0) {
      ctx.fillStyle = 'rgba(24, 24, 32, 0.72)';
      ctx.fillRect(x + 1, 0, 1, 128);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  sharedHairStrandTex = tex;
  return tex;
}

function makeStdMat(
  rigMats: THREE.Material[],
  tintables: Character3DRig['tintables'],
  color: number | string,
  roughness = 0.68,
  metalness = 0.08,
  opts?: {
    emissive?: number | string;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    tintable?: boolean;
    bumpMap?: THREE.Texture | null;
    bumpScale?: number;
    clearcoat?: number;
    sheen?: number;
  }
): THREE.MeshStandardMaterial {
  const cHex = typeof color === 'string' ? parseInt(color.replace('#', ''), 16) : color;
  const eHex =
    opts?.emissive !== undefined
      ? typeof opts.emissive === 'string'
        ? parseInt(opts.emissive.replace('#', ''), 16)
        : opts.emissive
      : 0x000000;
  const eInt = opts?.emissiveIntensity ?? 0;
  const usePhysical = (opts?.clearcoat ?? 0) > 0 || (opts?.sheen ?? 0) > 0;
  const mat = usePhysical
    ? new THREE.MeshPhysicalMaterial({
        color: cHex,
        roughness,
        metalness,
        emissive: eHex,
        emissiveIntensity: eInt,
        transparent: opts?.transparent ?? false,
        opacity: opts?.opacity ?? 1,
        bumpMap: opts?.bumpMap ?? null,
        bumpScale: opts?.bumpScale ?? 0.035,
        clearcoat: opts?.clearcoat ?? 0,
        clearcoatRoughness: 0.22,
        sheen: opts?.sheen ?? 0,
        sheenRoughness: 0.55,
      })
    : new THREE.MeshStandardMaterial({
        color: cHex,
        roughness,
        metalness,
        emissive: eHex,
        emissiveIntensity: eInt,
        transparent: opts?.transparent ?? false,
        opacity: opts?.opacity ?? 1,
        bumpMap: opts?.bumpMap ?? null,
        bumpScale: opts?.bumpScale ?? 0.035,
      });
  rigMats.push(mat);
  if (opts?.tintable !== false) {
    tintables.push({
      mat,
      baseColor: cHex,
      baseEmissive: eHex,
      baseEmissiveIntensity: eInt,
    });
  }
  return mat;
}

function addScaledMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  sx: number,
  sy: number,
  sz: number,
  px = 0,
  py = 0,
  pz = 0,
  rx = 0,
  ry = 0,
  rz = 0
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(sx, sy, sz);
  m.position.set(px, py, pz);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function createBaseRig(
  kind: Character3DRig['kind'],
  archetypeKey: string,
  height3d: number
): {
  rig: Character3DRig;
  mats: THREE.Material[];
} {
  const mats: THREE.Material[] = [];
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  const torsoPivot = new THREE.Group();
  const headPivot = new THREE.Group();
  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  const leftLegPivot = new THREE.Group();
  const rightLegPivot = new THREE.Group();

  root.add(bodyPivot);
  bodyPivot.add(leftLegPivot, rightLegPivot, torsoPivot);
  torsoPivot.add(headPivot, leftArmPivot, rightArmPivot);

  const attachedWeapons: BuiltWeapon3D[] = [];
  const tintables: Character3DRig['tintables'] = [];

  const rig: Character3DRig = {
    kind,
    archetypeKey,
    height3d,
    root,
    bodyPivot,
    torsoPivot,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    attachedWeapons,
    tintables,
    animPhase: Math.random() * Math.PI * 2,
    blinkTimer: 1.5 + Math.random() * 2.5,
    dispose: () => {
      for (const w of attachedWeapons) w.dispose();
      for (const m of mats) m.dispose();
    },
  };

  return { rig, mats };
}

function addAnimeEyes(
  headPivot: THREE.Group,
  mats: THREE.Material[],
  tintables: Character3DRig['tintables'],
  irisColor: number,
  headRadius: number,
  eyeY = 0.01,
  eyeSpread = 0.085,
  rig?: Character3DRig,
  skipFacialSculpt = false
): void {
  const geos = getGeos();
  const whiteMat = makeStdMat(mats, tintables, 0xf8fafc, 0.16, 0.04, { tintable: false, clearcoat: 0.85 });
  const irisMat = makeStdMat(mats, tintables, irisColor, 0.14, 0.22, {
    emissive: irisColor,
    emissiveIntensity: 0.52,
    tintable: false,
    clearcoat: 0.9,
  });
  const pupilMat = makeStdMat(mats, tintables, 0x090d16, 0.12, 0, { tintable: false });
  const lashMat = makeStdMat(mats, tintables, 0x0f172a, 0.42, 0.06, { tintable: false });
  const browMat = makeStdMat(mats, tintables, 0x1e293b, 0.62, 0.05, { tintable: false });
  const mouthMat = makeStdMat(mats, tintables, 0x8b3a2b, 0.56, 0.02, { tintable: false });
  const glintMat = makeStdMat(mats, tintables, 0xffffff, 0.06, 0, {
    emissive: 0xffffff,
    emissiveIntensity: 0.82,
    tintable: false,
  });

  const zEye = headRadius * 0.9;
  for (const side of [-1, 1]) {
    // Arched sculpted brow ridge
    const brow = addScaledMesh(
      headPivot,
      geos.cyl8,
      browMat,
      0.018,
      0.088,
      0.016,
      side * eyeSpread,
      eyeY + 0.052,
      zEye + 0.012,
      0,
      0,
      Math.PI * 0.5 + side * -0.14
    );
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * eyeSpread, eyeY, zEye);
    eyePivot.rotation.y = side * 0.22; // follows natural cranial curvature!
    headPivot.add(eyePivot);

    // Curved upper & subtle lower lash rims, rounded sclera cornea dome, colored iris dome, pupil & dual glints
    addScaledMesh(eyePivot, geos.cyl8, lashMat, 0.016, 0.086, 0.02, 0, 0.032, 0.006, 0, 0, Math.PI * 0.5 + side * -0.06);
    addScaledMesh(eyePivot, geos.cyl8, lashMat, 0.009, 0.068, 0.014, 0, -0.029, 0.004, 0, 0, Math.PI * 0.5 + side * 0.05);
    addScaledMesh(eyePivot, geos.sphere12, whiteMat, 0.078, 0.068, 0.032, 0, 0, 0);
    addScaledMesh(eyePivot, geos.sphere12, irisMat, 0.052, 0.058, 0.024, 0, -0.002, 0.01);
    addScaledMesh(eyePivot, geos.sphereLow, pupilMat, 0.026, 0.032, 0.018, 0, -0.004, 0.016);
    addScaledMesh(eyePivot, geos.sphereLow, glintMat, 0.016, 0.016, 0.012, -0.013, 0.014, 0.021);
    addScaledMesh(eyePivot, geos.sphereLow, glintMat, 0.01, 0.01, 0.01, 0.012, -0.013, 0.021);

    if (rig) {
      if (side < 0) {
        rig.leftEyePivot = eyePivot;
        rig.leftBrowMesh = brow;
      } else {
        rig.rightEyePivot = eyePivot;
        rig.rightBrowMesh = brow;
      }
    }
  }

  // Soft warm anime cheek blush flush against cheekbones
  const blushMat = makeStdMat(mats, tintables, 0xf29f9f, 0.92, 0.0, {
    tintable: false,
    transparent: true,
    opacity: 0.34,
  });
  for (const side of [-1, 1]) {
    addScaledMesh(
      headPivot,
      geos.sphereLow,
      blushMat,
      0.044,
      0.022,
      0.014,
      side * (eyeSpread + 0.022),
      eyeY - 0.042,
      headRadius * 0.862,
      0,
      side * 0.32,
      0
    );
  }

  if (!skipFacialSculpt) {
    // Soft sculpted 3D anime nose bridge + gentle nose tip
    const skinFeatureMat = makeStdMat(mats, tintables, 0xe8b99c, 0.72, 0.02, {
      sheen: 0.25,
      tintable: true,
    });
    const skinCreaseMat = makeStdMat(mats, tintables, 0xd8a385, 0.78, 0.02, {
      tintable: true,
    });
    addScaledMesh(
      headPivot,
      geos.sphereLow,
      skinFeatureMat,
      0.026,
      0.068,
      0.032,
      0,
      eyeY - 0.036,
      headRadius * 0.905,
      -0.22,
      0,
      0
    );
    addScaledMesh(
      headPivot,
      geos.sphereLow,
      skinFeatureMat,
      0.034,
      0.026,
      0.038,
      0,
      eyeY - 0.056,
      headRadius * 0.945
    );
    addScaledMesh(
      headPivot,
      geos.sphereLow,
      skinCreaseMat,
      0.028,
      0.011,
      0.02,
      0,
      eyeY - 0.067,
      headRadius * 0.92
    );

    // Integrated sculpted side ears with subtle inner helix recess
    for (const side of [-1, 1]) {
      addScaledMesh(
        headPivot,
        geos.sphere12,
        skinFeatureMat,
        0.038,
        0.088,
        0.062,
        side * headRadius * 0.95,
        eyeY - 0.014,
        -0.015,
        0,
        side * -0.2,
        side * -0.1
      );
      addScaledMesh(
        headPivot,
        geos.sphereLow,
        skinCreaseMat,
        0.02,
        0.052,
        0.032,
        side * headRadius * 0.985,
        eyeY - 0.018,
        -0.008,
        0,
        side * -0.22,
        side * -0.1
      );
    }
  }

  // Soft 3D contoured lips / expressive mouth
  const mouth = addScaledMesh(
    headPivot,
    geos.sphereLow,
    mouthMat,
    0.056,
    0.016,
    0.024,
    0,
    eyeY - 0.098,
    headRadius * 0.858
  );
  if (rig) {
    rig.mouthMesh = mouth;
  }
}

function addSleekStrandedHair(
  headPivot: THREE.Group,
  hairMat: THREE.Material,
  shadeMat: THREE.Material,
  radius: number,
  hiMat?: THREE.Material,
  hairBackPivot?: THREE.Group,
  longBack = false
): void {
  const geos = getGeos();
  const shineMat = hiMat ?? hairMat;
  // Double-sided hair strands stay voluminous from every camera & orbit angle
  hairMat.side = THREE.DoubleSide;
  shadeMat.side = THREE.DoubleSide;
  shineMat.side = THREE.DoubleSide;

  // Smooth layered crown dome, nape fill behind ears & soft hairline sheen band
  addScaledMesh(headPivot, geos.sphere12, hairMat, radius * 2.1, radius * 1.68, radius * 2.08, 0, radius * 0.31, -0.02);
  addScaledMesh(headPivot, geos.sphere12, shadeMat, radius * 2.0, radius * 1.4, radius * 1.76, 0, radius * 0.08, -0.07);
  addScaledMesh(headPivot, geos.torusHalo, shineMat, radius * 1.74, radius * 1.68, 0.35, 0, radius * 0.56, 0.02, Math.PI * 0.44, 0, 0);

  // Curved spline hair locks anchored cleanly at the hairline crown and draping forward over brow & cheeks
  // Format: [scaleX, scaleY, scaleZ, px, py, pz, rx, ry, rz, matKind: 0=base, 1=shade, 2=highlight]
  const frontStrands: Array<[number, number, number, number, number, number, number, number, number, number]> = [
    [0.86, 0.85, 0.85, -0.135, radius * 0.86, radius * 0.68, -0.44, -0.18, -0.16, 0],
    [0.82, 0.94, 0.85, -0.092, radius * 0.92, radius * 0.74, -0.42, -0.12, -0.1, 2],
    [0.78, 0.98, 0.82, -0.05, radius * 0.96, radius * 0.78, -0.4, -0.05, -0.04, 0],
    [0.75, 0.9, 0.8, -0.012, radius * 0.98, radius * 0.8, -0.38, 0, 0.02, 2],
    [0.78, 1.0, 0.82, 0.028, radius * 0.96, radius * 0.79, -0.4, 0.05, 0.05, 2],
    [0.82, 0.94, 0.85, 0.068, radius * 0.93, radius * 0.75, -0.42, 0.12, 0.1, 0],
    [0.84, 0.9, 0.85, 0.106, radius * 0.89, radius * 0.71, -0.44, 0.18, 0.14, 2],
    [0.88, 0.82, 0.88, 0.142, radius * 0.84, radius * 0.65, -0.46, 0.22, 0.18, 1],
    // Sleek fine temple & cheek-framing curved sidelocks
    [0.95, 1.38, 0.95, -0.195, radius * 0.64, radius * 0.44, -0.14, -0.25, -0.06, 0],
    [0.85, 1.48, 0.88, -0.215, radius * 0.58, radius * 0.24, -0.08, -0.18, -0.08, 2],
    [0.88, 1.24, 0.88, -0.222, radius * 0.66, radius * 0.04, -0.04, -0.1, -0.1, 1],
    [0.95, 1.38, 0.95, 0.195, radius * 0.64, radius * 0.44, -0.14, 0.25, 0.06, 0],
    [0.85, 1.48, 0.88, 0.215, radius * 0.58, radius * 0.24, -0.08, 0.18, 0.08, 2],
    [0.88, 1.24, 0.88, 0.222, radius * 0.66, radius * 0.04, -0.04, 0.1, 0.1, 1],
  ];

  for (const [sx, sy, sz, px, py, pz, rx, ry, rz, matKind] of frontStrands) {
    const m = matKind === 1 ? shadeMat : matKind === 2 ? shineMat : hairMat;
    addScaledMesh(headPivot, geos.hairLock, m, sx, sy, sz, px, py, pz, rx, ry, rz);
  }

  // Sleek curved curtain of straight layered hair locks draping down the back
  const backTarget = hairBackPivot ?? headPivot;
  const backYOffset = hairBackPivot ? 0 : radius * 0.45;
  const backZOffset = hairBackPivot ? 0 : -radius * 0.88;
  const strandGeo = longBack ? geos.hairLockLong : geos.hairLock;
  const lenScale = longBack ? 1.05 : 1.32;
  const backStrands: Array<[number, number, number, number, number, number, number, number, number, number]> = [
    [1.15, lenScale, 1.05, 0, backYOffset, backZOffset - 0.02, 0.16, Math.PI, 0, 2],
    [1.05, lenScale * 0.98, 1.0, -0.062, backYOffset + 0.01, backZOffset - 0.01, 0.14, Math.PI - 0.15, 0.06, 0],
    [1.05, lenScale * 0.98, 1.0, 0.062, backYOffset + 0.01, backZOffset - 0.01, 0.14, Math.PI + 0.15, -0.06, 0],
    [0.98, lenScale * 0.95, 0.95, -0.12, backYOffset + 0.03, backZOffset + 0.03, 0.12, Math.PI - 0.35, 0.12, 2],
    [0.98, lenScale * 0.95, 0.95, 0.12, backYOffset + 0.03, backZOffset + 0.03, 0.12, Math.PI + 0.35, -0.12, 2],
    [0.92, lenScale * 0.9, 0.9, -0.17, backYOffset + 0.06, backZOffset + 0.09, 0.1, Math.PI - 0.55, 0.18, 1],
    [0.92, lenScale * 0.9, 0.9, 0.17, backYOffset + 0.06, backZOffset + 0.09, 0.1, Math.PI + 0.55, -0.18, 1],
    [1.0, lenScale * 0.86, 0.9, -0.035, backYOffset - 0.03, backZOffset + 0.02, 0.2, Math.PI, 0.04, 1],
    [1.0, lenScale * 0.86, 0.9, 0.035, backYOffset - 0.03, backZOffset + 0.02, 0.2, Math.PI, -0.04, 1],
  ];
  for (const [sx, sy, sz, px, py, pz, rx, ry, rz, matKind] of backStrands) {
    const m = matKind === 1 ? shadeMat : matKind === 2 ? shineMat : hairMat;
    addScaledMesh(backTarget, strandGeo, m, sx, sy, sz, px, py, pz, rx, ry, rz);
  }
}

function buildShield3D(
  mats: THREE.Material[],
  tintables: Character3DRig['tintables'],
  rimColor: number,
  faceColor: number
): THREE.Group {
  const geos = getGeos();
  const g = new THREE.Group();
  const rimMat = makeStdMat(mats, tintables, rimColor, 0.28, 0.82);
  const faceMat = makeStdMat(mats, tintables, faceColor, 0.46, 0.38);
  const bossMat = makeStdMat(mats, tintables, 0xfacc15, 0.22, 0.88, {
    emissive: 0xf59e0b,
    emissiveIntensity: 0.28,
  });

  addScaledMesh(g, geos.shieldHeater, rimMat, 1.05, 1.05, 1.0, 0, 0, 0);
  addScaledMesh(g, geos.shieldHeater, faceMat, 0.82, 0.82, 1.15, 0, 0, 0.01);
  addScaledMesh(g, geos.sphere12, bossMat, 0.11, 0.13, 0.06, 0, 0.03, 0.036);
  return g;
}

// ---------------------------------------------------------------------------
// 1. DEOOR (PROTAGONIST) 3D RIG
// ---------------------------------------------------------------------------

interface DeoorPalette3D {
  coatTop: number;
  coatBot: number;
  lining: number;
  trim: number;
  scarf: number;
  scarfDark: number;
  pauldron: number;
  boot: number;
  bootTrim: number;
  eye: number;
  hasCape: boolean;
  hasArmorPlates: boolean;
  hasCrown: boolean;
  hasWings: boolean;
  hasSpikes: boolean;
}

function getDeoorPalette(outfitId: OutfitId): DeoorPalette3D {
  switch (outfitId) {
    case 'shadow_warrior':
      return {
        coatTop: 0x241f38,
        coatBot: 0x0b0916,
        lining: 0x581c87,
        trim: 0xc084fc,
        scarf: 0x9333ea,
        scarfDark: 0x4c1d95,
        pauldron: 0x94a3b8,
        boot: 0x100d1f,
        bootTrim: 0xa855f7,
        eye: 0xc084fc,
        hasCape: true,
        hasArmorPlates: false,
        hasCrown: false,
        hasWings: false,
        hasSpikes: false,
      };
    case 'celestial_knight':
      return {
        coatTop: 0xf8fafc,
        coatBot: 0x94a3b8,
        lining: 0x2563eb,
        trim: 0xfacc15,
        scarf: 0x38bdf8,
        scarfDark: 0x1d4ed8,
        pauldron: 0xffffff,
        boot: 0xe2e8f0,
        bootTrim: 0xf59e0b,
        eye: 0x38bdf8,
        hasCape: true,
        hasArmorPlates: true,
        hasCrown: true,
        hasWings: false,
        hasSpikes: false,
      };
    case 'arcane_warrior':
      return {
        coatTop: 0x2548a8,
        coatBot: 0x0c1638,
        lining: 0x0284c7,
        trim: 0x38bdf8,
        scarf: 0x0ea5e9,
        scarfDark: 0x1e3a8a,
        pauldron: 0xbae6fd,
        boot: 0x101d47,
        bootTrim: 0x38bdf8,
        eye: 0x38bdf8,
        hasCape: true,
        hasArmorPlates: true,
        hasCrown: true,
        hasWings: false,
        hasSpikes: false,
      };
    case 'crimson_demon':
      return {
        coatTop: 0x5c1422,
        coatBot: 0x16050a,
        lining: 0x991b1b,
        trim: 0xf87171,
        scarf: 0xdc2626,
        scarfDark: 0x7f1d1d,
        pauldron: 0xf87171,
        boot: 0x17060a,
        bootTrim: 0xef4444,
        eye: 0xef4444,
        hasCape: true,
        hasArmorPlates: true,
        hasCrown: false,
        hasWings: false,
        hasSpikes: true,
      };
    case 'divine_guardian':
      return {
        coatTop: 0xfef08a,
        coatBot: 0x92400e,
        lining: 0xfde047,
        trim: 0xffffff,
        scarf: 0xf8fafc,
        scarfDark: 0xcbd5e1,
        pauldron: 0xfef9c3,
        boot: 0xf8fafc,
        bootTrim: 0xf59e0b,
        eye: 0xfacc15,
        hasCape: true,
        hasArmorPlates: true,
        hasCrown: true,
        hasWings: true,
        hasSpikes: false,
      };
    case 'casual':
    default:
      return {
        coatTop: 0x252b40,
        coatBot: 0x10131f,
        lining: 0xb91c1c,
        trim: 0xe2e8f0,
        scarf: 0xdc2626,
        scarfDark: 0x7f1d1d,
        pauldron: 0xe2e8f0,
        boot: 0x111827,
        bootTrim: 0xf59e0b,
        eye: 0x2563eb,
        hasCape: false,
        hasArmorPlates: false,
        hasCrown: false,
        hasWings: false,
        hasSpikes: false,
      };
  }
}

export interface DeoorRigOptions {
  outfitId: OutfitId;
  hasAmulet: boolean;
  hasSpeedBoots: boolean;
  weaponId: string;
  weaponCategory: WeaponCategory;
  weaponRarity?: Rarity;
  bumpTex?: THREE.Texture | null;
}

export function buildDeoor3DRig(opts: DeoorRigOptions): Character3DRig {
  const pal = getDeoorPalette(opts.outfitId);
  const { rig, mats } = createBaseRig('player', `deoor_${opts.outfitId}`, 1.6);
  const geos = getGeos();
  const mailBump = getChainmailBumpTexture();
  const hairBump = getHairStrandTexture();
  const skinBump = getSkinGrainTexture();
  const clothBump = opts.bumpTex ?? mailBump;

  const skinMat = enhanceMaterialStylizedAnime(
    makeStdMat(mats, rig.tintables, 0xf3c9ad, 0.72, 0.02, { bumpMap: skinBump, bumpScale: 0.006, sheen: 0.25 }),
    { rimColor: 0xffe8d6, rimStrength: 0.28, shadowTint: 0xba7c84, shadowShift: 0.22, celBlend: 0.28 }
  );
  const hairMat = enhanceMaterialStylizedAnime(
    makeStdMat(mats, rig.tintables, 0xd4dfee, 0.28, 0.16, { bumpMap: hairBump, bumpScale: 0.052, sheen: 0.68 }),
    { rimColor: 0xdff2ff, rimStrength: 0.36, shadowTint: 0x526496, shadowShift: 0.24, hairSheen: 0.42, hairSheenColor: 0xffffff, celBlend: 0.32 }
  );
  const hairHiMat = enhanceMaterialStylizedAnime(
    makeStdMat(mats, rig.tintables, 0xf4f8ff, 0.2, 0.2, { bumpMap: hairBump, bumpScale: 0.044, clearcoat: 0.45 }),
    { rimColor: 0xffffff, rimStrength: 0.38, shadowTint: 0x5c70a3, shadowShift: 0.18, hairSheen: 0.46, hairSheenColor: 0xffffff, celBlend: 0.3 }
  );
  const hairShadeMat = enhanceMaterialStylizedAnime(
    makeStdMat(mats, rig.tintables, 0x6275a0, 0.42, 0.1, { bumpMap: hairBump, bumpScale: 0.052 }),
    { rimColor: 0xbddaff, rimStrength: 0.32, shadowTint: 0x353f6e, shadowShift: 0.26, hairSheen: 0.28, celBlend: 0.3 }
  );
  const chainmailMat = enhanceMaterialStylizedAnime(
    makeStdMat(mats, rig.tintables, 0x5c6b80, 0.28, 0.86, { bumpMap: mailBump, bumpScale: 0.06, clearcoat: 0.35 }),
    { rimColor: 0xbbe8ff, rimStrength: 0.36, shadowTint: 0x252d52, shadowShift: 0.2, celBlend: 0.22 }
  );
  const coatMat = enhanceMaterialStylizedAnime(
    makeStdMat(mats, rig.tintables, pal.coatTop, 0.66, 0.12, { bumpMap: clothBump, bumpScale: 0.028, sheen: 0.38 }),
    { rimColor: 0xbbe8ff, rimStrength: 0.34, shadowTint: 0x262f58, shadowShift: 0.22, celBlend: 0.26 }
  );
  const coatDarkMat = enhanceMaterialStylizedAnime(
    makeStdMat(mats, rig.tintables, pal.coatBot, 0.76, 0.08, { bumpMap: clothBump, bumpScale: 0.025 }),
    { rimColor: 0xa5d8ff, rimStrength: 0.3, shadowTint: 0x1e2445, shadowShift: 0.22, celBlend: 0.24 }
  );
  const liningMat = makeStdMat(mats, rig.tintables, pal.lining, 0.66, 0.08, { sheen: 0.4 });
  const trimMat = enhanceMaterialStylizedAnime(
    makeStdMat(mats, rig.tintables, pal.trim, 0.24, 0.84, { bumpMap: mailBump, bumpScale: 0.02, clearcoat: 0.6 }),
    { rimColor: 0xfff3c4, rimStrength: 0.34, shadowTint: 0x333c66, shadowShift: 0.16, celBlend: 0.2 }
  );
  const scarfMat = enhanceMaterialStylizedAnime(
    makeStdMat(mats, rig.tintables, pal.scarf, 0.72, 0.04, { bumpMap: clothBump, bumpScale: 0.028, sheen: 0.48 }),
    { rimColor: 0xffd0d6, rimStrength: 0.32, shadowTint: 0x45223e, shadowShift: 0.2, celBlend: 0.26 }
  );
  const scarfDarkMat = makeStdMat(mats, rig.tintables, pal.scarfDark, 0.82, 0.04);
  const pauldronMat = enhanceMaterialStylizedAnime(
    makeStdMat(mats, rig.tintables, pal.pauldron, 0.2, 0.88, { bumpMap: mailBump, bumpScale: 0.02, clearcoat: 0.75 }),
    { rimColor: 0xcbeeff, rimStrength: 0.38, shadowTint: 0x262f58, shadowShift: 0.18, celBlend: 0.22 }
  );
  const bootMat = enhanceMaterialStylizedAnime(
    makeStdMat(mats, rig.tintables, pal.boot, 0.52, 0.22, { bumpMap: skinBump, bumpScale: 0.015 }),
    { rimColor: 0xbbe8ff, rimStrength: 0.26, shadowTint: 0x1e2445, shadowShift: 0.22, celBlend: 0.24 }
  );
  const bootTrimMat = makeStdMat(
    mats,
    rig.tintables,
    opts.hasSpeedBoots ? 0x38bdf8 : pal.bootTrim,
    0.22,
    0.82,
    opts.hasSpeedBoots ? { emissive: 0x0ea5e9, emissiveIntensity: 0.55, clearcoat: 0.65 } : { clearcoat: 0.5 }
  );
  const beltGoldMat = makeStdMat(mats, rig.tintables, 0xe5990a, 0.2, 0.92, { clearcoat: 0.7 });
  const skinShadeMat = makeStdMat(mats, rig.tintables, 0xd8a888, 0.8, 0.02, { bumpMap: skinBump, bumpScale: 0.008 });

  // Double-sided draped coat/cape materials
  coatDarkMat.side = THREE.DoubleSide;
  liningMat.side = THREE.DoubleSide;
  scarfMat.side = THREE.DoubleSide;
  scarfDarkMat.side = THREE.DoubleSide;

  // Pelvis / Hips center-of-mass pivot (y = 0.52) so rolls spin cleanly around the hips!
  const hipsPivot = new THREE.Group();
  hipsPivot.position.set(0, 0.52, 0);
  rig.bodyPivot.remove(rig.leftLegPivot, rig.rightLegPivot, rig.torsoPivot);
  rig.bodyPivot.add(hipsPivot);
  hipsPivot.add(rig.leftLegPivot, rig.rightLegPivot, rig.torsoPivot);
  rig.hipsPivot = hipsPivot;

  // Seamless Pelvis Saddle bridging torso & hips
  addScaledMesh(hipsPivot, geos.pelvis, coatDarkMat, 1.08, 1.0, 1.05, 0, 0.01, 0);

  // Articulated Legs: Hip Socket -> Sculpted Thigh -> Knee Cap -> Sculpted Shin/Greave -> Ankle -> Boot
  rig.leftLegPivot.position.set(-0.105, -0.01, 0);
  rig.rightLegPivot.position.set(0.105, -0.01, 0);
  const leftKneePivot = new THREE.Group();
  const rightKneePivot = new THREE.Group();
  leftKneePivot.position.set(0, -0.24, 0);
  rightKneePivot.position.set(0, -0.24, 0);
  const leftAnklePivot = new THREE.Group();
  const rightAnklePivot = new THREE.Group();
  leftAnklePivot.position.set(0, -0.21, 0);
  rightAnklePivot.position.set(0, -0.21, 0);

  rig.leftLegPivot.add(leftKneePivot);
  rig.rightLegPivot.add(rightKneePivot);
  leftKneePivot.add(leftAnklePivot);
  rightKneePivot.add(rightAnklePivot);
  rig.leftKneePivot = leftKneePivot;
  rig.rightKneePivot = rightKneePivot;
  rig.leftAnklePivot = leftAnklePivot;
  rig.rightAnklePivot = rightAnklePivot;

  const legTriples = [
    { hip: rig.leftLegPivot, knee: leftKneePivot, ankle: leftAnklePivot },
    { hip: rig.rightLegPivot, knee: rightKneePivot, ankle: rightAnklePivot },
  ];
  for (const { hip, knee, ankle } of legTriples) {
    // Hip ball joint + sculpted thigh + chainmail garter
    addScaledMesh(hip, geos.sphere12, coatDarkMat, 0.145, 0.145, 0.145, 0, 0, 0);
    addScaledMesh(hip, geos.thigh, coatDarkMat, 0.96, 1.0, 0.98, 0, 0, 0);
    addScaledMesh(hip, geos.torusThin, chainmailMat, 0.145, 0.145, 0.22, 0, -0.11, 0, Math.PI * 0.5, 0, 0);
    // Knee sphere + curved armor kneecap + gold rivet
    addScaledMesh(knee, geos.sphere12, coatDarkMat, 0.125, 0.12, 0.125, 0, 0, 0);
    addScaledMesh(knee, geos.armorDome, pauldronMat, 0.135, 0.11, 0.085, 0, 0.01, 0.032, Math.PI * 0.5, 0, 0);
    addScaledMesh(knee, geos.sphereLow, beltGoldMat, 0.032, 0.032, 0.025, 0, 0.01, 0.075);
    // Sculpted calf greave + trim straps
    addScaledMesh(knee, geos.calf, bootMat, 1.05, 1.0, 1.12, 0, 0, 0.004);
    addScaledMesh(knee, geos.torusThin, bootTrimMat, 0.138, 0.138, 0.18, 0, -0.045, 0.006, Math.PI * 0.5, 0, 0);
    addScaledMesh(knee, geos.torusThin, bootTrimMat, 0.126, 0.126, 0.16, 0, -0.155, 0.006, Math.PI * 0.5, 0, 0);
    // Articulated Ankle + Contoured 3D Armored Boot
    addScaledMesh(ankle, geos.sphereLow, bootMat, 0.112, 0.095, 0.112, 0, 0, 0);
    addScaledMesh(ankle, geos.boot, bootMat, 1.0, 1.0, 1.0, 0, 0.008, 0);
    addScaledMesh(ankle, geos.armorDome, trimMat, 0.128, 0.065, 0.09, 0, -0.03, 0.11, Math.PI * 0.48, 0, 0);
  }

  // Torso (waist at y = 0 relative to hipsPivot = world y 0.52)
  rig.torsoPivot.position.set(0, 0, 0);
  const torsoBodyGroup = new THREE.Group();
  rig.torsoPivot.add(torsoBodyGroup);

  // Anatomical contoured chest/ribcage/waist + pectoral coat lapels + draped coattails
  addScaledMesh(torsoBodyGroup, geos.torsoHero, coatMat, 1.0, 1.0, 1.0, 0, 0, 0);
  addScaledMesh(torsoBodyGroup, geos.cyl10, chainmailMat, 0.21, 0.12, 0.19, 0, 0.41, 0.01);
  // Subtle rounded inner vest front + collar lapel contours
  addScaledMesh(torsoBodyGroup, geos.torsoHero, liningMat, 0.44, 0.72, 1.06, 0, 0.06, 0.012);
  addScaledMesh(torsoBodyGroup, geos.thigh, coatDarkMat, 0.58, 1.15, 0.52, -0.092, 0.4, 0.112, 0.08, 0, -0.15);
  addScaledMesh(torsoBodyGroup, geos.thigh, coatDarkMat, 0.58, 1.15, 0.52, 0.092, 0.4, 0.112, 0.08, 0, 0.15);
  for (const by of [0.15, 0.24, 0.33]) {
    addScaledMesh(torsoBodyGroup, geos.sphereLow, beltGoldMat, 0.026, 0.026, 0.02, -0.055, by, 0.13);
    addScaledMesh(torsoBodyGroup, geos.sphereLow, beltGoldMat, 0.026, 0.026, 0.02, 0.055, by, 0.13);
  }
  // Crossed leather harness straps hugging torso curvature + central crest clasp
  addScaledMesh(torsoBodyGroup, geos.torusThin, trimMat, 0.34, 0.38, 0.22, 0, 0.25, 0.005, 0.18, 0.22, 0.52);
  addScaledMesh(torsoBodyGroup, geos.torusThin, trimMat, 0.34, 0.38, 0.22, 0, 0.25, 0.005, 0.18, -0.22, -0.52);
  addScaledMesh(torsoBodyGroup, geos.octa, trimMat, 0.066, 0.066, 0.036, 0, 0.25, 0.138);
  // Contoured waist belt & gold buckle + leather hip pouch + hip tassets
  addScaledMesh(torsoBodyGroup, geos.torusThin, coatDarkMat, 0.36, 0.26, 0.42, 0, 0.04, 0, Math.PI * 0.5, 0, 0);
  addScaledMesh(torsoBodyGroup, geos.shieldHeater, beltGoldMat, 0.28, 0.18, 0.65, 0, 0.04, 0.125);
  addScaledMesh(torsoBodyGroup, geos.chamferBar, bootMat, 0.11, 0.13, 0.08, -0.17, 0.02, 0.06, 0, 0, 0.1);
  addScaledMesh(torsoBodyGroup, geos.sphereLow, beltGoldMat, 0.022, 0.022, 0.018, -0.17, 0.035, 0.1);
  addScaledMesh(torsoBodyGroup, geos.shieldHeater, chainmailMat, 0.45, 0.36, 0.7, -0.175, -0.05, 0.02, 0, -Math.PI * 0.45, 0.12);
  addScaledMesh(torsoBodyGroup, geos.shieldHeater, chainmailMat, 0.45, 0.36, 0.7, 0.175, -0.05, 0.02, 0, Math.PI * 0.45, -0.12);

  // Draped folded coattails fanning smoothly from waist
  addScaledMesh(torsoBodyGroup, geos.coattailDrape, coatDarkMat, 1.0, 1.0, 1.0, -0.115, 0.04, -0.075, 0.04, -0.35, -0.14);
  addScaledMesh(torsoBodyGroup, geos.coattailDrape, coatDarkMat, 1.0, 1.0, 1.0, 0.115, 0.04, -0.075, 0.04, 0.35, 0.14);
  addScaledMesh(torsoBodyGroup, geos.coattailDrape, liningMat, 0.85, 0.92, 0.8, -0.105, 0.04, -0.065, 0.04, -0.35, -0.14);
  addScaledMesh(torsoBodyGroup, geos.coattailDrape, liningMat, 0.85, 0.92, 0.8, 0.105, 0.04, -0.065, 0.04, 0.35, 0.14);

  // Articulated Shoulder Clavicle/Pauldron Pivots (Curved dome pauldrons wrapping shoulders)
  const leftShoulderPivot = new THREE.Group();
  const rightShoulderPivot = new THREE.Group();
  leftShoulderPivot.position.set(-0.215, 0.415, 0);
  rightShoulderPivot.position.set(0.215, 0.415, 0);
  torsoBodyGroup.add(leftShoulderPivot, rightShoulderPivot);
  rig.leftShoulderPivot = leftShoulderPivot;
  rig.rightShoulderPivot = rightShoulderPivot;

  for (const [sPivot, dir] of [
    [leftShoulderPivot, -1],
    [rightShoulderPivot, 1],
  ] as const) {
    addScaledMesh(sPivot, geos.armorDome, pauldronMat, 0.2, 0.16, 0.22, dir * 0.025, -0.01, 0, 0, 0, -dir * 0.36);
    addScaledMesh(sPivot, geos.torusThin, trimMat, 0.18, 0.18, 0.22, dir * 0.025, -0.035, 0, Math.PI * 0.5, -dir * 0.36, 0);
    if (pal.hasSpikes) {
      addScaledMesh(sPivot, geos.cone6, trimMat, 0.075, 0.18, 0.075, dir * 0.055, 0.09, 0, 0, 0, -dir * 0.38);
    }
  }
  if (pal.hasArmorPlates) {
    addScaledMesh(torsoBodyGroup, geos.torsoHero, pauldronMat, 0.9, 0.56, 1.06, 0, 0.18, 0.012);
  }

  if (opts.hasAmulet) {
    const gemMat = makeStdMat(mats, rig.tintables, 0x22d3ee, 0.16, 0.2, {
      emissive: 0x06b6d4,
      emissiveIntensity: 0.92,
    });
    addScaledMesh(torsoBodyGroup, geos.octa, gemMat, 0.08, 0.11, 0.048, 0, 0.32, 0.136);
  }

  const firstPersonHideObjs: THREE.Object3D[] = [];
  rig.firstPersonHideObjs = firstPersonHideObjs;

  // Double-folded Crimson Scarf collar + draped flowing scarf tails & optional cape/wings
  const collar1 = addScaledMesh(torsoBodyGroup, geos.torusThin, scarfMat, 0.36, 0.31, 0.38, 0, 0.455, 0, Math.PI * 0.5, 0, 0);
  const collar2 = addScaledMesh(torsoBodyGroup, geos.torusThin, scarfDarkMat, 0.33, 0.28, 0.35, 0, 0.482, 0, Math.PI * 0.5, 0, 0);
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.43, -0.135);
  addScaledMesh(tailPivot, geos.scarfDrape, scarfMat, 1.0, 1.0, 1.0, -0.04, 0, 0, 0.08, 0, -0.11);
  addScaledMesh(tailPivot, geos.scarfDrape, scarfDarkMat, 0.82, 0.92, 0.9, 0.048, -0.01, -0.015, 0.14, 0, 0.13);
  if (pal.hasCape) {
    addScaledMesh(tailPivot, geos.capeDrape, liningMat, 1.05, 1.0, 1.0, 0, 0.01, -0.02, 0.06, 0, 0);
  }
  if (pal.hasWings) {
    const wingMat = makeStdMat(mats, rig.tintables, 0xfef9c3, 0.24, 0.4, {
      emissive: 0xfde047,
      emissiveIntensity: 0.4,
    });
    wingMat.side = THREE.DoubleSide;
    addScaledMesh(tailPivot, geos.capeDrape, wingMat, 1.15, 0.65, 0.8, -0.26, 0.04, -0.04, 0.25, -0.25, 1.15);
    addScaledMesh(tailPivot, geos.capeDrape, wingMat, 1.15, 0.65, 0.8, 0.26, 0.04, -0.04, 0.25, 0.25, -1.15);
  }
  torsoBodyGroup.add(tailPivot);
  rig.tailPivot = tailPivot;

  // Articulated Neck -> Sculpted Anime Head -> Curved Stranded Hair (slightly taller heroic proportions, feet grounded at y=0)
  torsoBodyGroup.scale.set(1.03, 1.04, 1.02);
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.47, 0);
  rig.torsoPivot.remove(rig.headPivot);
  rig.torsoPivot.add(neckPivot);
  addScaledMesh(neckPivot, geos.neck, skinShadeMat, 1.05, 1.12, 1.05, 0, -0.01, 0);
  neckPivot.add(rig.headPivot);
  rig.neckPivot = neckPivot;

  firstPersonHideObjs.push(torsoBodyGroup, collar1, collar2, tailPivot, neckPivot);

  rig.headPivot.position.set(0, 0.2, 0);
  rig.headPivot.scale.setScalar(0.95);
  const headR = 0.24;
  // Sculpted cranial vault + jawline + nose bridge + nostril wings + double-contoured outer ears
  addScaledMesh(rig.headPivot, geos.headAnime, skinMat, 1.0, 1.0, 0.96, 0, 0.01, 0);
  addScaledMesh(rig.headPivot, geos.thigh, skinShadeMat, 0.26, 0.26, 0.34, 0, -0.035, headR * 0.91, -0.42, 0, 0);
  addScaledMesh(rig.headPivot, geos.sphereLow, skinMat, 0.034, 0.026, 0.032, 0, -0.058, headR * 0.945);
  addScaledMesh(rig.headPivot, geos.sphereLow, skinShadeMat, 0.024, 0.016, 0.018, -0.018, -0.068, headR * 0.915);
  addScaledMesh(rig.headPivot, geos.sphereLow, skinShadeMat, 0.024, 0.016, 0.018, 0.018, -0.068, headR * 0.915);
  addScaledMesh(rig.headPivot, geos.armorDome, skinMat, 0.052, 0.095, 0.05, -headR * 0.93, -0.015, -0.01, 0, -Math.PI * 0.5, 0);
  addScaledMesh(rig.headPivot, geos.armorDome, skinShadeMat, 0.03, 0.06, 0.026, -headR * 0.94, -0.015, -0.005, 0, -Math.PI * 0.5, 0);
  addScaledMesh(rig.headPivot, geos.armorDome, skinMat, 0.052, 0.095, 0.05, headR * 0.93, -0.015, -0.01, 0, Math.PI * 0.5, 0);
  addScaledMesh(rig.headPivot, geos.armorDome, skinShadeMat, 0.03, 0.06, 0.026, headR * 0.94, -0.015, -0.005, 0, Math.PI * 0.5, 0);

  addAnimeEyes(rig.headPivot, mats, rig.tintables, pal.eye, headR, -0.012, 0.084, rig, true);

  const hairBackPivot = new THREE.Group();
  hairBackPivot.position.set(0, headR * 0.45, -headR * 0.88);
  rig.headPivot.add(hairBackPivot);
  rig.hairBackPivot = hairBackPivot;
  addSleekStrandedHair(rig.headPivot, hairMat, hairShadeMat, headR, hairHiMat, hairBackPivot, true);

  if (pal.hasCrown) {
    addScaledMesh(rig.headPivot, geos.torusThin, trimMat, 0.34, 0.34, 0.2, 0, 0.24, 0, Math.PI * 0.5, 0, 0);
  }

  // Articulated Arms: Shoulder Deltoid -> Tapered Upper Arm -> Elbow Joint -> Forearm -> Wrist -> 5-Digit Articulated Hand
  rig.leftArmPivot.position.set(-0.235, 0.395, 0);
  rig.rightArmPivot.position.set(0.235, 0.395, 0);
  const leftElbowPivot = new THREE.Group();
  const rightElbowPivot = new THREE.Group();
  leftElbowPivot.position.set(0, -0.19, 0);
  rightElbowPivot.position.set(0, -0.19, 0);
  const leftWristPivot = new THREE.Group();
  const rightWristPivot = new THREE.Group();
  leftWristPivot.position.set(0, -0.16, 0);
  rightWristPivot.position.set(0, -0.16, 0);

  rig.leftArmPivot.add(leftElbowPivot);
  rig.rightArmPivot.add(rightElbowPivot);
  leftElbowPivot.add(leftWristPivot);
  rightElbowPivot.add(rightWristPivot);
  rig.leftElbowPivot = leftElbowPivot;
  rig.rightElbowPivot = rightElbowPivot;
  rig.leftWristPivot = leftWristPivot;
  rig.rightWristPivot = rightWristPivot;

  const armChains = [
    { arm: rig.leftArmPivot, elbow: leftElbowPivot, wrist: leftWristPivot, side: -1 },
    { arm: rig.rightArmPivot, elbow: rightElbowPivot, wrist: rightWristPivot, side: 1 },
  ];
  for (const { arm, elbow, wrist, side } of armChains) {
    // Seamless deltoid sphere + sculpted upper sleeve + chainmail cuff
    addScaledMesh(arm, geos.sphere12, coatMat, 0.125, 0.12, 0.125, 0, -0.01, 0);
    addScaledMesh(arm, geos.upperArm, coatMat, 1.0, 1.0, 1.0, 0, 0, 0);
    addScaledMesh(arm, geos.torusThin, chainmailMat, 0.118, 0.118, 0.18, 0, -0.165, 0, Math.PI * 0.5, 0, 0);
    // Elbow ball + rounded guard + tapered gauntlet forearm + trim bands
    addScaledMesh(elbow, geos.sphereLow, coatDarkMat, 0.105, 0.105, 0.105, 0, 0, 0);
    addScaledMesh(elbow, geos.armorDome, pauldronMat, 0.125, 0.08, 0.08, 0, 0, -0.032, -Math.PI * 0.5, 0, 0);
    addScaledMesh(elbow, geos.forearm, coatDarkMat, 1.08, 1.0, 1.08, 0, 0, 0);
    addScaledMesh(elbow, geos.torusThin, trimMat, 0.128, 0.128, 0.16, 0, -0.036, 0, Math.PI * 0.5, 0, 0);
    addScaledMesh(elbow, geos.torusThin, beltGoldMat, 0.115, 0.115, 0.14, 0, -0.132, 0, Math.PI * 0.5, 0, 0);
    // Articulated 5-Digit Hand: Rounded palm + armored knuckle guard + 4 individual fingers + opposable thumb
    addScaledMesh(wrist, geos.sphereLow, skinMat, 0.084, 0.075, 0.068, 0, -0.032, 0.004);
    addScaledMesh(wrist, geos.armorDome, pauldronMat, 0.092, 0.052, 0.07, 0, -0.024, 0.012, Math.PI * 0.45, 0, 0);
    for (const fx of [-0.026, -0.009, 0.009, 0.026]) {
      addScaledMesh(wrist, geos.upperArm, skinShadeMat, 0.18, 0.24, 0.18, fx, -0.056, 0.012, 0.5, 0, 0);
    }
    addScaledMesh(wrist, geos.upperArm, skinMat, 0.25, 0.24, 0.25, -side * 0.044, -0.034, 0.026, 0.38, 0, -side * 0.32);
  }

  // Mount Real 3D Weapon(s) with Rarity visuals directly inside Deoor's articulated Wrist/Hand Pivots!
  const attachToHand = (
    handPivot: THREE.Group,
    side: 'right' | 'left',
    wScale: number,
    rx: number,
    ry = 0,
    rz = 0,
    yOff = -0.045,
    zOff = 0.05
  ) => {
    const built = buildWeapon3DModel(
      opts.weaponId,
      opts.weaponCategory,
      opts.bumpTex ?? undefined,
      side === 'left' ? 'held_left' : 'held_right',
      opts.weaponRarity ?? 'Comum'
    );
    rig.attachedWeapons.push(built);
    const sock = new THREE.Group();
    sock.position.set(0, yOff, zOff);
    sock.rotation.set(rx, ry, rz);
    sock.scale.setScalar(wScale);
    sock.add(built.root);
    handPivot.add(sock);
  };

  if (opts.weaponCategory === 'Arco') {
    attachToHand(leftWristPivot, 'left', 0.48, 0.05, Math.PI * 0.5, 0, -0.01, 0.12);
  } else if (opts.weaponCategory === 'Grimório') {
    attachToHand(leftWristPivot, 'left', 0.58, 0.25, 0.15, 0, 0.03, 0.14);
    const sigilGroup = new THREE.Group();
    sigilGroup.position.set(0, -0.05, 0.12);
    const sigilMat = makeStdMat(mats, rig.tintables, 0x38bdf8, 0.15, 0.4, {
      emissive: 0x38bdf8,
      emissiveIntensity: 1.35,
      transparent: true,
      opacity: 0.88,
      tintable: false,
    });
    addScaledMesh(sigilGroup, geos.torusThin, sigilMat, 0.26, 0.26, 0.26, 0, 0, 0);
    addScaledMesh(sigilGroup, geos.octa, sigilMat, 0.1, 0.1, 0.1, 0, 0, 0);
    rightWristPivot.add(sigilGroup);
    rig.castSigilObj = sigilGroup;
  } else if (opts.weaponCategory === 'Espada e Escudo') {
    attachToHand(rightWristPivot, 'right', 0.68, Math.PI * 0.36, 0, -0.15);
    const shield = buildShield3D(mats, rig.tintables, pal.pauldron, pal.coatTop);
    shield.position.set(-0.08, 0.04, 0.12);
    shield.rotation.set(0, -0.3, 0);
    leftWristPivot.add(shield);
  } else if (
    opts.weaponCategory === 'Espadas Duplas' ||
    opts.weaponCategory === 'Lâminas Mágicas' ||
    opts.weaponCategory === 'Armas Espirituais'
  ) {
    attachToHand(rightWristPivot, 'right', 0.68, Math.PI * 0.34, 0, -0.24);
    attachToHand(leftWristPivot, 'left', 0.66, Math.PI * 0.34, 0, 0.24);
  } else if (opts.weaponCategory === 'Espadão') {
    attachToHand(rightWristPivot, 'right', 0.72, Math.PI * 0.32, 0, -0.1);
  } else if (opts.weaponCategory === 'Cajado Arcano' || opts.weaponCategory === 'Lança') {
    attachToHand(rightWristPivot, 'right', 0.54, Math.PI * 0.42, 0, 0, 0.02, 0.08);
  } else {
    attachToHand(rightWristPivot, 'right', 0.68, Math.PI * 0.35, 0, -0.12);
  }

  applyStylizedAnimeOutlines(rig.root, mats, { thickness: 0.011, color: 0x181c30, minSize: 0.088 });
  return rig;
}

// ---------------------------------------------------------------------------
// 2. JOJO-STYLE HUMANOID STAND 3D RIG
// ---------------------------------------------------------------------------

interface StandPalette3D {
  skin: number;
  shade: number;
  accent: number;
  glow: number;
  eye: number;
  hasHorns: boolean;
  hasArmor: boolean;
  hasWings: boolean;
  crestStyle: 'horns' | 'mane' | 'chrono' | 'storm' | 'phoenix' | 'abyss';
}

function getStandPalette(arch: StandArchetypeId): StandPalette3D {
  switch (arch) {
    case 'ordem':
      return { skin: 0xf8fafc, shade: 0x64748b, accent: 0xfacc15, glow: 0xfef08a, eye: 0xef4444, hasHorns: false, hasArmor: true, hasWings: false, crestStyle: 'mane' };
    case 'vazio':
      return { skin: 0x1e3a8a, shade: 0x1d4ed8, accent: 0x38bdf8, glow: 0x7dd3fc, eye: 0x38bdf8, hasHorns: false, hasArmor: true, hasWings: false, crestStyle: 'mane' };
    case 'eclipse':
      return { skin: 0x450a1e, shade: 0x991b1b, accent: 0xf43f5e, glow: 0xc084fc, eye: 0xfef08a, hasHorns: true, hasArmor: true, hasWings: false, crestStyle: 'horns' };
    case 'divino':
      return { skin: 0xfffbeb, shade: 0xd97706, accent: 0xfacc15, glow: 0xfde047, eye: 0x38bdf8, hasHorns: false, hasArmor: true, hasWings: true, crestStyle: 'mane' };
    case 'cronos':
      return { skin: 0xfacc15, shade: 0x115e59, accent: 0x2dd4bf, glow: 0x99f6e4, eye: 0xef4444, hasHorns: false, hasArmor: true, hasWings: false, crestStyle: 'chrono' };
    case 'tempestade':
      return { skin: 0x4338ca, shade: 0x1e1b4b, accent: 0xfde047, glow: 0xfef08a, eye: 0xfef08a, hasHorns: true, hasArmor: true, hasWings: false, crestStyle: 'storm' };
    case 'fenix':
      return { skin: 0xea580c, shade: 0x991b1b, accent: 0xfef08a, glow: 0xf97316, eye: 0xffffff, hasHorns: false, hasArmor: true, hasWings: true, crestStyle: 'phoenix' };
    case 'abismo':
      return { skin: 0x1e3a8a, shade: 0x312e81, accent: 0xe879f9, glow: 0x7dd3fc, eye: 0xe879f9, hasHorns: true, hasArmor: true, hasWings: false, crestStyle: 'abyss' };
    case 'caos':
    default:
      return { skin: 0x4c1d95, shade: 0x2e1065, accent: 0xc084fc, glow: 0xe879f9, eye: 0x22d3ee, hasHorns: true, hasArmor: false, hasWings: false, crestStyle: 'horns' };
  }
}

export function buildStand3DRig(arch: StandArchetypeId): Character3DRig {
  const pal = getStandPalette(arch);
  const { rig, mats } = createBaseRig('stand', `stand_${arch}`, 1.9);
  const geos = getGeos();

  const bodyMat = makeStdMat(mats, rig.tintables, pal.skin, 0.32, 0.38, {
    emissive: pal.glow,
    emissiveIntensity: 0.36,
    transparent: true,
    opacity: 0.86,
  });
  const muscleMat = makeStdMat(mats, rig.tintables, pal.shade, 0.36, 0.46, {
    emissive: pal.glow,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.9,
  });
  const armorMat = makeStdMat(mats, rig.tintables, pal.accent, 0.2, 0.85, {
    emissive: pal.glow,
    emissiveIntensity: 0.52,
    transparent: true,
    opacity: 0.92,
  });
  const eyeMat = makeStdMat(mats, rig.tintables, pal.eye, 0.14, 0.12, {
    emissive: pal.eye,
    emissiveIntensity: 1.48,
    tintable: false,
  });
  armorMat.side = THREE.DoubleSide;
  muscleMat.side = THREE.DoubleSide;

  // Pelvis / Hips Pivot (full heroic stature, y = 0.66)
  const hipsPivot = new THREE.Group();
  hipsPivot.position.set(0, 0.66, 0);
  rig.bodyPivot.remove(rig.leftLegPivot, rig.rightLegPivot, rig.torsoPivot);
  rig.bodyPivot.add(hipsPivot);
  hipsPivot.add(rig.leftLegPivot, rig.rightLegPivot, rig.torsoPivot);
  rig.hipsPivot = hipsPivot;

  // Anatomical Pelvis Saddle + Sculpted Stand Belt & Draped Loincloth Tassets
  addScaledMesh(hipsPivot, geos.pelvis, muscleMat, 1.24, 1.1, 1.18, 0, -0.01, 0);
  addScaledMesh(hipsPivot, geos.torusThin, armorMat, 0.42, 0.29, 0.44, 0, 0.045, 0, Math.PI * 0.5, 0, 0);
  addScaledMesh(hipsPivot, geos.octa, eyeMat, 0.12, 0.12, 0.06, 0, 0.045, 0.16);
  addScaledMesh(hipsPivot, geos.scarfDrape, armorMat, 0.86, 0.72, 0.9, 0, 0.01, 0.145, -0.1, 0, 0);
  addScaledMesh(hipsPivot, geos.scarfDrape, muscleMat, 0.96, 0.68, 0.9, 0, 0.01, -0.145, 0.12, Math.PI, 0);

  // Articulated Muscular Humanoid Legs (Hip Ball -> Sculpted Quad Thigh -> Knee Dome -> Sculpted Calf -> Ankle -> Boot)
  rig.leftLegPivot.position.set(-0.135, -0.02, 0);
  rig.rightLegPivot.position.set(0.135, -0.02, 0);
  const leftKneePivot = new THREE.Group();
  const rightKneePivot = new THREE.Group();
  leftKneePivot.position.set(0, -0.3, 0);
  rightKneePivot.position.set(0, -0.3, 0);
  const leftAnklePivot = new THREE.Group();
  const rightAnklePivot = new THREE.Group();
  leftAnklePivot.position.set(0, -0.26, 0);
  rightAnklePivot.position.set(0, -0.26, 0);
  rig.leftLegPivot.add(leftKneePivot);
  rig.rightLegPivot.add(rightKneePivot);
  leftKneePivot.add(leftAnklePivot);
  rightKneePivot.add(rightAnklePivot);
  rig.leftKneePivot = leftKneePivot;
  rig.rightKneePivot = rightKneePivot;
  rig.leftAnklePivot = leftAnklePivot;
  rig.rightAnklePivot = rightAnklePivot;

  for (const { hip, knee, ankle, side } of [
    { hip: rig.leftLegPivot, knee: leftKneePivot, ankle: leftAnklePivot, side: -1 },
    { hip: rig.rightLegPivot, knee: rightKneePivot, ankle: rightAnklePivot, side: 1 },
  ]) {
    addScaledMesh(hip, geos.sphere12, bodyMat, 0.17, 0.16, 0.17, 0, 0, 0);
    addScaledMesh(hip, geos.thigh, bodyMat, 1.2, 1.18, 1.24, 0, 0, 0);
    addScaledMesh(hip, geos.shieldHeater, armorMat, 0.45, 0.56, 0.85, side * 0.085, -0.15, 0.02, 0, side * Math.PI * 0.48, 0);
    // Knee joint & armored Stand kneecap
    addScaledMesh(knee, geos.sphere12, muscleMat, 0.15, 0.14, 0.15, 0, 0, 0);
    addScaledMesh(knee, geos.armorDome, armorMat, 0.16, 0.12, 0.11, 0, 0.015, 0.036, Math.PI * 0.5, 0, 0);
    addScaledMesh(knee, geos.octa, eyeMat, 0.055, 0.075, 0.04, 0, 0.02, 0.115);
    // Tapered muscular calf & shin greave
    addScaledMesh(knee, geos.calf, muscleMat, 1.22, 1.16, 1.28, 0, 0, 0);
    addScaledMesh(knee, geos.armorDome, armorMat, 0.135, 0.22, 0.08, 0, -0.14, 0.052, Math.PI * 0.5, 0, 0);
    // Articulated Ankle & Sculpted Stand Boot
    addScaledMesh(ankle, geos.sphereLow, armorMat, 0.13, 0.1, 0.13, 0, 0, 0);
    addScaledMesh(ankle, geos.boot, armorMat, 1.12, 1.08, 1.12, 0, 0.01, 0);
  }

  // Heroic Anatomical V-Taper JoJo Muscular Torso (seamless pecs, abs, lats, collar, aura halo)
  rig.torsoPivot.position.set(0, 0.04, 0);
  addScaledMesh(rig.torsoPivot, geos.torsoStand, bodyMat, 1.0, 1.0, 1.0, 0, 0, 0);
  addScaledMesh(rig.torsoPivot, geos.torsoStand, muscleMat, 0.86, 0.52, 0.94, 0, 0.02, 0.01);
  // Sculpted Pectoral Domes
  addScaledMesh(rig.torsoPivot, geos.armorDome, bodyMat, 0.24, 0.17, 0.11, -0.12, 0.4, 0.11, Math.PI * 0.52, 0, -0.08);
  addScaledMesh(rig.torsoPivot, geos.armorDome, bodyMat, 0.24, 0.17, 0.11, 0.12, 0.4, 0.11, Math.PI * 0.52, 0, 0.08);
  // Sculpted Rounded 6-Pack Abs
  for (const rowY of [0.11, 0.2, 0.28]) {
    addScaledMesh(rig.torsoPivot, geos.sphereLow, muscleMat, 0.092, 0.068, 0.055, -0.056, rowY, 0.122);
    addScaledMesh(rig.torsoPivot, geos.sphereLow, muscleMat, 0.092, 0.068, 0.055, 0.056, rowY, 0.122);
  }
  // Ornate chest medallion + collar torus + spectral Stand aura ring
  addScaledMesh(rig.torsoPivot, geos.octa, armorMat, 0.15, 0.18, 0.08, 0, 0.4, 0.19);
  addScaledMesh(rig.torsoPivot, geos.torusThin, armorMat, 0.42, 0.34, 0.42, 0, 0.55, 0, Math.PI * 0.5, 0, 0);
  addScaledMesh(rig.torsoPivot, geos.torusThin, eyeMat, 0.72, 0.72, 0.25, 0, 0.48, -0.22);

  // Articulated Curved Shoulder Pauldrons (Ornate Stand shoulder domes!)
  const leftShoulderPivot = new THREE.Group();
  const rightShoulderPivot = new THREE.Group();
  leftShoulderPivot.position.set(-0.31, 0.5, 0);
  rightShoulderPivot.position.set(0.31, 0.5, 0);
  rig.torsoPivot.add(leftShoulderPivot, rightShoulderPivot);
  rig.leftShoulderPivot = leftShoulderPivot;
  rig.rightShoulderPivot = rightShoulderPivot;

  for (const [sPivot, dir] of [
    [leftShoulderPivot, -1],
    [rightShoulderPivot, 1],
  ] as const) {
    addScaledMesh(sPivot, geos.armorDome, armorMat, 0.28, 0.2, 0.3, dir * 0.03, -0.01, 0, 0, 0, -dir * 0.34);
    addScaledMesh(sPivot, geos.torusThin, eyeMat, 0.24, 0.24, 0.22, dir * 0.03, -0.04, 0, Math.PI * 0.5, -dir * 0.34, 0);
    addScaledMesh(sPivot, geos.cone8, armorMat, 0.085, 0.2, 0.085, dir * 0.11, 0.11, 0, 0, 0, -dir * 0.45);
  }

  // Flowing Double-Sided Draped Cape / Scarf / Divine Wings
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.48, -0.16);
  if (pal.hasWings) {
    addScaledMesh(tailPivot, geos.capeDrape, armorMat, 1.35, 0.72, 0.85, -0.34, 0.06, -0.05, 0.25, -0.25, 1.1);
    addScaledMesh(tailPivot, geos.capeDrape, armorMat, 1.35, 0.72, 0.85, 0.34, 0.06, -0.05, 0.25, 0.25, -1.1);
    addScaledMesh(tailPivot, geos.scarfDrape, eyeMat, 1.2, 0.85, 0.8, -0.28, -0.06, -0.06, 0.25, -0.22, 0.95);
    addScaledMesh(tailPivot, geos.scarfDrape, eyeMat, 1.2, 0.85, 0.8, 0.28, -0.06, -0.06, 0.25, 0.22, -0.95);
  } else {
    addScaledMesh(tailPivot, geos.scarfDrape, armorMat, 1.4, 1.08, 1.0, 0, 0, -0.02, 0.16, 0, 0);
  }
  rig.torsoPivot.add(tailPivot);
  rig.tailPivot = tailPivot;

  // Articulated Sculpted Neck + Chiseled JoJo Humanoid Head & Iconic Crest/Helm
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.555, 0);
  rig.torsoPivot.remove(rig.headPivot);
  rig.torsoPivot.add(neckPivot);
  addScaledMesh(neckPivot, geos.neck, muscleMat, 1.32, 1.15, 1.32, 0, -0.01, 0);
  neckPivot.add(rig.headPivot);
  rig.neckPivot = neckPivot;

  rig.headPivot.position.set(0, 0.2, 0);
  addScaledMesh(rig.headPivot, geos.headStand, bodyMat, 1.04, 1.04, 1.02, 0, 0, 0);
  addScaledMesh(rig.headPivot, geos.thigh, muscleMat, 0.28, 0.28, 0.36, 0, -0.02, 0.19, -0.38, 0, 0);
  addScaledMesh(rig.headPivot, geos.sphereLow, muscleMat, 0.072, 0.018, 0.024, 0, -0.1, 0.175);
  // Sculpted Cheek & Ear Helmet Fins
  addScaledMesh(rig.headPivot, geos.shieldHeater, armorMat, 0.34, 0.44, 0.8, -0.185, 0.01, 0.02, 0, -Math.PI * 0.42, 0.12);
  addScaledMesh(rig.headPivot, geos.shieldHeater, armorMat, 0.34, 0.44, 0.8, 0.185, 0.01, 0.02, 0, Math.PI * 0.42, -0.12);
  // Dramatic Glowing Stand Eyes + Curved Brow Ridge
  for (const side of [-1, 1]) {
    addScaledMesh(rig.headPivot, geos.cyl8, armorMat, 0.024, 0.11, 0.024, side * 0.085, 0.062, 0.18, 0, 0, Math.PI * 0.5 + side * -0.18);
    addScaledMesh(rig.headPivot, geos.sphere12, eyeMat, 0.076, 0.046, 0.036, side * 0.078, 0.02, 0.182, 0, side * 0.22, 0);
  }
  // Forehead Crown / Stand Crest + Archetype Headpiece
  addScaledMesh(rig.headPivot, geos.torusThin, armorMat, 0.37, 0.37, 0.28, 0, 0.16, 0, Math.PI * 0.5, 0, 0);
  addScaledMesh(rig.headPivot, geos.cone8, armorMat, 0.11, 0.28, 0.11, 0, 0.31, 0.04, 0.18, 0, 0);
  addScaledMesh(rig.headPivot, geos.octa, eyeMat, 0.065, 0.085, 0.05, 0, 0.16, 0.2);

  if (pal.crestStyle === 'chrono') {
    addScaledMesh(rig.headPivot, geos.armorDome, armorMat, 0.24, 0.34, 0.28, -0.18, 0.08, -0.02, 0, 0, 0.24);
    addScaledMesh(rig.headPivot, geos.armorDome, armorMat, 0.24, 0.34, 0.28, 0.18, 0.08, -0.02, 0, 0, -0.24);
    addScaledMesh(rig.torsoPivot, geos.cyl10, armorMat, 0.1, 0.38, 0.1, -0.14, 0.42, -0.2);
    addScaledMesh(rig.torsoPivot, geos.cyl10, armorMat, 0.1, 0.38, 0.1, 0.14, 0.42, -0.2);
    addScaledMesh(rig.torsoPivot, geos.torusThin, armorMat, 0.84, 0.84, 0.18, 0, 0.48, -0.24);
  } else if (pal.crestStyle === 'storm') {
    addScaledMesh(leftShoulderPivot, geos.cone8, eyeMat, 0.1, 0.34, 0.1, -0.12, 0.2, 0, 0, 0, 0.35);
    addScaledMesh(rightShoulderPivot, geos.cone8, eyeMat, 0.1, 0.34, 0.1, 0.12, 0.2, 0, 0, 0, -0.35);
    addScaledMesh(rig.headPivot, geos.cone8, eyeMat, 0.07, 0.38, 0.07, -0.15, 0.3, 0.04, 0.18, 0, 0.44);
    addScaledMesh(rig.headPivot, geos.cone8, eyeMat, 0.07, 0.38, 0.07, 0.15, 0.3, 0.04, 0.18, 0, -0.44);
  } else if (pal.crestStyle === 'phoenix') {
    addScaledMesh(rig.headPivot, geos.hairLock, eyeMat, 1.35, 1.35, 1.4, 0, 0.22, -0.04, -2.55, 0, 0);
    addScaledMesh(rig.headPivot, geos.hairLock, armorMat, 1.05, 1.15, 1.1, -0.11, 0.2, -0.08, -2.4, 0, 0.35);
    addScaledMesh(rig.headPivot, geos.hairLock, armorMat, 1.05, 1.15, 1.1, 0.11, 0.2, -0.08, -2.4, 0, -0.35);
  } else if (pal.crestStyle === 'abyss') {
    addScaledMesh(rig.headPivot, geos.octa, eyeMat, 0.1, 0.32, 0.1, -0.15, 0.28, 0, 0.2, 0, 0.32);
    addScaledMesh(rig.headPivot, geos.octa, eyeMat, 0.1, 0.32, 0.1, 0.15, 0.28, 0, 0.2, 0, -0.32);
    addScaledMesh(rig.torsoPivot, geos.octa, eyeMat, 0.13, 0.42, 0.13, -0.28, 0.58, -0.22, -0.2, 0, 0.28);
    addScaledMesh(rig.torsoPivot, geos.octa, eyeMat, 0.13, 0.42, 0.13, 0.28, 0.58, -0.22, -0.2, 0, -0.28);
  } else if (pal.hasHorns) {
    addScaledMesh(rig.headPivot, geos.hairLock, armorMat, 1.0, 1.15, 1.0, -0.15, 0.2, 0.04, -2.6, 0, 0.42);
    addScaledMesh(rig.headPivot, geos.hairLock, armorMat, 1.0, 1.15, 1.0, 0.15, 0.2, 0.04, -2.6, 0, -0.42);
  } else {
    // Flowing curved Stand mane (Star Platinum / Gold Experience style)
    addScaledMesh(rig.headPivot, geos.hairLock, muscleMat, 1.4, 1.25, 1.2, 0, 0.2, -0.12, 0.45, Math.PI, 0);
    addScaledMesh(rig.headPivot, geos.hairLock, muscleMat, 1.18, 1.15, 1.1, -0.12, 0.18, -0.1, 0.42, Math.PI - 0.3, 0.28);
    addScaledMesh(rig.headPivot, geos.hairLock, muscleMat, 1.18, 1.15, 1.1, 0.12, 0.18, -0.1, 0.42, Math.PI + 0.3, -0.28);
  }

  // Muscular JoJo Arms: Deltoid Sphere -> Sculpted Bicep -> Elbow Pad -> Armored Forearm -> Articulated Stand Fist!
  rig.leftArmPivot.position.set(-0.33, 0.48, 0);
  rig.rightArmPivot.position.set(0.33, 0.48, 0);
  const leftElbowPivot = new THREE.Group();
  const rightElbowPivot = new THREE.Group();
  leftElbowPivot.position.set(0, -0.22, 0);
  rightElbowPivot.position.set(0, -0.22, 0);
  const leftWristPivot = new THREE.Group();
  const rightWristPivot = new THREE.Group();
  leftWristPivot.position.set(0, -0.2, 0);
  rightWristPivot.position.set(0, -0.2, 0);
  rig.leftArmPivot.add(leftElbowPivot);
  rig.rightArmPivot.add(rightElbowPivot);
  leftElbowPivot.add(leftWristPivot);
  rightElbowPivot.add(rightWristPivot);
  rig.leftElbowPivot = leftElbowPivot;
  rig.rightElbowPivot = rightElbowPivot;
  rig.leftWristPivot = leftWristPivot;
  rig.rightWristPivot = rightWristPivot;

  for (const { arm, elbow, wrist, dir } of [
    { arm: rig.leftArmPivot, elbow: leftElbowPivot, wrist: leftWristPivot, dir: -1 },
    { arm: rig.rightArmPivot, elbow: rightElbowPivot, wrist: rightWristPivot, dir: 1 },
  ]) {
    addScaledMesh(arm, geos.sphere12, bodyMat, 0.16, 0.15, 0.16, 0, -0.01, 0);
    addScaledMesh(arm, geos.upperArm, bodyMat, 1.25, 1.12, 1.25, 0, 0, 0);
    addScaledMesh(arm, geos.torusThin, armorMat, 0.17, 0.17, 0.18, 0, -0.16, 0, Math.PI * 0.5, 0, 0);
    addScaledMesh(elbow, geos.sphereLow, muscleMat, 0.135, 0.135, 0.135, 0, 0, 0);
    addScaledMesh(elbow, geos.armorDome, armorMat, 0.16, 0.1, 0.1, 0, 0.01, -0.04, -Math.PI * 0.5, 0, 0);
    addScaledMesh(elbow, geos.forearm, muscleMat, 1.32, 1.14, 1.32, 0, 0, 0);
    addScaledMesh(elbow, geos.torusThin, armorMat, 0.175, 0.175, 0.2, 0, -0.14, 0, Math.PI * 0.5, 0, 0);
    // Heavy Articulated Stand Fist + Knuckle Studs + Thumb!
    addScaledMesh(wrist, geos.sphereLow, armorMat, 0.15, 0.13, 0.15, 0, -0.052, 0.01);
    addScaledMesh(wrist, geos.armorDome, armorMat, 0.16, 0.08, 0.12, 0, -0.036, 0.025, Math.PI * 0.45, 0, 0);
    for (const fx of [-0.036, 0, 0.036]) {
      addScaledMesh(wrist, geos.upperArm, muscleMat, 0.34, 0.34, 0.34, fx, -0.08, 0.024, 0.72, 0, 0);
    }
    addScaledMesh(wrist, geos.octa, eyeMat, 0.042, 0.042, 0.042, -0.04, -0.055, 0.105);
    addScaledMesh(wrist, geos.octa, eyeMat, 0.042, 0.042, 0.042, 0.04, -0.055, 0.105);
    addScaledMesh(wrist, geos.upperArm, bodyMat, 0.36, 0.34, 0.36, -dir * 0.085, -0.045, 0.04, 0.42, 0, -dir * 0.32);
  }

  applyStylizedAnimeOutlines(rig.root, mats, { thickness: 0.014, color: 0x1a1533, minSize: 0.1 });
  return rig;
}

// ---------------------------------------------------------------------------
// 3. NPC & VILLAGER 3D RIGS
// ---------------------------------------------------------------------------

export function buildNpc3DRig(role: NpcRole3D, bumpTex?: THREE.Texture | null): Character3DRig {
  const { rig, mats } = createBaseRig('npc', `npc_${role}`, role === 'eron' ? 1.62 : 1.54);
  const geos = getGeos();

  const skinBump = getSkinGrainTexture();
  const skinMat = enhanceMaterialStylizedAnime(
    makeStdMat(mats, rig.tintables, 0xf8d9c0, 0.72, 0.02, { bumpMap: skinBump, bumpScale: 0.008, sheen: 0.22 }),
    { rimColor: 0xffe8cc, rimStrength: 0.26, shadowTint: 0xba808a, shadowShift: 0.2, celBlend: 0.26 }
  );
  const skinShadeMat = makeStdMat(mats, rig.tintables, 0xe0b292, 0.78, 0.02, { bumpMap: skinBump, bumpScale: 0.008 });
  const darkBootMat = makeStdMat(mats, rig.tintables, 0x311d11, 0.66, 0.12, { bumpMap: skinBump, bumpScale: 0.014 });
  const hairBump = getHairStrandTexture();

  let tunicColor = 0x16a34a;
  let accentColor = 0x854d0e;
  let hairColor = 0xfacc15;
  let eyeColor = 0x15803d;

  if (role === 'lyra') {
    tunicColor = 0x166534;
    accentColor = 0xfacc15;
    hairColor = 0xfde047;
    eyeColor = 0x22c55e;
  } else if (role === 'borin') {
    tunicColor = 0xb91c1c;
    accentColor = 0x451a03;
    hairColor = 0x9a3412;
    eyeColor = 0x78350f;
  } else if (role === 'eron') {
    tunicColor = 0x312e81;
    accentColor = 0xf59e0b;
    hairColor = 0xe2e8f0;
    eyeColor = 0x38bdf8;
  } else if (role === 'explorer') {
    tunicColor = 0x4d7c0f;
    accentColor = 0x92400e;
    hairColor = 0x78350f;
    eyeColor = 0x0ea5e9;
  } else if (role === 'villager_a') {
    tunicColor = 0x2563eb;
    accentColor = 0x78350f;
    hairColor = 0x5c3317;
    eyeColor = 0x1e293b;
  } else if (role === 'villager_b') {
    tunicColor = 0xbe185d;
    accentColor = 0xfbbf24;
    hairColor = 0xf59e0b;
    eyeColor = 0x4338ca;
  } else {
    tunicColor = 0x1d4ed8;
    accentColor = 0xd97706;
    hairColor = 0x78350f;
    eyeColor = 0x1e293b;
  }

  const tunicMat = makeStdMat(mats, rig.tintables, tunicColor, 0.7, 0.08, { bumpMap: bumpTex ?? null, bumpScale: 0.028, sheen: 0.3 });
  const accentMat = makeStdMat(mats, rig.tintables, accentColor, 0.5, 0.28, { bumpMap: bumpTex ?? null, bumpScale: 0.02, clearcoat: 0.2 });
  const hairMat = makeStdMat(mats, rig.tintables, hairColor, 0.32, 0.14, { bumpMap: hairBump, bumpScale: 0.048, sheen: 0.5 });
  const hairHiColor = new THREE.Color(hairColor).lerp(new THREE.Color(0xffffff), 0.28).getHex();
  const hairShadeColor = new THREE.Color(hairColor).lerp(new THREE.Color(0x090d16), 0.32).getHex();
  const hairHiMat = makeStdMat(mats, rig.tintables, hairHiColor, 0.24, 0.18, { bumpMap: hairBump, bumpScale: 0.042, clearcoat: 0.28 });
  const hairShadeMat = makeStdMat(mats, rig.tintables, hairShadeColor, 0.46, 0.08, { bumpMap: hairBump, bumpScale: 0.048 });
  tunicMat.side = THREE.DoubleSide;
  accentMat.side = THREE.DoubleSide;

  const isWide = role === 'borin';
  const torsoScaleX = isWide ? 1.24 : 0.96;

  // Articulated Legs: Hip Socket -> Thigh -> Knee Ball -> Calf -> Ankle -> Contoured Boot
  rig.leftLegPivot.position.set(-0.1, 0.48, 0);
  rig.rightLegPivot.position.set(0.1, 0.48, 0);
  const leftKneePivot = new THREE.Group();
  const rightKneePivot = new THREE.Group();
  leftKneePivot.position.set(0, -0.22, 0);
  rightKneePivot.position.set(0, -0.22, 0);
  const leftAnklePivot = new THREE.Group();
  const rightAnklePivot = new THREE.Group();
  leftAnklePivot.position.set(0, -0.2, 0);
  rightAnklePivot.position.set(0, -0.2, 0);
  rig.leftLegPivot.add(leftKneePivot);
  rig.rightLegPivot.add(rightKneePivot);
  leftKneePivot.add(leftAnklePivot);
  rightKneePivot.add(rightAnklePivot);
  rig.leftKneePivot = leftKneePivot;
  rig.rightKneePivot = rightKneePivot;
  rig.leftAnklePivot = leftAnklePivot;
  rig.rightAnklePivot = rightAnklePivot;

  if (role === 'eron') {
    addScaledMesh(rig.torsoPivot, geos.cyl10, tunicMat, 0.46, 0.52, 0.42, 0, -0.22, 0);
  }
  for (const { hip, knee, ankle } of [
    { hip: rig.leftLegPivot, knee: leftKneePivot, ankle: leftAnklePivot },
    { hip: rig.rightLegPivot, knee: rightKneePivot, ankle: rightAnklePivot },
  ]) {
    addScaledMesh(hip, geos.sphere12, accentMat, 0.12, 0.12, 0.12, 0, 0, 0);
    addScaledMesh(hip, geos.thigh, accentMat, 0.88, 0.92, 0.9, 0, 0, 0);
    addScaledMesh(knee, geos.sphereLow, darkBootMat, 0.11, 0.11, 0.11, 0, 0, 0);
    addScaledMesh(knee, geos.calf, darkBootMat, 0.94, 0.92, 0.96, 0, 0, 0.004);
    addScaledMesh(ankle, geos.boot, darkBootMat, 0.9, 0.88, 0.9, 0, 0.006, 0);
  }

  // Anatomical Torso + Belt + Draped Role Vestments
  rig.torsoPivot.position.set(0, 0.48, 0);
  addScaledMesh(rig.torsoPivot, geos.pelvis, accentMat, torsoScaleX * 1.05, 0.95, 1.02, 0, 0.01, 0);
  addScaledMesh(rig.torsoPivot, geos.torsoNpc, tunicMat, torsoScaleX, 1.0, 1.0, 0, 0, 0);
  addScaledMesh(rig.torsoPivot, geos.torusThin, accentMat, 0.33 * torsoScaleX, 0.24, 0.4, 0, 0.055, 0, Math.PI * 0.5, 0, 0);

  if (role === 'borin') {
    // Forging leather apron draped down front & crossed shoulder straps
    addScaledMesh(rig.torsoPivot, geos.coattailDrape, accentMat, 1.25, 1.05, 0.8, 0, 0.26, 0.09, -0.08, Math.PI, 0);
  } else if (role === 'lyra') {
    const cloakMat = makeStdMat(mats, rig.tintables, 0x15803d, 0.8, 0.05, { bumpMap: bumpTex ?? null, bumpScale: 0.025 });
    cloakMat.side = THREE.DoubleSide;
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.42, -0.13);
    addScaledMesh(tailPivot, geos.capeDrape, cloakMat, 0.92, 0.92, 0.9, 0, 0, 0, 0.12, 0, 0);
    rig.torsoPivot.add(tailPivot);
    rig.tailPivot = tailPivot;
    addScaledMesh(rig.torsoPivot, geos.cyl10, accentMat, 0.1, 0.32, 0.1, -0.14, 0.32, -0.16, 0, 0, -0.22);
  } else if (role === 'explorer') {
    addScaledMesh(rig.torsoPivot, geos.chamferBar, accentMat, 0.3, 0.34, 0.18, 0, 0.26, -0.17);
  } else if (role === 'eron') {
    addScaledMesh(rig.torsoPivot, geos.scarfDrape, accentMat, 0.95, 1.05, 0.9, 0, 0.44, 0.11, -0.06, Math.PI, 0);
  }

  // Articulated Sculpted Neck + Contoured Head + Expressive Face + Sleek Stranded Hair
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.45, 0);
  rig.torsoPivot.remove(rig.headPivot);
  rig.torsoPivot.add(neckPivot);
  addScaledMesh(neckPivot, geos.neck, skinMat, 0.98, 1.02, 0.98, 0, -0.01, 0);
  neckPivot.add(rig.headPivot);
  rig.neckPivot = neckPivot;

  rig.headPivot.position.set(0, 0.19, 0);
  const headR = 0.22;
  addScaledMesh(rig.headPivot, geos.headAnime, skinMat, 0.94, 0.94, 0.92, 0, 0.01, 0);
  addScaledMesh(rig.headPivot, geos.thigh, skinShadeMat, 0.24, 0.24, 0.32, 0, -0.032, headR * 0.9, -0.42, 0, 0);
  addAnimeEyes(rig.headPivot, mats, rig.tintables, eyeColor, headR, -0.01, 0.078, rig, false);

  const hairBackPivot = new THREE.Group();
  hairBackPivot.position.set(0, headR * 0.45, -headR * 0.88);
  rig.headPivot.add(hairBackPivot);
  rig.hairBackPivot = hairBackPivot;
  addSleekStrandedHair(rig.headPivot, hairMat, hairShadeMat, headR, hairHiMat, hairBackPivot, role === 'lyra' || role === 'villager_b');

  if (role === 'lyra') {
    addScaledMesh(rig.headPivot, geos.torusThin, accentMat, 0.3, 0.3, 0.2, 0, 0.18, 0.02, Math.PI * 0.5, 0, 0);
    addScaledMesh(rig.torsoPivot, geos.torusThin, tunicMat, 0.34, 0.28, 0.34, 0, 0.44, 0, Math.PI * 0.5, 0, 0);
  } else if (role === 'borin') {
    addScaledMesh(rig.headPivot, geos.hairLock, hairMat, 1.65, 1.1, 1.35, 0, -0.06, 0.16, 0.18, 0, 0);
    addScaledMesh(rig.headPivot, geos.hairLock, hairMat, 0.95, 0.55, 0.8, -0.05, -0.05, 0.19, 0.35, -0.4, 0.9);
    addScaledMesh(rig.headPivot, geos.hairLock, hairMat, 0.95, 0.55, 0.8, 0.05, -0.05, 0.19, 0.35, 0.4, -0.9);
    addScaledMesh(rig.headPivot, geos.torusThin, tunicMat, 0.44, 0.44, 0.24, 0, 0.12, 0, Math.PI * 0.5, 0, 0);
    addScaledMesh(rig.torsoPivot, geos.torusThin, accentMat, 0.26, 0.38, 0.2, -0.1, 0.24, 0, 0, 0.2, 0.22);
    addScaledMesh(rig.torsoPivot, geos.torusThin, accentMat, 0.26, 0.38, 0.2, 0.1, 0.24, 0, 0, -0.2, -0.22);
  } else if (role === 'eron') {
    const arcaneGoldMat = makeStdMat(mats, rig.tintables, 0xfbbf24, 0.22, 0.88, { clearcoat: 0.65 });
    const arcaneGemMat = makeStdMat(mats, rig.tintables, 0x38bdf8, 0.14, 0.25, { emissive: 0x0ea5e9, emissiveIntensity: 0.9, tintable: false });
    addScaledMesh(rig.headPivot, geos.hairLockLong, hairMat, 1.3, 0.9, 1.15, 0, -0.06, 0.16, 0.14, 0, 0);
    addScaledMesh(rig.headPivot, geos.cyl10, tunicMat, 0.66, 0.038, 0.66, 0, 0.2, 0);
    addScaledMesh(rig.headPivot, geos.torusThin, arcaneGoldMat, 0.64, 0.64, 0.22, 0, 0.205, 0, Math.PI * 0.5, 0, 0);
    addScaledMesh(rig.headPivot, geos.cyl10, accentMat, 0.41, 0.055, 0.41, 0, 0.24, 0);
    addScaledMesh(rig.headPivot, geos.octa, arcaneGemMat, 0.045, 0.06, 0.03, 0, 0.245, 0.21);
    addScaledMesh(rig.headPivot, geos.cone8, tunicMat, 0.36, 0.42, 0.36, 0, 0.43, -0.02, -0.15, 0, 0);
    addScaledMesh(rig.headPivot, geos.cone8, tunicMat, 0.16, 0.22, 0.16, 0, 0.62, -0.1, -0.62, 0, 0);
    addScaledMesh(rig.headPivot, geos.octa, arcaneGemMat, 0.035, 0.035, 0.035, 0, 0.69, -0.19);
  } else if (role === 'farmer') {
    const strawMat = makeStdMat(mats, rig.tintables, 0xeab308, 0.88, 0.02);
    const ribbonMat = makeStdMat(mats, rig.tintables, 0xb91c1c, 0.8, 0.05);
    addScaledMesh(rig.headPivot, geos.cyl10, strawMat, 0.72, 0.04, 0.72, 0, 0.18, 0);
    addScaledMesh(rig.headPivot, geos.cyl10, ribbonMat, 0.41, 0.05, 0.41, 0, 0.22, 0);
    addScaledMesh(rig.headPivot, geos.armorDome, strawMat, 0.38, 0.22, 0.38, 0, 0.18, 0);
  } else if (role === 'explorer') {
    addScaledMesh(rig.headPivot, geos.cyl10, accentMat, 0.6, 0.04, 0.6, 0, 0.18, 0);
    addScaledMesh(rig.headPivot, geos.armorDome, accentMat, 0.36, 0.2, 0.36, 0, 0.18, 0);
  }

  // Articulated Arms: Shoulder Sphere -> Upper Sleeve -> Elbow Ball -> Forearm Cuff -> Articulated Hand
  rig.leftArmPivot.position.set(-(0.21 * torsoScaleX + 0.04), 0.38, 0);
  rig.rightArmPivot.position.set(0.21 * torsoScaleX + 0.04, 0.38, 0);
  const leftElbowPivot = new THREE.Group();
  const rightElbowPivot = new THREE.Group();
  leftElbowPivot.position.set(0, -0.15, 0);
  rightElbowPivot.position.set(0, -0.15, 0);
  rig.leftArmPivot.add(leftElbowPivot);
  rig.rightArmPivot.add(rightElbowPivot);
  rig.leftElbowPivot = leftElbowPivot;
  rig.rightElbowPivot = rightElbowPivot;

  for (const { arm, elbow, side } of [
    { arm: rig.leftArmPivot, elbow: leftElbowPivot, side: -1 },
    { arm: rig.rightArmPivot, elbow: rightElbowPivot, side: 1 },
  ]) {
    addScaledMesh(arm, geos.sphere12, tunicMat, 0.11, 0.105, 0.11, 0, -0.01, 0);
    addScaledMesh(arm, geos.upperArm, tunicMat, 0.9, 0.82, 0.9, 0, 0, 0);
    addScaledMesh(elbow, geos.sphereLow, tunicMat, 0.092, 0.092, 0.092, 0, 0, 0);
    addScaledMesh(elbow, geos.forearm, tunicMat, 0.92, 0.78, 0.92, 0, 0, 0);
    addScaledMesh(elbow, geos.torusThin, accentMat, 0.105, 0.105, 0.14, 0, -0.1, 0, Math.PI * 0.5, 0, 0);
    addScaledMesh(elbow, geos.sphereLow, skinMat, 0.078, 0.072, 0.068, 0, -0.145, 0);
    for (const fx of [-0.02, -0.006, 0.008, 0.022]) {
      addScaledMesh(elbow, geos.upperArm, skinShadeMat, 0.15, 0.2, 0.15, fx, -0.168, 0.012, 0.44, 0, 0);
    }
    addScaledMesh(elbow, geos.upperArm, skinMat, 0.2, 0.19, 0.2, -side * 0.038, -0.15, 0.022, 0.35, 0, -side * 0.3);
  }

  // Signature held props for main NPCs!
  if (role === 'lyra') {
    const bow = buildWeapon3DModel('wpn_arco_jade', 'Arco', bumpTex ?? undefined, 'held_left');
    rig.attachedWeapons.push(bow);
    const sock = new THREE.Group();
    sock.position.set(0, -0.12, 0.11);
    sock.rotation.set(0.08, Math.PI * 0.5, 0);
    sock.scale.setScalar(0.42);
    sock.add(bow.root);
    leftElbowPivot.add(sock);
  } else if (role === 'borin') {
    const handleMat = makeStdMat(mats, rig.tintables, 0x78350f, 0.85, 0.05);
    const ironMat = makeStdMat(mats, rig.tintables, 0x94a3b8, 0.35, 0.82);
    const hGrp = new THREE.Group();
    hGrp.position.set(0, -0.14, 0.06);
    hGrp.rotation.x = Math.PI * 0.36;
    addScaledMesh(hGrp, geos.cyl8, handleMat, 0.05, 0.46, 0.05, 0, 0.18, 0);
    addScaledMesh(hGrp, geos.chamferBar, ironMat, 0.2, 0.18, 0.3, 0, 0.44, 0);
    rightElbowPivot.add(hGrp);
  } else if (role === 'eron') {
    const tome = buildWeapon3DModel('wpn_grimorio_runas', 'Grimório', bumpTex ?? undefined, 'held_right');
    rig.attachedWeapons.push(tome);
    const sock = new THREE.Group();
    sock.position.set(0, -0.11, 0.11);
    sock.rotation.set(0.35, 0, 0);
    sock.scale.setScalar(0.45);
    sock.add(tome.root);
    rightElbowPivot.add(sock);
  }

  applyStylizedAnimeOutlines(rig.root, mats, { thickness: 0.01, color: 0x1b1e32, minSize: 0.095 });
  return rig;
}

// ---------------------------------------------------------------------------
// 4. ANIMAL 3D RIGS (COW & CHICKEN)
// ---------------------------------------------------------------------------

export function buildAnimal3DRig(kind: AnimalKind3D): Character3DRig {
  const isCow = kind === 'cow';
  const { rig, mats } = createBaseRig('animal', `animal_${kind}`, isCow ? 1.05 : 0.62);
  const geos = getGeos();

  if (isCow) {
    const whiteMat = makeStdMat(mats, rig.tintables, 0xf8fafc, 0.82, 0.02);
    const spotMat = makeStdMat(mats, rig.tintables, 0x451a03, 0.85, 0.02);
    const snoutMat = makeStdMat(mats, rig.tintables, 0xfda4af, 0.72, 0.02);
    const hornMat = makeStdMat(mats, rig.tintables, 0xfef08a, 0.55, 0.1);
    const eyeMat = makeStdMat(mats, rig.tintables, 0x090d16, 0.2, 0, { tintable: false });

    rig.torsoPivot.position.set(0, 0.5, 0);
    addScaledMesh(rig.torsoPivot, geos.quadrupedBody, whiteMat, 1.15, 0.92, 0.98, 0, 0.1, 0);
    addScaledMesh(rig.torsoPivot, geos.sphere12, spotMat, 0.54, 0.3, 0.38, -0.02, 0.14, -0.1);
    addScaledMesh(rig.torsoPivot, geos.sphere12, spotMat, 0.52, 0.26, 0.28, 0.02, 0.06, 0.2);

    rig.headPivot.position.set(0, 0.22, 0.52);
    addScaledMesh(rig.headPivot, geos.headAnime, whiteMat, 0.78, 0.74, 0.78, 0, 0, 0);
    addScaledMesh(rig.headPivot, geos.sphere12, snoutMat, 0.28, 0.16, 0.16, 0, -0.07, 0.18);
    addScaledMesh(rig.headPivot, geos.armorDome, whiteMat, 0.1, 0.07, 0.05, -0.18, 0.06, 0.02, 0, 0, 0.5);
    addScaledMesh(rig.headPivot, geos.armorDome, whiteMat, 0.1, 0.07, 0.05, 0.18, 0.06, 0.02, 0, 0, -0.5);
    addScaledMesh(rig.headPivot, geos.hairLock, hornMat, 0.65, 0.7, 0.65, -0.14, 0.13, 0.02, -2.5, 0, 0.55);
    addScaledMesh(rig.headPivot, geos.hairLock, hornMat, 0.65, 0.7, 0.65, 0.14, 0.13, 0.02, -2.5, 0, -0.55);
    addScaledMesh(rig.headPivot, geos.sphereLow, eyeMat, 0.055, 0.055, 0.04, -0.11, 0.05, 0.15);
    addScaledMesh(rig.headPivot, geos.sphereLow, eyeMat, 0.055, 0.055, 0.04, 0.11, 0.05, 0.15);

    rig.leftLegPivot.position.set(-0.18, 0.44, 0.3);
    rig.rightLegPivot.position.set(0.18, 0.44, 0.3);
    rig.rearLeftLegPivot = new THREE.Group();
    rig.rearRightLegPivot = new THREE.Group();
    rig.rearLeftLegPivot.position.set(-0.18, 0.44, -0.3);
    rig.rearRightLegPivot.position.set(0.18, 0.44, -0.3);
    rig.bodyPivot.add(rig.rearLeftLegPivot, rig.rearRightLegPivot);

    for (const l of [rig.leftLegPivot, rig.rightLegPivot, rig.rearLeftLegPivot, rig.rearRightLegPivot]) {
      addScaledMesh(l, geos.sphereLow, whiteMat, 0.12, 0.12, 0.12, 0, 0, 0);
      addScaledMesh(l, geos.thigh, whiteMat, 0.72, 1.48, 0.72, 0, -0.02, 0);
      addScaledMesh(l, geos.cyl8, spotMat, 0.11, 0.08, 0.12, 0, -0.4, 0.01);
    }

    const tail = new THREE.Group();
    tail.position.set(0, 0.2, -0.44);
    addScaledMesh(tail, geos.hairLock, spotMat, 0.45, 1.35, 0.45, 0, 0, 0, -0.25, 0, 0);
    rig.torsoPivot.add(tail);
    rig.tailPivot = tail;
  } else {
    // Chicken
    const featherMat = makeStdMat(mats, rig.tintables, 0xfffbeb, 0.8, 0.02);
    const combMat = makeStdMat(mats, rig.tintables, 0xef4444, 0.65, 0.05);
    const beakMat = makeStdMat(mats, rig.tintables, 0xf59e0b, 0.55, 0.1);
    const eyeMat = makeStdMat(mats, rig.tintables, 0x090d16, 0.2, 0, { tintable: false });
    featherMat.side = THREE.DoubleSide;

    rig.torsoPivot.position.set(0, 0.22, 0);
    addScaledMesh(rig.torsoPivot, geos.quadrupedBody, featherMat, 0.68, 0.58, 0.44, 0, 0.08, 0);
    addScaledMesh(rig.torsoPivot, geos.armorDome, featherMat, 0.1, 0.14, 0.24, -0.15, 0.08, -0.02, 0.1, -0.18, 0.3);
    addScaledMesh(rig.torsoPivot, geos.armorDome, featherMat, 0.1, 0.14, 0.24, 0.15, 0.08, -0.02, 0.1, 0.18, -0.3);
    addScaledMesh(rig.torsoPivot, geos.hairLock, featherMat, 0.9, 0.75, 0.9, 0, 0.16, -0.2, -0.6, Math.PI, 0);

    rig.headPivot.position.set(0, 0.22, 0.16);
    addScaledMesh(rig.headPivot, geos.sphere12, featherMat, 0.2, 0.2, 0.2, 0, 0, 0);
    addScaledMesh(rig.headPivot, geos.sphereLow, combMat, 0.045, 0.085, 0.11, 0, 0.11, 0);
    addScaledMesh(rig.headPivot, geos.cone8, beakMat, 0.07, 0.11, 0.07, 0, -0.02, 0.13, Math.PI * 0.5, 0, 0);
    addScaledMesh(rig.headPivot, geos.sphereLow, eyeMat, 0.032, 0.032, 0.025, -0.07, 0.03, 0.088);
    addScaledMesh(rig.headPivot, geos.sphereLow, eyeMat, 0.032, 0.032, 0.025, 0.07, 0.03, 0.088);

    rig.leftLegPivot.position.set(-0.06, 0.18, 0);
    rig.rightLegPivot.position.set(0.06, 0.18, 0);
    for (const l of [rig.leftLegPivot, rig.rightLegPivot]) {
      addScaledMesh(l, geos.cyl8, beakMat, 0.035, 0.18, 0.035, 0, -0.09, 0);
      addScaledMesh(l, geos.armorDome, beakMat, 0.06, 0.03, 0.08, 0, -0.17, 0.02);
    }
  }

  return rig;
}

// ---------------------------------------------------------------------------
// 5. MONSTER 3D RIGS (9 DISTINCT TYPES)
// ---------------------------------------------------------------------------

function attachCaveiraSkeletonOverlay(
  rig: Character3DRig,
  mats: THREE.Material[],
  scaleFactor = 1.0
): void {
  const geos = getGeos();
  const boneMat = makeStdMat(mats, rig.tintables, 0xf1f5f9, 0.48, 0.14, {
    emissive: 0x3b0d14,
    emissiveIntensity: 0.25,
  });
  const socketMat = makeStdMat(mats, rig.tintables, 0x090d16, 0.85, 0.05, { tintable: false });
  const bloodEyeMat = makeStdMat(mats, rig.tintables, 0xff1e42, 0.15, 0.1, {
    emissive: 0xdc2626,
    emissiveIntensity: 1.85,
    tintable: false,
  });

  // Sculpted Bone Skull Mask + Sunken Orbital Sockets + Crimson Blood Moon Eyes + Fangs
  const s = scaleFactor;
  addScaledMesh(rig.headPivot, geos.headStand, boneMat, 0.92 * s, 0.9 * s, 0.95 * s, 0, 0.02 * s, 0.03 * s);
  addScaledMesh(rig.headPivot, geos.sphereLow, boneMat, 0.22 * s, 0.11 * s, 0.16 * s, 0, -0.11 * s, 0.11 * s);
  addScaledMesh(rig.headPivot, geos.sphereLow, socketMat, 0.082 * s, 0.075 * s, 0.04 * s, -0.075 * s, 0.02 * s, 0.18 * s);
  addScaledMesh(rig.headPivot, geos.sphereLow, socketMat, 0.082 * s, 0.075 * s, 0.04 * s, 0.075 * s, 0.02 * s, 0.18 * s);
  addScaledMesh(rig.headPivot, geos.sphereLow, bloodEyeMat, 0.048 * s, 0.044 * s, 0.048 * s, -0.075 * s, 0.02 * s, 0.195 * s);
  addScaledMesh(rig.headPivot, geos.sphereLow, bloodEyeMat, 0.048 * s, 0.044 * s, 0.048 * s, 0.075 * s, 0.02 * s, 0.195 * s);
  for (const tx of [-0.07, -0.024, 0.024, 0.07]) {
    addScaledMesh(rig.headPivot, geos.cone6, boneMat, 0.032 * s, 0.055 * s, 0.032 * s, tx * s, -0.095 * s, 0.185 * s, Math.PI, 0, 0);
  }
  // Curved ribcage bone rings + bone shoulder horns + Blood Moon curse halo
  for (const ry of [0.16, 0.26, 0.36]) {
    addScaledMesh(rig.torsoPivot, geos.torusThin, boneMat, 0.38 * s, 0.27 * s, 0.38 * s, 0, ry * s, 0.01 * s, Math.PI * 0.5, 0, 0);
  }
  addScaledMesh(rig.torsoPivot, geos.hairLock, boneMat, 0.9 * s, 0.95 * s, 0.9 * s, -0.22 * s, 0.4 * s, 0, -2.5, 0, 0.5);
  addScaledMesh(rig.torsoPivot, geos.hairLock, boneMat, 0.9 * s, 0.95 * s, 0.9 * s, 0.22 * s, 0.4 * s, 0, -2.5, 0, -0.5);
  addScaledMesh(rig.torsoPivot, geos.torusThin, bloodEyeMat, 0.65 * s, 0.65 * s, 0.18 * s, 0, 0.45 * s, -0.22 * s);
}

export function buildMonster3DRig(
  kind: MonsterKind3D,
  bumpTex?: THREE.Texture | null,
  isSkullVariant = false
): Character3DRig {
  const geos = getGeos();

  if (kind === 'slime') {
    const { rig, mats } = createBaseRig('monster', `monster_slime${isSkullVariant ? '_skull' : ''}`, 0.95);
    const outerMat = makeStdMat(mats, rig.tintables, isSkullVariant ? 0x7f1d1d : 0x9333ea, 0.16, 0.08, {
      emissive: isSkullVariant ? 0x991b1b : 0x6b21a8,
      emissiveIntensity: isSkullVariant ? 0.55 : 0.32,
      transparent: true,
      opacity: 0.84,
    });
    const coreMat = makeStdMat(mats, rig.tintables, isSkullVariant ? 0xf8fafc : 0xf43f5e, 0.22, 0.16, {
      emissive: isSkullVariant ? 0xdc2626 : 0xe11d48,
      emissiveIntensity: 0.85,
    });
    const eyeMat = makeStdMat(mats, rig.tintables, isSkullVariant ? 0xff1e42 : 0xfef08a, 0.18, 0, {
      emissive: isSkullVariant ? 0xef4444 : 0xfacc15,
      emissiveIntensity: 1.05,
      tintable: false,
    });

    rig.torsoPivot.position.set(0, 0.02, 0);
    addScaledMesh(rig.torsoPivot, geos.slimeBody, outerMat, 1.04, 1.02, 1.02, 0, 0.34, 0);
    addScaledMesh(rig.torsoPivot, geos.octa, coreMat, 0.34, 0.34, 0.34, 0, 0.35, 0.04);
    addScaledMesh(rig.torsoPivot, geos.sphereLow, coreMat, 0.13, 0.13, 0.13, -0.18, 0.5, -0.08);
    addScaledMesh(rig.torsoPivot, geos.sphereLow, coreMat, 0.1, 0.1, 0.1, 0.2, 0.24, -0.12);
    addScaledMesh(rig.torsoPivot, geos.sphere12, eyeMat, 0.092, 0.11, 0.065, -0.15, 0.4, 0.41, 0, -0.22, -0.18);
    addScaledMesh(rig.torsoPivot, geos.sphere12, eyeMat, 0.092, 0.11, 0.065, 0.15, 0.4, 0.41, 0, 0.22, 0.18);
    addScaledMesh(rig.torsoPivot, geos.sphereLow, outerMat, 0.22, 0.15, 0.22, -0.44, 0.09, 0.15);
    addScaledMesh(rig.torsoPivot, geos.sphereLow, outerMat, 0.18, 0.13, 0.18, 0.41, 0.07, -0.12);
    if (isSkullVariant) {
      addScaledMesh(rig.torsoPivot, geos.headStand, coreMat, 0.85, 0.82, 0.85, 0, 0.36, 0.04);
      addScaledMesh(rig.torsoPivot, geos.torusThin, eyeMat, 0.85, 0.85, 0.2, 0, 0.45, 0, Math.PI * 0.5, 0, 0);
    }
    return rig;
  }

  if (kind === 'wolf') {
    const { rig, mats } = createBaseRig('monster', `monster_wolf${isSkullVariant ? '_skull' : ''}`, 1.15);
    const furMat = makeStdMat(mats, rig.tintables, 0x475569, 0.84, 0.06);
    const maneMat = makeStdMat(mats, rig.tintables, 0x1e293b, 0.86, 0.08);
    const bellyMat = makeStdMat(mats, rig.tintables, 0x94a3b8, 0.82, 0.04);
    const fangMat = makeStdMat(mats, rig.tintables, 0xf8fafc, 0.4, 0.1, { tintable: false });
    const eyeMat = makeStdMat(mats, rig.tintables, 0xf59e0b, 0.2, 0, {
      emissive: 0xf59e0b,
      emissiveIntensity: 1.0,
      tintable: false,
    });

    rig.torsoPivot.position.set(0, 0.46, 0);
    addScaledMesh(rig.torsoPivot, geos.quadrupedBody, furMat, 0.96, 0.84, 1.02, 0, 0.08, 0);
    addScaledMesh(rig.torsoPivot, geos.quadrupedBody, bellyMat, 0.72, 0.38, 0.84, 0, -0.05, 0);
    addScaledMesh(rig.torsoPivot, geos.sphere12, maneMat, 0.52, 0.46, 0.48, 0, 0.15, 0.28);
    addScaledMesh(rig.torsoPivot, geos.hairLock, maneMat, 1.1, 1.0, 1.0, 0, 0.36, 0.14, 0.65, Math.PI, 0);
    addScaledMesh(rig.torsoPivot, geos.hairLock, maneMat, 0.95, 0.9, 0.9, 0, 0.3, -0.06, 0.75, Math.PI, 0);

    rig.headPivot.position.set(0, 0.26, 0.54);
    addScaledMesh(rig.headPivot, geos.headStand, furMat, 0.78, 0.7, 0.82, 0, 0, 0);
    addScaledMesh(rig.headPivot, geos.thigh, furMat, 1.0, 0.9, 1.0, 0, -0.03, 0.12, -Math.PI * 0.46, 0, 0);
    addScaledMesh(rig.headPivot, geos.hairLock, bellyMat, 0.65, 0.65, 0.65, -0.15, -0.04, 0.04, -0.4, -0.8, 0.45);
    addScaledMesh(rig.headPivot, geos.hairLock, bellyMat, 0.65, 0.65, 0.65, 0.15, -0.04, 0.04, -0.4, 0.8, -0.45);
    addScaledMesh(rig.headPivot, geos.sphereLow, maneMat, 0.07, 0.05, 0.06, 0, 0.01, 0.36);
    addScaledMesh(rig.headPivot, geos.cone6, fangMat, 0.038, 0.085, 0.038, -0.055, -0.1, 0.31, Math.PI, 0, 0);
    addScaledMesh(rig.headPivot, geos.cone6, fangMat, 0.038, 0.085, 0.038, 0.055, -0.1, 0.31, Math.PI, 0, 0);
    addScaledMesh(rig.headPivot, geos.hairLock, maneMat, 0.75, 0.75, 0.75, -0.11, 0.16, -0.02, -2.6, 0, 0.28);
    addScaledMesh(rig.headPivot, geos.hairLock, maneMat, 0.75, 0.75, 0.75, 0.11, 0.16, -0.02, -2.6, 0, -0.28);
    addScaledMesh(rig.headPivot, geos.sphereLow, eyeMat, 0.065, 0.044, 0.042, -0.1, 0.05, 0.15, 0, -0.22, -0.24);
    addScaledMesh(rig.headPivot, geos.sphereLow, eyeMat, 0.065, 0.044, 0.042, 0.1, 0.05, 0.15, 0, 0.22, 0.24);

    rig.leftLegPivot.position.set(-0.16, 0.42, 0.3);
    rig.rightLegPivot.position.set(0.16, 0.42, 0.3);
    rig.rearLeftLegPivot = new THREE.Group();
    rig.rearRightLegPivot = new THREE.Group();
    rig.rearLeftLegPivot.position.set(-0.16, 0.42, -0.32);
    rig.rearRightLegPivot.position.set(0.16, 0.42, -0.32);
    rig.bodyPivot.add(rig.rearLeftLegPivot, rig.rearRightLegPivot);
    for (const l of [rig.leftLegPivot, rig.rightLegPivot, rig.rearLeftLegPivot, rig.rearRightLegPivot]) {
      addScaledMesh(l, geos.sphereLow, furMat, 0.12, 0.12, 0.12, 0, 0, 0);
      addScaledMesh(l, geos.thigh, furMat, 0.72, 1.52, 0.72, 0, -0.02, 0);
      addScaledMesh(l, geos.armorDome, maneMat, 0.11, 0.06, 0.14, 0, -0.38, 0.03);
      for (const cx of [-0.032, 0, 0.032]) {
        addScaledMesh(l, geos.cone6, fangMat, 0.022, 0.055, 0.022, cx, -0.39, 0.09, Math.PI * 0.45, 0, 0);
      }
    }

    const tail = new THREE.Group();
    tail.position.set(0, 0.16, -0.44);
    addScaledMesh(tail, geos.hairLock, maneMat, 1.15, 1.65, 1.15, 0, 0.04, -0.04, 1.1, Math.PI, 0);
    addScaledMesh(tail, geos.hairLock, bellyMat, 0.85, 1.25, 0.85, 0, 0.02, -0.08, 1.05, Math.PI, 0);
    rig.torsoPivot.add(tail);
    rig.tailPivot = tail;
    if (isSkullVariant) attachCaveiraSkeletonOverlay(rig, mats, 0.92);
    return rig;
  }

  if (kind === 'goblin' || kind === 'goblin_archer') {
    const isArcher = kind === 'goblin_archer';
    const { rig, mats } = createBaseRig('monster', `monster_${kind}${isSkullVariant ? '_skull' : ''}`, 1.38);
    const skinMat = makeStdMat(mats, rig.tintables, 0x7ea340, 0.72, 0.04);
    const scarfMat = makeStdMat(mats, rig.tintables, 0xdc2626, 0.78, 0.05);
    const armorMat = makeStdMat(mats, rig.tintables, 0x78350f, 0.75, 0.18);
    const beltMat = makeStdMat(mats, rig.tintables, 0xd97706, 0.4, 0.7);
    const steelMat = makeStdMat(mats, rig.tintables, 0xe2e8f0, 0.25, 0.88);
    const fangMat = makeStdMat(mats, rig.tintables, 0xf8fafc, 0.4, 0.1, { tintable: false });
    const eyeMat = makeStdMat(mats, rig.tintables, 0xef4444, 0.2, 0, {
      emissive: 0xdc2626,
      emissiveIntensity: 0.95,
      tintable: false,
    });
    scarfMat.side = THREE.DoubleSide;
    armorMat.side = THREE.DoubleSide;

    rig.leftLegPivot.position.set(-0.1, 0.4, 0);
    rig.rightLegPivot.position.set(0.1, 0.4, 0);
    for (const leg of [rig.leftLegPivot, rig.rightLegPivot]) {
      addScaledMesh(leg, geos.sphereLow, skinMat, 0.11, 0.11, 0.11, 0, 0, 0);
      addScaledMesh(leg, geos.thigh, skinMat, 0.78, 0.74, 0.78, 0, 0, 0);
      addScaledMesh(leg, geos.calf, armorMat, 0.86, 0.82, 0.88, 0, -0.17, 0);
      addScaledMesh(leg, geos.boot, armorMat, 0.82, 0.75, 0.82, 0, -0.34, 0);
    }

    rig.torsoPivot.position.set(0, 0.4, 0);
    addScaledMesh(rig.torsoPivot, geos.pelvis, armorMat, 0.98, 0.9, 0.95, 0, 0, 0);
    addScaledMesh(rig.torsoPivot, geos.torsoNpc, armorMat, 0.92, 0.86, 0.95, 0, 0, 0);
    addScaledMesh(rig.torsoPivot, geos.torusThin, beltMat, 0.34, 0.24, 0.38, 0, 0.04, 0, Math.PI * 0.5, 0, 0);
    addScaledMesh(rig.torsoPivot, geos.torusThin, beltMat, 0.32, 0.34, 0.22, 0, 0.22, 0, 0.18, 0.2, 0.52);
    addScaledMesh(rig.torsoPivot, geos.sphereLow, armorMat, 0.1, 0.1, 0.08, 0.18, 0.03, 0.05);
    addScaledMesh(rig.torsoPivot, geos.coattailDrape, armorMat, 1.0, 0.65, 0.8, 0, 0.04, 0.06, -0.1, Math.PI, 0);
    addScaledMesh(rig.torsoPivot, geos.torusThin, scarfMat, 0.36, 0.3, 0.36, 0, 0.38, 0, Math.PI * 0.5, 0, 0);
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.36, -0.12);
    addScaledMesh(tailPivot, geos.scarfDrape, scarfMat, 0.88, 0.82, 0.88, 0.03, 0, -0.02, 0.3, 0, 0.16);
    rig.torsoPivot.add(tailPivot);
    rig.tailPivot = tailPivot;

    if (isArcher) {
      addScaledMesh(rig.torsoPivot, geos.cyl10, armorMat, 0.11, 0.34, 0.11, -0.12, 0.28, -0.15, 0, 0, -0.25);
      addScaledMesh(rig.torsoPivot, geos.cone6, steelMat, 0.06, 0.1, 0.06, -0.16, 0.46, -0.15, 0, 0, -0.25);
    }

    rig.headPivot.position.set(0, 0.54, 0);
    addScaledMesh(rig.headPivot, geos.headAnime, skinMat, 0.94, 0.82, 0.92, 0, 0, 0);
    addScaledMesh(rig.headPivot, geos.thigh, skinMat, 0.44, 0.42, 0.44, 0, -0.03, 0.18, -Math.PI * 0.42, 0, 0);
    addScaledMesh(rig.headPivot, geos.cone6, fangMat, 0.035, 0.06, 0.035, -0.06, -0.1, 0.19, 0, 0, 0);
    addScaledMesh(rig.headPivot, geos.cone6, fangMat, 0.035, 0.06, 0.035, 0.06, -0.1, 0.19, 0, 0, 0);
    addScaledMesh(rig.headPivot, geos.hairLock, skinMat, 0.95, 1.05, 0.85, -0.2, 0.03, -0.02, -0.2, 0, 1.32);
    addScaledMesh(rig.headPivot, geos.hairLock, skinMat, 0.95, 1.05, 0.85, 0.2, 0.03, -0.02, -0.2, 0, -1.32);
    addScaledMesh(rig.headPivot, geos.sphereLow, eyeMat, 0.07, 0.05, 0.045, -0.09, 0.01, 0.175, 0, -0.2, -0.24);
    addScaledMesh(rig.headPivot, geos.sphereLow, eyeMat, 0.07, 0.05, 0.045, 0.09, 0.01, 0.175, 0, 0.2, 0.24);

    rig.leftArmPivot.position.set(-0.22, 0.33, 0);
    rig.rightArmPivot.position.set(0.22, 0.33, 0);
    for (const arm of [rig.leftArmPivot, rig.rightArmPivot]) {
      addScaledMesh(arm, geos.sphereLow, skinMat, 0.1, 0.1, 0.1, 0, 0, 0);
      addScaledMesh(arm, geos.upperArm, skinMat, 0.82, 1.15, 0.82, 0, 0, 0);
      addScaledMesh(arm, geos.torusThin, armorMat, 0.11, 0.11, 0.16, 0, -0.19, 0, Math.PI * 0.5, 0, 0);
      addScaledMesh(arm, geos.sphereLow, skinMat, 0.07, 0.065, 0.065, 0, -0.25, 0);
      for (const fx of [-0.018, 0, 0.018]) {
        addScaledMesh(arm, geos.cone6, fangMat, 0.018, 0.045, 0.018, fx, -0.275, 0.025, Math.PI * 0.75, 0, 0);
      }
    }

    if (isArcher) {
      const bow = buildWeapon3DModel('wpn_arco_hunter', 'Arco', bumpTex ?? undefined, 'held_right');
      rig.attachedWeapons.push(bow);
      const sock = new THREE.Group();
      sock.position.set(0, -0.26, 0.05);
      sock.rotation.set(0.1, Math.PI * 0.5, 0);
      sock.scale.setScalar(0.58);
      sock.add(bow.root);
      rig.leftArmPivot.add(sock);
    } else {
      for (const arm of [rig.leftArmPivot, rig.rightArmPivot]) {
        const dag = new THREE.Group();
        dag.position.set(0, -0.26, 0.05);
        dag.rotation.x = Math.PI * 0.48;
        addScaledMesh(dag, geos.cyl8, armorMat, 0.04, 0.12, 0.04, 0, 0.04, 0);
        addScaledMesh(dag, geos.cone6, steelMat, 0.075, 0.34, 0.04, 0, 0.24, 0);
        arm.add(dag);
      }
    }
    if (isSkullVariant) attachCaveiraSkeletonOverlay(rig, mats, 1.0);
    return rig;
  }

  if (kind === 'training_dummy') {
    const { rig, mats } = createBaseRig('monster', 'monster_training_dummy', 1.48);
    const woodMat = makeStdMat(mats, rig.tintables, 0x78350f, 0.86, 0.04);
    const strawMat = makeStdMat(mats, rig.tintables, 0xeab308, 0.9, 0.02);
    const sashMat = makeStdMat(mats, rig.tintables, 0xdc2626, 0.78, 0.04);
    const targetMat = makeStdMat(mats, rig.tintables, 0xef4444, 0.65, 0.05);

    rig.torsoPivot.position.set(0, 0.22, 0);
    addScaledMesh(rig.bodyPivot, geos.chamferBar, woodMat, 0.55, 0.08, 0.14, 0, 0.04, 0);
    addScaledMesh(rig.bodyPivot, geos.chamferBar, woodMat, 0.14, 0.08, 0.55, 0, 0.04, 0);
    addScaledMesh(rig.torsoPivot, geos.cyl10, woodMat, 0.12, 0.9, 0.12, 0, 0.3, 0);
    addScaledMesh(rig.torsoPivot, geos.torsoNpc, strawMat, 1.05, 1.05, 1.35, 0, 0.28, 0);
    addScaledMesh(rig.torsoPivot, geos.torusThin, sashMat, 0.44, 0.36, 0.4, 0, 0.42, 0, Math.PI * 0.5, 0, 0);
    addScaledMesh(rig.torsoPivot, geos.cyl10, woodMat, 0.08, 0.92, 0.08, 0, 0.68, 0, 0, 0, Math.PI * 0.5);
    addScaledMesh(rig.torsoPivot, geos.torusThin, targetMat, 0.16, 0.16, 0.14, 0, 0.56, 0.17);
    rig.headPivot.position.set(0, 0.94, 0);
    addScaledMesh(rig.headPivot, geos.sphere12, strawMat, 0.34, 0.36, 0.34, 0, 0, 0);
    return rig;
  }

  // Ruin Guardian / Void Guardian / Boss Guardian / Dungeon Flame Boss (Sculpted Armored Golems & Bosses!)
  const isBoss = kind === 'boss_guardian' || kind === 'dungeon_flame_boss';
  const isVoid = kind === 'void_guardian' || kind === 'boss_guardian';
  const isFlame = kind === 'dungeon_flame_boss';
  const sc = isBoss ? 1.48 : 1.15;
  const { rig, mats } = createBaseRig('monster', `monster_${kind}${isSkullVariant ? '_skull' : ''}`, 1.65 * sc);

  const coreHex = isFlame ? 0xf97316 : isVoid ? 0xc084fc : 0x38bdf8;
  const stoneMat = enhanceMaterialStylizedAnime(
    makeStdMat(
      mats,
      rig.tintables,
      isFlame ? 0x291515 : isVoid ? 0x1e1b2e : 0x475569,
      0.7,
      0.35,
      { bumpMap: bumpTex ?? null, bumpScale: 0.03 }
    ),
    { rimColor: coreHex, rimStrength: isBoss ? 0.56 : 0.36, shadowTint: isFlame ? 0x3b1215 : 0x1d1638, shadowShift: 0.28, celBlend: 0.3 }
  );
  const plateMat = enhanceMaterialStylizedAnime(
    makeStdMat(
      mats,
      rig.tintables,
      isFlame ? 0x7c2d12 : isVoid ? 0x3b0764 : 0x334155,
      0.4,
      0.7
    ),
    { rimColor: coreHex, rimStrength: isBoss ? 0.62 : 0.42, shadowTint: isFlame ? 0x451212 : 0x211340, shadowShift: 0.24, celBlend: 0.28 }
  );
  const coreMat = makeStdMat(mats, rig.tintables, coreHex, 0.18, 0.25, {
    emissive: coreHex,
    emissiveIntensity: 1.2,
    tintable: false,
  });
  plateMat.side = THREE.DoubleSide;

  rig.leftLegPivot.position.set(-0.18 * sc, 0.54 * sc, 0);
  rig.rightLegPivot.position.set(0.18 * sc, 0.54 * sc, 0);
  for (const leg of [rig.leftLegPivot, rig.rightLegPivot]) {
    addScaledMesh(leg, geos.sphere12, stoneMat, 0.18 * sc, 0.18 * sc, 0.18 * sc, 0, 0, 0);
    addScaledMesh(leg, geos.thigh, stoneMat, 1.3 * sc, 1.9 * sc, 1.35 * sc, 0, 0, 0);
    addScaledMesh(leg, geos.armorDome, plateMat, 0.2 * sc, 0.16 * sc, 0.14 * sc, 0, -0.25 * sc, 0.04 * sc, Math.PI * 0.5, 0, 0);
    addScaledMesh(leg, geos.boot, plateMat, 1.25 * sc, 1.15 * sc, 1.25 * sc, 0, -0.45 * sc, 0);
  }

  rig.torsoPivot.position.set(0, 0.54 * sc, 0);
  addScaledMesh(rig.torsoPivot, geos.torsoStand, stoneMat, 1.16 * sc, 1.1 * sc, 1.25 * sc, 0, 0, 0);
  addScaledMesh(rig.torsoPivot, geos.golemPlate, plateMat, 0.72 * sc, 0.24 * sc, 0.54 * sc, 0, 0.48 * sc, 0);
  addScaledMesh(rig.torsoPivot, geos.octa, coreMat, 0.24 * sc, 0.28 * sc, 0.13 * sc, 0, 0.34 * sc, 0.21 * sc);
  addScaledMesh(rig.torsoPivot, geos.torusHalo, coreMat, 0.96 * sc, 0.96 * sc, 0.9 * sc, 0, 0.56 * sc, -0.22 * sc);

  // Massive Curved Pauldron Domes
  addScaledMesh(rig.torsoPivot, geos.armorDome, plateMat, 0.36 * sc, 0.26 * sc, 0.38 * sc, -0.42 * sc, 0.48 * sc, 0, 0, 0, 0.32);
  addScaledMesh(rig.torsoPivot, geos.armorDome, plateMat, 0.36 * sc, 0.26 * sc, 0.38 * sc, 0.42 * sc, 0.48 * sc, 0, 0, 0, -0.32);

  if (isBoss) {
    addScaledMesh(rig.torsoPivot, geos.cone8, coreMat, 0.15 * sc, 0.38 * sc, 0.15 * sc, -0.46 * sc, 0.7 * sc, 0, 0, 0, 0.28);
    addScaledMesh(rig.torsoPivot, geos.cone8, coreMat, 0.15 * sc, 0.38 * sc, 0.15 * sc, 0.46 * sc, 0.7 * sc, 0, 0, 0, -0.28);
    // Lateral glowing shoulder energy vents & angled waist rune armor plates
    for (const side of [-1, 1]) {
      addScaledMesh(rig.torsoPivot, geos.torusThin, plateMat, 0.24 * sc, 0.24 * sc, 0.22 * sc, side * 0.56 * sc, 0.44 * sc, 0, 0, Math.PI * 0.5, side * -0.25);
      addScaledMesh(rig.torsoPivot, geos.sphereLow, coreMat, 0.08 * sc, 0.11 * sc, 0.06 * sc, side * 0.58 * sc, 0.44 * sc, 0);
      addScaledMesh(rig.torsoPivot, geos.shieldHeater, plateMat, 0.56 * sc, 0.46 * sc, 0.7 * sc, side * 0.34 * sc, -0.04 * sc, 0.05 * sc, 0.08, side * Math.PI * 0.36, side * -0.16);
      addScaledMesh(rig.torsoPivot, geos.octa, coreMat, 0.048 * sc, 0.095 * sc, 0.032 * sc, side * 0.36 * sc, -0.04 * sc, 0.09 * sc, 0.08, side * Math.PI * 0.36, side * -0.16);
    }
    // Elevated sleek glowing runic boss halo crest & aligned crystal runes
    addScaledMesh(rig.torsoPivot, geos.torusHalo, coreMat, 1.38 * sc, 1.38 * sc, 1.0 * sc, 0, 0.9 * sc, -0.26 * sc, 0.08, 0, 0);
    addScaledMesh(rig.torsoPivot, geos.torusHalo, plateMat, 1.54 * sc, 1.54 * sc, 0.9 * sc, 0, 0.9 * sc, -0.28 * sc, -0.04, 0, Math.PI * 0.25);
    for (let r = 0; r < 6; r++) {
      const ang = (r / 6) * Math.PI * 2;
      addScaledMesh(
        rig.torsoPivot,
        geos.octa,
        coreMat,
        0.078 * sc,
        0.15 * sc,
        0.078 * sc,
        Math.cos(ang) * 0.69 * sc,
        0.9 * sc + Math.sin(ang) * 0.69 * sc,
        -0.26 * sc,
        0,
        0,
        ang - Math.PI * 0.5
      );
    }
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.5 * sc, -0.2 * sc);
    addScaledMesh(tailPivot, geos.capeDrape, plateMat, 1.55 * sc, 1.2 * sc, 1.0 * sc, 0, 0, 0, 0.14, 0, 0);
    rig.torsoPivot.add(tailPivot);
    rig.tailPivot = tailPivot;
  }

  rig.headPivot.position.set(0, 0.78 * sc, 0);
  addScaledMesh(rig.headPivot, geos.headStand, stoneMat, 1.08 * sc, 1.04 * sc, 1.08 * sc, 0, 0, 0);
  addScaledMesh(rig.headPivot, geos.torusThin, plateMat, 0.38 * sc, 0.38 * sc, 0.3 * sc, 0, 0.1 * sc, 0, Math.PI * 0.5, 0, 0);
  addScaledMesh(rig.headPivot, geos.sphereLow, coreMat, 0.22 * sc, 0.055 * sc, 0.08 * sc, 0, 0.01, 0.18 * sc);
  if (isBoss || isVoid) {
    addScaledMesh(rig.headPivot, geos.hairLock, coreMat, 1.2 * sc, 1.3 * sc, 1.2 * sc, -0.16 * sc, 0.18 * sc, 0, -2.5, 0, 0.4);
    addScaledMesh(rig.headPivot, geos.hairLock, coreMat, 1.2 * sc, 1.3 * sc, 1.2 * sc, 0.16 * sc, 0.18 * sc, 0, -2.5, 0, -0.4);
  }

  rig.leftArmPivot.position.set(-0.44 * sc, 0.46 * sc, 0);
  rig.rightArmPivot.position.set(0.44 * sc, 0.46 * sc, 0);
  for (const arm of [rig.leftArmPivot, rig.rightArmPivot]) {
    addScaledMesh(arm, geos.sphere12, stoneMat, 0.16 * sc, 0.16 * sc, 0.16 * sc, 0, 0, 0);
    addScaledMesh(arm, geos.upperArm, stoneMat, 1.35 * sc, 1.45 * sc, 1.35 * sc, 0, 0, 0);
    addScaledMesh(arm, geos.golemPlate, plateMat, 0.32 * sc, 0.3 * sc, 0.32 * sc, 0, -0.38 * sc, 0.02);
    addScaledMesh(arm, geos.octa, coreMat, 0.11 * sc, 0.11 * sc, 0.18 * sc, 0, -0.38 * sc, 0.13 * sc);
  }

  if (isSkullVariant) attachCaveiraSkeletonOverlay(rig, mats, 1.35 * sc);
  applyStylizedAnimeOutlines(rig.root, mats, { thickness: isBoss ? 0.019 : 0.013, color: 0x141126, minSize: 0.1 });
  return rig;
}

// ---------------------------------------------------------------------------
// Zero-GC Per-Frame Animation & Material Tinting Driver
// ---------------------------------------------------------------------------
const _tmpTintColor = new THREE.Color();
const _tmpTintTarget = new THREE.Color();

function lerpAngleShortest(from: number, to: number, alpha: number): number {
  let diff = (to - from + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  diff -= Math.PI;
  return from + diff * alpha;
}

export function animateCharacterRig(
  rig: Character3DRig,
  params: CharacterAnimateParams,
  dt: number,
  nowSec: number
): void {
  const speed =
    params.anim === 'run'
      ? 14.5
      : params.anim === 'walk'
      ? 9.8
      : params.anim === 'idle'
      ? 3.1
      : 6.2;
  rig.animPhase += dt * speed;

  const target = computeCharacterAnimPose(
    params.anim,
    rig.animPhase,
    params.actionProgress,
    params.weaponCategory,
    params.actionFlip,
    params.isFirstPerson,
    params.firstPersonPitch
  );

  if (rig.castSigilObj) {
    const isCasting =
      params.anim === 'atk1' ||
      params.anim === 'atk2' ||
      params.anim === 'atk3' ||
      params.anim === 'cast';
    const sc = isCasting ? 1.25 + Math.sin(nowSec * 18) * 0.15 : 0.72 + Math.sin(nowSec * 4) * 0.06;
    rig.castSigilObj.scale.setScalar(sc);
    rig.castSigilObj.rotation.z += dt * (isCasting ? 9.5 : 2.2);
    rig.castSigilObj.rotation.y += dt * (isCasting ? 6.0 : 1.4);
  }

  // Detect jump/fall -> ground landing squash cushion
  const isAirborne = params.anim === 'jump' || params.anim === 'fall';
  if (rig.wasAirborne && !isAirborne) {
    rig.landSquashTimer = 0.16;
  }
  rig.wasAirborne = isAirborne;
  if (rig.landSquashTimer && rig.landSquashTimer > 0) {
    rig.landSquashTimer = Math.max(0, rig.landSquashTimer - dt);
    const landAmt = rig.landSquashTimer / 0.16;
    target.squashY = Math.min(target.squashY, 1 - 0.16 * landAmt);
  }

  // Smooth spring-damped joint interpolation (snappy during combat/rolls, fluid during walk/idle)
  const isSnappy =
    params.anim === 'atk1' ||
    params.anim === 'atk2' ||
    params.anim === 'atk3' ||
    params.anim === 'atk_spin' ||
    params.anim === 'atk_plunge' ||
    params.anim === 'atk_thrust' ||
    params.anim === 'roll' ||
    params.anim === 'dodge' ||
    params.anim === 'jump';
  if (!rig.smoothPose) {
    rig.smoothPose = { ...target };
    rig.smoothYaw = params.facingRad;
  }
  const sp = rig.smoothPose;
  const blend = isSnappy ? Math.min(1, dt * 26) : Math.min(1, dt * 16);
  sp.bodyLiftY += (target.bodyLiftY - sp.bodyLiftY) * blend;
  sp.bodyTiltX += (target.bodyTiltX - sp.bodyTiltX) * blend;
  // Direct spin values during roll / 360-spin so full rotations never rewind backward
  sp.bodySpinX = params.anim === 'roll' ? target.bodySpinX : sp.bodySpinX + (target.bodySpinX - sp.bodySpinX) * blend;
  sp.bodySpinY = params.anim === 'atk_spin' ? target.bodySpinY : sp.bodySpinY + (target.bodySpinY - sp.bodySpinY) * blend;
  sp.hipsRotY += (target.hipsRotY - sp.hipsRotY) * blend;
  sp.hipsRotZ += (target.hipsRotZ - sp.hipsRotZ) * blend;
  sp.torsoRotY += (target.torsoRotY - sp.torsoRotY) * blend;
  sp.torsoRotX += (target.torsoRotX - sp.torsoRotX) * blend;
  sp.torsoRotZ += (target.torsoRotZ - sp.torsoRotZ) * blend;
  sp.neckNodX += (target.neckNodX - sp.neckNodX) * blend;
  sp.neckTurnY += (target.neckTurnY - sp.neckTurnY) * blend;
  sp.headNodX += (target.headNodX - sp.headNodX) * blend;
  sp.headTurnY += (target.headTurnY - sp.headTurnY) * blend;
  sp.leftLegX += (target.leftLegX - sp.leftLegX) * blend;
  sp.rightLegX += (target.rightLegX - sp.rightLegX) * blend;
  sp.leftKneeX += (target.leftKneeX - sp.leftKneeX) * blend;
  sp.rightKneeX += (target.rightKneeX - sp.rightKneeX) * blend;
  sp.leftAnkleX += (target.leftAnkleX - sp.leftAnkleX) * blend;
  sp.rightAnkleX += (target.rightAnkleX - sp.rightAnkleX) * blend;
  sp.leftShoulderZ += (target.leftShoulderZ - sp.leftShoulderZ) * blend;
  sp.rightShoulderZ += (target.rightShoulderZ - sp.rightShoulderZ) * blend;
  sp.leftArmX += (target.leftArmX - sp.leftArmX) * blend;
  sp.leftArmZ += (target.leftArmZ - sp.leftArmZ) * blend;
  sp.rightArmX += (target.rightArmX - sp.rightArmX) * blend;
  sp.rightArmZ += (target.rightArmZ - sp.rightArmZ) * blend;
  sp.leftElbowX += (target.leftElbowX - sp.leftElbowX) * blend;
  sp.rightElbowX += (target.rightElbowX - sp.rightElbowX) * blend;
  sp.leftWristX += (target.leftWristX - sp.leftWristX) * blend;
  sp.leftWristZ += (target.leftWristZ - sp.leftWristZ) * blend;
  sp.rightWristX += (target.rightWristX - sp.rightWristX) * blend;
  sp.rightWristZ += (target.rightWristZ - sp.rightWristZ) * blend;
  sp.hairWaveX += (target.hairWaveX - sp.hairWaveX) * blend;
  sp.scarfWaveX += (target.scarfWaveX - sp.scarfWaveX) * blend;
  sp.squashY += (target.squashY - sp.squashY) * blend;

  // Smooth shortest-angle yaw rotation toward movement/combat facing
  const yawBlend = isSnappy ? Math.min(1, dt * 24) : Math.min(1, dt * 16);
  rig.smoothYaw = lerpAngleShortest(rig.smoothYaw ?? params.facingRad, params.facingRad, yawBlend);
  rig.root.rotation.y = rig.smoothYaw + sp.bodySpinY;

  let extraLift = 0;
  if (params.isFloating) {
    extraLift = 0.22 + Math.sin(nowSec * 3.2 + rig.animPhase * 0.25) * 0.08;
  }

  if (params.isSlime) {
    const hop = params.anim === 'walk' || params.anim === 'run'
      ? Math.abs(Math.sin(rig.animPhase * 0.8)) * 0.24
      : params.anim === 'windup'
      ? -0.05
      : 0;
    const stretch = 1 + hop * 0.65 - (params.anim === 'windup' ? 0.22 * params.actionProgress : 0);
    const wide = 1 / Math.sqrt(Math.max(0.5, stretch));
    rig.bodyPivot.position.y = hop;
    rig.bodyPivot.scale.set(wide, stretch, wide);
    rig.bodyPivot.rotation.set(sp.bodyTiltX, 0, 0);
  } else {
    const invWidth = 1 / Math.sqrt(Math.max(0.65, sp.squashY));
    rig.bodyPivot.position.y = sp.bodyLiftY + extraLift;
    rig.bodyPivot.scale.set(invWidth, sp.squashY, invWidth);
    if (rig.hipsPivot) {
      rig.bodyPivot.rotation.set(sp.bodyTiltX, 0, 0);
      rig.hipsPivot.rotation.set(sp.bodySpinX, sp.hipsRotY, sp.hipsRotZ);
    } else {
      rig.bodyPivot.rotation.set(sp.bodyTiltX + sp.bodySpinX, sp.hipsRotY, sp.hipsRotZ);
    }

    rig.torsoPivot.rotation.set(sp.torsoRotX, sp.torsoRotY, sp.torsoRotZ);
    if (rig.neckPivot) {
      rig.neckPivot.rotation.set(sp.neckNodX, sp.neckTurnY, 0);
    }
    rig.headPivot.rotation.set(sp.headNodX, sp.headTurnY, 0);
    if (rig.hairBackPivot) {
      rig.hairBackPivot.rotation.set(sp.hairWaveX, Math.sin(rig.animPhase * 0.7) * 0.07, 0);
    }
    if (rig.leftShoulderPivot) rig.leftShoulderPivot.rotation.z = sp.leftShoulderZ;
    if (rig.rightShoulderPivot) rig.rightShoulderPivot.rotation.z = sp.rightShoulderZ;

    if (params.isQuadruped && rig.rearLeftLegPivot && rig.rearRightLegPivot) {
      rig.leftLegPivot.rotation.x = sp.leftLegX;
      rig.rightLegPivot.rotation.x = sp.rightLegX;
      rig.rearLeftLegPivot.rotation.x = -sp.leftLegX;
      rig.rearRightLegPivot.rotation.x = -sp.rightLegX;
      if (params.anim === 'atk1' || params.anim === 'windup') {
        rig.bodyPivot.rotation.x = params.anim === 'windup' ? -0.25 : 0.28;
      }
    } else {
      rig.leftLegPivot.rotation.x = sp.leftLegX;
      rig.rightLegPivot.rotation.x = sp.rightLegX;
      if (rig.leftKneePivot) rig.leftKneePivot.rotation.x = sp.leftKneeX;
      if (rig.rightKneePivot) rig.rightKneePivot.rotation.x = sp.rightKneeX;
      if (rig.leftAnklePivot) rig.leftAnklePivot.rotation.x = sp.leftAnkleX;
      if (rig.rightAnklePivot) rig.rightAnklePivot.rotation.x = sp.rightAnkleX;
      rig.leftArmPivot.rotation.set(sp.leftArmX, 0, sp.leftArmZ);
      rig.rightArmPivot.rotation.set(sp.rightArmX, 0, sp.rightArmZ);
      if (rig.leftElbowPivot) rig.leftElbowPivot.rotation.x = sp.leftElbowX;
      if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.x = sp.rightElbowX;
      if (rig.leftWristPivot) rig.leftWristPivot.rotation.set(sp.leftWristX, 0, sp.leftWristZ);
      if (rig.rightWristPivot) rig.rightWristPivot.rotation.set(sp.rightWristX, 0, sp.rightWristZ);
    }

    if (rig.tailPivot) {
      rig.tailPivot.rotation.x = sp.scarfWaveX;
      rig.tailPivot.rotation.y = Math.sin(rig.animPhase * 0.9) * 0.16;
    }

    // Dynamic Facial Expressions & Natural Blinking
    if (rig.leftEyePivot && rig.rightEyePivot) {
      rig.blinkTimer = (rig.blinkTimer ?? 2.4) - dt;
      if (rig.blinkTimer < -0.14) {
        rig.blinkTimer = 2.6 + ((rig.animPhase * 1.7) % 1.8);
      }
      const isBlinking = rig.blinkTimer < 0;
      const isHurt = params.anim === 'hurt';
      const isCombat =
        params.anim === 'atk1' ||
        params.anim === 'atk2' ||
        params.anim === 'atk3' ||
        params.anim === 'atk_spin' ||
        params.anim === 'atk_plunge' ||
        params.anim === 'atk_thrust' ||
        params.anim === 'cast' ||
        params.anim === 'windup';
      const exprLerp = Math.min(1, dt * (isBlinking ? 26 : 12));
      const targetEyeY = isHurt ? 0.24 : isBlinking ? 0.12 : isCombat ? 0.82 : 1.0;
      const nextEyeY = rig.leftEyePivot.scale.y + (targetEyeY - rig.leftEyePivot.scale.y) * exprLerp;
      rig.leftEyePivot.scale.y = nextEyeY;
      rig.rightEyePivot.scale.y = nextEyeY;

      if (rig.leftBrowMesh && rig.rightBrowMesh) {
        const browTilt = isCombat ? 0.34 : isHurt ? -0.26 : params.anim === 'run' ? 0.22 : 0.14;
        const browLerp = Math.min(1, dt * 10);
        rig.leftBrowMesh.rotation.z += (-browTilt - rig.leftBrowMesh.rotation.z) * browLerp;
        rig.rightBrowMesh.rotation.z += (browTilt - rig.rightBrowMesh.rotation.z) * browLerp;
      }
      if (rig.mouthMesh) {
        let mx = 0.056;
        let my = 0.012;
        let mz = 0.02;
        if (isCombat) {
          mx = 0.072;
          my = 0.036;
          mz = 0.022;
        } else if (isHurt) {
          mx = 0.078;
          my = 0.024;
          mz = 0.02;
        } else if (params.anim === 'run' || params.anim === 'jump') {
          mx = 0.06;
          my = 0.016;
          mz = 0.02;
        }
        const mLerp = Math.min(1, dt * 12);
        rig.mouthMesh.scale.x += (mx - rig.mouthMesh.scale.x) * mLerp;
        rig.mouthMesh.scale.y += (my - rig.mouthMesh.scale.y) * mLerp;
        rig.mouthMesh.scale.z += (mz - rig.mouthMesh.scale.z) * mLerp;
      }
    }
  }

  // Hit flash / Status effect / Variant color tinting (zero allocations)
  const hitFlash = Boolean(params.hitFlash);
  const tintHex = params.statusTint ?? params.tintOverride ?? null;
  for (let i = 0; i < rig.tintables.length; i++) {
    const t = rig.tintables[i];
    if (hitFlash) {
      t.mat.color.setHex(0xffffff);
      t.mat.emissive.setHex(0xffffff);
      t.mat.emissiveIntensity = 0.85;
    } else if (tintHex !== null) {
      _tmpTintTarget.setHex(tintHex);
      _tmpTintColor.setHex(t.baseColor).lerp(_tmpTintTarget, 0.52);
      t.mat.color.copy(_tmpTintColor);
      t.mat.emissive.setHex(tintHex);
      t.mat.emissiveIntensity = 0.35;
    } else {
      t.mat.color.setHex(t.baseColor);
      t.mat.emissive.setHex(t.baseEmissive);
      t.mat.emissiveIntensity = t.baseEmissiveIntensity;
    }
    if (params.opacity !== undefined && t.mat.transparent) {
      t.mat.opacity = params.opacity;
    }
  }
}
