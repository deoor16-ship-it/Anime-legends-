import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP_COLS, MAP_ROWS, buildEldoriaWorld, getRegionNameAt } from './EldoriaMap';

test('Eldoria world spawns player in open clearing with reachable NPCs, doors, portals, boss, and altar', () => {
  const world = buildEldoriaWorld();
  const { tx: sx, ty: sy } = world.playerSpawn;

  // Player spawn and immediate 3x3 area must be walkable
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      assert.equal(
        world.solid[sy + dy][sx + dx],
        false,
        `Expected tile (${sx + dx}, ${sy + dy}) around spawn to be walkable`
      );
    }
  }

  // BFS reachability from playerSpawn
  const visited = new Set<string>();
  const queue: Array<[number, number]> = [[sx, sy]];
  visited.add(`${sx},${sy}`);

  while (queue.length > 0) {
    const [x, y] = queue.shift()!;
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= MAP_COLS || ny >= MAP_ROWS) continue;
      const key = `${nx},${ny}`;
      if (visited.has(key) || world.solid[ny][nx]) continue;
      visited.add(key);
      queue.push([nx, ny]);
    }
  }

  for (const npc of world.npcs) {
    assert.ok(visited.has(`${npc.tx},${npc.ty}`), `NPC ${npc.id} at (${npc.tx},${npc.ty}) should be reachable`);
  }
  for (const inter of world.interactables) {
    assert.ok(visited.has(`${inter.tx},${inter.ty}`), `Interactable ${inter.id} at (${inter.tx},${inter.ty}) should be reachable`);
  }
  for (const enemy of world.enemies) {
    assert.ok(visited.has(`${enemy.tx},${enemy.ty}`), `Enemy ${enemy.id} at (${enemy.tx},${enemy.ty}) should be reachable`);
  }

  // Verify all core + expanded regions are reachable & mapped
  assert.equal(getRegionNameAt(49, 31), 'Vila de Valdora');
  assert.equal(getRegionNameAt(26, 27), 'Floresta de Eldoria');
  assert.equal(getRegionNameAt(14, 30), 'Região das Águas');
  assert.equal(getRegionNameAt(87, 9), 'Montanhas e Cavernas');
  assert.equal(getRegionNameAt(70, 44), 'Floresta Sombria');
  assert.equal(getRegionNameAt(55, 62), 'Campos e Fazendas');
  assert.equal(getRegionNameAt(118, 45), 'Deserto de Solara');
  assert.equal(getRegionNameAt(84, 81), 'Cratera Ignis');
  assert.equal(getRegionNameAt(118, 12), 'Picos Glaciais');
  assert.equal(getRegionNameAt(22, 87), 'Ruínas do Sul');
  assert.equal(getRegionNameAt(151, 46), 'Costa Esmeralda');
  assert.equal(getRegionNameAt(24, 113), 'Bosque dos Cristais');
  assert.equal(getRegionNameAt(96, 113), 'Santuário Magma');
  assert.equal(getRegionNameAt(184, 146), 'Planícies de Galope');
  assert.equal(getRegionNameAt(258, 46), 'Arquipélago do Sol Nascente');
  assert.equal(getRegionNameAt(256, 142), 'Forte Leste');
  assert.equal(getRegionNameAt(121, 192), 'Terras Vulcânicas Profundas');
  assert.equal(getRegionNameAt(229, 193), 'Baía dos Navegantes');
  assert.equal(getRegionNameAt(428, 45), 'Cidadela Glacial Norte');
  assert.equal(getRegionNameAt(389, 173), 'Observatório Astral');
  assert.equal(getRegionNameAt(431, 327), 'Cordilheira Celeste');
  assert.equal(getRegionNameAt(96, 280), 'Pântano Esmeralda');
  assert.equal(getRegionNameAt(222, 283), 'Catacumbas Abissais');
  assert.equal(getRegionNameAt(556, 78), 'Bosque de Bambu e Sakura');
  assert.equal(getRegionNameAt(662, 94), 'Cânion Escarlate de Âmbar');
  assert.equal(getRegionNameAt(562, 266), 'Gruta dos Cogumelos Luminescentes');
  assert.equal(getRegionNameAt(658, 316), 'Arquipélago Coralino');
  assert.equal(getRegionNameAt(88, 446), 'Pântano Místico dos Lótus');
  assert.equal(getRegionNameAt(376, 454), 'Planície de Lavanda Estelar');
  assert.equal(getRegionNameAt(556, 452), 'Oásis do Sol Dourado');
  assert.equal(MAP_COLS, 720);
  assert.equal(MAP_ROWS, 540);

  assert.ok(visited.has('49,33'), 'Central village plaza should be reachable');
  assert.ok(visited.has('34,28'), 'West fortress gatehouse should be walkable & reachable');
  assert.ok(visited.has('62,31'), 'East fortress gatehouse should be walkable & reachable');
  assert.ok(visited.has('48,17'), 'North fortress gatehouse should be walkable & reachable');
  assert.ok(visited.has('39,17'), 'NW postern gate should be walkable & reachable');
  assert.ok(visited.has('48,46'), 'South fortress gatehouse should be walkable & reachable');
  assert.ok(visited.has('55,62'), 'Farms and windmill path should be reachable');
  assert.ok(visited.has('87,9'), 'Mountain cave entrance should be reachable');
  assert.ok(visited.has('21,32'), 'Fishing pier over lake should be reachable');
  assert.ok(visited.has('127,11'), 'Frozen temple portal should be reachable');
  assert.ok(visited.has('128,31'), 'Desert abandoned mine should be reachable');
  assert.ok(visited.has('129,64'), 'Ancient desert dungeon should be reachable');
  assert.ok(visited.has('128,98'), 'Stand chamber portal in volcanic region should be reachable');
  assert.ok(visited.has('9,86'), 'South common cave should be reachable');
  assert.ok(visited.has('162,46'), 'Emerald Coast lighthouse chest island should be reachable');
  assert.ok(visited.has('14,117'), 'Southern Crystal Grove chest should be reachable');
  assert.ok(visited.has('156,109'), 'Magma Sanctuary chest should be reachable');
  assert.ok(visited.has('214,149'), 'Planícies de Galope chest should be reachable');
  assert.ok(visited.has('208,46'), 'Sunlit Atoll island on Costa Esmeralda should be reachable');
  assert.ok(visited.has('268,138'), 'Forte Leste chest should be reachable');
  assert.ok(visited.has('121,185'), 'Terras Vulcânicas Profundas chest should be reachable');
  assert.ok(visited.has('232,204'), 'Baía dos Navegantes island chest should be reachable');
  assert.ok(visited.has('428,45'), 'Cidadela Glacial Norte dungeon portal should be reachable');
  assert.ok(visited.has('389,173'), 'Observatório Astral dungeon portal should be reachable');
  assert.ok(visited.has('431,327'), 'Cordilheira Celeste dungeon portal should be reachable');
  assert.ok(visited.has('222,283'), 'Catacumbas Abissais dungeon portal should be reachable');
  assert.ok(visited.has('56,282'), 'Pântano Esmeralda chest should be reachable');
  assert.ok(visited.has('582,49'), 'Bamboo Temple dungeon portal should be reachable');
  assert.ok(visited.has('688,301'), 'Coral Grotto dungeon portal should be reachable');
  assert.ok(visited.has('698,48'), 'Cânion Escarlate chest should be reachable');
  assert.ok(visited.has('548,246'), 'Gruta dos Cogumelos chest should be reachable');
  assert.ok(visited.has('76,442'), 'Pântano dos Lótus chest should be reachable');
  assert.ok(visited.has('376,442'), 'Planície de Lavanda chest should be reachable');
  assert.ok(visited.has('554,444'), 'Oásis do Sol Dourado chest should be reachable');

  // Verify every tree, fence, rock, fortress wall, and building prop marks its collision tile solid
  const solidPropKinds = new Set([
    'tree',
    'pine',
    'tree_sakura',
    'tree_void',
    'bamboo_stalk',
    'giant_mushroom',
    'coral_reef',
    'crystal_amber',
    'palm',
    'fence_h',
    'fence_v',
    'fortress_wall_h',
    'fortress_wall_v',
    'fortress_tower',
    'rock',
    'house',
    'house_red',
    'tavern',
    'forge',
    'pagoda',
    'watchtower',
    'windmill',
    'ruin_tower',
    'fishing_cabin',
    'cave_mouth',
  ]);
  for (const prop of world.props) {
    if (solidPropKinds.has(prop.kind)) {
      assert.equal(prop.solid, true, `Prop ${prop.id} (${prop.kind}) should be flagged solid`);
      assert.equal(
        world.solid[prop.ty][prop.tx],
        true,
        `World tile (${prop.tx},${prop.ty}) for ${prop.id} (${prop.kind}) must be solid`
      );
    }
  }
});
