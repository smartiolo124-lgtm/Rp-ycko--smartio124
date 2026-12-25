import type {
  DatingAvatarPalette,
  DatingChatStepOption,
  DatingGoalId,
  DatingNpcChatStyle,
  DatingNpcIntentionId,
  DatingNpcPhoto,
  DatingNpcScheduleSlot,
  DatingNpcWealthPreference,
  DatingPersonalityTypeId,
  DatingPhotoCategoryId,
  DatingProfile,
  DatingTraitId,
} from './datingTypes';

export const GENERATED_DATING_IMAGES = {
  womanWarm: '/src/assets/images/dating_portrait_woman_warm_1797592352052.jpg',
  womanSporty: '/src/assets/images/dating_portrait_woman_sporty_1797592350967.jpg',
  womanElegant: '/src/assets/images/dating_portrait_woman_elegant_1797592353331.jpg',
  manCasual: '/src/assets/images/dating_portrait_man_casual_1797592352508.jpg',
  manAthletic: '/src/assets/images/dating_portrait_man_athletic_1797592352030.jpg',
  apartment: '/src/assets/images/dating_lifestyle_apartment_1797592352178.jpg',
  ferrari: '/src/assets/images/ferrari_daytona_sp3_1796587680862.jpg',
  lambo: '/src/assets/images/lamborghini_sheet_1_1796587681880.jpg',
  maserati: '/src/assets/images/maserati_sheet_1_1796587684919.jpg',
  rolls: '/src/assets/images/rolls_royce_sheet_1_1796596923884.jpg',
  casino: '/src/assets/images/banner_casino_table_1796319851446.jpg',
  playerYoung: '/src/assets/images/avatar_young_player_1796319849141.jpg',
} as const;

const WOMAN_PALETTES: readonly DatingAvatarPalette[] = [
  { bgFrom: '#fda4af', bgTo: '#fb7185', hair: '#3b2314', skin: '#f6d1b8', outfit: '#be123c', accent: '#ffe4e6', hairStyle: 'long' },
  { bgFrom: '#c4b5fd', bgTo: '#8b5cf6', hair: '#1e1b18', skin: '#f5cbb0', outfit: '#4c1d95', accent: '#ede9fe', hairStyle: 'bob' },
  { bgFrom: '#99f6e4', bgTo: '#14b8a6', hair: '#d97706', skin: '#fbe0cb', outfit: '#0f766e', accent: '#ccfbf1', hairStyle: 'wavy' },
  { bgFrom: '#fde68a', bgTo: '#f59e0b', hair: '#78350f', skin: '#f2c6a8', outfit: '#92400e', accent: '#fef3c7', hairStyle: 'ponytail' },
  { bgFrom: '#fbcfe8', bgTo: '#ec4899', hair: '#111827', skin: '#f7d5bf', outfit: '#831843', accent: '#fce7f3', hairStyle: 'long' },
  { bgFrom: '#bfdbfe', bgTo: '#3b82f6', hair: '#b45309', skin: '#f3caa9', outfit: '#1e3a8a', accent: '#dbeafe', hairStyle: 'wavy' },
];

const MAN_PALETTES: readonly DatingAvatarPalette[] = [
  { bgFrom: '#93c5fd', bgTo: '#2563eb', hair: '#271a12', skin: '#f1c2a0', outfit: '#1e293b', accent: '#dbeafe', hairStyle: 'quiff', beard: 'stubble' },
  { bgFrom: '#cbd5e1', bgTo: '#475569', hair: '#111827', skin: '#eac09d', outfit: '#0f172a', accent: '#e2e8f0', hairStyle: 'short', glasses: 'classic', beard: 'none' },
  { bgFrom: '#fde68a', bgTo: '#d97706', hair: '#78350f', skin: '#f3caa8', outfit: '#3f2e21', accent: '#fef3c7', hairStyle: 'quiff', beard: 'full' },
  { bgFrom: '#a7f3d0', bgTo: '#059669', hair: '#3b2314', skin: '#efc1a1', outfit: '#064e3b', accent: '#d1fae5', hairStyle: 'buzz', beard: 'stubble' },
  { bgFrom: '#fca5a5', bgTo: '#dc2626', hair: '#1f2937', skin: '#f4cbad', outfit: '#334155', accent: '#fee2e2', hairStyle: 'wavy', beard: 'none' },
  { bgFrom: '#ddd6fe', bgTo: '#7c3aed', hair: '#451a03', skin: '#eab996', outfit: '#2e1065', accent: '#ede9fe', hairStyle: 'short', glasses: 'sunglasses', beard: 'stubble' },
];

function makeSchedule(variant: number): DatingNpcScheduleSlot[] {
  if (variant % 4 === 0) {
    return [
      { startHour: 0, endHour: 7, activity: 'Śpi w domu', locationZone: 'home', availableForChat: false },
      { startHour: 7, endHour: 15, activity: 'W pracy / na uczelni', locationZone: 'work', availableForChat: true },
      { startHour: 15, endHour: 17, activity: 'Trening na siłowni', locationZone: 'gym', availableForChat: false },
      { startHour: 17, endHour: 20, activity: 'Kawa lub spacer po mieście', locationZone: 'cafe', availableForChat: true },
      { startHour: 20, endHour: 24, activity: 'Relaks w mieszkaniu i telefon', locationZone: 'home', availableForChat: true },
    ];
  }
  if (variant % 4 === 1) {
    return [
      { startHour: 0, endHour: 8, activity: 'Sen i regeneracja', locationZone: 'home', availableForChat: false },
      { startHour: 8, endHour: 16, activity: 'Praca biurowa / spotkania', locationZone: 'work', availableForChat: true },
      { startHour: 16, endHour: 19, activity: 'Spacer w parku i zakupy', locationZone: 'park', availableForChat: true },
      { startHour: 19, endHour: 23, activity: 'Wieczór ze znajomymi lub serial', locationZone: 'city', availableForChat: true },
      { startHour: 23, endHour: 24, activity: 'Szykuje się do snu', locationZone: 'home', availableForChat: false },
    ];
  }
  if (variant % 4 === 2) {
    return [
      { startHour: 0, endHour: 9, activity: 'Śpi po późnym wieczorze', locationZone: 'home', availableForChat: false },
      { startHour: 9, endHour: 17, activity: 'Prowadzi własne sprawy / studio', locationZone: 'work', availableForChat: true },
      { startHour: 17, endHour: 20, activity: 'Na mieście / kawiarnia', locationZone: 'cafe', availableForChat: true },
      { startHour: 20, endHour: 24, activity: 'Wieczorne wyjście lub klub', locationZone: 'club', availableForChat: true },
    ];
  }
  return [
    { startHour: 0, endHour: 7, activity: 'Śpi', locationZone: 'home', availableForChat: false },
    { startHour: 7, endHour: 14, activity: 'Zmiana poranna w pracy', locationZone: 'work', availableForChat: false },
    { startHour: 14, endHour: 18, activity: 'Czas wolny w centrum', locationZone: 'city', availableForChat: true },
    { startHour: 18, endHour: 22, activity: 'Kuchnia, serial i czat', locationZone: 'home', availableForChat: true },
    { startHour: 22, endHour: 24, activity: 'Odpoczynek w łóżku', locationZone: 'home', availableForChat: false },
  ];
}

function buildSteps(
  name: string,
  style: DatingNpcChatStyle,
  wealthPref: DatingNpcWealthPreference
): [DatingChatStepOption[], DatingChatStepOption[], DatingChatStepOption[]] {
  const isWarm = style === 'warm' || style === 'intellectual';
  const isLux = style === 'luxury' || wealthPref === 'luxury_seeker';
  return [
    [
      {
        id: 's1_a',
        label: 'Komplement i pytanie o pasję',
        playerText: `Hej ${name}, wpadł mi w oko Twój profil — czym żyjesz poza pracą na co dzień?`,
        girlReply: isWarm
          ? 'Miło, że pytasz o coś więcej niż sam wygląd! Po godzinach ładuję baterie w ruchu i przy dobrej kawie.'
          : 'Dzięki :) Zależy od tygodnia — czasem spokojny reset, a czasem spontaniczny wypad na miasto.',
        positive: true,
      },
      {
        id: 's1_b',
        label: 'Krótka, pewna siebie zaczepka',
        playerText: 'Cześć! Nie będę lał wody — wydajesz się ciekawa. Jak mija Ci dziś dzień?',
        girlReply:
          style === 'flirty'
            ? 'Lubię konkrety. Dzień właśnie zrobił się trochę ciekawszy ;)'
            : 'W porządku, dość intensywnie. A u Ciebie?',
        positive: true,
      },
      {
        id: 's1_c',
        label: 'Zbyt szybkie przejście do chwalenia się',
        playerText: 'Siema, widzę że szukasz kogoś na poziomie — mam kasę i szybkie auto, kiedy się widzimy?',
        girlReply: isLux
          ? 'Okej, brzmisz pewnie siebie — jakie auto stoi pod domem? :)'
          : 'Trochę za ostro od pierwszej wiadomości. Wolę najpierw poznać człowieka, nie jego portfel.',
        positive: isLux,
      },
    ],
    [
      {
        id: 's2_a',
        label: 'Szczera rozmowa o oczekiwaniach',
        playerText: 'Czego najbardziej szukasz teraz na Blisko.pl? Wolisz spokojne budowanie relacji czy spontan?',
        girlReply:
          'Najbardziej cenię normalność, brak gierek i to, żeby przy drugiej osobie można było po prostu odetchnąć.',
        positive: true,
      },
      {
        id: 's2_b',
        label: 'Lekki flirt z nutą humoru',
        playerText: 'Przyznam, że masz w sobie coś takiego, przez co trudno przewinąć dalej. Kiedy dajesz się porwać na kawę?',
        girlReply:
          style === 'dry'
            ? 'Zobaczymy jak dalej poprowadzisz rozmowę, ale plus za odwagę.'
            : 'Haha, gładki tekst! Jeśli na żywo masz taki sam dystans, to kawa brzmi dobrze.',
        positive: true,
      },
    ],
    [
      {
        id: 's3_a',
        label: 'Konkretna propozycja spotkania',
        playerText: 'Zamiast pisać tygodniami — może wyskoczymy na kawę albo krótki spacer w ten weekend?',
        girlReply: 'Brzmi rozsądnie. Daj znać kiedy dokładnie i gdzie — w zakładce spotkań możesz wybrać formę randki!',
        positive: true,
      },
      {
        id: 's3_b',
        label: 'Spokojne poznawanie dalej',
        playerText: 'Nie spieszmy się na siłę — napisz co ciekawego wydarzyło się u Ciebie w tym tygodniu.',
        girlReply: 'Doceniam brak presji. Bardzo dobrze rozmawia mi się z Tobą w takim tempie.',
        positive: true,
      },
    ],
  ];
}

