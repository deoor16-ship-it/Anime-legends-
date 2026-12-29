export type TimePhase = 'Amanhecer' | 'Dia' | 'Entardecer' | 'Noite';

export type WeatherKind = 'Limpo' | 'Nublado' | 'Chuva' | 'Tempestade' | 'Neve' | 'Brisa Mística';

export interface AtmosphereOverlayStyle {
  color: number;
  alpha: number;
  fireflyBoost: number;
  playerLanternAlpha: number;
  rainIntensity: number; // 0 (none) .. 1 (heavy storm)
  snowIntensity: number; // 0 (none) .. 1 (blizzard/frost)
  fogIntensity: number; // 0 (none) .. 1 (dense mist)
  mistAlpha: number;
}

export interface WeatherParticleConfig {
  dayNightFactor: number; // 0.6 (bright noon) .. 1.35 (midnight/dawn atmospheric boost)
  rain: {
    farCount: number;
    nearCount: number;
    farAlpha: number;
    nearAlpha: number;
    speedScale: number;
    windAngle: number;
    splashRate: number;
  };
  snow: {
    farCount: number;
    nearCount: number;
    alpha: number;
    speedScale: number;
    swayAmp: number;
  };
  fog: {
    layerCount: number;
    alpha: number;
    driftSpeed: number;
    tint: number;
  };
}

export interface RegionWeatherIntensity {
  rainMult: number;
  snowMult: number;
  fogMult: number;
  ambientSnowFactor: number;
  ambientRainFactor: number;
  mistTint: number;
}

export interface AtmosphereHudState {
  clock: string;
  phase: TimePhase;
  weather: WeatherKind;
  cycleProgress: number; // 0..1 where 0.0 = 00:00, 0.5 = 12:00
  dayCount?: number;
  isBloodMoon?: boolean;
}

export function isBloodMoonActive(dayCount: number, phase: TimePhase): boolean {
  return dayCount >= 10 && dayCount % 10 === 0 && phase === 'Noite';
}

export function advanceAtmosphereCycle(
  prevCycle: number,
  prevDayCount: number,
  deltaCycle: number
): { cycleProgress: number; dayCount: number; wrappedDay: boolean } {
  const raw = prevCycle + deltaCycle;
  const wrappedDays = Math.floor(raw);
  const nextCycle = normalizeCycle(raw);
  const nextDayCount = Math.max(1, prevDayCount + Math.max(0, wrappedDays));
  return {
    cycleProgress: nextCycle,
    dayCount: nextDayCount,
    wrappedDay: wrappedDays >= 1,
  };
}

/** Full 24h Eldoria cycle takes 1440 real seconds (60 real seconds = 1 in-game hour). */
export const DAY_CYCLE_DURATION_SECONDS = 1440;

/** Default starting point in the day cycle (~08:40 — bright sunlit Zenonia 4 morning). */
export const DEFAULT_START_CYCLE = 0.36;

/**
 * Computes weather particle intensity multipliers based on the map region where
 * the player currently stands, creating distinct regional microclimates.
 */
