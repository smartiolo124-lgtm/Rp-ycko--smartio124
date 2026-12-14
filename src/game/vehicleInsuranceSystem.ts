import { addDaysIso, addMonthsIso, formatPLN, getExactAge } from './catalog';
import { OwnedCar } from './cars';
import { createLedgerEntry } from './ledger';
import {
  SaveGame,
  TheftInsurerId,
  TheftPolicyDurationMonths,
  VehicleTheftClaim,
  VehicleTheftPolicy,
} from './types';
import { isLuxuryOrSportCar } from './vehicleTheftSystem';

export interface TheftInsurerSpec {
  id: TheftInsurerId;
  name: string;
  tagline: string;
  baseMonthlyRate: number;
  coverageRatio: number;
  maxCoveragePln: number;
  deductiblePct: number;
  contentsAddonRate: number;
  contentsLimitPln: number;
  luxurySurchargeMult: number;
  claimReviewDays: number;
  exclusions: string[];
}

export const THEFT_INSURERS: TheftInsurerSpec[] = [
  {
    id: 'pzu_autoprotect',
    name: 'PZU AutoProtect',
    tagline: 'Najszersza ochrona kradzieżowa · niski udział własny 5%',
    baseMonthlyRate: 0.0082,
    coverageRatio: 1.0,
    maxCoveragePln: 650000,
    deductiblePct: 5,
    contentsAddonRate: 0.18,
    contentsLimitPln: 25000,
    luxurySurchargeMult: 1.25,
    claimReviewDays: 3,
    exclusions: [
      'Pozostawienie otwartego / niezamkniętego pojazdu bez nadzoru',
      'Brak zgłoszenia kradzieży pojazdu na Policję (numer sprawy KMP/KRADZ)',
      'Szkoda powstała przed rozpoczęciem okresu ochrony lub po wygaśnięciu polisy',
    ],
  },
  {
    id: 'warta_kradziez',
    name: 'Warta Kradzież 24',
    tagline: 'Zrównoważona składka i szybka likwidacja w 48h',
    baseMonthlyRate: 0.0068,
    coverageRatio: 0.95,
    maxCoveragePln: 450000,
    deductiblePct: 10,
    contentsAddonRate: 0.15,
    contentsLimitPln: 15000,
    luxurySurchargeMult: 1.32,
    claimReviewDays: 2,
    exclusions: [
      'Pozostawienie niezamkniętego pojazdu lub kluczyków w środku',
      'Brak protokołu zgłoszenia kradzieży na Policję',
      'Gotówka powyżej limitu klauzuli bagażnika (15 000 zł)',
    ],
  },
  {
    id: 'allianz_mobilnosc',
    name: 'Allianz Mobilność',
    tagline: 'Specjalista od aut premium, motocykli i floty transportowej',
    baseMonthlyRate: 0.0088,
    coverageRatio: 1.0,
    maxCoveragePln: 1200000,
    deductiblePct: 8,
    contentsAddonRate: 0.2,
    contentsLimitPln: 40000,
    luxurySurchargeMult: 1.12,
    claimReviewDays: 3,
    exclusions: [
      'Rażące niedbalstwo (pozostawienie otwartego pojazdu)',
      'Brak zgłoszenia na Policję lub wygaśnięcie polisy przed zdarzeniem',
    ],
  },
  {
    id: 'link4_safedrive',
    name: 'Link4 SafeDrive',
    tagline: 'Budżetowa ochrona dla starszych aut, skuterów i miejskich pojazdów',
    baseMonthlyRate: 0.0052,
    coverageRatio: 0.85,
    maxCoveragePln: 220000,
    deductiblePct: 15,
    contentsAddonRate: 0.14,
    contentsLimitPln: 8000,
    luxurySurchargeMult: 1.45,
    claimReviewDays: 4,
    exclusions: [
      'Pozostawienie otwartych drzwi lub kluczyka w pojeździe',
      'Brak zgłoszenia kradzieży na Policję',
      'Kradzież poza okresem obowiązywania polisy',
    ],
  },
];

