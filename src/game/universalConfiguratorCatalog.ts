import {
  addMonthsISO,
  calculateMonthlyInstallment,
  formatPLN,
  getExactAge,
} from './catalog';
import {
  CarBodyType,
  CarConfiguration,
  CarExhaustStyle,
  CarModelSpec,
  DEFAULT_UNDER_DASH_BACKDROP_ID,
  getUnderDashBackdropById,
  OwnedCar,
} from './cars';
import { calculateLeasingQuote } from './carService';
import type { FuelType } from './usedCars';
import type { SaveGame } from './types';

export type PaintFinishType = 'standard' | 'metallic' | 'pearl' | 'matte';

export interface UniversalPaintSwatch {
  id: string;
  name: string;
  hex: string;
  finish: PaintFinishType;
  metalness: number;
  roughness: number;
  price: number;
}

export const PAINT_FINISH_META: Record<
  PaintFinishType,
  { label: string; surcharge: number; metalness: number; roughness: number }
> = {
  standard: { label: 'Akryl / Standard', surcharge: 0, metalness: 0.18, roughness: 0.28 },
  metallic: { label: 'Metaliczny', surcharge: 3400, metalness: 0.82, roughness: 0.2 },
  pearl: { label: 'Perłowy', surcharge: 5200, metalness: 0.72, roughness: 0.16 },
  matte: { label: 'Matowy / Satin', surcharge: 11800, metalness: 0.35, roughness: 0.68 },
};

export const UNIVERSAL_PAINT_COLORS: Array<{
  id: string;
  name: string;
  hex: string;
  defaultFinish: PaintFinishType;
}> = [
  { id: 'uni_black', name: 'Czarny', hex: '#14171d', defaultFinish: 'metallic' },
  { id: 'uni_white', name: 'Biały', hex: '#f4f5f7', defaultFinish: 'standard' },
  { id: 'uni_silver', name: 'Srebrny', hex: '#c0c7d1', defaultFinish: 'metallic' },
  { id: 'uni_grey', name: 'Szary', hex: '#5f6773', defaultFinish: 'metallic' },
  { id: 'uni_nardo', name: 'Szary Nardo', hex: '#737982', defaultFinish: 'standard' },
  { id: 'uni_red', name: 'Czerwony', hex: '#b91c1c', defaultFinish: 'metallic' },
  { id: 'uni_crimson', name: 'Bordowy', hex: '#6e1b29', defaultFinish: 'pearl' },
  { id: 'uni_blue', name: 'Niebieski', hex: '#1d4ed8', defaultFinish: 'metallic' },
  { id: 'uni_navy', name: 'Granatowy', hex: '#172554', defaultFinish: 'pearl' },
  { id: 'uni_sky', name: 'Błękitny', hex: '#0284c7', defaultFinish: 'metallic' },
  { id: 'uni_green', name: 'Zielony', hex: '#14532d', defaultFinish: 'metallic' },
  { id: 'uni_emerald', name: 'Szmaragdowy', hex: '#065f46', defaultFinish: 'pearl' },
  { id: 'uni_yellow', name: 'Żółty', hex: '#eab308', defaultFinish: 'standard' },
  { id: 'uni_orange', name: 'Pomarańczowy', hex: '#ea580c', defaultFinish: 'metallic' },
  { id: 'uni_bronze', name: 'Brązowy', hex: '#78350f', defaultFinish: 'metallic' },
  { id: 'uni_champagne', name: 'Szampański', hex: '#c9b79c', defaultFinish: 'pearl' },
];

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 24, g: 24, b: 27 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export interface UniversalEngineOption {
  id: string;
  label: string;
  fuelType: FuelType;
  displacementLabel: string;
  displacementCc: number;
  hp: number;
  torqueNm: number;
  zeroToHundredSec: number;
  topSpeedKmh: number;
  gearbox: string;
  priceDelta: number;
  laborCostPln: number;
  installMinutes: number;
  isStock?: boolean;
}

export interface UniversalDriveOption {
  id: 'FWD' | 'RWD' | 'AWD' | '4x4';
  label: string;
  description: string;
  priceDelta: number;
  laborCostPln: number;
  installMinutes: number;
  physicsDrive: 'FWD' | 'RWD' | 'AWD';
  isStock?: boolean;
  retrofitAllowed: boolean;
  retrofitNote?: string;
}

export interface UniversalExhaustOption {
  id: CarExhaustStyle;
  label: string;
  shortLabel: string;
  soundProfile: string;
  visualTips: string;
  price: number;
  laborCostPln: number;
  installMinutes: number;
  hpBonus: number;
  availableFor: (model: CarModelSpec) => boolean;
}

export type EquipmentSystemId =
  | 'acc'
  | 'rear_camera'
  | 'parking_sensors'
  | 'camera_360'
  | 'lane_assist'
  | 'blind_spot'
  | 'aeb'
  | 'matrix_led'
  | 'adaptive_lights'
  | 'heated_seats'
  | 'ventilated_seats'
  | 'electric_seats'
  | 'panoramic_roof'
  | 'premium_audio'
  | 'navigation'
  | 'digital_cluster'
  | 'keyless'
  | 'electric_tailgate';

export type SystemAvailabilityStatus = 'factory' | 'available' | 'unavailable';

export interface OptionalEquipmentSystemSpec {
  id: EquipmentSystemId;
  name: string;
  category: 'Bezpieczeństwo i ADAS' | 'Światła i widoczność' | 'Komfort' | 'Multimedia i technologia';
  description: string;
  price: number;
  laborCostPln: number;
  installMinutes: number;
}

export const OPTIONAL_EQUIPMENT_SYSTEMS: OptionalEquipmentSystemSpec[] = [
  {
    id: 'acc',
    name: 'Adaptacyjny tempomat (ACC)',
    category: 'Bezpieczeństwo i ADAS',
    description: 'Utrzymuje zadaną prędkość i bezpieczny dystans z funkcją Stop & Go.',
    price: 3800,
    laborCostPln: 650,
    installMinutes: 180,
  },
  {
    id: 'rear_camera',
    name: 'Kamera cofania',
    category: 'Bezpieczeństwo i ADAS',
    description: 'Szerokokątny obraz HD z dynamicznymi liniami pomocniczymi.',
    price: 1650,
    laborCostPln: 420,
    installMinutes: 120,
  },
  {
    id: 'parking_sensors',
    name: 'Czujniki parkowania (przód + tył)',
    category: 'Bezpieczeństwo i ADAS',
    description: 'Sygnalizacja akustyczna i graficzna odległości przy manewrowaniu.',
    price: 1950,
    laborCostPln: 480,
    installMinutes: 150,
  },
  {
    id: 'camera_360',
    name: 'Kamera 360° (Surround View)',
    category: 'Bezpieczeństwo i ADAS',
    description: 'Widok z lotu ptaka z czterech kamer do precyzyjnego parkowania.',
    price: 4900,
    laborCostPln: 890,
    installMinutes: 260,
  },
  {
    id: 'lane_assist',
    name: 'Asystent pasa ruchu (LKA)',
    category: 'Bezpieczeństwo i ADAS',
    description: 'Automatyczne korygowanie toru jazdy przy niezamierzonym zjechaniu z pasa.',
    price: 2200,
    laborCostPln: 450,
    installMinutes: 140,
  },
  {
    id: 'blind_spot',
    name: 'Monitorowanie martwego pola (BSM)',
    category: 'Bezpieczeństwo i ADAS',
    description: 'Radary tylne ostrzegające o pojazdach w martwym polu lusterek.',
    price: 2650,
    laborCostPln: 520,
    installMinutes: 160,
  },
  {
    id: 'aeb',
    name: 'Automatyczne hamowanie awaryjne (AEB)',
    category: 'Bezpieczeństwo i ADAS',
    description: 'Wykrywa ryzyko kolizji z pojazdami i pieszymi, uruchamiając hamulce.',
    price: 2400,
    laborCostPln: 490,
    installMinutes: 150,
  },
  {
    id: 'matrix_led',
    name: 'Reflektory Matrix LED',
    category: 'Światła i widoczność',
    description: 'Selektywne wycinanie wiązki światła bez oślepiania innych kierowców.',
    price: 6800,
    laborCostPln: 920,
    installMinutes: 240,
  },
  {
    id: 'adaptive_lights',
    name: 'Reflektory adaptacyjne',
    category: 'Światła i widoczność',
    description: 'Dynamiczne doświetlanie zakrętów i regulacja zasięgu świateł.',
    price: 3900,
    laborCostPln: 600,
    installMinutes: 180,
  },
  {
    id: 'heated_seats',
    name: 'Podgrzewane fotele',
    category: 'Komfort',
    description: 'Trzystopniowe ogrzewanie przednich foteli z regulacją z panelu.',
    price: 1850,
    laborCostPln: 440,
    installMinutes: 160,
  },
  {
    id: 'ventilated_seats',
    name: 'Wentylowane fotele',
    category: 'Komfort',
    description: 'Aktywne chłodzenie perforowanej tapicerki podczas upałów.',
    price: 4200,
    laborCostPln: 760,
    installMinutes: 240,
  },
  {
    id: 'electric_seats',
    name: 'Elektryczna regulacja foteli z pamięcią',
    category: 'Komfort',
    description: 'Wielokierunkowe ustawianie pozycji z zapisem profili kierowcy.',
    price: 4600,
    laborCostPln: 680,
    installMinutes: 210,
  },
  {
    id: 'panoramic_roof',
    name: 'Dach panoramiczny',
    category: 'Komfort',
    description: 'Przeszklony dach z elektryczną roletą przeciwsłoneczną.',
    price: 6900,
    laborCostPln: 1450,
    installMinutes: 420,
  },
  {
    id: 'premium_audio',
    name: 'System nagłośnienia premium',
    category: 'Multimedia i technologia',
    description: 'Rozbudowany zestaw głośników z wzmacniaczem DSP i subwooferem.',
    price: 5400,
    laborCostPln: 780,
    installMinutes: 240,
  },
  {
    id: 'navigation',
    name: 'Nawigacja satelitarna PL / EU',
    category: 'Multimedia i technologia',
    description: 'Wbudowane mapy offline z informacjami o ruchu i fotoradarach.',
    price: 2900,
    laborCostPln: 320,
    installMinutes: 90,
  },
  {
    id: 'digital_cluster',
    name: 'Cyfrowe zegary (Virtual Cockpit)',
    category: 'Multimedia i technologia',
    description: 'Konfigurowalny ekran HD w miejscu klasycznych wskaźników.',
    price: 3600,
    laborCostPln: 590,
    installMinutes: 180,
  },
  {
    id: 'keyless',
    name: 'Bezkluczykowy dostęp (Keyless Go)',
    category: 'Multimedia i technologia',
    description: 'Otwieranie drzwi i uruchamianie silnika przyciskiem bez wyjmowania kluczyka.',
    price: 2500,
    laborCostPln: 540,
    installMinutes: 160,
  },
  {
    id: 'electric_tailgate',
    name: 'Elektryczna klapa bagażnika',
    category: 'Komfort',
    description: 'Automatyczne otwieranie i zamykanie bagażnika przyciskiem lub ruchem stopy.',
    price: 2800,
    laborCostPln: 560,
    installMinutes: 180,
  },
];

