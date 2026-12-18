import {
  AiCompanyDriver,
  CargoTypeId,
  CompanyBaseTierSpec,
  CompanyBonusPolicyTier,
  FreightOrder,
  TrailerTypeId,
  TruckBodyVariantSpec,
  TruckCatalogSpec,
  TruckCourseQuestion,
  TruckCourseSpec,
  TruckingCourseId,
  TruckJobOffer,
  TruckPracticalTask,
  UsedTruckOffer,
} from './truckingTypes';

// ============================================================================
// REAL GENERATED PHOTOGRAPHY PATHS (PHASE 1) & CATEGORY C TRUCK PHOTOS
// ============================================================================
export const TRUCK_MEDIA = {
  scaniaExt: '/src/assets/images/truck_scania_ext_1796759900833.jpg',
  scaniaR500Ext: '/src/assets/images/truck_scania_r500_ext_1796766302498.jpg',
  volvoExt: '/src/assets/images/truck_volvo_ext_1796759899972.jpg',
  mercedesExt: '/src/assets/images/truck_mercedes_ext_1796759901657.jpg',
  mercedesHeavyExt: '/src/assets/images/truck_mercedes_actros_heavy_ext_1796766303044.jpg',
  dafXgPlusExt: '/src/assets/images/truck_daf_xgplus_ext_1796766303980.jpg',
  dafXdExt: '/src/assets/images/truck_daf_xd_ext_1796766303496.jpg',
  ivecoSwayExt: '/src/assets/images/truck_iveco_sway_ext_1796766303756.jpg',
  ivecoXwayExt: '/src/assets/images/truck_iveco_xway_ext_1796766303534.jpg',
  euroFleetExt: '/src/assets/images/truck_euro_fleet_ext_1796759901889.jpg',
  interiorModern: '/src/assets/images/truck_interior_modern_1796759903454.jpg',
  interiorPremium: '/src/assets/images/truck_interior_premium_1796759904136.jpg',
  catcAtegoNew: '/assets/aistudio/1796867157032_dc106adc.jpg',
  catcManNew: '/assets/aistudio/1796867159558_0ae4e8b8.jpg',
  catcIvecoNew: '/assets/aistudio/1796867160896_22a334e1.jpg',
  catcAtegoUsed: '/assets/aistudio/1796867162792_d9635ebf.jpg',
  catcManUsed: '/assets/aistudio/1796867164667_3ea1d7b1.jpg',
  catcIvecoUsed: '/assets/aistudio/1796867166474_6ffa8822.jpg',
} as const;

// ============================================================================
// COSTS & EU 561/2006 CONSTANTS
// ============================================================================
export const MEDICAL_EXAM_PRICE = 250;
export const PSYCH_EXAM_PRICE = 200;
export const DRIVER_CARD_FEE = 175;
export const COMPANY_FOUNDING_COST = 35000;
export const COMPANY_MIN_ORDERS = 3;
export const COMPANY_MIN_KM = 1500;
export const DIESEL_PRICE_PER_LITER = 6.35;

export const EU_TACHO_LIMITS = {
  CONTINUOUS_DRIVE_MAX_MIN: 270, // 4h 30m
  REQUIRED_BREAK_MIN: 45, // 45m (or 15m + 30m)
  SPLIT_BREAK_PART1_MIN: 15,
  SPLIT_BREAK_PART2_MIN: 30,
  DAILY_DRIVE_STD_MIN: 540, // 9h
  DAILY_DRIVE_EXT_MIN: 600, // 10h (max 2x/week)
  MAX_EXTENDED_DAYS_PER_WEEK: 2,
  WEEKLY_DRIVE_MAX_MIN: 3360, // 56h
  BIWEEKLY_DRIVE_MAX_MIN: 5400, // 90h
  DAILY_REST_STD_MIN: 660, // 11h
  DAILY_REST_REDUCED_MIN: 540, // 9h
  WEEKLY_REST_STD_MIN: 2700, // 45h
  WEEKLY_REST_REDUCED_MIN: 1440, // 24h
} as const;

// ============================================================================
// TRAILER & CARGO CATALOG
// ============================================================================
export const TRAILER_SPECS: Record<
  TrailerTypeId,
  {
    id: TrailerTypeId;
    name: string;
    buyPrice: number;
    maxTons: number;
    requiresCatCE: boolean;
    description: string;
  }
> = {
  curtainsider: {
    id: 'curtainsider',
    name: 'Naczepa Firanka / Plandeka 13.6m',
    buyPrice: 125000,
    maxTons: 24,
    requiresCatCE: true,
    description: 'Uniwersalna naczepa paletowa (33 europalety) z bocznym i tylnym załadunkiem.',
  },
  reefer: {
    id: 'reefer',
    name: 'Naczepa Chłodnia ATP (Thermo King)',
    buyPrice: 215000,
    maxTons: 22,
    requiresCatCE: true,
    description: 'Izoterma z niezależnym agregatem chłodniczym (-25°C do +15°C) i termografem.',
  },
  tanker: {
    id: 'tanker',
    name: 'Cysterna paliwowo-chemiczna ADR',
    buyPrice: 285000,
    maxTons: 26,
    requiresCatCE: true,
    description: 'Wielokomorowa cysterna aluminiowa z certyfikatem TDT i wyposażeniem ADR.',
  },
  tipper: {
    id: 'tipper',
    name: 'Naczepa Wywrotka Aluminiowa 35 m³',
    buyPrice: 165000,
    maxTons: 27,
    requiresCatCE: true,
    description: 'Wzmocniona wywrotka do przewozu kruszyw, żwiru, węgla, piasku i materiałów sypkich.',
  },
  car_carrier: {
    id: 'car_carrier',
    name: 'Laweta / Autotransporter Lohr (8 aut)',
    buyPrice: 260000,
    maxTons: 20,
    requiresCatCE: true,
    description: 'Dwupoziomowa zabudowa hydrauliczna (laweta) do przewozu samochodów osobowych i dostawczych.',
  },
  container: {
    id: 'container',
    name: 'Podwozie podkontenerowe 40ft HC',
    buyPrice: 138000,
    maxTons: 28,
    requiresCatCE: true,
    description: 'Rama rozsuwana z zamkami twist-lock do kontenerów morskich z portów.',
  },
  lowboy: {
    id: 'lowboy',
    name: 'Naczepa niskopodwoziowa 4-osiowa',
    buyPrice: 340000,
    maxTons: 42,
    requiresCatCE: true,
    description: 'Wzmocniona platforma z osiami skrętnymi pod maszyny budowlane i ponadgabaryty.',
  },
};

export const CARGO_CATALOG: Record<
  CargoTypeId,
  {
    id: CargoTypeId;
    label: string;
    trailerType: TrailerTypeId;
    requiresAdr: boolean;
    reeferTargetTempC: number | null;
    ratePerKm: number;
    weightRange: [number, number];
  }
> = {
  food: {
    id: 'food',
    label: 'Żywność pakowana i napoje',
    trailerType: 'curtainsider',
    requiresAdr: false,
    reeferTargetTempC: null,
    ratePerKm: 6.4,
    weightRange: [12, 22],
  },
  construction: {
    id: 'construction',
    label: 'Materiały budowlane (stal, cegła, cement)',
    trailerType: 'curtainsider',
    requiresAdr: false,
    reeferTargetTempC: null,
    ratePerKm: 6.8,
    weightRange: [18, 24],
  },
  bulk_aggregates: {
    id: 'bulk_aggregates',
    label: 'Kruszywa drogowe, żwir i piasek kwarcowy',
    trailerType: 'tipper',
    requiresAdr: false,
    reeferTargetTempC: null,
    ratePerKm: 7.3,
    weightRange: [21, 26],
  },
  cars: {
    id: 'cars',
    label: 'Samochody osobowe z fabryki (8 szt.)',
    trailerType: 'car_carrier',
    requiresAdr: false,
    reeferTargetTempC: null,
    ratePerKm: 8.4,
    weightRange: [14, 19],
  },
  containers: {
    id: 'containers',
    label: 'Kontener morski 40ft (elektronika/AGD)',
    trailerType: 'container',
    requiresAdr: false,
    reeferTargetTempC: null,
    ratePerKm: 7.4,
    weightRange: [16, 26],
  },
  fuel: {
    id: 'fuel',
    label: 'Paliwa płynne (ON / Pb95 — cysterna)',
    trailerType: 'tanker',
    requiresAdr: true,
    reeferTargetTempC: null,
    ratePerKm: 9.8,
    weightRange: [20, 25],
  },
  hazmat: {
    id: 'hazmat',
    label: 'Towary niebezpieczne ADR (chemikalia kl. 3/8)',
    trailerType: 'tanker',
    requiresAdr: true,
    reeferTargetTempC: null,
    ratePerKm: 11.2,
    weightRange: [15, 24],
  },
  machinery: {
    id: 'machinery',
    label: 'Maszyny przemysłowe i ponadgabaryty',
    trailerType: 'lowboy',
    requiresAdr: false,
    reeferTargetTempC: null,
    ratePerKm: 12.6,
    weightRange: [26, 40],
  },
  refrigerated: {
    id: 'refrigerated',
    label: 'Produkty chłodnicze i mrożonki',
    trailerType: 'reefer',
    requiresAdr: false,
    reeferTargetTempC: -18,
    ratePerKm: 8.6,
    weightRange: [14, 21],
  },
};

