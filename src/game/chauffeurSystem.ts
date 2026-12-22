import type { SaveGame } from './types';

export type ChauffeurMode = 'on_call' | 'always_nearby';
export type ChauffeurVehicleSource = 'agency_car' | 'own_car' | 'driver_car';
export type ChauffeurHours = 'day' | 'full_24_7';

export interface ChauffeurRequirementOption {
  id: string;
  label: string;
  salaryAddPln: number;
}

export const CHAUFFEUR_REQUIREMENT_OPTIONS: ChauffeurRequirementOption[] = [
  { id: 'kat_b_5y', label: 'Min. 5 lat doświadczenia (kat. B)', salaryAddPln: 900 },
  { id: 'nda', label: 'Dyskrecja i umowa NDA', salaryAddPln: 1400 },
  { id: 'suit', label: 'Elegancki garnitur i kultura osobista', salaryAddPln: 800 },
  { id: 'clean_record', label: 'Czyste konto (0 pkt karnych)', salaryAddPln: 700 },
  { id: 'luxury_sport', label: 'Obsługa aut luksusowych i sportowych', salaryAddPln: 1600 },
  { id: 'english', label: 'Język angielski (komunikatywny+)', salaryAddPln: 1000 },
  { id: 'nights_weekends', label: 'Dyspozycyjność nocą i w weekendy', salaryAddPln: 1900 },
  { id: 'vip_routes', label: 'Perfekcyjna znajomość miasta i tras VIP', salaryAddPln: 600 },
  { id: 'security', label: 'Przeszkolenie ochronne / bezpieczna jazda', salaryAddPln: 2600 },
];

export interface ChauffeurAgencyPackage {
  id: string;
  name: string;
  subtitle: string;
  monthlyPricePln: number;
  mode: ChauffeurMode;
  vehicleSource: 'agency_car' | 'own_car';
  hours: ChauffeurHours;
  defaultCarLabel: string;
  carPaintHex: string;
  driverName: string;
  features: string[];
  badge: string;
}

export const CHAUFFEUR_AGENCY_PACKAGES: ChauffeurAgencyPackage[] = [
  {
    id: 'executive_on_call',
    name: 'Executive · Na wezwanie',
    subtitle: 'Prywatny szofer do Twojego własnego auta',
    monthlyPricePln: 5500,
    mode: 'on_call',
    vehicleSource: 'own_car',
    hours: 'day',
    defaultCarLabel: 'Twoje auto z garażu',
    carPaintHex: '#1e293b',
    driverName: 'Marek Kowalski',
    badge: 'START VIP',
    features: [
      'Prowadzi Twój własny samochód z garażu',
      'Przywołanie przez telefon / Nawigację (dojazd po mieście)',
      'Godziny pracy: 06:00–22:00 (0 zł za każdy kurs)',
      'Garnitur i pełna kultura osobista',
    ],
  },
  {
    id: 'business_fleet',
    name: 'Business · Flota 24/7',
    subtitle: 'Limuzyna firmowa klasy wyższej na telefon',
    monthlyPricePln: 11500,
    mode: 'on_call',
    vehicleSource: 'agency_car',
    hours: 'full_24_7',
    defaultCarLabel: 'Mercedes-Benz E 450 4MATIC',
    carPaintHex: '#0f172a',
    driverName: 'Tomasz Zieliński',
    badge: 'BIZNES',
    features: [
      'Firmowa limuzyna (Mercedes E / BMW 5)',
      'Tryb na wezwanie 24/7 — paliwo i serwis po naszej stronie',
      'Podpisana umowa o poufności (NDA)',
      'Ładowarka USB, woda, Wi-Fi w aucie',
    ],
  },
  {
    id: 'first_class_nearby',
    name: 'First Class · Zawsze blisko',
    subtitle: 'Szofer czeka w pobliżu gotowy do odjazdu',
    monthlyPricePln: 19000,
    mode: 'always_nearby',
    vehicleSource: 'agency_car',
    hours: 'full_24_7',
    defaultCarLabel: 'Mercedes-Benz S 580 Obsidian',
    carPaintHex: '#111827',
    driverName: 'Piotr Nowak-Krakowski',
    badge: 'DYŻUR 24/7',
    features: [
      'Szofer dyżuruje tuż przy krawężniku obok Ciebie',
      'Flagowa limuzyna S-Klasa / BMW 7 (lub Twoje auto)',
      'Błyskawiczny odbiór w każdej chwili',
      'Obsługa tras krajowych i lotniskowych 24/7',
    ],
  },
  {
    id: 'presidential_maybach',
    name: 'Presidential · Maybach & Ochrona',
    subtitle: 'Pełna dyskrecja, dyżur stały i szofer-ochroniarz',
    monthlyPricePln: 29500,
    mode: 'always_nearby',
    vehicleSource: 'agency_car',
    hours: 'full_24_7',
    defaultCarLabel: 'Mercedes-Maybach S 680',
    carPaintHex: '#09090b',
    driverName: 'Andrzej Wójcik (Były SOP)',
    badge: 'ELITA',
    features: [
      'Zawsze blisko Ciebie — gotowość VIP 24/7/365',
      'Maybach S 680 z szoferem po szkoleniu SOP',
      'Ochrona osobista + pełny parasol dyskrecji',
      'Priorytetowa zmiana auta na Twoje życzenie',
    ],
  },
];

