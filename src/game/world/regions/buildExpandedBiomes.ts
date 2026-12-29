import { WorldBuildHelper } from './types';

export function buildExpandedBiomes(h: WorldBuildHelper): void {
  // =========================================================================
  // 1. REGIÃO CONGELADA — Picos Glaciais (NE: tx 98..138, ty 1..24)
  // =========================================================================
  h.paintRect(99, 1, 40, 23, 'snow', false);
  // Mountain border peaks (solid upper rim)
  h.paintRect(99, 1, 40, 3, 'cliff', true);
  h.paintRect(136, 3, 3, 21, 'cliff', true);
  // Frozen glacial lake (solid water/ice edges) & walkable ice bridge
  h.paintEllipse(122, 12, 8, 5, 'ice', false);
  h.paintRect(114, 15, 6, 3, 'water', true);
  h.paintRect(115, 13, 4, 2, 'bridge', false);

  // Open mountain pass from Montanhas e Cavernas (tx 92..106, ty 8..12)
  h.paintRect(93, 8, 14, 4, 'path', false);
  h.paintRect(105, 8, 12, 5, 'ice', false);
  h.paintRect(112, 12, 4, 15, 'path', false); // Pass south into Deserto

  // Frost Crystals & Evergreens
  const frostCoords: Array<[number, number]> = [
    [104, 6], [116, 6], [130, 8], [132, 17], [107, 19],
  ];
  frostCoords.forEach(([tx, ty], i) => {
    h.addProp({ id: `frost_c_${i}`, kind: 'frost_crystal', tx, ty, solid: true });
    h.animatedSpots.push({ id: `frost_glow_${i}`, kind: 'crystal_glow', tx, ty });
  });
  const icePines: Array<[number, number]> = [
    [102, 14], [108, 16], [126, 6], [133, 12],
  ];
  icePines.forEach(([tx, ty], i) => h.addProp({ id: `ice_pine_${i}`, kind: 'pine', tx, ty, solid: true, sway: true }));

  // Templo Subterrâneo Portal (unlocks Fruta do Trovão Etéreo + Stand da Ordem!)
  h.addProp({ id: 'ice_temple_portal', kind: 'portal_dungeon', tx: 127, ty: 10, solid: true });
  h.markSolidRect(126, 8, 3, 2, true);
  h.animatedSpots.push({ id: 'ice_portal_glow', kind: 'crystal_glow', tx: 127, ty: 10 });
  h.interactables.push({
    id: 'portal_subterranean_temple',
    kind: 'dungeon_door',
    interiorKind: 'subterranean_temple',
    tx: 127,
    ty: 11,
    label: 'Entrar no Templo Subterrâneo (Trovão & Ordem)',
  });

  h.interactables.push({
    id: 'chest_frozen_peaks',
    kind: 'chest',
    tx: 131,
    ty: 19,
    label: 'Baú dos Picos Glaciais',
    rewardCoins: 240,
    rewardItem: 'arm_guardiao_divino',
  });

  h.enemies.push(
    { id: 'ice_vg_1', kind: 'void_guardian', tx: 110, ty: 10 },
    { id: 'ice_vg_2', kind: 'void_guardian', tx: 121, ty: 11 },
    { id: 'ice_rg_1', kind: 'ruin_guardian', tx: 125, ty: 16 }
  );

  // =========================================================================
  // 2. DESERTO ÁRIDO — Deserto de Solara (E: tx 98..138, ty 25..71)
  // =========================================================================
  h.paintRect(99, 25, 40, 47, 'sand', false);
  // Connect from Floresta Sombria & Campos e Fazendas
  h.paintRect(95, 30, 12, 4, 'path', false);
  h.paintRect(95, 56, 16, 4, 'path', false);
  h.paintRect(110, 25, 4, 42, 'path', false);
  h.paintRect(110, 42, 20, 4, 'path', false);

  // Oasis Lagoon in center-east desert
  h.paintEllipse(124, 48, 6, 4, 'water', true);
  h.paintRect(118, 47, 5, 2, 'bridge', false);
  h.addProp({ id: 'oasis_palm_1', kind: 'palm', tx: 119, ty: 44, solid: true, sway: true });
  h.addProp({ id: 'oasis_palm_2', kind: 'palm', tx: 130, ty: 45, solid: true, sway: true });
  h.addProp({ id: 'oasis_palm_3', kind: 'palm', tx: 128, ty: 54, solid: true, sway: true });
  h.addProp({ id: 'desert_camp_tent', kind: 'tent_desert', tx: 115, ty: 45, solid: true });
  h.animatedSpots.push({ id: 'desert_campfire', kind: 'campfire', tx: 116, ty: 48 });

  // Cactuses & Desert Rocks
  const cactusCoords: Array<[number, number]> = [
    [104, 34], [107, 46], [105, 62], [118, 33], [133, 35], [134, 58], [122, 65],
  ];
  cactusCoords.forEach(([tx, ty], i) => {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `des_cac_${i}`, kind: 'cactus', tx, ty, solid: true });
    }
  });

  // Mina Abandonada Cave Mouth (Desert NE cliff)
  h.paintRect(124, 27, 9, 3, 'cliff', true);
  h.addProp({ id: 'desert_mine_mouth', kind: 'cave_mouth', tx: 128, ty: 30, solid: true });
  h.markSolidRect(126, 28, 5, 2, true);
  h.animatedSpots.push({ id: 'mine_torch', kind: 'torch_glow', tx: 128, ty: 31 });
  h.interactables.push({
    id: 'cave_abandoned_mine',
    kind: 'cave_door',
    interiorKind: 'abandoned_mine',
    tx: 128,
    ty: 31,
    label: 'Entrar na Mina Abandonada',
  });

  // Masmorra Antiga Portal (South-East Desert Ruins)
  h.paintRect(124, 60, 10, 9, 'ruin', false);
  h.addProp({ id: 'desert_ancient_portal', kind: 'portal_dungeon', tx: 129, ty: 63, solid: true });
  h.markSolidRect(128, 61, 3, 2, true);
  h.interactables.push({
    id: 'portal_ancient_dungeon',
    kind: 'dungeon_door',
    interiorKind: 'ancient_dungeon',
    tx: 129,
    ty: 64,
    label: 'Entrar na Masmorra Antiga',
  });

  h.interactables.push({
    id: 'chest_desert_spear',
    kind: 'chest',
    tx: 133,
    ty: 48,
    label: 'Baú Solar do Deserto',
    rewardCoins: 170,
    rewardItem: 'wpn_spear_dragao',
  });

  h.enemies.push(
    { id: 'des_gob_1', kind: 'goblin', tx: 106, ty: 38 },
    { id: 'des_goba_1', kind: 'goblin_archer', tx: 120, ty: 39 },
    { id: 'des_wolf_1', kind: 'wolf', tx: 119, ty: 58 },
    { id: 'des_rg_1', kind: 'ruin_guardian', tx: 126, ty: 66 }
  );

  // =========================================================================
  // 3. ÁREA VULCÂNICA — Cratera Ignis (Sul-Centro/Leste: tx 43..138, ty 72..102)
  // =========================================================================
  h.paintRect(43, 72, 95, 31, 'volcanic', false);
  // Lava lakes and glowing fissures (solid!)
  h.paintEllipse(62, 87, 9, 4, 'lava', true);
  h.paintEllipse(96, 86, 8, 5, 'lava', true);
  h.paintEllipse(122, 89, 7, 4, 'lava', true);
  // Stone bridges crossing over lava pools
  h.paintRect(60, 82, 4, 11, 'bridge', false);
  h.paintRect(94, 80, 4, 12, 'bridge', false);

  // Connecting volcanic highways from Campos e Fazendas & Deserto
  h.paintRect(47, 67, 4, 16, 'path', false);
  h.paintRect(83, 67, 4, 16, 'path', false);
  h.paintRect(110, 66, 4, 16, 'path', false);
  h.paintRect(47, 79, 80, 4, 'path', false);
  h.paintRect(47, 93, 78, 4, 'path', false);

  // Obsidian Spires & Ember Torches
  const obCoords: Array<[number, number]> = [
    [52, 76], [73, 76], [76, 90], [107, 75], [116, 97], [131, 80],
  ];
  obCoords.forEach(([tx, ty], i) => {
    h.addProp({ id: `obs_spire_${i}`, kind: 'obsidian_spire', tx, ty, solid: true });
    h.animatedSpots.push({ id: `obs_glow_${i}`, kind: 'campfire', tx, ty });
  });

  // Câmara dos Stands Portal (Far South-East Sanctum)
  h.paintRect(122, 94, 12, 8, 'void', false);
  h.addProp({ id: 'stand_chamber_portal', kind: 'portal_dungeon', tx: 128, ty: 97, solid: true });
  h.markSolidRect(127, 95, 3, 2, true);
  h.animatedSpots.push({ id: 'stand_chamber_glow', kind: 'crystal_glow', tx: 128, ty: 97 });
  h.interactables.push({
    id: 'portal_stand_chamber',
    kind: 'dungeon_door',
    interiorKind: 'stand_chamber',
    tx: 128,
    ty: 98,
    label: 'Entrar na Câmara dos Stands (Vazio · Eclipse · Divino)',
  });

  h.interactables.push({
    id: 'chest_volcanic_magic',
    kind: 'chest',
    tx: 76,
    ty: 87,
    label: 'Baú da Cratera Ignis',
    rewardCoins: 210,
    rewardItem: 'wpn_magic_blade_eter',
  });

  h.enemies.push(
    { id: 'vol_vg_1', kind: 'void_guardian', tx: 57, ty: 81 },
    { id: 'vol_rg_1', kind: 'ruin_guardian', tx: 88, ty: 81 },
    { id: 'vol_vg_2', kind: 'void_guardian', tx: 118, ty: 82 },
    { id: 'vol_rg_2', kind: 'ruin_guardian', tx: 119, ty: 97 }
  );

  // =========================================================================
  // 4. RUÍNAS ANTIGAS DO SUL & CAVERNA COMUM (SW: tx 2..42, ty 72..102)
  // =========================================================================
  // Connect from Floresta de Eldoria South paths (tx 24..28, ty 64..74) and West Volcanic ridge
  h.paintRect(24, 65, 5, 16, 'path', false);
  h.paintRect(10, 77, 36, 4, 'path', false);
  h.paintRect(12, 82, 22, 14, 'ruin', false);

  // Sacred South Waterfall Lagoon
  h.paintEllipse(32, 92, 6, 4, 'water', true);
  h.paintRect(24, 88, 3, 9, 'bridge', false);

  // Caverna Comum Entrance (South West Cliff Wall)
  h.paintRect(6, 82, 6, 3, 'cliff', true);
  h.addProp({ id: 'sw_common_cave', kind: 'cave_mouth', tx: 9, ty: 85, solid: true });
  h.markSolidRect(7, 83, 4, 2, true);
  h.interactables.push({
    id: 'cave_common_door',
    kind: 'cave_door',
    interiorKind: 'common_cave',
    tx: 9,
    ty: 86,
    label: 'Entrar na Caverna Sombria do Sul',
  });

  h.addProp({ id: 'sr_pillar_1', kind: 'pillar', tx: 15, ty: 85, solid: true });
  h.addProp({ id: 'sr_pillar_2', kind: 'pillar', tx: 29, ty: 85, solid: true });
  h.addProp({ id: 'sr_arch_1', kind: 'ruin_arch', tx: 22, ty: 84, solid: true });
  h.markSolidRect(21, 83, 3, 2, true);

  h.interactables.push({
    id: 'chest_shadow_outfit',
    kind: 'chest',
    tx: 22,
    ty: 89,
    label: 'Baú das Ruínas Antigas do Sul',
    rewardCoins: 150,
    rewardItem: 'arm_manto_sombras',
  });

  h.enemies.push(
    { id: 'sr_slime_1', kind: 'slime', tx: 16, ty: 78 },
    { id: 'sr_gob_1', kind: 'goblin', tx: 19, ty: 91 },
    { id: 'sr_goba_1', kind: 'goblin_archer', tx: 20, ty: 93 }
  );
}