export const UNIVERSAL_EXHAUST_OPTIONS: UniversalExhaustOption[] = [
  {
    id: 'stock',
    label: 'Fabryczny układ wydechowy',
    shortLabel: 'Fabryczny',
    soundProfile: 'Cichy, zbalansowany dźwięk seryjny zgodny z normą hałasu.',
    visualTips: 'Standardowe zakończenie zderzaka',
    price: 0,
    laborCostPln: 0,
    installMinutes: 0,
    hpBonus: 0,
    availableFor: () => true,
  },
  {
    id: 'tips',
    label: 'Końcówki wydechu (chrom / czerń)',
    shortLabel: 'Końcówki',
    soundProfile: 'Subtelnie głębszy pomruk przy wyższych obrotach.',
    visualTips: 'Podwójne ozdobne końcówki sportowe',
    price: 1600,
    laborCostPln: 300,
    installMinutes: 60,
    hpBonus: 0,
    availableFor: (m) => detectFuelType(m) !== 'Elektryczny',
  },
  {
    id: 'sport_muffler',
    label: 'Sportowy tłumik końcowy',
    shortLabel: 'Sportowy tłumik',
    soundProfile: 'Wyraźniejszy basowy ton i lepsza odpowiedź na gaz.',
    visualTips: 'Powiększone końcówki ze stali nierdzewnej',
    price: 3800,
    laborCostPln: 650,
    installMinutes: 120,
    hpBonus: 5,
    availableFor: (m) => detectFuelType(m) !== 'Elektryczny',
  },
  {
    id: 'sport',
    label: 'Sportowy układ wydechowy (Cat-Back)',
    shortLabel: 'Sportowy układ',
    soundProfile: 'Agresywniejsze brzmienie, lekkie strzały przy odpuszczeniu gazu.',
    visualTips: 'Poczwórne lub duże owalne końcówki Sport',
    price: 7900,
    laborCostPln: 1200,
    installMinutes: 240,
    hpBonus: 12,
    availableFor: (m) => detectFuelType(m) !== 'Elektryczny' && !m.isDeliveryVan,
  },
  {
    id: 'performance',
    label: 'Układ Performance z klapami',
    shortLabel: 'Performance',
    soundProfile: 'Aktywne klapy wydechowe: tryb cichy w mieście i torowy ryk w Sport.',
    visualTips: 'Duże sportowe końcówki Performance z dyfuzorem',
    price: 14500,
    laborCostPln: 1850,
    installMinutes: 300,
    hpBonus: 20,
    availableFor: (m) =>
      detectFuelType(m) !== 'Elektryczny' &&
      !m.isDeliveryVan &&
      (m.series === 'sport' || m.series === 'performance' || m.series === 'luxury' || m.baseHp >= 200),
  },
  {
    id: 'titanium_quad',
    label: 'Tytanowy układ Performance Quad',
    shortLabel: 'Tytanowy Quad',
    soundProfile: 'Najgłośniejszy, rasowy dźwięk o metalicznej charakterystyce (redukcja masy).',
    visualTips: 'Niebiesko-tytanowe 4 końcówki wydechu',
    price: 22900,
    laborCostPln: 2200,
    installMinutes: 360,
    hpBonus: 26,
    availableFor: (m) =>
      detectFuelType(m) !== 'Elektryczny' &&
      !m.isDeliveryVan &&
      (m.series === 'performance' || m.bodyType === 'supercar' || m.baseHp >= 280),
  },
];

export type UniversalInsuranceVariantId = 'oc' | 'ac' | 'assistance' | 'nnw' | 'extended';

export interface UniversalInsuranceVariantSpec {
  id: UniversalInsuranceVariantId;
  name: string;
  insurer: string;
  description: string;
  coverageSummary: string;
  annualRatePct: number;
  minAnnualPln: number;
  mandatory?: boolean;
}

export const UNIVERSAL_INSURANCE_OPTIONS: UniversalInsuranceVariantSpec[] = [
  {
    id: 'oc',
    name: 'Ubezpieczenie OC',
    insurer: 'PZU Auto',
    description: 'Obowiązkowa polisa odpowiedzialności cywilnej posiadacza pojazdu.',
    coverageSummary: 'Szkody wyrządzone osobom trzecim (do ustawowego limitu w PL i EU).',
    annualRatePct: 0.011,
    minAnnualPln: 790,
    mandatory: true,
  },
  {
    id: 'ac',
    name: 'Ubezpieczenie AC (Autocasco)',
    insurer: 'Warta Auto',
    description: 'Ochrona własnego pojazdu przed kolizją, wandalizmem, żywiołami i kradzieżą.',
    coverageSummary: 'Naprawy w ASO na oryginalnych częściach · niski udział własny.',
    annualRatePct: 0.032,
    minAnnualPln: 1490,
  },
  {
    id: 'assistance',
    name: 'Assistance 24/7 PL & EU',
    insurer: 'Allianz Pomoc',
    description: 'Holowanie do 1000 km, auto zastępcze do 7 dni i naprawa na drodze.',
    coverageSummary: 'Całodobowa pomoc w razie awarii, przebitej opony lub rozładowania baterii.',
    annualRatePct: 0.0045,
    minAnnualPln: 360,
  },
  {
    id: 'nnw',
    name: 'Ubezpieczenie NNW',
    insurer: 'Link4 Bezpieczny Kierowca',
    description: 'Następstwa nieszczęśliwych wypadków dla kierowcy i wszystkich pasażerów.',
    coverageSummary: 'Świadczenie zdrowotne, rehabilitacja oraz wsparcie po wypadku (do 100 000 zł).',
    annualRatePct: 0.0022,
    minAnnualPln: 190,
  },
  {
    id: 'extended',
    name: 'Pakiet rozszerzony VIP (OC+AC+ASS+NNW+Szyby)',
    insurer: 'PZU / Allianz VIP',
    description: 'Pełny pakiet ochrony bez amortyzacji części, ochrona szyb i gwarancja sumy.',
    coverageSummary: 'Kompleksowa ochrona z rabatem pakietowym 18%, szybka likwidacja w 48h.',
    annualRatePct: 0.041,
    minAnnualPln: 2150,
  },
];