const FEATURED_PROFILES: DatingProfile[] = [
  {
    id: 'npc_zuzia_warm',
    gender: 'woman',
    name: 'Zuzia',
    age: 23,
    city: 'Warszawa',
    job: 'Architektka wnętrz',
    lifeSituation: 'Mieszka sama w jasnej kawalerce na Mokotowie, rozwija małe studio projektowe',
    personality: 'Spokojna, ciepła, empatyczna, ceni szczerość i spokojne wieczory przy dobrym filmie',
    personalityType: 'calm',
    partnerRequirements: 'Szuka kogoś uczciwego, bez ciągłego udawania i z poczuciem humoru',
    goal: 'relationship',
    bio: 'Projektuję przestrzenie, w których dobrze się oddycha. Po pracy znajdziesz mnie z książką, psem albo w małej kawiarni. Szukam normalnego faceta z sercem.',
    honestyLabel: 'Szczera do bólu i lojalna',
    addictionLabel: 'Bez papierosów, wino tylko do kolacji',
    wealthLabel: 'Stabilna i niezależna, nie patrzy na metki',
    traits: ['uczciwa', 'bez_nalogow', 'spokojna', 'rodzinna', 'niekarana'],
    interests: ['Kawa', 'Architektura', 'Gotowanie', 'Kino', 'Podróże'],
    likesPlayerBack: true,
    wealthPreference: 'character_first',
    chatStyle: 'warm',
    trueIntentions: ['true_love', 'character_focused'],
    hiddenAgendaNote: 'Naprawdę szuka stałego związku i mocno odstrasza ją chwalenie się gotówką.',
    intentClues: [
      'Wspomniała, że znajomość traktuje serio i nie lubi powierzchownych gierek.',
      'Wyraźnie docenia Twój charakter bardziej niż status materialny czy drogie auta.',
      'Otwarcie przyznała, że szuka prawdziwej miłości i wspólnej przyszłości.',
    ],
    schedule: makeSchedule(0),
    lifeEventsPool: [
      'Właśnie skończyła ważny projekt mieszkania i świętuje w domu.',
      'Miała gorszy dzień z klientem, który pięć razy zmieniał kolor ścian.',
      'Upiekła domowe brownie i żałuje, że nie ma go z kim zjeść.',
    ],
    photos: [
      { id: 'zu_1', url: GENERATED_DATING_IMAGES.womanWarm, category: 'selfie_portrait', caption: 'Złota godzina na spacerze', sceneTheme: 'portrait' },
      { id: 'zu_2', url: GENERATED_DATING_IMAGES.apartment, category: 'home_interiors', caption: 'Moje własne M — projektowałam sama', sceneTheme: 'apartment' },
      { id: 'zu_3', category: 'pets_food_party', caption: 'Sobota przy dobrej kawie i cieście', sceneTheme: 'cafe' },
    ],
    phoneNumber: '+48 512 409 118',
    mapHangoutZone: 'cafe',
    openerMessage: 'Hej! Masz bardzo naturalny profil, bez tej całej sztucznej pozy. Jak mija Ci dzień?',
    avatarPalette: WOMAN_PALETTES[0],
    chatSteps: buildSteps('Zuzia', 'warm', 'character_first'),
  },
  {
    id: 'npc_maya_sport',
    gender: 'woman',
    name: 'Maja',
    age: 24,
    city: 'Kraków',
    job: 'Trenerka personalna i fizjo',
    lifeSituation: 'Aktywna od rana do wieczora, wynajmuje loft blisko Błoń',
    personality: 'Energiczna, bezpośrednia, lubi adrenalinę, sport i ludzi z pasją',
    personalityType: 'adventurous',
    partnerRequirements: 'Niech ma w sobie choć odrobinę energii — kanapowiec odpadnie po tygodniu',
    goal: 'dating',
    bio: 'Siłownia, bieganie o wschodzie i szybkie wypady w góry. Nie gryzę, ale od razu wyczuję ściemę. Chcesz sprawdzić, kto ma lepszą kondycję?',
    honestyLabel: 'Konkretna i otwarta',
    addictionLabel: 'Zero używek, sportowy tryb życia',
    wealthLabel: 'Utrzymuje się sama z własnych treningów',
    traits: ['aktywna', 'bez_nalogow', 'uczciwa', 'ambitna'],
    interests: ['Siłownia', 'Góry', 'Motoryzacja', 'Podróże', 'Zdrowe jedzenie'],
    likesPlayerBack: true,
    wealthPreference: 'balanced',
    chatStyle: 'flirty',
    trueIntentions: ['looks_focused', 'character_focused', 'casual'],
    hiddenAgendaNote: 'Na początku kręci ją chemia i energia, a dopiero potem myśli o czymś poważnym.',
    intentClues: [
      'Lubi spontaniczne spotkania i zwraca uwagę na wygląd oraz pewność siebie.',
      'Nie naciska na deklaracje — na razie chce luźno sprawdzać chemię na randkach.',
      'Jeśli złapiecie wspólny rytm i zaufanie, jest gotowa zmienić luźne randki w związek.',
    ],
    schedule: makeSchedule(1),
    lifeEventsPool: [
      'Pobiła dziś swój rekord w przysiadach i rozpiera ją energia.',
      'Trochę przeciążyła bark na treningu, marzy o masażu.',
      'Szuka chętnego na wieczorny przejazd po mieście po pracy.',
    ],
    photos: [
      { id: 'ma_1', url: GENERATED_DATING_IMAGES.womanSporty, category: 'fitness_hobby', caption: 'Poranny trening zaliczony', sceneTheme: 'portrait' },
      { id: 'ma_2', category: 'travel_vacation', caption: 'Ostatni weekend w Tatrach', sceneTheme: 'vacation' },
      { id: 'ma_3', category: 'fitness_hobby', caption: 'Rozciąganie po bieganiu', sceneTheme: 'gym' },
    ],
    phoneNumber: '+48 603 882 341',
    mapHangoutZone: 'park',
    openerMessage: 'Hej! Wyglądasz na kogoś, kto nie spędza całego weekendu pod kocem. Trenujesz coś?',
    avatarPalette: WOMAN_PALETTES[1],
    chatSteps: buildSteps('Maja', 'flirty', 'balanced'),
  },
  {
    id: 'npc_victoria_lux',
    gender: 'woman',
    name: 'Wiktoria',
    age: 26,
    city: 'Warszawa',
    job: 'Dyrektor marketingu / Influencerka',
    lifeSituation: 'Lubi wysoki standard życia, kolacje w topowych restauracjach i weekendy w Sopocie',
    personality: 'Patrzy na pieniądze, wymagająca, pewna siebie i kocha luksusową motoryzację',
    personalityType: 'gold_digger',
    partnerRequirements: 'Mężczyzna z ambicją, klasą, dobrym autem (BMW, Audi, Mercedes, Porsche) i budżetem',
    goal: 'relationship',
    bio: 'Nie przepraszam za to, że lubię dobre miejsca, mocne samochody i facetów, którzy wiedzą, dokąd zmierzają. Jeśli jeździsz czymś ciekawym — chętnie poznam.',
    honestyLabel: 'Mówi wprost, czego oczekuje',
    addictionLabel: 'Okazjonalnie szampan i koktajle',
    wealthLabel: 'Wysokie wymagania — ceni pieniądze i status',
    traits: ['bogata', 'ambitna', 'niekarana'],
    interests: ['Motoryzacja', 'Luksus', 'Restauracje', 'Podróże', 'Moda'],
    likesPlayerBack: false,
    wealthPreference: 'luxury_seeker',
    luxuryUnlockMinCarPln: 140000,
    luxuryUnlockMinWealthPln: 120000,
    chatStyle: 'luxury',
    trueIntentions: ['money_luxury', 'rich_partner', 'status_popularity'],
    hiddenAgendaNote: 'Zainteresuje się graczem dopiero wtedy, gdy zobaczy drogie auto (BMW/Audi/Mercedes/Porsche) lub duży majątek.',
    intentClues: [
      'W rozmowie co chwilę zahacza o hotele, markowe auta i styl życia.',
      'Wyraźnie ożywiła się dopiero przy temacie drogiego samochodu i dużych pieniędzy.',
      'Jej główny cel to bogaty partner i prestiżowy wizerunek u boku kogoś z kasą.',
    ],
    schedule: makeSchedule(2),
    lifeEventsPool: [
      'Była dziś na kolacji w centrum i obserwuje nowe Porsche pod lokalem.',
      'Planuje weekendowy wyjazd do spa i sprawdza, kto ma czas oraz klasę.',
      'Odrzuciła właśnie nudne zaproszenie na zwykły kebab.',
    ],
    photos: [
      { id: 'wi_1', url: GENERATED_DATING_IMAGES.womanElegant, category: 'luxury_achievements', caption: 'Wieczorne wyjście w Śródmieściu', sceneTheme: 'portrait' },
      { id: 'wi_2', url: GENERATED_DATING_IMAGES.maserati, category: 'vehicles', caption: 'Słabość do włoskich i niemieckich marek', sceneTheme: 'car' },
      { id: 'wi_3', url: GENERATED_DATING_IMAGES.apartment, category: 'home_interiors', caption: 'Detale w apartamencie', sceneTheme: 'apartment' },
    ],
    phoneNumber: '+48 791 220 905',
    mapHangoutZone: 'club',
    openerMessage: 'Widzę, że nie boisz się wysokiego poziomu. Czym podjeżdżasz pod restaurację wieczorem?',
    avatarPalette: WOMAN_PALETTES[4],
    chatSteps: buildSteps('Wiktoria', 'luxury', 'luxury_seeker'),
  },
  {
    id: 'npc_kacper_casual',
    gender: 'man',
    name: 'Kacper',
    age: 25,
    city: 'Wrocław',
    job: 'Programista i barista po godzinach',
    lifeSituation: 'Wynajmuje mieszkanie blisko Odry, pracuje zdalnie i kocha nocne przejażdżki',
    personality: 'Miły, spokojny, błyskotliwy, uważny słuchacz z lekkim dystansem do samego siebie',
    personalityType: 'kind',
    partnerRequirements: 'Szuka autentyczności — bez udawania kogoś z okładki',
    goal: 'relationship',
    bio: 'Znam najlepsze miejsca na kawę we Wrocławiu i chętnie ugotuję coś późnym wieczorem. Lubię rozmowy, które ciągną się do 2 w nocy.',
    honestyLabel: 'Szczery, nie znika bez słowa',
    addictionLabel: 'Bez nałogów, jedynie uzależnienie od espresso',
    wealthLabel: 'Dobrze zarabia w IT, ale żyje skromnie',
    traits: ['uczciwa', 'bez_nalogow', 'spokojna', 'ambitna', 'niekarana'],
    interests: ['Kawa', 'Technologia', 'Gotowanie', 'Kino', 'Podróże'],
    likesPlayerBack: true,
    wealthPreference: 'character_first',
    chatStyle: 'warm',
    trueIntentions: ['true_love', 'character_focused'],
    hiddenAgendaNote: 'Autentycznie szuka bliskiej relacji opartej na zaufaniu i cieple.',
    intentClues: [
      'Pamięta drobne szczegóły z wcześniejszych wiadomości.',
      'Nie interesuje go Twój stan konta — ważniejsze jest to, jak się przy sobie czujecie.',
      'Wprost mówi, że chce budować stabilny, bliski związek.',
    ],
    schedule: makeSchedule(0),
    lifeEventsPool: [
      'Testuje nowy przepis na domowy makaron z pesto.',
      'Miał długie spotkanie w pracy i marzy o spokojnym spacerze.',
      'Znalazł ukryty punkt widokowy nad rzeką.',
    ],
    photos: [
      { id: 'ka_1', url: GENERATED_DATING_IMAGES.manCasual, category: 'selfie_portrait', caption: 'Kawa na mieście przed pracą', sceneTheme: 'portrait' },
      { id: 'ka_2', url: GENERATED_DATING_IMAGES.apartment, category: 'home_interiors', caption: 'Kącik do pracy i wieczornych filmów', sceneTheme: 'apartment' },
      { id: 'ka_3', category: 'pets_food_party', caption: 'Domowa kolacja w piątek', sceneTheme: 'cafe' },
    ],
    phoneNumber: '+48 509 314 772',
    mapHangoutZone: 'cafe',
    openerMessage: 'Hej! Fajnie, że tu jesteś. Wolisz wieczór z dobrym jedzeniem w domu czy spontaniczny spacer?',
    avatarPalette: MAN_PALETTES[0],
    chatSteps: buildSteps('Kacper', 'warm', 'character_first'),
  },
  {
    id: 'npc_maks_sport',
    gender: 'man',
    name: 'Maksymilian',
    age: 27,
    city: 'Gdańsk',
    job: 'Inżynier i miłośnik motoryzacji',
    lifeSituation: 'Własne mieszkanie na Przymorzu, w garażu dopieszczony samochód na weekendy',
    personality: 'Dominujący, zadbany, pewny siebie, lubi sport, wodę i szybkie wieczorne trasy nad morzem',
    personalityType: 'dominant',
    partnerRequirements: 'Zadbana, z własnym zdaniem i ochotą na wspólne wypady',
    goal: 'dating',
    bio: 'Siłownia, Bałtyk o zachodzie i nocna przejażdżka bez celu. Lubię konkretnych ludzi, którzy wiedzą czego chcą.',
    honestyLabel: 'Gra w otwarte karty',
    addictionLabel: 'Bez papierosów, okazjonalnie drink ze znajomymi',
    wealthLabel: 'Dobrze poukładany finansowo, ceni zadbane auta',
    traits: ['aktywna', 'ambitna', 'bez_nalogow', 'niekarana'],
    interests: ['Siłownia', 'Motoryzacja', 'Morze', 'Podróże', 'Biznes'],
    likesPlayerBack: true,
    wealthPreference: 'status_curious',
    luxuryUnlockMinCarPln: 90000,
    chatStyle: 'flirty',
    trueIntentions: ['looks_focused', 'status_popularity'],
    hiddenAgendaNote: 'Podoba mu się wygląd i zadbany styl, a drogie auto albo ciekawy wizerunek mocno podkręcają jego uwagę.',
    intentClues: [
      'Bardzo szybko zwraca uwagę na styl ubioru, zdjęcia i pewność siebie.',
      'Lubuje się w eleganckich miejscach i prestiżowych autach.',
      'Najmocniej kręci go wrażenie, jakie robicie razem w mieście i wygląd.',
    ],
    schedule: makeSchedule(2),
    lifeEventsPool: [
      'Właśnie umył auto i szuka towarzysza na nocną trasę.',
      'Wrócił z siłowni i planuje kolację w porcie.',
      'Dostał awans w dziale projektowym.',
    ],
    photos: [
      { id: 'mk_1', url: GENERATED_DATING_IMAGES.manAthletic, category: 'fitness_hobby', caption: 'Forma sama się nie zrobi', sceneTheme: 'portrait' },
      { id: 'mk_2', url: GENERATED_DATING_IMAGES.ferrari, category: 'vehicles', caption: 'Weekendowa motoryzacja', sceneTheme: 'car' },
      { id: 'mk_3', category: 'travel_vacation', caption: 'Zachód słońca na wybrzeżu', sceneTheme: 'vacation' },
    ],
    phoneNumber: '+48 664 118 409',
    mapHangoutZone: 'marina',
    openerMessage: 'Hej! Świetny vibe na zdjęciach. Piszesz się na wieczorną przejażdżkę albo kawę?',
    avatarPalette: MAN_PALETTES[2],
    chatSteps: buildSteps('Maksymilian', 'flirty', 'status_curious'),
  },
  {
    id: 'npc_klaudia_secret',
    gender: 'woman',
    name: 'Klaudia',
    age: 22,
    city: 'Łódź',
    job: 'Fotografka eventowa',
    lifeSituation: 'Mieszka ze współlokatorką, żyje nocnym rytmem miasta i koncertów',
    personality: 'Luźna, tajemnicza, bez spięcia — potrafi być bardzo czuła, a następnego dnia zdystansowana',
    personalityType: 'laid_back',
    partnerRequirements: 'Nie naciskaj za szybko, bo zniknie — daj jej przestrzeń',
    goal: 'casual',
    bio: 'Łapię kadry, których inni nie widzą. Nie szukam etykietek na siłę, zobaczmy dokąd zaprowadzi nas zwykła rozmowa.',
    honestyLabel: 'Czasem kręci i nie mówi wszystkiego',
    addictionLabel: 'Imprezowy tryb w weekendy',
    wealthLabel: 'Żyje chwilą, nie patrzy na stan konta',
    traits: ['aktywna', 'spokojna'],
    interests: ['Fotografia', 'Muzyka', 'Nocne życie', 'Kino', 'Sztuka'],
    likesPlayerBack: true,
    wealthPreference: 'indifferent',
    chatStyle: 'chaotic',
    trueIntentions: ['hiding_intentions', 'casual'],
    hiddenAgendaNote: 'Ukrywa prawdziwe zamiary — kręci się w relacji dla emocji i nie chce szybko żadnych zobowiązań.',
    intentClues: [
      'Unika prostych odpowiedzi na pytania o to, czego właściwie szuka.',
      'Raz pisze ciepło co 5 minut, a innym razem potrafi zniknąć na pół dnia.',
      'Przyznała, że nie jest gotowa na poważny związek i woli niezobowiązującą relację.',
    ],
    schedule: makeSchedule(2),
    lifeEventsPool: [
      'Robiła zdjęcia na nocnym koncercie i odsypia do południa.',
      'Pokłóciła się ze współlokatorką o rachunki.',
      'Wyszła na miasto z aparatem szukać neonowych ujęć.',
    ],
    photos: [
      { id: 'kl_1', category: 'selfie_portrait', caption: 'Za obiektywem w centrum', sceneTheme: 'portrait' },
      { id: 'kl_2', category: 'pets_food_party', caption: 'Nocne światła i muzyka', sceneTheme: 'nightlife' },
      { id: 'kl_3', category: 'friends_daily', caption: 'Miasto po deszczu', sceneTheme: 'cafe' },
    ],
    phoneNumber: '+48 730 912 448',
    mapHangoutZone: 'downtown',
    openerMessage: 'Hej... Twój profil wygląda jakby miał w sobie jakąś historię. Zdradzisz kawałek?',
    avatarPalette: WOMAN_PALETTES[2],
    chatSteps: buildSteps('Klaudia', 'chaotic', 'indifferent'),
  },
  {
    id: 'npc_natalia_cold',
    gender: 'woman',
    name: 'Natalia',
    age: 29,
    city: 'Poznań',
    job: 'Radczyni prawna',
    lifeSituation: 'Mocno skupiona na kancelarii, niezależna, ostrożna wobec nowych osób',
    personality: 'Sarkastyczna, chłodna na start, ironiczna — trudno ją przekonać samymi słowami',
    personalityType: 'sarcastic',
    partnerRequirements: 'Brak pustych komplementów, wysoka kultura osobista i zero kryminalnych przygód',
    goal: 'acquaintance',
    bio: 'Nie odpowiadam na „hej mała”. Jeśli masz coś sensownego do powiedzenia, chętnie przeczytam.',
    honestyLabel: 'Konsekwentna i bardzo wymagająca',
    addictionLabel: 'Bez nałogów',
    wealthLabel: 'Sama świetnie zarabia — kasa jej nie imponuje',
    traits: ['ambitna', 'niekarana', 'bez_nalogow', 'uczciwa'],
    interests: ['Prawo', 'Tenis', 'Książki', 'Podróże', 'Teatr'],
    likesPlayerBack: false,
    wealthPreference: 'indifferent',
    chatStyle: 'dry',
    trueIntentions: ['not_interested', 'character_focused'],
    hiddenAgendaNote: 'Na starcie zupełnie niezainteresowana graczem — nawet drogie auta jej nie ruszają.',
    intentClues: [
      'Odpowiada krótko i z dużym dystansem.',
      'Chwalenie się majątkiem lub szybkim autem tylko ją irytuje.',
      'Nie czuje zainteresowania — musiałbyś naprawdę wyróżnić się dojrzałym charakterem.',
    ],
    schedule: makeSchedule(1),
    lifeEventsPool: [
      'Siedzi nad aktami przed poranną rozprawą.',
      'Wyszła na kort tenisowy rozładować stres.',
      'Czyta kryminał w domu z herbatą.',
    ],
    photos: [
      { id: 'na_1', category: 'fashion_style', caption: 'Po rozprawie w centrum', sceneTheme: 'work' },
      { id: 'na_2', category: 'fitness_hobby', caption: 'Weekend na korcie', sceneTheme: 'gym' },
      { id: 'na_3', category: 'home_interiors', caption: 'Spokojny wieczór z książką', sceneTheme: 'apartment' },
    ],
    phoneNumber: '+48 601 774 203',
    mapHangoutZone: 'downtown',
    openerMessage: 'Zanim zaczniemy: cenię konkret i kulturę. Czym się zajmujesz?',
    avatarPalette: WOMAN_PALETTES[3],
    chatSteps: buildSteps('Natalia', 'dry', 'indifferent'),
  },
  {
    id: 'npc_oliwier_rich',
    gender: 'man',
    name: 'Oliwier',
    age: 30,
    city: 'Warszawa',
    job: 'Właściciel agencji nieruchomości',
    lifeSituation: 'Własny penthouse, szybkie auta, lubi otaczać się ludźmi sukcesu',
    personality: 'Ambitny, charyzmatyczny, elegancki — patrzy na styl, wizerunek i ambicję partnera',
    personalityType: 'ambitious',
    partnerRequirements: 'Styl, zadbanie i chęć życia na wysokim poziomie',
    goal: 'relationship',
    bio: 'Buduję własną markę w Warszawie. Szukam osoby, z którą dobrze wygląda się na kolacji i jeszcze lepiej rozmawia po powrocie do domu.',
    honestyLabel: 'Pewny siebie, konkretny',
    addictionLabel: 'Cygaro i whisky od wielkiego dzwonu',
    wealthLabel: 'Bardzo zamożny — ceni luksus i styl',
    traits: ['bogata', 'ambitna', 'niekarana'],
    interests: ['Nieruchomości', 'Motoryzacja', 'Podróże', 'Restauracje', 'Siłownia'],
    likesPlayerBack: false,
    wealthPreference: 'luxury_seeker',
    luxuryUnlockMinCarPln: 150000,
    luxuryUnlockMinWealthPln: 100000,
    chatStyle: 'luxury',
    trueIntentions: ['status_popularity', 'looks_focused', 'money_luxury'],
    hiddenAgendaNote: 'Szuka atrakcyjnej osoby o podobnym poziomie statusu lub imponującego wizerunku.',
    intentClues: [
      'Pyta o miejsca, w których bywasz i czym interesujesz się zawodowo.',
      'Docenia luksusowe zdjęcia, drogie auta i wysoką pozycję.',
      'Najbardziej zależy mu na prestiżu, wyglądzie i wspólnym statusie.',
    ],
    schedule: makeSchedule(2),
    lifeEventsPool: [
      'Podpisał właśnie duży kontrakt na apartament w Śródmieściu.',
      'Szuka towarzystwa na wieczorny koktajl.',
      'Odbiera auto z detailingu.',
    ],
    photos: [
      { id: 'ol_1', category: 'luxury_achievements', caption: 'Spotkanie biznesowe w centrum', sceneTheme: 'work' },
      { id: 'ol_2', url: GENERATED_DATING_IMAGES.rolls, category: 'vehicles', caption: 'Klasyka w garażu', sceneTheme: 'car' },
      { id: 'ol_3', url: GENERATED_DATING_IMAGES.apartment, category: 'home_interiors', caption: 'Widok z salonu wieczorem', sceneTheme: 'apartment' },
    ],
    phoneNumber: '+48 799 551 020',
    mapHangoutZone: 'club',
    openerMessage: 'Dobry wieczór. Masz styl, który zwraca uwagę — lubisz czasem wyskoczyć na elegancką kolację?',
    avatarPalette: MAN_PALETTES[5],
    chatSteps: buildSteps('Oliwier', 'luxury', 'luxury_seeker'),
  },
  {
    id: 'npc_lena_submissive',
    gender: 'woman',
    name: 'Lena',
    age: 21,
    city: 'Warszawa',
    job: 'Studentka kosmetologii',
    lifeSituation: 'Spokojne życie w małym mieszkaniu na Ursynowie, lubi czuć się bezpiecznie przy partnerze',
    personality: 'Uległa, ciepła, bardzo delikatna — chętnie oddaje inicjatywę i lubi, gdy Ty decydujesz gdzie idziecie',
    personalityType: 'submissive',
    partnerRequirements: 'Pewny siebie, opiekuńczy i czuły mężczyzna, który potrafi poprowadzić relację',
    goal: 'relationship',
    bio: 'Lubię słuchać, wspierać i dopasowywać się do wspólnych planów. Wystarczy jedno miłe słowo i już mam lepszy dzień :)',
    honestyLabel: 'Szczera, oddana i delikatna',
    addictionLabel: 'Bez nałogów',
    wealthLabel: 'Skromna, patrzy na charakter i poczucie bezpieczeństwa',
    traits: ['uczciwa', 'bez_nalogow', 'spokojna', 'rodzinna', 'niekarana'],
    interests: ['Kawa', 'Gotowanie', 'Kino', 'Zwierzęta', 'Spacery'],
    likesPlayerBack: true,
    wealthPreference: 'character_first',
    chatStyle: 'warm',
    trueIntentions: ['true_love', 'character_focused'],
    hiddenAgendaNote: 'Bardzo szybko się przywiązuje do ciepłego, zdecydowanego partnera.',
    intentClues: [
      'Często pyta o Twoje zdanie i chętnie zgadza się na Twoje propozycje.',
      'Docenia opiekę, czułość i jasne prowadzenie rozmowy.',
      'Marzy o stałej relacji, w której może Ci w pełni zaufać.',
    ],
    schedule: makeSchedule(3),
    lifeEventsPool: [
      'Skończyła właśnie zajęcia i robi sobie herbatę w domu.',
      'Upiekła ciasteczka i czeka, aż ktoś napisze.',
      'Przegląda serial i marzy o spokojnym wieczorze we dwoje.',
    ],
    photos: [
      { id: 'le_1', url: GENERATED_DATING_IMAGES.womanWarm, category: 'selfie_portrait', caption: 'Delikatny uśmiech po zajęciach', sceneTheme: 'portrait' },
      { id: 'le_2', category: 'pets_food_party', caption: 'Domowe wypieki w niedzielę', sceneTheme: 'cafe' },
    ],
    phoneNumber: '+48 504 712 889',
    mapHangoutZone: 'cafe',
    openerMessage: 'Hej... trochę się stresuję pisać pierwsza, ale bardzo spodobał mi się Twój profil. Co robisz?',
    avatarPalette: WOMAN_PALETTES[5],
    chatSteps: buildSteps('Lena', 'warm', 'character_first'),
  },
  {
    id: 'npc_julia_jealous',
    gender: 'woman',
    name: 'Julia',
    age: 24,
    city: 'Katowice',
    job: 'Stylistka paznokci / Social media',
    lifeSituation: 'Energiczna, lubi być w centrum uwagi i mieć swojego człowieka tylko dla siebie',
    personality: 'Zazdrosna, namiętna i intensywna — gdy się zakocha, pisze co chwilę i pilnuje, komu dajesz lajki',
    personalityType: 'jealous',
    partnerRequirements: 'Pełna lojalność, zero pisania z innymi dziewczynami i dużo czasu razem',
    goal: 'relationship',
    bio: 'Albo wszystko, albo nic. Nie toleruję półśrodków ani dziwnych koleżanek. Jeśli jesteś mój, to na 100% 🔥',
    honestyLabel: 'Mówi wprost, co czuje — bez cenzury',
    addictionLabel: 'Okazjonalnie wino z przyjaciółką',
    wealthLabel: 'Zarabia sama, ceni gesty i poświęcony czas',
    traits: ['uczciwa', 'aktywna', 'ambitna'],
    interests: ['Moda', 'Muzyka', 'Imprezy', 'Motoryzacja', 'Podróże'],
    likesPlayerBack: true,
    wealthPreference: 'balanced',
    chatStyle: 'flirty',
    trueIntentions: ['true_love', 'looks_focused'],
    hiddenAgendaNote: 'Bardzo mocno kocha, ale bywa zazdrosna o brak odpowiedzi lub inne znajomości.',
    intentClues: [
      'Od razu dopytuje, z kim spędzasz wolny wieczór.',
      'Reaguje bardzo ciepło na wyłączność i szybkie odpowiedzi.',
      'Potrzebuje ciągłego potwierdzenia, że zależy Ci tylko na niej.',
    ],
    schedule: makeSchedule(2),
    lifeEventsPool: [
      'Zastanawia się, czemu tak rzadko piszesz dziś w ciągu dnia.',
      'Właśnie wróciła z salonu i szykuje się na wyjście.',
      'Ogląda Twoje zdjęcia i uśmiecha się, choć trochę zazdrości koleżankom w mieście.',
    ],
    photos: [
      { id: 'ju_1', url: GENERATED_DATING_IMAGES.womanElegant, category: 'fashion_style', caption: 'Wieczorny look przed wyjściem', sceneTheme: 'portrait' },
      { id: 'ju_2', category: 'pets_food_party', caption: 'Kolacja na mieście', sceneTheme: 'nightlife' },
    ],
    phoneNumber: '+48 518 662 401',
    mapHangoutZone: 'club',
    openerMessage: 'Hej! Lepiej od razu powiedz — piszesz tu z wieloma dziewczynami czy tylko ze mną? 😉',
    avatarPalette: WOMAN_PALETTES[4],
    chatSteps: buildSteps('Julia', 'flirty', 'balanced'),
  },
  {
    id: 'npc_karolina_laidback',
    gender: 'woman',
    name: 'Karolina',
    age: 22,
    city: 'Gdańsk',
    job: 'Baristka i instruktorka SUP',
    lifeSituation: 'Żyje spokojnie nad morzem, nie przejmuje się drobiazgami',
    personality: 'Luźna, wyluzowana, z dużym dystansem — zero dramatów, kawa, śmiech i spontaniczne pomysły',
    personalityType: 'laid_back',
    partnerRequirements: 'Ktoś normalny, kto nie spina się bez powodu i lubi dobrą zabawę',
    goal: 'dating',
    bio: 'Plaża, pizza na murku i długie przejażdżki bez mapy. Nie lubię sztywnych randek — bądź sobą i będzie super 😎',
    honestyLabel: 'Otwarta i bezproblemowa',
    addictionLabel: 'Okazjonalnie piwo rzemieślnicze na plaży',
    wealthLabel: 'Pieniądze to tylko dodatek, liczy się klimat',
    traits: ['aktywna', 'spokojna', 'uczciwa'],
    interests: ['Morze', 'Kawa', 'Podróże', 'Muzyka', 'Spacery'],
    likesPlayerBack: true,
    wealthPreference: 'indifferent',
    chatStyle: 'warm',
    trueIntentions: ['casual', 'character_focused'],
    hiddenAgendaNote: 'Uwielbia dobry luz; zbyt oficjalny ton ją nudzi, a spontaniczność od razu kupuje.',
    intentClues: [
      'Śmieje się z formalnych tekstów i ceni prostotę.',
      'Chętnie wymienia się numerem, jeśli rozmowa płynie naturalnie.',
      'Lubi relacje bez presji, które same rozwijają się w coś większego.',
    ],
    schedule: makeSchedule(0),
    lifeEventsPool: [
      'Siedzi nad morzem z termosem i łapie zachód słońca.',
      'Skończyła zmianę w kawiarni i szuka towarzystwa na frytki.',
      'Planuje spontaniczny wypad autem w weekend.',
    ],
    photos: [
      { id: 'kr_1', url: GENERATED_DATING_IMAGES.womanSporty, category: 'travel_vacation', caption: 'Klimat nad Bałtykiem', sceneTheme: 'portrait' },
    ],
    phoneNumber: '+48 531 904 117',
    mapHangoutZone: 'marina',
    openerMessage: 'Hej! Bez zbędnego formalizmu — kawa na wynos czy spontaniczny spacer po mieście?',
    avatarPalette: WOMAN_PALETTES[2],
    chatSteps: buildSteps('Karolina', 'warm', 'indifferent'),
  },
  {
    id: 'npc_amelia_kind',
    gender: 'woman',
    name: 'Amelia',
    age: 25,
    city: 'Wrocław',
    job: 'Pielęgniarka dziecięca',
    lifeSituation: 'Mieszka z małym psem, dużo pomaga innym i szuka ciepłego domu',
    personality: 'Niezwykle miła, troskliwa, ciepła — zawsze zapyta jak minął Twój dzień i potrafi wysłuchać',
    personalityType: 'kind',
    partnerRequirements: 'Dobry człowiek z empatią, szacunkiem i spokojnym podejściem do życia',
    goal: 'relationship',
    bio: 'W pracy troszczę się o innych, a po godzinach lubię gotować, spacerować z psem i oglądać dobre filmy pod kocem 💛',
    honestyLabel: 'Bardzo szczera i życzliwa',
    addictionLabel: 'Bez nałogów',
    wealthLabel: 'Normalna, pracowita, kompletnie nie patrzy na kasę',
    traits: ['uczciwa', 'bez_nalogow', 'rodzinna', 'spokojna', 'niekarana'],
    interests: ['Zwierzęta', 'Gotowanie', 'Spacery', 'Kino', 'Książki'],
    likesPlayerBack: true,
    wealthPreference: 'character_first',
    chatStyle: 'warm',
    trueIntentions: ['true_love', 'character_focused'],
    hiddenAgendaNote: 'Autentycznie szuka dobrego serca i wspólnego, spokojnego życia.',
    intentClues: [
      'Pamięta, czy miałeś ciężki dzień i zawsze życzy Ci czegoś miłego.',
      'Reaguje ciepło na normalne rozmowy bez przechwalania się.',
      'Marzy o ciepłym związku i rodzinie w przyszłości.',
    ],
    schedule: makeSchedule(3),
    lifeEventsPool: [
      'Wróciła po długim dyżurze i odpoczywa z psem.',
      'Gotuje domową zupę i słucha spokojnej muzyki.',
      'Wyszła na wieczorny spacer po parku.',
    ],
    photos: [
      { id: 'am_1', url: GENERATED_DATING_IMAGES.womanWarm, category: 'friends_daily', caption: 'Ciepłe popołudnie w parku', sceneTheme: 'portrait' },
    ],
    phoneNumber: '+48 507 340 622',
    mapHangoutZone: 'park',
    openerMessage: 'Hej! Mam nadzieję, że masz dzisiaj dobry dzień 😊 Jak Ci się układa tydzień?',
    avatarPalette: WOMAN_PALETTES[0],
    chatSteps: buildSteps('Amelia', 'warm', 'character_first'),
  },
  {
    id: 'npc_patrycja_gold',
    gender: 'woman',
    name: 'Patrycja',
    age: 23,
    city: 'Sopot',
    job: 'Hostessa VIP / Modelka',
    lifeSituation: 'Lubi jachty, drogie hotele i facetów, którzy nie liczą każdej złotówki',
    personality: 'Wyraźnie patrzy na pieniądze, uwielbia luksus, prezenty i podwożenie dobrymi samochodami',
    personalityType: 'gold_digger',
    partnerRequirements: 'Zamożny facet z autem premium, gestem i wysokim budżetem na wspólne wyjścia',
    goal: 'dating',
    bio: 'Znam swoją wartość. Kawa w papierowym kubku mnie nie interesuje — wolę dobrą restaurację i konkretny standard 💎',
    honestyLabel: 'Szczera w kwestii wymagań finansowych',
    addictionLabel: 'Szampan i koktajle w klubach VIP',
    wealthLabel: 'Bardzo materialistyczna — liczy się portfel i auto',
    traits: ['bogata', 'aktywna'],
    interests: ['Luksus', 'Motoryzacja', 'Restauracje', 'Moda', 'Podróże'],
    likesPlayerBack: false,
    wealthPreference: 'luxury_seeker',
    luxuryUnlockMinCarPln: 120000,
    luxuryUnlockMinWealthPln: 100000,
    chatStyle: 'luxury',
    trueIntentions: ['money_luxury', 'rich_partner'],
    hiddenAgendaNote: 'Patrzy głównie na konto bankowe, prezenty i drogie auta.',
    intentClues: [
      'Bardzo szybko pyta, czym jeździsz i gdzie zabierasz dziewczyny na kolację.',
      'Ignoruje skromne propozycje, ale natychmiast się ożywia przy dużym budżecie.',
      'Szuka sponsora lub bardzo zamożnego partnera.',
    ],
    schedule: makeSchedule(2),
    lifeEventsPool: [
      'Siedzi w beach barze w Sopocie i patrzy na nowe coupe pod klubem.',
      'Planuje zakupy w luksusowym centrum handlowym.',
      'Marzy o weekendzie w drogim hotelu ze spa.',
    ],
    photos: [
      { id: 'pt_1', url: GENERATED_DATING_IMAGES.womanElegant, category: 'luxury_achievements', caption: 'Weekend w Sopocie', sceneTheme: 'portrait' },
      { id: 'pt_2', url: GENERATED_DATING_IMAGES.lambo, category: 'vehicles', caption: 'Tylko mocne fury robią wrażenie', sceneTheme: 'car' },
    ],
    phoneNumber: '+48 794 112 880',
    mapHangoutZone: 'club',
    openerMessage: 'Hej przystojniaku. Powiedz krótko — stać Cię na dobrą kolację w najlepszej knajpie w mieście? 💎',
    avatarPalette: WOMAN_PALETTES[4],
    chatSteps: buildSteps('Patrycja', 'luxury', 'luxury_seeker'),
  },
  {
    id: 'npc_hania_shy',
    gender: 'woman',
    name: 'Hania',
    age: 20,
    city: 'Kraków',
    job: 'Studentka filologii',
    lifeSituation: 'Mieszka w akademiku, spędza czas między książkami a małą kawiarnią',
    personality: 'Nieśmiała, wrażliwa, trochę się peszy przy obcych, ale gdy zaufa staje się bardzo czuła',
    personalityType: 'shy',
    partnerRequirements: 'Cierpliwy, kulturalny chłopak bez nachalności',
    goal: 'acquaintance',
    bio: 'Trochę wstydzę się ludzi na pierwszy kontakt, ale obiecuję, że kiedy się lepiej poznamy, nie przestanę się śmiać 🙈',
    honestyLabel: 'Szczera i bardzo wrażliwa',
    addictionLabel: 'Zero używek',
    wealthLabel: 'Studencki budżet, nie zwraca uwagi na status',
    traits: ['bez_nalogow', 'spokojna', 'uczciwa', 'niekarana'],
    interests: ['Książki', 'Kawa', 'Kino', 'Sztuka', 'Spacery'],
    likesPlayerBack: true,
    wealthPreference: 'character_first',
    chatStyle: 'warm',
    trueIntentions: ['true_love', 'friendship'],
    hiddenAgendaNote: 'Potrzebuje trochę cierpliwości przed podaniem numeru, ale potrafi się głęboko zakochać.',
    intentClues: [
      'Czasem przeprasza za to, że nie wie co napisać.',
      'Reaguje bardzo dobrze na spokojne komplementy bez presji.',
      'Gdy zaufa, sama chce się spotkać w spokojnym miejscu.',
    ],
    schedule: makeSchedule(0),
    lifeEventsPool: [
      'Czyta powieść w kawiarni na Kazimierzu.',
      'Uczy się do egzaminu i robi sobie długą przerwę.',
      'Słucha deszczu za oknem z ciepłą herbatą.',
    ],
    photos: [
      { id: 'ha_1', category: 'selfie_portrait', caption: 'Spokojny kadr z biblioteki', sceneTheme: 'portrait' },
    ],
    phoneNumber: '+48 501 229 415',
    mapHangoutZone: 'cafe',
    openerMessage: 'Cześć... mam nadzieję, że nie przeszkadzam. Zastanawiałam się, czy zagadać 😊',
    avatarPalette: WOMAN_PALETTES[1],
    chatSteps: buildSteps('Hania', 'warm', 'character_first'),
  },
  {
    id: 'npc_sand_party',
    gender: 'woman',
    name: 'Sandra',
    age: 24,
    city: 'Łódź',
    job: 'Promotorka klubowa',
    lifeSituation: 'Żyje nocnym rytmem miasta, zna każdego DJ-a i każdą imprezę',
    personality: 'Imprezowa, żywiołowa, zawsze chętna na wyjście na miasto, głośna muzyka i zero nudy',
    personalityType: 'party',
    partnerRequirements: 'Ktoś, kto nie siedzi ciągle w domu i potrafi się bawić',
    goal: 'casual',
    bio: 'Piątek zaczyna się u mnie już w czwartek 🎉 Kluby, koncerty, nocna jazda i dobre towarzystwo. Chcesz dołączyć?',
    honestyLabel: 'Otwarta i spontaniczna',
    addictionLabel: 'Imprezy w weekendy',
    wealthLabel: 'Lubi się bawić, ale nie oczekuje luksusu',
    traits: ['aktywna'],
    interests: ['Imprezy', 'Muzyka', 'Taniec', 'Nocna jazda', 'Moda'],
    likesPlayerBack: true,
    wealthPreference: 'balanced',
    chatStyle: 'flirty',
    trueIntentions: ['casual', 'looks_focused'],
    hiddenAgendaNote: 'Szybko daje numer i chętnie wychodzi na spontaniczne spotkania.',
    intentClues: [
      'Często proponuje wyjście na miasto lub nocną przejażdżkę.',
      'Nudzą ją zbyt długie rozmowy bez konkretnego planu.',
      'Lubi ludzi z energią i luzem.',
    ],
    schedule: makeSchedule(2),
    lifeEventsPool: [
      'Szykuje się właśnie na piątkową imprezę w centrum.',
      'Wysyła fotki z koncertu znajomych.',
      'Szuka kogoś na późny kebab albo nocną trasę po mieście.',
    ],
    photos: [
      { id: 'sa_1', category: 'pets_food_party', caption: 'Nocna energia w klubie', sceneTheme: 'nightlife' },
    ],
    phoneNumber: '+48 538 776 902',
    mapHangoutZone: 'club',
    openerMessage: 'Elo! Wyglądasz jak ktoś, kto lubi wyjść z domu w piątek — jakie plany? 🎉',
    avatarPalette: WOMAN_PALETTES[3],
    chatSteps: buildSteps('Sandra', 'flirty', 'balanced'),
  },
  {
    id: 'npc_tomek_romantic',
    gender: 'man',
    name: 'Tomasz',
    age: 26,
    city: 'Poznań',
    job: 'Fotograf ślubny i gitarzysta',
    lifeSituation: 'Mieszka w klimatycznej kamienicy, szuka jednej wyjątkowej osoby',
    personality: 'Romantyczny, czuły, kulturalny — pisze piękne wiadomości, pamięta o drobiazgach i marzy o kolacji przy świecach',
    personalityType: 'romantic',
    partnerRequirements: 'Wrażliwość, szczerość i chęć budowania prawdziwej bliskości',
    goal: 'relationship',
    bio: 'Robię zdjęcia ludziom, którzy się kochają. Teraz pora na własną historię 🌹 Spacery o zachodzie, kino i dobre wino.',
    honestyLabel: 'Szczery i wierny',
    addictionLabel: 'Okazjonalnie lampka wina',
    wealthLabel: 'Normalny poziom, ważniejsze są uczucia',
    traits: ['uczciwa', 'rodzinna', 'spokojna', 'niekarana'],
    interests: ['Fotografia', 'Muzyka', 'Kino', 'Podróże', 'Gotowanie'],
    likesPlayerBack: true,
    wealthPreference: 'character_first',
    chatStyle: 'warm',
    trueIntentions: ['true_love', 'character_focused'],
    hiddenAgendaNote: 'Kocha romantyczne randki, spacery i czułe rozmowy telefoniczne.',
    intentClues: [
      'Bardzo szybko proponuje spacer albo spokojną kolację.',
      'Docenia uczucia i nie zwraca uwagi na pieniądze.',
      'Szuka prawdziwej, głębokiej miłości.',
    ],
    schedule: makeSchedule(1),
    lifeEventsPool: [
      'Obrabia zdjęcia z weekendowej sesji w parku.',
      'Gra na gitarze i myśli o kolacji przy świecach.',
      'Znalazł świetny punkt na zachód słońca.',
    ],
    photos: [
      { id: 'tm_1', url: GENERATED_DATING_IMAGES.manCasual, category: 'selfie_portrait', caption: 'Złota godzina w mieście', sceneTheme: 'portrait' },
    ],
    phoneNumber: '+48 609 441 720',
    mapHangoutZone: 'park',
    openerMessage: 'Hej! Masz w sobie bardzo ciepłą energię. Co najbardziej lubisz robić w wolny wieczór? 🌹',
    avatarPalette: MAN_PALETTES[1],
    chatSteps: buildSteps('Tomasz', 'warm', 'character_first'),
  },
  {
    id: 'npc_roksana_luxury',
    gender: 'woman',
    name: 'Roksana',
    age: 23,
    city: 'Warszawa',
    job: 'Influencerka beauty & modelka',
    lifeSituation: 'Mieszka na Mokotowie, kocha butiki na Mokotowskiej, drogie perfumy i weekendy w SPA',
    personality: 'Uwodzicielska, kokieteryjna i bardzo świadoma swojego uroku — potrafi słodko owinąć sobie wokół palca każdego, kto ma gruby portfel',
    personalityType: 'gold_digger',
    partnerRequirements: 'Hojny mężczyzna, który uwielbia rozpieszczać piękną kobietę prezentami i kolacjami',
    goal: 'dating',
    bio: 'Pocałunek na dobry wieczór, spacer po butikach i błysk w oku 💋 Jeśli umiesz sprawić, że poczuję się jak księżniczka, odwdzięczę się podwójnie…',
    honestyLabel: 'Otwarcie kokieteryjna',
    addictionLabel: 'Szampan i zakupy',
    wealthLabel: 'Kocha prezenty, luksus i wysokie rachunki',
    traits: ['bogata', 'aktywna'],
    interests: ['Moda', 'Luksus', 'Restauracje', 'Podróże', 'Fotografia'],
    likesPlayerBack: true,
    wealthPreference: 'luxury_seeker',
    luxuryUnlockMinCarPln: 90000,
    luxuryUnlockMinWealthPln: 25000,
    chatStyle: 'luxury',
    trueIntentions: ['money_luxury', 'rich_partner'],
    hiddenAgendaNote: 'Uwodzi gracza słodkimi słówkami i obietnicami bliskości, żeby wyciągać prezenty i przelewy.',
    intentClues: [
      'Często wspomina o nowej torebce, perfumach lub drogiej kolacji.',
      'Kiedy temat schodzi na zakupy, zaczyna mocno flirtować i kusić.',
      'Niekoniecznie kocha na zabój, ale uwielbia być rozpieszczana za Twoje pieniądze.',
    ],
    schedule: makeSchedule(3),
    lifeEventsPool: [
      'Przymierza nową sukienkę w butiku w centrum i robi zdjęcia przed lustrem.',
      'Sączy prosecco w hotelowym lobby i szuka kogoś na wieczór.',
      'Wypatrzyła w galerii wymarzone szpilki i perfumy.',
    ],
    photos: [
      { id: 'rk_1', url: GENERATED_DATING_IMAGES.womanElegant, category: 'selfie_portrait', caption: 'Wieczorny błysk na mieście', sceneTheme: 'portrait' },
      { id: 'rk_2', url: GENERATED_DATING_IMAGES.maserati, category: 'vehicles', caption: 'Takie wyjazdy uwielbiam', sceneTheme: 'car' },
    ],
    phoneNumber: '+48 791 334 510',
    mapHangoutZone: 'downtown',
    openerMessage: 'Hej przystojniaku 😘 Wiesz, mam dziś ochotę na trochę luksusu i długi wieczór we dwoje… zabierzesz mnie na małe zakupy?',
    avatarPalette: WOMAN_PALETTES[4],
    chatSteps: buildSteps('Roksana', 'luxury', 'luxury_seeker'),
  },
  {
    id: 'npc_julita_sweet',
    gender: 'woman',
    name: 'Julita',
    age: 21,
    city: 'Wrocław',
    job: 'Cukierniczka i baristka',
    lifeSituation: 'Piecze własne makaroniki, mieszka przy małym parku z kotem',
    personality: 'Przesłodka, czuła i lekko zawstydzona — uwielbia przytulanie, trzymanie za rękę i urocze wiadomości z serduszkami',
    personalityType: 'romantic',
    partnerRequirements: 'Ciepły chłopak do przytulania, wspólnych filmów i długich spacerów',
    goal: 'relationship',
    bio: 'Pieczę dla Ciebie najpyszniejsze ciastka pod warunkiem, że po spacerze mocno mnie przytulisz 🥺🫶',
    honestyLabel: 'Szczera do bólu i bardzo czuła',
    addictionLabel: 'Tylko dobra kawa i słodycze',
    wealthLabel: 'Liczy się serce i czułość',
    traits: ['uczciwa', 'bez_nalogow', 'rodzinna', 'niekarana'],
    interests: ['Gotowanie', 'Kawa', 'Spacery', 'Zwierzęta', 'Kino'],
    likesPlayerBack: true,
    wealthPreference: 'character_first',
    chatStyle: 'warm',
    trueIntentions: ['true_love', 'character_focused'],
    hiddenAgendaNote: 'Bardzo słodka i lojalna — kocha pisać urocze wiadomości i chodzić za rękę.',
    intentClues: [
      'Używa masy słodkich zdrobnień i emotek.',
      'Marzy o spokojnym spacerze za rączkę i wspólnym wieczorze.',
      'Naprawdę zależy jej na uczuciach i bliskości.',
    ],
    schedule: makeSchedule(0),
    lifeEventsPool: [
      'Wyciąga z pieca świeże croissanty i myśli o Tobie.',
      'Głaszcze kota na parapecie i pisze słodkie wiadomości.',
      'Wybiera film na wieczór pod kocem.',
    ],
    photos: [
      { id: 'jl_1', url: GENERATED_DATING_IMAGES.womanWarm, category: 'selfie_portrait', caption: 'Poranna kawa i uśmiech', sceneTheme: 'portrait' },
    ],
    phoneNumber: '+48 512 889 104',
    mapHangoutZone: 'park',
    openerMessage: 'Hej… trochę się stresowałam przed napisaniem, ale strasznie spodobał mi się Twój uśmiech! Jak mija dzionek? 👉👈',
    avatarPalette: WOMAN_PALETTES[0],
    chatSteps: buildSteps('Julita', 'warm', 'character_first'),
  },
  {
    id: 'npc_damian_luxury',
    gender: 'man',
    name: 'Damian',
    age: 29,
    city: 'Gdańsk',
    job: 'Konsultant wizerunku & model fitness',
    lifeSituation: 'Uwielbia ekskluzywne lokale nad zatoką i elegancki styl życia',
    personality: 'Charyzmatyczny uwodziciel — wie jak prawić komplementy, ale najchętniej bawi się na koszt zamożnej partnerki lub partnera',
    personalityType: 'gold_digger',
    partnerRequirements: 'Ktoś z klasą, kto lubi fundować wspólne kolacje, wyjazdy i prezenty',
    goal: 'casual',
    bio: 'Wiem jak sprawić, żebyś poczuł/a motyle w brzuchu… zwłaszcza jeśli potrafisz zadbać o nasz luksusowy wieczór ✨🥂',
    honestyLabel: 'Urokliwy gracz',
    addictionLabel: 'Okazjonalnie whisky',
    wealthLabel: 'Ceni sponsorowane wyjścia i luksusowe dodatki',
    traits: ['aktywna', 'bogata'],
    interests: ['Luksus', 'Siłownia', 'Morze', 'Restauracje', 'Moda'],
    likesPlayerBack: true,
    wealthPreference: 'luxury_seeker',
    luxuryUnlockMinCarPln: 90000,
    luxuryUnlockMinWealthPln: 30000,
    chatStyle: 'luxury',
    trueIntentions: ['money_luxury', 'casual'],
    hiddenAgendaNote: 'Mocno uwodzi i obiecuje gorące spotkania, żeby zyskać drogie prezenty i transfery.',
    intentClues: [
      'Często wspomina o eleganckim zegarku albo wyjeździe do SPA.',
      'Flirtuje zmysłowo za każdym razem, gdy wyczuje Twój duży budżet.',
      'Traktuje Cię jak sponsora/sponsorkę świetnego stylu życia.',
    ],
    schedule: makeSchedule(2),
    lifeEventsPool: [
      'Spaceruje po marinie i rozgląda się za elegancką restauracją.',
      'Przymierza nową marynarkę w galerii.',
      'Wysyła kuszące spojrzenie na wieczorne wyjście.',
    ],
    photos: [
      { id: 'dm_1', url: GENERATED_DATING_IMAGES.manAthletic, category: 'selfie_portrait', caption: 'Po treningu nad zatoką', sceneTheme: 'portrait' },
    ],
    phoneNumber: '+48 662 910 388',
    mapHangoutZone: 'marina',
    openerMessage: 'Hej skarbie 🔥 Masz w sobie niesamowity magnetyzm… może zabierzesz mnie dziś na wykwintną kolację?',
    avatarPalette: MAN_PALETTES[3],
    chatSteps: buildSteps('Damian', 'luxury', 'luxury_seeker'),
  },
  {
    id: 'npc_kalina_passionate',
    gender: 'woman',
    name: 'Kalina',
    age: 25,
    city: 'Kraków',
    job: 'Instruktorka tańca latynoskiego',
    lifeSituation: 'Prowadzi wieczorne zajęcia salsy i bachaty w centrum',
    personality: 'Namiętna, żywiołowa, zmysłowa — uwielbia dotyk, taniec w parze i gorące pocałunki po nocnej przejażdżce',
    personalityType: 'adventurous',
    partnerRequirements: 'Pewny siebie partner, który nie boi się namiętności i nocnych przygód',
    goal: 'dating',
    bio: 'W tańcu wystarczy jeden dotyk dłoni w talii, żeby poczuć chemię 🔥 Wsiadaj do auta albo zaproś mnie na parkiet!',
    honestyLabel: 'Otwarta i bezpośrednia',
    addictionLabel: 'Bez nałogów',
    wealthLabel: 'Liczy się chemia i temperament',
    traits: ['aktywna', 'uczciwa', 'niekarana'],
    interests: ['Taniec', 'Muzyka', 'Nocna jazda', 'Podróże', 'Sport'],
    likesPlayerBack: true,
    wealthPreference: 'balanced',
    chatStyle: 'flirty',
    trueIntentions: ['true_love', 'looks_focused'],
    hiddenAgendaNote: 'Uwielbia namiętne gesty, taniec, dotyk i spontaniczne nocne jazdy.',
    intentClues: [
      'Bardzo szybko reaguje na flirt, dotyk i komplementy.',
      'Kocha wspólne przejażdżki autem i gorące pocałunki.',
      'Szuka silnej chemii, z której może narodzić się coś stałego.',
    ],
    schedule: makeSchedule(1),
    lifeEventsPool: [
      'Kończy próby taneczne i ma jeszcze mnóstwo energii.',
      'Słucha latynoskich rytmów jadąc przez miasto.',
      'Rozgrzewa się na sali przed wieczornym kursem.',
    ],
    photos: [
      { id: 'kl_1', url: GENERATED_DATING_IMAGES.womanSporty, category: 'fitness_hobby', caption: 'Po zajęciach bachaty', sceneTheme: 'gym' },
    ],
    phoneNumber: '+48 509 773 219',
    mapHangoutZone: 'club',
    openerMessage: 'Hej przystojniaku 💃🔥 Wyglądasz jakbyś potrafił poprowadzić nie tylko auto, ale i kobietę w tańcu… sprawdzimy?',
    avatarPalette: WOMAN_PALETTES[2],
    chatSteps: buildSteps('Kalina', 'flirty', 'balanced'),
  },
  {
    id: 'npc_gabriel_warm',
    gender: 'man',
    name: 'Gabriel',
    age: 24,
    city: 'Gdańsk',
    job: 'Ratownik wodny i trener pływania',
    lifeSituation: 'Mieszka blisko plaży, spokojny i bardzo opiekuńczy',
    personality: 'Opiekuńczy, wierny, ciepły — zawsze poda bluzę kiedy zrobi się chłodno i uwielbia chodzić za rękę brzegiem morza',
    personalityType: 'kind',
    partnerRequirements: 'Dobre serce i chęć wspólnych spacerów oraz spokojnego życia',
    goal: 'relationship',
    bio: 'Spokojny facet z dużym sercem 🌊 Lubię gotować, słuchać uważnie i być oparciem wtedy, kiedy najbardziej tego potrzebujesz.',
    honestyLabel: 'Uczciwy i oddany',
    addictionLabel: 'Bez nałogów',
    wealthLabel: 'Pieniądze nie mają żadnego znaczenia',
    traits: ['bez_nalogow', 'uczciwa', 'rodzinna', 'aktywna', 'niekarana'],
    interests: ['Morze', 'Sport', 'Gotowanie', 'Spacery', 'Kino'],
    likesPlayerBack: true,
    wealthPreference: 'character_first',
    chatStyle: 'warm',
    trueIntentions: ['true_love', 'character_focused'],
    hiddenAgendaNote: 'Bardzo lojalny i rodzinny — świetny materiał na stały związek i rodzinę.',
    intentClues: [
      'Często pyta o Twój nastrój i samopoczucie.',
      'Reaguje ciepło na czułe gesty i rozmowę o przyszłości.',
      'Marzy o poważnej, kochającej relacji.',
    ],
    schedule: makeSchedule(0),
    lifeEventsPool: [
      'Spaceruje brzegiem zatoki o zachodzie słońca.',
      'Gotuje domowy makaron po porannym pływaniu.',
      'Odpoczywa z książką i kubkiem herbaty.',
    ],
    photos: [
      { id: 'gb_1', url: GENERATED_DATING_IMAGES.manCasual, category: 'selfie_portrait', caption: 'Nad morzem po dyżurze', sceneTheme: 'portrait' },
    ],
    phoneNumber: '+48 604 518 930',
    mapHangoutZone: 'marina',
    openerMessage: 'Hej! Twój opis od razu wywołał u mnie uśmiech. Masz ochotę na spokojny spacer kiedyś wieczorem? 😊',
    avatarPalette: MAN_PALETTES[0],
    chatSteps: buildSteps('Gabriel', 'warm', 'character_first'),
  },
  {
    id: 'npc_laura_seductive',
    gender: 'woman',
    name: 'Lauretta',
    age: 26,
    city: 'Katowice',
    job: 'Hostessa VIP & stylistka',
    lifeSituation: 'Obraca się w świecie ekskluzywnych klubów i drogich samochodów',
    personality: 'Kusząca, bezpruderyjna kokietka — umie rozpalić zmysły jednym spojrzeniem, szczególnie jeśli czuje w powietrzu luksus i prezenty',
    personalityType: 'gold_digger',
    partnerRequirements: 'Konkretny partner z gestem, dobrym autem i wolnym limitem na karcie',
    goal: 'casual',
    bio: 'Lubię nocną jazdę, szept na ucho i małe sekrety na tylnym siedzeniu 😉 Jeśli potrafisz mnie rozpieszczać, nie będziesz żałować…',
    honestyLabel: 'Kusząca i tajemnicza',
    addictionLabel: 'Okazjonalnie koktajle',
    wealthLabel: 'Uwielbia drogie niespodzianki',
    traits: ['bogata', 'aktywna'],
    interests: ['Motoryzacja', 'Luksus', 'Imprezy', 'Moda', 'Nocna jazda'],
    likesPlayerBack: true,
    wealthPreference: 'luxury_seeker',
    luxuryUnlockMinCarPln: 75000,
    luxuryUnlockMinWealthPln: 20000,
    chatStyle: 'luxury',
    trueIntentions: ['money_luxury', 'rich_partner'],
    hiddenAgendaNote: 'Uwodzi gracza intensywnym flirtem i zmysłowością w zamian za zakupy i drogie gesty.',
    intentClues: [
      'Bardzo otwarcie kusi wizją bliskiego wieczoru we dwoje.',
      'Delikatnie podsuwa pomysły na drobne prezenty lub zakupy.',
      'Świetnie udaje wielką chemię, dopóki chętnie za nią płacisz.',
    ],
    schedule: makeSchedule(3),
    lifeEventsPool: [
      'Poprawia szminkę przed wejściem do strefy VIP.',
      'Ogląda nowe buty w ekskluzywnym salonie.',
      'Pisze kuszące wiadomości późnym wieczorem.',
    ],
    photos: [
      { id: 'lr_1', url: GENERATED_DATING_IMAGES.womanElegant, category: 'selfie_portrait', caption: 'Wieczór tylko dla wybranych', sceneTheme: 'portrait' },
    ],
    phoneNumber: '+48 788 205 641',
    mapHangoutZone: 'club',
    openerMessage: 'Hej przystojniaku 💋 Nudzę się trochę dziś w nocy… podjedziesz lepszą furą i zrobisz mi małą niespodziankę?',
    avatarPalette: WOMAN_PALETTES[4],
    chatSteps: buildSteps('Lauretta', 'luxury', 'luxury_seeker'),
  },
  {
    id: 'npc_olivier_charmer',
    gender: 'man',
    name: 'Oliwier',
    age: 28,
    city: 'Warszawa',
    job: 'Barman w koktajlbarze premium',
    lifeSituation: 'Mieszka w Śródmieściu, król nocnych rozmów i spontanicznych wypadów',
    personality: 'Uwodzicielski, pewny siebie i szarmancki — potrafi słuchać, ale lubi też gorący flirt i odważne komplementy',
    personalityType: 'dominant',
    partnerRequirements: 'Ktoś chętny na dobrą zabawę, koktajle i nocny spacer po mieście',
    goal: 'dating',
    bio: 'Zrobię Ci najlepszego drinka w mieście, a potem zabiorę Cię na nocny przejazd bez celu 🍸✨',
    honestyLabel: 'Pewny siebie i bezpośredni',
    addictionLabel: 'Okazjonalnie impreza',
    wealthLabel: 'Normalny dystans do kasy',
    traits: ['aktywna', 'niekarana'],
    interests: ['Muzyka', 'Imprezy', 'Motoryzacja', 'Kino', 'Podróże'],
    likesPlayerBack: true,
    wealthPreference: 'balanced',
    chatStyle: 'flirty',
    trueIntentions: ['casual', 'true_love'],
    hiddenAgendaNote: 'Pewny siebie, namiętny, chętnie spotyka się w nocy i odwozi samochodem.',
    intentClues: [
      'Bardzo lubi przejmować stery i zapraszać na nocne spotkania.',
      'Reaguje dobrze na odważny flirt i pewność siebie.',
      'Przy dłuższym kontakcie potrafi zaangażować się naprawdę.',
    ],
    schedule: makeSchedule(2),
    lifeEventsPool: [
      'Testuje nowy autorski koktajl przed otwarciem baru.',
      'Wyjeżdża autem na nocny objazd Śródmieścia.',
      'Słucha nocnej playlisty w domu.',
    ],
    photos: [
      { id: 'ol_1', url: GENERATED_DATING_IMAGES.manAthletic, category: 'selfie_portrait', caption: 'Za barem po północy', sceneTheme: 'nightlife' },
    ],
    phoneNumber: '+48 693 114 827',
    mapHangoutZone: 'downtown',
    openerMessage: 'Hej! Masz takie spojrzenie, że aż ciężko przejść obojętnie 😏 Wpadniesz dziś wieczorem na drinka?',
    avatarPalette: MAN_PALETTES[2],
    chatSteps: buildSteps('Oliwier', 'flirty', 'balanced'),
  },
];

