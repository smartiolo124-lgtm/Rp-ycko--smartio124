import {
  BikeModelId,
  BikeSpec,
  CarSleepTerrainId,
  ConsumableItemId,
  HideoutId,
  HideoutSpec,
  HideoutState,
  HotelId,
  InventoryCategory,
  MilitariaSlot,
  NightclubId,
  OutfitId,
  OutfitSpec,
  PropertyId,
  WatchId,
  WatchSpec,
} from './types';
import { getMedicationAsInventorySpec } from './healthWelfare';

export type PropertyBuildingKind = 'block' | 'apartment' | 'house' | 'villa';

export interface PropertySpec {
  id: PropertyId;
  tier: number;
  buildingKind: PropertyBuildingKind;
  district: string;
  address: string;
  roomsCount: number;
  name: string;
  shortName: string;
  subtitle: string;
  areaSqm: number;
  rentMonthly: number;
  buyPrice: number;
  utilitiesMonthly: number; // monthly bills when owned
  garageSlots: number;
  hasGarden: boolean;
  hasDriveway: boolean;
  hasPool: boolean;
  hasPrivateGarage: boolean;
  features: string[];
  accentHex: string;
}

export const PROPERTIES_CATALOG: PropertySpec[] = [
  {
    id: 'dirty_old_block',
    tier: 0,
    buildingKind: 'block',
    district: 'Stare Blokowisko (Północny Zachód)',
    address: 'ul. Szara 4 m. 11',
    roomsCount: 1,
    name: 'Brudny Stary Blok z Wielkiej Płyty (Startowe)',
    shortName: 'Brudny Stary Blok',
    subtitle: 'Zaniedbane 22 m² w szarym bloku z lat 70.: popękane linoleum, zacieki, stara wersalka i żeliwny grzejnik',
    areaSqm: 22,
    rentMonthly: 950,
    buyPrice: 125000,
    utilitiesMonthly: 220,
    garageSlots: 3,
    hasGarden: false,
    hasDriveway: false,
    hasPool: false,
    hasPrivateGarage: false,
    features: ['Stara klatka z graffiti i zsypem', 'Wersalka i telewizor kineskopowy', '3 miejsca parkingowe pod blokiem'],
    accentHex: '#78716c',
  },
  {
    id: 'prl_block_2room',
    tier: 1,
    buildingKind: 'block',
    district: 'Osiedle Blokowisko Zachód',
    address: 'ul. Szpitalna 18 m. 7',
    roomsCount: 2,
    name: 'Mieszkanie 2-pok. w Bloku z Wielkiej Płyty',
    shortName: 'Blok PRL 2-pok.',
    subtitle: 'Klasyczne 38 m² w 4-piętrowym bloku: boazeria w przedpokoju, balkon i widok na podwórko',
    areaSqm: 38,
    rentMonthly: 1350,
    buyPrice: 195000,
    utilitiesMonthly: 290,
    garageSlots: 3,
    hasGarden: false,
    hasDriveway: false,
    hasPool: false,
    hasPrivateGarage: false,
    features: ['Osobna kuchnia i balkon', 'Piwnica w bloku', '3 miejsca parkingowe pod blokiem'],
    accentHex: '#64748b',
  },
  {
    id: 'studio_block',
    tier: 1,
    buildingKind: 'block',
    district: 'Osiedle Słoneczne (Bulwar)',
    address: 'ul. Słoneczna 42 m. 5',
    roomsCount: 1,
    name: 'Odnowiona Kawalerka w Bloku',
    shortName: 'Kawalerka w Bloku',
    subtitle: 'Przytulne, wyremontowane 28 m² w czystym bloku z podstawowym wyposażeniem',
    areaSqm: 28,
    rentMonthly: 1500,
    buyPrice: 215000,
    utilitiesMonthly: 300,
    garageSlots: 3,
    hasGarden: false,
    hasDriveway: false,
    hasPool: false,
    hasPrivateGarage: false,
    features: ['Pokój z kanapą i TV', 'Aneks kuchenny po remoncie', '3 miejsca parkingowe na osiedlu'],
    accentHex: '#475569',
  },
  {
    id: 'flat_2room',
    tier: 2,
    buildingKind: 'block',
    district: 'Osiedle Słoneczne / Szpitalna',
    address: 'ul. Osiedlowa 14 m. 12',
    roomsCount: 2,
    name: 'Mieszkanie 2-pokojowe w Ocieplonym Bloku',
    shortName: 'Blok po Remoncie 2-pok.',
    subtitle: 'Jasne 52 m² po termomodernizacji z nowym parkietem, narożnikiem i większym TV',
    areaSqm: 52,
    rentMonthly: 2300,
    buyPrice: 340000,
    utilitiesMonthly: 420,
    garageSlots: 3,
    hasGarden: false,
    hasDriveway: false,
    hasPool: false,
    hasPrivateGarage: false,
    features: ['Nowoczesny salon i sypialnia', 'Wyspa kuchenna', '3 miejsca garażowe'],
    accentHex: '#0284c7',
  },
  {
    id: 'modern_block_3room',
    tier: 2,
    buildingKind: 'block',
    district: 'Dzielnica Wschodnia (Apartamenty Wschód)',
    address: 'ul. Wschodnia 29 m. 8',
    roomsCount: 3,
    name: 'Nowoczesny Blok Deweloperski (3 pokoje)',
    shortName: 'Blok Deweloperski 3-pok.',
    subtitle: '68 m² w nowym bloku z windą, monitoringiem, dużym tarasem i halą podziemną',
    areaSqm: 68,
    rentMonthly: 3100,
    buyPrice: 465000,
    utilitiesMonthly: 490,
    garageSlots: 3,
    hasGarden: false,
    hasDriveway: false,
    hasPool: false,
    hasPrivateGarage: false,
    features: ['Zamknięte osiedle z ochroną', 'Duży balkon z widokiem na miasto', '3 miejsca w hali podziemnej'],
    accentHex: '#2563eb',
  },
  {
    id: 'apt_center',
    tier: 3,
    buildingKind: 'apartment',
    district: 'Centrum / Aleja Wschodnia',
    address: 'al. Wschodnia 102 m. 16',
    roomsCount: 3,
    name: 'Nowoczesny Apartament w Centrum',
    shortName: 'Apartament Centrum',
    subtitle: '88 m² premium z marmurową podłogą, klimatyzacją i kinem domowym OLED',
    areaSqm: 88,
    rentMonthly: 4200,
    buyPrice: 620000,
    utilitiesMonthly: 560,
    garageSlots: 4,
    hasGarden: false,
    hasDriveway: false,
    hasPool: false,
    hasPrivateGarage: false,
    features: ['Designerski salon OLED', 'Marmur i dąb', '4 miejsca w hali garażowej'],
    accentHex: '#7c3aed',
  },
  {
    id: 'apt_marina',
    tier: 3,
    buildingKind: 'apartment',
    district: 'Marina Jachtowa (Bulwar Nadmorski)',
    address: 'Bulwar Nadmorski 8 m. 24',
    roomsCount: 3,
    name: 'Apartament Widokowy „Marina Bay”',
    shortName: 'Apartament Marina',
    subtitle: '104 m² z przeszklonym tarasem wychodzącym prosto na jachty i nadmorską promenadę',
    areaSqm: 104,
    rentMonthly: 4900,
    buyPrice: 760000,
    utilitiesMonthly: 610,
    garageSlots: 4,
    hasGarden: false,
    hasDriveway: false,
    hasPool: false,
    hasPrivateGarage: false,
    features: ['Taras 25 m² z widokiem na Marinę', 'Recepcja 24/7 i siłownia', '4 miejsca w garażu VIP'],
    accentHex: '#0ea5e9',
  },
  {
    id: 'loft_industrial',
    tier: 4,
    buildingKind: 'apartment',
    district: 'Stara Fabryka / Port',
    address: 'ul. Fabryczna 3 lok. 9',
    roomsCount: 3,
    name: 'Dwupoziomowy Loft Industrialny w Starej Fabryce',
    shortName: 'Loft Industrialny',
    subtitle: '135 m² z antresolą, cegłą, przeszkloną ścianą 6m i prywatną windą',
    areaSqm: 135,
    rentMonthly: 5800,
    buyPrice: 920000,
    utilitiesMonthly: 640,
    garageSlots: 5,
    hasGarden: false,
    hasDriveway: false,
    hasPool: false,
    hasPrivateGarage: false,
    features: ['Antresola ze szkła i stali', 'System nagłośnienia klubowego', '5 miejsc w podziemnej hali VIP'],
    accentHex: '#ea580c',
  },
  {
    id: 'townhouse_row',
    tier: 4,
    buildingKind: 'house',
    district: 'Aleja Parkowa (Osiedle Szeregówek)',
    address: 'ul. Parkowa 6B',
    roomsCount: 4,
    name: 'Dom Szeregowy z Ogródkiem i Podjazdem',
    shortName: 'Dom Szeregowy',
    subtitle: '128 m² na kameralnym osiedlu szeregowców: własny trawnik, taras i kostka na auto',
    areaSqm: 128,
    rentMonthly: 5400,
    buyPrice: 840000,
    utilitiesMonthly: 590,
    garageSlots: 4,
    hasGarden: true,
    hasDriveway: true,
    hasPool: false,
    hasPrivateGarage: false,
    features: ['Własny ogródek z grillem', 'Prywatny podjazd przed domem', '4 miejsca na pojazdy'],
    accentHex: '#16a34a',
  },
  {
    id: 'house_suburb',
    tier: 5,
    buildingKind: 'house',
    district: 'Przedmieście Południowe',
    address: 'ul. Lipowa 21',
    roomsCount: 4,
    name: 'Klasyczny Dom Jednorodzinny na Przedmieściu',
    shortName: 'Dom na Przedmieściu',
    subtitle: '150 m² wolnostojącego spokoju: dwuspadowy dach, kominek, ogród i garaż w bryle',
    areaSqm: 150,
    rentMonthly: 6100,
    buyPrice: 940000,
    utilitiesMonthly: 650,
    garageSlots: 5,
    hasGarden: true,
    hasDriveway: true,
    hasPool: false,
    hasPrivateGarage: true,
    features: ['Wolnostojąca działka 700 m²', 'Salon z kominkiem i garaż', '5 miejsc na pojazdy'],
    accentHex: '#0d9488',
  },
  {
    id: 'house_garden',
    tier: 5,
    buildingKind: 'house',
    district: 'Aleja Parkowa & Willowa',
    address: 'al. Parkowa 38',
    roomsCount: 5,
    name: 'Dom Jednorodzinny z Dużym Ogrodem i Podjazdem',
    shortName: 'Dom z Ogrodem',
    subtitle: '165 m² z prywatnym podjazdem dla Twojego auta, tarasem i bujnym ogrodem',
    areaSqm: 165,
    rentMonthly: 6800,
    buyPrice: 1080000,
    utilitiesMonthly: 680,
    garageSlots: 6,
    hasGarden: true,
    hasDriveway: true,
    hasPool: false,
    hasPrivateGarage: false,
    features: ['Prywatny podjazd pod domem', 'Ogród z tarasem drewnianym', '6 miejsc na pojazdy'],
    accentHex: '#059669',
  },
  {
    id: 'house_modern_barn',
    tier: 6,
    buildingKind: 'house',
    district: 'Dzielnica Willowa Wschód',
    address: 'ul. Brzozowa 11',
    roomsCount: 5,
    name: 'Nowoczesny Dom „Stodoła” z Przeszklonym Salonem',
    shortName: 'Dom Nowoczesna Stodoła',
    subtitle: '235 m² minimalistycznej architektury: wielkie przeszklenia, ogrzewanie podłogowe i wiata na 8 aut',
    areaSqm: 235,
    rentMonthly: 9800,
    buyPrice: 1680000,
    utilitiesMonthly: 740,
    garageSlots: 8,
    hasGarden: true,
    hasDriveway: true,
    hasPool: false,
    hasPrivateGarage: true,
    features: ['Przeszklona ściana na ogród', 'Smart Home & Sauna fińska', '8 miejsc w nowoczesnym garażu'],
    accentHex: '#6366f1',
  },
  {
    id: 'villa_pool',
    tier: 6,
    buildingKind: 'villa',
    district: 'Wzgórze Willowe (Aleja Parkowa)',
    address: 'ul. Willowa 5',
    roomsCount: 6,
    name: 'Luksusowa Willa z Basenem i Prywatnym Garażem',
    shortName: 'Willa z Basenem',
    subtitle: '320 m² prestiżu: podświetlany basen, ogród i prywatny garaż',
    areaSqm: 320,
    rentMonthly: 14000,
    buyPrice: 2400000,
    utilitiesMonthly: 800,
    garageSlots: 12,
    hasGarden: true,
    hasDriveway: true,
    hasPool: true,
    hasPrivateGarage: true,
    features: ['Podświetlany basen i leżaki', 'Prywatny garaż + szeroki podjazd', '12 miejsc na kolekcję aut'],
    accentHex: '#d97706',
  },
  {
    id: 'penthouse_sky',
    tier: 7,
    buildingKind: 'apartment',
    district: 'Nowe Miasto · Skyline Tower',
    address: 'ul. Bursztynowa 88 apt. 50',
    roomsCount: 4,
    name: 'Penthouse „Sky Tower 50. Piętro” z Jacuzzi na Dachu',
    shortName: 'Penthouse Sky Tower',
    subtitle: '240 m² na szczycie wieżowca: panorama miasta 360°, taras z jacuzzi i konsjerż 24/7',
    areaSqm: 240,
    rentMonthly: 22000,
    buyPrice: 4500000,
    utilitiesMonthly: 1200,
    garageSlots: 10,
    hasGarden: true,
    hasDriveway: true,
    hasPool: true,
    hasPrivateGarage: true,
    features: ['Taras widokowy z podgrzewanym jacuzzi', 'Prywatna winda z garażu VIP', '10 miejsc na supersamochody'],
    accentHex: '#0ea5e9',
  },
  {
    id: 'penthouse_marina',
    tier: 7,
    buildingKind: 'apartment',
    district: 'Marina Bay (Nabrzeże VIP)',
    address: 'Nabrzeże Królewskie 2 apt. 12',
    roomsCount: 5,
    name: 'Dwupoziomowy Penthouse „Marina Royal” z Pomostem',
    shortName: 'Penthouse Marina Royal',
    subtitle: '290 m² nad samą wodą: prywatny taras basenowy, miejsce na jacht i garaż z windą',
    areaSqm: 290,
    rentMonthly: 28000,
    buyPrice: 5600000,
    utilitiesMonthly: 1450,
    garageSlots: 14,
    hasGarden: true,
    hasDriveway: true,
    hasPool: true,
    hasPrivateGarage: true,
    features: ['Prywatny pomost w Marinie', 'Basen na tarasie dachowym', '14 miejsc w podziemnym garażu'],
    accentHex: '#0284c7',
  },
  {
    id: 'villa_konstancin',
    tier: 8,
    buildingKind: 'villa',
    district: 'Nowe Miasto · Strefa Willowa VIP',
    address: 'ul. Starodrzewna 19',
    roomsCount: 7,
    name: 'Rezydencja Parkowa w Konstancinie z Ochroną VIP',
    shortName: 'Rezydencja Konstancin',
    subtitle: '540 m² wśród starodrzewu: basen wewnętrzny i zewnętrzny, kort tenisowy i dom ochrony',
    areaSqm: 540,
    rentMonthly: 38000,
    buyPrice: 7800000,
    utilitiesMonthly: 1900,
    garageSlots: 18,
    hasGarden: true,
    hasDriveway: true,
    hasPool: true,
    hasPrivateGarage: true,
    features: ['Strefa SPA & basen z przeciwprądem', 'Kort tenisowy i monitoring 24/7', '18 miejsc w podgrzewanym garażu'],
    accentHex: '#10b981',
  },
  {
    id: 'villa_hyper_cliff',
    tier: 9,
    buildingKind: 'villa',
    district: 'Klif Południowy (Aleja Willowa)',
    address: 'ul. Klifowa 1',
    roomsCount: 9,
    name: 'Nowoczesna Mega-Willa „Golden Cliff” z Salonem Podziemnym',
    shortName: 'Mega-Willa Golden Cliff',
    subtitle: '820 m² czystego ultraluksusu: basen infinity, szklana ekspozycja aut w salonie i kino IMAX',
    areaSqm: 820,
    rentMonthly: 75000,
    buyPrice: 16500000,
    utilitiesMonthly: 3400,
    garageSlots: 26,
    hasGarden: true,
    hasDriveway: true,
    hasPool: true,
    hasPrivateGarage: true,
    features: ['Podziemna galeria na 26 aut z windą do salonu', 'Basen Infinity Edge & prywatne SPA', 'Prywatna sala kinowa IMAX i winiarnia'],
    accentHex: '#f59e0b',
  },
  {
    id: 'palace_royal',
    tier: 10,
    buildingKind: 'villa',
    district: 'Aleja Królewska (Południowy Wschód)',
    address: 'al. Królewska 1',
    roomsCount: 14,
    name: 'Królewska Posiadłość & Pałac „Imperial Sovereign” z Helipadem',
    shortName: 'Pałac Królewski VIP',
    subtitle: '1 600 m² absolutnej dominacji: lądowisko dla helikoptera, prywatny klub nocny i hala na 40 aut',
    areaSqm: 1600,
    rentMonthly: 150000,
    buyPrice: 35000000,
    utilitiesMonthly: 6500,
    garageSlots: 40,
    hasGarden: true,
    hasDriveway: true,
    hasPool: true,
    hasPrivateGarage: true,
    features: ['Prywatne lądowisko dla helikoptera (Helipad)', 'Kolekcjonerska hala na 40 hipersamochodów', 'Własny klub nocny, kręgielnia i skarbiec'],
    accentHex: '#eab308',
  },
  // Nowe nieruchomości regionalne (Góry, Centrum, Wsie, Wybrzeże Bałtyku)
  {
    id: 'cottage_gryfow_mtn',
    tier: 3,
    buildingKind: 'house',
    district: 'Góry · Gryfów-Zdrój (DW-721)',
    address: 'ul. Zdrojowa 14, Gryfów-Zdrój',
    roomsCount: 3,
    name: 'Domek Górski w Gryfowie-Zdroju',
    shortName: 'Domek Gryfów-Zdrój',
    subtitle: 'Przytulny 92 m² u podnóża Karkonoszy: drewniana weranda, piec kaflowy i podjazd na 3 auta',
    areaSqm: 92,
    rentMonthly: 3200,
    buyPrice: 540000,
    utilitiesMonthly: 450,
    garageSlots: 3,
    hasGarden: true,
    hasDriveway: true,
    hasPool: false,
    hasPrivateGarage: false,
    features: ['Widok na Karkonosze i Śnieżkę', 'Własny ogródek i weranda', '3 miejsca na podjeździe'],
    accentHex: '#15803d',
  },
  {
    id: 'chalet_zakopane_vip',
    tier: 6,
    buildingKind: 'villa',
    district: 'Tatry · Zakopane-Podhale (DW-721)',
    address: 'ul. Krupówki Górne 7, Zakopane',
    roomsCount: 6,
    name: 'Luksusowy Chalet Górski „Tatry VIP”',
    shortName: 'Chalet Zakopane VIP',
    subtitle: '280 m² z bali modrzewiowych: prywatna sauna, jacuzzi na tarasie z widokiem na Rysy i garaż na 8 aut',
    areaSqm: 280,
    rentMonthly: 12500,
    buyPrice: 2650000,
    utilitiesMonthly: 890,
    garageSlots: 8,
    hasGarden: true,
    hasDriveway: true,
    hasPool: true,
    hasPrivateGarage: true,
    features: ['Panoramiczny widok na Tatry Wschodnie', 'Prywatna sauna i jacuzzi', 'Ogrzewany garaż na 8 aut'],
    accentHex: '#b45309',
  },
  {
    id: 'flat_stary_torun',
    tier: 2,
    buildingKind: 'apartment',
    district: 'Stary Toruń · Rynek (DK-15)',
    address: 'ul. Kopernika 22 m. 4, Stary Toruń',
    roomsCount: 3,
    name: 'Kamienica przy Rynku w Starym Toruniu',
    shortName: 'Kamienica Stary Toruń',
    subtitle: '76 m² w odrestaurowanej gotyckiej kamienicy: wysokie sufity, cegła i parking na dziedzińcu',
    areaSqm: 76,
    rentMonthly: 2900,
    buyPrice: 495000,
    utilitiesMonthly: 420,
    garageSlots: 3,
    hasGarden: false,
    hasDriveway: true,
    hasPool: false,
    hasPrivateGarage: false,
    features: ['Historyczna starówka przy DK-15', 'Wysokie okna i drewniany parkiet', '3 miejsca na podwórku'],
    accentHex: '#dc2626',
  },
  {
    id: 'apt_katowice_south',
    tier: 4,
    buildingKind: 'apartment',
    district: 'Katowice-Południe · Aleja Spodka (DK-15 / S17)',
    address: 'al. Spodka 44 apt. 19, Katowice',
    roomsCount: 4,
    name: 'Apartament Biznesowy „Katowice Tower”',
    shortName: 'Apartament Katowice VIP',
    subtitle: '118 m² w sercu nowoczesnej dzielnicy biznesowej przy S17: klimatyzacja, loggia i hala podziemna',
    areaSqm: 118,
    rentMonthly: 5200,
    buyPrice: 890000,
    utilitiesMonthly: 610,
    garageSlots: 5,
    hasGarden: false,
    hasDriveway: true,
    hasPool: false,
    hasPrivateGarage: true,
    features: ['Bezpośredni zjazd na S17 i DK-15', 'Wideodomofon i Smart Home', '5 miejsc w garażu podziemnym'],
    accentHex: '#0284c7',
  },
  {
    id: 'farm_zlotopolice',
    tier: 3,
    buildingKind: 'house',
    district: 'Wieś Złotopolice · Centralne Pola (DK-15)',
    address: 'Złotopolice 18 (przy DK-15)',
    roomsCount: 4,
    name: 'Gospodarstwo & Dworek Wiejski „Złotopolice”',
    shortName: 'Dworek Złotopolice',
    subtitle: '175 m² wśród złotych łanów zbóż i rzepaku: duża działka, sad owocowy i wiata na maszyny i auta',
    areaSqm: 175,
    rentMonthly: 3600,
    buyPrice: 680000,
    utilitiesMonthly: 480,
    garageSlots: 6,
    hasGarden: true,
    hasDriveway: true,
    hasPool: false,
    hasPrivateGarage: true,
    features: ['Ogromna działka wśród pól uprawnych', 'Blisko zjazdu na Autostradę A1', '6 miejsc pod zadaszoną wiatą'],
    accentHex: '#ca8a04',
  },
  {
    id: 'cottage_sosnowa',
    tier: 2,
    buildingKind: 'house',
    district: 'Wieś Sosnowa · Lasy Sosnowe (DW-400)',
    address: 'ul. Leśna 9, Wieś Sosnowa',
    roomsCount: 3,
    name: 'Leśniczówka & Dom pod Lasem „Sosnowa”',
    shortName: 'Dom Wieś Sosnowa',
    subtitle: '108 m² w ciszy gęstego boru sosnowego: taras z kominkiem, drewutnia i droga gruntowa do lasu',
    areaSqm: 108,
    rentMonthly: 2400,
    buyPrice: 420000,
    utilitiesMonthly: 360,
    garageSlots: 4,
    hasGarden: true,
    hasDriveway: true,
    hasPool: false,
    hasPrivateGarage: false,
    features: ['Otoczenie głębokiego lasu sosnowego', 'Dyskretny dojazd przy DW-400', '4 miejsca przed domem'],
    accentHex: '#059669',
  },
  {
    id: 'villa_ustka_sea',
    tier: 7,
    buildingKind: 'villa',
    district: 'Wybrzeże Bałtyku · Ustka-Morska (DW-214)',
    address: 'al. Nadmorska 12, Ustka-Morska',
    roomsCount: 6,
    name: 'Willa Nadmorska „Bałtyk Breeze” przy Plaży',
    shortName: 'Willa Ustka-Morska',
    subtitle: '310 m² przy samej promenadzie nadmorskiej i molo: basen, widok na fale Bałtyku i garaż na 10 aut',
    areaSqm: 310,
    rentMonthly: 18500,
    buyPrice: 3900000,
    utilitiesMonthly: 1150,
    garageSlots: 10,
    hasGarden: true,
    hasDriveway: true,
    hasPool: true,
    hasPrivateGarage: true,
    features: ['50 metrów od złotej plaży i molo', 'Taras z widokiem na Morze Bałtyckie', '10 miejsc w garażu nadmorskim'],
    accentHex: '#0ea5e9',
  },
  {
    id: 'house_hel_peninsula',
    tier: 5,
    buildingKind: 'house',
    district: 'Wybrzeże · Półwysep Hel-Bursztyn (DW-214 / DK-58)',
    address: 'ul. Latarników 3, Hel-Bursztyn',
    roomsCount: 4,
    name: 'Dom Rybacki Premium „Hel-Bursztyn”',
    shortName: 'Dom Hel-Bursztyn',
    subtitle: '148 m² na skraju półwyspu blisko Latarni Morskiej: taras wśród wydm i miejsce na kolekcję aut',
    areaSqm: 148,
    rentMonthly: 6900,
    buyPrice: 1290000,
    utilitiesMonthly: 650,
    garageSlots: 6,
    hasGarden: true,
    hasDriveway: true,
    hasPool: false,
    hasPrivateGarage: true,
    features: ['Sąsiedztwo Latarni Morskiej Hel', 'Prywatne zejście nad Zatokę i wydmy', '6 miejsc na podjeździe'],
    accentHex: '#0284c7',
  },
];

