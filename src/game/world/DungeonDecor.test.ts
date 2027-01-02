import test from 'node:test';
import assert from 'node:assert/strict';
import { dungeonTheme, dungeonWallFaces } from './DungeonDecor';
import { generateDungeonInterior } from './DungeonGenerator';

test('só as faces voltadas para o chão recebem painel, sempre iguais a cada visita', () => {
  const tiles = [
    ['wall', 'wall', 'wall'],
    ['wall', 'stone_floor', 'wall'],
    ['wall', 'wall', 'wall'],
  ];
  const faces = dungeonWallFaces(tiles, 'common_cave');
  assert.equal(faces.length, 4);
  for (const f of faces) assert.ok(Math.hypot(f.x - 1.5, f.z - 1.5) === 0.5);
  assert.deepEqual(faces, dungeonWallFaces(tiles, 'common_cave'));
});

test('cada dungeon tem cor e enfeites próprios', () => {
  assert.notEqual(dungeonTheme('common_cave').wall, dungeonTheme('ancient_dungeon').wall);
  const cave = dungeonWallFaces(generateDungeonInterior('common_cave').tiles, 'common_cave');
  const mine = dungeonWallFaces(generateDungeonInterior('abandoned_mine').tiles, 'abandoned_mine');
  const share = (list: typeof cave, key: 'moss' | 'crack') => list.filter((f) => f[key]).length / list.length;
  assert.ok(share(cave, 'moss') > share(mine, 'moss'));
  assert.ok(share(mine, 'crack') > share(cave, 'crack'));
});
