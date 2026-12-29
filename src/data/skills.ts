import {
  ActiveSkillHudSlot,
  CombatClassId,
  PlayerProgressState,
  SkillTreeNodeDef,
} from '../types/game';

export const CLASS_DISPLAY_LABELS: Record<CombatClassId, string> = {
  Guardião: 'Guardião',
  Atirador: 'Arqueiro',
  Arcanista: 'Arcanista',
  Espadachim: 'Espadachim',
  Berserker: 'Berserker',
  Assassino: 'Assassino',
  Invocador: 'Invocador',
};

export const CLASS_SKILL_TREE: SkillTreeNodeDef[] = [
  // ================= GUARDIÃO (Ataques físicos, Combos, Defesa, Investidas, Golpes de área) =================
  {
    id: 'grd_shield_bash',
    classId: 'Guardião',
    branch: 'Vanguarda & Investida',
    tier: 1,
    kind: 'active',
    icon: 'shield_bash',
    name: 'Golpe de Escudo',
    description: 'Avança golpeando com força física e atordoa os inimigos à frente.',
    requiredLevel: 1,
    maxRank: 5,
    energyCost: 16,
    cooldownSec: 4.0,
    basePowerMult: 1.55,
    perRankPowerMult: 0.22,
    effectLabel: 'Dano físico em cone + Repulsão + Choque breve',
    primaryColor: '#60a5fa',
    secondaryColor: '#fde047',
  },
  {
    id: 'grd_steel_stance',
    classId: 'Guardião',
    branch: 'Bastião Defensivo',
    tier: 1,
    kind: 'passive',
    icon: 'steel_stance',
    name: 'Postura de Aço',
    description: 'Fortalece a armadura e eleva a Defesa base permanentemente.',
    requiredLevel: 1,
    maxRank: 5,
    energyCost: 0,
    cooldownSec: 0,
    basePowerMult: 0,
    perRankPowerMult: 0,
    effectLabel: '+6 Defesa por nível da habilidade',
    primaryColor: '#38bdf8',
    secondaryColor: '#e2e8f0',
    passiveBonusType: 'defense',
    passiveBonusPerRank: 6,
  },
  {
    id: 'grd_combo_demolidor',
    classId: 'Guardião',
    branch: 'Maestria Física',
    tier: 2,
    kind: 'passive',
    icon: 'combo_strike',
    name: 'Combo Demolidor',
    description: 'Aumenta o dano físico contínuo e potencializa golpes de sequência.',
    requiredLevel: 2,
    prerequisiteId: 'grd_shield_bash',
    maxRank: 5,
    energyCost: 0,
    cooldownSec: 0,
    basePowerMult: 0,
    perRankPowerMult: 0,
    effectLabel: '+9% Dano Físico por nível',
    primaryColor: '#fbbf24',
    secondaryColor: '#f97316',
    passiveBonusType: 'damage',
    passiveBonusPerRank: 0.09,
  },
  {
    id: 'grd_investida_implacavel',
    classId: 'Guardião',
    branch: 'Vanguarda & Investida',
    tier: 2,
    kind: 'active',
    icon: 'unstoppable_charge',
    name: 'Investida Implacável',
    description: 'Carga blindada em linha reta que atravessa inimigos e concede proteção temporária.',
    requiredLevel: 2,
    prerequisiteId: 'grd_steel_stance',
    maxRank: 5,
    energyCost: 22,
    cooldownSec: 6.5,
    basePowerMult: 1.95,
    perRankPowerMult: 0.25,
    effectLabel: 'Investida veloz + Escudo temporário + Alto impacto',
    primaryColor: '#facc15',
    secondaryColor: '#38bdf8',
  },
  {
    id: 'grd_terremoto_egide',
    classId: 'Guardião',
    branch: 'Golpes de Área',
    tier: 3,
    kind: 'active',
    icon: 'aegis_quake',
    name: 'Terremoto da Égide',
    description: 'Esmaga o chão liberando múltiplas ondas sísmicas douradas ao redor de Deoor.',
    requiredLevel: 4,
    prerequisiteId: 'grd_investida_implacavel',
    maxRank: 5,
    energyCost: 30,
    cooldownSec: 9.0,
    basePowerMult: 2.6,
    perRankPowerMult: 0.35,
    effectLabel: 'Explosão em área 360° + Empurrão massivo',
    primaryColor: '#fbbf24',
    secondaryColor: '#fef08a',
  },

  // ================= ARQUEIRO / ATIRADOR (Flechas especiais, Múltiplos, Precisão, Mobilidade, Armadilhas) =================
  {
    id: 'arq_saraivada',
    classId: 'Atirador',
    branch: 'Ataques Múltiplos',
    tier: 1,
    kind: 'active',
    icon: 'multi_arrow',
    name: 'Saraivada Múltipla',
    description: 'Dispara 5 flechas velozes em leque com física balística real contra grupos.',
    requiredLevel: 1,
    maxRank: 5,
    energyCost: 16,
    cooldownSec: 4.0,
    basePowerMult: 1.35,
    perRankPowerMult: 0.2,
    effectLabel: '5 flechas em cone + Dano por flecha',
    primaryColor: '#4ade80',
    secondaryColor: '#bbf7d0',
  },
  {
    id: 'arq_olho_falcao',
    classId: 'Atirador',
    branch: 'Precisão Letal',
    tier: 1,
    kind: 'passive',
    icon: 'hawk_eye',
    name: 'Olho de Falcão',
    description: 'Aguça a pontaria, elevando chance crítica e precisão dos disparos.',
    requiredLevel: 1,
    maxRank: 5,
    energyCost: 0,
    cooldownSec: 0,
    basePowerMult: 0,
    perRankPowerMult: 0,
    effectLabel: '+5% Chance Crítica por nível',
    primaryColor: '#facc15',
    secondaryColor: '#4ade80',
    passiveBonusType: 'crit',
    passiveBonusPerRank: 0.05,
  },
  {
    id: 'arq_passo_vento',
    classId: 'Atirador',
    branch: 'Mobilidade',
    tier: 2,
    kind: 'passive',
    icon: 'wind_step',
    name: 'Passo do Vento',
    description: 'Aumenta velocidade de movimento e acelera a recuperação entre disparos.',
    requiredLevel: 2,
    prerequisiteId: 'arq_olho_falcao',
    maxRank: 5,
    energyCost: 0,
    cooldownSec: 0,
    basePowerMult: 0,
    perRankPowerMult: 0,
    effectLabel: '+7% Velocidade de Movimento por nível',
    primaryColor: '#38bdf8',
    secondaryColor: '#a7f3d0',
    passiveBonusType: 'speed',
    passiveBonusPerRank: 0.07,
  },
  {
    id: 'arq_armadilha',
    classId: 'Atirador',
    branch: 'Armadilhas',
    tier: 2,
    kind: 'active',
    icon: 'spike_trap',
    name: 'Armadilha de Espinhos',
    description: 'Posiciona uma armadilha tática no solo que explode e imobiliza inimigos próximos.',
    requiredLevel: 2,
    prerequisiteId: 'arq_saraivada',
    maxRank: 5,
    energyCost: 20,
    cooldownSec: 7.0,
    basePowerMult: 2.0,
    perRankPowerMult: 0.28,
    effectLabel: 'Armadilha no chão + Explosão perfurante + Lentidão',
    primaryColor: '#10b981',
    secondaryColor: '#fde047',
  },
  {
    id: 'arq_flecha_astral',
    classId: 'Atirador',
    branch: 'Flechas Especiais',
    tier: 3,
    kind: 'active',
    icon: 'astral_arrow',
    name: 'Flecha Perfurante Astral',
    description: 'Lança um projétil carregado de raio que atravessa e explode ao impacto.',
    requiredLevel: 4,
    prerequisiteId: 'arq_armadilha',
    maxRank: 5,
    energyCost: 28,
    cooldownSec: 8.5,
    basePowerMult: 2.75,
    perRankPowerMult: 0.36,
    effectLabel: 'Flecha explosiva de alta velocidade + Choque',
    primaryColor: '#22d3ee',
    secondaryColor: '#fde047',
  },

  // ================= ARCANISTA (Magias elementais, Explosões, Projéteis, Controle, Área) =================
  {
    id: 'arc_orbes',
    classId: 'Arcanista',
    branch: 'Projéteis Arcanos',
    tier: 1,
    kind: 'active',
    icon: 'elemental_orbs',
    name: 'Orbes Elementais',
    description: 'Conjura 3 orbes arcanos em leque que explodem ao atingir o alvo.',
    requiredLevel: 1,
    maxRank: 5,
    energyCost: 18,
    cooldownSec: 4.2,
    basePowerMult: 1.5,
    perRankPowerMult: 0.22,
    effectLabel: '3 projéteis mágicos explosivos',
    primaryColor: '#38bdf8',
    secondaryColor: '#c084fc',
  },
  {
    id: 'arc_fluxo_nucleos',
    classId: 'Arcanista',
    branch: 'Controle Elemental',
    tier: 1,
    kind: 'passive',
    icon: 'arcane_flow',
    name: 'Fluxo dos Núcleos',
    description: 'Otimiza o uso de Energia reduzindo o custo de todas as magias e especiais.',
    requiredLevel: 1,
    maxRank: 5,
    energyCost: 0,
    cooldownSec: 0,
    basePowerMult: 0,
    perRankPowerMult: 0,
    effectLabel: '-6% Custo de Energia por nível (até -30%)',
    primaryColor: '#818cf8',
    secondaryColor: '#38bdf8',
    passiveBonusType: 'energyCost',
    passiveBonusPerRank: 0.06,
  },
  {
    id: 'arc_prisao_gravitacional',
    classId: 'Arcanista',
    branch: 'Controle de Inimigos',
    tier: 2,
    kind: 'active',
    icon: 'gravity_prison',
    name: 'Prisão Gravitacional',
    description: 'Cria um vórtice arcano que atrai inimigos próximos e aplica congelamento.',
    requiredLevel: 2,
    prerequisiteId: 'arc_orbes',
    maxRank: 5,
    energyCost: 24,
    cooldownSec: 7.5,
    basePowerMult: 1.8,
    perRankPowerMult: 0.25,
    effectLabel: 'Atrai inimigos ao centro + Controle criogênico',
    primaryColor: '#a855f7',
    secondaryColor: '#38bdf8',
  },
  {
    id: 'arc_explosao_elemental',
    classId: 'Arcanista',
    branch: 'Explosões Mágicas',
    tier: 2,
    kind: 'active',
    icon: 'elemental_burst',
    name: 'Explosão Elemental',
    description: 'Detona um selo primordial ao redor de Deoor incendiando e repelindo inimigos.',
    requiredLevel: 2,
    prerequisiteId: 'arc_fluxo_nucleos',
    maxRank: 5,
    energyCost: 26,
    cooldownSec: 7.0,
    basePowerMult: 2.25,
    perRankPowerMult: 0.3,
    effectLabel: 'Detonação em área + Queimadura elemental',
    primaryColor: '#fb7185',
    secondaryColor: '#fde047',
  },
  {
    id: 'arc_chuva_meteorica',
    classId: 'Arcanista',
    branch: 'Magias de Área',
    tier: 3,
    kind: 'active',
    icon: 'meteor_rain',
    name: 'Chuva Meteórica',
    description: 'Convoca múltiplas ondas meteóricas em área ampla devastando hordas inteiras.',
    requiredLevel: 4,
    prerequisiteId: 'arc_prisao_gravitacional',
    maxRank: 5,
    energyCost: 34,
    cooldownSec: 10.0,
    basePowerMult: 2.85,
    perRankPowerMult: 0.4,
    effectLabel: '3 ondas arcanas em grande área',
    primaryColor: '#f97316',
    secondaryColor: '#38bdf8',
  },

  // ================= ESPADACHIM =================
  {
    id: 'esp_corte_cruzado',
    classId: 'Espadachim',
    branch: 'Esgrima Dupla',
    tier: 1,
    kind: 'active',
    icon: 'sword_cross',
    name: 'Corte Cruzado',
    description: 'Avança girando com as duas lâminas desferindo um X cortante.',
    requiredLevel: 1,
    maxRank: 5,
    energyCost: 15,
    cooldownSec: 3.8,
    basePowerMult: 1.65,
    perRankPowerMult: 0.22,
    effectLabel: 'Avanço cortante em arco amplo',
    primaryColor: '#38bdf8',
    secondaryColor: '#c084fc',
  },
  {
    id: 'esp_lamina_fluida',
    classId: 'Espadachim',
    branch: 'Maestria de Lâminas',
    tier: 1,
    kind: 'passive',
    icon: 'blade_dance',
    name: 'Lâmina Fluida',
    description: 'Aumenta o dano dos combos e a cadência de cortes.',
    requiredLevel: 1,
    maxRank: 5,
    energyCost: 0,
    cooldownSec: 0,
    basePowerMult: 0,
    perRankPowerMult: 0,
    effectLabel: '+8% Dano por nível',
    primaryColor: '#38bdf8',
    secondaryColor: '#f8fafc',
    passiveBonusType: 'damage',
    passiveBonusPerRank: 0.08,
  },
  {
    id: 'esp_turbilhao',
    classId: 'Espadachim',
    branch: 'Esgrima Dupla',
    tier: 2,
    kind: 'active',
    icon: 'blade_dance',
    name: 'Dança das Lâminas',
    description: 'Turbilhão 360° de cortes contínuos que atinge todos os alvos próximos.',
    requiredLevel: 2,
    prerequisiteId: 'esp_corte_cruzado',
    maxRank: 5,
    energyCost: 24,
    cooldownSec: 6.5,
    basePowerMult: 2.1,
    perRankPowerMult: 0.28,
    effectLabel: 'Giro completo 360°',
    primaryColor: '#60a5fa',
    secondaryColor: '#e879f9',
  },

  // ================= BERSERKER =================
  {
    id: 'brs_furia_colossal',
    classId: 'Berserker',
    branch: 'Fúria Brutal',
    tier: 1,
    kind: 'active',
    icon: 'rage_cleave',
    name: 'Golpe Colossal',
    description: 'Desfere um corte titânico com onda de choque pesada e empurrão.',
    requiredLevel: 1,
    maxRank: 5,
    energyCost: 20,
    cooldownSec: 5.0,
    basePowerMult: 2.05,
    perRankPowerMult: 0.3,
    effectLabel: 'Impacto pesado + Quebra de guarda',
    primaryColor: '#ef4444',
    secondaryColor: '#fbbf24',
  },
  {
    id: 'brs_sangue_fervente',
    classId: 'Berserker',
    branch: 'Poder Bruto',
    tier: 1,
    kind: 'passive',
    icon: 'combo_strike',
    name: 'Fúria de Combate',
    description: 'Eleva o poder físico bruto em todos os ataques.',
    requiredLevel: 1,
    maxRank: 5,
    energyCost: 0,
    cooldownSec: 0,
    basePowerMult: 0,
    perRankPowerMult: 0,
    effectLabel: '+11% Dano Físico por nível',
    primaryColor: '#f87171',
    secondaryColor: '#fde047',
    passiveBonusType: 'damage',
    passiveBonusPerRank: 0.11,
  },
  {
    id: 'brs_impacto_vulcanico',
    classId: 'Berserker',
    branch: 'Fúria Brutal',
    tier: 2,
    kind: 'active',
    icon: 'aegis_quake',
    name: 'Ruptura Vulcânica',
    description: 'Salta e esmaga o chão com força flamejante em área ampla.',
    requiredLevel: 2,
    prerequisiteId: 'brs_furia_colossal',
    maxRank: 5,
    energyCost: 28,
    cooldownSec: 8.0,
    basePowerMult: 2.55,
    perRankPowerMult: 0.35,
    effectLabel: 'Onda explosiva de fogo e impacto',
    primaryColor: '#f97316',
    secondaryColor: '#fef08a',
  },

  // ================= ASSASSINO =================
  {
    id: 'asn_passo_sombrio',
    classId: 'Assassino',
    branch: 'Arte das Sombras',
    tier: 1,
    kind: 'active',
    icon: 'shadow_blink',
    name: 'Passo Sombrio',
    description: 'Desaparece em pós-imagens velozes e ataca de surpresa com crítico elevado.',
    requiredLevel: 1,
    maxRank: 5,
    energyCost: 16,
    cooldownSec: 4.2,
    basePowerMult: 1.85,
    perRankPowerMult: 0.26,
    effectLabel: 'Dash instantâneo + Pós-imagem letal',
    primaryColor: '#c084fc',
    secondaryColor: '#38bdf8',
  },
  {
    id: 'asn_olho_fenda',
    classId: 'Assassino',
    branch: 'Letalidade',
    tier: 1,
    kind: 'passive',
    icon: 'hawk_eye',
    name: 'Olho da Fenda',
    description: 'Maximiza a chance de acerto crítico em qualquer combate.',
    requiredLevel: 1,
    maxRank: 5,
    energyCost: 0,
    cooldownSec: 0,
    basePowerMult: 0,
    perRankPowerMult: 0,
    effectLabel: '+6% Chance Crítica por nível',
    primaryColor: '#e879f9',
    secondaryColor: '#fde047',
    passiveBonusType: 'crit',
    passiveBonusPerRank: 0.06,
  },
  {
    id: 'asn_laminas_ocultas',
    classId: 'Assassino',
    branch: 'Arte das Sombras',
    tier: 2,
    kind: 'active',
    icon: 'multi_arrow',
    name: 'Lâminas da Fenda',
    description: 'Arremessa 4 adagas etéreas perfurantes em cone rápido.',
    requiredLevel: 2,
    prerequisiteId: 'asn_passo_sombrio',
    maxRank: 5,
    energyCost: 22,
    cooldownSec: 6.0,
    basePowerMult: 1.9,
    perRankPowerMult: 0.25,
    effectLabel: '4 adagas rápidas em leque',
    primaryColor: '#a855f7',
    secondaryColor: '#f43f5e',
  },

  // ================= INVOCADOR =================
  {
    id: 'inv_nova_espiritual',
    classId: 'Invocador',
    branch: 'Comunhão Espiritual',
    tier: 1,
    kind: 'active',
    icon: 'spirit_nova',
    name: 'Nova Espiritual',
    description: 'Libera pulsos astrais ao redor do portador ampliando dano com o Stand.',
    requiredLevel: 1,
    maxRank: 5,
    energyCost: 18,
    cooldownSec: 4.5,
    basePowerMult: 1.75,
    perRankPowerMult: 0.25,
    effectLabel: 'Onda espiritual + Recarga de Energia',
    primaryColor: '#facc15',
    secondaryColor: '#a855f7',
  },
  {
    id: 'inv_ressonancia',
    classId: 'Invocador',
    branch: 'Vínculo de Stand',
    tier: 1,
    kind: 'passive',
    icon: 'spirit_nova',
    name: 'Ressonância Espiritual',
    description: 'Eleva drasticamente o poder do seu Stand e o dano mágico.',
    requiredLevel: 1,
    maxRank: 5,
    energyCost: 0,
    cooldownSec: 0,
    basePowerMult: 0,
    perRankPowerMult: 0,
    effectLabel: '+15% Poder de Stand por nível',
    primaryColor: '#fde047',
    secondaryColor: '#c084fc',
    passiveBonusType: 'standPower',
    passiveBonusPerRank: 0.15,
  },
  {
    id: 'inv_juizo_astral',
    classId: 'Invocador',
    branch: 'Comunhão Espiritual',
    tier: 2,
    kind: 'active',
    icon: 'elemental_orbs',
    name: 'Lanças Astrais',
    description: 'Projeta 3 lanças espirituais douradas que explodem nos inimigos.',
    requiredLevel: 2,
    prerequisiteId: 'inv_nova_espiritual',
    maxRank: 5,
    energyCost: 26,
    cooldownSec: 7.2,
    basePowerMult: 2.25,
    perRankPowerMult: 0.32,
    effectLabel: '3 projéteis espirituais explosivos',
    primaryColor: '#facc15',
    secondaryColor: '#38bdf8',
  },
];