// ============================================================================
// DRIVING SCHOOL COURSES (C, C+E, KOD 95, ADR)
// ============================================================================
export const TRUCKING_COURSES: Record<TruckingCourseId, TruckCourseSpec> = {
  cat_c: {
    id: 'cat_c',
    title: 'Prawo jazdy kat. C (pojazdy powyżej 3,5 t)',
    shortTitle: 'Kategoria C',
    price: 4200,
    retakeExamFee: 320,
    minAge: 18,
    requiresCatB: true,
    requiresMedical: true,
    requiresPsych: true,
    prerequisiteCourseIds: [],
    totalTheoryLessons: 4,
    theoryPassPct: 80,
    practicalPassPct: 75,
    validityYears: 5,
    description:
      'Pełne szkolenie kierowcy ciężarówki solówki (>3,5 t DMC): budowa pojazdu ciężarowego, hamulce pneumatyczne, załadunek i egzamin państwowy.',
    lessons: [
      {
        title: '1. Dopuszczalna masa całkowita i naciski na osie',
        summary: 'Limity DMC ciężarówek 2- i 3-osiowych, oznaczenia tonażowe B-5/B-18 oraz rozkład masy ładunku na skrzyni.',
        keyRule: 'Przeciążenie osi napędowej skutkuje karą ITD i natychmiastowym zakazem dalszej jazdy.',
      },
      {
        title: '2. Układ hamulcowy pneumatyczny i retarder',
        summary: 'Zasada działania sprężarki, obwodów powietrza, hamulca silnikowego i retardera na długich zjazdach.',
        keyRule: 'Na zjazdach górskich używaj retardera i niskiego biegu, aby nie przegrzać hamulców zasadniczych.',
      },
      {
        title: '3. Prędkości dopuszczalne dla ciężarówek w Polsce',
        summary: '50 km/h w obszarze zabudowanym, 70 km/h poza zabudowanym jednojezdniowym oraz 80 km/h na ekspresówkach i autostradach.',
        keyRule: 'Ogranicznik prędkości w ciężarówce jest fabrycznie ustawiony na 89–90 km/h.',
      },
      {
        title: '4. Obsługa codzienna i zabezpieczenie ładunku',
        summary: 'Kontrola opon, świateł, płynów, pasów transportowych z atestem EN 12195-2 i mat antypoślizgowych.',
        keyRule: 'Przed ruszeniem kierowca odpowiada za stan techniczny i spięcie ładunku.',
      },
    ],
    theoryQuestions: [
      {
        id: 'c_q1',
        question: 'Jaka jest maksymalna dopuszczalna prędkość samochodu ciężarowego powyżej 3,5 t na autostradzie A1/A2 i drodze ekspresowej S7/S8 w Polsce?',
        options: ['80 km/h', '100 km/h', '120 km/h'],
        correctIndex: 0,
        explanation: 'Zgodnie z polskim Prawem o ruchu drogowym ciężarówki >3,5 t mogą jechać maks. 80 km/h na autostradzie i drodze ekspresowej.',
      },
      {
        id: 'c_q2',
        question: 'Czego należy używać podczas długiego zjazdu ze stromego wzniesienia (np. na trasie górskiej DK-28) załadowaną ciężarówką?',
        options: [
          'Jazdy na biegu jałowym (luzie)',
          'Hamulca silnikowego / retardera oraz odpowiednio niskiego biegu',
          'Wyłącznie hamulca postojowego',
        ],
        correctIndex: 1,
        explanation: 'Retarder i hamulec silnikowy chronią klocki oraz tarcze przed przegrzaniem i utratą skuteczności.',
      },
      {
        id: 'c_q3',
        question: 'Jaka jest maksymalna dopuszczalna prędkość ciężarówki >3,5 t na zwykłej drodze jednojezdniowej poza obszarem zabudowanym?',
        options: ['50 km/h', '70 km/h', '90 km/h'],
        correctIndex: 1,
        explanation: 'Na drodze jednojezdniowej poza obszarem zabudowanym limit dla pojazdów >3,5 t wynosi 70 km/h.',
      },
      {
        id: 'c_q4',
        question: 'Kiedy ciśnienie w pneumatycznym układzie hamulcowym ciężarówki pozwala bezpiecznie ruszyć na placu manewrowym?',
        options: [
          'Od razu po przekręceniu kluczyka bez czekania',
          'Gdy kontrolka niskiego ciśnienia zgaśnie i manometr wskaże ciśnienie robocze (ok. 8–10 bar)',
          'Przy 2 barach powietrza w zbiornikach',
        ],
        correctIndex: 1,
        explanation: 'Siłowniki sprężynowe zwalniają hamulec postojowy dopiero po nabiciu bezpiecznego ciśnienia roboczego.',
      },
      {
        id: 'c_q5',
        question: 'Co oznacza okrągły znak drogowy B-5 z symbolem ciężarówki i napisem „12 t”?',
        options: [
          'Zakaz wjazdu samochodów ciężarowych o dopuszczalnej masie całkowitej (DMC) powyżej 12 t',
          'Nakaz jazdy z ładunkiem o masie minimum 12 t',
          'Parking przeznaczony wyłącznie dla 12 ciężarówek',
        ],
        correctIndex: 0,
        explanation: 'Znak B-5 z wartością tonażową dotyczy dopuszczalnej masy całkowitej (DMC) pojazdów ciężarowych.',
      },
      {
        id: 'c_q6',
        question: 'Co oznacza znak B-26 (czerwona ciężarówka obok czarnego auta osobowego)?',
        options: [
          'Zakaz wyprzedzania przez samochody ciężarowe o DMC powyżej 3,5 t',
          'Nakaz wyprzedzania z lewej strony dla ciężarówek',
          'Koniec strefy ograniczonej prędkości',
        ],
        correctIndex: 0,
        explanation: 'Znak B-26 zabrania kierującym samochodami ciężarowymi powyżej 3,5 t wyprzedzania pojazdów silnikowych wielośladowych.',
      },
      {
        id: 'c_q7',
        question: 'Jaka jest dopuszczalna prędkość samochodu ciężarowego powyżej 3,5 t w obszarze zabudowanym (np. w Mieście Głównym), jeśli znaki nie stanowią inaczej?',
        options: ['50 km/h przez całą dobę', '70 km/h przez całą dobę', '30 km/h przez całą dobę'],
        correctIndex: 0,
        explanation: 'W obszarze zabudowanym dopuszczalna prędkość wynosi 50 km/h przez całą dobę również dla pojazdów ciężarowych.',
      },
      {
        id: 'c_q8',
        question: 'Na co szczególnie należy uważać podczas cofania samochodem ciężarowym po łuku na placu manewrowym?',
        options: [
          'Na stałą obserwację obu lusterek bocznych i szerokokątnych oraz zachowanie tylnego zwisu pojazdu względem pachołków i linii',
          'Wyłącznie na prędkościomierz na desce rozdzielczej',
          'Na włączenie świateł drogowych podczas cofania',
        ],
        correctIndex: 0,
        explanation: 'Podczas cofania ciężarówką po łuku należy na bieżąco kontrolować oba lusterka boczne oraz tylny zwis nadwozia.',
      },
    ],
    practicalTasks: [
      {
        id: 'c_p1',
        title: 'Plac manewrowy: Przygotowanie pojazdu i układ pneumatyczny',
        scenario: 'Wsiadasz do ciężarówki egzaminacyjnej 18 t na placu manewrowym. Po odpaleniu silnika świeci czerwona kontrolka ciśnienia powietrza (4,5 bar). Co robisz przed ruszeniem na pas ruchu?',
        options: [
          {
            label: 'Odczekuję na biegu jałowym, aż sprężarka nabije ok. 8–10 bar, zgaśnie alarm i ustawiam lusterka',
            isCorrect: true,
            feedback: 'Prawidłowo! Pełne ciśnienie w układzie pneumatycznym i ustawione lusterka to warunek rozpoczęcia jazdy na placu.',
          },
          {
            label: 'Ruszam od razu na pas ruchu, żeby szybciej nabić powietrze w trakcie jazdy po łuku',
            isCorrect: false,
            feedback: 'Błąd krytyczny — próba jazdy bez pełnego ciśnienia hamulców kończy egzamin na placu.',
          },
          {
            label: 'Wyłączam silnik i próbuję zwolnić hamulec ręczny bez powietrza',
            isCorrect: false,
            feedback: 'Hamulce sprężynowe pozostaną zablokowane bez ciśnienia roboczego.',
          },
        ],
      },
      {
        id: 'c_p2',
        title: 'Plac manewrowy: Jazda po łuku przodem i tyłem',
        scenario: 'Wykonujesz jazdę po łuku ciężarówką na placu manewrowym WORD. Po zatrzymaniu w kopercie końcowej rozpoczynasz cofanie po łuku. Jak prowadzisz obserwację?',
        options: [
          {
            label: 'Obserwuję naprzemiennie lewe i prawe lusterko boczne oraz szerokokątne, pilnując odstępu kół i zwisu od linii oraz pachołków',
            isCorrect: true,
            feedback: 'Wzorowo! Prawidłowa obserwacja w lusterkach i płynne prowadzenie po łuku zaliczają zadanie.',
          },
          {
            label: 'Cofam szybko, patrząc wyłącznie w jedno lusterko po stronie kierowcy',
            isCorrect: false,
            feedback: 'Brak obserwacji prawego lusterka powoduje najechanie na linię lub potrącenie pachołka.',
          },
          {
            label: 'Patrzę wyłącznie w przednią szybę i liczę obroty kierownicy na pamięć',
            isCorrect: false,
            feedback: 'Brak obserwacji otoczenia i lusterek podczas cofania jest błędem egzaminacyjnym.',
          },
        ],
      },
      {
        id: 'c_p3',
        title: 'Plac manewrowy: Parkowanie skośne i cofanie do stanowiska',
        scenario: 'Na placu manewrowym wykonujesz parkowanie skośne (wjazd przodem, wyjazd tyłem). Ze względu na długi rozstaw osi ciężarówki tylna oś ścina zakręt. Jak ustawiasz pojazd?',
        options: [
          {
            label: 'Biorę szerszy łuk przy wjeździe w stanowisko na placu i kontroluję w lusterkach rampowych, by tylne koło nie najechało na linię ani pachołek',
            isCorrect: true,
            feedback: 'Perfekcyjnie! Uwzględnienie zachodzenia tylnej osi na placu manewrowym pozwoliło czysto zaparkować w stanowisku.',
          },
          {
            label: 'Skręcam ostro tuż przy pierwszym pachołku stanowiska bez zapasu na tylną oś',
            isCorrect: false,
            feedback: 'Tylne koło najechało na linię i potrąciło pachołek — próba niezaliczona.',
          },
          {
            label: 'Zatrzymuję pojazd w połowie stanowiska, tak że tylny zwis wystaje poza kopertę',
            isCorrect: false,
            feedback: 'Pojazd musi zmieścić się całym obrysem w wyznaczonym stanowisku na placu.',
          },
        ],
      },
      {
        id: 'c_p4',
        title: 'Plac manewrowy: Ruszanie z miejsca do przodu na wzniesieniu (górka)',
        scenario: 'Zatrzymałeś ciężarówkę na wzniesieniu egzaminacyjnym na placu manewrowym i zaciągnąłeś hamulec postojowy. Jak prawidłowo ruszasz do przodu?',
        options: [
          {
            label: 'Włączam odpowiedni bieg, podnoszę lekko obroty do momentu obciążenia napędu i płynnie zwalniam hamulec postojowy, nie dopuszczając do cofnięcia się pojazdu',
            isCorrect: true,
            feedback: 'Znakomicie! Ciężarówka ruszyła płynnie na wzniesieniu bez stoczenia się do tyłu.',
          },
          {
            label: 'Najpierw zwalniam hamulec ręczny na luzie, a dopiero gdy auto toczy się w dół wrzucam bieg',
            isCorrect: false,
            feedback: 'Pojazd stoczył się do tyłu powyżej 0,2 m — błąd na zadaniu na wzniesieniu.',
          },
          {
            label: 'Ruszam z najwyższego biegu szosowego bez użycia hamulca postojowego',
            isCorrect: false,
            feedback: 'Silnik zgasł, a pojazd cofnął się na wzniesieniu.',
          },
        ],
      },
    ],
  },

  cat_ce: {
    id: 'cat_ce',
    title: 'Prawo jazdy kat. C+E (ciągnik siodłowy z naczepą 40 t)',
    shortTitle: 'Kategoria C+E',
    price: 4900,
    retakeExamFee: 360,
    minAge: 18,
    requiresCatB: true,
    requiresMedical: true,
    requiresPsych: true,
    prerequisiteCourseIds: ['cat_c'],
    totalTheoryLessons: 3,
    theoryPassPct: 80,
    practicalPassPct: 75,
    validityYears: 5,
    description:
      'Uprawnienia na zestawy członowe do 40 ton (ciągnik + naczepa). Egzamin praktyczny odbywa się wyłącznie na placu manewrowym: sprzęganie i rozprzęganie naczepy, jazda po łuku oraz cofanie do stanowiska.',
    lessons: [
      {
        title: '1. Sprzęganie siodła i przewody pneumatyczno-elektryczne na placu',
        summary: 'Prawidłowa kolejność podłączania przewodów (żółty sterujący, czerwony zasilający, EBS, oświetlenie) oraz próba szarpnięcia.',
        keyRule: 'Zawsze wykonuj kontrolę wizualną zamknięcia zamka siodła oraz próbę ruszenia na zaciągniętej naczepie.',
      },
      {
        title: '2. Manewrowanie zestawem 16,5 m na placu manewrowym',
        summary: 'Sterowanie kątem łamania zestawu przy cofaniu po łuku i dokowaniu do stanowiska na placu manewrowym.',
        keyRule: 'Przy cofaniu naczepą kręć kierownicą delikatnie w przeciwną stronę do oczekiwanego skrętu tyłu naczepy.',
      },
      {
        title: '3. Wymiary i dopuszczalne masy zestawów w Polsce i UE',
        summary: 'Maksymalna długość 16,5 m (ciągnik + naczepa), wysokość 4,0 m, szerokość 2,55 m (chłodnia 2,60 m), DMC 40 t.',
        keyRule: 'Zawsze weryfikuj wysokość wiaduktów (<4,0 m) i zakazy wjazdu dla zestawów.',
      },
    ],
    theoryQuestions: [
      {
        id: 'ce_q1',
        question: 'Jaka jest standardowa maksymalna dopuszczalna masa całkowita (DMC) 5-osiowego zestawu (ciągnik + naczepa) w Polsce?',
        options: ['32 tony', '40 ton', '48 ton'],
        correctIndex: 1,
        explanation: 'Standardowe DMC zestawu 5-osiowego (ciągnik + naczepa 3-osiowa) wynosi 40 ton.',
      },
      {
        id: 'ce_q2',
        question: 'Który przewód pneumatyczny między ciągnikiem a naczepą jest przewodem zasilającym (stałe ciśnienie)?',
        options: ['Żółty', 'Czerwony', 'Zielony'],
        correctIndex: 1,
        explanation: 'Przewód czerwony to przewód zasilający, a żółty to przewód sterujący hamulcem roboczym.',
      },
      {
        id: 'ce_q3',
        question: 'Jaka jest maksymalna dopuszczalna wysokość pojazdu ciężarowego z naczepą bez zezwolenia ponadgabarytowego?',
        options: ['3,50 m', '4,00 m', '4,50 m'],
        correctIndex: 1,
        explanation: 'Maksymalna wysokość w przepisach ruchu drogowego w Polsce i UE to 4,00 m.',
      },
      {
        id: 'ce_q4',
        question: 'Po zapięciu naczepy na siodło na placu manewrowym, co należy obowiązkowo sprawdzić przed podniesieniem podpór?',
        options: [
          'Czy radio w kabinie jest włączone',
          'Czy zamek siodła prawidłowo się zatrzasnął i zabezpieczył sworzeń królewski',
          'Czy klimatyzacja chłodzi kabinę',
        ],
        correctIndex: 1,
        explanation: 'Kontrola zamknięcia i zabezpieczenia zamka siodła chroni przed wypięciem naczepy.',
      },
      {
        id: 'ce_q5',
        question: 'Podczas cofania ciągnikiem z naczepą po łuku chcesz, aby tył naczepy skręcił w prawo. W którą stronę najpierw obracasz kierownicę ciągnika?',
        options: [
          'W lewo (przeciwnie do żądanego skrętu tyłu naczepy), a po złamaniu zestawu podążasz za naczepą w prawo',
          'Cały czas maksymalnie w prawo',
          'Kierunek obrotu kierownicy nie wpływa na naczepę',
        ],
        correctIndex: 0,
        explanation: 'Obrót kierownicy w lewo kieruje tył ciągnika w lewo, co wypycha tył naczepy w prawą stronę.',
      },
      {
        id: 'ce_q6',
        question: 'Jaka jest maksymalna dopuszczalna długość zestawu ciągnik siodłowy + naczepa w Polsce?',
        options: ['12,00 m', '16,50 m', '22,00 m'],
        correctIndex: 1,
        explanation: 'Dopuszczalna długość ciągnika siodłowego z naczepą wynosi 16,50 m (a zespołu samochód ciężarowy z przyczepą 18,75 m).',
      },
    ],
    practicalTasks: [
      {
        id: 'ce_p1',
        title: 'Plac manewrowy: Sprzęganie ciągnika siodłowego z naczepą',
        scenario: 'Na placu manewrowym wykonujesz zadanie sprzęgania ciągnika z naczepą. Podjechałeś tyłem i zamek siodła zatrzasnął się na sworzniu królewskim. Co robisz dalej?',
        options: [
          {
            label: 'Sprawdzam zamknięcie i zabezpieczenie siodła, podłączam przewody pneumatyczne i elektryczne, podnoszę podpory naczepy, wyjmuję kliny i sprawdzam światła',
            isCorrect: true,
            feedback: 'Zadanie sprzęgania na placu manewrowym wykonane wzorowo!',
          },
          {
            label: 'Ruszam od razu na łuk bez podnoszenia podpór i bez podłączania przewodów',
            isCorrect: false,
            feedback: 'Błąd krytyczny — naczepa nie ma zasilania hamulców, a opuszczone podpory ulegną zniszczeniu.',
          },
          {
            label: 'Podnoszę podpory, ale nie sprawdzam zabezpieczenia siodła i zostawiam kliny pod kołami',
            isCorrect: false,
            feedback: 'Pozostawienie klinów i brak kontroli zamka siodła to błąd na placu manewrowym.',
          },
        ],
      },
      {
        id: 'ce_p2',
        title: 'Plac manewrowy: Cofanie zestawem po łuku i do stanowiska',
        scenario: 'Podczas cofania zestawem po łuku na placu manewrowym naczepa zaczyna łamać się zbyt mocno w lewą stronę ku linii i pachołkom. Jak korygujesz tor?',
        options: [
          {
            label: 'Obserwując oba lusterka, odbijam kierownicą w lewo (podążając ciągnikiem za naczepą), aby wyprostować zestaw w pasie ruchu',
            isCorrect: true,
            feedback: 'Prawidłowa reakcja! Zestaw wrócił w oś pasa ruchu bez dotknięcia linii i pachołków.',
          },
          {
            label: 'Dokręcam mocniej w prawo i przyspieszam cofanie bez patrzenia w lusterka',
            isCorrect: false,
            feedback: 'Zestaw złamał się („scyzoryk”) i naczepa potrąciła pachołki.',
          },
          {
            label: 'Wychylam się tylko przez lewe okno, całkowicie ignorując prawą stronę naczepy',
            isCorrect: false,
            feedback: 'Prawy narożnik naczepy wyjechał poza pas ruchu na łuku.',
          },
        ],
      },
      {
        id: 'ce_p3',
        title: 'Plac manewrowy: Rozprzęganie naczepy po zakończeniu manewrów',
        scenario: 'Po powrocie do stanowiska na placu manewrowym masz bezpiecznie rozprząc ciągnik od naczepy. Jaka jest prawidłowa kolejność?',
        options: [
          {
            label: 'Zabezpieczam zestaw hamulcem postojowym -> podkładam kliny pod koła naczepy -> opuszczam podpory -> odłączam przewody -> zwalniam zamek siodła i powoli wyjeżdżam',
            isCorrect: true,
            feedback: 'Wzorowo! Naczepa została bezpiecznie zabezpieczona i odpięta na placu manewrowym.',
          },
          {
            label: 'Zwalniam zamek siodła i wyjeżdżam ciągnikiem przed opuszczeniem podpór naczepy',
            isCorrect: false,
            feedback: 'Błąd krytyczny — przód naczepy upadł na płytę placu manewrowego!',
          },
          {
            label: 'Odjeżdżam ciągnikiem z podłączonymi przewodami pneumatycznymi i elektrycznymi',
            isCorrect: false,
            feedback: 'Przewody zostały zerwane przy wyjeździe spod naczepy!',
          },
        ],
      },
    ],
  },

  kod_95: {
    id: 'kod_95',
    title: 'Kwalifikacja zawodowa kierowcy (Kod 95)',
    shortTitle: 'Kod 95',
    price: 3600,
    retakeExamFee: 250,
    minAge: 18,
    requiresCatB: true,
    requiresMedical: true,
    requiresPsych: true,
    prerequisiteCourseIds: ['cat_c'],
    totalTheoryLessons: 4,
    theoryPassPct: 80,
    practicalPassPct: 75,
    validityYears: 5,
    description:
      'Obowiązkowa kwalifikacja wstępna (wpis kodu 95 do prawa jazdy) uprawniająca do zarobkowego przewozu rzeczy oraz wyrobienia Karty Kierowcy.',
    lessons: [
      {
        title: '1. Rozporządzenie (WE) 561/2006 — Czas jazdy i przerwy',
        summary: '4,5 h jazdy ciągłej -> 45 min przerwy (lub 15+30 min). Maks. 9 h dziennie (2× w tyg. 10 h), 56 h tygodniowo, 90 h w 2 tygodnie.',
        keyRule: 'Przekroczenie 4h30m ciągłej jazdy bez przerwy od razu zapisuje naruszenie na karcie kierowcy.',
      },
      {
        title: '2. Odpoczynki dzienne i tygodniowe oraz obsługa tachografu',
        summary: 'Odpoczynek dzienny regularny 11 h (skrócony 9 h max 3×), tygodniowy 45 h (skrócony 24 h z rekompensatą).',
        keyRule: 'Karta kierowcy musi być w slocie 1 przed każdym ruszeniem pojazdu objętego tachografem.',
      },
      {
        title: '3. Dokumenty przewozowe (list przewozowy CMR)',
        summary: 'Wypełnianie pól CMR, sprawdzanie wagi, liczby palet, wpisywanie zastrzeżeń przy uszkodzonym opakowaniu.',
        keyRule: 'Brak listu CMR podczas kontroli ITD grozi mandatem dla kierowcy i firmy.',
      },
      {
        title: '4. Eco-driving i bezpieczeństwo mocowania ładunków',
        summary: 'Jazda na zielonym polu obrotomierza, przewidywanie ruchu, mocowanie metodą opasania i ryglowania.',
        keyRule: 'Płynna jazda obniża spalanie nawet o 15% i minimalizuje zużycie opon oraz hamulców.',
      },
    ],
    theoryQuestions: [
      {
        id: 'k95_q1',
        question: 'Po jakim maksymalnym czasie ciągłego prowadzenia pojazdu kierowca musi zrobić przerwę 45 minut?',
        options: ['3 godziny', '4 godziny i 30 minut', '6 godzin'],
        correctIndex: 1,
        explanation: 'Rozporządzenie 561/2006 wymaga co najmniej 45 min przerwy po maks. 4,5 h ciągłej jazdy.',
      },
      {
        id: 'k95_q2',
        question: 'W jaki sposób wolno podzielić obowiązkową przerwę 45-minutową?',
        options: [
          'Najpierw min. 15 minut, następnie min. 30 minut',
          'Najpierw 30 minut, następnie 15 minut',
          'Trzy przerwy po 15 minut',
        ],
        correctIndex: 0,
        explanation: 'Podział przerwy musi zachować kolejność: najpierw co najmniej 15 min, a druga część co najmniej 30 min.',
      },
      {
        id: 'k95_q3',
        question: 'Jaki jest maksymalny łączny czas prowadzenia pojazdu w ciągu dwóch kolejnych tygodni?',
        options: ['72 godziny', '90 godzin', '112 godzin'],
        correctIndex: 1,
        explanation: 'W pojedynczym tygodniu limit to 56 h, ale w dwóch kolejnych tygodniach łącznie nie więcej niż 90 h.',
      },
      {
        id: 'k95_q4',
        question: 'Ile razy w tygodniu można wydłużyć dzienny czas jazdy z 9 godzin do 10 godzin?',
        options: ['Maksymalnie dwa razy w tygodniu', 'Cztery razy w tygodniu', 'Codziennie'],
        correctIndex: 0,
        explanation: 'Dzienny czas jazdy można przedłużyć do 10 godzin nie częściej niż dwa razy w tygodniu.',
      },
      {
        id: 'k95_q5',
        question: 'Jaki tryb tachografu należy ustawić podczas załadunku towaru lub zabezpieczania ładunku pasami?',
        options: ['Odpoczynek (łóżko)', 'Inna praca (skrzyżowane młotki)', 'Jazda'],
        correctIndex: 1,
        explanation: 'Załadunek, spięcie ładunku i formalności magazynowe to „Inna praca” (symbol skrzyżowanych młotków).',
      },
      {
        id: 'k95_q6',
        question: 'Ile wynosi regularny dzienny okres odpoczynku kierowcy zawodowego?',
        options: ['Co najmniej 11 nieprzerwanych godzin', 'Co najmniej 6 godzin', 'Co najmniej 8 godzin'],
        correctIndex: 0,
        explanation: 'Regularny dzienny okres odpoczynku wynosi co najmniej 11 godzin.',
      },
    ],
    practicalTasks: [
      {
        id: 'k95_p1',
        title: 'Plac szkoleniowy: Obsługa tachografu cyfrowego i planowanie pauzy',
        scenario: 'W symulatorze tachografu na placu szkoleniowym widzisz czas jazdy ciągłej 4h 15m. Do celu zostało jeszcze 40 minut jazdy. Co wybierasz?',
        options: [
          {
            label: 'Zjeżdżam na najbliższy parking MOP, przełączam tachograf na Odpoczynek i odbieram pełne 45 min pauzy',
            isCorrect: true,
            feedback: 'Świetna decyzja! Unikasz przekroczenia 4h30m i mandatu ITD.',
          },
          {
            label: 'Kontynuuję jazdę bez przerwy przez kolejne 40 minut',
            isCorrect: false,
            feedback: 'Naruszenie zapisze się na karcie kierowcy i wygeneruje mandat.',
          },
          {
            label: 'Wyjmuję kartę kierowcy z tachografu podczas jazdy',
            isCorrect: false,
            feedback: 'Jazda bez karty kierowcy to jedno z najpoważniejszych wykroczeń transportowych.',
          },
        ],
      },
      {
        id: 'k95_p2',
        title: 'Plac szkoleniowy: Mocowanie ładunku i kontrola listu CMR',
        scenario: 'Na stanowisku załadunkowym na placu magazynier załadował 28 palet, a w liście CMR wpisał 30 palet. Jak postępujesz?',
        options: [
          {
            label: 'Wpisuję pisemne zastrzeżenie w polu 18 listu CMR (faktyczna liczba palet: 28) oraz zabezpieczam palety pasami przed ruszeniem',
            isCorrect: true,
            feedback: 'Brawo! Wpis w polu 18 CMR chroni kierowcę i przewoźnika, a pasy stabilizują ładunek.',
          },
          {
            label: 'Podpisuję bez uwag, żeby nie tracić czasu',
            isCorrect: false,
            feedback: 'Odpowiadasz za brakujące 2 palety przy rozładunku.',
          },
          {
            label: 'Wyrzucam list CMR i jadę bez dokumentów przewozowych',
            isCorrect: false,
            feedback: 'Brak dokumentu przewozowego w kabinie podlega karze podczas kontroli.',
          },
        ],
      },
    ],
  },

  adr: {
    id: 'adr',
    title: 'Szkolenie ADR (Podstawowy + Cysterny)',
    shortTitle: 'Uprawnienia ADR',
    price: 2600,
    retakeExamFee: 280,
    minAge: 18,
    requiresCatB: true,
    requiresMedical: true,
    requiresPsych: true,
    prerequisiteCourseIds: ['cat_c', 'kod_95'],
    totalTheoryLessons: 3,
    theoryPassPct: 80,
    practicalPassPct: 80,
    validityYears: 5,
    description:
      'Specjalistyczne zaświadczenie ADR uprawniające do przewozu paliw płynnych (ON, benzyna) oraz chemikaliów niebezpiecznych w sztukach i cysternach.',
    lessons: [
      {
        title: '1. Klasy materiałów niebezpiecznych i tablice pomarańczowe',
        summary: 'Oznaczenie kodu zagrożenia (numer Kemlera) i numeru UN (np. 33/1203 benzyna, 30/1202 olej napędowy).',
        keyRule: 'Tablice pomarańczowe muszą być czyste, czytelne i odsłonięte tylko podczas przewozu ładunku ADR.',
      },
      {
        title: '2. Wyposażenie ochronne pojazdu ADR i instrukcje pisemne',
        summary: 'Gaśnice z aktualnym przeglądem, kliny, kamizelki, latarka nieiskrząca, płyn do płukania oczu, sorbenty i instrukcja 4-stronicowa.',
        keyRule: 'Brak obowiązkowego wyposażenia ADR podczas kontroli ITD zatrzymuje transport.',
      },
      {
        title: '3. Przewóz w cysternach i zakazy w tunelach (kody B/C/D/E)',
        summary: 'Zjawisko falowania cieczy w komorach cysterny, uziemienie podczas nalewu i przestrzeganie ograniczeń tunelowych.',
        keyRule: 'Cysterna w 50% pusta ma najwyższe ryzyko utraty stateczności na zakręcie.',
      },
    ],
    theoryQuestions: [
      {
        id: 'adr_q1',
        question: 'Co oznacza numer rozpoznawczy zagrożenia „33” nad numerem UN „1203” na tablicy pomarańczowej cysterny?',
        options: [
          'Ciecz bardzo łatwo palna (benzyna)',
          'Gaz trujący pod ciśnieniem',
          'Żywność chłodnicza',
        ],
        correctIndex: 0,
        explanation: 'Podwojona cyfra 3 oznacza bardzo łatwo palną ciecz (benzyna silnikowa UN 1203).',
      },
      {
        id: 'adr_q2',
        question: 'Gdzie w kabinie ciężarówki ADR muszą znajdować się pisemne instrukcje dla kierowcy?',
        options: [
          'W zamkniętej skrzyni pod naczepą',
          'W łatwo dostępnym miejscu wewnątrz kabiny załogi, w języku zrozumiałym dla kierowcy',
          'Wyłącznie w biurze spedytora',
        ],
        correctIndex: 1,
        explanation: 'Instrukcje pisemne ADR muszą być pod ręką w kabinie na wypadek awarii lub wycieku.',
      },
      {
        id: 'adr_q3',
        question: 'Jakie zachowanie jest bezwzględnie zabronione podczas załadunku i rozładunku paliw ADR?',
        options: [
          'Podłączenie uziemienia cysterny',
          'Palenie papierosów, używanie otwartego ognia i nieatestowanych źródeł iskier',
          'Założenie okularów ochronnych i rękawic',
        ],
        correctIndex: 1,
        explanation: 'Opary paliw tworzą mieszaninę wybuchową — obowiązuje absolutny zakaz ognia i palenia.',
      },
      {
        id: 'adr_q4',
        question: 'Co musi zrobić kierowca cysterny przed rozpoczęciem nalewu paliwa na stanowisku?',
        options: [
          'Zostawić silnik uruchomiony na wysokich obrotach',
          'Zaciągnąć hamulec postojowy, wyłączyć silnik i podłączyć przewód uziemiający cysterny',
          'Zdjąć tablice pomarańczowe przed nalewem',
        ],
        correctIndex: 1,
        explanation: 'Uziemienie wyrównuje potencjały elektrostatyczne i zapobiega przeskokowi iskry.',
      },
      {
        id: 'adr_q5',
        question: 'Co należy zrobić z pomarańczowymi tablicami ADR po całkowitym rozładowaniu i oczyszczeniu pojazdu z towaru niebezpiecznego?',
        options: [
          'Zasłonić je, zamknąć lub zdjąć, aby nie wprowadzać w błąd służb ratowniczych',
          'Zostawić je odsłonięte na stałe przez cały rok',
          'Zamalować czarnym sprayem',
        ],
        correctIndex: 0,
        explanation: 'Gdy pojazd nie przewozi towarów niebezpiecznych (lub został oczyszczony), tablice ADR muszą być zamknięte lub zdjęte.',
      },
    ],
    practicalTasks: [
      {
        id: 'adr_p1',
        title: 'Plac ćwiczeń ADR: Procedura przy wycieku z zaworu cysterny',
        scenario: 'Podczas ćwiczenia na placu manewrowym zauważasz kapanie paliwa (UN 1202) z zaworu spustowego cysterny. Jak reagujesz?',
        options: [
          {
            label: 'Wyłączam silnik i główny wyłącznik prądu (hebel), zakładam środki ochrony z walizki ADR, zabezpieczam studzienkę matą/sorbentem i powiadamiam 112',
            isCorrect: true,
            feedback: 'Wzorowa procedura ADR na placu ćwiczeń — priorytetem jest odcięcie zapłonu i ochrona przed skażeniem.',
          },
          {
            label: 'Wsiadam do kabiny i próbuję wyjechać z placu z cieknącym zaworem',
            isCorrect: false,
            feedback: 'Uruchomienie pojazdu przy wycieku paliwa ADR stwarza bezpośrednie zagrożenie pożarowe.',
          },
          {
            label: 'Oświetlam zawór zapalniczką, żeby dokładnie obejrzeć uszczelkę',
            isCorrect: false,
            feedback: 'Użycie otwartego ognia przy oparach paliwa grozi wybuchem!',
          },
        ],
      },
    ],
  },
};

