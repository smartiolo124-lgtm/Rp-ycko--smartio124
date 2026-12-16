import { addDaysISO, formatPLN } from './catalog';
import { BankTransaction, SaveGame } from './types';
import { getOwnedCarCargoProfile } from './vanFreight';
import { MC_DX, MC_DY } from './worldRegionData';
import {
  closeActiveCareerEntry,
  ensureActiveCareerEntry,
  recordCareerEarnings,
} from './careerHistory';
import { awardSkillExperience } from './skillsExperience';

// ============================================================================
// INTERACTIVE JOBS SYSTEM: ŻABKA (ALL STORES) & INPOST COURIER (OUTSIDE CITY)
// ============================================================================

export const ZABKA_TRIAL_SHIFTS_REQUIRED = 5;
export const ZABKA_TRIAL_SHIFT_PAY_PLN = 195;
export const ZABKA_REGULAR_SHIFT_PAY_PLN = 267;

export const INPOST_MIN_PARCEL_PAY_PLN = 5;
export const INPOST_MAX_PARCEL_PAY_PLN = 8;

export type ZabkaShiftType = 'day' | 'night';
export type JobPayoutMethod = 'bank' | 'cash';

export interface ZabkaEmploymentState {
  employed: boolean;
  storeId: string | null;
  storeName: string | null;
  hiredDate: string | null;
  /** Number of shifts completed during the 5-day trial period (0..5) */
  trialShiftsCompleted: number;
  /** Total shifts completed overall */
  totalShiftsCompleted: number;
  /** Extra raise negotiated with the store manager (PLN per shift) */
  raiseBonusPln: number;
  /** Date of last raise request (cooldown) */
  lastRaiseRequestDate: string | null;
  /** Active vacation or L4 sick leave */
  activeLeaveType: 'none' | 'vacation' | 'l4';
  leaveUntilDate: string | null;
  /** Last worked shift date */
  lastShiftDate: string | null;
  totalEarnedPln: number;
  /** Per-store temporary rejection cooldown ISO date */
  rejectedUntilByStore: Record<string, string>;
}

export interface InPostParcelItem {
  id: string;
  code: string;
  recipientName: string;
  locationLabel: string;
  zoneTag: 'Miasto' | 'Okolica';
  size: 'Gabaryt A' | 'Gabaryt B' | 'Gabaryt C' | 'Gabaryt XL (Furgon)' | 'Paleta Euro (Furgon)';
  /** 5 to 8 PLN for standard parcels, 18 to 35 PLN for commercial van parcels */
  payoutPln: number;
  x: number;
  y: number;
  delivered: boolean;
  requiresDeliveryVan?: boolean;
  requiredVolumeM3?: number;
  requiredLengthM?: number;
  requiredWidthM?: number;
  requiredHeightM?: number;
}

export interface InPostEmploymentState {
  employed: boolean;
  hiredDate: string | null;
  activeParcels: InPostParcelItem[];
  totalParcelsDelivered: number;
  completedRoutesCount: number;
  totalEarnedPln: number;
}

export interface InteractiveJobsState {
  zabka: ZabkaEmploymentState;
  inpost: InPostEmploymentState;
}

export function createInitialInteractiveJobsState(): InteractiveJobsState {
  return {
    zabka: {
      employed: false,
      storeId: null,
      storeName: null,
      hiredDate: null,
      trialShiftsCompleted: 0,
      totalShiftsCompleted: 0,
      raiseBonusPln: 0,
      lastRaiseRequestDate: null,
      activeLeaveType: 'none',
      leaveUntilDate: null,
      lastShiftDate: null,
      totalEarnedPln: 0,
      rejectedUntilByStore: {},
    },
    inpost: {
      employed: false,
      hiredDate: null,
      activeParcels: [],
      totalParcelsDelivered: 0,
      completedRoutesCount: 0,
      totalEarnedPln: 0,
    },
  };
}

export function getInteractiveJobsState(save: SaveGame): InteractiveJobsState {
  const base = createInitialInteractiveJobsState();
  const raw = save.interactiveJobs;
  if (!raw) return base;
  return {
    zabka: {
      ...base.zabka,
      ...(raw.zabka || {}),
      rejectedUntilByStore: { ...(raw.zabka?.rejectedUntilByStore || {}) },
    },
    inpost: {
      ...base.inpost,
      ...(raw.inpost || {}),
      activeParcels: Array.isArray(raw.inpost?.activeParcels)
        ? raw.inpost.activeParcels.map(normalizeInPostParcelCoords)
        : [],
    },
  };
}

export function getZabkaCurrentShiftPay(zabka: ZabkaEmploymentState): {
  isTrial: boolean;
  trialShiftsLeft: number;
  shiftPayPln: number;
} {
  const trialDone = Math.max(0, zabka.trialShiftsCompleted || 0);
  const isTrial = trialDone < ZABKA_TRIAL_SHIFTS_REQUIRED;
  const trialShiftsLeft = Math.max(0, ZABKA_TRIAL_SHIFTS_REQUIRED - trialDone);
  const shiftPayPln = isTrial
    ? ZABKA_TRIAL_SHIFT_PAY_PLN
    : ZABKA_REGULAR_SHIFT_PAY_PLN + Math.max(0, zabka.raiseBonusPln || 0);
  return { isTrial, trialShiftsLeft, shiftPayPln };
}

export interface ZabkaInterviewOutcome {
  status: 'offer' | 'ask_criminal_record' | 'rejected';
  managerLine: string;
}

/**
 * Evaluates asking the Żabka store manager for a job inside any Żabka store.
 * - Mostly hires (~86% direct offer).
 * - Rarely asks about criminal record (~18% chance).
 */
