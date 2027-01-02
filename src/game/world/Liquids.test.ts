import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLiquidMap, cornerShore, lavaDamage, liquidAt, shoreDistance, shoreJitter, shoreRing } from './Liquids';
import { isWorldPositionBlocked } from './WorldCollision';
import { buildEldoriaWorld, MAP_COLS, MAP_ROWS, TILE_SIZE } from './EldoriaMap';

test('ponte herda o líquido que atravessa', () => {
  const map = buildLiquidMap([
    ['lava', 'bridge', 'bridge', 'lava'],
    ['grass', 'grass', 'grass', 'grass'],
    ['water', 'bridge', 'grass', 'bridge'],
  ]);
  assert.deepEqual([...map], [2, 2, 2, 2, 0, 0, 0, 0, 1, 1, 0, 1]);
});

test('só o herói passa pela água e pela lava; a borda do mapa continua fechada', () => {
  const world = buildEldoriaWorld();
  const found = { water: false, lava: false };
  for (let ty = 2; ty < MAP_ROWS - 2 && !(found.water && found.lava); ty++) {
    for (let tx = 2; tx < MAP_COLS - 2; tx++) {
      const kind = liquidAt(world.tiles, tx, ty);
      if (!kind || found[kind] || liquidAt(world.tiles, tx + 1, ty) !== kind || liquidAt(world.tiles, tx - 1, ty) !== kind) continue;
      const x = tx * TILE_SIZE + 16;
      const y = ty * TILE_SIZE + 16;
      assert.equal(isWorldPositionBlocked(x, y, 10, world, null, null), true);
      assert.equal(isWorldPositionBlocked(x, y, 10, world, null, null, true), false);
      found[kind] = true;
    }
  }
  assert.deepEqual(found, { water: true, lava: true });
  assert.equal(isWorldPositionBlocked(4, 400, 10, world, null, null, true), true);
});

test('lava tira uma fatia da vida', () => {
  assert.equal(lavaDamage(100), 9);
  assert.equal(lavaDamage(20), 6);
});

test('margem: 0 encostado na terra e 1 em água funda', () => {
  const cols = 9;
  const map = new Uint8Array(cols * 9).fill(1);
  for (let y = 0; y < 9; y++) map[y * cols] = 0;
  const dist = shoreDistance(map, cols);
  assert.equal(dist[4 * cols], 0);
  assert.equal(dist[4 * cols + 1], 1);
  assert.equal(dist[4 * cols + 8], 3);
  assert.equal(cornerShore(dist, cols, 1, 4), 0);
  assert.equal(cornerShore(dist, cols, 8, 4), 1);
});

test('anel de margem e beira irregular', () => {
  assert.deepEqual([...shoreRing(new Uint8Array([0, 0, 2, 0, 0]), 5)], [0, 2, 0, 2, 0]);
  const a = shoreJitter(3, 4);
  assert.deepEqual(a, shoreJitter(3, 4));
  assert.ok(Math.abs(a.x) <= 0.35 && Math.abs(a.y) <= 0.12 && Math.abs(a.z) <= 0.35);
});