export function getClassSkillTree(cls: CombatClassId): SkillTreeNodeDef[] {
  return CLASS_SKILL_TREE.filter((s) => s.classId === cls);
}

export function getSkillDef(skillId: string): SkillTreeNodeDef | undefined {
  return CLASS_SKILL_TREE.find((s) => s.id === skillId);
}

export function getSkillRank(progress: Pick<PlayerProgressState, 'skillRanks'>, skillId: string): number {
  return Math.max(0, progress.skillRanks?.[skillId] ?? 0);
}

export function canUnlockOrUpgradeSkill(
  progress: PlayerProgressState,
  skillId: string
): { allowed: boolean; reason?: string; currentRank: number; nextRank: number } {
  const def = getSkillDef(skillId);
  if (!def) {
    return { allowed: false, reason: 'Habilidade não encontrada.', currentRank: 0, nextRank: 0 };
  }
  const currentRank = getSkillRank(progress, skillId);
  const nextRank = currentRank + 1;
  if (currentRank >= def.maxRank) {
    return { allowed: false, reason: 'Nível máximo atingido.', currentRank, nextRank: currentRank };
  }
  if (progress.level < def.requiredLevel) {
    return {
      allowed: false,
      reason: `Requer Nível ${def.requiredLevel}.`,
      currentRank,
      nextRank,
    };
  }
  if (def.prerequisiteId && getSkillRank(progress, def.prerequisiteId) <= 0) {
    const pre = getSkillDef(def.prerequisiteId);
    return {
      allowed: false,
      reason: `Desbloqueie "${pre?.name ?? def.prerequisiteId}" antes.`,
      currentRank,
      nextRank,
    };
  }
  if (progress.skillPoints < 1) {
    return { allowed: false, reason: 'Sem Pontos de Habilidade.', currentRank, nextRank };
  }
  return { allowed: true, currentRank, nextRank };
}