// Procedural generator for 180 additional rich women & men (nearly 200 profiles total across Poland)
const FEMALE_FIRST_NAMES = [
  'Alicja', 'Oliwia', 'Karolina', 'Martyna', 'Amelia', 'Julia', 'Kinga', 'Weronika',
  'Patrycja', 'Magda', 'Sandra', 'Dominika', 'Pola', 'Hania', 'Iga', 'Aleksandra',
  'Nikola', 'Paulina', 'Gabrysia', 'Milena', 'Wiktoria', 'Nadia', 'Zofia', 'Kornelia',
  'Blanka', 'Marcelina', 'Rozalia', 'Emilia', 'Malwina', 'Laura', 'Sara', 'Monika',
  'Agnieszka', 'Justyna', 'Sylwia', 'Klaudia', 'Daria', 'Anita', 'Beata', 'Eliza',
  'Kasia', 'Natalka', 'Ewelina', 'Edyta', 'Joanna', 'Jagoda', 'Tola', 'Maja',
  'Lenka', 'Bianka', 'Vanessa', 'Adrianna', 'Marika', 'Kamila', 'Róża', 'Sabina',
  'Celina', 'Dagmara', 'Gaja', 'Helena', 'Inga', 'Izabela', 'Jowita', 'Klara',
  'Lidia', 'Łucja', 'Marzena', 'Melania', 'Miriam', 'Nel', 'Nina', 'Oktawia',
  'Paula', 'Roksana', 'Sonia', 'Tamara', 'Tatiana', 'Ula', 'Wanda', 'Żaneta',
];

