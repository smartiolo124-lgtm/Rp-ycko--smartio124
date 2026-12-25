import { formatPLN } from './catalog';
import { getZabkaItemById } from './realEstate';
import { JobOffer, SaveGame } from './types';

export type EducationTierId =
  | 'podstawowe'
  | 'w_trakcie'
  | 'zawodowe'
  | 'srednie'
  | 'policealne'
  | 'wyzsze';

export interface PlayerEducationProfile {
  tierId: EducationTierId;
  rank: number; // 0..5
  label: string;
  shortLabel: string;
  diplomaCount: number;
  inSchool: boolean;
  graduatedHighSchool: boolean;
}

export const EDUCATION_RANK_LABELS: Record<number, string> = {
  0: 'Podstawowe',
  1: 'W trakcie szkoły',
  2: 'Zawodowe / Branżowe',
  3: 'Średnie / Technikum / Matura',
  4: 'Policealne / Kierunkowe',
  5: 'Wyższe / Eksperckie',
};

export function getPlayerEducationProfile(save: SaveGame): PlayerEducationProfile {
  const diplomas = Array.isArray(save.schoolDiplomas) ? save.schoolDiplomas : [];
  const diplomaCount = diplomas.length;
  const gradHs = Boolean(save.graduatedHighSchool);
  const inSchool = Boolean(save.inSchool);
  const know = typeof save.knowledge === 'number' ? save.knowledge : 0;

  const hasHigher = diplomas.some((d) => {
    const text = `${d?.graduationTitle ?? ''} ${d?.schoolName ?? ''} ${d?.trackLabel ?? ''}`.toLowerCase();
    return text.includes('licencjat') || text.includes('magister') || text.includes('inżynier') || text.includes('wyższe');
  });
  const hasPolicealne = diplomas.some((d) => {
    const text = `${d?.graduationTitle ?? ''} ${d?.schoolName ?? ''} ${d?.trackLabel ?? ''}`.toLowerCase();
    return text.includes('policealn') || text.includes('specjalist');
  });
  const hasTechnikOrMatura =
    gradHs ||
    diplomas.some((d) => {
      const text = `${d?.graduationTitle ?? ''} ${d?.schoolName ?? ''} ${d?.trackLabel ?? ''}`.toLowerCase();
      return text.includes('technik') || text.includes('matura') || text.includes('dojrzałości') || text.includes('liceum');
    });
  const hasVocational = diplomas.some((d) => {
    const text = `${d?.graduationTitle ?? ''} ${d?.schoolName ?? ''} ${d?.trackLabel ?? ''}`.toLowerCase();
    return text.includes('zawodow') || text.includes('branżow');
  });

  if (hasHigher || (hasTechnikOrMatura && know >= 82 && diplomaCount >= 2)) {
    return {
      tierId: 'wyzsze',
      rank: 5,
      label: 'Wyższe / Eksperckie',
      shortLabel: 'Wyższe',
      diplomaCount,
      inSchool,
      graduatedHighSchool: gradHs,
    };
  }
  if (hasPolicealne || (hasTechnikOrMatura && know >= 72)) {
    return {
      tierId: 'policealne',
      rank: 4,
      label: 'Policealne / Kierunkowe',
      shortLabel: 'Policealne',
      diplomaCount,
      inSchool,
      graduatedHighSchool: gradHs,
    };
  }
  if (hasTechnikOrMatura) {
    return {
      tierId: 'srednie',
      rank: 3,
      label: 'Średnie / Technikum / Matura',
      shortLabel: 'Średnie',
      diplomaCount,
      inSchool,
      graduatedHighSchool: gradHs,
    };
  }
  if (hasVocational) {
    return {
      tierId: 'zawodowe',
      rank: 2,
      label: 'Zasadnicze zawodowe / Branżowe',
      shortLabel: 'Zawodowe',
      diplomaCount,
      inSchool,
      graduatedHighSchool: gradHs,
    };
  }
  if (inSchool) {
    return {
      tierId: 'w_trakcie',
      rank: 1,
      label: 'W trakcie szkoły średniej / branżowej',
      shortLabel: 'Uczeń',
      diplomaCount,
      inSchool,
      graduatedHighSchool: gradHs,
    };
  }
  // Allow experienced self-taught adults without a saved diploma to count modestly
  if (know >= 85) {
    return {
      tierId: 'srednie',
      rank: 3,
      label: 'Średnie (samokształcenie)',
      shortLabel: 'Średnie*',
      diplomaCount,
      inSchool,
      graduatedHighSchool: gradHs,
    };
  }
  return {
    tierId: 'podstawowe',
    rank: 0,
    label: 'Podstawowe',
    shortLabel: 'Podstawowe',
    diplomaCount,
    inSchool,
    graduatedHighSchool: gradHs,
  };
}

