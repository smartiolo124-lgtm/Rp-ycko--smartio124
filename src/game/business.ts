import {
  BusinessCrisisState,
  BusinessDocumentId,
  BusinessIndustryId,
  BusinessLegalForm,
  BusinessPlotId,
  BusinessTaxForm,
  OwnedBusinessPlot,
} from './types';

export type BusinessPlotZoneType =
  | 'rural_farm'
  | 'urban_retail'
  | 'urban_office'
  | 'auto_service'
  | 'highway_industrial'
  | 'resort_gastro';

export interface BusinessIndustrySpec {
  id: BusinessIndustryId;
  name: string;
  shortName: string;
  pkdCode: string;
  pkdLabel: string;
  category: 'Rolnictwo' | 'Handel' | 'Motoryzacja' | 'Gastronomia' | 'Usługi' | 'Logistyka';
  emoji: string;
  accentHex: string;
  description: string;
  setupCost: number;
  baseDailyRevenue: number;
  baseDailyOperatingCost: number;
  monthlyFixedCost: number;
  employeeMonthlyWage: number;
  employeeDailyRevenueBoost: number;
  preferredZones: BusinessPlotZoneType[];
  ownerShiftLabel: string;
  ownerShiftRevenueBonus: number;
}

export interface BusinessPlotSpec {
  id: BusinessPlotId;
  name: string;
  shortName: string;
  district: string;
  zoneType: BusinessPlotZoneType;
  zoneLabel: string;
  areaSqm: number;
  buildingStyle: 'farm_barn' | 'retail_pavilion' | 'auto_hall' | 'office_plaza' | 'lake_lodge' | 'logistics_hub';
  buildingSummary: string;
  price: number;
  rect: { x: number; y: number; w: number; h: number };
  walkPoint: { x: number; y: number };
  curbPoint: { x: number; y: number };
  carParkSpot: { x: number; y: number; angle: number };
  roofHex: string;
  facadeHex: string;
  accentHex: string;
  recommendedIndustries: BusinessIndustryId[];
}

export interface MBiznesBranchDocSpec {
  id: BusinessDocumentId;
  numberLabel: string;
  code: string;
  title: string;
  institution: string;
  summary: string;
  paragraphs: string[];
  checkboxLabel: string;
}

export const BUSINESS_LEGAL_FORMS: Array<{
  id: BusinessLegalForm;
  name: string;
  shortName: string;
  setupFee: number;
  zusMonthly: number;
  revenueMultiplier: number;
  summary: string;
}> = [
  {
    id: 'jdg',
    name: 'Jednoosobowa Działalność Gospodarcza (JDG)',
    shortName: 'JDG',
    setupFee: 0,
    zusMonthly: 1980,
    revenueMultiplier: 1.0,
    summary: '0 zł za wpis w CEIDG, pełny ZUS właściciela (1 980 zł + zdrowotna) i prosta wypłata środków.',
  },
  {
    id: 'sp_zoo',
    name: 'Spółka z ograniczoną odpowiedzialnością (Sp. z o.o.)',
    shortName: 'Sp. z o.o.',
    setupFee: 8000,
    zusMonthly: 1150,
    revenueMultiplier: 1.08,
    summary: 'Kapitał zakładowy 8 000 zł, wyższa wiarygodność B2B (+8% przychodu), lecz 19% podatek od dywidendy przy wypłacie zysku.',
  },
];

export const BUSINESS_TAX_FORMS: Array<{
  id: BusinessTaxForm;
  name: string;
  rate: number;
  summary: string;
}> = [
  {
    id: 'skala_12',
    name: 'Skala podatkowa (12%)',
    rate: 0.12,
    summary: 'Podatek 12% od dochodu po odliczeniu kosztów działalności i pensji.',
  },
  {
    id: 'liniowy_19',
    name: 'Podatek liniowy (19%)',
    rate: 0.19,
    summary: 'Stała stawka 19% od dochodu — przewidywalna przy wysokich zyskach.',
  },
  {
    id: 'ryczalt_8_5',
    name: 'Ryczałt ewidencjonowany (8,5%)',
    rate: 0.085,
    summary: 'Prosty podatek 8,5% liczony od przychodu — korzystny przy niskich kosztach.',
  },
];

