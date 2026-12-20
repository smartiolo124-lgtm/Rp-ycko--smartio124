import { AddictionSourceKey, AddictionState, SaveGame } from './types';

function clampNum(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.round(v * 10) / 10;
}

export function createInitialAddictionState(): AddictionState {
  return {
    level: 0,
    casinoPoints: 0,
    alcoholPoints: 0,
    nicotinePoints: 0,
    substancesPoints: 0,
    recentCasinoRoundsWindow: 0,
    recentAlcoholDrinksWindow: 0,
    recentNicotineUsesWindow: 0,
    recentSubstanceUsesWindow: 0,
    lastActivityDate: null,
    lastSource: null,
  };
}

export function getAddictionState(
  state?: Pick<SaveGame, 'addiction' | 'addictionLevel'> | null
): AddictionState {
  const base = createInitialAddictionState();
  const raw = state?.addiction;
  const fallbackLevel =
    typeof state?.addictionLevel === 'number' && Number.isFinite(state.addictionLevel)
      ? clampNum(round1(state.addictionLevel), 0, 100)
      : 0;
  if (!raw || typeof raw !== 'object') {
    return {
      ...base,
      level: fallbackLevel,
    };
  }
  const level =
    typeof raw.level === 'number' && Number.isFinite(raw.level)
      ? clampNum(round1(raw.level), 0, 100)
      : fallbackLevel;

  return {
    level,
    casinoPoints: clampNum(round1(Number(raw.casinoPoints) || 0), 0, 100),
    alcoholPoints: clampNum(round1(Number(raw.alcoholPoints) || 0), 0, 100),
    nicotinePoints: clampNum(round1(Number(raw.nicotinePoints) || 0), 0, 100),
    substancesPoints: clampNum(round1(Number(raw.substancesPoints) || 0), 0, 100),
    recentCasinoRoundsWindow: Math.max(0, Math.floor(Number(raw.recentCasinoRoundsWindow) || 0)),
    recentAlcoholDrinksWindow: Math.max(0, Math.floor(Number(raw.recentAlcoholDrinksWindow) || 0)),
    recentNicotineUsesWindow: Math.max(0, Math.floor(Number(raw.recentNicotineUsesWindow) || 0)),
    recentSubstanceUsesWindow: Math.max(0, Math.floor(Number(raw.recentSubstanceUsesWindow) || 0)),
    lastActivityDate: typeof raw.lastActivityDate === 'string' ? raw.lastActivityDate : null,
    lastSource: raw.lastSource ?? null,
  };
}

export type AddictionStage = 'clean' | 'habit' | 'mild' | 'strong' | 'critical';

export interface AddictionSourceEntry {
  key: AddictionSourceKey;
  label: string;
  icon: string;
  points: number;
}

export interface AddictionBadgeInfo {
  level: number;
  exactLevel: number;
  isAddicted: boolean;
  stage: AddictionStage;
  emoji: string;
  label: string;
  shortLabel: string;
  hintTitle: string;
  hintText: string;
  barClass: string;
  pointerColorClass: string;
  textClass: string;
  badgeBorderClass: string;
  badgeBgClass: string;
  topSources: AddictionSourceEntry[];
}

