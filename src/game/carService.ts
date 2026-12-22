import type {
  AcInsuranceTier,
  CarExhaustStyle,
  CarSpoilerStyle,
  CarWarrantyState,
  CarWheelSizeInch,
  CarWheelSpokeStyle,
  CarWindowTintPct,
  OwnedCar,
} from './cars';
import type { VehicleFault } from './usedCars';
import { addDaysISO, addMonthsISO, addYearsISO } from './catalog';
import type { MechanicFacilityType, MechanicServiceOrder, MechanicTuningPatch, SaveGame } from './types';
import { resolveVehiclePhysicsSpec } from './vehiclePhysics';

export interface BrandWarrantySpec {
  brand: string;
  standardYears: number;
  standardKmLimit: number | null; // null = bez limitu km
  standardNote: string;
  freeServiceYears?: number;
  extendedProgramName: string;
  maxTotalYears: number;
  maxKmLimit: number | null;
  pricingMode: 'fixed_range' | 'annual_range' | 'porsche_packs' | 'maserati_pack' | 'toyota_relax';
  costMinPln: number;
  costMaxPln: number;
  costSummaryLabel: string;
  hybridBatteryYearsLimit?: number;
  toyotaInspectionMinPln?: number;
  toyotaInspectionMaxPln?: number;
  extensionNote: string;
}

export const BRAND_WARRANTY_SPECS: Record<string, BrandWarrantySpec> = {
  Audi: {
    brand: 'Audi',
    standardYears: 2,
    standardKmLimit: null,
    standardNote: '2 lata bez limitu km (często 4 lata / 120 000 km w pakiecie)',
    extendedProgramName: 'Audi Extensive',
    maxTotalYears: 5,
    maxKmLimit: 150000,
    pricingMode: 'fixed_range',
    costMinPln: 3500,
    costMaxPln: 9500,
    costSummaryLabel: '3 500 – 9 500 PLN (zależnie od modelu i limitu km)',
    extensionNote: 'Maksymalne przedłużenie (Audi Extensive): do 5 lat lub 150 000 km.',
  },
  'Mercedes-Benz': {
    brand: 'Mercedes-Benz',
    standardYears: 2,
    standardKmLimit: null,
    standardNote: '2 lata bez limitu km',
    extendedProgramName: 'Mercedes-Benz Extended Warranty',
    maxTotalYears: 5,
    maxKmLimit: 200000,
    pricingMode: 'fixed_range',
    costMinPln: 4000,
    costMaxPln: 12000,
    costSummaryLabel: '4 000 – 12 000 PLN',
    extensionNote: 'Maksymalne przedłużenie: do 5 lat lub 200 000 km.',
  },
  BMW: {
    brand: 'BMW',
    standardYears: 2,
    standardKmLimit: null,
    standardNote: '2 lata bez limitu km',
    extendedProgramName: 'BMW Repair Inclusive',
    maxTotalYears: 6,
    maxKmLimit: 200000,
    pricingMode: 'fixed_range',
    costMinPln: 3800,
    costMaxPln: 11500,
    costSummaryLabel: '3 800 – 11 500 PLN',
    extensionNote: 'Maksymalne przedłużenie (BMW Repair Inclusive): do 5 lub 6 lat / 200 000 km.',
  },
  Volkswagen: {
    brand: 'Volkswagen',
    standardYears: 2,
    standardKmLimit: null,
    standardNote: '2 lata bez limitu km',
    extendedProgramName: 'VW Safe+',
    maxTotalYears: 5,
    maxKmLimit: 150000,
    pricingMode: 'fixed_range',
    costMinPln: 1800,
    costMaxPln: 4800,
    costSummaryLabel: '1 800 – 4 800 PLN',
    extensionNote: 'Maksymalne przedłużenie (VW Safe+): do 5 lat lub 150 000 km.',
  },
  Renault: {
    brand: 'Renault',
    standardYears: 2,
    standardKmLimit: null,
    standardNote: '2 lata bez limitu km',
    extendedProgramName: 'Gwarancja Odnawialna',
    maxTotalYears: 7,
    maxKmLimit: 150000,
    pricingMode: 'annual_range',
    costMinPln: 1500,
    costMaxPln: 3900,
    costSummaryLabel: '1 500 – 3 900 PLN (lub ok. 600–900 PLN rocznie przy przeglądach)',
    extensionNote: 'Maksymalne przedłużenie (Gwarancja Odnawialna): do 7 lat lub 150 000 km.',
  },
  Porsche: {
    brand: 'Porsche',
    standardYears: 2,
    standardKmLimit: null,
    standardNote: '2 lata bez limitu km',
    extendedProgramName: 'Porsche Approved',
    maxTotalYears: 15,
    maxKmLimit: 200000,
    pricingMode: 'porsche_packs',
    costMinPln: 6500,
    costMaxPln: 11000,
    costSummaryLabel: '6 500 – 11 000 PLN za każdy dodatkowy rok (pakiety na 1, 2 lub 3 lata)',
    extensionNote: 'Maksymalne przedłużenie (Porsche Approved): do 15 lat lub 200 000 km.',
  },
  Ferrari: {
    brand: 'Ferrari',
    standardYears: 3,
    standardKmLimit: null,
    standardNote: '3 lata bez limitu km (+ 7 lat darmowego serwisu)',
    freeServiceYears: 7,
    extendedProgramName: 'Power / Warranty Extension',
    maxTotalYears: 7,
    maxKmLimit: null,
    pricingMode: 'annual_range',
    costMinPln: 18000,
    costMaxPln: 32000,
    costSummaryLabel: '18 000 – 32 000 PLN rocznie',
    hybridBatteryYearsLimit: 16,
    extensionNote: 'Maksymalne przedłużenie (Power / Warranty Extension): do 5–7 lat (bateria w hybrydach do 16 lat).',
  },
  Lamborghini: {
    brand: 'Lamborghini',
    standardYears: 3,
    standardKmLimit: null,
    standardNote: '3 lata bez limitu km',
    extendedProgramName: 'Selezione Warranty Extension',
    maxTotalYears: 10,
    maxKmLimit: null,
    pricingMode: 'annual_range',
    costMinPln: 16000,
    costMaxPln: 28000,
    costSummaryLabel: '16 000 – 28 000 PLN rocznie',
    extensionNote: 'Maksymalne przedłużenie (Selezione Warranty Extension): do 10 lat.',
  },
  Maserati: {
    brand: 'Maserati',
    standardYears: 3,
    standardKmLimit: null,
    standardNote: '3 lata bez limitu km',
    extendedProgramName: 'Maserati Extended Warranty',
    maxTotalYears: 5,
    maxKmLimit: null,
    pricingMode: 'maserati_pack',
    costMinPln: 9000,
    costMaxPln: 16000,
    costSummaryLabel: '9 000 – 16 000 PLN (za 4. i 5. rok)',
    extensionNote: 'Maksymalne przedłużenie (Extended Warranty): do 5 lat bez limitu km.',
  },
  Toyota: {
    brand: 'Toyota',
    standardYears: 3,
    standardKmLimit: 100000,
    standardNote: '3 lata lub 100 000 km',
    extendedProgramName: 'Toyota Relax',
    maxTotalYears: 10,
    maxKmLimit: 185000,
    pricingMode: 'toyota_relax',
    costMinPln: 0,
    costMaxPln: 0,
    toyotaInspectionMinPln: 1000,
    toyotaInspectionMaxPln: 1800,
    costSummaryLabel: '0 PLN (aktywowana bezpłatnie na 12 mies. / 15 000 km przy przeglądzie w ASO: 1 000 – 1 800 PLN)',
    extensionNote: 'Maksymalne przedłużenie (Toyota Relax): do 10 lat lub 185 000 km.',
  },
  'Rolls-Royce': {
    brand: 'Rolls-Royce',
    standardYears: 4,
    standardKmLimit: null,
    standardNote: '4 lata bez limitu km (+ serwis Bespoke)',
    freeServiceYears: 4,
    extendedProgramName: 'Rolls-Royce Provenance',
    maxTotalYears: 10,
    maxKmLimit: null,
    pricingMode: 'annual_range',
    costMinPln: 22000,
    costMaxPln: 36000,
    costSummaryLabel: '22 000 – 36 000 PLN rocznie',
    extensionNote: 'Maksymalne przedłużenie (Provenance): do 10 lat bez limitu km.',
  },
  MAN: {
    brand: 'MAN',
    standardYears: 2,
    standardKmLimit: null,
    standardNote: '2 lata bez limitu km (układ napędowy i nadwozie dostawcze)',
    extendedProgramName: 'MAN Care Extended',
    maxTotalYears: 5,
    maxKmLimit: 250000,
    pricingMode: 'fixed_range',
    costMinPln: 2900,
    costMaxPln: 6800,
    costSummaryLabel: '2 900 – 6 800 PLN',
    hybridBatteryYearsLimit: 8,
    extensionNote: 'Maksymalne przedłużenie (MAN Care Extended): do 5 lat lub 250 000 km.',
  },
  Kia: {
    brand: 'Kia',
    standardYears: 7,
    standardKmLimit: 150000,
    standardNote: '7 lat lub 150 000 km (bateria EV: 8 lat / 160 000 km)',
    extendedProgramName: 'Kia Care Plus PBV',
    maxTotalYears: 7,
    maxKmLimit: 200000,
    pricingMode: 'fixed_range',
    costMinPln: 1900,
    costMaxPln: 4200,
    costSummaryLabel: '1 900 – 4 200 PLN',
    hybridBatteryYearsLimit: 8,
    extensionNote: 'Standardowo 7 lat / 150 000 km; z Kia Care Plus limit do 200 000 km.',
  },
  Maxus: {
    brand: 'Maxus',
    standardYears: 5,
    standardKmLimit: 160000,
    standardNote: '5 lat lub 160 000 km (bateria EV: 8 lat / 200 000 km)',
    extendedProgramName: 'Maxus Pro Fleet Care',
    maxTotalYears: 6,
    maxKmLimit: 220000,
    pricingMode: 'fixed_range',
    costMinPln: 2100,
    costMaxPln: 4900,
    costSummaryLabel: '2 100 – 4 900 PLN',
    hybridBatteryYearsLimit: 8,
    extensionNote: 'Maksymalne przedłużenie (Maxus Pro Fleet Care): do 6 lat lub 220 000 km.',
  },
};

