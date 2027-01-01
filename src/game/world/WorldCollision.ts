import { DungeonInteriorLayout } from './DungeonGenerator';
import { EldoriaWorldData, MAP_COLS, MAP_ROWS, PropKind, TILE_SIZE } from './regions/types';

export interface CircleCollider {
  kind: 'circle';
  cx: number;
  cy: number;
  r: number;
}

export interface RectCollider {
  kind: 'rect';
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export type WorldPropCollider = CircleCollider | RectCollider;

export interface WorldColliderIndex {
  buckets: Map<number, WorldPropCollider[]>;
}

const TREE_KINDS = new Set<PropKind>([
  'tree',
  'pine',
  'tree_sakura',
  'tree_void',
  'palm',
  'bamboo_stalk',
  'giant_mushroom',
]);

function addToBucket(
  buckets: Map<number, WorldPropCollider[]>,
  tx: number,
  ty: number,
  col: WorldPropCollider
): void {
  const key = ty * MAP_COLS + tx;
  let arr = buckets.get(key);
  if (!arr) {
    arr = [];
    buckets.set(key, arr);
  }
  arr.push(col);
}

function circleIntersectsRect(
  cx: number,
  cy: number,
  r: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number
): boolean {
  const nearestX = Math.max(minX, Math.min(cx, maxX));
  const nearestY = Math.max(minY, Math.min(cy, maxY));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < r * r;
}

/**
 * Builds an O(1) tile-bucketed collision index matching visual 3D/2D tree trunks,
 * building walls, fences, stalls, tents, boulders, and statues while keeping
 * doors, NPCs, chests, and spawns unobstructed.
 */
export function buildWorldColliderIndex(world: EldoriaWorldData): WorldColliderIndex {
  const buckets = new Map<number, WorldPropCollider[]>();

  const protectedPts: Array<{ x: number; y: number; r: number }> = [
    {
      x: world.playerSpawn.tx * TILE_SIZE + 16,
      y: world.playerSpawn.ty * TILE_SIZE + 16,
      r: 22,
    },
  ];
  for (const inter of world.interactables) {
    protectedPts.push({
      x: inter.tx * TILE_SIZE + 16,
      y: inter.ty * TILE_SIZE + 16,
      r: inter.kind === 'tavern_door' || inter.kind === 'cave_door' || inter.kind === 'dungeon_door' ? 20 : 14,
    });
  }
  for (const npc of world.npcs) {
    protectedPts.push({
      x: npc.tx * TILE_SIZE + 16,
      y: npc.ty * TILE_SIZE + 16,
      r: 18,
    });
  }

  const hitsProtected = (col: WorldPropCollider): boolean => {
    for (const pt of protectedPts) {
      if (col.kind === 'circle') {
        const d = Math.hypot(col.cx - pt.x, col.cy - pt.y);
        if (d < col.r + pt.r) return true;
      } else {
        if (circleIntersectsRect(pt.x, pt.y, pt.r, col.minX, col.maxX, col.minY, col.maxY)) {
          return true;
        }
      }
    }
    return false;
  };

  for (const p of world.props) {
    if (!p.solid) continue;
    const px = p.tx * TILE_SIZE + 16;
    const py = p.ty * TILE_SIZE + 24;
    let col: WorldPropCollider | null = null;

    if (TREE_KINDS.has(p.kind)) {
      col = { kind: 'circle', cx: px, cy: py - 2, r: 15 };
    } else if (
      p.kind === 'rock' ||
      p.kind === 'crystal_violet' ||
      p.kind === 'frost_crystal' ||
      p.kind === 'crystal_amber' ||
      p.kind === 'coral_reef' ||
      p.kind === 'obsidian_spire' ||
      p.kind === 'pillar' ||
      p.kind === 'cactus' ||
      p.kind === 'hay'
    ) {
      col = { kind: 'circle', cx: px, cy: py - 4, r: 13 };
    } else if (p.kind === 'lantern' || p.kind === 'signpost' || p.kind === 'bridge_pier') {
      col = { kind: 'circle', cx: px, cy: py - 4, r: 10 };
    } else if (p.kind === 'fence_h') {
      col = { kind: 'rect', minX: px - 16, maxX: px + 16, minY: py - 10, maxY: py + 6 };
    } else if (p.kind === 'fence_v') {
      col = { kind: 'rect', minX: px - 8, maxX: px + 8, minY: py - 16, maxY: py + 16 };
    } else if (p.kind === 'fortress_wall_h') {
      col = { kind: 'rect', minX: px - 22, maxX: px + 22, minY: py - 12, maxY: py + 8 };
    } else if (p.kind === 'fortress_wall_v') {
      col = { kind: 'rect', minX: px - 12, maxX: px + 12, minY: py - 22, maxY: py + 22 };
    } else if (p.kind === 'fortress_tower') {
      col = { kind: 'rect', minX: px - 20, maxX: px + 20, minY: py - 22, maxY: py + 10 };
    } else if (p.kind === 'stall_red' || p.kind === 'stall_blue' || p.kind === 'tent_camp' || p.kind === 'tent_desert') {
      col = { kind: 'rect', minX: px - 26, maxX: px + 26, minY: py - 26, maxY: py + 2 };
    } else if (p.kind === 'fountain') {
      col = { kind: 'circle', cx: px, cy: py, r: 58 }; // a borda de pedra da bacia
    } else if (p.kind === 'tavern') {
      col = { kind: 'rect', minX: px - 74, maxX: px + 74, minY: py - 56, maxY: py + 1 };
    } else if (p.kind === 'house' || p.kind === 'house_red' || p.kind === 'pagoda') {
      col = { kind: 'rect', minX: px - 52, maxX: px + 52, minY: py - 42, maxY: py + 2 };
    } else if (
      p.kind === 'fishing_cabin' ||
      p.kind === 'forge' ||
      p.kind === 'windmill' ||
      p.kind === 'watchtower' ||
      p.kind === 'ruin_tower'
    ) {
      col = { kind: 'rect', minX: px - 34, maxX: px + 34, minY: py - 38, maxY: py + 2 };
    } else if (p.kind === 'cave_mouth' || p.kind === 'ruin_arch') {
      col = { kind: 'rect', minX: px - 38, maxX: px + 38, minY: py - 36, maxY: py - 2 };
    } else if (p.kind === 'portal_dungeon') {
      col = { kind: 'circle', cx: px, cy: py - 8, r: 18 };
    }

    if (!col) continue;

    // Fallback to safe single-tile trunk/anchor if expanded AABB would clip an adjacent NPC/door/chest
    if (hitsProtected(col) && col.kind === 'rect') {
      col = { kind: 'rect', minX: p.tx * TILE_SIZE, maxX: (p.tx + 1) * TILE_SIZE, minY: p.ty * TILE_SIZE, maxY: (p.ty + 1) * TILE_SIZE };
      if (hitsProtected(col)) continue;
    } else if (hitsProtected(col) && p.kind !== 'fountain') {
      continue;
    }

    const minTx = Math.max(0, Math.floor((col.kind === 'circle' ? col.cx - col.r : col.minX) / TILE_SIZE));
    const maxTx = Math.min(MAP_COLS - 1, Math.floor((col.kind === 'circle' ? col.cx + col.r : col.maxX) / TILE_SIZE));
    const minTy = Math.max(0, Math.floor((col.kind === 'circle' ? col.cy - col.r : col.minY) / TILE_SIZE));
    const maxTy = Math.min(MAP_ROWS - 1, Math.floor((col.kind === 'circle' ? col.cy + col.r : col.maxY) / TILE_SIZE));
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        addToBucket(buckets, tx, ty, col);
      }
    }
  }

  return { buckets };
}

