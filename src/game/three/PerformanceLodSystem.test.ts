import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveEntityLodTier,
  resolveGraphicsQualityProfile,
  shouldLodAnimateFull,
  shouldLodCastShadow,
} from './PerformanceLodSystem';

test('resolveGraphicsQualityProfile scales shadows, N8AO, bloom, and DPR cleanly across presets', () => {
  const low = resolveGraphicsQualityProfile('low', 2, false);
  assert.equal(low.shadowsEnabled, false);
  assert.equal(low.postProcessingEnabled, false);
  assert.equal(low.n8aoEnabled, false);
  assert.equal(low.floraRatio, 0);

  const med = resolveGraphicsQualityProfile('medium', 2, false);
  assert.equal(med.shadowsEnabled, true);
  assert.equal(med.shadowMapSize, 1024);
  assert.equal(med.bloomEnabled, true);
  assert.equal(med.n8aoEnabled, false);

  const high = resolveGraphicsQualityProfile('high', 3, false);
  assert.equal(high.shadowsEnabled, true);
  assert.equal(high.shadowMapSize, 2048);
  assert.equal(high.n8aoEnabled, true);
  assert.equal(high.smaaEnabled, true);
  assert.equal(high.dprCap, 2);

  const sw = resolveGraphicsQualityProfile('high', 2, true);
  assert.equal(sw.postProcessingEnabled, false);
  assert.equal(sw.shadowsEnabled, false);
  assert.equal(sw.skyDomeEnabled, true);
});

test('resolveEntityLodTier and animation/shadow gates classify actor distances accurately', () => {
  assert.equal(resolveEntityLodTier(10 * 10), 'near');
  assert.equal(resolveEntityLodTier(20 * 20), 'mid');
  assert.equal(resolveEntityLodTier(35 * 35), 'far');
  assert.equal(resolveEntityLodTier(60 * 60), 'culled');

  assert.equal(shouldLodCastShadow('near'), true);
  assert.equal(shouldLodCastShadow('mid'), false);
  assert.equal(shouldLodCastShadow('far'), false);

  assert.equal(shouldLodAnimateFull('near', 1), true);
  assert.equal(shouldLodAnimateFull('mid', 1), true);
  assert.equal(shouldLodAnimateFull('far', 2), true);
  assert.equal(shouldLodAnimateFull('far', 3), false);
  assert.equal(shouldLodAnimateFull('culled', 2), false);
});
