import { ComboHudSnapshot } from '../game/combat/ComboSystem';
import { AtmosphereHudState } from '../game/world/AtmosphereSystem';

export type GameScreenState = 'title' | 'loading' | 'playing' | 'paused' | 'gameover';

export type Rarity =
  | 'Comum'
  | 'Incomum'
  | 'Rara'
  | 'Épica'
  | 'Lendária'
  | 'Mítica'
  | 'Ancestral';

export type WeaponCategory =
  | 'Espadas Duplas'
  | 'Katana'
  | 'Espadão'
  | 'Lâminas Mágicas'
  | 'Cajado Arcano'
  | 'Grimório'
  | 'Lança'
  | 'Espada e Escudo'
  | 'Arco'
  | 'Armas Espirituais';

export type ArmorType = 'Leve' | 'Pesada' | 'Arcana' | 'Bestial';

export type OutfitId =
  | 'casual'
  | 'shadow_warrior'
  | 'celestial_knight'
  | 'arcane_warrior'
  | 'crimson_demon'
  | 'divine_guardian';

export type EquipmentSlot =
  | 'capacete'
  | 'peitoral'
  | 'luvas'
  | 'calcas'
  | 'botas'
  | 'anel'
  | 'colar'
  | 'capa'
  | 'amuleto';

export type CombatClassId =
  | 'Espadachim'
  | 'Guardião'
  | 'Berserker'
  | 'Assassino'
  | 'Atirador'
  | 'Arcanista'
  | 'Invocador';

export interface Attributes {
  strength: number;
  agility: number;
  vitality: number;
  energy: number;
  luck: number;
}

export interface DerivedStats {
  maxHp: number;
  maxEnergy: number;
  attackPower: number;
  magicPower: number;
  defense: number;
  moveSpeed: number;
  critChance: number;
  dodgeCooldownMs: number;
  attackSpeedMult: number;
  lootLuckBonusPct: number;
}

export interface WeaponItem {
  id: string;
  baseWeaponId?: string;
  name: string;
  category: WeaponCategory;
  rarity: Rarity;
  level: number;
  maxLevel: number;
  requiredLevel?: number;
  allowedClasses?: CombatClassId[];
  baseDamage: number;
  speedMult: number;
  range: number;
  critBonus: number;
  knockback: number;
  energyCostSpecial: number;
  element?: 'Físico' | 'Fogo' | 'Gelo' | 'Arcano' | 'Vazio' | 'Relâmpago' | 'Espiritual';
  specialName: string;
  specialDesc: string;
  specialPrimaryColor?: string;
  specialSecondaryColor?: string;
  description: string;
  awakened?: boolean;
  visualTint: number;
}

export interface ArmorItem {
  id: string;
  name: string;
  slot: EquipmentSlot;
  armorType: ArmorType;
  outfitId?: OutfitId;
  rarity: Rarity;
  requiredLevel?: number;
  allowedClasses?: CombatClassId[];
  defenseBonus: number;
  hpBonus: number;
  energyBonus: number;
  speedBonus: number;
  critBonus: number;
  luckBonus?: number;
  setName: string;
  description: string;
  visualTint: number;
}

export interface ConsumableItem {
  id: string;
  name: string;
  kind: 'heal_hp' | 'heal_energy' | 'material' | 'relic';
  amount: number;
  quantity: number;
  rarity: Rarity;
  description: string;
}

export interface WeaponMasteryState {
  category: WeaponCategory;
  level: number;
  xp: number;
  xpToNext: number;
  unlockedPassives: string[];
  awakened: boolean;
}

export interface ClassSkillNode {
  id: string;
  classId: CombatClassId;
  name: string;
  description: string;
  cost: number;
  unlocked: boolean;
  bonusType: 'damage' | 'crit' | 'defense' | 'energyCost' | 'speed' | 'standPower';
  bonusValue: number;
}

export type SkillKind = 'active' | 'passive';
export type SkillIconKind =
  | 'shield_bash'
  | 'steel_stance'
  | 'combo_strike'
  | 'unstoppable_charge'
  | 'aegis_quake'
  | 'multi_arrow'
  | 'hawk_eye'
  | 'wind_step'
  | 'spike_trap'
  | 'astral_arrow'
  | 'elemental_orbs'
  | 'arcane_flow'
  | 'gravity_prison'
  | 'elemental_burst'
  | 'meteor_rain'
  | 'sword_cross'
  | 'blade_dance'
  | 'rage_cleave'
  | 'shadow_blink'
  | 'spirit_nova';

