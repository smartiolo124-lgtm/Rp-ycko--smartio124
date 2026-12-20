import {
  HappinessHistoryEntry,
  HappinessNotice,
  HappinessStageId,
  SaveGame,
  StartingHappinessMood,
  StreetSubstanceState,
} from './types';

export interface HappinessStageSpec {
  id: HappinessStageId;
  min: number;
  max: number;
  emoji: string;
  label: string;
  sublabel: string;
  description: string;
  gameplayEffect: string;
  tone: 'euphoria' | 'good' | 'neutral' | 'sad';
  barClass: string;
  badgeBorderClass: string;
  badgeBgClass: string;
  badgeTextClass: string;
  walkSpeedMultiplier: number;
  workMotivationPct: number;
  facialMoodText: string;
}

export const HAPPINESS_STAGES: HappinessStageSpec[] = [
  {
    id: 'depressive',
    min: 0,
    max: 12,
    emoji: '🖤',
    label: 'Depresja',
    sublabel: 'Głęboki kryzys',
    description: 'Skrajne przygnębienie, brak chęci do działania i ciężkość w codziennych obowiązkach.',
    gameplayEffect: 'Chód -16% wolniejszy · premia motywacyjna w pracy -12%',
    tone: 'sad',
    barClass: 'bg-slate-700 dark:bg-slate-500',
    badgeBorderClass: 'border-slate-500/70 dark:border-slate-600',
    badgeBgClass: 'bg-slate-200/80 dark:bg-slate-900',
    badgeTextClass: 'text-slate-800 dark:text-slate-200',
    walkSpeedMultiplier: 0.84,
    workMotivationPct: -12,
    facialMoodText: 'Pustka i przygnębienie',
  },
  {
    id: 'sad',
    min: 13,
    max: 25,
    emoji: '😔',
    label: 'Smutny',
    sublabel: 'Przygnębiony',
    description: 'Wyraźny spadek nastroju, poczucie zastoju i ponury wyraz twarzy.',
    gameplayEffect: 'Chód -8% wolniejszy · premia motywacyjna w pracy -6%',
    tone: 'sad',
    barClass: 'bg-rose-500',
    badgeBorderClass: 'border-rose-400/60 dark:border-rose-600/60',
    badgeBgClass: 'bg-rose-50 dark:bg-rose-950/75',
    badgeTextClass: 'text-rose-700 dark:text-rose-200',
    walkSpeedMultiplier: 0.92,
    workMotivationPct: -6,
    facialMoodText: 'Ponury wyraz twarzy',
  },
  {
    id: 'moderate',
    min: 26,
    max: 39,
    emoji: '😐',
    label: 'Umiarkowany',
    sublabel: 'Obniżony',
    description: 'Lekki niedosyt i codzienny marazm — brakuje wyraźnego impulsu lub celu.',
    gameplayEffect: 'Tempo zwykłe · premia motywacyjna w pracy -2%',
    tone: 'neutral',
    barClass: 'bg-amber-500',
    badgeBorderClass: 'border-amber-400/60 dark:border-amber-600/60',
    badgeBgClass: 'bg-amber-50 dark:bg-amber-950/65',
    badgeTextClass: 'text-amber-800 dark:text-amber-200',
    walkSpeedMultiplier: 0.97,
    workMotivationPct: -2,
    facialMoodText: 'Zamyślony, lekko spięty',
  },
  {
    id: 'neutral',
    min: 40,
    max: 54,
    emoji: '🙂',
    label: 'Neutralny',
    sublabel: 'Normalny',
    description: 'Stabilny, spokojny stan równowagi emocjonalnej na co dzień.',
    gameplayEffect: 'Standardowe tempo chodu i bazowa wydajność w pracy',
    tone: 'neutral',
    barClass: 'bg-sky-500',
    badgeBorderClass: 'border-slate-300 dark:border-slate-700',
    badgeBgClass: 'bg-slate-100 dark:bg-slate-900',
    badgeTextClass: 'text-slate-700 dark:text-slate-200',
    walkSpeedMultiplier: 1.0,
    workMotivationPct: 0,
    facialMoodText: 'Spokojny, zrównoważony',
  },
  {
    id: 'improved',
    min: 55,
    max: 66,
    emoji: '😊',
    label: 'Poprawiony',
    sublabel: 'Zadowolony',
    description: 'Przyjemny nastrój, poczucie postępu i lekka satysfakcja z efektów działań.',
    gameplayEffect: 'Chód +3% · premia motywacyjna w pracy +3%',
    tone: 'good',
    barClass: 'bg-teal-500',
    badgeBorderClass: 'border-teal-300 dark:border-teal-700/70',
    badgeBgClass: 'bg-teal-50 dark:bg-teal-950/60',
    badgeTextClass: 'text-teal-700 dark:text-teal-200',
    walkSpeedMultiplier: 1.03,
    workMotivationPct: 3,
    facialMoodText: 'Łagodny uśmiech',
  },
  {
    id: 'smiling',
    min: 67,
    max: 78,
    emoji: '😄',
    label: 'Uśmiechnięty',
    sublabel: 'Optymistyczny',
    description: 'Wyraźnie dobry humor, energia społeczna i wyższa efektywność w pracy.',
    gameplayEffect: 'Chód +5% · premia motywacyjna w pracy +6%',
    tone: 'good',
    barClass: 'bg-emerald-500',
    badgeBorderClass: 'border-emerald-300 dark:border-emerald-700/70',
    badgeBgClass: 'bg-emerald-50 dark:bg-emerald-950/65',
    badgeTextClass: 'text-emerald-700 dark:text-emerald-200',
    walkSpeedMultiplier: 1.05,
    workMotivationPct: 6,
    facialMoodText: 'Szczery, pogodny uśmiech',
  },
  {
    id: 'joy',
    min: 79,
    max: 89,
    emoji: '🤩',
    label: 'Radość',
    sublabel: 'Wspaniały humor',
    description: 'Wysoki przypływ endorfin, pewność siebie i wyraźna satysfakcja z życia.',
    gameplayEffect: 'Chód +6% · premia motywacyjna w pracy +9%',
    tone: 'good',
    barClass: 'bg-lime-500',
    badgeBorderClass: 'border-lime-400/70 dark:border-lime-600/70',
    badgeBgClass: 'bg-lime-50 dark:bg-lime-950/65',
    badgeTextClass: 'text-lime-800 dark:text-lime-200',
    walkSpeedMultiplier: 1.06,
    workMotivationPct: 9,
    facialMoodText: 'Promienny uśmiech i błysk w oku',
  },
  {
    id: 'fulfilled',
    min: 90,
    max: 96,
    emoji: '🌟',
    label: 'Pełne szczęście',
    sublabel: 'Spełniony',
    description: 'Poczucie sukcesu, bezpieczeństwa finansowego i pełnej kontroli nad życiem.',
    gameplayEffect: 'Chód +8% · premia motywacyjna w pracy +12%',
    tone: 'euphoria',
    barClass: 'bg-amber-400',
    badgeBorderClass: 'border-amber-400/80 dark:border-amber-500/70',
    badgeBgClass: 'bg-amber-50 dark:bg-amber-950/70',
    badgeTextClass: 'text-amber-800 dark:text-amber-200',
    walkSpeedMultiplier: 1.08,
    workMotivationPct: 12,
    facialMoodText: 'Zadowolony wyraz spełnienia',
  },
  {
    id: 'euphoria',
    min: 97,
    max: 100,
    emoji: '⚡',
    label: 'Euforia',
    sublabel: 'Ekstaza',
    description: 'Szczytowy stan emocjonalny — naturalny po wielkich sukcesach lub sztuczny po używkach.',
    gameplayEffect: 'Chód +10% · premia motywacyjna w pracy +12% (naturalna)',
    tone: 'euphoria',
    barClass: 'bg-fuchsia-500',
    badgeBorderClass: 'border-fuchsia-500/70 dark:border-fuchsia-500/70',
    badgeBgClass: 'bg-fuchsia-50 dark:bg-fuchsia-950/75',
    badgeTextClass: 'text-fuchsia-800 dark:text-fuchsia-200',
    walkSpeedMultiplier: 1.1,
    workMotivationPct: 12,
    facialMoodText: 'Ekstatyczny wyraz twarzy',
  },
];

