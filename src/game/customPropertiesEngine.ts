import { addDaysISO, formatPLN } from './catalog';
import { BUSINESS_PLOTS_CATALOG } from './business';
import {
  CITY_ROAD_RECTS,
  FOREST_OBSTACLE_RECTS,
  getRoadZoneInfoAtPoint,
  getWorldStaticObstacleRects,
  isPointInBlockedWater,
  MAIN_REGION_BOUNDS,
  SEA_BEACH_Y_BOTTOM,
  type Rect,
  type Vec2,
  WORLD_H,
  WORLD_W,
} from './liveWorld';
import type { OwnedCar } from './cars';
import type { SaveGame } from './types';

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

export type BuildingCategory = 'warehouse' | 'automotive' | 'commercial';

export type BuildingBlueprintId =
  // Magazynowe (7)
  | 'wh_small'
  | 'wh_medium'
  | 'wh_logistics'
  | 'wh_distribution'
  | 'wh_cold'
  | 'wh_highbay'
  | 'wh_crossdock'
  // Motoryzacyjne (13)
  | 'moto_parking_private'
  | 'moto_parking_guarded'
  | 'moto_parking_truck'
  | 'moto_garage_multi'
  | 'moto_autokomis'
  | 'moto_showroom'
  | 'moto_showroom_luxury'
  | 'moto_used_center'
  | 'moto_workshop'
  | 'moto_inspection'
  | 'moto_detailing'
  | 'moto_carwash'
  | 'moto_rental'
  // Pozostałe (10)
  | 'other_shop'
  | 'other_market'
  | 'other_gas_station'
  | 'other_restaurant'
  | 'other_office'
  | 'other_mall'
  | 'other_transport_base'
  | 'other_construction_yard'
  | 'other_farm'
  | 'other_factory';

export type SurfaceKind = 'asfalt' | 'beton' | 'kostka' | 'zwir';
export type GateStyle = 'segmentowa' | 'przesuwna' | 'otwarta';
export type WindowStyle = 'industrial' | 'panoramic' | 'classic' | 'minimal';
export type PlotZoneKind = 'centrum' | 'obrzeza' | 'wies' | 'dk' | 'ekspresowa' | 'przemysl' | 'port';

export type PropertyEmployeeRole =
  | 'seller'
  | 'mechanic'
  | 'clerk'
  | 'warehouseman'
  | 'driver'
  | 'manager'
  | 'guard'
  | 'builder';

export interface BuildingBlueprintSpec {
  id: BuildingBlueprintId;
  category: BuildingCategory;
  name: string;
  shortName: string;
  emoji: string;
  description: string;
  baseWidthPx: number;
  baseHeightPx: number;
  baseAreaM2: number;
  minPlotAreaM2: number;
  maxFloors: number;
  baseBuildCostPln: number;
  baseBuildDays: number;
  baseDailyRevenuePln: number;
  baseDailyUpkeepPln: number;
  defaultRoofHex: string;
  defaultFacadeHex: string;
  supportsAutokomis?: boolean;
  supportsWarehouse?: boolean;
  supportsParking?: boolean;
  defaultSpots?: number;
}

export interface BuildingCustomizationConfig {
  sizeScale: 'compact' | 'standard' | 'xl';
  floors: number;
  facadeHex: string;
  roofHex: string;
  gateStyle: GateStyle;
  windowStyle: WindowStyle;
  surface: SurfaceKind;
  hasFence: boolean;
  hasLighting: boolean;
  hasCctv: boolean;
  hasAutoGate: boolean;
  hasSignage: boolean;
  hasCustomerOffice: boolean;
  coveredParking: boolean;
  hasTicketMachine: boolean;
  hasBarrier: boolean;
  contractorMode: 'crew' | 'turnkey';
}

export interface AutokomisCarListing {
  id: string;
  source: 'player_car' | 'dealer_buy' | 'consignment' | 'walk_in_buy';
  ownedCarId?: string;
  brand: string;
  modelName: string;
  year: number;
  mileageKm: number;
  fuelType: string;
  hp: number;
  colorHex: string;
  bodyType: string;
  plateNumber: string;
  acquisitionCostPln: number;
  askingPricePln: number;
  marketValuePln: number;
  consignmentCommissionPct?: number;
  listedDate: string;
}

export interface AutokomisClientOffer {
  id: string;
  listingId: string;
  clientName: string;
  carLabel: string;
  askingPricePln: number;
  offeredPricePln: number;
  financingRequested: boolean;
  mood: 'zdecydowany' | 'negocjuje' | 'ostrożny';
  questionText: string;
  createdDate: string;
  roundsLeft: number;
}

export interface WalkInSellerOffer {
  id: string;
  sellerName: string;
  brand: string;
  modelName: string;
  year: number;
  mileageKm: number;
  fuelType: string;
  hp: number;
  colorHex: string;
  bodyType: string;
  sellerAskPln: number;
  estimatedMarketPln: number;
  createdDate: string;
}

export interface AutokomisState {
  displaySpots: number;
  financingEnabled: boolean;
  listings: AutokomisCarListing[];
  pendingClientOffers: AutokomisClientOffer[];
  walkInSellers: WalkInSellerOffer[];
  carsSoldCount: number;
  totalSalesVolumePln: number;
}

export interface WarehouseStoredItem {
  id: string;
  name: string;
  pallets: number;
  category: 'towar' | 'czesci' | 'zywnosc' | 'budowlane';
  valuePln: number;
}

export interface WarehouseContract {
  id: string;
  clientCompany: string;
  cargoLabel: string;
  palletsRequired: number;
  dailyPayoutPln: number;
  daysTotal: number;
  daysCompleted: number;
  status: 'available' | 'active' | 'completed';
  truckArrivingToday?: boolean;
}

export interface WarehouseState {
  capacityM2: number;
  rentedOutM2: number;
  rentRatePerM2Daily: number;
  forklifts: number;
  racks: number;
  storedItems: WarehouseStoredItem[];
  contracts: WarehouseContract[];
  deliveriesCompleted: number;
}

export interface ParkingRatesConfig {
  totalSpots: number;
  occupiedSpots: number;
  hourlyRatePln: number;
  dailyRatePln: number;
  monthlyRatePln: number;
  allowPassenger: boolean;
  allowVans: boolean;
  allowTrucks: boolean;
  is24h: boolean;
}

export interface PropertyEmployee {
  id: string;
  propertyId: string;
  name: string;
  role: PropertyEmployeeRole;
  monthlySalaryPln: number;
  efficiencyPct: number;
  hiredDate: string;
}

export interface CustomBuildingRecord {
  id: string;
  blueprintId: BuildingBlueprintId;
  name: string;
  category: BuildingCategory;
  rotationDeg: 0 | 90 | 180 | 270;
  status: 'under_construction' | 'paused_funds' | 'active';
  buildProgressDays: number;
  buildTotalDays: number;
  dailyBuildInstallmentPln: number;
  totalInvestedPln: number;
  level: number;
  conditionPct: number;
  gateOpen: boolean;
  leasedOut: boolean;
  monthlyLeaseIncomePln: number;
  config: BuildingCustomizationConfig;
  autokomis?: AutokomisState;
  warehouse?: WarehouseState;
  parking?: ParkingRatesConfig;
  lastRevenueDayPln: number;
  lastExpensesDayPln: number;
  totalRevenuePln: number;
  totalExpensesPln: number;
}

export interface PlayerLandPlot {
  id: string;
  name: string;
  zoneKind: PlotZoneKind;
  districtLabel: string;
  rect: Rect;
  rotationDeg: 0 | 90 | 180 | 270;
  areaM2: number;
  purchasePricePln: number;
  currentValuePln: number;
  roadAccessScore: number; // 1..100
  attractivenessScore: number; // 1..100
  nearestRoadDistPx: number;
  hasDemolitionRuin: boolean;
  demolitionCostPln: number;
  acquiredDate: string;
  building: CustomBuildingRecord | null;
}

export interface InvestmentLoanRecord {
  id: string;
  purpose: string;
  principalPln: number;
  remainingPln: number;
  dailyInstallmentPln: number;
  interestPct: number;
  takenDate: string;
}

export interface CustomPropertySystemState {
  plots: PlayerLandPlot[];
  employees: PropertyEmployee[];
  investmentLoans: InvestmentLoanRecord[];
  activePropertyId: string | null;
  totalTaxesPaidPln: number;
  totalUtilitiesPaidPln: number;
}

export interface LandPlacementCheckResult {
  valid: boolean;
  reason?: string;
  zoneKind: PlotZoneKind;
  districtLabel: string;
  nearestRoadDistPx: number;
  roadAccessScore: number;
  attractivenessScore: number;
  pricePerM2Pln: number;
  totalPricePln: number;
}

// ============================================================================
// 2. BLUEPRINTS CATALOG (30 COMPLETE BUILDING TYPES)
// ============================================================================

