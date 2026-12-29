import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARMOR_CATALOG,
  WEAPON_CATALOG,
} from './items';
import {
  abandonQuestInProgress,
  acceptQuestInProgress,
  calculateDerivedStats,
  canEquipArmorInProgress,
  canEquipWeaponInProgress,
  completePrologueInProgress,
  completeQuestInProgress,
  computeArmorStatDelta,
  computeWeaponStatDelta,
  createInitialPlayerProgress,
  selectClassInProgress,
} from './progression';
import {
  canUnlockOrUpgradeSkill,
  computePassiveSkillBonuses,
  computeSkillPowerMultiplier,
  getClassSkillTree,
  getEquippedActiveSkills,
  unlockOrUpgradeSkillInProgress,
} from './skills';

test('Guardião, Arqueiro (Atirador) and Arcanista each have active and passive skills', () => {
  for (const cls of ['Guardião', 'Atirador', 'Arcanista'] as const) {
    const tree = getClassSkillTree(cls);
    assert.ok(tree.length >= 5, `${cls} tree should have >= 5 nodes`);
    assert.ok(
      tree.some((s) => s.kind === 'active'),
      `${cls} should have active skills`
    );
    assert.ok(
      tree.some((s) => s.kind === 'passive'),
      `${cls} should have passive skills`
    );
  }
});

test('Skill prerequisites, level requirements, and rank upgrades work properly', () => {
  const prog = createInitialPlayerProgress();
  prog.activeClass = 'Guardião';
  prog.skillPoints = 4;

  // Tier 3 skill requires level 4 AND prerequisite
  const tier3Check = canUnlockOrUpgradeSkill(prog, 'grd_terremoto_egide');
  assert.equal(tier3Check.allowed, false);

  // Unlock tier 1 active
  const r1 = unlockOrUpgradeSkillInProgress(prog, 'grd_shield_bash');
  assert.equal(r1.success, true);
  assert.equal(r1.newRank, 1);

  // Evolve tier 1 active to rank 2
  const r2 = unlockOrUpgradeSkillInProgress(prog, 'grd_shield_bash');
  assert.equal(r2.success, true);
  assert.equal(r2.newRank, 2);

  // Unlock passive Postura de Aço and verify derived defense increases
  const baseDef = calculateDerivedStats(
    prog.level,
    prog.attributes,
    prog.weaponsOwned[0],
    prog.equippedArmor,
    prog.armorsOwned,
    prog.classSkills,
    prog.masteries[prog.weaponsOwned[0].category],
    prog.skillRanks,
    prog.activeClass
  ).defense;

  const pRes = unlockOrUpgradeSkillInProgress(prog, 'grd_steel_stance');
  assert.equal(pRes.success, true);

  const boostedDef = calculateDerivedStats(
    prog.level,
    prog.attributes,
    prog.weaponsOwned[0],
    prog.equippedArmor,
    prog.armorsOwned,
    prog.classSkills,
    prog.masteries[prog.weaponsOwned[0].category],
    prog.skillRanks,
    prog.activeClass
  ).defense;
  assert.equal(boostedDef, baseDef + 6);

  const hudSlots = getEquippedActiveSkills(prog);
  assert.equal(hudSlots.length, 1);
  assert.equal(hudSlots[0].keyLabel, '3');
  assert.equal(hudSlots[0].rank, 2);
});

test('Skill power multiplier and passive bonuses scale with rank', () => {
  const tree = getClassSkillTree('Arcanista');
  const orbs = tree.find((s) => s.id === 'arc_orbes')!;
  assert.ok(computeSkillPowerMultiplier(orbs, 3) > computeSkillPowerMultiplier(orbs, 1));

  const prog = createInitialPlayerProgress();
  prog.skillPoints = 3;
  unlockOrUpgradeSkillInProgress(prog, 'arc_fluxo_nucleos');
  unlockOrUpgradeSkillInProgress(prog, 'arc_fluxo_nucleos');
  const passives = computePassiveSkillBonuses(prog);
  assert.equal(passives.energyCostReduction, 0.12);
});

test('Inventory compatibility, comparison deltas, and quest tracking/abandonment work end to end', () => {
  const prog = createInitialPlayerProgress();
  selectClassInProgress(prog, 'Arcanista');

  // Heavy titan greatsword is incompatible with Arcanista & requires level 2
  const greatsword = WEAPON_CATALOG.find((w) => w.id === 'wpn_greatsword_tita')!;
  const check = canEquipWeaponInProgress(prog, greatsword);
  assert.equal(check.allowed, false);
  assert.equal(check.classIncompatible, true);

  // Lucky ring & helmet comparison deltas
  const helm = ARMOR_CATALOG.find((a) => a.id === 'arm_elmo_ferro')!;
  assert.equal(canEquipArmorInProgress(prog, helm).allowed, true);
  const delta = computeArmorStatDelta(helm, undefined);
  assert.equal(delta.defDiff, helm.defenseBonus);

  const staff = WEAPON_CATALOG.find((w) => w.id === 'wpn_staff_eldoria')!;
  const starter = WEAPON_CATALOG.find((w) => w.id === 'wpn_espada_aprendiz')!;
  const wDelta = computeWeaponStatDelta(staff, starter);
  assert.ok(wDelta.damageDiff > 0);

  // Secondary quest can be accepted, tracked, abandoned, and completed
  assert.equal(acceptQuestInProgress(prog, 'q_side_kael_caca'), true);
  assert.equal(prog.trackedQuestId, 'q_side_kael_caca');
  assert.equal(abandonQuestInProgress(prog, 'q_side_kael_caca'), true);
  assert.equal(prog.quests.find((q) => q.id === 'q_side_kael_caca')?.status, 'available');

  // Main quest cannot be abandoned
  acceptQuestInProgress(prog, 'q1_despertar');
  assert.equal(abandonQuestInProgress(prog, 'q1_despertar'), false);

  // Completing ready quest grants items to inventory
  const q1 = prog.quests.find((q) => q.id === 'q1_despertar')!;
  q1.objectives.forEach((o) => {
    o.current = o.required;
  });
  assert.equal(completeQuestInProgress(prog, 'q1_despertar'), true);
  assert.ok(prog.armorsOwned.some((a) => a.id === 'arm_botas_sombra'));
  assert.ok(prog.armorsOwned.some((a) => a.id === 'arm_luvas_couro'));
});

test('Prologue awakening marks prologueCompleted, restores full HP/SP, and discovers Vila de Valdora', () => {
  const prog = createInitialPlayerProgress();
  assert.ok(!prog.flags.prologueCompleted);
  prog.hp = 0;
  prog.energy = 12;

  completePrologueInProgress(prog, 200, 128);
  assert.equal(prog.flags.prologueCompleted, true);
  assert.equal(prog.hp, 200);
  assert.equal(prog.energy, 128);
  assert.equal(prog.trackedQuestId, 'q1_despertar');
  assert.ok(prog.discoveredRegions.includes('Vila de Valdora'));
});