export const TRUCKING_COURSE_ORDER: TruckingCourseId[] = ['cat_c', 'cat_ce', 'kod_95', 'adr'];

/**
 * Draws a randomized set of 3-option theory questions for a trucking course
 * and shuffles the 3 answer options of each question while remapping `correctIndex`.
 */
export function drawRandomizedTruckingTheoryQuestions(
  courseId: TruckingCourseId,
  maxQuestions = 5
): TruckCourseQuestion[] {
  const course = TRUCKING_COURSES[courseId];
  if (!course) return [];

  const pool = [...course.theoryQuestions];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, Math.min(maxQuestions, pool.length)).map((q) => {
    const rawOptions = q.options.slice(0, 3);
    const indexed = rawOptions.map((text, idx) => ({
      text,
      isCorrect: idx === q.correctIndex,
    }));
    for (let i = indexed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
    }
    return {
      ...q,
      options: indexed.map((item) => item.text),
      correctIndex: Math.max(
        0,
        indexed.findIndex((item) => item.isCorrect)
      ),
    };
  });
}

/**
 * Draws randomized practical maneuvering-yard tasks for a trucking course
 * and shuffles the answer options of each task.
 */
export function drawRandomizedTruckingPracticalTasks(
  courseId: TruckingCourseId
): TruckPracticalTask[] {
  const course = TRUCKING_COURSES[courseId];
  if (!course) return [];

  const pool = [...course.practicalTasks];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.map((task) => {
    const opts = [...task.options];
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return {
      ...task,
      options: opts,
    };
  });
}