export const AGENCY_FLEET_CARS = [
  { id: 'e_class', label: 'Mercedes-Benz E 450', paintHex: '#1e293b', priceAddPln: 4200 },
  { id: 'bmw_7', label: 'BMW 740d xDrive', paintHex: '#172554', priceAddPln: 7200 },
  { id: 's_class', label: 'Mercedes-Benz S 580', paintHex: '#0f172a', priceAddPln: 9200 },
  { id: 'maybach', label: 'Mercedes-Maybach S 680', paintHex: '#09090b', priceAddPln: 13800 },
] as const;

export type AgencyFleetCarId = (typeof AGENCY_FLEET_CARS)[number]['id'];

export interface ChauffeurCandidate {
  id: string;
  fullName: string;
  age: number;
  yearsExp: number;
  rating: number;
  hasOwnCar: boolean;
  carLabel?: string;
  carPaintHex?: string;
  bio: string;
  salaryResponse: 'eager' | 'fair' | 'counter' | 'reject';
  reactionText: string;
  askedSalaryPln: number;
  status: 'pending' | 'accepted' | 'rejected';
}

export interface ChauffeurOlxListing {
  id: string;
  title: string;
  conditionsText: string;
  customRequirementsText: string;
  selectedRequirementIds: string[];
  monthlySalaryPln: number;
  estimatedMarketSalaryPln: number;
  vehicleSource: 'own_car' | 'driver_car';
  playerCarId?: string | null;
  playerCarLabel?: string | null;
  mode: ChauffeurMode;
  createdDate: string;
  candidates: ChauffeurCandidate[];
  status: 'active' | 'hired' | 'closed';
}

export interface ChauffeurContract {
  id: string;
  source: 'agency' | 'olx';
  companyOrListingTitle: string;
  driverName: string;
  monthlyPricePln: number;
  mode: ChauffeurMode;
  vehicleSource: ChauffeurVehicleSource;
  playerCarId?: string | null;
  carLabel: string;
  carPaintHex: string;
  hours: ChauffeurHours;
  hasSecurityTraining: boolean;
  hiredDate: string;
  lastPaidMonth: string; // YYYY-MM
  totalPaidPln: number;
  ridesCompleted: number;
}

export interface ChauffeurState {
  activeContract: ChauffeurContract | null;
  olxListings: ChauffeurOlxListing[];
}

export function ensureChauffeurState(state: SaveGame): ChauffeurState {
  return state.chauffeur ?? { activeContract: null, olxListings: [] };
}

export function computeCustomAgencyMonthlyPrice(params: {
  mode: ChauffeurMode;
  vehicleSource: 'agency_car' | 'own_car';
  fleetCarId: AgencyFleetCarId;
  hours: ChauffeurHours;
  withNda: boolean;
  withSecurity: boolean;
  withEnglish: boolean;
}): number {
  let price = 5000;
  if (params.mode === 'always_nearby') price += 4800;
  if (params.hours === 'full_24_7') price += 2200;
  if (params.vehicleSource === 'agency_car') {
    const fleet = AGENCY_FLEET_CARS.find((c) => c.id === params.fleetCarId) ?? AGENCY_FLEET_CARS[0];
    price += fleet.priceAddPln;
  }
  if (params.withNda) price += 1200;
  if (params.withEnglish) price += 900;
  if (params.withSecurity) price += 2500;
  return Math.max(5000, Math.min(30000, Math.round(price / 100) * 100));
}

