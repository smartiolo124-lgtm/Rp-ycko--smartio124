import { formatPLN } from './catalog';
import { OwnedCar } from './cars';
import { BankTransaction, SaveGame } from './types';

// ============================================================================
// COMMERCIAL VAN FREIGHT SYSTEM (FURGONY DO 3,5 T · WYMIARY · EV VS DIESEL)
// ============================================================================

export interface VanFreightOrder {
  id: string;
  title: string;
  clientCompany: string;
  routeFrom: string;
  routeTo: string;
  distanceKm: number;
  cargoCategory: string;
  requiredLengthM: number;
  requiredWidthM: number;
  requiredHeightM: number;
  requiredVolumeM3: number;
  weightKg: number;
  basePayoutPln: number;
  isUrbanZeroEmissionZone?: boolean;
  isInternational?: boolean;
  destinationCountry?: string;
  acceptsBusOrPassengerVan?: boolean;
  requiresClosedCargoVan: true;
  description: string;
}

export interface OwnedCarCargoProfile {
  isDeliveryVan: boolean;
  isPassengerVariant: boolean;
  isElectric: boolean;
  fuelLabel: string;
  cargoVariantLabel: string;
  cargoLengthM?: number;
  cargoWidthM?: number;
  cargoHeightM?: number;
  cargoVolumeM3: number;
  cargoSpecsApproximate: boolean;
  payloadKg: number;
  gvwKg: number;
}

export interface VanValidationResult {
  eligible: boolean;
  reasons: string[];
  notes: string[];
  profile: OwnedCarCargoProfile;
}

export interface VanFreightProfitability {
  isElectric: boolean;
  grossPln: number;
  zeroEmissionBonusPln: number;
  energyCostPln: number;
  wearCostPln: number;
  netProfitPln: number;
  energyRatePerKm: number;
}

