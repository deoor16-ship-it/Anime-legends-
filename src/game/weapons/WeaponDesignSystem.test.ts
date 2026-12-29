import test from 'node:test';
import assert from 'node:assert/strict';
import { WEAPON_CATALOG, WEAPON_CATEGORIES, pickRandomDropRarity, rollWeaponVariant } from '../../data/items';
import { getWeaponDesignSpec, resolveWeaponHandKinematics } from './WeaponDesignSystem';

test('Every weapon in WEAPON_CATALOG has a unique sound signature, special colors, and all 10 categories have unique silhouettes and behaviors', () => {
  const weaponIds = new Set<string>();
  const soundSignatures = new Set<string>();
  const startFreqs = new Set<number>();
  const silhouettes = new Set<string>();
  const stances = new Set<string>();
  const attackMotions = new Set<string>();

  for (const weapon of WEAPON_CATALOG) {
    const spec = getWeaponDesignSpec(weapon.id, weapon.category);
    assert.equal(spec.id, weapon.id);
    assert.equal(spec.category, weapon.category);

    assert.ok(!weaponIds.has(spec.id), `Duplicate weapon id ${weapon.id}`);
    weaponIds.add(spec.id);

    assert.ok(!soundSignatures.has(spec.sound.signature), `Duplicate sound signature for ${weapon.id}`);
    soundSignatures.add(spec.sound.signature);

    assert.ok(!startFreqs.has(spec.sound.attackFreqStart), `Duplicate attack frequency for ${weapon.id}`);
    startFreqs.add(spec.sound.attackFreqStart);

    assert.ok(spec.behavior.specialPrimaryHex.startsWith('#'), `Missing specialPrimaryHex for ${weapon.id}`);
    assert.ok(spec.behavior.specialSecondaryHex.startsWith('#'), `Missing specialSecondaryHex for ${weapon.id}`);
    assert.ok(spec.behavior.trailWidth > 0 && spec.behavior.arcSpreadRad > 0);
    assert.equal(spec.behavior.comboStepLunges.length, 3);
    assert.equal(spec.behavior.comboStepStyles.length, 3);
    assert.ok(spec.sound.specialChords.length >= 4, `Special chords missing for ${weapon.id}`);

    silhouettes.add(spec.design.silhouette);
    stances.add(spec.behavior.holdStance);
    attackMotions.add(spec.behavior.attackMotion);
  }

  assert.equal(weaponIds.size, WEAPON_CATALOG.length);
  assert.equal(soundSignatures.size, WEAPON_CATALOG.length);
  assert.equal(silhouettes.size, WEAPON_CATEGORIES.length);
  assert.equal(stances.size, WEAPON_CATEGORIES.length);
  assert.equal(attackMotions.size, WEAPON_CATEGORIES.length);

  // Heavy greatsword vs agile katana & ranged bow/staff tempo checks
  const greatsword = getWeaponDesignSpec('wpn_greatsword_tita', 'Espadão');
  const katana = getWeaponDesignSpec('wpn_katana_prata', 'Katana');
  const bow = getWeaponDesignSpec('wpn_bow_vento', 'Arco');
  assert.ok(greatsword.behavior.walkMoveMult < katana.behavior.walkMoveMult);
  assert.ok(greatsword.behavior.animTimeScale < katana.behavior.animTimeScale);
  assert.ok(bow.behavior.recoilPx > 0);
  assert.deepEqual(bow.behavior.comboStepLunges, [0, 0, 0]);
});

test('getWeaponDesignSpec falls back cleanly by WeaponCategory when weaponId is unknown', () => {
  const katanaFallback = getWeaponDesignSpec('unknown_id', 'Katana');
  assert.equal(katanaFallback.design.silhouette, 'katana_curve');
  assert.equal(katanaFallback.sound.signature, 'katana_iaido_shing');

  const bowFallback = getWeaponDesignSpec(undefined, 'Arco');
  assert.equal(bowFallback.design.silhouette, 'recurve_bow');
  assert.equal(bowFallback.sound.signature, 'wind_bow_twang');
});

