import { buildCentralVillage } from './regions/buildCentralVillage';
import { buildDarkForest } from './regions/buildDarkForest';
import { buildDiverseContinents } from './regions/buildDiverseContinents';
import { buildEnchantedForest } from './regions/buildEnchantedForest';
import { buildExpandedBiomes } from './regions/buildExpandedBiomes';
import { buildFarmsAndFields } from './regions/buildFarmsAndFields';
import { buildFrontierRegions } from './regions/buildFrontierRegions';
import { buildMountainsAndCaves } from './regions/buildMountainsAndCaves';
import { buildOuterContinents } from './regions/buildOuterContinents';
import { buildWaterRegion } from './regions/buildWaterRegion';
import {
  EldoriaWorldData,
  MAP_COLS,
  MAP_ROWS,
  TILE_SIZE,
  WorldBuildHelper,
} from './regions/types';

export {
  MAP_COLS,
  MAP_ROWS,
  TILE_SIZE,
  type AmbientActorSpawn,
  type AnimatedSpot,
  type DungeonInteriorKind,
  type EldoriaWorldData,
  type EnemySpawnPoint,
  type InteractableKind,
  type NpcSpawnPoint,
  type PropKind,
  type TileKind,
  type WorldInteractable,
  type WorldPropPlacement,
} from './regions/types';

export const ELDORIA_REGION_LIST = [
  { id: 'Vila de Valdora', label: 'Vila Central de Valdora', tx: 49, ty: 33 },
  { id: 'Floresta de Eldoria', label: 'Floresta Encantada de Eldoria', tx: 26, ty: 27 },
  { id: 'Região das Águas', label: 'Região de Lagos e Cachoeiras', tx: 21, ty: 32 },
  { id: 'Montanhas e Cavernas', label: 'Região Montanhosa & Cavernas', tx: 87, ty: 10 },
  { id: 'Floresta Sombria', label: 'Floresta Sombria', tx: 70, ty: 44 },
  { id: 'Ruínas Esquecidas', label: 'Área de Ruínas Antigas', tx: 78, ty: 33 },
  { id: 'Campos e Fazendas', label: 'Campos Abertos e Fazendas', tx: 55, ty: 60 },
  { id: 'Picos Glaciais', label: 'Região Congelada (Picos Glaciais)', tx: 118, ty: 12 },
  { id: 'Deserto de Solara', label: 'Deserto Árido de Solara', tx: 118, ty: 45 },
  { id: 'Costa Esmeralda', label: 'Costa Esmeralda & Farol Leste', tx: 151, ty: 46 },
  { id: 'Cratera Ignis', label: 'Área Vulcânica (Cratera Ignis)', tx: 84, ty: 81 },
  { id: 'Ruínas do Sul', label: 'Ruínas Antigas & Caverna Sul', tx: 22, ty: 87 },
  { id: 'Bosque dos Cristais', label: 'Bosque dos Cristais do Sul', tx: 24, ty: 113 },
  { id: 'Santuário Magma', label: 'Santuário Magma do Extremo Sul', tx: 96, ty: 113 },
  { id: 'Planícies de Galope', label: 'Planícies Reais de Galope (Sul-Leste)', tx: 184, ty: 146 },
  { id: 'Arquipélago do Sol Nascente', label: 'Arquipélago do Sol Nascente (Extremo Leste)', tx: 258, ty: 46 },
  { id: 'Forte Leste', label: 'Forte da Fronteira Leste', tx: 256, ty: 142 },
  { id: 'Terras Vulcânicas Profundas', label: 'Terras Vulcânicas Profundas (Extremo Sul)', tx: 121, ty: 192 },
  { id: 'Baía dos Navegantes', label: 'Baía dos Navegantes (Sudeste)', tx: 229, ty: 193 },
  { id: 'Covil do Guardião', label: 'Santuário do Guardião Corrompido', tx: 90, ty: 41 },
  { id: 'Cidadela Glacial Norte', label: 'Cidadela Glacial do Extremo Norte-Leste', tx: 428, ty: 45 },
  { id: 'Observatório Astral', label: 'Observatório Astral de Cronos', tx: 389, ty: 173 },
  { id: 'Cordilheira Celeste', label: 'Cordilheira Celeste & Santuário dos Céus', tx: 431, ty: 327 },
  { id: 'Pântano Esmeralda', label: 'Pântano Esmeralda & Floresta Sul', tx: 96, ty: 280 },
  { id: 'Catacumbas Abissais', label: 'Vale Sombrio & Catacumbas Abissais', tx: 222, ty: 283 },
  { id: 'Bosque de Bambu e Sakura', label: 'Bosque de Bambu & Templo Sakura', tx: 576, ty: 56 },
  { id: 'Cânion Escarlate de Âmbar', label: 'Cânion Escarlate de Âmbar', tx: 662, ty: 94 },
  { id: 'Gruta dos Cogumelos Luminescentes', label: 'Gruta dos Cogumelos Luminescentes', tx: 562, ty: 278 },
  { id: 'Arquipélago Coralino', label: 'Arquipélago Coralino & Gruta Turquesa', tx: 686, ty: 304 },
  { id: 'Pântano Místico dos Lótus', label: 'Pântano Místico dos Lótus', tx: 86, ty: 436 },
  { id: 'Planície de Lavanda Estelar', label: 'Planície de Lavanda Estelar', tx: 380, ty: 454 },
  { id: 'Oásis do Sol Dourado', label: 'Oásis do Sol Dourado', tx: 554, ty: 441 },
] as const;

