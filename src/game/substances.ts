import { getHappinessStageInfo } from './happiness';
import { StreetSubstanceId, StreetSubstanceInventory, StreetSubstanceState } from './types';

export interface SubstanceProductSpec {
  id: StreetSubstanceId;
  name: string;
  shortName: string;
  icon: string;
  unitPricePln: number;
  presets: Array<{ grams: number; pricePln: number; tag?: string }>;
  tagline: string;
  description: string;
  minUseGrams: number;
}

export const STREET_SUBSTANCES: Record<StreetSubstanceId, SubstanceProductSpec> = {
  cannabis: {
    id: 'cannabis',
    name: 'Susz konopny (Marihuana)',
    shortName: 'Susz konopny',
    icon: '🌿',
    unitPricePln: 60,
    presets: [
      { grams: 1, pricePln: 60 },
      { grams: 3, pricePln: 170, tag: '-6%' },
      { grams: 5, pricePln: 270, tag: '-10%' },
      { grams: 10, pricePln: 500, tag: '-17%' },
    ],
    tagline: 'Błogi spokój · Szczęście 95–100% · Stres ≈ 0%',
    description:
      'Aromatyczny susz z zaplecza. Palony w ukryciu gwałtownie podbija nastrój, zbija stres prawie do zera i spowalnia chód; większe dawki (≥1,5g) mocno uderzają i lekko rozlewają obraz.',
    minUseGrams: 0.2,
  },
  white_powder: {
    id: 'white_powder',
    name: 'Biały proszek',
    shortName: 'Biały proszek',
    icon: '❄️',
    unitPricePln: 350,
    presets: [
      { grams: 1, pricePln: 350 },
      { grams: 2, pricePln: 680, tag: '-3%' },
      { grams: 5, pricePln: 1600, tag: '-9%' },
      { grams: 10, pricePln: 3000, tag: '-14%' },
    ],
    tagline: 'Towar luksusowy · +50% szybkości biegu · Silny kontrast',
    description:
      'Bardzo drogi stymulant. W pierwszych 6 miesiącach daje potężne przyspieszenie i eksplozję kolorów, lecz po miesiącach buduje tolerancję i powoli odbiera światu barwy.',
    minUseGrams: 0.2,
  },
};

export function calculateDealerPrice(id: StreetSubstanceId, grams: number): number {
  const safeGrams = Math.max(1, Math.min(25, Math.round(grams)));
  if (id === 'cannabis') {
    if (safeGrams === 1) return 60;
    if (safeGrams === 2) return 120;
    if (safeGrams === 3) return 170;
    if (safeGrams === 4) return 225;
    if (safeGrams === 5) return 270;
    if (safeGrams < 10) return Math.round(safeGrams * 53);
    if (safeGrams === 10) return 500;
    return Math.round(safeGrams * 48);
  }
  // white_powder
  if (safeGrams === 1) return 350;
  if (safeGrams === 2) return 680;
  if (safeGrams === 3) return 1000;
  if (safeGrams === 4) return 1310;
  if (safeGrams === 5) return 1600;
  if (safeGrams < 10) return Math.round(safeGrams * 315);
  if (safeGrams === 10) return 3000;
  return Math.round(safeGrams * 290);
}

export function roundGrams(val: number): number {
  if (!Number.isFinite(val) || val <= 0) return 0;
  return Math.round(val * 10) / 10;
}

export function formatGramsPL(grams: number): string {
  const rounded = roundGrams(grams);
  const str = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace('.', ',');
  return `${str}g`;
}

export function createInitialSubstanceState(): StreetSubstanceState {
  return {
    backpack: { cannabisGrams: 0, whitePowderGrams: 0 },
    underBedStash: { cannabisGrams: 0, whitePowderGrams: 0 },
    cannabisPhaseMinutesLeft: 0,
    cannabisEuphoriaActive: false,
    cannabisSessionGrams: 0,
    cannabisLastDoseMinutesAgo: 9999,
    powderPhaseMinutesLeft: 0,
    powderOverdoseActive: false,
    powderComedownMinutesLeft: 0,
    powderRecentSessionGrams: 0,
    powderLastDoseMinutesAgo: 9999,
    firstPowderUseDate: null,
    monthsSinceFirstPowderUse: 0,
    powderTotalGramsUsed: 0,
    powderUsageMonthsCount: 0,
    powderTolerance: 0,
    lastPowderUseDate: null,
    abstinenceDays: 0,
    sceneryGrayscalePct: 0,
    sceneryContrastPct: 100,
    scenerySaturatePct: 100,
    wokeUpGroggyAndSad: false,
    wokeUpGroggyDate: null,
    alleyDealsCount: 0,
    lastAlleyDealDate: null,
  };
}

