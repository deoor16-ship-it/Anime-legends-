import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLASS_SIGNATURE_WEAPON,
  advanceQuestObjective,
  calculateDerivedStats,
  computeAttackDamage,
  createInitialPlayerProgress,
  equipWeaponInProgress,
  getClassSignatureWeaponId,
  grantMasteryXp,
  grantXpToProgress,
  selectClassInProgress,
  upgradeWeaponInProgress,
} from './progression';
import { WEAPON_CATALOG, computeLuckLootMultipliers, pickRandomDropRarity } from './items';
import { CombatClassId } from '../types/game';

test('calculateDerivedStats scales HP, Energy, Attack and Crit with attributes', () => {
  const prog = createInitialPlayerProgress();
  const weapon = prog.weaponsOwned[0];
  const base = calculateDerivedStats(
    prog.level,
    prog.attributes,
    weapon,
    prog.equippedArmor,
    prog.armorsOwned,
    prog.classSkills,
    prog.masteries[weapon.category]
  );

  const boosted = calculateDerivedStats(
    prog.level,
    { strength: 16, agility: 12, vitality: 14, energy: 10, luck: 20 },
    weapon,
    prog.equippedArmor,
    prog.armorsOwned,
    prog.classSkills,
    prog.masteries[weapon.category]
  );

  assert.ok(boosted.maxHp > base.maxHp);
  assert.ok(boosted.maxEnergy > base.maxEnergy);
  assert.ok(boosted.attackPower > base.attackPower);
  assert.ok(boosted.critChance > base.critChance);
  assert.ok(boosted.lootLuckBonusPct > base.lootLuckBonusPct);
});

test('grantXpToProgress levels up player and grants attribute and skill points', () => {
  const prog = createInitialPlayerProgress();
  const initialPts = prog.attributePoints;
  const result = grantXpToProgress(prog, 130);
  assert.equal(result.leveledUp, true);
  assert.equal(prog.level, 2);
  assert.equal(prog.attributePoints, initialPts + 3);
  assert.equal(prog.skillPoints, 2);
});

test('grantMasteryXp persists across weapon switches and unlocks passives', () => {
  const prog = createInitialPlayerProgress();
  const katana = { ...WEAPON_CATALOG[1] };
  prog.weaponsOwned.push(katana);

  grantMasteryXp(prog.masteries, 'Espadas Duplas', 120);
  assert.equal(prog.masteries['Espadas Duplas'].level, 2);
  assert.ok(prog.masteries['Espadas Duplas'].unlockedPassives.length >= 1);

  // Switch to Katana and earn mastery there
  prog.equippedWeaponId = katana.id;
  grantMasteryXp(prog.masteries, 'Katana', 110);

  // Espadas Duplas mastery remains preserved
  assert.equal(prog.masteries['Espadas Duplas'].level, 2);
  assert.equal(prog.masteries['Katana'].level, 2);
});

test('upgradeWeaponInProgress consumes coins and ore and increases weapon level', () => {
  const prog = createInitialPlayerProgress();
  prog.coins = 200;
  const res = upgradeWeaponInProgress(prog, prog.equippedWeaponId);
  assert.equal(res.success, true);
  assert.equal(prog.weaponsOwned[0].level, 2);
  assert.equal(prog.coins, 145);
});

test('advanceQuestObjective increments quest progress cleanly up to cap', () => {
  const prog = createInitialPlayerProgress();
  const q1 = prog.quests.find((q) => q.id === 'q1_despertar')!;
  q1.status = 'active';
  advanceQuestObjective(prog.quests, 'kill', 'slime', 1);
  advanceQuestObjective(prog.quests, 'kill', 'slime', 5);
  assert.equal(q1.objectives[1].current, 3);
});

