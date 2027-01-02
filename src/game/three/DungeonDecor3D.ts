/** Paredes das dungeons com os modelos CC0 de Quaternius: painéis coloridos, musgo, rachaduras e objetos. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DungeonInteriorKind } from '../world/regions/types';
import { dungeonTheme, dungeonWallFaces, type WallFace } from '../world/DungeonDecor';

const NAMES = ['wall', 'wall_deco', 'banner', 'cobweb', 'skull', 'brick', 'bucket', 'vase', 'torch'] as const;
type Name = (typeof NAMES)[number];
/** Cada modelo vira uma geometria por material, pronta para instanciar. */
type Part = { geometry: THREE.BufferGeometry; name: string; color: THREE.Color };

let library: Promise<Map<Name, Part[]>> | null = null;

function loadLibrary(): Promise<Map<Name, Part[]>> {
  library ??= Promise.all(
    NAMES.map(async (name) => {
      const gltf = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/dungeon/${name}.glb`);
      gltf.scene.updateMatrixWorld(true);
      const byMaterial = new Map<string, { color: THREE.Color; list: THREE.BufferGeometry[] }>();
      gltf.scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const material = [mesh.material].flat()[0] as THREE.MeshStandardMaterial;
        const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
        geometry.deleteAttribute('uv');
        const entry = byMaterial.get(material.name) ?? { color: material.color.clone(), list: [] };
        entry.list.push(geometry);
        byMaterial.set(material.name, entry);
      });
      const parts = [...byMaterial].map(([material, { color, list }]) => ({ geometry: mergeGeometries(list)!, name: material, color }));
      return [name, parts] as [Name, Part[]];
    })
  ).then((entries) => new Map(entries));
  library.catch(() => (library = null));
  return library;
}

/** Textura transparente desenhada uma vez: tufos de musgo (ou gelo) ou uma rachadura ramificada. */
function decalTexture(kind: 'moss' | 'crack', color: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  let seed = kind === 'moss' ? 7 : 23;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (kind === 'moss') {
    const base = new THREE.Color(color);
    for (let i = 0; i < 900; i++) {
      const x = 12 + random() * 232;
      // escorre do alto e se acumula no rodapé
      const fromTop = random() < 0.25;
      const reach = 30 + 50 * Math.abs(Math.sin(x / 31));
      const y = fromTop ? random() ** 2 * reach : 250 - random() ** 2 * reach * 1.5;
      ctx.fillStyle = `#${base.clone().offsetHSL(0, 0, (random() - 0.55) * 0.18).getHexString()}`;
      ctx.beginPath();
      ctx.arc(x, y, 2 + random() * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.lineCap = 'round';
    const branch = (x: number, y: number, angle: number, width: number, steps: number) => {
      for (let i = 0; i < steps; i++) {
        angle += (random() - 0.5) * 0.9;
        const nx = x + Math.cos(angle) * 17;
        const ny = y + Math.sin(angle) * 17;
        ctx.strokeStyle = 'rgba(14,10,8,0.85)';
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        x = nx;
        y = ny;
        width = Math.max(1, width * 0.86);
        if (random() < 0.22 && steps > 4) branch(x, y, angle + (random() < 0.5 ? 1 : -1), width * 0.7, 4);
      }
    };
    branch(110 + random() * 40, 4, Math.PI / 2, 7, 12);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export interface DungeonDecor {
  group: THREE.Group;
  dispose(): void;
}

const WALL_HEIGHT = 1.62;
const LOW_HEIGHT = 0.42;

export async function buildDungeonDecor(
  tiles: ReadonlyArray<ReadonlyArray<string>>,
  kind: DungeonInteriorKind,
  origin: { x: number; z: number },
  torches: ReadonlyArray<{ tx: number; ty: number }>
): Promise<DungeonDecor> {
  const models = await loadLibrary();
  const theme = dungeonTheme(kind);
  const faces = dungeonWallFaces(tiles, kind);
  const group = new THREE.Group();
  const materials: THREE.Material[] = [];
  const disposables: Array<{ dispose(): void }> = [];
  const dummy = new THREE.Object3D();

  /** Instâncias de um modelo; `place` posiciona o dummy para cada item. */
  const spread = <T,>(name: Name, items: T[], place: (item: T) => void, tint?: (part: Part) => number | null) => {
    if (!items.length) return;
    for (const part of models.get(name)!) {
      const material = new THREE.MeshStandardMaterial({ color: tint?.(part) ?? part.color, roughness: 0.92, metalness: 0.02 });
      if (part.name === 'Fire') material.emissive.set(0xff8a1f);
      materials.push(material);
      const mesh = new THREE.InstancedMesh(part.geometry, material, items.length);
      items.forEach((item, i) => {
        dummy.position.set(0, 0, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        place(item);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      disposables.push(mesh);
      group.add(mesh);
    }
  };
  /** Ponto a `out` metros à frente da face e `along` metros para o lado. */
  const at = (f: WallFace, y: number, out: number, along = 0) => {
    const s = Math.sin(f.yaw);
    const c = Math.cos(f.yaw);
    dummy.position.set(origin.x + f.x + s * out + c * along, y, origin.z + f.z + c * out - s * along);
    dummy.rotation.y = f.yaw;
  };
  const stone = (part: Part) => (part.name === 'Wall_Highlights' ? theme.highlight : part.name === 'Wall_Dark' ? theme.joint : theme.wall);

  // painéis de blocos cobrindo cada face (o modelo tem 2 × 2 m, centrado)
  spread('wall', faces, (f) => {
    const height = f.low ? LOW_HEIGHT : WALL_HEIGHT;
    at(f, height / 2, -0.06);
    dummy.scale.set(0.5, height / 2, 0.4);
  }, stone);
  spread('wall_deco', faces.filter((f) => f.detail === 'relief'), (f) => {
    at(f, 0.86, 0.07);
    dummy.scale.set(0.5, 0.55, 0.4);
  }, stone);
  spread('banner', faces.filter((f) => f.detail === 'banner'), (f) => {
    at(f, 1.55, 0.09);
    dummy.scale.setScalar(0.42);
  }, (part) => (part.name === 'Main' ? theme.bannerColor : null));
  spread('cobweb', faces.filter((f) => f.cobweb), (f) => {
    at(f, 1.08, 0.05, f.jitter < 0.5 ? -0.22 : 0.22);
    dummy.scale.setScalar(0.55 + f.jitter * 0.2);
  });

  const floorOffset = (f: WallFace) => (f.jitter - 0.5) * 0.6;
  for (const debris of ['skull', 'brick', 'bucket'] as const) {
    spread(debris, faces.filter((f) => f.debris === debris), (f) => {
      at(f, 0, 0.2, floorOffset(f));
      dummy.rotation.y = f.yaw + (f.jitter - 0.5) * 2;
      dummy.scale.setScalar(debris === 'skull' ? 0.55 : debris === 'brick' ? 0.75 : 0.5);
    });
  }
  // o vaso do pacote vem deslocado no eixo Z
  spread('vase', faces.filter((f) => f.debris === 'vase'), (f) => {
    at(f, 0, 0.2 + 1.09 * 0.85, floorOffset(f));
    dummy.scale.setScalar(0.85);
  });
  spread('torch', [...torches], (t) => {
    dummy.position.set(origin.x + t.tx + 0.5, 0.9, origin.z + t.ty + 0.5);
    dummy.scale.setScalar(0.8);
  });

  const plane = new THREE.PlaneGeometry(0.98, WALL_HEIGHT * 0.96);
  disposables.push(plane);
  const decals = (decal: 'moss' | 'crack', items: WallFace[], out: number) => {
    if (!items.length) return;
    const texture = decalTexture(decal, theme.mossColor);
    const material = new THREE.MeshStandardMaterial({
      map: texture, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2,
    });
    materials.push(material);
    disposables.push(texture);
    const mesh = new THREE.InstancedMesh(plane, material, items.length);
    items.forEach((f, i) => {
      dummy.scale.set(f.jitter < 0.5 ? 1 : -1, 1, 1);
      at(f, WALL_HEIGHT / 2, out);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    material.side = THREE.DoubleSide; // metade das instâncias é espelhada
    mesh.computeBoundingSphere();
    disposables.push(mesh);
    group.add(mesh);
  };
  decals('crack', faces.filter((f) => f.crack), 0.04);
  decals('moss', faces.filter((f) => f.moss), 0.046);

  return {
    group,
    dispose() {
      materials.forEach((m) => m.dispose());
      disposables.forEach((d) => d.dispose());
    },
  };
}