// ============================================================================
// CATEGORY C SOLO RIGID TRUCKS (BEZ NACZEPY, KAT. C, RÓŻNE ZABUDOWY)
// ============================================================================
export const CAT_C_BODY_VARIANTS: Record<string, TruckBodyVariantSpec[]> = {
  catc_mb_atego_1224_2025: [
    {
      id: 'atego25_kontener',
      bodyType: 'kontener',
      bodyTypeLabel: 'Kontener',
      wheelbaseLabel: '4760 mm',
      cargoLengthM: 7.22,
      cargoWidthM: 2.48,
      cargoHeightM: 2.42,
      cargoVolumeM3: 43.33,
      payloadKg: 5680,
      priceDeltaPln: 0,
    },
    {
      id: 'atego25_plandeka',
      bodyType: 'plandeka',
      bodyTypeLabel: 'Plandeka',
      wheelbaseLabel: '5360 mm',
      cargoLengthM: 7.75,
      cargoWidthM: 2.49,
      cargoHeightM: 2.65,
      cargoVolumeM3: 51.14,
      payloadKg: 5840,
      priceDeltaPln: -6000,
    },
    {
      id: 'atego25_chlodnia',
      bodyType: 'chlodnia',
      bodyTypeLabel: 'Chłodnia',
      wheelbaseLabel: '4760 mm',
      cargoLengthM: 7.1,
      cargoWidthM: 2.44,
      cargoHeightM: 2.34,
      cargoVolumeM3: 40.54,
      payloadKg: 5120,
      priceDeltaPln: 28000,
    },
    {
      id: 'atego25_skrzynia',
      bodyType: 'skrzynia',
      bodyTypeLabel: 'Skrzynia otwarta',
      wheelbaseLabel: '4160 mm',
      cargoLengthM: 6.45,
      cargoWidthM: 2.47,
      cargoHeightM: 0.8,
      cargoVolumeM3: 12.75,
      payloadKg: 6290,
      priceDeltaPln: -14000,
    },
  ],
  catc_man_tgl_12250_2025: [
    {
      id: 'tgl25_kontener',
      bodyType: 'kontener',
      bodyTypeLabel: 'Kontener',
      wheelbaseLabel: '4850 mm',
      cargoLengthM: 7.34,
      cargoWidthM: 2.49,
      cargoHeightM: 2.46,
      cargoVolumeM3: 44.96,
      payloadKg: 5790,
      priceDeltaPln: 0,
    },
    {
      id: 'tgl25_plandeka',
      bodyType: 'plandeka',
      bodyTypeLabel: 'Plandeka',
      wheelbaseLabel: '5200 mm',
      cargoLengthM: 7.62,
      cargoWidthM: 2.5,
      cargoHeightM: 2.7,
      cargoVolumeM3: 51.44,
      payloadKg: 5920,
      priceDeltaPln: -5500,
    },
    {
      id: 'tgl25_chlodnia',
      bodyType: 'chlodnia',
      bodyTypeLabel: 'Chłodnia',
      wheelbaseLabel: '4850 mm',
      cargoLengthM: 7.2,
      cargoWidthM: 2.45,
      cargoHeightM: 2.38,
      cargoVolumeM3: 41.98,
      payloadKg: 5210,
      priceDeltaPln: 29500,
    },
    {
      id: 'tgl25_skrzynia',
      bodyType: 'skrzynia',
      bodyTypeLabel: 'Skrzynia otwarta',
      wheelbaseLabel: '4200 mm',
      cargoLengthM: 6.55,
      cargoWidthM: 2.48,
      cargoHeightM: 0.85,
      cargoVolumeM3: 13.81,
      payloadKg: 6380,
      priceDeltaPln: -12500,
    },
  ],
  catc_iveco_eurocargo_ml120e25_2025: [
    {
      id: 'ec25_kontener',
      bodyType: 'kontener',
      bodyTypeLabel: 'Kontener',
      wheelbaseLabel: '4815 mm',
      cargoLengthM: 7.18,
      cargoWidthM: 2.47,
      cargoHeightM: 2.4,
      cargoVolumeM3: 42.56,
      payloadKg: 5640,
      priceDeltaPln: 0,
    },
    {
      id: 'ec25_plandeka',
      bodyType: 'plandeka',
      bodyTypeLabel: 'Plandeka',
      wheelbaseLabel: '5175 mm',
      cargoLengthM: 7.54,
      cargoWidthM: 2.48,
      cargoHeightM: 2.62,
      cargoVolumeM3: 48.99,
      payloadKg: 5760,
      priceDeltaPln: -5000,
    },
    {
      id: 'ec25_chlodnia',
      bodyType: 'chlodnia',
      bodyTypeLabel: 'Chłodnia',
      wheelbaseLabel: '4815 mm',
      cargoLengthM: 7.05,
      cargoWidthM: 2.43,
      cargoHeightM: 2.32,
      cargoVolumeM3: 39.75,
      payloadKg: 5080,
      priceDeltaPln: 27000,
    },
    {
      id: 'ec25_skrzynia',
      bodyType: 'skrzynia',
      bodyTypeLabel: 'Skrzynia otwarta',
      wheelbaseLabel: '4185 mm',
      cargoLengthM: 6.32,
      cargoWidthM: 2.46,
      cargoHeightM: 0.78,
      cargoVolumeM3: 12.13,
      payloadKg: 6210,
      priceDeltaPln: -13500,
    },
  ],
  used_truck_mb_atego_1224: [
    {
      id: 'atego16_kontener',
      bodyType: 'kontener',
      bodyTypeLabel: 'Kontener',
      wheelbaseLabel: '4760 mm',
      cargoLengthM: 7.16,
      cargoWidthM: 2.47,
      cargoHeightM: 2.39,
      cargoVolumeM3: 42.27,
      payloadKg: 5590,
      priceDeltaPln: 0,
    },
    {
      id: 'atego16_plandeka',
      bodyType: 'plandeka',
      bodyTypeLabel: 'Plandeka',
      wheelbaseLabel: '5360 mm',
      cargoLengthM: 7.68,
      cargoWidthM: 2.48,
      cargoHeightM: 2.6,
      cargoVolumeM3: 49.52,
      payloadKg: 5730,
      priceDeltaPln: -3000,
    },
    {
      id: 'atego16_chlodnia',
      bodyType: 'chlodnia',
      bodyTypeLabel: 'Chłodnia',
      wheelbaseLabel: '4760 mm',
      cargoLengthM: 7.02,
      cargoWidthM: 2.42,
      cargoHeightM: 2.31,
      cargoVolumeM3: 39.24,
      payloadKg: 4990,
      priceDeltaPln: 12000,
    },
    {
      id: 'atego16_skrzynia',
      bodyType: 'skrzynia',
      bodyTypeLabel: 'Skrzynia otwarta',
      wheelbaseLabel: '4160 mm',
      cargoLengthM: 6.38,
      cargoWidthM: 2.45,
      cargoHeightM: 0.75,
      cargoVolumeM3: 11.72,
      payloadKg: 6180,
      priceDeltaPln: -6500,
    },
  ],
  used_truck_man_tgl_12220: [
    {
      id: 'tgl15_kontener',
      bodyType: 'kontener',
      bodyTypeLabel: 'Kontener',
      wheelbaseLabel: '4500 mm',
      cargoLengthM: 6.88,
      cargoWidthM: 2.46,
      cargoHeightM: 2.36,
      cargoVolumeM3: 39.94,
      payloadKg: 5650,
      priceDeltaPln: 0,
    },
    {
      id: 'tgl15_plandeka',
      bodyType: 'plandeka',
      bodyTypeLabel: 'Plandeka',
      wheelbaseLabel: '4850 mm',
      cargoLengthM: 7.28,
      cargoWidthM: 2.48,
      cargoHeightM: 2.58,
      cargoVolumeM3: 46.58,
      payloadKg: 5810,
      priceDeltaPln: -2500,
    },
    {
      id: 'tgl15_chlodnia',
      bodyType: 'chlodnia',
      bodyTypeLabel: 'Chłodnia',
      wheelbaseLabel: '4500 mm',
      cargoLengthM: 6.75,
      cargoWidthM: 2.41,
      cargoHeightM: 2.28,
      cargoVolumeM3: 37.09,
      payloadKg: 5040,
      priceDeltaPln: 10500,
    },
    {
      id: 'tgl15_skrzynia',
      bodyType: 'skrzynia',
      bodyTypeLabel: 'Skrzynia otwarta',
      wheelbaseLabel: '3900 mm',
      cargoLengthM: 6.08,
      cargoWidthM: 2.44,
      cargoHeightM: 0.72,
      cargoVolumeM3: 10.68,
      payloadKg: 6240,
      priceDeltaPln: -5500,
    },
  ],
  used_truck_iveco_eurocargo_120e22: [
    {
      id: 'ec17_kontener',
      bodyType: 'kontener',
      bodyTypeLabel: 'Kontener',
      wheelbaseLabel: '4455 mm',
      cargoLengthM: 6.96,
      cargoWidthM: 2.47,
      cargoHeightM: 2.38,
      cargoVolumeM3: 40.91,
      payloadKg: 5540,
      priceDeltaPln: 0,
    },
    {
      id: 'ec17_plandeka',
      bodyType: 'plandeka',
      bodyTypeLabel: 'Plandeka',
      wheelbaseLabel: '4815 mm',
      cargoLengthM: 7.42,
      cargoWidthM: 2.48,
      cargoHeightM: 2.56,
      cargoVolumeM3: 47.11,
      payloadKg: 5690,
      priceDeltaPln: -2500,
    },
    {
      id: 'ec17_chlodnia',
      bodyType: 'chlodnia',
      bodyTypeLabel: 'Chłodnia',
      wheelbaseLabel: '4455 mm',
      cargoLengthM: 6.84,
      cargoWidthM: 2.42,
      cargoHeightM: 2.3,
      cargoVolumeM3: 38.07,
      payloadKg: 4960,
      priceDeltaPln: 11500,
    },
    {
      id: 'ec17_skrzynia',
      bodyType: 'skrzynia',
      bodyTypeLabel: 'Skrzynia otwarta',
      wheelbaseLabel: '3850 mm',
      cargoLengthM: 6.15,
      cargoWidthM: 2.45,
      cargoHeightM: 0.76,
      cargoVolumeM3: 11.45,
      payloadKg: 6120,
      priceDeltaPln: -5000,
    },
  ],
};

