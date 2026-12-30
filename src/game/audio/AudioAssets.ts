/**
 * Áudio gravado do jogo: efeitos (CC0), falas (Piper, vozes CC0) e trilha original.
 * Cuida de cache, variações, prioridade, limite de sons simultâneos, posição e transições.
 */
import type { VoiceId } from './voiceKey';
import { voiceHash } from './voiceKey';

export interface AudioOutputs {
  ctx: AudioContext;
  sfx: AudioNode;
  music: AudioNode;
  ambient: AudioNode;
  voice: AudioNode;
}

export interface PlayOptions {
  gain?: number;
  rate?: number;
  delay?: number;
  /** 0 = decorativo (passos), 1 = normal, 2 = importante (golpes no jogador, chefes) */
  priority?: 0 | 1 | 2;
  /** posição no mundo, para volume por distância e estéreo */
  at?: { x: number; y: number };
  bus?: 'sfx' | 'ambient';
}

const MAX_VOICES = 24;
const HEARING_PX = 620;
/** Sons que precisam estar prontos no primeiro golpe. */
const PRELOAD = ['swing_light', 'swing_heavy', 'swing_katana', 'blade_hit', 'heavy_hit', 'step_grass', 'step_stone', 'armor_hit', 'crit'];

const url = (path: string) => `${import.meta.env?.BASE_URL ?? '/'}audio/${path}`;

