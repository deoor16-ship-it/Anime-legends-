import { NpcId } from '../../types/game';
import { TimePhase, WeatherKind } from './AtmosphereSystem';

export type NpcRoutineState =
  | 'working'
  | 'patrol'
  | 'sheltering_rain'
  | 'night_watch'
  | 'tavern_hearth';

export type NpcRoutineTaskKind =
  | 'patrol_post'
  | 'forge_hammer'
  | 'quench_blade'
  | 'inspect_wares'
  | 'study_tome'
  | 'observe_crystal'
  | 'tend_crop'
  | 'fetch_water'
  | 'warm_hearth'
  | 'shelter_wait';

export interface NpcRoutineWaypoint {
  tx: number;
  ty: number;
  waitSec: number;
  task: NpcRoutineTaskKind;
  statusLabel: string;
  faceDx?: number;
  faceDy?: number;
}

export interface AmbientWaypointPx {
  x: number;
  y: number;
  waitSec: number;
  task: NpcRoutineTaskKind;
  faceDx: number;
  faceDy: number;
}

export interface NpcRoutinePlan {
  targetTx: number;
  targetTy: number;
  state: NpcRoutineState;
  statusLabel: string;
  carryLantern: boolean;
  carryUmbrella: boolean;
  greetingLine: string;
  task: NpcRoutineTaskKind;
  scheduleKey: string;
  waypoints: NpcRoutineWaypoint[];
}

export interface AmbientRoutinePlan {
  offsetX: number;
  offsetY: number;
  patrolScale: number;
  speedMult: number;
  carryLantern: boolean;
  carryUmbrella: boolean;
}

export function isRainyWeather(weather: WeatherKind): boolean {
  return weather === 'Chuva' || weather === 'Tempestade';
}

export function isNightOrDusk(phase: TimePhase): boolean {
  return phase === 'Noite' || phase === 'Entardecer';
}

/**
 * Computes each named NPC's structured multi-waypoint daily routine, work tasks,
 * visual props (lantern/umbrella), overhead status label, and contextual dialogue.
 */
