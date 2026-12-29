import { WeaponCategory } from '../../types/game';
import { TimePhase, WeatherKind } from './AtmosphereSystem';

export type AmbientMoteKind =
  | 'pollen'
  | 'spores'
  | 'sakura'
  | 'embers'
  | 'frost'
  | 'void_ash'
  | 'mist'
  | 'crimson_ash';

export interface RegionVisualProfile {
  id: string;
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  sunTintHex: number;
  rimTintHex: number;
  rayColorHex: number;
  rayOpacity: number;
  moteColorHex: number;
  moteSecondaryHex: number;
  moteKind: AmbientMoteKind;
  exposureAdjust: number;
  gradeTintRgba: string;
  vignetteAlpha: number;
}

export interface WetSurfaceParams {
  roughnessScale: number;
  metalnessBoost: number;
  clearcoat: number;
  envMapBoost: number;
}

export interface HeroWeaponEnergyColors {
  primaryHex: number;
  secondaryHex: number;
  emissiveBoost: number;
}

const DEFAULT_PROFILE: RegionVisualProfile = {
  id: 'default',
  skyHex: 0x3b6fa8,
  fogHex: 0x628ec4,
  fogDensity: 0.0072,
  hemiSkyHex: 0x9ac4f8,
  hemiGroundHex: 0x1e284a,
  sunTintHex: 0xffe8c2,
  rimTintHex: 0xa5e6ff,
  rayColorHex: 0xfef08a,
  rayOpacity: 0.1,
  moteColorHex: 0xfef3c7,
  moteSecondaryHex: 0xffffff,
  moteKind: 'pollen',
  exposureAdjust: 1.05,
  gradeTintRgba: 'rgba(18, 28, 62, 0.06)',
  vignetteAlpha: 0.3,
};

