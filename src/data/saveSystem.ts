import { GameSettings, SaveGameData, StandData, WeaponCategory } from '../types/game';
import {
  DEFAULT_AUDIO_MIX,
  DEFAULT_KEYBINDS,
  DEFAULT_MOUSE_SENSITIVITY,
  clampMouseSensitivity,
  normalizeAudioMix,
  normalizeKeybinds,
} from './controlsConfig';
import { ARMOR_CATALOG, INITIAL_STANDS, WEAPON_CATALOG, WEAPON_CATEGORIES } from './items';

const SAVE_KEY = 'anime_legends_eldoria_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  muted: false,
  showTouchControls: 'auto',
  deviceMode: 'auto',
  graphicsQuality: 'auto',
  cameraShake: true,
  showDamageNumbers: true,
  cameraMode: 'third_person',
  mouseSensitivity: DEFAULT_MOUSE_SENSITIVITY,
  keybinds: { ...DEFAULT_KEYBINDS },
  audioMix: { ...DEFAULT_AUDIO_MIX },
  hudBottomCollapsed: false,
};

export function normalizeSaveData(parsed: SaveGameData): SaveGameData {
  if (!parsed.settings) {
    parsed.settings = {
      ...DEFAULT_SETTINGS,
      keybinds: { ...DEFAULT_KEYBINDS },
      audioMix: { ...DEFAULT_AUDIO_MIX },
    };
  } else {
    if (parsed.settings.cameraMode !== 'first_person') {
      parsed.settings.cameraMode = 'third_person';
    }
    if (!parsed.settings.deviceMode) {
      parsed.settings.deviceMode = 'auto';
    }
    if (!parsed.settings.graphicsQuality) {
      parsed.settings.graphicsQuality = 'auto';
    }
    parsed.settings.mouseSensitivity = clampMouseSensitivity(parsed.settings.mouseSensitivity);
    parsed.settings.keybinds = normalizeKeybinds(parsed.settings.keybinds);
    parsed.settings.audioMix = normalizeAudioMix(parsed.settings.audioMix);
    parsed.settings.hudBottomCollapsed = Boolean(parsed.settings.hudBottomCollapsed);
  }
  const prog = parsed.progress;
  if (prog.attributes && typeof prog.attributes.luck !== 'number') {
    prog.attributes.luck = 5;
  }

  // Ensure all weapon mastery entries exist for newly added weapon categories
  for (const cat of WEAPON_CATEGORIES as WeaponCategory[]) {
    if (!prog.masteries[cat]) {
      prog.masteries[cat] = {
        category: cat,
        level: 1,
        xp: 0,
        xpToNext: 100,
        unlockedPassives: [],
        awakened: false,
      };
    }
  }

  // Enrich owned armors so legacy items carry outfitId & compatibility metadata
  if (Array.isArray(prog.armorsOwned)) {
    prog.armorsOwned = prog.armorsOwned.map((arm) => {
      const ref = ARMOR_CATALOG.find((c) => c.id === arm.id);
      return ref
        ? {
            ...ref,
            ...arm,
            outfitId: ref.outfitId,
            allowedClasses: ref.allowedClasses,
            requiredLevel: ref.requiredLevel,
          }
        : arm;
    });
  }

  // Enrich owned weapons with catalog special color & compatibility metadata without overwriting upgrades
  if (Array.isArray(prog.weaponsOwned)) {
    prog.weaponsOwned = prog.weaponsOwned.map((wpn) => {
      const baseId = wpn.baseWeaponId ?? wpn.id.split('__')[0];
      const ref = WEAPON_CATALOG.find((c) => c.id === baseId || c.id === wpn.id);
      return ref
        ? {
            ...wpn,
            requiredLevel: wpn.requiredLevel ?? ref.requiredLevel,
            allowedClasses: wpn.allowedClasses ?? ref.allowedClasses,
            specialPrimaryColor: wpn.specialPrimaryColor ?? ref.specialPrimaryColor,
            specialSecondaryColor: wpn.specialSecondaryColor ?? ref.specialSecondaryColor,
          }
        : wpn;
    });
  }

  if (!prog.skillRanks || typeof prog.skillRanks !== 'object') {
    prog.skillRanks = {};
  }
  if (prog.trackedQuestId === undefined) {
    prog.trackedQuestId = prog.quests?.find((q) => q.status === 'active')?.id ?? null;
  }
  if (prog.pinnedMapTarget === undefined) {
    prog.pinnedMapTarget = null;
  }
  if (Array.isArray(prog.quests)) {
    prog.quests = prog.quests.map((q) => ({
      ...q,
      abandonable: q.abandonable ?? q.category !== 'Principal',
    }));
  }

  // Migrate legacy Stands -> 9 Distinct JoJo-Style Humanoid Stands without losing unlock/level
  const legacyPrimary = prog.stands?.find((s) => s.id === 'stand_vazio_carmesim');
  const legacySecondary = prog.stands?.find((s) => s.id === 'stand_tempestade_prata');

  const migratedStands: StandData[] = INITIAL_STANDS.map((template) => {
    const existing = prog.stands?.find((s) => s.id === template.id);
    if (existing) {
      return { ...template, ...existing, archetypeId: template.archetypeId };
    }
    if (template.id === 'stand_caos' && legacyPrimary) {
      return {
        ...template,
        unlocked: legacyPrimary.unlocked,
        level: legacyPrimary.level,
        xp: legacyPrimary.xp,
        powerBonus: Math.max(template.powerBonus, legacyPrimary.powerBonus),
      };
    }
    if (template.id === 'stand_vazio' && legacySecondary) {
      return {
        ...template,
        unlocked: legacySecondary.unlocked,
        level: legacySecondary.level,
        xp: legacySecondary.xp,
        powerBonus: Math.max(template.powerBonus, legacySecondary.powerBonus),
      };
    }
    return { ...template };
  });

  prog.stands = migratedStands;

  if (prog.activeStandId === 'stand_vazio_carmesim') {
    prog.activeStandId = 'stand_caos';
  } else if (prog.activeStandId === 'stand_tempestade_prata') {
    prog.activeStandId = 'stand_vazio';
  }

  return parsed;
}

export function hasSaveGame(): boolean {
  try {
    return localStorage.getItem(SAVE_KEY) !== null;
  } catch {
    return false;
  }
}

export function saveGame(data: SaveGameData): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(): SaveGameData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveGameData;
    if (!parsed || typeof parsed.version !== 'number' || !parsed.progress) {
      return null;
    }
    return normalizeSaveData(parsed);
  } catch {
    return null;
  }
}

export function clearSaveGame(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore storage errors
  }
}
