import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEldoriaWorld } from './EldoriaMap';
import { computeTerrainReliefY } from './TerrainRelief';

function tileCenterTo3D(tx: number, ty: number): { x3d: number; z3d: number } {
  return {
    x3d: tx + 0.5,
    z3d: ty + 0.5,
  };
}

test('computeTerrainReliefY keeps Valdora center and water/bridges level while raising hills and ridges in wildlands', () => {
  const world = buildEldoriaWorld();

  // Valdora plaza spawn (48, 31) stays level at 0
  const plaza = tileCenterTo3D(48, 31);
  assert.equal(computeTerrainReliefY(world.tiles, plaza.x3d, plaza.z3d), 0);

  // Sample outer continent terrain for meaningful hills & variation
  let minHill = Infinity;
  let maxHill = -Infinity;
  for (let ty = 12; ty < world.tiles.length - 12; ty += 14) {
    for (let tx = 12; tx < world.tiles[0].length - 12; tx += 14) {
      const tk = world.tiles[ty][tx];
      const p = tileCenterTo3D(tx, ty);
      const y = computeTerrainReliefY(world.tiles, p.x3d, p.z3d);
      if (tk === 'water' || tk === 'bridge' || tk === 'lava' || tk === 'ice') {
        assert.equal(y, 0, `Water/bridge tile (${tx},${ty}) should have 0 relief`);
      } else {
        if (y < minHill) minHill = y;
        if (y > maxHill) maxHill = y;
      }
    }
  }

  assert.ok(maxHill >= 0.85, `Expected noticeable hills in Eldoria wildlands, got max=${maxHill}`);
  assert.ok(maxHill - minHill >= 0.9, `Expected varied elevation range (got ${minHill}..${maxHill})`);

  // New diverse Scarlet Canyon mesa rises distinctly above flatlands
  const canyon = tileCenterTo3D(648, 68);
  assert.ok(computeTerrainReliefY(world.tiles, canyon.x3d, canyon.z3d) >= 0.9, 'Scarlet Canyon mesa should rise meaningfully');
});