export interface PlayerExperienceProfile {
  totalMonths: number;
  sameJobMonths: number;
  completedMinigames: number;
  historyCount: number;
  experienceScore: number; // 0..100
  label: string;
}

export function getPlayerExperienceProfile(
  save: SaveGame,
  job?: Pick<JobOffer, 'id'>
): PlayerExperienceProfile {
  const totalMonths = Math.max(0, Math.floor(save.monthsWorkedTotal || 0));
  const sameJobMonths =
    job && save.currentJobId === job.id ? Math.max(0, Math.floor(save.monthsWorkedCurrentJob || 0)) : 0;
  const completedMinigames = Math.max(0, Math.floor(save.completedWorkMinigames || 0));
  const historyCount = Array.isArray(save.careerHistory) ? save.careerHistory.length : 0;

  // Also count interactive shifts (Żabka / InPost) as practical work experience!
  const zabkaShifts = Math.max(0, Math.floor(save.interactiveJobs?.zabka?.totalShiftsCompleted || 0));
  const inpostShifts = Math.max(0, Math.floor((save.interactiveJobs?.inpost?.totalParcelsDelivered || 0) / 15));
  const effectiveMonths =
    totalMonths + Math.floor((zabkaShifts + inpostShifts) / 6) + Math.floor(completedMinigames / 12);

  const experienceScore = Math.min(
    100,
    Math.round(effectiveMonths * 4.5 + historyCount * 5 + sameJobMonths * 3)
  );

  let label = 'Brak doświadczenia';
  if (effectiveMonths >= 36) label = `Weteran (${effectiveMonths} mies.)`;
  else if (effectiveMonths >= 18) label = `Doświadczony (${effectiveMonths} mies.)`;
  else if (effectiveMonths >= 6) label = `Średnie (${effectiveMonths} mies.)`;
  else if (effectiveMonths >= 1 || completedMinigames > 0) label = `Początkujący (${effectiveMonths} mies.)`;

  return {
    totalMonths: effectiveMonths,
    sameJobMonths,
    completedMinigames,
    historyCount,
    experienceScore,
    label,
  };
}

export function getInferredMinEducationRank(job: JobOffer): number {
  if (typeof job.minEducationRank === 'number') return job.minEducationRank;
  if (job.category === 'dorywcza') return 0;
  if (job.grossMonthly >= 14000) return 4;
  if (job.grossMonthly >= 9500) return 3;
  if (job.grossMonthly >= 6200) return 2;
  return 0;
}

export function getInferredMinExperienceMonths(job: JobOffer): number {
  if (typeof job.minExperienceMonths === 'number') return job.minExperienceMonths;
  if (job.category === 'dorywcza') return 0;
  if (job.grossMonthly >= 16000) return 18;
  if (job.grossMonthly >= 11000) return 9;
  if (job.grossMonthly >= 7500) return 4;
  return 0;
}

export interface HiringFactor {
  key: 'energy' | 'experience' | 'education' | 'knowledge';
  label: string;
  value: string;
  impact: 'bonus' | 'ok' | 'warn' | 'block';
  note: string;
}

export interface JobHiringEvaluation {
  canApply: boolean;
  /** True when the candidate passes hiring check outright (energy, education, experience & score). */
  willBeHired: boolean;
  hiringScorePct: number; // 0..100
  education: PlayerEducationProfile;
  experience: PlayerExperienceProfile;
  requiredEducationRank: number;
  requiredEducationLabel: string;
  requiredExperienceMonths: number;
  factors: HiringFactor[];
  blockReason?: string;
  summaryHint: string;
}

