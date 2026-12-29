import { WeaponCategory } from '../../types/game';

export type TimingGrade = 'opener' | 'perfect' | 'good' | 'early' | 'late';

export type FinisherKind =
  | 'katana_iaijutsu_dimensional'
  | 'staff_arcane_supernova'
  | 'grimoire_eternal_seals'
  | 'spear_dragon_meteor'
  | 'dual_cross_tempest'
  | 'greatsword_titan_fissure'
  | 'magic_blade_ether_crescent'
  | 'shield_aegis_radiant'
  | 'bow_tempest_volley'
  | 'spirit_seraph_chorus';

export interface WeaponFinisherSpec {
  id: FinisherKind;
  category: WeaponCategory;
  name: string;
  callout: string;
  accentHex: string;
  secondaryHex: string;
  accentColor: number;
  secondaryColor: number;
  // Timing curve offsets AFTER attackCooldown finishes (seconds)
  sweetStartDelaySec: number;
  sweetEndDelaySec: number;
  goodEndDelaySec: number;
  windowDurationSec: number;
  // Damage multipliers
  step2BaseMult: number;
  finisherBaseMult: number;
  perfectBonusMult: number;
  goodBonusMult: number;
  chainSynergyMult: number;
}

export interface ComboTrackerState {
  step: 0 | 1 | 2;
  elapsedSinceAttackSec: number;
  cooldownSec: number;
  windowOpen: boolean;
  perfectChainCount: number;
  lastTimingGrade: TimingGrade | null;
  lastMultiplier: number;
  lastFinisherName: string | null;
  recentFeedbackTimerSec: number;
}

export interface ComboHudSnapshot {
  active: boolean;
  step: number; // 1..3 during combo, 0 when idle
  maxSteps: number;
  windowOpen: boolean;
  windowProgress: number; // 0..1 across total timing bar
  sweetSpotStart: number; // 0..1 normalized start on bar
  sweetSpotEnd: number; // 0..1 normalized end on bar
  inSweetSpot: boolean;
  lastTimingGrade: TimingGrade | null;
  lastMultiplier: number;
  finisherName: string;
  justFinished: boolean;
}

export interface ComboAdvanceResult {
  executedStep: 0 | 1 | 2;
  isFinisher: boolean;
  timingGrade: TimingGrade;
  damageMultiplier: number;
  finisherSpec: WeaponFinisherSpec;
  nextState: ComboTrackerState;
}

