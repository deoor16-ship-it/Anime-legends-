import { DEFAULT_AUDIO_MIX, normalizeAudioMix } from '../../data/controlsConfig';
import { AudioMixSettings, StandArchetypeId, WeaponCategory } from '../../types/game';
import { TimingGrade } from '../combat/ComboSystem';
import { getWeaponDesignSpec, WeaponSoundSignature } from '../weapons/WeaponDesignSystem';

export type BgmThemeId = 'village' | 'field' | 'night' | 'dungeon';

interface BgmThemeScore {
  bpm: number;
  beatsPerBar: number;
  leadStyle?: 'ocarina' | 'electric';
  melodyHz: Array<number | null>; // 8th-note steps (2 per beat)
  bassHz: Array<number | null>; // 8th-note steps
  padChords: number[][]; // 1 chord per bar
  drumPattern: Array<'kick' | 'rim' | null>; // 8th-note steps
}

const BGM_THEMES: Record<BgmThemeId, BgmThemeScore> = {
  // Lively cheerful village festival waltz in D Major
  village: {
    bpm: 118,
    beatsPerBar: 3,
    leadStyle: 'ocarina',
    melodyHz: [
      587.33, 659.25, 739.99, 880.0, null, 783.99,
      739.99, null, 880.0, 587.33, null, null,
      659.25, 739.99, 783.99, 880.0, null, 659.25,
      587.33, null, 493.88, 440.0, 587.33, null,
      587.33, 739.99, 880.0, 987.77, null, 880.0,
      739.99, null, 659.25, 587.33, 739.99, null,
      493.88, 587.33, 659.25, 739.99, 880.0, 659.25,
      587.33, null, 880.0, 1174.66, null, null,
    ],
    bassHz: [
      146.83, 220.0, 293.66, 369.99, 293.66, 220.0,
      196.0, 246.94, 293.66, 392.0, 293.66, 246.94,
      164.81, 246.94, 329.63, 392.0, 329.63, 246.94,
      110.0, 220.0, 277.18, 329.63, 277.18, 220.0,
      146.83, 220.0, 293.66, 369.99, 293.66, 220.0,
      123.47, 185.0, 246.94, 369.99, 246.94, 185.0,
      196.0, 246.94, 293.66, 220.0, 277.18, 329.63,
      146.83, 220.0, 293.66, 369.99, 293.66, 220.0,
    ],
    padChords: [
      [293.66, 369.99, 440.0],
      [196.0, 293.66, 392.0],
      [329.63, 392.0, 493.88],
      [220.0, 277.18, 329.63],
      [293.66, 369.99, 440.0],
      [246.94, 293.66, 369.99],
      [196.0, 246.94, 329.63],
      [293.66, 369.99, 440.0],
    ],
    drumPattern: ['kick', null, 'rim', 'kick', 'rim', null],
  },

  // Electrifying, upbeat 142 BPM Anime Action Adventure Anthem!
  field: {
    bpm: 142,
    beatsPerBar: 4,
    leadStyle: 'electric',
    melodyHz: [
      587.33, null, 659.25, 783.99, 880.0, null, 1046.5, null,
      1174.66, null, 1046.5, 987.77, 880.0, null, 783.99, null,
      659.25, 783.99, 880.0, null, 987.77, 880.0, 783.99, 659.25,
      587.33, null, 440.0, 587.33, 880.0, null, 659.25, null,
      698.46, null, 880.0, 1046.5, 1174.66, null, 1318.51, null,
      1174.66, 1046.5, 880.0, 783.99, 880.0, null, 1046.5, null,
      987.77, 880.0, 783.99, 659.25, 783.99, 880.0, 1046.5, 1174.66,
      1318.51, null, 1174.66, null, 880.0, null, null, null,
    ],
    bassHz: [
      146.83, 293.66, 146.83, 293.66, 146.83, 293.66, 220.0, 293.66,
      130.81, 261.63, 130.81, 261.63, 196.0, 392.0, 196.0, 392.0,
      164.81, 329.63, 164.81, 329.63, 110.0, 220.0, 130.81, 261.63,
      146.83, 293.66, 220.0, 293.66, 146.83, 293.66, 220.0, 293.66,
      174.61, 349.23, 174.61, 349.23, 130.81, 261.63, 130.81, 261.63,
      146.83, 293.66, 146.83, 293.66, 196.0, 392.0, 196.0, 392.0,
      174.61, 349.23, 164.81, 329.63, 146.83, 293.66, 130.81, 261.63,
      110.0, 220.0, 164.81, 220.0, 146.83, 293.66, 220.0, 293.66,
    ],
    padChords: [
      [293.66, 349.23, 440.0],
      [261.63, 329.63, 392.0],
      [329.63, 392.0, 493.88],
      [293.66, 349.23, 440.0],
      [349.23, 440.0, 523.25],
      [293.66, 349.23, 440.0],
      [349.23, 440.0, 329.63],
      [293.66, 349.23, 440.0],
    ],
    drumPattern: ['kick', 'rim', 'kick', 'rim', 'kick', 'rim', 'kick', 'rim'],
  },

  // Tranquil Nocturnal Astral Moonlight
  night: {
    bpm: 84,
    beatsPerBar: 4,
    leadStyle: 'ocarina',
    melodyHz: [
      659.25, null, null, null, 783.99, null, 659.25, null,
      587.33, null, null, null, 493.88, null, null, null,
      523.25, null, 659.25, null, 783.99, null, null, null,
      880.0, null, 783.99, null, 659.25, null, null, null,
    ],
    bassHz: [
      164.81, null, 246.94, null, 329.63, null, 246.94, null,
      146.83, null, 220.0, null, 293.66, null, 220.0, null,
      130.81, null, 196.0, null, 261.63, null, 196.0, null,
      110.0, null, 164.81, null, 220.0, null, 164.81, null,
    ],
    padChords: [
      [329.63, 392.0, 493.88],
      [293.66, 349.23, 440.0],
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
    ],
    drumPattern: [null, null, null, null, 'rim', null, null, null],
  },

  // High-energy 126 BPM Anime Boss / Dungeon Combat Ostinato
  dungeon: {
    bpm: 126,
    beatsPerBar: 4,
    leadStyle: 'electric',
    melodyHz: [
      440.0, 523.25, 659.25, null, 587.33, 523.25, 493.88, null,
      440.0, null, 659.25, 587.33, 523.25, 493.88, 415.3, null,
      440.0, 587.33, 659.25, null, 880.0, null, 783.99, 659.25,
      698.46, 659.25, 587.33, 523.25, 659.25, null, 440.0, null,
    ],
    bassHz: [
      110.0, 220.0, 110.0, 220.0, 110.0, 220.0, 164.81, 220.0,
      103.83, 207.65, 103.83, 207.65, 103.83, 207.65, 164.81, 207.65,
      146.83, 293.66, 130.81, 261.63, 146.83, 293.66, 164.81, 329.63,
      110.0, 220.0, 164.81, 220.0, 110.0, 220.0, 164.81, 220.0,
    ],
    padChords: [
      [220.0, 261.63, 329.63],
      [207.65, 246.94, 329.63],
      [293.66, 349.23, 440.0],
      [220.0, 261.63, 329.63],
    ],
    drumPattern: ['kick', null, 'rim', 'kick', 'kick', 'rim', 'rim', 'kick'],
  },
};

