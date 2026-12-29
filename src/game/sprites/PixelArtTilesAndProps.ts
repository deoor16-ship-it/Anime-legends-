import Phaser from 'phaser';
import { EldoriaWorldData, MAP_COLS, MAP_ROWS, TILE_SIZE, TileKind } from '../world/EldoriaMap';
import { applyAnimePixelOutlineToBuffer } from './DeoorSpriteBuilder';

type Ctx = CanvasRenderingContext2D;

function makePixelCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

/** Paint a snapped pixel block on a SxS pixel grid (S = 2 for crisp 16-bit pixel art). */
function px(ctx: Ctx, gx: number, gy: number, gw: number, gh: number, color: string, S = 2): void {
  ctx.fillStyle = color;
  ctx.fillRect(
    Math.round(gx) * S,
    Math.round(gy) * S,
    Math.max(1, Math.round(gw)) * S,
    Math.max(1, Math.round(gh)) * S
  );
}

/** Deterministic world-space integer hash so organic texture spans across tile seams seamlessly. */
function whash(x: number, y: number): number {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) ^ 0x5bf03635;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) % 1009;
}

/** Smooth 2D value noise (0..1) evaluated in pixel coordinates so zero grid seams appear. */
function valueNoise(x: number, y: number, scale: number): number {
  const fx = x / scale;
  const fy = y / scale;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);

  const n00 = whash(x0, y0) / 1009;
  const n10 = whash(x0 + 1, y0) / 1009;
  const n01 = whash(x0, y0 + 1) / 1009;
  const n11 = whash(x0 + 1, y0 + 1) / 1009;

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

/** Two-octave fBm noise (0..1). */
function fbm2(x: number, y: number, baseScale = 14): number {
  return valueNoise(x, y, baseScale) * 0.65 + valueNoise(x, y, baseScale * 0.42) * 0.35;
}

/** Pack RGB into little-endian Uint32 ABGR color for instantaneous ImageData writes. */
function rgb32(r: number, g: number, b: number): number {
  return (255 << 24) | ((b & 0xff) << 16) | ((g & 0xff) << 8) | (r & 0xff);
}

/** Paint a Zelda-style layered leaf/stone pixel cluster with scalloped silhouette, interior dithered pockets & 1px outline. */
function pxCanopyCluster(
  ctx: Ctx,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  cOut: string,
  cDark: string,
  cMid: string,
  cHi: string,
  cSpec: string,
  S = 2
): void {
  const x0 = Math.floor(cx - rx - 2);
  const x1 = Math.ceil(cx + rx + 2);
  const y0 = Math.floor(cy - ry - 2);
  const y1 = Math.ceil(cy + ry + 2);

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      const d = nx * nx + ny * ny;
      const lobe = Math.sin(x * 0.42 + y * 0.28) * 0.08 + Math.cos(x * 0.25 - y * 0.48) * 0.06;
      const jag = ((Math.abs(x * 11 + y * 17) % 7) - 3) * 0.025 + lobe;
      if (d > 1.08 + jag) continue;
      const leafNoise = ((Math.abs(x * 31 + y * 47) ^ (x * 13)) & 15) / 15;
      let col = cMid;
      if (d > 0.89 + jag) {
        col = cOut;
      } else if (ny > 0.36 || nx > 0.44) {
        col = leafNoise > 0.84 && ny < 0.68 ? cMid : cDark;
      } else if (ny < -0.14 && nx < 0.26) {
        if (d < 0.32 && leafNoise > 0.35) col = cSpec;
        else col = leafNoise > 0.72 ? cSpec : cHi;
      } else if (leafNoise > 0.76 && ny < 0.24) {
        col = cHi;
      } else if (leafNoise < 0.18 && ny > -0.1) {
        col = cDark;
      }
      ctx.fillStyle = col;
      ctx.fillRect(x * S, y * S, S, S);
    }
  }
}

function isWaterTile(t?: TileKind): boolean {
  return t === 'water' || t === 'bridge';
}

function isLandTile(t?: TileKind): boolean {
  return Boolean(t && t !== 'water' && t !== 'bridge');
}

// Shared 6-shade biome palettes for fast chunked terrain rendering
const PAL_GRASS = [
  rgb32(19, 72, 30),
  rgb32(27, 92, 38),
  rgb32(36, 114, 46),
  rgb32(47, 134, 55),
  rgb32(60, 152, 64),
  rgb32(78, 172, 76),
];
const PAL_DARK = [
  rgb32(14, 9, 28),
  rgb32(20, 13, 40),
  rgb32(28, 18, 54),
  rgb32(38, 24, 70),
  rgb32(52, 30, 90),
  rgb32(70, 38, 114),
];
const PAL_PATH = [
  rgb32(114, 74, 40),
  rgb32(132, 88, 50),
  rgb32(148, 102, 60),
  rgb32(164, 118, 72),
  rgb32(180, 136, 86),
  rgb32(198, 156, 104),
];
const PAL_SAND = [
  rgb32(150, 102, 14),
  rgb32(170, 120, 20),
  rgb32(186, 138, 28),
  rgb32(200, 156, 44),
  rgb32(212, 174, 70),
  rgb32(224, 194, 102),
];
const PAL_CORAL_SAND = [
  rgb32(174, 130, 110),
  rgb32(188, 146, 124),
  rgb32(200, 162, 138),
  rgb32(210, 176, 154),
  rgb32(218, 190, 170),
  rgb32(228, 206, 188),
];
const PAL_WATER = [
  rgb32(2, 66, 114),
  rgb32(4, 86, 140),
  rgb32(7, 108, 166),
  rgb32(18, 132, 188),
  rgb32(42, 158, 210),
  rgb32(82, 182, 224),
];
const PAL_SNOW = [
  rgb32(124, 146, 174),
  rgb32(144, 166, 190),
  rgb32(166, 184, 206),
  rgb32(184, 200, 218),
  rgb32(202, 216, 232),
  rgb32(220, 232, 244),
];
const PAL_ICE = [
  rgb32(56, 122, 170),
  rgb32(76, 144, 192),
  rgb32(98, 166, 208),
  rgb32(134, 186, 218),
  rgb32(168, 206, 230),
  rgb32(200, 224, 240),
];
const PAL_VOLC = [
  rgb32(14, 10, 14),
  rgb32(22, 15, 20),
  rgb32(30, 22, 27),
  rgb32(42, 30, 36),
  rgb32(56, 38, 40),
  rgb32(78, 44, 40),
];
const PAL_LAVA = [
  rgb32(148, 40, 8),
  rgb32(182, 58, 10),
  rgb32(214, 80, 12),
  rgb32(236, 112, 20),
  rgb32(244, 168, 38),
  rgb32(252, 218, 82),
];
const PAL_CLIFF = [
  rgb32(28, 36, 52),
  rgb32(40, 50, 70),
  rgb32(56, 68, 90),
  rgb32(72, 86, 110),
  rgb32(92, 106, 130),
  rgb32(116, 132, 156),
];
const PAL_RUIN = [
  rgb32(32, 42, 60),
  rgb32(44, 56, 78),
  rgb32(58, 72, 94),
  rgb32(72, 88, 114),
  rgb32(90, 108, 134),
  rgb32(114, 134, 160),
];
const PAL_VOID = [
  rgb32(14, 6, 30),
  rgb32(24, 10, 48),
  rgb32(36, 14, 70),
  rgb32(52, 20, 96),
  rgb32(74, 28, 124),
  rgb32(106, 44, 162),
];
const PAL_COBBLE = [
  rgb32(64, 72, 88),
  rgb32(78, 86, 104),
  rgb32(92, 102, 120),
  rgb32(106, 116, 134),
  rgb32(122, 132, 150),
  rgb32(142, 152, 168),
];
const PAL_BAMBOO = [
  rgb32(26, 82, 32),
  rgb32(36, 102, 42),
  rgb32(48, 124, 50),
  rgb32(62, 144, 60),
  rgb32(80, 164, 72),
  rgb32(104, 184, 90),
];
const PAL_SAKURA_GRASS = [
  rgb32(38, 98, 46),
  rgb32(50, 118, 58),
  rgb32(66, 138, 72),
  rgb32(84, 156, 86),
  rgb32(106, 174, 104),
  rgb32(204, 132, 166),
];
const PAL_MUSHROOM = [
  rgb32(12, 34, 46),
  rgb32(18, 48, 62),
  rgb32(25, 66, 84),
  rgb32(34, 84, 104),
  rgb32(46, 106, 126),
  rgb32(68, 144, 166),
];
const PAL_CANYON = [
  rgb32(98, 36, 22),
  rgb32(120, 50, 28),
  rgb32(144, 64, 36),
  rgb32(166, 82, 46),
  rgb32(186, 102, 60),
  rgb32(206, 130, 84),
];
const PAL_LAVENDER = [
  rgb32(42, 32, 78),
  rgb32(56, 42, 98),
  rgb32(70, 54, 120),
  rgb32(88, 68, 142),
  rgb32(110, 88, 166),
  rgb32(144, 116, 198),
];

const FOAM_LIGHT = rgb32(188, 214, 235);
const FOAM_CYAN = rgb32(96, 176, 218);
const BANK_ROCK = rgb32(52, 64, 82);
const BANK_ROCK_HI = rgb32(98, 112, 134);
const BANK_MOSS = rgb32(40, 108, 38);
const COBBLE_GROUT = rgb32(36, 44, 58);
const COBBLE_MOSS = rgb32(48, 118, 52);

function isFeatherTargetTile(nt?: TileKind): boolean {
  return (
    nt === 'grass' ||
    nt === 'flower' ||
    nt === 'dark_grass' ||
    nt === 'snow' ||
    nt === 'ice' ||
    nt === 'sand' ||
    nt === 'coral_sand' ||
    nt === 'volcanic' ||
    nt === 'bamboo' ||
    nt === 'sakura_grass' ||
    nt === 'mushroom_floor' ||
    nt === 'canyon' ||
    nt === 'lavender'
  );
}

/**
 * Renders any rectangular tile slice of `worldData` at full 32x32 pixel-art fidelity using global
 * coordinates so chunk edges and value noise never produce seams.
 */