export function unlockOrUpgradeSkillInProgress(
  progress: PlayerProgressState,
  skillId: string
): { success: boolean; reason?: string; newRank: number } {
  const check = canUnlockOrUpgradeSkill(progress, skillId);
  if (!check.allowed) {
    return { success: false, reason: check.reason, newRank: check.currentRank };
  }
  if (!progress.skillRanks) {
    progress.skillRanks = {};
  }
  progress.skillPoints -= 1;
  progress.skillRanks[skillId] = check.nextRank;
  return { success: true, newRank: check.nextRank };
}

export function computePassiveSkillBonuses(
  progress: Pick<PlayerProgressState, 'skillRanks' | 'activeClass'>
): {
  damageMultBonus: number;
  critBonus: number;
  defenseBonus: number;
  energyCostReduction: number;
  speedMultBonus: number;
  standPowerBonus: number;
} {
  let damageMultBonus = 0;
  let critBonus = 0;
  let defenseBonus = 0;
  let energyCostReduction = 0;
  let speedMultBonus = 0;
  let standPowerBonus = 0;

  const ranks = progress.skillRanks ?? {};
  for (const [skillId, rank] of Object.entries(ranks)) {
    if (!rank || rank <= 0) continue;
    const def = getSkillDef(skillId);
    if (!def || def.kind !== 'passive' || !def.passiveBonusType || !def.passiveBonusPerRank) continue;
    // Allow learned passives from active class (and core learned passives stay meaningful)
    const val = def.passiveBonusPerRank * rank;
    if (def.passiveBonusType === 'damage') damageMultBonus += val;
    else if (def.passiveBonusType === 'crit') critBonus += val;
    else if (def.passiveBonusType === 'defense') defenseBonus += val;
    else if (def.passiveBonusType === 'energyCost') energyCostReduction += val;
    else if (def.passiveBonusType === 'speed') speedMultBonus += val;
    else if (def.passiveBonusType === 'standPower') standPowerBonus += val;
  }

  return {
    damageMultBonus,
    critBonus,
    defenseBonus,
    energyCostReduction: Math.min(0.45, energyCostReduction),
    speedMultBonus,
    standPowerBonus,
  };
}

