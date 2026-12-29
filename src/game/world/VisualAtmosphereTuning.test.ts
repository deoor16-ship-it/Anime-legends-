import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCinematicGradeBackground,
  computeWetSurfaceParams,
  getHeroWeaponEnergyColors,
  getRegionVisualProfile,
} from './VisualAtmosphereTuning';

test('getRegionVisualProfile returns distinct atmospheric palettes per biome', () => {
  const eldoria = getRegionVisualProfile('Floresta de Eldoria');
  const bamboo = getRegionVisualProfile('Bosque de Bambu e Sakura');
  const ignis = getRegionVisualProfile('Cratera Ignis');
  const glacial = getRegionVisualProfile('Picos Glaciais');
  const fallback = getRegionVisualProfile('Região Desconhecida');

  assert.equal(eldoria.moteKind, 'spores');
  assert.equal(bamboo.moteKind, 'sakura');
  assert.equal(ignis.moteKind, 'embers');
  assert.equal(glacial.moteKind, 'frost');
  assert.notEqual(eldoria.fogHex, ignis.fogHex);
  assert.notEqual(bamboo.rayColorHex, glacial.rayColorHex);
  assert.equal(fallback.moteKind, 'pollen');
});

test('computeWetSurfaceParams dampens surfaces during rain and storm outdoors only', () => {
  const dry = computeWetSurfaceParams('Limpo', false);
  const rain = computeWetSurfaceParams('Chuva', false);
  const storm = computeWetSurfaceParams('Tempestade', false);
  const indoorStorm = computeWetSurfaceParams('Tempestade', true);

  assert.equal(dry.roughnessScale, 1.0);
  assert.equal(dry.clearcoat, 0);
  assert.ok(rain.roughnessScale < dry.roughnessScale);
  assert.ok(storm.roughnessScale < rain.roughnessScale);
  assert.ok(storm.clearcoat > rain.clearcoat);
  assert.ok(storm.envMapBoost > rain.envMapBoost);
  assert.equal(indoorStorm.clearcoat, 0);
});

test('getHeroWeaponEnergyColors gives Deoor cyan right blade and violet left blade on dual swords', () => {
  const right = getHeroWeaponEnergyColors('Espadas Duplas', 'held_right');
  const left = getHeroWeaponEnergyColors('Espadas Duplas', 'held_left');
  const bow = getHeroWeaponEnergyColors('Arco', 'held_right');

  assert.equal(right?.primaryHex, 0x22d3ee);
  assert.equal(left?.primaryHex, 0xa855f7);
  assert.ok((right?.emissiveBoost ?? 0) > 0.5);
  assert.equal(bow, null);
});

test('buildCinematicGradeBackground returns readable overlays for day, dusk, night, and blood moon', () => {
  const day = buildCinematicGradeBackground('Bosque de Bambu e Sakura', 'Dia', false);
  const night = buildCinematicGradeBackground('Vila de Valdora', 'Noite', false);
  const blood = buildCinematicGradeBackground('Floresta Sombria', 'Noite', true);

  assert.ok(day.tint.startsWith('rgba('));
  assert.ok(day.vignette.includes('radial-gradient'));
  assert.notEqual(night.tint, blood.tint);
  assert.notEqual(day.vignette, blood.vignette);
});
