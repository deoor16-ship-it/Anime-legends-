import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownUp, Eye, Shield, Sparkles } from 'lucide-react';
import {
  RARITY_COLORS,
  WEAPON_CATEGORIES,
} from '../data/items';
import {
  calculateDerivedStats,
  canEquipArmorInProgress,
  canEquipWeaponInProgress,
  computeArmorStatDelta,
  computeWeaponStatDelta,
  isItemCompatibleWithClass,
  sortRarityRank,
} from '../data/progression';
import {
  DEOOR_ANIM_SPECS,
  DEOOR_DIRS,
  drawDeoorPreviewToCanvas,
  getDeoorAppearanceFromProgress,
} from '../game/sprites/DeoorSpriteBuilder';
import {
  ArmorItem,
  ConsumableItem,
  EquipmentSlot,
  PlayerProgressState,
  Rarity,
  WeaponCategory,
  WeaponItem,
} from '../types/game';
import { Weapon3DViewer } from './Weapon3DViewer';
import { WeaponArtwork } from './WeaponArtwork';

export type InventoryCategoryTab =
  | 'Todos'
  | 'Armas'
  | 'Armaduras'
  | 'Acessórios'
  | 'Consumíveis'
  | 'Materiais';

type SortMode = 'rarity' | 'power' | 'level' | 'name';

interface InventoryPanelProps {
  progress: PlayerProgressState;
  onEquipWeapon: (weaponId: string) => void;
  onSetTransmog: (cat: WeaponCategory | null) => void;
  onEquipArmor: (armorId: string) => void;
  onUnequipArmor: (slot: EquipmentSlot) => void;
  onUseConsumable: (consumableId: string) => void;
}

const PAPERDOLL_SLOTS: Array<{
  slot: 'arma' | EquipmentSlot;
  label: string;
}> = [
  { slot: 'arma', label: 'Arma' },
  { slot: 'capacete', label: 'Capacete' },
  { slot: 'peitoral', label: 'Peitoral' },
  { slot: 'luvas', label: 'Luvas' },
  { slot: 'calcas', label: 'Calças' },
  { slot: 'botas', label: 'Botas' },
  { slot: 'anel', label: 'Anel' },
  { slot: 'colar', label: 'Colar' },
];

const CATEGORIES: InventoryCategoryTab[] = [
  'Todos',
  'Armas',
  'Armaduras',
  'Acessórios',
  'Consumíveis',
  'Materiais',
];

const ARMOR_SLOTS_SET = new Set<EquipmentSlot>(['capacete', 'peitoral', 'luvas', 'calcas', 'botas', 'capa']);
const ACCESSORY_SLOTS_SET = new Set<EquipmentSlot>(['anel', 'colar', 'amuleto']);