export const ALL_WARRANTY_TABLE_BRANDS = [
  'Audi',
  'Mercedes-Benz',
  'BMW',
  'Volkswagen',
  'Renault',
  'Porsche',
  'Ferrari',
  'Lamborghini',
  'Maserati',
  'Toyota',
  'MAN',
  'Kia',
  'Maxus',
] as const;

export function getBrandWarrantySpec(brand: string): BrandWarrantySpec {
  return BRAND_WARRANTY_SPECS[brand] ?? BRAND_WARRANTY_SPECS.Volkswagen;
}

export function buildInitialCarWarranty(
  brand: string,
  purchaseDate: string,
  extraIds: string[] = []
): CarWarrantyState {
  const spec = getBrandWarrantySpec(brand);
  // Audi often has 4 yrs / 120 000 km pack if sport/performance/extra selected; Ferrari gets 7 yrs free service automatically
  const hasAudiFourYrPack =
    brand === 'Audi' && extraIds.some((id) => id.includes('warranty') || id.includes('ext'));
  const startYears = hasAudiFourYrPack ? 4 : spec.standardYears;
  const startKmLimit = hasAudiFourYrPack ? 120000 : spec.standardKmLimit;
  const standardExpiresDate = addYearsISO(purchaseDate, startYears);
  const freeServiceExpiresDate = spec.freeServiceYears
    ? addYearsISO(purchaseDate, spec.freeServiceYears)
    : undefined;

  return {
    brand: spec.brand,
    programName: hasAudiFourYrPack
      ? 'Gwarancja Fabryczna Audi (Pakiet 4 lata / 120 000 km)'
      : `Gwarancja Fabryczna ${spec.brand} (GRATIS 0 PLN)`,
    standardYears: startYears,
    standardKmLimit: startKmLimit,
    standardExpiresDate,
    freeServiceYears: spec.freeServiceYears,
    freeServiceExpiresDate,
    extendedProgramName: spec.extendedProgramName,
    maxExtensionYears: spec.maxTotalYears,
    maxExtensionKmLimit: spec.maxKmLimit,
    extendedUntilYears: startYears,
    extendedExpiresDate: standardExpiresDate,
    extendedKmLimit: startKmLimit,
    totalExtensionPaidPln: 0,
    hybridBatteryYearsLimit: spec.hybridBatteryYearsLimit,
  };
}

export interface CarWarrantyStatus {
  hasWarrantyRecord: boolean;
  isActive: boolean;
  isStandardActive: boolean;
  isExtendedActive: boolean;
  hasFreeServiceActive: boolean;
  activeProgramLabel: string;
  expiresDate: string | null;
  kmLimit: number | null;
  remainingYearsApprox: number;
  reasonIfInactive?: string;
}

export function getCarWarrantyStatus(
  car: OwnedCar,
  currentDate: string
): CarWarrantyStatus {
  if (car.source !== 'showroom' && !car.warranty) {
    return {
      hasWarrantyRecord: false,
      isActive: false,
      isStandardActive: false,
      isExtendedActive: false,
      hasFreeServiceActive: false,
      activeProgramLabel: 'Brak gwarancji fabrycznej (auto używane)',
      expiresDate: null,
      kmLimit: null,
      remainingYearsApprox: 0,
      reasonIfInactive: 'Pojazd z rynku wtórnego — obowiązuje ubezpieczenie AC/AC+.',
    };
  }

  const w = car.warranty ?? buildInitialCarWarranty(car.config.brand, car.acquiredDate || currentDate, car.config.extraIds);
  const stdDateOk = currentDate <= w.standardExpiresDate;
  const stdKmOk = w.standardKmLimit == null || car.mileageKm <= w.standardKmLimit;
  const isStandardActive = stdDateOk && stdKmOk;

  const extDateOk = currentDate <= w.extendedExpiresDate;
  const extKmOk = w.extendedKmLimit == null || car.mileageKm <= w.extendedKmLimit;
  const isExtendedActive = !isStandardActive && extDateOk && extKmOk && w.extendedUntilYears > w.standardYears;

  const isActive = isStandardActive || isExtendedActive;
  const hasFreeServiceActive = Boolean(w.freeServiceExpiresDate && currentDate <= w.freeServiceExpiresDate);
  const activeExpires = isActive ? (w.extendedExpiresDate > w.standardExpiresDate ? w.extendedExpiresDate : w.standardExpiresDate) : w.extendedExpiresDate;
  const activeKmLimit = isExtendedActive ? w.extendedKmLimit : w.standardKmLimit;

  const msLeft = new Date(`${activeExpires}T00:00:00`).getTime() - new Date(`${currentDate}T00:00:00`).getTime();
  const remainingYearsApprox = Math.max(0, Math.round((msLeft / (365.25 * 86400000)) * 10) / 10);

  let reasonIfInactive: string | undefined;
  if (!isActive) {
    if (currentDate > w.extendedExpiresDate) {
      reasonIfInactive = `Gwarancja wygasła ${w.extendedExpiresDate}.`;
    } else if (w.extendedKmLimit != null && car.mileageKm > w.extendedKmLimit) {
      reasonIfInactive = `Przekroczono limit ${w.extendedKmLimit.toLocaleString('pl-PL')} km.`;
    }
  }

  return {
    hasWarrantyRecord: true,
    isActive,
    isStandardActive,
    isExtendedActive,
    hasFreeServiceActive,
    activeProgramLabel: isExtendedActive
      ? w.extendedProgramName
      : isStandardActive
        ? w.programName
        : `Wygasła (${w.extendedProgramName})`,
    expiresDate: activeExpires,
    kmLimit: activeKmLimit,
    remainingYearsApprox,
    reasonIfInactive,
  };
}

export interface WarrantyExtensionOffer {
  id: string;
  label: string;
  description: string;
  addYears: number;
  targetTotalYears: number;
  targetKmLimit: number | null;
  warrantyFeePln: number;
  inspectionFeePln: number;
  totalPricePln: number;
  vipDiscountAppliedPln: number;
}

