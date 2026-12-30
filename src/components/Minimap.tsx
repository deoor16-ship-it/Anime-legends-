import React, { useEffect, useMemo, useRef } from 'react';
import { DungeonInteriorKind, generateDungeonInterior } from '../game/world/DungeonGenerator';
import { MAP_COLS, MAP_ROWS, TILE_SIZE, buildEldoriaWorld } from '../game/world/EldoriaMap';
import { HudSnapshot } from '../types/game';

interface MinimapProps {
  hud: HudSnapshot;
  onOpenFullMap: () => void;
}

// High-res offscreen world atlas (crisp roads, roofs, foliage, shoreline)
const ATLAS_PX_PER_TILE = 8;
const ATLAS_W = MAP_COLS * ATLAS_PX_PER_TILE;
const ATLAS_H = MAP_ROWS * ATLAS_PX_PER_TILE;

// Display canvas backing size (rendered crisp inside circular compass rim)
const VIEW_SIZE = 320;
// Local zoom window radius in world tiles around player (matches reference tight village zoom!)
const VIEW_RADIUS_TILES = 22;

export const Minimap: React.FC<MinimapProps> = ({ hud, onOpenFullMap }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const terrainAtlas = useMemo(() => {
    const world = buildEldoriaWorld();
    const off = document.createElement('canvas');
    off.width = ATLAS_W;
    off.height = ATLAS_H;
    const ctx = off.getContext('2d');
    if (!ctx) return off;

    const s = ATLAS_PX_PER_TILE;

    // 1. Base painterly biome tiles with soft checkerboard warmth
    for (let ty = 0; ty < MAP_ROWS; ty++) {
      for (let tx = 0; tx < MAP_COLS; tx++) {
        const t = world.tiles[ty][tx];
        const alt = ((tx * 7 + ty * 13) & 3) === 0;
        const checker = (tx + ty) % 2 === 0;
        let color = checker ? '#5ca156' : '#53944e';
        if (alt && t === 'grass') color = '#66aa5e';
        if (t === 'flower') color = '#76bc6a';
        else if (t === 'path') color = checker ? '#c8a878' : '#be9c6b';
        else if (t === 'cobble') color = checker ? '#9ea7b3' : '#8f9aa8';
        else if (t === 'water') color = checker ? '#3ba9c9' : '#2f96b8';
        else if (t === 'bridge') color = '#b9834c';
        else if (t === 'ruin') color = '#69788b';
        else if (t === 'void') color = '#58308d';
        else if (t === 'dark_grass') color = checker ? '#3a2a5e' : '#302250';
        else if (t === 'farmland') color = checker ? '#9a6b3e' : '#8c5f35';
        else if (t === 'cliff') color = '#596678';
        else if (t === 'snow') color = checker ? '#e9f0f7' : '#dce6f2';
        else if (t === 'ice') color = '#8ad3f5';
        else if (t === 'sand') color = checker ? '#dfc26e' : '#d4b560';
        else if (t === 'coral_sand') color = '#ebb7a0';
        else if (t === 'volcanic') color = '#463a42';
        else if (t === 'lava') color = '#eb7734';
        else if (t === 'bamboo') color = checker ? '#4fa85a' : '#45964f';
        else if (t === 'sakura_grass') color = checker ? '#e9a3c5' : '#de95b9';
        else if (t === 'mushroom_floor') color = '#1f7a73';
        else if (t === 'canyon') color = '#be6234';
        else if (t === 'lavender') color = '#8d55bd';
        ctx.fillStyle = color;
        ctx.fillRect(tx * s, ty * s, s, s);
      }
    }

    // 2. Soft dark borders around paths & cobblestone plazas for crisp readability
    ctx.fillStyle = 'rgba(72, 54, 34, 0.25)';
    for (let ty = 1; ty < MAP_ROWS - 1; ty++) {
      for (let tx = 1; tx < MAP_COLS - 1; tx++) {
        const cur = world.tiles[ty][tx];
        if (cur === 'path') {
          if (world.tiles[ty - 1][tx] !== 'path' && world.tiles[ty - 1][tx] !== 'cobble') {
            ctx.fillRect(tx * s, ty * s, s, 1.5);
          }
          if (world.tiles[ty + 1][tx] !== 'path' && world.tiles[ty + 1][tx] !== 'cobble') {
            ctx.fillRect(tx * s, (ty + 1) * s - 1.5, s, 1.5);
          }
        } else if (cur === 'water') {
          const nearLand =
            world.tiles[ty - 1][tx] !== 'water' ||
            world.tiles[ty + 1][tx] !== 'water' ||
            world.tiles[ty][tx - 1] !== 'water' ||
            world.tiles[ty][tx + 1] !== 'water';
          if (nearLand) {
            ctx.fillStyle = 'rgba(204, 245, 255, 0.6)';
            ctx.fillRect(tx * s, ty * s, s, s);
            ctx.fillStyle = 'rgba(72, 54, 34, 0.25)';
          }
        }
      }
    }

    // 3. Valdora central marble fountain plaza highlight
    const fx = 49.5 * s;
    const fy = 31.5 * s;
    ctx.fillStyle = '#aeb9c7';
    ctx.beginPath();
    ctx.arc(fx, fy, 2.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e5edf7';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#47c4e6';
    ctx.beginPath();
    ctx.arc(fx, fy, 1.3 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d7f7ff';
    ctx.beginPath();
    ctx.arc(fx - 2, fy - 2, 0.45 * s, 0, Math.PI * 2);
    ctx.fill();

    // 4. Crisp architectural props (houses, roofs, walls, stylized foliage)
    for (const p of world.props) {
      const px = (p.tx + 0.5) * s;
      const py = (p.ty + 0.5) * s;
      if (p.kind === 'house' || p.kind === 'tavern') {
        const w = p.kind === 'tavern' ? s * 3.8 : s * 2.9;
        const h = p.kind === 'tavern' ? s * 2.9 : s * 2.3;
        ctx.fillStyle = 'rgba(14, 24, 38, 0.35)';
        ctx.fillRect(px - w / 2 + 2.5, py - h / 2 + 3, w, h);
        ctx.fillStyle = p.kind === 'tavern' ? '#6c4936' : '#355c8e';
        ctx.fillRect(px - w / 2, py - h / 2, w, h);
        ctx.fillStyle = p.kind === 'tavern' ? '#a66d46' : '#5382ba';
        ctx.fillRect(px - w / 2 + 1.5, py - h / 2 + 1.5, w - 3, h * 0.52);
        // Roof ridge highlight
        ctx.fillStyle = 'rgba(255, 244, 224, 0.42)';
        ctx.fillRect(px - w / 2 + 2, py - 0.8, w - 4, 1.6);
      } else if (p.kind === 'house_red' || p.kind === 'windmill' || p.kind === 'pagoda') {
        const w = s * 2.8;
        const h = s * 2.3;
        ctx.fillStyle = 'rgba(14, 24, 38, 0.35)';
        ctx.fillRect(px - w / 2 + 2, py - h / 2 + 2.5, w, h);
        ctx.fillStyle = '#8b3e34';
        ctx.fillRect(px - w / 2, py - h / 2, w, h);
        ctx.fillStyle = '#bc5a49';
        ctx.fillRect(px - w / 2 + 1.5, py - h / 2 + 1.5, w - 3, h * 0.52);
      } else if (p.kind === 'watchtower' || p.kind === 'cave_mouth' || p.kind === 'portal_dungeon') {
        ctx.fillStyle = p.kind === 'portal_dungeon' ? '#9333ea' : '#4a5568';
        ctx.beginPath();
        ctx.arc(px, py, s * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.kind === 'portal_dungeon' ? '#e879f9' : '#cbd5e1';
        ctx.beginPath();
        ctx.arc(px, py, s * 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'tree_sakura') {
        ctx.fillStyle = 'rgba(22, 34, 20, 0.25)';
        ctx.beginPath();
        ctx.arc(px + 2, py + 2.2, s * 1.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d9699b';
        ctx.beginPath();
        ctx.arc(px, py, s * 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f9bcd6';
        ctx.beginPath();
        ctx.arc(px - 2.2, py - 2.2, s * 0.68, 0, Math.PI * 2);
        ctx.fill();
      } else if (
        p.kind === 'tree' ||
        p.kind === 'pine' ||
        p.kind === 'palm' ||
        p.kind === 'bamboo_stalk'
      ) {
        ctx.fillStyle = 'rgba(18, 36, 18, 0.28)';
        ctx.beginPath();
        ctx.arc(px + 2, py + 2.2, s * 1.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2d6833';
        ctx.beginPath();
        ctx.arc(px, py, s * 1.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.kind === 'bamboo_stalk' ? '#65c96f' : '#4d9b4d';
        ctx.beginPath();
        ctx.arc(px - 2, py - 2.2, s * 0.66, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'tree_void' || p.kind === 'obsidian_spire' || p.kind === 'giant_mushroom') {
        ctx.fillStyle = p.kind === 'giant_mushroom' ? '#136b66' : '#4d277d';
        ctx.beginPath();
        ctx.arc(px, py, s * 1.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.kind === 'giant_mushroom' ? '#6ce6d8' : '#ba85f7';
        ctx.beginPath();
        ctx.arc(px - 1.5, py - 1.5, s * 0.52, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'frost_crystal' || p.kind === 'crystal_amber' || p.kind === 'coral_reef') {
        ctx.fillStyle =
          p.kind === 'crystal_amber'
            ? '#f5be4f'
            : p.kind === 'coral_reef'
              ? '#f28291'
              : '#9ee6fc';
        ctx.beginPath();
        ctx.arc(px, py, s * 0.65, 0, Math.PI * 2);
        ctx.fill();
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
    ctx.clearRect(0, 0, VIEW_SIZE, VIEW_SIZE);

    ctx.save();
    // Strict circular clip inside compass dial
    ctx.beginPath();
    ctx.arc(VIEW_SIZE / 2, VIEW_SIZE / 2, VIEW_SIZE / 2 - 2, 0, Math.PI * 2);
    ctx.clip();

    if (inDungeon || inInterior || minimap.interiorBounds) {
      const bounds = minimap.interiorBounds ?? {
        minX: 28000,
        minY: 28000,
        maxX: 29920,
        maxY: 29440,
        accent: '#a855f7',
      };
      ctx.fillStyle = '#0f1726';
      ctx.fillRect(0, 0, VIEW_SIZE, VIEW_SIZE);

      const pad = 34;
      const spanX = Math.max(1, bounds.maxX - bounds.minX);
      const spanY = Math.max(1, bounds.maxY - bounds.minY);
      const toDx = (wx: number) => pad + ((wx - bounds.minX) / spanX) * (VIEW_SIZE - pad * 2);
      const toDy = (wy: number) => pad + ((wy - bounds.minY) / spanY) * (VIEW_SIZE - pad * 2);

      if (bounds.kind) {
        const layout = generateDungeonInterior(bounds.kind as DungeonInteriorKind);
        const tw = (VIEW_SIZE - pad * 2) / layout.cols;
        const th = (VIEW_SIZE - pad * 2) / layout.rows;
        for (let ty = 0; ty < layout.rows; ty++) {
          for (let tx = 0; tx < layout.cols; tx++) {
            const tile = layout.tiles[ty][tx];
            if (tile === 'wall') ctx.fillStyle = '#3e4f66';
            else if (tile === 'table_prop') ctx.fillStyle = '#b47439';
            else if (tile === 'exit_pad') ctx.fillStyle = '#48c8eb';
            else if (tile === 'wood_floor') ctx.fillStyle = '#75462b';
            else if (tile === 'magma_floor') ctx.fillStyle = '#5c252c';
            else if (tile === 'void_floor') ctx.fillStyle = '#381e6e';
            else ctx.fillStyle = '#253349';
            ctx.fillRect(pad + tx * tw, pad + ty * th, Math.ceil(tw), Math.ceil(th));
          }
        }
        for (const ch of layout.chests) {
          ctx.fillStyle = '#f5cb5c';
          ctx.fillRect(
            pad + (ch.tx + 0.15) * tw,
            pad + (ch.ty + 0.15) * th,
            Math.max(5, tw * 0.7),
            Math.max(5, th * 0.7)
          );
        }
      }

      for (const e of minimap.enemies) {
        if (e.x < bounds.minX - 20 || e.x > bounds.maxX + 20 || e.y < bounds.minY - 20 || e.y > bounds.maxY + 20) continue;
        ctx.fillStyle = e.isBoss ? '#facc15' : '#ef4444';
        ctx.beginPath();
        ctx.arc(toDx(e.x), toDy(e.y), e.isBoss ? 8 : 5, 0, Math.PI * 2);
        ctx.fill();
      }

      drawPlayerChevron(
        ctx,
        toDx(minimap.playerX),
        toDy(minimap.playerY),
        minimap.facingX,
        minimap.facingY
      );
      ctx.restore();
      return;
    }

    // Overworld zoomed local map centered cleanly on Deoor
    ctx.fillStyle = '#2d7a94';
    ctx.fillRect(0, 0, VIEW_SIZE, VIEW_SIZE);

    const playerAtlasX = (minimap.playerX / TILE_SIZE) * ATLAS_PX_PER_TILE;
    const playerAtlasY = (minimap.playerY / TILE_SIZE) * ATLAS_PX_PER_TILE;
    const srcHalf = VIEW_RADIUS_TILES * ATLAS_PX_PER_TILE;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      terrainAtlas,
      playerAtlasX - srcHalf,
      playerAtlasY - srcHalf,
      srcHalf * 2,
      srcHalf * 2,
      0,
      0,
      VIEW_SIZE,
      VIEW_SIZE
    );

    const toLocalX = (wx: number) =>
      VIEW_SIZE / 2 + (((wx - minimap.playerX) / TILE_SIZE) / (VIEW_RADIUS_TILES * 2)) * VIEW_SIZE;
    const toLocalY = (wy: number) =>
      VIEW_SIZE / 2 + (((wy - minimap.playerY) / TILE_SIZE) / (VIEW_RADIUS_TILES * 2)) * VIEW_SIZE;

    const clampToRim = (lx: number, ly: number, margin = 22) => {
      const dx = lx - VIEW_SIZE / 2;
      const dy = ly - VIEW_SIZE / 2;
      const maxR = VIEW_SIZE / 2 - margin;
      const d = Math.hypot(dx, dy);
      if (d <= maxR) return { x: lx, y: ly, clamped: false };
      return {
        x: VIEW_SIZE / 2 + (dx / d) * maxR,
        y: VIEW_SIZE / 2 + (dy / d) * maxR,
        clamped: true,
      };
    };

    // Landmarks (Awakening crystal / Dungeon portals)
    for (const lm of minimap.landmarks) {
      const lx = toLocalX(lm.x);
      const ly = toLocalY(lm.y);
      if (Math.hypot(lx - VIEW_SIZE / 2, ly - VIEW_SIZE / 2) > VIEW_SIZE / 2 + 10) continue;
      ctx.fillStyle = lm.kind === 'crystal' ? '#fb7185' : '#60d6ff';
      ctx.strokeStyle = '#09111f';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 8);
      ctx.lineTo(lx + 8, ly);
      ctx.lineTo(lx, ly + 8);
      ctx.lineTo(lx - 8, ly);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // NPCs (Crisp Emerald dots)
    for (const npc of minimap.npcs) {
      const nx = toLocalX(npc.x);
      const ny = toLocalY(npc.y);
      if (Math.hypot(nx - VIEW_SIZE / 2, ny - VIEW_SIZE / 2) > VIEW_SIZE / 2) continue;
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#092412';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(nx, ny, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Enemies & World Bosses
    for (const e of minimap.enemies) {
      if (e.x > MAP_COLS * TILE_SIZE || e.y > MAP_ROWS * TILE_SIZE) continue;
      const ex = toLocalX(e.x);
      const ey = toLocalY(e.y);
      if (Math.hypot(ex - VIEW_SIZE / 2, ey - VIEW_SIZE / 2) > VIEW_SIZE / 2) continue;
      if (e.isBoss) {
        ctx.fillStyle = '#c084fc';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(ex, ey - 9);
        ctx.lineTo(ex + 9, ey);
        ctx.lineTo(ex, ey + 9);
        ctx.lineTo(ex - 9, ey);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#2d0909';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ex, ey, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Pinned Destination OR Active Quest Golden Pin '!'
    const pinTarget = hud.pinnedMapTarget;
    if (pinTarget) {
      const p = clampToRim(toLocalX(pinTarget.x), toLocalY(pinTarget.y), 24);
      ctx.save();
      ctx.strokeStyle = 'rgba(248, 206, 102, 0.78)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(VIEW_SIZE / 2, VIEW_SIZE / 2);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.setLineDash([]);
      drawQuestPin(ctx, p.x, p.y);
      ctx.restore();
    } else if (hud.activeQuest && minimap.npcs.length > 0) {
      // Guide softly toward the quest giver NPC matching reference screenshot
      const giverMatch = minimap.npcs.find((n) =>
        n.name.toLowerCase().includes(hud.activeQuest!.giver.toLowerCase())
      );
      if (giverMatch) {
        const p = clampToRim(toLocalX(giverMatch.x), toLocalY(giverMatch.y), 24);
        drawQuestPin(ctx, p.x, p.y);
      }
    }

    // Subtle soft inner vignette so the gilded-teal compass rim feels recessed & optical
    const vig = ctx.createRadialGradient(
      VIEW_SIZE / 2,
      VIEW_SIZE / 2,
      VIEW_SIZE * 0.34,
      VIEW_SIZE / 2,
      VIEW_SIZE / 2,
      VIEW_SIZE * 0.5
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(7, 22, 34, 0.48)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW_SIZE, VIEW_SIZE);

    // Player glowing cyan directional chevron arrow in center
    drawPlayerChevron(ctx, VIEW_SIZE / 2, VIEW_SIZE / 2, minimap.facingX, minimap.facingY);

    ctx.restore();
  }, [hud, terrainAtlas]);

  const mapTitle = hud.inDungeon ? 'Dungeon' : hud.inInterior ? 'Interior' : 'Eldoria';

  return (
    <div className="pointer-events-auto flex flex-col items-center">
      {/* Sleek floating region title pill matching reference */}
      <button
        type="button"
        onClick={onOpenFullMap}
        title="Abrir Mapa Completo [M]"
        className="mb-[-4px] z-10 rounded-full border border-[#8fbcd4]/55 bg-[#0e1b2c]/90 px-3.5 py-0.5 text-[11px] font-bold tracking-wide text-[#eff6fc] shadow-[0_4px_12px_rgba(4,9,18,0.65)] backdrop-blur-sm hover:border-[#f0be73] hover:text-[#ffe7bd] transition-colors cursor-pointer"
      >
        {mapTitle}
      </button>

      {/* Circular metallic-rimmed compass minimap */}
      <button
        type="button"
        onClick={onOpenFullMap}
        data-testid="hud-minimap"
        title="Abrir Mapa de Eldoria [M]"
        aria-label="Minimapa de Eldoria — clique para abrir o mapa completo"
        className="group relative h-[126px] w-[126px] sm:h-[158px] sm:w-[158px] [@media(max-height:520px)]:!h-[96px] [@media(max-height:520px)]:!w-[96px] rounded-full p-[4px] bg-gradient-to-br from-[#9cd9c8] via-[#599db4] to-[#c9a86c] shadow-[0_10px_28px_rgba(3,9,20,0.72),0_0_22px_rgba(92,196,204,0.28)] hover:scale-[1.03] transition-transform cursor-pointer"
      >
        <div className="relative h-full w-full overflow-hidden rounded-full border border-[#142a3b] bg-[#163447]">
          <canvas
            ref={canvasRef}
            width={VIEW_SIZE}
            height={VIEW_SIZE}
            className="block h-full w-full"
          />
          {/* Subtle inner compass hairline ring */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[2px] rounded-full border border-[#d6f4f0]/40"
          />
        </div>

        {/* Cardinal Compass Letters */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[8px] left-1/2 -translate-x-1/2 text-[9px] font-black leading-none text-[#e9fbfa] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]"
        >
          N
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[6px] left-1/2 -translate-x-1/2 text-[9px] font-black leading-none text-[#d2ebe8] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]"
        >
          S
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-[7px] top-1/2 -translate-y-1/2 text-[9px] font-black leading-none text-[#d2ebe8] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]"
        >
          O
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[7px] top-1/2 -translate-y-1/2 text-[9px] font-black leading-none text-[#d2ebe8] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]"
        >
          L
        </span>
      </button>
    </div>
  );
};

function drawQuestPin(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 7, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Golden teardrop pin
  ctx.fillStyle = '#f2be49';
  ctx.strokeStyle = '#332005';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-9, -10, -10, -22, 0, -22);
  ctx.bezierCurveTo(10, -22, 9, -10, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Inner crisp '!'
  ctx.fillStyle = '#1c1204';
  ctx.font = '900 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, -12.5);
  ctx.restore();
}

function drawPlayerChevron(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  fx: number,
  fy: number
) {
  const angle = Math.atan2(fy, fx);
  ctx.save();
  ctx.translate(px, py);
  // Soft luminous cyan glow halo
  ctx.fillStyle = 'rgba(72, 219, 251, 0.28)';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(angle);
  ctx.fillStyle = '#6ce6ff';
  ctx.strokeStyle = '#072235';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.lineTo(-8, -8);
  ctx.lineTo(-3.5, 0);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
