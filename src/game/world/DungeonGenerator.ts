import { DungeonInteriorKind } from './regions/types';
export type { DungeonInteriorKind };

export type InteriorTileKind =
  | 'wall'
  | 'stone_floor'
  | 'wood_floor'
  | 'magma_floor'
  | 'temple_floor'
  | 'void_floor'
  | 'exit_pad'
  | 'table_prop';

export interface InteriorChestDef {
  id: string;
  tx: number;
  ty: number;
  label: string;
  rewardCoins: number;
  rewardItem?: string;
}

export interface InteriorEnemyDef {
  id: string;
  kind: 'slime' | 'goblin' | 'goblin_archer' | 'ruin_guardian' | 'void_guardian' | 'boss_guardian';
  tx: number;
  ty: number;
  isBoss?: boolean;
  customName?: string;
  maxHp?: number;
  damage?: number;
}

export interface DungeonInteriorLayout {
  kind: DungeonInteriorKind;
  title: string;
  subtitle: string;
  cols: number;
  rows: number;
  tileSize: number;
  originPxX: number;
  originPxY: number;
  accentColor: number;
  accentHex: string;
  tiles: InteriorTileKind[][];
  solid: boolean[][];
  playerSpawn: { tx: number; ty: number };
  exitTile: { tx: number; ty: number };
  chests: InteriorChestDef[];
  enemies: InteriorEnemyDef[];
  torches: Array<{ tx: number; ty: number }>;
  rewardStandIds?: string[];
  rewardFruitId?: string;
  rewardItemId?: string;
}

function makeGrid(cols: number, rows: number, fillTile: InteriorTileKind, borderSolid = true) {
  const tiles: InteriorTileKind[][] = [];
  const solid: boolean[][] = [];
  for (let y = 0; y < rows; y++) {
    tiles[y] = [];
    solid[y] = [];
    for (let x = 0; x < cols; x++) {
      const isBorder = x === 0 || y === 0 || x === cols - 1 || y === rows - 1;
      tiles[y][x] = isBorder ? 'wall' : fillTile;
      solid[y][x] = borderSolid && isBorder;
    }
  }
  return { tiles, solid };
}

function carveRect(
  tiles: InteriorTileKind[][],
  solid: boolean[][],
  x0: number,
  y0: number,
  w: number,
  h: number,
  tile: InteriorTileKind,
  isSolid = false
): void {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      if (y > 0 && y < tiles.length - 1 && x > 0 && x < tiles[0].length - 1) {
        tiles[y][x] = tile;
        solid[y][x] = isSolid;
      }
    }
  }
}