export interface InsurableVehicleTarget {
  vehicleId: string;
  vehicleKind: 'car' | 'moto' | 'quad' | 'truck';
  vehicleLabel: string;
  plateNumber: string;
  estimatedValuePln: number;
  hasAlarm: boolean;
  hasImmobilizer: boolean;
  isLuxuryOrSport: boolean;
  isStolen: boolean;
}

export interface TheftQuoteInput {
  insurerId: TheftInsurerId;
  durationMonths: TheftPolicyDurationMonths;
  coversContents: boolean;
  vehicleValuePln: number;
  vehicleKind: 'car' | 'moto' | 'quad' | 'truck';
  hasAlarm?: boolean;
  hasImmobilizer?: boolean;
  isLuxuryOrSport?: boolean;
  ownerAgeYears?: number;
}

export interface TheftQuoteResult {
  insurer: TheftInsurerSpec;
  premiumPln: number;
  monthlyEquivalentPln: number;
  coverageLimitPln: number;
  deductiblePct: number;
  deductiblePln: number;
  contentsCoverageLimitPln: number;
  durationMonths: TheftPolicyDurationMonths;
  coversContents: boolean;
  exclusions: string[];
}

export function getTheftInsurerSpec(id: TheftInsurerId): TheftInsurerSpec {
  return THEFT_INSURERS.find((ins) => ins.id === id) ?? THEFT_INSURERS[0];
}

export function resolveOwnedVehicleKind(car: OwnedCar): 'car' | 'moto' | 'quad' | 'truck' {
  if (car.isTruckCatC || car.config?.isTruckCatC) return 'truck';
  if (car.motoSpec) {
    const cat = String(car.motoSpec.motoCategory || '').toLowerCase();
    if (cat.includes('quad')) return 'quad';
    return 'moto';
  }
  return 'car';
}

export function listInsurableVehicles(save: SaveGame): InsurableVehicleTarget[] {
  const results: InsurableVehicleTarget[] = [];

  for (const car of save.ownedCars || []) {
    if (car.confiscatedByPolice) continue;
    results.push({
      vehicleId: car.id,
      vehicleKind: resolveOwnedVehicleKind(car),
      vehicleLabel: `${car.config.brand} ${car.config.modelName} (${car.year})`,
      plateNumber: car.plateNumber,
      estimatedValuePln: Math.max(2500, Math.round(car.currentValue || car.purchasePrice || 15000)),
      hasAlarm: Boolean(car.hasAlarm),
      hasImmobilizer: Boolean(car.hasImmobilizer),
      isLuxuryOrSport: isLuxuryOrSportCar(car),
      isStolen: car.vehicleStatus === 'skradziony',
    });
  }

  for (const truck of save.trucking?.ownedTrucks || []) {
    if (results.some((r) => r.vehicleId === truck.linkedOwnedCarId || r.vehicleId === truck.uid)) {
      continue;
    }
    results.push({
      vehicleId: truck.uid,
      vehicleKind: 'truck',
      vehicleLabel: `${truck.brand} ${truck.model} (${truck.year})`,
      plateNumber: truck.plate,
      estimatedValuePln: Math.max(45000, Math.round(truck.purchasePrice || 180000)),
      hasAlarm: true,
      hasImmobilizer: true,
      isLuxuryOrSport: false,
      isStolen: false,
    });
  }

  return results;
}

