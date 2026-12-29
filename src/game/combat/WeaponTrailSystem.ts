import { WeaponCategory } from '../../types/game';

export type WeaponTrailStyle =
  | 'razor_iaido'       // Katana: razor-thin hyper-fast curved crescent + parallel speed streaks
  | 'arcane_ribbon'     // Cajado Arcano: swirling celestial mana ribbon helix + starlight motes
  | 'dragon_thrust'     // Lança: tapered spearhead piercing cone + supersonic slipstream chevrons
  | 'wind_arrow_wake'   // Arco: recurve bowstring snap arc + emerald wind-shear ribbons
  | 'titan_cleave'      // Espadão: heavy broadsword molten-amber wedge smear + ember trail
  | 'twin_cross'        // Espadas Duplas: intertwined twin-blade cyan/magenta ribbons
  | 'runic_spiral'      // Grimório: fluttering golden page-sigils + indigo rune ribbon
  | 'ether_crescent'    // Lâminas Mágicas: twin violet-cyan crescent wave blades
  | 'aegis_bash'        // Espada e Escudo: cobalt steel arc + gilded shield shock chevron
  | 'seraph_feathers';  // Armas Espirituais: seraphic gold/violet feather-blade streaks

export interface WeaponTrailProfile {
  category: WeaponCategory;
  style: WeaponTrailStyle;
  primaryColor: number;
  secondaryColor: number;
  coreColor: number;
  durationSec: number;
  innerRadiusRatio: number;
  outerRadiusRatio: number;
  sweepSpanRad: number;
  streakCount: number;
  emphasizesSilhouette: boolean;
  projectileRibbon: boolean;
}

export interface Point2D {
  x: number;
  y: number;
}

const TRAIL_PROFILES: Record<WeaponCategory, WeaponTrailProfile> = {
  Katana: {
    category: 'Katana',
    style: 'razor_iaido',
    primaryColor: 0xe2e8f0,
    secondaryColor: 0x38bdf8,
    coreColor: 0xffffff,
    durationSec: 0.24,
    innerRadiusRatio: 0.86,
    outerRadiusRatio: 1.06,
    sweepSpanRad: 2.25,
    streakCount: 5,
    emphasizesSilhouette: true,
    projectileRibbon: false,
  },
  'Cajado Arcano': {
    category: 'Cajado Arcano',
    style: 'arcane_ribbon',
    primaryColor: 0x38bdf8,
    secondaryColor: 0xc084fc,
    coreColor: 0xe0f2fe,
    durationSec: 0.34,
    innerRadiusRatio: 0.62,
    outerRadiusRatio: 1.0,
    sweepSpanRad: 1.85,
    streakCount: 6,
    emphasizesSilhouette: true,
    projectileRibbon: true,
  },
  Lança: {
    category: 'Lança',
    style: 'dragon_thrust',
    primaryColor: 0xef4444,
    secondaryColor: 0xfacc15,
    coreColor: 0xfef08a,
    durationSec: 0.24,
    innerRadiusRatio: 0.35,
    outerRadiusRatio: 1.25,
    sweepSpanRad: 0.68,
    streakCount: 4,
    emphasizesSilhouette: true,
    projectileRibbon: false,
  },
  Arco: {
    category: 'Arco',
    style: 'wind_arrow_wake',
    primaryColor: 0x22c55e,
    secondaryColor: 0xbbf7d0,
    coreColor: 0xffffff,
    durationSec: 0.26,
    innerRadiusRatio: 0.52,
    outerRadiusRatio: 1.05,
    sweepSpanRad: 1.25,
    streakCount: 4,
    emphasizesSilhouette: true,
    projectileRibbon: true,
  },
  Espadão: {
    category: 'Espadão',
    style: 'titan_cleave',
    primaryColor: 0xf59e0b,
    secondaryColor: 0xfef3c7,
    coreColor: 0xffffff,
    durationSec: 0.36,
    innerRadiusRatio: 0.66,
    outerRadiusRatio: 1.12,
    sweepSpanRad: 2.65,
    streakCount: 7,
    emphasizesSilhouette: true,
    projectileRibbon: false,
  },
  'Espadas Duplas': {
    category: 'Espadas Duplas',
    style: 'twin_cross',
    primaryColor: 0x38bdf8,
    secondaryColor: 0xc084fc,
    coreColor: 0xe0f2fe,
    durationSec: 0.22,
    innerRadiusRatio: 0.72,
    outerRadiusRatio: 1.02,
    sweepSpanRad: 2.05,
    streakCount: 4,
    emphasizesSilhouette: true,
    projectileRibbon: false,
  },
  Grimório: {
    category: 'Grimório',
    style: 'runic_spiral',
    primaryColor: 0x818cf8,
    secondaryColor: 0xfacc15,
    coreColor: 0xe0e7ff,
    durationSec: 0.3,
    innerRadiusRatio: 0.64,
    outerRadiusRatio: 1.02,
    sweepSpanRad: 1.9,
    streakCount: 6,
    emphasizesSilhouette: true,
    projectileRibbon: true,
  },
  'Lâminas Mágicas': {
    category: 'Lâminas Mágicas',
    style: 'ether_crescent',
    primaryColor: 0xa855f7,
    secondaryColor: 0x38bdf8,
    coreColor: 0xf5d0fe,
    durationSec: 0.24,
    innerRadiusRatio: 0.72,
    outerRadiusRatio: 1.08,
    sweepSpanRad: 2.2,
    streakCount: 5,
    emphasizesSilhouette: true,
    projectileRibbon: true,
  },
  'Espada e Escudo': {
    category: 'Espada e Escudo',
    style: 'aegis_bash',
    primaryColor: 0x60a5fa,
    secondaryColor: 0xfacc15,
    coreColor: 0xf8fafc,
    durationSec: 0.24,
    innerRadiusRatio: 0.68,
    outerRadiusRatio: 1.0,
    sweepSpanRad: 1.9,
    streakCount: 4,
    emphasizesSilhouette: true,
    projectileRibbon: false,
  },
  'Armas Espirituais': {
    category: 'Armas Espirituais',
    style: 'seraph_feathers',
    primaryColor: 0xfacc15,
    secondaryColor: 0xa855f7,
    coreColor: 0xffffff,
    durationSec: 0.26,
    innerRadiusRatio: 0.7,
    outerRadiusRatio: 1.1,
    sweepSpanRad: 2.3,
    streakCount: 6,
    emphasizesSilhouette: true,
    projectileRibbon: true,
  },
};

