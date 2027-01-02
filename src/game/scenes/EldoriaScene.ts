import { LAVA_TICK_SECONDS, lavaDamage, liquidAt, type Liquid } from '../world/Liquids';
import { signatureAttack, type BossElement } from '../world/BossAttacks';
import { BARKS } from '../audio/barks';
import { voiceIdFor } from '../audio/voiceKey';
import Phaser from 'phaser';
import {
  ARMOR_CATALOG,
  RARITY_COLORS,
  RARITY_ORDER,
  WEAPON_CATALOG,
  computeLuckLootMultipliers,
  pickRandomDropRarity,
  rollWeaponVariant,
} from '../../data/items';
import {
  advanceQuestObjective,
  calculateDerivedStats,
  completePrologueInProgress,
  computeAttackDamage,
  getEffectiveTrackedQuest,
  grantMasteryXp,
  grantXpToProgress,
  isQuestReadyToTurnIn,
} from '../../data/progression';
import {
  computePassiveSkillBonuses,
  computeSkillPowerMultiplier,
  getEquippedActiveSkills,
  getSkillDef,
  getSkillRank,
} from '../../data/skills';
import {
  DEFAULT_KEYBINDS,
  computeWorldAimVector,
  doesCodeMatchBinding,
  normalizeKeybinds,
} from '../../data/controlsConfig';
import {
  CameraPerspectiveMode,
  ControlActionId,
  EquipmentSlot,
  DerivedStats,
  HudSnapshot,
  KeybindMap,
  NpcId,
  PlayerProgressState,
  Rarity,
  StandArchetypeId,
  WeaponCategory,
} from '../../types/game';
import { BgmThemeId, soundEngine } from '../audio/SoundEngine';
import {
  aimProjectileAtNearestEnemy,
  computeArrowBallisticVz,
  stepBallisticProjectile,
} from '../combat/ProjectilePhysics';
import {
  TimingGrade,
  WeaponFinisherSpec,
  advanceComboSequence,
  createInitialComboState,
  formatTimingGradeLabel,
  getComboHudSnapshot,
  tickComboState,
} from '../combat/ComboSystem';
import {
  Point2D,
  WeaponTrailProfile,
  computeArcSmearPolygon,
  computeBowReleaseWake,
  computeSpearThrustGeometry,
  computeStaffArcaneRibbon,
  getWeaponTrailProfile,
} from '../combat/WeaponTrailSystem';
import {
  ActiveStatusEffect,
  STATUS_EFFECT_SPECS,
  StatusEffectKind,
  applyStatusEffect,
  computeStatusPotency,
  getDominantStatusTint,
  resolveStatusEffectFromElement,
  tickStatusEffects,
} from '../combat/StatusEffectSystem';
import {
  DEOOR_ANIM_SPECS,
  DEOOR_DIRS,
  DeoorDir8,
  buildDeoorDynamicSpritesheet,
  getDeoorAppearanceFromProgress,
  getDeoorAppearanceKey,
  getDeoorFrameIndex,
  registerDeoorAnimations,
  resolveOutfitIdFromArmor,
} from '../sprites/DeoorSpriteBuilder';
import { generateAllGameAssets } from '../sprites/PixelArtGenerator';
import {
  WORLD_CHUNK_GRID,
  buildSingleWorldChunk,
  getGroundChunkCoordsAtWorldPx,
} from '../sprites/PixelArtTilesAndProps';
import { STAND_VISUAL_SPECS } from '../sprites/StandSpriteBuilder';
import { getWeaponDesignSpec } from '../weapons/WeaponDesignSystem';
import {
  DungeonInteriorLayout,
  generateDungeonInterior,
} from '../world/DungeonGenerator';
import {
  DungeonInteriorKind,
  ELDORIA_REGION_LIST,
  EldoriaWorldData,
  MAP_COLS,
  MAP_ROWS,
  TILE_SIZE,
  buildEldoriaWorld,
  getRegionNameAt,
} from '../world/EldoriaMap';
import {
  STAND_HOLD_THRESHOLD_MS,
  StandKinematicState,
  computeStandTransformDamageMult,
  computeStandTransformDurationSec,
  createInitialStandKinematic,
  getStandAbilitySpec,
  stepStandKinematic,
  triggerStandDashStrike,
  triggerStandSummon,
  triggerStandUltimate,
} from '../world/StandSystem';
import {
  DAY_CYCLE_DURATION_SECONDS,
  DEFAULT_START_CYCLE,
  WeatherKind,
  advanceAtmosphereCycle,
  computeAtmosphereOverlay,
  computeWeatherParticleConfig,
  formatGameClock,
  getTimePhase,
  isBloodMoonActive,
  parseAtmosphereQueryParams,
  pickNextWeather,
} from '../world/AtmosphereSystem';
import {
  resolveAmbientRoutine,
  resolveAmbientRoutineWaypoints,
  resolveNpcRoutine,
} from '../world/NpcScheduleSystem';
import {
  CAMERA_MODE_PRESETS,
  clampCameraZoom,
  clampFirstPersonPitch,
  computeCameraLookAheadOffset,
} from '../world/CameraPerspective';
import {
  World3DFloatingPopup,
  World3DFruitFxEvent,
  World3DGroundMark,
  World3DLandmark,
  World3DLootDropRef,
  World3DPropRef,
  World3DSyncState,
} from '../three/World3DOverlay';
import {
  CharacterAnimState,
  resolveRigFacingYaw,
} from '../three/Character3DBuilder';
import {
  WorldColliderIndex,
  buildWorldColliderIndex,
  isWorldPositionBlocked,
  resolveSweptMovement,
} from '../world/WorldCollision';

interface ActiveEnemy {
  id: string;
  kind:
    | 'slime'
    | 'wolf'
    | 'goblin'
    | 'goblin_archer'
    | 'ruin_guardian'
    | 'boss_guardian'
    | 'training_dummy'
    | 'void_guardian'
    | 'dungeon_flame_boss';
  name: string;
  sprite: Phaser.GameObjects.Sprite;
  hpBarBg?: Phaser.GameObjects.Rectangle;
  hpBarFill?: Phaser.GameObjects.Rectangle;
  hp: number;
  maxHp: number;
  damage: number;
  defense: number;
  speed: number;
  aggroRange: number;
  attackRange: number;
  xpReward: number;
  coinReward: number;
  spawnX: number;
  spawnY: number;
  vx: number;
  vy: number;
  state: 'idle' | 'chase' | 'windup' | 'recover' | 'dead';
  stateTimer: number;
  cooldownTimer: number;
  hitFlashTimer: number;
  telegraphGfx?: Phaser.GameObjects.Graphics;
  bossPhase: number;
  attackPatternIdx: number;
  chargeDirX: number;
  chargeDirY: number;
  respawnTimer: number;
  isDungeonEnemy?: boolean;
  statusEffects: ActiveStatusEffect[];
  statusParticleAccum: number;
  baseName?: string;
  baseMaxHp?: number;
  baseDamage?: number;
  isSkullVariant?: boolean;
}

interface ActiveLootDrop {
  id: number;
  kind: 'coins' | 'potion' | 'ore' | 'weapon' | 'armor';
  label: string;
  rarity?: Rarity;
  weaponId?: string;
  armorId?: string;
  amount: number;
  color: number;
  x: number;
  y: number;
  z: number;
  vz: number;
  vx: number;
  vy: number;
  life: number;
  sprite: Phaser.GameObjects.Sprite;
}

interface ActiveProjectile {
  sprite: Phaser.GameObjects.Sprite;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  isArrow: boolean;
  damage: number;
  dmgMult?: number;
  fromPlayer: boolean;
  life: number;
  aoeOnHit?: boolean;
  color: number;
  category?: WeaponCategory;
}

interface ActiveWeaponTrail {
  active: boolean;
  profile: WeaponTrailProfile;
  x: number;
  y: number;
  angle: number;
  range: number;
  step: number;
  isHeavy: boolean;
  elapsed: number;
  duration: number;
  flip: boolean;
}

interface ActiveNpc {
  id: NpcId;
  name: string;
  texKey: string;
  sprite: Phaser.GameObjects.Sprite;
  marker: Phaser.GameObjects.Text;
  qMark?: Phaser.GameObjects.Text;
  routineBadge: Phaser.GameObjects.Text;
  lanternImg: Phaser.GameObjects.Image;
  lanternGlow: Phaser.GameObjects.Image;
  umbrellaImg: Phaser.GameObjects.Image;
  statusLabel: string;
  facingRad?: number;
  isMoving?: boolean;
  scheduleKey?: string;
  waypointIdx?: number;
  waitTimer?: number;
  currentTask?: string;
}

interface ActiveInteractable {
  id: string;
  kind:
    | 'chest'
    | 'fragment'
    | 'mechanism'
    | 'flame_portal'
    | 'void_altar'
    | 'awakening_stone'
    | 'tavern_door'
    | 'cave_door'
    | 'dungeon_door'
    | 'interior_exit';
  label: string;
  sprite: Phaser.GameObjects.Sprite;
  used: boolean;
  rewardCoins?: number;
  rewardItem?: string;
  interiorKind?: DungeonInteriorKind;
}

interface AmbientActorState {
  kind: 'villager_a' | 'villager_b' | 'farmer' | 'cow' | 'chicken';
  index: number;
  sprite: Phaser.GameObjects.Sprite;
  homeX: number;
  homeY: number;
  patrolRadius: number;
  vx: number;
  vy: number;
  timer: number;
  lanternImg?: Phaser.GameObjects.Image;
  lanternGlow?: Phaser.GameObjects.Image;
  umbrellaImg?: Phaser.GameObjects.Image;
  facingRad?: number;
  scheduleKey?: string;
  waypointIdx?: number;
  waitTimer?: number;
}

export interface EldoriaSceneBridge {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onOpenDialogue: (npcId: NpcId) => void;
  onProgressMutated: (progress: PlayerProgressState, x: number, y: number) => void;
  onGameOver: (victory: boolean, summary: { level: number; kills: number; coins: number; bossHpPct: number }) => void;
  onCutscene?: (info: { name: string; place: string; line: string } | null) => void;
  onStandSummon?: (standName: string, ultimateName: string, color: number) => void;
  onWorld3DSync?: (state: World3DSyncState) => void;
  onWorld3DSlash?: (x: number, y: number, angle: number, color: number, scale: number) => void;
  onScreenToWorldPx?: (clientX: number, clientY: number) => { x: number; y: number } | null;
}

/** Tempo do rolamento: o suficiente para o mergulho ser visto. */
const ROLL_SECONDS = 0.62;

export class EldoriaScene extends Phaser.Scene {
  private worldData!: EldoriaWorldData;
  private worldColliderIndex: WorldColliderIndex | null = null;
  private bridge!: EldoriaSceneBridge;
  private progress!: PlayerProgressState;
  private stats!: DerivedStats;

  private player!: Phaser.GameObjects.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private currentDeoorTexKey = 'deoor_sheet';
  private standSprite!: Phaser.GameObjects.Sprite;
  private standKinematic: StandKinematicState = createInitialStandKinematic('caos');
  private standActiveTimer = 0;
  private standTransformedTimer = 0;
  private standTransformDurationSec = 6.5;
  private standKeyDownAtMs = 0;
  private standKeyHoldTriggered = false;
  private keybinds: KeybindMap = { ...DEFAULT_KEYBINDS };
  private lastPointerClient: { x: number; y: number } | null = null;
  private lastPointerUsedForAim = false;
  private prologueGrantedTempStand = false;
  private inPrologue = false;
  private prologueEnding = false;
  private prologueSteps = {
    attack: false,
    heavy: false,
    roll: false,
    dodge: false,
    jump: false,
    special: false,
    stand: false,
  };

  private npcs: ActiveNpc[] = [];
  private enemies: ActiveEnemy[] = [];
  private lootDrops: ActiveLootDrop[] = [];
  private lootDropIdSeq = 1;
  private projectiles: ActiveProjectile[] = [];
  private interactables: ActiveInteractable[] = [];
  private world3DLandmarks: World3DLandmark[] = [];
  private propRefs: World3DPropRef[] = [];
  private waterfallSprites: Phaser.GameObjects.Sprite[] = [];
  private waterRippleSprites: Phaser.GameObjects.Sprite[] = [];
  private swayGrassSprites: Phaser.GameObjects.Sprite[] = [];
  private floatingPopups3D: World3DFloatingPopup[] = [];
  private floatingPopupIdSeq = 1;
  private fruitVfx3D: World3DFruitFxEvent[] = [];
  private fruitVfxIdSeq = 1;
  private lastNormVelX = 0;
  private lastNormVelY = 0;
  private fireflies: Array<{ spr: Phaser.GameObjects.Image; baseX: number; baseY: number; phase: number }> = [];

  private keysPressed = new Set<string>();
  private virtualMove = { x: 0, y: 0 };
  private facing: DeoorDir8 = 'up';
  private facingVec = { x: 0, y: -1 };

  private isSimulationPaused = false;
  private hitstopTimer = 0;
  private cameraTrauma = 0;
  private cameraMode: CameraPerspectiveMode = 'third_person';
  /** Mantém o herói virado para a mira logo após um golpe, mesmo andando. */
  private aimHoldUntilMs = 0;
  private targetCameraZoom = CAMERA_MODE_PRESETS.third_person.defaultZoom;
  private currentCameraZoom = CAMERA_MODE_PRESETS.third_person.defaultZoom;
  private smoothLookAheadX = 0;
  private smoothLookAheadY = CAMERA_MODE_PRESETS.third_person.followOffsetY;
  private uprightSprites: Array<{ sprite: Phaser.GameObjects.Sprite; baseScale: number; swaying?: boolean }> = [];

  private attackCooldown = 0;
  private actionAnimTimer = 0;
  private actionAnimDuration = 0.34;
  private lastActionFlip = false;
  private custom3DAnim: CharacterAnimState | null = null;
  private smoothMoveVec = { x: 0, y: 0 };
  private stepDustTimer = 0;
  private comboState = createInitialComboState();
  private comboTimingRingGfx?: Phaser.GameObjects.Graphics;
  private weaponTrailGfx?: Phaser.GameObjects.Graphics;
  private activeWeaponTrails: ActiveWeaponTrail[] = [];
  private statusParticleGfx?: Phaser.GameObjects.Graphics;
  private statusParticles: Array<{
    active: boolean;
    kind: StatusEffectKind;
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    size: number;
    seed: number;
  }> = [];
  private statusParticleCursor = 0;
  private activeSkillStatusOverride: StatusEffectKind | null = null;
  private dodgeTimer = 0;
  private rollTimer = 0;
  private dodgeCooldown = 0;
  private dodgeDir = { x: 0, y: 1 };
  private playerZ = 0;
  private playerVz = 0;
  private isJumping = false;
  /** Água (nadando) ou lava (queimando) sob o herói neste instante. */
  private liquid: Liquid | null = null;
  private lavaTick = 0;
  private swimHintShown = false;
  private invulnTimer = 0;
  private specialCooldown = 0;
  private activeSkillCooldowns: Record<string, number> = {};
  private activeTraps: Array<{
    x: number;
    y: number;
    radius: number;
    damageMult: number;
    life: number;
    gfx: Phaser.GameObjects.Graphics;
  }> = [];
  private standCooldown = 0;
  private standAttackCooldown = 0;
  private standUltimateCooldown = 0;
  private fruitCooldown = 0;
  private fruitSpecialCooldown = 0;
  private wallImpactCooldown = 0;
  private timeStopTimer = 0;
  private waterSplashCooldown = 0;
  private firstPersonYawRad = Math.PI;
  private firstPersonPitchRad = -0.16;
  private playerHitFlash = 0;
  private lanternGlows: Phaser.GameObjects.Image[] = [];
  private builtGroundChunkKeys = new Set<string>();
  private lastStreamChunkCoord = '';
  private flickerGlows: Array<{ img: Phaser.GameObjects.Image; baseAlpha: number; phase: number }> = [];
  private windmillBlades?: Phaser.GameObjects.Image;
  private fallingLeaves: Array<{
    spr: Phaser.GameObjects.Image;
    vx: number;
    vy: number;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  }> = [];
  private ambientActors: AmbientActorState[] = [];
  private butterflies: Array<{ spr: Phaser.GameObjects.Sprite; homeX: number; homeY: number; phase: number; speed: number }> = [];
  private smokePuffs: Array<{ spr: Phaser.GameObjects.Image; originX: number; originY: number; life: number; maxLife: number }> = [];
  private fountainSparkles: Array<{ spr: Phaser.GameObjects.Image; cx: number; cy: number; angle: number; radius: number; phase: number }> = [];

  private hudSyncTimer = 0;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private currentRegion = 'Floresta de Eldoria';

  // Dynamic Day-Night Cycle, Blood Moon Every 10 Nights & Layered Weather Atmosphere
  private dayCycleProgress = DEFAULT_START_CYCLE;
  private dayCount = 1;
  private isBloodMoon = false;
  private forceBloodMoonQuery = false;
  private currentWeather: WeatherKind = 'Limpo';
  private weatherTimer = 18;
  private bgmStarted = false;
  private ambientOverlay!: Phaser.GameObjects.Rectangle;
  private lightningOverlay!: Phaser.GameObjects.Rectangle;
  private lightningFlashAlpha = 0;
  private lightningCooldown = 5.5;
  private playerLanternGlow!: Phaser.GameObjects.Image;
  private farRainDrops: Array<{ gfx: Phaser.GameObjects.Rectangle; x: number; y: number; speed: number }> = [];
  private nearRainDrops: Array<{ gfx: Phaser.GameObjects.Rectangle; x: number; y: number; speed: number }> = [];
  private rainSplashes: Array<{ gfx: Phaser.GameObjects.Ellipse; life: number; maxLife: number }> = [];
  private rainSplashAccum = 0;
  private farSnowFlakes: Array<{ gfx: Phaser.GameObjects.Arc; x: number; y: number; speed: number; phase: number }> = [];
  private nearSnowFlakes: Array<{ gfx: Phaser.GameObjects.Arc; x: number; y: number; speed: number; phase: number }> = [];
  private fogBanks: Array<{ gfx: Phaser.GameObjects.Image; x: number; y: number; speed: number; scale: number; phase: number }> = [];

  // Roguelike Dungeon & Enterable Interior state
  private inDungeon = false;
  private activeInterior: DungeonInteriorKind | null = null;
  private activeLayout: DungeonInteriorLayout | null = null;
  private dungeonRoom = 1;
  private dungeonTotalRooms = 1;
  private savedOverworldPos = { x: 0, y: 0 };
  private dungeonGraphics?: Phaser.GameObjects.Graphics;
  private interiorGraphics?: Phaser.GameObjects.Graphics;
  private interiorSprite?: Phaser.GameObjects.Image;
  private interiorExits: ActiveInteractable[] = [];
  private interiorDecorSprites: Phaser.GameObjects.GameObject[] = [];

  private initialSpawnOverride: { x: number; y: number } | null = null;

  constructor() {
    super({ key: 'EldoriaScene' });
  }

  public configure(
    progress: PlayerProgressState,
    bridge: EldoriaSceneBridge,
    spawnPos?: { x: number; y: number },
    initialCameraMode: CameraPerspectiveMode = 'third_person'
  ): void {
    this.progress = progress;
    this.bridge = bridge;
    this.cameraMode = initialCameraMode;
    const preset = CAMERA_MODE_PRESETS[initialCameraMode];
    this.targetCameraZoom = preset.defaultZoom;
    this.currentCameraZoom = preset.defaultZoom;
    this.smoothLookAheadY = preset.followOffsetY;
    if (spawnPos) {
      this.initialSpawnOverride = spawnPos;
    }
  }

  public setCameraMode(mode: CameraPerspectiveMode): void {
    if (this.cameraMode === mode) return;
    this.cameraMode = mode;
    const preset = CAMERA_MODE_PRESETS[mode];
    this.targetCameraZoom = preset.defaultZoom;
    if (mode === 'first_person') this.firstPersonPitchRad = -0.16;
    this.applyCameraModeToEntities();
  }

  public adjustFirstPersonLook(dyawRad: number, dpitchRad: number): void {
    this.firstPersonYawRad += dyawRad;
    this.firstPersonPitchRad = clampFirstPersonPitch(this.firstPersonPitchRad + dpitchRad);
    if (this.cameraMode === 'first_person') {
      const fx = Math.sin(this.firstPersonYawRad);
      const fy = Math.cos(this.firstPersonYawRad);
      this.facingVec = { x: fx, y: fy };
      this.updateFacingFromVec(fx, fy);
    }
  }

  public getFirstPersonAngles(): { yawRad: number; pitchRad: number } {
    return {
      yawRad: this.firstPersonYawRad,
      pitchRad: this.firstPersonPitchRad,
    };
  }

  public getCameraMode(): CameraPerspectiveMode {
    return this.cameraMode;
  }

  private registerUprightSprite(
    sprite: Phaser.GameObjects.Sprite,
    baseScale: number,
    swaying = false
  ): void {
    this.uprightSprites.push({ sprite, baseScale, swaying });
    this.applyUprightSpritePose(sprite, baseScale, swaying);
  }

  private applyUprightSpritePose(
    sprite: Phaser.GameObjects.Sprite,
    baseScale: number,
    swaying = false
  ): void {
    const preset = CAMERA_MODE_PRESETS[this.cameraMode];
    sprite.setScale(baseScale, baseScale * preset.spriteScaleYBoost);
    if (!swaying) {
      sprite.setAngle(preset.spriteCounterAngleDeg);
    }
  }

  private applyCameraModeToEntities(): void {
    const preset = CAMERA_MODE_PRESETS[this.cameraMode];
    for (const entry of this.uprightSprites) {
      if (!entry.sprite.scene) continue;
      entry.sprite.setScale(entry.baseScale, entry.baseScale * preset.spriteScaleYBoost);
      if (!entry.swaying) {
        entry.sprite.setAngle(preset.spriteCounterAngleDeg);
      }
    }
  }

  public create(): void {
    generateAllGameAssets(this);
    this.worldData = buildEldoriaWorld();
    this.worldColliderIndex = buildWorldColliderIndex(this.worldData);

    const worldW = MAP_COLS * TILE_SIZE;
    const worldH = MAP_ROWS * TILE_SIZE;
    this.builtGroundChunkKeys.clear();
    this.lastStreamChunkCoord = '';

    // 2.5D Pixel-Art World Props (trees, sakura, bridge piers, buildings, angel fountain, caves, crystals, stalls, fences, pagodas, bamboo, coral, giant mushrooms)
    const propTexMap: Record<string, { tex: string; scale: number; originY: number }> = {
      tree: { tex: 'prop_tree', scale: 0.92, originY: 0.86 },
      tree_sakura: { tex: 'prop_tree_sakura', scale: 0.95, originY: 0.86 },
      pine: { tex: 'prop_pine', scale: 0.9, originY: 0.88 },
      tree_void: { tex: 'prop_tree_void', scale: 0.92, originY: 0.86 },
      bamboo_stalk: { tex: 'prop_bamboo_stalk', scale: 0.96, originY: 0.88 },
      giant_mushroom: { tex: 'prop_giant_mushroom', scale: 0.95, originY: 0.86 },
      coral_reef: { tex: 'prop_coral_reef', scale: 0.86, originY: 0.84 },
      pagoda: { tex: 'prop_pagoda', scale: 1.04, originY: 0.86 },
      crystal_amber: { tex: 'prop_crystal_amber', scale: 0.86, originY: 0.88 },
      pillar: { tex: 'prop_pillar', scale: 0.68, originY: 0.86 },
      house: { tex: 'prop_house', scale: 0.98, originY: 0.86 },
      tavern: { tex: 'prop_tavern', scale: 1.12, originY: 0.86 },
      house_red: { tex: 'prop_house_red', scale: 0.98, originY: 0.86 },
      forge: { tex: 'prop_forge', scale: 0.82, originY: 0.84 },
      fountain: { tex: 'prop_fountain', scale: 1.05, originY: 0.72 },
      bridge_pier: { tex: 'prop_bridge_pier', scale: 0.9, originY: 0.88 },
      stall_red: { tex: 'prop_stall_red', scale: 0.88, originY: 0.84 },
      stall_blue: { tex: 'prop_stall_blue', scale: 0.88, originY: 0.84 },
      windmill: { tex: 'prop_windmill', scale: 1.0, originY: 0.88 },
      watchtower: { tex: 'prop_watchtower', scale: 0.92, originY: 0.88 },
      fortress_wall_h: { tex: 'prop_fortress_wall_h', scale: 0.98, originY: 0.86 },
      fortress_wall_v: { tex: 'prop_fortress_wall_v', scale: 0.98, originY: 0.88 },
      fortress_tower: { tex: 'prop_fortress_tower', scale: 1.0, originY: 0.88 },
      fortress_gate_h: { tex: 'prop_fortress_gate_h', scale: 1.04, originY: 0.86 },
      fortress_gate_v: { tex: 'prop_fortress_gate_v', scale: 1.04, originY: 0.86 },
      ruin_tower: { tex: 'prop_ruin_tower', scale: 0.92, originY: 0.88 },
      ruin_arch: { tex: 'prop_ruin_arch', scale: 0.98, originY: 0.86 },
      cave_mouth: { tex: 'prop_cave_mouth', scale: 1.02, originY: 0.84 },
      fishing_cabin: { tex: 'prop_fishing_cabin', scale: 0.92, originY: 0.86 },
      rowboat: { tex: 'prop_rowboat', scale: 0.82, originY: 0.65 },
      tent_camp: { tex: 'prop_tent_camp', scale: 0.92, originY: 0.84 },
      tent_desert: { tex: 'prop_tent_desert', scale: 0.94, originY: 0.86 },
      crystal_violet: { tex: 'prop_crystal_violet', scale: 0.82, originY: 0.88 },
      frost_crystal: { tex: 'prop_frost_crystal', scale: 0.86, originY: 0.88 },
      obsidian_spire: { tex: 'prop_obsidian_spire', scale: 0.92, originY: 0.88 },
      palm: { tex: 'prop_palm', scale: 0.92, originY: 0.88 },
      cactus: { tex: 'prop_cactus', scale: 0.82, originY: 0.86 },
      portal_dungeon: { tex: 'prop_portal_dungeon', scale: 0.92, originY: 0.86 },
      bush: { tex: 'prop_bush', scale: 0.78, originY: 0.84 },
      rock: { tex: 'prop_rock', scale: 0.78, originY: 0.84 },
      mushroom: { tex: 'prop_mushroom', scale: 0.72, originY: 0.85 },
      hay: { tex: 'prop_hay', scale: 0.78, originY: 0.82 },
      fence_h: { tex: 'prop_fence_h', scale: 0.85, originY: 0.85 },
      fence_v: { tex: 'prop_fence_v', scale: 0.85, originY: 0.85 },
      lantern: { tex: 'prop_lantern', scale: 0.7, originY: 0.86 },
      signpost: { tex: 'prop_signpost', scale: 0.68, originY: 0.86 },
    };

    for (let idx = 0; idx < this.worldData.props.length; idx++) {
      const p = this.worldData.props[idx];
      const px = p.tx * TILE_SIZE + 16;
      const py = p.ty * TILE_SIZE + 24;
      const meta = propTexMap[p.kind] ?? { tex: 'prop_bush', scale: 0.6, originY: 0.84 };
      const spr = this.add.sprite(px, py, meta.tex).setOrigin(0.5, meta.originY).setScale(meta.scale);
      spr.setDepth(p.kind === 'rowboat' ? 3 : py);
      const isFlatGroundProp = p.kind === 'rowboat';
      this.propRefs.push({
        kind: p.kind,
        sprite: spr,
        sway: Boolean(p.sway),
        isFlatGround: isFlatGroundProp,
      });
      if (!isFlatGroundProp) {
        this.registerUprightSprite(spr, meta.scale, Boolean(p.sway));
      }

      // Gentle wind sway on trees
      if (p.sway) {
        const baseAng = CAMERA_MODE_PRESETS[this.cameraMode].spriteCounterAngleDeg;
        this.tweens.add({
          targets: spr,
          angle: { from: baseAng - 1.1, to: baseAng + 1.1 },
          duration: 2100 + (idx % 5) * 320,
          yoyo: true,
          repeat: -1,
          delay: (idx % 7) * 180,
          ease: 'Sine.easeInOut',
        });
      }

      // Street lantern & bridge pier warm halo glow
      if (p.kind === 'lantern' || p.kind === 'bridge_pier') {
        const lGlow = this.add
          .image(px, py - (p.kind === 'bridge_pier' ? 34 : 24), 'fx_sun_glow')
          .setScale(p.kind === 'bridge_pier' ? 0.92 : 0.8)
          .setTint(0xfbbf24)
          .setAlpha(0.22)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(2);
        this.lanternGlows.push(lGlow);
      }
    }

    // Animated Environment Features (Waterfalls, Windmill Blades, Shimmering Water, Swaying Grass, Crystals, Falling Leaves, Animals & Villagers)
    this.createWorldAnimations(worldW, worldH);

    // Interactables
    for (const inter of this.worldData.interactables) {
      const ix = inter.tx * TILE_SIZE + 16;
      const iy = inter.ty * TILE_SIZE + 16;
      const alreadyUsed =
        (inter.kind === 'chest' && this.progress.openedChests.includes(inter.id)) ||
        (inter.kind === 'fragment' && this.progress.flags[inter.id]) ||
        (inter.kind === 'mechanism' && this.progress.flags.ancient_mechanism_done) ||
        (inter.kind === 'awakening_stone' && this.progress.flags.awakening_stone_done);

      let texKey = 'prop_chest_closed';
      if (inter.kind === 'chest') texKey = alreadyUsed ? 'prop_chest_open' : 'prop_chest_closed';
      else if (inter.kind === 'fragment') texKey = 'prop_fragment';
      else if (inter.kind === 'mechanism') texKey = 'prop_pillar';
      else if (inter.kind === 'flame_portal') texKey = 'prop_portal_flame';
      else if (inter.kind === 'void_altar') texKey = 'prop_portal_void';
      else if (inter.kind === 'awakening_stone') texKey = 'prop_awakening_stone';
      else if (inter.kind === 'tavern_door' || inter.kind === 'cave_door' || inter.kind === 'dungeon_door') {
        texKey = 'fx_pixel';
      }

      const spr = this.add.sprite(ix, iy, texKey).setScale(0.58).setDepth(iy);
      if (inter.kind === 'tavern_door' || inter.kind === 'cave_door' || inter.kind === 'dungeon_door') {
        spr.setVisible(false);
      }
      if (inter.kind === 'fragment' && alreadyUsed) {
        spr.setVisible(false);
      }
      if (inter.kind === 'mechanism') {
        spr.setTint(alreadyUsed ? 0x4ade80 : 0x38bdf8);
      }
      if (inter.kind === 'awakening_stone' && alreadyUsed) {
        spr.setTint(0x64748b);
      }

      this.interactables.push({
        id: inter.id,
        kind: inter.kind,
        label: inter.label,
        sprite: spr,
        used: Boolean(alreadyUsed),
        rewardCoins: inter.rewardCoins,
        rewardItem: inter.rewardItem,
        interiorKind: inter.interiorKind,
      });

      if (
        inter.kind === 'flame_portal' ||
        inter.kind === 'void_altar' ||
        inter.kind === 'mechanism' ||
        inter.kind === 'awakening_stone' ||
        inter.kind === 'fragment'
      ) {
        this.world3DLandmarks.push({
          id: `lm_${inter.id}`,
          x: ix,
          y: iy - 22,
          kind:
            inter.kind === 'flame_portal' || inter.kind === 'void_altar'
              ? 'portal'
              : inter.kind === 'fragment'
              ? 'fragment'
              : 'crystal_pillar',
          color:
            inter.kind === 'flame_portal'
              ? 0xf97316
              : inter.kind === 'void_altar'
              ? 0xa855f7
              : inter.kind === 'awakening_stone'
              ? 0xfacc15
              : 0x38bdf8,
          active: !alreadyUsed || inter.kind === 'flame_portal' || inter.kind === 'void_altar',
        });
      }
    }

    // Core 3D landmarks in Valdora (Fountain Crystal & Borin Forge Weapon Shrine)
    this.world3DLandmarks.push(
      {
        id: 'valdora_fountain_crystal',
        x: 49 * TILE_SIZE + 16,
        y: 31 * TILE_SIZE - 34,
        kind: 'fountain_crystal',
        color: 0x38bdf8,
        active: true,
      },
      {
        id: 'valdora_forge_weapon_shrine',
        x: 56 * TILE_SIZE + 16,
        y: 33 * TILE_SIZE - 26,
        kind: 'forge_weapon',
        color: 0xfacc15,
        active: true,
      }
    );

    // NPCs com rotinas vivas (dia/noite/chuva), lanternas e guarda-chuvas
    const npcTex: Record<NpcId, string> = {
      lyra: 'npc_lyra',
      borin: 'npc_borin',
      eron: 'npc_eron',
      explorer: 'npc_explorer',
      manifestation: 'npc_eron',
    };
    const initialPhase = getTimePhase(this.dayCycleProgress);
    for (const n of this.worldData.npcs) {
      const initPlan = resolveNpcRoutine(n.id, initialPhase, this.currentWeather);
      const nx = initPlan.targetTx * TILE_SIZE + 16;
      const ny = initPlan.targetTy * TILE_SIZE + 16;
      const texKey = npcTex[n.id];
      const sprite = this.add.sprite(nx, ny, texKey, 0).setOrigin(0.5, 0.82).setScale(0.58).setDepth(ny);
      this.registerUprightSprite(sprite, 0.58);
      sprite.play(`${texKey}_idle`);

      const marker = this.add
        .text(nx, ny - 44, n.name.split(' ')[0], {
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fef08a',
          stroke: '#090d16',
          strokeThickness: 3.5,
        })
        .setOrigin(0.5)
        .setDepth(9999);

      const routineBadge = this.add
        .text(nx, ny - 57, initPlan.statusLabel, {
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#bae6fd',
          stroke: '#090d16',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(9999);

      let qMark: Phaser.GameObjects.Text | undefined;
      if (n.id === 'lyra' || n.id === 'borin' || n.id === 'eron' || n.id === 'explorer') {
        qMark = this.add
          .text(nx, ny - 71, '!', {
            fontFamily: 'Cinzel, serif',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#facc15',
            stroke: '#451a03',
            strokeThickness: 4,
          })
          .setOrigin(0.5)
          .setDepth(9999);
      }

      const lanternGlow = this.add
        .image(nx + 11, ny - 14, 'fx_sun_glow')
        .setScale(0.65)
        .setTint(0xfbbf24)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setVisible(initPlan.carryLantern)
        .setDepth(3);

      const lanternImg = this.add
        .image(nx + 11, ny - 13, 'fx_held_lantern')
        .setScale(0.84)
        .setVisible(initPlan.carryLantern)
        .setDepth(ny + 2);

      const umbrellaImg = this.add
        .image(nx, ny - 34, 'fx_pixel_umbrella')
        .setScale(0.96)
        .setVisible(initPlan.carryUmbrella)
        .setDepth(ny + 4);

      this.npcs.push({
        id: n.id,
        name: n.name,
        texKey,
        sprite,
        marker,
        qMark,
        routineBadge,
        lanternImg,
        lanternGlow,
        umbrellaImg,
        statusLabel: initPlan.statusLabel,
      });
    }

    const warpParam =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('warp') : null;
    const warpSpots: Record<string, { tx: number; ty: number }> = {
      village: { tx: 49, ty: 26 },
      tavern: { tx: 49, ty: 23 },
      farms: { tx: 59, ty: 58 },
      mountains: { tx: 85, ty: 12 },
      cave: { tx: 87, ty: 10 },
      darkforest: { tx: 78, ty: 32 },
      lake: { tx: 22, ty: 32 },
      ruins: { tx: 18, ty: 11 },
      ice: { tx: 118, ty: 12 },
      desert: { tx: 118, ty: 45 },
      volcano: { tx: 84, ty: 81 },
      south: { tx: 22, ty: 87 },
      costa: { tx: 147, ty: 44 },
      cristais: { tx: 42, ty: 108 },
      magma: { tx: 146, ty: 88 },
      galope: { tx: 184, ty: 146 },
      glacier: { tx: 372, ty: 56 },
      astral: { tx: 428, ty: 112 },
      abyssal: { tx: 418, ty: 286 },
      sky: { tx: 108, ty: 318 },
      bamboo: { tx: 556, ty: 78 },
      canyon: { tx: 662, ty: 94 },
      mushroom: { tx: 562, ty: 266 },
      coral: { tx: 658, ty: 316 },
      lotus: { tx: 88, ty: 446 },
      lavender: { tx: 376, ty: 454 },
      oasis: { tx: 556, ty: 452 },
    };
    const warpDest = warpParam ? warpSpots[warpParam] : undefined;

    this.inPrologue = !this.progress.flags.prologueCompleted && !this.initialSpawnOverride && !warpParam;
    this.prologueEnding = false;
    this.prologueSteps = {
      attack: false,
      heavy: false,
      roll: false,
      dodge: false,
      jump: false,
      special: false,
      stand: false,
    };

    const startX = this.inPrologue
      ? 76 * TILE_SIZE + 16
      : this.initialSpawnOverride?.x ??
        (warpDest ? warpDest.tx : this.worldData.playerSpawn.tx) * TILE_SIZE + 16;
    const startY = this.inPrologue
      ? 35 * TILE_SIZE + 16
      : this.initialSpawnOverride?.y ??
        (warpDest ? warpDest.ty : this.worldData.playerSpawn.ty) * TILE_SIZE + 16;
    this.ensureGroundChunksNear(startX, startY);

    // Enemies
    for (const sp of this.worldData.enemies) {
      if (sp.kind === 'boss_guardian' && this.progress.bossDefeated) continue;
      const ex = sp.tx * TILE_SIZE + 16;
      const ey = sp.ty * TILE_SIZE + 16;
      if (this.inPrologue && Math.hypot(ex - startX, ey - startY) < 420) continue;
      this.spawnEnemy(sp.id, sp.kind, ex, ey);
    }

    if (this.inPrologue) {
      const hasStand = this.progress.stands.some((s) => s.unlocked);
      if (!hasStand && this.progress.stands.length > 0) {
        this.progress.stands[0].unlocked = true;
        this.progress.activeStandId = this.progress.stands[0].id;
        this.prologueGrantedTempStand = true;
      }
      this.spawnEnemy('prologue_sovereign', 'boss_guardian', 76 * TILE_SIZE + 16, 30 * TILE_SIZE + 16, false, {
        customName: 'Soberano do Eclipse',
        maxHp: 99999,
        damage: 22,
      });
    }
    this.playerShadow = this.add
      .ellipse(startX, startY + 2, 28, 12, 0x050811, 0.45)
      .setDepth(startY - 2);
    this.comboTimingRingGfx = this.add.graphics().setDepth(startY - 1);
    this.weaponTrailGfx = this.add.graphics().setDepth(9952);
    this.statusParticleGfx = this.add.graphics().setDepth(9958);
    this.statusParticles = Array.from({ length: 180 }, () => ({
      active: false,
      kind: 'burn' as StatusEffectKind,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.4,
      size: 2,
      seed: 0,
    }));
    this.statusParticleCursor = 0;
    this.activeWeaponTrails = [];
    this.player = this.add.sprite(startX, startY, 'deoor_sheet', 0).setOrigin(0.5, 0.875).setScale(0.62);
    this.registerUprightSprite(this.player, 0.62);
    this.refreshDeoorAppearance();
    this.player.play(`${this.currentDeoorTexKey}_idle_down`);
    this.player.setDepth(startY);

    // Stand Sprite (hidden until summoned, muscular humanoid Stand with semi-opaque spiritual presence)
    const initStand =
      this.progress.stands.find((s) => s.id === this.progress.activeStandId) ?? this.progress.stands[0];
    const initArch: StandArchetypeId = initStand?.archetypeId ?? 'caos';
    const initSpec = STAND_VISUAL_SPECS[initArch];
    this.standKinematic = createInitialStandKinematic(initArch);
    this.standSprite = this.add
      .sprite(startX - 24, startY - 12, initSpec.textureKey, 1)
      .setOrigin(0.5, 0.78)
      .setScale(0.68)
      .setAlpha(0.68)
      .setVisible(false);
    this.registerUprightSprite(this.standSprite, 0.68);
    this.standSprite.play(`stand_${initArch}_guard`);

    // Ambient Sunbeams & Mystical Region Halos
    const glowSpots = [
      { x: 26 * TILE_SIZE, y: 27 * TILE_SIZE, s: 1.35, color: 0xfde047, a: 0.14 },
      { x: 49 * TILE_SIZE, y: 31 * TILE_SIZE, s: 1.75, color: 0xfbbf24, a: 0.16 },
      { x: 78 * TILE_SIZE, y: 31 * TILE_SIZE, s: 1.5, color: 0x38bdf8, a: 0.18 },
      { x: 91 * TILE_SIZE, y: 40 * TILE_SIZE, s: 1.9, color: 0xa855f7, a: 0.2 },
    ];
    for (const gs of glowSpots) {
      this.add
        .image(gs.x, gs.y, 'fx_sun_glow')
        .setScale(gs.s)
        .setTint(gs.color)
        .setAlpha(gs.a)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(2);
    }

    // Ambient Glowing Fireflies & Mana Motes across expanded 240x176 Eldoria
    for (let i = 0; i < 95; i++) {
      const fx = 160 + ((i * 397) % (worldW - 320));
      const fy = 160 + ((i * 251) % (worldH - 320));
      const isVoidZone = fx > 67 * TILE_SIZE && fy < 50 * TILE_SIZE;
      const isWaterZone = fx < 26 * TILE_SIZE && fy > 22 * TILE_SIZE && fy < 45 * TILE_SIZE;
      const spr = this.add
        .image(fx, fy, 'fx_firefly')
        .setScale(0.75 + (i % 3) * 0.14)
        .setTint(isVoidZone ? 0xe879f9 : isWaterZone ? 0x7dd3fc : 0xfde047)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(9990);
      this.fireflies.push({ spr, baseX: fx, baseY: fy, phase: i * 0.7 });
    }

    // Câmera do Phaser: só acompanha a simulação
    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.centerOn(startX, startY);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);
    this.cameras.main.setZoom(this.currentCameraZoom);
    this.cameras.main.setFollowOffset(0, this.smoothLookAheadY);
    this.cameras.main.setVisible(false); // o Phaser só simula; quem desenha é o Three.js

    this.initAtmosphereSystem();
    this.recomputeStats();
    this.setupInputs();
    this.emitHud();
  }

  private initAtmosphereSystem(): void {
    const searchStr = typeof window !== 'undefined' ? window.location.search : '';
    const query = parseAtmosphereQueryParams(searchStr);
    this.dayCycleProgress = query.cycleProgress ?? DEFAULT_START_CYCLE;
    this.dayCount = query.dayCount ?? 1;
    this.forceBloodMoonQuery =
      typeof window !== 'undefined' &&
      ['1', 'true'].includes((new URLSearchParams(searchStr).get('bloodmoon') ?? '').toLowerCase().trim());
    const initPhase = getTimePhase(this.dayCycleProgress);
    this.isBloodMoon = Boolean(this.forceBloodMoonQuery || isBloodMoonActive(this.dayCount, initPhase));
    this.currentWeather = query.weather ?? 'Limpo';
    this.weatherTimer = query.weather ? 28 : 18;
    if (this.isBloodMoon) {
      this.applyBloodMoonToEnemies(true);
    }

    // Warm lantern aura around Deoor (active during Dusk/Night or Dungeons)
    this.playerLanternGlow = this.add
      .image(this.player.x, this.player.y, 'fx_sun_glow')
      .setScale(1.15)
      .setTint(0xfde047)
      .setAlpha(0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(3);

    // Camera-locked full-viewport Day-Night & Weather darkening overlay
    const overlayW = Math.max(2400, this.scale.width * 1.6);
    const overlayH = Math.max(1600, this.scale.height * 1.6);
    this.ambientOverlay = this.add
      .rectangle(this.scale.width / 2, this.scale.height / 2, overlayW, overlayH, 0x091026, 0)
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(9975);

    // Camera-locked Storm Lightning flash overlay
    this.lightningOverlay = this.add
      .rectangle(this.scale.width / 2, this.scale.height / 2, overlayW, overlayH, 0xe0f2fe, 0)
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(9976);

    // Pooled Multi-Layer Weather Particles (Fog Banks + Far/Near Rain + Splashes + Far/Near Snow)
    this.fogBanks = [];
    for (let i = 0; i < 10; i++) {
      const fx = Math.random() * (this.scale.width + 400) - 200;
      const fy = 60 + ((i * 97) % Math.max(300, this.scale.height - 120));
      const scale = 2.6 + (i % 3) * 0.95;
      const gfx = this.add
        .image(fx, fy, 'fx_sun_glow')
        .setScale(scale, scale * 0.45)
        .setScrollFactor(0)
        .setAlpha(0)
        .setDepth(9974);
      this.fogBanks.push({ gfx, x: fx, y: fy, speed: 12 + (i % 4) * 5, scale, phase: i * 0.8 });
    }

    this.farRainDrops = [];
    for (let i = 0; i < 90; i++) {
      const rx = Math.random() * (this.scale.width + 240) - 120;
      const ry = Math.random() * (this.scale.height + 240) - 120;
      const gfx = this.add
        .rectangle(rx, ry, 1.5, 11 + (i % 3) * 3, 0xbae6fd, 1)
        .setRotation(0.22)
        .setScrollFactor(0)
        .setAlpha(0)
        .setDepth(9976);
      this.farRainDrops.push({ gfx, x: rx, y: ry, speed: 340 + (i % 4) * 45 });
    }

    this.nearRainDrops = [];
    for (let i = 0; i < 120; i++) {
      const rx = Math.random() * (this.scale.width + 240) - 120;
      const ry = Math.random() * (this.scale.height + 240) - 120;
      const gfx = this.add
        .rectangle(rx, ry, 2.2, 16 + (i % 4) * 4, 0xe0f2fe, 1)
        .setRotation(0.26)
        .setScrollFactor(0)
        .setAlpha(0)
        .setDepth(9978);
      this.nearRainDrops.push({ gfx, x: rx, y: ry, speed: 520 + (i % 5) * 65 });
    }

    this.rainSplashes = [];
    for (let i = 0; i < 28; i++) {
      const gfx = this.add
        .ellipse(0, 0, 8, 3, 0xe0f2fe, 0.7)
        .setScrollFactor(0)
        .setAlpha(0)
        .setDepth(9977);
      this.rainSplashes.push({ gfx, life: 0, maxLife: 0.25 });
    }

    this.farSnowFlakes = [];
    for (let i = 0; i < 72; i++) {
      const sx = Math.random() * (this.scale.width + 160) - 80;
      const sy = Math.random() * (this.scale.height + 160) - 80;
      const gfx = this.add
        .circle(sx, sy, 2.0, 0xe0f2fe, 1)
        .setStrokeStyle(1.0, 0x38bdf8, 0.78)
        .setScrollFactor(0)
        .setAlpha(0)
        .setDepth(9976);
      this.farSnowFlakes.push({ gfx, x: sx, y: sy, speed: 42 + (i % 5) * 8, phase: i * 0.45 });
    }

    this.nearSnowFlakes = [];
    for (let i = 0; i < 84; i++) {
      const sx = Math.random() * (this.scale.width + 160) - 80;
      const sy = Math.random() * (this.scale.height + 160) - 80;
      const gfx = this.add
        .circle(sx, sy, 2.9 + (i % 2) * 0.8, 0xffffff, 1)
        .setStrokeStyle(1.3, 0x0284c7, 0.85)
        .setScrollFactor(0)
        .setAlpha(0)
        .setDepth(9978);
      this.nearSnowFlakes.push({ gfx, x: sx, y: sy, speed: 74 + (i % 4) * 14, phase: i * 0.6 });
    }

    const onScaleResize = (gameSize: Phaser.Structs.Size) => {
      this.cameras.main.setSize(gameSize.width, gameSize.height);
      const rw = Math.max(2400, gameSize.width * 1.6);
      const rh = Math.max(1600, gameSize.height * 1.6);
      this.ambientOverlay?.setPosition(gameSize.width / 2, gameSize.height / 2).setSize(rw, rh);
      this.lightningOverlay?.setPosition(gameSize.width / 2, gameSize.height / 2).setSize(rw, rh);
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, onScaleResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, onScaleResize);
    });

    this.updateAtmosphere(0);
  }

  public setKeybinds(next?: Partial<KeybindMap>): void {
    this.keybinds = normalizeKeybinds(next);
  }

  private isActionHeld(action: ControlActionId): boolean {
    const binding = this.keybinds[action];
    if (!binding) return false;
    for (const code of this.keysPressed) {
      if (doesCodeMatchBinding(code, binding)) return true;
    }
    return false;
  }

  private triggerBoundAction(code: string): boolean {
    const kb = this.keybinds;
    if (doesCodeMatchBinding(code, kb.attack)) {
      this.performAttack();
      return true;
    }
    if (doesCodeMatchBinding(code, kb.heavy)) {
      this.performHeavyAttack();
      return true;
    }
    if (doesCodeMatchBinding(code, kb.dodge)) {
      this.performDodge();
      return true;
    }
    if (code === 'KeyG') {
      this.performBlock();
      return true;
    }
    if (doesCodeMatchBinding(code, kb.roll)) {
      this.performRoll();
      return true;
    }
    if (doesCodeMatchBinding(code, kb.jump)) {
      this.performJump();
      return true;
    }
    if (doesCodeMatchBinding(code, kb.special)) {
      this.performWeaponSpecial();
      return true;
    }
    if (doesCodeMatchBinding(code, kb.fruitSpecial)) {
      this.performFruitSpecial();
      return true;
    }
    if (doesCodeMatchBinding(code, kb.skill1)) {
      this.performClassActiveSkill(0);
      return true;
    }
    if (doesCodeMatchBinding(code, kb.skill2)) {
      this.performClassActiveSkill(1);
      return true;
    }
    if (doesCodeMatchBinding(code, kb.skill3)) {
      this.performClassActiveSkill(2);
      return true;
    }
    if (doesCodeMatchBinding(code, kb.stand)) {
      this.standKeyDownAtMs = performance.now();
      this.standKeyHoldTriggered = false;
      return true;
    }
    if (doesCodeMatchBinding(code, kb.standAttack)) {
      this.performStandAttack();
      return true;
    }
    if (doesCodeMatchBinding(code, kb.standUltimate)) {
      this.performStandUltimate();
      return true;
    }
    if (doesCodeMatchBinding(code, kb.fruit)) {
      this.performFruitSkill();
      return true;
    }
    if (doesCodeMatchBinding(code, kb.interact)) {
      this.performInteract();
      return true;
    }
    if (doesCodeMatchBinding(code, kb.potion)) {
      this.useHealthPotion();
      return true;
    }
    return false;
  }

  private setupInputs(): void {
    const onKeyDown = (e: KeyboardEvent) => {
      if (this.isSimulationPaused) return;
      this.ensureBgmStarted();
      const code = e.code;
      const wasDown = this.keysPressed.has(code);
      this.keysPressed.add(code);

      if (!wasDown) {
        this.triggerBoundAction(code);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keysPressed.delete(e.code);
      if (doesCodeMatchBinding(e.code, this.keybinds.stand)) {
        const heldMs = this.standKeyDownAtMs > 0 ? performance.now() - this.standKeyDownAtMs : 0;
        if (!this.standKeyHoldTriggered && !this.isSimulationPaused) {
          if (heldMs >= STAND_HOLD_THRESHOLD_MS) {
            this.activateStandTransformation();
          } else {
            this.performStandSkill();
          }
        }
        this.standKeyDownAtMs = 0;
        this.standKeyHoldTriggered = false;
      }
    };

    const onPointerMoveWin = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      this.lastPointerClient = { x: e.clientX, y: e.clientY };
      this.lastPointerUsedForAim = true;
    };

    const onContextMenu = (e: MouseEvent) => {
      if (this.isSimulationPaused) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'CANVAS') e.preventDefault();
    };

    const onBlur = () => {
      this.keysPressed.clear();
      this.standKeyDownAtMs = 0;
      this.standKeyHoldTriggered = false;
      this.virtualMove.x = 0;
      this.virtualMove.y = 0;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointermove', onPointerMoveWin, { passive: true });
    window.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('blur', onBlur);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isSimulationPaused) return;
      this.ensureBgmStarted();
      if (pointer.wasTouch) return;
      const ev = pointer.event as MouseEvent | undefined;
      if (ev && typeof ev.clientX === 'number' && typeof ev.clientY === 'number') {
        this.lastPointerClient = { x: ev.clientX, y: ev.clientY };
        this.lastPointerUsedForAim = true;
      }
      const btnCode =
        ev && typeof ev.button === 'number'
          ? `Mouse${ev.button}`
          : pointer.rightButtonDown()
            ? 'Mouse2'
            : 'Mouse0';
      if (!this.triggerBoundAction(btnCode) && btnCode === 'Mouse0') {
        this.performAttack();
      }
    });

    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _objs: unknown, _dx: number, dy: number) => {
      if (this.isSimulationPaused) return;
      this.targetCameraZoom = clampCameraZoom(this.targetCameraZoom - dy * 0.0008);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      soundEngine.stopBgm();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMoveWin);
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('blur', onBlur);
    });
  }

  public getAtmosphereState(): { phase: ReturnType<typeof getTimePhase>; weather: WeatherKind } {
    return {
      phase: getTimePhase(this.dayCycleProgress),
      weather: this.inDungeon || this.activeInterior ? 'Limpo' : this.currentWeather,
    };
  }

  private getDesiredBgmTheme(): BgmThemeId {
    if (this.bossNear) return 'boss';
    if (this.combatMusicHold > 0) return 'combat';
    if (
      this.inDungeon ||
      this.activeInterior !== null ||
      this.currentRegion === 'Cratera Ignis' ||
      this.currentRegion === 'Covil do Guardião' ||
      this.currentRegion === 'Santuário Magma'
    ) {
      return /Gruta|Catacumbas|Masmorra|Forja|Chama/.test(this.activeLayout?.title ?? '') ? 'cave' : 'dungeon';
    }
    if (/Ruínas|Cristais|Sombria|Santuário|Cripta|Abismo/.test(this.currentRegion)) {
      return 'mystery';
    }
    if (getTimePhase(this.dayCycleProgress) === 'Noite') {
      return 'night';
    }
    if (this.currentRegion === 'Vila de Valdora') {
      return 'village';
    }
    if (/Floresta|Bosque|Selva|Pântano/.test(this.currentRegion)) {
      return 'forest';
    }
    return 'field';
  }

  private ensureBgmStarted(): void {
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      soundEngine.startBgm(this.getDesiredBgmTheme());
    }
  }

  public setPaused(paused: boolean): void {
    this.isSimulationPaused = paused;
    if (paused) {
      this.keysPressed.clear();
      this.virtualMove = { x: 0, y: 0 };
    }
  }

  public setVirtualMove(vx: number, vy: number): void {
    this.virtualMove.x = vx;
    this.virtualMove.y = vy;
  }

  public triggerTouchAction(
    action:
      | 'attack'
      | 'heavy'
      | 'dodge'
      | 'roll'
      | 'block'
      | 'jump'
      | 'special'
      | 'skill_1'
      | 'skill_2'
      | 'skill_3'
      | 'stand'
      | 'stand_transform'
      | 'stand_attack'
      | 'stand_ultimate'
      | 'fruit'
      | 'fruit_special'
      | 'interact'
      | 'potion'
      | 'skip_prologue'
  ): void {
    if (this.isSimulationPaused) return;
    if (action === 'attack') this.performAttack();
    else if (action === 'heavy') this.performHeavyAttack();
    else if (action === 'dodge') this.performDodge();
    else if (action === 'roll') this.performRoll();
    else if (action === 'block') this.performBlock();
    else if (action === 'jump') this.performJump();
    else if (action === 'special') this.performWeaponSpecial();
    else if (action === 'skill_1') this.performClassActiveSkill(0);
    else if (action === 'skill_2') this.performClassActiveSkill(1);
    else if (action === 'skill_3') this.performClassActiveSkill(2);
    else if (action === 'stand') this.performStandSkill();
    else if (action === 'stand_transform') this.activateStandTransformation();
    else if (action === 'stand_attack') this.performStandAttack();
    else if (action === 'stand_ultimate') this.performStandUltimate();
    else if (action === 'fruit') this.performFruitSkill();
    else if (action === 'fruit_special') this.performFruitSpecial();
    else if (action === 'interact') this.performInteract();
    else if (action === 'potion') this.useHealthPotion();
    else if (action === 'skip_prologue' && this.inPrologue && !this.prologueEnding) {
      this.finishPrologueAwakening();
    }
  }

  public syncExternalProgress(progress: PlayerProgressState): void {
    this.progress = progress;
    this.recomputeStats();
    this.refreshDeoorAppearance();
    this.emitHud();
  }

  public teleportToRegion(region: string): void {
    if (this.inDungeon || this.activeInterior) return;
    const legacyCoords: Record<string, { tx: number; ty: number }> = {
      forest: { tx: 26, ty: 27 },
      valdora: { tx: 49, ty: 33 },
      ruins: { tx: 76, ty: 34 },
      covil: { tx: 88, ty: 41 },
    };
    const foundRegion = ELDORIA_REGION_LIST.find((r) => r.id === region);
    const dest = foundRegion ? { tx: foundRegion.tx, ty: foundRegion.ty } : legacyCoords[region];
    if (!dest) return;
    this.player.setPosition(dest.tx * TILE_SIZE + 16, dest.ty * TILE_SIZE + 16);
    this.ensureGroundChunksNear(this.player.x, this.player.y);
    this.playerShadow?.setPosition(this.player.x, this.player.y + 2);
    this.showBanner(`Viajou para ${getRegionNameAt(dest.tx, dest.ty)}`);
    this.emitHud();
  }

  private ensureGroundChunksNear(worldX: number, worldY: number): void {
    if (!this.worldData) return;
    const { row, col } = getGroundChunkCoordsAtWorldPx(worldX, worldY);
    const coordKey = `${row}_${col}`;
    if (this.lastStreamChunkCoord === coordKey) return;
    this.lastStreamChunkCoord = coordKey;

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const rr = row + dr;
        const cc = col + dc;
        if (rr < 0 || cc < 0 || rr >= WORLD_CHUNK_GRID || cc >= WORLD_CHUNK_GRID) continue;
        const key = `world_ground_${rr}_${cc}`;
        if (this.builtGroundChunkKeys.has(key)) continue;
        this.builtGroundChunkKeys.add(key);
        const chunk = buildSingleWorldChunk(this.worldData, rr, cc);
        if (!this.textures.exists(chunk.key)) {
          this.textures.addCanvas(chunk.key, chunk.canvas);
        }
        this.add.image(chunk.x, chunk.y, chunk.key).setOrigin(0, 0).setDepth(0);
      }
    }
  }

  private recomputeStats(): void {
    const weapon = this.getEquippedWeapon();
    this.stats = calculateDerivedStats(
      this.progress.level,
      this.progress.attributes,
      weapon,
      this.progress.equippedArmor,
      this.progress.armorsOwned,
      this.progress.classSkills,
      this.progress.masteries[weapon.category],
      this.progress.skillRanks,
      this.progress.activeClass
    );
    this.progress.hp = Math.min(this.progress.hp, this.stats.maxHp);
    this.progress.energy = Math.min(this.progress.energy, this.stats.maxEnergy);
  }

  private refreshDeoorAppearance(): void {
    if (!this.player) return;
    this.player.clearTint();
    const cfg = getDeoorAppearanceFromProgress(this.progress, this.standActiveTimer > 0);
    const texKey = `deoor_${getDeoorAppearanceKey(cfg)}`;
    buildDeoorDynamicSpritesheet(this, texKey, cfg);
    registerDeoorAnimations(this, texKey);
    if (this.currentDeoorTexKey !== texKey) {
      this.currentDeoorTexKey = texKey;
      this.actionAnimTimer = 0;
      this.attackCooldown = 0;
      this.comboState = createInitialComboState();
      this.player.setTexture(texKey, 0);
      this.player.play(`${texKey}_idle_${this.facing}`);
    }
  }

  private getEquippedWeapon() {
    return (
      this.progress.weaponsOwned.find((w) => w.id === this.progress.equippedWeaponId) ??
      this.progress.weaponsOwned[0] ??
      WEAPON_CATALOG[0]
    );
  }

  private showBanner(msg: string): void {
    this.bannerText = msg;
    this.bannerTimer = 3.2;
    this.emitHud();
  }

  private spawnEnemy(
    id: string,
    kind: ActiveEnemy['kind'],
    x: number,
    y: number,
    isDungeonEnemy = false,
    overrides?: { customName?: string; maxHp?: number; damage?: number }
  ): ActiveEnemy {
    const configs: Record<
      ActiveEnemy['kind'],
      { name: string; tex: string; anim?: string; hp: number; dmg: number; def: number; spd: number; aggro: number; atkRange: number; xp: number; coins: number }
    > = {
      slime: { name: 'Slime Corrompido', tex: 'slime_sheet', anim: 'slime_move', hp: 55, dmg: 10, def: 1, spd: 58, aggro: 190, atkRange: 26, xp: 24, coins: 12 },
      wolf: { name: 'Lobo Selvagem', tex: 'wolf_sheet', anim: 'wolf_move', hp: 85, dmg: 16, def: 3, spd: 118, aggro: 230, atkRange: 32, xp: 36, coins: 18 },
      goblin: { name: 'Goblin Saqueador', tex: 'goblin_sheet', anim: 'goblin_move', hp: 105, dmg: 18, def: 4, spd: 95, aggro: 220, atkRange: 30, xp: 44, coins: 22 },
      goblin_archer: { name: 'Arqueiro Goblin', tex: 'goblin_archer_sheet', anim: 'goblin_archer_move', hp: 85, dmg: 16, def: 2, spd: 82, aggro: 270, atkRange: 195, xp: 48, coins: 25 },
      ruin_guardian: { name: 'Guardião das Ruínas', tex: 'ruin_guardian_sheet', anim: 'ruin_guardian_move', hp: 190, dmg: 26, def: 8, spd: 72, aggro: 240, atkRange: 42, xp: 80, coins: 45 },
      void_guardian: { name: 'Sentinela do Vazio', tex: 'ruin_guardian_sheet', anim: 'ruin_guardian_move', hp: 215, dmg: 28, def: 9, spd: 82, aggro: 260, atkRange: 44, xp: 95, coins: 55 },
      boss_guardian: { name: 'Guardião Corrompido', tex: 'boss_guardian_sheet', anim: 'boss_guardian_move', hp: 820, dmg: 34, def: 10, spd: 84, aggro: 330, atkRange: 58, xp: 350, coins: 250 },
      dungeon_flame_boss: { name: 'Guardião da Chama', tex: 'boss_guardian_sheet', anim: 'boss_guardian_move', hp: 560, dmg: 30, def: 8, spd: 92, aggro: 380, atkRange: 54, xp: 280, coins: 200 },
      training_dummy: { name: 'Boneco de Treino', tex: 'training_dummy', hp: 9999, dmg: 0, def: 0, spd: 0, aggro: 0, atkRange: 0, xp: 0, coins: 0 },
    };

    const cfg = configs[kind];
    const finalName = overrides?.customName ?? cfg.name;
    const finalHp = overrides?.maxHp ?? cfg.hp;
    const finalDmg = overrides?.damage ?? cfg.dmg;
    const baseScale =
      kind === 'boss_guardian' || kind === 'dungeon_flame_boss'
        ? 0.64
        : kind === 'ruin_guardian' || kind === 'void_guardian'
        ? 0.58
        : 0.56;
    const sprite = this.add.sprite(x, y, cfg.tex, 0).setOrigin(0.5, 0.8).setScale(baseScale).setDepth(y);
    sprite.setData('baseScale', baseScale);
    this.registerUprightSprite(sprite, baseScale);
    if (cfg.anim) sprite.play(cfg.anim);
    if (kind === 'void_guardian') sprite.setTint(0xc084fc);
    if (kind === 'dungeon_flame_boss') sprite.setTint(0xfb923c);
    if (id === 'st_boss_tempest') sprite.setTint(0x38bdf8);
    if (id === 'sc_boss_sovereign') sprite.setTint(0xe879f9);

    let hpBarBg: Phaser.GameObjects.Rectangle | undefined;
    let hpBarFill: Phaser.GameObjects.Rectangle | undefined;
    if (kind !== 'training_dummy' && kind !== 'boss_guardian') {
      hpBarBg = this.add.rectangle(x, y - 36, 30, 5, 0x090d16, 0.9).setStrokeStyle(1, 0xf59e0b, 0.45).setDepth(9980);
      hpBarFill = this.add.rectangle(x - 14, y - 36, 28, 3, 0xef4444).setOrigin(0, 0.5).setDepth(9981);
    }

    const telegraphGfx = this.add.graphics().setDepth(5);

    const enemy: ActiveEnemy = {
      id,
      kind,
      name: finalName,
      sprite,
      hpBarBg,
      hpBarFill,
      hp: finalHp,
      maxHp: finalHp,
      damage: finalDmg,
      defense: cfg.def,
      speed: cfg.spd,
      aggroRange: cfg.aggro,
      attackRange: cfg.atkRange,
      xpReward: cfg.xp,
      coinReward: cfg.coins,
      spawnX: x,
      spawnY: y,
      vx: 0,
      vy: 0,
      state: 'idle',
      stateTimer: 0,
      cooldownTimer: 0.6,
      hitFlashTimer: 0,
      telegraphGfx,
      bossPhase: 1,
      attackPatternIdx: 0,
      chargeDirX: 0,
      chargeDirY: 0,
      respawnTimer: 0,
      isDungeonEnemy,
      statusEffects: [],
      statusParticleAccum: 0,
      baseName: finalName,
      baseMaxHp: finalHp,
      baseDamage: finalDmg,
      isSkullVariant: false,
    };

    if (this.isBloodMoon && kind !== 'training_dummy') {
      enemy.isSkullVariant = true;
      enemy.maxHp = Math.round(finalHp * 2.2);
      enemy.hp = enemy.maxHp;
      enemy.damage = Math.round(finalDmg * 1.65);
      enemy.name = `☠️ Caveira ${finalName}`;
      enemy.xpReward = Math.round(cfg.xp * 2.2);
      enemy.coinReward = Math.round(cfg.coins * 2.5);
      enemy.sprite.setTint(0x991b1b);
    }

    this.enemies.push(enemy);
    return enemy;
  }

  private applyBloodMoonToEnemies(active: boolean): void {
    for (const e of this.enemies) {
      if (e.kind === 'training_dummy') continue;
      if (e.baseMaxHp === undefined) e.baseMaxHp = e.maxHp;
      if (e.baseDamage === undefined) e.baseDamage = e.damage;
      if (e.baseName === undefined) e.baseName = e.name;

      if (active && !e.isSkullVariant) {
        const hpRatio = e.hp / Math.max(1, e.maxHp);
        e.isSkullVariant = true;
        e.maxHp = Math.round(e.baseMaxHp * 2.2);
        e.hp = Math.max(1, Math.round(e.maxHp * Math.max(0.75, hpRatio)));
        e.damage = Math.round(e.baseDamage * 1.65);
        e.name = `☠️ Caveira ${e.baseName}`;
        e.sprite.setTint(0x991b1b);
      } else if (!active && e.isSkullVariant) {
        const hpRatio = e.hp / Math.max(1, e.maxHp);
        e.isSkullVariant = false;
        e.maxHp = e.baseMaxHp;
        e.hp = Math.max(1, Math.min(e.maxHp, Math.round(e.maxHp * hpRatio)));
        e.damage = e.baseDamage;
        e.name = e.baseName;
        e.sprite.clearTint();
        if (e.kind === 'void_guardian') e.sprite.setTint(0xc084fc);
        if (e.kind === 'dungeon_flame_boss') e.sprite.setTint(0xfb923c);
      }
    }
  }

  private bossZones: Array<{ x: number; y: number; r: number; delay: number; t: number; color: number; element: BossElement; owner: ActiveEnemy }> = [];

  /** Explode as áreas marcadas pelos golpes especiais dos chefes. */
  private tickBossZones(dt: number): void {
    for (let i = this.bossZones.length - 1; i >= 0; i--) {
      const z = this.bossZones[i];
      if (z.owner.state === 'dead' || !this.enemies.includes(z.owner)) {
        this.bossZones.splice(i, 1);
        continue;
      }
      z.t += dt;
      if (z.t < z.delay) continue;
      this.bossZones.splice(i, 1);
      this.fruitVfx3D.push({
        id: this.fruitVfxIdSeq++,
        kind: z.element === 'lightning' ? 'lightning_storm' : z.element === 'flame' ? 'flame_eruption' : 'stand_nova',
        x: z.x,
        y: z.y,
        color: z.color,
        secondaryColor: z.element === 'stone' ? 0x57534e : z.color,
        radius: z.r / TILE_SIZE,
        life: 0.55,
        maxLife: 0.55,
      });
      this.spawnBurst(z.x, z.y, z.color, 8);
      this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.2);
      soundEngine.playSample(z.element === 'lightning' ? 'thunder' : z.element === 'flame' ? 'fire' : z.element === 'ice' ? 'ice' : z.element === 'stone' ? 'ground' : 'boom', { gain: 0.8, priority: 2, at: z });
      if (Math.hypot(this.player.x - z.x, this.player.y - z.y) <= z.r + 8) this.damagePlayer(z.owner.damage * 1.1);
    }
  }

  /** Avisos de ataque no chão (os desenhos 2D do Phaser não aparecem na visão 3D). */
  private collectGroundMarks(): World3DGroundMark[] {
    const marks: World3DGroundMark[] = this.bossZones.map((z) => ({ x: z.x, y: z.y, r: z.r, fill: z.t / z.delay, color: z.color }));
    for (const e of this.enemies) {
      if (e.state !== 'windup') continue;
      const big = e.kind === 'boss_guardian' || e.kind === 'dungeon_flame_boss';
      if (!big && e.kind !== 'ruin_guardian' && e.kind !== 'void_guardian') continue;
      if (big && e.attackPatternIdx === 3) continue;
      const fill = 0.6;
      if (e.attackPatternIdx === 1 && e.kind === 'boss_guardian') {
        for (let k = 1; k <= 3; k++) marks.push({ x: e.sprite.x + e.chargeDirX * k * 45, y: e.sprite.y + e.chargeDirY * k * 45, r: 30, fill, color: 0xc084fc });
      } else {
        marks.push({ x: e.sprite.x, y: e.sprite.y, r: e.kind === 'boss_guardian' ? 92 : big ? 98 : 66, fill, color: 0xef4444 });
      }
    }
    return marks;
  }

  private cutscene: { t: number; dur: number; x: number; y: number; line: number } | null = null;

  /** Apresentação do chefe ao entrar na dungeon: o jogo para e a câmera gira em volta dele. */
  private startBossCutscene(boss: ActiveEnemy, title: string): void {
    this.cutscene = { t: 0, dur: 7, x: boss.sprite.x, y: boss.sprite.y, line: 0 };
    this.isSimulationPaused = true;
    this.keysPressed.clear();
    this.virtualMove.x = 0;
    this.virtualMove.y = 0;
    this.alerted.add(boss.id);
    soundEngine.setListener(boss.sprite.x, boss.sprite.y + 80, Math.PI);
    soundEngine.setEcho(0.5);
    soundEngine.setBgmTheme('boss');
    soundEngine.playMonster('boss_guardian', 'alert', { x: boss.sprite.x, y: boss.sprite.y });
    this.bridge.onCutscene?.({ name: boss.name, place: title, line: '' });
    this.emitWorld3DSync();
  }

  private tickCutscene(dt: number): void {
    const c = this.cutscene!;
    c.t += dt;
    const boss = this.enemies.find((e) => (e.kind === 'boss_guardian' || e.kind === 'dungeon_flame_boss') && e.hp > 0);
    const voice = voiceIdFor(boss?.name ?? 'Guardião');
    const lines = BARKS[voice]?.intro ?? BARKS.boss!.intro!;
    if (c.line < lines.length && c.t > 1.4 + c.line * 2.6) {
      soundEngine.say(voice, lines[c.line]);
      this.bridge.onCutscene?.({ name: boss?.name ?? 'Guardião', place: this.activeLayout?.title ?? '', line: lines[c.line] });
      c.line++;
    }
    this.emitWorld3DSync();
    if (c.t >= c.dur) this.endCutscene();
  }

  public endCutscene(): void {
    if (!this.cutscene) return;
    this.cutscene = null;
    this.isSimulationPaused = false;
    this.bossNear = true;
    this.bridge.onCutscene?.(null);
  }

  public update(_time: number, delta: number): void {
    if (this.player && this.cutscene) return this.tickCutscene(Math.min(delta / 1000, 0.05));
    if (!this.player || this.isSimulationPaused) return;

    const rawDt = Math.min(delta / 1000, 0.05);

    // Smooth mouse-wheel camera zoom
    if (Math.abs(this.targetCameraZoom - this.currentCameraZoom) > 0.001) {
      this.currentCameraZoom += (this.targetCameraZoom - this.currentCameraZoom) * Math.min(1, rawDt * 9);
      this.cameras.main.setZoom(this.currentCameraZoom);
    }

    // Dynamic 2.5D/3D look-ahead + subtle horizontal parallax sway
    let moveX = this.virtualMove.x;
    let moveY = this.virtualMove.y;
    if (this.isActionHeld('moveLeft') || this.keysPressed.has('ArrowLeft')) moveX -= 1;
    if (this.isActionHeld('moveRight') || this.keysPressed.has('ArrowRight')) moveX += 1;
    if (this.isActionHeld('moveUp') || this.keysPressed.has('ArrowUp')) moveY -= 1;
    if (this.isActionHeld('moveDown') || this.keysPressed.has('ArrowDown')) moveY += 1;
    const moveLen = Math.hypot(moveX, moveY);
    const normX = moveLen > 0.08 ? moveX / Math.max(1, moveLen) : 0;
    const normY = moveLen > 0.08 ? moveY / Math.max(1, moveLen) : 0;
    this.lastNormVelX = normX;
    this.lastNormVelY = normY;

    const desiredLook = computeCameraLookAheadOffset(normX, normY, this.cameraMode);
    const lookLerp = Math.min(1, rawDt * 4.5);
    this.smoothLookAheadX += (desiredLook.x - this.smoothLookAheadX) * lookLerp;
    this.smoothLookAheadY += (desiredLook.y - this.smoothLookAheadY) * lookLerp;

    // Camera Shake trauma decay + 2.5D look-ahead offset
    let shakeX = 0;
    let shakeY = 0;
    if (this.cameraTrauma > 0) {
      this.cameraTrauma = Math.max(0, this.cameraTrauma - rawDt * 2.8);
      const shake = this.cameraTrauma * this.cameraTrauma * 9;
      shakeX = (Math.random() - 0.5) * 2 * shake;
      shakeY = (Math.random() - 0.5) * 2 * shake;
    }
    this.cameras.main.setFollowOffset(this.smoothLookAheadX + shakeX, this.smoothLookAheadY + shakeY);

    // Hit flash recovery
    if (this.playerHitFlash > 0) {
      this.playerHitFlash -= rawDt;
      if (this.playerHitFlash <= 0) {
        this.player?.clearTint();
      }
    }

    // Tick 3D floating combat/status popups
    for (let i = this.floatingPopups3D.length - 1; i >= 0; i--) {
      this.floatingPopups3D[i].life -= rawDt;
      if (this.floatingPopups3D[i].life <= 0) {
        this.floatingPopups3D.splice(i, 1);
      }
    }
    this.tickBossZones(rawDt);
    for (let i = this.fruitVfx3D.length - 1; i >= 0; i--) {
      this.fruitVfx3D[i].life -= rawDt;
      if (this.fruitVfx3D[i].life <= 0) {
        this.fruitVfx3D.splice(i, 1);
      }
    }

    // Sim-level Hitstop freeze
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= rawDt;
      return;
    }

    this.updateTimers(rawDt);
    this.updatePlayerMovement(rawDt);
    this.updateLiquid(rawDt);
    if (!this.inDungeon && !this.activeInterior) {
      this.ensureGroundChunksNear(this.player.x, this.player.y);
    }
    this.updateStand(rawDt);
    this.updateEnemies(rawDt);
    this.updateAudio(rawDt);
    this.updateLootDrops(rawDt);
    this.renderStatusEffectsVisuals(rawDt);
    this.updateProjectiles(rawDt);
    this.updateWeaponTrails(rawDt);
    this.updateAtmosphere(rawDt);
    this.updateEnvironmentAnimations(rawDt);
    this.updateNpcRoutines(rawDt);
    this.updateAmbientActors(rawDt);
    this.updateFireflies(rawDt);
    this.emitWorld3DSync();

    // Region check
    if (!this.inDungeon && !this.activeInterior) {
      const tx = Math.floor(this.player.x / TILE_SIZE);
      const ty = Math.floor(this.player.y / TILE_SIZE);
      const reg = getRegionNameAt(tx, ty);
      if (reg !== this.currentRegion) {
        this.currentRegion = reg;
        if (!this.progress.discoveredRegions.includes(reg)) {
          this.progress.discoveredRegions.push(reg);
          this.showBanner(`Nova Região Descoberta: ${reg}`);
        } else {
          this.showBanner(reg);
        }
      }
    }

    // Throttled HUD update (~12Hz)
    this.hudSyncTimer += rawDt;
    if (this.hudSyncTimer >= 0.085) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  /** Gesto fora de combate (beber, abrir, levantar): andar ou agir interrompe. */
  private playGesture(anim: 'drink' | 'open' | 'wake', seconds: number): void {
    if (this.liquid || this.isJumping || this.rollTimer > 0) return;
    this.custom3DAnim = anim;
    this.actionAnimTimer = seconds;
    this.actionAnimDuration = seconds;
  }

  private resolvePlayerAnimState(): CharacterAnimState {
    if (this.actionAnimTimer > 0 && this.custom3DAnim) {
      return this.custom3DAnim;
    }
    const key = this.player?.anims?.currentAnim?.key ?? '';
    const prefix = `${this.currentDeoorTexKey}_`;
    const suffix = `_${this.facing}`;
    if (key.startsWith(prefix) && key.endsWith(suffix)) {
      const raw = key.slice(prefix.length, key.length - suffix.length) as CharacterAnimState;
      if (raw) return raw;
    }
    if (this.playerHitFlash > 0) return 'hurt';
    if (this.isJumping || this.playerZ > 0) return this.playerVz > 0 ? 'jump' : 'fall';
    if (Math.hypot(this.lastNormVelX, this.lastNormVelY) > 0.1) return 'walk';
    return 'idle';
  }

  private emitWorld3DSync(): void {
    if (!this.bridge?.onWorld3DSync || !this.player) return;
    const cam = this.cameras.main;
    const weapon = this.getEquippedWeapon();
    const weaponCat = this.progress.transmogCategory ?? weapon.category;
    const activeStand = this.progress.stands.find((s) => s.id === this.progress.activeStandId && s.unlocked);
    const comboSnap = getComboHudSnapshot(this.comboState, weaponCat);
    const appearance = getDeoorAppearanceFromProgress(this.progress, this.standActiveTimer > 0);
    const playerAnimName = this.rollTimer > 0 ? 'roll' : this.resolvePlayerAnimState();
    const actionDur = Math.max(0.18, this.actionAnimDuration);
    const actionProgress =
      this.rollTimer > 0
        ? Math.max(0, Math.min(1, 1 - this.rollTimer / ROLL_SECONDS))
        : this.actionAnimTimer > 0
        ? Math.max(0, Math.min(1, 1 - this.actionAnimTimer / actionDur))
        : 0;

    // Sync fragment/mechanism active flags dynamically
    for (const lm of this.world3DLandmarks) {
      if (lm.kind === 'fragment' && lm.id.startsWith('lm_')) {
        const rawId = lm.id.slice(3);
        lm.active = !this.progress.flags[rawId];
      }
    }

    this.bridge.onWorld3DSync({
      phaserScene: this,
      worldData: this.worldData,
      activeLayout: this.activeLayout,
      camCenterX: cam.scrollX + cam.width * 0.5,
      camCenterY: cam.scrollY + cam.height * 0.5,
      zoom: this.currentCameraZoom,
      viewportW: cam.width,
      viewportH: cam.height,
      cameraMode: this.cameraMode,
      firstPersonYawRad: this.firstPersonYawRad,
      firstPersonPitchRad: this.firstPersonPitchRad,
      inDungeon: this.inDungeon,
      cinematic: this.cutscene ? { x: this.cutscene.x, y: this.cutscene.y, p: this.cutscene.t / this.cutscene.dur } : null,
      inInterior: Boolean(this.activeInterior),
      player: this.player,
      playerZ: this.playerZ,
      velX: this.lastNormVelX,
      velY: this.lastNormVelY,
      playerGear: Object.entries(this.progress.equippedArmor).flatMap(([slot, id]) => {
        if (slot === 'peitoral') return [];
        const item = this.progress.armorsOwned.find((a) => a.id === id) ?? ARMOR_CATALOG.find((a) => a.id === id);
        return item ? [{ slot: slot as EquipmentSlot, style: item.armorType === 'Pesada' ? 'plate' : item.armorType === 'Arcana' ? 'chain' : item.armorType === 'Bestial' ? 'beast' : 'leather', tint: item.visualTint }] : [];
      }),
      playerOutfitId: appearance.outfitId,
      playerHasAmulet: appearance.hasAmulet,
      playerHasSpeedBoots: appearance.hasSpeedBoots,
      playerFacingRad: resolveRigFacingYaw(this.facingVec.x, this.facingVec.y),
      playerAnimName,
      playerLiquid: this.liquid,
      playerActionProgress: actionProgress,
      playerActionFlip: this.lastActionFlip,
      playerHitFlash: this.playerHitFlash > 0,
      hidePlayerHero: this.standTransformedTimer > 0,
      standTransformScale: this.standTransformedTimer > 0 ? 1.2 : 1,
      standSprite: this.standSprite,
      standActive: this.standActiveTimer > 0 || this.standTransformedTimer > 0,
      standArchetypeId: activeStand?.archetypeId ?? 'caos',
      standColor: activeStand?.color ?? 0xc084fc,
      equippedWeaponId: weapon.id,
      equippedWeaponCategory: weaponCat,
      equippedWeaponRarity: weapon.rarity,
      dayCycleProgress: this.dayCycleProgress,
      dayCount: this.dayCount,
      isBloodMoon: this.isBloodMoon,
      weather: this.currentWeather,
      currentRegion: this.currentRegion,
      lightningFlashAlpha: this.lightningFlashAlpha,
      comboWindowOpen: this.comboState.windowOpen,
      comboInSweetSpot: comboSnap.inSweetSpot,
      comboProgress: comboSnap.windowProgress,
      landmarks: this.world3DLandmarks,
      props: this.propRefs,
      npcs: this.npcs.map((n) => ({
        id: n.id,
        name: n.name,
        sprite: n.sprite,
        facingRad: n.facingRad ?? (n.sprite.flipX ? -Math.PI * 0.45 : Math.PI * 0.45),
        isMoving: Boolean(n.isMoving),
        currentTask: n.currentTask ?? n.statusLabel,
        qMarkVisible: Boolean(n.qMark?.visible),
        lanternVisible: n.lanternImg.visible,
        lanternX: n.lanternImg.x,
        lanternY: n.lanternImg.y,
        umbrellaVisible: n.umbrellaImg.visible,
        umbrellaX: n.umbrellaImg.x,
        umbrellaY: n.umbrellaImg.y,
      })),
      enemies: this.enemies.map((e) => {
        const dxToPlayer = this.player.x - e.sprite.x;
        const dyToPlayer = this.player.y - e.sprite.y;
        let facingRad = e.sprite.flipX ? -Math.PI * 0.48 : Math.PI * 0.48;
        if (Math.hypot(e.vx, e.vy) > 4) {
          facingRad = resolveRigFacingYaw(e.vx, e.vy);
        } else if (e.state === 'chase' || e.state === 'windup') {
          facingRad = resolveRigFacingYaw(dxToPlayer, dyToPlayer);
        } else if (Math.hypot(e.chargeDirX, e.chargeDirY) > 0.1) {
          facingRad = resolveRigFacingYaw(e.chargeDirX, e.chargeDirY);
        }
        const tintOverride =
          e.isSkullVariant
            ? 0x7f1d1d
            : e.kind === 'void_guardian'
            ? 0xc084fc
            : e.kind === 'dungeon_flame_boss'
            ? 0xfb923c
            : e.id === 'st_boss_tempest'
            ? 0x38bdf8
            : e.id === 'sc_boss_sovereign'
            ? 0xe879f9
            : null;
        return {
          id: e.id,
          kind: e.kind,
          sprite: e.sprite,
          hp: e.hp,
          maxHp: e.maxHp,
          dead: e.state === 'dead',
          showBar: Boolean(e.hpBarBg?.visible),
          facingRad,
          enemyState: e.state,
          hitFlash: e.hitFlashTimer > 0,
          tintOverride,
          statusEffects: e.statusEffects,
          statusTint: getDominantStatusTint(e.statusEffects),
          isSkullVariant: Boolean(e.isSkullVariant),
        };
      }),
      lootDrops: this.lootDrops.map((d): World3DLootDropRef => ({
        id: d.id,
        kind:
          d.kind === 'coins'
            ? 'coin'
            : d.kind === 'potion'
              ? 'consumable'
              : d.kind === 'ore'
                ? 'material'
                : 'weapon',
        color: d.color,
        x: d.x,
        y: d.y,
        z: d.z,
        rarity: d.rarity,
      })),
      fruitVfx: this.fruitVfx3D,
      groundMarks: this.collectGroundMarks(),
      ambientActors: this.ambientActors.map((a) => ({
        kind: a.kind,
        sprite: a.sprite,
        facingRad: a.facingRad ?? resolveRigFacingYaw(a.vx, a.vy),
        isMoving: Math.hypot(a.vx, a.vy) > 1.5,
        lanternVisible: Boolean(a.lanternImg?.visible),
        lanternX: a.lanternImg?.x ?? a.sprite.x,
        lanternY: a.lanternImg?.y ?? a.sprite.y,
        umbrellaVisible: Boolean(a.umbrellaImg?.visible),
        umbrellaX: a.umbrellaImg?.x ?? a.sprite.x,
        umbrellaY: a.umbrellaImg?.y ?? a.sprite.y,
      })),
      interactables: this.interactables.map((i) => ({
        id: i.id,
        kind: i.kind,
        sprite: i.sprite,
      })),
      projectiles: this.projectiles.map((p) => ({
        sprite: p.sprite,
        color: p.color,
        vx: p.vx,
        vy: p.vy,
        z: p.z,
        vz: p.vz,
        isArrow: p.isArrow,
      })),
      butterflies: this.butterflies,
      fireflies: this.fireflies,
      smokePuffs: this.smokePuffs,
      fallingLeaves: this.fallingLeaves,
      fountainSparkles: this.fountainSparkles,
      waterfalls: this.waterfallSprites,
      waterRipples: this.waterRippleSprites,
      swayGrasses: this.swayGrassSprites,
      windmillBlades: this.windmillBlades,
      activeWeaponTrails: this.activeWeaponTrails,
      statusParticles: this.statusParticles,
      floatingPopups: this.floatingPopups3D,
    });
  }

  private updateTimers(dt: number): void {
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.actionAnimTimer = Math.max(0, this.actionAnimTimer - dt);
    const gesture = this.custom3DAnim === 'drink' || this.custom3DAnim === 'open' || this.custom3DAnim === 'wake';
    if (gesture && Math.hypot(this.lastNormVelX, this.lastNormVelY) > 0.1) this.actionAnimTimer = 0;
    if (this.actionAnimTimer <= 0) {
      this.custom3DAnim = null;
    }
    this.stepDustTimer = Math.max(0, this.stepDustTimer - dt);
    const activeWeapon = this.getEquippedWeapon();
    const activeCat = this.progress.transmogCategory ?? activeWeapon.category;
    this.comboState = tickComboState(this.comboState, dt, activeCat);
    this.updateComboTimingRing(activeCat);

    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.specialCooldown = Math.max(0, this.specialCooldown - dt);
    for (const skId of Object.keys(this.activeSkillCooldowns)) {
      if (this.activeSkillCooldowns[skId] > 0) {
        this.activeSkillCooldowns[skId] = Math.max(0, this.activeSkillCooldowns[skId] - dt);
      }
    }
    this.tickActiveTraps(dt);
    this.standCooldown = Math.max(0, this.standCooldown - dt);
    this.standAttackCooldown = Math.max(0, this.standAttackCooldown - dt);
    this.standUltimateCooldown = Math.max(0, this.standUltimateCooldown - dt);
    if (this.isActionHeld('stand') && !this.standKeyHoldTriggered && this.standKeyDownAtMs > 0) {
      if (performance.now() - this.standKeyDownAtMs >= STAND_HOLD_THRESHOLD_MS) {
        this.standKeyHoldTriggered = true;
        this.activateStandTransformation();
      }
    }
    if (this.standTransformedTimer > 0) {
      this.standTransformedTimer = Math.max(0, this.standTransformedTimer - dt);
      if (this.standTransformedTimer <= 0) {
        this.endStandTransformation();
      }
    }
    this.fruitCooldown = Math.max(0, this.fruitCooldown - dt);
    this.fruitSpecialCooldown = Math.max(0, this.fruitSpecialCooldown - dt);
    this.wallImpactCooldown = Math.max(0, this.wallImpactCooldown - dt);
    this.timeStopTimer = Math.max(0, this.timeStopTimer - dt);
    this.waterSplashCooldown = Math.max(0, this.waterSplashCooldown - dt);

    // Passive Energy Regen
    this.progress.energy = Math.min(this.stats.maxEnergy, this.progress.energy + dt * 7.5);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerText = null;
        this.emitHud();
      }
    }
  }

  private updatePlayerMovement(dt: number): void {
    // Jump Z-height arc physics (keeps collision & interactables strictly on ground plane)
    if (this.isJumping || this.playerZ > 0) {
      this.playerVz -= 680 * dt;
      this.playerZ += this.playerVz * dt;
      if (this.playerZ <= 0) {
        this.playerZ = 0;
        this.playerVz = 0;
        this.isJumping = false;
        const ltx = Math.floor(this.player.x / TILE_SIZE);
        const lty = Math.floor(this.player.y / TILE_SIZE);
        const landed = !this.inDungeon && !this.activeInterior ? liquidAt(this.worldData.tiles, ltx, lty) : null;
        if (!landed) {
          soundEngine.playLand();
          this.spawnBurst(this.player.x, this.player.y, 0xcbd5e1, 4);
        }
      }
    }
    this.player.setOrigin(0.5, 0.875 + this.playerZ / (128 * 0.58));
    if (this.playerShadow) {
      this.playerShadow
        .setPosition(this.player.x, this.player.y + 2)
        .setScale(Math.max(0.52, 1 - this.playerZ / 110))
        .setDepth(this.player.y - 2);
    }

    if (this.guardTimer > 0) this.guardTimer -= dt;

    if (this.rollTimer > 0) {
      this.rollTimer -= dt;
      const rollP = Math.max(0, Math.min(1, 1 - this.rollTimer / ROLL_SECONDS));
      // rolamento mais longo que antes, mesma distância percorrida
      const spd = this.stats.moveSpeed * (3.15 - rollP * 1.15) * (0.36 / ROLL_SECONDS);
      this.moveEntityWithCollision(this.player, this.dodgeDir.x * spd * dt, this.dodgeDir.y * spd * dt, 10);
      if (Math.random() < 0.72) {
        this.spawnAfterimage(this.player.x, this.player.y, 0x38bdf8);
      }
      if (Math.random() < 0.45) {
        this.spawnBurst(this.player.x, this.player.y + 2, 0xcbd5e1, 2);
      }
      this.player.setDepth(this.player.y);
      return;
    }

    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dt;
      const spd = this.stats.moveSpeed * 2.45;
      this.moveEntityWithCollision(this.player, this.dodgeDir.x * spd * dt, this.dodgeDir.y * spd * dt, 10);
      if (Math.random() < 0.55) {
        this.spawnAfterimage(this.player.x, this.player.y, 0xdc2626);
      }
      this.player.setDepth(this.player.y);
      return;
    }

    let ix = this.virtualMove.x;
    let iy = this.virtualMove.y;

    if (this.isActionHeld('moveLeft') || this.keysPressed.has('ArrowLeft')) ix -= 1;
    if (this.isActionHeld('moveRight') || this.keysPressed.has('ArrowRight')) ix += 1;
    if (this.isActionHeld('moveUp') || this.keysPressed.has('ArrowUp')) iy -= 1;
    if (this.isActionHeld('moveDown') || this.keysPressed.has('ArrowDown')) iy += 1;

    const rawMag = Math.hypot(ix, iy);
    const localX = rawMag > 0.08 ? ix / Math.max(1, rawMag) : 0;
    const localY = rawMag > 0.08 ? iy / Math.max(1, rawMag) : 0;
    let targetX = localX;
    let targetY = localY;
    if (rawMag > 0.08) {
      const sinY = Math.sin(this.firstPersonYawRad);
      const cosY = Math.cos(this.firstPersonYawRad);
      const strafe = localX;
      const fwd = -localY;
      targetX = -cosY * strafe + sinY * fwd;
      targetY = sinY * strafe + cosY * fwd;
    }
    const smoothRate = rawMag > 0.08 ? 1 - Math.exp(-26 * dt) : 1 - Math.exp(-20 * dt);
    this.smoothMoveVec.x += (targetX - this.smoothMoveVec.x) * smoothRate;
    this.smoothMoveVec.y += (targetY - this.smoothMoveVec.y) * smoothRate;
    const mag = Math.hypot(this.smoothMoveVec.x, this.smoothMoveVec.y);

    if (mag > 0.06) {
      const nx = this.smoothMoveVec.x / Math.max(1, mag);
      const ny = this.smoothMoveVec.y / Math.max(1, mag);
      if (this.cameraMode === 'first_person') {
        const fx = Math.sin(this.firstPersonYawRad);
        const fy = Math.cos(this.firstPersonYawRad);
        this.facingVec = { x: fx, y: fy };
        this.updateFacingFromVec(fx, fy);
      } else if (rawMag > 0.08 && this.time.now > this.aimHoldUntilMs) {
        this.facingVec = { x: targetX, y: targetY };
        this.updateFacingFromVec(targetX, targetY);
      }

      const activeWpn = this.getEquippedWeapon();
      const activeCat = this.progress.transmogCategory ?? activeWpn.category;
      const wpnMoveBehavior = getWeaponDesignSpec(activeWpn.id, activeCat).behavior;

      const sprinting = this.isActionHeld('sprint');
      const standSpeedMult = this.standTransformedTimer > 0 ? 1.26 : 1.0;
      const footing = this.playerZ > 2 ? 1.18 : this.liquid === 'water' ? 0.62 : this.liquid === 'lava' ? 0.72 : 1;
      const spd = this.stats.moveSpeed * wpnMoveBehavior.walkMoveMult * standSpeedMult * (sprinting ? 1.28 : 1.0) * footing;
      this.moveEntityWithCollision(this.player, this.smoothMoveVec.x * spd * dt, this.smoothMoveVec.y * spd * dt, 10);

      // Shallow water wade splash sound & particles
      if (!this.inDungeon && !this.activeInterior && this.playerZ <= 1 && rawMag > 0.08) {
        const wtx = Math.floor(this.player.x / TILE_SIZE);
        const wty = Math.floor(this.player.y / TILE_SIZE);
        if (this.worldData.tiles[wty]?.[wtx] === 'water' && this.waterSplashCooldown <= 0) {
          this.waterSplashCooldown = sprinting ? 0.24 : 0.36;
          soundEngine.playWaterSplash(sprinting);
          this.spawnBurst(this.player.x, this.player.y + 2, 0xbae6fd, 5);
        }
      }

      // Subtle pixel footstep dust puff + magic/spirit hand motes when moving
      if (this.playerZ <= 0 && !this.liquid && this.stepDustTimer <= 0 && rawMag > 0.08) {
        this.stepDustTimer = sprinting ? 0.16 : 0.28;
        this.spawnBurst(this.player.x - nx * 4, this.player.y + 1, sprinting ? 0xe2e8f0 : 0xa8a29e, sprinting ? 3 : 2);
        if (
          activeCat === 'Cajado Arcano' ||
          activeCat === 'Lâminas Mágicas' ||
          activeCat === 'Armas Espirituais'
        ) {
          this.spawnBurst(
            this.player.x + (Math.random() - 0.5) * 16,
            this.player.y - 16,
            wpnMoveBehavior.slashColor,
            1
          );
        }
      }

      if (this.isJumping && this.actionAnimTimer <= 0) {
        const jKey = `${this.currentDeoorTexKey}_${this.playerVz > 0 ? 'jump' : 'fall'}_${this.facing}`;
        if (this.player.anims.currentAnim?.key !== jKey) this.player.play(jKey);
      } else if (this.actionAnimTimer <= 0) {
        const animKey = `${this.currentDeoorTexKey}_${sprinting ? 'run' : 'walk'}_${this.facing}`;
        if (this.player.anims.currentAnim?.key !== animKey) {
          this.player.play(animKey);
        }
        this.player.anims.timeScale = Math.max(0.82, Math.min(1.22, wpnMoveBehavior.walkMoveMult));
      }
    } else if (this.isJumping && this.actionAnimTimer <= 0) {
      const jKey = `${this.currentDeoorTexKey}_${this.playerVz > 0 ? 'jump' : 'fall'}_${this.facing}`;
      if (this.player.anims.currentAnim?.key !== jKey) this.player.play(jKey);
    } else if (this.actionAnimTimer <= 0) {
      const idleKey = `${this.currentDeoorTexKey}_idle_${this.facing}`;
      if (this.player.anims.currentAnim?.key !== idleKey) {
        this.player.play(idleKey);
      }
      this.player.anims.timeScale = 1.0;
    }

    this.player.setDepth(this.player.y);
  }

  private updateFacingFromVec(dx: number, dy: number): void {
    const angle = Math.atan2(dy, dx); // -PI..PI (0 = right, PI/2 = down)
    const octant = Math.round(angle / (Math.PI / 4));
    const map: Record<number, DeoorDir8> = {
      0: 'right',
      1: 'down_right',
      2: 'down',
      3: 'down_left',
      4: 'left',
      '-4': 'left',
      '-3': 'up_left',
      '-2': 'up',
      '-1': 'up_right',
    };
    this.facing = map[octant] ?? 'down';
  }

  private isWorldBlocked(wx: number, wy: number, radius = 10, passLiquids = false): boolean {
    return isWorldPositionBlocked(
      wx,
      wy,
      radius,
      this.worldData,
      this.worldColliderIndex,
      this.activeLayout,
      passLiquids
    );
  }

  /** Guarda-corpo: em cima da ponte só se cai na água ou na lava saltando. */
  private playerPassesLiquids(): boolean {
    const tile = this.worldData.tiles[Math.floor(this.player.y / TILE_SIZE)]?.[Math.floor(this.player.x / TILE_SIZE)];
    return tile !== 'bridge' || this.playerZ > 8;
  }

  private updateLiquid(dt: number): void {
    const dry = this.inDungeon || this.activeInterior || this.playerZ > 2;
    const kind = dry ? null : liquidAt(this.worldData.tiles, Math.floor(this.player.x / TILE_SIZE), Math.floor(this.player.y / TILE_SIZE));
    if (kind !== this.liquid) {
      this.liquid = kind;
      this.lavaTick = 0;
      if (kind === 'water') {
        if (this.rollTimer > 0 || this.dodgeTimer > 0) {
          this.rollTimer = 0;
          this.dodgeTimer = 0;
        }
        this.custom3DAnim = null;
        this.actionAnimTimer = 0;
        this.guardTimer = 0;
        soundEngine.playWaterSplash(true);
        this.spawnBurst(this.player.x, this.player.y, 0xbae6fd, 10);
        if (!this.swimHintShown) {
          this.swimHintShown = true;
          this.showBanner('Nadando: salte para sair mais rápido. Não dá para golpear dentro da água.');
        }
      }
    }
    if (kind !== 'lava') return;
    this.lavaTick -= dt;
    if (this.lavaTick <= 0) {
      this.lavaTick = LAVA_TICK_SECONDS;
      this.burnInLava();
    }
  }

  private burnInLava(): void {
    if (this.progress.hp <= 0) return;
    const damage = lavaDamage(this.stats.maxHp);
    this.progress.hp = Math.max(0, this.progress.hp - damage);
    this.playerHitFlash = 0.14;
    this.player.setTint(0xff7a18).setTintMode(Phaser.TintModes.FILL);
    soundEngine.playHurt();
    soundEngine.playSample('fire', { gain: 0.9, priority: 2 });
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.22);
    this.spawnBurst(this.player.x, this.player.y - 8, 0xff6a00, 14);
    this.spawnFloatingText(this.player.x, this.player.y - 26, `-${damage} QUEIMANDO`, '#fb923c', true);
    this.emitHud();
    if (this.progress.hp <= 0) this.handleDefeat();
  }

  private moveEntityWithCollision(sprite: Phaser.GameObjects.Sprite, dx: number, dy: number, radius = 10): void {
    const passLiquids = sprite === this.player && this.playerPassesLiquids();
    const res = resolveSweptMovement(sprite.x, sprite.y, dx, dy, radius, (wx, wy, r) =>
      this.isWorldBlocked(wx, wy, r, passLiquids)
    );
    sprite.x = res.x;
    sprite.y = res.y;

    if (sprite === this.player && (res.blockedX || res.blockedY) && this.wallImpactCooldown <= 0) {
      const fastImpact = Math.hypot(dx, dy) >= 7 || this.rollTimer > 0 || this.dodgeTimer > 0;
      if (fastImpact || this.inDungeon || this.activeInterior) {
        this.wallImpactCooldown = fastImpact ? 0.16 : 0.34;
        const ix = sprite.x + (res.blockedX ? Math.sign(dx) * (radius + 3) : 0);
        const iy = sprite.y + (res.blockedY ? Math.sign(dy) * (radius + 3) : 0);
        this.spawnBurst(ix, iy, this.activeLayout ? 0x94a3b8 : 0xd6d3d1, fastImpact ? 6 : 3);
        if (fastImpact) {
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.14);
          soundEngine.playDodge();
        }
      }
    }
  }

  private getMoveDirectionOrFacing(): { x: number; y: number } {
    let dx = this.virtualMove.x;
    let dy = this.virtualMove.y;
    if (this.isActionHeld('moveLeft') || this.keysPressed.has('ArrowLeft')) dx -= 1;
    if (this.isActionHeld('moveRight') || this.keysPressed.has('ArrowRight')) dx += 1;
    if (this.isActionHeld('moveUp') || this.keysPressed.has('ArrowUp')) dy -= 1;
    if (this.isActionHeld('moveDown') || this.keysPressed.has('ArrowDown')) dy += 1;
    const len = Math.hypot(dx, dy);
    if (len <= 0.1) return { ...this.facingVec };
    const lx = dx / len;
    const ly = dy / len;
    const sinY = Math.sin(this.firstPersonYawRad);
    const cosY = Math.cos(this.firstPersonYawRad);
    return {
      x: -cosY * lx + sinY * (-ly),
      y: sinY * lx + cosY * (-ly),
    };
  }

  /** Mira exatamente para o ponto do mundo sob o cursor do mouse (3ª pessoa) ou para a retícula da câmera (1ª pessoa). */
  private aimWithCamera(): void {
    let x = Math.sin(this.firstPersonYawRad);
    let y = Math.cos(this.firstPersonYawRad);

    if (this.cameraMode === 'third_person') {
      let aimedByMouse = false;
      if (this.lastPointerUsedForAim && this.lastPointerClient && this.bridge.onScreenToWorldPx) {
        const target = this.bridge.onScreenToWorldPx(this.lastPointerClient.x, this.lastPointerClient.y);
        if (target) {
          const vec = computeWorldAimVector(this.player.x, this.player.y, target.x, target.y, x, y);
          if (vec.valid) {
            x = vec.x;
            y = vec.y;
            aimedByMouse = true;
          }
        }
      }

      if (!aimedByMouse) {
        let best = 150;
        let aim: { x: number; y: number } | null = null;
        for (const e of this.enemies) {
          if (!e.sprite.active || e.hp <= 0) continue;
          const dx = e.sprite.x - this.player.x;
          const dy = e.sprite.y - this.player.y;
          const d = Math.hypot(dx, dy);
          if (d > 1 && d < best && (dx * x + dy * y) / d > 0.45) {
            best = d;
            aim = { x: dx / d, y: dy / d };
          }
        }
        if (aim) ({ x, y } = aim);
      }
    }

    this.facingVec = { x, y };
    this.updateFacingFromVec(x, y);
    this.aimHoldUntilMs = this.time.now + 380;
  }

  private performDodge(): void {
    if (this.liquid) return;
    if (this.dodgeCooldown > 0 || this.dodgeTimer > 0 || this.rollTimer > 0) return;
    if (this.inPrologue) this.prologueSteps.dodge = true;
    this.custom3DAnim = null;
    this.dodgeTimer = 0.22;
    this.dodgeCooldown = this.stats.dodgeCooldownMs / 1000;
    this.invulnTimer = 0.3;
    this.dodgeDir = this.getMoveDirectionOrFacing();
    this.player.play(`${this.currentDeoorTexKey}_dodge_${this.facing}`);
    soundEngine.playDodge();
    this.spawnBurst(this.player.x, this.player.y, 0xe2e8f0, 6);
  }

  private guardTimer = 0;
  private guardStarted = 0;
  private guardReadyAt = 0;

  /** Defesa: apara por completo no primeiro instante e reduz o dano enquanto a guarda está erguida. */
  private performBlock(): void {
    if (this.liquid === 'water') return;
    const now = this.time.now;
    if (now < this.guardReadyAt || this.rollTimer > 0 || this.dodgeTimer > 0 || this.isJumping) return;
    this.guardStarted = now;
    this.guardTimer = 0.9;
    this.guardReadyAt = now + 1300;
    this.custom3DAnim = 'block';
    this.actionAnimTimer = 0.9;
    this.actionAnimDuration = 0.9;
    soundEngine.playSample('armor_move', { gain: 0.7 });
  }

  private performRoll(): void {
    if (this.liquid || this.dodgeCooldown > 0 || this.rollTimer > 0 || this.dodgeTimer > 0) return;
    if (this.inPrologue) this.prologueSteps.roll = true;
    this.custom3DAnim = 'roll';
    this.rollTimer = ROLL_SECONDS;
    this.actionAnimTimer = ROLL_SECONDS;
    this.actionAnimDuration = ROLL_SECONDS;
    this.dodgeCooldown = (this.stats.dodgeCooldownMs / 1000) * 1.05;
    this.invulnTimer = ROLL_SECONDS + 0.04;
    this.dodgeDir = this.getMoveDirectionOrFacing();
    this.facingVec = { ...this.dodgeDir };
    this.updateFacingFromVec(this.dodgeDir.x, this.dodgeDir.y);
    this.player.play(`${this.currentDeoorTexKey}_roll_${this.facing}`);
    soundEngine.playDodge();
    this.spawnBurst(this.player.x, this.player.y, 0x38bdf8, 8);
  }

  private performJump(): void {
    if (this.isJumping || this.playerZ > 0) return;
    if (this.inPrologue) this.prologueSteps.jump = true;
    this.custom3DAnim = null;
    this.isJumping = true;
    // da água sai um pulo curto; da lava, um impulso maior para escapar
    this.playerVz = this.liquid === 'water' ? 170 : this.liquid === 'lava' ? 260 : 230;
    this.invulnTimer = Math.max(this.invulnTimer, 0.22);
    this.player.play(`${this.currentDeoorTexKey}_jump_${this.facing}`);
    soundEngine.playJump();
    this.spawnBurst(this.player.x, this.player.y, 0xf8fafc, 5);
  }

  private updateComboTimingRing(category: WeaponCategory): void {
    const gfx = this.comboTimingRingGfx;
    if (!gfx || !this.player) return;
    gfx.clear();
    if (!this.comboState.windowOpen) return;

    const snap = getComboHudSnapshot(this.comboState, category);
    const rx = 20;
    const ry = 10;
    const px = this.player.x;
    const py = this.player.y + 3;
    gfx.setDepth(this.player.y - 1);

    // Base timing track beneath Deoor
    gfx.lineStyle(2, snap.inSweetSpot ? 0xfacc15 : 0x38bdf8, snap.inSweetSpot ? 0.88 : 0.45);
    gfx.strokeEllipse(px, py, rx * 2, ry * 2);

    // Contracting timing cursor ring toward center sweet-spot
    const shrink = 1.65 - snap.windowProgress * 0.95;
    const ringAlpha = snap.inSweetSpot ? 0.95 : 0.65;
    const ringColor = snap.inSweetSpot ? 0xfde047 : 0x94a3b8;
    gfx.lineStyle(snap.inSweetSpot ? 2.6 : 1.6, ringColor, ringAlpha);
    gfx.strokeEllipse(px, py, rx * 2 * shrink, ry * 2 * shrink);
  }

  private performAttack(): void {
    if (this.liquid === 'water') return;
    this.aimWithCamera();
    if (this.attackCooldown > 0) return;
    if (this.inPrologue) this.prologueSteps.attack = true;

    const activeStand = this.progress.stands.find((s) => s.id === this.progress.activeStandId && s.unlocked);
    const isTransformed = this.standTransformedTimer > 0 && Boolean(activeStand);
    const standTransformBonus = isTransformed && activeStand ? computeStandTransformDamageMult(activeStand.level) : 1.0;

    const weapon = this.getEquippedWeapon();
    const cat = this.progress.transmogCategory ?? weapon.category;
    const { behavior } = getWeaponDesignSpec(weapon.id, cat);
    // cada arma tem seu tempo: leves são rápidas, pesadas demoram e batem forte
    const catCadence = {
      'Espadas Duplas': 0.28, Katana: 0.32, 'Espadão': 0.66, 'Lâminas Mágicas': 0.36, 'Lança': 0.46,
      'Espada e Escudo': 0.42, 'Cajado Arcano': 0.54, 'Grimório': 0.5, Arco: 0.44, 'Armas Espirituais': 0.34,
    }[cat];
    const baseCd = catCadence / Math.max(0.6, this.stats.attackSpeedMult * (isTransformed ? 1.18 : 1.0));
    this.attackCooldown = baseCd;

    const comboRes = advanceComboSequence(this.comboState, cat, baseCd);
    this.comboState = comboRes.nextState;
    const step = comboRes.executedStep;
    const isFinisher = comboRes.isFinisher;
    const dmgMult = comboRes.damageMultiplier * standTransformBonus;
    const finisherSpec = comboRes.finisherSpec;
    if (isTransformed && activeStand) {
      const archId: StandArchetypeId = activeStand.archetypeId ?? 'caos';
      this.standSprite.play(`stand_${archId}_strike`, true);
      this.spawnBurst(this.player.x + this.facingVec.x * 24, this.player.y - 6 + this.facingVec.y * 24, activeStand.color, 7);
    }

    const isPlunge = this.playerZ > 8;
    const isSprintingOrDash =
      !isPlunge &&
      (this.dodgeTimer > 0 ||
        this.rollTimer > 0 ||
        ((this.keysPressed.has('ShiftLeft') || this.keysPressed.has('ShiftRight')) &&
          Math.hypot(this.smoothMoveVec.x, this.smoothMoveVec.y) > 0.35));
    const isRangedCat = cat === 'Arco' || cat === 'Cajado Arcano' || cat === 'Grimório';
    const isThrust = !isPlunge && !isSprintingOrDash && !isRangedCat && (cat === 'Lança' || (cat === 'Katana' && step === 1));

    const atkAnim = isPlunge ? 'atk3' : step === 2 ? 'atk3' : step === 1 ? 'atk2' : 'atk1';
    this.custom3DAnim = isPlunge
      ? 'atk_plunge'
      : isSprintingOrDash && !isRangedCat
        ? 'atk_spin'
        : isThrust
          ? 'atk_thrust'
          : null;
    const dur = Math.max(0.24, baseCd * 0.88);
    this.actionAnimTimer = dur;
    this.actionAnimDuration = dur;
    this.lastActionFlip = step === 1;
    this.player.play(`${this.currentDeoorTexKey}_${atkAnim}_${this.facing}`);
    this.player.anims.timeScale = behavior.animTimeScale;

    if (isPlunge) {
      this.playerVz = Math.min(this.playerVz, -420);
      this.drawShockwaveRing(this.player.x, this.player.y - 2, 62, behavior.slashColor);
      this.spawnBurst(this.player.x, this.player.y, behavior.slashSecondaryColor, 10);
    } else if (isSprintingOrDash && !isRangedCat) {
      this.drawSlashArc(
        this.player.x,
        this.player.y - 6,
        Math.atan2(this.facingVec.y, this.facingVec.x),
        weapon.range + behavior.reachBonus + 10,
        behavior.slashColor,
        false,
        behavior.slashSecondaryColor,
        1.2
      );
    }

    // Per-weapon & per-combo-step forward lunge or tactical recoil
    const stepLunge = (behavior.comboStepLunges[step] ?? behavior.lungePx) + (isSprintingOrDash ? 10 : 0);
    if (stepLunge > 0) {
      this.moveEntityWithCollision(
        this.player,
        this.facingVec.x * stepLunge,
        this.facingVec.y * stepLunge,
        10
      );
      if (cat === 'Katana' && step >= 1) {
        this.spawnAfterimage(
          this.player.x - this.facingVec.x * 14,
          this.player.y - this.facingVec.y * 14,
          behavior.slashSecondaryColor
        );
      }
    } else if (behavior.recoilPx > 0) {
      this.moveEntityWithCollision(
        this.player,
        -this.facingVec.x * behavior.recoilPx,
        -this.facingVec.y * behavior.recoilPx,
        10
      );
    }

    const isHeavy = cat === 'Espadão' || cat === 'Lança';
    soundEngine.playWeaponAttack(weapon.id, cat, step, isHeavy || isFinisher);
    soundEngine.playComboTimingAccent(comboRes.timingGrade, isFinisher, cat);

    if (isFinisher) {
      const label = `${finisherSpec.callout} ×${dmgMult.toFixed(2)}`;
      const color = comboRes.timingGrade === 'perfect' ? '#fde047' : finisherSpec.accentHex;
      this.spawnFloatingText(this.player.x, this.player.y - 36, label, color, true);
    } else if (comboRes.timingGrade !== 'opener') {
      const gradeLabel = formatTimingGradeLabel(comboRes.timingGrade);
      const color =
        comboRes.timingGrade === 'perfect'
          ? '#fde047'
          : comboRes.timingGrade === 'good'
            ? '#38bdf8'
            : '#cbd5e1';
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 32,
        `${gradeLabel} ×${dmgMult.toFixed(2)}`,
        color,
        comboRes.timingGrade === 'perfect'
      );
    }

    const arcAngle = Math.atan2(this.facingVec.y, this.facingVec.x);
    this.spawnWeaponAttackTrail(
      cat,
      arcAngle,
      weapon.range + behavior.reachBonus * 0.65,
      step,
      isFinisher
    );
    if (isFinisher) {
      this.bridge.onWorld3DSlash?.(
        this.player.x + this.facingVec.x * 20,
        this.player.y - 8 + this.facingVec.y * 20,
        arcAngle,
        finisherSpec.accentColor,
        behavior.trailWidth * 1.25
      );
    }

    if (cat === 'Cajado Arcano') {
      const dmgRes = computeAttackDamage(this.stats, dmgMult, 0, Math.random());
      if (step === 0) {
        this.firePlayerProjectile(
          this.facingVec.x,
          this.facingVec.y,
          'fx_orb',
          330,
          dmgRes.damage,
          behavior.projectileTint,
          false,
          dmgMult
        );
      } else if (step === 1) {
        for (const offset of [-0.14, 0.14]) {
          const a = arcAngle + offset;
          this.firePlayerProjectile(
            Math.cos(a),
            Math.sin(a),
            'fx_orb',
            340,
            Math.round(dmgRes.damage * 0.65),
            behavior.projectileTint,
            false,
            dmgMult * 0.65
          );
        }
      } else {
        this.firePlayerProjectile(
          this.facingVec.x,
          this.facingVec.y,
          'fx_orb',
          295,
          dmgRes.damage,
          behavior.slashSecondaryColor,
          true,
          dmgMult
        );
      }
      this.awardMastery(weapon.category, isFinisher ? 12 : 8);
    } else if (cat === 'Grimório') {
      const dmgRes = computeAttackDamage(this.stats, dmgMult, 0, Math.random());
      if (step === 0) {
        this.drawMagicSigil(this.player.x + this.facingVec.x * 14, this.player.y + this.facingVec.y * 14, 0x818cf8, 22);
        for (const offset of [-0.08, 0.08]) {
          const a = arcAngle + offset;
          this.firePlayerProjectile(
            Math.cos(a),
            Math.sin(a),
            'fx_orb',
            345,
            Math.round(dmgRes.damage * 0.58),
            behavior.projectileTint,
            false,
            dmgMult * 0.58
          );
        }
      } else if (step === 1) {
        this.drawMagicSigil(this.player.x + this.facingVec.x * 16, this.player.y + this.facingVec.y * 16, 0xfacc15, 28);
        for (const offset of [-0.18, 0, 0.18]) {
          const a = arcAngle + offset;
          this.firePlayerProjectile(
            Math.cos(a),
            Math.sin(a),
            'fx_orb',
            355,
            Math.round(dmgRes.damage * 0.48),
            offset === 0 ? 0xfacc15 : behavior.projectileTint,
            false,
            dmgMult * 0.48
          );
        }
      } else {
        this.firePlayerProjectile(
          this.facingVec.x,
          this.facingVec.y,
          'fx_orb',
          320,
          dmgRes.damage,
          0xfacc15,
          true,
          dmgMult * 0.9
        );
      }
      this.awardMastery(weapon.category, isFinisher ? 12 : 8);
    } else if (cat === 'Arco') {
      const dmgRes = computeAttackDamage(this.stats, dmgMult, 0, Math.random());
      if (step === 0) {
        this.firePlayerProjectile(
          this.facingVec.x,
          this.facingVec.y,
          'fx_arrow',
          425,
          dmgRes.damage,
          behavior.projectileTint,
          false,
          dmgMult
        );
      } else if (step === 1) {
        for (const offset of [-0.08, 0.08]) {
          const a = arcAngle + offset;
          this.firePlayerProjectile(
            Math.cos(a),
            Math.sin(a),
            'fx_arrow',
            435,
            Math.round(dmgRes.damage * 0.62),
            behavior.projectileTint,
            false,
            dmgMult * 0.62
          );
        }
      } else {
        for (const offset of [-0.2, 0, 0.2]) {
          const a = arcAngle + offset;
          this.firePlayerProjectile(
            Math.cos(a),
            Math.sin(a),
            'fx_arrow',
            455,
            Math.round(dmgRes.damage * 0.54),
            offset === 0 ? 0xfacc15 : behavior.projectileTint,
            false,
            dmgMult * 0.54
          );
        }
      }
      this.awardMastery(weapon.category, isFinisher ? 12 : 8);
    } else if (cat === 'Lâminas Mágicas' || cat === 'Armas Espirituais') {
      if (step === 1) {
        const projDmg = Math.round(computeAttackDamage(this.stats, dmgMult * 0.52, 0, Math.random()).damage);
        for (const da of [-0.18, 0.18]) {
          const a = arcAngle + da;
          this.firePlayerProjectile(
            Math.cos(a),
            Math.sin(a),
            'fx_orb',
            335,
            projDmg,
            behavior.projectileTint,
            false,
            dmgMult * 0.52
          );
        }
      } else if (step === 2) {
        const projDmg = Math.round(computeAttackDamage(this.stats, dmgMult * 0.8, 0, Math.random()).damage);
        this.firePlayerProjectile(
          this.facingVec.x,
          this.facingVec.y,
          'fx_orb',
          355,
          projDmg,
          behavior.projectileTint,
          false,
          dmgMult * 0.8
        );
      }
      this.hitEnemiesInArc(
        this.player.x,
        this.player.y,
        arcAngle,
        weapon.range + behavior.reachBonus,
        behavior.arcSpreadRad,
        dmgMult,
        weapon.knockback,
        weapon.category
      );
    } else {
      if (cat === 'Espada e Escudo' && step === 1) {
        this.invulnTimer = Math.max(this.invulnTimer, 0.24);
        this.drawShockwaveRing(
          this.player.x + this.facingVec.x * 24,
          this.player.y - 6 + this.facingVec.y * 24,
          48,
          behavior.slashColor
        );
        this.hitEnemiesInArc(
          this.player.x,
          this.player.y,
          arcAngle,
          weapon.range + behavior.reachBonus + 8,
          1.55,
          dmgMult,
          weapon.knockback * 1.45,
          weapon.category
        );
      } else {
        if (cat === 'Lança' && step >= 1) {
          this.spawnBurst(
            this.player.x + this.facingVec.x * 32,
            this.player.y - 6 + this.facingVec.y * 32,
            behavior.slashSecondaryColor,
            step === 2 ? 8 : 4
          );
        }

        const attackArcSpan =
          this.custom3DAnim === 'atk_spin' || this.custom3DAnim === 'atk_plunge'
            ? Math.PI * 1.9
            : behavior.arcSpreadRad;
        const attackDmgMult = this.custom3DAnim === 'atk_plunge' ? dmgMult * 1.25 : dmgMult;
        this.hitEnemiesInArc(
          this.player.x,
          this.player.y,
          arcAngle,
          weapon.range + behavior.reachBonus + (this.custom3DAnim === 'atk_plunge' ? 14 : 0),
          attackArcSpan,
          attackDmgMult,
          weapon.knockback,
          weapon.category
        );
      }
    }

    if (isFinisher) {
      this.executeWeaponFinisher(weapon.category, cat, arcAngle, comboRes.timingGrade, dmgMult, finisherSpec);
    }
    this.emitHud();
  }

  private executeWeaponFinisher(
    masteryCategory: WeaponCategory,
    activeCategory: WeaponCategory,
    arcAngle: number,
    grade: TimingGrade,
    dmgMult: number,
    spec: WeaponFinisherSpec
  ): void {
    const dirX = Math.cos(arcAngle);
    const dirY = Math.sin(arcAngle);
    const isPerfect = grade === 'perfect';
    this.cameraTrauma = Math.min(1, this.cameraTrauma + (isPerfect ? 0.34 : 0.22));

    if (spec.id === 'katana_iaijutsu_dimensional') {
      // Iaijutsu Dimension Dash + 3 Cyan/Silver Afterimages + Crossed Dimension Beam + Delayed Judgment Cut
      for (let i = 0; i < 3; i++) {
        this.spawnAfterimage(
          this.player.x - dirX * i * 10,
          this.player.y - dirY * i * 10,
          i % 2 === 0 ? 0x38bdf8 : 0xe2e8f0
        );
      }
      this.moveEntityWithCollision(this.player, dirX * 36, dirY * 36, 10);
      const cutX = this.player.x + dirX * 32;
      const cutY = this.player.y - 8 + dirY * 32;
      this.drawSlashArc(cutX, cutY, arcAngle, 92, 0xe2e8f0, false, 0x38bdf8, 1.35);
      this.drawSlashArc(cutX, cutY, arcAngle, 92, 0x38bdf8, true, 0xffffff, 1.25);

      const slashBeam = this.add.rectangle(cutX, cutY, 118, 4, 0xf8fafc).setRotation(arcAngle + 0.52).setDepth(9965);
      const slashBeam2 = this.add.rectangle(cutX, cutY, 118, 4, 0x38bdf8).setRotation(arcAngle - 0.52).setDepth(9965);
      this.tweens.add({
        targets: [slashBeam, slashBeam2],
        scaleX: 1.35,
        alpha: 0,
        duration: 240,
        onComplete: () => {
          slashBeam.destroy();
          slashBeam2.destroy();
        },
      });
      this.hitstopTimer = Math.max(this.hitstopTimer, isPerfect ? 0.065 : 0.042);

      // Delayed Judgment Cut detonation
      this.time.delayedCall(145, () => {
        if (!this.scene?.isActive()) return;
        this.drawShockwaveRing(cutX, cutY, isPerfect ? 78 : 64, 0x38bdf8);
        this.spawnBurst(cutX, cutY, 0xe2e8f0, 14);
        this.hitEnemiesInArc(cutX, cutY, 0, isPerfect ? 78 : 64, Math.PI * 2, dmgMult * 0.62, 130, masteryCategory);
      });
    } else if (spec.id === 'staff_arcane_supernova') {
      // Giant rotating Arcane Sigil + converging star motes + Supernova AoE burst
      const cx = this.player.x + dirX * 42;
      const cy = this.player.y - 6 + dirY * 42;
      this.drawMagicSigil(cx, cy, 0x38bdf8, 56);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const mote = this.add
          .rectangle(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52, 5, 5, i % 2 === 0 ? 0x38bdf8 : 0xc084fc)
          .setDepth(9960);
        this.tweens.add({
          targets: mote,
          x: cx,
          y: cy,
          duration: 165,
          onComplete: () => mote.destroy(),
        });
      }
      this.time.delayedCall(170, () => {
        if (!this.scene?.isActive()) return;
        this.drawShockwaveRing(cx, cy, isPerfect ? 105 : 88, 0xc084fc);
        this.drawShockwaveRing(cx, cy, 62, 0x38bdf8);
        this.spawnBurst(cx, cy, 0xc084fc, 16);
        this.hitEnemiesInArc(cx, cy, 0, isPerfect ? 102 : 84, Math.PI * 2, dmgMult * 0.65, 160, masteryCategory);
      });
    } else if (spec.id === 'grimoire_eternal_seals') {
      // Open-tome rune circle + 3 cascading Eternal Seals exploding forward
      this.drawMagicSigil(this.player.x, this.player.y, 0x818cf8, 48);
      const distances = [40, 84, 128];
      distances.forEach((distPx, idx) => {
        this.time.delayedCall(idx * 90, () => {
          if (!this.scene?.isActive()) return;
          const sx = this.player.x + dirX * distPx;
          const sy = this.player.y - 4 + dirY * distPx;
          this.drawMagicSigil(sx, sy, idx % 2 === 0 ? 0x818cf8 : 0xfacc15, 34);
          this.drawShockwaveRing(sx, sy, 54, idx % 2 === 0 ? 0xfacc15 : 0x818cf8);
          this.spawnBurst(sx, sy, 0xfacc15, 10);
          this.hitEnemiesInArc(sx, sy, 0, 56, Math.PI * 2, dmgMult * 0.42, 115, masteryCategory);
        });
      });
    } else if (spec.id === 'spear_dragon_meteor') {
      // Blazing Dragon Dash + 3 staggered supersonic Phantom Lance streaks + Meteor Impact Explosion
      this.spawnAfterimage(this.player.x, this.player.y, 0xef4444);
      this.moveEntityWithCollision(this.player, dirX * 32, dirY * 32, 10);
      this.spawnAfterimage(this.player.x - dirX * 14, this.player.y - dirY * 14, 0xfbbf24);

      for (let i = 0; i < 3; i++) {
        this.time.delayedCall(i * 55, () => {
          if (!this.scene?.isActive()) return;
          const spread = (i - 1) * 0.14;
          const a = arcAngle + spread;
          const lx = this.player.x + Math.cos(a) * 58;
          const ly = this.player.y - 6 + Math.sin(a) * 58;
          const lanceStreak = this.add
            .rectangle(lx, ly, 92, 6, i === 1 ? 0xfbbf24 : 0xef4444)
            .setRotation(a)
            .setDepth(9965);
          this.tweens.add({
            targets: lanceStreak,
            x: lx + Math.cos(a) * 44,
            y: ly + Math.sin(a) * 44,
            scaleX: 1.35,
            alpha: 0,
            duration: 180,
            onComplete: () => lanceStreak.destroy(),
          });
        });
      }

      const impactX = this.player.x + dirX * 68;
      const impactY = this.player.y - 4 + dirY * 68;
      this.time.delayedCall(125, () => {
        if (!this.scene?.isActive()) return;
        this.drawShockwaveRing(impactX, impactY, isPerfect ? 94 : 78, 0xef4444);
        this.drawShockwaveRing(impactX, impactY, 54, 0xfbbf24);
        this.spawnBurst(impactX, impactY, 0xfbbf24, 16);
        this.hitEnemiesInArc(impactX, impactY, 0, isPerfect ? 88 : 74, Math.PI * 2, dmgMult * 0.62, 195, masteryCategory);
      });
    } else if (spec.id === 'dual_cross_tempest') {
      const fx = this.player.x + dirX * 22;
      const fy = this.player.y - 6 + dirY * 22;
      this.drawSlashArc(fx, fy, arcAngle, 78, 0x38bdf8, false, 0xc084fc, 1.15);
      this.drawSlashArc(fx, fy, arcAngle, 78, 0xc084fc, true, 0xffffff, 1.15);
      this.drawShockwaveRing(fx, fy, 58, 0x38bdf8);
      this.time.delayedCall(85, () => {
        if (!this.scene?.isActive()) return;
        this.hitEnemiesInArc(this.player.x, this.player.y, arcAngle, 78, Math.PI * 1.4, dmgMult * 0.45, 110, masteryCategory);
      });
    } else if (spec.id === 'greatsword_titan_fissure') {
      const fx = this.player.x + dirX * 48;
      const fy = this.player.y - 4 + dirY * 48;
      this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.25);
      this.drawShockwaveRing(fx, fy, isPerfect ? 96 : 80, 0xf59e0b);
      this.drawShockwaveRing(fx, fy, 56, 0xfef08a);
      this.spawnBurst(fx, fy, 0xf59e0b, 14);
      this.hitEnemiesInArc(fx, fy, 0, 82, Math.PI * 2, dmgMult * 0.48, 220, masteryCategory);
    } else if (spec.id === 'shield_aegis_radiant') {
      this.invulnTimer = Math.max(this.invulnTimer, 0.36);
      this.drawShockwaveRing(this.player.x, this.player.y - 6, 92, 0x38bdf8);
      this.drawShockwaveRing(this.player.x, this.player.y - 6, 56, 0xfacc15);
      this.hitEnemiesInArc(this.player.x, this.player.y, 0, 92, Math.PI * 2, dmgMult * 0.44, 240, masteryCategory);
    } else if (spec.id === 'bow_tempest_volley') {
      this.drawShockwaveRing(this.player.x, this.player.y - 4, 48, 0x4ade80);
      const extraDmg = Math.round(computeAttackDamage(this.stats, dmgMult * 0.48, 0, Math.random()).damage);
      for (const offset of [-0.32, 0.32]) {
        const a = arcAngle + offset;
        this.firePlayerProjectile(Math.cos(a), Math.sin(a), 'fx_arrow', 465, extraDmg, 0xfacc15, false, dmgMult * 0.48);
      }
    } else {
      // magic_blade_ether_crescent & spirit_seraph_chorus
      const cx = this.player.x + dirX * 26;
      const cy = this.player.y - 6 + dirY * 26;
      this.drawMagicSigil(cx, cy, spec.accentColor, 44);
      this.drawShockwaveRing(cx, cy, 74, spec.secondaryColor);
      this.spawnBurst(cx, cy, spec.accentColor, 14);
      this.hitEnemiesInArc(cx, cy, 0, 74, Math.PI * 2, dmgMult * 0.45, 145, masteryCategory);
    }
    void activeCategory;
  }

  private performHeavyAttack(): void {
    if (this.liquid === 'water') return;
    this.aimWithCamera();
    if (this.attackCooldown > 0) return;
    if (this.inPrologue) this.prologueSteps.heavy = true;
    const activeStand = this.progress.stands.find((s) => s.id === this.progress.activeStandId && s.unlocked);
    const isTransformed = this.standTransformedTimer > 0 && Boolean(activeStand);
    const standTransformBonus = isTransformed && activeStand ? computeStandTransformDamageMult(activeStand.level) : 1.0;

    const weapon = this.getEquippedWeapon();
    const cat = this.progress.transmogCategory ?? weapon.category;
    const { behavior } = getWeaponDesignSpec(weapon.id, cat);
    const isPlunge = this.playerZ > 8;
    const isSprinting =
      this.keysPressed.has('ShiftLeft') ||
      this.keysPressed.has('ShiftRight') ||
      this.dodgeTimer > 0;
    this.custom3DAnim = isPlunge
      ? 'atk_plunge'
      : isSprinting && cat !== 'Arco' && cat !== 'Cajado Arcano' && cat !== 'Grimório'
        ? 'atk_spin'
        : cat === 'Lança'
          ? 'atk_thrust'
          : null;
    if (isPlunge) {
      this.playerVz = Math.min(this.playerVz, -440);
    }
    this.attackCooldown = 0.56 / Math.max(0.6, this.stats.attackSpeedMult);
    this.actionAnimTimer = 0.34;
    this.actionAnimDuration = 0.34;
    this.lastActionFlip = false;
    this.player.play(`${this.currentDeoorTexKey}_atk3_${this.facing}`);
    soundEngine.playWeaponAttack(weapon.id, cat, 2, true);
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.22);

    if (isTransformed && activeStand) {
      const archId: StandArchetypeId = activeStand.archetypeId ?? 'caos';
      this.standSprite.play(`stand_${archId}_strike`, true);
      soundEngine.playStandPower(archId, false);
      this.drawShockwaveRing(
        this.player.x + this.facingVec.x * 26,
        this.player.y - 6 + this.facingVec.y * 26,
        82,
        activeStand.color
      );
    }

    const angle = Math.atan2(this.facingVec.y, this.facingVec.x);
    this.spawnWeaponAttackTrail(
      cat,
      angle,
      weapon.range + behavior.reachBonus + 12,
      2,
      true
    );
    this.bridge.onWorld3DSlash?.(
      this.player.x + this.facingVec.x * 24,
      this.player.y - 8 + this.facingVec.y * 24,
      angle,
      isTransformed && activeStand ? activeStand.color : behavior.slashColor,
      1.35 * behavior.trailWidth
    );
    if (cat === 'Cajado Arcano' || cat === 'Grimório' || cat === 'Arco') {
      const dmgRes = computeAttackDamage(this.stats, 1.65 * standTransformBonus, 0, Math.random());
      this.firePlayerProjectile(
        this.facingVec.x,
        this.facingVec.y,
        cat === 'Arco' ? 'fx_arrow' : 'fx_orb',
        365,
        dmgRes.damage,
        isTransformed && activeStand ? activeStand.color : behavior.projectileTint,
        cat === 'Cajado Arcano' || cat === 'Grimório',
        1.65 * standTransformBonus
      );
    } else {
      const heavyLunge = Math.max(12, behavior.lungePx + 6);
      this.moveEntityWithCollision(this.player, this.facingVec.x * heavyLunge, this.facingVec.y * heavyLunge, 10);
      this.drawShockwaveRing(
        this.player.x + this.facingVec.x * 26,
        this.player.y - 6 + this.facingVec.y * 26,
        56 + behavior.reachBonus * 0.6,
        isTransformed && activeStand ? activeStand.color : behavior.slashSecondaryColor
      );
      this.hitEnemiesInArc(
        this.player.x,
        this.player.y,
        angle,
        weapon.range + behavior.reachBonus + 14,
        Math.min(Math.PI * 1.9, behavior.arcSpreadRad + 0.25),
        1.72 * standTransformBonus,
        weapon.knockback * 1.4,
        weapon.category
      );
    }
    this.awardMastery(weapon.category, 14);
  }

  private performWeaponSpecial(): void {
    if (this.liquid === 'water') return;
    this.aimWithCamera();
    const weapon = this.getEquippedWeapon();
    const cat = this.progress.transmogCategory ?? weapon.category;
    const design = getWeaponDesignSpec(weapon.id, cat);
    const { behavior } = design;
    if (this.specialCooldown > 0) return;
    if (this.inPrologue) this.prologueSteps.special = true;

    const energyReduction = this.progress.classSkills.some((s) => s.unlocked && s.bonusType === 'energyCost')
      ? 0.8
      : 1.0;
    const cost = Math.round(weapon.energyCostSpecial * energyReduction);
    if (this.progress.energy < cost) {
      this.showBanner('Energia insuficiente!');
      return;
    }

    const spPrimary = weapon.specialPrimaryColor
      ? Number.parseInt(weapon.specialPrimaryColor.replace('#', ''), 16)
      : behavior.slashColor;
    const spSecondary = weapon.specialSecondaryColor
      ? Number.parseInt(weapon.specialSecondaryColor.replace('#', ''), 16)
      : behavior.slashSecondaryColor;

    this.progress.energy -= cost;
    this.specialCooldown = 3.6;
    const isMagicWeapon =
      cat === 'Cajado Arcano' || cat === 'Grimório' || cat === 'Lâminas Mágicas' || cat === 'Armas Espirituais';
    const dur = isMagicWeapon ? 0.36 : 0.3;
    this.actionAnimTimer = dur;
    this.actionAnimDuration = dur;
    this.lastActionFlip = false;
    this.player.play(`${this.currentDeoorTexKey}_${isMagicWeapon ? 'cast' : 'atk3'}_${this.facing}`);
    soundEngine.playWeaponSpecial(weapon.id, cat);

    const angle = Math.atan2(this.facingVec.y, this.facingVec.x);
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 34,
      weapon.specialName,
      weapon.specialPrimaryColor ?? '#fde047',
      true
    );
    this.spawnWeaponAttackTrail(
      cat,
      angle,
      weapon.range + behavior.reachBonus + 24,
      2,
      true
    );
    this.bridge.onWorld3DSlash?.(
      this.player.x + this.facingVec.x * 26,
      this.player.y - 10 + this.facingVec.y * 26,
      angle,
      spPrimary,
      1.65 * behavior.trailWidth
    );

    if (cat === 'Cajado Arcano') {
      this.drawMagicSigil(this.player.x, this.player.y + 2, spPrimary, 48);
      this.firePlayerProjectile(
        this.facingVec.x,
        this.facingVec.y,
        'fx_orb',
        270,
        Math.round(this.stats.magicPower * 1.85),
        spPrimary,
        true,
        1.85
      );
    } else if (cat === 'Grimório') {
      this.drawMagicSigil(this.player.x, this.player.y + 2, spPrimary, 54);
      for (const offset of [-0.24, 0, 0.24]) {
        const a = angle + offset;
        this.firePlayerProjectile(
          Math.cos(a),
          Math.sin(a),
          'fx_orb',
          295,
          Math.round(this.stats.magicPower * 1.15),
          offset === 0 ? spSecondary : spPrimary,
          true,
          1.15
        );
      }
    } else if (cat === 'Arco') {
      this.drawMagicSigil(this.player.x, this.player.y + 2, spPrimary, 36);
      for (let i = -2; i <= 2; i++) {
        const a = angle + i * 0.16;
        this.firePlayerProjectile(
          Math.cos(a),
          Math.sin(a),
          'fx_arrow',
          435,
          Math.round(this.stats.attackPower * 0.88),
          i === 0 ? spSecondary : spPrimary
        );
      }
    } else if (cat === 'Espadão') {
      this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.55);
      this.drawShockwaveRing(this.player.x, this.player.y, 102, spPrimary);
      this.drawShockwaveRing(this.player.x, this.player.y, 68, spSecondary);
      this.spawnBurst(this.player.x, this.player.y, spPrimary, 16);
      this.hitEnemiesInArc(this.player.x, this.player.y, angle, 102, Math.PI * 2, 2.25, 290, weapon.category);
    } else if (cat === 'Lança') {
      this.moveEntityWithCollision(this.player, this.facingVec.x * 78, this.facingVec.y * 78, 10);
      this.drawShockwaveRing(this.player.x, this.player.y, 74, spPrimary);
      this.firePlayerProjectile(
        this.facingVec.x,
        this.facingVec.y,
        'fx_arrow',
        470,
        Math.round(this.stats.attackPower * 1.65),
        spPrimary
      );
      this.hitEnemiesInArc(
        this.player.x,
        this.player.y,
        angle,
        weapon.range + 46,
        1.3,
        2.15,
        weapon.knockback * 1.5,
        weapon.category
      );
    } else if (cat === 'Lâminas Mágicas' || cat === 'Armas Espirituais') {
      this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.35);
      for (let i = -1; i <= 1; i++) {
        const a = angle + i * 0.25;
        this.firePlayerProjectile(
          Math.cos(a),
          Math.sin(a),
          'fx_orb',
          330,
          Math.round((this.stats.attackPower + this.stats.magicPower) * 0.65),
          i === 0 ? spSecondary : spPrimary
        );
      }
      this.drawSlashArc(
        this.player.x,
        this.player.y - 6,
        angle,
        weapon.range + 30,
        spPrimary,
        false,
        spSecondary,
        behavior.trailWidth
      );
      this.drawSlashArc(
        this.player.x,
        this.player.y - 6,
        angle,
        weapon.range + 30,
        spSecondary,
        true,
        0xffffff,
        behavior.trailWidth
      );
      this.hitEnemiesInArc(
        this.player.x,
        this.player.y,
        angle,
        weapon.range + 30,
        Math.PI * 1.75,
        1.95,
        weapon.knockback,
        weapon.category
      );
    } else {
      this.moveEntityWithCollision(this.player, this.facingVec.x * 58, this.facingVec.y * 58, 10);
      this.drawSlashArc(
        this.player.x,
        this.player.y - 6,
        angle,
        weapon.range + 28,
        spPrimary,
        false,
        spSecondary,
        behavior.trailWidth
      );
      this.drawSlashArc(
        this.player.x,
        this.player.y - 6,
        angle,
        weapon.range + 28,
        spSecondary,
        true,
        0xffffff,
        behavior.trailWidth
      );
      this.hitEnemiesInArc(
        this.player.x,
        this.player.y,
        angle,
        weapon.range + 34,
        Math.PI * 1.5,
        2.0,
        weapon.knockback * 1.3,
        weapon.category
      );
    }

    this.awardMastery(weapon.category, 16);
    this.emitHud();
  }

  private tickActiveTraps(dt: number): void {
    if (this.activeTraps.length === 0) return;
    for (let i = this.activeTraps.length - 1; i >= 0; i--) {
      const trap = this.activeTraps[i];
      trap.life -= dt;
      const triggered = this.enemies.some(
        (e) => e.state !== 'dead' && Math.hypot(e.sprite.x - trap.x, e.sprite.y - trap.y) <= trap.radius
      );
      if (triggered) {
        this.drawShockwaveRing(trap.x, trap.y, trap.radius * 1.45, 0x22d3ee);
        this.spawnBurst(trap.x, trap.y, 0x38bdf8, 16);
        soundEngine.playWeaponSpecial('armadilha_arcana', 'Arco');
        this.activeSkillStatusOverride = 'freeze';
        const prevTrapGfx = trap.gfx;
        this.hitEnemiesInArc(trap.x, trap.y, 0, trap.radius * 1.35, Math.PI * 2, trap.damageMult, 175, 'Arco');
        this.activeSkillStatusOverride = null;
        this.spawnFloatingText(trap.x, trap.y - 26, 'Armadilha Ativada!', '#22d3ee', true);
        prevTrapGfx.destroy();
        this.activeTraps.splice(i, 1);
      } else if (trap.life <= 0) {
        trap.gfx.destroy();
        this.activeTraps.splice(i, 1);
      }
    }
  }

  private performClassActiveSkill(slotIndex: 0 | 1 | 2): void {
    this.aimWithCamera();
    const equipped = getEquippedActiveSkills(this.progress, this.activeSkillCooldowns);
    const slot = equipped[slotIndex];
    if (!slot) {
      this.showBanner(`Desbloqueie habilidades de ${this.progress.activeClass} no menu Habilidades!`);
      return;
    }
    if ((this.activeSkillCooldowns[slot.skillId] ?? 0) > 0) return;

    const passiveBonuses = computePassiveSkillBonuses(this.progress);
    const legacyEnergyReduction = this.progress.classSkills.some(
      (s) => s.unlocked && s.bonusType === 'energyCost'
    )
      ? 0.8
      : 1.0;
    const finalEnergyReduction = Math.max(0.55, legacyEnergyReduction - passiveBonuses.energyCostReduction);
    const energyCost = Math.round(slot.energyCost * finalEnergyReduction);
    if (this.progress.energy < energyCost) {
      this.showBanner('Energia insuficiente para habilidade!');
      return;
    }

    const sk = getSkillDef(slot.skillId);
    if (!sk) return;
    const rank = getSkillRank(this.progress, sk.id);
    const mult = computeSkillPowerMultiplier(sk, rank);
    const weapon = this.getEquippedWeapon();
    const cat = this.progress.transmogCategory ?? weapon.category;
    const pColor = Number.parseInt(sk.primaryColor.replace('#', ''), 16);
    const sColor = Number.parseInt(sk.secondaryColor.replace('#', ''), 16);
    const angle = Math.atan2(this.facingVec.y, this.facingVec.x);

    this.progress.energy -= energyCost;
    this.activeSkillCooldowns[sk.id] = sk.cooldownSec;
    this.actionAnimTimer = 0.34;
    this.actionAnimDuration = 0.34;
    this.player.play(`${this.currentDeoorTexKey}_atk3_${this.facing}`);
    soundEngine.playWeaponSpecial(weapon.id, cat);
    this.spawnFloatingText(this.player.x, this.player.y - 36, sk.name, sk.primaryColor, true);

    switch (sk.id) {
      case 'grd_shield_bash': {
        this.moveEntityWithCollision(this.player, this.facingVec.x * 46, this.facingVec.y * 46, 10);
        this.drawShockwaveRing(this.player.x + this.facingVec.x * 24, this.player.y - 4 + this.facingVec.y * 24, 72, pColor);
        this.spawnWeaponAttackTrail('Espada e Escudo', angle, 84, 2, true);
        this.activeSkillStatusOverride = 'shock';
        this.hitEnemiesInArc(this.player.x, this.player.y, angle, 86, Math.PI * 1.15, mult, 240, cat);
        this.activeSkillStatusOverride = null;
        break;
      }
      case 'grd_investida_implacavel': {
        this.invulnTimer = Math.max(this.invulnTimer, 0.38);
        this.moveEntityWithCollision(this.player, this.facingVec.x * 116, this.facingVec.y * 116, 10);
        this.spawnAfterimage(this.player.x, this.player.y, pColor);
        this.drawShockwaveRing(this.player.x, this.player.y, 92, pColor);
        this.spawnBurst(this.player.x, this.player.y, sColor, 14);
        this.hitEnemiesInArc(this.player.x, this.player.y, angle, 98, Math.PI * 1.45, mult, 280, cat);
        break;
      }
      case 'grd_terremoto_egide': {
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.55);
        this.drawShockwaveRing(this.player.x, this.player.y, 128, pColor);
        this.drawShockwaveRing(this.player.x, this.player.y, 82, sColor);
        this.spawnBurst(this.player.x, this.player.y, sColor, 20);
        this.activeSkillStatusOverride = 'shock';
        this.hitEnemiesInArc(this.player.x, this.player.y, 0, 128, Math.PI * 2, mult, 310, cat);
        this.activeSkillStatusOverride = null;
        break;
      }
      case 'arq_saraivada': {
        this.drawMagicSigil(this.player.x, this.player.y + 2, pColor, 34);
        const arrowCount = Math.min(7, 5 + Math.floor((rank - 1) / 2));
        const half = Math.floor(arrowCount / 2);
        for (let i = -half; i <= half; i++) {
          const a = angle + i * 0.14;
          this.firePlayerProjectile(
            Math.cos(a),
            Math.sin(a),
            'fx_arrow',
            455,
            Math.round(this.stats.attackPower * mult * 0.62),
            i === 0 ? sColor : pColor,
            false,
            mult * 0.62
          );
        }
        break;
      }
      case 'arq_armadilha': {
        const tx = this.player.x + this.facingVec.x * 38;
        const ty = this.player.y + this.facingVec.y * 38;
        const gfx = this.add.graphics().setPosition(tx, ty).setDepth(6);
        gfx.lineStyle(2.5, pColor, 0.95);
        gfx.strokeCircle(0, 0, 34);
        gfx.lineStyle(1.4, sColor, 0.85);
        gfx.strokeCircle(0, 0, 18);
        gfx.fillStyle(pColor, 0.18);
        gfx.fillCircle(0, 0, 34);
        this.activeTraps.push({
          x: tx,
          y: ty,
          radius: 46,
          damageMult: mult,
          life: 14,
          gfx,
        });
        this.spawnBurst(tx, ty, pColor, 8);
        break;
      }
      case 'arq_flecha_astral': {
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.3);
        this.drawMagicSigil(this.player.x + this.facingVec.x * 16, this.player.y, sColor, 40);
        this.firePlayerProjectile(
          this.facingVec.x,
          this.facingVec.y,
          'fx_arrow',
          560,
          Math.round(this.stats.attackPower * mult),
          pColor,
          true,
          mult
        );
        break;
      }
      case 'arc_orbes': {
        this.drawMagicSigil(this.player.x, this.player.y + 2, pColor, 46);
        for (const offset of [-0.26, 0, 0.26]) {
          const a = angle + offset;
          this.firePlayerProjectile(
            Math.cos(a),
            Math.sin(a),
            'fx_orb',
            310,
            Math.round(this.stats.magicPower * mult * 0.72),
            offset === 0 ? sColor : pColor,
            true,
            mult * 0.72
          );
        }
        break;
      }
      case 'arc_prisao_gravitacional': {
        const vx = this.player.x + this.facingVec.x * 84;
        const vy = this.player.y + this.facingVec.y * 84;
        this.drawMagicSigil(vx, vy, pColor, 76);
        this.drawShockwaveRing(vx, vy, 96, sColor);
        for (const e of this.enemies) {
          if (e.state === 'dead') continue;
          const dx = vx - e.sprite.x;
          const dy = vy - e.sprite.y;
          const d = Math.hypot(dx, dy);
          if (d < 155 && d > 14) {
            this.moveEntityWithCollision(e.sprite, (dx / d) * 44, (dy / d) * 44, 12);
          }
        }
        this.activeSkillStatusOverride = 'freeze';
        this.hitEnemiesInArc(vx, vy, 0, 108, Math.PI * 2, mult, 40, cat);
        this.activeSkillStatusOverride = null;
        break;
      }
      case 'arc_explosao_elemental': {
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.45);
        this.drawMagicSigil(this.player.x, this.player.y, sColor, 78);
        this.drawShockwaveRing(this.player.x, this.player.y, 124, pColor);
        this.spawnBurst(this.player.x, this.player.y, pColor, 20);
        this.activeSkillStatusOverride = 'burn';
        this.hitEnemiesInArc(this.player.x, this.player.y, 0, 124, Math.PI * 2, mult, 220, cat);
        this.activeSkillStatusOverride = null;
        break;
      }
      case 'arc_chuva_meteorica': {
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.65);
        const cx = this.player.x + this.facingVec.x * 92;
        const cy = this.player.y + this.facingVec.y * 92;
        this.drawMagicSigil(cx, cy, sColor, 96);
        for (let w = 0; w < 3; w++) {
          this.time.delayedCall(w * 200, () => {
            if (!this.scene?.isActive()) return;
            const ox = cx + (w - 1) * 32;
            const oy = cy + (w === 1 ? -16 : 14);
            this.drawShockwaveRing(ox, oy, 118, w % 2 === 0 ? pColor : sColor);
            this.spawnBurst(ox, oy, pColor, 16);
            this.activeSkillStatusOverride = 'burn';
            this.hitEnemiesInArc(ox, oy, 0, 118, Math.PI * 2, mult * 0.48, 175, cat);
            this.activeSkillStatusOverride = null;
          });
        }
        break;
      }
      case 'asn_passo_sombrio': {
        this.invulnTimer = Math.max(this.invulnTimer, 0.45);
        this.spawnAfterimage(this.player.x, this.player.y, pColor);
        this.moveEntityWithCollision(this.player, this.facingVec.x * 135, this.facingVec.y * 135, 10);
        this.drawShockwaveRing(this.player.x, this.player.y, 76, pColor);
        this.hitEnemiesInArc(this.player.x, this.player.y, angle, 84, Math.PI * 1.4, mult, 130, cat);
        break;
      }
      case 'asn_laminas_ocultas': {
        for (let i = -2; i <= 2; i++) {
          const a = angle + i * 0.19;
          this.firePlayerProjectile(
            Math.cos(a),
            Math.sin(a),
            'fx_arrow',
            440,
            Math.round(this.stats.attackPower * mult * 0.58),
            i === 0 ? sColor : pColor,
            false,
            mult * 0.58
          );
        }
        break;
      }
      case 'inv_nova_espiritual': {
        this.drawMagicSigil(this.player.x, this.player.y, sColor, 76);
        this.drawShockwaveRing(this.player.x, this.player.y, 114, pColor);
        this.activeSkillStatusOverride = 'shock';
        this.hitEnemiesInArc(this.player.x, this.player.y, 0, 114, Math.PI * 2, mult, 190, cat);
        this.activeSkillStatusOverride = null;
        break;
      }
      case 'inv_juizo_astral': {
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.55);
        this.drawMagicSigil(this.player.x, this.player.y, pColor, 90);
        for (let i = 0; i < 4; i++) {
          const a = angle + (i * Math.PI) / 2;
          this.firePlayerProjectile(
            Math.cos(a),
            Math.sin(a),
            'fx_orb',
            320,
            Math.round(this.stats.magicPower * mult * 0.72),
            sColor,
            true,
            mult * 0.72
          );
        }
        this.hitEnemiesInArc(this.player.x, this.player.y, 0, 130, Math.PI * 2, mult * 0.75, 220, cat);
        break;
      }
      default: {
        this.moveEntityWithCollision(this.player, this.facingVec.x * 52, this.facingVec.y * 52, 10);
        this.drawShockwaveRing(this.player.x, this.player.y, 98, pColor);
        this.spawnWeaponAttackTrail(cat, angle, weapon.range + 34, 2, true);
        this.hitEnemiesInArc(this.player.x, this.player.y, angle, weapon.range + 42, Math.PI * 1.75, mult, 210, cat);
        break;
      }
    }

    this.awardMastery(cat, 14);
    this.emitHud();
  }

  private performStandSkill(): void {
    this.aimWithCamera();
    const activeStand = this.progress.stands.find((s) => s.id === this.progress.activeStandId && s.unlocked);
    if (!activeStand) {
      this.showBanner('Nenhum Stand desperto ainda — explore o Altar Antigo ou Cristal da Ruptura!');
      return;
    }
    if (this.standCooldown > 0) return;

    const cost = 30;
    if (this.progress.energy < cost) {
      this.showBanner('Energia insuficiente para invocar o Stand!');
      return;
    }

    if (this.inPrologue) this.prologueSteps.stand = true;
    const archId: StandArchetypeId = activeStand.archetypeId ?? 'caos';
    const spec = STAND_VISUAL_SPECS[archId];
    this.progress.energy -= cost;
    this.standCooldown = 7.5;
    this.standActiveTimer = 15.0;
    this.standKinematic = triggerStandSummon(
      this.standKinematic,
      archId,
      this.player.x,
      this.player.y,
      this.facingVec.x,
      this.facingVec.y,
      this.time.now,
      15000
    );
    this.refreshDeoorAppearance();
    this.actionAnimTimer = 0.42;
    this.actionAnimDuration = 0.42;
    this.player.play(`${this.currentDeoorTexKey}_cast_${this.facing}`);
    this.standSprite
      .setTexture(spec.textureKey, 0)
      .clearTint()
      .setVisible(true)
      .setPosition(this.standKinematic.x, this.standKinematic.y)
      .setAlpha(0.68);
    this.standSprite.play(`stand_${archId}_guard`);

    // JoJo-style Stand Shout + Dramatic Cut-In + Hitstop + Magic Sigil + ゴゴゴゴ Aura
    soundEngine.playStandSummonShout(activeStand.name);
    this.bridge.onStandSummon?.(activeStand.name, activeStand.ultimateName, activeStand.color);
    this.hitstopTimer = 0.12;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.55);
    this.drawMagicSigil(this.player.x, this.player.y + 2, activeStand.color, 64);
    this.drawShockwaveRing(this.player.x, this.player.y, 125, activeStand.color);
    this.drawShockwaveRing(this.player.x, this.player.y, 82, activeStand.secondaryColor ?? 0xfacc15);
    this.showBanner(`「 ${activeStand.name.toUpperCase()}! 」 — ${activeStand.ultimateName}!`);

    // Spawn 6 menacing JoJo "ゴ" particles rising around Deoor and his Stand
    for (let i = 0; i < 6; i++) {
      const ox = (i % 2 === 0 ? -1 : 1) * (18 + i * 7);
      const oy = -10 - (i % 3) * 10;
      const kana = this.add
        .text(this.player.x + ox, this.player.y + oy, 'ゴ', {
          fontFamily: 'Cinzel, serif',
          fontSize: i % 2 === 0 ? '18px' : '15px',
          fontStyle: 'bold',
          color: '#d8b4fe',
          stroke: '#1e0a36',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(9995);
      this.tweens.add({
        targets: kana,
        y: kana.y - 34,
        alpha: 0,
        scale: 1.35,
        duration: 950 + i * 90,
        ease: 'Cubic.easeOut',
        onComplete: () => kana.destroy(),
      });
    }

    const standMult = this.progress.classSkills.some((s) => s.unlocked && s.bonusType === 'standPower') ? 1.35 : 1.0;
    this.hitEnemiesInArc(
      this.player.x,
      this.player.y,
      0,
      125,
      Math.PI * 2,
      2.1 * standMult,
      220,
      this.getEquippedWeapon().category
    );
    this.emitHud();
  }

  private activateStandTransformation(): void {
    const activeStand = this.progress.stands.find((s) => s.id === this.progress.activeStandId && s.unlocked);
    if (!activeStand) {
      this.showBanner('Nenhum Stand desperto ainda — explore Eldoria para se transformar!');
      return;
    }
    if (this.standTransformedTimer > 0) return;

    const cost = 30;
    if (this.progress.energy < cost) {
      this.showBanner('Energia insuficiente para fusão com o Stand!');
      return;
    }

    if (this.inPrologue) this.prologueSteps.stand = true;
    const archId: StandArchetypeId = activeStand.archetypeId ?? 'caos';
    const spec = STAND_VISUAL_SPECS[archId];
    const durSec = computeStandTransformDurationSec(activeStand.level);

    this.progress.energy -= cost;
    this.standTransformDurationSec = durSec;
    this.standTransformedTimer = durSec;
    this.standActiveTimer = durSec;
    this.standCooldown = 8.0;
    this.invulnTimer = Math.max(this.invulnTimer, 0.85);

    // Hide Deoor completely so the player becomes the Stand directly
    this.player.setVisible(false);
    this.standKinematic = triggerStandSummon(
      this.standKinematic,
      archId,
      this.player.x,
      this.player.y,
      this.facingVec.x,
      this.facingVec.y,
      this.time.now,
      durSec * 1000
    );
    this.standKinematic.x = this.player.x;
    this.standKinematic.y = this.player.y;

    this.standSprite
      .setTexture(spec.textureKey, 0)
      .clearTint()
      .setVisible(true)
      .setPosition(this.player.x, this.player.y)
      .setAlpha(0.95)
      .setScale(0.84);
    this.standSprite.play(`stand_${archId}_guard`);

    soundEngine.playStandSummonShout(activeStand.name);
    soundEngine.playStandPower(archId, true);
    this.bridge.onStandSummon?.(activeStand.name, `FORMA STAND (${durSec.toFixed(1)}s)`, activeStand.color);
    this.hitstopTimer = 0.14;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.6);
    this.drawMagicSigil(this.player.x, this.player.y + 2, activeStand.color, 72);
    this.drawShockwaveRing(this.player.x, this.player.y, 138, activeStand.color);
    this.spawnBurst(this.player.x, this.player.y, activeStand.color, 20);
    this.showBanner(`TRANSFORMAÇÃO STAND: ${activeStand.name.toUpperCase()} (${durSec.toFixed(1)}s)!`);

    const dmgMult = computeStandTransformDamageMult(activeStand.level);
    this.hitEnemiesInArc(
      this.player.x,
      this.player.y,
      0,
      138,
      Math.PI * 2,
      1.9 * dmgMult,
      250,
      this.getEquippedWeapon().category
    );
    this.emitHud();
  }

  private endStandTransformation(): void {
    this.standTransformedTimer = 0;
    this.player.setVisible(true);
    this.standSprite.setScale(0.68).setAlpha(0.68);
    this.refreshDeoorAppearance();
    this.spawnBurst(this.player.x, this.player.y, 0xc084fc, 14);
    this.drawShockwaveRing(this.player.x, this.player.y, 70, 0x38bdf8);
    this.showBanner('Transformação Stand encerrada — Deoor retornou!');
    this.emitHud();
  }

  private finishPrologueAwakening(): void {
    if (!this.inPrologue) return;
    this.inPrologue = false;
    this.prologueEnding = false;
    this.isSimulationPaused = false;

    if (this.standTransformedTimer > 0) {
      this.endStandTransformation();
    }
    this.standActiveTimer = 0;
    this.standKinematic = createInitialStandKinematic('caos');
    this.standSprite.setVisible(false);

    if (this.prologueGrantedTempStand) {
      this.prologueGrantedTempStand = false;
      if (this.progress.stands[0]) {
        this.progress.stands[0].unlocked = false;
      }
      this.progress.activeStandId = null;
    }

    // Remove prologue boss cleanly
    this.enemies = this.enemies.filter((en) => {
      if (en.id === 'prologue_sovereign') {
        en.sprite.destroy();
        en.hpBarBg?.destroy();
        en.hpBarFill?.destroy();
        en.telegraphGfx?.destroy();
        return false;
      }
      return true;
    });

    // Respawn near-clearing regular enemies now that prologue is finished
    for (const sp of this.worldData.enemies) {
      if (sp.kind === 'boss_guardian' && this.progress.bossDefeated) continue;
      if (!this.enemies.some((existing) => existing.id === sp.id)) {
        this.spawnEnemy(sp.id, sp.kind, sp.tx * TILE_SIZE + 16, sp.ty * TILE_SIZE + 16);
      }
    }

    // Wake Deoor in Vila de Valdora with full HP & SP
    const valdoraX = 49 * TILE_SIZE + 16;
    const valdoraY = 36 * TILE_SIZE + 16;
    this.player.setPosition(valdoraX, valdoraY).setVisible(true).clearTint();
    this.playerShadow?.setPosition(valdoraX, valdoraY + 2);
    this.invulnTimer = 1.6;
    this.playGesture('wake', 1.6);
    this.recomputeStats();
    completePrologueInProgress(this.progress, this.stats.maxHp, this.stats.maxEnergy);
    this.refreshDeoorAppearance();
    this.drawMagicSigil(valdoraX, valdoraY, 0x38bdf8, 56);
    this.spawnBurst(valdoraX, valdoraY, 0xfde047, 16);
    this.showBanner('Você acordou na Vila de Valdora! Fale com a Anciã Lyra e o Ferreiro Borin.');
    this.saveCheckpoint();
    this.emitHud();
  }

  private findStandTarget(): { x: number; y: number } {
    let best: ActiveEnemy | null = null;
    let bestDist = 260;
    for (const e of this.enemies) {
      if (e.state === 'dead') continue;
      const d = Math.hypot(e.sprite.x - this.player.x, e.sprite.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    if (best) return { x: best.sprite.x, y: best.sprite.y };
    return {
      x: this.player.x + this.facingVec.x * 64,
      y: this.player.y + this.facingVec.y * 64,
    };
  }

  private performStandAttack(): void {
    this.aimWithCamera();
    const activeStand = this.progress.stands.find((s) => s.id === this.progress.activeStandId && s.unlocked);
    if (!activeStand) {
      this.showBanner('Nenhum Stand desperto ainda — toque o Cristal da Ruptura ou Altar!');
      return;
    }
    if (this.standAttackCooldown > 0) return;

    const cost = this.standActiveTimer > 0 ? 8 : 12;
    if (this.progress.energy < cost) {
      this.showBanner('Energia insuficiente para golpe do Stand!');
      return;
    }

    const archId: StandArchetypeId = activeStand.archetypeId ?? 'caos';
    const spec = STAND_VISUAL_SPECS[archId];
    const abil = getStandAbilitySpec(archId);
    const target = this.findStandTarget();
    this.progress.energy -= cost;
    this.standAttackCooldown = 1.6;
    this.standActiveTimer = Math.max(this.standActiveTimer, 2.2);
    this.standKinematic = triggerStandDashStrike(
      { ...this.standKinematic, archetypeId: archId, activeUntilMs: Math.max(this.standKinematic.activeUntilMs, this.time.now + 2400) },
      target.x,
      target.y,
      this.time.now,
      1600
    );
    this.refreshDeoorAppearance();
    this.actionAnimTimer = 0.34;
    this.actionAnimDuration = 0.34;
    this.player.play(`${this.currentDeoorTexKey}_atk3_${this.facing}`);
    this.standSprite
      .setTexture(spec.textureKey, 3)
      .clearTint()
      .setVisible(true)
      .setDepth(this.player.y + 4);
    this.standSprite.play(`stand_${archId}_strike`);

    soundEngine.playStandPower(archId, false);
    const standMult = this.progress.classSkills.some((s) => s.unlocked && s.bonusType === 'standPower') ? 1.35 : 1.0;
    const dx = target.x - this.player.x;
    const dy = target.y - this.player.y;
    const aimAngle = Math.atan2(dy || this.facingVec.y, dx || this.facingVec.x);
    const weaponCat = this.getEquippedWeapon().category;
    const baseDmg = Math.round((this.stats.attackPower + this.stats.magicPower) * 0.72 * standMult);

    if (abil.skillMode === 'aegis_bastion') {
      this.invulnTimer = Math.max(this.invulnTimer, 0.85);
      const healAmt = Math.round(this.stats.maxHp * 0.08);
      this.progress.hp = Math.min(this.stats.maxHp, this.progress.hp + healAmt);
      this.drawShockwaveRing(this.player.x, this.player.y, abil.skillRangePx, abil.primaryColor);
      this.drawMagicSigil(this.player.x, this.player.y, abil.secondaryColor, 62);
      this.spawnFloatingText(this.player.x, this.player.y - 30, `ÉGIDE +${healAmt} HP!`, '#fde047', true);
      this.hitEnemiesInArc(this.player.x, this.player.y, aimAngle, abil.skillRangePx, Math.PI * 2, 1.55 * standMult, 240, weaponCat);
    } else if (abil.skillMode === 'void_warp_flurry') {
      for (let i = 0; i < 4; i++) {
        this.time.delayedCall(i * 65, () => {
          if (!this.player?.active) return;
          const ox = target.x + Math.cos(i * 1.57) * 18;
          const oy = target.y + Math.sin(i * 1.57) * 14;
          this.drawSlashArc(ox, oy, aimAngle + i * 0.7, 68, abil.primaryColor, i % 2 === 1, abil.secondaryColor);
          this.spawnBurst(ox, oy, abil.primaryColor, 8);
          this.activeSkillStatusOverride = 'shock';
          this.hitEnemiesInArc(ox, oy, aimAngle, 92, Math.PI * 2, 0.62 * standMult, 95, weaponCat);
          this.activeSkillStatusOverride = null;
        });
      }
      this.spawnFloatingText(target.x, target.y - 26, 'WARP VOID!', '#7dd3fc', true);
    } else if (abil.skillMode === 'eclipse_twin_wave') {
      for (const offset of [-0.14, 0.14]) {
        const a = aimAngle + offset;
        this.firePlayerProjectile(Math.cos(a), Math.sin(a), 'fx_orb', 365, baseDmg, offset < 0 ? abil.primaryColor : abil.secondaryColor, true, 1.2 * standMult);
      }
      this.drawSlashArc(this.player.x + Math.cos(aimAngle) * 26, this.player.y + Math.sin(aimAngle) * 26, aimAngle, 92, abil.primaryColor, false, abil.secondaryColor);
      this.spawnFloatingText(this.player.x, this.player.y - 28, 'ONDAS ECLIPSE!', '#fb7185', true);
    } else if (abil.skillMode === 'celestial_feather_fan') {
      for (let i = -2; i <= 2; i++) {
        const a = aimAngle + i * 0.17;
        this.firePlayerProjectile(Math.cos(a), Math.sin(a), 'fx_arrow', 460, Math.round(baseDmg * 0.75), i === 0 ? abil.secondaryColor : abil.primaryColor, false, 0.85 * standMult);
      }
      this.drawMagicSigil(this.player.x, this.player.y, abil.primaryColor, 44);
      this.spawnFloatingText(this.player.x, this.player.y - 28, 'ASAS CELESTIAIS!', '#fef08a', true);
    } else if (abil.skillMode === 'chrono_knives') {
      this.activeSkillStatusOverride = 'freeze';
      for (let i = -2; i <= 3; i++) {
        const a = aimAngle + (i - 0.5) * 0.14;
        this.firePlayerProjectile(Math.cos(a), Math.sin(a), 'fx_arrow', 450, Math.round(baseDmg * 0.7), i % 2 === 0 ? abil.primaryColor : abil.secondaryColor, false, 0.78 * standMult);
      }
      this.activeSkillStatusOverride = null;
      this.spawnFloatingText(this.player.x, this.player.y - 28, 'MUDA!! FACAS CRONO', '#facc15', true);
    } else if (abil.skillMode === 'voltaic_chain') {
      const candidates = this.enemies
        .filter((e) => e.state !== 'dead' && Math.hypot(e.sprite.x - this.player.x, e.sprite.y - this.player.y) <= abil.skillRangePx)
        .sort((a, b) => Math.hypot(a.sprite.x - this.player.x, a.sprite.y - this.player.y) - Math.hypot(b.sprite.x - this.player.x, b.sprite.y - this.player.y))
        .slice(0, 4);
      this.activeSkillStatusOverride = 'shock';
      if (candidates.length > 0) {
        candidates.forEach((en, idx) => {
          this.drawShockwaveRing(en.sprite.x, en.sprite.y, 44, abil.secondaryColor);
          this.damageEnemy(en, (1.15 - idx * 0.1) * standMult, 120, en.sprite.x - this.player.x, en.sprite.y - this.player.y);
        });
      } else {
        this.firePlayerProjectile(Math.cos(aimAngle), Math.sin(aimAngle), 'fx_orb', 390, baseDmg, abil.secondaryColor, true, 1.3 * standMult);
      }
      this.activeSkillStatusOverride = null;
      this.spawnFloatingText(target.x, target.y - 26, 'CADEIA VOLTAICA!', '#a5b4fc', true);
    } else if (abil.skillMode === 'phoenix_homing_flame') {
      this.activeSkillStatusOverride = 'burn';
      for (let i = -1; i <= 1; i++) {
        const a = aimAngle + i * 0.2;
        this.firePlayerProjectile(Math.cos(a), Math.sin(a), 'fx_orb', 360, Math.round(baseDmg * 0.9), i === 0 ? abil.secondaryColor : abil.primaryColor, true, 1.05 * standMult);
      }
      this.activeSkillStatusOverride = null;
      this.spawnBurst(this.player.x, this.player.y, abil.primaryColor, 14);
      this.spawnFloatingText(this.player.x, this.player.y - 28, 'CHAMAS DA FÊNIX!', '#fb923c', true);
    } else if (abil.skillMode === 'glacial_lances') {
      this.activeSkillStatusOverride = 'freeze';
      for (let i = -1; i <= 1; i++) {
        const a = aimAngle + i * 0.16;
        this.firePlayerProjectile(Math.cos(a), Math.sin(a), 'fx_arrow', 465, Math.round(baseDmg * 0.95), i === 0 ? abil.secondaryColor : abil.primaryColor, false, 1.15 * standMult);
      }
      this.activeSkillStatusOverride = null;
      this.drawMagicSigil(this.player.x, this.player.y, abil.primaryColor, 48);
      this.spawnFloatingText(this.player.x, this.player.y - 28, 'LANÇAS ABISSAIS!', '#93c5fd', true);
    } else {
      // abyssal_crush (Caos ORA barrage)
      const shouts = ['ORA!', 'ORA!', 'ORA!!'];
      [0, 100, 210].forEach((delay, idx) => {
        const executePunch = () => {
          if (!this.player?.active) return;
          const hx = Phaser.Math.Linear(this.player.x, target.x, 0.55 + idx * 0.22);
          const hy = Phaser.Math.Linear(this.player.y, target.y, 0.55 + idx * 0.22) - 6;
          this.drawSlashArc(hx, hy, aimAngle, 64 + idx * 10, activeStand.color, idx % 2 === 1);
          this.drawShockwaveRing(hx, hy, idx === 2 ? 78 : 48, activeStand.secondaryColor ?? activeStand.color);
          this.spawnBurst(hx, hy, activeStand.color, idx === 2 ? 16 : 9);
          this.spawnFloatingText(hx + (idx - 1) * 10, hy - 18, shouts[idx], '#f0abfc', idx === 2);
          this.hitEnemiesInArc(hx, hy, aimAngle, 96, Math.PI * 1.8, (idx === 2 ? 1.15 : 0.85) * standMult, idx === 2 ? 220 : 85, weaponCat);
          this.cameraTrauma = Math.min(1, this.cameraTrauma + (idx === 2 ? 0.3 : 0.14));
        };
        if (delay === 0) executePunch();
        else this.time.delayedCall(delay, executePunch);
      });
    }

    this.fruitVfx3D.push({
      id: this.fruitVfxIdSeq++,
      kind: 'stand_nova',
      x: target.x,
      y: target.y,
      color: abil.primaryColor,
      secondaryColor: abil.secondaryColor,
      radius: 2.6,
      life: 0.65,
      maxLife: 0.65,
    });

    activeStand.xp += 18;
    if (activeStand.xp >= activeStand.level * 100) {
      activeStand.xp -= activeStand.level * 100;
      activeStand.level += 1;
      activeStand.powerBonus += 5;
      this.showBanner(`${activeStand.name} alcançou Nível ${activeStand.level}!`);
    }

    this.emitHud();
  }

  private spawnUltimateFx(x: number, y: number, radius: number, color: number, secondaryColor: number, life: number): void {
    this.fruitVfx3D.push({ id: this.fruitVfxIdSeq++, kind: 'ultimate', x, y, color, secondaryColor, radius, life, maxLife: life });
  }

  private performStandUltimate(): void {
    this.aimWithCamera();
    const activeStand = this.progress.stands.find((s) => s.id === this.progress.activeStandId && s.unlocked);
    if (!activeStand) {
      this.showBanner('Nenhum Stand desperto ainda — explore Eldoria!');
      return;
    }
    if (this.standUltimateCooldown > 0) return;

    const cost = 36;
    if (this.progress.energy < cost) {
      this.showBanner('Energia insuficiente para Ultimate do Stand!');
      return;
    }

    const archId: StandArchetypeId = activeStand.archetypeId ?? 'caos';
    const spec = STAND_VISUAL_SPECS[archId];
    const abil = getStandAbilitySpec(archId);
    const target = this.findStandTarget();
    this.progress.energy -= cost;
    this.standUltimateCooldown = 9.5;
    this.standActiveTimer = Math.max(this.standActiveTimer, 4.5);
    this.invulnTimer = Math.max(this.invulnTimer, 0.9);
    this.standKinematic = triggerStandUltimate(
      { ...this.standKinematic, archetypeId: archId },
      target.x,
      target.y,
      this.time.now,
      9500
    );
    this.refreshDeoorAppearance();
    this.actionAnimTimer = 0.45;
    this.actionAnimDuration = 0.45;
    this.player.play(`${this.currentDeoorTexKey}_cast_${this.facing}`);
    this.standSprite
      .setTexture(spec.textureKey, 4)
      .clearTint()
      .setVisible(true)
      .setDepth(this.player.y + 6);
    this.standSprite.play(`stand_${archId}_ultimate`);

    soundEngine.playStandPower(archId, true);
    this.bridge.onStandSummon?.(activeStand.name, activeStand.ultimateName, activeStand.color);
    this.hitstopTimer = 0.14;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.75);
    this.drawMagicSigil(this.player.x, this.player.y + 2, abil.primaryColor, 76);
    this.spawnUltimateFx(this.player.x, this.player.y, 2.6, abil.primaryColor, abil.secondaryColor, 1.5);
    this.time.delayedCall(220, () => this.spawnUltimateFx(target.x, target.y, 4.2, abil.primaryColor, abil.secondaryColor, 1.8));
    this.showBanner(`ULTIMATE: ${activeStand.ultimateName.toUpperCase()}!`);

    const standMult = this.progress.classSkills.some((s) => s.unlocked && s.bonusType === 'standPower') ? 1.35 : 1.0;
    const weaponCat = this.getEquippedWeapon().category;
    const knifeDmg = Math.round((this.stats.attackPower + this.stats.magicPower) * 0.7 * standMult);

    if (abil.ultimateMode === 'order_sanctuary') {
      this.invulnTimer = Math.max(this.invulnTimer, 1.45);
      const healAmt = Math.round(this.stats.maxHp * 0.22);
      this.progress.hp = Math.min(this.stats.maxHp, this.progress.hp + healAmt);
      this.spawnFloatingText(this.player.x, this.player.y - 34, `+${healAmt} HP SANTUÁRIO`, '#fde047', true);
    } else if (abil.ultimateMode === 'phoenix_supernova') {
      const healAmt = Math.round(this.stats.maxHp * 0.22);
      this.progress.hp = Math.min(this.stats.maxHp, this.progress.hp + healAmt);
      this.spawnFloatingText(this.player.x, this.player.y - 34, `RENASCIMENTO +${healAmt}`, '#fb923c', true);
    } else if (abil.ultimateMode === 'time_stop_knives') {
      this.timeStopTimer = 3.2;
      this.spawnFloatingText(this.player.x, this.player.y - 36, 'TOKI WO TOMARE!', '#fde047', true);
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        this.firePlayerProjectile(Math.cos(a), Math.sin(a), 'fx_arrow', 460, knifeDmg, k % 2 === 0 ? abil.primaryColor : abil.secondaryColor, false, 0.9 * standMult);
      }
    } else if (abil.ultimateMode === 'void_implosion' || abil.ultimateMode === 'abyssal_singularity') {
      for (const e of this.enemies) {
        if (e.state === 'dead' || e.kind === 'training_dummy') continue;
        const d = Math.hypot(e.sprite.x - target.x, e.sprite.y - target.y);
        if (d > 24 && d <= abil.ultimateRangePx) {
          this.moveEntityWithCollision(e.sprite, (target.x - e.sprite.x) * 0.45, (target.y - e.sprite.y) * 0.45, 12);
        }
      }
    } else if (abil.ultimateMode === 'eclipse_vortex') {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        this.firePlayerProjectile(Math.cos(a), Math.sin(a), 'fx_orb', 330, knifeDmg, i % 2 === 0 ? abil.primaryColor : abil.secondaryColor, true, 1.0 * standMult);
      }
    } else if (abil.ultimateMode === 'thunder_judgment') {
      this.lightningFlashAlpha = Math.max(this.lightningFlashAlpha, 0.55);
    }

    const waveStatus =
      abil.ultimateStatus === 'burn' || abil.ultimateStatus === 'heal_and_burn'
        ? 'burn'
        : abil.ultimateStatus === 'freeze' || abil.ultimateStatus === 'pull_and_freeze'
          ? 'freeze'
          : abil.ultimateStatus === 'shock'
            ? 'shock'
            : null;

    [0, 140, 290].forEach((delay, wave) => {
      this.time.delayedCall(delay, () => {
        if (!this.player?.active) return;
        const cx = wave === 0 ? this.player.x : target.x;
        const cy = wave === 0 ? this.player.y : target.y;
        const col = wave % 2 === 0 ? abil.primaryColor : abil.secondaryColor;
        this.drawShockwaveRing(cx, cy, 110 + wave * 34, col);
        this.spawnBurst(cx, cy, col, 22);
        this.activeSkillStatusOverride = waveStatus;
        this.hitEnemiesInArc(
          cx,
          cy,
          0,
          (abil.ultimateRangePx * 0.58) + wave * 22,
          Math.PI * 2,
          1.38 * standMult,
          240,
          weaponCat
        );
        this.activeSkillStatusOverride = null;
      });
    });

    this.fruitVfx3D.push({
      id: this.fruitVfxIdSeq++,
      kind: 'stand_nova',
      x: target.x,
      y: target.y,
      color: abil.primaryColor,
      secondaryColor: abil.secondaryColor,
      radius: 4.8,
      life: 1.05,
      maxLife: 1.05,
    });

    activeStand.xp += 30;
    this.emitHud();
  }

  private performFruitSkill(): void {
    this.aimWithCamera();
    const activeFruit = this.progress.fruits.find((f) => f.id === this.progress.activeFruitId && f.unlocked);
    if (!activeFruit) {
      this.showBanner('Nenhuma Fruta Sobrenatural obtida. Descubra sua dungeon dedicada!');
      return;
    }
    if (this.fruitCooldown > 0) return;

    const cost = 26;
    if (this.progress.energy < cost) {
      this.showBanner('Energia insuficiente!');
      return;
    }

    this.progress.energy -= cost;
    this.fruitCooldown = 6.0;
    this.actionAnimTimer = 0.4;
    this.actionAnimDuration = 0.4;
    this.player.play(`${this.currentDeoorTexKey}_cast_${this.facing}`);
    soundEngine.playMagic();
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.4);
    this.drawMagicSigil(this.player.x, this.player.y + 2, activeFruit.color, 60);
    this.drawShockwaveRing(this.player.x, this.player.y, 110, activeFruit.color);
    this.spawnBurst(this.player.x, this.player.y, activeFruit.color, 20);
    this.fruitVfx3D.push({
      id: this.fruitVfxIdSeq++,
      kind: activeFruit.id === 'fruit_trovao_etereo' ? 'lightning_storm' : 'flame_eruption',
      x: this.player.x,
      y: this.player.y,
      color: activeFruit.color,
      secondaryColor: activeFruit.id === 'fruit_trovao_etereo' ? 0xe0f2fe : 0xfde047,
      radius: 3.4,
      life: 0.78,
      maxLife: 0.78,
    });
    this.showBanner(`${activeFruit.abilityName}!`);

    this.activeSkillStatusOverride = resolveStatusEffectFromElement(activeFruit.element);
    this.hitEnemiesInArc(
      this.player.x,
      this.player.y,
      0,
      115,
      Math.PI * 2,
      2.15,
      180,
      this.getEquippedWeapon().category
    );
    this.activeSkillStatusOverride = null;
    this.emitHud();
  }

  private performFruitSpecial(): void {
    const activeFruit = this.progress.fruits.find((f) => f.id === this.progress.activeFruitId && f.unlocked);
    if (!activeFruit) {
      this.showBanner('Nenhuma Fruta Sobrenatural obtida. Conquiste um Santuário Elemental!');
      return;
    }
    if (this.fruitSpecialCooldown > 0) return;

    const cost = 40;
    if (this.progress.energy < cost) {
      this.showBanner('Energia insuficiente para o Especial da Fruta!');
      return;
    }

    this.progress.energy -= cost;
    this.fruitSpecialCooldown = 10.0;
    this.actionAnimTimer = 0.52;
    this.actionAnimDuration = 0.52;
    this.custom3DAnim = 'cast';
    this.player.play(`${this.currentDeoorTexKey}_cast_${this.facing}`);
    soundEngine.playMagic();
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.65);

    const isFlame = activeFruit.id === 'fruit_chama_astral';
    const specialName = isFlame ? 'Erupção Cataclísmica' : 'Juízo Voltaico';
    this.showBanner(`ESPECIAL DA FRUTA: ${specialName.toUpperCase()}!`);
    this.drawMagicSigil(this.player.x, this.player.y + 2, activeFruit.color, 96);
    this.spawnUltimateFx(this.player.x, this.player.y, 4.4, activeFruit.color, isFlame ? 0xfef08a : 0xbae6fd, 1.6);
    this.fruitVfx3D.push({
      id: this.fruitVfxIdSeq++,
      kind: isFlame ? 'flame_eruption' : 'lightning_storm',
      x: this.player.x,
      y: this.player.y,
      color: activeFruit.color,
      secondaryColor: isFlame ? 0xfef08a : 0xbae6fd,
      radius: 5.4,
      life: 1.18,
      maxLife: 1.18,
    });

    const weaponCat = this.getEquippedWeapon().category;
    const statusKind = resolveStatusEffectFromElement(activeFruit.element);

    [0, 150, 310].forEach((delay, wave) => {
      this.time.delayedCall(delay, () => {
        if (!this.player?.active) return;
        const radius = 115 + wave * 28;
        this.drawShockwaveRing(this.player.x, this.player.y, radius, activeFruit.color);
        this.spawnBurst(this.player.x, this.player.y, activeFruit.color, 22);
        this.activeSkillStatusOverride = statusKind;
        this.hitEnemiesInArc(
          this.player.x,
          this.player.y,
          0,
          radius + 14,
          Math.PI * 2,
          1.45 + wave * 0.25,
          210,
          weaponCat
        );
        this.activeSkillStatusOverride = null;
      });
    });

    activeFruit.masteryLevel = Math.min(10, activeFruit.masteryLevel + 1);
    this.emitHud();
  }

  private useHealthPotion(): void {
    const potion = this.progress.consumables.find((c) => c.id === 'pot_vida_menor');
    if (!potion || potion.quantity <= 0) {
      this.showBanner('Sem Elixir Carmesim no inventário!');
      return;
    }
    if (this.progress.hp >= this.stats.maxHp) return;

    potion.quantity -= 1;
    this.playGesture('drink', 1.1);
    this.progress.hp = Math.min(this.stats.maxHp, this.progress.hp + potion.amount);
    soundEngine.playPickup();
    this.spawnFloatingText(this.player.x, this.player.y - 24, `+${potion.amount} HP`, '#4ade80');
    this.emitHud();
  }

  private updateStand(dt: number): void {
    if (this.standActiveTimer > 0) {
      this.standActiveTimer = Math.max(0, this.standActiveTimer - dt);
    }

    const isTransformed = this.standTransformedTimer > 0;
    this.standKinematic = stepStandKinematic(
      this.standKinematic,
      dt * 1000,
      this.time.now,
      this.player.x,
      this.player.y - this.playerZ,
      this.facingVec.x,
      this.facingVec.y,
      isTransformed
    );

    if (this.standKinematic.state === 'hidden') {
      if (this.standSprite.visible) {
        this.standSprite.setVisible(false);
        this.refreshDeoorAppearance();
      }
      return;
    }

    if (this.cameraMode === 'first_person' && (this.standKinematic.state === 'guard' || isTransformed)) {
      const fx = this.facingVec.x;
      const fy = this.facingVec.y;
      const rx = -fy;
      const ry = fx;
      const goalX = this.player.x + fx * (isTransformed ? 26 : 30) + rx * (isTransformed ? 18 : 28);
      const goalY = this.player.y - this.playerZ + fy * (isTransformed ? 26 : 30) + ry * (isTransformed ? 18 : 28);
      this.standKinematic = {
        ...this.standKinematic,
        x: this.standKinematic.x + (goalX - this.standKinematic.x) * Math.min(1, dt * 10),
        y: this.standKinematic.y + (goalY - this.standKinematic.y) * Math.min(1, dt * 10),
      };
    }

    if (!this.standSprite.visible) {
      this.standSprite.setVisible(true);
    }
    this.standSprite.setPosition(this.standKinematic.x, this.standKinematic.y);
    this.standSprite.setFlipX(this.standKinematic.facingX < -0.15);

    const archId = this.standKinematic.archetypeId;
    if (this.standKinematic.state === 'guard') {
      const guardAnim = `stand_${archId}_guard`;
      if (this.standSprite.anims.currentAnim?.key !== guardAnim) {
        this.standSprite.play(guardAnim);
      }
      this.standSprite
        .setAlpha(isTransformed ? 0.96 : 0.68)
        .setDepth(isTransformed ? this.player.y + 1 : this.player.y - 1);
    } else if (this.standKinematic.state === 'vanish') {
      this.standSprite.setAlpha(0.36).setDepth(this.player.y - 1);
    } else {
      this.standSprite.setAlpha(isTransformed ? 0.98 : 0.8).setDepth(this.player.y + 4);
    }
  }

  private hitEnemiesInArc(
    ox: number,
    oy: number,
    aimAngle: number,
    range: number,
    arcSpan: number,
    dmgMult: number,
    knockback: number,
    category: WeaponCategory
  ): void {
    let hitAny = false;
    for (const e of this.enemies) {
      if (e.state === 'dead') continue;
      const dx = e.sprite.x - ox;
      const dy = e.sprite.y - oy;
      const dist = Math.hypot(dx, dy);
      if (dist > range + (e.kind === 'boss_guardian' ? 22 : 10)) continue;

      if (arcSpan < Math.PI * 1.9) {
        const angTo = Math.atan2(dy, dx);
        const diff = Math.abs(Phaser.Math.Angle.Wrap(angTo - aimAngle));
        if (diff > arcSpan / 2) continue;
      }

      hitAny = true;
      this.damageEnemy(e, dmgMult, knockback, dx, dy);
    }

    if (hitAny) {
      this.awardMastery(category, 10);
    }
  }

  private damageEnemy(
    e: ActiveEnemy,
    dmgMult: number,
    knockback: number,
    dirX: number,
    dirY: number
  ): void {
    const shockTakenMult = e.statusEffects.some((s) => s.kind === 'shock')
      ? STATUS_EFFECT_SPECS.shock.damageTakenMult
      : 1.0;
    const skillPassives = computePassiveSkillBonuses(this.progress);
    const passiveDmgMult = 1 + skillPassives.damageMultBonus;
    const res = computeAttackDamage(
      this.stats,
      dmgMult * shockTakenMult * passiveDmgMult,
      e.defense,
      Math.random()
    );
    if (e.id === 'prologue_sovereign') {
      // Unkillable Prologue Boss: stays above 100 HP while teaching combat controls
      e.hp = Math.max(100, e.hp - res.damage);
    } else {
      e.hp = Math.max(0, e.hp - res.damage);
    }
    e.hitFlashTimer = 0.08;
    e.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    if ((e.kind === 'goblin' || e.kind === 'goblin_archer') && e.hp > 0) {
      e.sprite.play(`${e.kind}_hurt`, true);
    }

    const eqWeapon = this.getEquippedWeapon();
    soundEngine.playWeaponHit(eqWeapon.id, this.progress.transmogCategory ?? eqWeapon.category, res.isCrit);
    this.spawnFloatingText(
      e.sprite.x,
      e.sprite.y - 26,
      res.isCrit ? `${res.damage}!` : `${res.damage}`,
      res.isCrit ? '#facc15' : '#f8fafc',
      res.isCrit
    );
    this.spawnBurst(e.sprite.x, e.sprite.y - 8, res.isCrit ? 0xfacc15 : 0xef4444, res.isCrit ? 14 : 8);

    // Apply Elemental Status Debuff (burn, freeze, shock) from weapon element or fruit skill
    const statusKind =
      this.activeSkillStatusOverride ?? resolveStatusEffectFromElement(eqWeapon.element);
    if (statusKind && e.hp > 0) {
      const potency = computeStatusPotency(
        statusKind,
        this.stats.attackPower,
        this.stats.magicPower,
        dmgMult >= 1.45
      );
      const { applied, isNewProc } = applyStatusEffect(e.statusEffects, statusKind, potency);
      const spec = STATUS_EFFECT_SPECS[statusKind];
      this.emitStatusBurstParticles(statusKind, e.sprite.x, e.sprite.y - 12, isNewProc ? 11 : 6);
      if (isNewProc) {
        this.spawnFloatingText(
          e.sprite.x,
          e.sprite.y - 44,
          `${spec.labelPt}!`,
          spec.textColor,
          true
        );
      } else if (applied.stacks > 1 && dmgMult >= 1.3) {
        this.spawnFloatingText(
          e.sprite.x,
          e.sprite.y - 42,
          `${spec.labelPt} x${applied.stacks}`,
          spec.textColor,
          false
        );
      }
      if (statusKind === 'shock' && e.state === 'windup') {
        e.state = 'chase';
        e.telegraphGfx?.clear();
      }
    }

    // Training dummy special handling for Quest 3
    if (e.kind === 'training_dummy') {
      e.hp = e.maxHp;
      this.tweens.add({
        targets: e.sprite,
        angle: { from: -12, to: 12 },
        duration: 60,
        yoyo: true,
        onComplete: () => e.sprite.setAngle(0),
      });
      const q3 = advanceQuestObjective(this.progress.quests, 'kill', 'training_dummy', 1);
      if (q3) {
        const obj = q3.objectives[2];
        this.showBanner(`Treino com Borin: ${obj.current}/${obj.required} golpes!`);
        this.saveCheckpoint();
      }
      return;
    }

    // Knockback & Hitstop
    const len = Math.hypot(dirX, dirY) || 1;
    const kb = e.kind === 'boss_guardian' ? knockback * 0.18 : knockback * 0.45;
    this.moveEntityWithCollision(e.sprite, (dirX / len) * kb * 0.14, (dirY / len) * kb * 0.14, 12);

    this.hitstopTimer = Math.max(this.hitstopTimer, res.isCrit ? 0.055 : 0.032);
    if (res.isCrit) {
      this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.25);
    }

    if (e.hp <= 0) {
      this.playEnemySound(e, true);
      this.handleEnemyKilled(e);
      if (e.kind === 'boss_guardian' || e.kind === 'dungeon_flame_boss') {
        soundEngine.bark('defeat', voiceIdFor(e.name), true);
        soundEngine.playSting('victory');
      }
    } else {
      this.playEnemySound(e, false);
    }
  }

  private handleEnemyKilled(e: ActiveEnemy): void {
    e.state = 'dead';
    e.statusEffects = [];
    e.telegraphGfx?.clear();
    e.hpBarBg?.setVisible(false);
    e.hpBarFill?.setVisible(false);
    e.respawnTimer = e.kind === 'boss_guardian' || e.kind === 'dungeon_flame_boss' ? 99999 : 22;

    this.hitstopTimer = 0.065;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.35);
    this.spawnBurst(e.sprite.x, e.sprite.y - 8, 0xa855f7, 18);

    // KO topple transition (plus prone goblin KO animation)
    const baseScale = (e.sprite.getData('baseScale') as number) ?? 0.56;
    const scaleYBoost = CAMERA_MODE_PRESETS[this.cameraMode].spriteScaleYBoost;
    if (e.kind === 'goblin' || e.kind === 'goblin_archer') {
      e.sprite.clearTint();
      e.sprite.play(`${e.kind}_death`);
    }
    this.tweens.add({
      targets: e.sprite,
      alpha: 0,
      scaleY:
        e.kind === 'goblin' || e.kind === 'goblin_archer'
          ? baseScale * scaleYBoost
          : baseScale * scaleYBoost * 0.4,
      y: e.sprite.y + 8,
      duration: e.kind === 'goblin' || e.kind === 'goblin_archer' ? 420 : 280,
      onComplete: () => {
        e.sprite.setVisible(false).setAlpha(1);
        this.applyUprightSpritePose(e.sprite, baseScale);
      },
    });

    this.progress.killsTotal += 1;
    this.progress.coins += e.isSkullVariant ? Math.round(e.coinReward * 1.5) : e.coinReward;
    if (e.kind !== 'training_dummy') {
      this.spawnLootDropsFromEnemy(e);
    }
    const xpGain = e.isSkullVariant ? Math.round(e.xpReward * 1.8) : e.xpReward;
    const lvlRes = grantXpToProgress(this.progress, xpGain);
    if (lvlRes.leveledUp) {
      this.recomputeStats();
      this.progress.hp = this.stats.maxHp;
      this.progress.energy = this.stats.maxEnergy;
      soundEngine.playFanfare();
      this.showBanner(`SUBIU DE NÍVEL! Nível ${lvlRes.newLevel} (+3 Pontos de Atributo)`);
    }

    // Quest progress updates
    if (e.kind === 'slime') {
      const q = advanceQuestObjective(this.progress.quests, 'kill', 'slime', 1);
      if (q) this.showBanner(`Quest 1: Slimes derrotados (${q.objectives[1].current}/3)`);
    } else if (e.kind === 'wolf') {
      const q = advanceQuestObjective(this.progress.quests, 'kill', 'wolf', 1);
      if (q) this.showBanner(`Quest 2: Lobos derrotados (${q.objectives[0].current}/5)`);
    } else if (e.kind === 'goblin' || e.kind === 'goblin_archer') {
      const q = advanceQuestObjective(this.progress.quests, 'kill', 'goblin_any', 1);
      if (q) this.showBanner(`Quest 4: Goblins derrotados (${q.objectives[2].current}/4)`);
    } else if (e.kind === 'ruin_guardian') {
      const q = advanceQuestObjective(this.progress.quests, 'kill', 'ruin_guardian', 1);
      if (q) this.showBanner(`Quest 5: Guardiões derrotados (${q.objectives[0].current}/2)`);
    } else if (e.kind === 'void_guardian') {
      const q = advanceQuestObjective(this.progress.quests, 'kill', 'void_guardian', 1);
      if (q) this.showBanner(`Quest 6: Criaturas do Vazio (${q.objectives[1].current}/3)`);
    } else if (e.id === 'dungeon_flame_boss' || e.kind === 'dungeon_flame_boss') {
      // Unlock Fruta da Chama Astral inside dedicated dungeon!
      const fruit = this.progress.fruits.find((f) => f.id === 'fruit_chama_astral');
      if (fruit) {
        fruit.unlocked = true;
        this.progress.activeFruitId = fruit.id;
      }
      advanceQuestObjective(this.progress.quests, 'boss', 'dungeon_flame_boss', 1);
      const qd = this.progress.quests.find((q) => q.id === 'q_dungeon_fruta');
      if (qd && qd.status !== 'completed') {
        qd.status = 'completed';
        grantXpToProgress(this.progress, qd.rewards.xp);
        this.progress.coins += qd.rewards.coins;
      }
      soundEngine.playFanfare();
      this.showBanner('FRUTA SOBRENATURAL CONQUISTADA: Fruta da Chama Astral [E]!');
    } else if (e.id === 'st_boss_tempest') {
      const fruit = this.progress.fruits.find((f) => f.id === 'fruit_trovao_etereo');
      if (fruit) {
        fruit.unlocked = true;
        this.progress.activeFruitId = fruit.id;
      }
      const ordem = this.progress.stands.find((s) => s.id === 'stand_ordem');
      if (ordem) {
        ordem.unlocked = true;
      }
      soundEngine.playFanfare();
      this.showBanner('CONQUISTADO: Fruta Trovão Etéreo [E] & Stand da Ordem!');
    } else if (e.id === 'sc_boss_sovereign') {
      ['stand_vazio', 'stand_eclipse', 'stand_divino'].forEach((sid) => {
        const st = this.progress.stands.find((s) => s.id === sid);
        if (st) st.unlocked = true;
      });
      const spiritDual = WEAPON_CATALOG.find((w) => w.id === 'wpn_spirit_dual');
      if (spiritDual && !this.progress.weaponsOwned.some((w) => w.id === spiritDual.id)) {
        this.progress.weaponsOwned.push({ ...spiritDual });
      }
      soundEngine.playFanfare();
      this.showBanner('SOBERANO DERROTADO! Stands Vazio, Eclipse & Divino + Armas Espirituais despertos!');
    } else if (e.id === 'gc_boss_monarch') {
      const abismo = this.progress.stands.find((s) => s.id === 'stand_abismo');
      if (abismo) abismo.unlocked = true;
      soundEngine.playFanfare();
      this.showBanner('MONARCA GLACIAL DERROTADO! Stand Abismo Glacial desperto!');
    } else if (e.id === 'ao_boss_cronos') {
      const cronos = this.progress.stands.find((s) => s.id === 'stand_cronos');
      if (cronos) cronos.unlocked = true;
      soundEngine.playFanfare();
      this.showBanner('SENHOR DO TEMPO DERROTADO! Stand Cronos Dourado desperto!');
    } else if (e.id === 'ss_boss_archon') {
      const temp = this.progress.stands.find((s) => s.id === 'stand_tempestade');
      const fenix = this.progress.stands.find((s) => s.id === 'stand_fenix');
      if (temp) temp.unlocked = true;
      if (fenix) fenix.unlocked = true;
      soundEngine.playFanfare();
      this.showBanner('ARCONTE DOS CÉUS DERROTADO! Stands Tempestade & Fênix despertos!');
    } else if (e.id === 'ac_boss_titan') {
      const obs = WEAPON_CATALOG.find((w) => w.id === 'wpn_greatsword_obsidiana');
      if (obs && !this.progress.weaponsOwned.some((w) => w.id === obs.id)) {
        this.progress.weaponsOwned.push({ ...obs });
      }
      soundEngine.playFanfare();
      this.showBanner('TITÃ ABISSAL DERROTADO! Montante da Obsidiana forjada!');
    } else if (e.kind === 'boss_guardian') {
      this.progress.bossDefeated = true;
      advanceQuestObjective(this.progress.quests, 'boss', 'boss_guardian', 1);
      // Grant Boss Loot
      const greatsword = WEAPON_CATALOG.find((w) => w.id === 'wpn_greatsword_tita')!;
      if (!this.progress.weaponsOwned.some((w) => w.id === greatsword.id)) {
        this.progress.weaponsOwned.push({ ...greatsword });
      }
      const amulet = ARMOR_CATALOG.find((a) => a.id === 'arm_amuleto_nucleo')!;
      if (!this.progress.armorsOwned.some((a) => a.id === amulet.id)) {
        this.progress.armorsOwned.push({ ...amulet });
      }
      soundEngine.playFanfare();
      this.showBanner('CHEFE DERROTADO! Guardião Corrompido caiu! Fale com Lyra ou Eron!');
    }

    this.saveCheckpoint();
    this.emitHud();
  }

  private spawnLootDropsFromEnemy(e: ActiveEnemy): void {
    const isBoss = e.kind === 'boss_guardian' || e.kind === 'dungeon_flame_boss';
    const isElite = e.kind === 'ruin_guardian' || e.kind === 'void_guardian';
    const isSkull = Boolean(e.isSkullVariant);
    const luck = this.progress.attributes.luck ?? 5;
    const luckMult = computeLuckLootMultipliers(luck);
    const ex = e.sprite.x;
    const ey = e.sprite.y;

    const pushDrop = (
      kind: ActiveLootDrop['kind'],
      label: string,
      color: number,
      amount: number,
      rarity?: Rarity,
      weaponId?: string,
      armorId?: string
    ) => {
      const ang = Math.random() * Math.PI * 2;
      const spd = 28 + Math.random() * 44;
      const spr = this.add
        .sprite(ex, ey - 8, 'fx_orb', 0)
        .setScale(kind === 'weapon' || kind === 'armor' ? 0.88 : 0.62)
        .setTint(color)
        .setDepth(ey + 6);
      this.lootDrops.push({
        id: this.lootDropIdSeq++,
        kind,
        label,
        rarity,
        weaponId,
        armorId,
        amount,
        color,
        x: ex,
        y: ey,
        z: 10,
        vz: 78 + Math.random() * 42,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 45,
        sprite: spr,
      });
    };

    // Coin orb drop (Caveiras & Sorte drop more!)
    const extraCoins = Math.max(8, Math.round(e.coinReward * (isSkull ? 2.6 : 0.85) * luckMult.coinMult));
    pushDrop('coins', `+${extraCoins} G`, 0xfacc15, extraCoins);

    // Consumable Elixir / Material Ore drops boosted by Sorte
    const potionChance = Math.min(1, (isSkull ? 0.65 : isBoss ? 1.0 : 0.24) + luckMult.dropChanceBonus * 0.65);
    if (Math.random() < potionChance) {
      pushDrop('potion', '+Elixir Carmesim', 0xfb7185, isSkull ? 2 : 1);
    }
    const oreChance = Math.min(1, (isSkull ? 0.78 : isBoss ? 1.0 : 0.32) + luckMult.dropChanceBonus * 0.75);
    if (Math.random() < oreChance) {
      pushDrop('ore', '+Minério de Eldoria', 0x38bdf8, isSkull ? 3 : 1);
    }

    // Multi-Rarity Weapon Loot Drop (Sorte raises drop rate, extra roll odds & rarity tier)
    const extraRoll = Math.random() < luckMult.extraDropRollChance ? 1 : 0;
    const weaponRolls = (isSkull ? 2 : 1) + extraRoll;
    const weaponChance = Math.min(1, (isBoss ? 1.0 : isSkull ? 0.68 : 0.24) + luckMult.dropChanceBonus);
    for (let r = 0; r < weaponRolls; r++) {
      if (Math.random() < weaponChance) {
        const pool = WEAPON_CATALOG.filter((w) => w.id !== 'wpn_espada_aprendiz');
        const baseWpn = pool[Math.floor(Math.random() * pool.length)] ?? WEAPON_CATALOG[0];
        const rarity = pickRandomDropRarity({
          isBoss,
          isElite,
          isBloodMoon: isSkull,
          luck,
        });
        const colHex = parseInt(RARITY_COLORS[rarity].text.replace('#', ''), 16);
        pushDrop('weapon', `${baseWpn.name} [${rarity}]`, colHex, 1, rarity, baseWpn.id);
      }
    }

    // Armor Loot Drop (scaled by Sorte, Elite/Boss, and Blood Moon Caveira)
    const unownedArmors = ARMOR_CATALOG.filter(
      (a) => a.id !== 'arm_tunica_viajante' && !this.progress.armorsOwned.some((owned) => owned.id === a.id)
    );
    if (unownedArmors.length > 0) {
      const armorChance = Math.min(
        0.75,
        (isBoss ? 0.48 : isSkull ? 0.34 : isElite ? 0.22 : 0.08) + luckMult.armorDropBonus
      );
      if (Math.random() < armorChance) {
        const arm = unownedArmors[Math.floor(Math.random() * unownedArmors.length)];
        const colHex = parseInt(RARITY_COLORS[arm.rarity].text.replace('#', ''), 16);
        pushDrop('armor', `${arm.name} [${arm.rarity}]`, colHex, 1, arm.rarity, undefined, arm.id);
      }
    }
  }

  private updateLootDrops(dt: number): void {
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const d = this.lootDrops[i];
      d.life -= dt;
      if (d.life <= 0) {
        d.sprite.destroy();
        this.lootDrops.splice(i, 1);
        continue;
      }

      if (d.z > 0 || d.vz > 0) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
        d.vz -= 290 * dt;
        if (d.z <= 0) {
          d.z = 0;
          d.vz = Math.abs(d.vz) > 36 ? Math.abs(d.vz) * 0.38 : 0;
          d.vx *= 0.45;
          d.vy *= 0.45;
        }
      }

      const dx = this.player.x - d.x;
      const dy = this.player.y - d.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 76 && dist > 1) {
        const pull = 220 * dt;
        d.x += (dx / dist) * pull;
        d.y += (dy / dist) * pull;
      }

      d.sprite.setPosition(d.x, d.y - d.z).setDepth(d.y + 4);

      if (dist < 28) {
        soundEngine.playPickup();
        if (d.kind === 'coins') {
          this.progress.coins += d.amount;
          this.spawnFloatingText(this.player.x, this.player.y - 26, `+${d.amount} G`, '#facc15');
        } else if (d.kind === 'potion') {
          const pot = this.progress.consumables.find((c) => c.id === 'pot_vida_menor');
          if (pot) pot.quantity += d.amount;
          this.spawnFloatingText(this.player.x, this.player.y - 26, `+${d.amount} Elixir`, '#fb7185');
        } else if (d.kind === 'ore') {
          const ore = this.progress.consumables.find((c) => c.id === 'mat_ferro_eldoria');
          if (ore) ore.quantity += d.amount;
          this.spawnFloatingText(this.player.x, this.player.y - 26, `+${d.amount} Minério`, '#38bdf8');
        } else if (d.kind === 'armor' && d.armorId) {
          const arm = ARMOR_CATALOG.find((a) => a.id === d.armorId);
          if (arm) {
            const alreadyOwned = this.progress.armorsOwned.some((a) => a.id === arm.id);
            if (!alreadyOwned) {
              this.progress.armorsOwned.push({ ...arm });
              this.showBanner(`Armadura Obtida: ${arm.name} [${arm.rarity}]!`);
              this.spawnFloatingText(
                this.player.x,
                this.player.y - 34,
                `+${arm.name}`,
                RARITY_COLORS[arm.rarity].text,
                true
              );
            } else {
              const salvage = 30 + (RARITY_ORDER.indexOf(arm.rarity) + 1) * 18;
              this.progress.coins += salvage;
              this.spawnFloatingText(this.player.x, this.player.y - 30, `+${salvage} G (Armadura Repetida)`, '#fde047');
            }
          }
        } else if (d.kind === 'weapon' && d.weaponId && d.rarity) {
          const base = WEAPON_CATALOG.find((w) => w.id === d.weaponId);
          if (base) {
            const rolled = rollWeaponVariant(base, d.rarity);
            const alreadyOwned = this.progress.weaponsOwned.some((w) => w.id === rolled.id);
            if (!alreadyOwned) {
              this.progress.weaponsOwned.push(rolled);
              this.showBanner(`Loot Obtido: ${rolled.name} [${rolled.rarity}]!`);
              this.spawnFloatingText(
                this.player.x,
                this.player.y - 34,
                `${rolled.name} [${rolled.rarity}]`,
                RARITY_COLORS[rolled.rarity].text,
                true
              );
            } else {
              const salvage = 20 + (RARITY_ORDER.indexOf(d.rarity) + 1) * 16;
              this.progress.coins += salvage;
              const ore = this.progress.consumables.find((c) => c.id === 'mat_ferro_eldoria');
              if (ore) ore.quantity += 1;
              this.spawnFloatingText(this.player.x, this.player.y - 30, `+${salvage} G & Minério (Repetida)`, '#fde047');
            }
          }
        }
        d.sprite.destroy();
        this.lootDrops.splice(i, 1);
        this.emitHud();
      }
    }
  }

  private awardMastery(category: WeaponCategory, amount: number): void {
    const res = grantMasteryXp(this.progress.masteries, category, amount);
    if (res.leveledUp) {
      this.recomputeStats();
      this.showBanner(`Maestria (${category}) alcançou Nível ${res.newLevel}!`);
    }
  }

  private audioTimer = 0;
  private combatMusicHold = 0;
  private bossNear = false;
  private alerted = new Set<string>();

  /** Ouvinte, música de combate, gritos de alerta e sons presos ao cenário (~7x por segundo). */
  private updateAudio(dt: number): void {
    soundEngine.setEcho(this.inDungeon ? 0.5 : this.activeInterior ? 0.18 : 0);
    this.combatMusicHold = Math.max(0, this.combatMusicHold - dt);
    this.audioTimer -= dt;
    if (this.audioTimer > 0) return;
    this.audioTimer = 0.15;
    const { x, y } = this.player;
    soundEngine.setListener(x, y, this.firstPersonYawRad);
    this.bossNear = false;
    for (const e of this.enemies) {
      if (e.kind === 'training_dummy') continue;
      const engaged = e.hp > 0 && e.sprite.active && (e.state === 'chase' || e.state === 'windup');
      if (!engaged) {
        this.alerted.delete(e.id);
        continue;
      }
      const near = Math.hypot(e.sprite.x - x, e.sprite.y - y) < 420;
      if (!near) continue;
      const boss = e.kind === 'boss_guardian' || e.kind === 'dungeon_flame_boss';
      if (boss) this.bossNear = true;
      this.combatMusicHold = 4;
      if (!this.alerted.has(e.id)) {
        this.alerted.add(e.id);
        soundEngine.playMonster(e.kind, 'alert', { x: e.sprite.x, y: e.sprite.y });
      }
    }
    // fonte, forja e fogueiras: o volume segue a distância
    const indoors = this.inDungeon || !!this.activeInterior;
    const nearest = (list: Array<{ x: number; y: number }>) =>
      indoors || !list.length ? null : list.reduce((a, b) => (Math.hypot(a.x - x, a.y - y) < Math.hypot(b.x - x, b.y - y) ? a : b));
    const toPx = (s: { tx: number; ty: number }) => ({ x: s.tx * TILE_SIZE + 16, y: s.ty * TILE_SIZE + 16 });
    soundEngine.playEmitter('water', 'loop_water', nearest(this.worldData.props.filter((p) => p.kind === 'fountain').map(toPx)), 0.5);
    // ambiente ao redor do herói: pássaros, grilos, folhas e o burburinho da vila
    const here = { x, y };
    const phase = getTimePhase(this.dayCycleProgress);
    const night = phase === 'Noite';
    const calm = !indoors && this.currentWeather !== 'Tempestade';
    const village = /Vila|Aldeia|Valdora/.test(this.currentRegion);
    const woods = /Floresta|Bosque|Selva|Bambu|Sakura/.test(this.currentRegion);
    soundEngine.playEmitter('birds', 'loop_birds', calm && !night ? here : null, woods ? 0.5 : 0.3);
    soundEngine.playEmitter('crickets', 'loop_crickets', calm && night ? here : null, 0.3);
    soundEngine.playEmitter('leaves', 'loop_leaves', indoors ? null : here, woods ? 0.55 : 0.18);
    soundEngine.playEmitter('crowd', 'loop_crowd', !indoors && village && !night ? here : null, 0.3);
    soundEngine.playEmitter('tavern', 'loop_crowd', this.activeInterior ? here : null, 0.45);
    soundEngine.playEmitter('fire', 'loop_fire', nearest([
      ...this.worldData.animatedSpots.filter((s) => s.kind === 'campfire').map(toPx),
      ...this.worldData.props.filter((p) => p.kind === 'forge').map(toPx),
    ]), 0.6);
  }

  private playEnemySound(e: ActiveEnemy, died: boolean): void {
    if (e.kind === 'training_dummy' || (!died && Math.random() < 0.4)) return;
    soundEngine.playMonster(e.kind, died ? 'die' : 'hurt', { x: e.sprite.x, y: e.sprite.y });
  }

  private updateEnemies(dt: number): void {
    for (const e of this.enemies) {
      if (e.state === 'dead') {
        if (!e.isDungeonEnemy && e.respawnTimer > 0) {
          e.respawnTimer -= dt;
          if (e.respawnTimer <= 0) {
            e.state = 'idle';
            e.statusEffects = [];
            const baseScale = (e.sprite.getData('baseScale') as number) ?? 0.56;
            e.sprite.setPosition(e.spawnX, e.spawnY).setVisible(true).setAlpha(1).clearTint();
            if (this.isBloodMoon && e.kind !== 'training_dummy') {
              e.isSkullVariant = true;
              e.maxHp = Math.round((e.baseMaxHp ?? e.maxHp) * 2.2);
              e.damage = Math.round((e.baseDamage ?? e.damage) * 1.65);
              e.name = `☠️ Caveira ${e.baseName ?? e.name}`;
              e.sprite.setTint(0x991b1b);
            } else if (e.isSkullVariant) {
              e.isSkullVariant = false;
              e.maxHp = e.baseMaxHp ?? e.maxHp;
              e.damage = e.baseDamage ?? e.damage;
              e.name = e.baseName ?? e.name;
            }
            e.hp = e.maxHp;
            this.applyUprightSpritePose(e.sprite, baseScale);
            if (e.kind === 'goblin' || e.kind === 'goblin_archer') {
              e.sprite.play(`${e.kind}_idle`);
            }
            e.hpBarBg?.setVisible(true);
            e.hpBarFill?.setVisible(true);
          }
        }
        continue;
      }

      // Tick elemental debuffs (burn DoT, freeze slow, shock micro-stun & sparks)
      const statusTick = tickStatusEffects(e.statusEffects, dt);
      if (statusTick.burnDamage > 0 && e.kind !== 'training_dummy') {
        e.hp = Math.max(0, e.hp - statusTick.burnDamage);
        this.spawnFloatingText(e.sprite.x + 8, e.sprite.y - 24, `${statusTick.burnDamage}`, '#fb923c', false);
        this.emitStatusBurstParticles('burn', e.sprite.x, e.sprite.y - 12, 4);
      }
      if (statusTick.shockDamage > 0 && e.kind !== 'training_dummy') {
        e.hp = Math.max(0, e.hp - statusTick.shockDamage);
        this.spawnFloatingText(e.sprite.x - 8, e.sprite.y - 28, `${statusTick.shockDamage}`, '#fde047', false);
        this.emitStatusBurstParticles('shock', e.sprite.x, e.sprite.y - 14, 4);
      }
      if (e.hp <= 0 && e.kind !== 'training_dummy') {
        this.handleEnemyKilled(e);
        continue;
      }

      if (statusTick.activeKinds.length > 0) {
        e.statusParticleAccum += dt;
        if (e.statusParticleAccum >= 0.08) {
          e.statusParticleAccum = 0;
          for (const k of statusTick.activeKinds) {
            this.spawnStatusParticle(k, e.sprite.x, e.sprite.y - 14);
          }
        }
      }

      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer -= dt;
      }
      if (e.hitFlashTimer <= 0) {
        const statusTint = getDominantStatusTint(e.statusEffects);
        if (statusTint !== null) {
          e.sprite.setTint(statusTint);
        } else {
          e.sprite.clearTint();
          if (e.isSkullVariant) e.sprite.setTint(0x991b1b);
          else if (e.kind === 'void_guardian') e.sprite.setTint(0xc084fc);
          else if (e.kind === 'dungeon_flame_boss') e.sprite.setTint(0xfb923c);
        }
      }

      if (e.kind === 'training_dummy') {
        e.sprite.setDepth(e.sprite.y);
        continue;
      }

      if (this.timeStopTimer > 0) {
        e.sprite.setTint(0x94a3b8);
        e.telegraphGfx?.clear();
        e.sprite.setDepth(e.sprite.y);
        continue;
      }

      const dx = this.player.x - e.sprite.x;
      const dy = this.player.y - e.sprite.y;
      const dist = Math.hypot(dx, dy);
      e.cooldownTimer = Math.max(0, e.cooldownTimer - dt * statusTick.attackRateMultiplier);

      // Boss Phase 2 Enrage check
      if ((e.kind === 'boss_guardian' || e.kind === 'dungeon_flame_boss') && e.hp <= e.maxHp * 0.5 && e.bossPhase === 1) {
        e.bossPhase = 2;
        e.speed *= 1.25;
        this.showBanner(`${e.name} entrou na FASE 2 (Fúria do Vazio)!`);
        this.drawShockwaveRing(e.sprite.x, e.sprite.y, 130, 0xc084fc);
      }

      if (statusTick.isStunned) {
        // Shock micro-stun briefly freezes action and jitters sprite subtly
        e.telegraphGfx?.clear();
      } else if (e.state === 'windup') {
        e.stateTimer -= dt * statusTick.attackRateMultiplier;
        e.telegraphGfx?.clear();

        if (e.kind === 'goblin_archer') {
          e.telegraphGfx?.lineStyle(2, 0xef4444, 0.75);
          e.telegraphGfx?.lineBetween(e.sprite.x, e.sprite.y - 10, this.player.x, this.player.y - 8);
        } else if (e.kind === 'boss_guardian' || e.kind === 'dungeon_flame_boss' || e.kind === 'ruin_guardian' || e.kind === 'void_guardian') {
          if (e.attackPatternIdx === 3 && (e.kind === 'boss_guardian' || e.kind === 'dungeon_flame_boss')) {
            // as áreas do golpe especial aparecem quando ele é lançado
          } else if (e.attackPatternIdx === 1 && e.kind === 'boss_guardian') {
            e.telegraphGfx?.lineStyle(18, 0xc084fc, 0.35);
            e.telegraphGfx?.lineBetween(e.sprite.x, e.sprite.y, e.sprite.x + e.chargeDirX * 160, e.sprite.y + e.chargeDirY * 160);
          } else {
            const radius = e.kind === 'boss_guardian' ? 92 : 66;
            e.telegraphGfx?.fillStyle(0xef4444, 0.22);
            e.telegraphGfx?.fillCircle(e.sprite.x, e.sprite.y, radius);
            e.telegraphGfx?.lineStyle(2, 0xf43f5e, 0.9);
            e.telegraphGfx?.strokeCircle(e.sprite.x, e.sprite.y, radius);
          }
        } else {
          // Wolf/Slime/Goblin lunge telegraph
          e.telegraphGfx?.lineStyle(2, 0xfacc15, 0.85);
          e.telegraphGfx?.strokeCircle(e.sprite.x, e.sprite.y, 18);
        }

        if (e.stateTimer <= 0) {
          e.telegraphGfx?.clear();
          this.executeEnemyAttack(e, dx, dy, dist);
        }
      } else if (e.state === 'recover') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'chase';
        }
      } else {
        // Chase / Kiter / Idle policy
        const effSpeed = e.speed * statusTick.speedMultiplier;
        if (dist < e.aggroRange) {
          e.state = 'chase';
          if (e.kind === 'goblin_archer') {
            // Ranged Kiter policy
            if (dist < 110) {
              this.moveEntityWithCollision(e.sprite, (-dx / dist) * effSpeed * dt, (-dy / dist) * effSpeed * dt, 10);
            } else if (dist > e.attackRange) {
              this.moveEntityWithCollision(e.sprite, (dx / dist) * effSpeed * dt, (dy / dist) * effSpeed * dt, 10);
            }
            if (dist <= e.attackRange && e.cooldownTimer <= 0) {
              this.startEnemyWindup(e, 0.45, dx, dy);
            }
          } else {
            // Melee / Boss policy
            if (dist > e.attackRange) {
              this.moveEntityWithCollision(e.sprite, (dx / dist) * effSpeed * dt, (dy / dist) * effSpeed * dt, 12);
            } else if (e.cooldownTimer <= 0) {
              const windupSec =
                e.id === 'prologue_sovereign'
                  ? 1.15
                  : e.kind === 'boss_guardian'
                  ? 0.65
                  : e.kind === 'wolf'
                  ? 0.32
                  : 0.42;
              this.startEnemyWindup(e, windupSec, dx, dy);
            }
          }
          e.sprite.setFlipX(dx < 0);
          if ((e.kind === 'goblin' || e.kind === 'goblin_archer') && e.hitFlashTimer <= 0) {
            const moveKey = `${e.kind}_move`;
            if (e.sprite.anims.currentAnim?.key !== moveKey) e.sprite.play(moveKey);
          }
        } else {
          e.state = 'idle';
          if ((e.kind === 'goblin' || e.kind === 'goblin_archer') && e.hitFlashTimer <= 0) {
            const idleKey = `${e.kind}_idle`;
            if (e.sprite.anims.currentAnim?.key !== idleKey) e.sprite.play(idleKey);
          }
        }
      }

      e.sprite.setDepth(e.sprite.y);
      if (e.hpBarBg && e.hpBarFill) {
        e.hpBarBg.setPosition(e.sprite.x, e.sprite.y - 36);
        e.hpBarFill.setPosition(e.sprite.x - 14, e.sprite.y - 36);
        e.hpBarFill.width = Math.max(0, 28 * (e.hp / e.maxHp));
      }
    }
  }

  private startEnemyWindup(e: ActiveEnemy, duration: number, dx: number, dy: number): void {
    soundEngine.playMonster(e.kind, 'attack', { x: e.sprite.x, y: e.sprite.y });
    e.state = 'windup';
    e.stateTimer = duration;
    const len = Math.hypot(dx, dy) || 1;
    e.chargeDirX = dx / len;
    e.chargeDirY = dy / len;
    if (e.kind === 'boss_guardian' || e.kind === 'dungeon_flame_boss') {
      // 0 pancada, 1 investida, 3 golpe especial do chefe; na fase 2 entra o 2 (rajada)
      const cycle = e.bossPhase === 2 ? [0, 1, 3, 2] : [0, 1, 3];
      e.attackPatternIdx = cycle[(cycle.indexOf(e.attackPatternIdx) + 1) % cycle.length];
      soundEngine.playBossTelegraph();
    }
  }

  private executeEnemyAttack(e: ActiveEnemy, dx: number, dy: number, dist: number): void {
    if (e.kind === 'goblin' || e.kind === 'goblin_archer') {
      e.sprite.play(`${e.kind}_attack`);
    }
    if (e.kind === 'goblin_archer') {
      const len = dist || 1;
      this.fireEnemyProjectile(e.sprite.x, e.sprite.y - 8, dx / len, dy / len, 'fx_arrow', 250, e.damage, 0xef4444);
      e.cooldownTimer = 1.65;
      e.state = 'recover';
      e.stateTimer = 0.35;
      return;
    }

    if (e.kind === 'boss_guardian' || e.kind === 'dungeon_flame_boss') {
      if (e.attackPatternIdx === 3) {
        const attack = signatureAttack(voiceIdFor(e.name), e.sprite, this.player);
        for (const z of attack.zones) this.bossZones.push({ ...z, t: 0, color: attack.color, element: attack.element, owner: e });
        this.spawnFloatingText(e.sprite.x, e.sprite.y - 44, attack.name.toUpperCase(), '#fde047', true);
      } else if (e.attackPatternIdx === 1 && e.kind === 'boss_guardian') {
        // Void Dash Charge
        this.moveEntityWithCollision(e.sprite, e.chargeDirX * 120, e.chargeDirY * 120, 14);
        if (Math.hypot(this.player.x - e.sprite.x, this.player.y - e.sprite.y) < 62) {
          this.damagePlayer(e.damage * 1.15);
        }
      } else if (e.attackPatternIdx === 2) {
        // Radial Void Thorn Barrage (Phase 2)
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 * i) / 8;
          this.fireEnemyProjectile(e.sprite.x, e.sprite.y, Math.cos(a), Math.sin(a), 'fx_orb', 200, e.damage * 0.85, 0xc084fc);
        }
      } else {
        // Ground Slam AOE
        this.drawShockwaveRing(e.sprite.x, e.sprite.y, 95, 0xa855f7);
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.45);
        if (dist <= 98) {
          this.damagePlayer(e.damage);
        }
      }
      e.cooldownTimer = e.id === 'prologue_sovereign' ? 3.4 : e.bossPhase === 2 ? 1.15 : 1.6;
      e.state = 'recover';
      e.stateTimer = e.id === 'prologue_sovereign' ? 0.8 : 0.45;
      return;
    }

    if (e.kind === 'ruin_guardian' || e.kind === 'void_guardian') {
      this.drawShockwaveRing(e.sprite.x, e.sprite.y, 68, 0xa855f7);
      if (dist <= 70) this.damagePlayer(e.damage);
      e.cooldownTimer = 1.5;
      e.state = 'recover';
      e.stateTimer = 0.4;
      return;
    }

    // Slime / Wolf / Goblin melee lunge
    const len = dist || 1;
    this.moveEntityWithCollision(e.sprite, (dx / len) * 20, (dy / len) * 20, 10);
    if (Math.hypot(this.player.x - e.sprite.x, this.player.y - e.sprite.y) <= e.attackRange + 16) {
      this.damagePlayer(e.damage);
    }
    e.cooldownTimer = e.kind === 'wolf' ? 1.05 : 1.35;
    e.state = 'recover';
    e.stateTimer = 0.3;
  }

  private damagePlayer(rawDmg: number): void {
    if (this.invulnTimer > 0) return;

    const guarding = this.guardTimer > 0 && this.custom3DAnim === 'block';
    if (guarding && this.time.now - this.guardStarted < 280) {
      this.invulnTimer = 0.4;
      this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.3);
      soundEngine.playSample('clash', { gain: 1, priority: 2 });
      this.spawnBurst(this.player.x, this.player.y - 20, 0xfde047, 12);
      this.spawnFloatingText(this.player.x, this.player.y - 26, 'APARADO!', '#fde047', true);
      return;
    }
    if (guarding) soundEngine.playSample('block', { gain: 0.9, priority: 2 });
    const full = Math.max(3, Math.round(rawDmg - this.stats.defense * 0.45));
    const mitigated = guarding ? Math.max(1, Math.round(full * 0.3)) : full;
    this.progress.hp = Math.max(0, this.progress.hp - mitigated);
    this.invulnTimer = 0.55;
    this.playerHitFlash = 0.14;
    this.player.setTint(0xef4444).setTintMode(Phaser.TintModes.FILL);

    soundEngine.playHurt();
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.4);
    this.spawnFloatingText(this.player.x, this.player.y - 26, `-${mitigated}`, '#ef4444', true);
    this.emitHud();
    if (this.progress.hp <= 0) this.handleDefeat();
  }

  private handleDefeat(): void {
      soundEngine.playSting('defeat');
      if (this.inPrologue) {
        if (this.prologueEnding) return;
        this.prologueEnding = true;
        this.isSimulationPaused = true;
        this.showBanner('Você tombou diante do Soberano do Eclipse... Despertando na Vila de Valdora!');
        this.time.delayedCall(1250, () => {
          this.finishPrologueAwakening();
        });
        return;
      }
      this.isSimulationPaused = true;
      const boss = this.enemies.find((en) => en.kind === 'boss_guardian' && en.state !== 'dead');
      const bossPct = boss ? Math.round((boss.hp / boss.maxHp) * 100) : 0;
      this.time.delayedCall(450, () => {
        this.bridge.onGameOver(false, {
          level: this.progress.level,
          kills: this.progress.killsTotal,
          coins: this.progress.coins,
          bossHpPct: bossPct,
        });
      });
  }

  private firePlayerProjectile(
    vxDir: number,
    vyDir: number,
    tex: string,
    speed: number,
    damage: number,
    color: number,
    aoeOnHit = false,
    dmgMult = 1.0
  ): void {
    const isArrow = tex === 'fx_arrow';
    let aimVx = vxDir;
    let aimVy = vyDir;
    let vz = 0;
    const z = isArrow ? 22 : 18;
    if (isArrow) {
      let targetDist = 260;
      if (this.cameraMode === 'third_person' && this.lastPointerUsedForAim && this.lastPointerClient && this.bridge.onScreenToWorldPx) {
        const tgt = this.bridge.onScreenToWorldPx(this.lastPointerClient.x, this.lastPointerClient.y);
        if (tgt) {
          const vec = computeWorldAimVector(this.player.x, this.player.y, tgt.x, tgt.y, vxDir, vyDir);
          if (vec.valid) {
            aimVx = vec.x;
            aimVy = vec.y;
            targetDist = Math.min(480, Math.max(80, vec.distance));
          }
        }
      } else {
        const liveTargets = this.enemies
          .filter((e) => e.state !== 'dead')
          .map((e) => ({ x: e.sprite.x, y: e.sprite.y, hp: e.hp }));
        const aim = aimProjectileAtNearestEnemy(this.player.x, this.player.y, vxDir, vyDir, liveTargets, 460, 0.2);
        aimVx = aim.dirX;
        aimVy = aim.dirY;
        targetDist = aim.targetDistance;
      }
      vz = computeArrowBallisticVz(targetDist, speed, 420);
    }

    const spr = this.add.sprite(this.player.x, this.player.y - 6, tex).setScale(0.6).setTint(color).setDepth(9900);
    spr.setRotation(Math.atan2(aimVy, aimVx));
    const activeCat = this.progress.transmogCategory ?? this.getEquippedWeapon().category;
    this.projectiles.push({
      sprite: spr,
      vx: aimVx * speed,
      vy: aimVy * speed,
      z,
      vz,
      isArrow,
      damage,
      dmgMult,
      fromPlayer: true,
      life: 1.45,
      aoeOnHit,
      color,
      category: activeCat,
    });
  }

  private fireEnemyProjectile(
    x: number,
    y: number,
    vxDir: number,
    vyDir: number,
    tex: string,
    speed: number,
    damage: number,
    color: number
  ): void {
    const isArrow = tex === 'fx_arrow';
    const dist = Math.hypot(this.player.x - x, this.player.y - y);
    const vz = isArrow ? computeArrowBallisticVz(dist, speed, 360) : 0;
    const spr = this.add.sprite(x, y, tex).setScale(0.6).setTint(color).setDepth(9900);
    spr.setRotation(Math.atan2(vyDir, vxDir));
    this.projectiles.push({
      sprite: spr,
      vx: vxDir * speed,
      vy: vyDir * speed,
      z: isArrow ? 20 : 16,
      vz,
      isArrow,
      damage,
      fromPlayer: false,
      life: 1.8,
      color,
    });
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.isArrow) {
        const next = stepBallisticProjectile(
          { x: p.sprite.x, y: p.sprite.y, z: p.z, vx: p.vx, vy: p.vy, vz: p.vz },
          dt,
          p.fromPlayer ? 420 : 360
        );
        p.sprite.x = next.x;
        p.sprite.y = next.y;
        p.z = next.z;
        p.vz = next.vz;
        p.sprite.setRotation(Math.atan2(p.vy, p.vx));
      } else {
        p.sprite.x += p.vx * dt;
        p.sprite.y += p.vy * dt;
      }

      let destroy =
        p.life <= 0 ||
        (p.isArrow && p.z <= 0) ||
        this.isWorldBlocked(p.sprite.x, p.sprite.y, 3);

      if (!destroy && p.fromPlayer) {
        for (const e of this.enemies) {
          if (e.state === 'dead') continue;
          if (Math.hypot(e.sprite.x - p.sprite.x, e.sprite.y - p.sprite.y) < 22) {
            const mult = p.dmgMult ?? (p.aoeOnHit ? 1.65 : 1.0);
            if (p.aoeOnHit) {
              this.drawShockwaveRing(p.sprite.x, p.sprite.y, 75, p.color);
              this.hitEnemiesInArc(p.sprite.x, p.sprite.y, 0, 78, Math.PI * 2, mult, 150, this.getEquippedWeapon().category);
            } else {
              this.damageEnemy(e, mult, 75, p.vx, p.vy);
            }
            destroy = true;
            break;
          }
        }
      } else if (!destroy && !p.fromPlayer) {
        if (Math.hypot(this.player.x - p.sprite.x, this.player.y - p.sprite.y) < 16) {
          this.damagePlayer(p.damage);
          destroy = true;
        }
      }

      if (destroy) {
        p.sprite.destroy();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private performInteract(): void {
    // 1. Check nearby NPCs
    for (const npc of this.npcs) {
      if (Math.hypot(npc.sprite.x - this.player.x, npc.sprite.y - this.player.y) < 58) {
        if (npc.id === 'explorer') {
          const q2 = advanceQuestObjective(this.progress.quests, 'talk', 'explorer', 1);
          if (q2) this.showBanner('Explorador Kael resgatado! Retorne para Lyra!');
        }
        this.bridge.onOpenDialogue(npc.id);
        return;
      }
    }

    // 2. Check Interactables
    for (const inter of this.interactables) {
      if (Math.hypot(inter.sprite.x - this.player.x, inter.sprite.y - this.player.y) < 68) {
        if (inter.kind === 'chest' && !inter.used) {
          inter.used = true;
          inter.sprite.setTexture('prop_chest_open');
          this.playGesture('open', 1.1);
          this.progress.openedChests.push(inter.id);
          this.progress.coins += inter.rewardCoins ?? 50;
          if (inter.rewardItem) {
            const wpn = WEAPON_CATALOG.find((w) => w.id === inter.rewardItem);
            const armor = ARMOR_CATALOG.find((a) => a.id === inter.rewardItem);
            if (wpn && !this.progress.weaponsOwned.some((w) => w.id === wpn.id)) {
              this.progress.weaponsOwned.push({ ...wpn });
              this.showBanner(`Baú aberto: +${inter.rewardCoins} moedas e ${wpn.name}!`);
            } else if (armor && !this.progress.armorsOwned.some((a) => a.id === armor.id)) {
              this.progress.armorsOwned.push({ ...armor });
              this.showBanner(`Baú aberto: +${inter.rewardCoins} moedas e ${armor.name}!`);
            } else {
              const pot = this.progress.consumables.find((c) => c.id === inter.rewardItem);
              if (pot) pot.quantity += 1;
              this.showBanner(`Baú aberto: +${inter.rewardCoins} moedas!`);
            }
          } else {
            this.showBanner(`Baú aberto: +${inter.rewardCoins ?? 50} moedas!`);
          }
          soundEngine.playPickup();
          this.saveCheckpoint();
          this.emitHud();
          return;
        }

        if (inter.kind === 'fragment' && !inter.used) {
          inter.used = true;
          inter.sprite.setVisible(false);
          this.progress.flags[inter.id] = true;
          const q4 = advanceQuestObjective(this.progress.quests, 'collect', 'energy_fragment', 1);
          soundEngine.playPickup();
          this.showBanner(
            q4
              ? `Fragmento de Energia coletado (${q4.objectives[1].current}/3)!`
              : 'Fragmento de Energia coletado!'
          );
          this.saveCheckpoint();
          this.emitHud();
          return;
        }

        if (inter.kind === 'mechanism' && !inter.used) {
          inter.used = true;
          inter.sprite.setTint(0x4ade80);
          this.progress.flags.ancient_mechanism_done = true;
          advanceQuestObjective(this.progress.quests, 'interact', 'ancient_mechanism', 1);
          soundEngine.playFanfare();
          this.drawShockwaveRing(inter.sprite.x, inter.sprite.y, 90, 0x38bdf8);
          this.showBanner('Mecanismo Antigo ativado! Retorne a Eron!');
          this.saveCheckpoint();
          this.emitHud();
          return;
        }

        if (inter.kind === 'flame_portal') {
          this.enterGeneratedInterior('boss_dungeon');
          return;
        }

        if (inter.kind === 'tavern_door') {
          this.enterGeneratedInterior('tavern');
          return;
        }

        if (inter.kind === 'cave_door') {
          this.enterGeneratedInterior(inter.interiorKind ?? 'common_cave');
          return;
        }

        if (inter.kind === 'dungeon_door') {
          this.enterGeneratedInterior(inter.interiorKind ?? 'ancient_dungeon');
          return;
        }

        if (inter.kind === 'interior_exit') {
          this.exitInterior();
          return;
        }

        if (inter.kind === 'void_altar') {
          const q6 = this.progress.quests.find((q) => q.id === 'q6_segredo');
          if (q6 && q6.status === 'active') {
            advanceQuestObjective(this.progress.quests, 'interact', 'ancient_altar', 1);
            this.bridge.onOpenDialogue('manifestation');
          } else {
            this.showBanner('O Altar ressoa suavemente. Avance na história para despertá-lo.');
          }
          return;
        }

        if (inter.kind === 'awakening_stone' && !inter.used) {
          inter.used = true;
          this.progress.flags.awakening_stone_done = true;
          inter.sprite.setTint(0x64748b);
          const stand = this.progress.stands.find((s) => s.id === 'stand_caos');
          if (stand) {
            stand.unlocked = true;
            this.progress.activeStandId = stand.id;
          }
          soundEngine.playFanfare();
          this.drawShockwaveRing(inter.sprite.x, inter.sprite.y, 95, 0x9333ea);
          this.showBanner('Stand Desperto: Stand do Caos! Pressione [Q] para invocar e [T] para Ultimate!');
          this.saveCheckpoint();
          this.emitHud();
          return;
        }
      }
    }
  }

  private renderInteriorCanvas(layout: DungeonInteriorLayout): string {
    const key = `interior_map_${layout.kind}`;
    if (this.textures.exists(key)) {
      this.textures.remove(key);
    }
    const w = layout.cols * layout.tileSize;
    const h = layout.rows * layout.tileSize;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    const ts = layout.tileSize;

    for (let ty = 0; ty < layout.rows; ty++) {
      for (let tx = 0; tx < layout.cols; tx++) {
        const tile = layout.tiles[ty][tx];
        const px = tx * ts;
        const py = ty * ts;
        const alt = (tx + ty) % 2 === 0;

        if (tile === 'wall') {
          ctx.fillStyle = layout.kind === 'tavern' ? '#3a1f12' : layout.kind === 'boss_dungeon' ? '#241018' : '#141926';
          ctx.fillRect(px, py, ts, ts);
          ctx.fillStyle = layout.kind === 'tavern' ? '#633720' : layout.kind === 'boss_dungeon' ? '#581c28' : '#2c354c';
          ctx.fillRect(px + 2, py + 2, ts - 4, ts - 10);
          ctx.fillStyle = layout.kind === 'tavern' ? '#7c4729' : layout.kind === 'boss_dungeon' ? '#7f1d1d' : '#3b4866';
          ctx.fillRect(px + 2, py + 2, ts - 4, 4);
          ctx.fillStyle = '#090d16';
          ctx.fillRect(px, py + ts - 6, ts, 6);
          ctx.fillRect(px + ts / 2, py + 6, 1, ts - 12);
        } else if (tile === 'wood_floor') {
          // Seamless staggered warm oak floorboards without tile-grid checkerboard
          const basePlanks = ['#613b20', '#5a351c', '#663f23', '#543018'];
          for (let row = 0; row < 4; row++) {
            const pIdx = (ty * 3 + row + (tx % 2)) % basePlanks.length;
            ctx.fillStyle = basePlanks[pIdx];
            ctx.fillRect(px, py + row * 8, ts, 8);
            ctx.fillStyle = '#3b210f';
            ctx.fillRect(px, py + row * 8 + 7, ts, 1);
            const jointX = ((tx * 17 + row * 11 + ty * 7) % 24) + 4;
            ctx.fillRect(px + jointX, py + row * 8, 1, 7);
          }
          // Warm tavern runner carpet with gold trim in center aisle
          if (layout.kind === 'tavern' && tx >= layout.cols / 2 - 2 && tx <= layout.cols / 2 + 1 && ty >= 4 && ty <= layout.rows - 3) {
            ctx.fillStyle = '#7f1d1d';
            ctx.fillRect(px, py, ts, ts);
            ctx.fillStyle = '#991b1b';
            ctx.fillRect(px + 6, py, ts - 12, ts);
            if (tx === layout.cols / 2 - 2) {
              ctx.fillStyle = '#d97706';
              ctx.fillRect(px + 2, py, 2, ts);
            }
            if (tx === layout.cols / 2 + 1) {
              ctx.fillStyle = '#d97706';
              ctx.fillRect(px + ts - 4, py, 2, ts);
            }
          }
        } else if (tile === 'table_prop') {
          if (layout.kind === 'tavern') {
            // Paint seamless wood floor underneath first
            const basePlanks = ['#613b20', '#5a351c', '#663f23', '#543018'];
            for (let row = 0; row < 4; row++) {
              ctx.fillStyle = basePlanks[(ty * 3 + row + (tx % 2)) % basePlanks.length];
              ctx.fillRect(px, py + row * 8, ts, 8);
            }
            const upT = layout.tiles[ty - 1]?.[tx] === 'table_prop';
            const dnT = layout.tiles[ty + 1]?.[tx] === 'table_prop';
            const lfT = layout.tiles[ty]?.[tx - 1] === 'table_prop';
            const rtT = layout.tiles[ty]?.[tx + 1] === 'table_prop';
            const mL = lfT ? 0 : 4;
            const mR = rtT ? 0 : 4;
            const mT = upT ? 0 : 4;
            const mB = dnT ? 0 : 5;
            const rw = ts - mL - mR;
            const rh = ts - mT - mB;

            // Drop shadow on exposed bottom edge
            if (!dnT) {
              ctx.fillStyle = 'rgba(0,0,0,0.42)';
              ctx.fillRect(px + mL, py + ts - mB, rw, 5);
            }
            // Outer dark walnut rim on exposed edges + continuous polished mahogany/oak tabletop
            ctx.fillStyle = '#3f1a06';
            ctx.fillRect(px + mL, py + mT, rw, rh);
            ctx.fillStyle = ty <= 3 ? '#7c3412' : '#92400e';
            ctx.fillRect(px + mL + (lfT ? 0 : 2), py + mT + (upT ? 0 : 2), rw - (lfT ? 0 : 2) - (rtT ? 0 : 2), rh - (upT ? 0 : 2) - (dnT ? 0 : 4));
            ctx.fillStyle = ty <= 3 ? '#9a461c' : '#b45309';
            ctx.fillRect(px + mL + (lfT ? 0 : 4), py + mT + (upT ? 0 : 4), rw - (lfT ? 0 : 4) - (rtT ? 0 : 4), rh - (upT ? 0 : 4) - (dnT ? 0 : 6));

            if (ty <= 3) {
              // Bar counter props: oak ale kegs, glowing potion bottles, brass beer taps, tankards
              if (!upT && tx === 2) {
                ctx.fillStyle = '#78350f';
                ctx.fillRect(px + 8, py + 7, 16, 18);
                ctx.fillStyle = '#334155';
                ctx.fillRect(px + 8, py + 11, 16, 2);
                ctx.fillRect(px + 8, py + 19, 16, 2);
                ctx.fillStyle = '#facc15';
                ctx.fillRect(px + 15, py + 15, 2, 2);
              } else if (!upT && (tx === 4 || tx === 6)) {
                ctx.fillStyle = '#f59e0b';
                ctx.fillRect(px + 10, py + 9, 4, 9);
                ctx.fillStyle = '#38bdf8';
                ctx.fillRect(px + 18, py + 10, 4, 8);
              } else if (!dnT && tx % 2 === 1) {
                // Wooden bar stool rim & froth-topped mug
                ctx.fillStyle = '#f8fafc';
                ctx.fillRect(px + 11, py + 12, 6, 2);
                ctx.fillStyle = '#d97706';
                ctx.fillRect(px + 11, py + 14, 6, 6);
              }
            } else {
              // Banquet 2x2 oak table centerpieces, ceramic plates, tankards & benches
              if (!upT && !lfT) {
                ctx.fillStyle = '#e2e8f0';
                ctx.fillRect(px + 12, py + 12, 9, 8);
                ctx.fillStyle = '#fb7185';
                ctx.fillRect(px + 14, py + 14, 5, 4);
              } else if (!upT && !rtT) {
                ctx.fillStyle = '#fde047';
                ctx.fillRect(px + 6, py + 10, 4, 7);
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(px + 7, py + 8, 2, 2);
                ctx.fillStyle = '#cbd5e1';
                ctx.fillRect(px + 16, py + 14, 6, 7);
              } else if (!dnT && !lfT) {
                ctx.fillStyle = '#cbd5e1';
                ctx.fillRect(px + 12, py + 8, 6, 7);
              } else if (!dnT && !rtT) {
                ctx.fillStyle = '#e2e8f0';
                ctx.fillRect(px + 11, py + 9, 9, 8);
              }
            }
          } else {
            ctx.fillStyle = '#202636';
            ctx.fillRect(px, py, ts, ts);
            // Stone ruin pillar / crate
            ctx.fillStyle = '#334155';
            ctx.fillRect(px + 3, py + 3, ts - 6, ts - 6);
            ctx.fillStyle = '#475569';
            ctx.fillRect(px + 5, py + 5, ts - 10, ts - 12);
          }
        } else if (tile === 'magma_floor') {
          ctx.fillStyle = alt ? '#23141c' : '#1c1017';
          ctx.fillRect(px, py, ts, ts);
          ctx.strokeStyle = '#7c2d12';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, py + 0.5, ts - 1, ts - 1);
          if ((tx * 7 + ty * 13) % 9 === 0) {
            ctx.fillStyle = 'rgba(249, 115, 22, 0.35)';
            ctx.fillRect(px + 8, py + 12, 12, 3);
          }
        } else if (tile === 'temple_floor') {
          ctx.fillStyle = alt ? '#1f293b' : '#192233';
          ctx.fillRect(px, py, ts, ts);
          ctx.strokeStyle = '#334155';
          ctx.strokeRect(px + 1, py + 1, ts - 2, ts - 2);
        } else if (tile === 'void_floor') {
          ctx.fillStyle = alt ? '#1d1230' : '#160d26';
          ctx.fillRect(px, py, ts, ts);
          ctx.strokeStyle = '#4c1d95';
          ctx.strokeRect(px + 1, py + 1, ts - 2, ts - 2);
        } else if (tile === 'exit_pad') {
          ctx.fillStyle = layout.kind === 'tavern' ? '#502f17' : '#161b29';
          ctx.fillRect(px, py, ts, ts);
          // Ornate doorway welcome mat / glowing portal sigil
          ctx.fillStyle = layout.kind === 'tavern' ? '#78350f' : '#0c4a6e';
          ctx.fillRect(px + 2, py + 3, ts - 4, ts - 6);
          ctx.strokeStyle = layout.kind === 'tavern' ? '#fbbf24' : '#38bdf8';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 3, py + 4, ts - 6, ts - 8);
          ctx.fillStyle = layout.kind === 'tavern' ? '#fde68a' : '#7dd3fc';
          ctx.fillRect(px + 13, py + 13, 6, 6);
        } else {
          // stone_floor
          ctx.fillStyle = alt ? '#262d3d' : '#202636';
          ctx.fillRect(px, py, ts, ts);
          ctx.strokeStyle = '#141824';
          ctx.strokeRect(px + 0.5, py + 0.5, ts - 1, ts - 1);
        }
      }
    }

    this.textures.addCanvas(key, canvas);
    return key;
  }

  private cleanupInteriorObjects(): void {
    this.interiorGraphics?.clear();
    this.dungeonGraphics?.clear();
    this.interiorSprite?.destroy();
    this.interiorSprite = undefined;
    this.interiorDecorSprites.forEach((d) => d.destroy());
    this.interiorDecorSprites = [];
    this.interiorExits.forEach((ex) => {
      ex.sprite.destroy();
      const idx = this.interactables.indexOf(ex);
      if (idx >= 0) this.interactables.splice(idx, 1);
    });
    this.interiorExits = [];
    for (const d of this.lootDrops) {
      d.sprite.destroy();
    }
    this.lootDrops = [];
    this.enemies = this.enemies.filter((e) => {
      if (e.isDungeonEnemy) {
        e.sprite.destroy();
        e.hpBarBg?.destroy();
        e.hpBarFill?.destroy();
        e.telegraphGfx?.destroy();
        return false;
      }
      return true;
    });
  }

  private enterGeneratedInterior(kind: DungeonInteriorKind): void {
    if (this.activeLayout) return;
    this.savedOverworldPos = { x: this.player.x, y: this.player.y };

    const layout = generateDungeonInterior(kind);
    this.activeLayout = layout;
    this.activeInterior = kind;
    this.inDungeon = kind !== 'tavern';
    this.dungeonRoom = 1;
    this.dungeonTotalRooms = 1;

    this.cleanupInteriorObjects();

    const texKey = this.renderInteriorCanvas(layout);
    const roomW = layout.cols * layout.tileSize;
    const roomH = layout.rows * layout.tileSize;

    // Obsidian backdrop surrounding isolated interior so zero green void ever bleeds through
    const backdrop = this.add
      .rectangle(layout.originPxX + roomW / 2, layout.originPxY + roomH / 2, roomW + 1400, roomH + 1000, 0x090b12, 1)
      .setDepth(0);
    this.interiorDecorSprites.push(backdrop);

    this.interiorSprite = this.add
      .image(layout.originPxX, layout.originPxY, texKey)
      .setOrigin(0, 0)
      .setDepth(1);

    // Exit doorway portal halo (clean interior threshold marker without outdoor signpost)
    const exitX = layout.originPxX + layout.exitTile.tx * layout.tileSize + 16;
    const exitY = layout.originPxY + layout.exitTile.ty * layout.tileSize + 16;
    const exitSpr = this.add
      .sprite(exitX, exitY, 'fx_sun_glow')
      .setScale(0.7)
      .setTint(layout.kind === 'tavern' ? 0xfbbf24 : 0x38bdf8)
      .setAlpha(0.75)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(exitY);
    const exitInter: ActiveInteractable = {
      id: `interior_exit_${kind}`,
      kind: 'interior_exit',
      label: `Sair (${layout.title})`,
      sprite: exitSpr,
      used: false,
    };
    this.interiorExits.push(exitInter);
    this.interactables.push(exitInter);

    // Torches with warm flickering glow + visible flame core
    for (const tc of layout.torches) {
      const tx = layout.originPxX + tc.tx * layout.tileSize + 16;
      const ty = layout.originPxY + tc.ty * layout.tileSize + 16;
      const halo = this.add
        .image(tx, ty, 'fx_sun_glow')
        .setScale(0.95)
        .setTint(layout.accentColor)
        .setAlpha(0.32)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(3);
      const flame = this.add
        .circle(tx, ty - 4, 4, layout.kind === 'tavern' ? 0xfde047 : layout.accentColor, 0.95)
        .setDepth(ty + 4);
      this.interiorDecorSprites.push(halo, flame);
    }

    // Chests
    for (const ch of layout.chests) {
      if (this.progress.openedChests.includes(ch.id)) continue;
      const cx = layout.originPxX + ch.tx * layout.tileSize + 16;
      const cy = layout.originPxY + ch.ty * layout.tileSize + 16;
      const chestSpr = this.add.sprite(cx, cy, 'prop_chest_closed').setScale(0.6).setDepth(cy);
      const chestInter: ActiveInteractable = {
        id: ch.id,
        kind: 'chest',
        label: ch.label,
        sprite: chestSpr,
        used: false,
        rewardCoins: ch.rewardCoins,
        rewardItem: ch.rewardItem,
      };
      this.interiorExits.push(chestInter);
      this.interactables.push(chestInter);
    }

    // Enemies & Interior Bosses
    for (const en of layout.enemies) {
      if (en.id === 'st_boss_tempest' && this.progress.fruits.find((f) => f.id === 'fruit_trovao_etereo')?.unlocked) {
        continue;
      }
      if (en.id === 'sc_boss_sovereign' && this.progress.stands.find((s) => s.id === 'stand_divino')?.unlocked) {
        continue;
      }
      if (en.id === 'gc_boss_monarch' && this.progress.stands.find((s) => s.id === 'stand_abismo')?.unlocked) {
        continue;
      }
      if (en.id === 'ao_boss_cronos' && this.progress.stands.find((s) => s.id === 'stand_cronos')?.unlocked) {
        continue;
      }
      if (en.id === 'ss_boss_archon' && this.progress.stands.find((s) => s.id === 'stand_tempestade')?.unlocked) {
        continue;
      }
      const ex = layout.originPxX + en.tx * layout.tileSize + 16;
      const ey = layout.originPxY + en.ty * layout.tileSize + 16;
      this.spawnEnemy(en.id, en.kind, ex, ey, true, {
        customName: en.customName,
        maxHp: en.maxHp,
        damage: en.damage,
      });
    }

    const spawnPxX = layout.originPxX + layout.playerSpawn.tx * layout.tileSize + 16;
    const spawnPxY = layout.originPxY + layout.playerSpawn.ty * layout.tileSize + 16;
    this.player.setPosition(spawnPxX, spawnPxY);
    this.playerShadow?.setPosition(spawnPxX, spawnPxY + 2);

    this.cameras.main.setBackgroundColor('#090b12');
    const viewW = this.scale.width / this.cameras.main.zoom;
    const viewH = this.scale.height / this.cameras.main.zoom;
    const padX = Math.max(0, (viewW - roomW) / 2);
    const padY = Math.max(0, (viewH - roomH) / 2);
    this.cameras.main.setBounds(
      layout.originPxX - padX,
      layout.originPxY - padY,
      roomW + padX * 2,
      roomH + padY * 2
    );
    this.cameras.main.centerOn(layout.originPxX + roomW / 2, layout.originPxY + roomH / 2);
    this.showBanner(`${layout.title} — ${layout.subtitle}`);
    this.emitHud();
    const boss = this.enemies.find((e) => (e.kind === 'boss_guardian' || e.kind === 'dungeon_flame_boss') && e.hp > 0 && layout.enemies.some((d) => d.id === e.id));
    if (boss) this.startBossCutscene(boss, layout.title);
  }

  private exitInterior(): void {
    this.activeInterior = null;
    this.activeLayout = null;
    this.inDungeon = false;
    this.cleanupInteriorObjects();
    this.cameras.main.setBackgroundColor('#122417');
    this.cameras.main.setBounds(0, 0, MAP_COLS * TILE_SIZE, MAP_ROWS * TILE_SIZE);
    this.player.setPosition(this.savedOverworldPos.x, this.savedOverworldPos.y + 18);
    this.playerShadow?.setPosition(this.player.x, this.player.y + 2);
    this.showBanner(`Retornou para ${this.currentRegion}`);
    this.emitHud();
  }

  private getNearbyInteractPrompt(): string | null {
    for (const npc of this.npcs) {
      if (Math.hypot(npc.sprite.x - this.player.x, npc.sprite.y - this.player.y) < 58) {
        return `[F] Falar com ${npc.name}`;
      }
    }
    for (const inter of this.interactables) {
      if (Math.hypot(inter.sprite.x - this.player.x, inter.sprite.y - this.player.y) < 68) {
        if (
          (inter.kind === 'chest' ||
            inter.kind === 'fragment' ||
            inter.kind === 'mechanism' ||
            inter.kind === 'awakening_stone') &&
          inter.used
        ) {
          continue;
        }
        return `[F] ${inter.label}`;
      }
    }
    return null;
  }

  private updateAtmosphere(dt: number): void {
    const prevPhase = getTimePhase(this.dayCycleProgress);
    const step = advanceAtmosphereCycle(
      this.dayCycleProgress,
      this.dayCount,
      dt / DAY_CYCLE_DURATION_SECONDS
    );
    this.dayCycleProgress = step.cycleProgress;
    this.dayCount = step.dayCount;
    const nextPhase = getTimePhase(this.dayCycleProgress);

    const indoors = this.inDungeon || this.activeInterior !== null;
    const nextBloodMoon =
      !indoors && (this.forceBloodMoonQuery || isBloodMoonActive(this.dayCount, nextPhase));
    if (nextBloodMoon !== this.isBloodMoon) {
      this.isBloodMoon = nextBloodMoon;
      this.applyBloodMoonToEnemies(nextBloodMoon);
      if (nextBloodMoon) {
        this.showBanner(`🌕 LUA VERMELHA (Noite ${this.dayCount})! Inimigos Caveira despertam com muito mais loot!`);
      } else if (dt > 0) {
        this.showBanner(`O amanhecer dissipa a Lua Vermelha — Dia ${this.dayCount} em Eldoria.`);
      }
    } else if (dt > 0 && nextPhase !== prevPhase && !indoors) {
      if (nextPhase === 'Entardecer') {
        this.showBanner('O sol se põe sobre Eldoria...');
      } else if (nextPhase === 'Noite') {
        this.showBanner(`Noite ${this.dayCount} caiu — criaturas do Vazio ficam mais inquietas.`);
      } else if (nextPhase === 'Amanhecer') {
        this.showBanner(`Dia ${this.dayCount}: o amanhecer ilumina a Floresta de Eldoria.`);
      }
    }

    // Dynamic weather transitions outdoors
    if (!indoors && dt > 0) {
      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        const next = pickNextWeather(this.currentWeather, this.currentRegion, Math.random());
        this.currentWeather = next.weather;
        this.weatherTimer = next.durationSeconds;
        if (next.weather === 'Chuva') {
          this.showBanner(`Clima em Eldoria: Chuva começou em ${this.currentRegion}.`);
        } else if (next.weather === 'Tempestade') {
          this.showBanner('Clima em Eldoria: Tempestade se aproxima!');
        } else if (next.weather === 'Neve') {
          this.showBanner(`Clima em Eldoria: Flocos de neve caem sobre ${this.currentRegion}.`);
        } else if (next.weather === 'Brisa Mística') {
          this.showBanner('Clima em Eldoria: Brisa Mística do Éter envolve a região.');
        }
      }
    }
    soundEngine.syncWeatherAmbient(indoors ? 'Limpo' : this.currentWeather);

    const overlay = computeAtmosphereOverlay(
      this.dayCycleProgress,
      this.currentWeather,
      indoors,
      this.currentRegion,
      this.isBloodMoon
    );
    const weatherCfg = computeWeatherParticleConfig(
      this.dayCycleProgress,
      this.currentWeather,
      indoors,
      this.currentRegion
    );

    if (this.ambientOverlay) {
      this.ambientOverlay.setFillStyle(overlay.color, overlay.alpha);
    }

    if (this.playerLanternGlow && this.player) {
      this.playerLanternGlow.setPosition(this.player.x, this.player.y - 6);
      this.playerLanternGlow.setAlpha(overlay.playerLanternAlpha);
    }

    const streetLanternAlpha = indoors ? 0 : Math.min(0.52, 0.16 + overlay.playerLanternAlpha * 0.72);
    for (const lg of this.lanternGlows) {
      lg.setAlpha(streetLanternAlpha);
    }

    // Storm lightning flashes
    if (this.currentWeather === 'Tempestade' && !indoors) {
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningFlashAlpha = 0.42;
        this.lightningCooldown = 4.2 + Math.random() * 5.5;
      }
    }
    this.lightningFlashAlpha = Math.max(0, this.lightningFlashAlpha - dt * 2.2);
    if (this.lightningOverlay) {
      this.lightningOverlay.setFillStyle(0xe0f2fe, this.lightningFlashAlpha);
    }

    const viewW = this.scale.width;
    const viewH = this.scale.height;

    // 1. Drifting Fog & Mist Layers (synced with day-night factor & biome tint)
    for (let i = 0; i < this.fogBanks.length; i++) {
      const fg = this.fogBanks[i];
      if (i < weatherCfg.fog.layerCount && weatherCfg.fog.alpha > 0) {
        fg.phase += dt * 0.45;
        fg.x += (weatherCfg.fog.driftSpeed + fg.speed) * dt;
        if (fg.x > viewW + 260) fg.x = -260;
        fg.gfx
          .setPosition(fg.x, fg.y + Math.sin(fg.phase) * 14)
          .setTint(weatherCfg.fog.tint)
          .setAlpha(weatherCfg.fog.alpha * (0.65 + 0.35 * Math.sin(fg.phase * 0.7)));
      } else {
        fg.gfx.setAlpha(0);
      }
    }

    // 2. Layered Parallax Rain (Far Depth Layer + Near Crisp Foreground Layer + Ground Splashes)
    const farCount = Math.min(this.farRainDrops.length, weatherCfg.rain.farCount);
    for (let i = 0; i < this.farRainDrops.length; i++) {
      const drop = this.farRainDrops[i];
      if (i < farCount && weatherCfg.rain.farAlpha > 0) {
        drop.x -= drop.speed * weatherCfg.rain.windAngle * weatherCfg.rain.speedScale * dt;
        drop.y += drop.speed * weatherCfg.rain.speedScale * dt;
        if (drop.y > viewH + 80 || drop.x < -100) {
          drop.x = Math.random() * (viewW + 220) - 60;
          drop.y = -40 - Math.random() * 80;
        }
        drop.gfx
          .setRotation(weatherCfg.rain.windAngle)
          .setPosition(drop.x, drop.y)
          .setAlpha(weatherCfg.rain.farAlpha);
      } else {
        drop.gfx.setAlpha(0);
      }
    }

    const nearCount = Math.min(this.nearRainDrops.length, weatherCfg.rain.nearCount);
    for (let i = 0; i < this.nearRainDrops.length; i++) {
      const drop = this.nearRainDrops[i];
      if (i < nearCount && weatherCfg.rain.nearAlpha > 0) {
        drop.x -= drop.speed * weatherCfg.rain.windAngle * weatherCfg.rain.speedScale * dt;
        drop.y += drop.speed * weatherCfg.rain.speedScale * dt;
        if (drop.y > viewH + 100 || drop.x < -120) {
          drop.x = Math.random() * (viewW + 240) - 80;
          drop.y = -60 - Math.random() * 90;
        }
        drop.gfx
          .setRotation(weatherCfg.rain.windAngle)
          .setPosition(drop.x, drop.y)
          .setAlpha(weatherCfg.rain.nearAlpha);
      } else {
        drop.gfx.setAlpha(0);
      }
    }

    // Ground raindrop splash rings
    if (weatherCfg.rain.splashRate > 0) {
      this.rainSplashAccum += dt * weatherCfg.rain.splashRate * 26;
      while (this.rainSplashAccum >= 1) {
        this.rainSplashAccum -= 1;
        const slot = this.rainSplashes.find((s) => s.life <= 0);
        if (slot) {
          slot.life = slot.maxLife;
          slot.gfx.setPosition(Math.random() * viewW, 90 + Math.random() * (viewH - 130)).setScale(0.4);
        }
      }
    }
    for (const sp of this.rainSplashes) {
      if (sp.life > 0) {
        sp.life = Math.max(0, sp.life - dt);
        const prog = 1 - sp.life / sp.maxLife;
        sp.gfx.setScale(0.4 + prog * 1.1).setAlpha((1 - prog) * 0.55);
      } else {
        sp.gfx.setAlpha(0);
      }
    }

    // 3. Layered Frost Snowflakes (Far Background + Near Gently Swaying Foreground)
    const farSnowN = Math.min(this.farSnowFlakes.length, weatherCfg.snow.farCount);
    for (let i = 0; i < this.farSnowFlakes.length; i++) {
      const fl = this.farSnowFlakes[i];
      if (i < farSnowN && weatherCfg.snow.alpha > 0) {
        fl.phase += dt * 1.9;
        fl.x += Math.sin(fl.phase) * weatherCfg.snow.swayAmp * 0.5 * dt;
        fl.y += fl.speed * weatherCfg.snow.speedScale * dt;
        if (fl.y > viewH + 40) {
          fl.x = Math.random() * (viewW + 120) - 60;
          fl.y = -20 - Math.random() * 50;
        }
        fl.gfx.setPosition(fl.x, fl.y).setAlpha(weatherCfg.snow.alpha * 0.65);
      } else {
        fl.gfx.setAlpha(0);
      }
    }

    const nearSnowN = Math.min(this.nearSnowFlakes.length, weatherCfg.snow.nearCount);
    for (let i = 0; i < this.nearSnowFlakes.length; i++) {
      const fl = this.nearSnowFlakes[i];
      if (i < nearSnowN && weatherCfg.snow.alpha > 0) {
        fl.phase += dt * 2.4;
        fl.x += Math.cos(fl.phase) * weatherCfg.snow.swayAmp * dt;
        fl.y += fl.speed * weatherCfg.snow.speedScale * dt;
        if (fl.y > viewH + 40) {
          fl.x = Math.random() * (viewW + 120) - 60;
          fl.y = -20 - Math.random() * 50;
        }
        fl.gfx.setPosition(fl.x, fl.y).setAlpha(weatherCfg.snow.alpha);
      } else {
        fl.gfx.setAlpha(0);
      }
    }

    if (this.bgmStarted) {
      soundEngine.setBgmTheme(this.getDesiredBgmTheme());
    }
  }

  private createWorldAnimations(worldW: number, worldH: number): void {
    // 1. Animated Spots (Waterfall, Windmill Blades, Pulsing Magic Crystals, Flickering Torches/Windows/Campfire)
    for (let i = 0; i < this.worldData.animatedSpots.length; i++) {
      const spot = this.worldData.animatedSpots[i];
      const sx = spot.tx * TILE_SIZE + 16;
      const sy = spot.ty * TILE_SIZE + 16;

      if (spot.kind === 'waterfall') {
        const wf = this.add.sprite(sx, sy + 18, 'fx_waterfall', 0).setOrigin(0.5, 0.3).setScale(1.15).setDepth(4);
        wf.play('waterfall_flow');
        this.waterfallSprites.push(wf);
      } else if (spot.kind === 'windmill') {
        this.windmillBlades = this.add
          .image(sx, sy - 48, 'prop_windmill_blades')
          .setOrigin(0.5, 0.5)
          .setScale(0.95)
          .setDepth(sy + 14);
      } else if (spot.kind === 'crystal_glow') {
        const isCyan = spot.id.includes('nw_ruin');
        const cGlow = this.add
          .image(sx, sy - 10, 'fx_sun_glow')
          .setScale(0.9)
          .setTint(isCyan ? 0x38bdf8 : 0xd946ef)
          .setAlpha(0.32)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(3);
        this.tweens.add({
          targets: cGlow,
          alpha: { from: 0.18, to: 0.48 },
          scale: { from: 0.78, to: 1.05 },
          duration: 1400 + (i % 3) * 260,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      } else if (spot.kind === 'torch_glow' || spot.kind === 'campfire') {
        const fGlow = this.add
          .image(sx, sy - 8, 'fx_sun_glow')
          .setScale(spot.kind === 'campfire' ? 0.95 : 0.75)
          .setTint(spot.kind === 'campfire' ? 0xf97316 : 0xfbbf24)
          .setAlpha(0.24)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(3);
        this.flickerGlows.push({
          img: fGlow,
          baseAlpha: spot.kind === 'campfire' ? 0.34 : 0.22,
          phase: i * 1.1,
        });
      }
    }

    // 2. Water Shimmer Ripples scattered on Lake, Fountain Basin, River & Costa Esmeralda
    const waterSpots: Array<[number, number]> = [
      [9, 29], [12, 31], [16, 27], [10, 35], [17, 34], [14, 37], [19, 30],
      [48, 10], [49, 14], [31, 20], [31, 28], [31, 35], [31, 41],
      [64, 24], [64, 32], [64, 42], [38, 60], [45, 62], [55, 60],
      [78, 30], [78, 32], [23, 25], [23, 38], [52, 16],
      [152, 18], [156, 25], [151, 34], [157, 42], [153, 52], [158, 60],
    ];
    waterSpots.forEach(([wx, wy], i) => {
      const r = this.add
        .sprite(wx * TILE_SIZE + 16, wy * TILE_SIZE + 16, 'fx_water_ripple', 0)
        .setScale(0.78)
        .setDepth(1)
        .setAlpha(0.84);
      r.play('water_shimmer');
      r.anims.setProgress((i * 0.23) % 1);
      this.waterRippleSprites.push(r);
    });

    // 3. Animated Swaying Grass/Flower Tufts across Meadows, Village, Farms & Frontier
    const swaySpots: Array<[number, number]> = [
      [22, 23], [27, 29], [16, 21], [29, 16], [14, 43], [22, 50],
      [37, 24], [58, 35], [46, 58], [62, 62], [79, 58], [69, 36],
      [44, 29], [54, 29], [44, 34], [54, 34], [40, 26], [58, 26],
      [36, 33], [61, 30], [28, 25], [34, 40], [66, 28], [72, 42],
      [20, 34], [12, 26], [52, 42], [43, 44], [57, 45], [38, 52],
      [64, 52], [49, 24],
      [142, 22], [145, 36], [36, 108], [46, 112], [62, 108],
      [176, 142], [188, 148], [202, 144], [210, 150],
    ];
    swaySpots.forEach(([gx, gy], i) => {
      const gs = this.add
        .sprite(gx * TILE_SIZE + 16, gy * TILE_SIZE + 16, 'fx_grass_sway', 0)
        .setScale(0.88)
        .setDepth(gy * TILE_SIZE);
      gs.play('grass_sway');
      gs.anims.setProgress((i * 0.31) % 1);
      this.swayGrassSprites.push(gs);
    });

    // 4. Pooled Falling Leaves Drifting Gently with Wind
    for (let i = 0; i < 48; i++) {
      const lx = 140 + ((i * 293) % (worldW - 280));
      const ly = 120 + ((i * 197) % (worldH - 240));
      const isDark = lx > 67 * TILE_SIZE && ly < 50 * TILE_SIZE;
      const leaf = this.add
        .image(lx, ly, isDark ? 'fx_leaf_purple' : 'fx_leaf_green')
        .setScale(0.95)
        .setAlpha(0.75)
        .setDepth(9988);
      this.fallingLeaves.push({
        spr: leaf,
        vx: 14 + (i % 4) * 5,
        vy: 18 + (i % 3) * 6,
        minX: Math.max(80, lx - 220),
        maxX: Math.min(worldW - 80, lx + 220),
        minY: Math.max(80, ly - 180),
        maxY: Math.min(worldH - 80, ly + 180),
      });
    }

    // 5. Fluttering Pixel Butterflies around Valdora Plaza, Farms, Meadows, Bosque dos Cristais & Planícies de Galope
    const butterflySpots: Array<[number, number, number]> = [
      [46, 30, 0xfde047], [52, 32, 0xfb7185], [48, 34, 0x7dd3fc], [51, 28, 0xf472b6],
      [42, 31, 0xfde047], [56, 31, 0xfbbf24], [38, 26, 0x38bdf8], [58, 28, 0xfb7185],
      [28, 28, 0xfde047], [24, 34, 0x7dd3fc], [46, 54, 0xfde047], [54, 56, 0xfb7185],
      [62, 58, 0xfbbf24], [34, 42, 0xf472b6], [70, 32, 0xe879f9], [18, 28, 0x7dd3fc],
      [144, 24, 0x38bdf8], [146, 40, 0xfde047], [38, 108, 0xf472b6], [52, 111, 0xc084fc],
      [182, 146, 0xfde047], [194, 150, 0x4ade80], [206, 45, 0x38bdf8],
    ];
    butterflySpots.forEach(([bx, by, tint], i) => {
      const hx = bx * TILE_SIZE + 16;
      const hy = by * TILE_SIZE + 16;
      const bSpr = this.add
        .sprite(hx, hy, 'fx_butterfly', 0)
        .setScale(0.72)
        .setTint(tint)
        .setDepth(9989);
      bSpr.play('butterfly_flutter');
      bSpr.anims.setProgress((i * 0.19) % 1);
      this.butterflies.push({
        spr: bSpr,
        homeX: hx,
        homeY: hy,
        phase: i * 1.37,
        speed: 1.15 + (i % 4) * 0.22,
      });
    });

    // 6. Gentle Chimney Smoke Wisps rising from Valdora Cottages, Tavern, Cabin & Forge
    for (const p of this.worldData.props) {
      if (p.kind !== 'house' && p.kind !== 'tavern' && p.kind !== 'house_red' && p.kind !== 'fishing_cabin' && p.kind !== 'forge') {
        continue;
      }
      const px0 = p.tx * TILE_SIZE + 16;
      const py0 = p.ty * TILE_SIZE + 24;
      const offX = p.kind === 'tavern' ? 52 : p.kind === 'forge' ? 28 : 34;
      const offY = p.kind === 'tavern' ? -150 : p.kind === 'fishing_cabin' ? -102 : -124;
      for (let s = 0; s < 3; s++) {
        const maxLife = 2.6;
        const puff = this.add
          .image(px0 + offX, py0 + offY, 'fx_smoke_puff')
          .setScale(0.45)
          .setAlpha(0.35)
          .setDepth(py0 + 40);
        this.smokePuffs.push({
          spr: puff,
          originX: px0 + offX,
          originY: py0 + offY,
          life: s * (maxLife / 3),
          maxLife,
        });
      }
    }

    // 7. Sparkling Fountain Water & Mana Droplets around Central Angel Fountain
    const fCx = 49 * TILE_SIZE + 16;
    const fCy = 31 * TILE_SIZE - 4;
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const rad = 18 + (i % 3) * 14;
      const sp = this.add
        .image(fCx + Math.cos(ang) * rad, fCy + Math.sin(ang) * rad * 0.55, 'fx_firefly')
        .setScale(0.65)
        .setTint(i % 2 === 0 ? 0xe0f2fe : 0x38bdf8)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(9987);
      this.fountainSparkles.push({
        spr: sp,
        cx: fCx,
        cy: fCy,
        angle: ang,
        radius: rad,
        phase: i * 0.85,
      });
    }

    // 8. Ambient Wandering Villagers, Farmer, Cows & Chickens (with night lanterns & rain umbrellas)
    const actorTexMap: Record<string, { tex: string; anim: string; scale: number }> = {
      villager_a: { tex: 'npc_villager_a', anim: 'npc_villager_a_walk', scale: 0.66 },
      villager_b: { tex: 'npc_villager_b', anim: 'npc_villager_b_walk', scale: 0.66 },
      farmer: { tex: 'npc_farmer', anim: 'npc_farmer_walk', scale: 0.66 },
      cow: { tex: 'mob_cow', anim: 'cow_walk', scale: 0.72 },
      chicken: { tex: 'mob_chicken', anim: 'chicken_walk', scale: 0.78 },
    };
    for (let i = 0; i < this.worldData.ambientActors.length; i++) {
      const a = this.worldData.ambientActors[i];
      const meta = actorTexMap[a.kind];
      const hx = a.tx * TILE_SIZE + 16;
      const hy = a.ty * TILE_SIZE + 16;
      const spr = this.add.sprite(hx, hy, meta.tex, 0).setOrigin(0.5, 0.8).setScale(meta.scale).setDepth(hy);
      this.registerUprightSprite(spr, meta.scale);
      spr.play(meta.anim);
      const isHuman = a.kind === 'villager_a' || a.kind === 'villager_b' || a.kind === 'farmer';
      const lanternGlow = isHuman
        ? this.add
            .image(hx + 9, hy - 12, 'fx_sun_glow')
            .setScale(0.52)
            .setTint(0xfbbf24)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setAlpha(0)
            .setVisible(false)
            .setDepth(3)
        : undefined;
      const lanternImg = isHuman
        ? this.add
            .image(hx + 9, hy - 11, 'fx_held_lantern')
            .setScale(0.75)
            .setVisible(false)
            .setDepth(hy + 2)
        : undefined;
      const umbrellaImg = isHuman
        ? this.add
            .image(hx, hy - 29, 'fx_pixel_umbrella')
            .setScale(0.84)
            .setVisible(false)
            .setDepth(hy + 4)
        : undefined;

      this.ambientActors.push({
        kind: a.kind,
        index: i,
        sprite: spr,
        homeX: hx,
        homeY: hy,
        patrolRadius: a.patrolRadiusPx,
        vx: i % 2 === 0 ? 18 : -18,
        vy: 6,
        timer: 1.5 + (i % 3) * 0.9,
        lanternImg,
        lanternGlow,
        umbrellaImg,
      });
    }
  }

  private updateEnvironmentAnimations(dt: number): void {
    if (this.windmillBlades) {
      this.windmillBlades.rotation += dt * 0.9;
    }

    const nightBoost = this.ambientOverlay ? Math.min(0.3, this.ambientOverlay.fillAlpha * 0.55) : 0;
    for (const fg of this.flickerGlows) {
      fg.phase += dt * 6.5;
      fg.img.setAlpha(fg.baseAlpha + nightBoost + Math.sin(fg.phase) * 0.055);
    }

    for (const lf of this.fallingLeaves) {
      lf.spr.x += lf.vx * dt;
      lf.spr.y += lf.vy * dt;
      lf.spr.rotation += dt * 1.4;
      if (lf.spr.y > lf.maxY || lf.spr.x > lf.maxX) {
        lf.spr.x = lf.minX + Math.random() * 80;
        lf.spr.y = lf.minY;
      }
    }

    for (const b of this.butterflies) {
      const prevX = b.spr.x;
      b.phase += dt * b.speed;
      b.spr.x = b.homeX + Math.sin(b.phase) * 28 + Math.cos(b.phase * 0.5) * 10;
      b.spr.y = b.homeY + Math.sin(b.phase * 1.8) * 14 - Math.abs(Math.cos(b.phase * 2.2)) * 5;
      b.spr.setFlipX(b.spr.x < prevX);
    }

    for (const sm of this.smokePuffs) {
      sm.life += dt;
      if (sm.life >= sm.maxLife) sm.life = 0;
      const t = sm.life / sm.maxLife;
      sm.spr.x = sm.originX + t * 18 + Math.sin(t * Math.PI * 2) * 3;
      sm.spr.y = sm.originY - t * 34;
      sm.spr.setScale(0.42 + t * 0.72);
      sm.spr.setAlpha((1 - t) * 0.45);
    }

    for (const sp of this.fountainSparkles) {
      sp.phase += dt * 2.1;
      sp.angle += dt * 0.7;
      const lift = ((sp.phase * 10) % 24);
      sp.spr.x = sp.cx + Math.cos(sp.angle) * sp.radius;
      sp.spr.y = sp.cy + Math.sin(sp.angle) * (sp.radius * 0.5) - lift;
      sp.spr.setAlpha(0.25 + 0.65 * Math.sin((lift / 24) * Math.PI));
    }
  }

  private updateNpcRoutines(dt: number): void {
    if (this.inDungeon || this.activeInterior) return;
    const phase = getTimePhase(this.dayCycleProgress);
    const weather = this.currentWeather;
    const bobWave = Math.sin(this.time.now * 0.005) * 3.2;

    for (const npc of this.npcs) {
      const plan = resolveNpcRoutine(npc.id, phase, weather);
      if (npc.scheduleKey !== plan.scheduleKey) {
        npc.scheduleKey = plan.scheduleKey;
        npc.waypointIdx = 0;
        npc.waitTimer = 0;
      }
      const wps = plan.waypoints;
      const wpIdx = (npc.waypointIdx ?? 0) % wps.length;
      const wp = wps[wpIdx];
      const targetX = wp.tx * TILE_SIZE + 16;
      const targetY = wp.ty * TILE_SIZE + 16;
      const dx = targetX - npc.sprite.x;
      const dy = targetY - npc.sprite.y;
      const dist = Math.hypot(dx, dy);

      const distToPlayer = Math.hypot(this.player.x - npc.sprite.x, this.player.y - npc.sprite.y);
      if (distToPlayer < 62) {
        // Politely turn toward Deoor when nearby
        npc.isMoving = false;
        npc.facingRad = resolveRigFacingYaw(this.player.x - npc.sprite.x, this.player.y - npc.sprite.y);
        npc.sprite.setFlipX(this.player.x < npc.sprite.x);
        const idleAnim = `${npc.texKey}_idle`;
        if (npc.sprite.anims.currentAnim?.key !== idleAnim) npc.sprite.play(idleAnim, true);
      } else if (dist > 6) {
        const moveSpd = Math.min(dist / Math.max(dt, 0.001), 42);
        const mx = (dx / dist) * moveSpd * dt;
        const my = (dy / dist) * moveSpd * dt;
        const prevX = npc.sprite.x;
        const prevY = npc.sprite.y;
        this.moveEntityWithCollision(npc.sprite, mx, my, 8);
        const movedDist = Math.hypot(npc.sprite.x - prevX, npc.sprite.y - prevY);
        npc.isMoving = movedDist > 0.02;
        npc.facingRad = resolveRigFacingYaw(dx, dy);
        const walkAnim = `${npc.texKey}_walk`;
        if (npc.sprite.anims.currentAnim?.key !== walkAnim) {
          npc.sprite.play(walkAnim, true);
        }
        if (Math.abs(dx) > 1.5) npc.sprite.setFlipX(dx < 0);
        if (movedDist < 0.015) {
          // Skip obstructed leg smoothly
          npc.waitTimer = (npc.waitTimer ?? 0) + dt;
          if (npc.waitTimer > 1.6) {
            npc.waypointIdx = (wpIdx + 1) % wps.length;
            npc.waitTimer = 0;
          }
        }
      } else {
        npc.isMoving = false;
        npc.facingRad = resolveRigFacingYaw(wp.faceDx ?? 0, wp.faceDy ?? 1);
        if (wp.faceDx !== undefined && Math.abs(wp.faceDx) > 0.1) {
          npc.sprite.setFlipX(wp.faceDx < 0);
        }
        const idleAnim = `${npc.texKey}_idle`;
        if (npc.sprite.anims.currentAnim?.key !== idleAnim) {
          npc.sprite.play(idleAnim, true);
        }
        npc.waitTimer = (npc.waitTimer ?? 0) + dt;
        if (npc.waitTimer >= wp.waitSec) {
          npc.waitTimer = 0;
          npc.waypointIdx = (wpIdx + 1) % wps.length;
        }
      }

      const activeTaskLabel = wp.task || plan.statusLabel;
      const displayStatus = wp.statusLabel || plan.statusLabel;
      npc.currentTask = activeTaskLabel;
      npc.sprite.setDepth(npc.sprite.y);
      npc.marker.setPosition(npc.sprite.x, npc.sprite.y - 49);
      npc.statusLabel = displayStatus;
      npc.routineBadge.setPosition(npc.sprite.x, npc.sprite.y - 62).setText(displayStatus);
      if (npc.qMark) {
        const npcQuests = this.progress.quests.filter((q) => q.giver === npc.id);
        const readyQuest = npcQuests.some((q) => isQuestReadyToTurnIn(q));
        const availQuest = npcQuests.some((q) => q.status === 'available');
        npc.qMark
          .setVisible(readyQuest || availQuest)
          .setText(readyQuest ? '?' : '!')
          .setColor(readyQuest ? '#4ade80' : '#facc15')
          .setPosition(npc.sprite.x, npc.sprite.y - 76 + bobWave);
      }

      const handX = npc.sprite.x + (npc.sprite.flipX ? -12 : 12);
      const handY = npc.sprite.y - 13;
      npc.lanternImg.setVisible(plan.carryLantern).setPosition(handX, handY).setDepth(npc.sprite.y + 2);
      npc.lanternGlow
        .setVisible(plan.carryLantern)
        .setPosition(handX, handY - 2)
        .setAlpha(plan.carryLantern ? 0.34 + 0.08 * Math.sin(this.time.now * 0.007) : 0);
      npc.umbrellaImg
        .setVisible(plan.carryUmbrella)
        .setPosition(npc.sprite.x + (npc.sprite.flipX ? 2 : -2), npc.sprite.y - 38)
        .setDepth(npc.sprite.y + 4);
    }
  }

  private updateAmbientActors(dt: number): void {
    if (this.inDungeon || this.activeInterior) return;
    const phase = getTimePhase(this.dayCycleProgress);
    const weather = this.currentWeather;
    const flicker = 0.28 + 0.07 * Math.sin(this.time.now * 0.008);

    for (const a of this.ambientActors) {
      const rt = resolveAmbientRoutine(a.kind, a.index, phase, weather);
      const wps = resolveAmbientRoutineWaypoints(
        a.kind,
        a.index,
        a.homeX,
        a.homeY,
        a.patrolRadius ?? 58,
        phase,
        weather
      );
      const scheduleKey = `${a.kind}_${phase}_${weather}`;
      if (a.scheduleKey !== scheduleKey) {
        a.scheduleKey = scheduleKey;
        a.waypointIdx = 0;
        a.waitTimer = 0;
      }
      const wpIdx = (a.waypointIdx ?? 0) % wps.length;
      const wp = wps[wpIdx];
      const targetX = wp.x;
      const targetY = wp.y;
      const dx = targetX - a.sprite.x;
      const dy = targetY - a.sprite.y;
      const dist = Math.hypot(dx, dy);

      let vx = 0;
      let vy = 0;
      if (dist > 6) {
        const spd = (a.kind === 'cow' ? 16 : a.kind === 'chicken' ? 22 : 26) * rt.speedMult;
        vx = (dx / dist) * spd;
        vy = (dy / dist) * spd;
        const prevX = a.sprite.x;
        const prevY = a.sprite.y;
        this.moveEntityWithCollision(a.sprite, vx * dt, vy * dt, 8);
        const moved = Math.hypot(a.sprite.x - prevX, a.sprite.y - prevY);
        if (moved < 0.015) {
          a.waitTimer = (a.waitTimer ?? 0) + dt;
          if (a.waitTimer > 1.4) {
            a.waypointIdx = (wpIdx + 1) % wps.length;
            a.waitTimer = 0;
          }
        }
        a.facingRad = resolveRigFacingYaw(vx, vy);
        a.sprite.setFlipX(vx < 0);
      } else {
        a.waitTimer = (a.waitTimer ?? 0) + dt;
        a.facingRad = resolveRigFacingYaw(wp.faceDx, wp.faceDy);
        if (wp.faceDx !== 0) a.sprite.setFlipX(wp.faceDx < 0);
        if (a.waitTimer >= wp.waitSec) {
          a.waitTimer = 0;
          a.waypointIdx = (wpIdx + 1) % wps.length;
        }
      }
      a.vx = vx;
      a.vy = vy;
      a.sprite.setDepth(a.sprite.y);

      if (a.lanternImg && a.lanternGlow && a.umbrellaImg) {
        const handX = a.sprite.x + (a.sprite.flipX ? -10 : 10);
        const handY = a.sprite.y - 11;
        a.lanternImg.setVisible(rt.carryLantern).setPosition(handX, handY).setDepth(a.sprite.y + 2);
        a.lanternGlow
          .setVisible(rt.carryLantern)
          .setPosition(handX, handY - 2)
          .setAlpha(rt.carryLantern ? flicker : 0);
        a.umbrellaImg
          .setVisible(rt.carryUmbrella)
          .setPosition(a.sprite.x + (a.sprite.flipX ? 2 : -2), a.sprite.y - 34)
          .setDepth(a.sprite.y + 4);
      }
    }
  }

  private updateFireflies(dt: number): void {
    const overlay = computeAtmosphereOverlay(
      this.dayCycleProgress,
      this.currentWeather,
      this.inDungeon || this.activeInterior !== null,
      this.currentRegion
    );
    const mysticBoost = this.currentWeather === 'Brisa Mística' ? 0.35 : 0;
    const boost = Math.min(1, overlay.fireflyBoost + mysticBoost);
    for (const f of this.fireflies) {
      f.phase += dt * 1.6;
      f.spr.x = f.baseX + Math.sin(f.phase) * 14;
      f.spr.y = f.baseY + Math.cos(f.phase * 0.8) * 10;
      f.spr.alpha = (0.24 + 0.65 * boost) * (0.45 + 0.55 * Math.abs(Math.sin(f.phase)));
    }
  }

  private drawSlashArc(
    x: number,
    y: number,
    angle: number,
    radius: number,
    color: number,
    flip: boolean,
    secondaryColor = 0xffffff,
    thicknessScale = 1.0
  ): void {
    const gfx = this.add.graphics().setDepth(9950);
    const start = angle - (flip ? -1.12 : 1.12);
    const end = angle + (flip ? -1.12 : 1.12);
    const aMin = Math.min(start, end);
    const aMax = Math.max(start, end);
    // Multi-layer anime crescent slash glow + tapered tip & crisp pixel sparks
    gfx.lineStyle(12 * thicknessScale, color, 0.34);
    gfx.beginPath();
    gfx.arc(x, y, radius * 0.74, aMin, aMax, false);
    gfx.strokePath();

    gfx.lineStyle(5.5 * thicknessScale, color, 0.94);
    gfx.beginPath();
    gfx.arc(x, y, radius * 0.75, aMin, aMax, false);
    gfx.strokePath();

    gfx.lineStyle(2.4 * thicknessScale, secondaryColor, 0.98);
    gfx.beginPath();
    gfx.arc(x, y, radius * 0.79, aMin + 0.08, aMax - 0.08, false);
    gfx.strokePath();

    // Crisp pixel spark diamonds along arc sweep
    for (let s = 0; s < 4; s++) {
      const sa = aMin + ((aMax - aMin) * (s + 0.5)) / 4;
      const sx = x + Math.cos(sa) * radius * 0.84;
      const sy = y + Math.sin(sa) * radius * 0.84;
      const spark = this.add.rectangle(sx, sy, 3.5, 3.5, s % 2 === 0 ? secondaryColor : color).setDepth(9955);
      this.tweens.add({
        targets: spark,
        x: sx + Math.cos(sa) * 14,
        y: sy + Math.sin(sa) * 14,
        alpha: 0,
        scale: 0.3,
        duration: 185,
        onComplete: () => spark.destroy(),
      });
    }

    this.tweens.add({
      targets: gfx,
      alpha: 0,
      scale: 1.22,
      duration: 175,
      onComplete: () => gfx.destroy(),
    });
  }

  private spawnWeaponAttackTrail(
    category: WeaponCategory,
    angle: number,
    range: number,
    step: number,
    isHeavy: boolean
  ): void {
    const profile = getWeaponTrailProfile(category);
    const isDirectional =
      profile.style === 'dragon_thrust' ||
      profile.style === 'arcane_ribbon' ||
      profile.style === 'runic_spiral' ||
      profile.style === 'wind_arrow_wake';
    const anchorDist = isDirectional ? 12 : 4;
    const ox = this.player.x + Math.cos(angle) * anchorDist;
    const oy = this.player.y - 10 + Math.sin(angle) * anchorDist;
    const duration = profile.durationSec * (isHeavy ? 1.25 : 1.0);
    const scaledRange = Math.max(44, range * (isDirectional ? 1.05 : 0.86) * (isHeavy ? 1.18 : 1.0));
    const flip = step % 2 === 1;

    let slot = this.activeWeaponTrails.find((t) => !t.active);
    if (!slot) {
      if (this.activeWeaponTrails.length < 12) {
        slot = {
          active: false,
          profile,
          x: ox,
          y: oy,
          angle,
          range: scaledRange,
          step,
          isHeavy,
          elapsed: 0,
          duration,
          flip,
        };
        this.activeWeaponTrails.push(slot);
      } else {
        slot = this.activeWeaponTrails[0];
      }
    }

    slot.active = true;
    slot.profile = profile;
    slot.x = ox;
    slot.y = oy;
    slot.angle = angle;
    slot.range = scaledRange;
    slot.step = step;
    slot.isHeavy = isHeavy;
    slot.elapsed = 0;
    slot.duration = duration;
    slot.flip = flip;
  }

  private updateWeaponTrails(dt: number): void {
    const gfx = this.weaponTrailGfx;
    if (!gfx) return;
    gfx.clear();

    // 1. Render projectile wake trails (Arco wind streaks, Cajado/Grimório arcane ribbons, Lança spear comet)
    for (const p of this.projectiles) {
      if (!p.fromPlayer || !p.category) continue;
      const spd = Math.hypot(p.vx, p.vy);
      if (spd < 10) continue;
      const dx = p.vx / spd;
      const dy = p.vy / spd;
      const nx = -dy;
      const ny = dx;
      const px = p.sprite.x;
      const py = p.sprite.y;

      if (p.category === 'Arco') {
        // Sleek emerald-white wind-arrow wake
        gfx.lineStyle(2.4, 0x4ade80, 0.72);
        gfx.lineBetween(px, py, px - dx * 28, py - dy * 28);
        gfx.lineStyle(1.4, 0xffffff, 0.9);
        gfx.lineBetween(px, py, px - dx * 18, py - dy * 18);
        gfx.lineStyle(1.1, 0xbbf7d0, 0.52);
        gfx.lineBetween(px + nx * 4, py + ny * 4, px - dx * 22 + nx * 6.5, py - dy * 22 + ny * 6.5);
        gfx.lineBetween(px - nx * 4, py - ny * 4, px - dx * 22 - nx * 6.5, py - dy * 22 - ny * 6.5);
      } else if (p.category === 'Cajado Arcano' || p.category === 'Grimório') {
        const ribbonCol = p.category === 'Grimório' ? 0xfacc15 : 0xc084fc;
        gfx.lineStyle(2.6, p.color, 0.68);
        gfx.beginPath();
        for (let k = 0; k <= 5; k++) {
          const back = k * 5.2;
          const wave = Math.sin(p.life * 28 + k * 1.1) * 4.5;
          const wx = px - dx * back + nx * wave;
          const wy = py - dy * back + ny * wave;
          if (k === 0) gfx.moveTo(wx, wy);
          else gfx.lineTo(wx, wy);
        }
        gfx.strokePath();
        gfx.lineStyle(1.6, ribbonCol, 0.78);
        gfx.beginPath();
        for (let k = 0; k <= 5; k++) {
          const back = k * 5.2;
          const wave = -Math.sin(p.life * 28 + k * 1.1) * 4.5;
          const wx = px - dx * back + nx * wave;
          const wy = py - dy * back + ny * wave;
          if (k === 0) gfx.moveTo(wx, wy);
          else gfx.lineTo(wx, wy);
        }
        gfx.strokePath();
      } else if (p.category === 'Lança') {
        gfx.lineStyle(3.2, 0xef4444, 0.75);
        gfx.lineBetween(px, py, px - dx * 32, py - dy * 32);
        gfx.lineStyle(1.5, 0xfacc15, 0.9);
        gfx.lineBetween(px, py, px - dx * 20, py - dy * 20);
      } else {
        gfx.lineStyle(2.2, p.color, 0.65);
        gfx.lineBetween(px, py, px - dx * 20, py - dy * 20);
      }
    }

    // 2. Render active weapon swing / thrust / cast trails
    for (const trail of this.activeWeaponTrails) {
      if (!trail.active) continue;
      trail.elapsed += dt;
      const progress = Math.min(1, trail.elapsed / Math.max(0.05, trail.duration));
      const fade = Math.max(0, 1 - Math.pow(progress, 1.65));
      const prof = trail.profile;

      if (prof.style === 'razor_iaido') {
        // Katana: razor-thin curved iaido crescent + high-velocity speed streaks
        const poly = computeArcSmearPolygon(
          trail.x,
          trail.y,
          trail.angle,
          trail.range,
          prof.sweepSpanRad,
          prof.innerRadiusRatio,
          prof.outerRadiusRatio,
          progress,
          trail.flip,
          14
        );
        if (poly.length >= 4) {
          gfx.fillStyle(prof.secondaryColor, 0.34 * fade);
          this.fillPoly2D(gfx, poly);
          gfx.lineStyle(2.6, prof.primaryColor, 0.92 * fade);
          this.strokePath2D(gfx, poly, false, Math.ceil(poly.length / 2));
          gfx.lineStyle(1.3, prof.coreColor, 0.98 * fade);
          this.strokePath2D(gfx, poly, false, Math.ceil(poly.length / 2));
        }
        // Tangential iai speed streaks emphasizing whip-fast blade speed
        const sweepDir = trail.flip ? -1 : 1;
        const leadAngle = trail.angle + sweepDir * prof.sweepSpanRad * (progress - 0.35);
        for (let s = 0; s < prof.streakCount; s++) {
          const sa = leadAngle - sweepDir * s * 0.19;
          const r = trail.range * (0.8 + (s % 3) * 0.11);
          const sx = trail.x + Math.cos(sa) * r;
          const sy = trail.y + Math.sin(sa) * r;
          const tx = -Math.sin(sa) * sweepDir;
          const ty = Math.cos(sa) * sweepDir;
          gfx.lineStyle(1.6, s % 2 === 0 ? prof.coreColor : prof.secondaryColor, 0.85 * fade);
          gfx.lineBetween(sx - tx * 18, sy - ty * 18, sx + tx * 8, sy + ty * 8);
        }
      } else if (prof.style === 'titan_cleave') {
        // Espadão: broad heavy claymore smear wedge + dark outline + glowing edge & sparks
        const poly = computeArcSmearPolygon(
          trail.x,
          trail.y,
          trail.angle,
          trail.range,
          prof.sweepSpanRad,
          prof.innerRadiusRatio,
          prof.outerRadiusRatio,
          progress,
          trail.flip,
          14
        );
        if (poly.length >= 4) {
          gfx.fillStyle(prof.primaryColor, 0.42 * fade);
          this.fillPoly2D(gfx, poly);
          gfx.lineStyle(2.2, 0x451a03, 0.72 * fade);
          this.strokePath2D(gfx, poly, true);
          gfx.lineStyle(3.2, prof.secondaryColor, 0.92 * fade);
          this.strokePath2D(gfx, poly, false, Math.ceil(poly.length / 2));
        }
        // Heavy ember trail along swing perimeter
        for (let s = 0; s < prof.streakCount; s++) {
          const a = trail.angle - prof.sweepSpanRad * 0.45 + (prof.sweepSpanRad * s) / Math.max(1, prof.streakCount - 1);
          const er = trail.range * (0.72 + (s % 2) * 0.25 + progress * 0.14);
          const ex = trail.x + Math.cos(a) * er;
          const ey = trail.y + Math.sin(a) * er;
          gfx.fillStyle(s % 2 === 0 ? prof.primaryColor : prof.coreColor, 0.88 * fade);
          gfx.fillRect(ex - 2, ey - 2, 4, 4);
        }
      } else if (prof.style === 'dragon_thrust') {
        // Lança: elongated piercing spearhead silhouette cone + aerodynamic slipstream chevrons
        const { cone, chevrons, tip } = computeSpearThrustGeometry(
          trail.x,
          trail.y,
          trail.angle,
          trail.range,
          progress,
          3
        );
        gfx.fillStyle(prof.primaryColor, 0.46 * fade);
        this.fillPoly2D(gfx, cone);
        gfx.lineStyle(2.0, prof.secondaryColor, 0.95 * fade);
        this.strokePath2D(gfx, cone, true);
        gfx.lineStyle(2.2, prof.coreColor, 0.95 * fade);
        gfx.lineBetween(trail.x, trail.y, tip.x, tip.y);

        for (const ch of chevrons) {
          gfx.lineStyle(2.2, prof.secondaryColor, 0.88 * fade);
          this.strokePath2D(gfx, ch, false);
        }
      } else if (prof.style === 'arcane_ribbon' || prof.style === 'runic_spiral') {
        // Cajado Arcano & Grimório: intertwined celestial helix ribbons + starlight motes
        const { strandA, strandB } = computeStaffArcaneRibbon(
          trail.x,
          trail.y,
          trail.angle,
          trail.range,
          progress,
          10
        );
        gfx.lineStyle(4.5, prof.primaryColor, 0.35 * fade);
        this.strokePath2D(gfx, strandA, false);
        gfx.lineStyle(2.0, prof.coreColor, 0.95 * fade);
        this.strokePath2D(gfx, strandA, false);

        gfx.lineStyle(3.2, prof.secondaryColor, 0.72 * fade);
        this.strokePath2D(gfx, strandB, false);

        // Starlight diamonds along ribbon nodes
        for (let k = 1; k < strandA.length; k += 2) {
          const pt = strandA[k];
          gfx.fillStyle(prof.coreColor, 0.9 * fade);
          gfx.fillRect(pt.x - 1.5, pt.y - 1.5, 3, 3);
        }
        if (prof.style === 'runic_spiral') {
          gfx.lineStyle(1.6, prof.secondaryColor, 0.7 * fade);
          gfx.strokeCircle(trail.x, trail.y, 12 + progress * 14);
        }
      } else if (prof.style === 'wind_arrow_wake') {
        // Arco: snapping recurve bowstring curve + emerald wind-shear lines
        const { bowStringCurve, windShearLines } = computeBowReleaseWake(
          trail.x,
          trail.y,
          trail.angle,
          trail.range,
          progress,
          trail.step
        );
        gfx.lineStyle(2.6, prof.primaryColor, 0.85 * fade);
        this.strokePath2D(gfx, bowStringCurve, false);
        gfx.lineStyle(1.4, prof.coreColor, 0.95 * fade);
        this.strokePath2D(gfx, bowStringCurve, false);

        for (let w = 0; w < windShearLines.length; w++) {
          const seg = windShearLines[w];
          gfx.lineStyle(1.8, w % 2 === 0 ? prof.primaryColor : prof.secondaryColor, 0.85 * fade);
          gfx.lineBetween(seg.start.x, seg.start.y, seg.end.x, seg.end.y);
        }
      } else {
        // Twin blades, Magic Blades, Sword & Shield, Spirit Arms
        const poly = computeArcSmearPolygon(
          trail.x,
          trail.y,
          trail.angle,
          trail.range,
          prof.sweepSpanRad,
          prof.innerRadiusRatio,
          prof.outerRadiusRatio,
          progress,
          trail.flip,
          12
        );
        if (poly.length >= 4) {
          gfx.fillStyle(prof.primaryColor, 0.36 * fade);
          this.fillPoly2D(gfx, poly);
          gfx.lineStyle(2.2, prof.secondaryColor, 0.92 * fade);
          this.strokePath2D(gfx, poly, false, Math.ceil(poly.length / 2));
        }
        if (prof.style === 'twin_cross' || prof.style === 'seraph_feathers') {
          const poly2 = computeArcSmearPolygon(
            trail.x,
            trail.y,
            trail.angle,
            trail.range * 0.88,
            prof.sweepSpanRad * 0.88,
            prof.innerRadiusRatio,
            prof.outerRadiusRatio,
            progress,
            !trail.flip,
            10
          );
          if (poly2.length >= 4) {
            gfx.fillStyle(prof.secondaryColor, 0.28 * fade);
            this.fillPoly2D(gfx, poly2);
          }
        }
      }

      if (progress >= 1) {
        trail.active = false;
      }
    }
  }

  private fillPoly2D(gfx: Phaser.GameObjects.Graphics, pts: Point2D[]): void {
    if (pts.length < 3) return;
    gfx.beginPath();
    gfx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      gfx.lineTo(pts[i].x, pts[i].y);
    }
    gfx.closePath();
    gfx.fillPath();
  }

  private strokePath2D(
    gfx: Phaser.GameObjects.Graphics,
    pts: Point2D[],
    closed: boolean,
    limit?: number
  ): void {
    const len = limit !== undefined ? Math.min(limit, pts.length) : pts.length;
    if (len < 2) return;
    gfx.beginPath();
    gfx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < len; i++) {
      gfx.lineTo(pts[i].x, pts[i].y);
    }
    if (closed) gfx.closePath();
    gfx.strokePath();
  }

  private spawnStatusParticle(kind: StatusEffectKind, tx: number, ty: number, burst = false): void {
    if (this.statusParticles.length === 0) return;
    const slot = this.statusParticles[this.statusParticleCursor];
    this.statusParticleCursor = (this.statusParticleCursor + 1) % this.statusParticles.length;

    slot.active = true;
    slot.kind = kind;
    slot.seed = Math.random() * Math.PI * 2;
    slot.x = tx + (Math.random() - 0.5) * (burst ? 20 : 18);
    slot.y = ty + (Math.random() - 0.5) * (burst ? 16 : 14);

    if (kind === 'burn') {
      slot.vx = (Math.random() - 0.5) * (burst ? 52 : 22);
      slot.vy = -(burst ? 38 + Math.random() * 34 : 24 + Math.random() * 20);
      slot.maxLife = burst ? 0.42 : 0.52;
      slot.size = burst ? 3.2 : 2.5;
    } else if (kind === 'freeze') {
      const ang = Math.random() * Math.PI * 2;
      const spd = burst ? 36 + Math.random() * 28 : 10 + Math.random() * 14;
      slot.vx = Math.cos(ang) * spd;
      slot.vy = Math.sin(ang) * spd * 0.65 + (burst ? -8 : 10);
      slot.maxLife = burst ? 0.48 : 0.62;
      slot.size = burst ? 3.6 : 2.8;
    } else {
      const ang = Math.random() * Math.PI * 2;
      const spd = burst ? 65 + Math.random() * 45 : 34 + Math.random() * 26;
      slot.vx = Math.cos(ang) * spd;
      slot.vy = Math.sin(ang) * spd;
      slot.maxLife = burst ? 0.24 : 0.22;
      slot.size = burst ? 3.2 : 2.4;
    }
    slot.life = slot.maxLife;
  }

  private emitStatusBurstParticles(kind: StatusEffectKind, tx: number, ty: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.spawnStatusParticle(kind, tx, ty, true);
    }
  }

  private renderStatusEffectsVisuals(dt: number): void {
    const gfx = this.statusParticleGfx;
    if (!gfx) return;
    gfx.clear();

    const nowSec = this.time.now * 0.001;

    // 1. Target-anchored elemental silhouettes (ember glow, frost aura crystals, crackling lightning arcs)
    for (const e of this.enemies) {
      if (e.state === 'dead' || e.statusEffects.length === 0) continue;
      const ex = e.sprite.x;
      const ey = e.sprite.y - 12;

      for (const eff of e.statusEffects) {
        const spec = STATUS_EFFECT_SPECS[eff.kind];
        if (eff.kind === 'burn') {
          gfx.lineStyle(1.6, spec.primaryColor, 0.58);
          gfx.strokeCircle(ex, ey + 10, 14 + Math.sin(nowSec * 12) * 1.5);
          gfx.fillStyle(spec.secondaryColor, 0.8);
          const fX = ex + Math.sin(nowSec * 9) * 8;
          const fY = ey - 10 - ((nowSec * 18) % 10);
          gfx.fillRect(fX - 1.5, fY - 1.5, 3, 3);
        } else if (eff.kind === 'freeze') {
          gfx.lineStyle(1.8, spec.primaryColor, 0.72);
          gfx.strokeCircle(ex, ey + 10, 15);
          // 3 orbiting icy diamond shards
          for (let c = 0; c < 3; c++) {
            const a = nowSec * 2.2 + (c * Math.PI * 2) / 3;
            const cx = ex + Math.cos(a) * 15;
            const cy = ey + Math.sin(a) * 7;
            gfx.fillStyle(spec.secondaryColor, 0.92);
            gfx.fillTriangle(cx, cy - 4, cx + 3, cy, cx, cy + 4);
            gfx.fillTriangle(cx, cy - 4, cx - 3, cy, cx, cy + 4);
          }
        } else if (eff.kind === 'shock') {
          // Crackling zigzag electric arc across target body
          const phase = Math.floor(nowSec * 18);
          const x1 = ex - 12 + ((phase * 7) % 6);
          const y1 = ey - 14;
          const xm = ex + (((phase * 13) % 12) - 6);
          const ym = ey - 2;
          const x2 = ex + 11 - ((phase * 5) % 6);
          const y2 = ey + 11;
          gfx.lineStyle(2.2, spec.primaryColor, 0.9);
          gfx.beginPath();
          gfx.moveTo(x1, y1);
          gfx.lineTo(xm, ym);
          gfx.lineTo(x2, y2);
          gfx.strokePath();
          gfx.lineStyle(1.1, 0xffffff, 0.95);
          gfx.lineBetween(x1, y1, xm, ym);
        }
      }
    }

    // 2. Pooled particles ring buffer
    for (const p of this.statusParticles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const t = Math.max(0, p.life / p.maxLife);
      const spec = STATUS_EFFECT_SPECS[p.kind];

      if (p.kind === 'burn') {
        p.x += Math.sin(p.seed + p.life * 14) * 14 * dt;
        const sz = Math.max(1.2, p.size * t);
        gfx.fillStyle(t > 0.55 ? spec.secondaryColor : spec.primaryColor, t * 0.92);
        gfx.fillRect(p.x - sz, p.y - sz, sz * 2, sz * 2);
      } else if (p.kind === 'freeze') {
        const sz = Math.max(1.4, p.size * (0.4 + 0.6 * t));
        gfx.fillStyle(spec.secondaryColor, t * 0.9);
        gfx.fillTriangle(p.x, p.y - sz * 1.4, p.x + sz, p.y, p.x, p.y + sz * 1.4);
        gfx.fillTriangle(p.x, p.y - sz * 1.4, p.x - sz, p.y, p.x, p.y + sz * 1.4);
        gfx.lineStyle(1, spec.primaryColor, t * 0.8);
        gfx.strokeRect(p.x - sz * 0.6, p.y - sz * 0.6, sz * 1.2, sz * 1.2);
      } else {
        // Shock jagged lightning spark
        const jx = Math.cos(p.seed) * p.size * 2.1;
        const jy = Math.sin(p.seed) * p.size * 2.1;
        gfx.lineStyle(2.0, spec.primaryColor, t * 0.95);
        gfx.lineBetween(p.x - jx, p.y - jy, p.x + jx, p.y + jy);
        gfx.lineStyle(1.0, 0xffffff, t);
        gfx.lineBetween(p.x - jx * 0.5, p.y - jy * 0.5, p.x + jx * 0.5, p.y + jy * 0.5);
      }
    }
  }

  private drawMagicSigil(x: number, y: number, color: number, radius = 56): void {
    const gfx = this.add.graphics().setPosition(x, y).setScale(0.45, 0.22).setDepth(4);
    gfx.lineStyle(3, color, 0.95);
    gfx.strokeCircle(0, 0, radius);
    gfx.lineStyle(1.6, 0xffffff, 0.9);
    gfx.strokeCircle(0, 0, radius * 0.72);
    for (let i = 0; i < 6; i++) {
      const a1 = (i / 6) * Math.PI * 2;
      const a2 = ((i + 2) / 6) * Math.PI * 2;
      gfx.lineBetween(
        Math.cos(a1) * radius * 0.92,
        Math.sin(a1) * radius * 0.92,
        Math.cos(a2) * radius * 0.92,
        Math.sin(a2) * radius * 0.92
      );
    }
    this.tweens.add({
      targets: gfx,
      scaleX: 1.15,
      scaleY: 0.55,
      angle: 65,
      alpha: 0,
      duration: 460,
      ease: 'Cubic.easeOut',
      onComplete: () => gfx.destroy(),
    });
  }

  private drawShockwaveRing(x: number, y: number, radius: number, color: number): void {
    this.fruitVfx3D.push({ id: this.fruitVfxIdSeq++, kind: 'shockwave', x, y, color, radius: radius / TILE_SIZE, life: 0.4, maxLife: 0.4 });
    const ring = this.add.circle(x, y, 12, color, 0.16).setStrokeStyle(3, color, 0.95).setDepth(9940);
    this.tweens.add({
      targets: ring,
      radius,
      alpha: 0,
      duration: 280,
      onComplete: () => ring.destroy(),
    });
  }

  private spawnAfterimage(x: number, y: number, tint: number): void {
    const dirRow = Math.max(0, DEOOR_DIRS.indexOf(this.facing));
    const frameIdx = getDeoorFrameIndex(dirRow, DEOOR_ANIM_SPECS.dodge.startCol);
    const ghost = this.add
      .sprite(x, y, this.currentDeoorTexKey, frameIdx)
      .setOrigin(0.5, 0.875)
      .setScale(0.62, 0.62 * CAMERA_MODE_PRESETS[this.cameraMode].spriteScaleYBoost)
      .setAngle(CAMERA_MODE_PRESETS[this.cameraMode].spriteCounterAngleDeg)
      .setTint(tint)
      .setAlpha(0.45)
      .setDepth(y - 2);
    this.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 180,
      onComplete: () => ghost.destroy(),
    });
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 90;
      const p = this.add.rectangle(x, y, 4, 4, color).setDepth(9960);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(a) * spd * 0.35,
        y: y + Math.sin(a) * spd * 0.35,
        alpha: 0,
        duration: 240 + Math.random() * 140,
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, bold = false): void {
    this.floatingPopups3D.push({
      id: this.floatingPopupIdSeq++,
      x,
      y,
      text,
      color,
      bold,
      life: 0.72,
      maxLife: 0.72,
    });
    const t = this.add
      .text(x, y, text, {
        fontFamily: 'Barlow Condensed, sans-serif',
        fontSize: bold ? '20px' : '16px',
        fontStyle: 'bold',
        color,
        stroke: '#090d16',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setScale(1.45)
      .setDepth(9999);
    this.tweens.add({
      targets: t,
      y: y - 28,
      scale: 1.0,
      alpha: 0,
      duration: 660,
      ease: 'Cubic.easeOut',
      onComplete: () => t.destroy(),
    });
  }

  public saveCheckpoint(): void {
    this.bridge.onProgressMutated(this.progress, this.player.x, this.player.y);
  }

  private emitHud(): void {
    const weapon = this.getEquippedWeapon();
    const activeQuest = getEffectiveTrackedQuest(this.progress);
    const potion = this.progress.consumables.find((c) => c.id === 'pot_vida_menor');
    const activeStand = this.progress.stands.find((s) => s.id === this.progress.activeStandId && s.unlocked);
    const activeFruit = this.progress.fruits.find((f) => f.id === this.progress.activeFruitId && f.unlocked);
    const chestArmor =
      this.progress.armorsOwned.find((a) => a.id === this.progress.equippedArmor.peitoral) ??
      ARMOR_CATALOG.find((a) => a.id === this.progress.equippedArmor.peitoral);
    const equippedOutfitId = resolveOutfitIdFromArmor(chestArmor?.armorType ?? 'Leve', chestArmor?.outfitId);

    // Nearest active boss within 440px
    const boss = this.enemies.find(
      (e) =>
        (e.kind === 'boss_guardian' || e.kind === 'dungeon_flame_boss') &&
        e.state !== 'dead' &&
        Math.hypot(e.sprite.x - this.player.x, e.sprite.y - this.player.y) < 440
    );

    const layout = this.activeLayout;

    this.bridge.onHudUpdate({
      hp: Math.round(this.progress.hp),
      maxHp: this.stats.maxHp,
      energy: Math.round(this.progress.energy),
      maxEnergy: this.stats.maxEnergy,
      level: this.progress.level,
      xp: this.progress.xp,
      xpToNext: this.progress.xpToNext,
      coins: this.progress.coins,
      regionName: layout ? layout.title : this.currentRegion,
      inDungeon: this.inDungeon,
      inInterior: Boolean(layout),
      interiorTitle: layout?.title,
      dungeonRoom: this.dungeonRoom,
      dungeonTotalRooms: this.dungeonTotalRooms,
      equippedWeapon: weapon,
      equippedOutfitId,
      weaponMasteryLevel: this.progress.masteries[weapon.category]?.level ?? 1,
      potionsCount: potion?.quantity ?? 0,
      activeQuest,
      activeSkills: getEquippedActiveSkills(this.progress, this.activeSkillCooldowns),
      pinnedMapTarget: this.progress.pinnedMapTarget ?? null,
      standActive: this.standActiveTimer > 0 || this.standTransformedTimer > 0,
      standTransformed: this.standTransformedTimer > 0,
      standTransformRemainingSec: Math.round(this.standTransformedTimer * 10) / 10,
      standTransformDurationSec: this.standTransformDurationSec,
      standCooldownPct: Math.min(1, this.standCooldown / 7.5),
      standAttackCooldownPct: Math.min(1, this.standAttackCooldown / 1.6),
      standUltimateCooldownPct: Math.min(1, this.standUltimateCooldown / 9.5),
      standName: activeStand ? activeStand.name : null,
      fruitName: activeFruit ? activeFruit.name : null,
      fruitCooldownPct: Math.min(1, this.fruitCooldown / 6.0),
      fruitSpecialCooldownPct: Math.min(1, this.fruitSpecialCooldown / 10.0),
      specialCooldownPct: Math.min(1, this.specialCooldown / 3.6),
      dodgeCooldownPct: Math.min(1, this.dodgeCooldown / (this.stats.dodgeCooldownMs / 1000)),
      interactPrompt: this.getNearbyInteractPrompt(),
      bossState: boss
        ? {
            name: boss.name,
            hp: Math.round(boss.hp),
            maxHp: boss.maxHp,
            phase: boss.bossPhase,
          }
        : null,
      prologue: this.inPrologue
        ? {
            active: true,
            bossName: 'Soberano do Eclipse',
            bossHp: Math.round(boss?.hp ?? 99999),
            bossMaxHp: boss?.maxHp ?? 99999,
            learnedSteps: { ...this.prologueSteps },
          }
        : undefined,
      notificationBanner: this.bannerText,
      combo: getComboHudSnapshot(this.comboState, this.progress.transmogCategory ?? weapon.category),
      atmosphere: {
        clock: formatGameClock(this.dayCycleProgress),
        phase: getTimePhase(this.dayCycleProgress),
        weather: layout ? 'Limpo' : this.currentWeather,
        cycleProgress: this.dayCycleProgress,
        dayCount: this.dayCount,
        isBloodMoon: this.isBloodMoon,
      },
      minimap: {
        playerX: this.player.x,
        playerY: this.player.y,
        facingX: this.facingVec.x,
        facingY: this.facingVec.y,
        worldWidth: MAP_COLS * TILE_SIZE,
        worldHeight: MAP_ROWS * TILE_SIZE,
        interiorBounds: layout
          ? {
              minX: layout.originPxX,
              minY: layout.originPxY,
              maxX: layout.originPxX + layout.cols * layout.tileSize,
              maxY: layout.originPxY + layout.rows * layout.tileSize,
              accent: layout.accentHex,
              kind: layout.kind,
            }
          : undefined,
        npcs: this.npcs.map((n) => ({ x: n.sprite.x, y: n.sprite.y, name: n.name })),
        enemies: this.enemies
          .filter((e) => e.state !== 'dead' && e.kind !== 'training_dummy')
          .map((e) => ({
            x: e.sprite.x,
            y: e.sprite.y,
            isBoss: e.kind === 'boss_guardian' || e.kind === 'dungeon_flame_boss',
          })),
        landmarks: this.interactables
          .filter((i) => i.kind === 'awakening_stone' || i.kind === 'flame_portal' || i.kind === 'void_altar')
          .map((i) => ({
            x: i.sprite.x,
            y: i.sprite.y,
            kind: (i.kind === 'awakening_stone' ? 'crystal' : 'portal') as 'crystal' | 'portal',
          })),
        chests: this.interactables
          .filter((i) => i.kind === 'chest')
          .map((i) => ({
            id: i.id,
            x: i.sprite.x,
            y: i.sprite.y,
            used: i.used,
            label: i.label,
          })),
      },
    });
  }
}