const MALE_FIRST_NAMES = [
  'Szymon', 'Mateusz', 'Jakub', 'Bartek', 'Michał', 'Filip', 'Dawid', 'Patryk',
  'Igor', 'Tomek', 'Damian', 'Kamil', 'Sebastian', 'Adrian', 'Hubert', 'Marek',
  'Łukasz', 'Janek', 'Nikoś', 'Piotr', 'Rafał', 'Krystian', 'Grzegorz', 'Daniel',
  'Wojtek', 'Marcin', 'Oskar', 'Konrad', 'Wiktor', 'Karol', 'Norbert', 'Fabian',
  'Bruno', 'Marcel', 'Błażej', 'Eryk', 'Alan', 'Kornel', 'Przemek', 'Radek',
  'Antek', 'Maciek', 'Kacper', 'Franek', 'Tymon', 'Leon', 'Olaf', 'Miłosz',
  'Mikołaj', 'Bartosz', 'Cezary', 'Dorian', 'Emil', 'Gustaw', 'Heniek', 'Iwo',
  'Jarek', 'Kajetan', 'Kuba', 'Max', 'Natan', 'Nikodem', 'Olek', 'Remigiusz',
  'Robert', 'Roman', 'Samuel', 'Stefan', 'Tadeusz', 'Tobiasz', 'Tymoteusz', 'Witold',
  'Zachary', 'Adam', 'Borys', 'Cyryl', 'Denis', 'Dominik', 'Edward', 'Ksawery',
];

