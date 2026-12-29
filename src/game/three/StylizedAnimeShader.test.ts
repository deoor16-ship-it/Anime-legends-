import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  applyStylizedAnimeOutlines,
  createAnimeInkOutlineMaterial,
  enhanceMaterialStylizedAnime,
  getAnimeCelRampTexture,
  shouldMeshReceiveAnimeOutline,
  syncAnimeOutlineFog,
} from './StylizedAnimeShader';

test('getAnimeCelRampTexture returns cached smooth-knee RGBA DataTexture', () => {
  const t1 = getAnimeCelRampTexture();
  const t2 = getAnimeCelRampTexture();
  assert.equal(t1, t2, 'cel ramp texture should be cached');
  assert.equal(t1.image.width, 16);
  assert.equal(t1.image.height, 1);
  assert.equal(t1.minFilter, THREE.LinearFilter);
});

test('createAnimeInkOutlineMaterial configures BackSide deep-indigo ink hull with world-space extrusion', () => {
  const mat = createAnimeInkOutlineMaterial({ thickness: 0.015, color: 0x181c30 });
  assert.equal(mat.side, THREE.BackSide);
  assert.equal(mat.uniforms.uThickness.value, 0.015);
  assert.ok(mat.vertexShader.includes('worldNorm'));
  assert.ok(mat.fragmentShader.includes('uFogColor'));
  mat.dispose();
});

test('applyStylizedAnimeOutlines attaches shared-geometry shells only to valid opaque silhouette meshes', () => {
  const root = new THREE.Group();
  const bodyGeo = new THREE.SphereGeometry(0.4, 8, 8);
  const tinyGeo = new THREE.SphereGeometry(0.02, 6, 6);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xcccccc });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.2 });
  const drapeMat = new THREE.MeshStandardMaterial({ color: 0xaa2222, side: THREE.DoubleSide });
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 });

  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  const tinyMesh = new THREE.Mesh(tinyGeo, bodyMat);
  const glowMesh = new THREE.Mesh(bodyGeo, glowMat);
  const drapeMesh = new THREE.Mesh(bodyGeo, drapeMat);
  const ghostMesh = new THREE.Mesh(bodyGeo, ghostMat);

  root.add(bodyMesh, tinyMesh, glowMesh, drapeMesh, ghostMesh);

  assert.equal(shouldMeshReceiveAnimeOutline(bodyMesh), true);
  assert.equal(shouldMeshReceiveAnimeOutline(tinyMesh), false);
  assert.equal(shouldMeshReceiveAnimeOutline(glowMesh), false);
  assert.equal(shouldMeshReceiveAnimeOutline(drapeMesh), false);
  assert.equal(shouldMeshReceiveAnimeOutline(ghostMesh), false);

  const mats: THREE.Material[] = [];
  const count = applyStylizedAnimeOutlines(root, mats, { thickness: 0.012 });
  assert.equal(count, 1);
  assert.equal(mats.length, 1);
  assert.equal(bodyMesh.children.length, 1);
  const shell = bodyMesh.children[0] as THREE.Mesh;
  assert.equal(shell.userData.isOutline, true);
  assert.equal(shell.geometry, bodyGeo, 'outline must reuse geometry with zero extra RAM');
  assert.equal(shell.castShadow, false);

  // Sync fog uniform propagates cleanly
  const testFog = new THREE.Color(0x112233);
  syncAnimeOutlineFog(root, testFog, 0.025);
  const outMat = shell.material as THREE.ShaderMaterial;
  assert.equal(outMat.uniforms.uFogColor.value.getHex(), 0x112233);
  assert.equal(outMat.uniforms.uFogDensity.value, 0.025);

  // Calling twice should not duplicate outlines
  assert.equal(applyStylizedAnimeOutlines(root, mats), 0);

  bodyGeo.dispose();
  tinyGeo.dispose();
  bodyMat.dispose();
  glowMat.dispose();
  drapeMat.dispose();
  ghostMat.dispose();
  mats.forEach((m) => m.dispose());
});

test('enhanceMaterialStylizedAnime safely attaches customProgramCacheKey and onBeforeCompile hook', () => {
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xcfd8e6 });
  enhanceMaterialStylizedAnime(mat, {
    rimColor: 0xcbeeff,
    rimStrength: 0.42,
    hairSheen: 0.35,
  });
  assert.ok(mat.customProgramCacheKey().includes('anime4_'));
  const fakeShader = {
    uniforms: {} as Record<string, { value: unknown }>,
    fragmentShader: 'void main() { gl_FragColor = vec4(1.0); #include <dithering_fragment> }',
  };
  mat.onBeforeCompile(fakeShader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  assert.ok(fakeShader.uniforms.uAnimeRimStrength);
  assert.ok(fakeShader.fragmentShader.includes('uAnimeHairSheen'));
  assert.ok(fakeShader.fragmentShader.includes('uAnimeShadowShift'));
  mat.dispose();
});
