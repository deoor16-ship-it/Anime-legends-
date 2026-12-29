import test from 'node:test';
import assert from 'node:assert/strict';
import { generateDungeonInterior } from './DungeonGenerator';
import { buildEldoriaWorld, TILE_SIZE } from './EldoriaMap';
import { buildWorldColliderIndex, isWorldPositionBlocked, resolveSweptMovement } from './WorldCollision';

test('WorldCollision blocks tree trunks, building walls, mountain fences, and interior walls while keeping doors and spawns clear', () => {
  const world = buildEldoriaWorld();
  const idx = buildWorldColliderIndex(world);

  // Player spawn must be unobstructed
  const sx = world.playerSpawn.tx * TILE_SIZE + 16;
  const sy = world.playerSpawn.ty * TILE_SIZE + 16;
  assert.equal(isWorldPositionBlocked(sx, sy, 10, world, idx, null), false, 'Spawn must be walkable');

  // Every NPC & door interactable must stay unobstructed at its center
  for (const npc of world.npcs) {
    assert.equal(
      isWorldPositionBlocked(npc.tx * TILE_SIZE + 16, npc.ty * TILE_SIZE + 16, 8, world, idx, null),
      false,
      `NPC ${npc.id} should not overlap solid collider`
    );
  }
  for (const inter of world.interactables) {
    if (inter.kind === 'tavern_door' || inter.kind === 'cave_door' || inter.kind === 'dungeon_door') {
      assert.equal(
        isWorldPositionBlocked(inter.tx * TILE_SIZE + 16, inter.ty * TILE_SIZE + 16, 10, world, idx, null),
        false,
        `Door ${inter.id} must remain accessible`
      );
    }
  }

  // Tree trunk center & perimeter must block movement
  const sampleTree = world.props.find((p) => p.kind === 'tree' || p.kind === 'pine');
  assert.ok(sampleTree, 'Expected at least one tree prop');
  assert.equal(
    isWorldPositionBlocked(sampleTree.tx * TILE_SIZE + 16, sampleTree.ty * TILE_SIZE + 22, 10, world, idx, null),
    true,
    'Tree trunk must block movement'
  );

  // Valdora house & tavern walls must block movement
  const houseNw = world.props.find((p) => p.id === 'house_nw');
  assert.ok(houseNw);
  assert.equal(
    isWorldPositionBlocked(houseNw.tx * TILE_SIZE + 16, houseNw.ty * TILE_SIZE + 16, 10, world, idx, null),
    true,
    'House wall must block movement'
  );

  // Mountain wooden fences must block movement
  const mtFence = world.props.find((p) => p.id === 'mt_fence_0');
  assert.ok(mtFence);
  assert.equal(
    isWorldPositionBlocked(mtFence.tx * TILE_SIZE + 16, mtFence.ty * TILE_SIZE + 20, 10, world, idx, null),
    true,
    'Mountain fence must block movement'
  );

  // Tavern interior walls & tables block while playerSpawn inside tavern is clear
  const tavern = generateDungeonInterior('tavern');
  assert.equal(
    isWorldPositionBlocked(
      tavern.originPxX + tavern.playerSpawn.tx * tavern.tileSize + 16,
      tavern.originPxY + tavern.playerSpawn.ty * tavern.tileSize + 16,
      10,
      world,
      idx,
      tavern
    ),
    false,
    'Tavern spawn must be walkable'
  );
  assert.equal(
    isWorldPositionBlocked(tavern.originPxX + 16, tavern.originPxY + 16, 10, world, idx, tavern),
    true,
    'Tavern border wall must block movement'
  );
  assert.equal(
    isWorldPositionBlocked(
      tavern.originPxX + 3 * tavern.tileSize + 16,
      tavern.originPxY + 2 * tavern.tileSize + 16,
      10,
      world,
      idx,
      tavern
    ),
    true,
    'Tavern counter/table must block movement'
  );

  // Swept collision prevents high-speed lunges/rolls from tunneling through a 32px dungeon wall
  const cave = generateDungeonInterior('common_cave');
  // Find a walkable tile just right of a solid 1-tile or border wall
  const pillarX = cave.originPxX + 15 * cave.tileSize; // solid 2x2 pillar at tx=15..16, ty=15..16
  const startX = pillarX - 24;
  const startY = cave.originPxY + 15 * cave.tileSize + 16;
  const swept = resolveSweptMovement(
    startX,
    startY,
    120,
    0,
    10,
    (px, py, r) => isWorldPositionBlocked(px, py, r, world, idx, cave)
  );
  assert.equal(swept.blockedX, true, 'Fast dash into dungeon wall must report blockedX impact');
  assert.ok(swept.x < pillarX, `Swept movement must stop before wall at ${pillarX} (got ${swept.x})`);
});
