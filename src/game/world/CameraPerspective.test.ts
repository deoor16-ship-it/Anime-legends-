import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_MODE_PRESETS,
  clampCameraZoom,
  clampFirstPersonPitch,
  clampOrbitYawDeg,
  compute3DCameraRig,
  computeCameraLookAheadOffset,
  computeFirstPersonCameraRig,
  cycleCameraMode,
  intersectRayWithHorizontalPlane,
  resolveEffectiveDeviceMode,
  resolveShowTouchControls,
  shouldUseFreeMouseLook,
} from './CameraPerspective';

test('Default angled_3d camera sits behind, elevated, and laterally offset for true 3D depth', () => {
  const angled = CAMERA_MODE_PRESETS.angled_3d;
  assert.ok(angled.sideOffsetTiles >= 3.5, 'angled_3d must have lateral side offset');
  assert.ok(angled.heightTiles >= 8.5, 'angled_3d must have elevated distance above ground');
  assert.ok(angled.backOffsetTiles >= 12.0, 'angled_3d must sit back along +Z to frame wider view');

  const rig = compute3DCameraRig(26, 27, 0, 'angled_3d', angled.defaultZoom);
  assert.ok(rig.position.x > 29, 'camera X is laterally offset to the side');
  assert.ok(rig.position.y > 9, 'camera Y is elevated above ground plane');
  assert.ok(rig.position.z > 40, 'camera Z pulls back south of target');
  assert.equal(rig.lookAt.x, 26);
  assert.equal(rig.lookAt.z, 27);
  assert.ok(rig.lookAt.y > 0.5, 'camera looks at upright hero height rather than flat floor');
});

test('front_3d centers laterally while keeping elevated forward perspective', () => {
  const rig = compute3DCameraRig(49, 33, 0, 'front_3d', CAMERA_MODE_PRESETS.front_3d.defaultZoom);
  assert.equal(rig.position.x, 49);
  assert.ok(rig.position.y > 9.5);
  assert.ok(rig.position.z > 46);
});

test('orbit yaw rotates camera around character and clamps safely', () => {
  assert.equal(clampOrbitYawDeg(120), 48);
  assert.equal(clampOrbitYawDeg(-120), -48);

  const rigLeft = compute3DCameraRig(10, 10, 0, 'front_3d', 1.5, -30);
  const rigRight = compute3DCameraRig(10, 10, 0, 'front_3d', 1.5, 30);
  assert.ok(rigLeft.position.x < 10);
  assert.ok(rigRight.position.x > 10);
  assert.ok(rigLeft.position.z > 10 && rigRight.position.z > 10);
});

test('zoom in pulls 3D camera closer and clamps out-of-range zoom values', () => {
  assert.equal(clampCameraZoom(0.2), 0.85);
  assert.equal(clampCameraZoom(4.0), 2.15);

  const far = compute3DCameraRig(20, 20, 0, 'angled_3d', 0.9);
  const near = compute3DCameraRig(20, 20, 0, 'angled_3d', 2.0);
  const distFar = Math.hypot(far.position.x - 20, far.position.y, far.position.z - 20);
  const distNear = Math.hypot(near.position.x - 20, near.position.y, near.position.z - 20);
  assert.ok(distNear < distFar, 'higher zoom brings 3D camera closer');
});

test('cycleCameraMode rotates cleanly through angled_3d -> front_3d -> top_down -> first_person -> angled_3d', () => {
  assert.equal(cycleCameraMode('angled_3d'), 'front_3d');
  assert.equal(cycleCameraMode('front_3d'), 'top_down');
  assert.equal(cycleCameraMode('top_down'), 'first_person');
  assert.equal(cycleCameraMode('first_person'), 'angled_3d');
});

test('computeFirstPersonCameraRig positions eye cleanly forward and clamps pitch so feet & weapons stay visible', () => {
  assert.ok(clampFirstPersonPitch(-2) > -1.32 && clampFirstPersonPitch(-2) < -1.1);
  assert.ok(clampFirstPersonPitch(2) < 0.7);
  const rig = computeFirstPersonCameraRig(10, 0.26, 20, Math.PI * 0.5, -0.5);
  assert.ok(rig.position.y > 1.6 && rig.position.y < 1.9);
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

  const look = computeCameraLookAheadOffset(1, -1, 'angled_3d');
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
  assert.equal(shouldUseFreeMouseLook('angled_3d', false, 'pc'), false);
});