const REGION_PROFILES: Record<string, Partial<RegionVisualProfile>> = {
  'Vila de Valdora': {
    skyHex: 0x3d74b0,
    fogHex: 0x6896cc,
    fogDensity: 0.0068,
    hemiSkyHex: 0x9ec8fa,
    hemiGroundHex: 0x222c52,
    sunTintHex: 0xffe6bd,
    rimTintHex: 0xb0e8ff,
    rayColorHex: 0xfde68a,
    rayOpacity: 0.115,
    moteColorHex: 0xfef3c7,
    moteSecondaryHex: 0xfbbf24,
    moteKind: 'pollen',
    exposureAdjust: 1.06,
    gradeTintRgba: 'rgba(22, 32, 68, 0.05)',
    vignetteAlpha: 0.28,
  },
  'Floresta de Eldoria': {
    skyHex: 0x295f75,
    fogHex: 0x3e7d8c,
    fogDensity: 0.0094,
    hemiSkyHex: 0x8de8c8,
    hemiGroundHex: 0x142b33,
    sunTintHex: 0xecfcd8,
    rimTintHex: 0x76f5df,
    rayColorHex: 0xc9fa7e,
    rayOpacity: 0.14,
    moteColorHex: 0x86efac,
    moteSecondaryHex: 0x38bdf8,
    moteKind: 'spores',
    exposureAdjust: 1.03,
    gradeTintRgba: 'rgba(10, 40, 38, 0.06)',
    vignetteAlpha: 0.34,
  },
  'Bosque de Bambu e Sakura': {
    skyHex: 0x456f9e,
    fogHex: 0x789db8,
    fogDensity: 0.0086,
    hemiSkyHex: 0xf7cce2,
    hemiGroundHex: 0x1f3636,
    sunTintHex: 0xffe8ef,
    rimTintHex: 0xfab4d8,
    rayColorHex: 0xfcd8ec,
    rayOpacity: 0.13,
    moteColorHex: 0xf9a8d4,
    moteSecondaryHex: 0x86efac,
    moteKind: 'sakura',
    exposureAdjust: 1.05,
    gradeTintRgba: 'rgba(54, 24, 48, 0.05)',
    vignetteAlpha: 0.29,
  },
  'Floresta Sombria': {
    skyHex: 0x120f24,
    fogHex: 0x1e1638,
    fogDensity: 0.0148,
    hemiSkyHex: 0x8b6fd6,
    hemiGroundHex: 0x07050f,
    sunTintHex: 0xc4b5fd,
    rimTintHex: 0xa855f7,
    rayColorHex: 0xa855f7,
    rayOpacity: 0.11,
    moteColorHex: 0xc084fc,
    moteSecondaryHex: 0x818cf8,
    moteKind: 'void_ash',
    exposureAdjust: 0.96,
    gradeTintRgba: 'rgba(30, 12, 54, 0.12)',
    vignetteAlpha: 0.44,
  },
  'Ruínas Esquecidas': {
    skyHex: 0x181c36,
    fogHex: 0x262d4f,
    fogDensity: 0.0128,
    hemiSkyHex: 0x94a3f2,
    hemiGroundHex: 0x0b0e1e,
    sunTintHex: 0xdbeafe,
    rimTintHex: 0x38bdf8,
    rayColorHex: 0x7dd3fc,
    rayOpacity: 0.12,
    moteColorHex: 0x38bdf8,
    moteSecondaryHex: 0xc084fc,
    moteKind: 'spores',
    exposureAdjust: 0.99,
    gradeTintRgba: 'rgba(18, 22, 52, 0.1)',
    vignetteAlpha: 0.4,
  },
  'Covil do Guardião': {
    skyHex: 0x160b29,
    fogHex: 0x281345,
    fogDensity: 0.0155,
    hemiSkyHex: 0xa855f7,
    hemiGroundHex: 0x090412,
    sunTintHex: 0xd8b4fe,
    rimTintHex: 0xe879f9,
    rayColorHex: 0xc084fc,
    rayOpacity: 0.135,
    moteColorHex: 0xe879f9,
    moteSecondaryHex: 0x38bdf8,
    moteKind: 'void_ash',
    exposureAdjust: 0.97,
    gradeTintRgba: 'rgba(36, 10, 56, 0.13)',
    vignetteAlpha: 0.46,
  },
  'Gruta dos Cogumelos Luminescentes': {
    skyHex: 0x0d2633,
    fogHex: 0x133847,
    fogDensity: 0.0138,
    hemiSkyHex: 0x5eead4,
    hemiGroundHex: 0x071721,
    sunTintHex: 0xccfbf1,
    rimTintHex: 0x2dd4bf,
    rayColorHex: 0x2dd4bf,
    rayOpacity: 0.14,
    moteColorHex: 0x5eead4,
    moteSecondaryHex: 0x38bdf8,
    moteKind: 'spores',
    exposureAdjust: 1.0,
    gradeTintRgba: 'rgba(8, 42, 48, 0.1)',
    vignetteAlpha: 0.4,
  },
  'Cratera Ignis': {
    skyHex: 0x2d1410,
    fogHex: 0x4a2117,
    fogDensity: 0.0128,
    hemiSkyHex: 0xfb923c,
    hemiGroundHex: 0x1c0a07,
    sunTintHex: 0xfed7aa,
    rimTintHex: 0xf97316,
    rayColorHex: 0xfb923c,
    rayOpacity: 0.115,
    moteColorHex: 0xf97316,
    moteSecondaryHex: 0xfde047,
    moteKind: 'embers',
    exposureAdjust: 0.98,
    gradeTintRgba: 'rgba(54, 18, 8, 0.11)',
    vignetteAlpha: 0.42,
  },
  'Santuário Magma': {
    skyHex: 0x2b100d,
    fogHex: 0x4d1d14,
    fogDensity: 0.0135,
    hemiSkyHex: 0xf97316,
    hemiGroundHex: 0x170604,
    sunTintHex: 0xfdba74,
    rimTintHex: 0xef4444,
    rayColorHex: 0xf97316,
    rayOpacity: 0.125,
    moteColorHex: 0xfb923c,
    moteSecondaryHex: 0xfef08a,
    moteKind: 'embers',
    exposureAdjust: 0.98,
    gradeTintRgba: 'rgba(60, 16, 6, 0.12)',
    vignetteAlpha: 0.44,
  },
  'Picos Glaciais': {
    skyHex: 0x2b415e,
    fogHex: 0x466382,
    fogDensity: 0.0112,
    hemiSkyHex: 0xe0f2fe,
    hemiGroundHex: 0x162436,
    sunTintHex: 0xf0f9ff,
    rimTintHex: 0x7dd3fc,
    rayColorHex: 0xbae6fd,
    rayOpacity: 0.105,
    moteColorHex: 0xe0f2fe,
    moteSecondaryHex: 0x7dd3fc,
    moteKind: 'frost',
    exposureAdjust: 1.0,
    gradeTintRgba: 'rgba(20, 44, 72, 0.07)',
    vignetteAlpha: 0.34,
  },
  'Cidadela Glacial Norte': {
    skyHex: 0x223654,
    fogHex: 0x3b587a,
    fogDensity: 0.012,
    hemiSkyHex: 0xbae6fd,
    hemiGroundHex: 0x122036,
    sunTintHex: 0xe0f2fe,
    rimTintHex: 0x38bdf8,
    rayColorHex: 0x7dd3fc,
    rayOpacity: 0.115,
    moteColorHex: 0xbae6fd,
    moteSecondaryHex: 0xffffff,
    moteKind: 'frost',
    exposureAdjust: 0.99,
    gradeTintRgba: 'rgba(18, 38, 68, 0.08)',
    vignetteAlpha: 0.36,
  },
  'Planície de Lavanda Estelar': {
    skyHex: 0x231f4a,
    fogHex: 0x332d63,
    fogDensity: 0.0108,
    hemiSkyHex: 0xd8b4fe,
    hemiGroundHex: 0x130e2b,
    sunTintHex: 0xf3e8ff,
    rimTintHex: 0xc084fc,
    rayColorHex: 0xd8b4fe,
    rayOpacity: 0.12,
    moteColorHex: 0xc084fc,
    moteSecondaryHex: 0xfde68a,
    moteKind: 'spores',
    exposureAdjust: 1.02,
    gradeTintRgba: 'rgba(38, 22, 68, 0.08)',
    vignetteAlpha: 0.35,
  },
  'Cânion Escarlate de Âmbar': {
    skyHex: 0x3c2119,
    fogHex: 0x5c3322,
    fogDensity: 0.0106,
    hemiSkyHex: 0xfcd34d,
    hemiGroundHex: 0x21110b,
    sunTintHex: 0xfde68a,
    rimTintHex: 0xf59e0b,
    rayColorHex: 0xfbbf24,
    rayOpacity: 0.115,
    moteColorHex: 0xfbbf24,
    moteSecondaryHex: 0xf97316,
    moteKind: 'pollen',
    exposureAdjust: 1.01,
    gradeTintRgba: 'rgba(54, 26, 12, 0.08)',
    vignetteAlpha: 0.34,
  },
  'Deserto de Solara': {
    skyHex: 0x3d2e1e,
    fogHex: 0x5e462a,
    fogDensity: 0.0108,
    hemiSkyHex: 0xfef3c7,
    hemiGroundHex: 0x291a0d,
    sunTintHex: 0xfef08a,
    rimTintHex: 0xfbbf24,
    rayColorHex: 0xfde68a,
    rayOpacity: 0.11,
    moteColorHex: 0xfde68a,
    moteSecondaryHex: 0xf59e0b,
    moteKind: 'pollen',
    exposureAdjust: 1.0,
    gradeTintRgba: 'rgba(52, 34, 14, 0.07)',
    vignetteAlpha: 0.34,
  },
  'Bosque dos Cristais': {
    skyHex: 0x1e1840,
    fogHex: 0x2e255e,
    fogDensity: 0.0124,
    hemiSkyHex: 0xc084fc,
    hemiGroundHex: 0x0d0a21,
    sunTintHex: 0xe9d5ff,
    rimTintHex: 0x22d3ee,
    rayColorHex: 0x67e8f9,
    rayOpacity: 0.135,
    moteColorHex: 0x67e8f9,
    moteSecondaryHex: 0xc084fc,
    moteKind: 'spores',
    exposureAdjust: 1.01,
    gradeTintRgba: 'rgba(26, 18, 56, 0.09)',
    vignetteAlpha: 0.38,
  },
  'Observatório Astral': {
    skyHex: 0x131b3d,
    fogHex: 0x1f2b5c,
    fogDensity: 0.012,
    hemiSkyHex: 0x93c5fd,
    hemiGroundHex: 0x080c21,
    sunTintHex: 0xede9fe,
    rimTintHex: 0x60a5fa,
    rayColorHex: 0x818cf8,
    rayOpacity: 0.13,
    moteColorHex: 0xfde68a,
    moteSecondaryHex: 0x60a5fa,
    moteKind: 'spores',
    exposureAdjust: 1.0,
    gradeTintRgba: 'rgba(14, 20, 56, 0.1)',
    vignetteAlpha: 0.4,
  },
  'Arquipélago Coralino': {
    skyHex: 0x1e3f5c,
    fogHex: 0x2d5c7d,
    fogDensity: 0.0096,
    hemiSkyHex: 0x99f6e4,
    hemiGroundHex: 0x0d2838,
    sunTintHex: 0xe0f2fe,
    rimTintHex: 0x2dd4bf,
    rayColorHex: 0x99f6e4,
    rayOpacity: 0.115,
    moteColorHex: 0x5eead4,
    moteSecondaryHex: 0xfb7185,
    moteKind: 'mist',
    exposureAdjust: 1.02,
    gradeTintRgba: 'rgba(12, 42, 54, 0.06)',
    vignetteAlpha: 0.3,
  },
};

