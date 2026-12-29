import React, { useRef, useState } from 'react';
import {
  Camera,
  Cloud,
  CloudLightning,
  CloudRain,
  Moon,
  Pause,
  Shield,
  Snowflake,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { RARITY_COLORS } from '../data/items';
import { PORTRAITS } from '../data/quests';
import { formatTimingGradeLabel } from '../game/combat/ComboSystem';
import { TimePhase, WeatherKind } from '../game/world/AtmosphereSystem';
import { CAMERA_MODE_PRESETS } from '../game/world/CameraPerspective';
import { CameraPerspectiveMode, HudSnapshot } from '../types/game';
import { Minimap } from './Minimap';
import { SkillIconSvg } from './SkillIconSvg';
import { WeaponArtwork } from './WeaponArtwork';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  cameraMode: CameraPerspectiveMode;
  showTouchControls: boolean;
  modalOpen: boolean;
  onToggleMute: () => void;
  onCycleCameraMode: () => void;
  onPause: () => void;
  onOpenTab: (tab: 'skills' | 'inventory' | 'attributes' | 'mastery' | 'powers' | 'quests' | 'map') => void;
  onVirtualMove: (vx: number, vy: number) => void;
  onTouchAction: (
    action:
      | 'attack'
      | 'heavy'
      | 'dodge'
      | 'roll'
      | 'jump'
      | 'special'
      | 'skill_1'
      | 'skill_2'
      | 'skill_3'
      | 'stand'
      | 'stand_transform'
      | 'stand_attack'
      | 'stand_ultimate'
      | 'fruit'
      | 'fruit_special'
      | 'interact'
      | 'potion'
      | 'skip_prologue'
  ) => void;
}

