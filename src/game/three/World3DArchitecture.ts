import { applySurfaceTextures, type SurfaceLook, type TextureTier } from './MedievalTextures';
import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';
import { PropKind } from '../world/EldoriaMap';
import {
  createDrapedClothGeometry,
  createFoliageCanopyClusterGeometry,
  createOrganicLatheGeometry,
  createOrganicTrunkGeometry,
  createOverhangingRoofGeometry,
  createSculptedRockGeometry,
} from './OrganicGeometry';
import { enhanceMaterialStylizedAnime } from './StylizedAnimeShader';

const foliageNoise2D = createNoise2D(mulberry32(0x31d0a1a));

export interface ArchitectureBumpMaps {
  woodBump?: THREE.Texture;
  stoneBump?: THREE.Texture;
  clothBump?: THREE.Texture;
  foliageBump?: THREE.Texture;
  waterBump?: THREE.Texture;
}

function makeSmoothCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  return { canvas, ctx };
}

function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeSmoothTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export class World3DMaterialBank {
  private textures: THREE.Texture[] = [];
  private materials: THREE.Material[] = [];
  private geometries: THREE.BufferGeometry[] = [];

  public readonly plasterTimberMat: THREE.MeshStandardMaterial;
  public readonly blueRoofMat: THREE.MeshStandardMaterial;
  public readonly redRoofMat: THREE.MeshStandardMaterial;
  public readonly greenRoofMat: THREE.MeshStandardMaterial;
  public readonly stoneWallMat: THREE.MeshStandardMaterial;
  public readonly darkDungeonWallMat: THREE.MeshStandardMaterial;
  public readonly magmaDungeonWallMat: THREE.MeshStandardMaterial;
  public readonly woodWallMat: THREE.MeshStandardMaterial;
  public readonly woodTableMat: THREE.MeshStandardMaterial;
  public readonly barkMat: THREE.MeshStandardMaterial;
  public readonly palmBarkMat: THREE.MeshStandardMaterial;
  public readonly tentGreenMat: THREE.MeshStandardMaterial;
  public readonly tentSandMat: THREE.MeshStandardMaterial;
  public readonly sailCanvasMat: THREE.MeshStandardMaterial;
  public readonly warmGlowMat: THREE.MeshStandardMaterial;
  public readonly forgeEmberMat: THREE.MeshStandardMaterial;
  public readonly ironMat: THREE.MeshStandardMaterial;
  public readonly goldTrimMat: THREE.MeshStandardMaterial;
  public readonly statueMarbleMat: THREE.MeshStandardMaterial;
  public readonly fountainWaterMat: THREE.MeshPhysicalMaterial;
  public readonly foliageGreenMat: THREE.MeshStandardMaterial;
  public readonly foliageDarkGreenMat: THREE.MeshStandardMaterial;
  public readonly foliageLightMat: THREE.MeshStandardMaterial;
  public readonly sakuraMat: THREE.MeshStandardMaterial;
  public readonly sakuraDeepMat: THREE.MeshStandardMaterial;
  public readonly sakuraHighlightMat: THREE.MeshStandardMaterial;
  public readonly voidFoliageMat: THREE.MeshStandardMaterial;
  public readonly bambooLeafMat: THREE.MeshStandardMaterial;
  public readonly palmLeafMat: THREE.MeshStandardMaterial;
  public readonly bushMat: THREE.MeshStandardMaterial;
  public readonly shutterNavyMat: THREE.MeshStandardMaterial;
  public readonly shutterCrimsonMat: THREE.MeshStandardMaterial;
  public readonly petalDriftMat: THREE.MeshStandardMaterial;
  public readonly berryMat: THREE.MeshStandardMaterial;
  public readonly mushroomCapMat: THREE.MeshStandardMaterial;
  public readonly mushroomStemMat: THREE.MeshStandardMaterial;
  public readonly cactusMat: THREE.MeshStandardMaterial;
  public readonly strawMat: THREE.MeshStandardMaterial;
  public readonly rockStoneMat: THREE.MeshStandardMaterial;
  public readonly mossStoneMat: THREE.MeshStandardMaterial;
  public readonly darkRockMat: THREE.MeshStandardMaterial;
  public readonly crystalVioletMat: THREE.MeshStandardMaterial;
  public readonly frostCrystalMat: THREE.MeshStandardMaterial;
  public readonly amberCrystalMat: THREE.MeshStandardMaterial;
  public readonly jadeBambooMat: THREE.MeshStandardMaterial;
  public readonly glowMushroomCapMat: THREE.MeshStandardMaterial;
  public readonly coralPinkMat: THREE.MeshStandardMaterial;
  public readonly coralTealMat: THREE.MeshStandardMaterial;
  public readonly crimsonPagodaMat: THREE.MeshStandardMaterial;
  public readonly fortressStoneMat: THREE.MeshStandardMaterial;
  public readonly fortressDarkStoneMat: THREE.MeshStandardMaterial;
  public readonly royalBannerMat: THREE.MeshPhysicalMaterial;
  public readonly groundShadowMat: THREE.MeshBasicMaterial;
  public readonly shadowDiscGeo: THREE.CircleGeometry;

  // Shared organic tree & prop geometries keyed for reuse
  private cachedTrunkGeo: THREE.BufferGeometry | null = null;
  private cachedPalmTrunkGeo: THREE.BufferGeometry | null = null;
  private cachedCanopyGeos: THREE.BufferGeometry[] = [];
  private cachedRockGeos: THREE.BufferGeometry[] = [];

  constructor(shadowTex: THREE.CanvasTexture, bumps?: ArchitectureBumpMaps) {
    const regTex = (t: THREE.CanvasTexture) => {
      this.textures.push(t);
      return t;
    };
    const regMat = <T extends THREE.Material>(m: T): T => {
      this.materials.push(m);
      return m;
    };

    // 1. Weathered Medieval Plaster Wall (warm limewash, fine trowel stipple, damp lower moss, zero Voronoi hexagon bump)
    const plaster = makeSmoothCanvas(128, 128);
    const plasterGrad = plaster.ctx.createLinearGradient(0, 0, 0, 128);
    plasterGrad.addColorStop(0, '#dbd0ba');
    plasterGrad.addColorStop(0.55, '#cbbca1');
    plasterGrad.addColorStop(0.84, '#b39f80');
    plasterGrad.addColorStop(1, '#7d7258');
    plaster.ctx.fillStyle = plasterGrad;
    plaster.ctx.fillRect(0, 0, 128, 128);
    // Warm vertical timber stain bands & plaster cracks/stipple
    for (let i = 0; i < 620; i++) {
      const px = (i * 41 + (i % 7) * 5) % 128;
      const py = (i * 73 + (i % 5) * 11) % 128;
      plaster.ctx.fillStyle =
        i % 4 === 0
          ? 'rgba(248,240,224,0.2)'
          : i % 3 === 0
            ? 'rgba(92,74,52,0.2)'
            : 'rgba(130,110,82,0.14)';
      plaster.ctx.fillRect(px, py, 2 + (i % 3), 2 + (i % 2));
    }
    // Lower damp moss weathering along foundation seam
    for (let i = 0; i < 68; i++) {
      const mx = (i * 19) % 128;
      const my = 104 + ((i * 13) % 24);
      plaster.ctx.fillStyle = i % 2 === 0 ? 'rgba(54, 92, 46, 0.28)' : 'rgba(62, 52, 38, 0.24)';
      plaster.ctx.beginPath();
      plaster.ctx.arc(mx, my, 2 + (i % 4), 0, Math.PI * 2);
      plaster.ctx.fill();
    }
    // Soft eave shadow strip at top edge
    const eaveShade = plaster.ctx.createLinearGradient(0, 0, 0, 22);
    eaveShade.addColorStop(0, 'rgba(38,24,14,0.34)');
    eaveShade.addColorStop(1, 'rgba(38,24,14,0)');
    plaster.ctx.fillStyle = eaveShade;
    plaster.ctx.fillRect(0, 0, 128, 22);
    this.plasterTimberMat = regMat(
      enhanceMaterialStylizedAnime(
        new THREE.MeshStandardMaterial({
          map: regTex(makeSmoothTex(plaster.canvas, 1, 1)),
          roughness: 0.9,
          metalness: 0.02,
        }),
        { rimColor: 0xfff0d4, rimStrength: 0.16, shadowTint: 0x5c6896, shadowShift: 0.22, celBlend: 0.18 }
      )
    );

    // 2. Scalloped Shingle Roofs (Deep Slate Navy, Crimson, Dark Pine)
    const buildShingleMat = (light: string, mid: string, dark: string) => {
      const sh = makeSmoothCanvas(128, 128);
      sh.ctx.fillStyle = mid;
      sh.ctx.fillRect(0, 0, 128, 128);
      for (let row = 0; row < 12; row++) {
        const y = row * 11;
        const off = (row % 2) * 8;
        sh.ctx.fillStyle = dark;
        sh.ctx.fillRect(0, y + 9, 128, 2);
        for (let x = off - 8; x < 136; x += 16) {
          sh.ctx.fillStyle = light;
          sh.ctx.beginPath();
          sh.ctx.roundRect(x + 1, y + 1, 13, 8, [2, 2, 5, 5]);
          sh.ctx.fill();
          sh.ctx.fillStyle = mid;
          sh.ctx.beginPath();
          sh.ctx.roundRect(x + 2, y + 3, 11, 6, [1, 1, 4, 4]);
          sh.ctx.fill();
        }
      }
      return regMat(
        enhanceMaterialStylizedAnime(
          new THREE.MeshStandardMaterial({
            map: regTex(makeSmoothTex(sh.canvas, 2, 2)),
            bumpMap: bumps?.stoneBump ?? null,
            bumpScale: 0.038,
            roughness: 0.74,
            metalness: 0.08,
          }),
          { rimColor: 0xcbe8ff, rimStrength: 0.22, shadowTint: 0x262c59, shadowShift: 0.24, celBlend: 0.22 }
        )
      );
    };
    this.blueRoofMat = buildShingleMat('#3b6db5', '#1d4482', '#0f2144');
    this.redRoofMat = buildShingleMat('#b84444', '#8b1e24', '#4a0d12');
    this.greenRoofMat = buildShingleMat('#2d8651', '#165b33', '#0b331c');

    // 3. Stone Ashlar, Fortress Bastion Masonry & Dungeon Masonry (multi-tone pixel-PBR with moss & bevel highlights)
    const buildStoneMat = (bg: string, brick: string, hi: string, grout: string, mossColor?: string) => {
      const st = makeSmoothCanvas(128, 128);
      st.ctx.fillStyle = bg;
      st.ctx.fillRect(0, 0, 128, 128);
      for (let row = 0; row < 8; row++) {
        const y = row * 16;
        st.ctx.fillStyle = grout;
        st.ctx.fillRect(0, y + 14, 128, 2);
        const shift = (row % 2) * 16;
        for (let col = -1; col < 5; col++) {
          const x = col * 32 + shift;
          const seed = (row * 17 + col * 31 + 100) % 7;
          st.ctx.fillStyle = brick;
          st.ctx.beginPath();
          st.ctx.roundRect(x + 2, y + 2, 28, 12, 2);
          st.ctx.fill();
          if (seed < 2) {
            st.ctx.fillStyle = 'rgba(0,0,0,0.14)';
            st.ctx.fillRect(x + 2, y + 2, 28, 12);
          } else if (seed === 5) {
            st.ctx.fillStyle = 'rgba(255,255,255,0.06)';
            st.ctx.fillRect(x + 2, y + 2, 28, 12);
          }
          st.ctx.fillStyle = hi;
          st.ctx.fillRect(x + 3, y + 2, 25, 2);
          st.ctx.fillStyle = 'rgba(0,0,0,0.22)';
          st.ctx.fillRect(x + 3, y + 12, 25, 2);
          st.ctx.fillStyle = grout;
          st.ctx.fillRect(x, y, 2, 16);
        }
      }
      if (mossColor) {
        st.ctx.fillStyle = mossColor;
        for (let i = 0; i < 48; i++) {
          const mx = (i * 37) % 128;
          const my = 72 + ((i * 23) % 54);
          st.ctx.beginPath();
          st.ctx.arc(mx, my, 2 + (i % 4), 0, Math.PI * 2);
          st.ctx.fill();
        }
      }
      return regMat(
        new THREE.MeshStandardMaterial({
          map: regTex(makeSmoothTex(st.canvas, 2, 2)),
          bumpMap: bumps?.stoneBump ?? null,
          bumpScale: 0.062,
          roughness: 0.84,
          metalness: 0.08,
        })
      );
    };
    this.stoneWallMat = buildStoneMat('#252f3f', '#364357', '#6d7f99', '#141b26', 'rgba(42, 92, 48, 0.24)');
    this.darkDungeonWallMat = buildStoneMat('#101522', '#1d253a', '#435375', '#060910', 'rgba(28, 42, 68, 0.28)');
    this.magmaDungeonWallMat = buildStoneMat('#1c0c12', '#3d161d', '#9a3412', '#0c0508', 'rgba(234, 88, 12, 0.2)');
    this.fortressStoneMat = buildStoneMat('#1e2736', '#2e3b4f', '#647691', '#0f141d', 'rgba(38, 78, 44, 0.22)');
    this.fortressDarkStoneMat = buildStoneMat('#131924', '#212b3a', '#4b5c75', '#0a0d14', 'rgba(30, 58, 40, 0.18)');

    // 4. Wood Planks & Organic Tree Bark
    const buildWoodMat = (base: string, plank: string, hi: string, dark: string, repX = 1, repY = 1) => {
      const wd = makeSmoothCanvas(128, 128);
      wd.ctx.fillStyle = base;
      wd.ctx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 16) {
        wd.ctx.fillStyle = plank;
        wd.ctx.fillRect(0, y + 1, 128, 13);
        wd.ctx.fillStyle = hi;
        wd.ctx.fillRect(0, y + 2, 128, 2);
        wd.ctx.fillStyle = dark;
        wd.ctx.fillRect(0, y + 14, 128, 2);
        for (let g = 0; g < 6; g++) {
          wd.ctx.fillStyle = 'rgba(28,12,4,0.16)';
          wd.ctx.fillRect(((y * 7 + g * 29) % 110), y + 4 + (g % 7), 18, 1);
        }
      }
      return regMat(
        new THREE.MeshStandardMaterial({
          map: regTex(makeSmoothTex(wd.canvas, repX, repY)),
          bumpMap: bumps?.woodBump ?? null,
          bumpScale: 0.036,
          roughness: 0.84,
          metalness: 0.03,
        })
      );
    };
    this.woodWallMat = buildWoodMat('#5c280a', '#78350f', '#92400e', '#3b1805');
    this.woodTableMat = buildWoodMat('#6b2f0b', '#92400e', '#b45309', '#451a03');

    const barkCanvas = makeSmoothCanvas(128, 128);
    barkCanvas.ctx.fillStyle = '#5b3a22';
    barkCanvas.ctx.fillRect(0, 0, 128, 128);
    for (let x = 0; x < 128; x += 6) {
      barkCanvas.ctx.fillStyle = x % 12 === 0 ? '#422816' : '#6e472b';
      barkCanvas.ctx.fillRect(x, 0, 4, 128);
      for (let y = 0; y < 128; y += 14) {
        barkCanvas.ctx.fillStyle = 'rgba(30,16,8,0.28)';
        barkCanvas.ctx.fillRect(x + 1, y + ((x * 5) % 9), 2, 8);
      }
    }
    this.barkMat = regMat(
      new THREE.MeshStandardMaterial({
        map: regTex(makeSmoothTex(barkCanvas.canvas, 1, 2)),
        bumpMap: bumps?.woodBump ?? null,
        bumpScale: 0.055,
        roughness: 0.92,
        metalness: 0.02,
      })
    );
    this.palmBarkMat = regMat(
      new THREE.MeshStandardMaterial({
        map: regTex(makeSmoothTex(barkCanvas.canvas, 1, 3)),
        color: 0xb6895b,
        bumpMap: bumps?.woodBump ?? null,
        bumpScale: 0.06,
        roughness: 0.9,
      })
    );

    // 5. Draped Canvas, Sailcloth, Glows, Metals & Statue Marble
    this.tentGreenMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x22683b,
        bumpMap: bumps?.clothBump ?? null,
        bumpScale: 0.028,
        roughness: 0.92,
        side: THREE.DoubleSide,
      })
    );
    this.tentSandMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xc28a3d,
        bumpMap: bumps?.clothBump ?? null,
        bumpScale: 0.028,
        roughness: 0.92,
        side: THREE.DoubleSide,
      })
    );
    this.sailCanvasMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xf5ebd6,
        bumpMap: bumps?.clothBump ?? null,
        bumpScale: 0.025,
        roughness: 0.86,
        side: THREE.DoubleSide,
      })
    );
    this.warmGlowMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.32,
        roughness: 0.18,
        metalness: 0.05,
      })
    );
    this.forgeEmberMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xfdba74,
        emissive: 0xea580c,
        emissiveIntensity: 1.65,
        roughness: 0.3,
      })
    );
    this.ironMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b495e,
        metalness: 0.9,
        roughness: 0.26,
        clearcoat: 0.35,
        clearcoatRoughness: 0.22,
        bumpMap: bumps?.stoneBump ?? null,
        bumpScale: 0.012,
      })
    );
    this.goldTrimMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xfacc15,
        emissive: 0xb45309,
        emissiveIntensity: 0.3,
        metalness: 0.94,
        roughness: 0.15,
        clearcoat: 0.65,
        clearcoatRoughness: 0.1,
      })
    );
    this.statueMarbleMat = regMat(
      enhanceMaterialStylizedAnime(
        new THREE.MeshPhysicalMaterial({
          color: 0xeaf0f8,
          bumpMap: bumps?.stoneBump ?? null,
          bumpScale: 0.015,
          roughness: 0.36,
          metalness: 0.06,
          clearcoat: 0.38,
          clearcoatRoughness: 0.25,
        }),
        { rimColor: 0xdbf4ff, rimStrength: 0.3, shadowTint: 0x6273a8, shadowShift: 0.28, celBlend: 0.28 }
      )
    );
    // Shimmering concentric water ripple texture for village fountain basin (mock-safe arc calls)
    const fwCv = makeSmoothCanvas(128, 128);
    fwCv.ctx.fillStyle = '#0ea5e9';
    fwCv.ctx.fillRect(0, 0, 128, 128);
    fwCv.ctx.fillStyle = '#0369a1';
    fwCv.ctx.beginPath();
    fwCv.ctx.arc(64, 64, 64, 0, Math.PI * 2);
    fwCv.ctx.fill();
    fwCv.ctx.fillStyle = '#0284c7';
    fwCv.ctx.beginPath();
    fwCv.ctx.arc(64, 64, 54, 0, Math.PI * 2);
    fwCv.ctx.fill();
    fwCv.ctx.fillStyle = '#38bdf8';
    fwCv.ctx.beginPath();
    fwCv.ctx.arc(64, 64, 42, 0, Math.PI * 2);
    fwCv.ctx.fill();
    fwCv.ctx.fillStyle = '#7dd3fc';
    fwCv.ctx.beginPath();
    fwCv.ctx.arc(64, 64, 24, 0, Math.PI * 2);
    fwCv.ctx.fill();
    // Concentric sparkling ripple rings
    const ringRadii = [18, 30, 44, 55];
    for (let rIdx = 0; rIdx < ringRadii.length; rIdx++) {
      fwCv.ctx.strokeStyle = rIdx % 2 === 0 ? 'rgba(224,242,254,0.72)' : 'rgba(186,230,253,0.45)';
      fwCv.ctx.lineWidth = rIdx === 0 ? 2.2 : 1.5;
      fwCv.ctx.beginPath();
      fwCv.ctx.arc(64, 64, ringRadii[rIdx], 0, Math.PI * 2);
      fwCv.ctx.stroke();
    }
    const fwRng = mulberry32(0x1234ab);
    for (let i = 0; i < 48; i++) {
      const ang = fwRng() * Math.PI * 2;
      const dist = 10 + fwRng() * 48;
      fwCv.ctx.fillStyle = fwRng() > 0.4 ? 'rgba(255,255,255,0.65)' : 'rgba(186,230,253,0.55)';
      fwCv.ctx.beginPath();
      fwCv.ctx.arc(64 + Math.cos(ang) * dist, 64 + Math.sin(ang) * dist, 1.2 + fwRng() * 2.2, 0, Math.PI * 2);
      fwCv.ctx.fill();
    }
    this.fountainWaterMat = regMat(
      new THREE.MeshPhysicalMaterial({
        map: regTex(makeSmoothTex(fwCv.canvas, 1, 1)),
        color: 0xe0f2fe,
        emissive: 0x0284c7,
        emissiveIntensity: 0.48,
        bumpMap: bumps?.waterBump ?? null,
        bumpScale: 0.055,
        roughness: 0.05,
        metalness: 0.24,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 1.0,
        transparent: true,
        opacity: 0.9,
      })
    );

    // 6. Textured Multi-Tone Anime Pixel-Art Foliage, Sakura Blossoms, Bamboo Fronds & Shutters
    let leafSeedCounter = 0x2f6e2b1;
    const buildLeafTex = (baseHex: string, darkHex: string, midHex: string, hiHex: string, speckHex?: string) => {
      const rng = mulberry32((leafSeedCounter += 0x9e3779b9));
      const cv = makeSmoothCanvas(128, 128);
      cv.ctx.fillStyle = baseHex;
      cv.ctx.fillRect(0, 0, 128, 128);
      // Organic wrapped overlapping rounded leaf clusters (zero lattice striping)
      const drawWrapped = (x: number, y: number, r: number, color: string) => {
        cv.ctx.fillStyle = color;
        for (const dx of [-128, 0, 128]) {
          for (const dy of [-128, 0, 128]) {
            if (x + dx + r < 0 || x + dx - r > 128 || y + dy + r < 0 || y + dy - r > 128) continue;
            cv.ctx.beginPath();
            cv.ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
            cv.ctx.fill();
          }
        }
      };
      for (let i = 0; i < 150; i++) {
        drawWrapped(rng() * 128, rng() * 128, 4.5 + rng() * 5.5, rng() > 0.45 ? midHex : darkHex);
      }
      for (let i = 0; i < 110; i++) {
        drawWrapped(rng() * 128, rng() * 128, 2.5 + rng() * 3.8, hiHex);
      }
      if (speckHex) {
        for (let i = 0; i < 70; i++) {
          drawWrapped(rng() * 128, rng() * 128, 1.4 + rng() * 1.8, speckHex);
        }
      }
      return regTex(makeSmoothTex(cv.canvas, 2, 2));
    };

    const makeTexturedFoliageMat = (
      tex: THREE.CanvasTexture,
      emissive = 0x000000,
      emissiveIntensity = 0
    ) =>
      regMat(
        enhanceMaterialStylizedAnime(
          new THREE.MeshStandardMaterial({
            map: tex,
            emissive,
            emissiveIntensity,
            bumpMap: bumps?.foliageBump ?? null,
            bumpScale: 0.044,
            roughness: 0.76,
            metalness: 0.02,
            side: THREE.DoubleSide,
          }),
          {
            rimColor: emissive === 0x831843 || emissive === 0xbe185d ? 0xffd6ec : 0xd8ffe0,
            rimStrength: 0.24,
            shadowTint: emissive === 0x831843 || emissive === 0x500724 ? 0x5c2e6b : 0x1e4a5e,
            shadowShift: 0.22,
            celBlend: 0.24,
          }
        )
      );

    this.foliageGreenMat = makeTexturedFoliageMat(
      buildLeafTex('#1f6e34', '#134420', '#2b8a42', '#4ade80', '#86efac')
    );
    this.foliageDarkGreenMat = makeTexturedFoliageMat(
      buildLeafTex('#114020', '#0a2613', '#195c2f', '#2f8a48')
    );
    this.foliageLightMat = makeTexturedFoliageMat(
      buildLeafTex('#2e8c3f', '#1d662d', '#49b555', '#86efac', '#bbf7d0')
    );
    this.sakuraMat = makeTexturedFoliageMat(
      buildLeafTex('#d85a98', '#a8346e', '#ec72ae', '#fbcfe8', '#ffffff'),
      0x831843,
      0.16
    );
    this.sakuraDeepMat = makeTexturedFoliageMat(
      buildLeafTex('#9e2f6a', '#6d1b49', '#bf4583', '#ec72ae'),
      0x500724,
      0.14
    );
    this.sakuraHighlightMat = makeTexturedFoliageMat(
      buildLeafTex('#f48ec1', '#db5a98', '#f9a8d4', '#fdf2f8', '#ffffff'),
      0xbe185d,
      0.22
    );
    this.voidFoliageMat = makeTexturedFoliageMat(
      buildLeafTex('#5b21b6', '#2e1065', '#7c3aed', '#c084fc', '#e879f9'),
      0x4c1d95,
      0.38
    );
    this.bambooLeafMat = makeTexturedFoliageMat(
      buildLeafTex('#267339', '#144722', '#399e4c', '#86efac', '#bef264')
    );
    this.palmLeafMat = makeTexturedFoliageMat(
      buildLeafTex('#3d8c32', '#22591b', '#55b044', '#a3e635')
    );
    this.bushMat = makeTexturedFoliageMat(
      buildLeafTex('#2a7c3a', '#164d23', '#3ea14c', '#6ee7b7', '#fde047')
    );
    this.shutterNavyMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e3a5f,
        bumpMap: bumps?.woodBump ?? null,
        bumpScale: 0.025,
        roughness: 0.68,
        metalness: 0.08,
      })
    );
    this.shutterCrimsonMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x7f1d1d,
        bumpMap: bumps?.woodBump ?? null,
        bumpScale: 0.025,
        roughness: 0.68,
        metalness: 0.08,
      })
    );
    // Transparent feathered radial scatter of fallen sakura petals (zero solid pink rim or stripes)
    const petalDriftCv = makeSmoothCanvas(128, 128);
    const petalRng = mulberry32(0xf472b6);
    for (let i = 0; i < 240; i++) {
      const ang = petalRng() * Math.PI * 2;
      const normR = Math.pow(petalRng(), 0.72);
      const dist = normR * 56;
      const px = 64 + Math.cos(ang) * dist;
      const py = 64 + Math.sin(ang) * dist;
      const alpha = Math.max(0.18, (1 - normR * 0.85) * 0.88);
      const pick = petalRng();
      petalDriftCv.ctx.fillStyle =
        pick > 0.72
          ? `rgba(255,241,247,${alpha.toFixed(2)})`
          : pick > 0.34
            ? `rgba(249,168,212,${alpha.toFixed(2)})`
            : `rgba(236,114,174,${alpha.toFixed(2)})`;
      petalDriftCv.ctx.beginPath();
      petalDriftCv.ctx.arc(px, py, 1.5 + petalRng() * 2.9, 0, Math.PI * 2);
      petalDriftCv.ctx.fill();
    }
    this.petalDriftMat = regMat(
      new THREE.MeshStandardMaterial({
        map: regTex(makeSmoothTex(petalDriftCv.canvas, 1, 1)),
        transparent: true,
        opacity: 0.92,
        roughness: 0.92,
        depthWrite: false,
      })
    );
    this.berryMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0x9f1239,
        emissiveIntensity: 0.34,
        roughness: 0.32,
      })
    );
    this.mushroomCapMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        roughness: 0.45,
        metalness: 0.04,
      })
    );
    this.mushroomStemMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xf5ebd6,
        roughness: 0.78,
      })
    );
    this.cactusMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b8c47,
        bumpMap: bumps?.foliageBump ?? null,
        bumpScale: 0.03,
        roughness: 0.76,
      })
    );
    this.strawMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xeab308,
        bumpMap: bumps?.clothBump ?? null,
        bumpScale: 0.045,
        roughness: 0.94,
      })
    );

    // 7. Sculpted Organic Granite / Mossy Stone & Mineral Crystals
    const rockCanvas = makeSmoothCanvas(128, 128);
    const rockRng = mulberry32(0x475569);
    rockCanvas.ctx.fillStyle = '#526071';
    rockCanvas.ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 320; i++) {
      const px = rockRng() * 128;
      const py = rockRng() * 128;
      const pick = rockRng();
      rockCanvas.ctx.fillStyle = pick < 0.34 ? '#334155' : pick < 0.67 ? '#94a3b8' : '#475569';
      rockCanvas.ctx.beginPath();
      rockCanvas.ctx.arc(px, py, 2.5 + rockRng() * 5.5, 0, Math.PI * 2);
      rockCanvas.ctx.fill();
    }
    const rockTex = regTex(makeSmoothTex(rockCanvas.canvas, 2, 2));
    this.rockStoneMat = regMat(
      new THREE.MeshStandardMaterial({
        map: rockTex,
        bumpMap: bumps?.stoneBump ?? null,
        bumpScale: 0.05,
        color: 0xdbe4ef,
        roughness: 0.86,
        metalness: 0.06,
      })
    );
    this.mossStoneMat = regMat(
      new THREE.MeshStandardMaterial({
        map: rockTex,
        bumpMap: bumps?.foliageBump ?? null,
        bumpScale: 0.04,
        color: 0x65a30d,
        roughness: 0.9,
        metalness: 0.02,
      })
    );
    this.darkRockMat = regMat(
      new THREE.MeshStandardMaterial({
        map: rockTex,
        bumpMap: bumps?.stoneBump ?? null,
        bumpScale: 0.055,
        color: 0x475569,
        roughness: 0.82,
        metalness: 0.1,
      })
    );
    this.crystalVioletMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xc084fc,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.82,
        roughness: 0.09,
        metalness: 0.28,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        reflectivity: 1.0,
        flatShading: true,
      })
    );
    this.frostCrystalMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x67e8f9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.76,
        roughness: 0.08,
        metalness: 0.3,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        reflectivity: 1.0,
        flatShading: true,
      })
    );
    this.amberCrystalMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.84,
        roughness: 0.1,
        metalness: 0.32,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        reflectivity: 1.0,
        flatShading: true,
      })
    );
    const bambooCv = makeSmoothCanvas(64, 128);
    const bamGrad = bambooCv.ctx.createLinearGradient(0, 0, 64, 0);
    bamGrad.addColorStop(0, '#14532d');
    bamGrad.addColorStop(0.35, '#22a355');
    bamGrad.addColorStop(0.65, '#4ade80');
    bamGrad.addColorStop(1, '#166534');
    bambooCv.ctx.fillStyle = bamGrad;
    bambooCv.ctx.fillRect(0, 0, 64, 128);
    for (let y = 0; y < 128; y += 32) {
      bambooCv.ctx.fillStyle = '#0f3f22';
      bambooCv.ctx.fillRect(0, y, 64, 3);
      bambooCv.ctx.fillStyle = '#a7f3d0';
      bambooCv.ctx.fillRect(0, y + 3, 64, 2);
    }
    this.jadeBambooMat = regMat(
      new THREE.MeshPhysicalMaterial({
        map: regTex(makeSmoothTex(bambooCv.canvas, 1, 2)),
        bumpMap: bumps?.woodBump ?? null,
        bumpScale: 0.025,
        roughness: 0.38,
        metalness: 0.05,
        clearcoat: 0.42,
        clearcoatRoughness: 0.28,
      })
    );
    this.glowMushroomCapMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x2dd4bf,
        emissive: 0x0d9488,
        emissiveIntensity: 0.92,
        roughness: 0.26,
        metalness: 0.08,
        clearcoat: 0.72,
        clearcoatRoughness: 0.14,
      })
    );
    this.coralPinkMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xfb7185,
        emissive: 0x9f1239,
        emissiveIntensity: 0.22,
        roughness: 0.62,
        metalness: 0.04,
      })
    );
    this.coralTealMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x0f766e,
        emissiveIntensity: 0.24,
        roughness: 0.58,
        metalness: 0.05,
      })
    );
    this.crimsonPagodaMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        bumpMap: bumps?.woodBump ?? null,
        bumpScale: 0.025,
        roughness: 0.48,
        metalness: 0.08,
      })
    );
    const banner = makeSmoothCanvas(64, 128);
    banner.ctx.fillStyle = '#7f1d1d';
    banner.ctx.fillRect(0, 0, 64, 128);
    banner.ctx.fillStyle = '#d97706';
    banner.ctx.fillRect(4, 4, 56, 6);
    banner.ctx.fillRect(4, 118, 56, 6);
    banner.ctx.fillStyle = '#facc15';
    banner.ctx.beginPath();
    banner.ctx.arc(32, 54, 13, 0, Math.PI * 2);
    banner.ctx.fill();
    banner.ctx.fillStyle = '#991b1b';
    banner.ctx.fillRect(28, 44, 8, 20);
    this.royalBannerMat = regMat(
      new THREE.MeshPhysicalMaterial({
        map: regTex(makeSmoothTex(banner.canvas)),
        bumpMap: bumps?.clothBump ?? null,
        bumpScale: 0.03,
        roughness: 0.72,
        sheen: 0.55,
        sheenRoughness: 0.55,
        sheenColor: new THREE.Color(0xfca5a5),
        side: THREE.DoubleSide,
      })
    );

    // 8. Grounded Soft Contact Shadow Disc
    this.groundShadowMat = regMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    this.shadowDiscGeo = new THREE.CircleGeometry(0.5, 18);
    this.shadowDiscGeo.rotateX(-Math.PI / 2);
    this.geometries.push(this.shadowDiscGeo);

    // Pre-build a few shared organic canopy & rock variants for fast prop instantiation
    for (let i = 0; i < 4; i++) {
      this.cachedCanopyGeos.push(this.trackGeometry(createFoliageCanopyClusterGeometry(i * 3.1 + 1, 0.72)));
      this.cachedRockGeos.push(this.trackGeometry(createSculptedRockGeometry(i * 7 + 3, 0.45, 2)));
    }
    this.cachedTrunkGeo = this.trackGeometry(createOrganicTrunkGeometry(0.22, 0.1, 1.55, 0.07, 0.04));
    this.cachedPalmTrunkGeo = this.trackGeometry(createOrganicTrunkGeometry(0.18, 0.09, 2.35, 0.28, 0.06));
  }

  public trackGeometry<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private createBeveledBox(w: number, h: number, d: number, bevel = 0.03): THREE.BufferGeometry {
    const hw = Math.max(0.02, w * 0.5 - bevel);
    const hh = Math.max(0.02, h * 0.5 - bevel);
    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hh);
    shape.lineTo(hw, -hh);
    shape.lineTo(hw, hh);
    shape.lineTo(-hw, hh);
    shape.closePath();
    const depth = Math.max(0.02, d - bevel * 2);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      steps: 1,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -depth * 0.5);
    geo.computeVertexNormals();
    return this.trackGeometry(geo);
  }

  private addFramedWindow(
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rotY = 0,
    isCrimson = false
  ): void {
    const winGroup = new THREE.Group();
    winGroup.position.set(x, y, z);
    winGroup.rotation.y = rotY;

    const frame = new THREE.Mesh(this.createBeveledBox(w + 0.14, h + 0.14, 0.09, 0.015), this.woodWallMat);
    const sill = new THREE.Mesh(this.createBeveledBox(w + 0.24, 0.075, 0.16, 0.012), this.stoneWallMat);
    sill.position.set(0, -h * 0.54, 0.045);
    const pane = new THREE.Mesh(this.createBeveledBox(w, h, 0.05, 0.008), this.warmGlowMat);
    pane.position.z = 0.036;
    const mullionV = new THREE.Mesh(this.createBeveledBox(0.045, h, 0.06, 0.006), this.woodWallMat);
    mullionV.position.z = 0.048;
    const mullionH = new THREE.Mesh(this.createBeveledBox(w, 0.045, 0.06, 0.006), this.woodWallMat);
    mullionH.position.z = 0.048;
    const shutterMat = isCrimson ? this.shutterCrimsonMat : this.shutterNavyMat;
    const shutterGeo = this.createBeveledBox(w * 0.28, h * 0.98, 0.045, 0.008);
    const shutterL = new THREE.Mesh(shutterGeo, shutterMat);
    shutterL.position.set(-w * 0.68, 0, 0.042);
    const shutterR = new THREE.Mesh(shutterGeo, shutterMat);
    shutterR.position.set(w * 0.68, 0, 0.042);
    // Overflowing wooden flower box beneath sill
    const box = new THREE.Mesh(this.createBeveledBox(w * 1.05, 0.1, 0.15, 0.012), this.woodTableMat);
    box.position.set(0, -h * 0.54 - 0.05, 0.1);
    const greenery = new THREE.Mesh(this.createBeveledBox(w * 0.92, 0.08, 0.12, 0.018), this.foliageLightMat);
    greenery.position.set(0, -h * 0.54 + 0.02, 0.11);
    const flowerColors = [0xf472b6, 0xfde047, 0xfb7185];
    const dotGeo = this.trackGeometry(new THREE.SphereGeometry(0.048, 6, 5));
    for (let i = 0; i < 3; i++) {
      const fl = new THREE.Mesh(
        dotGeo,
        i === 0 ? this.berryMat : i === 1 ? this.goldTrimMat : this.sakuraHighlightMat
      );
      fl.position.set((i - 1) * (w * 0.28), -h * 0.54 + 0.06, 0.13 + (i % 2) * 0.02);
      void flowerColors;
      winGroup.add(fl);
    }
    winGroup.add(frame, sill, pane, mullionV, mullionH, shutterL, shutterR, box, greenery);
    parent.add(winGroup);
  }

  private addFramedDoor(
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    withLantern = true
  ): void {
    const doorGroup = new THREE.Group();
    doorGroup.position.set(x, y, z);

    const stoneStep = new THREE.Mesh(this.createBeveledBox(w + 0.28, 0.12, 0.36, 0.02), this.stoneWallMat);
    stoneStep.position.set(0, 0.06, 0.12);
    const frame = new THREE.Mesh(this.createBeveledBox(w + 0.16, h + 0.1, 0.1, 0.018), this.woodWallMat);
    frame.position.set(0, h * 0.5 + 0.1, 0);
    const slab = new THREE.Mesh(this.createBeveledBox(w, h, 0.06, 0.012), this.woodTableMat);
    slab.position.set(0, h * 0.5 + 0.1, 0.025);
    const strapGeo = this.createBeveledBox(w * 0.86, 0.035, 0.02, 0.005);
    const strapTop = new THREE.Mesh(strapGeo, this.ironMat);
    strapTop.position.set(0, h * 0.72 + 0.1, 0.06);
    const strapBot = new THREE.Mesh(strapGeo, this.ironMat);
    strapBot.position.set(0, h * 0.28 + 0.1, 0.06);
    const handle = new THREE.Mesh(this.trackGeometry(new THREE.SphereGeometry(0.038, 8, 8)), this.goldTrimMat);
    handle.position.set(w * 0.3, h * 0.48 + 0.1, 0.075);
    doorGroup.add(stoneStep, frame, slab, strapTop, strapBot, handle);

    if (withLantern) {
      const bracket = new THREE.Mesh(this.createBeveledBox(0.05, 0.05, 0.2, 0.01), this.ironMat);
      bracket.position.set(0, h + 0.22, 0.12);
      const lamp = new THREE.Mesh(this.trackGeometry(new THREE.OctahedronGeometry(0.08, 0)), this.warmGlowMat);
      lamp.position.set(0, h + 0.13, 0.19);
      doorGroup.add(bracket, lamp);
    }
    parent.add(doorGroup);
  }

  /**
   * Builds full 3D architectural buildings, towers, forges, market stalls, tents, and arches.
   * Returns true so the flat 2D sprite card is hidden when replaced by pure 3D geometry.
   */
  public attachArchitecturalVolume(
    parent: THREE.Group,
    kind: PropKind,
    facadeW: number,
    facadeH: number
  ): boolean {
    const isHouse = kind === 'house' || kind === 'house_red' || kind === 'tavern';
    if (isHouse) {
      const isTavern = kind === 'tavern';
      const isRed = kind === 'house_red' || isTavern;
      const bodyW = facadeW * (isTavern ? 0.84 : 0.78);
      const bodyH = facadeH * (isTavern ? 0.5 : 0.45);
      const depth = Math.min(2.8, facadeW * (isTavern ? 0.54 : 0.46));
      const cz = -depth * 0.38;
      const frontZ = cz + depth * 0.5;
      const backZ = cz - depth * 0.5;

      // Grounded stone plinth foundation (proud of plaster wall for sharp silhouette)
      const plinthH = 0.3;
      const plinth = new THREE.Mesh(
        this.createBeveledBox(bodyW + 0.22, plinthH, depth + 0.22, 0.035),
        this.stoneWallMat
      );
      plinth.position.set(0, plinthH * 0.5, cz);
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      parent.add(plinth);

      // Plaster main body
      const wallBox = new THREE.Mesh(
        this.createBeveledBox(bodyW, bodyH, depth, 0.025),
        this.plasterTimberMat
      );
      wallBox.position.set(0, plinthH + bodyH * 0.5 - 0.02, cz);
      wallBox.castShadow = true;
      wallBox.receiveShadow = true;
      parent.add(wallBox);

      // Bold protruding Tudor Half-Timber Framing (posts, belt beams, studs & diagonal braces clearly proud of frontZ!)
      const postGeo = this.createBeveledBox(0.15, bodyH + 0.08, 0.14, 0.015);
      const quoinGeo = this.createBeveledBox(0.22, 0.15, 0.18, 0.015);
      for (const sx of [-1, 1]) {
        for (const sz of [frontZ + 0.035, backZ - 0.035]) {
          const post = new THREE.Mesh(postGeo, this.woodWallMat);
          post.position.set(sx * (bodyW * 0.49), plinthH + bodyH * 0.5 - 0.02, sz);
          parent.add(post);
          for (let q = 0; q < 3; q++) {
            const quoin = new THREE.Mesh(quoinGeo, this.stoneWallMat);
            quoin.position.set(sx * (bodyW * 0.505), plinthH + 0.18 + q * 0.34, sz);
            parent.add(quoin);
          }
        }
      }
      // Vertical intermediate timber studs + diagonal Tudor braces on front wall
      const studGeo = this.createBeveledBox(0.1, bodyH + 0.04, 0.09, 0.01);
      for (const frac of [-0.23, 0.23]) {
        const stud = new THREE.Mesh(studGeo, this.woodWallMat);
        stud.position.set(bodyW * frac, plinthH + bodyH * 0.5 - 0.02, frontZ + 0.045);
        parent.add(stud);
      }
      const braceGeo = this.createBeveledBox(0.085, bodyH * 0.52, 0.085, 0.01);
      for (const sx of [-1, 1]) {
        const brace = new THREE.Mesh(braceGeo, this.woodWallMat);
        brace.position.set(sx * bodyW * 0.36, plinthH + bodyH * 0.72, frontZ + 0.048);
        brace.rotation.z = sx * 0.58;
        parent.add(brace);
      }
      const beltFront = new THREE.Mesh(this.createBeveledBox(bodyW + 0.18, 0.13, 0.13, 0.015), this.woodWallMat);
      beltFront.position.set(0, plinthH + bodyH * 0.56, frontZ + 0.05);
      const beltTop = new THREE.Mesh(this.createBeveledBox(bodyW + 0.22, 0.14, depth + 0.22, 0.015), this.woodWallMat);
      beltTop.position.set(0, plinthH + bodyH - 0.03, cz);
      parent.add(beltFront, beltTop);

      // Protruding second-story timber jetty corbel brackets for authentic fantasy JRPG depth
      const corbelGeo = this.createBeveledBox(0.11, 0.22, 0.2, 0.012);
      for (const cf of isTavern ? [-0.42, -0.18, 0.18, 0.42] : [-0.36, 0.36]) {
        const corbel = new THREE.Mesh(corbelGeo, this.woodWallMat);
        corbel.position.set(bodyW * cf, plinthH + bodyH * 0.5 - 0.08, frontZ + 0.075);
        corbel.rotation.x = 0.28;
        parent.add(corbel);
      }

      // Sculpted overhanging gabled 3D roof
      const roofMat = isRed ? this.redRoofMat : this.blueRoofMat;
      const roofW = bodyW * 1.18;
      const roofH = facadeH * 0.38;
      const roofDepth = depth + 0.48;
      const roof = new THREE.Mesh(
        this.trackGeometry(createOverhangingRoofGeometry(roofW, roofH, roofDepth, 0.12)),
        roofMat
      );
      roof.position.set(0, plinthH + bodyH - 0.04, cz);
      roof.castShadow = true;
      roof.receiveShadow = true;
      parent.add(roof);

      // Gable plaster infill triangle + proud gable timber rafters & ridge finial
      const gableShape = new THREE.Shape();
      gableShape.moveTo(-bodyW * 0.48, 0);
      gableShape.lineTo(bodyW * 0.48, 0);
      gableShape.lineTo(0, roofH * 0.96);
      gableShape.closePath();
      const gableGeo = this.trackGeometry(
        new THREE.ExtrudeGeometry(gableShape, { depth: depth - 0.02, bevelEnabled: false })
      );
      gableGeo.translate(0, 0, -(depth - 0.02) * 0.5);
      gableGeo.computeVertexNormals();
      const gableMesh = new THREE.Mesh(gableGeo, this.plasterTimberMat);
      gableMesh.position.set(0, plinthH + bodyH - 0.04, cz);
      parent.add(gableMesh);

      const gableKing = new THREE.Mesh(this.createBeveledBox(0.11, roofH * 0.88, 0.1, 0.01), this.woodWallMat);
      gableKing.position.set(0, plinthH + bodyH + roofH * 0.4, frontZ + 0.045);
      // Decorative timber roof ridge beam & gilded gable finials
      const ridgeBeam = new THREE.Mesh(this.createBeveledBox(0.13, 0.13, roofDepth + 0.18, 0.018), this.woodWallMat);
      ridgeBeam.position.set(0, plinthH + bodyH + roofH - 0.06, cz);
      const finialGeo = this.trackGeometry(new THREE.OctahedronGeometry(0.12, 0));
      const finialFront = new THREE.Mesh(finialGeo, this.goldTrimMat);
      finialFront.position.set(0, plinthH + bodyH + roofH + 0.08, frontZ + 0.24);
      const finialBack = new THREE.Mesh(finialGeo, this.goldTrimMat);
      finialBack.position.set(0, plinthH + bodyH + roofH + 0.08, backZ - 0.24);
      parent.add(gableKing, ridgeBeam, finialFront, finialBack);

      // Stone chimney stack with rimmed cap & warm ember glow tint
      const chimH = facadeH * 0.38;
      const chim = new THREE.Mesh(this.createBeveledBox(0.38, chimH, 0.38, 0.025), this.stoneWallMat);
      chim.position.set(bodyW * 0.28, plinthH + bodyH + chimH * 0.4, cz - depth * 0.18);
      const chimCap = new THREE.Mesh(this.createBeveledBox(0.48, 0.1, 0.48, 0.015), this.darkRockMat);
      chimCap.position.set(bodyW * 0.28, plinthH + bodyH + chimH * 0.9, cz - depth * 0.18);
      parent.add(chim, chimCap);

      // Prominent doorway & large warm mullioned windows with shutters + flower boxes
      const doorW = isTavern ? 0.76 : 0.56;
      const doorH = Math.min(bodyH * 0.84, 1.12);
      const doorX = isTavern ? 0 : -bodyW * 0.19;
      this.addFramedDoor(parent, doorX, plinthH * 0.4, frontZ + 0.065, doorW, doorH, true);

      // Lower dark-timber wainscoting rail + corner accent band so lower wall feels crafted
      const wainscot = new THREE.Mesh(this.createBeveledBox(bodyW + 0.1, 0.12, 0.1, 0.012), this.woodWallMat);
      wainscot.position.set(0, plinthH + 0.08, frontZ + 0.045);
      parent.add(wainscot);

      // Window flower boxes packed with vibrant geranium/marigold blossoms + warm wall sconces
      const addFlowerBox = (fx: number, fy: number, fz: number, fw: number) => {
        const box = new THREE.Mesh(this.createBeveledBox(fw + 0.08, 0.13, 0.16, 0.014), this.woodTableMat);
        box.position.set(fx, fy, fz);
        parent.add(box);
        for (let i = -1; i <= 1; i++) {
          const bloom = new THREE.Mesh(
            this.cachedCanopyGeos[(Math.abs(Math.round(fx * 13 + fy * 7)) + i + 2) % this.cachedCanopyGeos.length],
            i === 0 ? this.berryMat : this.goldTrimMat
          );
          bloom.scale.set(0.11, 0.09, 0.1);
          bloom.position.set(fx + i * (fw * 0.28), fy + 0.1, fz + 0.02);
          parent.add(bloom);
        }
      };

      const winY = plinthH + bodyH * 0.5;
      const winW = isTavern ? 0.58 : 0.54;
      const winH = isTavern ? 0.54 : 0.5;
      if (isTavern) {
        this.addFramedWindow(parent, -bodyW * 0.34, winY, frontZ + 0.065, winW, winH, 0, true);
        this.addFramedWindow(parent, bodyW * 0.34, winY, frontZ + 0.065, winW, winH, 0, true);
        addFlowerBox(-bodyW * 0.34, winY - winH * 0.5 - 0.08, frontZ + 0.11, winW);
        addFlowerBox(bodyW * 0.34, winY - winH * 0.5 - 0.08, frontZ + 0.11, winW);
        // Second-story warm glowing gable window + twin hooded gable windows with flower boxes
        this.addFramedWindow(parent, 0, plinthH + bodyH + roofH * 0.32, frontZ + 0.065, 0.46, 0.46, 0, true);
        addFlowerBox(0, plinthH + bodyH + roofH * 0.32 - 0.3, frontZ + 0.11, 0.46);
        for (const dx of [-bodyW * 0.32, bodyW * 0.32]) {
          const wy = plinthH + bodyH + roofH * 0.25;
          const dFrame = new THREE.Mesh(this.createBeveledBox(0.56, 0.46, 0.16, 0.018), this.woodWallMat);
          dFrame.position.set(dx, wy, frontZ + 0.05);
          const dHood = new THREE.Mesh(
            this.trackGeometry(createOverhangingRoofGeometry(0.68, 0.22, 0.34, 0.04)),
            this.redRoofMat
          );
          dHood.position.set(dx, wy + 0.25, frontZ + 0.14);
          dHood.castShadow = true;
          parent.add(dFrame, dHood);
          this.addFramedWindow(parent, dx, wy, frontZ + 0.13, 0.36, 0.34, 0, true);
          addFlowerBox(dx, wy - 0.24, frontZ + 0.16, 0.36);
        }

        // Tavern covered wooden porch awning + sturdy posts + flanking glowing sconces + timber bench
        const porch = new THREE.Mesh(this.createBeveledBox(bodyW * 0.62, 0.11, 0.68, 0.018), this.redRoofMat);
        porch.position.set(0, plinthH + doorH + 0.22, frontZ + 0.36);
        porch.rotation.x = 0.24;
        porch.castShadow = true;
        parent.add(porch);
        for (const sx of [-1, 1]) {
          const pp = new THREE.Mesh(this.createBeveledBox(0.12, doorH + 0.22, 0.12, 0.012), this.woodWallMat);
          pp.position.set(sx * bodyW * 0.27, plinthH + (doorH + 0.22) * 0.5 - 0.04, frontZ + 0.6);
          pp.castShadow = true;
          const lanternSconce = new THREE.Mesh(
            this.trackGeometry(new THREE.OctahedronGeometry(0.13, 0)),
            this.warmGlowMat
          );
          lanternSconce.position.set(sx * bodyW * 0.27, plinthH + doorH - 0.04, frontZ + 0.72);
          parent.add(pp, lanternSconce);
        }
        // Cozy wooden tavern bench along left wall front
        const benchSeat = new THREE.Mesh(this.createBeveledBox(0.82, 0.08, 0.28, 0.012), this.woodTableMat);
        benchSeat.position.set(-bodyW * 0.32, 0.28, frontZ + 0.26);
        const benchLegL = new THREE.Mesh(this.createBeveledBox(0.08, 0.26, 0.24, 0.008), this.woodWallMat);
        benchLegL.position.set(-bodyW * 0.32 - 0.3, 0.14, frontZ + 0.26);
        const benchLegR = benchLegL.clone();
        benchLegR.position.x = -bodyW * 0.32 + 0.3;
        parent.add(benchSeat, benchLegL, benchLegR);

        // Hanging tavern guild sign mounted cleanly to right corner post
        const signArm = new THREE.Mesh(this.createBeveledBox(0.56, 0.06, 0.06, 0.008), this.ironMat);
        signArm.position.set(bodyW * 0.58, plinthH + bodyH * 0.78, frontZ + 0.06);
        const signBoard = new THREE.Mesh(this.createBeveledBox(0.42, 0.52, 0.055, 0.012), this.woodTableMat);
        signBoard.position.set(bodyW * 0.68, plinthH + bodyH * 0.56, frontZ + 0.06);
        const signCrest = new THREE.Mesh(this.trackGeometry(new THREE.CircleGeometry(0.12, 12)), this.goldTrimMat);
        signCrest.position.set(bodyW * 0.68, plinthH + bodyH * 0.56, frontZ + 0.095);
        parent.add(signArm, signBoard, signCrest);
      } else {
        this.addFramedWindow(parent, bodyW * 0.22, winY, frontZ + 0.065, winW, winH, 0, isRed);
        addFlowerBox(bodyW * 0.22, winY - winH * 0.5 - 0.08, frontZ + 0.11, winW);
        this.addFramedWindow(parent, 0, plinthH + bodyH + roofH * 0.3, frontZ + 0.065, 0.38, 0.36, 0, isRed);
      }

      // Lived-in props tucked along house wall (banded oak barrel + wooden crate + lush corner shrub)
      const barrel = new THREE.Mesh(
        this.trackGeometry(createOrganicLatheGeometry([[0.001, 0], [0.18, 0.02], [0.22, 0.22], [0.18, 0.42], [0.001, 0.44]], 12)),
        this.woodTableMat
      );
      barrel.position.set(bodyW * 0.4, 0.02, frontZ + 0.28);
      const hoopGeo = this.trackGeometry(new THREE.TorusGeometry(0.212, 0.016, 6, 14));
      const hoopTop = new THREE.Mesh(hoopGeo, this.ironMat);
      hoopTop.rotation.x = Math.PI * 0.5;
      hoopTop.position.set(bodyW * 0.4, 0.34, frontZ + 0.28);
      const hoopBot = hoopTop.clone();
      hoopBot.position.y = 0.14;
      const crate = new THREE.Mesh(this.createBeveledBox(0.38, 0.34, 0.38, 0.02), this.woodWallMat);
      crate.position.set(-bodyW * 0.41, 0.17, frontZ + 0.28);
      const bushCluster = new THREE.Mesh(this.cachedCanopyGeos[0], this.bushMat);
      bushCluster.scale.set(0.46, 0.34, 0.4);
      bushCluster.position.set(-bodyW * 0.42, 0.22, frontZ + 0.56);
      parent.add(barrel, hoopTop, hoopBot, crate, bushCluster);

      // Side wall windows for true 3D orbital beauty
      this.addFramedWindow(parent, -bodyW * 0.5 - 0.055, winY, cz, 0.48, 0.44, -Math.PI * 0.5, isRed);
      this.addFramedWindow(parent, bodyW * 0.5 + 0.055, winY, cz, 0.48, 0.44, Math.PI * 0.5, isRed);
      return true;
    }

    if (kind === 'fishing_cabin') {
      const bodyW = facadeW * 0.78;
      const bodyH = facadeH * 0.44;
      const depth = Math.min(2.1, facadeW * 0.44);
      const cz = -depth * 0.35;
      const frontZ = cz + depth * 0.5;

      const deck = new THREE.Mesh(this.createBeveledBox(bodyW + 0.3, 0.16, depth + 0.46, 0.025), this.woodTableMat);
      deck.position.set(0, 0.12, cz + 0.12);
      parent.add(deck);

      const box = new THREE.Mesh(this.createBeveledBox(bodyW, bodyH, depth, 0.03), this.woodWallMat);
      box.position.set(0, 0.2 + bodyH * 0.5, cz);
      box.castShadow = true;
      box.receiveShadow = true;
      parent.add(box);

      const roof = new THREE.Mesh(
        this.trackGeometry(createOverhangingRoofGeometry(bodyW * 1.15, facadeH * 0.33, depth + 0.42, 0.09)),
        this.greenRoofMat
      );
      roof.position.set(0, 0.18 + bodyH, cz);
      roof.castShadow = true;
      parent.add(roof);

      this.addFramedDoor(parent, -bodyW * 0.16, 0.12, frontZ + 0.02, 0.42, Math.min(bodyH * 0.72, 0.8), true);
      this.addFramedWindow(parent, bodyW * 0.22, 0.2 + bodyH * 0.52, frontZ + 0.02, 0.34, 0.3, 0);
      this.addFramedWindow(parent, -bodyW * 0.5 - 0.02, 0.2 + bodyH * 0.52, cz, 0.34, 0.3, -Math.PI * 0.5);
      return true;
    }

    if (kind === 'windmill' || kind === 'watchtower' || kind === 'ruin_tower') {
      const rad = Math.max(0.62, facadeW * 0.34);
      const h = Math.max(2.1, facadeH * 0.72);
      const cz = -rad * 0.36;
      const frontZ = cz + rad;

      const plinth = new THREE.Mesh(
        this.trackGeometry(new THREE.CylinderGeometry(rad * 1.08, rad * 1.14, 0.26, 16)),
        this.darkRockMat
      );
      plinth.position.set(0, 0.13, cz);
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      parent.add(plinth);

      const cyl = new THREE.Mesh(
        this.trackGeometry(new THREE.CylinderGeometry(rad * 0.84, rad * 1.04, h, 16)),
        this.stoneWallMat
      );
      cyl.position.set(0, h * 0.5 + 0.12, cz);
      cyl.castShadow = true;
      cyl.receiveShadow = true;
      parent.add(cyl);

      this.addFramedDoor(parent, 0, 0.1, frontZ - 0.02, 0.44, 0.78, kind !== 'ruin_tower');
      this.addFramedWindow(parent, 0, h * 0.56, frontZ * 0.86, 0.24, 0.32, 0);

      if (kind === 'windmill' || kind === 'watchtower') {
        const capH = facadeH * 0.24;
        const rim = new THREE.Mesh(
          this.trackGeometry(new THREE.TorusGeometry(rad * 0.88, 0.06, 8, 18)),
          this.woodWallMat
        );
        rim.rotation.x = Math.PI * 0.5;
        rim.position.set(0, h + 0.12, cz);
        const cap = new THREE.Mesh(
          this.trackGeometry(new THREE.ConeGeometry(rad * 1.08, capH, 16)),
          kind === 'windmill' ? this.redRoofMat : this.blueRoofMat
        );
        cap.position.set(0, h + 0.1 + capH * 0.48, cz);
        cap.castShadow = true;
        const finial = new THREE.Mesh(this.trackGeometry(new THREE.SphereGeometry(0.08, 10, 10)), this.goldTrimMat);
        finial.position.set(0, h + 0.1 + capH, cz);
        parent.add(rim, cap, finial);
      } else {
        // Crenellated stone ruin battlements
        for (let b = 0; b < 6; b++) {
          if (b === 2) continue; // broken gap for ruined silhouette
          const a = (b / 6) * Math.PI * 2;
          const merlon = new THREE.Mesh(this.createBeveledBox(0.28, 0.32, 0.24, 0.02), this.darkRockMat);
          merlon.position.set(Math.cos(a) * rad * 0.78, h + 0.22, cz + Math.sin(a) * rad * 0.78);
          merlon.rotation.y = -a;
          parent.add(merlon);
        }
      }
      return true;
    }

    if (kind === 'forge') {
      const w = Math.max(1.8, facadeW * 0.8);
      const h = Math.max(1.4, facadeH * 0.65);
      // Stone hearth & tapered chimney on left
      const hearth = new THREE.Mesh(this.createBeveledBox(w * 0.54, h * 0.58, 1.15, 0.03), this.stoneWallMat);
      hearth.position.set(-w * 0.2, h * 0.29, -0.35);
      hearth.castShadow = true;
      const hood = new THREE.Mesh(
        this.trackGeometry(new THREE.CylinderGeometry(0.24, 0.48, h * 0.55, 8)),
        this.darkRockMat
      );
      hood.position.set(-w * 0.2, h * 0.82, -0.35);
      const embers = new THREE.Mesh(
        this.trackGeometry(new THREE.SphereGeometry(0.26, 12, 10)),
        this.forgeEmberMat
      );
      embers.scale.set(1.2, 0.55, 0.9);
      embers.position.set(-w * 0.2, h * 0.24, 0.12);

      // Wooden timber shelter awning on right
      const shelterRoof = new THREE.Mesh(
        this.trackGeometry(createOverhangingRoofGeometry(w * 0.65, 0.42, 1.32, 0.06)),
        this.woodTableMat
      );
      shelterRoof.position.set(w * 0.14, h * 0.64, -0.3);
      for (const sx of [-w * 0.14, w * 0.42]) {
        const post = new THREE.Mesh(this.createBeveledBox(0.1, h * 0.64, 0.1, 0.015), this.woodWallMat);
        post.position.set(sx, h * 0.32, 0.26);
        parent.add(post);
      }

      // Sculpted Iron Anvil in front-right
      const anvilBase = new THREE.Mesh(this.createBeveledBox(0.32, 0.18, 0.24, 0.02), this.woodWallMat);
      anvilBase.position.set(w * 0.24, 0.09, 0.26);
      const anvilTop = new THREE.Mesh(this.createBeveledBox(0.42, 0.14, 0.18, 0.02), this.ironMat);
      anvilTop.position.set(w * 0.24, 0.25, 0.26);
      parent.add(hearth, hood, embers, shelterRoof, anvilBase, anvilTop);
      return true;
    }

    if (kind === 'stall_red' || kind === 'stall_blue') {
      const w = Math.max(1.3, facadeW * 0.72);
      const h = Math.max(1.25, facadeH * 0.58);
      const counter = new THREE.Mesh(this.createBeveledBox(w, h * 0.38, 0.78, 0.025), this.woodTableMat);
      counter.position.set(0, h * 0.19, -0.2);
      counter.castShadow = true;
      parent.add(counter);

      for (const sx of [-w * 0.44, w * 0.44]) {
        for (const sz of [-0.52, 0.12]) {
          const post = new THREE.Mesh(this.createBeveledBox(0.08, h, 0.08, 0.012), this.woodWallMat);
          post.position.set(sx, h * 0.5, sz);
          parent.add(post);
        }
      }
      const canopy = new THREE.Mesh(
        this.trackGeometry(createDrapedClothGeometry(w + 0.18, w + 0.26, 1.05, 0.02, 5, 0.04, 14, 6)),
        kind === 'stall_red' ? this.redRoofMat : this.blueRoofMat
      );
      canopy.rotation.x = -Math.PI * 0.42;
      canopy.position.set(0, h + 0.04, -0.68);
      canopy.castShadow = true;
      parent.add(canopy);
      return true;
    }

    if (kind === 'tent_camp' || kind === 'tent_desert') {
      const mat = kind === 'tent_camp' ? this.tentGreenMat : this.tentSandMat;
      const w = Math.max(1.25, facadeW * 0.75);
      const h = Math.max(1.15, facadeH * 0.65);
      const depth = w * 1.05;
      // Twin draped canvas slopes forming a peaked ridge tent with open doorway!
      const slopeL = new THREE.Mesh(
        this.trackGeometry(createDrapedClothGeometry(depth, depth + 0.12, w * 0.68, 0.018, 3, 0.03, 10, 8)),
        mat
      );
      slopeL.position.set(0, h, -0.18);
      slopeL.rotation.y = -Math.PI * 0.5;
      slopeL.rotation.z = -0.68;
      slopeL.castShadow = true;
      const slopeR = new THREE.Mesh(
        this.trackGeometry(createDrapedClothGeometry(depth, depth + 0.12, w * 0.68, 0.018, 3, 0.03, 10, 8)),
        mat
      );
      slopeR.position.set(0, h, -0.18);
      slopeR.rotation.y = Math.PI * 0.5;
      slopeR.rotation.z = 0.68;
      slopeR.castShadow = true;

      const ridge = new THREE.Mesh(
        this.trackGeometry(new THREE.CylinderGeometry(0.04, 0.04, depth + 0.24, 8)),
        this.woodWallMat
      );
      ridge.rotation.x = Math.PI * 0.5;
      ridge.position.set(0, h, -0.18);
      const poleF = new THREE.Mesh(this.trackGeometry(new THREE.CylinderGeometry(0.04, 0.05, h, 8)), this.woodWallMat);
      poleF.position.set(0, h * 0.5, depth * 0.5 - 0.18);
      const poleB = new THREE.Mesh(this.trackGeometry(new THREE.CylinderGeometry(0.04, 0.05, h, 8)), this.woodWallMat);
      poleB.position.set(0, h * 0.5, -depth * 0.5 - 0.18);
      parent.add(slopeL, slopeR, ridge, poleF, poleB);
      return true;
    }

    if (kind === 'ruin_arch' || kind === 'cave_mouth') {
      const w = Math.max(1.5, facadeW * 0.78);
      const h = Math.max(1.6, facadeH * 0.72);
      const colH = h * 0.62;
      for (const sx of [-w * 0.36, w * 0.36]) {
        const pillar = new THREE.Mesh(this.createBeveledBox(0.38, colH, 0.68, 0.03), this.stoneWallMat);
        pillar.position.set(sx, colH * 0.5, -0.15);
        pillar.castShadow = true;
        parent.add(pillar);
      }
      const arch = new THREE.Mesh(
        this.trackGeometry(new THREE.TorusGeometry(w * 0.36, 0.22, 10, 18, Math.PI)),
        this.stoneWallMat
      );
      arch.position.set(0, colH, -0.15);
      arch.castShadow = true;
      parent.add(arch);

      if (kind === 'cave_mouth') {
        const mound = new THREE.Mesh(this.cachedRockGeos[0], this.darkRockMat);
        mound.scale.set(w * 1.45, h * 1.1, 1.35);
        mound.position.set(0, h * 0.45, -0.55);
        parent.add(mound);
        const abyss = new THREE.Mesh(
          this.trackGeometry(new THREE.PlaneGeometry(w * 0.58, colH * 1.15)),
          new THREE.MeshBasicMaterial({ color: 0x05070e })
        );
        this.materials.push(abyss.material as THREE.Material);
        abyss.position.set(0, colH * 0.56, -0.22);
        parent.add(abyss);
      }
      return true;
    }

    if (kind === 'portal_dungeon') {
      const arch = new THREE.Mesh(
        this.trackGeometry(new THREE.TorusGeometry(0.68, 0.14, 10, 22, Math.PI)),
        this.stoneWallMat
      );
      arch.position.set(0, 0.92, 0);
      for (const sx of [-0.68, 0.68]) {
        const pier = new THREE.Mesh(this.createBeveledBox(0.28, 0.96, 0.34, 0.025), this.stoneWallMat);
        pier.position.set(sx, 0.48, 0);
        parent.add(pier);
      }
      const core = new THREE.Mesh(
        this.trackGeometry(new THREE.CircleGeometry(0.56, 20)),
        this.crystalVioletMat
      );
      core.position.set(0, 0.85, 0);
      parent.add(arch, core);
      return true;
    }

    if (kind === 'pagoda') {
      const w = Math.max(2.0, facadeW * 0.84);
      const depth = Math.max(1.75, w * 0.82);
      const cz = -depth * 0.32;
      const frontZ = cz + depth * 0.5;

      const dais = new THREE.Mesh(this.createBeveledBox(w + 0.34, 0.28, depth + 0.34, 0.03), this.stoneWallMat);
      dais.position.set(0, 0.14, cz);
      dais.castShadow = true;
      dais.receiveShadow = true;
      parent.add(dais);

      const t1H = Math.max(1.05, facadeH * 0.38);
      const body1 = new THREE.Mesh(this.createBeveledBox(w * 0.84, t1H, depth * 0.84, 0.03), this.plasterTimberMat);
      body1.position.set(0, 0.28 + t1H * 0.5, cz);
      body1.castShadow = true;
      parent.add(body1);

      const colGeo = this.trackGeometry(new THREE.CylinderGeometry(0.065, 0.075, t1H, 10));
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const col = new THREE.Mesh(colGeo, this.crimsonPagodaMat);
          col.position.set(sx * w * 0.44, 0.28 + t1H * 0.5, cz + sz * depth * 0.44);
          parent.add(col);
        }
      }

      const roof1 = new THREE.Mesh(
        this.trackGeometry(createOverhangingRoofGeometry(w * 1.18, 0.46, depth * 1.18, 0.12)),
        this.redRoofMat
      );
      roof1.position.set(0, 0.28 + t1H, cz);
      roof1.castShadow = true;
      parent.add(roof1);

      const t2H = Math.max(0.75, facadeH * 0.26);
      const body2 = new THREE.Mesh(this.createBeveledBox(w * 0.58, t2H, depth * 0.58, 0.025), this.crimsonPagodaMat);
      body2.position.set(0, 0.52 + t1H + t2H * 0.5, cz);
      body2.castShadow = true;
      parent.add(body2);

      const roof2 = new THREE.Mesh(
        this.trackGeometry(createOverhangingRoofGeometry(w * 0.88, 0.42, depth * 0.88, 0.1)),
        this.redRoofMat
      );
      roof2.position.set(0, 0.52 + t1H + t2H, cz);
      roof2.castShadow = true;
      parent.add(roof2);

      const finial = new THREE.Mesh(this.trackGeometry(new THREE.ConeGeometry(0.11, 0.48, 10)), this.goldTrimMat);
      finial.position.set(0, 1.08 + t1H + t2H, cz);
      parent.add(finial);

      this.addFramedDoor(parent, 0, 0.22, frontZ - depth * 0.08, 0.48, 0.82, true);
      this.addFramedWindow(parent, 0, 0.52 + t1H + t2H * 0.5, cz + depth * 0.29 + 0.02, 0.34, 0.28, 0);
      return true;
    }

    if (kind === 'fortress_wall_h' || kind === 'fortress_wall_v') {
      const wallGroup = new THREE.Group();
      if (kind === 'fortress_wall_v') {
        wallGroup.rotation.y = Math.PI * 0.5;
      }
      const len = 2.08;
      const wallH = 1.52;
      const thick = 0.64;

      // Flared stone plinth base
      const plinth = new THREE.Mesh(this.createBeveledBox(len + 0.06, 0.32, thick + 0.2, 0.03), this.fortressDarkStoneMat);
      plinth.position.set(0, 0.16, 0);
      plinth.castShadow = true;
      plinth.receiveShadow = true;

      // Main ashlar curtain wall body
      const body = new THREE.Mesh(this.createBeveledBox(len, wallH - 0.24, thick, 0.025), this.fortressStoneMat);
      body.position.set(0, 0.32 + (wallH - 0.24) * 0.5, 0);
      body.castShadow = true;
      body.receiveShadow = true;

      // Corbelled parapet ledge & alternating battlements (merlons)
      const ledge = new THREE.Mesh(this.createBeveledBox(len + 0.04, 0.16, thick + 0.18, 0.02), this.fortressDarkStoneMat);
      ledge.position.set(0, wallH + 0.04, 0);
      wallGroup.add(plinth, body, ledge);

      const buttressGeo = this.createBeveledBox(0.22, wallH * 0.82, thick + 0.18, 0.02);
      const buttress = new THREE.Mesh(buttressGeo, this.fortressDarkStoneMat);
      buttress.position.set(0, wallH * 0.41, 0);
      buttress.castShadow = true;
      wallGroup.add(buttress);

      const merlonGeo = this.createBeveledBox(0.36, 0.3, 0.18, 0.02);
      const merlonCapGeo = this.createBeveledBox(0.4, 0.06, 0.22, 0.01);
      for (const mx of [-0.72, 0, 0.72]) {
        for (const mz of [-thick * 0.36, thick * 0.36]) {
          const merlon = new THREE.Mesh(merlonGeo, this.fortressStoneMat);
          merlon.position.set(mx, wallH + 0.25, mz);
          merlon.castShadow = true;
          const cap = new THREE.Mesh(merlonCapGeo, this.fortressDarkStoneMat);
          cap.position.set(mx, wallH + 0.41, mz);
          wallGroup.add(merlon, cap);
        }
      }

      // Outer & inner wall torch sconces for moody night contrast
      for (const sz of [-1, 1]) {
        const bracket = new THREE.Mesh(this.createBeveledBox(0.05, 0.05, 0.14, 0.008), this.ironMat);
        bracket.position.set(0, 1.06, sz * (thick * 0.5 + 0.06));
        const flame = new THREE.Mesh(this.trackGeometry(new THREE.OctahedronGeometry(0.065, 0)), this.forgeEmberMat);
        flame.position.set(0, 1.15, sz * (thick * 0.5 + 0.11));
        wallGroup.add(bracket, flame);
      }

      parent.add(wallGroup);
      return true;
    }

    if (kind === 'fortress_tower') {
      const rad = 0.64;
      const bodyH = 2.48;

      const plinth = new THREE.Mesh(
        this.trackGeometry(new THREE.CylinderGeometry(rad * 1.12, rad * 1.24, 0.42, 12)),
        this.fortressDarkStoneMat
      );
      plinth.position.y = 0.21;
      plinth.castShadow = true;
      plinth.receiveShadow = true;

      const shaft = new THREE.Mesh(
        this.trackGeometry(new THREE.CylinderGeometry(rad * 0.94, rad * 1.06, bodyH, 12)),
        this.fortressStoneMat
      );
      shaft.position.y = bodyH * 0.5 + 0.28;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      parent.add(plinth, shaft);

      // 4 Buttress ribs & warm arrow-slit windows
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) * 0.5;
        const rib = new THREE.Mesh(this.createBeveledBox(0.2, 1.65, 0.18, 0.02), this.fortressDarkStoneMat);
        rib.position.set(Math.sin(a) * rad * 0.96, 1.05, Math.cos(a) * rad * 0.96);
        rib.rotation.y = a;
        const slit = new THREE.Mesh(this.createBeveledBox(0.09, 0.34, 0.08, 0.008), this.warmGlowMat);
        slit.position.set(Math.sin(a + Math.PI * 0.25) * rad * 0.94, 1.82, Math.cos(a + Math.PI * 0.25) * rad * 0.94);
        slit.rotation.y = a + Math.PI * 0.25;
        parent.add(rib, slit);
      }

      // Machicolated parapet rim & 8 battlements
      const parapet = new THREE.Mesh(
        this.trackGeometry(new THREE.CylinderGeometry(rad * 1.12, rad * 0.98, 0.28, 12)),
        this.fortressDarkStoneMat
      );
      parapet.position.y = bodyH + 0.34;
      parent.add(parapet);
      const merlonGeo = this.createBeveledBox(0.24, 0.3, 0.18, 0.02);
      for (let m = 0; m < 8; m++) {
        const a = (m / 8) * Math.PI * 2;
        const merlon = new THREE.Mesh(merlonGeo, this.fortressStoneMat);
        merlon.position.set(Math.sin(a) * rad * 1.0, bodyH + 0.56, Math.cos(a) * rad * 1.0);
        merlon.rotation.y = a;
        parent.add(merlon);
      }

      // Conical dark slate spire roof + royal golden finial + hanging heraldic banners
      const roof = new THREE.Mesh(
        this.trackGeometry(new THREE.ConeGeometry(rad * 1.18, 1.18, 12)),
        this.blueRoofMat
      );
      roof.position.y = bodyH + 1.04;
      roof.castShadow = true;
      const finial = new THREE.Mesh(this.trackGeometry(new THREE.ConeGeometry(0.07, 0.34, 8)), this.goldTrimMat);
      finial.position.y = bodyH + 1.74;
      parent.add(roof, finial);

      for (const a of [0, Math.PI * 0.5, -Math.PI * 0.5]) {
        const bar = new THREE.Mesh(this.createBeveledBox(0.42, 0.05, 0.05, 0.008), this.ironMat);
        bar.position.set(Math.sin(a) * (rad * 1.04), 2.02, Math.cos(a) * (rad * 1.04));
        bar.rotation.y = a;
        const banner = new THREE.Mesh(this.trackGeometry(new THREE.PlaneGeometry(0.36, 0.72)), this.royalBannerMat);
        banner.position.set(Math.sin(a) * (rad * 1.05), 1.62, Math.cos(a) * (rad * 1.05));
        banner.rotation.y = a;
        parent.add(bar, banner);
      }
      return true;
    }

    if (kind === 'fortress_gate_h' || kind === 'fortress_gate_v') {
      const gateGroup = new THREE.Group();
      if (kind === 'fortress_gate_v') {
        gateGroup.rotation.y = Math.PI * 0.5;
      }

      // Twin massive flanking gatehouse turrets keeping central 3.1-unit road wide open!
      for (const sx of [-1.88, 1.88]) {
        const plinth = new THREE.Mesh(this.createBeveledBox(1.06, 0.42, 1.16, 0.03), this.fortressDarkStoneMat);
        plinth.position.set(sx, 0.21, 0);
        plinth.castShadow = true;
        const turret = new THREE.Mesh(this.createBeveledBox(0.9, 2.52, 0.96, 0.03), this.fortressStoneMat);
        turret.position.set(sx, 1.48, 0);
        turret.castShadow = true;
        turret.receiveShadow = true;
        const rim = new THREE.Mesh(this.createBeveledBox(1.06, 0.22, 1.1, 0.02), this.fortressDarkStoneMat);
        rim.position.set(sx, 2.78, 0);
        const cap = new THREE.Mesh(this.trackGeometry(new THREE.ConeGeometry(0.76, 0.95, 4)), this.blueRoofMat);
        cap.rotation.y = Math.PI * 0.25;
        cap.position.set(sx, 3.34, 0);
        cap.castShadow = true;
        const finial = new THREE.Mesh(this.trackGeometry(new THREE.SphereGeometry(0.08, 8, 8)), this.goldTrimMat);
        finial.position.set(sx, 3.84, 0);
        gateGroup.add(plinth, turret, rim, cap, finial);

        for (const sz of [-0.52, 0.52]) {
          const slit = new THREE.Mesh(this.createBeveledBox(0.12, 0.36, 0.06, 0.008), this.warmGlowMat);
          slit.position.set(sx, 1.9, sz);
          const sconce = new THREE.Mesh(this.trackGeometry(new THREE.OctahedronGeometry(0.085, 0)), this.forgeEmberMat);
          sconce.position.set(sx * 0.84, 1.32, sz * 1.08);
          gateGroup.add(slit, sconce);
        }
      }

      // Elevated overhead fortified bridge lintel & archway above walk height (y >= 2.02)
      const lintel = new THREE.Mesh(this.createBeveledBox(3.12, 0.72, 0.84, 0.03), this.fortressStoneMat);
      lintel.position.set(0, 2.46, 0);
      lintel.castShadow = true;
      const archCrown = new THREE.Mesh(this.createBeveledBox(3.2, 0.16, 0.96, 0.02), this.fortressDarkStoneMat);
      archCrown.position.set(0, 2.86, 0);
      gateGroup.add(lintel, archCrown);

      for (const mx of [-1.1, -0.55, 0, 0.55, 1.1]) {
        for (const mz of [-0.36, 0.36]) {
          const merlon = new THREE.Mesh(this.createBeveledBox(0.32, 0.28, 0.16, 0.02), this.fortressStoneMat);
          merlon.position.set(mx, 3.04, mz);
          gateGroup.add(merlon);
        }
      }

      // Raised iron portcullis spears tucked high under the arch
      const portBar = new THREE.Mesh(this.createBeveledBox(2.74, 0.07, 0.08, 0.01), this.ironMat);
      portBar.position.set(0, 2.08, 0);
      gateGroup.add(portBar);
      const spearGeo = this.createBeveledBox(0.055, 0.36, 0.055, 0.008);
      for (let x = -1.2; x <= 1.21; x += 0.3) {
        const spear = new THREE.Mesh(spearGeo, this.ironMat);
        spear.position.set(x, 1.98, 0);
        gateGroup.add(spear);
      }

      // Royal Valdora crest & dual hanging heraldic banners
      const crest = new THREE.Mesh(this.trackGeometry(new THREE.OctahedronGeometry(0.18, 0)), this.goldTrimMat);
      crest.scale.set(1.1, 1.3, 0.35);
      crest.position.set(0, 2.48, 0.44);
      const crestBack = crest.clone();
      crestBack.position.z = -0.44;
      gateGroup.add(crest, crestBack);

      for (const sx of [-1.88, 1.88]) {
        for (const sz of [-0.52, 0.52]) {
          const banner = new THREE.Mesh(this.trackGeometry(new THREE.PlaneGeometry(0.42, 0.88)), this.royalBannerMat);
          banner.position.set(sx, 1.28, sz);
          gateGroup.add(banner);
        }
      }

      parent.add(gateGroup);
      return true;
    }

    return false;
  }

  /**
   * Builds multi-faceted sculpted 3D boulders, mineral crystals, and fluted stone pillars.
   */
  public attachRockOrCrystalVolume(
    parent: THREE.Group,
    kind: PropKind,
    seed: number,
    facadeW: number,
    facadeH: number
  ): boolean {
    const yaw = ((seed * 137) % 360) * (Math.PI / 180);
    if (kind === 'rock') {
      const s = Math.max(0.78, Math.min(1.5, facadeW * 0.96));
      const geoA = this.cachedRockGeos[Math.abs(seed) % this.cachedRockGeos.length];
      const geoB = this.cachedRockGeos[Math.abs(seed + 1) % this.cachedRockGeos.length];
      const geoC = this.cachedRockGeos[Math.abs(seed + 2) % this.cachedRockGeos.length];

      const main = new THREE.Mesh(geoA, this.rockStoneMat);
      main.scale.set(1.18 * s, 0.86 * s, 1.0 * s);
      main.position.set(0, 0.28 * s, 0);
      main.rotation.set(0.15, yaw, 0.1);
      main.castShadow = true;
      main.receiveShadow = true;
      parent.add(main);

      const sub = new THREE.Mesh(geoB, this.darkRockMat);
      sub.scale.set(0.68 * s, 0.56 * s, 0.72 * s);
      sub.position.set(0.34 * s * Math.cos(yaw), 0.18 * s, 0.28 * s * Math.sin(yaw));
      sub.rotation.set(-0.2, yaw + 1.1, 0.2);
      sub.castShadow = true;
      parent.add(sub);

      const chip = new THREE.Mesh(geoC, this.rockStoneMat);
      chip.scale.set(0.45 * s, 0.38 * s, 0.48 * s);
      chip.position.set(-0.28 * s * Math.cos(yaw), 0.12 * s, -0.22 * s * Math.sin(yaw));
      chip.rotation.set(0.3, yaw + 2.1, -0.15);
      parent.add(chip);

      if (seed % 2 === 0) {
        const moss = new THREE.Mesh(geoB, this.mossStoneMat);
        moss.scale.set(0.75 * s, 0.24 * s, 0.7 * s);
        moss.position.set(-0.04 * s, 0.54 * s, 0.02 * s);
        moss.rotation.y = yaw * 0.5;
        parent.add(moss);
      }
      return true;
    }

    if (kind === 'crystal_violet' || kind === 'frost_crystal' || kind === 'obsidian_spire' || kind === 'crystal_amber') {
      const isObsidian = kind === 'obsidian_spire';
      const mat =
        kind === 'frost_crystal'
          ? this.frostCrystalMat
          : kind === 'crystal_amber'
            ? this.amberCrystalMat
            : isObsidian
              ? this.darkRockMat
              : this.crystalVioletMat;
      const base = new THREE.Mesh(this.cachedRockGeos[Math.abs(seed) % this.cachedRockGeos.length], this.darkRockMat);
      base.scale.set(1.15, 0.46, 1.05);
      base.position.set(0, 0.16, 0);
      base.rotation.y = yaw;
      parent.add(base);

      const h = Math.max(1.25, facadeH * 0.92);
      const spire = new THREE.Mesh(
        this.trackGeometry(new THREE.ConeGeometry(0.25, h, 6)),
        mat
      );
      spire.position.set(0, h * 0.5 + 0.14, 0);
      spire.rotation.y = yaw;
      spire.castShadow = true;
      parent.add(spire);

      for (let i = 0; i < 3; i++) {
        const a = yaw + i * 2.1 + 0.4;
        const shard = new THREE.Mesh(
          this.trackGeometry(new THREE.ConeGeometry(0.14, h * (0.48 + (i % 2) * 0.14), 6)),
          mat
        );
        shard.position.set(Math.cos(a) * 0.24, h * 0.26 + 0.12, Math.sin(a) * 0.24);
        shard.rotation.set(Math.sin(a) * 0.34, a, -Math.cos(a) * 0.34);
        parent.add(shard);
      }
      return true;
    }

    if (kind === 'coral_reef') {
      const rockBase = new THREE.Mesh(this.cachedRockGeos[Math.abs(seed) % this.cachedRockGeos.length], this.rockStoneMat);
      rockBase.scale.set(1.2, 0.42, 1.1);
      rockBase.position.set(0, 0.14, 0);
      parent.add(rockBase);

      const branchGeo = this.trackGeometry(new THREE.CylinderGeometry(0.06, 0.1, 0.65, 8));
      const tipGeo = this.trackGeometry(new THREE.SphereGeometry(0.085, 8, 8));
      for (let i = 0; i < 4; i++) {
        const a = yaw + i * 1.55;
        const mat = i % 2 === 0 ? this.coralPinkMat : this.coralTealMat;
        const branch = new THREE.Mesh(branchGeo, mat);
        branch.position.set(Math.cos(a) * 0.18, 0.44 + (i % 2) * 0.1, Math.sin(a) * 0.18);
        branch.rotation.set(Math.sin(a) * 0.28, a, -Math.cos(a) * 0.28);
        branch.castShadow = true;
        const tip = new THREE.Mesh(tipGeo, mat);
        tip.position.set(Math.cos(a) * 0.27, 0.74 + (i % 2) * 0.12, Math.sin(a) * 0.27);
        parent.add(branch, tip);
      }
      return true;
    }

    if (kind === 'pillar' || kind === 'bridge_pier') {
      const h = kind === 'bridge_pier' ? 0.72 : Math.max(1.35, facadeH * 0.85);
      const plinth = new THREE.Mesh(this.createBeveledBox(0.68, 0.22, 0.68, 0.025), this.darkRockMat);
      plinth.position.set(0, kind === 'bridge_pier' ? -0.42 : 0.11, 0);
      const col = new THREE.Mesh(
        this.trackGeometry(new THREE.CylinderGeometry(0.24, 0.29, h, 12)),
        this.stoneWallMat
      );
      col.position.set(0, kind === 'bridge_pier' ? -0.14 : h * 0.5 + 0.18, 0);
      col.castShadow = true;
      const cap = new THREE.Mesh(this.createBeveledBox(0.64, 0.18, 0.64, 0.025), this.stoneWallMat);
      cap.position.set(0, kind === 'bridge_pier' ? 0.18 : h + 0.24, 0);
      parent.add(plinth, col, cap);
      return true;
    }
    return false;
  }

  /**
   * Replaces remaining flat overworld 2D vegetation & prop cards with cohesive organic 3D models.
   * Returns true if pure 3D geometry replaced the sprite.
   */
  public attachOrganicPropVolume(
    parent: THREE.Group,
    kind: PropKind,
    seed: number,
    facadeW: number,
    facadeH: number
  ): boolean {
    const yaw = ((seed * 97) % 360) * (Math.PI / 180);

    if (kind === 'tree' || kind === 'tree_sakura' || kind === 'tree_void') {
      const hScale = Math.max(0.88, Math.min(1.48, facadeH * 0.5));
      const trunk = new THREE.Mesh(this.cachedTrunkGeo!, this.barkMat);
      trunk.scale.set(hScale, hScale, hScale);
      trunk.rotation.y = yaw;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      parent.add(trunk);

      // Flared surface roots anchoring trunk naturally into soil
      const rootGeo = this.trackGeometry(new THREE.ConeGeometry(0.11, 0.52, 6));
      for (let rt = 0; rt < 4; rt++) {
        const ra = yaw + (rt / 4) * Math.PI * 2 + foliageNoise2D(seed * 0.3, rt) * 0.4;
        const root = new THREE.Mesh(rootGeo, this.barkMat);
        root.position.set(Math.cos(ra) * 0.22 * hScale, 0.08 * hScale, Math.sin(ra) * 0.22 * hScale);
        root.rotation.set(Math.sin(ra) * 0.95, 0, -Math.cos(ra) * 0.95);
        root.scale.setScalar(hScale * 0.9);
        parent.add(root);
      }

      // Exposed gnarled branch forks leading into layered crown
      const forkGeo = this.trackGeometry(new THREE.CylinderGeometry(0.055, 0.095, 0.9 * hScale, 7));
      for (let b = 0; b < 3; b++) {
        const branch = new THREE.Mesh(forkGeo, this.barkMat);
        const ba = yaw + (b / 3) * Math.PI * 2;
        branch.position.set(Math.cos(ba) * 0.2 * hScale, 1.35 * hScale, Math.sin(ba) * 0.2 * hScale);
        branch.rotation.set(Math.sin(ba) * 0.48, ba, -Math.cos(ba) * 0.48);
        parent.add(branch);
      }

      // 3-tone organic simplex-noise driven 9-cluster crown for rich botanical silhouette
      const lowerMat =
        kind === 'tree_sakura'
          ? this.sakuraDeepMat
          : kind === 'tree_void'
            ? this.voidFoliageMat
            : this.foliageDarkGreenMat;
      const midMat =
        kind === 'tree_sakura'
          ? this.sakuraMat
          : kind === 'tree_void'
            ? this.voidFoliageMat
            : this.foliageGreenMat;
      const topMat =
        kind === 'tree_sakura'
          ? this.sakuraHighlightMat
          : kind === 'tree_void'
            ? this.crystalVioletMat
            : this.foliageLightMat;

      const crownOffsets: Array<[number, number, number, number, THREE.Material]> = [
        [0, 1.54, 0, 0.92, lowerMat],
        [0.54, 1.48, 0.26, 0.72, lowerMat],
        [-0.52, 1.46, -0.24, 0.72, lowerMat],
        [-0.36, 1.52, 0.46, 0.64, midMat],
        [0.42, 1.56, -0.42, 0.64, midMat],
        [0.14, 1.72, -0.34, 0.74, midMat],
        [-0.24, 1.88, 0.22, 0.7, midMat],
        [0.24, 1.94, 0.16, 0.6, topMat],
        [-0.04, 2.14, -0.04, 0.64, topMat],
      ];
      crownOffsets.forEach(([ox, oy, oz, sc, mat], idx) => {
        const jx = foliageNoise2D(seed * 0.17 + idx, 0.4) * 0.16;
        const jz = foliageNoise2D(0.7, seed * 0.19 + idx) * 0.16;
        const geo = this.cachedCanopyGeos[(Math.abs(seed) + idx) % this.cachedCanopyGeos.length];
        const cluster = new THREE.Mesh(geo, mat);
        cluster.position.set((ox + jx) * hScale, oy * hScale, (oz + jz) * hScale);
        cluster.scale.set(sc * 1.08 * hScale, sc * 0.72 * hScale, sc * 1.04 * hScale);
        cluster.rotation.y = yaw + idx * 1.25;
        cluster.castShadow = true;
        cluster.receiveShadow = true;
        parent.add(cluster);
      });

      // Grounded fallen sakura petal drift disc + hanging blossom accents under sakura crowns
      if (kind === 'tree_sakura') {
        const drift = new THREE.Mesh(
          this.trackGeometry(new THREE.CircleGeometry(1.28 * hScale, 20)),
          this.petalDriftMat
        );
        drift.rotation.x = -Math.PI * 0.5;
        drift.position.y = 0.03;
        parent.add(drift);
        for (let t = 0; t < 4; t++) {
          const ta = yaw + (t / 4) * Math.PI * 2 + 0.3;
          const tendril = new THREE.Mesh(this.cachedCanopyGeos[t % this.cachedCanopyGeos.length], this.sakuraHighlightMat);
          tendril.scale.set(0.16 * hScale, 0.34 * hScale, 0.16 * hScale);
          tendril.position.set(Math.cos(ta) * 0.78 * hScale, 1.24 * hScale, Math.sin(ta) * 0.78 * hScale);
          parent.add(tendril);
        }
      }
      return true;
    }

    if (kind === 'pine') {
      const hScale = Math.max(0.9, Math.min(1.45, facadeH * 0.46));
      const trunk = new THREE.Mesh(this.cachedTrunkGeo!, this.barkMat);
      trunk.scale.set(0.85 * hScale, hScale, 0.85 * hScale);
      trunk.castShadow = true;
      parent.add(trunk);

      const tiers = [
        { y: 1.05, r: 0.92, h: 0.85 },
        { y: 1.55, r: 0.74, h: 0.78 },
        { y: 1.98, r: 0.56, h: 0.68 },
        { y: 2.38, r: 0.36, h: 0.56 },
      ];
      tiers.forEach((tier, idx) => {
        const cone = new THREE.Mesh(
          this.trackGeometry(new THREE.ConeGeometry(tier.r * hScale, tier.h * hScale, 12)),
          idx % 2 === 0 ? this.foliageDarkGreenMat : this.foliageGreenMat
        );
        cone.position.y = tier.y * hScale;
        cone.rotation.y = yaw + idx * 0.5;
        cone.castShadow = true;
        cone.receiveShadow = true;
        parent.add(cone);
      });
      return true;
    }

    if (kind === 'palm') {
      const hScale = Math.max(0.9, Math.min(1.35, facadeH * 0.45));
      const trunk = new THREE.Mesh(this.cachedPalmTrunkGeo!, this.palmBarkMat);
      trunk.scale.setScalar(hScale);
      trunk.rotation.y = yaw;
      trunk.castShadow = true;
      parent.add(trunk);

      const topX = Math.sin(Math.PI * 0.85) * 0.28 * hScale; // matches bendX at top-ish curve
      const topY = 2.32 * hScale;
      const frondShape = new THREE.Shape();
      frondShape.moveTo(0, 0);
      frondShape.quadraticCurveTo(0.45, 0.16, 1.05, -0.18);
      frondShape.quadraticCurveTo(0.45, -0.02, 0, -0.08);
      frondShape.closePath();
      const frondGeo = this.trackGeometry(
        new THREE.ExtrudeGeometry(frondShape, { depth: 0.04, bevelEnabled: false })
      );
      frondGeo.translate(0, 0, -0.02);
      frondGeo.computeVertexNormals();

      for (let i = 0; i < 6; i++) {
        const a = yaw + (i / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(frondGeo, this.palmLeafMat);
        frond.position.set(topX * Math.cos(yaw), topY, topX * Math.sin(yaw));
        frond.rotation.set(0.2, a, -0.22);
        frond.scale.setScalar(hScale * 0.95);
        frond.castShadow = true;
        parent.add(frond);
      }
      return true;
    }

    if (kind === 'bush') {
      const s = Math.max(0.76, Math.min(1.3, facadeW * 0.78));
      const offsets: Array<[number, number, number, number, THREE.Material]> = [
        [0, 0.32 * s, 0, 0.56 * s, this.bushMat],
        [0.28 * s, 0.26 * s, 0.14 * s, 0.44 * s, this.foliageLightMat],
        [-0.26 * s, 0.24 * s, -0.14 * s, 0.42 * s, this.foliageDarkGreenMat],
        [0.04 * s, 0.42 * s, -0.06 * s, 0.38 * s, this.foliageLightMat],
      ];
      offsets.forEach(([ox, oy, oz, sc, mat], idx) => {
        const b = new THREE.Mesh(this.cachedCanopyGeos[(seed + idx) % this.cachedCanopyGeos.length], mat);
        b.position.set(ox, oy, oz);
        b.scale.set(sc * 1.08, sc * 0.85, sc * 1.02);
        b.castShadow = true;
        parent.add(b);
      });
      const flowerGeo = this.trackGeometry(new THREE.SphereGeometry(0.062 * s, 6, 5));
      for (let i = 0; i < 5; i++) {
        const fMat =
          seed % 3 === 0
            ? this.sakuraHighlightMat
            : i % 2 === 0
              ? this.berryMat
              : this.goldTrimMat;
        const fl = new THREE.Mesh(flowerGeo, fMat);
        const a = yaw + i * 1.25;
        fl.position.set(Math.cos(a) * 0.3 * s, 0.34 * s + (i % 2) * 0.12 * s, Math.sin(a) * 0.28 * s);
        parent.add(fl);
      }
      return true;
    }

    if (kind === 'bamboo_stalk') {
      const hScale = Math.max(0.95, Math.min(1.5, facadeH * 0.5));
      const caneGeo = this.trackGeometry(new THREE.CylinderGeometry(0.052, 0.078, 2.65 * hScale, 9));
      const nodeGeo = this.trackGeometry(new THREE.TorusGeometry(0.075, 0.014, 6, 10));
      // Feathery sweeping bamboo leaf blade geometry (NO icosahedron rock blobs!)
      const leafShape = new THREE.Shape();
      leafShape.moveTo(0, 0);
      leafShape.quadraticCurveTo(0.28, 0.09, 0.72, -0.14);
      leafShape.quadraticCurveTo(0.32, -0.02, 0, -0.03);
      leafShape.closePath();
      const frondGeo = this.trackGeometry(
        new THREE.ExtrudeGeometry(leafShape, { depth: 0.025, bevelEnabled: false })
      );
      frondGeo.translate(0, 0, -0.012);
      frondGeo.computeVertexNormals();

      const offsets: Array<[number, number, number]> = [
        [-0.22, -0.12, 1.0],
        [0.18, 0.09, 0.86],
        [0.02, -0.26, 1.14],
        [-0.06, 0.2, 0.78],
      ];
      offsets.forEach(([ox, oz, scaleH], idx) => {
        const leanZ = (idx - 1.5) * 0.045;
        const leanX = ((idx % 2) - 0.5) * 0.035;
        const cane = new THREE.Mesh(caneGeo, this.jadeBambooMat);
        cane.position.set(ox, 1.32 * hScale * scaleH, oz);
        cane.scale.set(1, scaleH, 1);
        cane.rotation.set(leanX, 0, leanZ);
        cane.castShadow = true;
        parent.add(cane);

        for (const ny of [0.65, 1.3, 1.95]) {
          const ring = new THREE.Mesh(nodeGeo, this.foliageDarkGreenMat);
          ring.rotation.x = Math.PI * 0.5;
          ring.position.set(ox - ny * leanZ, ny * hScale * scaleH, oz + ny * leanX);
          parent.add(ring);
        }

        // Overlapping sprays of feathery bamboo fronds at 2 staggered heights
        for (const [tierY, tierScale] of [
          [2.05 * hScale * scaleH, 0.88 * hScale],
          [2.56 * hScale * scaleH, 1.08 * hScale],
        ]) {
          const sprayCount = 5;
          for (let f = 0; f < sprayCount; f++) {
            const ang = yaw + idx * 1.1 + (f / sprayCount) * Math.PI * 2;
            const frond = new THREE.Mesh(
              frondGeo,
              f % 2 === 0 ? this.bambooLeafMat : this.foliageLightMat
            );
            frond.position.set(ox - tierY * leanZ * 0.65, tierY, oz + tierY * leanX * 0.65);
            frond.rotation.set(0.18 + (f % 2) * 0.14, ang, -0.15 - (f % 3) * 0.08);
            frond.scale.setScalar(tierScale * (0.85 + (f % 2) * 0.25));
            frond.castShadow = true;
            parent.add(frond);
          }
        }
      });
      return true;
    }

    if (kind === 'giant_mushroom') {
      const s = Math.max(1.35, facadeH * 0.62);
      const stemGeo = this.trackGeometry(
        createOrganicLatheGeometry(
          [[0.001, 0], [0.22, 0.04], [0.16, 0.52], [0.2, 1.05], [0.001, 1.12]],
          14
        )
      );
      const capGeo = this.trackGeometry(
        createOrganicLatheGeometry(
          [[0.001, 0], [0.68, 0.02], [0.74, 0.14], [0.54, 0.42], [0.22, 0.62], [0.001, 0.64]],
          18
        )
      );
      const stem = new THREE.Mesh(stemGeo, this.mushroomStemMat);
      stem.scale.setScalar(s * 0.72);
      stem.castShadow = true;
      const cap = new THREE.Mesh(capGeo, this.glowMushroomCapMat);
      cap.scale.setScalar(s * 0.72);
      cap.position.y = 0.76 * s;
      cap.castShadow = true;
      parent.add(stem, cap);

      const spotGeo = this.trackGeometry(new THREE.SphereGeometry(0.065 * s, 8, 6));
      for (let i = 0; i < 4; i++) {
        const a = yaw + i * 1.57;
        const spot = new THREE.Mesh(spotGeo, this.crystalVioletMat);
        spot.position.set(Math.cos(a) * 0.32 * s, 0.96 * s, Math.sin(a) * 0.32 * s);
        parent.add(spot);
      }

      const miniStem = new THREE.Mesh(stemGeo, this.mushroomStemMat);
      miniStem.scale.setScalar(s * 0.36);
      miniStem.position.set(0.42 * s, 0, 0.24 * s);
      const miniCap = new THREE.Mesh(capGeo, this.coralPinkMat);
      miniCap.scale.setScalar(s * 0.36);
      miniCap.position.set(0.42 * s, 0.38 * s, 0.24 * s);
      parent.add(miniStem, miniCap);
      return true;
    }

    if (kind === 'mushroom') {
      const stemGeo = this.trackGeometry(
        createOrganicLatheGeometry(
          [[0.001, 0], [0.1, 0.02], [0.075, 0.2], [0.095, 0.38], [0.001, 0.4]],
          12
        )
      );
      const capGeo = this.trackGeometry(
        createOrganicLatheGeometry(
          [[0.001, 0], [0.28, 0.01], [0.3, 0.06], [0.22, 0.18], [0.08, 0.26], [0.001, 0.27]],
          16
        )
      );
      const stem = new THREE.Mesh(stemGeo, this.mushroomStemMat);
      const cap = new THREE.Mesh(capGeo, this.mushroomCapMat);
      cap.position.y = 0.32;
      cap.castShadow = true;
      parent.add(stem, cap);

      const miniStem = new THREE.Mesh(stemGeo, this.mushroomStemMat);
      miniStem.scale.setScalar(0.55);
      miniStem.position.set(0.22, 0, 0.14);
      const miniCap = new THREE.Mesh(capGeo, this.mushroomCapMat);
      miniCap.scale.setScalar(0.55);
      miniCap.position.set(0.22, 0.17, 0.14);
      parent.add(miniStem, miniCap);
      return true;
    }

    if (kind === 'cactus') {
      const trunk = new THREE.Mesh(
        this.trackGeometry(
          createOrganicLatheGeometry(
            [[0.001, 0], [0.16, 0.06], [0.18, 0.7], [0.15, 1.32], [0.001, 1.42]],
            12
          )
        ),
        this.cactusMat
      );
      trunk.castShadow = true;
      parent.add(trunk);

      const armGeo = this.trackGeometry(new THREE.CylinderGeometry(0.09, 0.1, 0.48, 10));
      const tipGeo = this.trackGeometry(new THREE.SphereGeometry(0.09, 10, 8));
      for (const [sx, sy] of [[-1, 0.72], [1, 0.9]]) {
        const horiz = new THREE.Mesh(armGeo, this.cactusMat);
        horiz.rotation.z = sx * Math.PI * 0.5;
        horiz.scale.set(1, 0.55, 1);
        horiz.position.set(sx * 0.2, sy, 0);
        const vert = new THREE.Mesh(armGeo, this.cactusMat);
        vert.position.set(sx * 0.34, sy + 0.22, 0);
        const cap = new THREE.Mesh(tipGeo, this.cactusMat);
        cap.position.set(sx * 0.34, sy + 0.46, 0);
        parent.add(horiz, vert, cap);
      }
      return true;
    }

    if (kind === 'lantern') {
      const post = new THREE.Mesh(this.createBeveledBox(0.12, 1.38, 0.12, 0.016), this.woodWallMat);
      post.position.y = 0.69;
      post.castShadow = true;
      const base = new THREE.Mesh(this.createBeveledBox(0.24, 0.14, 0.24, 0.02), this.stoneWallMat);
      base.position.y = 0.07;
      const arm = new THREE.Mesh(this.createBeveledBox(0.38, 0.07, 0.07, 0.012), this.ironMat);
      arm.position.set(0.16, 1.32, 0);
      const lamp = new THREE.Mesh(this.trackGeometry(new THREE.OctahedronGeometry(0.14, 0)), this.warmGlowMat);
      lamp.position.set(0.3, 1.15, 0);
      const cap = new THREE.Mesh(this.trackGeometry(new THREE.ConeGeometry(0.18, 0.12, 6)), this.ironMat);
      cap.position.set(0.3, 1.29, 0);
      const foot = new THREE.Mesh(this.trackGeometry(new THREE.CylinderGeometry(0.08, 0.12, 0.05, 6)), this.ironMat);
      foot.position.set(0.3, 1.0, 0);
      parent.add(base, post, arm, lamp, cap, foot);
      return true;
    }

    if (kind === 'fence_h' || kind === 'fence_v') {
      const horiz = kind === 'fence_h';
      for (const off of [-0.36, 0.36]) {
        const p = new THREE.Mesh(this.createBeveledBox(0.11, 0.62, 0.11, 0.015), this.woodWallMat);
        p.position.set(horiz ? off : 0, 0.31, horiz ? 0 : off);
        p.castShadow = true;
        parent.add(p);
      }
      for (const ry of [0.22, 0.46]) {
        const rail = new THREE.Mesh(
          this.createBeveledBox(horiz ? 0.96 : 0.08, 0.08, horiz ? 0.08 : 0.96, 0.01),
          this.woodTableMat
        );
        rail.position.y = ry;
        parent.add(rail);
      }
      return true;
    }

    if (kind === 'signpost') {
      const post = new THREE.Mesh(this.createBeveledBox(0.11, 0.92, 0.11, 0.015), this.woodWallMat);
      post.position.y = 0.46;
      post.castShadow = true;
      const boardA = new THREE.Mesh(this.createBeveledBox(0.58, 0.18, 0.06, 0.012), this.woodTableMat);
      boardA.position.set(0.06, 0.78, 0.05);
      boardA.rotation.y = 0.18;
      const boardB = new THREE.Mesh(this.createBeveledBox(0.52, 0.16, 0.06, 0.012), this.woodTableMat);
      boardB.position.set(-0.04, 0.56, 0.05);
      boardB.rotation.y = -0.22;
      parent.add(post, boardA, boardB);
      return true;
    }

    if (kind === 'rowboat') {
      const hullShape = new THREE.Shape();
      hullShape.moveTo(-0.82, 0);
      hullShape.quadraticCurveTo(-0.45, 0.38, 0.45, 0.36);
      hullShape.quadraticCurveTo(0.86, 0.2, 0.92, 0);
      hullShape.quadraticCurveTo(0.86, -0.2, 0.45, -0.36);
      hullShape.quadraticCurveTo(-0.45, -0.38, -0.82, 0);
      hullShape.closePath();
      const hullGeo = this.trackGeometry(
        new THREE.ExtrudeGeometry(hullShape, {
          depth: 0.26,
          steps: 1,
          bevelEnabled: true,
          bevelThickness: 0.05,
          bevelSize: 0.04,
          bevelSegments: 2,
        })
      );
      hullGeo.rotateX(Math.PI * 0.5);
      hullGeo.computeVertexNormals();
      const hull = new THREE.Mesh(hullGeo, this.woodWallMat);
      hull.position.y = 0.18;
      const seatA = new THREE.Mesh(this.createBeveledBox(0.18, 0.05, 0.56, 0.01), this.woodTableMat);
      seatA.position.set(-0.18, 0.22, 0);
      const seatB = new THREE.Mesh(this.createBeveledBox(0.18, 0.05, 0.52, 0.01), this.woodTableMat);
      seatB.position.set(0.24, 0.22, 0);
      parent.add(hull, seatA, seatB);
      return true;
    }

    if (kind === 'hay') {
      const bale = new THREE.Mesh(
        this.trackGeometry(new THREE.CylinderGeometry(0.36, 0.38, 0.64, 14)),
        this.strawMat
      );
      bale.rotation.z = Math.PI * 0.5;
      bale.position.y = 0.36;
      bale.castShadow = true;
      const bandA = new THREE.Mesh(
        this.trackGeometry(new THREE.TorusGeometry(0.37, 0.022, 6, 16)),
        this.woodWallMat
      );
      bandA.rotation.y = Math.PI * 0.5;
      bandA.position.set(-0.16, 0.36, 0);
      const bandB = bandA.clone();
      bandB.position.x = 0.16;
      parent.add(bale, bandA, bandB);
      return true;
    }

    return false;
  }

  /**
   * Builds Valdora's sculpted 3D Stone Fountain with glistening water pool & winged Angel Statue.
   */
  public buildFountain3D(parent: THREE.Group, facadeW: number): THREE.Object3D[] {
    const spinParts: THREE.Object3D[] = [];
    const r = Math.max(1.25, facadeW * 0.3); // borda externa ≈ 2 blocos, igual à colisão

    // Stepped octagonal dark-slate plinth curb with gilded bronze inlay ring
    const outerPlinth = new THREE.Mesh(
      this.trackGeometry(new THREE.CylinderGeometry(r * 1.16, r * 1.24, 0.14, 8)),
      this.darkRockMat
    );
    outerPlinth.position.y = 0.07;
    outerPlinth.receiveShadow = true;
    parent.add(outerPlinth);

    const basinGeo = this.trackGeometry(
      createOrganicLatheGeometry(
        [
          [0.01, 0.08],
          [r * 1.04, 0.1],
          [r * 1.09, 0.22],
          [r * 1.06, 0.44],
          [r * 0.89, 0.48],
          [r * 0.85, 0.24],
          [0.14, 0.22],
          [0.01, 0.22],
        ],
        28
      )
    );
    const basin = new THREE.Mesh(basinGeo, this.stoneWallMat);
    basin.castShadow = true;
    basin.receiveShadow = true;
    parent.add(basin);

    const rimTrim = new THREE.Mesh(
      this.trackGeometry(new THREE.TorusGeometry(r * 0.98, 0.032, 8, 32)),
      this.goldTrimMat
    );
    rimTrim.rotation.x = Math.PI * 0.5;
    rimTrim.position.y = 0.465;
    parent.add(rimTrim);

    // Shimmering reflective water surface + subtle concentric bronze water ring
    const pool = new THREE.Mesh(
      this.trackGeometry(new THREE.CylinderGeometry(r * 0.87, r * 0.87, 0.06, 28)),
      this.fountainWaterMat
    );
    pool.position.y = 0.36;
    parent.add(pool);

    // Central fluted pedestal, lower chalice bowl, upper bowl & 4 arching water spouts
    const pedGeo = this.trackGeometry(
      createOrganicLatheGeometry(
        [
          [0.01, 0.22],
          [0.36, 0.26],
          [0.24, 0.48],
          [0.18, 0.72],
          [0.64, 0.86],
          [0.68, 0.98],
          [0.24, 1.02],
          [0.2, 1.24],
          [0.44, 1.38],
          [0.48, 1.46],
          [0.01, 1.44],
        ],
        20
      )
    );
    const ped = new THREE.Mesh(pedGeo, this.statueMarbleMat);
    ped.castShadow = true;
    parent.add(ped);

    const midWater = new THREE.Mesh(
      this.trackGeometry(new THREE.CylinderGeometry(0.6, 0.58, 0.04, 20)),
      this.fountainWaterMat
    );
    midWater.position.y = 0.96;
    parent.add(midWater);

    // 4 carved bronze spout nozzles on middle chalice rim + graceful falling water arcs & splash rings
    const spoutGeo = this.trackGeometry(new THREE.CylinderGeometry(0.035, 0.052, 0.2, 8));
    const spoutWaterMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.78,
    });
    const splashRingGeo = this.trackGeometry(new THREE.TorusGeometry(0.11, 0.012, 6, 16));
    this.materials.push(spoutWaterMat);
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) * 0.5 + Math.PI * 0.25;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const spout = new THREE.Mesh(spoutGeo, this.goldTrimMat);
      spout.position.set(cosA * 0.66, 0.94, sinA * 0.66);
      spout.rotation.z = -cosA * 1.18;
      spout.rotation.x = sinA * 1.18;
      parent.add(spout);

      const streamCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cosA * 0.7, 0.95, sinA * 0.7),
        new THREE.Vector3(cosA * 0.92, 0.86, sinA * 0.92),
        new THREE.Vector3(cosA * 1.06, 0.64, sinA * 1.06),
        new THREE.Vector3(cosA * 1.12, 0.38, sinA * 1.12),
      ]);
      const streamGeo = this.trackGeometry(new THREE.TubeGeometry(streamCurve, 12, 0.024, 6, false));
      const stream = new THREE.Mesh(streamGeo, spoutWaterMat);
      parent.add(stream);

      const splash = new THREE.Mesh(splashRingGeo, spoutWaterMat);
      splash.rotation.x = Math.PI * 0.5;
      splash.position.set(cosA * 1.12, 0.395, sinA * 1.12);
      parent.add(splash);
    }

    // Sculpted Winged Angel Statue atop upper chalice with double-tier feathered wings
    const angel = new THREE.Group();
    angel.position.y = 1.42;
    const robe = new THREE.Mesh(
      this.trackGeometry(
        createOrganicLatheGeometry(
          [[0.01, 0], [0.22, 0.04], [0.16, 0.34], [0.14, 0.62], [0.17, 0.78], [0.07, 0.88], [0.01, 0.9]],
          16
        )
      ),
      this.statueMarbleMat
    );
    const head = new THREE.Mesh(this.trackGeometry(new THREE.SphereGeometry(0.115, 16, 12)), this.statueMarbleMat);
    head.position.y = 0.98;
    const halo = new THREE.Mesh(this.trackGeometry(new THREE.TorusGeometry(0.16, 0.016, 8, 24)), this.goldTrimMat);
    halo.rotation.x = Math.PI * 0.42;
    halo.position.set(0, 1.16, -0.02);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(0.28, 0.36, 0.52, 0.22);
    wingShape.quadraticCurveTo(0.36, -0.1, 0.04, -0.24);
    wingShape.closePath();
    const wingGeo = this.trackGeometry(
      new THREE.ExtrudeGeometry(wingShape, { depth: 0.036, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 })
    );
    wingGeo.computeVertexNormals();
    const wingR = new THREE.Mesh(wingGeo, this.statueMarbleMat);
    wingR.position.set(0.08, 0.72, -0.06);
    wingR.rotation.y = -0.35;
    const wingL = new THREE.Mesh(wingGeo, this.statueMarbleMat);
    wingL.scale.x = -1;
    wingL.position.set(-0.08, 0.72, -0.06);
    wingL.rotation.y = 0.35;

    const wingR2 = wingR.clone();
    wingR2.scale.set(0.72, 0.72, 0.85);
    wingR2.position.set(0.06, 0.56, -0.09);
    wingR2.rotation.z = -0.28;
    const wingL2 = wingL.clone();
    wingL2.scale.set(-0.72, 0.72, 0.85);
    wingL2.position.set(-0.06, 0.56, -0.09);
    wingL2.rotation.z = 0.28;

    angel.add(robe, head, halo, wingR, wingL, wingR2, wingL2);
    angel.castShadow = true;
    parent.add(angel);
    spinParts.push(halo);
    return spinParts;
  }

  /**
   * Builds 4-bladed timber & linen sailcloth 3D windmill rotor centered at origin (0,0,0).
   */
  public buildWindmillBlades3D(): THREE.Group {
    const group = new THREE.Group();
    const hub = new THREE.Mesh(
      this.trackGeometry(new THREE.CylinderGeometry(0.16, 0.18, 0.34, 12)),
      this.woodWallMat
    );
    hub.rotation.x = Math.PI * 0.5;
    group.add(hub);

    const sparGeo = this.createBeveledBox(0.09, 1.52, 0.08, 0.012);
    const sailGeo = this.createBeveledBox(0.42, 1.18, 0.024, 0.006);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) * 0.5;
      const spar = new THREE.Mesh(sparGeo, this.woodWallMat);
      spar.position.set(0, 0.78, 0);
      spar.castShadow = true;
      const sail = new THREE.Mesh(sailGeo, this.sailCanvasMat);
      sail.position.set(0.24, 0.94, 0.02);
      sail.rotation.y = 0.14;
      sail.castShadow = true;
      arm.add(spar, sail);
      group.add(arm);
    }
    return group;
  }

  /**
   * Builds an interactive 3D treasure chest with arched lid, iron/gold straps, and open/closed state.
   */
  public buildChest3D(isOpen: boolean, isGold = false): { group: THREE.Group; lidPivot: THREE.Group } {
    const group = new THREE.Group();
    const trimMat = isGold ? this.goldTrimMat : this.ironMat;

    const base = new THREE.Mesh(this.createBeveledBox(0.76, 0.34, 0.52, 0.025), this.woodTableMat);
    base.position.y = 0.17;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Side straps
    for (const sx of [-0.26, 0.26]) {
      const strap = new THREE.Mesh(this.createBeveledBox(0.06, 0.36, 0.54, 0.01), trimMat);
      strap.position.set(sx, 0.18, 0);
      group.add(strap);
    }

    const lock = new THREE.Mesh(this.createBeveledBox(0.12, 0.14, 0.08, 0.015), this.goldTrimMat);
    lock.position.set(0, 0.26, 0.26);
    group.add(lock);

    // Hinged domed lid pivoted at back top edge
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.34, -0.24);
    const lidGeo = this.trackGeometry(new THREE.CylinderGeometry(0.25, 0.25, 0.76, 12, 1, false, 0, Math.PI));
    lidGeo.rotateZ(Math.PI * 0.5);
    const lid = new THREE.Mesh(lidGeo, this.woodTableMat);
    lid.position.set(0, 0, 0.24);
    lid.castShadow = true;
    lidPivot.add(lid);

    for (const sx of [-0.26, 0.26]) {
      const lidStrap = new THREE.Mesh(
        this.trackGeometry(new THREE.TorusGeometry(0.255, 0.024, 6, 12, Math.PI)),
        trimMat
      );
      lidStrap.rotation.y = Math.PI * 0.5;
      lidStrap.position.set(sx, 0, 0.24);
      lidPivot.add(lidStrap);
    }
    lidPivot.rotation.x = isOpen ? -1.18 : 0;
    group.add(lidPivot);

    if (isOpen) {
      const treasureGlow = new THREE.Mesh(
        this.trackGeometry(new THREE.SphereGeometry(0.18, 10, 8)),
        this.warmGlowMat
      );
      treasureGlow.scale.set(1.5, 0.45, 1.0);
      treasureGlow.position.set(0, 0.32, 0);
      group.add(treasureGlow);
    }
    return { group, lidPivot };
  }

  /** Replaces the painted stone, wood, roof and plaster with the medieval photo textures. */
  public useMedievalTextures(tier: TextureTier, anisotropy: number): void {
    const look = (
      material: THREE.MeshStandardMaterial,
      file: SurfaceLook['file'],
      tint: [number, number, number],
      repeat: [number, number] = [1, 1]
    ): SurfaceLook => ({ material, file, tint, repeat });
    applySurfaceTextures(
      [
        look(this.plasterTimberMat, 'plaster', [1.25, 1.12, 0.88]),
        look(this.blueRoofMat, 'roof', [0.32, 0.6, 1.35], [2, 2]),
        look(this.redRoofMat, 'roof', [1.35, 0.3, 0.22], [2, 2]),
        look(this.greenRoofMat, 'roof', [0.3, 0.9, 0.45], [2, 2]),
        look(this.stoneWallMat, 'blocks', [0.95, 0.95, 0.98]),
        look(this.fortressStoneMat, 'castle', [1.15, 1.15, 1.2]),
        look(this.fortressDarkStoneMat, 'castle', [0.7, 0.7, 0.8]),
        look(this.darkDungeonWallMat, 'blocks', [0.25, 0.32, 0.55]),
        look(this.magmaDungeonWallMat, 'blocks', [0.6, 0.22, 0.18]),
        look(this.woodWallMat, 'wood', [1.5, 1.0, 0.65]),
        look(this.woodTableMat, 'wood', [1.8, 1.2, 0.75]),
        look(this.barkMat, 'bark', [1.2, 1.05, 0.9], [1, 2]),
        look(this.palmBarkMat, 'bark', [1.6, 1.3, 0.95], [1, 3]),
        look(this.rockStoneMat, 'rock', [1.1, 1.05, 1.05]),
        look(this.mossStoneMat, 'cliff', [0.75, 1.15, 0.65]),
        look(this.darkRockMat, 'rock', [0.5, 0.45, 0.5]),
      ],
      tier,
      anisotropy,
      this.textures
    );
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
  }
}

export function createSpriteLabelTexture(
  text: string,
  color: string,
  bgColor = 'rgba(7, 11, 25, 0.78)',
  fontSizePx = 22
): { tex: THREE.CanvasTexture; aspect: number } {
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d')!;
  const font = `700 ${fontSizePx}px "Plus Jakarta Sans", sans-serif`;
  mctx.font = font;
  const textW = Math.ceil(mctx.measureText(text).width);
  const w = Math.max(40, textW + 22);
  const h = fontSizePx + 14;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (bgColor !== 'none') {
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(1, 1, w - 2, h - 2, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#070b14';
  ctx.strokeText(text, w / 2, h / 2 + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, h / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return { tex, aspect: w / h };
}