test('resolveWeaponHandKinematics produces distinct stances, floating blades, forward shield, and combo motions per weapon category', () => {
  const idleSignatures = new Set<string>();
  const atk2Signatures = new Set<string>();

  for (const cat of WEAPON_CATEGORIES) {
    const weapon = WEAPON_CATALOG.find((w) => w.category === cat)!;
    const idlePose = resolveWeaponHandKinematics({
      weaponId: weapon.id,
      category: weapon.category,
      state: 'idle',
      phase: 1,
      stride: 0,
      facingUp: false,
      facingLeft: false,
      isSide: false,
      hSign: 0,
      tx: 64,
      cy: 72,
    });
    const atk2Pose = resolveWeaponHandKinematics({
      weaponId: weapon.id,
      category: weapon.category,
      state: 'atk2',
      phase: 1,
      stride: 0,
      facingUp: false,
      facingLeft: false,
      isSide: true,
      hSign: 1,
      tx: 64,
      cy: 72,
    });

    const sigIdle = `${idlePose.handRX.toFixed(1)},${idlePose.weaponRY.toFixed(1)},${idlePose.rightAngle.toFixed(2)},${idlePose.leftAngle.toFixed(2)}`;
    const sigAtk2 = `${atk2Pose.handLX.toFixed(1)},${atk2Pose.weaponRX.toFixed(1)},${atk2Pose.rightAngle.toFixed(2)},${atk2Pose.leftAngle.toFixed(2)}`;
    assert.ok(!idleSignatures.has(sigIdle), `Idle hand pose collided for ${weapon.category}: ${sigIdle}`);
    assert.ok(!atk2Signatures.has(sigAtk2), `Atk2 side pose collided for ${weapon.category}: ${sigAtk2}`);
    idleSignatures.add(sigIdle);
    atk2Signatures.add(sigAtk2);
  }

  // Specific weapon mechanics verification
  const shieldSide = resolveWeaponHandKinematics({
    weaponId: 'wpn_shield_valdora',
    category: 'Espada e Escudo',
    state: 'run',
    phase: 2,
    stride: 5,
    facingUp: false,
    facingLeft: false,
    isSide: true,
    hSign: 1,
    tx: 64,
    cy: 72,
  });
  assert.equal(shieldSide.shieldInFront, true);
  assert.ok(shieldSide.handLX > 64, 'Shield must guard in front of hero torso when facing right');

  const spearAtk = resolveWeaponHandKinematics({
    weaponId: 'wpn_spear_dragao',
    category: 'Lança',
    state: 'atk1',
    phase: 1,
    stride: 0,
    facingUp: false,
    facingLeft: false,
    isSide: true,
    hSign: 1,
    tx: 64,
    cy: 72,
  });
  assert.equal(spearAtk.isTwoHandedGrip, true);

  const spiritIdle = resolveWeaponHandKinematics({
    weaponId: 'wpn_spirit_dual',
    category: 'Armas Espirituais',
    state: 'idle',
    phase: 1,
    stride: 0,
    facingUp: false,
    facingLeft: false,
    isSide: false,
    hSign: 0,
    tx: 64,
    cy: 72,
  });
  assert.ok(Math.hypot(spiritIdle.weaponRX - spiritIdle.handRX, spiritIdle.weaponRY - spiritIdle.handRY) > 6);

  const bowDraw = resolveWeaponHandKinematics({
    weaponId: 'wpn_bow_vento',
    category: 'Arco',
    state: 'atk1',
    phase: 0,
    stride: 0,
    facingUp: false,
    facingLeft: false,
    isSide: true,
    hSign: 1,
    tx: 64,
    cy: 72,
  });
  assert.equal(bowDraw.leftSlashBoost, true, 'Bow draw phase 0 must flex bowstring');

  // Verify down-facing idle stances keep Lança, Katana, and Arco cleanly inside 128x128 frame
  const spearIdleDown = resolveWeaponHandKinematics({
    weaponId: 'wpn_spear_dragao',
    category: 'Lança',
    state: 'idle',
    phase: 0,
    stride: 0,
    facingUp: false,
    facingLeft: false,
    isSide: false,
    hSign: 0,
    tx: 64,
    cy: 72,
  });
  assert.ok(spearIdleDown.weaponRX >= 64 && spearIdleDown.weaponRX <= 80);
  // 49px spear tip projection at rightAngle must remain < 126px inside 128px canvas
  const spearTipX = spearIdleDown.weaponRX + Math.cos(spearIdleDown.rightAngle) * 49;
  assert.ok(spearTipX < 126, `Spear tip X (${spearTipX.toFixed(1)}) exceeded 128px frame`);

  const bowIdleDown = resolveWeaponHandKinematics({
    weaponId: 'wpn_bow_vento',
    category: 'Arco',
    state: 'idle',
    phase: 0,
    stride: 0,
    facingUp: false,
    facingLeft: false,
    isSide: false,
    hSign: 0,
    tx: 64,
    cy: 72,
  });
  assert.ok(bowIdleDown.weaponLX < 54 && bowIdleDown.weaponRX > 74);
});

test('All 10 weapon categories have at least 3 distinct weapons and rollWeaponVariant scales rarities cleanly', () => {
  for (const cat of WEAPON_CATEGORIES) {
    const inCat = WEAPON_CATALOG.filter((w) => w.category === cat);
    assert.ok(inCat.length >= 3, `Expected at least 3 weapons in category ${cat}, found ${inCat.length}`);
  }

  const base = WEAPON_CATALOG.find((w) => w.id === 'wpn_katana_prata')!;
  const commonVar = rollWeaponVariant(base, 'Comum', 'test1');
  const ancestralVar = rollWeaponVariant(base, 'Ancestral', 'test2');
  assert.equal(commonVar.baseWeaponId, 'wpn_katana_prata');
  assert.equal(ancestralVar.baseWeaponId, 'wpn_katana_prata');
  assert.ok(ancestralVar.baseDamage > base.baseDamage);
  assert.ok(base.baseDamage > commonVar.baseDamage);
  assert.equal(getWeaponDesignSpec(ancestralVar.id, ancestralVar.category).id, 'wpn_katana_prata');

  const bloodBossRarity = pickRandomDropRarity({ isBoss: true, isBloodMoon: true, rng: 0.1 });
  assert.equal(bloodBossRarity, 'Ancestral');
  const normalCommonRarity = pickRandomDropRarity({ isBoss: false, isBloodMoon: false, rng: 0.9 });
  assert.equal(normalCommonRarity, 'Comum');
});