const FRAME_PANEL =
  'border border-amber-300/45 bg-[#070b1d]/56 shadow-[0_8px_24px_rgba(3,5,18,0.58)] ring-1 ring-inset ring-cyan-300/20';

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  cameraMode,
  showTouchControls,
  modalOpen,
  onToggleMute,
  onCycleCameraMode,
  onPause,
  onOpenTab,
  onVirtualMove,
  onTouchAction,
}) => {
  const camPreset = CAMERA_MODE_PRESETS[cameraMode];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const enPct = Math.max(0, Math.min(100, (hud.energy / Math.max(1, hud.maxEnergy)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));

  const stickRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const activePointerId = useRef<number | null>(null);
  const standHoldTimerRef = useRef<number | null>(null);
  const standHeldTriggeredRef = useRef(false);

  const handleStandPressStart = () => {
    standHeldTriggeredRef.current = false;
    if (standHoldTimerRef.current) {
      window.clearTimeout(standHoldTimerRef.current);
    }
    standHoldTimerRef.current = window.setTimeout(() => {
      standHeldTriggeredRef.current = true;
      onTouchAction('stand_transform');
    }, 380);
  };

  const handleStandPressEnd = (fireTap: boolean) => {
    if (standHoldTimerRef.current) {
      window.clearTimeout(standHoldTimerRef.current);
      standHoldTimerRef.current = null;
    }
    if (fireTap && !standHeldTriggeredRef.current) {
      onTouchAction('stand');
    }
    standHeldTriggeredRef.current = false;
  };

  const handleStickMove = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2 - 16;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });
    onVirtualMove(dx / maxR, dy / maxR);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onVirtualMove(0, 0);
  };

  const firstIncompleteObj = hud.activeQuest?.objectives.find((o) => o.current < o.required);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-2 max-w-full">
        {/* Top-Left Cluster: Anime Fantasy Beveled Hero Plate + Time & Weather Strip */}
        <div className="flex flex-col items-start gap-1.5 shrink-0">
          <div className={`pointer-events-auto relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 shrink-0 ${FRAME_PANEL}`}>
            <span className="pointer-events-none absolute top-0 left-2 right-2 h-px bg-gradient-to-r from-transparent via-amber-300/80 to-transparent" />
            <span className="pointer-events-none absolute bottom-0 left-3 right-3 h-px bg-gradient-to-r from-transparent via-cyan-300/40 to-transparent" />
            <span className="pointer-events-none absolute top-0 left-0 h-2.5 w-2.5 rounded-tl-xl border-t-2 border-l-2 border-amber-300/75" />
            <span className="pointer-events-none absolute bottom-0 right-0 h-2.5 w-2.5 rounded-br-xl border-b-2 border-r-2 border-amber-300/75" />
            <div className="relative h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-lg border-2 border-cyan-300/85 shadow-[0_0_14px_rgba(56,189,248,0.42)] bg-[#0b1028]/75">
              <img
                src={PORTRAITS.deoor}
                alt="Deoor"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-0 right-0 rounded-tl-md bg-[#090d22]/90 border-t border-l border-amber-300/85 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-200 font-mono-num leading-none shadow-[0_0_6px_rgba(251,191,36,0.3)]">
                Lv.{hud.level}
              </span>
            </div>

            <div className="w-34 sm:w-48 space-y-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
              <div className="flex items-center justify-between text-[11px] leading-none">
                <span className="font-display font-extrabold text-white tracking-[0.14em] drop-shadow-[0_0_6px_rgba(255,255,255,0.22)]">
                  DEOOR
                </span>
                <span className="text-amber-300 font-bold font-mono-num flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_7px_#fde047]" />
                  {hud.coins} G
                </span>
              </div>

              {/* HP Glossy Crimson Gauge */}
              <div>
                <div className="flex justify-between text-[10px] text-rose-50 font-mono-num leading-none mb-0.5">
                  <span className="font-extrabold tracking-wider text-rose-300">HP</span>
                  <span className="font-semibold">
                    {hud.hp}/{hud.maxHp}
                  </span>
                </div>
                <div className="relative h-2.5 w-full overflow-hidden rounded-full border border-rose-300/45 bg-[#050714]/85 shadow-[inset_0_1px_2px_rgba(0,0,0,0.75)]">
                  <div
                    className="h-full bg-gradient-to-r from-red-700 via-rose-500 to-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.55)] transition-transform duration-150 origin-left"
                    style={{ transform: `scaleX(${hpPct / 100})` }}
                  />
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-b from-white/50 to-transparent" />
                </div>
              </div>

              {/* SP Glossy Cerulean Gauge */}
              <div>
                <div className="flex justify-between text-[10px] text-cyan-50 font-mono-num leading-none mb-0.5">
                  <span className="font-extrabold tracking-wider text-cyan-300">SP</span>
                  <span className="font-semibold">
                    {hud.energy}/{hud.maxEnergy}
                  </span>
                </div>
                <div className="relative h-2 w-full overflow-hidden rounded-full border border-cyan-300/45 bg-[#050714]/85 shadow-[inset_0_1px_2px_rgba(0,0,0,0.75)]">
                  <div
                    className="h-full bg-gradient-to-r from-blue-700 via-sky-500 to-cyan-200 shadow-[0_0_8px_rgba(56,189,248,0.5)] transition-transform duration-150 origin-left"
                    style={{ transform: `scaleX(${enPct / 100})` }}
                  />
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-b from-white/50 to-transparent" />
                </div>
              </div>

              {/* XP + Region subline */}
              <div className="flex items-center gap-2 pt-0.5">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#050714]/85 border border-amber-300/45">
                  <div className="h-full bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-200 shadow-[0_0_6px_rgba(251,191,36,0.45)]" style={{ width: `${xpPct}%` }} />
                </div>
                <span className="text-[10px] font-semibold tracking-wide text-amber-100 truncate max-w-[96px] sm:max-w-[118px]">
                  {hud.regionName}
                </span>
              </div>
            </div>
          </div>

          {/* Time of Day, Day Counter, Blood Moon & Dynamic Weather Indicator */}
          <div
            data-testid="hud-atmosphere"
            aria-label={`Dia ${hud.atmosphere.dayCount ?? 1}, Horário: ${hud.atmosphere.clock}, ${hud.atmosphere.phase}. Clima: ${hud.atmosphere.weather}${hud.atmosphere.isBloodMoon ? '. Lua Vermelha ativa' : ''}`}
            className={`pointer-events-auto flex items-center gap-2 rounded-lg border px-2.5 py-1 text-[11px] text-slate-100 shadow-md ring-1 ring-inset drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
              hud.atmosphere.isBloodMoon
                ? 'border-red-400/80 bg-[#2a0610]/80 ring-red-400/35'
                : 'border-cyan-300/35 bg-[#070b1d]/56 ring-amber-300/15'
            }`}
          >
            <span className="font-mono-num font-bold text-cyan-200">
              Dia {hud.atmosphere.dayCount ?? 1}
            </span>
            <span className="text-cyan-300/50">·</span>
            <span className="flex items-center gap-1 font-mono-num font-bold text-amber-200">
              {renderPhaseIcon(hud.atmosphere.phase)}
              <span>{hud.atmosphere.clock}</span>
            </span>
            <span className="text-cyan-300/50">·</span>
            <span className="font-semibold text-slate-100">{hud.atmosphere.phase}</span>
            <span className="text-cyan-300/50">·</span>
            <span className="flex items-center gap-1 text-cyan-200">
              {renderWeatherIcon(hud.atmosphere.weather)}
              <span className="font-medium">{hud.atmosphere.weather}</span>
            </span>
            {hud.atmosphere.isBloodMoon && (
              <>
                <span className="text-red-400/70">·</span>
                <span
                  data-testid="hud-blood-moon-badge"
                  className="animate-pulse font-black tracking-wider text-red-300"
                >
                  LUA VERMELHA
                </span>
              </>
            )}
          </div>
        </div>

        {/* Top-Center: Boss HP Bar */}
        {hud.bossState && (
          <div className="pointer-events-auto hidden md:flex flex-col items-center px-4 py-2 rounded-xl border border-purple-300/55 bg-[#0c071d]/65 shadow-[0_8px_22px_rgba(88,28,135,0.4)] min-w-[270px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
            <div className="flex w-full items-center justify-between gap-4 text-xs font-bold text-purple-100 mb-1">
              <span>{hud.bossState.name}</span>
              <span className="font-mono-num text-[11px] text-amber-300">
                Fase {hud.bossState.phase} · {hud.bossState.hp}/{hud.bossState.maxHp}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#070512]/75 border border-purple-400/50">
              <div
                className="h-full bg-gradient-to-r from-fuchsia-600 via-purple-500 to-amber-400 transition-all duration-150"
                style={{ width: `${Math.max(0, (hud.bossState.hp / hud.bossState.maxHp) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Top-Right Cluster: Ornate RPG Navigation + Quest Card + Illustrated Minimap */}
        <div className="flex flex-col items-end gap-2 min-w-0">
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
            <button
              type="button"
              data-testid="hud-btn-skills"
              onClick={() => onOpenTab('skills')}
              title="Árvore de Habilidades [U]"
              aria-label="Abrir Habilidades"
              className="flex h-8 sm:h-9 items-center gap-1.5 rounded-lg border border-cyan-300/60 bg-[#080d22]/65 hover:bg-[#13214c]/85 px-2 sm:px-2.5 text-xs font-bold text-cyan-100 hover:border-amber-300 transition-colors cursor-pointer whitespace-nowrap shadow-[0_4px_12px_rgba(4,6,18,0.5)]"
            >
              <RpgSkillsSvg />
              <span className="hidden md:inline">Skills</span>
            </button>
            <button
              type="button"
              data-testid="hud-btn-inventory"
              onClick={() => onOpenTab('inventory')}
              title="Inventário e Equipamentos [I]"
              aria-label="Abrir Inventário"
              className="flex h-8 sm:h-9 items-center gap-1.5 rounded-lg border border-amber-300/45 bg-[#080d22]/58 hover:bg-[#131c42]/76 px-2 sm:px-2.5 text-xs font-bold text-amber-100 hover:border-amber-300 transition-colors cursor-pointer whitespace-nowrap shadow-[0_4px_12px_rgba(4,6,18,0.5)]"
            >
              <RpgBagSvg />
              <span className="hidden md:inline">Inventário</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenTab('attributes')}
              title="Atributos e Classes [C]"
              aria-label="Abrir Atributos"
              className="hidden sm:flex h-9 items-center gap-1.5 rounded-lg border border-cyan-300/40 bg-[#080d22]/58 hover:bg-[#131c42]/76 px-2.5 text-xs font-bold text-rose-100 hover:border-rose-300 transition-colors cursor-pointer whitespace-nowrap shadow-[0_4px_12px_rgba(4,6,18,0.5)]"
            >
              <RpgStatusSvg />
              <span className="hidden md:inline">Status</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenTab('powers')}
              title="Stands e Frutas [V]"
              aria-label="Abrir Stands e Frutas"
              className="hidden sm:flex h-9 items-center gap-1.5 rounded-lg border border-purple-300/45 bg-[#080d22]/58 hover:bg-[#131c42]/76 px-2.5 text-xs font-bold text-purple-100 hover:border-purple-300 transition-colors cursor-pointer whitespace-nowrap shadow-[0_4px_12px_rgba(4,6,18,0.5)]"
            >
              <RpgPowersSvg />
              <span className="hidden lg:inline">Poderes</span>
            </button>
            <button
              type="button"
              data-testid="hud-btn-map"
              onClick={() => onOpenTab('map')}
              title="Mapa de Eldoria [M]"
              aria-label="Abrir Mapa"
              className="hidden sm:flex h-9 items-center gap-1.5 rounded-lg border border-cyan-300/45 bg-[#080d22]/58 hover:bg-[#131c42]/76 px-2.5 text-xs font-bold text-cyan-100 hover:border-cyan-300 transition-colors cursor-pointer whitespace-nowrap shadow-[0_4px_12px_rgba(4,6,18,0.5)]"
            >
              <RpgMapSvg />
              <span className="hidden lg:inline">Mapa</span>
            </button>
            <button
              type="button"
              onClick={onCycleCameraMode}
              title={
                cameraMode === 'first_person'
                  ? `Câmera: ${camPreset.label} [N] (Mova o mouse livremente para olhar; olhe para baixo para ver os pés)`
                  : `Câmera: ${camPreset.label} [N] (Use o scroll para zoom)`
              }
              aria-label={`Alternar Câmera (${camPreset.label})`}
              data-testid="hud-camera-toggle"
              className="flex h-8 sm:h-9 items-center gap-1 rounded-lg border border-cyan-300/45 bg-[#080d22]/58 hover:bg-[#131c42]/76 px-2 text-[11px] font-bold text-cyan-100 hover:border-cyan-300 transition-colors cursor-pointer whitespace-nowrap shadow-[0_4px_12px_rgba(4,6,18,0.5)]"
            >
              <Camera className="h-3.5 w-3.5 text-cyan-300" />
              <span className="hidden sm:inline">{camPreset.shortLabel}</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Ativar Áudio' : 'Silenciar Áudio'}
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-cyan-300/40 bg-[#080d22]/58 hover:bg-[#131c42]/76 text-slate-100 hover:border-cyan-300 cursor-pointer shadow"
            >
              {muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-cyan-200" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Pausar Jogo"
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-amber-300/45 bg-[#080d22]/58 hover:bg-[#131c42]/76 text-slate-100 hover:border-amber-300 cursor-pointer shadow"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>

          {/* Active Quest Card (clean gap above Minimap) */}
          {hud.activeQuest && !modalOpen && (
            <button
              type="button"
              data-testid="hud-quest-card"
              onClick={() => onOpenTab('quests')}
              className="pointer-events-auto max-w-[162px] sm:max-w-[238px] rounded-xl border border-amber-300/45 bg-[#070b1d]/56 hover:bg-[#0d1433]/72 px-2.5 py-2 sm:px-3 sm:py-2 text-left shadow-[0_8px_20px_rgba(4,6,20,0.55)] ring-1 ring-inset ring-cyan-300/15 hover:border-amber-300 transition-colors cursor-pointer drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
            >
              <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold text-amber-300 truncate">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[#0c0f24] text-[10px] font-extrabold">
                  !
                </span>
                <span className="truncate">{hud.activeQuest.title}</span>
              </div>
              <p className="mt-1 text-[10px] sm:text-[11px] text-slate-100 leading-snug line-clamp-2">
                {firstIncompleteObj
                  ? `${firstIncompleteObj.description} (${firstIncompleteObj.current}/${firstIncompleteObj.required})`
                  : 'Retorne ao NPC para concluir a missão'}
              </p>
              {hud.inDungeon && (
                <p className="mt-1 text-[10px] font-semibold text-orange-300 font-mono-num">
                  Dungeon Sala {hud.dungeonRoom}/{hud.dungeonTotalRooms}
                </p>
              )}
            </button>
          )}

          {hud.pinnedMapTarget && !modalOpen && (
            <button
              type="button"
              data-testid="hud-pinned-target"
              onClick={() => onOpenTab('map')}
              className="pointer-events-auto max-w-[162px] sm:max-w-[238px] rounded-lg border border-cyan-300/60 bg-[#07142b]/75 px-2.5 py-1 text-[10px] font-semibold text-cyan-200 flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="truncate">Destino: {hud.pinnedMapTarget.label}</span>
              <span className="font-mono-num text-amber-300 shrink-0">
                {Math.round(
                  Math.hypot(
                    hud.pinnedMapTarget.x - hud.minimap.playerX,
                    hud.pinnedMapTarget.y - hud.minimap.playerY
                  ) / 32
                )}
                m
              </span>
            </button>
          )}

          {/* Illustrated RPG Minimap */}
          {!modalOpen && <Minimap hud={hud} onOpenFullMap={() => onOpenTab('map')} />}
        </div>
      </div>

      {/* Top-Center Floating Event / Prologue Tutorial / Stand Transformation Status / Interaction Banner */}
      {!modalOpen && (
        <div className="pointer-events-none fixed top-[74px] sm:top-[64px] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 w-[min(92vw,470px)]">
          {hud.standTransformed && (
            <div
              data-testid="hud-stand-transformed-badge"
              className="flex items-center gap-2.5 rounded-xl border border-fuchsia-400/85 bg-[#200a3c]/90 px-3.5 py-1 text-xs font-extrabold text-fuchsia-100 shadow-[0_0_20px_rgba(217,70,239,0.55)]"
            >
              <span className="h-2 w-2 rounded-full bg-fuchsia-300 animate-ping" />
              <span>FORMA STAND: {hud.standName?.toUpperCase() ?? 'DESPERTO'}</span>
              <span className="font-mono-num text-amber-300">
                {(hud.standTransformRemainingSec ?? 0).toFixed(1)}s
              </span>
            </div>
          )}
          {hud.prologue?.active && (
            <div
              data-testid="hud-prologue-tutorial"
              className="pointer-events-auto w-full rounded-xl border border-amber-300/70 bg-[#080c22]/86 px-3 py-2 text-[11px] text-slate-100 shadow-[0_10px_26px_rgba(3,5,18,0.8)] ring-1 ring-inset ring-purple-400/35"
            >
              <div className="flex items-center justify-between gap-3 border-b border-amber-300/30 pb-1 mb-1">
                <span className="font-display font-bold text-amber-300 tracking-wide text-[11px]">
                  PRÓLOGO · TREINAMENTO CONTRA O BOSS
                </span>
                <button
                  type="button"
                  data-testid="btn-skip-prologue"
                  onClick={() => onTouchAction('skip_prologue')}
                  className="rounded border border-cyan-300/60 bg-sky-950/75 px-2 py-0.5 text-[10px] font-bold text-cyan-200 hover:bg-sky-800/80 cursor-pointer shrink-0"
                >
                  Pular Prólogo
                </button>
              </div>
              <p className="text-[10px] text-slate-300 leading-snug mb-1.5">
                Treine seus comandos contra <strong className="text-fuchsia-300">{hud.prologue.bossName}</strong>.
                Os golpes dele são lentos — após cair em combate, você acordará na vila principal!
              </p>
              <div className="grid grid-cols-2 gap-1 text-[10px]">
                {[
                  { key: 'attack', label: '[J / Clique] Atacar', done: hud.prologue.learnedSteps.attack },
                  { key: 'heavy', label: '[X] Ataque Forte', done: hud.prologue.learnedSteps.heavy },
                  { key: 'roll', label: '[K] Rolar / [Espaço] Desvio', done: hud.prologue.learnedSteps.roll || hud.prologue.learnedSteps.dodge },
                  { key: 'jump', label: '[Z] Saltar', done: hud.prologue.learnedSteps.jump },
                  { key: 'special', label: '[1] Especial da Arma', done: hud.prologue.learnedSteps.special },
                  { key: 'stand', label: '[Q] Stand · Segurar: Virar Stand', done: hud.prologue.learnedSteps.stand },
                ].map((st) => (
                  <div
                    key={st.key}
                    className={`rounded border px-1.5 py-0.5 flex items-center gap-1 ${
                      st.done
                        ? 'border-emerald-400/70 bg-emerald-950/55 text-emerald-200'
                        : 'border-slate-600/70 bg-[#0d1430]/75 text-slate-200'
                    }`}
                  >
                    <span className="font-mono-num font-bold shrink-0">{st.done ? '✓' : '•'}</span>
                    <span>{st.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {hud.notificationBanner && (
            <div className="rounded-lg border border-amber-300/60 bg-[#070b1d]/72 px-4 py-1 text-xs sm:text-sm font-bold text-amber-200 shadow-[0_8px_22px_rgba(0,0,0,0.6)] text-center max-w-[90vw] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
              {hud.notificationBanner}
            </div>
          )}
          {hud.interactPrompt && (
            <button
              type="button"
              onClick={() => onTouchAction('interact')}
              className="pointer-events-auto rounded-lg border border-cyan-300/75 bg-[#08152b]/78 px-4 py-1.5 text-xs sm:text-sm font-bold text-cyan-100 shadow-[0_8px_20px_rgba(14,165,233,0.3)] cursor-pointer hover:bg-sky-900/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
            >
              {hud.interactPrompt}
            </button>
          )}
        </div>
      )}

      {/* First-Person Precision Crosshair */}
      {!modalOpen && cameraMode === 'first_person' && (
        <div
          data-testid="hud-fp-reticle"
          className="pointer-events-none fixed inset-0 flex items-center justify-center"
        >
          <div className="relative h-6 w-6 flex items-center justify-center">
            <span
              className="h-1.5 w-1.5 rounded-full shadow-[0_0_8px_rgba(255,255,255,0.95)]"
              style={{ backgroundColor: hud.equippedWeapon.specialPrimaryColor ?? '#38bdf8' }}
            />
            <span className="absolute left-0 top-1/2 -translate-y-1/2 h-[1.5px] w-1.5 bg-white/80" />
            <span className="absolute right-0 top-1/2 -translate-y-1/2 h-[1.5px] w-1.5 bg-white/80" />
            <span className="absolute top-0 left-1/2 -translate-x-1/2 w-[1.5px] h-1.5 bg-white/80" />
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[1.5px] h-1.5 bg-white/80" />
          </div>
        </div>
      )}

      {/* Bottom Area: Translucent Combo Rhythm Bar + Desktop Skill Bar OR Mobile Touch Controls */}
      {!modalOpen && (
        <div className="flex flex-col gap-2 w-full">
          {hud.combo?.active && (
            <div
              data-testid="hud-combo"
              className="pointer-events-none mx-auto flex flex-col gap-1 rounded-xl border border-amber-300/45 bg-[#070b1d]/65 px-3 py-1.5 shadow-[0_6px_18px_rgba(3,5,18,0.62)] ring-1 ring-inset ring-cyan-300/20 min-w-[238px] max-w-[320px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
            >
              <div className="flex items-center justify-between gap-2 text-[10px] leading-none">
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3].map((pip) => {
                      const activePip = pip <= (hud.combo?.step ?? 0);
                      return (
                        <span
                          key={pip}
                          className={`h-2 w-2 rounded-full border ${
                            activePip
                              ? pip === 3
                                ? 'bg-amber-300 border-amber-100 shadow-[0_0_6px_#fde047]'
                                : 'bg-cyan-300 border-cyan-100 shadow-[0_0_6px_#38bdf8]'
                              : 'bg-[#050814]/80 border-slate-500/60'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <span className="font-bold text-slate-100 truncate max-w-[140px]">
                    {hud.combo.justFinished ? hud.combo.finisherName : formatTimingGradeLabel(hud.combo.lastTimingGrade)}
                  </span>
                </div>
                <span
                  className={`font-mono-num font-extrabold ${
                    hud.combo.lastTimingGrade === 'perfect' || hud.combo.justFinished
                      ? 'text-amber-300'
                      : 'text-cyan-200'
                  }`}
                >
                  ×{hud.combo.lastMultiplier.toFixed(2)}
                </span>
              </div>

              {hud.combo.windowOpen ? (
                <div className="relative h-2 w-full overflow-hidden rounded-full border border-cyan-300/35 bg-[#050714]/85">
                  <div
                    className="absolute inset-y-0 rounded-full bg-amber-400/55 border-x border-amber-200/80"
                    style={{
                      left: `${hud.combo.sweetSpotStart * 100}%`,
                      width: `${Math.max(4, (hud.combo.sweetSpotEnd - hud.combo.sweetSpotStart) * 100)}%`,
                    }}
                  />
                  <div
                    className={`absolute top-0 bottom-0 w-1.5 -translate-x-1/2 rounded-full ${
                      hud.combo.inSweetSpot
                        ? 'bg-amber-200 shadow-[0_0_8px_#fde047]'
                        : 'bg-cyan-200 shadow-[0_0_6px_#38bdf8]'
                    }`}
                    style={{ left: `${hud.combo.windowProgress * 100}%` }}
                  />
                </div>
              ) : (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-amber-300/30">
                  <div className="h-full w-full bg-gradient-to-r from-cyan-400 via-amber-300 to-rose-400" />
                </div>
              )}
            </div>
          )}
          <div className="flex items-end justify-between gap-1 sm:gap-2 w-full">
          {showTouchControls ? (
            <>
              {/* Left: Circular 360 Virtual Analog Stick */}
              <div
                ref={stickRef}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  activePointerId.current = e.pointerId;
                  handleStickMove(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (activePointerId.current === e.pointerId) {
                    handleStickMove(e.clientX, e.clientY);
                  }
                }}
                onPointerUp={resetStick}
                onPointerCancel={resetStick}
                className="pointer-events-auto shrink-0 relative h-20 w-20 sm:h-24 sm:w-24 rounded-full border-2 border-cyan-400/75 bg-[#0c0f24]/70 shadow-[0_0_16px_rgba(56,189,248,0.28)] flex items-center justify-center touch-none"
                aria-label="Analógico virtual 360 graus"
              >
                <div
                  className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-gradient-to-b from-cyan-400 to-blue-600 border-2 border-white shadow-[0_0_12px_rgba(56,189,248,0.7)] pointer-events-none"
                  style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
                />
              </div>

              {/* Center: Compact Stand / Atq. Stand / Ult. Stand / Fruit / Fruit Special / Elixir */}
              <div className="pointer-events-auto flex flex-col items-center gap-1 pb-0.5 min-w-0">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-testid="touch-stand-btn"
                    onPointerDown={handleStandPressStart}
                    onPointerUp={() => handleStandPressEnd(true)}
                    onPointerCancel={() => handleStandPressEnd(false)}
                    onPointerLeave={() => handleStandPressEnd(false)}
                    title="Toque: Invocar Stand · Segurar: Transformar-se no Stand"
                    className={`h-6.5 sm:h-7 px-1.5 rounded-md border text-[8.5px] sm:text-[9px] font-bold whitespace-nowrap ${
                      hud.standTransformed
                        ? 'border-amber-300 bg-fuchsia-900/95 text-amber-200 shadow-[0_0_10px_rgba(217,70,239,0.7)]'
                        : hud.standName
                        ? 'border-fuchsia-400/85 bg-[#1b1035]/95 text-fuchsia-200'
                        : 'border-slate-600/70 bg-[#0c0f24]/80 text-slate-400'
                    }`}
                  >
                    {hud.standTransformed ? 'Forma S.' : 'Stand'}
                  </button>
                  <button
                    type="button"
                    data-testid="touch-stand-attack"
                    onClick={() => onTouchAction('stand_attack')}
                    className={`h-6.5 sm:h-7 px-1.5 rounded-md border text-[8.5px] sm:text-[9px] font-bold whitespace-nowrap ${
                      hud.standName
                        ? 'border-violet-400/85 bg-[#221044]/95 text-violet-100'
                        : 'border-slate-600/70 bg-[#0c0f24]/80 text-slate-400'
                    }`}
                  >
                    Atq.S
                  </button>
                  <button
                    type="button"
                    data-testid="touch-stand-ultimate"
                    onClick={() => onTouchAction('stand_ultimate')}
                    className={`h-6.5 sm:h-7 px-1.5 rounded-md border text-[8.5px] sm:text-[9px] font-bold whitespace-nowrap ${
                      hud.standName
                        ? 'border-amber-300/85 bg-[#2a124d]/95 text-amber-200'
                        : 'border-slate-600/70 bg-[#0c0f24]/80 text-slate-400'
                    }`}
                  >
                    Ult.
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-testid="touch-fruit-skill"
                    onClick={() => onTouchAction('fruit')}
                    className={`h-6.5 sm:h-7 px-1.5 rounded-md border text-[8.5px] sm:text-[9px] font-bold whitespace-nowrap ${
                      hud.fruitName
                        ? 'border-orange-400/85 bg-[#2d1308]/95 text-orange-200'
                        : 'border-slate-600/70 bg-[#0c0f24]/80 text-slate-400'
                    }`}
                  >
                    Fruta
                  </button>
                  <button
                    type="button"
                    data-testid="touch-fruit-special"
                    onClick={() => onTouchAction('fruit_special')}
                    className={`h-6.5 sm:h-7 px-1.5 rounded-md border text-[8.5px] sm:text-[9px] font-bold whitespace-nowrap ${
                      hud.fruitName
                        ? 'border-amber-400/90 bg-[#3a1608]/95 text-amber-200'
                        : 'border-slate-600/70 bg-[#0c0f24]/80 text-slate-400'
                    }`}
                  >
                    Esp.F
                  </button>
                  <button
                    type="button"
                    onClick={() => onTouchAction('potion')}
                    className="h-6.5 sm:h-7 px-1.5 rounded-md border border-emerald-400/75 bg-[#0c0f24]/90 text-[8.5px] sm:text-[9px] font-bold text-emerald-200 whitespace-nowrap"
                  >
                    Elix({hud.potionsCount})
                  </button>
                  {(hud.activeSkills ?? []).slice(0, 3).map((skSlot, idx) => (
                    <button
                      key={skSlot.skillId}
                      type="button"
                      onClick={() => onTouchAction(idx === 0 ? 'skill_1' : idx === 1 ? 'skill_2' : 'skill_3')}
                      style={{ borderColor: skSlot.primaryColor }}
                      className="h-6.5 sm:h-7 px-1.5 rounded-md border bg-[#0e1c3f]/95 text-[8.5px] sm:text-[9px] font-bold text-cyan-100 whitespace-nowrap"
                    >
                      H{idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              {/* Right: Luminous Circular RPG Touch Action Orbs (Salto right beside Atacar) */}
              <div className="pointer-events-auto shrink-0 grid grid-cols-3 items-end gap-1 sm:gap-1.5">
                <button
                  type="button"
                  onPointerDown={() => onTouchAction('roll')}
                  className="h-9 w-9 sm:h-10 sm:w-10 rounded-full border-2 border-cyan-300/80 bg-gradient-to-b from-[#172554] to-[#090d26] text-[8.5px] sm:text-[9px] font-bold text-cyan-100 shadow-[0_0_12px_rgba(56,189,248,0.35)] active:scale-95"
                >
                  Rolar
                </button>
                <button
                  type="button"
                  onPointerDown={() => onTouchAction('special')}
                  style={{
                    borderColor: hud.equippedWeapon.specialPrimaryColor ?? '#c084fc',
                    boxShadow: `0 0 12px ${hud.equippedWeapon.specialPrimaryColor ?? '#a855f7'}80`,
                  }}
                  className="h-9 w-9 sm:h-10 sm:w-10 rounded-full border-2 bg-gradient-to-b from-[#3b1d7a] to-[#170b38] text-[8.5px] sm:text-[9px] font-bold text-white active:scale-95"
                >
                  Esp.
                </button>
                <button
                  type="button"
                  onPointerDown={() => onTouchAction('interact')}
                  className="h-9 w-9 sm:h-10 sm:w-10 rounded-full border-2 border-amber-300/85 bg-gradient-to-b from-[#1e293b] to-[#0c1124] text-[8.5px] sm:text-[9px] font-bold text-amber-200 shadow-[0_0_10px_rgba(250,204,21,0.3)] active:scale-95"
                >
                  Usar
                </button>
                <div />
                <button
                  type="button"
                  onPointerDown={() => onTouchAction('jump')}
                  className="h-10 w-10 sm:h-11 sm:w-11 rounded-full border-2 border-emerald-300/85 bg-gradient-to-b from-[#065f46] to-[#022c22] text-[8.5px] sm:text-[9px] font-bold text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.45)] active:scale-95"
                >
                  Salto
                </button>
                <button
                  type="button"
                  onPointerDown={() => onTouchAction('attack')}
                  className="h-11 w-11 sm:h-12 sm:w-12 rounded-full border-2 border-cyan-200 bg-gradient-to-b from-blue-500 via-indigo-600 to-violet-700 text-[9px] sm:text-[10px] font-extrabold text-white shadow-[0_0_18px_rgba(56,189,248,0.65)] active:scale-95"
                >
                  Atacar
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="hidden lg:flex items-center gap-2 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => onOpenTab('mastery')}
                  className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-slate-100 hover:border-cyan-300 cursor-pointer ${FRAME_PANEL}`}
                >
                  <WeaponArtwork
                    weaponId={hud.equippedWeapon.id}
                    category={hud.equippedWeapon.category}
                    className="h-7 w-7 shrink-0"
                  />
                  <div className="text-left leading-tight">
                    <div className="font-bold text-white whitespace-nowrap">{hud.equippedWeapon.name}</div>
                    <div className="flex items-center gap-1.5 text-[10px] font-mono-num whitespace-nowrap">
                      <span style={{ color: RARITY_COLORS[hud.equippedWeapon.rarity].text }} className="font-bold">
                        {hud.equippedWeapon.rarity}
                      </span>
                      <span className="text-cyan-300/60">·</span>
                      <span className="text-cyan-300">
                        {hud.equippedWeapon.category} · M.{hud.weaponMasteryLevel}
                      </span>
                    </div>
                  </div>
                </button>
              </div>

              <div className={`pointer-events-auto mx-auto flex items-center gap-1 rounded-xl p-1.5 ${FRAME_PANEL}`}>
                <SkillSlot
                  keyLabel="J"
                  label="Ataque"
                  icon={<SkillSvg kind="attack" />}
                  cooldownPct={0}
                  accent="border-cyan-400/80"
                  onClick={() => onTouchAction('attack')}
                />
                <SkillSlot
                  keyLabel="Z"
                  label="Salto"
                  icon={<SkillSvg kind="jump" />}
                  cooldownPct={0}
                  accent="border-emerald-400/75"
                  onClick={() => onTouchAction('jump')}
                />
                <SkillSlot
                  keyLabel="X"
                  label="Forte"
                  icon={<SkillSvg kind="heavy" />}
                  cooldownPct={0}
                  accent="border-rose-400/80"
                  onClick={() => onTouchAction('heavy')}
                />
                <SkillSlot
                  keyLabel="K"
                  label="Rolar"
                  icon={<SkillSvg kind="roll" />}
                  cooldownPct={hud.dodgeCooldownPct}
                  accent="border-sky-400/75"
                  onClick={() => onTouchAction('roll')}
                />
                <SkillSlot
                  keyLabel="1"
                  label="Especial"
                  icon={
                    <SkillSvg
                      kind="special"
                      primaryColor={hud.equippedWeapon.specialPrimaryColor}
                      secondaryColor={hud.equippedWeapon.specialSecondaryColor}
                    />
                  }
                  cooldownPct={hud.specialCooldownPct}
                  accent="border-amber-300/85"
                  borderColor={hud.equippedWeapon.specialPrimaryColor}
                  testId="skill-weapon-special"
                  onClick={() => onTouchAction('special')}
                />
                <SkillSlot
                  keyLabel="Q"
                  label={hud.standTransformed ? 'Forma S.' : hud.standName ? 'Stand (Seg:Virar)' : 'Stand (Bloq.)'}
                  icon={<SkillSvg kind="stand" active={Boolean(hud.standName)} />}
                  cooldownPct={hud.standCooldownPct}
                  accent={hud.standTransformed ? 'border-amber-300' : hud.standName ? 'border-fuchsia-400/85' : 'border-slate-700'}
                  testId="skill-stand-summon"
                  onPointerDown={handleStandPressStart}
                  onPointerUp={() => handleStandPressEnd(true)}
                  onPointerLeave={() => handleStandPressEnd(false)}
                />
                <SkillSlot
                  keyLabel="R"
                  label="Atq. Stand"
                  icon={<SkillSvg kind="stand_atk" active={Boolean(hud.standName)} />}
                  cooldownPct={hud.standAttackCooldownPct}
                  accent={hud.standName ? 'border-purple-400/85' : 'border-slate-700'}
                  testId="skill-stand-attack"
                  onClick={() => onTouchAction('stand_attack')}
                />
                <SkillSlot
                  keyLabel="T"
                  label="Ult. Stand"
                  icon={<SkillSvg kind="stand_ult" active={Boolean(hud.standName)} />}
                  cooldownPct={hud.standUltimateCooldownPct ?? 0}
                  accent={hud.standName ? 'border-amber-300/85' : 'border-slate-700'}
                  testId="skill-stand-ultimate"
                  onClick={() => onTouchAction('stand_ultimate')}
                />
                <SkillSlot
                  keyLabel="E"
                  label={hud.fruitName ? 'Fruta' : 'Fruta (Bloq.)'}
                  icon={<SkillSvg kind="fruit" active={Boolean(hud.fruitName)} />}
                  cooldownPct={hud.fruitCooldownPct}
                  accent={hud.fruitName ? 'border-orange-400/85' : 'border-slate-700'}
                  testId="skill-fruit"
                  onClick={() => onTouchAction('fruit')}
                />
                <SkillSlot
                  keyLabel="2"
                  label={hud.fruitName ? 'Esp. Fruta' : 'Esp.F (Bloq.)'}
                  icon={<SkillSvg kind="fruit" active={Boolean(hud.fruitName)} />}
                  cooldownPct={hud.fruitSpecialCooldownPct ?? 0}
                  accent={hud.fruitName ? 'border-amber-400/90' : 'border-slate-700'}
                  testId="skill-fruit-special"
                  onClick={() => onTouchAction('fruit_special')}
                />
                <SkillSlot
                  keyLabel="H"
                  label={`Elixir (${hud.potionsCount})`}
                  icon={<SkillSvg kind="potion" />}
                  cooldownPct={0}
                  accent="border-emerald-400/80"
                  onClick={() => onTouchAction('potion')}
                />
                {(hud.activeSkills ?? []).slice(0, 3).map((skSlot, idx) => (
                  <SkillSlot
                    key={skSlot.skillId}
                    keyLabel={skSlot.keyLabel}
                    label={skSlot.name.split(' ')[0]}
                    icon={
                      <SkillIconSvg
                        kind={skSlot.icon}
                        primaryColor={skSlot.primaryColor}
                        secondaryColor={skSlot.secondaryColor}
                        className="h-5 w-5"
                      />
                    }
                    cooldownPct={skSlot.cooldownPct}
                    accent="border-cyan-300/85"
                    borderColor={skSlot.primaryColor}
                    testId={`hud-class-skill-${idx}`}
                    onClick={() =>
                      onTouchAction(idx === 0 ? 'skill_1' : idx === 1 ? 'skill_2' : 'skill_3')
                    }
                  />
                ))}
              </div>

              <div className="hidden lg:block w-24" />
            </>
          )}
          </div>
        </div>
      )}
    </div>
  );
};

interface SkillSlotProps {
  keyLabel: string;
  label: string;
  icon: React.ReactNode;
  cooldownPct: number;
  accent: string;
  borderColor?: string;
  testId?: string;
  onClick?: () => void;
  onPointerDown?: () => void;
  onPointerUp?: () => void;
  onPointerLeave?: () => void;
}

const SkillSlot: React.FC<SkillSlotProps> = ({
  keyLabel,
  label,
  icon,
  cooldownPct,
  accent,
  borderColor,
  testId,
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
}) => (
  <button
    type="button"
    data-testid={testId}
    onClick={onClick}
    onPointerDown={onPointerDown}
    onPointerUp={onPointerUp}
    onPointerLeave={onPointerLeave}
    style={
      borderColor
        ? {
            borderColor,
            boxShadow: `inset 0 0 10px ${borderColor}40, 0 0 8px ${borderColor}35`,
          }
        : undefined
    }
    className={`relative flex flex-col items-center justify-center h-[52px] min-w-[52px] px-1.5 rounded-lg border ${accent} bg-[#090e26]/62 hover:bg-[#172152]/76 transition-colors cursor-pointer overflow-hidden shadow-inner drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]`}
  >
    {cooldownPct > 0 && (
      <div
        className="absolute inset-x-0 bottom-0 bg-[#040611]/75 pointer-events-none"
        style={{ height: `${Math.round(cooldownPct * 100)}%` }}
      />
    )}
    <span className="absolute top-0.5 left-1 z-10 text-[9px] font-extrabold text-amber-300 font-mono-num leading-none">
      [{keyLabel}]
    </span>
    <div className="relative z-10 mt-1.5 flex items-center justify-center">{icon}</div>
    <span className="relative z-10 mt-0.5 text-[9px] font-semibold text-slate-100 whitespace-nowrap leading-none">
      {label}
    </span>
  </button>
);

function renderPhaseIcon(phase: TimePhase) {
  if (phase === 'Amanhecer') return <Sunrise className="h-3.5 w-3.5 text-amber-300 shrink-0" />;
  if (phase === 'Dia') return <Sun className="h-3.5 w-3.5 text-yellow-300 shrink-0" />;
  if (phase === 'Entardecer') return <Sunset className="h-3.5 w-3.5 text-orange-400 shrink-0" />;
  return <Moon className="h-3.5 w-3.5 text-indigo-300 shrink-0" />;
}

function renderWeatherIcon(weather: WeatherKind) {
  if (weather === 'Chuva') return <CloudRain className="h-3.5 w-3.5 text-sky-300 shrink-0" />;
  if (weather === 'Tempestade') return <CloudLightning className="h-3.5 w-3.5 text-cyan-300 shrink-0" />;
  if (weather === 'Neve') return <Snowflake className="h-3.5 w-3.5 text-sky-100 shrink-0" />;
  if (weather === 'Nublado') return <Cloud className="h-3.5 w-3.5 text-slate-300 shrink-0" />;
  if (weather === 'Brisa Mística') return <Wind className="h-3.5 w-3.5 text-purple-300 shrink-0" />;
  return <Sun className="h-3.5 w-3.5 text-amber-200 shrink-0" />;
}

/* Custom RPG SVG Iconography matching anime fantasy aesthetic */
function RpgBagSvg() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M8 7h8l1.5 3.5c1.5 1.8 2 4.5 1 7.2-.8 2-2.7 3.3-6.5 3.3s-5.7-1.3-6.5-3.3c-1-2.7-.5-5.4 1-7.2L8 7z" fill="#d97706" stroke="#fef08a" strokeWidth="1.4" />
      <path d="M9 4l3 2 3-2" fill="none" stroke="#fde047" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="9.5" y="12" width="5" height="3" rx="1" fill="#fef08a" />
    </svg>
  );
}

function RpgStatusSvg() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <circle cx="12" cy="8" r="4" fill="#fb7185" stroke="#ffe4e6" strokeWidth="1.4" />
      <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" fill="#be123c" stroke="#ffe4e6" strokeWidth="1.4" />
    </svg>
  );
}

function RpgPowersSvg() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M12 2l2.6 6.8L21 12l-6.4 3.2L12 22l-2.6-6.8L3 12l6.4-3.2z" fill="#c084fc" stroke="#f5d0fe" strokeWidth="1.3" />
    </svg>
  );
}

function RpgSkillsSvg() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#0ea5e9" fillOpacity="0.28" stroke="#7dd3fc" strokeWidth="1.4" />
      <path d="M12 4v16M6 10l6-6 6 6" stroke="#fde047" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function RpgMapSvg() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M9 4v14M15 6v14" stroke="#0c4a6e" strokeWidth="1.3" />
    </svg>
  );
}

function SkillSvg({
  kind,
  active = true,
  primaryColor,
  secondaryColor,
}: {
  kind: 'attack' | 'heavy' | 'roll' | 'jump' | 'special' | 'stand' | 'stand_atk' | 'stand_ult' | 'fruit' | 'potion';
  active?: boolean;
  primaryColor?: string;
  secondaryColor?: string;
}) {
  const dim = active ? 'opacity-100' : 'opacity-45';
  switch (kind) {
    case 'attack':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path d="M4 20l13-13 3-3-3 3M4 20l3-1-2-2z" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <path d="M20 20L7 7 4 4" stroke="#c084fc" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'heavy':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path d="M5 17c4-8 10-12 15-12-2 6-6 11-12 14z" fill="#fb7185" stroke="#fff1f2" strokeWidth="1.3" />
        </svg>
      );
    case 'roll':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path d="M4 13c3-5 10-7 14-3 2 2 1 6-3 7" stroke="#7dd3fc" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <circle cx="15" cy="9" r="2.5" fill="#e0f2fe" />
        </svg>
      );
    case 'jump':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path d="M12 4l6 7h-4v8h-4v-8H6z" fill="#4ade80" stroke="#dcfce7" strokeWidth="1.2" />
        </svg>
      );
    case 'special':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path
            d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"
            fill={primaryColor ?? '#facc15'}
            stroke={secondaryColor ?? '#fef9c3'}
            strokeWidth="1.4"
          />
        </svg>
      );
    case 'stand':
      return (
        <svg viewBox="0 0 24 24" className={`h-5 w-5 ${dim}`} aria-hidden="true">
          <circle cx="12" cy="6" r="3" fill="#e879f9" />
          <path d="M7 20l2-9h6l2 9M5 12l4-2M19 12l-4-2" stroke="#c084fc" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'stand_atk':
      return (
        <svg viewBox="0 0 24 24" className={`h-5 w-5 ${dim}`} aria-hidden="true">
          <path d="M4 14l9-9 7 4-9 10z" fill="#a855f7" stroke="#f5d0fe" strokeWidth="1.3" />
        </svg>
      );
    case 'stand_ult':
      return (
        <svg viewBox="0 0 24 24" className={`h-5 w-5 ${dim}`} aria-hidden="true">
          <path d="M12 2v20M5 6l14 12M19 6L5 18" stroke="#facc15" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="12" cy="12" r="4" fill="#c084fc" stroke="#ffffff" strokeWidth="1.2" />
        </svg>
      );
    case 'fruit':
      return (
        <svg viewBox="0 0 24 24" className={`h-5 w-5 ${dim}`} aria-hidden="true">
          <circle cx="12" cy="13" r="6" fill="#fb923c" stroke="#fed7aa" strokeWidth="1.4" />
          <path d="M12 7c0-2 2-3 4-3" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'potion':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <rect x="10" y="3" width="4" height="3" rx="0.8" fill="#fde047" />
          <path d="M9 6h6l4 7c1 3-1 7-7 7s-8-4-7-7z" fill="#ef4444" stroke="#fecaca" strokeWidth="1.3" />
        </svg>
      );
  }
}
