import { addDaysISO, formatPLN } from './catalog';
import { OwnedCar } from './cars';
import { SaveGame } from './types';
import { isPlayerHomeless } from './adulthoodHousing';

// ============================================================================
// 1. TYPES
// ============================================================================

export type GarageTypeKind =
  | 'parents_home'
  | 'standalone'
  | 'house_attached'
  | 'multi_bay'
  | 'vip_showroom'
  | 'workshop_hall';

export type EquipmentId =
  | 'hydraulic_jack'
  | 'two_post_lift'
  | 'inspection_pit'
  | 'air_compressor'
  | 'pneumatic_tools'
  | 'tire_changer'
  | 'wheel_balancer'
  | 'obd_scanner'
  | 'battery_charger'
  | 'workbench'
  | 'tool_cabinets'
  | 'workshop_lighting'
  | 'pressure_washer'
  | 'pro_diagnostics';

export type EquipmentQualityTier = 1 | 2 | 3; // 1: Standard, 2: Pro, 3: Master

export type TuningCategory = 'engine' | 'wheels_suspension' | 'visual';

export type TuningPartId =
  // Engine & Performance
  | 'chip_stage_1'
  | 'chip_stage_2'
  | 'chip_stage_3'
  | 'ecu_custom_map'
  | 'intake_cold_air'
  | 'sport_air_filter'
  | 'turbo_hybrid'
  | 'turbo_big_single'
  | 'supercharger_kit'
  | 'exhaust_sport_catback'
  | 'exhaust_titanium'
  | 'intercooler_fmic'
  | 'clutch_heavy_duty'
  | 'gearbox_short_shift'
  | 'vmax_delimiter'
  // Wheels & Suspension
  | 'rims_bbs_18'
  | 'rims_oz_19'
  | 'rims_vossen_20'
  | 'tires_summer_sport'
  | 'tires_winter'
  | 'tires_allseason'
  | 'tires_semi_slick'
  | 'susp_lowering_springs'
  | 'susp_lift_kit'
  | 'susp_coilovers_kw'
  | 'susp_bilstein_dampers'
  // Visuals
  | 'vis_spoiler_gt'
  | 'vis_front_lip'
  | 'vis_bumpers_sport'
  | 'vis_side_skirts'
  | 'vis_window_tint'
  | 'vis_wrap_matte'
  | 'vis_wrap_satin'
  | 'vis_exhaust_tips_quad'
  | 'vis_interior_alcantara';

export interface GarageTemplateSpec {
  id: string;
  name: string;
  location: string;
  kind: GarageTypeKind;
  baseBays: number;
  maxBays: number;
  bayExpansionCostPln: number;
  buyPricePln: number;
  monthlyRentPln: number;
  standardLabel: string;
  description: string;
  starterEquipment?: Partial<Record<EquipmentId, EquipmentQualityTier>>;
}

export interface OwnedGarageRecord {
  id: string;
  templateId: string;
  name: string;
  location: string;
  kind: GarageTypeKind;
  ownership: 'parents' | 'owned' | 'rented';
  bays: number;
  maxBays: number;
  bayExpansionCostPln: number;
  purchasePricePln: number;
  monthlyRentPln: number;
  nextRentDueDate?: string;
  equipment: Partial<Record<EquipmentId, EquipmentQualityTier>>;
  acquiredDate: string;
}

export interface WorkshopEquipmentSpec {
  id: EquipmentId;
  name: string;
  shortName: string;
  description: string;
  benefitSummary: string;
  minBaysRequired: number;
  tierPrices: Record<EquipmentQualityTier, number>;
  tierLabels: Record<EquipmentQualityTier, string>;
}

export interface TuningPartSpec {
  id: TuningPartId;
  category: TuningCategory;
  name: string;
  manufacturer: string;
  qualityClass: 'Standard' | 'Sport' | 'Pro' | 'Race';
  pricePln: number;
  workshopLaborPln: number;
  deliveryDays: number; // 0 = available immediately, 1-3 = courier
  installMinutes: number;
  requiredEquipment: EquipmentId[];
  description: string;
  // Compatibility rules
  combustionOnly?: boolean;
  requiresTurboOrForced?: boolean;
  noSupercar?: boolean;
  requiresParts?: TuningPartId[];
  // Real performance effects
  hpPct?: number;
  hpAdd?: number;
  torquePct?: number;
  gripDelta?: number; // added to base tire grip coeff (e.g. +0.14)
  suspensionBonus?: number; // 0..0.35 handling improvement
  fuelMultDelta?: number; // e.g. +0.08 = +8% fuel burn
  reliabilityRiskDelta?: number; // 0..35 extra failure risk %
  topSpeedBonusKmh?: number;
  vmaxUnlock?: boolean;
  weightKgDelta?: number;
  rideHeightMm?: number; // negative = lowered, positive = lifted
  tireType?: 'summer_sport' | 'winter' | 'allseason' | 'semi_slick';
  wheelSizeInch?: number;
  wheelTypeLabel?: string;
  visualPatch?: {
    spoilerStyle?: 'none' | 'lip' | 'gt_wing';
    aeroBodyKit?: boolean;
    windowTintPct?: 0 | 35 | 65 | 90;
    exhaustStyle?: 'stock' | 'sport' | 'titanium_quad';
    customPaintFinish?: 'standard' | 'metallic' | 'pearl' | 'matte';
    interiorMaterial?: 'cloth' | 'eco_leather' | 'leather' | 'alcantara' | 'exclusive';
    isLowered?: boolean;
  };
}

export interface PendingPartOrder {
  id: string;
  partId: TuningPartId;
  orderedDate: string;
  deliverOnDate: string;
  paidPln: number;
  express: boolean;
}

export interface VehicleGarageTuningSummary {
  installedPartIds: TuningPartId[];
  totalHpBonus: number;
  totalTorqueBonusNm: number;
  gripBonus: number;
  suspensionHandlingBonus: number;
  fuelConsumptionMult: number; // 1.0 baseline
  reliabilityRiskPct: number; // 0..60
  rideHeightMm: number; // 0 baseline
  vmaxUnlocked: boolean;
  tireType?: 'summer_sport' | 'winter' | 'allseason' | 'semi_slick';
  tireBrand?: string;
  visualLabels: string[];
  lastModifiedDate?: string;
}

export interface GarageWorkshopState {
  garages: OwnedGarageRecord[];
  activeGarageId: string | null;
  ownedPartsInventory: TuningPartId[];
  pendingPartOrders: PendingPartOrder[];
}

// ============================================================================
// 2. CATALOGS (Garages, 14 Equipment Items, 35+ Tuning Parts)
// ============================================================================

