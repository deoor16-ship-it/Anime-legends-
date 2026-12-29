import { WorldBuildHelper } from './types';

export function buildEnchantedForest(h: WorldBuildHelper): void {
  // 1. Sunlit Dirt Trails connecting NW Ruin Arch -> Awakening Glade -> West Village Bridge & SW Outpost
  // NW Ancient Ruin Plaza & Trail
  h.paintRect(13, 6, 12, 8, 'ruin', false);
  h.paintRect(23, 10, 4, 19, 'path', false); // North Wolf Trail -> Awakening Glade
  h.paintRect(7, 10, 18, 4, 'path', false);  // NW West Forest path -> Ruin Plaza
  h.paintRect(26, 10, 16, 3, 'path', false); // Path to North-West Footbridge

  // Awakening Glade Trail (right beside Pier & West Village Bridge!)
  h.paintRect(23, 25, 7, 5, 'path', false);

  // Path South over Outflow Bridge -> SW Outpost Ruins & Slime Meadow
  h.paintRect(25, 30, 4, 18, 'path', false);
  h.paintRect(14, 45, 14, 4, 'path', false);
  h.paintRect(10, 50, 14, 12, 'path', false);
  h.paintRect(23, 56, 14, 4, 'path', false); // Connects east across Bridge 4 to Farms

  // 2. Awakening Glade Landmarks & NPCs (right next to playerSpawn at 26, 27)
  h.interactables.push({
    id: 'awakening_stone',
    kind: 'awakening_stone',
    tx: 24,
    ty: 25,
    label: 'Cristal da Ruptura (Despertar Stand)',
  });
  h.animatedSpots.push({ id: 'awakening_glow', kind: 'crystal_glow', tx: 24, ty: 25 });
  h.npcs.push({ id: 'lyra', name: 'Lyra', tx: 28, ty: 26 });

  // NW Ancient Mossy Ruin Archway (with Cyan Portal glow & Treasure Chest)
  h.addProp({ id: 'nw_ruin_arch', kind: 'ruin_arch', tx: 18, ty: 8, solid: true });
  h.markSolidRect(17, 7, 3, 2, true);
  h.animatedSpots.push({ id: 'nw_ruin_glow', kind: 'crystal_glow', tx: 18, ty: 8 });
  h.addProp({ id: 'nw_pillar_l', kind: 'pillar', tx: 14, ty: 10, solid: true });
  h.addProp({ id: 'nw_pillar_r', kind: 'pillar', tx: 22, ty: 10, solid: true });
  h.interactables.push({
    id: 'chest_forest',
    kind: 'chest',
    tx: 21,
    ty: 7,
    label: 'Baú da Floresta',
    rewardCoins: 60,
    rewardItem: 'pot_vida_menor',
  });

  // Explorador Kael along North Wolf Trail
  h.npcs.push({ id: 'explorer', name: 'Explorador Kael', tx: 31, ty: 9 });

  // SW Ruined Stone Outpost Tower, Campfire & Tent (matches bottom-left of reference!)
  h.paintRect(7, 49, 10, 11, 'ruin', false);
  h.addProp({ id: 'sw_ruin_tower', kind: 'ruin_tower', tx: 9, ty: 52, solid: true });
  h.markSolidRect(7, 50, 4, 3, true);
  h.addProp({ id: 'sw_tent_camp', kind: 'tent_camp', tx: 14, ty: 55, solid: true });
  h.animatedSpots.push({ id: 'sw_campfire', kind: 'campfire', tx: 13, ty: 54 });

  // 3. Varied Lush Trees, Pine Trees, Mushrooms, Bushes & Rocks
  for (let x = 2; x < 42; x += 3) {
    h.addTree(`f_top_${x}`, x, 2, x % 2 === 0 ? 'tree' : 'pine');
  }
  for (let y = 5; y < 68; y += 4) {
    h.addTree(`f_left_${y}`, 2, y, y % 8 === 1 ? 'pine' : 'tree');
  }
  for (let x = 4; x < 35; x += 4) {
    h.addTree(`f_bot_${x}`, x, 68, x % 8 === 0 ? 'pine' : 'tree');
  }

  const groveCoords: Array<[number, number, 'tree' | 'pine']> = [
    [6, 6, 'tree'], [9, 8, 'pine'], [27, 6, 'tree'], [34, 6, 'pine'], [39, 7, 'tree'],
    [6, 17, 'tree'], [12, 18, 'pine'], [18, 17, 'tree'], [20, 20, 'pine'], [28, 17, 'tree'],
    [28, 22, 'pine'], [5, 43, 'tree'], [10, 44, 'pine'], [18, 42, 'tree'], [21, 43, 'pine'],
    [21, 63, 'tree'], [28, 63, 'pine'], [33, 64, 'tree'],
  ];
  groveCoords.forEach(([tx, ty, variant], i) => h.addTree(`fgrove_${i}`, tx, ty, variant));

  // Mushrooms, Bushes & Mossy Boulders
  const detailProps: Array<[number, number, 'mushroom' | 'bush' | 'rock']> = [
    [21, 14, 'mushroom'], [15, 19, 'mushroom'], [22, 34, 'mushroom'], [16, 43, 'mushroom'],
    [8, 14, 'bush'], [20, 25, 'bush'], [28, 34, 'bush'], [20, 49, 'bush'], [32, 60, 'bush'],
    [11, 14, 'rock'], [27, 14, 'rock'], [19, 46, 'rock'], [29, 44, 'rock'],
  ];
  detailProps.forEach(([tx, ty, kind], i) => {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `f_det_${i}`, kind, tx, ty, solid: kind === 'rock' });
    }
  });

  // Forest Lanterns & Signposts
  h.addProp({ id: 'f_lantern_1', kind: 'lantern', tx: 23, ty: 24, solid: true, lightRadius: 1 });
  h.addProp({ id: 'f_lantern_2', kind: 'lantern', tx: 29, ty: 31, solid: true, lightRadius: 1 });
  h.addProp({ id: 'f_sign_1', kind: 'signpost', tx: 27, ty: 24, solid: true });

  // 4. Forest Enemies (Slimes in South Meadow + Wolves in North Trail)
  h.enemies.push(
    { id: 'slime_1', kind: 'slime', tx: 18, ty: 53 },
    { id: 'slime_2', kind: 'slime', tx: 21, ty: 56 },
    { id: 'slime_3', kind: 'slime', tx: 17, ty: 59 },
    { id: 'slime_4', kind: 'slime', tx: 24, ty: 60 },
    { id: 'wolf_1', kind: 'wolf', tx: 11, ty: 12 },
    { id: 'wolf_2', kind: 'wolf', tx: 16, ty: 14 },
    { id: 'wolf_3', kind: 'wolf', tx: 25, ty: 15 },
    { id: 'wolf_4', kind: 'wolf', tx: 29, ty: 11 },
    { id: 'wolf_5', kind: 'wolf', tx: 34, ty: 10 }
  );
}
