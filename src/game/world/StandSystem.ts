import { StandArchetypeId } from '../../types/game';

export type StandActionState =
  | 'hidden'
  | 'summon'
  | 'guard'
  | 'dash_strike'
  | 'skill_burst'
  | 'ultimate'
  | 'vanish';

export type StandSkillBehavior =
  | 'abyssal_crush'
  | 'aegis_bastion'
  | 'void_warp_flurry'
  | 'eclipse_twin_wave'
  | 'celestial_feather_fan'
  | 'chrono_knives'
  | 'voltaic_chain'
  | 'phoenix_homing_flame'
  | 'glacial_lances';

export type StandUltimateBehavior =
  | 'chaos_fissures'
  | 'order_sanctuary'
  | 'void_implosion'
  | 'eclipse_vortex'
  | 'divine_sky_beams'
  | 'time_stop_knives'
  | 'thunder_judgment'
  | 'phoenix_supernova'
  | 'abyssal_singularity';

export interface StandAbilitySpec {
  archetypeId: StandArchetypeId;
  skillMode: StandSkillBehavior;
  ultimateMode: StandUltimateBehavior;
  primaryColor: number;
  secondaryColor: number;
  skillRangePx: number;
  ultimateRangePx: number;
  skillStatus?: 'burn' | 'freeze' | 'shock' | 'knockback' | 'shield';
  ultimateStatus?: 'burn' | 'freeze' | 'shock' | 'timestop' | 'heal_and_burn' | 'pull_and_freeze';
  sfxPitchMult: number;
}

export const STAND_ABILITY_SPECS: Record<StandArchetypeId, StandAbilitySpec> = {
  caos: {
    archetypeId: 'caos',
    skillMode: 'abyssal_crush',
    ultimateMode: 'chaos_fissures',
    primaryColor: 0x9333ea,
    secondaryColor: 0x312e81,
    skillRangePx: 145,
    ultimateRangePx: 230,
    skillStatus: 'knockback',
    sfxPitchMult: 0.85,
  },
  ordem: {
    archetypeId: 'ordem',
    skillMode: 'aegis_bastion',
    ultimateMode: 'order_sanctuary',
    primaryColor: 0xfacc15,
    secondaryColor: 0xf8fafc,
    skillRangePx: 165,
    ultimateRangePx: 240,
    skillStatus: 'shield',
    sfxPitchMult: 1.05,
  },
  vazio: {
    archetypeId: 'vazio',
    skillMode: 'void_warp_flurry',
    ultimateMode: 'void_implosion',
    primaryColor: 0x38bdf8,
    secondaryColor: 0x1d4ed8,
    skillRangePx: 220,
    ultimateRangePx: 260,
    skillStatus: 'shock',
    ultimateStatus: 'shock',
    sfxPitchMult: 1.32,
  },
  eclipse: {
    archetypeId: 'eclipse',
    skillMode: 'eclipse_twin_wave',
    ultimateMode: 'eclipse_vortex',
    primaryColor: 0xef4444,
    secondaryColor: 0x9333ea,
    skillRangePx: 270,
    ultimateRangePx: 235,
    sfxPitchMult: 0.96,
  },
  divino: {
    archetypeId: 'divino',
    skillMode: 'celestial_feather_fan',
    ultimateMode: 'divine_sky_beams',
    primaryColor: 0xfde047,
    secondaryColor: 0xffffff,
    skillRangePx: 320,
    ultimateRangePx: 290,
    sfxPitchMult: 1.24,
  },
  cronos: {
    archetypeId: 'cronos',
    skillMode: 'chrono_knives',
    ultimateMode: 'time_stop_knives',
    primaryColor: 0xfacc15,
    secondaryColor: 0x2dd4bf,
    skillRangePx: 340,
    ultimateRangePx: 265,
    skillStatus: 'freeze',
    ultimateStatus: 'timestop',
    sfxPitchMult: 1.15,
  },
  tempestade: {
    archetypeId: 'tempestade',
    skillMode: 'voltaic_chain',
    ultimateMode: 'thunder_judgment',
    primaryColor: 0x6366f1,
    secondaryColor: 0xfde047,
    skillRangePx: 310,
    ultimateRangePx: 300,
    skillStatus: 'shock',
    ultimateStatus: 'shock',
    sfxPitchMult: 1.42,
  },
  fenix: {
    archetypeId: 'fenix',
    skillMode: 'phoenix_homing_flame',
    ultimateMode: 'phoenix_supernova',
    primaryColor: 0xf97316,
    secondaryColor: 0xfef08a,
    skillRangePx: 310,
    ultimateRangePx: 250,
    skillStatus: 'burn',
    ultimateStatus: 'heal_and_burn',
    sfxPitchMult: 1.08,
  },
  abismo: {
    archetypeId: 'abismo',
    skillMode: 'glacial_lances',
    ultimateMode: 'abyssal_singularity',
    primaryColor: 0x2563eb,
    secondaryColor: 0xe879f9,
    skillRangePx: 330,
    ultimateRangePx: 260,
    skillStatus: 'freeze',
    ultimateStatus: 'pull_and_freeze',
    sfxPitchMult: 0.9,
  },
};

export function getStandAbilitySpec(archetypeId?: StandArchetypeId | null): StandAbilitySpec {
  if (archetypeId && STAND_ABILITY_SPECS[archetypeId]) {
    return STAND_ABILITY_SPECS[archetypeId];
  }
  return STAND_ABILITY_SPECS.caos;
}