export function getWeaponTrailProfile(category: WeaponCategory): WeaponTrailProfile {
  return TRAIL_PROFILES[category] ?? TRAIL_PROFILES['Espadas Duplas'];
}

/**
 * Computes a tapered crescent/wedge smear polygon from progress (0..1) that
 * tracks a sweeping blade silhouette across its arc, tapering smoothly at both
 * tail and leading edge.
 */
export function computeArcSmearPolygon(
  ox: number,
  oy: number,
  aimAngle: number,
  radius: number,
  spanRad: number,
  innerRatio: number,
  outerRatio: number,
  progress: number,
  flipDirection: boolean,
  segments = 14
): Point2D[] {
  const clampedP = Math.max(0, Math.min(1, progress));
  const sweepDir = flipDirection ? -1 : 1;
  const startAngle = aimAngle - sweepDir * (spanRad * 0.5);
  // Leading edge already crosses front on swing impact, sweeping out to 100% while tail trails behind
  const leadFrac = Math.min(1, 0.58 + clampedP * 1.15);
  const tailFrac = Math.max(0, Math.pow(clampedP, 1.35) * 0.88);
  if (leadFrac <= tailFrac + 0.02) return [];

  const outerPts: Point2D[] = [];
  const innerPts: Point2D[] = [];
  const steps = Math.max(6, segments);
  const maxBladeThickness = Math.max(3, (outerRatio - innerRatio) * radius);

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const f = tailFrac + (leadFrac - tailFrac) * t;
    const a = startAngle + sweepDir * spanRad * f;
    // Pinched to 0 at tail (t=0) and leading tip (t=1), peaking strongly toward leading 65%
    const widthEnvelope = Math.sin(t * Math.PI) * (0.45 + 0.55 * t);
    const rOut = radius * outerRatio - (1 - t) * maxBladeThickness * 0.1;
    const rIn = rOut - maxBladeThickness * widthEnvelope;
    outerPts.push({ x: ox + Math.cos(a) * rOut, y: oy + Math.sin(a) * rOut });
    innerPts.push({ x: ox + Math.cos(a) * rIn, y: oy + Math.sin(a) * rIn });
  }

  return [...outerPts, ...innerPts.reverse()];
}

/**
 * Computes spearhead piercing cone & slipstream chevron coordinates for Lança attacks.
 */
