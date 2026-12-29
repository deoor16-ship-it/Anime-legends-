import Phaser from 'phaser';
import { ARMOR_CATALOG, WEAPON_CATALOG } from '../../data/items';
import { ArmorType, OutfitId, PlayerProgressState, WeaponCategory } from '../../types/game';

import { getWeaponDesignSpec, resolveWeaponHandKinematics } from '../weapons/WeaponDesignSystem';

export interface DeoorAppearanceConfig {
  weaponId?: string;
  weaponCategory: WeaponCategory;
  weaponTint: number;
  armorType: ArmorType;
  outfitId: OutfitId;
  hasAmulet: boolean;
  hasSpeedBoots: boolean;
  standColor: number | null;
  fruitColor: number | null;
}

export const DEOOR_FRAME_W = 128;
export const DEOOR_FRAME_H = 128;
export const DEOOR_COLS = 41;
export const DEOOR_ROWS = 8;

export const DEOOR_DIRS = [
  'down',
  'down_left',
  'left',
  'up_left',
  'up',
  'up_right',
  'right',
  'down_right',
] as const;

export type DeoorDir8 = (typeof DEOOR_DIRS)[number];

export interface DeoorAnimSpec {
  startCol: number;
  endCol: number;
  frameRate: number;
  repeat: number;
}

export const DEOOR_ANIM_SPECS = {
  idle: { startCol: 0, endCol: 3, frameRate: 6, repeat: -1 },
  walk: { startCol: 4, endCol: 9, frameRate: 11.5, repeat: -1 },
  run: { startCol: 10, endCol: 15, frameRate: 15, repeat: -1 },
  atk1: { startCol: 16, endCol: 19, frameRate: 16, repeat: 0 },
  atk2: { startCol: 20, endCol: 23, frameRate: 16, repeat: 0 },
  atk3: { startCol: 24, endCol: 27, frameRate: 15, repeat: 0 },
  dodge: { startCol: 28, endCol: 29, frameRate: 14, repeat: 0 },
  roll: { startCol: 30, endCol: 31, frameRate: 14, repeat: 0 },
  jump: { startCol: 32, endCol: 32, frameRate: 10, repeat: 0 },
  fall: { startCol: 33, endCol: 33, frameRate: 10, repeat: 0 },
  hurt: { startCol: 34, endCol: 34, frameRate: 10, repeat: 0 },
  death: { startCol: 35, endCol: 36, frameRate: 6, repeat: 0 },
  cast: { startCol: 37, endCol: 40, frameRate: 11.5, repeat: 0 },
} as const satisfies Record<string, DeoorAnimSpec>;

export type DeoorAnimName = keyof typeof DEOOR_ANIM_SPECS;

export function getDeoorFrameIndex(dir: number, col: number): number {
  const safeDir = Math.max(0, Math.min(DEOOR_ROWS - 1, dir));
  const safeCol = Math.max(0, Math.min(DEOOR_COLS - 1, col));
  return safeDir * DEOOR_COLS + safeCol;
}

export function resolveOutfitIdFromArmor(
  armorType: ArmorType,
  outfitId?: OutfitId
): OutfitId {
  if (outfitId) return outfitId;
  if (armorType === 'Pesada') return 'celestial_knight';
  if (armorType === 'Arcana') return 'arcane_warrior';
  if (armorType === 'Bestial') return 'crimson_demon';
  return 'casual';
}

export function getDeoorAppearanceFromProgress(
  progress: PlayerProgressState,
  standActive: boolean
): DeoorAppearanceConfig {
  const weapon =
    progress.weaponsOwned.find((w) => w.id === progress.equippedWeaponId) ??
    progress.weaponsOwned[0] ??
    WEAPON_CATALOG[0];

  const weaponCategory = progress.transmogCategory ?? weapon.category;

  const chestArmor =
    progress.armorsOwned.find((a) => a.id === progress.equippedArmor.peitoral) ??
    ARMOR_CATALOG.find((a) => a.id === progress.equippedArmor.peitoral);

  const activeStand = standActive
    ? progress.stands.find((s) => s.id === progress.activeStandId && s.unlocked)
    : null;
  const activeFruit = progress.fruits.find((f) => f.id === progress.activeFruitId && f.unlocked);

  const armorType = chestArmor?.armorType ?? 'Leve';
  const outfitId = resolveOutfitIdFromArmor(armorType, chestArmor?.outfitId);

  return {
    weaponId: progress.transmogCategory ? undefined : weapon.id,
    weaponCategory,
    weaponTint: weapon.visualTint ?? 0x38bdf8,
    armorType,
    outfitId,
    hasAmulet: Boolean(progress.equippedArmor.amuleto),
    hasSpeedBoots: Boolean(progress.equippedArmor.botas),
    standColor: activeStand ? activeStand.color : null,
    fruitColor: activeFruit ? activeFruit.color : null,
  };
}

export function getDeoorAppearanceKey(cfg: DeoorAppearanceConfig): string {
  const catSlug = cfg.weaponCategory.replace(/[^a-zA-Z0-9]/g, '');
  return [
    cfg.weaponId ?? catSlug,
    catSlug,
    cfg.weaponTint.toString(16),
    cfg.outfitId,
    cfg.hasAmulet ? 'am1' : 'am0',
    cfg.hasSpeedBoots ? 'bt1' : 'bt0',
    cfg.standColor !== null ? `st${cfg.standColor.toString(16)}` : 'st0',
    cfg.fruitColor !== null ? `fr${cfg.fruitColor.toString(16)}` : 'fr0',
  ].join('_');
}

function hexCss(num: number): string {
  return `#${num.toString(16).padStart(6, '0')}`;
}

/**
 * Post-process pass that adds a crisp 1px anime pixel-art outer ink border
 * plus top-left pixel rim-lighting along solid character/weapon contours.
 * Leaves soft translucent aura/shadow pixels untouched so glows remain smooth.
 */
export function applyAnimePixelOutlineToBuffer(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  outlineR = 11,
  outlineG = 14,
  outlineB = 28
): void {
  const len = width * height;
  const alphaSnap = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    alphaSnap[i] = data[i * 4 + 3];
  }

  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const idx = rowOff + x;
      const a = alphaSnap[idx];
      const p = idx * 4;

      if (a < 105) {
        const up = y > 0 ? alphaSnap[idx - width] : 0;
        const dn = y < height - 1 ? alphaSnap[idx + width] : 0;
        const lt = x > 0 ? alphaSnap[idx - 1] : 0;
        const rt = x < width - 1 ? alphaSnap[idx + 1] : 0;
        const maxCard = Math.max(up, dn, lt, rt);

        if (maxCard >= 145) {
          data[p] = outlineR;
          data[p + 1] = outlineG;
          data[p + 2] = outlineB;
          data[p + 3] = 248;
        } else {
          const ul = x > 0 && y > 0 ? alphaSnap[idx - width - 1] : 0;
          const ur = x < width - 1 && y > 0 ? alphaSnap[idx - width + 1] : 0;
          const dl = x > 0 && y < height - 1 ? alphaSnap[idx + width - 1] : 0;
          const dr = x < width - 1 && y < height - 1 ? alphaSnap[idx + width + 1] : 0;
          const maxDiag = Math.max(ul, ur, dl, dr);
          if (maxDiag >= 180) {
            data[p] = outlineR;
            data[p + 1] = outlineG;
            data[p + 2] = outlineB;
            data[p + 3] = 175;
          }
        }
      } else if (a >= 210) {
        // Subtle 1px anime key-light rim pixel along top-left exposed silhouette edges
        const up = y > 0 ? alphaSnap[idx - width] : 0;
        const lt = x > 0 ? alphaSnap[idx - 1] : 0;
        if (up < 95 || lt < 95) {
          const lum = data[p] * 0.3 + data[p + 1] * 0.59 + data[p + 2] * 0.11;
          if (lum > 42 && lum < 238) {
            data[p] = Math.min(255, Math.round(data[p] + (255 - data[p]) * 0.2));
            data[p + 1] = Math.min(255, Math.round(data[p + 1] + (253 - data[p + 1]) * 0.2));
            data[p + 2] = Math.min(255, Math.round(data[p + 2] + (248 - data[p + 2]) * 0.22));
          }
        }
      }
    }
  }
}

/** Paint a crisp 1px-snapped pixel micro-accent (used intentionally for anime shine/rivet pixels). */
function pxDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

/** Paint a 4-point diamond pixel glint (anime sparkle). */
function pxGlint(ctx: CanvasRenderingContext2D, cx: number, cy: number, arm: number, color: string): void {
  const rx = Math.round(cx);
  const ry = Math.round(cy);
  const a = Math.max(1, Math.round(arm));
  ctx.fillStyle = color;
  ctx.fillRect(rx - a, ry, a * 2 + 1, 1);
  ctx.fillRect(rx, ry - a, 1, a * 2 + 1);
}

function fillEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string | CanvasGradient,
  stroke?: string,
  lineWidth = 1.2
): void {
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  fill: string | CanvasGradient,
  stroke?: string,
  lineWidth = 1.2
): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

