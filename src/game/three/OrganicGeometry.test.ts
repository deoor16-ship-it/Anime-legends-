import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  createAnatomicalTorsoGeometry,
  createCurvedHairStrandGeometry,
  createDrapedClothGeometry,
  createFoliageCanopyClusterGeometry,
  createOrganicHeadGeometry,
  createOrganicLatheGeometry,
  createOrganicSlimeGeometry,
  createOrganicTrunkGeometry,
  createOverhangingRoofGeometry,
  createSculptedBootGeometry,
  createSculptedRockGeometry,
} from './OrganicGeometry';

function assertGeometryValid(geo: THREE.BufferGeometry, minVerts = 12): void {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  assert.ok(pos && pos.count >= minVerts, `expected >= ${minVerts} vertices, got ${pos?.count}`);
  assert.ok(norm && norm.count === pos.count, 'normals must match vertex count');
  for (let i = 0; i < pos.count; i++) {
    assert.ok(Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)));
    const nx = norm.getX(i);
    const ny = norm.getY(i);
    const nz = norm.getZ(i);
    assert.ok(Number.isFinite(nx) && Number.isFinite(ny) && Number.isFinite(nz));
    const nLen = Math.hypot(nx, ny, nz);
    assert.ok(nLen > 0.1, `normal at vertex ${i} should be non-degenerate`);
  }
  geo.dispose();
}

test('Organic character geometry builders produce smooth, finite, multi-vertex meshes', () => {
  assertGeometryValid(
    createOrganicLatheGeometry([
      [0.05, 0],
      [0.08, 0.1],
      [0.06, 0.22],
    ]),
    30
  );
  const torso = createAnatomicalTorsoGeometry(0.32, 0.44, 0.25, 0.48);
  torso.computeBoundingBox();
  assert.ok(torso.boundingBox!.min.y >= -0.01 && torso.boundingBox!.max.y <= 0.5);
  assertGeometryValid(torso, 80);

  const head = createOrganicHeadGeometry(0.24, 0.72, 0.04);
  assertGeometryValid(head, 120);

  const strand = createCurvedHairStrandGeometry(0.28, 0.05, 0.025, 0.04);
  assertGeometryValid(strand, 30);

  const cloth = createDrapedClothGeometry(0.34, 0.5, 0.52);
  assertGeometryValid(cloth, 60);

  const boot = createSculptedBootGeometry(0.145, 0.088, 0.23);
  assertGeometryValid(boot, 40);
});

test('Organic creature and environment builders produce grounded sculpted meshes', () => {
  const rockA = createSculptedRockGeometry(7, 0.5, 2);
  const rockB = createSculptedRockGeometry(19, 0.5, 2);
  assert.notEqual(rockA.attributes.position.getX(3), rockB.attributes.position.getX(3));
  assertGeometryValid(rockA, 60);
  assertGeometryValid(rockB, 60);

  const slime = createOrganicSlimeGeometry(0.48, 0.72);
  slime.computeBoundingBox();
  assert.ok(slime.boundingBox!.min.y >= -0.05 && slime.boundingBox!.max.y > 0.65);
  assertGeometryValid(slime, 80);

  const trunk = createOrganicTrunkGeometry(0.24, 0.11, 1.65);
  trunk.computeBoundingBox();
  assert.ok(Math.abs(trunk.boundingBox!.min.y) < 0.01);
  assertGeometryValid(trunk, 60);

  assertGeometryValid(createFoliageCanopyClusterGeometry(3, 0.72), 60);
  assertGeometryValid(createOverhangingRoofGeometry(3.2, 1.2, 2.2), 30);
});