test('computeAttackDamage handles critical hits and minimum damage floor', () => {
  const prog = createInitialPlayerProgress();
  const stats = calculateDerivedStats(
    prog.level,
    prog.attributes,
    prog.weaponsOwned[0],
    prog.equippedArmor,
    prog.armorsOwned,
    prog.classSkills
  );
  const normal = computeAttackDamage(stats, 1.0, 4, 0.99);
  const crit = computeAttackDamage(stats, 1.0, 4, 0.0);
  assert.equal(normal.isCrit, false);
  assert.equal(crit.isCrit, true);
  assert.ok(crit.damage > normal.damage);
});

test('equipWeaponInProgress clears stale transmog and updates equippedWeaponId', () => {
  const prog = createInitialPlayerProgress();
  const staff = { ...WEAPON_CATALOG.find((w) => w.id === 'wpn_staff_eldoria')! };
  prog.weaponsOwned.push(staff);
  prog.transmogCategory = 'Espada e Escudo';

  const q3 = prog.quests.find((q) => q.id === 'q3_ferreiro')!;
  q3.status = 'active';

  const ok = equipWeaponInProgress(prog, staff.id);
  assert.equal(ok, true);
  assert.equal(prog.equippedWeaponId, staff.id);
  assert.equal(prog.transmogCategory, null);
  assert.equal(q3.objectives[1].current, 1);

  assert.equal(equipWeaponInProgress(prog, 'nonexistent_wpn'), false);
});

test('selectClassInProgress unlocks and equips signature weapon for all 7 classes without transmog lock', () => {
  const prog = createInitialPlayerProgress();
  prog.transmogCategory = 'Espada e Escudo';

  const allClasses: CombatClassId[] = [
    'Espadachim',
    'Guardião',
    'Berserker',
    'Assassino',
    'Atirador',
    'Arcanista',
    'Invocador',
  ];

  const seenWeapons = new Set<string>();
  for (const cls of allClasses) {
    const equipped = selectClassInProgress(prog, cls);
    assert.equal(prog.activeClass, cls);
    assert.equal(equipped.id, getClassSignatureWeaponId(cls));
    assert.equal(equipped.id, CLASS_SIGNATURE_WEAPON[cls]);
    assert.equal(prog.equippedWeaponId, equipped.id);
    assert.equal(prog.transmogCategory, null);
    assert.ok(prog.weaponsOwned.some((w) => w.id === equipped.id));
    seenWeapons.add(equipped.id);
  }
  assert.equal(seenWeapons.size, allClasses.length);
});

test('Initial progression starts simple and Sorte (luck) improves loot drop rates and weapon rarity', () => {
  const prog = createInitialPlayerProgress();
  assert.equal(prog.weaponsOwned.length, 1);
  assert.equal(prog.weaponsOwned[0].id, 'wpn_espada_aprendiz');
  assert.equal(prog.weaponsOwned[0].rarity, 'Comum');
  assert.equal(prog.armorsOwned.length, 1);
  assert.equal(prog.armorsOwned[0].id, 'arm_tunica_viajante');
  assert.equal(prog.attributes.luck, 5);

  const lowLuck = computeLuckLootMultipliers(5);
  const highLuck = computeLuckLootMultipliers(25);
  assert.ok(highLuck.dropChanceBonus > lowLuck.dropChanceBonus);
  assert.ok(highLuck.coinMult > lowLuck.coinMult);
  assert.ok(highLuck.armorDropBonus > lowLuck.armorDropBonus);
  assert.ok(highLuck.rarityBoost > lowLuck.rarityBoost);

  // Sample deterministic rolls comparing rarity distribution at base luck vs high luck
  const rarityScore: Record<string, number> = {
    Comum: 0,
    Incomum: 1,
    Rara: 2,
    Épica: 3,
    Lendária: 4,
    Mítica: 5,
    Ancestral: 6,
  };
  let baseScore = 0;
  let luckyScore = 0;
  for (let i = 0; i < 40; i++) {
    const rng = i / 40;
    baseScore += rarityScore[pickRandomDropRarity({ luck: 5, rng })];
    luckyScore += rarityScore[pickRandomDropRarity({ luck: 28, rng })];
  }
  assert.ok(luckyScore > baseScore);
});
