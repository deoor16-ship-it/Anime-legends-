import { WorldBuildHelper } from './types';

export function buildCentralVillage(h: WorldBuildHelper): void {
  // 1. Vila Central (Vila de Valdora) inside the river island: tx 34..62, ty 17..46
  // Main sunlit dirt road cross inside the village
  h.paintRect(35, 27, 27, 4, 'path', false); // West-East main avenue
  h.paintRect(47, 17, 4, 30, 'path', false); // North-South avenue

  // Central Cobblestone Plaza (around fountain at tx 49, ty 31)
  h.paintRect(42, 24, 15, 14, 'cobble', false);

  // Flowerbeds & decorative greenery framing the plaza corners
  h.paintRect(43, 25, 2, 2, 'flower', false);
  h.paintRect(54, 25, 2, 2, 'flower', false);
  h.paintRect(43, 35, 2, 2, 'flower', false);
  h.paintRect(54, 35, 2, 2, 'flower', false);

  // Central Stone Hero Fountain Statue
  h.addProp({ id: 'valdora_fountain', kind: 'fountain', tx: 49, ty: 31, solid: true });
  h.markSolidRect(48, 30, 3, 2, true);

  // Grand Tavern / Guild Hall (North Plaza, enterable door!)
  h.addProp({ id: 'valdora_tavern', kind: 'tavern', tx: 49, ty: 22, solid: true });
  h.markSolidRect(46, 20, 7, 3, true);
  h.animatedSpots.push({ id: 'tavern_glow', kind: 'torch_glow', tx: 49, ty: 22 });
  h.interactables.push({
    id: 'tavern_door_main',
    kind: 'tavern_door',
    tx: 49,
    ty: 23,
    label: 'Entrar na Taverna de Valdora',
  });

  // Cobalt-blue Roofed Village Houses
  const houses: Array<[string, number, number]> = [
    ['house_nw', 38, 22],
    ['house_ne', 59, 22],
    ['house_sw', 39, 39],
    ['house_se', 58, 40],
  ];
  houses.forEach(([id, tx, ty]) => {
    h.addProp({ id, kind: 'house', tx, ty, solid: true });
    h.markSolidRect(tx - 2, ty - 1, 5, 2, true);
    h.animatedSpots.push({ id: `${id}_win`, kind: 'torch_glow', tx, ty });
  });

  // Market Stalls flanking the plaza
  h.addProp({ id: 'stall_red_w', kind: 'stall_red', tx: 43, ty: 27, solid: true });
  h.addProp({ id: 'stall_blue_e', kind: 'stall_blue', tx: 55, ty: 27, solid: true });

  // Borin's Forge & Training Ground (East/West plaza edges)
  h.addProp({ id: 'borin_forge', kind: 'forge', tx: 56, ty: 33, solid: true });
  h.markSolidRect(55, 32, 3, 2, true);
  h.animatedSpots.push({ id: 'forge_fire', kind: 'torch_glow', tx: 56, ty: 33 });

  h.npcs.push({ id: 'borin', name: 'Borin (Ferreiro)', tx: 54, ty: 34 });
  h.enemies.push(
    { id: 'dummy_1', kind: 'training_dummy', tx: 40, ty: 32 },
    { id: 'dummy_2', kind: 'training_dummy', tx: 42, ty: 32 }
  );

  // Valdora Chest
  h.interactables.push({
    id: 'chest_valdora',
    kind: 'chest',
    tx: 60,
    ty: 25,
    label: 'Baú de Valdora',
    rewardCoins: 90,
    rewardItem: 'mat_ferro_eldoria',
  });

  // Street Lanterns, Ornate Bridge Piers & Signposts
  const lanterns: Array<[number, number]> = [
    [36, 26], [36, 31],
    [45, 24], [53, 24],
    [45, 37], [53, 37],
    [60, 29], [60, 34],
  ];
  lanterns.forEach(([lx, ly], i) => {
    h.addProp({ id: `v_lantern_${i}`, kind: 'lantern', tx: lx, ty: ly, solid: true, lightRadius: 1 });
  });
  h.addProp({ id: 'v_pier_w_n', kind: 'bridge_pier', tx: 33, ty: 26, solid: true, lightRadius: 1 });
  h.addProp({ id: 'v_pier_w_s', kind: 'bridge_pier', tx: 33, ty: 31, solid: true, lightRadius: 1 });
  h.addProp({ id: 'v_pier_e_n', kind: 'bridge_pier', tx: 63, ty: 26, solid: true, lightRadius: 1 });
  h.addProp({ id: 'v_pier_e_s', kind: 'bridge_pier', tx: 63, ty: 34, solid: true, lightRadius: 1 });
  h.addProp({ id: 'v_sign_w', kind: 'signpost', tx: 36, ty: 25, solid: true });
  h.addProp({ id: 'v_sign_e', kind: 'signpost', tx: 61, ty: 28, solid: true });

  // Stone apron connecting East Avenue (ty 27..30) cleanly into East Bridge 5 (ty 30..33)
  h.paintRect(60, 27, 3, 7, 'cobble', false);
  h.paintRect(34, 26, 2, 5, 'cobble', false);
  h.paintRect(38, 17, 4, 2, 'cobble', false);
  h.paintRect(47, 17, 4, 2, 'cobble', false);
  h.paintRect(47, 45, 4, 2, 'cobble', false);

  // Fortified Kingdom Curtain Wall surrounding Vila de Valdora (tx 34..62, ty 17..46)
  const bastionSet = new Set<string>([
    '34,17', '62,17', '34,46', '62,46', // 4 Corner Bastion Towers
    '34,22', '34,38', '62,22', '62,39', // Flanking curtain bastions
    '56,17', '41,46', '56,46',
  ]);
  for (const key of bastionSet) {
    const [bx, by] = key.split(',').map(Number);
    h.paintRect(bx, by, 1, 1, 'cobble', true);
    h.addProp({ id: `fortress_tower_${bx}_${by}`, kind: 'fortress_tower', tx: bx, ty: by, solid: true });
  }

  // North Curtain Wall (ty = 17) leaving NW Postern (tx 38..41) & North Avenue (tx 47..50) open
  for (let tx = 35; tx <= 61; tx++) {
    if ((tx >= 38 && tx <= 41) || (tx >= 47 && tx <= 50)) continue;
    h.paintRect(tx, 17, 1, 1, 'cobble', true);
    if (!bastionSet.has(`${tx},17`) && (tx % 2 === 0 || tx === 37 || tx === 42 || tx === 46 || tx === 51 || tx === 61)) {
      h.addProp({ id: `fwall_n_${tx}`, kind: 'fortress_wall_h', tx, ty: 17, solid: true });
    }
  }
  // South Curtain Wall (ty = 46) leaving South Bridge 6 (tx 47..50) open
  for (let tx = 35; tx <= 61; tx++) {
    if (tx >= 47 && tx <= 50) continue;
    h.paintRect(tx, 46, 1, 1, 'cobble', true);
    if (!bastionSet.has(`${tx},46`) && (tx % 2 === 0 || tx === 46 || tx === 51 || tx === 61)) {
      h.addProp({ id: `fwall_s_${tx}`, kind: 'fortress_wall_h', tx, ty: 46, solid: true });
    }
  }
  // West Curtain Wall (tx = 34) leaving West Bridge 1 (ty 26..30) open
  for (let ty = 18; ty <= 45; ty++) {
    if (ty >= 26 && ty <= 30) continue;
    h.paintRect(34, ty, 1, 1, 'cobble', true);
    if (!bastionSet.has(`34,${ty}`) && (ty % 2 === 0 || ty === 25 || ty === 31 || ty === 45)) {
      h.addProp({ id: `fwall_w_${ty}`, kind: 'fortress_wall_v', tx: 34, ty, solid: true });
    }
  }
  // East Curtain Wall (tx = 62) leaving East Bridge 5 (ty 28..33) open
  for (let ty = 18; ty <= 45; ty++) {
    if (ty >= 28 && ty <= 33) continue;
    h.paintRect(62, ty, 1, 1, 'cobble', true);
    if (!bastionSet.has(`62,${ty}`) && (ty % 2 === 0 || ty === 27 || ty === 34 || ty === 45)) {
      h.addProp({ id: `fwall_e_${ty}`, kind: 'fortress_wall_v', tx: 62, ty, solid: true });
    }
  }

  // Walkable Monumental Gatehouses spanning the kingdom bridges
  h.addProp({ id: 'fortress_gate_w', kind: 'fortress_gate_v', tx: 34, ty: 28, solid: false });
  h.addProp({ id: 'fortress_gate_e', kind: 'fortress_gate_v', tx: 62, ty: 31, solid: false });
  h.addProp({ id: 'fortress_gate_nw', kind: 'fortress_gate_h', tx: 39, ty: 17, solid: false });
  h.addProp({ id: 'fortress_gate_n', kind: 'fortress_gate_h', tx: 48, ty: 17, solid: false });
  h.addProp({ id: 'fortress_gate_s', kind: 'fortress_gate_h', tx: 48, ty: 46, solid: false });
  h.animatedSpots.push(
    { id: 'fgate_w_glow', kind: 'torch_glow', tx: 34, ty: 28 },
    { id: 'fgate_e_glow', kind: 'torch_glow', tx: 62, ty: 31 },
    { id: 'fgate_s_glow', kind: 'torch_glow', tx: 48, ty: 46 }
  );

  // Lush Oak, Evergreen & Sakura Cherry Blossom Trees inside village lawns (avoiding roads/plaza)
  const vTrees: Array<[number, number, 'tree' | 'pine' | 'tree_sakura']> = [
    [36, 19, 'tree'],
    [43, 19, 'tree_sakura'],
    [55, 19, 'tree_sakura'],
    [61, 19, 'pine'],
    [36, 43, 'tree_sakura'],
    [61, 44, 'tree'],
    [43, 44, 'pine'],
    [54, 44, 'tree_sakura'],
  ];
  vTrees.forEach(([tx, ty, variant], i) => {
    if (!h.isRoadOrWater(tx, ty)) {
      h.addProp({ id: `v_tree_${i}`, kind: variant, tx, ty, solid: true, sway: true });
    }
  });

  // Wandering Villagers strolling in Vila Central
  h.ambientActors.push(
    { id: 'villager_1', kind: 'villager_a', tx: 46, ty: 29, patrolRadiusPx: 54 },
    { id: 'villager_2', kind: 'villager_b', tx: 52, ty: 33, patrolRadiusPx: 48 },
    { id: 'villager_3', kind: 'villager_a', tx: 45, ty: 35, patrolRadiusPx: 44 }
  );
}