function renderWorldTileRect(
  worldData: EldoriaWorldData,
  startTx: number,
  startTy: number,
  tileCols: number,
  tileRows: number
): HTMLCanvasElement {
  const cw = tileCols * TILE_SIZE;
  const ch = tileRows * TILE_SIZE;
  const originPxX = startTx * TILE_SIZE;
  const originPxY = startTy * TILE_SIZE;
  const { canvas, ctx } = makePixelCanvas(cw, ch);
  const S = 1;
  const imgData = ctx.createImageData(cw, ch);
  const buf32 = new Uint32Array(imgData.data.buffer);

  for (let localPy = 0; localPy < ch; localPy++) {
    const py = originPxY + localPy;
    const ty = py >> 5;
    const ly = py & 31;
    const row = worldData.tiles[ty];
    if (!row) continue;
    const rowUp = worldData.tiles[ty - 1];
    const rowDn = worldData.tiles[ty + 1];
    const rowOffset = localPy * cw;

    for (let localPx = 0; localPx < cw; localPx++) {
      const pxX = originPxX + localPx;
      const tx = pxX >> 5;
      const lx = pxX & 31;
      const t = row[tx];
      if (!t) continue;

      const n = fbm2(pxX, py, 26);
      const fine = whash(pxX, py) / 1009;
      const dither = ((pxX + py) & 1) === 0 ? 0.045 : -0.045;
      const shadeIdx = Math.min(5, Math.max(0, Math.floor((n * 0.76 + fine * 0.24 + dither) * 6)));

      let col32 = PAL_GRASS[shadeIdx];

      if (t === 'grass' || t === 'flower') {
        col32 = PAL_GRASS[shadeIdx];
        if (n > 0.66 && (pxX * 3 + py * 5) % 11 === 0) col32 = PAL_GRASS[5];
        else if (n < 0.3 && (pxX + py * 2) % 9 === 0) col32 = PAL_GRASS[0];
        if (rowUp && rowUp[tx] === 'cliff' && ly < 6) {
          col32 = ly < 3 ? rgb32(14, 52, 24) : PAL_GRASS[0];
        } else if (rowUp && rowUp[tx] === 'cobble' && ly < 3) {
          col32 = ly === 0 ? COBBLE_GROUT : PAL_GRASS[0];
        }
      } else if (t === 'bamboo') {
        col32 = PAL_BAMBOO[shadeIdx];
        if (fine > 0.9 && (pxX + py * 3) % 7 === 0) col32 = PAL_BAMBOO[5];
      } else if (t === 'sakura_grass') {
        col32 = PAL_SAKURA_GRASS[Math.min(4, shadeIdx)];
        if (n > 0.74 && fine > 0.86) col32 = PAL_SAKURA_GRASS[5];
      } else if (t === 'mushroom_floor') {
        col32 = PAL_MUSHROOM[shadeIdx];
        if (n > 0.76 && fine > 0.88) col32 = rgb32(94, 234, 212);
      } else if (t === 'coral_sand') {
        const ripple = Math.sin(pxX * 0.14 + py * 0.08) * 0.16;
        const si = Math.min(5, Math.max(0, Math.floor((n + ripple + fine * 0.12 + dither) * 5.6)));
        col32 = PAL_CORAL_SAND[si];
        if (fine > 0.96) col32 = rgb32(251, 113, 133);
      } else if (t === 'canyon') {
        const strata = Math.sin(py * 0.18 + n * 4.5) * 0.2;
        const si = Math.min(5, Math.max(0, Math.floor((n * 0.7 + strata + fine * 0.16 + dither) * 5.8)));
        col32 = PAL_CANYON[si];
        if (fine > 0.95 && n > 0.5) col32 = PAL_CANYON[0];
      } else if (t === 'lavender') {
        col32 = PAL_LAVENDER[Math.min(4, shadeIdx)];
        if (n > 0.7 && fine > 0.85) col32 = PAL_LAVENDER[5];
      } else if (t === 'dark_grass') {
        col32 = PAL_DARK[shadeIdx];
        if (n > 0.78 && fine > 0.82) col32 = rgb32(148, 88, 224);
      } else if (t === 'path') {
        col32 = PAL_PATH[shadeIdx];
        if (fine > 0.93 && (pxX + py) % 3 === 0) col32 = PAL_PATH[1];
        else if (fine < 0.05) col32 = PAL_PATH[5];

        const upF = rowUp && isFeatherTargetTile(rowUp[tx]);
        const dnF = rowDn && isFeatherTargetTile(rowDn[tx]);
        const lfF = isFeatherTargetTile(row[tx - 1]);
        const rtF = isFeatherTargetTile(row[tx + 1]);
        const wEdge = 3 + Math.floor(valueNoise(pxX, py, 8) * 6) + ((pxX * 3 + py) % 5 === 0 ? 2 : 0);
        const onTop = upF && ly < wEdge;
        const onBot = dnF && ly >= 32 - wEdge;
        const onLft = lfF && lx < wEdge;
        const onRgt = rtF && lx >= 32 - wEdge;
        const topLipShadow = upF && ly >= wEdge && ly < wEdge + 2;
        const leftLipShadow = lfF && lx >= wEdge && lx < wEdge + 2;
        const neighbor = onTop
          ? rowUp?.[tx]
          : onBot
          ? rowDn?.[tx]
          : onLft
          ? row[tx - 1]
          : onRgt
          ? row[tx + 1]
          : undefined;
        if (neighbor) {
          if (neighbor === 'dark_grass') col32 = PAL_DARK[shadeIdx];
          else if (neighbor === 'snow') col32 = PAL_SNOW[Math.max(0, shadeIdx - 1)];
          else if (neighbor === 'ice') col32 = PAL_ICE[shadeIdx];
          else if (neighbor === 'sand') col32 = PAL_SAND[shadeIdx];
          else if (neighbor === 'coral_sand') col32 = PAL_CORAL_SAND[shadeIdx];
          else if (neighbor === 'volcanic') col32 = PAL_VOLC[shadeIdx];
          else if (neighbor === 'bamboo') col32 = PAL_BAMBOO[shadeIdx];
          else if (neighbor === 'sakura_grass') col32 = PAL_SAKURA_GRASS[Math.min(4, shadeIdx)];
          else if (neighbor === 'mushroom_floor') col32 = PAL_MUSHROOM[shadeIdx];
          else if (neighbor === 'canyon') col32 = PAL_CANYON[shadeIdx];
          else if (neighbor === 'lavender') col32 = PAL_LAVENDER[Math.min(4, shadeIdx)];
          else col32 = onTop && ly === wEdge - 1 ? PAL_GRASS[0] : PAL_GRASS[Math.max(0, shadeIdx - 1)];
        } else if (topLipShadow || leftLipShadow) {
          col32 = rgb32(102, 64, 32);
        }
      } else if (t === 'cobble') {
        const upEdge = rowUp && rowUp[tx] !== 'cobble';
        const dnEdge = rowDn && rowDn[tx] !== 'cobble';
        const lfEdge = row[tx - 1] !== 'cobble';
        const rtEdge = row[tx + 1] !== 'cobble';
        if (upEdge && ly < 3) {
          col32 = ly === 0 ? COBBLE_GROUT : ly === 1 ? PAL_COBBLE[5] : PAL_COBBLE[3];
        } else if (dnEdge && ly >= 29) {
          col32 = ly === 31 ? rgb32(28, 34, 46) : PAL_COBBLE[0];
        } else if (lfEdge && lx < 3) {
          col32 = lx === 0 ? COBBLE_GROUT : PAL_COBBLE[4];
        } else if (rtEdge && lx >= 29) {
          col32 = lx === 31 ? rgb32(28, 34, 46) : PAL_COBBLE[0];
        } else {
          const rowH = 11;
          const brickRow = Math.floor(py / rowH);
          const off = ((brickRow * 9) % 15) + (whash(brickRow, 17) % 5);
          const spanW = 13 + (whash(brickRow, (pxX + off) >> 4) % 7);
          const bx = (pxX + off) % spanW;
          const by = py % rowH;
          if (bx === 0 || by === 0) {
            col32 = fine > 0.87 && n > 0.45 ? COBBLE_MOSS : COBBLE_GROUT;
          } else {
            const stoneH = whash((pxX + off) >> 3, brickRow) % 4;
            if (by === 1 || bx === 1) {
              col32 = PAL_COBBLE[Math.min(5, stoneH + 2)];
            } else if (by === rowH - 1 || bx === spanW - 1) {
              col32 = PAL_COBBLE[Math.max(0, stoneH)];
            } else {
              const speckle = fine > 0.9 ? 1 : fine < 0.1 ? -1 : 0;
              col32 = PAL_COBBLE[Math.min(5, Math.max(0, stoneH + 1 + speckle))];
            }
          }
        }
      } else if (t === 'farmland') {
        const furrow = ly % 8;
        col32 =
          furrow === 0 || furrow === 1
            ? rgb32(58, 32, 14)
            : furrow === 7
            ? rgb32(82, 46, 20)
            : fine > 0.84
            ? rgb32(138, 86, 42)
            : rgb32(114, 68, 32);
      } else if (t === 'cliff') {
        const wobTop = 5 + Math.round(valueNoise(pxX, py, 10) * 3);
        const crack = (pxX + Math.round(Math.sin(py * 0.25) * 2)) % 12 === 0 && ly > wobTop + 2;
        if (ly < wobTop) {
          col32 = ly >= wobTop - 1 ? rgb32(14, 58, 28) : PAL_GRASS[Math.min(5, shadeIdx + 1)];
        } else if (ly < wobTop + 2) {
          col32 = PAL_CLIFF[5];
        } else if (ly > 28) {
          col32 = rgb32(20, 26, 38);
        } else if (crack) {
          col32 = PAL_CLIFF[0];
        } else if (ly % 7 === 0 && n > 0.38) {
          col32 = PAL_CLIFF[4];
        } else {
          col32 = PAL_CLIFF[Math.min(4, shadeIdx)];
        }
      } else if (t === 'snow') {
        const drift = Math.sin(pxX * 0.09 + py * 0.06) * 0.14;
        const si = Math.min(5, Math.max(0, Math.floor((n * 0.8 + drift + fine * 0.15 + dither) * 5.8)));
        col32 = PAL_SNOW[si];
        if (fine > 0.965 && n > 0.55) col32 = PAL_SNOW[5];
        const wob = Math.round(valueNoise(pxX, py, 8) * 6);
        if (rowDn?.[tx] === 'grass' && ly >= 25 - wob) col32 = PAL_GRASS[Math.min(5, shadeIdx + 1)];
        else if (rowDn?.[tx] === 'sand' && ly >= 26 - wob) col32 = PAL_SAND[shadeIdx];
      } else if (t === 'ice') {
        col32 = PAL_ICE[shadeIdx];
        const wob = Math.round(valueNoise(pxX, py, 9) * 5);
        const touchSnow =
          (rowUp?.[tx] === 'snow' && ly < 4 + wob) ||
          (rowDn?.[tx] === 'snow' && ly >= 28 - wob) ||
          (row[tx - 1] === 'snow' && lx < 4 + wob) ||
          (row[tx + 1] === 'snow' && lx >= 28 - wob);
        if (touchSnow) {
          col32 = PAL_SNOW[Math.min(5, shadeIdx + 1)];
        } else if ((pxX + py * 2) % 23 === 0 && n > 0.5) {
          col32 = PAL_ICE[5];
        }
      } else if (t === 'sand') {
        const ripple = Math.sin(pxX * 0.14 + py * 0.08) * 0.18;
        const si = Math.min(5, Math.max(0, Math.floor((n + ripple + fine * 0.12 + dither) * 5.6)));
        col32 = PAL_SAND[si];
        if (fine > 0.975) col32 = rgb32(168, 114, 34);
        const wob = Math.round(valueNoise(pxX, py, 8) * 6);
        if (rowUp?.[tx] === 'grass' && ly < 5 + wob) col32 = PAL_GRASS[shadeIdx];
        else if (rowDn?.[tx] === 'grass' && ly >= 27 - wob) col32 = PAL_GRASS[shadeIdx];
        else if (row[tx - 1] === 'grass' && lx < 5 + wob) col32 = PAL_GRASS[shadeIdx];
        else if (row[tx + 1] === 'grass' && lx >= 27 - wob) col32 = PAL_GRASS[shadeIdx];
      } else if (t === 'volcanic') {
        col32 = PAL_VOLC[shadeIdx];
        const fissure = Math.abs(Math.sin(pxX * 0.12 + n * 5) + Math.cos(py * 0.12 - n * 4));
        if (fissure < 0.11 && n > 0.52) col32 = rgb32(238, 86, 24);
        else if (n > 0.82 && fine > 0.72) col32 = rgb32(250, 148, 36);
      } else if (t === 'lava') {
        const swirl = Math.sin(pxX * 0.15 + py * 0.12) * 0.18;
        const li = Math.min(5, Math.max(0, Math.floor((n + swirl) * 5.6)));
        col32 = PAL_LAVA[li];
      } else if (t === 'ruin') {
        const rim = lx === 0 || ly === 0 || lx === 31 || ly === 31;
        const inner = lx === 1 || ly === 1;
        const glyph = (lx === 15 || ly === 15) && lx > 7 && lx < 24 && ly > 7 && ly < 24;
        col32 = rim ? rgb32(26, 36, 52) : inner ? PAL_RUIN[5] : glyph && n > 0.5 ? rgb32(56, 189, 248) : PAL_RUIN[shadeIdx];
      } else if (t === 'void') {
        const rim = lx === 0 || ly === 0;
        const vein = (pxX * 3 + py * 5) % 29 === 0 && n > 0.6;
        col32 = rim ? rgb32(14, 6, 32) : vein ? rgb32(192, 132, 252) : PAL_VOID[shadeIdx];
      } else if (t === 'water' || t === 'bridge') {
        const upTile = rowUp?.[tx];
        const dnTile = rowDn?.[tx];
        const lfTile = row[tx - 1];
        const rtTile = row[tx + 1];
        const nearLava =
          t === 'bridge' &&
          (upTile === 'lava' || dnTile === 'lava' || lfTile === 'lava' || rtTile === 'lava') &&
          upTile !== 'water' &&
          dnTile !== 'water' &&
          lfTile !== 'water' &&
          rtTile !== 'water';
        if (nearLava) {
          const swirl = Math.sin(pxX * 0.15 + py * 0.12) * 0.18;
          const li = Math.min(5, Math.max(0, Math.floor((n + swirl) * 5.6)));
          col32 = PAL_LAVA[li];
        } else {
          const upL = rowUp && isLandTile(upTile);
          const dnL = rowDn && isLandTile(dnTile);
          const lfL = isLandTile(lfTile);
          const rtL = isLandTile(rtTile);
          const upBridge = upTile === 'bridge';
          const wave = Math.sin(pxX * 0.11 + py * 0.16) * 0.16;
          const wi = Math.min(5, Math.max(0, Math.floor((n * 0.78 + wave + 0.12) * 5.4)));
          col32 = PAL_WATER[wi];

          const wob = Math.round(valueNoise(pxX, py, 9) * 4);
          if (upBridge && ly < 5) {
            col32 = rgb32(4, 48, 92);
          } else if (upL && ly < 9 + wob) {
            if (ly <= 1) col32 = BANK_MOSS;
            else if (ly < 5 + wob) col32 = ly <= 3 ? BANK_ROCK_HI : BANK_ROCK;
            else if (ly === 5 + wob) col32 = PAL_WATER[0];
            else col32 = ly % 2 === 0 ? FOAM_LIGHT : FOAM_CYAN;
          } else if (dnL && ly >= 26 - wob) {
            col32 = ly >= 29 ? BANK_ROCK : FOAM_LIGHT;
          } else if (lfL && lx < 6 + wob) {
            col32 = lx < 3 ? BANK_ROCK : FOAM_CYAN;
          } else if (rtL && lx >= 26 - wob) {
            col32 = lx >= 29 ? BANK_ROCK : FOAM_CYAN;
          } else if (n > 0.72 && (pxX + py * 3) % 13 === 0) {
            col32 = FOAM_CYAN;
          } else if (n > 0.84 && (pxX * 2 + py) % 23 === 0) {
            col32 = FOAM_LIGHT;
          }
        }
      }

      buf32[rowOffset + localPx] = col32;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // 2. Micro-details clipped cleanly into local chunk space
  const endTx = Math.min(MAP_COLS, startTx + tileCols);
  const endTy = Math.min(MAP_ROWS, startTy + tileRows);

  for (let ty = startTy; ty < endTy; ty++) {
    for (let tx = startTx; tx < endTx; tx++) {
      const t = worldData.tiles[ty][tx];
      const gx = (tx - startTx) * 32;
      const gy = (ty - startTy) * 32;
      const h = whash(tx, ty);
      const h2 = whash(tx + 97, ty + 53);

      if (t === 'grass' || t === 'flower' || t === 'bamboo' || t === 'sakura_grass') {
        if (h % 3 !== 0) {
          const bx = gx + 4 + (h % 18);
          const by = gy + 7 + ((h * 3) % 18);
          px(ctx, bx, by + 1, 5, 1, '#14532d', S);
          px(ctx, bx, by, 1, 2, '#15803d', S);
          px(ctx, bx + 2, by - 1, 1, 3, t === 'bamboo' ? '#65a30d' : '#22c55e', S);
          px(ctx, bx + 4, by, 1, 2, '#16a34a', S);
          px(ctx, bx + 2, by - 2, 1, 1, t === 'bamboo' ? '#bef264' : '#86efac', S);
        }
        if (t === 'sakura_grass' && h % 2 === 0) {
          const sx0 = gx + 5 + (h2 % 18);
          const sy0 = gy + 6 + ((h2 * 3) % 18);
          px(ctx, sx0, sy0, 2, 1, '#f472b6', S);
          px(ctx, sx0 + 2, sy0 + 1, 2, 1, '#fbcfe8', S);
        } else if (t === 'bamboo' && h2 % 4 === 0) {
          const lx0 = gx + 6 + (h2 % 16);
          const ly0 = gy + 10 + ((h2 * 5) % 14);
          px(ctx, lx0, ly0, 4, 1, '#a3e635', S);
          px(ctx, lx0 + 2, ly0 + 1, 3, 1, '#4d7c0f', S);
        } else if (h2 % 2 === 0) {
          const cx0 = gx + 5 + (h2 % 18);
          const cy0 = gy + 8 + ((h2 * 5) % 16);
          px(ctx, cx0, cy0, 2, 2, '#15803d', S);
          px(ctx, cx0 + 2, cy0 + 1, 2, 2, '#22c55e', S);
          px(ctx, cx0 + 1, cy0 - 1, 2, 1, '#4ade80', S);
        }
        if (t === 'flower' || (t === 'grass' && h % 4 === 0)) {
          const pet = h % 5 === 0 ? '#fde047' : h % 5 === 1 ? '#fb7185' : h % 5 === 2 ? '#e0f2fe' : h % 5 === 3 ? '#c084fc' : '#fb923c';
          const fx = gx + 6 + (h % 16);
          const fy = gy + 7 + ((h * 7) % 16);
          px(ctx, fx + 1, fy + 2, 1, 3, '#14532d', S);
          px(ctx, fx + 1, fy - 1, 1, 1, pet, S);
          px(ctx, fx, fy, 3, 1, pet, S);
          px(ctx, fx + 1, fy + 1, 1, 1, pet, S);
          px(ctx, fx + 1, fy, 1, 1, '#fef9c3', S);
        }
      } else if (t === 'mushroom_floor') {
        if (h % 3 === 0) {
          const mx = gx + 5 + (h % 18);
          const my = gy + 7 + ((h * 5) % 18);
          px(ctx, mx, my + 1, 2, 2, '#0f766e', S);
          px(ctx, mx, my, 3, 1, h % 2 === 0 ? '#5eead4' : '#c084fc', S);
        }
      } else if (t === 'canyon') {
        if (h % 4 === 0) {
          const cx0 = gx + 5 + (h % 18);
          const cy0 = gy + 6 + ((h * 5) % 18);
          px(ctx, cx0, cy0 + 1, 5, 2, '#7c2d12', S);
          px(ctx, cx0 + 1, cy0, 3, 1, '#f59e0b', S);
        }
      } else if (t === 'lavender') {
        if (h % 2 === 0) {
          const lx0 = gx + 5 + (h % 18);
          const ly0 = gy + 6 + ((h * 7) % 16);
          px(ctx, lx0 + 1, ly0 + 2, 1, 3, '#3f6212', S);
          px(ctx, lx0, ly0, 3, 2, h % 4 === 0 ? '#e879f9' : '#c084fc', S);
          px(ctx, lx0 + 1, ly0 - 1, 1, 1, '#f5d0fe', S);
        }
      } else if (t === 'dark_grass') {
        if (h % 2 === 0) {
          const bx = gx + (h % 20) + 4;
          const by = gy + ((h * 5) % 20) + 6;
          px(ctx, bx, by + 1, 4, 1, '#090514', S);
          px(ctx, bx + 1, by - 1, 1, 2, '#9333ea', S);
          px(ctx, bx + 2, by - 2, 1, 1, '#e879f9', S);
          px(ctx, bx + 3, by, 1, 1, '#38bdf8', S);
        }
      } else if (t === 'path') {
        if (h % 2 === 0) {
          const px0 = gx + (h % 20) + 4;
          const py0 = gy + ((h * 7) % 20) + 5;
          px(ctx, px0, py0 + 1, 4, 2, '#7c532c', S);
          px(ctx, px0, py0, 4, 2, '#b8834d', S);
          px(ctx, px0 + 1, py0, 2, 1, '#f3cfa4', S);
        }
      } else if (t === 'cobble') {
        if (h % 5 === 0) {
          const mx = gx + 3 + (h % 22);
          const my = gy + 4 + ((h * 3) % 22);
          px(ctx, mx, my, 3, 2, '#15803d', S);
          px(ctx, mx + 1, my, 2, 1, '#4ade80', S);
        }
      } else if (t === 'farmland') {
        if ((tx + ty) % 2 === 0) {
          for (const cx of [5, 19]) {
            for (const cy of [5, 19]) {
              px(ctx, gx + cx, gy + cy + 1, 7, 6, '#14532d', S);
              px(ctx, gx + cx + 1, gy + cy, 5, 5, '#16a34a', S);
              px(ctx, gx + cx + 2, gy + cy + 1, 3, 3, '#4ade80', S);
            }
          }
        } else {
          for (const cx of [5, 14, 23]) {
            px(ctx, gx + cx, gy + 3, 3, 8, '#ca8a04', S);
            px(ctx, gx + cx + 1, gy + 1, 2, 5, '#fde047', S);
            px(ctx, gx + cx, gy + 18, 3, 6, '#16a34a', S);
            px(ctx, gx + cx, gy + 23, 3, 4, '#f97316', S);
          }
        }
      } else if (t === 'water') {
        if (h % 6 === 0 && (tx < 34 || ty >= 377)) {
          const lx0 = gx + 9;
          const ly0 = gy + 12;
          px(ctx, lx0, ly0 + 1, 11, 7, '#064e3b', S);
          px(ctx, lx0 + 1, ly0, 9, 6, '#16a34a', S);
          px(ctx, lx0 + 2, ly0 + 1, 6, 4, '#4ade80', S);
          if (h % 12 === 0) {
            px(ctx, lx0 + 4, ly0 - 1, 4, 3, '#fb7185', S);
            px(ctx, lx0 + 5, ly0, 2, 1, '#fdf2f8', S);
          }
        } else if (tx >= 148 && h % 7 === 0) {
          px(ctx, gx + 8, gy + 14, 8, 2, '#7dd3fc', S);
          px(ctx, gx + 10, gy + 13, 5, 1, '#e0f2fe', S);
        }
      } else if (t === 'sand' || t === 'coral_sand') {
        if (h % 7 === 0) {
          const sx0 = gx + 7 + (h % 16);
          const sy0 = gy + 8 + ((h * 3) % 14);
          if (t === 'coral_sand' || tx >= 130) {
            if (h % 14 === 0) {
              px(ctx, sx0 + 1, sy0, 3, 2, '#fb7185', S);
              px(ctx, sx0, sy0 + 1, 5, 1, '#f43f5e', S);
              px(ctx, sx0 + 2, sy0 - 1, 1, 4, '#fda4af', S);
            } else {
              px(ctx, sx0, sy0 + 1, 4, 3, '#cbd5e1', S);
              px(ctx, sx0 + 1, sy0, 3, 3, '#f8fafc', S);
              px(ctx, sx0 + 2, sy0 + 1, 1, 1, '#2dd4bf', S);
            }
          } else {
            px(ctx, sx0, sy0 + 1, 4, 2, '#92400e', S);
            px(ctx, sx0, sy0, 4, 2, '#d97706', S);
            px(ctx, sx0 + 1, sy0, 2, 1, '#fde68a', S);
          }
        }
      } else if (t === 'snow' || t === 'ice') {
        if (h % 5 === 0) {
          const ix = gx + 6 + (h % 18);
          const iy = gy + 6 + ((h * 5) % 18);
          px(ctx, ix + 1, iy, 1, 3, '#e0f2fe', S);
          px(ctx, ix, iy + 1, 3, 1, '#7dd3fc', S);
          px(ctx, ix + 1, iy + 1, 1, 1, '#ffffff', S);
        }
      } else if (t === 'volcanic') {
        if (h % 4 === 0) {
          const vx0 = gx + 5 + (h % 18);
          const vy0 = gy + 6 + ((h * 7) % 18);
          px(ctx, vx0, vy0 + 1, 5, 2, '#1c1917', S);
          px(ctx, vx0 + 1, vy0, 3, 2, '#44403c', S);
          px(ctx, vx0 + 2, vy0 + 1, 2, 1, h % 8 === 0 ? '#fb923c' : '#78716c', S);
        }
      } else if (t === 'ruin' && h % 3 === 0) {
        px(ctx, gx + 12, gy + 12, 8, 8, '#0284c7', S);
        px(ctx, gx + 14, gy + 14, 4, 4, '#7dd3fc', S);
        px(ctx, gx + 15, gy + 15, 2, 2, '#ffffff', S);
      } else if (t === 'void' && h % 2 === 0) {
        px(ctx, gx + 8, gy + 14, 6, 2, '#a855f7', S);
        px(ctx, gx + 14, gy + 16, 8, 2, '#e879f9', S);
        px(ctx, gx + 17, gy + 15, 2, 1, '#ffffff', S);
      }
    }
  }

  // 3. Valdora Ornate Concentric Plaza Ring (clipped neatly inside this chunk's local bounds)
  const drawPixelRing = (cxPx: number, cyPx: number, rPx: number, col: string, thickness = 3) => {
    const lx = cxPx - originPxX;
    const ly = cyPx - originPxY;
    if (lx + rPx < -8 || lx - rPx > cw + 8 || ly + rPx < -8 || ly - rPx > ch + 8) return;
    const steps = Math.max(180, Math.round(rPx * 3.2));
    for (let a = 0; a < steps; a++) {
      const ang = (a / steps) * Math.PI * 2;
      const rx = Math.round(lx + Math.cos(ang) * rPx);
      const ry = Math.round(ly + Math.sin(ang) * rPx);
      if (rx >= -4 && ry >= -4 && rx < cw + 4 && ry < ch + 4) {
        ctx.fillStyle = col;
        ctx.fillRect(rx, ry, thickness, thickness);
      }
    }
  };
  const fCx = 49 * TILE_SIZE + 16;
  const fCy = 31 * TILE_SIZE + 16;
  drawPixelRing(fCx, fCy, 114, '#3b475e', 3);
  drawPixelRing(fCx, fCy, 108, '#94a3b8', 2);
  drawPixelRing(fCx, fCy, 94, '#475569', 2);
  drawPixelRing(fCx, fCy, 101, '#64748b', 1);
  if (Math.abs(fCx - (originPxX + cw * 0.5)) < cw && Math.abs(fCy - (originPxY + ch * 0.5)) < ch) {
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      const fx = Math.round(fCx - originPxX + Math.cos(ang) * 101);
      const fy = Math.round(fCy - originPxY + Math.sin(ang) * 101);
      if (a % 2 === 0) {
        px(ctx, fx - 4, fy - 2, 8, 5, '#14532d', S);
        px(ctx, fx - 3, fy - 2, 6, 3, '#22c55e', S);
        px(ctx, fx - 1, fy - 2, 3, 2, a % 4 === 0 ? '#fb7185' : '#fde047', S);
      } else {
        px(ctx, fx - 2, fy - 2, 4, 4, '#475569', S);
        px(ctx, fx - 1, fy - 1, 2, 2, '#38bdf8', S);
      }
    }
  }
  drawPixelRing(78 * TILE_SIZE + 16, 31 * TILE_SIZE + 16, 56, '#38bdf8', 3);

  return canvas;
}

/**
 * Legacy full-world canvas helper capped cleanly below Chromium's 16,384px limit (renders at 0.5x scale).
 * Live gameplay uses `buildSingleWorldChunk` on a 12x12 chunk grid for full 32x32 resolution.
 */
export function buildPixelArtWorldCanvas(worldData: EldoriaWorldData): HTMLCanvasElement {
  const fullW = Math.floor((MAP_COLS * TILE_SIZE) / 2);
  const fullH = Math.floor((MAP_ROWS * TILE_SIZE) / 2);
  const { canvas, ctx } = makePixelCanvas(fullW, fullH);
  const tilesCols = Math.ceil(MAP_COLS / WORLD_CHUNK_GRID);
  const tilesRows = Math.ceil(MAP_ROWS / WORLD_CHUNK_GRID);
  for (let row = 0; row < WORLD_CHUNK_GRID; row++) {
    for (let col = 0; col < WORLD_CHUNK_GRID; col++) {
      const startTx = col * tilesCols;
      const startTy = row * tilesRows;
      const cCols = Math.min(tilesCols, MAP_COLS - startTx);
      const cRows = Math.min(tilesRows, MAP_ROWS - startTy);
      if (cCols <= 0 || cRows <= 0) continue;
      const chunkCanvas = renderWorldTileRect(worldData, startTx, startTy, cCols, cRows);
      ctx.drawImage(
        chunkCanvas,
        0,
        0,
        chunkCanvas.width,
        chunkCanvas.height,
        (startTx * TILE_SIZE) / 2,
        (startTy * TILE_SIZE) / 2,
        chunkCanvas.width / 2,
        chunkCanvas.height / 2
      );
    }
  }
  return canvas;
}

export interface WorldMapChunk {
  key: string;
  x: number;
  y: number;
  canvas: HTMLCanvasElement;
}

export const WORLD_CHUNK_GRID = 12;

export const GROUND_CHUNK_KEYS: string[] = Array.from(
  { length: WORLD_CHUNK_GRID * WORLD_CHUNK_GRID },
  (_, i) => `world_ground_${Math.floor(i / WORLD_CHUNK_GRID)}_${i % WORLD_CHUNK_GRID}`
);

export function getGroundChunkCoordsAtWorldPx(worldX: number, worldY: number): { row: number; col: number } {
  const chunkSpanW = Math.ceil(MAP_COLS / WORLD_CHUNK_GRID) * TILE_SIZE;
  const chunkSpanH = Math.ceil(MAP_ROWS / WORLD_CHUNK_GRID) * TILE_SIZE;
  return {
    col: Math.max(0, Math.min(WORLD_CHUNK_GRID - 1, Math.floor(worldX / chunkSpanW))),
    row: Math.max(0, Math.min(WORLD_CHUNK_GRID - 1, Math.floor(worldY / chunkSpanH))),
  };
}

export function buildSingleWorldChunk(
  worldData: EldoriaWorldData,
  row: number,
  col: number
): WorldMapChunk {
  const tilesCols = Math.ceil(MAP_COLS / WORLD_CHUNK_GRID);
  const tilesRows = Math.ceil(MAP_ROWS / WORLD_CHUNK_GRID);
  const startTx = col * tilesCols;
  const startTy = row * tilesRows;
  const cCols = Math.min(tilesCols, MAP_COLS - startTx);
  const cRows = Math.min(tilesRows, MAP_ROWS - startTy);
  return {
    key: `world_ground_${row}_${col}`,
    x: startTx * TILE_SIZE,
    y: startTy * TILE_SIZE,
    canvas: renderWorldTileRect(worldData, startTx, startTy, Math.max(1, cCols), Math.max(1, cRows)),
  };
}

/**
 * Generates all 12x12 WebGL-safe ground chunks (1920x1440 px each) across the 720x540 overworld.
 */
export function buildPixelArtWorldChunks(worldData: EldoriaWorldData): WorldMapChunk[] {
  const chunks: WorldMapChunk[] = [];
  for (let row = 0; row < WORLD_CHUNK_GRID; row++) {
    for (let col = 0; col < WORLD_CHUNK_GRID; col++) {
      chunks.push(buildSingleWorldChunk(worldData, row, col));
    }
  }
  return chunks;
}

export function generatePixelArtPropsAndCreatures(scene: Phaser.Scene): void {
  const S = 2;
  const ink = '#101522';

  // 1. Zelda-Style Lush Oak, Void Oak & Sakura Cherry Blossom Trees (True 1x1 pixels on 136x156!)
  const buildPixelTree = (
    key: string,
    cOut: string,
    cDark: string,
    cMid: string,
    cHi: string,
    cSpec: string,
    trunkDark = '#451a03',
    trunkMid = '#78350f',
    trunkHi = '#b45309',
    petalScatter?: string
  ) => {
    if (scene.textures.exists(key)) return;
    const { canvas, ctx } = makePixelCanvas(136, 156);
    // Dappled Zelda canopy shadow on ground
    pxCanopyCluster(
      ctx,
      70,
      134,
      44,
      13,
      'rgba(8,14,12,0.16)',
      'rgba(8,14,12,0.28)',
      'rgba(8,14,12,0.38)',
      'rgba(8,14,12,0.38)',
      'rgba(8,14,12,0.38)',
      1
    );
    if (petalScatter) {
      for (const [px0, py0] of [
        [40, 132], [44, 135], [54, 137], [82, 136], [94, 130], [63, 140], [77, 139],
      ]) {
        px(ctx, px0, py0, 2, 1, petalScatter, 1);
        px(ctx, px0 + 1, py0 + 1, 1, 1, '#ffffff', 1);
      }
    }
    // Gnarled roots & shaded furrowed trunk in true 1x1 pixels
    px(ctx, 57, 78, 22, 54, ink, 1);
    px(ctx, 59, 78, 18, 54, trunkMid, 1);
    px(ctx, 60, 79, 5, 48, trunkHi, 1);
    px(ctx, 70, 79, 7, 52, trunkDark, 1);
    // Flared gnarled tree roots + moss tufts
    px(ctx, 48, 124, 12, 8, ink, 1);
    px(ctx, 49, 125, 10, 6, trunkMid, 1);
    px(ctx, 50, 125, 5, 3, trunkHi, 1);
    px(ctx, 76, 124, 12, 8, ink, 1);
    px(ctx, 77, 125, 10, 6, trunkDark, 1);
    px(ctx, 64, 126, 6, 6, trunkDark, 1);
    // Vertical bark fissures, knot hole & base moss
    for (let by = 80; by < 126; by += 4) {
      px(ctx, 65 + (by % 3), by, 1, 3, trunkDark, 1);
      px(ctx, 72 - (by % 2), by + 1, 1, 3, ink, 1);
      px(ctx, 61, by, 1, 2, '#d97706', 1);
    }
    px(ctx, 65, 102, 4, 5, ink, 1);
    px(ctx, 66, 103, 2, 3, trunkDark, 1);
    px(ctx, 53, 127, 5, 3, '#15803d', 1);
    px(ctx, 54, 126, 3, 2, '#4ade80', 1);
    px(ctx, 77, 128, 4, 2, '#15803d', 1);

    // 10 overlapping 1x1 Zelda leaf canopy lobes (deep under-canopy shadows -> lush mid -> sunlit crown)
    pxCanopyCluster(ctx, 36, 76, 25, 19, cOut, cDark, cDark, cMid, cHi, 1);
    pxCanopyCluster(ctx, 100, 76, 25, 19, cOut, cDark, cDark, cMid, cHi, 1);
    pxCanopyCluster(ctx, 68, 82, 34, 20, cOut, cDark, cMid, cHi, cHi, 1);
    pxCanopyCluster(ctx, 38, 56, 26, 21, cOut, cDark, cMid, cHi, cSpec, 1);
    pxCanopyCluster(ctx, 98, 56, 26, 21, cOut, cDark, cMid, cHi, cSpec, 1);
    pxCanopyCluster(ctx, 50, 44, 26, 21, cOut, cDark, cMid, cHi, cSpec, 1);
    pxCanopyCluster(ctx, 86, 46, 25, 20, cOut, cDark, cMid, cHi, cSpec, 1);
    pxCanopyCluster(ctx, 68, 62, 30, 20, cOut, cDark, cMid, cHi, cSpec, 1);
    pxCanopyCluster(ctx, 68, 36, 29, 23, cOut, cDark, cMid, cHi, cSpec, 1);
    // Crisp sunlit 1px leaf clusters, hanging vine tips & blossoms on upper crown
    for (let lx = 24; lx < 112; lx += 4) {
      for (let ly = 18; ly < 84; ly += 4) {
        const lh = ((lx * 41 + ly * 59) >>> 0) % 13;
        const dx = (lx - 68) / 46;
        const dy = (ly - 54) / 36;
        if (dx * dx + dy * dy > 0.76) continue;
        if (lh === 0 || lh === 1) {
          px(ctx, lx, ly, 2, 1, cSpec, 1);
          px(ctx, lx + 1, ly + 1, 2, 1, cHi, 1);
        } else if (lh === 2) {
          px(ctx, lx, ly + 1, 2, 1, cDark, 1);
        } else if (lh === 4) {
          px(ctx, lx, ly, 1, 2, cHi, 1);
        } else if (petalScatter && lh === 3) {
          px(ctx, lx, ly, 2, 2, '#ffffff', 1);
        }
      }
    }
    scene.textures.addCanvas(key, canvas);
  };

  buildPixelTree('prop_tree', '#092212', '#14532d', '#16a34a', '#4ade80', '#bef264');
  buildPixelTree('prop_tree_void', '#140528', '#3b0764', '#7e22ce', '#c084fc', '#f3e8ff', '#1e1b4b', '#312e81', '#4338ca', '#e879f9');
  buildPixelTree(
    'prop_tree_sakura',
    '#4a0a2d',
    '#9d174d',
    '#ec4899',
    '#f472b6',
    '#fbcfe8',
    '#3b1810',
    '#5c2b1a',
    '#854229',
    '#f9a8d4'
  );

  // 2. Layered Evergreen Alpine Pine (`prop_pine` in 1x1 pixels)
  if (!scene.textures.exists('prop_pine')) {
    const { canvas, ctx } = makePixelCanvas(108, 148);
    pxCanopyCluster(ctx, 54, 132, 32, 10, 'rgba(8,14,12,0.18)', 'rgba(8,14,12,0.30)', 'rgba(8,14,12,0.38)', 'rgba(8,14,12,0.38)', 'rgba(8,14,12,0.38)', 1);
    px(ctx, 46, 104, 16, 28, ink, 1);
    px(ctx, 48, 104, 12, 27, '#78350f', 1);
    px(ctx, 49, 105, 4, 25, '#b45309', 1);
    px(ctx, 56, 105, 4, 25, '#451a03', 1);
    const tiers = [
      { y: 84, w: 42, h: 28 },
      { y: 58, w: 35, h: 26 },
      { y: 34, w: 27, h: 26 },
      { y: 12, w: 18, h: 24 },
    ];
    for (const tr of tiers) {
      for (let row = 0; row < tr.h; row++) {
        const half = Math.max(2, Math.round((tr.w * (row + 3)) / (tr.h + 3)));
        const jag = row === tr.h - 1 ? 1 : 0;
        px(ctx, 54 - half - 1, tr.y + row, half * 2 + 2, 1, '#082011', 1);
        px(ctx, 54 - half, tr.y + row, half * 2, 1, row > tr.h - 5 ? '#14532d' : '#15803d', 1);
        px(ctx, 54 - half + 1, tr.y + row, Math.max(2, half - 1), 1, row < 10 ? '#4ade80' : '#22c55e', 1);
        if (jag) {
          for (let jx = 54 - half; jx < 54 + half; jx += 4) {
            px(ctx, jx, tr.y + row + 1, 2, 2, '#082011', 1);
          }
        }
      }
    }
    scene.textures.addCanvas('prop_pine', canvas);
  }

  // 3. Lush Flowering Bush (`prop_bush`) & Stepped Zelda Boulder (`prop_rock`) in 1x1 pixels
  if (!scene.textures.exists('prop_bush')) {
    const { canvas, ctx } = makePixelCanvas(60, 52);
    pxCanopyCluster(ctx, 30, 44, 22, 6, 'rgba(8,14,12,0.18)', 'rgba(8,14,12,0.32)', 'rgba(8,14,12,0.38)', 'rgba(8,14,12,0.38)', 'rgba(8,14,12,0.38)', 1);
    pxCanopyCluster(ctx, 21, 30, 15, 13, '#0a2414', '#14532d', '#16a34a', '#4ade80', '#bef264', 1);
    pxCanopyCluster(ctx, 39, 30, 15, 13, '#0a2414', '#14532d', '#16a34a', '#4ade80', '#bef264', 1);
    pxCanopyCluster(ctx, 30, 22, 17, 14, '#0a2414', '#14532d', '#22c55e', '#4ade80', '#bef264', 1);
    for (const [fx, fy, fc] of [[18, 24, '#fb7185'], [37, 19, '#fde047'], [30, 31, '#f472b6'], [24, 15, '#ffffff']] as Array<[number, number, string]>) {
      px(ctx, fx - 1, fy, 3, 1, fc, 1);
      px(ctx, fx, fy - 1, 1, 3, fc, 1);
      px(ctx, fx, fy, 1, 1, '#fef9c3', 1);
    }
    scene.textures.addCanvas('prop_bush', canvas);
  }

  if (!scene.textures.exists('prop_rock')) {
    const { canvas, ctx } = makePixelCanvas(64, 56);
    pxCanopyCluster(ctx, 32, 46, 24, 6, 'rgba(8,14,12,0.18)', 'rgba(8,14,12,0.32)', 'rgba(8,14,12,0.38)', 'rgba(8,14,12,0.38)', 'rgba(8,14,12,0.38)', 1);
    pxCanopyCluster(ctx, 32, 30, 21, 16, '#1e293b', '#334155', '#64748b', '#cbd5e1', '#f1f5f9', 1);
    pxCanopyCluster(ctx, 25, 25, 11, 8, '#334155', '#475569', '#94a3b8', '#e2e8f0', '#ffffff', 1);
    // Cracks & mossy patch
    px(ctx, 34, 24, 1, 9, '#1e293b', 1);
    px(ctx, 35, 32, 4, 2, '#1e293b', 1);
    px(ctx, 19, 36, 11, 5, '#15803d', 1);
    px(ctx, 21, 35, 7, 3, '#4ade80', 1);
    scene.textures.addCanvas('prop_rock', canvas);
  }

  // 4. Bridge Ornate Stone Pier with Lantern & Valdora Crimson Banner (`prop_bridge_pier` in 1x1 pixels)
  if (!scene.textures.exists('prop_bridge_pier')) {
    const { canvas, ctx } = makePixelCanvas(60, 108);
    px(ctx, 18, 96, 24, 7, 'rgba(8,12,20,0.45)', 1);
    px(ctx, 17, 79, 26, 19, ink, 1);
    px(ctx, 18, 80, 24, 17, '#475569', 1);
    px(ctx, 19, 78, 22, 4, '#94a3b8', 1);
    px(ctx, 21, 44, 18, 36, ink, 1);
    px(ctx, 22, 44, 16, 35, '#64748b', 1);
    px(ctx, 23, 44, 6, 35, '#94a3b8', 1);
    for (let cy0 = 52; cy0 < 78; cy0 += 9) {
      px(ctx, 22, cy0, 16, 1, '#334155', 1);
    }
    px(ctx, 19, 39, 22, 6, ink, 1);
    px(ctx, 20, 40, 20, 4, '#cbd5e1', 1);
    // Banner crossbar & detailed crimson heraldry
    px(ctx, 36, 46, 16, 3, '#78350f', 1);
    px(ctx, 38, 49, 12, 30, '#7f1d1d', 1);
    px(ctx, 39, 49, 10, 26, '#dc2626', 1);
    px(ctx, 43, 55, 3, 10, '#facc15', 1);
    px(ctx, 41, 58, 7, 3, '#facc15', 1);
    px(ctx, 38, 79, 4, 4, '#991b1b', 1);
    px(ctx, 46, 79, 4, 4, '#991b1b', 1);
    // Warm wrought-iron lantern top
    px(ctx, 23, 20, 14, 19, '#1e293b', 1);
    px(ctx, 25, 22, 10, 15, '#fbbf24', 1);
    px(ctx, 27, 24, 6, 9, '#fef08a', 1);
    px(ctx, 28, 25, 2, 4, '#ffffff', 1);
    px(ctx, 21, 16, 18, 4, '#334155', 1);
    px(ctx, 27, 12, 6, 4, '#94a3b8', 1);
    scene.textures.addCanvas('prop_bridge_pier', canvas);
  }

  // 5. Zelda-Style Detailed Half-Timbered Houses & Tavern (`prop_house`, `prop_tavern`, `prop_house_red` in true 1x1 pixels!)
  const buildPixelHouse = (
    key: string,
    roofLight: string,
    roofMid: string,
    roofDark: string,
    wide: boolean
  ) => {
    if (scene.textures.exists(key)) return;
    const W = wide ? 264 : 200;
    const H = wide ? 208 : 176;
    const { canvas, ctx } = makePixelCanvas(W, H);

    // Ambient ground drop shadow (Zelda southeast shadow)
    px(ctx, 14, H - 14, W - 26, 12, 'rgba(8,12,20,0.44)', 1);
    const wx = 20;
    const wy = 88;
    const ww = W - 40;
    const wh = H - 100;

    // Warm cream plaster walls + deep roof-eave shadow gradient + right-side ambient wall shading
    px(ctx, wx, wy, ww, wh, '#efe5cf', 1);
    px(ctx, wx, wy, ww, 7, '#a89677', 1);
    px(ctx, wx, wy + 7, ww, 4, '#cbb99a', 1);
    px(ctx, wx + ww - 26, wy, 26, wh, '#d8c9ac', 1);
    px(ctx, wx + ww - 8, wy, 8, wh, '#bfa986', 1);
    // Fine plaster grain & subtle stucco shading
    for (let px0 = wx + 8; px0 < wx + ww - 8; px0 += 6) {
      for (let py0 = wy + 12; py0 < wy + wh - 18; py0 += 5) {
        const h = ((px0 * 19 + py0 * 31) >>> 0) % 7;
        if (h === 0) px(ctx, px0, py0, 2, 1, '#cbb99a', 1);
        else if (h === 1) px(ctx, px0 + 1, py0, 1, 1, '#faf3e4', 1);
      }
    }
    // Stepped bevelled stone foundation plinth with individual stone blocks & moss
    px(ctx, wx, wy + wh - 18, ww, 18, '#475569', 1);
    px(ctx, wx, wy + wh - 18, ww, 3, '#94a3b8', 1);
    for (let sx = wx + 4; sx < wx + ww - 6; sx += 14) {
      px(ctx, sx, wy + wh - 15, 12, 6, '#64748b', 1);
      px(ctx, sx, wy + wh - 15, 11, 2, '#cbd5e1', 1);
      px(ctx, sx + 4, wy + wh - 8, 10, 6, '#64748b', 1);
      px(ctx, sx + 4, wy + wh - 8, 9, 2, '#94a3b8', 1);
      if ((sx % 28) === 4) {
        px(ctx, sx + 2, wy + wh - 4, 4, 2, '#15803d', 1);
        px(ctx, sx + 3, wy + wh - 5, 2, 1, '#4ade80', 1);
      }
    }

    // Half-timber oak beams with wood grain, bevel highlights & iron corner nails
    px(ctx, wx, wy, 7, wh, '#78350f', 1);
    px(ctx, wx + 1, wy, 2, wh, '#92400e', 1);
    px(ctx, wx + ww - 7, wy, 7, wh, '#5c280a', 1);
    px(ctx, wx, wy + 25, ww, 5, '#78350f', 1);
    px(ctx, wx, wy + 25, ww, 1, '#b45309', 1);
    px(ctx, wx + 24, wy, 4, 25, '#78350f', 1);
    px(ctx, wx + ww - 28, wy, 4, 25, '#78350f', 1);
    for (let b = 0; b < 18; b++) {
      px(ctx, wx + 7 + b, wy + 7 + b, 3, 2, '#78350f', 1);
      px(ctx, wx + 7 + b, wy + 7 + b, 1, 1, '#b45309', 1);
      px(ctx, wx + ww - 10 - b, wy + 7 + b, 3, 2, '#78350f', 1);
    }
    // Climbing blooming ivy on left wall corner
    for (let iv = 0; iv < 18; iv++) {
      const ivx = wx + 5 + ((iv * 3) % 7);
      const ivyY = wy + 30 + iv * 3;
      px(ctx, ivx, ivyY, 3, 3, '#14532d', 1);
      px(ctx, ivx + 1, ivyY, 2, 2, '#22c55e', 1);
      if (iv % 4 === 1) px(ctx, ivx + 2, ivyY + 1, 1, 1, '#fb7185', 1);
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(wx, wy, ww, wh);

    // Arched planked oak door + iron strap hinges + warm threshold steps + sconce lantern
    const doorX = Math.floor(W / 2) - 12;
    px(ctx, doorX - 5, wy + wh - 4, 34, 6, '#94a3b8', 1);
    px(ctx, doorX - 4, wy + wh - 5, 32, 2, '#e2e8f0', 1);
    px(ctx, doorX, wy + wh - 42, 24, 42, '#451a03', 1);
    px(ctx, doorX + 3, wy + wh - 39, 18, 39, '#92400e', 1);
    for (let dx = doorX + 6; dx < doorX + 20; dx += 4) {
      px(ctx, dx, wy + wh - 39, 1, 39, '#5c280a', 1);
    }
    px(ctx, doorX + 4, wy + wh - 31, 9, 2, '#334155', 1); // iron hinge 1
    px(ctx, doorX + 4, wy + wh - 15, 9, 2, '#334155', 1); // iron hinge 2
    px(ctx, doorX + 16, wy + wh - 20, 3, 4, '#facc15', 1); // brass handle
    // Door sconce lantern
    px(ctx, doorX - 11, wy + wh - 29, 9, 11, 'rgba(251,191,36,0.28)', 1);
    px(ctx, doorX - 9, wy + wh - 27, 5, 7, '#fbbf24', 1);
    px(ctx, doorX - 8, wy + wh - 26, 3, 4, '#fef08a', 1);

    // Shuttered lattice windows with flowerboxes
    const winPositions = wide ? [36, 66, W - 88, W - 58] : [36, W - 58];
    for (const wpx of winPositions) {
      // Wooden side shutters
      px(ctx, wpx - 4, wy + 32, 4, 22, '#5c280a', 1);
      px(ctx, wpx + 20, wy + 32, 4, 22, '#5c280a', 1);
      px(ctx, wpx, wy + 32, 20, 22, '#451a03', 1);
      px(ctx, wpx + 2, wy + 34, 16, 18, '#f59e0b', 1);
      px(ctx, wpx + 3, wy + 35, 14, 14, '#fde047', 1);
      px(ctx, wpx + 4, wy + 36, 4, 5, '#ffffff', 1);
      px(ctx, wpx + 9, wy + 34, 2, 18, '#5c280a', 1);
      px(ctx, wpx + 2, wy + 42, 16, 2, '#5c280a', 1);
      // Lush flowerbox
      px(ctx, wpx - 2, wy + 54, 24, 6, '#78350f', 1);
      px(ctx, wpx, wy + 51, 20, 4, '#15803d', 1);
      px(ctx, wpx + 2, wy + 51, 4, 3, '#22c55e', 1);
      px(ctx, wpx + 7, wy + 50, 4, 3, '#fb7185', 1);
      px(ctx, wpx + 14, wy + 50, 4, 3, '#fde047', 1);
    }

    // Iron-banded oak barrel & crate at left corner
    px(ctx, wx + 8, wy + wh - 17, 12, 16, '#78350f', 1);
    px(ctx, wx + 10, wy + wh - 16, 8, 14, '#b45309', 1);
    px(ctx, wx + 8, wy + wh - 13, 12, 2, '#334155', 1);
    px(ctx, wx + 8, wy + wh - 7, 12, 2, '#334155', 1);

    // Brick Chimney with mortar joints
    px(ctx, W - 56, 8, 18, 38, '#475569', 1);
    px(ctx, W - 54, 12, 14, 30, '#64748b', 1);
    for (let cy0 = 14; cy0 < 40; cy0 += 5) {
      px(ctx, W - 54, cy0, 14, 1, '#334155', 1);
      px(ctx, W - 52 + (cy0 % 2) * 4, cy0 + 1, 5, 3, '#94a3b8', 1);
    }
    px(ctx, W - 58, 6, 22, 5, '#cbd5e1', 1);

    // Pitched roof with fine 1x1 scalloped shingles, ridge tiles & shadow courses!
    for (let r = 0; r < 64; r++) {
      const inset = Math.max(0, 52 - r);
      const rx = 8 + Math.floor(inset * 0.55);
      const rw = W - 16 - inset;
      const baseCol = r < 18 ? roofLight : roofMid;
      px(ctx, rx, 28 + r, rw, 1, baseCol, 1);
      const courseRow = r % 8;
      if (courseRow === 7) {
        px(ctx, rx, 28 + r, rw, 1, roofDark, 1);
      } else if (courseRow === 0) {
        for (let sx = rx + ((r >> 3) % 2) * 5; sx < rx + rw - 4; sx += 9) {
          px(ctx, sx + 1, 28 + r, 5, 1, '#ffffff', 1);
        }
      } else {
        for (let sx = rx + ((r >> 3) % 2) * 5; sx < rx + rw - 3; sx += 9) {
          px(ctx, sx, 28 + r, 1, 1, roofDark, 1);
        }
      }
      px(ctx, rx, 28 + r, 3, 1, ink, 1);
      px(ctx, rx + rw - 3, 28 + r, 3, 1, ink, 1);
    }
    px(ctx, 32, 26, W - 64, 4, ink, 1);
    px(ctx, 35, 28, W - 70, 3, roofLight, 1);
    px(ctx, 35, 28, W - 70, 1, '#ffffff', 1);

    if (wide) {
      // Tavern striped entrance awning + hanging sign + gable dormer
      px(ctx, doorX - 10, wy + 10, 44, 12, '#dc2626', 1);
      for (let ax = doorX - 6; ax < doorX + 30; ax += 8) {
        px(ctx, ax, wy + 10, 4, 12, '#f8fafc', 1);
      }
      px(ctx, doorX - 10, wy + 22, 44, 2, '#7f1d1d', 1);
      px(ctx, Math.floor(W / 2) - 14, 38, 28, 26, '#78350f', 1);
      px(ctx, Math.floor(W / 2) - 10, 42, 20, 18, '#fbbf24', 1);
      px(ctx, Math.floor(W / 2) - 8, 44, 12, 10, '#fef08a', 1);
      px(ctx, Math.floor(W / 2) - 1, 42, 2, 18, '#78350f', 1);
      px(ctx, Math.floor(W / 2) - 10, 50, 20, 2, '#78350f', 1);
    }

    scene.textures.addCanvas(key, canvas);
  };
  buildPixelHouse('prop_house', '#60a5fa', '#2563eb', '#1e3a8a', false);
  buildPixelHouse('prop_tavern', '#60a5fa', '#1d4ed8', '#172554', true);
  buildPixelHouse('prop_house_red', '#f87171', '#dc2626', '#7f1d1d', false);

  // 6. Sculpted Winged Angel Crystal Fountain Statue (`prop_fountain` — 168x168 in 1x1 pixels)
  if (!scene.textures.exists('prop_fountain')) {
    const { canvas, ctx } = makePixelCanvas(168, 168);
    pxCanopyCluster(ctx, 84, 124, 68, 32, 'rgba(8,12,20,0.18)', 'rgba(8,12,20,0.32)', 'rgba(8,12,20,0.4)', 'rgba(8,12,20,0.4)', 'rgba(8,12,20,0.4)', 1);
    pxCanopyCluster(ctx, 84, 116, 64, 34, ink, '#475569', '#94a3b8', '#cbd5e1', '#f1f5f9', 1);
    pxCanopyCluster(ctx, 84, 112, 52, 26, '#0369a1', '#0284c7', '#0ea5e9', '#38bdf8', '#e0f2fe', 1);
    for (const [fx, fy, fc] of [
      [30, 126, '#fb7185'], [38, 132, '#fde047'], [130, 126, '#f472b6'],
      [122, 132, '#38bdf8'], [66, 140, '#fb7185'], [96, 140, '#fde047'],
    ] as Array<[number, number, string]>) {
      px(ctx, fx - 2, fy - 2, 8, 6, '#15803d', 1);
      px(ctx, fx, fy - 2, 4, 4, fc, 1);
      px(ctx, fx + 1, fy - 1, 2, 2, '#ffffff', 1);
    }
    px(ctx, 64, 110, 40, 8, '#ffffff', 1);
    px(ctx, 70, 86, 28, 28, '#38bdf8', 1);
    px(ctx, 76, 88, 16, 24, '#bae6fd', 1);
    px(ctx, 72, 80, 24, 34, '#475569', 1);
    px(ctx, 74, 80, 10, 32, '#94a3b8', 1);
    px(ctx, 68, 76, 32, 8, '#cbd5e1', 1);
    px(ctx, 70, 76, 28, 2, '#f8fafc', 1);

    const wingRows: Array<[number, number, number]> = [
      [28, 30, 6], [32, 28, 12], [36, 26, 16], [40, 24, 20], [44, 20, 22],
      [48, 18, 20], [52, 16, 18], [56, 14, 14], [60, 12, 10], [64, 10, 6],
    ];
    for (const [ry, xOff, w] of wingRows) {
      px(ctx, 84 - xOff - w - 2, ry - 2, w + 4, 5, ink, 1);
      px(ctx, 84 - xOff - w, ry, w, 3, '#94a3b8', 1);
      px(ctx, 84 - xOff - w + 2, ry, Math.max(2, w - 4), 2, '#f1f5f9', 1);
      px(ctx, 84 + xOff - 2, ry - 2, w + 4, 5, ink, 1);
      px(ctx, 84 + xOff, ry, w, 3, '#94a3b8', 1);
      px(ctx, 84 + xOff + 2, ry, Math.max(2, w - 4), 2, '#e2e8f0', 1);
    }
    px(ctx, 72, 50, 24, 28, ink, 1);
    px(ctx, 74, 52, 20, 24, '#cbd5e1', 1);
    px(ctx, 76, 52, 8, 24, '#f8fafc', 1);
    px(ctx, 86, 54, 6, 22, '#94a3b8', 1);
    px(ctx, 70, 54, 6, 10, '#e2e8f0', 1);
    px(ctx, 92, 54, 6, 10, '#cbd5e1', 1);
    px(ctx, 76, 34, 16, 16, ink, 1);
    px(ctx, 78, 36, 12, 12, '#e2e8f0', 1);
    px(ctx, 78, 34, 12, 4, '#f8fafc', 1);
    px(ctx, 78, 28, 12, 2, '#7dd3fc', 1);
    px(ctx, 78, 12, 12, 16, ink, 1);
    px(ctx, 80, 10, 8, 18, '#0ea5e9', 1);
    px(ctx, 82, 8, 4, 20, '#bae6fd', 1);
    px(ctx, 82, 12, 4, 8, '#ffffff', 1);
    for (let rx = 44; rx < 126; rx += 9) {
      px(ctx, rx, 108 + (rx % 3) * 3, 4, 1, '#e0f2fe', 1);
      px(ctx, rx - 3, 122, 2, 1, '#4ade80', 1);
    }
    scene.textures.addCanvas('prop_fountain', canvas);
  }

  // 7. Market Stalls (`prop_stall_red`, `prop_stall_blue` in 1x1 pixels)
  const buildStall = (key: string, stripe1: string, stripe2: string) => {
    if (scene.textures.exists(key)) return;
    const { canvas, ctx } = makePixelCanvas(92, 82);
    px(ctx, 12, 68, 68, 9, 'rgba(8,12,20,0.38)', 1);
    px(ctx, 14, 34, 4, 36, '#78350f', 1);
    px(ctx, 74, 34, 4, 36, '#78350f', 1);
    px(ctx, 14, 48, 64, 22, '#78350f', 1);
    px(ctx, 16, 50, 60, 18, '#92400e', 1);
    px(ctx, 14, 46, 64, 4, '#d97706', 1);
    for (let gx0 = 20; gx0 < 74; gx0 += 7) {
      px(ctx, gx0, 50, 1, 16, '#5c280a', 1);
    }
    px(ctx, 22, 42, 10, 6, '#ef4444', 1);
    px(ctx, 24, 42, 3, 2, '#fca5a5', 1);
    px(ctx, 38, 40, 8, 8, '#facc15', 1);
    px(ctx, 40, 40, 2, 3, '#fef9c3', 1);
    px(ctx, 54, 40, 10, 8, '#38bdf8', 1);
    px(ctx, 56, 40, 2, 3, '#e0f2fe', 1);
    px(ctx, 66, 42, 6, 6, '#a855f7', 1);
    for (let x = 8; x < 84; x += 8) {
      px(ctx, x, 16, 8, 22, ((x / 8) % 2 === 0) ? stripe1 : stripe2, 1);
      px(ctx, x, 38, 8, 4, ((x / 8) % 2 === 0) ? '#991b1b' : '#cbd5e1', 1);
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 16, 76, 22);
    scene.textures.addCanvas(key, canvas);
  };
  buildStall('prop_stall_red', '#dc2626', '#f8fafc');
  buildStall('prop_stall_blue', '#2563eb', '#f8fafc');

  // 7b. Zelda-Style Forge, Street Lantern, Signpost, Ancient Rune Pillar & Treasure Chests (True 1x1 pixels!)
  if (!scene.textures.exists('prop_forge')) {
    const { canvas, ctx } = makePixelCanvas(104, 80);
    px(ctx, 10, 62, 84, 10, 'rgba(10,14,22,0.44)', 1);
    // Stone furnace chimney with individual brick courses
    px(ctx, 10, 12, 44, 52, ink, 1);
    px(ctx, 12, 14, 40, 48, '#475569', 1);
    px(ctx, 52, 8, 9, 54, '#334155', 1);
    for (let fy = 16; fy < 60; fy += 6) {
      px(ctx, 12, fy, 40, 1, '#1e293b', 1);
      for (let fx = 14 + (fy % 12 === 4 ? 6 : 0); fx < 48; fx += 12) {
        px(ctx, fx, fy + 1, 9, 4, '#64748b', 1);
        px(ctx, fx, fy + 1, 8, 1, '#94a3b8', 1);
      }
    }
    // Blazing hearth arch
    px(ctx, 18, 29, 28, 26, '#1c1917', 1);
    px(ctx, 20, 32, 24, 22, '#ea580c', 1);
    px(ctx, 23, 36, 18, 17, '#f97316', 1);
    px(ctx, 26, 40, 12, 13, '#facc15', 1);
    px(ctx, 29, 44, 6, 8, '#fef9c3', 1);
    // Shaded iron anvil + quench barrel
    px(ctx, 64, 42, 32, 10, '#1e293b', 1);
    px(ctx, 66, 43, 28, 4, '#94a3b8', 1);
    px(ctx, 68, 43, 24, 1, '#e2e8f0', 1);
    px(ctx, 72, 52, 14, 13, '#334155', 1);
    px(ctx, 74, 52, 5, 13, '#475569', 1);
    scene.textures.addCanvas('prop_forge', canvas);
  }

  if (!scene.textures.exists('prop_lantern')) {
    const { canvas, ctx } = makePixelCanvas(48, 84);
    px(ctx, 13, 71, 22, 7, 'rgba(10,14,22,0.42)', 1);
    px(ctx, 17, 62, 14, 12, ink, 1);
    px(ctx, 18, 63, 12, 10, '#64748b', 1);
    px(ctx, 19, 63, 5, 8, '#94a3b8', 1);
    px(ctx, 21, 28, 6, 35, ink, 1);
    px(ctx, 22, 29, 4, 33, '#334155', 1);
    px(ctx, 22, 29, 2, 33, '#64748b', 1);
    px(ctx, 15, 16, 18, 15, ink, 1);
    px(ctx, 17, 18, 14, 11, '#f59e0b', 1);
    px(ctx, 18, 19, 12, 9, '#fef08a', 1);
    px(ctx, 21, 20, 4, 5, '#ffffff', 1);
    px(ctx, 12, 13, 24, 4, ink, 1);
    px(ctx, 14, 11, 20, 4, '#475569', 1);
    px(ctx, 20, 8, 8, 3, '#94a3b8', 1);
    scene.textures.addCanvas('prop_lantern', canvas);
  }

  if (!scene.textures.exists('prop_signpost')) {
    const { canvas, ctx } = makePixelCanvas(56, 72);
    px(ctx, 16, 59, 24, 7, 'rgba(10,14,22,0.38)', 1);
    px(ctx, 24, 20, 8, 42, '#291a0a', 1);
    px(ctx, 25, 21, 6, 40, '#78350f', 1);
    px(ctx, 26, 21, 2, 40, '#92400e', 1);
    // Arrow sign 1
    px(ctx, 10, 18, 34, 12, '#291a0a', 1);
    px(ctx, 11, 19, 32, 10, '#b45309', 1);
    px(ctx, 12, 19, 28, 2, '#f59e0b', 1);
    px(ctx, 15, 23, 18, 2, '#451a03', 1);
    // Arrow sign 2
    px(ctx, 12, 33, 34, 11, '#291a0a', 1);
    px(ctx, 13, 34, 32, 9, '#92400e', 1);
    px(ctx, 17, 38, 20, 2, '#451a03', 1);
    // Base grass tuft
    px(ctx, 22, 58, 3, 4, '#15803d', 1);
    px(ctx, 31, 57, 3, 5, '#22c55e', 1);
    scene.textures.addCanvas('prop_signpost', canvas);
  }

  if (!scene.textures.exists('prop_pillar')) {
    const { canvas, ctx } = makePixelCanvas(68, 100);
    px(ctx, 14, 82, 40, 10, 'rgba(10,14,22,0.45)', 1);
    px(ctx, 13, 74, 42, 14, ink, 1);
    px(ctx, 15, 75, 38, 11, '#475569', 1);
    px(ctx, 19, 18, 30, 56, ink, 1);
    px(ctx, 21, 19, 26, 54, '#64748b', 1);
    px(ctx, 21, 19, 9, 54, '#94a3b8', 1);
    px(ctx, 25, 24, 2, 44, '#334155', 1);
    px(ctx, 41, 24, 2, 44, '#334155', 1);
    px(ctx, 13, 10, 42, 11, ink, 1);
    px(ctx, 15, 11, 38, 8, '#cbd5e1', 1);
    px(ctx, 29, 34, 10, 22, '#0284c7', 1);
    px(ctx, 31, 36, 6, 18, '#38bdf8', 1);
    px(ctx, 33, 38, 2, 14, '#e0f2fe', 1);
    px(ctx, 18, 66, 9, 5, '#15803d', 1);
    px(ctx, 20, 65, 5, 3, '#4ade80', 1);
    scene.textures.addCanvas('prop_pillar', canvas);
  }

  const buildZeldaChest = (key: string, open: boolean) => {
    if (scene.textures.exists(key)) return;
    const { canvas, ctx } = makePixelCanvas(56, 48);
    px(ctx, 10, 36, 36, 7, 'rgba(10,14,22,0.4)', 1);
    px(ctx, 10, 17, 36, 24, '#291a0a', 1);
    px(ctx, 12, 19, 32, 20, '#92400e', 1);
    for (let cx0 = 16; cx0 < 42; cx0 += 5) px(ctx, cx0, 20, 1, 18, '#78350f', 1);
    // Gold/iron bands
    px(ctx, 10, 17, 36, 5, '#facc15', 1);
    px(ctx, 12, 18, 32, 2, '#fef08a', 1);
    px(ctx, 10, 36, 36, 3, '#b45309', 1);
    if (open) {
      px(ctx, 10, 8, 36, 11, '#291a0a', 1);
      px(ctx, 12, 10, 32, 8, '#451a03', 1);
      px(ctx, 16, 18, 24, 6, '#fde047', 1);
      px(ctx, 22, 19, 12, 3, '#ffffff', 1);
    } else {
      px(ctx, 24, 21, 8, 9, '#291a0a', 1);
      px(ctx, 25, 22, 6, 7, '#fde047', 1);
      px(ctx, 27, 24, 2, 3, '#1e293b', 1);
    }
    scene.textures.addCanvas(key, canvas);
  };
  buildZeldaChest('prop_chest_closed', false);
  buildZeldaChest('prop_chest_open', true);

  // 8. Rotating Windmill Base + Blades (`prop_windmill`, `prop_windmill_blades`)
  if (!scene.textures.exists('prop_windmill')) {
    const { canvas, ctx } = makePixelCanvas(120, 152);
    px(ctx, 14, 65, 34, 6, 'rgba(10,14,22,0.4)', S);
    for (let r = 0; r < 40; r++) {
      const half = 10 + Math.floor((r / 40) * 6);
      px(ctx, 30 - half, 26 + r, half * 2, 1, r % 6 === 0 ? '#92400e' : '#d6b68a', S);
      px(ctx, 30 - half, 26 + r, 2, 1, '#f3e5cc', S);
      px(ctx, 30 + half - 2, 26 + r, 2, 1, '#a67f52', S);
    }
    for (let r = 0; r < 15; r++) {
      const half = Math.max(1, Math.floor((r / 15) * 12));
      px(ctx, 30 - half, 12 + r, half * 2, 1, r % 3 === 0 ? '#b91c1c' : '#dc2626', S);
    }
    px(ctx, 26, 52, 8, 14, '#78350f', S);
    px(ctx, 27, 35, 6, 6, '#fbbf24', S);
    scene.textures.addCanvas('prop_windmill', canvas);
  }
  if (!scene.textures.exists('prop_windmill_blades')) {
    const { canvas, ctx } = makePixelCanvas(136, 136);
    px(ctx, 32, 4, 4, 60, '#78350f', S);
    px(ctx, 4, 32, 60, 4, '#78350f', S);
    px(ctx, 36, 6, 10, 20, '#fef3c7', S);
    px(ctx, 22, 42, 10, 20, '#fef3c7', S);
    px(ctx, 6, 22, 20, 10, '#fef3c7', S);
    px(ctx, 42, 36, 20, 10, '#fef3c7', S);
    px(ctx, 31, 31, 6, 6, '#b45309', S);
    scene.textures.addCanvas('prop_windmill_blades', canvas);
  }

  // 9. Stone Watchtower, SW Ruined Tower, Tent Camp, Cozy Fishing Cabin & Rowboat
  if (!scene.textures.exists('prop_watchtower')) {
    const { canvas, ctx } = makePixelCanvas(112, 152);
    px(ctx, 16, 19, 24, 50, '#64748b', S);
    px(ctx, 16, 19, 6, 50, '#94a3b8', S);
    px(ctx, 12, 15, 32, 8, '#475569', S);
    px(ctx, 12, 12, 5, 4, '#94a3b8', S);
    px(ctx, 22, 12, 5, 4, '#94a3b8', S);
    px(ctx, 32, 12, 5, 4, '#94a3b8', S);
    px(ctx, 27, 3, 2, 12, '#78350f', S);
    px(ctx, 29, 4, 9, 5, '#2563eb', S);
    px(ctx, 23, 50, 10, 19, '#451a03', S);
    scene.textures.addCanvas('prop_watchtower', canvas);
  }
  if (!scene.textures.exists('prop_fortress_wall_h')) {
    const { canvas, ctx } = makePixelCanvas(128, 84);
    px(ctx, 2, 16, 60, 26, '#334155', S);
    px(ctx, 2, 14, 60, 4, '#475569', S);
    px(ctx, 4, 8, 10, 7, '#475569', S);
    px(ctx, 20, 8, 10, 7, '#475569', S);
    px(ctx, 36, 8, 10, 7, '#475569', S);
    px(ctx, 50, 8, 10, 7, '#475569', S);
    px(ctx, 2, 38, 60, 4, '#1e293b', S);
    scene.textures.addCanvas('prop_fortress_wall_h', canvas);
  }
  if (!scene.textures.exists('prop_fortress_wall_v')) {
    const { canvas, ctx } = makePixelCanvas(68, 116);
    px(ctx, 10, 8, 14, 48, '#334155', S);
    px(ctx, 8, 4, 18, 6, '#475569', S);
    px(ctx, 8, 22, 18, 5, '#475569', S);
    px(ctx, 8, 40, 18, 5, '#475569', S);
    px(ctx, 10, 52, 14, 4, '#1e293b', S);
    scene.textures.addCanvas('prop_fortress_wall_v', canvas);
  }
  if (!scene.textures.exists('prop_fortress_tower')) {
    const { canvas, ctx } = makePixelCanvas(116, 160);
    px(ctx, 14, 22, 30, 56, '#334155', S);
    px(ctx, 14, 22, 8, 56, '#475569', S);
    px(ctx, 10, 18, 38, 8, '#1e293b', S);
    for (let cx = 11; cx <= 41; cx += 10) px(ctx, cx, 13, 6, 5, '#475569', S);
    for (let r = 0; r < 14; r++) px(ctx, 29 - r, 3 + r, r * 2, 1, r < 6 ? '#1e3a8a' : '#1e293b', S);
    px(ctx, 26, 36, 6, 18, '#7f1d1d', S);
    px(ctx, 28, 38, 2, 12, '#facc15', S);
    scene.textures.addCanvas('prop_fortress_tower', canvas);
  }
  if (!scene.textures.exists('prop_fortress_gate_h') || !scene.textures.exists('prop_fortress_gate_v')) {
    for (const key of ['prop_fortress_gate_h', 'prop_fortress_gate_v']) {
      if (scene.textures.exists(key)) continue;
      const { canvas, ctx } = makePixelCanvas(156, 148);
      px(ctx, 8, 16, 18, 56, '#334155', S);
      px(ctx, 52, 16, 18, 56, '#334155', S);
      px(ctx, 24, 16, 30, 18, '#1e293b', S);
      for (let cx = 10; cx <= 62; cx += 9) px(ctx, cx, 11, 5, 5, '#475569', S);
      px(ctx, 35, 19, 8, 11, '#7f1d1d', S);
      px(ctx, 38, 21, 2, 7, '#facc15', S);
      px(ctx, 27, 34, 24, 4, '#0f172a', S);
      scene.textures.addCanvas(key, canvas);
    }
  }
  if (!scene.textures.exists('prop_ruin_tower')) {
    const { canvas, ctx } = makePixelCanvas(120, 144);
    px(ctx, 15, 24, 28, 44, '#475569', S);
    px(ctx, 15, 24, 7, 44, '#64748b', S);
    px(ctx, 11, 20, 15, 6, '#334155', S);
    px(ctx, 30, 22, 16, 4, '#334155', S);
    px(ctx, 22, 47, 12, 21, '#1e293b', S);
    px(ctx, 17, 30, 7, 4, '#22c55e', S);
    px(ctx, 38, 17, 2, 17, '#78350f', S);
    px(ctx, 40, 18, 7, 11, '#dc2626', S);
    scene.textures.addCanvas('prop_ruin_tower', canvas);
  }
  if (!scene.textures.exists('prop_tent_camp')) {
    const { canvas, ctx } = makePixelCanvas(104, 82);
    for (let r = 0; r < 19; r++) {
      const half = Math.max(1, r);
      px(ctx, 30 - half, 13 + r, half * 2, 1, r < 7 ? '#ef4444' : '#b91c1c', S);
    }
    px(ctx, 27, 23, 6, 9, '#1e293b', S);
    px(ctx, 8, 28, 8, 4, '#78350f', S);
    px(ctx, 10, 23, 4, 6, '#f97316', S);
    px(ctx, 11, 24, 2, 4, '#fef08a', S);
    scene.textures.addCanvas('prop_tent_camp', canvas);
  }
  if (!scene.textures.exists('prop_fishing_cabin')) {
    const { canvas, ctx } = makePixelCanvas(128, 116);
    px(ctx, 10, 50, 44, 6, 'rgba(10,14,22,0.38)', S);
    px(ctx, 12, 26, 40, 25, '#92400e', S);
    for (let y = 28; y < 50; y += 3) {
      px(ctx, 12, y, 40, 1, '#78350f', S);
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = S;
    ctx.strokeRect(12 * S, 26 * S, 40 * S, 25 * S);
    px(ctx, 20, 34, 9, 17, '#451a03', S);
    px(ctx, 26, 42, 1, 2, '#facc15', S);
    px(ctx, 36, 33, 9, 9, '#451a03', S);
    px(ctx, 37, 34, 7, 7, '#fbbf24', S);
    px(ctx, 38, 35, 3, 3, '#fef08a', S);
    px(ctx, 15, 36, 3, 4, '#f59e0b', S);
    for (let r = 0; r < 18; r++) {
      const inset = Math.max(0, 14 - r);
      px(ctx, 8 + Math.floor(inset * 0.6), 10 + r, 48 - inset, 1, r % 3 === 0 ? '#451a03' : '#b45309', S);
    }
    px(ctx, 42, 4, 6, 12, '#64748b', S);
    px(ctx, 41, 3, 8, 2, '#94a3b8', S);
    scene.textures.addCanvas('prop_fishing_cabin', canvas);
  }
  if (!scene.textures.exists('prop_rowboat')) {
    const { canvas, ctx } = makePixelCanvas(68, 38);
    px(ctx, 6, 6, 22, 8, '#b45309', S);
    px(ctx, 4, 8, 26, 4, '#92400e', S);
    px(ctx, 8, 7, 18, 5, '#451a03', S);
    px(ctx, 15, 7, 3, 6, '#d97706', S);
    scene.textures.addCanvas('prop_rowboat', canvas);
  }

  // 10. Ruin Archway, Cave Entrance, Biome Crystals, Palms, Cacti, Portals, Fences
  if (!scene.textures.exists('prop_ruin_arch')) {
    const { canvas, ctx } = makePixelCanvas(120, 120);
    px(ctx, 13, 15, 10, 41, '#64748b', S);
    px(ctx, 37, 15, 10, 41, '#64748b', S);
    px(ctx, 11, 10, 38, 10, '#94a3b8', S);
    px(ctx, 15, 11, 9, 4, '#22c55e', S);
    pxCanopyCluster(ctx, 30, 35, 9, 14, '#0284c7', '#0ea5e9', '#38bdf8', '#bae6fd', '#ffffff', S);
    scene.textures.addCanvas('prop_ruin_arch', canvas);
  }
  if (!scene.textures.exists('prop_cave_mouth')) {
    const { canvas, ctx } = makePixelCanvas(136, 116);
    pxCanopyCluster(ctx, 34, 32, 28, 21, '#1e293b', '#334155', '#475569', '#64748b', '#94a3b8', S);
    px(ctx, 21, 24, 26, 29, '#090d16', S);
    px(ctx, 24, 19, 20, 7, '#090d16', S);
    px(ctx, 19, 21, 3, 32, '#78350f', S);
    px(ctx, 46, 21, 3, 32, '#78350f', S);
    px(ctx, 18, 18, 32, 4, '#92400e', S);
    px(ctx, 16, 30, 2, 4, '#f97316', S);
    px(ctx, 50, 30, 2, 4, '#f97316', S);
    px(ctx, 16, 29, 2, 2, '#fef08a', S);
    px(ctx, 50, 29, 2, 2, '#fef08a', S);
    px(ctx, 51, 42, 12, 8, '#475569', S);
    px(ctx, 52, 40, 10, 3, '#facc15', S);
    scene.textures.addCanvas('prop_cave_mouth', canvas);
  }

  if (!scene.textures.exists('prop_crystal_violet')) {
    const { canvas, ctx } = makePixelCanvas(68, 84);
    px(ctx, 8, 32, 18, 6, '#334155', S);
    px(ctx, 13, 11, 8, 23, '#9333ea', S);
    px(ctx, 15, 5, 4, 27, '#e879f9', S);
    px(ctx, 16, 8, 2, 14, '#fdf4ff', S);
    px(ctx, 9, 19, 4, 15, '#7e22ce', S);
    px(ctx, 21, 21, 4, 13, '#a855f7', S);
    scene.textures.addCanvas('prop_crystal_violet', canvas);
  }
  if (!scene.textures.exists('prop_frost_crystal')) {
    const { canvas, ctx } = makePixelCanvas(68, 84);
    px(ctx, 8, 32, 18, 6, '#475569', S);
    px(ctx, 13, 11, 8, 23, '#0ea5e9', S);
    px(ctx, 15, 5, 4, 27, '#bae6fd', S);
    px(ctx, 16, 8, 2, 14, '#ffffff', S);
    px(ctx, 9, 19, 4, 15, '#0284c7', S);
    px(ctx, 21, 21, 4, 13, '#38bdf8', S);
    scene.textures.addCanvas('prop_frost_crystal', canvas);
  }
  if (!scene.textures.exists('prop_obsidian_spire')) {
    const { canvas, ctx } = makePixelCanvas(68, 92);
    px(ctx, 7, 36, 20, 7, '#1c1917', S);
    px(ctx, 11, 12, 12, 26, '#292524', S);
    px(ctx, 14, 5, 6, 32, '#44403c', S);
    px(ctx, 15, 16, 4, 15, '#ef4444', S);
    px(ctx, 16, 18, 2, 10, '#fde047', S);
    scene.textures.addCanvas('prop_obsidian_spire', canvas);
  }
  if (!scene.textures.exists('prop_cactus')) {
    const { canvas, ctx } = makePixelCanvas(56, 72);
    px(ctx, 8, 30, 12, 4, 'rgba(10,14,22,0.34)', S);
    px(ctx, 12, 8, 5, 24, '#15803d', S);
    px(ctx, 13, 8, 2, 24, '#22c55e', S);
    px(ctx, 6, 14, 6, 4, '#16a34a', S);
    px(ctx, 6, 10, 3, 6, '#22c55e', S);
    px(ctx, 17, 16, 6, 4, '#15803d', S);
    px(ctx, 20, 11, 3, 7, '#22c55e', S);
    px(ctx, 13, 6, 3, 2, '#f43f5e', S);
    scene.textures.addCanvas('prop_cactus', canvas);
  }
  if (!scene.textures.exists('prop_palm')) {
    const { canvas, ctx } = makePixelCanvas(120, 148);
    pxCanopyCluster(ctx, 30, 66, 16, 5, 'rgba(10,14,22,0.22)', 'rgba(10,14,22,0.32)', 'rgba(10,14,22,0.36)', 'rgba(10,14,22,0.36)', 'rgba(10,14,22,0.36)', S);
    for (let y = 26; y < 65; y += 3) {
      const lean = Math.round((65 - y) * 0.14);
      px(ctx, 27 + lean, y, 5, 3, y % 6 === 0 ? '#78350f' : '#92400e', S);
      px(ctx, 28 + lean, y, 2, 2, '#b45309', S);
    }
    pxCanopyCluster(ctx, 20, 24, 13, 6, '#14532d', '#15803d', '#22c55e', '#4ade80', '#bef264', S);
    pxCanopyCluster(ctx, 44, 24, 13, 6, '#14532d', '#15803d', '#22c55e', '#4ade80', '#bef264', S);
    pxCanopyCluster(ctx, 32, 16, 14, 7, '#14532d', '#15803d', '#22c55e', '#4ade80', '#bef264', S);
    scene.textures.addCanvas('prop_palm', canvas);
  }
  if (!scene.textures.exists('prop_tent_desert')) {
    const { canvas, ctx } = makePixelCanvas(104, 82);
    for (let r = 0; r < 19; r++) {
      const half = Math.max(1, r);
      px(ctx, 30 - half, 13 + r, half * 2, 1, r < 8 ? '#fde047' : '#d97706', S);
    }
    px(ctx, 27, 23, 6, 9, '#1e293b', S);
    scene.textures.addCanvas('prop_tent_desert', canvas);
  }
  if (!scene.textures.exists('prop_portal_dungeon')) {
    const { canvas, ctx } = makePixelCanvas(120, 128);
    px(ctx, 11, 14, 10, 44, '#334155', S);
    px(ctx, 39, 14, 10, 44, '#334155', S);
    px(ctx, 9, 8, 42, 10, '#475569', S);
    px(ctx, 14, 10, 32, 4, '#f59e0b', S);
    pxCanopyCluster(ctx, 30, 36, 10, 16, '#4c1d95', '#7e22ce', '#a855f7', '#e879f9', '#ffffff', S);
    scene.textures.addCanvas('prop_portal_dungeon', canvas);
  }
  if (!scene.textures.exists('prop_mushroom')) {
    const { canvas, ctx } = makePixelCanvas(40, 40);
    px(ctx, 7, 12, 6, 5, '#fef3c7', S);
    px(ctx, 4, 6, 12, 7, '#ef4444', S);
    px(ctx, 6, 7, 2, 2, '#ffffff', S);
    px(ctx, 11, 9, 2, 2, '#ffffff', S);
    scene.textures.addCanvas('prop_mushroom', canvas);
  }
  if (!scene.textures.exists('prop_hay')) {
    const { canvas, ctx } = makePixelCanvas(48, 40);
    px(ctx, 4, 8, 16, 10, '#eab308', S);
    px(ctx, 5, 6, 14, 3, '#fef08a', S);
    px(ctx, 4, 12, 16, 1, '#a16207', S);
    scene.textures.addCanvas('prop_hay', canvas);
  }
  if (!scene.textures.exists('prop_fence_h')) {
    const { canvas, ctx } = makePixelCanvas(64, 32);
    px(ctx, 2, 3, 3, 12, '#78350f', S);
    px(ctx, 27, 3, 3, 12, '#78350f', S);
    px(ctx, 0, 5, 32, 3, '#b45309', S);
    px(ctx, 0, 10, 32, 2, '#92400e', S);
    scene.textures.addCanvas('prop_fence_h', canvas);
  }
  if (!scene.textures.exists('prop_fence_v')) {
    const { canvas, ctx } = makePixelCanvas(32, 64);
    px(ctx, 6, 2, 4, 28, '#92400e', S);
    px(ctx, 7, 2, 2, 28, '#b45309', S);
    scene.textures.addCanvas('prop_fence_v', canvas);
  }

  // Diverse Biome Props: Bamboo Stalks, Giant Bioluminescent Mushroom, Coral Reef, Eastern Pagoda & Amber Crystal
  if (!scene.textures.exists('prop_bamboo_stalk')) {
    const { canvas, ctx } = makePixelCanvas(84, 148);
    pxCanopyCluster(ctx, 21, 68, 13, 4, 'rgba(8,14,12,0.18)', 'rgba(8,14,12,0.3)', 'rgba(8,14,12,0.36)', 'rgba(8,14,12,0.36)', 'rgba(8,14,12,0.36)', S);
    for (const [bx, topY] of [[15, 6], [21, 3], [27, 9]] as Array<[number, number]>) {
      for (let y = topY; y < 68; y += 7) {
        px(ctx, bx, y, 3, 6, '#15803d', S);
        px(ctx, bx + 1, y, 1, 6, '#4ade80', S);
        px(ctx, bx, y + 6, 3, 1, '#052e16', S);
      }
      px(ctx, bx - 4, topY + 6, 4, 2, '#22c55e', S);
      px(ctx, bx + 3, topY + 10, 4, 2, '#86efac', S);
      px(ctx, bx - 3, topY + 16, 3, 2, '#16a34a', S);
    }
    scene.textures.addCanvas('prop_bamboo_stalk', canvas);
  }
  if (!scene.textures.exists('prop_giant_mushroom')) {
    const { canvas, ctx } = makePixelCanvas(96, 112);
    pxCanopyCluster(ctx, 24, 50, 15, 4, 'rgba(8,14,12,0.2)', 'rgba(8,14,12,0.32)', 'rgba(8,14,12,0.36)', 'rgba(8,14,12,0.36)', 'rgba(8,14,12,0.36)', S);
    px(ctx, 19, 24, 10, 26, '#e0f2fe', S);
    px(ctx, 21, 25, 4, 24, '#ffffff', S);
    pxCanopyCluster(ctx, 24, 20, 18, 10, '#0f172a', '#0f766e', '#14b8a6', '#5eead4', '#f0fdfa', S);
    px(ctx, 15, 16, 3, 3, '#e879f9', S);
    px(ctx, 29, 18, 3, 2, '#fde047', S);
    px(ctx, 22, 13, 4, 2, '#f0abfc', S);
    scene.textures.addCanvas('prop_giant_mushroom', canvas);
  }
  if (!scene.textures.exists('prop_coral_reef')) {
    const { canvas, ctx } = makePixelCanvas(72, 72);
    px(ctx, 11, 28, 14, 5, '#475569', S);
    px(ctx, 15, 10, 4, 19, '#e11d48', S);
    px(ctx, 10, 14, 5, 14, '#fb7185', S);
    px(ctx, 20, 13, 5, 16, '#14b8a6', S);
    px(ctx, 22, 11, 3, 4, '#5eead4', S);
    px(ctx, 16, 8, 3, 3, '#fda4af', S);
    scene.textures.addCanvas('prop_coral_reef', canvas);
  }
  if (!scene.textures.exists('prop_pagoda')) {
    const { canvas, ctx } = makePixelCanvas(216, 224);
    px(ctx, 14, 104, 80, 6, 'rgba(8,12,20,0.45)', S);
    px(ctx, 22, 92, 64, 14, '#64748b', S);
    // Ground floor crimson pillars & plaster
    px(ctx, 26, 62, 56, 30, '#f5ebd6', S);
    px(ctx, 26, 62, 6, 30, '#b91c1c', S);
    px(ctx, 76, 62, 6, 30, '#b91c1c', S);
    px(ctx, 47, 70, 14, 22, '#451a03', S);
    // Lower sweeping roof
    px(ctx, 12, 52, 84, 11, '#991b1b', S);
    px(ctx, 16, 50, 76, 4, '#dc2626', S);
    px(ctx, 12, 50, 6, 3, '#facc15', S);
    px(ctx, 90, 50, 6, 3, '#facc15', S);
    // Upper tier & spire
    px(ctx, 34, 30, 40, 21, '#f5ebd6', S);
    px(ctx, 34, 30, 5, 21, '#b91c1c', S);
    px(ctx, 69, 30, 5, 21, '#b91c1c', S);
    px(ctx, 22, 20, 64, 10, '#991b1b', S);
    px(ctx, 28, 17, 52, 5, '#dc2626', S);
    px(ctx, 51, 5, 6, 12, '#facc15', S);
    scene.textures.addCanvas('prop_pagoda', canvas);
  }
  if (!scene.textures.exists('prop_crystal_amber')) {
    const { canvas, ctx } = makePixelCanvas(68, 84);
    px(ctx, 8, 32, 18, 6, '#572814', S);
    px(ctx, 13, 11, 8, 23, '#d97706', S);
    px(ctx, 15, 5, 4, 27, '#fbbf24', S);
    px(ctx, 16, 8, 2, 14, '#fef9c3', S);
    px(ctx, 9, 19, 4, 15, '#b45309', S);
    px(ctx, 21, 21, 4, 13, '#f59e0b', S);
    scene.textures.addCanvas('prop_crystal_amber', canvas);
  }

  // 11. Animated Pixel-Art Sprites: Waterfall, Water Shimmer, Swaying Grass, Leaves, Animals, Villagers
  if (!scene.textures.exists('fx_waterfall')) {
    const fw = 128;
    const fh = 112;
    const { canvas, ctx } = makePixelCanvas(fw * 3, fh);
    for (let f = 0; f < 3; f++) {
      const ox = f * 64;
      px(ctx, ox + 10, 0, 44, 52, '#0284c7', S);
      for (let col = 12; col < 52; col += 5) {
        const dropOffset = (col + f * 7) % 14;
        px(ctx, ox + col, dropOffset, 2, 16, '#38bdf8', S);
        px(ctx, ox + col, (dropOffset + 22) % 42, 2, 12, '#e0f2fe', S);
      }
      pxCanopyCluster(ctx, ox + 32, 50, 24, 5, '#0ea5e9', '#38bdf8', '#bae6fd', '#ffffff', '#ffffff', S);
    }
    const tex = scene.textures.addCanvas('fx_waterfall', canvas);
    if (tex) [0, 1, 2].forEach((i) => tex.add(i, 0, i * fw, 0, fw, fh));
    scene.anims.create({
      key: 'waterfall_flow',
      frames: [
        { key: 'fx_waterfall', frame: 0 },
        { key: 'fx_waterfall', frame: 1 },
        { key: 'fx_waterfall', frame: 2 },
      ],
      frameRate: 8,
      repeat: -1,
    });
  }

  if (!scene.textures.exists('fx_water_ripple')) {
    const fw = 48;
    const fh = 24;
    const { canvas, ctx } = makePixelCanvas(fw * 3, fh);
    for (let f = 0; f < 3; f++) {
      const ox = f * 24;
      px(ctx, ox + 3 + f * 3, 5, 9, 1, '#bae6fd', S);
      px(ctx, ox + 8 - f * 2, 8, 7, 1, '#ffffff', S);
    }
    const tex = scene.textures.addCanvas('fx_water_ripple', canvas);
    if (tex) [0, 1, 2].forEach((i) => tex.add(i, 0, i * fw, 0, fw, fh));
    scene.anims.create({
      key: 'water_shimmer',
      frames: [
        { key: 'fx_water_ripple', frame: 0 },
        { key: 'fx_water_ripple', frame: 1 },
        { key: 'fx_water_ripple', frame: 2 },
      ],
      frameRate: 4,
      repeat: -1,
    });
  }

  if (!scene.textures.exists('fx_grass_sway')) {
    const fw = 28;
    const fh = 24;
    const { canvas, ctx } = makePixelCanvas(fw * 2, fh);
    for (let f = 0; f < 2; f++) {
      const ox = f * 14;
      const lean = f === 1 ? 1 : 0;
      px(ctx, ox + 4, 8, 6, 3, '#15803d', S);
      px(ctx, ox + 3 + lean, 5, 2, 4, '#4ade80', S);
      px(ctx, ox + 7 + lean, 4, 2, 5, '#86efac', S);
      px(ctx, ox + 10 + lean, 6, 2, 3, '#fde047', S);
    }
    const tex = scene.textures.addCanvas('fx_grass_sway', canvas);
    if (tex) [0, 1].forEach((i) => tex.add(i, 0, i * fw, 0, fw, fh));
    scene.anims.create({
      key: 'grass_sway',
      frames: [
        { key: 'fx_grass_sway', frame: 0 },
        { key: 'fx_grass_sway', frame: 1 },
      ],
      frameRate: 2.5,
      repeat: -1,
    });
  }

  if (!scene.textures.exists('fx_leaf_green')) {
    const { canvas, ctx } = makePixelCanvas(10, 10);
    px(ctx, 1, 2, 3, 2, '#4ade80', S);
    px(ctx, 2, 1, 2, 2, '#bef264', S);
    scene.textures.addCanvas('fx_leaf_green', canvas);
  }
  if (!scene.textures.exists('fx_leaf_purple')) {
    const { canvas, ctx } = makePixelCanvas(10, 10);
    px(ctx, 1, 2, 3, 2, '#c084fc', S);
    px(ctx, 2, 1, 2, 2, '#f3e8ff', S);
    scene.textures.addCanvas('fx_leaf_purple', canvas);
  }

  if (!scene.textures.exists('mob_cow')) {
    const fw = 52;
    const fh = 40;
    const { canvas, ctx } = makePixelCanvas(fw * 2, fh);
    for (let f = 0; f < 2; f++) {
      const ox = f * 26;
      const step = f === 1 ? 1 : 0;
      px(ctx, ox + 5, 7, 14, 8, '#f8fafc', S);
      px(ctx, ox + 7, 8, 4, 4, '#1e293b', S);
      px(ctx, ox + 13, 10, 4, 3, '#1e293b', S);
      px(ctx, ox + 18, 6, 5, 6, '#f8fafc', S);
      px(ctx, ox + 20, 9, 3, 3, '#fda4af', S);
      px(ctx, ox + 6 + step, 15, 2, 4, '#cbd5e1', S);
      px(ctx, ox + 16 - step, 15, 2, 4, '#cbd5e1', S);
    }
    const tex = scene.textures.addCanvas('mob_cow', canvas);
    if (tex) [0, 1].forEach((i) => tex.add(i, 0, i * fw, 0, fw, fh));
    scene.anims.create({
      key: 'cow_walk',
      frames: [
        { key: 'mob_cow', frame: 0 },
        { key: 'mob_cow', frame: 1 },
      ],
      frameRate: 3,
      repeat: -1,
    });
  }

  if (!scene.textures.exists('mob_chicken')) {
    const fw = 28;
    const fh = 28;
    const { canvas, ctx } = makePixelCanvas(fw * 2, fh);
    for (let f = 0; f < 2; f++) {
      const ox = f * 14;
      px(ctx, ox + 4, 6 + f, 6, 5, '#ffffff', S);
      px(ctx, ox + 8, 4 + f, 3, 3, '#ffffff', S);
      px(ctx, ox + 9, 3 + f, 2, 1, '#ef4444', S);
      px(ctx, ox + 11, 5 + f, 2, 1, '#f59e0b', S);
      px(ctx, ox + 6, 11, 1, 2, '#f59e0b', S);
    }
    const tex = scene.textures.addCanvas('mob_chicken', canvas);
    if (tex) [0, 1].forEach((i) => tex.add(i, 0, i * fw, 0, fw, fh));
    scene.anims.create({
      key: 'chicken_walk',
      frames: [
        { key: 'mob_chicken', frame: 0 },
        { key: 'mob_chicken', frame: 1 },
      ],
      frameRate: 4,
      repeat: -1,
    });
  }

  const buildVillager = (
    key: string,
    hair: string,
    hairHi: string,
    tunic: string,
    tunicDark: string,
    roleProp: 'satchel' | 'basket' | 'farmer',
    hat?: string
  ) => {
    if (scene.textures.exists(key)) return;
    const fw = 52;
    const fh = 64;
    const { canvas, ctx } = makePixelCanvas(fw * 2, fh);
    for (let f = 0; f < 2; f++) {
      const { canvas: fCan, ctx: fc } = makePixelCanvas(fw, fh);
      const step = f === 1 ? 2 : -2;
      const bob = f === 1 ? -1 : 0;
      // Soft ground shadow
      px(fc, 16, 54, 20, 6, 'rgba(10,14,22,0.42)', 1);
      // Detailed 1x1 boots & leggings
      px(fc, 18, 42 + (step > 0 ? 0 : 2), 6, 12, ink, 1);
      px(fc, 19, 43 + (step > 0 ? 0 : 2), 4, 9, '#78350f', 1);
      px(fc, 28, 42 + (step < 0 ? 0 : 2), 6, 12, ink, 1);
      px(fc, 29, 43 + (step < 0 ? 0 : 2), 4, 9, '#5c280a', 1);
      // Shaded tunic with collar, leather belt, buckle & cloth folds
      px(fc, 16, 26 + bob, 20, 18, ink, 1);
      px(fc, 18, 28 + bob, 16, 14, tunic, 1);
      px(fc, 28, 28 + bob, 6, 14, tunicDark, 1);
      px(fc, 22, 28 + bob, 8, 4, '#f8fafc', 1);
      px(fc, 18, 38 + bob, 16, 3, '#451a03', 1);
      px(fc, 24, 38 + bob, 4, 3, '#facc15', 1);
      if (roleProp === 'basket') {
        // White town apron trim
        px(fc, 20, 39 + bob, 12, 6, '#f8fafc', 1);
        px(fc, 21, 44 + bob, 10, 1, '#cbd5e1', 1);
      } else if (roleProp === 'satchel') {
        // Diagonal courier/traveler strap
        px(fc, 18, 28 + bob, 3, 3, '#92400e', 1);
        px(fc, 21, 31 + bob, 3, 3, '#92400e', 1);
        px(fc, 24, 34 + bob, 3, 3, '#92400e', 1);
        px(fc, 29, 37 + bob, 5, 5, '#b45309', 1);
        px(fc, 30, 38 + bob, 3, 2, '#facc15', 1);
      }
      // Swinging arms & hands
      px(fc, 12, 28 + bob + step, 6, 12, ink, 1);
      px(fc, 13, 29 + bob + step, 4, 6, tunic, 1);
      px(fc, 13, 35 + bob + step, 4, 4, '#fed7aa', 1);
      px(fc, 34, 28 + bob - step, 6, 12, ink, 1);
      px(fc, 35, 29 + bob - step, 4, 6, tunicDark, 1);
      px(fc, 35, 35 + bob - step, 4, 4, '#fed7aa', 1);
      if (roleProp === 'basket') {
        // Woven market basket with blossoms/herbs
        px(fc, 9, 33 + bob + step, 7, 6, '#b45309', 1);
        px(fc, 10, 34 + bob + step, 5, 4, '#d97706', 1);
        px(fc, 10, 32 + bob + step, 2, 2, '#fb7185', 1);
        px(fc, 13, 32 + bob + step, 2, 2, '#4ade80', 1);
      } else if (roleProp === 'farmer') {
        // Wooden pitchfork / harvest tool
        px(fc, 38, 17 + bob - step, 2, 25, '#78350f', 1);
        px(fc, 36, 13 + bob - step, 6, 2, '#94a3b8', 1);
        px(fc, 36, 11 + bob - step, 1, 3, '#e2e8f0', 1);
        px(fc, 39, 11 + bob - step, 1, 3, '#e2e8f0', 1);
        px(fc, 41, 11 + bob - step, 1, 3, '#e2e8f0', 1);
      }
      // Expressive 1x1 head, eyes & layered hair
      px(fc, 16, 8 + bob, 20, 19, ink, 1);
      px(fc, 18, 14 + bob, 16, 12, '#fed7aa', 1);
      px(fc, 20, 19 + bob, 3, 4, '#1e293b', 1);
      px(fc, 29, 19 + bob, 3, 4, '#1e293b', 1);
      px(fc, 20, 19 + bob, 1, 2, '#ffffff', 1);
      px(fc, 29, 19 + bob, 1, 2, '#ffffff', 1);
      px(fc, 24, 24 + bob, 4, 1, '#9a5b3e', 1);
      px(fc, 16, 6 + bob, 20, 10, hair, 1);
      px(fc, 18, 8 + bob, 12, 3, hairHi, 1);
      px(fc, 18, 14 + bob, 3, 5, hair, 1);
      px(fc, 31, 14 + bob, 3, 5, hair, 1);
      if (hat) {
        px(fc, 11, 8 + bob, 30, 4, '#b45309', 1);
        px(fc, 13, 6 + bob, 26, 3, hat, 1);
        px(fc, 17, 2 + bob, 18, 5, hat, 1);
        px(fc, 18, 5 + bob, 16, 1, '#dc2626', 1);
      } else if (roleProp === 'basket') {
        // Scarlet hair ribbon
        px(fc, 15, 11 + bob, 3, 3, '#f43f5e', 1);
        px(fc, 34, 11 + bob, 3, 3, '#f43f5e', 1);
      }

      const imgData = fc.getImageData(0, 0, fw, fh);
      applyAnimePixelOutlineToBuffer(imgData.data, fw, fh, 12, 16, 28);
      fc.putImageData(imgData, 0, 0);
      ctx.drawImage(fCan, f * fw, 0);
    }
    const tex = scene.textures.addCanvas(key, canvas);
    if (tex) [0, 1].forEach((i) => tex.add(i, 0, i * fw, 0, fw, fh));
    scene.anims.create({
      key: `${key}_walk`,
      frames: [
        { key, frame: 0 },
        { key, frame: 1 },
      ],
      frameRate: 4,
      repeat: -1,
    });
  };
  buildVillager('npc_villager_a', '#5c280a', '#92400e', '#2563eb', '#1e3a8a', 'satchel');
  buildVillager('npc_villager_b', '#a16207', '#eab308', '#dc2626', '#991b1b', 'basket');
  buildVillager('npc_farmer', '#78350f', '#b45309', '#16a34a', '#14532d', 'farmer', '#facc15');

  // 12. Living World Ambient FX: Animated Pixel Butterflies, Glowing Fireflies & Chimney Smoke Puffs
  if (!scene.textures.exists('fx_butterfly')) {
    const fw = 20;
    const fh = 16;
    const { canvas, ctx } = makePixelCanvas(fw * 2, fh);
    // Frame 0: open wings
    px(ctx, 9, 4, 2, 8, '#1e293b', 1);
    px(ctx, 3, 3, 6, 5, '#fde047', 1);
    px(ctx, 4, 4, 4, 3, '#ffffff', 1);
    px(ctx, 11, 3, 6, 5, '#fde047', 1);
    px(ctx, 12, 4, 4, 3, '#ffffff', 1);
    px(ctx, 4, 8, 5, 4, '#f59e0b', 1);
    px(ctx, 11, 8, 5, 4, '#f59e0b', 1);
    // Frame 1: raised/folded wings
    px(ctx, fw + 9, 5, 2, 7, '#1e293b', 1);
    px(ctx, fw + 6, 2, 3, 6, '#fde047', 1);
    px(ctx, fw + 11, 2, 3, 6, '#fde047', 1);
    px(ctx, fw + 7, 3, 1, 4, '#ffffff', 1);
    px(ctx, fw + 12, 3, 1, 4, '#ffffff', 1);
    const tex = scene.textures.addCanvas('fx_butterfly', canvas);
    if (tex) [0, 1].forEach((i) => tex.add(i, 0, i * fw, 0, fw, fh));
    scene.anims.create({
      key: 'butterfly_flutter',
      frames: [
        { key: 'fx_butterfly', frame: 0 },
        { key: 'fx_butterfly', frame: 1 },
      ],
      frameRate: 7,
      repeat: -1,
    });
  }

  if (!scene.textures.exists('fx_firefly')) {
    const { canvas, ctx } = makePixelCanvas(16, 16);
    px(ctx, 3, 3, 10, 10, 'rgba(255,255,255,0.16)', 1);
    px(ctx, 5, 5, 6, 6, 'rgba(255,255,255,0.42)', 1);
    px(ctx, 7, 7, 2, 2, '#ffffff', 1);
    scene.textures.addCanvas('fx_firefly', canvas);
  }

  if (!scene.textures.exists('fx_smoke_puff')) {
    const { canvas, ctx } = makePixelCanvas(24, 24);
    px(ctx, 5, 7, 14, 10, 'rgba(203,213,225,0.28)', 1);
    px(ctx, 7, 5, 10, 14, 'rgba(226,232,240,0.36)', 1);
    px(ctx, 9, 8, 6, 7, 'rgba(248,250,252,0.48)', 1);
    scene.textures.addCanvas('fx_smoke_puff', canvas);
  }
}