export const VAN_FREIGHT_ORDERS: VanFreightOrder[] = [
  {
    id: 'van_fr_small_city_ev',
    title: 'Ekspresowe paczki e-commerce & apteki (Strefa SCT)',
    clientCompany: 'MediBox Express Warszawa',
    routeFrom: 'Centrum Logistyczne S8',
    routeTo: 'Śródmieście · Strefa Czystego Transportu',
    distanceKm: 48,
    cargoCategory: 'Paczki miejskie / Lekkie kartony',
    requiredLengthM: 1.6,
    requiredWidthM: 1.1,
    requiredHeightM: 1.0,
    requiredVolumeM3: 1.8,
    weightKg: 420,
    basePayoutPln: 260,
    isUrbanZeroEmissionZone: true,
    requiresClosedCargoVan: true,
    description:
      'Lekki miejski fracht w strefie bezemisyjnej. Mieści się w najmniejszych furgonach (np. Toyota Proace City Standard, Maxus Deliver 3, Kia PV5 Cargo). Elektryczne furgony zyskują +15% premii SCT.',
  },
  {
    id: 'van_fr_long_city_cargo',
    title: 'Długie profile aluminiowe & rolety na wymiar (SCT)',
    clientCompany: 'AluStudio Projekt',
    routeFrom: 'Pruszków',
    routeTo: 'Mokotów / Śródmieście',
    distanceKm: 62,
    cargoCategory: 'Elementy długie do 2,05 m',
    requiredLengthM: 2.05,
    requiredWidthM: 1.2,
    requiredHeightM: 1.15,
    requiredVolumeM3: 2.9,
    weightKg: 640,
    basePayoutPln: 340,
    isUrbanZeroEmissionZone: true,
    requiresClosedCargoVan: true,
    description:
      'Wymaga minimum 2,05 m długości przestrzeni ładunkowej — mieści się w Proace City Long, Kia PV5 Cargo oraz Maxus Deliver 3, ale jest za długi dla wersji Standard (1,82 m).',
  },
  {
    id: 'van_fr_europallets_agd',
    title: '2 Europalety AGD & elektronika RTV',
    clientCompany: 'EuroRTV Dystrybucja',
    routeFrom: 'Grodzisk Mazowiecki',
    routeTo: 'Radom',
    distanceKm: 135,
    cargoCategory: 'Palety EUR + sprzęt AGD',
    requiredLengthM: 2.4,
    requiredWidthM: 1.45,
    requiredHeightM: 1.35,
    requiredVolumeM3: 4.8,
    weightKg: 920,
    basePayoutPln: 560,
    isUrbanZeroEmissionZone: false,
    requiresClosedCargoVan: true,
    description:
      'Zlecenie wymagające min. 2,40 m długości i 4,8 m³ objętości. Idealne dla Toyota Proace Medium/Long, Maxus Deliver 5/7 oraz dużych furgonów (za duże dla klasy miejskiej Proace City / PV5 Cargo).',
  },
  {
    id: 'van_fr_catering_furniture',
    title: 'Zabudowa stoiska targowego i meble biurowe',
    clientCompany: 'ExpoCraft Polska',
    routeFrom: 'Nadarzyn Ptak Expo',
    routeTo: 'Łódź Centrum (SCT)',
    distanceKm: 148,
    cargoCategory: 'Meble & zabudowa eventowa',
    requiredLengthM: 2.65,
    requiredWidthM: 1.5,
    requiredHeightM: 1.45,
    requiredVolumeM3: 6.2,
    weightKg: 980,
    basePayoutPln: 720,
    isUrbanZeroEmissionZone: true,
    requiresClosedCargoVan: true,
    description:
      'Wymaga min. 1,45 m wysokości oraz ok. 6,2 m³ pojemności. Pasuje m.in. do Maxus Deliver 5 (~6,6 m³), MAN TGE, Toyota Proace Max i Maxus Deliver 9; Proace Long (wys. 1,40 m) jest o 5 cm za niski.',
  },
  {
    id: 'van_fr_tall_hvac_racks',
    title: 'Wysokie szafy sterownicze & centrale wentylacyjne',
    clientCompany: 'KlimaTech Industrial',
    routeFrom: 'Piaseczno',
    routeTo: 'Lublin',
    distanceKm: 185,
    cargoCategory: 'Przemysłowe szafy wysokie (H3)',
    requiredLengthM: 3.35,
    requiredWidthM: 1.75,
    requiredHeightM: 1.88,
    requiredVolumeM3: 11.2,
    weightKg: 1180,
    basePayoutPln: 980,
    isUrbanZeroEmissionZone: false,
    requiresClosedCargoVan: true,
    description:
      'Wysoki ładunek stojący wymagający dachu min. H3 / wys. 1,88 m oraz 11,2 m³ (np. MAN TGE L3H3/L4H3, Toyota Proace Max L3H2/L4H3, Maxus Deliver 9 / eDeliver 9 L3H3). Wersje H2 (1,72 m) zostają zablokowane.',
  },
  {
    id: 'van_fr_maxi_l4h3_route',
    title: 'Pełny fracht Maxi L4H3 · Konstrukcje sceniczne',
    clientCompany: 'ProStage Logistics',
    routeFrom: 'Warszawa Białołęka',
    routeTo: 'Gdańsk Port',
    distanceKm: 345,
    cargoCategory: 'Gabaryt Maxi do 3,5 t',
    requiredLengthM: 4.0,
    requiredWidthM: 1.8,
    requiredHeightM: 1.95,
    requiredVolumeM3: 14.1,
    weightKg: 1150,
    basePayoutPln: 1620,
    isUrbanZeroEmissionZone: false,
    requiresClosedCargoVan: true,
    description:
      'Największe zlecenie klasy 3,5 t dla furgonów Maxi L4H3 (min. 4,00 × 1,80 × 1,95 m i 14,1 m³), takich jak MAN TGE L4H3 lub Toyota Proace Max L4H3.',
  },
  {
    id: 'van_fr_intl_cz_bus_parcels',
    title: 'Paczki kurierskie i bagaże za granicę (PL → Czechy)',
    clientCompany: 'EuroBus Parcel Express',
    routeFrom: 'Baza Centralna S8',
    routeTo: 'Ostrawa / Praga (Czechy)',
    distanceKm: 420,
    cargoCategory: 'Paczki międzynarodowe (Bus / Furgon)',
    requiredLengthM: 1.8,
    requiredWidthM: 1.2,
    requiredHeightM: 1.05,
    requiredVolumeM3: 2.8,
    weightKg: 540,
    basePayoutPln: 1480,
    isUrbanZeroEmissionZone: false,
    isInternational: true,
    destinationCountry: 'Czechy',
    acceptsBusOrPassengerVan: true,
    requiresClosedCargoVan: true,
    description:
      'Szybki przewóz paczek kurierskich i przesyłek ekspresowych za granicę do Czech. Akceptuje zarówno furgony dostawcze, jak i busy 9-osobowe ze złożoną tylną kanapą (w tym pojazdy wynajęte).',
  },
  {
    id: 'van_fr_intl_de_ecommerce',
    title: 'Przesyłki e-commerce i paczki za granicę (PL → Niemcy)',
    clientCompany: 'Berlin-Odra Courier GmbH',
    routeFrom: 'Centrum Logistyczne S8',
    routeTo: 'Berlin / Poczdam (Niemcy)',
    distanceKm: 560,
    cargoCategory: 'Paczki ekspresowe międzynarodowe',
    requiredLengthM: 2.1,
    requiredWidthM: 1.3,
    requiredHeightM: 1.15,
    requiredVolumeM3: 3.6,
    weightKg: 740,
    basePayoutPln: 2050,
    isUrbanZeroEmissionZone: true,
    isInternational: true,
    destinationCountry: 'Niemcy',
    acceptsBusOrPassengerVan: true,
    requiresClosedCargoVan: true,
    description:
      'Kurs za zachodnią granicę z paczkami drobnicowymi (Umweltzone Berlin +15% premii EV). Możliwy do realizacji własnym lub wynajętym busem / furgonem.',
  },
  {
    id: 'van_fr_intl_at_van_maxi',
    title: 'Międzynarodowe paczki paletowe za granicę (PL → Austria)',
    clientCompany: 'AlpenPaket Logistik AG',
    routeFrom: 'Metropolia Centralna',
    routeTo: 'Wiedeń (Austria)',
    distanceKm: 680,
    cargoCategory: 'Międzynarodowe paczki paletowe (3,5 t)',
    requiredLengthM: 3.1,
    requiredWidthM: 1.65,
    requiredHeightM: 1.7,
    requiredVolumeM3: 9.5,
    weightKg: 1080,
    basePayoutPln: 2740,
    isUrbanZeroEmissionZone: false,
    isInternational: true,
    destinationCountry: 'Austria',
    acceptsBusOrPassengerVan: false,
    requiresClosedCargoVan: true,
    description:
      'Międzynarodowy przewóz paczek zbiorczych i palet na trasie do Austrii dla większych furgonów dostawczych (np. Fiat Ducato, MB Sprinter, Renault Master — własnych lub wynajętych).',
  },
];

