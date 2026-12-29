import React, { useEffect, useMemo, useRef } from 'react';
import { DungeonInteriorKind, generateDungeonInterior } from '../game/world/DungeonGenerator';
import { MAP_COLS, MAP_ROWS, TILE_SIZE, buildEldoriaWorld } from '../game/world/EldoriaMap';
import { HudSnapshot } from '../types/game';

interface MinimapProps {
  hud: HudSnapshot;
  onOpenFullMap: () => void;
}

const BASE_W = 288;
const BASE_H = 216;

export const Minimap: React.FC<MinimapProps> = ({ hud, onOpenFullMap }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Pre-render an illustrated miniature map of Eldoria matching the world layout
  const terrainCanvas = useMemo(() => {
    const world = buildEldoriaWorld();
    const off = document.createElement('canvas');
    off.width = BASE_W;
    off.height = BASE_H;
    const ctx = off.getContext('2d');
    if (!ctx) return off;

    const tileW = BASE_W / MAP_COLS;
    const tileH = BASE_H / MAP_ROWS;

    for (let ty = 0; ty < MAP_ROWS; ty++) {
      for (let tx = 0; tx < MAP_COLS; tx++) {
        const t = world.tiles[ty][tx];
        const checker = (tx + ty) % 2 === 0;
        let color = checker ? '#2f943f' : '#298537';
        if (t === 'flower') color = '#4ade80';
        else if (t === 'path') color = checker ? '#d6a468' : '#c69357';
        else if (t === 'cobble') color = checker ? '#7f90a8' : '#6f7e94';
        else if (t === 'water') color = checker ? '#0ea5e9' : '#0284c7';
        else if (t === 'bridge') color = '#b45309';
        else if (t === 'ruin') color = '#52647e';
        else if (t === 'void') color = '#4c1d95';
        else if (t === 'dark_grass') color = checker ? '#2c1e4d' : '#21173b';
        else if (t === 'farmland') color = '#855329';
        else if (t === 'cliff') color = '#475569';
        else if (t === 'snow') color = '#e2e8f0';
        else if (t === 'ice') color = '#7dd3fc';
        else if (t === 'sand') color = '#eab308';
        else if (t === 'coral_sand') color = '#f4b59c';
        else if (t === 'volcanic') color = '#3b2f35';
        else if (t === 'lava') color = '#f97316';
        else if (t === 'bamboo') color = '#22c55e';
        else if (t === 'sakura_grass') color = '#f472b6';
        else if (t === 'mushroom_floor') color = '#0f766e';
        else if (t === 'canyon') color = '#c2410c';
        else if (t === 'lavender') color = '#7e22ce';
        ctx.fillStyle = color;
        ctx.fillRect(tx * tileW, ty * tileH, Math.ceil(tileW), Math.ceil(tileH));
      }
    }

    // Soft shoreline foam outline on water edges
    ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
    for (let ty = 1; ty < MAP_ROWS - 1; ty++) {
      for (let tx = 1; tx < MAP_COLS - 1; tx++) {
        if (world.tiles[ty][tx] === 'water') {
          const nearLand =
            world.tiles[ty - 1][tx] !== 'water' ||
            world.tiles[ty + 1][tx] !== 'water' ||
            world.tiles[ty][tx - 1] !== 'water' ||
            world.tiles[ty][tx + 1] !== 'water';
          if (nearLand) {
            ctx.fillRect(tx * tileW, ty * tileH, Math.ceil(tileW), Math.ceil(tileH));
          }
        }
      }
    }

    // Valdora central fountain plaza ring
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(49.5 * tileW, 31.5 * tileH, 3.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(49.5 * tileW, 31.5 * tileH, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Illustrated volumetric props & roofs
    for (const p of world.props) {
      const px = p.tx * tileW;
      const py = p.ty * tileH;
      if (p.kind === 'tree_sakura') {
        ctx.fillStyle = '#ec4899';
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fbcfe8';
        ctx.fillRect(px - 0.8, py - 0.8, 1.2, 1.2);
      } else if (p.kind === 'tree' || p.kind === 'pine' || p.kind === 'palm' || p.kind === 'bamboo_stalk') {
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.arc(px, py, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.kind === 'bamboo_stalk' ? '#4ade80' : '#22c55e';
        ctx.fillRect(px - 0.6, py - 0.8, 1.2, 1.2);
      } else if (p.kind === 'tree_void' || p.kind === 'obsidian_spire' || p.kind === 'giant_mushroom') {
        ctx.fillStyle = p.kind === 'giant_mushroom' ? '#0f766e' : '#6b21a8';
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.kind === 'giant_mushroom' ? '#5eead4' : '#c084fc';
        ctx.fillRect(px - 0.6, py - 0.6, 1, 1);
      } else if (p.kind === 'house' || p.kind === 'tavern') {
        const w = p.kind === 'tavern' ? 6 : 4.6;
        const h = p.kind === 'tavern' ? 4.8 : 3.8;
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(px - w / 2, py - h / 2, w, h);
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(px - w / 2 + 0.6, py - h / 2 + 0.5, w - 1.2, h * 0.6);
      } else if (p.kind === 'house_red' || p.kind === 'windmill' || p.kind === 'pagoda') {
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(px - 2.3, py - 2, 4.6, 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(px - 1.7, py - 1.5, 3.4, 2.4);
      } else if (p.kind === 'watchtower' || p.kind === 'cave_mouth' || p.kind === 'portal_dungeon') {
        ctx.fillStyle = p.kind === 'portal_dungeon' ? '#a855f7' : '#cbd5e1';
        ctx.fillRect(px - 2, py - 1.5, 4, 3.5);
      } else if (p.kind === 'frost_crystal' || p.kind === 'crystal_amber' || p.kind === 'coral_reef') {
        ctx.fillStyle = p.kind === 'crystal_amber' ? '#fbbf24' : p.kind === 'coral_reef' ? '#fb7185' : '#bae6fd';
        ctx.fillRect(px - 1, py - 1, 2.4, 2.4);
      }
    }

    return off;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { minimap, inDungeon, inInterior } = hud;
    ctx.clearRect(0, 0, BASE_W, BASE_H);

    if (inDungeon || inInterior || minimap.interiorBounds) {
      const bounds = minimap.interiorBounds ?? {
        minX: 28000,
        minY: 28000,
        maxX: 29920,
        maxY: 29440,
        accent: '#a855f7',
      };
      ctx.fillStyle = '#090b1a';
      ctx.fillRect(0, 0, BASE_W, BASE_H);

      const pad = 8;
      const spanX = Math.max(1, bounds.maxX - bounds.minX);
      const spanY = Math.max(1, bounds.maxY - bounds.minY);
      const toDx = (wx: number) => pad + ((wx - bounds.minX) / spanX) * (BASE_W - pad * 2);
      const toDy = (wy: number) => pad + ((wy - bounds.minY) / spanY) * (BASE_H - pad * 2);

      if (bounds.kind) {
        const layout = generateDungeonInterior(bounds.kind as DungeonInteriorKind);
        const tw = (BASE_W - pad * 2) / layout.cols;
        const th = (BASE_H - pad * 2) / layout.rows;
        for (let ty = 0; ty < layout.rows; ty++) {
          for (let tx = 0; tx < layout.cols; tx++) {
            const tile = layout.tiles[ty][tx];
            if (tile === 'wall') ctx.fillStyle = '#334155';
            else if (tile === 'table_prop') ctx.fillStyle = '#b45309';
            else if (tile === 'exit_pad') ctx.fillStyle = '#38bdf8';
            else if (tile === 'wood_floor') ctx.fillStyle = '#633720';
            else if (tile === 'magma_floor') ctx.fillStyle = '#4c1d24';
            else if (tile === 'void_floor') ctx.fillStyle = '#2e1065';
            else ctx.fillStyle = '#1e293b';
            ctx.fillRect(pad + tx * tw, pad + ty * th, Math.ceil(tw), Math.ceil(th));
          }
        }
        for (const ch of layout.chests) {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(
            pad + (ch.tx + 0.15) * tw,
            pad + (ch.ty + 0.15) * th,
            Math.max(3, tw * 0.7),
            Math.max(3, th * 0.7)
          );
        }
      } else {
        ctx.strokeStyle = bounds.accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(pad, pad, BASE_W - pad * 2, BASE_H - pad * 2);
      }

      ctx.strokeStyle = bounds.accent;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pad, pad, BASE_W - pad * 2, BASE_H - pad * 2);

      for (const e of minimap.enemies) {
        if (e.x < bounds.minX - 20 || e.x > bounds.maxX + 20 || e.y < bounds.minY - 20 || e.y > bounds.maxY + 20) continue;
        const ex = toDx(e.x);
        const ey = toDy(e.y);
        ctx.fillStyle = e.isBoss ? '#facc15' : '#ef4444';
        ctx.beginPath();
        ctx.arc(ex, ey, e.isBoss ? 4 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      const px = toDx(minimap.playerX);
      const py = toDy(minimap.playerY);
      drawPlayerArrow(ctx, px, py, minimap.facingX, minimap.facingY);
      return;
    }

    // Illustrated overworld terrain
    ctx.drawImage(terrainCanvas, 0, 0);

    const scaleX = BASE_W / Math.max(1, minimap.worldWidth);
    const scaleY = BASE_H / Math.max(1, minimap.worldHeight);

    // Landmarks (Awakening Crystal / Portals)
    for (const lm of minimap.landmarks) {
      const lx = lm.x * scaleX;
      const ly = lm.y * scaleY;
      ctx.fillStyle = lm.kind === 'crystal' ? '#f43f5e' : '#38bdf8';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 3.8);
      ctx.lineTo(lx + 3.8, ly);
      ctx.lineTo(lx, ly + 3.8);
      ctx.lineTo(lx - 3.8, ly);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // NPCs (Bright Emerald + Gold ring dots)
    for (const npc of minimap.npcs) {
      const nx = npc.x * scaleX;
      const ny = npc.y * scaleY;
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(nx, ny, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Enemies & World Boss
    for (const e of minimap.enemies) {
      if (e.x > MAP_COLS * TILE_SIZE || e.y > MAP_ROWS * TILE_SIZE) continue;
      const ex = e.x * scaleX;
      const ey = e.y * scaleY;
      if (e.isBoss) {
        ctx.fillStyle = '#c084fc';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(ex, ey - 4.8);
        ctx.lineTo(ex + 4.8, ey);
        ctx.lineTo(ex, ey + 4.8);
        ctx.lineTo(ex - 4.8, ey);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Custom Pinned Map Destination Beacon
    if (hud.pinnedMapTarget) {
      const tx = hud.pinnedMapTarget.x * scaleX;
      const ty = hud.pinnedMapTarget.y * scaleY;
      const ppx = minimap.playerX * scaleX;
      const ppy = minimap.playerY * scaleY;
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(ppx, ppy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#fefce8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(tx, ty, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Player (Deoor) glowing compass arrow
    drawPlayerArrow(ctx, minimap.playerX * scaleX, minimap.playerY * scaleY, minimap.facingX, minimap.facingY);
  }, [hud, terrainCanvas]);

  return (
    <button
      type="button"
      onClick={onOpenFullMap}
      data-testid="hud-minimap"
      title="Abrir Mapa de Eldoria [M]"
      aria-label="Minimapa de Eldoria — clique para abrir o mapa completo"
      className="pointer-events-auto group relative overflow-hidden rounded-xl border border-amber-300/45 bg-[#070b1d]/58 shadow-[0_8px_22px_rgba(4,6,20,0.58)] ring-1 ring-inset ring-cyan-300/25 hover:border-cyan-300 transition-colors cursor-pointer"
    >
      <canvas
        ref={canvasRef}
        width={BASE_W}
        height={BASE_H}
        className="block w-[116px] h-[85px] sm:w-[172px] sm:h-[126px] opacity-90"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-[#070b1d]/68 px-2 py-0.5 text-[10px] font-semibold text-slate-100 border-t border-amber-300/35 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
        <span className="truncate">{hud.inDungeon ? 'Dungeon' : hud.inInterior ? 'Interior' : 'Eldoria'}</span>
        <span className="font-mono-num text-amber-300 font-bold">[M]</span>
      </div>
    </button>
  );
};

function drawPlayerArrow(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  fx: number,
  fy: number
) {
  const angle = Math.atan2(fy, fx);
  ctx.save();
  ctx.translate(px, py);
  // Subtle cyan radar pulse ring around Deoor
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 5.8, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(angle);
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(6.2, 0);
  ctx.lineTo(-3.6, -3.8);
  ctx.lineTo(-1.8, 0);
  ctx.lineTo(-3.6, 3.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
