import { FriendsRelationId, SaveGame, SchoolDailyScheduleState } from './types';

export const MAX_DAILY_LESSONS = 5;
export const MAX_DAILY_SKIPPED_LESSONS = 1;
export const LESSON_DURATION_MINUTES = 45;

export type SchoolRoomId =
  | 'hallway'
  | 'room_101'
  | 'room_102'
  | 'room_103'
  | 'room_104'
  | 'room_105'
  | 'secretariat';

export interface SchoolRoomInfo {
  id: SchoolRoomId;
  code: string;
  name: string;
  subject: string;
  teacherName: string;
  floorLabel: string;
  accentHex: string;
  boardTitle: string;
  description: string;
}

export interface SchoolLessonSlot {
  id: string;
  periodNumber: number; // 1..5
  startTimeLabel: string;
  endTimeLabel: string;
  durationMinutes: number; // 45
  roomId: Exclude<SchoolRoomId, 'hallway' | 'secretariat'>;
  roomLabel: string;
  subject: string;
  teacherName: string;
  topic: string;
  boardLines: string[];
  difficulty: 'podstawowy' | 'rozszerzony';
}

export interface SchoolClassmate {
  id: 'kuba' | 'zuzia' | 'mikolaj' | 'karolina';
  name: string;
  nickname: string;
  role: string;
  roomId: SchoolRoomId;
  shirtHex: string;
  hairHex: string;
  skinHex: string;
  bio: string;
}

export const SCHOOL_ROOMS: SchoolRoomInfo[] = [
  {
    id: 'hallway',
    code: 'HOL',
    name: 'Korytarz Główny i Szafki',
    subject: 'Przerwa między lekcjami',
    teacherName: 'Dyżur nauczycielski',
    floorLabel: 'Parter · Centrum',
    accentHex: '#0284c7',
    boardTitle: 'OGŁOSZENIA SZKOLNE',
    description: 'Szeroki korytarz z rzędem niebieskich szafek, ławkami na przerwy i tablicą planu zajęć.',
  },
  {
    id: 'room_101',
    code: '101',
    name: 'Sala 101 · Matematyka',
    subject: 'Matematyka',
    teacherName: 'mgr Marek Kowalczyk',
    floorLabel: 'Parter · Skrzydło Zachodnie',
    accentHex: '#2563eb',
    boardTitle: 'MATEMATYKA · FUNKCJE I PROCENT SKŁADANY',
    description: 'Klasyczna pracownia matematyczna z wielką zieloną tablicą i rzędami podwójnych ławek.',
  },
  {
    id: 'room_102',
    code: '102',
    name: 'Sala 102 · Język Polski',
    subject: 'Język Polski',
    teacherName: 'mgr Anna Zielińska',
    floorLabel: 'Parter · Skrzydło Zachodnie',
    accentHex: '#dc2626',
    boardTitle: 'JĘZYK POLSKI · ARGUMENTACJA I LITERATURA',
    description: 'Jasna sala humanistyczna z portretami pisarzy, regałem lektur i katedrą wykładową.',
  },
  {
    id: 'room_103',
    code: '103',
    name: 'Sala 103 · Informatyka & Finanse',
    subject: 'Informatyka i Finanse',
    teacherName: 'inż. Piotr Nowakowski',
    floorLabel: 'Piętro I · Skrzydło Centralne',
    accentHex: '#059669',
    boardTitle: 'INFORMATYKA · ALGORYTMY I ARKUSZE FINANSOWE',
    description: 'Nowoczesna pracownia komputerowa z ekranem projekcyjnym i stanowiskami dual-monitor.',
  },
  {
    id: 'room_104',
    code: '104',
    name: 'Sala 104 · Język Angielski',
    subject: 'Język Angielski',
    teacherName: 'mgr Karolina Adamska',
    floorLabel: 'Piętro I · Skrzydło Wschodnie',
    accentHex: '#7c3aed',
    boardTitle: 'ENGLISH · BUSINESS CONVERSATION B2/C1',
    description: 'Pracownia językowa ze słuchawkami audio, mapą świata i tablicą słówek biznesowych.',
  },
  {
    id: 'room_105',
    code: '105',
    name: 'Sala 105 · Przedsiębiorczość',
    subject: 'Podstawy Przedsiębiorczości',
    teacherName: 'dr Tomasz Wójcik',
    floorLabel: 'Piętro I · Skrzydło Wschodnie',
    accentHex: '#d97706',
    boardTitle: 'BIZNES · PODATKI, BIK I ZARZĄDZANIE KAPITAŁEM',
    description: 'Sala wykładowa z wykresami giełdowymi i symulacjami budżetu osobistego oraz spółek.',
  },
  {
    id: 'secretariat',
    code: 'SEK',
    name: 'Sekretariat Szkoły (18+)',
    subject: 'Sprawy uczniowskie i zapisy',
    teacherName: 'Pani Barbara (Sekretariat)',
    floorLabel: 'Parter · Przy wejściu głównym',
    accentHex: '#475569',
    boardTitle: 'SEKRETARIAT · KONTYNUACJA NAUKI PO 18-TCE',
    description: 'Zapisy na kontynuację szkoły dla pełnoletnich (18+), legitymacje uczniowskie i zaświadczenia.',
  },
];