export const DEFAULT_PROPERTY_ID: PropertyId = 'dirty_old_block';

export function getPropertyById(id?: string | null): PropertySpec {
  return PROPERTIES_CATALOG.find((p) => p.id === id) ?? PROPERTIES_CATALOG[0];
}

export interface MovingFeeBreakdown {
  totalFee: number;
  baseFee: number;
  cargoFee: number;
  vehiclesFee: number;
  fridgeCount: number;
  stashCount: number;
  carsCount: number;
  bikesCount: number;
}

export function calculateMovingFee(
  state: {
    adulthoodHousing?: { livingStatus?: string };
    realEstate?: { propertyId?: string };
    fridgeItems?: unknown[];
    underBedGear?: unknown[];
    underBedCash?: number;
    tableCash?: number;
    ownedCars?: Array<{ confiscatedByPolice?: boolean }>;
    ownedBikes?: unknown[];
  },
  toPropertyId: PropertyId | 'parents_home'
): MovingFeeBreakdown {
  const fridgeCount = Array.isArray(state.fridgeItems) ? state.fridgeItems.length : 0;
  const gearCount = Array.isArray(state.underBedGear) ? state.underBedGear.length : 0;
  const hasCashStash = (state.underBedCash || 0) > 0 || (state.tableCash || 0) > 0;
  const stashCount = gearCount + (hasCashStash ? 1 : 0);
  const carsCount = Array.isArray(state.ownedCars)
    ? state.ownedCars.filter((c) => !c?.confiscatedByPolice).length
    : 0;
  const bikesCount = Array.isArray(state.ownedBikes) ? state.ownedBikes.length : 0;

  if (toPropertyId === 'parents_home') {
    return {
      totalFee: 0,
      baseFee: 0,
      cargoFee: 0,
      vehiclesFee: 0,
      fridgeCount,
      stashCount,
      carsCount,
      bikesCount,
    };
  }

  const fromStatus = state.adulthoodHousing?.livingStatus;
  if (fromStatus === 'homeless' && fridgeCount === 0 && stashCount === 0 && carsCount === 0 && bikesCount === 0) {
    return {
      totalFee: 0,
      baseFee: 0,
      cargoFee: 0,
      vehiclesFee: 0,
      fridgeCount,
      stashCount,
      carsCount,
      bikesCount,
    };
  }

  const targetProp = getPropertyById(toPropertyId);
  const baseFee = fromStatus === 'homeless' ? 0 : 250 + Math.min(450, targetProp.tier * 45);
  const cargoFee = Math.min(500, fridgeCount * 15 + gearCount * 35 + (hasCashStash ? 70 : 0));
  const vehiclesFee = Math.min(1600, carsCount * 160 + bikesCount * 50);
  const totalFee = Math.round((baseFee + cargoFee + vehiclesFee) / 10) * 10;

  return {
    totalFee,
    baseFee,
    cargoFee,
    vehiclesFee,
    fridgeCount,
    stashCount,
    carsCount,
    bikesCount,
  };
}

export const MAX_BACKPACK_CAPACITY = 25;
export const MAX_FRIDGE_CAPACITY = 60;
export const MAX_UNDER_BED_GEAR_CAPACITY = 20;

export interface InventoryCategorySpec {
  id: 'all' | InventoryCategory;
  label: string;
  icon: string;
}

