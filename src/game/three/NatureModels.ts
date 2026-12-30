/**
 * Árvores, rochas e arbustos (Quaternius Ultimate Nature, CC0).
 * Cada modelo vira uma única malha com cor por vértice: uma chamada de desenho por planta.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Palette = Record<string, number>;
interface Variant { files: string[]; palette: Palette; scale: number }

const BARK = 0x6b4430;
const LEAF: Palette = { Wood: BARK, Green: 0x4f9a46, DarkGreen: 0x2f6f3a, Rock: 0x8b93a3, Berry: 0xd63a52, LightOrange: 0xf2b84b };

export const NATURE_KINDS: Record<string, Variant> = {
  tree: { files: ['CommonTree_1', 'CommonTree_3', 'CommonTree_5'], palette: LEAF, scale: 1.45 },
  tree_sakura: { files: ['CommonTree_1', 'CommonTree_3'], palette: { Wood: 0x5a3a36, Green: 0xf59ac0, DarkGreen: 0xe374a8 }, scale: 1.4 },
  tree_void: { files: ['Willow_Dead_1', 'CommonTree_Dead_2'], palette: { Wood: 0x4a2f6b }, scale: 1.45 },
  pine: { files: ['PineTree_1', 'PineTree_3'], palette: { ...LEAF, Green: 0x2f7a55 }, scale: 1.55 },
  palm: { files: ['PalmTree_1', 'PalmTree_3'], palette: LEAF, scale: 1.4 },
  cactus: { files: ['Cactus_1', 'Cactus_3'], palette: { ...LEAF, Green: 0x3f8f55 }, scale: 1.1 },
  rock: { files: ['Rock_Moss_1', 'Rock_Moss_3', 'Rock_Moss_5'], palette: { ...LEAF, Green: 0x6b9a4a }, scale: 1 },
  bush: { files: ['Bush_1', 'BushBerries_1'], palette: LEAF, scale: 0.9 },
};

/** Vertex colours with the photo rock grain projected from three sides (the models have no UVs). */
function createRockMaterial() {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  let grain: THREE.Texture | null = null;
  new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/rock_1k.webp`, (tex) => {
    grain = tex;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGrain = { value: tex };
      shader.vertexShader = 'varying vec3 vRockPos;\nvarying vec3 vRockNormal;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n  vRockPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\n  vRockNormal = normalize(mat3(modelMatrix) * normal);'
      );
      shader.fragmentShader = 'uniform sampler2D uGrain;\nvarying vec3 vRockPos;\nvarying vec3 vRockNormal;\n' + shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  {
    vec3 w = pow(abs(vRockNormal), vec3(4.0));
    w /= w.x + w.y + w.z;
    vec3 g = texture2D(uGrain, vRockPos.zy * 0.6).rgb * w.x + texture2D(uGrain, vRockPos.xz * 0.6).rgb * w.y + texture2D(uGrain, vRockPos.xy * 0.6).rgb * w.z;
    diffuseColor.rgb *= dot(g, vec3(0.299, 0.587, 0.114)) * 5.0;
  }`
      );
    };
    material.needsUpdate = true;
  });
  return {
    material,
    dispose() {
      grain?.dispose();
      material.dispose();
    },
  };
}

export class NatureBank {
  private loader = new GLTFLoader();
  private cache = new Map<string, Promise<{ geo: THREE.BufferGeometry; height: number }>>();
  private material = new THREE.MeshLambertMaterial({ vertexColors: true });
  private rockMaterial = createRockMaterial();
  private disposed = false;

  private load(kind: string, file: string) {
    const key = `${kind}/${file}`;
    let p = this.cache.get(key);
    if (!p) {
      const { palette } = NATURE_KINDS[kind];
      p = this.loader.loadAsync(`${import.meta.env.BASE_URL}models/nature/${file}.glb`).then((gltf) => {
        gltf.scene.updateMatrixWorld(true);
        const parts: THREE.BufferGeometry[] = [];
        gltf.scene.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', src.getAttribute('position'));
          geo.setAttribute('normal', src.getAttribute('normal'));
          geo.applyMatrix4(mesh.matrixWorld);
          const name = (mesh.material as THREE.Material).name;
          const color = new THREE.Color(palette[name] ?? LEAF[name] ?? 0x808080);
          const count = geo.getAttribute('position').count;
          const colors = new Float32Array(count * 3);
          for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
          geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
          parts.push(geo);
        });
        const geo = mergeGeometries(parts)!;
        parts.forEach((g) => g.dispose());
        geo.computeBoundingBox();
        const box = geo.boundingBox!;
        geo.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
        return { geo, height: box.max.y - box.min.y };
      });
      p.catch(() => this.cache.delete(key));
      this.cache.set(key, p);
    }
    return p;
  }

  /** Coloca o modelo dentro do grupo (assim que carregar), com a altura pedida. */
  attach(group: THREE.Group, kind: string, seed: number, spriteHeight: number): boolean {
    const variant = NATURE_KINDS[kind];
    if (!variant) return false;
    const pick = Math.abs(seed);
    this.load(kind, variant.files[pick % variant.files.length])
      .then(({ geo, height }) => {
        if (this.disposed) return;
        const mesh = new THREE.Mesh(geo, kind === 'rock' ? this.rockMaterial.material : this.material);
        // pequenas diferenças de tamanho e giro para não parecer copiado
        mesh.scale.setScalar(((spriteHeight * variant.scale) / height) * (0.86 + (pick % 7) * 0.045));
        mesh.rotation.y = (pick % 13) * 0.483;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      })
      .catch((e) => console.warn(`Cenário 3D ${kind} indisponível:`, e));
    return true;
  }

  dispose(): void {
    this.disposed = true;
    this.material.dispose();
    this.rockMaterial.dispose();
    this.cache.forEach((p) => p.then(({ geo }) => geo.dispose()).catch(() => {}));
  }
}
