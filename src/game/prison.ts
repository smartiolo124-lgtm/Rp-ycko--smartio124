import { PrisonBehaviorId, PrisonInmateId, PrisonState } from './types';

export type PrisonCellNumber = 1 | 2 | 3 | 4;

export interface PrisonBehaviorSpec {
  id: PrisonBehaviorId;
  emoji: string;
  label: string;
  subtitle: string;
  styleDesc: string;
  effectDesc: string;
  accentHex: string;
}

export const PRISON_BEHAVIORS: PrisonBehaviorSpec[] = [
  {
    id: 'normal',
    emoji: '😐',
    label: 'Normalny',
    subtitle: 'Neutralny',
    styleDesc: 'Trzymasz się na uboczu, nie szukasz zaczepki ani przesadnej przyjaźni.',
    effectDesc:
      'Spokojne odbywanie kary, minimalne ryzyko bójek i kar od strażników, umiarkowane tempo budowania relacji.',
    accentHex: '#94a3b8',
  },
  {
    id: 'friendly',
    emoji: '😊',
    label: 'Miły',
    subtitle: 'Przyjazny',
    styleDesc: 'Otwarty, pomocny i rozmowny wobec innych osadzonych.',
    effectDesc:
      'Znacznie szybciej zyskujesz zaufanie wycofanych współwięźniów i łatwiej wymieniasz przysługi, lecz agresorzy mogą wykorzystać słabszą kondycję.',
    accentHex: '#34d399',
  },
  {
    id: 'serious',
    emoji: '🗿',
    label: 'Poważny',
    subtitle: 'Opanowany',
    styleDesc: 'Małomówny, twardy i pewny siebie — zero słabości, pełen szacunek.',
    effectDesc:
      'Budujesz respekt u recydywistów i weteranów celi, odstraszasz zaczepki i nie prowokujesz strażników.',
    accentHex: '#38bdf8',
  },
  {
    id: 'angry',
    emoji: '😠',
    label: 'Wkurzony',
    subtitle: 'Agresywny',
    styleDesc: 'Napięty, wybuchowy i gotowy do konfrontacji za każdą krzywą uwagę.',
    effectDesc:
      'Zastraszasz słabszych i zyskujesz szacunek u twardzieli, ale psujesz relacje ze spokojnymi i mocno zwiększasz ryzyko bójki (+1 do +3 dni kary).',
    accentHex: '#f87171',
  },
];

export interface PrisonInmateTalkOutcome {
  delta: number;
  playerLine: string;
  replyLine: string;
}

export interface PrisonInmateSpec {
  id: PrisonInmateId;
  name: string;
  roleTitle: string;
  cellNumber: PrisonCellNumber;
  zoneLabel: string;
  pos: { x: number; y: number };
  angle: number;
  shirtHex: string;
  accentHex: string;
  hairHex: string;
  skinHex: string;
  bodyScale: number;
  bio: string;
  likesLabel: string;
  dislikesLabel: string;
  perkThreshold: number;
  perkTitle: string;
  perkDescription: string;
  talkMatrix: Record<PrisonBehaviorId, PrisonInmateTalkOutcome>;
}

