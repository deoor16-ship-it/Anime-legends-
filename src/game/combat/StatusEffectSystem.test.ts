import test from 'node:test';
import assert from 'node:assert/strict';
import { WEAPON_CATALOG } from '../../data/items';
import {
  ActiveStatusEffect,
  STATUS_EFFECT_SPECS,
  applyStatusEffect,
  computeStatusPotency,
  getDominantStatusTint,
  resolveStatusEffectFromElement,
  tickStatusEffects,
} from './StatusEffectSystem';

test('resolveStatusEffectFromElement maps weapon elements to burn, freeze, shock, or null', () => {
  assert.equal(resolveStatusEffectFromElement('Fogo'), 'burn');
  assert.equal(resolveStatusEffectFromElement('Fogo Sobrenatural'), 'burn');
  assert.equal(resolveStatusEffectFromElement('Gelo'), 'freeze');
  assert.equal(resolveStatusEffectFromElement('Arcano'), 'freeze');
  assert.equal(resolveStatusEffectFromElement('Relâmpago'), 'shock');
  assert.equal(resolveStatusEffectFromElement('Físico'), null);
  assert.equal(resolveStatusEffectFromElement(undefined), null);
});

test('WEAPON_CATALOG exposes real weapons capable of triggering burn, freeze, and shock', () => {
  const triggered = new Set(
    WEAPON_CATALOG.map((w) => resolveStatusEffectFromElement(w.element)).filter(Boolean)
  );
  assert.equal(triggered.has('burn'), true);
  assert.equal(triggered.has('freeze'), true);
  assert.equal(triggered.has('shock'), true);
});

test('Burn stacks up to maxStacks, deals periodic DoT damage, and expires cleanly', () => {
  const effects: ActiveStatusEffect[] = [];
  const potency = computeStatusPotency('burn', 40, 20, false);

  const first = applyStatusEffect(effects, 'burn', potency);
  assert.equal(first.isNewProc, true);
  assert.equal(first.applied.stacks, 1);

  applyStatusEffect(effects, 'burn', potency);
  applyStatusEffect(effects, 'burn', potency);
  const fourth = applyStatusEffect(effects, 'burn', potency);
  assert.equal(fourth.isNewProc, false);
  assert.equal(fourth.applied.stacks, STATUS_EFFECT_SPECS.burn.maxStacks);

  const tickBefore = tickStatusEffects(effects, 0.3);
  assert.equal(tickBefore.burnDamage, 0);
  assert.deepEqual(tickBefore.activeKinds, ['burn']);

  const tickFire = tickStatusEffects(effects, 0.45);
  assert.ok(tickFire.burnDamage >= potency);

  const expire = tickStatusEffects(effects, 5.0);
  assert.deepEqual(expire.activeKinds, []);
  assert.equal(effects.length, 0);
});

test('Freeze slows movement and attack cadence and supplies icy cyan dominant tint', () => {
  const effects: ActiveStatusEffect[] = [];
  applyStatusEffect(effects, 'freeze', 1);

  const res = tickStatusEffects(effects, 0.1);
  assert.ok(res.speedMultiplier < 0.6);
  assert.ok(res.attackRateMultiplier < 0.65);
  assert.equal(res.isStunned, false);
  assert.equal(getDominantStatusTint(effects), STATUS_EFFECT_SPECS.freeze.tintColor);
});

test('Shock applies initial micro-stun, amplifies damage taken, and emits periodic lightning damage', () => {
  const effects: ActiveStatusEffect[] = [];
  const potency = computeStatusPotency('shock', 35, 35, true);
  applyStatusEffect(effects, 'shock', potency);

  const stunnedTick = tickStatusEffects(effects, 0.15);
  assert.equal(stunnedTick.isStunned, true);
  assert.ok(stunnedTick.damageTakenMultiplier > 1.1);

  const unstunnedTick = tickStatusEffects(effects, 0.75);
  assert.equal(unstunnedTick.isStunned, false);
  assert.ok(unstunnedTick.shockDamage > 0);
});