export const INVENTORY_CATEGORIES: InventoryCategorySpec[] = [
  { id: 'all', label: 'Wszystkie', icon: '🎒' },
  { id: 'alcohol', label: 'Alkohol', icon: '🍺' },
  { id: 'drinks', label: 'Napoje i Kawa', icon: '🥤' },
  { id: 'food', label: 'Jedzenie', icon: '🌭' },
  { id: 'stimulants', label: 'Używki', icon: '🚬' },
  { id: 'medicine', label: 'Leki i Apteka', icon: '💊' },
  { id: 'militaria', label: 'Militaria / Wyposażenie', icon: '🪖' },
];

export interface ZabkaItemSpec {
  id: string;
  name: string;
  price: number;
  category: InventoryCategory;
  icon: string;
  requiresAdult: boolean;
  isAlcohol: boolean;
  isTobacco?: boolean;
  isVape?: boolean;
  isPack?: boolean;
  packSize?: number;
  actionVerb: 'Wypij' | 'Zjedz' | 'Zapal' | 'Załóż' | 'Wyposaż' | 'Użyj';
  effectSummary: string;
  intoxDelta: number;
  soberBoostMinutes?: number;
  energyDelta: number;
  restDelta: number;
  stressDelta: number;
  consumableId?: ConsumableItemId;
  description: string;
  militariaSlot?: MilitariaSlot;
  stealthBonus?: number;
  lockpickBonus?: number;
  intimidationBonus?: number;
  isLethalFirearm?: boolean;
  isDarknetOnly?: boolean;
  caliberLabel?: string;
}

export const ZABKA_ITEMS: ZabkaItemSpec[] = [
  // ========================
  // 🍺 ALKOHOL (18+)
  // ========================
  {
    id: 'beer_light',
    name: 'Piwo Jasne 0,5l',
    price: 6,
    category: 'alcohol',
    icon: '🍺',
    requiresAdult: true,
    isAlcohol: true,
    actionVerb: 'Wypij',
    effectSummary: 'Podnosi stan upojenia i rozluźnia',
    intoxDelta: 18,
    energyDelta: -2,
    restDelta: -2,
    stressDelta: -10,
    description: 'Klasyczny jasny lager 0,5l — lekko rozluźnia i podnosi stan upojenia.',
  },
  {
    id: 'beer_craft',
    name: 'Piwo Kraftowe 0,5l',
    price: 12,
    category: 'alcohol',
    icon: '🍻',
    requiresAdult: true,
    isAlcohol: true,
    actionVerb: 'Wypij',
    effectSummary: 'Wyraźnie podnosi stan upojenia i zbija stres',
    intoxDelta: 26,
    energyDelta: -3,
    restDelta: -4,
    stressDelta: -14,
    description: 'Mocne rzemieślnicze IPA 0,5l — wyraźnie rozluźnia, nie prowadź po nim auta!',
  },
  {
    id: 'vodka_pure',
    name: 'Wódka Czysta 0,5l',
    price: 34,
    category: 'alcohol',
    icon: '🍸',
    requiresAdult: true,
    isAlcohol: true,
    actionVerb: 'Wypij',
    effectSummary: 'Silne upojenie i natychmiastowy spadek stresu',
    intoxDelta: 52,
    energyDelta: -8,
    restDelta: -10,
    stressDelta: -22,
    description: 'Mocny trunek 40% — błyskawicznie podnosi stan upojenia, zakaz jazdy autem!',
  },
  {
    id: 'whisky_07',
    name: 'Whisky 0,7l',
    price: 79,
    category: 'alcohol',
    icon: '🥃',
    requiresAdult: true,
    isAlcohol: true,
    actionVerb: 'Wypij',
    effectSummary: 'Wysokie upojenie i głęboki relaks',
    intoxDelta: 65,
    energyDelta: -10,
    restDelta: -12,
    stressDelta: -26,
    description: 'Dojrzewająca whisky 0,7l — bardzo silny wpływ na upojenie i koordynację.',
  },

  // ========================
  // 🥤 NAPOJE I KAWA
  // ========================
  {
    id: 'energol',
    name: 'Energol 500 ml',
    price: 9,
    category: 'drinks',
    icon: '⚡',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Wypij',
    effectSummary: '+22% punktów wypoczęcia (maks. 3/dobę)',
    intoxDelta: 0,
    energyDelta: 15,
    restDelta: 22,
    stressDelta: 4,
    consumableId: 'energol',
    description: 'Dodaje +22% wypoczęcia i +15 energii (limit dzienny: 3 puszki).',
  },
  {
    id: 'coffee',
    name: 'Kawa na wynos',
    price: 11,
    category: 'drinks',
    icon: '☕',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Wypij',
    effectSummary: '+15% punktów wypoczęcia i orzeźwienie',
    intoxDelta: -8,
    energyDelta: 14,
    restDelta: 15,
    stressDelta: 1,
    consumableId: 'coffee',
    description: 'Gorąca kawa z ekspresu (+15% wypoczęcia, lekko wspomaga trzeźwienie).',
  },
  {
    id: 'espresso',
    name: 'Podwójne Espresso',
    price: 15,
    category: 'drinks',
    icon: '🫖',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Wypij',
    effectSummary: '+20% punktów wypoczęcia i szybkie pobudzenie',
    intoxDelta: -12,
    energyDelta: 16,
    restDelta: 20,
    stressDelta: 2,
    consumableId: 'espresso',
    description: 'Skoncentrowana kofeina (+20% wypoczęcia, zauważalnie trzeźwi).',
  },
  {
    id: 'water_still',
    name: 'Woda niegazowana',
    price: 4,
    category: 'drinks',
    icon: '💧',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Wypij',
    effectSummary: 'Nawadnia i przyspiesza trzeźwienie',
    intoxDelta: -18,
    soberBoostMinutes: 180,
    energyDelta: 6,
    restDelta: 4,
    stressDelta: -2,
    description: 'Regeneruje nawodnienie i przyspiesza naturalne trzeźwienie.',
  },
  {
    id: 'water_sparkling',
    name: 'Woda gazowana',
    price: 4.5,
    category: 'drinks',
    icon: '🫧',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Wypij',
    effectSummary: 'Orzeźwia i przyspiesza trzeźwienie',
    intoxDelta: -18,
    soberBoostMinutes: 180,
    energyDelta: 6,
    restDelta: 4,
    stressDelta: -2,
    description: 'Musujące orzeźwienie — wspomaga nawodnienie i szybsze trzeźwienie.',
  },
  {
    id: 'juice_orange',
    name: 'Sok pomarańczowy',
    price: 7,
    category: 'drinks',
    icon: '🍊',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Wypij',
    effectSummary: 'Witaminy, nastrój i szybsze trzeźwienie',
    intoxDelta: -14,
    soberBoostMinutes: 140,
    energyDelta: 10,
    restDelta: 6,
    stressDelta: -4,
    description: 'Świeży sok 100% — poprawia samopoczucie i przyspiesza trzeźwienie.',
  },
  {
    id: 'juice_apple',
    name: 'Sok jabłkowy',
    price: 6.5,
    category: 'drinks',
    icon: '🍏',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Wypij',
    effectSummary: 'Nawodnienie i przyspieszone trzeźwienie',
    intoxDelta: -14,
    soberBoostMinutes: 140,
    energyDelta: 9,
    restDelta: 6,
    stressDelta: -4,
    description: 'Naturalny sok tłoczony — lekko pobudza i pomaga szybciej wytrzeźwieć.',
  },

  // ========================
  // 🌭 JEDZENIE
  // ========================
  {
    id: 'hotdog',
    name: 'Hot-Dog z Żabki',
    price: 9,
    category: 'food',
    icon: '🌭',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+14% wypoczęcia, +15 energii, łagodzi alkohol',
    intoxDelta: -8,
    energyDelta: 15,
    restDelta: 14,
    stressDelta: -5,
    description: 'Ciepły klasyk z sosami — poprawia nastrój i łagodzi skutki alkoholu.',
  },
  {
    id: 'panini',
    name: 'Panini',
    price: 14,
    category: 'food',
    icon: '🥪',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+16% wypoczęcia, +18 energii',
    intoxDelta: -10,
    energyDelta: 18,
    restDelta: 16,
    stressDelta: -6,
    description: 'Zapieczona kanapka na ciepło z serem i kurczakiem.',
  },
  {
    id: 'kebab',
    name: 'Kebab',
    price: 26,
    category: 'food',
    icon: '🥙',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+25% wypoczęcia, +28 energii, mocno łagodzi alkohol',
    intoxDelta: -18,
    energyDelta: 28,
    restDelta: 25,
    stressDelta: -10,
    description: 'Syty posiłek — największa regeneracja sił i wyraźne osłabienie upojenia.',
  },
  {
    id: 'pizza',
    name: 'Pizza',
    price: 28,
    category: 'food',
    icon: '🍕',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+24% wypoczęcia, -12 stresu, łagodzi alkohol',
    intoxDelta: -16,
    energyDelta: 26,
    restDelta: 24,
    stressDelta: -12,
    description: 'Gorąca pizza prosto z pieca — solidna porcja energii i spadek stresu.',
  },
  {
    id: 'chips',
    name: 'Chipsy',
    price: 8,
    category: 'food',
    icon: '🍟',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+10% wypoczęcia i szybka przekąska',
    intoxDelta: -5,
    energyDelta: 10,
    restDelta: 10,
    stressDelta: -6,
    description: 'Chrupiące ziemniaczane chipsy — poprawiają nastrój na szybko.',
  },

  // ========================
  // 🚬 UŻYWKI (18+)
  // ========================
  {
    id: 'cigarettes_classic',
    name: 'Papierosy Klasyczne',
    price: 20,
    category: 'stimulants',
    icon: '🚬',
    requiresAdult: true,
    isAlcohol: false,
    isTobacco: true,
    isPack: true,
    packSize: 20,
    actionVerb: 'Zapal',
    effectSummary: 'Paczka 20 szt. · wyraźnie obniża stres',
    intoxDelta: 0,
    energyDelta: -1,
    restDelta: 2,
    stressDelta: -16,
    description: 'Klasyczna paczka 20 papierosów. Zapalenie obniża stres i puszcza dymek w „Na żywo”.',
  },
  {
    id: 'vape_ecig',
    name: 'E-papieros',
    price: 32,
    category: 'stimulants',
    icon: '💨',
    requiresAdult: true,
    isAlcohol: false,
    isTobacco: true,
    isVape: true,
    isPack: true,
    packSize: 20,
    actionVerb: 'Zapal',
    effectSummary: '20 sesji · szybkie obniżenie stresu',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 2,
    stressDelta: -14,
    description: 'Kompaktowy e-papieros (20/20 sesji) — obniża napięcie w dowolnym miejscu.',
  },
];

export interface GasStationAlcoholOffer {
  id: string;
  zabkaItemId: string;
  name: string;
  price: number;
  icon: string;
  effectSummary: string;
  intoxDelta: number;
  description: string;
}

export const GAS_STATION_ALCOHOL_ITEMS: GasStationAlcoholOffer[] = [
  {
    id: 'gas_beer_light',
    zabkaItemId: 'beer_light',
    name: 'Piwo Jasne 0,5l',
    price: 6.5,
    icon: '🍺',
    effectSummary: 'Półka 24/7 · +18% upojenia, -10 stresu',
    intoxDelta: 18,
    description: 'Schłodzone piwo jasne 0,5l z lodówki stacji paliw (18+). Wypicie przed jazdą grozi utratą Kat. B!',
  },
  {
    id: 'gas_beer_craft',
    zabkaItemId: 'beer_craft',
    name: 'Piwo Kraftowe 0,5l',
    price: 11.0,
    icon: '🍻',
    effectSummary: 'Półka 24/7 · +26% upojenia, -14 stresu',
    intoxDelta: 26,
    description: 'Rzemieślnicze piwo kraftowe 0,5l ze stacji 24/7 (18+). Nie wsiadaj po nim za kierownicę!',
  },
  {
    id: 'gas_vodka_pure',
    zabkaItemId: 'vodka_pure',
    name: 'Wódka Czysta 0,5l',
    price: 38.0,
    icon: '🍸',
    effectSummary: 'Półka 24/7 · +52% upojenia, -22 stresu',
    intoxDelta: 52,
    description: 'Wódka Czysta 0,5l (40%) dostępna całą dobę na stacji (18+). Możesz schować do Ekwipunku lub Lodówki.',
  },
  {
    id: 'gas_whisky_07',
    zabkaItemId: 'whisky_07',
    name: 'Whisky 0,7l',
    price: 89.0,
    icon: '🥃',
    effectSummary: 'Półka 24/7 · +65% upojenia, -26 stresu',
    intoxDelta: 65,
    description: 'Szkocka Whisky 0,7l z całodobowej półki stacji paliw (18+). Bardzo silne upojenie alkoholowe.',
  },
];

