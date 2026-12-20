import {
  getBusinessIndustryById,
  getBusinessPlotById,
  getLegalFormSpec,
  getTaxFormSpec,
} from './business';
import { formatPLN } from './catalog';
import { getProtectingServiceForAuthority } from './businessServices';
import {
  BusinessAuthorityId,
  BusinessIndustryId,
  BusinessInspectionLogItem,
  BusinessObligationItem,
  BusinessPlotId,
  BusinessServiceId,
  MBiznesLedgerItem,
  MBiznesState,
  OwnedBusinessPlot,
} from './types';

export interface MonthlyTaxBreakdown {
  pitCitLabel: string;
  pitCitAmount: number;
  vatRatePct: number;
  vatNetAmount: number;
  zusOwnerAmount: number;
  zusEmployeesAmount: number;
  zusHealthAmount: number;
  propertyTaxAmount: number;
  bdoWasteAmount: number;
  licensesZaiksAmount: number;
  totalMonthlyTaxes: number;
  accountantSavingsAmount?: number;
}

export interface PlotComplianceSnapshot {
  hygiene: number;
  bhpFire: number;
  taxDocs: number;
  overall: number;
  riskLabel: 'Niskie' | 'Umiarkowane' | 'Wysokie' | 'Krytyczne';
  riskTone: 'emerald' | 'amber' | 'orange' | 'rose';
  cleaningCost: number;
  bhpCost: number;
  taxAuditCost: number;
  fullPackageCost: number;
}

export type PlotMaintenanceType = 'hygiene' | 'bhp_fire' | 'tax_docs' | 'full_package';

interface InspectionViolationTemplate {
  authorityId: BusinessAuthorityId;
  authorityName: string;
  authorityShort: string;
  emoji: string;
  meter: 'hygiene' | 'bhpFire' | 'taxDocs';
  industries?: BusinessIndustryId[]; // if omitted, applies to all industries
  title: string;
  description: string;
  minFine: number;
  maxFine: number;
  canClosePlot?: boolean;
  weight?: number;
}