export const SCHOOL_CLASSMATES: SchoolClassmate[] = [
  {
    id: 'kuba',
    name: 'Kuba Wiśniewski',
    nickname: 'Bystry',
    role: 'Kolega z ławki · Informatyka',
    roomId: 'hallway',
    shirtHex: '#2563eb',
    hairHex: '#292524',
    skinHex: '#f1c27d',
    bio: 'Zawsze ma gotowe notatki z matematyki i informatyki, uwielbia pogadać na przerwie przy szafkach.',
  },
  {
    id: 'zuzia',
    name: 'Zuzia Mazur',
    nickname: 'Przewodnicząca',
    role: 'Przewodnicząca klasy · Języki',
    roomId: 'room_102',
    shirtHex: '#db2777',
    hairHex: '#713f12',
    skinHex: '#fde0c2',
    bio: 'Ogarnia wszystkie terminy sprawdzianów, zna nauczycieli i chętnie podpowie przed odpowiedzią ustną.',
  },
  {
    id: 'mikolaj',
    name: 'Mikołaj Dąbrowski',
    nickname: 'Miki',
    role: 'Pasjonat motoryzacji · Parking',
    roomId: 'room_103',
    shirtHex: '#16a34a',
    hairHex: '#1e293b',
    skinHex: '#e8be94',
    bio: 'Na każdej przerwie wygląda przez okno na szkolny parking i zna moc każdego auta w mieście.',
  },
  {
    id: 'karolina',
    name: 'Karolina Sikora',
    nickname: 'Karo',
    role: 'Koło Ekonomiczne · Biznes',
    roomId: 'room_105',
    shirtHex: '#9333ea',
    hairHex: '#451a03',
    skinHex: '#f5cfa0',
    bio: 'Śledzi giełdę i biznes, szanuje każdego kto ogarnia finanse i nadal rozwija się w szkole po 18-tce.',
  },
];

const LESSON_TIME_SLOTS: Array<{ start: string; end: string }> = [
  { start: '08:00', end: '08:45' },
  { start: '08:55', end: '09:40' },
  { start: '09:50', end: '10:35' },
  { start: '10:50', end: '11:35' },
  { start: '11:45', end: '12:30' },
];

interface SubjectTemplate {
  roomId: Exclude<SchoolRoomId, 'hallway' | 'secretariat'>;
  roomLabel: string;
  subject: string;
  teacherName: string;
  difficulty: 'podstawowy' | 'rozszerzony';
  topics: Array<{ topic: string; boardLines: string[] }>;
}