export const GARAGE_TEMPLATES: GarageTemplateSpec[] = [
  {
    id: 'gar_praga_single',
    name: 'Garaż osiedlowy murowany',
    location: 'Praga-Południe',
    kind: 'standalone',
    baseBays: 1,
    maxBays: 2,
    bayExpansionCostPln: 38000,
    buyPricePln: 72000,
    monthlyRentPln: 650,
    standardLabel: 'Standardowy',
    description: 'Zamykany garaż z bramą stalową i instalacją 230 V. Idealny na pierwsze bezpieczne auto (0% ryzyka kradzieży).',
  },
  {
    id: 'gar_mokotow_box',
    name: 'Garaż podziemny prywatny',
    location: 'Mokotów',
    kind: 'standalone',
    baseBays: 2,
    maxBays: 3,
    bayExpansionCostPln: 55000,
    buyPricePln: 148000,
    monthlyRentPln: 1250,
    standardLabel: 'Dobry + monitoring',
    description: 'Ciepły zamykany boks garażowy w chronionym budynku z całodobowym monitoringiem.',
  },
  {
    id: 'gar_wawer_detached',
    name: 'Garaż wolnostojący podmiejski',
    location: 'Wawer',
    kind: 'standalone',
    baseBays: 2,
    maxBays: 4,
    bayExpansionCostPln: 48000,
    buyPricePln: 195000,
    monthlyRentPln: 1490,
    standardLabel: 'Wysoki / warsztatowy',
    description: 'Duża murowana bryła z podjazdem i miejscem na podnośnik dwukolumnowy oraz kompresor.',
  },
  {
    id: 'gar_wilanow_house',
    name: 'Garaż przy domu jednorodzinnym',
    location: 'Wilanów',
    kind: 'house_attached',
    baseBays: 2,
    maxBays: 5,
    bayExpansionCostPln: 68000,
    buyPricePln: 340000,
    monthlyRentPln: 2600,
    standardLabel: 'Premium',
    description: 'Ogrzewany garaż z żywiczną posadzką, automatyczną bramą i możliwością rozbudowy do 5 stanowisk.',
    starterEquipment: {
      workshop_lighting: 1,
      tool_cabinets: 1,
    },
  },
  {
    id: 'gar_bialoleka_hall',
    name: 'Hala garażowa wielostanowiskowa',
    location: 'Białołęka',
    kind: 'multi_bay',
    baseBays: 4,
    maxBays: 8,
    bayExpansionCostPln: 74000,
    buyPricePln: 460000,
    monthlyRentPln: 3400,
    standardLabel: 'Przemysłowy / 4+ aut',
    description: 'Szeroka hala z wysokim stropem idealna dla kolekcjonerów i rozbudowanego warsztatu tuningowego.',
    starterEquipment: {
      air_compressor: 1,
      workbench: 1,
    },
  },
  {
    id: 'gar_wola_workshop',
    name: 'Własny Warsztat Samochodowy',
    location: 'Wola Przemysłowa',
    kind: 'workshop_hall',
    baseBays: 3,
    maxBays: 8,
    bayExpansionCostPln: 82000,
    buyPricePln: 590000,
    monthlyRentPln: 4200,
    standardLabel: 'Profesjonalny Warsztat',
    description: 'Gotowa baza pod własny serwis i tuning z zamontowanym podnośnikiem hydraulicznym i oświetleniem LED.',
    starterEquipment: {
      hydraulic_jack: 1,
      two_post_lift: 1,
      workbench: 1,
      workshop_lighting: 2,
    },
  },
  {
    id: 'gar_konstancin_vip',
    name: 'Prywatny Garaż VIP Kolekcjonerski',
    location: 'Konstancin-Jeziorna',
    kind: 'vip_showroom',
    baseBays: 6,
    maxBays: 10,
    bayExpansionCostPln: 115000,
    buyPricePln: 1250000,
    monthlyRentPln: 8900,
    standardLabel: 'Luksusowy / VIP',
    description: 'Klimatyzowana galeria samochodowa z posadzką epoksydową, oświetleniem hex LED i najwyższym standardem zabezpieczeń.',
    starterEquipment: {
      workshop_lighting: 3,
      battery_charger: 2,
      pressure_washer: 2,
      tool_cabinets: 2,
    },
  },
];

export const WORKSHOP_EQUIPMENT_CATALOG: WorkshopEquipmentSpec[] = [
  {
    id: 'hydraulic_jack',
    name: 'Podnośnik samochodowy hydrauliczny',
    shortName: 'Podnośnik hydr.',
    description: 'Solidna żaba hydrauliczna z kobyłkami do szybkich prac przy kołach i zawieszeniu.',
    benefitSummary: 'Umożliwia wymianę kół, sprężyn i podstawowy montaż.',
    minBaysRequired: 1,
    tierPrices: { 1: 1200, 2: 2800, 3: 5600 },
    tierLabels: { 1: '2.5 t Standard', 2: '3.5 t Low-Profile Pro', 3: '4 t Master Aluminium' },
  },
  {
    id: 'two_post_lift',
    name: 'Podnośnik dwukolumnowy',
    shortName: 'Podnośnik 2-kol.',
    description: 'Pełnowymiarowy podnośnik elektrohydrauliczny do prac pod autem, wydechu i sprzęgła.',
    benefitSummary: 'Wymagany do wydechu, intercoolera, skrzyni i sprzęgła.',
    minBaysRequired: 2,
    tierPrices: { 1: 14500, 2: 24000, 3: 39000 },
    tierLabels: { 1: '3.5 t Standard', 2: '4.2 t Pro Electro', 3: '5 t Master Heavy' },
  },
  {
    id: 'inspection_pit',
    name: 'Kanał samochodowy',
    shortName: 'Kanał',
    description: 'Oświetlony murowany kanał rewizyjny z odwodnieniem i schodkami.',
    benefitSummary: 'Alternatywa dla przeglądów podwozia i wydechu.',
    minBaysRequired: 2,
    tierPrices: { 1: 9800, 2: 18500, 3: 29000 },
    tierLabels: { 1: 'Klasyczny', 2: 'Z oświetleniem LED', 3: 'Z wózkiem kanałowym' },
  },
  {
    id: 'air_compressor',
    name: 'Kompresor powietrza',
    shortName: 'Kompresor',
    description: 'Wydajny kompresor tłokowy lub śrubowy zasilający klucze pneumatyczne i pistolet.',
    benefitSummary: 'Niezbędny dla narzędzi pneumatycznych i pompowania kół.',
    minBaysRequired: 1,
    tierPrices: { 1: 1900, 2: 4900, 3: 11200 },
    tierLabels: { 1: '50 L / 8 bar', 2: '150 L / 10 bar Pro', 3: 'Śrubowy 300 L Master' },
  },
  {
    id: 'pneumatic_tools',
    name: 'Klucze pneumatyczne i zestawy narzędzi',
    shortName: 'Narzędzia pneum.',
    description: 'Komplet kluczy udarowych, nasadek, grzechotek i kluczy dynamometrycznych.',
    benefitSummary: 'Skraca czas montażu modyfikacji mechanicznych.',
    minBaysRequired: 1,
    tierPrices: { 1: 2400, 2: 6500, 3: 13800 },
    tierLabels: { 1: 'Zestaw Start', 2: 'Zestaw Pro Hazet', 3: 'Master Motorsport' },
  },
  {
    id: 'tire_changer',
    name: 'Montażownica do opon',
    shortName: 'Montażownica',
    description: 'Maszyna do profesjonalnego montażu i demontażu opon nisko- i wysokoprofilowych.',
    benefitSummary: 'Umożliwia samodzielną wymianę opon i felg.',
    minBaysRequired: 2,
    tierPrices: { 1: 7900, 2: 16500, 3: 28900 },
    tierLabels: { 1: 'Półautomat do 20"', 2: 'Automat Run-Flat 22"', 3: 'Bezłyżkowa Master 24"' },
  },
  {
    id: 'wheel_balancer',
    name: 'Wyważarka kół',
    shortName: 'Wyważarka',
    description: 'Cyfrowa wyważarka eliminująca drgania przy wysokich prędkościach.',
    benefitSummary: 'Pełna obsługa kół sportowych i opon semi-slick.',
    minBaysRequired: 2,
    tierPrices: { 1: 6800, 2: 14200, 3: 25500 },
    tierLabels: { 1: 'Standard LED', 2: 'Laser Pro', 3: '3D Diagnostic Master' },
  },
  {
    id: 'obd_scanner',
    name: 'Diagnostyka komputerowa OBD',
    shortName: 'Skaner OBD',
    description: 'Interfejs OBD2 z dostępem do kodowania sterowników, logów i map ECU.',
    benefitSummary: 'Wymagany do chip tuningu Stage 1 i odczytu błędów.',
    minBaysRequired: 1,
    tierPrices: { 1: 1600, 2: 4800, 3: 11500 },
    tierLabels: { 1: 'OBD Basic', 2: 'Pro VCDS/ISTA/Xentry', 3: 'Flasher ECU Master' },
  },
  {
    id: 'battery_charger',
    name: 'Ładowarka akumulatorów',
    shortName: 'Ładowarka aku',
    description: 'Inteligentny prostownik / zasilacz buforowy podtrzymujący napięcie przy strojeniu.',
    benefitSummary: 'Chroni sterownik podczas programowania map silnika.',
    minBaysRequired: 1,
    tierPrices: { 1: 650, 2: 1850, 3: 4200 },
    tierLabels: { 1: '10 A Smart', 2: '50 A Flash Support', 3: '120 A Showroom Pro' },
  },
  {
    id: 'workbench',
    name: 'Stół warsztatowy',
    shortName: 'Stół',
    description: 'Ciężki stół stalowy z imadłem i tablicą narzędziową.',
    benefitSummary: 'Wymagany do składania elementów silnika i dolotu.',
    minBaysRequired: 1,
    tierPrices: { 1: 1500, 2: 3900, 3: 8400 },
    tierLabels: { 1: 'Stalowy 1.5 m', 2: 'Modułowy 2.4 m Pro', 3: 'Systemowy Inox Master' },
  },
  {
    id: 'tool_cabinets',
    name: 'Szafki na narzędzia',
    shortName: 'Szafki',
    description: 'Wózki i szafy narzędziowe z piankowymi wkładkami.',
    benefitSummary: 'Ułatwiają organizację i przyspieszają naprawy.',
    minBaysRequired: 1,
    tierPrices: { 1: 1800, 2: 4600, 3: 9900 },
    tierLabels: { 1: 'Wózek 6 szuflad', 2: 'Zestaw 2 szaf Pro', 3: 'Ściana Master Racing' },
  },
  {
    id: 'workshop_lighting',
    name: 'Oświetlenie warsztatowe LED',
    shortName: 'Oświetlenie',
    description: 'Panele LED o wysokiej barwie światła CRI 95+ oraz lampy hex sufitowe.',
    benefitSummary: 'Idealne do detailingu, oklejania i prac wizualnych.',
    minBaysRequired: 1,
    tierPrices: { 1: 950, 2: 3200, 3: 7800 },
    tierLabels: { 1: 'Belki LED', 2: 'System Hex Grid', 3: 'Studio Detailing Master' },
  },
  {
    id: 'pressure_washer',
    name: 'Myjka ciśnieniowa',
    shortName: 'Myjka',
    description: 'Profesjonalna myjka z pianownicą do mycia nadwozia i wnęk nadkoli.',
    benefitSummary: 'Poprawia wygląd i ułatwia utrzymanie aut w garażu.',
    minBaysRequired: 1,
    tierPrices: { 1: 1100, 2: 3600, 3: 8200 },
    tierLabels: { 1: '130 bar Domowa', 2: '180 bar Pro Kranzle', 3: 'Ciepłowodna Master' },
  },
  {
    id: 'pro_diagnostics',
    name: 'Profesjonalny sprzęt diagnostyczny',
    shortName: 'Diagnostyka PRO',
    description: 'Hamownia mobilna, sonda AFR, oscyloskop i stanowisko do strojenia Stage 2/3.',
    benefitSummary: 'Wymagany do Stage 2, Stage 3, map ECU i turbo.',
    minBaysRequired: 3,
    tierPrices: { 1: 28000, 2: 52000, 3: 88000 },
    tierLabels: { 1: 'Pakiet Tuner', 2: 'Lab Diagnostic Pro', 3: 'Motorsport Dyno Master' },
  },
];

