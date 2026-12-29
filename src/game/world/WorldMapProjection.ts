import {
  HudSnapshot,
  MapDestinationPin,
  PlayerProgressState,
  QuestData,
} from '../../types/game';
import {
  ELDORIA_REGION_LIST,
  EldoriaWorldData,
  MAP_COLS,
  MAP_ROWS,
  TILE_SIZE,
  getRegionNameAt,
} from './EldoriaMap';

export type MapMarkerCategory =
  | 'player'
  | 'village'
  | 'npc'
  | 'merchant'
  | 'quest'
  | 'enemy'
  | 'boss'
  | 'chest'
  | 'cave'
  | 'ruin';

export interface InteractiveMapMarker {
  id: string;
  category: MapMarkerCategory;
  title: string;
  subtitle: string;
  description: string;
  region: string;
  discovered: boolean;
  worldX: number;
  worldY: number;
  normX: number;
  normY: number;
  questId?: string;
  used?: boolean;
  canFastTravel?: boolean;
}

export function worldPxToMapNorm(wx: number, wy: number): { nx: number; ny: number } {
  const maxW = MAP_COLS * TILE_SIZE;
  const maxH = MAP_ROWS * TILE_SIZE;
  return {
    nx: Math.max(0, Math.min(1, wx / maxW)),
    ny: Math.max(0, Math.min(1, wy / maxH)),
  };
}

export function mapNormToWorldPx(nx: number, ny: number): { wx: number; wy: number } {
  const maxW = MAP_COLS * TILE_SIZE;
  const maxH = MAP_ROWS * TILE_SIZE;
  return {
    wx: Math.max(0, Math.min(maxW, nx * maxW)),
    wy: Math.max(0, Math.min(maxH, ny * maxH)),
  };
}

export function isRegionDiscovered(region: string, discoveredRegions: string[]): boolean {
  if (
    region === 'Floresta de Eldoria' ||
    region === 'Trilha Norte dos Lobos' ||
    region === 'Clareira dos Slimes'
  ) {
    return true;
  }
  return discoveredRegions.includes(region);
}

export function resolveQuestMapDestination(
  quest: QuestData,
  worldData: EldoriaWorldData
): MapDestinationPin | null {
  const nextObj =
    quest.objectives.find((o) => o.current < o.required && !o.targetId.endsWith('_done')) ??
    quest.objectives[0];

  if (!nextObj) return null;

  let tx = 26;
  let ty = 27;

  if (nextObj.type === 'talk') {
    const targetNpcId = nextObj.targetId.replace(/_q\d+_done|_q\d+$/, '');
    const npc = worldData.npcs.find((n) => n.id === targetNpcId || n.id === quest.giver);
    if (npc) {
      tx = npc.tx;
      ty = npc.ty;
    }
  } else if (nextObj.targetId === 'slime') {
    const sp = worldData.enemies.find((e) => e.kind === 'slime');
    if (sp) {
      tx = sp.tx;
      ty = sp.ty;
    }
  } else if (nextObj.targetId === 'wolf') {
    const sp = worldData.enemies.find((e) => e.kind === 'wolf');
    if (sp) {
      tx = sp.tx;
      ty = sp.ty;
    }
  } else if (nextObj.targetId === 'training_dummy') {
    const sp = worldData.enemies.find((e) => e.kind === 'training_dummy');
    if (sp) {
      tx = sp.tx;
      ty = sp.ty;
    }
  } else if (nextObj.targetId === 'energy_fragment') {
    const frag = worldData.interactables.find((i) => i.kind === 'fragment');
    if (frag) {
      tx = frag.tx;
      ty = frag.ty;
    }
  } else if (nextObj.targetId === 'goblin_any') {
    const sp = worldData.enemies.find((e) => e.kind === 'goblin' || e.kind === 'goblin_archer');
    if (sp) {
      tx = sp.tx;
      ty = sp.ty;
    }
  } else if (nextObj.targetId === 'ancient_mechanism') {
    const mech = worldData.interactables.find((i) => i.kind === 'mechanism');
    if (mech) {
      tx = mech.tx;
      ty = mech.ty;
    }
  } else if (nextObj.targetId === 'ruin_guardian') {
    const sp = worldData.enemies.find((e) => e.kind === 'ruin_guardian');
    if (sp) {
      tx = sp.tx;
      ty = sp.ty;
    }
  } else if (nextObj.targetId === 'boss_guardian') {
    const sp = worldData.enemies.find((e) => e.kind === 'boss_guardian');
    if (sp) {
      tx = sp.tx;
      ty = sp.ty;
    }
  } else if (nextObj.targetId === 'void_guardian') {
    const sp = worldData.enemies.find((e) => e.kind === 'void_guardian');
    if (sp) {
      tx = sp.tx;
      ty = sp.ty;
    }
  } else if (nextObj.targetId === 'ancient_altar') {
    const altar = worldData.interactables.find((i) => i.kind === 'void_altar');
    if (altar) {
      tx = altar.tx;
      ty = altar.ty;
    }
  } else if (nextObj.targetId === 'dungeon_flame_boss') {
    const portal = worldData.interactables.find((i) => i.kind === 'flame_portal');
    if (portal) {
      tx = portal.tx;
      ty = portal.ty;
    }
  } else if (nextObj.type === 'equip') {
    const borin = worldData.npcs.find((n) => n.id === 'borin');
    if (borin) {
      tx = borin.tx;
      ty = borin.ty;
    }
  }

  const wx = tx * TILE_SIZE + 16;
  const wy = ty * TILE_SIZE + 16;
  return {
    x: wx,
    y: wy,
    label: quest.title,
    region: getRegionNameAt(tx, ty),
    questId: quest.id,
  };
}

