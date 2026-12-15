import { formatGameTime } from './catalog';
import type { SaveGame } from './types';

export type DatingTraitId =
  | 'uczciwa'
  | 'bez_nalogow'
  | 'bogata'
  | 'ambitna'
  | 'rodzinna'
  | 'aktywna'
  | 'spokojna'
  | 'niekarana';

export interface DatingTraitSpec {
  id: DatingTraitId;
  label: string;
  shortDesc: string;
}

export const DATING_TRAIT_SPECS: readonly DatingTraitSpec[] = [
  {
    id: 'uczciwa',
    label: 'Uczciwa',
    shortDesc: 'Szczera, lojalna, nie kręci i dotrzymuje słowa',
  },
  {
    id: 'bez_nalogow',
    label: 'Bez nałogów',
    shortDesc: 'Zero papierosów, używek i problemów z alkoholem',
  },
  {
    id: 'bogata',
    label: 'Bogata',
    shortDesc: 'Wysoki status majątkowy, własny biznes lub duży kapitał',
  },
  {
    id: 'ambitna',
    label: 'Ambitna',
    shortDesc: 'Rozwija karierę, studia lub własne projekty',
  },
  {
    id: 'rodzinna',
    label: 'Rodzinna',
    shortDesc: 'Szuka spokojnej, stałej i ciepłej relacji',
  },
  {
    id: 'aktywna',
    label: 'Aktywna',
    shortDesc: 'Sport, podróże, siłownia i ruch na co dzień',
  },
  {
    id: 'spokojna',
    label: 'Spokojna',
    shortDesc: 'Domatorka, lubi książki, kawę i wieczory bez zgiełku',
  },
  {
    id: 'niekarana',
    label: 'Niekarana',
    shortDesc: 'Czysta kartoteka i poukładane życie',
  },
] as const;

export const DATING_MIN_AGE = 18;
export const DATING_MAX_AGE = 45;

export interface DatingAvatarPalette {
  bgFrom: string;
  bgTo: string;
  hair: string;
  skin: string;
  outfit: string;
  accent: string;
  hairStyle: 'long' | 'bob' | 'ponytail' | 'wavy';
}

export interface DatingChatStepOption {
  id: string;
  label: string;
  playerText: string;
  girlReply: string;
  positive: boolean;
}

export interface DatingProfile {
  id: string;
  name: string;
  age: number;
  city: string;
  job: string;
  bio: string;
  honestyLabel: string;
  addictionLabel: string;
  wealthLabel: string;
  traits: DatingTraitId[];
  likesPlayerBack: boolean;
  openerMessage: string;
  avatarPalette: DatingAvatarPalette;
  chatSteps: [
    DatingChatStepOption[],
    DatingChatStepOption[],
    DatingChatStepOption[],
  ];
}

export interface DatingChatMessage {
  id: string;
  sender: 'player' | 'girl';
  text: string;
  timeLabel: string;
}

export interface DatingMatchRecord {
  profileId: string;
  matchedDate: string;
  unread: boolean;
  chatStep: number;
  positiveScore: number;
  outcomeLabel?: string;
  messages: DatingChatMessage[];
}

export type DatingLookingFor = 'serious' | 'casual' | 'coffee' | 'friends';

export type DatingPlayerHairStyle = 'short' | 'quiff' | 'buzz' | 'long' | 'wavy';
export type DatingPlayerOutfitStyle = 'tshirt' | 'hoodie' | 'shirt' | 'jacket';
export type DatingPlayerGlassesStyle = 'none' | 'classic' | 'sunglasses';
export type DatingPlayerBeardStyle = 'none' | 'stubble' | 'full';
export type DatingPlayerSmokingHabit = 'zero' | 'occasional' | 'party';
export type DatingPlayerDrinkingHabit = 'zero' | 'occasional' | 'social';
export type DatingPlayerApproach = 'direct' | 'calm' | 'spontaneous';

export interface DatingPlayerAvatarStyle {
  bgFrom: string;
  bgTo: string;
  hair: string;
  skin: string;
  outfit: string;
  accent: string;
  hairStyle: DatingPlayerHairStyle;
  outfitStyle: DatingPlayerOutfitStyle;
  glasses: DatingPlayerGlassesStyle;
  beard: DatingPlayerBeardStyle;
}

export interface DatingPlayerProfile {
  displayName: string;
  age: number;
  city: string;
  headline: string;
  bio: string;
  lookingFor: DatingLookingFor;
  smokingHabit: DatingPlayerSmokingHabit;
  drinkingHabit: DatingPlayerDrinkingHabit;
  honestyApproach: DatingPlayerApproach;
  interests: string[];
  promptQuestion: string;
  promptAnswer: string;
  showCity: boolean;
  showHeadline: boolean;
  avatar: DatingPlayerAvatarStyle;
}

export interface DatingPortalFilters {
  minAge: number;
  maxAge: number;
  requiredTraits: DatingTraitId[];
  cityQuery: string;
}

export interface DatingPortalState {
  filters: DatingPortalFilters;
  extraSeed: number;
  likedIds: string[];
  passedIds: string[];
  matches: DatingMatchRecord[];
  lastMatchBannerProfileId: string | null;
  playerProfile?: DatingPlayerProfile;
}

const AVATAR_PALETTES: readonly DatingAvatarPalette[] = [
  {
    bgFrom: '#ffe4e6',
    bgTo: '#fecdd3',
    hair: '#3b2416',
    skin: '#f6cbb2',
    outfit: '#be123c',
    accent: '#fda4af',
    hairStyle: 'long',
  },
  {
    bgFrom: '#e0f2fe',
    bgTo: '#bae6fd',
    hair: '#d9a441',
    skin: '#fbe0ce',
    outfit: '#1e293b',
    accent: '#38bdf8',
    hairStyle: 'wavy',
  },
  {
    bgFrom: '#f3e8ff',
    bgTo: '#e9d5ff',
    hair: '#1f1b24',
    skin: '#f2c1a4',
    outfit: '#6d28d9',
    accent: '#c084fc',
    hairStyle: 'bob',
  },
  {
    bgFrom: '#dcfce7',
    bgTo: '#bbf7d0',
    hair: '#7c2d12',
    skin: '#f7d5be',
    outfit: '#047857',
    accent: '#6ee7b7',
    hairStyle: 'ponytail',
  },
  {
    bgFrom: '#fef3c7',
    bgTo: '#fde68a',
    hair: '#5c3a21',
    skin: '#f4c7ab',
    outfit: '#b45309',
    accent: '#fcd34d',
    hairStyle: 'wavy',
  },
  {
    bgFrom: '#f1f5f9',
    bgTo: '#cbd5e1',
    hair: '#171717',
    skin: '#f8dccb',
    outfit: '#0f172a',
    accent: '#94a3b8',
    hairStyle: 'long',
  },
];