export const BUSINESS_INDUSTRIES: BusinessIndustrySpec[] = [
  {
    id: 'cattle_farm',
    name: 'Gospodarstwo rolne i hodowla bydła',
    shortName: 'Hodowla bydła',
    pkdCode: '01.41.Z',
    pkdLabel: 'Chów i hodowla bydła mlecznego oraz mięsnego',
    category: 'Rolnictwo',
    emoji: '🐄',
    accentHex: '#16a34a',
    description: 'Nowoczesna obora, stado krów mlecznych i opasów, codzienny odbiór mleka przez mleczarnię oraz wysokie koszty paszy i weterynarii.',
    setupCost: 29000,
    baseDailyRevenue: 920,
    baseDailyOperatingCost: 440,
    monthlyFixedCost: 2900,
    employeeMonthlyWage: 5400,
    employeeDailyRevenueBoost: 275,
    preferredZones: ['rural_farm'],
    ownerShiftLabel: 'Obrządek stada, karmienie bydła i odbiór mleka (2h)',
    ownerShiftRevenueBonus: 260,
  },
  {
    id: 'zabka_franchise',
    name: 'Franczyza Żabka / Sklep Convenience',
    shortName: 'Żabka Franczyza',
    pkdCode: '47.11.Z',
    pkdLabel: 'Sprzedaż detaliczna w niewyspecjalizowanych sklepach',
    category: 'Handel',
    emoji: '🐸',
    accentHex: '#22c55e',
    description: 'Sklep sieciowy 6:00–23:00 z wysokim obrotem, ale niską marżą detaliczną, opłatami franczyzowymi i rachunkami za chłodnie.',
    setupCost: 26000,
    baseDailyRevenue: 1080,
    baseDailyOperatingCost: 560,
    monthlyFixedCost: 4400,
    employeeMonthlyWage: 5600,
    employeeDailyRevenueBoost: 295,
    preferredZones: ['urban_retail', 'urban_office', 'resort_gastro'],
    ownerShiftLabel: 'Obsługa kasy, dostawa towaru i pieczenie hot-dogów (2h)',
    ownerShiftRevenueBonus: 240,
  },
  {
    id: 'auto_mechanic',
    name: 'Warsztat samochodowy i mechanika',
    shortName: 'Mechanik Auto',
    pkdCode: '45.20.Z',
    pkdLabel: 'Konserwacja i naprawa pojazdów samochodowych',
    category: 'Motoryzacja',
    emoji: '🔧',
    accentHex: '#f59e0b',
    description: 'Podnośniki, diagnostyka komputerowa i serwis hamulców oraz rozrządów. Kosztowne narzędzia, reklamacje i utylizacja olejów.',
    setupCost: 42000,
    baseDailyRevenue: 1320,
    baseDailyOperatingCost: 620,
    monthlyFixedCost: 4800,
    employeeMonthlyWage: 6900,
    employeeDailyRevenueBoost: 365,
    preferredZones: ['auto_service', 'highway_industrial'],
    ownerShiftLabel: 'Diagnostyka i naprawa aut klientów na podnośniku (2h)',
    ownerShiftRevenueBonus: 340,
  },
  {
    id: 'bakery_cafe',
    name: 'Piekarnia rzemieślnicza i kawiarnia',
    shortName: 'Piekarnia & Kawa',
    pkdCode: '10.71.Z',
    pkdLabel: 'Produkcja pieczywa, świeżych wyrobów ciastkarskich i ciastek',
    category: 'Gastronomia',
    emoji: '🥐',
    accentHex: '#d97706',
    description: 'Wypiek chleba na zakwasie i kawa specialty. Drogi prąd/gaz do pieców oraz straty niesprzedanego świeżego pieczywa.',
    setupCost: 32000,
    baseDailyRevenue: 980,
    baseDailyOperatingCost: 490,
    monthlyFixedCost: 3700,
    employeeMonthlyWage: 5700,
    employeeDailyRevenueBoost: 300,
    preferredZones: ['urban_retail', 'resort_gastro', 'urban_office'],
    ownerShiftLabel: 'Poranny wypiek partii rzemieślniczej i obsługa gości (2h)',
    ownerShiftRevenueBonus: 230,
  },
  {
    id: 'restaurant_bistro',
    name: 'Restauracja / Kebab & Burger Bistro',
    shortName: 'Bistro & Gastro',
    pkdCode: '56.10.A',
    pkdLabel: 'Restauracje i inne stałe placówki gastronomiczne',
    category: 'Gastronomia',
    emoji: '🍔',
    accentHex: '#ef4444',
    description: 'Burgery z wołowiny, kraftowy kebab i dostawy. Wysokie koszty produktów, prowizje aplikacji dowozowych i surowe kontrole Sanepidu.',
    setupCost: 46000,
    baseDailyRevenue: 1450,
    baseDailyOperatingCost: 760,
    monthlyFixedCost: 5600,
    employeeMonthlyWage: 6100,
    employeeDailyRevenueBoost: 345,
    preferredZones: ['resort_gastro', 'urban_retail', 'urban_office'],
    ownerShiftLabel: 'Nadzór kuchni w godzinach szczytu i zamówienia (2h)',
    ownerShiftRevenueBonus: 310,
  },
  {
    id: 'car_wash_detailing',
    name: 'Myjnia bezdotykowa & Auto Detailing',
    shortName: 'Myjnia & Detailing',
    pkdCode: '45.20.Z',
    pkdLabel: 'Mycie, polerowanie i ochrona lakieru pojazdów',
    category: 'Motoryzacja',
    emoji: '🚿',
    accentHex: '#0ea5e9',
    description: 'Stanowiska myjni i studio detailingu. Duże rachunki za wodę, podgrzewanie stanowisk, chemię i separator ścieków BDO.',
    setupCost: 43000,
    baseDailyRevenue: 1240,
    baseDailyOperatingCost: 540,
    monthlyFixedCost: 4500,
    employeeMonthlyWage: 6200,
    employeeDailyRevenueBoost: 335,
    preferredZones: ['auto_service', 'highway_industrial', 'urban_retail'],
    ownerShiftLabel: 'Aplikacja powłoki ceramicznej i kontrola myjni (2h)',
    ownerShiftRevenueBonus: 300,
  },
  {
    id: 'it_software_house',
    name: 'Agencja IT / Software House & E-commerce',
    shortName: 'Software House IT',
    pkdCode: '62.01.Z',
    pkdLabel: 'Działalność związana z oprogramowaniem',
    category: 'Usługi',
    emoji: '💻',
    accentHex: '#6366f1',
    description: 'Tworzenie aplikacji i obsługa IT B2B. Bardzo drodzy specjaliści na etacie oraz niestabilne budżety klientów w czasie dekoniunktury.',
    setupCost: 38000,
    baseDailyRevenue: 1650,
    baseDailyOperatingCost: 590,
    monthlyFixedCost: 5400,
    employeeMonthlyWage: 9600,
    employeeDailyRevenueBoost: 495,
    preferredZones: ['urban_office'],
    ownerShiftLabel: 'Spotkanie z klientem B2B i wdrożenie projektu (2h)',
    ownerShiftRevenueBonus: 380,
  },
  {
    id: 'transport_logistics',
    name: 'Firma transportowa i centrum logistyczne',
    shortName: 'Transport & Logistyka',
    pkdCode: '49.41.Z',
    pkdLabel: 'Transport drogowy towarów i magazynowanie',
    category: 'Logistyka',
    emoji: '🚛',
    accentHex: '#0284c7',
    description: 'Przewozy paletowe i punkt przeładunkowy. Kosztowne paliwo, serwis floty, tachografy, kontrole ITD oraz opłaty drogowe.',
    setupCost: 65000,
    baseDailyRevenue: 1820,
    baseDailyOperatingCost: 890,
    monthlyFixedCost: 6900,
    employeeMonthlyWage: 7600,
    employeeDailyRevenueBoost: 415,
    preferredZones: ['highway_industrial', 'auto_service'],
    ownerShiftLabel: 'Spedycja ładunków i odprawa transportów (2h)',
    ownerShiftRevenueBonus: 370,
  },
  {
    id: 'barber_beauty',
    name: 'Barber Shop & Salon Kosmetyczny',
    shortName: 'Barber & Beauty',
    pkdCode: '96.02.Z',
    pkdLabel: 'Fryzjerstwo i pozostałe zabiegi kosmetyczne',
    category: 'Usługi',
    emoji: '💈',
    accentHex: '#ec4899',
    description: 'Barber shop oraz gabinet pielęgnacji. Wysoka wrażliwość na reputację salonu i odpływ klientów przy słabej obsłudze.',
    setupCost: 25000,
    baseDailyRevenue: 910,
    baseDailyOperatingCost: 390,
    monthlyFixedCost: 3300,
    employeeMonthlyWage: 5800,
    employeeDailyRevenueBoost: 305,
    preferredZones: ['urban_retail', 'urban_office'],
    ownerShiftLabel: 'Obsługa klientów VIP i promocja salonu (2h)',
    ownerShiftRevenueBonus: 230,
  },
  {
    id: 'building_materials',
    name: 'Skład budowlany i wypożyczalnia sprzętu',
    shortName: 'Skład Budowlany',
    pkdCode: '46.73.Z',
    pkdLabel: 'Sprzedaż hurtowa materiałów budowlanych i sprzętu',
    category: 'Logistyka',
    emoji: '🧱',
    accentHex: '#ea580c',
    description: 'Cement, stal, drewno i wynajem sprzętu. Duży zamrożony kapitał w towarze, serwis maszyn oraz zastoje w budownictwie.',
    setupCost: 54000,
    baseDailyRevenue: 1580,
    baseDailyOperatingCost: 780,
    monthlyFixedCost: 5900,
    employeeMonthlyWage: 6600,
    employeeDailyRevenueBoost: 370,
    preferredZones: ['highway_industrial', 'rural_farm', 'auto_service'],
    ownerShiftLabel: 'Wydawanie towaru z placu i negocjacje hurtowe (2h)',
    ownerShiftRevenueBonus: 330,
  },
  {
    id: 'orchard_agrotourism',
    name: 'Sadownictwo, tłocznia soków i agroturystyka',
    shortName: 'Sad & Agroturystyka',
    pkdCode: '01.24.Z',
    pkdLabel: 'Uprawa drzew owocowych, tłocznia i noclegi wiejskie',
    category: 'Rolnictwo',
    emoji: '🍎',
    accentHex: '#84cc16',
    description: 'Ekologiczne owoce, soki tłoczone i agroturystyka. Sezonowość ruchu, koszty ochrony sadu i utrzymania pokoi gościnnych.',
    setupCost: 30000,
    baseDailyRevenue: 960,
    baseDailyOperatingCost: 430,
    monthlyFixedCost: 3100,
    employeeMonthlyWage: 5500,
    employeeDailyRevenueBoost: 285,
    preferredZones: ['rural_farm', 'resort_gastro'],
    ownerShiftLabel: 'Tłoczenie soków, zbiory i przyjęcie gości (2h)',
    ownerShiftRevenueBonus: 250,
  },
  {
    id: 'fitness_studio',
    name: 'Studio treningowe i gabinet fizjoterapii',
    shortName: 'Studio Fitness',
    pkdCode: '93.13.Z',
    pkdLabel: 'Działalność obiektów służących poprawie kondycji fizycznej',
    category: 'Usługi',
    emoji: '🏋️',
    accentHex: '#14b8a6',
    description: 'Klub treningu personalnego, EMS i fizjoterapia. Kosztowny sprzęt, klimatyzacja oraz duża rotacja karnetów w kryzysach.',
    setupCost: 39000,
    baseDailyRevenue: 1140,
    baseDailyOperatingCost: 480,
    monthlyFixedCost: 4300,
    employeeMonthlyWage: 6400,
    employeeDailyRevenueBoost: 340,
    preferredZones: ['urban_retail', 'urban_office', 'resort_gastro'],
    ownerShiftLabel: 'Treningi personalne i sprzedaż nowych karnetów (2h)',
    ownerShiftRevenueBonus: 270,
  },
];