export function buildInteractiveMapMarkers(
  worldData: EldoriaWorldData,
  progress: PlayerProgressState,
  minimap?: HudSnapshot['minimap']
): InteractiveMapMarker[] {
  const markers: InteractiveMapMarker[] = [];

  // 1. Live Player
  const pWx = minimap ? minimap.playerX : worldData.playerSpawn.tx * TILE_SIZE + 16;
  const pWy = minimap ? minimap.playerY : worldData.playerSpawn.ty * TILE_SIZE + 16;
  const pNorm = worldPxToMapNorm(pWx, pWy);
  markers.push({
    id: 'marker_player',
    category: 'player',
    title: 'Deoor (Você)',
    subtitle: `Nível ${progress.level} · ${progress.activeClass}`,
    description: 'Sua posição atual em tempo real no continente de Eldoria.',
    region: getRegionNameAt(Math.floor(pWx / TILE_SIZE), Math.floor(pWy / TILE_SIZE)),
    discovered: true,
    worldX: pWx,
    worldY: pWy,
    normX: pNorm.nx,
    normY: pNorm.ny,
  });

  // 2. Village & Regions (Fast-Travel Points)
  for (const reg of ELDORIA_REGION_LIST) {
    const wx = reg.tx * TILE_SIZE + 16;
    const wy = reg.ty * TILE_SIZE + 16;
    const norm = worldPxToMapNorm(wx, wy);
    const isVillage = reg.id === 'Vila de Valdora';
    const isRuin = reg.id.includes('Ruínas') || reg.id.includes('Catacumbas') || reg.id.includes('Observatório');
    const discovered = isRegionDiscovered(reg.id, progress.discoveredRegions);
    markers.push({
      id: `reg_${reg.id}`,
      category: isVillage ? 'village' : isRuin ? 'ruin' : 'village',
      title: reg.id,
      subtitle: isVillage ? 'Vila Inicial & Mercado' : discovered ? 'Região Descoberta' : 'Região Inexplorada',
      description: isVillage
        ? 'Santuário central de Eldoria. Abriga a Forja de Borin, Taverna e praça da fonte.'
        : discovered
          ? `${reg.label}. Ponto liberado para Viagem Rápida.`
          : 'Explore esta região a pé para revelar seus segredos e liberar Viagem Rápida.',
      region: reg.id,
      discovered,
      worldX: wx,
      worldY: wy,
      normX: norm.nx,
      normY: norm.ny,
      canFastTravel: discovered,
    });
  }

  // 3. NPCs & Merchants
  for (const npc of worldData.npcs) {
    const liveNpc = minimap?.npcs.find((n) => n.name.toLowerCase().includes(npc.id) || n.name === npc.name);
    const wx = liveNpc ? liveNpc.x : npc.tx * TILE_SIZE + 16;
    const wy = liveNpc ? liveNpc.y : npc.ty * TILE_SIZE + 16;
    const norm = worldPxToMapNorm(wx, wy);
    const reg = getRegionNameAt(Math.floor(wx / TILE_SIZE), Math.floor(wy / TILE_SIZE));
    const isMerchant = npc.id === 'borin';
    markers.push({
      id: `npc_${npc.id}`,
      category: isMerchant ? 'merchant' : 'npc',
      title: npc.name,
      subtitle: isMerchant ? 'Comerciante & Ferreiro' : 'Aliado de Eldoria',
      description: isMerchant
        ? 'Borin aprimora armas, forja equipamentos raros e entrega encomendas em Valdora.'
        : npc.id === 'lyra'
          ? 'Exploradora de Eldoria que guia Deoor contra a corrupção do Vazio.'
          : npc.id === 'eron'
            ? 'Pesquisador dos Núcleos Primordiais e conhecedor das Frutas Sobrenaturais.'
            : 'Kael, batedor das trilhas norte que recompensa caçadas aos lobos.',
      region: reg,
      discovered: isRegionDiscovered(reg, progress.discoveredRegions),
      worldX: wx,
      worldY: wy,
      normX: norm.nx,
      normY: norm.ny,
    });
  }

  // 4. Active & Available Quests
  for (const q of progress.quests) {
    if (q.status === 'completed') continue;
    const dest = resolveQuestMapDestination(q, worldData);
    if (!dest) continue;
    const norm = worldPxToMapNorm(dest.x, dest.y);
    markers.push({
      id: `quest_${q.id}`,
      category: 'quest',
      title: q.title,
      subtitle: q.status === 'active' ? 'Missão Ativa' : 'Missão Disponível',
      description: q.summary,
      region: dest.region ?? 'Eldoria',
      discovered: true,
      worldX: dest.x,
      worldY: dest.y,
      normX: norm.nx,
      normY: norm.ny,
      questId: q.id,
    });
  }

  // 5. Important Enemies & Bosses
  for (const e of worldData.enemies) {
    if (e.kind !== 'boss_guardian' && e.kind !== 'void_guardian' && e.kind !== 'ruin_guardian') continue;
    const wx = e.tx * TILE_SIZE + 16;
    const wy = e.ty * TILE_SIZE + 16;
    const norm = worldPxToMapNorm(wx, wy);
    const reg = getRegionNameAt(e.tx, e.ty);
    const isBoss = e.kind === 'boss_guardian';
    markers.push({
      id: `enemy_${e.id}`,
      category: isBoss ? 'boss' : 'enemy',
      title: isBoss
        ? 'Chefe: Guardião Corrompido'
        : e.kind === 'void_guardian'
          ? 'Guardião do Vazio'
          : 'Guardião das Ruínas',
      subtitle: isBoss ? 'Chefe Mundial' : 'Inimigo de Elite',
      description: isBoss
        ? 'Antigo protetor da floresta tomado pelo Vazio. Derruba armas épicas e lendárias.'
        : 'Inimigo forte com chance ampliada de equipamentos raros e Minério de Eldoria.',
      region: reg,
      discovered: isRegionDiscovered(reg, progress.discoveredRegions),
      worldX: wx,
      worldY: wy,
      normX: norm.nx,
      normY: norm.ny,
    });
  }

  // 6. Chests, Caves, Ruins, Portals
  for (const inter of worldData.interactables) {
    const wx = inter.tx * TILE_SIZE + 16;
    const wy = inter.ty * TILE_SIZE + 16;
    if (wx > MAP_COLS * TILE_SIZE || wy > MAP_ROWS * TILE_SIZE) continue;
    const norm = worldPxToMapNorm(wx, wy);
    const reg = getRegionNameAt(inter.tx, inter.ty);
    const disc = isRegionDiscovered(reg, progress.discoveredRegions);

    if (inter.kind === 'chest') {
      const used = progress.openedChests.includes(inter.id);
      markers.push({
        id: `chest_${inter.id}`,
        category: 'chest',
        title: inter.label || 'Baú de Tesouro',
        subtitle: used ? 'Baú Já Saqueado' : 'Tesouro Fechado',
        description: used
          ? 'Este baú já foi aberto por Deoor.'
          : `Contém ${inter.rewardCoins ?? 50} moedas e possíveis equipamentos.`,
        region: reg,
        discovered: disc,
        worldX: wx,
        worldY: wy,
        normX: norm.nx,
        normY: norm.ny,
        used,
      });
    } else if (inter.kind === 'cave_door' || inter.kind === 'dungeon_door' || inter.kind === 'flame_portal') {
      markers.push({
        id: `cave_${inter.id}`,
        category: 'cave',
        title: inter.label,
        subtitle: inter.kind === 'flame_portal' ? 'Portal Elemental' : 'Entrada de Caverna / Dungeon',
        description: 'Entrada instanciada com salas de combate, chefes e baús exclusivos.',
        region: reg,
        discovered: disc,
        worldX: wx,
        worldY: wy,
        normX: norm.nx,
        normY: norm.ny,
      });
    } else if (inter.kind === 'mechanism' || inter.kind === 'void_altar' || inter.kind === 'awakening_stone') {
      markers.push({
        id: `ruin_${inter.id}`,
        category: 'ruin',
        title: inter.label,
        subtitle: 'Relíquia & Ruína Antiga',
        description: 'Estrutura ancestral ligada aos Sete Núcleos Primordiais e Stands.',
        region: reg,
        discovered: disc,
        worldX: wx,
        worldY: wy,
        normX: norm.nx,
        normY: norm.ny,
      });
    }
  }

  return markers;
}

