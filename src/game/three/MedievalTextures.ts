/**
 * Medieval texture pack (Poly Haven, CC0): 2048px on desktop, 1024px on phones.
 * The ground mixes the layers per tile in the shader, anchored to the world.
 */
import * as THREE from 'three';
import type { TileKind } from '../world/regions/types';
import { buildTileMapData, GROUND_LAYERS } from './GroundLayers';

export type TextureTier = '1k' | '2k';

const url = (name: string, tier: TextureTier) => `${import.meta.env.BASE_URL}textures/${name}_${tier}.webp`;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`texture ${src}`));
    img.src = src;
  });
}

const VERTEX_HEAD = 'varying vec2 vGroundXZ;\n';
const FRAGMENT_HEAD = `
varying vec2 vGroundXZ;
uniform highp sampler2DArray uGroundLayers;
uniform sampler2D uTileMap;
uniform vec2 uMapSize;

float groundHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float groundNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(groundHash(i), groundHash(i + vec2(1, 0)), f.x), mix(groundHash(i + vec2(0, 1)), groundHash(i + vec2(1, 1)), f.x), f.y);
}
vec3 groundTile(vec2 tile, vec2 uv, vec2 dx, vec2 dy, vec3 base) {
  vec4 info = texture2D(uTileMap, (tile + 0.5) / uMapSize);
  float layer = floor(info.r * 255.0 + 0.5);
  if (layer > 100.0) return base;
  vec3 c = textureGrad(uGroundLayers, vec3(uv, layer), dx, dy).rgb;
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  return max(mix(vec3(lum), c, 1.3), 0.0) * info.gba * 2.0;
}
`;
const FRAGMENT_BODY = `
{
  vec2 jitter = vec2(groundNoise(vGroundXZ * 1.7), groundNoise(vGroundXZ * 1.7 + 19.3)) - 0.5;
  vec2 p = vGroundXZ + jitter * 0.55 - 0.5;
  vec2 i = floor(p);
  vec2 f = smoothstep(0.2, 0.8, fract(p));
  vec2 uv = vGroundXZ * 0.25;
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  vec3 base = sampledDiffuseColor.rgb;
  vec3 c = mix(
    mix(groundTile(i, uv, dx, dy, base), groundTile(i + vec2(1, 0), uv, dx, dy, base), f.x),
    mix(groundTile(i + vec2(0, 1), uv, dx, dy, base), groundTile(i + vec2(1, 1), uv, dx, dy, base), f.x),
    f.y);
  // wide light and dark patches hide the repetition
  c *= 0.82 + 0.36 * groundNoise(vGroundXZ * 0.11);
  diffuseColor.rgb = diffuse * c;
}
`;

export class MedievalGround {
  private layers: THREE.DataArrayTexture | null = null;
  private tileMap: THREE.DataTexture | null = null;
  private mapSize = new THREE.Vector2(1, 1);
  private waiting: THREE.MeshStandardMaterial[] = [];
  private started = false;
  private disposed = false;

  constructor(private readonly tier: TextureTier, private readonly anisotropy: number) {}

  apply(material: THREE.MeshStandardMaterial, tiles: TileKind[][]): void {
    this.waiting.push(material);
    if (this.layers) this.patchWaiting();
    else if (!this.started) {
      this.started = true;
      void this.load(tiles).catch((e) => console.warn('Texturas do chão indisponíveis:', e));
    }
  }

  private async load(tiles: TileKind[][]): Promise<void> {
    const size = this.tier === '2k' ? 2048 : 1024;
    const images = await Promise.all(GROUND_LAYERS.map((n) => loadImage(url(n, this.tier))));
    if (this.disposed) return;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const data = new Uint8Array(size * size * 4 * images.length);
    images.forEach((img, i) => {
      ctx.drawImage(img, 0, 0, size, size);
      data.set(ctx.getImageData(0, 0, size, size).data, i * size * size * 4);
    });
    const layers = new THREE.DataArrayTexture(data, size, size, images.length);
    layers.colorSpace = THREE.SRGBColorSpace;
    layers.wrapS = layers.wrapT = THREE.RepeatWrapping;
    layers.magFilter = THREE.LinearFilter;
    layers.minFilter = THREE.LinearMipmapLinearFilter;
    layers.generateMipmaps = true;
    layers.anisotropy = this.anisotropy;
    layers.needsUpdate = true;

    const map = buildTileMapData(tiles);
    const tileMap = new THREE.DataTexture(map.data, map.width, map.height);
    tileMap.needsUpdate = true;
    this.mapSize.set(map.width, map.height);
    this.layers = layers;
    this.tileMap = tileMap;
    this.patchWaiting();
  }

