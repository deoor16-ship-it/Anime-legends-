export type CameraPerspectiveMode = 'third_person' | 'first_person';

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

/** Escala de personagens e monstros: menores que antes, para o mundo ter proporção real. */
export const CHAR_SCALE = 0.72;
export const MIN_CAMERA_ZOOM = 0.85;
export const MAX_CAMERA_ZOOM = 2.15;
export const MIN_SHOULDER_PITCH_RAD = -0.95;
export const MAX_SHOULDER_PITCH_RAD = 0.4;
export const MIN_FP_PITCH_RAD = -1.26;
export const MAX_FP_PITCH_RAD = 0.58;

export const CAMERA_MODE_PRESETS: Record<CameraPerspectiveMode, CameraPerspectivePreset> = {
  third_person: {
    mode: 'third_person',
    label: '3ª Pessoa (ombro)',
    shortLabel: '3ª P.',
    description: 'Câmera por cima do ombro esquerdo, girando livremente em volta do herói.',
    sideOffsetTiles: 0.95,
    heightTiles: 1.55,
    backOffsetTiles: 3.4,
    fovDeg: 60,
    targetLiftTiles: 1.38,
    defaultZoom: 1.42,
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
    heightTiles: 1.06,
    backOffsetTiles: 0,
    fovDeg: 78,
    targetLiftTiles: 1.06,
    defaultZoom: 1.42,
    followOffsetY: 0,
    spriteScaleYBoost: 1.0,
    spriteCounterAngleDeg: 0,
  },
};

export function cycleCameraMode(current: CameraPerspectiveMode): CameraPerspectiveMode {
  return current === 'third_person' ? 'first_person' : 'third_person';
}

/** Saves antigos guardavam as câmeras elevadas/2D que foram removidas. */
export function normalizeCameraMode(mode: unknown): CameraPerspectiveMode {
  return mode === 'first_person' ? 'first_person' : 'third_person';
}

export function clampCameraZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1.42;
  return Math.max(MIN_CAMERA_ZOOM, Math.min(MAX_CAMERA_ZOOM, zoom));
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
 * Câmera em terceira pessoa acima do ombro esquerdo (unidades de tile, 1 tile = 32 px).
 * O pivô fica à esquerda do herói, então ele aparece um pouco à direita do centro.
 * `distanceScale` (0..1) aproxima a câmera quando há parede no caminho.
 */
export function computeShoulderCameraRig(
  anchorX: number,
  anchorY: number,
  anchorZ: number,
  yawRad: number,
  pitchRad: number,
  zoom: number,
  distanceScale = 1,
  /** Largura / altura da tela: em pé a câmera centraliza o herói, abre o ângulo e recua. */
  aspect = 16 / 9
): CameraRig3D {
  const preset = CAMERA_MODE_PRESETS.third_person;
  const pitch = Math.max(MIN_SHOULDER_PITCH_RAD, Math.min(MAX_SHOULDER_PITCH_RAD, clampFirstPersonPitch(pitchRad)));
  const sinY = Math.sin(yawRad);
  const cosY = Math.cos(yawRad);
  const dir = { x: sinY * Math.cos(pitch), y: Math.sin(pitch), z: cosY * Math.cos(pitch) };
  const scale = Math.max(0.2, Math.min(1, distanceScale));
  const narrow = Math.max(0, Math.min(1, (1.5 - aspect) / 1.04));
  const distance = preset.backOffsetTiles * (preset.defaultZoom / clampCameraZoom(zoom)) * scale * (1 + 0.24 * narrow);
  const side = preset.sideOffsetTiles * Math.min(1, scale * 1.4) * (1 - 0.82 * narrow);
  const pivot = { x: anchorX + cosY * side, y: anchorY + preset.heightTiles, z: anchorZ - sinY * side };

  return {
    position: {
      x: pivot.x - dir.x * distance,
      y: Math.max(anchorY + 0.45, pivot.y - dir.y * distance),
      z: pivot.z - dir.z * distance,
    },
    lookAt: { x: pivot.x + dir.x * 8, y: pivot.y + dir.y * 8, z: pivot.z + dir.z * 8 },
    fovDeg: preset.fovDeg + 12 * narrow,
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
  return (cameraMode === 'first_person' || cameraMode === 'third_person') && !isModalOpen && effectiveDeviceMode === 'pc';
}
