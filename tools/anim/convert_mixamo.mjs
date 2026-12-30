/**
 * Converte animações FBX do Mixamo em JSON leve para os heróis VRM.
 * Uso: node tools/anim/convert_mixamo.mjs <pasta com Running.fbx, Run_With_Sword.fbx, Turn_To_Running.fbx, Running_1.fbx>
 * Os FBX originais não vão para o repositório.
 */
import fs from 'fs';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
globalThis.self = globalThis;
globalThis.window = globalThis;

const BONES = { Hips: 'hips', Spine: 'spine', Spine1: 'chest', Spine2: 'upperChest', Neck: 'neck', Head: 'head' };
for (const [s, side] of [['Left', 'left'], ['Right', 'right']])
  for (const [from, to] of [['Shoulder', 'Shoulder'], ['Arm', 'UpperArm'], ['ForeArm', 'LowerArm'], ['Hand', 'Hand'], ['UpLeg', 'UpperLeg'], ['Leg', 'LowerLeg'], ['Foot', 'Foot'], ['ToeBase', 'Toes']])
    BONES[s + from] = side + to;

/** corte (s), duração final e como anular o giro do corpo: o jogo é quem vira o personagem */
const JOBS = {
  run: { file: 'Running' },
  run_sword: { file: 'Run_With_Sword' },
  start: { file: 'Turn_To_Running', from: 0.66, to: 1.66, heading: 'each' },
  roll: { file: 'Running_1', from: 0.55, to: 2.25, heading: 'travel' },
};

const dir = process.argv[2];
const UP = new THREE.Vector3(0, 1, 0);
for (const [name, job] of Object.entries(JOBS)) {
  const path = fs.readdirSync(dir).find((f) => f.replace(/^[0-9a-f]{8}-/, '') === `${job.file}.fbx`);
  const buf = fs.readFileSync(`${dir}/${path}`);
  const model = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
  const clip = model.animations.find((a) => a.duration > 0);
  // há ossos duplicados (um por malha): vale o primeiro, que é o que o mixer anima
  const nodes = {};
  model.traverse((o) => {
    const key = o.name.replace('mixamorig', '');
    if (o.isBone && BONES[key] && !nodes[key]) nodes[key] = o;
  });
  model.updateMatrixWorld(true);
  const rest = {};
  for (const [key, node] of Object.entries(nodes))
    rest[key] = { inv: node.getWorldQuaternion(new THREE.Quaternion()).invert(), parent: node.parent.getWorldQuaternion(new THREE.Quaternion()) };
  const hipsRest = nodes.Hips.getWorldPosition(new THREE.Vector3()).y;
  const armDir = nodes.LeftForeArm.getWorldPosition(new THREE.Vector3()).sub(nodes.LeftArm.getWorldPosition(new THREE.Vector3())).normalize();
  if (armDir.x < 0.95) throw new Error(`${path}: a pose de repouso não é T (braço ${armDir.toArray()})`);

  const mixer = new THREE.AnimationMixer(model);
  mixer.clipAction(clip).play();
  const hipsAt = (t) => {
    mixer.setTime(t);
    model.updateMatrixWorld(true);
    return nodes.Hips.getWorldPosition(new THREE.Vector3());
  };
  const from = job.from ?? 0;
  const to = Math.min(job.to ?? clip.duration, clip.duration - 1e-4);
  const travel = hipsAt(to).sub(hipsAt(from));
  const travelYaw = Math.atan2(travel.x, travel.z);
  const frames = Math.round((to - from) * 30) + 1;
  const rot = Object.fromEntries(Object.keys(nodes).map((k) => [BONES[k], []]));
  const hips = [];
  for (let i = 0; i < frames; i++) {
    const p = hipsAt(from + ((to - from) * i) / (frames - 1));
    let yaw = 0;
    if (job.heading === 'travel') yaw = travelYaw;
    if (job.heading === 'each') {
      const across = nodes.LeftUpLeg.getWorldPosition(new THREE.Vector3()).sub(nodes.RightUpLeg.getWorldPosition(new THREE.Vector3()));
      yaw = Math.atan2(-across.z, across.x);
    }
    const unturn = new THREE.Quaternion().setFromAxisAngle(UP, -yaw);
    for (const [key, node] of Object.entries(nodes)) {
      // rotação em relação à pose T, no espaço do mundo
      const q = node.quaternion.clone().premultiply(rest[key].parent).multiply(rest[key].inv);
      if (key === 'Hips') q.premultiply(unturn);
      rot[BONES[key]].push(...q.toArray().map((v) => +v.toFixed(4)));
    }
    hips.push(+(p.y / hipsRest).toFixed(4));
  }
  const out = { duration: +(to - from).toFixed(3), rot, hips };
  fs.writeFileSync(`public/models/anim/mixamo/${name}.json`, JSON.stringify(out));
  console.log(name, out.duration, frames, 'quadros', Object.keys(rot).length, 'ossos, quadril', Math.min(...hips), Math.max(...hips));
}