function buildProfileChatSteps(params: {
  name: string;
  job: string;
  city: string;
  traits: DatingTraitId[];
}): [DatingChatStepOption[], DatingChatStepOption[], DatingChatStepOption[]] {
  const isRich = params.traits.includes('bogata');
  const isHonest = params.traits.includes('uczciwa');
  const isClean = params.traits.includes('bez_nalogow');
  const isActive = params.traits.includes('aktywna');

  const step1: DatingChatStepOption[] = [
    {
      id: 's1_job',
      label: 'Zapytaj o pracę i dzień',
      playerText: `Hej ${params.name}! Widzę, że pracujesz jako ${params.job.toLowerCase()} w mieście ${params.city}. Jak Ci mija dzisiaj dzień?`,
      girlReply: isRich
        ? `Hej! Dzień intensywny, właśnie zamknęłam kilka spraw zawodowych i robię sobie krótką przerwę na dobrą kawę. Lubię mieć ogarnięty grafik.`
        : `Hej! Dzięki, że pytasz — całkiem dobrze, w pracy sporo ruchu, ale wieczorem mam już chwilę dla siebie.`,
      positive: true,
    },
    {
      id: 's1_compliment',
      label: 'Napisz o dopasowaniu',
      playerText: `Cześć ${params.name}, od razu wpadł mi w oko Twój opis. Miło, że trafiliśmy na parę!`,
      girlReply: isHonest
        ? `Cześć! Bardzo mi miło, też od razu zwróciłam uwagę na Twój profil. Cenię ludzi, którzy piszą prosto i bez zbędnych gierek.`
        : `Hej! Miło to słyszeć — lubię spontaniczne wiadomości, więc chętnie chwilę popiszę.`,
      positive: true,
    },
    {
      id: 's1_dry',
      label: 'Krótkie „Co tam?”',
      playerText: `Hej, co tam?`,
      girlReply: `Hej, w porządku, ale nie przepadam za wiadomościami na dwa słowa — powiedz lepiej, czego szukasz tutaj w ${params.city}?`,
      positive: false,
    },
  ];

  const step2: DatingChatStepOption[] = [
    {
      id: 's2_values',
      label: 'Porozmawiaj o zasadach i stylu życia',
      playerText: isClean
        ? `Dla mnie ważny jest spokojny styl życia bez używek i pełna szczerość. Widzę, że mamy podobnie.`
        : `Szukam kogoś, z kim można normalnie i szczerze pogadać na co dzień. Co jest dla Ciebie najważniejsze?`,
      girlReply: isHonest && isClean
        ? `Dokładnie tak! Zero papierosów, zero kombinowania i jasne zasady — bez tego trudno w ogóle budować zaufanie.`
        : isHonest
          ? `Uczciwość to podstawa. Nawet jeśli ktoś ma gorszy dzień, wolę usłyszeć prawdę wprost.`
          : `Zdecydowanie szczerość i wzajemny szacunek, plus trochę wspólnej energii na co dzień.`,
      positive: true,
    },
    {
      id: 's2_lifestyle',
      label: 'Zapytaj o wolny czas',
      playerText: isActive
        ? `Co najchętniej robisz po godzinach — siłownia, wyjazd za miasto czy coś bardziej spokojnego?`
        : `Jak najchętniej spędzasz wolny weekend w ${params.city}?`,
      girlReply: isActive
        ? `Najczęściej trening, długi spacer albo szybki wypad samochodem za miasto. Nie umiem długo siedzieć w miejscu!`
        : isRich
          ? `Lubię dobrą kolację w spokojnym lokalu, weekendowy wyjazd albo dobry film w domu z dala od hałasu.`
          : `Najchętniej spacer, dobra kawa na mieście i wieczór przy serialu albo książce.`,
      positive: true,
    },
    {
      id: 's2_money',
      label: 'Zagadnij wprost o finanse',
      playerText: `Widzę, że świetnie sobie radzisz finansowo — zawsze zwracasz na to uwagę u innych?`,
      girlReply: isRich
        ? `Sama zapracowałam na swoją niezależność i nie szukam sponsora, ale cenię u drugiej osoby zaradność i ambicję.`
        : `Pieniądze dają spokój, ale ważniejszy jest charakter i to, żeby na siebie nawzajem nie narzekać.`,
      positive: false,
    },
  ];

  const step3: DatingChatStepOption[] = [
    {
      id: 's3_coffee',
      label: 'Zaproponuj krótką kawę',
      playerText: `Super się z Tobą pisze, ${params.name}. Może złapiemy się kiedyś na szybką kawę w ${params.city}?`,
      girlReply: `Chętnie! Zapisuję sobie ten pomysł — odezwę się, jak będę miała wolne popołudnie w tym tygodniu.`,
      positive: true,
    },
    {
      id: 's3_contact',
      label: 'Wymieńcie się kontaktem',
      playerText: `Fajnie było pogadać! Jak będziesz chciała kontynuować, daj znać — z przyjemnością popiszę jeszcze później.`,
      girlReply: `Jasne, bardzo miło się rozmawiało! Do usłyszenia niebawem.`,
      positive: true,
    },
  ];

  return [step1, step2, step3];
}

interface RawGirlSeed {
  id: string;
  name: string;
  age: number;
  city: string;
  job: string;
  bio: string;
  honestyLabel: string;
  addictionLabel: string;
  wealthLabel: string;
  traits: DatingTraitId[];
  likesPlayerBack: boolean;
  openerMessage: string;
  paletteIndex: number;
}