const INSPECTION_VIOLATION_CATALOG: InspectionViolationTemplate[] = [
  // =========================================================================
  // 1. SANEPID (Państwowa Inspekcja Sanitarna)
  // =========================================================================
  {
    authorityId: 'sanepid',
    authorityName: 'Państwowa Inspekcja Sanitarna (Sanepid)',
    authorityShort: 'Sanepid',
    emoji: '🧪',
    meter: 'hygiene',
    industries: ['restaurant_bistro', 'bakery_cafe', 'zabka_franchise'],
    title: 'Mandat Sanepidu: przeterminowane produkty i brak rejestru temperatur',
    description:
      'Inspektor Sanepidu ujawnił przeterminowane półprodukty w chłodni oraz luki w kartach kontroli temperatury lodówek (naruszenie HACCP).',
    minFine: 1800,
    maxFine: 5200,
    canClosePlot: true,
    weight: 3,
  },
  {
    authorityId: 'sanepid',
    authorityName: 'Państwowa Inspekcja Sanitarna (Sanepid)',
    authorityShort: 'Sanepid',
    emoji: '🧪',
    meter: 'hygiene',
    industries: ['restaurant_bistro', 'bakery_cafe', 'zabka_franchise', 'barber_beauty', 'fitness_studio'],
    title: 'Kara Sanepidu: brak aktualnych badań sanitarno-epidemiologicznych',
    description:
      'Podczas niezapowiedzianej kontroli wykazano brak ważnych orzeczeń do celów sanitarno-epidemiologicznych oraz brudne zaplecze sanitarne.',
    minFine: 1200,
    maxFine: 3600,
    weight: 2.5,
  },
  {
    authorityId: 'sanepid',
    authorityName: 'Państwowa Inspekcja Sanitarna (Sanepid)',
    authorityShort: 'Sanepid',
    emoji: '🧪',
    meter: 'hygiene',
    industries: ['restaurant_bistro', 'bakery_cafe', 'zabka_franchise', 'cattle_farm', 'orchard_agrotourism'],
    title: 'Decyzja Sanepidu: rażący brud i obecność szkodników na zapleczu',
    description:
      'Stwierdzono poważne uchybienia higieniczne, brak siatek zabezpieczających i brak aktualnego protokołu deratyzacji DDD.',
    minFine: 3200,
    maxFine: 8500,
    canClosePlot: true,
    weight: 2.2,
  },
  {
    authorityId: 'sanepid',
    authorityName: 'Państwowa Inspekcja Sanitarna (Sanepid)',
    authorityShort: 'Sanepid',
    emoji: '🧪',
    meter: 'hygiene',
    industries: ['barber_beauty', 'fitness_studio'],
    title: 'Mandat Sanepidu: nieprawidłowa sterylizacja narzędzi i brak dezynfekcji',
    description:
      'Kontrola sanitarna wykazała brak aktualnych testów biologicznych autoklawu oraz niewłaściwe przechowywanie środków dezynfekujących.',
    minFine: 1600,
    maxFine: 4400,
    canClosePlot: true,
    weight: 2.6,
  },
  {
    authorityId: 'sanepid',
    authorityName: 'Państwowa Inspekcja Sanitarna (Sanepid)',
    authorityShort: 'Sanepid',
    emoji: '🧪',
    meter: 'hygiene',
    title: 'Mandat Sanepidu: nieprawidłowe warunki higieniczno-sanitarne w lokalu',
    description:
      'Inspektor sanitarny stwierdził brak środków czystości w toalecie personelu, niesprawną wentylację i brudne powierzchnie robocze.',
    minFine: 950,
    maxFine: 2800,
    weight: 1.5,
  },

  // =========================================================================
  // 2. PIP (Państwowa Inspekcja Pracy)
  // =========================================================================
  {
    authorityId: 'pip',
    authorityName: 'Państwowa Inspekcja Pracy (PIP)',
    authorityShort: 'PIP',
    emoji: '👷',
    meter: 'bhpFire',
    title: 'Kara PIP: brak aktualnych szkoleń BHP i badań medycyny pracy',
    description:
      'Inspektor pracy stwierdził dopuszczenie personelu do stanowisk bez aktualnego instruktażu BHP, oceny ryzyka zawodowego i badań lekarskich.',
    minFine: 1500,
    maxFine: 4800,
    weight: 2.2,
  },
  {
    authorityId: 'pip',
    authorityName: 'Państwowa Inspekcja Pracy (PIP)',
    authorityShort: 'PIP',
    emoji: '👷',
    meter: 'bhpFire',
    title: 'Mandat PIP: nieprawidłowa ewidencja czasu pracy i brak odzieży BHP',
    description:
      'Wykryto braki w listach obecności, przekroczenia norm nadgodzin oraz brak wymaganego wyposażenia apteczki i obuwia ochronnego.',
    minFine: 1200,
    maxFine: 3900,
    weight: 1.8,
  },

  // =========================================================================
  // 3. KAS / URZĄD SKARBOWY (Kontrola Skarbowa i Kasa Fiskalna)
  // =========================================================================
  {
    authorityId: 'kas_fiscal',
    authorityName: 'Krajowa Administracja Skarbowa (KAS / US)',
    authorityShort: 'KAS / US',
    emoji: '🧾',
    meter: 'taxDocs',
    title: 'Mandat skarbowy KAS: brak wydania paragonu fiskalnego (nabycie sprawdzające)',
    description:
      'Funkcjonariusz KAS przeprowadził zakup kontrolowany („tajemniczy klient”) i stwierdził sprzedaż poza kasą fiskalną bez wydania paragonu.',
    minFine: 2000,
    maxFine: 6500,
    weight: 2.4,
  },
  {
    authorityId: 'kas_fiscal',
    authorityName: 'Krajowa Administracja Skarbowa (KAS / US)',
    authorityShort: 'KAS / US',
    emoji: '🧾',
    meter: 'taxDocs',
    title: 'Kara Urzędu Skarbowego: brak przeglądu kasy fiskalnej i błąd w JPK_V7',
    description:
      'Przekroczono ustawowy termin przeglądu technicznego kasy online oraz wykryto rozbieżności w jednolitym pliku kontrolnym JPK_V7.',
    minFine: 1100,
    maxFine: 3800,
    weight: 2.0,
  },

  // =========================================================================
  // 4. PSP (Państwowa Straż Pożarna — Kontrola PPOŻ)
  // =========================================================================
  {
    authorityId: 'psp_fire',
    authorityName: 'Państwowa Straż Pożarna (Kontrola PPOŻ)',
    authorityShort: 'Straż PPOŻ',
    emoji: '🧯',
    meter: 'bhpFire',
    title: 'Mandat Straży Pożarnej: przeterminowane gaśnice i zastawiona droga ewakuacyjna',
    description:
      'Kontrola PSP wykazała brak aktualnej legalizacji gaśnic proszkowych, zasłonięte znaki ewakuacyjne i składowanie kartonów przy wyjściu.',
    minFine: 1400,
    maxFine: 4500,
    canClosePlot: true,
    weight: 1.9,
  },

  // =========================================================================
  // 5. WIOŚ / BDO (Inspekcja Ochrony Środowiska)
  // =========================================================================
  {
    authorityId: 'wios_eco',
    authorityName: 'Inspekcja Ochrony Środowiska (WIOŚ / BDO)',
    authorityShort: 'WIOŚ / BDO',
    emoji: '♻️',
    meter: 'taxDocs',
    industries: ['auto_mechanic', 'car_wash_detailing', 'building_materials', 'transport_logistics', 'cattle_farm'],
    title: 'Kara WIOŚ: brak wpisu i kart przekazania odpadów niebezpiecznych w BDO',
    description:
      'Stwierdzono nieprawidłowe magazynowanie zużytych olejów/chemii, brak ewidencji w rejestrze BDO oraz niesprawny separator substancji ropopochodnych.',
    minFine: 2600,
    maxFine: 7800,
    canClosePlot: true,
    weight: 2.8,
  },
  {
    authorityId: 'wios_eco',
    authorityName: 'Inspekcja Ochrony Środowiska (WIOŚ / BDO)',
    authorityShort: 'WIOŚ / BDO',
    emoji: '♻️',
    meter: 'taxDocs',
    title: 'Kara środowiskowa WIOŚ: nieprawidłowa segregacja odpadów firmowych i brak sprawozdania',
    description:
      'Brak rocznego sprawozdania odpadowego w systemie BDO oraz wrzucanie odpadów komercyjnych bez umowy z odbiorcą.',
    minFine: 1000,
    maxFine: 3200,
    weight: 1.4,
  },

  // =========================================================================
  // 6. INSPEKCJA HANDLOWA / UOKiK
  // =========================================================================
  {
    authorityId: 'uokik_trade',
    authorityName: 'Inspekcja Handlowa / UOKiK',
    authorityShort: 'UOKiK / IH',
    emoji: '🏷️',
    meter: 'taxDocs',
    industries: ['zabka_franchise', 'bakery_cafe', 'restaurant_bistro', 'building_materials', 'barber_beauty'],
    title: 'Kara Inspekcji Handlowej: błędne ceny na półkach i naruszenie dyrektywy Omnibus',
    description:
      'Podczas kontroli wykryto niezgodność ceny przy kasie z metką na półce, brak cennika usług oraz brak najniższej ceny z 30 dni przy promocjach.',
    minFine: 1300,
    maxFine: 4200,
    weight: 2.1,
  },

  // =========================================================================
  // 7. ITD / INSPEKCJA WETERYNARYJNA (Kontrole branżowe)
  // =========================================================================
  {
    authorityId: 'itd_vet',
    authorityName: 'Inspekcja Transportu Drogowego (ITD)',
    authorityShort: 'ITD',
    emoji: '🚛',
    meter: 'bhpFire',
    industries: ['transport_logistics', 'building_materials'],
    title: 'Kara ITD: naruszenie czasu jazdy z tachografu i przeciążenie dostawczaka',
    description:
      'Inspekcja Transportu Drogowego nałożyła karę za przekroczenie dopuszczalnej masy całkowitej ładunku oraz braki w odczytach kart kierowców.',
    minFine: 2400,
    maxFine: 7200,
    weight: 2.7,
  },
  {
    authorityId: 'itd_vet',
    authorityName: 'Powiatowy Inspektorat Weterynarii (PIW)',
    authorityShort: 'Weterynaria',
    emoji: '🐄',
    meter: 'hygiene',
    industries: ['cattle_farm', 'orchard_agrotourism'],
    title: 'Kara Inspekcji Weterynaryjnej: braki w paszportach bydła i bioasekuracji',
    description:
      'Stwierdzono brak aktualnych wpisów w księdze leczenia zwierząt, niesprawną matę dezynfekcyjną przy wjeździe oraz uchybienia w przechowywaniu pasz.',
    minFine: 1900,
    maxFine: 5800,
    canClosePlot: true,
    weight: 2.8,
  },

  // =========================================================================
  // 8. ZAiKS / STRAŻ MIEJSKA / NADZÓR BUDOWLANY (PINB)
  // =========================================================================
  {
    authorityId: 'straz_pinb',
    authorityName: 'ZAiKS / Straż Miejska / PINB',
    authorityShort: 'ZAiKS / PINB',
    emoji: '🏛️',
    meter: 'taxDocs',
    industries: ['restaurant_bistro', 'bakery_cafe', 'barber_beauty', 'fitness_studio', 'zabka_franchise'],
    title: 'Wezwanie ZAiKS i Straży Miejskiej: muzyka bez licencji i nielegalny potykacz',
    description:
      'Kontroler ZAiKS stwierdził publiczne odtwarzanie muzyki bez umowy licencyjnej, a Straż Miejska ukarała za reklamę zajmującą pas drogowy.',
    minFine: 900,
    maxFine: 2900,
    weight: 1.7,
  },
  {
    authorityId: 'straz_pinb',
    authorityName: 'Nadzór Budowlany (PINB) / Straż Miejska',
    authorityShort: 'PINB / SM',
    emoji: '🏛️',
    meter: 'bhpFire',
    title: 'Mandat PINB: brak rocznego przeglądu technicznego budynku i instalacji',
    description:
      'Powiatowy Inspektorat Nadzoru Budowlanego wykrył brak wpisu w książce obiektu budowlanego oraz zaległy przegląd kominiarski i elektryczny.',
    minFine: 1200,
    maxFine: 3600,
    weight: 1.4,
  },
];