const CITIES = [
  'Warszawa', 'Kraków', 'Wrocław', 'Gdańsk', 'Poznań', 'Łódź',
  'Katowice', 'Sopot', 'Gdynia', 'Lublin', 'Szczecin', 'Bydgoszcz',
  'Rzeszów', 'Białystok', 'Toruń', 'Zakopane', 'Olsztyn', 'Kielce',
  'Opole', 'Zielona Góra', 'Częstochowa', 'Bielsko-Biała', 'Gliwice', 'Radom',
];

const FEMALE_JOBS = [
  'Graficzka 3D', 'Pielęgniarka', 'Menadżerka kawiarni', 'Studentka psychologii', 'Kosmetolog',
  'Realtorka', 'Programistka front-end', 'Instruktorka pilatesu', 'Dziennikarka', 'Florystka',
  'Dietetyczka', 'Fotografka', 'Architektka', 'Stylistka mody', 'Właścicielka butiku', 'Lekarka',
  'Weterynarka', 'Wizażystka', 'Tłumaczka', 'Instruktorka fitness', 'Sommelierka', 'Tancerka',
  'Projektantka wnętrz', 'Farmaceutka',
];

const MALE_JOBS = [
  'Mechanik motorsportu', 'Analityk finansowy', 'Trener personalny', 'Architekt', 'Fizjoterapeuta',
  'DJ i producent', 'Właściciel studia detailingu', 'Lekarz rezydent', 'Kierownik projektu', 'Fotograf',
  'Przedsiębiorca IT', 'Pilot wycieczek', 'Prawnik', 'Barista', 'Kucharz', 'Inżynier',
  'Ratownik medyczny', 'Pilot dronów', 'Trader giełdowy', 'Szef kuchni', 'Tatuażysta', 'Deweloper',
  'Kierowca rajdowy', 'Muzyk sesyjny',
];