const SUBJECT_POOL: SubjectTemplate[] = [
  {
    roomId: 'room_101',
    roomLabel: 'Sala 101',
    subject: 'Matematyka',
    teacherName: 'mgr Marek Kowalczyk',
    difficulty: 'rozszerzony',
    topics: [
      {
        topic: 'Procent składany i kapitalizacja odsetek',
        boardLines: ['K_n = K_0 · (1 + r / m)^(m · n)', 'Zad. 1: Oblicz zysk po 5 latach przy 6% r/r', 'Uwaga: inflacja zmniejsza realną stopę zwrotu'],
      },
      {
        topic: 'Funkcja kwadratowa i optymalizacja zysku',
        boardLines: ['f(x) = ax² + bx + c,  p = -b / (2a)', 'Punkt maksimum marży dla ceny jednostkowej x', 'Δ = b² - 4ac → miejsca zerowe (próg rentowności)'],
      },
      {
        topic: 'Rachunek prawdopodobieństwa i ryzyko',
        boardLines: ['P(A) = |A| / |Ω|,  E(X) = Σ x_i · p_i', 'Wartość oczekiwana inwestycji vs. zmienność', 'Prawo wielkich liczb w analizie rynków'],
      },
    ],
  },
  {
    roomId: 'room_102',
    roomLabel: 'Sala 102',
    subject: 'Język Polski',
    teacherName: 'mgr Anna Zielińska',
    difficulty: 'podstawowy',
    topics: [
      {
        topic: 'Sztuka retoryki, negocjacji i argumentacji',
        boardLines: ['Teza → Argument merytoryczny → Przykład → Wniosek', 'Jak unikać manipulacji językowych w umowach', 'Ćwiczenie: krótkie wystąpienie przed klasą'],
      },
      {
        topic: 'Motyw ambicji i awansu społecznego w literaturze',
        boardLines: ['„Lalka” B. Prusa — Wokulski między biznesem a ideałem', 'Praca u podstaw i przedsiębiorczość XIX wieku', 'Analiza fragmentu i dyskusja grupowa'],
      },
      {
        topic: 'Pisma oficjalne, umowy i korespondencja',
        boardLines: ['Struktura oficjalnego wniosku i odwołania', 'Jasny styl formalny bez błędów rzeczowych', 'Redagowanie pisma urzędowego krok po kroku'],
      },
    ],
  },
  {
    roomId: 'room_103',
    roomLabel: 'Sala 103',
    subject: 'Informatyka i Finanse',
    teacherName: 'inż. Piotr Nowakowski',
    difficulty: 'rozszerzony',
    topics: [
      {
        topic: 'Analiza danych w arkuszu i automatyzacja budżetu',
        boardLines: ['=SUMA.JEŻELI(), =WYSZUKAJ.PIONOWO(), tabele przestawne', 'Modelowanie przepływów pieniężnych (Cashflow)', 'Bezpieczeństwo haseł, 2FA i ochrona danych'],
      },
      {
        topic: 'Podstawy programowania i algorytmów decyzyjnych',
        boardLines: ['Złożoność O(n log n) — sortowanie i filtrowanie ofert', 'Struktury danych: listy, słowniki, kolejki zdarzeń', 'Ćwiczenie praktyczne przy stanowiskach PC'],
      },
      {
        topic: 'Cyberbezpieczeństwo i ochrona prywatności w sieci',
        boardLines: ['Phishing, OSINT i cyfrowy ślad w mediach', 'Szyfrowanie HTTPS / TLS i weryfikacja certyfikatów', 'Bezpieczne korzystanie z bankowości elektronicznej'],
      },
    ],
  },
  {
    roomId: 'room_104',
    roomLabel: 'Sala 104',
    subject: 'Język Angielski',
    teacherName: 'mgr Karolina Adamska',
    difficulty: 'podstawowy',
    topics: [
      {
        topic: 'Business English — rozmowa kwalifikacyjna i negocjacje',
        boardLines: ['Key phrases: salary expectations, career growth', 'Roleplay: interview with an international manager', 'Conditionals II & III in business scenarios'],
      },
      {
        topic: 'Automotive & Tech Vocabulary in Practice',
        boardLines: ['Powertrain, torque, depreciation, full service history', 'Listening comprehension: European car market', 'Speaking pair work: comparing specs & value'],
      },
      {
        topic: 'Travel, Real Estate & Everyday Fluency (B2)',
        boardLines: ['Lease agreement, deposit, utilities, neighborhood', 'Idioms: break the bank, play it safe, worth every penny', 'Short dialogue practice with a partner'],
      },
    ],
  },
  {
    roomId: 'room_105',
    roomLabel: 'Sala 105',
    subject: 'Podstawy Przedsiębiorczości',
    teacherName: 'dr Tomasz Wójcik',
    difficulty: 'rozszerzony',
    topics: [
      {
        topic: 'Zdolność kredytowa, RRSO i scoring BIK',
        boardLines: ['RRSO uwzględnia oprocentowanie + prowizje + ubezpieczenie', 'Terminowa spłata rat buduje historię w BIK (do 850 pkt)', 'Pułapka chwilówek i spirala zadłużenia'],
      },
      {
        topic: 'Rynek kapitałowy, ETF-y i dywersyfikacja portfela',
        boardLines: ['Akcje vs. Obligacje vs. Fundusze indeksowe ETF', 'Zasada poduszki finansowej (3–6 miesięcy kosztów życia)', 'Psychologia inwestora: FOMO i paniczna sprzedaż'],
      },
      {
        topic: 'Zakładanie działalności gospodarczej i podatki',
        boardLines: ['JDG vs. Sp. z o.o. — skala podatkowa, liniowy, ryczałt', 'Przychód - Koszty uzyskania = Dochód do opodatkowania', 'Faktura VAT, ZUS i legalne źródła majątku'],
      },
    ],
  },
];