export function evaluateJobHiring(save: SaveGame, job: JobOffer): JobHiringEvaluation {
  const education = getPlayerEducationProfile(save);
  const experience = getPlayerExperienceProfile(save, job);
  const energy = Math.max(0, Math.min(100, Math.round(save.energy ?? 0)));
  const knowledge = Math.max(0, Math.round(save.knowledge ?? 0));

  const requiredEducationRank = getInferredMinEducationRank(job);
  const requiredEducationLabel = EDUCATION_RANK_LABELS[requiredEducationRank] ?? 'Podstawowe';
  const requiredExperienceMonths = getInferredMinExperienceMonths(job);

  const factors: HiringFactor[] = [];
  let score = 64; // Base fair interview score
  let blockReason: string | undefined;

  // 1. ENERGY (Energia)
  if (energy < 18) {
    factors.push({
      key: 'energy',
      label: 'Energia',
      value: `${energy}%`,
      impact: 'block',
      note: 'Skrajne przemęczenie — pracodawca odsyła Cię do domu.',
    });
    score -= 35;
    blockReason = `😴 Za niska Energia (${energy}%). Pracodawca widzi skrajne zmęczenie — odpocznij (min. 18%), zanim pójdziesz na rozmowę.`;
  } else if (energy < 35) {
    factors.push({
      key: 'energy',
      label: 'Energia',
      value: `${energy}%`,
      impact: 'warn',
      note: 'Wyglądasz na zmęczonego (-18 pkt do oceny rozmowy).',
    });
    score -= 18;
  } else if (energy >= 70) {
    factors.push({
      key: 'energy',
      label: 'Energia',
      value: `${energy}%`,
      impact: 'bonus',
      note: 'Wysoka energia i świetne pierwsze wrażenie (+12 pkt).',
    });
    score += 12;
  } else {
    factors.push({
      key: 'energy',
      label: 'Energia',
      value: `${energy}%`,
      impact: 'ok',
      note: 'Wystarczająca energia na rozmowę i start pracy.',
    });
    score += 3;
  }

  // 2. EDUCATION (Wykształcenie)
  if (education.rank < requiredEducationRank) {
    const gap = requiredEducationRank - education.rank;
    // Hard block if missing 2+ tiers on high-paid jobs, or soft-block unless knowledge compensates on 1 tier
    const knowledgeCompensates = gap === 1 && knowledge >= Math.min(95, job.minKnowledge + 12);
    if (!knowledgeCompensates && gap >= 2) {
      factors.push({
        key: 'education',
        label: 'Wykształcenie',
        value: education.shortLabel,
        impact: 'block',
        note: `Wymagane min. ${requiredEducationLabel}.`,
      });
      score -= 32;
      if (!blockReason) {
        blockReason = `🎓 Brak wymaganego wykształcenia: masz „${education.label}”, a stanowisko wymaga min. „${requiredEducationLabel}” (ukończ szkołę lub zdobądź wiedzę).`;
      }
    } else if (!knowledgeCompensates) {
      factors.push({
        key: 'education',
        label: 'Wykształcenie',
        value: education.shortLabel,
        impact: 'warn',
        note: `Preferowane: ${requiredEducationLabel} (-14 pkt).`,
      });
      score -= 14;
    } else {
      factors.push({
        key: 'education',
        label: 'Wykształcenie',
        value: `${education.shortLabel} (nadrobione wiedzą)`,
        impact: 'ok',
        note: `Wysoka wiedza rekompensuje brak „${requiredEducationLabel}”.`,
      });
    }
  } else if (education.rank > requiredEducationRank) {
    factors.push({
      key: 'education',
      label: 'Wykształcenie',
      value: education.shortLabel,
      impact: 'bonus',
      note: `Powyżej wymagań (${requiredEducationLabel}) (+10 pkt).`,
    });
    score += 10;
  } else {
    factors.push({
      key: 'education',
      label: 'Wykształcenie',
      value: education.shortLabel,
      impact: 'ok',
      note: 'Spełniasz wymagania wykształcenia.',
    });
    score += 4;
  }

  // 3. EXPERIENCE (Doświadczenie)
  if (requiredExperienceMonths > 0 && experience.totalMonths < requiredExperienceMonths) {
    const missing = requiredExperienceMonths - experience.totalMonths;
    factors.push({
      key: 'experience',
      label: 'Doświadczenie',
      value: `${experience.totalMonths} mies.`,
      impact: 'warn',
      note: `Zalecane min. ${requiredExperienceMonths} mies. (brakuje ${missing} mies., -${Math.min(24, missing * 2)} pkt).`,
    });
    score -= Math.min(24, missing * 2);
  } else if (experience.totalMonths >= Math.max(3, requiredExperienceMonths + 3)) {
    factors.push({
      key: 'experience',
      label: 'Doświadczenie',
      value: `${experience.totalMonths} mies.`,
      impact: 'bonus',
      note: 'Bogaty staż pracy zwiększa szansę i stawkę (+14 pkt).',
    });
    score += 14;
  } else {
    factors.push({
      key: 'experience',
      label: 'Doświadczenie',
      value: `${experience.totalMonths} mies.`,
      impact: 'ok',
      note: requiredExperienceMonths > 0 ? 'Spełniasz staż wymagany na stanowisku.' : 'Doświadczenie niewymagane.',
    });
    score += experience.totalMonths > 0 ? 5 : 0;
  }

  // 4. KNOWLEDGE (Wiedza)
  if (knowledge < job.minKnowledge) {
    factors.push({
      key: 'knowledge',
      label: 'Wiedza',
      value: `${knowledge}/${job.minKnowledge}`,
      impact: 'block',
      note: `Za mało wiedzy na to stanowisko.`,
    });
    score -= 30;
    if (!blockReason) {
      blockReason = `📚 Wymagana Wiedza: min. ${job.minKnowledge} pkt (masz ${knowledge} pkt).`;
    }
  } else if (knowledge >= job.minKnowledge + 15) {
    factors.push({
      key: 'knowledge',
      label: 'Wiedza',
      value: `${knowledge}/${job.minKnowledge}`,
      impact: 'bonus',
      note: 'Świetny wynik kompetencji (+8 pkt).',
    });
    score += 8;
  } else {
    factors.push({
      key: 'knowledge',
      label: 'Wiedza',
      value: `${knowledge}/${job.minKnowledge}`,
      impact: 'ok',
      note: 'Spełniasz wymagania wiedzy.',
    });
    score += 2;
  }

  const hiringScorePct = Math.max(0, Math.min(100, Math.round(score)));
  const willBeHired = !blockReason && hiringScorePct >= 50;

  let summaryHint = 'Bardzo duże szanse na zatrudnienie!';
  if (blockReason) {
    summaryHint = blockReason;
  } else if (hiringScorePct < 50) {
    summaryHint = `Za niska ocena kandydata (${hiringScorePct}%). Popraw energię, zdobądź doświadczenie lub wykształcenie.`;
  } else if (hiringScorePct < 70) {
    summaryHint = `Umiarkowana szansa (${hiringScorePct}%) — wyższa energia lub staż ułatwią rekrutację.`;
  }

  return {
    canApply: !blockReason,
    willBeHired,
    hiringScorePct,
    education,
    experience,
    requiredEducationRank,
    requiredEducationLabel,
    requiredExperienceMonths,
    factors,
    blockReason,
    summaryHint,
  };
}