export function getTotalCarriedDrugGrams(inv?: StreetSubstanceInventory | null): number {
  if (!inv) return 0;
  return roundGrams((inv.cannabisGrams || 0) + (inv.whitePowderGrams || 0));
}

export function diffMonthsFloatISO(startISO: string | null | undefined, endISO: string): number {
  if (!startISO) return 0;
  const s = new Date(`${startISO}T00:00:00Z`).getTime();
  const e = new Date(`${endISO}T00:00:00Z`).getTime();
  if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) return 0;
  const days = (e - s) / 86400000;
  return Math.round((days / 30.4375) * 100) / 100;
}

/**
 * Computes required standard dose and overdose/peak threshold (grams)
 * based on multi-month organism tolerance (0..100).
 */
export function getPowderDoseThresholds(tolerance: number): {
  standardDoseGrams: number;
  overdoseThresholdGrams: number;
  toleranceStageLabel: string;
} {
  const tol = Math.max(0, Math.min(100, tolerance || 0));
  if (tol < 20) {
    return {
      standardDoseGrams: 0.5,
      overdoseThresholdGrams: 1.5,
      toleranceStageLabel: 'Niska (maksymalna reakcja)',
    };
  }
  if (tol < 45) {
    return {
      standardDoseGrams: 1.0,
      overdoseThresholdGrams: 2.5,
      toleranceStageLabel: 'Umiarkowana (rosnące zapotrzebowanie)',
    };
  }
  if (tol < 75) {
    return {
      standardDoseGrams: 2.0,
      overdoseThresholdGrams: 4.0,
      toleranceStageLabel: 'Wysoka (potrzebne duże dawki)',
    };
  }
  return {
    standardDoseGrams: 3.0,
    overdoseThresholdGrams: 5.5,
    toleranceStageLabel: 'Ekstremalna (ciężki nałóg)',
  };
}

export type CannabisVisualStage = 'none' | 'onset' | 'peak' | 'comedown';

export interface CannabisDynamicVisualState {
  /** Continuous normalized visual intensity in [0, 1] */
  intensity: number;
  /** Current progression stage of the high */
  stage: CannabisVisualStage;
  /** Dose-driven baseline ceiling in [0, 1] */
  doseStrength: number;
}

/**
 * Computes a realistic, continuous cannabis effect intensity curve (0..1)
 * that ramps up gradually during onset, plateaus proportionally to dose,
 * and fades out smoothly as the phase wears off.
 */
export function computeCannabisDynamicIntensity(
  sub: StreetSubstanceState | undefined | null
): CannabisDynamicVisualState {
  if (!sub || sub.cannabisPhaseMinutesLeft <= 0 || !sub.cannabisEuphoriaActive) {
    return { intensity: 0, stage: 'none', doseStrength: 0 };
  }

  const dose = Math.max(0.25, sub.cannabisSessionGrams ?? 0.5);
  // Smooth saturating dose curve: 0.3g -> ~0.39, 0.5g -> ~0.48, 1.0g -> ~0.64, 2.0g -> ~0.84, 3.5g+ -> 1.0
  const doseStrength = Math.max(
    0.3,
    Math.min(1, 0.24 + Math.min(1, Math.pow(dose / 3.2, 0.62)) * 0.76)
  );

  // Typical session starts at ~180..360 in-game minutes depending on dose
  const estTotalMinutes = Math.max(180, Math.round(150 + dose * 60));
  const minsLeft = Math.max(0, sub.cannabisPhaseMinutesLeft);

  let phaseCurve = 1;
  let stage: CannabisVisualStage = 'peak';

  const onsetWindow = 22;
  const comedownWindow = 75;

  if (minsLeft > estTotalMinutes - onsetWindow) {
    // Gradual onset during the first ~22 in-game minutes after smoking
    const elapsed = Math.max(0, estTotalMinutes - minsLeft);
    const t = Math.max(0, Math.min(1, elapsed / onsetWindow));
    phaseCurve = 0.42 + 0.58 * (t * t * (3 - 2 * t));
    stage = 'onset';
  } else if (minsLeft <= comedownWindow) {
    // Smooth gradual fade-out over the final ~75 in-game minutes
    const t = Math.max(0, Math.min(1, minsLeft / comedownWindow));
    phaseCurve = Math.pow(t, 0.9);
    stage = 'comedown';
  }

  const intensity = Math.max(0, Math.min(1, doseStrength * phaseCurve));
  return { intensity, stage, doseStrength };
}