export const MILITARIA_ITEMS: ZabkaItemSpec[] = [
  // ================================================================
  // DZIAŁ 1: 🧤 RĘKAWICZKI TAKTYCZNE I ROBOCZE (5 modeli)
  // ================================================================
  {
    id: 'gloves_nitrile',
    name: 'Rękawiczki nitrylowe czarne (10-pak)',
    price: 35,
    category: 'militaria',
    militariaSlot: 'gloves',
    icon: '🧤',
    requiresAdult: true,
    isAlcohol: false,
    isPack: true,
    packSize: 10,
    actionVerb: 'Załóż',
    effectSummary: 'Brak odcisków palców (-18% szansy na wykrycie po włamaniu, +8% precyzji wytrychu)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    stealthBonus: 0.18,
    lockpickBonus: 0.08,
    description: 'Czarne jednorazowe rękawiczki nitrylowe (10 par). Chronią przed zostawieniem odcisków palców na klamce i stacyjce.',
  },
  {
    id: 'gloves_work',
    name: 'Rękawiczki robocze powlekane',
    price: 55,
    category: 'militaria',
    militariaSlot: 'gloves',
    icon: '🧤',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Załóż',
    effectSummary: 'Brak odcisków palców (-22% szansy na wykrycie, +12% precyzji przy zamkach i zapięciach)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    stealthBonus: 0.22,
    lockpickBonus: 0.12,
    description: 'Wytrzymałe rękawice powlekane gumą antypoślizgową — pewny chwyt łomu i nożyc do zapięć rowerowych.',
  },
  {
    id: 'gloves_mechanix',
    name: 'Rękawiczki taktyczne Mechanix',
    price: 140,
    category: 'militaria',
    militariaSlot: 'gloves',
    icon: '🧤',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Załóż',
    effectSummary: 'Taktyczny chwyt (-30% szansy na wykrycie, +18% precyzji otwierania zamków)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    stealthBonus: 0.3,
    lockpickBonus: 0.18,
    description: 'Profesjonalne rękawice taktyczne Mechanix — zero śladów daktyloskopijnych i wysoka czułość palców przy wytrychu.',
  },
  {
    id: 'gloves_leather',
    name: 'Rękawiczki skórzane czarne',
    price: 190,
    category: 'militaria',
    militariaSlot: 'gloves',
    icon: '🧤',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Załóż',
    effectSummary: 'Dyskretne i eleganckie (-34% szansy na wykrycie, +20% precyzji zamków)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    stealthBonus: 0.34,
    lockpickBonus: 0.2,
    description: 'Dopasowane rękawiczki z miękkiej czarnej skóry — nie budzą podejrzeń na ulicy i nie zostawiają żadnych odcisków.',
  },
  {
    id: 'gloves_kevlar',
    name: 'Rękawiczki kevlarowe wzmacniane',
    price: 280,
    category: 'militaria',
    militariaSlot: 'gloves',
    icon: '🧤',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Załóż',
    effectSummary: 'Najwyższa ochrona (-40% szansy na wykrycie, +25% precyzji zamków i przecinania zapięć)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    stealthBonus: 0.4,
    lockpickBonus: 0.25,
    description: 'Wzmocnione włóknem kevlarowym rękawice operacyjne — maksymalny bonus do włamań oraz całkowity brak śladów DNA/odcisków.',
  },

  // ================================================================
  // DZIAŁ 2: 🥷 KOMINIARKI I MASKOWANIE (4 modele)
  // ================================================================
  {
    id: 'balaclava_cotton_1h',
    name: 'Kominiarka bawełniana czarna (1 otwór)',
    price: 45,
    category: 'militaria',
    militariaSlot: 'balaclava',
    icon: '🥷',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Załóż',
    effectSummary: 'Ukrywa twarz przed kamerami CCTV i świadkami (-45% ryzyka rozpoznania; uwaga na patrole w dzień!)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    stealthBonus: 0.45,
    description: 'Klasyczna czarna kominiarka z jednym wycięciem na oczy. Zasłania twarz podczas kradzieży i rozbojów.',
  },
  {
    id: 'balaclava_thermo_3h',
    name: 'Kominiarka termoaktywna (3 otwory)',
    price: 75,
    category: 'militaria',
    militariaSlot: 'balaclava',
    icon: '🥷',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Załóż',
    effectSummary: 'Maskowanie twarzy (-52% ryzyka rozpoznania na monitoringu i podczas rozboju)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    stealthBonus: 0.52,
    description: 'Oddychająca kominiarka taktyczna z 3 otworami — skutecznie uniemożliwia rozpoznanie rysów twarzy.',
  },
  {
    id: 'balaclava_neck_gaiter',
    name: 'Komin taktyczny / Chusta wielofunkcyjna',
    price: 65,
    category: 'militaria',
    militariaSlot: 'balaclava',
    icon: '🥷',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Załóż',
    effectSummary: 'Szybkie zasłonięcie dolnej części twarzy (-38% ryzyka rozpoznania, mniejsza widoczność w dzień)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    stealthBonus: 0.38,
    description: 'Taktyczny komin naciągany na nos — pozwala błyskawicznie zasłonić twarz przed kamerą lub świadkiem.',
  },
  {
    id: 'balaclava_neoprene_skull',
    name: 'Kominiarka neoprenowa z czaszką',
    price: 110,
    category: 'militaria',
    militariaSlot: 'balaclava',
    icon: '🥷',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Załóż',
    effectSummary: 'Pełne maskowanie + efekt zastraszenia (-60% ryzyka rozpoznania, +5% skuteczności rozboju)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    stealthBonus: 0.6,
    intimidationBonus: 0.05,
    description: 'Gruba maska neoprenowa z nadrukiem czaszki — całkowicie blokuje identyfikację twarzy i budzi strach przy rozboju.',
  },

  // ================================================================
  // DZIAŁ 3: 🔪 NOŻE TAKTYCZNE I SCYZORYKI (4 modele)
  // ================================================================
  {
    id: 'knife_swiss',
    name: 'Scyzoryk wielofunkcyjny',
    price: 90,
    category: 'militaria',
    militariaSlot: 'knife',
    icon: '🔪',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Wyposaż',
    effectSummary: 'Narzędzie pomocnicze (+10% do przecinania linek, 85% skuteczności zastraszenia przy rozboju)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    lockpickBonus: 0.1,
    intimidationBonus: 0.85,
    description: 'Rozkładany scyzoryk ze stalowym ostrzem i kombinerkami — przydatny przy zapięciach i jako narzędzie zastraszenia.',
  },
  {
    id: 'knife_folder_edc',
    name: 'Nóż składany typu folder (EDC)',
    price: 160,
    category: 'militaria',
    militariaSlot: 'knife',
    icon: '🔪',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Wyposaż',
    effectSummary: 'Szybkie otwarcie jedną ręką (88% skuteczności zastraszenia rowerzysty podczas rozboju)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    lockpickBonus: 0.12,
    intimidationBonus: 0.88,
    description: 'Czarny nóż składany EDC z blokadą Liner-Lock. Wyposażenie umożliwia dokonanie rozboju na rowerzyście.',
  },
  {
    id: 'knife_balisong',
    name: 'Nóż motylkowy (Balisong)',
    price: 220,
    category: 'militaria',
    militariaSlot: 'knife',
    icon: '🔪',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Wyposaż',
    effectSummary: 'Efektowne i groźne ostrze (90% skuteczności zastraszenia przy kradzieży z rozbojem)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    intimidationBonus: 0.9,
    description: 'Stalowy nóż motylkowy Balisong — błyskawiczny pokaz ostrza paraliżuje ofiarę podczas zaboru roweru.',
  },
  {
    id: 'knife_tactical_fixed',
    name: 'Nóż taktyczny z głownią stałą',
    price: 290,
    category: 'militaria',
    militariaSlot: 'knife',
    icon: '🔪',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Wyposaż',
    effectSummary: 'Ciężkie ostrze wojskowe (92% skuteczności zastraszenia przy rozboju + szybkie cięcie zapięć)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    lockpickBonus: 0.15,
    intimidationBonus: 0.92,
    description: 'Masywny nóż bojowy w kaburze — bardzo wysoka skuteczność zastraszenia, ale stanowi obciążający dowód przy kontroli!',
  },

  // ================================================================
  // DZIAŁ 4: 🔫 PISTOLETY GAZOWE I OBRONNE (BEZ ZEZWOLENIA 18+) (4 pozycje)
  // ================================================================
  {
    id: 'pistol_gas_compact',
    name: 'Pistolet gazowy kompaktowy (na pieprz / gaz CS)',
    price: 450,
    category: 'militaria',
    militariaSlot: 'gas_pistol',
    icon: '🔫',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Wyposaż',
    effectSummary: 'Miotacz gazu pieprzowego w kształcie broni (91% skuteczności zastraszenia przy rozboju)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    intimidationBonus: 0.91,
    description: 'Kompaktowy pistolet obronny rozpylający chmurę gazu pieprzowego/CS — pozwala zastraszyć cel z dystansu.',
  },
  {
    id: 'pistol_revolver_magnum',
    name: 'Rewolwer gazowy Magnum 9mm',
    price: 690,
    category: 'militaria',
    militariaSlot: 'gas_pistol',
    icon: '🔫',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Wyposaż',
    effectSummary: 'Ciężki metalowy rewolwer hukowo-gazowy (94% skuteczności zastraszenia przy rozboju)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    intimidationBonus: 0.94,
    description: 'Metalowy rewolwer 9mm R.K. na naboje gazowe i hukowe — z bliska nie do odróżnienia od ostrej broni palnej.',
  },
  {
    id: 'pistol_glock17_pak',
    name: 'Replika gazowa Glock 17 (9mm P.A.K. / Gaz)',
    price: 780,
    category: 'militaria',
    militariaSlot: 'gas_pistol',
    icon: '🔫',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Wyposaż',
    effectSummary: 'Realistyczna replika 1:1 (95% skuteczności zastraszenia podczas rozboju na rowerzyście)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    intimidationBonus: 0.95,
    description: 'Wierna replika gazowo-hukowa Glock 17 z ruchomym zamkiem — maksymalna skuteczność zastraszenia, lecz surowa ocena w mSĄD!',
  },
  {
    id: 'ammo_gas_cartridge',
    name: 'Zapasowy nabój / gaz pieprzowy do pistoletu',
    price: 65,
    category: 'militaria',
    militariaSlot: 'ammo',
    icon: '🧨',
    requiresAdult: true,
    isAlcohol: false,
    isPack: true,
    packSize: 10,
    actionVerb: 'Użyj',
    effectSummary: '10 nabojów 9mm P.A.K. z gazem pieprzowym PV (+3% skuteczności pistoletu gazowego)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    intimidationBonus: 0.03,
    description: 'Zestaw 10 wkładów gazowo-pieprzowych do pistoletów i rewolwerów gazowych z działu Militaria.',
  },
  {
    id: 'pepper_spray_hand',
    name: 'Ręczny gaz pieprzowy obronny (50 ml, 18+)',
    price: 89,
    category: 'militaria',
    militariaSlot: 'ammo',
    icon: '🧴',
    requiresAdult: true,
    isAlcohol: false,
    actionVerb: 'Wyposaż',
    effectSummary: 'Samoobrona nocą: możesz użyć przy napadzie (może odpędzić napastników lub ich rozzłościć)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    intimidationBonus: 0.25,
    description: 'Kieszonkowy miotacz gazu pieprzowego w żelu. Przydatny w ciemnych zaułkach — potrafi odstraszyć rabusia, lecz wobec uzbrojonej grupy może sprowokować agresję.',
  },
];

// ============================================================================
// 🧅 ANONIMOWY CZARNY RYNEK (.ONION) — PRAWDZIWA BROŃ PALNA (WYŁĄCZNIE DARKNET)
// ============================================================================

export const DARKNET_FIREARM_ITEMS: ZabkaItemSpec[] = [
  {
    id: 'gun_makarov_pm',
    name: 'Pistolet Makarow PM 9×18 (Zatarty nr)',
    price: 4800,
    category: 'militaria',
    militariaSlot: 'lethal_firearm',
    icon: '🔫',
    requiresAdult: false,
    isAlcohol: false,
    isLethalFirearm: true,
    isDarknetOnly: true,
    caliberLabel: '9×18mm Makarow · 8 nb.',
    actionVerb: 'Wyposaż',
    effectSummary: 'Ostra broń palna (96% zastraszenia + możliwość zastrzelenia podczas napadu lub kradzieży auta)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    intimidationBonus: 0.96,
    description: 'Stalowy pistolet bojowy ze zeszlifowanym numerem seryjnym. Dostępny wyłącznie anonimowo w sieci .onion.',
  },
  {
    id: 'gun_revolver_357',
    name: 'Rewolwer .357 Magnum (Krótka lufa)',
    price: 6500,
    category: 'militaria',
    militariaSlot: 'lethal_firearm',
    icon: '🔫',
    requiresAdult: false,
    isAlcohol: false,
    isLethalFirearm: true,
    isDarknetOnly: true,
    caliberLabel: '.357 Magnum · 6 nb.',
    actionVerb: 'Wyposaż',
    effectSummary: 'Ciężka ostra broń palna bez łusek na miejscu zdarzenia (97% zastraszenia + możliwość zabójstwa)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    intimidationBonus: 0.97,
    description: 'Niezawodny bębenkowy .357 Magnum. Po strzale nie zostawia łusek na asfalcie ani w sklepie.',
  },
  {
    id: 'gun_glock19_illegal',
    name: 'Pistolet Glock 19 Gen5 (9×19mm Parabellum)',
    price: 7900,
    category: 'militaria',
    militariaSlot: 'lethal_firearm',
    icon: '🔫',
    requiresAdult: false,
    isAlcohol: false,
    isLethalFirearm: true,
    isDarknetOnly: true,
    caliberLabel: '9×19mm Parabellum · 15 nb.',
    actionVerb: 'Wyposaż',
    effectSummary: 'Nowoczesna ostra broń palna z magazynkiem 15 szt. (98% zastraszenia + możliwość zabójstwa)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    intimidationBonus: 0.98,
    description: 'Nielegalny Glock 19 z podziemia — błyskawiczna reakcja, maksymalna siła zastraszenia i pełna skuteczność śmiertelna.',
  },
  {
    id: 'gun_sawed_off_12g',
    name: 'Obrzyn Dubeltówka 12/70 (Skrócona)',
    price: 9400,
    category: 'militaria',
    militariaSlot: 'lethal_firearm',
    icon: '🔫',
    requiresAdult: false,
    isAlcohol: false,
    isLethalFirearm: true,
    isDarknetOnly: true,
    caliberLabel: '12/70 Śrut · 2 lufy',
    actionVerb: 'Wyposaż',
    effectSummary: 'Brutalna siła rażenia z bliskiego dystansu (99% zastraszenia + natychmiastowe zabójstwo)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    intimidationBonus: 0.99,
    description: 'Skrócona strzelba gładkolufowa — jeden widok lufy paraliżuje każdą ofiarę przy kasie lub za kierownicą.',
  },
  {
    id: 'gun_skorpion_vz61',
    name: 'Pistolet maszynowy Škorpion vz. 61',
    price: 13500,
    category: 'militaria',
    militariaSlot: 'lethal_firearm',
    icon: '🔫',
    requiresAdult: false,
    isAlcohol: false,
    isLethalFirearm: true,
    isDarknetOnly: true,
    caliberLabel: '7.65×17mm Auto · 20 nb.',
    actionVerb: 'Wyposaż',
    effectSummary: 'Broń samoczynna z czarnego rynku (99% zastraszenia + najwyższy priorytet pościgu)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    intimidationBonus: 0.99,
    description: 'Kompaktowy pistolet maszynowy ze składaną kolbą. Ekstremalnie niebezpieczna broń z anonimowego zrzutu .onion.',
  },
  {
    id: 'ammo_live_9mm',
    name: 'Amunicja ostra 9mm / .357 (Paczka 20 szt.)',
    price: 480,
    category: 'militaria',
    militariaSlot: 'ammo',
    icon: '🧨',
    requiresAdult: false,
    isAlcohol: false,
    isPack: true,
    packSize: 20,
    isDarknetOnly: true,
    caliberLabel: 'Ostra amunicja · 20 szt.',
    actionVerb: 'Użyj',
    effectSummary: '20 sztuk ostrej amunicji do broni palnej z czarnego rynku (.onion)',
    intoxDelta: 0,
    energyDelta: 0,
    restDelta: 0,
    stressDelta: 0,
    intimidationBonus: 0.02,
    description: 'Zapasowy komplet ostrej amunicji bez dokumentów i rejestracji.',
  },
];