export function startZabkaInterview(
  save: SaveGame,
  storeId: string,
  storeName: string
): ZabkaInterviewOutcome {
  const jobs = getInteractiveJobsState(save);
  const rejectUntil = jobs.zabka.rejectedUntilByStore[storeId];
  if (rejectUntil && rejectUntil > save.currentDate) {
    return {
      status: 'rejected',
      managerLine: `Kierownik (${storeName}): „Na razie mam pełny grafik, wpadnij za parę dni albo zapytaj w innej Żabce.”`,
    };
  }

  const roll = Math.random();
  // ~18% rare chance to ask about criminal record
  if (roll < 0.18) {
    return {
      status: 'ask_criminal_record',
      managerLine:
        'Kierownik Żabki: „Szukam kogoś do kasy i hot-dogów. Rzadko o to pytam, ale muszę zapytać wprost — byłeś kiedyś karany?”',
    };
  }
  // ~9% rare chance store doesn't need someone right now
  if (roll < 0.27) {
    return {
      status: 'rejected',
      managerLine:
        'Kierownik Żabki: „Akurat wczoraj przyjąłem dziewczynę na zmiany. Spróbuj w innej Żabce albo wpadnij za kilka dni.”',
    };
  }
  // ~73% direct immediate offer (total acceptance with criminal check >84%)
  return {
    status: 'offer',
    managerLine: `Kierownik Żabki: „Super, akurat brakuje mi rąk do pracy! Zaczynamy od 5 dni okresu próbnego (${ZABKA_TRIAL_SHIFT_PAY_PLN} zł/zmiana), a po próbnym wpada pełna stawka ${ZABKA_REGULAR_SHIFT_PAY_PLN} zł po każdej zmianie. Do wyboru dzień albo noc. Wchodzisz w to?”`,
  };
}

export function resolveZabkaCriminalRecordAnswer(
  hasConviction: boolean,
  answer: 'honest' | 'hide'
): ZabkaInterviewOutcome {
  if (!hasConviction) {
    return {
      status: 'offer',
      managerLine: `Kierownik Żabki: „Czysto, świetnie. Daję Ci 5 zmian próbnych po ${ZABKA_TRIAL_SHIFT_PAY_PLN} zł, a potem normalnie ${ZABKA_REGULAR_SHIFT_PAY_PLN} zł po skończonej zmianie (dzień lub noc). Przyjmujesz?”`,
    };
  }

  // Player has a conviction: still fair chance of getting hired on trial!
  const chance = answer === 'honest' ? 0.58 : 0.66;
  if (Math.random() < chance) {
    return {
      status: 'offer',
      managerLine:
        answer === 'honest'
          ? `Kierownik Żabki: „Doceniam szczerość, każdemu należy się druga szansa. Masz 5 dni próbnego (${ZABKA_TRIAL_SHIFT_PAY_PLN} zł), potem ${ZABKA_REGULAR_SHIFT_PAY_PLN} zł za zmianę. Byle przy kasie wszystko się zgadzało. Bierzesz?”`
          : `Kierownik Żabki: „Dobra, nie będę wnikał w papiery, potrzebuję człowieka na już. 5 dni próbny po ${ZABKA_TRIAL_SHIFT_PAY_PLN} zł, potem ${ZABKA_REGULAR_SHIFT_PAY_PLN} zł za zmianę. Przyjmujesz?”`,
    };
  }

  return {
    status: 'rejected',
    managerLine:
      'Kierownik Żabki: „Niestety centrala robi mi kontrole przy kasie i nie mogę teraz zaryzykować. Spróbuj w innej Żabce albo na kurierce InPost za miastem.”',
  };
}

export function recordZabkaRejection(save: SaveGame, storeId: string): SaveGame {
  const jobs = getInteractiveJobsState(save);
  return {
    ...save,
    interactiveJobs: {
      ...jobs,
      zabka: {
        ...jobs.zabka,
        rejectedUntilByStore: {
          ...jobs.zabka.rejectedUntilByStore,
          [storeId]: addDaysISO(save.currentDate, 2),
        },
      },
    },
  };
}

export function acceptZabkaJobOffer(
  save: SaveGame,
  storeId: string,
  storeName: string
): { nextState: SaveGame; message: string } {
  const jobs = getInteractiveJobsState(save);
  const keepProgress = jobs.zabka.trialShiftsCompleted > 0;
  const nextZabka: ZabkaEmploymentState = {
    ...jobs.zabka,
    employed: true,
    storeId,
    storeName,
    hiredDate: save.currentDate,
    trialShiftsCompleted: keepProgress ? jobs.zabka.trialShiftsCompleted : 0,
    activeLeaveType: 'none',
    leaveUntilDate: null,
  };
  const nextState = ensureActiveCareerEntry(
    {
      ...save,
      interactiveJobs: {
        ...jobs,
        zabka: nextZabka,
      },
    },
    {
      jobId: storeId,
      title: 'Kasjer-Sprzedawca (Żabka)',
      employer: storeName,
      employmentType: 'zabka',
      contractLabel: 'Umowa zlecenie / Praca zmianowa',
      startDate: save.currentDate,
      monthlyNetPln: ZABKA_REGULAR_SHIFT_PAY_PLN * 20,
    }
  );
  return {
    nextState,
    message: `✅ Zatrudniono w ${storeName}! ${
      nextZabka.trialShiftsCompleted < ZABKA_TRIAL_SHIFTS_REQUIRED
        ? `Okres próbny: ${ZABKA_TRIAL_SHIFTS_REQUIRED - nextZabka.trialShiftsCompleted} zmian (${ZABKA_TRIAL_SHIFT_PAY_PLN} zł), potem ${ZABKA_REGULAR_SHIFT_PAY_PLN} zł/zmianę.`
        : `Pełna stawka: ${ZABKA_REGULAR_SHIFT_PAY_PLN + nextZabka.raiseBonusPln} zł za zmianę.`
    }`,
  };
}