function fmtDim(val: number): string {
  return val.toFixed(2).replace('.', ',');
}

export function getOwnedCarCargoProfile(car: OwnedCar): OwnedCarCargoProfile {
  const modelId = (car.config?.modelId || '').toLowerCase();
  const modelName = (car.config?.modelName || '').toLowerCase();
  const isPassengerVariant = Boolean(
    car.isPassengerVariant ||
      car.config?.isPassengerVariant ||
      modelId.includes('pv5_passenger') ||
      modelId.includes('verso') ||
      modelName.includes('passenger') ||
      modelName.includes('verso')
  );
  const isDeliveryVan =
    !isPassengerVariant && Boolean(car.isDeliveryVan || car.config?.isDeliveryVan);

  const fuelLabel = car.fuelType ?? car.config?.fuelType ?? 'Benzyna';
  const isElectric = fuelLabel === 'Elektryczny';

  const cargoLengthM = car.cargoLengthM ?? car.config?.cargoLengthM;
  const cargoWidthM = car.cargoWidthM ?? car.config?.cargoWidthM;
  const cargoHeightM = car.cargoHeightM ?? car.config?.cargoHeightM;

  let cargoVolumeM3 = car.cargoVolumeM3 ?? car.config?.cargoVolumeM3 ?? 0;
  if (
    cargoVolumeM3 <= 0 &&
    typeof cargoLengthM === 'number' &&
    typeof cargoWidthM === 'number' &&
    typeof cargoHeightM === 'number'
  ) {
    cargoVolumeM3 = Math.round(cargoLengthM * cargoWidthM * cargoHeightM * 100) / 100;
  }

  const cargoSpecsApproximate = Boolean(
    car.cargoSpecsApproximate ?? car.config?.cargoSpecsApproximate
  );
  const payloadKg = car.payloadKg ?? car.config?.payloadKg ?? (isDeliveryVan ? 1000 : 420);
  const gvwKg = car.gvwKg ?? car.config?.gvwKg ?? (isDeliveryVan ? 3500 : 2100);
  const cargoVariantLabel =
    car.cargoVariant ??
    car.config?.cargoVariant ??
    (isPassengerVariant ? 'Wersja osobowa' : isDeliveryVan ? 'Furgon dostawczy' : 'Nadwozie osobowe');

  return {
    isDeliveryVan,
    isPassengerVariant,
    isElectric,
    fuelLabel,
    cargoVariantLabel,
    cargoLengthM,
    cargoWidthM,
    cargoHeightM,
    cargoVolumeM3,
    cargoSpecsApproximate,
    payloadKg,
    gvwKg,
  };
}