export function getAddictionBadgeInfo(
  stateOrLevel?: Pick<SaveGame, 'addiction' | 'addictionLevel'> | number | null
): AddictionBadgeInfo {
  const addState =
    typeof stateOrLevel === 'number'
      ? { ...createInitialAddictionState(), level: clampNum(round1(stateOrLevel), 0, 100) }
      : getAddictionState(stateOrLevel);

  const exactLevel = clampNum(round1(addState.level), 0, 100);
  const level = Math.round(exactLevel);
  const isAddicted = exactLevel >= 0.5;

  const sources: AddictionSourceEntry[] = [
    { key: 'casino' as const, label: 'Kasyno i hazard', icon: '🎰', points: Math.round(addState.casinoPoints) },
    { key: 'alcohol' as const, label: 'Alkohol', icon: '🍺', points: Math.round(addState.alcoholPoints) },
    { key: 'nicotine' as const, label: 'Papierosy / E-papieros', icon: '🚬', points: Math.round(addState.nicotinePoints) },
    { key: 'substances' as const, label: 'Używki uliczne', icon: '🧪', points: Math.round(addState.substancesPoints) },
  ]
    .filter((s) => s.points > 0)
    .sort((a, b) => b.points - a.points);

  if (!isAddicted) {
    return {
      level: 0,
      exactLevel: 0,
      isAddicted: false,
      stage: 'clean',
      emoji: '🛡️',
      label: 'Brak uzależnienia',
      shortLabel: 'Brak (0%)',
      hintTitle: 'Wskazówka',
      hintText:
        'Postać nie jest uzależniona. Unikaj częstej gry w kasynie, picia alkoholu, palenia oraz używek, aby wskazówka pozostała na początku paska.',
      barClass: 'bg-emerald-500',
      pointerColorClass: 'bg-emerald-500 border-white dark:border-slate-900',
      textClass: 'text-emerald-600 dark:text-emerald-400',
      badgeBorderClass: 'border-emerald-300/80 dark:border-emerald-800/70',
      badgeBgClass: 'bg-emerald-50/75 dark:bg-emerald-950/30',
      topSources: [],
    };
  }

  if (exactLevel < 20) {
    return {
      level,
      exactLevel,
      isAddicted: true,
      stage: 'habit',
      emoji: '⚠️',
      label: 'Pierwsze nawyki',
      shortLabel: `Nawyki (${level}%)`,
      hintTitle: 'Wczesny sygnał',
      hintText:
        'Wskazówka drgnęła — zaczynają kształtować się nawyki. Ogranicz kasyno, alkohol lub używki, zanim rozwinie się pełny nałóg.',
      barClass: 'bg-lime-500',
      pointerColorClass: 'bg-lime-500 border-white dark:border-slate-900',
      textClass: 'text-lime-700 dark:text-lime-400',
      badgeBorderClass: 'border-lime-300/80 dark:border-lime-800/70',
      badgeBgClass: 'bg-lime-50/75 dark:bg-lime-950/30',
      topSources: sources,
    };
  }

  if (exactLevel < 45) {
    return {
      level,
      exactLevel,
      isAddicted: true,
      stage: 'mild',
      emoji: '🔶',
      label: 'Umiarkowane uzależnienie',
      shortLabel: `Uzależnienie (${level}%)`,
      hintTitle: 'Narastający nałóg',
      hintText:
        'Postać coraz częściej sięga po ryzykowne bodźce. Zrób przerwę — każdy dzień abstynencji powoli cofa wskazówkę.',
      barClass: 'bg-amber-500',
      pointerColorClass: 'bg-amber-500 border-white dark:border-slate-900',
      textClass: 'text-amber-700 dark:text-amber-400',
      badgeBorderClass: 'border-amber-300/80 dark:border-amber-800/70',
      badgeBgClass: 'bg-amber-50/75 dark:bg-amber-950/30',
      topSources: sources,
    };
  }

  if (exactLevel < 70) {
    return {
      level,
      exactLevel,
      isAddicted: true,
      stage: 'strong',
      emoji: '🟠',
      label: 'Silne uzależnienie',
      shortLabel: `Silny nałóg (${level}%)`,
      hintTitle: 'Poważny problem',
      hintText:
        'Silny nałóg obciąża psychikę i finanse postaci. Zalecana dłuższa abstynencja albo terapia detoksykacyjna w Szpitalu Miejskim.',
      barClass: 'bg-orange-500',
      pointerColorClass: 'bg-orange-500 border-white dark:border-slate-900',
      textClass: 'text-orange-700 dark:text-orange-400',
      badgeBorderClass: 'border-orange-300/80 dark:border-orange-800/70',
      badgeBgClass: 'bg-orange-50/75 dark:bg-orange-950/30',
      topSources: sources,
    };
  }

  return {
    level,
    exactLevel,
    isAddicted: true,
    stage: 'critical',
    emoji: '🚨',
    label: 'Krytyczny nałóg',
    shortLabel: `Krytyczny (${level}%)`,
    hintTitle: 'Alarm uzależnienia',
    hintText:
      'Skrajne uzależnienie! Koniecznie udaj się na Pełny Detoks Kliniczny w Szpitalu Miejskim i odstaw hazard oraz używki.',
    barClass: 'bg-rose-600',
    pointerColorClass: 'bg-rose-600 border-white dark:border-slate-900',
    textClass: 'text-rose-700 dark:text-rose-400',
    badgeBorderClass: 'border-rose-400/80 dark:border-rose-800/80',
    badgeBgClass: 'bg-rose-50/80 dark:bg-rose-950/35',
    topSources: sources,
  };
}

