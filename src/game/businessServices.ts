import { BusinessAuthorityId, BusinessServiceId } from './types';

export interface BusinessServiceSpec {
  id: BusinessServiceId;
  name: string;
  shortName: string;
  emoji: string;
  tagline: string;
  description: string;
  /** Authorities whose inspection fines are prevented when this service is hired */
  protectedAuthorities: BusinessAuthorityId[];
  /** Compliance meters maintained/repaired daily by this service */
  protectedMeters: Array<'hygiene' | 'bhpFire' | 'taxDocs'>;
  /** Monthly base retainer in PLN (mBiznes) */
  mbiznesBaseMonthly: number;
  /** Additional monthly PLN per active plot (mBiznes) */
  mbiznesPerPlotMonthly: number;
  /** Monthly base retainer in PLN (Manufacturing) */
  mfgBaseMonthly: number;
  /** Additional monthly PLN per factory line level (Manufacturing) */
  mfgPerLevelMonthly: number;
  /** Plain-language summary of penalties prevented */
  preventsLabels: string[];
  /** Bonus perks summary */
  perks: string[];
  accentTone: 'sky' | 'emerald' | 'amber' | 'violet';
}

export const BUSINESS_SERVICE_CATALOG: BusinessServiceSpec[] = [
  {
    id: 'accountant',
    name: 'Dedykowana Księgowa & Biuro Rachunkowe VIP',
    shortName: 'Księgowa VIP',
    emoji: '👩‍💼',
    tagline: 'Pełna księgowość, JPK_V7, ZUS, kasy fiskalne i optymalizacja podatków',
    description:
      'Zatrudniona księgowa pilnuje terminów JPK, rozliczeń ZUS/PIT/CIT, serwisuje kasy fiskalne i eliminuje błędy podatkowe w trakcie kontroli skarbowych.',
    protectedAuthorities: ['kas_fiscal'],
    protectedMeters: ['taxDocs'],
    mbiznesBaseMonthly: 650,
    mbiznesPerPlotMonthly: 180,
    mfgBaseMonthly: 2400,
    mfgPerLevelMonthly: 450,
    preventsLabels: ['Mandaty KAS / Urzędu Skarbowego', 'Błędy kas fiskalnych i JPK_V7'],
    perks: [
      'Chroni przed karami skarbowymi KAS i znosi koszt bazowego biura (-320 zł)',
      'Optymalizuje PIT/CIT i VAT o 12% miesięcznie',
      '+18% szansy na wygranie odwołania od mandatu',
    ],
    accentTone: 'sky',
  },
  {
    id: 'cleaning_company',
    name: 'Profesjonalna Firma Sprzątająca & Serwis DDD',
    shortName: 'Firma Sprzątająca',
    emoji: '🧹',
    tagline: 'Codzienne sprzątanie, dezynfekcja, karty HACCP i ochrona przed Sanepidem',
    description:
      'Ekipa sprzątająca codziennie utrzymuje czystość, prowadzi rejestry mycia HACCP oraz zabezpiecza przed szkodnikami, chroniąc przed mandatami i zaplombowaniem lokalu.',
    protectedAuthorities: ['sanepid', 'itd_vet'],
    protectedMeters: ['hygiene'],
    mbiznesBaseMonthly: 550,
    mbiznesPerPlotMonthly: 290,
    mfgBaseMonthly: 2900,
    mfgPerLevelMonthly: 550,
    preventsLabels: ['Mandaty i plombowanie przez Sanepid', 'Kary Weterynarii i braki HACCP'],
    perks: [
      'Utrzymuje Higienę i Sanepid na poziomie 95–100% każdego dnia',
      'Blokuje kary Sanepid i przestoje sanitarne',
      'W produkcji niemal eliminuje kryzys kontroli sanitarnej (-88%)',
    ],
    accentTone: 'emerald',
  },
  {
    id: 'bhp_fire_service',
    name: 'Zewnętrzny Specjalista BHP & Serwis PPOŻ',
    shortName: 'Specjalista BHP & PPOŻ',
    emoji: '🦺',
    tagline: 'Przeglądy gaśnic, szkolenia BHP, kontrole PIP, Straży Pożarnej i ITD',
    description:
      'Certyfikowany inspektor BHP i technik PPOŻ stale pilnują legalizacji gaśnic, dróg ewakuacyjnych, badań pracowników oraz przepisów przeciwpożarowych.',
    protectedAuthorities: ['pip', 'psp_fire'],
    protectedMeters: ['bhpFire'],
    mbiznesBaseMonthly: 480,
    mbiznesPerPlotMonthly: 220,
    mfgBaseMonthly: 2200,
    mfgPerLevelMonthly: 450,
    preventsLabels: ['Mandaty Państwowej Inspekcji Pracy (PIP)', 'Kary i plomby Straży Pożarnej (PSP)'],
    perks: [
      'Utrzymuje wskaźnik BHP i PPOŻ na poziomie 95–100% bez codziennego spadku',
      'Blokuje kary PIP oraz Straży Pożarnej i zmniejsza ryzyko awarii/strajków',
      'W produkcji podnosi morale załogi i ogranicza awarie linii (-60%)',
    ],
    accentTone: 'amber',
  },
  {
    id: 'eco_legal_service',
    name: 'Kancelaria Prawna, BDO & Ochrona Środowiska',
    shortName: 'Kancelaria & BDO',
    emoji: '⚖️',
    tagline: 'Ewidencja odpadów BDO, WIOŚ, UOKiK Omnibus, ZAiKS i obrona prawna',
    description:
      'Zespół prawników i doradców środowiskowych prowadzi rejestry BDO, pilnuje cenówek UOKiK i licencji ZAiKS/PINB oraz reprezentuje firmę w sporach.',
    protectedAuthorities: ['wios_eco', 'uokik_trade', 'straz_pinb'],
    protectedMeters: ['taxDocs'],
    mbiznesBaseMonthly: 590,
    mbiznesPerPlotMonthly: 200,
    mfgBaseMonthly: 2600,
    mfgPerLevelMonthly: 500,
    preventsLabels: ['Kary WIOŚ / BDO za odpady', 'Mandaty UOKiK, ZAiKS i PINB'],
    perks: [
      'Blokuje kary środowiskowe WIOŚ/BDO, handlowe UOKiK oraz ZAiKS/PINB',
      '+30% większa szansa na anulowanie mandatu w odwołaniu',
      'Zmniejsza ryzyko ciężkich kryzysów firmowych (-28%)',
    ],
    accentTone: 'violet',
  },
];