export const EXCITED_EMOTION_STAGE: HappinessStageSpec = {
  id: 'excited',
  min: 0,
  max: 100,
  emoji: '🔥',
  label: 'Podniecony',
  sublabel: 'Zmysłowe pobudzenie',
  description: 'Silne emocje, przyspieszone tętno i gorąca chemia podczas bliskiego kontaktu.',
  gameplayEffect: 'Chód +5% · charyzma romantyczna i energia w relacjach',
  tone: 'euphoria',
  barClass: 'bg-rose-500',
  badgeBorderClass: 'border-rose-400/85 dark:border-rose-500/80',
  badgeBgClass: 'bg-rose-50 dark:bg-rose-950/75',
  badgeTextClass: 'text-rose-700 dark:text-rose-200',
  walkSpeedMultiplier: 1.05,
  workMotivationPct: 4,
  facialMoodText: 'Zarumieniony, podniecony wzrok',
};

export interface StartingMoodChoiceMeta {
  id: StartingHappinessMood;
  emoji: string;
  title: string;
  subtitle: string;
  initialValue: number | null;
}

export const STARTING_MOOD_OPTIONS: StartingMoodChoiceMeta[] = [
  {
    id: 'random',
    emoji: '🎲',
    title: 'Losowy start',
    subtitle: 'Automatycznie losuje samopoczucie od depresyjnego (10%) po uśmiechniętego (72%)',
    initialValue: null,
  },
  {
    id: 'depressive',
    emoji: '🖤',
    title: 'Depresyjny (10%)',
    subtitle: 'Trudny start: głębokie przygnębienie i walka o poprawę nastroju',
    initialValue: 10,
  },
  {
    id: 'sad',
    emoji: '😔',
    title: 'Smutny (22%)',
    subtitle: 'Obniżony nastrój na początku szkoły średniej',
    initialValue: 22,
  },
  {
    id: 'moderate',
    emoji: '😐',
    title: 'Umiarkowany (35%)',
    subtitle: 'Przeciętny nastrój — szukasz celu i motywacji',
    initialValue: 35,
  },
  {
    id: 'neutral',
    emoji: '🙂',
    title: 'Neutralny (48%)',
    subtitle: 'Spokojna równowaga emocjonalna i otwarta głowa',
    initialValue: 48,
  },
  {
    id: 'improved',
    emoji: '😊',
    title: 'Lepszy nastrój (59%)',
    subtitle: 'Dobra energia i pozytywne nastawienie do startu',
    initialValue: 59,
  },
  {
    id: 'smiling',
    emoji: '😄',
    title: 'Uśmiechnięty (72%)',
    subtitle: 'Świetny humor, optymizm i motywacja do działania',
    initialValue: 72,
  },
];

