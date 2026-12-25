import { getExactAge, JOBS_CATALOG } from './catalog';
import { getPoliceSystemState } from './policeSystem';
import type { JobOffer, SaveGame } from './types';

export type HealthInsuranceSource =
  | 'umowa_pl'
  | 'umowa_abroad'
  | 'police'
  | 'trucking'
  | 'student_minor'
  | 'black_market_abroad'
  | 'black_market_pl'
  | 'uninsured_default';

export interface HealthInsuranceStatus {
  insured: boolean;
  isBlackMarket: boolean;
  isAbroadUninsured: boolean;
  source: HealthInsuranceSource;
  costMultiplier: number;
  sorBaseIfUninsuredPln: number;
  minBillPln: number;
  label: string;
  shortLabel: string;
  reason: string;
}

export function isPlayerJobBlackMarket(save: SaveGame, job?: JobOffer | null): boolean {
  const targetJobId = job?.id ?? save.currentJobId;
  if (!targetJobId) return false;
  const contract = save.olxEmploymentContract;
  return Boolean(contract && contract.jobId === targetJobId && contract.contractType === 'na_czarno');
}

export function isPlayerJobAbroad(save: SaveGame, job?: JobOffer | null): boolean {
  const targetJob =
    job ?? (save.currentJobId ? JOBS_CATALOG.find((j) => j.id === save.currentJobId) ?? null : null);
  if (targetJob?.isAbroad) return true;
  if (
    targetJob &&
    save.olxEmploymentContract &&
    save.olxEmploymentContract.jobId === targetJob.id &&
    save.olxEmploymentContract.isAbroad
  ) {
    return true;
  }
  return false;
}

/**
 * Resolves whether the player has active health insurance coverage (free 0 zł treatment)
 * or is working undeclared ("na czarno") and faces elevated / huge uninsured medical bills.
 *
 * Rules:
 * - Signed employment contract ('umowa') in Poland or abroad -> INSURED (0 zł free treatment)
 * - Active Police career or Trucking company employment -> INSURED (0 zł free treatment)
 * - Minor (< 18) or actively in school -> INSURED (NFZ uczniowskie, 0 zł)
 * - Working 'na czarno' abroad -> UNINSURED, HUGE medical bills (7×, min 6 500–48 000 zł)
 * - Working 'na czarno' in Poland -> UNINSURED, elevated private bills (2.5×, SOR 1 200 zł)
 * - Otherwise (default adult without contract) -> standard base pricing (1×)
 */
export function getPlayerHealthInsuranceStatus(save: SaveGame): HealthInsuranceStatus {
  const activeJob = save.currentJobId
    ? JOBS_CATALOG.find((j) => j.id === save.currentJobId) ?? null
    : null;
  const contract = save.olxEmploymentContract;
  const matchesContract = Boolean(activeJob && contract && contract.jobId === activeJob.id);

  // 1. Explicitly working "na czarno" (undeclared cash work — NO health insurance!)
  if (activeJob && matchesContract && contract?.contractType === 'na_czarno') {
    const abroad = Boolean(activeJob.isAbroad || contract.isAbroad);
    if (abroad) {
      const countryText = activeJob.country || contract.country || 'za granicą';
      return {
        insured: false,
        isBlackMarket: true,
        isAbroadUninsured: true,
        source: 'black_market_abroad',
        costMultiplier: 7.0,
        sorBaseIfUninsuredPln: 6500,
        minBillPln: 6500,
        label: `Brak ubezpieczenia zdrowotnego (praca na czarno — ${countryText})`,
        shortLabel: 'Brak (na czarno za granicą)',
        reason: `Pracujesz na czarno (${countryText}) bez opłacanych składek zdrowotnych. W razie wizyty, urazu lub wypadku płacisz pełne, ogromne koszty leczenia!`,
      };
    }
    return {
      insured: false,
      isBlackMarket: true,
      isAbroadUninsured: false,
      source: 'black_market_pl',
      costMultiplier: 2.5,
      sorBaseIfUninsuredPln: 1200,
      minBillPln: 700,
      label: 'Brak ubezpieczenia NFZ (praca na czarno w Polsce)',
      shortLabel: 'Brak (na czarno PL)',
      reason: 'Pracujesz na czarno bez podpisanej umowy i składek NFZ. Wizyty i leczenie są płatne po podwyższonej stawce prywatnej.',
    };
  }

  // 2. Formally employed with signed contract ('umowa') in Poland or abroad -> FREE 0 zł treatment
  if (activeJob && (activeJob.category === 'etat' || (matchesContract && contract?.contractType === 'umowa'))) {
    const abroad = Boolean(activeJob.isAbroad || (matchesContract && contract?.isAbroad));
    const countryText = activeJob.country || (matchesContract ? contract?.country : undefined) || 'Polska';
    return {
      insured: true,
      isBlackMarket: false,
      isAbroadUninsured: false,
      source: abroad ? 'umowa_abroad' : 'umowa_pl',
      costMultiplier: 0,
      sorBaseIfUninsuredPln: 0,
      minBillPln: 0,
      label: abroad
        ? `Ubezpieczenie z umowy o pracę (${countryText}) — leczenie 0 zł`
        : 'Ubezpieczenie NFZ z umowy o pracę — leczenie 0 zł',
      shortLabel: abroad ? `Ubezpieczony (${countryText})` : 'Ubezpieczony (NFZ)',
      reason: `Masz podpisaną umowę o pracę (${activeJob.employer}) — składki zdrowotne są opłacane, dlatego leczenie jest bezpłatne (0 zł).`,
    };
  }

  // 3. Police career or formal trucking contract -> FREE 0 zł treatment
  const policeState = getPoliceSystemState(save);
  if (policeState.career.enrolled) {
    return {
      insured: true,
      isBlackMarket: false,
      isAbroadUninsured: false,
      source: 'police',
      costMultiplier: 0,
      sorBaseIfUninsuredPln: 0,
      minBillPln: 0,
      label: 'Ubezpieczenie mundurowe (Policja / NFZ) — leczenie 0 zł',
      shortLabel: 'Ubezpieczony (Policja)',
      reason: 'Służba w Policji zapewnia pełne ubezpieczenie zdrowotne — leczenie jest bezpłatne (0 zł).',
    };
  }
  if (save.trucking?.activeEmployment) {
    return {
      insured: true,
      isBlackMarket: false,
      isAbroadUninsured: false,
      source: 'trucking',
      costMultiplier: 0,
      sorBaseIfUninsuredPln: 0,
      minBillPln: 0,
      label: 'Ubezpieczenie z etatu transportowego — leczenie 0 zł',
      shortLabel: 'Ubezpieczony (etat)',
      reason: 'Umowa o pracę w firmie transportowej zapewnia bezpłatne leczenie (0 zł).',
    };
  }

  // 4. Minors (< 18) or active students -> NFZ uczniowskie
  const ageYears = getExactAge(save.birthDate, save.currentDate).years;
  if (ageYears < 18 || save.inSchool) {
    return {
      insured: true,
      isBlackMarket: false,
      isAbroadUninsured: false,
      source: 'student_minor',
      costMultiplier: 0,
      sorBaseIfUninsuredPln: 0,
      minBillPln: 0,
      label: 'Ubezpieczenie NFZ (uczeń / niepełnoletni) — leczenie 0 zł',
      shortLabel: 'Ubezpieczony (NFZ)',
      reason: 'Jako osoba ucząca się lub niepełnoletnia masz bezpłatną opiekę zdrowotną NFZ (0 zł).',
    };
  }

  // 5. Default adult without formal employment contract
  return {
    insured: false,
    isBlackMarket: false,
    isAbroadUninsured: false,
    source: 'uninsured_default',
    costMultiplier: 1.0,
    sorBaseIfUninsuredPln: 0,
    minBillPln: 0,
    label: 'Brak stałej umowy o pracę (stawki standardowe)',
    shortLabel: 'Bez umowy (standard)',
    reason: 'Podpisz umowę o pracę (etat), aby uzyskać pełne ubezpieczenie zdrowotne i leczyć się za 0 zł.',
  };
}

