import {
  ArmorItem,
  Attributes,
  ClassSkillNode,
  CombatClassId,
  DerivedStats,
  EquipmentSlot,
  PlayerProgressState,
  QuestData,
  WeaponCategory,
  WeaponItem,
  WeaponMasteryState,
} from '../types/game';
import {
  ARMOR_CATALOG,
  INITIAL_CLASS_SKILLS,
  INITIAL_CONSUMABLES,
  INITIAL_FRUITS,
  INITIAL_STANDS,
  RARITY_ORDER,
  WEAPON_CATALOG,
  computeLuckLootMultipliers,
  createInitialMasteries,
} from './items';
import { createInitialQuests } from './quests';
import { computePassiveSkillBonuses } from './skills';

export function getXpForNextLevel(level: number): number {
  return Math.round(100 * Math.pow(level, 1.38));
}

export function getMasteryBonus(mastery: WeaponMasteryState | undefined): {
  damageMult: number;
  critBonus: number;
  specialMult: number;
} {
  if (!mastery) {
    return { damageMult: 1, critBonus: 0, specialMult: 1 };
  }
  const lvl = mastery.level;
  return {
    damageMult: 1 + (lvl - 1) * 0.08 + (mastery.awakened ? 0.25 : 0),
    critBonus: lvl >= 3 ? 0.05 : 0,
    specialMult: 1 + (lvl - 1) * 0.1 + (mastery.awakened ? 0.3 : 0),
  };
}

export function calculateDerivedStats(
  level: number,
  attributes: Attributes,
  equippedWeapon: WeaponItem,
  equippedArmor: Partial<Record<EquipmentSlot, string>>,
  armorsOwned: ArmorItem[],
  classSkills: ClassSkillNode[],
  mastery?: WeaponMasteryState,
  skillRanks?: Record<string, number>,
  activeClass: CombatClassId = 'Espadachim'
): DerivedStats {
  let armorDef = 0;
  let armorHp = 0;
  let armorEnergy = 0;
  let armorSpeed = 0;
  let armorCrit = 0;
  let armorLuck = 0;

  for (const slot of Object.keys(equippedArmor) as EquipmentSlot[]) {
    const id = equippedArmor[slot];
    if (!id) continue;
    const item = armorsOwned.find((a) => a.id === id);
    if (item) {
      armorDef += item.defenseBonus;
      armorHp += item.hpBonus;
      armorEnergy += item.energyBonus;
      armorSpeed += item.speedBonus;
      armorCrit += item.critBonus;
      armorLuck += item.luckBonus ?? 0;
    }
  }

  let skillDmgMult = 1;
  let skillCrit = 0;
  let skillDef = 0;
  let skillSpeedMult = 1;

  for (const node of classSkills) {
    if (!node.unlocked) continue;
    if (node.bonusType === 'damage') skillDmgMult += node.bonusValue;
    if (node.bonusType === 'crit') skillCrit += node.bonusValue;
    if (node.bonusType === 'defense') skillDef += node.bonusValue;
    if (node.bonusType === 'speed') skillSpeedMult += node.bonusValue;
  }

  if (skillRanks) {
    const treeBonuses = computePassiveSkillBonuses({ skillRanks, activeClass });
    skillDmgMult += treeBonuses.damageMultBonus;
    skillCrit += treeBonuses.critBonus;
    skillDef += treeBonuses.defenseBonus;
    skillSpeedMult += treeBonuses.speedMultBonus;
  }

  const masteryBonus = getMasteryBonus(mastery);
  const weaponLvlBonus = 1 + (equippedWeapon.level - 1) * 0.15;

  const maxHp = Math.round(120 + (level - 1) * 18 + attributes.vitality * 16 + armorHp);
  const maxEnergy = Math.round(80 + (level - 1) * 8 + attributes.energy * 12 + armorEnergy);

  const rawPhys =
    (equippedWeapon.baseDamage * weaponLvlBonus + attributes.strength * 2.4) *
    masteryBonus.damageMult *
    skillDmgMult;

  const magicPower = Math.round(
    (equippedWeapon.baseDamage * weaponLvlBonus * 0.8 + attributes.energy * 3.1) *
      masteryBonus.damageMult *
      skillDmgMult
  );

  const defense = Math.round(3 + attributes.vitality * 1.1 + armorDef + skillDef);

  const moveSpeed = Math.round((185 + attributes.agility * 3.5 + armorSpeed) * skillSpeedMult * 0.62) // passada real para o tamanho do herói;

  const luckVal = (attributes.luck ?? 5) + armorLuck;
  const luckBonus = computeLuckLootMultipliers(luckVal);

  const critChance = Math.min(
    0.75,
    0.05 +
      attributes.agility * 0.008 +
      Math.max(0, luckVal - 5) * 0.0025 +
      equippedWeapon.critBonus +
      armorCrit +
      skillCrit +
      masteryBonus.critBonus
  );

  const dodgeCooldownMs = Math.max(420, Math.round(920 - attributes.agility * 14));
  const attackSpeedMult = equippedWeapon.speedMult * (1 + attributes.agility * 0.01);

  return {
    maxHp,
    maxEnergy,
    attackPower: Math.round(rawPhys),
    magicPower,
    defense,
    moveSpeed,
    critChance,
    dodgeCooldownMs,
    attackSpeedMult,
    lootLuckBonusPct: luckBonus.lootBonusDisplayPct,
  };
}

