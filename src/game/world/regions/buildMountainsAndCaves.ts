import { WorldBuildHelper } from './types';

export function buildMountainsAndCaves(h: WorldBuildHelper): void {
  // North-East Mountains & Caves Region (tx: 57..98, ty: 1..22)
  // Snow-capped rugged peaks along far NE ridge
  h.paintRect(78, 1, 21, 5, 'snow', true);
  h.paintRect(57, 1, 22, 4, 'cliff', true);
  h.paintRect(66, 5, 32, 3, 'cliff', true);
  h.paintRect(95, 5, 4, 18, 'cliff', true);

  // Rocky cliff terrace ledges creating narrow winding mountain passes
  h.paintRect(66, 13, 14, 2, 'cliff', true);
  h.paintRect(84, 14, 12, 2, 'cliff', true);

  // Winding Mountain Dirt Paths & Stone Stairs (>= 3 tiles wide so player never gets wedged)
  h.paintRect(66, 8, 28, 4, 'path', false);  // Upper mountain plateau path
  h.paintRect(60, 8, 8, 5, 'path', false);   // Western entry from North Bridge / Waterfall ridge
  h.paintRect(52, 8, 10, 4, 'path', false);  // Bridge/cliff pass above East river!
  h.paintRect(66, 12, 5, 16, 'path', false); // Mountain stairs down toward East Village / Dark Forest
  h.paintRect(80, 11, 5, 12, 'path', false); // Right mountain pass

  // Stone Watchtower with Blue Banner (left mountain bluff)
  h.addProp({ id: 'ne_watchtower', kind: 'watchtower', tx: 73, ty: 7, solid: true });
  h.markSolidRect(72, 6, 3, 2, true);

  // Enterable Cave Mouth with Torchlight & Minecart (right cliff wall)
  h.addProp({ id: 'ne_cave_mouth', kind: 'cave_mouth', tx: 87, ty: 8, solid: true });
  h.markSolidRect(85, 6, 5, 3, true);
  h.animatedSpots.push({ id: 'cave_torch_l', kind: 'torch_glow', tx: 86, ty: 9 });
  h.animatedSpots.push({ id: 'cave_torch_r', kind: 'torch_glow', tx: 88, ty: 9 });
  h.interactables.push({
    id: 'cave_portal_main',
    kind: 'cave_door',
    tx: 87,
    ty: 9,
    label: 'Entrar na Caverna das Montanhas',
  });

  // Wooden Cliffside Guard Fences & Pine Trees
  const fenceTiles: Array<[number, number]> = [
    [68, 12], [70, 12], [74, 12], [76, 12], [86, 13], [88, 13], [90, 13],
  ];
  fenceTiles.forEach(([fx, fy], i) => {
    h.addProp({ id: `mt_fence_${i}`, kind: 'fence_h', tx: fx, ty: fy, solid: true });
  });

  const mtPines: Array<[number, number]> = [
    [59, 6], [63, 11], [69, 17], [73, 18], [77, 17], [86, 18], [92, 18],
  ];
  mtPines.forEach(([tx, ty], i) => h.addTree(`mt_pine_${i}`, tx, ty, 'pine'));

  // Mountain Rocks & Treasure Chest
  h.addProp({ id: 'mt_rock_1', kind: 'rock', tx: 78, ty: 7, solid: true });
  h.addProp({ id: 'mt_rock_2', kind: 'rock', tx: 92, ty: 10, solid: true });
  h.interactables.push({
    id: 'chest_mountain',
    kind: 'chest',
    tx: 76,
    ty: 9,
    label: 'Baú da Vigia das Montanhas',
    rewardCoins: 110,
    rewardItem: 'mat_ferro_eldoria',
  });

  // Void / Mountain Patrol Enemies
  h.enemies.push(
    { id: 'vguard_1', kind: 'void_guardian', tx: 72, ty: 11 },
    { id: 'vguard_2', kind: 'void_guardian', tx: 82, ty: 10 },
    { id: 'vguard_3', kind: 'void_guardian', tx: 90, ty: 11 }
  );
}