export function getRegionNameAt(tx: number, ty: number): string {
  // Novos Continentes Diversos (720x540)
  if (tx >= 504 && tx <= 615 && ty <= 180) return 'Bosque de Bambu e Sakura';
  if (tx >= 616 && ty <= 220) return 'Cânion Escarlate de Âmbar';
  if (tx >= 504 && tx <= 615 && ty >= 181 && ty <= 376) return 'Gruta dos Cogumelos Luminescentes';
  if (tx >= 616 && ty >= 221) return 'Arquipélago Coralino';
  if (ty >= 377 && tx <= 260) return 'Pântano Místico dos Lótus';
  if (ty >= 377 && tx >= 261 && tx <= 503) return 'Planície de Lavanda Estelar';
  if (ty >= 377 && tx >= 504 && tx <= 615) return 'Oásis do Sol Dourado';

  // Continentes Exteriores (504x378)
  if (tx >= 287 && ty <= 118) return 'Cidadela Glacial Norte';
  if (tx >= 287 && ty >= 119 && ty <= 245) return 'Observatório Astral';
  if (tx >= 287 && ty >= 246) return 'Cordilheira Celeste';
  if (ty >= 215 && tx < 156) return 'Pântano Esmeralda';
  if (ty >= 215 && tx >= 156 && tx < 287) return 'Catacumbas Abissais';

  // Extremo Sul (ty >= 175)
  if (ty >= 175 && tx < 61) return 'Bosque dos Cristais';
  if (ty >= 175 && tx >= 61 && tx < 176) return 'Terras Vulcânicas Profundas';
  if (ty >= 175 && tx >= 176) return 'Baía dos Navegantes';

  // Fronteira Leste Expandida (tx >= 239)
  if (tx >= 239 && ty <= 24) return 'Picos Glaciais';
  if (tx >= 239 && ty >= 25 && ty <= 71) return 'Arquipélago do Sol Nascente';
  if (tx >= 239 && ty >= 72) return 'Forte Leste';

  // Costa Esmeralda & Geleira Leste (Leste)
  if (tx >= 139 && ty <= 24) return 'Picos Glaciais';
  if (tx >= 139 && ty >= 25 && ty <= 71) return 'Costa Esmeralda';

  // Bosque dos Cristais (Sul-Oeste) & Planícies Reais de Galope (Sul/Sudeste Expandido)
  if (tx < 51 && ty >= 103) return 'Bosque dos Cristais';
  if (tx >= 51 && ty >= 124) return 'Planícies de Galope';
  if (tx >= 167 && ty >= 72) return 'Planícies de Galope';
  if (tx >= 51 && ty >= 103) return 'Santuário Magma';
  if (tx >= 139 && ty >= 72) return 'Santuário Magma';

  // Região Congelada (Nordeste)
  if (tx >= 99 && ty <= 24) return 'Picos Glaciais';

  // Deserto Árido de Solara (Leste)
  if (tx >= 99 && ty >= 25 && ty <= 71) return 'Deserto de Solara';

  // Área Vulcânica (Sul-Leste/Centro)
  if (tx >= 43 && ty >= 72) return 'Cratera Ignis';

  // Ruínas do Sul & Caverna Comum (Sudoeste)
  if (tx < 43 && ty >= 72) return 'Ruínas do Sul';

  // Região das Águas (Lago Oeste & Cachoeira Norte)
  if (tx <= 22 && ty >= 23 && ty <= 41) return 'Região das Águas';
  if (tx >= 42 && tx <= 55 && ty <= 11) return 'Região das Águas';

  // Vila Central (Vila de Valdora)
  if (tx >= 34 && tx <= 63 && ty >= 16 && ty <= 47) return 'Vila de Valdora';

  // Montanhas e Cavernas (Nordeste)
  if (tx >= 57 && ty <= 21) return 'Montanhas e Cavernas';

  // Floresta Sombria / Ruínas Esquecidas / Covil do Guardião (Leste)
  if (tx >= 84 && ty >= 22 && ty <= 49) return 'Covil do Guardião';
  if (tx >= 68 && tx <= 83 && ty >= 25 && ty <= 42) return 'Ruínas Esquecidas';
  if (tx >= 67 && ty >= 22 && ty <= 49) return 'Floresta Sombria';

  // Campos e Fazendas (Sudeste)
  if (tx >= 41 && ty >= 50) return 'Campos e Fazendas';

  // Floresta Encantada (Floresta de Eldoria)
  if (tx < 34 && ty < 22) return 'Trilha Norte dos Lobos';
  if (tx < 37 && ty >= 46) return 'Clareira dos Slimes';
  return 'Floresta de Eldoria';
}