export function computeInsurancePrice(
  variantId: UniversalInsuranceVariantId,
  vehicleValuePln: number,
  periodMonths: 1 | 12,
  isSportOrPerf: boolean
): number {
  const spec = UNIVERSAL_INSURANCE_OPTIONS.find((x) => x.id === variantId);
  if (!spec) return 0;
  const sportMult = isSportOrPerf ? 1.25 : 1.0;
  const annual = Math.max(
    spec.minAnnualPln,
    Math.round((vehicleValuePln * spec.annualRatePct * sportMult) / 10) * 10
  );
  if (periodMonths === 12) return annual;
  return Math.max(40, Math.round((annual / 12) * 1.12 / 10) * 10);
}

export function detectFuelType(model: CarModelSpec): FuelType {
  if (model.fuelType) return model.fuelType;
  const txt = `${model.model} ${model.powertrain}`.toLowerCase();
  if (
    txt.includes('elektrycz') ||
    txt.includes('ev') ||
    txt.includes('e-tron') ||
    txt.includes('id.') ||
    txt.includes('eqe') ||
    txt.includes('eqs') ||
    txt.includes('eqa') ||
    txt.includes('taycan') ||
    txt.includes('i4') ||
    txt.includes('i5') ||
    txt.includes('i7') ||
    txt.includes('ix') ||
    txt.includes('megane e-tech') ||
    txt.includes('scenic e-tech') ||
    txt.includes('r5 e-tech') ||
    txt.includes('deliver 7') ||
    txt.includes('deliver 9') ||
    txt.includes('edeliver') ||
    txt.includes('bz4x')
  ) {
    return 'Elektryczny';
  }
  if (txt.includes('plug-in') || txt.includes('phev') || txt.includes('e-hybrid') || txt.includes('tfsi e')) {
    return 'Plug-in Hybrid' as FuelType;
  }
  if (txt.includes('hybryd') || txt.includes('hybrid') || txt.includes('e-tech')) {
    return 'Hybryda';
  }
  if (txt.includes('diesel') || txt.includes('tdi') || txt.includes('dci') || txt.includes('d-4d') || txt.includes('bluehdi') || /\b[0-9]{3}d\b/.test(txt)) {
    return 'Diesel';
  }
  return 'Benzyna';
}

function estimateAccelNum(hp: number, bodyType: CarBodyType, drive: 'FWD' | 'RWD' | 'AWD'): number {
  const massMap: Record<CarBodyType, number> = {
    hatchback: 1320,
    sedan: 1580,
    coupe: 1520,
    suv: 1960,
    boxy_suv: 2350,
    supercar: 1460,
  };
  const m = massMap[bodyType] ?? 1550;
  const tractionFactor = drive === 'AWD' ? 0.86 : drive === 'RWD' ? 0.96 : 1.04;
  const raw = Math.pow(m / Math.max(60, hp), 0.72) * 1.48 * tractionFactor;
  return Math.max(2.3, Math.min(14.5, Math.round(raw * 10) / 10));
}

function estimateTopSpeedNum(hp: number, bodyType: CarBodyType, isEv: boolean): number {
  if (isEv) return Math.min(265, Math.round(145 + hp * 0.16));
  const dragPenalty = bodyType === 'suv' || bodyType === 'boxy_suv' ? 0.9 : 1.0;
  const raw = (128 + Math.sqrt(Math.max(50, hp)) * 8.4) * dragPenalty;
  return Math.min(355, Math.max(155, Math.round(raw / 5) * 5));
}

