import React, { useMemo, useState } from 'react';
import { CheckCircle2, Compass, Coins, MapPin, Star, Trash2 } from 'lucide-react';
import { ARMOR_CATALOG, WEAPON_CATALOG } from '../data/items';
import { getEffectiveTrackedQuest, isQuestReadyToTurnIn } from '../data/progression';
import { PORTRAITS } from '../data/quests';
import { buildEldoriaWorld } from '../game/world/EldoriaMap';
import { resolveQuestMapDestination } from '../game/world/WorldMapProjection';
import { NpcId, PlayerProgressState, QuestData } from '../types/game';

type QuestFilterTab = 'main' | 'side' | 'available' | 'completed';

interface QuestsPanelProps {
  progress: PlayerProgressState;
  onAcceptQuest: (questId: string) => void;
  onAbandonQuest: (questId: string) => void;
  onTrackQuest: (questId: string) => void;
  onCompleteQuest: (questId: string) => void;
  onMarkQuestOnMap: (questId: string) => void;
}

const NPC_DISPLAY_NAMES: Record<NpcId, string> = {
  lyra: 'Lyra, Exploradora',
  borin: 'Ferreiro Borin',
  eron: 'Pesquisador Eron',
  explorer: 'Kael, Batedor',
  manifestation: 'Eco do Núcleo',
};

