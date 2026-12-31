import type { VoiceId } from '../audio/voiceKey';

/** Área marcada no chão que explode depois de `delay` segundos. Distâncias em pixels do mapa. */
export interface BossZone { x: number; y: number; r: number; delay: number }

export type BossElement = 'lightning' | 'ice' | 'flame' | 'stone' | 'void';

export interface SignatureAttack {
  name: string;
  element: BossElement;
  color: number;
  zones: BossZone[];
}

type Pt = { x: number; y: number };

const at = (c: Pt, angle: number, dist: number, r: number, delay: number): BossZone => ({
  x: c.x + Math.cos(angle) * dist,
  y: c.y + Math.sin(angle) * dist,
  r,
  delay,
});
const ring = (c: Pt, n: number, dist: number, r: number, delay: number, turn = 0) =>
  Array.from({ length: n }, (_, i) => at(c, turn + (i / n) * Math.PI * 2, dist, r, delay));

/** O golpe especial de cada chefe. Sempre há um jeito de escapar antes da explosão. */
export function signatureAttack(boss: VoiceId, from: Pt, hero: Pt, random: () => number = Math.random): SignatureAttack {
  const aim = Math.atan2(hero.y - from.y, hero.x - from.x);
  switch (boss) {
    case 'boss_storm': // três raios que vão atrás do herói
      return { name: 'Três Trovões', element: 'lightning', color: 0x7dd3fc,
        zones: [at(hero, 0, 0, 48, 0.8), at(hero, aim, 70, 48, 1.2), at(hero, aim + Math.PI / 2, 70, 48, 1.6)] };
    case 'boss_ice': // coroa de gelo em volta do herói: fique no meio
      return { name: 'Coroa de Gelo', element: 'ice', color: 0xa5f3fc, zones: ring(hero, 7, 92, 38, 1.1) };
    case 'boss_flame': // colunas de fogo em linha até o herói
      return { name: 'Trilha de Brasas', element: 'flame', color: 0xfb923c,
        zones: Array.from({ length: 5 }, (_, i) => at(from, aim, 70 + i * 58, 36, 0.7 + i * 0.16)) };
    case 'boss_titan': // chuva de rochas
      return { name: 'Chuva de Obsidiana', element: 'stone', color: 0xa8a29e,
        zones: [at(hero, 0, 0, 44, 1), ...Array.from({ length: 5 }, (_, i) =>
          at(hero, random() * Math.PI * 2, 60 + random() * 90, 34, 1.1 + i * 0.15))] };
    case 'boss_sovereign': // cruz do trono
      return { name: 'Cruz do Soberano', element: 'void', color: 0xfacc15,
        zones: [0, 1, 2, 3].flatMap((k) => [1, 2, 3].map((s) => at(from, aim + (k * Math.PI) / 2, s * 66, 32, 0.8 + s * 0.2))) };
    default: // anel do Vazio que fecha sobre o herói
      return { name: 'Cerco do Vazio', element: 'void', color: 0xc084fc,
        zones: [...ring(hero, 5, 74, 36, 0.9, aim), at(hero, 0, 0, 40, 1.6)] };
  }
}