export function validateVanForFreight(car: OwnedCar, order: VanFreightOrder): VanValidationResult {
  const profile = getOwnedCarCargoProfile(car);
  const reasons: string[] = [];
  const notes: string[] = [];

  if (car.confiscatedByPolice) {
    reasons.push('Pojazd został zabezpieczony przez policję i nie może realizować zleceń.');
  }
  if (car.isStolenUnregistered) {
    reasons.push('Nielegalny lub niezarejestrowany pojazd — brak możliwości wystawienia zlecenia transportowego.');
  }
  if ((car.techPct ?? 100) < 20) {
    reasons.push('Stan techniczny poniżej 20% — wymagana wizyta u mechanika przed wyjazdem z ładunkiem.');
  }

  const isBusPassenger =
    profile.isPassengerVariant &&
    ((car.seatsCount ?? 0) >= 7 ||
      (car.config?.modelName || '').toLowerCase().includes('verso') ||
      (car.config?.modelName || '').toLowerCase().includes('bus') ||
      (car.config?.modelName || '').toLowerCase().includes('shuttle') ||
      car.config?.bodyType === 'boxy_suv');

  // Rule #7: Strictly block Kia PV5 Passenger & non-van passenger cars for industrial cargo,
  // while allowing 9-seater buses (with folded rear rows) on dedicated cross-border parcel routes.
  if (profile.isPassengerVariant) {
    if (order.acceptsBusOrPassengerVan && isBusPassenger) {
      const busVolume = Math.max(4.4, profile.cargoVolumeM3 || 4.4);
      const busPayload = Math.max(820, profile.payloadKg || 820);
      if (busPayload < order.weightKg) {
        reasons.push(
          `Za mała ładowność busa: paczki ważą ${order.weightKg} kg, a bus zabiera ${busPayload} kg.`
        );
      }
      if (busVolume < order.requiredVolumeM3) {
        reasons.push(
          `Za mało miejsca po złożeniu foteli (${busVolume.toFixed(1).replace('.', ',')} m³ < ${order.requiredVolumeM3.toFixed(1).replace('.', ',')} m³).`
        );
      }
      notes.push(
        `Bus osobowy (${car.config.brand} ${car.config.modelName}) ze złożoną tylną częścią dopuszczony do przewozu paczek za granicę (${car.isRental ? 'pojazd wynajęty' : 'pojazd własny'}).`
      );
      return { eligible: reasons.length === 0, reasons, notes, profile };
    }
    const label = `${car.config.brand} ${car.config.modelName}`;
    reasons.push(
      `${label} to wersja osobowa — nie służy jako furgon dostawczy i nie może przewozić ciężkich ładunków cargo.`
    );
    return { eligible: false, reasons, notes, profile };
  }

  if (!profile.isDeliveryVan) {
    reasons.push(
      `${car.config.brand} ${car.config.modelName} to samochód osobowy — zlecenie wymaga zamkniętego furgonu dostawczego${order.acceptsBusOrPassengerVan ? ' lub busa 9-os.' : ''}.`
    );
    return { eligible: false, reasons, notes, profile };
  }

  if (profile.payloadKg < order.weightKg) {
    reasons.push(
      `Za mała ładowność: ładunek waży ${order.weightKg} kg, a pojazd ma dopuszczalną ładowność ${profile.payloadKg} kg.`
    );
  }

  if (profile.cargoVolumeM3 <= 0) {
    reasons.push('Brak potwierdzonej przestrzeni ładunkowej (m³) dla wybranego pojazdu.');
  } else if (profile.cargoVolumeM3 < order.requiredVolumeM3) {
    reasons.push(
      `Za mała objętość paki: potrzeba ${order.requiredVolumeM3.toFixed(2).replace('.', ',')} m³, a furgon ma ${profile.cargoSpecsApproximate ? 'ok. ' : ''}${profile.cargoVolumeM3.toFixed(2).replace('.', ',')} m³.`
    );
  }

  const hasExactDims =
    typeof profile.cargoLengthM === 'number' &&
    typeof profile.cargoWidthM === 'number' &&
    typeof profile.cargoHeightM === 'number';

  if (hasExactDims) {
    if ((profile.cargoLengthM as number) < order.requiredLengthM) {
      reasons.push(
        `Za krótka paka: ładunek ma ${fmtDim(order.requiredLengthM)} m długości, a furgon ${profile.cargoSpecsApproximate ? 'ok. ' : ''}${fmtDim(profile.cargoLengthM as number)} m.`
      );
    }
    if ((profile.cargoWidthM as number) < order.requiredWidthM) {
      reasons.push(
        `Za wąska paka: ładunek wymaga ${fmtDim(order.requiredWidthM)} m szerokości, a furgon ma ${profile.cargoSpecsApproximate ? 'ok. ' : ''}${fmtDim(profile.cargoWidthM as number)} m.`
      );
    }
    if ((profile.cargoHeightM as number) < order.requiredHeightM) {
      reasons.push(
        `Za niski dach przestrzeni ładunkowej: potrzeba ${fmtDim(order.requiredHeightM)} m, a furgon ma ${profile.cargoSpecsApproximate ? 'ok. ' : ''}${fmtDim(profile.cargoHeightM as number)} m.`
      );
    }
    if (profile.cargoSpecsApproximate) {
      notes.push('Wymiary przestrzeni ładunkowej mają charakter orientacyjny wg katalogu producenta.');
    }
  } else {
    // Handles models without exact L×W×H (e.g. Maxus Deliver 5 ~6,6 m³ or legacy OLX vans)
    const isApproxMidVan =
      (car.config?.modelId || '').includes('deliver_5') ||
      (profile.cargoSpecsApproximate && profile.cargoVolumeM3 > 0 && profile.cargoVolumeM3 <= 7.2);

    if (isApproxMidVan) {
      // Maxus Deliver 5 conservative envelope (~6.6 m³ mid-size van)
      if (order.requiredLengthM > 2.65 || order.requiredWidthM > 1.65 || order.requiredHeightM > 1.5) {
        reasons.push(
          `Wymiary orientacyjne średniego furgonu (${profile.cargoVolumeM3.toFixed(1).replace('.', ',')} m³) nie mieszczą ładunku ${fmtDim(order.requiredLengthM)} × ${fmtDim(order.requiredWidthM)} × ${fmtDim(order.requiredHeightM)} m.`
        );
      } else if (reasons.length === 0) {
        notes.push(
          `Wymiary orientacyjne (~${profile.cargoVolumeM3.toFixed(1).replace('.', ',')} m³, brak dokładnych L × S × W w katalogu) — ładunek mieści się w klasie średniego furgonu.`
        );
      }
    } else if (profile.cargoVolumeM3 > 0) {
      // Used OLX large vans whose exact L×W×H wasn't split into 3 fields: infer conservative max bounds by volume tier
      const maxLen = profile.cargoVolumeM3 >= 15 ? 4.05 : profile.cargoVolumeM3 >= 13 ? 3.7 : profile.cargoVolumeM3 >= 10.5 ? 3.45 : 2.85;
      const maxWid = profile.cargoVolumeM3 >= 10 ? 1.82 : 1.65;
      const maxHgt = profile.cargoVolumeM3 >= 15 ? 2.05 : profile.cargoVolumeM3 >= 12.5 ? 1.93 : 1.75;
      if (order.requiredLengthM > maxLen || order.requiredWidthM > maxWid || order.requiredHeightM > maxHgt) {
        reasons.push(
          `Konfiguracja paki (${profile.cargoVolumeM3.toFixed(1).replace('.', ',')} m³) jest zbyt mała dla wymiarów ${fmtDim(order.requiredLengthM)} × ${fmtDim(order.requiredWidthM)} × ${fmtDim(order.requiredHeightM)} m.`
        );
      }
    }
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    notes,
    profile,
  };
}