export function completeZabkaShift(
  save: SaveGame,
  params: {
    storeId: string;
    storeName: string;
    shiftType: ZabkaShiftType;
    payoutMethod: JobPayoutMethod;
    bonusPct?: number;
    knowledgeBonus?: number;
    stressReliefPct?: number;
    played2D?: boolean;
  }
): { nextState: SaveGame; paidPln: number; bonusPln: number; promotedFromTrial: boolean; message: string } {
  const jobs = getInteractiveJobsState(save);
  const z = jobs.zabka;
  const { isTrial, shiftPayPln: baseShiftPayPln } = getZabkaCurrentShiftPay(z);
  const safeBonusPct = Math.max(0, Math.min(25, Math.round(params.bonusPct ?? 0)));
  const bonusPln = safeBonusPct > 0 ? Math.round((baseShiftPayPln * safeBonusPct) / 100) : 0;
  const shiftPayPln = baseShiftPayPln + bonusPln;

  const nextTrialCompleted = Math.min(
    ZABKA_TRIAL_SHIFTS_REQUIRED,
    z.trialShiftsCompleted + (isTrial ? 1 : 0)
  );
  const promotedFromTrial = isTrial && nextTrialCompleted >= ZABKA_TRIAL_SHIFTS_REQUIRED;

  // Advance clock by 8 hours (480 min) — Day shift lands in afternoon, Night shift rolls into morning
  const targetEndMin = params.shiftType === 'day' ? 14 * 60 + 15 : 6 * 60 + 15;
  let nextDate = save.currentDate;
  let nextTimeMinutes = save.currentTimeMinutes + 480;
  if (params.shiftType === 'night') {
    nextDate = addDaysISO(save.currentDate, 1);
    nextTimeMinutes = targetEndMin;
  } else if (nextTimeMinutes >= 1440) {
    nextDate = addDaysISO(save.currentDate, 1);
    nextTimeMinutes = nextTimeMinutes % 1440;
  } else {
    nextTimeMinutes = Math.max(nextTimeMinutes, targetEndMin);
  }

  const stressReliefFactor = 1 - Math.max(0, Math.min(25, params.stressReliefPct ?? 0)) / 100;
  const baseStressAdd = params.shiftType === 'night' ? 9 : 6;
  const nextEnergy = Math.max(8, Math.round((save.energy ?? 80) - (params.shiftType === 'night' ? 28 : 22)));
  const nextStress = Math.min(
    100,
    Math.round((save.stress ?? 15) + Math.max(2, Math.round(baseStressAdd * stressReliefFactor)))
  );
  const nextKnowledge = Math.min(100, (save.knowledge ?? 10) + Math.max(0, Math.min(2, params.knowledgeBonus ?? 0)));

  const nextZabka: ZabkaEmploymentState = {
    ...z,
    employed: true,
    storeId: z.storeId || params.storeId,
    storeName: z.storeName || params.storeName,
    trialShiftsCompleted: nextTrialCompleted,
    totalShiftsCompleted: (z.totalShiftsCompleted || 0) + 1,
    activeLeaveType: 'none',
    leaveUntilDate: null,
    lastShiftDate: nextDate,
    totalEarnedPln: Math.round((z.totalEarnedPln || 0) + shiftPayPln),
  };

  let nextBank = save.bankBalance ?? save.balance ?? 0;
  let nextCash = save.cashBalance ?? 0;
  let nextTransactions = save.transactions || [];

  if (params.payoutMethod === 'bank') {
    nextBank = Math.round((nextBank + shiftPayPln) * 100) / 100;
    const tx: BankTransaction = {
      id: `tx-zabka-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      date: nextDate,
      title: `Wynagrodzenie Żabka (${params.shiftType === 'night' ? 'zmiana nocna' : 'zmiana dzienna'}${isTrial ? ' · okres próbny' : ''}${safeBonusPct > 0 ? ` · +${safeBonusPct}% 2D` : ''})`,
      counterparty: params.storeName,
      category: 'salary',
      amount: shiftPayPln,
      balanceAfter: nextBank,
    };
    nextTransactions = [tx, ...nextTransactions].slice(0, 200);
  } else {
    nextCash = Math.round((nextCash + shiftPayPln) * 100) / 100;
  }

  let nextState: SaveGame = {
    ...save,
    currentDate: nextDate,
    currentTimeMinutes: nextTimeMinutes,
    energy: nextEnergy,
    stress: nextStress,
    knowledge: nextKnowledge,
    bankBalance: nextBank,
    balance: nextBank,
    cashBalance: nextCash,
    transactions: nextTransactions,
    interactiveJobs: {
      ...jobs,
      zabka: nextZabka,
    },
  };
  nextState = recordCareerEarnings(nextState, {
    jobId: nextZabka.storeId || params.storeId,
    title: 'Kasjer-Sprzedawca (Żabka)',
    employer: nextZabka.storeName || params.storeName,
    employmentType: 'zabka',
    contractLabel: 'Umowa zlecenie / Praca zmianowa',
    date: nextDate,
    netPln: shiftPayPln,
    addShifts: 1,
    monthlyNetPln: baseShiftPayPln * 20,
  });
  nextState = awardSkillExperience(nextState, { retail: 2.2, management: 0.4 });

  const payDestLabel = params.payoutMethod === 'bank' ? 'na konto mBank' : 'gotówką do ręki';
  const shiftLabel = params.shiftType === 'night' ? 'nocna' : 'dzienna';
  const bonusText = bonusPln > 0 ? ` (w tym premia 2D +${formatPLN(bonusPln)})` : '';
  const promoText = promotedFromTrial
    ? ` 🎉 Ukończyłeś 5-dniowy okres próbny — od kolejnej zmiany zarabiasz pełne ${ZABKA_REGULAR_SHIFT_PAY_PLN} zł!`
    : '';

  return {
    nextState,
    paidPln: shiftPayPln,
    bonusPln,
    promotedFromTrial,
    message: `✅ Zmiana ${shiftLabel} w Żabce zakończona! Wypłacono +${formatPLN(shiftPayPln)}${bonusText} (${payDestLabel}).${promoText}`,
  };
}

export function askZabkaBossForRaise(save: SaveGame): {
  nextState: SaveGame;
  approved: boolean;
  message: string;
} {
  const jobs = getInteractiveJobsState(save);
  const z = jobs.zabka;
  if (!z.employed) {
    return { nextState: save, approved: false, message: 'Nie jesteś jeszcze zatrudniony w Żabce.' };
  }
  if (z.trialShiftsCompleted < ZABKA_TRIAL_SHIFTS_REQUIRED) {
    return {
      nextState: save,
      approved: false,
      message: `Kierownik: „Najpierw skończ 5-dniowy okres próbny (${z.trialShiftsCompleted}/5), potem pogadamy o podwyżce.”`,
    };
  }
  if (z.lastRaiseRequestDate && addDaysISO(z.lastRaiseRequestDate, 5) > save.currentDate) {
    return {
      nextState: save,
      approved: false,
      message: 'Kierownik: „Dopiero co rozmawialiśmy o stawkach. Przepracuj jeszcze kilka dni i wróć z tematem.”',
    };
  }
  if (z.raiseBonusPln >= 120) {
    return {
      nextState: save,
      approved: false,
      message: `Kierownik: „Masz już maksymalną stawkę w sklepie (${ZABKA_REGULAR_SHIFT_PAY_PLN + z.raiseBonusPln} zł/zmianę), więcej centrala nie puści.”`,
    };
  }

  const experienceBonus = Math.min(0.28, (z.totalShiftsCompleted - 5) * 0.04);
  const success = Math.random() < 0.52 + experienceBonus;
  const raiseAmount = success ? [15, 20, 25, 30][Math.floor(Math.random() * 4)] : 0;

  const nextZabka: ZabkaEmploymentState = {
    ...z,
    raiseBonusPln: z.raiseBonusPln + raiseAmount,
    lastRaiseRequestDate: save.currentDate,
  };

  return {
    nextState: {
      ...save,
      interactiveJobs: { ...jobs, zabka: nextZabka },
    },
    approved: success,
    message: success
      ? `🎉 Kierownik: „Dobra robota na kasie! Dorzucam Ci +${raiseAmount} zł do każdej zmiany. Teraz masz ${ZABKA_REGULAR_SHIFT_PAY_PLN + nextZabka.raiseBonusPln} zł/zmianę.”`
      : 'Kierownik: „W tym tygodniu marża słabsza, na razie nie dam rady. Zrób jeszcze parę dobrych zmian i pogadamy znowu.”',
  };
}

export function askZabkaBossForVacation(
  save: SaveGame,
  days: number
): { nextState: SaveGame; approved: boolean; message: string } {
  const jobs = getInteractiveJobsState(save);
  const z = jobs.zabka;
  const safeDays = Math.max(1, Math.min(5, Math.round(days)));
  if (!z.employed) {
    return { nextState: save, approved: false, message: 'Nie pracujesz obecnie w Żabce.' };
  }

  const approveChance = z.trialShiftsCompleted >= ZABKA_TRIAL_SHIFTS_REQUIRED ? 0.85 : 0.6;
  if (Math.random() > approveChance) {
    return {
      nextState: save,
      approved: false,
      message: 'Kierownik: „Akurat mam braki w grafiku na ten tydzień — na urlop wpadnij po jeszcze jednej zmianie.”',
    };
  }

  const untilDate = addDaysISO(save.currentDate, safeDays);
  const nextState: SaveGame = {
    ...save,
    energy: Math.min(100, Math.round((save.energy ?? 70) + safeDays * 10)),
    stress: Math.max(0, Math.round((save.stress ?? 20) - safeDays * 8)),
    interactiveJobs: {
      ...jobs,
      zabka: {
        ...z,
        activeLeaveType: 'vacation',
        leaveUntilDate: untilDate,
      },
    },
  };

  return {
    nextState,
    approved: true,
    message: `🏖️ Kierownik: „Jasne, wpisuję Ci urlop wypoczynkowy na ${safeDays} dni (do ${untilDate}). Odpocznij i wracaj na zmiany!”`,
  };
}

export function requestZabkaSickLeaveL4(
  save: SaveGame,
  days: number
): { nextState: SaveGame; sickPayPln: number; message: string } {
  const jobs = getInteractiveJobsState(save);
  const z = jobs.zabka;
  const safeDays = Math.max(1, Math.min(4, Math.round(days)));
  const { shiftPayPln } = getZabkaCurrentShiftPay(z);
  // 80% L4 statutory sick pay for 1 day immediately credited to bank account
  const sickPayPln = Math.round(shiftPayPln * 0.8);
  const untilDate = addDaysISO(save.currentDate, safeDays);
  const nextBank = Math.round(((save.bankBalance ?? save.balance ?? 0) + sickPayPln) * 100) / 100;
  const tx: BankTransaction = {
    id: `tx-zabka-l4-${Date.now()}`,
    date: save.currentDate,
    title: `Zasiłek chorobowy L4 (${safeDays} dni) — Żabka`,
    counterparty: z.storeName || 'Sklep Żabka',
    category: 'salary',
    amount: sickPayPln,
    balanceAfter: nextBank,
  };

  let nextState: SaveGame = {
    ...save,
    bankBalance: nextBank,
    balance: nextBank,
    transactions: [tx, ...(save.transactions || [])].slice(0, 200),
    energy: Math.min(100, Math.round((save.energy ?? 60) + safeDays * 14)),
    stress: Math.max(0, Math.round((save.stress ?? 25) - safeDays * 7)),
    interactiveJobs: {
      ...jobs,
      zabka: {
        ...z,
        activeLeaveType: 'l4',
        leaveUntilDate: untilDate,
        totalEarnedPln: Math.round((z.totalEarnedPln || 0) + sickPayPln),
      },
    },
  };
  nextState = recordCareerEarnings(nextState, {
    jobId: z.storeId || 'zabka_store',
    title: 'Kasjer-Sprzedawca (Żabka)',
    employer: z.storeName || 'Sklep Żabka (Franczyza)',
    employmentType: 'zabka',
    contractLabel: 'Umowa zlecenie / Zasiłek L4',
    date: save.currentDate,
    netPln: sickPayPln,
  });

  return {
    nextState,
    sickPayPln,
    message: `🏥 Kierownik: „Przyjąłem zwolnienie L4 na ${safeDays} dni (do ${untilDate}). Zasiłek chorobowy 80% (+${formatPLN(sickPayPln)}) wpłynął na Twoje konto. Zdrowia!”`,
  };
}

export function quitZabkaJob(save: SaveGame): { nextState: SaveGame; message: string } {
  const jobs = getInteractiveJobsState(save);
  const prevName = jobs.zabka.storeName || 'Żabka';
  const nextState = closeActiveCareerEntry(
    {
      ...save,
      interactiveJobs: {
        ...jobs,
        zabka: {
          ...jobs.zabka,
          employed: false,
          storeId: null,
          storeName: null,
          activeLeaveType: 'none',
          leaveUntilDate: null,
        },
      },
    },
    {
      employmentType: 'zabka',
      endDate: save.currentDate,
      status: 'quit',
      terminationModeLabel:
        'Rozwiązanie umowy za wypowiedzeniem złożonym przez pracownika (Art. 30 § 1 pkt 2 k.p.)',
    }
  );
  return {
    nextState,
    message: `🚪 Złożyłeś wypowiedzenie w ${prevName}. Możesz w każdej chwili zatrudnić się ponownie w dowolnej Żabce.`,
  };
}

// ============================================================================
// INPOST COURIER SYSTEM (HQ OUTSIDE CITY · NEVER ASKS CRIMINAL RECORD · 5-8 PLN/PARCEL)
// ============================================================================

interface InPostDeliverySpotDef {
  id: string;
  label: string;
  zoneTag: 'Miasto' | 'Okolica';
  x: number;
  y: number;
}

const INPOST_DELIVERY_SPOTS: InPostDeliverySpotDef[] = [
  { id: 'dp_zabka_centrum', label: 'Paczkomat · Żabka Centrum (Aleja Główna)', zoneTag: 'Miasto', x: MC_DX + 1620, y: MC_DY + 344 },
  { id: 'dp_osiedle_dom', label: 'Osiedle Zachód · ul. Domowa 12', zoneTag: 'Miasto', x: MC_DX + 740, y: MC_DY + 344 },
  { id: 'dp_zabka_osiedle', label: 'Paczkomat · Stary Blok / Żabka Osiedle', zoneTag: 'Miasto', x: MC_DX + 736, y: MC_DY + 1666 },
  { id: 'dp_cafe_bulwar', label: 'Cafe Bulwar · Bulwar Południowy', zoneTag: 'Miasto', x: MC_DX + 1250, y: MC_DY + 1230 },
  { id: 'dp_zabka_bulwar', label: 'Paczkomat · Żabka Bulwar & Kasyno', zoneTag: 'Miasto', x: MC_DX + 2536, y: MC_DY + 1666 },
  { id: 'dp_park_miejski', label: 'Park Miejski · Fontanna Centralna', zoneTag: 'Miasto', x: MC_DX + 3100, y: MC_DY + 346 },
  { id: 'dp_marina', label: 'Marina Jachtowa · Bulwar Nadmorski', zoneTag: 'Miasto', x: MC_DX + 3860, y: MC_DY + 666 },
  { id: 'dp_zabka_wschod', label: 'Paczkomat · Żabka Marina & Wschód', zoneTag: 'Miasto', x: MC_DX + 4074, y: MC_DY + 1668 },
  { id: 'dp_nbp', label: 'Biuro przy NBP · Aleja Główna 44', zoneTag: 'Miasto', x: MC_DX + 4445, y: MC_DY + 342 },
  { id: 'dp_szpital', label: 'Szpital Miejski · Recepcja Paczek', zoneTag: 'Miasto', x: MC_DX + 4720, y: MC_DY + 342 },
  { id: 'dp_komenda', label: 'Okolica Komendy · ul. Urzędowa 5', zoneTag: 'Miasto', x: MC_DX + 5160, y: MC_DY + 342 },
  { id: 'dp_mega_gym', label: 'Paczkomat · Titan Mega Gym 24/7', zoneTag: 'Miasto', x: MC_DX + 5860, y: MC_DY + 344 },
  { id: 'dp_szkola', label: 'Kampus Szkolny · Aleja Parkowa', zoneTag: 'Miasto', x: MC_DX + 5790, y: MC_DY + 1930 },
  { id: 'dp_lipowa', label: 'Wieś Lipowa · Sklep GS / Paczkomat', zoneTag: 'Okolica', x: MC_DX + 9960, y: MC_DY + 692 },
  { id: 'dp_mop_a2', label: 'MOP A2 ORLEN · Punkt Odbioru', zoneTag: 'Okolica', x: MC_DX + 9400, y: MC_DY + 3402 },
  { id: 'dp_brzozowka', label: 'Wieś Brzozówka · ul. Lipowa 8', zoneTag: 'Okolica', x: MC_DX + 13830, y: MC_DY + 692 },
];

export function normalizeInPostParcelCoords(parcel: InPostParcelItem): InPostParcelItem {
  if (parcel.y >= 5000) return parcel;
  const matched = INPOST_DELIVERY_SPOTS.find((s) => s.label === parcel.locationLabel);
  if (matched) {
    return { ...parcel, x: matched.x, y: matched.y };
  }
  return {
    ...parcel,
    x: parcel.x < MC_DX ? parcel.x + MC_DX : parcel.x,
    y: parcel.y < MC_DY ? parcel.y + MC_DY : parcel.y,
  };
}

const RECIPIENT_NAMES = [
  'Kamil Nowak',
  'Anna Kowalska',
  'Piotr Zieliński',
  'Maja Wiśniewska',
  'Tomasz Wójcik',
  'Karolina Kamińska',
  'Michał Lewandowski',
  'Natalia Dąbrowska',
  'Dawid Szymański',
  'Wiktoria Woźniak',
  'Bartosz Kozłowski',
  'Oliwia Jankowska',
  'Jakub Mazur',
  'Zuzanna Kwiatkowska',
  'Mateusz Krawczyk',
  'Julia Piotrowska',
];

/**
 * InPost recruitment: almost always hires (~97%) and NEVER asks about criminal record.
 */
export function evaluateInPostInterview(): {
  accepted: boolean;
  coordinatorLine: string;
} {
  if (Math.random() < 0.97) {
    return {
      accepted: true,
      coordinatorLine:
        'Koordynator InPost: „Witamy w bazie! Nie pytamy o żadną karalność ani papiery — liczy się tylko dowieziona paczka. Wybierasz sobie zlecenia z taśmy, rozwozisz po pinezkach i dostajesz 5–8 zł za każdą paczkę przelewem albo do ręki. Zaczynasz?”',
    };
  }
  return {
    accepted: false,
    coordinatorLine:
      'Koordynator InPost: „Chwilowo system sortowni się restartuje — kliknij jeszcze raz za sekundę, na pewno Cię przyjmiemy!”',
  };
}

export function acceptInPostJob(save: SaveGame): { nextState: SaveGame; message: string } {
  const jobs = getInteractiveJobsState(save);
  const nextState = ensureActiveCareerEntry(
    {
      ...save,
      interactiveJobs: {
        ...jobs,
        inpost: {
          ...jobs.inpost,
          employed: true,
          hiredDate: jobs.inpost.hiredDate || save.currentDate,
        },
      },
    },
    {
      jobId: 'inpost_courier',
      title: 'Kurier Paczek InPost',
      employer: 'InPost Sp. z o.o. (Oddział Miejski)',
      employmentType: 'inpost',
      contractLabel: 'Umowa kurierska / Rozliczenie paczkowe',
      startDate: save.currentDate,
    }
  );
  return {
    nextState,
    message:
      '📦 Zatrudniono jako Kurier InPost! Wybierz paczki na taśmie i ruszaj w trasę według żółtych pinezek na mapie.',
  };
}

export function quitInPostJob(save: SaveGame): { nextState: SaveGame; message: string } {
  const jobs = getInteractiveJobsState(save);
  const nextState = closeActiveCareerEntry(
    {
      ...save,
      interactiveJobs: {
        ...jobs,
        inpost: {
          ...jobs.inpost,
          employed: false,
          activeParcels: [],
        },
      },
    },
    {
      employmentType: 'inpost',
      endDate: save.currentDate,
      status: 'quit',
      terminationModeLabel: 'Zakończenie współpracy kurierskiej na wniosek zleceniobiorcy',
    }
  );
  return {
    nextState,
    message: '🚪 Zakończyłeś współpracę z InPost. W każdej chwili możesz wrócić do sortowni za miastem.',
  };
}

/**
 * Generates a selectable batch of real-map InPost parcels (5–8 PLN each).
 */
export function generateInPostAvailableParcels(seed = Date.now()): InPostParcelItem[] {
  const list: InPostParcelItem[] = [];
  const totalTarget = 120;

  for (let i = 0; i < totalTarget; i++) {
    const spotIdx = (Math.abs(Math.floor(seed)) + i * 13) % INPOST_DELIVERY_SPOTS.length;
    const spot = INPOST_DELIVERY_SPOTS[spotIdx];
    const isVan = i >= 100; // last 20 are XL / Pallet van parcels

    if (!isVan) {
      const sizeRoll = (seed + i * 7) % 3;
      const size: InPostParcelItem['size'] =
        sizeRoll === 0 ? 'Gabaryt A' : sizeRoll === 1 ? 'Gabaryt B' : 'Gabaryt C';
      const basePay = size === 'Gabaryt A' ? 5 : size === 'Gabaryt B' ? 6 : 7;
      const distanceBonus = spot.zoneTag === 'Okolica' ? 1 : (i % 2 === 0 ? 1 : 0);
      const payoutPln = Math.max(
        INPOST_MIN_PARCEL_PAY_PLN,
        Math.min(INPOST_MAX_PARCEL_PAY_PLN, basePay + distanceBonus)
      );
      const codeNum = 1000 + ((Math.abs(Math.floor(seed)) + i * 317) % 8999);
      const recipientName = RECIPIENT_NAMES[(Math.abs(Math.floor(seed)) + i) % RECIPIENT_NAMES.length];

      list.push({
        id: `inp-${codeNum}-${i}`,
        code: `INP-${codeNum}`,
        recipientName,
        locationLabel: spot.label,
        zoneTag: spot.zoneTag,
        size,
        payoutPln,
        x: spot.x + ((i % 5) * 8 - 16),
        y: spot.y + ((Math.floor(i / 5) % 5) * 8 - 16),
        delivered: false,
      });
    } else {
      const vanSpecs = [
        {
          size: 'Gabaryt XL (Furgon)' as const,
          payoutPln: 21,
          requiredVolumeM3: 2.2,
          requiredLengthM: 1.75,
          requiredWidthM: 1.15,
          requiredHeightM: 1.1,
        },
        {
          size: 'Gabaryt XL (Furgon)' as const,
          payoutPln: 25,
          requiredVolumeM3: 3.1,
          requiredLengthM: 2.1,
          requiredWidthM: 1.2,
          requiredHeightM: 1.18,
        },
        {
          size: 'Paleta Euro (Furgon)' as const,
          payoutPln: 34,
          requiredVolumeM3: 5.1,
          requiredLengthM: 2.45,
          requiredWidthM: 1.5,
          requiredHeightM: 1.38,
        },
      ];
      const spec = vanSpecs[i % vanSpecs.length];
      const codeNum = 7000 + ((Math.abs(Math.floor(seed)) + i * 419) % 2899);
      const recipientName =
        RECIPIENT_NAMES[(Math.abs(Math.floor(seed)) + 11 + i) % RECIPIENT_NAMES.length];

      list.push({
        id: `inp-van-${codeNum}-${i}`,
        code: `VAN-${codeNum}`,
        recipientName,
        locationLabel: spot.label,
        zoneTag: spot.zoneTag,
        size: spec.size,
        payoutPln: spec.payoutPln,
        x: spot.x + ((i % 3) * 10 - 10),
        y: spot.y + ((i % 3) * 10 - 10),
        delivered: false,
        requiresDeliveryVan: true,
        requiredVolumeM3: spec.requiredVolumeM3,
        requiredLengthM: spec.requiredLengthM,
        requiredWidthM: spec.requiredWidthM,
        requiredHeightM: spec.requiredHeightM,
      });
    }
  }

  return list;
}

export interface InPostBatchValidation {
  eligible: boolean;
  requiresVan: boolean;
  totalVanVolumeM3: number;
  reasons: string[];
  evAdvantageNote?: string;
}

export function validateInPostBatchForSave(
  save: SaveGame,
  selectedParcels: InPostParcelItem[],
  selectedCarId?: string
): InPostBatchValidation {
  const vanParcels = selectedParcels.filter((p) => p.requiresDeliveryVan);
  if (vanParcels.length === 0) {
    return {
      eligible: true,
      requiresVan: false,
      totalVanVolumeM3: 0,
      reasons: [],
    };
  }

  const totalVanVolumeM3 =
    Math.round(vanParcels.reduce((s, p) => s + (p.requiredVolumeM3 ?? 2.0), 0) * 100) / 100;
  const maxReqL = Math.max(...vanParcels.map((p) => p.requiredLengthM ?? 1.75));
  const maxReqW = Math.max(...vanParcels.map((p) => p.requiredWidthM ?? 1.15));
  const maxReqH = Math.max(...vanParcels.map((p) => p.requiredHeightM ?? 1.1));

  const ownedCars = (save.ownedCars || []).filter((c) => !c.confiscatedByPolice && !c.isStolenUnregistered);
  const chosenCar = selectedCarId
    ? ownedCars.find((c) => c.id === selectedCarId)
    : ownedCars.find((c) => getOwnedCarCargoProfile(c).isDeliveryVan) ?? ownedCars[0];

  const reasons: string[] = [];
  if (!chosenCar) {
    reasons.push(
      'Wybrano paczki XL / Palety wymagające furgonu dostawczego. Nie masz żadnego sprawnego pojazdu dostawczego w garażu.'
    );
    return { eligible: false, requiresVan: true, totalVanVolumeM3, reasons };
  }

  const profile = getOwnedCarCargoProfile(chosenCar);
  if (profile.isPassengerVariant) {
    reasons.push(
      `${chosenCar.config.brand} ${chosenCar.config.modelName} to wersja osobowa — nie służy jako furgon dostawczy i nie może przewozić paczek XL ani palet.`
    );
    return { eligible: false, requiresVan: true, totalVanVolumeM3, reasons };
  }

  if (!profile.isDeliveryVan) {
    reasons.push(
      `${chosenCar.config.brand} ${chosenCar.config.modelName} to samochód osobowy. Paczki XL / Palety wymagają zamkniętego furgonu dostawczego.`
    );
    return { eligible: false, requiresVan: true, totalVanVolumeM3, reasons };
  }

  if (profile.cargoVolumeM3 < totalVanVolumeM3) {
    reasons.push(
      `Łączna objętość paczek XL/Palet (${totalVanVolumeM3.toFixed(1).replace('.', ',')} m³) przekracza przestrzeń ładunkową furgonu (${profile.cargoVolumeM3.toFixed(1).replace('.', ',')} m³).`
    );
  }

  if (
    typeof profile.cargoLengthM === 'number' &&
    typeof profile.cargoWidthM === 'number' &&
    typeof profile.cargoHeightM === 'number'
  ) {
    if (profile.cargoLengthM < maxReqL) {
      reasons.push(
        `Najdłuższa paczka wymaga ${maxReqL.toFixed(2).replace('.', ',')} m długości, a furgon ma ${profile.cargoLengthM.toFixed(2).replace('.', ',')} m.`
      );
    }
    if (profile.cargoWidthM < maxReqW) {
      reasons.push(
        `Szerokość ładunku (${maxReqW.toFixed(2).replace('.', ',')} m) przekracza szerokość paki (${profile.cargoWidthM.toFixed(2).replace('.', ',')} m).`
      );
    }
    if (profile.cargoHeightM < maxReqH) {
      reasons.push(
        `Wysokość ładunku (${maxReqH.toFixed(2).replace('.', ',')} m) przekracza wysokość paki (${profile.cargoHeightM.toFixed(2).replace('.', ',')} m).`
      );
    }
  } else if (profile.cargoSpecsApproximate && profile.cargoVolumeM3 <= 7.2) {
    if (maxReqL > 2.65 || maxReqW > 1.65 || maxReqH > 1.5) {
      reasons.push(
        `Wymiary orientacyjne średniego furgonu (${profile.cargoVolumeM3.toFixed(1).replace('.', ',')} m³) nie mieszczą wybranej palety/paczki XL.`
      );
    }
  }

  return {
    eligible: reasons.length === 0,
    requiresVan: true,
    totalVanVolumeM3,
    reasons,
    evAdvantageNote:
      reasons.length === 0 && profile.isElectric
        ? `⚡ ${chosenCar.config.brand} ${chosenCar.config.modelName} (Elektryczny) — bardzo niski koszt prądu w mieście i cichy dojazd pod paczkomaty.`
        : undefined,
  };
}

export function startInPostParcelRoute(
  save: SaveGame,
  selectedParcels: InPostParcelItem[],
  options?: { bonusPct?: number; knowledgeBonus?: number; played2D?: boolean }
): { nextState: SaveGame; sortingBonusPln: number; message: string } {
  const jobs = getInteractiveJobsState(save);
  const cleanParcels = selectedParcels.map((p) => ({ ...p, delivered: false }));
  const totalPayout = cleanParcels.reduce((sum, p) => sum + p.payoutPln, 0);

  const safeBonusPct = Math.max(0, Math.min(25, Math.round(options?.bonusPct ?? 0)));
  const sortingBonusPln =
    safeBonusPct > 0 ? Math.max(10, Math.round(((totalPayout + 60) * safeBonusPct) / 100)) : 0;
  const nextCash = Math.round(((save.cashBalance ?? 0) + sortingBonusPln) * 100) / 100;
  const nextKnowledge = Math.min(
    100,
    (save.knowledge ?? 10) + Math.max(0, Math.min(2, options?.knowledgeBonus ?? 0))
  );

  let nextState: SaveGame = {
    ...save,
    cashBalance: nextCash,
    knowledge: nextKnowledge,
    interactiveJobs: {
      ...jobs,
      inpost: {
        ...jobs.inpost,
        employed: true,
        hiredDate: jobs.inpost.hiredDate || save.currentDate,
        activeParcels: cleanParcels,
        totalEarnedPln: Math.round((jobs.inpost.totalEarnedPln || 0) + sortingBonusPln),
      },
    },
  };
  if (sortingBonusPln > 0) {
    nextState = recordCareerEarnings(nextState, {
      jobId: 'inpost_courier',
      title: 'Kurier Paczek InPost',
      employer: 'InPost Sp. z o.o. (Oddział Miejski)',
      employmentType: 'inpost',
      contractLabel: 'Umowa kurierska / Rozliczenie paczkowe',
      date: save.currentDate,
      netPln: sortingBonusPln,
    });
  } else {
    nextState = ensureActiveCareerEntry(nextState, {
      jobId: 'inpost_courier',
      title: 'Kurier Paczek InPost',
      employer: 'InPost Sp. z o.o. (Oddział Miejski)',
      employmentType: 'inpost',
      contractLabel: 'Umowa kurierska / Rozliczenie paczkowe',
      startDate: save.currentDate,
    });
  }

  return {
    nextState,
    sortingBonusPln,
    message:
      sortingBonusPln > 0
        ? `📦 Sortownia 2D ukończona! Premia za załadunek: +${formatPLN(sortingBonusPln)} (gotówka). Załadowano ${cleanParcels.length} paczek (do zarobienia: ${formatPLN(totalPayout)}) — jedź do żółtych pinezek!`
        : `📦 Załadowano ${cleanParcels.length} paczek InPost (do zarobienia: ${formatPLN(totalPayout)}). Jedź do żółtych pinezek na mapie!`,
  };
}

export function deliverInPostParcel(
  save: SaveGame,
  parcelId: string
): {
  nextState: SaveGame;
  deliveredParcel: InPostParcelItem | null;
  remainingCount: number;
  allDelivered: boolean;
  totalRoutePayoutPln: number;
} {
  const jobs = getInteractiveJobsState(save);
  const parcels = jobs.inpost.activeParcels || [];
  let deliveredParcel: InPostParcelItem | null = null;
  const nextParcels = parcels.map((p) => {
    if (p.id === parcelId && !p.delivered) {
      deliveredParcel = { ...p, delivered: true };
      return deliveredParcel;
    }
    return p;
  });

  const remainingCount = nextParcels.filter((p) => !p.delivered).length;
  const totalRoutePayoutPln = nextParcels.reduce((s, p) => s + p.payoutPln, 0);

  return {
    nextState: {
      ...save,
      energy: Math.max(5, Math.round((save.energy ?? 80) - 2)),
      interactiveJobs: {
        ...jobs,
        inpost: {
          ...jobs.inpost,
          activeParcels: nextParcels,
        },
      },
    },
    deliveredParcel,
    remainingCount,
    allDelivered: nextParcels.length > 0 && remainingCount === 0,
    totalRoutePayoutPln,
  };
}

export function claimInPostRoutePayout(
  save: SaveGame,
  payoutMethod: JobPayoutMethod
): { nextState: SaveGame; paidPln: number; parcelCount: number; message: string } {
  const jobs = getInteractiveJobsState(save);
  const parcels = jobs.inpost.activeParcels || [];
  const deliveredList = parcels.filter((p) => p.delivered);
  const paidPln = deliveredList.reduce((sum, p) => sum + p.payoutPln, 0);
  const parcelCount = deliveredList.length;

  let nextBank = save.bankBalance ?? save.balance ?? 0;
  let nextCash = save.cashBalance ?? 0;
  let nextTransactions = save.transactions || [];

  if (paidPln > 0) {
    if (payoutMethod === 'bank') {
      nextBank = Math.round((nextBank + paidPln) * 100) / 100;
      const tx: BankTransaction = {
        id: `tx-inpost-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        date: save.currentDate,
        title: `Rozliczenie kurierskie InPost (${parcelCount} paczek)`,
        counterparty: 'InPost Sp. z o.o.',
        category: 'salary',
        amount: paidPln,
        balanceAfter: nextBank,
      };
      nextTransactions = [tx, ...nextTransactions].slice(0, 200);
    } else {
      nextCash = Math.round((nextCash + paidPln) * 100) / 100;
    }
  }

  let nextState: SaveGame = {
    ...save,
    bankBalance: nextBank,
    balance: nextBank,
    cashBalance: nextCash,
    transactions: nextTransactions,
    interactiveJobs: {
      ...jobs,
      inpost: {
        ...jobs.inpost,
        activeParcels: [],
        totalParcelsDelivered: (jobs.inpost.totalParcelsDelivered || 0) + parcelCount,
        completedRoutesCount: (jobs.inpost.completedRoutesCount || 0) + (parcelCount > 0 ? 1 : 0),
        totalEarnedPln: Math.round((jobs.inpost.totalEarnedPln || 0) + paidPln),
      },
    },
  };
  if (paidPln > 0 || parcelCount > 0) {
    nextState = recordCareerEarnings(nextState, {
      jobId: 'inpost_courier',
      title: 'Kurier Paczek InPost',
      employer: 'InPost Sp. z o.o. (Oddział Miejski)',
      employmentType: 'inpost',
      contractLabel: 'Umowa kurierska / Rozliczenie paczkowe',
      date: save.currentDate,
      netPln: paidPln,
      addShifts: parcelCount > 0 ? 1 : 0,
    });
    nextState = awardSkillExperience(nextState, {
      logistics: Math.max(1.2, Math.min(4, parcelCount * 0.35)),
      management: 0.3,
    });
  }

  return {
    nextState,
    paidPln,
    parcelCount,
    message: `💰 Rozliczono ${parcelCount} paczek InPost! Wypłacono +${formatPLN(paidPln)} (${
      payoutMethod === 'bank' ? 'przelew na konto mBank' : 'gotówką do portfela'
    }).`,
  };
}
