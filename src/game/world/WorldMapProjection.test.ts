import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialPlayerProgress } from '../../data/progression';
import { buildEldoriaWorld, MAP_COLS, MAP_ROWS, TILE_SIZE } from './EldoriaMap';
import {
  buildInteractiveMapMarkers,
  isRegionDiscovered,
  mapNormToWorldPx,
  resolveQuestMapDestination,
  worldPxToMapNorm,
} from './WorldMapProjection';

test('World-to-Map and Map-to-World coordinate conversions are exact inverses', () => {
  const wx = 49 * TILE_SIZE + 16;
  const wy = 33 * TILE_SIZE + 16;
  const norm = worldPxToMapNorm(wx, wy);
  assert.ok(norm.nx > 0 && norm.nx < 1);
  assert.ok(norm.ny > 0 && norm.ny < 1);

  const back = mapNormToWorldPx(norm.nx, norm.ny);
  assert.ok(Math.abs(back.wx - wx) < 0.001);
  assert.ok(Math.abs(back.wy - wy) < 0.001);

  const edge = worldPxToMapNorm(MAP_COLS * TILE_SIZE, MAP_ROWS * TILE_SIZE);
  assert.equal(edge.nx, 1);
  assert.equal(edge.ny, 1);
});

test('Interactive Map builds markers for player, village, NPCs, merchants, quests, bosses, chests, and caves', () => {
  const world = buildEldoriaWorld();
  const prog = createInitialPlayerProgress();

  const markers = buildInteractiveMapMarkers(world, prog);
  const categories = new Set(markers.map((m) => m.category));

  assert.ok(categories.has('player'));
  assert.ok(categories.has('village'));
  assert.ok(categories.has('npc'));
  assert.ok(categories.has('merchant'));
  assert.ok(categories.has('quest'));
  assert.ok(categories.has('boss'));
  assert.ok(categories.has('chest'));
  assert.ok(categories.has('cave'));
  assert.ok(categories.has('ruin'));

  // Valdora initially undiscovered until explored; Forest is initially discovered
  assert.equal(isRegionDiscovered('Floresta de Eldoria', prog.discoveredRegions), true);
  assert.equal(isRegionDiscovered('Vila de Valdora', prog.discoveredRegions), false);
  prog.discoveredRegions.push('Vila de Valdora');
  assert.equal(isRegionDiscovered('Vila de Valdora', prog.discoveredRegions), true);

  // Quest objective destination resolves to real map coordinates
  const q4 = prog.quests.find((q) => q.id === 'q4_ruinas')!;
  const dest = resolveQuestMapDestination(q4, world);
  assert.ok(dest !== null);
  assert.ok(dest!.x > 0 && dest!.y > 0);

  // Expanded 720x540 biomes appear as interactive map region markers
  assert.ok(markers.some((m) => m.region === 'Bosque de Bambu e Sakura'));
  assert.ok(markers.some((m) => m.region === 'Arquipélago Coralino'));
  assert.ok(markers.some((m) => m.region === 'Oásis do Sol Dourado'));
});