export type AmphetamineVisualStage =
  | 'none'
  | 'onset'
  | 'stimulation'
  | 'overstimulation'
  | 'comedown';

export interface AmphetamineDynamicVisualState {
  /**
   * Single signed intensity parameter in [-1, 1]:
   *  > 0  : active amphetamine stimulation (0.01..0.68 normal, 0.68..1.0 strong / overstimulation)
   *  < 0  : amphetamine comedown / "zjazd" (-1.0 deepest crash easing smoothly back to 0)
   *  = 0  : sober / inactive
   */
  intensity: number;
  stage: AmphetamineVisualStage;
  /** Positive stimulation strength [0..1] */
  stimStrength: number;
  /** Comedown / crash strength [0..1] */
  comedownStrength: number;
}

/**
 * Computes a single continuous signed intensity parameter [-1, 1] for amphetamine
 * ("biały proszek"), automatically reflecting onset, active stimulation,
 * strong overstimulation, and gradual comedown recovery back to baseline.
 */
export function computeAmphetamineDynamicIntensity(
  sub: StreetSubstanceState | undefined | null
): AmphetamineDynamicVisualState {
  if (!sub) {
    return { intensity: 0, stage: 'none', stimStrength: 0, comedownStrength: 0 };
  }

  const phaseLeft = Math.max(0, sub.powderPhaseMinutesLeft || 0);
  const comedownLeft = Math.max(0, sub.powderComedownMinutesLeft || 0);

  // 1. Active stimulation phase -> positive intensity in (0, 1]
  if (phaseLeft > 0) {
    const thresholds = getPowderDoseThresholds(sub.powderTolerance || 0);
    const sessionG = Math.max(0.2, sub.powderRecentSessionGrams || thresholds.standardDoseGrams);
    const isOverdose = Boolean(sub.powderOverdoseActive);

    // Base strength scales smoothly with dose relative to tolerance threshold
    const doseRatio = sessionG / Math.max(0.2, thresholds.overdoseThresholdGrams);
    const baseCeiling = isOverdose
      ? Math.min(1, 0.86 + Math.min(0.14, Math.max(0, doseRatio - 1) * 0.2))
      : Math.max(0.36, Math.min(0.76, 0.34 + Math.min(1, doseRatio) * 0.44));

    const lastAgo = Math.max(0, sub.powderLastDoseMinutesAgo ?? 9999);
    const onsetWindow = 14;
    const taperWindow = 32;

    let stageCurve = 1;
    let stage: AmphetamineVisualStage =
      baseCeiling >= 0.72 || isOverdose ? 'overstimulation' : 'stimulation';

    if (lastAgo < onsetWindow) {
      // Smooth onset ramp-up right after taking
      const t = Math.max(0, Math.min(1, lastAgo / onsetWindow));
      const smoothT = t * t * (3 - 2 * t);
      stageCurve = 0.36 + 0.64 * smoothT;
      if (t < 0.65) stage = 'onset';
    } else if (phaseLeft <= taperWindow) {
      // Gradual taper at the end of the stimulation phase before entering comedown
      const t = Math.max(0, Math.min(1, phaseLeft / taperWindow));
      stageCurve = 0.28 + 0.72 * Math.pow(t, 0.85);
      if (stageCurve * baseCeiling < 0.62) stage = 'stimulation';
    }

    const stim = Math.max(0, Math.min(1, baseCeiling * stageCurve));
    return {
      intensity: stim,
      stage,
      stimStrength: stim,
      comedownStrength: 0,
    };
  }

  // 2. Comedown ("zjazd") phase -> negative intensity in [-1, 0) easing smoothly back to 0
  if (comedownLeft > 0) {
    const estMaxComedown = comedownLeft > 170 ? 240 : 160;
    const remainingRatio = Math.max(0, Math.min(1, comedownLeft / estMaxComedown));
    const elapsedRatio = 1 - remainingRatio;

    // Slight smooth entry into the crash over the first 12%, then gradual steady recovery to 0
    const entryRamp = elapsedRatio < 0.12 ? 0.55 + 0.45 * (elapsedRatio / 0.12) : 1;
    const recoveryFade = Math.pow(remainingRatio, 0.82);
    const crashDepth = estMaxComedown >= 220 ? 1.0 : 0.78;
    const crash = Math.max(0, Math.min(1, crashDepth * entryRamp * recoveryFade));

    return {
      intensity: -crash,
      stage: 'comedown',
      stimStrength: 0,
      comedownStrength: crash,
    };
  }

  return { intensity: 0, stage: 'none', stimStrength: 0, comedownStrength: 0 };
}