export const InventoryPanel: React.FC<InventoryPanelProps> = ({
  progress,
  onEquipWeapon,
  onSetTransmog,
  onEquipArmor,
  onUnequipArmor,
  onUseConsumable,
}) => {
  const [categoryTab, setCategoryTab] = useState<InventoryCategoryTab>('Todos');
  const [sortMode, setSortMode] = useState<SortMode>('rarity');
  const [selectedRef, setSelectedRef] = useState<{ kind: 'weapon' | 'armor' | 'consumable'; id: string } | null>(
    null
  );
  const [previewPose, setPreviewPose] = useState<
    'idle' | 'walk' | 'run' | 'atk' | 'heavy' | 'roll' | 'jump' | 'cast'
  >('idle');
  const [previewDir, setPreviewDir] = useState<number>(0);
  const [show3DModalBox, setShow3DModalBox] = useState(false);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const equippedWeapon =
    progress.weaponsOwned.find((w) => w.id === progress.equippedWeaponId) ?? progress.weaponsOwned[0];

  const heroStats = useMemo(
    () =>
      calculateDerivedStats(
        progress.level,
        progress.attributes,
        equippedWeapon,
        progress.equippedArmor,
        progress.armorsOwned,
        progress.classSkills,
        progress.masteries[equippedWeapon.category],
        progress.skillRanks,
        progress.activeClass
      ),
    [progress, equippedWeapon]
  );

  // Selected item resolution for inspector & attribute comparison
  const selectedWeapon: WeaponItem | null =
    selectedRef?.kind === 'weapon'
      ? progress.weaponsOwned.find((w) => w.id === selectedRef.id) ?? null
      : null;
  const selectedArmor: ArmorItem | null =
    selectedRef?.kind === 'armor'
      ? progress.armorsOwned.find((a) => a.id === selectedRef.id) ?? null
      : null;
  const selectedConsumable: ConsumableItem | null =
    selectedRef?.kind === 'consumable'
      ? progress.consumables.find((c) => c.id === selectedRef.id) ?? null
      : null;

  const active3DWeapon = useMemo(() => {
    if (selectedWeapon) {
      return {
        id: selectedWeapon.id,
        name: selectedWeapon.name,
        category: selectedWeapon.category,
        rarity: selectedWeapon.rarity,
      };
    }
    if (progress.transmogCategory) {
      return {
        id: '',
        name: `${equippedWeapon.name} · Transmog ${progress.transmogCategory}`,
        category: progress.transmogCategory,
        rarity: equippedWeapon.rarity,
      };
    }
    return {
      id: equippedWeapon.id,
      name: equippedWeapon.name,
      category: equippedWeapon.category,
      rarity: equippedWeapon.rarity,
    };
  }, [selectedWeapon, progress.transmogCategory, equippedWeapon]);

  // Unified filtered & sorted inventory entries
  type UnifiedEntry =
    | { kind: 'weapon'; item: WeaponItem; power: number; reqLevel: number; rarity: Rarity; name: string }
    | { kind: 'armor'; item: ArmorItem; power: number; reqLevel: number; rarity: Rarity; name: string }
    | { kind: 'consumable'; item: ConsumableItem; power: number; reqLevel: number; rarity: Rarity; name: string };

  const visibleEntries = useMemo(() => {
    const list: UnifiedEntry[] = [];

    if (categoryTab === 'Todos' || categoryTab === 'Armas') {
      for (const w of progress.weaponsOwned) {
        list.push({
          kind: 'weapon',
          item: w,
          power: w.baseDamage + w.level * 5,
          reqLevel: w.requiredLevel ?? 1,
          rarity: w.rarity,
          name: w.name,
        });
      }
    }

    if (categoryTab === 'Todos' || categoryTab === 'Armaduras' || categoryTab === 'Acessórios') {
      for (const a of progress.armorsOwned) {
        const isAcc = ACCESSORY_SLOTS_SET.has(a.slot);
        if (categoryTab === 'Armaduras' && !ARMOR_SLOTS_SET.has(a.slot)) continue;
        if (categoryTab === 'Acessórios' && !isAcc) continue;
        list.push({
          kind: 'armor',
          item: a,
          power: a.defenseBonus * 3 + Math.round(a.hpBonus * 0.4) + (a.luckBonus ?? 0) * 2,
          reqLevel: a.requiredLevel ?? 1,
          rarity: a.rarity,
          name: a.name,
        });
      }
    }

    if (categoryTab === 'Todos' || categoryTab === 'Consumíveis' || categoryTab === 'Materiais') {
      for (const c of progress.consumables) {
        if (categoryTab === 'Consumíveis' && c.kind === 'material') continue;
        if (categoryTab === 'Materiais' && c.kind !== 'material') continue;
        list.push({
          kind: 'consumable',
          item: c,
          power: c.amount,
          reqLevel: 1,
          rarity: c.kind === 'material' ? 'Incomum' : 'Comum',
          name: c.name,
        });
      }
    }

    list.sort((a, b) => {
      if (sortMode === 'rarity') {
        const diff = sortRarityRank(b.rarity) - sortRarityRank(a.rarity);
        return diff !== 0 ? diff : b.power - a.power;
      }
      if (sortMode === 'power') return b.power - a.power;
      if (sortMode === 'level') return b.reqLevel - a.reqLevel;
      return a.name.localeCompare(b.name, 'pt');
    });

    return list;
  }, [categoryTab, sortMode, progress.weaponsOwned, progress.armorsOwned, progress.consumables]);

  // Live Deoor canvas animation
  useEffect(() => {
    const hasUnlockedStand = progress.stands.some((s) => s.id === progress.activeStandId && s.unlocked);
    const cfg = getDeoorAppearanceFromProgress(progress, hasUnlockedStand);
    let tick = 0;

    const renderFrame = () => {
      const canvas = previewCanvasRef.current;
      if (!canvas) return;
      let col = 0;
      if (previewPose === 'idle') col = DEOOR_ANIM_SPECS.idle.startCol + (tick % 4);
      else if (previewPose === 'walk') col = DEOOR_ANIM_SPECS.walk.startCol + (tick % 6);
      else if (previewPose === 'run') col = DEOOR_ANIM_SPECS.run.startCol + (tick % 6);
      else if (previewPose === 'atk') {
        const atkPool = [
          DEOOR_ANIM_SPECS.atk1.startCol,
          DEOOR_ANIM_SPECS.atk1.startCol + 1,
          DEOOR_ANIM_SPECS.atk2.startCol + 1,
          DEOOR_ANIM_SPECS.atk3.startCol + 1,
        ];
        col = atkPool[tick % atkPool.length];
      } else if (previewPose === 'heavy') col = DEOOR_ANIM_SPECS.atk3.startCol + (tick % 4);
      else if (previewPose === 'roll') col = DEOOR_ANIM_SPECS.roll.startCol + (tick % 2);
      else if (previewPose === 'jump') col = tick % 2 === 0 ? DEOOR_ANIM_SPECS.jump.startCol : DEOOR_ANIM_SPECS.fall.startCol;
      else if (previewPose === 'cast') col = DEOOR_ANIM_SPECS.cast.startCol + (tick % 4);
      drawDeoorPreviewToCanvas(canvas, cfg, col, previewDir % DEOOR_DIRS.length);
    };

    renderFrame();
    const id = window.setInterval(() => {
      tick += 1;
      renderFrame();
    }, previewPose === 'run' || previewPose === 'roll' || previewPose === 'atk' ? 125 : 190);
    return () => window.clearInterval(id);
  }, [progress, previewPose, previewDir]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* LEFT COLUMN: 8-Slot Paperdoll + Hero Preview + 3D Viewer */}
      <div className="lg:col-span-5 space-y-3">
        {/* Hero Combat Stats & Paperdoll */}
        <div className="rounded-xl border-2 border-[#d4af37]/55 bg-gradient-to-b from-[#101c3d] to-[#081024] p-3 space-y-3 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="shrink-0 rounded-xl border border-[#38bdf8]/50 bg-[#060b18] p-1">
              <canvas
                ref={previewCanvasRef}
                data-testid="deoor-preview-canvas"
                width={128}
                height={128}
                className="h-24 w-24 block"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[#facc15]">
                  Equipamento · {progress.activeClass}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewDir((d) => (d + 1) % DEOOR_DIRS.length)}
                  className="px-2 py-0.5 rounded border border-[#38bdf8]/50 bg-[#0d1c3d] text-[10px] font-bold text-[#e0f2fe] cursor-pointer"
                >
                  ↻ {DEOOR_DIRS[previewDir % DEOOR_DIRS.length]}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1 text-[10px] font-mono-num text-[#fefce8]">
                <span className="rounded bg-[#080f23] px-1.5 py-0.5 border border-slate-700/80">
                  ATK {heroStats.attackPower}
                </span>
                <span className="rounded bg-[#080f23] px-1.5 py-0.5 border border-slate-700/80">
                  MAG {heroStats.magicPower}
                </span>
                <span className="rounded bg-[#080f23] px-1.5 py-0.5 border border-slate-700/80">
                  DEF {heroStats.defense}
                </span>
                <span className="rounded bg-[#080f23] px-1.5 py-0.5 border border-slate-700/80">
                  HP {heroStats.maxHp}
                </span>
                <span className="rounded bg-[#080f23] px-1.5 py-0.5 border border-slate-700/80">
                  CRIT {Math.round(heroStats.critChance * 100)}%
                </span>
                <span className="rounded bg-[#080f23] px-1.5 py-0.5 border border-slate-700/80 text-amber-300">
                  SORTE +{heroStats.lootLuckBonusPct}%
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'idle', label: 'Parado' },
                    { id: 'atk', label: 'Combo' },
                    { id: 'cast', label: 'Poder' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPreviewPose(p.id)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                      previewPose === p.id
                        ? 'bg-[#38bdf8] text-[#091024]'
                        : 'bg-[#081024] text-slate-300 hover:bg-[#13224a]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShow3DModalBox((v) => !v)}
                  className="px-2 py-0.5 rounded border border-[#facc15]/60 bg-[#2c1b0c] text-[10px] font-bold text-[#fde047] cursor-pointer flex items-center gap-1"
                >
                  <Eye className="h-3 w-3" />
                  {show3DModalBox ? 'Ocultar 3D' : 'Inspecionar 3D'}
                </button>
              </div>
            </div>
          </div>

          {/* 8 Paperdoll Equipment Slots */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1.5">
            {PAPERDOLL_SLOTS.map(({ slot, label }) => {
              if (slot === 'arma') {
                const rar = RARITY_COLORS[equippedWeapon.rarity];
                return (
                  <button
                    key="arma"
                    type="button"
                    data-testid="slot-arma"
                    onClick={() => setSelectedRef({ kind: 'weapon', id: equippedWeapon.id })}
                    className="rounded-lg border p-2 text-left flex items-center gap-2 transition-all hover:brightness-110 cursor-pointer"
                    style={{ borderColor: rar.border, backgroundColor: rar.bg }}
                  >
                    <WeaponArtwork
                      weaponId={equippedWeapon.id}
                      category={equippedWeapon.category}
                      rarity={equippedWeapon.rarity}
                      className="h-8 w-8 shrink-0 rounded bg-[#070b18] p-0.5 border border-slate-700"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[9px] uppercase tracking-wider text-amber-300 font-bold">
                        {label}
                      </div>
                      <div className="text-[11px] font-bold text-[#fefce8] truncate">
                        {equippedWeapon.name}
                      </div>
                    </div>
                  </button>
                );
              }

              const eqId = progress.equippedArmor[slot];
              const eqArmor = eqId ? progress.armorsOwned.find((a) => a.id === eqId) : undefined;
              const rar = eqArmor ? RARITY_COLORS[eqArmor.rarity] : null;
              return (
                <div
                  key={slot}
                  data-testid={`slot-${slot}`}
                  onClick={() => eqArmor && setSelectedRef({ kind: 'armor', id: eqArmor.id })}
                  className="rounded-lg border p-2 flex items-center justify-between gap-1.5 cursor-pointer transition-all hover:brightness-110"
                  style={{
                    borderColor: rar ? rar.border : '#3b2b1d',
                    backgroundColor: rar ? rar.bg : 'rgba(9,16,36,0.75)',
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ArmorSlotIcon slot={slot} color={rar ? rar.text : '#64748b'} />
                    <div className="min-w-0">
                      <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                        {label}
                      </div>
                      <div className="text-[11px] font-semibold text-[#fefce8] truncate">
                        {eqArmor ? eqArmor.name : 'Vazio'}
                      </div>
                    </div>
                  </div>
                  {eqArmor && (
                    <button
                      type="button"
                      data-testid={`unequip-${slot}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onUnequipArmor(slot);
                      }}
                      title="Desequipar"
                      className="px-1.5 py-0.5 rounded bg-[#2a1510] hover:bg-rose-800 border border-rose-400/40 text-[9px] font-bold text-rose-200 cursor-pointer shrink-0"
                    >
                      ✕
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {show3DModalBox && (
          <Weapon3DViewer
            weaponId={active3DWeapon.id}
            weaponName={active3DWeapon.name}
            category={active3DWeapon.category}
            rarity={active3DWeapon.rarity}
          />
        )}

        {/* Selected Item Comparison Inspector Card */}
        {(selectedWeapon || selectedArmor || selectedConsumable) && (
          <div
            data-testid="inventory-inspector"
            className="rounded-xl border-2 border-[#38bdf8]/55 bg-[#091229]/95 p-3.5 space-y-2.5 shadow-xl"
          >
            {selectedWeapon && (() => {
              const isEq = selectedWeapon.id === progress.equippedWeaponId;
              const check = canEquipWeaponInProgress(progress, selectedWeapon);
              const delta = computeWeaponStatDelta(selectedWeapon, equippedWeapon);
              const rar = RARITY_COLORS[selectedWeapon.rarity];
              return (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <WeaponArtwork
                        weaponId={selectedWeapon.id}
                        category={selectedWeapon.category}
                        rarity={selectedWeapon.rarity}
                        className="h-10 w-10 shrink-0 rounded-lg border border-slate-700 bg-[#060b18] p-1"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#fefce8] truncate">
                          {selectedWeapon.name}
                        </div>
                        <div className="text-[11px] font-mono-num" style={{ color: rar.text }}>
                          {selectedWeapon.rarity} · {selectedWeapon.category} · Nv.{selectedWeapon.level}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono-num rounded border border-[#d4af37]/50 bg-[#25170c] px-2 py-0.5 text-amber-200 shrink-0">
                      Req. Nv.{selectedWeapon.requiredLevel ?? 1}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300">{selectedWeapon.description}</p>

                  {!isEq && (
                    <div className="rounded-lg border border-[#38bdf8]/35 bg-[#060d1f] p-2 text-[11px] font-mono-num flex flex-wrap gap-3">
                      <span className="text-slate-400">Comparação vs atual:</span>
                      <DeltaSpan label="Dano" delta={delta.damageDiff} />
                      <DeltaSpan label="Vel" delta={delta.speedDiff} suffix="x" fixed={2} />
                      <DeltaSpan label="Crit" delta={delta.critDiffPct} suffix="%" />
                      <DeltaSpan label="Alcance" delta={delta.rangeDiff} />
                    </div>
                  )}

                  {check.classIncompatible && (
                    <div className="rounded border border-rose-500/60 bg-rose-950/50 px-2.5 py-1 text-[11px] font-semibold text-rose-200">
                      Incompatível com a classe {progress.activeClass} ({check.reason})
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isEq || !check.allowed}
                      onClick={() => onEquipWeapon(selectedWeapon.id)}
                      className="flex-1 py-2 rounded-lg bg-gradient-to-r from-[#1d4ed8] to-[#0284c7] hover:brightness-110 disabled:opacity-40 text-xs font-bold text-white cursor-pointer"
                    >
                      {isEq ? 'Equipada' : 'Equipar Arma'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShow3DModalBox(true)}
                      className="px-3 py-2 rounded-lg border border-[#facc15]/60 bg-[#28180c] text-xs font-bold text-[#fde047] cursor-pointer"
                    >
                      Ver em 3D
                    </button>
                  </div>
                </>
              );
            })()}

            {selectedArmor && (() => {
              const equippedInSlotId = progress.equippedArmor[selectedArmor.slot];
              const equippedInSlot = equippedInSlotId
                ? progress.armorsOwned.find((a) => a.id === equippedInSlotId) ?? null
                : null;
              const isEq = equippedInSlotId === selectedArmor.id;
              const check = canEquipArmorInProgress(progress, selectedArmor);
              const delta = computeArmorStatDelta(selectedArmor, equippedInSlot ?? undefined);
              const rar = RARITY_COLORS[selectedArmor.rarity];
              return (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-10 w-10 rounded-lg border border-slate-700 bg-[#060b18] flex items-center justify-center shrink-0">
                        <ArmorSlotIcon slot={selectedArmor.slot} color={rar.text} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#fefce8] truncate">{selectedArmor.name}</div>
                        <div className="text-[11px] font-mono-num" style={{ color: rar.text }}>
                          {selectedArmor.rarity} · {selectedArmor.armorType} · {selectedArmor.slot}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono-num rounded border border-[#d4af37]/50 bg-[#25170c] px-2 py-0.5 text-amber-200 shrink-0">
                      Req. Nv.{selectedArmor.requiredLevel ?? 1}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300">{selectedArmor.description}</p>

                  {!isEq && (
                    <div className="rounded-lg border border-[#38bdf8]/35 bg-[#060d1f] p-2 text-[11px] font-mono-num flex flex-wrap gap-3">
                      <span className="text-slate-400">Comparação vs slot:</span>
                      <DeltaSpan label="DEF" delta={delta.defDiff} />
                      <DeltaSpan label="HP" delta={delta.hpDiff} />
                      <DeltaSpan label="SP" delta={delta.energyDiff} />
                      <DeltaSpan label="VEL" delta={delta.speedDiff} />
                      {delta.luckDiff !== 0 && <DeltaSpan label="SORTE" delta={delta.luckDiff} />}
                    </div>
                  )}

                  {check.classIncompatible && (
                    <div className="rounded border border-rose-500/60 bg-rose-950/50 px-2.5 py-1 text-[11px] font-semibold text-rose-200">
                      Incompatível com a classe {progress.activeClass} ({check.reason})
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    {isEq ? (
                      <button
                        type="button"
                        onClick={() => onUnequipArmor(selectedArmor.slot)}
                        className="flex-1 py-2 rounded-lg border border-rose-400/60 bg-rose-950/70 hover:bg-rose-900 text-xs font-bold text-rose-100 cursor-pointer"
                      >
                        Desequipar
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!check.allowed}
                        onClick={() => onEquipArmor(selectedArmor.id)}
                        className="flex-1 py-2 rounded-lg bg-gradient-to-r from-[#1d4ed8] to-[#0284c7] hover:brightness-110 disabled:opacity-40 text-xs font-bold text-white cursor-pointer"
                      >
                        Equipar no Slot
                      </button>
                    )}
                  </div>
                </>
              );
            })()}

            {selectedConsumable && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#fefce8]">{selectedConsumable.name}</div>
                    <div className="text-[11px] text-amber-300 font-mono-num">
                      Quantidade: x{selectedConsumable.quantity}
                    </div>
                  </div>
                  <span className="text-[10px] rounded border border-slate-700 bg-[#0b132b] px-2 py-0.5 text-slate-300">
                    {selectedConsumable.kind === 'material' ? 'Material de Forja' : 'Consumível'}
                  </span>
                </div>
                <p className="text-xs text-slate-300">{selectedConsumable.description}</p>
                {selectedConsumable.kind === 'heal_hp' && (
                  <button
                    type="button"
                    disabled={selectedConsumable.quantity <= 0}
                    onClick={() => onUseConsumable(selectedConsumable.id)}
                    className="w-full py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 text-xs font-bold text-white cursor-pointer"
                  >
                    Usar Elixir (+{selectedConsumable.amount} HP)
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: Categories + Sort + Grid Items + Transmog */}
      <div className="lg:col-span-7 space-y-3">
        {/* Category Tabs & Organize Controls */}
        <div className="rounded-xl border border-[#5c3720] bg-[#0a1329]/95 p-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                data-testid={`inv-cat-${cat}`}
                onClick={() => setCategoryTab(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  categoryTab === cat
                    ? 'bg-gradient-to-b from-[#d97706] to-[#b45309] text-[#fefce8] border border-[#fde047]'
                    : 'bg-[#081022] text-slate-300 border border-slate-700/80 hover:border-[#38bdf8]/60'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <ArrowDownUp className="h-3.5 w-3.5 text-[#facc15]" />
            <select
              aria-label="Organizar itens"
              data-testid="inv-sort-select"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="rounded-lg border border-[#d4af37]/50 bg-[#080f22] px-2 py-1 text-[11px] font-semibold text-[#fefce8] cursor-pointer"
            >
              <option value="rarity">Organizar: Raridade</option>
              <option value="power">Organizar: Poder</option>
              <option value="level">Organizar: Nível</option>
              <option value="name">Organizar: Nome</option>
            </select>
          </div>
        </div>

        {/* Inventory Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto rpg-scroll pr-1">
          {visibleEntries.map((entry) => {
            if (entry.kind === 'weapon') {
              const w = entry.item;
              const rar = RARITY_COLORS[w.rarity];
              const isEq = w.id === progress.equippedWeaponId;
              const isSel = selectedRef?.kind === 'weapon' && selectedRef.id === w.id;
              const compatible = isItemCompatibleWithClass(w.allowedClasses, progress.activeClass);
              const reqMet = progress.level >= (w.requiredLevel ?? 1);

              return (
                <div
                  key={`wpn_${w.id}`}
                  data-testid={`inv-item-${w.id}`}
                  onClick={() => setSelectedRef({ kind: 'weapon', id: w.id })}
                  className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 cursor-pointer transition-all ${
                    isSel ? 'ring-2 ring-[#facc15]' : ''
                  }`}
                  style={{ borderColor: rar.border, backgroundColor: rar.bg }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <WeaponArtwork
                      weaponId={w.id}
                      category={w.category}
                      rarity={w.rarity}
                      className="h-10 w-10 shrink-0 rounded-lg border border-slate-700/80 bg-[#060a17] p-1"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#fefce8] truncate">{w.name}</span>
                        {isEq && (
                          <span className="rounded bg-emerald-900/80 border border-emerald-400/50 px-1 text-[9px] font-bold text-emerald-200">
                            Eq.
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono-num" style={{ color: rar.text }}>
                        {w.rarity} · Dano {w.baseDamage} · +{w.level}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] mt-0.5">
                        <span className={reqMet ? 'text-slate-300' : 'text-rose-300 font-bold'}>
                          Nv.{w.requiredLevel ?? 1}
                        </span>
                        {!compatible && (
                          <span className="text-rose-300 font-bold">· Incompatível</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isEq || !compatible || !reqMet}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEquipWeapon(w.id);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#1d4ed8] hover:bg-[#2563eb] disabled:opacity-35 text-[10px] font-bold text-white shrink-0 cursor-pointer"
                  >
                    {isEq ? 'Em uso' : 'Equipar'}
                  </button>
                </div>
              );
            }

            if (entry.kind === 'armor') {
              const a = entry.item;
              const rar = RARITY_COLORS[a.rarity];
              const isEq = progress.equippedArmor[a.slot] === a.id;
              const isSel = selectedRef?.kind === 'armor' && selectedRef.id === a.id;
              const compatible = isItemCompatibleWithClass(a.allowedClasses, progress.activeClass);
              const reqMet = progress.level >= (a.requiredLevel ?? 1);

              return (
                <div
                  key={`arm_${a.id}`}
                  data-testid={`inv-item-${a.id}`}
                  onClick={() => setSelectedRef({ kind: 'armor', id: a.id })}
                  className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 cursor-pointer transition-all ${
                    isSel ? 'ring-2 ring-[#facc15]' : ''
                  }`}
                  style={{ borderColor: rar.border, backgroundColor: rar.bg }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-10 w-10 shrink-0 rounded-lg border border-slate-700/80 bg-[#060a17] flex items-center justify-center">
                      <ArmorSlotIcon slot={a.slot} color={rar.text} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#fefce8] truncate">{a.name}</span>
                        {isEq && (
                          <span className="rounded bg-emerald-900/80 border border-emerald-400/50 px-1 text-[9px] font-bold text-emerald-200">
                            Eq.
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono-num" style={{ color: rar.text }}>
                        {a.rarity} · DEF+{a.defenseBonus} · HP+{a.hpBonus}
                        {a.luckBonus ? ` · S+${a.luckBonus}` : ''}
                      </div>
                      <div className="text-[10px] text-slate-300 mt-0.5">
                        {a.slot} ·{' '}
                        <span className={reqMet ? 'text-slate-300' : 'text-rose-300 font-bold'}>
                          Nv.{a.requiredLevel ?? 1}
                        </span>
                        {!compatible && <span className="text-rose-300 font-bold"> · Incompatível</span>}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!isEq && (!compatible || !reqMet)}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isEq) onUnequipArmor(a.slot);
                      else onEquipArmor(a.id);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer disabled:opacity-35 ${
                      isEq
                        ? 'bg-rose-900/80 border border-rose-400/50 text-rose-100 hover:bg-rose-800'
                        : 'bg-[#1d4ed8] hover:bg-[#2563eb] text-white'
                    }`}
                  >
                    {isEq ? 'Remover' : 'Equipar'}
                  </button>
                </div>
              );
            }

            const c = entry.item;
            const isSel = selectedRef?.kind === 'consumable' && selectedRef.id === c.id;
            return (
              <div
                key={`con_${c.id}`}
                data-testid={`inv-item-${c.id}`}
                onClick={() => setSelectedRef({ kind: 'consumable', id: c.id })}
                className={`rounded-xl border border-[#5c3720] bg-[#0c142a]/90 p-2.5 flex items-center justify-between gap-2 cursor-pointer ${
                  isSel ? 'ring-2 ring-[#facc15]' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-10 w-10 shrink-0 rounded-lg border border-amber-400/40 bg-[#1a110a] flex items-center justify-center text-amber-300">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#fefce8] truncate">
                      {c.name}{' '}
                      <span className="font-mono-num text-[#facc15]">x{c.quantity}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 line-clamp-1">{c.description}</p>
                  </div>
                </div>
                {c.kind === 'heal_hp' ? (
                  <button
                    type="button"
                    disabled={c.quantity <= 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      onUseConsumable(c.id);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 text-[10px] font-bold text-white cursor-pointer shrink-0"
                  >
                    Usar
                  </button>
                ) : (
                  <span className="text-[10px] font-semibold text-amber-300/80 px-2">Forja</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Transmog Strip */}
        <div className="rounded-xl border border-[#5c3720] bg-[#0a1124]/90 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-[#d4af37]">
              Transmog (Visual de Combate sem alterar atributos)
            </span>
            {progress.transmogCategory && (
              <span className="text-cyan-300 font-semibold">Ativo: {progress.transmogCategory}</span>
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => onSetTransmog(null)}
              className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                progress.transmogCategory === null
                  ? 'bg-[#38bdf8] text-[#091024]'
                  : 'bg-[#081022] text-slate-300 hover:bg-[#142349]'
              }`}
            >
              Padrão da Arma
            </button>
            {WEAPON_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onSetTransmog(cat)}
                className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                  progress.transmogCategory === cat
                    ? 'bg-[#38bdf8] text-[#091024]'
                    : 'bg-[#081022] text-slate-300 hover:bg-[#142349]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

function DeltaSpan({
  label,
  delta,
  suffix = '',
  fixed = 0,
}: {
  label: string;
  delta: number;
  suffix?: string;
  fixed?: number;
}) {
  const formatted = fixed > 0 ? delta.toFixed(fixed) : `${delta}`;
  const sign = delta > 0 ? '+' : '';
  const color = delta > 0 ? 'text-emerald-300' : delta < 0 ? 'text-rose-300' : 'text-slate-400';
  return (
    <span className={color}>
      {label}: {sign}
      {formatted}
      {suffix}
    </span>
  );
}

function ArmorSlotIcon({ slot, color }: { slot: EquipmentSlot; color: string }) {
  return (
    <span className="inline-flex items-center justify-center h-6 w-6 shrink-0" style={{ color }}>
      {slot === 'anel' ? (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="14" r="6" />
          <polygon points="12,3 15,7 12,9 9,7" fill="currentColor" />
        </svg>
      ) : slot === 'colar' || slot === 'amuleto' ? (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M6 5C6 12 18 12 18 5" />
          <polygon points="12,11 16,16 12,21 8,16" fill="currentColor" />
        </svg>
      ) : slot === 'capacete' ? (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M5 14C5 8 8 4 12 4C16 4 19 8 19 14V18H15V13H9V18H5V14Z" />
        </svg>
      ) : slot === 'luvas' ? (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M7 12V6M10 11V4M13 11V5M16 12V7M7 12H16V19H8L7 12Z" />
        </svg>
      ) : slot === 'botas' ? (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M7 5H13V13L18 15V19H7V5Z" />
        </svg>
      ) : slot === 'calcas' ? (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M7 4H17L18 20H13L12 11L11 20H6L7 4Z" />
        </svg>
      ) : (
        <Shield className="h-5 w-5" />
      )}
    </span>
  );
}
