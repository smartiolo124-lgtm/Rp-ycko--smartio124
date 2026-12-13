import type { OwnedCar } from './cars';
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
  spriteUrl: string | null; // null only for classic logo-free mechanical blade fallback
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
 * If `car.keyProfile` already exists and is valid, returns it untouched so keys never re-roll.
 */
export function buildCarKeyProfile(
  car: OwnedCar,
  options: AssignCarKeyOptions = {}
): CarKeyProfile {
  const brand = car.config?.brand || 'Auto';
  const brandSlug = normalizeBrandKeySlug(brand);
  const modernSprite = brandSlug ? MODERN_BRAND_KEY_SPRITES[brandSlug] : null;
  const year = typeof car.year === 'number' && Number.isFinite(car.year) ? car.year : 2020;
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

  // Motorcycles / e-scooters handling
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
    /keyless|bezkluczyk|hands-free|kessy|comfort access|por_keyless/i.test(equipText) ||
    Boolean(car.config?.extraIds?.some((id) => /keyless/i.test(id)));
  const explicitlyHasPowerTailgate =
    /klapa baga|elektryczna klapa|elektrycznie otwierana klapa/i.test(equipText) ||
    Boolean(car.config?.extraIds?.some((id) => /tailgate|klapa/i.test(id)));
  const explicitlyHasCentralRemote =
    /centralny zamek z pilotem|pilot|alarm|keyless|bezkluczyk/i.test(equipText);
  const explicitlyHasCentralLock =
    explicitlyHasCentralRemote ||
    /centralny zamek/i.test(equipText) ||
    year >= 2002 ||
    car.source === 'showroom' ||
    Boolean(car.isRental);

  const isExoticLuxuryBrand =
    brandSlug === 'ferrari' ||
    brandSlug === 'lamborghini' ||
    brandSlug === 'maserati' ||
    brandSlug === 'porsche' ||
    brandSlug === 'rolls-royce';

  // Pick universal variant 1..5 ONCE (either random on assignment or stable per car ID on migration)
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
    return {
      keyId: `key_${car.id}`,
      brandLabel: brand,
      keyType: year <= 1999 && !explicitlyHasCentralLock ? 'mechanical_key' : 'classic_key_fob',
      spriteUrl:
        year <= 1999 && !explicitlyHasCentralLock
          ? null
          : UNIVERSAL_OLDER_KEY_SPRITES[fallbackVariant],
      universalVariantIndex:
        year <= 1999 && !explicitlyHasCentralLock ? undefined : fallbackVariant,
      hasCentralLock: explicitlyHasCentralLock,
      hasRemoteFob: false, // hotwired without cloned fob -> only manual door lock when next to car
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

  // Older cars without central lock (typically 90s / base tier 1)
  const isBase90sNoCentral =
    car.source === 'olx' &&
    year <= 2002 &&
    !explicitlyHasCentralLock &&
    !explicitlyHasCentralRemote &&
    !isExoticLuxuryBrand;

  if (isBase90sNoCentral) {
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
      label: 'Zwykły klucz mechaniczny (bez pilota)',
    };
  }

  // Decide Modern Brand Key vs 5 Older Universal Keys (STRICTLY by brand + year + equipment, never model count!)
  const isTruckOrVan = Boolean(car.isTruckCatC || car.isDeliveryVan || car.config?.isTruckCatC || car.config?.isDeliveryVan);
  const qualifiesForModernBrandFob = Boolean(
    modernSprite &&
      (car.source === 'showroom' ||
        car.isRental ||
        year >= 2016 ||
        (year >= 2012 && (explicitlyHasKeyless || isExoticLuxuryBrand || (car.tier ?? 1) >= 4)))
  );

  // Older used Audis/BMWs/Mercs/VWs/Toyotas/Renaults/Kias (<2012, or 2012-2015 basic used) get one of the 5 logo-free older keys!
  if (qualifiesForModernBrandFob && modernSprite) {
    const hasKeyless =
      hasLegalKey &&
      provenance !== 'stolen_hijacked_key' &&
      (explicitlyHasKeyless ||
        (!isTruckOrVan &&
          (year >= 2020 ||
            isExoticLuxuryBrand ||
            (car.source === 'showroom' && (car.config?.trimLevel ?? 1) >= 2))) ||
        (isTruckOrVan && year >= 2023 && (brandSlug === 'man' || brandSlug === 'maxus' || brandSlug === 'mercedes-benz')));

    const hasTrunkRelease =
      !car.isTruckCatC &&
      !car.config?.isTruckCatC &&
      (explicitlyHasPowerTailgate || !isTruckOrVan || Boolean(car.isPassengerVariant));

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
      hasKeyless: provenance === 'stolen_relay_clone' ? false : hasKeyless,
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

  // Otherwise assign one of the 5 universal keys (no manufacturer logos!)
  let pool: Array<1 | 2 | 3 | 4 | 5>;
  if (year <= 2001) {
    // 90s and early 2000s with central lock: mostly 2-button red-LED fob (4) or older flip key (3)
    pool = explicitlyHasCentralRemote ? [4, 3, 4] : [4];
  } else if (year <= 2010) {
    // 2002-2010: classic flip keys + oval/rectangular universal remotes
    pool = isTruckOrVan ? [1, 3, 4] : [1, 2, 3, 4, 5];
  } else {
    // 2011+ for brands without one of the 14 modern PNGs (Skoda, Ford, Volvo, Opel, Mazda, Scania, DAF, etc.)
    pool = isTruckOrVan ? [1, 3, 5] : [2, 5, 1, 3];
  }

  const chosenVariant = pickOnce(pool);
  const isTwoButtonOld = chosenVariant === 4;
  const hasTrunkRelease =
    !isTwoButtonOld &&
    !car.isTruckCatC &&
    !car.config?.isTruckCatC &&
    (year >= 2004 || explicitlyHasPowerTailgate || !isTruckOrVan);

  // Keyless on universal-key cars ONLY if explicitly equipped or modern >= 2019 brand-without-PNG
  const hasKeyless =
    hasLegalKey &&
    provenance !== 'stolen_hijacked_key' &&
    !isTwoButtonOld &&
    (explicitlyHasKeyless ||
      (!isTruckOrVan && year >= 2020 && (car.source === 'showroom' || (car.tier ?? 1) >= 4)));

  const eraLabel =
    year <= 2001
      ? 'Klasyczny pilot centralnego zamka'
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
    hasKeyless: provenance === 'stolen_relay_clone' ? false : hasKeyless,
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
    // Normalize boolean flags safely without mutating the assigned sprite / variant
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
 * Determines which vehicle the player currently holds active keys/access to.
 */
export function resolveActivePlayerKeyVehicle(save: SaveGame): OwnedCar | null {
  const inPrison = Boolean(save.legal?.prisonSentence && save.legal.prisonSentence.remainingMinutes > 0);
  if (inPrison) return null;

  if (save.activeDrive?.isDriving && save.activeDrive.stolenEscapeCar) {
    return ensureCarKeyProfile(save.activeDrive.stolenEscapeCar, {
      provenanceOverride: 'stolen_hotwired',
    });
  }

  const usable = (save.ownedCars || []).filter(
    (c) => !c.confiscatedByPolice && c.activeP2PRental?.status !== 'active'
  );
  if (usable.length === 0) return null;
  const target = usable.find((c) => c.id === save.selectedCarId) ?? usable[0];
  return ensureCarKeyProfile(target);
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
