import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP_COLS, MAP_ROWS, TILE_SIZE, DungeonInteriorKind } from './regions/types';
import { generateDungeonInterior } from './DungeonGenerator';

const ALL_INTERIORS: DungeonInteriorKind[] = [
  'tavern',
  'common_cave',
  'abandoned_mine',
  'ancient_dungeon',
  'subterranean_temple',
  'boss_dungeon',
  'stand_chamber',
  'glacier_citadel',
  'astral_observatory',
  'abyssal_catacombs',
  'sky_sanctum',
  'bamboo_temple',
  'coral_grotto',
];

test('All dungeon & cave interiors generate walkable BFS paths from spawn to exit, chests, and enemies outside overworld bounds', () => {
  for (const kind of ALL_INTERIORS) {
    const layout = generateDungeonInterior(kind);
    const { tx: sx, ty: sy } = layout.playerSpawn;

    assert.ok(layout.originPxX > MAP_COLS * TILE_SIZE, `${kind}: originPxX must clear 720-col overworld`);
    assert.ok(layout.originPxY > MAP_ROWS * TILE_SIZE, `${kind}: originPxY must clear 540-row overworld`);
    assert.equal(layout.solid[sy][sx], false, `${kind}: spawn must be walkable`);
    assert.equal(layout.solid[layout.exitTile.ty][layout.exitTile.tx], false, `${kind}: exit must be walkable`);

    const visited = new Set<string>();
    const queue: Array<[number, number]> = [[sx, sy]];
    visited.add(`${sx},${sy}`);

    while (queue.length > 0) {
      const [x, y] = queue.shift()!;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= layout.cols || ny >= layout.rows) continue;
        const key = `${nx},${ny}`;
        if (visited.has(key) || layout.solid[ny][nx]) continue;
        visited.add(key);
        queue.push([nx, ny]);
      }
    }

    assert.ok(visited.has(`${layout.exitTile.tx},${layout.exitTile.ty}`), `${kind}: exit must be reachable`);
    for (const chest of layout.chests) {
      assert.ok(visited.has(`${chest.tx},${chest.ty}`), `${kind}: chest ${chest.id} must be reachable`);
    }
    for (const enemy of layout.enemies) {
      assert.ok(visited.has(`${enemy.tx},${enemy.ty}`), `${kind}: enemy ${enemy.id} must be reachable`);
    }

    if (kind !== 'tavern') {
      assert.ok(layout.cols >= 44 && layout.rows >= 34, `${kind}: combat dungeon should be expanded (${layout.cols}x${layout.rows})`);
      assert.ok(layout.enemies.length >= 8, `${kind}: combat dungeon should contain >= 8 enemies (got ${layout.enemies.length})`);
    }
    if (
      kind === 'subterranean_temple' ||
      kind === 'boss_dungeon' ||
      kind === 'stand_chamber' ||
      kind === 'glacier_citadel' ||
      kind === 'astral_observatory' ||
      kind === 'abyssal_catacombs' ||
      kind === 'sky_sanctum' ||
      kind === 'bamboo_temple' ||
      kind === 'coral_grotto'
    ) {
      assert.ok(layout.enemies.length >= 10, `${kind}: major dungeon should contain >= 10 enemies (got ${layout.enemies.length})`);
    }
  }
});