export function computeAttackDamage(
  stats: DerivedStats,
  multiplier: number,
  targetDefense: number,
  roll: number
): { damage: number; isCrit: boolean } {
  const isCrit = roll < stats.critChance;
  const critFactor = isCrit ? 1.65 : 1.0;
  const raw = stats.attackPower * multiplier * critFactor;
  const mitigated = Math.max(4, Math.round(raw - targetDefense * 0.45));
  return { damage: mitigated, isCrit };
}

export function grantXpToProgress(
  progress: PlayerProgressState,
  amount: number
): { leveledUp: boolean; newLevel: number } {
  let xp = progress.xp + amount;
  let level = progress.level;
  let xpToNext = progress.xpToNext;
  let leveledUp = false;

  while (xp >= xpToNext) {
    xp -= xpToNext;
    level += 1;
    xpToNext = getXpForNextLevel(level);
    progress.attributePoints += 3;
    progress.skillPoints += 1;
    leveledUp = true;
  }

  progress.xp = xp;
  progress.level = level;
  progress.xpToNext = xpToNext;

  return { leveledUp, newLevel: level };
}

export function grantMasteryXp(
  masteries: Record<WeaponCategory, WeaponMasteryState>,
  category: WeaponCategory,
  amount: number
): { leveledUp: boolean; newLevel: number } {
  const m = masteries[category];
  if (!m) return { leveledUp: false, newLevel: 1 };

  m.xp += amount;
  let leveledUp = false;
  while (m.xp >= m.xpToNext) {
    m.xp -= m.xpToNext;
    m.level += 1;
    m.xpToNext = Math.round(100 * Math.pow(m.level, 1.3));
    leveledUp = true;

    if (m.level === 2 && !m.unlockedPassives.includes('Fio Afiado (+8% Dano)')) {
      m.unlockedPassives.push('Fio Afiado (+8% Dano)');
    }
    if (m.level === 3 && !m.unlockedPassives.includes('Precisão Letal (+5% Crítico)')) {
      m.unlockedPassives.push('Precisão Letal (+5% Crítico)');
    }
    if (m.level === 5 && !m.awakened) {
      m.awakened = true;
      m.unlockedPassives.push('Despertar da Arma (+25% Poder)');
    }
  }
  return { leveledUp, newLevel: m.level };
}

export function getUpgradeCost(weapon: WeaponItem): { coins: number; ore: number } {
  return {
    coins: 55 * weapon.level,
    ore: weapon.level >= 3 ? 2 : 1,
  };
}

export function upgradeWeaponInProgress(
  progress: PlayerProgressState,
  weaponId: string
): { success: boolean; reason?: string } {
  const w = progress.weaponsOwned.find((item) => item.id === weaponId);
  if (!w) return { success: false, reason: 'Arma não encontrada.' };
  if (w.level >= w.maxLevel) return { success: false, reason: 'Nível máximo atingido.' };

  const cost = getUpgradeCost(w);
  const ore = progress.consumables.find((c) => c.id === 'mat_ferro_eldoria');
  const oreCount = ore?.quantity ?? 0;

  if (progress.coins < cost.coins) {
    return { success: false, reason: `Moedas insuficientes (${cost.coins} necessárias).` };
  }
  if (oreCount < cost.ore) {
    return { success: false, reason: `Minério de Eldoria insuficiente (${cost.ore} necessários).` };
  }

  progress.coins -= cost.coins;
  if (ore) ore.quantity -= cost.ore;
  w.level += 1;
  if (w.level >= 5) {
    w.awakened = true;
  }
  return { success: true };
}