/**
 * Checks 8 perimeter points around `(wx, wy, radius)` against tile walls (overworld or dungeon/interior)
 * plus exact spatial prop colliders (trees, fences, building walls) in the overworld.
 */
export function isWorldPositionBlocked(
  wx: number,
  wy: number,
  radius: number,
  worldData: EldoriaWorldData,
  colliderIndex: WorldColliderIndex | null,
  activeLayout: DungeonInteriorLayout | null,
  /** O herói entra na água (nada) e na lava (queima); o resto do mundo não. */
  passLiquids = false
): boolean {
  const r = Math.max(1, radius);
  const diag = r * 0.72;
  const pts: Array<[number, number]> = [
    [wx - r, wy],
    [wx + r, wy],
    [wx, wy - r],
    [wx, wy + r],
    [wx - diag, wy - diag],
    [wx + diag, wy - diag],
    [wx - diag, wy + diag],
    [wx + diag, wy + diag],
  ];

  if (activeLayout) {
    for (let i = 0; i < pts.length; i++) {
      const tx = Math.floor((pts[i][0] - activeLayout.originPxX) / activeLayout.tileSize);
      const ty = Math.floor((pts[i][1] - activeLayout.originPxY) / activeLayout.tileSize);
      if (tx < 0 || ty < 0 || tx >= activeLayout.cols || ty >= activeLayout.rows) return true;
      if (activeLayout.solid[ty]?.[tx]) return true;
    }
    return false;
  }

  for (let i = 0; i < pts.length; i++) {
    const tx = Math.floor(pts[i][0] / TILE_SIZE);
    const ty = Math.floor(pts[i][1] / TILE_SIZE);
    if (tx < 0 || ty < 0 || tx >= MAP_COLS || ty >= MAP_ROWS) return true;
    if (worldData.solid[ty][tx]) {
      const tile = worldData.tiles[ty][tx];
      const edge = tx === 0 || ty === 0 || tx === MAP_COLS - 1 || ty === MAP_ROWS - 1;
      if (!passLiquids || edge || (tile !== 'water' && tile !== 'lava')) return true;
    }
  }

  if (colliderIndex) {
    const minTx = Math.max(0, Math.floor((wx - r) / TILE_SIZE));
    const maxTx = Math.min(MAP_COLS - 1, Math.floor((wx + r) / TILE_SIZE));
    const minTy = Math.max(0, Math.floor((wy - r) / TILE_SIZE));
    const maxTy = Math.min(MAP_ROWS - 1, Math.floor((wy + r) / TILE_SIZE));

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const list = colliderIndex.buckets.get(ty * MAP_COLS + tx);
        if (!list) continue;
        for (let k = 0; k < list.length; k++) {
          const col = list[k];
          if (col.kind === 'circle') {
            const dx = wx - col.cx;
            const dy = wy - col.cy;
            const sumR = r + col.r;
            if (dx * dx + dy * dy < sumR * sumR) return true;
          } else {
            if (circleIntersectsRect(wx, wy, r, col.minX, col.maxX, col.minY, col.maxY)) {
              return true;
            }
          }
        }
      }
    }
  }

  return false;
}

