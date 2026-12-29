import { WorldBuildHelper } from './types';

/**
 * Expands Eldoria across the 504x378 (3x area) world with massive outer continents,
 * river valleys, elevated bridges, new towns/outposts, denser enemies, chests,
 * and 4 brand-new themed dungeons.
 */
export function buildOuterContinents(h: WorldBuildHelper): void {
  // =========================================================================
  // 1. CIDADELA GLACIAL NORTE (tx 287..502, ty 1..118)
  // =========================================================================
  h.paintRect(287, 1, 216, 118, 'snow', false);
  h.paintRect(287, 1, 216, 4, 'cliff', true);
  h.paintRect(499, 1, 4, 118, 'cliff', true);

  // Glacial river flowing south + frozen ice basins
  h.paintRect(352, 10, 6, 104, 'water', true);
  h.paintEllipse(355, 58, 14, 9, 'water', true);
  h.paintEllipse(428, 48, 16, 10, 'ice', false);
  h.paintEllipse(318, 84, 12, 8, 'ice', false);
  h.paintEllipse(458, 86, 11, 7, 'water', true);

  // Wide alpine highways + elevated bridges across the glacial river & eastern ice bay
  h.paintRect(268, 11, 210, 5, 'path', false); // Continue North pass east
  h.paintRect(284, 56, 194, 5, 'path', false); // Mid Glacial Avenue
  h.paintRect(334, 12, 5, 110, 'path', false); // North-South Glacier Highway
  h.paintRect(434, 12, 5, 110, 'path', false); // Deep East Highland Avenue

  h.paintRect(349, 11, 12, 5, 'bridge', false); // North Glacial Bridge
  h.paintRect(349, 56, 12, 5, 'bridge', false); // Central Glacial Bridge
  h.paintRect(434, 84, 17, 4, 'path', false);   // Approach road from east highland avenue to bridge
  h.paintRect(448, 84, 16, 4, 'bridge', false);
  h.paintEllipse(458, 86, 5, 4, 'snow', false);  // Walkable snowy island platform for chest_glacier_bridge_isle

  // Glacier Citadel Outpost & Dungeon Entrance
  h.paintRect(420, 42, 16, 12, 'cobble', false);
  h.addProp({ id: 'glac_tower_1', kind: 'watchtower', tx: 422, ty: 44, solid: true });
  h.markSolidRect(421, 43, 3, 2, true);
  h.addProp({ id: 'glac_arch', kind: 'ruin_arch', tx: 428, ty: 41, solid: true });
  h.markSolidRect(427, 40, 3, 2, true);
  h.addProp({ id: 'glac_portal', kind: 'portal_dungeon', tx: 428, ty: 44, solid: true });
  h.animatedSpots.push({ id: 'glac_portal_glow', kind: 'crystal_glow', tx: 428, ty: 44 });

  h.interactables.push({
    id: 'door_glacier_citadel',
    kind: 'dungeon_door',
    tx: 428,
    ty: 45,
    label: 'Entrar na Cidadela Glacial do Norte',
    interiorKind: 'glacier_citadel',
  });

  for (const [tx, ty] of [
    [306, 26], [322, 44], [374, 24], [398, 42], [446, 24], [472, 46], [386, 86], [468, 72],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `glac_pine_${tx}_${ty}`, kind: 'pine', tx, ty, solid: true, sway: true });
    }
  }
  for (const [tx, ty] of [
    [346, 54], [362, 54], [418, 55], [439, 55],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `glac_lan_${tx}_${ty}`, kind: 'lantern', tx, ty, solid: true, lightRadius: 1 });
    }
  }
  for (const [tx, ty] of [
    [324, 68], [392, 34], [414, 72], [462, 34],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `glac_crys_${tx}_${ty}`, kind: 'frost_crystal', tx, ty, solid: true });
      h.animatedSpots.push({ id: `glac_cglow_${tx}_${ty}`, kind: 'crystal_glow', tx, ty });
    }
  }

  h.interactables.push(
    {
      id: 'chest_glacier_bridge_isle',
      kind: 'chest',
      tx: 458,
      ty: 86,
      label: 'Baú da Ilha Congelada',
      rewardCoins: 420,
      rewardItem: 'wpn_spear_glacial',
    },
    {
      id: 'chest_glacier_north_pass',
      kind: 'chest',
      tx: 326,
      ty: 24,
      label: 'Baú do Passo Glacial',
      rewardCoins: 360,
      rewardItem: 'pot_vida_menor',
    }
  );

  h.enemies.push(
    { id: 'glac_w1', kind: 'wolf', tx: 312, ty: 20 },
    { id: 'glac_g1', kind: 'goblin', tx: 342, ty: 38 },
    { id: 'glac_ga1', kind: 'goblin_archer', tx: 368, ty: 58 },
    { id: 'glac_rg1', kind: 'ruin_guardian', tx: 406, ty: 58 },
    { id: 'glac_vg1', kind: 'void_guardian', tx: 444, ty: 52 },
    { id: 'glac_vg2', kind: 'void_guardian', tx: 472, ty: 88 }
  );

  // =========================================================================
  // 2. OBSERVATÓRIO ASTRAL (tx 287..502, ty 119..245)
  // =========================================================================
  h.paintRect(287, 119, 216, 127, 'dark_grass', false);
  h.paintRect(499, 119, 4, 127, 'cliff', true);
  h.paintEllipse(388, 178, 36, 22, 'ruin', false);
  h.paintEllipse(448, 196, 18, 12, 'flower', false);

  // Starlight Lagoon winding across the Astral plateau
  h.paintRect(352, 120, 6, 125, 'water', true);
  h.paintEllipse(355, 180, 14, 10, 'water', true);
  h.paintEllipse(422, 142, 12, 7, 'water', true);

  // Connecting East highways from Forte Leste (ty=142) & Baía (ty=192)
  h.paintRect(268, 142, 214, 6, 'path', false); // Grand East-West Highway Extension
  h.paintRect(258, 191, 224, 5, 'path', false); // Southern Astral Boulevard
  h.paintRect(334, 119, 5, 130, 'path', false);
  h.paintRect(434, 119, 5, 130, 'path', false);

  h.paintRect(349, 142, 12, 6, 'bridge', false);
  h.paintRect(349, 191, 12, 5, 'bridge', false);
  h.paintRect(410, 142, 22, 6, 'bridge', false);

  // Observatory Monument & Dungeon Portal
  h.paintRect(380, 166, 18, 16, 'cobble', false);
  h.addProp({ id: 'astral_tower_1', kind: 'ruin_tower', tx: 382, ty: 168, solid: true });
  h.markSolidRect(381, 167, 3, 2, true);
  h.addProp({ id: 'astral_tower_2', kind: 'ruin_tower', tx: 396, ty: 168, solid: true });
  h.markSolidRect(395, 167, 3, 2, true);
  h.addProp({ id: 'astral_portal', kind: 'portal_dungeon', tx: 389, ty: 171, solid: true });
  h.animatedSpots.push({ id: 'astral_portal_glow', kind: 'crystal_glow', tx: 389, ty: 171 });

  h.interactables.push({
    id: 'door_astral_observatory',
    kind: 'dungeon_door',
    tx: 389,
    ty: 173,
    label: 'Entrar no Observatório Astral de Cronos',
    interiorKind: 'astral_observatory',
  });
  h.paintRect(387, 173, 4, 20, 'path', false); // Connect observatory plaza down to ty=191 boulevard

  for (const [tx, ty] of [
    [308, 132], [320, 166], [370, 132], [456, 134], [468, 172], [312, 218], [406, 222], [472, 220],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `astral_tree_${tx}_${ty}`, kind: 'tree_void', tx, ty, solid: true, sway: true });
    }
  }
  for (const [tx, ty] of [
    [346, 140], [362, 140], [346, 189], [362, 189], [385, 175], [393, 175],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `astral_lan_${tx}_${ty}`, kind: 'lantern', tx, ty, solid: true, lightRadius: 1 });
    }
  }
  for (const [tx, ty] of [
    [376, 170], [402, 170], [446, 188], [326, 208],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `astral_crys_${tx}_${ty}`, kind: 'crystal_violet', tx, ty, solid: true });
      h.animatedSpots.push({ id: `astral_cglow_${tx}_${ty}`, kind: 'crystal_glow', tx, ty });
    }
  }

  h.interactables.push(
    {
      id: 'chest_astral_staff',
      kind: 'chest',
      tx: 452,
      ty: 196,
      label: 'Baú do Observatório Estelar',
      rewardCoins: 460,
      rewardItem: 'wpn_staff_tempestade',
    },
    {
      id: 'chest_astral_bow',
      kind: 'chest',
      tx: 316,
      ty: 174,
      label: 'Cofre da Clareira Astral',
      rewardCoins: 410,
      rewardItem: 'wpn_bow_jade',
    }
  );

  h.enemies.push(
    { id: 'ast_vg1', kind: 'void_guardian', tx: 316, ty: 150 },
    { id: 'ast_rg1', kind: 'ruin_guardian', tx: 372, ty: 152 },
    { id: 'ast_ga1', kind: 'goblin_archer', tx: 418, ty: 192 },
    { id: 'ast_vg2', kind: 'void_guardian', tx: 452, ty: 162 },
    { id: 'ast_rg2', kind: 'ruin_guardian', tx: 466, ty: 212 },
    { id: 'ast_vg3', kind: 'void_guardian', tx: 328, ty: 220 }
  );

  // =========================================================================
  // 3. CORDILHEIRA CELESTE & SANTUÁRIO DOS CÉUS (tx 287..502, ty 246..376)
  // =========================================================================
  h.paintRect(287, 246, 216, 131, 'grass', false);
  h.paintRect(499, 246, 4, 131, 'cliff', true);
  h.paintRect(287, 373, 216, 4, 'cliff', true);

  h.paintEllipse(388, 304, 34, 18, 'flower', false);
  h.paintEllipse(456, 326, 22, 14, 'flower', false);

  // Celestial Cascade Lake + Twin Bridges
  h.paintRect(352, 246, 6, 120, 'water', true);
  h.paintEllipse(355, 308, 16, 12, 'water', true);
  h.paintEllipse(444, 286, 14, 9, 'water', true);

  h.paintRect(334, 246, 5, 114, 'path', false);
  h.paintRect(434, 246, 5, 114, 'path', false);
  h.paintRect(272, 304, 206, 6, 'path', false);
  h.paintRect(349, 304, 12, 6, 'bridge', false);
  h.paintRect(434, 284, 20, 5, 'bridge', false);

  // Sky Sanctum Shrine & Portal
  h.paintRect(422, 320, 18, 14, 'cobble', false);
  h.addProp({ id: 'sky_arch', kind: 'ruin_arch', tx: 431, ty: 321, solid: true });
  h.markSolidRect(430, 320, 3, 2, true);
  h.addProp({ id: 'sky_portal', kind: 'portal_dungeon', tx: 431, ty: 325, solid: true });
  h.animatedSpots.push({ id: 'sky_portal_glow', kind: 'crystal_glow', tx: 431, ty: 325 });
  h.addProp({ id: 'sky_watchtower', kind: 'watchtower', tx: 424, ty: 323, solid: true });
  h.markSolidRect(423, 322, 3, 2, true);
  h.addProp({ id: 'sky_house', kind: 'house', tx: 446, ty: 322, solid: true });
  h.markSolidRect(445, 321, 3, 2, true);

  h.interactables.push({
    id: 'door_sky_sanctum',
    kind: 'dungeon_door',
    tx: 431,
    ty: 327,
    label: 'Entrar no Santuário Celeste das Tempestades',
    interiorKind: 'sky_sanctum',
  });

  for (const [tx, ty] of [
    [312, 266], [326, 338], [386, 268], [398, 336], [468, 264], [472, 344],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `sky_sakura_${tx}_${ty}`, kind: 'tree_sakura', tx, ty, solid: true, sway: true });
    }
  }
  for (const [tx, ty] of [
    [346, 302], [362, 302], [426, 329], [436, 329], [430, 303],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `sky_lan_${tx}_${ty}`, kind: 'lantern', tx, ty, solid: true, lightRadius: 1 });
    }
  }

  h.interactables.push(
    {
      id: 'chest_sky_shield',
      kind: 'chest',
      tx: 462,
      ty: 332,
      label: 'Baú Solar da Cordilheira',
      rewardCoins: 520,
      rewardItem: 'wpn_shield_solar',
    },
    {
      id: 'chest_sky_sakura',
      kind: 'chest',
      tx: 316,
      ty: 326,
      label: 'Cofre das Cerejeiras Celestes',
      rewardCoins: 440,
      rewardItem: 'wpn_katana_sakura',
    }
  );

  h.ambientActors.push(
    { id: 'sky_villager_1', kind: 'villager_a', tx: 439, ty: 326, patrolRadiusPx: 55 },
    { id: 'sky_villager_2', kind: 'villager_b', tx: 428, ty: 312, patrolRadiusPx: 50 }
  );

  h.enemies.push(
    { id: 'sky_wolf1', kind: 'wolf', tx: 316, ty: 292 },
    { id: 'sky_gob1', kind: 'goblin', tx: 374, ty: 318 },
    { id: 'sky_ga1', kind: 'goblin_archer', tx: 410, ty: 314 },
    { id: 'sky_rg1', kind: 'ruin_guardian', tx: 454, ty: 300 },
    { id: 'sky_vg1', kind: 'void_guardian', tx: 468, ty: 348 }
  );

  // =========================================================================
  // 4. PÂNTANO ESMERALDA & FLORESTA SUL (tx 1..155, ty 215..376)
  // =========================================================================
  h.paintRect(1, 215, 155, 162, 'grass', false);
  h.paintRect(1, 215, 4, 162, 'cliff', true);
  h.paintRect(1, 373, 155, 4, 'cliff', true);
  h.paintEllipse(62, 278, 28, 16, 'flower', false);
  h.paintEllipse(118, 326, 22, 14, 'flower', false);

  // Deep Emerald Wetlands River & Lakes with 3 Elevated Bridges
  h.paintRect(44, 240, 86, 6, 'water', true);
  h.paintEllipse(56, 294, 16, 11, 'water', true);
  h.paintEllipse(112, 298, 14, 10, 'water', true);

  // South roads linking from Bosque dos Cristais (tx=24, ty=192) & Terras Vulcânicas (tx=83/144)
  h.paintRect(22, 195, 5, 128, 'path', false);
  h.paintRect(83, 195, 5, 128, 'path', false);
  h.paintRect(144, 195, 5, 128, 'path', false);
  h.paintRect(24, 304, 156, 5, 'path', false);
  h.paintRect(24, 260, 144, 5, 'path', false);

  h.paintRect(82, 238, 7, 10, 'bridge', false);
  h.paintRect(50, 292, 14, 5, 'bridge', false);
  h.paintRect(104, 295, 16, 5, 'bridge', false);

  h.addProp({ id: 'swamp_cabin', kind: 'fishing_cabin', tx: 46, ty: 280, solid: true });
  h.markSolidRect(45, 279, 3, 2, true);
  h.addProp({ id: 'swamp_windmill', kind: 'windmill', tx: 96, ty: 274, solid: true });
  h.markSolidRect(95, 273, 3, 2, true);
  h.animatedSpots.push({ id: 'swamp_wm_blades', kind: 'windmill', tx: 96, ty: 274 });
  h.addProp({ id: 'swamp_boat', kind: 'rowboat', tx: 66, ty: 288, solid: false });

  for (const [tx, ty] of [
    [14, 234], [34, 278], [70, 224], [126, 228], [16, 334], [64, 344], [134, 342],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `swamp_tree_${tx}_${ty}`, kind: 'tree', tx, ty, solid: true, sway: true });
    }
  }
  for (const [tx, ty] of [
    [48, 290], [64, 290], [81, 258], [102, 293], [120, 293],
  ] as Array<[number, number]>) {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `swamp_lan_${tx}_${ty}`, kind: 'lantern', tx, ty, solid: true, lightRadius: 1 });
    }
  }

  h.interactables.push(
    {
      id: 'chest_emerald_swamp',
      kind: 'chest',
      tx: 56,
      ty: 282,
      label: 'Baú do Pântano Esmeralda',
      rewardCoins: 380,
      rewardItem: 'pot_vida_menor',
    },
    {
      id: 'chest_south_forest_spirit',
      kind: 'chest',
      tx: 122,
      ty: 334,
      label: 'Relicário da Floresta Sul',
      rewardCoins: 450,
      rewardItem: 'wpn_spirit_eclipse',
    }
  );

  h.ambientActors.push(
    { id: 'swamp_farmer_1', kind: 'farmer', tx: 92, ty: 280, patrolRadiusPx: 60 },
    { id: 'swamp_cow_1', kind: 'cow', tx: 99, ty: 282, patrolRadiusPx: 55 }
  );

  h.enemies.push(
    { id: 'sw_sl1', kind: 'slime', tx: 30, ty: 248 },
    { id: 'sw_wf1', kind: 'wolf', tx: 74, ty: 268 },
    { id: 'sw_gb1', kind: 'goblin', tx: 108, ty: 262 },
    { id: 'sw_ga1', kind: 'goblin_archer', tx: 132, ty: 274 },
    { id: 'sw_rg1', kind: 'ruin_guardian', tx: 54, ty: 326 },
    { id: 'sw_vg1', kind: 'void_guardian', tx: 128, ty: 326 }
  );

  // =========================================================================
  // 5. CATACUMBAS ABISSAIS & VALE SOMBRIO (tx 156..286, ty 215..376)
  // =========================================================================
  h.paintRect(156, 215, 131, 162, 'volcanic', false);
  h.paintRect(156, 373, 131, 4, 'cliff', true);
  h.paintEllipse(222, 294, 24, 15, 'void', false);

  // Twin Magma Moats + Elevated Crossing Bridges
  h.paintRect(184, 240, 80, 6, 'lava', true);
  h.paintEllipse(222, 336, 26, 9, 'lava', true);
  h.paintRect(172, 195, 6, 128, 'path', false);
  h.paintRect(256, 195, 6, 128, 'path', false);
  h.paintRect(172, 304, 118, 6, 'path', false); // Connects east directly into Cordilheira Celeste!
  h.paintRect(172, 260, 118, 5, 'path', false);
  h.paintRect(219, 258, 6, 56, 'path', false);

  h.paintRect(218, 237, 8, 12, 'bridge', false);
  h.paintRect(254, 237, 8, 12, 'bridge', false);
  h.paintRect(170, 237, 8, 12, 'bridge', false);

  // Abyssal Catacombs Entrance Plaza
  h.paintRect(212, 276, 20, 14, 'cobble', false);
  h.addProp({ id: 'abys_arch', kind: 'ruin_arch', tx: 222, ty: 278, solid: true });
  h.markSolidRect(221, 277, 3, 2, true);
  h.addProp({ id: 'abys_portal', kind: 'portal_dungeon', tx: 222, ty: 281, solid: true });
  h.animatedSpots.push({ id: 'abys_portal_glow', kind: 'crystal_glow', tx: 222, ty: 281 });
  h.addProp({ id: 'abys_spire_1', kind: 'obsidian_spire', tx: 214, ty: 280, solid: true });
  h.addProp({ id: 'abys_spire_2', kind: 'obsidian_spire', tx: 230, ty: 280, solid: true });
  h.animatedSpots.push({ id: 'abys_fire_1', kind: 'campfire', tx: 214, ty: 284 });
  h.animatedSpots.push({ id: 'abys_fire_2', kind: 'campfire', tx: 230, ty: 284 });

  h.interactables.push({
    id: 'door_abyssal_catacombs',
    kind: 'dungeon_door',
    tx: 222,
    ty: 283,
    label: 'Entrar nas Catacumbas Abissais de Obsidiana',
    interiorKind: 'abyssal_catacombs',
  });

  h.interactables.push({
    id: 'chest_abyssal_valley',
    kind: 'chest',
    tx: 266,
    ty: 274,
    label: 'Cofre do Vale Abissal',
    rewardCoins: 480,
    rewardItem: 'mat_ferro_eldoria',
  });

  h.enemies.push(
    { id: 'ab_rg1', kind: 'ruin_guardian', tx: 192, ty: 264 },
    { id: 'ab_vg1', kind: 'void_guardian', tx: 242, ty: 264 },
    { id: 'ab_vg2', kind: 'void_guardian', tx: 204, ty: 310 },
    { id: 'ab_rg2', kind: 'ruin_guardian', tx: 248, ty: 310 },
    { id: 'ab_vg3', kind: 'void_guardian', tx: 272, ty: 306 }
  );
}