// ============================================================================
// TRUCK DEALERSHIP CATALOG (NEW CAT. C RIGID TRUCKS + TRACTORS)
// ============================================================================
export const TRUCK_DEALERSHIP_CATALOG: TruckCatalogSpec[] = [
  // --- NOWE CIĘŻARÓWKI KAT. C (SOLÓWKI BEZ NACZEPY, 12 T DMC) ---
  {
    id: 'catc_mb_atego_1224_2025',
    brand: 'Mercedes-Benz',
    model: 'Atego 1224 (Kat. C · Solówka)',
    year: 2025,
    price: 390000,
    horsepower: 238,
    displacementL: 7.7,
    engineLabel: '7,7 l Diesel (OM 936)',
    torqueNm: 1000,
    initialMileageKm: 0,
    gearbox: 'PowerShift 3 (automatyczna 8-bieg.)',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś napędowa)',
    gvwTons: 12,
    dmcLabel: '12 000 kg (kat. C, bez naczepy)',
    isNewModel: true,
    requiredLicenseCategory: 'C',
    isSoloRigidTruck: true,
    hasTrailer: false,
    defaultBodyType: 'kontener',
    bodyVariants: CAT_C_BODY_VARIANTS.catc_mb_atego_1224_2025,
    fuelConsumptionLPer100Km: 18.9,
    fuelTankLiters: 280,
    monthlyInsurance: 1180,
    leaseDownPaymentPct: 0.1,
    leaseMonths: 36,
    leaseMonthlyRate: 8450,
    creditDownPaymentPct: 0.15,
    creditDefaultMonths: 48,
    creditAprPct: 8.9,
    exteriorImage: TRUCK_MEDIA.catcAtegoNew,
    interiorImage: TRUCK_MEDIA.interiorModern,
    accentHex: '#475569',
    highlights: 'Fabrycznie nowa solówka kat. C (bez naczepy) — silnik 7,7 l Diesel 238 KM, skrzynia automatyczna i możliwość wyboru zabudowy.',
  },
  {
    id: 'catc_man_tgl_12250_2025',
    brand: 'MAN',
    model: 'TGL 12.250 (Kat. C · Solówka)',
    year: 2025,
    price: 410000,
    horsepower: 250,
    displacementL: 6.9,
    engineLabel: '6,9 l Diesel (D0836)',
    torqueNm: 1050,
    initialMileageKm: 0,
    gearbox: 'MAN TipMatic (automatyczna)',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś napędowa)',
    gvwTons: 12,
    dmcLabel: '12 000 kg (kat. C, bez naczepy)',
    isNewModel: true,
    requiredLicenseCategory: 'C',
    isSoloRigidTruck: true,
    hasTrailer: false,
    defaultBodyType: 'kontener',
    bodyVariants: CAT_C_BODY_VARIANTS.catc_man_tgl_12250_2025,
    fuelConsumptionLPer100Km: 18.4,
    fuelTankLiters: 300,
    monthlyInsurance: 1220,
    leaseDownPaymentPct: 0.1,
    leaseMonths: 36,
    leaseMonthlyRate: 8890,
    creditDownPaymentPct: 0.15,
    creditDefaultMonths: 48,
    creditAprPct: 8.9,
    exteriorImage: TRUCK_MEDIA.catcManNew,
    interiorImage: TRUCK_MEDIA.interiorModern,
    accentHex: '#0F172A',
    highlights: 'Fabrycznie nowy MAN TGL 12.250 na kategorię C (bez naczepy) — 6,9 l Diesel 250 KM, DMC 12 000 kg, automat TipMatic.',
  },
  {
    id: 'catc_iveco_eurocargo_ml120e25_2025',
    brand: 'Iveco',
    model: 'Eurocargo ML120E25 (Kat. C · Solówka)',
    year: 2025,
    price: 380000,
    horsepower: 250,
    displacementL: 6.7,
    engineLabel: '6,7 l Diesel (Tector 7)',
    torqueNm: 850,
    initialMileageKm: 0,
    gearbox: 'HI-TRONIX / Eurotronic (automatyczna)',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś napędowa)',
    gvwTons: 12,
    dmcLabel: '12 000 kg (kat. C, bez naczepy)',
    isNewModel: true,
    requiredLicenseCategory: 'C',
    isSoloRigidTruck: true,
    hasTrailer: false,
    defaultBodyType: 'kontener',
    bodyVariants: CAT_C_BODY_VARIANTS.catc_iveco_eurocargo_ml120e25_2025,
    fuelConsumptionLPer100Km: 19.1,
    fuelTankLiters: 280,
    monthlyInsurance: 1140,
    leaseDownPaymentPct: 0.1,
    leaseMonths: 36,
    leaseMonthlyRate: 8240,
    creditDownPaymentPct: 0.15,
    creditDefaultMonths: 48,
    creditAprPct: 9.1,
    exteriorImage: TRUCK_MEDIA.catcIvecoNew,
    interiorImage: TRUCK_MEDIA.interiorModern,
    accentHex: '#0369A1',
    highlights: 'Fabrycznie nowa ciężarówka bez naczepy na kat. C — IVECO Eurocargo ML120E25 (250 KM, 6,7 l Diesel, DMC 12 000 kg).',
  },

  // --- SCANIA (4 modele) ---
  {
    id: 'scania_r460_super',
    brand: 'Scania',
    model: 'R 460 Super',
    year: 2025,
    price: 585000,
    horsepower: 460,
    displacementL: 12.7,
    torqueNm: 2500,
    initialMileageKm: 0,
    gearbox: 'Opticruise G25CM 14-bieg. automat',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś napędowa)',
    gvwTons: 18,
    dmcLabel: '18 t (zestaw do 40 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 25.4,
    fuelTankLiters: 1250,
    monthlyInsurance: 2150,
    leaseDownPaymentPct: 0.15,
    leaseMonths: 48,
    leaseMonthlyRate: 11850,
    creditDownPaymentPct: 0.2,
    creditDefaultMonths: 48,
    creditAprPct: 9.2,
    exteriorImage: TRUCK_MEDIA.scaniaR500Ext,
    interiorImage: TRUCK_MEDIA.interiorModern,
    accentHex: '#1D4ED8',
    highlights: 'Układ napędowy Super CBE1 o rekordowo niskim spalaniu, kabina R z leżanką i pełnym pakietem ADAS.',
  },
  {
    id: 'scania_s500_super',
    brand: 'Scania',
    model: 'S 500 Super Highline',
    year: 2026,
    price: 645000,
    horsepower: 500,
    displacementL: 12.7,
    torqueNm: 2650,
    initialMileageKm: 0,
    gearbox: 'Opticruise G33CM 14-bieg. automat',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś napędowa)',
    gvwTons: 18,
    dmcLabel: '18 t (zestaw do 40 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 25.9,
    fuelTankLiters: 1400,
    monthlyInsurance: 2350,
    leaseDownPaymentPct: 0.15,
    leaseMonths: 48,
    leaseMonthlyRate: 13050,
    creditDownPaymentPct: 0.2,
    creditDefaultMonths: 48,
    creditAprPct: 9.2,
    exteriorImage: TRUCK_MEDIA.scaniaR500Ext,
    interiorImage: TRUCK_MEDIA.interiorPremium,
    accentHex: '#1E3A8A',
    highlights: 'Płaska podłoga kabiny S Highline, podwójne zbiorniki 1400 L oraz skrzynia G33CM z retarderem R4700D.',
  },
  {
    id: 'scania_r590_v8',
    brand: 'Scania',
    model: 'R 590 V8 6x2',
    year: 2025,
    price: 745000,
    horsepower: 590,
    displacementL: 16.4,
    torqueNm: 3050,
    initialMileageKm: 0,
    gearbox: 'Opticruise G33CM 14-bieg. automat',
    axleConfig: '6x2',
    drivetrainLabel: 'Napęd 6x2 (oś napędowa + wleczona podnoszona)',
    gvwTons: 26,
    dmcLabel: '26 t (zestaw do 44 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 29.8,
    fuelTankLiters: 1200,
    monthlyInsurance: 2590,
    leaseDownPaymentPct: 0.15,
    leaseMonths: 48,
    leaseMonthlyRate: 15080,
    creditDownPaymentPct: 0.2,
    creditDefaultMonths: 48,
    creditAprPct: 9.4,
    exteriorImage: TRUCK_MEDIA.scaniaExt,
    interiorImage: TRUCK_MEDIA.interiorPremium,
    accentHex: '#1D4ED8',
    highlights: 'Kultowe V8 16.4 L w konfiguracji 6x2 pod ciężkie zestawy chłodnicze, cysterny i transport międzynarodowy.',
  },
  {
    id: 'scania_s730_v8',
    brand: 'Scania',
    model: '770 S V8 Highline Heavy',
    year: 2026,
    price: 885000,
    horsepower: 770,
    displacementL: 16.4,
    torqueNm: 3700,
    initialMileageKm: 0,
    gearbox: 'Opticruise G38CH 14-bieg. Heavy',
    axleConfig: '6x4',
    drivetrainLabel: 'Napęd 6x4 (dwie tylne osie napędowe)',
    gvwTons: 33,
    dmcLabel: '33 t (ponadgabaryt do 100 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 33.4,
    fuelTankLiters: 1350,
    monthlyInsurance: 2950,
    leaseDownPaymentPct: 0.15,
    leaseMonths: 48,
    leaseMonthlyRate: 17900,
    creditDownPaymentPct: 0.2,
    creditDefaultMonths: 48,
    creditAprPct: 9.5,
    exteriorImage: TRUCK_MEDIA.scaniaExt,
    interiorImage: TRUCK_MEDIA.interiorPremium,
    accentHex: '#0F172A',
    highlights: 'Najmocniejszy seryjny ciągnik w Europie — 770 KM i 3700 Nm z napędem 6x4 do najcięższych ładunków.',
  },

  // --- MERCEDES-BENZ (4 modele) ---
  {
    id: 'mercedes_actros_f_1845',
    brand: 'Mercedes-Benz',
    model: 'Actros F 1845 LS',
    year: 2025,
    price: 545000,
    horsepower: 449,
    displacementL: 10.7,
    torqueNm: 2200,
    initialMileageKm: 0,
    gearbox: 'PowerShift 3 (12-bieg. automat)',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś hipoidalna)',
    gvwTons: 18,
    dmcLabel: '18 t (zestaw do 40 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 25.8,
    fuelTankLiters: 1180,
    monthlyInsurance: 1980,
    leaseDownPaymentPct: 0.15,
    leaseMonths: 48,
    leaseMonthlyRate: 11050,
    creditDownPaymentPct: 0.2,
    creditDefaultMonths: 48,
    creditAprPct: 8.9,
    exteriorImage: TRUCK_MEDIA.mercedesExt,
    interiorImage: TRUCK_MEDIA.interiorModern,
    accentHex: '#475569',
    highlights: 'Funkcjonalny Actros F z silnikiem OM 470, klasycznym kokpitem i znakomitą ekonomią w trasach krajowych.',
  },
  {
    id: 'mercedes_actros_l_1848_procabin',
    brand: 'Mercedes-Benz',
    model: 'Actros L 1848 ProCabin StreamSpace',
    year: 2026,
    price: 625000,
    horsepower: 476,
    displacementL: 12.8,
    torqueNm: 2300,
    initialMileageKm: 0,
    gearbox: 'PowerShift Advanced (12-bieg. automat)',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś napędowa)',
    gvwTons: 18,
    dmcLabel: '18 t (zestaw do 40 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 25.2,
    fuelTankLiters: 1300,
    monthlyInsurance: 2210,
    leaseDownPaymentPct: 0.15,
    leaseMonths: 48,
    leaseMonthlyRate: 12650,
    creditDownPaymentPct: 0.2,
    creditDefaultMonths: 48,
    creditAprPct: 8.9,
    exteriorImage: TRUCK_MEDIA.mercedesExt,
    interiorImage: TRUCK_MEDIA.interiorModern,
    accentHex: '#334155',
    highlights: 'Nowa aerodynamiczna kabina ProCabin, kamery MirrorCam 2. gen. oraz Active Brake Assist 6.',
  },
  {
    id: 'mercedes_actros_l_1853',
    brand: 'Mercedes-Benz',
    model: 'Actros L 1853 GigaSpace',
    year: 2026,
    price: 675000,
    horsepower: 530,
    displacementL: 12.8,
    torqueNm: 2600,
    initialMileageKm: 0,
    gearbox: 'PowerShift Advanced (12-bieg. automat)',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś napędowa)',
    gvwTons: 18,
    dmcLabel: '18 t (zestaw do 40 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 26.7,
    fuelTankLiters: 1300,
    monthlyInsurance: 2390,
    leaseDownPaymentPct: 0.15,
    leaseMonths: 48,
    leaseMonthlyRate: 13650,
    creditDownPaymentPct: 0.2,
    creditDefaultMonths: 48,
    creditAprPct: 8.9,
    exteriorImage: TRUCK_MEDIA.mercedesExt,
    interiorImage: TRUCK_MEDIA.interiorPremium,
    accentHex: '#475569',
    highlights: 'Flagowa kabina GigaSpace 2,13 m wysokości, Multimedia Cockpit Interactive oraz Predictive Powertrain Control.',
  },
  {
    id: 'mercedes_arocs_3363',
    brand: 'Mercedes-Benz',
    model: 'Arocs 3363 LS SLT Heavy 6x4',
    year: 2026,
    price: 835000,
    horsepower: 625,
    displacementL: 15.6,
    torqueNm: 3000,
    initialMileageKm: 0,
    gearbox: 'PowerShift 3 (16-bieg. + Turbo Retarder)',
    axleConfig: '6x4',
    drivetrainLabel: 'Napęd 6x4 (dwie wzmocnione osie planetarne)',
    gvwTons: 33,
    dmcLabel: '33 t (ponadgabaryt do 120 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 34.2,
    fuelTankLiters: 1100,
    monthlyInsurance: 2820,
    leaseDownPaymentPct: 0.15,
    leaseMonths: 48,
    leaseMonthlyRate: 16900,
    creditDownPaymentPct: 0.2,
    creditDefaultMonths: 48,
    creditAprPct: 9.4,
    exteriorImage: TRUCK_MEDIA.mercedesHeavyExt,
    interiorImage: TRUCK_MEDIA.interiorPremium,
    accentHex: '#1E293B',
    highlights: 'Ciężki ciągnik balastowy ze sprzęgłem Turbo Retarder do transportu maszyn i ładunków specjalnych.',
  },

  // --- DAF (4 modele) ---
  {
    id: 'daf_xd_450',
    brand: 'DAF',
    model: 'XD 450 FT',
    year: 2025,
    price: 515000,
    horsepower: 449,
    displacementL: 10.8,
    torqueNm: 2350,
    initialMileageKm: 0,
    gearbox: 'ZF TraXon 12-bieg. automat',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś napędowa)',
    gvwTons: 18,
    dmcLabel: '18 t (zestaw do 40 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 24.9,
    fuelTankLiters: 1120,
    monthlyInsurance: 1890,
    leaseDownPaymentPct: 0.12,
    leaseMonths: 48,
    leaseMonthlyRate: 10450,
    creditDownPaymentPct: 0.15,
    creditDefaultMonths: 48,
    creditAprPct: 9.1,
    exteriorImage: TRUCK_MEDIA.dafXdExt,
    interiorImage: TRUCK_MEDIA.interiorModern,
    accentHex: '#0284C7',
    highlights: 'International Truck of the Year — ogromna szyba widoczności miejskiej, silnik MX-11 i idealna zwrotność.',
  },
  {
    id: 'daf_xf_480',
    brand: 'DAF',
    model: 'XF 480 FT New Generation',
    year: 2026,
    price: 575000,
    horsepower: 483,
    displacementL: 12.9,
    torqueNm: 2500,
    initialMileageKm: 0,
    gearbox: 'ZF TraXon 12-bieg. automat',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś napędowa)',
    gvwTons: 18,
    dmcLabel: '18 t (zestaw do 40 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 25.3,
    fuelTankLiters: 1360,
    monthlyInsurance: 2060,
    leaseDownPaymentPct: 0.12,
    leaseMonths: 48,
    leaseMonthlyRate: 11650,
    creditDownPaymentPct: 0.15,
    creditDefaultMonths: 48,
    creditAprPct: 9.1,
    exteriorImage: TRUCK_MEDIA.dafXgPlusExt,
    interiorImage: TRUCK_MEDIA.interiorModern,
    accentHex: '#B45309',
    highlights: 'Koń roboczy spedycji międzynarodowej — silnik MX-13 480 KM, cyfrowe lusterka DAF Corner View.',
  },
  {
    id: 'daf_xg_530_fts',
    brand: 'DAF',
    model: 'XG 530 FTS 6x2',
    year: 2026,
    price: 635000,
    horsepower: 530,
    displacementL: 12.9,
    torqueNm: 2550,
    initialMileageKm: 0,
    gearbox: 'ZF TraXon 12-bieg. automat',
    axleConfig: '6x2',
    drivetrainLabel: 'Napęd 6x2 (oś napędowa + tylna oś wleczona)',
    gvwTons: 26,
    dmcLabel: '26 t (zestaw do 44 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 27.6,
    fuelTankLiters: 1220,
    monthlyInsurance: 2240,
    leaseDownPaymentPct: 0.12,
    leaseMonths: 48,
    leaseMonthlyRate: 12850,
    creditDownPaymentPct: 0.15,
    creditDefaultMonths: 48,
    creditAprPct: 9.1,
    exteriorImage: TRUCK_MEDIA.dafXgPlusExt,
    interiorImage: TRUCK_MEDIA.interiorPremium,
    accentHex: '#D97706',
    highlights: 'Podwozie 6x2 o zwiększonym dopuszczalnym nacisku na osie, idealne pod ciężkie naczepy kontenerowe i cysterny.',
  },
  {
    id: 'daf_xg_plus_530',
    brand: 'DAF',
    model: 'XG+ 530 FT Flagship',
    year: 2026,
    price: 665000,
    horsepower: 530,
    displacementL: 12.9,
    torqueNm: 2550,
    initialMileageKm: 0,
    gearbox: 'ZF TraXon 12-bieg. automat',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś napędowa)',
    gvwTons: 18,
    dmcLabel: '18 t (zestaw do 40 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 26.1,
    fuelTankLiters: 1435,
    monthlyInsurance: 2310,
    leaseDownPaymentPct: 0.12,
    leaseMonths: 48,
    leaseMonthlyRate: 13450,
    creditDownPaymentPct: 0.15,
    creditDefaultMonths: 48,
    creditAprPct: 9.1,
    exteriorImage: TRUCK_MEDIA.dafXgPlusExt,
    interiorImage: TRUCK_MEDIA.interiorPremium,
    accentHex: '#B45309',
    highlights: 'Najbardziej przestronna kabina w Europie (12,5 m³), łóżko DAF Relax Bed oraz rekordowy zasięg na 1435 L ON.',
  },

  // --- IVECO (4 modele) ---
  {
    id: 'iveco_eurocargo_180e32',
    brand: 'Iveco',
    model: 'Eurocargo 180E32/P',
    year: 2025,
    price: 385000,
    horsepower: 320,
    displacementL: 6.7,
    torqueNm: 1100,
    initialMileageKm: 0,
    gearbox: 'ZF 12-bieg. automat Eurotronic',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś napędowa)',
    gvwTons: 18,
    dmcLabel: '18 t (dystrybucja regionalna)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 21.4,
    fuelTankLiters: 560,
    monthlyInsurance: 1480,
    leaseDownPaymentPct: 0.1,
    leaseMonths: 36,
    leaseMonthlyRate: 9200,
    creditDownPaymentPct: 0.15,
    creditDefaultMonths: 36,
    creditAprPct: 9.5,
    exteriorImage: TRUCK_MEDIA.ivecoXwayExt,
    interiorImage: TRUCK_MEDIA.interiorModern,
    accentHex: '#0369A1',
    highlights: 'Zwrotny samochód ciężarowy klasy 18 t DMC z silnikiem Tector 7 do przewozów miejskich i krajowych.',
  },
  {
    id: 'iveco_sway_460',
    brand: 'Iveco',
    model: 'S-Way 460 AS440S46 T/P',
    year: 2025,
    price: 495000,
    horsepower: 460,
    displacementL: 11.1,
    torqueNm: 2150,
    initialMileageKm: 0,
    gearbox: 'HI-TRONIX 12-bieg. automat',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś napędowa)',
    gvwTons: 18,
    dmcLabel: '18 t (zestaw do 40 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 25.7,
    fuelTankLiters: 1200,
    monthlyInsurance: 1790,
    leaseDownPaymentPct: 0.1,
    leaseMonths: 48,
    leaseMonthlyRate: 10050,
    creditDownPaymentPct: 0.15,
    creditDefaultMonths: 48,
    creditAprPct: 9.3,
    exteriorImage: TRUCK_MEDIA.ivecoSwayExt,
    interiorImage: TRUCK_MEDIA.interiorModern,
    accentHex: '#1D4ED8',
    highlights: 'Nowy IVECO S-Way z silnikiem Cursor 11 — znakomita relacja ceny zakupu do rentowności na trasach krajowych i UE.',
  },
  {
    id: 'iveco_s_way_490',
    brand: 'Iveco',
    model: 'S-Way 500 xCursor 13',
    year: 2026,
    price: 545000,
    horsepower: 500,
    displacementL: 12.9,
    torqueNm: 2600,
    initialMileageKm: 0,
    gearbox: 'HI-TRONIX 12-bieg. automat (ZF)',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś napędowa)',
    gvwTons: 18,
    dmcLabel: '18 t (zestaw do 40 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 25.1,
    fuelTankLiters: 1320,
    monthlyInsurance: 1920,
    leaseDownPaymentPct: 0.1,
    leaseMonths: 48,
    leaseMonthlyRate: 11050,
    creditDownPaymentPct: 0.15,
    creditDefaultMonths: 48,
    creditAprPct: 9.3,
    exteriorImage: TRUCK_MEDIA.ivecoSwayExt,
    interiorImage: TRUCK_MEDIA.interiorPremium,
    accentHex: '#0369A1',
    highlights: 'Nowa generacja xCursor 13 (500 KM, 2600 Nm) z hamulcem silnikowym o wysokiej mocy i cyfrowym kokpitem.',
  },
  {
    id: 'iveco_xway_570',
    brand: 'Iveco',
    model: 'X-Way 570 Heavy 6x4',
    year: 2026,
    price: 645000,
    horsepower: 570,
    displacementL: 12.9,
    torqueNm: 2500,
    initialMileageKm: 0,
    gearbox: 'HI-TRONIX 16-bieg. Heavy',
    axleConfig: '6x4',
    drivetrainLabel: 'Napęd 6x4 (dwie tylne osie napędowe)',
    gvwTons: 26,
    dmcLabel: '26 t (zestaw do 60 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 30.8,
    fuelTankLiters: 960,
    monthlyInsurance: 2290,
    leaseDownPaymentPct: 0.15,
    leaseMonths: 48,
    leaseMonthlyRate: 13050,
    creditDownPaymentPct: 0.2,
    creditDefaultMonths: 48,
    creditAprPct: 9.5,
    exteriorImage: TRUCK_MEDIA.ivecoXwayExt,
    interiorImage: TRUCK_MEDIA.interiorModern,
    accentHex: '#334155',
    highlights: 'Wzmocniona rama i zderzak stalowy do ciężkich naczep niskopodwoziowych, budowlanych i trudnego terenu.',
  },

  // --- VOLVO, MAN, RENAULT TRUCKS (pozostałe marki w salonie) ---
  {
    id: 'volvo_fh16_750',
    brand: 'Volvo',
    model: 'FH16 750 Globetrotter XL',
    year: 2025,
    price: 760000,
    horsepower: 750,
    displacementL: 16.1,
    torqueNm: 3550,
    initialMileageKm: 0,
    gearbox: 'I-Shift Dual Clutch 12-bieg.',
    axleConfig: '6x4',
    drivetrainLabel: 'Napęd 6x4 (podwójny napęd ciężki)',
    gvwTons: 33,
    dmcLabel: '33 t (ponadgabaryt do 100 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 32.8,
    fuelTankLiters: 1280,
    monthlyInsurance: 2550,
    leaseDownPaymentPct: 0.15,
    leaseMonths: 48,
    leaseMonthlyRate: 15200,
    creditDownPaymentPct: 0.2,
    creditDefaultMonths: 48,
    creditAprPct: 9.2,
    exteriorImage: TRUCK_MEDIA.volvoExt,
    interiorImage: TRUCK_MEDIA.interiorPremium,
    accentHex: '#334155',
    highlights: 'Król transportu ciężkiego i ponadgabarytów — 3550 Nm, napęd 6x4, Volvo Dynamic Steering.',
  },
  {
    id: 'man_tgx_18_520',
    brand: 'MAN',
    model: 'TGX 18.520 GX Individual Lion S',
    year: 2025,
    price: 595000,
    horsepower: 520,
    displacementL: 12.4,
    torqueNm: 2650,
    initialMileageKm: 0,
    gearbox: 'MAN TipMatic 14.27 DD',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś napędowa)',
    gvwTons: 18,
    dmcLabel: '18 t (zestaw do 40 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 26.8,
    fuelTankLiters: 1160,
    monthlyInsurance: 2050,
    leaseDownPaymentPct: 0.12,
    leaseMonths: 48,
    leaseMonthlyRate: 12050,
    creditDownPaymentPct: 0.15,
    creditDefaultMonths: 48,
    creditAprPct: 9.1,
    exteriorImage: TRUCK_MEDIA.euroFleetExt,
    interiorImage: TRUCK_MEDIA.interiorModern,
    accentHex: '#0F172A',
    highlights: 'Intuicyjne sterowanie SmartSelect, silnik D26 Euro 6e i świetnie wyciszona kabina GX.',
  },
  {
    id: 'renault_t_high_480',
    brand: 'Renault Trucks',
    model: 'T High 480 Turbo Compound',
    year: 2025,
    price: 535000,
    horsepower: 480,
    displacementL: 12.8,
    torqueNm: 2700,
    initialMileageKm: 0,
    gearbox: 'Optidriver AT2612 12-bieg.',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2 (tylna oś napędowa)',
    gvwTons: 18,
    dmcLabel: '18 t (zestaw do 40 t)',
    isNewModel: true,
    fuelConsumptionLPer100Km: 25.2,
    fuelTankLiters: 1200,
    monthlyInsurance: 1860,
    leaseDownPaymentPct: 0.1,
    leaseMonths: 48,
    leaseMonthlyRate: 10850,
    creditDownPaymentPct: 0.15,
    creditDefaultMonths: 48,
    creditAprPct: 9.2,
    exteriorImage: TRUCK_MEDIA.volvoExt,
    interiorImage: TRUCK_MEDIA.interiorModern,
    accentHex: '#B91C1C',
    highlights: 'Silnik DE13 Turbo Compound oszczędzający do 10% paliwa — świetny stosunek ceny do rentowności floty.',
  },
];