// ============================================================================
// 🚲 SKLEP ROWEROWY — KATALOG ROWERÓW (OD NAJTAŃSZEGO DO NAJDROŻSZEGO)
// ============================================================================

export const BIKE_SHOP_CATALOG: BikeSpec[] = [
  {
    id: 'bike_city_classic',
    name: 'Rower Miejski Klasyczny (Używany składak)',
    categoryLabel: 'Miejski / Budżetowy',
    price: 450,
    speedKmh: 18,
    isElectric: false,
    workRestCostPct: 18,
    frameColor: '#3b82f6',
    accentColor: '#93c5fd',
    description: 'Prosty, tani rower na dojazdy do pracy i po osiedlu (0 zł za paliwo i OC, brak wymogu Kat. B).',
  },
  {
    id: 'bike_trekking_cross',
    name: 'Rower Trekkingowy Cross 28"',
    categoryLabel: 'Trekking / Cross',
    price: 1350,
    speedKmh: 24,
    isElectric: false,
    workRestCostPct: 16,
    frameColor: '#059669',
    accentColor: '#6ee7b7',
    description: 'Uniwersalny rower z przerzutkami Shimano i bagażnikiem — lekko toczy się po asfalcie i ścieżkach.',
  },
  {
    id: 'bike_mtb_hardtail',
    name: 'Rower Górski MTB Hardtail 29"',
    categoryLabel: 'Górski MTB',
    price: 2600,
    speedKmh: 28,
    isElectric: false,
    workRestCostPct: 15,
    frameColor: '#dc2626',
    accentColor: '#fca5a5',
    description: 'Solidny góral na kołach 29 cali z przednim amortyzatorem i hamulcami tarczowymi.',
  },
  {
    id: 'bike_road_aero',
    name: 'Rower Szosowy Kolarski Aero',
    categoryLabel: 'Szosa / Kolarski',
    price: 4900,
    speedKmh: 36,
    isElectric: false,
    workRestCostPct: 14,
    frameColor: '#f59e0b',
    accentColor: '#fde68a',
    description: 'Ultralekka szosówka z barankiem — bardzo wysoka prędkość przelotowa na miejskich ulicach.',
  },
  {
    id: 'bike_ebike_city',
    name: 'Rower Elektryczny Miejski E-Bike',
    categoryLabel: 'E-Bike / Wspomaganie',
    price: 7800,
    speedKmh: 32,
    isElectric: true,
    workRestCostPct: 8,
    frameColor: '#0284c7',
    accentColor: '#38bdf8',
    description: 'Silnik elektryczny 250W wspomaga pedałowanie — minimalne zmęczenie (-8% Wypoczęcia przy dojeździe do pracy!).',
  },
  {
    id: 'bike_enduro_full',
    name: 'Rower Górski Enduro Full-Suspension',
    categoryLabel: 'Enduro Pro',
    price: 12500,
    speedKmh: 34,
    isElectric: false,
    workRestCostPct: 12,
    frameColor: '#7c3aed',
    accentColor: '#c4b5fd',
    description: 'Pełne zawieszenie Fox i karbonowe komponenty — błyskawicznie pokonuje krawężniki, skróty i alejki.',
  },
  {
    id: 'bike_emtb_carbon_pro',
    name: 'Wyczynowy E-MTB Karbon Pro (Flagowiec)',
    categoryLabel: 'Flagowy E-MTB Karbon',
    price: 21000,
    speedKmh: 42,
    isElectric: true,
    workRestCostPct: 6,
    frameColor: '#eab308',
    accentColor: '#fef08a',
    description: 'Topowy karbonowy E-MTB z odblokowanym napędem — prędkość motoroweru (42 km/h) bez prawa jazdy, paliwa i OC!',
  },
];

export type UberFoodRestaurantId =
  | 'smash_burger'
  | 'napoli_pizza'
  | 'istanbul_kebab'
  | 'tokyo_sushi'
  | 'bar_domowy'
  | 'sweet_cafe';

export interface UberFoodRestaurantSpec {
  id: UberFoodRestaurantId;
  name: string;
  cuisine: string;
  emoji: string;
  rating: number;
  etaLabel: string;
  deliveryFee: number;
  freeDeliveryFrom: number;
  accentHex: string;
  description: string;
  itemIds: string[];
}

export const UBER_FOOD_ITEMS: ZabkaItemSpec[] = [
  // 1. Smash Burger & Co.
  {
    id: 'uf_smash_classic',
    name: 'Potrójny Smash Burger Truflowy',
    price: 38,
    category: 'food',
    icon: '🍔',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+28% wypoczęcia, +32 energii, -12 stresu',
    intoxDelta: -18,
    energyDelta: 32,
    restDelta: 28,
    stressDelta: -12,
    description: 'Trzy chrupiące wołowe kotlety smash, cheddar, bekon i majonez truflowy w maślanej bułce brioche.',
  },
  {
    id: 'uf_smash_chicken',
    name: 'Crispy Chicken Burger & Coleslaw',
    price: 32,
    category: 'food',
    icon: '🥪',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+22% wypoczęcia, +26 energii, -10 stresu',
    intoxDelta: -14,
    energyDelta: 26,
    restDelta: 22,
    stressDelta: -10,
    description: 'Soczysty kurczak w pikantnej panierce panko z sosem miodowo-musztardowym.',
  },
  {
    id: 'uf_loaded_fries',
    name: 'Frytki Loaded z Cheddarem i Jalapeño',
    price: 21,
    category: 'food',
    icon: '🍟',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+16% wypoczęcia, +18 energii, -8 stresu',
    intoxDelta: -10,
    energyDelta: 18,
    restDelta: 16,
    stressDelta: -8,
    description: 'Duża porcja frytek belgijskich oblanych gorącym sosem serowym z bekonem.',
  },

  // 2. Pizzeria Napoli 24h
  {
    id: 'uf_pizza_diavola',
    name: 'Pizza Neapolitańska Diavola 40 cm',
    price: 44,
    category: 'food',
    icon: '🍕',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+32% wypoczęcia, +35 energii, -15 stresu',
    intoxDelta: -22,
    energyDelta: 35,
    restDelta: 32,
    stressDelta: -15,
    description: 'Wypiekana w piecu opalanym drewnem z włoskim salami Spianata Piccante i mozzarellą fior di latte.',
  },
  {
    id: 'uf_pizza_quattro',
    name: 'Pizza Quattro Formaggi z Truflą',
    price: 46,
    category: 'food',
    icon: '🧀',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+34% wypoczęcia, +34 energii, -16 stresu',
    intoxDelta: -20,
    energyDelta: 34,
    restDelta: 34,
    stressDelta: -16,
    description: 'Cztery włoskie sery z kremem truflowym na cienkim cieście długo dojrzewającym.',
  },
  {
    id: 'uf_garlic_focaccia',
    name: 'Focaccia Czosnkowa z Rozmarynem',
    price: 19,
    category: 'food',
    icon: '🫓',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+14% wypoczęcia, +16 energii, -6 stresu',
    intoxDelta: -8,
    energyDelta: 16,
    restDelta: 14,
    stressDelta: -6,
    description: 'Chrupiące pieczywo z pieca z oliwą extra vergine i świeżym czosnkiem.',
  },

  // 3. Istanbul Kebab King
  {
    id: 'uf_kebab_rolo_xxl',
    name: 'Rollo Kebab Wołowo-Barani XXL (600g)',
    price: 34,
    category: 'food',
    icon: '🌯',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+30% wypoczęcia, +34 energii, silnie zbija alkohol',
    intoxDelta: -26,
    energyDelta: 34,
    restDelta: 30,
    stressDelta: -12,
    description: 'Gigantyczny lawasz z rzemieślniczą wołowiną z rożna, grillowanymi warzywami i sosem mieszanym.',
  },
  {
    id: 'uf_kebab_talerz',
    name: 'Kebab na Talerzu z Frytkami i Fetą',
    price: 37,
    category: 'food',
    icon: '🥙',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+32% wypoczęcia, +35 energii, -24% upojenia',
    intoxDelta: -24,
    energyDelta: 35,
    restDelta: 32,
    stressDelta: -13,
    description: 'Pełny zestaw obiadowy z mięsem kraftowym, frytkami, surówkami i greckim serem feta.',
  },
  {
    id: 'uf_ayran',
    name: 'Turecki Ayran Orzeźwiający 400 ml',
    price: 9,
    category: 'drinks',
    icon: '🥛',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Wypij',
    effectSummary: 'Nawadnia, +8% wypoczęcia i przyspiesza trzeźwienie',
    intoxDelta: -16,
    soberBoostMinutes: 160,
    energyDelta: 10,
    restDelta: 8,
    stressDelta: -4,
    description: 'Chłodny napój jogurtowy z odrobiną soli — idealny do kebaba i na kaca.',
  },

  // 4. Tokyo Sushi & Ramen Bar
  {
    id: 'uf_sushi_premium_set',
    name: 'Zestaw Sushi Master 24 szt. (Łosoś & Tuńczyk)',
    price: 78,
    category: 'food',
    icon: '🍣',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+38% wypoczęcia, +40 energii, -22 stresu',
    intoxDelta: -18,
    energyDelta: 40,
    restDelta: 38,
    stressDelta: -22,
    description: 'Prestiżowy zestaw nigiri, uramaków w tempurze i sashimi z imbirem oraz wasabi.',
  },
  {
    id: 'uf_ramen_tonkotsu',
    name: 'Gorący Ramen Tonkotsu z Boczkem Chashu',
    price: 42,
    category: 'food',
    icon: '🍜',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+30% wypoczęcia, +32 energii, -16 stresu, leczy kaca',
    intoxDelta: -25,
    soberBoostMinutes: 120,
    energyDelta: 32,
    restDelta: 30,
    stressDelta: -16,
    description: 'Esencjonalny 12-godzinny bulion z jajkiem ajitsuke, makaronem alkalicznym i olejem chili.',
  },
  {
    id: 'uf_gyoza_pork',
    name: 'Pierożki Gyoza z Wieprzowiną (8 szt.)',
    price: 25,
    category: 'food',
    icon: '🥟',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+18% wypoczęcia, +20 energii, -9 stresu',
    intoxDelta: -10,
    energyDelta: 20,
    restDelta: 18,
    stressDelta: -9,
    description: 'Podsmażane japońskie pierożki z sosem ponzu i prażonym sezamem.',
  },

  // 5. Polska Kuchnia u Babci
  {
    id: 'uf_schabowy_zestaw',
    name: 'Kotlet Schabowy z Młodymi Ziemniakami i Mizerią',
    price: 36,
    category: 'food',
    icon: '🥩',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+34% wypoczęcia, +36 energii, -15 stresu',
    intoxDelta: -22,
    energyDelta: 36,
    restDelta: 34,
    stressDelta: -15,
    description: 'Domowy schabowy smażony na złoto z koperkiem i świeżą mizerią ze śmietaną.',
  },
  {
    id: 'uf_pierogi_ruskie',
    name: 'Pierogi Ruskie z Okrasą i Cebulką (12 szt.)',
    price: 29,
    category: 'food',
    icon: '🥟',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+26% wypoczęcia, +28 energii, -12 stresu',
    intoxDelta: -18,
    energyDelta: 28,
    restDelta: 26,
    stressDelta: -12,
    description: 'Ręcznie lepione pierogi z twarogiem, ziemniakami i chrupiącą skwarką.',
  },
  {
    id: 'uf_rosol_krolewski',
    name: 'Gorący Rosół Domowy z Makaronem',
    price: 22,
    category: 'food',
    icon: '🍲',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+22% wypoczęcia, najlepszy ratunek na kaca (-30% alkoholu)',
    intoxDelta: -30,
    soberBoostMinutes: 200,
    energyDelta: 22,
    restDelta: 22,
    stressDelta: -10,
    description: 'Tradycyjny polski rosół na trzech mięsach — błyskawicznie stawia na nogi po ciężkiej nocy.',
  },

  // 6. Sweet & Coffee Express
  {
    id: 'uf_iced_latte',
    name: 'Iced Caramel Latte Specialty 450 ml',
    price: 19,
    category: 'drinks',
    icon: '🧋',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Wypij',
    effectSummary: '+22% wypoczęcia, +20 energii, -8 stresu',
    intoxDelta: -12,
    energyDelta: 20,
    restDelta: 22,
    stressDelta: -8,
    description: 'Podwójne espresso na lodzie z mlekiem owsianym i solonym karmelem.',
  },
  {
    id: 'uf_basque_cheesecake',
    name: 'Sernik Baskijski z Polewą Pistacjową',
    price: 24,
    category: 'food',
    icon: '🍰',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Zjedz',
    effectSummary: '+18% wypoczęcia, +22 energii, -18 stresu (poprawa humoru)',
    intoxDelta: -6,
    energyDelta: 22,
    restDelta: 18,
    stressDelta: -18,
    description: 'Kremowy sernik z karmelizowanym wierzchem i gęstym kremem ze świeżych pistacji.',
  },
  {
    id: 'uf_lemonade_mint',
    name: 'Lemoniada Cytrusowo-Miętowa 500 ml',
    price: 14,
    category: 'drinks',
    icon: '🍋',
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Wypij',
    effectSummary: 'Silnie nawadnia, +12% wypoczęcia, zbija upojenie',
    intoxDelta: -20,
    soberBoostMinutes: 190,
    energyDelta: 14,
    restDelta: 12,
    stressDelta: -6,
    description: 'Świeżo wyciskane cytryny, limonki, mięta i kruszony lód.',
  },
];

