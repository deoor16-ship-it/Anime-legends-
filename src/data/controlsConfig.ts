import { AudioMixSettings, ControlActionId, GameSettings, KeybindMap } from '../types/game';

export const DEFAULT_AUDIO_MIX: AudioMixSettings = {
  master: 0.85,
  sfx: 0.9,
  music: 0.55,
  ambient: 0.45,
  voice: 0.7,
};

export const DEFAULT_MOUSE_SENSITIVITY = 1.0;
export const MIN_MOUSE_SENSITIVITY = 0.2;
export const MAX_MOUSE_SENSITIVITY = 3.0;

export const DEFAULT_KEYBINDS: KeybindMap = {
  moveUp: 'KeyW',
  moveDown: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  sprint: 'ShiftLeft',
  attack: 'Mouse0',
  heavy: 'Mouse2',
  jump: 'Space',
  roll: 'ShiftLeft',
  dodge: 'KeyK',
  interact: 'KeyF',
  special: 'Digit1',
  stand: 'KeyQ',
  standAttack: 'KeyR',
  standUltimate: 'KeyT',
  fruit: 'KeyE',
  fruitSpecial: 'Digit2',
  potion: 'KeyH',
  skill1: 'Digit3',
  skill2: 'Digit4',
  skill3: 'Digit5',
  skillsMenu: 'KeyU',
  inventoryMenu: 'KeyI',
  statusMenu: 'KeyC',
  powersMenu: 'KeyV',
  questsMenu: 'KeyL',
  mapMenu: 'KeyM',
  cameraToggle: 'KeyN',
};

export interface ControlActionMeta {
  id: ControlActionId;
  label: string;
  group: 'Movimento' | 'Combate' | 'Habilidades' | 'Menus';
}

export const CONTROL_ACTIONS: ControlActionMeta[] = [
  { id: 'moveUp', label: 'Mover para Cima', group: 'Movimento' },
  { id: 'moveDown', label: 'Mover para Baixo', group: 'Movimento' },
  { id: 'moveLeft', label: 'Mover para Esquerda', group: 'Movimento' },
  { id: 'moveRight', label: 'Mover para Direita', group: 'Movimento' },
  { id: 'jump', label: 'Salto', group: 'Movimento' },
  { id: 'roll', label: 'Rolar', group: 'Movimento' },
  { id: 'dodge', label: 'Esquiva', group: 'Movimento' },
  { id: 'sprint', label: 'Correr', group: 'Movimento' },

  { id: 'attack', label: 'Ataque Básico', group: 'Combate' },
  { id: 'heavy', label: 'Ataque Forte', group: 'Combate' },
  { id: 'special', label: 'Especial da Arma', group: 'Combate' },
  { id: 'interact', label: 'Interagir', group: 'Combate' },
  { id: 'potion', label: 'Poção / Elixir', group: 'Combate' },

  { id: 'stand', label: 'Stand (Seg: Virar)', group: 'Habilidades' },
  { id: 'standAttack', label: 'Ataque do Stand', group: 'Habilidades' },
  { id: 'standUltimate', label: 'Ult. Stand', group: 'Habilidades' },
  { id: 'fruit', label: 'Poder da Fruta', group: 'Habilidades' },
  { id: 'fruitSpecial', label: 'Especial da Fruta', group: 'Habilidades' },
  { id: 'skill1', label: 'Habilidade 1', group: 'Habilidades' },
  { id: 'skill2', label: 'Habilidade 2', group: 'Habilidades' },
  { id: 'skill3', label: 'Habilidade 3', group: 'Habilidades' },

  { id: 'skillsMenu', label: 'Abrir Skills', group: 'Menus' },
  { id: 'inventoryMenu', label: 'Abrir Inventário', group: 'Menus' },
  { id: 'statusMenu', label: 'Abrir Status', group: 'Menus' },
  { id: 'powersMenu', label: 'Stands e Frutas', group: 'Menus' },
  { id: 'questsMenu', label: 'Abrir Missões', group: 'Menus' },
  { id: 'mapMenu', label: 'Abrir Mapa', group: 'Menus' },
  { id: 'cameraToggle', label: 'Alternar Câmera', group: 'Menus' },
];

export function clampMouseSensitivity(value: unknown): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : DEFAULT_MOUSE_SENSITIVITY;
  return Math.max(MIN_MOUSE_SENSITIVITY, Math.min(MAX_MOUSE_SENSITIVITY, Math.round(num * 20) / 20));
}

