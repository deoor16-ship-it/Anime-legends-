import { DialogueNode, NpcId, QuestData } from '../types/game';

export const PORTRAITS: Record<string, string> = {
  deoor: '/src/assets/images/portrait_deoor_1794792058956.jpg',
  lyra: '/src/assets/images/portrait_lyra_1794792059606.jpg',
  borin: '/src/assets/images/portrait_borin_1794792059711.jpg',
  eron: '/src/assets/images/portrait_eron_1794792061263.jpg',
  guardian: '/src/assets/images/portrait_guardian_1794792061036.jpg',
};

export function createInitialQuests(): QuestData[] {
  return [
    {
      id: 'q1_despertar',
      chapter: 1,
      order: 1,
      title: '1. Um Novo Despertar',
      giver: 'lyra',
      category: 'Principal',
      summary:
        'Deoor despertou próximo às pedras antigas da Floresta de Eldoria. Converse com Lyra e elimine os Slimes corrompidos da clareira sul.',
      status: 'available',
      objectives: [
        {
          id: 'obj_q1_talk_lyra',
          description: 'Conversar com Lyra próximo às pedras antigas',
          type: 'talk',
          targetId: 'lyra',
          current: 0,
          required: 1,
        },
        {
          id: 'obj_q1_kill_slimes',
          description: 'Derrotar Slimes corrompidos na clareira sul',
          type: 'kill',
          targetId: 'slime',
          current: 0,
          required: 3,
        },
        {
          id: 'obj_q1_return_lyra',
          description: 'Retornar e falar com Lyra',
          type: 'talk',
          targetId: 'lyra_q1_done',
          current: 0,
          required: 1,
        },
      ],
      rewards: {
        xp: 120,
        coins: 80,
        items: ['arm_botas_sombra', 'arm_luvas_couro', 'pot_vida_menor'],
        unlockFeature: 'Botas Passo Rápido & Luvas do Batedor liberadas',
      },
    },
    {
      id: 'q2_lobos',
      chapter: 1,
      order: 2,
      title: '2. Perigo Entre as Árvores',
      giver: 'lyra',
      category: 'Principal',
      summary:
        'Lobos selvagens estão cercando a estrada para a Vila de Valdora. Enfrente a alcateia, resgate o explorador ferido e retorne à Lyra.',
      status: 'available',
      objectives: [
        {
          id: 'obj_q2_kill_wolves',
          description: 'Derrotar Lobos Selvagens na trilha norte',
          type: 'kill',
          targetId: 'wolf',
          current: 0,
          required: 5,
        },
        {
          id: 'obj_q2_rescue_explorer',
          description: 'Proteger e conversar com o Explorador Ferido',
          type: 'talk',
          targetId: 'explorer',
          current: 0,
          required: 1,
        },
        {
          id: 'obj_q2_return_lyra',
          description: 'Informar Lyra sobre a segurança da trilha',
          type: 'talk',
          targetId: 'lyra_q2_done',
          current: 0,
          required: 1,
        },
      ],
      rewards: {
        xp: 180,
        coins: 120,
        items: ['arm_capa_deoor', 'arm_calcas_viajante', 'mat_ferro_eldoria'],
      },
    },
    {
      id: 'q3_ferreiro',
      chapter: 1,
      order: 3,
      title: '3. O Ferreiro de Valdora',
      giver: 'borin',
      category: 'Principal',
      summary:
        'Encontre Borin na Vila de Valdora, receba uma Katana de teste, equipe-a no Inventário e teste seu estilo de combate nos bonecos de treino.',
      status: 'available',
      objectives: [
        {
          id: 'obj_q3_talk_borin',
          description: 'Encontrar e conversar com Borin em Valdora',
          type: 'talk',
          targetId: 'borin',
          current: 0,
          required: 1,
        },
        {
          id: 'obj_q3_equip_alt',
          description: 'Equipar uma arma alternativa no Inventário [I]',
          type: 'equip',
          targetId: 'any_alt_weapon',
          current: 0,
          required: 1,
        },
        {
          id: 'obj_q3_hit_dummy',
          description: 'Testar a nova arma nos Bonecos de Treinamento',
          type: 'kill',
          targetId: 'training_dummy',
          current: 0,
          required: 3,
        },
      ],
      rewards: {
        xp: 220,
        coins: 150,
        items: ['wpn_staff_eldoria', 'arm_manto_sombras', 'arm_elmo_ferro'],
        unlockFeature: 'Cajado Arcano, Elmo de Vanguarda & Forja de Borin',
      },
    },
    {
      id: 'q4_ruinas',
      chapter: 1,
      order: 4,
      title: '4. As Ruínas Esquecidas',
      giver: 'eron',
      category: 'Principal',
      summary:
        'O pesquisador Eron detectou energia da Ruptura nas Ruínas ao sul de Valdora. Colete 3 fragmentos, derrote os goblins e ative o mecanismo antigo.',
      status: 'available',
      objectives: [
        {
          id: 'obj_q4_talk_eron',
          description: 'Conversar com Eron perto das Ruínas ou na Vila',
          type: 'talk',
          targetId: 'eron',
          current: 0,
          required: 1,
        },
        {
          id: 'obj_q4_collect_frags',
          description: 'Coletar Fragmentos de Energia nas Ruínas',
          type: 'collect',
          targetId: 'energy_fragment',
          current: 0,
          required: 3,
        },
        {
          id: 'obj_q4_kill_goblins',
          description: 'Derrotar Goblins e Arqueiros nas Ruínas',
          type: 'kill',
          targetId: 'goblin_any',
          current: 0,
          required: 4,
        },
        {
          id: 'obj_q4_activate_mech',
          description: 'Ativar o Mecanismo Antigo das Ruínas [F]',
          type: 'interact',
          targetId: 'ancient_mechanism',
          current: 0,
          required: 1,
        },
      ],
      rewards: {
        xp: 300,
        coins: 220,
        items: ['arm_peitoral_valdora', 'arm_colar_eter', 'wpn_grimorio_nucleos'],
      },
    },
    {
      id: 'q5_guardiao',
      chapter: 1,
      order: 5,
      title: '5. O Guardião da Floresta',
      giver: 'lyra',
      category: 'Principal',
      summary:
        'A corrupção do Vazio concentra-se no Covil a leste. Derrote os guardas das ruínas e enfrente o Guardião Corrompido para recuperar o fragmento do Núcleo.',
      status: 'available',
      objectives: [
        {
          id: 'obj_q5_kill_guards',
          description: 'Derrotar Guardiões das Ruínas perto do Covil',
          type: 'kill',
          targetId: 'ruin_guardian',
          current: 0,
          required: 2,
        },
        {
          id: 'obj_q5_defeat_boss',
          description: 'Derrotar o chefe Guardião Corrompido',
          type: 'boss',
          targetId: 'boss_guardian',
          current: 0,
          required: 1,
        },
      ],
      rewards: {
        xp: 550,
        coins: 400,
        items: ['wpn_greatsword_tita', 'arm_amuleto_nucleo', 'arm_grevas_valdora'],
        unlockSkillPoint: 2,
      },
    },
    {
      id: 'q6_segredo',
      chapter: 1,
      order: 6,
      title: '6. O Primeiro Segredo',
      giver: 'eron',
      category: 'Principal',
      summary:
        'O fragmento do Núcleo Primordial reage a Deoor. Fale com Eron, entre na Passagem Subterrânea, derrote a última horda e ative o Altar Antigo.',
      status: 'available',
      objectives: [
        {
          id: 'obj_q6_talk_eron',
          description: 'Examinar o fragmento com Eron',
          type: 'talk',
          targetId: 'eron_q6',
          current: 0,
          required: 1,
        },
        {
          id: 'obj_q6_kill_void',
          description: 'Derrotar criaturas na Passagem Subterrânea',
          type: 'kill',
          targetId: 'void_guardian',
          current: 0,
          required: 3,
        },
        {
          id: 'obj_q6_altar',
          description: 'Ativar o Altar Antigo e despertar seu Stand',
          type: 'interact',
          targetId: 'ancient_altar',
          current: 0,
          required: 1,
        },
      ],
      rewards: {
        xp: 700,
        coins: 600,
        unlockSkillPoint: 2,
        unlockFeature: 'Stand Vazio Carmesim & Capítulo II liberado',
      },
    },
    {
      id: 'q_dungeon_fruta',
      chapter: 1,
      order: 7,
      title: 'Santuário da Chama Primordial',
      giver: 'eron',
      category: 'Dungeon',
      abandonable: true,
      summary:
        'Rumores apontam uma dungeon secreta ao sudeste das Ruínas. Enfrente as câmaras roguelike e derrote o Guardião da Chama para conquistar a Fruta da Chama Astral.',
      status: 'available',
      objectives: [
        {
          id: 'obj_qd_clear',
          description: 'Concluir a Dungeon da Chama e derrotar seu Guardião',
          type: 'boss',
          targetId: 'dungeon_flame_boss',
          current: 0,
          required: 1,
        },
      ],
      rewards: {
        xp: 450,
        coins: 350,
        items: ['arm_guardiao_divino'],
        unlockFeature: 'Fruta da Chama Astral & Armadura Guardião Divino',
      },
    },
    {
      id: 'q_side_kael_caca',
      chapter: 1,
      order: 8,
      title: 'Tarefa de Campo: Patrulha do Batedor',
      giver: 'explorer',
      category: 'Secundária',
      abandonable: true,
      summary:
        'Kael precisa limpar as trilhas de Eldoria. Derrote Lobos Selvagens e receba o Arco Vento Sussurrante, Anel do Trevo e a Armadura Guerreiro Arcano.',
      status: 'available',
      objectives: [
        {
          id: 'obj_side_kael_wolves',
          description: 'Derrotar Lobos Selvagens na trilha e bosques',
          type: 'kill',
          targetId: 'wolf',
          current: 0,
          required: 4,
        },
      ],
      rewards: {
        xp: 240,
        coins: 200,
        items: ['wpn_bow_vento', 'arm_manto_arcano', 'arm_anel_sorte'],
      },
    },
    {
      id: 'q_side_borin_aco',
      chapter: 1,
      order: 9,
      title: 'Encomenda de Aço Carmesim',
      giver: 'borin',
      category: 'Secundária',
      abandonable: true,
      summary:
        'Borin precisa que você derrote Guardiões das Ruínas para recuperar aço ancestral. Recompensa: Gêmeas da Ruptura e Armadura Demônio Carmesim.',
      status: 'available',
      objectives: [
        {
          id: 'obj_side_borin_guards',
          description: 'Derrotar Guardiões das Ruínas a leste',
          type: 'kill',
          targetId: 'ruin_guardian',
          current: 0,
          required: 3,
        },
      ],
      rewards: {
        xp: 320,
        coins: 260,
        items: ['wpn_dual_ruptura', 'arm_pele_bestial', 'arm_manoplas_tita', 'mat_ferro_eldoria'],
      },
    },
  ];
}