export const PRISON_INMATES_CATALOG: PrisonInmateSpec[] = [
  {
    id: 'kosa',
    name: 'Kosa',
    roleTitle: 'Stary wyjadacz',
    cellNumber: 1,
    zoneLabel: 'Cela nr 1 (wieloosobowa)',
    pos: { x: 168, y: 138 },
    angle: Math.PI / 2,
    shirtHex: '#475569',
    accentHex: '#f59e0b',
    hairHex: '#1e293b',
    skinHex: '#e2b58b',
    bodyScale: 1.05,
    bio: 'Doświadczony więzień z długim stażem. Trzyma porządek na oddziale i ceni konkretnych ludzi, którzy nie grają pod publikę.',
    likesLabel: 'Poważny, Normalny',
    dislikesLabel: 'Fałszywa uprzejmość (Miły)',
    perkThreshold: 60,
    perkTitle: 'Ostrzeżenie przed rewizją + kontakty po wyjściu',
    perkDescription:
      'Ostrzega przed niezapowiedzianą kontrolą celi przez strażników oraz odblokowuje +15% lepsze stawki u paserów po wyjściu na wolność.',
    talkMatrix: {
      serious: {
        delta: 18,
        playerLine: 'Krótkie skinienie głową i spokojna rozmowa o zasadach na oddziale.',
        replyLine: '„Dobrze gadasz, młody. Nie skaczesz, nie pękasz — tak tu trzeba.”',
      },
      normal: {
        delta: 10,
        playerLine: 'Zwyczajna, konkretna wymiana zdań o tym, jak mija dzień.',
        replyLine: '„Spokojny jesteś, nie robisz szumu. Szanuję to.”',
      },
      friendly: {
        delta: -8,
        playerLine: 'Próbujesz zagaić z szerokim uśmiechem i żartem.',
        replyLine: '„Nie słódź mi tu, to nie sanatorium. Zachowuj się normalnie.”',
      },
      angry: {
        delta: 4,
        playerLine: 'Rzucasz twardym tonem, że nikt nie będzie Ci wchodził na głowę.',
        replyLine: '„Widzę, że masz charakter. Tylko nie przegrzej się przy klawiszach.”',
      },
    },
  },
  {
    id: 'mlody',
    name: 'Młody',
    roleTitle: 'Świeżak',
    cellNumber: 2,
    zoneLabel: 'Cela nr 2 (wieloosobowa)',
    pos: { x: 334, y: 138 },
    angle: Math.PI / 2,
    shirtHex: '#0284c7',
    accentHex: '#38bdf8',
    hairHex: '#713f12',
    skinHex: '#f4c79d',
    bodyScale: 0.92,
    bio: 'Pierwszy raz za kratami. Przestraszony, zamyślony i bardzo wdzięczny za każde ludzkie słowo lub życzliwy gest.',
    likesLabel: 'Miły, Normalny',
    dislikesLabel: 'Wkurzony',
    perkThreshold: 60,
    perkTitle: 'Dzieli się kawą i jedzeniem',
    perkDescription:
      'Regularnie podrzuca Ci termos kawy lub przekąskę z paczki, regenerując wypoczęcie (+12%) i zmniejszając stres podczas odsiadki.',
    talkMatrix: {
      friendly: {
        delta: 20,
        playerLine: 'Podnosisz go na duchu i pytasz spokojnie, jak sobie radzi.',
        replyLine: '„Dzięki stary... serio dobrze pogadać z kimś normalnym w tym miejscu.”',
      },
      normal: {
        delta: 11,
        playerLine: 'Zagadujesz bez spiny o wiadomościach ze świata.',
        replyLine: '„Fajnie, że nie patrzysz na mnie spod byka jak inni.”',
      },
      serious: {
        delta: 3,
        playerLine: 'Dajesz mu krótką, chłodną radę, żeby trzymał gardę.',
        replyLine: '„Dobra... postaram się nie dać po sobie poznać strachu.”',
      },
      angry: {
        delta: -15,
        playerLine: 'Warczałeś na niego, żeby zszedł Ci z drogi.',
        replyLine: '„D-dobra, już odchodzę, nie szukam problemu...”',
      },
    },
  },
  {
    id: 'borys',
    name: 'Borys',
    roleTitle: 'Siłacz ze spacerniaka',
    cellNumber: 4,
    zoneLabel: 'Spacerniak (przydział: Cela nr 4)',
    pos: { x: 964, y: 500 },
    angle: Math.PI,
    shirtHex: '#b91c1c',
    accentHex: '#f87171',
    hairHex: '#0f172a',
    skinHex: '#d9a477',
    bodyScale: 1.24,
    bio: 'Impulsywny olbrzym ze spacerniaka. Spędza pół dnia pod żelastwem i szanuje wyłącznie siłę, opanowanie oraz twardy charakter.',
    likesLabel: 'Poważny, Wkurzony',
    dislikesLabel: 'Przesadna uprzejmość (Miły)',
    perkThreshold: 60,
    perkTitle: 'Szybsza Kondycja/Siła + ochrona przed zaczepkami',
    perkDescription:
      'Wspólny trening daje znacznie szybszy przyrost Kondycji/Siły (+7 pkt), a Borys odstrasza innych osadzonych od zaczepek.',
    talkMatrix: {
      serious: {
        delta: 16,
        playerLine: 'Stajesz pewnie przed ławką i rzucasz krótkie „Dobra forma, Borys.”',
        replyLine: '„Widać, że nie mięczak. Chodź na serię, to pogadamy jak trzeba.”',
      },
      angry: {
        delta: 12,
        playerLine: 'Patrzysz mu twardo w oczy i mówisz, że też potrzebujesz wyładować złość.',
        replyLine: '„Hahaha! Podoba mi się ten ogień. Idziemy na gryf!”',
      },
      normal: {
        delta: 5,
        playerLine: 'Pytasz neutralnie, czy ławka jest wolna.',
        replyLine: '„Bierz jak skończę. Tylko ciężar odkładaj.”',
      },
      friendly: {
        delta: -11,
        playerLine: 'Zaczynasz zbyt miękko i przepraszająco.',
        replyLine: '„Co ty się tak płaszczysz? Idź po herbatkę, bo tutaj trzeba mieć jaja.”',
      },
    },
  },
  {
    id: 'cichy',
    name: 'Cichy',
    roleTitle: 'Załatwiacz',
    cellNumber: 3,
    zoneLabel: 'Cela nr 3 (wieloosobowa)',
    pos: { x: 504, y: 138 },
    angle: Math.PI / 2,
    shirtHex: '#0f766e',
    accentHex: '#2dd4bf',
    hairHex: '#334155',
    skinHex: '#e6be9a',
    bodyScale: 0.98,
    bio: 'Przebiegły handlarz więzienny. Zawsze wie, kto ma fajki, kto potrzebuje kawy i jak coś załatwić bez zwracania uwagi strażników.',
    likesLabel: 'Normalny, Poważny',
    dislikesLabel: 'Niepotrzebny hałas (Wkurzony)',
    perkThreshold: 60,
    perkTitle: 'Wymiana papierosów i gotówki na odpoczynek',
    perkDescription:
      'Załatwia mocną kawę z termosu, ciepłe tosty lub zatyczki do spania za papierosy (z Ekwipunku) albo drobną gotówkę z portfela.',
    talkMatrix: {
      normal: {
        delta: 16,
        playerLine: 'Rozmawiasz cicho i rzeczowo bez robienia zamieszania przy kracie.',
        replyLine: '„Lubię ludzi, którzy nie krzyczą na cały korytarz. Jak coś trzeba — wiesz gdzie jestem.”',
      },
      serious: {
        delta: 14,
        playerLine: 'Dajesz krótko znać, że cenisz dyskrecję i konkret.',
        replyLine: '„Taki układ mi pasuje. Dyskrecja to tutaj najlepsza waluta.”',
      },
      friendly: {
        delta: 5,
        playerLine: 'Zagadujesz miło i pytasz, skąd zna tylu ludzi.',
        replyLine: '„Spokojnie, bez spoufalania przy klawiszu. Ale kontakt złapany.”',
      },
      angry: {
        delta: -12,
        playerLine: 'Podnosisz głos, żądając żeby powiedział co ma na handel.',
        replyLine: '„Ciszej, idioto! Chcesz nam ściągnąć rewizję na głowę? Spadaj.”',
      },
    },
  },
];