interface BgmChannel {
  gainNode: GainNode;
  theme: BgmThemeId;
  step: number;
  nextNoteTime: number;
  active: boolean;
  fadeOutAt: number | null;
}

export type StepSurface = 'grass' | 'stone' | 'wood' | 'water' | 'sand' | 'snow';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private bgmMasterBus: GainNode | null = null;
  private bgmChannels: [BgmChannel, BgmChannel] | null = null;
  private activeChannelIdx: 0 | 1 = 0;
  private sfxBus: GainNode | null = null;
  private ambientBus: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientWeatherRain = 0;
  private bgmTimer: number | null = null;
  private bgmTheme: BgmThemeId = 'field';
  private bgmDesired = false;
  public muted = false;
  private mix: AudioMixSettings = { ...DEFAULT_AUDIO_MIX };

  private ensureContext(): AudioContext | null {
    if (this.muted || this.mix.master <= 0.001) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (!this.ctx) return null;

    if (!this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.mix.master;
      this.masterGain.connect(this.ctx.destination);
    }
    if (!this.sfxBus) {
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.mix.sfx * 0.96;
      this.sfxBus.connect(this.masterGain);
    }
    if (!this.bgmMasterBus) {
      this.bgmMasterBus = this.ctx.createGain();
      this.bgmMasterBus.gain.value = this.muted ? 0 : this.mix.music * 0.44;
      this.bgmMasterBus.connect(this.masterGain);
    }
    if (!this.ambientBus) {
      this.ambientBus = this.ctx.createGain();
      this.ambientBus.gain.value = this.muted ? 0 : this.computeAmbientGain();
      this.ambientBus.connect(this.masterGain);
    }
    if (!this.bgmChannels) {
      const g0 = this.ctx.createGain();
      const g1 = this.ctx.createGain();
      g0.gain.value = 1.0;
      g1.gain.value = 0.0001;
      g0.connect(this.bgmMasterBus);
      g1.connect(this.bgmMasterBus);
      this.bgmChannels = [
        {
          gainNode: g0,
          theme: this.bgmTheme,
          step: 0,
          nextNoteTime: 0,
          active: true,
          fadeOutAt: null,
        },
        {
          gainNode: g1,
          theme: this.bgmTheme,
          step: 0,
          nextNoteTime: 0,
          active: false,
          fadeOutAt: null,
        },
      ];
      this.activeChannelIdx = 0;
    }
    if (!this.noiseBuffer) {
      // Pre-allocate 1.5s pink-weighted broadband noise buffer for organic weapon whooshes & Foley
      const len = Math.floor(this.ctx.sampleRate * 1.5);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        ch[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.42) * 0.65));
      }
      this.noiseBuffer = buf;
    }
    if (!this.ambientSource && this.noiseBuffer && this.ambientBus) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = this.ambientWeatherRain > 0.3 ? 1350 : 420;
      filt.Q.value = this.ambientWeatherRain > 0.3 ? 0.55 : 0.95;
      src.connect(filt);
      filt.connect(this.ambientBus);
      src.start();
      this.ambientSource = src;
      this.ambientFilter = filt;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private computeAmbientGain(): number {
    const weatherMult = 0.35 + this.ambientWeatherRain * 0.65;
    return this.mix.ambient * 0.16 * weatherMult;
  }

  public syncAudioMix(mix?: Partial<AudioMixSettings>): void {
    this.mix = normalizeAudioMix(mix);
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.mix.master, now, 0.05);
    }
    if (this.sfxBus) {
      this.sfxBus.gain.setTargetAtTime(this.mix.sfx * 0.96, now, 0.05);
    }
    if (this.bgmMasterBus) {
      this.bgmMasterBus.gain.setTargetAtTime(this.muted ? 0 : this.mix.music * 0.44, now, 0.08);
    }
    if (this.ambientBus) {
      this.ambientBus.gain.setTargetAtTime(this.muted ? 0 : this.computeAmbientGain(), now, 0.12);
    }
  }

  public syncWeatherAmbient(weather: string): void {
    const lower = weather.toLowerCase();
    const targetRain = lower.includes('tempestade') ? 1.0 : lower.includes('chuva') ? 0.78 : lower.includes('brisa') ? 0.32 : 0.08;
    if (Math.abs(targetRain - this.ambientWeatherRain) < 0.01) return;
    this.ambientWeatherRain = targetRain;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.ambientFilter) {
      this.ambientFilter.frequency.setTargetAtTime(targetRain > 0.3 ? 1380 : 410, now, 0.45);
      this.ambientFilter.Q.setTargetAtTime(targetRain > 0.3 ? 0.52 : 0.95, now, 0.45);
    }
    if (this.ambientBus) {
      this.ambientBus.gain.setTargetAtTime(this.muted ? 0 : this.computeAmbientGain(), now, 0.35);
    }
  }

  public syncMute(isMuted: boolean): void {
    this.muted = isMuted;
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(isMuted ? 0 : this.mix.master, now, 0.06);
      }
      if (this.bgmMasterBus) {
        this.bgmMasterBus.gain.setTargetAtTime(isMuted ? 0 : this.mix.music * 0.44, now, 0.08);
      }
      if (this.ambientBus) {
        this.ambientBus.gain.setTargetAtTime(isMuted ? 0 : this.computeAmbientGain(), now, 0.12);
      }
    }
    if (isMuted) {
      this.stopBgm();
    } else if (this.bgmDesired) {
      this.startBgm(this.bgmTheme);
    }
  }

  /** Passo no chão, disparado quando o pé da animação toca o solo. */
  public playFootstep(surface: StepSurface, running: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const [freq, q, length, gain] = {
      grass: [900, 0.8, 0.09, 0.09], stone: [2100, 2.4, 0.05, 0.11], wood: [420, 3.5, 0.08, 0.14],
      water: [1500, 0.9, 0.2, 0.13], sand: [650, 0.6, 0.11, 0.08], snow: [3200, 0.7, 0.12, 0.07],
    }[surface];
    const jitter = 0.85 + Math.random() * 0.3;
    const level = gain * (running ? 1.35 : 1);
    this.playSweptAirFoley(ctx, ctx.currentTime, length, freq * jitter, freq * 0.45 * jitter, q, level);
    // o peso do corpo no chão
    this.playModalResonance(ctx, ctx.currentTime, (surface === 'wood' ? 140 : 85) * jitter, [1], [level * 0.45], 0.06, 'sine');
  }

  public startBgm(theme?: BgmThemeId): void {
    if (theme) this.bgmTheme = theme;
    this.bgmDesired = true;
    if (this.muted || typeof window === 'undefined') return;
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmChannels) return;

    const active = this.bgmChannels[this.activeChannelIdx];
    active.theme = this.bgmTheme;
    active.active = true;
    active.fadeOutAt = null;
    if (active.nextNoteTime < ctx.currentTime) {
      active.nextNoteTime = ctx.currentTime + 0.08;
    }
    if (this.bgmTimer !== null) return;

    const now = ctx.currentTime;
    active.gainNode.gain.cancelScheduledValues(now);
    active.gainNode.gain.setValueAtTime(0.001, now);
    active.gainNode.gain.linearRampToValueAtTime(1.0, now + 0.9);
    this.bgmTimer = window.setInterval(() => this.tickBgmScheduler(), 65);
  }

  public stopBgm(): void {
    if (typeof window !== 'undefined' && this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public setBgmTheme(theme: BgmThemeId): void {
    if (this.bgmTheme === theme) return;
    this.bgmTheme = theme;
    if (!this.ctx || !this.bgmChannels || this.muted || this.ctx.state !== 'running') {
      if (this.bgmChannels) {
        this.bgmChannels[this.activeChannelIdx].theme = theme;
        this.bgmChannels[this.activeChannelIdx].step = 0;
      }
      return;
    }

    const now = this.ctx.currentTime;
    const outIdx = this.activeChannelIdx;
    const inIdx: 0 | 1 = outIdx === 0 ? 1 : 0;
    const outCh = this.bgmChannels[outIdx];
    const inCh = this.bgmChannels[inIdx];

    // Smoothly fade out previous musical bus over 1.6s
    const curOutGain = Math.max(0.001, outCh.gainNode.gain.value);
    outCh.gainNode.gain.cancelScheduledValues(now);
    outCh.gainNode.gain.setValueAtTime(curOutGain, now);
    outCh.gainNode.gain.linearRampToValueAtTime(0.0001, now + 1.6);
    outCh.fadeOutAt = now + 1.65;

    // Crossfade incoming musical bus in smoothly over 1.8s
    inCh.theme = theme;
    inCh.step = 0;
    inCh.nextNoteTime = now + 0.06;
    inCh.active = true;
    inCh.fadeOutAt = null;
    inCh.gainNode.gain.cancelScheduledValues(now);
    inCh.gainNode.gain.setValueAtTime(0.0005, now);
    inCh.gainNode.gain.linearRampToValueAtTime(1.0, now + 1.8);

    this.activeChannelIdx = inIdx;
  }

  private tickBgmScheduler(): void {
    if (this.muted || !this.ctx || !this.bgmChannels || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const lookAhead = 0.16;

    for (const ch of this.bgmChannels) {
      if (!ch.active) continue;
      if (ch.fadeOutAt !== null && now >= ch.fadeOutAt) {
        ch.active = false;
        ch.fadeOutAt = null;
        continue;
      }
      const score = BGM_THEMES[ch.theme];
      const stepSec = 60 / score.bpm / 2;
      if (ch.nextNoteTime < now - 0.35) {
        ch.nextNoteTime = now + 0.04;
      }
      while (ch.nextNoteTime < now + lookAhead) {
        this.scheduleBgmStep(this.ctx, ch.gainNode, score, ch.step, ch.nextNoteTime, stepSec);
        ch.nextNoteTime += stepSec;
        ch.step += 1;
      }
    }
  }

  private scheduleBgmStep(
    ctx: AudioContext,
    bus: AudioNode,
    score: BgmThemeScore,
    step: number,
    t: number,
    stepSec: number
  ): void {
    const melIdx = step % score.melodyHz.length;
    const melHz = score.melodyHz[melIdx];
    const bassHz = score.bassHz[step % score.bassHz.length];
    const stepsPerBar = score.beatsPerBar * 2;

    // 1. Ocarina Expressive Lead (warm vibrato flute + subtle breath chiff + echoing tail)
    if (melHz) {
      // Measure sustain length across consecutive nulls
      let sustainSteps = 1;
      for (let k = 1; k < 6; k++) {
        if (score.melodyHz[(melIdx + k) % score.melodyHz.length] === null) sustainSteps += 1;
        else break;
      }
      const dur = Math.min(sustainSteps * stepSec * 0.94, 1.45);

      const osc = ctx.createOscillator();
      const body2 = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const env = ctx.createGain();
      const lp = ctx.createBiquadFilter();

      osc.type = score.leadStyle === 'electric' ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(melHz * 0.988, t);
      osc.frequency.linearRampToValueAtTime(melHz, t + 0.024);

      body2.type = score.leadStyle === 'electric' ? 'square' : 'triangle';
      body2.frequency.setValueAtTime(score.leadStyle === 'electric' ? melHz * 0.5 : melHz * 2, t);
      const b2Gain = ctx.createGain();
      b2Gain.gain.value = score.leadStyle === 'electric' ? 0.14 : 0.08;

      lfo.type = 'sine';
      lfo.frequency.value = score.leadStyle === 'electric' ? 6.2 : 5.4;
      lfoGain.gain.setValueAtTime(0, t);
      lfoGain.gain.linearRampToValueAtTime(melHz * 0.0085, t + Math.min(0.2, dur * 0.55));
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      lp.type = 'lowpass';
      lp.frequency.value = score.leadStyle === 'electric' ? 3200 : 2100;

      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(score.leadStyle === 'electric' ? 0.12 : 0.16, t + 0.032);
      env.gain.setValueAtTime(score.leadStyle === 'electric' ? 0.1 : 0.13, t + Math.max(0.05, dur * 0.72));
      env.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(lp);
      body2.connect(b2Gain);
      b2Gain.connect(lp);
      lp.connect(env);
      env.connect(bus);

      // Subtle breath chiff puff on note onset
      if (this.noiseBuffer) {
        const bSrc = ctx.createBufferSource();
        bSrc.buffer = this.noiseBuffer;
        const bFilt = ctx.createBiquadFilter();
        bFilt.type = 'bandpass';
        bFilt.frequency.value = Math.min(2800, melHz * 2.1);
        bFilt.Q.value = 4.2;
        const bGain = ctx.createGain();
        bGain.gain.setValueAtTime(0.018, t);
        bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
        bSrc.connect(bFilt);
        bFilt.connect(bGain);
        bGain.connect(bus);
        bSrc.start(t);
        bSrc.stop(t + 0.06);
      }

      osc.start(t);
      body2.start(t);
      lfo.start(t);
      osc.stop(t + dur + 0.02);
      body2.stop(t + dur + 0.02);
      lfo.stop(t + dur + 0.02);
    }

    // 2. Plucked Fantasy Harp / Lute Arpeggio
    if (bassHz) {
      const pluck = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const pGain = ctx.createGain();
      pluck.type = 'triangle';
      pluck.frequency.setValueAtTime(bassHz, t);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, t);
      lp.frequency.exponentialRampToValueAtTime(420, t + stepSec * 1.4);

      pGain.gain.setValueAtTime(0.001, t);
      pGain.gain.linearRampToValueAtTime(0.11, t + 0.01);
      pGain.gain.exponentialRampToValueAtTime(0.001, t + stepSec * 1.55);

      pluck.connect(lp);
      lp.connect(pGain);
      pGain.connect(bus);
      pluck.start(t);
      pluck.stop(t + stepSec * 1.6);
    }

    // 3. Warm Sustaining Fantasy String Pad (triggered at start of each bar)
    if (step % stepsPerBar === 0) {
      const barIdx = Math.floor(step / stepsPerBar) % score.padChords.length;
      const chord = score.padChords[barIdx];
      const barDur = stepsPerBar * stepSec;
      for (const chHz of chord) {
        const pad = ctx.createOscillator();
        const pGain = ctx.createGain();
        pad.type = 'sine';
        pad.frequency.value = chHz;
        pGain.gain.setValueAtTime(0.001, t);
        pGain.gain.linearRampToValueAtTime(0.036, t + 0.18);
        pGain.gain.exponentialRampToValueAtTime(0.001, t + barDur * 0.96);
        pad.connect(pGain);
        pGain.connect(bus);
        pad.start(t);
        pad.stop(t + barDur);
      }
    }

    // 4. Subtle Soft Frame-Drum / Wood Percussion
    const drum = score.drumPattern[step % score.drumPattern.length];
    if (drum === 'kick') {
      const kOsc = ctx.createOscillator();
      const kGain = ctx.createGain();
      kOsc.type = 'sine';
      kOsc.frequency.setValueAtTime(105, t);
      kOsc.frequency.exponentialRampToValueAtTime(46, t + 0.11);
      kGain.gain.setValueAtTime(0.11, t);
      kGain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      kOsc.connect(kGain);
      kGain.connect(bus);
      kOsc.start(t);
      kOsc.stop(t + 0.14);
    } else if (drum === 'rim' && this.noiseBuffer) {
      const rSrc = ctx.createBufferSource();
      rSrc.buffer = this.noiseBuffer;
      const rFilt = ctx.createBiquadFilter();
      rFilt.type = 'bandpass';
      rFilt.frequency.value = 1350;
      rFilt.Q.value = 3.2;
      const rGain = ctx.createGain();
      rGain.gain.setValueAtTime(0.032, t);
      rGain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      rSrc.connect(rFilt);
      rFilt.connect(rGain);
      rGain.connect(bus);
      rSrc.start(t);
      rSrc.stop(t + 0.05);
    }
  }

  private playSweptAirFoley(
    ctx: AudioContext,
    startTime: number,
    duration: number,
    freqStart: number,
    freqEnd: number,
    q: number,
    peakGain: number,
    pan = 0
  ): void {
    if (!this.noiseBuffer || !this.sfxBus) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.max(80, freqStart), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), startTime + duration);
    filter.Q.setValueAtTime(q, startTime);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, startTime);
    g.gain.linearRampToValueAtTime(Math.max(0.005, peakGain), startTime + Math.min(0.022, duration * 0.25));
    g.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    let tail: AudioNode = g;
    if (typeof ctx.createStereoPanner === 'function' && pan !== 0) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      g.connect(panner);
      tail = panner;
    }

    src.connect(filter);
    filter.connect(g);
    tail.connect(this.sfxBus);
    src.start(startTime, Math.random() * 0.4, duration + 0.02);
  }

  /** Plays realistic physical modal ring (inharmonic overtones simulating real steel, bronze, crystal, or wood). */
  private playModalResonance(
    ctx: AudioContext,
    startTime: number,
    baseFreq: number,
    ratios: number[],
    gains: number[],
    decaySec: number,
    type: OscillatorType = 'sine',
    pan = 0
  ): void {
    if (!this.sfxBus) return;
    let outNode: AudioNode = this.sfxBus;
    if (typeof ctx.createStereoPanner === 'function' && pan !== 0) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      panner.connect(this.sfxBus);
      outNode = panner;
    }

    ratios.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      const f = Math.max(32, baseFreq * ratio);
      osc.frequency.setValueAtTime(f, startTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(28, f * 0.965), startTime + decaySec);
      const peak = gains[idx] ?? 0.04;
      g.gain.setValueAtTime(0.001, startTime);
      g.gain.linearRampToValueAtTime(peak, startTime + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + decaySec * (1 / (1 + idx * 0.28)));
      osc.connect(g);
      g.connect(outNode);
      osc.start(startTime);
      osc.stop(startTime + decaySec + 0.03);
    });
  }

  /** FM bell/arcane shimmer voice for magical blades, staves & spirit weapons. */
  private playFmShimmer(
    ctx: AudioContext,
    startTime: number,
    carrierHz: number,
    modHz: number,
    modDepth: number,
    dur: number,
    peakGain: number
  ): void {
    if (!this.sfxBus) return;
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const env = ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(carrierHz, startTime);
    mod.type = 'sine';
    mod.frequency.setValueAtTime(modHz, startTime);
    modGain.gain.setValueAtTime(modDepth, startTime);
    modGain.gain.exponentialRampToValueAtTime(12, startTime + dur);

    env.gain.setValueAtTime(0.001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    env.gain.exponentialRampToValueAtTime(0.001, startTime + dur);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(env);
    env.connect(this.sfxBus);
    carrier.start(startTime);
    mod.start(startTime);
    carrier.stop(startTime + dur + 0.02);
    mod.stop(startTime + dur + 0.02);
  }

  public playWeaponAttack(
    weaponId: string,
    category: WeaponCategory,
    comboStep = 0,
    isHeavy = false
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const { sound } = getWeaponDesignSpec(weaponId, category);
    const now = ctx.currentTime;
    const jitter = 0.95 + Math.random() * 0.1;
    const comboMult = comboStep === 2 ? 1.12 : comboStep === 1 ? 1.04 : 0.97;
    const pitch = comboMult * (isHeavy ? 0.84 : 1.0) * jitter;
    const sig: WeaponSoundSignature = sound.signature;

    if (
      sig === 'dual_iron_starter' ||
      sig === 'dual_twin_slice' ||
      sig === 'dual_abyss_rend' ||
      sig === 'dual_seraph_flurry'
    ) {
      const pitchShift =
        sig === 'dual_iron_starter'
          ? 0.94
          : sig === 'dual_abyss_rend'
            ? 0.86
            : sig === 'dual_seraph_flurry'
              ? 1.15
              : 1.0;
      this.playSweptAirFoley(ctx, now, 0.11, 3200 * pitch * pitchShift, 720, 2.2, 0.21, -0.5);
      this.playModalResonance(ctx, now, 980 * pitch * pitchShift, [1, 2.71, 4.18], [0.068, 0.04, 0.02], 0.13, 'triangle', -0.5);
      const t2 = now + 0.048;
      this.playSweptAirFoley(ctx, t2, 0.12, 3700 * pitch * pitchShift, 860, 2.5, 0.22, 0.5);
      this.playModalResonance(ctx, t2, 1220 * pitch * pitchShift, [1, 2.71, 4.18], [0.07, 0.042, 0.022], 0.14, 'triangle', 0.5);
      if (comboStep === 2 || (sig !== 'dual_twin_slice' && sig !== 'dual_iron_starter')) {
        this.playModalResonance(ctx, now + 0.09, 2240 * pitch * pitchShift, [1, 1.88], [0.05, 0.026], 0.16, 'sine', 0);
      }
    } else if (sig === 'katana_iaido_shing' || sig === 'katana_sakura_flash' || sig === 'katana_thunder_snap') {
      const kMult = sig === 'katana_thunder_snap' ? 1.18 : sig === 'katana_sakura_flash' ? 1.08 : 1.0;
      this.playModalResonance(ctx, now, 1980 * pitch * kMult, [1, 1.58, 2.63, 3.92], [0.09, 0.055, 0.032, 0.02], 0.27, 'sine');
      this.playSweptAirFoley(ctx, now, 0.09, 5800 * pitch * kMult, 1450, 4.2, 0.23);
      if (sig === 'katana_thunder_snap') {
        this.playSweptAirFoley(ctx, now + 0.025, 0.06, 7200, 2400, 3.8, 0.16);
      }
      const whip = ctx.createOscillator();
      const wg = ctx.createGain();
      whip.type = 'triangle';
      whip.frequency.setValueAtTime(1820 * pitch * kMult, now);
      whip.frequency.exponentialRampToValueAtTime(340, now + 0.075);
      wg.gain.setValueAtTime(0.095, now);
      wg.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      whip.connect(wg);
      wg.connect(this.sfxBus);
      whip.start(now);
      whip.stop(now + 0.095);
    } else if (sig === 'titan_anvil_cleave' || sig === 'obsidian_void_cleave' || sig === 'celestial_cleave') {
      const deepMult = sig === 'obsidian_void_cleave' ? 0.85 : sig === 'celestial_cleave' ? 1.12 : 1.0;
      this.playSweptAirFoley(ctx, now, 0.29, 860 * pitch * deepMult, 130, 1.1, isHeavy ? 0.38 : 0.3);
      this.playModalResonance(ctx, now + 0.02, 126 * pitch * deepMult, [1, 1.62, 2.41, 3.15], [0.18, 0.1, 0.052, 0.026], 0.32, 'sawtooth');
      if (sig === 'celestial_cleave') {
        this.playFmShimmer(ctx, now + 0.04, 740 * pitch, 1110 * pitch, 240, 0.22, 0.09);
      }
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(126 * pitch * deepMult, now + 0.03);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.28);
      sg.gain.setValueAtTime(0.26, now + 0.03);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      sub.connect(sg);
      sg.connect(this.sfxBus);
      sub.start(now + 0.03);
      sub.stop(now + 0.31);
    } else if (sig === 'ether_arcane_chime' || sig === 'prism_frost_chime' || sig === 'ruby_ether_chime') {
      const crystalMult = sig === 'prism_frost_chime' ? 1.24 : sig === 'ruby_ether_chime' ? 0.92 : 1.0;
      this.playSweptAirFoley(ctx, now, 0.16, 950, 3600 * pitch * crystalMult, 3.3, 0.17);
      this.playFmShimmer(ctx, now, 980 * pitch * crystalMult, 1470 * pitch * crystalMult, 420, 0.23, 0.115);
      this.playFmShimmer(ctx, now + 0.045, 1320 * pitch * crystalMult, 1980 * pitch * crystalMult, 320, 0.2, 0.085);
      this.playModalResonance(ctx, now + 0.06, 1760 * pitch * crystalMult, [1, 1.5], [0.035, 0.022], 0.19, 'sine', 0.35);
    } else if (sig === 'eldoria_staff_pulse' || sig === 'tempest_staff_crack' || sig === 'crimson_staff_flare') {
      const staffFreq = sig === 'crimson_staff_flare' ? 275 : sig === 'tempest_staff_crack' ? 355 : 310;
      this.playModalResonance(ctx, now, staffFreq * pitch, [1, 2.28], [0.1, 0.04], 0.085, 'triangle');
      this.playFmShimmer(ctx, now + 0.02, 520 * pitch, 780 * pitch, 260, 0.25, 0.14);
      this.playSweptAirFoley(ctx, now, 0.19, 1200, sig === 'tempest_staff_crack' ? 4200 : sig === 'crimson_staff_flare' ? 2100 : 2600, 4.4, 0.15);
    } else if (sig === 'dragon_spear_zip' || sig === 'glacial_spear_pierce' || sig === 'thunder_spear_thrust') {
      const sMult = sig === 'glacial_spear_pierce' ? 1.22 : sig === 'thunder_spear_thrust' ? 1.32 : 1.0;
      this.playModalResonance(ctx, now, 225 * pitch * sMult, [1, 1.9, 3.1], [0.1, 0.048, 0.024], 0.1, 'triangle');
      this.playSweptAirFoley(ctx, now, 0.145, 3900 * pitch * sMult, 640, 3.8, 0.25);
      for (let c = 0; c < 3; c++) {
        this.playSweptAirFoley(ctx, now + 0.028 + c * 0.032, 0.03, 4400 + c * 700, 1800, 4.6, 0.088);
      }
    } else if (sig === 'valdora_steel_clang' || sig === 'solar_aegis_clang' || sig === 'abyssal_aegis_clang') {
      const shieldTone = sig === 'solar_aegis_clang' ? 520 : sig === 'abyssal_aegis_clang' ? 360 : 430;
      this.playSweptAirFoley(ctx, now, 0.13, 2200 * pitch, 620, 1.8, 0.21);
      this.playModalResonance(ctx, now, 690 * pitch, [1, 1.89, 2.94], [0.11, 0.06, 0.032], 0.17, 'triangle', 0.25);
      this.playModalResonance(ctx, now + 0.022, shieldTone * pitch, [1, 2.13, 3.47], [0.1, 0.05, 0.026], 0.18, 'square', -0.35);
    } else if (sig === 'wind_bow_twang' || sig === 'jade_bow_whisper' || sig === 'astral_bow_flare') {
      const bMult = sig === 'astral_bow_flare' ? 1.25 : sig === 'jade_bow_whisper' ? 1.08 : 1.0;
      const twang = ctx.createOscillator();
      const twGain = ctx.createGain();
      twang.type = 'triangle';
      twang.frequency.setValueAtTime(265 * pitch * bMult, now);
      twang.frequency.exponentialRampToValueAtTime(118 * pitch, now + 0.17);
      twGain.gain.setValueAtTime(0.21, now);
      twGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      twang.connect(twGain);
      twGain.connect(this.sfxBus);
      twang.start(now);
      twang.stop(now + 0.19);
      this.playModalResonance(ctx, now + 0.01, 520 * pitch * bMult, [1, 2.02], [0.05, 0.025], 0.12, 'sine');
      this.playSweptAirFoley(ctx, now + 0.014, 0.18, 4600 * pitch * bMult, 1080, 5.4, 0.25);
    } else if (sig === 'grimoire_arcane_pages' || sig === 'cronos_tome_chime' || sig === 'abyss_tome_whisper') {
      const tomeTone = sig === 'cronos_tome_chime' ? 440 : sig === 'abyss_tome_whisper' ? 230 : 280;
      this.playSweptAirFoley(ctx, now, 0.085, 4200 * pitch, 1850, 2.6, 0.19, -0.25);
      this.playSweptAirFoley(ctx, now + 0.045, 0.075, 4900 * pitch, 2100, 2.8, 0.16, 0.25);
      this.playModalResonance(ctx, now, tomeTone * pitch, [1, 2.1], [0.075, 0.032], 0.1, 'triangle');
      this.playFmShimmer(ctx, now + 0.025, 784 * pitch, 1176 * pitch, 310, 0.24, 0.13);
      this.playFmShimmer(ctx, now + 0.06, 1174.66 * pitch, 1760 * pitch, 220, 0.22, 0.095);
    } else {
      // Aurora / Eclipse / Stellar Spirit Resonance
      const spMult = sig === 'eclipse_spirit_resonance' ? 0.9 : sig === 'stellar_spirit_choir' ? 1.15 : 1.0;
      this.playSweptAirFoley(ctx, now, 0.18, 1650 * spMult, 3900 * pitch * spMult, 2.9, 0.16);
      this.playFmShimmer(ctx, now, 880 * pitch * spMult, 1760 * pitch * spMult, 380, 0.25, 0.125);
      this.playFmShimmer(ctx, now + 0.04, 1318.5 * pitch * spMult, 2637 * pitch * spMult, 240, 0.23, 0.09);
    }
  }

  public playComboTimingAccent(grade: TimingGrade, isFinisher: boolean, category: WeaponCategory): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    if (grade === 'opener' && !isFinisher) return;
    const now = ctx.currentTime;

    if (grade === 'perfect') {
      const root =
        category === 'Katana'
          ? 1318.5
          : category === 'Lança'
            ? 987.77
            : category === 'Cajado Arcano' || category === 'Grimório'
              ? 1046.5
              : 1174.66;
      this.playFmShimmer(ctx, now, root, root * 1.5, 220, 0.22, 0.1);
      this.playFmShimmer(ctx, now + 0.04, root * 1.5, root * 2, 160, 0.24, 0.08);
    } else if (grade === 'good') {
      this.playFmShimmer(ctx, now, 880, 1320, 140, 0.15, 0.065);
    }

    if (isFinisher) {
      // Resonant anime finisher sub-impact + celestial tail
      this.playSweptAirFoley(ctx, now, 0.28, 2800, 320, 1.8, 0.25);
      const sub = ctx.createOscillator();
      const g = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(category === 'Espadão' ? 110 : 145, now);
      sub.frequency.exponentialRampToValueAtTime(38, now + 0.28);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      sub.connect(g);
      g.connect(this.sfxBus);
      sub.start(now);
      sub.stop(now + 0.31);
    }
  }

  public playWeaponSpecial(weaponId: string, category: WeaponCategory): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const { sound } = getWeaponDesignSpec(weaponId, category);
    const now = ctx.currentTime;

    // Dramatic sub-bass & air pressure rush
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(sound.specialSubFreq * 1.45, now);
    sub.frequency.exponentialRampToValueAtTime(Math.max(32, sound.specialSubFreq * 0.48), now + 0.36);
    subGain.gain.setValueAtTime(0.19, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    sub.connect(subGain);
    subGain.connect(this.sfxBus);
    sub.start(now);
    sub.stop(now + 0.4);

    this.playSweptAirFoley(ctx, now, 0.32, sound.noiseFilterFreq * 1.3, 420, sound.noiseQ, 0.24);
    this.playWeaponAttack(weaponId, category, 2, true);

    // Signature harmonic flourish
    sound.specialChords.forEach((freq, idx) => {
      const t = now + idx * 0.045;
      this.playFmShimmer(ctx, t, freq, freq * 1.5, 190, 0.26, 0.075);
    });
  }

  public playWeaponHit(weaponId: string, category: WeaponCategory, crit = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const { sound } = getWeaponDesignSpec(weaponId, category);
    const now = ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;
    const sig = sound.signature;

    // 1. Organic physical impact punch (flesh/armor crunch noise burst)
    const isHeavySig =
      sig === 'titan_anvil_cleave' || sig === 'obsidian_void_cleave' || sig === 'celestial_cleave';
    const isSlashSig =
      sig === 'katana_iaido_shing' || sig === 'katana_sakura_flash' || sig === 'katana_thunder_snap';
    this.playSweptAirFoley(
      ctx,
      now,
      crit ? 0.14 : 0.085,
      isHeavySig ? 520 : isSlashSig ? 2800 : 1400,
      240,
      1.2,
      crit ? 0.26 : 0.18
    );

    // 2. Weighty body thump
    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime((isHeavySig ? 128 : 175) * jitter, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.1);
    tGain.gain.setValueAtTime(crit ? 0.24 : 0.16, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thud.connect(tGain);
    tGain.connect(this.sfxBus);
    thud.start(now);
    thud.stop(now + 0.12);

    // 3. Weapon-signature impact bite (metal slice, shield clang, arrow thwack, or arcane pop)
    if (sig === 'wind_bow_twang' || sig === 'jade_bow_whisper' || sig === 'astral_bow_flare') {
      // Crisp wooden-point arrow *thwack* impact
      this.playModalResonance(ctx, now, 340 * jitter, [1, 1.92], [0.11, 0.04], 0.075, 'triangle');
    } else if (
      sig === 'ether_arcane_chime' ||
      sig === 'prism_frost_chime' ||
      sig === 'ruby_ether_chime' ||
      sig === 'eldoria_staff_pulse' ||
      sig === 'tempest_staff_crack' ||
      sig === 'crimson_staff_flare' ||
      sig === 'grimoire_arcane_pages' ||
      sig === 'cronos_tome_chime' ||
      sig === 'abyss_tome_whisper' ||
      sig === 'aurora_spirit_choir' ||
      sig === 'eclipse_spirit_resonance' ||
      sig === 'stellar_spirit_choir'
    ) {
      this.playFmShimmer(ctx, now, sound.hitFreqStart * 1.45 * jitter, sound.hitFreqStart * 2.9, 320, 0.16, 0.09);
    } else {
      this.playModalResonance(
        ctx,
        now,
        sound.hitFreqStart * 2.1 * jitter,
        [1, 1.72, 2.83],
        [0.08, 0.045, 0.022],
        0.13,
        'triangle'
      );
    }

    if (crit) {
      // Anime Critical Hit Spark Bell
      this.playFmShimmer(ctx, now, 1180 * jitter, 2360 * jitter, 460, 0.22, 0.12);
    }
  }

  public playSlash(heavy = false): void {
    this.playWeaponAttack('wpn_dual_ruptura', 'Espadas Duplas', heavy ? 2 : 0, heavy);
  }

  public playHit(crit = false): void {
    this.playWeaponHit('wpn_dual_ruptura', 'Espadas Duplas', crit);
  }

  public playDodge(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    this.playSweptAirFoley(ctx, now, 0.12, 650, 2100, 1.6, 0.14);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(490, now + 0.11);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playMagic(): void {
    this.playWeaponSpecial('wpn_staff_eldoria', 'Cajado Arcano');
  }

  public playHurt(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    this.playSweptAirFoley(ctx, now, 0.12, 950, 240, 1.1, 0.22);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.linearRampToValueAtTime(62, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playPickup(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    [587.33, 880.0].forEach((freq, i) => {
      this.playFmShimmer(ctx, now + i * 0.06, freq, freq * 2, 110, 0.18, 0.085);
    });
  }

  public playFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      this.playFmShimmer(ctx, now + i * 0.08, freq, freq * 1.5, 160, 0.36, 0.1);
    });
  }

  public playBossTelegraph(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(105, now);
    osc.frequency.exponentialRampToValueAtTime(295, now + 0.38);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  private createGritCurve(amount = 42): Float32Array<ArrayBuffer> {
    const samples = 256;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  public playStandSummonShout(standName: string): void {
    const ctx = this.ensureContext();
    if (ctx && this.sfxBus) {
      const now = ctx.currentTime;

      // Subtle, warm spiritual summon chord + soft air rush (clean, non-abrasive)
      this.playSweptAirFoley(ctx, now, 0.36, 980, 340, 2.2, 0.09);

      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(118, now);
      sub.frequency.exponentialRampToValueAtTime(48, now + 0.42);
      subGain.gain.setValueAtTime(0.11, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      sub.connect(subGain);
      subGain.connect(this.sfxBus);
      sub.start(now);
      sub.stop(now + 0.46);

      [220, 329.63, 440].forEach((freq, i) => {
        this.playFmShimmer(ctx, now + 0.02 + i * 0.025, freq, freq * 1.5, 95, 0.34, 0.042);
      });
    }

    if (!this.muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(standName);
        utter.lang = 'pt-BR';
        const voices = window.speechSynthesis.getVoices?.() ?? [];
        const preferred =
          voices.find((v) => /pt/i.test(v.lang) && /natural|google|daniel|luciana|felipe/i.test(v.name)) ??
          voices.find((v) => /pt/i.test(v.lang));
        if (preferred) utter.voice = preferred;
        utter.pitch = 0.96;
        utter.rate = 0.96;
        utter.volume = Math.max(0, Math.min(1, 0.38 * this.mix.master * this.mix.voice));
        utter.onstart = () => this.duckMusic(true);
      utter.onend = utter.onerror = () => this.duckMusic(false);
      window.speechSynthesis.speak(utter);
      } catch {
        // Fallback gracefully if speechSynthesis is unavailable
      }
    }
  }

  /** A música abaixa enquanto alguém fala. */
  private duckMusic(on: boolean): void {
    if (!this.ctx || !this.bgmMasterBus) return;
    const level = this.muted ? 0 : this.mix.music * 0.44 * (on ? 0.35 : 1);
    this.bgmMasterBus.gain.setTargetAtTime(level, this.ctx.currentTime, on ? 0.08 : 0.4);
  }

  public stopVoiceSpeech(): void {
    this.duckMusic(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech cancellation error
      }
    }
  }

  public speakNpcDialogue(speaker: string, text: string): void {
    const cleanText = text.replace(/[*_`#]/g, '').trim();
    if (!cleanText || this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    const ctx = this.ensureContext();
    if (ctx && this.sfxBus) {
      const now = ctx.currentTime;
      const tone = /lyra/i.test(speaker) ? 620 : /borin/i.test(speaker) ? 310 : /eron/i.test(speaker) ? 280 : 420;
      this.playModalResonance(ctx, now, tone, [1, 1.5], [0.028, 0.014], 0.11, 'sine');
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(cleanText);
      utter.lang = 'pt-BR';
      const voices = window.speechSynthesis.getVoices?.() ?? [];
      const ptVoices = voices.filter((v) => /pt/i.test(v.lang));
      const isFemaleSpeaker = /lyra|aldeã/i.test(speaker);
      const preferred =
        ptVoices.find((v) =>
          isFemaleSpeaker
            ? /maria|francisca|luciana|fernanda|helena|female|google/i.test(v.name)
            : /daniel|antonio|felipe|ricardo|lucas|male|google/i.test(v.name)
        ) ?? ptVoices[0];
      if (preferred) utter.voice = preferred;
      utter.pitch = /lyra/i.test(speaker)
        ? 1.14
        : /borin/i.test(speaker)
          ? 0.86
          : /eron/i.test(speaker)
            ? 0.92
            : 1.02;
      utter.rate = /eron/i.test(speaker) ? 0.94 : 1.01;
      utter.volume = Math.max(0, Math.min(1, 0.62 * this.mix.master * this.mix.voice));
      window.speechSynthesis.speak(utter);
    } catch {
      // Fallback gracefully if speechSynthesis is blocked
    }
  }

  public playStandRush(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    [0, 0.1, 0.2].forEach((offset, idx) => {
      this.playSweptAirFoley(ctx, now + offset, 0.08, 1200 + idx * 200, 320, 1.5, 0.18);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(195 - idx * 14, now + offset);
      osc.frequency.exponentialRampToValueAtTime(48, now + offset + 0.09);
      gain.gain.setValueAtTime(0.18, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.1);
      osc.connect(gain);
      gain.connect(this.sfxBus!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.11);
    });
  }

  public playStandPower(archetypeId: StandArchetypeId, isUltimate = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    if (archetypeId === 'cronos') {
      // Za Warudo clockwork bass drop + tick chimes
      const bass = ctx.createOscillator();
      const bGain = ctx.createGain();
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(175, now);
      bass.frequency.exponentialRampToValueAtTime(34, now + (isUltimate ? 0.55 : 0.25));
      bGain.gain.setValueAtTime(0.28, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + (isUltimate ? 0.58 : 0.27));
      bass.connect(bGain);
      bGain.connect(this.sfxBus);
      bass.start(now);
      bass.stop(now + 0.6);
      this.playModalResonance(ctx, now, 1320, [1, 2.0, 3.1], [0.09, 0.05, 0.025], 0.22, 'sine');
    } else if (archetypeId === 'tempestade') {
      // Crisp chain lightning crack & thunder boom
      this.playSweptAirFoley(ctx, now, 0.22, 6200, 380, 2.4, 0.26);
      this.playFmShimmer(ctx, now, 920, 1840, 480, 0.2, 0.13);
    } else if (archetypeId === 'fenix') {
      // Flame roar sweep + radiant chord
      this.playSweptAirFoley(ctx, now, 0.28, 720, 2200, 1.5, 0.24);
      this.playFmShimmer(ctx, now + 0.03, 660, 990, 240, 0.3, 0.11);
    } else if (archetypeId === 'abismo') {
      // Glacial frost shatter shimmer + deep void hum
      this.playModalResonance(ctx, now, 1680, [1, 1.48, 2.15, 3.4], [0.1, 0.07, 0.04, 0.02], 0.28, 'sine');
      this.playSweptAirFoley(ctx, now, 0.2, 2800, 340, 1.9, 0.18);
    } else if (archetypeId === 'caos') {
      // Crimson Ora barrage + heavy impact shockwave
      this.playStandRush();
      this.playSweptAirFoley(ctx, now, 0.22, 950, 180, 1.3, 0.24);
    } else if (archetypeId === 'ordem') {
      // Radiant emerald emerald-splash laser volleys
      this.playFmShimmer(ctx, now, 1046.5, 2093, 380, 0.22, 0.11);
      this.playFmShimmer(ctx, now + 0.06, 1318.5, 2637, 320, 0.2, 0.095);
      this.playSweptAirFoley(ctx, now, 0.18, 4200, 1200, 3.6, 0.18);
    } else if (archetypeId === 'vazio') {
      // Void gravity pull + dimensional tear
      this.playSweptAirFoley(ctx, now, 0.32, 320, 1600, 2.4, 0.22);
      const sub = ctx.createOscillator();
      const g = ctx.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(112, now);
      sub.frequency.exponentialRampToValueAtTime(38, now + 0.34);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      sub.connect(g);
      g.connect(this.sfxBus);
      sub.start(now);
      sub.stop(now + 0.38);
    } else if (archetypeId === 'eclipse') {
      // Crescent shadow blade sweep + dual metallic slash chime
      this.playSweptAirFoley(ctx, now, 0.16, 4800, 620, 3.2, 0.24);
      this.playModalResonance(ctx, now, 1480, [1, 1.65, 2.75], [0.09, 0.05, 0.025], 0.24, 'triangle');
    } else if (archetypeId === 'divino') {
      // Celestial solar sanctuary harmonic choir
      [523.25, 659.25, 783.99, 1046.5].forEach((hz, idx) => {
        this.playFmShimmer(ctx, now + idx * 0.035, hz, hz * 1.5, 160, 0.34, 0.08);
      });
    } else {
      this.playStandRush();
    }
  }

  public playWaterSplash(heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    this.playSweptAirFoley(ctx, now, heavy ? 0.22 : 0.12, 2400, 520, 1.8, heavy ? 0.18 : 0.1);
    this.playModalResonance(ctx, now + 0.02, 540, [1, 1.42], [0.045, 0.025], 0.09, 'sine');
  }
}

export const soundEngine = new SoundEngine();