function clampNum(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function makeOblUid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function addDaysToIsoDate(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T12:00:00Z`).getTime();
  const b = new Date(`${toIso}T12:00:00Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86400000);
}

export function getPlotComplianceSnapshot(plot: OwnedBusinessPlot): PlotComplianceSnapshot {
  const hygiene = clampNum(Math.round(plot.hygieneScore ?? 88), 0, 100);
  const bhpFire = clampNum(Math.round(plot.bhpFireScore ?? 88), 0, 100);
  const taxDocs = clampNum(Math.round(plot.taxDocsScore ?? 88), 0, 100);
  const overall = Math.round((hygiene + bhpFire + taxDocs) / 3);

  let riskLabel: PlotComplianceSnapshot['riskLabel'] = 'Niskie';
  let riskTone: PlotComplianceSnapshot['riskTone'] = 'emerald';
  if (overall < 40 || Math.min(hygiene, bhpFire, taxDocs) < 30) {
    riskLabel = 'Krytyczne';
    riskTone = 'rose';
  } else if (overall < 62 || Math.min(hygiene, bhpFire, taxDocs) < 48) {
    riskLabel = 'Wysokie';
    riskTone = 'orange';
  } else if (overall < 80) {
    riskLabel = 'Umiarkowane';
    riskTone = 'amber';
  }

  const lvlMult = 1 + (Math.max(1, plot.level) - 1) * 0.22;
  const staffMult = 1 + Math.max(0, plot.employees) * 0.12;
  const isClosed = Boolean(plot.closedByAuthorityReason);

  const cleaningCost = Math.round((isClosed ? 1450 : 620) * lvlMult);
  const bhpCost = Math.round((isClosed ? 1250 : 540) * lvlMult * staffMult);
  const taxAuditCost = Math.round(580 * lvlMult);
  const fullPackageCost = Math.round((cleaningCost + bhpCost + taxAuditCost) * 0.85);

  return {
    hygiene,
    bhpFire,
    taxDocs,
    overall,
    riskLabel,
    riskTone,
    cleaningCost,
    bhpCost,
    taxAuditCost,
    fullPackageCost,
  };
}

/**
 * Computes itemized Polish monthly taxes & statutory fees for an mBiznes company:
 * - PIT / CIT / Ryczałt
 * - VAT net (industry-aware rate 8% gastro/agri vs 23% services/trade/auto)
 * - ZUS (owner + health contribution + employer ZUS for hired workers)
 * - Podatek od nieruchomości komercyjnej (per sqm of owned plots)
 * - BDO & gospodarka odpadami firmowymi
 * - Koncesje / ZAiKS / Księgowość & kasy fiskalne
 */