const PERSONALITY_CYCLE: readonly DatingPersonalityTypeId[] = [
  'submissive', 'calm', 'laid_back', 'kind', 'gold_digger', 'jealous',
  'romantic', 'shy', 'dominant', 'adventurous', 'sarcastic', 'traditional',
  'ambitious', 'party',
];

const PERSONALITY_DESC_MAP: Record<DatingPersonalityTypeId, string> = {
  submissive: 'Uległa/y, ciepła/y — lubi gdy przejmujesz inicjatywę i chętnie się dopasowuje',
  calm: 'Spokojna/y, opanowana/y, bez dramatów — ceni ciszę i szczere rozmowy',
  laid_back: 'Luźna/y, z dużym dystansem — zero spięcia i spontaniczne wyjścia',
  kind: 'Miła/y, empatyczna/y, troskliwa/y — zawsze wspiera dobrym słowem',
  gold_digger: 'Patrzy na pieniądze — liczą się dobre auta, wysoki budżet i luksus',
  jealous: 'Zazdrosna/y i intensywna/y — mocno się angażuje i potrzebuje wyłączności',
  romantic: 'Romantyczna/y i czuła/y — kocha spacery o zachodzie, kolacje i gesty',
  shy: 'Nieśmiała/y na start — otwiera się powoli, ale bardzo wiernie',
  dominant: 'Dominująca/y, pewna/y siebie — lubi rządzić planem i konkrety',
  adventurous: 'Szalona/y i przygodowa/y — kocha adrenalinę, góry i nocną jazdę',
  sarcastic: 'Sarkastyczna/y — cięty humor, droczy się i testuje Twoje nerwy',
  traditional: 'Rodzinna/y i tradycyjna/y — ceni wierność, kulturę i stały związek',
  ambitious: 'Ambitna/y — skupiona/y na karierze, biznesie i ludziach z celem',
  party: 'Imprezowa/y — kluby, koncerty, energia i znajomi do rana',
};

