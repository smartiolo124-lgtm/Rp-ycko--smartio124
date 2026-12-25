import {
  BMW_CATALOG,
  BMW_MODELS,
  RENAULT_CATALOG,
  RENAULT_MODELS,
  VOLKSWAGEN_CATALOG,
  VW_MODELS,
} from './carsBrandsExtra';
import { PORSCHE_CATALOG, PORSCHE_MODELS } from './carsPorsche';
import { FERRARI_CATALOG, FERRARI_MODELS } from './carsFerrari';
import { LAMBORGHINI_CATALOG, LAMBORGHINI_MODELS } from './carsLamborghini';
import { MASERATI_CATALOG, MASERATI_MODELS } from './carsMaserati';
import { TOYOTA_CATALOG, TOYOTA_MODELS } from './carsToyota';
import { ROLLS_ROYCE_CATALOG, ROLLS_ROYCE_MODELS } from './carsRollsRoyce';
import {
  KIA_CATALOG,
  KIA_MODELS,
  MAN_CATALOG,
  MAN_MODELS,
  MAXUS_CATALOG,
  MAXUS_MODELS,
} from './carsCommercialVans';
import type {
  PlayerCarRentalOfferConfig,
  ActiveCarRentalOut,
} from './p2pCarRentalTypes';
import type {
  AccidentHistoryType,
  FuelType,
  MechanicReportData,
  UsedCarTier,
  VehicleConditionGrade,
  VehicleFault,
  VehicleOriginType,
  VinReportData,
} from './usedCars';
import { generateRealisticUsedMarket } from './usedCars';
import {
  resolveVehiclePhysicsSpec,
  type EngineAspirationType,
  type VehiclePhysicsInput,
} from './vehiclePhysics';

export type CarBodyType = 'hatchback' | 'sedan' | 'coupe' | 'suv' | 'supercar' | 'boxy_suv';
export type CarScenery = 'showroom' | 'garage' | 'driveway' | 'parking' | 'street';
export type CarWheelSpokeStyle = 'classic' | 'sport' | 'mesh' | 'motorsport' | 'multispoke' | 'chrome';
export type CarModelSeries = 'standard' | 'sport' | 'performance' | 'luxury' | 'utility';
export type CarWheelSizeInch = 16 | 17 | 18 | 19 | 20 | 21 | 22;
export type ShowroomBrandName =
  | 'Audi'
  | 'Mercedes-Benz'
  | 'BMW'
  | 'Volkswagen'
  | 'Renault'
  | 'Porsche'
  | 'Ferrari'
  | 'Lamborghini'
  | 'Maserati'
  | 'Toyota'
  | 'Rolls-Royce'
  | 'MAN'
  | 'Kia'
  | 'Maxus';

export interface Car2DWheelCoord {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  tiltDeg: number;
}

export interface Car2DSpriteSpec {
  spriteId: string;
  label: string;
  sheetUrl: string;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  frontWheel: Car2DWheelCoord;
  rearWheel: Car2DWheelCoord;
  grilleBadge: { x: number; y: number };
  windowZone: { xMin: number; xMax: number; yMin: number; yMax: number };
}

export const CAR_2D_SPRITES: Record<string, Car2DSpriteSpec> = {};

export interface BrandPaintOption {
  id: string;
  name: string;
  hex: string;
  metalness: number;
  roughness: number;
  price: number;
  isMatte?: boolean;
  allowCustomHue?: boolean;
}

export interface BrandWheelSizeOption {
  sizeInch: CarWheelSizeInch;
  label: string;
  price: number;
}

export interface BrandWheelPatternOption {
  id: string;
  name: string;
  spokeStyle: CarWheelSpokeStyle;
  price: number;
}

export interface BrandWheelFinishOption {
  id: string;
  name: string;
  hex: string;
  price: number;
  isSportAccent?: boolean;
}

export interface BrandUpholsteryOption {
  id: string;
  name: string;
  hex: string;
  accentHex: string;
  material: 'cloth' | 'eco_leather' | 'leather' | 'alcantara' | 'exclusive';
  price: number;
  allowCustomColor?: boolean;
}

export interface BrandExtraOption {
  id: string;
  name: string;
  price: number;
  category: 'inlay' | 'interior' | 'exterior' | 'tech' | 'comfort' | 'ev' | 'utility' | 'service';
  exclusiveGroup?: string;
}

export interface BrandCatalogConfig {
  brand: string;
  paints: BrandPaintOption[];
  wheelSizes: BrandWheelSizeOption[];
  wheelPatterns: BrandWheelPatternOption[];
  wheelFinishes: BrandWheelFinishOption[];
  upholsteries: BrandUpholsteryOption[];
  extras: BrandExtraOption[];
  extrasSectionTitle: string;
  evSectionTitle?: string;
  utilitySectionTitle?: string;
  serviceSectionTitle?: string;
}

export interface CargoBodyVariantSpec {
  id: string;
  label: string;
  cargoLengthM?: number;
  cargoWidthM?: number;
  cargoHeightM?: number;
  fallbackVolumeM3?: number;
  catalogVolumeNote?: string;
  approximate?: boolean;
  priceDelta: number;
  gvwKg: number;
  payloadKg: number;
}

export function computeCargoVolumeM3(
  lengthM?: number,
  widthM?: number,
  heightM?: number,
  fallbackVolumeM3?: number
): number | undefined {
  if (
    typeof lengthM === 'number' &&
    lengthM > 0 &&
    typeof widthM === 'number' &&
    widthM > 0 &&
    typeof heightM === 'number' &&
    heightM > 0
  ) {
    return Math.round(lengthM * widthM * heightM * 100) / 100;
  }
  if (typeof fallbackVolumeM3 === 'number' && fallbackVolumeM3 > 0) {
    return Math.round(fallbackVolumeM3 * 100) / 100;
  }
  return undefined;
}

export function formatCargoDimensionsLabel(opts: {
  cargoLengthM?: number;
  cargoWidthM?: number;
  cargoHeightM?: number;
  cargoSpecsApproximate?: boolean;
}): string {
  const { cargoLengthM, cargoWidthM, cargoHeightM, cargoSpecsApproximate } = opts;
  if (
    typeof cargoLengthM === 'number' &&
    typeof cargoWidthM === 'number' &&
    typeof cargoHeightM === 'number'
  ) {
    const prefix = cargoSpecsApproximate ? 'ok. ' : '';
    return `${prefix}${cargoLengthM.toFixed(2).replace('.', ',')} × ${cargoWidthM
      .toFixed(2)
      .replace('.', ',')} × ${cargoHeightM.toFixed(2).replace('.', ',')} m`;
  }
  return 'Wymiary przybliżone (brak dokładnych D × S × W)';
}

export interface CarModelSpec {
  id: string;
  brand: ShowroomBrandName;
  series: CarModelSeries;
  seriesLabel: string;
  model: string;
  segment: string;
  powertrain: string;
  fuelType?: FuelType;
  displacementCc?: number;
  torqueNm?: number;
  massKg?: number;
  gearbox?: string;
  topSpeedKmh?: number;
  redlineRpm?: number;
  aspiration?: EngineAspirationType;
  drive: 'FWD' | 'RWD' | 'AWD';
  bodyType: CarBodyType;
  basePrice: number;
  priceSuffix?: string;
  priceLabel?: string;
  baseHp: number;
  monthlyUpkeep: number;
  trimLabels: [string, string, string, string];
  description: string;
  isDeliveryVan?: boolean;
  isPassengerVariant?: boolean;
  cargoSpecsApproximate?: boolean;
  gvwKg?: number;
  payloadKg?: number;
  cargoBodyVariants?: CargoBodyVariantSpec[];
  allowedWheelSizes: CarWheelSizeInch[];
  allowedWheelPatterns: string[];
  allowedWheelFinishes: string[];
  allowedUpholsteryIds: string[];
  allowedExtraIds: string[];
}

export function formatShowroomModelBasePrice(
  model: Pick<CarModelSpec, 'basePrice' | 'priceSuffix' | 'priceLabel'>,
  formatFn: (val: number) => string,
  withOdPrefix = true
): string {
  if (model.priceLabel) return model.priceLabel;
  const formatted = formatFn(model.basePrice);
  const withSuffix = model.priceSuffix ? `${formatted} ${model.priceSuffix}` : formatted;
  return withOdPrefix ? `od ${withSuffix}` : withSuffix;
}

export type SafetyPackageId = 'safety_city' | 'safety_highway' | 'safety_night';

export interface SafetySystemSpec {
  code: string;
  name: string;
  included?: boolean;
}

export interface SafetyPackageSpec {
  id: SafetyPackageId;
  name: string;
  shortName: string;
  price: number;
  systems: SafetySystemSpec[];
}

export const STANDARD_GSR2_SAFETY_SYSTEMS: SafetySystemSpec[] = [
  { code: 'AEB', name: 'Autonomiczne hamowanie awaryjne (pojazdy, piesi, rowerzyści)', included: true },
  { code: 'FCW', name: 'Ostrzeganie przed kolizją czołową', included: true },
  { code: 'LKA', name: 'Aktywny asystent utrzymania pasa ruchu', included: true },
  { code: 'ISA', name: 'Inteligentny asystent prędkości', included: true },
  { code: 'TSR', name: 'System rozpoznawania znaków drogowych', included: true },
  { code: 'DDAW', name: 'System wykrywania zmęczenia i rozproszenia kierowcy', included: true },
  { code: 'ABS_ESC', name: 'ABS + EBD + ESP/ESC + kontrola trakcji', included: true },
  { code: 'ECALL', name: 'Automatyczne powiadamianie ratunkowe eCall 112', included: true },
  { code: 'TPMS', name: 'System monitorowania ciśnienia w oponach', included: true },
  { code: 'EDR', name: 'Rejestrator danych zdarzeń (czarna skrzynka)', included: true },
  { code: 'AIRBAGS_7', name: 'Komplet 7 poduszek powietrznych (w tym centralna)', included: true },
];

export const OPTIONAL_SAFETY_PACKAGES: SafetyPackageSpec[] = [
  {
    id: 'safety_city',
    name: 'Pakiet Bezpieczeństwa Miejskiego',
    shortName: 'Pakiet Miejski (BSM + 360°)',
    price: 3500,
    systems: [
      { code: 'BSM', name: 'Monitorowanie martwego pola w lusterkach' },
      { code: 'RCTA', name: 'Ostrzeganie o ruchu poprzecznym z tyłu z hamowaniem' },
      { code: 'EXIT_WARN', name: 'Ostrzeganie przed otwarciem drzwi (Exit Warning)' },
      { code: 'CAM_360', name: 'System kamer 360° + czujniki parkowania przód/tył' },
    ],
  },
  {
    id: 'safety_highway',
    name: 'Pakiet Asystentów Autostradowych (ADAS Pro)',
    shortName: 'Pakiet ADAS Pro (ACC + LCA)',
    price: 5900,
    systems: [
      { code: 'ACC', name: 'Aktywny tempomat z funkcją Stop & Go' },
      { code: 'HIGHWAY_ASSIST', name: 'Półautonomiczna jazda autostradowa i w korku' },
      { code: 'LCA', name: 'Asystent zmiany pasa ruchu' },
      { code: 'EVASIVE_STEER', name: 'Asystent nagłego omijania przeszkód (Evasive Steering Assist)' },
    ],
  },
  {
    id: 'safety_night',
    name: 'Pakiet Nocny: Matrix LED + Night Vision',
    shortName: 'Pakiet Nocny (Matrix LED + IR)',
    price: 8900,
    systems: [
      { code: 'MATRIX_LED', name: 'Reflektory matrycowe Matrix LED / Digital Light' },
      { code: 'NIGHT_VISION', name: 'Kamera termowizyjna Night Vision (wykrywanie zwierząt i pieszych w nocy)' },
      { code: 'PRE_SAFE', name: 'System ochrony przedzderzeniowej Pre-Safe' },
    ],
  },
];

export interface SavedModelDraftConfig {
  paintId: string;
  customPaintHue?: number;
  wheelSizeInch: CarWheelSizeInch;
  wheelPatternId: string;
  wheelFinishId: string;
  customWheelHex?: string;
  customCaliperHex?: string;
  upholsteryId: string;
  customUpholsteryHex?: string;
  customInteriorAccentHex?: string;
  underDashBackdropId?: string;
  extraIds: string[];
  safetyPackageIds?: SafetyPackageId[];
  cargoVariantIndex?: number;
}

export interface CarPriceBreakdown {
  basePrice: number;
  paintPrice: number;
  wheelSizePrice: number;
  wheelPatternPrice: number;
  wheelFinishPrice: number;
  upholsteryPrice: number;
  underDashBackdropPrice?: number;
  extrasPrice: number;
  safetyPackagesPrice: number;
  totalPrice: number;
}

export type AcInsuranceTier = 'standard' | 'comfort_plus' | 'vip_all_risk';
export type CarSpoilerStyle = 'none' | 'lip' | 'sport' | 'gt_wing';
export type CarExhaustStyle =
  | 'stock'
  | 'sport_muffler'
  | 'tips'
  | 'sport'
  | 'performance'
  | 'titanium_quad';
export type CarWindowTintPct = 0 | 35 | 65 | 90;

export interface CarWarrantyState {
  brand: string;
  programName: string;
  standardYears: number;
  standardKmLimit: number | null; // null = bez limitu km
  standardExpiresDate: string;
  freeServiceYears?: number; // e.g., Ferrari 7 lat darmowego serwisu
  freeServiceExpiresDate?: string;
  extendedProgramName: string;
  maxExtensionYears: number;
  maxExtensionKmLimit: number | null;
  extendedUntilYears: number;
  extendedExpiresDate: string;
  extendedKmLimit: number | null;
  totalExtensionPaidPln: number;
  toyotaRelaxLastInspectionDate?: string;
  hybridBatteryYearsLimit?: number;
}

export interface CarConfiguration {
  brand: string;
  modelId: string;
  modelName: string;
  generation?: string;
  photoUrl?: string;
  bodyType: CarBodyType;
  trimLevel: 0 | 1 | 2 | 3;
  trimName: string;
  engineId: string;
  engineLabel: string;
  drive: 'FWD' | 'RWD' | 'AWD';
  hp: number;
  baseStockHp?: number;
  chipTuningStage?: 0 | 1 | 2 | 3;
  paintId: string;
  paintName?: string;
  paintHex: string;
  paintMetalness: number;
  paintRoughness: number;
  isMattePaint?: boolean;
  wheelId: string;
  wheelName?: string;
  wheelSizeInch?: number;
  wheelPatternId?: string;
  wheelPatternName?: string;
  wheelFinishId?: string;
  wheelFinishName?: string;
  wheelHex: string;
  wheelStyle: CarWheelSpokeStyle;
  blackPack: boolean;
  caliperId: string;
  caliperHex: string;
  interiorId: string;
  interiorName?: string;
  interiorHex: string;
  interiorAccentHex: string;
  interiorMaterial?: 'cloth' | 'eco_leather' | 'leather' | 'alcantara' | 'exclusive';
  underDashBackdropId?: string;
  underDashBackdropName?: string;
  underDashBackdropHex?: string;
  extraIds?: string[];
  extraNames?: string[];
  safetyPackageIds?: SafetyPackageId[];
  safetyPackageNames?: string[];
  standardSafetyCodes?: string[];
  fuelType?: FuelType;
  displacementCc?: number;
  torqueNm?: number;
  massKg?: number;
  gearbox?: string;
  topSpeedKmh?: number;
  redlineRpm?: number;
  aspiration?: EngineAspirationType;
  isDeliveryVan?: boolean;
  isPassengerVariant?: boolean;
  cargoVariant?: string;
  cargoLengthM?: number;
  cargoWidthM?: number;
  cargoHeightM?: number;
  cargoVolumeM3?: number;
  cargoSpecsApproximate?: boolean;
  cargoCatalogVolumeNote?: string;
  gvwKg?: number;
  payloadKg?: number;
  isTruckCatC?: boolean;
  requiredLicenseCategory?: 'C' | 'CE';
  hasTrailer?: boolean;
  truckBodyTypeLabel?: string;
  wheelbaseLabel?: string;
  isLowered?: boolean;
  windowTintPct?: CarWindowTintPct;
  spoilerStyle?: CarSpoilerStyle;
  exhaustStyle?: CarExhaustStyle;
  aeroBodyKit?: boolean;
  installedModIds?: string[];
  colorHue?: number;
  wheelType?: string;
  package?: 'standard' | 'sport' | 'performance';
  customPaintFinish?: 'standard' | 'metallic' | 'pearl' | 'matte';
  driveDisplay?: 'FWD' | 'RWD' | 'AWD' | '4x4';
  exhaustLabel?: string;
}

export interface IdlingShopTheftOrigin {
  spotId?: string;
  buildingName: string;
  driverName: string;
  modelId: string;
  brand: string;
  modelName: string;
  plateNumber: string;
  year: number;
  marketValue: number;
  paintHex: string;
  carClass: 'compact' | 'sedan' | 'suv' | 'sport';
  vehicleKind?: 'car' | 'suv' | 'sport' | 'van' | 'semi_truck' | 'bus' | 'motorcycle' | 'police' | 'municipal';
  length: number;
  width: number;
  originX: number;
  originY: number;
  originAngle: number;
  previousSelectedCarId: string | null;
  previousParkedVehiclePos: { x: number; y: number; angle: number } | null;
  previousRecentCrimeInStolenOrLoot: boolean;
  stolenRecordId: string;
  robberyRecordId: string;
  eventId: string;
  reportedOnEntry: boolean;
  entryCaseNumber?: string;
  entryWantedDelta?: number;
  ownerNoticeDelayMinutes?: number;
  ownerNoticeDueTotalMinutes?: number;
  ownerNoticeDueClock?: string;
  ownerNoticeTriggered?: boolean;
  wasDaylightOnTheft?: boolean;
  witnessesOnTheft?: number;
}