export function getEquippedActiveSkills(
  progress: Pick<PlayerProgressState, 'activeClass' | 'skillRanks'>,
  cooldownMap?: Record<string, number>
): ActiveSkillHudSlot[] {
  const keys: Array<'3' | '4' | '5'> = ['3', '4', '5'];
  const activeDefs = getClassSkillTree(progress.activeClass)
    .filter((s) => s.kind === 'active' && getSkillRank(progress, s.id) > 0)
    .slice(0, 3);

  return activeDefs.map((def, idx) => {
    const rank = getSkillRank(progress, def.id);
    const remaining = cooldownMap?.[def.id] ?? 0;
    const pct = def.cooldownSec > 0 ? Math.max(0, Math.min(1, remaining / def.cooldownSec)) : 0;
    return {
      skillId: def.id,
      keyLabel: keys[idx],
      name: def.name,
      icon: def.icon,
      rank,
      energyCost: def.energyCost,
      cooldownPct: pct,
      primaryColor: def.primaryColor,
      secondaryColor: def.secondaryColor,
    };
  });
}

export function computeSkillPowerMultiplier(def: SkillTreeNodeDef, rank: number): number {
  return Number((def.basePowerMult + Math.max(0, rank - 1) * def.perRankPowerMult).toFixed(2));
}