export function estimateChauffeurMarketSalary(params: {
  mode: ChauffeurMode;
  vehicleSource: 'own_car' | 'driver_car';
  selectedRequirementIds: string[];
}): number {
  let est = params.mode === 'always_nearby' ? 11500 : 6800;
  if (params.vehicleSource === 'driver_car') est += 4600;
  for (const id of params.selectedRequirementIds) {
    const opt = CHAUFFEUR_REQUIREMENT_OPTIONS.find((r) => r.id === id);
    if (opt) est += opt.salaryAddPln;
  }
  return Math.round(est / 100) * 100;
}

export interface ChauffeurLuxuryWarning {
  isWealthyEnough: boolean;
  label: string;
  detail: string;
  monthlyIncomeEstimate: number;
  liquidFunds: number;
}

export function getChauffeurLuxuryWarning(state: SaveGame, monthlyCost = 5500): ChauffeurLuxuryWarning {
  const liquidFunds = Math.max(0, (state.bankBalance ?? 0) + (state.cashBalance ?? 0));
  const salaryNet = state.currentJobId ? 5200 : 0;
  const hasTruckingBusiness = Boolean(state.trucking?.company?.founded);
  const monthlyIncomeEstimate = Math.round(salaryNet + (hasTruckingBusiness ? 18000 : 0));
  const ratioOk = monthlyIncomeEstimate >= monthlyCost * 2.2 || liquidFunds >= monthlyCost * 6;
  if (ratioOk) {
    return {
      isWealthyEnough: true,
      label: 'Budżet pozwala na usługę VIP',
      detail: `Stały koszt ${monthlyCost.toLocaleString('pl-PL')} zł/mies. jest osiągalny przy Twoich środkach (${Math.round(liquidFunds).toLocaleString('pl-PL')} zł).`,
      monthlyIncomeEstimate,
      liquidFunds,
    };
  }
  return {
    isWealthyEnough: false,
    label: 'Luksus nie dla zwykłego etatu',
    detail: `Prywatny szofer kosztuje ${monthlyCost.toLocaleString('pl-PL')} zł/mies. Przy standardowym etacie (${salaryNet > 0 ? 'ok. 4–6 tys. zł netto' : 'brak stałego etatu'}) może szybko zrujnować Twój budżet.`,
    monthlyIncomeEstimate,
    liquidFunds,
  };
}

function deductChauffeurFunds(
  state: SaveGame,
  amount: number
): { ok: true; nextState: SaveGame } | { ok: false; error: string } {
  const bank = state.bankBalance ?? 0;
  const cash = state.cashBalance ?? 0;
  if (bank >= amount) {
    const nextBank = Math.round((bank - amount) * 100) / 100;
    return { ok: true, nextState: { ...state, bankBalance: nextBank, balance: nextBank } };
  }
  if (bank + cash >= amount) {
    const rest = Math.round((amount - bank) * 100) / 100;
    return {
      ok: true,
      nextState: {
        ...state,
        bankBalance: 0,
        balance: 0,
        cashBalance: Math.round((cash - rest) * 100) / 100,
      },
    };
  }
  return {
    ok: false,
    error: `Za mało środków! Potrzebujesz ${amount.toLocaleString('pl-PL')} zł na opłacenie pierwszego miesiąca szofera (masz ${Math.round(bank + cash).toLocaleString('pl-PL')} zł).`,
  };
}