const FINISHER_SPECS: Record<WeaponCategory, WeaponFinisherSpec> = {
  Katana: {
    id: 'katana_iaijutsu_dimensional',
    category: 'Katana',
    name: 'Corte Dimensional Iaijutsu',
    callout: 'IAIJUTSU DIMENSIONAL!',
    accentHex: '#e2e8f0',
    secondaryHex: '#38bdf8',
    accentColor: 0xe2e8f0,
    secondaryColor: 0x38bdf8,
    sweetStartDelaySec: 0.065,
    sweetEndDelaySec: 0.305,
    goodEndDelaySec: 0.56,
    windowDurationSec: 0.9,
    step2BaseMult: 1.15,
    finisherBaseMult: 1.55,
    perfectBonusMult: 0.45,
    goodBonusMult: 0.22,
    chainSynergyMult: 0.15,
  },
  'Cajado Arcano': {
    id: 'staff_arcane_supernova',
    category: 'Cajado Arcano',
    name: 'Supernova Rúnica',
    callout: 'SUPERNOVA RÚNICA!',
    accentHex: '#38bdf8',
    secondaryHex: '#c084fc',
    accentColor: 0x38bdf8,
    secondaryColor: 0xc084fc,
    sweetStartDelaySec: 0.095,
    sweetEndDelaySec: 0.39,
    goodEndDelaySec: 0.68,
    windowDurationSec: 1.06,
    step2BaseMult: 1.14,
    finisherBaseMult: 1.48,
    perfectBonusMult: 0.42,
    goodBonusMult: 0.2,
    chainSynergyMult: 0.14,
  },
  Grimório: {
    id: 'grimoire_eternal_seals',
    category: 'Grimório',
    name: 'Selos do Grimório Eterno',
    callout: 'SELOS ETERNOS!',
    accentHex: '#818cf8',
    secondaryHex: '#facc15',
    accentColor: 0x818cf8,
    secondaryColor: 0xfacc15,
    sweetStartDelaySec: 0.085,
    sweetEndDelaySec: 0.36,
    goodEndDelaySec: 0.64,
    windowDurationSec: 1.0,
    step2BaseMult: 1.15,
    finisherBaseMult: 1.5,
    perfectBonusMult: 0.42,
    goodBonusMult: 0.21,
    chainSynergyMult: 0.15,
  },
  Lança: {
    id: 'spear_dragon_meteor',
    category: 'Lança',
    name: 'Impacto Meteórico do Dragão',
    callout: 'DRAGÃO METEÓRICO!',
    accentHex: '#ef4444',
    secondaryHex: '#fbbf24',
    accentColor: 0xef4444,
    secondaryColor: 0xfbbf24,
    sweetStartDelaySec: 0.08,
    sweetEndDelaySec: 0.35,
    goodEndDelaySec: 0.62,
    windowDurationSec: 0.96,
    step2BaseMult: 1.16,
    finisherBaseMult: 1.5,
    perfectBonusMult: 0.42,
    goodBonusMult: 0.21,
    chainSynergyMult: 0.15,
  },
  'Espadas Duplas': {
    id: 'dual_cross_tempest',
    category: 'Espadas Duplas',
    name: 'Tempestade Cruzada X',
    callout: 'TEMPESTADE CRUZADA!',
    accentHex: '#38bdf8',
    secondaryHex: '#c084fc',
    accentColor: 0x38bdf8,
    secondaryColor: 0xc084fc,
    sweetStartDelaySec: 0.06,
    sweetEndDelaySec: 0.29,
    goodEndDelaySec: 0.54,
    windowDurationSec: 0.88,
    step2BaseMult: 1.14,
    finisherBaseMult: 1.46,
    perfectBonusMult: 0.4,
    goodBonusMult: 0.2,
    chainSynergyMult: 0.14,
  },
  Espadão: {
    id: 'greatsword_titan_fissure',
    category: 'Espadão',
    name: 'Fissura Quebra-Titãs',
    callout: 'FISSURA SÍSMICA!',
    accentHex: '#f59e0b',
    secondaryHex: '#fef08a',
    accentColor: 0xf59e0b,
    secondaryColor: 0xfef08a,
    sweetStartDelaySec: 0.11,
    sweetEndDelaySec: 0.43,
    goodEndDelaySec: 0.74,
    windowDurationSec: 1.14,
    step2BaseMult: 1.2,
    finisherBaseMult: 1.62,
    perfectBonusMult: 0.46,
    goodBonusMult: 0.24,
    chainSynergyMult: 0.16,
  },
  'Lâminas Mágicas': {
    id: 'magic_blade_ether_crescent',
    category: 'Lâminas Mágicas',
    name: 'Crescente do Éter',
    callout: 'CRESCENTE DO ÉTER!',
    accentHex: '#c084fc',
    secondaryHex: '#f472b6',
    accentColor: 0xc084fc,
    secondaryColor: 0xf472b6,
    sweetStartDelaySec: 0.075,
    sweetEndDelaySec: 0.34,
    goodEndDelaySec: 0.6,
    windowDurationSec: 0.94,
    step2BaseMult: 1.15,
    finisherBaseMult: 1.48,
    perfectBonusMult: 0.4,
    goodBonusMult: 0.2,
    chainSynergyMult: 0.14,
  },
  'Espada e Escudo': {
    id: 'shield_aegis_radiant',
    category: 'Espada e Escudo',
    name: 'Égide Radiante',
    callout: 'ÉGIDE RADIANTE!',
    accentHex: '#94a3b8',
    secondaryHex: '#38bdf8',
    accentColor: 0x94a3b8,
    secondaryColor: 0x38bdf8,
    sweetStartDelaySec: 0.08,
    sweetEndDelaySec: 0.35,
    goodEndDelaySec: 0.62,
    windowDurationSec: 0.96,
    step2BaseMult: 1.18,
    finisherBaseMult: 1.45,
    perfectBonusMult: 0.38,
    goodBonusMult: 0.18,
    chainSynergyMult: 0.12,
  },
  Arco: {
    id: 'bow_tempest_volley',
    category: 'Arco',
    name: 'Rajada Relâmpago',
    callout: 'RAJADA RELÂMPAGO!',
    accentHex: '#4ade80',
    secondaryHex: '#facc15',
    accentColor: 0x4ade80,
    secondaryColor: 0xfacc15,
    sweetStartDelaySec: 0.07,
    sweetEndDelaySec: 0.32,
    goodEndDelaySec: 0.58,
    windowDurationSec: 0.92,
    step2BaseMult: 1.12,
    finisherBaseMult: 1.42,
    perfectBonusMult: 0.38,
    goodBonusMult: 0.18,
    chainSynergyMult: 0.14,
  },
  'Armas Espirituais': {
    id: 'spirit_seraph_chorus',
    category: 'Armas Espirituais',
    name: 'Coro Seráfico',
    callout: 'CORO SERÁFICO!',
    accentHex: '#facc15',
    secondaryHex: '#e879f9',
    accentColor: 0xfacc15,
    secondaryColor: 0xe879f9,
    sweetStartDelaySec: 0.07,
    sweetEndDelaySec: 0.33,
    goodEndDelaySec: 0.59,
    windowDurationSec: 0.94,
    step2BaseMult: 1.16,
    finisherBaseMult: 1.52,
    perfectBonusMult: 0.42,
    goodBonusMult: 0.22,
    chainSynergyMult: 0.15,
  },
};