export const UBER_FOOD_RESTAURANTS: UberFoodRestaurantSpec[] = [
  {
    id: 'smash_burger',
    name: 'Smash Burger & Co.',
    cuisine: 'Burgery · Street Food',
    emoji: '🍔',
    rating: 4.9,
    etaLabel: '15–25 min',
    deliveryFee: 6.99,
    freeDeliveryFrom: 65,
    accentHex: '#f59e0b',
    description: 'Rzemieślnicze smash burgery ze 100% wołowiny Black Angus i frytki z cheddarem.',
    itemIds: ['uf_smash_classic', 'uf_smash_chicken', 'uf_loaded_fries', 'water_sparkling'],
  },
  {
    id: 'napoli_pizza',
    name: 'Pizzeria Napoli 24h',
    cuisine: 'Włoska · Pizza z pieca',
    emoji: '🍕',
    rating: 4.8,
    etaLabel: '20–30 min',
    deliveryFee: 5.99,
    freeDeliveryFrom: 60,
    accentHex: '#ef4444',
    description: 'Prawdziwa włoska pizza neapolitańska z pieca opalanego drewnem przez całą dobę.',
    itemIds: ['uf_pizza_diavola', 'uf_pizza_quattro', 'uf_garlic_focaccia', 'pizza'],
  },
  {
    id: 'istanbul_kebab',
    name: 'Istanbul Kebab King',
    cuisine: 'Kebab · Grill Kraftowy',
    emoji: '🥙',
    rating: 4.7,
    etaLabel: '12–20 min',
    deliveryFee: 4.99,
    freeDeliveryFrom: 50,
    accentHex: '#ea580c',
    description: 'Kraftowa wołowina i baranina z rożna, świeżo wypiekany lawasz oraz oryginalny turecki ayran.',
    itemIds: ['uf_kebab_rolo_xxl', 'uf_kebab_talerz', 'kebab', 'uf_ayran'],
  },
  {
    id: 'tokyo_sushi',
    name: 'Tokyo Sushi & Ramen',
    cuisine: 'Japońska · Sushi & Ramen',
    emoji: '🍣',
    rating: 4.9,
    etaLabel: '25–35 min',
    deliveryFee: 8.99,
    freeDeliveryFrom: 90,
    accentHex: '#ec4899',
    description: 'Świeże zestawy sushi premium, rozgrzewający ramen tonkotsu i chrupiące pierożki gyoza.',
    itemIds: ['uf_sushi_premium_set', 'uf_ramen_tonkotsu', 'uf_gyoza_pork', 'water_still'],
  },
  {
    id: 'bar_domowy',
    name: 'Polska Kuchnia u Babci',
    cuisine: 'Domowe Obiady · Polska',
    emoji: '🥟',
    rating: 4.9,
    etaLabel: '18–28 min',
    deliveryFee: 5.49,
    freeDeliveryFrom: 55,
    accentHex: '#10b981',
    description: 'Tradycyjne polskie obiady jak w domu: schabowy, ręcznie lepione pierogi i gorący rosół na kaca.',
    itemIds: ['uf_schabowy_zestaw', 'uf_pierogi_ruskie', 'uf_rosol_krolewski', 'juice_apple'],
  },
  {
    id: 'sweet_cafe',
    name: 'Sweet & Coffee Express',
    cuisine: 'Kawiarnia · Desery & Napoje',
    emoji: '☕',
    rating: 4.8,
    etaLabel: '10–18 min',
    deliveryFee: 4.49,
    freeDeliveryFrom: 45,
    accentHex: '#8b5cf6',
    description: 'Kawa specialty, sernik baskijski z pistacją, zimne napoje i szybkie przekąski.',
    itemIds: ['uf_iced_latte', 'uf_basque_cheesecake', 'uf_lemonade_mint', 'espresso', 'energol'],
  },
];

export function getUberFoodRestaurantById(
  id: UberFoodRestaurantId | string
): UberFoodRestaurantSpec {
  return UBER_FOOD_RESTAURANTS.find((r) => r.id === id) ?? UBER_FOOD_RESTAURANTS[0];
}

export function getBikeSpecById(id: BikeModelId | string): BikeSpec {
  return BIKE_SHOP_CATALOG.find((b) => b.id === id) ?? BIKE_SHOP_CATALOG[0];
}

export function getZabkaItemById(id: string): ZabkaItemSpec | undefined {
  const mappedId = id === 'beer' ? 'beer_craft' : id === 'vodka' ? 'vodka_pure' : id;
  return (
    ZABKA_ITEMS.find((item) => item.id === mappedId) ??
    UBER_FOOD_ITEMS.find((item) => item.id === mappedId) ??
    MILITARIA_ITEMS.find((item) => item.id === mappedId) ??
    DARKNET_FIREARM_ITEMS.find((item) => item.id === mappedId) ??
    getMedicationAsInventorySpec(mappedId)
  );
}

export function isFridgeStorableItem(spec: ZabkaItemSpec): boolean {
  return !spec.isTobacco && spec.category !== 'militaria' && spec.category !== 'medicine';
}

export function isUnderBedStorableGear(spec: ZabkaItemSpec): boolean {
  return (
    spec.category === 'militaria' &&
    (spec.militariaSlot === 'balaclava' ||
      spec.militariaSlot === 'gloves' ||
      spec.militariaSlot === 'knife' ||
      spec.militariaSlot === 'lethal_firearm')
  );
}

export interface CarSleepTerrainSpec {
  id: CarSleepTerrainId;
  emoji: string;
  title: string;
  subtitle: string;
  restPerHour: number;
  policeRiskPct: number; // probability (0..100) if sleeping with stolen car / hot loot / suspect
  requiresHomeProperty?: boolean;
  description: string;
}

export const CAR_SLEEP_TERRAINS: CarSleepTerrainSpec[] = [
  {
    id: 'roadside',
    emoji: '🛣️',
    title: 'Na skraju drogi (Pobocze)',
    subtitle: 'Szybki zjazd poza pas ruchu',
    restPerHour: 9,
    policeRiskPct: 75,
    description: 'Hałas przejeżdżających TIR-ów i bardzo częste kontrole patroli drogówki.',
  },
  {
    id: 'forest',
    emoji: '🌲',
    title: 'Las / Leśna polana',
    subtitle: 'Ukryty zjazd wśród drzew',
    restPerHour: 13,
    policeRiskPct: 8,
    description: 'Cicho i niemal niewidoczne dla patroli. Obniżone auta sportowe ryzykują lekkim otarciem podwozia.',
  },
  {
    id: 'gas_station',
    emoji: '⛽',
    title: 'Parking przy Stacji Paliw (MOP)',
    subtitle: 'Oświetlony parking całodobowy',
    restPerHour: 11,
    policeRiskPct: 60,
    description: 'Dobre oświetlenie i dostęp do paliwa oraz kawy rano, ale częste wizyty radiowozów.',
  },
  {
    id: 'alley',
    emoji: '🏙️',
    title: 'Ciemna boczna uliczka / parking',
    subtitle: 'Na uboczu osiedlowych bloków',
    restPerHour: 11,
    policeRiskPct: 35,
    description: 'Umiarkowany spokój między kamienicami; patrol pojawia się sporadycznie.',
  },
  {
    id: 'garage',
    emoji: '🏠',
    title: 'Własny garaż lub prywatny podjazd',
    subtitle: 'Teren prywatnej posesji',
    restPerHour: 15,
    policeRiskPct: 0,
    requiresHomeProperty: true,
    description: 'Najlepszy odpoczynek i 0% ryzyka kontroli policyjnej (wymaga domu z podjazdem/garażem lub własnego lokalu).',
  },
];

export type IntoxicationStage = 'sober' | 'buzz' | 'tipsy' | 'drunk' | 'blackout';

export function getIntoxicationBadge(level: number): {
  status: IntoxicationStage;
  label: string;
  shortLabel: string;
  barPct: number;
} {
  const safe = Math.max(0, Math.min(100, Math.round(level)));
  if (safe >= 80) {
    return {
      status: 'blackout',
      label: '😵 Zamroczony',
      shortLabel: 'Zamroczony',
      barPct: safe,
    };
  }
  if (safe >= 55) {
    return {
      status: 'drunk',
      label: '🥴 Mocno pijany',
      shortLabel: 'Mocno pijany',
      barPct: safe,
    };
  }
  if (safe >= 30) {
    return {
      status: 'tipsy',
      label: '🍺 Wyraźnie wstawiony',
      shortLabel: 'Wyraźnie wstawiony',
      barPct: safe,
    };
  }
  if (safe >= 10) {
    return {
      status: 'buzz',
      label: '🙂 Lekki szum w głowie',
      shortLabel: 'Lekki szum w głowie',
      barPct: safe,
    };
  }
  return {
    status: 'sober',
    label: 'Trzeźwy',
    shortLabel: 'Trzeźwy',
    barPct: safe,
  };
}

export const EXTRA_GARAGE_SLOT_PRICE = 25000;

export const BIKE_CATALOG = BIKE_SHOP_CATALOG;
export const getBikeCatalogById = getBikeSpecById;

export function getMilitariaItemById(id: string): ZabkaItemSpec | undefined {
  return (
    MILITARIA_ITEMS.find((i) => i.id === id) ??
    DARKNET_FIREARM_ITEMS.find((i) => i.id === id) ??
    getZabkaItemById(id)
  );
}

// ============================================================================
// 👕 SKLEP ODZIEŻOWY — KATALOG UBRAŃ (OD BUDŻETOWYCH PO MARKOWE)
// ============================================================================

export const DEFAULT_OUTFIT_ID: OutfitId = 'basic_tshirt';

export const CLOTHING_SHOP_CATALOG: OutfitSpec[] = [
  {
    id: 'basic_tshirt',
    name: 'Klasyczny T-shirt biały + ciemne spodnie',
    shortName: 'Biały T-shirt',
    price: 0,
    icon: '👕',
    styleTag: 'Startowy / Casual',
    effectSummary: 'Standardowy strój codzienny bez modyfikatorów',
    description:
      'Prosty biały T-shirt z jasnoszarymi rękawami i ciemne spodnie — domyślny ubiór startowy w szafie.',
    nightStealthBonus: 0,
    courtBonus: 0,
    jobInterviewBonus: 0,
    stressReliefBonus: 0,
    prestigeBonus: 0,
    topDownShirtHex: '#e2e8f0',
  },
  {
    id: 'tracksuit_black',
    name: 'Dres sportowy czarny (Bluza z kapturem + joggery)',
    shortName: 'Dres czarny',
    price: 180,
    icon: '🧥',
    styleTag: 'Nocny / Stealth',
    effectSummary: 'Maskuje sylwetkę w nocy (-12% szansy rozpoznania na monitoringu po zmroku)',
    description:
      'Czarna bluza z kapturem i dopasowane joggery — nie odbija światła latarni i utrudnia identyfikację sylwetki w nocy.',
    nightStealthBonus: 0.12,
    courtBonus: 0,
    jobInterviewBonus: 0,
    stressReliefBonus: 0.04,
    prestigeBonus: 4,
    topDownShirtHex: '#18181b',
  },
  {
    id: 'streetwear_bomber',
    name: 'Styl miejski Streetwear (Kurtka bomberka + jeansy)',
    shortName: 'Streetwear Bomberka',
    price: 340,
    icon: '🧢',
    styleTag: 'Miejski / Pewność siebie',
    effectSummary: 'Dodaje pewności siebie (mniejszy stres przy pracy i codziennych sprawach)',
    description:
      'Oliwkowa bomberka na biały T-shirt i klasyczne granatowe jeansy — świetny luźny look na miasto.',
    nightStealthBonus: 0.03,
    courtBonus: 0,
    jobInterviewBonus: 0.03,
    stressReliefBonus: 0.14,
    prestigeBonus: 12,
    topDownShirtHex: '#3f6212',
  },
  {
    id: 'leather_jacket',
    name: 'Kurtka skórzana + ciemne spodnie',
    shortName: 'Kurtka skórzana',
    price: 620,
    icon: '🖤',
    styleTag: 'Klasyk / Charakter',
    effectSummary: 'Wyrazisty klasyczny styl (+20 prestiżu, lekki bonus do maskowania w nocy)',
    description:
      'Solidna czarna ramoneska z metalowymi suwakami — przyciąga spojrzenia i buduje respekt na mieście.',
    nightStealthBonus: 0.06,
    courtBonus: 0,
    jobInterviewBonus: 0.02,
    stressReliefBonus: 0.08,
    prestigeBonus: 22,
    topDownShirtHex: '#27272a',
  },
  {
    id: 'suit_business',
    name: 'Elegancki garnitur biznesowy z koszulą',
    shortName: 'Garnitur biznesowy',
    price: 890,
    icon: '👔',
    styleTag: 'Biznes / Sąd & Etat',
    effectSummary: '+8% premii na etacie oraz korzystniejsza ocena sędziego w mSĄD (+12% do łagodnego wyroku)',
    description:
      'Granatowa marynarka, biała koszula i krawat — robi doskonałe wrażenie na rozmowach o pracę na etat oraz przed sądem w mSĄD.',
    nightStealthBonus: 0,
    courtBonus: 0.12,
    jobInterviewBonus: 0.08,
    stressReliefBonus: 0.06,
    prestigeBonus: 35,
    topDownShirtHex: '#1e3a8a',
  },
  {
    id: 'luxury_designer',
    name: 'Markowy zestaw luksusowy (Premium Designer)',
    shortName: 'Zestaw Premium',
    price: 2400,
    icon: '✨',
    styleTag: 'Luksus / Prestiż',
    effectSummary: 'Wysoki prestiż (+50), +6% premii na etacie i +8% lepsze wrażenie w mSĄD',
    description:
      'Kaszmirowy płaszcz designerski ze złotymi detalami i idealnie skrojone spodnie — symbol sukcesu w mieście.',
    nightStealthBonus: 0,
    courtBonus: 0.08,
    jobInterviewBonus: 0.06,
    stressReliefBonus: 0.18,
    prestigeBonus: 50,
    topDownShirtHex: '#78350f',
  },
  // ============================================================================
  // 👑 PRESTIŻOWY BUTIK „ATELIER PRESTIGE” — DROGIE UBRANIA HAUTE COUTURE
  // ============================================================================
  {
    id: 'prestige_silk_polo',
    name: 'Jedwabne Polo Kaszmirowe „Old Money” & Mokasyny',
    shortName: 'Jedwabne Polo Old Money',
    price: 8500,
    icon: '🥂',
    shopTier: 'prestige',
    styleTag: 'Old Money / Prestiż',
    effectSummary: '+65 prestiżu, +7% premii na etacie i +6% lepsze wrażenie w mSĄD',
    description:
      'Kremowo-granatowy zestaw z włoskiego jedwabiu i kaszmiru z delikatnym złotym detalem — dyskretny luksus klasy wyższej.',
    nightStealthBonus: 0,
    courtBonus: 0.06,
    jobInterviewBonus: 0.07,
    stressReliefBonus: 0.16,
    prestigeBonus: 65,
    topDownShirtHex: '#f5f5dc',
  },
  {
    id: 'prestige_cashmere_blazer',
    name: 'Włoska Marynarka z Kaszmiru & Złote Spinki 18k',
    shortName: 'Marynarka z Kaszmiru',
    price: 24000,
    icon: '🧥',
    shopTier: 'prestige',
    styleTag: 'Kaszmir / Biznes VIP',
    effectSummary: '+95 prestiżu, +10% premii na etacie i +10% przychylności w mSĄD',
    description:
      'Ręcznie szyta marynarka w odcieniu głębokiego burgundu i grafitowe spodnie z wełny Super 180s — elegancja z najwyższej półki.',
    nightStealthBonus: 0,
    courtBonus: 0.1,
    jobInterviewBonus: 0.1,
    stressReliefBonus: 0.2,
    prestigeBonus: 95,
    topDownShirtHex: '#7f1d1d',
  },
  {
    id: 'prestige_monogram_streetwear',
    name: 'Limitowany Zestaw Streetwear Haute Couture (Monogram)',
    shortName: 'Haute Couture Monogram',
    price: 48000,
    icon: '💎',
    shopTier: 'prestige',
    styleTag: 'Hype / Kolekcjonerski',
    effectSummary: '+130 prestiżu, +8% na etacie, duży komfort psychiczny (mniejszy stres)',
    description:
      'Numerowana kurtka z żakardowym monogramem i złotymi okuciami ze światowego wybiegu — budzi podziw w każdym klubie i na ulicy.',
    nightStealthBonus: 0.04,
    courtBonus: 0.05,
    jobInterviewBonus: 0.08,
    stressReliefBonus: 0.28,
    prestigeBonus: 130,
    topDownShirtHex: '#312e81',
  },
  {
    id: 'prestige_bespoke_tuxedo',
    name: 'Smoking Szyty na Miarę Savile Row (Jedwab & Złoto)',
    shortName: 'Smoking Savile Row',
    price: 95000,
    icon: '🎩',
    shopTier: 'prestige',
    styleTag: 'Bespoke / Elita',
    effectSummary: '+175 prestiżu, +14% premii na etacie oraz +16% autorytetu w mSĄD',
    description:
      'Perfekcyjnie dopasowany czarny smoking z jedwabnymi klapami, złotą muszką i spinkami — absolutny szczyt męskiej elegancji.',
    nightStealthBonus: 0,
    courtBonus: 0.16,
    jobInterviewBonus: 0.14,
    stressReliefBonus: 0.24,
    prestigeBonus: 175,
    topDownShirtHex: '#09090b',
  },
  {
    id: 'prestige_fur_shearling_vip',
    name: 'Płaszcz VIP ze Skóry & Kożuch Shearling Alpine',
    shortName: 'Płaszcz VIP Shearling',
    price: 185000,
    icon: '🦁',
    shopTier: 'prestige',
    styleTag: 'VIP Luxury / Ikona',
    effectSummary: '+230 prestiżu, +12% premii na etacie, +12% autorytetu w mSĄD',
    description:
      'Masywny płaszcz z ręcznie wyprawianej skóry i miękkiego kożucha w karmelowo-czarnym odcieniu ze złotą klamrą — aura milionera.',
    nightStealthBonus: 0,
    courtBonus: 0.12,
    jobInterviewBonus: 0.12,
    stressReliefBonus: 0.3,
    prestigeBonus: 230,
    topDownShirtHex: '#451a03',
  },
  {
    id: 'prestige_royal_diamond_gala',
    name: 'Kreacja Galowa „Imperial Gold & Silk” (Limitowana)',
    shortName: 'Imperial Gold & Silk',
    price: 340000,
    icon: '👑',
    shopTier: 'prestige',
    styleTag: 'Imperial / Najwyższy Prestiż',
    effectSummary: '+320 prestiżu, +16% premii na etacie oraz +18% autorytetu w mSĄD',
    description:
      'Królewski marynarkowy płaszcz zdobiony złotym haftem, biały jedwabny golf i diamentowa broszka — absolutny szczyt prestiżu.',
    nightStealthBonus: 0,
    courtBonus: 0.18,
    jobInterviewBonus: 0.16,
    stressReliefBonus: 0.35,
    prestigeBonus: 320,
    topDownShirtHex: '#b45309',
  },
];

