export type CameraPerspectiveMode = 'angled_3d' | 'front_3d' | 'top_down' | 'first_person';

export interface CameraPerspectivePreset {
  mode: CameraPerspectiveMode;
  label: string;
  shortLabel: string;
  description: string;
  /** 3D camera lateral offset in tile units (+X gives angled side view). */
  sideOffsetTiles: number;
  /** 3D camera height above ground in tile units (+Y). */
  heightTiles: number;
  /** 3D camera distance behind target in tile units (+Z south). */
  backOffsetTiles: number;
  /** Vertical field of view in degrees for PerspectiveCamera. */
  fovDeg: number;
  /** Vertical look-at target height above ground in tile units. */
  targetLiftTiles: number;
  /** Phaser 2D fallback zoom / relative zoom anchor. */
  defaultZoom: number;
  followOffsetY: number;
  spriteScaleYBoost: number;
  spriteCounterAngleDeg: number;
}

export interface CameraRig3D {
  position: { x: number; y: number; z: number };
  lookAt: { x: number; y: number; z: number };
  fovDeg: number;
}

export const MIN_CAMERA_ZOOM = 0.85;
export const MAX_CAMERA_ZOOM = 2.15;
export const MAX_ORBIT_YAW_DEG = 48;
export const MIN_FP_PITCH_RAD = -1.26;
export const MAX_FP_PITCH_RAD = 0.58;

export const CAMERA_MODE_PRESETS: Record<CameraPerspectiveMode, CameraPerspectivePreset> = {
  angled_3d: {
    mode: 'angled_3d',
    label: '3D Lateral',
    shortLabel: '3D Lat.',
    description: 'Câmera 3D em perspectiva lateral inclinada com personagens e cenários em pé.',
    sideOffsetTiles: 4.3,
    heightTiles: 9.8,
    backOffsetTiles: 14.2,
    fovDeg: 42,
    targetLiftTiles: 0.78,
    defaultZoom: 1.42,
    followOffsetY: 0,
    spriteScaleYBoost: 1.0,
    spriteCounterAngleDeg: 0,
  },
  front_3d: {
    mode: 'front_3d',
    label: '3D Frontal',
    shortLabel: '3D Front.',
    description: 'Câmera 3D frontal estilo diorama HD-2D com profundidade de cenário.',
    sideOffsetTiles: 0,
    heightTiles: 10.4,
    backOffsetTiles: 14.6,
    fovDeg: 42,
    targetLiftTiles: 0.78,
    defaultZoom: 1.44,
    followOffsetY: 0,
    spriteScaleYBoost: 1.0,
    spriteCounterAngleDeg: 0,
  },
  top_down: {
    mode: 'top_down',
    label: '2D Clássica',
    shortLabel: '2D',
    description: 'Visão ortográfica clássica vista de cima.',
    sideOffsetTiles: 0,
    heightTiles: 14,
    backOffsetTiles: 0.01,
    fovDeg: 35,
    targetLiftTiles: 0,
    defaultZoom: 1.52,
    followOffsetY: 0,
    spriteScaleYBoost: 1.0,
    spriteCounterAngleDeg: 0,
  },
  first_person: {
    mode: 'first_person',
    label: '1ª Pessoa',
    shortLabel: '1ª P.',
    description: 'Visão em primeira pessoa vendo armas nas mãos, pés ao olhar para baixo e Stand ao lado.',
    sideOffsetTiles: 0,
    heightTiles: 1.44,
    backOffsetTiles: 0,
    fovDeg: 78,
    targetLiftTiles: 1.44,
    defaultZoom: 1.42,
    followOffsetY: 0,
    spriteScaleYBoost: 1.0,
    spriteCounterAngleDeg: 0,
  },
};

export function cycleCameraMode(current: CameraPerspectiveMode): CameraPerspectiveMode {
  if (current === 'angled_3d') return 'front_3d';
  if (current === 'front_3d') return 'top_down';
  if (current === 'top_down') return 'first_person';
  return 'angled_3d';
}

export function clampCameraZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1.42;
  return Math.max(MIN_CAMERA_ZOOM, Math.min(MAX_CAMERA_ZOOM, zoom));
}

export function clampOrbitYawDeg(yawDeg: number): number {
  if (!Number.isFinite(yawDeg)) return 0;
  return Math.max(-MAX_ORBIT_YAW_DEG, Math.min(MAX_ORBIT_YAW_DEG, yawDeg));
}

export function clampFirstPersonPitch(pitchRad: number): number {
  if (!Number.isFinite(pitchRad)) return -0.18;
  return Math.max(MIN_FP_PITCH_RAD, Math.min(MAX_FP_PITCH_RAD, pitchRad));
}

export function computeCameraLookAheadOffset(
  velX: number,
  velY: number,
  mode: CameraPerspectiveMode
): { x: number; y: number } {
  if (mode === 'first_person') {
    return { x: 0, y: 0 };
  }
  const vx = Math.max(-1, Math.min(1, velX));
  const vy = Math.max(-1, Math.min(1, velY));
  if (mode === 'top_down') {
    return { x: vx * 10, y: vy * 8 };
  }
  return { x: vx * 18, y: vy * 12 };
}