// ============================================================================
// DODATKOWI WIĘŹNIOWIE W CELACH, ŚWIETLICY I NA SPACERNIAKU
// ============================================================================

export interface PrisonAmbientInmateSpec {
  id: string;
  name: string;
  nickname: string;
  cellNumber: PrisonCellNumber | null;
  zoneLabel: string;
  sentenceLabel: string;
  quote: string;
  pos: { x: number; y: number };
  patrolRadius: number;
  patrolSpeed: number;
  shirtHex: string;
  hairHex: string;
  skinHex: string;
  bodyScale: number;
}

export const PRISON_EXTRA_INMATES: PrisonAmbientInmateSpec[] = [
  {
    id: 'szrama',
    name: 'Janek',
    nickname: 'Szrama',
    cellNumber: 1,
    zoneLabel: 'Cela nr 1',
    sentenceLabel: '4 lata · włamania',
    quote: '„Trzymaj porządek przy pryczy, bo oddziałowy robi kontrole.”',
    pos: { x: 84, y: 198 },
    patrolRadius: 10,
    patrolSpeed: 0.45,
    shirtHex: '#ea580c',
    hairHex: '#1f2937',
    skinHex: '#e2b58b',
    bodyScale: 1.02,
  },
  {
    id: 'rudy',
    name: 'Tomek',
    nickname: 'Rudy',
    cellNumber: 2,
    zoneLabel: 'Cela nr 2',
    sentenceLabel: '3 lata · kradzieże aut',
    quote: '„W nocy słychać każdy krok strażnika na korytarzu.”',
    pos: { x: 256, y: 198 },
    patrolRadius: 10,
    patrolSpeed: 0.5,
    shirtHex: '#d97706',
    hairHex: '#9a3412',
    skinHex: '#f1c6a0',
    bodyScale: 0.96,
  },
  {
    id: 'siwy',
    name: 'Marek',
    nickname: 'Siwy',
    cellNumber: 3,
    zoneLabel: 'Cela nr 3',
    sentenceLabel: '5 lat · wyłudzenia',
    quote: '„Tu najważniejsze to nie dać się wciągnąć w głupie awantury.”',
    pos: { x: 426, y: 198 },
    patrolRadius: 9,
    patrolSpeed: 0.4,
    shirtHex: '#64748b',
    hairHex: '#cbd5e1',
    skinHex: '#e8c1a0',
    bodyScale: 1.0,
  },
  {
    id: 'gruby',
    name: 'Rysiek',
    nickname: 'Gruby',
    cellNumber: 4,
    zoneLabel: 'Cela nr 4',
    sentenceLabel: '2 lata · paserstwo',
    quote: '„Jak dobrze zagadasz z kuchnią, dostaniesz dokładkę zupy.”',
    pos: { x: 676, y: 138 },
    patrolRadius: 8,
    patrolSpeed: 0.38,
    shirtHex: '#7c2d12',
    hairHex: '#27272a',
    skinHex: '#e5b992',
    bodyScale: 1.15,
  },
  {
    id: 'dlugi',
    name: 'Paweł',
    nickname: 'Długi',
    cellNumber: 4,
    zoneLabel: 'Cela nr 4',
    sentenceLabel: '3 lata · rozbój',
    quote: '„Borys z naszej celi siedzi cały dzień na spacerniaku przy żelastwie.”',
    pos: { x: 600, y: 198 },
    patrolRadius: 10,
    patrolSpeed: 0.48,
    shirtHex: '#334155',
    hairHex: '#0f172a',
    skinHex: '#dfb188',
    bodyScale: 1.06,
  },
  {
    id: 'czarny',
    name: 'Dawid',
    nickname: 'Czarny',
    cellNumber: null,
    zoneLabel: 'Świetlica',
    sentenceLabel: '2 lata · narkotyki',
    quote: '„W świetlicy wieczorem leci mecz, tylko nie zasłaniaj ekranu.”',
    pos: { x: 148, y: 586 },
    patrolRadius: 14,
    patrolSpeed: 0.42,
    shirtHex: '#c2410c',
    hairHex: '#09090b',
    skinHex: '#c99368',
    bodyScale: 1.01,
  },
  {
    id: 'maly',
    name: 'Kamil',
    nickname: 'Mały',
    cellNumber: null,
    zoneLabel: 'Świetlica',
    sentenceLabel: '1 rok · oszustwa',
    quote: '„Siedzę tu jeszcze kilka miesięcy i wychodzę na warunkowe.”',
    pos: { x: 340, y: 586 },
    patrolRadius: 12,
    patrolSpeed: 0.52,
    shirtHex: '#0369a1',
    hairHex: '#451a03',
    skinHex: '#f2c9a6',
    bodyScale: 0.9,
  },
  {
    id: 'kafel',
    name: 'Piotr',
    nickname: 'Kafel',
    cellNumber: null,
    zoneLabel: 'Spacerniak',
    sentenceLabel: '6 lat · rozbój z bronią',
    quote: '„Ruch na świeżym powietrzu trzyma głowę w pionie.”',
    pos: { x: 845, y: 225 },
    patrolRadius: 24,
    patrolSpeed: 0.55,
    shirtHex: '#9a3412',
    hairHex: '#18181b',
    skinHex: '#e1b288',
    bodyScale: 1.07,
  },
  {
    id: 'zloty',
    name: 'Artur',
    nickname: 'Złoty',
    cellNumber: null,
    zoneLabel: 'Spacerniak',
    sentenceLabel: '3 lata · przekręty',
    quote: '„Strażnik Majewski ciągle krąży wokół placu — uważaj na niego.”',
    pos: { x: 845, y: 594 },
    patrolRadius: 16,
    patrolSpeed: 0.46,
    shirtHex: '#b45309',
    hairHex: '#78350f',
    skinHex: '#ecc29b',
    bodyScale: 0.99,
  },
  {
    id: 'byku',
    name: 'Sebastian',
    nickname: 'Byku',
    cellNumber: null,
    zoneLabel: 'Spacerniak (Drążki)',
    sentenceLabel: '4 lata · pobicia',
    quote: '„Sto pompek rano i czas mija szybciej.”',
    pos: { x: 1072, y: 495 },
    patrolRadius: 12,
    patrolSpeed: 0.5,
    shirtHex: '#991b1b',
    hairHex: '#111827',
    skinHex: '#d8a276',
    bodyScale: 1.14,
  },
];

