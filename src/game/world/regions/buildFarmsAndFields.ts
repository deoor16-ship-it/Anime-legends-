import { WorldBuildHelper } from './types';

export function buildFarmsAndFields(h: WorldBuildHelper): void {
  // South-East Campos e Fazendas (tx: 41..97, ty: 50..69)
  // Dirt Roads leading from South Village Bridge (tx 47..50, ty 51) & SW Bridge (tx 36..41, ty 56..59)
  h.paintRect(47, 51, 4, 15, 'path', false);
  h.paintRect(41, 56, 38, 4, 'path', false);
  h.paintRect(83, 56, 4, 14, 'path', false); // Farm exit lane to southern road

  // Windmill Clearing & Rotating Wooden Windmill
  h.addProp({ id: 'farm_windmill', kind: 'windmill', tx: 55, ty: 54, solid: true });
  h.markSolidRect(54, 53, 3, 2, true);
  h.animatedSpots.push({ id: 'windmill_sails', kind: 'windmill', tx: 55, ty: 54 });

  // Fenced Crop Fields (Cabbages, Carrots & Golden Wheat)
  h.paintRect(46, 61, 10, 6, 'farmland', false);
  for (let fx = 46; fx <= 55; fx += 2) {
    h.addProp({ id: `crop_fn_${fx}`, kind: 'fence_h', tx: fx, ty: 60, solid: true });
    h.addProp({ id: `crop_fs_${fx}`, kind: 'fence_h', tx: fx, ty: 67, solid: true });
  }
  for (let fy = 61; fy <= 66; fy += 2) {
    h.addProp({ id: `crop_fw_${fy}`, kind: 'fence_v', tx: 45, ty: fy, solid: true });
    h.addProp({ id: `crop_fe_${fy}`, kind: 'fence_v', tx: 56, ty: fy, solid: true });
  }

  // Red-Roofed Cozy Farmhouse + Hay Bales
  h.addProp({ id: 'farm_house', kind: 'house_red', tx: 72, ty: 54, solid: true });
  h.markSolidRect(70, 52, 5, 3, true);
  h.animatedSpots.push({ id: 'farm_win_glow', kind: 'torch_glow', tx: 72, ty: 54 });
  h.addProp({ id: 'farm_hay_1', kind: 'hay', tx: 65, ty: 54, solid: true });
  h.addProp({ id: 'farm_hay_2', kind: 'hay', tx: 77, ty: 55, solid: true });

  // Fenced Animal Pasture (with open entrance & cows/chickens!)
  for (let fx = 66; fx <= 77; fx += 2) {
    if (fx !== 70) h.addProp({ id: `past_fn_${fx}`, kind: 'fence_h', tx: fx, ty: 60, solid: true });
    h.addProp({ id: `past_fs_${fx}`, kind: 'fence_h', tx: fx, ty: 67, solid: true });
  }
  for (let fy = 61; fy <= 66; fy += 2) {
    h.addProp({ id: `past_fw_${fy}`, kind: 'fence_v', tx: 65, ty: fy, solid: true });
    h.addProp({ id: `past_fe_${fy}`, kind: 'fence_v', tx: 78, ty: fy, solid: true });
  }

  // Perimeter Farm Trees & Lanterns
  const farmTrees: Array<[number, number]> = [
    [43, 68], [59, 68], [62, 52], [86, 52], [92, 55], [94, 62], [89, 68],
  ];
  farmTrees.forEach(([tx, ty], i) => h.addTree(`farm_t_${i}`, tx, ty, i % 3 === 0 ? 'pine' : 'tree'));

  h.addProp({ id: 'farm_lantern_1', kind: 'lantern', tx: 69, ty: 56, solid: true, lightRadius: 1 });
  h.addProp({ id: 'farm_sign_1', kind: 'signpost', tx: 82, ty: 60, solid: true });

  // Ambient Farmers, Cows & Chickens!
  h.ambientActors.push(
    { id: 'farmer_1', kind: 'farmer', tx: 51, ty: 60, patrolRadiusPx: 36 },
    { id: 'cow_1', kind: 'cow', tx: 69, ty: 63, patrolRadiusPx: 34 },
    { id: 'cow_2', kind: 'cow', tx: 74, ty: 64, patrolRadiusPx: 32 },
    { id: 'chicken_1', kind: 'chicken', tx: 72, ty: 62, patrolRadiusPx: 28 },
    { id: 'chicken_2', kind: 'chicken', tx: 75, ty: 65, patrolRadiusPx: 28 }
  );
}