export function getWarrantyExtensionOffers(
  car: OwnedCar,
  currentDate: string
): WarrantyExtensionOffer[] {
  if (car.source !== 'showroom' && !car.warranty) return [];
  const spec = getBrandWarrantySpec(car.config.brand);
  const w = car.warranty ?? buildInitialCarWarranty(car.config.brand, car.acquiredDate || currentDate, car.config.extraIds);
  const currentCoveredYears = Math.max(w.standardYears, w.extendedUntilYears);
  if (currentCoveredYears >= spec.maxTotalYears) return [];
  if (spec.maxKmLimit != null && car.mileageKm >= spec.maxKmLimit) return [];

  const priceRatio = Math.max(0, Math.min(1, (car.purchasePrice - 90000) / 1400000));
  const lerp = (minV: number, maxV: number) => Math.round((minV + (maxV - minV) * priceRatio) / 50) * 50;
  const vipMultiplier = car.acTier === 'vip_all_risk' && car.acPolicyActive ? 0.75 : 1;

  const offers: WarrantyExtensionOffer[] = [];

  if (spec.pricingMode === 'toyota_relax') {
    const inspectionFee = lerp(spec.toyotaInspectionMinPln ?? 1000, spec.toyotaInspectionMaxPln ?? 1800);
    offers.push({
      id: 'toyota_relax_1y',
      label: 'Toyota Relax (+12 mies. / +15 000 km)',
      description: 'Przedłużenie gwarancji kosztuje 0 PLN! Płacisz wyłącznie za coroczny przegląd w ASO Toyota.',
      addYears: 1,
      targetTotalYears: Math.min(spec.maxTotalYears, currentCoveredYears + 1),
      targetKmLimit: Math.min(spec.maxKmLimit ?? 185000, Math.max(100000, car.mileageKm + 15000)),
      warrantyFeePln: 0,
      inspectionFeePln: inspectionFee,
      totalPricePln: inspectionFee,
      vipDiscountAppliedPln: 0,
    });
    return offers;
  }

  if (spec.pricingMode === 'porsche_packs') {
    for (const yrs of [1, 2, 3] as const) {
      if (currentCoveredYears + yrs <= spec.maxTotalYears) {
        const annual = lerp(spec.costMinPln, spec.costMaxPln);
        const multiDiscount = yrs === 3 ? 0.92 : yrs === 2 ? 0.96 : 1;
        const baseTotal = Math.round((annual * yrs * multiDiscount) / 50) * 50;
        const finalTotal = Math.round((baseTotal * vipMultiplier) / 10) * 10;
        offers.push({
          id: `porsche_approved_${yrs}y`,
          label: `Porsche Approved — Pakiet ${yrs} ${yrs === 1 ? 'rok' : 'lata'}`,
          description: `Ochrona do ${currentCoveredYears + yrs} lat / ${spec.maxKmLimit?.toLocaleString('pl-PL')} km (${annual.toLocaleString('pl-PL')} PLN/rok).`,
          addYears: yrs,
          targetTotalYears: currentCoveredYears + yrs,
          targetKmLimit: spec.maxKmLimit,
          warrantyFeePln: finalTotal,
          inspectionFeePln: 0,
          totalPricePln: finalTotal,
          vipDiscountAppliedPln: Math.max(0, baseTotal - finalTotal),
        });
      }
    }
    return offers;
  }

  if (spec.pricingMode === 'maserati_pack') {
    const remainingToMax = Math.max(1, spec.maxTotalYears - currentCoveredYears);
    const baseTotal = lerp(spec.costMinPln, spec.costMaxPln);
    const finalTotal = Math.round((baseTotal * vipMultiplier) / 10) * 10;
    offers.push({
      id: 'maserati_ext_4_5',
      label: `Maserati Extended Warranty (4. i 5. rok — do ${spec.maxTotalYears} lat)`,
      description: 'Pełna ochrona fabryczna bez limitu kilometrów za 4. i 5. rok eksploatacji.',
      addYears: remainingToMax,
      targetTotalYears: spec.maxTotalYears,
      targetKmLimit: null,
      warrantyFeePln: finalTotal,
      inspectionFeePln: 0,
      totalPricePln: finalTotal,
      vipDiscountAppliedPln: Math.max(0, baseTotal - finalTotal),
    });
    return offers;
  }

  if (spec.pricingMode === 'annual_range') {
    if (car.config.brand === 'Renault') {
      const annualCost = lerp(600, 900);
      const finalAnnual = Math.round((annualCost * vipMultiplier) / 10) * 10;
      offers.push({
        id: 'renault_odnawialna_1y',
        label: 'Gwarancja Odnawialna (+1 rok przy przeglądzie)',
        description: `Roczne przedłużenie przy przeglądzie w ASO (max 7 lat / 150 000 km).`,
        addYears: 1,
        targetTotalYears: Math.min(spec.maxTotalYears, currentCoveredYears + 1),
        targetKmLimit: spec.maxKmLimit,
        warrantyFeePln: finalAnnual,
        inspectionFeePln: 0,
        totalPricePln: finalAnnual,
        vipDiscountAppliedPln: Math.max(0, annualCost - finalAnnual),
      });
      const fullCost = lerp(spec.costMinPln, spec.costMaxPln);
      const finalFull = Math.round((fullCost * vipMultiplier) / 10) * 10;
      offers.push({
        id: 'renault_odnawialna_full',
        label: `Pakiet Pełny do ${spec.maxTotalYears} lat / 150 000 km`,
        description: 'Jednorazowy pakiet Gwarancji Odnawialnej na cały maksymalny okres.',
        addYears: Math.max(1, spec.maxTotalYears - currentCoveredYears),
        targetTotalYears: spec.maxTotalYears,
        targetKmLimit: spec.maxKmLimit,
        warrantyFeePln: finalFull,
        inspectionFeePln: 0,
        totalPricePln: finalFull,
        vipDiscountAppliedPln: Math.max(0, fullCost - finalFull),
      });
      return offers;
    }

    // Ferrari & Lamborghini & Rolls-Royce annual extensions
    const annualBase = lerp(spec.costMinPln, spec.costMaxPln);
    const finalAnnual = Math.round((annualBase * vipMultiplier) / 50) * 50;
    offers.push({
      id: `${car.config.brand.toLowerCase()}_ext_1y`,
      label: `${spec.extendedProgramName} (+1 rok)`,
      description: `Przedłużenie roczne (max do ${spec.maxTotalYears} lat${spec.hybridBatteryYearsLimit ? `, bateria hybrydowa do ${spec.hybridBatteryYearsLimit} lat` : ''}).`,
      addYears: 1,
      targetTotalYears: Math.min(spec.maxTotalYears, currentCoveredYears + 1),
      targetKmLimit: spec.maxKmLimit,
      warrantyFeePln: finalAnnual,
      inspectionFeePln: 0,
      totalPricePln: finalAnnual,
      vipDiscountAppliedPln: Math.max(0, annualBase - finalAnnual),
    });
    if (currentCoveredYears + 2 <= spec.maxTotalYears) {
      const twoYrBase = Math.round(annualBase * 1.9);
      const finalTwo = Math.round((twoYrBase * vipMultiplier) / 50) * 50;
      offers.push({
        id: `${car.config.brand.toLowerCase()}_ext_2y`,
        label: `${spec.extendedProgramName} (+2 lata — pakiet -5%)`,
        description: `Dwuetapowe przedłużenie z rabatem 5% na roczną stawkę ASO.`,
        addYears: 2,
        targetTotalYears: Math.min(spec.maxTotalYears, currentCoveredYears + 2),
        targetKmLimit: spec.maxKmLimit,
        warrantyFeePln: finalTwo,
        inspectionFeePln: 0,
        totalPricePln: finalTwo,
        vipDiscountAppliedPln: Math.max(0, twoYrBase - finalTwo),
      });
    }
    return offers;
  }

  // Fixed range (Audi, Mercedes-Benz, BMW, VW)
  const addToMax = Math.max(1, spec.maxTotalYears - currentCoveredYears);
  const fullBase = lerp(spec.costMinPln, spec.costMaxPln);
  const finalFull = Math.round((fullBase * vipMultiplier) / 50) * 50;
  offers.push({
    id: `${car.config.brand.toLowerCase()}_max_ext`,
    label: `${spec.extendedProgramName} (do ${spec.maxTotalYears} lat / ${spec.maxKmLimit?.toLocaleString('pl-PL')} km)`,
    description: spec.extensionNote,
    addYears: addToMax,
    targetTotalYears: spec.maxTotalYears,
    targetKmLimit: spec.maxKmLimit,
    warrantyFeePln: finalFull,
    inspectionFeePln: 0,
    totalPricePln: finalFull,
    vipDiscountAppliedPln: Math.max(0, fullBase - finalFull),
  });
  return offers;
}

// ==========================================
// ULEPSZONE PAKIETY UBEZPIECZEŃ AC / GAP / VIP
// ==========================================

export interface AcTierSpec {
  id: AcInsuranceTier;
  name: string;
  shortName: string;
  premiumMultiplier: number;
  repairCoveragePct: number; // e.g. 80, 95, 100
  freeRoadsideTow: boolean;
  courtesyCarDuringService: boolean;
  freeExpressPriorityQueue: boolean;
  warrantyExtensionDiscountPct: number;
  gapProtection: boolean;
  perksSummary: string[];
}

