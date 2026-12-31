import test from 'node:test';
import assert from 'node:assert/strict';
import { signatureAttack } from './BossAttacks';

const bosses = ['boss', 'boss_storm', 'boss_ice', 'boss_flame', 'boss_titan', 'boss_sovereign'] as const;

test('every boss has its own special attack with a warning time', () => {
  const attacks = bosses.map((b) => signatureAttack(b, { x: 0, y: 0 }, { x: 150, y: 0 }, () => 0.5));
  assert.equal(new Set(attacks.map((a) => a.name)).size, bosses.length);
  for (const a of attacks) {
    assert.ok(a.zones.length >= 3);
    for (const z of a.zones) assert.ok(z.delay >= 0.7 && z.r > 0 && Number.isFinite(z.x + z.y));
  }
});

test('the ice crown leaves a safe spot in the middle', () => {
  const hero = { x: 10, y: 20 };
  for (const z of signatureAttack('boss_ice', { x: 0, y: 0 }, hero).zones) assert.ok(Math.hypot(z.x - hero.x, z.y - hero.y) > z.r + 12);
});