export const TUNING_PARTS_CATALOG: TuningPartSpec[] = [
  // ---- ENGINE & PERFORMANCE ----
  {
    id: 'sport_air_filter',
    category: 'engine',
    name: 'Sportowy filtr powietrza',
    manufacturer: 'K&N',
    qualityClass: 'Standard',
    pricePln: 550,
    workshopLaborPln: 200,
    deliveryDays: 0,
    installMinutes: 30,
    requiredEquipment: ['workbench'],
    combustionOnly: true,
    description: 'Wielorazowy bawełniany filtr zwiększający przepływ powietrza i lekko poprawiający reakcję na gaz.',
    hpPct: 0.02,
    torquePct: 0.02,
    fuelMultDelta: 0.01,
  },
  {
    id: 'intake_cold_air',
    category: 'engine',
    name: 'Dolot sportowy Cold Air Intake',
    manufacturer: 'Eventuri',
    qualityClass: 'Pro',
    pricePln: 4800,
    workshopLaborPln: 900,
    deliveryDays: 1,
    installMinutes: 110,
    requiredEquipment: ['workbench', 'pneumatic_tools'],
    combustionOnly: true,
    description: 'Karbonowy układ dolotowy obniżający temperaturę powietrza zasysanego.',
    hpPct: 0.05,
    torquePct: 0.04,
    fuelMultDelta: 0.02,
  },
  {
    id: 'chip_stage_1',
    category: 'engine',
    name: 'Chip Tuning Stage 1',
    manufacturer: 'StageX',
    qualityClass: 'Sport',
    pricePln: 2800,
    workshopLaborPln: 600,
    deliveryDays: 0,
    installMinutes: 90,
    requiredEquipment: ['obd_scanner', 'battery_charger'],
    combustionOnly: true,
    description: 'Bezpieczna optymalizacja mapy paliwa i doładowania przez złącze OBD (+14% KM, +16% Nm).',
    hpPct: 0.14,
    torquePct: 0.16,
    fuelMultDelta: 0.05,
    reliabilityRiskDelta: 3,
    topSpeedBonusKmh: 12,
  },
  {
    id: 'chip_stage_2',
    category: 'engine',
    name: 'Chip Tuning Stage 2',
    manufacturer: 'APR / Unitronic',
    qualityClass: 'Pro',
    pricePln: 6900,
    workshopLaborPln: 1400,
    deliveryDays: 1,
    installMinutes: 180,
    requiredEquipment: ['obd_scanner', 'battery_charger', 'pro_diagnostics'],
    combustionOnly: true,
    requiresParts: ['chip_stage_1'],
    description: 'Agresywna mapa ECU pod dolot i wydech (+26% KM, +28% Nm). Wymaga wcześniejszego Stage 1.',
    hpPct: 0.12, // additive on top of Stage 1
    torquePct: 0.12,
    fuelMultDelta: 0.1,
    reliabilityRiskDelta: 9,
    topSpeedBonusKmh: 20,
    vmaxUnlock: true,
  },
  {
    id: 'chip_stage_3',
    category: 'engine',
    name: 'Chip Tuning Stage 3 (Hybrid/Big Turbo)',
    manufacturer: 'ABT / Brabus Spec',
    qualityClass: 'Race',
    pricePln: 14500,
    workshopLaborPln: 2900,
    deliveryDays: 2,
    installMinutes: 300,
    requiredEquipment: ['obd_scanner', 'pro_diagnostics', 'two_post_lift'],
    combustionOnly: true,
    requiresParts: ['chip_stage_2'],
    description: 'Ekstremalne strojenie torowe pod duże turbo i intercooler. Wyższe spalanie i ryzyko usterki.',
    hpPct: 0.2,
    torquePct: 0.18,
    fuelMultDelta: 0.18,
    reliabilityRiskDelta: 16,
    topSpeedBonusKmh: 30,
    vmaxUnlock: true,
  },
  {
    id: 'ecu_custom_map',
    category: 'engine',
    name: 'Indywidualna mapa silnika (Pops & Bangs)',
    manufacturer: 'TC Performance',
    qualityClass: 'Pro',
    pricePln: 3600,
    workshopLaborPln: 800,
    deliveryDays: 1,
    installMinutes: 120,
    requiredEquipment: ['obd_scanner', 'battery_charger'],
    combustionOnly: true,
    description: 'Indywidualne strojenie z wyraźniejszą reakcją na gaz i strzałami z wydechu w trybie Sport.',
    hpPct: 0.05,
    torquePct: 0.06,
    fuelMultDelta: 0.06,
    reliabilityRiskDelta: 4,
  },
  {
    id: 'intercooler_fmic',
    category: 'engine',
    name: 'Sportowy Intercooler FMIC',
    manufacturer: 'Wagner Tuning',
    qualityClass: 'Pro',
    pricePln: 5200,
    workshopLaborPln: 1300,
    deliveryDays: 2,
    installMinutes: 180,
    requiredEquipment: ['two_post_lift', 'pneumatic_tools'],
    combustionOnly: true,
    requiresTurboOrForced: true,
    description: 'Powiększony rdzeń chłodnicy powietrza zapobiegający przegrzewaniu na wysokim doładowaniu.',
    hpPct: 0.04,
    torquePct: 0.05,
    reliabilityRiskDelta: -4,
  },
  {
    id: 'turbo_hybrid',
    category: 'engine',
    name: 'Hybrydowa turbosprężarka',
    manufacturer: 'Garrett GTX',
    qualityClass: 'Pro',
    pricePln: 12900,
    workshopLaborPln: 3200,
    deliveryDays: 2,
    installMinutes: 340,
    requiredEquipment: ['two_post_lift', 'pneumatic_tools', 'pro_diagnostics'],
    combustionOnly: true,
    requiresTurboOrForced: true,
    description: 'Większe koło kompresji i wzmocnione łożyska dla mocniejszych przyrostów w górnych obrotach.',
    hpPct: 0.22,
    torquePct: 0.18,
    fuelMultDelta: 0.14,
    reliabilityRiskDelta: 10,
    topSpeedBonusKmh: 22,
  },
  {
    id: 'turbo_big_single',
    category: 'engine',
    name: 'Zestaw Big Turbo Motorsport',
    manufacturer: 'Precision Turbo',
    qualityClass: 'Race',
    pricePln: 26500,
    workshopLaborPln: 6200,
    deliveryDays: 3,
    installMinutes: 480,
    requiredEquipment: ['two_post_lift', 'pneumatic_tools', 'pro_diagnostics'],
    combustionOnly: true,
    requiresTurboOrForced: true,
    description: 'Wyczynowa turbosprężarka o ogromnym potencjale mocy. Wymaga ostrożnej eksploatacji.',
    hpPct: 0.38,
    torquePct: 0.3,
    fuelMultDelta: 0.24,
    reliabilityRiskDelta: 18,
    topSpeedBonusKmh: 38,
    vmaxUnlock: true,
  },
  {
    id: 'supercharger_kit',
    category: 'engine',
    name: 'Zestaw kompresora mechanicznego',
    manufacturer: 'ESS / Whipple',
    qualityClass: 'Race',
    pricePln: 29900,
    workshopLaborPln: 6900,
    deliveryDays: 3,
    installMinutes: 520,
    requiredEquipment: ['two_post_lift', 'pneumatic_tools', 'workbench'],
    combustionOnly: true,
    description: 'Liniowe doładowanie mechaniczne od najniższych obrotów z charakterystycznym gwizdem.',
    hpPct: 0.34,
    torquePct: 0.32,
    fuelMultDelta: 0.22,
    reliabilityRiskDelta: 12,
    topSpeedBonusKmh: 28,
  },
  {
    id: 'exhaust_sport_catback',
    category: 'engine',
    name: 'Sportowy układ wydechowy Cat-Back',
    manufacturer: 'Milltek / Remus',
    qualityClass: 'Sport',
    pricePln: 6800,
    workshopLaborPln: 1200,
    deliveryDays: 1,
    installMinutes: 150,
    requiredEquipment: ['two_post_lift', 'pneumatic_tools'],
    combustionOnly: true,
    description: 'Głębokie sportowe brzmienie, mniejsze opory spalin i stal nierdzewna.',
    hpPct: 0.04,
    torquePct: 0.03,
    weightKgDelta: -9,
    visualPatch: { exhaustStyle: 'sport' },
  },
  {
    id: 'exhaust_titanium',
    category: 'engine',
    name: 'Tytanowy układ wydechowy Evolution',
    manufacturer: 'Akrapovič',
    qualityClass: 'Race',
    pricePln: 22500,
    workshopLaborPln: 2400,
    deliveryDays: 3,
    installMinutes: 200,
    requiredEquipment: ['two_post_lift', 'pneumatic_tools'],
    combustionOnly: true,
    description: 'Ultralight tytanowy wydech o kultowym brzmieniu wyścigowym.',
    hpPct: 0.07,
    torquePct: 0.05,
    weightKgDelta: -18,
    visualPatch: { exhaustStyle: 'titanium_quad' },
  },
  {
    id: 'clutch_heavy_duty',
    category: 'engine',
    name: 'Wzmocnione sprzęgło kevlarowe',
    manufacturer: 'Sachs Performance',
    qualityClass: 'Pro',
    pricePln: 5900,
    workshopLaborPln: 2100,
    deliveryDays: 2,
    installMinutes: 240,
    requiredEquipment: ['two_post_lift', 'pneumatic_tools'],
    combustionOnly: true,
    description: 'Przenosi znacznie wyższy moment obrotowy po tuningu Stage 2/3 bez uślizgów.',
    reliabilityRiskDelta: -8,
  },
  {
    id: 'gearbox_short_shift',
    category: 'engine',
    name: 'Modyfikacja skrzyni / Short Shifter',
    manufacturer: 'SSP / Quaife',
    qualityClass: 'Pro',
    pricePln: 7400,
    workshopLaborPln: 2200,
    deliveryDays: 2,
    installMinutes: 220,
    requiredEquipment: ['two_post_lift', 'workbench'],
    combustionOnly: true,
    description: 'Szybsza zmiana przełożeń i wzmocnione oprogramowanie skrzyni biegów.',
    hpAdd: 0,
    torquePct: 0.04,
    topSpeedBonusKmh: 8,
  },
  {
    id: 'vmax_delimiter',
    category: 'engine',
    name: 'Zdjęcie ogranicznika prędkości V-Max',
    manufacturer: 'Bosch ECU Lab',
    qualityClass: 'Sport',
    pricePln: 1800,
    workshopLaborPln: 450,
    deliveryDays: 0,
    installMinutes: 45,
    requiredEquipment: ['obd_scanner'],
    description: 'Usuwa fabryczną blokadę elektroniczną 250 km/h i pozwala wykorzystać pełne osiągi.',
    topSpeedBonusKmh: 35,
    vmaxUnlock: true,
  },

  // ---- WHEELS & SUSPENSION ----
  {
    id: 'rims_bbs_18',
    category: 'wheels_suspension',
    name: 'Felgi kute 18" BBS CH-R',
    manufacturer: 'BBS',
    qualityClass: 'Sport',
    pricePln: 7600,
    workshopLaborPln: 600,
    deliveryDays: 1,
    installMinutes: 60,
    requiredEquipment: ['hydraulic_jack', 'tire_changer', 'wheel_balancer'],
    description: 'Klasyczne lekkie felgi motorsportowe zmniejszające masę nieresorowaną.',
    weightKgDelta: -10,
    gripDelta: 0.04,
    wheelSizeInch: 18,
    wheelTypeLabel: 'BBS CH-R 18"',
  },
  {
    id: 'rims_oz_19',
    category: 'wheels_suspension',
    name: 'Felgi 19" OZ Racing Ultraleggera',
    manufacturer: 'OZ Racing',
    qualityClass: 'Pro',
    pricePln: 11200,
    workshopLaborPln: 750,
    deliveryDays: 1,
    installMinutes: 65,
    requiredEquipment: ['hydraulic_jack', 'tire_changer', 'wheel_balancer'],
    description: 'Wyczynowe koła z włoskiego aluminium poprawiające precyzję prowadzenia.',
    weightKgDelta: -14,
    gripDelta: 0.06,
    wheelSizeInch: 19,
    wheelTypeLabel: 'OZ Ultraleggera 19"',
  },
  {
    id: 'rims_vossen_20',
    category: 'wheels_suspension',
    name: 'Felgi kute 20" Vossen HF-5',
    manufacturer: 'Vossen',
    qualityClass: 'Pro',
    pricePln: 16800,
    workshopLaborPln: 900,
    deliveryDays: 2,
    installMinutes: 75,
    requiredEquipment: ['hydraulic_jack', 'tire_changer', 'wheel_balancer'],
    description: 'Agresywny concaved design idealny do mocnych sedanów, SUV i coupe.',
    weightKgDelta: -8,
    gripDelta: 0.07,
    wheelSizeInch: 20,
    wheelTypeLabel: 'Vossen HF-5 20"',
  },
  {
    id: 'tires_summer_sport',
    category: 'wheels_suspension',
    name: 'Opony letnie Pilot Sport 4S',
    manufacturer: 'Michelin',
    qualityClass: 'Pro',
    pricePln: 4400,
    workshopLaborPln: 400,
    deliveryDays: 0,
    installMinutes: 50,
    requiredEquipment: ['hydraulic_jack', 'tire_changer', 'wheel_balancer'],
    description: 'Świetna przyczepność na suchym i mokrym asfalcie, krótsza droga hamowania.',
    gripDelta: 0.14,
    tireType: 'summer_sport',
  },
  {
    id: 'tires_winter',
    category: 'wheels_suspension',
    name: 'Opony zimowe WinterContact TS',
    manufacturer: 'Continental',
    qualityClass: 'Sport',
    pricePln: 3600,
    workshopLaborPln: 400,
    deliveryDays: 0,
    installMinutes: 50,
    requiredEquipment: ['hydraulic_jack', 'tire_changer', 'wheel_balancer'],
    description: 'Bezpieczna jazda i pełna kontrola w niskich temperaturach i na śniegu.',
    gripDelta: 0.06,
    tireType: 'winter',
  },
  {
    id: 'tires_allseason',
    category: 'wheels_suspension',
    name: 'Opony całoroczne Cinturato AllSeason',
    manufacturer: 'Pirelli',
    qualityClass: 'Standard',
    pricePln: 2900,
    workshopLaborPln: 400,
    deliveryDays: 0,
    installMinutes: 50,
    requiredEquipment: ['hydraulic_jack', 'tire_changer', 'wheel_balancer'],
    description: 'Komfortowe uniwersalne ogumienie miejskie przez cały rok.',
    gripDelta: 0.02,
    tireType: 'allseason',
  },
  {
    id: 'tires_semi_slick',
    category: 'wheels_suspension',
    name: 'Opony torowe Semi-Slick R888R',
    manufacturer: 'Toyo Tires',
    qualityClass: 'Race',
    pricePln: 6200,
    workshopLaborPln: 500,
    deliveryDays: 1,
    installMinutes: 55,
    requiredEquipment: ['hydraulic_jack', 'tire_changer', 'wheel_balancer'],
    description: 'Maksymalna przyczepność na asfalcie i w szybkich zakrętach. Najlepsze pod Stage 2/3.',
    gripDelta: 0.24,
    fuelMultDelta: 0.03,
    tireType: 'semi_slick',
  },
  {
    id: 'susp_lowering_springs',
    category: 'wheels_suspension',
    name: 'Sprężyny obniżające (-35 mm)',
    manufacturer: 'Eibach Pro-Kit',
    qualityClass: 'Sport',
    pricePln: 1900,
    workshopLaborPln: 900,
    deliveryDays: 1,
    installMinutes: 140,
    requiredEquipment: ['hydraulic_jack', 'pneumatic_tools'],
    description: 'Niższy środek ciężkości, mniejsze przechyły nadwozia i bardziej sportowa sylwetka.',
    suspensionBonus: 0.1,
    rideHeightMm: -35,
    visualPatch: { isLowered: true },
  },
  {
    id: 'susp_lift_kit',
    category: 'wheels_suspension',
    name: 'Zestaw podnoszący zawieszenie (+40 mm)',
    manufacturer: 'Old Man Emu',
    qualityClass: 'Pro',
    pricePln: 4800,
    workshopLaborPln: 1500,
    deliveryDays: 2,
    installMinutes: 200,
    requiredEquipment: ['two_post_lift', 'pneumatic_tools'],
    noSupercar: true,
    description: 'Większy prześwit i odporność na krawężniki, szutry i zimowe koleiny.',
    suspensionBonus: 0.05,
    rideHeightMm: 40,
  },
  {
    id: 'susp_bilstein_dampers',
    category: 'wheels_suspension',
    name: 'Sportowe amortyzatory B8',
    manufacturer: 'Bilstein',
    qualityClass: 'Pro',
    pricePln: 5400,
    workshopLaborPln: 1400,
    deliveryDays: 1,
    installMinutes: 180,
    requiredEquipment: ['two_post_lift', 'pneumatic_tools'],
    description: 'Lepsze tłumienie nierówności i stabilność przy bardzo wysokich prędkościach.',
    suspensionBonus: 0.15,
    gripDelta: 0.05,
  },
  {
    id: 'susp_coilovers_kw',
    category: 'wheels_suspension',
    name: 'Zawieszenie gwintowane V3',
    manufacturer: 'KW Suspensions',
    qualityClass: 'Race',
    pricePln: 12800,
    workshopLaborPln: 2100,
    deliveryDays: 2,
    installMinutes: 240,
    requiredEquipment: ['two_post_lift', 'pneumatic_tools', 'workbench'],
    description: 'Pełna regulacja wysokości, odbicia i dobicia jak w autach wyścigowych.',
    suspensionBonus: 0.28,
    gripDelta: 0.1,
    rideHeightMm: -40,
    visualPatch: { isLowered: true },
  },

  // ---- VISUALS ----
  {
    id: 'vis_spoiler_gt',
    category: 'visual',
    name: 'Tylny spojler karbonowy GT',
    manufacturer: 'Maxton / Carbon',
    qualityClass: 'Sport',
    pricePln: 4200,
    workshopLaborPln: 700,
    deliveryDays: 1,
    installMinutes: 80,
    requiredEquipment: ['workbench', 'workshop_lighting'],
    description: 'Poprawia docisk tylnej osi i nadaje agresywny wygląd torowy.',
    gripDelta: 0.04,
    visualPatch: { spoilerStyle: 'gt_wing' },
  },
  {
    id: 'vis_front_lip',
    category: 'visual',
    name: 'Dokładka przedniego zderzaka (Splitter)',
    manufacturer: 'Maxton Design',
    qualityClass: 'Standard',
    pricePln: 1450,
    workshopLaborPln: 350,
    deliveryDays: 0,
    installMinutes: 45,
    requiredEquipment: ['hydraulic_jack', 'workshop_lighting'],
    description: 'Optycznie obniża przód i wyostrza linię zderzaka.',
    visualPatch: { aeroBodyKit: true },
  },
  {
    id: 'vis_bumpers_sport',
    category: 'visual',
    name: 'Pakiet sportowych zderzaków Aero',
    manufacturer: 'Rieger Tuning',
    qualityClass: 'Pro',
    pricePln: 8900,
    workshopLaborPln: 1800,
    deliveryDays: 2,
    installMinutes: 210,
    requiredEquipment: ['two_post_lift', 'workshop_lighting'],
    description: 'Komplet szerszych wlotów powietrza i dyfuzora tylnego.',
    visualPatch: { aeroBodyKit: true },
  },
  {
    id: 'vis_side_skirts',
    category: 'visual',
    name: 'Sportowe progi boczne',
    manufacturer: 'Maxton Design',
    qualityClass: 'Standard',
    pricePln: 1950,
    workshopLaborPln: 450,
    deliveryDays: 1,
    installMinutes: 60,
    requiredEquipment: ['hydraulic_jack'],
    description: 'Spójna szeroka linia nadwozia wzdłuż drzwi.',
    visualPatch: { aeroBodyKit: true },
  },
  {
    id: 'vis_window_tint',
    category: 'visual',
    name: 'Przyciemnianie szyb (folia 85%)',
    manufacturer: '3M Crystalline',
    qualityClass: 'Standard',
    pricePln: 1200,
    workshopLaborPln: 400,
    deliveryDays: 0,
    installMinutes: 75,
    requiredEquipment: ['workshop_lighting'],
    description: 'Prywatność, mniejsze nagrzewanie wnętrza i elegancki wygląd.',
    visualPatch: { windowTintPct: 65 },
  },
  {
    id: 'vis_wrap_matte',
    category: 'visual',
    name: 'Folia ochronna / okleina Matowa',
    manufacturer: '3M Wrap 2080',
    qualityClass: 'Pro',
    pricePln: 11500,
    workshopLaborPln: 3000,
    deliveryDays: 2,
    installMinutes: 360,
    requiredEquipment: ['workshop_lighting', 'pressure_washer'],
    description: 'Pełna zmiana charakteru lakieru na głęboki mat z ochroną przed rysami.',
    visualPatch: { customPaintFinish: 'matte' },
  },
  {
    id: 'vis_wrap_satin',
    category: 'visual',
    name: 'Okleina Perłowa / Satyna',
    manufacturer: 'Avery Dennison',
    qualityClass: 'Pro',
    pricePln: 13200,
    workshopLaborPln: 3200,
    deliveryDays: 2,
    installMinutes: 380,
    requiredEquipment: ['workshop_lighting', 'pressure_washer'],
    description: 'Satynowo-perłowy połysk premium podkreślający przetłoczenia karoserii.',
    visualPatch: { customPaintFinish: 'pearl' },
  },
  {
    id: 'vis_exhaust_tips_quad',
    category: 'visual',
    name: 'Poczwórne końcówki wydechu (Quad)',
    manufacturer: 'Akrapovič Carbon',
    qualityClass: 'Sport',
    pricePln: 2600,
    workshopLaborPln: 450,
    deliveryDays: 1,
    installMinutes: 45,
    requiredEquipment: ['hydraulic_jack', 'pneumatic_tools'],
    combustionOnly: true,
    description: 'Rasowy tył pojazdu z czterema karbonowymi końcówkami.',
    visualPatch: { exhaustStyle: 'titanium_quad' },
  },
  {
    id: 'vis_interior_alcantara',
    category: 'visual',
    name: 'Wnętrze Alcantara + sportowa kierownica',
    manufacturer: 'Recaro / Custom Trim',
    qualityClass: 'Pro',
    pricePln: 9800,
    workshopLaborPln: 1900,
    deliveryDays: 2,
    installMinutes: 240,
    requiredEquipment: ['workbench', 'workshop_lighting'],
    description: 'Wykończenie foteli, boczków i kierownicy skórą Alcantara.',
    visualPatch: { interiorMaterial: 'alcantara' },
  },
];

