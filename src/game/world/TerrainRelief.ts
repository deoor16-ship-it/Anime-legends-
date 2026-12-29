import { MAP_COLS, MAP_ROWS, TileKind } from './regions/types';

/**
 * Pure procedural terrain elevation (`y` in 3D world meters, where 1 meter = 1 tile)
 * shared by both ground mesh vertex sculpting and every entity/prop/building/projectile height check.
 *
 * Keeps Valdora town square (`tx 33..63, ty 16..47`), water, bridges, roads, and farms
 * gently grounded near 0 while creating rolling hills, slopes, valleys, and mountain
 * ridges across Eldoria's wildlands.
 */
export function computeTerrainReliefY(
  tiles: TileKind[][] | undefined,
  x3d: number,
  z3d: number
): number {
  if (!tiles || tiles.length === 0) return 0;
  const txFloat = x3d - 0.5;
  const tyFloat = z3d - 0.5;
  const tx = Math.max(0, Math.min(MAP_COLS - 1, Math.round(txFloat)));
  const ty = Math.max(0, Math.min(MAP_ROWS - 1, Math.round(tyFloat)));

  // Smooth Valdora settlement core + river bridge corridor so plaza buildings & doors stay level
  const townDx = Math.max(0, Math.abs(txFloat - 48) - 16);
  const townDy = Math.max(0, Math.abs(tyFloat - 31) - 16);
  const townDist = Math.hypot(townDx, townDy);
  const townFade = Math.min(1, Math.max(0, townDist / 10));
  if (townFade <= 0.001) return 0;

  // Check local 5x5 neighborhood for water, bridge, road/cobble/farmland so banks slope smoothly into water/roads
  let nearWater = 0;
  let nearRoad = 0;
  let cliffScore = 0;
  let snowScore = 0;
  let sandScore = 0;
  let volcanicScore = 0;
  let canyonScore = 0;
  let highlandScore = 0;
  let lavenderScore = 0;
  let coralScore = 0;
  let sampleCount = 0;

  const r = 2;
  for (let dy = -r; dy <= r; dy++) {
    const sy = Math.max(0, Math.min(MAP_ROWS - 1, ty + dy));
    const row = tiles[sy];
    if (!row) continue;
    for (let dx = -r; dx <= r; dx++) {
      const sx = Math.max(0, Math.min(MAP_COLS - 1, tx + dx));
      const tk = row[sx];
      const w = dx === 0 && dy === 0 ? 3 : Math.abs(dx) <= 1 && Math.abs(dy) <= 1 ? 2 : 1;
      sampleCount += w;
      if (tk === 'water' || tk === 'bridge' || tk === 'lava' || tk === 'ice') nearWater += w;
      else if (tk === 'path' || tk === 'cobble' || tk === 'farmland' || tk === 'ruin') nearRoad += w;
      if (tk === 'cliff') cliffScore += w;
      else if (tk === 'snow') snowScore += w;
      else if (tk === 'sand') sandScore += w;
      else if (tk === 'volcanic') volcanicScore += w;
      else if (tk === 'canyon') canyonScore += w;
      else if (tk === 'bamboo' || tk === 'sakura_grass') highlandScore += w;
      else if (tk === 'lavender' || tk === 'mushroom_floor') lavenderScore += w;
      else if (tk === 'coral_sand') coralScore += w;
    }
  }

  const centerTile = tiles[ty]?.[tx];
  if (centerTile === 'water' || centerTile === 'bridge' || centerTile === 'lava' || centerTile === 'ice') {
    return 0;
  }

  const inv = 1 / Math.max(1, sampleCount);
  const waterMask = 1 - Math.min(1, nearWater * inv * 2.2);
  const roadMask = 1 - Math.min(0.75, nearRoad * inv * 1.05);

  // Rolling continental elevation harmonics (hills, valleys, terraced canyons & undulating ridges)
  const h1 = Math.sin(x3d * 0.075 + z3d * 0.044) * 0.82;
  const h2 = Math.cos(x3d * 0.038 - z3d * 0.066) * 0.68;
  const h3 = Math.sin((x3d + z3d) * 0.145) * 0.26;
  const ridge = Math.abs(Math.sin(x3d * 0.029 + 0.6) * Math.cos(z3d * 0.033 - 0.4));

  let biomeBias = 0.25;
  biomeBias += (cliffScore * inv) * 1.55;
  biomeBias += (canyonScore * inv) * 1.32;
  biomeBias += (snowScore * inv) * 0.98;
  biomeBias += (volcanicScore * inv) * 0.75;
  biomeBias += (highlandScore * inv) * 0.64;
  biomeBias += (lavenderScore * inv) * 0.42;
  biomeBias += (sandScore * inv) * 0.36;
  biomeBias -= (coralScore * inv) * 0.22;

  // Natural hills & gentle valleys above 0, keeping low dips soft
  const rawHill = Math.max(-0.24, h1 + h2 + h3 + ridge * 0.92 + biomeBias);
  const coralFlatten = 1 - Math.min(0.55, coralScore * inv * 0.55);
  const relief = rawHill * townFade * waterMask * roadMask * coralFlatten;
  return Number(Math.max(-0.25, Math.min(3.6, relief)).toFixed(4));
}