export const AC_INSURANCE_TIERS: Record<AcInsuranceTier, AcTierSpec> = {
  standard: {
    id: 'standard',
    name: 'Standard AC (Podstawowa)',
    shortName: 'Standard AC',
    premiumMultiplier: 1.0,
    repairCoveragePct: 80,
    freeRoadsideTow: false,
    courtesyCarDuringService: false,
    freeExpressPriorityQueue: false,
    warrantyExtensionDiscountPct: 0,
    gapProtection: false,
    perksSummary: [
      'Pokrycie 80% kosztów napraw w warsztacie (20% wkład własny)',
      'Ochrona przed karą UFG podczas kontroli drogowej',
    ],
  },
  comfort_plus: {
    id: 'comfort_plus',
    name: 'Komfort Plus AC+ (Assistance & Auto Zastępcze)',
    shortName: 'Komfort Plus AC+',
    premiumMultiplier: 1.45,
    repairCoveragePct: 95,
    freeRoadsideTow: true,
    courtesyCarDuringService: true,
    freeExpressPriorityQueue: false,
    warrantyExtensionDiscountPct: 0,
    gapProtection: false,
    perksSummary: [
      'Pokrycie 95% kosztów napraw (tylko 5% wkładu własnego)',
      'Darmowe holowanie Assistance (0 PLN) z całej mapy i A2',
      'Darmowe auto zastępcze ASO na czas oczekiwania w kolejce warsztatu',
    ],
  },
  vip_all_risk: {
    id: 'vip_all_risk',
    name: 'VIP All-Risk GAP + Priorytet ASO',
    shortName: 'VIP All-Risk GAP',
    premiumMultiplier: 1.95,
    repairCoveragePct: 100,
    freeRoadsideTow: true,
    courtesyCarDuringService: true,
    freeExpressPriorityQueue: true,
    warrantyExtensionDiscountPct: 25,
    gapProtection: true,
    perksSummary: [
      '100% pokrycia napraw mechanicznych i blacharskich (0 PLN wkładu)',
      'Darmowy Priorytet VIP — omijasz kolejki u Mechanika i w ASO za 0 PLN',
      'Auto zastępcze klasy premium + darmowe holowanie 24/7',
      '25% zniżki na przedłużenie gwarancji fabrycznej + ochrona GAP',
    ],
  },
};

export function getEffectiveMonthlyAcPremium(car: OwnedCar, targetTier?: AcInsuranceTier): number {
  const base = Math.max(120, car.acMonthlyPremium || 250);
  const currentSpec = AC_INSURANCE_TIERS[car.acTier ?? 'standard'];
  const normalizedBase = Math.round(base / currentSpec.premiumMultiplier);
  const desired = AC_INSURANCE_TIERS[targetTier ?? car.acTier ?? 'standard'];
  return Math.max(120, Math.round((normalizedBase * desired.premiumMultiplier) / 10) * 10);
}

// ==========================================
// CZĘŚCI MECHANICZNE, AWARIE & ZUŻYCIE
// ==========================================

export interface CarFaultTemplate {
  code: string;
  area: VehicleFault['area'];
  description: string;
  severity: VehicleFault['severity'];
  baseCost: number;
  warrantyCovered: boolean; // true = fabryczna gwarancja pokrywa 100%, false = część eksploatacyjna (15% ułamek ceny na gwarancji)
  repairMinutes: number;
}

export const CAR_FAULT_TEMPLATES: CarFaultTemplate[] = [
  {
    code: 'turbo_boost',
    area: 'Silnik',
    description: 'Nieszczelność układu doładowania / zawór turbo (spadek mocy)',
    severity: 'wysoka',
    baseCost: 3400,
    warrantyCovered: true,
    repairMinutes: 420,
  },
  {
    code: 'cooling_pump',
    area: 'Silnik',
    description: 'Awaria pompy wody i termostatu układu chłodzenia',
    severity: 'średnia',
    baseCost: 1450,
    warrantyCovered: true,
    repairMinutes: 210,
  },
  {
    code: 'injectors',
    area: 'Silnik',
    description: 'Nierówna praca wtryskiwaczy i błąd mieszanki paliwowej',
    severity: 'średnia',
    baseCost: 2200,
    warrantyCovered: true,
    repairMinutes: 260,
  },
  {
    code: 'gearbox_mechatronics',
    area: 'Skrzynia / Sprzęgło',
    description: 'Szarpnięcia mechatroniki skrzyni biegów / zużyte sprzęgło',
    severity: 'wysoka',
    baseCost: 4100,
    warrantyCovered: true,
    repairMinutes: 540,
  },
  {
    code: 'brake_discs_pads',
    area: 'Hamulce',
    description: 'Zużyte tarcze i klocki hamulcowe przód + drgania kierownicy',
    severity: 'średnia',
    baseCost: 1150,
    warrantyCovered: false, // eksploatacja — na gwarancji tylko 15% opłaty robocizny/części
    repairMinutes: 120,
  },
  {
    code: 'abs_sensor',
    area: 'Hamulce',
    description: 'Błąd sterownika ABS/ESP i spadek ciśnienia w obwodzie',
    severity: 'wysoka',
    baseCost: 1650,
    warrantyCovered: true,
    repairMinutes: 180,
  },
  {
    code: 'suspension_arms',
    area: 'Zawieszenie',
    description: 'Luzy na wahaczach przednich i wybite łączniki stabilizatora',
    severity: 'średnia',
    baseCost: 1350,
    warrantyCovered: true,
    repairMinutes: 160,
  },
  {
    code: 'alternator_adas',
    area: 'Elektryka',
    description: 'Spadek napięcia alternatora i błąd radaru systemów ADAS',
    severity: 'niska',
    baseCost: 980,
    warrantyCovered: true,
    repairMinutes: 130,
  },
  {
    code: 'exhaust_flex',
    area: 'Blacharka / Lakier',
    description: 'Przepalona siatka wydechu / rezonans tłumika końcowego',
    severity: 'niska',
    baseCost: 780,
    warrantyCovered: false,
    repairMinutes: 95,
  },
];

export function computeFaultScaleMultiplier(car: OwnedCar): number {
  const val = Math.max(10000, car.purchasePrice || car.currentValue || 50000);
  if (val >= 900000) return 2.8;
  if (val >= 400000) return 2.0;
  if (val >= 180000) return 1.45;
  if (val >= 80000) return 1.1;
  return 0.78;
}