const WEALTH_PREFS: DatingNpcWealthPreference[] = [
  'character_first',
  'balanced',
  'status_curious',
  'luxury_seeker',
  'indifferent',
];

const CHAT_STYLES: DatingNpcChatStyle[] = ['warm', 'flirty', 'intellectual', 'luxury', 'dry', 'chaotic'];
const GOALS: DatingGoalId[] = ['relationship', 'dating', 'acquaintance', 'friends', 'casual'];
const HANGOUT_ZONES: Array<'park' | 'cafe' | 'marina' | 'club' | 'downtown'> = ['park', 'cafe', 'marina', 'club', 'downtown'];

const INTENT_SETS: DatingNpcIntentionId[][] = [
  ['true_love', 'character_focused'],
  ['friendship', 'character_focused'],
  ['casual', 'looks_focused'],
  ['money_luxury', 'rich_partner'],
  ['status_popularity', 'looks_focused'],
  ['hiding_intentions', 'casual'],
  ['not_interested'],
  ['true_love', 'looks_focused'],
];

const INTEREST_POOLS = [
  ['Kawa', 'Kino', 'Podróże', 'Gotowanie'],
  ['Siłownia', 'Sport', 'Góry', 'Zdrowie'],
  ['Motoryzacja', 'Nocna jazda', 'Luksus', 'Biznes'],
  ['Muzyka', 'Imprezy', 'Fotografia', 'Moda'],
  ['Książki', 'Zwierzęta', 'Spacery', 'Gry'],
  ['Morze', 'Taniec', 'Tenis', 'Restauracje'],
  ['Sztuka', 'Technologia', 'Kino', 'Kawa'],
];