export interface OwnedCar {
  id: string;
  config: CarConfiguration;
  year: number;
  mileageKm: number;
  purchasePrice: number;
  currentValue: number;
  monthlyUpkeep: number;
  acquiredDate: string;
  source: 'showroom' | 'olx' | 'komis';
  scenery: CarScenery;
  plateNumber: string;
  purchasedPaymentMethod?: 'cash' | 'bank';
  // Extended realistic used-car fields
  tier?: UsedCarTier;
  fuelType?: FuelType;
  gearbox?: string;
  technicalCondition?: VehicleConditionGrade;
  visualCondition?: VehicleConditionGrade;
  ownersCount?: number;
  accidentHistory?: AccidentHistoryType;
  origin?: VehicleOriginType;
  equipment?: string[];
  vin?: string;
  faults?: VehicleFault[];
  estimatedRepairCost?: number;
  maxModelPrice?: number;
  linkedLoanId?: string;
  // Live 2D driving mechanics
  fuelPct?: number; // 0..100
  fuelQuality?: 'standard' | 'premium'; // Standard (EFECTA 95 / ON) vs Premium (VERVA 98 / Ultimate)
  techPct?: number; // 0..100
  cleanlinessPct?: number; // 0..100 (czystość nadwozia i wnętrza)
  carMeetAppeal?: number; // 0..35 premia Atrakcyjności Zlotowej zdobyta podczas jazdy sportowym autem
  doorsCount?: number; // liczba drzwi (np. 2, 3, 4, 5)
  seatsCount?: number; // liczba miejsc siedzących (np. 2, 4, 5, 7, 9)
  isStolenUnregistered?: boolean;
  stolenFromDriverName?: string;
  stolenReportedToPolice?: boolean;
  stolenCarSearched?: boolean;
  stolenSearchSummary?: string;
  stolenSearchCashFound?: number;
  stolenSearchHasDocs?: boolean;
  idlingShopTheftOrigin?: IdlingShopTheftOrigin;
  engineLeftRunning?: boolean;
  // Mandatory OC + Technical Inspection (Przegląd techniczny) & AC Insurance
  ocPolicyActive?: boolean;
  ocPaidUntilDate?: string;
  inspectionValidUntilDate?: string;
  acPolicyActive?: boolean;
  acPaidUntilDate?: string;
  acMonthlyPremium?: number;
  acAutoRenew?: boolean;
  acTier?: AcInsuranceTier;
  unlockedUnderDashBackdropIds?: string[];
  // Leasing / Financing metadata
  financingType?: 'cash' | 'credit' | 'leasing';
  creditDownPaymentPct?: number;
  creditApr?: number;
  leasingMonthly?: number;
  leasingMonthsLeft?: number;
  leasingTotalMonths?: number;
  leasingBuyoutPrice?: number;
  leasingNextDueDate?: string;
  leasingInitialPct?: number;
  leasingInterestPct?: number;
  leasingMissedPayments?: number;
  leasingPenaltyAccrued?: number;
  immobilizedForNonPayment?: boolean;
  immobilizedReason?: string;
  repossessedByLessor?: boolean;
  repossessedDate?: string;
  // Factory & Extended Warranty
  warranty?: CarWarrantyState;
  hasReplacementCar?: boolean;
  // Police confiscation / forfeiture for DUI
  confiscatedByPolice?: boolean;
  confiscatedDate?: string;
  confiscatedReason?: string;
  confiscatedPromile?: number;
  // Physical cash hidden in glovebox / trunk stash (up to 100 000 PLN)
  stashedCash?: number;
  // Borrowed family car metadata
  isFamilyLoaner?: boolean;
  parentsVehicleId?: string;
  familyLoanerDueDate?: string;
  familyLoanerLender?: 'Mama' | 'Tata' | 'Rodzice';
  // Rented vehicle metadata
  isRental?: boolean;
  rentalContractId?: string;
  rentalEndDate?: string;
  rentalPortalName?: string;
  // Partner / spouse shared vehicle metadata (requires partner consent to sell)
  sharedPartnerProfileId?: string;
  sharedPartnerName?: string;
  partnerSaleApproved?: boolean;
  partnerAssetLabel?: string;
  // Outbound P2P Rental (wynajem własnego auta innym kierowcom)
  p2pRentalOffer?: PlayerCarRentalOfferConfig;
  activeP2PRental?: ActiveCarRentalOut;
  // Off-city Race Track flags (insurance does NOT apply to track damage)
  isTrackRentalCar?: boolean;
  hasTrackUninsuredDamage?: boolean;
  trackUninsuredDamageCostPln?: number;
  // Commercial delivery van technical specs
  isDeliveryVan?: boolean;
  isPassengerVariant?: boolean;
  displacementCc?: number;
  gvwKg?: number;
  payloadKg?: number;
  cargoVolumeM3?: number;
  cargoLengthM?: number;
  cargoWidthM?: number;
  cargoHeightM?: number;
  cargoSpecsApproximate?: boolean;
  cargoCatalogVolumeNote?: string;
  cargoVariant?: string;
  isTruckCatC?: boolean;
  isSoloRigidTruck?: boolean;
  requiredLicenseCategory?: 'C' | 'CE';
  hasTrailer?: boolean;
  truckBodyTypeLabel?: string;
  wheelbaseLabel?: string;
  linkedTruckUid?: string;
  motoSpec?: import('./types').OwnedMotoMetadata;
  keyProfile?: import('./carKeys').CarKeyProfile;
  damageState?: import('./roadAccidentSystem').VehicleDamageState;
  copartImport?: {
    lotNumber: string;
    orderId: string;
    status: 'awaiting_import' | 'delivered';
    runAndDrive: boolean;
    titleDoc: string;
    usaLocation: string;
    srsSummary: string;
    damageSummary: string;
  };
  parkedInGarageId?: string | null;
  garageTuning?: import('./garageWorkshopSystem').VehicleGarageTuningSummary;
  // Theft status, trunk item storage, alarm & parking security metadata
  vehicleStatus?: 'active' | 'skradziony';
  stolenDate?: string;
  stolenTimeMinutes?: number;
  stolenLocation?: string;
  stolenReportedDate?: string;
  stolenWasLocked?: boolean;
  lastContentsTheft?: {
    date: string;
    timeMinutes: number;
    location: string;
    stolenCashPln: number;
    stolenItemsSummary: string;
    stolenItemsCount: number;
    wasLocked: boolean;
  };
  trunkItems?: import('./types').BackpackItemStack[];
  hasAlarm?: boolean;
  alarmArmed?: boolean;
  hasImmobilizer?: boolean;
  parkedAtZoneLabel?: string;
  parkedHasCctv?: boolean;
  parkedWellLit?: boolean;
  parkedPedestrianTraffic?: 'low' | 'medium' | 'high';
  parkedSinceDate?: string;
  parkedSinceTotalMinutes?: number;
  parkedPos?: import('./types').LiveVehiclePosition | null;
  keyStoredAtHome?: boolean;
  // Drift & Traffic Police Technical / Registration Status
  awdDisconnected?: boolean;
  tireHealthPct?: number;
  registrationDetained?: boolean;
  registrationDetainedReason?: string;
  registrationDetainedDate?: string;
  drivingProhibited?: boolean;
  // Universal Configurator persistent per-vehicle records
  factorySystemIds?: string[];
  installedSystemIds?: string[];
  driveDisplay?: 'FWD' | 'RWD' | 'AWD' | '4x4';
  insuranceAddons?: {
    oc?: { active: boolean; insurer: string; paidUntilDate: string; annualPrice: number; periodMonths: 1 | 12 };
    assistance?: { active: boolean; insurer: string; paidUntilDate: string; annualPrice: number; periodMonths: 1 | 12 };
    nnw?: { active: boolean; insurer: string; paidUntilDate: string; annualPrice: number; periodMonths: 1 | 12 };
    extended?: { active: boolean; insurer: string; paidUntilDate: string; annualPrice: number; periodMonths: 1 | 12 };
  };
  pendingRetrofits?: Array<{
    id: string;
    label: string;
    category: 'paint' | 'wheels' | 'engine' | 'drive' | 'exhaust' | 'system' | 'interior';
    costPln: number;
    laborCostPln: number;
    remainingMinutes: number;
    totalMinutes: number;
    startedDate: string;
    patch: Partial<CarConfiguration> & {
      installedSystemIdsAdd?: string[];
      fuelType?: FuelType;
      gearbox?: string;
      displacementCc?: number;
      driveDisplay?: 'FWD' | 'RWD' | 'AWD' | '4x4';
      monthlyUpkeepDelta?: number;
      valueDelta?: number;
    };
  }>;
  drivingProhibitedReason?: string;
}

export interface CarAdasCapabilities {
  hasGsr2Standard: boolean;
  hasIsaTsr: boolean;
  hasFcw: boolean;
  hasLaneAssist: boolean;
  hasDriverAttentionAlert: boolean;
  hasEmergencyPullOver: boolean;
  hasAebBraking: boolean;
  hasAutoLights: boolean;
  hasAbsEsc: boolean;
  hasEcall112: boolean;
  hasTpms: boolean;
  hasEdr: boolean;
  hasAirbags7: boolean;
  // Optional Safety Packages
  hasCitySafetyPkg: boolean;
  hasBsm: boolean;
  hasRcta: boolean;
  hasExitWarn: boolean;
  hasCam360: boolean;
  hasHighwayAdasPkg: boolean;
  hasAccStopGo: boolean;
  hasHighwayAssist: boolean;
  hasLca: boolean;
  hasEvasiveSteer: boolean;
  hasNightSafetyPkg: boolean;
  hasMatrixLed: boolean;
  hasNightVision: boolean;
  hasPreSafe: boolean;
  isModernVehicle: boolean;
  summaryLabel: string;
  featuresList: string[];
  standardSystems: SafetySystemSpec[];
  installedSafetyPackages: SafetyPackageSpec[];
  missingSafetyPackages: SafetyPackageSpec[];
}

export type OlxSellerPaymentMethod = 'cash_only' | 'bank_transfer' | 'card';

export interface OlxCarListing {
  id: string;
  config: CarConfiguration;
  year: number;
  mileageKm: number;
  condition: 'Idealny' | 'Bardzo dobry' | 'Dobry' | 'Do drobnych poprawek';
  serviceHistory: string;
  city: string;
  sellerName: string;
  sellerPhone: string;
  sellerPaymentMethod?: OlxSellerPaymentMethod;
  originalPrice: number;
  currentPrice: number;
  minAcceptablePrice: number;
  description: string;
  monthlyUpkeep: number;
  postedDate: string;
  isPlayerListing?: boolean;
  playerCarId?: string;
  // Extended realistic used-car market fields
  usedModelId?: string;
  tier?: UsedCarTier;
  generation?: string;
  photoUrl?: string;
  displacementCc?: number;
  fuelType?: FuelType;
  gearbox?: string;
  bodyColor?: string;
  bodyColorHex?: string;
  equipment?: string[];
  technicalCondition?: VehicleConditionGrade;
  visualCondition?: VehicleConditionGrade;
  ownersCount?: number;
  accidentHistory?: AccidentHistoryType;
  origin?: VehicleOriginType;
  vin?: string;
  vinCheckPrice?: number;
  mechanicCheckPrice?: number;
  vinChecked?: boolean;
  mechanicInspected?: boolean;
  vinReport?: VinReportData;
  mechanicReport?: MechanicReportData;
  // Commercial delivery van technical specs
  isDeliveryVan?: boolean;
  isPassengerVariant?: boolean;
  gvwKg?: number;
  payloadKg?: number;
  cargoVolumeM3?: number;
  cargoLengthM?: number;
  cargoWidthM?: number;
  cargoHeightM?: number;
  cargoSpecsApproximate?: boolean;
  cargoCatalogVolumeNote?: string;
  cargoVariant?: string;
  isTruckCatC?: boolean;
  requiredLicenseCategory?: 'C' | 'CE';
  hasTrailer?: boolean;
  truckBodyTypeLabel?: string;
  wheelbaseLabel?: string;
}

/**
 * Resolves the seller's required payment method for an OLX listing.
 * ~80% prefer physical cash, ~12% accept 100% bank transfer, ~8% accept card.
 */
export function resolveOlxSellerPaymentMethod(
  listing: Pick<OlxCarListing, 'id' | 'sellerPaymentMethod'>
): OlxSellerPaymentMethod {
  if (
    listing.sellerPaymentMethod === 'cash_only' ||
    listing.sellerPaymentMethod === 'bank_transfer' ||
    listing.sellerPaymentMethod === 'card'
  ) {
    return listing.sellerPaymentMethod;
  }
  let hash = 0;
  for (let i = 0; i < listing.id.length; i += 1) {
    hash = (hash * 31 + listing.id.charCodeAt(i)) % 1000;
  }
  const bucket = Math.abs(hash) % 100;
  if (bucket < 80) return 'cash_only';
  if (bucket < 92) return 'bank_transfer';
  return 'card';
}

export function getOlxSellerPaymentBadge(method: OlxSellerPaymentMethod): {
  label: string;
  shortLabel: string;
  buyVerb: string;
  isCash: boolean;
} {
  if (method === 'bank_transfer') {
    return {
      label: 'Forma płatności sprzedającego: 100% przelew (mBank)',
      shortLabel: 'Przelew 100%',
      buyVerb: 'KUP PRZELEWEM',
      isCash: false,
    };
  }
  if (method === 'card') {
    return {
      label: 'Forma płatności sprzedającego: karta płatnicza (mBank)',
      shortLabel: 'Karta',
      buyVerb: 'KUP KARTĄ',
      isCash: false,
    };
  }
  return {
    label: 'Forma płatności sprzedającego: wyłącznie gotówka fizyczna',
    shortLabel: 'Gotówka',
    buyVerb: 'KUP GOTÓWKĄ',
    isCash: true,
  };
}

// ============================================================================
// 1. AUDI — EXACT CONFIGURATOR PRICING CATALOG
// ============================================================================
export const AUDI_CATALOG: BrandCatalogConfig = {
  brand: 'Audi',
  paints: [
    { id: 'audi_white', name: 'Biały standardowy', hex: '#f4f5f7', metalness: 0.2, roughness: 0.22, price: 0 },
    { id: 'audi_black', name: 'Czarny metalik', hex: '#14171d', metalness: 0.78, roughness: 0.2, price: 3790 },
    { id: 'audi_red', name: 'Czerwony metalik', hex: '#c8102e', metalness: 0.72, roughness: 0.2, price: 3790 },
    { id: 'audi_blue', name: 'Niebieski metalik', hex: '#1d4ed8', metalness: 0.76, roughness: 0.2, price: 3790 },
    { id: 'audi_grey', name: 'Szary metalik', hex: '#646d78', metalness: 0.7, roughness: 0.22, price: 3790 },
    { id: 'audi_silver', name: 'Srebrny metalik', hex: '#c4cbd4', metalness: 0.85, roughness: 0.18, price: 3790 },
    { id: 'audi_daytona', name: 'Szary Daytona perłowy', hex: '#4b525c', metalness: 0.82, roughness: 0.2, price: 3790 },
    { id: 'audi_ascari', name: 'Niebieski Ascari metalik', hex: '#0a4da2', metalness: 0.84, roughness: 0.18, price: 5190 },
    { id: 'audi_excl_special', name: 'Audi exclusive – specjalny lakier', hex: '#14532d', metalness: 0.82, roughness: 0.18, price: 20240, allowCustomHue: true },
    { id: 'audi_excl_matte', name: 'Audi exclusive – lakier matowy', hex: '#334155', metalness: 0.45, roughness: 0.62, price: 28540, isMatte: true, allowCustomHue: true },
  ],
  wheelSizes: [
    { sizeInch: 18, label: '18 cali', price: 0 },
    { sizeInch: 19, label: '19 cali', price: 2500 },
    { sizeInch: 20, label: '20 cali', price: 4000 },
    { sizeInch: 21, label: '21 cali', price: 6000 },
    { sizeInch: 22, label: '22 cale', price: 8000 },
  ],
  wheelPatterns: [
    { id: 'audi_aero', name: '5-ramienne Aero', spokeStyle: 'classic', price: 0 },
    { id: 'audi_yspoke', name: '5-ramienne Y-Spoke', spokeStyle: 'mesh', price: 0 },
    { id: 'audi_turbine', name: 'Wieloramienne Turbine', spokeStyle: 'multispoke', price: 0 },
    { id: 'audi_rs_forged', name: 'Kute Audi Sport Performance', spokeStyle: 'sport', price: 0 },
  ],
  wheelFinishes: [
    { id: 'audi_wf_silver', name: 'Srebrne', hex: '#cbd5e1', price: 0 },
    { id: 'audi_wf_black', name: 'Czarne', hex: '#18181b', price: 800 },
    { id: 'audi_wf_black_polished', name: 'Czarne polerowane', hex: '#27272a', price: 1500 },
    { id: 'audi_wf_graphite', name: 'Grafitowe', hex: '#475569', price: 1200 },
    { id: 'audi_wf_audi_sport', name: 'Audi Sport', hex: '#334155', price: 2000, isSportAccent: true },
  ],
  upholsteries: [
    { id: 'audi_cloth_black', name: 'Materiałowa czarna', hex: '#1f2329', accentHex: '#475569', material: 'cloth', price: 0 },
    { id: 'audi_cloth_grey', name: 'Materiałowa szara', hex: '#525866', accentHex: '#94a3b8', material: 'cloth', price: 0 },
    { id: 'audi_eco_leather', name: 'Skóra ekologiczna', hex: '#18181b', accentHex: '#52525b', material: 'eco_leather', price: 3000 },
    { id: 'audi_leather_black', name: 'Skóra naturalna czarna', hex: '#111318', accentHex: '#3f3f46', material: 'leather', price: 5000 },
    { id: 'audi_leather_beige', name: 'Skóra naturalna beżowa', hex: '#dfd3be', accentHex: '#a8997e', material: 'leather', price: 5500 },
    { id: 'audi_leather_brown', name: 'Skóra naturalna brązowa', hex: '#6f3b1e', accentHex: '#451a03', material: 'leather', price: 5500 },
    { id: 'audi_sline_sport', name: 'Skóra sportowa S line', hex: '#16181f', accentHex: '#dc2626', material: 'leather', price: 7000 },
    { id: 'audi_alcantara', name: 'Alcantara / Dinamica', hex: '#242731', accentHex: '#e11d48', material: 'alcantara', price: 6000 },
    { id: 'audi_exclusive_leather', name: 'Skóra Audi exclusive', hex: '#3b1c24', accentHex: '#d4af37', material: 'exclusive', price: 12000 },
    { id: 'audi_custom_upholstery', name: 'Indywidualny kolor tapicerki', hex: '#1e3a5f', accentHex: '#38bdf8', material: 'exclusive', price: 15000, allowCustomColor: true },
  ],
  extras: [
    { id: 'audi_trim_alu', name: 'Dekory aluminiowe', price: 1200, category: 'inlay', exclusiveGroup: 'inlay' },
    { id: 'audi_trim_wood', name: 'Dekory drewniane', price: 2000, category: 'inlay', exclusiveGroup: 'inlay' },
    { id: 'audi_trim_carbon', name: 'Dekory karbonowe', price: 3500, category: 'inlay', exclusiveGroup: 'inlay' },
    { id: 'audi_stitching', name: 'Kolorowe przeszycia', price: 1000, category: 'interior' },
    { id: 'audi_headliner_black', name: 'Podsufitka czarna', price: 1500, category: 'interior' },
    { id: 'audi_sport_wheel', name: 'Kierownica sportowa', price: 2500, category: 'interior' },
    { id: 'audi_sport_seats', name: 'Fotele sportowe', price: 3500, category: 'comfort' },
    { id: 'audi_seat_vent', name: 'Fotele z wentylacją', price: 2500, category: 'comfort' },
    { id: 'audi_seat_massage', name: 'Fotele z masażem', price: 3500, category: 'comfort' },
  ],
  extrasSectionTitle: 'Dodatkowe elementy wnętrza',
};

// ============================================================================
// 2. MERCEDES-BENZ — EXACT CONFIGURATOR PRICING CATALOG
// ============================================================================
export const MERCEDES_CATALOG: BrandCatalogConfig = {
  brand: 'Mercedes-Benz',
  paints: [
    { id: 'mb_white', name: 'Biały standardowy', hex: '#f4f5f7', metalness: 0.2, roughness: 0.22, price: 0 },
    { id: 'mb_black', name: 'Czarny metalik', hex: '#12151a', metalness: 0.8, roughness: 0.18, price: 4500 },
    { id: 'mb_red', name: 'Czerwony metalik', hex: '#b91c1c', metalness: 0.74, roughness: 0.2, price: 4500 },
    { id: 'mb_blue', name: 'Niebieski metalik', hex: '#1e3a8a', metalness: 0.78, roughness: 0.2, price: 4500 },
    { id: 'mb_grey', name: 'Szary metalik', hex: '#5b6470', metalness: 0.74, roughness: 0.22, price: 4500 },
    { id: 'mb_silver', name: 'Srebrny metalik', hex: '#c5ccd6', metalness: 0.86, roughness: 0.18, price: 4500 },
    { id: 'mb_manufaktur', name: 'MANUFAKTUR – lakier specjalny', hex: '#0f3d3e', metalness: 0.85, roughness: 0.18, price: 12000, allowCustomHue: true },
  ],
  wheelSizes: [
    { sizeInch: 18, label: '18 cali', price: 0 },
    { sizeInch: 19, label: '19 cali', price: 2500 },
    { sizeInch: 20, label: '20 cali', price: 4500 },
    { sizeInch: 21, label: '21 cali', price: 6500 },
    { sizeInch: 22, label: '22 cale', price: 9000 },
  ],
  wheelPatterns: [
    { id: 'mb_aero', name: '5-ramienne Aero', spokeStyle: 'classic', price: 0 },
    { id: 'mb_multispoke', name: 'Wieloramienne Classic', spokeStyle: 'multispoke', price: 0 },
    { id: 'mb_amg_twin', name: 'AMG 5-podwójnych ramion', spokeStyle: 'mesh', price: 0 },
    { id: 'mb_maybach_mono', name: 'Maybach Monoblock Exclusive', spokeStyle: 'chrome', price: 0 },
  ],
  wheelFinishes: [
    { id: 'mb_wf_silver', name: 'Srebrne standardowe', hex: '#cbd5e1', price: 0 },
    { id: 'mb_wf_black', name: 'Czarne wykończenie', hex: '#18181b', price: 900 },
    { id: 'mb_wf_amg_perf', name: 'AMG Performance', hex: '#334155', price: 3000, isSportAccent: true },
  ],
  upholsteries: [
    { id: 'mb_cloth_black', name: 'Materiałowa czarna', hex: '#1f2329', accentHex: '#475569', material: 'cloth', price: 0 },
    { id: 'mb_eco_leather', name: 'Skóra ekologiczna', hex: '#18181b', accentHex: '#52525b', material: 'eco_leather', price: 3000 },
    { id: 'mb_leather_black', name: 'Skóra naturalna czarna', hex: '#111318', accentHex: '#3f3f46', material: 'leather', price: 5500 },
    { id: 'mb_leather_beige', name: 'Skóra naturalna beżowa', hex: '#e5dac3', accentHex: '#b29d7a', material: 'leather', price: 6000 },
    { id: 'mb_amg_leather', name: 'Skóra AMG Performance', hex: '#16181f', accentHex: '#dc2626', material: 'alcantara', price: 10000 },
  ],
  extras: [
    { id: 'mb_amg_line', name: 'Pakiet AMG Line', price: 12000, category: 'exterior' },
    { id: 'mb_night', name: 'Pakiet Night', price: 5000, category: 'exterior' },
    { id: 'mb_carbon', name: 'Pakiet Carbon', price: 12000, category: 'exterior' },
    { id: 'mb_pano_roof', name: 'Panoramiczny dach', price: 6000, category: 'exterior' },
    { id: 'mb_digital_light', name: 'Reflektory DIGITAL LIGHT', price: 9000, category: 'tech' },
    { id: 'mb_cam_360', name: 'Kamery 360°', price: 4000, category: 'tech' },
    { id: 'mb_distronic', name: 'Adaptacyjny tempomat', price: 4000, category: 'tech' },
    { id: 'mb_ambient', name: 'Oświetlenie ambient', price: 1500, category: 'interior' },
    { id: 'mb_burmester', name: 'Burmester Premium Audio', price: 6000, category: 'tech' },
    { id: 'mb_sport_seats', name: 'Fotele sportowe', price: 3500, category: 'comfort' },
    { id: 'mb_vent_seats', name: 'Wentylowane fotele', price: 2500, category: 'comfort' },
    { id: 'mb_airmatic', name: 'Zawieszenie adaptacyjne', price: 6000, category: 'tech' },
  ],
  extrasSectionTitle: 'Dodatkowe wyposażenie',
};