export const BUILDING_BLUEPRINTS: BuildingBlueprintSpec[] = [
  // --- MAGAZYNOWE (7) ---
  {
    id: 'wh_small',
    category: 'warehouse',
    name: 'Mały magazyn',
    shortName: 'Mały magazyn',
    emoji: '📦',
    description: 'Kompaktowy magazyn osiedlowy lub zaplecze dla handlu lokalnego.',
    baseWidthPx: 145,
    baseHeightPx: 105,
    baseAreaM2: 240,
    minPlotAreaM2: 400,
    maxFloors: 1,
    baseBuildCostPln: 145000,
    baseBuildDays: 4,
    baseDailyRevenuePln: 1150,
    baseDailyUpkeepPln: 260,
    defaultRoofHex: '#475569',
    defaultFacadeHex: '#cbd5e1',
    supportsWarehouse: true,
  },
  {
    id: 'wh_medium',
    category: 'warehouse',
    name: 'Średnia hala magazynowa',
    shortName: 'Średnia hala',
    emoji: '🏭',
    description: 'Hala z rampą rozładunkową, regałami i obsługą busów oraz solówek.',
    baseWidthPx: 205,
    baseHeightPx: 135,
    baseAreaM2: 650,
    minPlotAreaM2: 900,
    maxFloors: 1,
    baseBuildCostPln: 360000,
    baseBuildDays: 7,
    baseDailyRevenuePln: 2950,
    baseDailyUpkeepPln: 620,
    defaultRoofHex: '#334155',
    defaultFacadeHex: '#94a3b8',
    supportsWarehouse: true,
  },
  {
    id: 'wh_logistics',
    category: 'warehouse',
    name: 'Duża hala logistyczna',
    shortName: 'Hala logistyczna',
    emoji: '🚚',
    description: 'Wielobramowa hala pod trasy TIR, kontrakty sieciowe i najem B2B.',
    baseWidthPx: 270,
    baseHeightPx: 175,
    baseAreaM2: 1400,
    minPlotAreaM2: 1800,
    maxFloors: 2,
    baseBuildCostPln: 820000,
    baseBuildDays: 12,
    baseDailyRevenuePln: 6800,
    baseDailyUpkeepPln: 1450,
    defaultRoofHex: '#1e293b',
    defaultFacadeHex: '#64748b',
    supportsWarehouse: true,
  },
  {
    id: 'wh_distribution',
    category: 'warehouse',
    name: 'Centrum dystrybucyjne',
    shortName: 'Centrum dystr.',
    emoji: '🌐',
    description: 'Regionalny hub logistyczny dla sieci handlowych i kurierskich.',
    baseWidthPx: 300,
    baseHeightPx: 195,
    baseAreaM2: 2200,
    minPlotAreaM2: 2500,
    maxFloors: 2,
    baseBuildCostPln: 1350000,
    baseBuildDays: 16,
    baseDailyRevenuePln: 11200,
    baseDailyUpkeepPln: 2300,
    defaultRoofHex: '#0f172a',
    defaultFacadeHex: '#475569',
    supportsWarehouse: true,
  },
  {
    id: 'wh_cold',
    category: 'warehouse',
    name: 'Chłodnia magazynowa',
    shortName: 'Chłodnia',
    emoji: '❄️',
    description: 'Kontrolowana temperatura dla żywności, mięsa i farmacji (wysoka marża).',
    baseWidthPx: 205,
    baseHeightPx: 140,
    baseAreaM2: 720,
    minPlotAreaM2: 950,
    maxFloors: 1,
    baseBuildCostPln: 490000,
    baseBuildDays: 9,
    baseDailyRevenuePln: 4300,
    baseDailyUpkeepPln: 1100,
    defaultRoofHex: '#0284c7',
    defaultFacadeHex: '#e0f2fe',
    supportsWarehouse: true,
  },
  {
    id: 'wh_highbay',
    category: 'warehouse',
    name: 'Magazyn wysokiego składowania',
    shortName: 'Wysokie składowanie',
    emoji: '🏗️',
    description: 'Nowoczesna konstrukcja z regałami paletowymi o zwiększonej gęstości.',
    baseWidthPx: 235,
    baseHeightPx: 160,
    baseAreaM2: 1200,
    minPlotAreaM2: 1500,
    maxFloors: 2,
    baseBuildCostPln: 760000,
    baseBuildDays: 11,
    baseDailyRevenuePln: 6200,
    baseDailyUpkeepPln: 1300,
    defaultRoofHex: '#1d4ed8',
    defaultFacadeHex: '#cbd5e1',
    supportsWarehouse: true,
  },
  {
    id: 'wh_crossdock',
    category: 'warehouse',
    name: 'Hala przeładunkowa',
    shortName: 'Cross-dock',
    emoji: '🔄',
    description: 'Szybki przeładunek między naczepami bez długiego magazynowania.',
    baseWidthPx: 245,
    baseHeightPx: 145,
    baseAreaM2: 950,
    minPlotAreaM2: 1300,
    maxFloors: 1,
    baseBuildCostPln: 590000,
    baseBuildDays: 9,
    baseDailyRevenuePln: 5100,
    baseDailyUpkeepPln: 1050,
    defaultRoofHex: '#0f766e',
    defaultFacadeHex: '#cbd5e1',
    supportsWarehouse: true,
  },

  // --- MOTORYZACYJNE (13) ---
  {
    id: 'moto_parking_private',
    category: 'automotive',
    name: 'Parking prywatny',
    shortName: 'Parking prywatny',
    emoji: '🅿️',
    description: 'Płatny plac postojowy na abonamenty lub postój na godziny.',
    baseWidthPx: 160,
    baseHeightPx: 115,
    baseAreaM2: 450,
    minPlotAreaM2: 450,
    maxFloors: 1,
    baseBuildCostPln: 65000,
    baseBuildDays: 2,
    baseDailyRevenuePln: 920,
    baseDailyUpkeepPln: 140,
    defaultRoofHex: '#334155',
    defaultFacadeHex: '#64748b',
    supportsParking: true,
    defaultSpots: 12,
  },
  {
    id: 'moto_parking_guarded',
    category: 'automotive',
    name: 'Parking strzeżony 24h',
    shortName: 'Parking strzeżony',
    emoji: '🛡️',
    description: 'Ogrodzony parking z budką ochrony, szlabanami, monitoringiem i kasą.',
    baseWidthPx: 195,
    baseHeightPx: 140,
    baseAreaM2: 750,
    minPlotAreaM2: 750,
    maxFloors: 1,
    baseBuildCostPln: 145000,
    baseBuildDays: 4,
    baseDailyRevenuePln: 2150,
    baseDailyUpkeepPln: 420,
    defaultRoofHex: '#0369a1',
    defaultFacadeHex: '#e2e8f0',
    supportsParking: true,
    defaultSpots: 22,
  },
  {
    id: 'moto_parking_truck',
    category: 'automotive',
    name: 'Parking dla ciężarówek',
    shortName: 'Parking TIR',
    emoji: '🚛',
    description: 'Plac manewrowy i bezpieczne stanowiska dobowe dla zestawów 40t.',
    baseWidthPx: 255,
    baseHeightPx: 165,
    baseAreaM2: 1450,
    minPlotAreaM2: 1400,
    maxFloors: 1,
    baseBuildCostPln: 260000,
    baseBuildDays: 5,
    baseDailyRevenuePln: 3600,
    baseDailyUpkeepPln: 680,
    defaultRoofHex: '#4338ca',
    defaultFacadeHex: '#94a3b8',
    supportsParking: true,
    defaultSpots: 16,
  },
  {
    id: 'moto_garage_multi',
    category: 'automotive',
    name: 'Garaż wielostanowiskowy',
    shortName: 'Garaż wielostan.',
    emoji: '🏚️',
    description: 'Zadaszony obiekt postojowy chroniący auta przed kradzieżą i pogodą.',
    baseWidthPx: 195,
    baseHeightPx: 135,
    baseAreaM2: 520,
    minPlotAreaM2: 600,
    maxFloors: 3,
    baseBuildCostPln: 295000,
    baseBuildDays: 6,
    baseDailyRevenuePln: 2400,
    baseDailyUpkeepPln: 450,
    defaultRoofHex: '#1e293b',
    defaultFacadeHex: '#cbd5e1',
    supportsParking: true,
    defaultSpots: 18,
  },
  {
    id: 'moto_autokomis',
    category: 'automotive',
    name: 'Autokomis',
    shortName: 'Autokomis',
    emoji: '🚗',
    description: 'Własny plac handlowy z biurem, autami na żywo na mapie, negocjacjami i komisem.',
    baseWidthPx: 225,
    baseHeightPx: 155,
    baseAreaM2: 850,
    minPlotAreaM2: 850,
    maxFloors: 1,
    baseBuildCostPln: 240000,
    baseBuildDays: 5,
    baseDailyRevenuePln: 1400,
    baseDailyUpkeepPln: 490,
    defaultRoofHex: '#b45309',
    defaultFacadeHex: '#f8fafc',
    supportsAutokomis: true,
    defaultSpots: 8,
  },
  {
    id: 'moto_showroom',
    category: 'automotive',
    name: 'Salon samochodowy',
    shortName: 'Salon aut',
    emoji: '🚘',
    description: 'Przeszklony salon sprzedażowy z obsługą kredytów i wysoką marżą.',
    baseWidthPx: 250,
    baseHeightPx: 170,
    baseAreaM2: 1250,
    minPlotAreaM2: 1200,
    maxFloors: 2,
    baseBuildCostPln: 780000,
    baseBuildDays: 10,
    baseDailyRevenuePln: 4200,
    baseDailyUpkeepPln: 1150,
    defaultRoofHex: '#0f172a',
    defaultFacadeHex: '#e2e8f0',
    supportsAutokomis: true,
    defaultSpots: 10,
  },
  {
    id: 'moto_showroom_luxury',
    category: 'automotive',
    name: 'Salon samochodów luksusowych',
    shortName: 'Salon VIP',
    emoji: '💎',
    description: 'Ekskluzywna galeria marek premium przyciągająca najbogatszych klientów.',
    baseWidthPx: 270,
    baseHeightPx: 180,
    baseAreaM2: 1500,
    minPlotAreaM2: 1500,
    maxFloors: 2,
    baseBuildCostPln: 1480000,
    baseBuildDays: 14,
    baseDailyRevenuePln: 8400,
    baseDailyUpkeepPln: 2100,
    defaultRoofHex: '#18181b',
    defaultFacadeHex: '#f1f5f9',
    supportsAutokomis: true,
    defaultSpots: 12,
  },
  {
    id: 'moto_used_center',
    category: 'automotive',
    name: 'Centrum sprzedaży pojazdów używanych',
    shortName: 'Centrum używanych',
    emoji: '🏷️',
    description: 'Wielostanowiskowy plac aut używanych z wysokim obrotem klientów.',
    baseWidthPx: 255,
    baseHeightPx: 170,
    baseAreaM2: 1400,
    minPlotAreaM2: 1400,
    maxFloors: 1,
    baseBuildCostPln: 520000,
    baseBuildDays: 8,
    baseDailyRevenuePln: 3100,
    baseDailyUpkeepPln: 840,
    defaultRoofHex: '#0369a1',
    defaultFacadeHex: '#f8fafc',
    supportsAutokomis: true,
    defaultSpots: 14,
  },
  {
    id: 'moto_workshop',
    category: 'automotive',
    name: 'Warsztat samochodowy',
    shortName: 'Warsztat',
    emoji: '🔧',
    description: 'Komercyjny serwis mechaniczny i blacharski obsługujący klientów z miasta.',
    baseWidthPx: 185,
    baseHeightPx: 130,
    baseAreaM2: 460,
    minPlotAreaM2: 550,
    maxFloors: 1,
    baseBuildCostPln: 285000,
    baseBuildDays: 6,
    baseDailyRevenuePln: 2800,
    baseDailyUpkeepPln: 590,
    defaultRoofHex: '#991b1b',
    defaultFacadeHex: '#e2e8f0',
  },
  {
    id: 'moto_inspection',
    category: 'automotive',
    name: 'Stacja diagnostyczna',
    shortName: 'Stacja SKP',
    emoji: '📋',
    description: 'Przeglądy rejestracyjne SKP ze stałym ruchem kierowców przez cały rok.',
    baseWidthPx: 185,
    baseHeightPx: 125,
    baseAreaM2: 420,
    minPlotAreaM2: 500,
    maxFloors: 1,
    baseBuildCostPln: 340000,
    baseBuildDays: 7,
    baseDailyRevenuePln: 3150,
    baseDailyUpkeepPln: 640,
    defaultRoofHex: '#1d4ed8',
    defaultFacadeHex: '#f8fafc',
  },
  {
    id: 'moto_detailing',
    category: 'automotive',
    name: 'Centrum detailingu',
    shortName: 'Detailing',
    emoji: '✨',
    description: 'Powłoki ceramiczne, korekty lakieru i folie PPF dla aut sportowych i VIP.',
    baseWidthPx: 170,
    baseHeightPx: 120,
    baseAreaM2: 340,
    minPlotAreaM2: 450,
    maxFloors: 1,
    baseBuildCostPln: 245000,
    baseBuildDays: 5,
    baseDailyRevenuePln: 2650,
    baseDailyUpkeepPln: 510,
    defaultRoofHex: '#111827',
    defaultFacadeHex: '#cbd5e1',
  },
  {
    id: 'moto_carwash',
    category: 'automotive',
    name: 'Myjnia samochodowa',
    shortName: 'Myjnia',
    emoji: '💦',
    description: 'Bezdotykowa myjnia wielostanowiskowa działająca 24h bez dużego personelu.',
    baseWidthPx: 160,
    baseHeightPx: 115,
    baseAreaM2: 300,
    minPlotAreaM2: 400,
    maxFloors: 1,
    baseBuildCostPln: 195000,
    baseBuildDays: 4,
    baseDailyRevenuePln: 2100,
    baseDailyUpkeepPln: 430,
    defaultRoofHex: '#0284c7',
    defaultFacadeHex: '#f8fafc',
  },
  {
    id: 'moto_rental',
    category: 'automotive',
    name: 'Wypożyczalnia samochodów',
    shortName: 'Wypożyczalnia',
    emoji: '🔑',
    description: 'Flota na wynajem krótkoterminowy i długoterminowy dla firm i turystów.',
    baseWidthPx: 195,
    baseHeightPx: 135,
    baseAreaM2: 650,
    minPlotAreaM2: 700,
    maxFloors: 1,
    baseBuildCostPln: 310000,
    baseBuildDays: 5,
    baseDailyRevenuePln: 3250,
    baseDailyUpkeepPln: 790,
    defaultRoofHex: '#047857',
    defaultFacadeHex: '#f1f5f9',
    supportsParking: true,
    defaultSpots: 10,
  },

  // --- POZOSTAŁE (10) ---
  {
    id: 'other_shop',
    category: 'commercial',
    name: 'Sklep detaliczny',
    shortName: 'Sklep',
    emoji: '🛒',
    description: 'Osiedlowy sklep spożywczo-przemysłowy generujący stały dzienny utarg.',
    baseWidthPx: 145,
    baseHeightPx: 105,
    baseAreaM2: 220,
    minPlotAreaM2: 350,
    maxFloors: 2,
    baseBuildCostPln: 175000,
    baseBuildDays: 4,
    baseDailyRevenuePln: 1850,
    baseDailyUpkeepPln: 410,
    defaultRoofHex: '#15803d',
    defaultFacadeHex: '#fef9c3',
  },
  {
    id: 'other_market',
    category: 'commercial',
    name: 'Market wielkopowierzchniowy',
    shortName: 'Market',
    emoji: '🏬',
    description: 'Duży supermarket z parkingiem dla klientów i dostawami z magazynów.',
    baseWidthPx: 235,
    baseHeightPx: 160,
    baseAreaM2: 1100,
    minPlotAreaM2: 1300,
    maxFloors: 1,
    baseBuildCostPln: 680000,
    baseBuildDays: 9,
    baseDailyRevenuePln: 6100,
    baseDailyUpkeepPln: 1550,
    defaultRoofHex: '#dc2626',
    defaultFacadeHex: '#f8fafc',
  },
  {
    id: 'other_gas_station',
    category: 'commercial',
    name: 'Stacja paliw',
    shortName: 'Stacja paliw',
    emoji: '⛽',
    description: 'Dystrybutory, sklep 24h i stanowiska TIR przy ruchliwej trasie.',
    baseWidthPx: 215,
    baseHeightPx: 150,
    baseAreaM2: 950,
    minPlotAreaM2: 1000,
    maxFloors: 1,
    baseBuildCostPln: 620000,
    baseBuildDays: 8,
    baseDailyRevenuePln: 5900,
    baseDailyUpkeepPln: 1420,
    defaultRoofHex: '#ea580c',
    defaultFacadeHex: '#f8fafc',
  },
  {
    id: 'other_restaurant',
    category: 'commercial',
    name: 'Restauracja / Zajazd',
    shortName: 'Restauracja',
    emoji: '🍽️',
    description: 'Lokal gastronomiczny z ogródkiem i miejscami postojowymi dla gości.',
    baseWidthPx: 165,
    baseHeightPx: 120,
    baseAreaM2: 320,
    minPlotAreaM2: 450,
    maxFloors: 2,
    baseBuildCostPln: 270000,
    baseBuildDays: 6,
    baseDailyRevenuePln: 2750,
    baseDailyUpkeepPln: 690,
    defaultRoofHex: '#7c2d12',
    defaultFacadeHex: '#fef3c7',
  },
  {
    id: 'other_office',
    category: 'commercial',
    name: 'Budynek biurowy',
    shortName: 'Biurowiec',
    emoji: '🏢',
    description: 'Nowoczesny biurowiec pod własną siedzibę lub wynajem pięter firmom.',
    baseWidthPx: 185,
    baseHeightPx: 135,
    baseAreaM2: 880,
    minPlotAreaM2: 750,
    maxFloors: 5,
    baseBuildCostPln: 920000,
    baseBuildDays: 12,
    baseDailyRevenuePln: 6900,
    baseDailyUpkeepPln: 1480,
    defaultRoofHex: '#0284c7',
    defaultFacadeHex: '#e2e8f0',
  },
  {
    id: 'other_mall',
    category: 'commercial',
    name: 'Centrum handlowe',
    shortName: 'Galeria handlowa',
    emoji: '🛍️',
    description: 'Flagowy obiekt komercyjny łączący dziesiątki najemców i duży parking.',
    baseWidthPx: 300,
    baseHeightPx: 205,
    baseAreaM2: 3200,
    minPlotAreaM2: 2600,
    maxFloors: 3,
    baseBuildCostPln: 2150000,
    baseBuildDays: 18,
    baseDailyRevenuePln: 16500,
    baseDailyUpkeepPln: 3900,
    defaultRoofHex: '#4f46e5',
    defaultFacadeHex: '#f1f5f9',
  },
  {
    id: 'other_transport_base',
    category: 'commercial',
    name: 'Baza transportowa',
    shortName: 'Baza TSL',
    emoji: '🛣️',
    description: 'Zaplecze floty ciężarowej, dyspozytornia, tankowanie i place manewrowe.',
    baseWidthPx: 255,
    baseHeightPx: 170,
    baseAreaM2: 1650,
    minPlotAreaM2: 1700,
    maxFloors: 2,
    baseBuildCostPln: 740000,
    baseBuildDays: 10,
    baseDailyRevenuePln: 6400,
    baseDailyUpkeepPln: 1500,
    defaultRoofHex: '#1e3a8a',
    defaultFacadeHex: '#cbd5e1',
    supportsWarehouse: true,
    supportsParking: true,
    defaultSpots: 12,
  },
  {
    id: 'other_construction_yard',
    category: 'commercial',
    name: 'Plac budowlany / Skład',
    shortName: 'Skład budowlany',
    emoji: '🧱',
    description: 'Skład materiałów, kruszyw, maszyn i sprzętu ciężkiego.',
    baseWidthPx: 225,
    baseHeightPx: 150,
    baseAreaM2: 1350,
    minPlotAreaM2: 1300,
    maxFloors: 1,
    baseBuildCostPln: 380000,
    baseBuildDays: 5,
    baseDailyRevenuePln: 3500,
    baseDailyUpkeepPln: 740,
    defaultRoofHex: '#ca8a04',
    defaultFacadeHex: '#d6d3d1',
  },
  {
    id: 'other_farm',
    category: 'commercial',
    name: 'Gospodarstwo rolne',
    shortName: 'Gospodarstwo',
    emoji: '🌾',
    description: 'Nowoczesne budynki gospodarcze, silosy, maszyny i produkcja rolna.',
    baseWidthPx: 245,
    baseHeightPx: 165,
    baseAreaM2: 2100,
    minPlotAreaM2: 1800,
    maxFloors: 1,
    baseBuildCostPln: 460000,
    baseBuildDays: 7,
    baseDailyRevenuePln: 4100,
    baseDailyUpkeepPln: 890,
    defaultRoofHex: '#65a30d',
    defaultFacadeHex: '#fef3c7',
  },
  {
    id: 'other_factory',
    category: 'commercial',
    name: 'Hala produkcyjna',
    shortName: 'Produkcja',
    emoji: '⚙️',
    description: 'Zakład wytwórczy B2B realizujący seryjne zlecenia przemysłowe.',
    baseWidthPx: 260,
    baseHeightPx: 175,
    baseAreaM2: 1800,
    minPlotAreaM2: 1900,
    maxFloors: 2,
    baseBuildCostPln: 1180000,
    baseBuildDays: 14,
    baseDailyRevenuePln: 9800,
    baseDailyUpkeepPln: 2400,
    defaultRoofHex: '#334155',
    defaultFacadeHex: '#e2e8f0',
    supportsWarehouse: true,
  },
];

