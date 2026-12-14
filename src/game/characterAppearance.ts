import type {
  CharacterHairStyle,
  CharacterPresetId,
  PlayerAppearance,
  PlayerGender,
  SaveGame,
} from './types';

export interface CharacterPresetSpec {
  id: CharacterPresetId;
  name: string;
  tagline: string;
  gender: PlayerGender;
  skinHex: string;
  hairStyle: CharacterHairStyle;
  hairHex: string;
  eyeHex: string;
}

export interface ColorOptionSpec {
  id: string;
  label: string;
  hex: string;
}

export interface HairStyleOptionSpec {
  id: CharacterHairStyle;
  label: string;
  recommendedGender?: PlayerGender | 'any';
}

export const SKIN_TONE_OPTIONS: ColorOptionSpec[] = [
  { id: 'porcelain', label: 'Jasna', hex: '#f8d7c0' },
  { id: 'fair_warm', label: 'Naturalna jasna', hex: '#f2c5a3' },
  { id: 'olive', label: 'Oliwkowa', hex: '#e2ac84' },
  { id: 'tan', label: 'Śniada', hex: '#cc8f63' },
  { id: 'brown', label: 'Karmelowa', hex: '#a86b43' },
  { id: 'deep', label: 'Ciemna', hex: '#76462a' },
];

export const HAIR_COLOR_OPTIONS: ColorOptionSpec[] = [
  { id: 'espresso', label: 'Ciemny brąz', hex: '#2c1e16' },
  { id: 'jet_black', label: 'Czerń', hex: '#14171f' },
  { id: 'chestnut', label: 'Kasztanowy', hex: '#5c2e1c' },
  { id: 'honey_blonde', label: 'Blond', hex: '#d4a359' },
  { id: 'ash_blonde', label: 'Jasny blond', hex: '#e5c88c' },
  { id: 'copper', label: 'Rudy', hex: '#a84422' },
  { id: 'platinum', label: 'Srebrny', hex: '#cbd5e1' },
];

export const EYE_COLOR_OPTIONS: ColorOptionSpec[] = [
  { id: 'blue', label: 'Niebieskie', hex: '#2563eb' },
  { id: 'hazel', label: 'Piwne', hex: '#784421' },
  { id: 'green', label: 'Zielone', hex: '#15803d' },
  { id: 'slate', label: 'Szare', hex: '#475569' },
  { id: 'dark', label: 'Ciemne', hex: '#1e1b18' },
];

export const HAIR_STYLE_OPTIONS: HairStyleOptionSpec[] = [
  { id: 'short_fade', label: 'Krótkie (Fade)', recommendedGender: 'male' },
  { id: 'textured_crop', label: 'Textured Crop', recommendedGender: 'male' },
  { id: 'curly_top', label: 'Kręcone na górze', recommendedGender: 'male' },
  { id: 'slick_back', label: 'Zaczesane do tyłu', recommendedGender: 'male' },
  { id: 'long_straight', label: 'Długie proste', recommendedGender: 'female' },
  { id: 'wavy_bob', label: 'Falowany bob', recommendedGender: 'female' },
  { id: 'high_ponytail', label: 'Wysoki kucyk', recommendedGender: 'female' },
  { id: 'layered_waves', label: 'Długie fale', recommendedGender: 'female' },
];

export const CHARACTER_PRESETS: CharacterPresetSpec[] = [
  {
    id: 'kuba_street',
    name: 'Kuba · Street',
    tagline: 'Klasyczny miejski styl, krótkie cięcie i pewny krok',
    gender: 'male',
    skinHex: '#f2c5a3',
    hairStyle: 'textured_crop',
    hairHex: '#2c1e16',
    eyeHex: '#2563eb',
  },
  {
    id: 'maja_urban',
    name: 'Maja · Urban',
    tagline: 'Nowoczesna energia, wysokie upięcie i wyraziste spojrzenie',
    gender: 'female',
    skinHex: '#f8d7c0',
    hairStyle: 'high_ponytail',
    hairHex: '#5c2e1c',
    eyeHex: '#15803d',
  },
  {
    id: 'oskar_classic',
    name: 'Oskar · Classic',
    tagline: 'Elegancki profil pod biznes, garnitury i spotkania',
    gender: 'male',
    skinHex: '#f8d7c0',
    hairStyle: 'slick_back',
    hairHex: '#14171f',
    eyeHex: '#475569',
  },
  {
    id: 'zuzia_vibe',
    name: 'Zuzia · Vibe',
    tagline: 'Swobodny falowany bob i miedziany charakter',
    gender: 'female',
    skinHex: '#f2c5a3',
    hairStyle: 'wavy_bob',
    hairHex: '#a84422',
    eyeHex: '#15803d',
  },
  {
    id: 'natan_sport',
    name: 'Natan · Sport',
    tagline: 'Dynamiczny sportowy wygląd i ciemne loki',
    gender: 'male',
    skinHex: '#cc8f63',
    hairStyle: 'curly_top',
    hairHex: '#14171f',
    eyeHex: '#784421',
  },
  {
    id: 'lena_minimal',
    name: 'Lena · Minimal',
    tagline: 'Prosta fryzura, jasny blond i chłodny minimalizm',
    gender: 'female',
    skinHex: '#f8d7c0',
    hairStyle: 'long_straight',
    hairHex: '#e5c88c',
    eyeHex: '#2563eb',
  },
  {
    id: 'kacper_prestige',
    name: 'Kacper · Blond',
    tagline: 'Świeży fade i jasne włosy na każdy styl',
    gender: 'male',
    skinHex: '#e2ac84',
    hairStyle: 'short_fade',
    hairHex: '#d4a359',
    eyeHex: '#2563eb',
  },
  {
    id: 'wiktoria_studio',
    name: 'Wiktoria · Studio',
    tagline: 'Oliwkowa cera, długie ciemne fale i pełen szyk',
    gender: 'female',
    skinHex: '#e2ac84',
    hairStyle: 'layered_waves',
    hairHex: '#14171f',
    eyeHex: '#784421',
  },
];

