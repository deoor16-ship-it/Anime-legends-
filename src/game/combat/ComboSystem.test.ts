import assert from 'node:assert/strict';
import test from 'node:test';
import { WEAPON_CATALOG } from '../../data/items';
import {
  advanceComboSequence,
  createInitialComboState,
  evaluateComboTiming,
  getComboHudSnapshot,
  getWeaponFinisherSpec,
  tickComboState,
} from './ComboSystem';

test('Every weapon category defines a unique finisher spec and valid sweet-spot timing curve', () => {
  const seenIds = new Set<string>();
  const categories = Array.from(new Set(WEAPON_CATALOG.map((w) => w.category)));
  assert.ok(categories.length >= 10, 'Expected at least 10 weapon categories in WEAPON_CATALOG');
  for (const cat of categories) {
    const spec = getWeaponFinisherSpec(cat);
    assert.ok(spec.name.length > 0, `Finisher name missing for ${cat}`);
    assert.ok(!seenIds.has(spec.id), `Duplicate finisher id ${spec.id}`);
    seenIds.add(spec.id);
    assert.ok(spec.sweetStartDelaySec > 0);
    assert.ok(spec.sweetEndDelaySec > spec.sweetStartDelaySec);
    assert.ok(spec.goodEndDelaySec > spec.sweetEndDelaySec);
    assert.ok(spec.windowDurationSec > spec.goodEndDelaySec);
    assert.ok(spec.finisherBaseMult > spec.step2BaseMult);
  }
});

test('Katana, Cajado Arcano, and Lança expose distinct signature finishers and tempos', () => {
  const katana = getWeaponFinisherSpec('Katana');
  const staff = getWeaponFinisherSpec('Cajado Arcano');
  const spear = getWeaponFinisherSpec('Lança');

  assert.equal(katana.id, 'katana_iaijutsu_dimensional');
  assert.equal(staff.id, 'staff_arcane_supernova');
  assert.equal(spear.id, 'spear_dragon_meteor');
  assert.ok(katana.sweetStartDelaySec < staff.sweetStartDelaySec, 'Katana should have tighter, faster timing than Cajado');
  assert.ok(staff.windowDurationSec > katana.windowDurationSec, 'Cajado should have a wider arcane resonance window');
});

test('Combo chain evaluates early, perfect, good, late, and expired timing grades accurately', () => {
  const cat = 'Katana' as const;
  const spec = getWeaponFinisherSpec(cat);
  let state = createInitialComboState();

  // Hit 1 -> opener
  const hit1 = advanceComboSequence(state, cat, 0.28);
  assert.equal(hit1.executedStep, 0);
  assert.equal(hit1.isFinisher, false);
  assert.equal(hit1.timingGrade, 'opener');
  assert.equal(hit1.damageMultiplier, 1.0);
  state = hit1.nextState;
  assert.equal(state.step, 1);
  assert.equal(state.windowOpen, true);

  // Tick just past cooldown (into early zone)
  const earlyState = tickComboState(state, 0.30, cat);
  assert.equal(evaluateComboTiming(earlyState, spec), 'early');

  // Tick into perfect sweet spot (0.28 + sweetStart + 0.05)
  const perfectState = tickComboState(state, 0.28 + spec.sweetStartDelaySec + 0.05, cat);
  assert.equal(evaluateComboTiming(perfectState, spec), 'perfect');

  // Tick into good zone
  const goodState = tickComboState(state, 0.28 + spec.sweetEndDelaySec + 0.05, cat);
  assert.equal(evaluateComboTiming(goodState, spec), 'good');

  // Tick into late zone
  const lateState = tickComboState(state, 0.28 + spec.goodEndDelaySec + 0.05, cat);
  assert.equal(evaluateComboTiming(lateState, spec), 'late');

  // Tick past window expiration -> resets to step 0
  const expiredState = tickComboState(state, 0.28 + spec.windowDurationSec + 0.05, cat);
  assert.equal(expiredState.windowOpen, false);
  assert.equal(expiredState.step, 0);
  assert.equal(evaluateComboTiming(expiredState, spec), 'opener');
});

test('Perfect timed 3-hit chain scales finisher damage multiplier higher than early mash', () => {
  const categories = ['Katana', 'Cajado Arcano', 'Lança'] as const;

  for (const cat of categories) {
    const spec = getWeaponFinisherSpec(cat);
    const cd = 0.3;

    // Path A: Early spam (pressing as soon as cooldown clears)
    let earlyState = advanceComboSequence(createInitialComboState(), cat, cd).nextState;
    earlyState = tickComboState(earlyState, cd + 0.01, cat);
    const earlyHit2 = advanceComboSequence(earlyState, cat, cd);
    assert.equal(earlyHit2.timingGrade, 'early');
    let earlyStep3Ready = tickComboState(earlyHit2.nextState, cd + 0.01, cat);
    const earlyFinisher = advanceComboSequence(earlyStep3Ready, cat, cd);
    assert.equal(earlyFinisher.isFinisher, true);

    // Path B: Perfect timed chain
    let perfState = advanceComboSequence(createInitialComboState(), cat, cd).nextState;
    perfState = tickComboState(perfState, cd + spec.sweetStartDelaySec + 0.04, cat);
    const perfHit2 = advanceComboSequence(perfState, cat, cd);
    assert.equal(perfHit2.timingGrade, 'perfect');
    let perfStep3Ready = tickComboState(perfHit2.nextState, cd + spec.sweetStartDelaySec + 0.04, cat);
    const perfFinisher = advanceComboSequence(perfStep3Ready, cat, cd);
    assert.equal(perfFinisher.isFinisher, true);
    assert.equal(perfFinisher.timingGrade, 'perfect');
    assert.equal(perfFinisher.finisherSpec.id, spec.id);

    assert.ok(
      perfHit2.damageMultiplier > earlyHit2.damageMultiplier,
      `${cat}: perfect step 2 (${perfHit2.damageMultiplier}) > early (${earlyHit2.damageMultiplier})`
    );
    assert.ok(
      perfFinisher.damageMultiplier > earlyFinisher.damageMultiplier + 0.35,
      `${cat}: perfect finisher (${perfFinisher.damageMultiplier}) should significantly exceed early (${earlyFinisher.damageMultiplier})`
    );
    assert.ok(perfFinisher.nextState.windowOpen === false);
    assert.equal(perfFinisher.nextState.step, 0);
  }
});

test('HUD snapshot exposes synchronized sweet-spot bounds and active finisher feedback', () => {
  let state = createInitialComboState();
  const hit1 = advanceComboSequence(state, 'Lança', 0.3);
  state = tickComboState(hit1.nextState, 0.3 + 0.14, 'Lança');

  const hud = getComboHudSnapshot(state, 'Lança');
  assert.equal(hud.active, true);
  assert.equal(hud.windowOpen, true);
  assert.equal(hud.step, 1);
  assert.equal(hud.inSweetSpot, true);
  assert.ok(hud.sweetSpotStart < hud.sweetSpotEnd);
  assert.equal(hud.finisherName, 'Impacto Meteórico do Dragão');
});