export function getRegionVisualProfile(regionName: string): RegionVisualProfile {
  const override = REGION_PROFILES[regionName];
  if (!override) return DEFAULT_PROFILE;
  return {
    ...DEFAULT_PROFILE,
    ...override,
    id: regionName,
  };
}

export function computeWetSurfaceParams(weather: WeatherKind, indoors: boolean): WetSurfaceParams {
  if (indoors) {
    return { roughnessScale: 1.0, metalnessBoost: 0, clearcoat: 0, envMapBoost: 1.0 };
  }
  if (weather === 'Tempestade') {
    return { roughnessScale: 0.56, metalnessBoost: 0.16, clearcoat: 0.72, envMapBoost: 1.48 };
  }
  if (weather === 'Chuva') {
    return { roughnessScale: 0.68, metalnessBoost: 0.11, clearcoat: 0.52, envMapBoost: 1.32 };
  }
  if (weather === 'Brisa Mística') {
    return { roughnessScale: 0.88, metalnessBoost: 0.04, clearcoat: 0.18, envMapBoost: 1.12 };
  }
  return { roughnessScale: 1.0, metalnessBoost: 0, clearcoat: 0, envMapBoost: 1.0 };
}

export function getHeroWeaponEnergyColors(
  category: WeaponCategory,
  handMode: 'shrine' | 'held_right' | 'held_left'
): HeroWeaponEnergyColors | null {
  if (category === 'Espadas Duplas') {
    if (handMode === 'held_left') {
      return { primaryHex: 0xa855f7, secondaryHex: 0xe879f9, emissiveBoost: 0.92 };
    }
    return { primaryHex: 0x22d3ee, secondaryHex: 0x67e8f9, emissiveBoost: 0.92 };
  }
  return null;
}

