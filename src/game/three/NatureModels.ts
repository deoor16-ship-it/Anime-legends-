/**
 * Árvores, rochas e arbustos (Quaternius Ultimate Nature, CC0).
 * Cada modelo vira uma única malha com cor por vértice: uma chamada de desenho por planta.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Palette = Record<string, number>;
interface Variant { files: string[]; palette: Palette; scale: number }

/** Árvores com textura (Quaternius Textured Stylized Trees, CC0): modelo, casca e folhagem. */
const tree = (model: string, bark: string, leaves = '') => `${model}|${bark}|${leaves}`;

const BARK = 0x6b4430;
const LEAF: Palette = { Wood: BARK, Green: 0x4f9a46, DarkGreen: 0x2f6f3a, Rock: 0x8b93a3, Berry: 0xd63a52, LightOrange: 0xf2b84b };

export const NATURE_KINDS: Record<string, Variant> = {
  tree: {
    files: [tree('Tree_1', 'bark', 'green'), tree('Tree_2', 'bark', 'green'), tree('Tree_5', 'bark', 'green'), tree('Birch_3', 'birch_bark', 'birch'), tree('Tree_1', 'bark', 'orange')],
    palette: LEAF, scale: 1.45,
  },
  tree_sakura: { files: [tree('Tree_1', 'bark', 'pink'), tree('Tree_2', 'bark', 'pink')], palette: LEAF, scale: 1.4 },
  tree_void: { files: [tree('DeadTree_2', 'dead_bark'), tree('DeadTree_5', 'dead_bark'), tree('Tree_5', 'dead_bark', 'purple')], palette: LEAF, scale: 1.45 },
  pine: { files: [tree('Pine_1', 'bark', 'pine'), tree('Pine_3', 'bark', 'pine')], palette: LEAF, scale: 1.55 },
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
  private textured = new Map<string, Promise<{ parts: Array<{ geo: THREE.BufferGeometry; material: THREE.Material }>; height: number }>>();
  private surfaces = new Map<string, THREE.MeshLambertMaterial>();

  /** Um material por textura, dividido entre todas as árvores. */
  private surface(file: string, foliage: boolean): THREE.MeshLambertMaterial {
    let material = this.surfaces.get(file);
    if (!material) {
      const map = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/tree_${file}.webp`);
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      material = new THREE.MeshLambertMaterial(
        foliage ? { map, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12 } : { map }
      );
      // folhas encostadas na câmera somem em pontilhado, para o herói nunca ficar escondido
      if (foliage) {
        material.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <clipping_planes_fragment>',
            `#include <clipping_planes_fragment>
  {
    float near = smoothstep(2.5, 6.0, length(vViewPosition));
    if (near < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
  }`
          );
        };
        material.customProgramCacheKey = () => 'foliage-near-fade';
      }
      this.surfaces.set(file, material);
    }
    return material;
  }

  private loadTree(key: string) {
    let p = this.textured.get(key);
    if (!p) {
      const [model, bark, leaves] = key.split('|');
      p = this.loader.loadAsync(`${import.meta.env.BASE_URL}models/trees/${model}.glb`).then((gltf) => {
        gltf.scene.updateMatrixWorld(true);
        const split: Record<'bark' | 'leaves', THREE.BufferGeometry[]> = { bark: [], leaves: [] };
        gltf.scene.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
          geo.applyMatrix4(mesh.matrixWorld);
          split[/leaves/i.test((mesh.material as THREE.Material).name) ? 'leaves' : 'bark'].push(geo);
        });
        const box = new THREE.Box3();
        for (const geo of [...split.bark, ...split.leaves]) {
          geo.computeBoundingBox();
          box.union(geo.boundingBox!);
        }
        const parts = (['bark', 'leaves'] as const)
          .filter((part) => split[part].length && (part === 'bark' || leaves))
          .map((part) => {
            const geo = mergeGeometries(split[part])!;
            geo.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
            return { geo, material: this.surface(part === 'bark' ? bark : `leaves_${leaves}`, part === 'leaves') as THREE.Material };
          });
        return { parts, height: box.max.y - box.min.y };
      });
      p.catch(() => this.textured.delete(key));
      this.textured.set(key, p);
    }
    return p;
  }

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
    const file = variant.files[pick % variant.files.length];
    const loading = file.includes('|')
      ? this.loadTree(file)
      : this.load(kind, file).then(({ geo, height }) => ({
          parts: [{ geo, material: (kind === 'rock' ? this.rockMaterial.material : this.material) as THREE.Material }],
          height,
        }));
    loading
      .then(({ parts, height }) => {
        if (this.disposed) return;
        for (const { geo, material } of parts) {
          const mesh = new THREE.Mesh(geo, material);
          // pequenas diferenças de tamanho e giro para não parecer copiado
          mesh.scale.setScalar(((spriteHeight * variant.scale) / height) * (0.86 + (pick % 7) * 0.045));
          mesh.rotation.y = (pick % 13) * 0.483;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          group.add(mesh);
        }
      })
      .catch((e) => console.warn(`Cenário 3D ${kind} indisponível:`, e));
    return true;
  }

  dispose(): void {
    this.disposed = true;
    this.material.dispose();
    this.rockMaterial.dispose();
    this.surfaces.forEach((m) => {
      m.map?.dispose();
      m.dispose();
    });
    this.textured.forEach((p) => p.then(({ parts }) => parts.forEach(({ geo }) => geo.dispose())).catch(() => {}));
    this.cache.forEach((p) => p.then(({ geo }) => geo.dispose()).catch(() => {}));
  }
}