export const STANDARD_CLOTHING_CATALOG: OutfitSpec[] = CLOTHING_SHOP_CATALOG.filter(
  (item) => item.shopTier !== 'prestige'
);

export const PRESTIGE_CLOTHING_CATALOG: OutfitSpec[] = CLOTHING_SHOP_CATALOG.filter(
  (item) => item.shopTier === 'prestige'
);

export function getOutfitSpecById(id?: string | null): OutfitSpec {
  return (
    CLOTHING_SHOP_CATALOG.find((item) => item.id === id) ??
    CLOTHING_SHOP_CATALOG[0]
  );
}

// ============================================================================
// ⌚ SALON ZEGARKÓW „CHRONO LUX” — OD TANICH PO ZŁOTO & DIAMENTY
// ============================================================================

export const WATCH_SHOP_CATALOG: WatchSpec[] = [
  {
    id: 'watch_sport_digital',
    name: 'Zegarek Elektroniczny Classic Retro',
    shortName: 'Classic Retro',
    brandTierLabel: 'Budżetowy / Codzienny',
    materialLabel: 'Tworzywo & Stal',
    price: 120,
    icon: '⌚',
    effectSummary: '+2 prestiżu · dokładny stoper i +1% premii na etacie',
    description:
      'Niezawodny, tani zegarek elektroniczny na co dzień — prosty, lekki i zawsze pokazuje właściwy czas.',
    prestigeBonus: 2,
    jobInterviewBonus: 0.01,
    courtBonus: 0,
    stressReliefBonus: 0.02,
    caseHex: '#334155',
    dialHex: '#0f172a',
    strapHex: '#18181b',
  },
  {
    id: 'watch_minimal_leather',
    name: 'Zegarek Klasyczny Minimalist (Skórzany Pasek)',
    shortName: 'Klasyczny Skóra',
    brandTierLabel: 'Przystępny / Klasyk',
    materialLabel: 'Stal & Skóra naturalna',
    price: 390,
    icon: '⌚',
    effectSummary: '+5 prestiżu · +2% premii na etacie',
    description:
      'Elegancki, smukły zegarek z białą tarczą i brązowym skórzanym paskiem — świetnie pasuje zarówno do T-shirtu, jak i koszuli.',
    prestigeBonus: 5,
    jobInterviewBonus: 0.02,
    courtBonus: 0.01,
    stressReliefBonus: 0.04,
    caseHex: '#cbd5e1',
    dialHex: '#f8fafc',
    strapHex: '#78350f',
  },
  {
    id: 'watch_steel_chrono',
    name: 'Chronograf Stalowy Sport Line',
    shortName: 'Chronograf Stalowy',
    brandTierLabel: 'Średnia półka / Sport',
    materialLabel: 'Stal szczotkowana & Szafir',
    price: 1450,
    icon: '⏱️',
    effectSummary: '+12 prestiżu · +3% premii na etacie, +2% w mSĄD',
    description:
      'Solidny zegarek z trzema subtarcza­mi chronografu, bransoletą ze stali szlachetnej i szkłem szafirowym.',
    prestigeBonus: 12,
    jobInterviewBonus: 0.03,
    courtBonus: 0.02,
    stressReliefBonus: 0.06,
    caseHex: '#94a3b8',
    dialHex: '#1e293b',
    strapHex: '#64748b',
  },
  {
    id: 'watch_diver_ceramic',
    name: 'Diver Automatic 300M Ceramic Bezel',
    shortName: 'Diver Automatic',
    brandTierLabel: 'Markowy / Szwajcarski',
    materialLabel: 'Stal 904L & Ceramika',
    price: 6800,
    icon: '🕰️',
    effectSummary: '+24 prestiżu · +4% premii na etacie, +3% w mSĄD',
    description:
      'Automatyczny nurek z ceramicznym bezelem i szmaragdową tarczą — rozpoznawalny znak klasy średniej wyższej.',
    prestigeBonus: 24,
    jobInterviewBonus: 0.04,
    courtBonus: 0.03,
    stressReliefBonus: 0.1,
    caseHex: '#cbd5e1',
    dialHex: '#065f46',
    strapHex: '#94a3b8',
  },
  {
    id: 'watch_bicolor_steel_gold',
    name: 'Markowy Bi-Color Stal & 18k Żółte Złoto',
    shortName: 'Bi-Color 18k Złoto',
    brandTierLabel: 'Premium / Markowy',
    materialLabel: 'Stal 904L & Złoto 18k',
    price: 32000,
    icon: '✨',
    effectSummary: '+45 prestiżu · +5% premii na etacie, +4% w mSĄD',
    description:
      'Kultowe połączenie stali i 18-karatowego żółtego złota na bransolecie Jubilee — błyszczy na nadgarstku przy każdym ruchu.',
    prestigeBonus: 45,
    jobInterviewBonus: 0.05,
    courtBonus: 0.04,
    stressReliefBonus: 0.14,
    caseHex: '#eab308',
    dialHex: '#0f172a',
    strapHex: '#cbd5e1',
  },
  {
    id: 'watch_solid_gold_18k',
    name: 'Prestiżowy Zegarek z Litego Złota 18k',
    shortName: 'Lity 18k Gold',
    brandTierLabel: 'Luksus / Lity kruszec',
    materialLabel: 'Lity 18k Żółte Złoto',
    price: 115000,
    icon: '🏅',
    effectSummary: '+75 prestiżu · +7% premii na etacie, +6% w mSĄD',
    description:
      'Koperta i bransoleta w całości z litego 18-karatowego żółtego złota z głęboką czarną tarczą — czysta definicja statusu.',
    prestigeBonus: 75,
    jobInterviewBonus: 0.07,
    courtBonus: 0.06,
    stressReliefBonus: 0.18,
    caseHex: '#fbbf24',
    dialHex: '#18181b',
    strapHex: '#d97706',
  },
  {
    id: 'watch_rose_gold_chrono',
    name: 'Royal Chronograf Różowe Złoto & Aligator',
    shortName: 'Royal Rose Gold',
    brandTierLabel: 'Haute Horlogerie',
    materialLabel: '18k Różowe Złoto & Szafir',
    price: 245000,
    icon: '👑',
    effectSummary: '+110 prestiżu · +9% premii na etacie, +8% w mSĄD',
    description:
      'Wyjątkowy chronograf z 18-karatowego różowego złota z ręcznie giloszowaną tarczą — zegarek z listy życzeń kolekcjonerów.',
    prestigeBonus: 110,
    jobInterviewBonus: 0.09,
    courtBonus: 0.08,
    stressReliefBonus: 0.22,
    caseHex: '#f59e0b',
    dialHex: '#451a03',
    strapHex: '#b45309',
  },
  {
    id: 'watch_gold_diamond_bezel',
    name: 'Haute Horlogerie Złoto 18k & Diamenty VVS1',
    shortName: 'Złoto & Diamenty VVS1',
    brandTierLabel: 'Ultra Luksus / Diamenty',
    materialLabel: '18k Złoto & 48 Diamentów VVS1',
    price: 460000,
    icon: '💎',
    effectSummary: '+160 prestiżu · +11% premii na etacie, +10% w mSĄD',
    description:
      'Koperta i bezek wysadzane 48 naturalnymi diamentami o najwyższej czystości VVS1 na złotym nadgarstku — przyciąga każde spojrzenie.',
    prestigeBonus: 160,
    jobInterviewBonus: 0.11,
    courtBonus: 0.1,
    stressReliefBonus: 0.28,
    caseHex: '#fde047',
    dialHex: '#0284c7',
    strapHex: '#eab308',
    hasDiamonds: true,
  },
  {
    id: 'watch_tourbillon_imperial',
    name: 'Imperial Tourbillon Full Iced Diamonds (18k Gold)',
    shortName: 'Imperial Tourbillon Iced',
    brandTierLabel: 'ARCydzieło / Kolekcjonerski VIP',
    materialLabel: 'Lity 18k Gold & Pełna Oprawa Diamentów',
    price: 780000,
    icon: '💎',
    effectSummary: '+240 prestiżu · +14% premii na etacie, +12% w mSĄD',
    description:
      'Szwajcarski mechanizm Tourbillon w kopercie z litego złota w całości pokrytej szlifowanymi diamentami — absolutny klejnot na nadgarstku.',
    prestigeBonus: 240,
    jobInterviewBonus: 0.14,
    courtBonus: 0.12,
    stressReliefBonus: 0.35,
    caseHex: '#fef08a',
    dialHex: '#1e1b4b',
    strapHex: '#facc15',
    hasDiamonds: true,
  },
];

export function getWatchSpecById(id?: string | null): WatchSpec | null {
  if (!id) return null;
  return WATCH_SHOP_CATALOG.find((w) => w.id === id) ?? null;
}

// ============================================================================
// 🏚️ DZIUPLE POZA MIASTEM (KRYJÓWKI NA SKRADZIONE AUTA, ROWERY I GOTÓWKĘ)
// ============================================================================

export const HIDEOUTS_CATALOG: HideoutSpec[] = [
  {
    id: 'shed_forest',
    tier: 1,
    name: 'Stara Szopa w Lesie',
    shortName: 'Szopa w Lesie',
    locationLabel: 'Droga leśna · 8 km poza miastem',
    subtitle: 'Dyskretna drewniana dziupla na uboczu — startowy garaż na „gorące” pojazdy i schowek na gotówkę',
    buyPrice: 38000,
    carSlots: 2,
    bikeSlots: 4,
    cashLimit: 250000,
    features: [
      'Garaż na 2 skradzione auta poza miastem',
      'Stojak i schowek na 4 skradzione rowery',
      'Ukryta skrytka w podłodze (do 250 000 zł)',
      'Zero śladu w mieście — pełna ochrona gotówki przed patrolem',
    ],
    accentHex: '#d97706',
  },
  {
    id: 'barn_suburbs',
    tier: 2,
    name: 'Zamurowana Stodoła pod Wołominem',
    shortName: 'Stodoła pod Wołominem',
    locationLabel: 'Boczna szutrówka · 14 km poza miastem',
    subtitle: 'Murowany budynek z kanałem, ciemnymi roletami i wmurowanym sejfem w fundamencie',
    buyPrice: 115000,
    carSlots: 5,
    bikeSlots: 10,
    cashLimit: 1000000,
    features: [
      'Większy garaż na 5 skradzionych aut',
      'Magazyn na 10 skradzionych rowerów',
      'Wmurowany sejf na gotówkę (do 1 000 000 zł)',
      'Możliwość szybkiego zrzutu aut i rowerów u pasera',
    ],
    accentHex: '#0284c7',
  },
  {
    id: 'warehouse_outskirts',
    tier: 3,
    name: 'Hala Magazynowa za Obwodnicą',
    shortName: 'Hala za Obwodnicą',
    locationLabel: 'Strefa przemysłowa · 22 km poza miastem',
    subtitle: 'Duża hala z podnośnikami, zagłuszaczem GPS i pancernym skarbcem poza jurysdykcją kamer miejskich',
    buyPrice: 320000,
    carSlots: 10,
    bikeSlots: 20,
    cashLimit: 5000000,
    features: [
      'Duży garaż na 10 skradzionych aut',
      'Strefa magazynowa na 20 skradzionych rowerów',
      'Pancerny sejf na gotówkę (do 5 000 000 zł)',
      'Zagłuszacz sygnału GPS chroniący gorące pojazdy',
    ],
    accentHex: '#7c3aed',
  },
  {
    id: 'bunker_hangar',
    tier: 4,
    name: 'Podziemny Hangar Poza Miastem',
    shortName: 'Podziemny Hangar',
    locationLabel: 'Opuszczone lotnisko · 35 km poza miastem',
    subtitle: 'Największa dziupla w regionie — gigantyczny podziemny garaż i betonowy skarbiec na miliony',
    buyPrice: 850000,
    carSlots: 20,
    bikeSlots: 40,
    cashLimit: 25000000,
    features: [
      'Gigantyczny garaż na 20 skradzionych aut',
      'Hala na 40 skradzionych rowerów',
      'Betonowy skarbiec na gotówkę (do 25 000 000 zł)',
      'Całkowicie poza zasięgiem patroli i Urzędu Skarbowego',
    ],
    accentHex: '#059669',
  },
];