export function resolveNpcRoutine(
  npcId: NpcId,
  phase: TimePhase,
  weather: WeatherKind
): NpcRoutinePlan {
  const rainy = isRainyWeather(weather);
  const night = phase === 'Noite';
  const dusk = phase === 'Entardecer';
  const dawn = phase === 'Amanhecer';

  if (npcId === 'borin') {
    if (rainy) {
      const waypoints: NpcRoutineWaypoint[] = [
        { tx: 56, ty: 34, waitSec: 6.0, task: 'forge_hammer', statusLabel: 'Forja Sob Toldo', faceDx: -1, faceDy: 0 },
        { tx: 55, ty: 34, waitSec: 4.5, task: 'inspect_wares', statusLabel: 'Secando Aço', faceDx: 1, faceDy: 0 },
      ];
      return {
        targetTx: waypoints[0].tx,
        targetTy: waypoints[0].ty,
        state: 'sheltering_rain',
        statusLabel: 'Tenda da Forja',
        carryLantern: night || dusk,
        carryUmbrella: false,
        greetingLine:
          'A chuva esfria as brasas rápido! Estou mantendo a bigorna seca sob o toldo da forja.',
        task: waypoints[0].task,
        scheduleKey: `borin_rain_${night || dusk ? 'dark' : 'day'}`,
        waypoints,
      };
    }
    if (night) {
      const waypoints: NpcRoutineWaypoint[] = [
        { tx: 51, ty: 24, waitSec: 7.5, task: 'warm_hearth', statusLabel: 'Descanso · Taverna', faceDx: -1, faceDy: -1 },
        { tx: 49, ty: 24, waitSec: 5.5, task: 'inspect_wares', statusLabel: 'Conversa na Taverna', faceDx: 1, faceDy: 0 },
      ];
      return {
        targetTx: waypoints[0].tx,
        targetTy: waypoints[0].ty,
        state: 'tavern_hearth',
        statusLabel: 'Lanterna · Taverna',
        carryLantern: true,
        carryUmbrella: false,
        greetingLine:
          'Depois de um longo dia batendo ferro, nada como a luz da Taverna de Valdora nesta noite.',
        task: waypoints[0].task,
        scheduleKey: 'borin_night',
        waypoints,
      };
    }
    if (dusk) {
      const waypoints: NpcRoutineWaypoint[] = [
        { tx: 53, ty: 31, waitSec: 5.5, task: 'inspect_wares', statusLabel: 'Guardando Ferramentas', faceDx: 1, faceDy: 1 },
        { tx: 54, ty: 34, waitSec: 5.0, task: 'quench_blade', statusLabel: 'Apagando Fornalha', faceDx: 0, faceDy: -1 },
      ];
      return {
        targetTx: waypoints[0].tx,
        targetTy: waypoints[0].ty,
        state: 'night_watch',
        statusLabel: 'Fechando Forja',
        carryLantern: true,
        carryUmbrella: false,
        greetingLine:
          'O sol já vai baixando, Deoor. Estou apagando os últimos carvões antes de recolher as lâminas.',
        task: waypoints[0].task,
        scheduleKey: 'borin_dusk',
        waypoints,
      };
    }
    const waypoints: NpcRoutineWaypoint[] = [
      {
        tx: 54,
        ty: 34,
        waitSec: 6.5,
        task: 'forge_hammer',
        statusLabel: dawn ? 'Acendendo Fornalha' : 'Forjando Aço',
        faceDx: 1,
        faceDy: 0,
      },
      {
        tx: 55,
        ty: 34,
        waitSec: 4.2,
        task: 'quench_blade',
        statusLabel: 'Temperando Lâminas',
        faceDx: 0,
        faceDy: -1,
      },
      {
        tx: 53,
        ty: 34,
        waitSec: 4.5,
        task: 'inspect_wares',
        statusLabel: 'Inspecionando Bigorna',
        faceDx: -1,
        faceDy: 0,
      },
    ];
    return {
      targetTx: waypoints[0].tx,
      targetTy: waypoints[0].ty,
      state: 'working',
      statusLabel: waypoints[0].statusLabel,
      carryLantern: false,
      carryUmbrella: false,
      greetingLine:
        'A forja está no ponto perfeito! Traga Minério de Eldoria e vamos dar forma a uma arma digna.',
      task: waypoints[0].task,
      scheduleKey: `borin_${dawn ? 'dawn' : 'day'}`,
      waypoints,
    };
  }

  if (npcId === 'lyra') {
    if (rainy) {
      const waypoints: NpcRoutineWaypoint[] = [
        { tx: 25, ty: 25, waitSec: 6.5, task: 'shelter_wait', statusLabel: 'Abrigo da Chuva', faceDx: 1, faceDy: 1 },
        { tx: 26, ty: 26, waitSec: 4.5, task: 'patrol_post', statusLabel: 'Vigiando Sob Chuva', faceDx: 0, faceDy: 1 },
      ];
      return {
        targetTx: waypoints[0].tx,
        targetTy: waypoints[0].ty,
        state: 'sheltering_rain',
        statusLabel: 'Abrigo da Chuva',
        carryLantern: night || dusk,
        carryUmbrella: true,
        greetingLine:
          'Mesmo sob a tempestade, a energia das Pedras Antigas continua vibrando. Mantenha-se seco!',
        task: waypoints[0].task,
        scheduleKey: `lyra_rain_${night || dusk ? 'dark' : 'day'}`,
        waypoints,
      };
    }
    if (night) {
      const waypoints: NpcRoutineWaypoint[] = [
        { tx: 27, ty: 26, waitSec: 6.0, task: 'patrol_post', statusLabel: 'Vigília Noturna', faceDx: 1, faceDy: 0 },
        { tx: 28, ty: 28, waitSec: 5.0, task: 'observe_crystal', statusLabel: 'Escutando Floresta', faceDx: 0, faceDy: 1 },
        { tx: 26, ty: 26, waitSec: 5.5, task: 'patrol_post', statusLabel: 'Posto da Clareira', faceDx: -1, faceDy: 0 },
      ];
      return {
        targetTx: waypoints[0].tx,
        targetTy: waypoints[0].ty,
        state: 'night_watch',
        statusLabel: 'Vigília Noturna',
        carryLantern: true,
        carryUmbrella: false,
        greetingLine:
          'Com a queda da noite, os lobos e sombras da floresta ficam mais ousados. Minha lanterna guia os viajantes.',
        task: waypoints[0].task,
        scheduleKey: 'lyra_night',
        waypoints,
      };
    }
    if (dusk) {
      const waypoints: NpcRoutineWaypoint[] = [
        { tx: 28, ty: 27, waitSec: 5.5, task: 'patrol_post', statusLabel: 'Ronda do Crepúsculo', faceDx: 1, faceDy: 0 },
        { tx: 30, ty: 27, waitSec: 4.5, task: 'patrol_post', statusLabel: 'Inspecionando Arco', faceDx: 1, faceDy: 1 },
      ];
      return {
        targetTx: waypoints[0].tx,
        targetTy: waypoints[0].ty,
        state: 'patrol',
        statusLabel: 'Ronda do Crepúsculo',
        carryLantern: true,
        carryUmbrella: false,
        greetingLine:
          'O crepúsculo tinge a clareira de dourado. Fique atento ao caminho para a Vila de Valdora.',
        task: waypoints[0].task,
        scheduleKey: 'lyra_dusk',
        waypoints,
      };
    }
    const waypoints: NpcRoutineWaypoint[] = [
      {
        tx: 29,
        ty: 27,
        waitSec: 6.0,
        task: 'patrol_post',
        statusLabel: dawn ? 'Patrulha Matinal' : 'Vigiando Trilha',
        faceDx: 1,
        faceDy: 0,
      },
      {
        tx: 27,
        ty: 26,
        waitSec: 5.0,
        task: 'observe_crystal',
        statusLabel: 'Lendo Rastros',
        faceDx: -1,
        faceDy: 1,
      },
      {
        tx: 31,
        ty: 27,
        waitSec: 5.0,
        task: 'patrol_post',
        statusLabel: 'Posto Leste',
        faceDx: 1,
        faceDy: 0,
      },
    ];
    return {
      targetTx: waypoints[0].tx,
      targetTy: waypoints[0].ty,
      state: 'patrol',
      statusLabel: waypoints[0].statusLabel,
      carryLantern: false,
      carryUmbrella: false,
      greetingLine:
        'A luz da manhã atravessa as copas da Floresta de Eldoria. Bom momento para treinar e explorar!',
      task: waypoints[0].task,
      scheduleKey: `lyra_${dawn ? 'dawn' : 'day'}`,
      waypoints,
    };
  }

  if (npcId === 'eron') {
    if (rainy) {
      const waypoints: NpcRoutineWaypoint[] = [
        { tx: 47, ty: 24, waitSec: 6.5, task: 'study_tome', statusLabel: 'Abrigo · Taverna', faceDx: 0, faceDy: 1 },
        { tx: 48, ty: 24, waitSec: 5.0, task: 'shelter_wait', statusLabel: 'Catalogando Pergaminhos', faceDx: -1, faceDy: 1 },
      ];
      return {
        targetTx: waypoints[0].tx,
        targetTy: waypoints[0].ty,
        state: 'sheltering_rain',
        statusLabel: 'Abrigo · Taverna',
        carryLantern: night || dusk,
        carryUmbrella: true,
        greetingLine:
          'Meus pergaminhos sobre a Ruptura não podem molhar! Abriguei minhas anotações perto da entrada da taverna.',
        task: waypoints[0].task,
        scheduleKey: `eron_rain_${night || dusk ? 'dark' : 'day'}`,
        waypoints,
      };
    }
    if (night) {
      const waypoints: NpcRoutineWaypoint[] = [
        { tx: 52, ty: 31, waitSec: 7.0, task: 'observe_crystal', statusLabel: 'Leitura Estelar', faceDx: -1, faceDy: 0 },
        { tx: 48, ty: 32, waitSec: 5.5, task: 'study_tome', statusLabel: 'Anotando Constelações', faceDx: 0, faceDy: -1 },
      ];
      return {
        targetTx: waypoints[0].tx,
        targetTy: waypoints[0].ty,
        state: 'night_watch',
        statusLabel: 'Leitura Estelar',
        carryLantern: true,
        carryUmbrella: false,
        greetingLine:
          'À noite as ressonâncias arcanas dos cristais ficam visíveis a olho nu. Observe a fonte com atenção.',
        task: waypoints[0].task,
        scheduleKey: 'eron_night',
        waypoints,
      };
    }
    const waypoints: NpcRoutineWaypoint[] = [
      {
        tx: 46,
        ty: 32,
        waitSec: 6.5,
        task: 'study_tome',
        statusLabel: dusk ? 'Catalogando Ecos' : 'Estudando Runas',
        faceDx: 1,
        faceDy: 0,
      },
      {
        tx: 48,
        ty: 33,
        waitSec: 5.0,
        task: 'observe_crystal',
        statusLabel: 'Medindo Fonte Arcana',
        faceDx: 0,
        faceDy: -1,
      },
      {
        tx: 47,
        ty: 33,
        waitSec: 5.0,
        task: 'study_tome',
        statusLabel: 'Registrando Arquivos',
        faceDx: 1,
        faceDy: -1,
      },
    ];
    return {
      targetTx: waypoints[0].tx,
      targetTy: waypoints[0].ty,
      state: 'working',
      statusLabel: waypoints[0].statusLabel,
      carryLantern: dusk,
      carryUmbrella: false,
      greetingLine:
        'Estou medindo as vibrações dos Núcleos Primordiais na praça central de Valdora.',
      task: waypoints[0].task,
      scheduleKey: `eron_${dusk ? 'dusk' : 'day'}`,
      waypoints,
    };
  }

  if (npcId === 'explorer') {
    if (rainy) {
      const waypoints: NpcRoutineWaypoint[] = [
        { tx: 29, ty: 15, waitSec: 6.5, task: 'shelter_wait', statusLabel: 'Sob as Árvores', faceDx: 0, faceDy: 1 },
        { tx: 28, ty: 15, waitSec: 5.0, task: 'study_tome', statusLabel: 'Protegendo Mapa', faceDx: 1, faceDy: 0 },
      ];
      return {
        targetTx: waypoints[0].tx,
        targetTy: waypoints[0].ty,
        state: 'sheltering_rain',
        statusLabel: 'Sob as Árvores',
        carryLantern: night || dusk,
        carryUmbrella: true,
        greetingLine:
          'Com essa chuva na trilha norte, os rastros somem rápido... tome cuidado dobrado com as feras.',
        task: waypoints[0].task,
        scheduleKey: `explorer_rain_${night || dusk ? 'dark' : 'day'}`,
        waypoints,
      };
    }
    if (night || dusk) {
      const waypoints: NpcRoutineWaypoint[] = [
        { tx: 29, ty: 16, waitSec: 6.5, task: 'patrol_post', statusLabel: 'Vigília Noturna', faceDx: 0, faceDy: 1 },
        { tx: 29, ty: 15, waitSec: 5.0, task: 'warm_hearth', statusLabel: 'Checando Suprimentos', faceDx: -1, faceDy: 0 },
      ];
      return {
        targetTx: waypoints[0].tx,
        targetTy: waypoints[0].ty,
        state: 'night_watch',
        statusLabel: 'Vigília Noturna',
        carryLantern: true,
        carryUmbrella: false,
        greetingLine:
          'Mantenho essa lanterna acesa perto da trilha para ninguém se perder na escuridão dos lobos.',
        task: waypoints[0].task,
        scheduleKey: 'explorer_night',
        waypoints,
      };
    }
    const waypoints: NpcRoutineWaypoint[] = [
      { tx: 31, ty: 9, waitSec: 6.0, task: 'study_tome', statusLabel: 'Mapeando Trilha', faceDx: 1, faceDy: 0 },
      { tx: 29, ty: 11, waitSec: 5.0, task: 'patrol_post', statusLabel: 'Observando Cume', faceDx: 0, faceDy: -1 },
      { tx: 27, ty: 10, waitSec: 4.5, task: 'inspect_wares', statusLabel: 'Ajustando Mochila', faceDx: 1, faceDy: 1 },
    ];
    return {
      targetTx: waypoints[0].tx,
      targetTy: waypoints[0].ty,
      state: 'working',
      statusLabel: 'Mapeando Trilha',
      carryLantern: false,
      carryUmbrella: false,
      greetingLine:
        'Estou recuperando o fôlego e anotando o caminho até as Montanhas e Costa Leste.',
      task: waypoints[0].task,
      scheduleKey: 'explorer_day',
      waypoints,
    };
  }

  const fallbackWaypoints: NpcRoutineWaypoint[] = [
    { tx: 49, ty: 31, waitSec: 8.0, task: 'observe_crystal', statusLabel: 'Observando', faceDx: 0, faceDy: 1 },
  ];
  return {
    targetTx: 49,
    targetTy: 31,
    state: 'working',
    statusLabel: 'Observando',
    carryLantern: night || dusk,
    carryUmbrella: rainy,
    greetingLine: 'A ressonância do seu espírito ecoa por toda Eldoria.',
    task: 'observe_crystal',
    scheduleKey: 'manifestation_default',
    waypoints: fallbackWaypoints,
  };
}