export function createInitialComboState(): ComboTrackerState {
  return {
    step: 0,
    elapsedSinceAttackSec: 0,
    cooldownSec: 0.34,
    windowOpen: false,
    perfectChainCount: 0,
    lastTimingGrade: null,
    lastMultiplier: 1.0,
    lastFinisherName: null,
    recentFeedbackTimerSec: 0,
  };
}

export function getWeaponFinisherSpec(category: WeaponCategory): WeaponFinisherSpec {
  return FINISHER_SPECS[category] ?? FINISHER_SPECS['Espadas Duplas'];
}

export function evaluateComboTiming(
  state: ComboTrackerState,
  spec: WeaponFinisherSpec
): TimingGrade {
  if (!state.windowOpen || state.step === 0) {
    return 'opener';
  }
  const afterRecoverySec = Math.max(0, state.elapsedSinceAttackSec - state.cooldownSec);
  if (afterRecoverySec > spec.windowDurationSec) {
    return 'opener';
  }
  if (afterRecoverySec < spec.sweetStartDelaySec) {
    return 'early';
  }
  if (afterRecoverySec <= spec.sweetEndDelaySec) {
    return 'perfect';
  }
  if (afterRecoverySec <= spec.goodEndDelaySec) {
    return 'good';
  }
  return 'late';
}

export function tickComboState(
  state: ComboTrackerState,
  dt: number,
  category: WeaponCategory
): ComboTrackerState {
  const spec = getWeaponFinisherSpec(category);
  const nextFeedback = Math.max(0, state.recentFeedbackTimerSec - dt);
  if (!state.windowOpen) {
    return {
      ...state,
      recentFeedbackTimerSec: nextFeedback,
    };
  }

  const nextElapsed = state.elapsedSinceAttackSec + dt;
  const maxSpan = state.cooldownSec + spec.windowDurationSec;
  if (nextElapsed > maxSpan) {
    return {
      ...state,
      step: 0,
      elapsedSinceAttackSec: 0,
      windowOpen: false,
      perfectChainCount: 0,
      recentFeedbackTimerSec: nextFeedback,
    };
  }

  return {
    ...state,
    elapsedSinceAttackSec: nextElapsed,
    recentFeedbackTimerSec: nextFeedback,
  };
}

