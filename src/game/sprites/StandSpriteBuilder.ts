import Phaser from 'phaser';
import { StandArchetypeId } from '../../types/game';

export const STAND_FRAME_W = 128;
export const STAND_FRAME_H = 128;
export const STAND_COLS = 6; // 0: summon, 1: guard0, 2: guard1, 3: strike, 4: ultimate, 5: vanish

export interface StandVisualSpec {
  id: StandArchetypeId;
  textureKey: string;
  skinTop: string;
  skinBot: string;
  muscleShade: string;
  armorAccent: string;
  auraOuter: string;
  auraCore: string;
  eyeGlow: string;
  hasWings: boolean;
  hasArmorPlates: boolean;
  hasLightning: boolean;
  hasSplitAura: boolean;
  hasHorns: boolean;
}

export const STAND_VISUAL_SPECS: Record<StandArchetypeId, StandVisualSpec> = {
  caos: {
    id: 'caos',
    textureKey: 'stand_caos_sheet',
    skinTop: '#3b1c63',
    skinBot: '#140826',
    muscleShade: '#581c87',
    armorAccent: '#a855f7',
    auraOuter: '#9333ea',
    auraCore: '#e879f9',
    eyeGlow: '#f0abfc',
    hasWings: false,
    hasArmorPlates: false,
    hasLightning: true,
    hasSplitAura: false,
    hasHorns: true,
  },
  ordem: {
    id: 'ordem',
    textureKey: 'stand_ordem_sheet',
    skinTop: '#f8fafc',
    skinBot: '#cbd5e1',
    muscleShade: '#94a3b8',
    armorAccent: '#facc15',
    auraOuter: '#f59e0b',
    auraCore: '#fef08a',
    eyeGlow: '#fde047',
    hasWings: false,
    hasArmorPlates: true,
    hasLightning: false,
    hasSplitAura: false,
    hasHorns: false,
  },
  vazio: {
    id: 'vazio',
    textureKey: 'stand_vazio_sheet',
    skinTop: '#1e3a8a',
    skinBot: '#091534',
    muscleShade: '#2563eb',
    armorAccent: '#38bdf8',
    auraOuter: '#0ea5e9',
    auraCore: '#bae6fd',
    eyeGlow: '#7dd3fc',
    hasWings: false,
    hasArmorPlates: false,
    hasLightning: true,
    hasSplitAura: false,
    hasHorns: false,
  },
  eclipse: {
    id: 'eclipse',
    textureKey: 'stand_eclipse_sheet',
    skinTop: '#311022',
    skinBot: '#120714',
    muscleShade: '#7f1d1d',
    armorAccent: '#ef4444',
    auraOuter: '#dc2626',
    auraCore: '#c084fc',
    eyeGlow: '#fda4af',
    hasWings: false,
    hasArmorPlates: true,
    hasLightning: false,
    hasSplitAura: true,
    hasHorns: true,
  },
  divino: {
    id: 'divino',
    textureKey: 'stand_divino_sheet',
    skinTop: '#fffbeb',
    skinBot: '#fde68a',
    muscleShade: '#d97706',
    armorAccent: '#f59e0b',
    auraOuter: '#fde047',
    auraCore: '#ffffff',
    eyeGlow: '#ffffff',
    hasWings: true,
    hasArmorPlates: true,
    hasLightning: false,
    hasSplitAura: false,
    hasHorns: false,
  },
  cronos: {
    id: 'cronos',
    textureKey: 'stand_cronos_sheet',
    skinTop: '#facc15',
    skinBot: '#854d0e',
    muscleShade: '#115e59',
    armorAccent: '#2dd4bf',
    auraOuter: '#eab308',
    auraCore: '#99f6e4',
    eyeGlow: '#ef4444',
    hasWings: false,
    hasArmorPlates: true,
    hasLightning: false,
    hasSplitAura: true,
    hasHorns: false,
  },
  tempestade: {
    id: 'tempestade',
    textureKey: 'stand_tempestade_sheet',
    skinTop: '#4338ca',
    skinBot: '#1e1b4b',
    muscleShade: '#312e81',
    armorAccent: '#fde047',
    auraOuter: '#6366f1',
    auraCore: '#fef08a',
    eyeGlow: '#fef08a',
    hasWings: false,
    hasArmorPlates: true,
    hasLightning: true,
    hasSplitAura: false,
    hasHorns: true,
  },
  fenix: {
    id: 'fenix',
    textureKey: 'stand_fenix_sheet',
    skinTop: '#ea580c',
    skinBot: '#7c2d12',
    muscleShade: '#991b1b',
    armorAccent: '#fef08a',
    auraOuter: '#f97316',
    auraCore: '#fef9c3',
    eyeGlow: '#ffffff',
    hasWings: true,
    hasArmorPlates: true,
    hasLightning: false,
    hasSplitAura: true,
    hasHorns: false,
  },
  abismo: {
    id: 'abismo',
    textureKey: 'stand_abismo_sheet',
    skinTop: '#1e3a8a',
    skinBot: '#090d24',
    muscleShade: '#312e81',
    armorAccent: '#e879f9',
    auraOuter: '#2563eb',
    auraCore: '#7dd3fc',
    eyeGlow: '#e879f9',
    hasWings: false,
    hasArmorPlates: true,
    hasLightning: true,
    hasSplitAura: true,
    hasHorns: true,
  },
};

function fillEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string | CanvasGradient,
  stroke?: string,
  lineWidth = 1.6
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
  lineWidth = 1.6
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

export function drawStandFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  col: number,
  spec: StandVisualSpec
): void {
  const ink = '#090b14';
  const isSummon = col === 0;
  const isGuard1 = col === 1;
  const isGuard2 = col === 2;
  const isStrike = col === 3;
  const isUltimate = col === 4;
  const isVanish = col === 5;

  const hoverY = isGuard2 ? -3.5 : isUltimate ? -6 : isSummon ? 4 : 0;
  const cx = ox + 64;
  const cy = oy + 66 + hoverY;

  ctx.save();
  if (isSummon) ctx.globalAlpha = 0.78;
  if (isVanish) ctx.globalAlpha = 0.36;

  // 1. Flame-like Anime Stand Aura Halo behind muscular torso
  const auraR = isUltimate ? 54 : isStrike ? 46 : 39;
  const auraGrad = ctx.createRadialGradient(cx, cy - 4, 4, cx, cy - 4, auraR);
  auraGrad.addColorStop(0, `${spec.auraCore}88`);
  auraGrad.addColorStop(0.55, `${spec.auraOuter}44`);
  auraGrad.addColorStop(1, `${spec.auraOuter}00`);
  fillEllipse(ctx, cx, cy - 4, auraR, auraR * 1.15, auraGrad);

  // Split scarlet + violet swirling rings for Eclipse
  if (spec.hasSplitAura) {
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 34, -0.4, Math.PI * 0.9);
    ctx.stroke();
    ctx.strokeStyle = '#a855f7';
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 34, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
  }

  // Divine Wings (luminous layered seraphic energy)
  if (spec.hasWings) {
    const spread = isUltimate || isStrike ? 12 : isGuard2 ? 4 : 0;
    const drawWing = (sign: number) => {
      drawPolygon(
        ctx,
        [
          [cx + sign * 10, cy - 16],
          [cx + sign * (42 + spread), cy - 42 - spread * 0.3],
          [cx + sign * (48 + spread), cy - 22],
          [cx + sign * (38 + spread), cy - 4],
          [cx + sign * 14, cy + 6],
        ],
        '#fef08a',
        '#d97706',
        1.6
      );
      drawPolygon(
        ctx,
        [
          [cx + sign * 14, cy - 12],
          [cx + sign * (34 + spread * 0.7), cy - 30],
          [cx + sign * (30 + spread * 0.5), cy - 12],
        ],
        '#ffffff'
      );
    };
    drawWing(-1);
    drawWing(1);
  }

  // 2. Sculpted Humanoid Legs, Knee Guards, Shin Greaves & Combat Boots across ALL frames (+ rising aura wisps on summon/ultimate)
  const lowerGrad = ctx.createLinearGradient(cx, cy + 10, cx, cy + 48);
  lowerGrad.addColorStop(0, spec.skinTop);
  lowerGrad.addColorStop(0.55, spec.skinBot);
  lowerGrad.addColorStop(1, spec.muscleShade);

  // Waist hips / tassets connecting torso to thighs
  drawPolygon(
    ctx,
    [
      [cx - 13, cy + 12],
      [cx + 13, cy + 12],
      [cx + 15, cy + 20],
      [cx, cy + 23],
      [cx - 15, cy + 20],
    ],
    spec.armorAccent,
    ink,
    1.5
  );

  const legSpread = isUltimate ? 11 : isStrike ? 10 : 8;
  const drawHumanoidLeg = (lx: number, side: -1 | 1) => {
    // Muscular quadriceps thigh
    drawPolygon(
      ctx,
      [
        [lx - side * 5.2, cy + 15],
        [lx + side * 5.4, cy + 15],
        [lx + side * 4.5, cy + 31],
        [lx - side * 4.2, cy + 31],
      ],
      lowerGrad,
      ink,
      1.6
    );
    // Thigh muscle contour
    ctx.strokeStyle = spec.muscleShade;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lx + side * 1.2, cy + 17);
    ctx.quadraticCurveTo(lx + side * 2.5, cy + 23, lx + side * 0.5, cy + 29);
    ctx.stroke();

    // Knee guard
    fillEllipse(ctx, lx, cy + 30.5, 4.4, 3.2, spec.armorAccent, ink, 1.4);
    fillEllipse(ctx, lx - side * 0.8, cy + 29.8, 1.8, 1.1, '#ffffff');

    // Armored shin greave & combat boot
    drawPolygon(
      ctx,
      [
        [lx - 3.8, cy + 32],
        [lx + 3.8, cy + 32],
        [lx + 4.4 + side * 1.4, cy + 46],
        [lx + side * 2.0, cy + 49.5],
        [lx - 4.4, cy + 46.5],
      ],
      spec.hasArmorPlates ? spec.armorAccent : spec.skinBot,
      ink,
      1.6
    );
    ctx.strokeStyle = spec.auraCore;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lx, cy + 34);
    ctx.lineTo(lx + side * 0.6, cy + 44);
    ctx.stroke();
  };

  drawHumanoidLeg(cx - legSpread, -1);
  drawHumanoidLeg(cx + legSpread, 1);

  if (isUltimate || isSummon) {
    // Translucent rising spirit aura wisps curling around boots without hiding legs
    ctx.strokeStyle = `${spec.auraCore}aa`;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy + 46);
    ctx.quadraticCurveTo(cx - 24, cy + 32, cx - 15, cy + 20);
    ctx.moveTo(cx + 18, cy + 46);
    ctx.quadraticCurveTo(cx + 24, cy + 32, cx + 15, cy + 20);
    ctx.stroke();
  }

  // 3. Sculpted Muscular V-Taper Humanoid Torso + Trapezius Neck + Pectorals + 6-Pack Abs
  // Trapezius muscles bridging shoulders to neck
  drawPolygon(
    ctx,
    [
      [cx - 15, cy - 16],
      [cx - 6, cy - 24],
      [cx + 6, cy - 24],
      [cx + 15, cy - 16],
    ],
    spec.skinTop,
    ink,
    1.6
  );

  const bodyGrad = ctx.createLinearGradient(cx, cy - 22, cx, cy + 16);
  bodyGrad.addColorStop(0, spec.skinTop);
  bodyGrad.addColorStop(1, spec.skinBot);
  drawPolygon(
    ctx,
    [
      [cx - 21, cy - 17],
      [cx + 21, cy - 17],
      [cx + 17, cy - 2],
      [cx + 11, cy + 15],
      [cx - 11, cy + 15],
      [cx - 17, cy - 2],
    ],
    bodyGrad,
    ink,
    2.0
  );

  // Muscular collarbone, pectoral lines, serratus ribs & abdominal definition
  ctx.strokeStyle = spec.muscleShade;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  // Collarbone & Pec curves
  ctx.moveTo(cx - 13, cy - 15);
  ctx.lineTo(cx, cy - 13);
  ctx.lineTo(cx + 13, cy - 15);
  ctx.moveTo(cx - 15, cy - 10.5);
  ctx.quadraticCurveTo(cx - 8, cy - 4, cx - 1, cy - 8);
  ctx.moveTo(cx + 15, cy - 10.5);
  ctx.quadraticCurveTo(cx + 8, cy - 4, cx + 1, cy - 8);
  // Center sternum & abs
  ctx.moveTo(cx, cy - 13);
  ctx.lineTo(cx, cy + 12);
  ctx.moveTo(cx - 6, cy - 1);
  ctx.lineTo(cx + 6, cy - 1);
  ctx.moveTo(cx - 5, cy + 5);
  ctx.lineTo(cx + 5, cy + 5);
  ctx.stroke();

  // Optional sacred / eclipse armor harness OVER sculpted muscle
  if (spec.hasArmorPlates) {
    drawPolygon(
      ctx,
      [
        [cx - 18, cy - 17],
        [cx - 9, cy - 17],
        [cx - 4, cy - 6],
        [cx + 4, cy - 6],
        [cx + 9, cy - 17],
        [cx + 18, cy - 17],
        [cx + 13, cy - 2],
        [cx, cy + 4],
        [cx - 13, cy - 2],
      ],
      spec.armorAccent,
      ink,
      1.4
    );
  }
  // Glowing Aura Belt Emblem
  fillEllipse(ctx, cx, cy + 12, 5.5, 3.8, spec.armorAccent, ink, 1.3);
  fillEllipse(ctx, cx, cy + 12, 2.5, 2, spec.auraCore);

  // Lightning energy veins for Caos & Vazio
  if (spec.hasLightning) {
    ctx.strokeStyle = spec.auraCore;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 12);
    ctx.lineTo(cx - 7, cy - 3);
    ctx.lineTo(cx - 11, cy + 7);
    ctx.moveTo(cx + 14, cy - 12);
    ctx.lineTo(cx + 7, cy - 3);
    ctx.lineTo(cx + 11, cy + 7);
    ctx.stroke();
  }

  // 4. Muscular Deltoids, Biceps & Power Fist Gauntlets with Sculpted Knuckles
  const drawMuscularArm = (
    sx: number,
    sy: number,
    ex: number,
    ey: number,
    fx: number,
    fy: number,
    fistRadius: number
  ) => {
    // Deltoid / Shoulder muscle
    fillEllipse(ctx, sx, sy, 8.8, 7.6, spec.hasArmorPlates ? spec.armorAccent : spec.skinTop, ink, 1.7);
    // Bicep + Forearm path
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.lineTo(fx, fy);
    ctx.stroke();

    ctx.strokeStyle = spec.skinTop;
    ctx.lineWidth = 7.6;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.lineTo(fx, fy);
    ctx.stroke();

    // Bracer highlight
    ctx.strokeStyle = spec.armorAccent;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(fx, fy);
    ctx.stroke();

    // Clenched Combat Fist + Knuckle ridges + Aura Glow
    fillEllipse(ctx, fx, fy, fistRadius + 3.2, fistRadius + 3.2, `${spec.auraCore}55`);
    fillEllipse(ctx, fx, fy, fistRadius, fistRadius * 0.92, spec.armorAccent, ink, 1.6);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(fx - fistRadius * 0.45, fy - fistRadius * 0.2);
    ctx.lineTo(fx + fistRadius * 0.45, fy - fistRadius * 0.2);
    ctx.moveTo(fx - fistRadius * 0.25, fy - fistRadius * 0.55);
    ctx.lineTo(fx - fistRadius * 0.25, fy + fistRadius * 0.35);
    ctx.moveTo(fx + fistRadius * 0.2, fy - fistRadius * 0.55);
    ctx.lineTo(fx + fistRadius * 0.2, fy + fistRadius * 0.35);
    ctx.stroke();
  };

  if (isStrike) {
    // Forward barrage punch + secondary cocked fist + phantom afterimage fists
    drawMuscularArm(cx - 21, cy - 14, cx - 28, cy - 2, cx - 18, cy + 7, 6.5);
    drawMuscularArm(cx + 21, cy - 14, cx + 30, cy - 12, cx + 44, cy - 10, 8.5);
    for (let i = 0; i < 3; i++) {
      const rx = cx + 28 + i * 10;
      const ry = cy - 24 + i * 15;
      fillEllipse(ctx, rx, ry, 7, 5, `${spec.auraCore}99`, spec.auraOuter, 1.3);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(rx - 18, ry);
      ctx.lineTo(rx - 4, ry);
      ctx.stroke();
    }
  } else if (isUltimate) {
    // Raised arms unleashing radiant vertical energy pillars
    drawMuscularArm(cx - 21, cy - 14, cx - 32, cy - 26, cx - 26, cy - 42, 7.5);
    drawMuscularArm(cx + 21, cy - 14, cx + 32, cy - 26, cx + 26, cy - 42, 7.5);
    ctx.strokeStyle = spec.auraCore;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy - 44);
    ctx.lineTo(cx - 26, cy - 60);
    ctx.moveTo(cx + 26, cy - 44);
    ctx.lineTo(cx + 26, cy - 60);
    ctx.stroke();
  } else {
    // Sculpted hovering guardian combat stance
    drawMuscularArm(cx - 21, cy - 14, cx - 28, cy + 1, cx - 18, cy + 10, 6.5);
    drawMuscularArm(cx + 21, cy - 14, cx + 28, cy + 1, cx + 18, cy + 10, 6.5);
  }

  // 5. Expressive Humanoid Spirit Head, Human Ears, Anime Hair/Crest & Fierce Jawline
  const headY = cy - 31;
  const headGrad = ctx.createLinearGradient(cx, headY - 14, cx, headY + 12);
  headGrad.addColorStop(0, spec.skinTop);
  headGrad.addColorStop(1, spec.skinBot);

  // Flowing anime spirit hair / mane behind cranium
  drawPolygon(
    ctx,
    [
      [cx - 12, headY - 6],
      [cx - 16, headY - 17],
      [cx - 7, headY - 15],
      [cx, headY - 24],
      [cx + 7, headY - 15],
      [cx + 16, headY - 17],
      [cx + 12, headY - 6],
      [cx + 9, headY + 2],
      [cx - 9, headY + 2],
    ],
    spec.hasArmorPlates ? spec.armorAccent : spec.auraOuter,
    ink,
    1.5
  );

  // Pointed / sculpted humanoid ears
  fillEllipse(ctx, cx - 10, headY + 1, 2.2, 3.6, spec.skinBot, ink, 1.2);
  fillEllipse(ctx, cx + 10, headY + 1, 2.2, 3.6, spec.skinBot, ink, 1.2);

  // Sculpted jawline & cranium
  drawPolygon(
    ctx,
    [
      [cx - 9.5, headY - 8],
      [cx - 5, headY - 12],
      [cx + 5, headY - 12],
      [cx + 9.5, headY - 8],
      [cx + 8.5, headY + 4],
      [cx + 4, headY + 10.5],
      [cx, headY + 12.5],
      [cx - 4, headY + 10.5],
      [cx - 8.5, headY + 4],
    ],
    headGrad,
    ink,
    1.7
  );

  // Spiritual Horns / Crown Crest (archetype distinct, sharp anime silhouette)
  if (spec.hasHorns) {
    drawPolygon(
      ctx,
      [
        [cx - 8, headY - 8],
        [cx - 18, headY - 24],
        [cx - 3, headY - 12],
      ],
      spec.armorAccent,
      ink,
      1.4
    );
    drawPolygon(
      ctx,
      [
        [cx + 8, headY - 8],
        [cx + 18, headY - 24],
        [cx + 3, headY - 12],
      ],
      spec.armorAccent,
      ink,
      1.4
    );
  } else {
    // Swept anime bangs / winged tiara crest
    drawPolygon(
      ctx,
      [
        [cx - 7, headY - 10],
        [cx, headY - 22],
        [cx + 7, headY - 10],
        [cx + 2, headY - 6],
        [cx - 2, headY - 6],
      ],
      spec.auraCore,
      ink,
      1.3
    );
  }

  // Sharp furrowed anime brow shadow + glowing expressive dual eyes (NO single visor!)
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 8, headY - 4);
  ctx.lineTo(cx - 1.5, headY - 1.5);
  ctx.moveTo(cx + 8, headY - 4);
  ctx.lineTo(cx + 1.5, headY - 1.5);
  ctx.stroke();

  drawPolygon(
    ctx,
    [
      [cx - 7.5, headY - 2.5],
      [cx - 2, headY - 0.8],
      [cx - 3.2, headY + 1.8],
      [cx - 7, headY + 1.0],
    ],
    spec.eyeGlow
  );
  drawPolygon(
    ctx,
    [
      [cx + 7.5, headY - 2.5],
      [cx + 2, headY - 0.8],
      [cx + 3.2, headY + 1.8],
      [cx + 7, headY + 1.0],
    ],
    spec.eyeGlow
  );

  // Cheekbone shade, sharp nose bridge & stoic mouth line
  ctx.strokeStyle = spec.muscleShade;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(cx, headY + 0.5);
  ctx.lineTo(cx, headY + 5.2);
  ctx.moveTo(cx - 2.8, headY + 8);
  ctx.lineTo(cx + 2.8, headY + 8);
  ctx.stroke();

  ctx.restore();
}

