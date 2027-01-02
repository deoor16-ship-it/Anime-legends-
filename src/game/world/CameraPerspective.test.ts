import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampCameraZoom,
  clampFirstPersonPitch,
  computeShoulderCameraRig,
  computeCameraLookAheadOffset,
  computeFirstPersonCameraRig,
  cycleCameraMode,
  intersectRayWithHorizontalPlane,
  normalizeCameraMode,
  resolveEffectiveDeviceMode,
  resolveShowTouchControls,
  shouldUseFreeMouseLook,
} from './CameraPerspective';

test('third person camera sits behind and over the LEFT shoulder', () => {
  // yaw 0 olha para +Z; a esquerda do herói é +X
  const rig = computeShoulderCameraRig(10, 0, 20, 0, -0.2, 1.42);
  assert.ok(rig.position.x > 10.4, 'camera is left of the hero');
  assert.ok(rig.position.z < 17.5, 'camera is behind the hero');
  assert.ok(rig.position.y > 1.45 && rig.position.y < 3, 'just above the shoulder');
  assert.ok(rig.lookAt.z > 25, 'looks forward');
});

test('third person camera turns a full circle with yaw', () => {
  const back = computeShoulderCameraRig(10, 0, 20, Math.PI, -0.2, 1.42);
  assert.ok(back.position.z > 23 && back.position.x < 9.6);
});

test('zoom and wall pull-in shorten the camera distance', () => {
  assert.equal(clampCameraZoom(0.2), 0.85);
  assert.equal(clampCameraZoom(4.0), 2.15);
  const dist = (zoom: number, scale = 1) => 20 - computeShoulderCameraRig(10, 0, 20, 0, 0, zoom, scale).position.z;
  assert.ok(dist(2.0) < dist(0.9));
  assert.ok(dist(1.42, 0.4) < dist(1.42));
});

test('camera cycle only has third and first person and old saves migrate', () => {
  assert.equal(cycleCameraMode('third_person'), 'first_person');
  assert.equal(cycleCameraMode('first_person'), 'third_person');
  for (const old of ['angled_3d', 'front_3d', 'top_down', undefined]) assert.equal(normalizeCameraMode(old), 'third_person');
  assert.equal(normalizeCameraMode('first_person'), 'first_person');
});

test('computeFirstPersonCameraRig positions eye cleanly forward and clamps pitch so feet & weapons stay visible', () => {
  assert.ok(clampFirstPersonPitch(-2) > -1.32 && clampFirstPersonPitch(-2) < -1.1);
  assert.ok(clampFirstPersonPitch(2) < 0.7);
  const rig = computeFirstPersonCameraRig(10, 0.26, 20, Math.PI * 0.5, -0.5);
  assert.ok(rig.position.y > 1.2 && rig.position.y < 1.5);
  assert.ok(rig.lookAt.x > rig.position.x + 4, 'yaw=+PI/2 looks East (+X)');
  assert.ok(rig.lookAt.y < rig.position.y - 2, 'negative pitch aims downward to inspect feet & ground');
  assert.ok(rig.fovDeg >= 70);
});

test('intersectRayWithHorizontalPlane finds ground point and look-ahead stays bounded', () => {
  const hit = intersectRayWithHorizontalPlane(
    { x: 10, y: 8, z: 20 },
    { x: 0, y: -0.6, z: -0.8 },
    0
  );
  assert.ok(hit !== null);
  assert.equal(hit.x, 10);
  assert.ok(Math.abs(hit.z - (20 - (8 / 0.6) * 0.8)) < 1e-4);

  assert.equal(
    intersectRayWithHorizontalPlane({ x: 0, y: 5, z: 0 }, { x: 1, y: 0, z: 0 }, 0),
    null
  );

  const look = computeCameraLookAheadOffset(1, -1, 'third_person');
  assert.equal(look.x, 18);
  assert.equal(look.y, -12);
});

test('PC/Mobile settings resolve touch controls and 1st-person free mouse-look accurately', () => {
  assert.equal(resolveEffectiveDeviceMode('pc', 'auto', true), 'pc');
  assert.equal(resolveEffectiveDeviceMode('mobile', 'auto', false), 'mobile');
  assert.equal(resolveShowTouchControls('pc', 'off', true), false);
  assert.equal(resolveShowTouchControls('mobile', 'always', false), true);
  assert.equal(resolveShowTouchControls('auto', 'auto', true), true);
  assert.equal(resolveShowTouchControls('auto', 'auto', false), false);

  assert.equal(shouldUseFreeMouseLook('first_person', false, 'pc'), true);
  assert.equal(shouldUseFreeMouseLook('first_person', true, 'pc'), false);
  assert.equal(shouldUseFreeMouseLook('first_person', false, 'mobile'), false);
  assert.equal(shouldUseFreeMouseLook('third_person', false, 'pc'), true);
});

test('em tela em pé o herói continua dentro do quadro', () => {
  for (const aspect of [0.46, 0.75, 1, 16 / 9, 2.2]) {
    const rig = computeShoulderCameraRig(10, 0, 20, 0, 0, 1.42, 1, aspect);
    const depth = 20 - rig.position.z;
    const halfWidth = depth * Math.tan((rig.fovDeg * Math.PI) / 360) * aspect;
    assert.ok(Math.abs(10 - rig.position.x) < halfWidth * 0.6, `aspect ${aspect}`);
  }
  assert.deepEqual(computeShoulderCameraRig(10, 0, 20, 0, 0, 1.42), computeShoulderCameraRig(10, 0, 20, 0, 0, 1.42, 1, 2));
});
