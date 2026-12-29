import { WorldBuildHelper } from './types';

/**
 * Expands Eldoria across the 240x176 world with the Eastern Frontier (Costa Esmeralda & Arquipélago),
 * Deep Southern Crystal Grove, Magma Sanctuary, and the vast mount-ready Planícies de Galope.
 */
export function buildFrontierRegions(h: WorldBuildHelper): void {
  // =========================================================================
  // 1. COSTA ESMERALDA & GELEIRA LESTE (tx 139..238, ty 1..71)
  // =========================================================================
  // Northern Glacier Bay (tx 139..238, ty 1..23)
  h.paintRect(139, 1, 100, 23, 'snow', false);
  h.paintRect(139, 1, 100, 3, 'cliff', true);
  h.paintEllipse(157, 13, 8, 6, 'water', true);
  h.paintEllipse(148, 12, 5, 4, 'ice', false);
  h.paintEllipse(196, 13, 12, 6, 'ice', false);
  h.paintEllipse(222, 13, 8, 6, 'water', true);
  h.paintRect(135, 11, 82, 4, 'path', false); // wide alpine riding pass
  h.paintRect(148, 12, 7, 3, 'bridge', false);
  h.paintRect(212, 12, 16, 3, 'bridge', false);

  h.addProp({ id: 'frontier_ice_c1', kind: 'frost_crystal', tx: 146, ty: 7, solid: true });
  h.addProp({ id: 'frontier_ice_c2', kind: 'frost_crystal', tx: 152, ty: 19, solid: true });
  h.addProp({ id: 'frontier_ice_c3', kind: 'frost_crystal', tx: 186, ty: 7, solid: true });
  h.addProp({ id: 'frontier_ice_c4', kind: 'frost_crystal', tx: 204, ty: 18, solid: true });
  h.animatedSpots.push({ id: 'frontier_ice_glow1', kind: 'crystal_glow', tx: 146, ty: 7 });
  h.animatedSpots.push({ id: 'frontier_ice_glow2', kind: 'crystal_glow', tx: 186, ty: 7 });
  h.addProp({ id: 'frontier_ice_pine1', kind: 'pine', tx: 142, ty: 17, solid: true, sway: true });
  h.addProp({ id: 'frontier_ice_pine2', kind: 'pine', tx: 156, ty: 6, solid: true, sway: true });
  h.addProp({ id: 'frontier_ice_pine3', kind: 'pine', tx: 175, ty: 17, solid: true, sway: true });
  h.addProp({ id: 'frontier_ice_pine4', kind: 'pine', tx: 208, ty: 7, solid: true, sway: true });

  // Emerald Beach & Sunlit Ocean Archipelago (tx 139..238, ty 23..71)
  h.paintRect(139, 23, 100, 49, 'sand', false);
  h.paintEllipse(146, 23, 14, 5, 'grass', false);
  h.paintEllipse(159, 22, 12, 4, 'grass', false);
  h.paintEllipse(144, 39, 8, 13, 'grass', false);
  h.paintEllipse(143, 55, 7, 12, 'grass', false);
  h.paintEllipse(144, 38, 4, 5, 'flower', false);
  h.paintEllipse(144, 57, 4, 4, 'flower', false);

  // Turquoise Sea Lagoon + Twin Sunlit Islands (Emerald Isle at 161,46 + Sunlit Atoll at 202,46)
  h.paintRect(159, 24, 80, 48, 'water', true);
  h.paintEllipse(161, 30, 8, 10, 'water', true);
  h.paintEllipse(160, 46, 8, 11, 'water', true);
  h.paintEllipse(161, 61, 8, 12, 'water', true);
  // Mainland green coastal strip up to x=190 in the south coast for scenic ride to Galope
  h.paintRect(166, 24, 24, 48, 'sand', false);
  h.paintEllipse(176, 36, 9, 10, 'grass', false);
  h.paintEllipse(178, 56, 9, 10, 'grass', false);
  h.paintEllipse(177, 56, 5, 5, 'flower', false);

  // Emerald Isle (161,46) & Outer Sunlit Atoll (206,46)
  h.paintEllipse(161, 46, 4, 6, 'sand', false);
  h.paintEllipse(161, 46, 2, 3, 'grass', false);
  h.paintEllipse(206, 46, 10, 11, 'sand', false);
  h.paintEllipse(206, 46, 6, 7, 'grass', false);
  h.paintEllipse(206, 45, 3, 3, 'flower', false);

  // Wide Coastal Riding Highways & Wooden Harbor Bridges
  h.paintRect(128, 42, 48, 5, 'path', false);
  h.paintRect(145, 13, 5, 59, 'path', false);
  h.paintRect(172, 13, 5, 59, 'path', false); // Wide 5-tile coastal riding boulevard
  h.paintRect(148, 45, 14, 3, 'bridge', false); // Pier to Emerald Isle
  h.paintRect(176, 45, 28, 3, 'bridge', false); // Grand East Sea Bridge to Sunlit Atoll

  // Coastal Village Outpost, Watchtower, Fishing Cabin & Harbor Boats
  h.addProp({ id: 'coast_watchtower', kind: 'watchtower', tx: 142, ty: 39, solid: true });
  h.markSolidRect(141, 38, 3, 2, true);
  h.addProp({ id: 'coast_cabin', kind: 'fishing_cabin', tx: 151, ty: 39, solid: true });
  h.markSolidRect(150, 38, 3, 2, true);
  h.animatedSpots.push({ id: 'coast_cabin_glow', kind: 'torch_glow', tx: 151, ty: 39 });
  h.addProp({ id: 'coast_stall', kind: 'stall_blue', tx: 143, ty: 49, solid: true });
  h.addProp({ id: 'coast_tent', kind: 'tent_camp', tx: 152, ty: 53, solid: true });
  h.animatedSpots.push({ id: 'coast_campfire', kind: 'campfire', tx: 150, ty: 55 });
  h.addProp({ id: 'coast_atoll_tower', kind: 'watchtower', tx: 206, ty: 41, solid: true });
  h.markSolidRect(205, 40, 3, 2, true);
  h.addProp({ id: 'coast_atoll_cabin', kind: 'fishing_cabin', tx: 210, ty: 49, solid: true });
  h.markSolidRect(209, 48, 3, 2, true);

  h.addProp({ id: 'coast_boat_1', kind: 'rowboat', tx: 156, ty: 42, solid: false });
  h.addProp({ id: 'coast_boat_2', kind: 'rowboat', tx: 157, ty: 51, solid: false });
  h.addProp({ id: 'coast_boat_3', kind: 'rowboat', tx: 192, ty: 42, solid: false });
  h.addProp({ id: 'coast_pier_1', kind: 'bridge_pier', tx: 151, ty: 44, solid: true, lightRadius: 1 });
  h.addProp({ id: 'coast_pier_2', kind: 'bridge_pier', tx: 151, ty: 48, solid: true, lightRadius: 1 });
  h.addProp({ id: 'coast_lantern_1', kind: 'lantern', tx: 144, ty: 41, solid: true, lightRadius: 1 });
  h.addProp({ id: 'coast_lantern_2', kind: 'lantern', tx: 160, ty: 44, solid: true, lightRadius: 1 });
  h.addProp({ id: 'coast_lantern_3', kind: 'lantern', tx: 201, ty: 44, solid: true, lightRadius: 1 });

  const coastPalms: Array<[number, number]> = [
    [141, 30], [152, 29], [154, 34], [140, 56], [153, 62], [162, 43], [162, 49],
    [181, 32], [184, 54], [202, 42], [212, 43], [204, 52],
  ];
  coastPalms.forEach(([tx, ty], i) => {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `coast_palm_${i}`, kind: 'palm', tx, ty, solid: true, sway: true });
    }
  });

  h.interactables.push({
    id: 'chest_emerald_coast',
    kind: 'chest',
    tx: 162,
    ty: 46,
    label: 'Baú do Farol da Costa Esmeralda',
    rewardCoins: 260,
    rewardItem: 'pot_vida_menor',
  });

  h.ambientActors.push(
    { id: 'coast_villager_1', kind: 'villager_b', tx: 149, ty: 46, patrolRadiusPx: 50 },
    { id: 'coast_chicken_1', kind: 'chicken', tx: 143, ty: 52, patrolRadiusPx: 42 }
  );

  h.enemies.push(
    { id: 'coast_gob_1', kind: 'goblin', tx: 143, ty: 32 },
    { id: 'coast_goba_1', kind: 'goblin_archer', tx: 142, ty: 61 },
    { id: 'coast_rg_1', kind: 'ruin_guardian', tx: 152, ty: 64 },
    { id: 'coast_rg_2', kind: 'ruin_guardian', tx: 208, ty: 46 }
  );

  // =========================================================================
  // 2. BOSQUE DOS CRISTAIS — Sul-Oeste Expandido (tx 1..50, ty 103..174)
  // =========================================================================
  h.paintRect(1, 103, 50, 72, 'grass', false);
  h.paintEllipse(24, 112, 18, 7, 'flower', false);
  h.paintEllipse(14, 115, 7, 4, 'ruin', false);
  h.paintEllipse(38, 113, 6, 4, 'water', true);
  h.paintEllipse(26, 146, 16, 10, 'flower', false);
  h.paintEllipse(18, 152, 8, 5, 'water', true);
  h.paintRect(33, 112, 10, 2, 'bridge', false);
  h.paintRect(14, 151, 10, 3, 'bridge', false);

  // Wide mount-ready southern crystal roads
  h.paintRect(22, 95, 5, 56, 'path', false);
  h.paintRect(10, 111, 44, 4, 'path', false);
  h.paintRect(10, 143, 45, 5, 'path', false);

  const crystalGrove: Array<[number, number, 'tree_sakura' | 'tree' | 'crystal_violet' | 'mushroom']> = [
    [8, 107, 'tree_sakura'],
    [18, 106, 'tree_sakura'],
    [30, 106, 'tree'],
    [45, 106, 'tree_sakura'],
    [10, 118, 'tree'],
    [29, 118, 'tree_sakura'],
    [12, 133, 'tree_sakura'],
    [36, 134, 'tree_sakura'],
    [10, 162, 'tree'],
    [38, 160, 'tree_sakura'],
    [13, 114, 'crystal_violet'],
    [20, 116, 'crystal_violet'],
    [32, 138, 'crystal_violet'],
    [15, 160, 'crystal_violet'],
    [26, 108, 'mushroom'],
    [16, 109, 'mushroom'],
    [32, 109, 'mushroom'],
    [29, 150, 'mushroom'],
  ];
  crystalGrove.forEach(([tx, ty, kind], i) => {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({
        id: `cgrove_${i}`,
        kind,
        tx,
        ty,
        solid: kind !== 'mushroom',
        sway: kind === 'tree' || kind === 'tree_sakura',
      });
      if (kind === 'crystal_violet') {
        h.animatedSpots.push({ id: `cgrove_glow_${i}`, kind: 'crystal_glow', tx, ty });
      }
    }
  });

  h.addProp({ id: 'cgrove_arch', kind: 'ruin_arch', tx: 14, ty: 113, solid: true });
  h.markSolidRect(13, 112, 3, 2, true);
  h.addProp({ id: 'cgrove_lantern_1', kind: 'lantern', tx: 21, ty: 110, solid: true, lightRadius: 1 });
  h.addProp({ id: 'cgrove_lantern_2', kind: 'lantern', tx: 33, ty: 110, solid: true, lightRadius: 1 });
  h.addProp({ id: 'cgrove_lantern_3', kind: 'lantern', tx: 28, ty: 141, solid: true, lightRadius: 1 });

  h.interactables.push({
    id: 'chest_crystal_grove',
    kind: 'chest',
    tx: 14,
    ty: 117,
    label: 'Baú do Bosque dos Cristais',
    rewardCoins: 220,
    rewardItem: 'mat_ferro_eldoria',
  });

  h.enemies.push(
    { id: 'cgrove_slime_1', kind: 'slime', tx: 17, ty: 112 },
    { id: 'cgrove_wolf_1', kind: 'wolf', tx: 29, ty: 114 },
    { id: 'cgrove_vg_1', kind: 'void_guardian', tx: 11, ty: 115 },
    { id: 'cgrove_wolf_2', kind: 'wolf', tx: 34, ty: 152 }
  );

  // =========================================================================
  // 3. SANTUÁRIO MAGMA — Sul-Centro (tx 51..166, ty 72..123)
  // =========================================================================
  h.paintRect(138, 72, 29, 52, 'volcanic', false);
  h.paintRect(51, 103, 116, 21, 'volcanic', false);

  h.paintEllipse(78, 113, 10, 4, 'lava', true);
  h.paintEllipse(118, 112, 9, 4, 'lava', true);
  h.paintEllipse(152, 94, 7, 5, 'lava', true);
  h.paintRect(76, 108, 4, 11, 'bridge', false);
  h.paintRect(116, 107, 4, 11, 'bridge', false);
  h.paintRect(144, 92, 16, 3, 'bridge', false);

  h.paintRect(51, 111, 122, 4, 'path', false);
  h.paintRect(83, 93, 5, 34, 'path', false);
  h.paintRect(126, 97, 5, 30, 'path', false);
  h.paintRect(144, 68, 5, 62, 'path', false);

  const magmaSpires: Array<[number, number]> = [
    [62, 107], [95, 107], [105, 117], [136, 107], [156, 82], [158, 112],
  ];
  magmaSpires.forEach(([tx, ty], i) => {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `magma_spire_${i}`, kind: 'obsidian_spire', tx, ty, solid: true });
      h.animatedSpots.push({ id: `magma_fire_${i}`, kind: 'campfire', tx, ty });
    }
  });

  h.addProp({ id: 'magma_tower', kind: 'ruin_tower', tx: 138, ty: 109, solid: true });
  h.markSolidRect(137, 108, 3, 2, true);
  h.addProp({ id: 'magma_camp_tent', kind: 'tent_desert', tx: 149, ty: 109, solid: true });

  h.interactables.push({
    id: 'chest_magma_sanctuary',
    kind: 'chest',
    tx: 156,
    ty: 109,
    label: 'Baú do Santuário Magma',
    rewardCoins: 300,
    rewardItem: 'pot_vida_menor',
  });

  h.enemies.push(
    { id: 'mag_vg_1', kind: 'void_guardian', tx: 66, ty: 113 },
    { id: 'mag_rg_1', kind: 'ruin_guardian', tx: 102, ty: 113 },
    { id: 'mag_vg_2', kind: 'void_guardian', tx: 151, ty: 84 }
  );

  // =========================================================================
  // 4. PLANÍCIES DE GALOPE — Vast Mount-Ready Equestrian Frontier
  //    (tx 51..238, ty 124..174 AND tx 167..238, ty 72..123)
  // =========================================================================
  h.paintRect(51, 124, 188, 51, 'grass', false);
  h.paintRect(167, 72, 72, 52, 'grass', false);

  // Sweeping flower steppes & scenic river across eastern/southern Galope
  h.paintEllipse(95, 148, 24, 11, 'flower', false);
  h.paintEllipse(152, 150, 28, 12, 'flower', false);
  h.paintEllipse(208, 134, 20, 12, 'flower', false);
  h.paintEllipse(196, 95, 22, 13, 'flower', false);

  // Scenic Galope River & Bridged Crossings
  h.paintRect(198, 76, 5, 88, 'water', true);
  h.paintEllipse(198, 120, 11, 7, 'water', true);
  h.paintEllipse(112, 152, 9, 6, 'water', true);

  // Wide 5-to-6-tile Royal Riding Avenues connecting every frontier
  h.paintRect(48, 142, 178, 6, 'path', false); // Grand East-West Riding Highway
  h.paintRect(172, 70, 6, 82, 'path', false);  // North-South Avenue from Costa Esmeralda to Galope
  h.paintRect(83, 123, 5, 25, 'path', false);  // Connects Santuário Magma West
  h.paintRect(144, 123, 5, 25, 'path', false); // Connects Santuário Magma East
  h.paintRect(148, 96, 76, 5, 'path', false);  // High Steppe Riding Track
  h.paintRect(195, 142, 11, 6, 'bridge', false); // Royal Riding Bridge over Galope River (South)
  h.paintRect(195, 96, 11, 5, 'bridge', false);  // Royal Riding Bridge over Galope River (North)
  h.paintRect(102, 150, 20, 4, 'bridge', false); // Western Meadow Bridge

  // Estábulo Real de Galope Outpost (tx 176..190, ty 130..141)
  h.paintRect(174, 132, 16, 10, 'cobble', false);
  h.addProp({ id: 'galope_tavern', kind: 'tavern', tx: 181, ty: 132, solid: true });
  h.markSolidRect(179, 130, 5, 3, true);
  h.addProp({ id: 'galope_forge', kind: 'forge', tx: 188, ty: 135, solid: true });
  h.markSolidRect(187, 134, 3, 2, true);
  h.addProp({ id: 'galope_windmill', kind: 'windmill', tx: 168, ty: 134, solid: true });
  h.markSolidRect(167, 133, 3, 2, true);
  h.animatedSpots.push({ id: 'galope_windmill_blades', kind: 'windmill', tx: 168, ty: 134 });
  h.addProp({ id: 'galope_watchtower', kind: 'watchtower', tx: 214, ty: 136, solid: true });
  h.markSolidRect(213, 135, 3, 2, true);
  h.addProp({ id: 'galope_signpost', kind: 'signpost', tx: 175, ty: 141, solid: true });

  // Pasture wooden fences, hay bales & warm riding lanterns
  for (let fx = 160; fx <= 170; fx += 2) {
    h.addProp({ id: `galope_fence_n_${fx}`, kind: 'fence_h', tx: fx, ty: 150, solid: true });
  }
  for (let fx = 160; fx <= 170; fx += 3) {
    h.addProp({ id: `galope_hay_${fx}`, kind: 'hay', tx: fx, ty: 153, solid: true });
  }
  for (const [lx, ly] of [
    [138, 141], [158, 141], [174, 141], [193, 141], [210, 141], [171, 114], [171, 95],
  ] as Array<[number, number]>) {
    h.addProp({ id: `galope_lan_${lx}_${ly}`, kind: 'lantern', tx: lx, ty: ly, solid: true, lightRadius: 1 });
  }

  // Scattered prairie oak & sakura groves around the outer borders (keeping riding lanes wide & clear)
  const galopeTrees: Array<[number, number, 'tree' | 'tree_sakura' | 'bush' | 'rock']> = [
    [66, 135, 'tree'], [76, 156, 'tree'], [92, 160, 'tree_sakura'], [108, 134, 'tree'],
    [134, 158, 'tree'], [154, 162, 'tree_sakura'], [186, 160, 'tree'], [218, 156, 'tree'],
    [226, 136, 'tree_sakura'], [182, 82, 'tree'], [216, 86, 'tree'], [224, 110, 'tree_sakura'],
    [88, 136, 'bush'], [120, 156, 'bush'], [212, 152, 'rock'], [190, 108, 'bush'],
  ];
  galopeTrees.forEach(([tx, ty, kind], i) => {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({
        id: `galope_prop_${i}`,
        kind,
        tx,
        ty,
        solid: true,
        sway: kind === 'tree' || kind === 'tree_sakura',
      });
    }
  });

  h.interactables.push({
    id: 'chest_galope_plains',
    kind: 'chest',
    tx: 214,
    ty: 149,
    label: 'Baú das Planícies de Galope',
    rewardCoins: 340,
    rewardItem: 'pot_vida_menor',
  });

  h.ambientActors.push(
    { id: 'galope_villager_1', kind: 'villager_a', tx: 180, ty: 140, patrolRadiusPx: 64 },
    { id: 'galope_farmer_1', kind: 'farmer', tx: 165, ty: 154, patrolRadiusPx: 56 },
    { id: 'galope_cow_1', kind: 'cow', tx: 164, ty: 157, patrolRadiusPx: 54 },
    { id: 'galope_cow_2', kind: 'cow', tx: 169, ty: 158, patrolRadiusPx: 54 },
    { id: 'galope_chicken_1', kind: 'chicken', tx: 176, ty: 139, patrolRadiusPx: 46 }
  );

  h.enemies.push(
    { id: 'galope_wolf_1', kind: 'wolf', tx: 96, ty: 146 },
    { id: 'galope_gob_1', kind: 'goblin', tx: 136, ty: 148 },
    { id: 'galope_goba_1', kind: 'goblin_archer', tx: 188, ty: 88 },
    { id: 'galope_rg_1', kind: 'ruin_guardian', tx: 214, ty: 144 }
  );

  // =========================================================================
  // 5. FRONTEIRA LESTE EXPANDIDA (tx 239..286, ty 1..174)
  // =========================================================================
  // 5A. Cabo Glacial Leste (tx 239..286, ty 1..23)
  h.paintRect(239, 1, 48, 23, 'snow', false);
  h.paintRect(239, 1, 48, 3, 'cliff', true);
  h.paintRect(283, 1, 4, 23, 'cliff', true);
  h.paintEllipse(258, 13, 11, 6, 'ice', false);
  h.paintEllipse(274, 13, 6, 5, 'water', true);
  h.paintRect(216, 11, 56, 4, 'path', false);
  h.paintRect(267, 12, 14, 3, 'bridge', false);
  h.addProp({ id: 'east_ice_c1', kind: 'frost_crystal', tx: 248, ty: 7, solid: true });
  h.addProp({ id: 'east_ice_c2', kind: 'frost_crystal', tx: 268, ty: 18, solid: true });
  h.addProp({ id: 'east_ice_pine1', kind: 'pine', tx: 244, ty: 17, solid: true, sway: true });
  h.addProp({ id: 'east_ice_pine2', kind: 'pine', tx: 263, ty: 6, solid: true, sway: true });
  h.animatedSpots.push({ id: 'east_ice_glow', kind: 'crystal_glow', tx: 248, ty: 7 });
  h.enemies.push(
    { id: 'east_ice_vg1', kind: 'void_guardian', tx: 256, ty: 12 },
    { id: 'east_ice_rg1', kind: 'ruin_guardian', tx: 280, ty: 13 }
  );

  // 5B. Arquipélago do Sol Nascente (tx 239..286, ty 24..71)
  h.paintRect(239, 24, 48, 48, 'water', true);
  h.paintEllipse(258, 46, 14, 14, 'sand', false);
  h.paintEllipse(258, 46, 9, 9, 'grass', false);
  h.paintEllipse(258, 45, 4, 4, 'flower', false);
  h.paintRect(214, 45, 42, 3, 'bridge', false);
  h.paintRect(256, 44, 5, 36, 'path', false);
  h.addProp({ id: 'sunrise_tower', kind: 'watchtower', tx: 258, ty: 40, solid: true });
  h.markSolidRect(257, 39, 3, 2, true);
  h.addProp({ id: 'sunrise_cabin', kind: 'fishing_cabin', tx: 265, ty: 49, solid: true });
  h.markSolidRect(264, 48, 3, 2, true);
  h.addProp({ id: 'sunrise_boat', kind: 'rowboat', tx: 242, ty: 42, solid: false });
  h.addProp({ id: 'sunrise_palm1', kind: 'palm', tx: 251, ty: 40, solid: true, sway: true });
  h.addProp({ id: 'sunrise_palm2', kind: 'palm', tx: 266, ty: 41, solid: true, sway: true });
  h.addProp({ id: 'sunrise_lantern', kind: 'lantern', tx: 254, ty: 44, solid: true, lightRadius: 1 });
  h.interactables.push({
    id: 'chest_sunrise_atoll',
    kind: 'chest',
    tx: 261,
    ty: 48,
    label: 'Baú do Arquipélago do Sol Nascente',
    rewardCoins: 360,
    rewardItem: 'mat_ferro_eldoria',
  });
  h.enemies.push(
    { id: 'sunrise_gob1', kind: 'goblin_archer', tx: 253, ty: 49 },
    { id: 'sunrise_rg1', kind: 'ruin_guardian', tx: 262, ty: 44 }
  );

  // 5C. Forte da Fronteira Leste (tx 239..286, ty 72..174)
  h.paintRect(239, 72, 48, 103, 'grass', false);
  h.paintEllipse(260, 96, 16, 12, 'flower', false);
  h.paintEllipse(262, 148, 18, 14, 'flower', false);
  h.paintRect(222, 142, 50, 6, 'path', false); // Continue Grand Riding Highway east
  h.paintRect(222, 96, 48, 5, 'path', false);  // High Steppe Riding Track east
  h.paintRect(256, 72, 6, 108, 'path', false); // Eastern Frontier North-South Avenue
  h.paintRect(249, 134, 15, 9, 'cobble', false);
  h.addProp({ id: 'east_fort_tower', kind: 'watchtower', tx: 252, ty: 135, solid: true });
  h.markSolidRect(251, 134, 3, 2, true);
  h.addProp({ id: 'east_fort_house', kind: 'house_red', tx: 262, ty: 135, solid: true });
  h.markSolidRect(261, 134, 3, 2, true);
  h.addProp({ id: 'east_fort_tent', kind: 'tent_camp', tx: 250, ty: 149, solid: true });
  h.animatedSpots.push({ id: 'east_fort_fire', kind: 'campfire', tx: 253, ty: 149 });
  h.addProp({ id: 'east_fort_lan', kind: 'lantern', tx: 255, ty: 141, solid: true, lightRadius: 1 });
  for (const [etx, ety, ek] of [
    [244, 84, 'tree'], [274, 86, 'tree_sakura'], [276, 114, 'tree'],
    [245, 160, 'tree_sakura'], [274, 158, 'tree'], [270, 126, 'rock'],
  ] as Array<[number, number, 'tree' | 'tree_sakura' | 'rock']>) {
    if (!h.isRoadOrWater(etx, ety)) {
      h.addProp({ id: `east_frontier_${etx}_${ety}`, kind: ek, tx: etx, ty: ety, solid: true, sway: ek !== 'rock' });
    }
  }
  h.interactables.push({
    id: 'chest_east_fortress',
    kind: 'chest',
    tx: 268,
    ty: 138,
    label: 'Baú do Forte Leste',
    rewardCoins: 380,
    rewardItem: 'pot_vida_menor',
  });
  h.enemies.push(
    { id: 'ef_wolf_1', kind: 'wolf', tx: 247, ty: 102 },
    { id: 'ef_gob_1', kind: 'goblin', tx: 266, ty: 94 },
    { id: 'ef_goba_1', kind: 'goblin_archer', tx: 268, ty: 146 },
    { id: 'ef_rg_1', kind: 'ruin_guardian', tx: 260, ty: 158 },
    { id: 'ef_vg_1', kind: 'void_guardian', tx: 274, ty: 142 }
  );

  // =========================================================================
  // 6. EXTREMO SUL DE ELDORIA (tx 1..286, ty 175..214)
  // =========================================================================
  // 6A. Sul do Bosque dos Cristais (tx 1..60, ty 175..214)
  h.paintRect(1, 175, 60, 40, 'grass', false);
  h.paintEllipse(30, 192, 18, 10, 'flower', false);
  h.paintEllipse(22, 196, 8, 5, 'water', true);
  h.paintRect(22, 148, 5, 52, 'path', false); // Connects south from Bosque dos Cristais
  h.paintRect(18, 194, 14, 3, 'bridge', false);
  h.paintRect(24, 192, 92, 5, 'path', false); // Deep Southern Crossway
  for (const [cx, cy, ck] of [
    [12, 182, 'tree_sakura'], [38, 182, 'tree_sakura'], [14, 204, 'crystal_violet'],
    [42, 202, 'crystal_violet'], [48, 186, 'tree'],
  ] as Array<[number, number, 'tree_sakura' | 'tree' | 'crystal_violet']>) {
    if (!h.isRoadOrWater(cx, cy)) {
      h.addProp({ id: `deep_cgrove_${cx}_${cy}`, kind: ck, tx: cx, ty: cy, solid: true, sway: ck !== 'crystal_violet' });
    }
  }
  h.enemies.push(
    { id: 'dcg_wolf_1', kind: 'wolf', tx: 28, ty: 184 },
    { id: 'dcg_vg_1', kind: 'void_guardian', tx: 36, ty: 198 }
  );

  // 6B. Terras Vulcânicas Profundas (tx 61..175, ty 175..214)
  h.paintRect(61, 175, 115, 40, 'volcanic', false);
  h.paintEllipse(98, 194, 12, 6, 'lava', true);
  h.paintEllipse(148, 194, 11, 6, 'lava', true);
  h.paintRect(96, 188, 5, 13, 'bridge', false);
  h.paintRect(146, 188, 5, 13, 'bridge', false);
  h.paintRect(83, 147, 5, 50, 'path', false); // South road from Planícies de Galope West
  h.paintRect(144, 147, 5, 50, 'path', false); // South road from Planícies de Galope Center
  h.paintRect(61, 192, 126, 5, 'path', false); // Obsidian Ridge Highway
  h.addProp({ id: 'south_volc_arch', kind: 'ruin_arch', tx: 120, ty: 189, solid: true });
  h.markSolidRect(119, 188, 3, 2, true);
  h.addProp({ id: 'south_volc_spire1', kind: 'obsidian_spire', tx: 112, ty: 185, solid: true });
  h.addProp({ id: 'south_volc_spire2', kind: 'obsidian_spire', tx: 130, ty: 185, solid: true });
  h.addProp({ id: 'south_volc_spire3', kind: 'obsidian_spire', tx: 132, ty: 202, solid: true });
  h.animatedSpots.push({ id: 'south_volc_fire', kind: 'campfire', tx: 121, ty: 187 });
  h.interactables.push({
    id: 'chest_deep_volcanic',
    kind: 'chest',
    tx: 121,
    ty: 185,
    label: 'Baú das Terras Vulcânicas Profundas',
    rewardCoins: 420,
    rewardItem: 'mat_ferro_eldoria',
  });
  h.enemies.push(
    { id: 'sv_rg_1', kind: 'ruin_guardian', tx: 76, ty: 194 },
    { id: 'sv_vg_1', kind: 'void_guardian', tx: 116, ty: 196 },
    { id: 'sv_vg_2', kind: 'void_guardian', tx: 138, ty: 190 },
    { id: 'sv_rg_2', kind: 'ruin_guardian', tx: 162, ty: 195 }
  );

  // 6C. Baía dos Navegantes (tx 176..286, ty 175..214)
  h.paintRect(176, 175, 111, 40, 'sand', false);
  h.paintEllipse(196, 186, 14, 9, 'grass', false);
  h.paintEllipse(244, 188, 16, 10, 'grass', false);
  h.paintRect(194, 198, 92, 16, 'water', true);
  h.paintEllipse(232, 204, 9, 6, 'sand', false);
  h.paintEllipse(232, 204, 5, 3, 'grass', false);
  h.paintRect(172, 147, 6, 48, 'path', false); // Connects south from Estábulo de Galope
  h.paintRect(172, 191, 90, 5, 'path', false);
  h.paintRect(256, 147, 6, 49, 'path', false); // Connects south from Forte Leste
  h.paintRect(230, 195, 4, 10, 'bridge', false);
  h.addProp({ id: 'bay_cabin', kind: 'fishing_cabin', tx: 188, ty: 185, solid: true });
  h.markSolidRect(187, 184, 3, 2, true);
  h.addProp({ id: 'bay_tower', kind: 'watchtower', tx: 246, ty: 184, solid: true });
  h.markSolidRect(245, 183, 3, 2, true);
  h.addProp({ id: 'bay_boat', kind: 'rowboat', tx: 214, ty: 202, solid: false });
  h.addProp({ id: 'bay_palm1', kind: 'palm', tx: 182, ty: 190, solid: true, sway: true });
  h.addProp({ id: 'bay_palm2', kind: 'palm', tx: 238, ty: 186, solid: true, sway: true });
  h.addProp({ id: 'bay_lantern', kind: 'lantern', tx: 229, ty: 194, solid: true, lightRadius: 1 });
  h.interactables.push({
    id: 'chest_navigators_bay',
    kind: 'chest',
    tx: 232,
    ty: 204,
    label: 'Baú da Baía dos Navegantes',
    rewardCoins: 350,
    rewardItem: 'pot_vida_menor',
  });
  h.enemies.push(
    { id: 'bay_gob_1', kind: 'goblin', tx: 205, ty: 193 },
    { id: 'bay_goba_1', kind: 'goblin_archer', tx: 252, ty: 192 },
    { id: 'bay_rg_1', kind: 'ruin_guardian', tx: 268, ty: 190 }
  );
}