export function quoteVehicleTheftInsurance(input: TheftQuoteInput): TheftQuoteResult {
  const insurer = getTheftInsurerSpec(input.insurerId);
  const safeVal = Math.max(2000, Math.round(input.vehicleValuePln));

  let kindMult = 1.0;
  if (input.vehicleKind === 'moto') kindMult = 1.24;
  else if (input.vehicleKind === 'quad') kindMult = 1.28;
  else if (input.vehicleKind === 'truck') kindMult = 0.88;

  const luxuryMult = input.isLuxuryOrSport ? insurer.luxurySurchargeMult : 1.0;
  const securityDiscount =
    (input.hasAlarm ? 0.1 : 0) + (input.hasImmobilizer ? 0.08 : 0);
  const ageMult =
    typeof input.ownerAgeYears === 'number' && input.ownerAgeYears < 24 ? 1.14 : 1.0;
  const durationDiscount =
    input.durationMonths === 12 ? 0.82 : input.durationMonths === 6 ? 0.9 : 1.0;
  const contentsMult = input.coversContents ? 1 + insurer.contentsAddonRate : 1.0;

  const baseMonthly = Math.max(
    45,
    safeVal * insurer.baseMonthlyRate * kindMult * luxuryMult * (1 - securityDiscount) * ageMult
  );
  const premiumPln = Math.max(
    49,
    Math.round(baseMonthly * input.durationMonths * durationDiscount * contentsMult)
  );
  const coverageLimitPln = Math.min(
    insurer.maxCoveragePln,
    Math.round(safeVal * insurer.coverageRatio)
  );
  const deductiblePln = Math.round((coverageLimitPln * insurer.deductiblePct) / 100);

  return {
    insurer,
    premiumPln,
    monthlyEquivalentPln: Math.round(premiumPln / input.durationMonths),
    coverageLimitPln,
    deductiblePct: insurer.deductiblePct,
    deductiblePln,
    contentsCoverageLimitPln: input.coversContents ? insurer.contentsLimitPln : 0,
    durationMonths: input.durationMonths,
    coversContents: input.coversContents,
    exclusions: [...insurer.exclusions],
  };
}

export function getActiveTheftPolicyForVehicle(
  save: SaveGame,
  vehicleId: string
): VehicleTheftPolicy | null {
  return (
    (save.vehicleTheftPolicies || []).find(
      (p) => p.vehicleId === vehicleId && p.status === 'active'
    ) ?? null
  );
}