export const BUSINESS_PLOTS_CATALOG: BusinessPlotSpec[] = [
  {
    id: 'plot_lipowa_farm',
    name: 'Gospodarstwo „Zielona Dolina”',
    shortName: 'Gospodarstwo Lipowa',
    district: 'Wieś Lipowa (Droga polna)',
    zoneType: 'rural_farm',
    zoneLabel: 'Teren rolno-hodowlany',
    areaSqm: 12000,
    buildingStyle: 'farm_barn',
    buildingSummary: 'Gotowa obora z halą udojową, stodoła, silos paszowy i ogrodzony wybieg dla bydła.',
    price: 78000,
    rect: { x: 9560, y: 2060, w: 540, h: 310 },
    walkPoint: { x: 9830, y: 2022 },
    curbPoint: { x: 9830, y: 1962 },
    carParkSpot: { x: 9650, y: 2020, angle: 0 },
    roofHex: '#991b1b',
    facadeHex: '#f5f0e6',
    accentHex: '#16a34a',
    recommendedIndustries: ['cattle_farm', 'orchard_agrotourism', 'building_materials'],
  },
  {
    id: 'plot_brzozowka_estate',
    name: 'Folwark „Brzozówka”',
    shortName: 'Folwark Brzozówka',
    district: 'Wieś Brzozówka (Południe S8)',
    zoneType: 'rural_farm',
    zoneLabel: 'Teren wiejski i sadowniczy',
    areaSqm: 9500,
    buildingStyle: 'farm_barn',
    buildingSummary: 'Duży budynek gospodarczy z chłodnią, wiatą na maszyny i rozległą działką zieloną.',
    price: 92000,
    rect: { x: 14820, y: 1360, w: 520, h: 300 },
    walkPoint: { x: 15080, y: 1322 },
    curbPoint: { x: 15080, y: 1254 },
    carParkSpot: { x: 14920, y: 1318, angle: 0 },
    roofHex: '#9a3412',
    facadeHex: '#fef3c7',
    accentHex: '#84cc16',
    recommendedIndustries: ['cattle_farm', 'orchard_agrotourism', 'building_materials'],
  },
  {
    id: 'plot_city_west_osiedle',
    name: 'Pawilon Handlowy „Osiedle Zachód”',
    shortName: 'Pawilon Osiedle',
    district: 'Miasto · Dzielnica Południowo-Zachodnia',
    zoneType: 'urban_retail',
    zoneLabel: 'Lokal handlowo-usługowy',
    areaSqm: 650,
    buildingStyle: 'retail_pavilion',
    buildingSummary: 'Gotowy parterowy pawilon z przeszkloną witryną, zapleczem magazynowym i parkingiem dla klientów.',
    price: 115000,
    rect: { x: 1120, y: 2340, w: 420, h: 250 },
    walkPoint: { x: 1330, y: 2302 },
    curbPoint: { x: 1330, y: 2260 },
    carParkSpot: { x: 1200, y: 2298, angle: 0 },
    roofHex: '#1e293b',
    facadeHex: '#f8fafc',
    accentHex: '#22c55e',
    recommendedIndustries: ['zabka_franchise', 'bakery_cafe', 'barber_beauty', 'fitness_studio'],
  },
  {
    id: 'plot_dk92_commercial',
    name: 'Baza Usługowa przy DK-92',
    shortName: 'Baza DK-92',
    district: 'Trasa DK-92 (Węzeł Lipowa)',
    zoneType: 'highway_industrial',
    zoneLabel: 'Teren usługowo-magazynowy',
    areaSqm: 2400,
    buildingStyle: 'auto_hall',
    buildingSummary: 'Hala stalowa z 2 bramami segmentowymi, utwardzonym placem manewrowym i wjazdem z DK-92.',
    price: 128000,
    rect: { x: 11920, y: 1460, w: 440, h: 270 },
    walkPoint: { x: 11882, y: 1595 },
    curbPoint: { x: 11834, y: 1595 },
    carParkSpot: { x: 11886, y: 1520, angle: Math.PI / 2 },
    roofHex: '#334155',
    facadeHex: '#cbd5e1',
    accentHex: '#f59e0b',
    recommendedIndustries: ['auto_mechanic', 'building_materials', 'transport_logistics', 'car_wash_detailing'],
  },
  {
    id: 'plot_sloneczna_lake',
    name: 'Pawilon nad Jeziorem „Słoneczna”',
    shortName: 'Pawilon Jeziorna',
    district: 'Wieś Słoneczna (Nad Jeziorem)',
    zoneType: 'resort_gastro',
    zoneLabel: 'Teren turystyczno-gastronomiczny',
    areaSqm: 1400,
    buildingStyle: 'lake_lodge',
    buildingSummary: 'Klimatyczny budynek z drewnianą elewacją, dużym tarasem dla gości i widokiem na jezioro.',
    price: 145000,
    rect: { x: 18140, y: 2520, w: 460, h: 280 },
    walkPoint: { x: 18370, y: 2482 },
    curbPoint: { x: 18370, y: 2448 },
    carParkSpot: { x: 18230, y: 2480, angle: 0 },
    roofHex: '#7c2d12',
    facadeHex: '#fde68a',
    accentHex: '#ef4444',
    recommendedIndustries: ['restaurant_bistro', 'orchard_agrotourism', 'bakery_cafe', 'zabka_franchise'],
  },
  {
    id: 'plot_city_east_s7_gate',
    name: 'Strefa Wylotowa S7 (Miasto Wschód)',
    shortName: 'Strefa S7 Wschód',
    district: 'Miasto · Wylot na S7',
    zoneType: 'auto_service',
    zoneLabel: 'Teren motoryzacyjno-usługowy',
    areaSqm: 1100,
    buildingStyle: 'auto_hall',
    buildingSummary: 'Nowoczesny budynek usługowy z podjazdem przelotowym tuż przy trasie S7 i stacji paliw.',
    price: 168000,
    rect: { x: 5980, y: 1320, w: 400, h: 260 },
    walkPoint: { x: 6180, y: 1615 },
    curbPoint: { x: 6180, y: 1665 },
    carParkSpot: { x: 6060, y: 1618, angle: 0 },
    roofHex: '#0f172a',
    facadeHex: '#e2e8f0',
    accentHex: '#0ea5e9',
    recommendedIndustries: ['car_wash_detailing', 'auto_mechanic', 'zabka_franchise', 'restaurant_bistro'],
  },
  {
    id: 'plot_city_s5_industrial',
    name: 'Hala Warsztatowo-Przemysłowa S5',
    shortName: 'Hala S5 Zachód',
    district: 'Miasto · Dzielnica Przemysłowa S5',
    zoneType: 'auto_service',
    zoneLabel: 'Hala warsztatowa i przemysłowa',
    areaSqm: 2800,
    buildingStyle: 'auto_hall',
    buildingSummary: '3-stanowiskowa hala z kanałem, suwnicą, biurem obsługi klienta i dużym placem na 15 aut.',
    price: 195000,
    rect: { x: 3820, y: 2360, w: 460, h: 270 },
    walkPoint: { x: 4318, y: 2495 },
    curbPoint: { x: 4412, y: 2495 },
    carParkSpot: { x: 4322, y: 2425, angle: Math.PI / 2 },
    roofHex: '#1e293b',
    facadeHex: '#94a3b8',
    accentHex: '#f59e0b',
    recommendedIndustries: ['auto_mechanic', 'car_wash_detailing', 'building_materials', 'transport_logistics'],
  },
  {
    id: 'plot_city_s5_east_hub',
    name: 'Centrum Usługowe „Aleja S5”',
    shortName: 'Centrum S5 Wschód',
    district: 'Miasto · Dzielnica Biznesowa S5',
    zoneType: 'urban_office',
    zoneLabel: 'Pawilon usługowo-biurowy',
    areaSqm: 1200,
    buildingStyle: 'office_plaza',
    buildingSummary: 'Dwupiętrowy przeszklony budynek z recepcją, klimatyzacją, miejscami VIP i dogodnym dojazdem.',
    price: 235000,
    rect: { x: 4640, y: 2360, w: 440, h: 260 },
    walkPoint: { x: 4602, y: 2490 },
    curbPoint: { x: 4552, y: 2490 },
    carParkSpot: { x: 4596, y: 2418, angle: Math.PI / 2 },
    roofHex: '#0f172a',
    facadeHex: '#cbd5e1',
    accentHex: '#6366f1',
    recommendedIndustries: ['it_software_house', 'fitness_studio', 'barber_beauty', 'restaurant_bistro'],
  },
  {
    id: 'plot_a2_logistics',
    name: 'Park Logistyczny „Bursztyn A2”',
    shortName: 'Logistyka A2',
    district: 'Autostrada A2 (Węzeł DK-92)',
    zoneType: 'highway_industrial',
    zoneLabel: 'Centrum logistyczno-magazynowe',
    areaSqm: 6000,
    buildingStyle: 'logistics_hub',
    buildingSummary: 'Nowoczesna hala magazynowa z rampami załadunkowymi TIR, placem manewrowym i biurem spedycji.',
    price: 285000,
    rect: { x: 12120, y: 3060, w: 540, h: 290 },
    walkPoint: { x: 12390, y: 3386 },
    curbPoint: { x: 12390, y: 3412 },
    carParkSpot: { x: 12220, y: 3380, angle: 0 },
    roofHex: '#1e3a5f',
    facadeHex: '#e2e8f0',
    accentHex: '#0284c7',
    recommendedIndustries: ['transport_logistics', 'building_materials', 'auto_mechanic', 'car_wash_detailing'],
  },
  {
    id: 'plot_east_city_plaza',
    name: 'Biurowiec & Pasaż „Bursztynowy”',
    shortName: 'Pasaż Nowe Miasto',
    district: 'Nowe Miasto „Bursztynowe” · Centrum',
    zoneType: 'urban_office',
    zoneLabel: 'Prestiżowy lokal w centrum metropolii',
    areaSqm: 1850,
    buildingStyle: 'office_plaza',
    buildingSummary: 'Reprezentacyjny budynek z elewacją ze szkła i granitu, dużym ruchem pieszym i prestiżowym adresem.',
    price: 360000,
    rect: { x: 21580, y: 1265, w: 480, h: 270 },
    walkPoint: { x: 21820, y: 1228 },
    curbPoint: { x: 21820, y: 1188 },
    carParkSpot: { x: 21680, y: 1226, angle: 0 },
    roofHex: '#0f172a',
    facadeHex: '#e0f2fe',
    accentHex: '#6366f1',
    recommendedIndustries: ['it_software_house', 'restaurant_bistro', 'zabka_franchise', 'fitness_studio', 'barber_beauty'],
  },
];

