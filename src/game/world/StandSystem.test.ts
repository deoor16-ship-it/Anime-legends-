import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStandGuardAnchor,
  computeStandTransformDamageMult,
  computeStandTransformDurationSec,
  createInitialStandKinematic,
  getStandAbilitySpec,
  STAND_ABILITY_SPECS,
  stepStandKinematic,
  triggerStandDashStrike,
  triggerStandSummon,
  triggerStandUltimate,
} from './StandSystem';
import { StandArchetypeId } from '../../types/game';

test('Stand transitions from summon -> guard -> dash_strike -> guard -> vanish -> hidden', () => {
  let st = createInitialStandKinematic('caos');
  assert.equal(st.state, 'hidden');

  st = triggerStandSummon(st, 'vazio', 500, 400, 1, 0, 1000, 3000);
  assert.equal(st.state, 'summon');
  assert.equal(st.archetypeId, 'vazio');

  // Advance past summon wind-up (260ms) -> guard
  st = stepStandKinematic(st, 300, 1300, 500, 400, 1, 0);
  assert.equal(st.state, 'guard');

  // Dash toward enemy at (620, 400)
  st = triggerStandDashStrike(st, 620, 400, 1400);
  assert.equal(st.state, 'dash_strike');
  st = stepStandKinematic(st, 100, 1500, 500, 400, 1, 0);
  assert.ok(st.x > 500, 'Stand should move toward target during dash_strike');

  // Return to guard after strike timer expires
  st = stepStandKinematic(st, 300, 1800, 500, 400, 1, 0);
  assert.equal(st.state, 'guard');

  // Expire Stand duration -> vanish -> hidden
  st = stepStandKinematic(st, 50, 4200, 500, 400, 1, 0);
  assert.equal(st.state, 'vanish');
  st = stepStandKinematic(st, 300, 4500, 500, 400, 1, 0);
  assert.equal(st.state, 'hidden');
});

test('Stand Ultimate extends active window and computes distinct behind-shoulder anchor', () => {
  let st = triggerStandSummon(createInitialStandKinematic('divino'), 'divino', 100, 100, 0, 1, 500, 2000);
  st = stepStandKinematic(st, 300, 800, 100, 100, 0, 1);
  st = triggerStandUltimate(st, 180, 160, 900);
  assert.equal(st.state, 'ultimate');
  assert.ok(st.activeUntilMs >= 5400);

  const anchor = computeStandGuardAnchor(100, 100, 1, 0, 0);
  assert.ok(anchor.x < 100, 'When facing right, Stand hovers behind Deoor on the left');
});

test('Stand Hold Transformation duration & damage scale with Stand level and center on player', () => {
  const durLv1 = computeStandTransformDurationSec(1);
  const durLv3 = computeStandTransformDurationSec(3);
  const durLv5 = computeStandTransformDurationSec(5);
  assert.ok(durLv1 >= 6.0);
  assert.ok(durLv3 > durLv1 && durLv5 > durLv3, 'Higher Stand level extends transformation duration');
  assert.ok(computeStandTransformDamageMult(4) > computeStandTransformDamageMult(1));

  let st = triggerStandSummon(createInitialStandKinematic('cronos'), 'cronos', 300, 200, 1, 0, 100, durLv1 * 1000);
  st = stepStandKinematic(st, 400, 500, 340, 220, 1, 0, true);
  assert.ok(Math.abs(st.x - 340) < 18 && Math.abs(st.y - 218) < 18, 'Transformed Stand centers directly on player');
});

test('All 9 Stands expose distinct skillMode and ultimateMode attack identities', () => {
  const archetypes: StandArchetypeId[] = [
    'caos',
    'ordem',
    'vazio',
    'eclipse',
    'divino',
    'cronos',
    'tempestade',
    'fenix',
    'abismo',
  ];
  const skills = new Set<string>();
  const ultimates = new Set<string>();
  for (const arch of archetypes) {
    const spec = getStandAbilitySpec(arch);
    assert.equal(spec.archetypeId, arch);
    assert.ok(!skills.has(spec.skillMode), `Duplicate Stand skillMode for ${arch}`);
    assert.ok(!ultimates.has(spec.ultimateMode), `Duplicate Stand ultimateMode for ${arch}`);
    skills.add(spec.skillMode);
    ultimates.add(spec.ultimateMode);
  }
  assert.equal(Object.keys(STAND_ABILITY_SPECS).length, 9);
});