export function buildCinematicGradeBackground(
  regionName: string,
  phase: TimePhase,
  isBloodMoon: boolean
): { tint: string; vignette: string } {
  const prof = getRegionVisualProfile(regionName);
  if (isBloodMoon) {
    return {
      tint: 'rgba(110, 12, 24, 0.13)',
      vignette:
        'radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, rgba(36, 4, 10, 0.52) 100%)',
    };
  }
  if (phase === 'Noite') {
    return {
      tint: 'rgba(8, 16, 42, 0.12)',
      vignette:
        'radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(4, 8, 22, 0.48) 100%)',
    };
  }
  if (phase === 'Entardecer') {
    return {
      tint: 'rgba(92, 34, 16, 0.09)',
      vignette:
        'radial-gradient(ellipse at center, rgba(0,0,0,0) 54%, rgba(28, 10, 6, 0.4) 100%)',
    };
  }
  if (phase === 'Amanhecer') {
    return {
      tint: 'rgba(72, 42, 58, 0.06)',
      vignette:
        'radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(16, 12, 28, 0.34) 100%)',
    };
  }
  return {
    tint: prof.gradeTintRgba,
    vignette: `radial-gradient(ellipse at center, rgba(0,0,0,0) 56%, rgba(6, 10, 22, ${prof.vignetteAlpha.toFixed(2)}) 100%)`,
  };
}