export function calculateMonthlyBusinessTaxBreakdown(
  biz: MBiznesState,
  monthlyRevenueOverride?: number,
  monthlyCostsOverride?: number
): MonthlyTaxBreakdown {
  const rev = Math.max(0, monthlyRevenueOverride ?? biz.monthlyAccruedRevenue ?? 0);
  const costs = Math.max(0, monthlyCostsOverride ?? biz.monthlyAccruedCosts ?? 0);
  const legal = getLegalFormSpec(biz.legalForm);
  const taxSpec = getTaxFormSpec(biz.taxForm);

  const ownedPlots = biz.ownedPlots || [];
  const activePlots = ownedPlots.filter((p) => p.industryId && p.isOpen);
  const totalEmployees = ownedPlots.reduce((acc, p) => acc + Math.max(0, p.employees || 0), 0);
  const totalMonthlyEmployeeWages = ownedPlots.reduce((acc, p) => {
    if (!p.industryId || (p.employees || 0) <= 0) return acc;
    const ind = getBusinessIndustryById(p.industryId);
    return acc + Math.max(0, p.employees) * ind.employeeMonthlyWage;
  }, 0);

  // 1. ZUS owner + employer-side ZUS (~20.5% of gross employee wages) + Polish health contribution
  const zusOwnerAmount = legal.zusMonthly;
  const zusEmployeesAmount = Math.round(totalMonthlyEmployeeWages * 0.205);
  const monthlyIncomeEst = Math.max(
    0,
    rev - costs - totalMonthlyEmployeeWages - zusOwnerAmount - zusEmployeesAmount
  );
  const zusHealthAmount =
    biz.legalForm === 'sp_zoo'
      ? 0
      : biz.taxForm === 'ryczalt_8_5'
        ? rev > 25000
          ? 880
          : 520
        : Math.max(450, Math.round(monthlyIncomeEst * (biz.taxForm === 'liniowy_19' ? 0.049 : 0.09)));

  // 2. PIT / CIT / Ryczałt
  let pitCitLabel = taxSpec.name;
  let pitCitAmount = 0;
  if (biz.legalForm === 'sp_zoo') {
    pitCitLabel = 'Podatek CIT (9% mały podatnik)';
    pitCitAmount = Math.round(monthlyIncomeEst * 0.09);
  } else if (biz.taxForm === 'ryczalt_8_5') {
    pitCitLabel = 'Ryczałt ewidencjonowany (8,5%)';
    pitCitAmount = Math.round(rev * 0.085);
  } else {
    pitCitAmount = Math.round(monthlyIncomeEst * taxSpec.rate);
  }

  // 3. VAT (effective net VAT after deducting input VAT on operating costs)
  const hasReducedVatIndustry = activePlots.some(
    (p) =>
      p.industryId === 'restaurant_bistro' ||
      p.industryId === 'bakery_cafe' ||
      p.industryId === 'cattle_farm' ||
      p.industryId === 'orchard_agrotourism'
  );
  const vatRatePct = hasReducedVatIndustry && activePlots.length > 0 ? 8 : 23;
  const valueAdded = Math.max(0, rev - costs * 0.68);
  let vatNetAmount = rev > 0 ? Math.round(valueAdded * (vatRatePct === 8 ? 0.055 : 0.115)) : 0;

  // 4. Podatek od nieruchomości komercyjnej (Urząd Gminy / Miasta)
  const propertyTaxAmount = ownedPlots.reduce((acc, p) => {
    const spec = getBusinessPlotById(p.plotId);
    const ratePerSqm = spec.zoneType === 'rural_farm' ? 0.08 : 0.56;
    return acc + Math.max(220, Math.min(2600, Math.round(spec.areaSqm * ratePerSqm)));
  }, 0);

  // 5. BDO + wywóz odpadów komercyjnych
  const bdoWasteAmount = ownedPlots.length > 0 ? ownedPlots.length * 320 + activePlots.length * 220 : 0;

  // 6. Koncesje, ZAiKS, serwis kas fiskalnych, księgowość biura rachunkowego
  const hasHiredAccountant = (biz.hiredServices || []).includes('accountant');
  let licensesZaiksAmount = hasHiredAccountant ? 0 : 320; // Biuro rachunkowe (księgowość) — zniesione przy własnej księgowej VIP
  for (const p of activePlots) {
    if (
      p.industryId === 'restaurant_bistro' ||
      p.industryId === 'bakery_cafe' ||
      p.industryId === 'barber_beauty' ||
      p.industryId === 'fitness_studio'
    ) {
      licensesZaiksAmount += 290; // ZAiKS + sanitarne + kasa
    } else if (p.industryId === 'zabka_franchise') {
      licensesZaiksAmount += 420; // Koncesja alkoholowa + ZAiKS + kasa
    } else if (p.industryId === 'transport_logistics') {
      licensesZaiksAmount += 480; // Licencja transportowa + tachografy
    } else if (p.industryId === 'auto_mechanic' || p.industryId === 'car_wash_detailing') {
      licensesZaiksAmount += 310; // Separator + BDO + UDT podnośników
    } else {
      licensesZaiksAmount += 180;
    }
  }

  // Optimalizacja podatkowa (PIT/CIT + VAT) dzięki dedykowanej księgowej (-12%)
  let accountantSavingsAmount = 0;
  if (hasHiredAccountant) {
    const pitSaved = Math.round(pitCitAmount * 0.12);
    const vatSaved = Math.round(vatNetAmount * 0.12);
    pitCitAmount = Math.max(0, pitCitAmount - pitSaved);
    vatNetAmount = Math.max(0, vatNetAmount - vatSaved);
    accountantSavingsAmount = round2(pitSaved + vatSaved + 320);
  }

  const totalMonthlyTaxes = round2(
    pitCitAmount +
      vatNetAmount +
      zusOwnerAmount +
      zusEmployeesAmount +
      zusHealthAmount +
      propertyTaxAmount +
      bdoWasteAmount +
      licensesZaiksAmount
  );

  return {
    pitCitLabel,
    pitCitAmount,
    vatRatePct,
    vatNetAmount,
    zusOwnerAmount,
    zusEmployeesAmount,
    zusHealthAmount,
    propertyTaxAmount,
    bdoWasteAmount,
    licensesZaiksAmount,
    totalMonthlyTaxes,
    accountantSavingsAmount,
  };
}

/**
 * Generates itemized monthly tax & fee obligations on the 1st of each month.
 */