export function calculateVanFreightProfitability(
  car: OwnedCar,
  order: VanFreightOrder
): VanFreightProfitability {
  const profile = getOwnedCarCargoProfile(car);
  const isElectric = profile.isElectric;

  // Rule #8: Capacity tier multiplier rewards bigger vans taking appropriately large/full loads + EV urban bonus
  const volumeBonusPln =
    profile.cargoVolumeM3 >= 12
      ? Math.round(order.basePayoutPln * 0.08)
      : profile.cargoVolumeM3 >= 6
        ? Math.round(order.basePayoutPln * 0.04)
        : 0;

  const zeroEmissionBonusPln =
    isElectric && order.isUrbanZeroEmissionZone ? Math.round(order.basePayoutPln * 0.15) : 0;

  const grossPln = order.basePayoutPln + volumeBonusPln + zeroEmissionBonusPln;

  // Rule #8: EV energy cost (~0.32 PLN/km) vs Diesel (~0.74 PLN/km scaled slightly by van weight/size)
  const sizeFactor = profile.cargoVolumeM3 >= 11 ? 1.15 : profile.cargoVolumeM3 >= 5 ? 1.0 : 0.85;
  const energyRatePerKm = isElectric ? 0.32 * sizeFactor : 0.74 * sizeFactor;
  const energyCostPln = Math.max(8, Math.round(order.distanceKm * energyRatePerKm));

  const wearCostPln = Math.max(6, Math.round(order.distanceKm * (isElectric ? 0.12 : 0.18)));
  const netProfitPln = Math.round(grossPln - energyCostPln);

  return {
    isElectric,
    grossPln,
    zeroEmissionBonusPln,
    energyCostPln,
    wearCostPln,
    netProfitPln,
    energyRatePerKm: Math.round(energyRatePerKm * 100) / 100,
  };
}

