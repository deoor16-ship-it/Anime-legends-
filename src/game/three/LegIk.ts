/** Cinemática inversa de perna (dois ossos): os pés acompanham o relevo. */
import * as THREE from 'three';

/** Onde o joelho precisa ficar para o pé alcançar `target`, dobrando na direção de `pole`. */
export function kneePosition(hip: THREE.Vector3, target: THREE.Vector3, upper: number, lower: number, pole: THREE.Vector3): THREE.Vector3 {
  const to = target.clone().sub(hip);
  const d = THREE.MathUtils.clamp(to.length(), Math.abs(upper - lower) + 1e-4, upper + lower - 1e-4);
  const axis = to.normalize();
  const along = (upper * upper - lower * lower + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along));
  const bend = pole.clone().addScaledVector(axis, -pole.dot(axis)).normalize();
  return hip.clone().addScaledVector(axis, along).addScaledVector(bend, out);
}

function aim(bone: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3): void {
  const delta = new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
  const world = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(delta);
  bone.quaternion.copy(bone.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world));
  bone.updateWorldMatrix(false, true);
}

/** Leva o pé até `target` (mundo), mantendo a inclinação que ele tinha. */
export function placeFoot(thigh: THREE.Object3D, shin: THREE.Object3D, foot: THREE.Object3D, target: THREE.Vector3, forward: THREE.Vector3): void {
  thigh.updateWorldMatrix(true, true);
  const hip = thigh.getWorldPosition(new THREE.Vector3());
  const knee = shin.getWorldPosition(new THREE.Vector3());
  const ankle = foot.getWorldPosition(new THREE.Vector3());
  const sole = foot.getWorldQuaternion(new THREE.Quaternion());
  const a = hip.distanceTo(knee);
  const b = knee.distanceTo(ankle);
  const goal = kneePosition(hip, target, a, b, forward);
  aim(thigh, knee.clone().sub(hip), goal.clone().sub(hip));
  const newKnee = shin.getWorldPosition(new THREE.Vector3());
  aim(shin, foot.getWorldPosition(new THREE.Vector3()).sub(newKnee), target.clone().sub(newKnee));
  foot.quaternion.copy(foot.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(sole));
}