export function buildMonthlyTaxObligations(
  biz: MBiznesState,
  issueDate: string,
  monthlyRev: number,
  monthlyCosts: number
): { obligations: BusinessObligationItem[]; breakdown: MonthlyTaxBreakdown } {
  const b = calculateMonthlyBusinessTaxBreakdown(biz, monthlyRev, monthlyCosts);
  const dueDate = addDaysToIsoDate(issueDate, 14);
  const items: BusinessObligationItem[] = [];

  const totalZus = b.zusOwnerAmount + b.zusEmployeesAmount + b.zusHealthAmount;
  if (totalZus > 0) {
    items.push({
      id: makeOblUid('tax_zus'),
      category: 'tax',
      authorityId: 'zus',
      authorityName: 'Zakład Ubezpieczeń Społecznych (ZUS)',
      authorityShort: 'ZUS',
      emoji: '🏥',
      title: `Składki ZUS i zdrowotna (${biz.companyName})`,
      description: `ZUS właściciela ${formatPLN(b.zusOwnerAmount)} + zdrowotna ${formatPLN(b.zusHealthAmount)}${
        b.zusEmployeesAmount > 0 ? ` + składki za pracowników ${formatPLN(b.zusEmployeesAmount)}` : ''
      }.`,
      issuedDate: issueDate,
      dueDate,
      amount: totalZus,
      interestAccrued: 0,
      status: 'unpaid',
    });
  }

  if (b.pitCitAmount > 0) {
    items.push({
      id: makeOblUid('tax_pit'),
      category: 'tax',
      authorityId: 'us_pit_cit',
      authorityName: 'Urząd Skarbowy (PIT / CIT)',
      authorityShort: 'US PIT/CIT',
      emoji: '🏛️',
      title: `${b.pitCitLabel} — zaliczka miesięczna`,
      description: `Rozliczenie od przychodu ${formatPLN(monthlyRev)} i kosztów ${formatPLN(monthlyCosts)} za ubiegły miesiąc.`,
      issuedDate: issueDate,
      dueDate,
      amount: b.pitCitAmount,
      interestAccrued: 0,
      status: 'unpaid',
    });
  }

  if (b.vatNetAmount > 0) {
    items.push({
      id: makeOblUid('tax_vat'),
      category: 'tax',
      authorityId: 'us_vat',
      authorityName: 'Urząd Skarbowy (VAT / JPK_V7)',
      authorityShort: 'VAT JPK_V7',
      emoji: '📊',
      title: `Podatek VAT (JPK_V7 · stawka ${b.vatRatePct}%)`,
      description: `Podatek od towarów i usług po odliczeniu VAT naliczonego z kosztów operacyjnych lokali.`,
      issuedDate: issueDate,
      dueDate,
      amount: b.vatNetAmount,
      interestAccrued: 0,
      status: 'unpaid',
    });
  }

  if (b.propertyTaxAmount > 0) {
    items.push({
      id: makeOblUid('tax_prop'),
      category: 'tax',
      authorityId: 'gmina_property',
      authorityName: 'Urząd Miasta / Gminy',
      authorityShort: 'Pod. Nieruch.',
      emoji: '🏢',
      title: `Podatek od nieruchomości komercyjnej (${biz.ownedPlots.length} lok.)`,
      description: `Miesięczna rata podatku gruntowego i od budynków związanych z prowadzeniem działalności gospodarczej.`,
      issuedDate: issueDate,
      dueDate,
      amount: b.propertyTaxAmount,
      interestAccrued: 0,
      status: 'unpaid',
    });
  }

  if (b.bdoWasteAmount > 0) {
    items.push({
      id: makeOblUid('tax_bdo'),
      category: 'tax',
      authorityId: 'bdo_waste',
      authorityName: 'Urząd Marszałkowski / BDO & Odpady',
      authorityShort: 'BDO / Odpady',
      emoji: '♻️',
      title: 'Opłata środowiskowa BDO i wywóz odpadów firmowych',
      description: 'Obowiązkowy odbiór odpadów komercyjnych, opakowań i prowadzenie ewidencji BDO.',
      issuedDate: issueDate,
      dueDate,
      amount: b.bdoWasteAmount,
      interestAccrued: 0,
      status: 'unpaid',
    });
  }

  if (b.licensesZaiksAmount > 0) {
    items.push({
      id: makeOblUid('tax_lic'),
      category: 'tax',
      authorityId: 'zaiks_license',
      authorityName: 'Księgowość, Koncesje i ZAiKS',
      authorityShort: 'Koncesje/ZAiKS',
      emoji: '📋',
      title: 'Biuro rachunkowe, ZAiKS, koncesje i kasa fiskalna',
      description: 'Obsługa księgowa firmy, opłaty koncesyjne, licencje muzyczne oraz utrzymanie kas online.',
      issuedDate: issueDate,
      dueDate,
      amount: b.licensesZaiksAmount,
      interestAccrued: 0,
      status: 'unpaid',
    });
  }

  return { obligations: items, breakdown: b };
}

/**
 * Generates itemized monthly employee salary obligations (Lista Płac) on the 1st of each month.
 */
export function buildMonthlyPayrollObligations(
  biz: MBiznesState,
  issueDate: string
): { obligations: BusinessObligationItem[]; totalPayroll: number; totalEmployees: number } {
  const dueDate = addDaysToIsoDate(issueDate, 9); // In Poland salaries are due by the 10th of each month
  const items: BusinessObligationItem[] = [];
  let totalPayroll = 0;
  let totalEmployees = 0;

  for (const plot of biz.ownedPlots || []) {
    if (!plot.industryId) continue;
    const ind = getBusinessIndustryById(plot.industryId);
    const spec = getBusinessPlotById(plot.plotId);
    const unitName = plot.customUnitName || spec.shortName;
    const accrued = Math.round(plot.monthlyAccruedPayroll || 0);
    const amount = accrued > 0 ? accrued : Math.max(0, plot.employees) * ind.employeeMonthlyWage;
    if (amount <= 0) continue;

    totalPayroll = round2(totalPayroll + amount);
    totalEmployees += Math.max(0, plot.employees || 0);

    items.push({
      id: makeOblUid('payroll'),
      category: 'payroll',
      authorityId: 'payroll_staff',
      authorityName: 'Lista Płac Pracowników (Dział Kadr)',
      authorityShort: 'Lista Płac',
      emoji: '👷',
      title: `Wypłata wynagrodzeń załogi — ${unitName}`,
      description: `Miesięczne wynagrodzenia zasadnicze dla personelu (${plot.employees} os. · stawka ${formatPLN(ind.employeeMonthlyWage)}/os.). Brak terminowej wypłaty grozi strajkiem i kontrolą PIP.`,
      plotId: plot.plotId,
      plotName: unitName,
      issuedDate: issueDate,
      dueDate,
      amount,
      interestAccrued: 0,
      status: 'unpaid',
    });
  }

  return { obligations: items, totalPayroll, totalEmployees };
}