export const MBIZNES_BRANCH_DOCUMENTS: MBiznesBranchDocSpec[] = [
  {
    id: 'ceidg_krs',
    numberLabel: 'Dokument 1 z 7',
    code: 'CEIDG-1 / KRS-W1',
    title: 'Wniosek o wpis działalności gospodarczej i kodu PKD',
    institution: 'Ministerstwo Rozwoju / CEIDG (pośrednictwo mBank S.A.)',
    summary: 'Oficjalna rejestracja firmy w rejestrze przedsiębiorców wraz z określeniem dokładnego przedmiotu działalności.',
    paragraphs: [
      'Wnioskodawca oświadcza, że rozpoczyna prowadzenie legalnej działalności gospodarczej na terytorium Rzeczypospolitej Polskiej pod wskazaną nazwą firmy oraz wybranym przeważającym kodem PKD.',
      'Bank mBank S.A. przekazuje niniejszy wniosek drogą elektroniczną do rejestru CEIDG/KRS natychmiast po potwierdzeniu tożsamości wnioskodawcy w placówce.',
    ],
    checkboxLabel: 'Potwierdzam poprawność nazwy firmy, formy prawnej oraz głównego kodu PKD.',
  },
  {
    id: 'mbiznes_account_contract',
    numberLabel: 'Dokument 2 z 7',
    code: 'UMOWA-MBIZ-2026',
    title: 'Umowa rachunku firmowego mBiznes Konto & Karty Firmowej',
    institution: 'mBank S.A. — Pion Bankowości Firmowej',
    summary: 'Otwarcie dedykowanego rachunku bieżącego firmy z osobnym numerem IBAN i obsługą rozliczeń firmowych.',
    paragraphs: [
      'mBank S.A. otwiera dla Przedsiębiorcy rachunek firmowy mBiznes Konto służący do księgowania utargów dziennych, rozliczeń z kontrahentami oraz przelewów na rachunek osobisty.',
      'Prowadzenie rachunku jest bezpłatne przez pierwsze 24 miesiące. Przedsiębiorca może zasilać konto firmowe z konta osobistego oraz wypłacać zysk w dowolnym momencie.',
    ],
    checkboxLabel: 'Akceptuję umowę prowadzenia rachunku firmowego mBiznes Konto oraz tabelę opłat.',
  },
  {
    id: 'nip_vat_tax',
    numberLabel: 'Dokument 3 z 7',
    code: 'NIP-2 / VAT-R',
    title: 'Zgłoszenie identyfikacyjne Urzędu Skarbowego i wybór podatku',
    institution: 'Krajowa Administracja Skarbowa (Urząd Skarbowy)',
    summary: 'Nadanie numeru NIP firmy, rejestracja podatnika i wiążący wybór formy opodatkowania dochodów.',
    paragraphs: [
      'Podatnik wybiera wskazaną formę opodatkowania (skala 12%, podatek liniowy 19% lub ryczałt 8,5%) oraz zobowiązuje się do comiesięcznego rozliczania zaliczek na podatek z rachunku firmowego.',
      'Wszystkie przychody z działalności gospodarczej zarejestrowanej w mBiznes stanowią w pełni udokumentowany, legalny dochód zwiększający zdolność kredytową.',
    ],
    checkboxLabel: 'Składam deklarację podatkową NIP-2 / VAT-R zgodnie z wybraną formą opodatkowania.',
  },
  {
    id: 'zus_registration',
    numberLabel: 'Dokument 4 z 7',
    code: 'ZUS ZUA / ZZA',
    title: 'Zgłoszenie płatnika składek ubezpieczeń społecznych ZUS',
    institution: 'Zakład Ubezpieczeń Społecznych (ZUS)',
    summary: 'Rejestracja przedsiębiorcy jako płatnika składek społecznych, zdrowotnych oraz składek za przyszłych pracowników.',
    paragraphs: [
      'Przedsiębiorca zgłasza się do obowiązkowych ubezpieczeń społecznych i ubezpieczenia zdrowotnego od dnia aktywacji firmy w placówce mBanku.',
      'Składki ZUS oraz wynagrodzenia zatrudnionych pracowników będą rozliczane automatycznie z salda rachunku firmowego mBiznes na koniec każdego miesiąca.',
    ],
    checkboxLabel: 'Zatwierdzam zgłoszenie płatnika ZUS ZUA/ZZA i harmonogram składek miesięcznych.',
  },
  {
    id: 'aml_kyc_rodo',
    numberLabel: 'Dokument 5 z 7',
    code: 'AML-KYC-RODO',
    title: 'Oświadczenie AML / KYC oraz weryfikacja dowodu w placówce',
    institution: 'Departament Bezpieczeństwa Finansowego mBank S.A.',
    summary: 'Osobiste potwierdzenie tożsamości, źródła kapitału zakładowego i zgody na przetwarzanie danych (RODO).',
    paragraphs: [
      'Doradca mBanku potwierdził osobiste stawiennictwo klienta w placówce oraz zweryfikował dokument tożsamości. Klient oświadcza, że jest rzeczywistym beneficjentem zakładanego przedsiębiorstwa.',
      'Środki przeznaczone na zakup lokalu komercyjnego i wyposażenie firmy podlegają standardowym procedurom przeciwdziałania praniu pieniędzy (AML).',
    ],
    checkboxLabel: 'Oświadczam, że jestem beneficjentem rzeczywistym firmy i potwierdzam dane z dowodu.',
  },
  {
    id: 'ebanking_mandate',
    numberLabel: 'Dokument 6 z 7',
    code: 'MBIZ24-REG',
    title: 'Pełnomocnictwo bankowości elektronicznej mBiznes24 & Split Payment',
    institution: 'mBank S.A. — Bankowość Elektroniczna',
    summary: 'Aktywacja modułu mBiznes w aplikacji mobilnej mBank na telefonie oraz mechanizmu podzielonej płatności.',
    paragraphs: [
      'Upoważniam mBank S.A. do uruchomienia dostępu do rachunku firmowego mBiznes bezpośrednio w aplikacji mobilnej mBank, w tym podglądu utargów, księgi finansowej i szybkich przelewów.',
      'Aktywacja obejmuje również automatyczny rachunek VAT (Split Payment) oraz dostęp do kredytu inwestycyjnego na zakup terenów i lokali firmowych na mapie.',
    ],
    checkboxLabel: 'Aktywuję bankowość mobilną mBiznes24 i mechanizm rozliczeń bezgotówkowych.',
  },
  {
    id: 'signature_card_activity',
    numberLabel: 'Dokument 7 z 7',
    code: 'KWP-PKD-07',
    title: 'Karta wzoru podpisu i deklaracja profilu działalności oraz lokalu',
    institution: 'Oddział mBank S.A. — Archiwum Dokumentacji Firmowej',
    summary: 'Złożenie oficjalnego wzoru podpisu właściciela oraz zatwierdzenie planu uruchomienia firmy w wybranej lokalizacji.',
    paragraphs: [
      'Właściciel składa własnoręczny wzór podpisu obowiązujący przy zakupie obszarów komercyjnych z gotowymi budynkami na mapie miasta i okolic oraz przy zatrudnianiu personelu.',
      'Po złożeniu niniejszego podpisu Doradca mBanku natychmiast aktywuje firmę mBiznes i wydaje kompletne potwierdzenie wpisu z numerami NIP, REGON oraz IBAN firmowym.',
    ],
    checkboxLabel: 'Potwierdzam wzór podpisu i gotowość do natychmiastowej aktywacji firmy mBiznes.',
  },
];