export function generateRandomVehicleFault(car: OwnedCar): VehicleFault {
  const tpl = CAR_FAULT_TEMPLATES[Math.floor(Math.random() * CAR_FAULT_TEMPLATES.length)];
  const mult = computeFaultScaleMultiplier(car);
  return {
    id: `flt_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    area: tpl.area,
    description: tpl.description,
    severity: tpl.severity,
    repairCost: Math.max(250, Math.round((tpl.baseCost * mult) / 50) * 50),
  };
}

export function hasCarCollisionOrMechanicalDamage(car: OwnedCar): boolean {
  const dmg = car.damageState;
  const hasCollisionFlags = Boolean(
    dmg &&
      (dmg.immobilized ||
        dmg.engineDisabled ||
        dmg.wheelsDamaged ||
        dmg.windowsBroken ||
        dmg.bodyDeformed ||
        dmg.rolledOver ||
        dmg.needsFireBrigade ||
        (dmg.frontCrushPct ?? 0) > 0 ||
        (dmg.rearCrushPct ?? 0) > 0 ||
        (dmg.sideCrushPct ?? 0) > 0)
  );
  return Boolean(
    hasCollisionFlags ||
      (car.faults && car.faults.length > 0) ||
      (car.techPct ?? 100) < 98 ||
      (car.tireHealthPct ?? 100) < 95 ||
      car.hasTrackUninsuredDamage ||
      (car.drivingProhibited && !car.confiscatedByPolice) ||
      (car.technicalCondition && car.technicalCondition !== 'Idealny' && car.technicalCondition !== 'Bardzo dobry') ||
      (car.visualCondition && car.visualCondition !== 'Idealny' && car.visualCondition !== 'Bardzo dobry')
  );
}

export function clearCarDamageAndRestoreCondition(
  car: OwnedCar,
  options?: { restoreTechTo100?: boolean; clearFaults?: boolean }
): OwnedCar {
  const restoreTechTo100 = options?.restoreTechTo100 ?? true;
  const clearFaults = options?.clearFaults ?? true;
  const nextFaults = clearFaults ? [] : car.faults || [];
  const nextTech = restoreTechTo100 ? 100 : Math.max(car.techPct ?? 100, 95);
  return {
    ...car,
    faults: nextFaults,
    estimatedRepairCost: nextFaults.reduce((s, f) => s + f.repairCost, 0),
    techPct: nextTech,
    tireHealthPct: 100,
    damageState: undefined,
    drivingProhibited: false,
    drivingProhibitedReason: undefined,
    hasTrackUninsuredDamage: false,
    trackUninsuredDamageCostPln: 0,
    technicalCondition: 'Bardzo dobry',
    visualCondition: 'Bardzo dobry',
  };
}

export type SpontaneousBreakdownReason =
  | 'overheat'
  | 'neglect'
  | 'engine_stall'
  | 'suspension';

export interface SpontaneousBreakdownAssessment {
  eligible: boolean;
  probability: number;
  reason: SpontaneousBreakdownReason | null;
}

/**
 * Evaluates whether an owned vehicle is in an EXTREME state where a very rare
 * spontaneous mechanical breakdown can occur. Healthy/normal cars (techPct >= 50
 * without critical overheating) ALWAYS return eligible=false and probability=0.
 */
export function evaluateSpontaneousBreakdownRisk(params: {
  car: OwnedCar;
  engineTempC: number;
  speedKmh: number;
  throttle: number;
  dtSec: number;
  driveStyle?: string;
  isOffRoad?: boolean;
}): SpontaneousBreakdownAssessment {
  const { car, engineTempC, speedKmh, throttle, dtSec, driveStyle, isOffRoad } = params;
  const techPct = typeof car.techPct === 'number' ? car.techPct : 100;
  const faults = Array.isArray(car.faults) ? car.faults : [];
  const absSpeed = Math.abs(speedKmh);

  // If the car is parked/stationary and not severely overheated, no spontaneous failure
  if (absSpeed < 3 && engineTempC < 112) {
    return { eligible: false, probability: 0, reason: null };
  }

  // Healthy vehicles never break down spontaneously at random
  const criticalOverheat = engineTempC >= 112;
  const extremeNeglect = techPct <= 35;
  const extremeAbuseWithFaults =
    techPct <= 45 && faults.length >= 2 && absSpeed >= 75 && throttle >= 0.75;

  if (!criticalOverheat && !extremeNeglect && !extremeAbuseWithFaults) {
    return { eligible: false, probability: 0, reason: null };
  }

  let ratePerSec = 0;
  let reason: SpontaneousBreakdownReason = 'neglect';

  if (criticalOverheat) {
    reason = 'overheat';
    ratePerSec += 0.0045 + Math.min(0.01, (engineTempC - 112) * 0.0016);
  }

  if (extremeNeglect) {
    const neglectDepth = Math.max(0, 35 - techPct) / 35;
    let neglectRate = 0.0007 + neglectDepth * 0.0028;
    if (throttle >= 0.85 && absSpeed >= 95) neglectRate *= 1.45;
    if (driveStyle === 'aggressive' || driveStyle === 'sport') neglectRate *= 1.25;
    if (isOffRoad && !car.motoSpec) neglectRate *= 1.35;
    if (faults.length >= 2) neglectRate *= 1.3;
    ratePerSec += neglectRate;
    if (!criticalOverheat) {
      reason = techPct <= 22 ? 'engine_stall' : 'neglect';
    }
  } else if (extremeAbuseWithFaults) {
    ratePerSec += 0.0006;
    if (!criticalOverheat) reason = 'neglect';
  }

  const clampedDt = Math.max(0.05, Math.min(5, dtSec));
  const probability = Math.max(0, Math.min(0.12, ratePerSec * clampedDt));
  return {
    eligible: probability > 0,
    probability,
    reason: probability > 0 ? reason : null,
  };
}

export interface SpontaneousBreakdownOutcome {
  nextCar: OwnedCar;
  addedFault: VehicleFault | null;
  stalledEngine: boolean;
  techDropPct: number;
  headline: string;
  detail: string;
}

export function applyVehicleSpontaneousBreakdown(
  car: OwnedCar,
  reason: SpontaneousBreakdownReason,
  rng: () => number = Math.random
): SpontaneousBreakdownOutcome {
  const prevTech = typeof car.techPct === 'number' ? car.techPct : 100;
  const techDropPct = reason === 'overheat' || reason === 'engine_stall' ? 7 : 5;
  const nextTech = Math.max(8, Math.round(prevTech - techDropPct));

  const templateCandidates =
    reason === 'overheat'
      ? CAR_FAULT_TEMPLATES.filter((t) => t.code === 'cooling_pump' || t.code === 'turbo_boost')
      : reason === 'suspension'
        ? CAR_FAULT_TEMPLATES.filter((t) => t.code === 'suspension_arms' || t.code === 'abs_sensor')
        : CAR_FAULT_TEMPLATES.filter(
            (t) =>
              t.code === 'injectors' ||
              t.code === 'turbo_boost' ||
              t.code === 'gearbox_mechatronics' ||
              t.code === 'alternator_adas'
          );
  const pool = templateCandidates.length > 0 ? templateCandidates : CAR_FAULT_TEMPLATES;
  const tpl = pool[Math.floor(rng() * pool.length)];
  const mult = computeFaultScaleMultiplier(car);

  const existingFaults = Array.isArray(car.faults) ? [...car.faults] : [];
  let addedFault: VehicleFault | null = null;
  if (existingFaults.length < 3) {
    addedFault = {
      id: `flt_${Date.now()}_${Math.floor(rng() * 10000)}`,
      area: tpl.area,
      description: tpl.description,
      severity: tpl.severity,
      repairCost: Math.max(250, Math.round((tpl.baseCost * mult) / 50) * 50),
    };
    existingFaults.push(addedFault);
  }

  const stalledEngine =
    nextTech <= 18 ||
    (reason === 'engine_stall' && nextTech <= 25) ||
    (reason === 'overheat' && nextTech <= 32 && rng() < 0.45);

  const nextDamageState = stalledEngine
    ? {
        frontCrushPct: car.damageState?.frontCrushPct ?? 0,
        rearCrushPct: car.damageState?.rearCrushPct ?? 0,
        sideCrushPct: car.damageState?.sideCrushPct ?? 0,
        windowsBroken: car.damageState?.windowsBroken ?? false,
        engineDisabled: true,
        wheelsDamaged: car.damageState?.wheelsDamaged ?? false,
        bodyDeformed: car.damageState?.bodyDeformed ?? false,
        rolledOver: car.damageState?.rolledOver ?? false,
        needsFireBrigade: car.damageState?.needsFireBrigade ?? false,
        immobilized: car.damageState?.immobilized ?? false,
        offRoad: car.damageState?.offRoad ?? false,
        lastCrashDate: car.damageState?.lastCrashDate,
        lastCrashSummary: car.damageState?.lastCrashSummary,
      }
    : car.damageState;

  const estimatedRepairCost = existingFaults.reduce((s, f) => s + f.repairCost, 0);
  const technicalCondition: OwnedCar['technicalCondition'] =
    nextTech < 25
      ? 'Bardzo zły'
      : nextTech < 55
        ? 'Słaby'
        : nextTech < 80
          ? 'Przeciętny'
          : car.technicalCondition || 'Dobry';

  const nextCar: OwnedCar = {
    ...car,
    techPct: nextTech,
    faults: existingFaults,
    estimatedRepairCost,
    technicalCondition,
    damageState: nextDamageState,
  };

  const headline = stalledEngine
    ? '⚠️ Awaria krytyczna — silnik zgasł!'
    : reason === 'overheat'
      ? '🌡️ Przegrzanie układu chłodzenia!'
      : reason === 'suspension'
        ? '🛞 Uszkodzenie zawieszenia!'
        : '🔧 Samoczynna awaria podzespołu!';

  const detail = addedFault
    ? `${addedFault.area}: ${addedFault.description} (stan: ${nextTech}%). Kontrolki na desce wskazują usterkę.`
    : `Stan techniczny spadł do ${nextTech}%. Sprawdź kontrolki ostrzegawcze i odwiedź warsztat.`;

  return {
    nextCar,
    addedFault,
    stalledEngine,
    techDropPct,
    headline,
    detail,
  };
}

export interface RepairPriceQuote {
  rawPartsCost: number;
  warrantySaved: number;
  acSaved: number;
  finalCost: number;
  coveredByWarranty: boolean;
  coveredByAcTier: boolean;
  workMinutes: number;
  explanation: string;
}

export function computeDamageStateRepairCost(car: OwnedCar): number {
  const dmg = car.damageState;
  if (!dmg) return 0;
  const crushSum = (dmg.frontCrushPct ?? 0) + (dmg.rearCrushPct ?? 0) + (dmg.sideCrushPct ?? 0);
  const mult = computeFaultScaleMultiplier(car);
  let cost = crushSum * 28 * mult;
  if (dmg.engineDisabled) cost += 2400 * mult;
  if (dmg.wheelsDamaged) cost += 1200 * mult;
  if (dmg.windowsBroken) cost += 850 * mult;
  if (dmg.bodyDeformed) cost += 1400 * mult;
  if (dmg.rolledOver) cost += 3200 * mult;
  if (dmg.immobilized) cost += 900 * mult;
  if (cost <= 0) return 0;
  return Math.max(400, Math.round(cost / 50) * 50);
}

export function quoteRepairForCar(
  car: OwnedCar,
  faultsToRepair: VehicleFault[],
  facilityType: MechanicFacilityType,
  currentDate: string,
  fullOverhaul = false
): RepairPriceQuote {
  const warranty = getCarWarrantyStatus(car, currentDate);
  const acSpec = AC_INSURANCE_TIERS[car.acTier ?? 'standard'];
  const hasAc = Boolean(car.acPolicyActive);

  let baseTotal = faultsToRepair.reduce((s, f) => s + Math.max(200, f.repairCost), 0);
  const damageStateCost = fullOverhaul || faultsToRepair.length === 0 ? computeDamageStateRepairCost(car) : 0;

  if (fullOverhaul && baseTotal === 0) {
    const missingTech = Math.max(0, 100 - (car.techPct ?? 100));
    const techCost = car.isTruckCatC
      ? Math.max(950, Math.round((missingTech * 190) / 50) * 50)
      : Math.max(450, Math.round((missingTech * 42 * computeFaultScaleMultiplier(car)) / 50) * 50);
    baseTotal = Math.max(techCost, damageStateCost);
  } else if (fullOverhaul && (car.techPct ?? 100) < 95) {
    const stepRate = car.isTruckCatC ? 110 : 22;
    baseTotal += Math.round((Math.max(0, 98 - (car.techPct ?? 98)) * stepRate) / 50) * 50;
    baseTotal += Math.round(damageStateCost * 0.65);
  } else if (damageStateCost > 0) {
    baseTotal += damageStateCost;
  }

  // ASO has 15% higher baseline rate than independent mechanic unless warranty applies
  const facilityBase = facilityType === 'aso_centrum' ? Math.round(baseTotal * 1.15) : baseTotal;
  const workMinutes = Math.max(
    75,
    faultsToRepair.reduce((s, f) => {
      const match = CAR_FAULT_TEMPLATES.find((t) => t.area === f.area);
      return s + (match?.repairMinutes ?? 150);
    }, fullOverhaul ? 90 : 0) + (damageStateCost > 0 ? 60 : 0)
  );

  // Off-City Race Track Damage: Insurance (AC) and Factory Warranty NEVER apply!
  if (car.hasTrackUninsuredDamage) {
    const uninsuredTotal = Math.max(facilityBase, car.trackUninsuredDamageCostPln ?? 0);
    return {
      rawPartsCost: uninsuredTotal,
      warrantySaved: 0,
      acSaved: 0,
      finalCost: uninsuredTotal,
      coveredByWarranty: false,
      coveredByAcTier: false,
      workMinutes,
      explanation:
        'Szkoda torowa (jazda na własne ryzyko) — polisa AC i gwarancja NIE obowiązują (100% koszt własny).',
    };
  }

  // Factory Warranty applies cleanly at ASO Centrum (or covers 85-100% of mechanical defects)
  if (warranty.isActive && !car.isStolenUnregistered) {
    const hasConsumableOnly =
      faultsToRepair.length > 0 &&
      faultsToRepair.every((f) => f.area === 'Hamulce' || f.area === 'Blacharka / Lakier');
    // Standard/Extended warranty: 0 PLN for mechanical/electrical defects, or tiny 12% copay for wear consumables
    const fraction = warranty.hasFreeServiceActive
      ? 0
      : hasConsumableOnly
        ? 0.12
        : facilityType === 'aso_centrum'
          ? 0
          : 0.15;
    const finalCost = Math.round((facilityBase * fraction) / 10) * 10;
    return {
      rawPartsCost: facilityBase,
      warrantySaved: Math.max(0, facilityBase - finalCost),
      acSaved: 0,
      finalCost,
      coveredByWarranty: true,
      coveredByAcTier: false,
      workMinutes,
      explanation:
        finalCost === 0
          ? `Gwarancja ${warranty.activeProgramLabel} pokrywa 100% kosztów (0 PLN)!`
          : `Gwarancja fabryczna pokrywa ${Math.round((1 - fraction) * 100)}% — płacisz tylko ułamek (${finalCost.toLocaleString('pl-PL')} PLN).`,
    };
  }

  if (hasAc && !car.isStolenUnregistered) {
    const keepPct = (100 - acSpec.repairCoveragePct) / 100;
    const finalCost = keepPct <= 0 ? 0 : Math.max(100, Math.round((facilityBase * keepPct) / 10) * 10);
    return {
      rawPartsCost: facilityBase,
      warrantySaved: 0,
      acSaved: Math.max(0, facilityBase - finalCost),
      finalCost,
      coveredByWarranty: false,
      coveredByAcTier: true,
      workMinutes,
      explanation: `${acSpec.shortName} pokrywa ${acSpec.repairCoveragePct}% naprawy.`,
    };
  }

  return {
    rawPartsCost: facilityBase,
    warrantySaved: 0,
    acSaved: 0,
    finalCost: facilityBase,
    coveredByWarranty: false,
    coveredByAcTier: false,
    workMinutes,
    explanation: 'Naprawa pełnopłatna (brak aktywnej gwarancji i polisy AC).',
  };
}

// ==========================================
// KATALOG MODÓW TUNINGU WIZUALNEGO & MECHANICZNEGO
// ==========================================

export interface TuningModCatalogItem {
  id: string;
  category: 'szyby' | 'chiptuning' | 'spoiler' | 'wydech' | 'aero' | 'zawieszenie' | 'felgi' | 'lakier';
  name: string;
  description: string;
  price: number;
  durationMinutes: number;
  valueBoostRatio: number; // fraction of mod price added to currentValue
  patch: MechanicTuningPatch;
}

export const TUNING_MODS_CATALOG: TuningModCatalogItem[] = [
  // Przyciemnianie szyb
  {
    id: 'tint_0',
    category: 'szyby',
    name: 'Szyby fabryczne (0% przyciemnienia)',
    description: 'Przywraca pełną przejrzystość szyb bez folii.',
    price: 450,
    durationMinutes: 60,
    valueBoostRatio: 0,
    patch: { windowTintPct: 0 },
  },
  {
    id: 'tint_35',
    category: 'szyby',
    name: 'Przyciemnienie szyb Light 35%',
    description: 'Subtelna folia UV + lekki kontrast kabiny.',
    price: 950,
    durationMinutes: 90,
    valueBoostRatio: 0.45,
    patch: { windowTintPct: 35 },
  },
  {
    id: 'tint_65',
    category: 'szyby',
    name: 'Przyciemnienie szyb Sport 65%',
    description: 'Najpopularniejsza folia ceramiczna średnio ciemna.',
    price: 1450,
    durationMinutes: 120,
    valueBoostRatio: 0.55,
    patch: { windowTintPct: 65 },
  },
  {
    id: 'tint_90',
    category: 'szyby',
    name: 'Przyciemnienie szyb Limo Black 90%',
    description: 'Maksymalna prywatność VIP i redukcja nagrzewania kabiny.',
    price: 2100,
    durationMinutes: 150,
    valueBoostRatio: 0.65,
    patch: { windowTintPct: 90 },
  },
  // Chip tuning
  {
    id: 'chip_1',
    category: 'chiptuning',
    name: 'Chip Tuning Stage 1 (+15% KM)',
    description: 'Bezpieczna mapa ECU na hamowni podwoziowej (+15% mocy i szybsza reakcja gazu).',
    price: 2800,
    durationMinutes: 180,
    valueBoostRatio: 0.6,
    patch: { chipTuningStage: 1 },
  },
  {
    id: 'chip_2',
    category: 'chiptuning',
    name: 'Chip Tuning Stage 2 (+28% KM)',
    description: 'Mapa ECU + wydajniejszy intercooler i dolot powietrza (+28% KM).',
    price: 6900,
    durationMinutes: 360,
    valueBoostRatio: 0.7,
    patch: { chipTuningStage: 2 },
  },
  {
    id: 'chip_3',
    category: 'chiptuning',
    name: 'Chip Tuning Stage 3 Race (+42% KM)',
    description: 'Hybrydowe turbo / wzmocniony układ paliwowy i strojenie torowe (+42% KM).',
    price: 14900,
    durationMinutes: 640,
    valueBoostRatio: 0.78,
    patch: { chipTuningStage: 3 },
  },
  // Spoilery
  {
    id: 'spoiler_none',
    category: 'spoiler',
    name: 'Brak spoilera (Clean Look)',
    description: 'Demontaż lotki lub skrzydła z klapy bagażnika.',
    price: 400,
    durationMinutes: 60,
    valueBoostRatio: 0,
    patch: { spoilerStyle: 'none' },
  },
  {
    id: 'spoiler_lip',
    category: 'spoiler',
    name: 'Spoiler Lip Carbon (lotka klapy)',
    description: 'Dyskretna lotka z włókna węglowego podkreślająca linię nadwozia.',
    price: 1800,
    durationMinutes: 90,
    valueBoostRatio: 0.6,
    patch: { spoilerStyle: 'lip' },
  },
  {
    id: 'spoiler_sport',
    category: 'spoiler',
    name: 'Spoiler Sport Ducktail / Aero',
    description: 'Wyrazisty spoiler sportowy zwiększający docisk tylnej osi.',
    price: 3600,
    durationMinutes: 150,
    valueBoostRatio: 0.65,
    patch: { spoilerStyle: 'sport' },
  },
  {
    id: 'spoiler_gt',
    category: 'spoiler',
    name: 'Skrzydło GT Wing Motorsport',
    description: 'Wysokie wyścigowe skrzydło karbonowe z aluminiowymi wspornikami.',
    price: 7800,
    durationMinutes: 240,
    valueBoostRatio: 0.72,
    patch: { spoilerStyle: 'gt_wing' },
  },
  // Układ wydechowy
  {
    id: 'exhaust_sport',
    category: 'wydech',
    name: 'Sportowy wydech z klapami (Active Sound)',
    description: 'Głębokie brzmienie i podwójne końcówki ze stali nierdzewnej.',
    price: 4800,
    durationMinutes: 210,
    valueBoostRatio: 0.65,
    patch: { exhaustStyle: 'sport' },
  },
  {
    id: 'exhaust_titanium',
    category: 'wydech',
    name: 'Tytanowy układ wydechowy Quad Titanium',
    description: 'Ultralekki wydech z tytanu o agresywnym dźwięku przy wysokich obrotach.',
    price: 11500,
    durationMinutes: 300,
    valueBoostRatio: 0.72,
    patch: { exhaustStyle: 'titanium_quad' },
  },
  // Aero & Zawieszenie
  {
    id: 'aero_bodykit',
    category: 'aero',
    name: 'Pakiet Aero Bodykit (dokładka + progi + dyfuzor)',
    description: 'Pełny pakiet aerodynamiczny z czarnymi dokładkami zderzaków i dyfuzorem.',
    price: 6200,
    durationMinutes: 280,
    valueBoostRatio: 0.68,
    patch: { aeroBodyKit: true },
  },
  {
    id: 'lowered_coilovers',
    category: 'zawieszenie',
    name: 'Zawieszenie gwintowane (-30 mm Sport Stance)',
    description: 'Obniżenie prześwitu o 30 mm i znacznie lepsze trzymanie w zakrętach.',
    price: 4900,
    durationMinutes: 260,
    valueBoostRatio: 0.65,
    patch: { isLowered: true },
  },
  {
    id: 'black_pack_mod',
    category: 'aero',
    name: 'Pakiet Czerń (De-chrome + czarne listwy i grill)',
    description: 'Oklejenie listew, ramek szyb i grilla w głęboki połysk Piano Black.',
    price: 2200,
    durationMinutes: 140,
    valueBoostRatio: 0.55,
    patch: { blackPack: true },
  },
];

export const TUNING_WHEEL_PRESETS: Array<{
  id: string;
  name: string;
  spokeStyle: CarWheelSpokeStyle;
  hex: string;
  sizeInch: CarWheelSizeInch;
  price: number;
}> = [
  { id: 'rim_sport_silver_19', name: '19" Sport Alloy Srebrne', spokeStyle: 'sport', hex: '#d4d8df', sizeInch: 19, price: 4600 },
  { id: 'rim_mesh_gold_20', name: '20" Forged Mesh Szampańskie Złoto', spokeStyle: 'mesh', hex: '#d4af37', sizeInch: 20, price: 8900 },
  { id: 'rim_motorsport_black_20', name: '20" Motorsport Satin Black', spokeStyle: 'motorsport', hex: '#1e2430', sizeInch: 20, price: 8400 },
  { id: 'rim_multi_bronze_21', name: '21" Multispoke Brąz Brushed', spokeStyle: 'multispoke', hex: '#92643f', sizeInch: 21, price: 11200 },
  { id: 'rim_chrome_vip_22', name: '22" VIP Executive Chrom', spokeStyle: 'chrome', hex: '#eef2f7', sizeInch: 22, price: 14500 },
];

export const TUNING_PAINT_PRESETS: Array<{
  id: string;
  name: string;
  hex: string;
  isMatte: boolean;
  price: number;
}> = [
  { id: 'wrap_nardo', name: 'Nardo Grey Połysk', hex: '#7b848e', isMatte: false, price: 6500 },
  { id: 'wrap_matte_obsidian', name: 'Obsidian Black Mat (Folia)', hex: '#181a1f', isMatte: true, price: 8500 },
  { id: 'wrap_racing_green', name: 'British Racing Green', hex: '#144232', isMatte: false, price: 7800 },
  { id: 'wrap_midnight_blue', name: 'San Marino Blue Metallic', hex: '#1b3f8b', isMatte: false, price: 7800 },
  { id: 'wrap_crimson_red', name: 'Rosso Corsa', hex: '#b91c1c', isMatte: false, price: 8200 },
  { id: 'wrap_pearl_white', name: 'Perłowa Biel Ivory', hex: '#f1f4f8', isMatte: false, price: 6900 },
  { id: 'wrap_satin_bronze', name: 'Satin Copper Mat', hex: '#8f4f2a', isMatte: true, price: 9200 },
];

export function computeChipTunedHp(baseStockHp: number, stage: 0 | 1 | 2 | 3): number {
  const mult = stage === 3 ? 1.42 : stage === 2 ? 1.28 : stage === 1 ? 1.15 : 1.0;
  return Math.round(baseStockHp * mult);
}

// ==========================================
// KOLEJKI I CZAS OCZEKIWANIA W WARSZTACIE / ASO
// ==========================================

export function calculateMechanicQueueInfo(
  state: SaveGame,
  facilityType: MechanicFacilityType
): {
  queueAheadCount: number;
  queueWaitMinutes: number;
  loadLabel: string;
} {
  const m = ((Math.floor(state.currentTimeMinutes || 480) % 1440) + 1440) % 1440;
  const hour = Math.floor(m / 60);
  const existingBusy = (state.mechanicOrders || []).filter(
    (o) => o.status !== 'completed' && o.facilityType === facilityType
  ).length;

  // Peak mechanic hours 10:00–17:00 have 1–4 cars ahead; early morning/night 0–1
  let baseAhead = 0;
  if (hour >= 10 && hour <= 13) baseAhead = 2;
  else if (hour >= 14 && hour <= 17) baseAhead = 3;
  else if (hour >= 8 && hour < 10) baseAhead = 1;
  else if (hour >= 18 && hour <= 20) baseAhead = 1;

  // Deterministic pseudo-variation from day & facility
  const daySeed = Number(state.currentDate.slice(8, 10)) || 1;
  const variation = (daySeed + (facilityType === 'aso_centrum' ? 1 : 0)) % 2;
  const queueAheadCount = Math.min(5, Math.max(0, baseAhead + variation + existingBusy));
  const perCarWait = facilityType === 'aso_centrum' ? 95 : 75;
  const queueWaitMinutes = queueAheadCount * perCarWait;

  const loadLabel =
    queueAheadCount === 0
      ? 'Stanowisko wolne od ręki'
      : queueAheadCount === 1
        ? 'Mały ruch (1 auto przed Tobą)'
        : queueAheadCount <= 3
          ? `Średnia kolejka (${queueAheadCount} auta przed Tobą)`
          : `Duże obłożenie (${queueAheadCount} aut w kolejce)`;

  return { queueAheadCount, queueWaitMinutes, loadLabel };
}

export function formatServiceDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const days = Math.floor(m / 1440);
  const remAfterDays = m % 1440;
  const hours = Math.floor(remAfterDays / 60);
  const mins = remAfterDays % 60;
  if (days > 0) {
    return `${days} ${days === 1 ? 'dzień' : 'dni'}${hours > 0 ? ` ${hours}h` : ''}`;
  }
  return `${hours}h${mins > 0 ? ` ${mins} min` : ''}`;
}

export function isCarInWorkshopQueue(state: SaveGame, carId: string): MechanicServiceOrder | undefined {
  return (state.mechanicOrders || []).find(
    (o) => o.carId === carId && o.status !== 'completed'
  );
}

export function getActiveWorkshopOrderForCar(state: SaveGame, carId: string): MechanicServiceOrder | undefined {
  return isCarInWorkshopQueue(state, carId);
}

export function getNextWorkshopOrderStatus(order: MechanicServiceOrder): MechanicServiceOrder {
  if (order.remainingMinutes <= 0) {
    return { ...order, remainingMinutes: 0, status: 'completed' };
  }
  const elapsed = order.totalMinutes - order.remainingMinutes;
  if (elapsed >= order.queueWaitMinutes) {
    return { ...order, status: 'in_progress' };
  }
  return { ...order, status: 'queued' };
}

export function applyCompletedServiceOrderToCar(
  car: OwnedCar,
  order: MechanicServiceOrder
): OwnedCar {
  let nextCar: OwnedCar = {
    ...car,
    hasReplacementCar: false,
  };

  // Apply Repairs
  if (order.repairFullOverhaul || order.repairFaultIds.length > 0) {
    const remainingFaults = order.repairFullOverhaul
      ? []
      : (nextCar.faults || []).filter((f) => !order.repairFaultIds.includes(f.id));
    const repairedCost = order.repairFullOverhaul
      ? Math.max(400, nextCar.estimatedRepairCost || computeDamageStateRepairCost(nextCar))
      : (nextCar.faults || [])
          .filter((f) => order.repairFaultIds.includes(f.id))
          .reduce((s, f) => s + f.repairCost, 0);

    const remainingRepairCost = remainingFaults.reduce((s, f) => s + f.repairCost, 0);
    const nextTech =
      remainingFaults.length === 0
        ? 100
        : Math.min(96, Math.max(nextCar.techPct ?? 70, 96 - remainingFaults.length * 10));
    const valueBoost = Math.round(repairedCost * 1.12);
    const maxCap = nextCar.maxModelPrice
      ? Math.round(nextCar.maxModelPrice * 1.15)
      : Math.round((nextCar.purchasePrice || nextCar.currentValue) * 1.6);

    const fullyRestored = order.repairFullOverhaul || remainingFaults.length === 0;
    nextCar = {
      ...nextCar,
      faults: remainingFaults,
      estimatedRepairCost: remainingRepairCost,
      techPct: nextTech,
      tireHealthPct: fullyRestored ? 100 : Math.min(100, Math.max(nextCar.tireHealthPct ?? 100, 85)),
      damageState: fullyRestored
        ? undefined
        : nextCar.damageState && nextTech >= 75
          ? {
              ...nextCar.damageState,
              engineDisabled: false,
              immobilized: false,
              rolledOver: false,
              needsFireBrigade: false,
            }
          : nextCar.damageState,
      drivingProhibited: fullyRestored || nextTech >= 75 ? false : nextCar.drivingProhibited,
      drivingProhibitedReason:
        fullyRestored || nextTech >= 75 ? undefined : nextCar.drivingProhibitedReason,
      hasTrackUninsuredDamage: fullyRestored ? false : nextCar.hasTrackUninsuredDamage,
      trackUninsuredDamageCostPln: fullyRestored ? 0 : nextCar.trackUninsuredDamageCostPln,
      technicalCondition:
        remainingFaults.length === 0 ? 'Bardzo dobry' : nextCar.technicalCondition || 'Dobry',
      visualCondition:
        remainingFaults.length === 0 ? 'Bardzo dobry' : nextCar.visualCondition || 'Dobry',
      currentValue: Math.min(maxCap, nextCar.currentValue + valueBoost),
    };
  }

  // Apply Tuning Patch
  if (order.tuningPatch) {
    const p = order.tuningPatch;
    const stockHp = nextCar.config.baseStockHp ?? nextCar.config.hp;
    const nextStage = p.chipTuningStage ?? nextCar.config.chipTuningStage ?? 0;
    const nextHp =
      p.chipTuningStage !== undefined
        ? computeChipTunedHp(stockHp, nextStage)
        : nextCar.config.hp;

    const mergedModIds = Array.from(
      new Set([...(nextCar.config.installedModIds || []), ...(order.tuningModIds || [])])
    );

    const valueAdded = Math.round((order.originalCost || order.costPaid) * 0.62);

    nextCar = {
      ...nextCar,
      currentValue: nextCar.currentValue + valueAdded,
      config: {
        ...nextCar.config,
        baseStockHp: stockHp,
        chipTuningStage: nextStage,
        hp: nextHp,
        windowTintPct: p.windowTintPct ?? nextCar.config.windowTintPct,
        spoilerStyle: p.spoilerStyle ?? nextCar.config.spoilerStyle,
        exhaustStyle: p.exhaustStyle ?? nextCar.config.exhaustStyle,
        aeroBodyKit: p.aeroBodyKit !== undefined ? p.aeroBodyKit : nextCar.config.aeroBodyKit,
        isLowered: p.isLowered !== undefined ? p.isLowered : nextCar.config.isLowered,
        paintHex: p.paintHex ?? nextCar.config.paintHex,
        paintName: p.paintName ?? nextCar.config.paintName,
        isMattePaint: p.isMattePaint !== undefined ? p.isMattePaint : nextCar.config.isMattePaint,
        wheelStyle: p.wheelStyle ?? nextCar.config.wheelStyle,
        wheelHex: p.wheelHex ?? nextCar.config.wheelHex,
        wheelSizeInch: p.wheelSizeInch ?? nextCar.config.wheelSizeInch,
        caliperHex: p.caliperHex ?? nextCar.config.caliperHex,
        blackPack: p.blackPack !== undefined ? p.blackPack : nextCar.config.blackPack,
        installedModIds: mergedModIds,
      },
    };

    const tunedSpec = resolveVehiclePhysicsSpec({
      car: nextCar,
      config: { ...nextCar.config, torqueNm: undefined, topSpeedKmh: undefined, massKg: undefined },
      chipTuningStage: nextStage,
    });
    nextCar = {
      ...nextCar,
      config: {
        ...nextCar.config,
        torqueNm: tunedSpec.torqueNm,
        massKg: tunedSpec.massKg,
        topSpeedKmh: tunedSpec.computedTopSpeedKmh,
        redlineRpm: tunedSpec.redlineRpm,
        aspiration: tunedSpec.aspiration,
      },
    };
  }

  return nextCar;
}

// ==========================================
// LEASING SAMOCHODOWY (KALKULATOR)
// ==========================================

export type LeasingTermMonths = 12 | 24 | 36 | 48 | 60;

export interface LeasingQuote {
  carPrice: number;
  initialFeePct: number;
  initialFeePln: number;
  buyoutPct: number;
  buyoutPln: number;
  termMonths: LeasingTermMonths;
  annualRatePct: number;
  monthlyLeasePln: number;
  totalLeaseSumPln: number;
}

export function getDynamicLeasingRatePct(creditScore: number): number {
  if (creditScore >= 740) return 6.4;
  if (creditScore >= 640) return 7.2;
  if (creditScore >= 540) return 8.4;
  return 10.4;
}

export function getDynamicCarCreditApr(creditScore: number): number {
  if (creditScore >= 740) return 7.9;
  if (creditScore >= 640) return 9.4;
  if (creditScore >= 540) return 10.9;
  return 13.4;
}

export function calculateLeasingQuote(
  carPrice: number,
  initialFeePct = 10,
  termMonths: LeasingTermMonths = 36,
  buyoutPct = 20,
  annualRatePct = 6.9
): LeasingQuote {
  const safeInitPct = Math.max(5, Math.min(45, Math.round(initialFeePct)));
  const safeBuyoutPct = Math.max(1, Math.min(35, Math.round(buyoutPct)));
  const safeRatePct = Math.max(4.5, Math.min(18, Math.round(annualRatePct * 10) / 10));
  const initialFeePln = Math.round((carPrice * safeInitPct) / 100);
  const buyoutPln = Math.round((carPrice * safeBuyoutPct) / 100);
  const financedCapital = Math.max(1000, carPrice - initialFeePln - buyoutPln * 0.72);
  const interestFactor = 1 + (safeRatePct / 100) * (termMonths / 12);
  const monthlyLeasePln = Math.max(
    290,
    Math.round(((financedCapital * interestFactor) / termMonths) / 10) * 10
  );
  const totalLeaseSumPln = initialFeePln + monthlyLeasePln * termMonths + buyoutPln;

  return {
    carPrice,
    initialFeePct: safeInitPct,
    initialFeePln,
    buyoutPct: safeBuyoutPct,
    buyoutPln,
    termMonths,
    annualRatePct: safeRatePct,
    monthlyLeasePln,
    totalLeaseSumPln,
  };
}
