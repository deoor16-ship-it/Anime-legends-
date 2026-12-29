import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, MapPin, Navigation, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import {
  ELDORIA_REGION_LIST,
  buildEldoriaWorld,
  getRegionNameAt,
} from '../game/world/EldoriaMap';
import {
  InteractiveMapMarker,
  MapMarkerCategory,
  buildInteractiveMapMarkers,
  isRegionDiscovered,
  mapNormToWorldPx,
  renderMedievalWorldMapCanvas,
  resolveQuestMapDestination,
  worldPxToMapNorm,
} from '../game/world/WorldMapProjection';
import { getEffectiveTrackedQuest } from '../data/progression';
import { HudSnapshot, MapDestinationPin, PlayerProgressState } from '../types/game';

interface InteractiveMapPanelProps {
  progress: PlayerProgressState;
  hud: HudSnapshot | null;
  onFastTravel: (regionId: string) => void;
  onPinDestination: (pin: MapDestinationPin | null) => void;
  onCloseModal: () => void;
}

const BASE_W = 1008;
const BASE_H = 756;

function clampMapPan(x: number, y: number, z: number): { x: number; y: number } {
  const maxX = Math.max(0, (z - 1) * BASE_W * 0.5);
  const maxY = Math.max(0, (z - 1) * BASE_H * 0.5);
  return {
    x: Math.max(-maxX, Math.min(maxX, x)),
    y: Math.max(-maxY, Math.min(maxY, y)),
  };
}

const CATEGORY_LABELS: Record<MapMarkerCategory, string> = {
  player: 'Deoor',
  village: 'Vila & Região',
  npc: 'NPC',
  merchant: 'Comércio & Forja',
  quest: 'Missão',
  enemy: 'Ameaça',
  boss: 'Chefe',
  chest: 'Baú',
  cave: 'Caverna / Dungeon',
  ruin: 'Ruínas',
};

const CATEGORY_COLORS: Record<MapMarkerCategory, string> = {
  player: '#fde047',
  village: '#38bdf8',
  npc: '#4ade80',
  merchant: '#fb923c',
  quest: '#facc15',
  enemy: '#f87171',
  boss: '#c084fc',
  chest: '#eab308',
  cave: '#a78bfa',
  ruin: '#94a3b8',
};