export interface SweptMoveResult {
  x: number;
  y: number;
  blockedX: boolean;
  blockedY: boolean;
}

/**
 * Advances `(x, y)` by `(dx, dy)` along X then Y using <=4px sub-steps so fast lunges,
 * rolls, dashes, and boss charges stop flush against walls and never tunnel through 32px barriers.
 */
export function resolveSweptMovement(
  x: number,
  y: number,
  dx: number,
  dy: number,
  radius: number,
  isBlocked: (wx: number, wy: number, r: number) => boolean
): SweptMoveResult {
  let nx = x;
  let ny = y;
  let blockedX = false;
  let blockedY = false;
  const maxStep = 4;

  if (Math.abs(dx) > 1e-6) {
    const steps = Math.max(1, Math.ceil(Math.abs(dx) / maxStep));
    const stepX = dx / steps;
    for (let i = 0; i < steps; i++) {
      if (!isBlocked(nx + stepX, ny, radius)) {
        nx += stepX;
      } else {
        blockedX = true;
        break;
      }
    }
  }

  if (Math.abs(dy) > 1e-6) {
    const steps = Math.max(1, Math.ceil(Math.abs(dy) / maxStep));
    const stepY = dy / steps;
    for (let i = 0; i < steps; i++) {
      if (!isBlocked(nx, ny + stepY, radius)) {
        ny += stepY;
      } else {
        blockedY = true;
        break;
      }
    }
  }

  return { x: nx, y: ny, blockedX, blockedY };
}