// ============================================================================
// STRAŻNICY SŁUŻBY WIĘZIENNEJ (PATROLUJĄCY ZAKŁAD KARNY)
// ============================================================================

export interface PrisonGuardSpec {
  id: string;
  rank: string;
  name: string;
  roleTitle: string;
  zoneLabel: string;
  strictness: 'Surowy' | 'Służbista' | 'Sprawiedliwy';
  waypoints: Array<{ x: number; y: number }>;
  speedPxPerSec: number;
  shiftNote: string;
}

export const PRISON_GUARDS_CATALOG: PrisonGuardSpec[] = [
  {
    id: 'sierz_kowalczyk',
    rank: 'Sierż.',
    name: 'Kowalczyk',
    roleTitle: 'Oddziałowy bloku cel',
    zoneLabel: 'Korytarz przed celami 1–4',
    strictness: 'Służbista',
    waypoints: [
      { x: 105, y: 318 },
      { x: 325, y: 318 },
      { x: 505, y: 318 },
      { x: 668, y: 318 },
      { x: 668, y: 356 },
      { x: 325, y: 356 },
      { x: 105, y: 356 },
    ],
    speedPxPerSec: 42,
    shiftNote: 'Prowadzi poranne i wieczorne apele w celach oraz przyjmuje prośby o zmianę celi.',
  },
  {
    id: 'kpr_nowak',
    rank: 'Kpr.',
    name: 'Nowak',
    roleTitle: 'Strażnik bramy',
    zoneLabel: 'Przejście korytarz ↔ spacerniak',
    strictness: 'Surowy',
    waypoints: [
      { x: 682, y: 344 },
      { x: 780, y: 344 },
      { x: 780, y: 278 },
      { x: 780, y: 374 },
    ],
    speedPxPerSec: 36,
    shiftNote: 'Pilnuje kraty na spacerniak i wyłapuje kontrabandę przenoszoną z placu.',
  },
  {
    id: 'plut_zielinski',
    rank: 'Plut.',
    name: 'Zieliński',
    roleTitle: 'Strażnik świetlicy',
    zoneLabel: 'Świetlica i przejście do dyżurki',
    strictness: 'Sprawiedliwy',
    waypoints: [
      { x: 348, y: 458 },
      { x: 148, y: 464 },
      { x: 348, y: 464 },
      { x: 462, y: 464 },
      { x: 462, y: 618 },
      { x: 348, y: 618 },
    ],
    speedPxPerSec: 38,
    shiftNote: 'Nadzoruje świetlicę, pilnuje porządku przy stołach i rozmawia ze spokojnymi osadzonymi.',
  },
  {
    id: 'st_szer_majewski',
    rank: 'St. szer.',
    name: 'Majewski',
    roleTitle: 'Patrol spacerniaka',
    zoneLabel: 'Plac spacerowy i siłownia',
    strictness: 'Surowy',
    waypoints: [
      { x: 808, y: 118 },
      { x: 1106, y: 118 },
      { x: 1106, y: 658 },
      { x: 808, y: 658 },
    ],
    speedPxPerSec: 46,
    shiftNote: 'Obchodzi cały spacerniak i reaguje natychmiast na bójki pod ławkami do ćwiczeń.',
  },
  {
    id: 'chor_kaminski',
    rank: 'Chor.',
    name: 'Kamiński',
    roleTitle: 'Dowódca zmiany',
    zoneLabel: 'Dyżurka strażników',
    strictness: 'Służbista',
    waypoints: [
      { x: 545, y: 530 },
      { x: 625, y: 530 },
    ],
    speedPxPerSec: 18,
    shiftNote: 'Kieruje zmianą w dyżurce, zatwierdza przepustki, pracę więzienną i przeniesienia między celami.',
  },
];