// ============================================================================
// 3. STATE HELPERS
// ============================================================================

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 99999)}`;
}

export function canUseParentsGarage(save: SaveGame): boolean {
  if (isPlayerHomeless(save)) return false;
  return true;
}

export function ensureGarageWorkshopState(save: SaveGame): GarageWorkshopState {
  const existing = save.garageWorkshop;
  const garages: OwnedGarageRecord[] = existing ? [...existing.garages] : [];

  const hasParents = garages.some((g) => g.id === 'parents_home_garage');
  if (!hasParents && canUseParentsGarage(save)) {
    garages.unshift({
      id: 'parents_home_garage',
      templateId: 'parents_home',
      name: 'Garaż rodziców (dom rodzinny)',
      location: 'Osiedle Rodzinne',
      kind: 'parents_home',
      ownership: 'parents',
      bays: 2,
      maxBays: 3,
      bayExpansionCostPln: 42000,
      purchasePricePln: 0,
      monthlyRentPln: 0,
      equipment: {
        hydraulic_jack: 1,
        workbench: 1,
      },
      acquiredDate: save.currentDate,
    });
  }

  const activeGarageId =
    existing?.activeGarageId && garages.some((g) => g.id === existing.activeGarageId)
      ? existing.activeGarageId
      : garages[0]?.id ?? null;

  return {
    garages,
    activeGarageId,
    ownedPartsInventory: Array.isArray(existing?.ownedPartsInventory) ? [...existing.ownedPartsInventory] : [],
    pendingPartOrders: Array.isArray(existing?.pendingPartOrders) ? [...existing.pendingPartOrders] : [],
  };
}

export function getCarsParkedInGarage(save: SaveGame, garageId: string): OwnedCar[] {
  return (save.ownedCars || []).filter(
    (c) => c.parkedInGarageId === garageId && !c.confiscatedByPolice && c.vehicleStatus !== 'skradziony'
  );
}

export function getTotalGarageBays(save: SaveGame): number {
  const st = ensureGarageWorkshopState(save);
  return st.garages.reduce((sum, g) => sum + g.bays, 0);
}

// ============================================================================
// 4. GARAGE BUY / RENT / SELL / EXPAND / PARK / DRIVE OUT
// ============================================================================

export function buyGarageProperty(
  save: SaveGame,
  templateId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const tpl = GARAGE_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return { nextState: save, ok: false, message: 'Nie znaleziono tej oferty garażu.' };
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (bal < tpl.buyPricePln) {
    return {
      nextState: save,
      ok: false,
      message: `Brak środków na koncie (${formatPLN(tpl.buyPricePln)} wymagane, masz ${formatPLN(bal)}). Możesz wynająć ten garaż.`,
    };
  }
  const st = ensureGarageWorkshopState(save);
  const newGarage: OwnedGarageRecord = {
    id: uid('gar'),
    templateId: tpl.id,
    name: tpl.name,
    location: tpl.location,
    kind: tpl.kind,
    ownership: 'owned',
    bays: tpl.baseBays,
    maxBays: tpl.maxBays,
    bayExpansionCostPln: tpl.bayExpansionCostPln,
    purchasePricePln: tpl.buyPricePln,
    monthlyRentPln: 0,
    equipment: { ...(tpl.starterEquipment || {}) },
    acquiredDate: save.currentDate,
  };
  const nextBal = Math.round((bal - tpl.buyPricePln) * 100) / 100;
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      garageWorkshop: {
        ...st,
        garages: [...st.garages, newGarage],
        activeGarageId: newGarage.id,
      },
    },
    ok: true,
    message: `Kupiono garaż: ${tpl.name} (${tpl.location}) za ${formatPLN(tpl.buyPricePln)}!`,
  };
}

export function rentGarageProperty(
  save: SaveGame,
  templateId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const tpl = GARAGE_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return { nextState: save, ok: false, message: 'Nie znaleziono tej oferty wynajmu.' };
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (bal < tpl.monthlyRentPln) {
    return {
      nextState: save,
      ok: false,
      message: `Brak środków na pierwszy miesiąc najmu (${formatPLN(tpl.monthlyRentPln)}).`,
    };
  }
  const st = ensureGarageWorkshopState(save);
  const newGarage: OwnedGarageRecord = {
    id: uid('gar_rent'),
    templateId: tpl.id,
    name: `${tpl.name} (Najem)`,
    location: tpl.location,
    kind: tpl.kind,
    ownership: 'rented',
    bays: tpl.baseBays,
    maxBays: tpl.maxBays,
    bayExpansionCostPln: tpl.bayExpansionCostPln,
    purchasePricePln: 0,
    monthlyRentPln: tpl.monthlyRentPln,
    nextRentDueDate: addDaysISO(save.currentDate, 30),
    equipment: { ...(tpl.starterEquipment || {}) },
    acquiredDate: save.currentDate,
  };
  const nextBal = Math.round((bal - tpl.monthlyRentPln) * 100) / 100;
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      garageWorkshop: {
        ...st,
        garages: [...st.garages, newGarage],
        activeGarageId: newGarage.id,
      },
    },
    ok: true,
    message: `Wynajęto ${tpl.name} za ${formatPLN(tpl.monthlyRentPln)} / mies.!`,
  };
}

export function sellOrReleaseGarage(
  save: SaveGame,
  garageId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureGarageWorkshopState(save);
  const g = st.garages.find((x) => x.id === garageId);
  if (!g) return { nextState: save, ok: false, message: 'Nie znaleziono garażu.' };
  if (g.ownership === 'parents') {
    return { nextState: save, ok: false, message: 'Nie możesz sprzedać garażu rodziców.' };
  }
  const eqValue = Object.entries(g.equipment).reduce((sum, [eqId, tier]) => {
    const spec = WORKSHOP_EQUIPMENT_CATALOG.find((e) => e.id === eqId);
    if (!spec || !tier) return sum;
    return sum + spec.tierPrices[tier] * 0.55;
  }, 0);
  const refund = g.ownership === 'owned' ? Math.round(g.purchasePricePln * 0.85 + eqValue) : 0;
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const nextBal = Math.round((bal + refund) * 100) / 100;

  // Move any parked cars out safely (no loss of cars!)
  const nextCars = (save.ownedCars || []).map((c) =>
    c.parkedInGarageId === garageId ? { ...c, parkedInGarageId: null } : c
  );
  const remainingGarages = st.garages.filter((x) => x.id !== garageId);
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      ownedCars: nextCars,
      garageWorkshop: {
        ...st,
        garages: remainingGarages,
        activeGarageId: remainingGarages[0]?.id ?? null,
      },
    },
    ok: true,
    message:
      g.ownership === 'owned'
        ? `Sprzedano garaż ${g.name}. Otrzymałeś ${formatPLN(refund)}. Pojazdy wyprowadzono bezpiecznie.`
        : `Zakończono najem garażu ${g.name}. Pojazdy zostały wyprowadzone.`,
  };
}

export function expandGarageBays(
  save: SaveGame,
  garageId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureGarageWorkshopState(save);
  const g = st.garages.find((x) => x.id === garageId);
  if (!g) return { nextState: save, ok: false, message: 'Nie znaleziono garażu.' };
  if (g.bays >= g.maxBays) {
    return { nextState: save, ok: false, message: `Ten garaż osiągnął maksymalną liczbę stanowisk (${g.maxBays}).` };
  }
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (bal < g.bayExpansionCostPln) {
    return {
      nextState: save,
      ok: false,
      message: `Brak środków na rozbudowę (${formatPLN(g.bayExpansionCostPln)}).`,
    };
  }
  const nextBal = Math.round((bal - g.bayExpansionCostPln) * 100) / 100;
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      garageWorkshop: {
        ...st,
        garages: st.garages.map((x) =>
          x.id === garageId ? { ...x, bays: x.bays + 1, purchasePricePln: x.ownership === 'owned' ? x.purchasePricePln + Math.round(x.bayExpansionCostPln * 0.7) : x.purchasePricePln } : x
        ),
      },
    },
    ok: true,
    message: `Rozbudowano ${g.name}! Nowa pojemność: ${g.bays + 1}/${g.maxBays} stanowisk.`,
  };
}

export function parkCarInGarage(
  save: SaveGame,
  carId: string,
  garageId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureGarageWorkshopState(save);
  const g = st.garages.find((x) => x.id === garageId);
  if (!g) return { nextState: save, ok: false, message: 'Wybierz istniejący garaż.' };
  const car = (save.ownedCars || []).find((c) => c.id === carId);
  if (!car) return { nextState: save, ok: false, message: 'Nie znaleziono pojazdu.' };
  if (car.confiscatedByPolice || car.vehicleStatus === 'skradziony') {
    return { nextState: save, ok: false, message: 'Tego pojazdu nie można zaparkować w garażu.' };
  }
  if (car.parkedInGarageId === garageId) {
    return { nextState: save, ok: false, message: 'Ten pojazd jest już zaparkowany w tym garażu.' };
  }
  const parkedCount = getCarsParkedInGarage(save, garageId).length;
  if (parkedCount >= g.bays) {
    return {
      nextState: save,
      ok: false,
      message: `Brak wolnych stanowisk w ${g.name} (${parkedCount}/${g.bays}). Rozbuduj garaż lub wyprowadź inne auto.`,
    };
  }
  const nextCars = (save.ownedCars || []).map((c) =>
    c.id === carId
      ? {
          ...c,
          parkedInGarageId: garageId,
          keyProfile: c.keyProfile ? { ...c.keyProfile, isLocked: true } : c.keyProfile,
        }
      : c
  );
  const nextActiveDrive =
    save.activeDrive?.carId === carId ? null : save.activeDrive;
  return {
    nextState: {
      ...save,
      ownedCars: nextCars,
      activeDrive: nextActiveDrive,
      garageWorkshop: { ...st, activeGarageId: garageId },
    },
    ok: true,
    message: `Zaparkowano ${car.config.brand} ${car.config.modelName} w: ${g.name}. Pojazd jest chroniony (0% ryzyka kradzieży)!`,
  };
}

export function driveOutCarFromGarage(
  save: SaveGame,
  carId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const car = (save.ownedCars || []).find((c) => c.id === carId);
  if (!car) return { nextState: save, ok: false, message: 'Nie znaleziono pojazdu.' };
  if (!car.parkedInGarageId) {
    return { nextState: save, ok: false, message: 'Pojazd jest już wyprowadzony z garażu.' };
  }
  const nextCars = (save.ownedCars || []).map((c) =>
    c.id === carId ? { ...c, parkedInGarageId: null } : c
  );
  return {
    nextState: {
      ...save,
      selectedCarId: carId,
      ownedCars: nextCars,
    },
    ok: true,
    message: `Wyprowadzono ${car.config.brand} ${car.config.modelName} z garażu — gotowy do jazdy na żywo!`,
  };
}

// ============================================================================
// 5. WORKSHOP EQUIPMENT UPGRADES
// ============================================================================

export function buyOrUpgradeWorkshopEquipment(
  save: SaveGame,
  garageId: string,
  eqId: EquipmentId,
  targetTier: EquipmentQualityTier
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureGarageWorkshopState(save);
  const g = st.garages.find((x) => x.id === garageId);
  if (!g) return { nextState: save, ok: false, message: 'Nie znaleziono garażu.' };
  const spec = WORKSHOP_EQUIPMENT_CATALOG.find((e) => e.id === eqId);
  if (!spec) return { nextState: save, ok: false, message: 'Nieznane wyposażenie.' };
  if (g.bays < spec.minBaysRequired) {
    return {
      nextState: save,
      ok: false,
      message: `Wymaga większego garażu (min. ${spec.minBaysRequired} stanowiska). Rozbuduj garaż lub kup większy.`,
    };
  }
  const curTier = g.equipment[eqId] ?? 0;
  if (curTier >= targetTier) {
    return { nextState: save, ok: false, message: 'Posiadasz już ten lub wyższy poziom tego wyposażenia.' };
  }
  const cost = spec.tierPrices[targetTier] - (curTier > 0 ? Math.round(spec.tierPrices[curTier as EquipmentQualityTier] * 0.45) : 0);
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (bal < cost) {
    return {
      nextState: save,
      ok: false,
      message: `Brak środków (${formatPLN(cost)} wymagane, masz ${formatPLN(bal)}).`,
    };
  }
  const nextBal = Math.round((bal - cost) * 100) / 100;
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      garageWorkshop: {
        ...st,
        garages: st.garages.map((x) =>
          x.id === garageId
            ? { ...x, equipment: { ...x.equipment, [eqId]: targetTier } }
            : x
        ),
      },
    },
    ok: true,
    message: `Zamontowano ${spec.name} (${spec.tierLabels[targetTier]}) w ${g.name} za ${formatPLN(cost)}!`,
  };
}

// ============================================================================
// 6. COMPATIBILITY, PARTS STORE, ORDERING & INSTALL
// ============================================================================

export function checkPartCompatibility(
  part: TuningPartSpec,
  car: OwnedCar
): { compatible: boolean; reason?: string } {
  const fuel = car.config.fuelType || 'Benzyna';
  const isEv = fuel === 'Elektryczny';
  const isSupercar = car.config.bodyType === 'supercar';
  const isTurboOrForced =
    car.config.aspiration === 'petrol_turbo' ||
    car.config.aspiration === 'diesel_turbo' ||
    (car.config.hp >= 220 && !isEv);
  const installed = car.garageTuning?.installedPartIds || [];

  if (installed.includes(part.id)) {
    return { compatible: false, reason: 'Ta część jest już zamontowana w tym pojeździe.' };
  }
  if (part.combustionOnly && isEv) {
    return { compatible: false, reason: 'Niezgodne z napędem elektrycznym (EV).' };
  }
  if (part.requiresTurboOrForced && !isTurboOrForced) {
    return { compatible: false, reason: 'Wymaga silnika turbodoładowanego / kompresora.' };
  }
  if (part.noSupercar && isSupercar) {
    return { compatible: false, reason: 'Niekompatybilne z supersamochodem.' };
  }
  if (part.requiresParts && part.requiresParts.length > 0) {
    const missing = part.requiresParts.find((req) => !installed.includes(req));
    if (missing) {
      const reqSpec = TUNING_PARTS_CATALOG.find((p) => p.id === missing);
      return {
        compatible: false,
        reason: `Wymaga wcześniejszego montażu: ${reqSpec?.name ?? missing}.`,
      };
    }
  }
  return { compatible: true };
}

export function getMissingEquipmentForPart(
  part: TuningPartSpec,
  garage: OwnedGarageRecord | null
): EquipmentId[] {
  if (!garage) return [...part.requiredEquipment];
  return part.requiredEquipment.filter((eqId) => {
    if (garage.equipment[eqId]) return false;
    // Allow inspection pit as substitute for two-post lift on exhaust/underbody work
    if (eqId === 'two_post_lift' && garage.equipment.inspection_pit) return false;
    return true;
  });
}

export function orderTuningPart(
  save: SaveGame,
  partId: TuningPartId,
  express: boolean = false
): { nextState: SaveGame; ok: boolean; message: string } {
  const part = TUNING_PARTS_CATALOG.find((p) => p.id === partId);
  if (!part) return { nextState: save, ok: false, message: 'Nieznana część.' };
  const expressFee = express && part.deliveryDays > 0 ? 450 : 0;
  const totalCost = part.pricePln + expressFee;
  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (bal < totalCost) {
    return {
      nextState: save,
      ok: false,
      message: `Brak środków (${formatPLN(totalCost)} wymagane, masz ${formatPLN(bal)}).`,
    };
  }
  const st = ensureGarageWorkshopState(save);
  const nextBal = Math.round((bal - totalCost) * 100) / 100;

  if (part.deliveryDays === 0 || express) {
    return {
      nextState: {
        ...save,
        bankBalance: nextBal,
        balance: nextBal,
        garageWorkshop: {
          ...st,
          ownedPartsInventory: [...st.ownedPartsInventory, partId],
        },
      },
      ok: true,
      message: `Zakupiono: ${part.name} (${part.manufacturer}) za ${formatPLN(totalCost)}! Część gotowa do montażu.`,
    };
  }

  const order: PendingPartOrder = {
    id: uid('part_ord'),
    partId,
    orderedDate: save.currentDate,
    deliverOnDate: addDaysISO(save.currentDate, part.deliveryDays),
    paidPln: totalCost,
    express: false,
  };
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      garageWorkshop: {
        ...st,
        pendingPartOrders: [order, ...st.pendingPartOrders],
      },
    },
    ok: true,
    message: `Zamówiono: ${part.name} (${part.manufacturer}). Dostawa za ${part.deliveryDays} dni (${order.deliverOnDate}).`,
  };
}

export function installTuningPartOnCar(
  save: SaveGame,
  garageId: string | null,
  carId: string,
  partId: TuningPartId,
  mode: 'diy' | 'workshop'
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureGarageWorkshopState(save);
  const car = (save.ownedCars || []).find((c) => c.id === carId);
  if (!car) return { nextState: save, ok: false, message: 'Nie znaleziono pojazdu.' };
  const part = TUNING_PARTS_CATALOG.find((p) => p.id === partId);
  if (!part) return { nextState: save, ok: false, message: 'Nieznana część.' };

  const invIdx = st.ownedPartsInventory.indexOf(partId);
  if (invIdx === -1) {
    return { nextState: save, ok: false, message: 'Najpierw kup tę część w Sklepie z Częściami.' };
  }

  const compat = checkPartCompatibility(part, car);
  if (!compat.compatible) {
    return { nextState: save, ok: false, message: compat.reason || 'Część nie pasuje do tego pojazdu.' };
  }

  const garage = garageId ? st.garages.find((g) => g.id === garageId) ?? null : null;
  let laborCost = 0;

  if (mode === 'diy') {
    const missing = getMissingEquipmentForPart(part, garage);
    if (missing.length > 0) {
      const names = missing
        .map((id) => WORKSHOP_EQUIPMENT_CATALOG.find((e) => e.id === id)?.shortName ?? id)
        .join(', ');
      return {
        nextState: save,
        ok: false,
        message: `Brak wymaganego wyposażenia do samodzielnego montażu: ${names}. Dokup sprzęt lub wybierz warsztat profesjonalny.`,
      };
    }
  } else {
    laborCost = part.workshopLaborPln;
    const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
    if (bal < laborCost) {
      return {
        nextState: save,
        ok: false,
        message: `Brak środków na usługę warsztatu (${formatPLN(laborCost)}).`,
      };
    }
  }

  // Apply REAL physics & visual modifications to OwnedCar
  const prevTun: VehicleGarageTuningSummary = car.garageTuning ?? {
    installedPartIds: [],
    totalHpBonus: 0,
    totalTorqueBonusNm: 0,
    gripBonus: 0,
    suspensionHandlingBonus: 0,
    fuelConsumptionMult: 1,
    reliabilityRiskPct: 0,
    rideHeightMm: 0,
    vmaxUnlocked: false,
    visualLabels: [],
  };

  const baseHp = car.config.hp || 120;
  const hpGain = Math.round((part.hpAdd || 0) + baseHp * (part.hpPct || 0));
  const baseTq = car.config.torqueNm || Math.round(baseHp * 1.45);
  const tqGain = Math.round(baseTq * (part.torquePct || 0));

  const nextTuning: VehicleGarageTuningSummary = {
    installedPartIds: [...prevTun.installedPartIds, part.id],
    totalHpBonus: prevTun.totalHpBonus + hpGain,
    totalTorqueBonusNm: prevTun.totalTorqueBonusNm + tqGain,
    gripBonus: Number(clamp(prevTun.gripBonus + (part.gripDelta || 0), -0.1, 0.55).toFixed(2)),
    suspensionHandlingBonus: Number(
      clamp(prevTun.suspensionHandlingBonus + (part.suspensionBonus || 0), 0, 0.55).toFixed(2)
    ),
    fuelConsumptionMult: Number(
      clamp(prevTun.fuelConsumptionMult + (part.fuelMultDelta || 0), 0.9, 1.85).toFixed(2)
    ),
    reliabilityRiskPct: clamp(prevTun.reliabilityRiskPct + (part.reliabilityRiskDelta || 0), 0, 60),
    rideHeightMm: clamp(prevTun.rideHeightMm + (part.rideHeightMm || 0), -60, 60),
    vmaxUnlocked: Boolean(prevTun.vmaxUnlocked || part.vmaxUnlock),
    tireType: part.tireType ?? prevTun.tireType,
    tireBrand: part.tireType ? part.manufacturer : prevTun.tireBrand,
    visualLabels: part.category === 'visual' ? [...prevTun.visualLabels, part.name] : prevTun.visualLabels,
    lastModifiedDate: save.currentDate,
  };

  const nextCars = (save.ownedCars || []).map((c) => {
    if (c.id !== carId) return c;
    const vp = part.visualPatch;
    return {
      ...c,
      currentValue: Math.round((c.currentValue || 0) + part.pricePln * 0.65),
      tireHealthPct: part.tireType ? 100 : c.tireHealthPct,
      garageTuning: nextTuning,
      config: {
        ...c.config,
        hp: c.config.hp + hpGain,
        torqueNm: (c.config.torqueNm ?? baseTq) + tqGain,
        topSpeedKmh: (c.config.topSpeedKmh ?? 210) + (part.topSpeedBonusKmh || 0),
        wheelSizeInch: part.wheelSizeInch ?? c.config.wheelSizeInch,
        wheelType: part.wheelTypeLabel ?? c.config.wheelType,
        installedModIds: Array.from(new Set([...(c.config.installedModIds || []), part.id])),
        spoilerStyle: vp?.spoilerStyle ?? c.config.spoilerStyle,
        aeroBodyKit: vp?.aeroBodyKit ?? c.config.aeroBodyKit,
        windowTintPct: vp?.windowTintPct ?? c.config.windowTintPct,
        exhaustStyle: vp?.exhaustStyle ?? c.config.exhaustStyle,
        customPaintFinish: vp?.customPaintFinish ?? c.config.customPaintFinish,
        interiorMaterial: vp?.interiorMaterial ?? c.config.interiorMaterial,
        isLowered: vp?.isLowered ?? c.config.isLowered,
      },
    };
  });

  const nextInv = [...st.ownedPartsInventory];
  nextInv.splice(invIdx, 1);

  const curBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const nextBal = Math.round((curBal - laborCost) * 100) / 100;

  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      ownedCars: nextCars,
      garageWorkshop: {
        ...st,
        ownedPartsInventory: nextInv,
      },
    },
    ok: true,
    message: `${mode === 'diy' ? 'Samodzielnie zamontowano' : 'Warsztat zamontował'}: ${part.name}${hpGain > 0 ? ` (+${hpGain} KM)` : ''}${tqGain > 0 ? ` (+${tqGain} Nm)` : ''}${laborCost > 0 ? ` · koszt montażu ${formatPLN(laborCost)}` : ' · 0 zł robocizny'}!`,
  };
}

// ============================================================================
// 7. DAILY TICK (Deliveries + Monthly Garage Rent)
// ============================================================================

export function tickGaragesAndPartsDaily(state: SaveGame): {
  nextState: SaveGame;
  highlights: string[];
} {
  const highlights: string[] = [];
  if (!state.garageWorkshop) {
    return { nextState: state, highlights };
  }
  const st = state.garageWorkshop;
  let changed = false;

  // 1. Deliver ordered tuning parts
  const remainingOrders: PendingPartOrder[] = [];
  const arrivedParts: TuningPartId[] = [];
  for (const ord of st.pendingPartOrders || []) {
    if (ord.deliverOnDate <= state.currentDate) {
      arrivedParts.push(ord.partId);
      const spec = TUNING_PARTS_CATALOG.find((p) => p.id === ord.partId);
      highlights.push(`📦 Dostarczono część: ${spec?.name ?? ord.partId} — gotowa do montażu w garażu!`);
      changed = true;
    } else {
      remainingOrders.push(ord);
    }
  }

  // 2. Monthly rent for rented garages
  let nextBal = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
  const nextGarages = (st.garages || []).map((g) => {
    if (g.ownership !== 'rented' || !g.nextRentDueDate || g.nextRentDueDate > state.currentDate) {
      return g;
    }
    changed = true;
    nextBal = Math.round((nextBal - g.monthlyRentPln) * 100) / 100;
    highlights.push(`🏠 Opłacono czynsz za garaż ${g.name}: -${formatPLN(g.monthlyRentPln)}.`);
    return { ...g, nextRentDueDate: addDaysISO(state.currentDate, 30) };
  });

  if (!changed) return { nextState: state, highlights };

  return {
    nextState: {
      ...state,
      bankBalance: nextBal,
      balance: nextBal,
      garageWorkshop: {
        ...st,
        garages: nextGarages,
        ownedPartsInventory: [...(st.ownedPartsInventory || []), ...arrivedParts],
        pendingPartOrders: remainingOrders,
      },
    },
    highlights,
  };
}
