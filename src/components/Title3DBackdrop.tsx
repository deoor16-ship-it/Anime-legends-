import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  afterSoftwareDraw,
  createBrushedMetalBumpTexture,
  createStudioEnvironment,
  detectSoftwareWebGL,
} from '../game/three/threeUtils';
import { buildWeapon3DModel } from '../game/three/Weapon3DBuilder';

export const Title3DBackdrop: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(320, container.clientWidth || window.innerWidth);
    const height = Math.max(240, container.clientHeight || window.innerHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = createStudioEnvironment(renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0, 0.35, 6.2);
    camera.lookAt(0, 0, 0);

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x3b0764, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe4b5, 2.3);
    keyLight.position.set(4, 5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.8);
    rimLight.position.set(-4, 2, -3);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const bumpTex = createBrushedMetalBumpTexture(maxAniso);

    // Anchor in the open center-right sky/ruins focal area between menu & Deoor
    const focalGroup = new THREE.Group();
    focalGroup.position.set(width > 900 ? 0.56 : 0.3, 0.24, 0);
    focalGroup.scale.setScalar(0.8);
    scene.add(focalGroup);

    // 1. Floating Primordial Crystal Core
    const crystalGeo = new THREE.OctahedronGeometry(0.68, 0);
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      metalness: 0.15,
      roughness: 0.08,
      clearcoat: 1.0,
      emissive: 0x0284c7,
      emissiveIntensity: 0.72,
    });
    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    crystal.scale.set(0.75, 1.35, 0.75);
    focalGroup.add(crystal);

    // 2. Two Tilted Orbiting Golden Rune Rings
    const ringGeo1 = new THREE.TorusGeometry(1.18, 0.025, 10, 48);
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.9,
      roughness: 0.2,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.set(1.05, 0.4, 0);
    focalGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(1.48, 0.018, 10, 48);
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      metalness: 0.75,
      roughness: 0.2,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.65,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.set(-0.85, -0.5, 0.3);
    focalGroup.add(ring2);

    // 3. Deoor's Signature Twin Blades Orbiting the Crystal
    const twinWeapons = buildWeapon3DModel('wpn_dual_ruptura', 'Espadas Duplas', bumpTex);
    twinWeapons.root.scale.setScalar(0.86);
    twinWeapons.root.position.set(0, -0.15, 0.45);
    twinWeapons.root.rotation.z = 0.28;
    focalGroup.add(twinWeapons.root);

    // 4. Instanced Golden & Cyan Aether Motes
    const moteCount = 36;
    const moteGeo = new THREE.OctahedronGeometry(0.035, 0);
    const moteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    const dummy = new THREE.Object3D();
    const colorScratch = new THREE.Color();
    for (let i = 0; i < moteCount; i++) {
      const a = (i / moteCount) * Math.PI * 2;
      const r = 1.1 + (i % 5) * 0.34;
      dummy.position.set(Math.cos(a) * r, ((i % 7) - 3) * 0.35, Math.sin(a) * r);
      dummy.scale.setScalar(0.7 + (i % 3) * 0.3);
      dummy.updateMatrix();
      motes.setMatrixAt(i, dummy.matrix);
      motes.setColorAt(i, colorScratch.setHex(i % 2 === 0 ? 0x38bdf8 : 0xfde047));
    }
    motes.instanceMatrix.needsUpdate = true;
    if (motes.instanceColor) motes.instanceColor.needsUpdate = true;
    motes.computeBoundingSphere();
    focalGroup.add(motes);

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTs = performance.now();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      crystal.rotation.y += dt * 0.65;
      crystal.position.y = Math.sin(now * 0.0018) * 0.12;
      ring1.rotation.z += dt * 0.48;
      ring2.rotation.z -= dt * 0.36;
      twinWeapons.root.rotation.y += dt * 0.55;
      twinWeapons.root.position.y = -0.15 + Math.cos(now * 0.002) * 0.08;
      motes.rotation.y -= dt * 0.22;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterSoftwareDraw(renderer, tick, (id) => {
          timerId = id;
        });
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) renderer.compile(scene, camera);
    tick();

    const onResize = () => {
      if (disposed || !container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      focalGroup.position.x = w > 900 ? 0.56 : 0.3;
      renderer.render(scene, camera);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      twinWeapons.dispose();
      crystalGeo.dispose();
      crystalMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      bumpTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="title-3d-backdrop"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10"
    />
  );
};