export const QuestsPanel: React.FC<QuestsPanelProps> = ({
  progress,
  onAcceptQuest,
  onAbandonQuest,
  onTrackQuest,
  onCompleteQuest,
  onMarkQuestOnMap,
}) => {
  const [filterTab, setFilterTab] = useState<QuestFilterTab>('main');
  const effectiveTracked = getEffectiveTrackedQuest(progress);
  const worldData = useMemo(() => buildEldoriaWorld(), []);

  const filteredQuests = useMemo(() => {
    return progress.quests.filter((q) => {
      if (filterTab === 'completed') return q.status === 'completed';
      if (filterTab === 'available') return q.status === 'available';
      if (filterTab === 'main') return q.category === 'Principal' && q.status !== 'completed';
      return (q.category === 'Secundária' || q.category === 'Dungeon') && q.status !== 'completed';
    });
  }, [progress.quests, filterTab]);

  const [selectedQuestId, setSelectedQuestId] = useState<string>(
    effectiveTracked?.id ?? progress.quests[0]?.id ?? ''
  );

  const activeQuest: QuestData | null =
    filteredQuests.find((q) => q.id === selectedQuestId) ??
    filteredQuests[0] ??
    progress.quests.find((q) => q.id === selectedQuestId) ??
    null;

  const isTracked = activeQuest ? effectiveTracked?.id === activeQuest.id : false;
  const readyToComplete = activeQuest ? isQuestReadyToTurnIn(activeQuest) : false;
  const questMapDest = activeQuest ? resolveQuestMapDestination(activeQuest, worldData) : null;

  return (
    <div className="space-y-3">
      {/* Category Bar */}
      <div className="rounded-xl border border-[#5c3720] bg-[#0a1329]/95 p-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'main', label: 'História Principal' },
              { id: 'side', label: 'Missões Secundárias' },
              { id: 'available', label: 'Disponíveis' },
              { id: 'completed', label: 'Concluídas' },
            ] as const
          ).map((t) => {
            const count = progress.quests.filter((q) => {
              if (t.id === 'completed') return q.status === 'completed';
              if (t.id === 'available') return q.status === 'available';
              if (t.id === 'main') return q.category === 'Principal' && q.status !== 'completed';
              return (q.category === 'Secundária' || q.category === 'Dungeon') && q.status !== 'completed';
            }).length;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`quest-cat-${t.id}`}
                onClick={() => setFilterTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  filterTab === t.id
                    ? 'bg-gradient-to-b from-[#d97706] to-[#b45309] text-[#fefce8] border border-[#fde047]'
                    : 'bg-[#081022] text-slate-300 border border-slate-700 hover:border-[#38bdf8]/60'
                }`}
              >
                <span>{t.label}</span>
                <span className="font-mono-num text-[10px] opacity-80">({count})</span>
              </button>
            );
          })}
        </div>

        {effectiveTracked && (
          <div className="text-[11px] text-amber-200 flex items-center gap-1.5 px-2">
            <Star className="h-3.5 w-3.5 text-[#facc15] fill-[#facc15]" />
            <span>HUD: {effectiveTracked.title}</span>
          </div>
        )}
      </div>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Quest List */}
        <div className="lg:col-span-5 space-y-2 max-h-[380px] overflow-y-auto rpg-scroll pr-1">
          {filteredQuests.length === 0 ? (
            <div className="rounded-xl border border-slate-700/70 bg-[#091024]/80 p-5 text-center text-xs text-slate-400">
              Nenhuma missão nesta categoria no momento.
            </div>
          ) : (
            filteredQuests.map((q) => {
              const isSel = activeQuest?.id === q.id;
              const tracked = effectiveTracked?.id === q.id;
              const ready = isQuestReadyToTurnIn(q);
              return (
                <button
                  key={q.id}
                  type="button"
                  data-testid={`quest-row-${q.id}`}
                  onClick={() => setSelectedQuestId(q.id)}
                  className={`w-full rounded-xl border p-3 text-left transition-all cursor-pointer space-y-1.5 ${
                    isSel
                      ? 'border-[#facc15] bg-gradient-to-r from-[#172b5f] to-[#0c1836] shadow-[0_0_14px_rgba(250,204,21,0.2)]'
                      : 'border-[#5c3720] bg-[#0a1226]/90 hover:border-[#38bdf8]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#fefce8] truncate flex items-center gap-1.5">
                      {tracked && <Star className="h-3.5 w-3.5 text-[#facc15] fill-[#facc15] shrink-0" />}
                      {q.title}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                        q.status === 'completed'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                          : ready
                          ? 'bg-amber-950 text-amber-200 border border-amber-400/60'
                          : q.status === 'active'
                          ? 'bg-sky-950 text-sky-200 border border-sky-400/40'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {q.status === 'completed'
                        ? 'Concluída'
                        : ready
                        ? 'Pronta!'
                        : q.status === 'active'
                        ? 'Ativa'
                        : 'Disponível'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>{NPC_DISPLAY_NAMES[q.giver]}</span>
                    <span className="font-mono-num text-amber-300">+{q.rewards.xp} XP · +{q.rewards.coins}m</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Quest Detail Card */}
        <div className="lg:col-span-7">
          {activeQuest && (
            <div
              data-testid="quest-detail-card"
              className="rounded-xl border-2 border-[#d4af37]/65 bg-gradient-to-b from-[#111e42] to-[#081024] p-4 shadow-xl space-y-4"
            >
              <div className="flex items-start gap-3">
                <img
                  src={getNpcPortrait(activeQuest.giver)}
                  alt={NPC_DISPLAY_NAMES[activeQuest.giver]}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-xl border-2 border-[#d4af37]/70 object-cover shrink-0 bg-[#070b18]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold font-display text-[#fefce8]">
                      {activeQuest.title}
                    </h3>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border border-[#38bdf8]/50 bg-[#0a1b3d] text-[#bae6fd]">
                      {activeQuest.category === 'Principal' ? 'História Principal' : activeQuest.category}
                    </span>
                  </div>
                  <p className="text-xs text-[#facc15] font-semibold mt-0.5">
                    NPC Responsável: {NPC_DISPLAY_NAMES[activeQuest.giver]}
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#fefce8]/90 leading-relaxed rounded-lg border border-[#5c3720]/70 bg-[#090f20]/80 p-3">
                {activeQuest.summary}
              </p>

              {/* Objectives */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#d4af37]">
                  Objetivos
                </div>
                {activeQuest.objectives.map((o) => {
                  const pct = Math.min(100, Math.round((o.current / Math.max(1, o.required)) * 100));
                  const done = o.current >= o.required;
                  return (
                    <div
                      key={o.id}
                      className="rounded-lg border border-slate-700/80 bg-[#070d1e] p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className={done ? 'text-emerald-300 font-semibold' : 'text-slate-100'}>
                          {done ? '✓ ' : '• '}
                          {o.description}
                        </span>
                        <span className="font-mono-num font-bold text-[#38bdf8]">
                          {o.current}/{o.required}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            done ? 'bg-emerald-400' : 'bg-gradient-to-r from-[#38bdf8] to-[#facc15]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Rewards */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#d4af37]">
                  Recompensas
                </div>
                <div className="flex flex-wrap gap-2 text-xs font-mono-num">
                  <span className="rounded-lg border border-[#38bdf8]/50 bg-[#0b1b3d] px-2.5 py-1 text-cyan-200 font-bold">
                    +{activeQuest.rewards.xp} XP
                  </span>
                  <span className="rounded-lg border border-[#d4af37]/60 bg-[#2a190a] px-2.5 py-1 text-amber-200 font-bold flex items-center gap-1">
                    <Coins className="h-3.5 w-3.5 text-[#facc15]" />
                    +{activeQuest.rewards.coins} Moedas
                  </span>
                  {activeQuest.rewards.unlockSkillPoint && (
                    <span className="rounded-lg border border-purple-400/50 bg-purple-950/60 px-2.5 py-1 text-purple-200 font-bold">
                      +{activeQuest.rewards.unlockSkillPoint} Ponto de Habilidade
                    </span>
                  )}
                  {activeQuest.rewards.items?.map((itemId) => (
                    <span
                      key={itemId}
                      className="rounded-lg border border-emerald-400/50 bg-emerald-950/60 px-2.5 py-1 text-emerald-200 font-semibold"
                    >
                      {resolveRewardItemName(itemId)}
                    </span>
                  ))}
                  {activeQuest.rewards.unlockFeature && (
                    <span className="rounded-lg border border-amber-300/50 bg-[#1c132b] px-2.5 py-1 text-amber-200 font-semibold">
                      {activeQuest.rewards.unlockFeature}
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {activeQuest.status === 'available' && (
                  <button
                    type="button"
                    data-testid="quest-accept-btn"
                    onClick={() => onAcceptQuest(activeQuest.id)}
                    className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-[#1d4ed8] to-[#0284c7] hover:brightness-110 text-xs font-bold text-white cursor-pointer"
                  >
                    Aceitar Missão
                  </button>
                )}

                {activeQuest.status === 'active' && !isTracked && (
                  <button
                    type="button"
                    data-testid="quest-track-btn"
                    onClick={() => onTrackQuest(activeQuest.id)}
                    className="px-3.5 py-2 rounded-lg border border-[#facc15]/80 bg-[#2b1a0b] hover:bg-[#3d2510] text-xs font-bold text-[#fde047] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    Acompanhar na HUD
                  </button>
                )}

                {activeQuest.status === 'active' && readyToComplete && (
                  <button
                    type="button"
                    data-testid="quest-complete-btn"
                    onClick={() => onCompleteQuest(activeQuest.id)}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Concluir & Receber
                  </button>
                )}

                {questMapDest && activeQuest.status !== 'completed' && (
                  <button
                    type="button"
                    data-testid="quest-mark-map-btn"
                    onClick={() => onMarkQuestOnMap(activeQuest.id)}
                    className="px-3.5 py-2 rounded-lg border border-[#38bdf8]/70 bg-[#0d254d] hover:bg-[#143770] text-xs font-bold text-[#e0f2fe] flex items-center gap-1.5 cursor-pointer"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#38bdf8]" />
                    Marcar Objetivo no Mapa
                  </button>
                )}

                {activeQuest.status === 'active' && activeQuest.abandonable && (
                  <button
                    type="button"
                    data-testid="quest-abandon-btn"
                    onClick={() => onAbandonQuest(activeQuest.id)}
                    className="px-3 py-2 rounded-lg border border-rose-500/60 bg-rose-950/60 hover:bg-rose-900 text-xs font-bold text-rose-200 flex items-center gap-1.5 cursor-pointer ml-auto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Abandonar
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

function getNpcPortrait(npc: NpcId): string {
  if (npc === 'lyra') return PORTRAITS.lyra;
  if (npc === 'borin') return PORTRAITS.borin;
  if (npc === 'eron') return PORTRAITS.eron;
  if (npc === 'explorer') return PORTRAITS.lyra;
  return PORTRAITS.deoor;
}

function resolveRewardItemName(itemId: string): string {
  const w = WEAPON_CATALOG.find((x) => x.id === itemId);
  if (w) return w.name;
  const a = ARMOR_CATALOG.find((x) => x.id === itemId);
  if (a) return a.name;
  if (itemId === 'pot_vida_menor') return 'Elixir Vital';
  return itemId;
}