export function purchaseVehicleTheftPolicy(
  save: SaveGame,
  params: {
    vehicleId: string;
    insurerId: TheftInsurerId;
    durationMonths: TheftPolicyDurationMonths;
    coversContents: boolean;
    payMethod: 'bank' | 'cash';
  }
): { nextState: SaveGame; policy?: VehicleTheftPolicy; error?: string; message?: string } {
  const target = listInsurableVehicles(save).find((v) => v.vehicleId === params.vehicleId);
  if (!target) {
    return { nextState: save, error: 'Nie znaleziono wskazanego pojazdu do ubezpieczenia.' };
  }
  if (target.isStolen) {
    return {
      nextState: save,
      error: 'Nie można wykupić polisy od kradzieży dla pojazdu oznaczonego jako skradziony.',
    };
  }
  const existingActive = getActiveTheftPolicyForVehicle(save, params.vehicleId);
  if (existingActive) {
    return {
      nextState: save,
      error: `Ten pojazd ma już aktywną polisę od kradzieży (${existingActive.policyNumber} do ${existingActive.endDate}).`,
    };
  }

  const ageYears = getExactAge(save.birthDate, save.currentDate).years;
  const quote = quoteVehicleTheftInsurance({
    insurerId: params.insurerId,
    durationMonths: params.durationMonths,
    coversContents: params.coversContents,
    vehicleValuePln: target.estimatedValuePln,
    vehicleKind: target.vehicleKind,
    hasAlarm: target.hasAlarm,
    hasImmobilizer: target.hasImmobilizer,
    isLuxuryOrSport: target.isLuxuryOrSport,
    ownerAgeYears: ageYears,
  });

  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = save.cashBalance ?? 0;

  if (params.payMethod === 'bank' && bankBal < quote.premiumPln) {
    return {
      nextState: save,
      error: `Brak środków na koncie bankowym (wymagane ${formatPLN(quote.premiumPln)}).`,
    };
  }
  if (params.payMethod === 'cash' && cashBal < quote.premiumPln) {
    return {
      nextState: save,
      error: `Brak gotówki przy sobie (wymagane ${formatPLN(quote.premiumPln)}).`,
    };
  }

  const endDate = addMonthsIso(save.currentDate, params.durationMonths);
  const seq = ((save.vehicleTheftPolicies || []).length + 1).toString().padStart(4, '0');
  const year = save.currentDate.slice(0, 4);
  const policyNumber = `${quote.insurer.id.split('_')[0].toUpperCase()}/KR/${year}/${seq}`;

  const policy: VehicleTheftPolicy = {
    id: `vtp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    policyNumber,
    vehicleId: target.vehicleId,
    vehicleLabel: target.vehicleLabel,
    vehicleKind: target.vehicleKind,
    plateNumber: target.plateNumber,
    insurerId: quote.insurer.id,
    insurerName: quote.insurer.name,
    durationMonths: params.durationMonths,
    premiumPaidPln: quote.premiumPln,
    coverageLimitPln: quote.coverageLimitPln,
    deductiblePct: quote.deductiblePct,
    deductiblePln: quote.deductiblePln,
    coversContents: params.coversContents,
    contentsCoverageLimitPln: quote.contentsCoverageLimitPln,
    exclusions: quote.exclusions,
    startDate: save.currentDate,
    endDate,
    status: 'active',
  };

  const nextBank = params.payMethod === 'bank' ? bankBal - quote.premiumPln : bankBal;
  const nextCash = params.payMethod === 'cash' ? cashBal - quote.premiumPln : cashBal;

  const ledgerEntry = createLedgerEntry({
    date: save.currentDate,
    type: 'expense',
    category: 'transport',
    title: `Polisa kradzieżowa ${quote.insurer.name} (${target.plateNumber})`,
    amount: quote.premiumPln,
    paymentMethod: params.payMethod === 'cash' ? 'cash' : 'bank',
    note: `Polisa ${policyNumber} ważna do ${endDate}`,
  });

  const nextState: SaveGame = {
    ...save,
    bankBalance: nextBank,
    balance: nextBank,
    cashBalance: nextCash,
    ledger: [ledgerEntry, ...(save.ledger || [])].slice(0, 200),
    vehicleTheftPolicies: [policy, ...(save.vehicleTheftPolicies || [])],
  };

  return {
    nextState,
    policy,
    message: `Wykupiono dobrowolną polisę ${policyNumber} (${quote.insurer.name}) ważną do ${endDate} za ${formatPLN(quote.premiumPln)}.`,
  };
}

export function renewVehicleTheftPolicy(
  save: SaveGame,
  policyId: string,
  durationMonths: TheftPolicyDurationMonths,
  payMethod: 'bank' | 'cash'
): { nextState: SaveGame; error?: string; message?: string } {
  const existing = (save.vehicleTheftPolicies || []).find((p) => p.id === policyId);
  if (!existing) {
    return { nextState: save, error: 'Nie znaleziono polisy.' };
  }
  const target = listInsurableVehicles(save).find((v) => v.vehicleId === existing.vehicleId);
  if (!target || target.isStolen) {
    return { nextState: save, error: 'Pojazd nie kwalifikuje się już do przedłużenia ochrony.' };
  }

  const ageYears = getExactAge(save.birthDate, save.currentDate).years;
  const quote = quoteVehicleTheftInsurance({
    insurerId: existing.insurerId,
    durationMonths,
    coversContents: existing.coversContents,
    vehicleValuePln: target.estimatedValuePln,
    vehicleKind: target.vehicleKind,
    hasAlarm: target.hasAlarm,
    hasImmobilizer: target.hasImmobilizer,
    isLuxuryOrSport: target.isLuxuryOrSport,
    ownerAgeYears: ageYears,
  });

  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = save.cashBalance ?? 0;

  if (payMethod === 'bank' && bankBal < quote.premiumPln) {
    return { nextState: save, error: `Brak środków w banku (wymagane ${formatPLN(quote.premiumPln)}).` };
  }
  if (payMethod === 'cash' && cashBal < quote.premiumPln) {
    return { nextState: save, error: `Brak gotówki przy sobie (wymagane ${formatPLN(quote.premiumPln)}).` };
  }

  const baseStart =
    existing.status === 'active' && existing.endDate > save.currentDate
      ? existing.endDate
      : save.currentDate;
  const nextEndDate = addMonthsIso(baseStart, durationMonths);
  const nextBank = payMethod === 'bank' ? bankBal - quote.premiumPln : bankBal;
  const nextCash = payMethod === 'cash' ? cashBal - quote.premiumPln : cashBal;

  const updatedPolicies = (save.vehicleTheftPolicies || []).map((p) =>
    p.id === policyId
      ? {
          ...p,
          status: 'active' as const,
          durationMonths,
          premiumPaidPln: p.premiumPaidPln + quote.premiumPln,
          coverageLimitPln: quote.coverageLimitPln,
          deductiblePln: quote.deductiblePln,
          endDate: nextEndDate,
        }
      : p
  );

  const ledgerEntry = createLedgerEntry({
    date: save.currentDate,
    type: 'expense',
    category: 'transport',
    title: `Przedłużenie polisy ${existing.policyNumber}`,
    amount: quote.premiumPln,
    paymentMethod: payMethod === 'cash' ? 'cash' : 'bank',
    note: `Nowy termin ważności: ${nextEndDate}`,
  });

  return {
    nextState: {
      ...save,
      bankBalance: nextBank,
      balance: nextBank,
      cashBalance: nextCash,
      ledger: [ledgerEntry, ...(save.ledger || [])].slice(0, 200),
      vehicleTheftPolicies: updatedPolicies,
    },
    message: `Przedłużono polisę ${existing.policyNumber} do ${nextEndDate} (-${formatPLN(quote.premiumPln)}).`,
  };
}

export function cancelVehicleTheftPolicy(
  save: SaveGame,
  policyId: string
): { nextState: SaveGame; error?: string; message?: string } {
  const existing = (save.vehicleTheftPolicies || []).find((p) => p.id === policyId);
  if (!existing) {
    return { nextState: save, error: 'Nie znaleziono wskazanej polisy.' };
  }
  if (existing.status !== 'active') {
    return { nextState: save, error: 'Polisa nie jest aktywna.' };
  }

  return {
    nextState: {
      ...save,
      vehicleTheftPolicies: (save.vehicleTheftPolicies || []).map((p) =>
        p.id === policyId
          ? { ...p, status: 'cancelled', cancelledDate: save.currentDate }
          : p
      ),
    },
    message: `Wypowiedziano dobrowolną polisę ${existing.policyNumber}. Ochrona wygasła.`,
  };
}

export function submitVehicleTheftClaim(
  save: SaveGame,
  params: {
    policyId: string;
    policeReportId?: string;
  }
): { nextState: SaveGame; claim?: VehicleTheftClaim; error?: string; message?: string } {
  const policy = (save.vehicleTheftPolicies || []).find((p) => p.id === params.policyId);
  if (!policy) {
    return { nextState: save, error: 'Nie znaleziono wskazanej polisy.' };
  }
  if (policy.status === 'cancelled' || policy.status === 'claimed') {
    return { nextState: save, error: 'Ta polisa została już zamknięta lub rozliczona.' };
  }

  const alreadyOpen = (save.vehicleTheftClaims || []).find(
    (c) =>
      c.policyId === policy.id &&
      (c.status === 'zlozone' || c.status === 'weryfikacja')
  );
  if (alreadyOpen) {
    return {
      nextState: save,
      error: `Roszczenie ${alreadyOpen.claimNumber} dla tej polisy jest już w trakcie rozpatrywania.`,
    };
  }

  const car = (save.ownedCars || []).find((c) => c.id === policy.vehicleId);
  const isWholeStolen = car?.vehicleStatus === 'skradziony';
  const hasContentsTheft = Boolean(car?.lastContentsTheft);

  if (!isWholeStolen && !hasContentsTheft) {
    return {
      nextState: save,
      error: 'Brak zarejestrowanej szkody kradzieżowej na tym pojeździe.',
    };
  }

  if (!isWholeStolen && hasContentsTheft && !policy.coversContents) {
    return {
      nextState: save,
      error: 'Twoja polisa nie obejmuje rozszerzenia kradzieży zawartości schowka i bagażnika.',
    };
  }

  const linkedReport =
    (save.policeTheftReports || []).find((r) => r.id === params.policeReportId) ??
    (save.policeTheftReports || []).find((r) => r.vehicleId === policy.vehicleId);

  const theftKind = isWholeStolen
    ? 'caly_pojazd'
    : car?.lastContentsTheft && car.lastContentsTheft.stolenCashPln > 0 && car.lastContentsTheft.stolenItemsSummary.length > 0
      ? 'zawartosc_i_gotowka'
      : car?.lastContentsTheft && car.lastContentsTheft.stolenCashPln > 0
        ? 'gotowka_ze_schowka'
        : 'przedmioty_z_bagaznika';

  const claimedAmountPln = isWholeStolen
    ? Math.min(
        policy.coverageLimitPln,
        Math.round(car?.currentValue || car?.purchasePrice || policy.coverageLimitPln)
      )
    : Math.min(
        policy.contentsCoverageLimitPln,
        Math.round(
          (car?.lastContentsTheft?.stolenCashPln || 0) +
            (car?.lastContentsTheft?.stolenItemsSummary?.length || 0) * 180
        )
      );

  const spec = getTheftInsurerSpec(policy.insurerId);
  const resolveDate = addDaysIso(save.currentDate, spec.claimReviewDays);
  const wasUnlocked = isWholeStolen
    ? car?.stolenWasLocked === false
    : car?.lastContentsTheft?.wasLocked === false;

  const seq = ((save.vehicleTheftClaims || []).length + 1).toString().padStart(4, '0');
  const claimNumber = `SZK/${save.currentDate.slice(0, 4)}/${seq}`;

  const claim: VehicleTheftClaim = {
    id: `vtc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    claimNumber,
    policyId: policy.id,
    policyNumber: policy.policyNumber,
    insurerName: policy.insurerName,
    vehicleId: policy.vehicleId,
    vehicleLabel: policy.vehicleLabel,
    theftKind,
    policeCaseNumber: linkedReport?.caseNumber,
    submittedDate: save.currentDate,
    resolveDate,
    claimedAmountPln: Math.max(0, claimedAmountPln),
    deductibleAppliedPln: isWholeStolen ? policy.deductiblePln : Math.round(policy.deductiblePln * 0.25),
    approvedPayoutPln: 0,
    status: 'zlozone',
    decisionReason: `Zgłoszenie przyjęte. Weryfikacja dokumentacji trwa do ${resolveDate}.`,
    wasUnlockedAtTheft: wasUnlocked,
  };

  return {
    nextState: {
      ...save,
      vehicleTheftClaims: [claim, ...(save.vehicleTheftClaims || [])],
    },
    claim,
    message: `Złożono roszczenie ${claimNumber} do ${policy.insurerName}. Decyzja zapadnie ok. ${resolveDate}.`,
  };
}