export interface StandKinematicState {
  state: StandActionState;
  archetypeId: StandArchetypeId;
  x: number;
  y: number;
  facingX: number;
  facingY: number;
  stateTimerMs: number;
  targetX: number | null;
  targetY: number | null;
  activeUntilMs: number;
  attackCooldownUntilMs: number;
  ultimateCooldownUntilMs: number;
}

export function createInitialStandKinematic(
  archetypeId: StandArchetypeId = 'caos'
): StandKinematicState {
  return {
    state: 'hidden',
    archetypeId,
    x: 0,
    y: 0,
    facingX: 0,
    facingY: 1,
    stateTimerMs: 0,
    targetX: null,
    targetY: null,
    activeUntilMs: 0,
    attackCooldownUntilMs: 0,
    ultimateCooldownUntilMs: 0,
  };
}

export function computeStandGuardAnchor(
  playerX: number,
  playerY: number,
  facingX: number,
  facingY: number,
  timeMs: number
): { x: number; y: number } {
  const len = Math.hypot(facingX, facingY) || 1;
  const nx = facingX / len;
  const ny = facingY / len;
  // Float behind Deoor's shoulder with subtle anime breathing bob
  const sideX = -ny * 18;
  const sideY = nx * 10;
  const bob = Math.sin(timeMs * 0.0055) * 5;
  return {
    x: playerX - nx * 36 + sideX,
    y: playerY - ny * 28 - 18 + sideY + bob,
  };
}

export function triggerStandSummon(
  st: StandKinematicState,
  archetypeId: StandArchetypeId,
  playerX: number,
  playerY: number,
  facingX: number,
  facingY: number,
  nowMs: number,
  durationMs = 15000
): StandKinematicState {
  const anchor = computeStandGuardAnchor(playerX, playerY, facingX, facingY, nowMs);
  return {
    ...st,
    archetypeId,
    state: 'summon',
    x: anchor.x,
    y: anchor.y,
    facingX,
    facingY,
    stateTimerMs: 260,
    targetX: null,
    targetY: null,
    activeUntilMs: nowMs + durationMs,
  };
}

export function triggerStandDashStrike(
  st: StandKinematicState,
  targetX: number,
  targetY: number,
  nowMs: number,
  cooldownMs = 1400
): StandKinematicState {
  return {
    ...st,
    state: 'dash_strike',
    stateTimerMs: 360,
    targetX,
    targetY,
    attackCooldownUntilMs: nowMs + cooldownMs,
  };
}

export function triggerStandUltimate(
  st: StandKinematicState,
  targetX: number,
  targetY: number,
  nowMs: number,
  cooldownMs = 9500
): StandKinematicState {
  return {
    ...st,
    state: 'ultimate',
    stateTimerMs: 650,
    targetX,
    targetY,
    ultimateCooldownUntilMs: nowMs + cooldownMs,
    activeUntilMs: Math.max(st.activeUntilMs, nowMs + 4500),
  };
}

export const STAND_HOLD_THRESHOLD_MS = 380;

export function computeStandTransformDurationSec(standLevel: number): number {
  const lvl = Math.max(1, Math.floor(standLevel || 1));
  return Math.round((6.5 + (lvl - 1) * 1.8) * 10) / 10;
}

export function computeStandTransformDamageMult(standLevel: number): number {
  const lvl = Math.max(1, Math.floor(standLevel || 1));
  return Math.round((1.35 + (lvl - 1) * 0.12) * 100) / 100;
}

export function stepStandKinematic(
  st: StandKinematicState,
  dtMs: number,
  nowMs: number,
  playerX: number,
  playerY: number,
  facingX: number,
  facingY: number,
  isTransformed = false
): StandKinematicState {
  if (st.state === 'hidden') return st;

  const anchor = isTransformed
    ? { x: playerX, y: playerY - 2 }
    : computeStandGuardAnchor(playerX, playerY, facingX, facingY, nowMs);
  let nextState: StandActionState = st.state;
  let timer = Math.max(0, st.stateTimerMs - dtMs);

  if (nowMs >= st.activeUntilMs && st.state === 'guard') {
    nextState = 'vanish';
    timer = 260;
  } else if (timer <= 0) {
    if (st.state === 'summon' || st.state === 'dash_strike' || st.state === 'skill_burst' || st.state === 'ultimate') {
      nextState = nowMs >= st.activeUntilMs ? 'vanish' : 'guard';
      timer = nextState === 'vanish' ? 260 : 0;
    } else if (st.state === 'vanish') {
      return {
        ...st,
        state: 'hidden',
        stateTimerMs: 0,
        targetX: null,
        targetY: null,
      };
    }
  }

  let goalX = anchor.x;
  let goalY = anchor.y;
  let lerpSpeed = isTransformed ? 0.55 : 0.16;

  if (
    (nextState === 'dash_strike' || nextState === 'skill_burst' || nextState === 'ultimate') &&
    st.targetX !== null &&
    st.targetY !== null
  ) {
    goalX = st.targetX;
    goalY = st.targetY - 12;
    lerpSpeed = 0.32;
  }

  const blend = Math.min(1, lerpSpeed * (dtMs / 16.67));
  return {
    ...st,
    state: nextState,
    stateTimerMs: timer,
    x: st.x + (goalX - st.x) * blend,
    y: st.y + (goalY - st.y) * blend,
    facingX,
    facingY,
  };
}