export function advanceQuestObjective(
  quests: QuestData[],
  type: QuestData['objectives'][number]['type'],
  targetId: string,
  amount = 1
): QuestData | null {
  let updatedQuest: QuestData | null = null;
  for (const q of quests) {
    if (q.status !== 'active') continue;
    for (const obj of q.objectives) {
      if (obj.type === type && obj.targetId === targetId && obj.current < obj.required) {
        obj.current = Math.min(obj.required, obj.current + amount);
        updatedQuest = q;
      }
    }
  }
  return updatedQuest;
}

export function isQuestReadyToTurnIn(quest: QuestData): boolean {
  if (quest.status !== 'active') return false;
  // Turn-in talk objectives at the end of Q1/Q2 don't block talking to the NPC,
  // every non-final-turn-in objective must be satisfied
  return quest.objectives.every((obj) => {
    if (obj.targetId.endsWith('_done')) return true;
    return obj.current >= obj.required;
  });
}

export const CLASS_SIGNATURE_WEAPON: Record<CombatClassId, string> = {
  Espadachim: 'wpn_dual_ruptura',
  Guardião: 'wpn_shield_valdora',
  Berserker: 'wpn_greatsword_tita',
  Assassino: 'wpn_katana_prata',
  Atirador: 'wpn_bow_vento',
  Arcanista: 'wpn_staff_eldoria',
  Invocador: 'wpn_spirit_dual',
};

export function getClassSignatureWeaponId(cls: CombatClassId): string {
  return CLASS_SIGNATURE_WEAPON[cls] ?? 'wpn_dual_ruptura';
}

export function isItemCompatibleWithClass(
  allowedClasses: CombatClassId[] | undefined,
  activeClass: CombatClassId
): boolean {
  if (!allowedClasses || allowedClasses.length === 0) return true;
  return allowedClasses.includes(activeClass);
}

export function canEquipWeaponInProgress(
  p: PlayerProgressState,
  weapon: WeaponItem
): { allowed: boolean; reason?: string; classIncompatible: boolean } {
  const classIncompatible = !isItemCompatibleWithClass(weapon.allowedClasses, p.activeClass);
  const reqLvl = weapon.requiredLevel ?? 1;
  if (p.level < reqLvl) {
    return {
      allowed: false,
      reason: `Requer Nível ${reqLvl}`,
      classIncompatible,
    };
  }
  if (classIncompatible) {
    return {
      allowed: false,
      reason: `Incompatível com ${p.activeClass}`,
      classIncompatible: true,
    };
  }
  return { allowed: true, classIncompatible: false };
}

export function canEquipArmorInProgress(
  p: PlayerProgressState,
  armor: ArmorItem
): { allowed: boolean; reason?: string; classIncompatible: boolean } {
  const classIncompatible = !isItemCompatibleWithClass(armor.allowedClasses, p.activeClass);
  const reqLvl = armor.requiredLevel ?? 1;
  if (p.level < reqLvl) {
    return {
      allowed: false,
      reason: `Requer Nível ${reqLvl}`,
      classIncompatible,
    };
  }
  if (classIncompatible) {
    return {
      allowed: false,
      reason: `Incompatível com ${p.activeClass}`,
      classIncompatible: true,
    };
  }
  return { allowed: true, classIncompatible: false };
}

export function equipWeaponInProgress(p: PlayerProgressState, weaponId: string): boolean {
  const owned = p.weaponsOwned.find((w) => w.id === weaponId);
  if (!owned) return false;
  p.equippedWeaponId = owned.id;
  p.transmogCategory = null;
  if (owned.id !== 'wpn_espada_aprendiz' && owned.id !== 'wpn_dual_ruptura') {
    advanceQuestObjective(p.quests, 'equip', 'any_alt_weapon', 1);
  }
  return true;
}

