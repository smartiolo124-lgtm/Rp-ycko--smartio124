/**
 * Unique live-scenario visual distortion & hallucination profiles for all 22
 * psychoactive substances across all 5 phases (onset, peak, offset, comedown, recovery).
 * Used directly by LiveSceneView so every substance produces unmistakably distinct
 * visual, perceptual, and atmospheric effects right on the game world.
 */

import {
  PSYCHOACTIVE_CATALOG,
  PHASE_LABELS_PL,
  PsychoactiveId,
  SubstancePhaseId,
} from './psychoactiveCatalog';
import { ActiveSubstanceSession } from './psychoactiveEngine';
import { SaveGame } from './types';

export type HallucinationStyle =
  | 'dmt_fractals'
  | 'lsd_waves'
  | 'shrooms_organic'
  | 'mescaline_lattice'
  | 'salvia_slices'
  | 'ketamine_khole'
  | 'mdma_bokeh'
  | 'cannabis_haze'
  | 'hash_amber'
  | 'opioid_nod_fentanyl'
  | 'opioid_nod_heroin'
  | 'opioid_nod_soft'
  | 'stim_electric'
  | 'meth_paranoia'
  | 'cocaine_flash'
  | 'crack_jitter'
  | 'benzo_fog'
  | 'ghb_spin';

export interface SubstanceVisualProfile {
  style: HallucinationStyle;
  accentHex: string;
  secondaryHex: string;
  vignetteColor: string;
  /** Peak phase CSS filter multipliers */
  peakHueRotateDeg: number;
  peakHueSpeedDeg: number;
  peakSaturatePct: number;
  peakContrastPct: number;
  peakBrightnessPct: number;
  peakBlurPx: number;
  peakSepiaPct: number;
  peakGrayscalePct: number;
  /** Motion & geometry multipliers at peak (0..1) */
  waveTiltDeg: number;
  waveZoomPct: number;
  jitterPx: number;
  eyelidDroop: number; // 0..0.48
  tunnelStrength: number; // 0..1
  hallucinationStrength: number; // 0..1
  comedownGrayscalePct: number;
  comedownDimPct: number;
  phaseEffectCaption: Record<SubstancePhaseId, string>;
}

const PHASE_MULTIPLIER: Record<SubstancePhaseId, number> = {
  onset: 0.42,
  peak: 1.0,
  offset: 0.62,
  comedown: 0.25,
  recovery: 0.08,
};

