import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialPlayerProgress } from '../../data/progression';
import { ARMOR_CATALOG, WEAPON_CATALOG } from '../../data/items';
import {
  applyAnimePixelOutlineToBuffer,
  DEOOR_ANIM_SPECS,
  DEOOR_COLS,
  DEOOR_ROWS,
  getDeoorAppearanceFromProgress,
  getDeoorAppearanceKey,
  getDeoorFrameIndex,
} from './DeoorSpriteBuilder';

test('getDeoorAppearanceFromProgress reflects weapon, transmog, armor, Stand and Fruit changes', () => {
  const prog = createInitialPlayerProgress();

  // Default appearance: Espadas Duplas, Leve, no Stand, no Fruit
  const baseCfg = getDeoorAppearanceFromProgress(prog, false);
  assert.equal(baseCfg.weaponCategory, 'Espadas Duplas');
  assert.equal(baseCfg.armorType, 'Leve');
  assert.equal(baseCfg.standColor, null);
  assert.equal(baseCfg.fruitColor, null);

  // Equip Greatsword + Heavy Armor + Unlocked Stand & Fruit
  const greatsword = WEAPON_CATALOG.find((w) => w.id === 'wpn_greatsword_tita')!;
  const heavyArmor = ARMOR_CATALOG.find((a) => a.id === 'arm_peitoral_valdora')!;
  prog.weaponsOwned.push({ ...greatsword });
  prog.equippedWeaponId = greatsword.id;
  prog.armorsOwned.push({ ...heavyArmor });
  prog.equippedArmor.peitoral = heavyArmor.id;
  prog.stands[0].unlocked = true;
  prog.activeStandId = prog.stands[0].id;
  prog.fruits[0].unlocked = true;
  prog.activeFruitId = prog.fruits[0].id;

  const armoredCfg = getDeoorAppearanceFromProgress(prog, true);
  assert.equal(armoredCfg.weaponCategory, 'Espadão');
  assert.equal(armoredCfg.armorType, 'Pesada');
  assert.equal(armoredCfg.standColor, prog.stands[0].color);
  assert.equal(armoredCfg.fruitColor, prog.fruits[0].color);
  assert.notEqual(getDeoorAppearanceKey(baseCfg), getDeoorAppearanceKey(armoredCfg));

  // Transmog overrides weapon silhouette
  prog.transmogCategory = 'Katana';
  const transmogCfg = getDeoorAppearanceFromProgress(prog, false);
  assert.equal(transmogCfg.weaponCategory, 'Katana');
  assert.equal(transmogCfg.standColor, null);
});

test('DEOOR_ANIM_SPECS covers 41 columns cleanly with fluid multi-frame animations', () => {
  const covered = new Set<number>();
  for (const spec of Object.values(DEOOR_ANIM_SPECS)) {
    assert.ok(spec.startCol >= 0 && spec.endCol < DEOOR_COLS);
    assert.ok(spec.endCol >= spec.startCol);
    assert.ok(spec.frameRate > 0);
    for (let c = spec.startCol; c <= spec.endCol; c++) {
      assert.equal(covered.has(c), false, `Column ${c} duplicated across animations`);
      covered.add(c);
    }
  }
  assert.equal(covered.size, DEOOR_COLS);

  // Multi-frame fluidity checks for idle, walk, run, attacks, and magic cast
  assert.ok(DEOOR_ANIM_SPECS.idle.endCol - DEOOR_ANIM_SPECS.idle.startCol + 1 >= 4);
  assert.ok(DEOOR_ANIM_SPECS.walk.endCol - DEOOR_ANIM_SPECS.walk.startCol + 1 >= 6);
  assert.ok(DEOOR_ANIM_SPECS.run.endCol - DEOOR_ANIM_SPECS.run.startCol + 1 >= 6);
  assert.ok(DEOOR_ANIM_SPECS.atk1.endCol - DEOOR_ANIM_SPECS.atk1.startCol + 1 >= 4);
  assert.ok(DEOOR_ANIM_SPECS.atk2.endCol - DEOOR_ANIM_SPECS.atk2.startCol + 1 >= 4);
  assert.ok(DEOOR_ANIM_SPECS.atk3.endCol - DEOOR_ANIM_SPECS.atk3.startCol + 1 >= 4);
  assert.ok(DEOOR_ANIM_SPECS.cast.endCol - DEOOR_ANIM_SPECS.cast.startCol + 1 >= 4);

  // Frame index bounds helper
  assert.equal(getDeoorFrameIndex(0, 0), 0);
  assert.equal(getDeoorFrameIndex(DEOOR_ROWS - 1, DEOOR_COLS - 1), DEOOR_ROWS * DEOOR_COLS - 1);
});

test('applyAnimePixelOutlineToBuffer paints crisp 1px outer borders and rim-light without touching far empty pixels', () => {
  const w = 7;
  const h = 7;
  const data = new Uint8ClampedArray(w * h * 4);
  // Paint a 3x3 opaque block at center (2..4, 2..4)
  for (let y = 2; y <= 4; y++) {
    for (let x = 2; x <= 4; x++) {
      const p = (y * w + x) * 4;
      data[p] = 100;
      data[p + 1] = 120;
      data[p + 2] = 180;
      data[p + 3] = 255;
    }
  }

  applyAnimePixelOutlineToBuffer(data, w, h, 11, 14, 28);

  // Cardinal border pixel (3, 1) must now be solid outline ink
  const topBorder = (1 * w + 3) * 4;
  assert.equal(data[topBorder], 11);
  assert.equal(data[topBorder + 1], 14);
  assert.equal(data[topBorder + 2], 28);
  assert.ok(data[topBorder + 3] >= 240);

  // Diagonal corner pixel (1, 1) gets softer AA ink
  const diagBorder = (1 * w + 1) * 4;
  assert.equal(data[diagBorder], 11);
  assert.ok(data[diagBorder + 3] > 100 && data[diagBorder + 3] < 240);

  // Top-left exposed interior pixel (2, 2) gets rim-light brightening
  const rimPixel = (2 * w + 2) * 4;
  assert.ok(data[rimPixel] > 100 && data[rimPixel + 1] > 120);

  // Far corner (0, 0) must stay transparent
  assert.equal(data[3], 0);
});
