import { WeaponItem } from '../../types/game';

export type StatusEffectKind = 'burn' | 'freeze' | 'shock';

export interface ActiveStatusEffect {
  kind: StatusEffectKind;
  remainingSec: number;
  durationSec: number;
  tickAccumSec: number;
  tickIntervalSec: number;
  potency: number;
  stacks: number;
  stunRemainingSec: number;
}

export interface StatusEffectSpec {
  kind: StatusEffectKind;
  labelPt: string;
  durationSec: number;
  tickIntervalSec: number;
  maxStacks: number;
  primaryColor: number;
  secondaryColor: number;
  textColor: string;
  tintColor: number;
  moveSpeedMult: number;
  attackRateMult: number;
  damageTakenMult: number;
  stunOnApplySec: number;
}

export interface StatusTickResult {
  burnDamage: number;
  shockDamage: number;
  speedMultiplier: number;
  attackRateMultiplier: number;
  damageTakenMultiplier: number;
  isStunned: boolean;
  activeKinds: StatusEffectKind[];
}

export const STATUS_EFFECT_SPECS: Record<StatusEffectKind, StatusEffectSpec> = {
  burn: {
    kind: 'burn',
    labelPt: 'QUEIMADURA',
    durationSec: 4.2,
    tickIntervalSec: 0.65,
    maxStacks: 3,
    primaryColor: 0xf97316,
    secondaryColor: 0xfef08a,
    textColor: '#fb923c',
    tintColor: 0xff8a4c,
    moveSpeedMult: 1.0,
    attackRateMult: 1.0,
    damageTakenMult: 1.0,
    stunOnApplySec: 0,
  },
  freeze: {
    kind: 'freeze',
    labelPt: 'CONGELADO',
    durationSec: 3.5,
    tickIntervalSec: 0.9,
    maxStacks: 2,
    primaryColor: 0x38bdf8,
    secondaryColor: 0xe0f2fe,
    textColor: '#67e8f9',
    tintColor: 0x7dd3fc,
    moveSpeedMult: 0.48,
    attackRateMult: 0.55,
    damageTakenMult: 1.0,
    stunOnApplySec: 0,
  },
  shock: {
    kind: 'shock',
    labelPt: 'CHOQUE',
    durationSec: 2.8,
    tickIntervalSec: 0.85,
    maxStacks: 2,
    primaryColor: 0xfacc15,
    secondaryColor: 0x7dd3fc,
    textColor: '#fde047',
    tintColor: 0xfef08a,
    moveSpeedMult: 0.85,
    attackRateMult: 0.82,
    damageTakenMult: 1.18,
    stunOnApplySec: 0.36,
  },
};

export function resolveStatusEffectFromElement(
  element?: WeaponItem['element'] | string | null
): StatusEffectKind | null {
  if (!element) return null;
  const norm = element.trim().toLowerCase();
  if (norm === 'fogo' || norm === 'fogo sobrenatural' || norm === 'fire' || norm === 'burn') {
    return 'burn';
  }
  if (norm === 'gelo' || norm === 'arcano' || norm === 'ice' || norm === 'frost' || norm === 'freeze') {
    return 'freeze';
  }
  if (norm === 'relâmpago' || norm === 'relampago' || norm === 'vazio' || norm === 'lightning' || norm === 'shock') {
    return 'shock';
  }
  return null;
}

export function computeStatusPotency(
  kind: StatusEffectKind,
  attackPower: number,
  magicPower: number,
  isHeavyOrSpecial = false
): number {
  const baseStat =
    kind === 'burn'
      ? Math.max(attackPower, magicPower) * 0.24
      : kind === 'shock'
      ? Math.max(attackPower, magicPower) * 0.2
      : 1;
  const mult = isHeavyOrSpecial ? 1.35 : 1.0;
  return Math.max(kind === 'freeze' ? 1 : 4, Math.round(baseStat * mult));
}