export const SUBSTANCE_VISUAL_PROFILES: Record<PsychoactiveId, SubstanceVisualProfile> = {
  // === OPIOIDY ===
  fentanyl: {
    style: 'opioid_nod_fentanyl',
    accentHex: '#64748b',
    secondaryHex: '#0f172a',
    vignetteColor: 'rgba(2, 6, 23, 0.92)',
    peakHueRotateDeg: -10,
    peakHueSpeedDeg: 4,
    peakSaturatePct: 48,
    peakContrastPct: 86,
    peakBrightnessPct: 68,
    peakBlurPx: 3.4,
    peakSepiaPct: 12,
    peakGrayscalePct: 45,
    waveTiltDeg: 2.2,
    waveZoomPct: 2.5,
    jitterPx: 0,
    eyelidDroop: 0.44,
    tunnelStrength: 0.92,
    hallucinationStrength: 0.55,
    comedownGrayscalePct: 42,
    comedownDimPct: 24,
    phaseEffectCaption: {
      onset: 'Nagła ciężkość obrazu i zwężenie pola widzenia',
      peak: 'Głębokie odcięcie — tunelowe widzenie, zamykanie powiek i zaniki oddechu',
      offset: 'Powolne przejaśnianie obrazu, silna senność',
      comedown: 'Przygaszone barwy, osłabienie i zimne rozmycie',
      recovery: 'Resztkowe zmęczenie wzroku i wracająca ostrość',
    },
  },
  heroina: {
    style: 'opioid_nod_heroin',
    accentHex: '#d97706',
    secondaryHex: '#451a03',
    vignetteColor: 'rgba(28, 12, 4, 0.85)',
    peakHueRotateDeg: 10,
    peakHueSpeedDeg: 3,
    peakSaturatePct: 76,
    peakContrastPct: 88,
    peakBrightnessPct: 78,
    peakBlurPx: 2.8,
    peakSepiaPct: 38,
    peakGrayscalePct: 18,
    waveTiltDeg: 1.8,
    waveZoomPct: 2.2,
    jitterPx: 0,
    eyelidDroop: 0.38,
    tunnelStrength: 0.72,
    hallucinationStrength: 0.48,
    comedownGrayscalePct: 36,
    comedownDimPct: 22,
    phaseEffectCaption: {
      onset: 'Ciepła, senna mgiełka powoli zalewa ekran',
      peak: 'Ciężkie powieki, bursztynowe rozmycie i głębokie spowolnienie',
      offset: 'Miękkie odpływanie fazy i rozlana ostrość',
      comedown: 'Zgaszone kolory, nudności i przygnębienie',
      recovery: 'Powolny powrót do naturalnej jasności',
    },
  },
  morfina: {
    style: 'opioid_nod_soft',
    accentHex: '#94a3b8',
    secondaryHex: '#1e293b',
    vignetteColor: 'rgba(15, 23, 42, 0.75)',
    peakHueRotateDeg: -6,
    peakHueSpeedDeg: 2,
    peakSaturatePct: 68,
    peakContrastPct: 90,
    peakBrightnessPct: 88,
    peakBlurPx: 2.1,
    peakSepiaPct: 10,
    peakGrayscalePct: 22,
    waveTiltDeg: 1.2,
    waveZoomPct: 1.5,
    jitterPx: 0,
    eyelidDroop: 0.28,
    tunnelStrength: 0.56,
    hallucinationStrength: 0.3,
    comedownGrayscalePct: 26,
    comedownDimPct: 15,
    phaseEffectCaption: {
      onset: 'Chłodna, stłumiona mgła przeciwbólowa',
      peak: 'Stłumienie bodźców, ciężki wzrok i lekkie dwojenie',
      offset: 'Stopniowe opadanie senności',
      comedown: 'Szarawa ospałość i osłabienie',
      recovery: 'Łagodne wygaszanie mgiełki',
    },
  },
  oksykodon: {
    style: 'opioid_nod_soft',
    accentHex: '#a8a29e',
    secondaryHex: '#292524',
    vignetteColor: 'rgba(28, 25, 23, 0.76)',
    peakHueRotateDeg: 5,
    peakHueSpeedDeg: 2,
    peakSaturatePct: 78,
    peakContrastPct: 92,
    peakBrightnessPct: 84,
    peakBlurPx: 2.0,
    peakSepiaPct: 22,
    peakGrayscalePct: 15,
    waveTiltDeg: 1.5,
    waveZoomPct: 1.6,
    jitterPx: 0,
    eyelidDroop: 0.25,
    tunnelStrength: 0.52,
    hallucinationStrength: 0.3,
    comedownGrayscalePct: 28,
    comedownDimPct: 16,
    phaseEffectCaption: {
      onset: 'Spowolniona ostrość i lekkie kołysanie obrazu',
      peak: 'Ciężka, ciepła mgła i okresowe przymykanie powiek',
      offset: 'Schodząca senność i rozmyte krawędzie',
      comedown: 'Matowe kolory i obniżony nastrój',
      recovery: 'Wracająca przejrzystość obrazu',
    },
  },
  metadon: {
    style: 'opioid_nod_soft',
    accentHex: '#64748b',
    secondaryHex: '#0f172a',
    vignetteColor: 'rgba(15, 23, 42, 0.78)',
    peakHueRotateDeg: -4,
    peakHueSpeedDeg: 1,
    peakSaturatePct: 60,
    peakContrastPct: 88,
    peakBrightnessPct: 80,
    peakBlurPx: 1.9,
    peakSepiaPct: 8,
    peakGrayscalePct: 28,
    waveTiltDeg: 1.0,
    waveZoomPct: 1.2,
    jitterPx: 0,
    eyelidDroop: 0.3,
    tunnelStrength: 0.58,
    hallucinationStrength: 0.25,
    comedownGrayscalePct: 30,
    comedownDimPct: 16,
    phaseEffectCaption: {
      onset: 'Równomierne, powolne przygaszenie sceny',
      peak: 'Długotrwała ciężkość powiek i wygaszone barwy',
      offset: 'Utrzymująca się ospałość i mgiełka',
      comedown: 'Płaski, szary kontrast i senność',
      recovery: 'Cicha normalizacja ostrości',
    },
  },

  // === PSYCHODELIKI ===
  dmt: {
    style: 'dmt_fractals',
    accentHex: '#e879f9',
    secondaryHex: '#22d3ee',
    vignetteColor: 'rgba(46, 16, 101, 0.72)',
    peakHueRotateDeg: 40,
    peakHueSpeedDeg: 95,
    peakSaturatePct: 235,
    peakContrastPct: 132,
    peakBrightnessPct: 118,
    peakBlurPx: 0.7,
    peakSepiaPct: 0,
    peakGrayscalePct: 0,
    waveTiltDeg: 3.4,
    waveZoomPct: 7.5,
    jitterPx: 1.2,
    eyelidDroop: 0,
    tunnelStrength: 0.52,
    hallucinationStrength: 1.0,
    comedownGrayscalePct: 10,
    comedownDimPct: 6,
    phaseEffectCaption: {
      onset: 'Gwałtowne rozwarstwienie kolorów i pierwsze fraktale',
      peak: 'Pełne halucynacje geometryczne, tunel świetlny i pulsujące wizje',
      offset: 'Rozpadające się mandale i intensywne powidoki barw',
      comedown: 'Szok po wizjach — lekkie drżenie barw i dezorientacja',
      recovery: 'Delikatny powidok światła i powrót do rzeczywistości',
    },
  },
  lsd: {
    style: 'lsd_waves',
    accentHex: '#a855f7',
    secondaryHex: '#34d399',
    vignetteColor: 'rgba(30, 27, 75, 0.45)',
    peakHueRotateDeg: 25,
    peakHueSpeedDeg: 36,
    peakSaturatePct: 195,
    peakContrastPct: 118,
    peakBrightnessPct: 112,
    peakBlurPx: 0.5,
    peakSepiaPct: 0,
    peakGrayscalePct: 0,
    waveTiltDeg: 2.8,
    waveZoomPct: 4.5,
    jitterPx: 0.4,
    eyelidDroop: 0,
    tunnelStrength: 0.25,
    hallucinationStrength: 0.92,
    comedownGrayscalePct: 8,
    comedownDimPct: 8,
    phaseEffectCaption: {
      onset: 'Krawędzie lekko falują, kolory zaczynają oddychać',
      peak: 'Płynne zniekształcenia obrazu, tęczowe smugi i aberracja chromatyczna',
      offset: 'Uspokajające się fale kolorów i świetliste obwódki',
      comedown: 'Zmęczony wzrok, resztkowe migotanie barw i napięcie',
      recovery: 'Łagodne wyciszenie percepcji',
    },
  },
  psylocybina: {
    style: 'shrooms_organic',
    accentHex: '#f59e0b',
    secondaryHex: '#10b981',
    vignetteColor: 'rgba(20, 42, 32, 0.48)',
    peakHueRotateDeg: 18,
    peakHueSpeedDeg: 18,
    peakSaturatePct: 170,
    peakContrastPct: 110,
    peakBrightnessPct: 108,
    peakBlurPx: 0.6,
    peakSepiaPct: 12,
    peakGrayscalePct: 0,
    waveTiltDeg: 2.2,
    waveZoomPct: 4.0,
    jitterPx: 0.2,
    eyelidDroop: 0,
    tunnelStrength: 0.28,
    hallucinationStrength: 0.86,
    comedownGrayscalePct: 8,
    comedownDimPct: 6,
    phaseEffectCaption: {
      onset: 'Ciepłe nasycenie barw i delikatne oddychanie otoczenia',
      peak: 'Organiczne falowanie, złocisto-zielone spory i głębokie wizje',
      offset: 'Spokojniejsze kołysanie światła i miękkie aureole',
      comedown: 'Refleksyjna mgiełka i lekko spłowiałe kolory',
      recovery: 'Powrót ciepłej ostrości',
    },
  },
  meskalina: {
    style: 'mescaline_lattice',
    accentHex: '#ec4899',
    secondaryHex: '#14b8a6',
    vignetteColor: 'rgba(80, 7, 36, 0.42)',
    peakHueRotateDeg: 28,
    peakHueSpeedDeg: 24,
    peakSaturatePct: 185,
    peakContrastPct: 120,
    peakBrightnessPct: 112,
    peakBlurPx: 0.35,
    peakSepiaPct: 10,
    peakGrayscalePct: 0,
    waveTiltDeg: 1.9,
    waveZoomPct: 3.4,
    jitterPx: 0.2,
    eyelidDroop: 0,
    tunnelStrength: 0.26,
    hallucinationStrength: 0.88,
    comedownGrayscalePct: 6,
    comedownDimPct: 6,
    phaseEffectCaption: {
      onset: 'Wyostrzone detale i różowo-turkusowe refleksy',
      peak: 'Lśniąca rombowa siatka wzorów i intensywne nasycenie barw',
      offset: 'Wygasające geometryczne refleksy na horyzoncie',
      comedown: 'Zmęczenie oczu i ciepły półmrok',
      recovery: 'Spokojny powrót naturalnej palety',
    },
  },

  // === STYMULANTY ===
  amfetamina: {
    style: 'stim_electric',
    accentHex: '#38bdf8',
    secondaryHex: '#e0f2fe',
    vignetteColor: 'rgba(12, 74, 110, 0.34)',
    peakHueRotateDeg: -5,
    peakHueSpeedDeg: 4,
    peakSaturatePct: 128,
    peakContrastPct: 130,
    peakBrightnessPct: 112,
    peakBlurPx: 0,
    peakSepiaPct: 0,
    peakGrayscalePct: 0,
    waveTiltDeg: 0,
    waveZoomPct: 1.4,
    jitterPx: 1.4,
    eyelidDroop: 0,
    tunnelStrength: 0.22,
    hallucinationStrength: 0.55,
    comedownGrayscalePct: 44,
    comedownDimPct: 24,
    phaseEffectCaption: {
      onset: 'Wyostrzony kontrast i przyspieszone migotanie na krawędziach',
      peak: 'Elektryczna ostrość, silny kontrast, mikrodrżenie i chłód barw',
      offset: 'Utrzymujące się napięcie i zmęczenie wzroku',
      comedown: 'Gwałtowne wyszarzenie świata, przyciemnienie i ciężki zjazd',
      recovery: 'Powolny powrót ciepłych kolorów',
    },
  },
  crystal_meth: {
    style: 'meth_paranoia',
    accentHex: '#22d3ee',
    secondaryHex: '#f43f5e',
    vignetteColor: 'rgba(2, 6, 23, 0.7)',
    peakHueRotateDeg: -10,
    peakHueSpeedDeg: 8,
    peakSaturatePct: 120,
    peakContrastPct: 148,
    peakBrightnessPct: 116,
    peakBlurPx: 0,
    peakSepiaPct: 0,
    peakGrayscalePct: 12,
    waveTiltDeg: 0.4,
    waveZoomPct: 2.2,
    jitterPx: 2.6,
    eyelidDroop: 0,
    tunnelStrength: 0.62,
    hallucinationStrength: 0.9,
    comedownGrayscalePct: 58,
    comedownDimPct: 30,
    phaseEffectCaption: {
      onset: 'Zimny, ostry obraz i rosnące napięcie',
      peak: 'PARANOJA — cienie migające w kątach ekranu, drgawki i surowy kontrast',
      offset: 'Niespokojne mignięcia i skrajne pobudzenie nerwowe',
      comedown: 'Wyniszczający szary zjazd, przyciemnienie i wycieńczenie',
      recovery: 'Obolały, zmęczony powrót do normy',
    },
  },
  kokaina: {
    style: 'cocaine_flash',
    accentHex: '#facc15',
    secondaryHex: '#ffffff',
    vignetteColor: 'rgba(255, 255, 255, 0.22)',
    peakHueRotateDeg: 2,
    peakHueSpeedDeg: 4,
    peakSaturatePct: 135,
    peakContrastPct: 126,
    peakBrightnessPct: 116,
    peakBlurPx: 0,
    peakSepiaPct: 0,
    peakGrayscalePct: 0,
    waveTiltDeg: 0,
    waveZoomPct: 1.8,
    jitterPx: 1.1,
    eyelidDroop: 0,
    tunnelStrength: 0.18,
    hallucinationStrength: 0.55,
    comedownGrayscalePct: 38,
    comedownDimPct: 20,
    phaseEffectCaption: {
      onset: 'Nagłe rozjaśnienie i wyostrzenie detali',
      peak: 'Błyski światła w rytmie tętna, ostry kontrast i pobudzenie',
      offset: 'Drażliwość i szybkie wygasanie blasku',
      comedown: 'Nagły spadek nastroju — szary, chłodny obraz',
      recovery: 'Stabilizacja jasności i tętna',
    },
  },
  crack: {
    style: 'crack_jitter',
    accentHex: '#fb7185',
    secondaryHex: '#fef08a',
    vignetteColor: 'rgba(15, 23, 42, 0.65)',
    peakHueRotateDeg: -6,
    peakHueSpeedDeg: 18,
    peakSaturatePct: 142,
    peakContrastPct: 152,
    peakBrightnessPct: 120,
    peakBlurPx: 0.3,
    peakSepiaPct: 0,
    peakGrayscalePct: 8,
    waveTiltDeg: 1.1,
    waveZoomPct: 2.6,
    jitterPx: 3.1,
    eyelidDroop: 0,
    tunnelStrength: 0.58,
    hallucinationStrength: 0.85,
    comedownGrayscalePct: 54,
    comedownDimPct: 28,
    phaseEffectCaption: {
      onset: 'Gwałtowny rozbłysk i silne szarpnięcie kontrastu',
      peak: 'Chaotyczne drgania obrazu, agresywne błyski i niepokój',
      offset: 'Nerwowe migotanie i ciężki oddech',
      comedown: 'Gwałtowne ściemnienie i silna drażliwość',
      recovery: 'Wyciszenie obrazu i napięcia',
    },
  },

  // === BENZODIAZEPINY I DEPRESANTY ===
  xanax: {
    style: 'benzo_fog',
    accentHex: '#818cf8',
    secondaryHex: '#334155',
    vignetteColor: 'rgba(15, 23, 42, 0.7)',
    peakHueRotateDeg: -8,
    peakHueSpeedDeg: 2,
    peakSaturatePct: 68,
    peakContrastPct: 86,
    peakBrightnessPct: 84,
    peakBlurPx: 3.0,
    peakSepiaPct: 5,
    peakGrayscalePct: 20,
    waveTiltDeg: 2.0,
    waveZoomPct: 1.6,
    jitterPx: 0,
    eyelidDroop: 0.24,
    tunnelStrength: 0.55,
    hallucinationStrength: 0.45,
    comedownGrayscalePct: 20,
    comedownDimPct: 12,
    phaseEffectCaption: {
      onset: 'Miękkie spowolnienie i rozmycie konturów',
      peak: 'Gruba mgła pamięci, dwojenie obrazu i ciężkie spowolnienie',
      offset: 'Senna niepewność ostrości i koordynacji',
      comedown: 'Zamglenie i trudność z koncentracją',
      recovery: 'Stopniowe wyostrzanie obrazu',
    },
  },
  diazepam: {
    style: 'benzo_fog',
    accentHex: '#60a5fa',
    secondaryHex: '#1e3a5f',
    vignetteColor: 'rgba(15, 23, 42, 0.62)',
    peakHueRotateDeg: -6,
    peakHueSpeedDeg: 1.5,
    peakSaturatePct: 74,
    peakContrastPct: 88,
    peakBrightnessPct: 88,
    peakBlurPx: 2.3,
    peakSepiaPct: 4,
    peakGrayscalePct: 16,
    waveTiltDeg: 1.5,
    waveZoomPct: 1.2,
    jitterPx: 0,
    eyelidDroop: 0.2,
    tunnelStrength: 0.44,
    hallucinationStrength: 0.35,
    comedownGrayscalePct: 18,
    comedownDimPct: 10,
    phaseEffectCaption: {
      onset: 'Chłodne rozluźnienie i lekkie spowolnienie ruchu',
      peak: 'Spokojna niebieskawa mgła, miękka ostrość i senność',
      offset: 'Długie, łagodne rozmycie',
      comedown: 'Ospałość i przytępione kolory',
      recovery: 'Powrót pełnej ostrości',
    },
  },
  klonazepam: {
    style: 'benzo_fog',
    accentHex: '#a78bfa',
    secondaryHex: '#312e81',
    vignetteColor: 'rgba(30, 27, 75, 0.64)',
    peakHueRotateDeg: -10,
    peakHueSpeedDeg: 2,
    peakSaturatePct: 70,
    peakContrastPct: 86,
    peakBrightnessPct: 86,
    peakBlurPx: 2.5,
    peakSepiaPct: 4,
    peakGrayscalePct: 18,
    waveTiltDeg: 2.3,
    waveZoomPct: 1.6,
    jitterPx: 0,
    eyelidDroop: 0.22,
    tunnelStrength: 0.48,
    hallucinationStrength: 0.38,
    comedownGrayscalePct: 18,
    comedownDimPct: 12,
    phaseEffectCaption: {
      onset: 'Powolne przechylenie i rozmiękczenie krawędzi',
      peak: 'Lawendowa mgła, zaburzenia koordynacji i zaniki pamięci',
      offset: 'Płynne, senne spowolnienie',
      comedown: 'Rozkojarzenie i lekka senność',
      recovery: 'Powrót naturalnego fokusu',
    },
  },
  ghb: {
    style: 'ghb_spin',
    accentHex: '#38bdf8',
    secondaryHex: '#020617',
    vignetteColor: 'rgba(2, 6, 23, 0.88)',
    peakHueRotateDeg: -14,
    peakHueSpeedDeg: 14,
    peakSaturatePct: 88,
    peakContrastPct: 92,
    peakBrightnessPct: 74,
    peakBlurPx: 3.6,
    peakSepiaPct: 0,
    peakGrayscalePct: 24,
    waveTiltDeg: 4.5,
    waveZoomPct: 4.2,
    jitterPx: 0.8,
    eyelidDroop: 0.36,
    tunnelStrength: 0.86,
    hallucinationStrength: 0.78,
    comedownGrayscalePct: 30,
    comedownDimPct: 20,
    phaseEffectCaption: {
      onset: 'Zawroty głowy i kołysanie horyzontu',
      peak: 'Silne wirowanie obrazu, dwojenie i chwilowe zaciemnienia',
      offset: 'Ciężka dezorientacja i senne rozmycie',
      comedown: 'Nudności i zamglone pole widzenia',
      recovery: 'Wyciszanie zawrotów głowy',
    },
  },
  ketamina: {
    style: 'ketamine_khole',
    accentHex: '#2dd4bf',
    secondaryHex: '#0f172a',
    vignetteColor: 'rgba(4, 24, 34, 0.88)',
    peakHueRotateDeg: -18,
    peakHueSpeedDeg: 12,
    peakSaturatePct: 72,
    peakContrastPct: 108,
    peakBrightnessPct: 82,
    peakBlurPx: 2.6,
    peakSepiaPct: 0,
    peakGrayscalePct: 22,
    waveTiltDeg: 3.8,
    waveZoomPct: 6.0,
    jitterPx: 0.5,
    eyelidDroop: 0.12,
    tunnelStrength: 0.82,
    hallucinationStrength: 0.92,
    comedownGrayscalePct: 24,
    comedownDimPct: 14,
    phaseEffectCaption: {
      onset: 'Uczucie oddalania się od ekranu i chłód barw',
      peak: 'DYSOCJACJA (K-hole) — echo obrazu, tunel i oderwanie od rzeczywistości',
      offset: 'Powolne wracanie do ciała i podwójne kontury',
      comedown: 'Metaliczna mgła i problemy z koordynacją',
      recovery: 'Powrót normalnego poczucia przestrzeni',
    },
  },

  // === POZOSTAŁE ===
  mdma: {
    style: 'mdma_bokeh',
    accentHex: '#f472b6',
    secondaryHex: '#fde047',
    vignetteColor: 'rgba(131, 24, 67, 0.28)',
    peakHueRotateDeg: 10,
    peakHueSpeedDeg: 10,
    peakSaturatePct: 168,
    peakContrastPct: 112,
    peakBrightnessPct: 118,
    peakBlurPx: 0.75,
    peakSepiaPct: 8,
    peakGrayscalePct: 0,
    waveTiltDeg: 0.9,
    waveZoomPct: 2.4,
    jitterPx: 0.5,
    eyelidDroop: 0,
    tunnelStrength: 0.15,
    hallucinationStrength: 0.82,
    comedownGrayscalePct: 40,
    comedownDimPct: 22,
    phaseEffectCaption: {
      onset: 'Ciepły blask świateł i rosnące nasycenie',
      peak: 'Różowo-złota poświata, lśniące bokeh i pulsująca euforia',
      offset: 'Stopniowe wygasanie ciepła i blasku',
      comedown: 'Zgaszone, chłodne barwy — wyczerpanie i obniżony nastrój',
      recovery: 'Powolny powrót równowagi',
    },
  },
  marihuana: {
    style: 'cannabis_haze',
    accentHex: '#4ade80',
    secondaryHex: '#facc15',
    vignetteColor: 'rgba(20, 50, 28, 0.36)',
    peakHueRotateDeg: 6,
    peakHueSpeedDeg: 4,
    peakSaturatePct: 126,
    peakContrastPct: 104,
    peakBrightnessPct: 104,
    peakBlurPx: 1.35,
    peakSepiaPct: 14,
    peakGrayscalePct: 0,
    waveTiltDeg: 1.1,
    waveZoomPct: 1.4,
    jitterPx: 0,
    eyelidDroop: 0.08,
    tunnelStrength: 0.2,
    hallucinationStrength: 0.42,
    comedownGrayscalePct: 10,
    comedownDimPct: 6,
    phaseEffectCaption: {
      onset: 'Ciepłe zmiękczenie ostrości i spokojniejszy rytm',
      peak: 'Miękkie rozmycie, złoto-zielona poświata i spowolnione poczucie czasu',
      offset: 'Łagodne opadanie mgiełki',
      comedown: 'Lekka senność i rozkojarzenie',
      recovery: 'Powrót czystej ostrości',
    },
  },
  haszysz: {
    style: 'hash_amber',
    accentHex: '#d97706',
    secondaryHex: '#65a30d',
    vignetteColor: 'rgba(38, 22, 6, 0.48)',
    peakHueRotateDeg: 8,
    peakHueSpeedDeg: 3,
    peakSaturatePct: 118,
    peakContrastPct: 102,
    peakBrightnessPct: 96,
    peakBlurPx: 1.75,
    peakSepiaPct: 26,
    peakGrayscalePct: 6,
    waveTiltDeg: 1.3,
    waveZoomPct: 1.6,
    jitterPx: 0,
    eyelidDroop: 0.16,
    tunnelStrength: 0.34,
    hallucinationStrength: 0.45,
    comedownGrayscalePct: 14,
    comedownDimPct: 10,
    phaseEffectCaption: {
      onset: 'Gęstsza, bursztynowa mgiełka rozluźnienia',
      peak: 'Ciepły półmrok, cięższe powieki i spowolniona percepcja',
      offset: 'Długie, miękkie wyciszanie',
      comedown: 'Senność i spowolniona koncentracja',
      recovery: 'Stopniowy powrót jasności',
    },
  },
  salvia: {
    style: 'salvia_slices',
    accentHex: '#c084fc',
    secondaryHex: '#10b981',
    vignetteColor: 'rgba(15, 10, 38, 0.86)',
    peakHueRotateDeg: 32,
    peakHueSpeedDeg: 52,
    peakSaturatePct: 175,
    peakContrastPct: 138,
    peakBrightnessPct: 92,
    peakBlurPx: 1.6,
    peakSepiaPct: 0,
    peakGrayscalePct: 14,
    waveTiltDeg: 5.5,
    waveZoomPct: 8.0,
    jitterPx: 2.2,
    eyelidDroop: 0,
    tunnelStrength: 0.78,
    hallucinationStrength: 1.0,
    comedownGrayscalePct: 22,
    comedownDimPct: 14,
    phaseEffectCaption: {
      onset: 'Nagle załamuje się perspektywa i kąt patrzenia',
      peak: 'SKRAJNA DEZORIENTACJA — rozszczepione pasy obrazu i oderwanie rzeczywistości',
      offset: 'Szybkie składanie rozszczepionego świata',
      comedown: 'Szok, silne zdezorientowanie i zimny pot',
      recovery: 'Powrót spójnego obrazu',
    },
  },
};

