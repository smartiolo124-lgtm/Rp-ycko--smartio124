import { getAdulthoodHousingState } from './adulthoodHousing';
import type { OwnedCar } from './cars';
import { formatGameTime, formatPLN, getExactAge } from './catalog';
import { getPropertyById } from './realEstate';
import type {
  DatingChildCareActionId,
  DatingChildRecord,
  DatingPartnerAssetsSpec,
  DatingPregnancyState,
  DatingProfile,
  DatingWeddingTypeId,
} from './datingTypes';
import type { PropertyId, SaveGame } from './types';

function hashStr(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const PARTNER_CAR_POOL_LUXURY: Array<NonNullable<DatingPartnerAssetsSpec['car']>> = [
  { brand: 'Porsche', modelName: 'Cayenne Coupe', year: 2023, hp: 353, valuePln: 385000, bodyLabel: 'SUV', fuelType: 'benzyna', plateNumber: 'WI 481XP', colorHex: '#1e293b' },
  { brand: 'BMW', modelName: 'X5 xDrive40i', year: 2022, hp: 333, valuePln: 295000, bodyLabel: 'SUV', fuelType: 'benzyna', plateNumber: 'KR 902MR', colorHex: '#0f172a' },
  { brand: 'Mercedes-Benz', modelName: 'CLE 300', year: 2024, hp: 258, valuePln: 265000, bodyLabel: 'Coupe', fuelType: 'benzyna', plateNumber: 'GD 714AA', colorHex: '#f8fafc' },
  { brand: 'Audi', modelName: 'Q8 50 TDI', year: 2021, hp: 286, valuePln: 279000, bodyLabel: 'SUV', fuelType: 'diesel', plateNumber: 'PO 318KL', colorHex: '#334155' },
];

const PARTNER_CAR_POOL_MID: Array<NonNullable<DatingPartnerAssetsSpec['car']>> = [
  { brand: 'Audi', modelName: 'A4 Avant', year: 2020, hp: 190, valuePln: 118000, bodyLabel: 'Kombi', fuelType: 'diesel', plateNumber: 'WX 224PT', colorHex: '#475569' },
  { brand: 'BMW', modelName: '320i M Sport', year: 2021, hp: 184, valuePln: 138000, bodyLabel: 'Sedan', fuelType: 'benzyna', plateNumber: 'DW 619LC', colorHex: '#1e3a8a' },
  { brand: 'Volkswagen', modelName: 'Tiguan R-Line', year: 2020, hp: 150, valuePln: 109000, bodyLabel: 'SUV', fuelType: 'benzyna', plateNumber: 'LU 512EM', colorHex: '#e2e8f0' },
  { brand: 'Mazda', modelName: '3 Skyactiv-X', year: 2021, hp: 186, valuePln: 92000, bodyLabel: 'Hatchback', fuelType: 'benzyna', plateNumber: 'BI 834RN', colorHex: '#991b1b' },
];

const PARTNER_CAR_POOL_COMPACT: Array<NonNullable<DatingPartnerAssetsSpec['car']>> = [
  { brand: 'Toyota', modelName: 'Yaris Hybrid', year: 2019, hp: 100, valuePln: 58000, bodyLabel: 'Hatchback', fuelType: 'hybryda', plateNumber: 'WB 405ZK', colorHex: '#cbd5e1' },
  { brand: 'Volkswagen', modelName: 'Golf 7', year: 2017, hp: 125, valuePln: 49500, bodyLabel: 'Hatchback', fuelType: 'benzyna', plateNumber: 'KR 239TX', colorHex: '#1f2937' },
  { brand: 'Skoda', modelName: 'Fabia III', year: 2018, hp: 95, valuePln: 39000, bodyLabel: 'Hatchback', fuelType: 'benzyna', plateNumber: 'PO 114WS', colorHex: '#dc2626' },
  { brand: 'Mini', modelName: 'Cooper S', year: 2018, hp: 192, valuePln: 68000, bodyLabel: 'Hatchback', fuelType: 'benzyna', plateNumber: 'GD 552MN', colorHex: '#059669' },
];

/** Deterministically determines what apartment (owned/rented) and car a Blisko.pl NPC brings into a relationship. */
export function getPartnerAssetsSpec(profile: DatingProfile): DatingPartnerAssetsSpec {
  const h = hashStr(profile.id);
  const wLabel = (profile.wealthLabel || '').toLowerCase();
  const isRich =
    profile.traits.includes('bogata') ||
    profile.wealthPreference === 'luxury_seeker' ||
    wLabel.includes('wysoki') ||
    wLabel.includes('zamożn') ||
    wLabel.includes('luksus');
  const isMid =
    !isRich &&
    (wLabel.includes('średn') ||
      wLabel.includes('stabiln') ||
      wLabel.includes('dobry') ||
      profile.traits.includes('ambitna'));

  if (isRich) {
    const ownedPropId: PropertyId = h % 2 === 0 ? 'apt_center' : 'apt_marina';
    const prop = getPropertyById(ownedPropId);
    const car = PARTNER_CAR_POOL_LUXURY[h % PARTNER_CAR_POOL_LUXURY.length];
    return {
      housing: {
        propertyId: ownedPropId,
        ownershipType: 'owned',
        label: prop.name,
        valuePln: prop.buyPrice,
      },
      car: { ...car, plateNumber: `${car.plateNumber.slice(0, 5)}${(h % 89) + 10}` },
    };
  }

  if (isMid) {
    const owns = h % 2 === 0;
    const propId: PropertyId = owns ? 'modern_block_3room' : 'flat_2room';
    const prop = getPropertyById(propId);
    const car = PARTNER_CAR_POOL_MID[h % PARTNER_CAR_POOL_MID.length];
    return {
      housing: {
        propertyId: propId,
        ownershipType: owns ? 'owned' : 'rent',
        label: prop.name,
        rentMonthlyPln: owns ? undefined : prop.rentMonthly,
        valuePln: owns ? prop.buyPrice : undefined,
      },
      car: { ...car, plateNumber: `${car.plateNumber.slice(0, 5)}${(h % 89) + 10}` },
    };
  }

  // Entry-level / student / cozy
  const hasCar = h % 3 !== 0;
  const propId: PropertyId = h % 2 === 0 ? 'studio_block' : 'prl_block_2room';
  const prop = getPropertyById(propId);
  const car = hasCar ? PARTNER_CAR_POOL_COMPACT[h % PARTNER_CAR_POOL_COMPACT.length] : undefined;
  return {
    housing: {
      propertyId: propId,
      ownershipType: 'rent',
      label: prop.name,
      rentMonthlyPln: prop.rentMonthly,
    },
    car: car ? { ...car, plateNumber: `${car.plateNumber.slice(0, 5)}${(h % 89) + 10}` } : undefined,
  };
}

export function isCarBlockedByPartnerConsent(
  car: Pick<OwnedCar, 'sharedPartnerProfileId' | 'partnerSaleApproved'> | undefined
): boolean {
  return Boolean(car?.sharedPartnerProfileId && !car?.partnerSaleApproved);
}

export function isPropertyBlockedByPartnerConsent(
  save: SaveGame,
  propertyId: string
): { blocked: boolean; ownerName?: string; profileId?: string; ownershipType?: 'owned' | 'rent' } {
  const meta = save.realEstate?.partnerOwnedProperties?.[propertyId];
  if (!meta) return { blocked: false };
  return {
    blocked: !meta.saleApproved,
    ownerName: meta.ownerName,
    profileId: meta.profileId,
    ownershipType: meta.ownershipType,
  };
}

function buildPartnerOwnedCar(
  profile: DatingProfile,
  spec: NonNullable<DatingPartnerAssetsSpec['car']>,
  currentDate: string
): OwnedCar {
  const id = `partner_car_${profile.id}`;
  return {
    id,
    config: {
      brand: spec.brand,
      modelName: spec.modelName,
      trim: 'Własność partnera',
      engine: `${spec.hp} KM`,
      hp: spec.hp,
      transmission: 'Automatyczna',
      drivetrain: 'FWD',
      paintName: 'Oryginał',
      paintHex: spec.colorHex,
      interiorName: 'Standard',
      interiorHex: '#1f2937',
      wheelsName: 'Alufelgi',
      roofName: 'Standard',
      packages: [],
      basePrice: spec.valuePln,
      totalPrice: spec.valuePln,
      imageUrl: undefined,
    } as unknown as OwnedCar['config'],
    year: spec.year,
    mileageKm: 35000 + (hashStr(profile.id) % 85000),
    purchasePrice: spec.valuePln,
    currentValue: spec.valuePln,
    monthlyUpkeep: Math.round(spec.valuePln * 0.004) + 180,
    acquiredDate: currentDate,
    source: 'olx',
    scenery: 'city' as OwnedCar['scenery'],
    plateNumber: spec.plateNumber,
    fuelType:
      spec.fuelType === 'diesel'
        ? 'Diesel'
        : spec.fuelType === 'elektryk'
          ? 'Elektryczny'
          : spec.fuelType === 'hybryda'
            ? 'Hybryda'
            : 'Benzyna',
    fuelPct: 78,
    techPct: 92,
    cleanlinessPct: 86,
    doorsCount: spec.bodyLabel === 'Coupe' ? 2 : 5,
    seatsCount: spec.bodyLabel === 'Coupe' ? 4 : 5,
    ocPolicyActive: true,
    sharedPartnerProfileId: profile.id,
    sharedPartnerName: profile.name,
    partnerSaleApproved: false,
    partnerAssetLabel: `Auto partnera (${profile.name})`,
  };
}

/**
 * Adds a partner's owned/rented housing and car into the player's save when moving in permanently or marrying.
 * Assets are locked against sale until the partner explicitly grants consent.
 */
export function transferPartnerAssetsToPlayer(
  save: SaveGame,
  profile: DatingProfile
): { nextState: SaveGame; transferredLabels: string[]; summary: string } {
  const assets = getPartnerAssetsSpec(profile);
  const transferredLabels: string[] = [];

  let nextRealEstate = {
    propertyId: save.realEstate?.propertyId || ('dirty_old_block' as PropertyId),
    mode: save.realEstate?.mode || ('rent' as const),
    ownedPropertyIds: [...(save.realEstate?.ownedPropertyIds || [])],
    evictionWarnings: save.realEstate?.evictionWarnings ?? 0,
    extraGarageSlots: save.realEstate?.extraGarageSlots ?? 0,
    partnerOwnedProperties: { ...(save.realEstate?.partnerOwnedProperties || {}) },
  };
  let nextHousing = save.adulthoodHousing ? { ...save.adulthoodHousing } : undefined;
  let nextCars = [...(save.ownedCars || [])];

  // Transfer Housing (owned or rented)
  if (assets.housing) {
    const pid = assets.housing.propertyId as PropertyId;
    const alreadyOwnedByPlayer = nextRealEstate.ownedPropertyIds.includes(pid);
    const alreadyPartnerMeta = nextRealEstate.partnerOwnedProperties[pid];

    if (assets.housing.ownershipType === 'owned' && !alreadyOwnedByPlayer) {
      nextRealEstate.ownedPropertyIds = [...nextRealEstate.ownedPropertyIds, pid];
      nextRealEstate.partnerOwnedProperties[pid] = {
        profileId: profile.id,
        ownerName: profile.name,
        ownershipType: 'owned',
        saleApproved: false,
        propertyName: assets.housing.label,
      };
      transferredLabels.push(`Mieszkanie (własność): ${assets.housing.label}`);
    } else if (assets.housing.ownershipType === 'rent' && !alreadyPartnerMeta) {
      // Share partner's rented apartment so player can move into it / see it in properties
      if (!nextRealEstate.ownedPropertyIds.includes(pid)) {
        nextRealEstate.ownedPropertyIds = [...nextRealEstate.ownedPropertyIds, pid];
      }
      nextRealEstate.partnerOwnedProperties[pid] = {
        profileId: profile.id,
        ownerName: profile.name,
        ownershipType: 'rent',
        saleApproved: false,
        propertyName: assets.housing.label,
      };
      const ah = getAdulthoodHousingState(save);
      if (ah.livingStatus === 'parents' || ah.livingStatus === 'homeless') {
        nextRealEstate.propertyId = pid;
        nextRealEstate.mode = 'rent';
        nextHousing = {
          ...ah,
          livingStatus: 'rented',
          activeRentalPropertyId: pid,
          currentAddress: getPropertyById(pid).address,
        };
      }
      transferredLabels.push(`Mieszkanie (wynajem): ${assets.housing.label}`);
    }
  }

  // Transfer Car
  if (assets.car) {
    const expectedCarId = `partner_car_${profile.id}`;
    const alreadyHas = nextCars.some((c) => c.id === expectedCarId);
    if (!alreadyHas) {
      const partnerCar = buildPartnerOwnedCar(profile, assets.car, save.currentDate);
      nextCars = [...nextCars, partnerCar];
      transferredLabels.push(`Auto: ${assets.car.brand} ${assets.car.modelName} (${assets.car.year})`);
    }
  }

  const summary =
    transferredLabels.length > 0
      ? `Wspólny majątek z ${profile.name} dodany do Twojego konta (${transferredLabels.join(', ')}). Sprzedaż wymaga zgody ${profile.name}.`
      : `Majątek ${profile.name} jest już udostępniony na Twoim koncie.`;

  return {
    nextState: {
      ...save,
      realEstate: nextRealEstate,
      ...(nextHousing ? { adulthoodHousing: nextHousing } : {}),
      ownedCars: nextCars,
    },
    transferredLabels,
    summary,
  };
}

export function reclaimUnapprovedPartnerAssets(save: SaveGame, profileId: string): SaveGame {
  const nextCars = (save.ownedCars || []).filter(
    (c) => !(c.sharedPartnerProfileId === profileId && !c.partnerSaleApproved)
  );
  const prevMeta = save.realEstate?.partnerOwnedProperties || {};
  const nextMeta = { ...prevMeta };
  const removeIds = new Set<string>();
  for (const [pid, meta] of Object.entries(prevMeta)) {
    if (meta.profileId === profileId && !meta.saleApproved) {
      removeIds.add(pid);
      delete nextMeta[pid];
    }
  }
  const nextOwnedProps = (save.realEstate?.ownedPropertyIds || []).filter(
    (pid) => !removeIds.has(pid)
  );
  return {
    ...save,
    ownedCars: nextCars,
    realEstate: save.realEstate
      ? {
          ...save.realEstate,
          ownedPropertyIds: nextOwnedProps,
          partnerOwnedProperties: nextMeta,
        }
      : save.realEstate,
  };
}

export function askPartnerForAssetSaleConsent(
  save: SaveGame,
  profileId: string,
  assetType: 'car' | 'property',
  assetId: string
): { nextState: SaveGame; approved: boolean; feedback: string } {
  const dp = save.datingPortal;
  const match = dp?.matches.find((m) => m.profileId === profileId && !m.blocked);
  if (!dp || !match) {
    return {
      nextState: save,
      approved: false,
      feedback: 'Nie udało się skontaktować z właścicielem majątku.',
    };
  }

  const isSpouseOrCohab =
    match.stage === 'married' || match.stage === 'cohabiting' || match.stage === 'engaged';
  const trust = match.stats.trust ?? 50;
  const sympathy = match.stats.sympathy ?? 50;
  const commitment = match.stats.commitment ?? 50;
  const approved =
    isSpouseOrCohab
      ? trust >= 58 && sympathy >= 55
      : trust >= 72 && sympathy >= 68 && commitment >= 60;

  const ownerName =
    assetType === 'car'
      ? (save.ownedCars || []).find((c) => c.id === assetId)?.sharedPartnerName || 'Partner'
      : save.realEstate?.partnerOwnedProperties?.[assetId]?.ownerName || 'Partner';

  if (!approved) {
    const refusal = `${ownerName}: „Słuchaj, jeszcze nie chcę sprzedawać tego ${
      assetType === 'car' ? 'samochodu' : 'mieszkania'
    }. Zbudujmy więcej zaufania (potrzeba min. ${isSpouseOrCohab ? '58' : '72'} zaufania i ${
      isSpouseOrCohab ? '55' : '68'
    } sympatii).”`;
    return { nextState: save, approved: false, feedback: refusal };
  }

  const timeLabel = formatGameTime(save.currentTimeMinutes);
  const okMsg = `${ownerName}: „Dobrze kochanie, ufam Ci — zgadzam się na sprzedaż tego ${
    assetType === 'car' ? 'samochodu' : 'mieszkania'
  }.”`;

  const updatedCars =
    assetType === 'car'
      ? (save.ownedCars || []).map((c) =>
          c.id === assetId ? { ...c, partnerSaleApproved: true } : c
        )
      : save.ownedCars;

  const updatedRealEstate =
    assetType === 'property' && save.realEstate
      ? {
          ...save.realEstate,
          partnerOwnedProperties: {
            ...(save.realEstate.partnerOwnedProperties || {}),
            [assetId]: {
              ...(save.realEstate.partnerOwnedProperties?.[assetId] || {
                profileId,
                ownerName,
                ownershipType: 'owned' as const,
              }),
              saleApproved: true,
            },
          },
        }
      : save.realEstate;

  return {
    nextState: {
      ...save,
      ownedCars: updatedCars,
      realEstate: updatedRealEstate,
      datingPortal: {
        ...dp,
        matches: dp.matches.map((m) =>
          m.profileId === profileId
            ? {
                ...m,
                messages: [
                  ...m.messages.slice(-45),
                  {
                    id: `dmsg_consent_${Date.now().toString(36)}`,
                    sender: 'system' as const,
                    text: `✅ ${ownerName} wyraził/a zgodę na sprzedaż (${assetType === 'car' ? 'samochód' : 'mieszkanie'}).`,
                    timeLabel,
                    date: save.currentDate,
                  },
                ],
              }
            : m
        ),
      },
    },
    approved: true,
    feedback: okMsg,
  };
}

// ============================================================================
// WEDDING / MARRIAGE
// ============================================================================

export interface WeddingSpec {
  id: DatingWeddingTypeId;
  label: string;
  costPln: number;
  happinessBonus: number;
  commitmentBonus: number;
  description: string;
}

export const DATING_WEDDING_SPECS: readonly WeddingSpec[] = [
  {
    id: 'civil',
    label: 'Ślub cywilny w USC',
    costPln: 500,
    happinessBonus: 20,
    commitmentBonus: 25,
    description: 'Skromna, oficjalna ceremonia z obrączkami i wspólnym nazwiskiem.',
  },
  {
    id: 'church_classic',
    label: 'Klasyczny ślub i wesele',
    costPln: 18000,
    happinessBonus: 30,
    commitmentBonus: 35,
    description: 'Uroczystość z rodziną, salą weselną, DJ-em i wspólnym toastem.',
  },
  {
    id: 'luxury_resort',
    label: 'Luksusowy ślub w pałacu / kurorcie',
    costPln: 65000,
    happinessBonus: 40,
    commitmentBonus: 45,
    description: 'Bajkowa ceremonia marzeń z pełną oprawą i miesiącem miodowym.',
  },
] as const;

export function proposeMarriageWedding(
  save: SaveGame,
  profile: DatingProfile,
  weddingType: DatingWeddingTypeId
): { nextState: SaveGame; accepted: boolean; feedback: string } {
  const dp = save.datingPortal;
  const match = dp?.matches.find((m) => m.profileId === profile.id && !m.blocked);
  const spec = DATING_WEDDING_SPECS.find((w) => w.id === weddingType);
  if (!dp || !match || !spec) {
    return { nextState: save, accepted: false, feedback: 'Brak aktywnej relacji do zawarcia ślubu.' };
  }
  const playerAge = getExactAge(save.birthDate, save.currentDate).years;
  if (playerAge < 18 || profile.age < 18) {
    return { nextState: save, accepted: false, feedback: 'Ślub możliwy jest od 18. roku życia.' };
  }
  if (match.stage === 'married') {
    return { nextState: save, accepted: false, feedback: `Jesteście już małżeństwem z ${profile.name}!` };
  }
  if (
    match.stage !== 'engaged' &&
    match.stage !== 'cohabiting' &&
    match.stage !== 'relationship'
  ) {
    return {
      nextState: save,
      accepted: false,
      feedback: 'Najpierw musicie być w stałym związku, mieszkać razem lub się zaręczyć.',
    };
  }
  if (match.stats.trust < 72 || match.stats.commitment < 72 || match.stats.sympathy < 68) {
    return {
      nextState: save,
      accepted: false,
      feedback: 'Potrzebujesz min. 72 zaufania, 72 zaangażowania i 68 sympatii, aby wziąć ślub.',
    };
  }

  const bank = save.bankBalance ?? 0;
  const cash = save.cashBalance ?? 0;
  if (bank + cash < spec.costPln) {
    return {
      nextState: save,
      accepted: false,
      feedback: `Za mało środków na „${spec.label}” (koszt: ${formatPLN(spec.costPln)}).`,
    };
  }

  const fromBank = Math.min(bank, spec.costPln);
  const fromCash = Math.max(0, spec.costPln - fromBank);
  const timeLabel = formatGameTime(save.currentTimeMinutes);

  let nextSave: SaveGame = {
    ...save,
    bankBalance: Math.round((bank - fromBank) * 100) / 100,
    cashBalance: Math.round((cash - fromCash) * 100) / 100,
    happiness: Math.min(100, (save.happiness ?? 60) + spec.happinessBonus),
    datingPortal: {
      ...dp,
      matches: dp.matches.map((m) =>
        m.profileId === profile.id
          ? {
              ...m,
              stage: 'married' as const,
              marriedDate: save.currentDate,
              weddingType,
              sharedAssetsTransferred: true,
              stats: {
                ...m.stats,
                commitment: Math.min(100, m.stats.commitment + spec.commitmentBonus),
                attachment: Math.min(100, m.stats.attachment + 20),
                trust: Math.min(100, m.stats.trust + 12),
                sympathy: Math.min(100, m.stats.sympathy + 12),
              },
              messages: [
                ...m.messages.slice(-40),
                {
                  id: `dmsg_wed_${Date.now().toString(36)}`,
                  sender: 'system' as const,
                  text: `💒 Wzięliście ${spec.label}! Jesteście teraz małżeństwem!`,
                  timeLabel,
                  date: save.currentDate,
                },
                {
                  id: `dmsg_wed_p_${Date.now().toString(36)}`,
                  sender: 'girl' as const,
                  text: 'To najszczęśliwszy dzień mojego życia! Od dziś wszystko jest wspólne ❤️💍',
                  timeLabel,
                  date: save.currentDate,
                },
              ],
            }
          : m
      ),
    },
  };

  const transfer = transferPartnerAssetsToPlayer(nextSave, profile);
  nextSave = transfer.nextState;

  return {
    nextState: nextSave,
    accepted: true,
    feedback: `💒 Gratulacje! Wzięliście ${spec.label} z ${profile.name}! ${transfer.summary}`,
  };
}

// ============================================================================
// PREGNANCY & RAISING CHILDREN
// ============================================================================

const BOY_NAMES = ['Leon', 'Antoni', 'Jan', 'Nikodem', 'Franciszek', 'Aleksander', 'Jakub', 'Mikołaj'];
const GIRL_NAMES = ['Zofia', 'Hanna', 'Maja', 'Zuzanna', 'Oliwia', 'Laura', 'Pola', 'Julia'];

export function getRandomChildName(gender: 'boy' | 'girl'): string {
  const pool = gender === 'boy' ? BOY_NAMES : GIRL_NAMES;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getChildAgeStageLabel(ageYears: number, ageMonths: number): string {
  const totalMonths = ageYears * 12 + ageMonths;
  if (totalMonths < 12) return `Niemowlę (${totalMonths} mies.)`;
  if (ageYears < 3) return `Maluch (${ageYears} l.)`;
  if (ageYears < 6) return `Przedszkolak (${ageYears} l.)`;
  if (ageYears < 13) return `Uczeń (${ageYears} l.)`;
  return `Nastolatek (${ageYears} l.)`;
}

export function tryForBaby(
  save: SaveGame,
  profile: DatingProfile
): { nextState: SaveGame; started: boolean; feedback: string } {
  const dp = save.datingPortal;
  const match = dp?.matches.find((m) => m.profileId === profile.id && !m.blocked);
  if (!dp || !match) {
    return { nextState: save, started: false, feedback: 'Brak aktywnej relacji.' };
  }
  const playerAge = getExactAge(save.birthDate, save.currentDate).years;
  if (playerAge < 18 || profile.age < 18) {
    return {
      nextState: save,
      started: false,
      feedback: 'Decyzja o dziecku dostępna jest wyłącznie dla pełnoletnich postaci (18+).',
    };
  }
  if (dp.pregnancy?.active) {
    return {
      nextState: save,
      started: false,
      feedback: `W Waszej rodzinie trwa już ciąża (${dp.pregnancy.week}/36 tydz. z ${dp.pregnancy.parentName}).`,
    };
  }
  if (
    match.stage !== 'relationship' &&
    match.stage !== 'cohabiting' &&
    match.stage !== 'engaged' &&
    match.stage !== 'married'
  ) {
    return {
      nextState: save,
      started: false,
      feedback: 'Najpierw musicie być w stałym związku, mieszkać razem lub wziąć ślub.',
    };
  }
  if (match.stats.trust < 65 || match.stats.commitment < 62 || match.stats.sympathy < 60) {
    return {
      nextState: save,
      started: false,
      feedback: `${profile.name}: „Bardzo Cię kocham, ale poczekajmy aż będziemy mieć jeszcze większe zaufanie (65) i zaangażowanie (62).”`,
    };
  }

  const babyGender: 'boy' | 'girl' = Math.random() < 0.5 ? 'boy' : 'girl';
  const pregnancy: DatingPregnancyState = {
    active: true,
    parentProfileId: profile.id,
    parentName: profile.name,
    startedDate: save.currentDate,
    week: 4,
    babyGender,
    doctorVisits: 0,
    lastCheckupDate: save.currentDate,
  };
  const timeLabel = formatGameTime(save.currentTimeMinutes);

  return {
    nextState: {
      ...save,
      happiness: Math.min(100, (save.happiness ?? 60) + 18),
      datingPortal: {
        ...dp,
        pregnancy,
        matches: dp.matches.map((m) =>
          m.profileId === profile.id
            ? {
                ...m,
                stats: {
                  ...m.stats,
                  commitment: Math.min(100, m.stats.commitment + 12),
                  attachment: Math.min(100, m.stats.attachment + 15),
                },
                messages: [
                  ...m.messages.slice(-40),
                  {
                    id: `dmsg_preg_${Date.now().toString(36)}`,
                    sender: 'system' as const,
                    text: `🍼 Wspaniała wiadomość! Ty i ${profile.name} spodziewacie się dziecka!`,
                    timeLabel,
                    date: save.currentDate,
                  },
                ],
              }
            : m
        ),
      },
    },
    started: true,
    feedback: `🍼 Wspaniała wiadomość! Ty i ${profile.name} spodziewacie się dziecka (4/36 tydz.)!`,
  };
}

export function advancePregnancyCheckup(
  save: SaveGame,
  weeksAdvance = 8
): { nextState: SaveGame; readyForBirth: boolean; feedback: string } {
  const dp = save.datingPortal;
  const preg = dp?.pregnancy;
  if (!dp || !preg || !preg.active) {
    return { nextState: save, readyForBirth: false, feedback: 'Brak aktywnej ciąży.' };
  }
  const cost = 250;
  const bank = save.bankBalance ?? 0;
  const cash = save.cashBalance ?? 0;
  const canPay = bank + cash >= cost;
  const fromBank = canPay ? Math.min(bank, cost) : 0;
  const fromCash = canPay ? Math.max(0, cost - fromBank) : 0;
  const nextWeek = Math.min(36, preg.week + weeksAdvance);
  const ready = nextWeek >= 36;

  return {
    nextState: {
      ...save,
      bankBalance: Math.round((bank - fromBank) * 100) / 100,
      cashBalance: Math.round((cash - fromCash) * 100) / 100,
      happiness: Math.min(100, (save.happiness ?? 60) + 6),
      datingPortal: {
        ...dp,
        pregnancy: {
          ...preg,
          week: nextWeek,
          doctorVisits: preg.doctorVisits + 1,
          lastCheckupDate: save.currentDate,
        },
      },
    },
    readyForBirth: ready,
    feedback: ready
      ? `🎉 To już 36. tydzień! Czas powitać ${preg.babyGender === 'boy' ? 'synka' : 'córeczkę'} na świecie — nadaj imię!`
      : `🩺 Badanie USG przebiegło świetnie — ciąża rozwija się prawidłowo (${nextWeek}/36 tydz., płeć: ${preg.babyGender === 'boy' ? 'chłopczyk' : 'dziewczynka'}).`,
  };
}

export function deliverBaby(
  save: SaveGame,
  chosenName?: string
): { nextState: SaveGame; child?: DatingChildRecord; feedback: string } {
  const dp = save.datingPortal;
  const preg = dp?.pregnancy;
  if (!dp || !preg || !preg.active) {
    return { nextState: save, feedback: 'Brak aktywnej ciąży.' };
  }
  const name = (chosenName || '').trim() || getRandomChildName(preg.babyGender);
  const child: DatingChildRecord = {
    id: `child_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: name.slice(0, 24),
    gender: preg.babyGender,
    birthDate: save.currentDate,
    parentProfileId: preg.parentProfileId,
    parentName: preg.parentName,
    ageYears: 0,
    ageMonths: 0,
    health: 96,
    happiness: 90,
    hunger: 80,
    bond: 85,
    education: 15,
    lastCareDate: save.currentDate,
    lastCareNote: 'Właśnie przyszło na świat!',
  };
  const existingChildren = Array.isArray(dp.children) ? dp.children : [];

  return {
    nextState: {
      ...save,
      happiness: Math.min(100, (save.happiness ?? 60) + 28),
      datingPortal: {
        ...dp,
        pregnancy: null,
        children: [...existingChildren, child],
      },
    },
    child,
    feedback: `🎉👶 Gratulacje! Na świat przyszło Wasze dziecko: ${child.name} (${
      child.gender === 'boy' ? 'chłopczyk' : 'dziewczynka'
    })!`,
  };
}

export interface ChildCareActionSpec {
  id: DatingChildCareActionId;
  label: string;
  emoji: string;
  costPln: number;
  durationMinutes: number;
  description: string;
}

export const DATING_CHILD_CARE_ACTIONS: readonly ChildCareActionSpec[] = [
  { id: 'feed', label: 'Nakarm dziecko', emoji: '🍼', costPln: 20, durationMinutes: 20, description: 'Syty, zdrowy posiłek / mleko.' },
  { id: 'hygiene', label: 'Kąpiel i przewinięcie', emoji: '🛁', costPln: 0, durationMinutes: 20, description: 'Czystość, higiena i spokojny sen.' },
  { id: 'play', label: 'Pobaw się razem', emoji: '🎲', costPln: 0, durationMinutes: 30, description: 'Śmiech, zabawa i budowanie więzi.' },
  { id: 'read_study', label: 'Poczytaj / Nauka', emoji: '📚', costPln: 0, durationMinutes: 30, description: 'Rozwój, bajki lub pomoc w lekcjach.' },
  { id: 'walk_park', label: 'Spacer / Plac zabaw', emoji: '🚶', costPln: 0, durationMinutes: 40, description: 'Świeże powietrze dla całej rodziny.' },
  { id: 'doctor', label: 'Wizyta u pediatry', emoji: '🩺', costPln: 180, durationMinutes: 45, description: 'Kontrola zdrowia i szczepienia.' },
  { id: 'buy_gift', label: 'Ubranka / Zabawka', emoji: '🎁', costPln: 150, durationMinutes: 20, description: 'Miły prezent i wielka radość.' },
  { id: 'celebrate_birthday', label: 'Urodziny (+1 rok)', emoji: '🎂', costPln: 250, durationMinutes: 90, description: 'Tort, prezenty i kolejny etap dorastania!' },
] as const;

export function performChildCareAction(
  save: SaveGame,
  childId: string,
  actionId: DatingChildCareActionId
): { nextState: SaveGame; feedback: string } {
  const dp = save.datingPortal;
  const children = Array.isArray(dp?.children) ? dp.children : [];
  const child = children.find((c) => c.id === childId);
  const spec = DATING_CHILD_CARE_ACTIONS.find((a) => a.id === actionId);
  if (!dp || !child || !spec) {
    return { nextState: save, feedback: 'Nie znaleziono dziecka.' };
  }

  const bank = save.bankBalance ?? 0;
  const cash = save.cashBalance ?? 0;
  if (spec.costPln > 0 && bank + cash < spec.costPln) {
    return {
      nextState: save,
      feedback: `Za mało środków na „${spec.label}” (koszt: ${formatPLN(spec.costPln)}).`,
    };
  }
  const fromBank = Math.min(bank, spec.costPln);
  const fromCash = Math.max(0, spec.costPln - fromBank);

  let nextChild = { ...child };
  let note = '';
  switch (actionId) {
    case 'feed':
      nextChild.hunger = Math.min(100, child.hunger + 38);
      nextChild.health = Math.min(100, child.health + 6);
      note = `${child.name} zjadło ze smakiem i jest najedzone!`;
      break;
    case 'hygiene':
      nextChild.health = Math.min(100, child.health + 10);
      nextChild.happiness = Math.min(100, child.happiness + 8);
      note = `${child.name} jest czyste, pachnące i zadowolone.`;
      break;
    case 'play':
      nextChild.happiness = Math.min(100, child.happiness + 18);
      nextChild.bond = Math.min(100, child.bond + 12);
      nextChild.hunger = Math.max(0, child.hunger - 6);
      note = `Spędziliście super czas na zabawie z ${child.name}!`;
      break;
    case 'read_study':
      nextChild.education = Math.min(100, child.education + 14);
      nextChild.bond = Math.min(100, child.bond + 8);
      note = `${child.name} robi świetne postępy w rozwoju i nauce!`;
      break;
    case 'walk_park':
      nextChild.happiness = Math.min(100, child.happiness + 15);
      nextChild.health = Math.min(100, child.health + 8);
      nextChild.bond = Math.min(100, child.bond + 10);
      note = `Rodzinny spacer w parku bardzo ucieszył ${child.name}.`;
      break;
    case 'doctor':
      nextChild.health = 100;
      note = `Pediatra potwierdził, że ${child.name} jest okazem zdrowia!`;
      break;
    case 'buy_gift':
      nextChild.happiness = Math.min(100, child.happiness + 24);
      nextChild.bond = Math.min(100, child.bond + 14);
      note = `${child.name} nie może przestać uśmiechać się na widok prezentu!`;
      break;
    case 'celebrate_birthday':
      nextChild.ageYears = Math.min(17, child.ageYears + 1);
      nextChild.ageMonths = 0;
      nextChild.happiness = 100;
      nextChild.bond = Math.min(100, child.bond + 16);
      note = `🎂 Wszystkiego najlepszego! ${child.name} ma teraz ${nextChild.ageYears} ${
        nextChild.ageYears === 1 ? 'rok' : nextChild.ageYears < 5 ? 'lata' : 'lat'
      }!`;
      break;
  }
  nextChild.lastCareDate = save.currentDate;
  nextChild.lastCareNote = note;

  return {
    nextState: {
      ...save,
      currentTimeMinutes: (save.currentTimeMinutes + spec.durationMinutes) % 1440,
      bankBalance: Math.round((bank - fromBank) * 100) / 100,
      cashBalance: Math.round((cash - fromCash) * 100) / 100,
      happiness: Math.min(100, (save.happiness ?? 60) + (actionId === 'celebrate_birthday' ? 15 : 5)),
      stress: Math.max(0, (save.stress ?? 20) - (actionId === 'walk_park' || actionId === 'play' ? 7 : 3)),
      datingPortal: {
        ...dp,
        children: children.map((c) => (c.id === childId ? nextChild : c)),
      },
    },
    feedback: note,
  };
}