/**
 * Computes first-person eye camera rig placed cleanly at upper-chest/eye anchor so hands,
 * weapons, Stand, and feet (when looking down) are clearly framed without head clipping.
 */
export function computeFirstPersonCameraRig(
  anchorX: number,
  anchorY: number,
  anchorZ: number,
  yawRad: number,
  pitchRad: number,
  bobY = 0,
  forwardOffsetTiles = -0.04
): CameraRig3D {
  const pitch = clampFirstPersonPitch(pitchRad);
  const sinY = Math.sin(yawRad);
  const cosY = Math.cos(yawRad);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  const eyeX = anchorX + sinY * forwardOffsetTiles;
  const eyeY = anchorY + CAMERA_MODE_PRESETS.first_person.heightTiles + bobY;
  const eyeZ = anchorZ + cosY * forwardOffsetTiles;

  const lookDist = 8.0;
  return {
    position: { x: eyeX, y: eyeY, z: eyeZ },
    lookAt: {
      x: eyeX + sinY * cosP * lookDist,
      y: eyeY + sinP * lookDist,
      z: eyeZ + cosY * cosP * lookDist,
    },
    fovDeg: CAMERA_MODE_PRESETS.first_person.fovDeg,
  };
}

/**
 * Computes the true 3D camera world position & look-at target (in tile units, 1 tile = 32 px).
 */
export function compute3DCameraRig(
  targetX: number,
  targetZ: number,
  targetY: number,
  mode: CameraPerspectiveMode,
  zoom: number,
  orbitYawDeg = 0,
  lookAheadX = 0,
  lookAheadZ = 0,
  isInterior = false
): CameraRig3D {
  if (mode === 'first_person') {
    const yawRad = (orbitYawDeg * Math.PI) / 180;
    return computeFirstPersonCameraRig(targetX, targetY, targetZ, yawRad, -0.18, 0);
  }
  const preset = CAMERA_MODE_PRESETS[mode];
  const clampedZoom = clampCameraZoom(zoom);
  // Higher zoom moves camera closer to character; indoor rooms pull slightly closer too
  const zoomFactor = (preset.defaultZoom / clampedZoom) * (isInterior ? 0.86 : 1.0);

  const yawRad = (clampOrbitYawDeg(orbitYawDeg) * Math.PI) / 180;
  const baseSide = preset.sideOffsetTiles * zoomFactor;
  const baseBack = preset.backOffsetTiles * zoomFactor;

  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const rotatedSide = baseSide * cosY + baseBack * sinY;
  const rotatedBack = -baseSide * sinY + baseBack * cosY;

  const lookX = targetX + lookAheadX;
  const lookZ = targetZ + lookAheadZ;
  const lookY = targetY + preset.targetLiftTiles;

  return {
    position: {
      x: lookX + rotatedSide,
      y: Math.max(2.2, targetY + preset.heightTiles * zoomFactor),
      z: lookZ + rotatedBack,
    },
    lookAt: {
      x: lookX,
      y: lookY,
      z: lookZ,
    },
    fovDeg: preset.fovDeg,
  };
}

/**
 * Intersects a 3D ray with a horizontal ground plane y = planeY.
 */
export function intersectRayWithHorizontalPlane(
  origin: { x: number; y: number; z: number },
  dir: { x: number; y: number; z: number },
  planeY = 0
): { x: number; z: number } | null {
  if (Math.abs(dir.y) < 1e-5) return null;
  const t = (planeY - origin.y) / dir.y;
  if (t <= 0 || !Number.isFinite(t)) return null;
  return {
    x: origin.x + dir.x * t,
    z: origin.z + dir.z * t,
  };
}

export function resolveEffectiveDeviceMode(
  deviceMode: 'auto' | 'pc' | 'mobile' | undefined,
  showTouchControls: 'auto' | 'always' | 'off',
  isMobileViewport: boolean
): 'pc' | 'mobile' {
  if (deviceMode === 'mobile') return 'mobile';
  if (deviceMode === 'pc') return 'pc';
  if (showTouchControls === 'always') return 'mobile';
  if (showTouchControls === 'off') return 'pc';
  return isMobileViewport ? 'mobile' : 'pc';
}

export function resolveShowTouchControls(
  deviceMode: 'auto' | 'pc' | 'mobile' | undefined,
  showTouchControls: 'auto' | 'always' | 'off',
  isMobileViewport: boolean
): boolean {
  if (deviceMode === 'mobile') return showTouchControls !== 'off';
  if (deviceMode === 'pc') return showTouchControls === 'always';
  return showTouchControls === 'always' || (showTouchControls === 'auto' && isMobileViewport);
}

export function shouldUseFreeMouseLook(
  cameraMode: CameraPerspectiveMode,
  isModalOpen: boolean,
  effectiveDeviceMode: 'pc' | 'mobile'
): boolean {
  return cameraMode === 'first_person' && !isModalOpen && effectiveDeviceMode === 'pc';
}
