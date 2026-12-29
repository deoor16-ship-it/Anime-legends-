import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { OutfitId, StandArchetypeId, WeaponCategory } from '../../types/game';
import {
  AnimalKind3D,
  animateCharacterRig,
  buildAnimal3DRig,
  buildDeoor3DRig,
  buildMonster3DRig,
  buildNpc3DRig,
  buildStand3DRig,
  computeCharacterAnimPose,
  MonsterKind3D,
  NpcRole3D,
  resolveRigFacingYaw,
  setFirstPersonMode,
} from './Character3DBuilder';

function countMeshes(obj: THREE.Object3D): number {
  let count = 0;
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) count++;
  });
  return count;
}

test('resolveRigFacingYaw maps cardinal Phaser vectors to Three.js +Z forward yaw', () => {
  assert.ok(Math.abs(resolveRigFacingYaw(0, 1) - 0) < 1e-5, 'South (+Y Phaser) faces +Z (0 rad)');
  assert.ok(Math.abs(resolveRigFacingYaw(1, 0) - Math.PI / 2) < 1e-5, 'East (+X Phaser) faces +PI/2');
  assert.ok(Math.abs(resolveRigFacingYaw(-1, 0) + Math.PI / 2) < 1e-5, 'West (-X Phaser) faces -PI/2');
  assert.ok(Math.abs(Math.abs(resolveRigFacingYaw(0, -1)) - Math.PI) < 1e-5, 'North (-Y Phaser) faces PI');
});

test('computeCharacterAnimPose differentiates walk, run, atk1, atk3, roll, death, and Grimório left-hand cradle', () => {
  const walk = computeCharacterAnimPose('walk', Math.PI * 0.5, 0, 'Katana');
  const run = computeCharacterAnimPose('run', Math.PI * 0.5, 0, 'Katana');
  assert.ok(Math.abs(run.leftLegX) > Math.abs(walk.leftLegX), 'Run stride exceeds walk stride');

  const atk1 = computeCharacterAnimPose('atk1', 0, 0.5, 'Espadão');
  assert.ok(atk1.rightArmX < -0.5, 'atk1 swings arm forward/overhead');

  const atk3 = computeCharacterAnimPose('atk3', 0, 0.85, 'Katana');
  assert.ok(atk3.torsoRotX > 0.2, 'atk3 finisher leans forward on slam');

  const roll = computeCharacterAnimPose('roll', 0, 0.5, 'Katana');
  assert.ok(Math.abs(roll.bodySpinX - Math.PI) < 1e-4, 'roll performs 360 somersault');

  const death = computeCharacterAnimPose('death', 0, 1, 'Katana');
  assert.ok(death.bodyTiltX < -1.0, 'death topples rig');

  const grimWalk = computeCharacterAnimPose('walk', 1.2, 0, 'Grimório');
  const grimAtk = computeCharacterAnimPose('atk1', 0, 0.5, 'Grimório');
  assert.ok(grimWalk.leftArmX < -0.6 && grimAtk.leftArmX < -0.6, 'Grimório remains steadily held forward in left hand');
  assert.ok(grimAtk.rightArmX < -1.0, 'Right hand conjures forward independently while left cradles Grimório');
});