export const RANDOM_COMPANY_NAMES: Record<BusinessIndustryId, string[]> = {
  cattle_farm: ['Agro-Bydło Polskie', 'Gospodarstwo Zielone Pastwisko', 'Mleczna Dolina Farm', 'Hodowla Złoty Kłos'],
  zabka_franchise: ['Żabka Express Partner', 'Sklep Pod Zielonym Szyldem', 'Convenience 24 Partner', 'Mini-Market Osiedlowy'],
  auto_mechanic: ['Auto-Serwis TurboMax', 'Garage Mechanika Pro', 'PitStop Serwis 24', 'Euro-Warsztat Precision'],
  bakery_cafe: ['Piekarnia Złoty Zakwas', 'Chleb & Espresso Craft', 'Cukiernia Rzemieślnicza', 'Bistro Kawa i Rożek'],
  restaurant_bistro: ['Kraft Burger & Kebab', 'Bistro Smak Miasta', 'Grill House Express', 'Restauracja Złoty Kocioł'],
  car_wash_detailing: ['ShineLab Detailing', 'AquaJet Myjnia Pro', 'Ceramika & Blask Auto', 'Diamond Wash Studio'],
  it_software_house: ['NordicCode Software', 'PixelForge IT Studio', 'CloudPeak Digital', 'ByteCraft Solutions'],
  transport_logistics: ['Bursztyn Trans-Log', 'EuroSpedycja Express', 'CargoLine Polska', 'FastTrack Logistics'],
  barber_beauty: ['Gentleman Barber Club', 'Velvet Beauty Studio', 'Blade & Style Salon', 'Prestige Hair & Care'],
  building_materials: ['Bud-Max Skład Materiałów', 'SolidBud Centrum', 'Stal & Beton Hurt', 'ProRent Sprzęt Budowlany'],
  orchard_agrotourism: ['Sad & Tłocznia Natury', 'Słoneczny Folwark Bio', 'Jabłkowa Zagroda', 'Agroturystyka Pod Lipą'],
  fitness_studio: ['CoreLab Studio Treningu', 'Apex Physio & Fit', 'Forma Pro Studio', 'VitalMotion Fitness'],
};

