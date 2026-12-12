export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';

export type WeatherConditionId =
  | 'clear'
  | 'cloudy'
  | 'rain'
  | 'heavy_rain'
  | 'fog'
  | 'dense_fog'
  | 'snow';

export interface SeasonPalette {
  id: SeasonId;
  label: string;
  emoji: string;
  outerBackdropHex: string;
  cityGrassHex: string;
  countryGrassHex: string;
  lawnStripeRgba: string;
  treeBaseColors: string[];
  treeHighlightColors: string[];
  ambientTintRgba: string | null;
}

export interface LiveWeatherState {
  season: SeasonId;
  seasonLabel: string;
  seasonEmoji: string;
  condition: WeatherConditionId;
  conditionLabel: string;
  conditionEmoji: string;
  temperatureC: number;
  rainIntensity: number; // 0..1
  fogDensity: number; // 0..1
  snowIntensity: number; // 0..1
  windStrength: number; // 0..1
  roadGripMult: number; // 0.62..1.0
  brakingMult: number; // 0.66..1.0
  requiresHeadlights: boolean;
  visibilityLabel: string;
  palette: SeasonPalette;
}

export const SEASON_PALETTES: Record<SeasonId, SeasonPalette> = {
  spring: {
    id: 'spring',
    label: 'Wiosna',
    emoji: '🌸',
    outerBackdropHex: '#1f3b23',
    cityGrassHex: '#559148',
    countryGrassHex: '#4b8640',
    lawnStripeRgba: 'rgba(255,255,255,0.045)',
    treeBaseColors: ['#2f7a34', '#398a3f', '#2d6e32', '#d9779b', '#e2e8f0'],
    treeHighlightColors: ['#4ea854', '#5ebd64', '#46914c', '#fbcfe8', '#ffffff'],
    ambientTintRgba: 'rgba(254, 249, 195, 0.03)',
  },
  summer: {
    id: 'summer',
    label: 'Lato',
    emoji: '☀️',
    outerBackdropHex: '#1e3221',
    cityGrassHex: '#4c7c44',
    countryGrassHex: '#42713b',
    lawnStripeRgba: 'rgba(255,255,255,0.035)',
    treeBaseColors: ['#2f6830', '#275c28', '#357336'],
    treeHighlightColors: ['#3f8440', '#387a39', '#4b944c'],
    ambientTintRgba: 'rgba(253, 224, 71, 0.025)',
  },
  autumn: {
    id: 'autumn',
    label: 'Jesień',
    emoji: '🍂',
    outerBackdropHex: '#33291b',
    cityGrassHex: '#7c743a',
    countryGrassHex: '#6e6233',
    lawnStripeRgba: 'rgba(245, 158, 11, 0.045)',
    treeBaseColors: ['#b45309', '#c2410c', '#a16207', '#991b1b', '#65712b'],
    treeHighlightColors: ['#f59e0b', '#fb923c', '#eab308', '#dc2626', '#84923a'],
    ambientTintRgba: 'rgba(217, 119, 6, 0.065)',
  },
  winter: {
    id: 'winter',
    label: 'Zima',
    emoji: '❄️',
    outerBackdropHex: '#4f6072',
    cityGrassHex: '#dce6f1',
    countryGrassHex: '#d0ddeb',
    lawnStripeRgba: 'rgba(255,255,255,0.16)',
    treeBaseColors: ['#577568', '#4a685b', '#627d70', '#506b63'],
    treeHighlightColors: ['#f3f7fb', '#e8f0f8', '#f8fafc', '#eef4fa'],
    ambientTintRgba: 'rgba(186, 230, 253, 0.06)',
  },
};

export const WEATHER_CONDITION_META: Record<
  WeatherConditionId,
  { label: string; emoji: string; visibilityLabel: string }
> = {
  clear: { label: 'Słonecznie', emoji: '☀️', visibilityLabel: 'Bardzo dobra' },
  cloudy: { label: 'Pochmurno', emoji: '☁️', visibilityLabel: 'Dobra' },
  rain: { label: 'Deszcz', emoji: '🌧️', visibilityLabel: 'Ograniczona' },
  heavy_rain: { label: 'Ulewa', emoji: '⛈️', visibilityLabel: 'Słaba (ślisko!)' },
  fog: { label: 'Mgła', emoji: '🌫️', visibilityLabel: 'Ograniczona' },
  dense_fog: { label: 'Gęsta mgła', emoji: '🌁', visibilityLabel: 'Bardzo słaba!' },
  snow: { label: 'Śnieg', emoji: '🌨️', visibilityLabel: 'Śliska nawierzchnia' },
};

/**
 * Resolves calendar Polish astronomical/meteorological season from YYYY-MM-DD.
 */
export function getSeasonFromIsoDate(isoDate: string): SeasonId {
  const parts = (isoDate || '').split('-');
  const month = Number(parts[1]) || 6;
  const day = Number(parts[2]) || 15;
  const md = month * 100 + day;
  if (md >= 321 && md <= 620) return 'spring';
  if (md >= 621 && md <= 922) return 'summer';
  if (md >= 923 && md <= 1220) return 'autumn';
  return 'winter';
}

function deterministicHash01(seedStr: string): number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

/**
 * Deterministically picks realistic Polish weather for the current date, 3-hour block, and season.
 */
