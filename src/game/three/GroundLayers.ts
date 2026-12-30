import type { TileKind } from '../world/regions/types';

/** Ground texture layers (file names in public/textures), in texture-array order. */
export const GROUND_LAYERS = ['grass', 'dirt', 'cobble', 'sand', 'soil', 'snow', 'cliff', 'ruin', 'rock'] as const;

/** Layer 255 keeps the painted base art (lava, void). */
export const KEEP_BASE = 255;

type Look = [layer: (typeof GROUND_LAYERS)[number] | null, r: number, g: number, b: number];

const LOOKS: Record<TileKind, Look> = {
  grass: ['grass', 0.75, 1.65, 0.5],
  flower: ['grass', 0.95, 1.7, 0.6],
  dark_grass: ['grass', 0.5, 1.2, 0.5],
  bamboo: ['grass', 0.8, 1.3, 0.55],
  sakura_grass: ['grass', 1.45, 1.15, 0.95],
  lavender: ['grass', 1.15, 1.05, 1.5],
  mushroom_floor: ['grass', 0.95, 0.9, 1.3],
  path: ['dirt', 1.0, 0.95, 0.9],
  cobble: ['cobble', 1.2, 1.15, 1.08],
  sand: ['sand', 1.5, 1.3, 0.95],
  coral_sand: ['sand', 1.65, 1.15, 1.05],
  water: ['sand', 0.7, 0.75, 0.7],
  bridge: ['sand', 0.7, 0.75, 0.7],
  farmland: ['soil', 1.35, 1.15, 0.95],
  snow: ['snow', 1.05, 1.08, 1.15],
  ice: ['snow', 0.75, 1.05, 1.4],
  cliff: ['cliff', 1.1, 1.05, 1.0],
  canyon: ['cliff', 1.35, 0.95, 0.75],
  ruin: ['ruin', 1.25, 1.18, 1.25],
  volcanic: ['rock', 0.55, 0.42, 0.42],
  lava: [null, 1, 1, 1],
  void: [null, 1, 1, 1],
};

/** One RGBA texel per tile: R = layer index, GBA = colour tint halved. */
export function buildTileMapData(tiles: TileKind[][]): { data: Uint8Array; width: number; height: number } {
  const height = tiles.length;
  const width = height > 0 ? tiles[0].length : 0;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [layer, r, g, b] = LOOKS[tiles[y][x]] ?? LOOKS.void;
      const o = (y * width + x) * 4;
      data[o] = layer === null ? KEEP_BASE : GROUND_LAYERS.indexOf(layer);
      data[o + 1] = Math.round((r / 2) * 255);
      data[o + 2] = Math.round((g / 2) * 255);
      data[o + 3] = Math.round((b / 2) * 255);
    }
  }
  return { data, width, height };
}