export function getBusinessIndustryById(id: BusinessIndustryId): BusinessIndustrySpec {
  return BUSINESS_INDUSTRIES.find((i) => i.id === id) ?? BUSINESS_INDUSTRIES[0];
}

export function getBusinessPlotById(id: BusinessPlotId): BusinessPlotSpec {
  return BUSINESS_PLOTS_CATALOG.find((p) => p.id === id) ?? BUSINESS_PLOTS_CATALOG[0];
}

export function getLegalFormSpec(id: BusinessLegalForm) {
  return BUSINESS_LEGAL_FORMS.find((f) => f.id === id) ?? BUSINESS_LEGAL_FORMS[0];
}

export function getTaxFormSpec(id: BusinessTaxForm) {
  return BUSINESS_TAX_FORMS.find((t) => t.id === id) ?? BUSINESS_TAX_FORMS[0];
}

export function isIndustrySynergyMatch(plot: BusinessPlotSpec, industryId: BusinessIndustryId): boolean {
  const ind = getBusinessIndustryById(industryId);
  return ind.preferredZones.includes(plot.zoneType) || plot.recommendedIndustries.includes(industryId);
}

export function getPlotUpgradeCost(currentLevel: number): number {
  const lvl = Math.max(1, Math.min(5, currentLevel));
  return Math.round(38000 * Math.pow(1.72, lvl - 1));
}