export function getRegionWeatherIntensity(
  regionName: string,
  weather: WeatherKind
): RegionWeatherIntensity {
  if (regionName === 'Picos Glaciais') {
    return {
      rainMult: 0.15,
      snowMult: 1.45,
      fogMult: 1.15,
      ambientSnowFactor: weather === 'Limpo' ? 0.38 : weather === 'Nublado' || weather === 'Brisa Mística' ? 0.62 : 0,
      ambientRainFactor: 0,
      mistTint: 0xe0f2fe,
    };
  }
  if (regionName === 'Costa Esmeralda' || regionName === 'Região das Águas') {
    return {
      rainMult: 1.25,
      snowMult: 0.65,
      fogMult: 1.2,
      ambientSnowFactor: 0,
      ambientRainFactor: weather === 'Nublado' || weather === 'Brisa Mística' ? 0.24 : 0,
      mistTint: 0x7dd3fc,
    };
  }
  if (
    regionName === 'Floresta Sombria' ||
    regionName === 'Ruínas Esquecidas' ||
    regionName === 'Covil do Guardião'
  ) {
    return {
      rainMult: 1.3,
      snowMult: 0.7,
      fogMult: 1.45,
      ambientSnowFactor: 0,
      ambientRainFactor: 0,
      mistTint: 0xa855f7,
    };
  }
  if (
    regionName === 'Deserto de Solara' ||
    regionName === 'Cratera Ignis' ||
    regionName === 'Santuário Magma'
  ) {
    const isVolcanic = regionName === 'Cratera Ignis' || regionName === 'Santuário Magma';
    return {
      rainMult: isVolcanic ? 0.12 : 0.18,
      snowMult: 0.08,
      fogMult: isVolcanic ? 1.18 : 0.95,
      ambientSnowFactor: 0,
      ambientRainFactor: 0,
      mistTint: isVolcanic ? 0xf97316 : 0xf59e0b,
    };
  }
  if (regionName === 'Planícies de Galope' || regionName === 'Campos e Fazendas') {
    return {
      rainMult: 1.05,
      snowMult: 1.05,
      fogMult: 0.9,
      ambientSnowFactor: 0,
      ambientRainFactor: 0,
      mistTint: 0xcbd5e1,
    };
  }
  if (
    regionName === 'Bosque dos Cristais' ||
    regionName === 'Floresta de Eldoria' ||
    regionName === 'Trilha Norte dos Lobos' ||
    regionName === 'Clareira dos Slimes'
  ) {
    return {
      rainMult: 1.02,
      snowMult: 0.95,
      fogMult: 1.08,
      ambientSnowFactor: 0,
      ambientRainFactor: 0,
      mistTint: regionName === 'Bosque dos Cristais' ? 0xc084fc : 0x94a3b8,
    };
  }
  // Vila de Valdora & fallback
  return {
    rainMult: 0.85,
    snowMult: 0.9,
    fogMult: 0.85,
    ambientSnowFactor: 0,
    ambientRainFactor: 0,
    mistTint: 0x94a3b8,
  };
}

export function normalizeCycle(cycleProgress: number): number {
  const mod = cycleProgress % 1;
  return mod < 0 ? mod + 1 : mod;
}

