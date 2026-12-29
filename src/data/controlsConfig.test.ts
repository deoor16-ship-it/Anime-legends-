import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_AUDIO_MIX,
  DEFAULT_KEYBINDS,
  assignKeybind,
  clampMouseSensitivity,
  computeWorldAimVector,
  doesCodeMatchBinding,
  formatKeyCodeLabel,
  normalizeAudioMix,
  normalizeKeybinds,
} from './controlsConfig';

test('mouse sensitivity clamps cleanly to safe gameplay range', () => {
  assert.equal(clampMouseSensitivity(undefined), 1.0);
  assert.equal(clampMouseSensitivity(0.01), 0.2);
  assert.equal(clampMouseSensitivity(9.5), 3.0);
  assert.equal(clampMouseSensitivity(1.37), 1.35);
});

test('audio mix normalizes missing and out-of-range values', () => {
  const mix = normalizeAudioMix({ master: 1.8, sfx: -0.2, music: 0.4 });
  assert.equal(mix.master, 1);
  assert.equal(mix.sfx, 0);
  assert.equal(mix.music, 0.4);
  assert.equal(mix.ambient, DEFAULT_AUDIO_MIX.ambient);
  assert.equal(mix.voice, DEFAULT_AUDIO_MIX.voice);
});

test('formatKeyCodeLabel formats mouse and keyboard codes concisely', () => {
  assert.equal(formatKeyCodeLabel('Mouse0'), 'LMB');
  assert.equal(formatKeyCodeLabel('Mouse2'), 'RMB');
  assert.equal(formatKeyCodeLabel('KeyQ'), 'Q');
  assert.equal(formatKeyCodeLabel('Digit4'), '4');
  assert.equal(formatKeyCodeLabel('ShiftLeft'), 'Shift');
  assert.equal(formatKeyCodeLabel('Space'), 'Space');
});

test('doesCodeMatchBinding handles Left and Right modifiers symmetrically', () => {
  assert.equal(doesCodeMatchBinding('ShiftRight', 'ShiftLeft'), true);
  assert.equal(doesCodeMatchBinding('KeyW', 'KeyW'), true);
  assert.equal(doesCodeMatchBinding('KeyW', 'KeyS'), false);
});

test('assignKeybind swaps conflicting combat bindings cleanly', () => {
  const updated = assignKeybind(DEFAULT_KEYBINDS, 'attack', 'KeyE');
  assert.equal(updated.attack, 'KeyE');
  assert.equal(updated.fruit, 'Mouse0');
});

test('normalizeKeybinds fills defaults safely', () => {
  const kb = normalizeKeybinds({ attack: 'KeyJ' });
  assert.equal(kb.attack, 'KeyJ');
  assert.equal(kb.stand, DEFAULT_KEYBINDS.stand);
});

test('computeWorldAimVector aims accurately toward cursor point and falls back near player', () => {
  const aimed = computeWorldAimVector(100, 100, 200, 100, 0, 1);
  assert.equal(aimed.valid, true);
  assert.ok(Math.abs(aimed.x - 1) < 1e-6);
  assert.ok(Math.abs(aimed.y) < 1e-6);
  assert.equal(aimed.distance, 100);

  const fallback = computeWorldAimVector(100, 100, 102, 101, 0, 1);
  assert.equal(fallback.valid, false);
  assert.equal(fallback.x, 0);
  assert.equal(fallback.y, 1);
});
