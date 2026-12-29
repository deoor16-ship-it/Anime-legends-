import { GraphicsQuality } from '../../types/game';

export type LodTier = 'near' | 'mid' | 'far' | 'culled';

export interface GraphicsQualityProfile {
  dprCap: number;
  shadowsEnabled: boolean;
  shadowMapSize: 512 | 1024 | 2048;
  shadowFrustumHalf: number;
  n8aoEnabled: boolean;
  bloomEnabled: boolean;
  smaaEnabled: boolean;
  vignetteEnabled: boolean;
  postProcessingEnabled: boolean;
  floraRatio: number;
  maxDynamicHalos: number;
  skyDomeEnabled: boolean;
  animationSkipFar: boolean;
}

export interface LodThresholds {
  nearMaxDist: number;
  midMaxDist: number;
  farMaxDist: number;
}

export const DEFAULT_LOD_THRESHOLDS: LodThresholds = {
  nearMaxDist: 14,
  midMaxDist: 28,
  farMaxDist: 46,
};

/** Celular ou tablet: tela de toque como ponteiro principal. */
export function isLikelyMobile(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: coarse)').matches);
}

/**
 * Resolves rendering quality budgets per preset, keeping mobile/low-end hardware smooth
 * while unlocking full N8AO + Bloom + 2048px soft shadows on high-end GPUs.
 */
export function resolveGraphicsQualityProfile(
  quality: GraphicsQuality,
  devicePixelRatio: number,
  isSoftwareGl: boolean,
  isMobile = false
): GraphicsQualityProfile {
  const safeDpr = Math.max(1, Number.isFinite(devicePixelRatio) ? devicePixelRatio : 1);

  if (isSoftwareGl) {
    return {
      dprCap: 1.0,
      shadowsEnabled: false,
      shadowMapSize: 1024,
      shadowFrustumHalf: 20,
      n8aoEnabled: false,
      bloomEnabled: false,
      smaaEnabled: false,
      vignetteEnabled: false,
      postProcessingEnabled: false,
      floraRatio: quality === 'low' ? 0 : 1.0,
      maxDynamicHalos: quality === 'low' ? 10 : 28,
      skyDomeEnabled: true,
      animationSkipFar: true,
    };
  }

  // No celular, "auto" prioriza fluidez: sem sombras em tempo real nem pós-processamento
  if (isMobile && quality === 'auto') {
    return {
      dprCap: Math.min(safeDpr, 1.15),
      shadowsEnabled: false,
      shadowMapSize: 512,
      shadowFrustumHalf: 14,
      n8aoEnabled: false,
      bloomEnabled: false,
      smaaEnabled: false,
      vignetteEnabled: false,
      postProcessingEnabled: false,
      floraRatio: 0.3,
      maxDynamicHalos: 8,
      skyDomeEnabled: true,
      animationSkipFar: true,
    };
  }

  switch (quality) {
    case 'low':
      return {
        dprCap: 0.9,
        shadowsEnabled: false,
        shadowMapSize: 512,
        shadowFrustumHalf: 14,
        n8aoEnabled: false,
        bloomEnabled: false,
        smaaEnabled: false,
        vignetteEnabled: false,
        postProcessingEnabled: false,
        floraRatio: 0,
        maxDynamicHalos: 8,
        skyDomeEnabled: true,
        animationSkipFar: true,
      };
    case 'medium':
      return {
        dprCap: Math.min(safeDpr, 1.35),
        shadowsEnabled: true,
        shadowMapSize: 1024,
        shadowFrustumHalf: 18,
        n8aoEnabled: false,
        bloomEnabled: true,
        smaaEnabled: false,
        vignetteEnabled: true,
        postProcessingEnabled: true,
        floraRatio: 0.6,
        maxDynamicHalos: 18,
        skyDomeEnabled: true,
        animationSkipFar: true,
      };
    case 'high':
      return {
        dprCap: Math.min(safeDpr, 2.0),
        shadowsEnabled: true,
        shadowMapSize: 2048,
        shadowFrustumHalf: 18,
        n8aoEnabled: true,
        bloomEnabled: true,
        smaaEnabled: true,
        vignetteEnabled: true,
        postProcessingEnabled: true,
        floraRatio: 1.0,
        maxDynamicHalos: 28,
        skyDomeEnabled: true,
        animationSkipFar: false,
      };
    case 'auto':
    default:
      return {
        dprCap: Math.min(safeDpr, 1.5),
        shadowsEnabled: true,
        shadowMapSize: 2048,
        shadowFrustumHalf: 18,
        n8aoEnabled: false,
        bloomEnabled: true,
        smaaEnabled: true,
        vignetteEnabled: true,
        postProcessingEnabled: true,
        floraRatio: 0.85,
        maxDynamicHalos: 24,
        skyDomeEnabled: true,
        animationSkipFar: true,
      };
  }
}

/**
 * Computes distance-based LOD tier for 3D actors & props to cut draw/bone/shadow cost.
 */
export function resolveEntityLodTier(
  distSq: number,
  thresholds: LodThresholds = DEFAULT_LOD_THRESHOLDS
): LodTier {
  if (distSq <= thresholds.nearMaxDist * thresholds.nearMaxDist) return 'near';
  if (distSq <= thresholds.midMaxDist * thresholds.midMaxDist) return 'mid';
  if (distSq <= thresholds.farMaxDist * thresholds.farMaxDist) return 'far';
  return 'culled';
}

/**
 * Returns whether an actor at the given LOD tier should cast dynamic real-time shadows.
 */
export function shouldLodCastShadow(tier: LodTier): boolean {
  return tier === 'near';
}

/**
 * Returns whether secondary animation updates (blink, fine hair wave, sigil spin) should tick every frame.
 */
export function shouldLodAnimateFull(tier: LodTier, frameCounter: number): boolean {
  if (tier === 'near' || tier === 'mid') return true;
  if (tier === 'far') return (frameCounter & 1) === 0;
  return false;
}