function hashDateString(dateIso: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateIso.length; i += 1) {
    h ^= dateIso.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Generates up to 5 daily 45-minute lessons deterministically for the given date.
 */
export function getDailySchoolSchedule(dateIso: string): SchoolLessonSlot[] {
  const seed = hashDateString(dateIso || '2026-09-01');
  const orderIndices = [0, 1, 2, 3, 4];
  // Deterministic rotation so lesson order shifts across school days
  const shift = seed % orderIndices.length;
  const rotated = [...orderIndices.slice(shift), ...orderIndices.slice(0, shift)];

  return rotated.slice(0, MAX_DAILY_LESSONS).map((subjIdx, idx) => {
    const subj = SUBJECT_POOL[subjIdx];
    const topicIdx = (seed + idx * 7) % subj.topics.length;
    const topicEntry = subj.topics[topicIdx];
    const timeSlot = LESSON_TIME_SLOTS[idx];
    return {
      id: `lesson_${idx + 1}_${subj.roomId}`,
      periodNumber: idx + 1,
      startTimeLabel: timeSlot.start,
      endTimeLabel: timeSlot.end,
      durationMinutes: LESSON_DURATION_MINUTES,
      roomId: subj.roomId,
      roomLabel: subj.roomLabel,
      subject: subj.subject,
      teacherName: subj.teacherName,
      topic: topicEntry.topic,
      boardLines: topicEntry.boardLines,
      difficulty: subj.difficulty,
    };
  });
}

export function getNormalizedSchoolSchedule(state: SaveGame): SchoolDailyScheduleState {
  const cur = state.schoolSchedule;
  const today = state.currentDate || '2026-09-01';
  const totalCompleted =
    typeof cur?.totalLessonsCompleted === 'number' && Number.isFinite(cur.totalLessonsCompleted)
      ? Math.max(0, Math.floor(cur.totalLessonsCompleted))
      : 0;
  const continuingAfter18 = Boolean(cur?.continuingAfter18);

  if (!cur || cur.date !== today) {
    return {
      date: today,
      completedLessonIds: [],
      skippedLessonIds: [],
      friendTalkedIds: [],
      borrowedNotesBonus: false,
      totalLessonsCompleted: totalCompleted,
      continuingAfter18,
    };
  }

  return {
    date: today,
    completedLessonIds: Array.isArray(cur.completedLessonIds)
      ? Array.from(new Set(cur.completedLessonIds.filter((id): id is string => typeof id === 'string'))).slice(0, MAX_DAILY_LESSONS)
      : [],
    skippedLessonIds: Array.isArray(cur.skippedLessonIds)
      ? Array.from(new Set(cur.skippedLessonIds.filter((id): id is string => typeof id === 'string'))).slice(0, MAX_DAILY_SKIPPED_LESSONS)
      : [],
    friendTalkedIds: Array.isArray(cur.friendTalkedIds)
      ? Array.from(new Set(cur.friendTalkedIds.filter((id): id is string => typeof id === 'string')))
      : [],
    borrowedNotesBonus: Boolean(cur.borrowedNotesBonus),
    totalLessonsCompleted: totalCompleted,
    continuingAfter18,
  };
}

export function getClassmateDialogue(
  mate: SchoolClassmate,
  friendsRelation: FriendsRelationId | undefined,
  action: 'greeting' | 'chat' | 'notes' | 'car_flex',
  topCarLabel?: string | null,
  topCarHp?: number
): string {
  const rel = friendsRelation || 'wspierajacy';
  if (action === 'notes') {
    if (rel === 'brak') {
      return `${mate.name.split(' ')[0]} podaje Ci kserówkę z lekkim dystansem: „Masz, tylko oddaj po lekcji. Powinno pomóc przy odpowiedzi.”`;
    }
    if (rel === 'zazdrosni') {
      return `${mate.name.split(' ')[0]} rzuca z przekąsem: „O proszę, sam geniusz potrzebuje notatek? Bierz, ale nie mów, że nie pomagam.”`;
    }
    if (rel === 'pelni_podziwu') {
      return `${mate.name.split(' ')[0]} uśmiecha się szeroko: „Jasne, bierz mój cały zeszyt! Z Twoim ogarnięciem zgarniesz dzisiaj piątkę z plusem.”`;
    }
    return `${mate.name.split(' ')[0]} podaje Ci schludne notatki: „Proszę, tu masz najważniejsze wzory i punkty — na najbliższej lekcji na pewno się przydadzą!”`;
  }

  if (action === 'car_flex') {
    if (!topCarLabel) {
      return `${mate.name.split(' ')[0]} zerka przez okno na parking: „Jak kupisz własną furę i podjedziesz pod szkołę, od razu robimy rundę po Alei Parkowej!”`;
    }
    const isFast = (topCarHp || 0) >= 280;
    if (rel === 'zazdrosni') {
      return isFast
        ? `${mate.name.split(' ')[0]} krzywi się patrząc na ${topCarLabel}: „Fajne auto, choć pewnie na kredyt albo od rodziców… no dobra, brzmi nieźle.”`
        : `${mate.name.split(' ')[0]} wzrusza ramionami: „Widziałem Twoje ${topCarLabel} na parkingu. Zwykła fura, bez przesady.”`;
    }
    if (rel === 'pelni_podziwu') {
      return isFast
        ? `${mate.name.split(' ')[0]} aż gwiżdże z zachwytu: „Stary, pół szkoły robiło zdjęcia Twojemu ${topCarLabel} na parkingu! Szacun totalny!”`
        : `${mate.name.split(' ')[0]} klepie Cię po ramieniu: „Super fura! ${topCarLabel} świetnie się prezentuje na szkolnym parkingu!”`;
    }
    if (rel === 'brak') {
      return `${mate.name.split(' ')[0]} rzuca okiem na parking: „To Twoje ${topCarLabel}? Całkiem zadbane auto.”`;
    }
    return isFast
      ? `${mate.name.split(' ')[0]} uśmiecha się: „Twoje ${topCarLabel} robi robotę na szkolnym parkingu — po lekcjach musimy obejrzeć je z bliska!”`
      : `${mate.name.split(' ')[0]} kiwa głową z uznaniem: „Widziałem Twoje ${topCarLabel} pod szkołą, fajnie mieć własny transport na zajęcia!”`;
  }

  if (action === 'chat') {
    if (rel === 'zazdrosni') {
      return `${mate.name.split(' ')[0]} mierzy Cię wzrokiem: „Widzę, że znowu błyszczysz. Ciekawe, jak pójdzie Ci na kolejnej 45-minutowej lekcji.”`;
    }
    if (rel === 'pelni_podziwu') {
      return `${mate.name.split(' ')[0]} słucha z podziwem: „Serio, imponuje mi, jak ogarniasz i naukę, i własne sprawy na mieście. Trzymaj tak dalej!”`;
    }
    if (rel === 'brak') {
      return `${mate.name.split(' ')[0]} wymienia z Tobą parę uprzejmych zdań o planie lekcji. „Dobrze mieć chwilę spokoju przed dzwonkiem.”`;
    }
    return `${mate.name.split(' ')[0]} śmieje się na przerwie: „Dobrze, że wpadłeś na zajęcia! Dziś jest 5 lekcji, jak chcesz jedną możesz odpuścić, ale resztę ogarniemy razem.”`;
  }

  // greeting
  if (rel === 'zazdrosni') {
    return `„O, w końcu przyszedłeś. Zobaczymy czy na lekcji też jesteś taki cwany.”`;
  }
  if (rel === 'pelni_podziwu') {
    return `„Siemano! Dobrze Cię widzieć w szkole — cała klasa pytała kiedy wpadniesz!”`;
  }
  if (rel === 'brak') {
    return `„Cześć. Zaraz dzwonek na kolejną lekcję.”`;
  }
  return `„Hej! Jak tam dzisiaj? Wpadaj na przerwę pogadać albo pożycz notatki przed lekcją.”`;
}