/**
 * Computes deterministic, purposeful local chore waypoints for ambient villagers, farmers, and animals
 * so they perform grounded daily activities (tending stalls, fetching water, tending crops, sheltering)
 * instead of wandering aimlessly.
 */
export function resolveAmbientRoutineWaypoints(
  actorKind: 'villager_a' | 'villager_b' | 'farmer' | 'cow' | 'chicken',
  actorIndex: number,
  homeX: number,
  homeY: number,
  patrolRadiusPx: number,
  phase: TimePhase,
  weather: WeatherKind
): AmbientWaypointPx[] {
  const rt = resolveAmbientRoutine(actorKind, actorIndex, phase, weather);
  const cx = homeX + rt.offsetX;
  const cy = homeY + rt.offsetY;
  const r = Math.max(18, patrolRadiusPx * rt.patrolScale * 0.72);

  if (actorKind === 'cow' || actorKind === 'chicken') {
    const dir = actorIndex % 2 === 0 ? 1 : -1;
    return [
      { x: cx - r * 0.65 * dir, y: cy + r * 0.25, waitSec: 5.5, task: 'tend_crop', faceDx: -dir, faceDy: 1 },
      { x: cx + r * 0.55 * dir, y: cy - r * 0.25, waitSec: 6.0, task: 'shelter_wait', faceDx: dir, faceDy: 1 },
    ];
  }

  if (isRainyWeather(weather)) {
    return [
      { x: cx, y: cy, waitSec: 6.5, task: 'shelter_wait', faceDx: 0, faceDy: 1 },
      { x: cx + (actorIndex % 2 === 0 ? 14 : -14), y: cy + 4, waitSec: 5.5, task: 'inspect_wares', faceDx: 1, faceDy: 1 },
    ];
  }

  if (phase === 'Noite') {
    return [
      { x: cx, y: cy, waitSec: 7.0, task: 'warm_hearth', faceDx: 0, faceDy: 1 },
      { x: cx + (actorIndex % 2 === 0 ? 22 : -22), y: cy - 8, waitSec: 6.0, task: 'patrol_post', faceDx: actorIndex % 2 === 0 ? 1 : -1, faceDy: 1 },
    ];
  }

  if (actorKind === 'farmer') {
    return [
      { x: cx - r * 0.7, y: cy - r * 0.35, waitSec: 6.2, task: 'tend_crop', faceDx: -1, faceDy: 1 },
      { x: cx + r * 0.65, y: cy - r * 0.2, waitSec: 5.8, task: 'tend_crop', faceDx: 1, faceDy: 1 },
      { x: cx, y: cy + r * 0.55, waitSec: 4.8, task: 'fetch_water', faceDx: 0, faceDy: 1 },
    ];
  }

  const sign = actorIndex % 2 === 0 ? 1 : -1;
  return [
    { x: cx - r * 0.65 * sign, y: cy + r * 0.35, waitSec: 5.6, task: 'inspect_wares', faceDx: sign, faceDy: 1 },
    { x: cx + r * 0.7 * sign, y: cy - r * 0.3, waitSec: 5.4, task: 'fetch_water', faceDx: -sign, faceDy: 1 },
    { x: cx, y: cy - r * 0.48, waitSec: 6.0, task: 'patrol_post', faceDx: 0, faceDy: 1 },
  ];
}