export function getNpcDialogue(
  npcId: NpcId,
  quests: QuestData[],
  flags: Record<string, boolean>
): DialogueNode {
  const q1 = quests.find((q) => q.id === 'q1_despertar')!;
  const q2 = quests.find((q) => q.id === 'q2_lobos')!;
  const q3 = quests.find((q) => q.id === 'q3_ferreiro')!;
  const q4 = quests.find((q) => q.id === 'q4_ruinas')!;
  const q5 = quests.find((q) => q.id === 'q5_guardiao')!;
  const q6 = quests.find((q) => q.id === 'q6_segredo')!;

  if (npcId === 'lyra') {
    if (q1.status === 'available') {
      return {
        id: 'lyra_intro',
        speaker: 'Lyra',
        speakerRole: 'Exploradora de Eldoria',
        portraitUrl: PORTRAITS.lyra,
        text: 'Você finalmente acordou! Encontrei você caído perto do círculo de pedras antigas. A Floresta de Eldoria está sendo tomada por criaturas corrompidas desde a última oscilação da Ruptura. Consegue empunhar essas suas espadas duplas? Há três Slimes corrompidos na clareira ao sul!',
        choices: [
          {
            label: 'Aceitar Missão: Um Novo Despertar',
            action: 'accept_quest',
            questId: 'q1_despertar',
          },
          {
            label: 'Quem é você e onde estamos?',
            nextNodeId: 'lyra_lore_1',
          },
        ],
      };
    }

    const q1KillsDone = q1.objectives[1].current >= q1.objectives[1].required;
    if (q1.status === 'active' && !q1KillsDone) {
      return {
        id: 'lyra_q1_wait',
        speaker: 'Lyra',
        speakerRole: 'Exploradora de Eldoria',
        portraitUrl: PORTRAITS.lyra,
        text: `Os Slimes corrompidos estão logo ao sul desta clareira (${q1.objectives[1].current}/3 derrotados). Use [J] ou clique para atacar em combo, e [Espaço] para esquivar se avançarem!`,
        choices: [{ label: 'Entendido, vou derrotá-los.', action: 'close' }],
      };
    }

    if (q1.status === 'active' && q1KillsDone) {
      return {
        id: 'lyra_q1_complete',
        speaker: 'Lyra',
        speakerRole: 'Exploradora de Eldoria',
        portraitUrl: PORTRAITS.lyra,
        text: 'Incrível! Seus movimentos com as duas lâminas são naturais e precisos. Tome estas moedas e um Elixir Carmesim. Agora a situação ficou mais séria: lobos selvagens bloquearam a trilha norte rumo à Vila de Valdora e um dos nossos exploradores ficou ferido por lá.',
        choices: [
          {
            label: 'Concluir Quest 1 e Aceitar: Perigo Entre as Árvores',
            action: 'complete_quest',
            questId: 'q1_despertar',
          },
        ],
      };
    }

    if (q1.status === 'completed' && q2.status === 'available') {
      return {
        id: 'lyra_q2_offer',
        speaker: 'Lyra',
        speakerRole: 'Exploradora de Eldoria',
        portraitUrl: PORTRAITS.lyra,
        text: 'Siga pela trilha ao norte e derrote 5 lobos selvagens. Procure também nosso batedor ferido perto das árvores da estrada norte!',
        choices: [
          {
            label: 'Aceitar Missão: Perigo Entre as Árvores',
            action: 'accept_quest',
            questId: 'q2_lobos',
          },
        ],
      };
    }

    const q2Ready =
      q2.status === 'active' &&
      q2.objectives[0].current >= q2.objectives[0].required &&
      q2.objectives[1].current >= q2.objectives[1].required;

    if (q2.status === 'active' && !q2Ready) {
      return {
        id: 'lyra_q2_progress',
        speaker: 'Lyra',
        speakerRole: 'Exploradora de Eldoria',
        portraitUrl: PORTRAITS.lyra,
        text: `Lobos derrotados: ${q2.objectives[0].current}/5 · Explorador ferido resgatado: ${q2.objectives[1].current}/1. Lembre-se de usar a esquiva [Espaço] quando os lobos brilharem antes do bote!`,
        choices: [{ label: 'Continuar patrulha', action: 'close' }],
      };
    }

    if (q2Ready) {
      return {
        id: 'lyra_q2_complete',
        speaker: 'Lyra',
        speakerRole: 'Exploradora de Eldoria',
        portraitUrl: PORTRAITS.lyra,
        text: 'Você salvou o explorador e abriu passagem até a Vila de Valdora! Siga para o nordeste pela estrada de pedras e procure Borin, o ferreiro da vila. Ele tem armas e armaduras que vão ajudar muito na sua jornada.',
        choices: [
          {
            label: 'Concluir Quest 2 — Rumo a Valdora!',
            action: 'complete_quest',
            questId: 'q2_lobos',
          },
        ],
      };
    }

    if (q4.status === 'completed' && q5.status === 'available') {
      return {
        id: 'lyra_q5_offer',
        speaker: 'Lyra',
        speakerRole: 'Exploradora de Eldoria',
        portraitUrl: PORTRAITS.lyra,
        text: 'Deoor! A energia sombria das Ruínas revelou onde a corrupção está concentrada: no Covil do Guardião, a leste daqui. O antigo protetor da floresta foi tomado pelo Vazio. Precisamos detê-lo antes que Valdora caia!',
        choices: [
          {
            label: 'Aceitar Missão: O Guardião da Floresta',
            action: 'accept_quest',
            questId: 'q5_guardiao',
          },
        ],
      };
    }

    if (q5.status === 'active') {
      return {
        id: 'lyra_q5_active',
        speaker: 'Lyra',
        speakerRole: 'Exploradora de Eldoria',
        portraitUrl: PORTRAITS.lyra,
        text: 'O Covil do Guardião fica a leste das Ruínas. Observe os anéis de energia no chão antes dos golpes em área do chefe e use sua esquiva no momento exato!',
        choices: [{ label: 'Vou derrotar o Guardião!', action: 'close' }],
      };
    }

    return {
      id: 'lyra_idle',
      speaker: 'Lyra',
      speakerRole: 'Exploradora de Eldoria',
      portraitUrl: PORTRAITS.lyra,
      text: flags.chapter1Completed
        ? 'O que você viu no Altar Antigo mudou tudo, Deoor. Eldoria inteira aguarda pelos sete Núcleos Primordiais — e eu estarei ao seu lado nessa jornada!'
        : 'Continue explorando Eldoria, Deoor. Borin em Valdora e o pesquisador Eron perto das Ruínas precisam da sua força.',
      choices: [{ label: 'Até logo, Lyra.', action: 'close' }],
    };
  }

  if (npcId === 'explorer') {
    const sideKael = quests.find((q) => q.id === 'q_side_kael_caca');
    if (sideKael?.status === 'active') {
      const done = sideKael.objectives[0].current >= sideKael.objectives[0].required;
      if (done) {
        return {
          id: 'explorer_side_done',
          speaker: 'Kael, Batedor de Valdora',
          speakerRole: 'Explorador de Campo',
          portraitUrl: PORTRAITS.lyra,
          text: 'Mandou bem demais! A trilha está muito mais segura agora. Como prometido, fique com meu Arco Vento Cortante e esta Armadura Guerreiro Arcano!',
          choices: [
            {
              label: 'Concluir Tarefa: Patrulha do Batedor',
              action: 'complete_quest',
              questId: 'q_side_kael_caca',
            },
          ],
        };
      }
      return {
        id: 'explorer_side_progress',
        speaker: 'Kael, Batedor de Valdora',
        speakerRole: 'Explorador de Campo',
        portraitUrl: PORTRAITS.lyra,
        text: `Os lobos continuam rondando a trilha norte (${sideKael.objectives[0].current}/4 derrotados). Volte aqui assim que concluir a patrulha para pegar seu arco e armadura!`,
        choices: [{ label: 'Continuar caçada', action: 'close' }],
      };
    }

    if (sideKael?.status === 'available') {
      return {
        id: 'explorer_rescue',
        speaker: 'Kael, Batedor de Valdora',
        speakerRole: 'Explorador de Campo',
        portraitUrl: PORTRAITS.lyra,
        text: 'Obrigado pela ajuda na estrada! Tenho uma tarefa extra de campo: derrote 4 Lobos Selvagens pelos bosques e eu recompenso você com um Arco Vento Cortante e uma Armadura Guerreiro Arcano!',
        choices: [
          {
            label: 'Aceitar Tarefa: Patrulha do Batedor',
            action: 'accept_quest',
            questId: 'q_side_kael_caca',
          },
          { label: 'Só passando por perto', action: 'close' },
        ],
      };
    }

    return {
      id: 'explorer_idle',
      speaker: 'Kael, Batedor de Valdora',
      speakerRole: 'Explorador de Campo',
      portraitUrl: PORTRAITS.lyra,
      text: 'As trilhas estão bem mais tranquilas graças a você, Deoor! Dica: investir pontos em Sorte faz inimigos derrubarem mais armas raras e armaduras!',
      choices: [{ label: 'Até mais, Kael.', action: 'close' }],
    };
  }

  if (npcId === 'borin') {
    const sideBorin = quests.find((q) => q.id === 'q_side_borin_aco');
    if (q3.status === 'available') {
      return {
        id: 'borin_intro',
        speaker: 'Borin',
        speakerRole: 'Mestre Ferreiro de Valdora',
        portraitUrl: PORTRAITS.borin,
        text: 'Ora, você deve ser o viajante de quem Lyra falou! Todo guerreiro precisa conquistar seu próprio arsenal aos poucos. Pegue esta Katana Corte de Prata para treinar, equipe-a no Inventário [I] e acerte os Bonecos de Treinamento!',
        choices: [
          {
            label: 'Aceitar Missão: O Ferreiro de Valdora',
            action: 'accept_quest',
            questId: 'q3_ferreiro',
          },
          {
            label: 'Abrir Forja de Melhorias',
            action: 'open_blacksmith',
          },
        ],
      };
    }

    const q3Ready =
      q3.status === 'active' &&
      q3.objectives[1].current >= 1 &&
      q3.objectives[2].current >= q3.objectives[2].required;

    if (q3Ready) {
      return {
        id: 'borin_q3_done',
        speaker: 'Borin',
        speakerRole: 'Mestre Ferreiro de Valdora',
        portraitUrl: PORTRAITS.borin,
        text: 'Haha! Isso mesmo! Reparou como cada arma muda sua velocidade, alcance e técnica especial? Sua Maestria fica salva para cada categoria, mesmo quando você alterna entre elas. Volte sempre à minha forja para melhorar suas armas!',
        choices: [
          {
            label: 'Concluir Missão: O Ferreiro de Valdora',
            action: 'complete_quest',
            questId: 'q3_ferreiro',
          },
          {
            label: 'Abrir Forja e Melhorias',
            action: 'open_blacksmith',
          },
        ],
      };
    }

    if (q3.status === 'completed' && sideBorin?.status === 'active') {
      const sideReady = sideBorin.objectives[0].current >= sideBorin.objectives[0].required;
      if (sideReady) {
        return {
          id: 'borin_side_done',
          speaker: 'Borin',
          speakerRole: 'Mestre Ferreiro de Valdora',
          portraitUrl: PORTRAITS.borin,
          text: 'Força impressionante! Esse aço das ruínas rendeu uma obra-prima. Aqui estão as Gêmeas da Ruptura e a Armadura Demônio Carmesim!',
          choices: [
            {
              label: 'Concluir Encomenda de Aço Carmesim',
              action: 'complete_quest',
              questId: 'q_side_borin_aco',
            },
          ],
        };
      }
    }

    const canOfferSideBorin = q3.status === 'completed' && sideBorin?.status === 'available';

    return {
      id: 'borin_forge',
      speaker: 'Borin',
      speakerRole: 'Mestre Ferreiro de Valdora',
      portraitUrl: PORTRAITS.borin,
      text: q3.status === 'active'
        ? `Ainda falta testar o equipamento! Abra o Inventário [I] para equipar outra arma (${q3.objectives[1].current}/1) e acerte 3 golpes nos Bonecos de Treinamento (${q3.objectives[2].current}/3).`
        : canOfferSideBorin
          ? 'A bigorna está quente, Deoor! Tenho uma encomenda especial: derrote 3 Guardiões das Ruínas para eu forjar as Gêmeas da Ruptura e a Armadura Demônio Carmesim para você!'
          : 'A bigorna está quente, Deoor! Traga Minérios de Eldoria e moedas se quiser aprimorar suas armas, desbloquear novas categorias ou trocar a aparência por Transmog.',
      choices: [
        ...(canOfferSideBorin
          ? [
              {
                label: 'Aceitar Encomenda de Aço Carmesim',
                action: 'accept_quest' as const,
                questId: 'q_side_borin_aco',
              },
            ]
          : []),
        { label: 'Abrir Forja de Borin', action: 'open_blacksmith' },
        { label: 'Abrir Inventário / Equipamentos', action: 'open_equipment' },
        { label: 'Sair', action: 'close' },
      ],
    };
  }

  if (npcId === 'eron') {
    if (q4.status === 'available') {
      return {
        id: 'eron_intro',
        speaker: 'Eron',
        speakerRole: 'Pesquisador de Relíquias',
        portraitUrl: PORTRAITS.eron,
        text: 'Fascinante... A assinatura energética ao seu redor ecoa os antigos Núcleos Primordiais! As Ruínas Esquecidas ao sul estão sofrendo vazamento da Ruptura e foram invadidas por Goblins. Colete 3 Fragmentos de Energia, disperse os goblins e ative o Mecanismo Antigo!',
        choices: [
          {
            label: 'Aceitar Missão: As Ruínas Esquecidas',
            action: 'accept_quest',
            questId: 'q4_ruinas',
          },
          {
            label: 'Perguntar sobre Frutas Sobrenaturais',
            nextNodeId: 'eron_fruit_rumor',
          },
        ],
      };
    }

    const q4Ready =
      q4.status === 'active' &&
      q4.objectives[1].current >= q4.objectives[1].required &&
      q4.objectives[2].current >= q4.objectives[2].required &&
      q4.objectives[3].current >= 1;

    if (q4Ready) {
      return {
        id: 'eron_q4_done',
        speaker: 'Eron',
        speakerRole: 'Pesquisador de Relíquias',
        portraitUrl: PORTRAITS.eron,
        text: 'Extraordinário! Com o Mecanismo estabilizado, a trilha para o Covil do Guardião a leste abriu-se — mas a corrupção ali é imensa. Fale com Lyra ou prepare suas armaduras antes de enfrentar o Guardião Corrompido!',
        choices: [
          {
            label: 'Concluir Missão: As Ruínas Esquecidas',
            action: 'complete_quest',
            questId: 'q4_ruinas',
          },
        ],
      };
    }

    if (q5.status === 'completed' && q6.status === 'available') {
      return {
        id: 'eron_q6_offer',
        speaker: 'Eron',
        speakerRole: 'Pesquisador de Relíquias',
        portraitUrl: PORTRAITS.eron,
        text: 'Deoor! Esse Fragmento do Núcleo Primordial que você recuperou do Guardião está vibrando diretamente com o seu sangue! Descobri uma Passagem Subterrânea oculta no extremo leste, além do Covil. Derrote as últimas sombras lá dentro e toque o Altar Antigo!',
        choices: [
          {
            label: 'Aceitar Missão Final do Cap. 1: O Primeiro Segredo',
            action: 'accept_quest',
            questId: 'q6_segredo',
          },
        ],
      };
    }

    return {
      id: 'eron_general',
      speaker: 'Eron',
      speakerRole: 'Pesquisador de Relíquias',
      portraitUrl: PORTRAITS.eron,
      text: 'Também mapeei um portal oculto a sudeste das Ruínas: o Santuário da Chama Primordial. Frutas Sobrenaturais nunca aparecem soltas pelo mundo — apenas quem vence o guardião de sua dungeon dedicada pode conquistá-las.',
      choices: [
        {
          label: 'Aceitar Desafio: Santuário da Chama Primordial',
          action: 'accept_quest',
          questId: 'q_dungeon_fruta',
        },
        { label: 'Voltar à exploração', action: 'close' },
      ],
    };
  }

  return {
    id: 'manifestation_altar',
    speaker: 'Manifestação do Núcleo Primordial',
    speakerRole: 'Eco de Eldoria',
    portraitUrl: PORTRAITS.deoor,
    text: 'Portador da Fenda... Este fragmento é apenas uma centelha do equilíbrio partido pela Ruptura. Sete Núcleos Primordiais ainda aguardam pelas regiões de Eldoria — e o poder dormente em seu interior agora desperta como seu Stand: Stand do Caos!',
    choices: [
      {
        label: 'Absorver a Visão dos Sete Núcleos',
        action: 'activate_altar',
      },
    ],
  };
}