export class AudioAssets {
  private buffers = new Map<string, AudioBuffer | null>();
  private loading = new Map<string, Promise<AudioBuffer | null>>();
  private sfx: Record<string, number> = {};
  private voices = new Set<string>();
  /** efeitos e falas vêm de um pacote cada: caminho -> [início, tamanho] */
  private index: Record<string, [number, number]> = {};
  private packs = new Map<string, Promise<ArrayBuffer>>();
  private tracks: Record<string, { start: number; end: number } | null> = {};
  private ready = false;
  private playing: Array<{ source: AudioBufferSourceNode; priority: number }> = [];
  private lastVariant = new Map<string, number>();
  private listener = { x: 0, y: 0, yaw: Math.PI };
  private music: { name: string; source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private wantedMusic: string | null = null;
  private speech: { sources: AudioBufferSourceNode[]; token: number } = { sources: [], token: 0 };
  private reverb: { input: GainNode } | null = null;
  private echoLevel = 0;
  private loops = new Map<string, { gain: GainNode; pan: StereoPannerNode }>();

  constructor(private outputs: () => AudioOutputs | null, private onSpeaking: (on: boolean) => void) {}

  /** Lê os manifestos uma vez; sem eles o motor usa a síntese antiga. */
  async init(): Promise<void> {
    if (typeof window === 'undefined') return;
    const json = async (p: string) => (await fetch(url(p))).json();
    try {
      const [sfx, voices, tracks, ...indexes] = await Promise.all(
        ['sfx/manifest.json', 'voice/manifest.json', 'music/manifest.json', 'sfx/index.json', 'voice/index.json'].map(json)
      );
      this.index = Object.assign({}, ...indexes);
      this.sfx = sfx;
      this.voices = new Set(voices);
      this.tracks = tracks;
      this.ready = true;
      for (const name of PRELOAD) for (let i = 0; i < (this.sfx[name] ?? 0); i++) void this.load(`sfx/${name}_${i}.mp3`);
    } catch (e) {
      console.warn('Áudio gravado indisponível:', e);
    }
  }

  private load(path: string): Promise<AudioBuffer | null> {
    const cached = this.buffers.get(path);
    if (cached !== undefined) return Promise.resolve(cached);
    let p = this.loading.get(path);
    if (p) return p;
    const out = this.outputs();
    if (!out) return Promise.resolve(null);
    p = this.bytes(path)
      .then((data) => out.ctx.decodeAudioData(data))
      .catch((e) => (console.warn('Som indisponível:', e), null))
      .then((buffer) => {
        this.buffers.set(path, buffer);
        this.loading.delete(path);
        return buffer;
      });
    this.loading.set(path, p);
    return p;
  }

  private bytes(path: string): Promise<ArrayBuffer> {
    const fetchBytes = async (file: string) => {
      const r = await fetch(url(file));
      if (!r.ok) throw new Error(`${file}: ${r.status}`);
      return r.arrayBuffer();
    };
    const entry = this.index[path];
    if (!entry) return fetchBytes(path);
    const file = `${path.split('/')[0]}/pack.mp3`;
    let pack = this.packs.get(file);
    if (!pack) this.packs.set(file, (pack = fetchBytes(file)));
    const [start, length] = entry;
    return pack.then((data) => data.slice(start, start + length));
  }

  /** Acústica do lugar: 0 ao ar livre, mais alto em dungeons e cavernas. */
  setEcho(level: number): void {
    const out = this.outputs();
    if (!out || level === this.echoLevel) return;
    if (!this.reverb) {
      // resposta de uma sala de pedra: ruído que decai, gerado na hora (sem arquivo)
      const length = Math.floor(out.ctx.sampleRate * 1.6);
      const impulse = out.ctx.createBuffer(2, length, out.ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const data = impulse.getChannelData(c);
        for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3.2;
      }
      const input = out.ctx.createGain();
      const convolver = out.ctx.createConvolver();
      convolver.buffer = impulse;
      input.gain.value = 0;
      input.connect(convolver).connect(out.sfx);
      this.reverb = { input };
    }
    this.echoLevel = level;
    this.reverb.input.gain.setTargetAtTime(level, out.ctx.currentTime, 0.3);
  }

  setListener(x: number, y: number, yaw: number): void {
    this.listener = { x, y, yaw };
  }

  private spatial(at?: { x: number; y: number }): { gain: number; pan: number } {
    if (!at) return { gain: 1, pan: 0 };
    const dx = at.x - this.listener.x;
    const dy = at.y - this.listener.y;
    const d = Math.hypot(dx, dy);
    // direita da câmera: (-cos yaw, sin yaw)
    const pan = d < 24 ? 0 : (-Math.cos(this.listener.yaw) * dx + Math.sin(this.listener.yaw) * dy) / d;
    return { gain: Math.max(0, 1 - d / HEARING_PX) ** 1.5, pan: pan * 0.8 };
  }

  /** Toca uma variação do grupo (nunca a mesma duas vezes seguidas). Falso = use a síntese. */
  play(name: string, o: PlayOptions = {}): boolean {
    const count = this.sfx[name];
    const out = this.outputs();
    if (!count || !out) return false;
    let i = Math.floor(Math.random() * count);
    if (i === this.lastVariant.get(name)) i = (i + 1) % count;
    this.lastVariant.set(name, i);
    const path = `sfx/${name}_${i}.mp3`;
    const buffer = this.buffers.get(path);
    if (buffer === undefined) void this.load(path);
    if (!buffer) return false;
    const { gain: distance, pan } = this.spatial(o.at);
    if (distance <= 0.01) return true;
    const priority = o.priority ?? 1;
    if (this.playing.length >= MAX_VOICES) {
      const victim = this.playing.findIndex((p) => p.priority <= priority);
      if (victim < 0) return true;
      this.playing[victim].source.stop();
      this.playing.splice(victim, 1);
    }
    const source = out.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = (o.rate ?? 1) * (0.94 + Math.random() * 0.12);
    const gain = out.ctx.createGain();
    gain.gain.value = (o.gain ?? 1) * distance;
    const panner = out.ctx.createStereoPanner();
    panner.pan.value = pan;
    source.connect(gain).connect(panner).connect(o.bus === 'ambient' ? out.ambient : out.sfx);
    if (this.reverb && this.echoLevel > 0) panner.connect(this.reverb.input);
    const entry = { source, priority };
    this.playing.push(entry);
    source.onended = () => {
      this.playing = this.playing.filter((p) => p !== entry);
      panner.disconnect();
    };
    source.start(out.ctx.currentTime + (o.delay ?? 0));
    return true;
  }

  /** Som contínuo preso a um lugar (fonte, fogueira); o volume acompanha a distância. */
  loop(id: string, name: string, at: { x: number; y: number } | null, level: number): void {
    const out = this.outputs();
    if (!out || !this.sfx[name]) return;
    let node = this.loops.get(id);
    if (!node) {
      const buffer = this.buffers.get(`sfx/${name}_0.mp3`);
      if (!buffer) return void this.load(`sfx/${name}_0.mp3`);
      const source = out.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      node = { gain: out.ctx.createGain(), pan: out.ctx.createStereoPanner() };
      node.gain.gain.value = 0;
      source.connect(node.gain).connect(node.pan).connect(out.ambient);
      source.start();
      this.loops.set(id, node);
    }
    const s = at ? this.spatial(at) : { gain: 0, pan: 0 };
    node.gain.gain.setTargetAtTime(s.gain * level, out.ctx.currentTime, 0.2);
    node.pan.pan.setTargetAtTime(s.pan, out.ctx.currentTime, 0.2);
  }

  /** Fala as frases em sequência. Falso se nenhuma delas tiver gravação. */
  speak(voice: VoiceId, sentences: string[]): boolean {
    const keys = sentences.map((s) => `${voice}/${voiceHash(s)}`).filter((k) => this.voices.has(k));
    if (!keys.length || !this.outputs()) return false;
    this.stopSpeech();
    const token = this.speech.token;
    void Promise.all(keys.map((k) => this.load(`voice/${k}.mp3`))).then((buffers) => {
      const out = this.outputs();
      if (!out || token !== this.speech.token) return;
      let at = out.ctx.currentTime + 0.05;
      const clips = buffers.filter((b): b is AudioBuffer => !!b);
      this.speech.sources = clips.map((buffer, i) => {
        const source = out.ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(out.voice);
        source.start(at);
        at += buffer.duration + 0.18;
        if (i === clips.length - 1) source.onended = () => token === this.speech.token && this.onSpeaking(false);
        return source;
      });
      if (clips.length) this.onSpeaking(true);
    });
    return true;
  }

  stopSpeech(): void {
    this.speech.token++;
    for (const s of this.speech.sources) s.stop();
    this.speech.sources = [];
    this.onSpeaking(false);
  }

  /** Grito curto, por cima de tudo, sem cortar um diálogo. */
  shout(voice: VoiceId, sentence: string, gain = 1, at?: { x: number; y: number }): void {
    const key = `${voice}/${voiceHash(sentence)}`;
    if (!this.voices.has(key)) return;
    void this.load(`voice/${key}.mp3`).then((buffer) => {
      const out = this.outputs();
      if (!out || !buffer) return;
      const source = out.ctx.createBufferSource();
      source.buffer = buffer;
      const level = out.ctx.createGain();
      level.gain.value = gain * this.spatial(at).gain;
      source.connect(level).connect(out.voice);
      source.start();
    });
  }

  get hasMusic(): boolean {
    return this.ready;
  }

  /** Troca de faixa com fade cruzado. Faixas sem loop (vitória, derrota) tocam uma vez. */
  playMusic(name: string, fade = 1.8): void {
    this.wantedMusic = name;
    if (!this.ready || this.music?.name === name) return;
    void this.load(`music/${name}.mp3`).then((buffer) => {
      const out = this.outputs();
      if (!out || !buffer || this.wantedMusic !== name || this.music?.name === name) return;
      this.fadeOutMusic(fade);
      const source = out.ctx.createBufferSource();
      source.buffer = buffer;
      const loop = this.tracks[name];
      if (loop) Object.assign(source, { loop: true, loopStart: loop.start, loopEnd: loop.end });
      const gain = out.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, out.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(1, out.ctx.currentTime + (loop ? fade : 0.05));
      source.connect(gain).connect(out.music);
      source.start(0, loop ? loop.start : 0);
      this.music = { name, source, gain };
      // libera a memória das outras faixas (cada uma ocupa vários MB decodificada)
      for (const key of [...this.buffers.keys()]) if (key.startsWith('music/') && key !== `music/${name}.mp3`) this.buffers.delete(key);
    });
  }

  private fadeOutMusic(fade: number): void {
    const out = this.outputs();
    if (!this.music || !out) return;
    const { source, gain } = this.music;
    gain.gain.setTargetAtTime(0, out.ctx.currentTime, fade / 4);
    source.stop(out.ctx.currentTime + fade);
    this.music = null;
  }

  stopMusic(): void {
    this.wantedMusic = null;
    this.fadeOutMusic(0.4);
  }
}