export interface MonthlyWorkExpenseItem {
  id: 'fuel' | 'transit' | 'food_coffee' | 'work_misc' | 'smoking' | 'alcohol';
  icon: string;
  label: string;
  amountPln: number;
  note: string;
}

export interface MonthlyWorkExpensesBreakdown {
  items: MonthlyWorkExpenseItem[];
  totalPln: number;
  hasFuel: boolean;
  hasSmoking: boolean;
  hasAlcohol: boolean;
  summaryText: string;
}

function roundMoney(v: number): number {
  return Math.round(v * 100) / 100;
}

function detectSmokingHabit(save: SaveGame): { smokes: boolean; intensity: number } {
  const nicPts = Math.max(0, Number(save.addiction?.nicotinePoints || 0));
  const backpack = Array.isArray(save.backpack) ? save.backpack : [];
  const carriesTobacco = backpack.some((s) => {
    if (s.quantity <= 0) return false;
    const spec = getZabkaItemById(s.itemId);
    return Boolean(spec && (spec.isTobacco || spec.isVape || spec.category === 'stimulants'));
  });
  const smokes = nicPts >= 3 || carriesTobacco;
  const intensity = Math.min(1.8, Math.max(0.55, 0.55 + nicPts / 40 + (carriesTobacco ? 0.25 : 0)));
  return { smokes, intensity };
}