/** Draws a smooth organic tapered limb or garment sleeve with rounded ends and subtle curve. */
function drawTaperedLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r1: number,
  r2: number,
  bendX: number,
  bendY: number,
  fill: string | CanvasGradient,
  stroke?: string,
  lineWidth = 1.15
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const mx = (x1 + x2) * 0.5 + bendX;
  const my = (y1 + y2) * 0.5 + bendY;
  const mr = (r1 + r2) * 0.52;

  ctx.beginPath();
  ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
  ctx.quadraticCurveTo(mx + nx * mr, my + ny * mr, x2 + nx * r2, y2 + ny * r2);
  ctx.arc(x2, y2, r2, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
  ctx.quadraticCurveTo(mx - nx * mr, my - ny * mr, x1 - nx * r1, y1 - ny * r1);
  ctx.arc(x1, y1, r1, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
  ctx.closePath();

  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

interface OutfitSpec {
  coatTop: string;
  coatMid: string;
  coatBot: string;
  trim: string;
  seam: string;
  lining: string;
  scarfHi: string;
  scarfTop: string;
  scarfBot: string;
  scarfSeam: string;
  pauldronLight: string;
  pauldronDark: string;
  accent: string;
  glow: string;
  bootTop: string;
  bootMid: string;
  bootTrim: string;
  hasCape: boolean;
  capeLong: boolean;
  hasArmorPlates: boolean;
  hasSpikes: boolean;
  hasWings: boolean;
  hasCrown: boolean;
  eyeColor: 'sapphire' | 'crimson' | 'gold' | 'violet';
}

function getOutfitSpec(outfitId: OutfitId): OutfitSpec {
  switch (outfitId) {
    case 'shadow_warrior':
      return {
        coatTop: '#241f38',
        coatMid: '#151226',
        coatBot: '#0b0916',
        trim: '#c084fc',
        seam: '#3b2466',
        lining: '#581c87',
        scarfHi: '#e9d5ff',
        scarfTop: '#9333ea',
        scarfBot: '#4c1d95',
        scarfSeam: '#2e1065',
        pauldronLight: '#94a3b8',
        pauldronDark: '#262152',
        accent: '#c084fc',
        glow: '#a855f7',
        bootTop: '#1c1833',
        bootMid: '#100d1f',
        bootTrim: '#a855f7',
        hasCape: true,
        capeLong: true,
        hasArmorPlates: false,
        hasSpikes: false,
        hasWings: false,
        hasCrown: false,
        eyeColor: 'violet',
      };
    case 'celestial_knight':
      return {
        coatTop: '#ffffff',
        coatMid: '#e2e8f0',
        coatBot: '#94a3b8',
        trim: '#facc15',
        seam: '#64748b',
        lining: '#2563eb',
        scarfHi: '#bae6fd',
        scarfTop: '#38bdf8',
        scarfBot: '#1d4ed8',
        scarfSeam: '#1e3a8a',
        pauldronLight: '#ffffff',
        pauldronDark: '#7c8ba1',
        accent: '#facc15',
        glow: '#fde047',
        bootTop: '#f1f5f9',
        bootMid: '#cbd5e1',
        bootTrim: '#f59e0b',
        hasCape: true,
        capeLong: false,
        hasArmorPlates: true,
        hasSpikes: false,
        hasWings: false,
        hasCrown: true,
        eyeColor: 'sapphire',
      };
    case 'arcane_warrior':
      return {
        coatTop: '#2548a8',
        coatMid: '#172a66',
        coatBot: '#0c1638',
        trim: '#38bdf8',
        seam: '#0f1f4a',
        lining: '#0284c7',
        scarfHi: '#e0f2fe',
        scarfTop: '#0ea5e9',
        scarfBot: '#1e3a8a',
        scarfSeam: '#172554',
        pauldronLight: '#bae6fd',
        pauldronDark: '#1d4ed8',
        accent: '#38bdf8',
        glow: '#7dd3fc',
        bootTop: '#1d3678',
        bootMid: '#101d47',
        bootTrim: '#38bdf8',
        hasCape: true,
        capeLong: false,
        hasArmorPlates: true,
        hasSpikes: false,
        hasWings: false,
        hasCrown: true,
        eyeColor: 'sapphire',
      };
    case 'crimson_demon':
      return {
        coatTop: '#5c1422',
        coatMid: '#310a13',
        coatBot: '#16050a',
        trim: '#f87171',
        seam: '#7f1d1d',
        lining: '#991b1b',
        scarfHi: '#fecaca',
        scarfTop: '#dc2626',
        scarfBot: '#7f1d1d',
        scarfSeam: '#450a0a',
        pauldronLight: '#f87171',
        pauldronDark: '#590d16',
        accent: '#ef4444',
        glow: '#ef4444',
        bootTop: '#2e0b13',
        bootMid: '#17060a',
        bootTrim: '#ef4444',
        hasCape: true,
        capeLong: true,
        hasArmorPlates: true,
        hasSpikes: true,
        hasWings: false,
        hasCrown: false,
        eyeColor: 'crimson',
      };
    case 'divine_guardian':
      return {
        coatTop: '#fef08a',
        coatMid: '#eab308',
        coatBot: '#92400e',
        trim: '#ffffff',
        seam: '#b45309',
        lining: '#fde047',
        scarfHi: '#ffffff',
        scarfTop: '#f8fafc',
        scarfBot: '#cbd5e1',
        scarfSeam: '#94a3b8',
        pauldronLight: '#fef9c3',
        pauldronDark: '#b45309',
        accent: '#ffffff',
        glow: '#fde047',
        bootTop: '#f8fafc',
        bootMid: '#cbd5e1',
        bootTrim: '#f59e0b',
        hasCape: true,
        capeLong: true,
        hasArmorPlates: true,
        hasSpikes: false,
        hasWings: true,
        hasCrown: true,
        eyeColor: 'gold',
      };
    case 'casual':
    default:
      return {
        coatTop: '#2c334c',
        coatMid: '#1a1f32',
        coatBot: '#0f121f',
        trim: '#f8fafc',
        seam: '#3b4466',
        lining: '#b91c1c',
        scarfHi: '#fca5a5',
        scarfTop: '#e11d48',
        scarfBot: '#881337',
        scarfSeam: '#4c0519',
        pauldronLight: '#f1f5f9',
        pauldronDark: '#64748b',
        accent: '#f43f5e',
        glow: '#38bdf8',
        bootTop: '#21273b',
        bootMid: '#131724',
        bootTrim: '#f59e0b',
        hasCape: false,
        capeLong: false,
        hasArmorPlates: false,
        hasSpikes: false,
        hasWings: false,
        hasCrown: false,
        eyeColor: 'sapphire',
      };
  }
}

let reusableCharCanvas: HTMLCanvasElement | null = null;
function getReusableCharCanvas(): HTMLCanvasElement {
  if (!reusableCharCanvas) {
    reusableCharCanvas = document.createElement('canvas');
    reusableCharCanvas.width = DEOOR_FRAME_W;
    reusableCharCanvas.height = DEOOR_FRAME_H;
  }
  return reusableCharCanvas;
}

/**
 * Draws a single 128x128 anime pixel-art frame of Deoor across 41 animation columns.
 * Uses smooth curved anime anatomy, cel-shading, expressive eyes, and a crisp 1px
 * outer pixel-border pass so the character looks lively and free of blocky shapes.
 */
export function drawDeoorFrame(
  targetCtx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dir: number,
  col: number,
  cfg: DeoorAppearanceConfig
): void {
  const spec = getOutfitSpec(cfg.outfitId);
  const ink = '#13172b';

  const isIdle = col >= 0 && col <= 3;
  const isWalk = col >= 4 && col <= 9;
  const isRun = col >= 10 && col <= 15;
  const isAtk1 = col >= 16 && col <= 19;
  const isAtk2 = col >= 20 && col <= 23;
  const isAtk3 = col >= 24 && col <= 27;
  const isAtk = isAtk1 || isAtk2 || isAtk3;
  const isDodge = col === 28 || col === 29;
  const isRoll = col === 30 || col === 31;
  const isJump = col === 32;
  const isFall = col === 33;
  const isHurt = col === 34;
  const isDeath1 = col === 35;
  const isDeath2 = col === 36;
  const isCast = col >= 37 && col <= 40;

  const idlePhase = isIdle ? col : 0;
  const walkPhase = isWalk ? col - 4 : 0;
  const runPhase = isRun ? col - 10 : 0;
  const atkPhase = isAtk1 ? col - 16 : isAtk2 ? col - 20 : isAtk3 ? col - 24 : 0;
  const castPhase = isCast ? col - 37 : 0;

  // Direction flags (0=S,1=SW,2=W,3=NW,4=N,5=NE,6=E,7=SE)
  const facingUp = dir === 3 || dir === 4 || dir === 5;
  const facingLeft = dir === 1 || dir === 2 || dir === 3;
  const facingRight = dir === 5 || dir === 6 || dir === 7;
  const isSide = dir === 2 || dir === 6;
  const isDiag = dir === 1 || dir === 3 || dir === 5 || dir === 7;
  const hSign = facingLeft ? -1 : facingRight ? 1 : 0;

  // Smooth multi-phase kinematics
  let bobY = 0;
  if (isIdle) bobY = [0, -1.1, -1.9, -0.7][idlePhase];
  if (isWalk) bobY = [0.7, -1.3, -2.5, 0.7, -1.3, -2.5][walkPhase];
  if (isRun) bobY = [1.3, -2.1, -4.1, 1.1, -2.1, -4.1][runPhase];
  if (isAtk) bobY = [2.6, 1.0, 0.3, 1.4][atkPhase];
  if (isDodge) bobY = col === 28 ? 2.5 : 1.0;
  if (isJump) bobY = -12;
  if (isFall) bobY = -4;
  if (isCast) bobY = [3.0, -2.2, -5.8, -1.6][castPhase];
  if (isHurt) bobY = 3.2;
  if (isDeath1) bobY = 9;
  if (isDeath2) bobY = 19;

  let stride = 0;
  let liftL = 0;
  let liftR = 0;
  if (isWalk) {
    stride = [5.4, 3.1, 0, -5.4, -3.1, 0][walkPhase];
    liftL = [0.5, 0, 4.4, 1.0, 3.3, 0][walkPhase];
    liftR = [1.0, 3.3, 0, 0.5, 0, 4.4][walkPhase];
  } else if (isRun) {
    stride = [8.6, 5.0, -1.8, -8.6, -5.0, 1.8][runPhase];
    liftL = [1.5, 0, 6.4, 3.0, 5.6, 0][runPhase];
    liftR = [3.0, 5.6, 0, 1.5, 0, 6.4][runPhase];
  } else if (isJump) {
    liftL = 6;
    liftR = 4;
  } else if (isFall) {
    liftL = 2;
    liftR = 1;
  }

  const atkLunging = isAtk && (atkPhase === 1 || atkPhase === 2);
  const leanX = isDodge
    ? hSign * (col === 28 ? 9 : 6)
    : isRun
    ? hSign * 4.8
    : isAtk
    ? atkPhase === 0
      ? -hSign * 3.5
      : atkLunging
      ? hSign * 5.8
      : hSign * 2
    : isHurt
    ? -hSign * 5
    : 0;

  // Local frame coordinates inside 128x128 charCanvas
  const cx = 64 + leanX;
  const cy = 72 + bobY;

  // ── PASS 1: Soft Ground Shadow, Magic Rune Circle & Stand/Fruit Aura on targetCtx ──
  targetCtx.save();
  targetCtx.imageSmoothingEnabled = true;
  if (isDodge) targetCtx.globalAlpha = col === 28 ? 0.72 : 0.88;

  const shScale = isJump ? 0.62 : isFall ? 0.82 : isDeath2 ? 1.35 : 1.0;
  const shGrad = targetCtx.createRadialGradient(ox + 64, oy + 112, 4, ox + 64, oy + 112, 26 * shScale);
  shGrad.addColorStop(0, 'rgba(7, 10, 22, 0.6)');
  shGrad.addColorStop(1, 'rgba(7, 10, 22, 0)');
  fillEllipse(targetCtx, ox + 64, oy + 112, 26 * shScale, 8.5 * shScale, shGrad);

  if (isCast) {
    const runeCol =
      cfg.standColor !== null ? hexCss(cfg.standColor) : cfg.fruitColor !== null ? hexCss(cfg.fruitColor) : spec.glow;
    const runeR = [20, 29, 36, 26][castPhase];
    const rot = castPhase * 0.45;
    targetCtx.save();
    targetCtx.translate(ox + cx, oy + 109);
    targetCtx.scale(1, 0.44);
    targetCtx.strokeStyle = runeCol;
    targetCtx.lineWidth = 2.4;
    targetCtx.beginPath();
    targetCtx.arc(0, 0, runeR, 0, Math.PI * 2);
    targetCtx.stroke();
    targetCtx.strokeStyle = '#ffffff';
    targetCtx.lineWidth = 1.2;
    targetCtx.beginPath();
    targetCtx.arc(0, 0, runeR * 0.72, 0, Math.PI * 2);
    targetCtx.stroke();
    for (let k = 0; k < 6; k++) {
      const a = rot + (k / 6) * Math.PI * 2;
      pxGlint(targetCtx, Math.cos(a) * runeR * 0.86, Math.sin(a) * runeR * 0.86, 2, k % 2 === 0 ? '#ffffff' : runeCol);
    }
    targetCtx.restore();
  }

  if (cfg.standColor !== null || isCast || spec.hasWings) {
    const auraCol =
      cfg.standColor !== null
        ? hexCss(cfg.standColor)
        : cfg.fruitColor !== null && isCast
        ? hexCss(cfg.fruitColor)
        : spec.glow;
    const auraR = isCast ? [36, 46, 54, 40][castPhase] : 37 + (idlePhase % 2) * 2;
    const auraGrad = targetCtx.createRadialGradient(ox + cx, oy + cy - 6, 6, ox + cx, oy + cy - 6, auraR);
    auraGrad.addColorStop(0, `${auraCol}58`);
    auraGrad.addColorStop(0.65, `${auraCol}24`);
    auraGrad.addColorStop(1, `${auraCol}00`);
    fillEllipse(targetCtx, ox + cx, oy + cy - 6, auraR, auraR * 1.14, auraGrad);
  }
  targetCtx.restore();

  // ── PASS 2: Crisp Curved Anime Character Painting on charCanvas ──
  const charCanvas = getReusableCharCanvas();
  const ctx = charCanvas.getContext('2d', { willReadFrequently: true })!;
  ctx.clearRect(0, 0, DEOOR_FRAME_W, DEOOR_FRAME_H);
  ctx.save();
  ctx.imageSmoothingEnabled = true;

  // Handle Roll Pose (curved anime spin curl)
  if (isRoll) {
    ctx.save();
    ctx.translate(cx, cy + 4);
    ctx.rotate(col === 30 ? (hSign || 1) * 1.0 : (hSign || 1) * 2.6);
    fillEllipse(ctx, 0, 0, 14.5, 13, spec.coatTop);
    fillEllipse(ctx, 0, -5, 11.5, 8.5, '#eef2ff', '#4b5682', 1.1);
    ctx.beginPath();
    ctx.moveTo(-11, -1);
    ctx.quadraticCurveTo(0, 4, 11, -1);
    ctx.quadraticCurveTo(0, 8, -11, 3);
    ctx.closePath();
    ctx.fillStyle = spec.scarfTop;
    ctx.fill();
    pxGlint(ctx, -11, -9, 2, '#ffffff');
    ctx.restore();
    ctx.restore();
  } else if (isDeath2) {
    // Prone pose
    ctx.save();
    ctx.translate(cx, cy + 12);
    drawTaperedLimb(ctx, -20, 0, 16, 2, 7.5, 5.5, 0, -2, spec.coatBot);
    fillEllipse(ctx, -11, -3, 7.5, 5.5, spec.pauldronLight, spec.seam, 1);
    ctx.beginPath();
    ctx.moveTo(-28, -2);
    ctx.quadraticCurveTo(-36, -12, -25, -14);
    ctx.quadraticCurveTo(-21, -21, -14, -12);
    ctx.quadraticCurveTo(-15, 2, -28, -2);
    ctx.closePath();
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();
    ctx.restore();
    ctx.restore();
  } else {
    // Standard Standing / Moving / Combat / Cast Anime Silhouette

    // 3. Divine Guardian Curved Seraphic Wings
    if (spec.hasWings) {
      const wingSpread = isCast ? [2, 8, 13, 5][castPhase] : isAtk || isJump ? 8 : [0, 1.5, 2.5, 1.5][idlePhase];
      const drawWing = (sign: number) => {
        ctx.beginPath();
        ctx.moveTo(cx + sign * 7, cy - 11);
        ctx.quadraticCurveTo(
          cx + sign * (24 + wingSpread),
          cy - 29 - wingSpread * 0.5,
          cx + sign * (37 + wingSpread),
          cy - 14
        );
        ctx.quadraticCurveTo(cx + sign * (31 + wingSpread * 0.7), cy - 4, cx + sign * (24 + wingSpread * 0.4), cy - 2);
        ctx.quadraticCurveTo(cx + sign * 19, cy + 5, cx + sign * 10, cy + 3);
        ctx.closePath();
        const wGrad = ctx.createLinearGradient(cx, cy - 24, cx + sign * 34, cy + 4);
        wGrad.addColorStop(0, '#ffffff');
        wGrad.addColorStop(1, '#fde68a');
        ctx.fillStyle = wGrad;
        ctx.fill();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      };
      if (!isSide) {
        drawWing(-1);
        drawWing(1);
      } else {
        drawWing(-hSign);
      }
    }

    // 4. Flowing S-Curved Cape & Animated Scarf Ribbon Tails
    const waveIdle = isIdle ? [0, 1.8, 3.2, 1.4][idlePhase] : 0;
    const waveWalk = isWalk ? (walkPhase % 3) * 1.5 : 0;
    const waveRun = isRun ? 7.5 + (runPhase % 2) * 3 : 0;
    const waveCast = isCast ? [2, 9, 14, 6][castPhase] : 0;
    const flare = isDodge || isAtk || isJump || isFall ? 7.5 : Math.max(waveIdle * 0.65, waveWalk, waveRun, waveCast);

    if (spec.hasCape && !facingUp) {
      const capeLen = spec.capeLong ? 34 : 25;
      const sway = hSign * (4 + flare * 0.7);
      ctx.beginPath();
      ctx.moveTo(cx - 11 - hSign * 2, cy - 11);
      ctx.quadraticCurveTo(cx - 17 - sway, cy + capeLen * 0.5, cx - 19 - sway, cy + capeLen);
      ctx.quadraticCurveTo(cx - 6, cy + capeLen - 4, cx, cy + capeLen - 1);
      ctx.quadraticCurveTo(cx + 6, cy + capeLen - 4, cx + 19 - sway, cy + capeLen);
      ctx.quadraticCurveTo(cx + 17 - sway, cy + capeLen * 0.5, cx + 11 - hSign * 2, cy - 11);
      ctx.closePath();
      ctx.fillStyle = spec.lining;
      ctx.fill();
      ctx.strokeStyle = spec.seam;
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }

    const scarfFlutter = isIdle ? [0, -1.6, -2.8, -1.0][idlePhase] : isRun ? -4.5 : isCast ? -6.5 : 0;
    const drawCurvedRibbon = (
      sx: number,
      sy: number,
      ex: number,
      ey: number,
      wStart: number,
      wEnd: number,
      ctrlYOff: number
    ) => {
      const grad = ctx.createLinearGradient(sx, sy, ex, ey);
      grad.addColorStop(0, spec.scarfTop);
      grad.addColorStop(1, spec.scarfBot);
      ctx.beginPath();
      ctx.moveTo(sx, sy - wStart);
      ctx.quadraticCurveTo((sx + ex) * 0.5, (sy + ey) * 0.5 + ctrlYOff - wEnd, ex, ey - wEnd * 0.3);
      ctx.lineTo(ex - Math.sign(ex - sx) * 3, ey + wEnd * 0.4);
      ctx.lineTo(ex, ey + wEnd);
      ctx.quadraticCurveTo((sx + ex) * 0.5, (sy + ey) * 0.5 + ctrlYOff + wStart * 0.5, sx, sy + wStart);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = spec.scarfSeam;
      ctx.lineWidth = 1.0;
      ctx.stroke();
      // Ribbon highlight pixel edge
      pxDot(ctx, (sx + ex) * 0.5, (sy + ey) * 0.5 + ctrlYOff - wEnd + 1, 3, 1, spec.scarfHi);
    };

    if (facingUp) {
      drawCurvedRibbon(cx - 3, cy - 10, cx - 12 - flare * 0.6, cy + 14 + scarfFlutter, 3.5, 4.2, -3);
      drawCurvedRibbon(cx + 4, cy - 10, cx + 14 + flare * 0.7, cy + 12 + scarfFlutter, 3.2, 3.8, -2);
    } else if (hSign !== 0) {
      const tailDir = -hSign;
      drawCurvedRibbon(
        cx + tailDir * 4,
        cy - 10,
        cx + tailDir * (20 + flare),
        cy - 15 + scarfFlutter - flare * 0.25,
        3.2,
        4.0,
        -5
      );
      drawCurvedRibbon(
        cx + tailDir * 5,
        cy - 8,
        cx + tailDir * (16 + flare * 0.75),
        cy - 4 + scarfFlutter,
        2.5,
        3.0,
        2
      );
    } else {
      const idleWing = isIdle ? 1.2 + waveIdle * 0.45 : 0;
      const tailSpan = flare > 0.5 ? 23 + flare * 0.5 : 15 + idleWing;
      drawCurvedRibbon(cx - 8, cy - 10, cx - tailSpan, cy - 11 + scarfFlutter, 2.9, 3.6, -3.5);
      drawCurvedRibbon(cx + 8, cy - 10, cx + tailSpan, cy - 11 + scarfFlutter, 2.9, 3.6, -3.5);
    }

    // 5. Tapered Anime Legs, Curved Knee Guards & Sculpted Boots
    const drawBoot = (bx: number, by: number, lift: number, backLeg = false) => {
      const legH = isDeath1 ? 8 : Math.max(8, 12.5 - lift * 0.35);
      const bootY = by + 10.5 - lift;
      const pantsTop = backLeg ? '#141a2b' : '#1e2740';
      const pantsBot = backLeg ? '#0a0e18' : '#111626';
      const pGrad = ctx.createLinearGradient(bx - 4, by, bx + 4, by + legH);
      pGrad.addColorStop(0, pantsTop);
      pGrad.addColorStop(1, pantsBot);

      // Tapered thigh/calf instead of square block
      drawTaperedLimb(ctx, bx, by, bx + hSign * 0.6, by + legH, 4.2, 3.3, hSign * 0.8, 0, pGrad);

      // Curved anime knee guard + dual-tone bevel & rivet
      fillEllipse(ctx, bx + hSign * 0.4, by + 4.5, 3.6, 2.5, backLeg ? '#334155' : '#475569', ink, 0.95);
      pxDot(ctx, bx - 1.5, by + 3.4, 3, 1, '#f8fafc');
      pxDot(ctx, bx - 1.0, by + 5.6, 2, 1, '#1e293b');

      // Sculpted anime boot (tapered ankle flaring smoothly into an angled toe)
      const bGrad = ctx.createLinearGradient(bx - 4, bootY, bx + 4, bootY + 13);
      bGrad.addColorStop(0, spec.bootTop);
      bGrad.addColorStop(1, spec.bootMid);
      const toeDir = hSign !== 0 ? hSign : bx < cx ? -0.45 : 0.45;
      ctx.beginPath();
      ctx.moveTo(bx - 4.0, bootY + 1);
      ctx.quadraticCurveTo(bx, bootY - 0.8, bx + 4.0, bootY + 1);
      ctx.quadraticCurveTo(bx + 4.2, bootY + 7, bx + 5.2 + Math.max(0, toeDir) * 2.2, bootY + 11.2);
      ctx.quadraticCurveTo(bx + toeDir * 1.4, bootY + 13.6, bx - 5.0 + Math.min(0, toeDir) * 2.2, bootY + 11.2);
      ctx.quadraticCurveTo(bx - 4.2, bootY + 7, bx - 4.0, bootY + 1);
      ctx.closePath();
      ctx.fillStyle = bGrad;
      ctx.fill();

      // Curved boot fold collar + gold/accent trim + cuff rivets
      ctx.beginPath();
      ctx.moveTo(bx - 4.3, bootY + 1.2);
      ctx.quadraticCurveTo(bx, bootY + 3.1, bx + 4.3, bootY + 1.2);
      ctx.lineTo(bx + 4.1, bootY + 3.6);
      ctx.quadraticCurveTo(bx, bootY + 5.2, bx - 4.1, bootY + 3.6);
      ctx.closePath();
      ctx.fillStyle = spec.bootTrim;
      ctx.fill();
      ctx.strokeStyle = spec.seam;
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Boot shin buckle, front lacing pixels, specular toe & dark sole rim
      pxDot(ctx, bx - 0.6, bootY + 5.2, 2, 1, '#f8fafc');
      pxDot(ctx, bx - 1.8 + toeDir, bootY + 6.8, 2, 1, '#94a3b8');
      pxDot(ctx, bx - 0.5, bootY + 7.8, 1, 2, '#475569');
      pxDot(ctx, bx - 2.5 + toeDir * 1.1, bootY + 11.0, 5, 1, '#090c14');
      if (backLeg) {
        ctx.fillStyle = 'rgba(8, 10, 20, 0.24)';
        ctx.fill();
      }
      if (cfg.hasSpeedBoots) {
        ctx.beginPath();
        ctx.moveTo(bx + 3.5, bootY + 3);
        ctx.quadraticCurveTo(bx + 9, bootY - 2, bx + 11, bootY - 1.5);
        ctx.quadraticCurveTo(bx + 8, bootY + 4.5, bx + 5, bootY + 6.5);
        ctx.closePath();
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    };

    if (isSide) {
      const s = stride * 0.94;
      drawBoot(cx - 2 - s, cy + 12, liftL, true);
      drawBoot(cx + 2 + s, cy + 12, liftR, false);
    } else {
      const spreadX = isAtk ? 8.0 : isDiag ? 7.0 : 5.8;
      const strideYOff = isWalk || isRun ? stride * 0.25 : 0;
      drawBoot(cx - spreadX, cy + 12 + strideYOff, liftL, stride > 2);
      drawBoot(cx + spreadX, cy + 12 - strideYOff, liftR, stride < -2);
    }

    // 6. Flowing Curved Anime Coat Skirt / Tassets (no square slabs!)
    const coatGrad = ctx.createLinearGradient(cx, cy - 12, cx, cy + 28);
    coatGrad.addColorStop(0, spec.coatTop);
    coatGrad.addColorStop(0.55, spec.coatMid);
    coatGrad.addColorStop(1, spec.coatBot);

    if (isSide) {
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 8);
      ctx.quadraticCurveTo(cx + 8, cy - 8, cx + 9, cy - 7);
      ctx.quadraticCurveTo(cx + 12 - hSign * (3 + flare * 0.6), cy + 12, cx + 12 - hSign * (5 + flare), cy + 25);
      ctx.quadraticCurveTo(cx + hSign * 2, cy + 21, cx - 10 - hSign * (3 + flare), cy + 24);
      ctx.quadraticCurveTo(cx - 10, cy + 8, cx - 8, cy - 8);
      ctx.closePath();
      ctx.fillStyle = coatGrad;
      ctx.fill();
      ctx.strokeStyle = spec.trim;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx - 7 - hSign * (2 + flare * 0.4), cy + 18);
      ctx.quadraticCurveTo(cx, cy + 20, cx + 9 - hSign * (4 + flare * 0.8), cy + 22);
      ctx.stroke();
    } else {
      // Left sweeping coattail
      ctx.beginPath();
      ctx.moveTo(cx - 8.5, cy - 8);
      ctx.lineTo(cx - 1.8, cy - 8);
      ctx.quadraticCurveTo(cx - 2.4, cy + 9, cx - 3.2, cy + 19);
      ctx.quadraticCurveTo(cx - 10 - flare * 0.4, cy + 23, cx - 18.5 - flare, cy + 24.5);
      ctx.quadraticCurveTo(cx - 14.5 - flare * 0.3, cy + 10, cx - 10.5, cy + 1);
      ctx.closePath();
      ctx.fillStyle = coatGrad;
      ctx.fill();

      // Right sweeping coattail
      ctx.beginPath();
      ctx.moveTo(cx + 1.8, cy - 8);
      ctx.lineTo(cx + 8.5, cy - 8);
      ctx.lineTo(cx + 10.5, cy + 1);
      ctx.quadraticCurveTo(cx + 14.5 + flare * 0.3, cy + 10, cx + 18.5 + flare, cy + 24.5);
      ctx.quadraticCurveTo(cx + 10 + flare * 0.4, cy + 23, cx + 3.2, cy + 19);
      ctx.quadraticCurveTo(cx + 2.4, cy + 9, cx + 1.8, cy - 8);
      ctx.closePath();
      ctx.fillStyle = coatGrad;
      ctx.fill();

      // Inner contrasting lining flash + crisp curved trim piping
      ctx.strokeStyle = spec.lining;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(cx - 16 - flare * 0.85, cy + 22.5);
      ctx.quadraticCurveTo(cx - 9 - flare * 0.3, cy + 21, cx - 4, cy + 18);
      ctx.moveTo(cx + 16 + flare * 0.85, cy + 22.5);
      ctx.quadraticCurveTo(cx + 9 + flare * 0.3, cy + 21, cx + 4, cy + 18);
      ctx.stroke();

      ctx.strokeStyle = spec.trim;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cx - 11.5, cy + 4);
      ctx.quadraticCurveTo(cx - 14.5 - flare * 0.5, cy + 14, cx - 17.5 - flare, cy + 23);
      ctx.moveTo(cx + 11.5, cy + 4);
      ctx.quadraticCurveTo(cx + 14.5 + flare * 0.5, cy + 14, cx + 17.5 + flare, cy + 23);
      ctx.stroke();

      // Draped coattail fabric fold shadow creases + specular hem stitches
      ctx.strokeStyle = 'rgba(7, 10, 20, 0.52)';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(cx - 6.8, cy + 8);
      ctx.quadraticCurveTo(cx - 9.5 - flare * 0.35, cy + 15, cx - 11.5 - flare * 0.55, cy + 20.5);
      ctx.moveTo(cx + 6.8, cy + 8);
      ctx.quadraticCurveTo(cx + 9.5 + flare * 0.35, cy + 15, cx + 11.5 + flare * 0.55, cy + 20.5);
      ctx.stroke();
      pxDot(ctx, cx - 13 - flare * 0.5, cy + 18, 2, 1, spec.trim);
      pxDot(ctx, cx + 11 + flare * 0.5, cy + 18, 2, 1, spec.trim);
    }

    // 7. Athletic Broad-Shouldered Masculine Torso + Cel-Shaded Chest / Armor / Belt
    const torsoTwist = isWalk || isRun ? stride * 0.16 : isAtk && atkPhase === 1 ? hSign * 2.5 : 0;
    const tx = cx + (isDiag ? hSign * 1.8 : 0) + torsoTwist * 0.4;

    ctx.beginPath();
    ctx.moveTo(tx - 12.2, cy - 11.2);
    ctx.quadraticCurveTo(tx, cy - 12.8, tx + 12.2, cy - 11.2);
    ctx.quadraticCurveTo(tx + 10.6, cy - 1, tx + 8.6, cy + 8.5);
    ctx.quadraticCurveTo(tx, cy + 10.5, tx - 8.6, cy + 8.5);
    ctx.quadraticCurveTo(tx - 10.6, cy - 1, tx - 12.2, cy - 11.2);
    ctx.closePath();
    ctx.fillStyle = coatGrad;
    ctx.fill();
    ctx.strokeStyle = spec.seam;
    ctx.lineWidth = 0.95;
    ctx.stroke();

    // Subtle chest pectoral / rib shading line for masculine build
    if (!facingUp && !spec.hasArmorPlates) {
      ctx.strokeStyle = 'rgba(8, 10, 20, 0.35)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(tx - 8.5, cy - 3.5);
      ctx.quadraticCurveTo(tx - 4.2, cy - 1.8, tx - 0.8, cy - 3.5);
      ctx.moveTo(tx + 8.5, cy - 3.5);
      ctx.quadraticCurveTo(tx + 4.2, cy - 1.8, tx + 0.8, cy - 3.5);
      ctx.stroke();
    }

    if (facingUp) {
      if (spec.hasCape) {
        const capeLen = spec.capeLong ? 30 : 22;
        ctx.beginPath();
        ctx.moveTo(tx - 11, cy - 10);
        ctx.quadraticCurveTo(tx, cy - 11, tx + 11, cy - 10);
        ctx.quadraticCurveTo(tx + 15 + flare * 0.4, cy + capeLen * 0.6, tx + 15 + flare * 0.5, cy + capeLen);
        ctx.quadraticCurveTo(tx, cy + capeLen - 4, tx - 15 - flare * 0.5, cy + capeLen);
        ctx.quadraticCurveTo(tx - 15 - flare * 0.4, cy + capeLen * 0.6, tx - 11, cy - 10);
        ctx.closePath();
        ctx.fillStyle = spec.coatTop;
        ctx.fill();
        ctx.strokeStyle = spec.trim;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(tx - 8, cy - 4);
        ctx.quadraticCurveTo(tx, cy - 1, tx + 8, cy - 4);
        ctx.stroke();
        pxGlint(ctx, tx, cy + 3, 2, spec.accent);
      } else {
        ctx.strokeStyle = spec.accent;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx - 7, cy - 9);
        ctx.quadraticCurveTo(tx, cy, tx + 7, cy + 7);
        ctx.stroke();
      }
    } else if (spec.hasArmorPlates) {
      const pGrad = ctx.createLinearGradient(tx - 9, cy - 10, tx + 9, cy + 7);
      pGrad.addColorStop(0, spec.pauldronLight);
      pGrad.addColorStop(1, spec.pauldronDark);
      ctx.beginPath();
      ctx.moveTo(tx - 9.2, cy - 9.5);
      ctx.quadraticCurveTo(tx, cy - 10.5, tx + 9.2, cy - 9.5);
      ctx.quadraticCurveTo(tx + 8.5, cy + 3, tx, cy + 8.2);
      ctx.quadraticCurveTo(tx - 8.5, cy + 3, tx - 9.2, cy - 9.5);
      ctx.closePath();
      ctx.fillStyle = pGrad;
      ctx.fill();
      ctx.strokeStyle = spec.seam;
      ctx.lineWidth = 1.0;
      ctx.stroke();
      // Engraved filigree chest V-seam + segmented abdominal plate lines + rivets
      ctx.strokeStyle = spec.trim;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(tx - 6.5, cy - 5.5);
      ctx.lineTo(tx, cy + 2.5);
      ctx.lineTo(tx + 6.5, cy - 5.5);
      ctx.stroke();
      pxDot(ctx, tx - 6, cy - 7, 3, 1, '#ffffff');
      pxDot(ctx, tx + 3, cy - 7, 2, 1, '#ffffff');
      pxDot(ctx, tx - 7, cy - 8, 1, 1, spec.trim);
      pxDot(ctx, tx + 6, cy - 8, 1, 1, spec.trim);
      fillEllipse(ctx, tx, cy - 2, 3.3, 4.1, spec.glow, ink, 1.0);
      pxDot(ctx, tx - 1, cy - 4, 1, 2, '#ffffff');
    } else {
      // Anime jacket V-lapel, inner crimson/accent shirt fold, collar rivets & crossed harness buckles
      ctx.beginPath();
      ctx.moveTo(tx - 5.0, cy - 10);
      ctx.lineTo(tx, cy + 2);
      ctx.lineTo(tx + 5.0, cy - 10);
      ctx.closePath();
      ctx.fillStyle = '#0c0f1d';
      ctx.fill();

      // Contrasting lapel piping & inner shirt V-collar
      ctx.strokeStyle = spec.lining;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(tx - 5.2, cy - 9.2);
      ctx.lineTo(tx, cy + 1.5);
      ctx.lineTo(tx + 5.2, cy - 9.2);
      ctx.stroke();

      ctx.strokeStyle = spec.accent;
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx - 6.8, cy - 8);
      ctx.quadraticCurveTo(tx, cy - 1, tx + 6.5, cy + 5.5);
      ctx.moveTo(tx + 6.8, cy - 8);
      ctx.quadraticCurveTo(tx, cy - 1, tx - 6.5, cy + 5.5);
      ctx.stroke();
      // Vertical jacket seams, collar studs & harness brass buckle
      pxDot(ctx, tx - 7, cy - 7, 2, 1, '#f8fafc');
      pxDot(ctx, tx + 5, cy - 7, 2, 1, '#f8fafc');
      pxDot(ctx, tx - 5, cy - 3, 1, 6, spec.seam);
      pxDot(ctx, tx + 4, cy - 3, 1, 6, spec.seam);
      pxDot(ctx, tx - 1, cy - 2, 3, 2, '#facc15');
      pxDot(ctx, tx, cy - 2, 1, 1, '#ffffff');
    }

    if (!facingUp) {
      // Contoured anime waist belt + ornate buckle emblem + riveted leather pouches
      ctx.beginPath();
      ctx.moveTo(tx - 8.4, cy + 4.8);
      ctx.quadraticCurveTo(tx, cy + 7.2, tx + 8.4, cy + 4.8);
      ctx.lineTo(tx + 8.0, cy + 8.8);
      ctx.quadraticCurveTo(tx, cy + 10.8, tx - 8.0, cy + 8.8);
      ctx.closePath();
      ctx.fillStyle = '#1b1824';
      ctx.fill();
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      fillEllipse(ctx, tx, cy + 7.6, 3.2, 2.7, spec.trim, ink, 0.95);
      pxDot(ctx, tx - 1, cy + 7, 2, 2, spec.glow);
      pxDot(ctx, tx - 5, cy + 7, 1, 1, '#facc15');
      pxDot(ctx, tx + 4, cy + 7, 1, 1, '#facc15');
      fillEllipse(ctx, tx - 7.6, cy + 8.5, 2.2, 2.8, '#78350f', ink, 0.85);
      pxDot(ctx, tx - 8, cy + 7, 2, 1, '#d97706');
      fillEllipse(ctx, tx + 7.6, cy + 8.5, 2.2, 2.8, '#78350f', ink, 0.85);
      pxDot(ctx, tx + 7, cy + 7, 2, 1, '#d97706');

      if (cfg.hasAmulet) {
        fillEllipse(ctx, tx, cy - 4, 2.9, 3.5, '#38bdf8', '#fde047', 1.1);
      }
    }

    // 8. Curved Shoulder Pauldrons
    const drawPauldron = (pxPos: number, pyPos: number, flip: boolean) => {
      const pGrad = ctx.createLinearGradient(pxPos - 6, pyPos - 5, pxPos + 6, pyPos + 6);
      pGrad.addColorStop(0, spec.pauldronLight);
      pGrad.addColorStop(1, spec.pauldronDark);
      const scaleM = spec.hasArmorPlates ? 1.16 : 0.95;
      if (spec.hasSpikes) {
        ctx.beginPath();
        ctx.moveTo(pxPos - 7, pyPos + 2);
        ctx.quadraticCurveTo(pxPos - 9, pyPos - 8, pxPos - 1, pyPos - 5);
        ctx.quadraticCurveTo(pxPos + 5, pyPos - 7, pxPos + 7, pyPos + 2);
        ctx.quadraticCurveTo(pxPos + (flip ? -2 : 2), pyPos + 5, pxPos - 7, pyPos + 2);
        ctx.closePath();
      } else {
        ctx.beginPath();
        ctx.moveTo(pxPos - 6.8 * scaleM, pyPos + 2);
        ctx.quadraticCurveTo(pxPos, pyPos - 7 * scaleM, pxPos + 6.8 * scaleM, pyPos + 2);
        ctx.quadraticCurveTo(pxPos + (flip ? -1.5 : 1.5), pyPos + 5.2, pxPos - 6.8 * scaleM, pyPos + 2);
        ctx.closePath();
      }
      ctx.fillStyle = pGrad;
      ctx.fill();
      ctx.strokeStyle = spec.seam;
      ctx.lineWidth = 0.95;
      ctx.stroke();
      pxDot(ctx, pxPos - 2, pyPos - 3, 3, 1, '#ffffff');
      fillEllipse(ctx, pxPos, pyPos - 0.2, 1.9, 1.5, spec.accent);
    };

    if (isSide) {
      drawPauldron(tx + hSign * 2, cy - 8.5, facingLeft);
    } else {
      drawPauldron(tx - 12.6, cy - 8.5, true);
      drawPauldron(tx + 12.6, cy - 8.5, false);
    }

    // 9. Layered Anime Scarf Collar with Cloth Folds & Metallic Clasp
    const scarfGrad = ctx.createLinearGradient(tx - 11, cy - 14, tx + 11, cy - 5);
    scarfGrad.addColorStop(0, spec.scarfTop);
    scarfGrad.addColorStop(1, spec.scarfBot);
    ctx.beginPath();
    ctx.moveTo(tx - 11.6, cy - 12.5);
    ctx.quadraticCurveTo(tx, cy - 9.0, tx + 11.6, cy - 12.5);
    ctx.quadraticCurveTo(tx + 12.8, cy - 8.2, tx + 9.6, cy - 5.6);
    ctx.quadraticCurveTo(tx, cy - 3.6, tx - 9.6, cy - 5.6);
    ctx.quadraticCurveTo(tx - 12.8, cy - 8.2, tx - 11.6, cy - 12.5);
    ctx.closePath();
    ctx.fillStyle = scarfGrad;
    ctx.fill();
    ctx.strokeStyle = spec.scarfSeam;
    ctx.lineWidth = 1.0;
    ctx.stroke();
    ctx.strokeStyle = spec.scarfSeam;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(tx - 8, cy - 8.8);
    ctx.quadraticCurveTo(tx - 2, cy - 6.4, tx + 6, cy - 8.2);
    ctx.moveTo(tx - 5, cy - 6.4);
    ctx.quadraticCurveTo(tx + 2, cy - 4.8, tx + 8, cy - 6.8);
    ctx.stroke();
    pxDot(ctx, tx - 7, cy - 11, 4, 1, spec.scarfHi);
    pxDot(ctx, tx + 3, cy - 11, 3, 1, spec.scarfHi);
    if (!facingUp) {
      fillEllipse(ctx, tx, cy - 6.8, 1.8, 1.8, '#facc15', ink, 0.7);
      pxDot(ctx, tx - 1, cy - 7, 1, 1, '#ffffff');
    }

        // 10. Bespoke Realistic Pixel-Detailed Hand-Held Weapons (multi-tone steel, hardwood, leather, parchment & crystal)
        const drawEquippedWeapon = (
          hx: number,
          hy: number,
          angle: number,
          isOffHand = false,
          slashBoost = false
        ) => {
          ctx.save();
          ctx.translate(hx, hy);
          ctx.rotate(angle);
          const cat = cfg.weaponCategory;
          const wSpec = getWeaponDesignSpec(cfg.weaponId, cat).design;

          if (cat === 'Espadas Duplas') {
            const bladeMain = isOffHand ? wSpec.secondaryHex : wSpec.primaryHex;
            const coreCol = isOffHand ? '#fbcfe8' : wSpec.edgeHex;
            const rimCol = isOffHand ? '#581c87' : '#0c4a6e';
            const len = slashBoost ? 41 : 34;

            const bGrad = ctx.createLinearGradient(0, -3.5, 0, 3.5);
            bGrad.addColorStop(0, coreCol);
            bGrad.addColorStop(0.48, bladeMain);
            bGrad.addColorStop(1, rimCol);

            ctx.beginPath();
            ctx.moveTo(0, -2.9);
            ctx.lineTo(len * 0.72, -3.6);
            ctx.lineTo(len + 2.8, 0);
            ctx.lineTo(len * 0.72, 3.3);
            ctx.lineTo(0, 2.6);
            ctx.closePath();
            ctx.fillStyle = bGrad;
            ctx.fill();
            ctx.strokeStyle = '#090d16';
            ctx.lineWidth = 0.85;
            ctx.stroke();

            pxDot(ctx, 2.5, -0.6, Math.max(8, len * 0.68), 1.4, '#ffffff');
            pxDot(ctx, 5.0, 0.7, Math.max(5, len * 0.45), 1, isOffHand ? '#c084fc' : '#38bdf8');
            pxGlint(ctx, len - 5, -1.2, 1.3, '#ffffff');

            ctx.beginPath();
            ctx.moveTo(-2.5, -5.8);
            ctx.lineTo(2.4, -3.2);
            ctx.lineTo(1.2, 0);
            ctx.lineTo(2.4, 3.2);
            ctx.lineTo(-2.5, 5.8);
            ctx.lineTo(-4.0, 4.0);
            ctx.lineTo(-4.0, -4.0);
            ctx.closePath();
            ctx.fillStyle = '#e2e8f0';
            ctx.fill();
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 0.8;
            ctx.stroke();
            pxDot(ctx, -1.6, -0.8, 2, 2, isOffHand ? '#f43f5e' : '#38bdf8');

            drawTaperedLimb(ctx, -3.5, 0, -9.2, 0, 1.8, 1.4, 0, 0, wSpec.hiltHex, '#090d16', 0.7);
            pxDot(ctx, -6.5, -1, 1, 2, '#94a3b8');
            fillEllipse(ctx, -10.2, 0, 1.9, 1.9, isOffHand ? wSpec.pommelGemHex : '#38bdf8', '#0f172a', 0.7);
          } else if (cat === 'Armas Espirituais') {
            const bladeCol = isOffHand ? wSpec.secondaryHex : wSpec.primaryHex;
            const len = slashBoost ? 42 : 35;

            const sGrad = ctx.createLinearGradient(0, -5, 0, 5);
            sGrad.addColorStop(0, '#ffffff');
            sGrad.addColorStop(0.5, bladeCol);
            sGrad.addColorStop(1, isOffHand ? '#581c87' : '#92400e');

            ctx.beginPath();
            ctx.moveTo(-1, -3.5);
            ctx.quadraticCurveTo(len * 0.42, -5.9, len * 0.82, -2.5);
            ctx.lineTo(len + 3.2, 0);
            ctx.lineTo(len * 0.82, 2.5);
            ctx.quadraticCurveTo(len * 0.42, 5.3, -1, 3.3);
            ctx.closePath();
            ctx.fillStyle = sGrad;
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(2, -1.3);
            ctx.quadraticCurveTo(len * 0.55, -2.2, len - 1, 0);
            ctx.quadraticCurveTo(len * 0.55, 2.0, 2, 1.3);
            ctx.closePath();
            ctx.fillStyle = '#ffffff';
            ctx.fill();

            drawPolygon(
              ctx,
              [
                [-1, -2],
                [-6, -7.2],
                [2.5, -4.5],
                [3, 0],
                [2.5, 4.5],
                [-6, 7.2],
                [-1, 2],
              ],
              '#fef08a',
              '#92400e',
              0.8
            );
            ctx.strokeStyle = isOffHand ? '#f0abfc' : '#fde047';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.arc(-6.2, 0, 3.6, 0, Math.PI * 2);
            ctx.stroke();
            pxGlint(ctx, len * 0.65, -3.6, 1.2, '#ffffff');
          } else if (cat === 'Lâminas Mágicas') {
            const len = slashBoost ? 40 : 33;
            const mainC = isOffHand ? wSpec.secondaryHex : wSpec.primaryHex;
            const mGrad = ctx.createLinearGradient(0, -5, 0, 5);
            mGrad.addColorStop(0, wSpec.edgeHex);
            mGrad.addColorStop(0.5, mainC);
            mGrad.addColorStop(1, '#1e1b4b');

            ctx.beginPath();
            ctx.moveTo(0, -2.6);
            ctx.quadraticCurveTo(len * 0.35, -5.8, len * 0.65, -2.2);
            ctx.quadraticCurveTo(len * 0.85, -4.2, len + 2, -0.5);
            ctx.quadraticCurveTo(len * 0.72, 3.8, len * 0.45, 2.0);
            ctx.quadraticCurveTo(len * 0.22, 4.2, 0, 2.6);
            ctx.closePath();
            ctx.fillStyle = mGrad;
            ctx.fill();
            ctx.strokeStyle = '#312e81';
            ctx.lineWidth = 0.85;
            ctx.stroke();

            pxDot(ctx, 4, -1.2, len * 0.62, 1.5, wSpec.edgeHex);
            pxGlint(ctx, len - 3, -1, 1.2, '#f5d0fe');

            ctx.strokeStyle = isOffHand ? '#e879f9' : '#38bdf8';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
            ctx.stroke();
            fillEllipse(ctx, -1.2, 0, 2.2, 5.2, '#facc15', '#78350f', 0.85);
            drawTaperedLimb(ctx, -2.6, 0, -8.2, 0, 1.6, 1.3, 0, 0, wSpec.hiltHex);
            pxDot(ctx, -9.4, -1, 2, 2, wSpec.pommelGemHex);
          } else if (cat === 'Katana') {
            if (isOffHand) {
              ctx.restore();
              return;
            }
            const len = slashBoost ? 47 : 41;
            const kGrad = ctx.createLinearGradient(0, -3.5, 0, 2.5);
            kGrad.addColorStop(0, '#475569');
            kGrad.addColorStop(0.45, '#f8fafc');
            kGrad.addColorStop(1, '#bae6fd');

            ctx.beginPath();
            ctx.moveTo(0, -1.8);
            ctx.quadraticCurveTo(len * 0.55, -2.2, len, -5.8);
            ctx.lineTo(len - 2.6, 0.7);
            ctx.quadraticCurveTo(len * 0.52, 1.6, 0, 1.6);
            ctx.closePath();
            ctx.fillStyle = kGrad;
            ctx.fill();
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 0.85;
            ctx.stroke();

            pxDot(ctx, 2, -1.8, len * 0.72, 1, '#334155');
            for (let hxStep = 4; hxStep < len - 6; hxStep += 4) {
              pxDot(ctx, hxStep, -0.3 - (hxStep / len) * 2.2, 3, 1, wSpec.secondaryHex);
            }
            pxGlint(ctx, len - 4, -3.0, 1.1, '#ffffff');

            pxDot(ctx, 0, -2.0, 3.2, 3.8, '#facc15');
            fillEllipse(ctx, -1.5, 0, 2.2, 5.6, '#f59e0b', '#451a03', 0.9);
            drawTaperedLimb(ctx, -2.6, 0, -12.5, 0, 1.8, 1.5, 0, 0, wSpec.hiltHex, '#090d16', 0.7);
            for (let txp = -11; txp <= -4; txp += 2) {
              pxDot(ctx, txp, -0.8, 1, 1.6, '#38bdf8');
            }
            pxDot(ctx, -13.6, -1.2, 2.2, 2.4, '#facc15');
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(-13, 1);
            ctx.quadraticCurveTo(-15, 4.8, -17, 3.5);
            ctx.stroke();
          } else if (cat === 'Espadão') {
            if (isOffHand) {
              ctx.restore();
              return;
            }
            // Massive realistic two-handed forged steel Claymore with faceted bevel & molten fuller
            const len = slashBoost ? 52 : 45;
            const steelUpper = ctx.createLinearGradient(0, -6.5, 0, 0);
            steelUpper.addColorStop(0, '#ffffff');
            steelUpper.addColorStop(0.55, '#cbd5e1');
            steelUpper.addColorStop(1, '#64748b');
            const steelLower = ctx.createLinearGradient(0, 0, 0, 6.5);
            steelLower.addColorStop(0, '#94a3b8');
            steelLower.addColorStop(1, '#334155');

            ctx.beginPath();
            ctx.moveTo(0, -6.2);
            ctx.lineTo(8, -6.2);
            ctx.lineTo(9.5, -4.0);
            ctx.lineTo(11.5, -6.4);
            ctx.lineTo(len * 0.78, -6.0);
            ctx.lineTo(len + 3.0, 0);
            ctx.lineTo(len * 0.78, 6.0);
            ctx.lineTo(11.5, 6.4);
            ctx.lineTo(9.5, 4.0);
            ctx.lineTo(8, 6.2);
            ctx.lineTo(0, 6.2);
            ctx.closePath();
            ctx.fillStyle = steelUpper;
            ctx.fill();

            // Lower beveled facet for 3D chisel edge depth
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(len + 2.5, 0);
            ctx.lineTo(len * 0.78, 5.8);
            ctx.lineTo(11.5, 6.1);
            ctx.lineTo(9.5, 3.9);
            ctx.lineTo(8, 5.8);
            ctx.lineTo(0, 5.8);
            ctx.closePath();
            ctx.fillStyle = steelLower;
            ctx.fill();

            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.05;
            ctx.beginPath();
            ctx.moveTo(0, -6.2);
            ctx.lineTo(8, -6.2);
            ctx.lineTo(9.5, -4.0);
            ctx.lineTo(11.5, -6.4);
            ctx.lineTo(len * 0.78, -6.0);
            ctx.lineTo(len + 3.0, 0);
            ctx.lineTo(len * 0.78, 6.0);
            ctx.lineTo(11.5, 6.4);
            ctx.lineTo(9.5, 4.0);
            ctx.lineTo(8, 6.2);
            ctx.lineTo(0, 6.2);
            ctx.closePath();
            ctx.stroke();

            // Specular central spine & glowing molten-amber fuller channel
            ctx.fillStyle = '#78350f';
            ctx.fillRect(3, -1.8, len - 13, 3.6);
            ctx.fillStyle = wSpec.secondaryHex;
            ctx.fillRect(4, -1.1, len - 15, 2.2);
            pxDot(ctx, 7, -0.4, len - 19, 1, '#fef9c3');

            // Winged forged-brass crossguard + ruby jewel + leather two-handed grip + weighted pommel
            drawPolygon(
              ctx,
              [
                [-2.2, -10.0],
                [3.6, -6.0],
                [2.2, 0],
                [3.6, 6.0],
                [-2.2, 10.0],
                [-4.6, 6.8],
                [-4.6, -6.8],
              ],
              '#f59e0b',
              '#451a03',
              1.0
            );
            fillEllipse(ctx, -0.6, 0, 2.3, 2.3, '#ef4444', '#fef08a', 0.75);
            drawTaperedLimb(ctx, -3.5, 0, -14.5, 0, 2.3, 1.9, 0, 0, '#451a03', '#090d16', 0.85);
            pxDot(ctx, -9, -1.6, 2.5, 3.2, '#d97706');
            fillEllipse(ctx, -15.8, 0, 2.8, 2.8, wSpec.pommelGemHex, '#451a03', 0.85);
          } else if (cat === 'Lança') {
            if (isOffHand) {
              ctx.restore();
              return;
            }
            // Full-scale realistic Dragon Spear polearm with grained ashwood shaft, brass ferrules, silk pennant & steel-crimson head
            const len = slashBoost ? 58 : 49;
            const shaftGrad = ctx.createLinearGradient(0, -2, 0, 2);
            shaftGrad.addColorStop(0, '#b45309');
            shaftGrad.addColorStop(0.5, wSpec.hiltHex);
            shaftGrad.addColorStop(1, '#271005');
            drawTaperedLimb(ctx, -20, 0, len - 17, 0, 2.0, 1.6, 0, 0, shaftGrad, '#1c0a03', 0.75);

            // Iron butt spike & brass shaft rings
            drawPolygon(ctx, [[-20, -1.5], [-24, 0], [-20, 1.5]], '#cbd5e1', '#1e293b', 0.7);
            pxDot(ctx, -15, -1.8, 3, 3.6, '#facc15');
            pxDot(ctx, -2, -1.9, 3, 3.8, '#facc15');
            pxDot(ctx, 14, -1.7, 3, 3.4, '#facc15');

            // Fluttering multi-tail Crimson Silk Pennant
            ctx.beginPath();
            ctx.moveTo(len - 20, 1.2);
            ctx.quadraticCurveTo(len - 25, 10.0, len - 37, 7.2);
            ctx.lineTo(len - 31, 4.0);
            ctx.lineTo(len - 38, 2.4);
            ctx.quadraticCurveTo(len - 26, 2.6, len - 19, 1.5);
            ctx.closePath();
            ctx.fillStyle = wSpec.primaryHex;
            ctx.fill();
            pxDot(ctx, len - 31, 4.8, 6, 1, '#fef08a');

            // Golden Dragon Flange guard
            drawPolygon(
              ctx,
              [
                [len - 21, -6.0],
                [len - 16, -2.6],
                [len - 16, 2.6],
                [len - 21, 6.0],
                [len - 18.5, 0],
              ],
              '#facc15',
              '#78350f',
              0.85
            );

            // Faceted Blazing Spearhead
            const tipGrad = ctx.createLinearGradient(len - 18, -5, len - 18, 5);
            tipGrad.addColorStop(0, '#fca5a5');
            tipGrad.addColorStop(0.45, wSpec.primaryHex);
            tipGrad.addColorStop(1, '#7f1d1d');
            ctx.beginPath();
            ctx.moveTo(len - 18, -5.2);
            ctx.lineTo(len - 10, -4.0);
            ctx.lineTo(len + 3, 0);
            ctx.lineTo(len - 10, 4.0);
            ctx.lineTo(len - 18, 5.2);
            ctx.closePath();
            ctx.fillStyle = tipGrad;
            ctx.fill();
            ctx.strokeStyle = '#450a0a';
            ctx.lineWidth = 0.85;
            ctx.stroke();
            drawPolygon(
              ctx,
              [
                [len - 16, -1.8],
                [len - 1, 0],
                [len - 16, 1.8],
              ],
              wSpec.edgeHex
            );
            pxGlint(ctx, len - 5, -0.5, 1.1, '#ffffff');
          } else if (cat === 'Cajado Arcano') {
            if (isOffHand) {
              ctx.restore();
              return;
            }
            // Full tall Mage's Staff (-22 .. +41 = 63px): carved walnut shaft, iron butt ferrule, leather grip, gold cradle & glowing sapphire crystal!
            const len = 41;
            const woodGrad = ctx.createLinearGradient(0, -2.5, 0, 2.5);
            woodGrad.addColorStop(0, '#b45309');
            woodGrad.addColorStop(0.5, '#78350f');
            woodGrad.addColorStop(1, '#3b1806');

            drawTaperedLimb(ctx, -22, 0, len - 11, 0, 2.2, 1.9, 0, 0, woodGrad, '#1c1008', 0.85);
            // Iron-shod base ferrule + brass mid-bands + wrapped leather grip around hand origin
            drawPolygon(ctx, [[-22, -1.8], [-26, 0], [-22, 1.8]], '#cbd5e1', '#1e293b', 0.75);
            pxDot(ctx, -4, -2.1, 8, 4.2, '#451a03'); // leather grip sleeve
            pxDot(ctx, -18, -1.9, 3, 3.8, '#facc15');
            pxDot(ctx, 8, -1.9, 3, 3.8, '#facc15');
            pxDot(ctx, 20, -2.0, 3.2, 4.0, '#facc15');

            // Flowing cyan silk tassel beneath head cradle
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(len - 13, 1.8);
            ctx.quadraticCurveTo(len - 17, 9.0, len - 23, 7.2);
            ctx.stroke();

            // Sculpted Gold Filigree Cradle & Twin Crescent Prongs
            fillEllipse(ctx, len - 11, 0, 3.5, 4.8, '#facc15', '#78350f', 0.95);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.85;
            ctx.beginPath();
            ctx.moveTo(len - 10, -4.0);
            ctx.quadraticCurveTo(len - 1, -8.8, len + 3.5, -3.2);
            ctx.moveTo(len - 10, 4.0);
            ctx.quadraticCurveTo(len - 1, 8.8, len + 3.5, 3.2);
            ctx.stroke();

            // Orbiting Arcane Halo + Faceted Sapphire Crystal Orb
            ctx.strokeStyle = 'rgba(186, 230, 253, 0.9)';
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.ellipse(len - 1.5, 0, 7.2, 3.8, 0.45, 0, Math.PI * 2);
            ctx.stroke();

            const orbGrad = ctx.createRadialGradient(len - 3, -1.5, 1, len - 1.5, 0, 6);
            orbGrad.addColorStop(0, '#ffffff');
            orbGrad.addColorStop(0.45, wSpec.secondaryHex);
            orbGrad.addColorStop(1, '#0369a1');
            fillEllipse(ctx, len - 1.5, 0, 5.6, 5.6, orbGrad, '#e0f2fe', 1.1);
            pxGlint(ctx, len - 1.5, 0, 1.6, '#ffffff');
          } else if (cat === 'Grimório') {
            if (isOffHand) {
              // Realistic Open Leather-Bound Spellbook with gilded clasps, shaded parchment pages, inked runes & crimson ribbon!
              ctx.rotate(-angle);
              const pageLift = slashBoost ? 1.5 : 0;

              // Outer deep crimson leather cover & brass corner brackets
              ctx.beginPath();
              ctx.moveTo(-10.5, -8.5 - pageLift);
              ctx.quadraticCurveTo(0, -7.2, 10.5, -8.5 - pageLift);
              ctx.lineTo(11.5, 7.8);
              ctx.quadraticCurveTo(0, 9.6, -11.5, 7.8);
              ctx.closePath();
              const covGrad = ctx.createLinearGradient(-11, -8, 11, 8);
              covGrad.addColorStop(0, '#991b1b');
              covGrad.addColorStop(0.5, '#7f1d1d');
              covGrad.addColorStop(1, '#450a0a');
              ctx.fillStyle = covGrad;
              ctx.fill();
              ctx.strokeStyle = '#facc15';
              ctx.lineWidth = 1.3;
              ctx.stroke();

              // Thick cream parchment page blocks (left + right open spreads)
              const pageGradL = ctx.createLinearGradient(-9.5, 0, 0, 0);
              pageGradL.addColorStop(0, '#fef3c7');
              pageGradL.addColorStop(0.85, '#fde68a');
              pageGradL.addColorStop(1, '#b45309');
              ctx.beginPath();
              ctx.moveTo(-9.2, -7.2 - pageLift);
              ctx.quadraticCurveTo(-4.5, -8.2 - pageLift, 0, -6.2);
              ctx.lineTo(0, 6.8);
              ctx.quadraticCurveTo(-4.5, 5.5, -9.8, 6.5);
              ctx.closePath();
              ctx.fillStyle = pageGradL;
              ctx.fill();

              const pageGradR = ctx.createLinearGradient(0, 0, 9.5, 0);
              pageGradR.addColorStop(0, '#b45309');
              pageGradR.addColorStop(0.15, '#fde68a');
              pageGradR.addColorStop(1, '#fffbeb');
              ctx.beginPath();
              ctx.moveTo(0, -6.2);
              ctx.quadraticCurveTo(4.5, -8.2 - pageLift, 9.2, -7.2 - pageLift);
              ctx.lineTo(9.8, 6.5);
              ctx.quadraticCurveTo(4.5, 5.5, 0, 6.8);
              ctx.closePath();
              ctx.fillStyle = pageGradR;
              ctx.fill();

              // Inked arcane script lines & glowing sigil circle on pages
              pxDot(ctx, -7.5, -4.5, 5.5, 1, '#6366f1');
              pxDot(ctx, -7.5, -2.0, 4.5, 1, '#4338ca');
              pxDot(ctx, -7.0, 0.5, 5.0, 1, '#6366f1');
              ctx.strokeStyle = '#6366f1';
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.arc(4.8, -0.5, 2.7, 0, Math.PI * 2);
              ctx.stroke();
              pxGlint(ctx, 4.8, -0.5, 1.3, slashBoost ? '#facc15' : '#38bdf8');

              // Brass corner mounts + dangling crimson silk bookmark ribbon
              pxDot(ctx, -11, -8.5, 2.5, 2.5, '#facc15');
              pxDot(ctx, 8.5, -8.5, 2.5, 2.5, '#facc15');
              pxDot(ctx, -11.5, 6.0, 2.5, 2.5, '#facc15');
              pxDot(ctx, 9.0, 6.0, 2.5, 2.5, '#facc15');
              ctx.strokeStyle = '#ef4444';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(0, 6.5);
              ctx.quadraticCurveTo(1.5, 11, -1.5, 13.5);
              ctx.stroke();
            } else {
              // Right hand channels luminous floating rune spark / arcane quill light
              ctx.strokeStyle = slashBoost ? '#facc15' : '#818cf8';
              ctx.lineWidth = 1.3;
              ctx.beginPath();
              ctx.arc(0, 0, slashBoost ? 6.5 : 4.2, 0, Math.PI * 2);
              ctx.stroke();
              pxGlint(ctx, 0, 0, slashBoost ? 3.0 : 2.0, '#e0e7ff');
            }
          } else if (cat === 'Espada e Escudo') {
            if (isOffHand) {
              ctx.rotate(-angle);
              const shGrad = ctx.createLinearGradient(-8, -10, 8, 12);
              shGrad.addColorStop(0, '#38bdf8');
              shGrad.addColorStop(0.55, wSpec.secondaryHex);
              shGrad.addColorStop(1, '#1e293b');
              ctx.beginPath();
              ctx.moveTo(-7.8, -9.6);
              ctx.quadraticCurveTo(0, -12.0, 7.8, -9.6);
              ctx.quadraticCurveTo(9.8, 2.2, 0, 12.6);
              ctx.quadraticCurveTo(-9.8, 2.2, -7.8, -9.6);
              ctx.closePath();
              ctx.fillStyle = shGrad;
              ctx.fill();
              ctx.strokeStyle = '#facc15';
              ctx.lineWidth = 1.7;
              ctx.stroke();

              ctx.strokeStyle = '#cbd5e1';
              ctx.lineWidth = 0.85;
              ctx.beginPath();
              ctx.moveTo(-5.8, -7.8);
              ctx.quadraticCurveTo(0, -9.6, 5.8, -7.8);
              ctx.quadraticCurveTo(7.4, 1.5, 0, 10.2);
              ctx.quadraticCurveTo(-7.4, 1.5, -5.8, -7.8);
              ctx.stroke();

              pxDot(ctx, -6, -8, 1.5, 1.5, '#fde047');
              pxDot(ctx, 4.5, -8, 1.5, 1.5, '#fde047');
              ctx.fillStyle = '#f8fafc';
              ctx.fillRect(-1.3, -7.2, 2.6, 14.5);
              ctx.fillRect(-5.6, -2.3, 11.2, 2.6);
              fillEllipse(ctx, 0, -1, 2.7, 2.7, '#facc15', '#78350f', 0.95);
              pxDot(ctx, -0.8, -1.8, 1.2, 1.2, '#ffffff');
            } else {
              const len = slashBoost ? 35 : 30;
              const swGrad = ctx.createLinearGradient(0, -3, 0, 3);
              swGrad.addColorStop(0, '#ffffff');
              swGrad.addColorStop(0.5, wSpec.primaryHex);
              swGrad.addColorStop(1, '#475569');
              ctx.beginPath();
              ctx.moveTo(0, -2.9);
              ctx.lineTo(len - 6, -2.9);
              ctx.lineTo(len + 1.5, 0);
              ctx.lineTo(len - 6, 2.9);
              ctx.lineTo(0, 2.9);
              ctx.closePath();
              ctx.fillStyle = swGrad;
              ctx.fill();
              ctx.strokeStyle = '#1e293b';
              ctx.lineWidth = 0.85;
              ctx.stroke();
              pxDot(ctx, 3, -0.4, len - 12, 1, '#334155');
              fillEllipse(ctx, -1.2, 0, 2.2, 5.6, '#facc15', '#78350f', 0.95);
              drawTaperedLimb(ctx, -2.5, 0, -8.5, 0, 1.7, 1.4, 0, 0, wSpec.hiltHex);
              fillEllipse(ctx, -9.5, 0, 2.0, 2.0, '#ef4444', '#facc15', 0.8);
            }
          } else if (cat === 'Arco') {
            if (!isOffHand) {
              // Ready wind arrow in right hand (skip during bow-draw release overlap if close to bow riser)
              if (slashBoost || Math.hypot(pose.weaponRX - pose.weaponLX, pose.weaponRY - pose.weaponLY) > 6) {
                const len = slashBoost ? 26 : 20;
                drawTaperedLimb(ctx, -2, 0, len - 5, 0, 1.2, 1.1, 0, 0, '#fef08a', '#78350f', 0.6);
                drawPolygon(ctx, [[-3, -3.2], [2, -1], [-1, 0], [2, 1], [-3, 3.2]], '#4ade80', '#14532d', 0.7);
                drawPolygon(ctx, [[len - 6, -3.6], [len + 2, 0], [len - 6, 3.6]], wSpec.primaryHex, '#052e16', 0.8);
              }
            } else {
              // Full realistic 40px laminated Walnut & Horn Recurve Bow with brass limb tips, taut bowstring & nocked arrow!
              const bowGrad = ctx.createLinearGradient(-10, -20, 4, 20);
              bowGrad.addColorStop(0, '#d97706');
              bowGrad.addColorStop(0.5, '#78350f');
              bowGrad.addColorStop(1, '#451a03');

              // Outer dark wood backing
              ctx.strokeStyle = '#271005';
              ctx.lineWidth = 5.0;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(4.5, -19.5);
              ctx.bezierCurveTo(-4.5, -16, -12, -8.5, -8.5, 0);
              ctx.bezierCurveTo(-12, 8.5, -4.5, 16, 4.5, 19.5);
              ctx.stroke();

              // Inner warm laminated wood & gold belly
              ctx.strokeStyle = bowGrad;
              ctx.lineWidth = 3.2;
              ctx.beginPath();
              ctx.moveTo(4.5, -19.5);
              ctx.bezierCurveTo(-4.5, -16, -12, -8.5, -8.5, 0);
              ctx.bezierCurveTo(-12, 8.5, -4.5, 16, 4.5, 19.5);
              ctx.stroke();

              // Brass horn tips & sculpted leather grip riser
              pxDot(ctx, 2.5, -20.5, 3.5, 3.5, '#facc15');
              pxDot(ctx, 2.5, 17.5, 3.5, 3.5, '#facc15');
              fillEllipse(ctx, -8.5, 0, 3.0, 4.8, '#22c55e', '#14532d', 0.9);
              pxDot(ctx, -9.2, -1.5, 1.6, 3.0, '#bbf7d0');

              // Taut gleaming wind-infused bowstring
              const pullX = slashBoost ? -5.0 : 4.5;
              ctx.strokeStyle = '#e0f2fe';
              ctx.lineWidth = 1.25;
              ctx.beginPath();
              ctx.moveTo(4.6, -19.0);
              ctx.lineTo(pullX, 0);
              ctx.lineTo(4.6, 19.0);
              ctx.stroke();

              // Nocked wooden/emerald broadhead arrow resting on the bowstring & arrow shelf!
              drawTaperedLimb(ctx, pullX, 0, 18.0, 0, 1.1, 1.0, 0, 0, '#fef08a', '#78350f', 0.6);
              drawPolygon(
                ctx,
                [[pullX - 2.5, -2.8], [pullX + 2.5, -0.8], [pullX, 0], [pullX + 2.5, 0.8], [pullX - 2.5, 2.8]],
                '#4ade80',
                '#14532d',
                0.65
              );
              drawPolygon(ctx, [[15.0, -3.5], [22.5, 0], [15.0, 3.5]], '#e0f2fe', '#065f46', 0.75);
              pxDot(ctx, 18.0, -0.5, 2, 1, '#ffffff');
            }
          }
          ctx.restore();
        };

        const drawGauntletArm = (sx: number, sy: number, hx: number, hy: number) => {
          const mx = (sx + hx) * 0.5 + (sx < cx ? -1.8 : 1.8);
          const my = (sy + hy) * 0.5;
          drawTaperedLimb(ctx, sx, sy, mx, my, 4.1, 3.6, 0, 0, spec.coatTop, spec.seam, 0.9);
          drawTaperedLimb(ctx, mx, my, hx, hy, 3.6, 3.1, 0, 0, '#1e293b', ink, 0.9);
          pxDot(ctx, (mx + hx) * 0.5 - 1, (my + hy) * 0.5, 3, 1, spec.trim);
          fillEllipse(ctx, hx, hy, 3.0, 2.8, '#1e293b', ink, 0.85);
          pxDot(ctx, hx - 1, hy - 3, 2, 1, spec.trim);
          pxDot(ctx, hx - 1, hy - 1, 2, 1, '#94a3b8');
        };

        // Armored knuckle/thumb grip cap painted OVER the handle so Deoor realistically grips the shaft/hilt
        const drawGauntletGripOverlay = (hx: number, hy: number) => {
          fillEllipse(ctx, hx, hy, 2.5, 2.3, '#1e293b', ink, 0.75);
          pxDot(ctx, hx - 1.2, hy - 1.2, 2.4, 1.1, '#94a3b8');
          pxDot(ctx, hx - 0.8, hy + 0.5, 1.8, 1.0, spec.trim);
        };

        const shLX = isSide ? tx + hSign * 2 : tx - 12.4;
        const shRX = isSide ? tx + hSign * 2 : tx + 12.4;
        const shY = cy - 6.8;

        const animState: 'idle' | 'walk' | 'run' | 'atk1' | 'atk2' | 'atk3' | 'cast' | 'other' = isIdle
          ? 'idle'
          : isWalk
          ? 'walk'
          : isRun
          ? 'run'
          : isAtk1
          ? 'atk1'
          : isAtk2
          ? 'atk2'
          : isAtk3
          ? 'atk3'
          : isCast
          ? 'cast'
          : 'other';
        const animPhase = isIdle ? idlePhase : isWalk ? walkPhase : isRun ? runPhase : isAtk ? atkPhase : isCast ? castPhase : 0;

        const pose = resolveWeaponHandKinematics({
          weaponId: cfg.weaponId,
          category: cfg.weaponCategory,
          state: animState,
          phase: animPhase,
          stride,
          facingUp,
          facingLeft,
          isSide,
          hSign,
          tx,
          cy,
        });

        const isFloatingCategory =
          cfg.weaponCategory === 'Lâminas Mágicas' || cfg.weaponCategory === 'Armas Espirituais';

        if (!isSide) {
          drawGauntletArm(shLX, shY, pose.handLX, pose.handLY);
          drawGauntletArm(shRX, shY, pose.handRX, pose.handRY);
          if (facingUp) {
            // Back view: weapon in front of back/torso or held behind hands naturally
            drawEquippedWeapon(pose.weaponRX, pose.weaponRY, pose.rightAngle, false, pose.rightSlashBoost);
            drawEquippedWeapon(pose.weaponLX, pose.weaponLY, pose.leftAngle, true, pose.leftSlashBoost);
          } else {
            drawEquippedWeapon(pose.weaponRX, pose.weaponRY, pose.rightAngle, false, pose.rightSlashBoost);
            drawEquippedWeapon(pose.weaponLX, pose.weaponLY, pose.leftAngle, true, pose.leftSlashBoost);
            if (!isFloatingCategory) {
              if (cfg.weaponCategory !== 'Arco' && cfg.weaponCategory !== 'Grimório') {
                drawGauntletGripOverlay(pose.handRX, pose.handRY);
              }
              if (pose.isTwoHandedGrip || cfg.weaponCategory === 'Espadas Duplas' || cfg.weaponCategory === 'Arco') {
                drawGauntletGripOverlay(pose.handLX, pose.handLY);
              }
            }
          }
          if (pose.shieldInFront && !facingUp) {
            drawEquippedWeapon(pose.weaponLX, pose.weaponLY, pose.leftAngle, true, pose.leftSlashBoost);
          }
        } else {
          const sign = facingLeft ? -1 : 1;
          if (!pose.shieldInFront) {
            drawEquippedWeapon(pose.weaponLX, pose.weaponLY, pose.leftAngle, true, pose.leftSlashBoost);
          }
          drawGauntletArm(tx + sign * 2, shY, pose.handRX, pose.handRY);
          drawEquippedWeapon(pose.weaponRX, pose.weaponRY, pose.rightAngle, false, pose.rightSlashBoost);
          if (!isFloatingCategory && cfg.weaponCategory !== 'Arco' && cfg.weaponCategory !== 'Grimório') {
            drawGauntletGripOverlay(pose.handRX, pose.handRY);
          }
          if (pose.shieldInFront) {
            drawEquippedWeapon(pose.weaponLX, pose.weaponLY, pose.leftAngle, true, pose.leftSlashBoost);
          }
        }

    // 11. Chiseled Masculine Shonen Anime Head, Sharp Jaw, & Fierce Determined Eyes
    const headTilt = isRun ? hSign * 0.05 : isAtk && atkPhase === 1 ? hSign * 0.06 : isHurt ? -hSign * 0.08 : 0;
    const headX = tx;
    const headY = cy - 23.5;

    ctx.save();
    ctx.translate(headX, headY);
    if (headTilt !== 0) ctx.rotate(headTilt);

    // Athletic neck connecting collar to jaw
    fillEllipse(ctx, 0, 12.2, 5.4, 3.4, '#d8a686');

    const skinGrad = ctx.createLinearGradient(0, -12, 0, 12);
    skinGrad.addColorStop(0, '#fae0cb');
    skinGrad.addColorStop(0.65, '#f0c4a4');
    skinGrad.addColorStop(1, '#d69d7c');

    if (!facingUp) {
      if (!isSide) {
        fillEllipse(ctx, -11.4, 2.0, 2.1, 3.2, '#e8b899', '#7c4d44', 0.9);
        pxDot(ctx, -11.8, 1.5, 1, 2, '#b07860');
        fillEllipse(ctx, 11.4, 2.0, 2.1, 3.2, '#e8b899', '#7c4d44', 0.9);
        pxDot(ctx, 10.8, 1.5, 1, 2, '#b07860');
      } else {
        fillEllipse(ctx, -hSign * 4.5, 2.2, 2.1, 3.2, '#e8b899', '#7c4d44', 0.9);
        pxDot(ctx, -hSign * 4.5, 1.8, 1, 2, '#b07860');
      }

      // Chiseled masculine shonen anime jawline (defined jaw corners + sharp chin, NO round cheeks/blush)
      ctx.beginPath();
      ctx.moveTo(-11.0, -5);
      ctx.lineTo(-10.8, 3.8);
      ctx.quadraticCurveTo(-9.6, 7.6, -5.8, 9.8);
      ctx.quadraticCurveTo(-2.0, 12.0, 0, 12.3);
      ctx.quadraticCurveTo(2.0, 12.0, 5.8, 9.8);
      ctx.quadraticCurveTo(9.6, 7.6, 10.8, 3.8);
      ctx.lineTo(11.0, -5);
      ctx.quadraticCurveTo(0, -11, -11.0, -5);
      ctx.closePath();
      ctx.fillStyle = skinGrad;
      ctx.fill();
      ctx.strokeStyle = '#7c4d44';
      ctx.lineWidth = 0.95;
      ctx.stroke();

      // Forehead cast shadow under bangs + temple/jawline definition (anime 3D depth)
      ctx.fillStyle = 'rgba(130, 76, 58, 0.22)';
      ctx.beginPath();
      ctx.moveTo(-10.5, -5.0);
      ctx.lineTo(-6.4, 0.2);
      ctx.lineTo(-2.6, -2.5);
      ctx.lineTo(0.8, 1.8);
      ctx.lineTo(4.5, -2.5);
      ctx.lineTo(6.8, 0.2);
      ctx.lineTo(10.5, -5.0);
      ctx.quadraticCurveTo(0, -9.5, -10.5, -5.0);
      ctx.closePath();
      ctx.fill();

      pxDot(ctx, -7, 8, 2, 1, 'rgba(130, 76, 58, 0.42)');
      pxDot(ctx, 5, 8, 2, 1, 'rgba(130, 76, 58, 0.42)');
      pxDot(ctx, -1, 10.4, 2, 1, 'rgba(130, 76, 58, 0.32)'); // under-lip chin shadow

      const drawShonenEye = (ex: number, ey: number, isLeftEye: boolean) => {
        if (isHurt) {
          ctx.strokeStyle = '#13172b';
          ctx.lineWidth = 1.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          if (isLeftEye) {
            ctx.moveTo(ex - 2.6, ey - 1.8);
            ctx.lineTo(ex + 2.0, ey + 0.2);
            ctx.lineTo(ex - 2.6, ey + 2.2);
          } else {
            ctx.moveTo(ex + 2.6, ey - 1.8);
            ctx.lineTo(ex - 2.0, ey + 0.2);
            ctx.lineTo(ex + 2.6, ey + 2.2);
          }
          ctx.stroke();
          return;
        }

        // Determined sharp shonen eyebrows angled inward toward nose bridge
        const browSteep = isAtk || isCast ? 2.2 : 1.4;
        ctx.strokeStyle = '#1e263d';
        ctx.lineWidth = 1.7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (isLeftEye) {
          ctx.moveTo(ex - 3.6, ey - 3.8);
          ctx.lineTo(ex + 3.2, ey - 2.6 + (browSteep - 1.4) * 0.7);
        } else {
          ctx.moveTo(ex + 3.6, ey - 3.8);
          ctx.lineTo(ex - 3.2, ey - 2.6 + (browSteep - 1.4) * 0.7);
        }
        ctx.stroke();

        // Narrower, sharper shonen sclera + subtle lower rim shadow
        ctx.beginPath();
        ctx.moveTo(ex - 3.3, ey - 1.2);
        ctx.lineTo(ex + 3.3, ey - 1.2);
        ctx.quadraticCurveTo(ex + 3.0, ey + 1.8, ex, ey + 2.0);
        ctx.quadraticCurveTo(ex - 3.0, ey + 1.8, ex - 3.3, ey - 1.2);
        ctx.closePath();
        ctx.fillStyle = '#f8fafc';
        ctx.fill();

        // Deep upper brow shadow cast over top of sclera
        ctx.fillStyle = 'rgba(71, 85, 105, 0.38)';
        ctx.fillRect(ex - 3.0, ey - 1.3, 6.0, 1.0);

        // Focused fierce 3-tone shonen iris
        const iris = ctx.createLinearGradient(ex, ey - 1.5, ex, ey + 1.9);
        if (spec.eyeColor === 'crimson') {
          iris.addColorStop(0, '#7f1d1d');
          iris.addColorStop(0.55, '#dc2626');
          iris.addColorStop(1, '#f87171');
        } else if (spec.eyeColor === 'gold') {
          iris.addColorStop(0, '#92400e');
          iris.addColorStop(0.55, '#eab308');
          iris.addColorStop(1, '#fde047');
        } else if (spec.eyeColor === 'violet') {
          iris.addColorStop(0, '#4c1d95');
          iris.addColorStop(0.55, '#7e22ce');
          iris.addColorStop(1, '#c084fc');
        } else {
          iris.addColorStop(0, '#172554');
          iris.addColorStop(0.55, '#1d4ed8');
          iris.addColorStop(1, '#38bdf8');
        }
        fillEllipse(ctx, ex + (isLeftEye ? 0.2 : -0.2), ey + 0.3, 1.9, 1.8, iris);

        // Sharp dark pupil + subtle lower-lid crease
        fillEllipse(ctx, ex + (isLeftEye ? 0.2 : -0.2), ey + 0.25, 0.85, 0.9, '#090d16');
        pxDot(ctx, ex - 1.2, ey + 2.1, 2.4, 1, 'rgba(130, 76, 58, 0.45)');

        // Strong flat/angled upper eyelid line (masculine, zero winged lashes)
        ctx.strokeStyle = '#090d18';
        ctx.lineWidth = 1.9;
        ctx.lineCap = 'square';
        ctx.beginPath();
        if (isLeftEye) {
          ctx.moveTo(ex - 3.5, ey - 1.5);
          ctx.lineTo(ex + 3.1, ey - 1.0);
        } else {
          ctx.moveTo(ex + 3.5, ey - 1.5);
          ctx.lineTo(ex - 3.1, ey - 1.0);
        }
        ctx.stroke();

        // Dual crisp anime catchlights (key highlight + secondary rim spark)
        const glintShift = isIdle && idlePhase === 2 ? 0.4 : 0;
        pxDot(ctx, ex - 1.4 + glintShift, ey - 0.9, 1.3, 1.2, '#ffffff');
        pxDot(ctx, ex + 0.7, ey + 0.8, 1, 1, 'rgba(255,255,255,0.85)');
      };

      if (isSide) {
        drawShonenEye(facingLeft ? -5.4 : 5.4, 2.0, facingLeft);
        ctx.strokeStyle = '#7c4335';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(facingLeft ? -6.5 : 4.2, 8.6);
        ctx.lineTo(facingLeft ? -4.0 : 6.6, 8.4);
        ctx.stroke();
      } else {
        const shift = isDiag ? hSign * 2.0 : 0;
        drawShonenEye(-4.8 + shift, 2.0, true);
        drawShonenEye(4.8 + shift, 2.0, false);
        // Defined anime nose ridge shadow + subtle bridge highlight
        pxDot(ctx, -0.8 + shift, 4.0, 1, 2, '#fff5eb');
        pxDot(ctx, -0.3 + shift, 5.2, 1.2, 1.5, '#a86b52');
        // Confident shonen smirk or battle grit
        if (isHurt || (isAtk && atkPhase === 1) || (isCast && castPhase === 2)) {
          ctx.fillStyle = '#5c1d1d';
          ctx.fillRect(shift - 2.0, 8.2, 4.0, 1.8);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(shift - 1.5, 8.3, 3.0, 0.7);
        } else {
          ctx.strokeStyle = '#7c4335';
          ctx.lineWidth = 1.15;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-2.1 + shift, 8.7);
          ctx.lineTo(0.8 + shift, 8.6);
          ctx.lineTo(2.4 + shift, 8.0);
          ctx.stroke();
        }
      }
    } else {
      fillEllipse(ctx, 0, 0, 11.5, 10.5, skinGrad);
    }

    // 12. Sleek Straight-Layered Silver-White Anime Hair Matching Title Key-Art (Compact Crown + Smooth Layered Bangs)
    const hairLift = isCast && (castPhase === 1 || castPhase === 2) ? -1.4 : isRun && runPhase % 2 === 1 ? -0.6 : isIdle && idlePhase === 2 ? -0.35 : 0;
    const hairWind = isRun ? -hSign * 1.4 : isIdle ? [0, 0.35, 0.7, 0.3][idlePhase] : 0;
    const hairGrad = ctx.createLinearGradient(0, -21 + hairLift, 0, 11);
    hairGrad.addColorStop(0, '#ffffff');
    hairGrad.addColorStop(0.45, '#eef2fb');
    hairGrad.addColorStop(0.8, '#c7d2eb');
    hairGrad.addColorStop(1, '#8c9bc6');

    if (facingUp) {
      // Smooth rounded crown & sleek straight-layered nape locks (matches Title Art back-of-head silhouette)
      ctx.beginPath();
      ctx.moveTo(-12.6, 3.5);
      ctx.quadraticCurveTo(-14.2, -3.5, -13.8, -10.5 + hairLift * 0.5);
      ctx.quadraticCurveTo(-12.2, -18.2 + hairLift, -4.5, -20.5 + hairLift);
      ctx.quadraticCurveTo(-1.0 + hairWind * 0.5, -22.8 + hairLift, 2.5 + hairWind * 0.3, -20.6 + hairLift);
      ctx.quadraticCurveTo(11.8, -18.5 + hairLift, 13.8, -10.5 + hairLift * 0.5);
      ctx.quadraticCurveTo(14.2, -3.5, 12.6, 3.5);
      // Tapered neat layered nape strands
      ctx.lineTo(10.8, 8.2);
      ctx.lineTo(8.5, 5.2);
      ctx.lineTo(6.2, 11.2);
      ctx.lineTo(3.4, 7.8);
      ctx.lineTo(0.2, 12.2);
      ctx.lineTo(-3.2, 7.8);
      ctx.lineTo(-6.2, 11.2);
      ctx.lineTo(-8.6, 5.4);
      ctx.lineTo(-10.8, 8.2);
      ctx.closePath();
      ctx.fillStyle = hairGrad;
      ctx.fill();

      // Cool cel shadow across lower nape layers + sleek vertical parting lines
      ctx.beginPath();
      ctx.moveTo(-11.2, 1.5);
      ctx.quadraticCurveTo(-6, 10.5, 0, 11.5);
      ctx.quadraticCurveTo(6, 10.5, 11.2, 1.5);
      ctx.quadraticCurveTo(5, -4, -5, -4);
      ctx.closePath();
      ctx.fillStyle = 'rgba(116, 128, 174, 0.72)';
      ctx.fill();

      ctx.strokeStyle = '#4e5b88';
      ctx.lineWidth = 0.95;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6.5, -15);
      ctx.quadraticCurveTo(-7.5, -3, -6.2, 9);
      ctx.moveTo(-2.5, -17);
      ctx.quadraticCurveTo(-2.8, -4, -3.0, 7.5);
      ctx.moveTo(2.2, -17.5);
      ctx.quadraticCurveTo(2.4, -3, 2.6, 8.2);
      ctx.moveTo(6.5, -15);
      ctx.quadraticCurveTo(7.5, -3, 6.2, 9);
      ctx.stroke();

      // Soft curved crown angel-ring highlight
      ctx.beginPath();
      ctx.moveTo(-8.5, -11.5 + hairLift * 0.5);
      ctx.quadraticCurveTo(0, -16.5 + hairLift * 0.5, 8.5, -11.5 + hairLift * 0.5);
      ctx.quadraticCurveTo(0, -13.2 + hairLift * 0.4, -8.5, -11.5 + hairLift * 0.5);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fill();
    } else {
      const hs = isDiag ? hSign * 1.3 : 0;

      // Sleek straight temple/side-burn locks gently framing the jaw (no stiff side horns)
      ctx.beginPath();
      ctx.moveTo(-12.2 + hs, -6);
      ctx.lineTo(-12.6 + hs + hairWind * 0.25, 3.8);
      ctx.lineTo(-10.4 + hs, 8.6);
      ctx.lineTo(-9.6 + hs, 1.0);
      ctx.closePath();
      ctx.fillStyle = '#a5b3dc';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(12.2 + hs, -6);
      ctx.lineTo(12.6 + hs + hairWind * 0.25, 3.8);
      ctx.lineTo(10.4 + hs, 8.6);
      ctx.lineTo(9.6 + hs, 1.0);
      ctx.closePath();
      ctx.fillStyle = '#a5b3dc';
      ctx.fill();

      // Spiky yet sleek silver-white shonen crown + dynamic temple tufts matching Deoor Atlas Reference
      ctx.beginPath();
      ctx.moveTo(-13.2 + hs, 2.4);
      ctx.lineTo(-16.6 + hs + hairWind * 0.35, -3.2);
      ctx.lineTo(-13.6 + hs, -6.0);
      ctx.lineTo(-16.8 + hs + hairWind * 0.45, -11.4 + hairLift * 0.4);
      ctx.lineTo(-12.2 + hs, -13.2 + hairLift * 0.5);
      ctx.lineTo(-11.4 + hs + hairWind * 0.3, -19.2 + hairLift * 0.8);
      ctx.lineTo(-6.2 + hs, -17.6 + hairLift);
      ctx.lineTo(-2.6 + hs + hairWind * 0.45, -24.2 + hairLift);
      ctx.lineTo(1.2 + hs + hairWind * 0.35, -19.4 + hairLift);
      ctx.lineTo(6.4 + hs + hairWind * 0.3, -22.2 + hairLift);
      ctx.lineTo(8.8 + hs, -17.2 + hairLift * 0.8);
      ctx.lineTo(14.8 + hs + hairWind * 0.4, -15.6 + hairLift * 0.5);
      ctx.lineTo(12.8 + hs, -9.8 + hairLift * 0.4);
      ctx.lineTo(16.8 + hs + hairWind * 0.45, -7.2);
      ctx.lineTo(13.6 + hs, -3.0);
      ctx.lineTo(15.8 + hs + hairWind * 0.3, 1.2);
      ctx.lineTo(12.8 + hs, 2.2);
      // Smooth straight-layered bangs tapering neatly over the forehead & between eyes
      ctx.lineTo(11.4 + hs, 4.2);
      ctx.lineTo(10.2 + hs, -1.6);
      ctx.lineTo(8.5 + hs, 3.0);
      ctx.lineTo(6.9 + hs, -2.6);
      ctx.lineTo(4.6 + hs, 2.4);
      ctx.lineTo(2.4 + hs, -2.8);
      ctx.lineTo(0.2 + hs, 3.8);
      ctx.lineTo(-2.1 + hs, -2.8);
      ctx.lineTo(-4.5 + hs, 2.2);
      ctx.lineTo(-6.9 + hs, -2.5);
      ctx.lineTo(-8.8 + hs, 3.2);
      ctx.lineTo(-10.4 + hs, -1.6);
      ctx.lineTo(-11.5 + hs, 4.2);
      ctx.closePath();
      ctx.fillStyle = hairGrad;
      ctx.fill();

      // Cool cel shadow band beneath straight layered bangs
      ctx.beginPath();
      ctx.moveTo(-11.2 + hs, -6.2);
      ctx.lineTo(-8.8 + hs, 2.4);
      ctx.lineTo(-6.9 + hs, -2.9);
      ctx.lineTo(-4.5 + hs, 1.8);
      ctx.lineTo(-2.1 + hs, -3.2);
      ctx.lineTo(0.2 + hs, 3.2);
      ctx.lineTo(2.4 + hs, -3.2);
      ctx.lineTo(4.6 + hs, 1.9);
      ctx.lineTo(6.9 + hs, -2.9);
      ctx.lineTo(8.5 + hs, 2.3);
      ctx.lineTo(11.2 + hs, -6.2);
      ctx.quadraticCurveTo(0 + hs, -10.8, -11.2 + hs, -6.2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(130, 144, 192, 0.62)';
      ctx.fill();

      // Sleek curved anime angel-ring sheen across upper crown
      ctx.beginPath();
      ctx.moveTo(-9.2 + hs, -11.5 + hairLift * 0.4);
      ctx.quadraticCurveTo(0 + hs, -16.8 + hairLift * 0.4, 9.2 + hs, -11.5 + hairLift * 0.4);
      ctx.quadraticCurveTo(0 + hs, -13.0 + hairLift * 0.3, -9.2 + hs, -11.5 + hairLift * 0.4);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.fill();

      // Fine vertical strand parting lines curving smoothly from crown down to fringe tips
      ctx.strokeStyle = '#52608e';
      ctx.lineWidth = 0.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9.2 + hs, -12.5);
      ctx.quadraticCurveTo(-9.0 + hs, -4.5, -8.8 + hs, 2.6);
      ctx.moveTo(-5.8 + hs, -14.5);
      ctx.quadraticCurveTo(-5.2 + hs, -5.5, -4.5 + hs, 1.9);
      ctx.moveTo(-1.8 + hs, -16.0);
      ctx.quadraticCurveTo(-0.8 + hs, -5.5, 0.2 + hs, 3.4);
      ctx.moveTo(2.0 + hs, -15.8);
      ctx.quadraticCurveTo(3.3 + hs, -5.5, 4.6 + hs, 2.0);
      ctx.moveTo(5.8 + hs, -14.5);
      ctx.quadraticCurveTo(7.2 + hs, -5.5, 8.5 + hs, 2.4);
      ctx.moveTo(9.4 + hs, -12.2);
      ctx.quadraticCurveTo(10.0 + hs, -5.5, 10.2 + hs, -1.6);
      ctx.stroke();

      // Crisp 1px hair shine accents along straight bangs & sleek crown
      pxDot(ctx, -3 + hs, -17 + hairLift, 3, 1, '#ffffff');
      pxDot(ctx, 2 + hs, -16 + hairLift, 2, 1, '#ffffff');
      pxDot(ctx, -7 + hs, -9 + hairLift, 1, 3, '#ffffff');
      pxDot(ctx, 5 + hs, -9 + hairLift, 1, 3, '#ffffff');
      pxDot(ctx, 0 + hs, -7 + hairLift, 1, 4, '#ffffff');
    }

    // Brow Crown / Circlet
    if (spec.hasCrown) {
      ctx.beginPath();
      ctx.moveTo(-8.5, -8.5);
      ctx.quadraticCurveTo(0, -10.8, 8.5, -8.5);
      ctx.lineTo(7.5, -6.4);
      ctx.quadraticCurveTo(0, -8.2, -7.5, -6.4);
      ctx.closePath();
      ctx.fillStyle = spec.trim;
      ctx.fill();
      fillEllipse(ctx, 0, -7.8, 2.2, 2.2, spec.glow);
    }

    ctx.restore(); // end head transform
    ctx.restore(); // end charCanvas save
  }

  // ── PASS 3: Apply Crisp 1px Anime Pixel-Art Outer Border + Top-Left Rim Pass ──
  const imgData = ctx.getImageData(0, 0, DEOOR_FRAME_W, DEOOR_FRAME_H);
  applyAnimePixelOutlineToBuffer(imgData.data, DEOOR_FRAME_W, DEOOR_FRAME_H, 11, 14, 28);
  ctx.putImageData(imgData, 0, 0);

  targetCtx.save();
  if (isDodge) targetCtx.globalAlpha = col === 28 ? 0.72 : 0.88;
  targetCtx.drawImage(charCanvas, ox, oy);
  targetCtx.restore();

  // ── PASS 4: Post-Border Translucent VFX (Slash Arcs, Fruit Motes, Spell Burst, Halo) ──
  targetCtx.save();
  targetCtx.translate(ox, oy);
  targetCtx.imageSmoothingEnabled = true;
  if (isDodge) targetCtx.globalAlpha = col === 28 ? 0.72 : 0.88;

  if (cfg.fruitColor !== null) {
    const fCol = hexCss(cfg.fruitColor);
    const orbit = (col % 4) * 1.57;
    pxGlint(targetCtx, cx + Math.cos(orbit) * 22, cy - 14 + Math.sin(orbit) * 8, 2, fCol);
    pxGlint(targetCtx, cx - Math.cos(orbit) * 21, cy - 4 - Math.sin(orbit) * 7, 1.5, '#fef08a');
  }

  if (isCast && (castPhase === 1 || castPhase === 2)) {
    const auraCol =
      cfg.standColor !== null
        ? hexCss(cfg.standColor)
        : cfg.fruitColor !== null
        ? hexCss(cfg.fruitColor)
        : spec.glow;
    for (let m = 0; m < 6; m++) {
      const mx = cx + Math.sin(m * 1.4 + castPhase) * (20 + (m % 3) * 7);
      const my = cy + 16 - castPhase * 12 - m * 5;
      pxGlint(targetCtx, mx, my, 1.5, m % 2 === 0 ? '#ffffff' : auraCol);
    }
    targetCtx.save();
    targetCtx.strokeStyle = auraCol;
    targetCtx.lineWidth = castPhase === 2 ? 3.2 : 2;
    targetCtx.beginPath();
    targetCtx.arc(cx, cy - 10, castPhase === 2 ? 38 : 26, 0, Math.PI * 2);
    targetCtx.stroke();
    if (castPhase === 2) {
      targetCtx.strokeStyle = '#ffffff';
      targetCtx.lineWidth = 1.6;
      for (let r = 0; r < 4; r++) {
        const a = r * (Math.PI / 2) + 0.35;
        targetCtx.beginPath();
        targetCtx.moveTo(cx + Math.cos(a) * 24, cy - 10 + Math.sin(a) * 24);
        targetCtx.lineTo(cx + Math.cos(a) * 44, cy - 10 + Math.sin(a) * 44);
        targetCtx.stroke();
      }
    }
    targetCtx.restore();
  }

  if ((isRun && runPhase % 2 === 1) || isDodge) {
    const dirTail = hSign !== 0 ? -hSign : -1;
    targetCtx.strokeStyle = 'rgba(226,232,240,0.72)';
    targetCtx.lineWidth = 1.6;
    targetCtx.lineCap = 'round';
    targetCtx.beginPath();
    targetCtx.moveTo(cx + dirTail * 20, cy + 16);
    targetCtx.lineTo(cx + dirTail * 29, cy + 16);
    targetCtx.moveTo(cx + dirTail * 24, cy + 24);
    targetCtx.lineTo(cx + dirTail * 32, cy + 24);
    targetCtx.stroke();
  }

  if (isAtk1 || isAtk2 || isAtk3) {
    const kind = isAtk1 ? 'atk1' : isAtk2 ? 'atk2' : 'atk3';
    if (atkPhase > 0) {
      const wBehav = getWeaponDesignSpec(cfg.weaponId, cfg.weaponCategory).behavior;
      const primCol = hexCss(wBehav.slashColor ?? cfg.weaponTint);
      const secCol = hexCss(wBehav.slashSecondaryColor ?? 0xf8fafc);
      const widthMult = wBehav.trailWidth ?? 1.0;

      targetCtx.save();
      targetCtx.globalAlpha = atkPhase === 1 ? 1.0 : atkPhase === 2 ? 0.68 : 0.26;
      targetCtx.lineCap = 'round';
      const dirX = hSign !== 0 ? hSign : 0;
      const dirY = facingUp ? -1 : hSign === 0 ? 1 : 0;

      if (wBehav.attackMotion === 'piercing_thrust') {
        // Spear: ALL 3 combo steps are linear piercing jabs (no curved sword crescent!)
        const reach = kind === 'atk3' ? 58 : kind === 'atk2' ? 48 : 50;
        const tx2 = dirX * (atkPhase === 1 ? reach : reach - 8);
        const ty2 = dirY * (atkPhase === 1 ? reach - 4 : reach - 12);
        const offsets = kind === 'atk2' ? [-6, 0, 6] : kind === 'atk3' ? [-8, 0, 8] : [0];
        for (const off of offsets) {
          const oxOff = dirX === 0 ? off : 0;
          const oyOff = dirY === 0 ? off : 0;
          targetCtx.strokeStyle = primCol;
          targetCtx.lineWidth = (kind === 'atk3' ? 7.5 : 4.8) * widthMult;
          targetCtx.beginPath();
          targetCtx.moveTo(cx + oxOff, cy + oyOff);
          targetCtx.lineTo(cx + oxOff + tx2, cy + oyOff + ty2);
          targetCtx.stroke();
          targetCtx.strokeStyle = secCol;
          targetCtx.lineWidth = 2.4;
          targetCtx.beginPath();
          targetCtx.moveTo(cx + oxOff + tx2 * 0.2, cy + oyOff + ty2 * 0.2);
          targetCtx.lineTo(cx + oxOff + tx2 * 1.05, cy + oyOff + ty2 * 1.05);
          targetCtx.stroke();
        }
        pxGlint(targetCtx, cx + tx2, cy + ty2, kind === 'atk3' ? 3.2 : 2.5, '#ffffff');
      } else if (wBehav.attackMotion === 'arcane_cast' || wBehav.attackMotion === 'grimoire_sigil_cast') {
        // Arcane Staff / Grimoire: concentric magic rune pulses & primordial seal on atk3
        const pulseX = cx + dirX * (atkPhase === 1 ? 28 : 34);
        const pulseY = cy - 6 + dirY * (atkPhase === 1 ? 24 : 30);
        const baseR = kind === 'atk3' ? 24 : kind === 'atk2' ? 18 : 14;
        targetCtx.strokeStyle = primCol;
        targetCtx.lineWidth = (atkPhase === 1 ? 4.4 : 2.6) * widthMult;
        targetCtx.beginPath();
        targetCtx.arc(pulseX, pulseY, atkPhase === 1 ? baseR : baseR + 6, 0, Math.PI * 2);
        targetCtx.stroke();
        targetCtx.strokeStyle = secCol;
        targetCtx.lineWidth = 2.0;
        targetCtx.beginPath();
        targetCtx.arc(pulseX, pulseY, atkPhase === 1 ? baseR * 0.56 : baseR * 0.72, 0, Math.PI * 2);
        targetCtx.stroke();
        if (kind === 'atk3' || wBehav.attackMotion === 'grimoire_sigil_cast') {
          pxGlint(targetCtx, pulseX, pulseY, 3.0, '#ffffff');
        }
      } else if (wBehav.attackMotion === 'bow_draw') {
        // Recurve Bow: crisp emerald wind streaks radiating forward
        const sx = cx + dirX * 14;
        const sy = cy + dirY * 10;
        const angles = kind === 'atk3' ? [-0.28, 0, 0.28] : kind === 'atk2' ? [-0.14, 0.14] : [0];
        const baseAng = Math.atan2(dirY, dirX);
        for (const da of angles) {
          const a = baseAng + da;
          targetCtx.strokeStyle = primCol;
          targetCtx.lineWidth = 4.2 * widthMult;
          targetCtx.beginPath();
          targetCtx.moveTo(sx, sy);
          targetCtx.lineTo(sx + Math.cos(a) * 44, sy + Math.sin(a) * 44);
          targetCtx.stroke();
          targetCtx.strokeStyle = secCol;
          targetCtx.lineWidth = 2.0;
          targetCtx.beginPath();
          targetCtx.moveTo(sx + Math.cos(a) * 14, sy + Math.sin(a) * 14);
          targetCtx.lineTo(sx + Math.cos(a) * 48, sy + Math.sin(a) * 48);
          targetCtx.stroke();
        }
      } else if (wBehav.attackMotion === 'titan_cleave') {
        // Heavy Greatsword: wide molten amber sweeps + vertical crushing ground-slam on atk3
        if (kind === 'atk3') {
          const slamX = cx + dirX * 24;
          const slamY = cy + 12 + dirY * 18;
          targetCtx.strokeStyle = primCol;
          targetCtx.lineWidth = (atkPhase === 1 ? 10 : 6) * widthMult * 0.75;
          targetCtx.beginPath();
          targetCtx.moveTo(cx, cy - 30);
          targetCtx.lineTo(slamX, slamY);
          targetCtx.stroke();
          targetCtx.strokeStyle = secCol;
          targetCtx.lineWidth = 3.2;
          targetCtx.beginPath();
          targetCtx.ellipse(slamX, slamY, 26, 11, 0, 0, Math.PI * 2);
          targetCtx.stroke();
          pxGlint(targetCtx, slamX, slamY, 3.2, '#ffffff');
        } else {
          const r = atkPhase === 1 ? 49 : 46;
          targetCtx.strokeStyle = primCol;
          targetCtx.lineWidth = (atkPhase === 1 ? 11.5 : 7.0) * widthMult * 0.85;
          targetCtx.beginPath();
          if (kind === 'atk2') {
            targetCtx.arc(cx, cy + 4, r, facingLeft ? -0.9 : 1.7, facingLeft ? 2.1 : 4.7);
          } else {
            targetCtx.arc(cx, cy + 4, r, facingLeft ? 1.5 : -1.2, facingLeft ? 4.7 : 2.1);
          }
          targetCtx.stroke();
          targetCtx.strokeStyle = secCol;
          targetCtx.lineWidth = 3.8;
          targetCtx.beginPath();
          targetCtx.arc(cx, cy + 4, r + 2, facingLeft ? 1.8 : -0.9, facingLeft ? 4.3 : 1.7);
          targetCtx.stroke();
        }
      } else if (wBehav.attackMotion === 'iaido_arc') {
        // Katana: razor-thin silver-cyan iaijutsu speed flash!
        if (kind === 'atk1' || kind === 'atk3') {
          const flashLen = kind === 'atk3' ? 54 : 44;
          const signF = hSign !== 0 ? hSign : 1;
          targetCtx.strokeStyle = primCol;
          targetCtx.lineWidth = (kind === 'atk3' ? 6.4 : 4.8) * widthMult;
          targetCtx.beginPath();
          targetCtx.moveTo(cx - signF * 18, cy + (kind === 'atk3' ? 12 : 4));
          targetCtx.lineTo(cx + signF * flashLen, cy - (kind === 'atk3' ? 14 : 6));
          targetCtx.stroke();
          targetCtx.strokeStyle = secCol;
          targetCtx.lineWidth = 2.4;
          targetCtx.beginPath();
          targetCtx.moveTo(cx - signF * 12, cy + (kind === 'atk3' ? 10 : 3));
          targetCtx.lineTo(cx + signF * (flashLen + 4), cy - (kind === 'atk3' ? 15 : 7));
          targetCtx.stroke();
        } else {
          targetCtx.strokeStyle = primCol;
          targetCtx.lineWidth = 5.4 * widthMult;
          targetCtx.beginPath();
          targetCtx.arc(cx, cy, 43, facingLeft ? 2.2 : -1.4, facingLeft ? 4.9 : 1.2);
          targetCtx.stroke();
        }
      } else if (wBehav.attackMotion === 'shield_bash_slash' && kind === 'atk2') {
        // Shield Bash impact wave
        const bx = cx + dirX * 22;
        const by = cy + dirY * 18;
        targetCtx.strokeStyle = primCol;
        targetCtx.lineWidth = 7.5 * widthMult;
        targetCtx.beginPath();
        targetCtx.arc(bx, by, 22, -1.1, 1.1);
        targetCtx.stroke();
        targetCtx.strokeStyle = secCol;
        targetCtx.lineWidth = 3.2;
        targetCtx.beginPath();
        targetCtx.arc(bx, by, 16, -0.9, 0.9);
        targetCtx.stroke();
      } else if (
        (wBehav.attackMotion === 'crescent_wave' || wBehav.attackMotion === 'seraph_weave') &&
        kind === 'atk3'
      ) {
        // Orbiting magic / spirit blade vortex ring
        targetCtx.strokeStyle = primCol;
        targetCtx.lineWidth = 6.0 * widthMult;
        targetCtx.beginPath();
        targetCtx.arc(cx, cy, 40, 0, Math.PI * 1.65);
        targetCtx.stroke();
        targetCtx.strokeStyle = secCol;
        targetCtx.lineWidth = 3.6;
        targetCtx.beginPath();
        targetCtx.arc(cx, cy, 32, Math.PI * 0.5, Math.PI * 2.15);
        targetCtx.stroke();
      } else if (kind === 'atk1') {
        targetCtx.strokeStyle = primCol;
        targetCtx.lineWidth = (atkPhase === 1 ? 7.5 : 4.5) * widthMult;
        targetCtx.beginPath();
        targetCtx.arc(cx, cy + 4, 42, facingLeft ? 1.7 : -0.9, facingLeft ? 4.5 : 1.8);
        targetCtx.stroke();
        targetCtx.strokeStyle = secCol;
        targetCtx.lineWidth = 2.6;
        targetCtx.beginPath();
        targetCtx.arc(cx, cy + 4, 43, facingLeft ? 2.0 : -0.6, facingLeft ? 4.1 : 1.5);
        targetCtx.stroke();
      } else if (kind === 'atk2') {
        targetCtx.strokeStyle = primCol;
        targetCtx.lineWidth = (atkPhase === 1 ? 6.8 : 4.2) * widthMult;
        targetCtx.beginPath();
        targetCtx.arc(cx, cy + 2, 43, 2.1, 5.2);
        targetCtx.stroke();
        targetCtx.strokeStyle = secCol;
        targetCtx.lineWidth = 5.2;
        targetCtx.beginPath();
        targetCtx.arc(cx, cy + 2, 37, -0.9, 1.5);
        targetCtx.stroke();
      } else {
        targetCtx.strokeStyle = primCol;
        targetCtx.lineWidth = (atkPhase === 1 ? 8.2 : 5.2) * widthMult;
        targetCtx.beginPath();
        targetCtx.moveTo(cx - 38, cy - 22);
        targetCtx.lineTo(cx + 38, cy + 28);
        targetCtx.stroke();
        targetCtx.strokeStyle = '#ffffff';
        targetCtx.lineWidth = 2.8;
        targetCtx.beginPath();
        targetCtx.moveTo(cx - 36, cy - 20);
        targetCtx.lineTo(cx + 36, cy + 26);
        targetCtx.stroke();

        targetCtx.strokeStyle = secCol;
        targetCtx.lineWidth = (atkPhase === 1 ? 8.2 : 5.2) * widthMult;
        targetCtx.beginPath();
        targetCtx.moveTo(cx + 38, cy - 22);
        targetCtx.lineTo(cx - 38, cy + 28);
        targetCtx.stroke();
        targetCtx.strokeStyle = '#ffffff';
        targetCtx.lineWidth = 2.8;
        targetCtx.beginPath();
        targetCtx.moveTo(cx + 36, cy - 20);
        targetCtx.lineTo(cx - 36, cy + 26);
        targetCtx.stroke();
      }
      if (atkPhase === 1) {
        pxGlint(targetCtx, cx + (hSign || 1) * 32, cy - 12, 2.5, '#ffffff');
        pxGlint(targetCtx, cx + (hSign || 1) * 26, cy + 16, 2, secCol);
      }
      targetCtx.restore();
    }
  }

  if (cfg.outfitId === 'divine_guardian') {
    targetCtx.strokeStyle = '#fef08a';
    targetCtx.lineWidth = 2.2;
    targetCtx.beginPath();
    targetCtx.ellipse(cx, cy - 53.5, 11, 3.2, 0, 0, Math.PI * 2);
    targetCtx.stroke();
  }

  targetCtx.restore();
}

