import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { placeFoot } from './LegIk';

test('o pé chega ao degrau e o joelho dobra para a frente', () => {
  const root = new THREE.Group();
  const thigh = new THREE.Object3D();
  const shin = new THREE.Object3D();
  const foot = new THREE.Object3D();
  thigh.position.set(0, 1, 0);
  shin.position.set(0, -0.5, 0);
  foot.position.set(0, -0.5, 0);
  root.add(thigh);
  thigh.add(shin);
  shin.add(foot);
  const target = new THREE.Vector3(0, 0.2, 0);
  placeFoot(thigh, shin, foot, target, new THREE.Vector3(0, 0, 1));
  root.updateMatrixWorld(true);
  assert.ok(foot.getWorldPosition(new THREE.Vector3()).distanceTo(target) < 1e-3);
  assert.ok(shin.getWorldPosition(new THREE.Vector3()).z > 0.1);
});