export function tickVehicleTheftInsuranceDaily(
  save: SaveGame,
  currentDate: string
): { nextState: SaveGame; highlights: string[] } {
  const highlights: string[] = [];
  let policies = [...(save.vehicleTheftPolicies || [])];
  let claims = [...(save.vehicleTheftClaims || [])];
  let changed = false;

  policies = policies.map((p) => {
    if (p.status === 'active' && currentDate > p.endDate) {
      changed = true;
      return { ...p, status: 'expired' as const };
    }
    return p;
  });

  let bankGain = 0;
  const ledgerAdds: ReturnType<typeof createLedgerEntry>[] = [];

  claims = claims.map((c) => {
    if (c.status === 'wyplacone' || c.status === 'odmowa') return c;

    if (c.status === 'zlozone' && currentDate > c.submittedDate && currentDate < c.resolveDate) {
      changed = true;
      return {
        ...c,
        status: 'weryfikacja' as const,
        decisionReason: `Likwidator szkód ${c.insurerName} analizuje akta policyjne i warunki polisy.`,
      };
    }

    if (currentDate >= c.resolveDate) {
      changed = true;
      const policy = policies.find((p) => p.id === c.policyId);
      const car = (save.ownedCars || []).find((o) => o.id === c.vehicleId);
      const policeReport = (save.policeTheftReports || []).find(
        (r) => r.caseNumber === c.policeCaseNumber || r.vehicleId === c.vehicleId
      );

      if (!policy || policy.status === 'cancelled') {
        return {
          ...c,
          status: 'odmowa' as const,
          approvedPayoutPln: 0,
          decisionReason: 'Odmowa wypłaty — brak ważnej polisy w chwili zdarzenia.',
        };
      }

      if (c.wasUnlockedAtTheft) {
        return {
          ...c,
          status: 'odmowa' as const,
          approvedPayoutPln: 0,
          decisionReason:
            'Odmowa wypłaty (wyłączenie OWU) — pojazd pozostawiono niezamknięty bez zabezpieczenia zamków.',
        };
      }

      if (c.theftKind === 'caly_pojazd' && !c.policeCaseNumber && !policeReport) {
        return {
          ...c,
          status: 'odmowa' as const,
          approvedPayoutPln: 0,
          decisionReason:
            'Odmowa wypłaty — brak obowiązkowego zgłoszenia kradzieży pojazdu na Policję.',
        };
      }

      if (c.theftKind === 'caly_pojazd' && car && car.vehicleStatus !== 'skradziony') {
        return {
          ...c,
          status: 'odmowa' as const,
          vehicleRecovered: true,
          approvedPayoutPln: 0,
          decisionReason: 'Szkoda umorzona — skradziony pojazd został wcześniej odzyskany.',
        };
      }

      const payout = Math.max(0, Math.round(c.claimedAmountPln - c.deductibleAppliedPln));
      bankGain += payout;

      if (c.theftKind === 'caly_pojazd') {
        policies = policies.map((p) =>
          p.id === policy.id ? { ...p, status: 'claimed' as const } : p
        );
      }

      ledgerAdds.push(
        createLedgerEntry({
          date: currentDate,
          type: 'income',
          category: 'transport',
          title: `Odszkodowanie kradzieżowe (${c.claimNumber})`,
          amount: payout,
          paymentMethod: 'bank',
          note: `${c.insurerName} · ${c.vehicleLabel}`,
        })
      );
      highlights.push(
        `🛡️ ${c.insurerName}: wypłacono ${formatPLN(payout)} odszkodowania (${c.claimNumber}).`
      );

      return {
        ...c,
        status: 'wyplacone' as const,
        approvedPayoutPln: payout,
        paidDate: currentDate,
        decisionReason: `Szkoda uznana. Wypłacono ${formatPLN(payout)} na rachunek bankowy (po potrąceniu udziału własnego ${formatPLN(c.deductibleAppliedPln)}).`,
      };
    }

    return c;
  });

  if (!changed) return { nextState: save, highlights: [] };

  const curBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const nextBank = curBank + bankGain;

  return {
    nextState: {
      ...save,
      bankBalance: nextBank,
      balance: nextBank,
      ledger: ledgerAdds.length > 0 ? [...ledgerAdds, ...(save.ledger || [])].slice(0, 200) : save.ledger,
      vehicleTheftPolicies: policies,
      vehicleTheftClaims: claims,
    },
    highlights,
  };
}

export function formatTheftInsuranceSummaryLine(policy: VehicleTheftPolicy): string {
  return `${policy.insurerName} (${policy.policyNumber}) · Limit ${formatPLN(policy.coverageLimitPln)} · do ${policy.endDate}`;
}