export const DEFAULT_PLAYER_APPEARANCE: PlayerAppearance = {
  presetId: 'kuba_street',
  gender: 'male',
  skinHex: '#f2c5a3',
  hairStyle: 'textured_crop',
  hairHex: '#2c1e16',
  eyeHex: '#2563eb',
};

const VALID_PRESET_IDS = new Set<CharacterPresetId>(CHARACTER_PRESETS.map((p) => p.id));
const VALID_HAIR_STYLES = new Set<CharacterHairStyle>(HAIR_STYLE_OPTIONS.map((h) => h.id));

export function getCharacterPresetById(id?: string | null): CharacterPresetSpec {
  return CHARACTER_PRESETS.find((p) => p.id === id) ?? CHARACTER_PRESETS[0];
}

export function appearanceFromPreset(presetId: CharacterPresetId): PlayerAppearance {
  const p = getCharacterPresetById(presetId);
  return {
    presetId: p.id,
    gender: p.gender,
    skinHex: p.skinHex,
    hairStyle: p.hairStyle,
    hairHex: p.hairHex,
    eyeHex: p.eyeHex,
  };
}

export function normalizePlayerAppearance(
  raw?: Partial<PlayerAppearance> | null
): PlayerAppearance {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PLAYER_APPEARANCE };
  }
  const presetId: CharacterPresetId =
    raw.presetId && VALID_PRESET_IDS.has(raw.presetId)
      ? raw.presetId
      : DEFAULT_PLAYER_APPEARANCE.presetId;
  const base = appearanceFromPreset(presetId);
  const gender: PlayerGender =
    raw.gender === 'male' || raw.gender === 'female' ? raw.gender : base.gender;
  const hairStyle: CharacterHairStyle =
    raw.hairStyle && VALID_HAIR_STYLES.has(raw.hairStyle) ? raw.hairStyle : base.hairStyle;

  return {
    presetId,
    gender,
    skinHex: typeof raw.skinHex === 'string' && raw.skinHex.startsWith('#') ? raw.skinHex : base.skinHex,
    hairStyle,
    hairHex: typeof raw.hairHex === 'string' && raw.hairHex.startsWith('#') ? raw.hairHex : base.hairHex,
    eyeHex: typeof raw.eyeHex === 'string' && raw.eyeHex.startsWith('#') ? raw.eyeHex : base.eyeHex,
  };
}

export function getPlayerAppearance(
  save?: Pick<SaveGame, 'appearance' | 'startPreferences'> | null
): PlayerAppearance {
  return normalizePlayerAppearance(save?.appearance ?? save?.startPreferences?.appearance);
}

export function darkenHex(hex: string, factor = 0.16): string {
  const cleaned = hex.replace('#', '');
  if (cleaned.length !== 6) return '#c89b78';
  const r = Math.max(0, Math.round(parseInt(cleaned.slice(0, 2), 16) * (1 - factor)));
  const g = Math.max(0, Math.round(parseInt(cleaned.slice(2, 4), 16) * (1 - factor)));
  const b = Math.max(0, Math.round(parseInt(cleaned.slice(4, 6), 16) * (1 - factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export interface CharacterEnergyVisualInfo {
  level: 'exhausted' | 'low' | 'normal' | 'high';
  label: string;
  postureText: string;
  accentClass: string;
}

export function getCharacterEnergyVisualState(energyRaw?: number | null): CharacterEnergyVisualInfo {
  const energy = Math.max(0, Math.min(100, Math.round(typeof energyRaw === 'number' ? energyRaw : 80)));
  if (energy <= 20) {
    return {
      level: 'exhausted',
      label: 'Wyczerpany',
      postureText: 'Opadłe barki · ciężkie powieki',
      accentClass: 'text-rose-400',
    };
  }
  if (energy <= 40) {
    return {
      level: 'low',
      label: 'Zmęczony',
      postureText: 'Lekkie zmęczenie · przygaszony krok',
      accentClass: 'text-amber-400',
    };
  }
  if (energy >= 72) {
    return {
      level: 'high',
      label: 'Pełen energii',
      postureText: 'Wyprostowana sylwetka · bystre spojrzenie',
      accentClass: 'text-emerald-400',
    };
  }
  return {
    level: 'normal',
    label: 'Stabilna energia',
    postureText: 'Swobodna, naturalna postawa',
    accentClass: 'text-sky-300',
  };
}

export type CharacterMoodTier = 'depressed' | 'sad' | 'neutral' | 'happy' | 'euphoric';

export function getCharacterMoodVisualTier(happinessRaw?: number | null): CharacterMoodTier {
  const val = Math.max(0, Math.min(100, Math.round(typeof happinessRaw === 'number' ? happinessRaw : 55)));
  if (val <= 25) return 'depressed';
  if (val <= 45) return 'sad';
  if (val <= 66) return 'neutral';
  if (val <= 84) return 'happy';
  return 'euphoric';
}
