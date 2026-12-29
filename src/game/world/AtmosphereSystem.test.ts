import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAY_CYCLE_DURATION_SECONDS,
  advanceAtmosphereCycle,
  computeAtmosphereOverlay,
  computeWeatherParticleConfig,
  formatGameClock,
  getRegionWeatherIntensity,
  getTimePhase,
  isBloodMoonActive,
  parseAtmosphereQueryParams,
  pickNextWeather,
} from './AtmosphereSystem';

test('DAY_CYCLE_DURATION_SECONDS equals 1440s (1 real minute = 1 in-game hour)', () => {
  assert.equal(DAY_CYCLE_DURATION_SECONDS, 24 * 60);
});

test('formatGameClock and getTimePhase map cycle progress accurately across 24 hours', () => {
  assert.equal(formatGameClock(0.0), '00:00');
  assert.equal(getTimePhase(0.0), 'Noite');

  assert.equal(formatGameClock(0.25), '06:00');
  assert.equal(getTimePhase(0.25), 'Amanhecer');

  assert.equal(formatGameClock(0.5), '12:00');
  assert.equal(getTimePhase(0.5), 'Dia');

  assert.equal(formatGameClock(0.75), '18:00');
  assert.equal(getTimePhase(0.75), 'Entardecer');

  assert.equal(formatGameClock(0.95), '22:48');
  assert.equal(getTimePhase(0.95), 'Noite');
});

test('computeAtmosphereOverlay darkens night and activates rain overlays while keeping dungeons rain-free', () => {
  const clearDay = computeAtmosphereOverlay(0.5, 'Limpo', false, 'Floresta de Eldoria');
  assert.equal(clearDay.alpha, 0);
  assert.equal(clearDay.rainIntensity, 0);

  const rainyDay = computeAtmosphereOverlay(0.5, 'Chuva', false, 'Floresta de Eldoria');
  assert.ok(rainyDay.alpha > clearDay.alpha);
  assert.ok(rainyDay.rainIntensity >= 0.6);

  const stormNight = computeAtmosphereOverlay(0.95, 'Tempestade', false, 'Floresta de Eldoria');
  assert.ok(stormNight.alpha > 0.55);
  assert.ok(stormNight.rainIntensity >= 1);
  assert.ok(stormNight.playerLanternAlpha > 0.25);

  const dungeonOverlay = computeAtmosphereOverlay(0.95, 'Tempestade', true, 'Santuário da Chama Primordial');
  assert.equal(dungeonOverlay.rainIntensity, 0);
  assert.ok(dungeonOverlay.alpha > 0.2);
});

test('getRegionWeatherIntensity and computeWeatherParticleConfig scale weather intensity per map region', () => {
  const dayRain = computeWeatherParticleConfig(0.5, 'Chuva', false, 'Floresta de Eldoria');
  const nightRain = computeWeatherParticleConfig(0.0, 'Chuva', false, 'Floresta de Eldoria');
  assert.ok(nightRain.dayNightFactor > dayRain.dayNightFactor);
  assert.ok(nightRain.rain.nearCount > dayRain.rain.nearCount);
  assert.ok(nightRain.fog.alpha >= dayRain.fog.alpha);

  const glacialSnow = computeWeatherParticleConfig(0.5, 'Neve', false, 'Picos Glaciais');
  assert.ok(glacialSnow.snow.nearCount > 20);
  assert.equal(glacialSnow.rain.nearCount, 0);

  // Light snow falls in Picos Glaciais even when weather is Limpo
  const glacialAmbientSnow = computeWeatherParticleConfig(0.5, 'Limpo', false, 'Picos Glaciais');
  assert.ok(glacialAmbientSnow.snow.nearCount > 0);

  // Coastal & Dark Forest regions intensify rain/fog compared to arid Deserto de Solara
  const coastIntensity = getRegionWeatherIntensity('Costa Esmeralda', 'Chuva');
  const desertIntensity = getRegionWeatherIntensity('Deserto de Solara', 'Chuva');
  assert.ok(coastIntensity.rainMult > desertIntensity.rainMult);

  const coastRain = computeWeatherParticleConfig(0.5, 'Chuva', false, 'Costa Esmeralda');
  const desertRain = computeWeatherParticleConfig(0.5, 'Chuva', false, 'Deserto de Solara');
  assert.ok(coastRain.rain.nearCount > desertRain.rain.nearCount);

  const dungeon = computeWeatherParticleConfig(0.0, 'Tempestade', true, 'Taverna de Valdora');
  assert.equal(dungeon.rain.nearCount, 0);
  assert.equal(dungeon.snow.nearCount, 0);
  assert.ok(dungeon.fog.layerCount > 0);
});

test('pickNextWeather chooses a distinct weather state and valid duration', () => {
  const next = pickNextWeather('Limpo', 'Floresta de Eldoria', 0.6);
  assert.notEqual(next.weather, 'Limpo');
  assert.ok(next.durationSeconds >= 20 && next.durationSeconds <= 36);
});

test('parseAtmosphereQueryParams parses optional time and weather overrides cleanly', () => {
  const parsed = parseAtmosphereQueryParams('?autostart=1&time=night&weather=rain');
  assert.equal(getTimePhase(parsed.cycleProgress!), 'Noite');
  assert.equal(parsed.weather, 'Chuva');

  const snowQuery = parseAtmosphereQueryParams('?time=18:30&weather=snow');
  assert.equal(formatGameClock(snowQuery.cycleProgress!), '18:30');
  assert.equal(getTimePhase(snowQuery.cycleProgress!), 'Entardecer');
  assert.equal(snowQuery.weather, 'Neve');
});

test('Blood Moon activates every 10th night and increments dayCount on midnight wrap', () => {
  assert.equal(isBloodMoonActive(1, 'Noite'), false);
  assert.equal(isBloodMoonActive(9, 'Noite'), false);
  assert.equal(isBloodMoonActive(10, 'Dia'), false);
  assert.equal(isBloodMoonActive(10, 'Noite'), true);
  assert.equal(isBloodMoonActive(20, 'Noite'), true);

  const rolled = advanceAtmosphereCycle(0.95, 9, 0.1);
  assert.equal(rolled.wrappedDay, true);
  assert.equal(rolled.dayCount, 10);
  assert.equal(getTimePhase(rolled.cycleProgress), 'Noite');
  assert.equal(isBloodMoonActive(rolled.dayCount, getTimePhase(rolled.cycleProgress)), true);

  const bloodOverlay = computeAtmosphereOverlay(0.95, 'Limpo', false, 'Floresta de Eldoria', true);
  const normalNightOverlay = computeAtmosphereOverlay(0.95, 'Limpo', false, 'Floresta de Eldoria', false);
  assert.ok(bloodOverlay.alpha >= normalNightOverlay.alpha);
  assert.ok((bloodOverlay.color >> 16) > (normalNightOverlay.color >> 16), 'Blood moon overlay must shift crimson');

  const bloodParam = parseAtmosphereQueryParams('?autostart=1&bloodmoon=1');
  assert.equal(bloodParam.dayCount, 10);
  assert.equal(getTimePhase(bloodParam.cycleProgress!), 'Noite');
});