export function applyAddictionTrigger(
  state: SaveGame,
  source: AddictionSourceKey,
  options?: {
    stakePln?: number;
    intoxDelta?: number;
    doseGrams?: number;
    isOverdose?: boolean;
    isHardSubstance?: boolean;
    multiplier?: number;
    minJumpLevel?: number;
  }
): { nextState: SaveGame; levelDelta: number; crossedThreshold: number | null } {
  const prev = getAddictionState(state);
  const sameDay = prev.lastActivityDate === state.currentDate;
  const mult = options?.multiplier ?? 1;

  let casinoWin = sameDay ? prev.recentCasinoRoundsWindow : 0;
  let alcoholWin = sameDay ? prev.recentAlcoholDrinksWindow : 0;
  let nicotineWin = sameDay ? prev.recentNicotineUsesWindow : 0;
  let substanceWin = sameDay ? prev.recentSubstanceUsesWindow : 0;

  let levelDelta = 0;
  let categoryDelta = 0;

  if (source === 'casino') {
    casinoWin += 1;
    const stake = Math.max(0, options?.stakePln ?? 50);
    const stakeFactor = stake >= 5000 ? 2.1 : stake >= 1000 ? 1.55 : stake >= 300 ? 1.2 : 1.0;
    const isHeavyStreak = casinoWin >= 4 || prev.casinoPoints >= 15 || (state.casinoRounds || 0) >= 20;
    const base = isHeavyStreak ? 1.5 : casinoWin >= 2 ? 0.85 : 0.45;
    levelDelta = round1(base * stakeFactor * mult);
    categoryDelta = round1(levelDelta * 1.35);
  } else if (source === 'alcohol') {
    alcoholWin += 1;
    const intox = Math.max(10, options?.intoxDelta ?? 18);
    const strengthFactor = intox >= 50 ? 2.2 : intox >= 26 ? 1.4 : 1.0;
    const streakFactor = alcoholWin >= 2 || prev.alcoholPoints >= 18 ? 1.45 : 1.0;
    levelDelta = round1(1.8 * strengthFactor * streakFactor * mult);
    categoryDelta = round1(levelDelta * 1.35);
  } else if (source === 'nicotine') {
    nicotineWin += 1;
    const streakFactor = nicotineWin >= 3 || prev.nicotinePoints >= 18 ? 1.55 : nicotineWin >= 2 ? 1.25 : 1.0;
    levelDelta = round1(1.6 * streakFactor * mult);
    categoryDelta = round1(levelDelta * 1.4);
  } else {
    substanceWin += 1;
    const dose = Math.max(0.2, options?.doseGrams ?? 0.5);
    const isHard = Boolean(options?.isHardSubstance);
    const overdoseMult = options?.isOverdose ? 1.65 : 1.0;
    const base = isHard ? 5.5 + Math.min(4, dose * 1.8) : 2.6 + Math.min(3, dose * 1.1);
    const streakFactor = substanceWin >= 2 || prev.substancesPoints >= 20 ? 1.3 : 1.0;
    levelDelta = round1(base * overdoseMult * streakFactor * mult);
    categoryDelta = round1(levelDelta * 1.35);
  }

  const rawNextLevel = clampNum(round1(prev.level + levelDelta), 0, 100);
  const jumpFloor =
    typeof options?.minJumpLevel === 'number' && Number.isFinite(options.minJumpLevel)
      ? clampNum(round1(options.minJumpLevel), 0, 100)
      : 0;
  const nextLevel = Math.max(rawNextLevel, jumpFloor);
  const actualLevelDelta = round1(nextLevel - prev.level);
  const minCategoryFloor = source === 'substances' && jumpFloor > 0 ? clampNum(round1(jumpFloor + 6), 0, 100) : 0;

  const nextAddiction: AddictionState = {
    level: nextLevel,
    casinoPoints:
      source === 'casino'
        ? clampNum(round1(prev.casinoPoints + categoryDelta), 0, 100)
        : prev.casinoPoints,
    alcoholPoints:
      source === 'alcohol'
        ? clampNum(round1(prev.alcoholPoints + categoryDelta), 0, 100)
        : prev.alcoholPoints,
    nicotinePoints:
      source === 'nicotine'
        ? clampNum(round1(prev.nicotinePoints + categoryDelta), 0, 100)
        : prev.nicotinePoints,
    substancesPoints:
      source === 'substances'
        ? Math.max(clampNum(round1(prev.substancesPoints + categoryDelta), 0, 100), minCategoryFloor)
        : prev.substancesPoints,
    recentCasinoRoundsWindow: casinoWin,
    recentAlcoholDrinksWindow: alcoholWin,
    recentNicotineUsesWindow: nicotineWin,
    recentSubstanceUsesWindow: substanceWin,
    lastActivityDate: state.currentDate,
    lastSource: source,
  };

  let crossedThreshold: number | null = null;
  for (const t of [20, 45, 70]) {
    if (prev.level < t && nextLevel >= t) {
      crossedThreshold = t;
    }
  }

  return {
    nextState: {
      ...state,
      addictionLevel: nextLevel,
      addiction: nextAddiction,
    },
    levelDelta: actualLevelDelta,
    crossedThreshold,
  };
}