export function buildAllStandSpritesheets(scene: Phaser.Scene): void {
  (Object.keys(STAND_VISUAL_SPECS) as StandArchetypeId[]).forEach((archId) => {
    const spec = STAND_VISUAL_SPECS[archId];
    if (scene.textures.exists(spec.textureKey)) return;

    const canvas = document.createElement('canvas');
    canvas.width = STAND_FRAME_W * STAND_COLS;
    canvas.height = STAND_FRAME_H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.imageSmoothingEnabled = false;

    for (let col = 0; col < STAND_COLS; col++) {
      drawStandFrame(ctx, col * STAND_FRAME_W, 0, col, spec);
    }

    const tex = scene.textures.addCanvas(spec.textureKey, canvas);
    if (tex) {
      for (let c = 0; c < STAND_COLS; c++) {
        tex.add(c, 0, c * STAND_FRAME_W, 0, STAND_FRAME_W, STAND_FRAME_H);
      }
    }

    if (!scene.anims.exists(`stand_${archId}_guard`)) {
      scene.anims.create({
        key: `stand_${archId}_guard`,
        frames: [
          { key: spec.textureKey, frame: 1 },
          { key: spec.textureKey, frame: 2 },
        ],
        frameRate: 4.5,
        repeat: -1,
      });
    }
    if (!scene.anims.exists(`stand_${archId}_strike`)) {
      scene.anims.create({
        key: `stand_${archId}_strike`,
        frames: [{ key: spec.textureKey, frame: 3 }],
        frameRate: 10,
        repeat: 0,
      });
    }
    if (!scene.anims.exists(`stand_${archId}_ultimate`)) {
      scene.anims.create({
        key: `stand_${archId}_ultimate`,
        frames: [{ key: spec.textureKey, frame: 4 }],
        frameRate: 8,
        repeat: 0,
      });
    }
  });
}

export function drawStandPreviewToCanvas(
  canvas: HTMLCanvasElement,
  archetypeId: StandArchetypeId,
  frameCol = 1
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;

  const off = document.createElement('canvas');
  off.width = STAND_FRAME_W;
  off.height = STAND_FRAME_H;
  const octx = off.getContext('2d')!;
  const spec = STAND_VISUAL_SPECS[archetypeId] ?? STAND_VISUAL_SPECS.caos;
  drawStandFrame(octx, 0, 0, frameCol % STAND_COLS, spec);
  ctx.drawImage(off, 0, 0, canvas.width, canvas.height);
}