export function resolveStartingHappiness(choice: StartingHappinessMood = 'random'): {
  value: number;
  resolvedStageId: HappinessStageId;
} {
  if (choice === 'depressive') return { value: 10, resolvedStageId: 'depressive' };
  if (choice === 'sad') return { value: 22, resolvedStageId: 'sad' };
  if (choice === 'moderate') return { value: 35, resolvedStageId: 'moderate' };
  if (choice === 'neutral') return { value: 48, resolvedStageId: 'neutral' };
  if (choice === 'improved') return { value: 59, resolvedStageId: 'improved' };
  if (choice === 'smiling') return { value: 72, resolvedStageId: 'smiling' };
  const pool: Array<{ value: number; id: HappinessStageId }> = [
    { value: 10, id: 'depressive' },
    { value: 22, id: 'sad' },
    { value: 35, id: 'moderate' },
    { value: 48, id: 'neutral' },
    { value: 59, id: 'improved' },
    { value: 72, id: 'smiling' },
  ];
  const pick = pool[Math.floor(Math.random() * pool.length)];
  return { value: pick.value, resolvedStageId: pick.id };
}

export interface ResolvedHappinessInfo extends HappinessStageSpec {
  value: number;
  arousalLevel: number;
  isExcited: boolean;
  isSyntheticEuphoria: boolean;
  displayLabel: string;
  displaySublabel: string;
}

export function getHappinessStageInfo(
  happinessRaw: number | undefined,
  substances?: Pick<
    StreetSubstanceState,
    'cannabisPhaseMinutesLeft' | 'powderPhaseMinutesLeft' | 'monthsSinceFirstPowderUse'
  > | null,
  arousalLevelRaw?: number
): ResolvedHappinessInfo {
  const value = Math.max(
    0,
    Math.min(100, Math.round(typeof happinessRaw === 'number' && Number.isFinite(happinessRaw) ? happinessRaw : 35))
  );
  const arousalLevel = Math.max(
    0,
    Math.min(100, Math.round(typeof arousalLevelRaw === 'number' && Number.isFinite(arousalLevelRaw) ? arousalLevelRaw : 0))
  );
  const baseSpec =
    HAPPINESS_STAGES.find((s) => value >= s.min && value <= s.max) ||
    HAPPINESS_STAGES[HAPPINESS_STAGES.length - 1];

  const activeSubstanceHigh = Boolean(
    substances &&
      ((substances.cannabisPhaseMinutesLeft || 0) > 0 || (substances.powderPhaseMinutesLeft || 0) > 0)
  );
  const isSyntheticEuphoria = activeSubstanceHigh && value >= 90;
  const isExcited = !isSyntheticEuphoria && arousalLevel >= 35;
  const spec = isExcited ? EXCITED_EMOTION_STAGE : baseSpec;

  return {
    ...spec,
    value,
    arousalLevel,
    isExcited,
    isSyntheticEuphoria,
    displayLabel: isSyntheticEuphoria ? 'Sztuczna euforia' : spec.label,
    displaySublabel: isSyntheticEuphoria
      ? 'efekt używek'
      : isExcited
        ? arousalLevel >= 75
          ? 'Silne podniecenie'
          : 'Pobudzenie romantyczne'
        : spec.sublabel,
  };
}

