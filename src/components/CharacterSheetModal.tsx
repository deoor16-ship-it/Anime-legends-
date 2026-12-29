import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  ARMOR_CATALOG,
  RARITY_COLORS,
  RARITY_STAT_MULTS,
  WEAPON_CATALOG,
  WEAPON_CATEGORIES,
  getBaseWeaponId,
} from '../data/items';
import { PORTRAITS } from '../data/quests';
import { calculateDerivedStats, getClassSignatureWeaponId, getUpgradeCost } from '../data/progression';
import { drawStandPreviewToCanvas } from '../game/sprites/StandSpriteBuilder';
import {
  Attributes,
  CombatClassId,
  EquipmentSlot,
  HudSnapshot,
  MapDestinationPin,
  PlayerProgressState,
  StandArchetypeId,
  WeaponCategory,
} from '../types/game';
import { InteractiveMapPanel } from './InteractiveMapPanel';
import { InventoryPanel } from './InventoryPanel';
import { QuestsPanel } from './QuestsPanel';
import { SkillTreePanel } from './SkillTreePanel';
import { WeaponArtwork } from './WeaponArtwork';
import { Weapon3DViewer } from './Weapon3DViewer';

export type SheetTab =
  | 'skills'
  | 'inventory'
  | 'blacksmith'
  | 'attributes'
  | 'mastery'
  | 'powers'
  | 'quests'
  | 'map';

interface CharacterSheetModalProps {
  tab: SheetTab;
  progress: PlayerProgressState;
  hud: HudSnapshot | null;
  onChangeTab: (tab: SheetTab) => void;
  onClose: () => void;
  onEquipWeapon: (weaponId: string) => void;
  onSetTransmog: (cat: WeaponCategory | null) => void;
  onEquipArmor: (armorId: string) => void;
  onUnequipArmor: (slot: EquipmentSlot) => void;
  onUseConsumable: (consumableId: string) => void;
  onUpgradeWeapon: (weaponId: string) => void;
  onForgeWeapon: (weaponId: string, costCoins: number) => void;
  onForgeArmor: (armorId: string, costCoins: number) => void;
  onConfirmAttributes: (nextAttrs: Attributes, spentPoints: number) => void;
  onUnlockSkill: (skillId: string) => void;
  onUnlockSkillTreeNode: (skillId: string) => void;
  onSelectClass: (cls: CombatClassId) => void;
  onSelectStand: (standId: string) => void;
  onSelectFruit: (fruitId: string) => void;
  onAcceptQuest: (questId: string) => void;
  onAbandonQuest: (questId: string) => void;
  onTrackQuest: (questId: string) => void;
  onCompleteQuest: (questId: string) => void;
  onPinMapTarget: (pin: MapDestinationPin | null) => void;
  onMarkQuestOnMap: (questId: string) => void;
  onFastTravel: (region: string) => void;
}

const TABS: Array<{ id: SheetTab; label: string }> = [
  { id: 'skills', label: 'Habilidades' },
  { id: 'inventory', label: 'Inventário' },
  { id: 'quests', label: 'Missões' },
  { id: 'map', label: 'Mapa' },
  { id: 'blacksmith', label: 'Forja' },
  { id: 'attributes', label: 'Atributos' },
  { id: 'mastery', label: 'Maestria' },
  { id: 'powers', label: 'Stands & Frutas' },
];

const CLASSES: Array<{ id: CombatClassId; desc: string }> = [
  { id: 'Espadachim', desc: 'Equilíbrio em lâminas duplas, katanas e combos velozes.' },
  { id: 'Guardião', desc: 'Defesa elevada, bloqueios e resistência contra chefes.' },
  { id: 'Berserker', desc: 'Dano físico bruto e impacto pesado em espadões.' },
  { id: 'Assassino', desc: 'Mobilidade extrema, esquiva ágil e acertos críticos.' },
  { id: 'Atirador', desc: 'Precisão à distância com arcos e armas de fogo.' },
  { id: 'Arcanista', desc: 'Reserva de energia ampliada e habilidades elementais.' },
  { id: 'Invocador', desc: 'Sincronia máxima com o poder espiritual de Stands.' },
];