test('buildDeoor3DRig builds grounded composite 3D Deoor across outfits, weapon categories, and first-person visibility', () => {
  const categories: Array<{ id: string; cat: WeaponCategory; minWeapons: number }> = [
    { id: 'wpn_duplas_aco', cat: 'Espadas Duplas', minWeapons: 2 },
    { id: 'wpn_katana_sakura', cat: 'Katana', minWeapons: 1 },
    { id: 'wpn_espadão_ferro', cat: 'Espadão', minWeapons: 1 },
    { id: 'wpn_cajado_arcano', cat: 'Cajado Arcano', minWeapons: 1 },
    { id: 'wpn_arco_jade', cat: 'Arco', minWeapons: 1 },
    { id: 'wpn_espada_escudo', cat: 'Espada e Escudo', minWeapons: 1 },
    { id: 'wpn_grimorio_runas', cat: 'Grimório', minWeapons: 1 },
    { id: 'wpn_lanca_solar', cat: 'Lança', minWeapons: 1 },
  ];
  const outfits: OutfitId[] = [
    'casual',
    'shadow_warrior',
    'celestial_knight',
    'arcane_warrior',
    'crimson_demon',
    'divine_guardian',
  ];

  for (let i = 0; i < categories.length; i++) {
    const spec = categories[i];
    const outfit = outfits[i % outfits.length];
    const rig = buildDeoor3DRig({
      outfitId: outfit,
      hasAmulet: i % 2 === 0,
      hasSpeedBoots: i % 2 === 1,
      weaponId: spec.id,
      weaponCategory: spec.cat,
    });
    assert.ok(countMeshes(rig.root) >= 48, `Deoor (${outfit}, ${spec.cat}) must have rich hair & chainmail articulation (got ${countMeshes(rig.root)})`);
    assert.equal(rig.attachedWeapons.length, spec.minWeapons, `${spec.cat} should mount expected weapon count`);
    assert.ok(
      rig.hipsPivot &&
        rig.neckPivot &&
        rig.leftShoulderPivot &&
        rig.rightShoulderPivot &&
        rig.leftElbowPivot &&
        rig.rightElbowPivot &&
        rig.leftWristPivot &&
        rig.rightWristPivot &&
        rig.leftKneePivot &&
        rig.rightKneePivot &&
        rig.leftAnklePivot &&
        rig.rightAnklePivot,
      'Deoor must expose full hierarchical articulation pivots (hips, neck, shoulders, elbows, wrists, knees, ankles)'
    );

    if (spec.cat === 'Grimório') {
      assert.ok(rig.castSigilObj, 'Grimório mounts right-hand spellcasting sigil');
    }

    // First-person mode hides neck/head/chest/cape while keeping legs/feet/hands/weapons visible
    setFirstPersonMode(rig, true);
    assert.equal(rig.neckPivot?.visible, false, 'Head/neck hidden in 1st-person eye view');
    assert.equal(rig.leftLegPivot.visible, true, 'Legs/feet stay visible in 1st-person');
    assert.equal(rig.rightWristPivot?.visible, true, 'Hands/weapons stay visible in 1st-person');
    const fpPose = computeCharacterAnimPose('walk', 0.4, 0, spec.cat, false, true, -0.8);
    assert.ok(fpPose.leftArmZ < 0 && fpPose.rightArmZ > 0, '1st-person frames left & right arms cleanly outward to peripheral edges');
    setFirstPersonMode(rig, false);
    assert.equal(rig.neckPivot?.visible, true, 'Head restores in 3rd-person');

    const box = new THREE.Box3().setFromObject(rig.root);
    assert.ok(box.min.y >= -0.15 && box.min.y <= 0.15, `Deoor should be grounded near y=0 (got ${box.min.y})`);
    assert.ok(box.max.y > 1.3, `Deoor should have upright height (got ${box.max.y})`);

    animateCharacterRig(
      rig,
      {
        anim: 'atk2',
        actionProgress: 0.5,
        weaponCategory: spec.cat,
        facingRad: 0.6,
        hitFlash: i === 0,
      },
      0.016,
      1.5
    );
    rig.dispose();
  }
});

test('Stand, NPC, Animal, and Monster 3D rigs all construct valid multi-part grounded models across all 9 Stands', () => {
  const stands: StandArchetypeId[] = [
    'caos',
    'ordem',
    'vazio',
    'eclipse',
    'divino',
    'cronos',
    'tempestade',
    'fenix',
    'abismo',
  ];
  for (const s of stands) {
    const rig = buildStand3DRig(s);
    assert.ok(countMeshes(rig.root) >= 32, `JoJo Humanoid Stand ${s} must have muscular humanoid & joint detail (got ${countMeshes(rig.root)})`);
    assert.ok(
      rig.hipsPivot && rig.neckPivot && rig.leftKneePivot && rig.rightKneePivot && rig.leftElbowPivot && rig.rightElbowPivot,
      `Stand ${s} must expose full humanoid joint hierarchy`
    );
    const box = new THREE.Box3().setFromObject(rig.root);
    assert.ok(box.min.y >= -0.15 && box.max.y > 1.5, `Stand ${s} should stand tall as humanoid`);
    rig.dispose();
  }

  const npcs: NpcRole3D[] = ['lyra', 'borin', 'eron', 'explorer', 'villager_a', 'villager_b', 'farmer'];
  for (const role of npcs) {
    const rig = buildNpc3DRig(role);
    assert.ok(countMeshes(rig.root) >= 14, `NPC ${role} should have multi-part body + accessories`);
    const box = new THREE.Box3().setFromObject(rig.root);
    assert.ok(box.min.y >= -0.1 && box.max.y > 1.2, `NPC ${role} grounded height check`);
    rig.dispose();
  }

  const animals: AnimalKind3D[] = ['cow', 'chicken'];
  for (const a of animals) {
    const rig = buildAnimal3DRig(a);
    assert.ok(countMeshes(rig.root) >= 7, `Animal ${a} should have multi-part silhouette`);
    rig.dispose();
  }

  const monsters: MonsterKind3D[] = [
    'slime',
    'wolf',
    'goblin',
    'goblin_archer',
    'ruin_guardian',
    'void_guardian',
    'boss_guardian',
    'dungeon_flame_boss',
    'training_dummy',
  ];
  for (const m of monsters) {
    const rig = buildMonster3DRig(m);
    assert.ok(countMeshes(rig.root) >= 6, `Monster ${m} should have multi-part silhouette`);
    animateCharacterRig(
      rig,
      {
        anim: m === 'slime' ? 'walk' : 'windup',
        actionProgress: 0.6,
        facingRad: 1.0,
        isQuadruped: m === 'wolf',
        isSlime: m === 'slime',
        isBoss: m === 'boss_guardian' || m === 'dungeon_flame_boss',
        statusTint: 0x38bdf8,
      },
      0.016,
      2.0
    );
    rig.dispose();
  }
});