export function markMeaningfulActivity(state: SaveGame): SaveGame {
  return {
    ...state,
    idleDaysCount: 0,
    lastMeaningfulActivityDate: state.currentDate,
  };
}

export interface ApplyHappinessOptions {
  notify?: boolean;
  skipLog?: boolean;
  synthetic?: boolean;
  forceExactValue?: number;
  markActive?: boolean;
}

export function applyHappinessDelta(
  state: SaveGame,
  rawDelta: number,
  reason: string,
  options?: ApplyHappinessOptions
): SaveGame {
  const prevValue = Math.max(
    0,
    Math.min(100, Math.round(typeof state.happiness === 'number' ? state.happiness : 35))
  );

  const sub = state.substances;
  const isSubstancePhase = Boolean(
    options?.synthetic ||
      (sub && ((sub.cannabisPhaseMinutesLeft || 0) > 0 || (sub.powderPhaseMinutesLeft || 0) > 0))
  );
  const hasFourMonthAddiction = Boolean(sub && (sub.monthsSinceFirstPowderUse || 0) >= 4);

  let effectiveDelta = rawDelta;
  if (hasFourMonthAddiction && !isSubstancePhase && effectiveDelta > 0) {
    // Chronic 4+ month stimulant use dampens natural sober dopamine recovery
    effectiveDelta = Math.max(1, Math.round(effectiveDelta * 0.55));
  }

  let targetValue =
    typeof options?.forceExactValue === 'number'
      ? Math.max(0, Math.min(100, Math.round(options.forceExactValue)))
      : Math.max(0, Math.min(100, Math.round(prevValue + effectiveDelta)));

  if (
    typeof options?.forceExactValue !== 'number' &&
    hasFourMonthAddiction &&
    !isSubstancePhase &&
    effectiveDelta > 0
  ) {
    // Sober cap stays slightly restrained under deep stimulant tolerance unless major breakthrough
    const softCap = effectiveDelta >= 15 ? 82 : 72;
    if (prevValue < softCap && targetValue > softCap) {
      targetValue = softCap;
    }
  }

  const actualDelta = targetValue - prevValue;
  const info = getHappinessStageInfo(targetValue, sub);

  let nextHistory: HappinessHistoryEntry[] = Array.isArray(state.happinessHistory)
    ? state.happinessHistory
    : [];

  if (!options?.skipLog && (Math.abs(actualDelta) >= 2 || options?.forceExactValue !== undefined)) {
    const entry: HappinessHistoryEntry = {
      id: `hap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      date: state.currentDate,
      delta: actualDelta,
      newValue: targetValue,
      stageLabel: info.displayLabel,
      stageEmoji: info.emoji,
      reason,
      synthetic: isSubstancePhase && targetValue >= 88,
    };
    nextHistory = [entry, ...nextHistory].slice(0, 20);
  }

  let nextNotice: HappinessNotice | null | undefined = state.lastHappinessNotice;
  if (options?.notify !== false && (Math.abs(actualDelta) >= 3 || (isSubstancePhase && targetValue >= 95))) {
    nextNotice = {
      id: `hn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      delta: actualDelta,
      newValue: targetValue,
      stageEmoji: info.emoji,
      stageLabel: info.displayLabel,
      reason,
      date: state.currentDate,
      tone:
        isSubstancePhase && targetValue >= 90
          ? 'synthetic'
          : actualDelta >= 0
            ? 'positive'
            : 'negative',
    };
  }

  return {
    ...state,
    happiness: targetValue,
    happinessStageLabel: info.displayLabel,
    happinessHistory: nextHistory,
    lastHappinessNotice: nextNotice,
    ...(options?.markActive
      ? {
          idleDaysCount: 0,
          lastMeaningfulActivityDate: state.currentDate,
        }
      : {}),
  };
}