// ============================================================================
// EMPLOYMENT JOB OFFERS (ALL 7 SPECIALIZED ROLES)
// ============================================================================
export const TRUCK_JOB_OFFERS: TruckJobOffer[] = [
  {
    id: 'job_local_dist',
    companyName: 'Bursztyn Dystrybucja Sp. z o.o.',
    roleId: 'local',
    roleTitle: 'Kierowca lokalny (solówka kat. C)',
    transportTypeLabel: 'Dystrybucja miejska i regionalna',
    monthlySalaryNet: 6400,
    perOrderBonusPct: 8,
    requiredCatC: true,
    requiredCatCE: false,
    requiredKod95: true,
    requiredDriverCard: true,
    requiredAdr: false,
    truckModelName: 'MAN TGM 18.290 Solówka',
    typicalDistanceKm: 145,
    sampleLoadCity: 'Nowe Miasto Bursztynowe',
    sampleUnloadCity: 'Gdańsk / Łódź',
    deliveryDeadlineHours: 6,
    description: 'Codzienne dostawy paletowe do marketów i hurtowni w regionie. Powrót do bazy każdego wieczoru.',
  },
  {
    id: 'job_national_ftl',
    companyName: 'PolTrans Ekspres S.A.',
    roleId: 'national',
    roleTitle: 'Kierowca krajowy (C+E firanka)',
    transportTypeLabel: 'Transport całopojazdowy krajowy',
    monthlySalaryNet: 8800,
    perOrderBonusPct: 12,
    requiredCatC: true,
    requiredCatCE: true,
    requiredKod95: true,
    requiredDriverCard: true,
    requiredAdr: false,
    truckModelName: 'DAF XG+ 530 + Firanka 13.6m',
    typicalDistanceKm: 420,
    sampleLoadCity: 'Warszawa',
    sampleUnloadCity: 'Wrocław / Kraków / Poznań',
    deliveryDeadlineHours: 14,
    description: 'Stałe kółka krajowe autostradami A1/A2/A4, system 5/2, terminowe wypłaty i nowoczesna flota.',
  },
  {
    id: 'job_international_eu',
    companyName: 'EuroLine Cargo Logistics',
    roleId: 'international',
    roleTitle: 'Kierowca międzynarodowy (UE)',
    transportTypeLabel: 'Trasy Polska – Niemcy – Francja – Beneluks',
    monthlySalaryNet: 11800,
    perOrderBonusPct: 18,
    requiredCatC: true,
    requiredCatCE: true,
    requiredKod95: true,
    requiredDriverCard: true,
    requiredAdr: false,
    truckModelName: 'Scania S 500 Highline + Mega',
    typicalDistanceKm: 980,
    sampleLoadCity: 'Poznań',
    sampleUnloadCity: 'Hamburg / Rotterdam / Lyon',
    deliveryDeadlineHours: 30,
    description: 'Długodystansowe trasy po Europie Zachodniej, diety walutowe, kabiny sypialne premium.',
  },
  {
    id: 'job_reefer_cold',
    companyName: 'FrigoMax Chłodnictwo PL',
    roleId: 'reefer',
    roleTitle: 'Kierowca chłodni (kontrola temp.)',
    transportTypeLabel: 'Transport chłodniczy i farmaceutyczny',
    monthlySalaryNet: 10900,
    perOrderBonusPct: 16,
    requiredCatC: true,
    requiredCatCE: true,
    requiredKod95: true,
    requiredDriverCard: true,
    requiredAdr: false,
    truckModelName: 'Mercedes-Benz Actros L 1853 + Chłodnia ATP',
    typicalDistanceKm: 640,
    sampleLoadCity: 'Gdynia Port',
    sampleUnloadCity: 'Berlin / Monachium / Katowice',
    deliveryDeadlineHours: 18,
    description: 'Przewóz towarów wrażliwych termicznie (-20°C do +4°C). Wymaga pilnowania agregatu i terminowości.',
  },
  {
    id: 'job_tanker_fuel',
    companyName: 'OrlenTrans / PetroLogistyka',
    roleId: 'tanker',
    roleTitle: 'Kierowca cysterny paliwowej',
    transportTypeLabel: 'Dostawy paliw na stacje i bazy paliw',
    monthlySalaryNet: 12900,
    perOrderBonusPct: 20,
    requiredCatC: true,
    requiredCatCE: true,
    requiredKod95: true,
    requiredDriverCard: true,
    requiredAdr: true,
    truckModelName: 'Volvo FH 500 + Cysterna ADR 36 000 L',
    typicalDistanceKm: 360,
    sampleLoadCity: 'Płock Rafineria',
    sampleUnloadCity: 'Warszawa / Gdańsk / Bydgoszcz',
    deliveryDeadlineHours: 12,
    description: 'Praca w wysokim standardzie bezpieczeństwa z nalewami dolnymi i pełnymi uprawnieniami ADR.',
  },
  {
    id: 'job_adr_chem',
    companyName: 'ChemCargo Europe GmbH',
    roleId: 'adr',
    roleTitle: 'Kierowca ADR (towary niebezpieczne)',
    transportTypeLabel: 'Chemikalia przemysłowe kl. 3 / 6 / 8',
    monthlySalaryNet: 14200,
    perOrderBonusPct: 24,
    requiredCatC: true,
    requiredCatCE: true,
    requiredKod95: true,
    requiredDriverCard: true,
    requiredAdr: true,
    truckModelName: 'Scania R 540 + Cysterna Chemiczna',
    typicalDistanceKm: 820,
    sampleLoadCity: 'Tarnów Azoty',
    sampleUnloadCity: 'Antwerpia / Frankfurt / Praga',
    deliveryDeadlineHours: 24,
    description: 'Najwyższe stawki za specjalistyczny transport chemiczny ADR na trasach europejskich.',
  },
  {
    id: 'job_oversize_heavy',
    companyName: 'MegaGabaryt Heavy Haulage',
    roleId: 'oversize',
    roleTitle: 'Kierowca transportu ponadgabarytowego',
    transportTypeLabel: 'Maszyny budowlane, turbiny, konstrukcje',
    monthlySalaryNet: 15400,
    perOrderBonusPct: 26,
    requiredCatC: true,
    requiredCatCE: true,
    requiredKod95: true,
    requiredDriverCard: true,
    requiredAdr: false,
    truckModelName: 'Volvo FH16 750 6x4 + Niskopodwozie 4-osiowe',
    typicalDistanceKm: 560,
    sampleLoadCity: 'Szczecin Port',
    sampleUnloadCity: 'Katowice / Lipsk / Ostrava',
    deliveryDeadlineHours: 22,
    description: 'Elitarna gałąź transportu ciężkiego z pilotem BF3, jazdami nocnymi i precyzyjnym mocowaniem łańcuchami.',
  },
];