export function getCompatibleEnginesForModel(model: CarModelSpec): UniversalEngineOption[] {
  const baseFuel = detectFuelType(model);
  const baseCc = model.displacementCc ?? (baseFuel === 'Elektryczny' ? 0 : 1998);
  const baseTorque =
    model.torqueNm ??
    (baseFuel === 'Elektryczny'
      ? Math.round(model.baseHp * 1.85)
      : baseFuel === 'Diesel'
        ? Math.round(model.baseHp * 2.15)
        : Math.round(model.baseHp * 1.38));
  const baseZero100 = estimateAccelNum(model.baseHp, model.bodyType, model.drive);
  const baseVmax = model.topSpeedKmh ?? estimateTopSpeedNum(model.baseHp, model.bodyType, baseFuel === 'Elektryczny');

  const stock: UniversalEngineOption = {
    id: 'factory',
    label: model.powertrain,
    fuelType: baseFuel,
    displacementLabel:
      baseFuel === 'Elektryczny'
        ? 'Napęd EV'
        : baseCc > 0
          ? `${(baseCc / 1000).toFixed(1)} L (${baseCc} cm³)`
          : '2.0 L',
    displacementCc: baseCc,
    hp: model.baseHp,
    torqueNm: baseTorque,
    zeroToHundredSec: baseZero100,
    topSpeedKmh: baseVmax,
    gearbox: model.gearbox ?? (baseFuel === 'Elektryczny' ? '1-biegowy automat' : 'Automatyczna'),
    priceDelta: 0,
    laborCostPln: 0,
    installMinutes: 0,
    isStock: true,
  };

  const options: UniversalEngineOption[] = [stock];
  const isExotic =
    model.brand === 'Ferrari' ||
    model.brand === 'Lamborghini' ||
    model.brand === 'Rolls-Royce' ||
    model.bodyType === 'supercar';
  const isDedicatedEv = baseFuel === 'Elektryczny';
  const isVan = Boolean(model.isDeliveryVan);

  // Dedicated EV models: only EV powertrain tiers
  if (isDedicatedEv) {
    const plusHp = Math.round(model.baseHp * 1.28);
    const perfHp = Math.round(model.baseHp * 1.56);
    options.push({
      id: 'ev_long_range',
      label: 'Long Range Dual Motor (większa bateria)',
      fuelType: 'Elektryczny',
      displacementLabel: 'Napęd EV (2 silniki)',
      displacementCc: 0,
      hp: plusHp,
      torqueNm: Math.round(baseTorque * 1.32),
      zeroToHundredSec: estimateAccelNum(plusHp, model.bodyType, 'AWD'),
      topSpeedKmh: estimateTopSpeedNum(plusHp, model.bodyType, true),
      gearbox: '1-biegowy automat EV',
      priceDelta: Math.round((model.basePrice * 0.12) / 500) * 500,
      laborCostPln: 4800,
      installMinutes: 480,
    });
    if (!isVan) {
      options.push({
        id: 'ev_performance',
        label: 'Performance Tri-Motor / High Output',
        fuelType: 'Elektryczny',
        displacementLabel: 'Napęd EV Performance',
        displacementCc: 0,
        hp: perfHp,
        torqueNm: Math.round(baseTorque * 1.62),
        zeroToHundredSec: estimateAccelNum(perfHp, model.bodyType, 'AWD'),
        topSpeedKmh: estimateTopSpeedNum(perfHp, model.bodyType, true),
        gearbox: '1-biegowy automat EV',
        priceDelta: Math.round((model.basePrice * 0.24) / 500) * 500,
        laborCostPln: 7200,
        installMinutes: 600,
      });
    }
    return options;
  }

  // Exotics / Supercars: realistic high-output petrol / hybrid options only (no diesel!)
  if (isExotic) {
    const upHp = Math.round(model.baseHp * 1.12);
    options.push({
      id: 'exotic_track_spec',
      label: `${stock.label} · Spec Track / High-Output`,
      fuelType: baseFuel,
      displacementLabel: stock.displacementLabel,
      displacementCc: baseCc,
      hp: upHp,
      torqueNm: Math.round(baseTorque * 1.1),
      zeroToHundredSec: Math.max(2.1, Math.round((baseZero100 - 0.3) * 10) / 10),
      topSpeedKmh: Math.min(365, baseVmax + 15),
      gearbox: stock.gearbox,
      priceDelta: Math.round((model.basePrice * 0.11) / 1000) * 1000,
      laborCostPln: 9500,
      installMinutes: 720,
    });
    return options;
  }

  // Commercial Vans: Diesel + optional stronger Diesel + EV fleet (if applicable)
  if (isVan) {
    const strongHp = Math.min(240, Math.round(model.baseHp * 1.25));
    if (baseFuel !== 'Diesel') {
      options.push({
        id: 'van_diesel_20',
        label: '2.0 Diesel EcoBlue / dCi / TDI',
        fuelType: 'Diesel',
        displacementLabel: '2.0 L (1996 cm³)',
        displacementCc: 1996,
        hp: Math.max(130, Math.round(model.baseHp * 1.05)),
        torqueNm: 380,
        zeroToHundredSec: 11.4,
        topSpeedKmh: 165,
        gearbox: '6-biegowa manualna',
        priceDelta: 9500,
        laborCostPln: 3600,
        installMinutes: 540,
      });
    }
    options.push({
      id: 'van_diesel_hd',
      label: '2.0–2.3 Diesel Heavy Duty',
      fuelType: 'Diesel',
      displacementLabel: '2.2 L (2184 cm³)',
      displacementCc: 2184,
      hp: strongHp,
      torqueNm: Math.round(baseTorque * 1.22),
      zeroToHundredSec: Math.max(8.8, Math.round((baseZero100 - 1.2) * 10) / 10),
      topSpeedKmh: Math.min(185, baseVmax + 12),
      gearbox: '8-biegowa automatyczna',
      priceDelta: 14900,
      laborCostPln: 4200,
      installMinutes: 600,
    });
    return options;
  }

  // Standard passenger cars (Audi, BMW, MB, VW, Renault, Toyota, Porsche, Maserati, Kia)
  const canHaveDiesel =
    model.brand !== 'Porsche' &&
    model.brand !== 'Toyota' &&
    model.series !== 'performance' &&
    model.bodyType !== 'supercar';
  const canHaveHybrid =
    model.brand === 'Toyota' ||
    model.brand === 'Renault' ||
    model.brand === 'BMW' ||
    model.brand === 'Mercedes-Benz' ||
    model.brand === 'Audi' ||
    model.brand === 'Volkswagen' ||
    model.brand === 'Porsche' ||
    model.brand === 'Kia';
  const canHavePhev =
    model.brand === 'Audi' ||
    model.brand === 'BMW' ||
    model.brand === 'Mercedes-Benz' ||
    model.brand === 'Volkswagen' ||
    model.brand === 'Porsche' ||
    model.brand === 'Toyota' ||
    model.brand === 'Renault';

  // Stronger petrol option
  if (baseFuel === 'Benzyna' || baseFuel === 'Diesel' || baseFuel === 'Hybryda') {
    const sportHp = Math.round(model.baseHp * 1.26);
    const sportCc = baseCc >= 2900 ? baseCc : Math.max(1984, baseCc);
    options.push({
      id: 'petrol_plus',
      label:
        sportCc >= 2900
          ? `${(sportCc / 1000).toFixed(1)} Benzyna Turbo High-Output`
          : '2.0 Turbo Benzyna',
      fuelType: 'Benzyna',
      displacementLabel: `${(sportCc / 1000).toFixed(1)} L (${sportCc} cm³)`,
      displacementCc: sportCc,
      hp: sportHp,
      torqueNm: Math.round(Math.max(baseTorque, sportHp * 1.38) * 1.12),
      zeroToHundredSec: estimateAccelNum(sportHp, model.bodyType, model.drive),
      topSpeedKmh: estimateTopSpeedNum(sportHp, model.bodyType, false),
      gearbox: 'Automatyczna DCT / 8AT',
      priceDelta: Math.round((Math.max(11500, model.basePrice * 0.085)) / 500) * 500,
      laborCostPln: 3800,
      installMinutes: 480,
    });
  }

  // Compatible Diesel option
  if (canHaveDiesel && baseFuel !== 'Diesel') {
    const dHp = Math.min(310, Math.max(150, Math.round(model.baseHp * 0.96)));
    const dCc = model.bodyType === 'suv' || model.series === 'luxury' ? 2967 : 1968;
    options.push({
      id: 'diesel_compat',
      label: dCc >= 2900 ? '3.0 Diesel V6 / R6' : '2.0 Diesel Turbo',
      fuelType: 'Diesel',
      displacementLabel: `${(dCc / 1000).toFixed(1)} L (${dCc} cm³)`,
      displacementCc: dCc,
      hp: dHp,
      torqueNm: dCc >= 2900 ? 600 : 380,
      zeroToHundredSec: estimateAccelNum(dHp, model.bodyType, model.drive),
      topSpeedKmh: estimateTopSpeedNum(dHp, model.bodyType, false),
      gearbox: 'Automatyczna 7–8 biegów',
      priceDelta: Math.round((Math.max(8900, model.basePrice * 0.06)) / 500) * 500,
      laborCostPln: 3600,
      installMinutes: 540,
    });
  }

  // Compatible Hybrid option
  if (canHaveHybrid && baseFuel !== 'Hybryda' && model.series !== 'performance') {
    const hHp = Math.max(140, Math.round(model.baseHp * 1.1));
    options.push({
      id: 'hybrid_compat',
      label: 'Hybryda HEV (benzyna + elektryk)',
      fuelType: 'Hybryda',
      displacementLabel: baseCc >= 2400 ? '2.5 L Hybrid' : '1.8–2.0 L Hybrid',
      displacementCc: baseCc >= 2400 ? 2487 : 1987,
      hp: hHp,
      torqueNm: Math.round(baseTorque * 1.14),
      zeroToHundredSec: estimateAccelNum(hHp, model.bodyType, model.drive),
      topSpeedKmh: Math.min(230, estimateTopSpeedNum(hHp, model.bodyType, false)),
      gearbox: 'Automatyczna e-CVT / Hybrydowa',
      priceDelta: Math.round((Math.max(13500, model.basePrice * 0.09)) / 500) * 500,
      laborCostPln: 4600,
      installMinutes: 600,
    });
  }

  // Compatible Plug-in Hybrid option
  if (canHavePhev && baseFuel !== ('Plug-in Hybrid' as FuelType)) {
    const pHp = Math.round(model.baseHp * 1.35);
    options.push({
      id: 'phev_compat',
      label: 'Plug-in Hybrid (PHEV, zasięg EV 75 km)',
      fuelType: 'Hybryda',
      displacementLabel: `${(Math.max(1984, baseCc) / 1000).toFixed(1)} L + EV`,
      displacementCc: Math.max(1984, baseCc),
      hp: pHp,
      torqueNm: Math.round(baseTorque * 1.32),
      zeroToHundredSec: Math.max(3.6, Math.round((baseZero100 - 0.9) * 10) / 10),
      topSpeedKmh: Math.min(260, baseVmax + 15),
      gearbox: 'Automatyczna 8AT PHEV',
      priceDelta: Math.round((Math.max(24500, model.basePrice * 0.16)) / 500) * 500,
      laborCostPln: 6200,
      installMinutes: 720,
    });
  }

  return options;
}

export function getCompatibleDrivesForModel(model: CarModelSpec): UniversalDriveOption[] {
  const stockDrive = model.drive;
  const list: UniversalDriveOption[] = [];

  const allow4x4 =
    model.bodyType === 'suv' ||
    model.bodyType === 'boxy_suv' ||
    Boolean(model.isDeliveryVan) ||
    model.model.toLowerCase().includes('land cruiser') ||
    model.model.toLowerCase().includes('hilux') ||
    model.model.toLowerCase().includes('g ');

  const isRearBiasedBrand =
    model.brand === 'BMW' ||
    model.brand === 'Mercedes-Benz' ||
    model.brand === 'Porsche' ||
    model.brand === 'Ferrari' ||
    model.brand === 'Lamborghini' ||
    model.brand === 'Maserati' ||
    model.brand === 'Rolls-Royce';

  const makeEntry = (
    id: 'FWD' | 'RWD' | 'AWD' | '4x4',
    label: string,
    description: string,
    priceDelta: number,
    laborCostPln: number,
    installMinutes: number,
    physicsDrive: 'FWD' | 'RWD' | 'AWD',
    retrofitAllowed: boolean,
    retrofitNote?: string
  ): UniversalDriveOption => ({
    id,
    label,
    description,
    priceDelta: id === stockDrive ? 0 : priceDelta,
    laborCostPln: id === stockDrive ? 0 : laborCostPln,
    installMinutes: id === stockDrive ? 0 : installMinutes,
    physicsDrive,
    isStock: id === stockDrive,
    retrofitAllowed: id === stockDrive ? true : retrofitAllowed,
    retrofitNote,
  });

  if (stockDrive === 'FWD' || (!isRearBiasedBrand && model.bodyType !== 'supercar')) {
    list.push(
      makeEntry(
        'FWD',
        'FWD (Napęd na przód)',
        'Niższe zużycie paliwa i lżejsza konstrukcja na co dzień.',
        0,
        2400,
        360,
        'FWD',
        stockDrive === 'FWD',
        'Konwersja z AWD/RWD na FWD nie jest opłacalna konstrukcyjnie.'
      )
    );
  }

  if (stockDrive === 'RWD' || isRearBiasedBrand) {
    list.push(
      makeEntry(
        'RWD',
        'RWD (Napęd na tył)',
        'Klasyczne prowadzenie, zbalansowane rozłożenie masy i sportowy charakter.',
        0,
        3600,
        420,
        'RWD',
        true,
        'Możliwa konwersja warsztatowa (odłączenie napędu przedniej osi / modyfikacja dyferencjału).'
      )
    );
  }

  list.push(
    makeEntry(
      'AWD',
      'AWD (Stały / dołączany 4x4)',
      'Maksymalna trakcja na mokrej nawierzchni, śniegu i przy dynamicznym starcie.',
      stockDrive === 'AWD' ? 0 : Math.round(Math.max(12500, model.basePrice * 0.055) / 500) * 500,
      4900,
      660,
      'AWD',
      !model.isDeliveryVan && model.bodyType !== 'supercar',
      model.bodyType === 'supercar'
        ? 'Wymaga fabrycznej płyty podłogowej AWD.'
        : 'Wymaga doposażenia w tylny most, wał i skrzynię rozdzielczą.'
    )
  );

  if (allow4x4) {
    list.push(
      makeEntry(
        '4x4',
        '4x4 (Napęd terenowy z reduktorem)',
        'Blokada mechanizmu różnicowego i wysoka dzielność w terenie oraz zimą.',
        19500,
        6200,
        780,
        'AWD',
        true,
        'Dostępny zestaw terenowy 4x4 z reduktorem dla tego modelu.'
      )
    );
  }

  return list;
}