/**
 * Computes ambient villagers' & farmers' day/night/rain adjustments:
 * - Animals stay outside with smaller shelter offset in rain
 * - Human villagers open bright umbrellas in rain, hold glowing lanterns at night,
 *   and gather closer to lighted cottages/plaza lamps after dusk.
 */
export function resolveAmbientRoutine(
  actorKind: 'villager_a' | 'villager_b' | 'farmer' | 'cow' | 'chicken',
  actorIndex: number,
  phase: TimePhase,
  weather: WeatherKind
): AmbientRoutinePlan {
  const isHuman = actorKind === 'villager_a' || actorKind === 'villager_b' || actorKind === 'farmer';
  const rainy = isRainyWeather(weather);
  const night = phase === 'Noite';
  const dusk = phase === 'Entardecer';

  if (!isHuman) {
    return {
      offsetX: 0,
      offsetY: 0,
      patrolScale: rainy ? 0.45 : night ? 0.35 : 1.0,
      speedMult: rainy ? 0.65 : night ? 0.45 : 1.0,
      carryLantern: false,
      carryUmbrella: false,
    };
  }

  if (rainy) {
    // Cluster calmly near plaza awnings / cottage porches with umbrellas
    const side = actorIndex % 2 === 0 ? -1 : 1;
    return {
      offsetX: side * 14,
      offsetY: -18,
      patrolScale: 0.42,
      speedMult: 1.15, // brisk step out of the rain
      carryLantern: night || dusk,
      carryUmbrella: true,
    };
  }

  if (night) {
    return {
      offsetX: 0,
      offsetY: -8,
      patrolScale: 0.55,
      speedMult: 0.68, // relaxed evening lantern stroll
      carryLantern: true,
      carryUmbrella: false,
    };
  }

  return {
    offsetX: 0,
    offsetY: 0,
    patrolScale: 1.0,
    speedMult: dusk ? 0.85 : 1.0,
    carryLantern: dusk,
    carryUmbrella: false,
  };
}
