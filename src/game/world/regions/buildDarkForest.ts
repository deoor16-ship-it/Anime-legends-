import { WorldBuildHelper } from './types';

export function buildDarkForest(h: WorldBuildHelper): void {
  // Mid-East Floresta Sombria & Ruínas Esquecidas & Covil do Guardião (tx: 67..98, ty: 22..49)
  // Dark violet forest floor + glowing ruins + corrupted boss arena
  h.paintRect(68, 22, 30, 27, 'dark_grass', false);
  h.paintRect(71, 26, 14, 15, 'ruin', false); // Ruínas Esquecidas
  h.paintRect(85, 25, 11, 22, 'void', false); // Covil do Guardião / Shadow Altar grounds

  // Connecting trails from East Bridge (tx 68, ty 30..34) & North Mountains pass (tx 68, ty 22..28)
  h.paintRect(67, 29, 20, 4, 'path', false);
  h.paintRect(68, 22, 4, 12, 'path', false);
  h.paintRect(76, 33, 4, 12, 'path', false);
  h.paintRect(81, 41, 10, 4, 'void', false);

  // NPC Eron near Ruins entrance
  h.npcs.push({ id: 'eron', name: 'Eron (Pesquisador)', tx: 70, ty: 33 });

  // Ruin Pillars, Ancient Mechanism, Energy Fragments & Chest
  const ruinPillars: Array<[number, number]> = [
    [72, 27], [83, 27], [72, 39], [83, 39],
  ];
  ruinPillars.forEach(([tx, ty], i) => h.addProp({ id: `ruin_p_${i}`, kind: 'pillar', tx, ty, solid: true }));

  h.interactables.push(
    { id: 'frag_1', kind: 'fragment', tx: 73, ty: 28, label: 'Fragmento de Energia' },
    { id: 'frag_2', kind: 'fragment', tx: 82, ty: 29, label: 'Fragmento de Energia' },
    { id: 'frag_3', kind: 'fragment', tx: 75, ty: 38, label: 'Fragmento de Energia' },
    { id: 'ancient_mechanism', kind: 'mechanism', tx: 78, ty: 31, label: 'Mecanismo Antigo' },
    {
      id: 'chest_ruins',
      kind: 'chest',
      tx: 82,
      ty: 38,
      label: 'Baú das Ruínas',
      rewardCoins: 140,
      rewardItem: 'arm_manto_arcano',
    },
    { id: 'flame_dungeon_portal', kind: 'flame_portal', tx: 79, ty: 44, label: 'Portal: Santuário da Chama' },
    { id: 'ancient_altar', kind: 'void_altar', tx: 93, ty: 29, label: 'Altar dos Núcleos Primordiais' }
  );

  // Purple Shadow Trees & Pulsing Violet Magic Crystals
  const voidTrees: Array<[number, number]> = [
    [70, 24], [76, 23], [84, 23], [90, 23], [96, 25],
    [69, 44], [73, 47], [86, 47], [95, 35], [95, 45],
  ];
  voidTrees.forEach(([tx, ty], i) => h.addTree(`void_t_${i}`, tx, ty, 'tree_void'));

  const crystals: Array<[number, number]> = [
    [87, 27], [95, 28], [86, 36], [94, 39], [88, 45],
  ];
  crystals.forEach(([cx, cy], i) => {
    h.addProp({ id: `crystal_v_${i}`, kind: 'crystal_violet', tx: cx, ty: cy, solid: true });
    h.animatedSpots.push({ id: `crystal_glow_${i}`, kind: 'crystal_glow', tx: cx, ty: cy });
  });

  // Enemies & World Boss (Guardião Corrompido)
  h.enemies.push(
    { id: 'gob_1', kind: 'goblin', tx: 75, ty: 33 },
    { id: 'gob_2', kind: 'goblin', tx: 81, ty: 34 },
    { id: 'goba_1', kind: 'goblin_archer', tx: 77, ty: 37 },
    { id: 'goba_2', kind: 'goblin_archer', tx: 81, ty: 37 },
    { id: 'rguard_1', kind: 'ruin_guardian', tx: 86, ty: 32 },
    { id: 'rguard_2', kind: 'ruin_guardian', tx: 86, ty: 35 },
    { id: 'boss_guardian', kind: 'boss_guardian', tx: 91, ty: 41 }
  );
}