export function calculateInsuredMedicalCost(
  save: SaveGame,
  baseCostPln: number,
  options?: {
    isHospitalSor?: boolean;
    isWorkInjury?: boolean;
    severity?: 'minor' | 'moderate' | 'severe' | 'critical';
    serviceId?: 'nfz_free' | 'checkup' | 'private_iv' | 'detox';
  }
): {
  costPln: number;
  baseCostPln: number;
  coveredByInsurance: boolean;
  insurance: HealthInsuranceStatus;
} {
  const insurance = getPlayerHealthInsuranceStatus(save);

  if (insurance.insured) {
    return {
      costPln: 0,
      baseCostPln,
      coveredByInsurance: true,
      insurance,
    };
  }

  if (insurance.isAbroadUninsured) {
    // Huge realistic foreign private medical bills without insurance
    let cost = Math.round(Math.max(baseCostPln, 0) * insurance.costMultiplier);
    if (options?.serviceId === 'nfz_free' || options?.isHospitalSor) cost = Math.max(cost, 6500);
    else if (options?.serviceId === 'checkup') cost = Math.max(cost, 8500);
    else if (options?.serviceId === 'private_iv') cost = Math.max(cost, 14500);
    else if (options?.serviceId === 'detox') cost = Math.max(cost, 28000);
    else if (options?.isWorkInjury) {
      const floor =
        options.severity === 'critical'
          ? 48000
          : options.severity === 'severe'
            ? 32000
            : options.severity === 'moderate'
              ? 20000
              : 12000;
      cost = Math.max(cost, floor);
    } else if (baseCostPln > 0) {
      cost = Math.max(cost, 15000);
    } else if (options?.severity) {
      cost = 12000;
    }
    return { costPln: cost, baseCostPln, coveredByInsurance: false, insurance };
  }

  if (insurance.isBlackMarket) {
    // Undeclared work in Poland -> elevated private billing without NFZ
    let cost = Math.round(Math.max(baseCostPln, 0) * insurance.costMultiplier);
    if (options?.serviceId === 'nfz_free' || options?.isHospitalSor) cost = Math.max(cost, 1200);
    else if (options?.isWorkInjury) {
      const floor =
        options.severity === 'critical'
          ? 12000
          : options.severity === 'severe'
            ? 7500
            : options.severity === 'moderate'
              ? 4200
              : 2000;
      cost = Math.max(cost, floor);
    }
    return { costPln: cost, baseCostPln, coveredByInsurance: false, insurance };
  }

  return {
    costPln: Math.max(0, Math.round(baseCostPln)),
    baseCostPln,
    coveredByInsurance: false,
    insurance,
  };
}