export function applyStatusEffect(
  effects: ActiveStatusEffect[],
  kind: StatusEffectKind,
  potency: number,
  durationScale = 1.0
): { applied: ActiveStatusEffect; isNewProc: boolean } {
  const spec = STATUS_EFFECT_SPECS[kind];
  const duration = Math.max(0.6, spec.durationSec * durationScale);
  const existing = effects.find((e) => e.kind === kind);

  if (existing) {
    existing.remainingSec = Math.max(existing.remainingSec, duration);
    existing.durationSec = duration;
    existing.stacks = Math.min(spec.maxStacks, existing.stacks + 1);
    existing.potency = Math.max(existing.potency, potency);
    if (spec.stunOnApplySec > 0) {
      existing.stunRemainingSec = Math.max(existing.stunRemainingSec, spec.stunOnApplySec * 0.65);
    }
    return { applied: existing, isNewProc: false };
  }

  const created: ActiveStatusEffect = {
    kind,
    remainingSec: duration,
    durationSec: duration,
    tickAccumSec: 0,
    tickIntervalSec: spec.tickIntervalSec,
    potency,
    stacks: 1,
    stunRemainingSec: spec.stunOnApplySec,
  };
  effects.push(created);
  return { applied: created, isNewProc: true };
}

export function tickStatusEffects(effects: ActiveStatusEffect[], dt: number): StatusTickResult {
  let burnDamage = 0;
  let shockDamage = 0;
  let speedMultiplier = 1.0;
  let attackRateMultiplier = 1.0;
  let damageTakenMultiplier = 1.0;
  let isStunned = false;
  const activeKinds: StatusEffectKind[] = [];

  for (let i = effects.length - 1; i >= 0; i--) {
    const eff = effects[i];
    const spec = STATUS_EFFECT_SPECS[eff.kind];
    eff.remainingSec -= dt;
    if (eff.stunRemainingSec > 0) {
      eff.stunRemainingSec = Math.max(0, eff.stunRemainingSec - dt);
      if (eff.stunRemainingSec > 0) {
        isStunned = true;
      }
    }

    eff.tickAccumSec += dt;
    while (eff.tickAccumSec >= eff.tickIntervalSec && eff.remainingSec > -eff.tickIntervalSec * 0.25) {
      eff.tickAccumSec -= eff.tickIntervalSec;
      if (eff.kind === 'burn') {
        const stackFactor = 1 + (eff.stacks - 1) * 0.35;
        burnDamage += Math.max(3, Math.round(eff.potency * stackFactor));
      } else if (eff.kind === 'shock') {
        const stackFactor = 1 + (eff.stacks - 1) * 0.25;
        shockDamage += Math.max(3, Math.round(eff.potency * 0.85 * stackFactor));
      }
    }

    if (eff.remainingSec <= 0) {
      effects.splice(i, 1);
      continue;
    }

    activeKinds.push(eff.kind);
    const stackSlowAdjust = eff.kind === 'freeze' && eff.stacks > 1 ? 0.85 : 1.0;
    speedMultiplier = Math.min(speedMultiplier, spec.moveSpeedMult * stackSlowAdjust);
    attackRateMultiplier = Math.min(attackRateMultiplier, spec.attackRateMult * stackSlowAdjust);
    damageTakenMultiplier = Math.max(damageTakenMultiplier, spec.damageTakenMult);
  }

  return {
    burnDamage,
    shockDamage,
    speedMultiplier,
    attackRateMultiplier,
    damageTakenMultiplier,
    isStunned,
    activeKinds,
  };
}

export function getDominantStatusTint(effects: ActiveStatusEffect[]): number | null {
  if (effects.length === 0) return null;
  // Prioritize freeze -> shock -> burn for instant visual silhouette readability
  const freeze = effects.find((e) => e.kind === 'freeze');
  if (freeze) return STATUS_EFFECT_SPECS.freeze.tintColor;
  const shock = effects.find((e) => e.kind === 'shock');
  if (shock) return STATUS_EFFECT_SPECS.shock.tintColor;
  const burn = effects.find((e) => e.kind === 'burn');
  if (burn) return STATUS_EFFECT_SPECS.burn.tintColor;
  return null;
}