const VALID_SERVICE_IDS = new Set<BusinessServiceId>(
  BUSINESS_SERVICE_CATALOG.map((s) => s.id)
);

export function normalizeHiredServices(raw: unknown): BusinessServiceId[] {
  if (!Array.isArray(raw)) return [];
  const out: BusinessServiceId[] = [];
  for (const item of raw) {
    if (
      typeof item === 'string' &&
      VALID_SERVICE_IDS.has(item as BusinessServiceId) &&
      !out.includes(item as BusinessServiceId)
    ) {
      out.push(item as BusinessServiceId);
    }
  }
  return out;
}

export function getBusinessServiceById(id: BusinessServiceId): BusinessServiceSpec {
  return BUSINESS_SERVICE_CATALOG.find((s) => s.id === id) ?? BUSINESS_SERVICE_CATALOG[0];
}

export function computeMBiznesServiceMonthlyCost(
  serviceId: BusinessServiceId,
  activePlotsCount: number
): number {
  const spec = getBusinessServiceById(serviceId);
  const count = Math.max(1, activePlotsCount);
  return Math.round(spec.mbiznesBaseMonthly + spec.mbiznesPerPlotMonthly * count);
}

export function computeTotalMBiznesServicesMonthlyCost(
  hiredServices: BusinessServiceId[] | undefined,
  activePlotsCount: number
): number {
  if (!hiredServices || hiredServices.length === 0) return 0;
  return hiredServices.reduce(
    (sum, id) => sum + computeMBiznesServiceMonthlyCost(id, activePlotsCount),
    0
  );
}

export function computeMfgServiceMonthlyCost(
  serviceId: BusinessServiceId,
  lineLevel: number
): number {
  const spec = getBusinessServiceById(serviceId);
  const lvl = Math.max(1, Math.round(lineLevel));
  return Math.round(spec.mfgBaseMonthly + spec.mfgPerLevelMonthly * lvl);
}

export function computeTotalMfgServicesMonthlyCost(
  hiredServices: BusinessServiceId[] | undefined,
  lineLevel: number
): number {
  if (!hiredServices || hiredServices.length === 0) return 0;
  return hiredServices.reduce(
    (sum, id) => sum + computeMfgServiceMonthlyCost(id, lineLevel),
    0
  );
}

/**
 * Returns the hired service covering the given regulatory authority (if any).
 * Note: `itd_vet` inspections cover both veterinary/food (hygiene) and ITD transport/BHP (bhpFire).
 */
export function getProtectingServiceForAuthority(
  hiredServices: BusinessServiceId[] | undefined,
  authorityId: BusinessAuthorityId,
  meter: 'hygiene' | 'bhpFire' | 'taxDocs'
): BusinessServiceSpec | null {
  if (!hiredServices || hiredServices.length === 0) return null;

  for (const id of hiredServices) {
    const spec = getBusinessServiceById(id);
    if (authorityId === 'itd_vet') {
      if (meter === 'hygiene' && id === 'cleaning_company') return spec;
      if (meter === 'bhpFire' && id === 'bhp_fire_service') return spec;
      continue;
    }
    if (spec.protectedAuthorities.includes(authorityId)) {
      return spec;
    }
  }
  return null;
}

export function getMBiznesServiceProtectionSummary(hiredServices: BusinessServiceId[] | undefined): {
  hasAccountant: boolean;
  hasCleaning: boolean;
  hasBhpFire: boolean;
  hasEcoLegal: boolean;
  protectedMetersCount: number;
  allProtected: boolean;
} {
  const list = hiredServices || [];
  const hasAccountant = list.includes('accountant');
  const hasCleaning = list.includes('cleaning_company');
  const hasBhpFire = list.includes('bhp_fire_service');
  const hasEcoLegal = list.includes('eco_legal_service');
  const protectedMetersCount =
    (hasCleaning ? 1 : 0) + (hasBhpFire ? 1 : 0) + (hasAccountant || hasEcoLegal ? 1 : 0);
  return {
    hasAccountant,
    hasCleaning,
    hasBhpFire,
    hasEcoLegal,
    protectedMetersCount,
    allProtected: hasAccountant && hasCleaning && hasBhpFire && hasEcoLegal,
  };
}
