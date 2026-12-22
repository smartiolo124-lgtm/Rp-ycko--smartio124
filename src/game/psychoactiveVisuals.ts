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

export type TripVisualMode =
  | 'none'
  | 'scenery_melt'
  | 'other_dimensions'
  | 'paradise_mountains'
  | 'paradise_forest'
  | 'paradise_sea'
  | 'crystal_aurora'
  | 'dream_drift';

export const TRIP_VISUAL_MODE_LABELS_PL: Record<TripVisualMode, string> = {
  none: 'Normalna percepcja',
  scenery_melt: 'Rozpływająca się sceneria',
  other_dimensions: 'Inne wymiary',
  paradise_mountains: 'Różowe słoneczne góry',
  paradise_forest: 'Świetlisty różowy las',
  paradise_sea: 'Słoneczne różowe morze',
  crystal_aurora: 'Kryształowa zorza',
  dream_drift: 'Senna poświata',
};

export interface TripSubPhaseSpec {
  id: string;
  phase: SubstancePhaseId;
  minPct: number;
  maxPct: number;
  mode: TripVisualMode;
  label: string;
  caption: string;
  accentHex: string;
  secondaryHex: string;
  meltStrength: number; // 0..1
  dimensionStrength: number; // 0..1
  paradiseStrength: number; // 0..1
  pinkSunContrastBoost: number; // 0..1
}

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
  /** Distinct multi-stage visual sequence across onset / peak / offset */
  tripPhases: TripSubPhaseSpec[];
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
    tripPhases: [
      {
        id: 'fent_onset_drift',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Zimna zasłona snu',
        caption: 'Obraz ciężko spływa w ciemną, cichą mgłę',
        accentHex: '#64748b',
        secondaryHex: '#0f172a',
        meltStrength: 0.25,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'fent_peak_void',
        phase: 'peak',
        minPct: 0,
        maxPct: 100,
        mode: 'scenery_melt',
        label: 'Głębokie odpłynięcie',
        caption: 'Krawędzie świata rozmywają się i topnieją w półmroku',
        accentHex: '#475569',
        secondaryHex: '#020617',
        meltStrength: 0.55,
        dimensionStrength: 0.2,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'fent_offset_fog',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Ciężkie wybudzanie',
        caption: 'Chłodne fale mgły powoli odsłaniają kontury',
        accentHex: '#94a3b8',
        secondaryHex: '#1e293b',
        meltStrength: 0.2,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
    ],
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
    tripPhases: [
      {
        id: 'her_onset_warm',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Bursztynowe rozlanie',
        caption: 'Ciepła różowo-złota mgiełka spowija ulicę',
        accentHex: '#f59e0b',
        secondaryHex: '#fbbf24',
        meltStrength: 0.22,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.2,
      },
      {
        id: 'her_peak_clouds',
        phase: 'peak',
        minPct: 0,
        maxPct: 100,
        mode: 'paradise_sea',
        label: 'Złoto-różowe senne morze',
        caption: 'W półśnie dryfujesz nad spokojną, ciepłą taflą w różowym blasku',
        accentHex: '#f9a8d4',
        secondaryHex: '#fde68a',
        meltStrength: 0.36,
        dimensionStrength: 0,
        paradiseStrength: 0.45,
        pinkSunContrastBoost: 0.42,
      },
      {
        id: 'her_offset_melt',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Opadająca zasłona ciepła',
        caption: 'Senna poświata wolno rozpuszcza się w szarości',
        accentHex: '#d97706',
        secondaryHex: '#451a03',
        meltStrength: 0.18,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.1,
      },
    ],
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
    tripPhases: [
      {
        id: 'morph_onset_haze',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Stłumiona srebrna mgła',
        caption: 'Ostrość świata miękko ustępuje ciszy',
        accentHex: '#cbd5e1',
        secondaryHex: '#475569',
        meltStrength: 0.12,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'morph_peak_cloud',
        phase: 'peak',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Ciepłe zawieszenie',
        caption: 'Kontury powoli odpływają w miękkich chmurach',
        accentHex: '#94a3b8',
        secondaryHex: '#f5d0fe',
        meltStrength: 0.28,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.18,
      },
      {
        id: 'morph_offset_fade',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Ciche wybudzanie',
        caption: 'Srebrna poświata delikatnie opada',
        accentHex: '#94a3b8',
        secondaryHex: '#334155',
        meltStrength: 0.1,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
    ],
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
    tripPhases: [
      {
        id: 'oxy_onset_soft',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Miękkie falowanie ciepła',
        caption: 'Świat traci ostre kanty i nabiera sennego spokoju',
        accentHex: '#d6d3d1',
        secondaryHex: '#78716c',
        meltStrength: 0.15,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.15,
      },
      {
        id: 'oxy_peak_drift',
        phase: 'peak',
        minPct: 0,
        maxPct: 100,
        mode: 'crystal_aurora',
        label: 'Pastelowa mgła euforii',
        caption: 'Nad głową snują się leniwe ciepło-różowe wstęgi światła',
        accentHex: '#f5d0fe',
        secondaryHex: '#fed7aa',
        meltStrength: 0.24,
        dimensionStrength: 0,
        paradiseStrength: 0.18,
        pinkSunContrastBoost: 0.28,
      },
      {
        id: 'oxy_offset_fade',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Wygasający obłok',
        caption: 'Ciepłe refleksy wolno gasną w szarawym powietrzu',
        accentHex: '#a8a29e',
        secondaryHex: '#44403c',
        meltStrength: 0.1,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
    ],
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
    tripPhases: [
      {
        id: 'met_onset',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Powolne wyciszenie barw',
        caption: 'Sceneria równomiernie przycicha jak pod kocem mgły',
        accentHex: '#64748b',
        secondaryHex: '#1e293b',
        meltStrength: 0.12,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'met_peak',
        phase: 'peak',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Długa ospała cisza',
        caption: 'Obraz płynie powoli, jakby czas stanął w szarym świetle',
        accentHex: '#94a3b8',
        secondaryHex: '#0f172a',
        meltStrength: 0.22,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'met_offset',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Rozpływająca się senność',
        caption: 'Delikatna mgła powoli ustępuje',
        accentHex: '#64748b',
        secondaryHex: '#334155',
        meltStrength: 0.1,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
    ],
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
    tripPhases: [
      {
        id: 'dmt_onset_melt',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'scenery_melt',
        label: 'Rozpływanie się ścian świata',
        caption: 'Budynki, droga i niebo topnieją jak płynne szkło i farba',
        accentHex: '#f472b6',
        secondaryHex: '#22d3ee',
        meltStrength: 0.85,
        dimensionStrength: 0.35,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.35,
      },
      {
        id: 'dmt_peak_dims',
        phase: 'peak',
        minPct: 0,
        maxPct: 54,
        mode: 'other_dimensions',
        label: 'Przejście przez inne wymiary',
        caption: 'Rzeczywistość pęka — widzisz hiperprzestrzeń, portale i świetliste istoty',
        accentHex: '#e879f9',
        secondaryHex: '#22d3ee',
        meltStrength: 0.45,
        dimensionStrength: 1.0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.35,
      },
      {
        id: 'dmt_peak_mountains',
        phase: 'peak',
        minPct: 54,
        maxPct: 100,
        mode: 'paradise_mountains',
        label: 'Różowe słoneczne góry nad chmurami',
        caption: 'Przenosisz się do świetlistej krainy kontrastowych różowo-złotych szczytów',
        accentHex: '#fda4af',
        secondaryHex: '#fde68a',
        meltStrength: 0.12,
        dimensionStrength: 0.35,
        paradiseStrength: 1.0,
        pinkSunContrastBoost: 1.0,
      },
      {
        id: 'dmt_offset_portal',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'other_dimensions',
        label: 'Powrót z wymiarów światła',
        caption: 'Świetliste portale zamykają się, zostawiając pastelowy powidok',
        accentHex: '#f9a8d4',
        secondaryHex: '#38bdf8',
        meltStrength: 0.28,
        dimensionStrength: 0.58,
        paradiseStrength: 0.22,
        pinkSunContrastBoost: 0.5,
      },
    ],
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
    tripPhases: [
      {
        id: 'lsd_onset_melt',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'scenery_melt',
        label: 'Tęczowe falowanie i mięknące kontury',
        caption: 'Krawędzie ulicy zaczynają płynąć i rozpływać się w kolorach',
        accentHex: '#c084fc',
        secondaryHex: '#34d399',
        meltStrength: 0.62,
        dimensionStrength: 0.15,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.25,
      },
      {
        id: 'lsd_peak_melt',
        phase: 'peak',
        minPct: 0,
        maxPct: 36,
        mode: 'scenery_melt',
        label: 'Totalne rozpływanie scenerii',
        caption: 'Cały świat spływa tęczowymi strugami jak mokry obraz pod słońcem',
        accentHex: '#f472b6',
        secondaryHex: '#34d399',
        meltStrength: 1.0,
        dimensionStrength: 0.35,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.4,
      },
      {
        id: 'lsd_peak_sea',
        phase: 'peak',
        minPct: 36,
        maxPct: 70,
        mode: 'paradise_sea',
        label: 'Słoneczne różowe morze światła',
        caption: 'Stoisz nad lśniącym pastelowo-różowym morzem pełnym kontrastowego blasku',
        accentHex: '#fda4af',
        secondaryHex: '#fef08a',
        meltStrength: 0.22,
        dimensionStrength: 0.22,
        paradiseStrength: 1.0,
        pinkSunContrastBoost: 0.96,
      },
      {
        id: 'lsd_peak_dims',
        phase: 'peak',
        minPct: 70,
        maxPct: 100,
        mode: 'other_dimensions',
        label: 'Kalejdoskopowy inny wymiar',
        caption: 'Świat rozkłada się na pulsujące warstwy i geometrie innych wymiarów',
        accentHex: '#a855f7',
        secondaryHex: '#f9a8d4',
        meltStrength: 0.38,
        dimensionStrength: 0.92,
        paradiseStrength: 0.18,
        pinkSunContrastBoost: 0.45,
      },
      {
        id: 'lsd_offset_mountains',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'paradise_mountains',
        label: 'Pastelowe góry o złotej godzinie',
        caption: 'W tle wciąż rysują się łagodne, słoneczno-różowe szczyty',
        accentHex: '#fbcfe8',
        secondaryHex: '#fde68a',
        meltStrength: 0.18,
        dimensionStrength: 0.15,
        paradiseStrength: 0.56,
        pinkSunContrastBoost: 0.72,
      },
    ],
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
    tripPhases: [
      {
        id: 'shroom_onset_melt',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'scenery_melt',
        label: 'Oddychająca, miękka sceneria',
        caption: 'Ziemia i niebo delikatnie oddychają i spływają ciepłym światłem',
        accentHex: '#f59e0b',
        secondaryHex: '#f9a8d4',
        meltStrength: 0.54,
        dimensionStrength: 0.08,
        paradiseStrength: 0.12,
        pinkSunContrastBoost: 0.35,
      },
      {
        id: 'shroom_peak_forest',
        phase: 'peak',
        minPct: 0,
        maxPct: 58,
        mode: 'paradise_forest',
        label: 'Świetlisty różowy las',
        caption: 'Trafiasz do bajkowego lasu skąpanego w jasnych, różowo-słonecznych promieniach',
        accentHex: '#f9a8d4',
        secondaryHex: '#fde68a',
        meltStrength: 0.18,
        dimensionStrength: 0.18,
        paradiseStrength: 1.0,
        pinkSunContrastBoost: 0.98,
      },
      {
        id: 'shroom_peak_mountains',
        phase: 'peak',
        minPct: 58,
        maxPct: 100,
        mode: 'paradise_mountains',
        label: 'Różowo-złote górskie polany',
        caption: 'Otwiera się przed Tobą kontrastowy widok na świetliste szczyty i słońce',
        accentHex: '#fda4af',
        secondaryHex: '#86efac',
        meltStrength: 0.16,
        dimensionStrength: 0.14,
        paradiseStrength: 0.92,
        pinkSunContrastBoost: 0.92,
      },
      {
        id: 'shroom_offset_forest',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'paradise_forest',
        label: 'Słoneczne echo lasu',
        caption: 'Między krawędziami świata wciąż migoczą płatki i ciepłe promienie',
        accentHex: '#fbcfe8',
        secondaryHex: '#fde047',
        meltStrength: 0.12,
        dimensionStrength: 0,
        paradiseStrength: 0.48,
        pinkSunContrastBoost: 0.65,
      },
    ],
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
    tripPhases: [
      {
        id: 'mesc_onset_melt',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'scenery_melt',
        label: 'Świetliste płynięcie horyzontu',
        caption: 'Kolory nabierają kontrastu i miękko topnieją w ciepłym świetle',
        accentHex: '#f472b6',
        secondaryHex: '#2dd4bf',
        meltStrength: 0.48,
        dimensionStrength: 0.15,
        paradiseStrength: 0.15,
        pinkSunContrastBoost: 0.45,
      },
      {
        id: 'mesc_peak_mountains',
        phase: 'peak',
        minPct: 0,
        maxPct: 38,
        mode: 'paradise_mountains',
        label: 'Różowe słoneczne pasma górskie',
        caption: 'Widzisz ostre, słoneczne szczyty w delikatnej różowo-bursztynowej poświacie',
        accentHex: '#fb7185',
        secondaryHex: '#fde68a',
        meltStrength: 0.14,
        dimensionStrength: 0.18,
        paradiseStrength: 1.0,
        pinkSunContrastBoost: 0.96,
      },
      {
        id: 'mesc_peak_dims',
        phase: 'peak',
        minPct: 38,
        maxPct: 72,
        mode: 'other_dimensions',
        label: 'Świetlista siatka wymiarów',
        caption: 'Niebo rozszczepia się na lśniącą geometrię równoległych światów',
        accentHex: '#ec4899',
        secondaryHex: '#14b8a6',
        meltStrength: 0.28,
        dimensionStrength: 0.92,
        paradiseStrength: 0.2,
        pinkSunContrastBoost: 0.55,
      },
      {
        id: 'mesc_peak_sea',
        phase: 'peak',
        minPct: 72,
        maxPct: 100,
        mode: 'paradise_sea',
        label: 'Bursztynowo-różowy brzeg morza',
        caption: 'Fale odbijają mocne, czyste słońce nad ciepłym różowym horyzontem',
        accentHex: '#f9a8d4',
        secondaryHex: '#fed7aa',
        meltStrength: 0.14,
        dimensionStrength: 0.12,
        paradiseStrength: 0.94,
        pinkSunContrastBoost: 0.94,
      },
      {
        id: 'mesc_offset_glow',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'crystal_aurora',
        label: 'Kryształowy zmierzch',
        caption: 'Lśniące wstęgi różu i turkusu powoli bledną nad horyzontem',
        accentHex: '#f472b6',
        secondaryHex: '#5eead4',
        meltStrength: 0.12,
        dimensionStrength: 0.22,
        paradiseStrength: 0.35,
        pinkSunContrastBoost: 0.5,
      },
    ],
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
    tripPhases: [
      {
        id: 'amph_onset',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'crystal_aurora',
        label: 'Elektryczne wyostrzenie',
        caption: 'Każdy kontur staje się chłodny, jaskrawy i ostry',
        accentHex: '#38bdf8',
        secondaryHex: '#e0f2fe',
        meltStrength: 0,
        dimensionStrength: 0.15,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'amph_peak',
        phase: 'peak',
        minPct: 0,
        maxPct: 100,
        mode: 'crystal_aurora',
        label: 'Stalowa nadostrość',
        caption: 'Świat pulsuje czystą, chłodną energią i wysokim kontrastem',
        accentHex: '#38bdf8',
        secondaryHex: '#7dd3fc',
        meltStrength: 0.08,
        dimensionStrength: 0.25,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'amph_offset',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Schodzące napięcie',
        caption: 'Chłodny blask powoli gaśnie, zostawiając zmęczenie',
        accentHex: '#60a5fa',
        secondaryHex: '#334155',
        meltStrength: 0.08,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
    ],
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
    tripPhases: [
      {
        id: 'meth_onset',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'other_dimensions',
        label: 'Pęknięcie ostrości',
        caption: 'Zimne krawędzie świata drżą jak przed burzą',
        accentHex: '#22d3ee',
        secondaryHex: '#f43f5e',
        meltStrength: 0.12,
        dimensionStrength: 0.38,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'meth_peak',
        phase: 'peak',
        minPct: 0,
        maxPct: 100,
        mode: 'other_dimensions',
        label: 'Szczeliny paranoi',
        caption: 'Rzeczywistość rozszczepia się na ostre, niepokojące odbicia i cienie',
        accentHex: '#f43f5e',
        secondaryHex: '#22d3ee',
        meltStrength: 0.25,
        dimensionStrength: 0.72,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'meth_offset',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'scenery_melt',
        label: 'Niespokojne drżenie ścian',
        caption: 'Obraz jeszcze faluje i traci ostrość ze zmęczenia',
        accentHex: '#38bdf8',
        secondaryHex: '#be123c',
        meltStrength: 0.28,
        dimensionStrength: 0.25,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
    ],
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
    tripPhases: [
      {
        id: 'coke_onset',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'crystal_aurora',
        label: 'Złoty błysk energii',
        caption: 'Światła nagle jaśnieją, a kontrast staje się krystaliczny',
        accentHex: '#facc15',
        secondaryHex: '#ffffff',
        meltStrength: 0,
        dimensionStrength: 0.12,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.15,
      },
      {
        id: 'coke_peak',
        phase: 'peak',
        minPct: 0,
        maxPct: 100,
        mode: 'crystal_aurora',
        label: 'Błysk reflektorów i pulsu',
        caption: 'Każde światło pulsuje złotym blaskiem w rytmie tętna',
        accentHex: '#fde047',
        secondaryHex: '#fffbeb',
        meltStrength: 0,
        dimensionStrength: 0.22,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.25,
      },
      {
        id: 'coke_offset',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Szybkie wygasanie blasku',
        caption: 'Jaskrawy połysk nagle przygasa',
        accentHex: '#eab308',
        secondaryHex: '#64748b',
        meltStrength: 0.06,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
    ],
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
    tripPhases: [
      {
        id: 'crack_onset',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'other_dimensions',
        label: 'Ostry rozbłysk napięcia',
        caption: 'Obraz szarpie się w jasnych, gorących refleksach',
        accentHex: '#fb7185',
        secondaryHex: '#fef08a',
        meltStrength: 0.18,
        dimensionStrength: 0.35,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'crack_peak',
        phase: 'peak',
        minPct: 0,
        maxPct: 100,
        mode: 'scenery_melt',
        label: 'Chaotyczne topnienie i błyski',
        caption: 'Sceneria drga i rozpływa się w gwałtownych iskry i spękania',
        accentHex: '#fb7185',
        secondaryHex: '#facc15',
        meltStrength: 0.65,
        dimensionStrength: 0.48,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'crack_offset',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Nagły spadek światła',
        caption: 'Gorące błyski opadają w ciężką szarość',
        accentHex: '#f43f5e',
        secondaryHex: '#334155',
        meltStrength: 0.18,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
    ],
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
    tripPhases: [
      {
        id: 'xan_onset',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Rozmycie konturów czasu',
        caption: 'Świat cichnie i miękko zwalnia tempo',
        accentHex: '#818cf8',
        secondaryHex: '#334155',
        meltStrength: 0.18,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'xan_peak',
        phase: 'peak',
        minPct: 0,
        maxPct: 100,
        mode: 'scenery_melt',
        label: 'Topniejące godziny',
        caption: 'Czas i krawędzie spływają powoli jak gęsta mgła pamięci',
        accentHex: '#818cf8',
        secondaryHex: '#c7d2fe',
        meltStrength: 0.48,
        dimensionStrength: 0.08,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'xan_offset',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Senny półmrok',
        caption: 'Ciężka mgła wolno ustępuje z oczu',
        accentHex: '#94a3b8',
        secondaryHex: '#1e293b',
        meltStrength: 0.15,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
    ],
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
    tripPhases: [
      {
        id: 'diaz_onset',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Chłodna błękitna cisza',
        caption: 'Napięcie opada, a krawędzie stają się miękkie',
        accentHex: '#60a5fa',
        secondaryHex: '#1e3a5f',
        meltStrength: 0.12,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'diaz_peak',
        phase: 'peak',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Gładkie niebieskie rozmycie',
        caption: 'Wszystko płynie powoli i równo jak spokojna woda',
        accentHex: '#93c5fd',
        secondaryHex: '#e0f2fe',
        meltStrength: 0.3,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'diaz_offset',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Długie wyciszenie',
        caption: 'Miękkie niebieskie chmury powoli się rozstępują',
        accentHex: '#60a5fa',
        secondaryHex: '#334155',
        meltStrength: 0.1,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
    ],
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
    tripPhases: [
      {
        id: 'klon_onset',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Lawendowe spowolnienie',
        caption: 'Świat lekko przechyla się i mięknie w lawendowej mgle',
        accentHex: '#a78bfa',
        secondaryHex: '#312e81',
        meltStrength: 0.16,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.1,
      },
      {
        id: 'klon_peak',
        phase: 'peak',
        minPct: 0,
        maxPct: 100,
        mode: 'scenery_melt',
        label: 'Rozpuszczona lawendowa mgła',
        caption: 'Obraz powoli spływa i kołysze się jak odbicie w spokojnej wodzie',
        accentHex: '#c4b5fd',
        secondaryHex: '#f5d0fe',
        meltStrength: 0.4,
        dimensionStrength: 0.08,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.15,
      },
      {
        id: 'klon_offset',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Powolny odpływ snu',
        caption: 'Lawendowa zasłona cicho opada',
        accentHex: '#a78bfa',
        secondaryHex: '#4338ca',
        meltStrength: 0.12,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
    ],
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
    tripPhases: [
      {
        id: 'ghb_onset',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'scenery_melt',
        label: 'Kołysanie horyzontu',
        caption: 'Pion i poziom zaczynają płynąć w miękkich falach',
        accentHex: '#38bdf8',
        secondaryHex: '#0284c7',
        meltStrength: 0.42,
        dimensionStrength: 0.12,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'ghb_peak',
        phase: 'peak',
        minPct: 0,
        maxPct: 100,
        mode: 'scenery_melt',
        label: 'Wirujące topnienie obrazu',
        caption: 'Całe otoczenie zlewa się i wiruje jak w głębokim leju',
        accentHex: '#38bdf8',
        secondaryHex: '#0f172a',
        meltStrength: 0.82,
        dimensionStrength: 0.35,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'ghb_offset',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Ciężkie uspokajanie fal',
        caption: 'Wirowanie powoli zamiera w miękkiej mgle',
        accentHex: '#7dd3fc',
        secondaryHex: '#1e293b',
        meltStrength: 0.28,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
    ],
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
    tripPhases: [
      {
        id: 'ket_onset_melt',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'scenery_melt',
        label: 'Oddalanie się i topnienie ścian',
        caption: 'Perspektywa rozciąga się, a kontury płyną jak echo',
        accentHex: '#2dd4bf',
        secondaryHex: '#0ea5e9',
        meltStrength: 0.56,
        dimensionStrength: 0.28,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0,
      },
      {
        id: 'ket_peak_khole',
        phase: 'peak',
        minPct: 0,
        maxPct: 58,
        mode: 'other_dimensions',
        label: 'Astralny wymiar K-hole',
        caption: 'Unosisz się między światami — otwarte portale i zawieszone lustra',
        accentHex: '#2dd4bf',
        secondaryHex: '#c084fc',
        meltStrength: 0.35,
        dimensionStrength: 0.98,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.2,
      },
      {
        id: 'ket_peak_sea',
        phase: 'peak',
        minPct: 58,
        maxPct: 100,
        mode: 'paradise_sea',
        label: 'Pastelowe morze ciszy',
        caption: 'Po wyjściu z tunelu drążysz wzrokiem gładkie różowo-słoneczne morze',
        accentHex: '#f9a8d4',
        secondaryHex: '#99f6e4',
        meltStrength: 0.18,
        dimensionStrength: 0.28,
        paradiseStrength: 0.88,
        pinkSunContrastBoost: 0.84,
      },
      {
        id: 'ket_offset_drift',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'other_dimensions',
        label: 'Powrót do ciała',
        caption: 'Echo wymiarów delikatnie łączy się z powrotem w jedną przestrzeń',
        accentHex: '#5eead4',
        secondaryHex: '#a78bfa',
        meltStrength: 0.22,
        dimensionStrength: 0.42,
        paradiseStrength: 0.18,
        pinkSunContrastBoost: 0.25,
      },
    ],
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
    tripPhases: [
      {
        id: 'mdma_onset_aurora',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'crystal_aurora',
        label: 'Różowo-złota zorza euforii',
        caption: 'Światła nabierają miękkiego, ciepłego blasku i czystego kontrastu',
        accentHex: '#f472b6',
        secondaryHex: '#fde047',
        meltStrength: 0.08,
        dimensionStrength: 0.1,
        paradiseStrength: 0.22,
        pinkSunContrastBoost: 0.55,
      },
      {
        id: 'mdma_peak_sea',
        phase: 'peak',
        minPct: 0,
        maxPct: 55,
        mode: 'paradise_sea',
        label: 'Słoneczne różowe morze euforii',
        caption: 'Wszystko mieni się pastelowo-różowym słońcem i ciepłą falą światła',
        accentHex: '#fda4af',
        secondaryHex: '#fef08a',
        meltStrength: 0.1,
        dimensionStrength: 0.08,
        paradiseStrength: 0.9,
        pinkSunContrastBoost: 0.95,
      },
      {
        id: 'mdma_peak_forest',
        phase: 'peak',
        minPct: 55,
        maxPct: 100,
        mode: 'paradise_forest',
        label: 'Kwitnący różowy las złotej godziny',
        caption: 'Przenika Cię spokój słonecznego lasu i unoszących się różowych płatków',
        accentHex: '#f9a8d4',
        secondaryHex: '#fde68a',
        meltStrength: 0.08,
        dimensionStrength: 0,
        paradiseStrength: 0.85,
        pinkSunContrastBoost: 0.9,
      },
      {
        id: 'mdma_offset_aurora',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'crystal_aurora',
        label: 'Miękkie różowe echo',
        caption: 'Ciepła poświata wolno odpływa z horyzontu',
        accentHex: '#fbcfe8',
        secondaryHex: '#fde68a',
        meltStrength: 0,
        dimensionStrength: 0,
        paradiseStrength: 0.32,
        pinkSunContrastBoost: 0.45,
      },
    ],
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
    tripPhases: [
      {
        id: 'weed_onset',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Złoto-zielone zmiękczenie',
        caption: 'Ostre krawędzie miękną w ciepłym świetle',
        accentHex: '#86efac',
        secondaryHex: '#fde68a',
        meltStrength: 0.12,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.18,
      },
      {
        id: 'weed_peak_forest',
        phase: 'peak',
        minPct: 0,
        maxPct: 100,
        mode: 'paradise_forest',
        label: 'Słoneczna polana w lekkiej poświacie',
        caption: 'Sceneria nabiera łagodnego uroku leśnej polany w różowym słońcu',
        accentHex: '#86efac',
        secondaryHex: '#fbcfe8',
        meltStrength: 0.16,
        dimensionStrength: 0,
        paradiseStrength: 0.42,
        pinkSunContrastBoost: 0.46,
      },
      {
        id: 'weed_offset',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Spokojne opadanie mgiełki',
        caption: 'Ciepły blask powoli cichnie',
        accentHex: '#4ade80',
        secondaryHex: '#fef08a',
        meltStrength: 0.08,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.12,
      },
    ],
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
    tripPhases: [
      {
        id: 'hash_onset',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Bursztynowe zwolnienie',
        caption: 'Ciepła bursztynowa poświata otula otoczenie',
        accentHex: '#f59e0b',
        secondaryHex: '#fcd34d',
        meltStrength: 0.15,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.18,
      },
      {
        id: 'hash_peak_sea',
        phase: 'peak',
        minPct: 0,
        maxPct: 100,
        mode: 'paradise_sea',
        label: 'Zachód słońca nad różowym morzem',
        caption: 'Poczucie leniwej ciszy jak nad ciepłym morzem o zachodzie',
        accentHex: '#fbbf24',
        secondaryHex: '#fda4af',
        meltStrength: 0.22,
        dimensionStrength: 0,
        paradiseStrength: 0.44,
        pinkSunContrastBoost: 0.48,
      },
      {
        id: 'hash_offset',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'dream_drift',
        label: 'Senne wygasanie żaru',
        caption: 'Bursztynowy półmrok cicho odpływa',
        accentHex: '#d97706',
        secondaryHex: '#65a30d',
        meltStrength: 0.1,
        dimensionStrength: 0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.1,
      },
    ],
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
    tripPhases: [
      {
        id: 'salvia_onset_dims',
        phase: 'onset',
        minPct: 0,
        maxPct: 100,
        mode: 'other_dimensions',
        label: 'Załamanie perspektywy wymiarów',
        caption: 'Rzeczywistość rozcina się na przesuwające się płaszczyzny',
        accentHex: '#c084fc',
        secondaryHex: '#10b981',
        meltStrength: 0.45,
        dimensionStrength: 0.72,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.15,
      },
      {
        id: 'salvia_peak_melt',
        phase: 'peak',
        minPct: 0,
        maxPct: 48,
        mode: 'scenery_melt',
        label: 'Rozpływanie się pasów świata',
        caption: 'Cała sceneria rozwarstwia się i spływa jak taśma innego świata',
        accentHex: '#e879f9',
        secondaryHex: '#34d399',
        meltStrength: 0.96,
        dimensionStrength: 0.75,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.25,
      },
      {
        id: 'salvia_peak_mirror',
        phase: 'peak',
        minPct: 48,
        maxPct: 100,
        mode: 'other_dimensions',
        label: 'Tunel luster między wymiarami',
        caption: 'Widzisz równoległe wersje świata odbite w pękniętych portalach',
        accentHex: '#a855f7',
        secondaryHex: '#2dd4bf',
        meltStrength: 0.38,
        dimensionStrength: 1.0,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.22,
      },
      {
        id: 'salvia_offset',
        phase: 'offset',
        minPct: 0,
        maxPct: 100,
        mode: 'other_dimensions',
        label: 'Składanie szczelin rzeczywistości',
        caption: 'Równoległe warstwy szybko łączą się z powrotem',
        accentHex: '#c084fc',
        secondaryHex: '#64748b',
        meltStrength: 0.26,
        dimensionStrength: 0.48,
        paradiseStrength: 0,
        pinkSunContrastBoost: 0.1,
      },
    ],
  },
};

export interface ResolvedTripSubPhase {
  spec: TripSubPhaseSpec | null;
  blendStrength: number; // 0..1
  stagesForPhase: TripSubPhaseSpec[];
  activeIndex: number;
}

export function resolveActiveTripSubPhase(
  substanceId: PsychoactiveId,
  phase: SubstancePhaseId,
  progressPct: number
): ResolvedTripSubPhase {
  const prof = SUBSTANCE_VISUAL_PROFILES[substanceId];
  const stagesForPhase = prof.tripPhases.filter((t) => t.phase === phase);
  if (stagesForPhase.length === 0) {
    return { spec: null, blendStrength: 0, stagesForPhase: [], activeIndex: -1 };
  }
  const pct = Math.max(0, Math.min(100, Number.isFinite(progressPct) ? progressPct : 0));
  let idx = stagesForPhase.findIndex((t, i) =>
    i === stagesForPhase.length - 1 ? pct >= t.minPct && pct <= 100 : pct >= t.minPct && pct < t.maxPct
  );
  if (idx < 0) idx = 0;
  const spec = stagesForPhase[idx];
  const span = Math.max(1, spec.maxPct - spec.minPct);
  const localPct = Math.max(0, Math.min(1, (pct - spec.minPct) / span));
  // Smooth ease-in / ease-out envelope so transitions between worlds feel organic
  const edgeFade = Math.min(1, localPct / 0.16, (1 - localPct) / 0.16);
  const blendStrength =
    stagesForPhase.length === 1
      ? Math.max(0.55, Math.min(1, 0.55 + 0.45 * Math.sin(localPct * Math.PI)))
      : Math.max(0.28, Math.min(1, edgeFade * 0.92 + 0.28));

  return {
    spec,
    blendStrength,
    stagesForPhase,
    activeIndex: idx,
  };
}

export interface ComputedPsychoactiveSceneFx {
  hasActive: boolean;
  dominantSession: ActiveSubstanceSession | null;
  dominantProfile: SubstanceVisualProfile | null;
  dominantPhaseLabel: string;
  dominantCaption: string;
  effectiveStrength: number; // 0..1.2
  isMixing: boolean;
  cravingGrayscalePct: number;
  unfulfilledCravingLabel: string | null;
  cssFilter: string;
  cssTransform: string;
  tripMode: TripVisualMode;
  tripSubPhaseId: string;
  tripSubPhaseLabel: string;
  tripSubPhaseCaption: string;
  tripAccentHex: string;
  tripSecondaryHex: string;
  meltStrength: number; // 0..1
  dimensionStrength: number; // 0..1
  paradiseStrength: number; // 0..1
  pinkSunGlow: number; // 0..1
  tripStagesForPhase: TripSubPhaseSpec[];
  activeTripStageIndex: number;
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
  const craving = save.psychoactive?.unfulfilledCraving ?? null;
  const cravingGrayscalePct =
    craving && craving.severityPct > 0
      ? Math.min(100, Math.max(75, Math.round(70 + craving.severityPct * 0.3)))
      : 0;
  const unfulfilledCravingLabel = craving
    ? `${craving.icon} Głód: ${craving.substanceName}`
    : null;

  const sessions = save.psychoactive?.activeSessions || [];
  if (sessions.length === 0) {
    const cravingFilter =
      cravingGrayscalePct > 0
        ? `grayscale(${cravingGrayscalePct}%) saturate(${Math.max(12, 100 - cravingGrayscalePct)}%) contrast(94%) brightness(90%)`
        : '';
    return {
      hasActive: false,
      dominantSession: null,
      dominantProfile: null,
      dominantPhaseLabel: '',
      dominantCaption: '',
      effectiveStrength: 0,
      isMixing: false,
      cravingGrayscalePct,
      unfulfilledCravingLabel,
      cssFilter: cravingFilter,
      cssTransform: '',
      tripMode: 'none',
      tripSubPhaseId: '',
      tripSubPhaseLabel: '',
      tripSubPhaseCaption: '',
      tripAccentHex: '',
      tripSecondaryHex: '',
      meltStrength: 0,
      dimensionStrength: 0,
      paradiseStrength: 0,
      pinkSunGlow: 0,
      tripStagesForPhase: [],
      activeTripStageIndex: -1,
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

  const resolved = resolveActiveTripSubPhase(best.substanceId, phase, best.phaseProgressPct);
  const sub = resolved.spec;
  const subEnv = sub ? Math.min(1, resolved.blendStrength * Math.max(0.45, strength)) : 0;

  const tripMode: TripVisualMode = sub ? sub.mode : 'none';
  const meltStrength = sub ? Number(Math.min(1, sub.meltStrength * subEnv).toFixed(3)) : 0;
  const dimensionStrength = sub ? Number(Math.min(1, sub.dimensionStrength * subEnv).toFixed(3)) : 0;
  const paradiseStrength = sub ? Number(Math.min(1, sub.paradiseStrength * subEnv).toFixed(3)) : 0;
  const pinkSunGlow = sub ? Number(Math.min(1, sub.pinkSunContrastBoost * subEnv).toFixed(3)) : 0;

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

    // High-contrast, sunlit, lightly pink paradise boost so scenery feels luminous & crisp
    if (pinkSunGlow > 0.05) {
      hue = Math.round(hue * (1 - paradiseStrength * 0.78));
      con = Math.max(con, Math.round(108 + pinkSunGlow * 22));
      sat = Math.max(sat, Math.round(115 + pinkSunGlow * 42));
      bri = Math.max(bri, Math.round(104 + pinkSunGlow * 14));
      sep = Math.round(Math.max(sep * (1 - paradiseStrength * 0.5), pinkSunGlow * 8));
      gray = Math.round(gray * (1 - paradiseStrength * 0.85));
      blur = Number((blur * (1 - paradiseStrength * 0.65)).toFixed(2));
    }

    // Extra crispness & slight chromatic dream shift when scenery totally melts
    if (meltStrength > 0.2) {
      sat = Math.max(sat, Math.round(118 + meltStrength * 52));
      con = Math.max(con, Math.round(106 + meltStrength * 14));
    }
  }

  if (cravingGrayscalePct > 0) {
    gray = Math.max(gray, cravingGrayscalePct);
    sat = Math.min(sat, Math.max(12, 100 - gray));
    bri = Math.min(bri, 90);
    con = Math.min(con, 95);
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
    const meltWobble = meltStrength * (reducedMotion ? 0.1 : 1.0);
    const rot = Math.sin(nowSec * 0.72) * (prof.waveTiltDeg + meltWobble * 1.4) * strength * motionMult;
    const scale =
      1 +
      ((prof.waveZoomPct + meltWobble * 3.8) / 100) *
        (0.5 + 0.5 * Math.sin(nowSec * 1.15)) *
        strength *
        motionMult;
    const skewX = meltWobble > 0.12 ? Math.sin(nowSec * 0.92) * 3.4 * meltWobble : 0;
    const skewY = meltWobble > 0.12 ? Math.cos(nowSec * 0.68) * 1.6 * meltWobble : 0;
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
    if (
      Math.abs(rot) > 0.05 ||
      Math.abs(scale - 1) > 0.002 ||
      Math.abs(tx) > 0.2 ||
      Math.abs(ty) > 0.2 ||
      Math.abs(skewX) > 0.08
    ) {
      const skewPart =
        Math.abs(skewX) > 0.08 || Math.abs(skewY) > 0.08
          ? ` skew(${skewX.toFixed(2)}deg, ${skewY.toFixed(2)}deg)`
          : '';
      cssTransform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${rot.toFixed(2)}deg)${skewPart}`;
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
    cravingGrayscalePct,
    unfulfilledCravingLabel,
    cssFilter: filterParts.join(' '),
    cssTransform,
    tripMode,
    tripSubPhaseId: sub?.id ?? '',
    tripSubPhaseLabel: sub?.label ?? '',
    tripSubPhaseCaption: sub?.caption ?? '',
    tripAccentHex: sub?.accentHex ?? prof.accentHex,
    tripSecondaryHex: sub?.secondaryHex ?? prof.secondaryHex,
    meltStrength,
    dimensionStrength,
    paradiseStrength,
    pinkSunGlow,
    tripStagesForPhase: resolved.stagesForPhase,
    activeTripStageIndex: resolved.activeIndex,
    activeList,
  };
}
