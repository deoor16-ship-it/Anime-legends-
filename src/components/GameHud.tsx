import React, { useRef, useState } from 'react';
import {
  Apple,
  BookOpen,
  Briefcase,
  Camera,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Cloud,
  CloudLightning,
  CloudRain,
  Compass,
  FlaskConical,
  GripHorizontal,
  Maximize,
  Moon,
  RotateCcw,
  Settings,
  Shield,
  Snowflake,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Sword,
  User,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { formatKeyCodeLabel, resolveKeybinds } from '../data/controlsConfig';
import { RARITY_COLORS } from '../data/items';
import { PORTRAITS } from '../data/quests';
import { formatTimingGradeLabel } from '../game/combat/ComboSystem';
import { TimePhase, WeatherKind } from '../game/world/AtmosphereSystem';
import { CAMERA_MODE_PRESETS } from '../game/world/CameraPerspective';
import { CameraPerspectiveMode, HudSnapshot, KeybindMap } from '../types/game';
import { Minimap } from './Minimap';
import { SkillIconSvg } from './SkillIconSvg';
import { WeaponArtwork } from './WeaponArtwork';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  cameraMode: CameraPerspectiveMode;
  showTouchControls: boolean;
  modalOpen: boolean;
  keybinds?: KeybindMap;
  bottomCollapsed?: boolean;
  onToggleBottomCollapsed?: (collapsed: boolean) => void;
  onToggleMute: () => void;
  onCycleCameraMode: () => void;
  onPause: () => void;
  onOpenSettings?: () => void;
  onOpenTab: (tab: 'skills' | 'inventory' | 'attributes' | 'mastery' | 'powers' | 'quests' | 'map') => void;
  onVirtualMove: (vx: number, vy: number) => void;
  onTouchAction: (
    action:
      | 'attack'
      | 'heavy'
      | 'dodge'
      | 'roll'
      | 'block'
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

function toggleFullscreen(): void {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  else void document.documentElement.requestFullscreen().catch(() => {});
}

const SLATE_PANEL =
  'border border-[#8fb6d8]/38 bg-[#0f1b2b]/74 backdrop-blur-md shadow-[0_8px_24px_rgba(3,7,18,0.52)]';

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  cameraMode,
  showTouchControls,
  modalOpen,
  keybinds: keybindsProp,
  bottomCollapsed = false,
  onToggleBottomCollapsed,
  onToggleMute,
  onCycleCameraMode,
  onPause,
  onOpenSettings,
  onOpenTab,
  onVirtualMove,
  onTouchAction,
}) => {
  const camPreset = CAMERA_MODE_PRESETS[cameraMode];
  const kb = resolveKeybinds({ keybinds: keybindsProp });
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const enPct = Math.max(0, Math.min(100, (hud.energy / Math.max(1, hud.maxEnergy)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));

  const stickRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const activePointerId = useRef<number | null>(null);
  const standHoldTimerRef = useRef<number | null>(null);
  const standHeldTriggeredRef = useRef(false);

  // Draggable / collapsible desktop bottom shortcut dock state
  const [localCollapsed, setLocalCollapsed] = useState(bottomCollapsed);
  const isCollapsed = onToggleBottomCollapsed ? bottomCollapsed : localCollapsed;
  const setCollapsed = (next: boolean) => {
    setLocalCollapsed(next);
    onToggleBottomCollapsed?.(next);
  };
  const dragStartYRef = useRef<number | null>(null);
  const dragMovedRef = useRef(false);
  const pointerHandledClickRef = useRef(false);
  const [dragOffsetY, setDragOffsetY] = useState(0);

  const handleDockHandleDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer id
    }
    dragStartYRef.current = e.clientY;
    dragMovedRef.current = false;
    pointerHandledClickRef.current = false;
    setDragOffsetY(0);
  };

  const handleDockHandleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartYRef.current === null) return;
    const dy = e.clientY - dragStartYRef.current;
    if (Math.abs(dy) > 6) dragMovedRef.current = true;
    const clamped = isCollapsed ? Math.max(-90, Math.min(12, dy)) : Math.max(-14, Math.min(96, dy));
    setDragOffsetY(clamped);
  };

  const handleDockHandleUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartYRef.current === null) return;
    const dy = e.clientY - dragStartYRef.current;
    dragStartYRef.current = null;
    setDragOffsetY(0);
    pointerHandledClickRef.current = true;
    if (!dragMovedRef.current) {
      setCollapsed(!isCollapsed);
    } else if (!isCollapsed && dy > 26) {
      setCollapsed(true);
    } else if (isCollapsed && dy < -26) {
      setCollapsed(false);
    }
  };

  const handleDockHandleClick = () => {
    if (pointerHandledClickRef.current) {
      pointerHandledClickRef.current = false;
      return;
    }
    setCollapsed(!isCollapsed);
  };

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
    <div className="game-hud pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-2 max-w-full">
        {/* Top-Left: Diamond-Framed Hero Status Card matching reference */}
        <div className="pointer-events-auto relative flex items-center shrink-0 pl-4 sm:pl-6">
          {/* Frosted slate bar tucked behind diamond portrait */}
          <div className={`relative rounded-xl pl-12 sm:pl-14 pr-3.5 py-2.5 sm:py-3 w-[224px] sm:w-[278px] ${SLATE_PANEL}`}>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-8 right-3 h-px bg-gradient-to-r from-[#87d6f5]/60 via-[#d8ecfa]/30 to-transparent"
            />
            <div className="flex items-baseline justify-between gap-2 leading-none">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-sm sm:text-[15px] font-bold tracking-[0.08em] text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
                  DEOOR
                </span>
                <span className="text-[11px] font-semibold text-[#c5d7e8] font-mono-num">
                  · Lv. {hud.level}
                </span>
              </div>
            </div>

            {/* HP Crimson Bar with inline right readout */}
            <div className="mt-2 flex items-center gap-2">
              <span className="w-4 text-[10px] font-black tracking-wide text-[#ff9aaa]">HP</span>
              <div className="relative h-3 flex-1 overflow-hidden rounded-full border border-[#fca5a5]/35 bg-[#09121e]/88 shadow-[inset_0_1px_3px_rgba(0,0,0,0.75)]">
                <div
                  className="h-full bg-gradient-to-r from-[#a81c3a] via-[#dc2e52] to-[#f4647a] shadow-[0_0_10px_rgba(244,63,94,0.48)] transition-transform duration-150 origin-left"
                  style={{ transform: `scaleX(${hpPct / 100})` }}
                />
                <span className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-white/32" />
                <span className="pointer-events-none absolute inset-y-0 right-1.5 flex items-center font-mono-num text-[9px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>
            </div>

            {/* SP Cerulean Bar with inline right readout */}
            <div className="mt-1.5 flex items-center gap-2">
              <span className="w-4 text-[10px] font-black tracking-wide text-[#7ce0ff]">SP</span>
              <div className="relative h-3 flex-1 overflow-hidden rounded-full border border-[#7dd3fc]/35 bg-[#09121e]/88 shadow-[inset_0_1px_3px_rgba(0,0,0,0.75)]">
                <div
                  className="h-full bg-gradient-to-r from-[#0c69b5] via-[#1b9be0] to-[#6de2fa] shadow-[0_0_10px_rgba(56,189,248,0.45)] transition-transform duration-150 origin-left"
                  style={{ transform: `scaleX(${enPct / 100})` }}
                />
                <span className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-white/32" />
                <span className="pointer-events-none absolute inset-y-0 right-1.5 flex items-center font-mono-num text-[9px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  {hud.energy}/{hud.maxEnergy}
                </span>
              </div>
            </div>

            {/* Gold + subtle XP line */}
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono-num text-[11px] font-bold text-[#ffd678]">
                <span className="inline-block h-2.5 w-2.5 rounded-full border border-[#fff2c2] bg-gradient-to-b from-[#ffe28a] to-[#d99326] shadow-[0_0_8px_rgba(251,191,36,0.55)]" />
                {hud.coins.toLocaleString('pt-BR')} G
              </span>
              <div className="h-1 w-16 overflow-hidden rounded-full bg-[#09121e]/90 border border-[#f5cb78]/30">
                <div
                  className="h-full bg-gradient-to-r from-[#c98b24] to-[#ffe49e]"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Rotated Diamond Hero Portrait overlapping left edge */}
          <div className="absolute left-0 top-1/2 -translate-y-1/2 h-[66px] w-[66px] sm:h-[78px] sm:w-[78px] flex items-center justify-center">
            <div className="relative h-[50px] w-[50px] sm:h-[60px] sm:w-[60px] rotate-45 overflow-hidden rounded-[6px] border-2 border-[#a8e2f8] bg-[#0b1626] shadow-[0_0_20px_rgba(72,202,245,0.52),inset_0_0_8px_rgba(255,255,255,0.28)]">
              <img
                src={PORTRAITS.deoor}
                alt="Deoor"
                referrerPolicy="no-referrer"
                className="h-[142%] w-[142%] max-w-none -rotate-45 -translate-x-[15%] -translate-y-[15%] object-cover"
              />
            </div>
            {/* Decorative radiant diamond sparkle ticks */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-0.5 left-1/2 -translate-x-1/2 h-2 w-2 rotate-45 border border-[#e3f8ff] bg-[#7ce4ff] shadow-[0_0_8px_#67e8f9]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-0.5 left-1/2 -translate-x-1/2 h-2 w-2 rotate-45 border border-[#e3f8ff] bg-[#7ce4ff] shadow-[0_0_8px_#67e8f9]"
            />
          </div>
        </div>

        {/* Top-Center: Sleek World Clock, Weather & Region Pill (+ Boss HP Bar when active) */}
        <div className="hidden md:flex flex-col items-center gap-2">
          <div
            data-testid="hud-atmosphere"
            aria-label={`Dia ${hud.atmosphere.dayCount ?? 1}, Horário: ${hud.atmosphere.clock}, ${hud.atmosphere.phase}. Clima: ${hud.atmosphere.weather}${hud.atmosphere.isBloodMoon ? '. Lua Vermelha ativa' : ''}`}
            className={`pointer-events-auto flex items-center gap-2.5 rounded-xl px-4 py-1.5 text-xs text-[#edf4fb] ${
              hud.atmosphere.isBloodMoon
                ? 'border border-red-400/80 bg-[#2a0610]/82 backdrop-blur-md shadow-[0_8px_22px_rgba(127,29,29,0.45)]'
                : SLATE_PANEL
            }`}
          >
            <span className="font-mono-num font-semibold text-[#e6f0fa]">
              Dia {hud.atmosphere.dayCount ?? 1}
            </span>
            <span className="text-[#88a8c4]/60">·</span>
            <span className="flex items-center gap-1.5 font-mono-num font-bold text-[#ffd77a]">
              {renderPhaseIcon(hud.atmosphere.phase)}
              <span>{hud.atmosphere.clock}</span>
            </span>
            <span className="text-[#88a8c4]/60">·</span>
            <span className="flex items-center gap-1.5 text-[#d7e9fa]">
              {renderWeatherIcon(hud.atmosphere.weather)}
              <span className="font-medium">{hud.atmosphere.weather}</span>
            </span>
            <span className="text-[#88a8c4]/60">·</span>
            <span className="font-semibold text-white">{hud.regionName}</span>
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

          {hud.bossState && (
            <div className="pointer-events-auto flex flex-col items-center px-4 py-2 rounded-xl border border-purple-300/55 bg-[#0c071d]/75 backdrop-blur-md shadow-[0_8px_22px_rgba(88,28,135,0.4)] min-w-[280px]">
              <div className="flex w-full items-center justify-between gap-4 text-xs font-bold text-purple-100 mb-1">
                <span>{hud.bossState.name}</span>
                <span className="font-mono-num text-[11px] text-amber-300">
                  Fase {hud.bossState.phase} · {hud.bossState.hp}/{hud.bossState.maxHp}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#070512]/80 border border-purple-400/50">
                <div
                  className="h-full bg-gradient-to-r from-fuchsia-600 via-purple-500 to-amber-400 transition-all duration-150"
                  style={{ width: `${Math.max(0, (hud.bossState.hp / hud.bossState.maxHp) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Clean Reference Icon Strip + Quest Card */}
        <div className="flex flex-col items-end gap-2.5 min-w-0">
          <div className="pointer-events-auto flex items-start gap-2.5 sm:gap-3.5 rounded-xl px-2.5 py-1.5 bg-[#0d1726]/42 backdrop-blur-[2px]">
            <TopIconButton
              testId="hud-btn-skills"
              label="Skills"
              keyHint={formatKeyCodeLabel(kb.skillsMenu)}
              icon={<BookOpen className="h-5 w-5 text-[#eef6fc]" />}
              onClick={() => onOpenTab('skills')}
            />
            <TopIconButton
              testId="hud-btn-inventory"
              label="Inventário"
              keyHint={formatKeyCodeLabel(kb.inventoryMenu)}
              icon={<Briefcase className="h-5 w-5 text-[#eef6fc]" />}
              onClick={() => onOpenTab('inventory')}
            />
            <TopIconButton
              label="Status"
              keyHint={formatKeyCodeLabel(kb.statusMenu)}
              icon={<User className="h-5 w-5 text-[#eef6fc]" />}
              onClick={() => onOpenTab('attributes')}
            />
            <TopIconButton
              label="Poderes"
              keyHint={formatKeyCodeLabel(kb.powersMenu)}
              icon={<Sparkles className="h-5 w-5 text-[#eef6fc]" />}
              className="hidden sm:flex"
              onClick={() => onOpenTab('powers')}
            />
            <TopIconButton
              testId="hud-btn-map"
              label="Mapa"
              keyHint={formatKeyCodeLabel(kb.mapMenu)}
              icon={<Compass className="h-5 w-5 text-[#eef6fc]" />}
              className="hidden sm:flex"
              onClick={() => onOpenTab('map')}
            />
            <TopIconButton
              testId="hud-camera-toggle"
              label={camPreset.shortLabel}
              keyHint={formatKeyCodeLabel(kb.cameraToggle)}
              icon={<Camera className="h-5 w-5 text-[#a7e0fa]" />}
              onClick={onCycleCameraMode}
            />
            <TopIconButton
              label={muted ? 'Mudo' : 'Som'}
              icon={
                muted ? (
                  <VolumeX className="h-5 w-5 text-[#9eb4c8]" />
                ) : (
                  <Volume2 className="h-5 w-5 text-[#eef6fc]" />
                )
              }
              className="hidden lg:flex"
              onClick={onToggleMute}
            />
            {showTouchControls && document.fullscreenEnabled && (
              <TopIconButton
                testId="hud-fullscreen"
                label="Tela"
                icon={<Maximize className="h-5 w-5 text-[#eef6fc]" />}
                onClick={toggleFullscreen}
              />
            )}
            <TopIconButton
              label="Config"
              keyHint="Esc"
              icon={<Settings className="h-5 w-5 text-[#eef6fc]" />}
              onClick={() => (onOpenSettings ? onOpenSettings() : onPause())}
            />
          </div>

          {/* Right Quest Card with Gold Left Edge & Checkbox */}
          {hud.activeQuest && !modalOpen && (
            <button
              type="button"
              data-testid="hud-quest-card"
              onClick={() => onOpenTab('quests')}
              className={`pointer-events-auto relative w-[196px] sm:w-[248px] rounded-xl px-3 py-2.5 text-left transition-colors hover:border-[#f0be73]/80 cursor-pointer border-l-[3px] border-l-[#ebb85c] ${SLATE_PANEL}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#f0b954] text-[#140e04] text-[10px] font-black">
                    !
                  </span>
                  <span className="truncate text-xs font-bold text-[#ffd685]">
                    {hud.activeQuest.order}. {hud.activeQuest.title}
                  </span>
                </div>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#cbdbe8]" />
              </div>

              <div className="mt-1.5 flex items-start gap-2 text-[11px] leading-snug text-[#ebf3fa]">
                <span className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded-[3px] border border-[#b4cbe0]/70 bg-[#0b1523]/70" />
                <span className="line-clamp-2">
                  {firstIncompleteObj
                    ? `${firstIncompleteObj.description} (${firstIncompleteObj.current}/${firstIncompleteObj.required})`
                    : 'Retorne ao NPC para concluir a missão'}
                </span>
              </div>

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
              className="pointer-events-auto max-w-[196px] sm:max-w-[248px] rounded-lg border border-cyan-300/60 bg-[#0c1f35]/80 backdrop-blur-md px-2.5 py-1 text-[10px] font-semibold text-cyan-200 flex items-center justify-between gap-2 cursor-pointer"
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
        </div>
      </div>

      {/* Top-Center Floating Event / Prologue Tutorial / Stand Transformation Status / Interaction Banner */}
      {!modalOpen && (
        <div className="hud-center pointer-events-none fixed top-[74px] sm:top-[64px] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 w-[min(92vw,470px)]">
          {hud.standTransformed && (
            <div
              data-testid="hud-stand-transformed-badge"
              className="flex items-center gap-2.5 rounded-xl border border-fuchsia-400/85 bg-[#200a3c]/90 backdrop-blur-md px-3.5 py-1 text-xs font-extrabold text-fuchsia-100 shadow-[0_0_20px_rgba(217,70,239,0.55)]"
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
              className="pointer-events-auto w-full rounded-xl border border-amber-300/70 bg-[#080c22]/86 backdrop-blur-md px-3 py-2 text-[11px] text-slate-100 shadow-[0_10px_26px_rgba(3,5,18,0.8)]"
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
              <p className={`text-[10px] text-slate-300 leading-snug ${showTouchControls ? '' : 'mb-1.5'}`}>
                Treine seus comandos contra <strong className="text-fuchsia-300">{hud.prologue.bossName}</strong>.
              </p>
              {/* no celular os botões já estão na tela: a lista de teclas só ocuparia espaço */}
              {!showTouchControls && <div className="grid grid-cols-2 gap-1 text-[10px]">
                {[
                  { key: 'attack', label: `[${formatKeyCodeLabel(kb.attack)}] Atacar`, done: hud.prologue.learnedSteps.attack },
                  { key: 'heavy', label: `[${formatKeyCodeLabel(kb.heavy)}] Ataque Forte`, done: hud.prologue.learnedSteps.heavy },
                  { key: 'roll', label: `[${formatKeyCodeLabel(kb.roll)}] Rolar`, done: hud.prologue.learnedSteps.roll || hud.prologue.learnedSteps.dodge },
                  { key: 'jump', label: `[${formatKeyCodeLabel(kb.jump)}] Saltar`, done: hud.prologue.learnedSteps.jump },
                  { key: 'special', label: `[${formatKeyCodeLabel(kb.special)}] Especial`, done: hud.prologue.learnedSteps.special },
                  { key: 'stand', label: `[${formatKeyCodeLabel(kb.stand)}] Stand (Seg: Virar)`, done: hud.prologue.learnedSteps.stand },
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
              </div>}
            </div>
          )}
          {hud.notificationBanner && (
            <div className="rounded-lg border border-amber-300/60 bg-[#0c1626]/82 backdrop-blur-md px-4 py-1 text-xs sm:text-sm font-bold text-amber-200 shadow-[0_8px_22px_rgba(0,0,0,0.6)] text-center max-w-[90vw]">
              {hud.notificationBanner}
            </div>
          )}
          {hud.interactPrompt && (
            <button
              type="button"
              onClick={() => onTouchAction('interact')}
              className="pointer-events-auto rounded-lg border border-cyan-300/75 bg-[#0c1e36]/84 backdrop-blur-md px-4 py-1.5 text-xs sm:text-sm font-bold text-cyan-100 shadow-[0_8px_20px_rgba(14,165,233,0.3)] cursor-pointer hover:bg-sky-900/80"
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

      {/* Bottom Area: Combo Meter + Draggable/Collapsible Dock OR Mobile Touch + Circular Minimap */}
      {!modalOpen && (
        <div className="flex flex-col gap-2 w-full">
          {hud.combo?.active && (
            <div
              data-testid="hud-combo"
              className={`pointer-events-none mx-auto flex flex-col gap-1 rounded-xl px-3 py-1.5 min-w-[238px] max-w-[320px] ${SLATE_PANEL}`}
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

          <div className="relative flex items-end justify-between gap-2 w-full">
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

                {/* Center: Compact Stand / Fruit / Elixir */}
                <div className="pointer-events-auto flex flex-col items-center gap-1 pb-0.5 min-w-0">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      data-testid="touch-stand-btn"
                      onPointerDown={handleStandPressStart}
                      onPointerUp={() => handleStandPressEnd(true)}
                      onPointerCancel={() => handleStandPressEnd(false)}
                      onPointerLeave={() => handleStandPressEnd(false)}
                      className={`h-7 px-2 rounded-md border text-[9px] font-bold whitespace-nowrap ${
                        hud.standTransformed
                          ? 'border-amber-300 bg-fuchsia-900/95 text-amber-200'
                          : hud.standName
                            ? 'border-cyan-300/85 bg-[#11273d]/95 text-cyan-100'
                            : 'border-slate-600/70 bg-[#0c0f24]/80 text-slate-400'
                      }`}
                    >
                      {hud.standTransformed ? 'Forma S.' : 'Stand'}
                    </button>
                    <button
                      type="button"
                      data-testid="touch-stand-attack"
                      onClick={() => onTouchAction('stand_attack')}
                      className="h-7 px-2 rounded-md border border-violet-400/75 bg-[#221044]/95 text-[9px] font-bold text-violet-100"
                    >
                      Atq.S
                    </button>
                    <button
                      type="button"
                      data-testid="touch-stand-ultimate"
                      onClick={() => onTouchAction('stand_ultimate')}
                      className="h-7 px-2 rounded-md border border-amber-300/85 bg-[#2a124d]/95 text-[9px] font-bold text-amber-200"
                    >
                      Ult.
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      data-testid="touch-fruit-skill"
                      onClick={() => onTouchAction('fruit')}
                      className="h-7 px-2 rounded-md border border-orange-400/80 bg-[#2d1308]/95 text-[9px] font-bold text-orange-200"
                    >
                      Fruta
                    </button>
                    <button
                      type="button"
                      data-testid="touch-fruit-special"
                      onClick={() => onTouchAction('fruit_special')}
                      className="h-7 px-2 rounded-md border border-amber-400/85 bg-[#3a1608]/95 text-[9px] font-bold text-amber-200"
                    >
                      Esp.F
                    </button>
                    <button
                      type="button"
                      onClick={() => onTouchAction('potion')}
                      className="h-7 px-2 rounded-md border border-emerald-400/75 bg-[#0c0f24]/90 text-[9px] font-bold text-emerald-200"
                    >
                      Elix({hud.potionsCount})
                    </button>
                  </div>
                </div>

                {/* Right: Circular Touch Orbs */}
                <div className="pointer-events-auto shrink-0 grid grid-cols-3 items-end gap-1.5">
                  <button
                    type="button"
                    data-testid="btn-block"
                    onPointerDown={() => onTouchAction('block')}
                    className="col-start-1 row-start-2 h-9 w-9 rounded-full border-2 border-amber-300/80 bg-[#3a2a12]/90 text-[8px] font-bold text-amber-100"
                  >
                    Defender
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => onTouchAction('roll')}
                    className="h-9 w-9 rounded-full border-2 border-cyan-300/80 bg-[#172554]/90 text-[9px] font-bold text-cyan-100"
                  >
                    Rolar
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => onTouchAction('special')}
                    className="h-9 w-9 rounded-full border-2 border-amber-300/80 bg-[#3b1d7a]/90 text-[9px] font-bold text-white"
                  >
                    Esp.
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => onTouchAction('interact')}
                    className="h-9 w-9 rounded-full border-2 border-amber-300/85 bg-[#1e293b]/90 text-[9px] font-bold text-amber-200"
                  >
                    Usar
                  </button>
                  <div />
                  <button
                    type="button"
                    onPointerDown={() => onTouchAction('jump')}
                    className="h-10 w-10 rounded-full border-2 border-emerald-300/85 bg-[#065f46]/90 text-[9px] font-bold text-emerald-100"
                  >
                    Salto
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => onTouchAction('attack')}
                    className="h-12 w-12 rounded-full border-2 border-cyan-200 bg-gradient-to-b from-blue-500 to-violet-700 text-[10px] font-extrabold text-white"
                  >
                    Atacar
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Left Spacer / Equipped Weapon Micro Badge */}
                <div className="hidden xl:flex items-end pointer-events-auto pb-1">
                  <button
                    type="button"
                    onClick={() => onOpenTab('mastery')}
                    className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[11px] text-slate-100 hover:border-[#f0be73] transition-colors cursor-pointer ${SLATE_PANEL}`}
                  >
                    <WeaponArtwork
                      weaponId={hud.equippedWeapon.id}
                      category={hud.equippedWeapon.category}
                      className="h-6 w-6 shrink-0"
                    />
                    <div className="text-left leading-tight">
                      <div className="font-semibold text-white whitespace-nowrap max-w-[128px] truncate">
                        {hud.equippedWeapon.name}
                      </div>
                      <div className="flex items-center gap-1 text-[9px] font-mono-num">
                        <span style={{ color: RARITY_COLORS[hud.equippedWeapon.rarity].text }} className="font-bold">
                          {hud.equippedWeapon.rarity}
                        </span>
                        <span className="text-slate-400">· M.{hud.weaponMasteryLevel}</span>
                      </div>
                    </div>
                  </button>
                </div>

                {/* Bottom-Center: Draggable & Collapsible Action Dock matching reference */}
                <div
                  data-testid="hud-bottom-dock"
                  className="pointer-events-auto mx-auto flex flex-col items-center transition-transform duration-300 ease-out"
                  style={{
                    transform: isCollapsed
                      ? `translateY(calc(100% - 26px + ${dragOffsetY}px))`
                      : `translateY(${dragOffsetY}px)`,
                  }}
                >
                  {/* Draggable Grip Handle Tab */}
                  <button
                    type="button"
                    data-testid="hud-dock-handle"
                    aria-label={isCollapsed ? 'Subir barra de atalhos' : 'Abaixar barra de atalhos'}
                    aria-expanded={!isCollapsed}
                    title="Arraste para cima/baixo ou clique para ocultar os atalhos"
                    onPointerDown={handleDockHandleDown}
                    onPointerMove={handleDockHandleMove}
                    onPointerUp={handleDockHandleUp}
                    onPointerCancel={handleDockHandleUp}
                    onClick={handleDockHandleClick}
                    className="group mb-[-1px] flex items-center gap-1 rounded-t-lg border border-b-0 border-[#8fb6d8]/45 bg-[#101c2d]/88 px-3.5 py-0.5 text-[#b8cee2] backdrop-blur-md hover:border-[#f0be73] hover:text-white cursor-ns-resize touch-none select-none shadow-[0_-4px_12px_rgba(3,7,18,0.45)]"
                  >
                    {isCollapsed ? (
                      <ChevronUp className="h-3.5 w-3.5 text-[#7ce0ff]" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-[#c8d8e8] group-hover:text-[#ffd685]" />
                    )}
                    <GripHorizontal className="h-3.5 w-3.5 opacity-75" />
                    {isCollapsed && (
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#d6f4ff]">
                        Atalhos
                      </span>
                    )}
                  </button>

                  {/* Rounded Frosted Dock Strip */}
                  <div className={`flex items-center gap-1 sm:gap-1.5 rounded-2xl px-2 py-1.5 ${SLATE_PANEL}`}>
                    <DockSlot
                      keyLabel={formatKeyCodeLabel(kb.jump)}
                      label="Salto"
                      icon={<ChevronUp className="h-5 w-5 text-[#edf6fc]" />}
                      onClick={() => onTouchAction('jump')}
                    />
                    <DockSlot
                      keyLabel="G"
                      label="Defender"
                      icon={<Shield className="h-4.5 w-4.5 text-[#edf6fc]" />}
                      onClick={() => onTouchAction('block')}
                    />
                    <DockSlot
                      keyLabel={formatKeyCodeLabel(kb.roll)}
                      label="Rolar"
                      icon={<RotateCcw className="h-4.5 w-4.5 text-[#edf6fc]" />}
                      cooldownPct={hud.dodgeCooldownPct}
                      onClick={() => onTouchAction('roll')}
                    />
                    <DockSlot
                      keyLabel={formatKeyCodeLabel(kb.attack)}
                      label="Ataque"
                      icon={<Sword className="h-5 w-5 text-[#eef6fc]" />}
                      onClick={() => onTouchAction('attack')}
                    />
                    <DockSlot
                      keyLabel={formatKeyCodeLabel(kb.heavy)}
                      label="Forte"
                      icon={<Shield className="h-5 w-5 text-[#eef6fc]" />}
                      onClick={() => onTouchAction('heavy')}
                    />

                    {/* Signature glowing cyan Stand Slot matching reference */}
                    <DockSlot
                      testId="skill-stand-summon"
                      keyLabel={formatKeyCodeLabel(kb.stand)}
                      label={hud.standTransformed ? 'Forma S.' : 'Stand'}
                      icon={<User className="h-5 w-5 text-[#d9f8ff]" />}
                      cooldownPct={hud.standCooldownPct}
                      highlight="cyan"
                      dim={!hud.standName}
                      onPointerDown={handleStandPressStart}
                      onPointerUp={() => handleStandPressEnd(true)}
                      onPointerLeave={() => handleStandPressEnd(false)}
                    />

                    {/* Signature glowing gold Ult. Stand Slot matching reference */}
                    <DockSlot
                      testId="skill-stand-ultimate"
                      keyLabel={formatKeyCodeLabel(kb.standUltimate)}
                      label="Ult. Stand"
                      icon={<Sparkles className="h-5 w-5 text-[#fff2c2]" />}
                      cooldownPct={hud.standUltimateCooldownPct ?? 0}
                      highlight="gold"
                      dim={!hud.standName}
                      onClick={() => onTouchAction('stand_ultimate')}
                    />

                    <DockSlot
                      testId="skill-weapon-special"
                      keyLabel={formatKeyCodeLabel(kb.special)}
                      label="Especial"
                      icon={<Sparkles className="h-4.5 w-4.5 text-[#e8f2fc]" />}
                      cooldownPct={hud.specialCooldownPct}
                      onClick={() => onTouchAction('special')}
                    />
                    <DockSlot
                      testId="skill-fruit"
                      keyLabel={formatKeyCodeLabel(kb.fruit)}
                      label="Fruta"
                      icon={<Apple className="h-4.5 w-4.5 text-[#e8f2fc]" />}
                      cooldownPct={hud.fruitCooldownPct}
                      dim={!hud.fruitName}
                      onClick={() => onTouchAction('fruit')}
                    />
                    <DockSlot
                      testId="skill-stand-attack"
                      keyLabel={formatKeyCodeLabel(kb.standAttack)}
                      label="Atq. S."
                      icon={<Sword className="h-4.5 w-4.5 text-[#dcd6fe]" />}
                      cooldownPct={hud.standAttackCooldownPct}
                      dim={!hud.standName}
                      onClick={() => onTouchAction('stand_attack')}
                    />
                    <DockSlot
                      keyLabel={formatKeyCodeLabel(kb.potion)}
                      label={`Poção`}
                      badge={hud.potionsCount > 0 ? String(hud.potionsCount) : undefined}
                      icon={<FlaskConical className="h-4.5 w-4.5 text-[#e8f2fc]" />}
                      onClick={() => onTouchAction('potion')}
                    />
                    {(hud.activeSkills ?? []).slice(0, 2).map((skSlot, idx) => (
                      <DockSlot
                        key={skSlot.skillId}
                        testId={`hud-class-skill-${idx}`}
                        keyLabel={formatKeyCodeLabel(idx === 0 ? kb.skill1 : kb.skill2)}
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
                        onClick={() => onTouchAction(idx === 0 ? 'skill_1' : 'skill_2')}
                      />
                    ))}
                  </div>
                </div>

                {/* Bottom-Right: Circular Illustrated Compass Minimap */}
                <div className="shrink-0">
                  <Minimap hud={hud} onOpenFullMap={() => onOpenTab('map')} />
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface TopIconButtonProps {
  label: string;
  keyHint?: string;
  icon: React.ReactNode;
  testId?: string;
  className?: string;
  onClick: () => void;
}

const TopIconButton: React.FC<TopIconButtonProps> = ({
  label,
  keyHint,
  icon,
  testId,
  className = 'flex',
  onClick,
}) => (
  <button
    type="button"
    data-testid={testId}
    onClick={onClick}
    aria-label={label}
    title={keyHint ? `${label} [${keyHint}]` : label}
    className={`group flex-col items-center gap-0.5 text-center transition-transform hover:scale-105 cursor-pointer ${className}`}
  >
    <span className="flex h-7 w-7 items-center justify-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.88)] group-hover:text-[#ffd685]">
      {icon}
    </span>
    <span className="text-[10px] font-semibold leading-none text-[#f2f7fc] drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] whitespace-nowrap">
      {label}
    </span>
    {keyHint && (
      <span className="text-[9px] font-mono-num leading-none text-[#b9cde0] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
        [{keyHint}]
      </span>
    )}
  </button>
);

interface DockSlotProps {
  keyLabel: string;
  label: string;
  icon: React.ReactNode;
  badge?: string;
  cooldownPct?: number;
  highlight?: 'cyan' | 'gold';
  dim?: boolean;
  testId?: string;
  onClick?: () => void;
  onPointerDown?: () => void;
  onPointerUp?: () => void;
  onPointerLeave?: () => void;
}

const DockSlot: React.FC<DockSlotProps> = ({
  keyLabel,
  label,
  icon,
  badge,
  cooldownPct = 0,
  highlight,
  dim = false,
  testId,
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
}) => {
  const frameCls =
    highlight === 'cyan'
      ? 'border-[#8be7ff] bg-gradient-to-b from-[#2f9bb8]/80 to-[#164b63]/88 shadow-[0_0_16px_rgba(72,219,251,0.5),inset_0_1px_0_rgba(255,255,255,0.45)]'
      : highlight === 'gold'
        ? 'border-[#f7d484] bg-gradient-to-b from-[#9c7831]/82 to-[#4a3513]/90 shadow-[0_0_16px_rgba(245,196,86,0.46),inset_0_1px_0_rgba(255,244,210,0.45)]'
        : 'border-transparent bg-transparent hover:bg-white/10';

  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerLeave}
      className={`relative flex flex-col items-center justify-center h-[58px] min-w-[50px] sm:min-w-[56px] px-1.5 rounded-xl border transition-all cursor-pointer overflow-hidden ${frameCls} ${
        dim && !highlight ? 'opacity-65' : ''
      }`}
    >
      {cooldownPct > 0 && (
        <div
          className="absolute inset-x-0 bottom-0 bg-[#050b16]/72 pointer-events-none"
          style={{ height: `${Math.round(cooldownPct * 100)}%` }}
        />
      )}
      {badge && (
        <span className="absolute top-1 right-1 z-10 rounded bg-[#0c1a2e]/90 px-1 text-[8px] font-bold font-mono-num text-[#ffd985] leading-tight">
          {badge}
        </span>
      )}
      <div className="relative z-10 flex h-6 items-center justify-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]">
        {icon}
      </div>
      <span className="relative z-10 mt-0.5 text-[9.5px] font-semibold leading-none text-[#f4f8fc] whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
        {label}
      </span>
      <span className="relative z-10 mt-0.5 text-[8.5px] font-mono-num leading-none text-[#c1d4e6]/90">
        [{keyLabel}]
      </span>
    </button>
  );
};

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