test('computeCharacterAnimPose covers atk_spin, atk_plunge, atk_thrust, and tucked roll joints', () => {
  const spin = computeCharacterAnimPose('atk_spin', 0, 0.5, 'Espadas Duplas');
  assert.ok(Math.abs(spin.bodySpinY - Math.PI) < 1e-4, 'atk_spin rotates full 360 around Y');
  assert.ok(Math.abs(spin.rightArmZ) > 0.8 && Math.abs(spin.leftArmZ) > 0.8, 'atk_spin extends both arms outward');

  const plungeWindup = computeCharacterAnimPose('atk_plunge', 0, 0.2, 'Espadão');
  const plungeImpact = computeCharacterAnimPose('atk_plunge', 0, 0.9, 'Espadão');
  assert.ok(plungeWindup.torsoRotX > 0.25 && plungeWindup.rightArmX < -1.0, 'atk_plunge raises weapon in diving pitch');
  assert.ok(plungeImpact.rightArmX > plungeWindup.rightArmX && plungeImpact.squashY < 1.0, 'atk_plunge drives weapon downward into impact squash');

  const thrust = computeCharacterAnimPose('atk_thrust', 0, 0.5, 'Lança');
  assert.ok(thrust.rightArmX < -1.0 && Math.abs(thrust.torsoRotY) > 0.4, 'atk_thrust twists torso into piercing lunge');

  const rollMid = computeCharacterAnimPose('roll', 0, 0.5, 'Espadas Duplas');
  assert.ok(rollMid.leftKneeX > 1.2 && rollMid.rightKneeX > 1.2, 'roll tucks knees tightly during somersault');
  assert.ok(rollMid.leftElbowX < -1.0 && rollMid.rightElbowX < -1.0, 'roll tucks elbows tightly');
});

test('animateCharacterRig smoothly interpolates yaw, rotates roll around hips without ground clipping, and triggers landing squash', () => {
  const rig = buildDeoor3DRig({
    outfitId: 'casual',
    hasAmulet: false,
    hasSpeedBoots: false,
    weaponId: 'wpn_duplas_aco',
    weaponCategory: 'Espadas Duplas',
  });

  // First frame sets airborne state & initial yaw
  animateCharacterRig(
    rig,
    { anim: 'jump', actionProgress: 0.5, weaponCategory: 'Espadas Duplas', facingRad: 0 },
    0.016,
    0.1
  );
  assert.equal(rig.wasAirborne, true);
  const jumpScaleY = rig.bodyPivot.scale.y;

  // Rotate facingRad by +PI/2 and land on ground -> smoothYaw converges gradually and landSquashTimer activates
  animateCharacterRig(
    rig,
    { anim: 'idle', actionProgress: 0, weaponCategory: 'Espadas Duplas', facingRad: Math.PI / 2 },
    0.016,
    0.116
  );
  assert.equal(rig.wasAirborne, false);
  assert.ok((rig.landSquashTimer ?? 0) > 0, 'landing triggers squash-and-stretch recovery');
  assert.ok((rig.smoothYaw ?? 0) > 0 && (rig.smoothYaw ?? 0) < Math.PI / 2, 'yaw interpolates smoothly toward target');
  assert.ok(rig.bodyPivot.scale.y < jumpScaleY, 'landing begins compressing Y scale immediately');

  // Tick 2 more frames so spring-damped squash settles below 1.0
  animateCharacterRig(rig, { anim: 'idle', actionProgress: 0, weaponCategory: 'Espadas Duplas', facingRad: Math.PI / 2 }, 0.016, 0.132);
  animateCharacterRig(rig, { anim: 'idle', actionProgress: 0, weaponCategory: 'Espadas Duplas', facingRad: Math.PI / 2 }, 0.016, 0.148);
  assert.ok(rig.bodyPivot.scale.y < 1.0, 'landing squash compresses Y scale below 1.0');

  // Mid-roll rotates hipsPivot around center-of-mass and keeps tucked rig above y = -0.3
  animateCharacterRig(rig, { anim: 'roll', actionProgress: 0.5, weaponCategory: 'Espadas Duplas', facingRad: 0 }, 0.05, 0.2);
  assert.ok(Math.abs((rig.hipsPivot?.rotation.x ?? 0) - Math.PI) < 1e-3, 'roll rotates hipsPivot by PI at midpoint');
  rig.root.updateMatrixWorld(true);
  const rollBox = new THREE.Box3().setFromObject(rig.root);
  assert.ok(rollBox.min.y > -0.3, `Mid-roll somersault should clear floor cleanly (min.y=${rollBox.min.y})`);

  rig.dispose();
});