export function getHideoutById(id?: string | null): HideoutSpec | null {
  if (!id) return null;
  return HIDEOUTS_CATALOG.find((h) => h.id === id) ?? null;
}

export function createInitialHideoutState(): HideoutState {
  return {
    ownedHideoutIds: [],
    activeHideoutId: null,
    storedCash: 0,
    storedCars: [],
    storedBikes: [],
  };
}

// ============================================================================
// 🏨 LUKSUSOWE HOTELE & APARTAMENTY PREZYDENCKIE (DO 250 000 ZŁ / NOC)
// ============================================================================

export interface HotelSpec {
  id: HotelId;
  stars: 3 | 4 | 5 | 6 | 7;
  name: string;
  shortName: string;
  roomTypeLabel: string;
  pricePerNight: number;
  icon: string;
  subtitle: string;
  stressRelief: number;
  happinessGain: number;
  energyRestore: number;
  restRestore: number;
  perks: string[];
  accentHex: string;
}

export const HOTELS_CATALOG: HotelSpec[] = [
  {
    id: 'hotel_transit',
    stars: 3,
    name: 'Hotel & Motel „Tranzyt 24h”',
    shortName: 'Hotel Tranzyt 3★',
    roomTypeLabel: 'Pokój Standard z łazienką i śniadaniem',
    pricePerNight: 450,
    icon: '🛎️',
    subtitle: 'Czysty pokój hotelowy z gorącym prysznicem, parkingiem i śniadaniem rano',
    stressRelief: 18,
    happinessGain: 6,
    energyRestore: 100,
    restRestore: 100,
    perks: ['100% wypoczęcia i energii rano', '-18% stresu', 'Bezpieczny parking pod kamerami'],
    accentHex: '#64748b',
  },
  {
    id: 'hotel_business',
    stars: 4,
    name: 'Hotel Biznesowy „Metropol Sky 4★”',
    shortName: 'Metropol Sky 4★',
    roomTypeLabel: 'Apartament Executive z widokiem na centrum',
    pricePerNight: 2200,
    icon: '🏨',
    subtitle: 'Przestronny apartament biznesowy z dostępem do sauny, siłowni i room-service 24/7',
    stressRelief: 32,
    happinessGain: 14,
    energyRestore: 100,
    restRestore: 100,
    perks: ['Pełna regeneracja 100% sił', '-32% stresu, +14% szczęścia', 'Dostęp do strefy Wellness & Sauna'],
    accentHex: '#0284c7',
  },
  {
    id: 'hotel_spa_resort',
    stars: 5,
    name: 'Grand Resort & Thermal SPA 5★',
    shortName: 'Grand Resort 5★',
    roomTypeLabel: 'Apartament Deluxe z prywatnym jacuzzi i masażem',
    pricePerNight: 8500,
    icon: '🧖‍♂️',
    subtitle: 'Pięciogwiazdkowy resort z prywatnym masażem tajskim, basenem termalnym i kolacją u szefa kuchni',
    stressRelief: 48,
    happinessGain: 24,
    energyRestore: 100,
    restRestore: 100,
    perks: ['Głęboki relaks: -48% stresu', '+24% szczęścia i pełny reset zmęczenia', 'Prywatny masaż i kolacja degustacyjna'],
    accentHex: '#059669',
  },
  {
    id: 'hotel_presidential',
    stars: 5,
    name: 'Hotel Bristol Royal 5★ — Apartament Prezydencki',
    shortName: 'Apartament Prezydencki 5★',
    roomTypeLabel: 'Suite Prezydencki 280 m² z kamerdynerem',
    pricePerNight: 35000,
    icon: '👑',
    subtitle: 'Historyczny apartament głów państw i gwiazd światowego formatu z prywatnym kamerdynerem i limuzyną',
    stressRelief: 65,
    happinessGain: 35,
    energyRestore: 100,
    restRestore: 100,
    perks: ['Królewski wypoczynek: -65% stresu', '+35% szczęścia', 'Osobisty kamerdyner 24/7 i powitalny Dom Pérignon'],
    accentHex: '#9333ea',
  },
  {
    id: 'hotel_penthouse_100k',
    stars: 6,
    name: 'Imperial Sky Palace 6★ — Królewski Penthouse (100k / noc)',
    shortName: 'Imperial Penthouse (100k/noc)',
    roomTypeLabel: 'Dwupoziomowy Penthouse 650 m² na 55. piętrze',
    pricePerNight: 100000,
    icon: '💎',
    subtitle: 'Jeden z najdroższych apartamentów hotelowych w Europie: prywatny basen infinity na dachu, szef kuchni Michelin na wyłączność i szampan Cristal',
    stressRelief: 85,
    happinessGain: 50,
    energyRestore: 100,
    restRestore: 100,
    perks: [
      'Absolutny reset stresu (-85%) i +50% szczęścia',
      'Prywatny basen na dachu wieżowca + kucharz Michelin 24/7',
      'Transfer śmigłowcem lub limuzyną Maybach pod wejście VIP',
    ],
    accentHex: '#f59e0b',
  },
  {
    id: 'hotel_diamond_250k',
    stars: 7,
    name: 'Sovereign Diamond Tower 7★ — Całe Piętro Milionera (250k / noc)',
    shortName: 'Sovereign 7★ (250k/noc)',
    roomTypeLabel: 'Rezerwacja całego najwyższego piętra 1 200 m² + Helipad',
    pricePerNight: 250000,
    icon: '🏛️',
    subtitle: 'Szczyt światowego przepychu za ćwierć miliona złotych za jedną noc: całe piętro hotelu zamknięte wyłącznie dla Ciebie, prywatna ochrona, lądowisko śmigłowca i złota zastawa',
    stressRelief: 100,
    happinessGain: 70,
    energyRestore: 100,
    restRestore: 100,
    perks: [
      'Całkowite wyzerowanie stresu (-100%) i +70% szczęścia',
      'Całe 60. piętro wieżowca (1 200 m²) na wyłączność',
      'Sztab 12 osób obsługi, prywatne SPA, kasyno VIP i lądowisko',
    ],
    accentHex: '#eab308',
  },
];

export function getHotelById(id?: string | null): HotelSpec {
  return HOTELS_CATALOG.find((h) => h.id === id) ?? HOTELS_CATALOG[0];
}

// ============================================================================
// 💃 KLUBY NOCNE & LOŻE VIP (IMPREZY, DRINKI, SZAMPANY ZA 100K)
// ============================================================================

export interface NightclubPackageSpec {
  id: string;
  name: string;
  price: number;
  icon: string;
  description: string;
  stressDelta: number;
  happinessDelta: number;
  intoxDelta: number;
  energyDelta: number;
  durationMinutes: number;
}

export interface NightclubSpec {
  id: NightclubId;
  name: string;
  shortName: string;
  tierLabel: string;
  vibeLabel: string;
  icon: string;
  entryFee: number;
  subtitle: string;
  accentHex: string;
  packages: NightclubPackageSpec[];
}

export const NIGHTCLUBS_CATALOG: NightclubSpec[] = [
  {
    id: 'club_puls',
    name: 'Klub Nocny „PULS” — Parkiet & Bar',
    shortName: 'Klub PULS',
    tierLabel: 'Klub Miejski / Studencki',
    vibeLabel: 'Dance, Pop & House · Luźny klimat',
    icon: '🪩',
    entryFee: 40,
    subtitle: 'Głośny parkiet, kolorowe lasery i szybkie szoty przy barze — idealne miejsce na szybki reset po pracy.',
    accentHex: '#ec4899',
    packages: [
      {
        id: 'puls_dance_beer',
        name: 'Wejście na parkiet + 2 zimne piwa przy barze',
        price: 75,
        icon: '🍻',
        description: 'Godzina tańca na parkiecie i dwa kufle przy barze — lekki szum w głowie i mniej stresu.',
        stressDelta: -14,
        happinessDelta: 9,
        intoxDelta: 18,
        energyDelta: -10,
        durationMinutes: 90,
      },
      {
        id: 'puls_shots_crew',
        name: 'Taca szotów przy barze i zabawa do rana',
        price: 240,
        icon: '🥃',
        description: 'Stawiasz kolejkę przy barze, DJ puszcza hity, a stres błyskawicznie odpuszcza.',
        stressDelta: -24,
        happinessDelta: 16,
        intoxDelta: 36,
        energyDelta: -16,
        durationMinutes: 150,
      },
    ],
  },
  {
    id: 'club_underground',
    name: 'Klub Techno „UNDERGROUND BUNKERS”',
    shortName: 'Klub UNDERGROUND',
    tierLabel: 'Industrial Techno & Rave',
    vibeLabel: 'Ciężki bas 140 BPM · Surowe podziemia',
    icon: '🔊',
    entryFee: 90,
    subtitle: 'Surowe betonowe podziemia, dym, stroboskopy i potężne nagłośnienie — tu nikt o nic nie pyta.',
    accentHex: '#8b5cf6',
    packages: [
      {
        id: 'ug_rave_night',
        name: 'Nocny Rave pod sceną + Drinki energetyczne',
        price: 320,
        icon: '⚡',
        description: 'Wchodzisz w sam środek parkietu pod ścianą basu — ogromny wyrzut endorfin.',
        stressDelta: -28,
        happinessDelta: 18,
        intoxDelta: 24,
        energyDelta: -18,
        durationMinutes: 150,
      },
      {
        id: 'ug_backstage_dj',
        name: 'Strefa Backstage za DJ-ką + Open Bar',
        price: 1500,
        icon: '🎧',
        description: 'Opaska Backstage VIP obok DJ-a, prywatny bar i najlepsze towarzystwo w klubie.',
        stressDelta: -38,
        happinessDelta: 26,
        intoxDelta: 40,
        energyDelta: -20,
        durationMinutes: 180,
      },
    ],
  },
  {
    id: 'club_onyx_vip',
    name: 'Ekskluzywny Klub VIP „ONYX LOUNGE”',
    shortName: 'Klub ONYX VIP',
    tierLabel: 'Prestiżowy Klub Celebrytów',
    vibeLabel: 'R&B, Hip-Hop & Bottle Service · Selekcja przy wejściu',
    icon: '🥂',
    entryFee: 500,
    subtitle: 'Czerwony dywan, selekcjonerzy, skórzane loże VIP i kelnerki wnoszące szampana z zimnymi ogniami.',
    accentHex: '#f59e0b',
    packages: [
      {
        id: 'onyx_vip_booth',
        name: 'Rezerwacja Loży VIP + Belvedere 1.75L z lodem',
        price: 4500,
        icon: '🍾',
        description: 'Prywatna loża na podwyższeniu z obsługą kelnerską i podświetlaną butelką magnum.',
        stressDelta: -45,
        happinessDelta: 32,
        intoxDelta: 34,
        energyDelta: -14,
        durationMinutes: 150,
      },
      {
        id: 'onyx_dom_perignon',
        name: 'Parada Szampana: 3× Dom Pérignon Luminous z zimnymi ogniami',
        price: 18000,
        icon: '✨',
        description: 'Cały klub patrzy na Twoją lożę, gdy obsługa wnosi świecące butelki Dom Pérignon przy dźwiękach fanfar.',
        stressDelta: -62,
        happinessDelta: 45,
        intoxDelta: 44,
        energyDelta: -16,
        durationMinutes: 180,
      },
    ],
  },
  {
    id: 'club_mirage_100k',
    name: 'Penthouse Club Milionerów „MIRAGE 100K ROYALE”',
    shortName: 'MIRAGE 100K VIP',
    tierLabel: 'Ultra-Prestiżowy Klub Miliarderów',
    vibeLabel: 'Rooftop 50. Piętro · Złote Szampany Armand de Brignac',
    icon: '👑',
    entryFee: 5000,
    subtitle: 'Najbardziej ekskluzywny klub nocny w kraju na dachu wieżowca — wstęp wyłącznie dla elity, sportowych aut i grubych portfeli.',
    accentHex: '#eab308',
    packages: [
      {
        id: 'mirage_gold_table',
        name: 'Złota Loża Prezydencka + Cristal Jeroboam 3L',
        price: 35000,
        icon: '💎',
        description: 'Centralna loża z widokiem na panoramę miasta, prywatną ochroną i 3-litrowym szampanem Cristal.',
        stressDelta: -75,
        happinessDelta: 55,
        intoxDelta: 38,
        energyDelta: -12,
        durationMinutes: 180,
      },
      {
        id: 'mirage_king_of_night_100k',
        name: 'Pakiet „KRÓL NOCY 100K” — 10× Armand de Brignac Ace of Spades + Pokaz VIP',
        price: 100000,
        icon: '👑',
        description: 'Legendarne zamówienie za 100 000 zł! DJ przerywa set i wyczytuje Twoje imię, na salę wjeżdża złota piramida szampanów Ace of Spades, a cały klub bawi się na Twój koszt!',
        stressDelta: -100,
        happinessDelta: 80,
        intoxDelta: 48,
        energyDelta: -15,
        durationMinutes: 210,
      },
    ],
  },
];

export function getNightclubById(id?: string | null): NightclubSpec {
  return NIGHTCLUBS_CATALOG.find((c) => c.id === id) ?? NIGHTCLUBS_CATALOG[0];
}