export function getSecondaryDialogueNode(nodeId: string): DialogueNode | null {
  if (nodeId === 'lyra_lore_1') {
    return {
      id: 'lyra_lore_1',
      speaker: 'Lyra',
      speakerRole: 'Exploradora de Eldoria',
      portraitUrl: PORTRAITS.lyra,
      text: 'Sou Lyra, batedora da Vila de Valdora. Estamos na Floresta de Eldoria. Desde que o Regente do Vazio tentou absorver os Sete Núcleos Primordiais, o mundo foi fragmentado pela Ruptura. Vamos começar eliminando os Slimes próximos antes que avancem!',
      choices: [
        {
          label: 'Aceitar Missão: Um Novo Despertar',
          action: 'accept_quest',
          questId: 'q1_despertar',
        },
        { label: 'Voltar', action: 'close' },
      ],
    };
  }

  if (nodeId === 'eron_fruit_rumor') {
    return {
      id: 'eron_fruit_rumor',
      speaker: 'Eron',
      speakerRole: 'Pesquisador de Relíquias',
      portraitUrl: PORTRAITS.eron,
      text: 'As Frutas Sobrenaturais concentram poder elemental extremo. Cada fruta possui sua própria dungeon selada. A sudeste das Ruínas há um portal flamejante para o Santuário da Chama Primordial — derrote seu guardião lá dentro para conquistar a Fruta da Chama Astral!',
      choices: [
        {
          label: 'Aceitar Missão das Ruínas (Principal)',
          action: 'accept_quest',
          questId: 'q4_ruinas',
        },
        {
          label: 'Anotar rumor do Santuário da Chama',
          action: 'accept_quest',
          questId: 'q_dungeon_fruta',
        },
      ],
    };
  }
  return null;
}