export function samplePrisonGuardPose(
  guard: PrisonGuardSpec,
  nowSec: number
): { x: number; y: number; angle: number; walkPhase: number; isMoving: boolean } {
  const pts = guard.waypoints;
  if (pts.length === 0) {
    return { x: 585, y: 530, angle: 0, walkPhase: 0, isMoving: false };
  }
  if (pts.length === 1) {
    return { x: pts[0].x, y: pts[0].y, angle: Math.PI / 2, walkPhase: 0, isMoving: false };
  }
  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const len = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
    segLengths.push(len);
    totalLen += len;
  }
  const speed = Math.max(10, guard.speedPxPerSec);
  const dist = ((nowSec * speed) % totalLen + totalLen) % totalLen;
  let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const len = segLengths[i];
    if (dist <= acc + len || i === pts.length - 1) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const t = Math.min(1, Math.max(0, (dist - acc) / len));
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      return { x, y, angle, walkPhase: nowSec * 6.2, isMoving: true };
    }
    acc += len;
  }
  return { x: pts[0].x, y: pts[0].y, angle: 0, walkPhase: 0, isMoving: false };
}

// ============================================================================
// KATALOG WIELOOSOBOWYCH CEL I PRZYDZIAŁ GRACZA
// ============================================================================

export interface PrisonCellSpec {
  cellNumber: PrisonCellNumber;
  label: string;
  wingLabel: string;
  rect: PrisonRect;
  doorCenterX: number;
  bedRect: PrisonRect;
  bedInteractPos: { x: number; y: number };
  playerSpawnPos: { x: number; y: number };
}

