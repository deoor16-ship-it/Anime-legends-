/**
 * Relva ao redor do herói, presa ao mundo: cada célula do chão sempre gera o mesmo tufo
 * no mesmo lugar, então nada "anda" junto com o personagem.
 */
export const GRASS_SPACING = 1.15;

export interface Tuft { x: number; z: number; rot: number; scale: number; phase: number; flower: boolean }

function hash(x: number, z: number, salt: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(salt, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Tufo número `i` de uma janela quadrada de `side` células centrada em (cx, cz). */
export function tuftAt(i: number, side: number, cx: number, cz: number): Tuft {
  const gx = Math.floor(cx / GRASS_SPACING) - (side >> 1) + (i % side);
  const gz = Math.floor(cz / GRASS_SPACING) - (side >> 1) + Math.floor(i / side);
  const x = (gx + 0.1 + hash(gx, gz, 1) * 0.8) * GRASS_SPACING;
  const z = (gz + 0.1 + hash(gx, gz, 2) * 0.8) * GRASS_SPACING;
  // some suavemente na borda da janela em vez de aparecer de repente
  const half = (side * GRASS_SPACING) / 2;
  const edge = Math.min(1, Math.max(0, (half - Math.hypot(x - cx, z - cz)) / 4));
  return {
    x, z,
    rot: hash(gx, gz, 3) * Math.PI * 2,
    scale: (0.45 + hash(gx, gz, 4) * 0.4) * edge,
    phase: hash(gx, gz, 5) * Math.PI * 2,
    flower: hash(gx, gz, 6) > 0.82,
  };
}

/** Cor da relva e das flores de cada tipo de chão; chão sem entrada não tem relva. */
export const GRASS_COLORS: Record<string, [grass: number, flower: number]> = {
  grass: [0x5f9e45, 0x8fbf55],
  flower: [0x66a84a, 0xe8d27a],
  dark_grass: [0x3c6b3a, 0x4f7f45],
  bamboo: [0x5c8a2e, 0x86a84a],
  sakura_grass: [0x78a868, 0xe7a9c4],
  lavender: [0x6f8a5a, 0x9d86c9],
  farmland: [0x8f9a48, 0xc9b25a],
};