export interface SkillTreeNodeDef {
  id: string;
  classId: CombatClassId;
  branch: string;
  tier: 1 | 2 | 3;
  kind: SkillKind;
  icon: SkillIconKind;
  name: string;
  description: string;
  requiredLevel: number;
  prerequisiteId?: string;
  maxRank: number;
  energyCost: number;
  cooldownSec: number;
  basePowerMult: number;
  perRankPowerMult: number;
  effectLabel: string;
  primaryColor: string;
  secondaryColor: string;
  passiveBonusType?: 'damage' | 'crit' | 'defense' | 'energyCost' | 'speed' | 'standPower' | 'range';
  passiveBonusPerRank?: number;
}

export interface ActiveSkillHudSlot {
  skillId: string;
  keyLabel: '3' | '4' | '5';
  name: string;
  icon: SkillIconKind;
  rank: number;
  energyCost: number;
  cooldownPct: number;
  primaryColor: string;
  secondaryColor: string;
}

export interface MapDestinationPin {
  x: number;
  y: number;
  label: string;
  region?: string;
  questId?: string;
}

export type StandArchetypeId =
  | 'caos'
  | 'ordem'
  | 'vazio'
  | 'eclipse'
  | 'divino'
  | 'cronos'
  | 'tempestade'
  | 'fenix'
  | 'abismo';

export interface StandData {
  id: string;
  archetypeId?: StandArchetypeId;
  name: string;
  archetype: string;
  unlocked: boolean;
  level: number;
  xp: number;
  powerBonus: number;
  skillName?: string;
  skillDesc?: string;
  ultimateName: string;
  ultimateDesc: string;
  color: number;
  secondaryColor?: number;
  description: string;
}

export interface FruitData {
  id: string;
  name: string;
  element: string;
  dungeonName: string;
  rumor: string;
  unlocked: boolean;
  masteryLevel: number;
  abilityName: string;
  abilityDesc: string;
  color: number;
}

export type QuestStatus = 'available' | 'active' | 'completed';

export interface QuestObjective {
  id: string;
  description: string;
  type: 'talk' | 'kill' | 'collect' | 'interact' | 'equip' | 'boss';
  targetId: string;
  current: number;
  required: number;
}

export interface QuestReward {
  xp: number;
  coins: number;
  items?: string[];
  unlockSkillPoint?: number;
  unlockFeature?: string;
}

export interface QuestData {
  id: string;
  chapter: number;
  order: number;
  title: string;
  giver: NpcId;
  category: 'Principal' | 'Dungeon' | 'Secundária';
  summary: string;
  status: QuestStatus;
  abandonable?: boolean;
  objectives: QuestObjective[];
  rewards: QuestReward;
}

export type NpcId = 'lyra' | 'borin' | 'eron' | 'explorer' | 'manifestation';

export interface DialogueChoice {
  label: string;
  nextNodeId?: string;
  action?:
    | 'close'
    | 'accept_quest'
    | 'complete_quest'
    | 'open_blacksmith'
    | 'open_equipment'
    | 'activate_altar'
    | 'enter_dungeon';
  questId?: string;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  speakerRole: string;
  portraitUrl: string;
  text: string;
  choices: DialogueChoice[];
}

export type CameraPerspectiveMode = 'third_person' | 'first_person';
export type DeviceControlMode = 'auto' | 'pc' | 'mobile';
export type GraphicsQuality = 'auto' | 'high' | 'medium' | 'low';

export type ControlActionId =
  | 'moveUp'
  | 'moveDown'
  | 'moveLeft'
  | 'moveRight'
  | 'sprint'
  | 'attack'
  | 'heavy'
  | 'jump'
  | 'roll'
  | 'dodge'
  | 'interact'
  | 'special'
  | 'stand'
  | 'standAttack'
  | 'standUltimate'
  | 'fruit'
  | 'fruitSpecial'
  | 'potion'
  | 'skill1'
  | 'skill2'
  | 'skill3'
  | 'skillsMenu'
  | 'inventoryMenu'
  | 'statusMenu'
  | 'powersMenu'
  | 'questsMenu'
  | 'mapMenu'
  | 'cameraToggle';

