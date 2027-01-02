// Separa do pacote CC0 "Universal Animation Library 2" (Quaternius) só o esqueleto e os clipes usados.
// Uso: node tools/anim/pack_ual2.mjs <UAL2_Standard.glb>   (precisa de @gltf-transform/core e functions)
import { NodeIO } from '@gltf-transform/core';
import { prune, resample } from '@gltf-transform/functions';

const KEEP = [
  'Sword_Regular_A', 'Sword_Regular_B', 'Sword_Regular_C', 'Sword_Block', 'Shield_OneShot', 'Sword_Dash',
  'NinjaJump_Start', 'NinjaJump_Idle_Loop', 'NinjaJump_Land', 'Slide_Start', 'Slide_Loop', 'Slide_Exit',
  'Consume', 'Chest_Open', 'LayToIdle', 'Hit_Knockback', 'Idle_FoldArms_Loop', 'Yes',
];

const io = new NodeIO();
const doc = await io.read(process.argv[2]);
const root = doc.getRoot();
for (const animation of root.listAnimations()) {
  if (KEEP.includes(animation.getName())) continue;
  animation.listChannels().forEach((c) => c.dispose());
  animation.listSamplers().forEach((s) => s.dispose());
  animation.dispose();
}
root.listMeshes().forEach((m) => m.dispose());
root.listSkins().forEach((s) => s.dispose());
await doc.transform(resample(), prune({ keepLeaves: true }));
await io.write('public/models/anim/ual2.glb', doc);
console.log(root.listAnimations().length, 'clipes');
