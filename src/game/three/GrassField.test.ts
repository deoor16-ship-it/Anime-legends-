import test from 'node:test';
import assert from 'node:assert/strict';
import { GRASS_SPACING, tuftAt } from './GrassField';

test('a relva fica presa ao chão quando o herói anda', () => {
  const side = 24;
  const at = (cx: number, cz: number) => {
    const set = new Set<string>();
    for (let i = 0; i < side * side; i++) {
      const t = tuftAt(i, side, cx, cz);
      set.add(`${t.x.toFixed(4)},${t.z.toFixed(4)},${t.rot.toFixed(4)}`);
    }
    return set;
  };
  const before = at(100, 100);
  const after = at(100 + GRASS_SPACING * 3, 100);
  const shared = [...after].filter((k) => before.has(k)).length;
  // andar 3 células troca só as 3 colunas da borda
  assert.equal(shared, side * (side - 3));
});
