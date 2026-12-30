/** Regras compartilhadas entre o gerador de vozes (tools/audio) e o jogo. */
export type VoiceId = 'deoor' | 'lyra' | 'borin' | 'eron' | 'kael' | 'nucleo' | 'boss';

export function voiceIdFor(speaker: string): VoiceId {
  const s = speaker.toLowerCase();
  if (s.includes('lyra')) return 'lyra';
  if (s.includes('borin')) return 'borin';
  if (s.includes('eron')) return 'eron';
  if (s.includes('kael') || s.includes('explorer')) return 'kael';
  if (s.includes('núcleo') || s.includes('manifest')) return 'nucleo';
  if (s.includes('soberano') || s.includes('guardião')) return 'boss';
  return 'deoor';
}

/** Frases faláveis: sem contadores de missão (mudam a cada jogada) nem colchetes de teclas. */
export function voiceSentences(text: string): string[] {
  return text
    .replace(/\[([^\]]*)\]/g, '$1')
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1 && !/\d+\s*\/\s*\d+/.test(s));
}

export function voiceHash(sentence: string): string {
  let h = 0x811c9dc5;
  for (const c of sentence.toLowerCase()) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}