// ============================================================================
// COMPANY BASE UPGRADES & AI DRIVER RECRUITMENT POOL
// ============================================================================
export const COMPANY_BASE_TIERS: CompanyBaseTierSpec[] = [
  {
    level: 1,
    name: 'Poziom 1: Plac postojowy i biuro spedycyjne',
    upgradeCost: 0,
    maxTrucks: 3,
    maxDrivers: 2,
    repairDiscountPct: 5,
    contractBonusPct: 5,
    description: 'Utwardzony plac pod 3 ciągniki, biuro dyspozytora i podstawowe kontrakty krajowe.',
  },
  {
    level: 2,
    name: 'Poziom 2: Baza transportowa z własnym warsztatem',
    upgradeCost: 140000,
    maxTrucks: 7,
    maxDrivers: 6,
    repairDiscountPct: 25,
    contractBonusPct: 14,
    description: 'Hala serwisowa (25% tańsze naprawy), rampa przeładunkowa i stałe kontrakty UE.',
  },
  {
    level: 3,
    name: 'Poziom 3: Europejskie Centrum Logistyczne',
    upgradeCost: 390000,
    maxTrucks: 15,
    maxDrivers: 14,
    repairDiscountPct: 40,
    contractBonusPct: 25,
    description: 'Własna stacja paliw, magazyn wysokiego składowania, prestiżowe kontrakty międzynarodowe (+25%).',
  },
];

export interface OnTimeStreakTier {
  id: 'base' | 'bronze' | 'silver' | 'gold';
  label: string;
  minStreak: number;
  bonusPct: number;
}

export const ON_TIME_STREAK_TIERS: OnTimeStreakTier[] = [
  { id: 'gold', label: 'Złoty Partner VIP', minStreak: 10, bonusPct: 50 },
  { id: 'silver', label: 'Srebrna Niezawodność', minStreak: 5, bonusPct: 30 },
  { id: 'bronze', label: 'Brązowa Punktualność', minStreak: 3, bonusPct: 15 },
  { id: 'base', label: 'Poziom Standardowy', minStreak: 0, bonusPct: 0 },
];

export function getOnTimeStreakTier(streakAfterDelivery: number): OnTimeStreakTier {
  for (const tier of ON_TIME_STREAK_TIERS) {
    if (streakAfterDelivery >= tier.minStreak) return tier;
  }
  return ON_TIME_STREAK_TIERS[ON_TIME_STREAK_TIERS.length - 1];
}

export interface CompanyBonusPolicySpec {
  id: CompanyBonusPolicyTier;
  title: string;
  driverBonusPerOnTimePln: number;
  punctualityChanceBoostPct: number;
  clientBonusPct: number;
  description: string;
}

export const COMPANY_BONUS_POLICIES: Record<CompanyBonusPolicyTier, CompanyBonusPolicySpec> = {
  standard: {
    id: 'standard',
    title: 'Standardowa (brak dopłat)',
    driverBonusPerOnTimePln: 0,
    punctualityChanceBoostPct: 0,
    clientBonusPct: 10,
    description: 'Kierowcy AI otrzymują tylko pensję zasadniczą. Kontrahenci dopłacają +10% za terminowe kursy.',
  },
  motywacyjny: {
    id: 'motywacyjny',
    title: 'Premia Motywacyjna (+250 zł / kurs)',
    driverBonusPerOnTimePln: 250,
    punctualityChanceBoostPct: 12,
    clientBonusPct: 16,
    description: 'Płacisz kierowcom AI 250 zł za dostawę na czas. Zwiększa punktualność floty o +12% i premię od klienta do +16%.',
  },
  ekspresowy: {
    id: 'ekspresowy',
    title: 'SLA Ekspresowe (+550 zł / kurs)',
    driverBonusPerOnTimePln: 550,
    punctualityChanceBoostPct: 22,
    clientBonusPct: 24,
    description: 'Najwyższa premia motywacyjna dla załogi AI (+22% do szans na termin) i prestiżowy bonus +24% od klientów.',
  },
};

export const AI_DRIVER_POOL_TEMPLATES: Array<
  Omit<AiCompanyDriver, 'id' | 'hiredDate' | 'assignedTruckUid' | 'totalOrdersCompleted' | 'totalRevenueGenerated' | 'status'>
> = [
  {
    fullName: 'Marek Kowalczyk',
    firstName: 'Marek',
    lastName: 'Kowalczyk',
    pesel: '87051404215',
    age: 39,
    experienceYears: 14,
    skillRating: 86,
    ecoDrivingRating: 82,
    safetyRating: 89,
    cargoCareRating: 88,
    level: 4,
    xp: 120,
    xpToNextLevel: 500,
    rank: 'Starszy Kierowca',
    hasCatCE: true,
    hasAdr: true,
    monthlySalaryPln: 9600,
    workHistoryNote: '14 lat na trasach PL–DE–NL, bezszkodowa jazda cysterną i chłodnią.',
  },
  {
    fullName: 'Krzysztof Zieliński',
    firstName: 'Krzysztof',
    lastName: 'Zieliński',
    pesel: '95032208134',
    age: 31,
    experienceYears: 7,
    skillRating: 78,
    ecoDrivingRating: 85,
    safetyRating: 81,
    cargoCareRating: 80,
    level: 3,
    xp: 80,
    xpToNextLevel: 380,
    rank: 'Kierowca Flotowy',
    hasCatCE: true,
    hasAdr: false,
    monthlySalaryPln: 8100,
    workHistoryNote: '7 lat w transporcie krajowym i międzynarodowym (firanka, kontenery).',
  },
  {
    fullName: 'Tomasz Nowakowski',
    firstName: 'Tomasz',
    lastName: 'Nowakowski',
    pesel: '80091103318',
    age: 46,
    experienceYears: 21,
    skillRating: 93,
    ecoDrivingRating: 89,
    safetyRating: 95,
    cargoCareRating: 94,
    level: 5,
    xp: 210,
    xpToNextLevel: 700,
    rank: 'Mistrz Transportu',
    hasCatCE: true,
    hasAdr: true,
    monthlySalaryPln: 11400,
    workHistoryNote: 'Weteran transportu ponadgabarytowego i ADR po całej Europie, mistrz eco-drivingu.',
  },
  {
    fullName: 'Anna Wiśniewska',
    firstName: 'Anna',
    lastName: 'Wiśniewska',
    pesel: '97070406529',
    age: 29,
    experienceYears: 5,
    skillRating: 75,
    ecoDrivingRating: 91,
    safetyRating: 87,
    cargoCareRating: 89,
    level: 2,
    xp: 140,
    xpToNextLevel: 280,
    rank: 'Młodszy Kierowca',
    hasCatCE: true,
    hasAdr: false,
    monthlySalaryPln: 7800,
    workHistoryNote: 'Specjalistka od tras chłodniczych i terminowych dostaw just-in-time.',
  },
  {
    fullName: 'Dawid Majewski',
    firstName: 'Dawid',
    lastName: 'Majewski',
    pesel: '01241802917',
    age: 25,
    experienceYears: 2,
    skillRating: 64,
    ecoDrivingRating: 70,
    safetyRating: 68,
    cargoCareRating: 71,
    level: 1,
    xp: 40,
    xpToNextLevel: 200,
    rank: 'Stażysta',
    hasCatCE: true,
    hasAdr: false,
    monthlySalaryPln: 6700,
    workHistoryNote: 'Młody ambitny kierowca po wojskowym C+E, szybko nabiera doświadczenia.',
  },
  {
    fullName: 'Grzegorz Kamiński',
    firstName: 'Grzegorz',
    lastName: 'Kamiński',
    pesel: '84110305192',
    age: 42,
    experienceYears: 16,
    skillRating: 88,
    ecoDrivingRating: 80,
    safetyRating: 90,
    cargoCareRating: 87,
    level: 4,
    xp: 260,
    xpToNextLevel: 500,
    rank: 'Starszy Kierowca',
    hasCatCE: true,
    hasAdr: true,
    monthlySalaryPln: 10200,
    workHistoryNote: '16 lat w dużych flotach spedycyjnych, bez punktów karnych i bez opóźnień.',
  },
  {
    fullName: 'Paweł Kaczmarek',
    firstName: 'Paweł',
    lastName: 'Kaczmarek',
    pesel: '92081607411',
    age: 34,
    experienceYears: 9,
    skillRating: 81,
    ecoDrivingRating: 79,
    safetyRating: 83,
    cargoCareRating: 84,
    level: 3,
    xp: 170,
    xpToNextLevel: 380,
    rank: 'Kierowca Flotowy',
    hasCatCE: false,
    hasAdr: false,
    monthlySalaryPln: 7200,
    workHistoryNote: 'Doświadczony kierowca dystrybucyjny kat. C (solówki 12–18t) oraz wywrotki budowlane.',
  },
  {
    fullName: 'Łukasz Wójcik',
    firstName: 'Łukasz',
    lastName: 'Wójcik',
    pesel: '89012709236',
    age: 37,
    experienceYears: 12,
    skillRating: 84,
    ecoDrivingRating: 84,
    safetyRating: 86,
    cargoCareRating: 85,
    level: 3,
    xp: 290,
    xpToNextLevel: 380,
    rank: 'Kierowca Flotowy',
    hasCatCE: true,
    hasAdr: true,
    monthlySalaryPln: 9300,
    workHistoryNote: 'Specjalista od wywrotek, lawet i ciężkiego sprzętu na trasach PL–CZ–AT.',
  },
];

// ============================================================================
// USED CATEGORY C TRUCKS (KOMIS CIĘŻARÓWEK UŻYWANYCH KAT. C)
// ============================================================================
export interface UsedCatCTruckBaseSpec {
  id: string;
  brand: 'Mercedes-Benz' | 'MAN' | 'Iveco';
  model: string;
  defaultYear: number;
  defaultPrice: number;
  minPrice: number;
  maxPrice: number;
  defaultMileageKm: number;
  defaultConditionPct: number;
  defaultConditionLabel: 'Bardzo dobry' | 'Dobry';
  horsepower: number;
  displacementL: number;
  engineLabel: string;
  gearbox: string;
  axleConfig: '4x2';
  drivetrainLabel: string;
  gvwTons: 12;
  dmcLabel: string;
  exteriorImage: string;
  highlights: string;
}

export const USED_CAT_C_TRUCK_SPECS: UsedCatCTruckBaseSpec[] = [
  {
    id: 'used_truck_mb_atego_1224',
    brand: 'Mercedes-Benz',
    model: 'Atego 1224',
    defaultYear: 2016,
    defaultPrice: 105000,
    minPrice: 68000,
    maxPrice: 135000,
    defaultMileageKm: 420000,
    defaultConditionPct: 76,
    defaultConditionLabel: 'Dobry',
    horsepower: 238,
    displacementL: 7.7,
    engineLabel: '7,7 l Diesel (OM 936)',
    gearbox: 'PowerShift 3 (automatyczna)',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2',
    gvwTons: 12,
    dmcLabel: '12 000 kg (kat. C, bez naczepy)',
    exteriorImage: TRUCK_MEDIA.catcAtegoUsed,
    highlights: 'Sprawdzony dystrybucyjny Mercedes-Benz Atego 1224 (bez naczepy, kat. C) z kabiną dzienną i windą załadunkową.',
  },
  {
    id: 'used_truck_man_tgl_12220',
    brand: 'MAN',
    model: 'TGL 12.220',
    defaultYear: 2015,
    defaultPrice: 89000,
    minPrice: 58000,
    maxPrice: 118000,
    defaultMileageKm: 560000,
    defaultConditionPct: 71,
    defaultConditionLabel: 'Dobry',
    horsepower: 220,
    displacementL: 4.6,
    engineLabel: '4,6 l Diesel (D0834)',
    gearbox: 'TipMatic / Manualna 6-bieg.',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2',
    gvwTons: 12,
    dmcLabel: '12 000 kg (kat. C, bez naczepy)',
    exteriorImage: TRUCK_MEDIA.catcManUsed,
    highlights: 'Ekonomiczny MAN TGL 12.220 (kat. C, bez naczepy) z zabudową i oszczędnym silnikiem do dostaw regionalnych.',
  },
  {
    id: 'used_truck_iveco_eurocargo_120e22',
    brand: 'Iveco',
    model: 'Eurocargo 120E22',
    defaultYear: 2017,
    defaultPrice: 99000,
    minPrice: 66000,
    maxPrice: 129000,
    defaultMileageKm: 490000,
    defaultConditionPct: 86,
    defaultConditionLabel: 'Bardzo dobry',
    horsepower: 220,
    displacementL: 6.7,
    engineLabel: '6,7 l Diesel (Tector 7)',
    gearbox: 'Eurotronic / Manualna 6-bieg.',
    axleConfig: '4x2',
    drivetrainLabel: 'Napęd 4x2',
    gvwTons: 12,
    dmcLabel: '12 000 kg (kat. C, bez naczepy)',
    exteriorImage: TRUCK_MEDIA.catcIvecoUsed,
    highlights: 'Zadbane IVECO Eurocargo 120E22 (kat. C, bez naczepy) w bardzo dobrym stanie technicznym, gotowe do tras krajowych.',
  },
];