function createProceduralNpc(index: number, gender: 'woman' | 'man', seedOffset: number): DatingProfile {
  const idx = (index + seedOffset * 3) % FEMALE_FIRST_NAMES.length;
  const name = gender === 'woman' ? FEMALE_FIRST_NAMES[idx] : MALE_FIRST_NAMES[idx];
  const age = 18 + ((index * 3 + seedOffset * 2) % 31); // 18..48
  const city = CITIES[(index + seedOffset) % CITIES.length];
  const job = gender === 'woman'
    ? FEMALE_JOBS[(index + seedOffset) % FEMALE_JOBS.length]
    : MALE_JOBS[(index + seedOffset) % MALE_JOBS.length];
  const personalityType =
    PERSONALITY_CYCLE[(index + seedOffset * 5 + (gender === 'man' ? 3 : 0)) % PERSONALITY_CYCLE.length];
  const wealthPreference: DatingNpcWealthPreference =
    personalityType === 'gold_digger'
      ? 'luxury_seeker'
      : personalityType === 'ambitious'
        ? 'status_curious'
        : personalityType === 'kind' || personalityType === 'submissive' || personalityType === 'traditional' || personalityType === 'romantic'
          ? 'character_first'
          : WEALTH_PREFS[(index + seedOffset) % WEALTH_PREFS.length];
  const chatStyle: DatingNpcChatStyle =
    personalityType === 'gold_digger'
      ? 'luxury'
      : personalityType === 'sarcastic'
        ? 'dry'
        : personalityType === 'party' || personalityType === 'jealous'
          ? 'flirty'
          : personalityType === 'calm' || personalityType === 'kind' || personalityType === 'shy' || personalityType === 'submissive'
            ? 'warm'
            : CHAT_STYLES[(index + seedOffset) % CHAT_STYLES.length];
  const goal =
    personalityType === 'traditional' || personalityType === 'romantic' || personalityType === 'submissive'
      ? 'relationship'
      : personalityType === 'party'
        ? 'casual'
        : GOALS[(index + seedOffset) % GOALS.length];
  const trueIntentions: DatingNpcIntentionId[] =
    personalityType === 'gold_digger'
      ? ['money_luxury', 'rich_partner']
      : personalityType === 'traditional' || personalityType === 'romantic' || personalityType === 'kind'
        ? ['true_love', 'character_focused']
        : INTENT_SETS[(index + seedOffset) % INTENT_SETS.length];
  const interests = INTEREST_POOLS[(index + seedOffset + (gender === 'man' ? 2 : 0)) % INTEREST_POOLS.length];
  const isMaterial = personalityType === 'gold_digger' || wealthPreference === 'luxury_seeker' || wealthPreference === 'status_curious';
  const isIndiff = trueIntentions.includes('not_interested') && personalityType !== 'submissive' && personalityType !== 'kind';

  const traits: DatingTraitId[] = [];
  if (!trueIntentions.includes('hiding_intentions')) traits.push('uczciwa');
  if (index % 3 !== 2 && personalityType !== 'party') traits.push('bez_nalogow');
  if (isMaterial) traits.push('bogata');
  if (index % 2 === 0 || personalityType === 'ambitious') traits.push('ambitna');
  if (goal === 'relationship' || personalityType === 'traditional') traits.push('rodzinna');
  if (index % 3 === 1 || personalityType === 'adventurous' || personalityType === 'party') traits.push('aktywna');
  else traits.push('spokojna');
  if (index % 4 !== 3) traits.push('niekarana');

  const palette = gender === 'woman'
    ? WOMAN_PALETTES[index % WOMAN_PALETTES.length]
    : MAN_PALETTES[index % MAN_PALETTES.length];

  const primaryImage =
    gender === 'woman'
      ? index % 5 === 0
        ? GENERATED_DATING_IMAGES.womanWarm
        : index % 5 === 2
          ? GENERATED_DATING_IMAGES.womanSporty
          : index % 5 === 4
            ? GENERATED_DATING_IMAGES.womanElegant
            : undefined
      : index % 4 === 0
        ? GENERATED_DATING_IMAGES.manCasual
        : index % 4 === 2
          ? GENERATED_DATING_IMAGES.manAthletic
          : undefined;

  const carImage = isMaterial
    ? index % 2 === 0
      ? GENERATED_DATING_IMAGES.lambo
      : GENERATED_DATING_IMAGES.maserati
    : undefined;

  const photos: DatingNpcPhoto[] = [
    {
      id: `p_${gender}_${index}_1`,
      url: primaryImage,
      category: 'selfie_portrait',
      caption: `${name}, ${city} — codzienny kadr`,
      sceneTheme: 'portrait',
    },
    {
      id: `p_${gender}_${index}_2`,
      url: carImage,
      category: (isMaterial ? 'vehicles' : 'fitness_hobby') as DatingPhotoCategoryId,
      caption: isMaterial ? 'Słabość do mocnych aut i detali' : 'Czas po pracy i pasje',
      sceneTheme: isMaterial ? 'car' : 'gym',
    },
    {
      id: `p_${gender}_${index}_3`,
      url: index % 3 === 0 ? GENERATED_DATING_IMAGES.apartment : undefined,
      category: index % 3 === 0 ? 'home_interiors' : 'travel_vacation',
      caption: index % 3 === 0 ? 'Mój kąt w mieście' : 'Wypad za miasto w wolny weekend',
      sceneTheme: index % 3 === 0 ? 'apartment' : 'vacation',
    },
  ];

  const phoneMiddle = 100 + ((index * 37 + (gender === 'man' ? 411 : 123)) % 899);
  const phoneEnd = 100 + ((index * 73 + seedOffset * 19) % 899);
  const prefix = gender === 'woman' ? 500 + (index % 80) : 600 + (index % 80);

  const intentClues: [string, string, string] = trueIntentions.includes('money_luxury')
    ? [
        'Często zwraca uwagę na marki, hotele i samochody.',
        'Wyraźnie lepiej reaguje, gdy w grze widać wysoki budżet lub prestiżowe auto.',
        'Szuka partnera z pieniędzmi, luksusem i stabilnym zapleczem.',
      ]
    : trueIntentions.includes('not_interested')
      ? [
          'W odpowiedziach wyczuwalny jest spory dystans.',
          'Nie przejawia własnej inicjatywy i rzadko podtrzymuje temat.',
          'Szczerze mówiąc — nie jest obecnie zainteresowana/y bliższą relacją.',
        ]
      : trueIntentions.includes('hiding_intentions')
        ? [
            'Mówi ogólnikami i unika konkretnych deklaracji o przyszłości.',
            'Nastrój zmienia się z wiadomości na wiadomość.',
            'Ukrywa prawdziwe zamiary i bawi się luźną znajomością bez zobowiązań.',
          ]
        : trueIntentions.includes('friendship')
          ? [
              'Rozmawia bardzo koleżeńsko, bez mocnego flirtu.',
              'Szuka przede wszystkim bratniej duszy i dobrego kontaktu.',
              'Chce przyjaźni lub spokojnej znajomości bez ciśnienia.',
            ]
          : trueIntentions.includes('casual')
            ? [
                'Lubi lekki flirt, ale ucina zbyt poważne deklaracje.',
                'Stawia na dobrą zabawę, wygląd i spontaniczność.',
                'Szuka niezobowiązującej relacji na swoich zasadach.',
              ]
            : [
                'Uważnie czyta Twoje wiadomości i dopytuje o codzienne życie.',
                'Ceni charakter, lojalność i poczucie bezpieczeństwa.',
                'Szuka prawdziwej miłości i relacji, która ma szansę przetrwać.',
              ];

  return {
    id: `npc_proc_${gender}_${index}`,
    gender,
    name,
    age,
    city,
    job,
    lifeSituation:
      index % 2 === 0
        ? `Mieszka samodzielnie w mieście ${city} i układa swoje sprawy zawodowe.`
        : `Dzieli mieszkanie ze znajomym w ${city}, mocno stawia na rozwój.`,
    personality: PERSONALITY_DESC_MAP[personalityType],
    personalityType,
    partnerRequirements: isMaterial
      ? 'Ktoś zadbany, z ambicją, własnym autem klasy premium i zdecydowanym charakterem.'
      : 'Normalność, szczerość, szacunek i odrobina zaangażowania.',
    goal,
    bio: `${job} z miasta ${city}. Lubię: ${interests.slice(0, 3).join(', ').toLowerCase()}. ${
      isMaterial
        ? 'Nie ukrywam, że lubię komfort, dobre auta i poziom.'
        : 'Najważniejsza jest dobra energia i brak udawania.'
    }`,
    honestyLabel: trueIntentions.includes('hiding_intentions') ? 'Tajemnicza/y, mówi półsłówkami' : 'Konkretna/y i uczciwa/y',
    addictionLabel: index % 3 === 2 ? 'Okazjonalnie impreza w weekend' : 'Bez nałogów',
    wealthLabel: isMaterial ? 'Ceni status materialny i dobre auta' : 'Normalne podejście do pieniędzy',
    traits: Array.from(new Set(traits)),
    interests,
    likesPlayerBack: !isIndiff && !isMaterial && index % 5 !== 4,
    wealthPreference,
    luxuryUnlockMinCarPln: isMaterial ? 110000 : undefined,
    luxuryUnlockMinWealthPln: isMaterial ? 80000 : undefined,
    chatStyle,
    trueIntentions,
    hiddenAgendaNote: intentClues[2],
    intentClues,
    schedule: makeSchedule(index),
    lifeEventsPool: [
      `Miał/a dziś intensywny dzień jako ${job.toLowerCase()}.`,
      'Wpadł/a na kawę w centrum i przegląda wiadomości.',
      'Rozmyśla o spontanicznym wyjściu wieczorem.',
    ],
    photos,
    phoneNumber: `+48 ${prefix} ${phoneMiddle} ${phoneEnd}`,
    mapHangoutZone: HANGOUT_ZONES[index % HANGOUT_ZONES.length],
    openerMessage:
      chatStyle === 'flirty'
        ? `Hej! Miło Cię tu widzieć. Co robisz dziś wieczorem?`
        : chatStyle === 'luxury'
          ? `Cześć. Zwróciłeś moją uwagę — lubisz czasem wyskoczyć w lepsze miejsce na mieście?`
          : `Hej! Twój profil wydał mi się bardzo ciekawy. Co u Ciebie słychać?`,
    avatarPalette: palette,
    chatSteps: buildSteps(name, chatStyle, wealthPreference),
  };
}

export function getDatingCatalog(extraSeed = 0): DatingProfile[] {
  const list: DatingProfile[] = [...FEATURED_PROFILES];
  for (let i = 0; i < 90; i++) {
    list.push(createProceduralNpc(i, 'woman', extraSeed));
  }
  for (let i = 0; i < 90; i++) {
    list.push(createProceduralNpc(i, 'man', extraSeed));
  }
  return list;
}

export function getDatingProfileById(profileId: string, extraSeed = 0): DatingProfile | undefined {
  return getDatingCatalog(extraSeed).find((p) => p.id === profileId);
}