export function clampVolume(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

export function normalizeAudioMix(raw?: Partial<AudioMixSettings>): AudioMixSettings {
  return {
    master: clampVolume(raw?.master, DEFAULT_AUDIO_MIX.master),
    sfx: clampVolume(raw?.sfx, DEFAULT_AUDIO_MIX.sfx),
    music: clampVolume(raw?.music, DEFAULT_AUDIO_MIX.music),
    ambient: clampVolume(raw?.ambient, DEFAULT_AUDIO_MIX.ambient),
    voice: clampVolume(raw?.voice, DEFAULT_AUDIO_MIX.voice),
  };
}

export function normalizeKeybinds(raw?: Partial<KeybindMap>): KeybindMap {
  const out: KeybindMap = { ...DEFAULT_KEYBINDS };
  if (!raw) return out;
  for (const key of Object.keys(DEFAULT_KEYBINDS) as ControlActionId[]) {
    const candidate = raw[key];
    if (typeof candidate === 'string' && candidate.trim().length > 0 && candidate.length <= 24) {
      out[key] = candidate;
    }
  }
  return out;
}

export function resolveKeybinds(settings?: Partial<GameSettings> | null): KeybindMap {
  return normalizeKeybinds(settings?.keybinds);
}

export function formatKeyCodeLabel(code: string): string {
  if (!code) return '—';
  if (code === 'Mouse0') return 'LMB';
  if (code === 'Mouse1') return 'MMB';
  if (code === 'Mouse2') return 'RMB';
  if (code === 'Space') return 'Space';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'Ctrl';
  if (code === 'AltLeft' || code === 'AltRight') return 'Alt';
  if (code === 'Escape') return 'Esc';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  if (code.startsWith('Key') && code.length === 4) return code.slice(3);
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
  return code;
}

/**
 * Checks whether a KeyboardEvent `code` matches a binding (treating Left/Right Shift equivalently).
 */
export function doesCodeMatchBinding(eventCode: string, binding: string): boolean {
  if (eventCode === binding) return true;
  if (
    (binding === 'ShiftLeft' || binding === 'ShiftRight') &&
    (eventCode === 'ShiftLeft' || eventCode === 'ShiftRight')
  ) {
    return true;
  }
  if (
    (binding === 'ControlLeft' || binding === 'ControlRight') &&
    (eventCode === 'ControlLeft' || eventCode === 'ControlRight')
  ) {
    return true;
  }
  if (
    (binding === 'AltLeft' || binding === 'AltRight') &&
    (eventCode === 'AltLeft' || eventCode === 'AltRight')
  ) {
    return true;
  }
  return false;
}

/**
 * Computes normalized aim vector from player world coords to cursor world coords,
 * falling back cleanly when cursor sits right on top of the player.
 */
export function computeWorldAimVector(
  playerX: number,
  playerY: number,
  targetX: number,
  targetY: number,
  fallbackX: number,
  fallbackY: number
): { x: number; y: number; distance: number; valid: boolean } {
  const dx = targetX - playerX;
  const dy = targetY - playerY;
  const dist = Math.hypot(dx, dy);
  if (dist >= 6 && Number.isFinite(dx) && Number.isFinite(dy)) {
    return { x: dx / dist, y: dy / dist, distance: dist, valid: true };
  }
  const fLen = Math.hypot(fallbackX, fallbackY) || 1;
  return { x: fallbackX / fLen, y: fallbackY / fLen, distance: 0, valid: false };
}

/**
 * Assigns a new key/mouse code to `action`, swapping out any duplicate in the same group
 * (while intentionally allowing `roll` and `sprint` to share Shift when desired).
 */
export function assignKeybind(
  current: KeybindMap,
  action: ControlActionId,
  newCode: string
): KeybindMap {
  const next: KeybindMap = { ...current };
  const prevCode = current[action];
  const allowSharedWithShift =
    (action === 'roll' || action === 'sprint') &&
    (newCode === 'ShiftLeft' || newCode === 'ShiftRight');

  if (!allowSharedWithShift) {
    const meta = CONTROL_ACTIONS.find((a) => a.id === action);
    for (const other of CONTROL_ACTIONS) {
      if (other.id === action) continue;
      if (
        (other.id === 'roll' && action === 'sprint') ||
        (other.id === 'sprint' && action === 'roll')
      ) {
        continue;
      }
      if (next[other.id] === newCode && other.group === meta?.group) {
        next[other.id] = prevCode;
      } else if (next[other.id] === newCode && other.group !== 'Menus' && meta?.group !== 'Menus') {
        next[other.id] = prevCode;
      }
    }
  }
  next[action] = newCode;
  return next;
}