export {
  BMW_CATALOG,
  VOLKSWAGEN_CATALOG,
  RENAULT_CATALOG,
  PORSCHE_CATALOG,
  FERRARI_CATALOG,
  LAMBORGHINI_CATALOG,
  MASERATI_CATALOG,
  TOYOTA_CATALOG,
  ROLLS_ROYCE_CATALOG,
  MAN_CATALOG,
  KIA_CATALOG,
  MAXUS_CATALOG,
};

export function getBrandCatalog(brand: string): BrandCatalogConfig {
  const key = (brand || '').trim().toLowerCase();
  if (key === 'mercedes-benz') return MERCEDES_CATALOG;
  if (key === 'bmw') return BMW_CATALOG;
  if (key === 'volkswagen') return VOLKSWAGEN_CATALOG;
  if (key === 'renault') return RENAULT_CATALOG;
  if (key === 'porsche') return PORSCHE_CATALOG;
  if (key === 'ferrari') return FERRARI_CATALOG;
  if (key === 'lamborghini') return LAMBORGHINI_CATALOG;
  if (key === 'maserati') return MASERATI_CATALOG;
  if (key === 'toyota') return TOYOTA_CATALOG;
  if (key === 'rolls-royce') return ROLLS_ROYCE_CATALOG;
  if (key === 'man') return MAN_CATALOG;
  if (key === 'kia') return KIA_CATALOG;
  if (key === 'maxus') return MAXUS_CATALOG;
  return AUDI_CATALOG;
}

// ============================================================================
// ELIGIBILITY PRESETS (RULE: NEVER OFFER UNAVAILABLE OPTIONS FOR A MODEL)
// ============================================================================
const AUDI_UPHOLSTERY_ALL = AUDI_CATALOG.upholsteries.map((u) => u.id);
const AUDI_UPHOLSTERY_MID = AUDI_UPHOLSTERY_ALL.filter((id) => id !== 'audi_cloth_grey');
const AUDI_UPHOLSTERY_PREMIUM = AUDI_UPHOLSTERY_ALL.filter(
  (id) => id !== 'audi_cloth_black' && id !== 'audi_cloth_grey'
);
const AUDI_UPHOLSTERY_RS = [
  'audi_leather_black',
  'audi_leather_brown',
  'audi_sline_sport',
  'audi_alcantara',
  'audi_exclusive_leather',
  'audi_custom_upholstery',
];

const AUDI_EXTRAS_COMPACT = [
  'audi_trim_alu',
  'audi_stitching',
  'audi_headliner_black',
  'audi_sport_wheel',
  'audi_sport_seats',
];
const AUDI_EXTRAS_STANDARD_LUX = [
  'audi_trim_alu',
  'audi_trim_wood',
  'audi_stitching',
  'audi_headliner_black',
  'audi_sport_wheel',
  'audi_sport_seats',
  'audi_seat_vent',
  'audi_seat_massage',
];
const AUDI_EXTRAS_SPORT_S = [
  'audi_trim_alu',
  'audi_trim_carbon',
  'audi_stitching',
  'audi_headliner_black',
  'audi_sport_wheel',
  'audi_sport_seats',
  'audi_seat_vent',
  'audi_seat_massage',
];
const AUDI_EXTRAS_RS_COMPACT = [
  'audi_trim_alu',
  'audi_trim_carbon',
  'audi_stitching',
  'audi_headliner_black',
  'audi_sport_wheel',
  'audi_sport_seats',
];
const AUDI_EXTRAS_RS_FLAGSHIP = [
  'audi_trim_alu',
  'audi_trim_carbon',
  'audi_stitching',
  'audi_headliner_black',
  'audi_sport_wheel',
  'audi_sport_seats',
  'audi_seat_vent',
  'audi_seat_massage',
];

const AUDI_WF_STD = ['audi_wf_silver', 'audi_wf_black', 'audi_wf_graphite'];
const AUDI_WF_FULL = ['audi_wf_silver', 'audi_wf_black', 'audi_wf_black_polished', 'audi_wf_graphite', 'audi_wf_audi_sport'];
const AUDI_WF_RS = ['audi_wf_black', 'audi_wf_black_polished', 'audi_wf_graphite', 'audi_wf_audi_sport'];

// Mercedes eligibility presets
const MB_WF_STD = ['mb_wf_silver', 'mb_wf_black'];
const MB_WF_SPORT = ['mb_wf_silver', 'mb_wf_black', 'mb_wf_amg_perf'];
const MB_WF_MAYBACH = ['mb_wf_silver'];

const MB_UPH_COMPACT = ['mb_cloth_black', 'mb_eco_leather', 'mb_leather_black', 'mb_leather_beige'];
const MB_UPH_EXECUTIVE = ['mb_eco_leather', 'mb_leather_black', 'mb_leather_beige'];
const MB_UPH_LUXURY = ['mb_leather_black', 'mb_leather_beige'];
const MB_UPH_SPORT = ['mb_leather_black', 'mb_leather_beige', 'mb_amg_leather'];

const MB_EXTRAS_COMPACT = [
  'mb_amg_line',
  'mb_night',
  'mb_pano_roof',
  'mb_digital_light',
  'mb_cam_360',
  'mb_distronic',
  'mb_ambient',
  'mb_burmester',
  'mb_sport_seats',
];
const MB_EXTRAS_EXECUTIVE = [
  'mb_amg_line',
  'mb_night',
  'mb_pano_roof',
  'mb_digital_light',
  'mb_cam_360',
  'mb_distronic',
  'mb_ambient',
  'mb_burmester',
  'mb_sport_seats',
  'mb_vent_seats',
  'mb_airmatic',
];
const MB_EXTRAS_AMG = [
  'mb_night',
  'mb_carbon',
  'mb_pano_roof',
  'mb_digital_light',
  'mb_cam_360',
  'mb_distronic',
  'mb_ambient',
  'mb_burmester',
  'mb_sport_seats',
  'mb_vent_seats',
  'mb_airmatic',
];
const MB_EXTRAS_SL = [
  'mb_night',
  'mb_carbon',
  'mb_digital_light',
  'mb_cam_360',
  'mb_distronic',
  'mb_ambient',
  'mb_burmester',
  'mb_sport_seats',
  'mb_vent_seats',
  'mb_airmatic',
];
const MB_EXTRAS_MAYBACH = [
  'mb_pano_roof',
  'mb_digital_light',
  'mb_cam_360',
  'mb_distronic',
  'mb_ambient',
  'mb_burmester',
  'mb_vent_seats',
  'mb_airmatic',
];