function appendChauffeurTx(
  state: SaveGame,
  title: string,
  counterparty: string,
  amount: number
): SaveGame['transactions'] {
  return [
    {
      id: `tx_chf_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      date: state.currentDate,
      title,
      counterparty,
      category: 'car' as const,
      amount: -Math.abs(amount),
      balanceAfter: state.bankBalance,
    },
    ...(state.transactions || []).slice(0, 199),
  ];
}

function resolveOwnedCarLabelAndColor(state: SaveGame, carId?: string | null): {
  label: string;
  paintHex: string;
  carId: string | null;
} {
  const cars = state.ownedCars || [];
  const chosen = (carId ? cars.find((c) => c.id === carId) : null) ?? cars[0] ?? null;
  if (!chosen) {
    return { label: 'Limuzyna zastępcza (brak auta)', paintHex: '#1e293b', carId: null };
  }
  return {
    label: `${chosen.config.brand} ${chosen.config.modelName}`,
    paintHex: chosen.config.paintHex || '#1e293b',
    carId: chosen.id,
  };
}

export function hireAgencyChauffeur(
  state: SaveGame,
  params: {
    title: string;
    driverName: string;
    monthlyPricePln: number;
    mode: ChauffeurMode;
    vehicleSource: 'agency_car' | 'own_car';
    carLabel: string;
    carPaintHex: string;
    playerCarId?: string | null;
    hours: ChauffeurHours;
    hasSecurityTraining: boolean;
  }
): { ok: boolean; nextState: SaveGame; message: string } {
  if (params.vehicleSource === 'own_car' && (state.ownedCars || []).length === 0) {
    return {
      ok: false,
      nextState: state,
      message: 'Nie masz własnego samochodu w garażu — wybierz pakiet z autem firmowym lub najpierw kup auto.',
    };
  }
  const charge = deductChauffeurFunds(state, params.monthlyPricePln);
  if (!charge.ok) {
    return { ok: false, nextState: state, message: charge.error };
  }
  const carInfo =
    params.vehicleSource === 'own_car'
      ? resolveOwnedCarLabelAndColor(charge.nextState, params.playerCarId)
      : { label: params.carLabel, paintHex: params.carPaintHex, carId: null };

  const curMonth = state.currentDate.slice(0, 7);
  const contract: ChauffeurContract = {
    id: `chf_${Date.now()}`,
    source: 'agency',
    companyOrListingTitle: params.title,
    driverName: params.driverName,
    monthlyPricePln: params.monthlyPricePln,
    mode: params.mode,
    vehicleSource: params.vehicleSource,
    playerCarId: carInfo.carId,
    carLabel: carInfo.label,
    carPaintHex: carInfo.paintHex,
    hours: params.hours,
    hasSecurityTraining: params.hasSecurityTraining,
    hiredDate: state.currentDate,
    lastPaidMonth: curMonth,
    totalPaidPln: params.monthlyPricePln,
    ridesCompleted: 0,
  };
  const chState = ensureChauffeurState(charge.nextState);
  return {
    ok: true,
    nextState: {
      ...charge.nextState,
      chauffeur: { ...chState, activeContract: contract },
      transactions: appendChauffeurTx(
        charge.nextState,
        `Wynajem szofera: ${params.driverName}`,
        'Royale Chauffeur Polska',
        params.monthlyPricePln
      ),
    },
    message: `🎩 Wynajęto szofera: ${params.driverName} (${params.monthlyPricePln.toLocaleString('pl-PL')} zł/mies.). Pierwszy miesiąc opłacony!`,
  };
}

export function updateChauffeurContractSettings(
  state: SaveGame,
  patch: Partial<Pick<ChauffeurContract, 'mode' | 'vehicleSource' | 'playerCarId' | 'carLabel' | 'carPaintHex'>>
): SaveGame {
  const chState = ensureChauffeurState(state);
  if (!chState.activeContract) return state;
  const cur = chState.activeContract;
  const nextVehicleSource = patch.vehicleSource ?? cur.vehicleSource;
  let nextCarLabel = patch.carLabel ?? cur.carLabel;
  let nextPaint = patch.carPaintHex ?? cur.carPaintHex;
  let nextCarId = patch.playerCarId !== undefined ? patch.playerCarId : cur.playerCarId;

  if (nextVehicleSource === 'own_car' && patch.vehicleSource === 'own_car') {
    const info = resolveOwnedCarLabelAndColor(state, nextCarId);
    nextCarLabel = info.label;
    nextPaint = info.paintHex;
    nextCarId = info.carId;
  }

  return {
    ...state,
    chauffeur: {
      ...chState,
      activeContract: {
        ...cur,
        mode: patch.mode ?? cur.mode,
        vehicleSource: nextVehicleSource,
        playerCarId: nextCarId,
        carLabel: nextCarLabel,
        carPaintHex: nextPaint,
      },
    },
  };
}

export function recordChauffeurRideCompleted(state: SaveGame): SaveGame {
  const chState = ensureChauffeurState(state);
  if (!chState.activeContract) return state;
  return {
    ...state,
    chauffeur: {
      ...chState,
      activeContract: {
        ...chState.activeContract,
        ridesCompleted: (chState.activeContract.ridesCompleted || 0) + 1,
      },
    },
  };
}

export function terminateChauffeurContract(state: SaveGame): SaveGame {
  const chState = ensureChauffeurState(state);
  if (!chState.activeContract) return state;
  return {
    ...state,
    chauffeur: { ...chState, activeContract: null },
  };
}

const CANDIDATE_NAMES = [
  'Krzysztof Nowak',
  'Dariusz Majewski',
  'Paweł Kamiński',
  'Rafał Wiśniewski',
  'Michał Lewandowski',
  'Adam Grabowski',
  'Grzegorz Wróbel',
  'Łukasz Kaczmarek',
  'Marcin Król',
  'Sebastian Dudek',
];

const CANDIDATE_CARS = [
  { label: 'Mercedes-Benz E 300d', hex: '#1e293b' },
  { label: 'BMW 530d xDrive', hex: '#172554' },
  { label: 'Audi A6 3.0 TDI', hex: '#334155' },
  { label: 'Lexus ES 300h', hex: '#0f172a' },
  { label: 'Mercedes-Benz S 350d', hex: '#09090b' },
];

export function generateChauffeurCandidates(
  listing: Pick<
    ChauffeurOlxListing,
    'monthlySalaryPln' | 'estimatedMarketSalaryPln' | 'vehicleSource' | 'mode' | 'selectedRequirementIds'
  >
): ChauffeurCandidate[] {
  const ratio = listing.monthlySalaryPln / Math.max(1, listing.estimatedMarketSalaryPln);
  const shuffledNames = [...CANDIDATE_NAMES].sort(() => Math.random() - 0.5);

  // Very low salary (like average minimum wage) -> almost nobody wants to apply
  if (ratio < 0.52) {
    return [
      {
        id: `cand_${Date.now()}_0`,
        fullName: shuffledNames[0],
        age: 34,
        yearsExp: 6,
        rating: 4.1,
        hasOwnCar: listing.vehicleSource === 'driver_car',
        carLabel: listing.vehicleSource === 'driver_car' ? 'Skoda Superb' : undefined,
        carPaintHex: '#334155',
        bio: 'Prywatny kierowca z doświadczeniem. Za taką kwotę niestety nie podejmuję się pracy.',
        salaryResponse: 'reject',
        reactionText: `Za ${listing.monthlySalaryPln.toLocaleString('pl-PL')} zł to stawka jak na zwykłym etacie, nie dla prywatnego szofera! Realnie oczekuję min. ${listing.estimatedMarketSalaryPln.toLocaleString('pl-PL')} zł/mies.`,
        askedSalaryPln: listing.estimatedMarketSalaryPln,
        status: 'pending',
      },
    ];
  }

  const count = ratio >= 1.12 ? 4 : ratio >= 0.85 ? 3 : 2;
  const out: ChauffeurCandidate[] = [];
  for (let i = 0; i < count; i++) {
    const car = CANDIDATE_CARS[Math.floor(Math.random() * CANDIDATE_CARS.length)];
    const exp = 4 + Math.floor(Math.random() * 14);
    const age = 26 + exp + Math.floor(Math.random() * 6);
    const wantsMore = ratio < 0.92 || i === count - 1 && ratio < 1.05;
    const askedSalaryPln = wantsMore
      ? Math.round((listing.estimatedMarketSalaryPln * (0.96 + Math.random() * 0.14)) / 100) * 100
      : listing.monthlySalaryPln;
    out.push({
      id: `cand_${Date.now()}_${i}`,
      fullName: shuffledNames[i % shuffledNames.length],
      age,
      yearsExp: exp,
      rating: Number((4.3 + Math.random() * 0.7).toFixed(1)),
      hasOwnCar: listing.vehicleSource === 'driver_car',
      carLabel: listing.vehicleSource === 'driver_car' ? car.label : undefined,
      carPaintHex: listing.vehicleSource === 'driver_car' ? car.hex : undefined,
      bio: `${exp} lat za kółkiem, dyskrecja gwarantowana, płynna i spokojna jazda w ruchu miejskim i na trasie.`,
      salaryResponse: ratio >= 1.12 ? 'eager' : wantsMore ? 'counter' : 'fair',
      reactionText:
        ratio >= 1.12
          ? 'Świetne warunki! Jestem gotowy zacząć nawet od zaraz.'
          : wantsMore
            ? `Ciekawe ogłoszenie, ale przy takich wymaganiach oczekuję ${askedSalaryPln.toLocaleString('pl-PL')} zł/mies.`
            : 'Proponowana stawka jest uczciwa — chętnie podejmę współpracę.',
      askedSalaryPln,
      status: 'pending',
    });
  }
  return out;
}

export function postChauffeurOlxListing(
  state: SaveGame,
  params: {
    title: string;
    conditionsText: string;
    customRequirementsText: string;
    selectedRequirementIds: string[];
    monthlySalaryPln: number;
    vehicleSource: 'own_car' | 'driver_car';
    playerCarId?: string | null;
    mode: ChauffeurMode;
  }
): { ok: boolean; nextState: SaveGame; message: string } {
  if (params.vehicleSource === 'own_car' && (state.ownedCars || []).length === 0) {
    return {
      ok: false,
      nextState: state,
      message: 'Nie masz własnego pojazdu w garażu — wybierz „Szofer z własnym autem”.',
    };
  }
  const cleanTitle = params.title.trim() || 'Szukam prywatnego szofera';
  const salary = Math.max(2500, Math.min(60000, Math.round(params.monthlySalaryPln)));
  const est = estimateChauffeurMarketSalary({
    mode: params.mode,
    vehicleSource: params.vehicleSource,
    selectedRequirementIds: params.selectedRequirementIds,
  });
  const carInfo =
    params.vehicleSource === 'own_car' ? resolveOwnedCarLabelAndColor(state, params.playerCarId) : null;

  const listing: ChauffeurOlxListing = {
    id: `chf_olx_${Date.now()}`,
    title: cleanTitle,
    conditionsText: params.conditionsText.trim(),
    customRequirementsText: params.customRequirementsText.trim(),
    selectedRequirementIds: [...params.selectedRequirementIds],
    monthlySalaryPln: salary,
    estimatedMarketSalaryPln: est,
    vehicleSource: params.vehicleSource,
    playerCarId: carInfo?.carId ?? null,
    playerCarLabel: carInfo?.label ?? null,
    mode: params.mode,
    createdDate: state.currentDate,
    candidates: generateChauffeurCandidates({
      monthlySalaryPln: salary,
      estimatedMarketSalaryPln: est,
      vehicleSource: params.vehicleSource,
      mode: params.mode,
      selectedRequirementIds: params.selectedRequirementIds,
    }),
    status: 'active',
  };

  const chState = ensureChauffeurState(state);
  return {
    ok: true,
    nextState: {
      ...state,
      chauffeur: {
        ...chState,
        olxListings: [listing, ...chState.olxListings],
      },
    },
    message: `Opublikowano ogłoszenie OLX „${cleanTitle}” — wpłynęło ${listing.candidates.length} odpowiedzi od kandydatów.`,
  };
}

export function hireFromOlxListing(
  state: SaveGame,
  listingId: string,
  candidateId: string
): { ok: boolean; nextState: SaveGame; message: string } {
  const chState = ensureChauffeurState(state);
  const listing = chState.olxListings.find((l) => l.id === listingId);
  if (!listing) return { ok: false, nextState: state, message: 'Nie znaleziono ogłoszenia.' };
  const cand = listing.candidates.find((c) => c.id === candidateId);
  if (!cand) return { ok: false, nextState: state, message: 'Nie znaleziono kandydata.' };
  if (cand.salaryResponse === 'reject') {
    return {
      ok: false,
      nextState: state,
      message: 'Ten kandydat odrzucił ofertę ze względu na zbyt niską pensję.',
    };
  }
  const agreedSalary = cand.askedSalaryPln;
  const charge = deductChauffeurFunds(state, agreedSalary);
  if (!charge.ok) return { ok: false, nextState: state, message: charge.error };

  const carInfo =
    listing.vehicleSource === 'own_car'
      ? resolveOwnedCarLabelAndColor(charge.nextState, listing.playerCarId)
      : {
          label: cand.carLabel || 'Sedan klasy wyższej',
          paintHex: cand.carPaintHex || '#1e293b',
          carId: null,
        };

  const contract: ChauffeurContract = {
    id: `chf_olx_${Date.now()}`,
    source: 'olx',
    companyOrListingTitle: listing.title,
    driverName: cand.fullName,
    monthlyPricePln: agreedSalary,
    mode: listing.mode,
    vehicleSource: listing.vehicleSource === 'own_car' ? 'own_car' : 'driver_car',
    playerCarId: carInfo.carId,
    carLabel: carInfo.label,
    carPaintHex: carInfo.paintHex,
    hours: listing.selectedRequirementIds.includes('nights_weekends') ? 'full_24_7' : 'day',
    hasSecurityTraining: listing.selectedRequirementIds.includes('security'),
    hiredDate: state.currentDate,
    lastPaidMonth: state.currentDate.slice(0, 7),
    totalPaidPln: agreedSalary,
    ridesCompleted: 0,
  };

  const nextListings = chState.olxListings.map((l) =>
    l.id === listingId
      ? {
          ...l,
          status: 'hired' as const,
          candidates: l.candidates.map((c) => ({
            ...c,
            status: c.id === candidateId ? ('accepted' as const) : ('rejected' as const),
          })),
        }
      : l
  );

  return {
    ok: true,
    nextState: {
      ...charge.nextState,
      chauffeur: { activeContract: contract, olxListings: nextListings },
      transactions: appendChauffeurTx(
        charge.nextState,
        `Wynagrodzenie szofera (OLX): ${cand.fullName}`,
        cand.fullName,
        agreedSalary
      ),
    },
    message: `🎩 Zatrudniono szofera ${cand.fullName} z OLX (${agreedSalary.toLocaleString('pl-PL')} zł/mies.). Pierwszy miesiąc opłacony!`,
  };
}

export function rejectOlxChauffeurCandidate(
  state: SaveGame,
  listingId: string,
  candidateId: string
): SaveGame {
  const chState = ensureChauffeurState(state);
  return {
    ...state,
    chauffeur: {
      ...chState,
      olxListings: chState.olxListings.map((l) =>
        l.id === listingId
          ? {
              ...l,
              candidates: l.candidates.map((c) =>
                c.id === candidateId ? { ...c, status: 'rejected' as const } : c
              ),
            }
          : l
      ),
    },
  };
}

export function removeChauffeurOlxListing(state: SaveGame, listingId: string): SaveGame {
  const chState = ensureChauffeurState(state);
  return {
    ...state,
    chauffeur: {
      ...chState,
      olxListings: chState.olxListings.filter((l) => l.id !== listingId),
    },
  };
}

export function tickChauffeurDaily(
  state: SaveGame,
  nextDate: string
): { nextState: SaveGame; highlights: string[] } {
  const chState = ensureChauffeurState(state);
  const contract = chState.activeContract;
  if (!contract) return { nextState: state, highlights: [] };
  const monthKey = nextDate.slice(0, 7);
  if (monthKey <= contract.lastPaidMonth) return { nextState: state, highlights: [] };

  const charge = deductChauffeurFunds(state, contract.monthlyPricePln);
  if (!charge.ok) {
    return {
      nextState: {
        ...state,
        chauffeur: { ...chState, activeContract: null },
      },
      highlights: [
        `🎩 Brak środków na szofera (${contract.monthlyPricePln.toLocaleString('pl-PL')} zł/mies.) — ${contract.driverName} rozwiązał umowę.`,
      ],
    };
  }

  return {
    nextState: {
      ...charge.nextState,
      chauffeur: {
        ...chState,
        activeContract: {
          ...contract,
          lastPaidMonth: monthKey,
          totalPaidPln: contract.totalPaidPln + contract.monthlyPricePln,
        },
      },
      transactions: appendChauffeurTx(
        charge.nextState,
        `Abonament za szofera (${contract.driverName})`,
        contract.source === 'agency' ? 'Royale Chauffeur Polska' : contract.driverName,
        contract.monthlyPricePln
      ),
    },
    highlights: [
      `🎩 Opłacono kolejny miesiąc za szofera (${contract.driverName}): -${contract.monthlyPricePln.toLocaleString('pl-PL')} zł.`,
    ],
  };
}
