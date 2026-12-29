import { WorldBuildHelper } from './types';

export function buildWaterRegion(h: WorldBuildHelper): void {
  // 1. Northern Waterfall Cliff Basin & River Source (center-north)
  h.paintRect(43, 1, 13, 6, 'cliff', true);
  h.paintRect(46, 3, 6, 4, 'water', true);
  h.paintRect(46, 7, 6, 9, 'water', true);
  h.animatedSpots.push({ id: 'waterfall_north', kind: 'waterfall', tx: 49, ty: 5 });

  // 2. River wrapping West and East around Vila Central (Vila de Valdora)
  // Upper West branch flowing around NW corner of Vila Central
  h.paintRect(31, 13, 17, 4, 'water', true);
  h.paintRect(30, 14, 4, 38, 'water', true);

  // Large Sparkling Western Lake (tx 4..22, ty 24..40)
  h.paintEllipse(13, 32, 9, 8, 'water', true);
  // Central Lake Island with lush oak tree
  h.paintEllipse(12, 31, 2.6, 2, 'grass', false);
  h.addTree('lake_island_tree', 12, 31, 'tree');

  // Lake Outflow Channel connecting Lake (tx 21) -> West River (tx 30)
  h.paintRect(20, 38, 11, 3, 'water', true);

  // Wooden Fishing Pier extending into Eastern Lake Shore + Cabin & Moored Boats
  h.paintRect(18, 32, 6, 2, 'bridge', false);
  h.paintRect(23, 29, 4, 5, 'grass', false);
  h.addProp({ id: 'fishing_cabin', kind: 'fishing_cabin', tx: 24, ty: 31, solid: true });
  h.markSolidRect(23, 30, 2, 2, true);
  h.addProp({ id: 'rowboat_1', kind: 'rowboat', tx: 17, ty: 35, solid: false });
  h.addProp({ id: 'rowboat_2', kind: 'rowboat', tx: 19, ty: 36, solid: false });
  h.animatedSpots.push({ id: 'cabin_lantern', kind: 'torch_glow', tx: 24, ty: 31 });

  // Lower River curving beneath Vila Central and flowing South to the border
  h.paintRect(30, 49, 10, 4, 'water', true);
  h.paintRect(37, 49, 4, 22, 'water', true);

  // Upper East branch wrapping East side of Vila Central
  h.paintRect(51, 13, 15, 4, 'water', true);
  h.paintRect(63, 14, 4, 36, 'water', true);
  h.paintRect(54, 47, 11, 4, 'water', true);

  // Small South-East Duck Pond in Farms region
  h.paintEllipse(81, 66, 3.2, 2.2, 'water', true);

  // 3. Wide Wooden Bridges (>= 3 tiles wide for smooth 8-dir movement)
  // Bridge 1: West Village Bridge (Awakening Glade -> Vila Central)
  h.paintRect(29, 26, 6, 4, 'bridge', false);
  // Bridge 2: North-West Footbridge (North Forest -> Vila Central)
  h.paintRect(38, 13, 4, 4, 'bridge', false);
  // Bridge 3: Pier Outflow Footbridge (Awakening Glade -> South-West Slime Meadow & Outpost)
  h.paintRect(25, 37, 4, 5, 'bridge', false);
  // Bridge 4: South-West -> Campos e Fazendas Bridge across lower river
  h.paintRect(36, 56, 6, 4, 'bridge', false);
  // Bridge 5: East Village Bridge (Vila Central -> Floresta Sombria)
  h.paintRect(62, 30, 6, 4, 'bridge', false);
  // Bridge 6: South Village Bridge (Vila Central -> Campos e Fazendas / Moinho)
  h.paintRect(47, 47, 4, 5, 'bridge', false);
}