const KOMIS_CITIES = ['Gdańsk', 'Warszawa', 'Poznań', 'Wrocław', 'Łódź', 'Katowice', 'Rzeszów'];
const KOMIS_SELLERS = [
  'Komis Ciężarowy Trans-Truck',
  'EuroTruck Komis Polska',
  'Pomorski Skład Ciężarówek',
  'Centrum Flotowe A1/A2',
  'Auto-Truck Serwis & Komis',
];

function conditionPctToLabel(pct: number): 'Bardzo dobry' | 'Dobry' | 'Przeciętny' | 'Słaby' {
  if (pct >= 84) return 'Bardzo dobry';
  if (pct >= 68) return 'Dobry';
  if (pct >= 50) return 'Przeciętny';
  return 'Słaby';
}

function buildTruckFaultsForPct(pct: number, seedIdx: number): { faults: string[]; estimatedRepairCost: number } {
  const pool: Array<{ desc: string; cost: number }> = [
    { desc: 'Zużyte tarcze i klocki hamulcowe na tylnej osi', cost: 2600 },
    { desc: 'Nieszczelność w obwodzie pneumatycznym zawieszenia', cost: 1850 },
    { desc: 'Czujnik NOx i filtr DPF wymagają czyszczenia', cost: 3400 },
    { desc: 'Zużyte opony osi napędowej (bieżnik 3 mm)', cost: 4200 },
    { desc: 'Wycierające się uszczelki siłownika windy / drzwi zabudowy', cost: 1450 },
    { desc: 'Luz na drążku kierowniczym i amortyzatory kabiny', cost: 2100 },
  ];
  if (pct >= 86) return { faults: [], estimatedRepairCost: 0 };
  const count = pct >= 72 ? 1 : pct >= 55 ? 2 : 3;
  const chosen: string[] = [];
  let cost = 0;
  for (let i = 0; i < count; i += 1) {
    const f = pool[(seedIdx + i * 2) % pool.length];
    chosen.push(`${f.desc} (~${f.cost.toLocaleString('pl-PL')} zł)`);
    cost += f.cost;
  }
  return { faults: chosen, estimatedRepairCost: cost };
}

export function generateUsedCatCTruckMarket(randomize = false): UsedTruckOffer[] {
  return USED_CAT_C_TRUCK_SPECS.map((spec, idx) => {
    const variants = CAT_C_BODY_VARIANTS[spec.id] || CAT_C_BODY_VARIANTS.used_truck_mb_atego_1224;
    const bodyVariant = randomize
      ? variants[Math.floor(Math.random() * variants.length)]
      : variants[0]; // Kontener domyślnie
    const year = randomize
      ? spec.defaultYear + Math.floor(Math.random() * 4) - 1
      : spec.defaultYear;
    const mileageKm = randomize
      ? Math.round((310000 + Math.random() * 340000) / 5000) * 5000
      : spec.defaultMileageKm;
    const trueConditionPct = randomize
      ? Math.round(44 + Math.random() * 50)
      : spec.defaultConditionPct;
    const trueLabel = randomize ? conditionPctToLabel(trueConditionPct) : spec.defaultConditionLabel;
    const declaredLabel: UsedTruckOffer['declaredConditionLabel'] =
      randomize && trueConditionPct < 58 && Math.random() < 0.55
        ? 'Dobry'
        : trueLabel;
    const { faults, estimatedRepairCost } = buildTruckFaultsForPct(trueConditionPct, idx + (randomize ? year : 0));

    const condFactor = 0.68 + (trueConditionPct / 100) * 0.44;
    const mileageFactor = Math.max(0.76, 1 - Math.max(0, mileageKm - 300000) / 1400000);
    const computedPrice = randomize
      ? Math.max(
          spec.minPrice,
          Math.min(
            spec.maxPrice,
            Math.round(((spec.defaultPrice * condFactor * mileageFactor) + bodyVariant.priceDeltaPln) / 500) * 500
          )
        )
      : spec.defaultPrice;

    return {
      id: `utrk_${spec.id}_${idx}_${randomize ? Date.now().toString(36) : 'init'}`,
      baseSpecId: spec.id,
      brand: spec.brand,
      model: spec.model,
      year,
      price: computedPrice,
      baseMarketPrice: spec.defaultPrice + bodyVariant.priceDeltaPln,
      horsepower: spec.horsepower,
      displacementL: spec.displacementL,
      engineLabel: spec.engineLabel,
      gearbox: spec.gearbox,
      axleConfig: spec.axleConfig,
      drivetrainLabel: spec.drivetrainLabel,
      gvwTons: spec.gvwTons,
      dmcLabel: spec.dmcLabel,
      mileageKm,
      declaredConditionLabel: declaredLabel,
      trueConditionPct,
      trueConditionLabel: trueLabel,
      bodyVariant,
      requiredLicenseCategory: 'C',
      isSoloRigidTruck: true,
      hasTrailer: false,
      city: KOMIS_CITIES[(idx + (randomize ? year : 0)) % KOMIS_CITIES.length],
      sellerName: KOMIS_SELLERS[(idx + (randomize ? year : 0)) % KOMIS_SELLERS.length],
      exteriorImage: spec.exteriorImage,
      interiorImage: TRUCK_MEDIA.interiorModern,
      faults,
      estimatedRepairCost,
      inspected: false,
      inspectionFeePln: 350,
      highlights: spec.highlights,
    };
  });
}

// ============================================================================
// FREIGHT EXCHANGE DYNAMIC ROUTE GENERATOR
// ============================================================================
const ROUTE_PAIRS: Array<{
  origin: string;
  destination: string;
  distanceKm: number;
  tollPln: number;
  scope: 'krajowe' | 'miedzynarodowe';
  countryPairLabel: string;
}> = [
  { origin: 'Nowe Miasto Bursztynowe', destination: 'Gdańsk Port', distanceKm: 135, tollPln: 48, scope: 'krajowe', countryPairLabel: 'PL → PL' },
  { origin: 'Nowe Miasto Bursztynowe', destination: 'Warszawa Pruszków', distanceKm: 265, tollPln: 96, scope: 'krajowe', countryPairLabel: 'PL → PL' },
  { origin: 'Warszawa', destination: 'Wrocław Bielany', distanceKm: 355, tollPln: 130, scope: 'krajowe', countryPairLabel: 'PL → PL' },
  { origin: 'Gdynia Terminal DCT', destination: 'Łódź Stryków', distanceKm: 345, tollPln: 122, scope: 'krajowe', countryPairLabel: 'PL → PL' },
  { origin: 'Kraków Balice', destination: 'Katowice Sosnowiec', distanceKm: 92, tollPln: 36, scope: 'krajowe', countryPairLabel: 'PL → PL' },
  { origin: 'Płock Rafineria', destination: 'Bydgoszcz Baza Paliw', distanceKm: 155, tollPln: 55, scope: 'krajowe', countryPairLabel: 'PL → PL' },
  { origin: 'Lublin', destination: 'Rzeszów Jasionka', distanceKm: 175, tollPln: 62, scope: 'krajowe', countryPairLabel: 'PL → PL' },
  { origin: 'Poznań Komorniki', destination: 'Berlin Logistic Park', distanceKm: 280, tollPln: 165, scope: 'miedzynarodowe', countryPairLabel: 'PL → DE' },
  { origin: 'Szczecin Port', destination: 'Hamburg Terminal', distanceKm: 390, tollPln: 240, scope: 'miedzynarodowe', countryPairLabel: 'PL → DE' },
  { origin: 'Wrocław', destination: 'Praga Centrum Logistyczne', distanceKm: 315, tollPln: 195, scope: 'miedzynarodowe', countryPairLabel: 'PL → CZ' },
  { origin: 'Tarnów Azoty', destination: 'Monachium Cargo', distanceKm: 860, tollPln: 480, scope: 'miedzynarodowe', countryPairLabel: 'PL → DE' },
  { origin: 'Poznań', destination: 'Rotterdam Europort', distanceKm: 920, tollPln: 520, scope: 'miedzynarodowe', countryPairLabel: 'PL → NL' },
  { origin: 'Katowice', destination: 'Wiedeń Freudenau', distanceKm: 410, tollPln: 260, scope: 'miedzynarodowe', countryPairLabel: 'PL → AT' },
  { origin: 'Gdańsk', destination: 'Antwerpia Port', distanceKm: 1180, tollPln: 640, scope: 'miedzynarodowe', countryPairLabel: 'PL → BE' },
];

const CLIENT_COMPANIES = [
  'BiedroLogistyka S.A.',
  'EuroStal Budownictwo',
  'AutoFabryka Tychy',
  'Baltic Container Line',
  'PetroPol Paliwa',
  'ChemTrans Polska',
  'HeavyTech Maszyny',
  'Nordic Fresh Foods',
  'AlpenCargo GmbH',
  'Vistula Spedycja',
  'KruszBud Kopalnie',
];

export function generateFreightBoard(seedDate: string, count = 12): FreightOrder[] {
  const cargoIds: CargoTypeId[] = [
    'food',
    'construction',
    'bulk_aggregates',
    'cars',
    'containers',
    'fuel',
    'hazmat',
    'machinery',
    'refrigerated',
  ];
  const catCSoloCargos: CargoTypeId[] = ['food', 'construction', 'bulk_aggregates', 'refrigerated'];
  const orders: FreightOrder[] = [];
  const baseStamp = `${seedDate}_${Date.now().toString(36)}`;

  for (let i = 0; i < count; i++) {
    // Guarantee at least 3 Category C solo-truck orders (<= 5.5 t, bez naczepy) on every board
    const isCatCSoloOrder = i < 3;
    const cargoId = isCatCSoloOrder
      ? catCSoloCargos[i % catCSoloCargos.length]
      : cargoIds[i % cargoIds.length];
    const cargo = CARGO_CATALOG[cargoId];
    const trailer = TRAILER_SPECS[cargo.trailerType];
    const routePool = isCatCSoloOrder
      ? ROUTE_PAIRS.filter((r) => r.distanceKm <= 280 && r.scope === 'krajowe')
      : ROUTE_PAIRS;
    const route = routePool[Math.floor(Math.random() * routePool.length)] || ROUTE_PAIRS[0];
    const client = CLIENT_COMPANIES[Math.floor(Math.random() * CLIENT_COMPANIES.length)];
    const [wMin, wMax] = cargo.weightRange;
    const weightTons = isCatCSoloOrder
      ? Math.round((3.1 + Math.random() * 2.3) * 10) / 10
      : Math.round((wMin + Math.random() * (wMax - wMin)) * 10) / 10;
    const marketFactor = 0.94 + Math.random() * 0.24;
    const scopeBonus = route.scope === 'miedzynarodowe' ? 1.12 : 1.0;
    const payoutPln = Math.round(
      route.distanceKm *
        (isCatCSoloOrder ? cargo.ratePerKm * 0.75 : cargo.ratePerKm) *
        marketFactor *
        scopeBonus
    );
    const onTimeBonusPln = Math.round(payoutPln * 0.14);
    const driveHours = route.distanceKm / 72;
    const mandatoryBreakHours = Math.floor(driveHours / 4.5) * 0.75;
    const deadlineHours = Math.max(4, Math.ceil(driveHours + mandatoryBreakHours + 2.5));

    orders.push({
      id: `fr_${baseStamp}_${i}_${Math.random().toString(36).slice(2, 5)}`,
      clientCompany: client,
      originCity: route.origin,
      destinationCity: route.destination,
      scope: route.scope,
      countryPairLabel: route.countryPairLabel,
      cargoType: cargoId,
      cargoLabel: isCatCSoloOrder ? `${cargo.label} (Solówka kat. C)` : cargo.label,
      trailerType: cargo.trailerType,
      trailerLabel: isCatCSoloOrder ? 'Zabudowa na ramie 12 t (bez naczepy · kat. C)' : trailer.name,
      weightTons,
      distanceKm: route.distanceKm,
      payoutPln,
      onTimeBonusPln,
      deadlineHours,
      requiresCatCE: isCatCSoloOrder ? false : route.distanceKm > 160 || cargoId !== 'food',
      requiresAdr: isCatCSoloOrder ? false : cargo.requiresAdr,
      reeferTargetTempC:
        cargo.reeferTargetTempC !== null
          ? Math.random() > 0.45
            ? -18
            : 2
          : null,
      estimatedTollPln: isCatCSoloOrder ? Math.round(route.tollPln * 0.65) : route.tollPln,
    });
  }
  return orders;
}

export function getTruckSpecById(specId: string): TruckCatalogSpec {
  const direct = TRUCK_DEALERSHIP_CATALOG.find((t) => t.id === specId);
  if (direct) return direct;
  const used = USED_CAT_C_TRUCK_SPECS.find((u) => u.id === specId);
  if (used) {
    return {
      id: used.id,
      brand: used.brand,
      model: used.model,
      year: used.defaultYear,
      price: used.defaultPrice,
      horsepower: used.horsepower,
      displacementL: used.displacementL,
      engineLabel: used.engineLabel,
      torqueNm: 850,
      initialMileageKm: used.defaultMileageKm,
      gearbox: used.gearbox,
      axleConfig: used.axleConfig,
      drivetrainLabel: used.drivetrainLabel,
      gvwTons: used.gvwTons,
      dmcLabel: used.dmcLabel,
      isNewModel: false,
      requiredLicenseCategory: 'C',
      isSoloRigidTruck: true,
      hasTrailer: false,
      defaultBodyType: 'kontener',
      bodyVariants: CAT_C_BODY_VARIANTS[used.id],
      fuelConsumptionLPer100Km: 19.6,
      fuelTankLiters: 260,
      monthlyInsurance: 920,
      leaseDownPaymentPct: 0.15,
      leaseMonths: 36,
      leaseMonthlyRate: 2850,
      creditDownPaymentPct: 0.2,
      creditDefaultMonths: 36,
      creditAprPct: 9.8,
      exteriorImage: used.exteriorImage,
      interiorImage: TRUCK_MEDIA.interiorModern,
      accentHex: '#475569',
      highlights: used.highlights,
    };
  }
  return TRUCK_DEALERSHIP_CATALOG[0];
}