export function formatGameClock(cycleProgress: number): string {
  const norm = normalizeCycle(cycleProgress);
  const totalMinutes = Math.floor(norm * 24 * 60 + 1e-6) % (24 * 60);
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getTimePhase(cycleProgress: number): TimePhase {
  const norm = normalizeCycle(cycleProgress);
  const hour = norm * 24;
  if (hour >= 5 && hour < 8) return 'Amanhecer';
  if (hour >= 8 && hour < 17) return 'Dia';
  if (hour >= 17 && hour < 20) return 'Entardecer';
  return 'Noite';
}

function lerp(a: number, b: number, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return a + (b - a) * clamped;
}

function lerpRgbColor(c1: number, c2: number, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const r1 = (c1 >> 16) & 0xff;
  const g1 = (c1 >> 8) & 0xff;
  const b1 = c1 & 0xff;

  const r2 = (c2 >> 16) & 0xff;
  const g2 = (c2 >> 8) & 0xff;
  const b2 = c2 & 0xff;

  const r = Math.round(lerp(r1, r2, clamped));
  const g = Math.round(lerp(g1, g2, clamped));
  const b = Math.round(lerp(b1, b2, clamped));
  return (r << 16) | (g << 8) | b;
}

interface CycleStop {
  hour: number;
  color: number;
  alpha: number;
  fireflyBoost: number;
  lanternAlpha: number;
}

const CYCLE_STOPS: CycleStop[] = [
  { hour: 0, color: 0x091026, alpha: 0.48, fireflyBoost: 1.0, lanternAlpha: 0.34 },
  { hour: 4.5, color: 0x0b132b, alpha: 0.44, fireflyBoost: 0.95, lanternAlpha: 0.3 },
  { hour: 6.2, color: 0xf59e0b, alpha: 0.16, fireflyBoost: 0.45, lanternAlpha: 0.1 },
  { hour: 8.5, color: 0xfef3c7, alpha: 0.0, fireflyBoost: 0.12, lanternAlpha: 0.0 },
  { hour: 16.0, color: 0xfef3c7, alpha: 0.0, fireflyBoost: 0.15, lanternAlpha: 0.0 },
  { hour: 18.2, color: 0xea580c, alpha: 0.22, fireflyBoost: 0.55, lanternAlpha: 0.16 },
  { hour: 20.0, color: 0x1e1b4b, alpha: 0.4, fireflyBoost: 0.9, lanternAlpha: 0.28 },
  { hour: 24.0, color: 0x091026, alpha: 0.48, fireflyBoost: 1.0, lanternAlpha: 0.34 },
];

export function computeAtmosphereOverlay(
  cycleProgress: number,
  weather: WeatherKind,
  inDungeon: boolean,
  regionName: string,
  isBloodMoon = false
): AtmosphereOverlayStyle {
  if (inDungeon) {
    return {
      color: 0x1a0b09,
      alpha: 0.34,
      fireflyBoost: 0.85,
      playerLanternAlpha: 0.32,
      rainIntensity: 0,
      snowIntensity: 0,
      fogIntensity: 0.22,
      mistAlpha: 0.08,
    };
  }

  const hour = normalizeCycle(cycleProgress) * 24;
  let prev = CYCLE_STOPS[0];
  let next = CYCLE_STOPS[CYCLE_STOPS.length - 1];
  for (let i = 0; i < CYCLE_STOPS.length - 1; i++) {
    if (hour >= CYCLE_STOPS[i].hour && hour <= CYCLE_STOPS[i + 1].hour) {
      prev = CYCLE_STOPS[i];
      next = CYCLE_STOPS[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, next.hour - prev.hour);
  const t = (hour - prev.hour) / span;

  let color = lerpRgbColor(prev.color, next.color, t);
  let alpha = lerp(prev.alpha, next.alpha, t);
  const fireflyBoost = lerp(prev.fireflyBoost, next.fireflyBoost, t);
  const playerLanternAlpha = lerp(prev.lanternAlpha, next.lanternAlpha, t);

  const regional = getRegionWeatherIntensity(regionName, weather);
  let rainIntensity = regional.ambientRainFactor;
  let snowIntensity = regional.ambientSnowFactor;
  let fogIntensity = hour < 7.5 || hour >= 19.5 ? 0.28 : 0.06;
  let mistAlpha = 0;

  if (weather === 'Nublado') {
    color = lerpRgbColor(color, 0x334155, 0.42);
    alpha = Math.min(0.62, alpha + 0.08);
    fogIntensity = Math.max(fogIntensity, 0.52);
    mistAlpha = 0.08;
  } else if (weather === 'Chuva') {
    color = lerpRgbColor(color, 0x1e3a5f, 0.55);
    alpha = Math.min(0.66, alpha + 0.16);
    rainIntensity = Math.max(rainIntensity, 0.65 * regional.rainMult);
    fogIntensity = Math.max(fogIntensity, 0.45);
    mistAlpha = 0.11;
  } else if (weather === 'Tempestade') {
    color = lerpRgbColor(color, 0x0f172a, 0.68);
    alpha = Math.min(0.72, alpha + 0.24);
    rainIntensity = Math.max(rainIntensity, 1.0 * regional.rainMult);
    fogIntensity = Math.max(fogIntensity, 0.72);
    mistAlpha = 0.16;
  } else if (weather === 'Neve') {
    color = lerpRgbColor(color, 0xcbd5e1, 0.34);
    alpha = Math.min(0.58, alpha + 0.09);
    snowIntensity = Math.max(snowIntensity, 1.0 * regional.snowMult);
    rainIntensity = 0;
    fogIntensity = Math.max(fogIntensity, 0.42);
    mistAlpha = 0.1;
  } else if (weather === 'Brisa Mística') {
    color = lerpRgbColor(color, 0x4c1d95, 0.35);
    alpha = Math.min(0.62, alpha + 0.07);
    fogIntensity = Math.max(fogIntensity, 0.58);
    mistAlpha = 0.1;
  }

  if (regionName === 'Covil do Guardião' || regionName === 'Ruínas Esquecidas' || regionName === 'Floresta Sombria') {
    color = lerpRgbColor(color, 0x2e1065, 0.32);
    alpha = Math.min(0.74, Math.max(alpha, 0.16) + 0.06);
    fogIntensity = Math.min(1, fogIntensity + 0.18);
  }

  if (isBloodMoon) {
    color = lerpRgbColor(color, 0x991b1b, 0.62);
    alpha = Math.min(0.76, Math.max(0.46, alpha + 0.1));
    fogIntensity = Math.min(1.15, Math.max(0.42, fogIntensity + 0.2));
    mistAlpha = Math.max(mistAlpha, 0.16);
  }

  return {
    color,
    alpha: Number(alpha.toFixed(3)),
    fireflyBoost: Number(fireflyBoost.toFixed(3)),
    playerLanternAlpha: Number(playerLanternAlpha.toFixed(3)),
    rainIntensity: Number(Math.min(1.4, rainIntensity).toFixed(3)),
    snowIntensity: Number(Math.min(1.45, snowIntensity).toFixed(3)),
    fogIntensity: Number(Math.min(1.2, fogIntensity * regional.fogMult).toFixed(3)),
    mistAlpha,
  };
}

/**
 * Computes layered weather particle densities, opacity, and speeds synchronized
 * with both the day-night cycle and the player's current map region intensity.
 */
export function computeWeatherParticleConfig(
  cycleProgress: number,
  weather: WeatherKind,
  inDungeon: boolean,
  regionName: string
): WeatherParticleConfig {
  const norm = normalizeCycle(cycleProgress);
  const hour = norm * 24;
  // Day-night intensity wave: peaks at midnight/dawn (1.28-1.35), calmer at midday (0.72)
  const nightWeight = 0.5 + 0.5 * Math.cos((hour / 24) * Math.PI * 2);
  const dayNightFactor = Number((0.72 + nightWeight * 0.62).toFixed(3));
  const overlay = computeAtmosphereOverlay(norm, weather, inDungeon, regionName);
  const regional = getRegionWeatherIntensity(regionName, weather);

  if (inDungeon) {
    return {
      dayNightFactor,
      rain: { farCount: 0, nearCount: 0, farAlpha: 0, nearAlpha: 0, speedScale: 0, windAngle: 0, splashRate: 0 },
      snow: { farCount: 0, nearCount: 0, alpha: 0, speedScale: 0, swayAmp: 0 },
      fog: { layerCount: 4, alpha: 0.11, driftSpeed: 14, tint: 0x3b1d2e },
    };
  }

  const rainBase = overlay.rainIntensity;
  const rainFactor = rainBase > 0 ? Math.min(1.45, rainBase * (0.85 + nightWeight * 0.4)) : 0;
  const snowBase = overlay.snowIntensity;
  const snowFactor = snowBase > 0 ? Math.min(1.5, snowBase * (0.85 + nightWeight * 0.38)) : 0;
  const fogFactor = Math.min(1.2, overlay.fogIntensity * dayNightFactor);

  const fogTint =
    weather === 'Brisa Mística' || regionName === 'Floresta Sombria' || regionName === 'Covil do Guardião'
      ? 0xa855f7
      : weather === 'Neve' || regionName === 'Picos Glaciais'
      ? 0xe0f2fe
      : hour >= 17 && hour < 20
      ? 0xfb923c
      : hour >= 5 && hour < 8
      ? 0xfde68a
      : regional.mistTint;

  return {
    dayNightFactor,
    rain: {
      farCount: Math.round(rainFactor * 55),
      nearCount: Math.round(rainFactor * 75),
      farAlpha: Number(Math.min(0.42, rainFactor * 0.28).toFixed(3)),
      nearAlpha: Number(Math.min(0.72, rainFactor * 0.58).toFixed(3)),
      speedScale: Number((0.85 + rainBase * 0.45 + nightWeight * 0.15).toFixed(2)),
      windAngle: weather === 'Tempestade' ? 0.34 : 0.2,
      splashRate: Number(Math.min(1.1, rainFactor * 0.85).toFixed(2)),
    },
    snow: {
      farCount: Math.round(snowFactor * 42),
      nearCount: Math.round(snowFactor * 48),
      alpha: Number(Math.min(0.9, snowFactor * 0.65).toFixed(3)),
      speedScale: Number((0.75 + snowBase * 0.35 + nightWeight * 0.15).toFixed(2)),
      swayAmp: weather === 'Neve' ? 28 : 18,
    },
    fog: {
      layerCount: fogFactor > 0.1 ? Math.min(10, 3 + Math.round(fogFactor * 7)) : 0,
      alpha: Number(Math.min(0.36, fogFactor * 0.24).toFixed(3)),
      driftSpeed: weather === 'Tempestade' ? 42 : weather === 'Brisa Mística' ? 26 : 16,
      tint: fogTint,
    },
  };
}

export function pickNextWeather(
  current: WeatherKind,
  regionName: string,
  rngVal: number
): { weather: WeatherKind; durationSeconds: number } {
  const r = Math.max(0, Math.min(0.9999, rngVal));
  const pool: WeatherKind[] =
    regionName === 'Picos Glaciais'
      ? ['Neve', 'Neve', 'Nublado', 'Limpo']
      : regionName === 'Covil do Guardião' || regionName === 'Ruínas Esquecidas' || regionName === 'Floresta Sombria'
      ? ['Nublado', 'Chuva', 'Tempestade', 'Brisa Mística', 'Limpo']
      : regionName === 'Vila de Valdora'
      ? ['Limpo', 'Limpo', 'Nublado', 'Chuva', 'Brisa Mística']
      : ['Limpo', 'Nublado', 'Chuva', 'Chuva', 'Tempestade', 'Neve'];

  const filtered = pool.filter((w) => w !== current);
  const chosen = filtered[Math.floor(r * filtered.length)] ?? 'Limpo';
  const durationSeconds = 20 + Math.round(r * 16);
  return { weather: chosen, durationSeconds };
}

export function parseAtmosphereQueryParams(search: string): {
  cycleProgress?: number;
  weather?: WeatherKind;
  dayCount?: number;
} {
  const params = new URLSearchParams(search);
  const timeParam = params.get('time')?.toLowerCase().trim();
  const weatherParam = params.get('weather')?.toLowerCase().trim();
  const dayParam = params.get('day')?.trim();
  const bloodMoonParam = params.get('bloodmoon')?.toLowerCase().trim();

  let cycleProgress: number | undefined;
  if (timeParam === 'dawn' || timeParam === 'amanhecer') cycleProgress = 6.2 / 24;
  else if (timeParam === 'day' || timeParam === 'dia') cycleProgress = 12 / 24;
  else if (timeParam === 'dusk' || timeParam === 'entardecer') cycleProgress = 18.2 / 24;
  else if (timeParam === 'night' || timeParam === 'noite') cycleProgress = 22.5 / 24;
  else if (timeParam && /^\d{1,2}:\d{2}$/.test(timeParam)) {
    const [hh, mm] = timeParam.split(':').map(Number);
    if (hh >= 0 && hh < 24 && mm >= 0 && mm < 60) {
      cycleProgress = (hh * 60 + mm) / (24 * 60);
    }
  }

  let weather: WeatherKind | undefined;
  if (weatherParam === 'clear' || weatherParam === 'limpo') weather = 'Limpo';
  else if (weatherParam === 'cloudy' || weatherParam === 'nublado') weather = 'Nublado';
  else if (weatherParam === 'rain' || weatherParam === 'chuva') weather = 'Chuva';
  else if (weatherParam === 'storm' || weatherParam === 'tempestade') weather = 'Tempestade';
  else if (weatherParam === 'snow' || weatherParam === 'neve') weather = 'Neve';
  else if (weatherParam === 'mystic' || weatherParam === 'brisa') weather = 'Brisa Mística';

  let dayCount: number | undefined;
  if (dayParam && /^\d+$/.test(dayParam)) {
    const parsedDay = Number.parseInt(dayParam, 10);
    if (parsedDay >= 1) dayCount = parsedDay;
  }
  if (bloodMoonParam === '1' || bloodMoonParam === 'true') {
    dayCount = dayCount && dayCount % 10 === 0 ? dayCount : 10;
    if (cycleProgress === undefined) {
      cycleProgress = 22.5 / 24;
    }
  }

  return { cycleProgress, weather, dayCount };
}