/**
 * Applies daily natural compliance decay for an active open plot and rolls for random
 * inspections from Sanepid, PIP, KAS/US, PSP, WIOŚ, UOKiK, ITD/Weterynaria, ZAiKS/PINB.
 */
export function tickPlotComplianceAndInspection(
  plot: OwnedBusinessPlot,
  nextDate: string,
  hiredServices?: BusinessServiceId[]
): {
  updatedPlot: OwnedBusinessPlot;
  newFine: BusinessObligationItem | null;
  inspectionLog: BusinessInspectionLogItem | null;
  highlight: string | null;
} {
  if (!plot.industryId || !plot.isOpen) {
    return { updatedPlot: plot, newFine: null, inspectionLog: null, highlight: null };
  }

  const ind = getBusinessIndustryById(plot.industryId);
  const plotSpec = getBusinessPlotById(plot.plotId);
  const unitName = plot.customUnitName || plotSpec.shortName;

  const services = hiredServices || [];
  const hasCleaning = services.includes('cleaning_company');
  const hasBhp = services.includes('bhp_fire_service');
  const hasAccountant = services.includes('accountant');
  const hasEcoLegal = services.includes('eco_legal_service');

  // Daily natural decay rates tailored to industry!
  const isFoodOrSanitary =
    plot.industryId === 'restaurant_bistro' ||
    plot.industryId === 'bakery_cafe' ||
    plot.industryId === 'zabka_franchise' ||
    plot.industryId === 'cattle_farm' ||
    plot.industryId === 'barber_beauty' ||
    plot.industryId === 'fitness_studio';

  const isHeavyEco =
    plot.industryId === 'auto_mechanic' ||
    plot.industryId === 'car_wash_detailing' ||
    plot.industryId === 'transport_logistics' ||
    plot.industryId === 'building_materials';

  const hygieneDecay = isFoodOrSanitary ? 2.4 + Math.random() * 1.4 : 1.1 + Math.random() * 0.8;
  const bhpDecay = 1.0 + Math.max(0, plot.employees) * 0.35 + Math.random() * 0.8;
  const taxDocsDecay = (isHeavyEco ? 1.9 : 1.3) + Math.random() * 0.9;

  const curHygiene = plot.hygieneScore ?? 88;
  const curBhp = plot.bhpFireScore ?? 88;
  const curTaxDocs = plot.taxDocsScore ?? 88;

  let nextHygiene = hasCleaning
    ? curHygiene >= 96
      ? clampNum(round2(96 + Math.random() * 3), 95, 99)
      : clampNum(round2(curHygiene + 8.5), 5, 99)
    : clampNum(round2(curHygiene - hygieneDecay), 5, 100);

  let nextBhp = hasBhp
    ? curBhp >= 96
      ? clampNum(round2(96 + Math.random() * 3), 95, 99)
      : clampNum(round2(curBhp + 8.5), 5, 99)
    : clampNum(round2(curBhp - bhpDecay), 5, 100);

  let nextTaxDocs =
    hasAccountant || hasEcoLegal
      ? curTaxDocs >= 96
        ? clampNum(round2(96 + Math.random() * 3), 95, 99)
        : clampNum(round2(curTaxDocs + (hasAccountant && hasEcoLegal ? 10 : 6.5)), 5, 99)
      : clampNum(round2(curTaxDocs - taxDocsDecay), 5, 100);

  // Cooldown: max 1 inspection per plot every 4 days
  const daysSinceLast = plot.lastInspectionDate ? diffDaysIso(plot.lastInspectionDate, nextDate) : 99;
  const minScore = Math.min(nextHygiene, nextBhp, nextTaxDocs);

  // Inspection probability scales up sharply as compliance drops
  let inspectionChance = 0.045; // ~4.5% daily baseline (~1-2 inspections/month)
  if (minScore < 72) inspectionChance += 0.055;
  if (minScore < 55) inspectionChance += 0.085;
  if (minScore < 38) inspectionChance += 0.14;
  if (isFoodOrSanitary) inspectionChance += 0.02; // Sanepid checks gastro/retail often

  if (daysSinceLast < 4 || Math.random() >= inspectionChance) {
    return {
      updatedPlot: {
        ...plot,
        hygieneScore: nextHygiene,
        bhpFireScore: nextBhp,
        taxDocsScore: nextTaxDocs,
      },
      newFine: null,
      inspectionLog: null,
      highlight: null,
    };
  }

  // Pick a matching inspection template weighted by industry + weakest compliance area
  const eligible = INSPECTION_VIOLATION_CATALOG.filter(
    (tpl) => !tpl.industries || tpl.industries.includes(plot.industryId!)
  );

  const weighted = eligible.map((tpl) => {
    const score =
      tpl.meter === 'hygiene' ? nextHygiene : tpl.meter === 'bhpFire' ? nextBhp : nextTaxDocs;
    const weaknessBoost = score < 45 ? 3.5 : score < 68 ? 2.0 : 0.7;
    return { tpl, weight: (tpl.weight ?? 1.5) * weaknessBoost };
  });

  const totalWeight = weighted.reduce((s, w) => s + w.weight, 0);
  let roll = Math.random() * totalWeight;
  let picked = weighted[0].tpl;
  for (const w of weighted) {
    roll -= w.weight;
    if (roll <= 0) {
      picked = w.tpl;
      break;
    }
  }

  // If the player hired the preventive service covering this exact authority, block ALL fines & closures!
  const protectingService = getProtectingServiceForAuthority(
    services,
    picked.authorityId,
    picked.meter
  );
  if (protectingService) {
    const log: BusinessInspectionLogItem = {
      id: makeOblUid('insp'),
      date: nextDate,
      authorityId: picked.authorityId,
      authorityName: picked.authorityShort,
      emoji: picked.emoji,
      plotId: plot.plotId,
      plotName: unitName,
      outcome: 'passed',
      summary: `${protectingService.emoji} Kontrola ${picked.authorityShort} w „${unitName}” obsłużona przez ${protectingService.shortName} — wzorowa dokumentacja i zero kar (+3 reputacji).`,
      fineAmount: 0,
    };
    return {
      updatedPlot: {
        ...plot,
        hygieneScore: nextHygiene,
        bhpFireScore: nextBhp,
        taxDocsScore: nextTaxDocs,
        reputation: clampNum(round2((plot.reputation ?? 55) + 3), 0, 100),
        lastInspectionDate: nextDate,
      },
      newFine: null,
      inspectionLog: log,
      highlight: `${protectingService.emoji} ${picked.authorityShort} skontrolował „${unitName}” — ${protectingService.shortName} uchroniła firmę przed mandatem (+3 rep)!`,
    };
  }

  const relevantScore =
    picked.meter === 'hygiene' ? nextHygiene : picked.meter === 'bhpFire' ? nextBhp : nextTaxDocs;

  // Outcome check: high compliance passes cleanly (+reputation!)
  if (relevantScore >= 82 && Math.random() < 0.78) {
    const log: BusinessInspectionLogItem = {
      id: makeOblUid('insp'),
      date: nextDate,
      authorityId: picked.authorityId,
      authorityName: picked.authorityShort,
      emoji: picked.emoji,
      plotId: plot.plotId,
      plotName: unitName,
      outcome: 'passed',
      summary: `Kontrola ${picked.authorityShort} w „${unitName}” zakończona wynikiem wzorowym — brak uchybień (+4 reputacji).`,
      fineAmount: 0,
    };
    return {
      updatedPlot: {
        ...plot,
        hygieneScore: nextHygiene,
        bhpFireScore: nextBhp,
        taxDocsScore: nextTaxDocs,
        reputation: clampNum(round2((plot.reputation ?? 55) + 4), 0, 100),
        lastInspectionDate: nextDate,
      },
      newFine: null,
      inspectionLog: log,
      highlight: `${picked.emoji} Kontrola ${picked.authorityShort} w „${unitName}”: wynik wzorowy (+4 reputacji)!`,
    };
  }

  // Medium compliance sometimes yields only an official warning (pouczenie)
  if (relevantScore >= 64 && Math.random() < 0.42) {
    const log: BusinessInspectionLogItem = {
      id: makeOblUid('insp'),
      date: nextDate,
      authorityId: picked.authorityId,
      authorityName: picked.authorityShort,
      emoji: picked.emoji,
      plotId: plot.plotId,
      plotName: unitName,
      outcome: 'warning',
      summary: `Kontrola ${picked.authorityShort} w „${unitName}”: drobne uwagi i pouczenie bez mandatu. Zalecany szybki serwis/sprzątanie.`,
      fineAmount: 0,
    };
    return {
      updatedPlot: {
        ...plot,
        hygieneScore: nextHygiene,
        bhpFireScore: nextBhp,
        taxDocsScore: nextTaxDocs,
        lastInspectionDate: nextDate,
      },
      newFine: null,
      inspectionLog: log,
      highlight: `${picked.emoji} Pouczenie ${picked.authorityShort} w „${unitName}” — zadbaj o stan lokalu!`,
    };
  }

  // Violation -> Issue Official Fine!
  const severityMult =
    relevantScore < 35 ? 1.25 : relevantScore < 55 ? 1.0 : 0.72;
  const levelScale = 1 + (Math.max(1, plot.level) - 1) * 0.14;
  const rawFine =
    (picked.minFine + Math.random() * (picked.maxFine - picked.minFine)) * severityMult * levelScale;
  const fineAmount = Math.round(rawFine / 50) * 50;

  // Severe violation on critical score can temporarily close/seal the plot (e.g. Sanepid closure!)
  const shouldClosePlot = Boolean(picked.canClosePlot && relevantScore < 36);
  const dueDate = addDaysToIsoDate(nextDate, 10);

  const fineItem: BusinessObligationItem = {
    id: makeOblUid('fine'),
    category: 'fine',
    authorityId: picked.authorityId,
    authorityName: picked.authorityName,
    authorityShort: picked.authorityShort,
    emoji: picked.emoji,
    title: picked.title,
    description: `${picked.description} Lokal: ${unitName} (${ind.shortName}).${
      shouldClosePlot
        ? ' DECYZJA NATYCHMIASTOWA: Lokal został zaplombowany do czasu usunięcia uchybień (sprzątanie/przegląd)!'
        : ''
    }`,
    plotId: plot.plotId,
    plotName: unitName,
    issuedDate: nextDate,
    dueDate,
    amount: fineAmount,
    interestAccrued: 0,
    status: 'unpaid',
    forcesPlotClosure: shouldClosePlot,
  };

  const log: BusinessInspectionLogItem = {
    id: makeOblUid('insp'),
    date: nextDate,
    authorityId: picked.authorityId,
    authorityName: picked.authorityShort,
    emoji: picked.emoji,
    plotId: plot.plotId,
    plotName: unitName,
    outcome: shouldClosePlot ? 'closure' : 'fine',
    summary: `${picked.title} — kara ${formatPLN(fineAmount)}${shouldClosePlot ? ' + ZAPLOMBOWANIE LOKALU!' : '.'}`,
    fineAmount,
  };

  return {
    updatedPlot: {
      ...plot,
      hygieneScore: nextHygiene,
      bhpFireScore: nextBhp,
      taxDocsScore: nextTaxDocs,
      isOpen: shouldClosePlot ? false : plot.isOpen,
      closedByAuthorityReason: shouldClosePlot
        ? `${picked.authorityShort}: ${picked.title}`
        : plot.closedByAuthorityReason,
      closedByAuthorityId: shouldClosePlot ? picked.authorityId : plot.closedByAuthorityId,
      reputation: clampNum(round2((plot.reputation ?? 55) - (shouldClosePlot ? 14 : 6)), 0, 100),
      lastInspectionDate: nextDate,
    },
    newFine: fineItem,
    inspectionLog: log,
    highlight: `${picked.emoji} ${picked.authorityShort} ukarał „${unitName}” mandatem ${formatPLN(fineAmount)}${
      shouldClosePlot ? ' i zamknął lokal!' : '!'
    }`,
  };
}