export const CURATED_LAND_OFFERS: Array<{
  id: string;
  name: string;
  zoneKind: PlotZoneKind;
  x: number;
  y: number;
  w: number;
  h: number;
  hasDemolitionRuin: boolean;
}> = [
  {
    id: 'offer_centrum_1',
    name: 'Działka inwestycyjna — Centrum Południe',
    zoneKind: 'centrum',
    x: 11280,
    y: 11360,
    w: 240,
    h: 170,
    hasDemolitionRuin: false,
  },
  {
    id: 'offer_obrzeza_1',
    name: 'Parcela przy wylotówce — Obrzeża Miasta',
    zoneKind: 'obrzeza',
    x: 16440,
    y: 10360,
    w: 280,
    h: 195,
    hasDemolitionRuin: false,
  },
  {
    id: 'offer_dk15_1',
    name: 'Teren usługowy przy Drodze Krajowej DK-15',
    zoneKind: 'dk',
    x: 15120,
    y: 25520,
    w: 300,
    h: 200,
    hasDemolitionRuin: false,
  },
  {
    id: 'offer_s8_1',
    name: 'Węzeł Logistyczny — Trasa S8 / Lipowa',
    zoneKind: 'ekspresowa',
    x: 21000,
    y: 10360,
    w: 320,
    h: 210,
    hasDemolitionRuin: false,
  },
  {
    id: 'offer_wies_1',
    name: 'Działka z ruiną do rozbiórki — Okolica Wiejska',
    zoneKind: 'wies',
    x: 13900,
    y: 29000,
    w: 300,
    h: 200,
    hasDemolitionRuin: true,
  },
  {
    id: 'offer_przemysl_1',
    name: 'Plac przemysłowy (po starym składzie)',
    zoneKind: 'przemysl',
    x: 22870,
    y: 22070,
    w: 310,
    h: 210,
    hasDemolitionRuin: true,
  },
];

export const EMPLOYEE_ROLE_SPECS: Record<
  PropertyEmployeeRole,
  { label: string; monthlySalaryPln: number; efficiencyPct: number; desc: string }
> = {
  seller: { label: 'Sprzedawca aut', monthlySalaryPln: 6200, efficiencyPct: 18, desc: '+18% ceny sprzedaży i więcej klientów w komisie' },
  mechanic: { label: 'Mechanik', monthlySalaryPln: 6800, efficiencyPct: 20, desc: '+20% przychodów serwisu, szybszy stan techniczny' },
  clerk: { label: 'Pracownik biurowy', monthlySalaryPln: 5100, efficiencyPct: 14, desc: 'Obsługa umów, kredytów i faktur' },
  warehouseman: { label: 'Magazynier', monthlySalaryPln: 5400, efficiencyPct: 22, desc: 'Szybszy załadunek i obsługa palet' },
  driver: { label: 'Kierowca dostaw', monthlySalaryPln: 6900, efficiencyPct: 24, desc: 'Realizuje trasy i kontrakty logistyczne' },
  manager: { label: 'Kierownik obiektu', monthlySalaryPln: 8900, efficiencyPct: 26, desc: 'Obniża koszty utrzymania i podnosi obrót wszystkich usług' },
  guard: { label: 'Ochroniarz 24h', monthlySalaryPln: 4800, efficiencyPct: 15, desc: 'Ochrona parkingu i placu, wyższy prestiż obiektu' },
  builder: { label: 'Brygada budowlana', monthlySalaryPln: 7400, efficiencyPct: 30, desc: 'Przyspiesza bieżące budowy i remonty' },
};

const DEALER_CAR_TEMPLATES: Array<{
  brand: string;
  modelName: string;
  year: number;
  mileageKm: number;
  fuelType: string;
  hp: number;
  colorHex: string;
  bodyType: string;
  wholesalePln: number;
  marketPln: number;
}> = [
  { brand: 'Volkswagen', modelName: 'Golf VIII 2.0 TDI', year: 2021, mileageKm: 88000, fuelType: 'Diesel', hp: 150, colorHex: '#94a3b8', bodyType: 'hatchback', wholesalePln: 64000, marketPln: 82000 },
  { brand: 'BMW', modelName: 'Seria 3 320d M-Sport', year: 2020, mileageKm: 112000, fuelType: 'Diesel', hp: 190, colorHex: '#1e293b', bodyType: 'sedan', wholesalePln: 96000, marketPln: 124000 },
  { brand: 'Audi', modelName: 'A4 Avant 40 TFSI', year: 2021, mileageKm: 74000, fuelType: 'Benzyna', hp: 204, colorHex: '#dc2626', bodyType: 'wagon', wholesalePln: 108000, marketPln: 138000 },
  { brand: 'Toyota', modelName: 'Corolla Hybrid 1.8', year: 2022, mileageKm: 52000, fuelType: 'Hybryda', hp: 122, colorHex: '#f8fafc', bodyType: 'sedan', wholesalePln: 76000, marketPln: 96000 },
  { brand: 'Mercedes-Benz', modelName: 'Klasa E 220d AMG', year: 2021, mileageKm: 95000, fuelType: 'Diesel', hp: 194, colorHex: '#0f172a', bodyType: 'sedan', wholesalePln: 142000, marketPln: 179000 },
  { brand: 'Porsche', modelName: 'Cayenne E-Hybrid', year: 2022, mileageKm: 41000, fuelType: 'Plug-in Hybrid', hp: 462, colorHex: '#1e3a8a', bodyType: 'suv', wholesalePln: 285000, marketPln: 349000 },
  { brand: 'Skoda', modelName: 'Octavia RS 2.0 TSI', year: 2022, mileageKm: 59000, fuelType: 'Benzyna', hp: 245, colorHex: '#16a34a', bodyType: 'hatchback', wholesalePln: 98000, marketPln: 126000 },
];

const WAREHOUSE_CONTRACT_TEMPLATES = [
  { clientCompany: 'InPost Logistyka S.A.', cargoLabel: 'Paczki e-commerce (palety Euro)', palletsRequired: 48, dailyPayoutPln: 2800, daysTotal: 5 },
  { clientCompany: 'Biedronka Dystrybucja', cargoLabel: 'Napojownia & artykuły suche', palletsRequired: 96, dailyPayoutPln: 4600, daysTotal: 7 },
  { clientCompany: 'Orlen PetroChem Logistics', cargoLabel: 'Oleje silnikowe i chemia auto', palletsRequired: 64, dailyPayoutPln: 3700, daysTotal: 6 },
  { clientCompany: 'EuroParts Motoryzacja', cargoLabel: 'Części zamienne i opony', palletsRequired: 72, dailyPayoutPln: 4100, daysTotal: 6 },
  { clientCompany: 'NordCold Polska', cargoLabel: 'Produkty chłodnicze i mrożonki', palletsRequired: 55, dailyPayoutPln: 4950, daysTotal: 5 },
];

