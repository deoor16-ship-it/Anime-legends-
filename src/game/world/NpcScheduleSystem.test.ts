import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveAmbientRoutine,
  resolveAmbientRoutineWaypoints,
  resolveNpcRoutine,
} from './NpcScheduleSystem';
import { buildEldoriaWorld } from './EldoriaMap';

test('Named NPCs change schedules cleanly across Dia, Noite, and Chuva/Tempestade and land on walkable tiles', () => {
  const world = buildEldoriaWorld();

  const npcs = ['lyra', 'borin', 'eron', 'explorer'] as const;
  const situations = [
    { phase: 'Amanhecer' as const, weather: 'Limpo' as const },
    { phase: 'Dia' as const, weather: 'Limpo' as const },
    { phase: 'Noite' as const, weather: 'Limpo' as const },
    { phase: 'Dia' as const, weather: 'Chuva' as const },
    { phase: 'Entardecer' as const, weather: 'Tempestade' as const },
  ];

  for (const npcId of npcs) {
    const dayPlan = resolveNpcRoutine(npcId, 'Dia', 'Limpo');
    const nightPlan = resolveNpcRoutine(npcId, 'Noite', 'Limpo');
    const rainPlan = resolveNpcRoutine(npcId, 'Dia', 'Chuva');

    assert.equal(dayPlan.carryLantern, false);
    assert.equal(dayPlan.carryUmbrella, false);
    assert.ok(dayPlan.waypoints.length >= 2, `${npcId} should have structured multi-waypoint daytime routine`);
    assert.equal(nightPlan.carryLantern, true, `${npcId} should carry lantern at night`);
    assert.equal(rainPlan.state, 'sheltering_rain', `${npcId} should shelter in rain`);

    // Verify Borin moves to Tavern at night & under forge awning in rain
    if (npcId === 'borin') {
      assert.notDeepEqual(
        [dayPlan.targetTx, dayPlan.targetTy],
        [nightPlan.targetTx, nightPlan.targetTy]
      );
      assert.notDeepEqual(
        [dayPlan.targetTx, dayPlan.targetTy],
        [rainPlan.targetTx, rainPlan.targetTy]
      );
    }

    for (const s of situations) {
      const plan = resolveNpcRoutine(npcId, s.phase, s.weather);
      assert.ok(plan.statusLabel.length > 0);
      assert.ok(plan.greetingLine.length > 10);
      for (const wp of plan.waypoints) {
        assert.ok(wp.waitSec >= 3, `Waypoint waitSec must be meaningful (>=3s) for ${npcId}`);
        assert.equal(
          world.solid[wp.ty]?.[wp.tx],
          false,
          `NPC ${npcId} waypoint (${wp.tx},${wp.ty}) in ${s.phase}/${s.weather} must be walkable`
        );
      }
    }
  }
});

test('Ambient villagers carry umbrellas in rain, lanterns at night, and follow purposeful chore waypoints', () => {
  const rainHuman = resolveAmbientRoutine('villager_a', 0, 'Dia', 'Chuva');
  assert.equal(rainHuman.carryUmbrella, true);
  assert.equal(rainHuman.carryLantern, false);
  assert.ok(rainHuman.patrolScale < 0.6);

  const nightHuman = resolveAmbientRoutine('villager_b', 1, 'Noite', 'Limpo');
  assert.equal(nightHuman.carryLantern, true);
  assert.equal(nightHuman.carryUmbrella, false);

  const nightCow = resolveAmbientRoutine('cow', 0, 'Noite', 'Chuva');
  assert.equal(nightCow.carryLantern, false);
  assert.equal(nightCow.carryUmbrella, false);

  const farmerRoute = resolveAmbientRoutineWaypoints('farmer', 0, 1800, 1800, 60, 'Dia', 'Limpo');
  assert.equal(farmerRoute.length, 3);
  assert.equal(farmerRoute[0].task, 'tend_crop');
  assert.equal(farmerRoute[2].task, 'fetch_water');
});