/**
 * Processes daily overdue interest on unpaid taxes & fines, and executes KAS/Komornik
 * forced collection if an obligation is overdue by 5+ days.
 */
export function processOverdueBusinessObligations(params: {
  biz: MBiznesState;
  nextDate: string;
  businessBalance: number;
  ledger: MBiznesLedgerItem[];
}): {
  obligations: BusinessObligationItem[];
  businessBalance: number;
  personalBankDeduction: number;
  enforcedTotal: number;
  ledger: MBiznesLedgerItem[];
  highlights: string[];
} {
  let nextBal = round2(params.businessBalance);
  let personalDeduct = 0;
  let enforcedTotal = 0;
  const nextLedger = [...params.ledger];
  const highlights: string[] = [];

  const updatedObligations: BusinessObligationItem[] = (params.biz.obligations || []).map((obl) => {
    if (obl.status !== 'unpaid') return obl;
    const overdueDays = diffDaysIso(obl.dueDate, params.nextDate);
    if (overdueDays <= 0) return obl;

    // Daily statutory late interest (~1.5% per day overdue)
    const dailyInterest = Math.max(15, Math.round(obl.amount * 0.015));
    const nextInterest = round2((obl.interestAccrued || 0) + dailyInterest);

    // After 5 days overdue -> KAS / Urząd Skarbowy forced execution (+25% enforcement fee)
    if (overdueDays >= 5) {
      const enforcementFee = Math.round((obl.amount + nextInterest) * 0.25);
      const totalCollected = round2(obl.amount + nextInterest + enforcementFee);
      enforcedTotal = round2(enforcedTotal + totalCollected);

      const fromBiz = Math.min(Math.max(0, nextBal), totalCollected);
      const fromPersonal = round2(totalCollected - fromBiz);
      nextBal = round2(nextBal - fromBiz);
      personalDeduct = round2(personalDeduct + fromPersonal);

      if (fromBiz > 0) {
        nextLedger.unshift({
          id: makeOblUid('bled'),
          date: params.nextDate,
          title: `Egzekucja KAS (${obl.authorityShort}): ${obl.title} (+25% kosztów)`,
          amount: -fromBiz,
          balanceAfter: nextBal,
          kind:
            obl.category === 'tax'
              ? 'tax_zus'
              : obl.category === 'payroll'
                ? 'payroll'
                : obl.category === 'crisis'
                  ? 'crisis'
                  : 'fine',
        });
      }

      highlights.push(
        `⚖️ Egzekucja skarbowo-administracyjna (${obl.authorityShort}): ściągnięto ${formatPLN(totalCollected)} za przeterminowane zobowiązanie!`
      );

      return {
        ...obl,
        interestAccrued: round2(nextInterest + enforcementFee),
        status: 'enforced',
      };
    }

    return {
      ...obl,
      interestAccrued: nextInterest,
    };
  });

  return {
    obligations: updatedObligations.slice(0, 60),
    businessBalance: nextBal,
    personalBankDeduction: personalDeduct,
    enforcedTotal,
    ledger: nextLedger.slice(0, 80),
    highlights,
  };
}