export const CharacterSheetModal: React.FC<CharacterSheetModalProps> = ({
  tab,
  progress,
  hud,
  onChangeTab,
  onClose,
  onEquipWeapon,
  onSetTransmog,
  onEquipArmor,
  onUnequipArmor,
  onUseConsumable,
  onUpgradeWeapon,
  onForgeWeapon,
  onForgeArmor,
  onConfirmAttributes,
  onUnlockSkill,
  onUnlockSkillTreeNode,
  onSelectClass,
  onSelectStand,
  onSelectFruit,
  onAcceptQuest,
  onAbandonQuest,
  onTrackQuest,
  onCompleteQuest,
  onPinMapTarget,
  onMarkQuestOnMap,
  onFastTravel,
}) => {
  // Pending attribute distribution with live preview before confirming
  const [draftAttrs, setDraftAttrs] = useState<Attributes>({ ...progress.attributes });
  const [inspectedWeapon, setInspectedWeapon] = useState<{
    id: string;
    name: string;
    category: WeaponCategory;
  } | null>(null);
  const spentDraft =
    draftAttrs.strength -
    progress.attributes.strength +
    (draftAttrs.agility - progress.attributes.agility) +
    (draftAttrs.vitality - progress.attributes.vitality) +
    (draftAttrs.energy - progress.attributes.energy) +
    ((draftAttrs.luck ?? 5) - (progress.attributes.luck ?? 5));
  const remainingPts = Math.max(0, progress.attributePoints - spentDraft);

  const equippedWeapon =
    progress.weaponsOwned.find((w) => w.id === progress.equippedWeaponId) ?? progress.weaponsOwned[0];

  const active3DWeapon = useMemo(() => {
    if (inspectedWeapon) return inspectedWeapon;
    return {
      id: equippedWeapon.id,
      name: equippedWeapon.name,
      category: equippedWeapon.category,
    };
  }, [inspectedWeapon, equippedWeapon]);

  const currentStats = useMemo(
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

  const previewStats = useMemo(
    () =>
      calculateDerivedStats(
        progress.level,
        draftAttrs,
        equippedWeapon,
        progress.equippedArmor,
        progress.armorsOwned,
        progress.classSkills,
        progress.masteries[equippedWeapon.category],
        progress.skillRanks,
        progress.activeClass
      ),
    [draftAttrs, progress, equippedWeapon]
  );

  const adjustDraft = (key: keyof Attributes, delta: number) => {
    if (delta > 0 && remainingPts <= 0) return;
    if (delta < 0 && draftAttrs[key] <= progress.attributes[key]) return;
    setDraftAttrs((prev) => ({ ...prev, [key]: prev[key] + delta }));
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#030612]/78 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu do Personagem"
        className="flex flex-col w-full max-w-6xl max-h-[92vh] rounded-2xl border-2 border-[#d4af37]/75 bg-gradient-to-b from-[#091024] via-[#0c1633] to-[#070d1f] shadow-[0_24px_64px_rgba(0,0,0,0.85)] ring-1 ring-inset ring-[#38bdf8]/25 overflow-hidden"
      >
        {/* Ornate Header & Tabs */}
        <div className="relative flex flex-wrap items-center justify-between gap-2.5 border-b-2 border-[#5c3720] px-3 sm:px-5 py-2.5 bg-gradient-to-r from-[#0b1530] via-[#132147] to-[#0b1530]">
          <span className="pointer-events-none absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-[#facc15]/80 to-transparent" />
          <div className="flex items-center gap-2.5">
            <img
              src={PORTRAITS.deoor}
              alt="Deoor"
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-lg border-2 border-[#d4af37]/80 object-cover shadow"
            />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#fefce8] font-display leading-tight tracking-wide">
                DEOOR · Nível {progress.level}
              </h2>
              <p className="text-[11px] text-[#38bdf8] font-mono-num">
                <span className="text-[#facc15] font-bold">{progress.coins} moedas</span> · {progress.activeClass}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={`sheet-tab-${t.id}`}
                onClick={() => onChangeTab(t.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                  tab === t.id
                    ? 'border-[#facc15] bg-gradient-to-b from-[#1d4ed8] to-[#0f2966] text-[#fefce8] shadow-[0_0_12px_rgba(56,189,248,0.38)]'
                    : 'border-[#5c3720]/80 bg-[#091127]/90 text-slate-300 hover:border-[#38bdf8]/65 hover:text-[#fefce8]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#d4af37]/60 bg-[#2b1a0c]/85 text-[#fef08a] hover:bg-[#3f2511] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="rpg-scroll flex-1 overflow-y-auto p-3 sm:p-5">
          {tab === 'skills' && (
            <SkillTreePanel
              progress={progress}
              onUnlockOrUpgradeSkill={onUnlockSkillTreeNode}
              onSelectClass={onSelectClass}
            />
          )}

          {tab === 'inventory' && (
            <InventoryPanel
              progress={progress}
              onEquipWeapon={onEquipWeapon}
              onSetTransmog={onSetTransmog}
              onEquipArmor={onEquipArmor}
              onUnequipArmor={onUnequipArmor}
              onUseConsumable={onUseConsumable}
            />
          )}
          {/* Legacy Inventory replaced above */}

          {tab === 'blacksmith' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                <div className="flex items-center gap-4 rounded-md border border-amber-500/40 bg-slate-900/75 p-4 h-full">
                  <img
                    src={PORTRAITS.borin}
                    alt="Borin"
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 rounded border border-amber-400/60 object-cover shrink-0"
                  />
                  <div>
                    <h3 className="text-sm font-bold text-amber-200">Forja do Mestre Borin — Vila de Valdora</h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Aprimore suas armas atuais com Minério de Eldoria ou forje novas categorias. Clique em &quot;3D&quot; em qualquer arma para inspecionar o design e testar seu som exclusivo.
                    </p>
                  </div>
                </div>
                <Weapon3DViewer
                  weaponId={active3DWeapon.id}
                  weaponName={active3DWeapon.name}
                  category={active3DWeapon.category}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Aprimorar Armas Possuídas
                  </h4>
                  {progress.weaponsOwned.map((w) => {
                    const cost = getUpgradeCost(w);
                    const oreCount =
                      progress.consumables.find((c) => c.id === 'mat_ferro_eldoria')?.quantity ?? 0;
                    const canAfford =
                      w.level < w.maxLevel && progress.coins >= cost.coins && oreCount >= cost.ore;
                    return (
                      <div
                        key={w.id}
                        className="rounded-md border border-slate-700 bg-slate-900/80 p-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <WeaponArtwork
                            weaponId={w.id}
                            category={w.category}
                            className="h-8 w-8 shrink-0 rounded border border-slate-700/80 bg-slate-950/75 p-1"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-100 truncate">
                              {w.name} <span className="font-mono-num text-amber-300">Nv.{w.level}/{w.maxLevel}</span>
                            </div>
                            <p className="text-xs text-slate-400 font-mono-num">
                              Custo: {cost.coins} moedas · {cost.ore} Minério (Você tem: {oreCount})
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setInspectedWeapon({ id: w.id, name: w.name, category: w.category })
                            }
                            className="px-2 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-cyan-200 cursor-pointer"
                          >
                            3D
                          </button>
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onUpgradeWeapon(w.id)}
                            className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-xs font-semibold text-slate-950 cursor-pointer whitespace-nowrap"
                          >
                            {w.level >= w.maxLevel ? 'Máximo' : 'Aprimorar'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </section>

                <section className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Forjar Novas Categorias de Armas
                  </h4>
                  {WEAPON_CATALOG.filter(
                    (cw) => !progress.weaponsOwned.some((ow) => getBaseWeaponId(ow.baseWeaponId ?? ow.id) === cw.id)
                  ).map((cw) => {
                    const price = RARITY_STAT_MULTS[cw.rarity]?.forgePrice ?? 120;
                    const rar = RARITY_COLORS[cw.rarity];
                    const isInspected = active3DWeapon.id === cw.id;
                    return (
                      <div
                        key={cw.id}
                        className="rounded-md border p-3 flex items-center justify-between gap-3"
                        style={{ borderColor: rar.border, backgroundColor: rar.bg }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <WeaponArtwork
                            weaponId={cw.id}
                            category={cw.category}
                            className="h-8 w-8 shrink-0 rounded border border-slate-700/80 bg-slate-950/75 p-1"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-100 truncate">
                              {cw.name}{' '}
                              <span className="text-xs font-semibold" style={{ color: rar.text }}>
                                · {cw.rarity}
                              </span>{' '}
                              <span className="text-xs text-sky-300">({cw.category})</span>
                            </div>
                            <p className="text-xs text-slate-400">
                              Dano {cw.baseDamage} · {cw.specialName} · Preço: {price} moedas
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            data-testid={`forge-inspect-3d-${cw.id}`}
                            onClick={() =>
                              setInspectedWeapon({ id: cw.id, name: cw.name, category: cw.category })
                            }
                            className={`px-2 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                              isInspected
                                ? 'bg-cyan-700 text-white border border-cyan-400/60'
                                : 'bg-slate-800 hover:bg-slate-700 text-cyan-200 border border-slate-600'
                            }`}
                          >
                            3D
                          </button>
                          <button
                            type="button"
                            disabled={progress.coins < price}
                            onClick={() => {
                              setInspectedWeapon({ id: cw.id, name: cw.name, category: cw.category });
                              onForgeWeapon(cw.id, price);
                            }}
                            className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 disabled:opacity-40 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                          >
                            Forjar ({price}m)
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {WEAPON_CATALOG.every((cw) =>
                    progress.weaponsOwned.some((ow) => getBaseWeaponId(ow.baseWeaponId ?? ow.id) === cw.id)
                  ) && (
                    <p className="text-xs text-emerald-300">Você já forjou todas as armas disponíveis em Valdora!</p>
                  )}

                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 pt-3">
                    Forjar Conjuntos & Armaduras de Deoor
                  </h4>
                  {ARMOR_CATALOG.filter((ca) => !progress.armorsOwned.some((oa) => oa.id === ca.id)).map((ca) => {
                    const price =
                      ca.rarity === 'Ancestral'
                        ? 420
                        : ca.rarity === 'Lendária'
                        ? 280
                        : ca.rarity === 'Épica'
                        ? 210
                        : ca.rarity === 'Rara'
                        ? 140
                        : 80;
                    return (
                      <div
                        key={ca.id}
                        className="rounded-md border border-slate-700 bg-slate-900/80 p-3 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-sm font-semibold text-slate-100">
                            {ca.name} <span className="text-xs text-amber-300">({ca.setName})</span>
                          </div>
                          <p className="text-xs text-slate-400">
                            DEF +{ca.defenseBonus} · HP +{ca.hpBonus} · EN +{ca.energyBonus} · Preço: {price} moedas
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={progress.coins < price}
                          onClick={() => onForgeArmor(ca.id, price)}
                          className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-xs font-semibold text-slate-950 cursor-pointer whitespace-nowrap"
                        >
                          Forjar ({price}m)
                        </button>
                      </div>
                    );
                  })}
                </section>
              </div>
            </div>
          )}

          {tab === 'attributes' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Attributes */}
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h3 className="text-sm font-bold text-slate-100">Distribuição de Atributos</h3>
                  <span className="text-xs font-semibold text-amber-300 font-mono-num">
                    Pontos disponíveis: {remainingPts}
                  </span>
                </div>

                {(
                  [
                    { key: 'strength', label: 'Força', desc: 'Aumenta dano físico e impacto dos golpes.' },
                    { key: 'agility', label: 'Agilidade', desc: 'Aumenta velocidade, esquiva e chance crítica.' },
                    { key: 'vitality', label: 'Vitalidade', desc: 'Aumenta Vida máxima e Defesa.' },
                    { key: 'energy', label: 'Energia', desc: 'Aumenta Energia máxima e poder arcano.' },
                    {
                      key: 'luck',
                      label: 'Sorte',
                      desc: 'Melhora a chance de loot, raridade das armas, drops de armadura e moedas.',
                    },
                  ] as const
                ).map((attr) => {
                  const baseVal = attr.key === 'luck' ? progress.attributes.luck ?? 5 : progress.attributes[attr.key];
                  const draftVal = attr.key === 'luck' ? draftAttrs.luck ?? baseVal : draftAttrs[attr.key];
                  return (
                    <div
                      key={attr.key}
                      className="flex items-center justify-between gap-3 rounded-md border border-slate-800 bg-slate-900/70 p-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-slate-100">{attr.label}</div>
                        <div className="text-xs text-slate-400">{attr.desc}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => adjustDraft(attr.key, -1)}
                          disabled={draftVal <= baseVal}
                          className="h-7 w-7 rounded border border-slate-700 bg-slate-800 text-slate-200 disabled:opacity-30 cursor-pointer"
                        >
                          -
                        </button>
                        <span
                          data-testid={`attr-val-${attr.key}`}
                          className="w-8 text-center font-mono-num font-bold text-slate-100"
                        >
                          {draftVal}
                        </span>
                        <button
                          type="button"
                          data-testid={`attr-inc-${attr.key}`}
                          onClick={() => adjustDraft(attr.key, 1)}
                          disabled={remainingPts <= 0}
                          className="h-7 w-7 rounded border border-slate-700 bg-red-600 text-white disabled:opacity-30 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Live Preview Box */}
                <div className="rounded-md border border-slate-700/80 bg-slate-950/70 p-3 grid grid-cols-2 gap-2 text-xs font-mono-num">
                  <div>
                    Vida Máx: <span className="text-slate-100">{currentStats.maxHp}</span>
                    {previewStats.maxHp > currentStats.maxHp && (
                      <span className="text-emerald-400"> → {previewStats.maxHp}</span>
                    )}
                  </div>
                  <div>
                    Energia Máx: <span className="text-slate-100">{currentStats.maxEnergy}</span>
                    {previewStats.maxEnergy > currentStats.maxEnergy && (
                      <span className="text-sky-400"> → {previewStats.maxEnergy}</span>
                    )}
                  </div>
                  <div>
                    Ataque: <span className="text-slate-100">{currentStats.attackPower}</span>
                    {previewStats.attackPower > currentStats.attackPower && (
                      <span className="text-amber-300"> → {previewStats.attackPower}</span>
                    )}
                  </div>
                  <div>
                    Crítico: <span className="text-slate-100">{Math.round(currentStats.critChance * 100)}%</span>
                    {previewStats.critChance > currentStats.critChance && (
                      <span className="text-amber-300"> → {Math.round(previewStats.critChance * 100)}%</span>
                    )}
                  </div>
                  <div className="col-span-2">
                    Bônus de Loot (Sorte):{' '}
                    <span className="text-amber-300">+{currentStats.lootLuckBonusPct}%</span>
                    {previewStats.lootLuckBonusPct > currentStats.lootLuckBonusPct && (
                      <span className="text-emerald-400"> → +{previewStats.lootLuckBonusPct}%</span>
                    )}
                  </div>
                </div>

                {spentDraft > 0 && (
                  <button
                    type="button"
                    onClick={() => onConfirmAttributes(draftAttrs, spentDraft)}
                    className="w-full py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-sm font-semibold cursor-pointer"
                  >
                    Confirmar Distribuição ({spentDraft} pontos)
                  </button>
                )}
              </section>

              {/* 7 Classes & Skill Tree */}
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h3 className="text-sm font-bold text-slate-100">Estilos de Classe & Habilidades</h3>
                  <span className="text-xs font-semibold text-sky-300 font-mono-num">
                    Pontos de Habilidade: {progress.skillPoints}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {CLASSES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectClass(c.id)}
                      className={`px-2.5 py-1.5 rounded text-xs font-medium cursor-pointer ${
                        progress.activeClass === c.id
                          ? 'bg-red-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {c.id}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-400">
                  {CLASSES.find((c) => c.id === progress.activeClass)?.desc}
                </p>
                {(() => {
                  const sigId = getClassSignatureWeaponId(progress.activeClass);
                  const sigWeapon = WEAPON_CATALOG.find((w) => w.id === sigId) ?? WEAPON_CATALOG[0];
                  return (
                    <div className="rounded-md border border-slate-700/80 bg-slate-900/85 p-2.5 flex items-center gap-3">
                      <WeaponArtwork
                        weaponId={sigWeapon.id}
                        category={sigWeapon.category}
                        className="h-9 w-9 shrink-0 rounded border border-slate-700 bg-slate-950/80 p-1"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-100 truncate">
                          Arma da Classe: <span className="text-amber-300">{sigWeapon.name}</span> ({sigWeapon.category})
                        </div>
                        <p className="text-[11px] text-slate-400">
                          Ao selecionar uma classe, sua arma assinatura é equipada nas mãos de Deoor (você continua livre para equipar qualquer outra arma no Inventário).
                        </p>
                      </div>
                    </div>
                  );
                })()}

                <div className="space-y-2">
                  {progress.classSkills.map((sk) => (
                    <div
                      key={sk.id}
                      className="rounded-md border border-slate-800 bg-slate-900/70 p-2.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-100">
                          {sk.name} <span className="text-slate-400 font-normal">· {sk.classId}</span>
                        </div>
                        <div className="text-xs text-slate-400">{sk.description}</div>
                      </div>
                      <button
                        type="button"
                        disabled={sk.unlocked || progress.skillPoints < sk.cost}
                        onClick={() => onUnlockSkill(sk.id)}
                        className={`px-3 py-1 rounded text-xs font-semibold whitespace-nowrap cursor-pointer ${
                          sk.unlocked
                            ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/40'
                            : 'bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white'
                        }`}
                      >
                        {sk.unlocked ? 'Ativa' : `Desbloquear (${sk.cost})`}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === 'mastery' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {WEAPON_CATEGORIES.map((cat) => {
                const m = progress.masteries[cat];
                const pct = Math.min(100, Math.round((m.xp / Math.max(1, m.xpToNext)) * 100));
                return (
                  <div key={cat} className="rounded-md border border-slate-800 bg-slate-900/75 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-100">{cat}</span>
                      <span className="text-xs font-mono-num text-amber-300">
                        Maestria Nv.{m.level} {m.awakened ? '· DESPERTA' : ''}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded bg-slate-800 overflow-hidden">
                      <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="text-xs text-slate-400 font-mono-num">
                      XP: {m.xp} / {m.xpToNext} · Bônus de dano: +{Math.round((m.level - 1) * 8 + (m.awakened ? 25 : 0))}%
                    </div>
                    <div className="text-xs text-slate-300">
                      Passivas: {m.unlockedPassives.length > 0 ? m.unlockedPassives.join(' · ') : 'Nível 2 desbloqueia Fio Afiado'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'powers' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="space-y-3">
                <h3 className="text-sm font-bold text-slate-100 border-b border-slate-800 pb-2">
                  Stands — Invocar [Q] · Atacar [R] · Ultimate [T]
                </h3>
                {progress.stands.map((s) => {
                  const archId: StandArchetypeId = s.archetypeId ?? 'caos';
                  return (
                    <div
                      key={s.id}
                      className="rounded-md border border-slate-800 bg-slate-900/75 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <StandPreviewCanvas archetypeId={archId} unlocked={s.unlocked} />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-rose-300">
                            {s.name} <span className="text-xs text-slate-400 font-normal">· {s.archetype}</span>
                          </div>
                          <p className="text-xs text-slate-300 mt-0.5">{s.description}</p>
                          {s.skillName && (
                            <p className="text-[11px] text-sky-300 mt-0.5">
                              Golpe [R]: {s.skillName} — {s.skillDesc}
                            </p>
                          )}
                          <p className="text-[11px] text-amber-300 mt-0.5">
                            Ultimate [T]: {s.ultimateName} — {s.ultimateDesc}
                          </p>
                        </div>
                      </div>
                      {s.unlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectStand(s.id)}
                          className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                            progress.activeStandId === s.id
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                          }`}
                        >
                          {progress.activeStandId === s.id ? 'Equipado' : 'Equipar'}
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                          Bloqueado (Altar / Templo)
                        </span>
                      )}
                    </div>
                  );
                })}
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-bold text-slate-100 border-b border-slate-800 pb-2">
                  Frutas Sobrenaturais [E] (Dungeons Dedicadas)
                </h3>
                {progress.fruits.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-md border border-slate-800 bg-slate-900/75 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-orange-300">
                        {f.name} <span className="text-xs text-slate-400 font-normal">· {f.element}</span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">
                        Habilidade: {f.abilityName} — {f.abilityDesc}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Dungeon: {f.dungeonName} — {f.rumor}
                      </p>
                    </div>
                    {f.unlocked ? (
                      <button
                        type="button"
                        onClick={() => onSelectFruit(f.id)}
                        className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer whitespace-nowrap ${
                          progress.activeFruitId === f.id
                            ? 'bg-orange-600 text-white'
                            : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                        }`}
                      >
                        {progress.activeFruitId === f.id ? 'Equipada' : 'Equipar'}
                      </button>
                    ) : (
                      <span className="text-xs text-amber-400/80 whitespace-nowrap">Vença a Dungeon</span>
                    )}
                  </div>
                ))}
              </section>
            </div>
          )}

          {tab === 'quests' && (
            <QuestsPanel
              progress={progress}
              onAcceptQuest={onAcceptQuest}
              onAbandonQuest={onAbandonQuest}
              onTrackQuest={onTrackQuest}
              onCompleteQuest={onCompleteQuest}
              onMarkQuestOnMap={onMarkQuestOnMap}
            />
          )}

          {tab === 'map' && (
            <InteractiveMapPanel
              progress={progress}
              hud={hud}
              onFastTravel={onFastTravel}
              onPinDestination={onPinMapTarget}
              onCloseModal={onClose}
            />
          )}
        </div>
      </div>
    </div>
  );
};

const StandPreviewCanvas: React.FC<{ archetypeId: StandArchetypeId; unlocked: boolean }> = ({
  archetypeId,
  unlocked,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let frame = 1;
    const draw = () => {
      if (ref.current) {
        drawStandPreviewToCanvas(ref.current, archetypeId, frame);
      }
    };
    draw();
    const id = window.setInterval(() => {
      frame = frame === 1 ? 2 : frame === 2 ? 3 : 1;
      draw();
    }, 550);
    return () => window.clearInterval(id);
  }, [archetypeId]);

  return (
    <canvas
      ref={ref}
      width={72}
      height={72}
      data-testid={`stand-preview-${archetypeId}`}
      className={`h-16 w-16 shrink-0 rounded border border-purple-500/40 bg-slate-950/90 ${
        unlocked ? '' : 'opacity-65'
      }`}
    />
  );
};