export function computeSpearThrustGeometry(
  ox: number,
  oy: number,
  aimAngle: number,
  reachPx: number,
  progress: number,
  chevronCount = 3
): {
  tip: Point2D;
  cone: [Point2D, Point2D, Point2D, Point2D];
  chevrons: Array<[Point2D, Point2D, Point2D]>;
} {
  const clampedP = Math.max(0, Math.min(1, progress));
  const thrust = Math.sin(Math.min(1, clampedP * 1.35) * (Math.PI * 0.5));
  const dx = Math.cos(aimAngle);
  const dy = Math.sin(aimAngle);
  const nx = -dy;
  const ny = dx;

  const baseDist = 14 + reachPx * 0.18 * clampedP;
  const tipDist = 26 + reachPx * (0.55 + 0.55 * thrust);
  const halfW = Math.max(3, 9.5 * (1 - clampedP * 0.45));

  const tip = { x: ox + dx * tipDist, y: oy + dy * tipDist };
  const midDist = baseDist + (tipDist - baseDist) * 0.42;

  const cone: [Point2D, Point2D, Point2D, Point2D] = [
    { x: ox + dx * baseDist, y: oy + dy * baseDist },
    { x: ox + dx * midDist + nx * halfW, y: oy + dy * midDist + ny * halfW },
    tip,
    { x: ox + dx * midDist - nx * halfW, y: oy + dy * midDist - ny * halfW },
  ];

  const chevrons: Array<[Point2D, Point2D, Point2D]> = [];
  for (let i = 0; i < chevronCount; i++) {
    const d = baseDist + ((tipDist - baseDist) * (i + 1)) / (chevronCount + 1);
    const w = halfW * (0.95 - i * 0.18) + 4;
    chevrons.push([
      { x: ox + dx * (d - 10) + nx * w, y: oy + dy * (d - 10) + ny * w },
      { x: ox + dx * (d + 4), y: oy + dy * (d + 4) },
      { x: ox + dx * (d - 10) - nx * w, y: oy + dy * (d - 10) - ny * w },
    ]);
  }

  return { tip, cone, chevrons };
}

/**
 * Computes swirling arcane helix points & starlight motes for Cajado Arcano / Grimório.
 */
export function computeStaffArcaneRibbon(
  ox: number,
  oy: number,
  aimAngle: number,
  reachPx: number,
  progress: number,
  nodeCount = 10
): { strandA: Point2D[]; strandB: Point2D[] } {
  const clampedP = Math.max(0, Math.min(1, progress));
  const dx = Math.cos(aimAngle);
  const dy = Math.sin(aimAngle);
  const nx = -dy;
  const ny = dx;

  const strandA: Point2D[] = [];
  const strandB: Point2D[] = [];
  const totalLen = Math.max(36, reachPx * (0.55 + 0.75 * clampedP));

  for (let i = 0; i <= nodeCount; i++) {
    const t = i / nodeCount;
    const dist = 10 + totalLen * t;
    const phase = t * Math.PI * 2.6 - clampedP * Math.PI * 2.4;
    const amp = 14.5 * Math.sin(t * Math.PI) * (1 - clampedP * 0.22);
    strandA.push({
      x: ox + dx * dist + nx * Math.sin(phase) * amp,
      y: oy + dy * dist + ny * Math.sin(phase) * amp,
    });
    strandB.push({
      x: ox + dx * dist - nx * Math.sin(phase) * amp,
      y: oy + dy * dist - ny * Math.sin(phase) * amp,
    });
  }

  return { strandA, strandB };
}

/**
 * Computes recurve bowstring snap arc & wind-shear arrow wake lines for Arco attacks.
 */
export function computeBowReleaseWake(
  ox: number,
  oy: number,
  aimAngle: number,
  reachPx: number,
  progress: number,
  step = 0
): {
  bowStringCurve: [Point2D, Point2D, Point2D];
  windShearLines: Array<{ start: Point2D; end: Point2D }>;
} {
  const clampedP = Math.max(0, Math.min(1, progress));
  const dx = Math.cos(aimAngle);
  const dy = Math.sin(aimAngle);
  const nx = -dy;
  const ny = dx;

  const bowX = ox + dx * 16;
  const bowY = oy + dy * 16;
  const limbSpan = 17;
  // Bowstring oscillates rapidly after release
  const stringRecoil = Math.sin(clampedP * Math.PI * 4) * (1 - clampedP) * 9;

  const bowStringCurve: [Point2D, Point2D, Point2D] = [
    { x: bowX + nx * limbSpan, y: bowY + ny * limbSpan },
    { x: bowX + dx * stringRecoil, y: bowY + dy * stringRecoil },
    { x: bowX - nx * limbSpan, y: bowY - ny * limbSpan },
  ];

  const spreadOffsets = step === 2 ? [-0.2, 0, 0.2] : step === 1 ? [-0.09, 0.09] : [0];
  const windShearLines: Array<{ start: Point2D; end: Point2D }> = [];
  const trailTravel = 24 + reachPx * clampedP;

  for (const offset of spreadOffsets) {
    const a = aimAngle + offset;
    const adx = Math.cos(a);
    const ady = Math.sin(a);
    const anx = -ady;
    const any = adx;
    for (const side of [-4.5, 4.5]) {
      windShearLines.push({
        start: {
          x: bowX + adx * Math.max(0, trailTravel - 32) + anx * side,
          y: bowY + ady * Math.max(0, trailTravel - 32) + any * side,
        },
        end: {
          x: bowX + adx * trailTravel + anx * (side * 0.45),
          y: bowY + ady * trailTravel + any * (side * 0.45),
        },
      });
    }
  }

  return { bowStringCurve, windShearLines };
}