export interface SceneryVisualFilterState {
  grayscalePct: number;
  contrastPct: number;
  saturatePct: number;
  swayMode: 'none' | 'overdose' | 'cannabis_heavy' | 'cannabis_very_heavy';
  cssFilter: string;
  statusDescription: string | null;
  cannabisIntensity: number;
  cannabisStage: CannabisVisualStage;
  amphetamineIntensity: number;
  amphetamineStage: AmphetamineVisualStage;
}

/**
 * Computes live CSS filter values (grayscale / contrast / saturate) + sway mode
 * combining multi-month graying (>4 months of white powder use), comedown,
 * abstinence recovery, realistic cannabis simulation, and unified amphetamine phase/comedown effects.
 */
export function computeSubstanceVisuals(
  sub: StreetSubstanceState | undefined | null,
  currentDate: string
): SceneryVisualFilterState {
  if (!sub) {
    return {
      grayscalePct: 0,
      contrastPct: 100,
      saturatePct: 100,
      swayMode: 'none',
      cssFilter: 'none',
      statusDescription: null,
      cannabisIntensity: 0,
      cannabisStage: 'none',
      amphetamineIntensity: 0,
      amphetamineStage: 'none',
    };
  }

  const monthsSince = sub.firstPowderUseDate
    ? Math.max(sub.monthsSinceFirstPowderUse || 0, diffMonthsFloatISO(sub.firstPowderUseDate, currentDate))
    : 0;

  // Baseline sober graying after >4 months of white powder use
  let baseGrayscale = 0;
  if (monthsSince > 4 && sub.powderTotalGramsUsed >= 2) {
    const monthsOver4 = monthsSince - 4;
    // Month 4.0 -> 5%, Month 6.0 -> ~25%, Month 10.0+ -> 55%..65%
    const rawGray = 5 + monthsOver4 * 10 + Math.min(10, (sub.powderTolerance || 0) * 0.12);
    // Long abstinence slowly restores natural colors (full recovery over ~100 sober days)
    const abstinenceRelief =
      (sub.abstinenceDays || 0) > 10 ? ((sub.abstinenceDays || 0) - 10) * 0.65 : 0;
    baseGrayscale = Math.max(0, Math.min(65, Math.round(rawGray - abstinenceRelief)));
  }

  const amphDyn = computeAmphetamineDynamicIntensity(sub);

  // 1. Active Amphetamine Stimulation (onset -> stimulation -> strong overstimulation)
  if (amphDyn.stimStrength > 0.01) {
    const st = amphDyn.stimStrength;
    const contrastPct = Math.round(100 + st * 24);
    const saturatePct = Math.round(100 + st * 26);
    const isStrong = amphDyn.stage === 'overstimulation' || Boolean(sub.powderOverdoseActive);
    return {
      grayscalePct: 0,
      contrastPct,
      saturatePct,
      swayMode: isStrong ? 'overdose' : 'none',
      cssFilter: `contrast(${contrastPct}%) saturate(${saturatePct}%)`,
      statusDescription:
        amphDyn.stage === 'onset'
          ? 'Narastające pobudzenie — wyostrzony obraz i lekka poświata'
          : isStrong
            ? 'Silne pobudzenie — podbity kontrast, okresowe drżenie i smużenie'
            : 'Faza pobudzenia — wyostrzony kontrast, poświata i nasycenie',
      cannabisIntensity: 0,
      cannabisStage: 'none',
      amphetamineIntensity: amphDyn.intensity,
      amphetamineStage: amphDyn.stage,
    };
  }

  // 2. Active Cannabis Phase — realistic, subtle, dynamic intensity curve (no psychedelic distortion)
  const cannabisDyn = computeCannabisDynamicIntensity(sub);
  if (cannabisDyn.intensity > 0.01) {
    const ci = cannabisDyn.intensity;
    const gray = Math.max(0, Math.round(baseGrayscale * (1 - ci * 0.35)));
    const contrastPct = Math.round(100 + ci * 4);
    const rawSaturate = Math.round(100 + ci * 20);
    const saturatePct = gray > 0 ? Math.max(75, rawSaturate - Math.round(gray * 0.4)) : rawSaturate;
    const blurPx = Number((ci * 0.85).toFixed(2));
    const parts: string[] = [];
    if (gray > 0) parts.push(`grayscale(${gray}%)`);
    if (blurPx > 0.05) parts.push(`blur(${blurPx}px)`);
    parts.push(`contrast(${contrastPct}%)`, `saturate(${saturatePct}%)`);

    const swayMode: SceneryVisualFilterState['swayMode'] =
      ci >= 0.78 ? 'cannabis_very_heavy' : ci >= 0.45 ? 'cannabis_heavy' : 'none';

    const statusDescription =
      cannabisDyn.stage === 'onset'
        ? 'Narastająca faza — obraz delikatnie mięknie'
        : cannabisDyn.stage === 'comedown'
          ? 'Schodzenie fazy — ostrość stopniowo wraca'
          : ci >= 0.72
            ? 'Silna faza — miękkie rozmycie, poświata i delikatne falowanie'
            : 'Faza relaksu — cieplejsze barwy i miękka ostrość';

    return {
      grayscalePct: gray,
      contrastPct,
      saturatePct,
      swayMode,
      cssFilter: parts.join(' '),
      statusDescription,
      cannabisIntensity: ci,
      cannabisStage: cannabisDyn.stage,
      amphetamineIntensity: amphDyn.intensity,
      amphetamineStage: amphDyn.stage,
    };
  }

  // 3. Amphetamine Comedown ("zjazd") or Sober Multi-Month Graying
  const comedownGray = Math.round(amphDyn.comedownStrength * 38);
  const finalGray = Math.min(72, baseGrayscale + comedownGray);
  if (finalGray <= 0 && amphDyn.comedownStrength <= 0.01) {
    return {
      grayscalePct: 0,
      contrastPct: 100,
      saturatePct: 100,
      swayMode: 'none',
      cssFilter: 'none',
      statusDescription: null,
      cannabisIntensity: 0,
      cannabisStage: 'none',
      amphetamineIntensity: 0,
      amphetamineStage: 'none',
    };
  }

  const contrastPct = Math.max(84, Math.round(100 - finalGray * 0.16 - amphDyn.comedownStrength * 8));
  const saturatePct = Math.max(38, Math.round(100 - finalGray * 0.55 - amphDyn.comedownStrength * 22));
  const brightnessPct = Math.round(100 - amphDyn.comedownStrength * 22);
  return {
    grayscalePct: finalGray,
    contrastPct,
    saturatePct,
    swayMode: 'none',
    cssFilter: `grayscale(${finalGray}%) contrast(${contrastPct}%) saturate(${saturatePct}%) brightness(${brightnessPct}%)`,
    statusDescription:
      amphDyn.comedownStrength > 0.01
        ? `Zjazd po amfetaminie — przygaszone kolory i przyciemnienie (${Math.round(amphDyn.comedownStrength * 100)}%)`
        : `Szarzenie świata po >4 mies. brania (szarość ${finalGray}%)`,
    cannabisIntensity: 0,
    cannabisStage: 'none',
    amphetamineIntensity: amphDyn.intensity,
    amphetamineStage: amphDyn.stage,
  };
}