export function getCompatibleExhaustOptionsForModel(
  model: CarModelSpec
): UniversalExhaustOption[] {
  return UNIVERSAL_EXHAUST_OPTIONS.filter((opt) => opt.availableFor(model));
}

export function resolveSystemStatus(
  model: CarModelSpec | undefined,
  ownedCar: OwnedCar | undefined,
  systemId: EquipmentSystemId
): SystemAvailabilityStatus {
  const brand = ownedCar?.config.brand ?? model?.brand ?? '';
  const bodyType = ownedCar?.config.bodyType ?? model?.bodyType ?? 'sedan';
  const series = model?.series ?? (ownedCar?.config.trimLevel === 3 ? 'performance' : ownedCar?.config.trimLevel === 2 ? 'sport' : 'standard');
  const isVan = Boolean(ownedCar?.isDeliveryVan ?? model?.isDeliveryVan);
  const isSupercar = bodyType === 'supercar';
  const price = ownedCar?.purchasePrice ?? model?.basePrice ?? 120000;
  const isLuxuryOrHigh =
    series === 'luxury' ||
    series === 'performance' ||
    price >= 260000 ||
    brand === 'Rolls-Royce' ||
    brand === 'Porsche' ||
    brand === 'Ferrari' ||
    brand === 'Lamborghini' ||
    brand === 'Maserati';

  // Explicitly installed / saved on owned car
  if (ownedCar?.factorySystemIds?.includes(systemId)) return 'factory';
  if (ownedCar?.installedSystemIds?.includes(systemId)) return 'factory';

  // Check technical unavailability first
  if (isVan && (systemId === 'panoramic_roof' || systemId === 'ventilated_seats' || systemId === 'electric_tailgate')) {
    return 'unavailable';
  }
  if (isSupercar && systemId === 'electric_tailgate') {
    return 'unavailable';
  }
  if (isSupercar && systemId === 'panoramic_roof' && !ownedCar?.config.modelName?.toLowerCase().includes('purosangue') && !ownedCar?.config.modelName?.toLowerCase().includes('urus')) {
    return 'unavailable';
  }
  if (brand === 'Renault' && price < 90000 && (systemId === 'ventilated_seats' || systemId === 'camera_360')) {
    return 'unavailable';
  }
  if (brand === 'Toyota' && price < 95000 && systemId === 'matrix_led') {
    return 'unavailable';
  }

  // Factory-included defaults based on realistic trim / GSR2 / segment
  if (systemId === 'aeb' || systemId === 'lane_assist') return 'factory';
  if ((systemId === 'rear_camera' || systemId === 'parking_sensors') && price >= 110000) return 'factory';
  if ((systemId === 'navigation' || systemId === 'digital_cluster' || systemId === 'keyless') && price >= 165000) return 'factory';
  if ((systemId === 'heated_seats' || systemId === 'acc' || systemId === 'blind_spot' || systemId === 'adaptive_lights') && isLuxuryOrHigh) return 'factory';
  if ((systemId === 'electric_seats' || systemId === 'premium_audio' || systemId === 'matrix_led' || systemId === 'camera_360') && (price >= 380000 || brand === 'Rolls-Royce')) return 'factory';

  // Check safety packages already bought on owned car
  const safetyPkgs = ownedCar?.config.safetyPackageIds ?? [];
  if (safetyPkgs.includes('safety_city') && (systemId === 'blind_spot' || systemId === 'camera_360' || systemId === 'parking_sensors')) return 'factory';
  if (safetyPkgs.includes('safety_highway') && systemId === 'acc') return 'factory';
  if (safetyPkgs.includes('safety_night') && systemId === 'matrix_led') return 'factory';

  // Check if pending installation
  if (ownedCar?.pendingRetrofits?.some((r) => r.patch.installedSystemIdsAdd?.includes(systemId))) {
    return 'factory';
  }

  // Disallow purchasing extra safety / ADAS systems on used vehicles
  const isUsedOwnedCar =
    Boolean(ownedCar) &&
    (ownedCar!.source === 'olx' || (ownedCar!.config?.modelId || '').startsWith('used_'));
  if (isUsedOwnedCar) {
    const spec = OPTIONAL_EQUIPMENT_SYSTEMS.find((s) => s.id === systemId);
    if (spec?.category === 'Bezpieczeństwo i ADAS') {
      return 'unavailable';
    }
  }

  return 'available';
}

