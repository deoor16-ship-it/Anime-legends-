import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { buildTileMapData, GROUND_LAYERS, KEEP_BASE } from './GroundLayers';

test('every tile gets a layer and a tint', () => {
  const { data, width, height } = buildTileMapData([['grass', 'cobble', 'lava']]);
  assert.equal(width, 3);
  assert.equal(height, 1);
  assert.equal(data[0], GROUND_LAYERS.indexOf('grass'));
  assert.equal(data[4], GROUND_LAYERS.indexOf('cobble'));
  assert.equal(data[8], KEEP_BASE);
  assert.ok(data[2] > data[1], 'grass is tinted green');
});

test('texture files exist for both sizes', () => {
  for (const name of [...GROUND_LAYERS, 'blocks', 'castle', 'roof', 'wood', 'plaster', 'bark']) {
    for (const tier of ['1k', '2k']) assert.ok(existsSync(`public/textures/${name}_${tier}.webp`), `${name}_${tier}`);
  }
});