// ============================================================================
// 3. COMPLETE SHOWROOM MODELS CATALOG (25 AUDI + 28 MERCEDES-BENZ = 53 MODELS)
// ============================================================================
export const SHOWROOM_MODELS: CarModelSpec[] = [
  // -------------------- AUDI: STANDARD A / Q / e-tron (10) --------------------
  {
    id: 'audi_a5',
    brand: 'Audi',
    series: 'standard',
    seriesLabel: 'Modele A / Q / e-tron',
    model: 'A5',
    segment: 'Klasa średnia',
    powertrain: 'TFSI / TDI MHEV',
    drive: 'FWD',
    bodyType: 'sedan',
    basePrice: 195100,
    baseHp: 204,
    monthlyUpkeep: 1450,
    trimLabels: ['Standard', 'Advanced', 'S line', 'S line Black'],
    description: 'Nowoczesna limuzyna klasy średniej z cyfrowym kokpitem i zaawansowanymi systemami wsparcia.',
    allowedWheelSizes: [18, 19, 20],
    allowedWheelPatterns: ['audi_aero', 'audi_yspoke', 'audi_turbine'],
    allowedWheelFinishes: AUDI_WF_FULL,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_ALL,
    allowedExtraIds: AUDI_EXTRAS_STANDARD_LUX,
  },
  {
    id: 'audi_a6',
    brand: 'Audi',
    series: 'standard',
    seriesLabel: 'Modele A / Q / e-tron',
    model: 'A6',
    segment: 'Klasa wyższa',
    powertrain: 'TFSI / TDI quattro',
    drive: 'AWD',
    bodyType: 'sedan',
    basePrice: 241700,
    baseHp: 245,
    monthlyUpkeep: 1850,
    trimLabels: ['Standard', 'Advanced', 'S line', 'Executive'],
    description: 'Biznesowa limuzyna klasy wyższej z napędem quattro i wyciszonym wnętrzem na długie trasy.',
    allowedWheelSizes: [18, 19, 20, 21],
    allowedWheelPatterns: ['audi_aero', 'audi_yspoke', 'audi_turbine'],
    allowedWheelFinishes: AUDI_WF_FULL,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_MID,
    allowedExtraIds: AUDI_EXTRAS_STANDARD_LUX,
  },
  {
    id: 'audi_a6_etron',
    brand: 'Audi',
    series: 'standard',
    seriesLabel: 'Modele A / Q / e-tron',
    model: 'A6 e-tron',
    segment: 'Klasa wyższa BEV',
    powertrain: 'Elektryczny (BEV)',
    drive: 'RWD',
    bodyType: 'sedan',
    basePrice: 299900,
    baseHp: 367,
    monthlyUpkeep: 1550,
    trimLabels: ['Standard', 'Advanced', 'S line', 'Edition One'],
    description: 'Aerodynamiczna elektryczna limuzyna na platformie PPE 800V o dalekim zasięgu.',
    allowedWheelSizes: [19, 20, 21],
    allowedWheelPatterns: ['audi_aero', 'audi_yspoke', 'audi_turbine'],
    allowedWheelFinishes: AUDI_WF_FULL,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_MID,
    allowedExtraIds: AUDI_EXTRAS_STANDARD_LUX,
  },
  {
    id: 'audi_q3',
    brand: 'Audi',
    series: 'standard',
    seriesLabel: 'Modele A / Q / e-tron',
    model: 'Q3',
    segment: 'Kompaktowy SUV',
    powertrain: 'TFSI / TDI',
    drive: 'FWD',
    bodyType: 'suv',
    basePrice: 195400,
    baseHp: 150,
    monthlyUpkeep: 1350,
    trimLabels: ['Standard', 'Advanced', 'S line', 'Black Edition'],
    description: 'Wszechstronny, rodzinny SUV miejski z przestronnym bagażnikiem i wysoką pozycją za kierownicą.',
    allowedWheelSizes: [18, 19, 20],
    allowedWheelPatterns: ['audi_aero', 'audi_yspoke'],
    allowedWheelFinishes: AUDI_WF_STD,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_ALL,
    allowedExtraIds: AUDI_EXTRAS_COMPACT,
  },
  {
    id: 'audi_q4_etron',
    brand: 'Audi',
    series: 'standard',
    seriesLabel: 'Modele A / Q / e-tron',
    model: 'Q4 e-tron',
    segment: 'Kompaktowy SUV BEV',
    powertrain: 'Elektryczny (BEV)',
    drive: 'RWD',
    bodyType: 'suv',
    basePrice: 222000,
    baseHp: 286,
    monthlyUpkeep: 1200,
    trimLabels: ['Standard', 'Advanced', 'S line', 'Edition'],
    description: 'Zeroemisyjny SUV klasy premium z szybkim ładowaniem DC i przestronną kabiną.',
    allowedWheelSizes: [19, 20, 21],
    allowedWheelPatterns: ['audi_aero', 'audi_yspoke'],
    allowedWheelFinishes: AUDI_WF_STD,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_ALL,
    allowedExtraIds: AUDI_EXTRAS_COMPACT,
  },
  {
    id: 'audi_q5',
    brand: 'Audi',
    series: 'standard',
    seriesLabel: 'Modele A / Q / e-tron',
    model: 'Q5',
    segment: 'Średni SUV',
    powertrain: 'TFSI / TDI quattro',
    drive: 'AWD',
    bodyType: 'suv',
    basePrice: 238500,
    baseHp: 204,
    monthlyUpkeep: 1650,
    trimLabels: ['Standard', 'Advanced', 'S line', 'Design'],
    description: 'Bestsellerowy SUV klasy średniej łączący napęd quattro z komfortem klasy biznes.',
    allowedWheelSizes: [18, 19, 20, 21],
    allowedWheelPatterns: ['audi_aero', 'audi_yspoke', 'audi_turbine'],
    allowedWheelFinishes: AUDI_WF_FULL,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_ALL,
    allowedExtraIds: AUDI_EXTRAS_STANDARD_LUX,
  },
  {
    id: 'audi_q6_etron',
    brand: 'Audi',
    series: 'standard',
    seriesLabel: 'Modele A / Q / e-tron',
    model: 'Q6 e-tron',
    segment: 'Średni SUV BEV',
    powertrain: 'Elektryczny (BEV)',
    drive: 'AWD',
    bodyType: 'suv',
    basePrice: 268100,
    baseHp: 388,
    monthlyUpkeep: 1500,
    trimLabels: ['Standard', 'Advanced', 'S line', 'quattro'],
    description: 'Elektryczny SUV nowej generacji z panoramicznym wyświetlaczem OLED i architekturą 800V.',
    allowedWheelSizes: [19, 20, 21],
    allowedWheelPatterns: ['audi_aero', 'audi_yspoke', 'audi_turbine'],
    allowedWheelFinishes: AUDI_WF_FULL,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_MID,
    allowedExtraIds: AUDI_EXTRAS_STANDARD_LUX,
  },
  {
    id: 'audi_q7',
    brand: 'Audi',
    series: 'standard',
    seriesLabel: 'Modele A / Q / e-tron',
    model: 'Q7',
    segment: 'Duży SUV',
    powertrain: '3.0 V6 TDI / TFSI quattro',
    drive: 'AWD',
    bodyType: 'suv',
    basePrice: 360600,
    baseHp: 286,
    monthlyUpkeep: 2450,
    trimLabels: ['Standard', 'Advanced', 'S line', 'Exclusive'],
    description: 'Reprezentacyjny duży SUV z pneumatycznym zawieszeniem i potężną przestrzenią kabiny.',
    allowedWheelSizes: [19, 20, 21, 22],
    allowedWheelPatterns: ['audi_aero', 'audi_yspoke', 'audi_turbine'],
    allowedWheelFinishes: AUDI_WF_FULL,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_PREMIUM,
    allowedExtraIds: AUDI_EXTRAS_STANDARD_LUX,
  },
  {
    id: 'audi_q8',
    brand: 'Audi',
    series: 'standard',
    seriesLabel: 'Modele A / Q / e-tron',
    model: 'Q8',
    segment: 'Luksusowy SUV Coupé',
    powertrain: '3.0 V6 TDI / TFSI quattro',
    drive: 'AWD',
    bodyType: 'suv',
    basePrice: 407700,
    baseHp: 340,
    monthlyUpkeep: 2800,
    trimLabels: ['Standard', 'S line', 'Black Edition', 'Exclusive'],
    description: 'Flagowy SUV Coupé z bezramkowymi szybami i wyrazistym ośmiokątnym grillem Singleframe.',
    allowedWheelSizes: [20, 21, 22],
    allowedWheelPatterns: ['audi_yspoke', 'audi_turbine', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_FULL,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_PREMIUM,
    allowedExtraIds: AUDI_EXTRAS_STANDARD_LUX,
  },
  {
    id: 'audi_etron_gt',
    brand: 'Audi',
    series: 'standard',
    seriesLabel: 'Modele A / Q / e-tron',
    model: 'e-tron GT',
    segment: 'Gran Turismo BEV',
    powertrain: 'Dual-Motor BEV quattro',
    drive: 'AWD',
    bodyType: 'coupe',
    basePrice: 519900,
    baseHp: 585,
    monthlyUpkeep: 2600,
    trimLabels: ['GT', 'GT Plus', 'GT Carbon', 'GT Exclusive'],
    description: 'Nisko osadzone czterodrzwiowe Gran Turismo z natychmiastowym przyspieszeniem elektrycznego napędu quattro.',
    allowedWheelSizes: [20, 21],
    allowedWheelPatterns: ['audi_aero', 'audi_yspoke', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_FULL,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_PREMIUM,
    allowedExtraIds: AUDI_EXTRAS_SPORT_S,
  },

  // -------------------- AUDI: WERSJE SPORTOWE S (7) --------------------
  {
    id: 'audi_s3',
    brand: 'Audi',
    series: 'sport',
    seriesLabel: 'Wersje sportowe S',
    model: 'S3',
    segment: 'Kompakt Sport',
    powertrain: '2.0 TFSI quattro',
    drive: 'AWD',
    bodyType: 'hatchback',
    basePrice: 235000,
    baseHp: 333,
    monthlyUpkeep: 1750,
    trimLabels: ['S3', 'S3 Plus', 'S3 Black', 'S3 Track'],
    description: 'Zwinny hot-hatch z aktywnym rozdziałem momentu obrotowego Torque Splitter i 333 KM.',
    allowedWheelSizes: [18, 19],
    allowedWheelPatterns: ['audi_yspoke', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_FULL,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_PREMIUM,
    allowedExtraIds: AUDI_EXTRAS_RS_COMPACT,
  },
  {
    id: 'audi_s5',
    brand: 'Audi',
    series: 'sport',
    seriesLabel: 'Wersje sportowe S',
    model: 'S5',
    segment: 'Klasa średnia Sport',
    powertrain: '3.0 V6 TFSI quattro',
    drive: 'AWD',
    bodyType: 'sedan',
    basePrice: 349000,
    baseHp: 367,
    monthlyUpkeep: 2350,
    trimLabels: ['S5', 'S5 Dynamic', 'S5 Black', 'S5 Carbon'],
    description: 'Sportowa limuzyna V6 z czterema końcówkami wydechu i sportowym mechanizmem różnicowym.',
    allowedWheelSizes: [19, 20],
    allowedWheelPatterns: ['audi_yspoke', 'audi_turbine', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_FULL,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_PREMIUM,
    allowedExtraIds: AUDI_EXTRAS_SPORT_S,
  },
  {
    id: 'audi_s6',
    brand: 'Audi',
    series: 'sport',
    seriesLabel: 'Wersje sportowe S',
    model: 'S6',
    segment: 'Klasa wyższa Sport',
    powertrain: 'Elektryczny / V6 quattro',
    drive: 'AWD',
    bodyType: 'sedan',
    basePrice: 478700,
    baseHp: 503,
    monthlyUpkeep: 2900,
    trimLabels: ['S6', 'S6 Dynamic', 'S6 Black', 'S6 Exclusive'],
    description: 'Ekspresowa limuzyna autostradowa klasy wyższej łącząca dyskretną elegancję z ogromną mocą.',
    allowedWheelSizes: [20, 21],
    allowedWheelPatterns: ['audi_yspoke', 'audi_turbine', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_FULL,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_PREMIUM,
    allowedExtraIds: AUDI_EXTRAS_SPORT_S,
  },
  {
    id: 'audi_sq5',
    brand: 'Audi',
    series: 'sport',
    seriesLabel: 'Wersje sportowe S',
    model: 'SQ5',
    segment: 'Średni SUV Sport',
    powertrain: '3.0 V6 TFSI quattro',
    drive: 'AWD',
    bodyType: 'suv',
    basePrice: 388700,
    baseHp: 367,
    monthlyUpkeep: 2650,
    trimLabels: ['SQ5', 'SQ5 Dynamic', 'SQ5 Black', 'SQ5 Carbon'],
    description: 'Dynamiczny SUV z silnikiem 3.0 V6 TFSI, sportowym zawieszeniem S i precyzyjnym prowadzeniem.',
    allowedWheelSizes: [20, 21],
    allowedWheelPatterns: ['audi_yspoke', 'audi_turbine', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_FULL,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_PREMIUM,
    allowedExtraIds: AUDI_EXTRAS_SPORT_S,
  },
  {
    id: 'audi_sq6_etron',
    brand: 'Audi',
    series: 'sport',
    seriesLabel: 'Wersje sportowe S',
    model: 'SQ6 e-tron',
    segment: 'Średni SUV Sport BEV',
    powertrain: 'Dual-Motor BEV quattro',
    drive: 'AWD',
    bodyType: 'suv',
    basePrice: 386600,
    baseHp: 517,
    monthlyUpkeep: 2200,
    trimLabels: ['SQ6', 'SQ6 Dynamic', 'SQ6 Black', 'SQ6 Edition'],
    description: 'Sportowy wariant elektrycznego Q6 z funkcją Launch Control o mocy do 517 KM.',
    allowedWheelSizes: [20, 21],
    allowedWheelPatterns: ['audi_aero', 'audi_yspoke', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_FULL,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_PREMIUM,
    allowedExtraIds: AUDI_EXTRAS_SPORT_S,
  },
  {
    id: 'audi_sq7',
    brand: 'Audi',
    series: 'sport',
    seriesLabel: 'Wersje sportowe S',
    model: 'SQ7',
    segment: 'Duży SUV Sport V8',
    powertrain: '4.0 V8 TFSI quattro',
    drive: 'AWD',
    bodyType: 'suv',
    basePrice: 495000,
    baseHp: 507,
    monthlyUpkeep: 3400,
    trimLabels: ['SQ7', 'SQ7 Dynamic', 'SQ7 Black', 'SQ7 Exclusive'],
    description: 'Potężny rodzinny SUV z podwójnie doładowanym silnikiem 4.0 V8 TFSI o mocy 507 KM.',
    allowedWheelSizes: [21, 22],
    allowedWheelPatterns: ['audi_yspoke', 'audi_turbine', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_FULL,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_PREMIUM,
    allowedExtraIds: AUDI_EXTRAS_SPORT_S,
  },
  {
    id: 'audi_sq8',
    brand: 'Audi',
    series: 'sport',
    seriesLabel: 'Wersje sportowe S',
    model: 'SQ8',
    segment: 'Luksusowy SUV Coupé V8',
    powertrain: '4.0 V8 TFSI quattro',
    drive: 'AWD',
    bodyType: 'suv',
    basePrice: 585600,
    baseHp: 507,
    monthlyUpkeep: 3850,
    trimLabels: ['SQ8', 'SQ8 Dynamic', 'SQ8 Black', 'SQ8 Exclusive'],
    description: 'Muskularny SUV Coupé z jednostką 4.0 V8 TFSI, skrętną tylną osią i aktywną stabilizacją przechyłów.',
    allowedWheelSizes: [21, 22],
    allowedWheelPatterns: ['audi_yspoke', 'audi_turbine', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_FULL,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_RS,
    allowedExtraIds: AUDI_EXTRAS_SPORT_S,
  },

  // -------------------- AUDI: AUDI SPORT RS (8) --------------------
  {
    id: 'audi_rs3_sportback',
    brand: 'Audi',
    series: 'performance',
    seriesLabel: 'Audi Sport RS',
    model: 'RS3 Sportback',
    segment: 'Kompakt RS',
    powertrain: '2.5 TFSI R5 quattro',
    drive: 'AWD',
    bodyType: 'hatchback',
    basePrice: 325900,
    baseHp: 400,
    monthlyUpkeep: 2450,
    trimLabels: ['RS3', 'RS Dynamic', 'RS Performance', 'RS Carbon'],
    description: 'Kultowy 5-cylindrowy silnik 2.5 TFSI o mocy 400 KM i tryb RS Torque Rear w nadwoziu Sportback.',
    allowedWheelSizes: [19],
    allowedWheelPatterns: ['audi_yspoke', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_RS,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_RS,
    allowedExtraIds: AUDI_EXTRAS_RS_COMPACT,
  },
  {
    id: 'audi_rs3_limousine',
    brand: 'Audi',
    series: 'performance',
    seriesLabel: 'Audi Sport RS',
    model: 'RS3 Limousine',
    segment: 'Sedan RS',
    powertrain: '2.5 TFSI R5 quattro',
    drive: 'AWD',
    bodyType: 'sedan',
    basePrice: 334900,
    baseHp: 400,
    monthlyUpkeep: 2500,
    trimLabels: ['RS3', 'RS Dynamic', 'RS Performance', 'RS Carbon'],
    description: 'Kompaktowy sedan RS z niepowtarzalnym brzmieniem pięciu cylindrów i przyspieszeniem 3,8 s do setki.',
    allowedWheelSizes: [19],
    allowedWheelPatterns: ['audi_yspoke', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_RS,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_RS,
    allowedExtraIds: AUDI_EXTRAS_RS_COMPACT,
  },
  {
    id: 'audi_rs5_limousine',
    brand: 'Audi',
    series: 'performance',
    seriesLabel: 'Audi Sport RS',
    model: 'RS5 Limousine',
    segment: 'Klasa średnia RS',
    powertrain: 'V6 Biturbo quattro',
    drive: 'AWD',
    bodyType: 'sedan',
    basePrice: 510000,
    baseHp: 470,
    monthlyUpkeep: 3450,
    trimLabels: ['RS5', 'RS Competition', 'RS Carbon', 'RS Exclusive'],
    description: 'Poszerzone błotniki, agresywna aerodynamika i precyzyjny napęd quattro w limuzynie RS5.',
    allowedWheelSizes: [20, 21],
    allowedWheelPatterns: ['audi_yspoke', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_RS,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_RS,
    allowedExtraIds: AUDI_EXTRAS_RS_FLAGSHIP,
  },
  {
    id: 'audi_rs5_avant',
    brand: 'Audi',
    series: 'performance',
    seriesLabel: 'Audi Sport RS',
    model: 'RS5 Avant',
    segment: 'Kombi RS',
    powertrain: 'V6 Biturbo quattro',
    drive: 'AWD',
    bodyType: 'sedan',
    basePrice: 515600,
    baseHp: 470,
    monthlyUpkeep: 3500,
    trimLabels: ['RS5 Avant', 'RS Competition', 'RS Carbon', 'RS Exclusive'],
    description: 'Sportowe kombi nowej generacji łączące praktyczność nadwozia Avant z osiągami Audi Sport.',
    allowedWheelSizes: [20, 21],
    allowedWheelPatterns: ['audi_yspoke', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_RS,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_RS,
    allowedExtraIds: AUDI_EXTRAS_RS_FLAGSHIP,
  },
  {
    id: 'audi_rs6_avant',
    brand: 'Audi',
    series: 'performance',
    seriesLabel: 'Audi Sport RS',
    model: 'RS6 Avant',
    segment: 'Super-Kombi V8',
    powertrain: '4.0 V8 TFSI Biturbo quattro',
    drive: 'AWD',
    bodyType: 'sedan',
    basePrice: 650000,
    baseHp: 630,
    monthlyUpkeep: 4600,
    trimLabels: ['RS6', 'RS6 Performance', 'RS6 Carbon', 'RS6 GT'],
    description: 'Ikona superszybkich kombi: 630 KM z podwójnie doładowanego V8, poszerzone nadkola i ceramiczny potencjał.',
    allowedWheelSizes: [21, 22],
    allowedWheelPatterns: ['audi_yspoke', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_RS,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_RS,
    allowedExtraIds: AUDI_EXTRAS_RS_FLAGSHIP,
  },
  {
    id: 'audi_rs7',
    brand: 'Audi',
    series: 'performance',
    seriesLabel: 'Audi Sport RS',
    model: 'RS7',
    segment: 'Sportback V8 RS',
    powertrain: '4.0 V8 TFSI Biturbo quattro',
    drive: 'AWD',
    bodyType: 'coupe',
    basePrice: 651400,
    baseHp: 630,
    monthlyUpkeep: 4650,
    trimLabels: ['RS7', 'RS7 Performance', 'RS7 Carbon', 'RS7 Exclusive'],
    description: 'Czterodrzwiowe coupé o sile supersamochodu z 4.0 V8 Biturbo i brutalnym przyspieszeniem.',
    allowedWheelSizes: [21, 22],
    allowedWheelPatterns: ['audi_yspoke', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_RS,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_RS,
    allowedExtraIds: AUDI_EXTRAS_RS_FLAGSHIP,
  },
  {
    id: 'audi_rs_q8',
    brand: 'Audi',
    series: 'performance',
    seriesLabel: 'Audi Sport RS',
    model: 'RS Q8',
    segment: 'Super-SUV V8 RS',
    powertrain: '4.0 V8 TFSI Biturbo quattro',
    drive: 'AWD',
    bodyType: 'suv',
    basePrice: 758100,
    baseHp: 640,
    monthlyUpkeep: 5100,
    trimLabels: ['RS Q8', 'RS Q8 Performance', 'RS Q8 Carbon', 'RS Q8 Exclusive'],
    description: 'Najmocniejszy spalinowy SUV w historii Audi — rekordzista Nürburgringu w klasie SUV.',
    allowedWheelSizes: [22],
    allowedWheelPatterns: ['audi_yspoke', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_RS,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_RS,
    allowedExtraIds: AUDI_EXTRAS_RS_FLAGSHIP,
  },
  {
    id: 'audi_rs_etron_gt',
    brand: 'Audi',
    series: 'performance',
    seriesLabel: 'Audi Sport RS',
    model: 'RS e-tron GT',
    segment: 'Elektryczny Supersamochód GT',
    powertrain: 'Dual-Motor RS BEV quattro',
    drive: 'AWD',
    bodyType: 'supercar',
    basePrice: 701800,
    baseHp: 856,
    monthlyUpkeep: 4200,
    trimLabels: ['RS GT', 'RS GT Performance', 'RS Carbon', 'RS Exclusive'],
    description: 'Flagowy elektryczny RS z aktywnym zawieszeniem i błyskawicznym sprintem 0–100 km/h poniżej 2,8 s.',
    allowedWheelSizes: [20, 21],
    allowedWheelPatterns: ['audi_aero', 'audi_rs_forged'],
    allowedWheelFinishes: AUDI_WF_RS,
    allowedUpholsteryIds: AUDI_UPHOLSTERY_RS,
    allowedExtraIds: AUDI_EXTRAS_RS_FLAGSHIP,
  },

  // -------------------- MERCEDES-BENZ: MODELE BAZOWE & EQ (17) --------------------
  {
    id: 'mb_klasa_a',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'Klasa A',
    segment: 'Kompakt',
    powertrain: 'Benzyna / Mild-Hybrid',
    drive: 'FWD',
    bodyType: 'hatchback',
    basePrice: 154600,
    baseHp: 136,
    monthlyUpkeep: 1150,
    trimLabels: ['Style', 'Progressive', 'AMG Line', 'Night'],
    description: 'Dynamiczny hatchback z inteligentnym systemem multimedialnym MBUX i kompaktowymi wymiarami do miasta.',
    allowedWheelSizes: [18, 19],
    allowedWheelPatterns: ['mb_aero', 'mb_multispoke', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_STD,
    allowedUpholsteryIds: MB_UPH_COMPACT,
    allowedExtraIds: MB_EXTRAS_COMPACT,
  },
  {
    id: 'mb_cla',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'CLA',
    segment: 'Kompaktowe Coupé',
    powertrain: 'Benzyna / Hybryda',
    drive: 'FWD',
    bodyType: 'coupe',
    basePrice: 192500,
    baseHp: 163,
    monthlyUpkeep: 1350,
    trimLabels: ['Progressive', 'AMG Line', 'Night', 'Edition'],
    description: 'Czterodrzwiowe kompaktowe coupé z bezramkowymi drzwiami i opływową linią dachu.',
    allowedWheelSizes: [18, 19],
    allowedWheelPatterns: ['mb_aero', 'mb_multispoke', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_STD,
    allowedUpholsteryIds: MB_UPH_COMPACT,
    allowedExtraIds: MB_EXTRAS_COMPACT,
  },
  {
    id: 'mb_klasa_c',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'Klasa C',
    segment: 'Klasa średnia',
    powertrain: 'Benzyna / Diesel MHEV',
    drive: 'RWD',
    bodyType: 'sedan',
    basePrice: 199900,
    baseHp: 204,
    monthlyUpkeep: 1550,
    trimLabels: ['Avantgarde', 'Exclusive', 'AMG Line', 'Night'],
    description: 'Nowoczesna limuzyna klasy średniej z pionowym ekranem centralnym inspirowanym Klasą S.',
    allowedWheelSizes: [18, 19, 20],
    allowedWheelPatterns: ['mb_aero', 'mb_multispoke', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_STD,
    allowedUpholsteryIds: MB_UPH_COMPACT,
    allowedExtraIds: MB_EXTRAS_EXECUTIVE,
  },
  {
    id: 'mb_klasa_e',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'Klasa E',
    segment: 'Klasa wyższa',
    powertrain: 'Benzyna / Diesel / PHEV',
    drive: 'AWD',
    bodyType: 'sedan',
    basePrice: 275800,
    baseHp: 204,
    monthlyUpkeep: 1950,
    trimLabels: ['Avantgarde', 'Exclusive', 'AMG Line', 'Executive'],
    description: 'Wzór komfortu biznesowego z ekranem MBUX Superscreen i wybitnym wyciszeniem kabiny.',
    allowedWheelSizes: [18, 19, 20, 21],
    allowedWheelPatterns: ['mb_aero', 'mb_multispoke', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_STD,
    allowedUpholsteryIds: MB_UPH_EXECUTIVE,
    allowedExtraIds: MB_EXTRAS_EXECUTIVE,
  },
  {
    id: 'mb_klasa_s',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'Klasa S',
    segment: 'Limuzyna luksusowa',
    powertrain: 'R6 / V8 4MATIC',
    drive: 'AWD',
    bodyType: 'sedan',
    basePrice: 571700,
    baseHp: 381,
    monthlyUpkeep: 3600,
    trimLabels: ['S-Class', 'AMG Line', 'Executive', 'First Class'],
    description: 'Flagowa limuzyna luksusowa ze skrętną tylną osią, pneumatyką AIRMATIC i najwyższym poziomem prestiżu.',
    allowedWheelSizes: [19, 20, 21],
    allowedWheelPatterns: ['mb_multispoke', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_STD,
    allowedUpholsteryIds: MB_UPH_LUXURY,
    allowedExtraIds: MB_EXTRAS_EXECUTIVE,
  },
  {
    id: 'mb_gla',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'GLA',
    segment: 'Kompaktowy SUV',
    powertrain: 'Benzyna / Hybryda',
    drive: 'FWD',
    bodyType: 'suv',
    basePrice: 190600,
    baseHp: 163,
    monthlyUpkeep: 1350,
    trimLabels: ['Style', 'Progressive', 'AMG Line', 'Night'],
    description: 'Kompaktowy miejski crossover Mercedes-Benz o podwyższonym prześwicie i świetnej widoczności.',
    allowedWheelSizes: [18, 19, 20],
    allowedWheelPatterns: ['mb_aero', 'mb_multispoke', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_STD,
    allowedUpholsteryIds: MB_UPH_COMPACT,
    allowedExtraIds: MB_EXTRAS_COMPACT,
  },
  {
    id: 'mb_glb',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'GLB',
    segment: 'Rodzinny SUV',
    powertrain: 'Benzyna / Diesel 4MATIC',
    drive: 'AWD',
    bodyType: 'suv',
    basePrice: 210900,
    baseHp: 163,
    monthlyUpkeep: 1450,
    trimLabels: ['Progressive', 'AMG Line', 'Night', '4MATIC'],
    description: 'Praktyczny, kanciasty SUV o ogromnej przestrzeni w kabinie i opcjonalnej konfiguracji rodzinnej.',
    allowedWheelSizes: [18, 19, 20],
    allowedWheelPatterns: ['mb_aero', 'mb_multispoke', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_STD,
    allowedUpholsteryIds: MB_UPH_COMPACT,
    allowedExtraIds: MB_EXTRAS_COMPACT,
  },
  {
    id: 'mb_glc',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'GLC',
    segment: 'Średni SUV',
    powertrain: 'Benzyna / Diesel 4MATIC',
    drive: 'AWD',
    bodyType: 'suv',
    basePrice: 250500,
    baseHp: 204,
    monthlyUpkeep: 1750,
    trimLabels: ['Avantgarde', 'AMG Line', 'Night', 'Off-Road'],
    description: 'Najpopularniejszy SUV Mercedes-Benz łączący napęd 4MATIC z nowoczesnym kokpitem MBUX.',
    allowedWheelSizes: [18, 19, 20],
    allowedWheelPatterns: ['mb_aero', 'mb_multispoke', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_STD,
    allowedUpholsteryIds: MB_UPH_COMPACT,
    allowedExtraIds: MB_EXTRAS_EXECUTIVE,
  },
  {
    id: 'mb_gle',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'GLE',
    segment: 'Duży SUV',
    powertrain: 'R6 / Hybryda 4MATIC',
    drive: 'AWD',
    bodyType: 'suv',
    basePrice: 419000,
    baseHp: 367,
    monthlyUpkeep: 2750,
    trimLabels: ['Avantgarde', 'AMG Line', 'Night', 'Executive'],
    description: 'Przestronny SUV klasy wyższej zapewniający komfort limuzyny w mieście i w trasie.',
    allowedWheelSizes: [19, 20, 21, 22],
    allowedWheelPatterns: ['mb_multispoke', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_STD,
    allowedUpholsteryIds: MB_UPH_EXECUTIVE,
    allowedExtraIds: MB_EXTRAS_EXECUTIVE,
  },
  {
    id: 'mb_gls',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'GLS',
    segment: 'Pełnowymiarowy SUV',
    powertrain: '3.0 R6 / 4.0 V8 4MATIC',
    drive: 'AWD',
    bodyType: 'suv',
    basePrice: 534000,
    baseHp: 381,
    monthlyUpkeep: 3450,
    trimLabels: ['GLS', 'AMG Line', 'Night', 'Exclusive'],
    description: 'Klasa S wśród SUV-ów — pełnowymiarowy luksus dla siedmiu osób z napędem 4MATIC.',
    allowedWheelSizes: [20, 21, 22],
    allowedWheelPatterns: ['mb_multispoke', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_STD,
    allowedUpholsteryIds: MB_UPH_LUXURY,
    allowedExtraIds: MB_EXTRAS_EXECUTIVE,
  },
  {
    id: 'mb_klasa_g',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'Klasa G',
    segment: 'Luksusowy terenowy',
    powertrain: '3.0 R6 4MATIC',
    drive: 'AWD',
    bodyType: 'boxy_suv',
    basePrice: 681300,
    baseHp: 449,
    monthlyUpkeep: 4200,
    trimLabels: ['G-Class', 'AMG Line', 'Night', 'Stronger Than Time'],
    description: 'Legendarna terenówka z trzema blokadami dyferencjałów, ramową konstrukcją i luksusową kabiną.',
    allowedWheelSizes: [19, 20, 21],
    allowedWheelPatterns: ['mb_multispoke', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_STD,
    allowedUpholsteryIds: MB_UPH_LUXURY,
    allowedExtraIds: MB_EXTRAS_EXECUTIVE,
  },
  {
    id: 'mb_eqa',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'EQA',
    segment: 'Kompaktowy SUV BEV',
    powertrain: 'Elektryczny (BEV)',
    drive: 'FWD',
    bodyType: 'suv',
    basePrice: 229300,
    baseHp: 190,
    monthlyUpkeep: 1100,
    trimLabels: ['Electric Art', 'AMG Line', 'Night', 'Edition'],
    description: 'W pełni elektryczny kompaktowy SUV z charakterystycznym czarnym panelem z gwiazdami.',
    allowedWheelSizes: [18, 19, 20],
    allowedWheelPatterns: ['mb_aero', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_STD,
    allowedUpholsteryIds: MB_UPH_COMPACT,
    allowedExtraIds: MB_EXTRAS_COMPACT,
  },
  {
    id: 'mb_eqb',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'EQB',
    segment: 'Rodzinny SUV BEV',
    powertrain: 'Elektryczny (BEV) 4MATIC',
    drive: 'AWD',
    bodyType: 'suv',
    basePrice: 243700,
    baseHp: 228,
    monthlyUpkeep: 1200,
    trimLabels: ['Electric Art', 'AMG Line', 'Night', '4MATIC'],
    description: 'Elektryczny SUV rodzinny z przestronnym wnętrzem i cichym napędem bezemisyjnym.',
    allowedWheelSizes: [18, 19, 20],
    allowedWheelPatterns: ['mb_aero', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_STD,
    allowedUpholsteryIds: MB_UPH_COMPACT,
    allowedExtraIds: MB_EXTRAS_COMPACT,
  },
  {
    id: 'mb_eqe',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'EQE',
    segment: 'Klasa wyższa BEV',
    powertrain: 'Elektryczny (BEV)',
    drive: 'RWD',
    bodyType: 'sedan',
    basePrice: 324100,
    baseHp: 292,
    monthlyUpkeep: 1600,
    trimLabels: ['Electric Art', 'AMG Line', 'Night', 'Executive'],
    description: 'Elektryczna limuzyna klasy biznes o opływowej sylwetce one-bow i imponującym zasięgu.',
    allowedWheelSizes: [19, 20, 21],
    allowedWheelPatterns: ['mb_aero', 'mb_multispoke', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_STD,
    allowedUpholsteryIds: MB_UPH_EXECUTIVE,
    allowedExtraIds: MB_EXTRAS_EXECUTIVE,
  },
  {
    id: 'mb_eqs',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'EQS',
    segment: 'Limuzyna luksusowa BEV',
    powertrain: 'Elektryczny (BEV) 4MATIC',
    drive: 'AWD',
    bodyType: 'sedan',
    basePrice: 499900,
    baseHp: 449,
    monthlyUpkeep: 2500,
    trimLabels: ['Electric Art', 'AMG Line', 'Executive', 'Hyperscreen'],
    description: 'Flagowa limuzyna elektryczna o rekordowo niskim oporze powietrza i zasięgu ponad 700 km.',
    allowedWheelSizes: [20, 21, 22],
    allowedWheelPatterns: ['mb_aero', 'mb_multispoke', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_STD,
    allowedUpholsteryIds: MB_UPH_LUXURY,
    allowedExtraIds: MB_EXTRAS_EXECUTIVE,
  },
  {
    id: 'mb_cle',
    brand: 'Mercedes-Benz',
    series: 'standard',
    seriesLabel: 'Mercedes-Benz',
    model: 'CLE',
    segment: 'Sportowe Coupé',
    powertrain: 'Benzyna / MHEV 4MATIC',
    drive: 'AWD',
    bodyType: 'coupe',
    basePrice: 253100,
    baseHp: 258,
    monthlyUpkeep: 1850,
    trimLabels: ['Avantgarde', 'AMG Line', 'Night', 'Premier'],
    description: 'Eleganckie dwudrzwiowe coupé o długiej masce i sportowej sylwetce klasy premium.',
    allowedWheelSizes: [18, 19, 20],
    allowedWheelPatterns: ['mb_multispoke', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_SPORT,
    allowedUpholsteryIds: MB_UPH_SPORT,
    allowedExtraIds: [...MB_EXTRAS_EXECUTIVE, 'mb_carbon'],
  },
  {
    id: 'mb_sl',
    brand: 'Mercedes-Benz',
    series: 'sport',
    seriesLabel: 'Mercedes-Benz',
    model: 'SL',
    segment: 'Luksusowy Roadster 2+2',
    powertrain: '4.0 V8 Biturbo 4MATIC+',
    drive: 'AWD',
    bodyType: 'coupe',
    basePrice: 692800,
    baseHp: 476,
    monthlyUpkeep: 4200,
    trimLabels: ['SL Roadster', 'SL Night', 'SL Carbon', 'SL Manufaktur'],
    description: 'Ikoniczny roadster z miękkim dachem, skrętną tylną osią i osiągami klasy GT.',
    allowedWheelSizes: [20, 21],
    allowedWheelPatterns: ['mb_multispoke', 'mb_amg_twin'],
    allowedWheelFinishes: MB_WF_SPORT,
    allowedUpholsteryIds: MB_UPH_SPORT,
    allowedExtraIds: MB_EXTRAS_SL,
  },

  // -------------------- MERCEDES-MAYBACH (2) --------------------
  {
    id: 'mb_maybach_s',
    brand: 'Mercedes-Benz',
    series: 'luxury',
    seriesLabel: 'Mercedes-Maybach',
    model: 'Maybach Klasa S',
    segment: 'Ultraluksusowa Limuzyna',
    powertrain: '4.0 V8 / 6.0 V12 4MATIC',
    drive: 'AWD',
    bodyType: 'sedan',
    basePrice: 967300,
    baseHp: 612,
    monthlyUpkeep: 6200,
    trimLabels: ['Maybach S', 'Maybach First Class', 'Maybach Haute Voiture', 'Maybach V12'],
    description: 'Absolutny szczyt luksusu: przedłużony rozstaw osi, fotele Executive z masażem i chromowany grill Maybach.',
    allowedWheelSizes: [20, 21],
    allowedWheelPatterns: ['mb_maybach_mono', 'mb_multispoke'],
    allowedWheelFinishes: MB_WF_MAYBACH,
    allowedUpholsteryIds: MB_UPH_LUXURY,
    allowedExtraIds: MB_EXTRAS_MAYBACH,
  },
  {
    id: 'mb_maybach_gls',
    brand: 'Mercedes-Benz',
    series: 'luxury',
    seriesLabel: 'Mercedes-Maybach',
    model: 'Maybach GLS',
    segment: 'Ultraluksusowy SUV',
    powertrain: '4.0 V8 Biturbo 4MATIC',
    drive: 'AWD',
    bodyType: 'suv',
    basePrice: 989000,
    baseHp: 557,
    monthlyUpkeep: 6400,
    trimLabels: ['Maybach GLS 600', 'Maybach First Class', 'Maybach Lounge', 'Maybach Manufaktur'],
    description: 'Pałacowy SUV z wysuwanymi stopniami, aktywnym zawieszeniem E-ACTIVE BODY CONTROL i dźwiękiem Burmester.',
    allowedWheelSizes: [22],
    allowedWheelPatterns: ['mb_maybach_mono', 'mb_multispoke'],
    allowedWheelFinishes: MB_WF_MAYBACH,
    allowedUpholsteryIds: MB_UPH_LUXURY,
    allowedExtraIds: MB_EXTRAS_MAYBACH,
  },

  // -------------------- MERCEDES-AMG (9: AMG GT + 8 sportowych) --------------------
  {
    id: 'mb_amg_gt',
    brand: 'Mercedes-Benz',
    series: 'performance',
    seriesLabel: 'Mercedes-AMG',
    model: 'Mercedes-AMG GT',
    segment: 'Sportowe Coupé GT',
    powertrain: '4.0 V8 Biturbo 4MATIC+',
    drive: 'AWD',
    bodyType: 'supercar',
    basePrice: 635000,
    baseHp: 476,
    monthlyUpkeep: 4400,
    trimLabels: ['AMG GT', 'AMG Night', 'AMG Carbon', 'AMG Track'],
    description: 'Dwudrzwiowe coupé sportowe z Affalterbach z grillem Panamericana i aktywną aerodynamiką.',
    allowedWheelSizes: [20, 21],
    allowedWheelPatterns: ['mb_amg_twin', 'mb_multispoke'],
    allowedWheelFinishes: MB_WF_SPORT,
    allowedUpholsteryIds: MB_UPH_SPORT,
    allowedExtraIds: MB_EXTRAS_AMG,
  },
  {
    id: 'mb_amg_a35',
    brand: 'Mercedes-Benz',
    series: 'performance',
    seriesLabel: 'Mercedes-AMG',
    model: 'AMG A 35',
    segment: 'Hot-Hatch AMG',
    powertrain: '2.0 Turbo 4MATIC',
    drive: 'AWD',
    bodyType: 'hatchback',
    basePrice: 235000,
    baseHp: 306,
    monthlyUpkeep: 1850,
    trimLabels: ['AMG A 35', 'AMG Night', 'AMG Aerodynamics', 'AMG Track'],
    description: 'Wejście do świata Mercedes-AMG: 306 KM, napęd 4MATIC i rasowe brzmienie wydechu.',
    allowedWheelSizes: [18, 19],
    allowedWheelPatterns: ['mb_amg_twin', 'mb_multispoke'],
    allowedWheelFinishes: MB_WF_SPORT,
    allowedUpholsteryIds: MB_UPH_SPORT,
    allowedExtraIds: MB_EXTRAS_AMG,
  },
  {
    id: 'mb_amg_a45s',
    brand: 'Mercedes-Benz',
    series: 'performance',
    seriesLabel: 'Mercedes-AMG',
    model: 'AMG A 45 S',
    segment: 'Hyper-Hatch AMG',
    powertrain: '2.0 Turbo Handcrafted 4MATIC+',
    drive: 'AWD',
    bodyType: 'hatchback',
    basePrice: 285000,
    baseHp: 421,
    monthlyUpkeep: 2350,
    trimLabels: ['AMG A 45 S', 'AMG Night', 'AMG Aero', 'AMG Track'],
    description: 'Najmocniejszy seryjny silnik 4-cylindrowy świata (421 KM) składany ręcznie w Affalterbach z trybem Drift.',
    allowedWheelSizes: [19],
    allowedWheelPatterns: ['mb_amg_twin', 'mb_multispoke'],
    allowedWheelFinishes: MB_WF_SPORT,
    allowedUpholsteryIds: MB_UPH_SPORT,
    allowedExtraIds: MB_EXTRAS_AMG,
  },
  {
    id: 'mb_amg_c43',
    brand: 'Mercedes-Benz',
    series: 'performance',
    seriesLabel: 'Mercedes-AMG',
    model: 'AMG C 43',
    segment: 'Sedan Sport AMG',
    powertrain: '2.0 Turbo Electric-Exhaust 4MATIC',
    drive: 'AWD',
    bodyType: 'sedan',
    basePrice: 330000,
    baseHp: 421,
    monthlyUpkeep: 2550,
    trimLabels: ['AMG C 43', 'AMG Night', 'AMG Carbon', 'AMG Dynamic'],
    description: 'Sportowa Klasa C z elektryczną turbosprężarką z F1 i skrętną tylną osią w standardzie.',
    allowedWheelSizes: [19, 20],
    allowedWheelPatterns: ['mb_amg_twin', 'mb_multispoke'],
    allowedWheelFinishes: MB_WF_SPORT,
    allowedUpholsteryIds: MB_UPH_SPORT,
    allowedExtraIds: MB_EXTRAS_AMG,
  },
  {
    id: 'mb_amg_c63',
    brand: 'Mercedes-Benz',
    series: 'performance',
    seriesLabel: 'Mercedes-AMG',
    model: 'AMG C 63',
    segment: 'Super-Sedan AMG',
    powertrain: 'E PERFORMANCE 4MATIC+',
    drive: 'AWD',
    bodyType: 'sedan',
    basePrice: 460000,
    baseHp: 680,
    monthlyUpkeep: 3400,
    trimLabels: ['AMG C 63', 'AMG Night', 'AMG Carbon', 'AMG F1 Edition'],
    description: 'Hybrydowa bestia AMG E PERFORMANCE generująca 680 KM i ponad 1000 Nm momentu obrotowego.',
    allowedWheelSizes: [19, 20],
    allowedWheelPatterns: ['mb_amg_twin', 'mb_multispoke'],
    allowedWheelFinishes: MB_WF_SPORT,
    allowedUpholsteryIds: MB_UPH_SPORT,
    allowedExtraIds: MB_EXTRAS_AMG,
  },
  {
    id: 'mb_amg_e53',
    brand: 'Mercedes-Benz',
    series: 'performance',
    seriesLabel: 'Mercedes-AMG',
    model: 'AMG E 53',
    segment: 'Klasa wyższa AMG',
    powertrain: '3.0 R6 HYBRID 4MATIC+',
    drive: 'AWD',
    bodyType: 'sedan',
    basePrice: 480000,
    baseHp: 585,
    monthlyUpkeep: 3450,
    trimLabels: ['AMG E 53', 'AMG Dynamic Plus', 'AMG Night', 'AMG Carbon'],
    description: 'Ekspresowa limuzyna klasy E łącząca rzędową szóstkę z hybrydowym wsparciem o mocy 585 KM.',
    allowedWheelSizes: [20, 21],
    allowedWheelPatterns: ['mb_amg_twin', 'mb_multispoke'],
    allowedWheelFinishes: MB_WF_SPORT,
    allowedUpholsteryIds: MB_UPH_SPORT,
    allowedExtraIds: MB_EXTRAS_AMG,
  },
  {
    id: 'mb_amg_e63',
    brand: 'Mercedes-Benz',
    series: 'performance',
    seriesLabel: 'Mercedes-AMG',
    model: 'AMG E 63',
    segment: 'Super-Limuzyna V8 AMG',
    powertrain: '4.0 V8 Biturbo 4MATIC+',
    drive: 'AWD',
    bodyType: 'sedan',
    basePrice: 570000,
    baseHp: 612,
    monthlyUpkeep: 4300,
    trimLabels: ['AMG E 63', 'AMG E 63 S', 'AMG Carbon', 'Final Edition'],
    description: 'Kultowa super-limuzyna V8 Biturbo łącząca luksus biznesowy z potężnymi osiągami na torze.',
    allowedWheelSizes: [20, 21],
    allowedWheelPatterns: ['mb_amg_twin', 'mb_multispoke'],
    allowedWheelFinishes: MB_WF_SPORT,
    allowedUpholsteryIds: MB_UPH_SPORT,
    allowedExtraIds: MB_EXTRAS_AMG,
  },
  {
    id: 'mb_amg_g63',
    brand: 'Mercedes-Benz',
    series: 'performance',
    seriesLabel: 'Mercedes-AMG',
    model: 'AMG G 63',
    segment: 'Ikona Terenowa V8 AMG',
    powertrain: '4.0 V8 Biturbo 4MATIC',
    drive: 'AWD',
    bodyType: 'boxy_suv',
    basePrice: 1050000,
    baseHp: 585,
    monthlyUpkeep: 6800,
    trimLabels: ['AMG G 63', 'AMG Night Magno', 'AMG Carbon', 'Manufaktur'],
    description: 'Najbardziej pożądany SUV świata z bocznymi wydechami, grillem Panamericana i 585-konnym V8 Biturbo.',
    allowedWheelSizes: [20, 21, 22],
    allowedWheelPatterns: ['mb_amg_twin', 'mb_multispoke'],
    allowedWheelFinishes: MB_WF_SPORT,
    allowedUpholsteryIds: MB_UPH_SPORT,
    allowedExtraIds: MB_EXTRAS_AMG,
  },
  {
    id: 'mb_amg_gt63',
    brand: 'Mercedes-Benz',
    series: 'performance',
    seriesLabel: 'Mercedes-AMG',
    model: 'AMG GT 63',
    segment: 'Super-Coupé 4-Drzwiowe V8',
    powertrain: '4.0 V8 Biturbo 4MATIC+',
    drive: 'AWD',
    bodyType: 'supercar',
    basePrice: 850000,
    baseHp: 639,
    monthlyUpkeep: 5600,
    trimLabels: ['AMG GT 63', 'AMG GT 63 S', 'AMG Carbon', 'AMG Track'],
    description: 'Brutalne, 639-konne czterodrzwiowe coupé Mercedes-AMG o osiągach czystego supersamochodu.',
    allowedWheelSizes: [20, 21],
    allowedWheelPatterns: ['mb_amg_twin', 'mb_multispoke'],
    allowedWheelFinishes: MB_WF_SPORT,
    allowedUpholsteryIds: MB_UPH_SPORT,
    allowedExtraIds: MB_EXTRAS_AMG,
  },
  ...BMW_MODELS,
  ...VW_MODELS,
  ...RENAULT_MODELS,
  ...PORSCHE_MODELS,
  ...FERRARI_MODELS,
  ...LAMBORGHINI_MODELS,
  ...MASERATI_MODELS,
  ...TOYOTA_MODELS,
  ...ROLLS_ROYCE_MODELS,
  ...MAN_MODELS,
  ...KIA_MODELS,
  ...MAXUS_MODELS,
];

export const SHOWROOM_BRANDS: ShowroomBrandName[] = [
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
  'Rolls-Royce',
  'MAN',
  'Kia',
  'Maxus',
];

// Legacy exports kept for backward compatibility with DrivingSceneAI & Garage quick tools
export const CAR_PAINTS = AUDI_CATALOG.paints;
export const CAR_WHEELS = [
  { id: 'classic_17', name: '18" Klasyczne Srebrne', sizeInch: 18, hex: '#cbd5e1', spokeStyle: 'classic' as CarWheelSpokeStyle, price: 0 },
  { id: 'sport_19', name: '19" Sport Dwukolorowe', sizeInch: 19, hex: '#94a3b8', spokeStyle: 'sport' as CarWheelSpokeStyle, price: 2500 },
  { id: 'multispoke_19', name: '20" Wieloramienne Turbine', sizeInch: 20, hex: '#d1d5db', spokeStyle: 'multispoke' as CarWheelSpokeStyle, price: 4000 },
  { id: 'forged_20_black', name: '21" Czarne Matowe Mesh', sizeInch: 21, hex: '#1e293b', spokeStyle: 'mesh' as CarWheelSpokeStyle, price: 6000 },
  { id: 'motorsport_21_gold', name: '22" Performance Exclusive', sizeInch: 22, hex: '#334155', spokeStyle: 'motorsport' as CarWheelSpokeStyle, price: 8000 },
];
export const CAR_CALIPERS = [
  { id: 'silver', name: 'Srebrne standard', hex: '#94a3b8', price: 0 },
  { id: 'red', name: 'Czerwone Sport', hex: '#dc2626', price: 0 },
  { id: 'yellow', name: 'Żółte Ceramiczne', hex: '#facc15', price: 0 },
];
export const CAR_INTERIORS = AUDI_CATALOG.upholsteries;
export const CAR_ENGINES = [
  { id: 'factory', name: 'Silnik fabryczny', drive: 'AWD' as const, hpMultiplier: 1.0, priceDelta: 0 },
];

export type UnderDashBackdropPattern = 'solid' | 'alcantara' | 'carbon' | 'brushed';

export interface UnderDashBackdropOption {
  id: string;
  name: string;
  shortName: string;
  hex: string;
  hexEnd: string;
  borderHex: string;
  isLight: boolean;
  pattern: UnderDashBackdropPattern;
  price: number;
  description: string;
}

export const DEFAULT_UNDER_DASH_BACKDROP_ID = 'ciemne_obsydian';

export const UNDER_DASH_BACKDROP_CATALOG: UnderDashBackdropOption[] = [
  {
    id: 'ciemne_obsydian',
    name: 'Ciemne obsydianowe (Standard)',
    shortName: 'Ciemne',
    hex: '#0c1018',
    hexEnd: '#04060a',
    borderHex: '#1f2937',
    isLight: false,
    pattern: 'solid',
    price: 0,
    description: 'Fabryczne ciemne tło maskujące pustą przestrzeń pod deską rozdzielczą i kierownicą.',
  },
  {
    id: 'czern_aksamitna',
    name: 'Czerń aksamitna (Alcantara)',
    shortName: 'Aksamitna czerń',
    hex: '#16161b',
    hexEnd: '#08080b',
    borderHex: '#27272a',
    isLight: false,
    pattern: 'alcantara',
    price: 450,
    description: 'Głęboko czarne, matowe wykończenie w stylu alcantary bez refleksów świetlnych.',
  },
  {
    id: 'grafit_mat',
    name: 'Grafit matowy (Titanium)',
    shortName: 'Grafit',
    hex: '#2b323d',
    hexEnd: '#141820',
    borderHex: '#475569',
    isLight: false,
    pattern: 'solid',
    price: 550,
    description: 'Nowoczesne wykończenie w chłodnym ciemnoszarym odcieniu.',
  },
  {
    id: 'biala_perla',
    name: 'Białe perłowe',
    shortName: 'Białe',
    hex: '#f8fafc',
    hexEnd: '#dfe6f0',
    borderHex: '#cbd5e1',
    isLight: true,
    pattern: 'solid',
    price: 1200,
    description: 'Czyste, jasne białe tło nadające wnętrzu nowoczesny i prestiżowy kontrast.',
  },
  {
    id: 'kremowe_ekskluzywne',
    name: 'Kremowe ekskluzywne',
    shortName: 'Kremowe',
    hex: '#f6efe0',
    hexEnd: '#e2d2b4',
    borderHex: '#cbb896',
    isLight: true,
    pattern: 'alcantara',
    price: 1350,
    description: 'Ciepły kremowy odcień inspirowany luksusowymi limuzynami.',
  },
  {
    id: 'kosc_sloniowa',
    name: 'Kość słoniowa (Ivory)',
    shortName: 'Ivory',
    hex: '#fbf7ee',
    hexEnd: '#e8dbc2',
    borderHex: '#d4c3a3',
    isLight: true,
    pattern: 'solid',
    price: 1450,
    description: 'Szlachetny odcień kości słoniowej idealny do jasnych tapicerek.',
  },
  {
    id: 'bez_piaskowy',
    name: 'Beż piaskowy',
    shortName: 'Beżowe',
    hex: '#dfd2b8',
    hexEnd: '#bba782',
    borderHex: '#a38f6d',
    isLight: true,
    pattern: 'alcantara',
    price: 1100,
    description: 'Stonowany, ciepły beż świetnie współgrający z drewnem i skórą.',
  },
  {
    id: 'szampan_zloty',
    name: 'Szampańskie złoto',
    shortName: 'Szampańskie',
    hex: '#ebe1cc',
    hexEnd: '#c8b48b',
    borderHex: '#b39d72',
    isLight: true,
    pattern: 'brushed',
    price: 1950,
    description: 'Subtelny metaliczny szampan o eleganckim satynowym połysku.',
  },
  {
    id: 'koniak_skorzany',
    name: 'Koniakowy skórzany',
    shortName: 'Koniak',
    hex: '#8f4c24',
    hexEnd: '#512811',
    borderHex: '#a86438',
    isLight: false,
    pattern: 'alcantara',
    price: 1800,
    description: 'Klasyczny brąz koniakowy spotykany w autach klasy GT i premium.',
  },
  {
    id: 'braz_czekoladowy',
    name: 'Brąz czekoladowy (Espresso)',
    shortName: 'Espresso',
    hex: '#4f3224',
    hexEnd: '#261710',
    borderHex: '#6b4735',
    isLight: false,
    pattern: 'solid',
    price: 1400,
    description: 'Ciemny, głęboki odcień palonej kawy i czekolady.',
  },
  {
    id: 'terakota_miedz',
    name: 'Terakota miedziana',
    shortName: 'Terakota',
    hex: '#9a3b18',
    hexEnd: '#541e0b',
    borderHex: '#b85028',
    isLight: false,
    pattern: 'alcantara',
    price: 1650,
    description: 'Odważny, ciepły akcent miedzianej terakoty.',
  },
  {
    id: 'czerwien_karminowa',
    name: 'Czerwień karminowa (Sport)',
    shortName: 'Czerwone',
    hex: '#8f1d1d',
    hexEnd: '#430909',
    borderHex: '#b91c1c',
    isLight: false,
    pattern: 'alcantara',
    price: 1650,
    description: 'Sportowa, intensywna czerwień nawiązująca do włoskich supersamochodów.',
  },
  {
    id: 'bordo_krolewskie',
    name: 'Bordo królewskie (Burgundy)',
    shortName: 'Bordo',
    hex: '#611e31',
    hexEnd: '#2c0c16',
    borderHex: '#882c47',
    isLight: false,
    pattern: 'solid',
    price: 1750,
    description: 'Szlachetne, głębokie bordo idealne do czarnych i kremowych wnętrz.',
  },
  {
    id: 'granat_nocny',
    name: 'Granat nocny (Navy)',
    shortName: 'Granatowe',
    hex: '#1c2f66',
    hexEnd: '#0b1433',
    borderHex: '#2f4b99',
    isLight: false,
    pattern: 'alcantara',
    price: 1350,
    description: 'Elegancki, głęboki granat dający spokojny kontrast pod kierownicą.',
  },
  {
    id: 'blekit_lodowy',
    name: 'Błękit lodowy',
    shortName: 'Błękitne',
    hex: '#dbeafe',
    hexEnd: '#b4d1f7',
    borderHex: '#93c5fd',
    isLight: true,
    pattern: 'solid',
    price: 1500,
    description: 'Chłodny, jasny błękit rozświetlający dolną strefę kokpitu.',
  },
  {
    id: 'zielen_butelkowa',
    name: 'Zieleń butelkowa (British Racing)',
    shortName: 'Zielone',
    hex: '#175731',
    hexEnd: '#072b16',
    borderHex: '#227a45',
    isLight: false,
    pattern: 'alcantara',
    price: 1600,
    description: 'Ikoniczna ciemna zieleń brytyjskich limuzyn i coupe.',
  },
  {
    id: 'pudrowy_roz',
    name: 'Pudrowy róż (Rose Quartz)',
    shortName: 'Różowe',
    hex: '#f4dce5',
    hexEnd: '#d9b1c1',
    borderHex: '#d29bb2',
    isLight: true,
    pattern: 'solid',
    price: 1550,
    description: 'Miękki, stylowy pudrowy róż o satynowym wykończeniu.',
  },
  {
    id: 'lawenda_satyna',
    name: 'Lawenda satynowa',
    shortName: 'Lawendowe',
    hex: '#ead9ff',
    hexEnd: '#c7aaef',
    borderHex: '#b48ee8',
    isLight: true,
    pattern: 'solid',
    price: 1550,
    description: 'Delikatny pastelowy odcień lawendy dla unikalnego wnętrza.',
  },
  {
    id: 'karbon_3d',
    name: 'Włókno węglowe (Carbon 3D)',
    shortName: 'Carbon 3D',
    hex: '#1d2129',
    hexEnd: '#0a0c10',
    borderHex: '#3f4756',
    isLight: false,
    pattern: 'carbon',
    price: 2400,
    description: 'Sportowy splot włókna węglowego 3D pod deską i kierownicą.',
  },
  {
    id: 'szczotkowane_alu',
    name: 'Szczotkowane aluminium',
    shortName: 'Aluminium',
    hex: '#d5dde7',
    hexEnd: '#99a8bb',
    borderHex: '#64748b',
    isLight: true,
    pattern: 'brushed',
    price: 2100,
    description: 'Jasna, metaliczna faktura szczotkowanego aluminium.',
  },
];

export function getUnderDashBackdropById(id?: string | null): UnderDashBackdropOption {
  if (id) {
    const found = UNDER_DASH_BACKDROP_CATALOG.find((opt) => opt.id === id);
    if (found) return found;
  }
  return UNDER_DASH_BACKDROP_CATALOG[0];
}

export function getUnderDashBackdropCss(
  id?: string | null,
  options?: { isNight?: boolean }
): { backgroundColor: string; backgroundImage: string; borderColor: string } {
  const opt = getUnderDashBackdropById(id);
  const nightShade = options?.isNight
    ? opt.isLight
      ? 'linear-gradient(180deg, rgba(2,6,23,0.34) 0%, rgba(2,6,23,0.48) 100%), '
      : 'linear-gradient(180deg, rgba(2,6,23,0.22) 0%, rgba(2,6,23,0.36) 100%), '
    : '';
  const baseGrad = `linear-gradient(180deg, ${opt.hex} 0%, ${opt.hexEnd} 100%)`;

  if (opt.pattern === 'carbon') {
    return {
      backgroundColor: opt.hexEnd,
      backgroundImage: `${nightShade}repeating-linear-gradient(45deg, rgba(255,255,255,0.06) 0 3px, rgba(0,0,0,0.28) 3px 6px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.04) 0 2px, transparent 2px 6px), ${baseGrad}`,
      borderColor: opt.borderHex,
    };
  }
  if (opt.pattern === 'brushed') {
    return {
      backgroundColor: opt.hexEnd,
      backgroundImage: `${nightShade}repeating-linear-gradient(0deg, rgba(255,255,255,0.12) 0 1px, rgba(0,0,0,0.06) 1px 3px), ${baseGrad}`,
      borderColor: opt.borderHex,
    };
  }
  if (opt.pattern === 'alcantara') {
    return {
      backgroundColor: opt.hexEnd,
      backgroundImage: `${nightShade}radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), ${baseGrad}`,
      borderColor: opt.borderHex,
    };
  }
  return {
    backgroundColor: opt.hexEnd,
    backgroundImage: `${nightShade}${baseGrad}`,
    borderColor: opt.borderHex,
  };
}

export function getSpriteSpecForCar(
  _config: Pick<CarConfiguration, 'brand' | 'modelId' | 'bodyType' | 'modelName'>
): Car2DSpriteSpec | null {
  return null;
}

/**
 * Returns a valid default draft configuration strictly honoring model eligibility rules.
 */
export function getDefaultDraftForModel(model: CarModelSpec): SavedModelDraftConfig {
  const catalog = getBrandCatalog(model.brand);
  const defaultPaint = catalog.paints[0];
  const defaultSize = model.allowedWheelSizes[0] ?? 18;
  const defaultPattern = model.allowedWheelPatterns[0] ?? catalog.wheelPatterns[0].id;
  const defaultFinish = model.allowedWheelFinishes[0] ?? catalog.wheelFinishes[0].id;
  const defaultUpholstery = model.allowedUpholsteryIds[0] ?? catalog.upholsteries[0].id;

  return {
    paintId: defaultPaint.id,
    customPaintHue: undefined,
    wheelSizeInch: defaultSize,
    wheelPatternId: defaultPattern,
    wheelFinishId: defaultFinish,
    customWheelHex: undefined,
    customCaliperHex: undefined,
    upholsteryId: defaultUpholstery,
    customUpholsteryHex: undefined,
    customInteriorAccentHex: undefined,
    underDashBackdropId: DEFAULT_UNDER_DASH_BACKDROP_ID,
    extraIds: [],
    safetyPackageIds: [],
    cargoVariantIndex: model.cargoBodyVariants?.length ? 0 : undefined,
  };
}

/**
 * Sanitizes any saved draft so unavailable options for the specific model can NEVER apply,
 * and deduplicates extras & mutually exclusive groups (preventing any double counting).
 */
export function sanitizeDraftForModel(
  model: CarModelSpec,
  draft?: Partial<SavedModelDraftConfig> | null
): SavedModelDraftConfig {
  const fallback = getDefaultDraftForModel(model);
  if (!draft) return fallback;

  const catalog = getBrandCatalog(model.brand);
  const paintValid = catalog.paints.some((p) => p.id === draft.paintId);
  const paintId = paintValid && draft.paintId ? draft.paintId : fallback.paintId;
  const selectedPaint = catalog.paints.find((p) => p.id === paintId) ?? catalog.paints[0];

  const wheelSizeInch =
    draft.wheelSizeInch && model.allowedWheelSizes.includes(draft.wheelSizeInch)
      ? draft.wheelSizeInch
      : fallback.wheelSizeInch;

  const wheelPatternId =
    draft.wheelPatternId && model.allowedWheelPatterns.includes(draft.wheelPatternId)
      ? draft.wheelPatternId
      : fallback.wheelPatternId;

  const wheelFinishId =
    draft.wheelFinishId && model.allowedWheelFinishes.includes(draft.wheelFinishId)
      ? draft.wheelFinishId
      : fallback.wheelFinishId;

  const upholsteryId =
    draft.upholsteryId && model.allowedUpholsteryIds.includes(draft.upholsteryId)
      ? draft.upholsteryId
      : fallback.upholsteryId;

  // Deduplicate extras and enforce exclusive groups (e.g. only 1 inlay active at a time)
  const rawExtras = Array.isArray(draft.extraIds) ? draft.extraIds : [];
  const seenIds = new Set<string>();
  const seenGroups = new Set<string>();
  const cleanExtras: string[] = [];

  for (let i = rawExtras.length - 1; i >= 0; i--) {
    const id = rawExtras[i];
    if (!model.allowedExtraIds.includes(id) || seenIds.has(id)) continue;
    const opt = catalog.extras.find((e) => e.id === id);
    if (!opt) continue;
    if (opt.exclusiveGroup) {
      if (seenGroups.has(opt.exclusiveGroup)) continue;
      seenGroups.add(opt.exclusiveGroup);
    }
    seenIds.add(id);
    cleanExtras.unshift(id);
  }

  const validSafetyIds = new Set<SafetyPackageId>(['safety_city', 'safety_highway', 'safety_night']);
  const rawSafety = Array.isArray(draft.safetyPackageIds) ? draft.safetyPackageIds : [];
  const cleanSafety: SafetyPackageId[] = [];
  for (const sId of rawSafety) {
    if (validSafetyIds.has(sId) && !cleanSafety.includes(sId)) {
      cleanSafety.push(sId);
    }
  }

  const variantCount = model.cargoBodyVariants?.length ?? 0;
  const cargoVariantIndex =
    variantCount > 0
      ? typeof draft.cargoVariantIndex === 'number' &&
        Number.isInteger(draft.cargoVariantIndex) &&
        draft.cargoVariantIndex >= 0 &&
        draft.cargoVariantIndex < variantCount
        ? draft.cargoVariantIndex
        : 0
      : undefined;

  return {
    paintId,
    customPaintHue: selectedPaint.allowCustomHue ? draft.customPaintHue : undefined,
    wheelSizeInch,
    wheelPatternId,
    wheelFinishId,
    customWheelHex: draft.customWheelHex,
    customCaliperHex: draft.customCaliperHex,
    upholsteryId,
    customUpholsteryHex: draft.customUpholsteryHex,
    customInteriorAccentHex: draft.customInteriorAccentHex,
    underDashBackdropId: getUnderDashBackdropById(draft.underDashBackdropId).id,
    extraIds: cleanExtras,
    safetyPackageIds: cleanSafety,
    cargoVariantIndex,
  };
}

/**
 * Exact deterministic price calculator:
 * Final price = Base model price + Paint + Wheel size + Wheel finish + Upholstery + Unique Extras + Safety Packages.
 * Switching any option replaces the previous option price automatically (zero double-counting).
 */
export function calculateModelConfiguration(
  model: CarModelSpec,
  rawDraft?: Partial<SavedModelDraftConfig> | null
): {
  draft: SavedModelDraftConfig;
  breakdown: CarPriceBreakdown;
  totalPrice: number;
  totalHp: number;
  monthlyUpkeep: number;
  config: CarConfiguration;
} {
  const catalog = getBrandCatalog(model.brand);
  const draft = sanitizeDraftForModel(model, rawDraft);

  const paint = catalog.paints.find((p) => p.id === draft.paintId) ?? catalog.paints[0];
  const wheelSize = catalog.wheelSizes.find((s) => s.sizeInch === draft.wheelSizeInch) ?? catalog.wheelSizes[0];
  const wheelPattern = catalog.wheelPatterns.find((p) => p.id === draft.wheelPatternId) ?? catalog.wheelPatterns[0];
  const wheelFinish = catalog.wheelFinishes.find((f) => f.id === draft.wheelFinishId) ?? catalog.wheelFinishes[0];
  const upholstery = catalog.upholsteries.find((u) => u.id === draft.upholsteryId) ?? catalog.upholsteries[0];
  const underDashBackdrop = getUnderDashBackdropById(draft.underDashBackdropId);
  const activeExtras = draft.extraIds
    .map((id) => catalog.extras.find((e) => e.id === id))
    .filter((e): e is BrandExtraOption => Boolean(e));

  const activeSafetyPackages = (draft.safetyPackageIds ?? [])
    .map((id) => OPTIONAL_SAFETY_PACKAGES.find((p) => p.id === id))
    .filter((p): p is SafetyPackageSpec => Boolean(p));

  const selectedCargoVariant =
    model.cargoBodyVariants && model.cargoBodyVariants.length > 0
      ? model.cargoBodyVariants[draft.cargoVariantIndex ?? 0] ?? model.cargoBodyVariants[0]
      : undefined;
  const variantPriceDelta = selectedCargoVariant?.priceDelta ?? 0;
  const effectiveBasePrice = model.basePrice + variantPriceDelta;

  const extrasPrice = activeExtras.reduce((sum, item) => sum + item.price, 0);
  const safetyPackagesPrice = activeSafetyPackages.reduce((sum, pkg) => sum + pkg.price, 0);
  const totalPrice =
    effectiveBasePrice +
    paint.price +
    wheelSize.price +
    wheelPattern.price +
    wheelFinish.price +
    upholstery.price +
    underDashBackdrop.price +
    extrasPrice +
    safetyPackagesPrice;

  const breakdown: CarPriceBreakdown = {
    basePrice: effectiveBasePrice,
    paintPrice: paint.price,
    wheelSizePrice: wheelSize.price,
    wheelPatternPrice: wheelPattern.price,
    wheelFinishPrice: wheelFinish.price,
    upholsteryPrice: upholstery.price,
    underDashBackdropPrice: underDashBackdrop.price,
    extrasPrice,
    safetyPackagesPrice,
    totalPrice,
  };

  const isPerformance = model.series === 'performance';
  const isSport = model.series === 'sport' || isPerformance;
  const hasBlackPack =
    draft.extraIds.includes('mb_night') ||
    draft.extraIds.includes('bmw_shadow_line') ||
    draft.extraIds.includes('vw_pkg_black_style') ||
    draft.extraIds.includes('vw_pkg_black_ed') ||
    draft.extraIds.includes('ren_pkg_black') ||
    draft.extraIds.includes('por_pkg_black') ||
    draft.extraIds.includes('lam_style_black');
  const hasCarbon =
    draft.extraIds.includes('mb_carbon') ||
    draft.extraIds.includes('audi_trim_carbon') ||
    draft.extraIds.includes('bmw_pkg_carbon') ||
    draft.extraIds.includes('por_int_carbon') ||
    draft.extraIds.includes('por_pkg_carbon_ext') ||
    draft.extraIds.includes('por_pkg_sportdesign_carbon') ||
    draft.extraIds.includes('fer_ext_carbon') ||
    draft.extraIds.includes('fer_int_carbon') ||
    draft.extraIds.includes('fer_assetto_fiorano') ||
    draft.extraIds.includes('lam_ext_carbon_upper') ||
    draft.extraIds.includes('lam_int_carbon') ||
    draft.extraIds.includes('lam_alleggerita') ||
    draft.extraIds.includes('mas_ext_carbon') ||
    draft.extraIds.includes('mas_int_carbon');
  const hasPccb =
    draft.extraIds.includes('por_pccb') ||
    draft.extraIds.includes('fer_brembo_ccmr') ||
    draft.extraIds.includes('lam_ccb_brakes') ||
    draft.extraIds.includes('mas_brembo_ccm');
  const hasSportWheel = Boolean(wheelFinish.isSportAccent);
  const caliperHex = hasPccb
    ? '#facc15'
    : model.id.includes('_r') && model.brand === 'Volkswagen'
    ? '#2563eb'
    : isPerformance || hasSportWheel || draft.extraIds.includes('bmw_m_brakes') || draft.extraIds.includes('vw_sport_brakes')
    ? '#dc2626'
    : '#94a3b8';

  const trimLevel: 0 | 1 | 2 | 3 =
    model.series === 'performance'
      ? 3
      : model.series === 'sport' || model.series === 'luxury'
      ? 2
      : draft.extraIds.includes('mb_amg_line') ||
        draft.extraIds.includes('bmw_pkg_msport') ||
        draft.extraIds.includes('bmw_pkg_msport_pro') ||
        draft.extraIds.includes('vw_pkg_rline') ||
        draft.extraIds.includes('ren_pkg_alpine') ||
        draft.extraIds.includes('por_pkg_sportdesign') ||
        upholstery.id === 'audi_sline_sport'
      ? 1
      : 0;

  const computedVolumeM3 = selectedCargoVariant
    ? computeCargoVolumeM3(
        selectedCargoVariant.cargoLengthM,
        selectedCargoVariant.cargoWidthM,
        selectedCargoVariant.cargoHeightM,
        selectedCargoVariant.fallbackVolumeM3
      )
    : undefined;
  const resolvedFuelType: FuelType | undefined =
    model.fuelType ??
    (model.powertrain.toLowerCase().includes('elektrycz')
      ? 'Elektryczny'
      : model.powertrain.toLowerCase().includes('diesel') || model.powertrain.toLowerCase().includes('tdi') || model.powertrain.toLowerCase().includes('d-4d')
      ? 'Diesel'
      : undefined);

  const config: CarConfiguration = {
    brand: model.brand,
    modelId: model.id,
    modelName: model.model,
    bodyType: model.bodyType,
    trimLevel,
    trimName: selectedCargoVariant
      ? `${model.seriesLabel} · ${selectedCargoVariant.label}`
      : hasCarbon
      ? `${model.seriesLabel} · Carbon`
      : model.seriesLabel,
    engineId: 'factory',
    engineLabel: model.powertrain,
    drive: model.drive,
    hp: model.baseHp,
    paintId: paint.id,
    paintName: paint.name,
    paintHex: paint.hex,
    paintMetalness: paint.metalness,
    paintRoughness: paint.roughness,
    isMattePaint: Boolean(paint.isMatte),
    wheelId: `${wheelSize.sizeInch}_${wheelPattern.id}_${wheelFinish.id}`,
    wheelName: `${wheelSize.label} · ${wheelPattern.name} (${wheelFinish.name})`,
    wheelSizeInch: wheelSize.sizeInch,
    wheelPatternId: wheelPattern.id,
    wheelPatternName: wheelPattern.name,
    wheelFinishId: wheelFinish.id,
    wheelFinishName: wheelFinish.name,
    wheelHex: draft.customWheelHex || wheelFinish.hex,
    wheelStyle: wheelPattern.spokeStyle,
    blackPack: hasBlackPack,
    caliperId: draft.customCaliperHex
      ? 'custom'
      : isPerformance || hasSportWheel
      ? 'red'
      : 'silver',
    caliperHex: draft.customCaliperHex || caliperHex,
    interiorId: upholstery.id,
    interiorName: upholstery.name,
    interiorHex: draft.customUpholsteryHex || upholstery.hex,
    interiorAccentHex:
      draft.customInteriorAccentHex ||
      (draft.extraIds.includes('audi_stitching') ? '#dc2626' : upholstery.accentHex),
    interiorMaterial: upholstery.material,
    underDashBackdropId: underDashBackdrop.id,
    underDashBackdropName: underDashBackdrop.name,
    underDashBackdropHex: underDashBackdrop.hex,
    extraIds: [...draft.extraIds],
    extraNames: [
      ...activeExtras.map((e) => e.name),
      ...activeSafetyPackages.map((p) => p.name),
    ],
    safetyPackageIds: activeSafetyPackages.map((p) => p.id),
    safetyPackageNames: activeSafetyPackages.map((p) => p.name),
    standardSafetyCodes: STANDARD_GSR2_SAFETY_SYSTEMS.map((s) => s.code),
    fuelType: resolvedFuelType,
    displacementCc: model.displacementCc,
    isDeliveryVan: model.isDeliveryVan,
    isPassengerVariant: model.isPassengerVariant,
    cargoVariant: selectedCargoVariant?.label,
    cargoLengthM: selectedCargoVariant?.cargoLengthM,
    cargoWidthM: selectedCargoVariant?.cargoWidthM,
    cargoHeightM: selectedCargoVariant?.cargoHeightM,
    cargoVolumeM3: computedVolumeM3,
    cargoSpecsApproximate:
      selectedCargoVariant?.approximate ?? model.cargoSpecsApproximate,
    cargoCatalogVolumeNote: selectedCargoVariant?.catalogVolumeNote,
    gvwKg: selectedCargoVariant?.gvwKg ?? model.gvwKg,
    payloadKg: selectedCargoVariant?.payloadKg ?? model.payloadKg,
    isLowered: false,
    colorHue: draft.customPaintHue,
    wheelType: wheelPattern.id,
    package: isPerformance ? 'performance' : isSport ? 'sport' : 'standard',
  };

  const resolvedPhysics = resolveVehiclePhysicsSpec({ model, config });
  config.torqueNm = resolvedPhysics.torqueNm;
  config.massKg = resolvedPhysics.massKg;
  config.gearbox = resolvedPhysics.gearboxLabel;
  config.topSpeedKmh = resolvedPhysics.computedTopSpeedKmh;
  config.redlineRpm = resolvedPhysics.redlineRpm;
  config.aspiration = resolvedPhysics.aspiration;

  return {
    draft,
    breakdown,
    totalPrice,
    totalHp: model.baseHp,
    monthlyUpkeep: model.monthlyUpkeep,
    config,
  };
}

/**
 * Backward-compatible helper used by DrivingSceneAI traffic and quick preview utilities.
 */
export function calculateConfiguredPriceAndSpecs(
  spec: CarModelSpec,
  _trimLevel: 0 | 1 | 2 | 3,
  _engineId: string,
  paintId: string,
  _wheelId: string,
  _blackPack: boolean,
  _caliperId: string,
  _interiorId: string,
  _isLowered = false
): { totalPrice: number; totalHp: number; monthlyUpkeep: number; config: CarConfiguration } {
  const res = calculateModelConfiguration(spec, { paintId });
  return {
    totalPrice: res.totalPrice,
    totalHp: res.totalHp,
    monthlyUpkeep: res.monthlyUpkeep,
    config: res.config,
  };
}

export function estimateZeroToHundred(
  hp: number,
  bodyType: CarBodyType,
  drive: 'FWD' | 'RWD' | 'AWD',
  physicsExtra?: VehiclePhysicsInput
): string {
  const spec = resolveVehiclePhysicsSpec({
    ...physicsExtra,
    hp: physicsExtra?.hp ?? hp,
    bodyType: physicsExtra?.bodyType ?? bodyType,
    drive: physicsExtra?.drive ?? drive,
  });
  return `${spec.computedZeroToHundredSec.toFixed(1)} s`;
}

export function resolveCarDescriptiveNames(config: CarConfiguration): {
  paintName: string;
  wheelName: string;
  caliperName: string;
  interiorName: string;
} {
  const catalog = getBrandCatalog(config.brand);
  const paintName =
    config.paintName ??
    catalog.paints.find((p) => p.id === config.paintId)?.name ??
    'Lakier fabryczny';
  const wheelName =
    config.wheelName ??
    `${config.wheelSizeInch ?? 19}" ${config.wheelPatternName ?? 'Aluminiowe'}`;
  const caliperName = config.caliperHex === '#dc2626' ? 'Czerwone Sport' : 'Srebrne standard';
  const interiorName =
    config.interiorName ??
    catalog.upholsteries.find((u) => u.id === config.interiorId)?.name ??
    'Tapicerka fabryczna';

  return { paintName, wheelName, caliperName, interiorName };
}

export function generatePolishPlate(): string {
  const prefixes = ['WA', 'KR', 'DW', 'GD', 'PO', 'SK', 'EL', 'WE', 'WI'];
  const p = prefixes[Math.floor(Math.random() * prefixes.length)];
  const n = Math.floor(10000 + Math.random() * 89999);
  return `${p} ${n}`;
}

export function generateOlxListings(
  currentDate: string,
  count = 15,
  randomizeTrucks = false
): OlxCarListing[] {
  return generateRealisticUsedMarket(currentDate, count, randomizeTrucks);
}

export function calculateMonthlyAcPremium(
  carValue: number,
  year: number,
  isSportsOrPerf = false
): number {
  const safeVal = Math.max(4000, Number.isFinite(carValue) ? carValue : 15000);
  const rate = isSportsOrPerf
    ? 0.0062
    : year >= 2020
      ? 0.0048
      : year >= 2012
        ? 0.0052
        : 0.0058;
  return Math.max(95, Math.min(7500, Math.round((safeVal * rate) / 10) * 10));
}

export function getCarAdasCapabilities(
  car: Pick<OwnedCar, 'config' | 'year' | 'source' | 'tier' | 'equipment'> | null | undefined
): CarAdasCapabilities {
  if (!car) {
    return {
      hasGsr2Standard: false,
      hasIsaTsr: false,
      hasFcw: false,
      hasLaneAssist: false,
      hasDriverAttentionAlert: false,
      hasEmergencyPullOver: false,
      hasAebBraking: false,
      hasAutoLights: false,
      hasAbsEsc: false,
      hasEcall112: false,
      hasTpms: false,
      hasEdr: false,
      hasAirbags7: false,
      hasCitySafetyPkg: false,
      hasBsm: false,
      hasRcta: false,
      hasExitWarn: false,
      hasCam360: false,
      hasHighwayAdasPkg: false,
      hasAccStopGo: false,
      hasHighwayAssist: false,
      hasLca: false,
      hasEvasiveSteer: false,
      hasNightSafetyPkg: false,
      hasMatrixLed: false,
      hasNightVision: false,
      hasPreSafe: false,
      isModernVehicle: false,
      summaryLabel: 'Brak systemów ADAS',
      featuresList: [],
      standardSystems: [],
      installedSafetyPackages: [],
      missingSafetyPackages: [...OPTIONAL_SAFETY_PACKAGES],
    };
  }

  const modelId = (car.config?.modelId || '').toLowerCase();
  const modelName = (car.config?.modelName || '').toLowerCase();
  const brand = (car.config?.brand || '').toLowerCase();
  const extras = Array.isArray(car.config?.extraIds) ? car.config.extraIds : [];
  const safetyPkgIds = Array.isArray(car.config?.safetyPackageIds) ? car.config.safetyPackageIds : [];
  const trimLevel = car.config?.trimLevel ?? 0;
  const year = car.year || 2005;

  let hasGsr2Standard = false;
  let hasIsaTsr = false;
  let hasFcw = false;
  let hasLaneAssist = false;
  let hasDriverAttentionAlert = false;
  let hasEmergencyPullOver = false;
  let hasAebBraking = false;
  let hasAutoLights = false;
  let hasAbsEsc = year >= 2004;
  let hasEcall112 = year >= 2018;
  let hasTpms = year >= 2014;
  let hasEdr = year >= 2022;
  let hasAirbags7 = year >= 2018;

  const isShowroomCatalogCar =
    car.source === 'showroom' ||
    SHOWROOM_MODELS.some((m) => m.id === modelId);

  // Check optional packages from safetyPackageIds OR legacy brand extraIds
  const hasCitySafetyPkg =
    safetyPkgIds.includes('safety_city') ||
    extras.includes('fer_cam_360') ||
    extras.includes('lam_adas_360') ||
    extras.includes('ren_pkg_safety');

  const hasHighwayAdasPkg =
    safetyPkgIds.includes('safety_highway') ||
    extras.includes('mb_distronic') ||
    extras.includes('bmw_drive_pro') ||
    extras.includes('vw_travel_assist') ||
    extras.includes('por_innodrive') ||
    extras.includes('mas_adas_l2') ||
    extras.includes('toy_safety_sense_3') ||
    (extras.includes('ren_acc') && extras.includes('ren_lane_keep'));

  const hasNightSafetyPkg =
    safetyPkgIds.includes('safety_night') ||
    extras.includes('rr_night_vision') ||
    extras.includes('audi_hd_matrix') ||
    extras.includes('mb_digital_light') ||
    extras.includes('por_hd_matrix');

  if (isShowroomCatalogCar || year >= 2022) {
    // Nowoczesne modele salonowe (homologacja UE GSR2 - 11 systemów w cenie pojazdu)
    hasGsr2Standard = true;
    hasAebBraking = true;
    hasFcw = true;
    hasLaneAssist = true;
    hasIsaTsr = true;
    hasDriverAttentionAlert = true;
    hasAutoLights = true;
    hasAbsEsc = true;
    hasEcall112 = true;
    hasTpms = true;
    hasEdr = true;
    hasAirbags7 = true;

    const isMidOrLuxuryShowroom =
      brand === 'audi'
        ? !modelId.includes('q3') && !modelId.includes('q4')
        : brand === 'mercedes-benz'
          ? !['mb_a', 'mb_cla', 'mb_gla', 'mb_glb', 'mb_eqa', 'mb_eqb'].some((p) => modelId.startsWith(p))
          : brand === 'bmw'
            ? !['bmw_z4', 'bmw_ix1', 'bmw_ix2', 'bmw_m2'].includes(modelId)
            : brand === 'volkswagen'
              ? ['vw_passat', 'vw_tiguan', 'vw_id_tiguan', 'vw_id4', 'vw_tayron', 'vw_id7', 'vw_id7_tourer', 'vw_touareg', 'vw_golf_r', 'vw_golf_variant_r'].includes(modelId)
              : brand === 'renault'
                ? ['ren_megane_etech', 'ren_scenic_etech', 'ren_austral', 'ren_espace', 'ren_rafale'].includes(modelId)
                : brand === 'porsche'
                  ? !modelId.includes('gt3') && modelId !== 'por_911'
                  : brand === 'ferrari'
                    ? ['fer_purosangue', 'fer_amalfi', 'fer_amalfi_spider', 'fer_roma_spider', 'fer_12cilindri', 'fer_12cilindri_spider'].includes(modelId)
                    : brand === 'lamborghini'
                      ? modelId.startsWith('lam_urus') || modelId === 'lam_revuelto' || modelId === 'lam_temerario'
                      : brand === 'maserati'
                        ? modelId !== 'mas_mcxtrema' && modelId !== 'mas_gt2_stradale'
                        : brand === 'toyota'
                          ? ['toy_camry', 'toy_rav4', 'toy_land_cruiser', 'toy_bz4x', 'toy_bz4x_touring', 'toy_mirai', 'toy_prius_plugin', 'toy_chr_plugin', 'toy_chr_plus', 'toy_proace_max', 'toy_proace_max_electric'].includes(modelId)
                          : brand === 'rolls-royce' || brand === 'kia'
                            ? true
                            : brand === 'man' || brand === 'maxus'
                              ? true
                              : false;

    const isTrackPurist =
      modelId.includes('gt3_rs') ||
      modelId === 'bmw_z4' ||
      modelId === 'fer_daytona_sp3' ||
      modelId === 'fer_f80' ||
      modelId.includes('sf90_xx') ||
      modelId.includes('fenomeno') ||
      modelId === 'mas_mcxtrema';
    hasEmergencyPullOver =
      hasHighwayAdasPkg || (!isTrackPurist && (isMidOrLuxuryShowroom || trimLevel >= 2));
  } else if (modelId.startsWith('used_')) {
    if (modelId === 'used_mercedes_c_w204') {
      hasAutoLights = year >= 2007;
      hasDriverAttentionAlert = year >= 2009;
    } else if (modelId === 'used_mercedes_e_w212') {
      hasAutoLights = true;
      hasDriverAttentionAlert = true;
      hasAebBraking = year >= 2010;
      hasFcw = year >= 2010;
      hasLaneAssist = year >= 2013;
    } else if (modelId === 'used_mercedes_s_w221') {
      hasAutoLights = true;
      hasDriverAttentionAlert = year >= 2009;
      hasAebBraking = year >= 2009;
      hasFcw = year >= 2009;
      hasLaneAssist = year >= 2010;
    } else if (modelId === 'used_bmw_5_f10' || modelId === 'used_bmw_7_f01') {
      hasAutoLights = true;
      hasDriverAttentionAlert = year >= 2011;
      hasAebBraking = year >= 2013;
      hasFcw = year >= 2013;
    } else if (modelId === 'used_bmw_x5_f15') {
      hasAutoLights = true;
      hasDriverAttentionAlert = true;
      hasAebBraking = year >= 2014;
      hasFcw = year >= 2014;
    } else if (modelId === 'used_audi_a5_8t') {
      hasAutoLights = year >= 2009;
      hasDriverAttentionAlert = year >= 2012;
      hasAebBraking = year >= 2012;
      hasFcw = year >= 2012;
      hasLaneAssist = year >= 2012;
    } else if (modelId === 'used_audi_a6_c7' || modelId === 'used_audi_a7_c7') {
      hasAutoLights = true;
      hasDriverAttentionAlert = true;
      hasAebBraking = year >= 2012;
      hasFcw = year >= 2012;
      hasLaneAssist = year >= 2012;
    } else if (modelId === 'used_porsche_cayenne_958') {
      hasAutoLights = true;
      hasDriverAttentionAlert = year >= 2015;
      hasAebBraking = year >= 2015;
      hasFcw = year >= 2015;
    } else if (modelId === 'used_audi_q7_4m') {
      hasAutoLights = true;
      hasDriverAttentionAlert = true;
      hasAebBraking = true;
      hasFcw = true;
      hasLaneAssist = true;
      hasIsaTsr = true;
      hasEmergencyPullOver = year >= 2018;
    }
  } else {
    if (year >= 2016) {
      hasAutoLights = true;
      hasAebBraking = true;
      hasFcw = true;
      hasDriverAttentionAlert = true;
    }
    if (year >= 2019) {
      hasLaneAssist = true;
      hasIsaTsr = true;
    }
    if (
      year >= 2021 &&
      (car.config?.bodyType === 'sedan' ||
        car.config?.bodyType === 'suv' ||
        modelName.includes('amg') ||
        modelName.includes('maybach') ||
        modelName.includes('q7') ||
        modelName.includes('q8') ||
        modelName.includes('x5') ||
        modelName.includes('x7') ||
        modelName.includes('taycan') ||
        modelName.includes('panamera') ||
        year >= 2023)
    ) {
      hasEmergencyPullOver = true;
    }
  }

  // Optional packages unlock their systems even if retrofitted
  const hasBsm = hasCitySafetyPkg;
  const hasRcta = hasCitySafetyPkg;
  const hasExitWarn = hasCitySafetyPkg;
  const hasCam360 = hasCitySafetyPkg;

  const hasAccStopGo = hasHighwayAdasPkg;
  const hasHighwayAssist = hasHighwayAdasPkg;
  const hasLca = hasHighwayAdasPkg;
  const hasEvasiveSteer = hasHighwayAdasPkg;

  const hasMatrixLed = hasNightSafetyPkg;
  const hasNightVision = hasNightSafetyPkg;
  const hasPreSafe = hasNightSafetyPkg;

  if (hasHighwayAdasPkg) {
    hasLaneAssist = true;
    hasAebBraking = true;
    hasFcw = true;
    hasEmergencyPullOver = true;
  }

  const installedSafetyPackages = OPTIONAL_SAFETY_PACKAGES.filter((pkg) => {
    if (pkg.id === 'safety_city') return hasCitySafetyPkg;
    if (pkg.id === 'safety_highway') return hasHighwayAdasPkg;
    if (pkg.id === 'safety_night') return hasNightSafetyPkg;
    return false;
  });

  const missingSafetyPackages = OPTIONAL_SAFETY_PACKAGES.filter(
    (pkg) => !installedSafetyPackages.some((inst) => inst.id === pkg.id)
  );

  const standardSystems: SafetySystemSpec[] = hasGsr2Standard
    ? STANDARD_GSR2_SAFETY_SYSTEMS
    : STANDARD_GSR2_SAFETY_SYSTEMS.filter((s) => {
        if (s.code === 'AEB') return hasAebBraking;
        if (s.code === 'FCW') return hasFcw;
        if (s.code === 'LKA') return hasLaneAssist;
        if (s.code === 'ISA' || s.code === 'TSR') return hasIsaTsr;
        if (s.code === 'DDAW') return hasDriverAttentionAlert;
        if (s.code === 'ABS_ESC') return hasAbsEsc;
        if (s.code === 'ECALL') return hasEcall112;
        if (s.code === 'TPMS') return hasTpms;
        if (s.code === 'EDR') return hasEdr;
        if (s.code === 'AIRBAGS_7') return hasAirbags7;
        return false;
      });

  const featuresList: string[] = [];
  if (hasGsr2Standard) {
    featuresList.push('Standard GSR2 (11 systemów: AEB, FCW, LKA, ISA, TSR, DDAW, ESP, eCall 112, TPMS, EDR, 7x Airbags)');
  } else {
    if (hasAutoLights) featuresList.push('Automatyczne światła');
    if (hasLaneAssist) featuresList.push('Utrzymanie pasa (LKA)');
    if (hasAebBraking) featuresList.push('Hamowanie awaryjne (AEB)');
    if (hasIsaTsr) featuresList.push('Rozpoznawanie znaków (ISA/TSR)');
    if (hasDriverAttentionAlert) featuresList.push('Ostrzeżenie zmęczenia (DDAW)');
    if (hasEmergencyPullOver) featuresList.push('Awaryjny zjazd na pobocze');
  }
  if (hasCitySafetyPkg) featuresList.push('Pakiet Miejski (BSM, RCTA, Exit Warning, Kamery 360°)');
  if (hasHighwayAdasPkg) featuresList.push('Pakiet ADAS Pro (ACC Stop&Go, Highway Assist, LCA, Evasive Steer)');
  if (hasNightSafetyPkg) featuresList.push('Pakiet Nocny (Matrix LED, Night Vision IR, Pre-Safe)');

  const isModernVehicle = hasGsr2Standard || featuresList.length > 0;
  const summaryLabel = isModernVehicle
    ? featuresList.join(' · ')
    : 'Klasyczne auto — brak systemów ADAS';

  return {
    hasGsr2Standard,
    hasIsaTsr,
    hasFcw,
    hasLaneAssist,
    hasDriverAttentionAlert,
    hasEmergencyPullOver,
    hasAebBraking,
    hasAutoLights,
    hasAbsEsc,
    hasEcall112,
    hasTpms,
    hasEdr,
    hasAirbags7,
    hasCitySafetyPkg,
    hasBsm,
    hasRcta,
    hasExitWarn,
    hasCam360,
    hasHighwayAdasPkg,
    hasAccStopGo,
    hasHighwayAssist,
    hasLca,
    hasEvasiveSteer,
    hasNightSafetyPkg,
    hasMatrixLed,
    hasNightVision,
    hasPreSafe,
    isModernVehicle,
    summaryLabel,
    featuresList,
    standardSystems,
    installedSafetyPackages,
    missingSafetyPackages,
  };
}

export function carHasFactoryDriveModes(
  car: Pick<OwnedCar, 'config' | 'year' | 'source' | 'isTruckCatC'> | null | undefined
): boolean {
  if (!car) return false;
  const year = car.year || 2005;
  const modelId = (car.config?.modelId || '').toLowerCase();
  const modelName = (car.config?.modelName || '').toLowerCase();
  const brand = (car.config?.brand || '').toLowerCase();
  const isTruck =
    modelId.startsWith('used_truck_') ||
    Boolean(car.isTruckCatC || car.config?.isTruckCatC);
  const isClassicWorkVan =
    modelId === 'used_vw_transporter_t5' ||
    modelId === 'used_renault_master_3' ||
    modelId === 'used_fiat_ducato_250' ||
    modelId === 'used_van_fiat_ducato' ||
    modelId === 'used_van_peugeot_boxer' ||
    modelId === 'used_van_renault_master' ||
    modelId === 'used_van_vw_crafter' ||
    modelId === 'used_van_ford_transit' ||
    modelId === 'used_van_iveco_daily';

  if (isTruck && year < 2022) return false;
  if (isClassicWorkVan && year < 2021) return false;

  const isShowroomCatalogCar =
    car.source === 'showroom' ||
    SHOWROOM_MODELS.some((m) => m.id === modelId);

  if (isShowroomCatalogCar || year >= 2016) return true;

  if (
    modelId === 'used_bmw_7_f01' ||
    modelId === 'used_bmw_5_f10' ||
    modelId === 'used_bmw_x5_f15' ||
    modelId === 'used_audi_a6_c7' ||
    modelId === 'used_audi_a7_c7' ||
    modelId === 'used_audi_q7_4m' ||
    modelId === 'used_porsche_cayenne_958' ||
    (modelId === 'used_audi_a5_8t' && year >= 2012)
  ) {
    return true;
  }

  if (
    year >= 2008 &&
    (brand.includes('ferrari') ||
      brand.includes('lamborghini') ||
      brand.includes('porsche') ||
      brand.includes('maserati') ||
      modelName.includes('amg') ||
      /\bm[3456]\b/i.test(modelName) ||
      /\brs\d\b/i.test(modelName))
  ) {
    return true;
  }

  return false;
}

export interface CarAmbientLightingCapabilities {
  hasAmbientLighting: boolean;
  defaultColorHex: string;
  supportsMultiZone: boolean;
  reasonLabel: string;
}

export interface AmbientLightingCarInput {
  year?: number;
  source?: string;
  isTruckCatC?: boolean;
  motoSpec?: unknown;
  config?: {
    brand?: string;
    modelId?: string;
    modelName?: string;
    extraIds?: string[];
    equipment?: string[];
    isTruckCatC?: boolean;
    isDeliveryVan?: boolean;
  } | null;
}

export function getCarAmbientLightingCapabilities(
  car: AmbientLightingCarInput | null | undefined
): CarAmbientLightingCapabilities {
  if (!car || car.motoSpec) {
    return {
      hasAmbientLighting: false,
      defaultColorHex: '#38bdf8',
      supportsMultiZone: false,
      reasonLabel: 'Brak fabrycznego oświetlenia Ambient LED',
    };
  }

  const year = car.year || 2005;
  const brand = (car.config?.brand || '').toLowerCase();
  const modelId = (car.config?.modelId || '').toLowerCase();
  const modelName = (car.config?.modelName || '').toLowerCase();
  const extraIds = Array.isArray(car.config?.extraIds) ? car.config.extraIds : [];
  const equipment = Array.isArray(car.config?.equipment) ? car.config.equipment : [];

  const hasExplicitAmbientExtra =
    extraIds.includes('mb_ambient') ||
    extraIds.some((id) => /ambient|led_int|illuminat/i.test(id)) ||
    equipment.some((eq) =>
      /ambient|nastrojow|led wnętrza|oświetlenie wnętrza/i.test(eq)
    );

  const isTruck =
    modelId.startsWith('used_truck_') ||
    Boolean(car.isTruckCatC || car.config?.isTruckCatC);
  const isWorkVan =
    Boolean(car.config?.isDeliveryVan) ||
    modelId.includes('transporter') ||
    modelId.includes('master') ||
    modelId.includes('ducato') ||
    modelId.includes('boxer') ||
    modelId.includes('crafter') ||
    modelId.includes('transit') ||
    modelId.includes('daily');

  if (isTruck) {
    const hasTruckCabLed = year >= 2022 || hasExplicitAmbientExtra;
    return {
      hasAmbientLighting: hasTruckCabLed,
      defaultColorHex: '#f59e0b',
      supportsMultiZone: hasTruckCabLed,
      reasonLabel: hasTruckCabLed
        ? 'Fabryczne oświetlenie nocne kabiny (LED)'
        : 'Klasyczna kabina ciężarowa bez pakietu Ambient LED',
    };
  }

  if (isWorkVan) {
    const hasVanLed = year >= 2022 || hasExplicitAmbientExtra;
    return {
      hasAmbientLighting: hasVanLed,
      defaultColorHex: '#38bdf8',
      supportsMultiZone: false,
      reasonLabel: hasVanLed
        ? 'Nowoczesny pakiet oświetlenia kabiny'
        : 'Auto dostawcze — brak pasków Ambient LED',
    };
  }

  const isShowroom =
    car.source === 'showroom' || SHOWROOM_MODELS.some((m) => m.id === modelId);

  let defaultColorHex = '#38bdf8';
  if (brand.includes('mercedes')) defaultColorHex = '#a855f7';
  else if (brand.includes('bmw')) defaultColorHex = '#f97316';
  else if (brand.includes('audi')) defaultColorHex = /rs|s\d/i.test(modelName) ? '#ef4444' : '#38bdf8';
  else if (brand.includes('ferrari') || brand.includes('alfa')) defaultColorHex = '#ef4444';
  else if (brand.includes('lamborghini') || brand.includes('porsche')) defaultColorHex = '#f59e0b';
  else if (brand.includes('volkswagen') && modelName.includes('gti')) defaultColorHex = '#ef4444';
  else if (brand.includes('kia')) defaultColorHex = '#22c55e';

  if (hasExplicitAmbientExtra || isShowroom) {
    return {
      hasAmbientLighting: true,
      defaultColorHex,
      supportsMultiZone: true,
      reasonLabel: hasExplicitAmbientExtra
        ? 'Wyposażony w wielostrefowy pakiet Ambient LED'
        : 'Fabryczne wielostrefowe paski Ambient LED',
    };
  }

  const brandWithModernAmbient =
    (brand.includes('mercedes') && year >= 2013) ||
    (brand.includes('bmw') && year >= 2012) ||
    (brand.includes('audi') && year >= 2015) ||
    (brand.includes('porsche') && year >= 2015) ||
    (brand.includes('rolls-royce') && year >= 2010) ||
    ((brand.includes('ferrari') || brand.includes('lamborghini') || brand.includes('maserati')) &&
      year >= 2015) ||
    (brand.includes('volkswagen') && (year >= 2018 || (year >= 2013 && /gti|\br\b|arteon|touareg/i.test(modelName)))) ||
    (brand.includes('renault') && year >= 2016) ||
    (brand.includes('kia') && year >= 2019) ||
    year >= 2020;

  return {
    hasAmbientLighting: brandWithModernAmbient,
    defaultColorHex,
    supportsMultiZone: brandWithModernAmbient,
    reasonLabel: brandWithModernAmbient
      ? 'Fabryczne oświetlenie wnętrza Ambient LED'
      : 'Rocznik / wersja bez fabrycznych pasków Ambient LED',
  };
}

export function createDefaultCustomAmbientLedZones(): import('./types').CustomAmbientLedZoneConfig[] {
  return [
    {
      id: 'dash_upper',
      label: 'Deska góra',
      enabled: true,
      xPct: 50,
      yPct: 33,
      widthPct: 68,
      angleDeg: 0,
    },
    {
      id: 'dash_lower',
      label: 'Deska dół',
      enabled: false,
      xPct: 54,
      yPct: 52,
      widthPct: 52,
      angleDeg: 0,
    },
    {
      id: 'door_left',
      label: 'Drzwi lewe',
      enabled: true,
      xPct: 11,
      yPct: 54,
      widthPct: 20,
      angleDeg: -22,
    },
    {
      id: 'door_right',
      label: 'Drzwi prawe',
      enabled: true,
      xPct: 89,
      yPct: 54,
      widthPct: 20,
      angleDeg: 22,
    },
    {
      id: 'center_console',
      label: 'Konsola śr.',
      enabled: false,
      xPct: 56,
      yPct: 74,
      widthPct: 28,
      angleDeg: 0,
    },
    {
      id: 'footwell',
      label: 'Strefa nóg',
      enabled: false,
      xPct: 36,
      yPct: 88,
      widthPct: 44,
      angleDeg: 0,
    },
  ];
}

export function resolveCustomVehicleSceneryConfig(
  raw: import('./types').CustomVehicleSceneryConfig | undefined,
  car?: AmbientLightingCarInput | null
): import('./types').CustomVehicleSceneryConfig {
  const ambientCaps = getCarAmbientLightingCapabilities(car);
  const defaultZones = createDefaultCustomAmbientLedZones();
  const savedZones = raw?.ambientLed?.zones;
  const mergedZones = defaultZones.map((defZone) => {
    const match = savedZones?.find((z) => z.id === defZone.id);
    return match ? { ...defZone, ...match } : defZone;
  });

  return {
    cockpitApplied: Boolean(raw?.cockpitApplied),
    topDownApplied: Boolean(raw?.topDownApplied),
    topDownRotationDeg: raw?.topDownRotationDeg ?? 0,
    cockpitPhotoSaved: raw?.cockpitPhotoSaved,
    topDownPhotoSaved: raw?.topDownPhotoSaved,
    savedPermanentlyAt: raw?.savedPermanentlyAt,
    pairSideMirrors: raw?.pairSideMirrors ?? true,
    mirrors: {
      left: {
        enabled: raw?.mirrors?.left?.enabled ?? true,
        xPct: raw?.mirrors?.left?.xPct ?? 7,
        yPct: raw?.mirrors?.left?.yPct ?? 50,
        scalePct: raw?.mirrors?.left?.scalePct ?? 100,
        useCustomPhoto: raw?.mirrors?.left?.useCustomPhoto ?? true,
      },
      right: {
        enabled: raw?.mirrors?.right?.enabled ?? true,
        xPct: raw?.mirrors?.right?.xPct ?? 93,
        yPct: raw?.mirrors?.right?.yPct ?? 50,
        scalePct: raw?.mirrors?.right?.scalePct ?? 100,
        useCustomPhoto: raw?.mirrors?.right?.useCustomPhoto ?? true,
      },
      center: {
        enabled: raw?.mirrors?.center?.enabled ?? true,
        xPct: raw?.mirrors?.center?.xPct ?? 50,
        yPct: raw?.mirrors?.center?.yPct ?? 11,
        scalePct: raw?.mirrors?.center?.scalePct ?? 100,
        useCustomPhoto: raw?.mirrors?.center?.useCustomPhoto ?? true,
      },
    },
    mmiScreen: {
      enabled: raw?.mmiScreen?.enabled ?? true,
      xPct: raw?.mmiScreen?.xPct ?? 56,
      yPct: raw?.mmiScreen?.yPct ?? 63,
      scalePct: raw?.mmiScreen?.scalePct ?? 100,
      theme: raw?.mmiScreen?.theme ?? 'auto',
    },
    topCluster: {
      xPct: raw?.topCluster?.xPct ?? 50,
      yPct: raw?.topCluster?.yPct ?? 10,
      scalePct: raw?.topCluster?.scalePct ?? 100,
    },
    ambientLed: {
      enabled:
        ambientCaps.hasAmbientLighting &&
        (raw?.ambientLed?.enabled ?? true),
      colorHex: raw?.ambientLed?.colorHex || ambientCaps.defaultColorHex,
      colorMode: raw?.ambientLed?.colorMode === 'gradient' ? 'gradient' : 'solid',
      secondaryColorHex: raw?.ambientLed?.secondaryColorHex || '#a855f7',
      tertiaryColorHex: raw?.ambientLed?.tertiaryColorHex,
      gradientPresetId: raw?.ambientLed?.gradientPresetId ?? null,
      mode: raw?.ambientLed?.mode || 'static',
      pulseSpeedPct: raw?.ambientLed?.pulseSpeedPct ?? 55,
      autoDayNight: raw?.ambientLed?.autoDayNight ?? true,
      brightnessPct: raw?.ambientLed?.brightnessPct ?? 85,
      zones: mergedZones,
    },
    dashboardOnlyMode: raw?.dashboardOnlyMode ?? false,
    dashboardLayout: {
      widthPct: raw?.dashboardLayout?.widthPct ?? 100,
      heightPct: raw?.dashboardLayout?.heightPct ?? 56,
      xPct: raw?.dashboardLayout?.xPct ?? 0,
      yPct: raw?.dashboardLayout?.yPct ?? 0,
      objectFit: raw?.dashboardLayout?.objectFit ?? 'cover',
    },
    steeringWheel: {
      enabled: raw?.steeringWheel?.enabled ?? false,
      xPct: raw?.steeringWheel?.xPct ?? 31,
      yPct: raw?.steeringWheel?.yPct ?? 81,
      sizePx: raw?.steeringWheel?.sizePx ?? 215,
      maxRotationDeg: raw?.steeringWheel?.maxRotationDeg ?? 270,
    },
    customGauge: {
      enabled: raw?.customGauge?.enabled ?? false,
      xPct: raw?.customGauge?.xPct ?? 31,
      yPct: raw?.customGauge?.yPct ?? 66,
      scalePct: raw?.customGauge?.scalePct ?? 100,
      opacityPct: raw?.customGauge?.opacityPct ?? 96,
      showIn2DTopDown: raw?.customGauge?.showIn2DTopDown ?? true,
    },
    customNavi: {
      enabled: raw?.customNavi?.enabled ?? false,
      xPct: raw?.customNavi?.xPct ?? 58,
      yPct: raw?.customNavi?.yPct ?? 63,
      scalePct: raw?.customNavi?.scalePct ?? 100,
      opacityPct: raw?.customNavi?.opacityPct ?? 96,
    },
    exteriorDashboard: {
      enabled: raw?.exteriorDashboard?.enabled ?? false,
      bottomOffsetPx: raw?.exteriorDashboard?.bottomOffsetPx ?? 64,
      widthPct: raw?.exteriorDashboard?.widthPct ?? 62,
      heightPct: raw?.exteriorDashboard?.heightPct ?? 26,
      opacityPct: raw?.exteriorDashboard?.opacityPct ?? 92,
      xPct: raw?.exteriorDashboard?.xPct ?? 50,
    },
    turnSignals: {
      xPct: raw?.turnSignals?.xPct ?? 50,
      yPct: raw?.turnSignals?.yPct ?? 95,
      scalePct: raw?.turnSignals?.scalePct ?? 100,
      customized: raw?.turnSignals?.customized ?? false,
    },
    pedals: {
      xPct: raw?.pedals?.xPct ?? 90,
      yPct: raw?.pedals?.yPct ?? 90,
      scalePct: raw?.pedals?.scalePct ?? 100,
      customized: raw?.pedals?.customized ?? false,
    },
    shifter: {
      xPct: raw?.shifter?.xPct ?? 90,
      yPct: raw?.shifter?.yPct ?? 77,
      scalePct: raw?.shifter?.scalePct ?? 100,
      customized: raw?.shifter?.customized ?? false,
    },
    ignition: {
      xPct: raw?.ignition?.xPct ?? 45,
      yPct: raw?.ignition?.yPct ?? 84,
      scalePct: raw?.ignition?.scalePct ?? 100,
      customized: raw?.ignition?.customized ?? false,
    },
    controlsHud: {
      xPct: raw?.controlsHud?.xPct ?? 50,
      yPct: raw?.controlsHud?.yPct ?? 90,
      scalePct: raw?.controlsHud?.scalePct ?? 100,
      customized: raw?.controlsHud?.customized ?? false,
    },
    builtInCockpit: {
      dash: {
        xPct: raw?.builtInCockpit?.dash?.xPct ?? 0,
        yPct: raw?.builtInCockpit?.dash?.yPct ?? 0,
        widthPct: raw?.builtInCockpit?.dash?.widthPct ?? 100,
        heightPct: raw?.builtInCockpit?.dash?.heightPct ?? 50,
        scalePct: raw?.builtInCockpit?.dash?.scalePct ?? 100,
        customized: raw?.builtInCockpit?.dash?.customized ?? false,
      },
      wheel: {
        xPct: raw?.builtInCockpit?.wheel?.xPct ?? 29,
        yPct: raw?.builtInCockpit?.wheel?.yPct ?? 86,
        scalePct: raw?.builtInCockpit?.wheel?.scalePct ?? 100,
        customized: raw?.builtInCockpit?.wheel?.customized ?? false,
      },
      cluster: {
        xPct: raw?.builtInCockpit?.cluster?.xPct ?? 31,
        yPct: raw?.builtInCockpit?.cluster?.yPct ?? 70,
        scalePct: raw?.builtInCockpit?.cluster?.scalePct ?? 100,
        customized: raw?.builtInCockpit?.cluster?.customized ?? false,
      },
    },
    mirrorsCustomized: raw?.mirrorsCustomized ?? false,
  };
}

export const REF_COCKPIT_STAGE_HEIGHT_PX = 720;

export interface SyncedCockpitDimensions {
  stageScale: number;
  wheelPx: number;
  extWheelPx: number;
  gaugeWidthPx: number;
  gaugeHeightPx: number;
  topDownGaugeWidthPx: number;
  topDownGaugeHeightPx: number;
  naviWidthPx: number;
  naviHeightPx: number;
  mmiWidthPx: number;
  extBottomOffsetPx: number;
}

export function computeSyncedCockpitDimensions(
  stageHeightPx: number,
  cfg: import('./types').CustomVehicleSceneryConfig
): SyncedCockpitDimensions {
  const safeHeight =
    Number.isFinite(stageHeightPx) && stageHeightPx > 80
      ? stageHeightPx
      : REF_COCKPIT_STAGE_HEIGHT_PX;
  const stageScale = Math.max(0.28, Math.min(2.2, safeHeight / REF_COCKPIT_STAGE_HEIGHT_PX));
  const wheelSizeBase = cfg.steeringWheel?.sizePx ?? 215;
  const gaugeScale = (cfg.customGauge?.scalePct ?? 100) / 100;
  const naviScale = (cfg.customNavi?.scalePct ?? 100) / 100;
  const mmiScale = (cfg.mmiScreen?.scalePct ?? 100) / 100;
  const extBottomBase = cfg.exteriorDashboard?.bottomOffsetPx ?? 64;

  return {
    stageScale,
    wheelPx: Math.max(28, Math.round(wheelSizeBase * stageScale)),
    extWheelPx: Math.max(20, Math.round(wheelSizeBase * 0.56 * stageScale)),
    gaugeWidthPx: Math.max(48, Math.round(184 * gaugeScale * stageScale)),
    gaugeHeightPx: Math.max(24, Math.round(94 * gaugeScale * stageScale)),
    topDownGaugeWidthPx: Math.max(108, Math.round(240 * gaugeScale * stageScale)),
    topDownGaugeHeightPx: Math.max(32, Math.round(68 * gaugeScale * stageScale)),
    naviWidthPx: Math.max(52, Math.round(196 * naviScale * stageScale)),
    naviHeightPx: Math.max(26, Math.round(102 * naviScale * stageScale)),
    mmiWidthPx: Math.max(56, Math.round(168 * mmiScale * stageScale)),
    extBottomOffsetPx: Math.round(extBottomBase * stageScale),
  };
}


