export const TILE_SIZE = 32;
export const MAP_COLS = 720;
export const MAP_ROWS = 540;

export type TileKind =
  | 'grass'
  | 'flower'
  | 'path'
  | 'cobble'
  | 'water'
  | 'bridge'
  | 'ruin'
  | 'void'
  | 'farmland'
  | 'cliff'
  | 'snow'
  | 'dark_grass'
  | 'sand'
  | 'volcanic'
  | 'lava'
  | 'ice'
  | 'bamboo'
  | 'sakura_grass'
  | 'mushroom_floor'
  | 'coral_sand'
  | 'canyon'
  | 'lavender';

export type PropKind =
  | 'tree'
  | 'tree_sakura'
  | 'pine'
  | 'tree_void'
  | 'bamboo_stalk'
  | 'giant_mushroom'
  | 'coral_reef'
  | 'pagoda'
  | 'crystal_amber'
  | 'pillar'
  | 'house'
  | 'tavern'
  | 'house_red'
  | 'forge'
  | 'fountain'
  | 'stall_red'
  | 'stall_blue'
  | 'windmill'
  | 'watchtower'
  | 'fortress_wall_h'
  | 'fortress_wall_v'
  | 'fortress_tower'
  | 'fortress_gate_h'
  | 'fortress_gate_v'
  | 'ruin_tower'
  | 'ruin_arch'
  | 'cave_mouth'
  | 'fishing_cabin'
  | 'rowboat'
  | 'tent_camp'
  | 'tent_desert'
  | 'crystal_violet'
  | 'frost_crystal'
  | 'obsidian_spire'
  | 'palm'
  | 'cactus'
  | 'portal_dungeon'
  | 'bridge_pier'
  | 'bush'
  | 'rock'
  | 'mushroom'
  | 'hay'
  | 'fence_h'
  | 'fence_v'
  | 'lantern'
  | 'signpost';

export interface WorldPropPlacement {
  id: string;
  kind: PropKind;
  tx: number;
  ty: number;
  solid: boolean;
  sway?: boolean;
  lightRadius?: number;
}

export type DungeonInteriorKind =
  | 'tavern'
  | 'common_cave'
  | 'abandoned_mine'
  | 'ancient_dungeon'
  | 'subterranean_temple'
  | 'boss_dungeon'
  | 'stand_chamber'
  | 'glacier_citadel'
  | 'astral_observatory'
  | 'abyssal_catacombs'
  | 'sky_sanctum'
  | 'bamboo_temple'
  | 'coral_grotto';

export type InteractableKind =
  | 'chest'
  | 'fragment'
  | 'mechanism'
  | 'flame_portal'
  | 'void_altar'
  | 'awakening_stone'
  | 'tavern_door'
  | 'cave_door'
  | 'dungeon_door';

export interface WorldInteractable {
  id: string;
  kind: InteractableKind;
  tx: number;
  ty: number;
  label: string;
  rewardCoins?: number;
  rewardItem?: string;
  interiorKind?: DungeonInteriorKind;
}

export interface EnemySpawnPoint {
  id: string;
  kind:
    | 'slime'
    | 'wolf'
    | 'goblin'
    | 'goblin_archer'
    | 'ruin_guardian'
    | 'boss_guardian'
    | 'training_dummy'
    | 'void_guardian';
  tx: number;
  ty: number;
}

export interface NpcSpawnPoint {
  id: 'lyra' | 'borin' | 'eron' | 'explorer';
  name: string;
  tx: number;
  ty: number;
}

export interface AmbientActorSpawn {
  id: string;
  kind: 'villager_a' | 'villager_b' | 'farmer' | 'cow' | 'chicken';
  tx: number;
  ty: number;
  patrolRadiusPx: number;
}

export interface AnimatedSpot {
  id: string;
  kind: 'waterfall' | 'windmill' | 'crystal_glow' | 'torch_glow' | 'campfire';
  tx: number;
  ty: number;
}

export interface EldoriaWorldData {
  tiles: TileKind[][];
  solid: boolean[][];
  props: WorldPropPlacement[];
  interactables: WorldInteractable[];
  npcs: NpcSpawnPoint[];
  enemies: EnemySpawnPoint[];
  ambientActors: AmbientActorSpawn[];
  animatedSpots: AnimatedSpot[];
  playerSpawn: { tx: number; ty: number };
}

export class WorldBuildHelper {
  public readonly tiles: TileKind[][];
  public readonly solid: boolean[][];
  public readonly props: WorldPropPlacement[] = [];
  public readonly interactables: WorldInteractable[] = [];
  public readonly npcs: NpcSpawnPoint[] = [];
  public readonly enemies: EnemySpawnPoint[] = [];
  public readonly ambientActors: AmbientActorSpawn[] = [];
  public readonly animatedSpots: AnimatedSpot[] = [];

  constructor() {
    this.tiles = [];
    this.solid = [];
    for (let y = 0; y < MAP_ROWS; y++) {
      this.tiles[y] = [];
      this.solid[y] = [];
      for (let x = 0; x < MAP_COLS; x++) {
        const isFlower = (x * 17 + y * 31) % 23 === 0;
        this.tiles[y][x] = isFlower ? 'flower' : 'grass';
        this.solid[y][x] = x === 0 || y === 0 || x === MAP_COLS - 1 || y === MAP_ROWS - 1;
      }
    }
  }

  public paintRect(x0: number, y0: number, w: number, h: number, kind: TileKind, isSolid = false): void {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        if (y > 0 && y < MAP_ROWS - 1 && x > 0 && x < MAP_COLS - 1) {
          this.tiles[y][x] = kind;
          this.solid[y][x] = isSolid;
        }
      }
    }
  }

  public paintEllipse(cx: number, cy: number, rx: number, ry: number, kind: TileKind, isSolid = false): void {
    const x0 = Math.max(1, Math.floor(cx - rx));
    const x1 = Math.min(MAP_COLS - 2, Math.ceil(cx + rx));
    const y0 = Math.max(1, Math.floor(cy - ry));
    const y1 = Math.min(MAP_ROWS - 2, Math.ceil(cy + ry));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nx = (x - cx) / Math.max(0.5, rx);
        const ny = (y - cy) / Math.max(0.5, ry);
        if (nx * nx + ny * ny <= 1.0) {
          this.tiles[y][x] = kind;
          this.solid[y][x] = isSolid;
        }
      }
    }
  }

  public markSolidRect(x0: number, y0: number, w: number, h: number, isSolid = true): void {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        if (y > 0 && y < MAP_ROWS - 1 && x > 0 && x < MAP_COLS - 1) {
          this.solid[y][x] = isSolid;
        }
      }
    }
  }

  public isRoadOrWater(tx: number, ty: number): boolean {
    const t = this.tiles[ty]?.[tx];
    return !t || t === 'path' || t === 'bridge' || t === 'cobble' || t === 'water' || t === 'farmland';
  }

  public addProp(prop: WorldPropPlacement): void {
    this.props.push(prop);
    if (prop.solid && prop.ty > 0 && prop.ty < MAP_ROWS - 1 && prop.tx > 0 && prop.tx < MAP_COLS - 1) {
      this.solid[prop.ty][prop.tx] = true;
    }
  }

  public addTree(id: string, tx: number, ty: number, variant: 'tree' | 'pine' | 'tree_void' = 'tree'): void {
    if (this.isRoadOrWater(tx, ty)) return;
    const t = this.tiles[ty]?.[tx];
    if (t === 'cliff' || t === 'snow') return;
    this.addProp({ id, kind: variant, tx, ty, solid: true, sway: true });
  }
}