/**
 * Helper to get total unpaid taxes, employee payroll & fines summary for UI badges.
 */
export function getBusinessObligationsSummary(biz: MBiznesState | undefined | null): {
  unpaidCount: number;
  unpaidTaxesTotal: number;
  unpaidPayrollTotal: number;
  unpaidFinesTotal: number;
  unpaidTotal: number;
  hasSanepidFine: boolean;
  closedPlotsCount: number;
} {
  if (!biz || biz.status !== 'active') {
    return {
      unpaidCount: 0,
      unpaidTaxesTotal: 0,
      unpaidPayrollTotal: 0,
      unpaidFinesTotal: 0,
      unpaidTotal: 0,
      hasSanepidFine: false,
      closedPlotsCount: 0,
    };
  }
  const unpaid = (biz.obligations || []).filter((o) => o.status === 'unpaid');
  let unpaidTaxesTotal = 0;
  let unpaidPayrollTotal = 0;
  let unpaidFinesTotal = 0;
  let hasSanepidFine = false;
  for (const o of unpaid) {
    const due = round2(o.amount + (o.interestAccrued || 0));
    if (o.category === 'tax') unpaidTaxesTotal += due;
    else if (o.category === 'payroll') unpaidPayrollTotal += due;
    else unpaidFinesTotal += due;
    if (o.authorityId === 'sanepid') hasSanepidFine = true;
  }
  const closedPlotsCount = (biz.ownedPlots || []).filter((p) => Boolean(p.closedByAuthorityReason)).length;
  return {
    unpaidCount: unpaid.length,
    unpaidTaxesTotal: round2(unpaidTaxesTotal),
    unpaidPayrollTotal: round2(unpaidPayrollTotal),
    unpaidFinesTotal: round2(unpaidFinesTotal),
    unpaidTotal: round2(unpaidTaxesTotal + unpaidPayrollTotal + unpaidFinesTotal),
    hasSanepidFine,
    closedPlotsCount,
  };
}