export interface ComputedPsychoactiveSceneFx {
  hasActive: boolean;
  dominantSession: ActiveSubstanceSession | null;
  dominantProfile: SubstanceVisualProfile | null;
  dominantPhaseLabel: string;
  dominantCaption: string;
  effectiveStrength: number; // 0..1.2
  isMixing: boolean;
  cssFilter: string;
  cssTransform: string;
  activeList: Array<{
    session: ActiveSubstanceSession;
    name: string;
    icon: string;
    phaseLabel: string;
    caption: string;
    accentHex: string;
  }>;
}

export function computePsychoactiveSceneFx(
  save: SaveGame,
  nowSec: number,
  reducedMotion = false
): ComputedPsychoactiveSceneFx {
  const sessions = save.psychoactive?.activeSessions || [];
  if (sessions.length === 0) {
    return {
      hasActive: false,
      dominantSession: null,
      dominantProfile: null,
      dominantPhaseLabel: '',
      dominantCaption: '',
      effectiveStrength: 0,
      isMixing: false,
      cssFilter: '',
      cssTransform: '',
      activeList: [],
    };
  }

  let best: ActiveSubstanceSession = sessions[0];
  let bestScore = -1;

  const activeList = sessions.map((s) => {
    const spec = PSYCHOACTIVE_CATALOG[s.substanceId];
    const prof = SUBSTANCE_VISUAL_PROFILES[s.substanceId];
    const phaseMult = PHASE_MULTIPLIER[s.currentPhase] ?? 0.3;
    const score = phaseMult * Math.min(1.4, Math.max(0.4, s.intensity)) * (prof.hallucinationStrength + 0.35);
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
    return {
      session: s,
      name: spec.name,
      icon: spec.icon,
      phaseLabel: PHASE_LABELS_PL[s.currentPhase],
      caption: prof.phaseEffectCaption[s.currentPhase],
      accentHex: prof.accentHex,
    };
  });

  const prof = SUBSTANCE_VISUAL_PROFILES[best.substanceId];
  const phase = best.currentPhase;
  const pMult = PHASE_MULTIPLIER[phase] ?? 0.25;
  const strength = Math.min(1.25, pMult * Math.max(0.45, Math.min(1.3, best.intensity)));
  const isComedown = phase === 'comedown';
  const isRecovery = phase === 'recovery';

  const motionMult = reducedMotion ? 0.15 : 1.0;

  let hue = 0;
  let sat = 100;
  let con = 100;
  let bri = 100;
  let blur = 0;
  let sep = 0;
  let gray = 0;

  if (isComedown || isRecovery) {
    const cdFactor = isComedown ? 1 : 0.35;
    gray = Math.round(prof.comedownGrayscalePct * cdFactor);
    bri = Math.round(100 - prof.comedownDimPct * cdFactor);
    sat = Math.round(100 - gray * 0.6);
    con = Math.round(100 - cdFactor * 8);
    blur = Number((prof.peakBlurPx * 0.25 * cdFactor).toFixed(2));
  } else {
    const hueOsc = Math.sin(nowSec * (prof.peakHueSpeedDeg / 22)) * prof.peakHueRotateDeg * strength * motionMult;
    hue = Math.round(hueOsc + (prof.peakHueSpeedDeg > 20 ? ((nowSec * prof.peakHueSpeedDeg * motionMult) % 360) * 0.35 * strength : 0));
    sat = Math.round(100 + (prof.peakSaturatePct - 100) * strength);
    con = Math.round(100 + (prof.peakContrastPct - 100) * strength);
    bri = Math.round(100 + (prof.peakBrightnessPct - 100) * strength);
    blur = Number((prof.peakBlurPx * strength).toFixed(2));
    sep = Math.round(prof.peakSepiaPct * strength);
    gray = Math.round(prof.peakGrayscalePct * strength);
  }

  const filterParts: string[] = [];
  if (gray > 0) filterParts.push(`grayscale(${gray}%)`);
  if (sep > 0) filterParts.push(`sepia(${sep}%)`);
  if (hue !== 0) filterParts.push(`hue-rotate(${hue}deg)`);
  if (sat !== 100) filterParts.push(`saturate(${sat}%)`);
  if (con !== 100) filterParts.push(`contrast(${con}%)`);
  if (bri !== 100) filterParts.push(`brightness(${bri}%)`);
  if (blur > 0.05) filterParts.push(`blur(${blur}px)`);

  let cssTransform = '';
  if (!isRecovery && motionMult > 0) {
    const rot = Math.sin(nowSec * 0.72) * prof.waveTiltDeg * strength * motionMult;
    const scale = 1 + (prof.waveZoomPct / 100) * (0.5 + 0.5 * Math.sin(nowSec * 1.15)) * strength * motionMult;
    const jx =
      prof.jitterPx > 0
        ? (Math.sin(nowSec * 29.3) + Math.cos(nowSec * 41.7)) * 0.5 * prof.jitterPx * strength * motionMult
        : 0;
    const jy =
      prof.jitterPx > 0
        ? (Math.cos(nowSec * 33.1) - Math.sin(nowSec * 47.9)) * 0.5 * prof.jitterPx * strength * motionMult
        : 0;
    const tx = Math.sin(nowSec * 0.55) * 4 * (prof.waveTiltDeg / 3) * strength * motionMult + jx;
    const ty = Math.cos(nowSec * 0.43) * 3 * (prof.waveTiltDeg / 3) * strength * motionMult + jy;
    if (Math.abs(rot) > 0.05 || Math.abs(scale - 1) > 0.002 || Math.abs(tx) > 0.2 || Math.abs(ty) > 0.2) {
      cssTransform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${rot.toFixed(2)}deg)`;
    }
  }

  return {
    hasActive: true,
    dominantSession: best,
    dominantProfile: prof,
    dominantPhaseLabel: PHASE_LABELS_PL[phase],
    dominantCaption: prof.phaseEffectCaption[phase],
    effectiveStrength: strength,
    isMixing: sessions.length >= 2 || (save.intoxicationLevel || 0) >= 15,
    cssFilter: filterParts.join(' '),
    cssTransform,
    activeList,
  };
}