const BASE_GIRL_SEEDS: readonly RawGirlSeed[] = [
  {
    id: 'girl_zuzanna_21',
    name: 'Zuzanna',
    age: 21,
    city: 'Nowe Miasto Bursztynowe',
    job: 'Studentka prawa i stażystka w kancelarii',
    bio: 'Lubię jasne sytuacje, poranną kawę i długie spacery nad rzeką. Nie palę i cenię spokojną szczerość.',
    honestyLabel: 'Wzorowo uczciwa',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Stabilna sytuacja (rodzina zamożna)',
    traits: ['uczciwa', 'bez_nalogow', 'ambitna', 'niekarana', 'rodzinna'],
    likesPlayerBack: true,
    openerMessage: 'Hej! Fajnie, że się dopasowaliśmy. Cenisz w rozmowie szczerość od pierwszych minut?',
    paletteIndex: 0,
  },
  {
    id: 'girl_karolina_26',
    name: 'Karolina',
    age: 26,
    city: 'Warszawa',
    job: 'Właścicielka agencji e-commerce',
    bio: 'Prowadzę własną firmę od trzech lat. Cenię ludzi bez nałogów, którzy wiedzą, czego chcą i nie grają w gierki.',
    honestyLabel: 'Wzorowo uczciwa',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Bogata (własna firma i apartament)',
    traits: ['uczciwa', 'bez_nalogow', 'bogata', 'ambitna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Cześć! Miło Cię widzieć w parach. Jak mija Ci tydzień — bardziej w biegu czy na spokojnie?',
    paletteIndex: 1,
  },
  {
    id: 'girl_maja_19',
    name: 'Maja',
    age: 19,
    city: 'Nowe Miasto Bursztynowe',
    job: 'Studentka architektury wnętrz',
    bio: 'Rysuję, biegam 4 razy w tygodniu i słucham indie rocka. Szukam normalnego chłopaka do pogadania i wyjścia na miasto.',
    honestyLabel: 'Szczera i otwarta',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Skromny budżet studencki',
    traits: ['uczciwa', 'bez_nalogow', 'aktywna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Hejka! Widzę, że mamy parę — opowiesz w dwóch zdaniach, co najbardziej lubisz robić po godzinach?',
    paletteIndex: 3,
  },
  {
    id: 'girl_victoria_29',
    name: 'Wiktoria',
    age: 29,
    city: 'Kraków',
    job: 'Inwestorka nieruchomości i doradczyni',
    bio: 'Niezależna finansowo, dużo podróżuję samochodem i dbam o formę. Nie toleruję kłamstw ani używek.',
    honestyLabel: 'Bezkompromisowo uczciwa',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Bardzo bogata (portfel mieszkań)',
    traits: ['uczciwa', 'bez_nalogow', 'bogata', 'aktywna', 'ambitna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Hej! Od razu spodobała mi się energia Twojego profilu. Lubisz konkrety czy długie pisanie?',
    paletteIndex: 5,
  },
  {
    id: 'girl_natalia_24',
    name: 'Natalia',
    age: 24,
    city: 'Wrocław',
    job: 'Fizjoterapeutka sportowa',
    bio: 'Po pracy stawiam na ciszę, dobrą herbatę i trening. Rodzinne wartości i zaufanie są u mnie na pierwszym miejscu.',
    honestyLabel: 'Wzorowo uczciwa',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Stabilne zarobki',
    traits: ['uczciwa', 'bez_nalogow', 'rodzinna', 'aktywna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Cześć! Miło trafić na kogoś o podobnych wymaganiach. Co u Ciebie słychać?',
    paletteIndex: 2,
  },
  {
    id: 'girl_patrycja_23',
    name: 'Patrycja',
    age: 23,
    city: 'Gdańsk',
    job: 'Fotografka ślubna i eventowa',
    bio: 'Wieczory najchętniej spędzam na plaży albo w kameralnej kawiarni. Czasem zapalę na imprezie, ale zawsze jestem sobą.',
    honestyLabel: 'Szczera i bezpośrednia',
    addictionLabel: 'Okazjonalnie papierosy na imprezie',
    wealthLabel: 'Średnie dochody',
    traits: ['uczciwa', 'spokojna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Hej! Wpadłeś mi w oko w karcie profili. Lubisz spontaniczne wypady nad wodę?',
    paletteIndex: 4,
  },
  {
    id: 'girl_klaudia_27',
    name: 'Klaudia',
    age: 27,
    city: 'Warszawa',
    job: 'Dyrektorka sprzedaży w fintechu',
    bio: 'Mocno skupiona na karierze i finansach. Lubię nocne życie stolicy, szybkie auta i dobry drink po udanym tygodniu.',
    honestyLabel: 'Dystans na start',
    addictionLabel: 'Okazjonalnie alkohol i e-papieros',
    wealthLabel: 'Bogata (wysoki kontrakt menedżerski)',
    traits: ['bogata', 'ambitna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Hej! Jeśli lubisz dynamiczne tempo i nie boisz się rozmów na serio, to świetnie trafiłeś.',
    paletteIndex: 0,
  },
  {
    id: 'girl_olivia_20',
    name: 'Oliwia',
    age: 20,
    city: 'Poznań',
    job: 'Baristka i studentka psychologii',
    bio: 'Ciepła domatorka, uwielbiam gotować i piec ciasta. Szukam kogoś spokojnego, bez nałogów i z dobrym sercem.',
    honestyLabel: 'Bardzo uczciwa',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Skromne, oszczędne życie',
    traits: ['uczciwa', 'bez_nalogow', 'rodzinna', 'spokojna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Hejka! Super, że mamy parę — wolisz spokojny wieczór z filmem czy głośne wyjście na miasto?',
    paletteIndex: 4,
  },
  {
    id: 'girl_adrianna_32',
    name: 'Adrianna',
    age: 32,
    city: 'Nowe Miasto Bursztynowe',
    job: 'Lekarka stomatolog (własny gabinet)',
    bio: 'Prowadzę nowoczesny gabinet w centrum. Zero nałogów, dużo spokoju, lubię rzetelnych i uczciwych ludzi.',
    honestyLabel: 'Wzorowo uczciwa',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Bardzo zamożna (własna klinika)',
    traits: ['uczciwa', 'bez_nalogow', 'bogata', 'rodzinna', 'spokojna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Dzień dobry — albo po prostu cześć! Miło, że zaglądasz na profil. Jak mija dzień?',
    paletteIndex: 1,
  },
  {
    id: 'girl_agata_35',
    name: 'Agata',
    age: 35,
    city: 'Toruń',
    job: 'Właścicielka sieci piekarni rzemieślniczych',
    bio: 'Buduję firmę od zera i cenię równowagę między pracą a domem. Bez papierosów, bez dram — konkret i uśmiech.',
    honestyLabel: 'Szczera i rzeczowa',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Bogata (sieć lokali)',
    traits: ['uczciwa', 'bez_nalogow', 'bogata', 'rodzinna', 'ambitna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Cześć! Miło poznać kogoś, kto zwraca uwagę na charakter i konkretne wartości.',
    paletteIndex: 3,
  },
  {
    id: 'girl_weronika_18',
    name: 'Weronika',
    age: 18,
    city: 'Nowe Miasto Bursztynowe',
    job: 'Maturzystka (klasa sportowa)',
    bio: 'Świeżo po 18-tce! Trenuję lekkoatletykę, nie piję i nie palę. Chętnie poznam kogoś z dobrą energią.',
    honestyLabel: 'Szczera',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Na utrzymaniu rodziców',
    traits: ['uczciwa', 'bez_nalogow', 'aktywna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Hej! Dopiero założyłam tu profil, miło że trafiliśmy na dopasowanie!',
    paletteIndex: 2,
  },
  {
    id: 'girl_magdalena_38',
    name: 'Magdalena',
    age: 38,
    city: 'Warszawa',
    job: 'Architektka główna i wspólniczka biura',
    bio: 'Sztuka, podróże po Europie i spokojne wieczory przy dobrej muzyce. Cenię lojalność i dojrzałość.',
    honestyLabel: 'Wzorowo uczciwa',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Bardzo zamożna',
    traits: ['uczciwa', 'bez_nalogow', 'bogata', 'spokojna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Hej! Z przyjemnością zamienię kilka słów — co najbardziej cenisz w drugiej osobie?',
    paletteIndex: 5,
  },
  {
    id: 'girl_sandro_25',
    name: 'Sandra',
    age: 25,
    city: 'Łódź',
    job: 'Stylistka i influencerka modowa',
    bio: 'Dużo imprez, pokazów i spontanicznych wyjazdów. Nie lubię nudy ani sztywnych reguł.',
    honestyLabel: 'Tajemnicza / zmienna',
    addictionLabel: 'Pali e-papierosy i imprezuje',
    wealthLabel: 'Niestabilne zlecenia',
    traits: ['aktywna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Heej! Lubisz jak w życiu cały czas coś się dzieje?',
    paletteIndex: 0,
  },
  {
    id: 'girl_milena_28',
    name: 'Milena',
    age: 28,
    city: 'Kraków',
    job: 'Programistka Senior Backend',
    bio: 'Zdalna praca, góry w każdy wolny weekend i zero używek. Szukam partnera do rozmów na poziomie.',
    honestyLabel: 'Uczciwa i konkretna',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Zamożna (wysokie zarobki IT)',
    traits: ['uczciwa', 'bez_nalogow', 'bogata', 'ambitna', 'aktywna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Cześć! Widzę parę — też lubisz wyjazdy za miasto z dala od zgiełku?',
    paletteIndex: 1,
  },
  {
    id: 'girl_martyna_22',
    name: 'Martyna',
    age: 22,
    city: 'Gdańsk',
    job: 'Recepcjonistka w hotelu nad morzem',
    bio: 'Spokojna osoba, lubię długie rozmowy, zwierzęta i wieczorne spacery. Nie palę i trzymam się z dala od kłopotów.',
    honestyLabel: 'Wzorowo uczciwa',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Skromne, uczciwe zarobki',
    traits: ['uczciwa', 'bez_nalogow', 'rodzinna', 'spokojna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Hej! Miło Cię poznać. Opowiesz coś o sobie na przełamanie lodów?',
    paletteIndex: 4,
  },
  {
    id: 'girl_roksana_31',
    name: 'Roksana',
    age: 31,
    city: 'Katowice',
    job: 'Właścicielka salonu beauty premium',
    bio: 'Dbam o każdy szczegół w biznesie i w relacjach. Mam swoje zasady, ale jak komuś zaufam, jestem w 100% oddana.',
    honestyLabel: 'Szczera do bólu',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Bogata (dwa salony w mieście)',
    traits: ['uczciwa', 'bez_nalogow', 'bogata', 'ambitna', 'niekarana'],
    likesPlayerBack: false,
    openerMessage: 'Hej! Fajnie, że napisałeś.',
    paletteIndex: 2,
  },
  {
    id: 'girl_alicja_41',
    name: 'Alicja',
    age: 41,
    city: 'Poznań',
    job: 'Notariuszka',
    bio: 'Dojrzała, spokojna, cenię klasę, kulturę i uporządkowane życie bez używek i dramatów.',
    honestyLabel: 'Nieskazitelnie uczciwa',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Bardzo zamożna',
    traits: ['uczciwa', 'bez_nalogow', 'bogata', 'spokojna', 'rodzinna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Cześć! Miło zobaczyć tu profil z konkretnymi oczekiwaniami. Jak mija dzień?',
    paletteIndex: 5,
  },
  {
    id: 'girl_emilia_21',
    name: 'Emilia',
    age: 21,
    city: 'Toruń',
    job: 'Trenerka personalna',
    bio: 'Siłownia, zdrowe jedzenie, zero alkoholu i papierosów. Zarażam pozytywną energią!',
    honestyLabel: 'Uczciwa i pogodna',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Dobra sytuacja',
    traits: ['uczciwa', 'bez_nalogow', 'aktywna', 'ambitna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Hej! Trening zrobiony, teraz pora na chwilę rozmowy — co tam u Ciebie?',
    paletteIndex: 3,
  },
  {
    id: 'girl_katarzyna_34',
    name: 'Katarzyna',
    age: 34,
    city: 'Wrocław',
    job: 'Księgowa w dużej spółce',
    bio: 'Lubię liczby, porządek, książki kryminalne i weekendy w górach. Rodzina i zaufanie to dla mnie świętość.',
    honestyLabel: 'Wzorowo uczciwa',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Stabilne, wysokie dochody',
    traits: ['uczciwa', 'bez_nalogow', 'rodzinna', 'spokojna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Hej! Cieszę się z naszego dopasowania — o czym najchętniej pogadasz?',
    paletteIndex: 1,
  },
  {
    id: 'girl_dominika_26',
    name: 'Dominika',
    age: 26,
    city: 'Nowe Miasto Bursztynowe',
    job: 'Barmanka i DJ-ka klubowa',
    bio: 'Żyję nocą, lubię muzykę klubową i szybkie decyzje. Czasem bywa ostro, ale nudy nie ma.',
    honestyLabel: 'Bywa skryta',
    addictionLabel: 'Pali papierosy i lubi imprezy',
    wealthLabel: 'Średnie, zmienne zarobki',
    traits: ['aktywna'],
    likesPlayerBack: true,
    openerMessage: 'Siema! Wpadniesz kiedyś pod scenę posłuchać seta?',
    paletteIndex: 0,
  },
  {
    id: 'girl_julita_24',
    name: 'Julita',
    age: 24,
    city: 'Warszawa',
    job: 'Dziedziczka rodzinnej firmy logistycznej',
    bio: 'Zarządzam flotą transportową i jeżdżę sportowym coupe. Szukam uczciwego faceta bez nałogów.',
    honestyLabel: 'Wzorowo uczciwa',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Bardzo bogata',
    traits: ['uczciwa', 'bez_nalogow', 'bogata', 'ambitna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Hej! Widzę, że mamy wspólny vibe — interesujesz się motoryzacją czy raczej spokojnymi rzeczami?',
    paletteIndex: 5,
  },
  {
    id: 'girl_paulina_30',
    name: 'Paulina',
    age: 30,
    city: 'Gdańsk',
    job: 'Projektantka UX',
    bio: 'Spokojna natura, dużo spacerów z psem, zero papierosów. Cenię szczerość i brak nadęcia.',
    honestyLabel: 'Uczciwa',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Dobra stabilna pensja',
    traits: ['uczciwa', 'bez_nalogow', 'spokojna', 'ambitna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Cześć! Miło, że trafiło na parę — jak wygląda Twój idealny wolny dzień?',
    paletteIndex: 2,
  },
  {
    id: 'girl_izabela_43',
    name: 'Izabela',
    age: 43,
    city: 'Kraków',
    job: 'Właścicielka galerii sztuki',
    bio: 'Kultura, wernisaże, eleganckie kolacje i zero pośpiechu. Szukam szczerej znajomości z klasą.',
    honestyLabel: 'Szczera i elegancka',
    addictionLabel: 'Okazjonalnie lampka wina',
    wealthLabel: 'Bardzo bogata',
    traits: ['uczciwa', 'bogata', 'spokojna', 'niekarana'],
    likesPlayerBack: false,
    openerMessage: 'Dzień dobry, bardzo mi miło.',
    paletteIndex: 4,
  },
  {
    id: 'girl_nikola_19',
    name: 'Nikola',
    age: 19,
    city: 'Nowe Miasto Bursztynowe',
    job: 'Kreatorka wideo i studentka marketingu',
    bio: 'Energiczna, zawsze szczera wobec bliskich i całkowicie bez nałogów. Lubię dobre jedzenie i nocne jazdy autem.',
    honestyLabel: 'Wzorowo uczciwa',
    addictionLabel: 'Zero nałogów',
    wealthLabel: 'Dobra sytuacja (zlecenia social media)',
    traits: ['uczciwa', 'bez_nalogow', 'aktywna', 'ambitna', 'niekarana'],
    likesPlayerBack: true,
    openerMessage: 'Hej! Super profil — napiszesz coś więcej o tym, co Cię kręci?',
    paletteIndex: 3,
  },
];

const EXTRA_NAMES = [
  'Kornelia',
  'Laura',
  'Daria',
  'Aleksandra',
  'Sylwia',
  'Gabriela',
  'Kinga',
  'Monika',
  'Malwina',
  'Lena',
];

const EXTRA_CITIES = [
  'Nowe Miasto Bursztynowe',
  'Warszawa',
  'Kraków',
  'Wrocław',
  'Gdańsk',
  'Poznań',
  'Toruń',
];

const EXTRA_JOBS = [
  { job: 'Prawniczka korporacyjna', rich: true },
  { job: 'Właścicielka butiku online', rich: true },
  { job: 'Analityczka finansowa', rich: true },
  { job: 'Dietetyczka kliniczna', rich: false },
  { job: 'Nauczycielka języków obcych', rich: false },
  { job: 'Studentka medycyny', rich: false },
];

function hydrateSeed(seed: RawGirlSeed): DatingProfile {
  const palette = AVATAR_PALETTES[seed.paletteIndex % AVATAR_PALETTES.length];
  return {
    id: seed.id,
    name: seed.name,
    age: seed.age,
    city: seed.city,
    job: seed.job,
    bio: seed.bio,
    honestyLabel: seed.honestyLabel,
    addictionLabel: seed.addictionLabel,
    wealthLabel: seed.wealthLabel,
    traits: seed.traits,
    likesPlayerBack: seed.likesPlayerBack,
    openerMessage: seed.openerMessage,
    avatarPalette: palette,
    chatSteps: buildProfileChatSteps({
      name: seed.name,
      job: seed.job,
      city: seed.city,
      traits: seed.traits,
    }),
  };
}

function generateSeededProfile(seedIdx: number): DatingProfile {
  const name = EXTRA_NAMES[seedIdx % EXTRA_NAMES.length];
  const age = 18 + ((seedIdx * 7 + 3) % 27); // 18..44
  const city = EXTRA_CITIES[(seedIdx * 3 + 1) % EXTRA_CITIES.length];
  const jobSpec = EXTRA_JOBS[(seedIdx * 5 + 2) % EXTRA_JOBS.length];
  const isClean = seedIdx % 5 !== 4;
  const isHonest = seedIdx % 6 !== 5;
  const traits: DatingTraitId[] = ['niekarana'];
  if (isHonest) traits.push('uczciwa');
  if (isClean) traits.push('bez_nalogow');
  if (jobSpec.rich) traits.push('bogata');
  if (seedIdx % 2 === 0) traits.push('ambitna');
  if (seedIdx % 3 === 0) traits.push('rodzinna');
  if (seedIdx % 2 === 1) traits.push('aktywna');
  else traits.push('spokojna');

  return hydrateSeed({
    id: `girl_gen_${seedIdx}`,
    name,
    age,
    city,
    job: jobSpec.job,
    bio: `${jobSpec.job} z miasta ${city}. Cenię konkretne rozmowy, dobrą energię i jasne zasady na co dzień.`,
    honestyLabel: isHonest ? 'Wzorowo uczciwa' : 'Ostrożna na starcie',
    addictionLabel: isClean ? 'Zero nałogów' : 'Okazjonalnie e-papieros',
    wealthLabel: jobSpec.rich ? 'Zamożna i niezależna' : 'Stabilna sytuacja',
    traits,
    likesPlayerBack: seedIdx % 7 !== 6,
    openerMessage: `Hej ${name ? '' : ''}z tej strony! Fajnie, że trafiliśmy na parę — jak Ci mija dzisiejszy dzień?`.trim(),
    paletteIndex: seedIdx % AVATAR_PALETTES.length,
  });
}

export function getDatingCatalog(extraSeed = 0): DatingProfile[] {
  const base = BASE_GIRL_SEEDS.map(hydrateSeed);
  if (extraSeed <= 0) return base;
  const extras: DatingProfile[] = [];
  const count = Math.min(24, extraSeed * 4);
  for (let i = 0; i < count; i += 1) {
    extras.push(generateSeededProfile(i));
  }
  return [...extras, ...base];
}

export function getDatingProfileById(profileId: string, extraSeed = 0): DatingProfile | null {
  const catalog = getDatingCatalog(Math.max(extraSeed, 6));
  return catalog.find((p) => p.id === profileId) ?? null;
}

export const DATING_PLAYER_MIN_AGE = 18;
export const DATING_PLAYER_MAX_AGE = 65;

export const DATING_LOOKING_FOR_OPTIONS: ReadonlyArray<{
  id: DatingLookingFor;
  label: string;
  shortDesc: string;
}> = [
  { id: 'serious', label: 'Stała relacja', shortDesc: 'Szukam kogoś na poważnie' },
  { id: 'coffee', label: 'Kawa i rozmowy', shortDesc: 'Poznajmy się bez pośpiechu' },
  { id: 'casual', label: 'Luźne spotkania', shortDesc: 'Spontaniczne wyjścia i dobra energia' },
  { id: 'friends', label: 'Nowe znajomości', shortDesc: 'Ciekawe kontakty w okolicy' },
];

export const DATING_SMOKING_OPTIONS: ReadonlyArray<{
  id: DatingPlayerSmokingHabit;
  label: string;
}> = [
  { id: 'zero', label: 'Nie palę (zero nałogów)' },
  { id: 'occasional', label: 'Okazjonalnie' },
  { id: 'party', label: 'Tylko towarzysko' },
];

export const DATING_DRINKING_OPTIONS: ReadonlyArray<{
  id: DatingPlayerDrinkingHabit;
  label: string;
}> = [
  { id: 'zero', label: 'Zero alkoholu' },
  { id: 'occasional', label: 'Okazjonalnie' },
  { id: 'social', label: 'Towarzysko w weekend' },
];

export const DATING_APPROACH_OPTIONS: ReadonlyArray<{
  id: DatingPlayerApproach;
  label: string;
}> = [
  { id: 'direct', label: 'Szczerość i bez gierek' },
  { id: 'calm', label: 'Spokojne poznawanie się' },
  { id: 'spontaneous', label: 'Spontanicznie i z humorem' },
];

export const DATING_INTEREST_OPTIONS: readonly string[] = [
  'Motoryzacja',
  'Siłownia',
  'Biznes',
  'Kawa',
  'Podróże',
  'Muzyka',
  'Kuchnia',
  'Kino',
  'Góry',
  'Technologia',
  'Książki',
  'Nocne jazdy',
];

export const DATING_CITY_QUICK_PICKS: readonly string[] = [
  'Nowe Miasto Bursztynowe',
  'Warszawa',
  'Kraków',
  'Wrocław',
  'Gdańsk',
  'Poznań',
  'Toruń',
];

export const DATING_PROMPT_QUESTIONS: readonly string[] = [
  'Idealny wieczór po pracy to…',
  'Na pierwszej kawie możemy pogadać o…',
  'Mój największy plus na co dzień to…',
  'W drugiej osobie najbardziej cenię…',
];

export const DATING_BIO_TEMPLATES: ReadonlyArray<{ label: string; text: string }> = [
  {
    label: 'Konkretny',
    text: 'Cenię szczerość, spokój i konkretne rozmowy. Lubię dobrze wykorzystany czas, kawę na mieście i wypady autem za miasto.',
  },
  {
    label: 'Aktywny',
    text: 'W ciągłym ruchu między pracą, treningiem a własnymi planami. Szukam osoby z pozytywną energią, bez zbędnych gierek.',
  },
  {
    label: 'Na luzie',
    text: 'Zawsze znajdę chwilę na dobrą muzykę, kolację i szczery śmiech. Napisz, jeśli szukasz normalnej rozmowy bez nadęcia.',
  },
];

export const DATING_PLAYER_BG_THEMES: ReadonlyArray<{
  id: string;
  label: string;
  bgFrom: string;
  bgTo: string;
}> = [
  { id: 'slate', label: 'Grafit', bgFrom: '#1e293b', bgTo: '#334155' },
  { id: 'rose', label: 'Różany', bgFrom: '#ffe4e6', bgTo: '#fecdd3' },
  { id: 'sky', label: 'Błękit', bgFrom: '#e0f2fe', bgTo: '#bae6fd' },
  { id: 'amber', label: 'Bursztyn', bgFrom: '#fef3c7', bgTo: '#fde68a' },
  { id: 'emerald', label: 'Szmaragd', bgFrom: '#d1fae5', bgTo: '#a7f3d0' },
  { id: 'indigo', label: 'Granat', bgFrom: '#e0e7ff', bgTo: '#c7d2fe' },
];

export const DATING_PLAYER_HAIR_COLORS: ReadonlyArray<{ label: string; color: string }> = [
  { label: 'Czarny', color: '#171717' },
  { label: 'Ciemny brąz', color: '#3b2416' },
  { label: 'Orzechowy', color: '#6b4226' },
  { label: 'Blond', color: '#d4a348' },
  { label: 'Rudy', color: '#9a3412' },
  { label: 'Popielaty', color: '#64748b' },
];

export const DATING_PLAYER_SKIN_TONES: ReadonlyArray<{ label: string; color: string }> = [
  { label: 'Jasna', color: '#fbe0ce' },
  { label: 'Naturalna', color: '#f4c7ab' },
  { label: 'Ciepła', color: '#e2a984' },
  { label: 'Oliwkowa', color: '#c68b67' },
];

export const DATING_PLAYER_OUTFIT_COLORS: ReadonlyArray<{
  label: string;
  outfit: string;
  accent: string;
}> = [
  { label: 'Czarny', outfit: '#0f172a', accent: '#94a3b8' },
  { label: 'Granat', outfit: '#1e3a8a', accent: '#93c5fd' },
  { label: 'Bordowy', outfit: '#881337', accent: '#fda4af' },
  { label: 'Szmaragd', outfit: '#065f46', accent: '#6ee7b7' },
  { label: 'Szary', outfit: '#475569', accent: '#cbd5e1' },
];

function computePlayerAgeYears(save?: SaveGame): number {
  if (!save?.birthDate || !save?.currentDate) return 23;
  const [by, bm, bd] = save.birthDate.split('-').map(Number);
  const [cy, cm, cd] = save.currentDate.split('-').map(Number);
  if (!by || !cy) return 23;
  let age = cy - by;
  if (cm < bm || (cm === bm && cd < bd)) age -= 1;
  return Math.max(DATING_PLAYER_MIN_AGE, Math.min(DATING_PLAYER_MAX_AGE, age));
}

export function getDefaultPlayerDatingProfile(save?: SaveGame): DatingPlayerProfile {
  const rawName = (save?.playerName ?? '').trim();
  const displayName = rawName ? rawName.split(/\s+/)[0] : 'Kuba';
  const age = computePlayerAgeYears(save);
  const appearance = save?.appearance ?? save?.startPreferences?.appearance;
  const hairStyleMap: Record<string, DatingPlayerHairStyle> = {
    short_fade: 'buzz',
    textured_crop: 'short',
    curly_top: 'wavy',
    slick_back: 'quiff',
    long_straight: 'long',
    wavy_bob: 'wavy',
    high_ponytail: 'long',
    layered_waves: 'wavy',
  };
  const hairColor = appearance?.hairHex || '#3b2416';
  const skinColor = appearance?.skinHex || '#f4c7ab';
  const hairStyle =
    (appearance?.hairStyle && hairStyleMap[appearance.hairStyle]) || 'quiff';

  return {
    displayName,
    age,
    city: 'Nowe Miasto Bursztynowe',
    headline: 'Ambitny na co dzień · własne cele',
    bio: 'Lubię konkretną rozmowę, dobrą kawę i spokojne wyjścia na miasto. Cenię szczerość oraz brak zbędnych gierek.',
    lookingFor: 'coffee',
    smokingHabit: 'zero',
    drinkingHabit: 'occasional',
    honestyApproach: 'direct',
    interests: ['Motoryzacja', 'Kawa', 'Muzyka'],
    promptQuestion: DATING_PROMPT_QUESTIONS[0],
    promptAnswer: 'Dobra kawa albo krótka przejażdżka autem poza miasto.',
    showCity: true,
    showHeadline: true,
    avatar: {
      bgFrom: '#e0f2fe',
      bgTo: '#bae6fd',
      hair: hairColor,
      skin: skinColor,
      outfit: '#0f172a',
      accent: '#94a3b8',
      hairStyle,
      outfitStyle: 'jacket',
      glasses: 'none',
      beard: 'stubble',
    },
  };
}

function normalizePlayerDatingProfile(
  raw: Partial<DatingPlayerProfile> | undefined,
  save?: SaveGame
): DatingPlayerProfile {
  const fallback = getDefaultPlayerDatingProfile(save);
  if (!raw) return fallback;
  const rawAge = typeof raw.age === 'number' && Number.isFinite(raw.age) ? raw.age : fallback.age;
  return {
    displayName: typeof raw.displayName === 'string' ? raw.displayName : fallback.displayName,
    age: Math.max(DATING_PLAYER_MIN_AGE, Math.min(DATING_PLAYER_MAX_AGE, Math.round(rawAge))),
    city: typeof raw.city === 'string' ? raw.city : fallback.city,
    headline: typeof raw.headline === 'string' ? raw.headline : fallback.headline,
    bio: typeof raw.bio === 'string' ? raw.bio : fallback.bio,
    lookingFor: raw.lookingFor ?? fallback.lookingFor,
    smokingHabit: raw.smokingHabit ?? fallback.smokingHabit,
    drinkingHabit: raw.drinkingHabit ?? fallback.drinkingHabit,
    honestyApproach: raw.honestyApproach ?? fallback.honestyApproach,
    interests: Array.isArray(raw.interests) ? raw.interests.slice(0, 5) : fallback.interests,
    promptQuestion:
      typeof raw.promptQuestion === 'string' ? raw.promptQuestion : fallback.promptQuestion,
    promptAnswer: typeof raw.promptAnswer === 'string' ? raw.promptAnswer : fallback.promptAnswer,
    showCity: typeof raw.showCity === 'boolean' ? raw.showCity : fallback.showCity,
    showHeadline: typeof raw.showHeadline === 'boolean' ? raw.showHeadline : fallback.showHeadline,
    avatar: {
      ...fallback.avatar,
      ...(raw.avatar ?? {}),
    },
  };
}

export function getDefaultDatingPortalState(save?: SaveGame): DatingPortalState {
  return {
    filters: {
      minAge: 18,
      maxAge: 35,
      requiredTraits: [],
      cityQuery: '',
    },
    extraSeed: 0,
    likedIds: [],
    passedIds: [],
    matches: [],
    lastMatchBannerProfileId: null,
    playerProfile: getDefaultPlayerDatingProfile(save),
  };
}

export function ensureDatingPortalState(
  save: SaveGame
): DatingPortalState & { playerProfile: DatingPlayerProfile } {
  const existing = save.datingPortal;
  if (!existing) {
    const def = getDefaultDatingPortalState(save);
    return {
      ...def,
      playerProfile: def.playerProfile!,
    };
  }
  const minAge = Math.max(DATING_MIN_AGE, Math.min(DATING_MAX_AGE, existing.filters?.minAge ?? 18));
  const maxAge = Math.max(minAge, Math.min(DATING_MAX_AGE, existing.filters?.maxAge ?? 35));
  return {
    filters: {
      minAge,
      maxAge,
      requiredTraits: Array.isArray(existing.filters?.requiredTraits)
        ? existing.filters.requiredTraits
        : [],
      cityQuery: existing.filters?.cityQuery ?? '',
    },
    extraSeed: Math.max(0, existing.extraSeed ?? 0),
    likedIds: Array.isArray(existing.likedIds) ? existing.likedIds : [],
    passedIds: Array.isArray(existing.passedIds) ? existing.passedIds : [],
    matches: Array.isArray(existing.matches) ? existing.matches : [],
    lastMatchBannerProfileId: existing.lastMatchBannerProfileId ?? null,
    playerProfile: normalizePlayerDatingProfile(existing.playerProfile, save),
  };
}

export function filterDatingProfiles(
  profiles: DatingProfile[],
  filters: DatingPortalFilters,
  options?: { excludeIds?: Set<string> }
): DatingProfile[] {
  const q = filters.cityQuery.trim().toLowerCase();
  return profiles.filter((p) => {
    if (options?.excludeIds?.has(p.id)) return false;
    if (p.age < filters.minAge || p.age > filters.maxAge) return false;
    for (const trait of filters.requiredTraits) {
      if (!p.traits.includes(trait)) return false;
    }
    if (q) {
      const hay = `${p.name} ${p.city} ${p.job} ${p.bio}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function getUnreadDatingMatchesCount(save: SaveGame): number {
  const dp = save.datingPortal;
  if (!dp || !Array.isArray(dp.matches)) return 0;
  return dp.matches.filter((m) => m.unread).length;
}

export function updateDatingFilters(
  save: SaveGame,
  patch: Partial<DatingPortalFilters>
): SaveGame {
  const dp = ensureDatingPortalState(save);
  let nextMin = patch.minAge ?? dp.filters.minAge;
  let nextMax = patch.maxAge ?? dp.filters.maxAge;
  nextMin = Math.max(DATING_MIN_AGE, Math.min(DATING_MAX_AGE, Math.round(nextMin)));
  nextMax = Math.max(DATING_MIN_AGE, Math.min(DATING_MAX_AGE, Math.round(nextMax)));
  if (nextMin > nextMax) {
    if (patch.minAge !== undefined) nextMax = nextMin;
    else nextMin = nextMax;
  }
  return {
    ...save,
    datingPortal: {
      ...dp,
      filters: {
        minAge: nextMin,
        maxAge: nextMax,
        requiredTraits: patch.requiredTraits ?? dp.filters.requiredTraits,
        cityQuery: patch.cityQuery ?? dp.filters.cityQuery,
      },
    },
  };
}

export function toggleDatingTraitFilter(save: SaveGame, trait: DatingTraitId): SaveGame {
  const dp = ensureDatingPortalState(save);
  const exists = dp.filters.requiredTraits.includes(trait);
  const nextTraits = exists
    ? dp.filters.requiredTraits.filter((t) => t !== trait)
    : [...dp.filters.requiredTraits, trait];
  return updateDatingFilters(save, { requiredTraits: nextTraits });
}

export function resetDatingFilters(save: SaveGame): SaveGame {
  return updateDatingFilters(save, {
    minAge: DATING_MIN_AGE,
    maxAge: DATING_MAX_AGE,
    requiredTraits: [],
    cityQuery: '',
  });
}

export function likeDatingProfile(
  save: SaveGame,
  profileId: string
): { nextState: SaveGame; matched: boolean; profileName: string } {
  const dp = ensureDatingPortalState(save);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  if (!profile) {
    return { nextState: save, matched: false, profileName: '' };
  }

  const likedIds = dp.likedIds.includes(profileId) ? dp.likedIds : [...dp.likedIds, profileId];
  const passedIds = dp.passedIds.filter((id) => id !== profileId);
  const alreadyMatched = dp.matches.some((m) => m.profileId === profileId);

  if (alreadyMatched) {
    return { nextState: save, matched: true, profileName: profile.name };
  }

  if (!profile.likesPlayerBack) {
    return {
      nextState: {
        ...save,
        datingPortal: {
          ...dp,
          likedIds,
          passedIds,
          lastMatchBannerProfileId: null,
        },
      },
      matched: false,
      profileName: profile.name,
    };
  }

  const timeLabel = formatGameTime(save.currentTimeMinutes);
  const newMatch: DatingMatchRecord = {
    profileId: profile.id,
    matchedDate: save.currentDate,
    unread: true,
    chatStep: 0,
    positiveScore: 0,
    messages: [
      {
        id: `dmsg_${profile.id}_0`,
        sender: 'girl',
        text: profile.openerMessage,
        timeLabel,
      },
    ],
  };

  return {
    nextState: {
      ...save,
      datingPortal: {
        ...dp,
        likedIds,
        passedIds,
        matches: [newMatch, ...dp.matches],
        lastMatchBannerProfileId: profile.id,
      },
    },
    matched: true,
    profileName: profile.name,
  };
}

export function passDatingProfile(save: SaveGame, profileId: string): SaveGame {
  const dp = ensureDatingPortalState(save);
  if (dp.passedIds.includes(profileId)) return save;
  return {
    ...save,
    datingPortal: {
      ...dp,
      passedIds: [...dp.passedIds, profileId],
      lastMatchBannerProfileId: null,
    },
  };
}

export function dismissDatingMatchBanner(save: SaveGame): SaveGame {
  const dp = ensureDatingPortalState(save);
  if (!dp.lastMatchBannerProfileId) return save;
  return {
    ...save,
    datingPortal: {
      ...dp,
      lastMatchBannerProfileId: null,
    },
  };
}

export function resetPassedAndRefreshProfiles(save: SaveGame): SaveGame {
  const dp = ensureDatingPortalState(save);
  return {
    ...save,
    datingPortal: {
      ...dp,
      extraSeed: Math.min(6, dp.extraSeed + 1),
      passedIds: [],
    },
  };
}

export function markDatingMatchRead(save: SaveGame, profileId: string): SaveGame {
  const dp = ensureDatingPortalState(save);
  const target = dp.matches.find((m) => m.profileId === profileId);
  if (!target || !target.unread) return save;
  return {
    ...save,
    datingPortal: {
      ...dp,
      matches: dp.matches.map((m) =>
        m.profileId === profileId ? { ...m, unread: false } : m
      ),
    },
  };
}

export function sendDatingChatChoice(
  save: SaveGame,
  profileId: string,
  optionId: string
): SaveGame {
  const dp = ensureDatingPortalState(save);
  const match = dp.matches.find((m) => m.profileId === profileId);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  if (!match || !profile) return save;
  const stepOptions = profile.chatSteps[match.chatStep];
  if (!stepOptions) return save;
  const chosen = stepOptions.find((o) => o.id === optionId);
  if (!chosen) return save;

  const timeLabel = formatGameTime(save.currentTimeMinutes);
  const nextStep = match.chatStep + 1;
  const nextScore = match.positiveScore + (chosen.positive ? 1 : 0);
  const isFinished = nextStep >= profile.chatSteps.length;
  const outcomeLabel = isFinished
    ? nextScore >= 2
      ? 'Świetny kontakt · Umówieni na luźną kawę'
      : 'Miła rozmowa · Zostało na znajomości'
    : undefined;

  const updatedMatch: DatingMatchRecord = {
    ...match,
    unread: false,
    chatStep: nextStep,
    positiveScore: nextScore,
    outcomeLabel,
    messages: [
      ...match.messages,
      {
        id: `dmsg_${profileId}_p_${nextStep}`,
        sender: 'player',
        text: chosen.playerText,
        timeLabel,
      },
      {
        id: `dmsg_${profileId}_g_${nextStep}`,
        sender: 'girl',
        text: chosen.girlReply,
        timeLabel,
      },
    ],
  };

  return {
    ...save,
    datingPortal: {
      ...dp,
      matches: dp.matches.map((m) => (m.profileId === profileId ? updatedMatch : m)),
    },
  };
}

export function getTraitLabel(traitId: DatingTraitId): string {
  return DATING_TRAIT_SPECS.find((t) => t.id === traitId)?.label ?? traitId;
}

export function updatePlayerDatingProfile(
  save: SaveGame,
  patch: Partial<DatingPlayerProfile>
): SaveGame {
  const dp = ensureDatingPortalState(save);
  const nextProfile = normalizePlayerDatingProfile(
    {
      ...dp.playerProfile,
      ...patch,
    },
    save
  );
  return {
    ...save,
    datingPortal: {
      ...dp,
      playerProfile: nextProfile,
    },
  };
}

export function updatePlayerDatingAvatar(
  save: SaveGame,
  patch: Partial<DatingPlayerAvatarStyle>
): SaveGame {
  const dp = ensureDatingPortalState(save);
  return updatePlayerDatingProfile(save, {
    avatar: {
      ...dp.playerProfile.avatar,
      ...patch,
    },
  });
}

export function togglePlayerDatingInterest(save: SaveGame, interest: string): SaveGame {
  const dp = ensureDatingPortalState(save);
  const current = dp.playerProfile.interests;
  const exists = current.includes(interest);
  if (exists) {
    return updatePlayerDatingProfile(save, {
      interests: current.filter((item) => item !== interest),
    });
  }
  if (current.length >= 5) return save;
  return updatePlayerDatingProfile(save, {
    interests: [...current, interest],
  });
}

export function resetPlayerDatingProfile(save: SaveGame): SaveGame {
  const dp = ensureDatingPortalState(save);
  return {
    ...save,
    datingPortal: {
      ...dp,
      playerProfile: getDefaultPlayerDatingProfile(save),
    },
  };
}

export function getLookingForLabel(lookingFor: DatingLookingFor): string {
  return DATING_LOOKING_FOR_OPTIONS.find((o) => o.id === lookingFor)?.label ?? 'Kawa i rozmowy';
}

export function getSmokingLabel(habit: DatingPlayerSmokingHabit): string {
  return DATING_SMOKING_OPTIONS.find((o) => o.id === habit)?.label ?? 'Okazjonalnie';
}

export function getDrinkingLabel(habit: DatingPlayerDrinkingHabit): string {
  return DATING_DRINKING_OPTIONS.find((o) => o.id === habit)?.label ?? 'Okazjonalnie';
}

export function getApproachLabel(approach: DatingPlayerApproach): string {
  return DATING_APPROACH_OPTIONS.find((o) => o.id === approach)?.label ?? 'Szczerość i bez gierek';
}

export function getDatingProfileCompleteness(profile: DatingPlayerProfile): {
  percent: number;
  filledFields: number;
  totalFields: number;
  missingHints: string[];
} {
  const checks: Array<{ ok: boolean; label: string }> = [
    { ok: profile.displayName.trim().length >= 2, label: 'Imię lub nick' },
    { ok: profile.city.trim().length >= 2, label: 'Miasto' },
    { ok: profile.headline.trim().length >= 4, label: 'Nagłówek / zajęcie' },
    { ok: profile.bio.trim().length >= 20, label: 'Opis o sobie (min. 20 znaków)' },
    { ok: profile.interests.length >= 2, label: 'Min. 2 zainteresowania' },
    { ok: profile.promptAnswer.trim().length >= 8, label: 'Odpowiedź na pytanie zaczepne' },
  ];
  const filledFields = checks.filter((c) => c.ok).length;
  const totalFields = checks.length;
  return {
    percent: Math.round((filledFields / totalFields) * 100),
    filledFields,
    totalFields,
    missingHints: checks.filter((c) => !c.ok).map((c) => c.label),
  };
}

export function getSharedGirlProfileHints(
  playerProfile: DatingPlayerProfile,
  girl: DatingProfile
): string[] {
  const hints: string[] = [];
  if (
    playerProfile.showCity &&
    playerProfile.city.trim() &&
    girl.city.toLowerCase() === playerProfile.city.trim().toLowerCase()
  ) {
    hints.push(`To samo miasto (${girl.city})`);
  }
  if (
    playerProfile.smokingHabit === 'zero' &&
    playerProfile.drinkingHabit === 'zero' &&
    girl.traits.includes('bez_nalogow')
  ) {
    hints.push('Wspólny styl bez używek');
  }
  if (playerProfile.honestyApproach === 'direct' && girl.traits.includes('uczciwa')) {
    hints.push('Wspólne podejście: szczerość');
  }
  if (
    (playerProfile.interests.includes('Siłownia') || playerProfile.interests.includes('Góry')) &&
    girl.traits.includes('aktywna')
  ) {
    hints.push('Podobna aktywność');
  }
  return hints.slice(0, 2);
}