export function unequipArmorSlotInProgress(p: PlayerProgressState, slot: EquipmentSlot): boolean {
  if (!p.equippedArmor[slot]) return false;
  delete p.equippedArmor[slot];
  return true;
}

export function computeWeaponStatDelta(
  candidate: WeaponItem,
  current: WeaponItem | undefined
): {
  damageDiff: number;
  speedDiff: number;
  critDiffPct: number;
  rangeDiff: number;
} {
  if (!current) {
    return {
      damageDiff: candidate.baseDamage,
      speedDiff: candidate.speedMult,
      critDiffPct: Math.round(candidate.critBonus * 100),
      rangeDiff: candidate.range,
    };
  }
  const candPow = Math.round(candidate.baseDamage * (1 + (candidate.level - 1) * 0.15));
  const curPow = Math.round(current.baseDamage * (1 + (current.level - 1) * 0.15));
  return {
    damageDiff: candPow - curPow,
    speedDiff: Number((candidate.speedMult - current.speedMult).toFixed(2)),
    critDiffPct: Math.round((candidate.critBonus - current.critBonus) * 100),
    rangeDiff: candidate.range - current.range,
  };
}

export function computeArmorStatDelta(
  candidate: ArmorItem,
  current: ArmorItem | undefined
): {
  defDiff: number;
  hpDiff: number;
  energyDiff: number;
  speedDiff: number;
  critDiffPct: number;
  luckDiff: number;
} {
  return {
    defDiff: candidate.defenseBonus - (current?.defenseBonus ?? 0),
    hpDiff: candidate.hpBonus - (current?.hpBonus ?? 0),
    energyDiff: candidate.energyBonus - (current?.energyBonus ?? 0),
    speedDiff: candidate.speedBonus - (current?.speedBonus ?? 0),
    critDiffPct: Math.round((candidate.critBonus - (current?.critBonus ?? 0)) * 100),
    luckDiff: (candidate.luckBonus ?? 0) - (current?.luckBonus ?? 0),
  };
}

export type InventorySortMode = 'rarity_desc' | 'name_asc' | 'level_desc' | 'power_desc';

export function sortRarityRank(rarity: WeaponItem['rarity']): number {
  const idx = RARITY_ORDER.indexOf(rarity);
  return idx >= 0 ? idx : 0;
}

export function getEffectiveTrackedQuest(p: Pick<PlayerProgressState, 'quests' | 'trackedQuestId'>): QuestData | null {
  if (p.trackedQuestId) {
    const tracked = p.quests.find((q) => q.id === p.trackedQuestId && q.status === 'active');
    if (tracked) return tracked;
  }
  return (
    p.quests.find((q) => q.status === 'active') ??
    p.quests.find((q) => q.status === 'available') ??
    null
  );
}

export function acceptQuestInProgress(p: PlayerProgressState, questId: string): boolean {
  const q = p.quests.find((item) => item.id === questId);
  if (!q || q.status !== 'available') return false;
  q.status = 'active';
  p.trackedQuestId = q.id;
  return true;
}

export function abandonQuestInProgress(p: PlayerProgressState, questId: string): boolean {
  const q = p.quests.find((item) => item.id === questId);
  if (!q || q.status !== 'active' || q.abandonable === false || q.category === 'Principal') {
    return false;
  }
  q.status = 'available';
  q.objectives.forEach((o) => {
    o.current = 0;
  });
  if (p.trackedQuestId === q.id) {
    p.trackedQuestId = p.quests.find((other) => other.status === 'active')?.id ?? null;
  }
  return true;
}