export const PRISON_CELLS_CATALOG: PrisonCellSpec[] = [
  {
    cellNumber: 1,
    label: 'Cela nr 1',
    wingLabel: 'Skrzydło A · Wielosobowa',
    rect: { x: 40, y: 40, w: 164, h: 205 },
    doorCenterX: 155,
    bedRect: { x: 52, y: 54, w: 84, h: 48 },
    bedInteractPos: { x: 108, y: 108 },
    playerSpawnPos: { x: 126, y: 166 },
  },
  {
    cellNumber: 2,
    label: 'Cela nr 2',
    wingLabel: 'Skrzydło A · Wielosobowa',
    rect: { x: 216, y: 40, w: 158, h: 205 },
    doorCenterX: 329,
    bedRect: { x: 224, y: 54, w: 84, h: 48 },
    bedInteractPos: { x: 274, y: 108 },
    playerSpawnPos: { x: 298, y: 166 },
  },
  {
    cellNumber: 3,
    label: 'Cela nr 3',
    wingLabel: 'Skrzydło B · Wielosobowa',
    rect: { x: 386, y: 40, w: 158, h: 205 },
    doorCenterX: 499,
    bedRect: { x: 394, y: 54, w: 84, h: 48 },
    bedInteractPos: { x: 444, y: 108 },
    playerSpawnPos: { x: 468, y: 166 },
  },
  {
    cellNumber: 4,
    label: 'Cela nr 4',
    wingLabel: 'Skrzydło B · Wielosobowa',
    rect: { x: 556, y: 40, w: 164, h: 205 },
    doorCenterX: 671,
    bedRect: { x: 564, y: 54, w: 84, h: 48 },
    bedInteractPos: { x: 614, y: 108 },
    playerSpawnPos: { x: 642, y: 166 },
  },
];

export function normalizePrisonCellNumber(raw?: number | null): PrisonCellNumber {
  if (raw === 1 || raw === 2 || raw === 3 || raw === 4) return raw;
  return 1;
}

export function getPrisonCellSpec(cellNumber?: number | null): PrisonCellSpec {
  const num = normalizePrisonCellNumber(cellNumber);
  return PRISON_CELLS_CATALOG.find((c) => c.cellNumber === num) ?? PRISON_CELLS_CATALOG[0];
}

