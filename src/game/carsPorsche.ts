import type { BrandCatalogConfig, CarModelSpec } from './cars';

// ============================================================================
// 6. PORSCHE — EXACT CONFIGURATOR PRICING CATALOG
// ============================================================================
export const PORSCHE_CATALOG: BrandCatalogConfig = {
  brand: 'Porsche',
  paints: [
    { id: 'por_white', name: 'Biały standardowy', hex: '#f4f6f8', metalness: 0.2, roughness: 0.22, price: 0 },
    { id: 'por_black_met', name: 'Czarny metalizowany', hex: '#12151a', metalness: 0.82, roughness: 0.18, price: 6000 },
    { id: 'por_silver_met', name: 'Srebrny metalizowany', hex: '#c5ccd4', metalness: 0.86, roughness: 0.18, price: 6000 },
    { id: 'por_grey_met', name: 'Szary metalizowany', hex: '#5c6470', metalness: 0.78, roughness: 0.2, price: 6000 },
    { id: 'por_blue_met', name: 'Niebieski metalizowany', hex: '#1a428a', metalness: 0.82, roughness: 0.18, price: 6000 },
    { id: 'por_red_met', name: 'Czerwony metalizowany', hex: '#b91c1c', metalness: 0.78, roughness: 0.2, price: 6000 },
    { id: 'por_green_spec', name: 'Zielony specjalny', hex: '#1b4d3e', metalness: 0.8, roughness: 0.18, price: 8000 },
    { id: 'por_exclusive', name: 'Lakier Porsche Exclusive', hex: '#4a1d34', metalness: 0.84, roughness: 0.18, price: 18000, allowCustomHue: true },
    { id: 'por_pts', name: 'Lakier PTS (Paint to Sample)', hex: '#2563eb', metalness: 0.84, roughness: 0.18, price: 56500, allowCustomHue: true },
    { id: 'por_pts_plus', name: 'Lakier PTS Plus', hex: '#0d9488', metalness: 0.88, roughness: 0.16, price: 123700, allowCustomHue: true },
    { id: 'por_matte', name: 'Lakier matowy', hex: '#374151', metalness: 0.45, roughness: 0.62, price: 25000, isMatte: true, allowCustomHue: true },
  ],
  wheelSizes: [
    { sizeInch: 19, label: '19-calowe', price: 0 },
    { sizeInch: 20, label: '20-calowe', price: 3000 },
    { sizeInch: 21, label: '21-calowe', price: 5000 },
    { sizeInch: 22, label: '22-calowe', price: 7500 },
  ],
  wheelPatterns: [
    { id: 'por_carrera_aero', name: 'Porsche Classic / Aero', spokeStyle: 'classic', price: 0 },
    { id: 'por_rs_spyder', name: 'RS Spyder / Turbo Design', spokeStyle: 'mesh', price: 0 },
    { id: 'por_gt_centerlock', name: 'Kute Center-Lock GT / Motorsport', spokeStyle: 'motorsport', price: 0 },
  ],
  wheelFinishes: [
    { id: 'por_wf_silver', name: 'Srebrne standardowe', hex: '#cbd5e1', price: 0 },
    { id: 'por_wf_black', name: 'Felgi czarne', hex: '#18181b', price: 1500 },
    { id: 'por_wf_black_gloss', name: 'Felgi czarne z połyskiem', hex: '#27272a', price: 2000 },
    { id: 'por_wf_sport', name: 'Felgi sportowe Porsche', hex: '#334155', price: 4000, isSportAccent: true },
    { id: 'por_wf_exclusive', name: 'Felgi Exclusive Design', hex: '#475569', price: 5000, isSportAccent: true },
  ],
  upholsteries: [
    { id: 'por_cloth', name: 'Wnętrze materiałowe', hex: '#1f2329', accentHex: '#475569', material: 'cloth', price: 0 },
    { id: 'por_eco', name: 'Skóra ekologiczna', hex: '#1c1f26', accentHex: '#64748b', material: 'eco_leather', price: 3500 },
    { id: 'por_leather_black', name: 'Skóra naturalna czarna', hex: '#111318', accentHex: '#3f3f46', material: 'leather', price: 7000 },
    { id: 'por_leather_beige', name: 'Skóra naturalna beżowa', hex: '#e2d5bc', accentHex: '#a89574', material: 'leather', price: 8000 },
    { id: 'por_leather_bicolor', name: 'Skóra dwukolorowa', hex: '#7f1d1d', accentHex: '#18181b', material: 'leather', price: 10000 },
    { id: 'por_alcantara', name: 'Wnętrze z Alcantary', hex: '#22252f', accentHex: '#dc2626', material: 'alcantara', price: 9000 },
    { id: 'por_exclusive_manuf', name: 'Skóra Exclusive Manufaktur', hex: '#4a2315', accentHex: '#d4af37', material: 'exclusive', price: 25000, allowCustomColor: true },
  ],
  extras: [
    // Brakes & Wheels performance extra
    { id: 'por_pccb', name: 'Ceramiczne hamulce PCCB', price: 35000, category: 'exterior' },

    // Interior & Comfort extras
    { id: 'por_int_carbon', name: 'Wnętrze z elementami karbonowymi', price: 12000, category: 'inlay' },
    { id: 'por_seats_sport', name: 'Sportowe fotele', price: 5000, category: 'comfort', exclusiveGroup: 'por_seat_type' },
    { id: 'por_seats_18way', name: 'Fotele adaptacyjne 18-kierunkowe', price: 8000, category: 'comfort', exclusiveGroup: 'por_seat_type' },
    { id: 'por_seats_vent', name: 'Fotele wentylowane', price: 3500, category: 'comfort' },
    { id: 'por_seats_massage', name: 'Fotele z masażem', price: 4500, category: 'comfort' },
    { id: 'por_seats_heat_f', name: 'Podgrzewane fotele przednie', price: 1500, category: 'comfort' },
    { id: 'por_seats_heat_r', name: 'Podgrzewane fotele tylne', price: 2000, category: 'comfort' },
    { id: 'por_wheel_gt', name: 'Sportowa kierownica GT', price: 2500, category: 'interior', exclusiveGroup: 'por_wheel' },
    { id: 'por_wheel_leather', name: 'Kierownica obszyta skórą', price: 1500, category: 'interior', exclusiveGroup: 'por_wheel' },
    { id: 'por_belts_color', name: 'Pasy bezpieczeństwa w kolorze', price: 1500, category: 'interior' },

    // Styling & Performance packages
    { id: 'por_pkg_sportdesign', name: 'Pakiet SportDesign', price: 21500, category: 'exterior', exclusiveGroup: 'por_sd_pkg' },
    { id: 'por_pkg_sportdesign_carbon', name: 'Pakiet SportDesign Carbon', price: 17300, category: 'exterior', exclusiveGroup: 'por_sd_pkg' },
    { id: 'por_pkg_chrono', name: 'Pakiet Sport Chrono', price: 9000, category: 'exterior' },
    { id: 'por_pkg_sport', name: 'Pakiet Sport', price: 7000, category: 'exterior' },
    { id: 'por_pkg_black', name: 'Pakiet Black Edition', price: 12000, category: 'exterior' },
    { id: 'por_pkg_carbon_ext', name: 'Pakiet Carbon Exterior', price: 15000, category: 'exterior' },
    { id: 'por_pkg_excl_manuf', name: 'Pakiet Exclusive Manufaktur', price: 20000, category: 'exterior' },
    { id: 'por_tinted', name: 'Przyciemniane szyby', price: 2000, category: 'exterior' },
    { id: 'por_sport_exhaust', name: 'Sportowy układ wydechowy', price: 8000, category: 'exterior' },
    { id: 'por_active_spoiler', name: 'Aktywny tylny spoiler', price: 4000, category: 'exterior' },

    // Technology & Comfort
    { id: 'por_led_matrix', name: 'Reflektory LED Matrix', price: 5000, category: 'tech', exclusiveGroup: 'por_lights' },
    { id: 'por_hd_matrix', name: 'Reflektory HD Matrix LED', price: 8000, category: 'tech', exclusiveGroup: 'por_lights' },
    { id: 'por_cam_360', name: 'System kamer 360°', price: 4000, category: 'tech' },
    { id: 'por_acc', name: 'Adaptacyjny tempomat', price: 3500, category: 'tech', exclusiveGroup: 'por_assist' },
    { id: 'por_innodrive', name: 'Asystent jazdy Porsche', price: 4000, category: 'tech', exclusiveGroup: 'por_assist' },
    { id: 'por_hud', name: 'Wyświetlacz Head-Up', price: 4500, category: 'tech' },
    { id: 'por_bose', name: 'Nagłośnienie BOSE', price: 5000, category: 'tech', exclusiveGroup: 'por_audio' },
    { id: 'por_burmester', name: 'Nagłośnienie Burmester', price: 12000, category: 'tech', exclusiveGroup: 'por_audio' },
    { id: 'por_ambient', name: 'Oświetlenie ambientowe', price: 1500, category: 'interior' },
    { id: 'por_pano_roof', name: 'Dach panoramiczny', price: 6000, category: 'exterior' },
    { id: 'por_elec_tailgate', name: 'Elektrycznie sterowana klapa bagażnika', price: 2000, category: 'comfort' },
    { id: 'por_keyless', name: 'Bezkluczykowy dostęp', price: 2000, category: 'tech' },
    { id: 'por_park_assist', name: 'Park Assist', price: 2500, category: 'tech' },
    { id: 'por_night_vision', name: 'System Night Vision', price: 7000, category: 'tech' },
    { id: 'por_inductive', name: 'Ładowarka indukcyjna', price: 1000, category: 'tech' },

    // Dedicated EV options (Taycan, Macan Electric, Cayenne Electric)
    { id: 'por_ev_heatpump', name: 'Pompa ciepła', price: 4500, category: 'ev' },
    { id: 'por_ev_obc', name: 'Ładowarka pokładowa o zwiększonej mocy', price: 3000, category: 'ev' },
    { id: 'por_ev_winter', name: 'Pakiet zimowy', price: 2500, category: 'ev' },
    { id: 'por_ev_sound', name: 'Sportowy dźwięk elektryczny', price: 1500, category: 'ev' },
    { id: 'por_ev_ac22', name: 'Ładowanie AC o zwiększonej mocy', price: 3500, category: 'ev' },
    { id: 'por_ev_cable', name: 'Kabel do ładowania', price: 1000, category: 'ev' },
    { id: 'por_ev_perf_pkg', name: 'Pakiet Performance', price: 8000, category: 'ev' },

    // Dealership Services (Usługi Salonu Porsche)
    { id: 'por_srv_warranty_2', name: 'Gwarancja rozszerzona 2 lata', price: 8000, category: 'service', exclusiveGroup: 'por_warranty' },
    { id: 'por_srv_warranty_4', name: 'Gwarancja rozszerzona 4 lata', price: 14000, category: 'service', exclusiveGroup: 'por_warranty' },
    { id: 'por_srv_maint_3', name: 'Pakiet serwisowy 3 lata', price: 6000, category: 'service', exclusiveGroup: 'por_maint' },
    { id: 'por_srv_maint_5', name: 'Pakiet serwisowy 5 lat', price: 10000, category: 'service', exclusiveGroup: 'por_maint' },
    { id: 'por_srv_prep', name: 'Przygotowanie samochodu do odbioru', price: 1000, category: 'service' },
    { id: 'por_srv_delivery', name: 'Transport samochodu do klienta', price: 2500, category: 'service' },
    { id: 'por_srv_excl_consult', name: 'Indywidualna konfiguracja Exclusive', price: 3000, category: 'service' },
  ],
  extrasSectionTitle: 'Pakiety stylistyczne, technologia i komfort',
  evSectionTitle: 'Wyposażenie elektryczne — Taycan / Macan / Cayenne Electric',
  serviceSectionTitle: 'Dodatkowe usługi salonu Porsche',
};

