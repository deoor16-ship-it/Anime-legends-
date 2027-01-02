import Phaser from 'phaser';
import * as THREE from 'three';
import {
  CameraPerspectiveMode,
  GraphicsQuality,
  OutfitId,
  Rarity,
  StandArchetypeId,
  WeaponCategory,
} from '../../types/game';
import { ActiveStatusEffect, STATUS_EFFECT_SPECS, StatusEffectKind } from '../combat/StatusEffectSystem';
import {
  WeaponTrailProfile,
  computeArcSmearPolygon,
  computeBowReleaseWake,
  computeSpearThrustGeometry,
  computeStaffArcaneRibbon,
} from '../combat/WeaponTrailSystem';
import { WeatherKind, computeAtmosphereOverlay, getTimePhase } from '../world/AtmosphereSystem';
import {
  computeShoulderCameraRig,
  computeFirstPersonCameraRig,
  CHAR_SCALE,
  intersectRayWithHorizontalPlane,
} from '../world/CameraPerspective';
import { computeArrowOrientation3D } from '../combat/ProjectilePhysics';
import { DungeonInteriorLayout } from '../world/DungeonGenerator';
import { EldoriaWorldData, MAP_COLS, MAP_ROWS, PropKind, TILE_SIZE } from '../world/EldoriaMap';
import { computeTerrainReliefY } from '../world/TerrainRelief';
import { GROUND_CHUNK_KEYS, WORLD_CHUNK_GRID } from '../sprites/PixelArtTilesAndProps';
import {
  AnimalKind3D,
  animateCharacterRig,
  buildAnimal3DRig,
  buildDeoor3DRig,
  buildMonster3DRig,
  buildNpc3DRig,
  Character3DRig,
  CharacterAnimState,
  MonsterKind3D,
  NpcRole3D,
  setFirstPersonMode,
} from './Character3DBuilder';
import { AnimeCharacter } from './AnimeCharacter';
import { UltimateFx } from './UltimateFx';
import { detailFloor } from './MedievalTextures';
import { buildDungeonDecor, type DungeonDecor } from './DungeonDecor3D';
import { dungeonTheme } from '../world/DungeonDecor';
import { buildLiquidMap, shoreDistance, shoreJitter, shoreRing } from '../world/Liquids';
import { LIQUID_LEVEL, LiquidFx, buildLiquidGeometry, createLiquidMaterial, createWaterfall, createLiquidUniforms, waveHeight } from './Liquids3D';
import { HIT_AT, WeaponFx } from './WeaponFx';
import type { Gear } from './ArmorSystem';
import { StandModel } from './StandModel';
import { GRASS_COLORS, tuftAt } from './GrassField';
import { NatureBank } from './NatureModels';
import { MedievalGround, type TextureTier } from './MedievalTextures';
import { MONSTER_LOOKS, MonsterModel, type CreatureModel } from './MonsterModel';
import { soundEngine, type StepSurface } from '../audio/SoundEngine';
import { BladeTrail } from './BladeTrail';
import { buildHeroWeapon, type HeroWeapon } from './HeroWeapons';
import { createSpriteLabelTexture, World3DMaterialBank } from './World3DArchitecture';
import {
  afterSoftwareDraw,
  createAmbientMoteTexture,
  createBrushedMetalBumpTexture,
  createContactShadowTexture,
  createStudioEnvironment,
  createSurfaceBumpTextures,
  createVolumetricShaftTexture,
  detectSoftwareWebGL,
} from './threeUtils';
import {
  AmbientMoteKind,
  computeWetSurfaceParams,
  getRegionVisualProfile,
} from '../world/VisualAtmosphereTuning';
import { buildWeapon3DModel, BuiltWeapon3D } from './Weapon3DBuilder';
import { AtmosphericSkyDome } from './AtmosphericSkyDome';
import { CombatVfxEngine } from './CombatVfxEngine';
import {
  resolveEntityLodTier,
  resolveGraphicsQualityProfile,
  isLikelyMobile,
  shouldLodAnimateFull,
  shouldLodCastShadow,
} from './PerformanceLodSystem';
import { PostProcessingPipeline } from './PostProcessingPipeline';
import { syncAnimeOutlineFog } from './StylizedAnimeShader';

const PX_TO_3D = 1 / TILE_SIZE;
const BRIDGE_DECK_Y = 0.26;

// Reusable module-scope scratch objects to avoid per-frame GC spikes in hot loops
const _tmpDummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _tmpZenith = new THREE.Color();
const _tmpHorizon = new THREE.Color();
const _tmpSkySunDir = new THREE.Vector3();

export interface World3DLandmark {
  id: string;
  x: number;
  y: number;
  kind: 'fountain_crystal' | 'forge_weapon' | 'portal' | 'crystal_pillar' | 'fragment';
  color: number;
  active: boolean;
}

export interface World3DSlashPulse {
  x: number;
  y: number;
  angle: number;
  color: number;
  scale: number;
  ttl: number;
  maxTtl: number;
}

export interface World3DFloatingPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  bold: boolean;
  life: number;
  maxLife: number;
}

export interface World3DPropRef {
  kind: PropKind;
  sprite: Phaser.GameObjects.Sprite;
  sway?: boolean;
  isFlatGround?: boolean;
}

export interface World3DNpcRef {
  id: string;
  name: string;
  sprite: Phaser.GameObjects.Sprite;
  facingRad: number;
  isMoving: boolean;
  qMarkVisible: boolean;
  lanternVisible: boolean;
  lanternX: number;
  lanternY: number;
  umbrellaVisible: boolean;
  umbrellaX: number;
  umbrellaY: number;
  currentTask?: string;
}

export interface World3DEnemyRef {
  id: string;
  kind: string;
  sprite: Phaser.GameObjects.Sprite;
  hp: number;
  maxHp: number;
  dead: boolean;
  showBar: boolean;
  facingRad: number;
  enemyState: 'idle' | 'chase' | 'windup' | 'recover' | 'dead';
  hitFlash: boolean;
  tintOverride: number | null;
  statusEffects: ActiveStatusEffect[];
  statusTint: number | null;
  isSkullVariant?: boolean;
}

export interface World3DLootDropRef {
  id: number;
  kind: 'coin' | 'consumable' | 'material' | 'weapon';
  color: number;
  x: number;
  y: number;
  z: number;
  rarity?: string;
}

export interface World3DFruitFxEvent {
  id: number;
  kind: 'flame_eruption' | 'lightning_storm' | 'stand_nova' | 'shockwave' | 'ultimate';
  x: number;
  y: number;
  color: number;
  secondaryColor?: number;
  radius: number;
  life: number;
  maxLife: number;
}

/** Aviso de ataque no chão: círculo que vai se enchendo (`fill` 0..1). */
export interface World3DGroundMark { x: number; y: number; r: number; fill: number; color: number }

export interface World3DAmbientActorRef {
  kind: 'villager_a' | 'villager_b' | 'farmer' | 'cow' | 'chicken';
  sprite: Phaser.GameObjects.Sprite;
  facingRad: number;
  isMoving: boolean;
  lanternVisible: boolean;
  lanternX: number;
  lanternY: number;
  umbrellaVisible: boolean;
  umbrellaX: number;
  umbrellaY: number;
}

export interface World3DInteractableRef {
  id: string;
  kind: string;
  sprite: Phaser.GameObjects.Sprite;
}

export interface World3DStatusParticleRef {
  active: boolean;
  kind: StatusEffectKind;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  size: number;
}

export interface World3DWeaponTrailRef {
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

export interface World3DSyncState {
  phaserScene: Phaser.Scene;
  worldData: EldoriaWorldData;
  activeLayout: DungeonInteriorLayout | null;
  camCenterX: number;
  camCenterY: number;
  zoom: number;
  viewportW: number;
  viewportH: number;
  cameraMode: CameraPerspectiveMode;
  firstPersonYawRad?: number;
  firstPersonPitchRad?: number;
  inDungeon: boolean;
  inInterior: boolean;
  player: Phaser.GameObjects.Sprite;
  playerZ: number;
  /** Água (nado) ou lava (queimadura) sob o herói. */
  playerLiquid?: 'water' | 'lava' | null;
  velX: number;
  velY: number;
  playerGear?: Gear[];
  playerOutfitId: OutfitId;
  playerHasAmulet: boolean;
  playerHasSpeedBoots: boolean;
  playerFacingRad: number;
  /** Câmera de cutscene: ponto filmado (px) e progresso 0..1. */
  cinematic?: { x: number; y: number; p: number } | null;
  playerAnimName: CharacterAnimState;
  playerActionProgress: number;
  playerActionFlip: boolean;
  playerHitFlash: boolean;
  hidePlayerHero?: boolean;
  standTransformScale?: number;
  standSprite: Phaser.GameObjects.Sprite;
  standActive: boolean;
  standArchetypeId: StandArchetypeId;
  standColor: number;
  equippedWeaponId: string;
  equippedWeaponCategory: WeaponCategory;
  equippedWeaponRarity?: Rarity;
  dayCycleProgress: number;
  dayCount?: number;
  isBloodMoon?: boolean;
  weather: WeatherKind;
  currentRegion: string;
  lightningFlashAlpha: number;
  comboWindowOpen: boolean;
  comboInSweetSpot: boolean;
  comboProgress: number;
  landmarks: World3DLandmark[];
  props: World3DPropRef[];
  npcs: World3DNpcRef[];
  enemies: World3DEnemyRef[];
  lootDrops?: World3DLootDropRef[];
  fruitVfx?: World3DFruitFxEvent[];
  groundMarks?: World3DGroundMark[];
  ambientActors: World3DAmbientActorRef[];
  interactables: World3DInteractableRef[];
  projectiles: Array<{
    sprite: Phaser.GameObjects.Sprite;
    color: number;
    vx?: number;
    vy?: number;
    z?: number;
    vz?: number;
    isArrow?: boolean;
  }>;
  butterflies: Array<{ spr: Phaser.GameObjects.Sprite }>;
  fireflies: Array<{ spr: Phaser.GameObjects.Image }>;
  smokePuffs: Array<{ spr: Phaser.GameObjects.Image; life: number; maxLife: number }>;
  fallingLeaves: Array<{ spr: Phaser.GameObjects.Image }>;
  fountainSparkles: Array<{ spr: Phaser.GameObjects.Image }>;
  waterfalls: Phaser.GameObjects.Sprite[];
  waterRipples: Phaser.GameObjects.Sprite[];
  swayGrasses: Phaser.GameObjects.Sprite[];
  windmillBlades?: Phaser.GameObjects.Image;
  activeWeaponTrails: World3DWeaponTrailRef[];
  statusParticles: World3DStatusParticleRef[];
  floatingPopups: World3DFloatingPopup[];
}

const ARCHITECTURAL_PROPS = new Set<PropKind>([
  'house',
  'house_red',
  'tavern',
  'fishing_cabin',
  'windmill',
  'watchtower',
  'ruin_tower',
  'forge',
  'stall_red',
  'stall_blue',
  'tent_camp',
  'tent_desert',
  'ruin_arch',
  'cave_mouth',
  'pagoda',
]);

const FORTRESS_PROPS = new Set<PropKind>([
  'fortress_wall_h',
  'fortress_wall_v',
  'fortress_tower',
  'fortress_gate_h',
  'fortress_gate_v',
]);

function getPropAnchorRatio(kind: PropKind, defaultOriginY: number): number {
  if (kind === 'fountain') return 0.88;
  if (kind === 'house' || kind === 'house_red' || kind === 'tavern') return 0.92;
  if (kind === 'fishing_cabin') return 0.9;
  if (kind === 'forge') return 0.86;
  if (kind === 'rowboat') return 0.5;
  return defaultOriginY;
}

interface PooledSpriteMesh {
  group: THREE.Group;
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
  tex: THREE.Texture | null;
  texKey: string;
  shadow?: THREE.Mesh;
  extras?: Record<string, THREE.Object3D>;
}

export class World3DOverlayController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private fog: THREE.FogExp2;
  private envTex: THREE.Texture;
  private bumpTex: THREE.CanvasTexture;
  private surfaceBumps: ReturnType<typeof createSurfaceBumpTextures>;
  private shadowTex: THREE.CanvasTexture;
  private materialBank: World3DMaterialBank;
  private isSoftwareGl: boolean;
  private graphicsQuality: GraphicsQuality = 'auto';
  private disposed = false;
  private rafId = 0;
  private timerId = 0;
  private outlineFogSyncAcc = 0;

  private syncState: World3DSyncState | null = null;
  private camDistScale = 1;
  private readonly isMobile = isLikelyMobile();
  private medievalGround!: MedievalGround;
  /** Resolução dinâmica: reduz se o celular não der conta. */
  private frameAvg = 1 / 60;
  private frameAvgAcc = 0;
  private animeNpcBudget = 3;
  private smoothCamPos = new THREE.Vector3(26, 7.5, 38);
  private smoothCamLook = new THREE.Vector3(26, 0.7, 27);
  private camInitialized = false;
  private lastSceneContextKey = '';

  // Lighting
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private dynamicLights: THREE.PointLight[] = [];

  // Texture & shared geometry caches
  private baseTextureCache = new Map<string, THREE.CanvasTexture>();
  private unitPlaneGeo: THREE.PlaneGeometry;
  private flatPlaneGeo: THREE.PlaneGeometry;
  private sharedGeos: THREE.BufferGeometry[] = [];
  private sharedMats: THREE.Material[] = [];
  private extraTextures: THREE.Texture[] = [];

  // Overworld Ground + Horizon Apron + 12x12 Lazy-Loaded Distance-Culled Chunks (Terrain, Water, Bridges, Grass Tufts)
  private overworldGroup = new THREE.Group();
  private horizonApronMat: THREE.MeshBasicMaterial;
  private builtGroundChunkKeys = new Set<string>();
  private riverDetailBuilt = false;
  private groundChunkMeshes: Array<{ mesh: THREE.Mesh; cx: number; cz: number; halfSpan: number }> = [];
  private groundChunkMats: Array<{ mat: THREE.MeshStandardMaterial; baseRough: number; baseMetal: number }> = [];
  private wettableArchMats: Array<{ mat: THREE.MeshStandardMaterial; baseRough: number; baseMetal: number }> = [];
  private waterChunkMeshes: Array<{ mesh: THREE.Mesh; cx: number; cz: number; halfSpan: number }> = [];
  private readonly liquidUniforms = createLiquidUniforms();
  private liquidFx: LiquidFx | null = null;
  private readonly ultimates: UltimateFx[] = [];
  private waterfallGroups: THREE.Group[] = [];
  private bridgeChunkMeshes: Array<{ obj: THREE.Object3D; cx: number; cz: number; halfSpan: number }> = [];
  private grassTuftInstanced: THREE.InstancedMesh | null = null;
  private grassTuftMaxCount = 0;
  private ambientFloraInstanced: THREE.InstancedMesh;
  private ambientFloraSeeds: Array<{
    ox: number;
    oz: number;
    phase: number;
    scale: number;
    kind: number;
  }> = [];
  private ambientFloraDummy = new THREE.Object3D();
  private ambientFloraColor = new THREE.Color();

  // Interior / Dungeon 3D Group
  private interiorGroup = new THREE.Group();
  private currentInteriorKey = '';
  private interiorMeshes: THREE.Object3D[] = [];
  private interiorLocalGeos: THREE.BufferGeometry[] = [];
  private interiorLocalMats: THREE.Material[] = [];

  // Dynamic Scene Object Pools
  private propNodes = new Map<number, PooledSpriteMesh>();
  private npcRigs = new Map<
    string,
    {
      group: THREE.Group;
      rig: Character3DRig;
      shadow: THREE.Mesh;
      labelSpr: THREE.Sprite;
      qSpr: THREE.Sprite;
      heldLantern: THREE.Mesh;
      umb: THREE.Mesh;
    }
  >();
  private enemyRigs = new Map<
    string,
    {
      group: THREE.Group;
      rig: Character3DRig;
      rigKey: string;
      shadow: THREE.Mesh;
      hpBarGroup: THREE.Group;
      hpBg: THREE.Mesh;
      hpFill: THREE.Mesh;
    }
  >();
  private ambientRigs = new Map<
    number,
    {
      group: THREE.Group;
      rig: Character3DRig;
      rigKey: string;
      shadow: THREE.Mesh;
      heldLantern: THREE.Mesh;
      umb: THREE.Mesh;
    }
  >();
  private interactableNodes = new Map<string, PooledSpriteMesh>();
  private chestNodes = new Map<string, { group: THREE.Group; lidPivot: THREE.Group; isOpen: boolean }>();
  private projectileNodes: PooledSpriteMesh[] = [];
  private butterflyNodes: PooledSpriteMesh[] = [];
  private fireflyNodes: PooledSpriteMesh[] = [];
  private smokeNodes: PooledSpriteMesh[] = [];
  private leafNodes: PooledSpriteMesh[] = [];
  private sparkleNodes: PooledSpriteMesh[] = [];
  private rippleNodes: PooledSpriteMesh[] = [];
  private grassNodes: PooledSpriteMesh[] = [];
  private windmillRotorGroup: THREE.Group | null = null;

  // Articulated 3D Player + Combo Ring + Stand
  private playerGroup = new THREE.Group();
  private playerRig: Character3DRig | null = null;
  private playerRigKey = '';
  private animeHero: AnimeCharacter | null = null;
  private animeHeroWeaponKey = '';
  private animeHeroRequested = false;
  private bladeTrails: Array<{ trail: BladeTrail; blade: THREE.Object3D; tip: number }> = [];
  private animeNpcs = new Map<THREE.Group, AnimeCharacter | null>();
  private animeHeroWeapons: HeroWeapon[] = [];
  private animeBosses = new Map<string, AnimeCharacter | null>();
  private playerShadow: THREE.Mesh;
  private comboRingOuter: THREE.Mesh;
  private comboRingInner: THREE.Mesh;

  private standGroup = new THREE.Group();
  private standRig: StandModel | null = null;
  private standRigKey = '';
  private standHaloGroup = new THREE.Group();
  private standHaloRing: THREE.Mesh;
  private standOrbitGems: THREE.Mesh[] = [];

  // 3D Landmarks & Forge Weapon
  private landmarkGroups = new Map<string, { group: THREE.Group; spinParts: THREE.Object3D[] }>();
  private forgeWeaponAnchor = new THREE.Group();
  private currentForgeWeapon: BuiltWeapon3D | null = null;
  private currentForgeWeaponKey = '';

