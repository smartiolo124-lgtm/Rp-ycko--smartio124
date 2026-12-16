import type { OwnedCar } from './cars';
import { getTruckSpecById } from './truckingCatalog';
import type { OwnedTruck } from './truckingTypes';
import type { SaveGame } from './types';

export type CarKeyType =
  | 'modern_brand'
  | 'universal_remote'
  | 'classic_key_fob'
  | 'mechanical_key';

export type CarKeyProvenance =
  | 'owner'
  | 'used_owner'
  | 'rental'
  | 'borrowed'
  | 'company'
  | 'stolen_relay_clone'
  | 'stolen_hotwired'
  | 'stolen_hijacked_key';

export interface CarKeyProfile {
  keyId: string;
  brandLabel: string;
  keyType: CarKeyType;
  spriteUrl: string | null; // null or mechanical SVG fallback for logo-free mechanical blade keys
  universalVariantIndex?: 1 | 2 | 3 | 4 | 5;
  hasCentralLock: boolean;
  hasRemoteFob: boolean;
  hasKeyless: boolean;
  hasTrunkRelease: boolean;
  hasHazardLocate: boolean;
  isLocked: boolean;
  trunkOpen: boolean;
  hazardLightsOn: boolean;
  provenance: CarKeyProvenance;
  hasLegalKey: boolean;
  assignedDate: string;
  label: string;
}

export interface CarKeyHudSettings {
  sizePct: number; // 50..200, default 100
  posX: number | null; // null = default top-right corner
  posY: number | null;
  keylessAutoUnlock: boolean;
  keylessAutoLock: boolean;
  keylessRangePx: number; // 85..250, default 145
  blinkerAnimationEnabled: boolean;
  lockSoundEnabled: boolean;
}

export const DEFAULT_CAR_KEY_SETTINGS: CarKeyHudSettings = {
  sizePct: 100,
  posX: null,
  posY: null,
  keylessAutoUnlock: true,
  keylessAutoLock: true,
  keylessRangePx: 145,
  blinkerAnimationEnabled: true,
  lockSoundEnabled: true,
};

export const MODERN_BRAND_KEY_SPRITES: Record<string, string> = {
  audi: '/assets/keys/key_modern_audi.png',
  'mercedes-benz': '/assets/keys/key_modern_mercedes.png',
  bmw: '/assets/keys/key_modern_bmw.png',
  volkswagen: '/assets/keys/key_modern_volkswagen.png',
  renault: '/assets/keys/key_modern_renault.png',
  porsche: '/assets/keys/key_modern_porsche.png',
  ferrari: '/assets/keys/key_modern_ferrari.png',
  lamborghini: '/assets/keys/key_modern_lamborghini.png',
  maserati: '/assets/keys/key_modern_maserati.png',
  toyota: '/assets/keys/key_modern_toyota.png',
  'rolls-royce': '/assets/keys/key_modern_rolls_royce.png',
  man: '/assets/keys/key_modern_man.png',
  kia: '/assets/keys/key_modern_kia.png',
  maxus: '/assets/keys/key_modern_maxus.png',
};

export const UNIVERSAL_OLDER_KEY_SPRITES: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: '/assets/keys/key_old_1.png', // 3-button flip key (scyzoryk)
  2: '/assets/keys/key_old_2.png', // Oval chrome-framed 3-button remote
  3: '/assets/keys/key_old_3.png', // Compact 3-button flip key
  4: '/assets/keys/key_old_4.png', // 2-button older remote with red LED (no trunk button)
  5: '/assets/keys/key_old_5.png', // Chrome-framed rectangular 3-button smart fob
};

/**
 * Clean transparent-background SVG for older logo-free mechanical keys (no frame, no box).
 */