function detectDrinkingHabit(save: SaveGame): { drinks: boolean; intensity: number } {
  const alcPts = Math.max(0, Number(save.addiction?.alcoholPoints || 0));
  const intox = Math.max(0, Number(save.intoxicationLevel || 0));
  const backpack = Array.isArray(save.backpack) ? save.backpack : [];
  const carriesAlcohol = backpack.some((s) => {
    if (s.quantity <= 0) return false;
    const spec = getZabkaItemById(s.itemId);
    return Boolean(spec && spec.isAlcohol);
  });
  const drinks = alcPts >= 3 || intox >= 10 || carriesAlcohol;
  const intensity = Math.min(1.8, Math.max(0.5, 0.5 + alcPts / 40 + (intox >= 15 ? 0.25 : 0) + (carriesAlcohol ? 0.2 : 0)));
  return { drinks, intensity };
}

export function calculateMonthlyWorkExpenses(
  save: SaveGame,
  job: JobOffer,
  opts?: { commuteMode?: 'walk' | 'bike'; workedMinutes?: number }
): MonthlyWorkExpensesBreakdown {
  const items: MonthlyWorkExpenseItem[] = [];
  const commute = opts?.commuteMode ?? save.workCommuteMode ?? 'walk';
  const hasCar = Boolean(save.ownedCars && save.ownedCars.length > 0 && save.selectedCarId);
  const isFullTime = job.category === 'etat';
  const shiftHours = Math.max(3, job.shiftHours || 8);

  // If the player rides a bike/e-bike explicitly, commute fuel/transit is 0 zł!
  if (commute === 'bike') {
    // No fuel/ticket charge
  } else if (hasCar) {
    const baseFuel = isFullTime ? 260 + Math.round(job.grossMonthly * 0.012) : 135;
    const fuelCost = Math.min(520, Math.round(baseFuel / 5) * 5);
    items.push({
      id: 'fuel',
      icon: '⛽',
      label: 'Paliwo i dojazd autem',
      amountPln: fuelCost,
      note: 'Codzienne dojazdy do pracy w ciągu miesiąca',
    });
  } else if (isFullTime) {
    const ticketCost = job.workDays.length >= 6 ? 135 : 110;
    items.push({
      id: 'transit',
      icon: '🚌',
      label: 'Bilety komunikacji (MZK)',
      amountPln: ticketCost,
      note: 'Miesięczny bilet dojazdowy na zmiany',
    });
  } else if (job.workDays.length >= 4) {
    items.push({
      id: 'transit',
      icon: '🚌',
      label: 'Drobne dojazdy',
      amountPln: 55,
      note: 'Jednorazowe bilety na zlecenie',
    });
  }

  // Coffee, snacks, quick lunch during work shifts
  const foodCost = Math.round(((isFullTime ? 130 : 65) + shiftHours * 18) / 5) * 5;
  items.push({
    id: 'food_coffee',
    icon: '☕',
    label: 'Kawa, woda i jedzenie w pracy',
    amountPln: foodCost,
    note: 'Drobne zakupy na przerwach w ciągu miesiąca',
  });

  // Minor work supplies / phone / laundry / workwear
  const miscCost = Math.round((isFullTime ? 65 + Math.min(60, Math.floor(job.grossMonthly / 350)) : 30) / 5) * 5;
  items.push({
    id: 'work_misc',
    icon: '👕',
    label: 'Drobne wydatki pracownicze',
    amountPln: miscCost,
    note: 'Telefon, pranie odzieży roboczej, drobiazgi',
  });

  // Lifestyle: Smoking / vaping
  const smoking = detectSmokingHabit(save);
  if (smoking.smokes) {
    const smokeCost = Math.round((210 * smoking.intensity) / 5) * 5;
    items.push({
      id: 'smoking',
      icon: '🚬',
      label: 'Papierosy / nikotyna',
      amountPln: smokeCost,
      note: 'Przerwy na papierosa w pracy i na co dzień',
    });
  }

  // Lifestyle: Alcohol / after-work drinks
  const drinking = detectDrinkingHabit(save);
  if (drinking.drinks) {
    const alcCost = Math.round((155 * drinking.intensity) / 5) * 5;
    items.push({
      id: 'alcohol',
      icon: '🍺',
      label: 'Alkohol / wyjścia po pracy',
      amountPln: alcCost,
      note: 'Piwo po zmianie i spotkania weekendowe',
    });
  }

  const totalPln = roundMoney(items.reduce((acc, it) => acc + it.amountPln, 0));
  const summaryText = items
    .map((it) => `${it.icon} ${it.label}: -${formatPLN(it.amountPln)}`)
    .join(' · ');

  return {
    items,
    totalPln,
    hasFuel: items.some((i) => i.id === 'fuel'),
    hasSmoking: items.some((i) => i.id === 'smoking'),
    hasAlcohol: items.some((i) => i.id === 'alcohol'),
    summaryText,
  };
}