/**
 * Checks whether Cygan is currently waiting in the dark alley behind Żabka.
 * Most active after dark (18:00–04:00 -> 100% present).
 * During the day (04:00–18:00), appears rarely (~32% of 2-hour windows) with much higher risk.
 */
export function getCyganAlleyAvailability(
  currentDate: string,
  currentTimeMinutes: number,
  hasBalaclava: boolean
): {
  isPresent: boolean;
  isNightWindow: boolean;
  detectionRiskPct: number;
  statusLabel: string;
  witnessNote: string;
} {
  const m = ((Math.floor(currentTimeMinutes) % 1440) + 1440) % 1440;
  const hour = Math.floor(m / 60);
  const isNightWindow = hour >= 18 || hour < 4;

  if (isNightWindow) {
    return {
      isPresent: true,
      isNightWindow: true,
      detectionRiskPct: 0,
      statusLabel: 'Aktywny w zaułku (18:00–04:00)',
      witnessNote: hasBalaclava
        ? 'Po zmroku + kominiarka — cicha i dyskretna wymiana w zaułku bez patroli i kontroli.'
        : 'Ciemny zaułek za Żabką — dyskretna transakcja gotówkowa bez kamer i kontroli policji.',
    };
  }

  // Daytime (04:00–17:59): rare deterministic presence per date + 2h slot
  const slot = Math.floor(hour / 2);
  let hash = 0;
  const key = `${currentDate}_${slot}_cygan`;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % 1000;
  }
  const isPresent = hash % 100 < 34;

  return {
    isPresent,
    isNightWindow: false,
    detectionRiskPct: 0,
    statusLabel: isPresent
      ? 'Dzień — rzadka obecność w zaułku'
      : 'Brak dilera w zaułku (najczęściej 18:00–04:00)',
    witnessNote:
      'Szybka wymiana na zapleczu Żabki — brak patroli i kontroli za sam zakup oraz posiadanie.',
  };
}

