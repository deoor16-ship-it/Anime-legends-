import type { TileKind } from './regions/types';

export type Liquid = 'water' | 'lava';

/** Líquido em que o herói entra neste tile (ponte é chão firme). */
export function liquidAt(tiles: TileKind[][], tx: number, ty: number): Liquid | null {
  const t = tiles[ty]?.[tx];
  return t === 'water' || t === 'lava' ? t : null;
}

/**
 * O que corre por baixo de cada célula para desenhar: 0 nada, 1 água, 2 lava.
 * Pontes herdam o líquido que atravessam (busca em largura a partir das margens).
 */
export function buildLiquidMap(tiles: TileKind[][]): Uint8Array {
  const rows = tiles.length;
  const cols = rows ? tiles[0].length : 0;
  const map = new Uint8Array(rows * cols);
  const queue: number[] = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const t = tiles[y][x];
      if (t !== 'water' && t !== 'lava') continue;
      map[y * cols + x] = t === 'water' ? 1 : 2;
      queue.push(y * cols + x);
    }
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head];
    const x = i % cols;
    const y = (i - x) / cols;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (tiles[ny]?.[nx] !== 'bridge' || map[ny * cols + nx]) continue;
      map[ny * cols + nx] = map[i];
      queue.push(ny * cols + nx);
    }
  }
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (tiles[y][x] === 'bridge' && !map[y * cols + x]) map[y * cols + x] = 1;
  return map;
}

/** Dano de cada queimadura na lava: ignora armadura e esquiva. */
export const lavaDamage = (maxHp: number): number => Math.max(6, Math.round(maxHp * 0.09));
export const LAVA_TICK_SECONDS = 0.45;

/** Distância (em tiles, até `max`) de cada célula líquida à margem mais próxima; terra é 0. */
export function shoreDistance(map: Uint8Array, cols: number, max = 3): Uint8Array {
  const rows = map.length / cols;
  const dist = new Uint8Array(map.length);
  for (let i = 0; i < map.length; i++) dist[i] = map[i] ? max : 0;
  for (let d = 1; d < max; d++) {
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        if (dist[i] !== max) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && dist[ny * cols + nx] === d - 1) {
            dist[i] = d;
            break;
          }
        }
      }
  }
  return dist;
}

/** Valor 0..1 no canto (gx, gz) da grade: 0 encostado na terra, 1 em água funda. */
export function cornerShore(dist: Uint8Array, cols: number, gx: number, gz: number, max = 3): number {
  const rows = dist.length / cols;
  let low = max;
  for (let dz = -1; dz <= 0; dz++)
    for (let dx = -1; dx <= 0; dx++) {
      const x = Math.max(0, Math.min(cols - 1, gx + dx));
      const y = Math.max(0, Math.min(rows - 1, gz + dz));
      low = Math.min(low, dist[y * cols + x]);
    }
  return low / max;
}

/** Terra encostada em líquido (0 nada, 1 água, 2 lava): a lâmina avança por baixo dela. */
export function shoreRing(map: Uint8Array, cols: number): Uint8Array {
  const rows = map.length / cols;
  const ring = new Uint8Array(map.length);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      if (map[y * cols + x]) continue;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && map[ny * cols + nx]) ring[y * cols + x] = map[ny * cols + nx];
        }
    }
  return ring;
}

const grain = (x: number, y: number): number => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Quanto um vértice de margem sai da grade, para a beira não virar uma linha reta. */
export function shoreJitter(gx: number, gz: number): { x: number; y: number; z: number } {
  return { x: (grain(gx, gz) - 0.5) * 0.7, y: (grain(gx + 37, gz + 11) - 0.5) * 0.24, z: (grain(gx + 5, gz + 71) - 0.5) * 0.7 };
}