export function getAutoWeatherForDateAndSeason(
  isoDate: string,
  timeMinutes: number,
  season: SeasonId
): WeatherConditionId {
  const block3h = Math.floor(((timeMinutes % 1440) + 1440) % 1440 / 180);
  const isEarlyMorning = block3h <= 2 || block3h >= 7; // higher fog odds at dawn/evening
  const r = deterministicHash01(`${isoDate}_${block3h}_${season}_wx`);

  if (season === 'spring') {
    if (r < 0.34) return 'clear';
    if (r < 0.56) return 'cloudy';
    if (r < 0.78) return 'rain';
    if (r < 0.87) return 'heavy_rain';
    if (r < (isEarlyMorning ? 0.96 : 0.94)) return 'fog';
    return 'dense_fog';
  }
  if (season === 'summer') {
    if (r < 0.52) return 'clear';
    if (r < 0.70) return 'cloudy';
    if (r < 0.84) return 'rain';
    if (r < 0.93) return 'heavy_rain';
    return isEarlyMorning ? 'fog' : 'clear';
  }
  if (season === 'autumn') {
    if (r < 0.16) return 'clear';
    if (r < 0.36) return 'cloudy';
    if (r < 0.60) return 'rain';
    if (r < 0.72) return 'heavy_rain';
    if (r < 0.88) return 'fog';
    return 'dense_fog';
  }
  // winter
  if (r < 0.22) return 'clear';
  if (r < 0.42) return 'cloudy';
  if (r < 0.74) return 'snow';
  if (r < 0.84) return 'fog';
  if (r < 0.93) return 'dense_fog';
  return 'rain'; // odwilż / deszcz ze śniegiem
}

export function resolveLiveWeatherState(params: {
  isoDate: string;
  timeMinutes: number;
  seasonOverride?: SeasonId | 'auto';
  weatherOverride?: WeatherConditionId | 'auto';
}): LiveWeatherState {
  const season: SeasonId =
    params.seasonOverride && params.seasonOverride !== 'auto'
      ? params.seasonOverride
      : getSeasonFromIsoDate(params.isoDate);

  const condition: WeatherConditionId =
    params.weatherOverride && params.weatherOverride !== 'auto'
      ? params.weatherOverride
      : getAutoWeatherForDateAndSeason(params.isoDate, params.timeMinutes, season);

  const palette = SEASON_PALETTES[season];
  const meta = WEATHER_CONDITION_META[condition];

  // Realistic temperature by season + time of day + weather
  const hour = (((params.timeMinutes % 1440) + 1440) % 1440) / 60;
  const diurnalOffset = Math.sin(((hour - 8) / 24) * Math.PI * 2) * 4;
  const baseTempBySeason: Record<SeasonId, number> = {
    spring: 14,
    summer: 25,
    autumn: 9,
    winter: -3,
  };
  let temp = baseTempBySeason[season] + diurnalOffset;
  if (condition === 'rain' || condition === 'heavy_rain') temp -= 2.5;
  if (condition === 'fog' || condition === 'dense_fog') temp -= 2;
  if (condition === 'snow') temp = Math.min(-1, temp - 2);
  const temperatureC = Math.round(temp);

  const rainIntensity =
    condition === 'heavy_rain' ? 1.0 : condition === 'rain' ? 0.58 : 0;
  const fogDensity =
    condition === 'dense_fog'
      ? 1.0
      : condition === 'fog'
        ? 0.58
        : condition === 'heavy_rain'
          ? 0.22
          : condition === 'snow'
            ? 0.2
            : 0;
  const snowIntensity =
    condition === 'snow' ? 0.85 : season === 'winter' && condition === 'cloudy' ? 0.16 : 0;
  const windStrength =
    condition === 'heavy_rain'
      ? 0.95
      : condition === 'rain' || condition === 'snow'
        ? 0.55
        : season === 'autumn'
          ? 0.45
          : 0.2;

  // Driving grip & braking multipliers
  let roadGripMult = 1.0;
  let brakingMult = 1.0;
  if (season === 'winter') {
    roadGripMult *= 0.84;
    brakingMult *= 0.82;
  }
  if (condition === 'rain') {
    roadGripMult *= 0.86;
    brakingMult *= 0.84;
  } else if (condition === 'heavy_rain') {
    roadGripMult *= 0.76;
    brakingMult *= 0.74;
  } else if (condition === 'snow') {
    roadGripMult *= 0.74;
    brakingMult *= 0.72;
  } else if (condition === 'dense_fog') {
    roadGripMult *= 0.94;
  }

  const requiresHeadlights =
    condition === 'rain' ||
    condition === 'heavy_rain' ||
    condition === 'fog' ||
    condition === 'dense_fog' ||
    condition === 'snow';

  return {
    season,
    seasonLabel: palette.label,
    seasonEmoji: palette.emoji,
    condition,
    conditionLabel: meta.label,
    conditionEmoji: meta.emoji,
    temperatureC,
    rainIntensity,
    fogDensity,
    snowIntensity,
    windStrength,
    roadGripMult: Math.max(0.58, Math.min(1, roadGripMult)),
    brakingMult: Math.max(0.6, Math.min(1, brakingMult)),
    requiresHeadlights,
    visibilityLabel: meta.visibilityLabel,
    palette,
  };
}