export interface OvertimeConfigInput {
  extraHoursPerShift: number; // 0, 2, 4, 6
  workSaturday: boolean;
  workSunday: boolean;
}

export interface OvertimePreview {
  effectiveShiftHours: number;
  extraHoursPerShift: number;
  addsSaturday: boolean;
  addsSunday: boolean;
  isOverLegalNorm: boolean;
  underTableCashMonthlyPln: number;
  extraEnergyCost: number;
  extraStressGain: number;
  workDaysLabel: string;
  warningLabel: string | null;
}

export function getActiveOvertimeAgreement(
  save: SaveGame,
  jobId: string
): OvertimeConfigInput {
  const ag = save.overtimeAgreement;
  if (!ag || ag.jobId !== jobId) {
    return { extraHoursPerShift: 0, workSaturday: false, workSunday: false };
  }
  return {
    extraHoursPerShift: Math.max(0, Math.min(6, Math.round(ag.extraHoursPerShift || 0))),
    workSaturday: Boolean(ag.workSaturday),
    workSunday: Boolean(ag.workSunday),
  };
}

export function calculateOvertimePreview(
  job: JobOffer,
  baseNetMonthlyPln: number,
  config: OvertimeConfigInput
): OvertimePreview {
  const extraHoursPerShift = Math.max(0, Math.min(6, Math.round(config.extraHoursPerShift || 0)));
  const effectiveShiftHours = job.shiftHours + extraHoursPerShift;
  const alreadyHasSat = job.workDays.includes(6);
  const alreadyHasSun = job.workDays.includes(0);
  const addsSaturday = Boolean(config.workSaturday && !alreadyHasSat);
  const addsSunday = Boolean(config.workSunday && !alreadyHasSun);

  const isOverLegalNorm =
    effectiveShiftHours > 10 || addsSaturday || addsSunday || extraHoursPerShift >= 2;

  const baseDaysPerMonth = job.workDays.length >= 6 ? 25 : job.workDays.length <= 2 ? 8 : 21;
  const approxHourlyNet = baseNetMonthlyPln / Math.max(1, baseDaysPerMonth * Math.max(1, job.shiftHours));

  // Unlawful / extra hours paid "pod stołem" in cash (tax-free envelope bonus ~1.35x hourly!)
  const extraShiftHoursMonthly = extraHoursPerShift * baseDaysPerMonth;
  const overtimeCashPln = extraShiftHoursMonthly * approxHourlyNet * 1.35;
  const saturdayCashPln = addsSaturday ? 4 * effectiveShiftHours * approxHourlyNet * 1.25 : 0;
  const sundayCashPln = addsSunday ? 4 * effectiveShiftHours * approxHourlyNet * 1.45 : 0;

  const underTableCashMonthlyPln = Math.max(
    0,
    Math.round((overtimeCashPln + saturdayCashPln + sundayCashPln) / 10) * 10
  );

  const extraEnergyCost =
    extraHoursPerShift * 3 + (addsSaturday ? 6 : 0) + (addsSunday ? 7 : 0);
  const extraStressGain =
    extraHoursPerShift * 2 + (addsSaturday ? 5 : 0) + (addsSunday ? 6 : 0);

  const parts: string[] = [job.workDaysLabel];
  if (addsSaturday && addsSunday) parts.push('+ Sob i Nd');
  else if (addsSaturday) parts.push('+ Soboty');
  else if (addsSunday) parts.push('+ Niedziele');

  let warningLabel: string | null = null;
  if (effectiveShiftHours > 10 && (addsSaturday || addsSunday)) {
    warningLabel = 'Praca powyżej normy (ponad 10h + weekend) — wypłata nadgodzin „pod stołem” w gotówce.';
  } else if (effectiveShiftHours > 10) {
    warningLabel = `Zmiany ${effectiveShiftHours}h przekraczają normę Kodeksu Pracy — nadgodziny „pod stołem” w gotówce.`;
  } else if (addsSaturday || addsSunday) {
    warningLabel = 'Praca weekendowa ponad grafik — płatna przez szefa „pod stołem” w gotówce.';
  } else if (extraHoursPerShift > 0) {
    warningLabel = 'Dodatkowe godziny poza umową — szef wypłaca je w gotówce do ręki.';
  }

  return {
    effectiveShiftHours,
    extraHoursPerShift,
    addsSaturday,
    addsSunday,
    isOverLegalNorm,
    underTableCashMonthlyPln,
    extraEnergyCost,
    extraStressGain,
    workDaysLabel: parts.join(' '),
    warningLabel,
  };
}