  private patchWaiting(): void {
    for (const material of this.waiting.splice(0)) {
      material.bumpMap = null;
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uGroundLayers = { value: this.layers };
        shader.uniforms.uTileMap = { value: this.tileMap };
        shader.uniforms.uMapSize = { value: this.mapSize };
        shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n  vGroundXZ = (modelMatrix * vec4(transformed, 1.0)).xz;'
        );
        shader.fragmentShader = FRAGMENT_HEAD + shader.fragmentShader.replace(
          '#include <map_fragment>',
          '#include <map_fragment>\n' + FRAGMENT_BODY
        );
      };
      material.customProgramCacheKey = () => 'medieval-ground';
      material.needsUpdate = true;
    }
  }

  dispose(): void {
    this.disposed = true;
    this.layers?.dispose();
    this.tileMap?.dispose();
    this.waiting.length = 0;
  }
}

export interface SurfaceLook {
  material: THREE.MeshStandardMaterial;
  file: 'blocks' | 'castle' | 'roof' | 'wood' | 'plaster' | 'bark' | 'rock' | 'cliff';
  tint: [number, number, number];
  repeat: [number, number];
  bump?: number;
}

/** Swaps the small painted canvases of buildings and props for the photo textures. */
export function applySurfaceTextures(looks: SurfaceLook[], tier: TextureTier, anisotropy: number, keep: THREE.Texture[]): void {
  const loader = new THREE.TextureLoader();
  for (const look of looks) {
    loader.load(
      url(look.file, tier),
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(...look.repeat);
        tex.anisotropy = anisotropy;
        keep.push(tex);
        look.material.map = tex;
        look.material.bumpMap = tex;
        look.material.bumpScale = look.bump ?? 1.2;
        look.material.color.setRGB(...look.tint);
        look.material.needsUpdate = true;
      },
      undefined,
      () => console.warn(`Textura ${look.file} indisponível`)
    );
  }
}

const floorCache = new Map<string, THREE.Texture>();

/**
 * Chão de dungeon e taberna: pedra ou madeira do pacote, presa ao mundo, por cima da pintura
 * do cômodo (que continua dando cor, tapetes e marcas).
 */
export function detailFloor(
  material: THREE.MeshStandardMaterial,
  name: string,
  tier: TextureTier,
  anisotropy: number,
  /** Cor por cima de tudo (a cidadela glacial puxa para o azul). */
  tint?: [number, number, number]
): void {
  const key = `${name}_${tier}`;
  let texture = floorCache.get(key);
  if (!texture) {
    texture = new THREE.TextureLoader().load(url(name, tier));
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    floorCache.set(key, texture);
  }
  const detail = { value: texture };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDetail = detail;
    shader.uniforms.uTint = { value: new THREE.Vector3(...(tint ?? [1, 1, 1])) };
    // no gelo a pintura escura não pode apagar a neve
    shader.uniforms.uFloor = { value: tint ? 1.0 : 0.45 };
    shader.vertexShader = 'varying vec2 vFloorXZ;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvFloorXZ = (modelMatrix * vec4(transformed, 1.0)).xz;'
    );
    shader.fragmentShader = 'varying vec2 vFloorXZ;\nuniform sampler2D uDetail;\nuniform vec3 uTint;\nuniform float uFloor;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
       {
         vec3 stone = texture2D(uDetail, vFloorXZ * 0.34).rgb;
         vec3 paint = diffuseColor.rgb;
         float lum = dot(paint, vec3(0.299, 0.587, 0.114));
         vec3 hue = mix(vec3(1.0), paint / max(lum, 0.02), 0.55);
         diffuseColor.rgb = stone * hue * uTint * clamp(uFloor + lum * 3.0, uFloor, 1.35);
       }`
    );
  };
  material.customProgramCacheKey = () => 'floor-detail';
}