export function formatInstallTimePL(minutes: number): string {
  if (minutes <= 0) return 'Od ręki';
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h} godz. ${m} min` : `${h} godz.`;
}

export function isInsuranceAddonActive(
  car: OwnedCar,
  variantId: UniversalInsuranceVariantId,
  currentDate: string
): { active: boolean; paidUntilDate?: string; insurer?: string } {
  if (variantId === 'ac') {
    const active = Boolean(car.acPolicyActive && (!car.acPaidUntilDate || car.acPaidUntilDate >= currentDate));
    return {
      active,
      paidUntilDate: car.acPaidUntilDate,
      insurer: 'Warta Auto',
    };
  }
  const addon = car.insuranceAddons?.[variantId];
  if (addon?.active && (!addon.paidUntilDate || addon.paidUntilDate >= currentDate)) {
    return { active: true, paidUntilDate: addon.paidUntilDate, insurer: addon.insurer };
  }
  if (variantId === 'oc' && car.ocPolicyActive && (!car.ocPaidUntilDate || car.ocPaidUntilDate >= currentDate)) {
    return { active: true, paidUntilDate: car.ocPaidUntilDate, insurer: 'PZU Auto' };
  }
  return { active: false };
}

export function purchaseInsuranceAddonForCar(
  state: SaveGame,
  carId: string,
  variantId: UniversalInsuranceVariantId,
  periodMonths: 1 | 12,
  payMethod: 'bank' | 'cash',
  forceExtend = false
): { nextState: SaveGame; error?: string; message?: string } {
  const car = (state.ownedCars || []).find((c) => c.id === carId);
  if (!car) return { nextState: state, error: 'Nie znaleziono pojazdu w garażu.' };
  const status = isInsuranceAddonActive(car, variantId, state.currentDate);
  if (status.active && !forceExtend) {
    return {
      nextState: state,
      error: `Ta polisa jest już aktywna do ${status.paidUntilDate || '—'}. Wybierz „Przedłuż polisę”, jeśli chcesz doliczyć kolejny okres.`,
    };
  }
  const spec = UNIVERSAL_INSURANCE_OPTIONS.find((x) => x.id === variantId);
  if (!spec) return { nextState: state, error: 'Nieznany wariant ubezpieczenia.' };
  const isSport = car.config.package === 'sport' || car.config.package === 'performance' || car.config.trimLevel >= 2;
  const price = computeInsurancePrice(variantId, car.currentValue || car.purchasePrice, periodMonths, isSport);

  const curBank = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
  const curCash = typeof state.cashBalance === 'number' ? state.cashBalance : 0;
  if (payMethod === 'bank' && curBank < price) {
    return { nextState: state, error: `Brak środków w banku na polisę ${spec.name} (${formatPLN(price)}).` };
  }
  if (payMethod === 'cash' && curCash < price) {
    return { nextState: state, error: `Brak gotówki w portfelu na polisę ${spec.name} (${formatPLN(price)}).` };
  }

  const baseDate =
    status.active && status.paidUntilDate && status.paidUntilDate > state.currentDate
      ? status.paidUntilDate
      : state.currentDate;
  const newUntil = addMonthsISO(baseDate, periodMonths);

  const nextBank = payMethod === 'bank' ? Math.round((curBank - price) * 100) / 100 : curBank;
  const nextCash = payMethod === 'cash' ? Math.round((curCash - price) * 100) / 100 : curCash;
  const nextBal = Math.round((nextBank + nextCash) * 100) / 100;

  const updatedCars = (state.ownedCars || []).map((c) => {
    if (c.id !== carId) return c;
    if (variantId === 'ac') {
      return {
        ...c,
        acPolicyActive: true,
        acPaidUntilDate: newUntil,
        acTier: 'comfort_plus' as const,
      };
    }
    const prevAddons = c.insuranceAddons ?? {};
    const nextAddons = {
      ...prevAddons,
      [variantId]: {
        active: true,
        insurer: spec.insurer,
        paidUntilDate: newUntil,
        annualPrice: computeInsurancePrice(variantId, c.currentValue || c.purchasePrice, 12, isSport),
        periodMonths,
      },
    };
    return {
      ...c,
      ocPolicyActive: variantId === 'oc' || variantId === 'extended' ? true : c.ocPolicyActive,
      ocPaidUntilDate: variantId === 'oc' || variantId === 'extended' ? newUntil : c.ocPaidUntilDate,
      acPolicyActive: variantId === 'extended' ? true : c.acPolicyActive,
      acPaidUntilDate: variantId === 'extended' ? newUntil : c.acPaidUntilDate,
      insuranceAddons: nextAddons,
    };
  });

  const nextTx = {
    id: `tx_ins_${Date.now().toString(36)}`,
    date: state.currentDate,
    title: `${spec.name} (${periodMonths} mies.): ${car.config.brand} ${car.config.modelName}`,
    counterparty: spec.insurer,
    category: 'car' as const,
    amount: -price,
    balanceAfter: nextBal,
  };

  return {
    nextState: {
      ...state,
      bankBalance: nextBank,
      cashBalance: nextCash,
      balance: nextBal,
      ownedCars: updatedCars,
      transactions: payMethod === 'bank' ? [nextTx, ...(state.transactions || [])] : state.transactions,
    },
    message: `Aktywowano ${spec.name} (${spec.insurer}) dla ${car.config.brand} ${car.config.modelName} do ${newUntil} (-${formatPLN(price)}).`,
  };
}

export interface UniversalFinancingSummary {
  mode: 'cash' | 'credit' | 'leasing';
  eligible: boolean;
  blockReason?: string;
  downPaymentPln: number;
  financedPln: number;
  termMonths: number;
  aprPct: number;
  rrsoPct: number;
  monthlyInstallmentPln: number;
  buyoutPln: number;
  totalCostPln: number;
}

export function evaluateUniversalFinancing(
  save: SaveGame,
  totalPrice: number,
  mode: 'cash' | 'credit' | 'leasing',
  termMonths: number,
  downPaymentPct: number,
  existingCar?: OwnedCar
): UniversalFinancingSummary {
  const age = getExactAge(save.birthDate, save.currentDate).years;
  const curBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const curCash = typeof save.cashBalance === 'number' ? save.cashBalance : 0;

  if (existingCar && existingCar.financingType && existingCar.financingType !== 'cash' && mode !== 'cash') {
    return {
      mode,
      eligible: false,
      blockReason: `Ten pojazd jest już objęty umową (${existingCar.financingType === 'leasing' ? 'Leasing' : 'Kredyt'}). Nie można otworzyć drugiego finansowania dla tego samego auta.`,
      downPaymentPln: 0,
      financedPln: 0,
      termMonths,
      aprPct: 0,
      rrsoPct: 0,
      monthlyInstallmentPln: existingCar.leasingMonthly ?? 0,
      buyoutPln: existingCar.leasingBuyoutPrice ?? 0,
      totalCostPln: totalPrice,
    };
  }

  if (mode === 'cash') {
    const ok = age >= 18 && (curBank >= totalPrice || curCash >= totalPrice);
    return {
      mode: 'cash',
      eligible: ok,
      blockReason:
        age < 18
          ? 'Zakup pojazdu wymaga ukończenia 18 lat.'
          : curBank < totalPrice && curCash < totalPrice
            ? `Brak wystarczających środków (${formatPLN(totalPrice)}).`
            : undefined,
      downPaymentPln: totalPrice,
      financedPln: 0,
      termMonths: 0,
      aprPct: 0,
      rrsoPct: 0,
      monthlyInstallmentPln: 0,
      buyoutPln: 0,
      totalCostPln: totalPrice,
    };
  }

  if (mode === 'credit') {
    const pct = Math.max(10, Math.min(60, downPaymentPct));
    const downPayment = Math.round(totalPrice * (pct / 100));
    const financed = Math.max(0, totalPrice - downPayment);
    const apr = 10.9;
    const rrso = 11.47;
    const monthly = calculateMonthlyInstallment(financed, apr, termMonths);
    const totalCost = Math.round(downPayment + monthly * termMonths);
    const minBik = age < 23 ? 590 : 540;
    let blockReason: string | undefined;
    if (age < 18) blockReason = 'Kredyt samochodowy wymaga ukończenia 18 lat.';
    else if ((save.creditScore ?? 0) < minBik)
      blockReason = `Wymagany scoring BIK min. ${minBik} pkt (masz ${save.creditScore ?? 0}).`;
    else if (curBank < downPayment && curCash < downPayment)
      blockReason = `Brak środków na wkład własny ${pct}% (${formatPLN(downPayment)}).`;
    return {
      mode: 'credit',
      eligible: !blockReason,
      blockReason,
      downPaymentPln: downPayment,
      financedPln: financed,
      termMonths,
      aprPct: apr,
      rrsoPct: rrso,
      monthlyInstallmentPln: monthly,
      buyoutPln: 0,
      totalCostPln: totalCost,
    };
  }

  // Leasing
  const lTerm = (termMonths === 24 || termMonths === 36 || termMonths === 48 ? termMonths : 36) as 24 | 36 | 48;
  const quote = calculateLeasingQuote(totalPrice, downPaymentPct, lTerm, 20);
  let blockReason: string | undefined;
  if (age < 18) blockReason = 'Leasing wymaga ukończenia 18 lat.';
  else if (curBank < quote.initialFeePln)
    blockReason = `Za mało środków w banku na opłatę początkową (${formatPLN(quote.initialFeePln)}).`;
  return {
    mode: 'leasing',
    eligible: !blockReason,
    blockReason,
    downPaymentPln: quote.initialFeePln,
    financedPln: totalPrice - quote.initialFeePln,
    termMonths: quote.termMonths,
    aprPct: quote.annualRatePct,
    rrsoPct: Math.round((quote.annualRatePct + 0.65) * 100) / 100,
    monthlyInstallmentPln: quote.monthlyLeasePln,
    buyoutPln: quote.buyoutPln,
    totalCostPln: quote.totalLeaseSumPln,
  };
}

export interface RetrofitSubmissionPayload {
  paintChanged: boolean;
  paintName?: string;
  paintHex?: string;
  paintFinish?: PaintFinishType;
  paintMetalness?: number;
  paintRoughness?: number;
  paintPrice: number;

  wheelChanged: boolean;
  wheelName?: string;
  wheelSizeInch?: number;
  wheelPatternId?: string;
  wheelPatternName?: string;
  wheelFinishId?: string;
  wheelFinishName?: string;
  wheelHex?: string;
  wheelStyle?: CarConfiguration['wheelStyle'];
  wheelPrice: number;

  caliperHex?: string;
  interiorName?: string;
  interiorHex?: string;
  interiorAccentHex?: string;
  interiorPrice: number;
  underDashBackdropId?: string;
  underDashBackdropPrice?: number;

  engineOption?: UniversalEngineOption;
  driveOption?: UniversalDriveOption;
  exhaustOption?: UniversalExhaustOption;
  newSystems: OptionalEquipmentSystemSpec[];

  partsCostPln: number;
  laborCostPln: number;
  totalMinutes: number;
  paymentMethod: 'bank' | 'cash';
}

export function applyUniversalRetrofitToOwnedCar(
  state: SaveGame,
  carId: string,
  payload: RetrofitSubmissionPayload
): { nextState: SaveGame; error?: string; message?: string } {
  const car = (state.ownedCars || []).find((c) => c.id === carId);
  if (!car) return { nextState: state, error: 'Nie znaleziono pojazdu w garażu.' };
  if (car.confiscatedByPolice) {
    return { nextState: state, error: 'Pojazd jest zarekwirowany przez Policję i nie można go modyfikować.' };
  }

  const totalCost = Math.round(payload.partsCostPln + payload.laborCostPln);
  const backdropOpt = payload.underDashBackdropId
    ? getUnderDashBackdropById(payload.underDashBackdropId)
    : null;
  const backdropChanged = Boolean(
    backdropOpt &&
      backdropOpt.id !== (car.config.underDashBackdropId || DEFAULT_UNDER_DASH_BACKDROP_ID)
  );
  if (totalCost <= 0 && !backdropChanged) {
    return { nextState: state, error: 'Nie wybrano żadnych nowych zmian ani doposażenia do zatwierdzenia.' };
  }

  // Prevent duplicate purchase of systems
  const alreadyHas = new Set([
    ...(car.factorySystemIds ?? []),
    ...(car.installedSystemIds ?? []),
  ]);
  const dedupedSystems = payload.newSystems.filter((s) => !alreadyHas.has(s.id));

  const curBank = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
  const curCash = typeof state.cashBalance === 'number' ? state.cashBalance : 0;
  if (payload.paymentMethod === 'bank' && curBank < totalCost) {
    return { nextState: state, error: `Brak środków w banku (wymagane ${formatPLN(totalCost)}, dostępne ${formatPLN(curBank)}).` };
  }
  if (payload.paymentMethod === 'cash' && curCash < totalCost) {
    return { nextState: state, error: `Brak gotówki w portfelu (wymagane ${formatPLN(totalCost)}, dostępne ${formatPLN(curCash)}).` };
  }

  const nextBank = payload.paymentMethod === 'bank' ? Math.round((curBank - totalCost) * 100) / 100 : curBank;
  const nextCash = payload.paymentMethod === 'cash' ? Math.round((curCash - totalCost) * 100) / 100 : curCash;
  const nextBal = Math.round((nextBank + nextCash) * 100) / 100;

  const summaryLabels: string[] = [];
  if (payload.paintChanged) summaryLabels.push(`Lakier ${payload.paintName || payload.paintHex}`);
  if (payload.wheelChanged) summaryLabels.push(`Felgi ${payload.wheelName || ''}`.trim());
  if (payload.interiorPrice > 0) summaryLabels.push(`Tapicerka ${payload.interiorName || ''}`.trim());
  if (backdropChanged && backdropOpt) summaryLabels.push(`Tło pod deską: ${backdropOpt.shortName}`);
  if (payload.engineOption) summaryLabels.push(`Silnik ${payload.engineOption.label}`);
  if (payload.driveOption) summaryLabels.push(`Napęd ${payload.driveOption.id}`);
  if (payload.exhaustOption) summaryLabels.push(`Wydech ${payload.exhaustOption.shortLabel}`);
  if (dedupedSystems.length > 0) {
    summaryLabels.push(`Systemy: ${dedupedSystems.map((s) => s.name).join(', ')}`);
  }

  const immediatePatch: Partial<CarConfiguration> = {};
  if (payload.paintChanged) {
    immediatePatch.paintHex = payload.paintHex;
    immediatePatch.paintName = payload.paintName;
    immediatePatch.paintMetalness = payload.paintMetalness;
    immediatePatch.paintRoughness = payload.paintRoughness;
    immediatePatch.isMattePaint = payload.paintFinish === 'matte';
    immediatePatch.customPaintFinish = payload.paintFinish;
  }
  if (payload.wheelChanged) {
    immediatePatch.wheelName = payload.wheelName;
    immediatePatch.wheelSizeInch = payload.wheelSizeInch;
    immediatePatch.wheelPatternId = payload.wheelPatternId;
    immediatePatch.wheelPatternName = payload.wheelPatternName;
    immediatePatch.wheelFinishId = payload.wheelFinishId;
    immediatePatch.wheelFinishName = payload.wheelFinishName;
    immediatePatch.wheelHex = payload.wheelHex;
    immediatePatch.wheelStyle = payload.wheelStyle;
  }
  if (payload.caliperHex) immediatePatch.caliperHex = payload.caliperHex;
  if (payload.interiorName) immediatePatch.interiorName = payload.interiorName;
  if (payload.interiorHex) immediatePatch.interiorHex = payload.interiorHex;
  if (payload.interiorAccentHex) immediatePatch.interiorAccentHex = payload.interiorAccentHex;
  if (backdropChanged && backdropOpt) {
    immediatePatch.underDashBackdropId = backdropOpt.id;
    immediatePatch.underDashBackdropName = backdropOpt.name;
    immediatePatch.underDashBackdropHex = backdropOpt.hex;
  }
  if (payload.exhaustOption) {
    immediatePatch.exhaustStyle = payload.exhaustOption.id;
    immediatePatch.exhaustLabel = payload.exhaustOption.label;
    if (payload.exhaustOption.hpBonus > 0) {
      const baseHp = car.config.baseStockHp ?? car.config.hp;
      immediatePatch.hp = Math.max(car.config.hp, baseHp + payload.exhaustOption.hpBonus);
    }
  }
  if (payload.engineOption) {
    immediatePatch.engineId = payload.engineOption.id;
    immediatePatch.engineLabel = payload.engineOption.label;
    immediatePatch.hp = payload.engineOption.hp + (payload.exhaustOption?.hpBonus ?? 0);
    immediatePatch.baseStockHp = payload.engineOption.hp;
    immediatePatch.torqueNm = payload.engineOption.torqueNm;
    immediatePatch.displacementCc = payload.engineOption.displacementCc;
    immediatePatch.fuelType = payload.engineOption.fuelType;
    immediatePatch.gearbox = payload.engineOption.gearbox;
    immediatePatch.topSpeedKmh = payload.engineOption.topSpeedKmh;
  }
  if (payload.driveOption) {
    immediatePatch.drive = payload.driveOption.physicsDrive;
    immediatePatch.driveDisplay = payload.driveOption.id;
  }

  const nextUpdatedCars = (state.ownedCars || []).map((c) => {
    if (c.id !== carId) return c;
    const prevInstalled = new Set(c.installedSystemIds ?? []);
    const prevEquip = new Set(c.equipment ?? []);
    for (const s of dedupedSystems) {
      prevInstalled.add(s.id);
      prevEquip.add(s.name);
    }
    const valueBump = Math.round(payload.partsCostPln * 0.65);
    const pendingEntry =
      payload.totalMinutes > 0
        ? {
            id: `ret_${Date.now().toString(36)}`,
            label: summaryLabels.join(' · ').slice(0, 140),
            category: (payload.engineOption
              ? 'engine'
              : payload.driveOption
                ? 'drive'
                : payload.exhaustOption
                  ? 'exhaust'
                  : dedupedSystems.length > 0
                    ? 'system'
                    : payload.paintChanged
                      ? 'paint'
                      : 'wheels') as 'paint' | 'wheels' | 'engine' | 'drive' | 'exhaust' | 'system' | 'interior',
            costPln: payload.partsCostPln,
            laborCostPln: payload.laborCostPln,
            remainingMinutes: payload.totalMinutes,
            totalMinutes: payload.totalMinutes,
            startedDate: state.currentDate,
            patch: {
              ...immediatePatch,
              installedSystemIdsAdd: dedupedSystems.map((s) => s.id),
              fuelType: payload.engineOption?.fuelType,
              gearbox: payload.engineOption?.gearbox,
              displacementCc: payload.engineOption?.displacementCc,
              driveDisplay: payload.driveOption?.id,
              valueDelta: valueBump,
            },
          }
        : null;

    const prevUnlockedBackdrops = new Set<string>([
      DEFAULT_UNDER_DASH_BACKDROP_ID,
      ...(c.unlockedUnderDashBackdropIds ?? []),
    ]);
    if (c.config.underDashBackdropId) prevUnlockedBackdrops.add(c.config.underDashBackdropId);
    if (backdropOpt) prevUnlockedBackdrops.add(backdropOpt.id);

    // Apply visual & system configuration directly to vehicle record AND track installation timer so the player sees changes immediately and tracks workshop completion cleanly
    return {
      ...c,
      config: {
        ...c.config,
        ...immediatePatch,
      },
      unlockedUnderDashBackdropIds: Array.from(prevUnlockedBackdrops),
      fuelType: payload.engineOption?.fuelType ?? c.fuelType,
      gearbox: payload.engineOption?.gearbox ?? c.gearbox,
      displacementCc: payload.engineOption?.displacementCc ?? c.displacementCc,
      driveDisplay: payload.driveOption?.id ?? c.driveDisplay,
      installedSystemIds: Array.from(prevInstalled),
      equipment: Array.from(prevEquip),
      currentValue: Math.round((c.currentValue || c.purchasePrice) + valueBump),
      pendingRetrofits: pendingEntry
        ? [pendingEntry, ...(c.pendingRetrofits ?? [])].slice(0, 8)
        : c.pendingRetrofits,
    };
  });

  const shouldAppendBankTx = payload.paymentMethod === 'bank' && totalCost > 0;
  const tx = {
    id: `tx_cfg_${Date.now().toString(36)}`,
    date: state.currentDate,
    title: `Doposażenie: ${car.config.brand} ${car.config.modelName} (${summaryLabels.slice(0, 2).join(', ')})`,
    counterparty: 'Serwis & Konfigurator',
    category: 'car' as const,
    amount: -totalCost,
    balanceAfter: nextBal,
  };

  return {
    nextState: {
      ...state,
      bankBalance: nextBank,
      cashBalance: nextCash,
      balance: nextBal,
      ownedCars: nextUpdatedCars,
      transactions: shouldAppendBankTx ? [tx, ...(state.transactions || [])] : state.transactions,
    },
    message:
      totalCost > 0
        ? `Zapisano doposażenie dla ${car.config.brand} ${car.config.modelName}: ${summaryLabels.join(' · ')} (-${formatPLN(totalCost)}, czas realizacji: ${formatInstallTimePL(payload.totalMinutes)}).`
        : `Zmieniono wyposażenie dla ${car.config.brand} ${car.config.modelName}: ${summaryLabels.join(' · ')} (bezpłatnie — już posiadane).`,
  };
}

export function isUnderDashBackdropUnlocked(car: OwnedCar, backdropId: string): boolean {
  if (backdropId === DEFAULT_UNDER_DASH_BACKDROP_ID) return true;
  if (car.config.underDashBackdropId === backdropId) return true;
  return Boolean(car.unlockedUnderDashBackdropIds?.includes(backdropId));
}

export function purchaseUnderDashBackdropForCar(
  state: SaveGame,
  carId: string,
  backdropId: string,
  paymentMethod: 'bank' | 'cash' = 'bank'
): { nextState: SaveGame; ok: boolean; message: string } {
  const car = (state.ownedCars || []).find((c) => c.id === carId);
  if (!car) return { nextState: state, ok: false, message: 'Nie znaleziono pojazdu.' };
  if (car.confiscatedByPolice) {
    return { nextState: state, ok: false, message: 'Pojazd jest zarekwirowany przez Policję.' };
  }

  const opt = getUnderDashBackdropById(backdropId);
  const unlocked = isUnderDashBackdropUnlocked(car, opt.id);
  const cost = unlocked ? 0 : opt.price;

  const curBank = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
  const curCash = typeof state.cashBalance === 'number' ? state.cashBalance : 0;

  if (cost > 0) {
    if (paymentMethod === 'bank' && curBank < cost) {
      return {
        nextState: state,
        ok: false,
        message: `Brak środków w banku (wymagane ${formatPLN(cost)}, dostępne ${formatPLN(curBank)}).`,
      };
    }
    if (paymentMethod === 'cash' && curCash < cost) {
      return {
        nextState: state,
        ok: false,
        message: `Brak gotówki (wymagane ${formatPLN(cost)}, dostępne ${formatPLN(curCash)}).`,
      };
    }
  }

  const nextBank = paymentMethod === 'bank' && cost > 0 ? Math.round((curBank - cost) * 100) / 100 : curBank;
  const nextCash = paymentMethod === 'cash' && cost > 0 ? Math.round((curCash - cost) * 100) / 100 : curCash;
  const nextBal = Math.round((nextBank + nextCash) * 100) / 100;

  const nextCars = (state.ownedCars || []).map((c) => {
    if (c.id !== carId) return c;
    const prevSet = new Set<string>([
      DEFAULT_UNDER_DASH_BACKDROP_ID,
      ...(c.unlockedUnderDashBackdropIds ?? []),
    ]);
    if (c.config.underDashBackdropId) prevSet.add(c.config.underDashBackdropId);
    prevSet.add(opt.id);
    return {
      ...c,
      unlockedUnderDashBackdropIds: Array.from(prevSet),
      config: {
        ...c.config,
        underDashBackdropId: opt.id,
        underDashBackdropName: opt.name,
        underDashBackdropHex: opt.hex,
      },
    };
  });

  const tx = {
    id: `tx_udb_${Date.now().toString(36)}`,
    date: state.currentDate,
    title: `Tło pod deską: ${opt.name} (${car.config.brand} ${car.config.modelName})`,
    counterparty: 'Studio Wnętrz Kokpitu',
    category: 'car' as const,
    amount: -cost,
    balanceAfter: nextBal,
  };

  return {
    nextState: {
      ...state,
      bankBalance: nextBank,
      cashBalance: nextCash,
      balance: nextBal,
      ownedCars: nextCars,
      transactions: paymentMethod === 'bank' && cost > 0 ? [tx, ...(state.transactions || [])] : state.transactions,
    },
    ok: true,
    message:
      cost > 0
        ? `Kupiono i aktywowano tło pod deską: ${opt.name} (-${formatPLN(cost)}).`
        : `Aktywowano posiadane tło pod deską: ${opt.name}.`,
  };
}

let audioPreviewCtx: AudioContext | null = null;
export function playExhaustPreviewSound(style: CarExhaustStyle): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioPreviewCtx) audioPreviewCtx = new AudioCtx();
    const ctx = audioPreviewCtx;
    if (ctx.state === 'suspended') void ctx.resume();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const freqStart =
      style === 'titanium_quad' ? 110 : style === 'performance' ? 92 : style === 'sport' ? 84 : style === 'sport_muffler' ? 76 : style === 'tips' ? 68 : 60;
    const freqPeak =
      style === 'titanium_quad' ? 290 : style === 'performance' ? 235 : style === 'sport' ? 205 : style === 'sport_muffler' ? 175 : style === 'tips' ? 148 : 120;
    const cutoff =
      style === 'titanium_quad' ? 1600 : style === 'performance' ? 1250 : style === 'sport' ? 980 : style === 'sport_muffler' ? 760 : 520;
    const peakGain =
      style === 'titanium_quad' ? 0.16 : style === 'performance' ? 0.14 : style === 'sport' ? 0.12 : style === 'sport_muffler' ? 0.1 : 0.06;

    osc.type = style === 'titanium_quad' || style === 'performance' ? 'sawtooth' : 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(freqPeak, now + 0.35);
    osc.frequency.exponentialRampToValueAtTime(freqStart * 1.1, now + 0.85);

    sub.frequency.setValueAtTime(freqStart * 0.5, now);
    sub.frequency.exponentialRampToValueAtTime(freqPeak * 0.5, now + 0.35);
    sub.frequency.exponentialRampToValueAtTime(freqStart * 0.55, now + 0.85);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff * 0.65, now);
    filter.frequency.exponentialRampToValueAtTime(cutoff, now + 0.35);
    filter.frequency.exponentialRampToValueAtTime(cutoff * 0.55, now + 0.85);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(peakGain * 0.75, now + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.92);
    sub.stop(now + 0.92);
  } catch {
    // Ignore audio errors on locked browsers
  }
}

export function tickUniversalRetrofitsInState(
  state: SaveGame,
  deltaMinutes: number
): SaveGame {
  if (deltaMinutes <= 0) return state;
  const cars = state.ownedCars || [];
  const hasAny = cars.some((c) => (c.pendingRetrofits?.length ?? 0) > 0);
  if (!hasAny) return state;
  return {
    ...state,
    ownedCars: cars.map((c) => {
      const list = c.pendingRetrofits;
      if (!list || list.length === 0) return c;
      const nextList = list
        .map((r) => ({ ...r, remainingMinutes: Math.max(0, r.remainingMinutes - deltaMinutes) }))
        .filter((r) => r.remainingMinutes > 0);
      return {
        ...c,
        pendingRetrofits: nextList.length > 0 ? nextList : undefined,
      };
    }),
  };
}
