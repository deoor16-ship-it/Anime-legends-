import React, { useMemo, useState } from 'react';
import { Lock, Sparkles, TrendingUp, Zap } from 'lucide-react';
import {
  CLASS_DISPLAY_LABELS,
  canUnlockOrUpgradeSkill,
  computePassiveSkillBonuses,
  computeSkillPowerMultiplier,
  getClassSkillTree,
  getEquippedActiveSkills,
  getSkillRank,
} from '../data/skills';
import { CombatClassId, PlayerProgressState, SkillTreeNodeDef } from '../types/game';
import { SkillIconSvg } from './SkillIconSvg';

interface SkillTreePanelProps {
  progress: PlayerProgressState;
  onUnlockOrUpgradeSkill: (skillId: string) => void;
  onSelectClass: (cls: CombatClassId) => void;
}

const FOCUS_CLASSES: CombatClassId[] = [
  'Guardião',
  'Atirador',
  'Arcanista',
  'Espadachim',
  'Berserker',
  'Assassino',
  'Invocador',
];

export const SkillTreePanel: React.FC<SkillTreePanelProps> = ({
  progress,
  onUnlockOrUpgradeSkill,
  onSelectClass,
}) => {
  const [viewedClass, setViewedClass] = useState<CombatClassId>(progress.activeClass);
  const [kindFilter, setKindFilter] = useState<'all' | 'active' | 'passive'>('all');

  const treeNodes = useMemo(() => getClassSkillTree(viewedClass), [viewedClass]);
  const [selectedSkillId, setSelectedSkillId] = useState<string>(treeNodes[0]?.id ?? '');

  const activeNode =
    treeNodes.find((n) => n.id === selectedSkillId) ?? treeNodes[0] ?? null;

  const filteredNodes = useMemo(
    () =>
      treeNodes.filter((n) =>
        kindFilter === 'all' ? true : n.kind === kindFilter
      ),
    [treeNodes, kindFilter]
  );

  const tierGroups = useMemo(() => {
    const groups: Record<1 | 2 | 3, SkillTreeNodeDef[]> = { 1: [], 2: [], 3: [] };
    for (const node of filteredNodes) {
      groups[node.tier].push(node);
    }
    return groups;
  }, [filteredNodes]);

  const passiveSummary = useMemo(
    () => computePassiveSkillBonuses({ skillRanks: progress.skillRanks, activeClass: viewedClass }),
    [progress.skillRanks, viewedClass]
  );

  const equippedActive = useMemo(
    () => getEquippedActiveSkills(progress, {}),
    [progress]
  );

  const activeRank = activeNode ? getSkillRank(progress, activeNode.id) : 0;
  const activeCheck = activeNode
    ? canUnlockOrUpgradeSkill(progress, activeNode.id)
    : { allowed: false, reason: '' };

  const activePrereq = activeNode?.prerequisiteId
    ? treeNodes.find((n) => n.id === activeNode.prerequisiteId)
    : undefined;

  const isViewingCurrentClass = viewedClass === progress.activeClass;

  return (
    <div className="space-y-4">
      {/* Top Ornate Banner: Class Switcher & Skill Points */}
      <div className="rounded-xl border border-[#d4af37]/50 bg-gradient-to-r from-[#091024] via-[#111e42] to-[#091024] p-3 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {FOCUS_CLASSES.map((cls) => {
              const isSelected = viewedClass === cls;
              const isActiveHeroClass = progress.activeClass === cls;
              return (
                <button
                  key={cls}
                  type="button"
                  data-testid={`skill-class-${cls}`}
                  onClick={() => {
                    setViewedClass(cls);
                    const first = getClassSkillTree(cls)[0];
                    if (first) setSelectedSkillId(first.id);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'border-[#facc15] bg-gradient-to-b from-[#1e3a8a] to-[#0f1f4b] text-[#fefce8] shadow-[0_0_12px_rgba(56,189,248,0.35)]'
                      : 'border-[#5c3720]/80 bg-[#0b132b]/90 text-slate-300 hover:border-[#38bdf8]/60 hover:text-white'
                  }`}
                >
                  <span>{CLASS_DISPLAY_LABELS[cls]}</span>
                  {isActiveHeroClass && (
                    <span className="h-2 w-2 rounded-full bg-[#38bdf8] shadow-[0_0_6px_#38bdf8]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {!isViewingCurrentClass && (
              <button
                type="button"
                onClick={() => onSelectClass(viewedClass)}
                className="px-2.5 py-1.5 rounded-lg border border-[#38bdf8]/60 bg-[#0e2a4d] hover:bg-[#153e70] text-xs font-bold text-[#fefce8] cursor-pointer"
              >
                Ativar Classe {CLASS_DISPLAY_LABELS[viewedClass]}
              </button>
            )}
            <div
              data-testid="skill-points-badge"
              className="flex items-center gap-1.5 rounded-lg border border-[#d4af37]/75 bg-[#2a190c]/85 px-3 py-1.5 text-xs font-extrabold text-[#fef08a] font-mono-num"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#facc15]" />
              Pontos: {progress.skillPoints}
            </div>
          </div>
        </div>

        {/* Sub-filters + Active HUD Bar Preview */}
        <div className="mt-2.5 pt-2.5 border-t border-[#d4af37]/20 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Todas' },
                { id: 'active', label: 'Ativas (HUD)' },
                { id: 'passive', label: 'Passivas' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setKindFilter(f.id)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  kindFilter === f.id
                    ? 'bg-[#38bdf8]/25 border border-[#38bdf8] text-[#e0f2fe]'
                    : 'bg-[#080f22] border border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-[#fefce8]/90">
            <span className="text-amber-300 font-semibold">Slots em Combate:</span>
            {equippedActive.length === 0 ? (
              <span className="text-slate-400 italic">Desbloqueie 1 skill ativa</span>
            ) : (
              equippedActive.map((slot) => (
                <span
                  key={slot.skillId}
                  className="inline-flex items-center gap-1 rounded border border-[#38bdf8]/50 bg-[#0d1c3d] px-2 py-0.5 font-mono-num text-[10px]"
                >
                  <span className="text-[#facc15] font-bold">[{slot.keyLabel}]</span>
                  <span className="truncate max-w-[92px]">{slot.name}</span>
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Main Split: Tree Tiers (Left) + Ornate Detail Inspector (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Skill Tree Graph Column */}
        <div className="lg:col-span-7 space-y-3">
          {([1, 2, 3] as const).map((tier) => {
            const nodes = tierGroups[tier];
            if (nodes.length === 0) return null;
            return (
              <div
                key={tier}
                className="relative rounded-xl border border-[#5c3720] bg-[#0b1329]/90 p-3 shadow-inner"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#d4af37]">
                    Patamar {tier === 1 ? 'I · Fundamento' : tier === 2 ? 'II · Especialização' : 'III · Técnica Suprema'}
                  </span>
                  <span className="text-[10px] text-sky-300/80">
                    {tier === 1 ? 'Nível 1+' : tier === 2 ? 'Nível 2–3+' : 'Nível 4+'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {nodes.map((node) => {
                    const rank = getSkillRank(progress, node.id);
                    const isSelected = activeNode?.id === node.id;
                    const check = canUnlockOrUpgradeSkill(progress, node.id);
                    const prereqMet =
                      !node.prerequisiteId ||
                      getSkillRank(progress, node.prerequisiteId) > 0;
                    const levelMet = progress.level >= node.requiredLevel;
                    const isMax = rank >= node.maxRank;

                    return (
                      <button
                        key={node.id}
                        type="button"
                        data-testid={`skill-node-${node.id}`}
                        onClick={() => setSelectedSkillId(node.id)}
                        className={`group relative rounded-xl border p-2.5 text-left transition-all cursor-pointer flex items-center gap-3 ${
                          isSelected
                            ? 'border-[#facc15] bg-gradient-to-br from-[#162a5c] to-[#0d193a] shadow-[0_0_16px_rgba(250,204,21,0.22)]'
                            : rank > 0
                            ? 'border-[#38bdf8]/65 bg-[#101e40]/90 hover:border-[#facc15]/80'
                            : 'border-[#473323] bg-[#090f20]/90 hover:border-[#38bdf8]/45'
                        }`}
                      >
                        <div
                          className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 bg-[#070c1a]"
                          style={{
                            borderColor: rank > 0 ? node.primaryColor : '#3b2c20',
                            boxShadow: rank > 0 ? `0 0 12px ${node.primaryColor}45` : undefined,
                          }}
                        >
                          <SkillIconSvg
                            kind={node.icon}
                            primaryColor={node.primaryColor}
                            secondaryColor={node.secondaryColor}
                            className={`h-7 w-7 ${rank === 0 && (!prereqMet || !levelMet) ? 'opacity-45' : ''}`}
                          />
                          {rank === 0 && (!prereqMet || !levelMet) && (
                            <Lock className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full bg-[#091024] p-0.5 text-amber-400 border border-amber-500/60" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-[#fefce8] truncate">
                              {node.name}
                            </span>
                            <span
                              className={`text-[10px] font-mono-num font-extrabold shrink-0 ${
                                isMax
                                  ? 'text-emerald-300'
                                  : rank > 0
                                  ? 'text-[#38bdf8]'
                                  : 'text-slate-400'
                              }`}
                            >
                              {rank}/{node.maxRank}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5 text-[10px]">
                            <span
                              className={`font-semibold ${
                                node.kind === 'active' ? 'text-amber-300' : 'text-sky-300'
                              }`}
                            >
                              {node.kind === 'active' ? 'Ativa' : 'Passiva'}
                            </span>
                            <span className="text-slate-500">·</span>
                            <span className="text-slate-300 truncate">{node.branch}</span>
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[10px] font-mono-num">
                            <span className={levelMet ? 'text-slate-400' : 'text-rose-400'}>
                              Req. Nv.{node.requiredLevel}
                            </span>
                            {check.allowed && (
                              <span className="text-[#facc15] font-bold">
                                {rank === 0 ? 'Disponível' : 'Evoluir ↑'}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Inspector Card + Passive Mastery Summary */}
        <div className="lg:col-span-5 space-y-3">
          {activeNode && (
            <div className="rounded-xl border-2 border-[#d4af37]/65 bg-gradient-to-b from-[#111e42] to-[#081024] p-4 shadow-xl space-y-3">
              <div className="flex items-start gap-3">
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 bg-[#070d1e]"
                  style={{
                    borderColor: activeNode.primaryColor,
                    boxShadow: `0 0 16px ${activeNode.primaryColor}55`,
                  }}
                >
                  <SkillIconSvg
                    kind={activeNode.icon}
                    primaryColor={activeNode.primaryColor}
                    secondaryColor={activeNode.secondaryColor}
                    className="h-8 w-8"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold font-display text-[#fefce8] truncate">
                      {activeNode.name}
                    </h3>
                    <span className="rounded border border-[#d4af37]/60 bg-[#2c1b0c] px-2 py-0.5 text-[11px] font-mono-num font-bold text-[#fde047]">
                      Nv. {activeRank}/{activeNode.maxRank}
                    </span>
                  </div>
                  <p className="text-xs text-[#38bdf8] font-semibold mt-0.5">
                    {activeNode.kind === 'active' ? 'Habilidade Ativa de Combate' : 'Passiva Permanente'} · {activeNode.branch}
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#fefce8]/90 leading-relaxed">
                {activeNode.description}
              </p>

              {/* Combat Stats Grid */}
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#38bdf8]/30 bg-[#070c1b]/85 p-2.5 text-xs font-mono-num">
                <div>
                  <span className="text-slate-400 block text-[10px]">Custo de Energia</span>
                  <span className="text-cyan-300 font-bold flex items-center gap-1">
                    <Zap className="h-3 w-3" />
                    {activeNode.kind === 'active' ? `${activeNode.energyCost} SP` : 'Passiva (0 SP)'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Recarga</span>
                  <span className="text-amber-300 font-bold">
                    {activeNode.kind === 'active' ? `${activeNode.cooldownSec.toFixed(1)}s` : 'Sempre ativa'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">
                    {activeNode.kind === 'active' ? 'Multiplicador Atual' : 'Bônus Atual'}
                  </span>
                  <span className="text-emerald-300 font-bold">
                    {activeNode.kind === 'active'
                      ? `${Math.round(computeSkillPowerMultiplier(activeNode, Math.max(1, activeRank)) * 100)}%`
                      : activeRank > 0
                      ? `+${Math.round(
                          (activeNode.passiveBonusPerRank ?? 0) *
                            activeRank *
                            (activeNode.passiveBonusType === 'defense' ? 1 : 100)
                        )}${activeNode.passiveBonusType === 'defense' ? ' DEF' : '%'}`
                      : 'Bloqueada'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Requisito</span>
                  <span className={progress.level >= activeNode.requiredLevel ? 'text-slate-100 font-bold' : 'text-rose-400 font-bold'}>
                    Herói Nv.{activeNode.requiredLevel}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-[#5c3720] bg-[#1a110b]/70 px-3 py-2 text-xs text-amber-100">
                <strong className="text-[#facc15]">Efeito:</strong> {activeNode.effectLabel}
                {activePrereq && (
                  <div className="mt-1 text-[11px] text-sky-300">
                    Pré-requisito: {activePrereq.name} (Nv.1)
                  </div>
                )}
              </div>

              {activeRank < activeNode.maxRank ? (
                <button
                  type="button"
                  data-testid={activeRank === 0 ? 'skill-unlock-btn' : 'skill-upgrade-btn'}
                  disabled={!activeCheck.allowed}
                  onClick={() => onUnlockOrUpgradeSkill(activeNode.id)}
                  className="w-full py-2.5 rounded-lg border border-[#facc15]/80 bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#0284c7] hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-extrabold uppercase tracking-wider text-[#fefce8] shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <TrendingUp className="h-4 w-4 text-[#fde047]" />
                  {activeRank === 0
                    ? `Desbloquear Habilidade (1 Ponto)`
                    : `Evoluir para Nível ${activeRank + 1} (1 Ponto)`}
                </button>
              ) : (
                <div className="w-full py-2 rounded-lg border border-emerald-400/50 bg-emerald-950/50 text-center text-xs font-bold text-emerald-300">
                  Habilidade no Nível Máximo!
                </div>
              )}

              {!activeCheck.allowed && activeCheck.reason && activeRank < activeNode.maxRank && (
                <p className="text-center text-[11px] text-rose-300 font-medium">
                  {activeCheck.reason}
                </p>
              )}
            </div>
          )}

          {/* Passive Class Total Summary */}
          <div className="rounded-xl border border-[#5c3720] bg-[#0a1122]/90 p-3 space-y-1.5 text-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#d4af37]">
              Bônus Passivos Ativos ({CLASS_DISPLAY_LABELS[viewedClass]})
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-mono-num text-[11px] text-slate-200">
              <div>Dano: +{Math.round(passiveSummary.damageMultBonus * 100)}%</div>
              <div>Defesa: +{passiveSummary.defenseBonus}</div>
              <div>Crítico: +{Math.round(passiveSummary.critBonus * 100)}%</div>
              <div>Redução Custo SP: -{Math.round(passiveSummary.energyCostReduction * 100)}%</div>
              <div>Velocidade: +{Math.round(passiveSummary.speedMultBonus * 100)}%</div>
              <div>Poder Stand: +{Math.round(passiveSummary.standPowerBonus * 100)}%</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