export function getActiveSubstanceHudBadge(
  sub: StreetSubstanceState | undefined | null
): {
  active: boolean;
  tone: 'red' | 'amber' | 'slate';
  label: string;
  detail: string;
} | null {
  if (!sub) return null;
  if (sub.powderPhaseMinutesLeft > 0 && sub.powderOverdoseActive) {
    return {
      active: true,
      tone: 'red',
      label: '🔴 ⚡ PRZEDAWKOWANIE (Proszek)',
      detail: `Ekstremalne pobudzenie (+55% biegu) · bezpiecznie na ulicy (${Math.ceil(sub.powderPhaseMinutesLeft)} min)`,
    };
  }
  if (sub.powderPhaseMinutesLeft > 0) {
    return {
      active: true,
      tone: 'red',
      label: '🔴 ❄️ Pobudzenie (Proszek)',
      detail: `Szybki bieg (+48%) i podbity kontrast · bezpiecznie na ulicy (${Math.ceil(sub.powderPhaseMinutesLeft)} min)`,
    };
  }
  if (sub.cannabisPhaseMinutesLeft > 0 && sub.cannabisEuphoriaActive) {
    const dose = sub.cannabisSessionGrams ?? 0.5;
    const isHeavy = dose >= 1.5;
    return {
      active: true,
      tone: 'red',
      label: isHeavy ? '🔴 🌿 MOCNA FAZA (Susz)' : '🔴 🌿 Faza (Susz konopny)',
      detail: isHeavy
        ? `Uderzająca faza (${formatGramsPL(dose)}) · lekko rozlany obraz i głęboki chill (${Math.ceil(sub.cannabisPhaseMinutesLeft)} min)`
        : `Euforia, niski stres, spowolniony chód i apetyt (${Math.ceil(sub.cannabisPhaseMinutesLeft)} min)`,
    };
  }
  if (sub.powderComedownMinutesLeft > 0) {
    return {
      active: true,
      tone: 'amber',
      label: '🌫️ Zjazd po proszku',
      detail: `Spadek nastroju i wysoki stres · sen teraz da niewyspanie (${Math.ceil(sub.powderComedownMinutesLeft)} min)`,
    };
  }
  if (sub.wokeUpGroggyAndSad) {
    return {
      active: true,
      tone: 'slate',
      label: '😞 Niewyspany i przygnębiony',
      detail: 'Skutek odsypiania białego proszku — wyśpij się na trzeźwo lub odpocznij.',
    };
  }
  return null;
}

export function getHappinessBadge(
  happinessRaw: number | undefined,
  substances?: Pick<
    StreetSubstanceState,
    'cannabisPhaseMinutesLeft' | 'powderPhaseMinutesLeft' | 'monthsSinceFirstPowderUse'
  > | null,
  arousalLevelRaw?: number
): {
  value: number;
  arousalLevel: number;
  isExcited: boolean;
  emoji: string;
  label: string;
  sublabel: string;
  tone: 'euphoria' | 'good' | 'neutral' | 'sad';
  barClass: string;
  badgeBorderClass: string;
  badgeBgClass: string;
  badgeTextClass: string;
  isSyntheticEuphoria: boolean;
} {
  const info = getHappinessStageInfo(happinessRaw, substances, arousalLevelRaw);
  return {
    value: info.value,
    arousalLevel: info.arousalLevel,
    isExcited: info.isExcited,
    emoji: info.emoji,
    label: info.displayLabel,
    sublabel: info.displaySublabel,
    tone: info.tone,
    barClass: info.barClass,
    badgeBorderClass: info.badgeBorderClass,
    badgeBgClass: info.badgeBgClass,
    badgeTextClass: info.badgeTextClass,
    isSyntheticEuphoria: info.isSyntheticEuphoria,
  };
}