export function computePlotDailyFinancials(
  plotSpec: BusinessPlotSpec,
  ownedPlot: OwnedBusinessPlot,
  legalForm: BusinessLegalForm,
  activeCrisis?: BusinessCrisisState | null
): {
  dailyRevenue: number;
  dailyOperatingCost: number;
  dailyPayrollReserve: number;
  dailyCost: number;
  dailyOperatingCashNet: number;
  dailyNet: number;
  synergyBonusPct: number;
  monthlyEmployeeWages: number;
  monthlyFixedCost: number;
  crisisActiveHere: boolean;
} {
  if (!ownedPlot.industryId || !ownedPlot.isOpen) {
    return {
      dailyRevenue: 0,
      dailyOperatingCost: 0,
      dailyPayrollReserve: 0,
      dailyCost: 0,
      dailyOperatingCashNet: 0,
      dailyNet: 0,
      synergyBonusPct: 0,
      monthlyEmployeeWages: 0,
      monthlyFixedCost: 0,
      crisisActiveHere: false,
    };
  }
  const ind = getBusinessIndustryById(ownedPlot.industryId);
  const legal = getLegalFormSpec(legalForm);
  const hasSynergy = isIndustrySynergyMatch(plotSpec, ownedPlot.industryId);
  const synergyBonusPct = hasSynergy ? 20 : 0;
  const levelMult = 1 + (Math.max(1, ownedPlot.level) - 1) * 0.15;
  const repMult = 0.58 + (Math.max(0, Math.min(100, ownedPlot.reputation)) / 100) * 0.56;
  const staffBoost = Math.max(0, ownedPlot.employees) * ind.employeeDailyRevenueBoost;

  const crisisApplies =
    Boolean(activeCrisis) &&
    (!activeCrisis?.affectedPlotId || activeCrisis.affectedPlotId === ownedPlot.plotId);
  const crisisRevMult = crisisApplies && activeCrisis ? activeCrisis.revenueMultiplier : 1;
  const crisisCostMult = crisisApplies && activeCrisis ? activeCrisis.operatingCostMultiplier : 1;

  const competenceRevMult =
    ownedPlot.unpreparedOutcome === 'stumbling'
      ? 0.68
      : ownedPlot.unpreparedOutcome === 'lucky_success'
        ? 1.07
        : 1;
  const competenceCostMult = ownedPlot.unpreparedOutcome === 'stumbling' ? 1.32 : 1;

  const rawDailyRev =
    (ind.baseDailyRevenue * levelMult + staffBoost) *
    (1 + synergyBonusPct / 100) *
    repMult *
    legal.revenueMultiplier *
    crisisRevMult *
    competenceRevMult;

  const monthlyEmployeeWages = Math.max(0, ownedPlot.employees) * ind.employeeMonthlyWage;
  const dailyPayrollReserve = Math.round(monthlyEmployeeWages / 30);
  const dailyFixed = ind.monthlyFixedCost / 30;
  const staffExtraConsumables = Math.max(0, ownedPlot.employees) * 28;
  const dailyOperatingCost = Math.round(
    (ind.baseDailyOperatingCost * (1 + (ownedPlot.level - 1) * 0.18) +
      dailyFixed +
      staffExtraConsumables) *
      crisisCostMult *
      competenceCostMult
  );
  const dailyCost = dailyOperatingCost + dailyPayrollReserve;
  const dailyRevenue = Math.round(rawDailyRev);

  return {
    dailyRevenue,
    dailyOperatingCost,
    dailyPayrollReserve,
    dailyCost,
    dailyOperatingCashNet: dailyRevenue - dailyOperatingCost,
    dailyNet: dailyRevenue - dailyCost,
    synergyBonusPct,
    monthlyEmployeeWages,
    monthlyFixedCost: ind.monthlyFixedCost,
    crisisActiveHere: crisisApplies,
  };
}

export function generatePolishNip(): string {
  const prefix = 520 + Math.floor(Math.random() * 460);
  const mid = 100 + Math.floor(Math.random() * 899);
  const p3 = 10 + Math.floor(Math.random() * 89);
  const p4 = 10 + Math.floor(Math.random() * 89);
  return `${prefix}-${mid}-${p3}-${p4}`;
}

export function generatePolishRegon(): string {
  let out = '';
  for (let i = 0; i < 9; i++) {
    out += String(i === 0 ? 1 + Math.floor(Math.random() * 8) : Math.floor(Math.random() * 10));
  }
  return out;
}

export function generateBusinessIban(): string {
  const c = 10 + Math.floor(Math.random() * 89);
  const rand4 = () => String(1000 + Math.floor(Math.random() * 8999));
  return `PL${c} 1140 2004 ${rand4()} ${rand4()} ${rand4()} ${rand4()}`;
}