const POR_WF_STD = ['por_wf_silver', 'por_wf_black', 'por_wf_black_gloss', 'por_wf_sport', 'por_wf_exclusive'];
const POR_WF_GT = ['por_wf_black', 'por_wf_black_gloss', 'por_wf_sport', 'por_wf_exclusive'];

const POR_UPH_SUV = ['por_cloth', 'por_eco', 'por_leather_black', 'por_leather_beige', 'por_leather_bicolor', 'por_alcantara', 'por_exclusive_manuf'];
const POR_UPH_911 = ['por_leather_black', 'por_leather_beige', 'por_leather_bicolor', 'por_alcantara', 'por_exclusive_manuf'];

const POR_SRV_ALL = [
  'por_srv_warranty_2', 'por_srv_warranty_4', 'por_srv_maint_3', 'por_srv_maint_5',
  'por_srv_prep', 'por_srv_delivery', 'por_srv_excl_consult',
];
const POR_EV_ALL = [
  'por_ev_heatpump', 'por_ev_obc', 'por_ev_winter', 'por_ev_sound',
  'por_ev_ac22', 'por_ev_cable', 'por_ev_perf_pkg',
];

const POR_EXT_911 = [
  'por_pccb', 'por_int_carbon', 'por_seats_sport', 'por_seats_18way', 'por_seats_vent',
  'por_seats_heat_f', 'por_wheel_gt', 'por_wheel_leather', 'por_belts_color',
  'por_pkg_sportdesign', 'por_pkg_sportdesign_carbon', 'por_pkg_chrono', 'por_pkg_sport',
  'por_pkg_black', 'por_pkg_carbon_ext', 'por_pkg_excl_manuf', 'por_tinted',
  'por_sport_exhaust', 'por_active_spoiler', 'por_led_matrix', 'por_hd_matrix',
  'por_cam_360', 'por_acc', 'por_innodrive', 'por_bose', 'por_burmester',
  'por_ambient', 'por_keyless', 'por_park_assist', 'por_night_vision', 'por_inductive',
  ...POR_SRV_ALL,
];
const POR_EXT_GT3 = [
  'por_pccb', 'por_int_carbon', 'por_seats_sport', 'por_seats_18way', 'por_seats_heat_f',
  'por_wheel_gt', 'por_belts_color', 'por_pkg_chrono', 'por_pkg_carbon_ext',
  'por_pkg_excl_manuf', 'por_tinted', 'por_sport_exhaust', 'por_led_matrix', 'por_hd_matrix',
  'por_cam_360', 'por_bose', 'por_ambient', 'por_park_assist',
  ...POR_SRV_ALL,
];
const POR_EXT_SUV_ICE = [
  'por_pccb', 'por_int_carbon', 'por_seats_sport', 'por_seats_18way', 'por_seats_vent',
  'por_seats_massage', 'por_seats_heat_f', 'por_seats_heat_r', 'por_wheel_gt',
  'por_wheel_leather', 'por_belts_color', 'por_pkg_sportdesign', 'por_pkg_sportdesign_carbon',
  'por_pkg_chrono', 'por_pkg_sport', 'por_pkg_black', 'por_pkg_carbon_ext', 'por_pkg_excl_manuf',
  'por_tinted', 'por_sport_exhaust', 'por_led_matrix', 'por_hd_matrix', 'por_cam_360',
  'por_acc', 'por_innodrive', 'por_hud', 'por_bose', 'por_burmester', 'por_ambient',
  'por_pano_roof', 'por_elec_tailgate', 'por_keyless', 'por_park_assist', 'por_night_vision',
  'por_inductive', ...POR_SRV_ALL,
];
const POR_EXT_EV = [
  'por_pccb', 'por_int_carbon', 'por_seats_sport', 'por_seats_18way', 'por_seats_vent',
  'por_seats_massage', 'por_seats_heat_f', 'por_seats_heat_r', 'por_wheel_gt',
  'por_wheel_leather', 'por_belts_color', 'por_pkg_sportdesign', 'por_pkg_sportdesign_carbon',
  'por_pkg_chrono', 'por_pkg_black', 'por_pkg_carbon_ext', 'por_pkg_excl_manuf',
  'por_tinted', 'por_active_spoiler', 'por_led_matrix', 'por_hd_matrix', 'por_cam_360',
  'por_acc', 'por_innodrive', 'por_hud', 'por_bose', 'por_burmester', 'por_ambient',
  'por_pano_roof', 'por_elec_tailgate', 'por_keyless', 'por_park_assist', 'por_night_vision',
  'por_inductive', ...POR_EV_ALL, ...POR_SRV_ALL,
];