export function advanceComboSequence(
  state: ComboTrackerState,
  category: WeaponCategory,
  nextCooldownSec: number
): ComboAdvanceResult {
  const spec = getWeaponFinisherSpec(category);
  const timingGrade = evaluateComboTiming(state, spec);

  // Determine the step actually executed right now (0, 1, or 2 finisher)
  const executedStep: 0 | 1 | 2 = timingGrade === 'opener' ? 0 : state.step;
  const isFinisher = executedStep === 2;

  let damageMultiplier = 1.0;
  let nextPerfectChain = timingGrade === 'opener' ? 0 : state.perfectChainCount;

  if (executedStep === 0) {
    damageMultiplier = 1.0;
    nextPerfectChain = 0;
  } else if (executedStep === 1) {
    const timingBonus =
      timingGrade === 'perfect'
        ? spec.perfectBonusMult * 0.65
        : timingGrade === 'good'
          ? spec.goodBonusMult * 0.65
          : timingGrade === 'early'
            ? -0.04
            : 0;
    damageMultiplier = Number(Math.max(1.02, spec.step2BaseMult + timingBonus).toFixed(2));
    if (timingGrade === 'perfect') {
      nextPerfectChain += 1;
    }
  } else {
    const timingBonus =
      timingGrade === 'perfect'
        ? spec.perfectBonusMult
        : timingGrade === 'good'
          ? spec.goodBonusMult
          : timingGrade === 'early'
            ? -0.06
            : 0;
    const synergy = nextPerfectChain > 0 && (timingGrade === 'perfect' || timingGrade === 'good')
      ? spec.chainSynergyMult * nextPerfectChain
      : 0;
    damageMultiplier = Number(Math.max(1.28, spec.finisherBaseMult + timingBonus + synergy).toFixed(2));
    if (timingGrade === 'perfect') {
      nextPerfectChain += 1;
    }
  }

  const nextState: ComboTrackerState = isFinisher
    ? {
        step: 0,
        elapsedSinceAttackSec: 0,
        cooldownSec: nextCooldownSec,
        windowOpen: false,
        perfectChainCount: 0,
        lastTimingGrade: timingGrade,
        lastMultiplier: damageMultiplier,
        lastFinisherName: spec.name,
        recentFeedbackTimerSec: 1.15,
      }
    : {
        step: (executedStep + 1) as 1 | 2,
        elapsedSinceAttackSec: 0,
        cooldownSec: nextCooldownSec,
        windowOpen: true,
        perfectChainCount: nextPerfectChain,
        lastTimingGrade: timingGrade,
        lastMultiplier: damageMultiplier,
        lastFinisherName: null,
        recentFeedbackTimerSec: 0.9,
      };

  return {
    executedStep,
    isFinisher,
    timingGrade,
    damageMultiplier,
    finisherSpec: spec,
    nextState,
  };
}

export function getComboHudSnapshot(
  state: ComboTrackerState,
  category: WeaponCategory
): ComboHudSnapshot {
  const spec = getWeaponFinisherSpec(category);
  const totalSpan = Math.max(0.25, state.cooldownSec + spec.windowDurationSec);
  const windowProgress = state.windowOpen
    ? Math.max(0, Math.min(1, state.elapsedSinceAttackSec / totalSpan))
    : 0;
  const sweetSpotStart = Math.max(0.05, Math.min(0.9, (state.cooldownSec + spec.sweetStartDelaySec) / totalSpan));
  const sweetSpotEnd = Math.max(sweetSpotStart + 0.06, Math.min(0.95, (state.cooldownSec + spec.sweetEndDelaySec) / totalSpan));
  const inSweetSpot =
    state.windowOpen &&
    windowProgress >= sweetSpotStart &&
    windowProgress <= sweetSpotEnd;

  const justFinished = !state.windowOpen && Boolean(state.lastFinisherName) && state.recentFeedbackTimerSec > 0;
  const active = state.windowOpen || state.recentFeedbackTimerSec > 0;

  return {
    active,
    step: state.windowOpen ? state.step : justFinished ? 3 : 0,
    maxSteps: 3,
    windowOpen: state.windowOpen,
    windowProgress,
    sweetSpotStart,
    sweetSpotEnd,
    inSweetSpot,
    lastTimingGrade: state.lastTimingGrade,
    lastMultiplier: state.lastMultiplier,
    finisherName: spec.name,
    justFinished,
  };
}

export function formatTimingGradeLabel(grade: TimingGrade | null): string {
  switch (grade) {
    case 'perfect':
      return 'PERFEITO!';
    case 'good':
      return 'PRECISO!';
    case 'early':
      return 'CEDO';
    case 'late':
      return 'NO LIMITE';
    default:
      return 'INÍCIO';
  }
}