export function buildDeoorDynamicSpritesheet(
  scene: Phaser.Scene,
  textureKey: string,
  cfg: DeoorAppearanceConfig
): void {
  if (scene.textures.exists(textureKey)) return;

  const canvas = document.createElement('canvas');
  canvas.width = DEOOR_FRAME_W * DEOOR_COLS;
  canvas.height = DEOOR_FRAME_H * DEOOR_ROWS;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true;

  for (let dir = 0; dir < DEOOR_ROWS; dir++) {
    for (let col = 0; col < DEOOR_COLS; col++) {
      drawDeoorFrame(ctx, col * DEOOR_FRAME_W, dir * DEOOR_FRAME_H, dir, col, cfg);
    }
  }

  const tex = scene.textures.addCanvas(textureKey, canvas);
  if (tex) {
    let idx = 0;
    for (let r = 0; r < DEOOR_ROWS; r++) {
      for (let c = 0; c < DEOOR_COLS; c++) {
        tex.add(idx++, 0, c * DEOOR_FRAME_W, r * DEOOR_FRAME_H, DEOOR_FRAME_W, DEOOR_FRAME_H);
      }
    }
  }
}

export function registerDeoorAnimations(scene: Phaser.Scene, textureKey: string): void {
  DEOOR_DIRS.forEach((d, row) => {
    const base = row * DEOOR_COLS;

    const ensureAnim = (
      key: string,
      frames: number[],
      frameRate: number,
      repeat: number
    ) => {
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: frames.map((f) => ({ key: textureKey, frame: f })),
        frameRate,
        repeat,
      });
    };

    for (const [animName, spec] of Object.entries(DEOOR_ANIM_SPECS) as Array<[DeoorAnimName, DeoorAnimSpec]>) {
      const cols: number[] = [];
      for (let c = spec.startCol; c <= spec.endCol; c++) cols.push(base + c);
      ensureAnim(`${textureKey}_${animName}_${d}`, cols, spec.frameRate, spec.repeat);
    }
  });
}

/**
 * Renders a crisp animated preview of Deoor for React UI menus (Inventory / Equipment).
 */
export function drawDeoorPreviewToCanvas(
  canvas: HTMLCanvasElement,
  cfg: DeoorAppearanceConfig,
  frameCol: number,
  dir = 0
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  const scale = Math.min(canvas.width / DEOOR_FRAME_W, canvas.height / DEOOR_FRAME_H);
  ctx.save();
  ctx.scale(scale, scale);
  drawDeoorFrame(ctx, 0, 0, dir, frameCol, cfg);
  ctx.restore();
}