export function generateDungeonInterior(kind: DungeonInteriorKind): DungeonInteriorLayout {
  const tileSize = 32;
  const originPxX = 28000;
  const originPxY = 28000;

  if (kind === 'tavern') {
    const cols = 18;
    const rows = 14;
    const { tiles, solid } = makeGrid(cols, rows, 'wood_floor');
    // Bar counter & cozy dining tables
    carveRect(tiles, solid, 2, 2, 6, 2, 'table_prop', true);
    carveRect(tiles, solid, 11, 4, 2, 2, 'table_prop', true);
    carveRect(tiles, solid, 11, 8, 2, 2, 'table_prop', true);
    carveRect(tiles, solid, 4, 7, 2, 2, 'table_prop', true);
    tiles[rows - 2][8] = 'exit_pad';
    tiles[rows - 2][9] = 'exit_pad';

    return {
      kind,
      title: 'Taverna de Valdora',
      subtitle: 'Refúgio aconchegante dos aventureiros de Eldoria',
      cols,
      rows,
      tileSize,
      originPxX,
      originPxY,
      accentColor: 0xf59e0b,
      accentHex: '#f59e0b',
      tiles,
      solid,
      playerSpawn: { tx: 8, ty: rows - 3 },
      exitTile: { tx: 8, ty: rows - 2 },
      chests: [
        {
          id: 'chest_tavern_elixir',
          tx: 15,
          ty: 3,
          label: 'Baú da Guilda da Taverna',
          rewardCoins: 75,
          rewardItem: 'pot_vida_menor',
        },
      ],
      enemies: [],
      torches: [
        { tx: 3, ty: 1 },
        { tx: 14, ty: 1 },
        { tx: 1, ty: 7 },
        { tx: cols - 2, ty: 7 },
      ],
    };
  }

  if (kind === 'common_cave' || kind === 'abandoned_mine') {
    const isMine = kind === 'abandoned_mine';
    const cols = isMine ? 46 : 44;
    const rows = 34;
    const { tiles, solid } = makeGrid(cols, rows, 'wall', true);
    // Entry chamber -> Main Cavern -> West Wing -> East Wing -> Deep North Vault
    carveRect(tiles, solid, 17, 26, 10, 6, 'stone_floor', false);
    carveRect(tiles, solid, 20, 19, 4, 8, 'stone_floor', false);
    carveRect(tiles, solid, 12, 12, 20, 9, 'stone_floor', false);
    carveRect(tiles, solid, 3, 14, 10, 8, 'stone_floor', false);
    carveRect(tiles, solid, 31, 14, cols - 34, 8, 'stone_floor', false);
    carveRect(tiles, solid, 20, 7, 4, 6, 'stone_floor', false);
    carveRect(tiles, solid, 9, 2, cols - 18, 7, 'stone_floor', false);
    // Solid structural stone pillars for tactical combat & wall impact
    carveRect(tiles, solid, 15, 15, 2, 2, 'wall', true);
    carveRect(tiles, solid, 27, 15, 2, 2, 'wall', true);
    carveRect(tiles, solid, 14, 4, 2, 2, 'wall', true);
    carveRect(tiles, solid, cols - 16, 4, 2, 2, 'wall', true);

    tiles[30][21] = 'exit_pad';
    tiles[30][22] = 'exit_pad';

    return {
      kind,
      title: isMine ? 'Mina Abandonada de Solara' : 'Caverna Sombria do Sul',
      subtitle: isMine
        ? 'Galerias profundas escavadas em busca de Minério de Eldoria'
        : 'Gruta vasta tomada por hordas de monstros subterrâneos',
      cols,
      rows,
      tileSize,
      originPxX,
      originPxY,
      accentColor: isMine ? 0xf59e0b : 0x38bdf8,
      accentHex: isMine ? '#f59e0b' : '#38bdf8',
      tiles,
      solid,
      playerSpawn: { tx: 21, ty: 28 },
      exitTile: { tx: 21, ty: 30 },
      chests: [
        {
          id: isMine ? 'chest_mine_ore' : 'chest_cave_south',
          tx: 22,
          ty: 4,
          label: isMine ? 'Baú Principal da Mina' : 'Baú Profundo da Caverna',
          rewardCoins: isMine ? 220 : 160,
          rewardItem: 'mat_ferro_eldoria',
        },
        {
          id: isMine ? 'chest_mine_west' : 'chest_cave_west',
          tx: 5,
          ty: 17,
          label: isMine ? 'Baú dos Trilhos Oeste' : 'Baú da Câmara Oeste',
          rewardCoins: isMine ? 140 : 110,
          rewardItem: 'pot_vida_menor',
        },
      ],
      enemies: isMine
        ? [
            { id: 'mine_gob_1', kind: 'goblin', tx: 18, ty: 18 },
            { id: 'mine_gob_2', kind: 'goblin_archer', tx: 25, ty: 18 },
            { id: 'mine_sl_1', kind: 'slime', tx: 14, ty: 13 },
            { id: 'mine_gob_3', kind: 'goblin', tx: 7, ty: 17 },
            { id: 'mine_gob_4', kind: 'goblin_archer', tx: 6, ty: 20 },
            { id: 'mine_gob_5', kind: 'goblin', tx: 36, ty: 17 },
            { id: 'mine_rg_1', kind: 'ruin_guardian', tx: 38, ty: 19 },
            { id: 'mine_rg_2', kind: 'ruin_guardian', tx: 18, ty: 5 },
            { id: 'mine_rg_3', kind: 'ruin_guardian', tx: 28, ty: 5 },
          ]
        : [
            { id: 'cc_sl_1', kind: 'slime', tx: 18, ty: 18 },
            { id: 'cc_gob_1', kind: 'goblin', tx: 25, ty: 17 },
            { id: 'cc_sl_2', kind: 'slime', tx: 7, ty: 17 },
            { id: 'cc_gob_2', kind: 'goblin_archer', tx: 6, ty: 20 },
            { id: 'cc_gob_3', kind: 'goblin', tx: 35, ty: 17 },
            { id: 'cc_goba_2', kind: 'goblin_archer', tx: 37, ty: 20 },
            { id: 'cc_rg_1', kind: 'ruin_guardian', tx: 19, ty: 5 },
            { id: 'cc_gob_4', kind: 'goblin', tx: 26, ty: 5 },
          ],
      torches: [
        { tx: 18, ty: 26 },
        { tx: 25, ty: 26 },
        { tx: 13, ty: 12 },
        { tx: 30, ty: 12 },
        { tx: 4, ty: 14 },
        { tx: cols - 5, ty: 14 },
        { tx: 10, ty: 2 },
        { tx: cols - 11, ty: 2 },
      ],
    };
  }

  if (kind === 'ancient_dungeon') {
    const cols = 48;
    const rows = 36;
    const { tiles, solid } = makeGrid(cols, rows, 'wall', true);
    carveRect(tiles, solid, 19, 28, 10, 6, 'temple_floor', false);
    carveRect(tiles, solid, 22, 21, 4, 8, 'temple_floor', false);
    carveRect(tiles, solid, 4, 15, 40, 7, 'temple_floor', false);
    carveRect(tiles, solid, 4, 8, 8, 8, 'temple_floor', false);
    carveRect(tiles, solid, 36, 8, 8, 8, 'temple_floor', false);
    carveRect(tiles, solid, 22, 9, 4, 7, 'temple_floor', false);
    carveRect(tiles, solid, 10, 2, 28, 8, 'temple_floor', false);
    // Ancient stone pillars
    carveRect(tiles, solid, 15, 17, 2, 2, 'wall', true);
    carveRect(tiles, solid, 31, 17, 2, 2, 'wall', true);
    carveRect(tiles, solid, 17, 5, 2, 2, 'wall', true);
    carveRect(tiles, solid, 29, 5, 2, 2, 'wall', true);
    tiles[32][23] = 'exit_pad';
    tiles[32][24] = 'exit_pad';

    return {
      kind,
      title: 'Masmorra Antiga de Solara',
      subtitle: 'Vastidão de ruínas sepultadas protegida por sentinelas antigas',
      cols,
      rows,
      tileSize,
      originPxX,
      originPxY,
      accentColor: 0xfbbf24,
      accentHex: '#fbbf24',
      tiles,
      solid,
      playerSpawn: { tx: 23, ty: 30 },
      exitTile: { tx: 23, ty: 32 },
      chests: [
        {
          id: 'chest_ancient_katana_gem',
          tx: 24,
          ty: 4,
          label: 'Relicário da Masmorra Antiga',
          rewardCoins: 280,
          rewardItem: 'mat_ferro_eldoria',
        },
        {
          id: 'chest_ancient_east_wing',
          tx: 40,
          ty: 10,
          label: 'Cofre dos Sentinelas Leste',
          rewardCoins: 190,
          rewardItem: 'pot_vida_menor',
        },
      ],
      enemies: [
        { id: 'ad_gob_1', kind: 'goblin', tx: 11, ty: 18 },
        { id: 'ad_goba_1', kind: 'goblin_archer', tx: 37, ty: 18 },
        { id: 'ad_gob_2', kind: 'goblin', tx: 24, ty: 18 },
        { id: 'ad_rg_1', kind: 'ruin_guardian', tx: 8, ty: 11 },
        { id: 'ad_goba_2', kind: 'goblin_archer', tx: 40, ty: 12 },
        { id: 'ad_rg_2', kind: 'ruin_guardian', tx: 20, ty: 6 },
        { id: 'ad_rg_3', kind: 'ruin_guardian', tx: 27, ty: 6 },
        { id: 'ad_vg_1', kind: 'void_guardian', tx: 13, ty: 5 },
        { id: 'ad_vg_2', kind: 'void_guardian', tx: 34, ty: 5 },
      ],
      torches: [
        { tx: 20, ty: 28 },
        { tx: 27, ty: 28 },
        { tx: 6, ty: 15 },
        { tx: 41, ty: 15 },
        { tx: 6, ty: 8 },
        { tx: 41, ty: 8 },
        { tx: 13, ty: 2 },
        { tx: 24, ty: 2 },
        { tx: 34, ty: 2 },
      ],
    };
  }

  if (kind === 'subterranean_temple') {
    const cols = 50;
    const rows = 38;
    const { tiles, solid } = makeGrid(cols, rows, 'wall', true);
    carveRect(tiles, solid, 20, 30, 10, 6, 'temple_floor', false);
    carveRect(tiles, solid, 23, 23, 4, 8, 'temple_floor', false);
    carveRect(tiles, solid, 5, 16, 40, 8, 'temple_floor', false);
    carveRect(tiles, solid, 5, 6, 9, 11, 'temple_floor', false);
    carveRect(tiles, solid, 36, 6, 9, 11, 'temple_floor', false);
    carveRect(tiles, solid, 16, 2, 18, 15, 'temple_floor', false);
    carveRect(tiles, solid, 14, 7, 3, 4, 'temple_floor', false);
    carveRect(tiles, solid, 33, 7, 3, 4, 'temple_floor', false);
    // Temple colonnade pillars
    carveRect(tiles, solid, 18, 19, 2, 2, 'wall', true);
    carveRect(tiles, solid, 30, 19, 2, 2, 'wall', true);
    carveRect(tiles, solid, 19, 6, 2, 2, 'wall', true);
    carveRect(tiles, solid, 29, 6, 2, 2, 'wall', true);
    tiles[34][24] = 'exit_pad';
    tiles[34][25] = 'exit_pad';

    return {
      kind,
      title: 'Templo Subterrâneo das Tempestades',
      subtitle: 'Santuário monumental congelado onde repousam o Trovão Etéreo e a Ordem',
      cols,
      rows,
      tileSize,
      originPxX,
      originPxY,
      accentColor: 0x38bdf8,
      accentHex: '#38bdf8',
      tiles,
      solid,
      playerSpawn: { tx: 24, ty: 32 },
      exitTile: { tx: 24, ty: 34 },
      chests: [
        {
          id: 'chest_temple_celestial',
          tx: 40,
          ty: 8,
          label: 'Baú Real do Templo',
          rewardCoins: 340,
          rewardItem: 'arm_peitoral_valdora',
        },
        {
          id: 'chest_temple_west',
          tx: 8,
          ty: 8,
          label: 'Relicário da Ala Glacial',
          rewardCoins: 240,
          rewardItem: 'pot_vida_menor',
        },
      ],
      enemies: [
        { id: 'st_rg_1', kind: 'ruin_guardian', tx: 14, ty: 20 },
        { id: 'st_rg_2', kind: 'ruin_guardian', tx: 34, ty: 20 },
        { id: 'st_goba_1', kind: 'goblin_archer', tx: 25, ty: 18 },
        { id: 'st_vg_1', kind: 'void_guardian', tx: 9, ty: 12 },
        { id: 'st_vg_2', kind: 'void_guardian', tx: 40, ty: 12 },
        { id: 'st_vg_3', kind: 'void_guardian', tx: 20, ty: 11 },
        { id: 'st_vg_4', kind: 'void_guardian', tx: 29, ty: 11 },
        { id: 'st_rg_3', kind: 'ruin_guardian', tx: 17, ty: 4 },
        { id: 'st_rg_4', kind: 'ruin_guardian', tx: 32, ty: 4 },
        {
          id: 'st_boss_tempest',
          kind: 'boss_guardian',
          tx: 25,
          ty: 6,
          isBoss: true,
          customName: 'Arauto da Tempestade Etérea',
          maxHp: 520,
          damage: 25,
        },
      ],
      torches: [
        { tx: 21, ty: 30 },
        { tx: 28, ty: 30 },
        { tx: 7, ty: 16 },
        { tx: 42, ty: 16 },
        { tx: 7, ty: 6 },
        { tx: 42, ty: 6 },
        { tx: 18, ty: 2 },
        { tx: 31, ty: 2 },
      ],
      rewardStandIds: ['stand_ordem'],
      rewardFruitId: 'fruit_trovao_etereo',
    };
  }

  if (kind === 'stand_chamber') {
    const cols = 54;
    const rows = 40;
    const { tiles, solid } = makeGrid(cols, rows, 'wall', true);
    carveRect(tiles, solid, 22, 32, 10, 6, 'void_floor', false);
    carveRect(tiles, solid, 25, 25, 4, 8, 'void_floor', false);
    carveRect(tiles, solid, 5, 17, 44, 9, 'void_floor', false);
    carveRect(tiles, solid, 5, 5, 10, 13, 'void_floor', false);
    carveRect(tiles, solid, 39, 5, 10, 13, 'void_floor', false);
    carveRect(tiles, solid, 17, 2, 20, 16, 'void_floor', false);
    carveRect(tiles, solid, 15, 7, 3, 4, 'void_floor', false);
    carveRect(tiles, solid, 36, 7, 3, 4, 'void_floor', false);
    // Obsidian ritual pillars
    carveRect(tiles, solid, 19, 20, 2, 2, 'wall', true);
    carveRect(tiles, solid, 33, 20, 2, 2, 'wall', true);
    carveRect(tiles, solid, 20, 6, 2, 2, 'wall', true);
    carveRect(tiles, solid, 32, 6, 2, 2, 'wall', true);
    tiles[36][26] = 'exit_pad';
    tiles[36][27] = 'exit_pad';

    return {
      kind,
      title: 'Câmara dos Stands Ancestrais',
      subtitle: 'Santuário astral supremo guardado pela legião do Vazio',
      cols,
      rows,
      tileSize,
      originPxX,
      originPxY,
      accentColor: 0xc084fc,
      accentHex: '#c084fc',
      tiles,
      solid,
      playerSpawn: { tx: 26, ty: 34 },
      exitTile: { tx: 26, ty: 36 },
      chests: [
        {
          id: 'chest_stand_spirit_weapons',
          tx: 27,
          ty: 3,
          label: 'Relicário das Armas Espirituais',
          rewardCoins: 500,
          rewardItem: 'wpn_spirit_dual',
        },
        {
          id: 'chest_stand_west_wing',
          tx: 9,
          ty: 8,
          label: 'Urna do Eclipse Ocidental',
          rewardCoins: 320,
          rewardItem: 'pot_vida_menor',
        },
      ],
      enemies: [
        { id: 'sc_rg_1', kind: 'ruin_guardian', tx: 14, ty: 21 },
        { id: 'sc_rg_2', kind: 'ruin_guardian', tx: 39, ty: 21 },
        { id: 'sc_vg_1', kind: 'void_guardian', tx: 26, ty: 19 },
        { id: 'sc_vg_2', kind: 'void_guardian', tx: 9, ty: 11 },
        { id: 'sc_vg_3', kind: 'void_guardian', tx: 44, ty: 11 },
        { id: 'sc_vg_4', kind: 'void_guardian', tx: 21, ty: 12 },
        { id: 'sc_vg_5', kind: 'void_guardian', tx: 32, ty: 12 },
        { id: 'sc_vg_6', kind: 'void_guardian', tx: 18, ty: 4 },
        { id: 'sc_vg_7', kind: 'void_guardian', tx: 35, ty: 4 },
        { id: 'sc_rg_3', kind: 'ruin_guardian', tx: 27, ty: 15 },
        {
          id: 'sc_boss_sovereign',
          kind: 'boss_guardian',
          tx: 27,
          ty: 7,
          isBoss: true,
          customName: 'Soberano dos Stands',
          maxHp: 620,
          damage: 29,
        },
      ],
      torches: [
        { tx: 23, ty: 32 },
        { tx: 30, ty: 32 },
        { tx: 7, ty: 17 },
        { tx: 46, ty: 17 },
        { tx: 7, ty: 5 },
        { tx: 46, ty: 5 },
        { tx: 19, ty: 2 },
        { tx: 34, ty: 2 },
        { tx: 23, ty: 15 },
        { tx: 30, ty: 15 },
      ],
      rewardStandIds: ['stand_vazio', 'stand_eclipse', 'stand_divino'],
      rewardItemId: 'wpn_spirit_dual',
    };
  }

  if (kind === 'glacier_citadel') {
    const cols = 58;
    const rows = 44;
    const { tiles, solid } = makeGrid(cols, rows, 'wall', true);
    carveRect(tiles, solid, 24, 36, 10, 6, 'temple_floor', false);
    carveRect(tiles, solid, 27, 29, 4, 8, 'temple_floor', false);
    carveRect(tiles, solid, 5, 19, 48, 11, 'temple_floor', false);
    carveRect(tiles, solid, 5, 7, 11, 13, 'temple_floor', false);
    carveRect(tiles, solid, 42, 7, 11, 13, 'temple_floor', false);
    carveRect(tiles, solid, 18, 2, 22, 18, 'temple_floor', false);
    carveRect(tiles, solid, 15, 9, 4, 5, 'temple_floor', false);
    carveRect(tiles, solid, 39, 9, 4, 5, 'temple_floor', false);
    carveRect(tiles, solid, 21, 22, 2, 2, 'wall', true);
    carveRect(tiles, solid, 35, 22, 2, 2, 'wall', true);
    carveRect(tiles, solid, 22, 7, 2, 2, 'wall', true);
    carveRect(tiles, solid, 34, 7, 2, 2, 'wall', true);
    tiles[40][28] = 'exit_pad';
    tiles[40][29] = 'exit_pad';

    return {
      kind,
      title: 'Cidadela Glacial do Norte',
      subtitle: 'Fortaleza cristalina onde repousa o Stand Abismo Glacial',
      cols,
      rows,
      tileSize,
      originPxX,
      originPxY,
      accentColor: 0x38bdf8,
      accentHex: '#38bdf8',
      tiles,
      solid,
      playerSpawn: { tx: 28, ty: 38 },
      exitTile: { tx: 28, ty: 40 },
      chests: [
        {
          id: 'chest_glacier_aurora_blades',
          tx: 29,
          ty: 4,
          label: 'Relicário das Lâminas Prisma Glacial',
          rewardCoins: 560,
          rewardItem: 'wpn_magic_blade_aurora',
        },
        {
          id: 'chest_glacier_west_vault',
          tx: 9,
          ty: 10,
          label: 'Baú da Ala Criogênica',
          rewardCoins: 340,
          rewardItem: 'pot_vida_menor',
        },
      ],
      enemies: [
        { id: 'gc_g1', kind: 'goblin', tx: 14, ty: 24 },
        { id: 'gc_ga1', kind: 'goblin_archer', tx: 42, ty: 24 },
        { id: 'gc_rg1', kind: 'ruin_guardian', tx: 28, ty: 22 },
        { id: 'gc_vg1', kind: 'void_guardian', tx: 10, ty: 15 },
        { id: 'gc_vg2', kind: 'void_guardian', tx: 46, ty: 15 },
        { id: 'gc_rg2', kind: 'ruin_guardian', tx: 23, ty: 14 },
        { id: 'gc_vg3', kind: 'void_guardian', tx: 34, ty: 14 },
        { id: 'gc_ga2', kind: 'goblin_archer', tx: 10, ty: 9 },
        { id: 'gc_vg4', kind: 'void_guardian', tx: 47, ty: 9 },
        { id: 'gc_rg3', kind: 'ruin_guardian', tx: 20, ty: 5 },
        { id: 'gc_vg5', kind: 'void_guardian', tx: 37, ty: 5 },
        {
          id: 'gc_boss_monarch',
          kind: 'boss_guardian',
          tx: 29,
          ty: 8,
          isBoss: true,
          customName: 'Monarca do Gelo Eterno',
          maxHp: 680,
          damage: 30,
        },
      ],
      torches: [
        { tx: 25, ty: 36 }, { tx: 32, ty: 36 }, { tx: 7, ty: 19 }, { tx: 50, ty: 19 },
        { tx: 7, ty: 7 }, { tx: 50, ty: 7 }, { tx: 20, ty: 2 }, { tx: 37, ty: 2 },
      ],
      rewardStandIds: ['stand_abismo'],
      rewardItemId: 'wpn_magic_blade_aurora',
    };
  }

  if (kind === 'astral_observatory') {
    const cols = 58;
    const rows = 44;
    const { tiles, solid } = makeGrid(cols, rows, 'wall', true);
    carveRect(tiles, solid, 24, 36, 10, 6, 'void_floor', false);
    carveRect(tiles, solid, 27, 29, 4, 8, 'void_floor', false);
    carveRect(tiles, solid, 5, 19, 48, 11, 'void_floor', false);
    carveRect(tiles, solid, 5, 7, 11, 13, 'void_floor', false);
    carveRect(tiles, solid, 42, 7, 11, 13, 'void_floor', false);
    carveRect(tiles, solid, 18, 2, 22, 18, 'void_floor', false);
    carveRect(tiles, solid, 15, 9, 4, 5, 'void_floor', false);
    carveRect(tiles, solid, 39, 9, 4, 5, 'void_floor', false);
    carveRect(tiles, solid, 21, 22, 2, 2, 'wall', true);
    carveRect(tiles, solid, 35, 22, 2, 2, 'wall', true);
    carveRect(tiles, solid, 22, 7, 2, 2, 'wall', true);
    carveRect(tiles, solid, 34, 7, 2, 2, 'wall', true);
    tiles[40][28] = 'exit_pad';
    tiles[40][29] = 'exit_pad';

    return {
      kind,
      title: 'Observatório Astral de Cronos',
      subtitle: 'Santuário onde engrenagens estelares guardam o Stand Cronos',
      cols,
      rows,
      tileSize,
      originPxX,
      originPxY,
      accentColor: 0x2dd4bf,
      accentHex: '#2dd4bf',
      tiles,
      solid,
      playerSpawn: { tx: 28, ty: 38 },
      exitTile: { tx: 28, ty: 40 },
      chests: [
        {
          id: 'chest_astral_cronos_tome',
          tx: 29,
          ty: 4,
          label: 'Relicário do Grimório Cronológico',
          rewardCoins: 620,
          rewardItem: 'wpn_grimorio_cronos',
        },
        {
          id: 'chest_astral_east_vault',
          tx: 47,
          ty: 10,
          label: 'Cofre das Órbitas Leste',
          rewardCoins: 360,
          rewardItem: 'mat_ferro_eldoria',
        },
      ],
      enemies: [
        { id: 'ao_vg1', kind: 'void_guardian', tx: 14, ty: 24 },
        { id: 'ao_ga1', kind: 'goblin_archer', tx: 42, ty: 24 },
        { id: 'ao_rg1', kind: 'ruin_guardian', tx: 28, ty: 22 },
        { id: 'ao_vg2', kind: 'void_guardian', tx: 10, ty: 14 },
        { id: 'ao_vg3', kind: 'void_guardian', tx: 46, ty: 14 },
        { id: 'ao_rg2', kind: 'ruin_guardian', tx: 23, ty: 14 },
        { id: 'ao_vg4', kind: 'void_guardian', tx: 34, ty: 14 },
        { id: 'ao_rg3', kind: 'ruin_guardian', tx: 9, ty: 9 },
        { id: 'ao_vg5', kind: 'void_guardian', tx: 47, ty: 9 },
        { id: 'ao_vg6', kind: 'void_guardian', tx: 20, ty: 5 },
        { id: 'ao_vg7', kind: 'void_guardian', tx: 37, ty: 5 },
        {
          id: 'ao_boss_cronos',
          kind: 'boss_guardian',
          tx: 29,
          ty: 8,
          isBoss: true,
          customName: 'Arquiteto do Tempo Partido',
          maxHp: 720,
          damage: 31,
        },
      ],
      torches: [
        { tx: 25, ty: 36 }, { tx: 32, ty: 36 }, { tx: 7, ty: 19 }, { tx: 50, ty: 19 },
        { tx: 7, ty: 7 }, { tx: 50, ty: 7 }, { tx: 20, ty: 2 }, { tx: 37, ty: 2 },
      ],
      rewardStandIds: ['stand_cronos'],
      rewardItemId: 'wpn_grimorio_cronos',
    };
  }

  if (kind === 'abyssal_catacombs') {
    const cols = 60;
    const rows = 44;
    const { tiles, solid } = makeGrid(cols, rows, 'wall', true);
    carveRect(tiles, solid, 25, 36, 10, 6, 'magma_floor', false);
    carveRect(tiles, solid, 28, 29, 4, 8, 'magma_floor', false);
    carveRect(tiles, solid, 5, 19, 50, 11, 'magma_floor', false);
    carveRect(tiles, solid, 5, 7, 12, 13, 'magma_floor', false);
    carveRect(tiles, solid, 43, 7, 12, 13, 'magma_floor', false);
    carveRect(tiles, solid, 19, 2, 22, 18, 'magma_floor', false);
    carveRect(tiles, solid, 16, 9, 4, 5, 'magma_floor', false);
    carveRect(tiles, solid, 40, 9, 4, 5, 'magma_floor', false);
    carveRect(tiles, solid, 22, 22, 2, 2, 'wall', true);
    carveRect(tiles, solid, 36, 22, 2, 2, 'wall', true);
    carveRect(tiles, solid, 23, 7, 2, 2, 'wall', true);
    carveRect(tiles, solid, 35, 7, 2, 2, 'wall', true);
    tiles[40][29] = 'exit_pad';
    tiles[40][30] = 'exit_pad';

    return {
      kind,
      title: 'Catacumbas Abissais de Obsidiana',
      subtitle: 'Fornalha sombria onde jazem o Colosso de Obsidiana e Gêmeas do Abismo',
      cols,
      rows,
      tileSize,
      originPxX,
      originPxY,
      accentColor: 0xf43f5e,
      accentHex: '#f43f5e',
      tiles,
      solid,
      playerSpawn: { tx: 29, ty: 38 },
      exitTile: { tx: 29, ty: 40 },
      chests: [
        {
          id: 'chest_abyssal_colossus',
          tx: 30,
          ty: 4,
          label: 'Relicário do Colosso de Obsidiana',
          rewardCoins: 680,
          rewardItem: 'wpn_greatsword_obsidiana',
        },
        {
          id: 'chest_abyssal_twin_blades',
          tx: 10,
          ty: 10,
          label: 'Urna das Gêmeas do Abismo',
          rewardCoins: 460,
          rewardItem: 'wpn_dual_abismo',
        },
      ],
      enemies: [
        { id: 'ac_gob1', kind: 'goblin', tx: 14, ty: 24 },
        { id: 'ac_ga1', kind: 'goblin_archer', tx: 45, ty: 24 },
        { id: 'ac_rg1', kind: 'ruin_guardian', tx: 29, ty: 22 },
        { id: 'ac_vg1', kind: 'void_guardian', tx: 10, ty: 15 },
        { id: 'ac_vg2', kind: 'void_guardian', tx: 48, ty: 15 },
        { id: 'ac_rg2', kind: 'ruin_guardian', tx: 24, ty: 14 },
        { id: 'ac_vg3', kind: 'void_guardian', tx: 35, ty: 14 },
        { id: 'ac_vg4', kind: 'void_guardian', tx: 9, ty: 9 },
        { id: 'ac_vg5', kind: 'void_guardian', tx: 49, ty: 9 },
        { id: 'ac_rg3', kind: 'ruin_guardian', tx: 21, ty: 5 },
        { id: 'ac_vg6', kind: 'void_guardian', tx: 38, ty: 5 },
        { id: 'ac_vg7', kind: 'void_guardian', tx: 29, ty: 13 },
        {
          id: 'ac_boss_titan',
          kind: 'boss_guardian',
          tx: 30,
          ty: 8,
          isBoss: true,
          customName: 'Titã Abissal da Obsidiana',
          maxHp: 760,
          damage: 33,
        },
      ],
      torches: [
        { tx: 26, ty: 36 }, { tx: 33, ty: 36 }, { tx: 7, ty: 19 }, { tx: 52, ty: 19 },
        { tx: 7, ty: 7 }, { tx: 52, ty: 7 }, { tx: 21, ty: 2 }, { tx: 38, ty: 2 },
      ],
      rewardItemId: 'wpn_greatsword_obsidiana',
    };
  }

  if (kind === 'sky_sanctum') {
    const cols = 60;
    const rows = 46;
    const { tiles, solid } = makeGrid(cols, rows, 'wall', true);
    carveRect(tiles, solid, 25, 38, 10, 6, 'temple_floor', false);
    carveRect(tiles, solid, 28, 30, 4, 9, 'temple_floor', false);
    carveRect(tiles, solid, 5, 20, 50, 11, 'temple_floor', false);
    carveRect(tiles, solid, 5, 7, 12, 14, 'temple_floor', false);
    carveRect(tiles, solid, 43, 7, 12, 14, 'temple_floor', false);
    carveRect(tiles, solid, 19, 2, 22, 19, 'temple_floor', false);
    carveRect(tiles, solid, 16, 9, 4, 5, 'temple_floor', false);
    carveRect(tiles, solid, 40, 9, 4, 5, 'temple_floor', false);
    carveRect(tiles, solid, 22, 23, 2, 2, 'wall', true);
    carveRect(tiles, solid, 36, 23, 2, 2, 'wall', true);
    carveRect(tiles, solid, 23, 7, 2, 2, 'wall', true);
    carveRect(tiles, solid, 35, 7, 2, 2, 'wall', true);
    tiles[42][29] = 'exit_pad';
    tiles[42][30] = 'exit_pad';

    return {
      kind,
      title: 'Santuário Celeste das Tempestades',
      subtitle: 'Templo supremo nos céus onde despertam os Stands Tempestade e Fênix',
      cols,
      rows,
      tileSize,
      originPxX,
      originPxY,
      accentColor: 0xfde047,
      accentHex: '#fde047',
      tiles,
      solid,
      playerSpawn: { tx: 29, ty: 40 },
      exitTile: { tx: 29, ty: 42 },
      chests: [
        {
          id: 'chest_sky_muramasa',
          tx: 30,
          ty: 4,
          label: 'Relicário da Muramasa Relâmpago',
          rewardCoins: 740,
          rewardItem: 'wpn_katana_trovoada',
        },
        {
          id: 'chest_sky_astral_bow',
          tx: 49,
          ty: 10,
          label: 'Cofre do Arco Astral Solar',
          rewardCoins: 520,
          rewardItem: 'wpn_bow_celestial',
        },
      ],
      enemies: [
        { id: 'ss_rg1', kind: 'ruin_guardian', tx: 14, ty: 25 },
        { id: 'ss_ga1', kind: 'goblin_archer', tx: 45, ty: 25 },
        { id: 'ss_vg1', kind: 'void_guardian', tx: 29, ty: 23 },
        { id: 'ss_vg2', kind: 'void_guardian', tx: 10, ty: 15 },
        { id: 'ss_vg3', kind: 'void_guardian', tx: 48, ty: 15 },
        { id: 'ss_rg2', kind: 'ruin_guardian', tx: 24, ty: 14 },
        { id: 'ss_vg4', kind: 'void_guardian', tx: 35, ty: 14 },
        { id: 'ss_ga2', kind: 'goblin_archer', tx: 10, ty: 9 },
        { id: 'ss_vg5', kind: 'void_guardian', tx: 49, ty: 9 },
        { id: 'ss_rg3', kind: 'ruin_guardian', tx: 21, ty: 5 },
        { id: 'ss_vg6', kind: 'void_guardian', tx: 38, ty: 5 },
        { id: 'ss_vg7', kind: 'void_guardian', tx: 29, ty: 14 },
        { id: 'ss_rg4', kind: 'ruin_guardian', tx: 29, ty: 17 },
        {
          id: 'ss_boss_archon',
          kind: 'boss_guardian',
          tx: 30,
          ty: 8,
          isBoss: true,
          customName: 'Arconte Solar e Voltaico',
          maxHp: 820,
          damage: 35,
        },
      ],
      torches: [
        { tx: 26, ty: 38 }, { tx: 33, ty: 38 }, { tx: 7, ty: 20 }, { tx: 52, ty: 20 },
        { tx: 7, ty: 7 }, { tx: 52, ty: 7 }, { tx: 21, ty: 2 }, { tx: 38, ty: 2 },
      ],
      rewardStandIds: ['stand_tempestade', 'stand_fenix'],
      rewardItemId: 'wpn_katana_trovoada',
    };
  }

  if (kind === 'bamboo_temple') {
    const cols = 58;
    const rows = 44;
    const { tiles, solid } = makeGrid(cols, rows, 'wall', true);
    carveRect(tiles, solid, 24, 36, 10, 6, 'temple_floor', false);
    carveRect(tiles, solid, 27, 29, 4, 8, 'temple_floor', false);
    carveRect(tiles, solid, 6, 19, 46, 11, 'temple_floor', false);
    carveRect(tiles, solid, 6, 7, 11, 13, 'temple_floor', false);
    carveRect(tiles, solid, 41, 7, 11, 13, 'temple_floor', false);
    carveRect(tiles, solid, 19, 2, 20, 18, 'temple_floor', false);
    carveRect(tiles, solid, 16, 9, 4, 5, 'temple_floor', false);
    carveRect(tiles, solid, 38, 9, 4, 5, 'temple_floor', false);
    carveRect(tiles, solid, 21, 22, 2, 2, 'wall', true);
    carveRect(tiles, solid, 35, 22, 2, 2, 'wall', true);
    tiles[40][28] = 'exit_pad';
    tiles[40][29] = 'exit_pad';

    return {
      kind,
      title: 'Templo Pagode de Bambu',
      subtitle: 'Dojo sagrado cercado de flores de cerejeira e guardiões orientais',
      cols,
      rows,
      tileSize,
      originPxX,
      originPxY,
      accentColor: 0x10b981,
      accentHex: '#10b981',
      tiles,
      solid,
      playerSpawn: { tx: 28, ty: 38 },
      exitTile: { tx: 28, ty: 40 },
      chests: [
        {
          id: 'chest_bamboo_temple_katana',
          tx: 29,
          ty: 4,
          label: 'Relicário da Lâmina Sakura',
          rewardCoins: 640,
          rewardItem: 'wpn_katana_sakura',
        },
        {
          id: 'chest_bamboo_temple_manoplas',
          tx: 10,
          ty: 10,
          label: 'Cofre das Manoplas do Titã',
          rewardCoins: 450,
          rewardItem: 'arm_manoplas_tita',
        },
      ],
      enemies: [
        { id: 'bt_g1', kind: 'goblin', tx: 14, ty: 24 },
        { id: 'bt_ga1', kind: 'goblin_archer', tx: 42, ty: 24 },
        { id: 'bt_rg1', kind: 'ruin_guardian', tx: 28, ty: 22 },
        { id: 'bt_rg2', kind: 'ruin_guardian', tx: 11, ty: 14 },
        { id: 'bt_vg1', kind: 'void_guardian', tx: 46, ty: 14 },
        { id: 'bt_ga2', kind: 'goblin_archer', tx: 22, ty: 14 },
        { id: 'bt_vg2', kind: 'void_guardian', tx: 34, ty: 14 },
        { id: 'bt_rg3', kind: 'ruin_guardian', tx: 10, ty: 9 },
        { id: 'bt_vg3', kind: 'void_guardian', tx: 47, ty: 9 },
        { id: 'bt_vg4', kind: 'void_guardian', tx: 21, ty: 5 },
        {
          id: 'bt_boss_kensei',
          kind: 'boss_guardian',
          tx: 29,
          ty: 8,
          isBoss: true,
          customName: 'Kensei da Flor de Bambu',
          maxHp: 740,
          damage: 32,
        },
      ],
      torches: [
        { tx: 25, ty: 36 }, { tx: 32, ty: 36 }, { tx: 8, ty: 19 }, { tx: 49, ty: 19 },
        { tx: 8, ty: 7 }, { tx: 49, ty: 7 }, { tx: 21, ty: 2 }, { tx: 36, ty: 2 },
      ],
      rewardItemId: 'wpn_katana_sakura',
    };
  }

  if (kind === 'coral_grotto') {
    const cols = 58;
    const rows = 44;
    const { tiles, solid } = makeGrid(cols, rows, 'wall', true);
    carveRect(tiles, solid, 24, 36, 10, 6, 'void_floor', false);
    carveRect(tiles, solid, 27, 29, 4, 8, 'void_floor', false);
    carveRect(tiles, solid, 6, 19, 46, 11, 'void_floor', false);
    carveRect(tiles, solid, 6, 7, 11, 13, 'void_floor', false);
    carveRect(tiles, solid, 41, 7, 11, 13, 'void_floor', false);
    carveRect(tiles, solid, 19, 2, 20, 18, 'void_floor', false);
    carveRect(tiles, solid, 16, 9, 4, 5, 'void_floor', false);
    carveRect(tiles, solid, 38, 9, 4, 5, 'void_floor', false);
    carveRect(tiles, solid, 21, 22, 2, 2, 'wall', true);
    carveRect(tiles, solid, 35, 22, 2, 2, 'wall', true);
    tiles[40][28] = 'exit_pad';
    tiles[40][29] = 'exit_pad';

    return {
      kind,
      title: 'Gruta Coralina Abissal',
      subtitle: 'Santuário submarino luminescente guardado pelo Leviatã dos Recifes',
      cols,
      rows,
      tileSize,
      originPxX,
      originPxY,
      accentColor: 0x06b6d4,
      accentHex: '#06b6d4',
      tiles,
      solid,
      playerSpawn: { tx: 28, ty: 38 },
      exitTile: { tx: 28, ty: 40 },
      chests: [
        {
          id: 'chest_coral_grotto_spear',
          tx: 29,
          ty: 4,
          label: 'Relicário da Lança Relâmpago',
          rewardCoins: 680,
          rewardItem: 'wpn_spear_relampago',
        },
        {
          id: 'chest_coral_grotto_spirit',
          tx: 47,
          ty: 10,
          label: 'Urna do Espírito Serafim',
          rewardCoins: 540,
          rewardItem: 'wpn_spirit_serafim',
        },
      ],
      enemies: [
        { id: 'cg_sl1', kind: 'slime', tx: 14, ty: 24 },
        { id: 'cg_ga1', kind: 'goblin_archer', tx: 42, ty: 24 },
        { id: 'cg_rg1', kind: 'ruin_guardian', tx: 28, ty: 22 },
        { id: 'cg_vg1', kind: 'void_guardian', tx: 11, ty: 14 },
        { id: 'cg_vg2', kind: 'void_guardian', tx: 46, ty: 14 },
        { id: 'cg_rg2', kind: 'ruin_guardian', tx: 22, ty: 14 },
        { id: 'cg_vg3', kind: 'void_guardian', tx: 34, ty: 14 },
        { id: 'cg_rg3', kind: 'ruin_guardian', tx: 10, ty: 9 },
        { id: 'cg_vg4', kind: 'void_guardian', tx: 47, ty: 9 },
        { id: 'cg_vg5', kind: 'void_guardian', tx: 37, ty: 5 },
        {
          id: 'cg_boss_leviathan',
          kind: 'boss_guardian',
          tx: 29,
          ty: 8,
          isBoss: true,
          customName: 'Leviatã dos Recifes Turquesa',
          maxHp: 780,
          damage: 34,
        },
      ],
      torches: [
        { tx: 25, ty: 36 }, { tx: 32, ty: 36 }, { tx: 8, ty: 19 }, { tx: 49, ty: 19 },
        { tx: 8, ty: 7 }, { tx: 49, ty: 7 }, { tx: 21, ty: 2 }, { tx: 36, ty: 2 },
      ],
      rewardItemId: 'wpn_spear_relampago',
    };
  }

  // Default: 'boss_dungeon' (Santuário da Chama Primordial)
  const cols = 52;
  const rows = 38;
  const { tiles, solid } = makeGrid(cols, rows, 'wall', true);
  carveRect(tiles, solid, 21, 30, 10, 6, 'magma_floor', false);
  carveRect(tiles, solid, 24, 23, 4, 8, 'magma_floor', false);
  carveRect(tiles, solid, 5, 16, 42, 8, 'magma_floor', false);
  carveRect(tiles, solid, 5, 6, 9, 11, 'magma_floor', false);
  carveRect(tiles, solid, 38, 6, 9, 11, 'magma_floor', false);
  carveRect(tiles, solid, 16, 2, 20, 15, 'magma_floor', false);
  carveRect(tiles, solid, 14, 7, 3, 4, 'magma_floor', false);
  carveRect(tiles, solid, 35, 7, 3, 4, 'magma_floor', false);
  carveRect(tiles, solid, 18, 19, 2, 2, 'wall', true);
  carveRect(tiles, solid, 32, 19, 2, 2, 'wall', true);
  carveRect(tiles, solid, 20, 6, 2, 2, 'wall', true);
  carveRect(tiles, solid, 30, 6, 2, 2, 'wall', true);
  tiles[34][25] = 'exit_pad';
  tiles[34][26] = 'exit_pad';

  return {
    kind: 'boss_dungeon',
    title: 'Santuário da Chama Primordial',
    subtitle: 'Forja vulcânica colossal onde arde a Fruta da Chama Astral',
    cols,
    rows,
    tileSize,
    originPxX,
    originPxY,
    accentColor: 0xf97316,
    accentHex: '#f97316',
    tiles,
    solid,
    playerSpawn: { tx: 25, ty: 32 },
    exitTile: { tx: 25, ty: 34 },
    chests: [
      {
        id: 'chest_flame_sanctum',
        tx: 42,
        ty: 8,
        label: 'Baú Carmesim da Chama',
        rewardCoins: 390,
        rewardItem: 'arm_pele_bestial',
      },
      {
        id: 'chest_flame_west',
        tx: 9,
        ty: 8,
        label: 'Cofre de Obsidiana Oeste',
        rewardCoins: 260,
        rewardItem: 'pot_vida_menor',
      },
    ],
    enemies: [
      { id: 'bd_gob_1', kind: 'goblin', tx: 14, ty: 20 },
      { id: 'bd_goba_1', kind: 'goblin_archer', tx: 37, ty: 20 },
      { id: 'bd_rg_1', kind: 'ruin_guardian', tx: 25, ty: 18 },
      { id: 'bd_vg_1', kind: 'void_guardian', tx: 9, ty: 11 },
      { id: 'bd_vg_2', kind: 'void_guardian', tx: 42, ty: 11 },
      { id: 'bd_rg_2', kind: 'ruin_guardian', tx: 20, ty: 11 },
      { id: 'bd_vg_3', kind: 'void_guardian', tx: 31, ty: 11 },
      { id: 'bd_rg_3', kind: 'ruin_guardian', tx: 18, ty: 4 },
      { id: 'bd_vg_4', kind: 'void_guardian', tx: 33, ty: 4 },
      {
        id: 'dungeon_flame_boss',
        kind: 'boss_guardian',
        tx: 26,
        ty: 6,
        isBoss: true,
        customName: 'Guardião da Chama Astral',
        maxHp: 580,
        damage: 27,
      },
    ],
    torches: [
      { tx: 22, ty: 30 },
      { tx: 29, ty: 30 },
      { tx: 7, ty: 16 },
      { tx: 44, ty: 16 },
      { tx: 7, ty: 6 },
      { tx: 44, ty: 6 },
      { tx: 18, ty: 2 },
      { tx: 33, ty: 2 },
    ],
    rewardFruitId: 'fruit_chama_astral',
    rewardItemId: 'arm_pele_bestial',
  };
}
