export interface EnemyAimTarget {
  x: number;
  y: number;
  hp: number;
}

export interface ProjectileAimResult {
  dirX: number;
  dirY: number;
  targetDistance: number;
  lockedOn: boolean;
}

export interface BallisticProjectileState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

/**
 * Automatically locks onto the nearest living enemy inside the archer's forward cone
 * (or close perimeter fallback) so arrows always fly accurately toward real targets
 * instead of missing sideways.
 */
export function aimProjectileAtNearestEnemy(
  originX: number,
  originY: number,
  defaultDirX: number,
  defaultDirY: number,
  enemies: ReadonlyArray<EnemyAimTarget>,
  maxRange = 460,
  minForwardDot = -0.25
): ProjectileAimResult {
  const fLen = Math.hypot(defaultDirX, defaultDirY) || 1;
  const fnx = defaultDirX / fLen;
  const fny = defaultDirY / fLen;

  let bestScore = Number.POSITIVE_INFINITY;
  let bestEnemy: EnemyAimTarget | null = null;
  let bestDist = maxRange;

  for (const enemy of enemies) {
    if (enemy.hp <= 0) continue;
    const dx = enemy.x - originX;
    const dy = enemy.y - originY;
    const dist = Math.hypot(dx, dy);
    if (dist < 4 || dist > maxRange) continue;

    const nx = dx / dist;
    const ny = dy / dist;
    const dot = nx * fnx + ny * fny;
    // Allow enemies in forward ~210° cone, or very close perimeter (< 140px)
    if (dot < minForwardDot && dist > 140) continue;

    // Prefer close targets well aligned with facing direction
    const anglePenalty = (1 - Math.max(-1, dot)) * 85;
    const score = dist + anglePenalty;
    if (score < bestScore) {
      bestScore = score;
      bestEnemy = enemy;
      bestDist = dist;
    }
  }

  if (!bestEnemy) {
    return {
      dirX: fnx,
      dirY: fny,
      targetDistance: maxRange * 0.65,
      lockedOn: false,
    };
  }

  const dx = bestEnemy.x - originX;
  const dy = bestEnemy.y - originY;
  const len = Math.hypot(dx, dy) || 1;
  return {
    dirX: dx / len,
    dirY: dy / len,
    targetDistance: bestDist,
    lockedOn: true,
  };
}

/**
 * Computes initial vertical velocity (px/s) for a ballistic arrow so it travels in a
 * crisp parabolic arc from bow release height (z ≈ 22) down to target torso height.
 */
export function computeArrowBallisticVz(
  distancePx: number,
  speedPxPerSec: number,
  gravityPxPerSec2 = 420
): number {
  const safeSpeed = Math.max(80, speedPxPerSec);
  const flightTime = Math.max(0.1, Math.min(0.85, distancePx / safeSpeed));
  // Slight loft so arrows rise gently off the bow before descending onto target torso
  return 0.42 * gravityPxPerSec2 * flightTime;
}

/**
 * Integrates 3D arrow ballistic motion with gravity.
 */
export function stepBallisticProjectile(
  state: BallisticProjectileState,
  dtSec: number,
  gravityPxPerSec2 = 420
): BallisticProjectileState {
  const nextVz = state.vz - gravityPxPerSec2 * dtSec;
  const nextX = state.x + state.vx * dtSec;
  const nextY = state.y + state.vy * dtSec;
  const nextZ = Math.max(0, state.z + nextVz * dtSec);
  return {
    x: nextX,
    y: nextY,
    z: nextZ,
    vx: state.vx,
    vy: state.vy,
    vz: nextZ <= 0 ? 0 : nextVz,
  };
}

/**
 * Returns Euler angles (order 'YXZ') aligning a Three.js arrow mesh whose tip points
 * along local +Z so its tip points strictly along the 3D velocity vector (vx, vz, vy).
 */
export function computeArrowOrientation3D(
  vx: number,
  vy: number,
  vz: number
): { yaw: number; pitch: number } {
  const horizSpeed = Math.hypot(vx, vy);
  if (horizSpeed < 1e-4 && Math.abs(vz) < 1e-4) {
    return { yaw: 0, pitch: 0 };
  }
  const yaw = Math.atan2(vx, vy);
  const pitch = -Math.atan2(vz, Math.max(1e-4, horizSpeed));
  return { yaw, pitch };
}