  // 3D Slash Pulses, Weapon Trail Ribbons, Status Particles, Water Particles, Volumetric Light Reflections & 3D Arrows
  private slashPool: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; active: World3DSlashPulse | null }> = [];
  private trailMeshPool: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
  private arrow3dPool: Array<{ group: THREE.Group; tipMat: THREE.MeshBasicMaterial; fletchMat: THREE.MeshBasicMaterial }> = [];
  private statusParticleInstanced: THREE.InstancedMesh;
  private waterParticleInstanced: THREE.InstancedMesh;
  private waterParticlesState: Array<{
    active: boolean;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    life: number;
    maxLife: number;
    kind: 'foam' | 'splash';
  }> = [];
  private waterReflectPool: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
  private lightHaloPool: Array<{ sprite: THREE.Sprite; mat: THREE.SpriteMaterial; ring: THREE.Mesh; ringMat: THREE.MeshBasicMaterial }> = [];
  private reflectionTex: THREE.CanvasTexture;
  private lastPlayerTileWater = false;
  private shockArcLines: THREE.Line[] = [];
  private freezeCrystalPool: THREE.Mesh[] = [];
  private lootDropPool: Array<{
    group: THREE.Group;
    orb: THREE.Mesh;
    orbMat: THREE.MeshStandardMaterial;
    beam: THREE.Mesh;
    beamMat: THREE.MeshBasicMaterial;
  }> = [];
  private fruitFlamePool: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
  private fruitBoltPool: Array<{ line: THREE.Line; mat: THREE.LineBasicMaterial }> = [];
  private groundMarkPool: Array<{ group: THREE.Group; edge: THREE.MeshBasicMaterial; core: THREE.MeshBasicMaterial; disc: THREE.Mesh }> = [];
  private fruitRingPool: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
  private popupNodes = new Map<number, { sprite: THREE.Sprite; mat: THREE.SpriteMaterial; tex: THREE.CanvasTexture }>();
  private weatherParticles: THREE.Points;
  private weatherPositions: Float32Array;
  private weatherMat: THREE.PointsMaterial;
  private rainLines: THREE.LineSegments;
  private rainPositions: Float32Array;
  private rainMat: THREE.LineBasicMaterial;
  private godRayPool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    ox: number;
    oz: number;
    phase: number;
    scaleX: number;
    scaleY: number;
  }> = [];
  private mistPool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    ox: number;
    oz: number;
    phase: number;
    baseScale: number;
  }> = [];
  private moteParticles: THREE.Points;
  private motePositions: Float32Array;
  private moteSeeds: Float32Array;
  private moteColors: Float32Array;
  private moteMat: THREE.PointsMaterial;
  private moteMaxCount = 0;
  private currentMoteSignature = '';
  private wetSmooth = 0;

  private raycaster = new THREE.Raycaster();
  private rayNdc = new THREE.Vector2();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private rayHit = new THREE.Vector3();

  private lastTs = performance.now();
  private lastW = 0;
  private lastH = 0;
  private skyColorTarget = new THREE.Color(0x2a3e5c);
  private fogColorTarget = new THREE.Color(0x364d6e);
  private hemiSkyTarget = new THREE.Color(0x9ab8df);
  private hemiGroundTarget = new THREE.Color(0x101829);
  private sunColorTarget = new THREE.Color(0xffe6c2);
  private rimColorTarget = new THREE.Color(0x7dd3fc);
  private rayColorTarget = new THREE.Color(0xfde68a);
  private waterTintTarget = new THREE.Color(0x9bd7f2);
  private curSkyColor = new THREE.Color(0x2a3e5c);
  private curFogColor = new THREE.Color(0x364d6e);
  private curExposure = 1.04;
  private skyDome!: AtmosphericSkyDome;
  private postFx!: PostProcessingPipeline;
  private combatVfx!: CombatVfxEngine;
  private frameCounter = 0;
  private currentShadowMapSize: 512 | 1024 | 2048 = 1024;
  private seenTrailObjects = new WeakSet<object>();
  private contextLost = false;
  private readonly handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
  };
  private readonly handleContextRestored = (): void => {
    this.contextLost = false;
    this.resetGraphicsMemory();
  };

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();
    const w = Math.max(320, container.clientWidth || window.innerWidth);
    const h = Math.max(240, container.clientHeight || window.innerHeight);
    this.lastW = w;
    this.lastH = h;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0x2a3e5c, 1);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 0.85 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0x364d6e, 0.0094);
    this.scene.fog = this.fog;
    this.envTex = createStudioEnvironment(this.renderer);
    this.scene.environment = this.envTex;

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.35, 190);
    this.camera.position.copy(this.smoothCamPos);
    this.camera.lookAt(this.smoothCamLook);

    const initProfile = resolveGraphicsQualityProfile(
      this.graphicsQuality,
      window.devicePixelRatio || 1,
      this.isSoftwareGl,
      this.isMobile
    );
    this.renderer.setPixelRatio(initProfile.dprCap);
    this.renderer.shadowMap.enabled = initProfile.shadowsEnabled;

    this.hemiLight = new THREE.HemisphereLight(0x9bb8dd, 0x0f172a, 0.56);
    this.scene.add(this.hemiLight);
    this.sunLight = new THREE.DirectionalLight(0xffe6c2, 1.24);
    this.sunLight.position.set(14, 22, 12);
    this.sunLight.castShadow = initProfile.shadowsEnabled;
    this.currentShadowMapSize = initProfile.shadowMapSize;
    this.sunLight.shadow.mapSize.set(initProfile.shadowMapSize, initProfile.shadowMapSize);
    this.sunLight.shadow.camera.left = -initProfile.shadowFrustumHalf;
    this.sunLight.shadow.camera.right = initProfile.shadowFrustumHalf;
    this.sunLight.shadow.camera.top = initProfile.shadowFrustumHalf;
    this.sunLight.shadow.camera.bottom = -initProfile.shadowFrustumHalf;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 65;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.sunLight.shadow.radius = 2.6;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
    this.rimLight = new THREE.DirectionalLight(0x60a5fa, 0.62);
    this.rimLight.position.set(-10, 14, -18);
    this.scene.add(this.rimLight);
    this.scene.add(this.rimLight.target);

    // Procedural GLSL Atmospheric Sky Dome, AAA Post-Processing Pipeline & Combat VFX Engine
    this.skyDome = new AtmosphericSkyDome(155);
    this.skyDome.mesh.visible = initProfile.skyDomeEnabled;
    this.scene.add(this.skyDome.mesh);
    this.postFx = new PostProcessingPipeline(this.renderer, this.scene, this.camera);
    this.postFx.configure(initProfile, w, h);
    this.combatVfx = new CombatVfxEngine(this.scene);

    // Budgeted 4 dynamic point lights (Player lantern + nearest 3 world torches/crystals)
    for (let i = 0; i < 4; i++) {
      const pt = new THREE.PointLight(0xfbbf24, 0, 12, 1.6);
      this.scene.add(pt);
      this.dynamicLights.push(pt);
    }

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.bumpTex = createBrushedMetalBumpTexture(maxAniso);
    this.surfaceBumps = createSurfaceBumpTextures(maxAniso);
    this.shadowTex = createContactShadowTexture();
    this.materialBank = new World3DMaterialBank(this.shadowTex, {
      woodBump: this.surfaceBumps.woodBump,
      stoneBump: this.surfaceBumps.stoneBump,
      clothBump: this.surfaceBumps.clothBump,
      foliageBump: this.surfaceBumps.foliageBump,
      waterBump: this.surfaceBumps.waterBump,
    });
    const textureTier: TextureTier =
      this.isMobile || this.isSoftwareGl || this.renderer.capabilities.maxTextureSize < 4096 ? '1k' : '2k';
    const textureAniso = Math.min(this.isSoftwareGl ? 1 : 8, maxAniso);
    this.medievalGround = new MedievalGround(textureTier, textureAniso);
    this.materialBank.useMedievalTextures(textureTier, textureAniso);

    // Bottom-anchored unit upright plane: bottom sits at y = 0, top at y = 1
    this.unitPlaneGeo = new THREE.PlaneGeometry(1, 1);
    this.unitPlaneGeo.translate(0, 0.5, 0);
    this.flatPlaneGeo = new THREE.PlaneGeometry(1, 1);
    this.flatPlaneGeo.rotateX(-Math.PI / 2);
    this.sharedGeos.push(this.unitPlaneGeo, this.flatPlaneGeo);

    // Horizon apron below 720x540 overworld bounds
    const apronGeo = new THREE.PlaneGeometry(1800, 1800);
    apronGeo.rotateX(-Math.PI / 2);
    this.sharedGeos.push(apronGeo);
    this.horizonApronMat = new THREE.MeshBasicMaterial({ color: 0x162032 });
    this.sharedMats.push(this.horizonApronMat);
    const apron = new THREE.Mesh(apronGeo, this.horizonApronMat);
    apron.position.set(MAP_COLS * 0.5, -0.95, MAP_ROWS * 0.5);
    this.overworldGroup.add(apron);
    this.scene.add(this.overworldGroup);
    this.interiorGroup.visible = false;
    this.scene.add(this.interiorGroup);

    // Radial additive glow texture for water light reflections & volumetric light halos
    const rc = document.createElement('canvas');
    rc.width = 64;
    rc.height = 64;
    const rctx = rc.getContext('2d')!;
    const rg = rctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,255,255,0.95)');
    rg.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    rctx.fillStyle = rg;
    rctx.fillRect(0, 0, 64, 64);
    this.reflectionTex = new THREE.CanvasTexture(rc);
    this.reflectionTex.colorSpace = THREE.SRGBColorSpace;
    this.extraTextures.push(this.reflectionTex);

    // Player Group (Articulated 3D Deoor Rig dynamically built per outfit & equipped weapon)
    this.playerShadow = new THREE.Mesh(this.materialBank.shadowDiscGeo, this.materialBank.groundShadowMat);
    this.playerShadow.position.y = 0.02;
    this.playerShadow.scale.set(1.05, 1, 0.72);
    this.playerGroup.add(this.playerShadow);

    const ringOuterGeo = new THREE.RingGeometry(0.56, 0.66, 28);
    ringOuterGeo.rotateX(-Math.PI / 2);
    const ringInnerGeo = new THREE.RingGeometry(0.45, 0.52, 28);
    ringInnerGeo.rotateX(-Math.PI / 2);
    const ringOuterMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8, depthWrite: false });
    const ringInnerMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9, depthWrite: false });
    this.sharedGeos.push(ringOuterGeo, ringInnerGeo);
    this.sharedMats.push(ringOuterMat, ringInnerMat);
    this.comboRingOuter = new THREE.Mesh(ringOuterGeo, ringOuterMat);
    this.comboRingInner = new THREE.Mesh(ringInnerGeo, ringInnerMat);
    this.comboRingOuter.position.y = 0.035;
    this.comboRingInner.position.y = 0.04;
    this.comboRingOuter.visible = false;
    this.comboRingInner.visible = false;
    this.playerGroup.add(this.comboRingOuter, this.comboRingInner);
    this.playerGroup.scale.setScalar(CHAR_SCALE);
    this.scene.add(this.playerGroup);

    // Stand Group (Articulated translucent 3D Stand + sacred 3D torus halo)
    const haloGeo = new THREE.TorusGeometry(0.85, 0.042, 10, 32);
    const haloMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x9333ea,
      emissiveIntensity: 0.95,
      metalness: 0.82,
      roughness: 0.2,
    });
    this.sharedGeos.push(haloGeo);
    this.sharedMats.push(haloMat);
    this.standHaloRing = new THREE.Mesh(haloGeo, haloMat);
    this.standHaloGroup.add(this.standHaloRing);

    const gemGeo = new THREE.OctahedronGeometry(0.13, 0);
    this.sharedGeos.push(gemGeo);
    for (let i = 0; i < 4; i++) {
      const gem = new THREE.Mesh(gemGeo, haloMat);
      this.standHaloGroup.add(gem);
      this.standOrbitGems.push(gem);
    }
    this.standHaloGroup.position.set(0, 1.45, -0.15);
    this.standGroup.add(this.standHaloGroup);
    this.standGroup.visible = false;
    this.scene.add(this.standGroup);

    // Forge 3D Weapon Shrine Anchor
    this.forgeWeaponAnchor.visible = false;
    this.scene.add(this.forgeWeaponAnchor);

    // Pre-allocate 6 3D Slash Wave meshes
    const slashGeo = new THREE.TorusGeometry(1.15, 0.1, 8, 28, Math.PI * 0.85);
    this.sharedGeos.push(slashGeo);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      this.sharedMats.push(mat);
      const mesh = new THREE.Mesh(slashGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.slashPool.push({ mesh, mat, active: null });
    }

    // Pre-allocate 18 3D Weapon Trail polygon ribbon meshes
    for (let i = 0; i < 18; i++) {
      const geo = new THREE.BufferGeometry();
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.sharedGeos.push(geo);
      this.sharedMats.push(mat);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.trailMeshPool.push({ mesh, mat });
    }

    // Instanced 3D Elemental Status Particles (180 capacity)
    const spGeo = new THREE.OctahedronGeometry(0.11, 0);
    const spMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.sharedGeos.push(spGeo);
    this.sharedMats.push(spMat);
    this.statusParticleInstanced = new THREE.InstancedMesh(spGeo, spMat, 180);
    this.statusParticleInstanced.count = 0;
    this.statusParticleInstanced.frustumCulled = false;
    this.scene.add(this.statusParticleInstanced);

    // Shock Lightning Arcs + Freeze Orbiting Shards pools
    const shockMat = new THREE.LineBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.92 });
    this.sharedMats.push(shockMat);
    for (let i = 0; i < 12; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
      ]);
      this.sharedGeos.push(geo);
      const line = new THREE.Line(geo, shockMat);
      line.visible = false;
      this.scene.add(line);
      this.shockArcLines.push(line);
    }

    const iceGeo = new THREE.OctahedronGeometry(0.12, 0);
    const iceMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.88 });
    this.sharedGeos.push(iceGeo);
    this.sharedMats.push(iceMat);
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(iceGeo, iceMat);
      m.visible = false;
      this.scene.add(m);
      this.freezeCrystalPool.push(m);
    }

    // 3D Atmospheric Weather Particles (Snow + Slanted 3D Rain Streaks)
    const weatherCount = 220;
    this.weatherPositions = new Float32Array(weatherCount * 3);
    for (let i = 0; i < weatherCount; i++) {
      this.weatherPositions[i * 3] = (Math.random() - 0.5) * 26;
      this.weatherPositions[i * 3 + 1] = Math.random() * 12;
      this.weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 26;
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(this.weatherPositions, 3));
    this.sharedGeos.push(wGeo);
    this.weatherMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.22,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.sharedMats.push(this.weatherMat);
    this.weatherParticles = new THREE.Points(wGeo, this.weatherMat);
    this.weatherParticles.visible = false;
    this.weatherParticles.frustumCulled = false;
    this.scene.add(this.weatherParticles);

    const rainCount = 260;
    this.rainPositions = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 24;
      const ry = Math.random() * 12;
      const rz = (Math.random() - 0.5) * 24;
      this.rainPositions[i * 6] = rx;
      this.rainPositions[i * 6 + 1] = ry;
      this.rainPositions[i * 6 + 2] = rz;
      this.rainPositions[i * 6 + 3] = rx - 0.14;
      this.rainPositions[i * 6 + 4] = ry + 0.65;
      this.rainPositions[i * 6 + 5] = rz;
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    this.sharedGeos.push(rGeo);
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    this.sharedMats.push(this.rainMat);
    this.rainLines = new THREE.LineSegments(rGeo, this.rainMat);
    this.rainLines.visible = false;
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);

    // Pooled 3D Water Particles (foam sparkles & splash droplets via single InstancedMesh draw call)
    const wpGeo = new THREE.OctahedronGeometry(0.08, 0);
    const wpMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.sharedGeos.push(wpGeo);
    this.sharedMats.push(wpMat);
    this.waterParticleInstanced = new THREE.InstancedMesh(wpGeo, wpMat, 220);
    this.waterParticleInstanced.count = 0;
    this.waterParticleInstanced.frustumCulled = false;
    this.scene.add(this.waterParticleInstanced);
    for (let i = 0; i < 220; i++) {
      this.waterParticlesState.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        kind: 'foam',
      });
    }

    // Pooled Water Light Reflection Shimmer Pools (28) & Volumetric Light Halos (12)
    const reflGeo = new THREE.PlaneGeometry(2.9, 1.35);
    reflGeo.rotateX(-Math.PI / 2);
    const bounceRingGeo = new THREE.RingGeometry(0.42, 0.95, 24);
    bounceRingGeo.rotateX(-Math.PI / 2);
    this.sharedGeos.push(reflGeo, bounceRingGeo);

    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.reflectionTex,
        color: 0xfde68a,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.sharedMats.push(mat);
      const mesh = new THREE.Mesh(reflGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 3;
      this.scene.add(mesh);
      this.waterReflectPool.push({ mesh, mat });
    }

    for (let i = 0; i < 28; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.reflectionTex,
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.sharedMats.push(mat);
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.scene.add(sprite);

      const ringMat = new THREE.MeshBasicMaterial({
        map: this.reflectionTex,
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.sharedMats.push(ringMat);
      const ring = new THREE.Mesh(bounceRingGeo, ringMat);
      ring.visible = false;
      this.scene.add(ring);
      this.lightHaloPool.push({ sprite, mat, ring, ringMat });
    }

    // Track architectural stone/roof materials for smooth rain & storm wet highlights (Stage 3)
    const trackWetArch = (mat: THREE.MeshStandardMaterial) => {
      this.wettableArchMats.push({
        mat,
        baseRough: mat.roughness,
        baseMetal: mat.metalness,
      });
    };
    trackWetArch(this.materialBank.stoneWallMat);
    trackWetArch(this.materialBank.fortressStoneMat);
    trackWetArch(this.materialBank.fortressDarkStoneMat);
    trackWetArch(this.materialBank.blueRoofMat);
    trackWetArch(this.materialBank.redRoofMat);
    trackWetArch(this.materialBank.greenRoofMat);

    // Relva ao redor do herói, fixa no mundo (ver GrassField)
    const floraCount = this.isSoftwareGl ? 196 : 1024;
    const floraPos = new Float32Array([
      // 5 wide organic curved blades radiating outward for rich lush density
      -0.22, 0, 0, -0.02, 0, 0.04, -0.26, 0.56, 0.09,
      0.02, 0, -0.04, 0.22, 0, 0, 0.25, 0.54, -0.07,
      -0.1, 0, -0.18, 0.08, 0, -0.14, 0.02, 0.68, -0.26,
      -0.08, 0, 0.14, 0.1, 0, 0.18, -0.05, 0.62, 0.26,
      -0.09, 0, -0.02, 0.09, 0, 0.02, 0.02, 0.72, 0.03,
    ]);
    const floraGeo = new THREE.BufferGeometry();
    floraGeo.setAttribute('position', new THREE.BufferAttribute(floraPos, 3));
    floraGeo.computeVertexNormals();
    const floraMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.04,
      emissive: 0x0f172a,
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    });
    this.sharedGeos.push(floraGeo);
    this.sharedMats.push(floraMat);
    this.ambientFloraInstanced = new THREE.InstancedMesh(floraGeo, floraMat, floraCount);
    this.ambientFloraInstanced.frustumCulled = false;
    this.ambientFloraInstanced.renderOrder = 2;
    for (let i = 0; i < floraCount; i++) {
      const ang = (i * 2.3999632) % (Math.PI * 2); // golden-angle spiral distribution
      const rad = 2.0 + Math.sqrt((i + 1) / floraCount) * 20.5;
      this.ambientFloraSeeds.push({
        ox: Math.cos(ang) * rad,
        oz: Math.sin(ang) * rad,
        phase: (i * 0.71) % (Math.PI * 2),
        scale: 0.78 + (i % 5) * 0.16,
        kind: i % 4,
      });
      this.ambientFloraColor.setHex(0x86efac);
      this.ambientFloraInstanced.setColorAt(i, this.ambientFloraColor);
    }
    if (this.ambientFloraInstanced.instanceColor) {
      this.ambientFloraInstanced.instanceColor.needsUpdate = true;
    }
    this.overworldGroup.add(this.ambientFloraInstanced);

    // Stage 5: Volumetric God-Ray Light Shafts (7 wide diagonal beams crossing right through the camera view!)
    const shaftTex = createVolumetricShaftTexture();
    this.extraTextures.push(shaftTex);
    const rayShaftGeo = new THREE.PlaneGeometry(6.2, 16.0);
    this.sharedGeos.push(rayShaftGeo);
    const rayOffsets: Array<[number, number, number, number]> = [
      [-10, -4.5, 1.0, 1.0],
      [-4.2, -6.0, 0.92, 0.98],
      [1.8, -4.8, 1.15, 1.06],
      [7.8, -3.5, 0.96, 0.98],
      [-6.8, 0.5, 0.88, 0.92],
      [4.5, 1.2, 1.05, 0.95],
      [11.2, -1.0, 0.9, 1.0],
    ];
    for (let i = 0; i < rayOffsets.length; i++) {
      const [ox, oz, sx, sy] = rayOffsets[i];
      const mat = new THREE.MeshBasicMaterial({
        map: shaftTex,
        color: 0xfde68a,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.sharedMats.push(mat);
      const mesh = new THREE.Mesh(rayShaftGeo, mat);
      mesh.renderOrder = 6;
      mesh.rotation.order = 'YXZ';
      this.scene.add(mesh);
      this.godRayPool.push({
        mesh,
        mat,
        ox,
        oz,
        phase: i * 1.13,
        scaleX: sx,
        scaleY: sy,
      });
    }

    // Stage 5: Soft Drifting Ground Mist Banks (6 wide atmospheric fog ribbons over rivers, ruins & forests)
    const mistGeo = new THREE.PlaneGeometry(1, 1);
    mistGeo.rotateX(-Math.PI / 2);
    this.sharedGeos.push(mistGeo);
    const mistOffsets: Array<[number, number, number]> = [
      [-9, -6, 13],
      [2, -8, 15],
      [10, -3, 12],
      [-5, 3, 14],
      [6, 4, 13],
      [0, -1, 11],
    ];
    for (let i = 0; i < mistOffsets.length; i++) {
      const [ox, oz, sc] = mistOffsets[i];
      const mat = new THREE.MeshBasicMaterial({
        map: this.reflectionTex,
        color: 0xcbd5e1,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      });
      this.sharedMats.push(mat);
      const mesh = new THREE.Mesh(mistGeo, mat);
      mesh.renderOrder = 4;
      this.scene.add(mesh);
      this.mistPool.push({
        mesh,
        mat,
        ox,
        oz,
        phase: i * 1.37,
        baseScale: sc,
      });
    }

    // Stage 5: Regional Suspended Ambient Motes (vibrant sakura petals, pollen, spores, embers, frost, crimson ash)
    const moteTex = createAmbientMoteTexture();
    this.extraTextures.push(moteTex);
    this.moteMaxCount = this.isSoftwareGl ? 96 : 196;
    this.motePositions = new Float32Array(this.moteMaxCount * 3);
    this.moteSeeds = new Float32Array(this.moteMaxCount * 3);
    this.moteColors = new Float32Array(this.moteMaxCount * 3);
    for (let i = 0; i < this.moteMaxCount; i++) {
      this.motePositions[i * 3] = (Math.random() - 0.5) * 32;
      this.motePositions[i * 3 + 1] = 0.4 + Math.random() * 8.2;
      this.motePositions[i * 3 + 2] = (Math.random() - 0.5) * 28;
      this.moteSeeds[i * 3] = Math.random() * Math.PI * 2;
      this.moteSeeds[i * 3 + 1] = 0.55 + Math.random() * 1.1;
      this.moteSeeds[i * 3 + 2] = i % 2;
      this.moteColors[i * 3] = 1;
      this.moteColors[i * 3 + 1] = 0.96;
      this.moteColors[i * 3 + 2] = 0.72;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(this.motePositions, 3));
    moteGeo.setAttribute('color', new THREE.BufferAttribute(this.moteColors, 3));
    this.moteMat = new THREE.PointsMaterial({
      map: moteTex,
      size: 0.36,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.sharedGeos.push(moteGeo);
    this.sharedMats.push(this.moteMat);
    this.moteParticles = new THREE.Points(moteGeo, this.moteMat);
    this.moteParticles.frustumCulled = false;
    this.moteParticles.renderOrder = 7;
    this.scene.add(this.moteParticles);

    // Pooled True 3D Arrows (Wooden Shaft + Glowing Tip + Fletching, local +Z forward!)
    const shaftGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.72, 6);
    shaftGeo.rotateX(Math.PI / 2);
    const headGeo = new THREE.ConeGeometry(0.068, 0.2, 6);
    headGeo.rotateX(Math.PI / 2);
    const fletchGeo = new THREE.BoxGeometry(0.11, 0.015, 0.16);
    const shaftMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 });
    this.sharedGeos.push(shaftGeo, headGeo, fletchGeo);
    this.sharedMats.push(shaftMat);
    for (let i = 0; i < 24; i++) {
      const group = new THREE.Group();
      const shaft = new THREE.Mesh(shaftGeo, shaftMat);
      const tipMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const fletchMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      this.sharedMats.push(tipMat, fletchMat);
      const head = new THREE.Mesh(headGeo, tipMat);
      head.position.z = 0.42;
      const fletchA = new THREE.Mesh(fletchGeo, fletchMat);
      fletchA.position.z = -0.32;
      const fletchB = new THREE.Mesh(fletchGeo, fletchMat);
      fletchB.rotation.z = Math.PI * 0.5;
      fletchB.position.z = -0.32;
      group.add(shaft, head, fletchA, fletchB);
      group.visible = false;
      this.scene.add(group);
      this.arrow3dPool.push({ group, tipMat, fletchMat });
    }

    // Pre-allocate 18 Pooled 3D Loot Drop Orbs + Rarity Light Pillars
    const lootOrbGeo = new THREE.OctahedronGeometry(0.18, 0);
    const lootBeamGeo = new THREE.CylinderGeometry(0.055, 0.16, 1.1, 8, 1, true);
    lootBeamGeo.translate(0, 0.55, 0);
    this.sharedGeos.push(lootOrbGeo, lootBeamGeo);
    for (let i = 0; i < 18; i++) {
      const group = new THREE.Group();
      const orbMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.72,
        roughness: 0.22,
        metalness: 0.75,
      });
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.sharedMats.push(orbMat, beamMat);
      const orb = new THREE.Mesh(lootOrbGeo, orbMat);
      orb.castShadow = true;
      const beam = new THREE.Mesh(lootBeamGeo, beamMat);
      group.add(orb, beam);
      group.visible = false;
      this.scene.add(group);
      this.lootDropPool.push({ group, orb, orbMat, beam, beamMat });
    }

    // Pre-allocate Pooled 3D Elemental Fruit & Stand VFX (Flames, Sky Lightning Bolts, Shockwave Torus Rings)
    const flameConeGeo = new THREE.ConeGeometry(0.45, 1.9, 8, 1, true);
    flameConeGeo.translate(0, 0.95, 0);
    const vfxRingGeo = new THREE.TorusGeometry(1.0, 0.085, 8, 32);
    vfxRingGeo.rotateX(Math.PI * 0.5);
    this.sharedGeos.push(flameConeGeo, vfxRingGeo);
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.sharedMats.push(mat);
      const mesh = new THREE.Mesh(flameConeGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.fruitFlamePool.push({ mesh, mat });
    }
    for (let i = 0; i < 8; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 5.2, 0),
        new THREE.Vector3(0.25, 3.6, 0.1),
        new THREE.Vector3(-0.22, 1.9, -0.15),
        new THREE.Vector3(0, 0.05, 0),
      ]);
      const mat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.95,
      });
      this.sharedGeos.push(geo);
      this.sharedMats.push(mat);
      const line = new THREE.Line(geo, mat);
      line.visible = false;
      this.scene.add(line);
      this.fruitBoltPool.push({ line, mat });
    }
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.sharedMats.push(mat);
      const mesh = new THREE.Mesh(vfxRingGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.fruitRingPool.push({ mesh, mat });
    }
    const markDisc = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
    const markEdge = new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2);
    this.sharedGeos.push(markDisc, markEdge);
    for (let i = 0; i < 24; i++) {
      const make = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
      const edge = make();
      const core = make();
      const group = new THREE.Group();
      const disc = new THREE.Mesh(markDisc, core);
      group.add(new THREE.Mesh(markEdge, edge), disc);
      group.visible = false;
      this.scene.add(group);
      this.groundMarkPool.push({ group, edge, core, disc });
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.tick();
  }

  public resize(w: number, h: number): void {
    if (this.disposed) return;
    const width = Math.max(320, w);
    const height = Math.max(240, h);
    this.lastW = width;
    this.lastH = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.postFx.resize(width, height);
  }

  public resetGraphicsMemory(): void {
    if (this.disposed) return;
    try {
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
      this.renderer.renderLists.dispose();
      this.renderer.setRenderTarget(null);
      this.postFx.reset();
      this.setGraphicsQuality(this.graphicsQuality);
      this.camera.updateProjectionMatrix();
    } catch {
      // Ignore transient WebGL reset errors if context is re-initializing
    }
  }

  /** Fração (0..1) do caminho entre o herói e a câmera que está livre de paredes. */
  private cameraFreeFraction(
    st: World3DSyncState,
    px: number,
    pz: number,
    camX: number,
    camZ: number,
    indoors: boolean
  ): number {
    const layout = indoors ? st.activeLayout : null;
    const buildings: Array<{ x: number; z: number }> = [];
    if (!indoors) {
      for (const p of st.props) {
        if (!ARCHITECTURAL_PROPS.has(p.kind)) continue;
        const x = p.sprite.x * PX_TO_3D;
        const z = p.sprite.y * PX_TO_3D;
        if (Math.abs(x - px) < 8 && Math.abs(z - pz) < 8) buildings.push({ x, z });
      }
    }
    for (let i = 2; i <= 12; i++) {
      const t = i / 12;
      const x = px + (camX - px) * t;
      const z = pz + (camZ - pz) * t;
      let blocked = buildings.some((b) => Math.abs(x - b.x) < 1.6 && Math.abs(z - b.z) < 1.2);
      if (layout) {
        const tx = Math.floor((x / PX_TO_3D - layout.originPxX) / layout.tileSize);
        const ty = Math.floor((z / PX_TO_3D - layout.originPxY) / layout.tileSize);
        blocked = tx < 0 || ty < 0 || tx >= layout.cols || ty >= layout.rows || Boolean(layout.solid[ty]?.[tx]);
      }
      if (blocked) return Math.max(0.25, (i - 1) / 12);
    }
    return 1;
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.graphicsQuality = quality;
    const profile = resolveGraphicsQualityProfile(
      quality,
      window.devicePixelRatio || 1,
      this.isSoftwareGl,
      this.isMobile
    );
    this.renderer.setPixelRatio(profile.dprCap);

    this.renderer.shadowMap.enabled = profile.shadowsEnabled;
    this.sunLight.castShadow = profile.shadowsEnabled;
    if (this.currentShadowMapSize !== profile.shadowMapSize) {
      this.currentShadowMapSize = profile.shadowMapSize;
      this.sunLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
    this.sunLight.shadow.camera.left = -profile.shadowFrustumHalf;
    this.sunLight.shadow.camera.right = profile.shadowFrustumHalf;
    this.sunLight.shadow.camera.top = profile.shadowFrustumHalf;
    this.sunLight.shadow.camera.bottom = -profile.shadowFrustumHalf;
    this.sunLight.shadow.camera.updateProjectionMatrix();

    this.skyDome.mesh.visible = profile.skyDomeEnabled;
    this.postFx.configure(profile, this.lastW, this.lastH);

    if (this.grassTuftInstanced && this.grassTuftMaxCount > 0) {
      const grassOn = !this.isSoftwareGl && profile.floraRatio > 0;
      this.grassTuftInstanced.visible = grassOn;
      this.grassTuftInstanced.count = !grassOn
        ? 0
        : Math.floor(this.grassTuftMaxCount * profile.floraRatio);
    }
    this.ambientFloraInstanced.visible = profile.floraRatio > 0;
    this.ambientFloraInstanced.count = Math.floor(
      this.ambientFloraSeeds.length * profile.floraRatio
    );
    this.moteParticles.visible = quality !== 'low';
    const raysAllowed = quality !== 'low';
    for (const r of this.godRayPool) {
      if (!raysAllowed) r.mesh.visible = false;
    }
    this.resize(this.lastW, this.lastH);
  }


  /**
   * Raycasts screen pointer coordinates (CSS px relative to viewport) onto the y = 0 3D ground plane,
   * returning Phaser world pixel coordinates { x, y }.
   */
  public screenToWorldPx(clientX: number, clientY: number): { x: number; y: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.rayNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.rayNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.rayNdc, this.camera);

    const hit = this.raycaster.ray.intersectPlane(this.groundPlane, this.rayHit);
    if (!hit) {
      const fallback = intersectRayWithHorizontalPlane(
        this.camera.position,
        this.raycaster.ray.direction,
        0
      );
      if (!fallback) return null;
      return { x: fallback.x * TILE_SIZE, y: fallback.z * TILE_SIZE };
    }
    return { x: hit.x * TILE_SIZE, y: hit.z * TILE_SIZE };
  }

  public updateSync(state: World3DSyncState): void {
    this.syncState = state;
  }

  public getLastSyncState(): World3DSyncState | null {
    return this.syncState;
  }

  public spawnSlashPulse(x: number, y: number, angle: number, color: number, scale = 1.0): void {
    const slot = this.slashPool.find((s) => !s.active) ?? this.slashPool[0];
    slot.active = {
      x,
      y,
      angle,
      color,
      scale,
      ttl: 0.28,
      maxTtl: 0.28,
    };
    slot.mat.color.setHex(color);
    slot.mesh.visible = true;
    // Trigger AAA shockwave ring, ember sparks, GSAP camera recoil, FOV snap & chromatic pulse
    this.combatVfx.spawnImpactBurst(x * PX_TO_3D, 0.25, y * PX_TO_3D, color, Math.min(1.6, Math.max(0.65, scale)));
  }

  private getBaseCanvasTexture(phaserScene: Phaser.Scene, key: string): THREE.CanvasTexture | null {
    const cached = this.baseTextureCache.get(key);
    if (cached) return cached;
    if (!phaserScene.textures.exists(key)) return null;
    const src = phaserScene.textures.get(key).getSourceImage() as HTMLCanvasElement | HTMLImageElement | undefined;
    if (!src) return null;
    const tex = new THREE.CanvasTexture(src as HTMLCanvasElement);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    this.baseTextureCache.set(key, tex);
    return tex;
  }

  private createUVTextureForSprite(phaserScene: Phaser.Scene, key: string): THREE.Texture | null {
    const base = this.getBaseCanvasTexture(phaserScene, key);
    if (!base) return null;
    const uvTex = base.clone();
    uvTex.version = Math.max(1, base.version);
    return uvTex;
  }

  private syncSpriteMeshFrame(
    phaserScene: Phaser.Scene,
    spr: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image,
    mesh: THREE.Mesh,
    mat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial,
    currentTexKey: string,
    currentTex: THREE.Texture | null,
    originAnchorY?: number
  ): { texKey: string; tex: THREE.Texture | null; w3d: number; h3d: number } {
    const frame = spr.frame;
    if (!frame) return { texKey: currentTexKey, tex: currentTex, w3d: 1, h3d: 1 };
    const key = frame.texture.key;
    let tex = currentTex;
    let outKey = currentTexKey;
    if (outKey !== key || !tex) {
      tex?.dispose();
      tex = this.createUVTextureForSprite(phaserScene, key);
      outKey = key;
      mat.map = tex;
      mat.needsUpdate = true;
    }

    const imgEl = tex?.image as { width?: number; height?: number } | undefined;
    const sw = frame.source?.width || imgEl?.width || frame.cutWidth;
    const sh = frame.source?.height || imgEl?.height || frame.cutHeight;
    if (tex && sw > 0 && sh > 0) {
      const u0 = frame.cutX / sw;
      const v0 = 1 - (frame.cutY + frame.cutHeight) / sh;
      const uw = frame.cutWidth / sw;
      const vh = frame.cutHeight / sh;
      const flipX = Boolean((spr as Phaser.GameObjects.Sprite).flipX);
      if (flipX) {
        tex.repeat.set(-uw, vh);
        tex.offset.set(u0 + uw, v0);
      } else {
        tex.repeat.set(uw, vh);
        tex.offset.set(u0, v0);
      }
    }

    const w3d = frame.cutWidth * Math.abs(spr.scaleX) * PX_TO_3D;
    const h3d = frame.cutHeight * Math.abs(spr.scaleY) * PX_TO_3D;
    mesh.scale.set(w3d, h3d, 1);

    const anchor = originAnchorY ?? spr.originY;
    mesh.position.y = -(1 - anchor) * h3d + 0.02;
    return { texKey: outKey, tex, w3d, h3d };
  }

  private getSurfaceHeightAt3D(st: World3DSyncState, wx3d: number, wz3d: number): number {
    if (st.inDungeon || st.inInterior) return 0;
    const tx = Math.max(0, Math.min(MAP_COLS - 1, Math.floor(wx3d)));
    const ty = Math.max(0, Math.min(MAP_ROWS - 1, Math.floor(wz3d)));
    const tile = st.worldData.tiles[ty]?.[tx];
    if (tile === 'bridge') return BRIDGE_DECK_Y;
    if (tile === 'water' || tile === 'lava') return -0.18;
    return computeTerrainReliefY(st.worldData.tiles, wx3d, wz3d);
  }

  private getVertexElevation(tiles: EldoriaWorldData['tiles'], gx: number, gz: number): number {
    let waterCount = 0;
    let cliffCount = 0;
    const rows = tiles.length;
    const cols = rows > 0 ? tiles[0].length : 0;
    for (let dz = -1; dz <= 0; dz++) {
      const ty = Math.max(0, Math.min(rows - 1, gz + dz));
      for (let dx = -1; dx <= 0; dx++) {
        const tx = Math.max(0, Math.min(cols - 1, gx + dx));
        const t = tiles[ty]?.[tx];
        // Both 'water' and 'bridge' sink the riverbed below so water visibly flows under elevated 3D bridges!
        if (t === 'water' || t === 'bridge' || t === 'lava') waterCount++;
        else if (t === 'cliff') cliffCount++;
      }
    }
    if (waterCount === 4) return -0.58;
    if (waterCount === 3) return -0.36;
    if (waterCount === 2) return -0.18;
    const hillY = computeTerrainReliefY(tiles, gx + 0.5, gz + 0.5);
    if (waterCount === 1) return hillY * 0.28;
    if (cliffCount === 4) return 0.44 + hillY * 0.55;
    if (cliffCount >= 2) return 0.2 + hillY * 0.65;
    return hillY;
  }

  /** Vértice entre terra e líquido (pontes ficam retas, as tábuas precisam encaixar). */
  private isShoreVertex(tiles: EldoriaWorldData['tiles'], gx: number, gz: number): boolean {
    let wet = 0;
    for (let dz = -1; dz <= 0; dz++)
      for (let dx = -1; dx <= 0; dx++) {
        const t = tiles[gz + dz]?.[gx + dx];
        if (t === 'bridge') return false;
        if (t === 'water' || t === 'lava') wet++;
      }
    return wet > 0 && wet < 4;
  }

  private ensureOverworldGround(st: World3DSyncState): void {
    if (!this.riverDetailBuilt) {
      this.ensureOverworldRiverAndRocks(st);
    }
    const tilesCols = Math.ceil(MAP_COLS / WORLD_CHUNK_GRID);
    const tilesRows = Math.ceil(MAP_ROWS / WORLD_CHUNK_GRID);
    const chunkSpanW = tilesCols * TILE_SIZE * PX_TO_3D;
    const chunkSpanH = tilesRows * TILE_SIZE * PX_TO_3D;
    const loadRadius = this.isSoftwareGl ? 60 : 92;

    for (const chunkKey of GROUND_CHUNK_KEYS) {
      if (this.builtGroundChunkKeys.has(chunkKey)) continue;
      if (!st.phaserScene.textures.exists(chunkKey)) continue;

      const parts = chunkKey.split('_');
      const row = Number(parts[2] ?? 0);
      const col = Number(parts[3] ?? 0);
      const startTx = col * tilesCols;
      const startTy = row * tilesRows;
      const cw = Math.min(tilesCols, MAP_COLS - startTx);
      const ch = Math.min(tilesRows, MAP_ROWS - startTy);
      const centerX = col * chunkSpanW + cw * 0.5;
      const centerZ = row * chunkSpanH + ch * 0.5;
      const halfSpan = Math.max(cw, ch) * 0.5;
      if (
        Math.abs(centerX - this.smoothCamLook.x) > halfSpan + loadRadius ||
        Math.abs(centerZ - this.smoothCamLook.z) > halfSpan + loadRadius
      ) {
        continue;
      }

      const rawTex = this.getBaseCanvasTexture(st.phaserScene, chunkKey);
      if (!rawTex) continue;
      this.builtGroundChunkKeys.add(chunkKey);
      if (this.isSoftwareGl) {
        rawTex.minFilter = THREE.LinearFilter;
        rawTex.magFilter = THREE.NearestFilter;
        rawTex.generateMipmaps = false;
        rawTex.anisotropy = 1;
      } else {
        rawTex.minFilter = THREE.LinearMipmapLinearFilter;
        rawTex.magFilter = THREE.NearestFilter;
        rawTex.generateMipmaps = true;
        rawTex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      }
      rawTex.needsUpdate = true;

      const step = this.isSoftwareGl ? 2 : 1;
      const segX = Math.max(1, Math.round(cw / step));
      const segZ = Math.max(1, Math.round(ch / step));
      const geo = new THREE.PlaneGeometry(cw, ch, segX, segZ);
      geo.rotateX(-Math.PI / 2);

      // Displace vertex elevation for deep sunken riverbeds & diverse biome hills
      const pos = geo.attributes.position as THREE.BufferAttribute;
      for (let vi = 0; vi < pos.count; vi++) {
        const gx = Math.round(centerX + pos.getX(vi));
        const gz = Math.round(centerZ + pos.getZ(vi));
        let elevation = this.getVertexElevation(st.worldData.tiles, gx, gz);
        if (this.isShoreVertex(st.worldData.tiles, gx, gz)) {
          const jitter = shoreJitter(gx, gz);
          pos.setX(vi, pos.getX(vi) + jitter.x);
          pos.setZ(vi, pos.getZ(vi) + jitter.z);
          elevation += jitter.y;
        }
        pos.setY(vi, elevation);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        map: rawTex,
        bumpMap: this.isSoftwareGl ? null : this.surfaceBumps.stoneBump,
        bumpScale: 0.042,
        color: 0xffffff,
        roughness: 0.88,
        metalness: 0.03,
      });
      this.sharedGeos.push(geo);
      this.sharedMats.push(mat);
      this.groundChunkMats.push({ mat, baseRough: 0.88, baseMetal: 0.03 });
      this.medievalGround.apply(mat, st.worldData.tiles);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = !this.isSoftwareGl;
      mesh.position.set(centerX, 0, centerZ);
      this.overworldGroup.add(mesh);
      this.groundChunkMeshes.push({ mesh, cx: centerX, cz: centerZ, halfSpan });
    }
  }

  private ensureOverworldRiverAndRocks(st: World3DSyncState): void {
    this.riverDetailBuilt = true;
    const tiles = st.worldData.tiles;
    const rows = tiles.length;
    const cols = rows > 0 ? tiles[0].length : 0;

    const waterMat = createLiquidMaterial('water', this.liquidUniforms);
    const lavaMat = createLiquidMaterial('lava', this.liquidUniforms);
    this.sharedMats.push(waterMat, lavaMat);
    const liquidMap = buildLiquidMap(tiles);
    const liquidDist = shoreDistance(liquidMap, cols);
    const banks = shoreRing(liquidMap, cols);
    const liquidSub = this.isSoftwareGl || isLikelyMobile() ? 1 : 2;
    this.liquidFx = new LiquidFx(liquidMap, cols);
    this.overworldGroup.add(this.liquidFx.root);
    for (const spot of st.worldData.animatedSpots) {
      if (spot.kind !== 'waterfall') continue;
      const fall = createWaterfall(spot.tx + 0.5, spot.ty + 0.5, this.liquidUniforms, this.isSoftwareGl || this.isMobile ? '1k' : '2k');
      this.waterfallGroups.push(fall);
      this.overworldGroup.add(fall);
    }

    const bridgeWoodMat = new THREE.MeshStandardMaterial({
      color: 0x8b5a2b,
      bumpMap: this.surfaceBumps.woodBump,
      bumpScale: 0.04,
      roughness: 0.82,
      metalness: 0.05,
    });
    const bridgeRailMat = new THREE.MeshStandardMaterial({
      color: 0x5c3a1b,
      bumpMap: this.surfaceBumps.woodBump,
      bumpScale: 0.04,
      roughness: 0.85,
      metalness: 0.06,
    });
    const bridgeShadowMat = new THREE.MeshBasicMaterial({
      color: 0x051424,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.sharedMats.push(bridgeWoodMat, bridgeRailMat, bridgeShadowMat);

    // Bucket water, bridges & riverbed rocks across WORLD_CHUNK_GRID x WORLD_CHUNK_GRID chunks for 60+ FPS culling!
    const chunkCols = Math.ceil(cols / WORLD_CHUNK_GRID);
    const chunkRows = Math.ceil(rows / WORLD_CHUNK_GRID);
    const rockTransforms: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; color: number }> = [];

    for (let cr = 0; cr < WORLD_CHUNK_GRID; cr++) {
      for (let cc = 0; cc < WORLD_CHUNK_GRID; cc++) {
        const txStart = cc * chunkCols;
        const tyStart = cr * chunkRows;
        const txEnd = Math.min(cols, txStart + chunkCols);
        const tyEnd = Math.min(rows, tyStart + chunkRows);
        const cx = (txStart + txEnd) * 0.5;
        const cz = (tyStart + tyEnd) * 0.5;
        const halfSpan = Math.max(txEnd - txStart, tyEnd - tyStart) * 0.5;

        const waterCells: number[] = [];
        const lavaCells: number[] = [];

        const bPlanks: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
        const bRails: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
        const bShadows: Array<{ x: number; z: number }> = [];

        for (let ty = tyStart; ty < tyEnd; ty++) {
          for (let tx = txStart; tx < txEnd; tx++) {
            const t = tiles[ty][tx];
            if (t !== 'water' && t !== 'bridge' && t !== 'lava') {
              const bank = banks[ty * cols + tx];
              if (bank) (bank === 2 ? lavaCells : waterCells).push(tx, ty);
              continue;
            }
            const lava = liquidMap[ty * cols + tx] === 2;
            (lava ? lavaCells : waterCells).push(tx, ty);
            if (t === 'lava') continue;

            if (t === 'bridge') {
              // Build true elevated 3D planked bridge hovering cleanly over water (y = +0.26 deck)!
              const northB = tiles[ty - 1]?.[tx] === 'bridge';
              const southB = tiles[ty + 1]?.[tx] === 'bridge';
              const westB = tiles[ty]?.[tx - 1] === 'bridge';
              const eastB = tiles[ty]?.[tx + 1] === 'bridge';
              const isVerticalRun = (northB || southB) && !(westB && eastB);
              const px = tx + 0.5;
              const pz = ty + 0.5;
              bShadows.push({ x: px, z: pz });

              // 3 snug warm-oak planks per tile with crisp shadow slots so water gleams beneath
              for (const off of [-0.33, 0, 0.33]) {
                if (isVerticalRun) {
                  bPlanks.push({ x: px, y: BRIDGE_DECK_Y - 0.03, z: pz + off, sx: 0.96, sy: 0.065, sz: 0.29 });
                } else {
                  bPlanks.push({ x: px + off, y: BRIDGE_DECK_Y - 0.03, z: pz, sx: 0.29, sy: 0.065, sz: 0.96 });
                }
              }

              // Outer-edge-only guardrails, stringers & submerged pilings (never clutter interior deck rows)
              if (isVerticalRun) {
                if (!westB) {
                  bRails.push({ x: px - 0.45, y: BRIDGE_DECK_Y - 0.08, z: pz, sx: 0.1, sy: 0.08, sz: 1.0 });
                  bRails.push({ x: px - 0.46, y: BRIDGE_DECK_Y + 0.24, z: pz, sx: 0.06, sy: 0.05, sz: 1.0 });
                  bRails.push({ x: px - 0.46, y: -0.08, z: pz, sx: 0.09, sy: 0.84, sz: 0.09 });
                }
                if (!eastB) {
                  bRails.push({ x: px + 0.45, y: BRIDGE_DECK_Y - 0.08, z: pz, sx: 0.1, sy: 0.08, sz: 1.0 });
                  bRails.push({ x: px + 0.46, y: BRIDGE_DECK_Y + 0.24, z: pz, sx: 0.06, sy: 0.05, sz: 1.0 });
                  bRails.push({ x: px + 0.46, y: -0.08, z: pz, sx: 0.09, sy: 0.84, sz: 0.09 });
                }
              } else {
                if (!northB) {
                  bRails.push({ x: px, y: BRIDGE_DECK_Y - 0.08, z: pz - 0.45, sx: 1.0, sy: 0.08, sz: 0.1 });
                  bRails.push({ x: px, y: BRIDGE_DECK_Y + 0.24, z: pz - 0.46, sx: 1.0, sy: 0.05, sz: 0.06 });
                  bRails.push({ x: px, y: -0.08, z: pz - 0.46, sx: 0.09, sy: 0.84, sz: 0.09 });
                }
                if (!southB) {
                  bRails.push({ x: px, y: BRIDGE_DECK_Y - 0.08, z: pz + 0.45, sx: 1.0, sy: 0.08, sz: 0.1 });
                  bRails.push({ x: px, y: BRIDGE_DECK_Y + 0.24, z: pz + 0.46, sx: 1.0, sy: 0.05, sz: 0.06 });
                  bRails.push({ x: px, y: -0.08, z: pz + 0.46, sx: 0.09, sy: 0.84, sz: 0.09 });
                }
              }
            } else {
              // Riverbed & shore stones
              const h = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
              const nTile = tiles[ty - 1]?.[tx];
              const sTile = tiles[ty + 1]?.[tx];
              const wTile = tiles[ty]?.[tx - 1];
              const eTile = tiles[ty]?.[tx + 1];
              const landN = nTile !== 'water' && nTile !== 'bridge';
              const landS = sTile !== 'water' && sTile !== 'bridge';
              const landW = wTile !== 'water' && wTile !== 'bridge';
              const landE = eTile !== 'water' && eTile !== 'bridge';
              const touchesLand = landN || landS || landW || landE;
              if (touchesLand && h % 4 === 0 && rockTransforms.length < 1800) {
                const s = 0.34 + ((h >> 3) % 18) * 0.015;
                rockTransforms.push({
                  x: tx + 0.25 + ((h >> 5) % 50) * 0.01,
                  y: -0.15,
                  z: ty + 0.25 + ((h >> 9) % 50) * 0.01,
                  sx: s * 1.6,
                  sy: s * 0.44,
                  sz: s * 1.35,
                  ry: ((h >> 11) % 628) * 0.01,
                  color: h % 9 === 0 ? 0x365314 : h % 2 === 0 ? 0x475569 : 0x334155,
                });
              } else if (!touchesLand && h % 14 === 0 && rockTransforms.length < 1800) {
                const s = 0.36 + ((h >> 4) % 24) * 0.015;
                rockTransforms.push({
                  x: tx + 0.25 + ((h >> 6) % 50) * 0.01,
                  y: -0.4,
                  z: ty + 0.25 + ((h >> 10) % 50) * 0.01,
                  sx: s * 1.5,
                  sy: s * 0.48,
                  sz: s * 1.3,
                  ry: ((h >> 12) % 628) * 0.01,
                  color: 0x1e293b,
                });
              }
            }
          }
        }

        for (const [cells, mat] of [[waterCells, waterMat], [lavaCells, lavaMat]] as const) {
          if (!cells.length) continue;
          const geo = buildLiquidGeometry(cells, liquidDist, cols, liquidSub);
          this.sharedGeos.push(geo);
          const mesh = new THREE.Mesh(geo, mat);
          mesh.renderOrder = 2;
          this.overworldGroup.add(mesh);
          this.waterChunkMeshes.push({ mesh, cx, cz, halfSpan });
        }

        if (bPlanks.length > 0) {
          const bGroup = new THREE.Group();
          const boxGeo = new THREE.BoxGeometry(1, 1, 1);
          const shadGeo = new THREE.PlaneGeometry(1.06, 1.06);
          shadGeo.rotateX(-Math.PI / 2);
          this.sharedGeos.push(boxGeo, shadGeo);

          const dummy = new THREE.Object3D();
          const plankInst = new THREE.InstancedMesh(boxGeo, bridgeWoodMat, bPlanks.length);
          for (let i = 0; i < bPlanks.length; i++) {
            const bp = bPlanks[i];
            dummy.position.set(bp.x, bp.y, bp.z);
            dummy.scale.set(bp.sx, bp.sy, bp.sz);
            dummy.rotation.set(0, 0, 0);
            dummy.updateMatrix();
            plankInst.setMatrixAt(i, dummy.matrix);
          }
          plankInst.instanceMatrix.needsUpdate = true;
          bGroup.add(plankInst);

          if (bRails.length > 0) {
            const railInst = new THREE.InstancedMesh(boxGeo, bridgeRailMat, bRails.length);
            for (let i = 0; i < bRails.length; i++) {
              const br = bRails[i];
              dummy.position.set(br.x, br.y, br.z);
              dummy.scale.set(br.sx, br.sy, br.sz);
              dummy.updateMatrix();
              railInst.setMatrixAt(i, dummy.matrix);
            }
            railInst.instanceMatrix.needsUpdate = true;
            bGroup.add(railInst);
          }

          const shadInst = new THREE.InstancedMesh(shadGeo, bridgeShadowMat, bShadows.length);
          for (let i = 0; i < bShadows.length; i++) {
            dummy.position.set(bShadows[i].x, -0.128, bShadows[i].z);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            shadInst.setMatrixAt(i, dummy.matrix);
          }
          shadInst.instanceMatrix.needsUpdate = true;
          shadInst.renderOrder = 3;
          bGroup.add(shadInst);

          this.overworldGroup.add(bGroup);
          this.bridgeChunkMeshes.push({ obj: bGroup, cx, cz, halfSpan });
        }
      }
    }

    if (rockTransforms.length > 0) {
      const stoneGeo = new THREE.IcosahedronGeometry(0.48, 1);
      const stoneMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        bumpMap: this.surfaceBumps.stoneBump,
        bumpScale: 0.048,
        roughness: 0.84,
        metalness: 0.05,
      });
      this.sharedGeos.push(stoneGeo);
      this.sharedMats.push(stoneMat);
      const inst = new THREE.InstancedMesh(stoneGeo, stoneMat, rockTransforms.length);
      const dummy = new THREE.Object3D();
      const tmpCol = new THREE.Color();
      for (let i = 0; i < rockTransforms.length; i++) {
        const r = rockTransforms[i];
        dummy.position.set(r.x, r.y, r.z);
        dummy.rotation.set(0.15, r.ry, 0.1);
        dummy.scale.set(r.sx, r.sy, r.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        tmpCol.setHex(r.color);
        inst.setColorAt(i, tmpCol);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      this.overworldGroup.add(inst);
    }

    // Stage 1 & 3: Anime Water Shoreline Foam Strips, Swaying Riverbank Reeds & Floating Lily Pads + Lotus Blossoms
    const foamSpots: Array<{ x: number; z: number; ry: number; sx: number }> = [];
    const reedSpots: Array<{ x: number; y: number; z: number; ry: number; sc: number }> = [];
    const lilySpots: Array<{ x: number; z: number; ry: number; sc: number; hasLotus: boolean }> = [];
    for (let ty = 3; ty < rows - 3; ty += 1) {
      for (let tx = 3; tx < cols - 3; tx += 1) {
        if (tiles[ty]?.[tx] !== 'water') continue;
        const h = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
        const nLand = tiles[ty - 1]?.[tx] !== 'water' && tiles[ty - 1]?.[tx] !== 'bridge';
        const sLand = tiles[ty + 1]?.[tx] !== 'water' && tiles[ty + 1]?.[tx] !== 'bridge';
        const wLand = tiles[ty]?.[tx - 1] !== 'water' && tiles[ty]?.[tx - 1] !== 'bridge';
        const eLand = tiles[ty]?.[tx + 1] !== 'water' && tiles[ty]?.[tx + 1] !== 'bridge';
        if (foamSpots.length < 3600) {
          if (nLand) foamSpots.push({ x: tx + 0.5, z: ty + 0.14, ry: 0, sx: 1.05 });
          if (sLand) foamSpots.push({ x: tx + 0.5, z: ty + 0.86, ry: 0, sx: 1.05 });
          if (wLand) foamSpots.push({ x: tx + 0.14, z: ty + 0.5, ry: Math.PI * 0.5, sx: 1.05 });
          if (eLand) foamSpots.push({ x: tx + 0.86, z: ty + 0.5, ry: Math.PI * 0.5, sx: 1.05 });
        }
        if ((nLand || sLand || wLand || eLand) && h % 3 === 0 && reedSpots.length < 1800) {
          const rx = tx + (wLand ? 0.08 : eLand ? 0.92 : 0.25 + ((h >> 3) % 50) * 0.01);
          const rz = ty + (nLand ? 0.08 : sLand ? 0.92 : 0.25 + ((h >> 5) % 50) * 0.01);
          reedSpots.push({ x: rx, y: -0.1, z: rz, ry: ((h >> 7) % 628) * 0.01, sc: 0.78 + (h % 4) * 0.16 });
        } else if (!nLand && !sLand && !wLand && !eLand && h % 11 === 0 && lilySpots.length < 900) {
          lilySpots.push({
            x: tx + 0.25 + ((h >> 2) % 50) * 0.01,
            z: ty + 0.25 + ((h >> 6) % 50) * 0.01,
            ry: ((h >> 9) % 628) * 0.01,
            sc: 0.75 + (h % 4) * 0.18,
            hasLotus: h % 3 === 0,
          });
        }
      }
    }
    const rDummy = new THREE.Object3D();
    if (foamSpots.length > 0) {
      const foamGeo = new THREE.PlaneGeometry(1.0, 0.24);
      foamGeo.rotateX(-Math.PI / 2);
      const foamMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      });
      this.sharedGeos.push(foamGeo);
      this.sharedMats.push(foamMat);
      const foamInst = new THREE.InstancedMesh(foamGeo, foamMat, foamSpots.length);
      foamInst.renderOrder = 3;
      for (let i = 0; i < foamSpots.length; i++) {
        const fs = foamSpots[i];
        rDummy.position.set(fs.x, -0.106, fs.z);
        rDummy.rotation.set(0, fs.ry, 0);
        rDummy.scale.set(fs.sx, 1, 1);
        rDummy.updateMatrix();
        foamInst.setMatrixAt(i, rDummy.matrix);
      }
      foamInst.instanceMatrix.needsUpdate = true;
      foamInst.computeBoundingSphere();
      this.overworldGroup.add(foamInst);
    }
    if (reedSpots.length > 0) {
      const rPos = new Float32Array([
        -0.08, 0, 0, 0.08, 0, 0, -0.14, 0.78, 0.06,
        0, 0, -0.07, 0.06, 0, 0.07, 0.14, 0.88, -0.08,
        -0.05, 0, 0.05, 0.05, 0, -0.05, 0.02, 0.68, 0.1,
      ]);
      const reedGeo = new THREE.BufferGeometry();
      reedGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
      reedGeo.computeVertexNormals();
      const reedMat = new THREE.MeshStandardMaterial({
        color: 0x3f8f47,
        roughness: 0.78,
        side: THREE.DoubleSide,
      });
      this.sharedGeos.push(reedGeo);
      this.sharedMats.push(reedMat);
      const reedInst = new THREE.InstancedMesh(reedGeo, reedMat, reedSpots.length);
      for (let i = 0; i < reedSpots.length; i++) {
        const rd = reedSpots[i];
        rDummy.position.set(rd.x, rd.y, rd.z);
        rDummy.rotation.set(0, rd.ry, 0);
        rDummy.scale.setScalar(rd.sc);
        rDummy.updateMatrix();
        reedInst.setMatrixAt(i, rDummy.matrix);
      }
      reedInst.instanceMatrix.needsUpdate = true;
      reedInst.computeBoundingSphere();
      this.overworldGroup.add(reedInst);
    }
    if (lilySpots.length > 0) {
      const padGeo = new THREE.CircleGeometry(0.28, 10, 0.25, Math.PI * 1.85);
      padGeo.rotateX(-Math.PI / 2);
      const padMat = new THREE.MeshStandardMaterial({
        color: 0x22863a,
        roughness: 0.55,
        side: THREE.DoubleSide,
      });
      const lotusGeo = new THREE.ConeGeometry(0.1, 0.12, 6);
      lotusGeo.rotateX(Math.PI);
      const lotusMat = new THREE.MeshStandardMaterial({
        color: 0xf9a8d4,
        emissive: 0xbe185d,
        emissiveIntensity: 0.35,
        roughness: 0.4,
      });
      this.sharedGeos.push(padGeo, lotusGeo);
      this.sharedMats.push(padMat, lotusMat);
      const padInst = new THREE.InstancedMesh(padGeo, padMat, lilySpots.length);
      const lotusList = lilySpots.filter((l) => l.hasLotus);
      const lotusInst = new THREE.InstancedMesh(lotusGeo, lotusMat, Math.max(1, lotusList.length));
      for (let i = 0; i < lilySpots.length; i++) {
        const lp = lilySpots[i];
        rDummy.position.set(lp.x, -0.095, lp.z);
        rDummy.rotation.set(0, lp.ry, 0);
        rDummy.scale.setScalar(lp.sc);
        rDummy.updateMatrix();
        padInst.setMatrixAt(i, rDummy.matrix);
      }
      padInst.instanceMatrix.needsUpdate = true;
      padInst.computeBoundingSphere();
      this.overworldGroup.add(padInst);
      if (lotusList.length > 0) {
        for (let i = 0; i < lotusList.length; i++) {
          const lp = lotusList[i];
          rDummy.position.set(lp.x, -0.04, lp.z);
          rDummy.rotation.set(0, lp.ry, 0);
          rDummy.scale.setScalar(lp.sc);
          rDummy.updateMatrix();
          lotusInst.setMatrixAt(i, rDummy.matrix);
        }
        lotusInst.instanceMatrix.needsUpdate = true;
        lotusInst.computeBoundingSphere();
        this.overworldGroup.add(lotusInst);
      }
    }

    // Sculpted 3D Grass Blade Clusters scattered naturally over meadows, bamboo groves, sakura & lavender fields
    const grassPoints: Array<{ x: number; y: number; z: number; ry: number; sc: number; color: number }> = [];
    if (!this.isSoftwareGl && this.graphicsQuality !== 'low') {
      for (let ty = 4; ty < rows - 4 && grassPoints.length < 3600; ty += 2) {
      for (let tx = 4; tx < cols - 4 && grassPoints.length < 3600; tx += 2) {
        const t = tiles[ty]?.[tx];
        if (
          t !== 'grass' &&
          t !== 'flower' &&
          t !== 'dark_grass' &&
          t !== 'bamboo' &&
          t !== 'sakura_grass' &&
          t !== 'lavender'
        ) {
          continue;
        }
        const h = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
        if (h % 4 !== 0) continue;
        const gx = tx + 0.15 + ((h >> 3) % 70) * 0.01;
        const gz = ty + 0.15 + ((h >> 7) % 70) * 0.01;
        const gy = computeTerrainReliefY(tiles, gx, gz);
        grassPoints.push({
          x: gx,
          y: gy,
          z: gz,
          ry: ((h >> 11) % 628) * 0.01,
          sc: 0.72 + ((h >> 5) % 45) * 0.01,
          color:
            t === 'flower'
              ? h % 2 === 0
                ? 0x65d455
                : 0xf9a8d4
              : t === 'sakura_grass'
                ? h % 2 === 0
                  ? 0xf472b6
                  : 0x86efac
                : t === 'lavender'
                  ? h % 2 === 0
                    ? 0xc084fc
                    : 0x7e22ce
                  : t === 'bamboo'
                    ? 0x4d7c0f
                    : t === 'dark_grass'
                      ? 0x1e5c33
                      : 0x3b8f43,
        });
      }
    }
    }
    if (grassPoints.length > 0) {
      // Crossed 3-blade curved organic grass tuft geometry
      const posArr: number[] = [];
      const normArr: number[] = [];
      for (let b = 0; b < 3; b++) {
        const ang = (b / 3) * Math.PI * 2;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const w = 0.055;
        const h = 0.34;
        const lean = 0.07;
        posArr.push(
          -sa * w, 0, ca * w,
          sa * w, 0, -ca * w,
          ca * lean, h, sa * lean
        );
        normArr.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      }
      const tuftGeo = new THREE.BufferGeometry();
      tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      tuftGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
      tuftGeo.computeVertexNormals();
      const tuftMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        bumpMap: this.surfaceBumps.foliageBump,
        bumpScale: 0.02,
        roughness: 0.85,
        side: THREE.DoubleSide,
      });
      this.sharedGeos.push(tuftGeo);
      this.sharedMats.push(tuftMat);
      const gInst = new THREE.InstancedMesh(tuftGeo, tuftMat, grassPoints.length);
      const dummy = new THREE.Object3D();
      const tmpCol = new THREE.Color();
      for (let i = 0; i < grassPoints.length; i++) {
        const gp = grassPoints[i];
        dummy.position.set(gp.x, gp.y, gp.z);
        dummy.rotation.set(0, gp.ry, 0);
        dummy.scale.setScalar(gp.sc);
        dummy.updateMatrix();
        gInst.setMatrixAt(i, dummy.matrix);
        tmpCol.setHex(gp.color);
        gInst.setColorAt(i, tmpCol);
      }
      gInst.instanceMatrix.needsUpdate = true;
      if (gInst.instanceColor) gInst.instanceColor.needsUpdate = true;
      gInst.computeBoundingSphere();
      this.grassTuftInstanced = gInst;
      this.grassTuftMaxCount = grassPoints.length;
      if (this.isSoftwareGl || this.graphicsQuality === 'low') {
        gInst.visible = false;
        gInst.count = 0;
      } else if (this.graphicsQuality === 'medium') {
        gInst.count = Math.floor(grassPoints.length * 0.5);
      }
      this.overworldGroup.add(gInst);
    }
  }

  private dungeonDecor: DungeonDecor | null = null;

  private ensureInteriorRoom(st: World3DSyncState): void {
    const layout = st.activeLayout;
    if (!layout) {
      this.interiorGroup.visible = false;
      return;
    }
    this.interiorGroup.visible = true;
    const roomKey = `${layout.kind}_${layout.cols}_${layout.rows}_${layout.originPxX}`;
    if (this.currentInteriorKey === roomKey) return;

    // Cleanup previous interior 3D geometry
    for (const m of this.interiorMeshes) this.interiorGroup.remove(m);
    this.interiorMeshes = [];
    this.interiorLocalGeos.forEach((g) => g.dispose());
    this.interiorLocalMats.forEach((m) => m.dispose());
    this.interiorLocalGeos = [];
    this.interiorLocalMats = [];
    this.currentInteriorKey = roomKey;
    this.dungeonDecor?.group.removeFromParent();
    this.dungeonDecor?.dispose();
    this.dungeonDecor = null;

    const texKey = `interior_map_${layout.kind}`;
    const rawTex = this.getBaseCanvasTexture(st.phaserScene, texKey);
    const tex = rawTex;
    if (tex) {
      tex.minFilter = this.isSoftwareGl ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = !this.isSoftwareGl;
      tex.needsUpdate = true;
    }
    const roomW = layout.cols * layout.tileSize * PX_TO_3D;
    const roomH = layout.rows * layout.tileSize * PX_TO_3D;
    const originX = layout.originPxX * PX_TO_3D;
    const originZ = layout.originPxY * PX_TO_3D;

    const floorGeo = new THREE.PlaneGeometry(roomW, roomH);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: tex ?? undefined,
      bumpMap: layout.kind === 'tavern' ? this.surfaceBumps.woodBump : this.surfaceBumps.stoneBump,
      bumpScale: 0.03,
      color: tex ? 0xffffff : 0x1e293b,
      roughness: 0.88,
      metalness: 0.05,
    });
    const icy = layout.kind === 'glacier_citadel';
    if (icy) floorMat.roughness = 0.45;
    const stone = layout.kind === 'tavern' ? 'wood' : icy ? 'snow'
      : layout.kind === 'boss_dungeon' || layout.kind === 'abyssal_catacombs' ? 'rock' : 'ruin';
    detailFloor(floorMat, stone, this.isMobile || this.isSoftwareGl ? '1k' : '2k', this.renderer.capabilities.getMaxAnisotropy(), icy ? [0.7, 0.95, 1.35] : undefined);
    this.interiorLocalGeos.push(floorGeo);
    this.interiorLocalMats.push(floorMat);
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.receiveShadow = true;
    floorMesh.position.set(originX + roomW * 0.5, 0, originZ + roomH * 0.5);
    this.interiorGroup.add(floorMesh);
    this.interiorMeshes.push(floorMesh);

    // Collect 3D Wall & Table tile positions
    const walls: Array<{ x: number; z: number; lowFront: boolean }> = [];
    const tables: Array<{ x: number; z: number }> = [];
    for (let ty = 0; ty < layout.rows; ty++) {
      for (let tx = 0; tx < layout.cols; tx++) {
        const tile = layout.tiles[ty][tx];
        const wx = originX + tx + 0.5;
        const wz = originZ + ty + 0.5;
        if (tile === 'wall') {
          walls.push({ x: wx, z: wz, lowFront: ty >= layout.rows - 1 });
        } else if (tile === 'table_prop') {
          tables.push({ x: wx, z: wz });
        }
      }
    }

    if (walls.length > 0) {
      const wallGeo = new THREE.BoxGeometry(1, 1, 1);
      this.interiorLocalGeos.push(wallGeo);
      const wallMat =
        layout.kind === 'tavern'
          ? this.materialBank.woodWallMat
          : layout.kind === 'boss_dungeon' || layout.kind === 'abyssal_catacombs'
          ? this.materialBank.magmaDungeonWallMat
          : layout.kind === 'glacier_citadel'
          ? this.materialBank.stoneWallMat
          : this.materialBank.darkDungeonWallMat;
      // o topo dos blocos acompanha a cor da dungeon
      const topMat = wallMat.clone();
      if (layout.kind !== 'tavern') {
        topMat.color.set(dungeonTheme(layout.kind).joint);
        this.interiorLocalMats.push(topMat);
      }
      const wallInst = new THREE.InstancedMesh(wallGeo, layout.kind === 'tavern' ? wallMat : topMat, walls.length);
      const dummy = new THREE.Object3D();
      walls.forEach((w, idx) => {
        // Keep southern lip lower so the 3D angled camera never occludes Deoor near entrance
        const h = w.lowFront ? 0.42 : 1.62;
        dummy.position.set(w.x, h * 0.5, w.z);
        dummy.scale.set(1, h, 1);
        dummy.updateMatrix();
        wallInst.setMatrixAt(idx, dummy.matrix);
      });
      wallInst.instanceMatrix.needsUpdate = true;
      wallInst.computeBoundingSphere();
      this.interiorGroup.add(wallInst);
      this.interiorMeshes.push(wallInst);
    }

    const decorated = layout.kind !== 'tavern';
    if (decorated) {
      void buildDungeonDecor(layout.tiles, layout.kind, { x: originX, z: originZ }, layout.torches)
        .then((decor) => {
          if (this.disposed || this.currentInteriorKey !== roomKey || this.dungeonDecor) return decor.dispose();
          this.dungeonDecor = decor;
          this.interiorGroup.add(decor.group);
        })
        .catch((e) => console.warn('Enfeites da dungeon indisponíveis:', e));
    }

    // Architectural corner pillars inside interior room
    const colGeo = new THREE.CylinderGeometry(0.22, 0.27, 1.72, 12);
    this.interiorLocalGeos.push(colGeo);
    const colMat = layout.kind === 'tavern' ? this.materialBank.woodWallMat : this.materialBank.stoneWallMat;
    for (const [cx, cz] of [
      [originX + 1.5, originZ + 1.5],
      [originX + roomW - 1.5, originZ + 1.5],
      [originX + 1.5, originZ + roomH - 2.5],
      [originX + roomW - 1.5, originZ + roomH - 2.5],
    ]) {
      const col = new THREE.Mesh(colGeo, colMat);
      col.position.set(cx, 0.86, cz);
      col.castShadow = true;
      this.interiorGroup.add(col);
      this.interiorMeshes.push(col);
    }

    if (tables.length > 0) {
      // Sculpted wooden/stone table top + tapered legs + warm candle accents
      const topGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.1, 14);
      const legGeo = new THREE.CylinderGeometry(0.11, 0.16, 0.52, 10);
      const candleGeo = new THREE.CylinderGeometry(0.04, 0.045, 0.14, 8);
      this.interiorLocalGeos.push(topGeo, legGeo, candleGeo);
      const tblMat =
        layout.kind === 'tavern' ? this.materialBank.woodTableMat : this.materialBank.stoneWallMat;
      const topInst = new THREE.InstancedMesh(topGeo, tblMat, tables.length);
      const legInst = new THREE.InstancedMesh(legGeo, tblMat, tables.length);
      const candleInst = new THREE.InstancedMesh(candleGeo, this.materialBank.warmGlowMat, tables.length);
      const dummy = new THREE.Object3D();
      tables.forEach((t, idx) => {
        dummy.position.set(t.x, 0.54, t.z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        topInst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(t.x, 0.26, t.z);
        dummy.updateMatrix();
        legInst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(t.x + 0.08, 0.66, t.z - 0.06);
        dummy.updateMatrix();
        candleInst.setMatrixAt(idx, dummy.matrix);
      });
      topInst.instanceMatrix.needsUpdate = true;
      legInst.instanceMatrix.needsUpdate = true;
      candleInst.instanceMatrix.needsUpdate = true;
      topInst.computeBoundingSphere();
      legInst.computeBoundingSphere();
      candleInst.computeBoundingSphere();
      this.interiorGroup.add(topInst, legInst, candleInst);
      this.interiorMeshes.push(topInst, legInst, candleInst);
    }

    // 3D Torches with iron sconces along walls
    const sconceGeo = new THREE.CylinderGeometry(0.05, 0.03, 0.26, 8);
    const tGeo = new THREE.SphereGeometry(0.13, 10, 10);
    const tMat = new THREE.MeshBasicMaterial({ color: layout.kind === 'tavern' ? 0xfde047 : layout.accentColor });
    this.interiorLocalGeos.push(sconceGeo, tGeo);
    this.interiorLocalMats.push(tMat);
    for (const tc of layout.torches) {
      const sconce = new THREE.Mesh(sconceGeo, this.materialBank.ironMat);
      sconce.position.set(originX + tc.tx + 0.5, 0.94, originZ + tc.ty + 0.5);
      const torch = new THREE.Mesh(tGeo, tMat);
      torch.position.set(originX + tc.tx + 0.5, 1.1, originZ + tc.ty + 0.5);
      if (decorated) {
        // a tocha do pacote já traz a chama; aqui só o poste que a sustenta
        torch.visible = false;
        sconce.position.y = 0.46;
        sconce.scale.set(1.3, 3.5, 1.3);
      }
      this.interiorGroup.add(sconce, torch);
      this.interiorMeshes.push(sconce, torch);
    }
  }

  private getOrCreateLandmark(lm: World3DLandmark): { group: THREE.Group; spinParts: THREE.Object3D[] } {
    const existing = this.landmarkGroups.get(lm.id);
    if (existing) return existing;

    const group = new THREE.Group();
    const spinParts: THREE.Object3D[] = [];

    if (lm.kind === 'portal') {
      const ringGeo = new THREE.TorusGeometry(0.75, 0.08, 10, 28);
      const ringMat = new THREE.MeshStandardMaterial({
        color: lm.color,
        emissive: lm.color,
        emissiveIntensity: 0.85,
        metalness: 0.82,
        roughness: 0.18,
      });
      const innerGeo = new THREE.OctahedronGeometry(0.36, 0);
      const innerMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        emissive: lm.color,
        emissiveIntensity: 0.95,
        roughness: 0.08,
        clearcoat: 1.0,
      });
      this.sharedGeos.push(ringGeo, innerGeo);
      this.sharedMats.push(ringMat, innerMat);

      const outer = new THREE.Mesh(ringGeo, ringMat);
      group.add(outer);

      const core = new THREE.Mesh(innerGeo, innerMat);
      core.scale.set(0.75, 1.35, 0.75);
      group.add(core);
      spinParts.push(outer, core);
    } else {
      const crystalGeo = new THREE.OctahedronGeometry(lm.kind === 'fountain_crystal' ? 0.42 : 0.34, 0);
      const crystalMat = new THREE.MeshPhysicalMaterial({
        color: lm.color,
        emissive: lm.color,
        emissiveIntensity: 0.72,
        metalness: 0.2,
        roughness: 0.1,
        clearcoat: 1.0,
      });
      const haloGeo = new THREE.TorusGeometry(lm.kind === 'fountain_crystal' ? 0.62 : 0.46, 0.028, 8, 28);
      const haloMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.9,
        roughness: 0.2,
        emissive: 0x92400e,
        emissiveIntensity: 0.35,
      });
      this.sharedGeos.push(crystalGeo, haloGeo);
      this.sharedMats.push(crystalMat, haloMat);

      const crystal = new THREE.Mesh(crystalGeo, crystalMat);
      crystal.scale.set(0.75, 1.45, 0.75);
      group.add(crystal);

      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = 1.08;
      group.add(halo);
      spinParts.push(crystal, halo);
    }

    this.scene.add(group);
    const entry = { group, spinParts };
    this.landmarkGroups.set(lm.id, entry);
    return entry;
  }

  private ensureForgeWeapon(weaponId: string, category: WeaponCategory, rarity: Rarity = 'Comum'): void {
    const key = `${weaponId}:${category}:${rarity}`;
    if (this.currentForgeWeaponKey === key) return;
    if (this.currentForgeWeapon) {
      this.forgeWeaponAnchor.remove(this.currentForgeWeapon.root);
      this.currentForgeWeapon.dispose();
      this.currentForgeWeapon = null;
    }
    this.currentForgeWeapon = buildWeapon3DModel(weaponId, category, this.bumpTex, 'shrine', rarity);
    this.currentForgeWeapon.root.scale.setScalar(0.45);
    this.forgeWeaponAnchor.add(this.currentForgeWeapon.root);
    this.currentForgeWeaponKey = key;
  }

  private createSimpleSpriteNode(transparent = false): PooledSpriteMesh {
    const group = new THREE.Group();
    const mat = transparent
      ? new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshStandardMaterial({
          color: 0xffffff,
          alphaTest: 0.5,
          roughness: 0.85,
          metalness: 0.03,
          side: THREE.DoubleSide,
        });
    this.sharedMats.push(mat);
    const mesh = new THREE.Mesh(this.unitPlaneGeo, mat);
    group.add(mesh);
    this.scene.add(group);
    return { group, mesh, mat, tex: null, texKey: '' };
  }

  private syncPooledSimpleArray(
    phaserScene: Phaser.Scene,
    items: Array<{ spr: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image; yLift?: number; maxDist?: number }>,
    pool: PooledSpriteMesh[],
    camLookX: number,
    camLookZ: number,
    camYawRad: number,
    transparent: boolean,
    flatGround = false
  ): void {
    while (pool.length < items.length) {
      const node = this.createSimpleSpriteNode(transparent);
      if (flatGround) {
        node.mesh.geometry = this.flatPlaneGeo;
      }
      pool.push(node);
    }
    for (let i = 0; i < pool.length; i++) {
      const node = pool[i];
      const item = items[i];
      if (!item || !item.spr.visible) {
        node.group.visible = false;
        continue;
      }
      const x = item.spr.x * PX_TO_3D;
      const z = item.spr.y * PX_TO_3D;
      const maxD = item.maxDist ?? 24;
      if (Math.abs(x - camLookX) > maxD || Math.abs(z - camLookZ) > maxD) {
        node.group.visible = false;
        continue;
      }
      node.group.visible = true;
      node.group.position.set(x, item.yLift ?? 0.03, z);
      const res = this.syncSpriteMeshFrame(phaserScene, item.spr, node.mesh, node.mat, node.texKey, node.tex, flatGround ? 0.5 : item.spr.originY);
      node.texKey = res.texKey;
      node.tex = res.tex;
      if (flatGround) {
        node.mesh.position.y = 0;
        node.mesh.scale.set(res.w3d, 1, res.h3d);
        node.group.rotation.set(0, -item.spr.rotation, 0);
      } else {
        node.group.rotation.y = camYawRad;
      }
      if ('alpha' in item.spr) {
        node.mat.opacity = item.spr.alpha;
      }
      if ('tintTopLeft' in item.spr && item.spr.tintTopLeft !== 0xffffff) {
        node.mat.color.setHex(item.spr.tintTopLeft);
      } else {
        node.mat.color.setHex(0xffffff);
      }
    }
  }

  private updateAtmosphereAndLights(st: World3DSyncState, dt: number): void {
    const indoors = st.inDungeon || st.inInterior;
    const phase = getTimePhase(st.dayCycleProgress);
    const overlay = computeAtmosphereOverlay(st.dayCycleProgress, st.weather, indoors, st.currentRegion);
    const regProf = getRegionVisualProfile(st.currentRegion);
    const bloodMoon = !indoors && Boolean(st.isBloodMoon);

    // Stage 6: Per-Region Cinematic Atmosphere Palette blended with Time-of-Day & Weather
    let skyHex = regProf.skyHex;
    let fogHex = regProf.fogHex;
    let fogDensity = regProf.fogDensity;
    let sunIntensity = 1.2;
    let hemiIntensity = 0.44;
    let envIntensity = 0.34;
    let sunColorHex = regProf.sunTintHex;
    let rimColorHex = regProf.rimTintHex;
    let rimIntensity = 0.7;
    let hemiSkyHex = regProf.hemiSkyHex;
    let hemiGroundHex = regProf.hemiGroundHex;
    let rayColorHex = regProf.rayColorHex;
    let rayOpacity = regProf.rayOpacity;
    let sunPos: [number, number, number] = [14, 22, 12];
    let targetExposure = 0.9 * regProf.exposureAdjust;

    if (indoors) {
      skyHex = st.activeLayout?.kind === 'tavern' ? 0x1c0f09 : 0x05070e;
      fogHex = skyHex;
      fogDensity = 0.023;
      sunIntensity = st.activeLayout?.kind === 'tavern' ? 0.96 : 0.64;
      hemiIntensity = 0.48;
      envIntensity = 0.28;
      sunColorHex = st.activeLayout?.kind === 'tavern' ? 0xf59e0b : 0x94a3b8;
      rimColorHex = st.activeLayout?.kind === 'tavern' ? 0xfbbf24 : 0x64748b;
      rimIntensity = 0.46;
      rayOpacity = 0;
      targetExposure = 1.02;
    } else if (bloodMoon) {
      skyHex = 0x210309;
      fogHex = 0x3e0712;
      fogDensity = 0.0155;
      sunIntensity = 0.82;
      hemiIntensity = 0.38;
      envIntensity = 0.3;
      sunColorHex = 0xf87171;
      hemiSkyHex = 0xf87171;
      hemiGroundHex = 0x1a0307;
      rimColorHex = 0xef4444;
      rimIntensity = 1.28;
      rayColorHex = 0xef4444;
      rayOpacity = 0.11;
      sunPos = [-12, 19, -8];
      targetExposure = 0.98;
    } else if (phase === 'Noite') {
      skyHex = 0x050917;
      fogHex = 0x081024;
      fogDensity = Math.max(regProf.fogDensity, 0.0165);
      sunIntensity = 0.24;
      hemiIntensity = 0.17;
      envIntensity = 0.1;
      sunColorHex = 0x93c5fd;
      hemiSkyHex = 0x3b82f6;
      hemiGroundHex = 0x040710;
      rimColorHex = 0x60a5fa;
      rimIntensity = 0.96;
      rayColorHex = 0x93c5fd;
      rayOpacity = regProf.rayOpacity * 0.9;
      sunPos = [-10, 18, -8];
      targetExposure = 0.9;
    } else if (phase === 'Entardecer') {
      skyHex = 0x733015;
      fogHex = 0x8a3d1e;
      fogDensity = 0.0115;
      sunIntensity = 1.16;
      hemiIntensity = 0.5;
      envIntensity = 0.4;
      sunColorHex = 0xfdba74;
      hemiSkyHex = 0xfb923c;
      rimColorHex = 0xfdba74;
      rimIntensity = 1.22;
      rayColorHex = 0xfb923c;
      rayOpacity = regProf.rayOpacity * 1.25;
      sunPos = [-16, 10, 12];
      targetExposure = 1.03;
    } else if (phase === 'Amanhecer') {
      skyHex = 0x6b3e4c;
      fogHex = 0x805650;
      fogDensity = 0.0108;
      sunIntensity = 1.12;
      hemiIntensity = 0.52;
      envIntensity = 0.42;
      sunColorHex = 0xfde68a;
      hemiSkyHex = 0xfbcfe8;
      rimColorHex = 0xfde68a;
      rimIntensity = 1.1;
      rayColorHex = 0xfde68a;
      rayOpacity = regProf.rayOpacity * 1.18;
      sunPos = [16, 12, 8];
      targetExposure = 1.04;
    }

    if (!indoors && (st.weather === 'Chuva' || st.weather === 'Tempestade')) {
      skyHex = bloodMoon ? 0x1a0207 : phase === 'Noite' ? 0x03060f : 0x1e2938;
      fogHex = bloodMoon ? 0x2e050e : phase === 'Noite' ? 0x070d1c : 0x283547;
      fogDensity = st.weather === 'Tempestade' ? 0.0185 : 0.0145;
      sunIntensity *= 0.72;
      hemiIntensity *= 0.82;
      envIntensity = Math.min(envIntensity, phase === 'Noite' ? 0.16 : 0.36);
      rayOpacity *= st.weather === 'Tempestade' ? 0.22 : 0.4;
    } else if (!indoors && st.weather === 'Brisa Mística' && !bloodMoon) {
      fogHex = 0x43489e;
      fogDensity = 0.0125;
      rayColorHex = 0xc084fc;
      rayOpacity *= 1.3;
    }

    if (st.lightningFlashAlpha > 0.02) {
      skyHex = 0xe0f2fe;
      fogHex = 0xe0f2fe;
      sunIntensity += st.lightningFlashAlpha * 2.5;
      envIntensity = Math.max(envIntensity, 0.9);
      rayOpacity = Math.max(rayOpacity, 0.18);
    }

    const blend = Math.min(1, 1 - Math.exp(-3.4 * Math.max(0.016, dt)));
    this.skyColorTarget.setHex(skyHex);
    this.fogColorTarget.setHex(fogHex);
    this.hemiSkyTarget.setHex(hemiSkyHex);
    this.hemiGroundTarget.setHex(hemiGroundHex);
    this.sunColorTarget.setHex(sunColorHex);
    this.rimColorTarget.setHex(rimColorHex);
    this.rayColorTarget.setHex(rayColorHex);

    this.curSkyColor.lerp(this.skyColorTarget, blend);
    this.curFogColor.lerp(this.fogColorTarget, blend);
    this.curExposure += (targetExposure - this.curExposure) * blend;

    this.renderer.toneMappingExposure = this.curExposure;
    this.renderer.setClearColor(this.curSkyColor, 1);
    this.fog.color.copy(this.curFogColor);
    this.fog.density += (fogDensity - this.fog.density) * blend;
    this.horizonApronMat.color.copy(this.curFogColor).multiplyScalar(indoors ? 0.32 : 0.56);
    this.outlineFogSyncAcc += dt;
    if (this.outlineFogSyncAcc >= 0.4) {
      this.outlineFogSyncAcc = 0;
      syncAnimeOutlineFog(this.scene, this.curFogColor, this.fog.density);
    }

    this.scene.environmentIntensity = envIntensity;
    this.hemiLight.color.lerp(this.hemiSkyTarget, blend);
    this.hemiLight.groundColor.lerp(this.hemiGroundTarget, blend);
    this.hemiLight.intensity = hemiIntensity;
    this.sunLight.color.lerp(this.sunColorTarget, blend);
    this.sunLight.intensity = sunIntensity;
    this.sunLight.position.set(
      this.smoothCamLook.x + sunPos[0],
      sunPos[1],
      this.smoothCamLook.z + sunPos[2]
    );
    this.sunLight.target.position.set(this.smoothCamLook.x, 0, this.smoothCamLook.z);
    // Keep specular sky-reflection rimLight relative to live camera target for consistent anime figure-ground separation everywhere
    this.rimLight.position.set(
      this.smoothCamLook.x - 10,
      14,
      this.smoothCamLook.z - 18
    );
    this.rimLight.target.position.set(this.smoothCamLook.x, 0, this.smoothCamLook.z);
    this.rimLight.color.lerp(this.rimColorTarget, blend);
    this.rimLight.intensity = Math.min(0.6, rimIntensity);

    // Update procedural GLSL atmospheric sky dome (clouds, sun/moon disc, stars & Blood Moon eclipse corona)
    this.skyDome.mesh.visible = !indoors;
    if (!indoors) {
      const nightFactor = phase === 'Noite' ? 1.0 : phase === 'Entardecer' || phase === 'Amanhecer' ? 0.35 : 0.0;
      const cloudDensity =
        st.weather === 'Tempestade'
          ? 0.92
          : st.weather === 'Chuva'
            ? 0.78
            : st.weather === 'Brisa Mística'
              ? 0.56
              : 0.38;
      _tmpSkySunDir.set(sunPos[0], sunPos[1], sunPos[2]).normalize();
      // dia limpo em região clara: céu azul vivo (regiões sombrias continuam como são)
      const bright = phase === 'Dia' && (st.weather === 'Limpo' || st.weather === 'Nublado') && !bloodMoon && this.curSkyColor.b > 0.2;
      _tmpZenith.copy(this.curSkyColor).multiplyScalar(bright ? 1.9 : 1);
      _tmpHorizon.copy(this.curFogColor).multiplyScalar(bright ? 1.5 : 1);
      this.skyDome.update({
        zenithColor: _tmpZenith,
        horizonColor: _tmpHorizon,
        sunDir: _tmpSkySunDir,
        sunColor: this.sunColorTarget,
        timeSec: performance.now() * 0.001,
        nightFactor,
        bloodMoonFactor: bloodMoon ? 1.0 : 0.0,
        cloudDensity,
        centerX: this.smoothCamLook.x,
        centerZ: this.smoothCamLook.z,
      });
    }

    // Stage 3: Smooth rain & storm wet surface sheen across ground chunks & stone/roof architecture
    const wetTarget = computeWetSurfaceParams(st.weather, indoors);
    const wetAmt = wetTarget.clearcoat > 0 ? wetTarget.clearcoat : 0;
    this.wetSmooth += (wetAmt - this.wetSmooth) * Math.min(1, dt * 1.8);
    const roughMult = 1 - this.wetSmooth * 0.45;
    const metalAdd = this.wetSmooth * 0.16;
    for (let i = 0; i < this.groundChunkMats.length; i++) {
      const gm = this.groundChunkMats[i];
      gm.mat.roughness = Math.max(0.28, gm.baseRough * roughMult);
      gm.mat.metalness = Math.min(0.45, gm.baseMetal + metalAdd);
    }
    for (let i = 0; i < this.wettableArchMats.length; i++) {
      const am = this.wettableArchMats[i];
      am.mat.roughness = Math.max(0.24, am.baseRough * roughMult);
      am.mat.metalness = Math.min(0.55, am.baseMetal + metalAdd * 0.8);
    }
    // Água e lava seguem o sol e o céu do momento
    const liquids = this.liquidUniforms;
    liquids.uTime.value = performance.now() * 0.001;
    liquids.uSunDir.value.copy(this.sunLight.position).sub(this.sunLight.target.position).normalize();
    liquids.uSunColor.value.copy(this.sunLight.color).multiplyScalar(phase === 'Noite' ? 0.45 : 1);
    liquids.uSky.value.copy(_tmpHorizon).lerp(_tmpZenith, 0.45);
    liquids.uLight.value.copy(this.sunLight.color).multiplyScalar(phase === 'Noite' ? 0.42 : phase === 'Entardecer' ? 0.8 : 1);

    // Dynamic PointLight 0: Player Night Lantern / Stand Aura + Subtle Daytime Hero Warmth
    const px = st.player.x * PX_TO_3D;
    const pz = st.player.y * PX_TO_3D;
    const pLight0 = this.dynamicLights[0];
    if (st.standActive || overlay.playerLanternAlpha > 0.08 || indoors) {
      pLight0.position.set(px, 2.9 + st.playerZ * PX_TO_3D, pz);
      pLight0.color.setHex(st.standActive ? st.standColor : 0xfbbf24);
      pLight0.intensity = st.standActive ? 0.9 : indoors ? 0.8 : 0.9;
      pLight0.distance = 13;
    } else {
      pLight0.position.set(px, 1.7 + st.playerZ * PX_TO_3D, pz);
      pLight0.color.setHex(0xfde68a);
      pLight0.intensity = 0;
      pLight0.distance = 7.5;
    }

    // Dynamic PointLights 1..3: Nearest glowing landmarks / lanterns / campfires / interior torches
    const lightCandidates: Array<{ x: number; z: number; color: number; distSq: number }> = [];
    if (!indoors) {
      for (const spot of st.worldData.animatedSpots) {
        if (spot.kind === 'torch_glow' || spot.kind === 'campfire' || spot.kind === 'crystal_glow') {
          const sx = spot.tx + 0.5;
          const sz = spot.ty + 0.5;
          const d2 = (sx - px) * (sx - px) + (sz - pz) * (sz - pz);
          if (d2 < 24 * 24) {
            lightCandidates.push({
              x: sx,
              z: sz,
              color: spot.kind === 'crystal_glow' ? 0x38bdf8 : 0xf97316,
              distSq: d2,
            });
          }
        }
      }
      lightCandidates.sort((a, b) => a.distSq - b.distSq);
    } else if (st.activeLayout) {
      const originX3d = st.activeLayout.originPxX * PX_TO_3D;
      const originZ3d = st.activeLayout.originPxY * PX_TO_3D;
      const torchColor = st.activeLayout.kind === 'tavern' ? 0xfbbf24 : st.activeLayout.accentColor;
      for (const tc of st.activeLayout.torches) {
        const sx = originX3d + tc.tx + 0.5;
        const sz = originZ3d + tc.ty + 0.5;
        const d2 = (sx - px) * (sx - px) + (sz - pz) * (sz - pz);
        lightCandidates.push({ x: sx, z: sz, color: torchColor, distSq: d2 });
      }
      lightCandidates.sort((a, b) => a.distSq - b.distSq);
    }
    for (let i = 1; i < this.dynamicLights.length; i++) {
      const pt = this.dynamicLights[i];
      const cand = lightCandidates[i - 1];
      if (cand) {
        pt.position.set(cand.x, 1.45, cand.z);
        pt.color.setHex(cand.color);
        pt.intensity = indoors ? 1.8 : phase === 'Noite' ? 2.4 : 0.6;
        pt.distance = 12;
      } else {
        pt.intensity = 0;
      }
    }

    // 2b. Volumetric Light Corona Halos + Specular Bounce Rings + Water Shimmer Reflections!
    const nowSec = performance.now() * 0.001;
    let haloUsed = 0;
    let reflUsed = 0;
    const isNightish = phase === 'Noite' || phase === 'Entardecer' || indoors;
    const reflBoost = indoors ? 0.45 : isNightish ? 0.65 : 0.34;

    const addLightHaloAndWaterReflection = (lx: number, ly: number, lz: number, colorHex: number, size: number) => {
      if (haloUsed < this.lightHaloPool.length) {
        const h = this.lightHaloPool[haloUsed++];
        const pulse = 0.88 + Math.sin(nowSec * 5.2 + lx) * 0.12;
        h.sprite.visible = true;
        h.sprite.position.set(lx, ly, lz);
        h.sprite.scale.setScalar(size * pulse);
        h.mat.color.setHex(colorHex);
        h.mat.opacity = (isNightish ? 0.42 : 0.16) * pulse;

        const surfY = this.getSurfaceHeightAt3D(st, lx, lz);
        h.ring.visible = true;
        h.ring.position.set(lx, surfY + 0.04, lz);
        h.ring.scale.setScalar(size * (isNightish ? 1.38 : 0.82) * pulse);
        h.ringMat.color.setHex(colorHex);
        h.ringMat.opacity = (isNightish ? 0.3 : 0.1) * pulse;
      }
      if (!indoors && reflUsed < this.waterReflectPool.length) {
        const tx = Math.floor(lx);
        const tz = Math.floor(lz);
        let foundWater = false;
        let wx = lx;
        let wz = lz;
        for (let dz = -2; dz <= 2 && !foundWater; dz++) {
          for (let dx = -2; dx <= 2 && !foundWater; dx++) {
            const tile = st.worldData.tiles[tz + dz]?.[tx + dx];
            if (tile === 'water' || tile === 'bridge') {
              wx = tx + dx + 0.5;
              wz = tz + dz + 0.5;
              foundWater = true;
            }
          }
        }
        if (foundWater) {
          const rf = this.waterReflectPool[reflUsed++];
          const rip = 0.9 + Math.sin(nowSec * 4.4 + wx * 1.7) * 0.16;
          rf.mesh.visible = true;
          rf.mesh.position.set(wx, -0.12, wz);
          rf.mesh.scale.set(size * 1.3 * rip, 1, size * (0.9 + Math.cos(nowSec * 3.1) * 0.18));
          rf.mat.color.setHex(colorHex);
          rf.mat.opacity = reflBoost * rip;
        }
      }
    };

    // Always place subtle sun/sky specular reflection pool on water nearest camera focus + landmark/torch/lantern lights
    for (let i = 0; i < Math.min(8, lightCandidates.length); i++) {
      const c = lightCandidates[i];
      const ly = this.getSurfaceHeightAt3D(st, c.x, c.z) + 1.32;
      addLightHaloAndWaterReflection(c.x, ly, c.z, c.color, 2.0);
    }
    if (!indoors) {
      for (let pi = 0; pi < st.worldData.props.length && haloUsed < this.lightHaloPool.length - 4; pi++) {
        const pr = st.worldData.props[pi];
        if (pr.kind !== 'lantern' && pr.kind !== 'tavern' && pr.kind !== 'house' && pr.kind !== 'house_red') continue;
        const lx = pr.tx + 0.5;
        const lz = pr.ty + 0.5;
        if (Math.abs(lx - px) > 21 || Math.abs(lz - pz) > 19) continue;
        if (pr.kind === 'lantern') {
          const ly = this.getSurfaceHeightAt3D(st, lx, lz) + 1.2;
          addLightHaloAndWaterReflection(lx + 0.28, ly, lz, 0xfbbf24, isNightish ? 2.55 : 1.45);
        } else if (pr.kind === 'tavern') {
          const ly = this.getSurfaceHeightAt3D(st, lx, lz) + 1.15;
          addLightHaloAndWaterReflection(lx - 1.15, ly, lz + 0.85, 0xf59e0b, isNightish ? 2.6 : 1.35);
          addLightHaloAndWaterReflection(lx + 1.15, ly, lz + 0.85, 0xf59e0b, isNightish ? 2.6 : 1.35);
        } else if (isNightish) {
          const ly = this.getSurfaceHeightAt3D(st, lx, lz) + 1.05;
          addLightHaloAndWaterReflection(lx, ly, lz + 0.9, 0xfbbf24, 2.15);
        }
      }
    }
    for (const lm of st.landmarks) {
      if (!lm.active || haloUsed >= this.lightHaloPool.length) break;
      const lx = lm.x * PX_TO_3D;
      const lz = lm.y * PX_TO_3D;
      if (Math.abs(lx - px) < 22 && Math.abs(lz - pz) < 22) {
        const ly = this.getSurfaceHeightAt3D(st, lx, lz) + 1.48;
        addLightHaloAndWaterReflection(lx, ly, lz, lm.color, 2.45);
      }
    }
    if (!indoors && reflUsed < this.waterReflectPool.length) {
      const cTx = Math.floor(this.smoothCamLook.x);
      const cTz = Math.floor(this.smoothCamLook.z);
      for (let dz = -16; dz <= 10 && reflUsed < this.waterReflectPool.length; dz += 3) {
        for (let dx = -16; dx <= 16 && reflUsed < this.waterReflectPool.length; dx += 3) {
          const t = st.worldData.tiles[cTz + dz]?.[cTx + dx];
          if (t === 'water') {
            const rf = this.waterReflectPool[reflUsed++];
            const wx = cTx + dx + 0.5;
            const wz = cTz + dz + 0.5;
            const glint = 0.72 + Math.sin(nowSec * 3.1 + wx * 0.85 + wz * 0.65) * 0.28;
            rf.mesh.visible = true;
            rf.mesh.position.set(wx, -0.115, wz);
            rf.mesh.scale.set(1.25 * glint, 1, 1.05 * glint);
            rf.mat.color.setHex(
              bloodMoon ? 0xfca5a5 : phase === 'Noite' ? 0x93c5fd : phase === 'Entardecer' ? 0xfdba74 : 0xe0f2fe
            );
            rf.mat.opacity = (bloodMoon ? 0.48 : phase === 'Noite' ? 0.36 : 0.44) * glint;
          }
        }
      }
    }
    for (let i = haloUsed; i < this.lightHaloPool.length; i++) {
      this.lightHaloPool[i].sprite.visible = false;
      this.lightHaloPool[i].ring.visible = false;
    }
    for (let i = reflUsed; i < this.waterReflectPool.length; i++) {
      this.waterReflectPool[i].mesh.visible = false;
    }

    // 3D Weather Particles (Slanted 3D Rain Streaks & Snowflakes)
    const showRain = !indoors && (st.weather === 'Chuva' || st.weather === 'Tempestade');
    const showSnow = !indoors && st.weather === 'Neve';
    if (showRain) {
      this.rainLines.visible = true;
      this.weatherParticles.visible = false;
      this.rainMat.opacity = st.weather === 'Tempestade' ? 0.72 : 0.56;
      const speedY = st.weather === 'Tempestade' ? 19 : 14;
      const windX = st.weather === 'Tempestade' ? -5.0 : -3.2;
      for (let i = 0; i < this.rainPositions.length; i += 6) {
        this.rainPositions[i] += windX * dt;
        this.rainPositions[i + 1] -= speedY * dt;
        this.rainPositions[i + 3] = this.rainPositions[i] - 0.16;
        this.rainPositions[i + 4] = this.rainPositions[i + 1] + 0.7;
        if (this.rainPositions[i + 1] < 0) {
          const rx = (Math.random() - 0.5) * 24;
          const ry = 10.5 + Math.random() * 2.5;
          const rz = (Math.random() - 0.5) * 24;
          this.rainPositions[i] = rx;
          this.rainPositions[i + 1] = ry;
          this.rainPositions[i + 2] = rz;
          this.rainPositions[i + 3] = rx - 0.16;
          this.rainPositions[i + 4] = ry + 0.7;
          this.rainPositions[i + 5] = rz;
        }
      }
      (this.rainLines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      this.rainLines.position.set(this.smoothCamLook.x, 0, this.smoothCamLook.z);
    } else if (showSnow) {
      this.rainLines.visible = false;
      this.weatherParticles.visible = true;
      this.weatherMat.opacity = 0.85;
      this.weatherMat.size = 0.22;
      this.weatherMat.color.setHex(0xffffff);
      const windX = Math.sin(performance.now() * 0.002) * 0.9;
      for (let i = 0; i < this.weatherPositions.length; i += 3) {
        this.weatherPositions[i] += windX * dt;
        this.weatherPositions[i + 1] -= 2.8 * dt;
        if (this.weatherPositions[i + 1] < 0) {
          this.weatherPositions[i] = (Math.random() - 0.5) * 26;
          this.weatherPositions[i + 1] = 11 + Math.random() * 2;
          this.weatherPositions[i + 2] = (Math.random() - 0.5) * 24;
        }
      }
      (this.weatherParticles.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      this.weatherParticles.position.set(this.smoothCamLook.x, 0, this.smoothCamLook.z);
    } else {
      this.rainLines.visible = false;
      this.weatherParticles.visible = false;
    }

    // Relva fixa no chão ao redor do herói
    const floraVisible = !indoors && this.graphicsQuality !== 'low';
    this.ambientFloraInstanced.visible = floraVisible;
    if (floraVisible) {
      const tiles = st.worldData.tiles;
      const side = Math.floor(Math.sqrt(this.ambientFloraInstanced.count));
      const windAmp = st.weather === 'Tempestade' ? 0.28 : st.weather === 'Chuva' ? 0.19 : 0.09;
      const dummy = this.ambientFloraDummy;
      for (let i = 0; i < this.ambientFloraInstanced.count; i++) {
        const g = i < side * side ? tuftAt(i, side, this.smoothCamLook.x, this.smoothCamLook.z) : null;
        const colors = g ? GRASS_COLORS[tiles[Math.floor(g.z)]?.[Math.floor(g.x)] ?? ''] : undefined;
        if (!g || !colors) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          this.ambientFloraInstanced.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const sway = Math.sin(nowSec * 2.1 + g.phase + g.x * 0.4) * windAmp;
        dummy.position.set(g.x, computeTerrainReliefY(tiles, g.x, g.z), g.z);
        dummy.rotation.set(sway * 0.6, g.rot, sway);
        dummy.scale.setScalar(g.scale);
        dummy.updateMatrix();
        this.ambientFloraInstanced.setMatrixAt(i, dummy.matrix);
        this.ambientFloraInstanced.setColorAt(i, this.ambientFloraColor.setHex(colors[g.flower ? 1 : 0]));
      }
      this.ambientFloraInstanced.instanceMatrix.needsUpdate = true;
      if (this.ambientFloraInstanced.instanceColor) this.ambientFloraInstanced.instanceColor.needsUpdate = true;
    }

    // Stage 5: Volumetric God-Ray Light Shafts (positioned inside camera view, clearly visible diagonal sunbeams!)
    const showRays = !indoors && this.graphicsQuality !== 'low' && rayOpacity > 0.015;
    const tiltZ = sunPos[0] >= 0 ? -0.36 : 0.36;
    for (let i = 0; i < this.godRayPool.length; i++) {
      const ray = this.godRayPool[i];
      if (!showRays) {
        ray.mesh.visible = false;
        continue;
      }
      ray.mesh.visible = true;
      const sway = Math.sin(nowSec * 0.42 + ray.phase);
      const pulse = 0.78 + Math.sin(nowSec * 0.85 + ray.phase) * 0.22;
      ray.mesh.position.set(
        this.smoothCamLook.x + ray.ox + sway * 1.1,
        2.6,
        this.smoothCamLook.z + ray.oz
      );
      ray.mesh.rotation.set(-0.28, 0.0 + sway * 0.04, tiltZ);
      ray.mesh.scale.set(ray.scaleX, ray.scaleY, 1);
      ray.mat.color.copy(this.rayColorTarget);
      ray.mat.opacity = Math.min(0.42, rayOpacity * 3.1 * pulse);
    }

    // Stage 5: Soft Drifting Ground Mist Banks over rivers, ruins & forest valleys
    const showMist = !indoors && this.graphicsQuality !== 'low';
    for (let i = 0; i < this.mistPool.length; i++) {
      const m = this.mistPool[i];
      m.mesh.visible = showMist;
      if (!showMist) continue;
      const drift = Math.sin(nowSec * 0.18 + m.phase) * 2.6;
      const pulse = 0.82 + Math.cos(nowSec * 0.28 + m.phase) * 0.18;
      m.mesh.position.set(
        this.smoothCamLook.x + m.ox + drift,
        0.24 + (i % 2) * 0.14,
        this.smoothCamLook.z + m.oz + Math.cos(nowSec * 0.14 + m.phase) * 1.5
      );
      m.mesh.scale.set(m.baseScale * pulse, 1, m.baseScale * 0.72);
      m.mat.color.copy(this.curFogColor).lerp(this.rayColorTarget, 0.35);
      m.mat.opacity =
        st.weather === 'Chuva' || st.weather === 'Tempestade'
          ? 0.2
          : bloodMoon
            ? 0.18
            : phase === 'Noite'
              ? 0.14
              : 0.12;
    }

    // Stage 5: Regional Suspended Ambient Motes (vibrant sakura petals, pollen, spores, embers, frost, crimson ash)
    const showMotes = !indoors && this.graphicsQuality !== 'low';
    this.moteParticles.visible = showMotes;
    if (showMotes) {
      const moteKind: AmbientMoteKind = bloodMoon ? 'crimson_ash' : regProf.moteKind;
      const moteSig = `${st.currentRegion}_${moteKind}`;
      if (this.currentMoteSignature !== moteSig) {
        this.currentMoteSignature = moteSig;
        const c1 = new THREE.Color(bloodMoon ? 0xef4444 : regProf.moteColorHex);
        const c2 = new THREE.Color(bloodMoon ? 0xfca5a5 : regProf.moteSecondaryHex);
        for (let i = 0; i < this.moteMaxCount; i++) {
          const picked = this.moteSeeds[i * 3 + 2] < 0.5 ? c1 : c2;
          this.moteColors[i * 3] = picked.r;
          this.moteColors[i * 3 + 1] = picked.g;
          this.moteColors[i * 3 + 2] = picked.b;
        }
        (this.moteParticles.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
        this.moteMat.size =
          moteKind === 'sakura'
            ? 0.44
            : moteKind === 'embers' || moteKind === 'crimson_ash'
              ? 0.32
              : moteKind === 'mist'
                ? 0.65
                : 0.34;
        this.moteMat.opacity = moteKind === 'mist' ? 0.38 : bloodMoon ? 0.92 : 0.86;
      }

      const vy =
        moteKind === 'embers' || moteKind === 'crimson_ash' || moteKind === 'void_ash'
          ? 0.95
          : moteKind === 'sakura' || moteKind === 'frost'
            ? -0.78
            : 0.22;
      for (let i = 0; i < this.moteMaxCount; i++) {
        const idx = i * 3;
        const phaseSeed = this.moteSeeds[idx];
        const spd = this.moteSeeds[idx + 1];
        const driftX =
          moteKind === 'sakura'
            ? 0.85 + Math.sin(nowSec * 1.1 + phaseSeed) * 0.45
            : Math.sin(nowSec * 0.75 + phaseSeed) * 0.38;
        const driftZ = Math.cos(nowSec * 0.65 + phaseSeed) * 0.28;
        this.motePositions[idx] += driftX * spd * dt;
        this.motePositions[idx + 1] += vy * spd * dt + Math.sin(nowSec * 1.4 + phaseSeed) * 0.14 * dt;
        this.motePositions[idx + 2] += driftZ * spd * dt;

        if (this.motePositions[idx + 1] > 9.5) this.motePositions[idx + 1] = 0.25;
        if (this.motePositions[idx + 1] < 0.15) this.motePositions[idx + 1] = 9.0;
        if (this.motePositions[idx] > 16) this.motePositions[idx] = -16;
        if (this.motePositions[idx] < -16) this.motePositions[idx] = 16;
        if (this.motePositions[idx + 2] > 14) this.motePositions[idx + 2] = -14;
        if (this.motePositions[idx + 2] < -14) this.motePositions[idx + 2] = 14;
      }
      (this.moteParticles.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      this.moteParticles.position.set(this.smoothCamLook.x, 0, this.smoothCamLook.z);
    }
  }

  private render3DWeaponTrails(st: World3DSyncState): void {
    let used = 0;

    const ensureTrailBuffer = (geo: THREE.BufferGeometry, floatCount: number): Float32Array => {
      let attr = geo.getAttribute('position') as THREE.BufferAttribute | undefined;
      if (!attr || attr.array.length < floatCount) {
        const cap = Math.max(Math.ceil(floatCount / 9) * 9, 270);
        attr = new THREE.BufferAttribute(new Float32Array(cap), 3);
        attr.setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute('position', attr);
      }
      return attr.array as Float32Array;
    };

    const setPolyMesh = (pts: Array<{ x: number; y: number }>, color: number, opacity: number, yBase: number) => {
      if (used >= this.trailMeshPool.length || pts.length < 3) return;
      const slot = this.trailMeshPool[used++];
      const triCount = pts.length - 2;
      const floatCount = triCount * 9;
      const posArr = ensureTrailBuffer(slot.mesh.geometry, floatCount);
      let k = 0;
      const p0 = pts[0];
      for (let i = 1; i < pts.length - 1; i++) {
        const p1 = pts[i];
        const p2 = pts[i + 1];
        posArr[k++] = p0.x * PX_TO_3D;
        posArr[k++] = yBase;
        posArr[k++] = p0.y * PX_TO_3D;
        posArr[k++] = p1.x * PX_TO_3D;
        posArr[k++] = yBase + 0.08;
        posArr[k++] = p1.y * PX_TO_3D;
        posArr[k++] = p2.x * PX_TO_3D;
        posArr[k++] = yBase + 0.04;
        posArr[k++] = p2.y * PX_TO_3D;
      }
      const attr = slot.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      attr.needsUpdate = true;
      slot.mesh.geometry.setDrawRange(0, triCount * 3);
      slot.mat.color.setHex(color);
      slot.mat.opacity = opacity;
      slot.mesh.visible = true;
    };

    const setRibbonStrip = (pts: Array<{ x: number; y: number }>, width3d: number, color: number, opacity: number, yBase: number) => {
      if (used >= this.trailMeshPool.length || pts.length < 2) return;
      const slot = this.trailMeshPool[used++];
      const segs = pts.length - 1;
      const floatCount = segs * 18;
      const posArr = ensureTrailBuffer(slot.mesh.geometry, floatCount);
      let k = 0;
      for (let i = 0; i < segs; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const ax = a.x * PX_TO_3D;
        const az = a.y * PX_TO_3D;
        const bx = b.x * PX_TO_3D;
        const bz = b.y * PX_TO_3D;
        const dx = bx - ax;
        const dz = bz - az;
        const len = Math.hypot(dx, dz) || 1;
        const nx = (-dz / len) * width3d;
        const nz = (dx / len) * width3d;
        const ay = yBase + Math.sin((i / pts.length) * Math.PI) * 0.22;
        const by = yBase + Math.sin(((i + 1) / pts.length) * Math.PI) * 0.22;
        posArr[k++] = ax - nx; posArr[k++] = ay; posArr[k++] = az - nz;
        posArr[k++] = ax + nx; posArr[k++] = ay; posArr[k++] = az + nz;
        posArr[k++] = bx + nx; posArr[k++] = by; posArr[k++] = bz + nz;
        posArr[k++] = ax - nx; posArr[k++] = ay; posArr[k++] = az - nz;
        posArr[k++] = bx + nx; posArr[k++] = by; posArr[k++] = bz + nz;
        posArr[k++] = bx - nx; posArr[k++] = by; posArr[k++] = bz - nz;
      }
      const attr = slot.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      attr.needsUpdate = true;
      slot.mesh.geometry.setDrawRange(0, segs * 6);
      slot.mat.color.setHex(color);
      slot.mat.opacity = opacity;
      slot.mesh.visible = true;
    };

    const playerSurfY = this.getSurfaceHeightAt3D(st, st.player.x * PX_TO_3D, st.player.y * PX_TO_3D);
    const yBase = playerSurfY + 0.68 + st.playerZ * PX_TO_3D;
    for (const trail of st.activeWeaponTrails) {
      if (!trail.active) continue;
      if (!this.seenTrailObjects.has(trail)) {
        this.seenTrailObjects.add(trail);
        const reach = trail.range * PX_TO_3D * 0.55;
        this.combatVfx.spawnImpactBurst(
          trail.x * PX_TO_3D + Math.cos(trail.angle) * reach,
          playerSurfY + 0.35,
          trail.y * PX_TO_3D + Math.sin(trail.angle) * reach,
          trail.profile.primaryColor,
          0.72
        );
      }
      const p = Math.min(1, trail.elapsed / Math.max(0.01, trail.duration));
      const fade = Math.max(0, 1 - p * 0.85);
      const prof = trail.profile;

      if (prof.style === 'dragon_thrust') {
        const { cone } = computeSpearThrustGeometry(trail.x, trail.y, trail.angle, trail.range, p, 3);
        setPolyMesh(cone, prof.primaryColor, 0.78 * fade, yBase);
        setPolyMesh(cone, 0xffffff, 0.48 * fade, yBase + 0.04);
      } else if (prof.style === 'arcane_ribbon' || prof.style === 'runic_spiral') {
        const { strandA, strandB } = computeStaffArcaneRibbon(trail.x, trail.y, trail.angle, trail.range, p, 10);
        setRibbonStrip(strandA, 0.085, prof.primaryColor, 0.84 * fade, yBase);
        setRibbonStrip(strandB, 0.06, prof.secondaryColor, 0.74 * fade, yBase + 0.08);
      } else if (prof.style === 'wind_arrow_wake') {
        const { bowStringCurve } = computeBowReleaseWake(trail.x, trail.y, trail.angle, trail.range, p, trail.step);
        setRibbonStrip(bowStringCurve, 0.065, prof.primaryColor, 0.86 * fade, yBase);
      } else {
        const poly = computeArcSmearPolygon(
          trail.x,
          trail.y,
          trail.angle,
          trail.range,
          prof.sweepSpanRad,
          prof.innerRadiusRatio,
          prof.outerRadiusRatio,
          p,
          trail.flip,
          12
        );
        setPolyMesh(poly, prof.primaryColor, 0.72 * fade, yBase);
        // White-hot inner anime slash core for crisp high-contrast kinetic impact
        const corePoly = computeArcSmearPolygon(
          trail.x,
          trail.y,
          trail.angle,
          trail.range * 0.94,
          prof.sweepSpanRad * 0.78,
          Math.min(0.92, prof.innerRadiusRatio + 0.24),
          prof.outerRadiusRatio * 0.98,
          p,
          trail.flip,
          10
        );
        setPolyMesh(corePoly, 0xffffff, 0.62 * fade, yBase + 0.05);
        if (prof.style === 'twin_cross' || prof.style === 'seraph_feathers') {
          const poly2 = computeArcSmearPolygon(
            trail.x,
            trail.y,
            trail.angle,
            trail.range * 0.88,
            prof.sweepSpanRad * 0.88,
            prof.innerRadiusRatio,
            prof.outerRadiusRatio,
            p,
            !trail.flip,
            10
          );
          setPolyMesh(poly2, prof.secondaryColor, 0.58 * fade, yBase + 0.14);
        }
      }
    }

    for (let i = used; i < this.trailMeshPool.length; i++) {
      this.trailMeshPool[i].mesh.visible = false;
    }
  }

  private renderStatusEffects3D(st: World3DSyncState, now: number): void {
    // 1. Pooled Status Particles via InstancedMesh (zero-GC module-scope scratch objects)
    let count = 0;
    for (const p of st.statusParticles) {
      if (!p.active || count >= 180) continue;
      const t = Math.max(0, p.life / Math.max(0.01, p.maxLife));
      const spec = STATUS_EFFECT_SPECS[p.kind];
      const px = p.x * PX_TO_3D;
      const pz = p.y * PX_TO_3D;
      const surfY = this.getSurfaceHeightAt3D(st, px, pz);
      const yFloat = surfY + (p.kind === 'burn' ? 0.5 + (1 - t) * 1.15 : p.kind === 'freeze' ? 0.65 : 0.72);
      _tmpDummy.position.set(px, yFloat, pz);
      const s = Math.max(0.45, p.size * 0.38 * t);
      _tmpDummy.scale.set(s, s * (p.kind === 'freeze' ? 1.4 : 1), s);
      _tmpDummy.rotation.set(now * 0.004, now * 0.005, 0);
      _tmpDummy.updateMatrix();
      this.statusParticleInstanced.setMatrixAt(count, _tmpDummy.matrix);
      _tmpColor.setHex(t > 0.55 ? spec.secondaryColor : spec.primaryColor);
      this.statusParticleInstanced.setColorAt(count, _tmpColor);
      count++;
    }
    this.statusParticleInstanced.count = count;
    this.statusParticleInstanced.instanceMatrix.needsUpdate = true;
    if (this.statusParticleInstanced.instanceColor) {
      this.statusParticleInstanced.instanceColor.needsUpdate = true;
    }

    // 2. Enemy target-anchored orbiting Frost Diamonds & crackling Shock Arcs
    let shockIdx = 0;
    let iceIdx = 0;
    const nowSec = now * 0.001;
    for (const en of st.enemies) {
      if (en.dead || !en.sprite.visible || en.statusEffects.length === 0) continue;
      const ex = en.sprite.x * PX_TO_3D;
      const ez = en.sprite.y * PX_TO_3D;
      const surfY = this.getSurfaceHeightAt3D(st, ex, ez);
      for (const eff of en.statusEffects) {
        if (eff.kind === 'freeze') {
          for (let c = 0; c < 3 && iceIdx < this.freezeCrystalPool.length; c++) {
            const a = nowSec * 2.4 + (c * Math.PI * 2) / 3;
            const m = this.freezeCrystalPool[iceIdx++];
            m.visible = true;
            m.position.set(ex + Math.cos(a) * 0.48, surfY + 0.75 + Math.sin(a * 2) * 0.1, ez + Math.sin(a) * 0.48);
            m.rotation.y = a;
          }
        } else if (eff.kind === 'shock' && shockIdx < this.shockArcLines.length) {
          const line = this.shockArcLines[shockIdx++];
          line.visible = true;
          const phase = Math.floor(nowSec * 18);
          const posAttr = line.geometry.attributes.position as THREE.BufferAttribute;
          posAttr.setXYZ(0, ex - 0.35 + ((phase * 7) % 3) * 0.1, surfY + 1.15, ez);
          posAttr.setXYZ(1, ex + (((phase * 13) % 5) - 2) * 0.12, surfY + 0.65, ez + 0.08);
          posAttr.setXYZ(2, ex + 0.32 - ((phase * 5) % 3) * 0.1, surfY + 0.18, ez);
          posAttr.needsUpdate = true;
        }
      }
    }
    for (let i = shockIdx; i < this.shockArcLines.length; i++) this.shockArcLines[i].visible = false;
    for (let i = iceIdx; i < this.freezeCrystalPool.length; i++) this.freezeCrystalPool[i].visible = false;
  }

  private renderLootAndFruitVfx3D(st: World3DSyncState, nowSec: number): void {
    // 1. Pooled 3D Ground Loot Drops (rotating gem orb + rarity beacon column)
    const drops = st.lootDrops ?? [];
    let dropUsed = 0;
    for (let i = 0; i < drops.length && dropUsed < this.lootDropPool.length; i++) {
      const d = drops[i];
      const lx = d.x * PX_TO_3D;
      const lz = d.y * PX_TO_3D;
      if (Math.abs(lx - this.smoothCamLook.x) > 30 || Math.abs(lz - this.smoothCamLook.z) > 30) continue;
      const slot = this.lootDropPool[dropUsed++];
      const surfY = this.getSurfaceHeightAt3D(st, lx, lz);
      const bob = 0.28 + Math.sin(nowSec * 4.2 + d.id) * 0.08 + d.z * PX_TO_3D;
      slot.group.visible = true;
      slot.group.position.set(lx, surfY, lz);
      slot.orb.position.y = bob;
      slot.orb.rotation.y = nowSec * 2.8 + d.id;
      slot.orb.scale.setScalar(d.kind === 'weapon' ? 1.35 : d.kind === 'coin' ? 0.88 : 1.1);
      slot.orbMat.color.setHex(d.color);
      slot.orbMat.emissive.setHex(d.color);
      slot.beam.visible = d.kind === 'weapon' || d.kind === 'material';
      slot.beam.scale.set(1, d.kind === 'weapon' ? 1.45 : 0.85, 1);
      slot.beamMat.color.setHex(d.color);
      slot.beamMat.opacity = 0.34 + Math.sin(nowSec * 6 + d.id) * 0.12;
    }
    for (let i = dropUsed; i < this.lootDropPool.length; i++) {
      this.lootDropPool[i].group.visible = false;
    }

    const marks = st.groundMarks ?? [];
    this.groundMarkPool.forEach((slot, i) => {
      const m = marks[i];
      slot.group.visible = !!m;
      if (!m) return;
      const mx = m.x * PX_TO_3D;
      const mz = m.y * PX_TO_3D;
      slot.group.position.set(mx, this.getSurfaceHeightAt3D(st, mx, mz) + 0.07, mz);
      slot.group.scale.setScalar(m.r * PX_TO_3D);
      slot.disc.scale.setScalar(Math.max(0.05, Math.min(1, m.fill)));
      slot.edge.color.setHex(m.color);
      slot.core.color.setHex(m.color);
      slot.edge.opacity = 0.9;
      slot.core.opacity = 0.42;
    });

    // 2. Pooled 3D Elemental Fruit Eruptions, Lightning Storms & Stand Shockwaves
    const vfxList = st.fruitVfx ?? [];
    let flameUsed = 0;
    let boltUsed = 0;
    let ringUsed = 0;

    let ultimateUsed = 0;
    for (let i = 0; i < vfxList.length; i++) {
      const fx = vfxList[i];
      const vx = fx.x * PX_TO_3D;
      const vz = fx.y * PX_TO_3D;
      const surfY = this.getSurfaceHeightAt3D(st, vx, vz);
      const prog = 1 - Math.max(0, fx.life / Math.max(0.05, fx.maxLife));
      const fade = Math.max(0, Math.sin((1 - prog) * Math.PI * 0.85));
      if (fx.kind === 'ultimate') {
        if (ultimateUsed >= 3) continue;
        let effect = this.ultimates[ultimateUsed];
        if (!effect) {
          effect = this.ultimates[ultimateUsed] = new UltimateFx();
          this.scene.add(effect.root);
        }
        ultimateUsed++;
        effect.show(vx, surfY, vz, fx.radius, fx.color, fx.secondaryColor ?? 0xffffff, prog);
        continue;
      }

      if (ringUsed < this.fruitRingPool.length) {
        const ring = this.fruitRingPool[ringUsed++];
        ring.mesh.visible = true;
        ring.mesh.position.set(vx, surfY + 0.16 + prog * 0.45, vz);
        const rScale = Math.max(0.4, fx.radius * (0.28 + prog * 0.92));
        ring.mesh.scale.set(rScale, 1 + prog * 0.8, rScale);
        ring.mat.color.setHex(fx.color);
        ring.mat.opacity = 0.85 * fade;
      }

      if (fx.kind === 'flame_eruption') {
        const pillars = Math.min(4, this.fruitFlamePool.length - flameUsed);
        for (let p = 0; p < pillars; p++) {
          const fl = this.fruitFlamePool[flameUsed++];
          const ang = (p * Math.PI * 2) / Math.max(1, pillars) + nowSec * 4.5;
          const dist = fx.radius * 0.32 * prog;
          fl.mesh.visible = true;
          fl.mesh.position.set(vx + Math.cos(ang) * dist, surfY + 0.04, vz + Math.sin(ang) * dist);
          const hScale = (1.1 + Math.sin(nowSec * 22 + p) * 0.25) * (1 - prog * 0.35);
          fl.mesh.scale.set(0.85 + prog * 0.65, hScale, 0.85 + prog * 0.65);
          fl.mesh.rotation.y = nowSec * 5 + p;
          fl.mat.color.setHex(p % 2 === 0 ? fx.color : fx.secondaryColor ?? 0xfde047);
          fl.mat.opacity = 0.78 * fade;
        }
      } else if (fx.kind === 'lightning_storm') {
        const bolts = Math.min(3, this.fruitBoltPool.length - boltUsed);
        for (let b = 0; b < bolts; b++) {
          const bl = this.fruitBoltPool[boltUsed++];
          const ang = (b * Math.PI * 2) / 3 + fx.id * 1.1;
          const dist = fx.radius * 0.45 * Math.sin(prog * Math.PI);
          const bx = vx + Math.cos(ang) * dist;
          const bz = vz + Math.sin(ang) * dist;
          const attr = bl.line.geometry.attributes.position as THREE.BufferAttribute;
          const j1 = Math.sin(nowSec * 38 + b * 7) * 0.45;
          const j2 = Math.cos(nowSec * 44 + b * 5) * 0.42;
          attr.setXYZ(0, bx, surfY + 5.6, bz);
          attr.setXYZ(1, bx + j1, surfY + 3.7, bz + j2);
          attr.setXYZ(2, bx - j2, surfY + 1.8, bz - j1);
          attr.setXYZ(3, bx, surfY + 0.08, bz);
          attr.needsUpdate = true;
          bl.mat.color.setHex(b === 0 ? fx.secondaryColor ?? 0xe0f2fe : fx.color);
          bl.mat.opacity = 0.95 * fade;
          bl.line.visible = true;
        }
      } else if (fx.kind === 'stand_nova' && flameUsed < this.fruitFlamePool.length) {
        const fl = this.fruitFlamePool[flameUsed++];
        fl.mesh.visible = true;
        fl.mesh.position.set(vx, surfY + 0.08, vz);
        fl.mesh.scale.set(fx.radius * 0.45, 0.9 + prog * 0.7, fx.radius * 0.45);
        fl.mesh.rotation.y = nowSec * 6.5;
        fl.mat.color.setHex(fx.secondaryColor ?? fx.color);
        fl.mat.opacity = 0.62 * fade;
      }
    }

    for (let i = ultimateUsed; i < this.ultimates.length; i++) this.ultimates[i].hide();
    for (let i = flameUsed; i < this.fruitFlamePool.length; i++) this.fruitFlamePool[i].mesh.visible = false;
    for (let i = boltUsed; i < this.fruitBoltPool.length; i++) this.fruitBoltPool[i].line.visible = false;
    for (let i = ringUsed; i < this.fruitRingPool.length; i++) this.fruitRingPool[i].mesh.visible = false;
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;
    this.frameCounter++;
    this.animeNpcBudget = 3;

    if (this.isMobile && this.graphicsQuality === 'auto') {
      this.frameAvg += (dt - this.frameAvg) * 0.05;
      this.frameAvgAcc += dt;
      if (this.frameAvgAcc > 4) {
        this.frameAvgAcc = 0;
        const ratio = this.renderer.getPixelRatio();
        const next = this.frameAvg > 1 / 28 ? Math.max(0.7, ratio - 0.15) : ratio;
        if (next < ratio) {
          this.renderer.setPixelRatio(next);
          this.renderer.setSize(this.lastW, this.lastH, false);
        }
      }
    }

    const cw = Math.max(320, this.container.clientWidth || window.innerWidth);
    const ch = Math.max(240, this.container.clientHeight || window.innerHeight);
    if (cw !== this.lastW || ch !== this.lastH) {
      this.lastW = cw;
      this.lastH = ch;
      this.camera.aspect = cw / ch;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(cw, ch, false);
      this.postFx.resize(cw, ch);
    }

    const st = this.syncState;
    if (!st) {
      if (this.isSoftwareGl) {
        afterSoftwareDraw(this.renderer, this.tick, (id) => {
          this.timerId = id;
        });
      } else {
        this.rafId = requestAnimationFrame(this.tick);
      }
      return;
    }

    // 1. Update Overworld / Interior Visibility (ground chunk streaming runs after camera snap below)
    const hideOverworld = st.inDungeon || st.inInterior;
    if (!hideOverworld) {
      this.overworldGroup.visible = true;
      this.interiorGroup.visible = false;
      this.surfaceBumps.waterBump.offset.x = (this.surfaceBumps.waterBump.offset.x + dt * 0.14) % 1;
      this.surfaceBumps.waterBump.offset.y = (this.surfaceBumps.waterBump.offset.y - dt * 0.08) % 1;
    } else {
      this.overworldGroup.visible = false;
      this.ensureInteriorRoom(st);
    }

    // 2. Câmera: 1ª pessoa ou 3ª pessoa sobre o ombro esquerdo
    const px3d = st.player.x * PX_TO_3D;
    const pz3d = st.player.y * PX_TO_3D;
    const playerSurfaceY = this.getSurfaceHeightAt3D(st, px3d, pz3d);
    const py3d = playerSurfaceY + st.playerZ * PX_TO_3D * 0.45;
    const isFP = st.cameraMode === 'first_person';
    const yaw = st.firstPersonYawRad ?? st.playerFacingRad;
    const pitch = st.firstPersonPitchRad ?? -0.18;
    let rig;
    if (isFP) {
      rig = computeFirstPersonCameraRig(
        px3d,
        playerSurfaceY + st.playerZ * PX_TO_3D,
        pz3d,
        yaw,
        pitch,
        Math.abs(st.velX) + Math.abs(st.velY) > 0.05 ? Math.sin(performance.now() * 0.012) * 0.032 : 0
      );
    } else {
      // aproxima na hora quando há parede no caminho e volta devagar
      const full = computeShoulderCameraRig(px3d, py3d, pz3d, yaw, pitch, st.zoom, 1, this.camera.aspect);
      const free = this.cameraFreeFraction(st, px3d, pz3d, full.position.x, full.position.z, hideOverworld);
      this.camDistScale = free < this.camDistScale ? free : this.camDistScale + (free - this.camDistScale) * (1 - Math.exp(-4 * dt));
      rig = computeShoulderCameraRig(px3d, py3d, pz3d, yaw, pitch, st.zoom, this.camDistScale, this.camera.aspect);
    }
    this.smoothCamPos.set(rig.position.x, rig.position.y, rig.position.z);
    this.smoothCamLook.set(rig.lookAt.x, rig.lookAt.y, rig.lookAt.z);

    const sceneCtxKey = hideOverworld ? `in_${st.activeLayout?.kind ?? 'room'}_${st.activeLayout?.originPxX ?? 0}` : 'overworld';
    const roomChanged = this.lastSceneContextKey !== sceneCtxKey;
    this.lastSceneContextKey = sceneCtxKey;
    const targetNear = isFP ? 0.08 : 0.35;
    const targetFov = rig.fovDeg + this.combatVfx.juiceState.fovPunch;
    if (Math.abs(this.camera.fov - targetFov) > 0.02 || Math.abs(this.camera.near - targetNear) > 0.01) {
      this.camera.fov = targetFov;
      this.camera.near = targetNear;
      this.camera.updateProjectionMatrix();
    }
    const shake = this.combatVfx.juiceState.shakeStrength;
    if (shake > 0.001) {
      this.camera.position.set(
        this.smoothCamPos.x + Math.sin(now * 0.067) * shake,
        this.smoothCamPos.y + Math.cos(now * 0.053) * shake * 0.65,
        this.smoothCamPos.z + Math.sin(now * 0.079 + 1.4) * shake
      );
    } else {
      this.camera.position.copy(this.smoothCamPos);
    }
    this.camera.lookAt(this.smoothCamLook);
    this.cineYaw = null;
    if (st.cinematic) {
      // gira e se aproxima do chefe, começando pelos pés e terminando no rosto
      const { x, y, p } = st.cinematic;
      const ease = p * p * (3 - 2 * p);
      const cx = x * PX_TO_3D;
      const cz = y * PX_TO_3D;
      const angle = -0.9 + ease * 1.3;
      this.cineYaw = angle * 0.6;
      const dist = 7 - ease * 3.4;
      this.camera.position.set(cx + Math.sin(angle) * dist, 0.6 + ease * 1.2, cz + Math.cos(angle) * dist);
      this.camera.lookAt(cx, 0.55 + ease * 0.55, cz);
    }

    // Distance-cull & lazily stream 12x12 ground, water & elevated bridge chunks around live camera target
    if (!hideOverworld) {
      this.ensureOverworldGround(st);
      const chunkCullR = 54;
      for (const gc of this.groundChunkMeshes) {
        gc.mesh.visible =
          Math.abs(gc.cx - this.smoothCamLook.x) <= gc.halfSpan + chunkCullR &&
          Math.abs(gc.cz - this.smoothCamLook.z) <= gc.halfSpan + chunkCullR;
      }
      for (const wc of this.waterChunkMeshes) {
        wc.mesh.visible =
          Math.abs(wc.cx - this.smoothCamLook.x) <= wc.halfSpan + chunkCullR &&
          Math.abs(wc.cz - this.smoothCamLook.z) <= wc.halfSpan + chunkCullR;
      }
      for (const bc of this.bridgeChunkMeshes) {
        bc.obj.visible =
          Math.abs(bc.cx - this.smoothCamLook.x) <= bc.halfSpan + chunkCullR &&
          Math.abs(bc.cz - this.smoothCamLook.z) <= bc.halfSpan + chunkCullR;
      }
    }

    const camYawRad = Math.atan2(
      this.camera.position.x - this.smoothCamLook.x,
      this.camera.position.z - this.smoothCamLook.z
    );

    // 3. Atmosphere, Sky Fog & 4 Budgeted Point Lights
    this.updateAtmosphereAndLights(st, dt);

    // 4. Articulated 3D Player (Deoor) + Bridge Elevation + Rarity Weapons + First-Person Hands/Feet Visibility
    const nowSec = now * 0.001;
    this.playerGroup.position.set(px3d, playerSurfaceY, pz3d);
    const rarity = st.equippedWeaponRarity ?? 'Comum';
    const pRigKey = `${st.playerOutfitId}_${st.playerHasAmulet ? 1 : 0}_${st.playerHasSpeedBoots ? 1 : 0}_${st.equippedWeaponId}_${st.equippedWeaponCategory}_${rarity}`;
    if (!this.playerRig || this.playerRigKey !== pRigKey) {
      if (this.playerRig) {
        this.playerGroup.remove(this.playerRig.root);
        this.playerRig.dispose();
      }
      this.playerRig = buildDeoor3DRig({
        outfitId: st.playerOutfitId,
        hasAmulet: st.playerHasAmulet,
        hasSpeedBoots: st.playerHasSpeedBoots,
        weaponId: st.equippedWeaponId,
        weaponCategory: st.equippedWeaponCategory,
        weaponRarity: rarity,
        bumpTex: this.surfaceBumps.clothBump,
      });
      this.playerRigKey = pRigKey;
      this.playerGroup.add(this.playerRig.root);
    }
    this.playerRig.root.visible = !st.hidePlayerHero;
    if (!st.hidePlayerHero) {
      setFirstPersonMode(this.playerRig, isFP);
      this.playerRig.root.position.y = st.playerZ * PX_TO_3D;
      animateCharacterRig(
        this.playerRig,
        {
          anim: st.playerAnimName,
          actionProgress: st.playerActionProgress,
          weaponCategory: st.equippedWeaponCategory,
          facingRad: isFP ? (st.firstPersonYawRad ?? st.playerFacingRad) : st.playerFacingRad,
          actionFlip: st.playerActionFlip,
          isFirstPerson: isFP,
          firstPersonPitch: st.firstPersonPitchRad ?? -0.18,
          hitFlash: st.playerHitFlash,
        },
        dt,
        nowSec
      );
    }

    this.syncAnimeHero(st, isFP, dt);
    this.weaponFx?.update(dt);

    this.playerShadow.visible = !st.playerLiquid;
    if (!hideOverworld) this.liquidFx?.update(px3d, pz3d, this.liquidUniforms.uTime.value, dt, st.playerLiquid === 'water');
    const shadowScale = Math.max(0.55, 1 - st.playerZ / 110);
    this.playerShadow.scale.set(1.05 * shadowScale, 1, 0.72 * shadowScale);

    if (st.comboWindowOpen && !isFP) {
      this.comboRingOuter.visible = true;
      this.comboRingInner.visible = true;
      const shrink = 1.4 - st.comboProgress * 0.75;
      this.comboRingInner.scale.setScalar(shrink);
      (this.comboRingOuter.material as THREE.MeshBasicMaterial).color.setHex(
        st.comboInSweetSpot ? 0xfacc15 : 0x38bdf8
      );
      (this.comboRingInner.material as THREE.MeshBasicMaterial).color.setHex(
        st.comboInSweetSpot ? 0xfde047 : 0x94a3b8
      );
    } else {
      this.comboRingOuter.visible = false;
      this.comboRingInner.visible = false;
    }

    // 5. Stand (Articulated 3D Stand + 3D Sacred Halo; becomes solid & full-scale when transformed!)
    if (st.standActive && st.standSprite.visible) {
      this.standGroup.visible = true;
      this.standGroup.scale.setScalar((st.standTransformScale ?? 1) * CHAR_SCALE);
      const sx3d = st.standSprite.x * PX_TO_3D;
      const sz3d = st.standSprite.y * PX_TO_3D;
      const standSurfY = this.getSurfaceHeightAt3D(st, sx3d, sz3d);
      this.standGroup.position.set(sx3d, standSurfY + (st.hidePlayerHero ? 0.14 + st.playerZ * PX_TO_3D : 0.2), sz3d);
      if (this.standRigKey !== st.standArchetypeId) {
        const key = (this.standRigKey = st.standArchetypeId);
        this.standRig?.dispose();
        this.standRig = null;
        StandModel.load(st.standArchetypeId, 2.15, this.isMobile)
          .then((model) => {
            if (this.disposed || this.standRigKey !== key) return model.dispose();
            this.standRig = model;
            this.standGroup.add(model.root);
          })
          .catch((e) => console.warn('Stand indisponível:', e));
      }
      const standAnimKey = st.standSprite.anims?.currentAnim?.key ?? '';
      const striking = standAnimKey.includes('strike') || /^atk/.test(st.playerAnimName);
      const ultimate = standAnimKey.includes('ultimate') || st.playerAnimName === 'cast';
      if (this.standRig) {
        this.standRig.root.rotation.y = isFP ? (st.firstPersonYawRad ?? st.playerFacingRad) : st.playerFacingRad;
        this.standRig.update(dt, { striking, ultimate, opacity: st.hidePlayerHero ? 1 : st.standSprite.alpha });
      }

      const haloMat = this.standHaloRing.material as THREE.MeshStandardMaterial;
      haloMat.color.setHex(st.standColor);
      haloMat.emissive.setHex(st.standColor);
      this.standHaloGroup.rotation.y = camYawRad;
      this.standHaloRing.rotation.z += dt * 1.9;
      for (let i = 0; i < this.standOrbitGems.length; i++) {
        const a = now * 0.003 + (i / this.standOrbitGems.length) * Math.PI * 2;
        this.standOrbitGems[i].position.set(Math.cos(a) * 0.9, Math.sin(a) * 0.35, Math.sin(a) * 0.45);
        this.standOrbitGems[i].rotation.y += dt * 2.5;
      }
    } else {
      this.standGroup.visible = false;
    }

    // 5b. Step & render pooled 3D Water Particles (foam on nearby rivers + player splash droplets)
    this.updateWaterParticles3D(st, px3d, pz3d, dt, nowSec);

    // 6. Overworld World Props (Pure 3D Organic Buildings, Fortress Walls, Trees, Fountain, Rocks & 3D Windmill)
    const cullRadiusX = this.isMobile ? 26 : 34;
    if (!hideOverworld) {
      for (let i = 0; i < st.props.length; i++) {
        const p = st.props[i];
        const x = p.sprite.x * PX_TO_3D;
        const z = p.sprite.y * PX_TO_3D;
        const dx = x - this.smoothCamLook.x;
        const dz = z - this.smoothCamLook.z;
        const inView = Math.abs(dx) <= cullRadiusX && Math.abs(dz) <= cullRadiusX;

        let node = this.propNodes.get(i);
        if (!inView) {
          if (node) node.group.visible = false;
          continue;
        }
        if (!node) {
          const group = new THREE.Group();
          const mat = new THREE.MeshStandardMaterial({
            color: 0xdbe4ef,
            alphaTest: 0.52,
            roughness: 0.9,
            metalness: 0.02,
            side: THREE.DoubleSide,
          });
          this.sharedMats.push(mat);

          if (p.kind === 'fountain') {
            const w3d = p.sprite.frame ? p.sprite.frame.cutWidth * Math.abs(p.sprite.scaleX) * PX_TO_3D : 3.4;
            const spinParts = this.materialBank.buildFountain3D(group, w3d);
            const dummyMesh = new THREE.Mesh(this.unitPlaneGeo, mat);
            dummyMesh.visible = false;
            this.overworldGroup.add(group);
            node = {
              group,
              mesh: dummyMesh,
              mat,
              tex: null,
              texKey: 'fountain_3d',
              extras: {
                pure3d: group,
                halo: spinParts[0],
              },
            };
            this.propNodes.set(i, node);
          } else {
            const mesh = new THREE.Mesh(p.isFlatGround ? this.flatPlaneGeo : this.unitPlaneGeo, mat);
            group.add(mesh);

            const res = this.syncSpriteMeshFrame(
              st.phaserScene,
              p.sprite,
              mesh,
              mat,
              '',
              null,
              getPropAnchorRatio(p.kind, p.sprite.originY)
            );

            let shadow: THREE.Mesh | undefined;
            if (!p.isFlatGround) {
              shadow = new THREE.Mesh(this.materialBank.shadowDiscGeo, this.materialBank.groundShadowMat);
              shadow.position.y = 0.015;
              const sw = Math.max(0.8, res.w3d * 0.78);
              shadow.scale.set(sw, 1, sw * 0.56);
              group.add(shadow);
            }
            const seed = i * 31 + Math.round(x * 7 + z * 13);
            let pure3D = false;
            const natural = this.nature.attach(group, p.kind, seed, res.h3d);
            if (natural) pure3D = true;
            if (ARCHITECTURAL_PROPS.has(p.kind) || FORTRESS_PROPS.has(p.kind)) {
              pure3D = this.materialBank.attachArchitecturalVolume(group, p.kind, res.w3d, res.h3d);
            }
            if (!pure3D) {
              pure3D = this.materialBank.attachRockOrCrystalVolume(group, p.kind, seed, res.w3d, res.h3d);
            }
            if (!pure3D) {
              pure3D = this.materialBank.attachOrganicPropVolume(group, p.kind, seed, res.w3d, res.h3d);
            }
            if (pure3D) {
              mesh.visible = false;
              // o mundo é alto em relação às pessoas: muralhas, prédios e árvores
              if (FORTRESS_PROPS.has(p.kind)) group.scale.set(1, 1.75, 1);
              else if (ARCHITECTURAL_PROPS.has(p.kind)) group.scale.set(1.12, 1.5, 1.12);
              else if (p.sway && !natural) group.scale.set(1.15, 1.4, 1.15);
            }

            this.overworldGroup.add(group);
            node = {
              group,
              mesh,
              mat,
              tex: res.tex,
              texKey: res.texKey,
              shadow,
              extras: pure3D ? { pure3d: mesh } : undefined,
            };
            this.propNodes.set(i, node);
          }
        }

        node.group.visible = true;
        const propY = p.kind === 'rowboat' ? -0.1 : p.isFlatGround ? 0.025 : 0;
        const propSurfY = p.kind === 'rowboat' ? 0 : this.getSurfaceHeightAt3D(st, x, z);
        node.group.position.set(x, propY + propSurfY, z);
        if (p.kind === 'fountain' || FORTRESS_PROPS.has(p.kind)) {
          node.group.rotation.y = 0;
          if (node.extras?.halo) {
            node.extras.halo.rotation.z = now * 0.0018;
          }
        } else if (p.isFlatGround) {
          const w3d = p.sprite.frame.cutWidth * Math.abs(p.sprite.scaleX) * PX_TO_3D;
          const h3d = p.sprite.frame.cutHeight * Math.abs(p.sprite.scaleY) * PX_TO_3D;
          node.mesh.position.y = 0;
          node.mesh.scale.set(w3d, 1, h3d);
        } else if (ARCHITECTURAL_PROPS.has(p.kind)) {
          node.group.rotation.y = Math.max(-0.22, Math.min(0.22, camYawRad * 0.35));
        } else if (node.extras?.pure3d) {
          node.group.rotation.y = 0;
          if (p.sway) {
            node.group.rotation.z = Math.sin(now * 0.0018 + i * 0.7) * 0.024;
          }
        } else {
          node.group.rotation.y = camYawRad;
          if (p.sway) {
            node.mesh.rotation.z = Math.sin(now * 0.0022 + i * 0.7) * 0.025;
          }
        }
      }

      // True 3D Windmill Rotor mounted directly onto the tower front face
      if (st.windmillBlades) {
        if (!this.windmillRotorGroup) {
          this.windmillRotorGroup = this.materialBank.buildWindmillBlades3D();
          this.overworldGroup.add(this.windmillRotorGroup);
        }
        const wx = st.windmillBlades.x * PX_TO_3D;
        const baseZ = (st.windmillBlades.y + 48) * PX_TO_3D;
        const wSurfY = this.getSurfaceHeightAt3D(st, wx, baseZ);
        this.windmillRotorGroup.visible = true;
        this.windmillRotorGroup.position.set(wx, wSurfY + 2.18 * 1.5, baseZ + 0.7);
        this.windmillRotorGroup.scale.setScalar(1.3);
        this.windmillRotorGroup.rotation.set(
          0,
          Math.max(-0.22, Math.min(0.22, camYawRad * 0.35)),
          -st.windmillBlades.rotation
        );
      }
    }

    // 7. NPCs (Articulated 3D NPCs + Floating Nameplate & Quest '!' + Lantern / Umbrella)
    const seenNpcs = new Set<string>();
    for (const npc of st.npcs) {
      if (hideOverworld) break;
      seenNpcs.add(npc.id);
      const x = npc.sprite.x * PX_TO_3D;
      const z = npc.sprite.y * PX_TO_3D;
      let node = this.npcRigs.get(npc.id);
      if (!node) {
        const group = new THREE.Group();
        const role: NpcRole3D =
          npc.id === 'lyra' || npc.id === 'borin' || npc.id === 'eron' || npc.id === 'explorer'
            ? npc.id
            : 'eron';
        const rig = buildNpc3DRig(role, this.surfaceBumps.clothBump);
        group.add(rig.root);
        group.scale.setScalar(CHAR_SCALE);

        const shadow = new THREE.Mesh(this.materialBank.shadowDiscGeo, this.materialBank.groundShadowMat);
        shadow.position.y = 0.018;
        shadow.scale.set(0.95, 1, 0.65);
        group.add(shadow);

        const labelInfo = createSpriteLabelTexture(npc.name.split(' ')[0], '#fef08a');
        const labelMat = new THREE.SpriteMaterial({ map: labelInfo.tex, transparent: true, depthTest: false });
        this.sharedMats.push(labelMat);
        const labelSpr = new THREE.Sprite(labelMat);
        labelSpr.scale.set(0.28 * labelInfo.aspect, 0.28, 1);
        labelSpr.position.set(0, rig.height3d + 0.22, 0);
        group.add(labelSpr);

        const qInfo = createSpriteLabelTexture('!', '#facc15', 'rgba(69,26,3,0.9)', 24);
        const qMat = new THREE.SpriteMaterial({ map: qInfo.tex, transparent: true, depthTest: false });
        this.sharedMats.push(qMat);
        const qSpr = new THREE.Sprite(qMat);
        qSpr.scale.set(0.26 * qInfo.aspect, 0.26, 1);
        qSpr.position.set(0, rig.height3d + 0.52, 0);
        group.add(qSpr);

        const heldLantern = new THREE.Mesh(
          this.materialBank.trackGeometry(new THREE.OctahedronGeometry(0.11, 0)),
          new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
        );
        this.sharedMats.push(heldLantern.material as THREE.Material);
        group.add(heldLantern);

        const umbGeo = this.materialBank.trackGeometry(new THREE.ConeGeometry(0.45, 0.24, 8));
        const umbMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 });
        this.sharedMats.push(umbMat);
        const umb = new THREE.Mesh(umbGeo, umbMat);
        umb.position.set(0, rig.height3d + 0.12, 0);
        group.add(umb);

        this.overworldGroup.add(group);
        node = { group, rig, shadow, labelSpr, qSpr, heldLantern, umb };
        this.npcRigs.set(npc.id, node);
      }

      const inView = Math.abs(x - this.smoothCamLook.x) <= cullRadiusX && Math.abs(z - this.smoothCamLook.z) <= cullRadiusX;
      node.group.visible = inView;
      if (!inView) continue;

      node.group.position.set(x, this.getSurfaceHeightAt3D(st, x, z), z);
      animateCharacterRig(
        node.rig,
        {
          anim: npc.isMoving ? 'walk' : 'idle',
          actionProgress: 0,
          facingRad: npc.facingRad,
        },
        dt,
        nowSec
      );
      const role = npc.id === 'lyra' || npc.id === 'borin' || npc.id === 'explorer' ? npc.id : 'eron';
      this.syncAnimeNpc(node, role, npc.isMoving, dt);

      node.labelSpr.position.y = node.rig.height3d + 0.22;
      node.qSpr.visible = npc.qMarkVisible;
      node.qSpr.position.y = node.rig.height3d + 0.5 + Math.sin(now * 0.005) * 0.07;

      node.heldLantern.visible = npc.lanternVisible;
      if (npc.lanternVisible) {
        node.heldLantern.position.set((npc.lanternX - npc.sprite.x) * PX_TO_3D, 0.56, 0.14);
      }
      node.umb.visible = npc.umbrellaVisible;
    }
    for (const [id, node] of this.npcRigs.entries()) {
      if (!seenNpcs.has(id)) node.group.visible = false;
    }

    // 8. Ambient Villagers & Animals (Articulated 3D Villagers, Farmers, Cows & Chickens)
    for (let i = 0; i < st.ambientActors.length; i++) {
      const a = st.ambientActors[i];
      let node = this.ambientRigs.get(i);
      if (hideOverworld) {
        if (node) node.group.visible = false;
        continue;
      }
      const x = a.sprite.x * PX_TO_3D;
      const z = a.sprite.y * PX_TO_3D;
      const inView = Math.abs(x - this.smoothCamLook.x) <= cullRadiusX && Math.abs(z - this.smoothCamLook.z) <= cullRadiusX;
      if (!inView) {
        if (node) node.group.visible = false;
        continue;
      }
      if (!node || node.rigKey !== a.kind) {
        if (node) {
          this.overworldGroup.remove(node.group);
          node.rig.dispose();
        }
        const group = new THREE.Group();
        const rig =
          a.kind === 'cow' || a.kind === 'chicken'
            ? buildAnimal3DRig(a.kind as AnimalKind3D)
            : buildNpc3DRig(a.kind as NpcRole3D, this.surfaceBumps.clothBump);
        group.add(rig.root);
        group.scale.setScalar(CHAR_SCALE);

        const shadow = new THREE.Mesh(this.materialBank.shadowDiscGeo, this.materialBank.groundShadowMat);
        shadow.position.y = 0.016;
        shadow.scale.set(a.kind === 'cow' ? 1.1 : a.kind === 'chicken' ? 0.52 : 0.85, 1, a.kind === 'cow' ? 0.85 : 0.55);
        group.add(shadow);

        const heldLantern = new THREE.Mesh(
          this.materialBank.trackGeometry(new THREE.OctahedronGeometry(0.1, 0)),
          new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
        );
        this.sharedMats.push(heldLantern.material as THREE.Material);
        heldLantern.visible = false;
        group.add(heldLantern);

        const umbGeo = this.materialBank.trackGeometry(new THREE.ConeGeometry(0.42, 0.22, 8));
        const umbMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 });
        this.sharedMats.push(umbMat);
        const umb = new THREE.Mesh(umbGeo, umbMat);
        umb.position.set(0, rig.height3d + 0.1, 0);
        umb.visible = false;
        group.add(umb);

        this.overworldGroup.add(group);
        node = { group, rig, rigKey: a.kind, shadow, heldLantern, umb };
        this.ambientRigs.set(i, node);
      }

      node.group.visible = true;
      node.group.position.set(x, this.getSurfaceHeightAt3D(st, x, z), z);
      animateCharacterRig(
        node.rig,
        {
          anim: a.isMoving ? 'walk' : 'idle',
          actionProgress: 0,
          facingRad: a.facingRad,
          isQuadruped: a.kind === 'cow',
        },
        dt,
        nowSec
      );
      if (a.kind !== 'cow' && a.kind !== 'chicken') this.syncAnimeNpc(node, a.kind, a.isMoving, dt);
      else {
        node.rig.root.visible = false;
        this.syncMonster(a, node, a.isMoving ? 'walk' : 'idle', dt);
      }
      node.heldLantern.visible = a.lanternVisible;
      if (a.lanternVisible) {
        node.heldLantern.position.set((a.lanternX - a.sprite.x) * PX_TO_3D, 0.54, 0.14);
      }
      node.umb.visible = a.umbrellaVisible;
    }

    // 9. Enemies (Articulated 3D Monsters + Floating Billboard 3D HP Bars + Status/Hit Flash Tint)
    const seenEnemies = new Set<string>();
    for (const en of st.enemies) {
      if (en.dead || !en.sprite.visible) continue;
      seenEnemies.add(en.id);
      const x = en.sprite.x * PX_TO_3D;
      const z = en.sprite.y * PX_TO_3D;
      const inView = Math.abs(x - this.smoothCamLook.x) <= cullRadiusX && Math.abs(z - this.smoothCamLook.z) <= cullRadiusX;

      let node = this.enemyRigs.get(en.id);
      if (!inView) {
        if (node) node.group.visible = false;
        continue;
      }
      const enemyRigKey = `${en.kind}_${en.isSkullVariant ? 'skull' : 'std'}`;
      if (!node || node.rigKey !== enemyRigKey) {
        if (node) {
          this.scene.remove(node.group);
          node.rig.dispose();
        }
        const group = new THREE.Group();
        const rig = buildMonster3DRig(en.kind as MonsterKind3D, this.surfaceBumps.stoneBump, Boolean(en.isSkullVariant));
        group.add(rig.root);
        group.scale.setScalar(CHAR_SCALE);

        const isBossKind = en.kind === 'boss_guardian' || en.kind === 'dungeon_flame_boss';
        const shadow = new THREE.Mesh(this.materialBank.shadowDiscGeo, this.materialBank.groundShadowMat);
        shadow.position.y = 0.018;
        shadow.scale.set(isBossKind ? 1.6 : 1.05, 1, isBossKind ? 1.15 : 0.72);
        group.add(shadow);

        const hpBarGroup = new THREE.Group();
        const hpBgGeo = this.materialBank.trackGeometry(new THREE.PlaneGeometry(1.02, 0.14));
        const hpBgMat = new THREE.MeshBasicMaterial({
          color: 0x090d16,
          transparent: true,
          opacity: 0.88,
          depthTest: false,
          depthWrite: false,
        });
        const hpFillGeo = this.materialBank.trackGeometry(new THREE.PlaneGeometry(0.94, 0.085));
        hpFillGeo.translate(0.47, 0, 0);
        const hpFillMat = new THREE.MeshBasicMaterial({
          color: 0xef4444,
          transparent: true,
          opacity: 0.98,
          depthTest: false,
          depthWrite: false,
        });
        this.sharedMats.push(hpBgMat, hpFillMat);
        const hpBg = new THREE.Mesh(hpBgGeo, hpBgMat);
        hpBg.renderOrder = 20;
        const hpFill = new THREE.Mesh(hpFillGeo, hpFillMat);
        hpFill.position.set(-0.47, 0, 0.02);
        hpFill.renderOrder = 21;
        hpBarGroup.add(hpBg, hpFill);
        hpBarGroup.position.set(0, rig.height3d + 0.24, 0);
        group.add(hpBarGroup);

        this.scene.add(group);
        node = { group, rig, rigKey: enemyRigKey, shadow, hpBarGroup, hpBg, hpFill };
        this.enemyRigs.set(en.id, node);
      }

      const dxCam = x - this.smoothCamLook.x;
      const dzCam = z - this.smoothCamLook.z;
      const distSq = dxCam * dxCam + dzCam * dzCam;
      const lodTier = resolveEntityLodTier(distSq);
      node.group.visible = lodTier !== 'culled';
      if (lodTier === 'culled') continue;
      node.group.position.set(x, this.getSurfaceHeightAt3D(st, x, z), z);
      node.shadow.visible = shouldLodCastShadow(lodTier) || lodTier === 'mid';
      node.hpBarGroup.rotation.y = camYawRad;

      const anim: CharacterAnimState =
        en.enemyState === 'windup'
          ? 'windup'
          : en.enemyState === 'recover'
          ? 'recover'
          : en.enemyState === 'chase'
          ? 'run'
          : en.hitFlash
          ? 'hurt'
          : 'idle';

      if (shouldLodAnimateFull(lodTier, this.frameCounter)) {
        animateCharacterRig(
          node.rig,
          {
            anim,
            actionProgress: en.enemyState === 'windup' ? 0.75 : 0.4,
            facingRad: en.facingRad,
            isQuadruped: en.kind === 'wolf',
            isSlime: en.kind === 'slime',
            isBoss: en.kind === 'boss_guardian' || en.kind === 'dungeon_flame_boss',
            isFloating: en.kind === 'ruin_guardian' || en.kind === 'void_guardian',
            hitFlash: en.hitFlash,
            statusTint: en.statusTint,
            tintOverride: en.tintOverride,
          },
          dt,
          nowSec
        );
      }

      if (en.kind === 'boss_guardian') this.syncAnimeBoss(en, node, anim, dt);
      else if (MONSTER_LOOKS[en.kind] || en.kind === 'slime') this.syncMonster(en, node, anim, dt);

      node.hpBarGroup.visible = en.showBar && lodTier !== 'far';
      if (node.hpBarGroup.visible) {
        const ratio = Math.max(0, Math.min(1, en.hp / Math.max(1, en.maxHp)));
        node.hpFill.scale.x = Math.max(0.01, ratio);
      }
    }
    for (const [id, node] of this.enemyRigs.entries()) {
      if (!seenEnemies.has(id)) node.group.visible = false;
    }

    // 10. Interactables (Pure 3D Hinged Treasure Chests, Portals, Fragments, Awakening Stone)
    const seenInter = new Set<string>();
    const seenChests = new Set<string>();
    for (const inter of st.interactables) {
      if (!inter.sprite.visible || inter.sprite.frame?.texture.key === 'fx_pixel') continue;
      const x = inter.sprite.x * PX_TO_3D;
      const z = inter.sprite.y * PX_TO_3D;
      const inView = Math.abs(x - this.smoothCamLook.x) <= cullRadiusX && Math.abs(z - this.smoothCamLook.z) <= cullRadiusX;

      if (inter.kind === 'chest') {
        seenChests.add(inter.id);
        const isOpen = inter.sprite.frame?.texture.key === 'prop_chest_open';
        let cNode = this.chestNodes.get(inter.id);
        if (!inView) {
          if (cNode) cNode.group.visible = false;
          continue;
        }
        if (!cNode) {
          const isGold = inter.id.includes('boss') || inter.id.includes('rare') || inter.id.includes('crown');
          const built = this.materialBank.buildChest3D(isOpen, isGold);
          this.scene.add(built.group);
          cNode = { group: built.group, lidPivot: built.lidPivot, isOpen };
          this.chestNodes.set(inter.id, cNode);
        }
        cNode.isOpen = isOpen;
        const targetLidRot = isOpen ? -1.18 : 0;
        cNode.lidPivot.rotation.x += (targetLidRot - cNode.lidPivot.rotation.x) * Math.min(1, dt * 10);
        cNode.group.visible = true;
        cNode.group.position.set(x, this.getSurfaceHeightAt3D(st, x, z), z);
        continue;
      }

      seenInter.add(inter.id);
      let node = this.interactableNodes.get(inter.id);
      if (!inView) {
        if (node) node.group.visible = false;
        continue;
      }
      if (!node) {
        node = this.createSimpleSpriteNode(inter.kind === 'interior_exit');
        this.interactableNodes.set(inter.id, node);
      }
      node.group.visible = true;
      node.group.position.set(x, this.getSurfaceHeightAt3D(st, x, z), z);
      node.group.rotation.y = camYawRad;
      const res = this.syncSpriteMeshFrame(
        st.phaserScene,
        inter.sprite,
        node.mesh,
        node.mat,
        node.texKey,
        node.tex,
        0.75
      );
      node.texKey = res.texKey;
      node.tex = res.tex;
      node.mat.color.setHex(inter.sprite.tintTopLeft !== 0xffffff ? inter.sprite.tintTopLeft : 0xffffff);
    }
    for (const [id, node] of this.interactableNodes.entries()) {
      if (!seenInter.has(id)) node.group.visible = false;
    }
    for (const [id, node] of this.chestNodes.entries()) {
      if (!seenChests.has(id)) node.group.visible = false;
    }

    // 11. 3D Landmarks (Fountain Crystal, Forge Floating 3D Weapon, Portals, Fragments)
    const seenLandmarks = new Set<string>();
    for (const lm of st.landmarks) {
      if (!lm.active || (hideOverworld && lm.kind !== 'portal')) continue;
      const lx = lm.x * PX_TO_3D;
      const lz = lm.y * PX_TO_3D;
      if (Math.abs(lx - this.smoothCamLook.x) > cullRadiusX || Math.abs(lz - this.smoothCamLook.z) > cullRadiusX) continue;
      seenLandmarks.add(lm.id);
      const lmSurfY = this.getSurfaceHeightAt3D(st, lx, lz);

      if (lm.kind === 'forge_weapon') {
        this.ensureForgeWeapon(st.equippedWeaponId, st.equippedWeaponCategory, st.equippedWeaponRarity ?? 'Comum');
        this.forgeWeaponAnchor.visible = true;
        this.forgeWeaponAnchor.position.set(lx, lmSurfY + 1.55 + Math.sin(now * 0.0028) * 0.14, lz);
        this.forgeWeaponAnchor.rotation.y += dt * 1.5;
        continue;
      }

      const entry = this.getOrCreateLandmark(lm);
      entry.group.visible = true;
      entry.group.position.set(lx, lmSurfY + 1.5 + Math.sin(now * 0.0026 + lm.x * 0.01) * 0.12, lz);
      entry.spinParts[0].rotation.y += dt * 1.3;
      if (entry.spinParts[1]) {
        entry.spinParts[1].rotation.z += dt * 1.65;
        entry.spinParts[1].rotation.y -= dt * 0.8;
      }
    }
    for (const [id, entry] of this.landmarkGroups.entries()) {
      if (!seenLandmarks.has(id)) entry.group.visible = false;
    }
    if (hideOverworld || !seenLandmarks.has('valdora_forge_weapon_shrine')) {
      this.forgeWeaponAnchor.visible = false;
    }

    // 12. True 3D Ballistic Arrows + Magic Projectiles + World FX
    const spriteProjectiles: Array<{ spr: Phaser.GameObjects.Sprite; yLift?: number }> = [];
    let arrowUsed = 0;
    for (const p of st.projectiles) {
      if (!p.sprite.visible) continue;
      const isArrowProj = Boolean(p.isArrow || p.sprite.frame?.texture.key === 'fx_arrow');
      const ax = p.sprite.x * PX_TO_3D;
      const az = p.sprite.y * PX_TO_3D;
      const pSurfY = this.getSurfaceHeightAt3D(st, ax, az);
      if (isArrowProj && arrowUsed < this.arrow3dPool.length) {
        const slot = this.arrow3dPool[arrowUsed++];
        slot.group.visible = true;
        const ay = pSurfY + (p.z ?? 20) * PX_TO_3D + 0.14;
        slot.group.position.set(ax, ay, az);
        const ori = computeArrowOrientation3D(p.vx ?? 1, p.vy ?? 0, p.vz ?? 0);
        slot.group.rotation.set(ori.pitch, ori.yaw, 0, 'YXZ');
        slot.tipMat.color.setHex(p.color || 0x38bdf8);
        slot.fletchMat.color.setHex(p.color || 0xfef08a);
      } else {
        spriteProjectiles.push({ spr: p.sprite, yLift: pSurfY + 0.72 + (p.z ?? 0) * PX_TO_3D });
      }
    }
    for (let i = arrowUsed; i < this.arrow3dPool.length; i++) {
      this.arrow3dPool[i].group.visible = false;
    }

    this.syncPooledSimpleArray(
      st.phaserScene,
      spriteProjectiles,
      this.projectileNodes,
      this.smoothCamLook.x,
      this.smoothCamLook.z,
      camYawRad,
      true
    );
    if (!hideOverworld) {
      this.syncPooledSimpleArray(
        st.phaserScene,
        st.waterRipples.map((spr) => ({ spr, yLift: -0.095 })),
        this.rippleNodes,
        this.smoothCamLook.x,
        this.smoothCamLook.z,
        camYawRad,
        true,
        true
      );
      this.syncPooledSimpleArray(
        st.phaserScene,
        st.swayGrasses.map((spr) => ({
          spr,
          yLift: this.getSurfaceHeightAt3D(st, spr.x * PX_TO_3D, spr.y * PX_TO_3D),
        })),
        this.grassNodes,
        this.smoothCamLook.x,
        this.smoothCamLook.z,
        camYawRad,
        false
      );
      this.syncPooledSimpleArray(
        st.phaserScene,
        st.butterflies.map((b) => ({ spr: b.spr, yLift: 0.92 })),
        this.butterflyNodes,
        this.smoothCamLook.x,
        this.smoothCamLook.z,
        camYawRad,
        true
      );
      this.syncPooledSimpleArray(
        st.phaserScene,
        st.fireflies.map((f) => ({ spr: f.spr, yLift: 0.85 + Math.sin(now * 0.002 + f.spr.x) * 0.25 })),
        this.fireflyNodes,
        this.smoothCamLook.x,
        this.smoothCamLook.z,
        camYawRad,
        true
      );
      this.syncPooledSimpleArray(
        st.phaserScene,
        st.smokePuffs.map((sm) => ({ spr: sm.spr, yLift: 2.8 + (sm.life / Math.max(0.1, sm.maxLife)) * 1.4 })),
        this.smokeNodes,
        this.smoothCamLook.x,
        this.smoothCamLook.z,
        camYawRad,
        true
      );
      this.syncPooledSimpleArray(
        st.phaserScene,
        st.fallingLeaves.map((l) => ({ spr: l.spr, yLift: 1.45 })),
        this.leafNodes,
        this.smoothCamLook.x,
        this.smoothCamLook.z,
        camYawRad,
        true
      );
      this.syncPooledSimpleArray(
        st.phaserScene,
        st.fountainSparkles.map((sp) => ({ spr: sp.spr, yLift: 1.15 })),
        this.sparkleNodes,
        this.smoothCamLook.x,
        this.smoothCamLook.z,
        camYawRad,
        true
      );
    } else {
      this.rippleNodes.forEach((n) => (n.group.visible = false));
      this.grassNodes.forEach((n) => (n.group.visible = false));
      this.butterflyNodes.forEach((n) => (n.group.visible = false));
      this.fireflyNodes.forEach((n) => (n.group.visible = false));
      this.smokeNodes.forEach((n) => (n.group.visible = false));
      this.leafNodes.forEach((n) => (n.group.visible = false));
      this.sparkleNodes.forEach((n) => (n.group.visible = false));
      if (this.windmillRotorGroup) this.windmillRotorGroup.visible = false;
    }

    // 13. 3D Weapon Trails, Slash Pulses, Status Particles, Loot Drops, Fruit VFX & Floating Popups
    this.render3DWeaponTrails(st);
    this.renderStatusEffects3D(st, now);
    this.renderLootAndFruitVfx3D(st, nowSec);

    for (const slot of this.slashPool) {
      if (!slot.active) continue;
      slot.active.ttl -= dt;
      if (slot.active.ttl <= 0) {
        slot.active = null;
        slot.mesh.visible = false;
      } else {
        const p = 1 - slot.active.ttl / slot.active.maxTtl;
        const sx = slot.active.x * PX_TO_3D;
        const sz = slot.active.y * PX_TO_3D;
        const sSurfY = this.getSurfaceHeightAt3D(st, sx, sz);
        slot.mesh.position.set(sx, sSurfY + 0.72, sz);
        slot.mesh.rotation.set(Math.PI * 0.44, 0, -slot.active.angle - 1.1 + p * 2.2);
        slot.mesh.scale.setScalar(slot.active.scale * (0.75 + p * 0.55));
        slot.mat.opacity = Math.sin(p * Math.PI) * 0.85;
      }
    }

    // Floating 3D Combat & Status Popups
    const activePopIds = new Set<number>();
    for (const pop of st.floatingPopups) {
      if (pop.life <= 0) continue;
      activePopIds.add(pop.id);
      let entry = this.popupNodes.get(pop.id);
      if (!entry) {
        const info = createSpriteLabelTexture(pop.text, pop.color, 'none', pop.bold ? 28 : 22);
        const mat = new THREE.SpriteMaterial({
          map: info.tex,
          transparent: true,
          depthTest: false,
        });
        const sprite = new THREE.Sprite(mat);
        sprite.scale.set((pop.bold ? 0.58 : 0.45) * info.aspect, pop.bold ? 0.58 : 0.45, 1);
        this.scene.add(sprite);
        entry = { sprite, mat, tex: info.tex };
        this.popupNodes.set(pop.id, entry);
      }
      const prog = 1 - pop.life / Math.max(0.01, pop.maxLife);
      const popX = pop.x * PX_TO_3D;
      const popZ = pop.y * PX_TO_3D;
      const popSurfY = this.getSurfaceHeightAt3D(st, popX, popZ);
      entry.sprite.position.set(popX, popSurfY + 1.45 + prog * 0.95, popZ);
      entry.mat.opacity = Math.max(0, 1 - prog * 0.85);
    }
    for (const [id, entry] of this.popupNodes.entries()) {
      if (!activePopIds.has(id)) {
        this.scene.remove(entry.sprite);
        entry.tex.dispose();
        entry.mat.dispose();
        this.popupNodes.delete(id);
      }
    }

    this.combatVfx.update(dt, nowSec);
    this.postFx.setCombatChromaticPulse(this.combatVfx.juiceState.chromaticPulse);
    if (!this.contextLost) {
      try {
        this.postFx.render(dt);
      } catch {
        try {
          this.renderer.setRenderTarget(null);
          this.renderer.render(this.scene, this.camera);
        } catch {
          // Keep tick loop alive even if WebGL momentarily rejects a draw
        }
      }
    }

    if (this.isSoftwareGl) {
      afterSoftwareDraw(this.renderer, this.tick, (id) => {
        this.timerId = id;
      });
    } else {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  private updateWaterParticles3D(
    st: World3DSyncState,
    px3d: number,
    pz3d: number,
    dt: number,
    nowSec: number
  ): void {
    const indoors = st.inDungeon || st.inInterior;
    if (indoors) {
      this.waterParticleInstanced.count = 0;
      return;
    }

    // Spawn surface foam sparkles on nearby water tiles & splash droplets if actor steps/lands near water
    const tx = Math.floor(px3d);
    const tz = Math.floor(pz3d);
    const tileHere = st.worldData.tiles[tz]?.[tx];
    const nearWater = tileHere === 'water';
    const speedSq = st.velX * st.velX + st.velY * st.velY;

    const spawnParticle = (
      x: number,
      y: number,
      z: number,
      vx: number,
      vy: number,
      vz: number,
      maxLife: number,
      kind: 'foam' | 'splash'
    ) => {
      for (let i = 0; i < this.waterParticlesState.length; i++) {
        const slot = this.waterParticlesState[i];
        if (!slot.active) {
          slot.active = true;
          slot.x = x;
          slot.y = y;
          slot.z = z;
          slot.vx = vx;
          slot.vy = vy;
          slot.vz = vz;
          slot.life = maxLife;
          slot.maxLife = maxLife;
          slot.kind = kind;
          return;
        }
      }
    };

    if (nearWater && (speedSq > 0.25 || (!this.lastPlayerTileWater && nearWater))) {
      for (let s = 0; s < 3; s++) {
        const a = Math.random() * Math.PI * 2;
        spawnParticle(
          px3d + (Math.random() - 0.5) * 0.4,
          -0.06,
          pz3d + (Math.random() - 0.5) * 0.4,
          Math.cos(a) * 1.4,
          1.6 + Math.random() * 1.5,
          Math.sin(a) * 1.4,
          0.45 + Math.random() * 0.25,
          'splash'
        );
      }
    }
    this.lastPlayerTileWater = nearWater;

    // Ambient flowing river sparkles & waterfall mist
    if (Math.random() < 0.72) {
      const rx = tx + Math.floor((Math.random() - 0.5) * 26);
      const rz = tz + Math.floor((Math.random() - 0.5) * 24);
      const rt = st.worldData.tiles[rz]?.[rx];
      if (rt === 'water' || rt === 'bridge') {
        spawnParticle(
          rx + Math.random(),
          -0.1,
          rz + Math.random(),
          0.35 + Math.random() * 0.3,
          0.35 + Math.random() * 0.35,
          0.18 + Math.sin(nowSec + rx) * 0.15,
          0.65 + Math.random() * 0.45,
          'foam'
        );
      }
    }

    let count = 0;
    for (let i = 0; i < this.waterParticlesState.length; i++) {
      const p = this.waterParticlesState[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      if (p.kind === 'splash') {
        p.vy -= 7.2 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (count < 220) {
        const k = Math.max(0.15, p.life / Math.max(0.05, p.maxLife));
        const sc = (p.kind === 'splash' ? 1.35 : 0.9) * k;
        _tmpDummy.position.set(p.x, p.y, p.z);
        _tmpDummy.scale.setScalar(sc);
        _tmpDummy.rotation.set(nowSec * 3, nowSec * 2.5, 0);
        _tmpDummy.updateMatrix();
        this.waterParticleInstanced.setMatrixAt(count++, _tmpDummy.matrix);
      }
    }
    this.waterParticleInstanced.count = count;
    this.waterParticleInstanced.instanceMatrix.needsUpdate = true;
  }

  private stepSurface: StepSurface = 'grass';
  private weaponFx: WeaponFx | null = null;
  private fxMove = '';
  private fxProgress = 0;
  private fxFired = false;

  /** Troca o boneco procedural pelo modelo anime assim que ele termina de carregar. */
  private syncAnimeHero(st: World3DSyncState, isFP: boolean, dt: number): void {
    const rig = this.playerRig!;
    if (!this.animeHeroRequested) {
      this.animeHeroRequested = true;
      AnimeCharacter.load('deoor.glb', 1.92)
        .then((hero) => {
          if (this.disposed) return hero.dispose();
          hero.brawn();
          hero.onStep = (running) => soundEngine.playFootstep(this.stepSurface, running);
          this.animeHero = hero;
          this.playerGroup.add(hero.root);
        })
        .catch((e) => console.warn('Deoor 3D indisponível, usando o modelo antigo:', e));
    }
    const hero = this.animeHero;
    if (!hero) return;
    const show = !st.hidePlayerHero && !isFP;
    hero.root.visible = show;
    if (!show) return;
    rig.root.visible = false;

    const weaponKey = `${st.equippedWeaponId}_${st.equippedWeaponCategory}_${st.equippedWeaponRarity ?? 'Comum'}`;
    if (weaponKey !== this.animeHeroWeaponKey) {
      this.animeHeroWeaponKey = weaponKey;
      this.bladeTrails.forEach((b) => b.trail.dispose());
      this.bladeTrails = [];
      hero.unequipAll();
      this.animeHeroWeapons.forEach((w) => {
        w.root.parent?.removeFromParent();
        w.dispose();
      });
      const category = st.equippedWeaponCategory;
      const sides: Array<'left' | 'right'> =
        category === 'Espadas Duplas' ? ['right', 'left'] : category === 'Arco' || category === 'Grimório' ? ['left'] : ['right'];
      if (category === 'Espada e Escudo') sides.push('left');
      this.animeHeroWeapons = sides.map((side) => {
        const rarity = st.equippedWeaponRarity ?? 'Comum';
        const built = buildHeroWeapon(st.equippedWeaponId, category, rarity, side);
        const shield = category === 'Espada e Escudo' && side === 'left';
        hero.equip(built.root, category, side);
        if (!shield && category !== 'Arco' && category !== 'Grimório') {
          const tint: Record<string, number> = { Comum: 0x9fc4ff, Incomum: 0x45e07a, Rara: 0x3b9dff, 'Épica': 0xb266ff, 'Lendária': 0xffb020, 'Mítica': 0xff3b5c };
          this.bladeTrails.push({ trail: new BladeTrail(this.scene, tint[rarity] ?? 0x9fc4ff), blade: built.root, tip: built.tip });
        }
        return built;
      });
      hero.style = category;
    }
    void hero.wear(st.playerOutfitId, st.playerGear).catch((e) => console.warn('Armadura indisponível:', e));
    hero.root.rotation.y = rig.root.rotation.y;
    const liquid = st.playerLiquid ?? null;
    const scaleY = this.playerGroup.scale.y || 1;
    const surface = liquid
      ? (LIQUID_LEVEL + waveHeight(this.playerGroup.position.x, this.playerGroup.position.z, this.liquidUniforms.uTime.value) - this.playerGroup.position.y) / scaleY
      : 0;
    // na lava afunda até os joelhos; na água quem decide a altura é o nado
    hero.root.position.y = st.playerZ * PX_TO_3D + (liquid === 'lava' ? surface - 0.42 : 0);
    // o relevo só existe ao ar livre; ponte é plana
    hero.ground =
      liquid || st.inDungeon || st.inInterior || st.playerZ > 0.5
        ? null
        : (x, z) => this.getSurfaceHeightAt3D(st, x, z);
    if (st.inDungeon) this.stepSurface = 'stone';
    else if (st.inInterior) this.stepSurface = 'wood';
    else {
      const tile = String(st.worldData.tiles[Math.floor(st.player.y * PX_TO_3D)]?.[Math.floor(st.player.x * PX_TO_3D)] ?? '');
      this.stepSurface = /water/.test(tile) ? 'water' : /bridge|wood/.test(tile) ? 'wood' : /snow|ice/.test(tile) ? 'snow'
        : /sand|desert|dirt/.test(tile) ? 'sand' : /stone|cobble|road|plaza|path|ruin|floor/.test(tile) ? 'stone' : 'grass';
    }
    if (liquid === 'water') hero.swim(dt, surface);
    else hero.update(st.playerAnimName, st.playerActionProgress, dt);
    this.weaponFx ??= new WeaponFx(this.scene);
    const move = st.playerAnimName;
    const striking = move.startsWith('atk') || move === 'cast';
    const hitAt = HIT_AT[st.equippedWeaponCategory] ?? 0.4;
    // um efeito por golpe: quando a animação passa pelo momento do impacto
    if (striking && (move !== this.fxMove || st.playerActionProgress < this.fxProgress)) this.fxFired = false;
    if (striking && !this.fxFired && st.playerActionProgress >= hitAt) {
      this.fxFired = true;
      this.weaponFx.strike(
        st.equippedWeaponCategory, st.equippedWeaponId, move, move === 'atk3' ? 2 : move === 'atk2' ? 1 : 0,
        this.playerGroup.position.clone(), rig.root.rotation.y, CHAR_SCALE
      );
    }
    this.fxMove = move;
    this.fxProgress = st.playerActionProgress;
    this.playerGroup.updateMatrixWorld(true);
    const swinging = st.playerAnimName.startsWith('atk');
    for (const b of this.bladeTrails) {
      b.trail.update(
        b.blade.localToWorld(new THREE.Vector3(0, b.tip, 0)),
        b.blade.localToWorld(new THREE.Vector3(0, b.tip * 0.35, 0)),
        swinging,
        dt
      );
    }
  }

  /** NPCs e aldeões: mesmo esquema do herói, um modelo por papel. */
  private syncAnimeNpc(
    node: { group: THREE.Group; rig: Character3DRig },
    role: string,
    moving: boolean,
    dt: number
  ): void {
    // modelo anime só para quem está perto; no celular, no máximo 3 de cada vez
    const near = node.group.position.distanceToSquared(this.playerGroup.position) < (this.isMobile ? 18 * 18 : 30 * 30);
    if (!near || (this.isMobile && this.animeNpcBudget <= 0)) {
      const hidden = this.animeNpcs.get(node.group);
      if (hidden) hidden.root.visible = false;
      // sem vaga para o modelo anime: some em vez de aparecer o boneco antigo
      node.rig.root.visible = false;
      return;
    }
    this.animeNpcBudget--;
    if (!this.animeNpcs.has(node.group)) {
      this.animeNpcs.set(node.group, null);
      AnimeCharacter.load(`npc/${role}.glb`, node.rig.height3d * 1.12, ['idle', 'walk'])
        .then((npc) => {
          if (this.disposed) return npc.dispose();
          this.animeNpcs.set(node.group, npc);
        })
        .catch((e) => console.warn(`NPC 3D ${role} indisponível:`, e));
    }
    const npc = this.animeNpcs.get(node.group);
    node.rig.root.visible = false;
    if (!npc) return;
    if (npc.root.parent !== node.group) node.group.add(npc.root);
    npc.root.visible = true;
    npc.root.rotation.y = node.rig.root.rotation.y;
    npc.update(moving ? 'walk' : 'idle', 0, dt);
  }

  private nature = new NatureBank();
  private monsters = new Map<THREE.Group, CreatureModel | null>();

  private syncMonster(en: { kind: string }, node: { group: THREE.Group; rig: Character3DRig }, anim: CharacterAnimState, dt: number): void {
    if (!this.monsters.has(node.group)) {
      this.monsters.set(node.group, null);
      MonsterModel.create(en.kind)
        .then((m) => {
          if (this.disposed) return m.dispose();
          this.monsters.set(node.group, m);
        })
        .catch((e) => console.warn(`Monstro 3D ${en.kind} indisponível:`, e));
    }
    const model = this.monsters.get(node.group);
    node.rig.root.visible = false;
    if (!model) return;
    if (model.root.parent !== node.group) node.group.add(model.root);
    model.root.rotation.y = node.rig.root.rotation.y;
    model.update(anim, dt);
  }

  private cineYaw: number | null = null;

  private syncAnimeBoss(
    en: World3DEnemyRef,
    node: { group: THREE.Group; rig: Character3DRig },
    anim: CharacterAnimState,
    dt: number
  ): void {
    if (!this.animeBosses.has(en.id)) {
      this.animeBosses.set(en.id, null);
      AnimeCharacter.load('corrompido.glb', 2.9)
        .then((boss) => {
          if (this.disposed) return boss.dispose();
          const sword = buildWeapon3DModel('wpn_iron_blades', 'Espadas Duplas', undefined, 'held_right', 'Comum');
          sword.slashArcMesh.visible = false;
          const sock = new THREE.Group();
          sock.rotation.x = -Math.PI / 2;
          sock.scale.setScalar(0.85);
          sock.add(sword.root);
          boss.hold(sock, 'right');
          this.animeBosses.set(en.id, boss);
        })
        .catch((e) => console.warn('Boss 3D indisponível, usando o modelo antigo:', e));
    }
    const boss = this.animeBosses.get(en.id);
    if (!boss) return;
    if (boss.root.parent !== node.group) node.group.add(boss.root);
    node.rig.root.visible = false;
    // na apresentação o chefe encara a câmera
    boss.root.rotation.y = this.cineYaw ?? node.rig.root.rotation.y;
    boss.update(anim, anim === 'recover' ? 1 : 0.22, dt);
  }

  public dispose(): void {
    this.disposed = true;
    this.animeHero?.dispose();
    this.weaponFx?.dispose();
    this.bladeTrails.forEach((b) => b.trail.dispose());
    this.animeNpcs.forEach((n) => n?.dispose());
    this.animeBosses.forEach((b) => b?.dispose());
    this.monsters.forEach((m) => m?.dispose());
    this.nature.dispose();
    this.animeHeroWeapons.forEach((w) => w.dispose());
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    clearTimeout(this.timerId);
    if (this.currentForgeWeapon) {
      this.currentForgeWeapon.dispose();
    }
    this.playerRig?.dispose();
    this.standRig?.dispose();
    for (const n of this.npcRigs.values()) n.rig.dispose();
    for (const n of this.ambientRigs.values()) n.rig.dispose();
    for (const n of this.enemyRigs.values()) n.rig.dispose();
    this.npcRigs.clear();
    this.ambientRigs.clear();
    this.enemyRigs.clear();

    const disposePool = (col: Iterable<PooledSpriteMesh>) => {
      for (const n of col) n.tex?.dispose();
    };
    disposePool(this.propNodes.values());
    disposePool(this.interactableNodes.values());
    disposePool(this.projectileNodes);
    disposePool(this.butterflyNodes);
    disposePool(this.fireflyNodes);
    disposePool(this.smokeNodes);
    disposePool(this.leafNodes);
    disposePool(this.sparkleNodes);
    this.waterfallGroups.forEach((g) => g.userData.dispose());
    this.ultimates.forEach((u) => u.dispose());
    disposePool(this.rippleNodes);
    disposePool(this.grassNodes);
    this.chestNodes.clear();

    for (const entry of this.popupNodes.values()) {
      entry.tex.dispose();
      entry.mat.dispose();
    }
    this.popupNodes.clear();

    this.interiorLocalGeos.forEach((g) => g.dispose());
    this.interiorLocalMats.forEach((m) => m.dispose());
    this.baseTextureCache.forEach((t) => t.dispose());
    this.baseTextureCache.clear();
    this.extraTextures.forEach((t) => t.dispose());
    this.extraTextures = [];
    this.sharedGeos.forEach((g) => g.dispose());
    this.sharedMats.forEach((m) => m.dispose());
    this.skyDome.dispose();
    this.combatVfx.dispose();
    this.postFx.dispose();
    this.materialBank.dispose();
    this.medievalGround.dispose();
    this.surfaceBumps.dispose();
    this.shadowTex.dispose();
    this.bumpTex.dispose();
    this.envTex.dispose();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored, false);
    try {
      this.renderer.renderLists.dispose();
    } catch {
      // Ignore if context already lost
    }
    this.renderer.dispose();
    try {
      this.renderer.forceContextLoss();
    } catch {
      // Ignore browsers that block manual context loss
    }
  }
}