export const InteractiveMapPanel: React.FC<InteractiveMapPanelProps> = ({
  progress,
  hud,
  onFastTravel,
  onPinDestination,
  onCloseModal,
}) => {
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [zoom, setZoom] = useState(1.0);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; moved: boolean; lastX: number; lastY: number }>({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
  });

  const [showNpcs, setShowNpcs] = useState(true);
  const [showQuests, setShowQuests] = useState(true);
  const [showChests, setShowChests] = useState(true);
  const [showCaves, setShowCaves] = useState(true);
  const [showThreats, setShowThreats] = useState(true);
  const [selectedMarker, setSelectedMarker] = useState<InteractiveMapMarker | null>(null);

  const worldData = useMemo(() => buildEldoriaWorld(), []);

  const playerPx = useMemo(
    () => ({
      x: hud?.minimap.playerX ?? 26 * 32,
      y: hud?.minimap.playerY ?? 27 * 32,
      facingX: hud?.minimap.facingX ?? 0,
      facingY: hud?.minimap.facingY ?? 1,
    }),
    [hud]
  );

  const trackedQuest = useMemo(() => getEffectiveTrackedQuest(progress), [progress]);
  const trackedQuestDest = useMemo(
    () => (trackedQuest ? resolveQuestMapDestination(trackedQuest, worldData) : null),
    [trackedQuest, worldData]
  );

  const terrainCanvas = useMemo(
    () => renderMedievalWorldMapCanvas(worldData, progress.discoveredRegions, BASE_W, BASE_H),
    [worldData, progress.discoveredRegions]
  );

  const allMarkers = useMemo(
    () => buildInteractiveMapMarkers(worldData, progress, hud?.minimap),
    [worldData, progress, hud]
  );

  const visibleMarkers = useMemo(() => {
    return allMarkers.filter((m) => {
      if (m.category === 'player' || m.category === 'village') return true;
      if ((m.category === 'npc' || m.category === 'merchant') && !showNpcs) return false;
      if (m.category === 'quest' && !showQuests) return false;
      if (m.category === 'chest' && !showChests) return false;
      if ((m.category === 'cave' || m.category === 'ruin') && !showCaves) return false;
      if ((m.category === 'enemy' || m.category === 'boss') && !showThreats) return false;
      return true;
    });
  }, [allMarkers, showNpcs, showQuests, showChests, showCaves, showThreats]);

  useEffect(() => {
    setPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, BASE_W, BASE_H);
    ctx.fillStyle = '#070b1a';
    ctx.fillRect(0, 0, BASE_W, BASE_H);

    ctx.save();
    ctx.translate(BASE_W / 2 + pan.x, BASE_H / 2 + pan.y);
    ctx.scale(zoom, zoom);
    ctx.translate(-BASE_W / 2, -BASE_H / 2);

    ctx.drawImage(terrainCanvas, 0, 0);

    if (trackedQuestDest) {
      const qNorm = worldPxToMapNorm(trackedQuestDest.x, trackedQuestDest.y);
      const qx = qNorm.nx * BASE_W;
      const qy = qNorm.ny * BASE_H;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
      ctx.lineWidth = 2.4 / zoom;
      ctx.setLineDash([6 / zoom, 4 / zoom]);
      ctx.beginPath();
      ctx.arc(qx, qy, 24 / zoom, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const pNorm = worldPxToMapNorm(playerPx.x, playerPx.y);
    const px = pNorm.nx * BASE_W;
    const py = pNorm.ny * BASE_H;
    if (progress.pinnedMapTarget) {
      const pinNorm = worldPxToMapNorm(progress.pinnedMapTarget.x, progress.pinnedMapTarget.y);
      const dx = pinNorm.nx * BASE_W;
      const dy = pinNorm.ny * BASE_H;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2 / zoom;
      ctx.setLineDash([6 / zoom, 5 / zoom]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(dx, dy);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#fefce8';
      ctx.lineWidth = 2 / zoom;
      ctx.beginPath();
      ctx.arc(dx, dy, 8 / zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const placedLabels: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
    const sortedMarkers = [...visibleMarkers].sort((a, b) => {
      const score = (m: InteractiveMapMarker) =>
        selectedMarker?.id === m.id
          ? 5
          : m.title === 'Vila de Valdora'
            ? 4
            : m.category === 'boss'
              ? 3
              : m.category === 'village'
                ? 2
                : 1;
      return score(b) - score(a);
    });

    for (const m of sortedMarkers) {
      const mx = m.normX * BASE_W;
      const my = m.normY * BASE_H;
      const isSel = selectedMarker?.id === m.id;
      const isMajor = m.category === 'boss' || m.category === 'village' || m.category === 'cave';
      const baseR = zoom < 1.45 ? (isMajor ? 5.2 : 3.2) : isMajor ? 8.2 : 6.0;
      const r = baseR / zoom;

      ctx.save();
      ctx.translate(mx, my);
      if (isSel) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5 / zoom;
        ctx.beginPath();
        ctx.arc(0, 0, r + 4 / zoom, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = CATEGORY_COLORS[m.category];
      ctx.strokeStyle = '#091024';
      ctx.lineWidth = (zoom < 1.45 ? 1.1 : 1.6) / zoom;

      if (m.category === 'boss' || m.category === 'cave') {
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.15);
        ctx.lineTo(r * 1.15, 0);
        ctx.lineTo(0, r * 1.15);
        ctx.lineTo(-r * 1.15, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      const wantsLabel =
        isSel || m.category === 'village' || m.category === 'boss' || (zoom >= 1.35 && m.category === 'cave');
      if (wantsLabel) {
        const fontPx = Math.max(9, Math.round(11 / zoom));
        ctx.font = `bold ${fontPx}px sans-serif`;
        const labelW = ctx.measureText(m.title).width + 8 / zoom;
        const labelH = fontPx + 4 / zoom;
        const bx0 = mx - labelW * 0.5;
        const bx1 = mx + labelW * 0.5;
        const by1 = my - r - 2 / zoom;
        const by0 = by1 - labelH;
        const overlaps =
          !isSel &&
          placedLabels.some((b) => bx0 < b.x1 && bx1 > b.x0 && by0 < b.y1 && by1 > b.y0);
        if (!overlaps) {
          placedLabels.push({ x0: bx0, y0: by0, x1: bx1, y1: by1 });
          ctx.textAlign = 'center';
          ctx.fillStyle = '#091024';
          ctx.fillText(m.title, 1 / zoom, -r - 3 / zoom);
          ctx.fillStyle = '#fefce8';
          ctx.fillText(m.title, 0, -r - 4 / zoom);
        }
      }
      ctx.restore();
    }

    const ang = Math.atan2(playerPx.facingY, playerPx.facingX);
    ctx.save();
    ctx.translate(px, py);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2 / zoom;
    ctx.beginPath();
    ctx.arc(0, 0, 12 / zoom, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(ang);
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#091024';
    ctx.lineWidth = 2 / zoom;
    const s = 10 / zoom;
    ctx.beginPath();
    ctx.moveTo(s * 1.2, 0);
    ctx.lineTo(-s * 0.7, -s * 0.75);
    ctx.lineTo(-s * 0.35, 0);
    ctx.lineTo(-s * 0.7, s * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }, [terrainCanvas, zoom, pan, visibleMarkers, selectedMarker, playerPx, trackedQuestDest, progress.pinnedMapTarget]);

  const handleCanvasClick = (clientX: number, clientY: number) => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((clientX - rect.left) / rect.width) * BASE_W;
    const cy = ((clientY - rect.top) / rect.height) * BASE_H;

    const mapX = (cx - BASE_W / 2 - pan.x) / zoom + BASE_W / 2;
    const mapY = (cy - BASE_H / 2 - pan.y) / zoom + BASE_H / 2;
    const nx = Math.max(0, Math.min(1, mapX / BASE_W));
    const ny = Math.max(0, Math.min(1, mapY / BASE_H));

    let best: InteractiveMapMarker | null = null;
    let bestDist = 0.032 / Math.max(0.7, zoom * 0.8);
    for (const m of visibleMarkers) {
      const d = Math.hypot(m.normX - nx, m.normY - ny);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
    }

    if (best) {
      setSelectedMarker(best);
    } else {
      const wp = mapNormToWorldPx(nx, ny);
      const reg = getRegionNameAt(Math.floor(wp.wx / 32), Math.floor(wp.wy / 32));
      setSelectedMarker({
        id: `custom_${Math.round(wp.wx)}_${Math.round(wp.wy)}`,
        category: 'quest',
        title: `Ponto em ${reg}`,
        subtitle: `Coordenada (${Math.round(wp.wx / 32)}, ${Math.round(wp.wy / 32)})`,
        description: 'Marcador personalizado no continente de Eldoria.',
        region: reg,
        discovered: isRegionDiscovered(reg, progress.discoveredRegions),
        worldX: wp.wx,
        worldY: wp.wy,
        normX: nx,
        normY: ny,
      });
    }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#5c3720] bg-[#0a1329]/95 p-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: 'NPCs', state: showNpcs, set: setShowNpcs },
            { label: 'Missões', state: showQuests, set: setShowQuests },
            { label: 'Baús', state: showChests, set: setShowChests },
            { label: 'Cavernas/Ruínas', state: showCaves, set: setShowCaves },
            { label: 'Boss/Inimigos', state: showThreats, set: setShowThreats },
          ].map((f) => (
            <button
              key={f.label}
              type="button"
              onClick={() => f.set((v) => !v)}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                f.state
                  ? 'border-[#38bdf8] bg-[#102652] text-[#e0f2fe]'
                  : 'border-slate-700 bg-[#080f20] text-slate-400'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="map-zoom-out"
            onClick={() =>
              setZoom((z) => {
                const nz = Math.max(1.0, Number((z - 0.35).toFixed(2)));
                setPan((p) => clampMapPan(p.x, p.y, nz));
                return nz;
              })
            }
            className="h-7 w-7 rounded border border-[#d4af37]/50 bg-[#081024] text-amber-200 flex items-center justify-center cursor-pointer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono-num text-[11px] font-bold text-[#facc15] w-11 text-center">
            {zoom.toFixed(1)}x
          </span>
          <button
            type="button"
            data-testid="map-zoom-in"
            onClick={() =>
              setZoom((z) => {
                const nz = Math.min(3.5, Number((z + 0.35).toFixed(2)));
                setPan((p) => clampMapPan(p.x, p.y, nz));
                return nz;
              })
            }
            className="h-7 w-7 rounded border border-[#d4af37]/50 bg-[#081024] text-amber-200 flex items-center justify-center cursor-pointer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            data-testid="map-focus-player"
            onClick={() => {
              const pNorm = worldPxToMapNorm(playerPx.x, playerPx.y);
              const focusZoom = 2.4;
              setZoom(focusZoom);
              setPan(
                clampMapPan(
                  (0.5 - pNorm.nx) * BASE_W * focusZoom,
                  (0.5 - pNorm.ny) * BASE_H * focusZoom,
                  focusZoom
                )
              );
            }}
            className="px-2 h-7 rounded border border-amber-400/50 bg-[#1a1508] text-[10px] font-bold text-amber-200 flex items-center gap-1 cursor-pointer"
          >
            <Compass className="h-3 w-3" />
            Focar
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1.0);
              setPan({ x: 0, y: 0 });
            }}
            className="px-2 h-7 rounded border border-[#38bdf8]/50 bg-[#0b1b3d] text-[10px] font-bold text-cyan-200 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 relative rounded-xl border-2 border-[#d4af37]/65 bg-[#060a17] overflow-hidden shadow-2xl">
          <canvas
            ref={displayCanvasRef}
            data-testid="interactive-map-canvas"
            width={BASE_W}
            height={BASE_H}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              dragRef.current = { active: true, moved: false, lastX: e.clientX, lastY: e.clientY };
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return;
              const dx = e.clientX - dragRef.current.lastX;
              const dy = e.clientY - dragRef.current.lastY;
              if (Math.hypot(dx, dy) > 3) dragRef.current.moved = true;
              dragRef.current.lastX = e.clientX;
              dragRef.current.lastY = e.clientY;
              setPan((p) => clampMapPan(p.x + dx * 1.4, p.y + dy * 1.4, zoom));
            }}
            onPointerUp={(e) => {
              const wasClick = dragRef.current.active && !dragRef.current.moved;
              dragRef.current.active = false;
              if (wasClick) handleCanvasClick(e.clientX, e.clientY);
            }}
            onWheel={(e) => {
              e.preventDefault();
              setZoom((z) => {
                const nz = Math.max(1.0, Math.min(3.5, Number((z - e.deltaY * 0.0015).toFixed(2))));
                setPan((p) => clampMapPan(p.x, p.y, nz));
                return nz;
              });
            }}
            className="block w-full aspect-[4/3] cursor-grab active:cursor-grabbing touch-none"
          />

          <div className="pointer-events-none absolute bottom-2 left-2 rounded-lg border border-[#d4af37]/50 bg-[#091024]/85 px-2.5 py-1 text-[10px] text-[#fefce8]">
            Arraste para explorar · Clique em um marcador · Áreas escuras = desconhecidas ({progress.discoveredRegions.length}/{ELDORIA_REGION_LIST.length} regiões)
          </div>
        </div>

        <div className="lg:col-span-4 space-y-3">
          {selectedMarker ? (
            <div
              data-testid="map-marker-inspector"
              className="rounded-xl border-2 border-[#38bdf8]/60 bg-gradient-to-b from-[#101e42] to-[#081024] p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded"
                  style={{
                    backgroundColor: `${CATEGORY_COLORS[selectedMarker.category]}22`,
                    color: CATEGORY_COLORS[selectedMarker.category],
                  }}
                >
                  {CATEGORY_LABELS[selectedMarker.category]}
                </span>
                <span className="text-[10px] font-mono-num text-slate-400">
                  {selectedMarker.discovered ? 'Região Descoberta' : 'Inexplorada'}
                </span>
              </div>

              <div>
                <h4 className="text-sm font-bold text-[#fefce8]">{selectedMarker.title}</h4>
                <p className="text-[11px] text-amber-300 font-semibold">{selectedMarker.subtitle}</p>
                <p className="text-xs text-slate-300 mt-1">{selectedMarker.description}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="map-pin-target-btn"
                  onClick={() =>
                    onPinDestination({
                      x: selectedMarker.worldX,
                      y: selectedMarker.worldY,
                      label: selectedMarker.title,
                      region: selectedMarker.region,
                      questId: selectedMarker.questId,
                    })
                  }
                  className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#0284c7] hover:bg-[#0ea5e9] text-xs font-bold text-white flex items-center justify-center gap-1 cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Marcar Destino
                </button>
                {selectedMarker.canFastTravel &&
                  isRegionDiscovered(selectedMarker.region, progress.discoveredRegions) && (
                    <button
                      type="button"
                      onClick={() => {
                        onFastTravel(selectedMarker.region);
                        onCloseModal();
                      }}
                      className="py-1.5 px-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      Viajar
                    </button>
                  )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#5c3720] bg-[#0a1226]/90 p-3 text-xs text-slate-300 flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#facc15] shrink-0" />
              Clique em qualquer marcador ou ponto do mapa para inspecionar e marcar destino.
            </div>
          )}

          {progress.pinnedMapTarget && (
            <div className="rounded-xl border border-[#38bdf8]/50 bg-[#0a1a38]/90 px-3 py-2 flex items-center justify-between gap-2 text-xs">
              <span className="text-cyan-200 truncate">
                Destino: <strong>{progress.pinnedMapTarget.label}</strong>
              </span>
              <button
                type="button"
                onClick={() => onPinDestination(null)}
                className="text-[10px] font-bold text-rose-300 hover:text-rose-200 cursor-pointer shrink-0"
              >
                Limpar
              </button>
            </div>
          )}

          <div className="rounded-xl border border-[#5c3720] bg-[#091124]/95 p-2.5 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#d4af37]">
              Regiões & Viagem Rápida
            </div>
            <div className="space-y-1.5 max-h-[190px] overflow-y-auto rpg-scroll pr-1">
              {ELDORIA_REGION_LIST.map((reg) => {
                const unlocked = isRegionDiscovered(reg.id, progress.discoveredRegions);
                return (
                  <div
                    key={reg.id}
                    className="rounded-lg border border-slate-800 bg-[#070d1c] px-2.5 py-1.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#fefce8] truncate">{reg.id}</div>
                      <div className="text-[10px] text-slate-400 truncate">{reg.label}</div>
                    </div>
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        onFastTravel(reg.id);
                        onCloseModal();
                      }}
                      className="px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-600 disabled:opacity-30 text-[10px] font-bold text-white cursor-pointer shrink-0"
                    >
                      {unlocked ? 'Viajar' : 'Oculta'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
