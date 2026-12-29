import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aimProjectileAtNearestEnemy,
  computeArrowBallisticVz,
  computeArrowOrientation3D,
  stepBallisticProjectile,
} from './ProjectilePhysics';

test('aimProjectileAtNearestEnemy locks onto nearest living enemy in cone and skips dead ones', () => {
  const res = aimProjectileAtNearestEnemy(
    100,
    100,
    1,
    0,
    [
      { x: 160, y: 100, hp: 0 }, // dead, must ignore
      { x: 260, y: 180, hp: 45 }, // alive
      { x: 400, y: 100, hp: 90 }, // farther alive
    ],
    460
  );

  assert.equal(res.lockedOn, true);
  // Expect direction vector pointing toward (260, 180) from (100, 100)
  const expectedLen = Math.hypot(160, 80);
  assert.ok(Math.abs(res.dirX - 160 / expectedLen) < 1e-5);
  assert.ok(Math.abs(res.dirY - 80 / expectedLen) < 1e-5);
});

test('stepBallisticProjectile produces parabolic gravity arc and computeArrowOrientation3D points nose along velocity', () => {
  const vz0 = computeArrowBallisticVz(240, 480, 420);
  assert.ok(vz0 > 0, 'Initial vertical arc velocity must loft upward');

  let state = { x: 0, y: 0, z: 22, vx: 360, vy: 120, vz: vz0 };
  state = stepBallisticProjectile(state, 0.1, 420);
  assert.ok(state.x > 0 && state.y > 0 && state.z > 22);

  // Verify local +Z rotated by pitch (X) then yaw (Y) matches normalized 3D velocity vector (vx, vz, vy)
  const { yaw, pitch } = computeArrowOrientation3D(state.vx, state.vy, state.vz);
  // Rotate (0, 0, 1) around X by pitch: (0, -sin(pitch), cos(pitch))
  const rx = 0;
  const ry = -Math.sin(pitch);
  const rz = Math.cos(pitch);
  // Rotate around Y by yaw: (rx*cos + rz*sin, ry, -rx*sin + rz*cos)
  const wx = rx * Math.cos(yaw) + rz * Math.sin(yaw);
  const wy = ry;
  const wz = -rx * Math.sin(yaw) + rz * Math.cos(yaw);

  const speed3D = Math.hypot(state.vx, state.vz, state.vy);
  assert.ok(Math.abs(wx - state.vx / speed3D) < 1e-4);
  assert.ok(Math.abs(wy - state.vz / speed3D) < 1e-4);
  assert.ok(Math.abs(wz - state.vy / speed3D) < 1e-4);
});