export const MECHANICAL_KEY_SVG_URI =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 128" fill="none">
      <defs>
        <linearGradient id="blade" x1="28" y1="54" x2="38" y2="122" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#e2e8f0"/>
          <stop offset="50%" stop-color="#94a3b8"/>
          <stop offset="100%" stop-color="#cbd5e1"/>
        </linearGradient>
        <linearGradient id="head" x1="16" y1="8" x2="48" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#334155"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </linearGradient>
      </defs>
      <path d="M28 54h8v55l-3 11h-2l-3-6v-8h3v-5h-3v-7h4v-5h-4v-9h3v-6h-3V54z" fill="url(#blade)" stroke="#475569" stroke-width="1.2"/>
      <rect x="31" y="58" width="2" height="52" rx="1" fill="#64748b" opacity="0.55"/>
      <rect x="14" y="10" width="36" height="46" rx="11" fill="url(#head)" stroke="#475569" stroke-width="2"/>
      <rect x="24" y="16" width="16" height="6" rx="3" fill="#020617" stroke="#64748b" stroke-width="1.2"/>
      <path d="M21 31c0-2.5 2-4.5 4.5-4.5h13c2.5 0 4.5 2 4.5 4.5v13c0 2.5-2 4.5-4.5 4.5h-13c-2.5 0-4.5-2-4.5-4.5V31z" fill="#1e293b" stroke="#475569" stroke-width="1.2"/>
    </svg>`
  );

export function getCarKeyDisplayGraphicUrl(profile: Pick<CarKeyProfile, 'spriteUrl'>): string {
  return profile.spriteUrl || MECHANICAL_KEY_SVG_URI;
}

export function normalizeBrandKeySlug(brand: string | undefined | null): string | null {
  const b = (brand || '').trim().toLowerCase();
  if (!b) return null;
  if (b === 'audi' || b.startsWith('audi ')) return 'audi';
  if (b === 'mercedes-benz' || b === 'mercedes' || b.startsWith('mercedes-')) return 'mercedes-benz';
  if (b === 'bmw' || b.startsWith('bmw ')) return 'bmw';
  if (b === 'volkswagen' || b === 'vw') return 'volkswagen';
  if (b === 'renault' || b.startsWith('renault ')) return 'renault';
  if (b === 'porsche') return 'porsche';
  if (b === 'ferrari') return 'ferrari';
  if (b === 'lamborghini') return 'lamborghini';
  if (b === 'maserati') return 'maserati';
  if (b === 'toyota') return 'toyota';
  if (b === 'rolls-royce' || b === 'rolls royce') return 'rolls-royce';
  if (b === 'man' || b.startsWith('man ')) return 'man';
  if (b === 'kia') return 'kia';
  if (b === 'maxus') return 'maxus';
  return null;
}

function stableHashInt(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function normalizeEquipmentText(car: Pick<OwnedCar, 'equipment'>): string {
  return (car.equipment || []).join(' | ').toLowerCase();
}

export function normalizeCarKeySettings(
  raw: Partial<CarKeyHudSettings> | undefined | null
): CarKeyHudSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_CAR_KEY_SETTINGS };
  const sizePct =
    typeof raw.sizePct === 'number' && Number.isFinite(raw.sizePct)
      ? Math.max(50, Math.min(200, Math.round(raw.sizePct)))
      : DEFAULT_CAR_KEY_SETTINGS.sizePct;
  const posX =
    typeof raw.posX === 'number' && Number.isFinite(raw.posX)
      ? Math.round(raw.posX)
      : null;
  const posY =
    typeof raw.posY === 'number' && Number.isFinite(raw.posY)
      ? Math.round(raw.posY)
      : null;
  const keylessRangePx =
    typeof raw.keylessRangePx === 'number' && Number.isFinite(raw.keylessRangePx)
      ? Math.max(85, Math.min(250, Math.round(raw.keylessRangePx)))
      : DEFAULT_CAR_KEY_SETTINGS.keylessRangePx;

  return {
    sizePct,
    posX,
    posY,
    keylessAutoUnlock:
      typeof raw.keylessAutoUnlock === 'boolean'
        ? raw.keylessAutoUnlock
        : DEFAULT_CAR_KEY_SETTINGS.keylessAutoUnlock,
    keylessAutoLock:
      typeof raw.keylessAutoLock === 'boolean'
        ? raw.keylessAutoLock
        : DEFAULT_CAR_KEY_SETTINGS.keylessAutoLock,
    keylessRangePx,
    blinkerAnimationEnabled:
      typeof raw.blinkerAnimationEnabled === 'boolean'
        ? raw.blinkerAnimationEnabled
        : DEFAULT_CAR_KEY_SETTINGS.blinkerAnimationEnabled,
    lockSoundEnabled:
      typeof raw.lockSoundEnabled === 'boolean'
        ? raw.lockSoundEnabled
        : DEFAULT_CAR_KEY_SETTINGS.lockSoundEnabled,
  };
}

export interface AssignCarKeyOptions {
  provenanceOverride?: CarKeyProvenance;
  randomRoll?: boolean; // roll universal key once upon purchase/theft if true; deterministic fallback for legacy save migration
  initialLocked?: boolean;
}

/**
 * Assigns and permanently binds a realistic CarKeyProfile to an OwnedCar.
 * Never alters an already persisted CarKeyProfile.
 */
export function buildCarKeyProfile(
  car: OwnedCar,
  options: AssignCarKeyOptions = {}
): CarKeyProfile {
  const brand = car.config?.brand || 'Auto';
  const brandSlug = normalizeBrandKeySlug(brand);
  const modernSprite = brandSlug ? MODERN_BRAND_KEY_SPRITES[brandSlug] : null;
  const year = typeof car.year === 'number' && Number.isFinite(car.year) ? car.year : 2020;
  const equipList = car.equipment || [];
  const equipText = normalizeEquipmentText(car);
  const motoCategory = car.motoSpec?.motoCategory;
  const isMoto = Boolean(car.motoSpec);

  // Determine provenance
  let provenance: CarKeyProvenance = options.provenanceOverride ?? 'owner';
  if (!options.provenanceOverride) {
    if (car.isStolenUnregistered) {
      if (car.stolenFromDriverName) provenance = 'stolen_hijacked_key';
      else if (car.id.startsWith('car_stolen')) provenance = 'stolen_relay_clone';
      else provenance = 'stolen_hotwired';
    } else if (car.isRental) {
      provenance = 'rental';
    } else if (car.isFamilyLoaner) {
      provenance = 'borrowed';
    } else if (car.linkedTruckUid) {
      provenance = 'company';
    } else if (car.source === 'olx') {
      provenance = 'used_owner';
    } else {
      provenance = 'owner';
    }
  }

  const hasLegalKey =
    provenance !== 'stolen_hotwired' &&
    provenance !== 'stolen_hijacked_key' &&
    provenance !== 'stolen_relay_clone' &&
    !car.isStolenUnregistered;

  // Motorcycles / e-scooters / quads
  if (isMoto) {
    const isEscooter = motoCategory === 'escooter';
    const isModernSmartMoto =
      !isEscooter &&
      year >= 2020 &&
      (car.motoSpec?.hasHomologation || (car.currentValue || car.purchasePrice || 0) >= 35000);
    const hasMotoKeyless = Boolean(
      !isEscooter &&
        isModernSmartMoto &&
        (car.motoSpec?.equipmentPackNames?.some((n) => /keyless|smart/i.test(n)) ||
          (car.currentValue || 0) >= 55000)
    );
    return {
      keyId: `key_${car.id}`,
      brandLabel: brand,
      keyType: isEscooter || !isModernSmartMoto ? 'mechanical_key' : 'universal_remote',
      spriteUrl: isModernSmartMoto ? UNIVERSAL_OLDER_KEY_SPRITES[5] : null,
      universalVariantIndex: isModernSmartMoto ? 5 : undefined,
      hasCentralLock: !isEscooter && isModernSmartMoto,
      hasRemoteFob: !isEscooter && isModernSmartMoto,
      hasKeyless: hasMotoKeyless && hasLegalKey,
      hasTrunkRelease: false,
      hasHazardLocate: !isEscooter && Boolean(car.motoSpec?.hasHomologation),
      isLocked: options.initialLocked ?? false,
      trunkOpen: false,
      hazardLightsOn: false,
      provenance,
      hasLegalKey,
      assignedDate: car.acquiredDate || '2026-09-01',
      label: isEscooter
        ? 'Kluczyk / blokada hulajnogi'
        : isModernSmartMoto
          ? 'Smart Key motocyklowy'
          : 'Klasyczny klucz zapłonu',
    };
  }

  // Equipment detection (strict: older cars only get features they actually have!)
  const explicitlyHasKeyless =
    /keyless|bezkluczyk|hands-free|kessy|comfort access|por_keyless|smart key/i.test(equipText) ||
    Boolean(car.config?.extraIds?.some((id) => /keyless/i.test(id)));
  const explicitlyHasPowerTailgate =
    /klapa baga|elektryczna klapa|elektrycznie (otwierana|sterowana) klapa/i.test(equipText) ||
    Boolean(car.config?.extraIds?.some((id) => /tailgate|klapa/i.test(id)));
  const explicitlyHasCentralRemote =
    /centralny zamek z pilotem|pilot|alarm|keyless|bezkluczyk|smart key/i.test(equipText);
  const explicitlyListedCentralLock =
    explicitlyHasCentralRemote || /centralny zamek/i.test(equipText);

  // Respect actual equipment array on older OLX vehicles (<=2003); never force remote lock on bare 90s/early-00s cars
  const hasExplicitOlxEquip = car.source === 'olx' && equipList.length > 0;
  const hasCentralLock =
    explicitlyListedCentralLock ||
    car.source === 'showroom' ||
    Boolean(car.isRental) ||
    (hasExplicitOlxEquip ? year >= 2004 : year >= 2002);

  const isExoticLuxuryBrand =
    brandSlug === 'ferrari' ||
    brandSlug === 'lamborghini' ||
    brandSlug === 'maserati' ||
    brandSlug === 'porsche' ||
    brandSlug === 'rolls-royce';

  // Roll one of 5 universal keys ONCE on assignment (stable fallback for legacy saves without keyProfile)
  const pickOnce = <T,>(choices: T[]): T => {
    if (options.randomRoll) {
      return choices[Math.floor(Math.random() * choices.length)];
    }
    const h = stableHashInt(`${car.id}|${brand}|${car.plateNumber}|${year}`);
    return choices[h % choices.length];
  };

  // Hotwired / broken-in vehicle on street -> no legal key, emergency bypassed ignition
  if (provenance === 'stolen_hotwired') {
    const fallbackVariant: 1 | 2 | 3 | 4 | 5 =
      year <= 2001 ? 4 : pickOnce<1 | 2 | 3 | 4 | 5>([1, 3, 4]);
    const useMech = year <= 1999 && !hasCentralLock;
    return {
      keyId: `key_${car.id}`,
      brandLabel: brand,
      keyType: useMech ? 'mechanical_key' : 'classic_key_fob',
      spriteUrl: useMech ? null : UNIVERSAL_OLDER_KEY_SPRITES[fallbackVariant],
      universalVariantIndex: useMech ? undefined : fallbackVariant,
      hasCentralLock,
      hasRemoteFob: false, // hotwired without cloned fob -> manual door lock only when standing right next to vehicle
      hasKeyless: false,
      hasTrunkRelease: false,
      hasHazardLocate: true,
      isLocked: false,
      trunkOpen: false,
      hazardLightsOn: false,
      provenance,
      hasLegalKey: false,
      assignedDate: car.acquiredDate || '2026-09-01',
      label: 'Brak legalnego klucza (rozruch awaryjny)',
    };
  }

  // Older cars without central locking (typically 90s / base early-00s cars without central lock equipment)
  const isOlderNoCentral =
    car.source === 'olx' &&
    year <= 2003 &&
    !hasCentralLock &&
    !isExoticLuxuryBrand;

  if (isOlderNoCentral) {
    return {
      keyId: `key_${car.id}`,
      brandLabel: brand,
      keyType: 'mechanical_key',
      spriteUrl: null,
      hasCentralLock: false,
      hasRemoteFob: false,
      hasKeyless: false,
      hasTrunkRelease: false,
      hasHazardLocate: false,
      isLocked: options.initialLocked ?? false,
      trunkOpen: false,
      hazardLightsOn: false,
      provenance,
      hasLegalKey,
      assignedDate: car.acquiredDate || '2026-09-01',
      label: 'Zwykły klucz mechaniczny (bez centralnego zamka)',
    };
  }

  const isTruckOrCargoVan = Boolean(
    car.isTruckCatC ||
      car.config?.isTruckCatC ||
      ((car.isDeliveryVan || car.config?.isDeliveryVan) && !car.isPassengerVariant && !car.config?.isPassengerVariant)
  );
  const isHeavyTruck = Boolean(car.isTruckCatC || car.config?.isTruckCatC);

  // Decide Modern Brand Key vs 5 Older Universal Keys (STRICTLY by brand + year + equipment, never model count!)
  const qualifiesForModernBrandFob = Boolean(
    modernSprite &&
      (car.source === 'showroom' ||
        (car.isRental && year >= 2016) ||
        year >= 2016 ||
        (year >= 2012 && (explicitlyHasKeyless || isExoticLuxuryBrand)))
  );

  // Older used Audis/BMWs/Mercs/VWs/Toyotas/Renaults/Kias (<2016 without Keyless/exotic) get one of the 5 logo-free older keys!
  if (qualifiesForModernBrandFob && modernSprite) {
    const trimLvl = car.config?.trimLevel ?? 1;
    const isHighSegmentNew =
      car.source === 'showroom' &&
      !isTruckOrCargoVan &&
      (trimLvl >= 2 || (car.purchasePrice || 0) >= 165000);
    const isModernRentalKeyless =
      Boolean(car.isRental) &&
      !isTruckOrCargoVan &&
      year >= 2020 &&
      ((car.config?.hp ?? 100) >= 180 || isExoticLuxuryBrand || explicitlyHasKeyless);
    const isModernFlagshipTruckKeyless =
      isHeavyTruck &&
      year >= 2023 &&
      (brandSlug === 'man' || brandSlug === 'mercedes-benz' || brandSlug === 'renault');

    const hasKeyless =
      hasLegalKey &&
      (explicitlyHasKeyless ||
        (!isTruckOrCargoVan && isExoticLuxuryBrand && year >= 2016) ||
        isHighSegmentNew ||
        isModernRentalKeyless ||
        isModernFlagshipTruckKeyless);

    const hasTrunkRelease =
      !isHeavyTruck &&
      (explicitlyHasPowerTailgate || !isTruckOrCargoVan);

    const suffix =
      provenance === 'stolen_relay_clone'
        ? ' (Klon walizki)'
        : provenance === 'stolen_hijacked_key'
          ? ' (Przejęty · brak dokumentów)'
          : '';

    return {
      keyId: `key_${car.id}`,
      brandLabel: brand,
      keyType: 'modern_brand',
      spriteUrl: modernSprite,
      hasCentralLock: true,
      hasRemoteFob: true,
      hasKeyless,
      hasTrunkRelease,
      hasHazardLocate: true,
      isLocked: options.initialLocked ?? false,
      trunkOpen: false,
      hazardLightsOn: false,
      provenance,
      hasLegalKey,
      assignedDate: car.acquiredDate || '2026-09-01',
      label: `Nowoczesny kluczyk ${brand}${suffix}`,
    };
  }

  // Otherwise assign one of the 5 universal older keys (zero manufacturer logos!)
  let pool: Array<1 | 2 | 3 | 4 | 5>;
  if (year <= 1999) {
    // 1990s with central lock / alarm: classic 2-button red-LED fob (4) or early compact flip (3)
    pool = explicitlyHasCentralRemote ? [4, 3, 4] : [4];
  } else if (year <= 2010) {
    // 2000–2010: all 5 logo-free older fobs (vans/trucks stick to rugged 1/3/4)
    pool = isTruckOrCargoVan ? [1, 3, 4] : [1, 2, 3, 4, 5];
  } else {
    // 2011+ for brands without one of the 14 modern PNGs (Skoda, Ford, Volvo, Opel, Mazda, Scania, DAF, etc.)
    pool = isTruckOrCargoVan ? [1, 3, 5] : [1, 2, 3, 5];
  }

  const chosenVariant = pickOnce(pool);
  const isTwoButtonOld = chosenVariant === 4;
  const hasTrunkRelease =
    !isTwoButtonOld &&
    !isHeavyTruck &&
    (explicitlyHasPowerTailgate || (!isTruckOrCargoVan && year >= 2001));

  // Keyless on universal-key cars ONLY when explicitly equipped (or >=2021 upper-trim showroom brand without custom PNG)
  const hasKeyless =
    hasLegalKey &&
    !isTwoButtonOld &&
    (explicitlyHasKeyless ||
      (!isTruckOrCargoVan &&
        car.source === 'showroom' &&
        year >= 2021 &&
        ((car.config?.trimLevel ?? 1) >= 2 || (car.purchasePrice || 0) >= 180000)));

  const eraLabel =
    year <= 1999
      ? 'Klasyczny pilot centralnego zamka (lata 90.)'
      : year <= 2010
        ? 'Pilot uniwersalny (2000–2010)'
        : 'Uniwersalny pilot z zamkiem centralnym';

  return {
    keyId: `key_${car.id}`,
    brandLabel: brand,
    keyType: isTwoButtonOld ? 'classic_key_fob' : 'universal_remote',
    spriteUrl: UNIVERSAL_OLDER_KEY_SPRITES[chosenVariant],
    universalVariantIndex: chosenVariant,
    hasCentralLock: true,
    hasRemoteFob: true,
    hasKeyless,
    hasTrunkRelease,
    hasHazardLocate: true,
    isLocked: options.initialLocked ?? false,
    trunkOpen: false,
    hazardLightsOn: false,
    provenance,
    hasLegalKey,
    assignedDate: car.acquiredDate || '2026-09-01',
    label:
      provenance === 'stolen_relay_clone'
        ? `${eraLabel} (Klon walizki)`
        : provenance === 'stolen_hijacked_key'
          ? `${eraLabel} (Przejęty · brak dokumentów)`
          : eraLabel,
  };
}

/**
 * Ensures an OwnedCar always has a persisted CarKeyProfile without ever re-rolling an already saved key.
 */
export function ensureCarKeyProfile(
  car: OwnedCar,
  options: AssignCarKeyOptions = {}
): OwnedCar {
  const existing = car.keyProfile;
  if (
    existing &&
    typeof existing.keyId === 'string' &&
    typeof existing.keyType === 'string'
  ) {
    return {
      ...car,
      keyProfile: {
        ...existing,
        isLocked: Boolean(existing.isLocked),
        trunkOpen: Boolean(existing.trunkOpen),
        hazardLightsOn: Boolean(existing.hazardLightsOn),
      },
    };
  }
  return {
    ...car,
    keyProfile: buildCarKeyProfile(car, options),
  };
}

/**
 * Wraps an OwnedTruck as an OwnedCar-compatible representation for key profile generation and HUD interaction.
 */
export function buildOwnedCarWrapperFromTruck(truck: OwnedTruck): OwnedCar & { _backingTruckUid?: string } {
  const spec = getTruckSpecById(truck.specId);
  const isSoloRigid = Boolean(truck.isSoloRigidTruck ?? spec.isSoloRigidTruck);
  const hasTrailerNow = !isSoloRigid && Boolean(truck.hasTrailer);
  const wrapper: OwnedCar & { _backingTruckUid?: string } = {
    id: `truck_key_${truck.uid}`,
    _backingTruckUid: truck.uid,
    config: {
      brand: truck.brand,
      modelId: truck.specId,
      modelName: truck.model,
      photoUrl: truck.exteriorImage || spec.exteriorImage,
      bodyType: 'suv',
      trimLevel: truck.isUsedPurchase ? 1 : 2,
      trimName: truck.bodyTypeLabel || (isSoloRigid ? 'Ciężarowy (Kat. C)' : 'Ciągnik siodłowy (C+E)'),
      engineId: truck.specId,
      engineLabel: truck.engineLabel || `${truck.horsepower ?? spec.horsepower ?? 450} KM`,
      drive: 'RWD',
      hp: truck.horsepower ?? spec.horsepower ?? 450,
      paintId: 'truck_paint',
      paintHex: spec.accentHex || '#1e293b',
      paintMetalness: 0.4,
      paintRoughness: 0.35,
      wheelId: 'truck_wheel',
      wheelHex: '#cbd5e1',
      wheelStyle: 'classic',
      blackPack: false,
      caliperId: 'silver',
      caliperHex: '#94a3b8',
      interiorId: 'dark',
      interiorHex: '#1e293b',
      interiorAccentHex: '#475569',
      isTruckCatC: true,
    },
    year: truck.year,
    mileageKm: truck.mileageKm,
    purchasePrice: truck.purchasePrice,
    currentValue: Math.round(truck.purchasePrice * 0.85),
    monthlyUpkeep: truck.monthlyInsurance,
    acquiredDate: truck.purchaseDate,
    source: truck.isUsedPurchase ? 'olx' : 'showroom',
    scenery: 'garage',
    plateNumber: truck.plate,
    fuelPct: Math.round((truck.fuelLiters / Math.max(1, truck.fuelTankLiters)) * 100),
    techPct: truck.conditionPct,
    isTruckCatC: true,
    isSoloRigidTruck: isSoloRigid,
    requiredLicenseCategory: hasTrailerNow ? 'CE' : 'C',
    hasTrailer: hasTrailerNow,
    truckBodyTypeLabel: truck.bodyTypeLabel || (isSoloRigid ? 'Kontener' : 'Ciągnik siodłowy'),
    linkedTruckUid: truck.uid,
    keyProfile: truck.keyProfile,
  };
  return wrapper;
}

export function getDrivableTruckWrappers(save: SaveGame): Array<OwnedCar & { _backingTruckUid?: string }> {
  const ownedTrucks = save.trucking?.ownedTrucks || [];
  if (ownedTrucks.length === 0) return [];
  const existingOwnedIds = new Set<string>();
  for (const c of save.ownedCars || []) {
    existingOwnedIds.add(c.id);
    if (c.linkedTruckUid) existingOwnedIds.add(`truck_key_${c.linkedTruckUid}`);
  }
  const result: Array<OwnedCar & { _backingTruckUid?: string }> = [];
  for (const truck of ownedTrucks) {
    if (truck.assignedDriverId) continue;
    const keyId = `truck_key_${truck.uid}`;
    if (existingOwnedIds.has(keyId)) continue;
    const ensured = ensureTruckKeyProfile(truck);
    result.push(buildOwnedCarWrapperFromTruck(ensured));
  }
  return result;
}

export function ensureTruckKeyProfile(
  truck: OwnedTruck,
  options: AssignCarKeyOptions = {}
): OwnedTruck {
  const existing = truck.keyProfile;
  if (
    existing &&
    typeof existing.keyId === 'string' &&
    typeof existing.keyType === 'string'
  ) {
    return {
      ...truck,
      keyProfile: {
        ...existing,
        isLocked: Boolean(existing.isLocked),
        trunkOpen: false,
        hazardLightsOn: Boolean(existing.hazardLightsOn),
      },
    };
  }
  const wrapper = buildOwnedCarWrapperFromTruck(truck);
  const profile = buildCarKeyProfile(wrapper, {
    provenanceOverride: truck.purchaseType === 'leased' ? 'company' : 'owner',
    ...options,
  });
  return {
    ...truck,
    keyProfile: profile,
  };
}

/**
 * Determines which vehicle (OwnedCar, Rental, Borrowed, Stolen Escape Car, or Active Heavy Truck)
 * the player currently holds active keys/access to.
 */
export function resolveActivePlayerKeyVehicle(
  save: SaveGame
): (OwnedCar & { _backingTruckUid?: string }) | null {
  const inPrison = Boolean(
    save.legal?.prisonSentence && save.legal.prisonSentence.remainingMinutes > 0
  );
  if (inPrison) return null;

  if (save.activeDrive?.isDriving && save.activeDrive.stolenEscapeCar) {
    return ensureCarKeyProfile(save.activeDrive.stolenEscapeCar, {
      provenanceOverride: 'stolen_hotwired',
    });
  }

  const usable = (save.ownedCars || []).filter(
    (c) =>
      !c.confiscatedByPolice &&
      c.vehicleStatus !== 'skradziony' &&
      c.activeP2PRental?.status !== 'active'
  );

  // If the player is actively driving a freight order in a trucking rig (and it's not linked to an OwnedCar), prefer the truck's key!
  const trucking = save.trucking;
  const activeOrderTruck =
    trucking?.activeOrder?.isDrivingNow && trucking.activeOrder.truckUid
      ? trucking.ownedTrucks.find((t) => t.uid === trucking.activeOrder!.truckUid) ?? null
      : null;
  if (activeOrderTruck) {
    if (activeOrderTruck.linkedOwnedCarId) {
      const linkedCar = usable.find((c) => c.id === activeOrderTruck.linkedOwnedCarId);
      if (linkedCar) return ensureCarKeyProfile(linkedCar);
    }
    return buildOwnedCarWrapperFromTruck(ensureTruckKeyProfile(activeOrderTruck));
  }

  if (usable.length > 0) {
    const target = usable.find((c) => c.id === save.selectedCarId) ?? usable[0];
    return ensureCarKeyProfile(target);
  }

  // Fallback: if player has no passenger cars/vans, check active OwnedTruck in transport fleet
  if (trucking && Array.isArray(trucking.ownedTrucks) && trucking.ownedTrucks.length > 0) {
    const activeTruck =
      trucking.ownedTrucks.find((t) => t.uid === trucking.activeTruckUid && !t.assignedDriverId) ??
      trucking.ownedTrucks.find((t) => !t.assignedDriverId) ??
      trucking.ownedTrucks[0];
    if (activeTruck) {
      if (activeTruck.linkedOwnedCarId) {
        const linkedCar = (save.ownedCars || []).find(
          (c) =>
            c.id === activeTruck.linkedOwnedCarId &&
            !c.confiscatedByPolice &&
            c.vehicleStatus !== 'skradziony'
        );
        if (linkedCar) return ensureCarKeyProfile(linkedCar);
      }
      return buildOwnedCarWrapperFromTruck(ensureTruckKeyProfile(activeTruck));
    }
  }

  return null;
}

/**
 * Persists updated CarKeyProfile back into the matching vehicle in SaveGame
 * (OwnedCar, chop-shop escape car, or OwnedTruck).
 */
export function updateActiveVehicleKeyInSave(
  save: SaveGame,
  vehicle: OwnedCar & { _backingTruckUid?: string },
  updatedKeyProfile: CarKeyProfile
): SaveGame {
  if (
    save.activeDrive?.isDriving &&
    save.activeDrive.stolenEscapeCar &&
    save.activeDrive.stolenEscapeCar.id === vehicle.id
  ) {
    return {
      ...save,
      activeDrive: {
        ...save.activeDrive,
        stolenEscapeCar: {
          ...save.activeDrive.stolenEscapeCar,
          keyProfile: updatedKeyProfile,
        },
      },
    };
  }

  if (vehicle._backingTruckUid && save.trucking) {
    return {
      ...save,
      trucking: {
        ...save.trucking,
        ownedTrucks: save.trucking.ownedTrucks.map((tr) =>
          tr.uid === vehicle._backingTruckUid
            ? { ...tr, keyProfile: updatedKeyProfile }
            : tr
        ),
      },
    };
  }

  const nextOwnedCars = (save.ownedCars || []).map((c) =>
    c.id === vehicle.id ? { ...c, keyProfile: updatedKeyProfile } : c
  );
  const updatedCar = nextOwnedCars.find((c) => c.id === vehicle.id);
  const nextParentsVehicle =
    updatedCar?.isFamilyLoaner && save.parentsVehicle?.hasCar
      ? { ...save.parentsVehicle, keyProfile: updatedKeyProfile }
      : save.parentsVehicle;

  return {
    ...save,
    ownedCars: nextOwnedCars,
    parentsVehicle: nextParentsVehicle,
    startPreferences: nextParentsVehicle && save.startPreferences
      ? { ...save.startPreferences, parentsVehicle: nextParentsVehicle }
      : save.startPreferences,
  };
}

export function getCarKeyProvenanceBadgeText(profile: CarKeyProfile): string | null {
  switch (profile.provenance) {
    case 'stolen_hotwired':
      return 'BRAK LEGALNEGO KLUCZA';
    case 'stolen_relay_clone':
      return 'KLON SYGNAŁU (NIELEGALNY)';
    case 'stolen_hijacked_key':
      return 'KLUCZ PRZEJĘTY (SKRADZIONY)';
    case 'rental':
      return 'WYNAJEM';
    case 'borrowed':
      return 'AUTO RODZINNE';
    case 'company':
      return 'SŁUŻBOWY';
    default:
      return null;
  }
}
