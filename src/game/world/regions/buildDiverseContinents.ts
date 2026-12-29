import { WorldBuildHelper } from './types';

/**
 * Expands Eldoria across the 720x540 world (outer East & South continents) with
 * 7 brand-new diverse biomes:
 *  - Bosque de Bambu e Sakura (tx 504..615, ty 1..180)
 *  - Cânion Escarlate de Âmbar (tx 616..718, ty 1..220)
 *  - Gruta dos Cogumelos Luminescentes (tx 504..615, ty 181..376)
 *  - Arquipélago Coralino (tx 616..718, ty 221..538)
 *  - Pântano Místico dos Lótus (tx 1..260, ty 377..538)
 *  - Planície de Lavanda Estelar (tx 261..503, ty 377..538)
 *  - Oásis do Sol Dourado (tx 504..615, ty 377..538)
 */
export function buildDiverseContinents(h: WorldBuildHelper): void {
  // =========================================================================
  // 1. BOSQUE DE BAMBU E SAKURA (Leste Norte: tx 504..615, ty 1..180)
  // =========================================================================
  h.paintRect(504, 1, 112, 90, 'bamboo', false);
  h.paintRect(504, 91, 112, 90, 'sakura_grass', false);
  h.paintRect(504, 1, 112, 4, 'cliff', true);

  // Winding Jade & Blossom River + Scenic Bridges
  h.paintRect(546, 8, 6, 168, 'water', true);
  h.paintEllipse(549, 58, 12, 8, 'water', true);
  h.paintEllipse(549, 138, 14, 9, 'water', true);

  // Open gate passes through Cidadela Glacial & Observatório Astral East cliff (tx=499..502)
  h.paintRect(474, 56, 128, 6, 'path', false);
  h.paintRect(474, 142, 128, 6, 'path', false);
  h.paintRect(524, 14, 5, 174, 'path', false);
  h.paintRect(576, 14, 5, 174, 'path', false);

  h.paintRect(543, 56, 12, 6, 'bridge', false);
  h.paintRect(543, 142, 12, 6, 'bridge', false);
  h.paintRect(543, 98, 12, 5, 'bridge', false);
  h.paintRect(524, 98, 56, 5, 'path', false);

  // Bamboo Temple Pagoda Plaza & Dungeon Portal
  h.paintRect(566, 44, 22, 14, 'cobble', false);
  h.addProp({ id: 'bamboo_pagoda', kind: 'pagoda', tx: 572, ty: 47, solid: true });
  h.markSolidRect(571, 46, 3, 2, true);
  h.addProp({ id: 'bamboo_portal', kind: 'portal_dungeon', tx: 582, ty: 47, solid: true });
  h.animatedSpots.push({ id: 'bamboo_portal_glow', kind: 'crystal_glow', tx: 582, ty: 47 });
  h.interactables.push({
    id: 'door_bamboo_temple',
    kind: 'dungeon_door',
    tx: 582,
    ty: 49,
    label: 'Entrar no Templo Pagode de Bambu',
    interiorKind: 'bamboo_temple',
  });

  // Secondary Sakura Pagoda Sanctuary in southern sakura hills
  h.paintRect(568, 124, 18, 14, 'cobble', false);
  h.addProp({ id: 'sakura_pagoda', kind: 'pagoda', tx: 577, ty: 129, solid: true });
  h.markSolidRect(576, 128, 3, 2, true);
  h.animatedSpots.push({ id: 'sakura_shrine_fire', kind: 'campfire', tx: 572, ty: 134 });

  // Bamboo Stalks & Sakura Trees (lush layered groves across the entire biome, avoiding roads/water/plazas)
  const reservedSpots: Array<[number, number, number]> = [
    [556, 78, 4],
    [598, 58, 3],
    [534, 132, 3],
    [518, 44, 3],
    [560, 38, 3],
    [592, 70, 4],
    [518, 134, 3],
    [592, 152, 4],
  ];
  const isClearOfPlaza = (tx: number, ty: number) =>
    !(tx >= 563 && tx <= 591 && ty >= 42 && ty <= 60) &&
    !(tx >= 565 && tx <= 589 && ty >= 122 && ty <= 140) &&
    reservedSpots.every(([sx, sy, r]) => Math.abs(tx - sx) > r || Math.abs(ty - sy) > r);

  for (let ty = 12; ty <= 86; ty += 7) {
    for (let tx = 510; tx <= 608; tx += 8) {
      const hVal = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
      const ox = tx + ((hVal % 5) - 2);
      const oy = ty + (((hVal >> 3) % 5) - 2);
      if (ox < 507 || ox > 612 || oy < 8 || oy > 87) continue;
      if (!isClearOfPlaza(ox, oy) || h.isRoadOrWater(ox, oy)) continue;
      if (hVal % 4 === 0) {
        h.addProp({ id: `bam_bush_${ox}_${oy}`, kind: 'bush', tx: ox, ty: oy, solid: false, sway: true });
      } else if (hVal % 7 === 0) {
        h.addProp({ id: `bam_rock_${ox}_${oy}`, kind: 'rock', tx: ox, ty: oy, solid: true });
      } else {
        h.addProp({ id: `bam_stk_${ox}_${oy}`, kind: 'bamboo_stalk', tx: ox, ty: oy, solid: true, sway: true });
      }
    }
  }
  for (let ty = 96; ty <= 172; ty += 8) {
    for (let tx = 510; tx <= 608; tx += 9) {
      const hVal = ((tx * 19349663) ^ (ty * 83492791)) >>> 0;
      const ox = tx + ((hVal % 5) - 2);
      const oy = ty + (((hVal >> 3) % 5) - 2);
      if (ox < 507 || ox > 612 || oy < 93 || oy > 176) continue;
      if (!isClearOfPlaza(ox, oy) || h.isRoadOrWater(ox, oy)) continue;
      if (hVal % 4 === 0) {
        h.addProp({ id: `sak_bush_${ox}_${oy}`, kind: 'bush', tx: ox, ty: oy, solid: false, sway: true });
      } else if (hVal % 6 === 0) {
        h.addProp({ id: `sak_rock_${ox}_${oy}`, kind: 'rock', tx: ox, ty: oy, solid: true });
      } else {
        h.addProp({ id: `sak_grove_${ox}_${oy}`, kind: 'tree_sakura', tx: ox, ty: oy, solid: true, sway: true });
      }
    }
  }
  // Scenic Bamboo & Sakura riverbank accents framing the spawn bridge vista at (556, 78)
  for (const [tx, ty, kind] of [
    [558, 72, 'bamboo_stalk'], [561, 75, 'bamboo_stalk'], [559, 82, 'bamboo_stalk'],
    [563, 79, 'tree_sakura'], [540, 74, 'bamboo_stalk'], [538, 82, 'tree_sakura'],
    [562, 68, 'bush'], [554, 84, 'bush'], [561, 84, 'rock'],
  ] as Array<[number, number, 'bamboo_stalk' | 'tree_sakura' | 'bush' | 'rock']>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({
        id: `bam_vista_${tx}_${ty}`,
        kind,
        tx,
        ty,
        solid: kind !== 'bush',
        sway: kind !== 'rock',
      });
    }
  }
  for (const [tx, ty] of [
    [541, 54], [557, 54], [541, 140], [557, 140], [568, 52], [585, 52], [556, 75], [542, 95],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `bam_lan_${tx}_${ty}`, kind: 'lantern', tx, ty, solid: true, lightRadius: 1 });
    }
  }

  h.interactables.push(
    {
      id: 'chest_bamboo_katana',
      kind: 'chest',
      tx: 598,
      ty: 58,
      label: 'Relicário da Katana Sakura',
      rewardCoins: 460,
      rewardItem: 'wpn_katana_sakura',
    },
    {
      id: 'chest_sakura_bow',
      kind: 'chest',
      tx: 534,
      ty: 132,
      label: 'Cofre do Arco de Jade',
      rewardCoins: 440,
      rewardItem: 'wpn_bow_jade',
    }
  );

  h.ambientActors.push(
    { id: 'bam_monk_1', kind: 'villager_a', tx: 576, ty: 52, patrolRadiusPx: 55 },
    { id: 'sak_vill_1', kind: 'villager_b', tx: 575, ty: 136, patrolRadiusPx: 55 }
  );

  h.enemies.push(
    { id: 'bam_w1', kind: 'wolf', tx: 518, ty: 44 },
    { id: 'bam_ga1', kind: 'goblin_archer', tx: 560, ty: 38 },
    { id: 'bam_rg1', kind: 'ruin_guardian', tx: 592, ty: 70 },
    { id: 'sak_g1', kind: 'goblin', tx: 518, ty: 134 },
    { id: 'sak_vg1', kind: 'void_guardian', tx: 592, ty: 152 }
  );

  // =========================================================================
  // 2. CÂNION ESCARLATE DE ÂMBAR (Extremo Nordeste: tx 616..718, ty 1..220)
  // =========================================================================
  h.paintRect(616, 1, 103, 220, 'canyon', false);
  h.paintRect(616, 1, 103, 4, 'cliff', true);
  h.paintRect(715, 1, 4, 220, 'cliff', true);

  // Dramatic terraced cliff ridges inside canyon with clear open valleys & passes
  h.paintRect(644, 22, 34, 6, 'cliff', true);
  h.paintRect(646, 118, 34, 6, 'cliff', true);
  h.paintRect(646, 174, 34, 6, 'cliff', true);

  // Canyon avenues connecting West into Bamboo/Sakura & Mushroom Grotto, South into Coral Archipelago
  h.paintRect(600, 56, 94, 6, 'path', false);
  h.paintRect(600, 142, 94, 6, 'path', false);
  h.paintRect(630, 34, 5, 198, 'path', false);
  h.paintRect(688, 34, 5, 198, 'path', false);
  h.paintRect(630, 94, 63, 5, 'path', false);
  h.paintRect(630, 194, 63, 5, 'path', false);

  // Desert Canyon Camp & Ancient Ruin Arch
  h.paintRect(654, 82, 16, 12, 'sand', false);
  h.addProp({ id: 'can_arch', kind: 'ruin_arch', tx: 662, ty: 86, solid: true });
  h.markSolidRect(661, 85, 3, 2, true);
  h.addProp({ id: 'can_tent_1', kind: 'tent_desert', tx: 650, ty: 88, solid: true });
  h.animatedSpots.push({ id: 'can_camp_fire', kind: 'campfire', tx: 655, ty: 91 });

  for (const [tx, ty] of [
    [624, 42], [674, 44], [698, 68], [622, 108], [676, 106], [702, 134], [624, 162], [698, 184],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `can_amber_${tx}_${ty}`, kind: 'crystal_amber', tx, ty, solid: true });
      h.animatedSpots.push({ id: `can_aglow_${tx}_${ty}`, kind: 'crystal_glow', tx, ty });
    }
  }
  for (const [tx, ty] of [
    [640, 70], [680, 74], [642, 132], [682, 158], [662, 206],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `can_cac_${tx}_${ty}`, kind: 'cactus', tx, ty, solid: true });
    }
  }
  for (const [tx, ty] of [
    [622, 20], [698, 22], [702, 92], [622, 188],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `can_rock_${tx}_${ty}`, kind: 'rock', tx, ty, solid: true });
    }
  }

  h.interactables.push(
    {
      id: 'chest_canyon_ruby_blade',
      kind: 'chest',
      tx: 698,
      ty: 48,
      label: 'Relicário Rubi do Cânion',
      rewardCoins: 540,
      rewardItem: 'wpn_magic_blade_rubi',
    },
    {
      id: 'chest_canyon_ruby_ring',
      kind: 'chest',
      tx: 662,
      ty: 150,
      label: 'Cofre Solar de Âmbar',
      rewardCoins: 420,
      rewardItem: 'arm_anel_rubi',
    }
  );

  h.enemies.push(
    { id: 'can_ga1', kind: 'goblin_archer', tx: 650, ty: 58 },
    { id: 'can_rg1', kind: 'ruin_guardian', tx: 682, ty: 58 },
    { id: 'can_vg1', kind: 'void_guardian', tx: 662, ty: 140 },
    { id: 'can_rg2', kind: 'ruin_guardian', tx: 688, ty: 164 },
    { id: 'can_vg2', kind: 'void_guardian', tx: 652, ty: 204 }
  );

  // =========================================================================
  // 3. GRUTA DOS COGUMELOS LUMINESCENTES (Leste Sul: tx 504..615, ty 181..376)
  // =========================================================================
  h.paintRect(504, 181, 112, 196, 'mushroom_floor', false);

  // Bioluminescent Underground Lagoons + Bridges
  h.paintEllipse(548, 246, 16, 10, 'water', true);
  h.paintEllipse(564, 318, 18, 10, 'water', true);
  h.paintEllipse(548, 246, 6, 4, 'mushroom_floor', false); // Center glowing spore isle

  // Connect from Cordilheira Celeste (ty=304..310) & Observatório Astral (ty=191..196)
  h.paintRect(474, 191, 128, 5, 'path', false);
  h.paintRect(474, 304, 128, 6, 'path', false);
  h.paintRect(524, 178, 5, 206, 'path', false);
  h.paintRect(576, 178, 5, 206, 'path', false);
  h.paintRect(524, 244, 66, 5, 'path', false);

  h.paintRect(530, 244, 36, 5, 'bridge', false);
  h.paintRect(574, 304, 10, 18, 'bridge', false);
  h.paintRect(544, 316, 40, 5, 'bridge', false);
  h.paintRect(524, 316, 30, 5, 'path', false);

  // Giant Bioluminescent Mushrooms & Violet Crystal Groves
  for (const [tx, ty] of [
    [512, 206], [536, 214], [566, 204], [594, 216], [512, 272], [538, 278],
    [594, 276], [514, 342], [540, 350], [594, 348],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `gmush_${tx}_${ty}`, kind: 'giant_mushroom', tx, ty, solid: true });
      h.animatedSpots.push({ id: `gmush_glow_${tx}_${ty}`, kind: 'crystal_glow', tx, ty });
    }
  }
  for (const [tx, ty] of [
    [518, 224], [568, 224], [588, 256], [518, 294], [588, 332],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `mush_crys_${tx}_${ty}`, kind: 'crystal_violet', tx, ty, solid: true });
    }
  }

  h.addProp({ id: 'mush_camp', kind: 'tent_camp', tx: 562, ty: 274, solid: true });
  h.animatedSpots.push({ id: 'mush_fire', kind: 'campfire', tx: 566, ty: 278 });

  h.interactables.push(
    {
      id: 'chest_mushroom_staff',
      kind: 'chest',
      tx: 548,
      ty: 246,
      label: 'Relicário do Cajado Carmesim',
      rewardCoins: 510,
      rewardItem: 'wpn_staff_carmesim',
    },
    {
      id: 'chest_mushroom_grimoire',
      kind: 'chest',
      tx: 596,
      ty: 294,
      label: 'Tomo da Gruta Luminescente',
      rewardCoins: 560,
      rewardItem: 'wpn_grimorio_abismo',
    }
  );

  h.enemies.push(
    { id: 'mush_sl1', kind: 'slime', tx: 518, ty: 214 },
    { id: 'mush_sl2', kind: 'slime', tx: 590, ty: 230 },
    { id: 'mush_vg1', kind: 'void_guardian', tx: 534, ty: 286 },
    { id: 'mush_rg1', kind: 'ruin_guardian', tx: 590, ty: 290 },
    { id: 'mush_vg2', kind: 'void_guardian', tx: 558, ty: 354 }
  );

  // =========================================================================
  // 4. ARQUIPÉLAGO CORALINO (Extremo Sudeste: tx 616..718, ty 221..538)
  // =========================================================================
  h.paintRect(616, 221, 103, 318, 'water', true);
  h.paintRect(715, 221, 4, 318, 'cliff', true);
  h.paintRect(616, 535, 103, 4, 'cliff', true);

  // Tropical Coral Sand Islands connected by elevated wooden bridges!
  h.paintEllipse(648, 258, 24, 18, 'coral_sand', false);
  h.paintEllipse(688, 306, 20, 18, 'coral_sand', false);
  h.paintEllipse(648, 376, 22, 20, 'coral_sand', false);
  h.paintEllipse(688, 446, 22, 22, 'coral_sand', false);
  h.paintEllipse(646, 502, 20, 16, 'coral_sand', false);

  // Connect West into Gruta dos Cogumelos (ty=244, ty=304) & Oásis do Sol Dourado (ty=440)
  h.paintRect(576, 244, 72, 5, 'path', false);
  h.paintRect(614, 244, 24, 5, 'bridge', false);
  h.paintRect(576, 304, 114, 5, 'path', false);
  h.paintRect(614, 304, 58, 5, 'bridge', false);
  h.paintRect(646, 258, 5, 248, 'bridge', false);
  h.paintRect(686, 306, 5, 142, 'bridge', false);
  h.paintRect(646, 374, 44, 5, 'bridge', false);
  h.paintRect(606, 440, 84, 5, 'bridge', false);

  // Coral Grotto Dungeon Entrance on the Central Coral Island
  h.paintRect(680, 294, 16, 12, 'cobble', false);
  h.addProp({ id: 'coral_arch', kind: 'ruin_arch', tx: 688, ty: 296, solid: true });
  h.markSolidRect(687, 295, 3, 2, true);
  h.addProp({ id: 'coral_portal', kind: 'portal_dungeon', tx: 688, ty: 299, solid: true });
  h.animatedSpots.push({ id: 'coral_portal_glow', kind: 'crystal_glow', tx: 688, ty: 299 });
  h.interactables.push({
    id: 'door_coral_grotto',
    kind: 'dungeon_door',
    tx: 688,
    ty: 301,
    label: 'Entrar na Gruta Coralina Abissal',
    interiorKind: 'coral_grotto',
  });

  // Fishing Cabin, Rowboats, Palms & Vivid 3D Coral Reefs
  h.addProp({ id: 'coral_cabin', kind: 'fishing_cabin', tx: 642, ty: 368, solid: true });
  h.markSolidRect(641, 367, 3, 2, true);
  h.addProp({ id: 'coral_boat_1', kind: 'rowboat', tx: 668, ty: 356, solid: false });
  h.addProp({ id: 'coral_boat_2', kind: 'rowboat', tx: 664, ty: 468, solid: false });

  for (const [tx, ty] of [
    [634, 252], [658, 266], [696, 314], [636, 384], [678, 434], [698, 456], [634, 506],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `cor_palm_${tx}_${ty}`, kind: 'palm', tx, ty, solid: true, sway: true });
    }
  }
  for (const [tx, ty] of [
    [654, 250], [676, 314], [656, 368], [634, 368], [676, 454], [656, 496], [698, 438],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `cor_reef_${tx}_${ty}`, kind: 'coral_reef', tx, ty, solid: true });
    }
  }

  h.interactables.push(
    {
      id: 'chest_coral_trident',
      kind: 'chest',
      tx: 696,
      ty: 448,
      label: 'Tesouro do Recife Turquesa',
      rewardCoins: 540,
      rewardItem: 'wpn_spear_relampago',
    },
    {
      id: 'chest_coral_necklace',
      kind: 'chest',
      tx: 640,
      ty: 504,
      label: 'Relicário do Colar do Éter',
      rewardCoins: 450,
      rewardItem: 'arm_colar_eter',
    }
  );

  h.ambientActors.push(
    { id: 'cor_fish_1', kind: 'villager_a', tx: 640, ty: 376, patrolRadiusPx: 50 },
    { id: 'cor_fish_2', kind: 'villager_b', tx: 682, ty: 444, patrolRadiusPx: 50 }
  );

  h.enemies.push(
    { id: 'cor_sl1', kind: 'slime', tx: 656, ty: 260 },
    { id: 'cor_gb1', kind: 'goblin', tx: 678, ty: 310 },
    { id: 'cor_rg1', kind: 'ruin_guardian', tx: 654, ty: 382 },
    { id: 'cor_vg1', kind: 'void_guardian', tx: 694, ty: 442 },
    { id: 'cor_vg2', kind: 'void_guardian', tx: 652, ty: 502 }
  );

  // =========================================================================
  // 5. PÂNTANO MÍSTICO DOS LÓTUS (Extremo Sudoeste: tx 1..260, ty 377..538)
  // =========================================================================
  h.paintRect(1, 377, 260, 162, 'dark_grass', false);
  h.paintRect(1, 377, 4, 162, 'cliff', true);
  h.paintRect(1, 535, 260, 4, 'cliff', true);

  // Glowing mycelium islets & misty lotus lagoons
  h.paintEllipse(78, 438, 34, 22, 'mushroom_floor', false);
  h.paintEllipse(190, 464, 32, 22, 'mushroom_floor', false);
  h.paintEllipse(112, 462, 18, 12, 'water', true);
  h.paintEllipse(216, 444, 16, 11, 'water', true);

  // Open passes through South cliff (ty=373..376) from Pântano Esmeralda & Catacumbas Abissais
  h.paintRect(83, 320, 6, 188, 'path', false);
  h.paintRect(256, 320, 6, 188, 'path', false);
  h.paintRect(52, 434, 224, 5, 'path', false);
  h.paintRect(52, 496, 224, 5, 'path', false);
  h.paintRect(94, 459, 36, 5, 'bridge', false);
  h.paintRect(200, 442, 32, 5, 'bridge', false);

  h.addProp({ id: 'lotus_cabin', kind: 'fishing_cabin', tx: 68, ty: 424, solid: true });
  h.markSolidRect(67, 423, 3, 2, true);
  h.addProp({ id: 'lotus_tower', kind: 'ruin_tower', tx: 180, ty: 454, solid: true });
  h.markSolidRect(179, 453, 3, 2, true);
  h.addProp({ id: 'lotus_boat', kind: 'rowboat', tx: 102, ty: 468, solid: false });

  for (const [tx, ty] of [
    [34, 410], [56, 468], [138, 412], [156, 476], [238, 414], [42, 514], [148, 518],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `lot_tree_${tx}_${ty}`, kind: 'tree', tx, ty, solid: true, sway: true });
    }
  }
  for (const [tx, ty] of [
    [64, 448], [88, 446], [176, 476], [198, 474],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `lot_gmush_${tx}_${ty}`, kind: 'giant_mushroom', tx, ty, solid: true });
      h.animatedSpots.push({ id: `lot_mglow_${tx}_${ty}`, kind: 'crystal_glow', tx, ty });
    }
  }

  h.interactables.push(
    {
      id: 'chest_lotus_shield',
      kind: 'chest',
      tx: 76,
      ty: 442,
      label: 'Escudo do Pântano Místico',
      rewardCoins: 490,
      rewardItem: 'wpn_shield_abissal',
    },
    {
      id: 'chest_lotus_greaves',
      kind: 'chest',
      tx: 190,
      ty: 466,
      label: 'Grevas das Brumas Sul',
      rewardCoins: 410,
      rewardItem: 'arm_grevas_valdora',
    }
  );

  h.enemies.push(
    { id: 'lot_sl1', kind: 'slime', tx: 46, ty: 440 },
    { id: 'lot_gb1', kind: 'goblin', tx: 144, ty: 438 },
    { id: 'lot_ga1', kind: 'goblin_archer', tx: 168, ty: 492 },
    { id: 'lot_rg1', kind: 'ruin_guardian', tx: 234, ty: 488 },
    { id: 'lot_vg1', kind: 'void_guardian', tx: 60, ty: 504 }
  );

  // =========================================================================
  // 6. PLANÍCIE DE LAVANDA ESTELAR (Sul Centro: tx 261..503, ty 377..538)
  // =========================================================================
  h.paintRect(261, 377, 243, 162, 'lavender', false);
  h.paintRect(261, 535, 243, 4, 'cliff', true);
  h.paintEllipse(382, 456, 36, 20, 'flower', false);
  h.paintEllipse(446, 424, 20, 12, 'farmland', false);

  // Connect north to Cordilheira Celeste (tx=434..439, ty=356..386) & West/East
  h.paintRect(434, 354, 6, 152, 'path', false);
  h.paintRect(334, 354, 6, 152, 'path', false);
  h.paintRect(260, 434, 246, 5, 'path', false);
  h.paintRect(260, 496, 246, 5, 'path', false);

  // Countryside Hamlet & Starlight Shrine
  h.paintRect(374, 444, 18, 14, 'cobble', false);
  h.addProp({ id: 'lav_house', kind: 'house', tx: 378, ty: 446, solid: true });
  h.markSolidRect(377, 445, 3, 2, true);
  h.addProp({ id: 'lav_windmill', kind: 'windmill', tx: 442, ty: 422, solid: true });
  h.markSolidRect(441, 421, 3, 2, true);
  h.animatedSpots.push({ id: 'lav_wm_blades', kind: 'windmill', tx: 442, ty: 422 });
  h.addProp({ id: 'lav_stall', kind: 'stall_blue', tx: 386, ty: 452, solid: true });

  for (const [tx, ty] of [
    [296, 408], [316, 468], [356, 412], [408, 410], [472, 412], [308, 514], [404, 514],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `lav_sak_${tx}_${ty}`, kind: 'tree_sakura', tx, ty, solid: true, sway: true });
    }
  }
  for (const [tx, ty] of [
    [282, 456], [362, 472], [468, 472], [486, 414],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `lav_void_${tx}_${ty}`, kind: 'tree_void', tx, ty, solid: true, sway: true });
    }
  }
  for (const [tx, ty] of [
    [372, 456], [392, 456], [430, 432], [442, 432],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `lav_lan_${tx}_${ty}`, kind: 'lantern', tx, ty, solid: true, lightRadius: 1 });
    }
  }

  h.interactables.push(
    {
      id: 'chest_lavender_seraph',
      kind: 'chest',
      tx: 384,
      ty: 458,
      label: 'Relicário das Gêmeas Serafins',
      rewardCoins: 560,
      rewardItem: 'wpn_dual_serafim',
    },
    {
      id: 'chest_lavender_helm',
      kind: 'chest',
      tx: 470,
      ty: 462,
      label: 'Elmo Celestial da Campina',
      rewardCoins: 460,
      rewardItem: 'arm_elmo_celestial',
    }
  );

  h.ambientActors.push(
    { id: 'lav_farmer_1', kind: 'farmer', tx: 448, ty: 428, patrolRadiusPx: 55 },
    { id: 'lav_cow_1', kind: 'cow', tx: 454, ty: 426, patrolRadiusPx: 45 },
    { id: 'lav_chick_1', kind: 'chicken', tx: 382, ty: 454, patrolRadiusPx: 40 },
    { id: 'lav_vill_1', kind: 'villager_b', tx: 374, ty: 452, patrolRadiusPx: 50 }
  );

  h.enemies.push(
    { id: 'lav_wf1', kind: 'wolf', tx: 298, ty: 446 },
    { id: 'lav_ga1', kind: 'goblin_archer', tx: 356, ty: 468 },
    { id: 'lav_rg1', kind: 'ruin_guardian', tx: 416, ty: 474 },
    { id: 'lav_vg1', kind: 'void_guardian', tx: 482, ty: 482 }
  );

  // =========================================================================
  // 7. OÁSIS DO SOL DOURADO (Sudeste Centro: tx 504..615, ty 377..538)
  // =========================================================================
  h.paintRect(504, 377, 112, 162, 'sand', false);
  h.paintRect(504, 535, 112, 4, 'cliff', true);

  // Shimmering Twin Oasis Lakes + Coral Sand Shores + Bridges
  h.paintEllipse(554, 444, 18, 12, 'coral_sand', false);
  h.paintEllipse(554, 444, 12, 8, 'water', true);
  h.paintEllipse(554, 444, 4, 3, 'coral_sand', false);

  h.paintRect(504, 434, 108, 6, 'path', false);
  h.paintRect(504, 496, 108, 5, 'path', false);
  h.paintRect(524, 374, 5, 144, 'path', false);
  h.paintRect(576, 374, 5, 144, 'path', false);
  h.paintRect(540, 441, 30, 5, 'bridge', false);

  h.addProp({ id: 'oas_tent_1', kind: 'tent_desert', tx: 534, ty: 418, solid: true });
  h.addProp({ id: 'oas_tent_2', kind: 'tent_desert', tx: 586, ty: 468, solid: true });
  h.animatedSpots.push({ id: 'oas_fire_1', kind: 'campfire', tx: 538, ty: 422 });
  h.animatedSpots.push({ id: 'oas_fire_2', kind: 'torch_glow', tx: 582, ty: 472 });

  for (const [tx, ty] of [
    [536, 432], [568, 432], [542, 458], [566, 456], [596, 422],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `oas_palm_${tx}_${ty}`, kind: 'palm', tx, ty, solid: true, sway: true });
    }
  }
  for (const [tx, ty] of [
    [514, 408], [596, 404], [516, 476], [596, 514], [546, 514],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `oas_cac_${tx}_${ty}`, kind: 'cactus', tx, ty, solid: true });
    }
  }
  for (const [tx, ty] of [
    [516, 456], [596, 488], [560, 402],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `oas_amb_${tx}_${ty}`, kind: 'crystal_amber', tx, ty, solid: true });
      h.animatedSpots.push({ id: `oas_aglow_${tx}_${ty}`, kind: 'crystal_glow', tx, ty });
    }
  }

  h.interactables.push(
    {
      id: 'chest_oasis_sun_greatsword',
      kind: 'chest',
      tx: 554,
      ty: 444,
      label: 'Relicário Celeste do Oásis',
      rewardCoins: 590,
      rewardItem: 'wpn_greatsword_celeste',
    },
    {
      id: 'chest_oasis_solar_shield',
      kind: 'chest',
      tx: 592,
      ty: 512,
      label: 'Cofre da Égide Solar',
      rewardCoins: 520,
      rewardItem: 'wpn_shield_solar',
    }
  );

  h.ambientActors.push(
    { id: 'oas_vill_1', kind: 'villager_a', tx: 536, ty: 424, patrolRadiusPx: 45 },
    { id: 'oas_vill_2', kind: 'villager_b', tx: 584, ty: 474, patrolRadiusPx: 45 }
  );

  h.enemies.push(
    { id: 'oas_gb1', kind: 'goblin', tx: 516, ty: 418 },
    { id: 'oas_ga1', kind: 'goblin_archer', tx: 588, ty: 422 },
    { id: 'oas_rg1', kind: 'ruin_guardian', tx: 544, ty: 478 },
    { id: 'oas_vg1', kind: 'void_guardian', tx: 590, ty: 502 }
  );
}