export function executeVanFreightOrder(
  save: SaveGame,
  carId: string,
  order: VanFreightOrder
): {
  nextState: SaveGame;
  error?: string;
  message?: string;
  netProfitPln?: number;
} {
  const targetCar = (save.ownedCars || []).find((c) => c.id === carId);
  if (!targetCar) {
    return { nextState: save, error: 'Nie znaleziono wybranego pojazdu w Twoim garażu.' };
  }

  const validation = validateVanForFreight(targetCar, order);
  if (!validation.eligible) {
    return {
      nextState: save,
      error: validation.reasons[0] || 'Wybrany pojazd nie spełnia wymagań tego ładunku.',
    };
  }

  if ((save.energy ?? 80) < 12) {
    return {
      nextState: save,
      error: 'Masz zbyt mało energii na realizację kursu transportowego (min. 12%). Odpocznij najpierw.',
    };
  }

  const profit = calculateVanFreightProfitability(targetCar, order);
  const currentBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const nextBank = Math.round((currentBank + profit.netProfitPln) * 100) / 100;

  const updatedCars = (save.ownedCars || []).map((c) => {
    if (c.id !== targetCar.id) return c;
    const fuelDrop = Math.max(4, Math.round((order.distanceKm / 420) * 100));
    const techDrop = Math.max(1, Math.round(order.distanceKm / 120));
    return {
      ...c,
      mileageKm: Math.round(c.mileageKm + order.distanceKm),
      fuelPct: Math.max(8, Math.round((c.fuelPct ?? 85) - fuelDrop)),
      techPct: Math.max(15, Math.round((c.techPct ?? 95) - techDrop)),
    };
  });

  const tx: BankTransaction = {
    id: `tx-vanfreight-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    date: save.currentDate,
    title: `Fracht 3,5 t (${targetCar.config.brand} ${targetCar.config.modelName}): ${order.title}`,
    counterparty: order.clientCompany,
    category: 'salary',
    amount: profit.netProfitPln,
    balanceAfter: nextBank,
  };

  const evTag = profit.isElectric
    ? `Napęd elektryczny (${profit.zeroEmissionBonusPln > 0 ? `premia SCT +${formatPLN(profit.zeroEmissionBonusPln)}, ` : ''}koszt prądu ${formatPLN(profit.energyCostPln)})`
    : `Diesel (koszt paliwa ${formatPLN(profit.energyCostPln)})`;

  const message = `🚐 Zrealizowano zlecenie "${order.title}" pojazdem ${targetCar.config.brand} ${targetCar.config.modelName} (${order.distanceKm} km)! Zysk netto: +${formatPLN(profit.netProfitPln)} · ${evTag}.`;

  const nextEvents = [
    {
      id: `evt-van-${Date.now()}`,
      date: save.currentDate,
      title: `Transport furgonem: ${order.routeFrom} → ${order.routeTo}`,
      description: message,
      tone: 'positive' as const,
      amount: profit.netProfitPln,
    },
    ...(save.events || []),
  ].slice(0, 80);

  return {
    nextState: {
      ...save,
      bankBalance: nextBank,
      balance: nextBank,
      energy: Math.max(5, Math.round((save.energy ?? 80) - 10)),
      ownedCars: updatedCars,
      transactions: [tx, ...(save.transactions || [])].slice(0, 200),
      events: nextEvents,
    },
    message,
    netProfitPln: profit.netProfitPln,
  };
}
