/** Onde vão os painéis e enfeites das paredes de uma dungeon (sorteio fixo por posição). */
import type { DungeonInteriorKind } from './regions/types';

export interface DungeonTheme {
  /** Cor dos blocos da parede, dos realces e das juntas. */
  wall: number;
  highlight: number;
  joint: number;
  /** Fração das faces com cada detalhe. */
  moss: number;
  crack: number;
  relief: number;
  banner: number;
  cobweb: number;
  debris: number;
  mossColor: string;
  bannerColor: number;
}

const base: DungeonTheme = {
  wall: 0x8a8478, highlight: 0xaaa293, joint: 0x57524a,
  moss: 0.18, crack: 0.14, relief: 0.08, banner: 0.04, cobweb: 0.08, debris: 0.14,
  mossColor: '#4d7c3a', bannerColor: 0x8b1e2d,
};

const THEMES: Partial<Record<DungeonInteriorKind, Partial<DungeonTheme>>> = {
  common_cave: { wall: 0x6f766a, highlight: 0x8c9484, joint: 0x3f443b, moss: 0.5, banner: 0, relief: 0.03 },
  abandoned_mine: { wall: 0x8d6a4a, highlight: 0xad8a66, joint: 0x50392a, moss: 0.06, crack: 0.34, banner: 0, cobweb: 0.22, debris: 0.26 },
  ancient_dungeon: { wall: 0xb49a6e, highlight: 0xd3bb8c, joint: 0x75603f, crack: 0.3, relief: 0.14, banner: 0.07, bannerColor: 0xa8781f },
  subterranean_temple: { wall: 0x5f8a82, highlight: 0x7faaa0, joint: 0x33524c, moss: 0.38, relief: 0.18, banner: 0.08, bannerColor: 0x146c63, mossColor: '#2f8a5b' },
  boss_dungeon: { wall: 0x84544c, highlight: 0xa56d60, joint: 0x452824, moss: 0, crack: 0.34, banner: 0.1, debris: 0.24 },
  glacier_citadel: { wall: 0x8fb4d6, highlight: 0xc4e2fa, joint: 0x547598, moss: 0.3, crack: 0.2, cobweb: 0, mossColor: '#eef9ff', bannerColor: 0x2563a8 },
  abyssal_catacombs: { wall: 0x6d5f86, highlight: 0x8b7aa8, joint: 0x3a3150, moss: 0.08, crack: 0.26, banner: 0.06, cobweb: 0.24, debris: 0.32, bannerColor: 0x5b21b6 },
  astral_observatory: { wall: 0x5d6f9c, highlight: 0x8395c4, joint: 0x323d5c, moss: 0, banner: 0.1, relief: 0.18, bannerColor: 0x1d4ed8 },
  sky_sanctum: { wall: 0xc9c4b4, highlight: 0xeee8d6, joint: 0x8f8873, moss: 0.12, cobweb: 0, debris: 0.06, bannerColor: 0x0284c7 },
  bamboo_temple: { wall: 0x8d9a66, highlight: 0xabba80, joint: 0x545c3a, moss: 0.45, bannerColor: 0x9a3412 },
  coral_grotto: { wall: 0x4f8d9b, highlight: 0xe08a86, joint: 0x2a525d, moss: 0.42, banner: 0, cobweb: 0, mossColor: '#e06d8a' },
  stand_chamber: { wall: 0x6b5b7a, highlight: 0x8e7aa0, joint: 0x362c42, moss: 0.05, banner: 0.12, relief: 0.2, bannerColor: 0x7e22ce },
};

export function dungeonTheme(kind: DungeonInteriorKind): DungeonTheme {
  return { ...base, ...THEMES[kind] };
}

export interface WallFace {
  /** Centro da face, em tiles a partir do canto da sala. */
  x: number;
  z: number;
  /** Rotação em Y para a face olhar para o chão. */
  yaw: number;
  /** Mureta baixa da entrada: só o painel, sem enfeites. */
  low: boolean;
  detail: 'plain' | 'relief' | 'banner';
  moss: boolean;
  crack: boolean;
  cobweb: boolean;
  debris: 'skull' | 'brick' | 'bucket' | 'vase' | null;
  /** 0..1, para variar tamanho e posição. */
  jitter: number;
}

const noise = (x: number, y: number, salt: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

export function dungeonWallFaces(tiles: ReadonlyArray<ReadonlyArray<string>>, kind: DungeonInteriorKind): WallFace[] {
  const theme = dungeonTheme(kind);
  const salt = [...kind].reduce((sum, c) => sum + c.charCodeAt(0), 0);
  const faces: WallFace[] = [];
  const debris = ['skull', 'brick', 'bucket', 'vase'] as const;
  tiles.forEach((row, ty) => {
    row.forEach((tile, tx) => {
      if (tile !== 'wall') return;
      [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([dx, dz], side) => {
        const next = tiles[ty + dz]?.[tx + dx];
        if (next === undefined || next === 'wall') return;
        const low = ty >= tiles.length - 1;
        const roll = (n: number) => noise(tx * 4 + side, ty, salt + n);
        const detail = low ? 'plain' : roll(1) < theme.banner ? 'banner' : roll(2) < theme.relief ? 'relief' : 'plain';
        faces.push({
          x: tx + 0.5 + dx * 0.5,
          z: ty + 0.5 + dz * 0.5,
          yaw: Math.atan2(dx, dz),
          low,
          detail,
          moss: !low && roll(3) < theme.moss,
          crack: !low && detail === 'plain' && roll(4) < theme.crack,
          cobweb: !low && roll(5) < theme.cobweb,
          debris: !low && roll(6) < theme.debris ? debris[Math.floor(roll(7) * debris.length)] : null,
          jitter: roll(8),
        });
      });
    });
  });
  return faces;
}
