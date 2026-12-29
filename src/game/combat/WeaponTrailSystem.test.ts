import test from 'node:test';
import assert from 'node:assert/strict';
import { WEAPON_CATEGORIES } from '../../data/items';
import {
  computeArcSmearPolygon,
  computeBowReleaseWake,
  computeSpearThrustGeometry,
  computeStaffArcaneRibbon,
  getWeaponTrailProfile,
} from './WeaponTrailSystem';

test('Every weapon category has a distinct visual trail style and silhouette emphasis profile', () => {
  const seenStyles = new Set<string>();
  for (const cat of WEAPON_CATEGORIES) {
    const profile = getWeaponTrailProfile(cat);
    assert.equal(profile.category, cat);
    assert.equal(profile.emphasizesSilhouette, true);
    assert.ok(profile.durationSec > 0 && profile.streakCount >= 4);
    assert.ok(!seenStyles.has(profile.style), `Duplicate trail style for ${cat}: ${profile.style}`);
    seenStyles.add(profile.style);
  }
  assert.equal(seenStyles.size, WEAPON_CATEGORIES.length);

  // Verify specific category speed/silhouette contrasts
  const katana = getWeaponTrailProfile('Katana');
  const greatsword = getWeaponTrailProfile('Espadão');
  const staff = getWeaponTrailProfile('Cajado Arcano');
  const spear = getWeaponTrailProfile('Lança');
  const bow = getWeaponTrailProfile('Arco');

  assert.equal(katana.style, 'razor_iaido');
  assert.equal(greatsword.style, 'titan_cleave');
  assert.equal(staff.style, 'arcane_ribbon');
  assert.equal(spear.style, 'dragon_thrust');
  assert.equal(bow.style, 'wind_arrow_wake');

  // Katana arc is razor-thin & faster than broad Greatsword cleave
  const katanaThickness = katana.outerRadiusRatio - katana.innerRadiusRatio;
  const gsThickness = greatsword.outerRadiusRatio - greatsword.innerRadiusRatio;
  assert.ok(katanaThickness < gsThickness);
  assert.ok(katana.durationSec < greatsword.durationSec);
  assert.equal(bow.projectileRibbon, true);
  assert.equal(staff.projectileRibbon, true);
});

test('computeArcSmearPolygon generates valid tapered crescent polygons across sweep progress', () => {
  const early = computeArcSmearPolygon(100, 100, 0, 70, 2.35, 0.84, 1.08, 0.2, false, 12);
  const mid = computeArcSmearPolygon(100, 100, 0, 70, 2.35, 0.84, 1.08, 0.5, false, 12);
  const flipped = computeArcSmearPolygon(100, 100, 0, 70, 2.35, 0.84, 1.08, 0.5, true, 12);

  assert.equal(early.length, 26); // 13 outer + 13 inner
  assert.equal(mid.length, 26);
  assert.equal(flipped.length, 26);
  for (const pt of mid) {
    assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y));
  }
  // Flipping reverses y side at mid sweep
  assert.notEqual(Math.round(mid[0].y), Math.round(flipped[0].y));
});

test('computeSpearThrustGeometry produces piercing spearhead cone and slipstream chevrons', () => {
  const start = computeSpearThrustGeometry(0, 0, 0, 80, 0.05, 3);
  const peak = computeSpearThrustGeometry(0, 0, 0, 80, 0.75, 3);

  assert.equal(peak.cone.length, 4);
  assert.equal(peak.chevrons.length, 3);
  assert.ok(peak.tip.x > start.tip.x, 'Spear tip must thrust forward along aim angle');
  for (const ch of peak.chevrons) {
    assert.ok(ch[1].x > ch[0].x && ch[1].x > ch[2].x, 'Chevron vertex must point forward');
  }
});

test('computeStaffArcaneRibbon produces intertwined dual helix strands expanding forward', () => {
  const { strandA, strandB } = computeStaffArcaneRibbon(50, 50, Math.PI / 2, 72, 0.55, 10);
  assert.equal(strandA.length, 11);
  assert.equal(strandB.length, 11);
  // Dual helix strands mirror symmetrically around the cast axis
  assert.equal(Math.round((strandA[3].x - 50) + (strandB[3].x - 50)), 0);
});

test('computeBowReleaseWake scales spread lines across combo steps and oscillates bowstring', () => {
  const step0 = computeBowReleaseWake(0, 0, 0, 80, 0.35, 0);
  const step1 = computeBowReleaseWake(0, 0, 0, 80, 0.35, 1);
  const step2 = computeBowReleaseWake(0, 0, 0, 80, 0.35, 2);

  assert.equal(step0.bowStringCurve.length, 3);
  assert.equal(step0.windShearLines.length, 2);
  assert.equal(step1.windShearLines.length, 4);
  assert.equal(step2.windShearLines.length, 6);
});
