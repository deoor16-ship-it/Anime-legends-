import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Volume2 } from 'lucide-react';
import { Rarity, WeaponCategory } from '../types/game';
import { soundEngine } from '../game/audio/SoundEngine';
import { getWeaponDesignSpec } from '../game/weapons/WeaponDesignSystem';
import {
  afterSoftwareDraw,
  createBrushedMetalBumpTexture,
  createContactShadowTexture,
  createRunicPedestalAlbedoTexture,
  createStudioEnvironment,
  detectSoftwareWebGL,
} from '../game/three/threeUtils';
import { buildWeapon3DModel, BuiltWeapon3D } from '../game/three/Weapon3DBuilder';

interface Weapon3DViewerProps {
  weaponId: string;
  weaponName: string;
  category: WeaponCategory;
  rarity?: Rarity;
}

export const Weapon3DViewer: React.FC<Weapon3DViewerProps> = ({
  weaponId,
  weaponName,
  category,
  rarity = 'Comum',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const swingRef = useRef<{ active: boolean; t: number; special: boolean }>({
    active: false,
    t: 0,
    special: false,
  });
  const orbitRef = useRef({
    yaw: 0.4,
    targetYaw: 0.4,
    pitch: 0.16,
    targetPitch: 0.16,
    zoom: 4.55,
    targetZoom: 4.55,
    autoSpin: true,
  });
  const requestRenderRef = useRef<() => void>(() => {});
  const weaponSwapRef = useRef<(id: string, cat: WeaponCategory, rar: Rarity) => void>(() => {});

  const spec = getWeaponDesignSpec(weaponId, category);

  // Initialize Three.js WebGL stage once per mount
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(220, container.clientWidth || 300);
    const height = Math.max(180, container.clientHeight || 220);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = createStudioEnvironment(renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 0.55, orbitRef.current.zoom);
    camera.lookAt(0, 0.15, 0);

    // 3-Point Warm/Cool Studio Lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e1b4b, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(3.2, 4.4, 3.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.45);
    rimLight.position.set(-3.4, 2.0, -3.2);
    scene.add(rimLight);

    // Beveled Runic Pedestal + Contact Shadow
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const bumpTex = createBrushedMetalBumpTexture(maxAniso);
    const pedestalTex = createRunicPedestalAlbedoTexture(maxAniso);
    const shadowTex = createContactShadowTexture();

    const pedestalGroup = new THREE.Group();
    pedestalGroup.position.set(0, -1.34, 0);
    scene.add(pedestalGroup);

    const plinthTop = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.16, 0.16, 32),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: pedestalTex,
        metalness: 0.45,
        roughness: 0.38,
      })
    );
    plinthTop.receiveShadow = true;
    pedestalGroup.add(plinthTop);

    const plinthRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.08, 0.028, 10, 36),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.9,
        roughness: 0.2,
        emissive: 0x92400e,
        emissiveIntensity: 0.35,
      })
    );
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.position.y = 0.08;
    pedestalGroup.add(plinthRing);

    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 1.8),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.095;
    pedestalGroup.add(contactShadow);

    const stageAnchor = new THREE.Group();
    stageAnchor.position.set(0, 0.04, 0);
    scene.add(stageAnchor);

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTs = performance.now();

    const requestRender = () => {
      if (!disposed) renderer.render(scene, camera);
    };
    requestRenderRef.current = requestRender;

    let currentBuilt: BuiltWeapon3D | null = null;
    const mountWeapon = (id: string, cat: WeaponCategory, rar: Rarity) => {
      if (currentBuilt) {
        stageAnchor.remove(currentBuilt.root);
        currentBuilt.dispose();
      }
      currentBuilt = buildWeapon3DModel(id, cat, bumpTex, 'shrine', rar);
      stageAnchor.add(currentBuilt.root);
      requestRender();
    };
    weaponSwapRef.current = mountWeapon;
    mountWeapon(weaponId, category, rarity);

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (orbitRef.current.autoSpin && !swingRef.current.active) {
        orbitRef.current.targetYaw += dt * 0.72;
      }

      orbitRef.current.yaw = THREE.MathUtils.damp(orbitRef.current.yaw, orbitRef.current.targetYaw, 8, dt);
      orbitRef.current.pitch = THREE.MathUtils.damp(orbitRef.current.pitch, orbitRef.current.targetPitch, 8, dt);
      orbitRef.current.zoom = THREE.MathUtils.damp(orbitRef.current.zoom, orbitRef.current.targetZoom, 8, dt);

      camera.position.set(
        Math.sin(orbitRef.current.yaw) * Math.cos(orbitRef.current.pitch) * orbitRef.current.zoom,
        0.18 + Math.sin(orbitRef.current.pitch) * orbitRef.current.zoom,
        Math.cos(orbitRef.current.yaw) * Math.cos(orbitRef.current.pitch) * orbitRef.current.zoom
      );
      camera.lookAt(0, 0.08, 0);

      if (currentBuilt) {
        currentBuilt.root.position.y = Math.sin(now * 0.0024) * 0.06;
        currentBuilt.orbitAccents.forEach((acc, i) => {
          acc.rotation.y += dt * (1.2 + i * 0.4);
          acc.rotation.z += dt * 0.5;
        });

        if (swingRef.current.active) {
          swingRef.current.t += dt * (swingRef.current.special ? 2.4 : 3.2);
          const p = swingRef.current.t;
          if (p >= 1) {
            swingRef.current.active = false;
            swingRef.current.t = 0;
            currentBuilt.swingPivot.rotation.set(0, 0, 0);
            currentBuilt.slashArcMesh.visible = false;
          } else {
            const ease = Math.sin(p * Math.PI);
            currentBuilt.swingPivot.rotation.x = ease * 0.72;
            currentBuilt.swingPivot.rotation.y = (p - 0.5) * (swingRef.current.special ? 4.8 : 2.9);
            currentBuilt.swingPivot.rotation.z = -ease * 0.55;
            currentBuilt.slashArcMesh.visible = true;
            currentBuilt.slashArcMesh.rotation.z = p * 3.8 - 1.5;
            const mat = currentBuilt.slashArcMesh.material as THREE.MeshBasicMaterial;
            mat.opacity = Math.sin(p * Math.PI) * 0.92;
          }
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterSoftwareDraw(renderer, tick, (id) => {
          timerId = id;
        });
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    const ro = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(160, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    });
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      ro.disconnect();
      if (currentBuilt) currentBuilt.dispose();
      plinthTop.geometry.dispose();
      (plinthTop.material as THREE.Material).dispose();
      plinthRing.geometry.dispose();
      (plinthRing.material as THREE.Material).dispose();
      contactShadow.geometry.dispose();
      (contactShadow.material as THREE.Material).dispose();
      bumpTex.dispose();
      pedestalTex.dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap 3D weapon cleanly when selection changes
  useEffect(() => {
    weaponSwapRef.current(weaponId, category, rarity);
  }, [weaponId, category, rarity]);

  const triggerTestAttack = (special: boolean) => {
    swingRef.current = { active: true, t: 0, special };
    if (special) {
      soundEngine.playWeaponSpecial(weaponId, category);
    } else {
      soundEngine.playWeaponAttack(weaponId, category, 1, false);
    }
  };

  const dragOrigin = useRef<{ x: number; y: number } | null>(null);

  return (
    <div className="rounded-lg border border-cyan-500/35 bg-[#070b15] p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
            Modelo 3D · Design Exclusivo
          </div>
          <div className="text-xs font-bold text-slate-100 truncate">
            {weaponName} <span className="text-slate-400 font-normal">({category})</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="test-weapon-3d-attack"
            onClick={() => triggerTestAttack(false)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-[11px] font-semibold text-white cursor-pointer"
          >
            <Volume2 className="h-3 w-3" />
            Golpe 3D
          </button>
          <button
            type="button"
            data-testid="test-weapon-3d-special"
            onClick={() => triggerTestAttack(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-500 text-[11px] font-semibold text-white cursor-pointer"
          >
            <Volume2 className="h-3 w-3" />
            Especial
          </button>
        </div>
      </div>

      <div
        ref={mountRef}
        data-testid="weapon-3d-canvas-container"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragOrigin.current = { x: e.clientX, y: e.clientY };
          orbitRef.current.autoSpin = false;
          setIsDragging(true);
        }}
        onPointerMove={(e) => {
          if (!dragOrigin.current) return;
          const dx = e.clientX - dragOrigin.current.x;
          const dy = e.clientY - dragOrigin.current.y;
          dragOrigin.current = { x: e.clientX, y: e.clientY };
          orbitRef.current.targetYaw += dx * 0.015;
          orbitRef.current.targetPitch = THREE.MathUtils.clamp(
            orbitRef.current.targetPitch + dy * 0.012,
            -0.45,
            0.75
          );
        }}
        onPointerUp={() => {
          dragOrigin.current = null;
          setIsDragging(false);
        }}
        onPointerCancel={() => {
          dragOrigin.current = null;
          setIsDragging(false);
        }}
        onWheel={(e) => {
          orbitRef.current.targetZoom = THREE.MathUtils.clamp(
            orbitRef.current.targetZoom + e.deltaY * 0.0025,
            2.8,
            6.2
          );
        }}
        className={`relative h-52 w-full rounded-md border border-slate-800 bg-[radial-gradient(circle_at_50%_40%,#131f3b_0%,#060913_85%)] overflow-hidden ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      />

      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>Arraste para girar o modelo 3D · Role para aproximar</span>
        <span className="font-mono-num text-amber-300">
          Acústica: {Math.round(spec.sound.attackFreqStart)}Hz · {spec.sound.attackOscType}
        </span>
      </div>
    </div>
  );
};