export const PORSCHE_MODELS: CarModelSpec[] = [
  // 1. Modele podstawowe (7)
  {
    id: 'por_911', brand: 'Porsche', series: 'standard', seriesLabel: 'Modele podstawowe', model: '911',
    segment: 'Ikona Sportowa Coupé', powertrain: '3.0 B6 Biturbo PDK', drive: 'RWD', bodyType: 'coupe',
    basePrice: 688000, baseHp: 394, monthlyUpkeep: 4200,
    trimLabels: ['911', 'Sport Chrono', 'SportDesign', 'Exclusive'],
    description: 'Ponadczasowa legenda ze Stuttgartu z silnikiem typu bokser z tyłu i fenomenalną precyzją prowadzenia.',
    allowedWheelSizes: [19, 20, 21], allowedWheelPatterns: ['por_carrera_aero', 'por_rs_spyder'],
    allowedWheelFinishes: POR_WF_STD, allowedUpholsteryIds: POR_UPH_911, allowedExtraIds: POR_EXT_911,
  },
  {
    id: 'por_taycan', brand: 'Porsche', series: 'standard', seriesLabel: 'Modele podstawowe', model: 'Taycan',
    segment: 'Elektryczne Gran Turismo', powertrain: 'Elektryczny 800V (BEV)', drive: 'RWD', bodyType: 'sedan',
    basePrice: 474000, baseHp: 408, monthlyUpkeep: 2600,
    trimLabels: ['Taycan', 'Sport Chrono', 'Performance', 'Exclusive'],
    description: 'Pierwsze w pełni elektryczne Porsche z architekturą 800V, ultraszybkim ładowaniem i duszą auta sportowego.',
    allowedWheelSizes: [19, 20, 21], allowedWheelPatterns: ['por_carrera_aero', 'por_rs_spyder'],
    allowedWheelFinishes: POR_WF_STD, allowedUpholsteryIds: POR_UPH_SUV, allowedExtraIds: POR_EXT_EV,
  },
  {
    id: 'por_panamera', brand: 'Porsche', series: 'standard', seriesLabel: 'Modele podstawowe', model: 'Panamera',
    segment: 'Luksusowa Limuzyna Sportowa', powertrain: '2.9 V6 Biturbo PDK', drive: 'RWD', bodyType: 'sedan',
    basePrice: 563000, baseHp: 353, monthlyUpkeep: 3600,
    trimLabels: ['Panamera', 'SportDesign', 'Black Edition', 'Executive'],
    description: 'Czterodrzwiowe Porsche łączące komfort limuzyny klasy wyższej z osiągami rasowego coupé.',
    allowedWheelSizes: [19, 20, 21], allowedWheelPatterns: ['por_carrera_aero', 'por_rs_spyder'],
    allowedWheelFinishes: POR_WF_STD, allowedUpholsteryIds: POR_UPH_SUV, allowedExtraIds: POR_EXT_SUV_ICE,
  },
  {
    id: 'por_macan', brand: 'Porsche', series: 'standard', seriesLabel: 'Modele podstawowe', model: 'Macan',
    segment: 'Kompaktowy SUV Sport', powertrain: '2.0 Turbo AWD PDK', drive: 'AWD', bodyType: 'suv',
    basePrice: 376000, baseHp: 265, monthlyUpkeep: 2450,
    trimLabels: ['Macan', 'SportDesign', 'Black Edition', 'Exclusive'],
    description: 'Najbardziej sportowy kompaktowy SUV w segmencie z błyskawiczną skrzynią PDK i wyważonym podwoziem.',
    allowedWheelSizes: [19, 20, 21], allowedWheelPatterns: ['por_carrera_aero', 'por_rs_spyder'],
    allowedWheelFinishes: POR_WF_STD, allowedUpholsteryIds: POR_UPH_SUV, allowedExtraIds: POR_EXT_SUV_ICE,
  },
  {
    id: 'por_macan_electric', brand: 'Porsche', series: 'standard', seriesLabel: 'Modele podstawowe', model: 'Macan Electric',
    segment: 'Kompaktowy SUV BEV', powertrain: 'Elektryczny PPE 800V', drive: 'AWD', bodyType: 'suv',
    basePrice: 376000, baseHp: 360, monthlyUpkeep: 2050,
    trimLabels: ['Macan 4', 'Sport Chrono', 'Performance', 'Exclusive'],
    description: 'Nowa generacja elektrycznego Macana na platformie PPE 800V o ponad 600 km zasięgu.',
    allowedWheelSizes: [20, 21, 22], allowedWheelPatterns: ['por_carrera_aero', 'por_rs_spyder'],
    allowedWheelFinishes: POR_WF_STD, allowedUpholsteryIds: POR_UPH_SUV, allowedExtraIds: POR_EXT_EV,
  },
  {
    id: 'por_cayenne', brand: 'Porsche', series: 'standard', seriesLabel: 'Modele podstawowe', model: 'Cayenne',
    segment: 'Luksusowy Duży SUV', powertrain: '3.0 V6 Turbo AWD', drive: 'AWD', bodyType: 'suv',
    basePrice: 484000, baseHp: 353, monthlyUpkeep: 3250,
    trimLabels: ['Cayenne', 'SportDesign', 'Black Edition', 'Exclusive'],
    description: 'Wszechstronny luksusowy SUV z pneumatycznym zawieszeniem, skrętną tylną osią i precyzją Porsche.',
    allowedWheelSizes: [20, 21, 22], allowedWheelPatterns: ['por_carrera_aero', 'por_rs_spyder'],
    allowedWheelFinishes: POR_WF_STD, allowedUpholsteryIds: POR_UPH_SUV, allowedExtraIds: POR_EXT_SUV_ICE,
  },
  {
    id: 'por_cayenne_electric', brand: 'Porsche', series: 'standard', seriesLabel: 'Modele podstawowe', model: 'Cayenne Electric',
    segment: 'Duży SUV BEV', powertrain: 'Elektryczny PPE 800V AWD', drive: 'AWD', bodyType: 'suv',
    basePrice: 446000, baseHp: 450, monthlyUpkeep: 2400,
    trimLabels: ['Cayenne E', 'Sport Chrono', 'Performance', 'Exclusive'],
    description: 'Bezemisyjna odsłona flagowego SUV-a Porsche z błyskawicznym momentem obrotowym i ładowaniem 800V.',
    allowedWheelSizes: [20, 21, 22], allowedWheelPatterns: ['por_carrera_aero', 'por_rs_spyder'],
    allowedWheelFinishes: POR_WF_STD, allowedUpholsteryIds: POR_UPH_SUV, allowedExtraIds: POR_EXT_EV,
  },

  // 2. Modele sportowe (9)
  {
    id: 'por_911_carrera', brand: 'Porsche', series: 'sport', seriesLabel: 'Modele sportowe', model: '911 Carrera',
    segment: 'Sportowe Coupé', powertrain: '3.0 B6 Biturbo 394 KM', drive: 'RWD', bodyType: 'coupe',
    basePrice: 688000, baseHp: 394, monthlyUpkeep: 4300,
    trimLabels: ['Carrera', 'Sport Chrono', 'SportDesign', 'Exclusive'],
    description: 'Czysta esencja 911 Carrera z podwójnie doładowanym bokserem i niezrównanym wyczuciem drogi.',
    allowedWheelSizes: [19, 20, 21], allowedWheelPatterns: ['por_carrera_aero', 'por_rs_spyder'],
    allowedWheelFinishes: POR_WF_STD, allowedUpholsteryIds: POR_UPH_911, allowedExtraIds: POR_EXT_911,
  },
  {
    id: 'por_911_carrera_gts', brand: 'Porsche', series: 'sport', seriesLabel: 'Modele sportowe', model: '911 Carrera GTS',
    segment: 'Sportowe Coupé T-Hybrid', powertrain: '3.6 B6 T-Hybrid 541 KM', drive: 'RWD', bodyType: 'coupe',
    basePrice: 887000, baseHp: 541, monthlyUpkeep: 5200,
    trimLabels: ['Carrera GTS', 'Carbon', 'Lightweight', 'Exclusive'],
    description: 'Przełomowe 911 T-Hybrid z elektryczną turbosprężarką, aktywną aerodynamiką i 541 KM mocy.',
    allowedWheelSizes: [20, 21], allowedWheelPatterns: ['por_rs_spyder', 'por_gt_centerlock'],
    allowedWheelFinishes: POR_WF_GT, allowedUpholsteryIds: POR_UPH_911, allowedExtraIds: POR_EXT_911,
  },
  {
    id: 'por_911_turbo_s', brand: 'Porsche', series: 'performance', seriesLabel: 'Modele sportowe', model: '911 Turbo S',
    segment: 'Supersamochód AWD', powertrain: '3.7 B6 Biturbo 650 KM AWD', drive: 'AWD', bodyType: 'supercar',
    basePrice: 1373000, baseHp: 650, monthlyUpkeep: 7400,
    trimLabels: ['Turbo S', 'Lightweight', 'Carbon', 'Exclusive'],
    description: 'Król przyspieszeń w każdych warunkach — 650 KM, 0–100 km/h w 2,7 s i szeroka sylwetka Turbo.',
    allowedWheelSizes: [20, 21], allowedWheelPatterns: ['por_rs_spyder', 'por_gt_centerlock'],
    allowedWheelFinishes: POR_WF_GT, allowedUpholsteryIds: POR_UPH_911, allowedExtraIds: POR_EXT_911,
  },
  {
    id: 'por_911_gt3', brand: 'Porsche', series: 'performance', seriesLabel: 'Modele sportowe', model: '911 GT3',
    segment: 'Torowe Coupé GT', powertrain: '4.0 B6 Wolnossący 510 KM', drive: 'RWD', bodyType: 'supercar',
    basePrice: 1119000, baseHp: 510, monthlyUpkeep: 6500,
    trimLabels: ['GT3', 'Clubsport', 'Carbon', 'Weissach'],
    description: 'Wolnossący bokser 4.0 kręcący się do 9000 obr./min, zawieszenie dwuwahaczowe z wyścigów i skrzydło typu łabędzia szyja.',
    allowedWheelSizes: [20, 21], allowedWheelPatterns: ['por_gt_centerlock'],
    allowedWheelFinishes: POR_WF_GT, allowedUpholsteryIds: POR_UPH_911, allowedExtraIds: POR_EXT_GT3,
  },
  {
    id: 'por_911_gt3_rs', brand: 'Porsche', series: 'performance', seriesLabel: 'Modele sportowe', model: '911 GT3 RS',
    segment: 'Wyczynowy Motorsport GT', powertrain: '4.0 B6 Wolnossący 525 KM', drive: 'RWD', bodyType: 'supercar',
    basePrice: 1350000, baseHp: 525, monthlyUpkeep: 7800,
    trimLabels: ['GT3 RS', 'Weissach', 'Carbon', 'Exclusive'],
    description: 'Wyścigówka z homologacją drogową: aktywny system DRS, 860 kg docisku aerodynamicznego i 525 KM.',
    allowedWheelSizes: [20, 21], allowedWheelPatterns: ['por_gt_centerlock'],
    allowedWheelFinishes: POR_WF_GT, allowedUpholsteryIds: POR_UPH_911, allowedExtraIds: POR_EXT_GT3,
  },
  {
    id: 'por_taycan_turbo_s', brand: 'Porsche', series: 'performance', seriesLabel: 'Modele sportowe', model: 'Taycan Turbo S',
    segment: 'Elektryczny Supersamochód', powertrain: 'Dual-Motor BEV 952 KM', drive: 'AWD', bodyType: 'supercar',
    basePrice: 973000, baseHp: 952, monthlyUpkeep: 5100,
    trimLabels: ['Turbo S', 'Carbon', 'Performance', 'Exclusive'],
    description: 'Niesamowite 952 KM w trybie Launch Control i katapultowe przyspieszenie 0–100 km/h w 2,4 sekundy.',
    allowedWheelSizes: [21], allowedWheelPatterns: ['por_carrera_aero', 'por_rs_spyder'],
    allowedWheelFinishes: POR_WF_GT, allowedUpholsteryIds: POR_UPH_911, allowedExtraIds: POR_EXT_EV,
  },
  {
    id: 'por_panamera_turbo_ehybrid', brand: 'Porsche', series: 'performance', seriesLabel: 'Modele sportowe', model: 'Panamera Turbo E-Hybrid',
    segment: 'Super-Limuzyna V8 Hybrid', powertrain: '4.0 V8 E-Hybrid 680 KM AWD', drive: 'AWD', bodyType: 'sedan',
    basePrice: 1016000, baseHp: 680, monthlyUpkeep: 5800,
    trimLabels: ['Turbo E-Hybrid', 'Turbonite', 'Carbon', 'Exclusive'],
    description: 'Aktywne zawieszenie Porsche Active Ride i 680 KM z hybrydowego V8 w luksusowym czterodrzwiowym nadwoziu.',
    allowedWheelSizes: [20, 21], allowedWheelPatterns: ['por_rs_spyder', 'por_gt_centerlock'],
    allowedWheelFinishes: POR_WF_GT, allowedUpholsteryIds: POR_UPH_911, allowedExtraIds: POR_EXT_SUV_ICE,
  },
  {
    id: 'por_cayenne_turbo_ehybrid', brand: 'Porsche', series: 'performance', seriesLabel: 'Modele sportowe', model: 'Cayenne Turbo E-Hybrid',
    segment: 'Super-SUV V8 Hybrid', powertrain: '4.0 V8 E-Hybrid 739 KM AWD', drive: 'AWD', bodyType: 'suv',
    basePrice: 923000, baseHp: 739, monthlyUpkeep: 5600,
    trimLabels: ['Turbo E-Hybrid', 'GT Package', 'Carbon', 'Exclusive'],
    description: 'Najmocniejszy Cayenne w historii — 739 KM mocy systemowej, potężne hamulce i dynamika auta GT.',
    allowedWheelSizes: [21, 22], allowedWheelPatterns: ['por_rs_spyder', 'por_gt_centerlock'],
    allowedWheelFinishes: POR_WF_GT, allowedUpholsteryIds: POR_UPH_911, allowedExtraIds: POR_EXT_SUV_ICE,
  },
  {
    id: 'por_macan_gts', brand: 'Porsche', series: 'sport', seriesLabel: 'Modele sportowe', model: 'Macan GTS',
    segment: 'Kompaktowy SUV GTS', powertrain: '2.9 V6 Biturbo 440 KM AWD', drive: 'AWD', bodyType: 'suv',
    basePrice: 490000, baseHp: 440, monthlyUpkeep: 3400,
    trimLabels: ['Macan GTS', 'GTS Sport', 'Black Edition', 'Exclusive'],
    description: 'Najbardziej angażujący kierowcę Macan z 440-konnym V6 Biturbo, obniżoną pneumatyką i czarnymi akcentami GTS.',
    allowedWheelSizes: [21], allowedWheelPatterns: ['por_rs_spyder'],
    allowedWheelFinishes: POR_WF_GT, allowedUpholsteryIds: POR_UPH_911, allowedExtraIds: POR_EXT_SUV_ICE,
  },
];