export function renderMedievalWorldMapCanvas(
  worldData: EldoriaWorldData,
  discoveredRegions: string[],
  width = 1008,
  height = 756
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const tileW = width / MAP_COLS;
  const tileH = height / MAP_ROWS;

  // Medieval cartography warm terrain palette
  for (let ty = 0; ty < MAP_ROWS; ty++) {
    for (let tx = 0; tx < MAP_COLS; tx++) {
      const t = worldData.tiles[ty][tx];
      const checker = (tx + ty) % 2 === 0;
      let color = checker ? '#4b7b44' : '#44723d';
      if (t === 'flower') color = '#5e9651';
      else if (t === 'path') color = checker ? '#d8b784' : '#cca873';
      else if (t === 'cobble') color = checker ? '#9aa3ad' : '#89929c';
      else if (t === 'water') color = checker ? '#3c7fa6' : '#337297';
      else if (t === 'bridge') color = '#9a5b25';
      else if (t === 'ruin') color = '#6c7788';
      else if (t === 'void') color = '#4f2f75';
      else if (t === 'dark_grass') color = checker ? '#342c52' : '#2b2445';
      else if (t === 'farmland') color = '#8d6438';
      else if (t === 'cliff') color = '#595f6b';
      else if (t === 'snow') color = '#dce5ef';
      else if (t === 'ice') color = '#87bed6';
      else if (t === 'sand') color = checker ? '#d9b56c' : '#cea85d';
      else if (t === 'coral_sand') color = checker ? '#e5baa2' : '#d8aa90';
      else if (t === 'volcanic') color = '#49373a';
      else if (t === 'lava') color = '#d65d24';
      else if (t === 'bamboo') color = checker ? '#3f8a48' : '#357b3e';
      else if (t === 'sakura_grass') color = checker ? '#79a868' : '#d486aa';
      else if (t === 'mushroom_floor') color = checker ? '#256173' : '#1f5363';
      else if (t === 'canyon') color = checker ? '#ba5837' : '#a84c2e';
      else if (t === 'lavender') color = checker ? '#6b53a3' : '#5d4791';
      ctx.fillStyle = color;
      ctx.fillRect(tx * tileW, ty * tileH, Math.ceil(tileW), Math.ceil(tileH));
    }
  }

  // Cartographic coastline ink contour
  ctx.fillStyle = 'rgba(25, 36, 56, 0.45)';
  for (let ty = 1; ty < MAP_ROWS - 1; ty++) {
    for (let tx = 1; tx < MAP_COLS - 1; tx++) {
      if (worldData.tiles[ty][tx] === 'water') {
        const adjLand =
          worldData.tiles[ty - 1][tx] !== 'water' ||
          worldData.tiles[ty + 1][tx] !== 'water' ||
          worldData.tiles[ty][tx - 1] !== 'water' ||
          worldData.tiles[ty][tx + 1] !== 'water';
        if (adjLand) {
          ctx.fillRect(tx * tileW, ty * tileH, Math.ceil(tileW), Math.ceil(tileH));
        }
      }
    }
  }

  // Medieval map features (trees, mountains, roofs, ruins, pagodas, giant mushrooms, coral)
  for (const p of worldData.props) {
    const px = p.tx * tileW;
    const py = p.ty * tileH;
    if (p.kind === 'tree' || p.kind === 'pine' || p.kind === 'palm' || p.kind === 'bamboo_stalk') {
      ctx.fillStyle = p.kind === 'bamboo_stalk' ? '#1f6e33' : '#254a24';
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.8, tileW * 1.15), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'tree_sakura' || p.kind === 'coral_reef') {
      ctx.fillStyle = p.kind === 'coral_reef' ? '#e11d48' : '#c85b8a';
      ctx.beginPath();
      ctx.arc(px, py, Math.max(2.0, tileW * 1.25), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'tree_void' || p.kind === 'obsidian_spire' || p.kind === 'giant_mushroom') {
      ctx.fillStyle = p.kind === 'giant_mushroom' ? '#14b8a6' : '#633399';
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.9, tileW * 1.15), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'house' || p.kind === 'tavern' || p.kind === 'house_red' || p.kind === 'forge' || p.kind === 'pagoda') {
      ctx.fillStyle = p.kind === 'house_red' || p.kind === 'forge' || p.kind === 'pagoda' ? '#8c3123' : '#2c4c7e';
      ctx.fillRect(px - tileW * 1.8, py - tileH * 1.4, tileW * 3.6, tileH * 2.8);
      ctx.strokeStyle = p.kind === 'pagoda' ? '#facc15' : '#f4dfb6';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(px - tileW * 1.8, py - tileH * 1.4, tileW * 3.6, tileH * 2.8);
    } else if (p.kind === 'fortress_wall_h' || p.kind === 'fortress_wall_v') {
      ctx.fillStyle = '#334155';
      const w = p.kind === 'fortress_wall_h' ? tileW * 2.1 : tileW * 1.15;
      const h = p.kind === 'fortress_wall_v' ? tileH * 2.1 : tileH * 1.15;
      ctx.fillRect(px - w * 0.5, py - h * 0.5, w, h);
    } else if (p.kind === 'fortress_tower' || p.kind === 'fortress_gate_h' || p.kind === 'fortress_gate_v') {
      ctx.fillStyle = p.kind === 'fortress_tower' ? '#1e293b' : '#b45309';
      ctx.fillRect(px - tileW * 1.35, py - tileH * 1.35, tileW * 2.7, tileH * 2.7);
      ctx.strokeStyle = p.kind === 'fortress_tower' ? '#94a3b8' : '#fde68a';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(px - tileW * 1.35, py - tileH * 1.35, tileW * 2.7, tileH * 2.7);
    } else if (p.kind === 'rock' || p.kind === 'frost_crystal' || p.kind === 'crystal_amber') {
      ctx.fillStyle = p.kind === 'frost_crystal' ? '#bae6fd' : p.kind === 'crystal_amber' ? '#fbbf24' : '#4a4e57';
      ctx.beginPath();
      ctx.moveTo(px, py - tileH * 1.4);
      ctx.lineTo(px + tileW * 1.3, py + tileH);
      ctx.lineTo(px - tileW * 1.3, py + tileH);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Fog-of-War overlay on undiscovered regions (sampled on a clean coarse grid for fast crisp drawing)
  const fogStep = 6;
  ctx.fillStyle = 'rgba(10, 15, 32, 0.68)';
  for (let ty = 0; ty < MAP_ROWS; ty += fogStep) {
    for (let tx = 0; tx < MAP_COLS; tx += fogStep) {
      const reg = getRegionNameAt(tx + 2, ty + 2);
      if (!isRegionDiscovered(reg, discoveredRegions)) {
        ctx.fillRect(
          tx * tileW,
          ty * tileH,
          Math.ceil(fogStep * tileW) + 0.5,
          Math.ceil(fogStep * tileH) + 0.5
        );
      }
    }
  }

  // Warm parchment & subtle vignette border
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    width * 0.25,
    width * 0.5,
    height * 0.5,
    width * 0.72
  );
  grad.addColorStop(0, 'rgba(245, 222, 179, 0.04)');
  grad.addColorStop(1, 'rgba(15, 11, 7, 0.34)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  return canvas;
}