export function buildEldoriaWorld(): EldoriaWorldData {
  const helper = new WorldBuildHelper();

  // Order matters: build water & river corridors first, then carve bridges & regions
  buildWaterRegion(helper);
  buildCentralVillage(helper);
  buildEnchantedForest(helper);
  buildMountainsAndCaves(helper);
  buildDarkForest(helper);
  buildFarmsAndFields(helper);
  buildExpandedBiomes(helper);
  buildFrontierRegions(helper);
  buildOuterContinents(helper);
  buildDiverseContinents(helper);

  // Enforce collision tiles for every solid prop (trees, fences, rocks, buildings) even where later region rects overlapped
  const protectedWalkable = new Set<string>();
  protectedWalkable.add('26,27');
  for (const inter of helper.interactables) {
    protectedWalkable.add(`${inter.tx},${inter.ty}`);
  }
  for (const npc of helper.npcs) {
    protectedWalkable.add(`${npc.tx},${npc.ty}`);
  }
  for (const prop of helper.props) {
    if (
      prop.solid &&
      prop.ty > 0 &&
      prop.ty < MAP_ROWS - 1 &&
      prop.tx > 0 &&
      prop.tx < MAP_COLS - 1 &&
      !protectedWalkable.has(`${prop.tx},${prop.ty}`)
    ) {
      helper.solid[prop.ty][prop.tx] = true;
    }
  }

  return {
    tiles: helper.tiles,
    solid: helper.solid,
    props: helper.props,
    interactables: helper.interactables,
    npcs: helper.npcs,
    enemies: helper.enemies,
    ambientActors: helper.ambientActors,
    animatedSpots: helper.animatedSpots,
    playerSpawn: { tx: 26, ty: 27 },
  };
}