const RANDOM_FIRST_NAMES = ['Marek', 'Krzysztof', 'Tomasz', 'Anna', 'Karolina', 'Piotr', 'Łukasz', 'Michał', 'Katarzyna', 'Jakub', 'Paweł'];
const RANDOM_LAST_NAMES = ['Kowalski', 'Nowak', 'Wiśniewski', 'Wójcik', 'Kamiński', 'Lewandowski', 'Zieliński', 'Szymański'];

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 99999)}`;
}

function randomPolishName(): string {
  return `${RANDOM_FIRST_NAMES[Math.floor(Math.random() * RANDOM_FIRST_NAMES.length)]} ${RANDOM_LAST_NAMES[Math.floor(Math.random() * RANDOM_LAST_NAMES.length)]}`;
}

function rectsOverlap(a: Rect, b: Rect, margin = 0): boolean {
  return !(
    a.x + a.w + margin <= b.x ||
    b.x + b.w + margin <= a.x ||
    a.y + a.h + margin <= b.y ||
    b.y + b.h + margin <= a.y
  );
}

function distancePointToRect(px: number, py: number, r: Rect): number {
  const nx = Math.max(r.x, Math.min(px, r.x + r.w));
  const ny = Math.max(r.y, Math.min(py, r.y + r.h));
  return Math.hypot(px - nx, py - ny);
}

// ============================================================================
// 3. STATE HELPERS & PLACEMENT VALIDATION
// ============================================================================

export function ensureCustomPropertyState(save: SaveGame): CustomPropertySystemState {
  const cur = save.customProperties;
  return {
    plots: Array.isArray(cur?.plots) ? cur.plots : [],
    employees: Array.isArray(cur?.employees) ? cur.employees : [],
    investmentLoans: Array.isArray(cur?.investmentLoans) ? cur.investmentLoans : [],
    activePropertyId: cur?.activePropertyId ?? cur?.plots?.[0]?.id ?? null,
    totalTaxesPaidPln: Number(cur?.totalTaxesPaidPln ?? 0),
    totalUtilitiesPaidPln: Number(cur?.totalUtilitiesPaidPln ?? 0),
  };
}

export function getRotatedPlotDimensions(
  w: number,
  h: number,
  rotationDeg: 0 | 90 | 180 | 270
): { w: number; h: number } {
  return rotationDeg === 90 || rotationDeg === 270 ? { w: h, h: w } : { w, h };
}

export function evaluateLandPlotPlacement(
  save: SaveGame,
  centerX: number,
  centerY: number,
  rawW: number,
  rawH: number,
  rotationDeg: 0 | 90 | 180 | 270 = 0,
  hasDemolitionRuin = false
): LandPlacementCheckResult {
  const dims = getRotatedPlotDimensions(rawW, rawH, rotationDeg);
  const rect: Rect = {
    x: Math.round(centerX - dims.w / 2),
    y: Math.round(centerY - dims.h / 2),
    w: dims.w,
    h: dims.h,
  };

  const zoneInfo = getRoadZoneInfoAtPoint(centerX, centerY);
  let zoneKind: PlotZoneKind = 'obrzeza';
  if (
    zoneInfo.zoneId === 'highway_a2' ||
    zoneInfo.zoneId === 'expressway_s5' ||
    zoneInfo.zoneId === 'expressway_s7' ||
    zoneInfo.zoneId === 'expressway_s8'
  ) {
    zoneKind = 'ekspresowa';
  } else if (zoneInfo.zoneId === 'dk92') {
    zoneKind = 'dk';
  } else if (zoneInfo.zoneId === 'countryside' || zoneInfo.zoneId === 'village') {
    zoneKind = 'wies';
  } else if (zoneInfo.zoneId === 'industrial' || zoneInfo.roadName.toLowerCase().includes('port')) {
    zoneKind = 'przemysl';
  } else if (zoneInfo.inBuiltUpArea) {
    zoneKind = 'centrum';
  }

  // Nearest road distance across 4-corner + center sample
  let minRoadDist = Infinity;
  for (const r of CITY_ROAD_RECTS) {
    const d = distancePointToRect(centerX, centerY, r);
    if (d < minRoadDist) minRoadDist = d;
  }

  const areaM2 = Math.round((rect.w * rect.h) / 42);
  const roadAccessScore = Math.max(10, Math.min(100, Math.round(105 - minRoadDist / 9)));
  const zoneMult =
    zoneKind === 'centrum'
      ? 1.85
      : zoneKind === 'ekspresowa'
        ? 1.45
        : zoneKind === 'dk'
          ? 1.25
          : zoneKind === 'przemysl'
            ? 1.15
            : zoneKind === 'obrzeza'
              ? 1.0
              : 0.62;
  const attractivenessScore = Math.max(18, Math.min(99, Math.round(roadAccessScore * 0.65 + zoneMult * 24)));
  const pricePerM2Pln = Math.round((240 + roadAccessScore * 2.2) * zoneMult * (hasDemolitionRuin ? 0.78 : 1.0));
  const totalPricePln = Math.round(areaM2 * pricePerM2Pln);

  // 1. Main Polish region boundaries (excludes foreign border corridors & Baltic Sea)
  if (
    rect.x < MAIN_REGION_BOUNDS.x + 120 ||
    rect.y < SEA_BEACH_Y_BOTTOM + 40 ||
    rect.x + rect.w > MAIN_REGION_BOUNDS.x + MAIN_REGION_BOUNDS.w - 120 ||
    rect.y + rect.h > WORLD_H - 120
  ) {
    return {
      valid: false,
      reason: 'Poza głównym obszarem regionu (granica lub pas nadmorski).',
      zoneKind,
      districtLabel: zoneInfo.roadName,
      nearestRoadDistPx: Math.round(minRoadDist),
      roadAccessScore,
      attractivenessScore,
      pricePerM2Pln,
      totalPricePln,
    };
  }

  // 2. Water check (5 sample points)
  const samples: Vec2[] = [
    { x: centerX, y: centerY },
    { x: rect.x + 12, y: rect.y + 12 },
    { x: rect.x + rect.w - 12, y: rect.y + 12 },
    { x: rect.x + 12, y: rect.y + rect.h - 12 },
    { x: rect.x + rect.w - 12, y: rect.y + rect.h - 12 },
  ];
  for (const pt of samples) {
    if (isPointInBlockedWater(pt.x, pt.y, 18, false)) {
      return {
        valid: false,
        reason: 'Kolizja z rzeką, jeziorem lub Morzem Bałtyckim.',
        zoneKind,
        districtLabel: zoneInfo.roadName,
        nearestRoadDistPx: Math.round(minRoadDist),
        roadAccessScore,
        attractivenessScore,
        pricePerM2Pln,
        totalPricePln,
      };
    }
  }

  // 3. Road overlap check (must NOT block public roads!)
  for (const road of CITY_ROAD_RECTS) {
    if (rectsOverlap(rect, road, 8)) {
      return {
        valid: false,
        reason: 'Kolizja z drogą publiczną lub trasą szybkiego ruchu!',
        zoneKind,
        districtLabel: zoneInfo.roadName,
        nearestRoadDistPx: Math.round(minRoadDist),
        roadAccessScore,
        attractivenessScore,
        pricePerM2Pln,
        totalPricePln,
      };
    }
  }

  // 4. Forest collision check
  for (const forest of FOREST_OBSTACLE_RECTS) {
    if (rectsOverlap(rect, forest, 6)) {
      return {
        valid: false,
        reason: 'Teren zalesiony / obszar chroniony (kolizja z lasem).',
        zoneKind,
        districtLabel: zoneInfo.roadName,
        nearestRoadDistPx: Math.round(minRoadDist),
        roadAccessScore,
        attractivenessScore,
        pricePerM2Pln,
        totalPricePln,
      };
    }
  }

  // 5. Existing world buildings / residential / service infrastructure
  const worldObstacles = getWorldStaticObstacleRects();
  for (const obs of worldObstacles) {
    if (rectsOverlap(rect, obs, 12)) {
      return {
        valid: false,
        reason: 'Kolizja z istniejącym budynkiem lub infrastrukturą miasta.',
        zoneKind,
        districtLabel: zoneInfo.roadName,
        nearestRoadDistPx: Math.round(minRoadDist),
        roadAccessScore,
        attractivenessScore,
        pricePerM2Pln,
        totalPricePln,
      };
    }
  }

  // 6. mBiznes fixed commercial plots
  for (const bp of BUSINESS_PLOTS_CATALOG) {
    if (rectsOverlap(rect, bp.rect, 12)) {
      return {
        valid: false,
        reason: `Kolizja z wyznaczoną parcelą mBiznes (${bp.shortName}).`,
        zoneKind,
        districtLabel: zoneInfo.roadName,
        nearestRoadDistPx: Math.round(minRoadDist),
        roadAccessScore,
        attractivenessScore,
        pricePerM2Pln,
        totalPricePln,
      };
    }
  }

  // 7. Player's existing plots
  const propState = ensureCustomPropertyState(save);
  for (const existing of propState.plots) {
    if (rectsOverlap(rect, existing.rect, 12)) {
      return {
        valid: false,
        reason: `Kolizja z Twoją istniejącą działką (${existing.name}).`,
        zoneKind,
        districtLabel: zoneInfo.roadName,
        nearestRoadDistPx: Math.round(minRoadDist),
        roadAccessScore,
        attractivenessScore,
        pricePerM2Pln,
        totalPricePln,
      };
    }
  }

  return {
    valid: true,
    zoneKind,
    districtLabel: zoneInfo.roadName,
    nearestRoadDistPx: Math.round(minRoadDist),
    roadAccessScore,
    attractivenessScore,
    pricePerM2Pln,
    totalPricePln,
  };
}

// ============================================================================
// 4. BUY LAND, DEMOLISH, BUILD, EXPAND, RENOVATE & SELL
// ============================================================================

export function buyLandPlot(
  save: SaveGame,
  params: {
    name: string;
    centerX: number;
    centerY: number;
    widthPx: number;
    heightPx: number;
    rotationDeg?: 0 | 90 | 180 | 270;
    hasDemolitionRuin?: boolean;
    useBankLoan?: boolean;
  }
): { nextState: SaveGame; ok: boolean; message: string; plotId?: string } {
  const rot = params.rotationDeg ?? 0;
  const check = evaluateLandPlotPlacement(
    save,
    params.centerX,
    params.centerY,
    params.widthPx,
    params.heightPx,
    rot,
    Boolean(params.hasDemolitionRuin)
  );
  if (!check.valid) {
    return { nextState: save, ok: false, message: check.reason || 'Nie można kupić działki w tym miejscu.' };
  }

  const dims = getRotatedPlotDimensions(params.widthPx, params.heightPx, rot);
  const rect: Rect = {
    x: Math.round(params.centerX - dims.w / 2),
    y: Math.round(params.centerY - dims.h / 2),
    w: dims.w,
    h: dims.h,
  };
  const areaM2 = Math.round((rect.w * rect.h) / 42);
  const demolitionCostPln = params.hasDemolitionRuin ? Math.round(areaM2 * 45) : 0;

  const st = ensureCustomPropertyState(save);
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  let nextBal = bal;
  const nextLoans = [...st.investmentLoans];

  if (params.useBankLoan) {
    const downPayment = Math.round(check.totalPricePln * 0.2);
    if (bal < downPayment) {
      return {
        nextState: save,
        ok: false,
        message: `Brak środków na wkład własny 20% (${formatPLN(downPayment)}).`,
      };
    }
    const principal = check.totalPricePln - downPayment;
    nextBal = Math.round((bal - downPayment) * 100) / 100;
    nextLoans.push({
      id: uid('loan_land'),
      purpose: `Kredyt na działkę: ${params.name}`,
      principalPln: principal,
      remainingPln: Math.round(principal * 1.12),
      dailyInstallmentPln: Math.max(250, Math.round((principal * 1.12) / 180)),
      interestPct: 12,
      takenDate: save.currentDate,
    });
  } else {
    if (bal < check.totalPricePln) {
      return {
        nextState: save,
        ok: false,
        message: `Brak środków na zakup działki (${formatPLN(check.totalPricePln)} wymagane, masz ${formatPLN(bal)}). Możesz wziąć kredyt inwestycyjny.`,
      };
    }
    nextBal = Math.round((bal - check.totalPricePln) * 100) / 100;
  }

  const plot: PlayerLandPlot = {
    id: uid('plot'),
    name: params.name.trim() || `Działka ${check.districtLabel}`,
    zoneKind: check.zoneKind,
    districtLabel: check.districtLabel,
    rect,
    rotationDeg: rot,
    areaM2,
    purchasePricePln: check.totalPricePln,
    currentValuePln: check.totalPricePln,
    roadAccessScore: check.roadAccessScore,
    attractivenessScore: check.attractivenessScore,
    nearestRoadDistPx: check.nearestRoadDistPx,
    hasDemolitionRuin: Boolean(params.hasDemolitionRuin),
    demolitionCostPln,
    acquiredDate: save.currentDate,
    building: null,
  };

  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      customProperties: {
        ...st,
        plots: [...st.plots, plot],
        investmentLoans: nextLoans,
        activePropertyId: plot.id,
      },
    },
    ok: true,
    plotId: plot.id,
    message: `Zakupiono działkę „${plot.name}” (${areaM2} m², dostęp do dróg ${check.roadAccessScore}/100) za ${formatPLN(check.totalPricePln)}!`,
  };
}

export function demolishPlotRuin(
  save: SaveGame,
  plotId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  const plot = st.plots.find((p) => p.id === plotId);
  if (!plot) return { nextState: save, ok: false, message: 'Nie znaleziono działki.' };
  if (!plot.hasDemolitionRuin) {
    return { nextState: save, ok: false, message: 'Działka jest już czysta i gotowa pod budowę.' };
  }
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (bal < plot.demolitionCostPln) {
    return {
      nextState: save,
      ok: false,
      message: `Brak środków na rozbiórkę starej zabudowy (${formatPLN(plot.demolitionCostPln)}).`,
    };
  }
  const nextBal = Math.round((bal - plot.demolitionCostPln) * 100) / 100;
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      customProperties: {
        ...st,
        plots: st.plots.map((p) =>
          p.id === plotId
            ? {
                ...p,
                hasDemolitionRuin: false,
                currentValuePln: Math.round(p.currentValuePln * 1.18),
              }
            : p
        ),
      },
    },
    ok: true,
    message: `Wykonano rozbiórkę starego obiektu na działce ${plot.name} za ${formatPLN(plot.demolitionCostPln)}. Teren gotowy pod budowę!`,
  };
}

export function computeConstructionQuote(
  blueprint: BuildingBlueprintSpec,
  cfg: BuildingCustomizationConfig
): { totalCostPln: number; upfrontCostPln: number; dailyInstallmentPln: number; buildDays: number } {
  const sizeMult = cfg.sizeScale === 'compact' ? 0.8 : cfg.sizeScale === 'xl' ? 1.45 : 1.0;
  const floorMult = 1 + Math.max(0, cfg.floors - 1) * 0.42;
  let extrasCost = 0;
  if (cfg.surface === 'kostka') extrasCost += 18000;
  else if (cfg.surface === 'asfalt') extrasCost += 14000;
  else if (cfg.surface === 'beton') extrasCost += 11000;
  if (cfg.hasFence) extrasCost += 12000;
  if (cfg.hasLighting) extrasCost += 9500;
  if (cfg.hasCctv) extrasCost += 14000;
  if (cfg.hasAutoGate) extrasCost += 16500;
  if (cfg.hasSignage) extrasCost += 8500;
  if (cfg.hasCustomerOffice) extrasCost += 34000;
  if (cfg.coveredParking) extrasCost += 48000;
  if (cfg.hasTicketMachine) extrasCost += 19000;
  if (cfg.hasBarrier) extrasCost += 15000;

  const contractorMult = cfg.contractorMode === 'turnkey' ? 1.18 : 1.0;
  const totalCostPln = Math.round((blueprint.baseBuildCostPln * sizeMult * floorMult + extrasCost) * contractorMult);
  const crewSpeedBonus = cfg.contractorMode === 'turnkey' ? 0.65 : 1.0;
  const buildDays = Math.max(1, Math.round(blueprint.baseBuildDays * sizeMult * crewSpeedBonus));
  const upfrontCostPln = Math.round(totalCostPln * 0.4);
  const remaining = totalCostPln - upfrontCostPln;
  const dailyInstallmentPln = Math.max(1000, Math.round(remaining / buildDays));

  return { totalCostPln, upfrontCostPln, dailyInstallmentPln, buildDays };
}

export function startBuildingConstruction(
  save: SaveGame,
  plotId: string,
  blueprintId: BuildingBlueprintId,
  customName: string,
  cfg: BuildingCustomizationConfig,
  rotationDeg?: 0 | 90 | 180 | 270
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  const plot = st.plots.find((p) => p.id === plotId);
  if (!plot) return { nextState: save, ok: false, message: 'Najpierw wybierz lub kup działkę.' };
  if (plot.hasDemolitionRuin) {
    return { nextState: save, ok: false, message: 'Na działce stoi stara zabudowa. Najpierw zleć rozbiórkę.' };
  }
  if (plot.building) {
    return { nextState: save, ok: false, message: 'Na tej działce stoi już budynek lub trwa budowa.' };
  }
  const bp = BUILDING_BLUEPRINTS.find((b) => b.id === blueprintId);
  if (!bp) return { nextState: save, ok: false, message: 'Nieznany projekt budynku.' };

  const safeCfg: BuildingCustomizationConfig = {
    ...cfg,
    floors: Math.max(1, Math.min(bp.maxFloors, cfg.floors)),
  };
  const quote = computeConstructionQuote(bp, safeCfg);
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (bal < quote.upfrontCostPln) {
    return {
      nextState: save,
      ok: false,
      message: `Brak środków na start budowy — zaliczka 40% to ${formatPLN(quote.upfrontCostPln)}.`,
    };
  }

  const sizeSpotsMult = safeCfg.sizeScale === 'compact' ? 0.75 : safeCfg.sizeScale === 'xl' ? 1.5 : 1.0;
  const spots = Math.max(4, Math.round((bp.defaultSpots ?? 8) * sizeSpotsMult));

  const building: CustomBuildingRecord = {
    id: uid('bld'),
    blueprintId: bp.id,
    name: customName.trim() || bp.name,
    category: bp.category,
    rotationDeg: rotationDeg ?? plot.rotationDeg,
    status: 'under_construction',
    buildProgressDays: 0,
    buildTotalDays: quote.buildDays,
    dailyBuildInstallmentPln: quote.dailyInstallmentPln,
    totalInvestedPln: quote.upfrontCostPln,
    level: 1,
    conditionPct: 100,
    gateOpen: false,
    leasedOut: false,
    monthlyLeaseIncomePln: Math.round(quote.totalCostPln * 0.045),
    config: safeCfg,
    lastRevenueDayPln: 0,
    lastExpensesDayPln: 0,
    totalRevenuePln: 0,
    totalExpensesPln: 0,
    autokomis: bp.supportsAutokomis
      ? {
          displaySpots: spots,
          financingEnabled: bp.id === 'moto_showroom' || bp.id === 'moto_showroom_luxury',
          listings: [],
          pendingClientOffers: [],
          walkInSellers: [createWalkInSeller(save.currentDate)],
          carsSoldCount: 0,
          totalSalesVolumePln: 0,
        }
      : undefined,
    warehouse: bp.supportsWarehouse
      ? {
          capacityM2: Math.round(bp.baseAreaM2 * sizeSpotsMult),
          rentedOutM2: 0,
          rentRatePerM2Daily: bp.id === 'wh_cold' ? 11 : 7,
          forklifts: 1,
          racks: 2,
          storedItems: [],
          contracts: [createWarehouseContract(0), createWarehouseContract(1)],
          deliveriesCompleted: 0,
        }
      : undefined,
    parking: bp.supportsParking
      ? {
          totalSpots: spots,
          occupiedSpots: 0,
          hourlyRatePln: bp.id === 'moto_parking_truck' ? 18 : 8,
          dailyRatePln: bp.id === 'moto_parking_truck' ? 95 : 45,
          monthlyRatePln: bp.id === 'moto_parking_truck' ? 950 : 390,
          allowPassenger: bp.id !== 'moto_parking_truck',
          allowVans: true,
          allowTrucks: bp.id === 'moto_parking_truck' || bp.id === 'other_transport_base',
          is24h: true,
        }
      : undefined,
  };

  const nextBal = Math.round((bal - quote.upfrontCostPln) * 100) / 100;
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      customProperties: {
        ...st,
        plots: st.plots.map((p) =>
          p.id === plotId ? { ...p, rotationDeg: rotationDeg ?? p.rotationDeg, building } : p
        ),
      },
    },
    ok: true,
    message: `Rozpoczęto budowę: ${building.name} (${quote.buildDays} dni, zaliczka ${formatPLN(quote.upfrontCostPln)})!`,
  };
}

export function resumePausedConstruction(
  save: SaveGame,
  plotId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  const plot = st.plots.find((p) => p.id === plotId);
  if (!plot?.building || plot.building.status !== 'paused_funds') {
    return { nextState: save, ok: false, message: 'Budowa nie jest wstrzymana.' };
  }
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (bal < plot.building.dailyBuildInstallmentPln) {
    return {
      nextState: save,
      ok: false,
      message: `Nadal brakuje ${formatPLN(plot.building.dailyBuildInstallmentPln)} na dzienną transzę budowy.`,
    };
  }
  return {
    nextState: {
      ...save,
      customProperties: {
        ...st,
        plots: st.plots.map((p) =>
          p.id === plotId && p.building ? { ...p, building: { ...p.building, status: 'under_construction' } } : p
        ),
      },
    },
    ok: true,
    message: `Wznowiono prace budowlane na działce ${plot.name}!`,
  };
}

export function upgradeBuildingLevel(
  save: SaveGame,
  plotId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  const plot = st.plots.find((p) => p.id === plotId);
  if (!plot?.building || plot.building.status !== 'active') {
    return { nextState: save, ok: false, message: 'Budynek musi być ukończony przed rozbudową.' };
  }
  if (plot.building.level >= 4) {
    return { nextState: save, ok: false, message: 'Obiekt osiągnął maksymalny poziom rozbudowy (4/4).' };
  }
  const bp = BUILDING_BLUEPRINTS.find((b) => b.id === plot.building!.blueprintId);
  const cost = Math.round((bp?.baseBuildCostPln ?? 250000) * 0.35 * plot.building.level);
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (bal < cost) {
    return { nextState: save, ok: false, message: `Brak środków na rozbudowę (${formatPLN(cost)}).` };
  }
  const nextBal = Math.round((bal - cost) * 100) / 100;
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      customProperties: {
        ...st,
        plots: st.plots.map((p) => {
          if (p.id !== plotId || !p.building) return p;
          const b = p.building;
          return {
            ...p,
            currentValuePln: Math.round(p.currentValuePln + cost * 0.9),
            building: {
              ...b,
              level: b.level + 1,
              totalInvestedPln: b.totalInvestedPln + cost,
              monthlyLeaseIncomePln: Math.round(b.monthlyLeaseIncomePln * 1.25),
              autokomis: b.autokomis ? { ...b.autokomis, displaySpots: b.autokomis.displaySpots + 3 } : undefined,
              warehouse: b.warehouse ? { ...b.warehouse, capacityM2: Math.round(b.warehouse.capacityM2 * 1.35) } : undefined,
              parking: b.parking ? { ...b.parking, totalSpots: b.parking.totalSpots + 6 } : undefined,
            },
          };
        }),
      },
    },
    ok: true,
    message: `Rozbudowano ${plot.building.name} do poziomu ${plot.building.level + 1}/4 (+miejsca i +przychody)!`,
  };
}

export function renovateBuilding(
  save: SaveGame,
  plotId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  const plot = st.plots.find((p) => p.id === plotId);
  if (!plot?.building) return { nextState: save, ok: false, message: 'Brak budynku na działce.' };
  const missingPct = Math.max(0, 100 - plot.building.conditionPct);
  if (missingPct <= 1) return { nextState: save, ok: false, message: 'Obiekt jest w idealnym stanie technicznym.' };
  const cost = Math.max(2500, Math.round(missingPct * 950));
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (bal < cost) return { nextState: save, ok: false, message: `Brak środków na remont (${formatPLN(cost)}).` };
  const nextBal = Math.round((bal - cost) * 100) / 100;
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      customProperties: {
        ...st,
        plots: st.plots.map((p) =>
          p.id === plotId && p.building ? { ...p, building: { ...p.building, conditionPct: 100 } } : p
        ),
      },
    },
    ok: true,
    message: `Wykonano remont ${plot.building.name} za ${formatPLN(cost)} (stan 100%).`,
  };
}

export function togglePropertyGate(save: SaveGame, plotId: string): SaveGame {
  const st = ensureCustomPropertyState(save);
  return {
    ...save,
    customProperties: {
      ...st,
      plots: st.plots.map((p) =>
        p.id === plotId && p.building ? { ...p, building: { ...p.building, gateOpen: !p.building.gateOpen } } : p
      ),
    },
  };
}

export function toggleLeaseOutProperty(save: SaveGame, plotId: string): { nextState: SaveGame; message: string } {
  const st = ensureCustomPropertyState(save);
  const plot = st.plots.find((p) => p.id === plotId);
  if (!plot?.building || plot.building.status !== 'active') {
    return { nextState: save, message: 'Tylko gotowy obiekt może zostać wynajęty.' };
  }
  const nextVal = !plot.building.leasedOut;
  return {
    nextState: {
      ...save,
      customProperties: {
        ...st,
        plots: st.plots.map((p) =>
          p.id === plotId && p.building ? { ...p, building: { ...p.building, leasedOut: nextVal } } : p
        ),
      },
    },
    message: nextVal
      ? `Wynajęto obiekt ${plot.building.name} najemcy komercyjnemu (${formatPLN(plot.building.monthlyLeaseIncomePln)}/mies.).`
      : `Zakończono najem — obiekt ${plot.building.name} wraca pod Twój bezpośredni zarząd.`,
  };
}

export function sellCustomProperty(
  save: SaveGame,
  plotId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  const plot = st.plots.find((p) => p.id === plotId);
  if (!plot) return { nextState: save, ok: false, message: 'Nie znaleziono nieruchomości.' };
  const bldVal = plot.building ? Math.round(plot.building.totalInvestedPln * (0.72 + plot.building.conditionPct * 0.002)) : 0;
  const salePrice = Math.round(plot.currentValuePln * 0.92 + bldVal);
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const nextBal = Math.round((bal + salePrice) * 100) / 100;
  const remainingPlots = st.plots.filter((p) => p.id !== plotId);
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      customProperties: {
        ...st,
        plots: remainingPlots,
        employees: st.employees.filter((e) => e.propertyId !== plotId),
        activePropertyId: remainingPlots[0]?.id ?? null,
      },
    },
    ok: true,
    message: `Sprzedano nieruchomość „${plot.name}” za ${formatPLN(salePrice)}!`,
  };
}

// ============================================================================
// 5. AUTOKOMIS (DEALERSHIP INVENTORY, NEGOTIATIONS & PHYSICAL LOT SLOTS)
// ============================================================================

function createWalkInSeller(date: string): WalkInSellerOffer {
  const tpl = DEALER_CAR_TEMPLATES[Math.floor(Math.random() * DEALER_CAR_TEMPLATES.length)];
  const ask = Math.round(tpl.wholesalePln * (0.94 + Math.random() * 0.14));
  return {
    id: uid('seller'),
    sellerName: randomPolishName(),
    brand: tpl.brand,
    modelName: tpl.modelName,
    year: tpl.year,
    mileageKm: tpl.mileageKm + Math.round(Math.random() * 25000),
    fuelType: tpl.fuelType,
    hp: tpl.hp,
    colorHex: tpl.colorHex,
    bodyType: tpl.bodyType,
    sellerAskPln: ask,
    estimatedMarketPln: tpl.marketPln,
    createdDate: date,
  };
}

function createClientOffer(listing: AutokomisCarListing, date: string): AutokomisClientOffer {
  const ratio = 0.84 + Math.random() * 0.14;
  return {
    id: uid('offer'),
    listingId: listing.id,
    clientName: randomPolishName(),
    carLabel: `${listing.brand} ${listing.modelName} (${listing.year})`,
    askingPricePln: listing.askingPricePln,
    offeredPricePln: Math.round((listing.askingPricePln * ratio) / 100) * 100,
    financingRequested: Math.random() < 0.38,
    mood: ratio > 0.94 ? 'zdecydowany' : ratio > 0.88 ? 'negocjuje' : 'ostrożny',
    questionText: 'Czy możliwa jest zniżka przy płatności dziś lub rozłożenie na raty?',
    createdDate: date,
    roundsLeft: 2,
  };
}

export function buyDealerStockCar(
  save: SaveGame,
  plotId: string,
  templateIdx: number
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  const plot = st.plots.find((p) => p.id === plotId);
  const ak = plot?.building?.autokomis;
  if (!plot?.building || !ak) return { nextState: save, ok: false, message: 'Ten obiekt nie jest autokomisem.' };
  if (plot.building.status !== 'active') return { nextState: save, ok: false, message: 'Obiekt w budowie.' };
  if (ak.listings.length >= ak.displaySpots) {
    return { nextState: save, ok: false, message: `Brak wolnych miejsc na placu (${ak.listings.length}/${ak.displaySpots}).` };
  }
  const tpl = DEALER_CAR_TEMPLATES[templateIdx] ?? DEALER_CAR_TEMPLATES[0];
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (bal < tpl.wholesalePln) {
    return { nextState: save, ok: false, message: `Brak środków (${formatPLN(tpl.wholesalePln)}).` };
  }
  const item: AutokomisCarListing = {
    id: uid('ak_car'),
    source: 'dealer_buy',
    brand: tpl.brand,
    modelName: tpl.modelName,
    year: tpl.year,
    mileageKm: tpl.mileageKm,
    fuelType: tpl.fuelType,
    hp: tpl.hp,
    colorHex: tpl.colorHex,
    bodyType: tpl.bodyType,
    plateNumber: `WI ${1000 + Math.floor(Math.random() * 8999)}K`,
    acquisitionCostPln: tpl.wholesalePln,
    askingPricePln: tpl.marketPln,
    marketValuePln: tpl.marketPln,
    listedDate: save.currentDate,
  };
  const nextBal = Math.round((bal - tpl.wholesalePln) * 100) / 100;
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      customProperties: {
        ...st,
        plots: st.plots.map((p) =>
          p.id === plotId && p.building?.autokomis
            ? {
                ...p,
                building: {
                  ...p.building,
                  autokomis: {
                    ...p.building.autokomis,
                    listings: [...p.building.autokomis.listings, item],
                    pendingClientOffers: [...p.building.autokomis.pendingClientOffers, createClientOffer(item, save.currentDate)],
                  },
                },
              }
            : p
        ),
      },
    },
    ok: true,
    message: `Kupiono ${tpl.brand} ${tpl.modelName} na plac komisu! Samochód stoi już na ekspozycji na żywo.`,
  };
}

export function listPlayerCarInAutokomis(
  save: SaveGame,
  plotId: string,
  carId: string,
  askingPricePln: number
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  const plot = st.plots.find((p) => p.id === plotId);
  const ak = plot?.building?.autokomis;
  if (!plot?.building || !ak) return { nextState: save, ok: false, message: 'Ten obiekt nie jest autokomisem.' };
  if (ak.listings.length >= ak.displaySpots) {
    return { nextState: save, ok: false, message: 'Brak wolnych miejsc ekspozycyjnych na placu.' };
  }
  const car = (save.ownedCars || []).find((c) => c.id === carId);
  if (!car) return { nextState: save, ok: false, message: 'Nie znaleziono pojazdu.' };
  const item: AutokomisCarListing = {
    id: uid('ak_own'),
    source: 'player_car',
    ownedCarId: car.id,
    brand: car.config.brand,
    modelName: car.config.modelName,
    year: car.year,
    mileageKm: Math.round(car.mileageKm ?? 15000),
    fuelType: car.config.fuelType || 'Benzyna',
    hp: car.config.hp,
    colorHex: car.config.paintHex || '#334155',
    bodyType: car.config.bodyType || 'sedan',
    plateNumber: car.plateNumber,
    acquisitionCostPln: car.purchasePrice || car.currentValue,
    askingPricePln: Math.max(5000, Math.round(askingPricePln)),
    marketValuePln: car.currentValue || car.purchasePrice,
    listedDate: save.currentDate,
  };
  const nextCars = (save.ownedCars || []).map((c) =>
    c.id === carId ? { ...c, parkedInGarageId: plotId } : c
  );
  return {
    nextState: {
      ...save,
      ownedCars: nextCars,
      customProperties: {
        ...st,
        plots: st.plots.map((p) =>
          p.id === plotId && p.building?.autokomis
            ? {
                ...p,
                building: {
                  ...p.building,
                  autokomis: {
                    ...p.building.autokomis,
                    listings: [...p.building.autokomis.listings, item],
                    pendingClientOffers: [...p.building.autokomis.pendingClientOffers, createClientOffer(item, save.currentDate)],
                  },
                },
              }
            : p
        ),
      },
    },
    ok: true,
    message: `Wystawiono Twoje auto ${car.config.brand} ${car.config.modelName} na plac autokomisu za ${formatPLN(item.askingPricePln)}!`,
  };
}

export function acceptConsignmentInAutokomis(
  save: SaveGame,
  plotId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  const plot = st.plots.find((p) => p.id === plotId);
  const ak = plot?.building?.autokomis;
  if (!plot?.building || !ak) return { nextState: save, ok: false, message: 'Ten obiekt nie jest autokomisem.' };
  if (ak.listings.length >= ak.displaySpots) {
    return { nextState: save, ok: false, message: 'Brak miejsca na placu na auto w komis.' };
  }
  const tpl = DEALER_CAR_TEMPLATES[Math.floor(Math.random() * DEALER_CAR_TEMPLATES.length)];
  const item: AutokomisCarListing = {
    id: uid('ak_cons'),
    source: 'consignment',
    brand: tpl.brand,
    modelName: tpl.modelName,
    year: tpl.year,
    mileageKm: tpl.mileageKm,
    fuelType: tpl.fuelType,
    hp: tpl.hp,
    colorHex: tpl.colorHex,
    bodyType: tpl.bodyType,
    plateNumber: `WX ${2000 + Math.floor(Math.random() * 7999)}M`,
    acquisitionCostPln: 0,
    askingPricePln: tpl.marketPln,
    marketValuePln: tpl.marketPln,
    consignmentCommissionPct: 12,
    listedDate: save.currentDate,
  };
  return {
    nextState: {
      ...save,
      customProperties: {
        ...st,
        plots: st.plots.map((p) =>
          p.id === plotId && p.building?.autokomis
            ? {
                ...p,
                building: {
                  ...p.building,
                  autokomis: {
                    ...p.building.autokomis,
                    listings: [...p.building.autokomis.listings, item],
                    pendingClientOffers: [...p.building.autokomis.pendingClientOffers, createClientOffer(item, save.currentDate)],
                  },
                },
              }
            : p
        ),
      },
    },
    ok: true,
    message: `Przyjęto ${tpl.brand} ${tpl.modelName} w komis (12% prowizji przy sprzedaży, 0 zł wkładu)!`,
  };
}

export function setAutokomisListingPrice(
  save: SaveGame,
  plotId: string,
  listingId: string,
  newPricePln: number
): SaveGame {
  const st = ensureCustomPropertyState(save);
  const safePrice = Math.max(3000, Math.round(newPricePln));
  return {
    ...save,
    customProperties: {
      ...st,
      plots: st.plots.map((p) =>
        p.id === plotId && p.building?.autokomis
          ? {
              ...p,
              building: {
                ...p.building,
                autokomis: {
                  ...p.building.autokomis,
                  listings: p.building.autokomis.listings.map((l) =>
                    l.id === listingId ? { ...l, askingPricePln: safePrice } : l
                  ),
                },
              },
            }
          : p
      ),
    },
  };
}

export function respondToAutokomisOffer(
  save: SaveGame,
  plotId: string,
  offerId: string,
  action: 'accept' | 'counter' | 'reject',
  counterPricePln?: number
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  const plot = st.plots.find((p) => p.id === plotId);
  const ak = plot?.building?.autokomis;
  if (!plot?.building || !ak) return { nextState: save, ok: false, message: 'Brak autokomisu.' };
  const offer = ak.pendingClientOffers.find((o) => o.id === offerId);
  if (!offer) return { nextState: save, ok: false, message: 'Oferta wygasła.' };
  const listing = ak.listings.find((l) => l.id === offer.listingId);

  if (action === 'reject' || !listing) {
    return {
      nextState: {
        ...save,
        customProperties: {
          ...st,
          plots: st.plots.map((p) =>
            p.id === plotId && p.building?.autokomis
              ? {
                  ...p,
                  building: {
                    ...p.building,
                    autokomis: {
                      ...p.building.autokomis,
                      pendingClientOffers: p.building.autokomis.pendingClientOffers.filter((o) => o.id !== offerId),
                    },
                  },
                }
              : p
          ),
        },
      },
      ok: true,
      message: `Odrzucono ofertę klienta ${offer.clientName}.`,
    };
  }

  if (action === 'counter') {
    const target = Math.max(offer.offeredPricePln, Math.round(counterPricePln ?? (offer.askingPricePln + offer.offeredPricePln) / 2));
    if (offer.roundsLeft <= 0 || target > listing.marketValuePln * 1.14) {
      return {
        nextState: {
          ...save,
          customProperties: {
            ...st,
            plots: st.plots.map((p) =>
              p.id === plotId && p.building?.autokomis
                ? {
                    ...p,
                    building: {
                      ...p.building,
                      autokomis: {
                        ...p.building.autokomis,
                        pendingClientOffers: p.building.autokomis.pendingClientOffers.filter((o) => o.id !== offerId),
                      },
                    },
                  }
                : p
            ),
          },
        },
        ok: false,
        message: `${offer.clientName} zrezygnował — cena ${formatPLN(target)} była zbyt wysoka.`,
      };
    }
    const newClientBid = Math.min(target, Math.round((offer.offeredPricePln + target) / 2));
    return {
      nextState: {
        ...save,
        customProperties: {
          ...st,
          plots: st.plots.map((p) =>
            p.id === plotId && p.building?.autokomis
              ? {
                  ...p,
                  building: {
                    ...p.building,
                    autokomis: {
                      ...p.building.autokomis,
                      pendingClientOffers: p.building.autokomis.pendingClientOffers.map((o) =>
                        o.id === offerId
                          ? {
                              ...o,
                              offeredPricePln: newClientBid,
                              roundsLeft: o.roundsLeft - 1,
                              questionText: `Klient podnosi ofertę do ${formatPLN(newClientBid)}. Zgadzasz się?`,
                            }
                          : o
                      ),
                    },
                  },
                }
              : p
          ),
        },
      },
      ok: true,
      message: `${offer.clientName} podniósł ofertę do ${formatPLN(newClientBid)}!`,
    };
  }

  // ACCEPT SALE
  if (offer.financingRequested && !ak.financingEnabled) {
    return {
      nextState: save,
      ok: false,
      message: 'Klient chce zakup ratalny — wykup najpierw usługę finansowania / kredytowania w autokomisie.',
    };
  }
  const sellersBonus = st.employees.filter((e) => e.propertyId === plotId && e.role === 'seller').length * 0.04;
  const salePrice = Math.round(offer.offeredPricePln * (1 + sellersBonus));
  const netGain =
    listing.source === 'consignment'
      ? Math.round(salePrice * ((listing.consignmentCommissionPct ?? 12) / 100))
      : salePrice;

  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const nextBal = Math.round((bal + netGain) * 100) / 100;
  const nextCars = listing.ownedCarId
    ? (save.ownedCars || []).filter((c) => c.id !== listing.ownedCarId)
    : save.ownedCars;

  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      ownedCars: nextCars,
      customProperties: {
        ...st,
        plots: st.plots.map((p) =>
          p.id === plotId && p.building?.autokomis
            ? {
                ...p,
                building: {
                  ...p.building,
                  lastRevenueDayPln: p.building.lastRevenueDayPln + netGain,
                  totalRevenuePln: p.building.totalRevenuePln + netGain,
                  autokomis: {
                    ...p.building.autokomis,
                    listings: p.building.autokomis.listings.filter((l) => l.id !== listing.id),
                    pendingClientOffers: p.building.autokomis.pendingClientOffers.filter((o) => o.listingId !== listing.id),
                    carsSoldCount: p.building.autokomis.carsSoldCount + 1,
                    totalSalesVolumePln: p.building.autokomis.totalSalesVolumePln + salePrice,
                  },
                },
              }
            : p
        ),
      },
    },
    ok: true,
    message:
      listing.source === 'consignment'
        ? `Sprzedano auto z komisu (${listing.brand} ${listing.modelName})! Twoja prowizja: +${formatPLN(netGain)}.`
        : `Sprzedano ${listing.brand} ${listing.modelName} klientowi ${offer.clientName} za +${formatPLN(netGain)}!`,
  };
}

export function buyWalkInSellerCar(
  save: SaveGame,
  plotId: string,
  sellerId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  const plot = st.plots.find((p) => p.id === plotId);
  const ak = plot?.building?.autokomis;
  if (!plot?.building || !ak) return { nextState: save, ok: false, message: 'Brak autokomisu.' };
  if (ak.listings.length >= ak.displaySpots) {
    return { nextState: save, ok: false, message: 'Brak miejsca na placu.' };
  }
  const s = ak.walkInSellers.find((w) => w.id === sellerId);
  if (!s) return { nextState: save, ok: false, message: 'Oferta sprzedającego wygasła.' };
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (bal < s.sellerAskPln) return { nextState: save, ok: false, message: `Brak środków (${formatPLN(s.sellerAskPln)}).` };
  const item: AutokomisCarListing = {
    id: uid('ak_in'),
    source: 'walk_in_buy',
    brand: s.brand,
    modelName: s.modelName,
    year: s.year,
    mileageKm: s.mileageKm,
    fuelType: s.fuelType,
    hp: s.hp,
    colorHex: s.colorHex,
    bodyType: s.bodyType,
    plateNumber: `WI ${3000 + Math.floor(Math.random() * 6999)}R`,
    acquisitionCostPln: s.sellerAskPln,
    askingPricePln: s.estimatedMarketPln,
    marketValuePln: s.estimatedMarketPln,
    listedDate: save.currentDate,
  };
  const nextBal = Math.round((bal - s.sellerAskPln) * 100) / 100;
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      customProperties: {
        ...st,
        plots: st.plots.map((p) =>
          p.id === plotId && p.building?.autokomis
            ? {
                ...p,
                building: {
                  ...p.building,
                  autokomis: {
                    ...p.building.autokomis,
                    listings: [...p.building.autokomis.listings, item],
                    walkInSellers: p.building.autokomis.walkInSellers.filter((w) => w.id !== sellerId),
                    pendingClientOffers: [...p.building.autokomis.pendingClientOffers, createClientOffer(item, save.currentDate)],
                  },
                },
              }
            : p
        ),
      },
    },
    ok: true,
    message: `Odkupiono ${s.brand} ${s.modelName} za ${formatPLN(s.sellerAskPln)} i wystawiono na plac za ${formatPLN(s.estimatedMarketPln)}!`,
  };
}

export function enableAutokomisFinancing(
  save: SaveGame,
  plotId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const cost = 45000;
  const st = ensureCustomPropertyState(save);
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (bal < cost) return { nextState: save, ok: false, message: `Brak środków (${formatPLN(cost)}).` };
  const nextBal = Math.round((bal - cost) * 100) / 100;
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      customProperties: {
        ...st,
        plots: st.plots.map((p) =>
          p.id === plotId && p.building?.autokomis
            ? {
                ...p,
                building: {
                  ...p.building,
                  autokomis: { ...p.building.autokomis, financingEnabled: true },
                },
              }
            : p
        ),
      },
    },
    ok: true,
    message: 'Uruchomiono dział finansowania i sprzedaży ratalnej w autokomisie!',
  };
}

// ============================================================================
// 6. WAREHOUSE, LOGISTICS CONTRACTS & COMMERCIAL PARKING
// ============================================================================

function createWarehouseContract(idxOffset = 0): WarehouseContract {
  const tpl = WAREHOUSE_CONTRACT_TEMPLATES[(Math.floor(Math.random() * WAREHOUSE_CONTRACT_TEMPLATES.length) + idxOffset) % WAREHOUSE_CONTRACT_TEMPLATES.length];
  return {
    id: uid('whc'),
    clientCompany: tpl.clientCompany,
    cargoLabel: tpl.cargoLabel,
    palletsRequired: tpl.palletsRequired,
    dailyPayoutPln: tpl.dailyPayoutPln,
    daysTotal: tpl.daysTotal,
    daysCompleted: 0,
    status: 'available',
    truckArrivingToday: false,
  };
}

export function buyWarehouseEquipmentOrUpgrade(
  save: SaveGame,
  plotId: string,
  kind: 'forklift' | 'rack' | 'rent_m2',
  amount = 50
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  const plot = st.plots.find((p) => p.id === plotId);
  if (!plot?.building?.warehouse) return { nextState: save, ok: false, message: 'Brak magazynu na tej działce.' };
  const wh = plot.building.warehouse;

  if (kind === 'rent_m2') {
    const newRent = Math.min(wh.capacityM2, Math.max(0, amount));
    return {
      nextState: {
        ...save,
        customProperties: {
          ...st,
          plots: st.plots.map((p) =>
            p.id === plotId && p.building?.warehouse
              ? { ...p, building: { ...p.building, warehouse: { ...p.building.warehouse, rentedOutM2: newRent } } }
              : p
          ),
        },
      },
      ok: true,
      message: `Ustawiono wynajem powierzchni dla firm zewnętrznych: ${newRent}/${wh.capacityM2} m² (${formatPLN(newRent * wh.rentRatePerM2Daily)}/dzień).`,
    };
  }

  const cost = kind === 'forklift' ? 42000 : 18500;
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (bal < cost) return { nextState: save, ok: false, message: `Brak środków (${formatPLN(cost)}).` };
  const nextBal = Math.round((bal - cost) * 100) / 100;
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      customProperties: {
        ...st,
        plots: st.plots.map((p) =>
          p.id === plotId && p.building?.warehouse
            ? {
                ...p,
                building: {
                  ...p.building,
                  warehouse: {
                    ...p.building.warehouse,
                    forklifts: p.building.warehouse.forklifts + (kind === 'forklift' ? 1 : 0),
                    racks: p.building.warehouse.racks + (kind === 'rack' ? 1 : 0),
                    capacityM2: p.building.warehouse.capacityM2 + (kind === 'rack' ? 80 : 0),
                  },
                },
              }
            : p
        ),
      },
    },
    ok: true,
    message:
      kind === 'forklift'
        ? 'Dokupiono wózek widłowy (+25% wydajności rozładunku)!'
        : 'Dokupiono regały wysokiego składowania (+80 m² pojemności)!',
  };
}

export function signWarehouseContract(
  save: SaveGame,
  plotId: string,
  contractId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  const plot = st.plots.find((p) => p.id === plotId);
  if (!plot?.building?.warehouse) return { nextState: save, ok: false, message: 'Brak magazynu.' };
  const c = plot.building.warehouse.contracts.find((x) => x.id === contractId);
  if (!c || c.status !== 'available') return { nextState: save, ok: false, message: 'Kontrakt niedostępny.' };
  return {
    nextState: {
      ...save,
      customProperties: {
        ...st,
        plots: st.plots.map((p) =>
          p.id === plotId && p.building?.warehouse
            ? {
                ...p,
                building: {
                  ...p.building,
                  warehouse: {
                    ...p.building.warehouse,
                    contracts: p.building.warehouse.contracts.map((x) =>
                      x.id === contractId ? { ...x, status: 'active', truckArrivingToday: true } : x
                    ),
                  },
                },
              }
            : p
        ),
      },
    },
    ok: true,
    message: `Podpisano kontrakt z ${c.clientCompany} (+${formatPLN(c.dailyPayoutPln)}/dzień)! Ciężarówki podjeżdżają pod rampę.`,
  };
}

export function storeWarehouseGoods(
  save: SaveGame,
  plotId: string,
  name: string,
  pallets: number
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  return {
    nextState: {
      ...save,
      customProperties: {
        ...st,
        plots: st.plots.map((p) =>
          p.id === plotId && p.building?.warehouse
            ? {
                ...p,
                building: {
                  ...p.building,
                  warehouse: {
                    ...p.building.warehouse,
                    storedItems: [
                      ...p.building.warehouse.storedItems,
                      { id: uid('item'), name: name.trim() || 'Paleta towaru', pallets, category: 'towar', valuePln: pallets * 1200 },
                    ],
                  },
                },
              }
            : p
        ),
      },
    },
    ok: true,
    message: `Przyjęto ${pallets} palet („${name}”) do magazynu.`,
  };
}

export function updateParkingRates(
  save: SaveGame,
  plotId: string,
  patch: Partial<ParkingRatesConfig>
): SaveGame {
  const st = ensureCustomPropertyState(save);
  return {
    ...save,
    customProperties: {
      ...st,
      plots: st.plots.map((p) =>
        p.id === plotId && p.building?.parking
          ? { ...p, building: { ...p.building, parking: { ...p.building.parking, ...patch } } }
          : p
      ),
    },
  };
}

// ============================================================================
// 7. STAFF, INVESTMENT LOANS & DAILY TICK
// ============================================================================

export function hirePropertyEmployee(
  save: SaveGame,
  propertyId: string,
  role: PropertyEmployeeRole
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  const spec = EMPLOYEE_ROLE_SPECS[role];
  const emp: PropertyEmployee = {
    id: uid('emp'),
    propertyId,
    name: randomPolishName(),
    role,
    monthlySalaryPln: spec.monthlySalaryPln,
    efficiencyPct: spec.efficiencyPct,
    hiredDate: save.currentDate,
  };
  return {
    nextState: {
      ...save,
      customProperties: { ...st, employees: [...st.employees, emp] },
    },
    ok: true,
    message: `Zatrudniono: ${emp.name} (${spec.label}, ${formatPLN(spec.monthlySalaryPln)}/mies.).`,
  };
}

export function firePropertyEmployee(save: SaveGame, employeeId: string): SaveGame {
  const st = ensureCustomPropertyState(save);
  return {
    ...save,
    customProperties: {
      ...st,
      employees: st.employees.filter((e) => e.id !== employeeId),
    },
  };
}

export function takePropertyInvestmentLoan(
  save: SaveGame,
  amountPln: number,
  purpose: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  if (st.investmentLoans.length >= 4) {
    return { nextState: save, ok: false, message: 'Osiągnięto limit 4 aktywnych kredytów inwestycyjnych.' };
  }
  const cleanAmt = Math.max(50000, Math.min(2500000, Math.round(amountPln)));
  const totalRepay = Math.round(cleanAmt * 1.14);
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const nextBal = Math.round((bal + cleanAmt) * 100) / 100;
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      customProperties: {
        ...st,
        investmentLoans: [
          ...st.investmentLoans,
          {
            id: uid('loan_inv'),
            purpose: purpose.trim() || 'Kredyt inwestycyjny na nieruchomości i budowę',
            principalPln: cleanAmt,
            remainingPln: totalRepay,
            dailyInstallmentPln: Math.max(400, Math.round(totalRepay / 180)),
            interestPct: 14,
            takenDate: save.currentDate,
          },
        ],
      },
    },
    ok: true,
    message: `Wypłacono kredyt inwestycyjny: +${formatPLN(cleanAmt)} na konto!`,
  };
}

export function repayPropertyInvestmentLoan(
  save: SaveGame,
  loanId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureCustomPropertyState(save);
  const loan = st.investmentLoans.find((l) => l.id === loanId);
  if (!loan) return { nextState: save, ok: false, message: 'Nie znaleziono kredytu.' };
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (bal < loan.remainingPln) return { nextState: save, ok: false, message: `Brak środków (${formatPLN(loan.remainingPln)}).` };
  const nextBal = Math.round((bal - loan.remainingPln) * 100) / 100;
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      customProperties: {
        ...st,
        investmentLoans: st.investmentLoans.filter((l) => l.id !== loanId),
      },
    },
    ok: true,
    message: `Spłacono w całości kredyt „${loan.purpose}” (${formatPLN(loan.remainingPln)})!`,
  };
}

export function tickCustomPropertiesDaily(state: SaveGame): {
  nextState: SaveGame;
  highlights: string[];
} {
  const highlights: string[] = [];
  if (!state.customProperties || state.customProperties.plots.length === 0) {
    return { nextState: state, highlights };
  }
  const st = ensureCustomPropertyState(state);
  let bal = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
  let totalTaxes = st.totalTaxesPaidPln;
  let totalUtils = st.totalUtilitiesPaidPln;

  const nextPlots = st.plots.map((plot) => {
    const b = plot.building;
    if (!b) {
      // Vacant land property tax (tiny daily fee)
      const landTax = Math.round(plot.areaM2 * 0.06);
      bal -= landTax;
      totalTaxes += landTax;
      return plot;
    }

    const staffForPlot = st.employees.filter((e) => e.propertyId === plot.id);
    const builderBoost = staffForPlot.some((e) => e.role === 'builder') ? 1 : 0;

    if (b.status === 'under_construction') {
      if (bal < b.dailyBuildInstallmentPln) {
        highlights.push(`🚧 Wstrzymano budowę „${b.name}” — brak środków na transzę (${formatPLN(b.dailyBuildInstallmentPln)}).`);
        return { ...plot, building: { ...b, status: 'paused_funds' as const } };
      }
      bal -= b.dailyBuildInstallmentPln;
      const nextDays = Math.min(b.buildTotalDays, b.buildProgressDays + 1 + builderBoost);
      const finished = nextDays >= b.buildTotalDays;
      if (finished) {
        highlights.push(`🎉 Ukończono budowę obiektu „${b.name}” na działce ${plot.name}! Obiekt działa już na mapie.`);
      }
      return {
        ...plot,
        building: {
          ...b,
          buildProgressDays: nextDays,
          totalInvestedPln: b.totalInvestedPln + b.dailyBuildInstallmentPln,
          status: finished ? ('active' as const) : ('under_construction' as const),
        },
      };
    }

    if (b.status === 'paused_funds') {
      return plot;
    }

    // Active building daily economy
    const bp = BUILDING_BLUEPRINTS.find((x) => x.id === b.blueprintId);
    const staffBonusMult = 1 + Math.min(0.8, staffForPlot.reduce((s, e) => s + e.efficiencyPct / 100, 0));
    const levelMult = 1 + (b.level - 1) * 0.35;
    const condMult = Math.max(0.45, b.conditionPct / 100);
    const accessMult = 0.75 + plot.attractivenessScore / 200;

    let dailyRev = 0;
    let nextAk = b.autokomis;
    let nextWh = b.warehouse;
    let nextPk = b.parking;

    if (b.leasedOut) {
      dailyRev = Math.round(b.monthlyLeaseIncomePln / 30);
    } else {
      dailyRev = Math.round((bp?.baseDailyRevenuePln ?? 1200) * levelMult * condMult * accessMult * staffBonusMult);

      if (nextPk) {
        const occRatio = Math.min(0.95, 0.35 + plot.attractivenessScore / 180 + (b.config.hasBarrier ? 0.1 : 0) + (b.config.hasCctv ? 0.1 : 0));
        const occ = Math.max(1, Math.round(nextPk.totalSpots * occRatio));
        const pkRev = Math.round(occ * (nextPk.dailyRatePln * 0.45 + nextPk.hourlyRatePln * 2.2) * staffBonusMult);
        dailyRev += pkRev;
        nextPk = { ...nextPk, occupiedSpots: occ };
      }

      if (nextWh) {
        const rentRev = Math.round(nextWh.rentedOutM2 * nextWh.rentRatePerM2Daily);
        let contractRev = 0;
        let completedDel = nextWh.deliveriesCompleted;
        const nextContracts = nextWh.contracts.map((c) => {
          if (c.status !== 'active') return c;
          contractRev += c.dailyPayoutPln;
          const nextDone = c.daysCompleted + 1;
          if (nextDone >= c.daysTotal) {
            completedDel += 1;
            highlights.push(`🚚 Ukończono kontrakt magazynowy (${c.clientCompany}) w ${b.name}!`);
            return createWarehouseContract(completedDel);
          }
          return { ...c, daysCompleted: nextDone, truckArrivingToday: true };
        });
        dailyRev += rentRev + contractRev;
        nextWh = { ...nextWh, contracts: nextContracts, deliveriesCompleted: completedDel };
      }

      if (nextAk) {
        const newOffers = [...nextAk.pendingClientOffers].slice(0, 6);
        if (nextAk.listings.length > 0 && newOffers.length < 4 && Math.random() < 0.72) {
          const rndListing = nextAk.listings[Math.floor(Math.random() * nextAk.listings.length)];
          newOffers.push(createClientOffer(rndListing, state.currentDate));
        }
        const sellers = nextAk.walkInSellers.length < 2 && Math.random() < 0.5
          ? [...nextAk.walkInSellers, createWalkInSeller(state.currentDate)]
          : nextAk.walkInSellers;
        nextAk = { ...nextAk, pendingClientOffers: newOffers, walkInSellers: sellers };
      }
    }

    const baseUpkeep = Math.round((bp?.baseDailyUpkeepPln ?? 400) * (1 + (b.level - 1) * 0.25));
    const payrollDay = Math.round(staffForPlot.reduce((s, e) => s + e.monthlySalaryPln, 0) / 30);
    const taxDay = Math.round(dailyRev * 0.08 + plot.areaM2 * 0.14);
    const utilsDay = Math.round(baseUpkeep * 0.65);
    const totalExpenses = baseUpkeep + payrollDay + taxDay;

    totalTaxes += taxDay;
    totalUtils += utilsDay;
    bal += dailyRev - totalExpenses;

    const wear = b.conditionPct > 15 ? (staffForPlot.some((e) => e.role === 'guard' || e.role === 'mechanic') ? 0.25 : 0.6) : 0;

    return {
      ...plot,
      building: {
        ...b,
        conditionPct: Math.max(10, Math.round((b.conditionPct - wear) * 10) / 10),
        lastRevenueDayPln: dailyRev,
        lastExpensesDayPln: totalExpenses,
        totalRevenuePln: b.totalRevenuePln + dailyRev,
        totalExpensesPln: b.totalExpensesPln + totalExpenses,
        autokomis: nextAk,
        warehouse: nextWh,
        parking: nextPk,
      },
    };
  });

  // Daily installment for investment loans
  const nextLoans: InvestmentLoanRecord[] = [];
  for (const loan of st.investmentLoans) {
    const pay = Math.min(loan.remainingPln, loan.dailyInstallmentPln);
    bal -= pay;
    const rem = Math.round(loan.remainingPln - pay);
    if (rem > 0) {
      nextLoans.push({ ...loan, remainingPln: rem });
    } else {
      highlights.push(`✅ Całkowicie spłacono kredyt inwestycyjny: ${loan.purpose}!`);
    }
  }

  const nextBal = Math.round(bal * 100) / 100;
  return {
    nextState: {
      ...state,
      bankBalance: nextBal,
      balance: nextBal,
      customProperties: {
        ...st,
        plots: nextPlots,
        investmentLoans: nextLoans,
        totalTaxesPaidPln: totalTaxes,
        totalUtilitiesPaidPln: totalUtils,
      },
    },
    highlights,
  };
}

// ============================================================================
// 8. LIVE WORLD SLOT COORDINATES (FOR RENDERING REAL CARS & TRUCKS ON MAP)
// ============================================================================

export function getAutokomisDisplayCarSlots(plot: PlayerLandPlot): Array<{
  listing: AutokomisCarListing;
  x: number;
  y: number;
  angle: number;
}> {
  const ak = plot.building?.autokomis;
  if (!ak || plot.building?.status !== 'active') return [];
  const r = plot.rect;
  const cols = Math.max(3, Math.floor((r.w - 36) / 48));
  return ak.listings.slice(0, ak.displaySpots).map((listing, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    return {
      listing,
      x: r.x + 34 + col * 48,
      y: r.y + r.h - 26 - row * 34,
      angle: -Math.PI / 2,
    };
  });
}

export function getParkingBayVehicleSlots(plot: PlayerLandPlot): Array<{
  x: number;
  y: number;
  angle: number;
  colorHex: string;
  isTruck: boolean;
}> {
  const pk = plot.building?.parking;
  if (!pk || plot.building?.status !== 'active') return [];
  const r = plot.rect;
  const isTruck = plot.building?.blueprintId === 'moto_parking_truck';
  const stepX = isTruck ? 68 : 42;
  const cols = Math.max(2, Math.floor((r.w - 40) / stepX));
  const colors = ['#cbd5e1', '#1e293b', '#dc2626', '#2563eb', '#f8fafc', '#475569'];
  const count = Math.min(pk.occupiedSpots, 10);
  const out = [];
  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    out.push({
      x: r.x + 36 + col * stepX,
      y: r.y + 42 + row * (isTruck ? 56 : 44),
      angle: Math.PI / 2,
      colorHex: colors[(i + plot.id.length) % colors.length],
      isTruck,
    });
  }
  return out;
}

export function getWarehouseRampTruckVisual(
  plot: PlayerLandPlot,
  nowSec: number
): { x: number; y: number; angle: number; active: boolean } | null {
  const wh = plot.building?.warehouse;
  if (!wh || plot.building?.status !== 'active') return null;
  const hasActiveContract = wh.contracts.some((c) => c.status === 'active');
  if (!hasActiveContract && wh.rentedOutM2 <= 0) return null;
  const r = plot.rect;
  const cycle = Math.sin(nowSec * 0.45);
  const offset = Math.max(0, cycle) * 42;
  return {
    x: r.x + r.w - 36 + offset,
    y: r.y + r.h / 2 + 12,
    angle: Math.PI,
    active: true,
  };
}

export function getPlayerCarsParkedAtPlot(save: SaveGame, plotId: string): OwnedCar[] {
  return (save.ownedCars || []).filter((c) => c.parkedInGarageId === plotId);
}