export function getPrisonCellAssignment(prison?: Pick<PrisonState, 'assignedCellNumber'> | null): {
  cell: PrisonCellSpec;
  interactiveCellmates: PrisonInmateSpec[];
  ambientCellmates: PrisonAmbientInmateSpec[];
  allCellmateLabels: string[];
} {
  const cell = getPrisonCellSpec(prison?.assignedCellNumber);
  const interactiveCellmates = PRISON_INMATES_CATALOG.filter((i) => i.cellNumber === cell.cellNumber);
  const ambientCellmates = PRISON_EXTRA_INMATES.filter((i) => i.cellNumber === cell.cellNumber);
  const allCellmateLabels = [
    ...interactiveCellmates.map((i) => `${i.name} (${i.roleTitle})`),
    ...ambientCellmates.map((i) => `„${i.nickname}” ${i.name}`),
  ];
  return {
    cell,
    interactiveCellmates,
    ambientCellmates,
    allCellmateLabels,
  };
}

export interface CichyTradeItemSpec {
  id: string;
  title: string;
  icon: string;
  description: string;
  cigCost: number;
  cashCost: number;
  restDelta: number;
  energyDelta: number;
  stressDelta: number;
}

export const CICHY_PRISON_TRADES: CichyTradeItemSpec[] = [
  {
    id: 'cichy_coffee',
    title: 'Kawa z termosu',
    icon: '☕',
    description: 'Mocna parzona kawa przemycona z dyżurki (+18% Wypoczęcia, -6 Stresu)',
    cigCost: 2,
    cashCost: 20,
    restDelta: 18,
    energyDelta: 15,
    stressDelta: -6,
  },
  {
    id: 'cichy_toast',
    title: 'Ciepły tost z kuchni',
    icon: '🥪',
    description: 'Świeży, gorący posiłek na poprawę humoru (+14% Wypoczęcia, -12 Stresu)',
    cigCost: 2,
    cashCost: 25,
    restDelta: 14,
    energyDelta: 18,
    stressDelta: -12,
  },
  {
    id: 'cichy_sleepkit',
    title: 'Zatyczki + opaska nocna',
    icon: '🎧',
    description: 'Głęboki sen w celi mimo hałasu na korytarzu (+25% Wypoczęcia, -10 Stresu)',
    cigCost: 3,
    cashCost: 35,
    restDelta: 25,
    energyDelta: 12,
    stressDelta: -10,
  },
];

export function getPrisonBehaviorSpec(id: PrisonBehaviorId): PrisonBehaviorSpec {
  return PRISON_BEHAVIORS.find((b) => b.id === id) ?? PRISON_BEHAVIORS[0];
}

export function getPrisonInmateSpec(id: PrisonInmateId): PrisonInmateSpec {
  return PRISON_INMATES_CATALOG.find((i) => i.id === id) ?? PRISON_INMATES_CATALOG[0];
}

export function getRelationTierInfo(score: number): {
  label: string;
  textClass: string;
  barHex: string;
  badgeClass: string;
} {
  if (score >= 60) {
    return {
      label: 'Zaufany ziomek',
      textClass: 'text-emerald-400',
      barHex: '#10b981',
      badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    };
  }
  if (score >= 25) {
    return {
      label: 'Znajomy',
      textClass: 'text-sky-400',
      barHex: '#38bdf8',
      badgeClass: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
    };
  }
  if (score > -20) {
    return {
      label: 'Obojętny',
      textClass: 'text-slate-300',
      barHex: '#94a3b8',
      badgeClass: 'border-slate-700 bg-slate-800/70 text-slate-300',
    };
  }
  if (score > -60) {
    return {
      label: 'Chłodny',
      textClass: 'text-orange-400',
      barHex: '#fb923c',
      badgeClass: 'border-orange-500/40 bg-orange-500/15 text-orange-300',
    };
  }
  return {
    label: 'Wróg',
    textClass: 'text-rose-400',
    barHex: '#f43f5e',
    badgeClass: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  };
}

// ============================================================================
// 2D ZAKŁAD KARNY WORLD LAYOUT & COLLIDERS (1200 × 760)
// ============================================================================

export const PRISON_WORLD_W = 1200;
export const PRISON_WORLD_H = 760;

export interface PrisonRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const PRISON_PLAYER_START_POS = { x: 126, y: 166 };
export const PRISON_BED_POS = { x: 108, y: 108 };
export const PRISON_GYM_POS = { x: 928, y: 472 };