export function tickAddictionDailyRecovery(
  state: SaveGame,
  prevDate: string
): SaveGame {
  const prev = getAddictionState(state);
  const hadTriggerOnPrevDay = prev.lastActivityDate === prevDate;
  const baseDecay = hadTriggerOnPrevDay ? 0 : prev.level >= 45 ? 0.9 : 1.5;
  const catDecay = hadTriggerOnPrevDay ? 0 : 1.5;

  const nextLevel = clampNum(round1(prev.level - baseDecay), 0, 100);
  const nextAddiction: AddictionState = {
    ...prev,
    level: nextLevel,
    casinoPoints: clampNum(round1(prev.casinoPoints - catDecay), 0, 100),
    alcoholPoints: clampNum(round1(prev.alcoholPoints - catDecay), 0, 100),
    nicotinePoints: clampNum(round1(prev.nicotinePoints - catDecay), 0, 100),
    substancesPoints: clampNum(round1(prev.substancesPoints - catDecay), 0, 100),
    recentCasinoRoundsWindow: 0,
    recentAlcoholDrinksWindow: 0,
    recentNicotineUsesWindow: 0,
    recentSubstanceUsesWindow: 0,
    lastSource: nextLevel < prev.level ? 'recovery' : prev.lastSource,
  };

  return {
    ...state,
    addictionLevel: nextLevel,
    addiction: nextAddiction,
  };
}

export function applyDetoxToAddiction(
  state: SaveGame,
  reductionAmount = 45
): SaveGame {
  const prev = getAddictionState(state);
  const nextLevel = clampNum(round1(prev.level - reductionAmount), 0, 100);
  const nextAddiction: AddictionState = {
    level: nextLevel,
    casinoPoints: clampNum(round1(prev.casinoPoints * 0.45 - 8), 0, 100),
    alcoholPoints: clampNum(round1(prev.alcoholPoints * 0.45 - 8), 0, 100),
    nicotinePoints: clampNum(round1(prev.nicotinePoints * 0.45 - 8), 0, 100),
    substancesPoints: clampNum(round1(prev.substancesPoints * 0.4 - 10), 0, 100),
    recentCasinoRoundsWindow: 0,
    recentAlcoholDrinksWindow: 0,
    recentNicotineUsesWindow: 0,
    recentSubstanceUsesWindow: 0,
    lastActivityDate: prev.lastActivityDate,
    lastSource: 'recovery',
  };

  return {
    ...state,
    addictionLevel: nextLevel,
    addiction: nextAddiction,
  };
}

export function applyTherapyToAddiction(
  state: SaveGame,
  reductionAmount = 4
): SaveGame {
  const prev = getAddictionState(state);
  if (prev.level <= 0) return state;
  const nextLevel = clampNum(round1(prev.level - reductionAmount), 0, 100);
  const ratio = prev.level > 0 ? nextLevel / prev.level : 0;
  const nextAddiction: AddictionState = {
    ...prev,
    level: nextLevel,
    casinoPoints: clampNum(round1(prev.casinoPoints * ratio), 0, 100),
    alcoholPoints: clampNum(round1(prev.alcoholPoints * ratio), 0, 100),
    nicotinePoints: clampNum(round1(prev.nicotinePoints * ratio), 0, 100),
    substancesPoints: clampNum(round1(prev.substancesPoints * ratio), 0, 100),
    lastSource: 'recovery',
  };

  return {
    ...state,
    addictionLevel: nextLevel,
    addiction: nextAddiction,
  };
}