export function completeQuestInProgress(p: PlayerProgressState, questId: string): boolean {
  const q = p.quests.find((item) => item.id === questId);
  if (!q || q.status !== 'active' || !isQuestReadyToTurnIn(q)) return false;
  q.objectives.forEach((o) => {
    o.current = o.required;
  });
  q.status = 'completed';
  p.coins += q.rewards.coins;
  grantXpToProgress(p, q.rewards.xp);
  if (q.rewards.unlockSkillPoint) {
    p.skillPoints += q.rewards.unlockSkillPoint;
  }
  if (q.rewards.items) {
    for (const itemId of q.rewards.items) {
      const armor = ARMOR_CATALOG.find((a) => a.id === itemId);
      if (armor && !p.armorsOwned.some((a) => a.id === armor.id)) {
        p.armorsOwned.push({ ...armor });
      }
      const weapon = WEAPON_CATALOG.find((w) => w.id === itemId);
      if (weapon && !p.weaponsOwned.some((w) => w.id === weapon.id)) {
        p.weaponsOwned.push({ ...weapon });
      }
      const cons = p.consumables.find((c) => c.id === itemId);
      if (cons) cons.quantity += 1;
    }
  }
  if (p.trackedQuestId === q.id) {
    p.trackedQuestId = p.quests.find((other) => other.status === 'active')?.id ?? null;
  }
  return true;
}

export function selectClassInProgress(p: PlayerProgressState, cls: CombatClassId): WeaponItem {
  p.activeClass = cls;
  const sigId = getClassSignatureWeaponId(cls);
  let owned = p.weaponsOwned.find((w) => (w.baseWeaponId ?? w.id.split('__')[0]) === sigId);
  if (!owned) {
    const template = WEAPON_CATALOG.find((w) => w.id === sigId) ?? WEAPON_CATALOG[0];
    owned = { ...template, baseWeaponId: template.id };
    p.weaponsOwned.push(owned);
  }
  equipWeaponInProgress(p, owned.id);
  return owned;
}

export function completePrologueInProgress(
  p: PlayerProgressState,
  fullHp: number,
  fullEnergy: number
): void {
  p.flags.prologueCompleted = true;
  p.hp = Math.max(1, Math.round(fullHp));
  p.energy = Math.max(1, Math.round(fullEnergy));
  p.trackedQuestId = p.quests.find((q) => q.id === 'q1_despertar')?.id ?? p.trackedQuestId;
  if (!p.discoveredRegions.includes('Vila de Valdora')) {
    p.discoveredRegions.push('Vila de Valdora');
  }
}

export function createInitialPlayerProgress(): PlayerProgressState {
  const starterWeapon = { ...WEAPON_CATALOG.find((w) => w.id === 'wpn_espada_aprendiz')! };
  const starterArmor = { ...ARMOR_CATALOG.find((a) => a.id === 'arm_tunica_viajante')! };
  const initialAttrs: Attributes = {
    strength: 5,
    agility: 5,
    vitality: 5,
    energy: 4,
    luck: 5,
  };
  const initialSkills = INITIAL_CLASS_SKILLS.map((s) => ({ ...s }));
  const initialMasteries = createInitialMasteries();
  const initialEquippedArmor: Partial<Record<EquipmentSlot, string>> = {
    peitoral: starterArmor.id,
  };
  const initialArmorsOwned = [starterArmor];
  const initialStats = calculateDerivedStats(
    1,
    initialAttrs,
    starterWeapon,
    initialEquippedArmor,
    initialArmorsOwned,
    initialSkills,
    initialMasteries[starterWeapon.category]
  );

  return {
    level: 1,
    xp: 0,
    xpToNext: getXpForNextLevel(1),
    coins: 20,
    attributePoints: 3,
    skillPoints: 1,
    attributes: initialAttrs,
    hp: initialStats.maxHp,
    energy: initialStats.maxEnergy,
    equippedWeaponId: starterWeapon.id,
    transmogCategory: null,
    equippedArmor: initialEquippedArmor,
    weaponsOwned: [starterWeapon],
    armorsOwned: initialArmorsOwned,
    consumables: INITIAL_CONSUMABLES.map((c) => ({ ...c })),
    masteries: initialMasteries,
    activeClass: 'Espadachim',
    classSkills: initialSkills,
    skillRanks: {},
    trackedQuestId: 'q1_despertar',
    pinnedMapTarget: null,
    activeStandId: null,
    stands: INITIAL_STANDS.map((s) => ({ ...s })),
    activeFruitId: null,
    fruits: INITIAL_FRUITS.map((f) => ({ ...f })),
    quests: createInitialQuests(),
    discoveredRegions: ['Floresta de Eldoria'],
    openedChests: [],
    flags: {},
    killsTotal: 0,
    bossDefeated: false,
    chapter1Completed: false,
  };
}