export function negotiateOvertimeWithEmployer(
  save: SaveGame,
  job: JobOffer,
  baseNetMonthlyPln: number,
  config: OvertimeConfigInput
): { nextState: SaveGame; ok: boolean; message: string } {
  const preview = calculateOvertimePreview(job, baseNetMonthlyPln, config);

  if (config.extraHoursPerShift <= 0 && !config.workSaturday && !config.workSunday) {
    return {
      nextState: {
        ...save,
        overtimeAgreement: null,
      },
      ok: true,
      message: `Wróciłeś do standardowego grafiku (${job.shiftHours} godz. · ${job.workDaysLabel}). Brak wypłat „pod stołem”.`,
    };
  }

  const energy = Math.round(save.energy ?? 0);
  if (preview.effectiveShiftHours >= 12 && energy < 22) {
    return {
      nextState: save,
      ok: false,
      message: `Szef odmówił długich zmian po ${preview.effectiveShiftHours} godz. — jesteś zbyt przemęczony (Energia ${energy}%, min. 22%).`,
    };
  }

  const agreement = {
    jobId: job.id,
    extraHoursPerShift: config.extraHoursPerShift,
    workSaturday: config.workSaturday,
    workSunday: config.workSunday,
    underTableCash: preview.underTableCashMonthlyPln > 0,
    agreedAtDate: save.currentDate,
  };

  return {
    nextState: {
      ...save,
      overtimeAgreement: agreement,
    },
    ok: true,
    message: `🤝 Dogadałeś się z ${job.employer}! Zmiany po ${preview.effectiveShiftHours} godz. (${preview.workDaysLabel}). Nadgodziny ponad normę: +${formatPLN(preview.underTableCashMonthlyPln)}/mies. „pod stołem” w gotówce!`,
  };
}