export type KeybindMap = Record<ControlActionId, string>;

export interface AudioMixSettings {
  master: number;
  sfx: number;
  music: number;
  ambient: number;
  voice: number;
}

export interface GameSettings {
  muted: boolean;
  showTouchControls: 'auto' | 'always' | 'off';
  deviceMode?: DeviceControlMode;
  graphicsQuality?: GraphicsQuality;
  cameraShake: boolean;
  showDamageNumbers: boolean;
  cameraMode?: CameraPerspectiveMode;
  mouseSensitivity?: number;
  keybinds?: KeybindMap;
  audioMix?: AudioMixSettings;
  hudBottomCollapsed?: boolean;
}

export interface PlayerProgressState {
  level: number;
  xp: number;
  xpToNext: number;
  coins: number;
  attributePoints: number;
  skillPoints: number;
  attributes: Attributes;
  hp: number;
  energy: number;
  equippedWeaponId: string;
  transmogCategory: WeaponCategory | null;
  equippedArmor: Partial<Record<EquipmentSlot, string>>;
  weaponsOwned: WeaponItem[];
  armorsOwned: ArmorItem[];
  consumables: ConsumableItem[];
  masteries: Record<WeaponCategory, WeaponMasteryState>;
  activeClass: CombatClassId;
  classSkills: ClassSkillNode[];
  skillRanks?: Record<string, number>;
  trackedQuestId?: string | null;
  pinnedMapTarget?: MapDestinationPin | null;
  activeStandId: string | null;
  stands: StandData[];
  activeFruitId: string | null;
  fruits: FruitData[];
  quests: QuestData[];
  discoveredRegions: string[];
  openedChests: string[];
  flags: Record<string, boolean>;
  killsTotal: number;
  bossDefeated: boolean;
  chapter1Completed: boolean;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  level: number;
  xp: number;
  xpToNext: number;
  coins: number;
  regionName: string;
  inDungeon: boolean;
  inInterior?: boolean;
  interiorTitle?: string;
  dungeonRoom?: number;
  dungeonTotalRooms?: number;
  equippedWeapon: WeaponItem;
  equippedOutfitId: OutfitId;
  weaponMasteryLevel: number;
  potionsCount: number;
  activeQuest: QuestData | null;
  activeSkills?: ActiveSkillHudSlot[];
  pinnedMapTarget?: MapDestinationPin | null;
  standActive: boolean;
  standTransformed?: boolean;
  standTransformRemainingSec?: number;
  standTransformDurationSec?: number;
  standCooldownPct: number;
  standAttackCooldownPct: number;
  standUltimateCooldownPct?: number;
  standName: string | null;
  fruitName: string | null;
  fruitCooldownPct: number;
  fruitSpecialCooldownPct?: number;
  specialCooldownPct: number;
  dodgeCooldownPct: number;
  interactPrompt: string | null;
  bossState: {
    name: string;
    hp: number;
    maxHp: number;
    phase: number;
  } | null;
  prologue?: {
    active: boolean;
    bossName: string;
    bossHp: number;
    bossMaxHp: number;
    learnedSteps: {
      attack: boolean;
      heavy: boolean;
      roll: boolean;
      dodge: boolean;
      jump: boolean;
      special: boolean;
      stand: boolean;
    };
  };
  notificationBanner: string | null;
  atmosphere: AtmosphereHudState;
  combo?: ComboHudSnapshot;
  minimap: {
    playerX: number;
    playerY: number;
    facingX: number;
    facingY: number;
    worldWidth: number;
    worldHeight: number;
    interiorBounds?: { minX: number; minY: number; maxX: number; maxY: number; accent: string; kind?: string };
    npcs: Array<{ x: number; y: number; name: string }>;
    enemies: Array<{ x: number; y: number; isBoss: boolean }>;
    landmarks: Array<{ x: number; y: number; kind: 'crystal' | 'portal' }>;
    chests?: Array<{ id: string; x: number; y: number; used: boolean; label: string }>;
  };
}

export interface SaveGameData {
  version: number;
  savedAt: string;
  playerX: number;
  playerY: number;
  progress: PlayerProgressState;
  settings: GameSettings;
}