// Cell Block (x: 40..720, y: 40..420), Hallway (y: 260..410), Guard Passage (x: 720, y: 310..390), Spacerniak Yard (x: 740..1155, y: 60..700)
export const PRISON_STATIC_COLLIDERS: PrisonRect[] = [
  // Outer perimeter walls
  { x: 24, y: 24, w: PRISON_WORLD_W - 48, h: 16 }, // Top outer wall
  { x: 24, y: PRISON_WORLD_H - 40, w: PRISON_WORLD_W - 48, h: 16 }, // Bottom outer wall
  { x: 24, y: 24, w: 16, h: PRISON_WORLD_H - 48 }, // Left outer wall
  { x: PRISON_WORLD_W - 40, y: 24, w: 16, h: PRISON_WORLD_H - 48 }, // Right outer wall

  // Dividing wall between Cell Block + Lower Block and Spacerniak Yard (door opening at y: 300..390)
  { x: 720, y: 40, w: 16, h: 260 },
  { x: 720, y: 390, w: 16, h: 330 },

  // Cell dividers along top row (4 cells: 40..210, 210..380, 380..550, 550..720)
  { x: 204, y: 40, w: 12, h: 215 },
  { x: 374, y: 40, w: 12, h: 215 },
  { x: 544, y: 40, w: 12, h: 215 },

  // Cell front bars (with daytime doorway gap in each cell!)
  { x: 40, y: 245, w: 86, h: 10 }, // Cell 1 bar left (gap 126..184)
  { x: 184, y: 245, w: 20, h: 10 },
  { x: 216, y: 245, w: 86, h: 10 }, // Cell 2 bar left (gap 302..356)
  { x: 356, y: 245, w: 18, h: 10 },
  { x: 386, y: 245, w: 86, h: 10 }, // Cell 3 bar left (gap 472..526)
  { x: 526, y: 245, w: 18, h: 10 },
  { x: 556, y: 245, w: 86, h: 10 }, // Cell 4 bar left (gap 642..700)
  { x: 700, y: 245, w: 20, h: 10 },

  // Cell 1 furniture (bunk bed + sink)
  { x: 52, y: 54, w: 84, h: 48 },
  { x: 162, y: 54, w: 32, h: 30 },

  // Cell 2 furniture (bunk bed + sink)
  { x: 224, y: 54, w: 84, h: 48 },
  { x: 330, y: 54, w: 32, h: 30 },

  // Cell 3 furniture (bunk bed + sink)
  { x: 394, y: 54, w: 84, h: 48 },
  { x: 500, y: 54, w: 32, h: 30 },

  // Cell 4 furniture (bunk bed + sink)
  { x: 564, y: 54, w: 84, h: 48 },
  { x: 672, y: 54, w: 32, h: 30 },

  // Guard booth & common dining/dayroom tables in lower-left block (y: 430..720)
  { x: 40, y: 420, w: 250, h: 14 }, // Dayroom north divider (gap 290..410)
  { x: 410, y: 420, w: 310, h: 14 },
  { x: 88, y: 510, w: 120, h: 44 }, // Dining table 1
  { x: 280, y: 510, w: 120, h: 44 }, // Dining table 2
  { x: 510, y: 485, w: 150, h: 90 }, // Guard post desk

  // Spacerniak gym rig & benches (x: 740..1155)
  { x: 938, y: 428, w: 58, h: 34 }, // Bench press rack
  { x: 1042, y: 428, w: 66, h: 24 }, // Pull-up station
  { x: 790, y: 632, w: 110, h: 26 }, // Yard bench
];

export function isPrisonPositionBlocked(x: number, y: number, radius = 12): boolean {
  if (
    x - radius < 40 ||
    x + radius > PRISON_WORLD_W - 40 ||
    y - radius < 40 ||
    y + radius > PRISON_WORLD_H - 40
  ) {
    return true;
  }

  for (const rect of PRISON_STATIC_COLLIDERS) {
    const nx = Math.max(rect.x, Math.min(rect.x + rect.w, x));
    const ny = Math.max(rect.y, Math.min(rect.y + rect.h, y));
    const dx = x - nx;
    const dy = y - ny;
    if (dx * dx + dy * dy < radius * radius) return true;
  }

  return false;
}
