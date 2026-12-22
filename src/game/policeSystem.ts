import { getAdulthoodHousingState } from './adulthoodHousing';
import { addDaysISO, diffDaysISO, formatPLN } from './catalog';
import {
  PSYCHOACTIVE_CATALOG,
  type PsychoactiveId,
} from './psychoactiveCatalog';
import {
  computeLiveHealthVitals,
  ensurePsychoactiveState,
  type ExtendedPsychoactiveState,
} from './psychoactiveEngine';
import {
  computeAmphetamineDynamicIntensity,
  computeCannabisDynamicIntensity,
  createInitialSubstanceState,
} from './substances';
import { formatTimeMinutesClock } from './vehicleTheftSystem';
import { ensureActiveCareerEntry, recordCareerEarnings } from './careerHistory';
import type {
  BankTransaction,
  CourtCaseRecord,
  CourtFine,
  DrivingControlLogEntry,
  IssuedMandatDocument,
  LegalState,
  LegalStatus,
  PoliceBreathTestRecord,
  PoliceBriefingEntry,
  PoliceCareerState,
  PoliceCommanderState,
  PoliceComplaintRecord,
  PoliceControlHistoryEntry,
  PoliceDispatchTask,
  PoliceDrugStripOutcome,
  PoliceDrugSubstanceCode,
  PoliceDrugTestRecord,
  PoliceOfficerReport,
  PoliceOfficerUnit,
  PoliceRadarEvidence,
  PoliceRadarPhoto,
  PoliceRankId,
  PoliceStationDetentionSession,
  PoliceStationInterventionLog,
  PoliceSystemState,
  SaveGame,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function pUid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

// ============================================================================
// RANK LADDER & COMMANDER PERMISSIONS
// ============================================================================

export interface PoliceRankSpec {
  id: PoliceRankId;
  label: string;
  requiredXp: number;
  dailyPayPln: number;
  unlocksCommand: boolean;
}

export const POLICE_RANK_LADDER: PoliceRankSpec[] = [
  { id: 'brak', label: 'Cywil (poza służbą)', requiredXp: 0, dailyPayPln: 0, unlocksCommand: false },
  { id: 'posterunkowy', label: 'Posterunkowy', requiredXp: 0, dailyPayPln: 260, unlocksCommand: false },
  { id: 'sierzant', label: 'Sierżant Policji', requiredXp: 100, dailyPayPln: 340, unlocksCommand: false },
  { id: 'aspirant', label: 'Aspirant WRD', requiredXp: 240, dailyPayPln: 430, unlocksCommand: false },
  { id: 'komisarz', label: 'Komisarz — Zastępca Komendanta', requiredXp: 420, dailyPayPln: 560, unlocksCommand: true },
  {
    id: 'przelozony_komendy',
    label: 'Nadkomisarz — Przełożony Komendy',
    requiredXp: 650,
    dailyPayPln: 720,
    unlocksCommand: true,
  },
];

export const POLICE_PATROL_ZONES: Array<{ label: string; x: number; y: number }> = [
  { label: 'Aleja Szpitalna (Centrum)', x: 4820, y: 360 },
  { label: 'Główna Aleja · Rynek', x: 1850, y: 390 },
  { label: 'Bulwar Południowy', x: 2450, y: 1090 },
  { label: 'Obwodnica S8 · Węzeł Wschód', x: 5450, y: 880 },
  { label: 'Autostrada A2 · Odcinek Zachód', x: 2100, y: 2040 },
  { label: 'Trasa S7 · Kierunek Północ', x: 3560, y: 1520 },
  { label: 'Nowe Miasto · Rondo', x: 4350, y: 1320 },
];

function createDefaultPoliceOfficers(): PoliceOfficerUnit[] {
  return [
    {
      id: 'ofc_kowalski',
      fullName: 'sierż. szt. Marek Kowalski',
      rankLabel: 'Sierżant Sztabowy',
      badgeNumber: 'WRD-1042',
      callsign: 'Alfa-11',
      unitType: 'WRD',
      dutyStatus: 'kontrola_drogowa',
      zoneLabel: 'Główna Aleja · Rynek',
      x: 1920,
      y: 395,
      vx: 26,
      vy: 0,
      activeIncidentLabel: 'Pomiar prędkości ręcznym radarem Iskra',
      stopsToday: 4,
      arrestsToday: 0,
    },
    {
      id: 'ofc_zielinski',
      fullName: 'asp. Tomasz Zieliński',
      rankLabel: 'Aspirant',
      badgeNumber: 'WRD-1108',
      callsign: 'Alfa-14',
      unitType: 'WRD',
      dutyStatus: 'na_patrolu',
      zoneLabel: 'Obwodnica S8 · Węzeł Wschód',
      x: 5420,
      y: 860,
      vx: -32,
      vy: 14,
      activeIncidentLabel: 'Lotny patrol autostradowy i kontrola trzeźwości',
      stopsToday: 3,
      arrestsToday: 1,
    },
    {
      id: 'ofc_nowakowska',
      fullName: 'st. post. Karolina Nowakowska',
      rankLabel: 'Starszy Posterunkowy',
      badgeNumber: 'PAT-2091',
      callsign: 'Bravo-21',
      unitType: 'Patrol',
      dutyStatus: 'interwencja',
      zoneLabel: 'Bulwar Południowy',
      x: 2490,
      y: 1085,
      vx: 18,
      vy: 0,
      activeIncidentLabel: 'Interwencja porządkowa przy przystanku linii 105',
      stopsToday: 2,
      arrestsToday: 0,
    },
    {
      id: 'ofc_wisniewski',
      fullName: 'mł. asp. Michał Wiśniewski',
      rankLabel: 'Młodszy Aspirant',
      badgeNumber: 'KRY-3015',
      callsign: 'Delta-07',
      unitType: 'Kryminalny',
      dutyStatus: 'na_patrolu',
      zoneLabel: 'Nowe Miasto · Rondo',
      x: 4280,
      y: 1320,
      vx: 22,
      vy: -12,
      activeIncidentLabel: 'Rozpoznanie pojazdów poszukiwanych w bazie KSIP',
      stopsToday: 1,
      arrestsToday: 1,
    },
    {
      id: 'ofc_kaczmarek',
      fullName: 'st. sierż. Dawid Kaczmarek',
      rankLabel: 'Starszy Sierżant',
      badgeNumber: 'DYZ-0044',
      callsign: 'Dyżurny-01',
      unitType: 'Dyżurny',
      dutyStatus: 'na_komendzie',
      zoneLabel: 'Komenda Miejska · Recepcja',
      x: 5060,
      y: 135,
      vx: 0,
      vy: 0,
      activeIncidentLabel: 'Obsługa stanowiska kierowania i weryfikacja zgłoszeń 112',
      stopsToday: 0,
      arrestsToday: 0,
    },
    {
      id: 'ofc_mazur',
      fullName: 'post. Jakub Mazur',
      rankLabel: 'Posterunkowy',
      badgeNumber: 'WRD-1187',
      callsign: 'Alfa-19',
      unitType: 'WRD',
      dutyStatus: 'na_patrolu',
      zoneLabel: 'Autostrada A2 · Odcinek Zachód',
      x: 2240,
      y: 2040,
      vx: 40,
      vy: 0,
      activeIncidentLabel: 'Patrol odcinka prędkości A2 i wsparcie radarowe',
      stopsToday: 5,
      arrestsToday: 0,
    },
  ];
}

export function createInitialPoliceSystemState(currentDate = '2026-09-01'): PoliceSystemState {
  return {
    controlHistory: [],
    issuedMandaty: [],
    stationLogs: [
      {
        id: 'slog_init_1',
        date: currentDate,
        timeLabel: '07:45',
        roomId: 'reception',
        category: 'dokumentacja',
        title: 'Objęcie służby dziennej na Komendzie Miejskiej',
        details: 'Stanowisko dyżurnego przejęte bez uwag. Systemy KSIP, CEPIK oraz e-Mandat aktywne.',
        officerName: 'st. sierż. Dawid Kaczmarek',
      },
    ],
    activeDetentionSession: null,
    career: {
      enrolled: false,
      rankId: 'brak',
      rankLabel: 'Cywil (poza służbą)',
      badgeNumber: '',
      xp: 0,
      isCommander: false,
      shiftsCompleted: 0,
    },
    commander: {
      officers: createDefaultPoliceOfficers(),
      tasks: [
        {
          id: 'ptask_init_1',
          title: 'Kontrola prędkości na Głównej Alei',
          zoneLabel: 'Główna Aleja · Rynek',
          targetX: 1920,
          targetY: 395,
          assignedOfficerId: 'ofc_kowalski',
          priority: 'sredni',
          status: 'w_trakcie',
          progressPct: 45,
          createdTimeLabel: '08:10',
        },
      ],
      reports: [
        {
          id: 'prep_init_1',
          officerName: 'sierż. szt. Marek Kowalski',
          callsign: 'Alfa-11',
          date: currentDate,
          timeLabel: '09:15',
          title: 'Pomiar radarowy +34 km/h — ul. Główna',
          summary: 'Wykonano 2 zdjęcia dokumentacyjne pojazdu osobowego, kierujący przyjął mandat kredytowany 800 zł i 9 pkt.',
          fineAmountPln: 800,
          status: 'oczekuje',
        },
        {
          id: 'prep_init_2',
          officerName: 'asp. Tomasz Zieliński',
          callsign: 'Alfa-14',
          date: currentDate,
          timeLabel: '10:05',
          title: 'Zatrzymanie kierowcy po użyciu alkoholu (0,34‰)',
          summary: 'Przeprowadzono dwa pomiary urządzeniem iBlow w odstępie 15 min oraz zabezpieczono pojazd na parkingu depozytowym.',
          fineAmountPln: 2500,
          status: 'oczekuje',
        },
      ],
      complaints: [
        {
          id: 'pcmp_init_1',
          citizenName: 'Janusz Krawczyk',
          officerName: 'post. Jakub Mazur',
          date: currentDate,
          reason: 'Kwestionuje kąt ustawienia ręcznego radaru na wjeździe na A2 i żąda wglądu w kalibrację urządzenia.',
          severity: 'niska',
          status: 'nowa',
        },
        {
          id: 'pcmp_init_2',
          citizenName: 'Anna Sawicka',
          officerName: 'st. post. Karolina Nowakowska',
          date: currentDate,
          reason: 'Skarga na zbyt długie oczekiwanie na weryfikację danych w CEPIK podczas kontroli nocnej.',
          severity: 'srednia',
          status: 'nowa',
        },
      ],
      briefings: [
        {
          id: 'pbr_init_1',
          date: currentDate,
          timeLabel: '07:30',
          commanderName: 'Komenda Główna (Przekazanie zmiany)',
          focusLabel: 'Bezpieczeństwo w obszarze zabudowanym i kontrole trzeźwości',
          notes: 'Wzmożone pomiary radarowe przy Alei Szpitalnej oraz wyrywkowe testy WipeAlyser na wjazdach do miasta.',
        },
      ],
      stats: {
        stopsCount: 15,
        ticketsIssued: 11,
        arrestsCount: 2,
        complaintsResolved: 0,
        reportsApproved: 0,
      },
    },
  };
}

export function getPoliceSystemState(save: SaveGame): PoliceSystemState {
  const base = createInitialPoliceSystemState(save.currentDate);
  const ps = save.policeSystem;
  if (!ps) return base;
  return {
    controlHistory: Array.isArray(ps.controlHistory) ? ps.controlHistory : [],
    issuedMandaty: Array.isArray(ps.issuedMandaty) ? ps.issuedMandaty : [],
    stationLogs: Array.isArray(ps.stationLogs) && ps.stationLogs.length > 0 ? ps.stationLogs : base.stationLogs,
    activeDetentionSession: ps.activeDetentionSession ?? null,
    career: ps.career ? { ...base.career, ...ps.career } : base.career,
    commander: ps.commander
      ? {
          officers:
            Array.isArray(ps.commander.officers) && ps.commander.officers.length > 0
              ? ps.commander.officers
              : base.commander.officers,
          tasks: Array.isArray(ps.commander.tasks) ? ps.commander.tasks : [],
          reports: Array.isArray(ps.commander.reports) ? ps.commander.reports : base.commander.reports,
          complaints: Array.isArray(ps.commander.complaints) ? ps.commander.complaints : base.commander.complaints,
          briefings: Array.isArray(ps.commander.briefings) ? ps.commander.briefings : base.commander.briefings,
          stats: ps.commander.stats ? { ...base.commander.stats, ...ps.commander.stats } : base.commander.stats,
        }
      : base.commander,
  };
}

// ============================================================================
// INTERNAL LEGAL / FINANCE HELPERS (NO CIRCULAR IMPORTS)
// ============================================================================

function deriveLocalLegalStatus(legal: LegalState, currentDate: string): LegalStatus {
  if (
    (legal.prisonSentence && legal.prisonSentence.remainingMinutes > 0) ||
    (legal.pretrialDetention && legal.pretrialDetention.remainingMinutes > 0)
  ) {
    return 'SKAZANY';
  }
  if (legal.activeHeavyArrestProcedure || legal.wantedByPolice) return 'POSZUKIWANY';
  const hasOverdue = (legal.courtFines || []).some((f) => !f.paid && f.dueDate && currentDate > f.dueDate);
  if (hasOverdue) return 'POSZUKIWANY';
  if (
    (legal.activeInvestigation && legal.activeInvestigation.remainingMinutes > 0) ||
    (legal.pendingCourtCases && legal.pendingCourtCases.length > 0)
  ) {
    return 'PODEJRZANY';
  }
  if ((legal.courtFines || []).some((f) => !f.paid)) return 'GRZYWNA_DO_ZAPLATY';
  return 'NIEPOSZUKIWANY';
}

function appendLifeEventLocal(
  state: SaveGame,
  entry: { title: string; description: string; tone: 'positive' | 'neutral' | 'warning' | 'negative'; amount?: number }
): SaveGame {
  const prev = Array.isArray(state.events) ? state.events : [];
  return {
    ...state,
    events: [
      {
        id: pUid('evt'),
        date: state.currentDate,
        title: entry.title,
        description: entry.description,
        tone: entry.tone,
        amount: entry.amount,
      },
      ...prev,
    ].slice(0, 120),
  };
}

function appendBankDebitLocal(state: SaveGame, title: string, counterparty: string, amountPln: number): SaveGame {
  const curBank = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
  const nextBank = round2(Math.max(0, curBank - amountPln));
  const tx: BankTransaction = {
    id: pUid('tx'),
    date: state.currentDate,
    title,
    counterparty,
    category: 'event',
    amount: -round2(amountPln),
    balanceAfter: nextBank,
  };
  return {
    ...state,
    balance: nextBank,
    bankBalance: nextBank,
    transactions: [tx, ...(state.transactions || [])].slice(0, 150),
  };
}

function appendBankCreditLocal(state: SaveGame, title: string, counterparty: string, amountPln: number): SaveGame {
  const curBank = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
  const nextBank = round2(curBank + amountPln);
  const tx: BankTransaction = {
    id: pUid('tx'),
    date: state.currentDate,
    title,
    counterparty,
    category: 'salary',
    amount: round2(amountPln),
    balanceAfter: nextBank,
  };
  return {
    ...state,
    balance: nextBank,
    bankBalance: nextBank,
    transactions: [tx, ...(state.transactions || [])].slice(0, 150),
  };
}

export function getActivePenaltyPoints(save: SaveGame): number {
  const fines = save.legal?.courtFines || [];
  return fines.reduce((acc, f) => acc + (f.penaltyPoints || 0), 0);
}

// ============================================================================
// 1. HANDHELD RADAR & PHOTO EVIDENCE GENERATOR
// ============================================================================

const UNREADABLE_REASONS = [
  'Odbicie reflektorów w tablicy rejestracyjnej (prześwietlenie kadru)',
  'Rozmycie ruchu przy zmianie pasa (tablica nieczytelna)',
  'Słup przydrożny częściowo zasłonił przód pojazdu',
  'Krople deszczu i zabrudzenie obiektywu rejestratora',
];

export function generateRadarEvidence(
  save: SaveGame,
  params: {
    speedKmh: number;
    limitKmh: number;
    plateNumber: string;
    carLabel: string;
    carColor: string;
    locationLabel: string;
    forceUnreadableTest?: boolean;
  }
): PoliceRadarEvidence {
  const measuredSpeed = Math.max(10, Math.round(params.speedKmh));
  const limit = Math.max(20, Math.round(params.limitKmh));
  const overSpeed = Math.max(0, measuredSpeed - limit);
  const timeStr = formatTimeMinutesClock(save.currentTimeMinutes);
  const photoCount: 1 | 2 = overSpeed > 0 && Math.random() < 0.62 ? 2 : 1;

  const photos: PoliceRadarPhoto[] = [];
  for (let i = 1; i <= photoCount; i++) {
    const idx = i as 1 | 2;
    const isUnreadable = params.forceUnreadableTest
      ? i === 1
      : i === 1
        ? Math.random() < 0.22
        : Math.random() < 0.14;
    const speedJitter = idx === 2 ? Math.max(limit + 1, measuredSpeed - (Math.random() < 0.5 ? 1 : 2)) : measuredSpeed;
    photos.push({
      id: pUid(`rphoto${idx}`),
      photoIndex: idx,
      measuredSpeedKmh: overSpeed > 0 ? speedJitter : measuredSpeed,
      limitKmh: limit,
      dateStr: save.currentDate,
      timeStr,
      plateNumber: isUnreadable ? 'W? ??4?*' : params.plateNumber || 'WA 00000',
      carLabel: params.carLabel,
      carColor: params.carColor,
      locationLabel: params.locationLabel,
      unreadable: isUnreadable,
      unreadableReason: isUnreadable
        ? UNREADABLE_REASONS[Math.floor(Math.random() * UNREADABLE_REASONS.length)]
        : undefined,
    });
  }

  return {
    measuredSpeedKmh: measuredSpeed,
    limitKmh: limit,
    overSpeedKmh: overSpeed,
    photos,
    contested: false,
  };
}

export function evaluateRadarContestOutcome(evidence: PoliceRadarEvidence): {
  accepted: boolean;
  note: string;
  discountMult: number;
} {
  const allUnreadable = evidence.photos.length > 0 && evidence.photos.every((p) => p.unreadable);
  const hasAnyUnreadable = evidence.photos.some((p) => p.unreadable);
  if (allUnreadable) {
    return {
      accepted: true,
      note: 'Wszystkie zdjęcia z wideorejestratora są nieczytelne (brak możliwości jednoznacznego odczytu tablicy). Odstąpiono od mandatu na miejscu lub skierowano do weryfikacji.',
      discountMult: 0,
    };
  }
  if (hasAnyUnreadable && Math.random() < 0.55) {
    return {
      accepted: true,
      note: 'Jedno z ujęć jest nieczytelne — funkcjonariusz uznał zastrzeżenie co do wątpliwego kadru i zastosował łagodniejszy wymiar (-25%).',
      discountMult: 0.75,
    };
  }
  return {
    accepted: false,
    note: 'Funkcjonariusz okazał świadectwo legalizacji przyrządu oraz wyraźne ujęcie numerów rejestracyjnych — pomiar utrzymany w mocy.',
    discountMult: 1,
  };
}

// ============================================================================
// 2. ALCOSENSOR (iBLOW) & 15-MINUTE RETEST
// ============================================================================

export function evaluateAlcoSensorReading(intoxicationLevel: number): {
  promile: number;
  formatted: string;
  led: 'green' | 'red';
  classification: 'trzezwy' | 'wykroczenie' | 'przestepstwo';
  statusLabel: string;
} {
  const lvl = Math.round(intoxicationLevel || 0);
  if (lvl < 10) {
    const trace = lvl >= 5 ? 0.04 : 0;
    return {
      promile: trace,
      formatted: trace.toFixed(2).replace('.', ','),
      led: 'green',
      classification: 'trzezwy',
      statusLabel: 'Kierowca trzeźwy (poniżej progu 0,20‰)',
    };
  }
  let promile = 0.25;
  if (lvl < 30) {
    const ratio = (lvl - 10) / 19;
    promile = round2(clamp(0.21 + ratio * 0.16 + (Math.random() * 0.02 - 0.01), 0.2, 0.39));
  } else if (lvl < 55) {
    const ratio = (lvl - 30) / 24;
    promile = round2(clamp(0.42 + ratio * 0.6 + Math.random() * 0.04, 0.4, 1.08));
  } else {
    const ratio = (lvl - 55) / 45;
    promile = round2(clamp(1.15 + ratio * 1.55 + Math.random() * 0.08, 1.12, 2.8));
  }
  const isCrime = promile > 0.5;
  return {
    promile,
    formatted: promile.toFixed(2).replace('.', ','),
    led: 'red',
    classification: isCrime ? 'przestepstwo' : 'wykroczenie',
    statusLabel: isCrime
      ? 'Stan nietrzeźwości (art. 178a KK — >0,50‰)'
      : 'Stan po użyciu alkoholu (art. 87 KW — 0,20–0,50‰)',
  };
}

export function computeRetestAlcoSensorReading(
  firstPromile: number,
  intoxicationLevel: number
): {
  promile: number;
  formatted: string;
  led: 'green' | 'red';
  statusLabel: string;
} {
  // Natural 15-minute elimination (~0.02 - 0.04 promile) or slight absorption shift
  const delta = intoxicationLevel > 60 ? -0.02 : -0.03;
  const secondPromile = round2(Math.max(0, firstPromile + delta + (Math.random() * 0.01 - 0.005)));
  const led: 'green' | 'red' = secondPromile >= 0.2 ? 'red' : 'green';
  return {
    promile: secondPromile,
    formatted: secondPromile.toFixed(2).replace('.', ','),
    led,
    statusLabel:
      secondPromile > 0.5
        ? 'II pomiar po 15 min: wynik potwierdza stan nietrzeźwości'
        : secondPromile >= 0.2
          ? 'II pomiar po 15 min: wynik potwierdza stan po użyciu alkoholu'
          : 'II pomiar po 15 min: stężenie spadło poniżej progu 0,20‰',
  };
}

// ============================================================================
// 3. WIPEALYSER 8-PANEL DRUG TESTER (ONLY SPECIFIED SUBSTANCES)
// ============================================================================

const PSYCHOACTIVE_DRUG_TEST_PANELS: Partial<
  Record<PsychoactiveId, { panel: PoliceDrugSubstanceCode; windowMinutes: number; label: string }>
> = {
  // Amfetaminy (Amfetamina, MDMA)
  amfetamina: { panel: 'AMP', windowMinutes: 1440, label: 'Amfetamina' },
  mdma: { panel: 'AMP', windowMinutes: 1440, label: 'MDMA' },
  // Metamfetaminy (Metamfetamina)
  crystal_meth: { panel: 'MET', windowMinutes: 2160, label: 'Metamfetamina' },
  // THC (Marihuana, haszysz)
  marihuana: { panel: 'THC', windowMinutes: 720, label: 'Marihuana' },
  haszysz: { panel: 'THC', windowMinutes: 960, label: 'Haszysz' },
  // Kokaina (Kokaina i jej metabolity)
  kokaina: { panel: 'COC', windowMinutes: 720, label: 'Kokaina' },
  crack: { panel: 'COC', windowMinutes: 720, label: 'Kokaina (metabolity / crack)' },
  // Opiaty (Morfina i pochodne opium)
  morfina: { panel: 'OPI', windowMinutes: 1440, label: 'Morfina' },
  heroina: { panel: 'OPI', windowMinutes: 720, label: 'Heroina (pochodna opium)' },
  oksykodon: { panel: 'OPI', windowMinutes: 1440, label: 'Oksykodon (pochodna opium)' },
  // Benzodiazepiny (np. alprazolam)
  xanax: { panel: 'BZO', windowMinutes: 1440, label: 'Alprazolam (Xanax)' },
  diazepam: { panel: 'BZO', windowMinutes: 2880, label: 'Diazepam' },
  klonazepam: { panel: 'BZO', windowMinutes: 2160, label: 'Klonazepam' },
  // Ketamina
  ketamina: { panel: 'KET', windowMinutes: 720, label: 'Ketamina' },
  // Metadon
  metadon: { panel: 'MTD', windowMinutes: 2160, label: 'Metadon' },
};

const ALL_DRUG_PANEL_CODES: PoliceDrugSubstanceCode[] = [
  'AMP',
  'MET',
  'THC',
  'COC',
  'OPI',
  'BZO',
  'KET',
  'MTD',
];

function computeMinutesBetween(
  fromDate: string,
  fromMinutes: number,
  toDate: string,
  toMinutes: number
): number {
  const days = diffDaysISO(fromDate, toDate);
  return days * 1440 + Math.floor(toMinutes - fromMinutes);
}

function getLatestPsychoactiveUseMinutesAgo(
  save: SaveGame,
  psycho: ExtendedPsychoactiveState,
  substanceId: PsychoactiveId
): { minutesAgo: number | null; activeNow: boolean } {
  const sessions = (psycho.activeSessions || []).filter((s) => s.substanceId === substanceId);
  if (sessions.length > 0) {
    const nonRecovery = sessions.some((s) => s.currentPhase !== 'recovery');
    if (nonRecovery) {
      return { minutesAgo: 0, activeNow: true };
    }
    const minElapsed = Math.min(...sessions.map((s) => Math.max(0, s.elapsedMinutes)));
    return { minutesAgo: Math.floor(minElapsed), activeNow: true };
  }

  let bestMinutesAgo: number | null = null;
  for (const entry of psycho.usageHistory || []) {
    if (entry.substanceId !== substanceId) continue;
    const diff = computeMinutesBetween(
      entry.date,
      entry.timeMinutes,
      save.currentDate,
      save.currentTimeMinutes
    );
    if (diff >= 0 && (bestMinutesAgo === null || diff < bestMinutesAgo)) {
      bestMinutesAgo = diff;
    }
  }

  const stat = psycho.stats?.[substanceId];
  if (stat?.lastUsedDate) {
    const diff = computeMinutesBetween(
      stat.lastUsedDate,
      stat.lastUsedTimeMinutes || 0,
      save.currentDate,
      save.currentTimeMinutes
    );
    if (diff >= 0 && (bestMinutesAgo === null || diff < bestMinutesAgo)) {
      bestMinutesAgo = diff;
    }
  }

  return { minutesAgo: bestMinutesAgo, activeNow: false };
}

function formatAgoShortPL(minutesAgo: number): string {
  if (minutesAgo < 60) return `${Math.max(1, Math.round(minutesAgo))} min temu`;
  const h = Math.floor(minutesAgo / 60);
  const m = Math.round(minutesAgo % 60);
  return m > 0 ? `${h}h ${m}m temu` : `${h}h temu`;
}

export function evaluateWipeAlyserDrugTest(save: SaveGame): PoliceDrugTestRecord {
  const sub = save.substances ?? createInitialSubstanceState();
  const psycho = ensurePsychoactiveState(save);
  const hw = save.healthAndWelfare;
  const timeLabel = formatTimeMinutesClock(save.currentTimeMinutes);

  const results: Record<PoliceDrugSubstanceCode, PoliceDrugStripOutcome> = {
    AMP: 'NEG',
    MET: 'NEG',
    THC: 'NEG',
    COC: 'NEG',
    OPI: 'NEG',
    BZO: 'NEG',
    KET: 'NEG',
    MTD: 'NEG',
  };
  const notes: string[] = [];

  // 1. Check ONLY the 8 police-detectable drug groups (active sessions + per-substance windows)
  for (const id of Object.keys(PSYCHOACTIVE_DRUG_TEST_PANELS) as PsychoactiveId[]) {
    const spec = PSYCHOACTIVE_DRUG_TEST_PANELS[id];
    if (!spec) continue;
    const check = getLatestPsychoactiveUseMinutesAgo(save, psycho, id);
    if (check.minutesAgo === null) continue;
    if (check.activeNow || check.minutesAgo <= spec.windowMinutes) {
      results[spec.panel] = 'POS';
      const detail = check.activeNow
        ? 'aktywna faza w organizmie'
        : `ślady (${formatAgoShortPL(check.minutesAgo)})`;
      notes.push(`Wykryto ${spec.label} [${spec.panel}] — ${detail}.`);
    }
  }

  // 2. Legacy cannabis -> THC (active or recent within 7h)
  if (
    results.THC !== 'POS' &&
    (sub.cannabisPhaseMinutesLeft > 0 || (sub.cannabisLastDoseMinutesAgo ?? 999999) <= 420)
  ) {
    results.THC = 'POS';
    notes.push('Wykryto obecność metabolitów THC (susz konopny).');
  }

  // 3. Legacy white powder -> Stimulant panel (COC / AMP / MET based on active phase or recent usage)
  if (
    sub.powderPhaseMinutesLeft > 0 ||
    sub.powderComedownMinutesLeft > 0 ||
    (sub.powderLastDoseMinutesAgo ?? 999999) <= 480
  ) {
    results.COC = 'POS';
    if (sub.powderTotalGramsUsed >= 2) {
      results.AMP = 'POS';
    }
    if (sub.powderRecentSessionGrams >= 1.2) {
      results.MET = 'POS';
    }
    notes.push('Wykryto obecność stymulantów z grupy kokainy / amfetaminy.');
  }

  // 4. Prescription / pharmacy medications cross-reactivity
  const usedToday = new Set<string>(
    hw?.dailyMedicationDoses?.date === save.currentDate
      ? Object.entries(hw.dailyMedicationDoses.counts || {})
          .filter(([, count]) => Number(count) > 0)
          .map(([medId]) => medId)
      : []
  );
  for (const eff of hw?.activeMedicationEffects || []) {
    usedToday.add(eff.medicationId);
  }
  if (usedToday.has('med_xanax_sr_rx')) {
    results.BZO = 'POS';
    notes.push('Reakcja BZO (Alprazolam / lek uspokajający na receptę).');
  }
  if (usedToday.has('med_nasen_rx') || usedToday.has('med_zolpic_forte_rx')) {
    if (results.BZO === 'NEG' && Math.random() < 0.35) {
      results.BZO = 'INVALID';
      notes.push('Niejednoznaczna kreska BZO po lekach nasennych (zalecana weryfikacja laboratoryjna).');
    }
  }
  if ((usedToday.has('med_gripex_hot') || usedToday.has('med_theraflu_extragrip')) && results.AMP === 'NEG') {
    if (Math.random() < 0.14) {
      results.AMP = 'INVALID';
      notes.push('Śladowe zakłócenie paska AMP po lekach na przeziębienie (wynik nierozstrzygnięty).');
    }
  }
  if (usedToday.has('med_nimesil_rx') && results.OPI === 'NEG' && Math.random() < 0.08) {
    results.OPI = 'INVALID';
    notes.push('Błąd odczytu paska OPI (wymagane powtórzenie lub badanie krwi).');
  }

  // 5. Rare test strip invalid noise if all negative (~6%)
  const values = Object.values(results);
  if (!values.includes('POS') && !values.includes('INVALID') && Math.random() < 0.06) {
    results.THC = 'INVALID';
    notes.push('Próbka śliny zbyt sucha — wynik paska testowego nieważny (INVALID).');
  }

  const finalVals = Object.values(results);
  const overallOutcome: PoliceDrugStripOutcome = finalVals.includes('POS')
    ? 'POS'
    : finalVals.includes('INVALID')
      ? 'INVALID'
      : 'NEG';

  if (overallOutcome === 'NEG') {
    notes.push(
      `Wszystkie 8 paneli (${ALL_DRUG_PANEL_CODES.join(', ')}) z czytelną kreską kontrolną C — wynik ujemny.`
    );
  }

  return {
    timeLabel,
    results,
    overallOutcome,
    notes,
  };
}

export interface DrugTestGroundsResult {
  required: boolean;
  reasons: string[];
  headline: string;
}

/**
 * WipeAlyser drug tester is ONLY justified during a police stop when there is a real,
 * observable behavioral or physical reason (high stress/nervousness, extreme speed,
 * erratic driving/weird behavior, deceptive bluff, failed escape, or overt impairment symptoms).
 * Merely carrying substances or mild unseen usage must NEVER trigger a drug test on its own.
 */
export function evaluateDrugTestGrounds(
  save: SaveGame,
  params: {
    stopReason: string;
    speedKmh: number;
    speedLimitKmh: number;
    inBuiltUpArea: boolean;
    attitude: 'calm' | 'explain' | 'hostile' | 'escape';
    documentAction: string;
    erraticDriving?: boolean;
    initialEscapeFailed?: boolean;
  }
): DrugTestGroundsResult {
  const reasons: string[] = [];
  const sub = save.substances ?? createInitialSubstanceState();
  const stressPct = Math.round(save.stress || 0);
  const overSpeed = Math.max(0, params.speedKmh - params.speedLimitKmh);

  if (stressPct >= 60) {
    reasons.push('Kierowca jest silnie zestresowany i wyraźnie zdenerwowany (drżące dłonie / napięcie)');
  }
  if (params.attitude === 'hostile') {
    reasons.push('Nerwowe, agresywne lub pobudzone zachowanie kierowcy podczas rozmowy z patrolem');
  }
  if (
    params.speedKmh >= 135 ||
    overSpeed >= 50 ||
    (params.inBuiltUpArea && params.speedKmh >= 105)
  ) {
    reasons.push(
      `Ekstremalnie szybka i ryzykowna jazda (${params.speedKmh} km/h przy limicie ${params.speedLimitKmh} km/h)`
    );
  }
  if (params.erraticDriving) {
    reasons.push('Dziwny, niestabilny tor jazdy (zygzakowanie, zjazd na pobocze lub kolizja)');
  }
  if (params.initialEscapeFailed) {
    reasons.push('Próba ucieczki przed patrolem i skrajnie nerwowe zachowanie');
  }
  if (params.documentAction === 'bluff') {
    reasons.push('Niespójne tłumaczenia i próba wprowadzenia patrolu w błąd');
  }
  if (params.stopReason === 'drug_dui') {
    reasons.push('Bezpośrednia obserwacja nienaturalnego zachowania na drodze');
  }
  if (save.equippedGear?.balaclavaId) {
    reasons.push('Prowadzenie pojazdu w kominiarce — wysoce podejrzane zachowanie');
  }

  // Active new psychoactive substances & live vitals impairment symptoms
  const psycho = save.psychoactive;
  const activeSessions = (psycho?.activeSessions || []).filter((s) => s.currentPhase !== 'recovery');
  if (activeSessions.length > 0) {
    const hasOpioid = activeSessions.some((s) => PSYCHOACTIVE_CATALOG[s.substanceId]?.isOpioid);
    const hasPsychedelic = activeSessions.some(
      (s) =>
        PSYCHOACTIVE_CATALOG[s.substanceId]?.isPsychedelic ||
        s.substanceId === 'salvia'
    );
    const hasStimulant = activeSessions.some((s) => PSYCHOACTIVE_CATALOG[s.substanceId]?.isStimulant);
    const hasDepressant = activeSessions.some(
      (s) =>
        PSYCHOACTIVE_CATALOG[s.substanceId]?.isBenzo ||
        PSYCHOACTIVE_CATALOG[s.substanceId]?.isDepressant
    );
    const hasCannabinoid = activeSessions.some(
      (s) => s.substanceId === 'marihuana' || s.substanceId === 'haszysz'
    );
    const hasComedown = activeSessions.some((s) => s.currentPhase === 'comedown');

    if (hasOpioid) {
      reasons.push('Zwężone (szpilkowate) źrenice, silna senność i wyraźnie spowolnione reakcje');
    }
    if (hasPsychedelic) {
      reasons.push('Dezorientacja, rozszerzone źrenice i zaburzenia kontaktu z rzeczywistością');
    }
    if (hasStimulant) {
      reasons.push('Widoczne silne pobudzenie ruchowe, rozszerzone źrenice, potliwość i słowotok');
    }
    if (hasDepressant) {
      reasons.push('Niewyraźna mowa, zaburzenia koordynacji, senność i spowolniony refleks');
    }
    if (hasCannabinoid) {
      reasons.push('Wyraźnie przekrwione spojówki oraz nienaturalnie spowolnione reakcje');
    }
    if (hasComedown && reasons.length === 0) {
      reasons.push('Nienaturalne rozbicie, zjazd psychofizyczny i dziwne reakcje');
    }

    const vitals = computeLiveHealthVitals(save);
    if (vitals.drivingImpairmentPct >= 35 && !reasons.some((r) => r.includes('koordynacji'))) {
      reasons.push(`Wyraźne upośledzenie psychofizyczne i reakcji (wskaźnik zaburzeń ${vitals.drivingImpairmentPct}%)`);
    }
  } else {
    const amphDyn = computeAmphetamineDynamicIntensity(sub);
    const cannDyn = computeCannabisDynamicIntensity(sub);
    if (sub.powderOverdoseActive || amphDyn.intensity >= 0.55) {
      reasons.push('Widoczne silne pobudzenie ruchowe, rozszerzone źrenice i słowotok');
    } else if (amphDyn.intensity <= -0.35) {
      reasons.push('Nienaturalne rozbicie, zjazd psychofizyczny i dziwne reakcje');
    } else if (cannDyn.intensity >= 0.58) {
      reasons.push('Wyraźnie przekrwione spojówki oraz nienaturalnie spowolnione reakcje');
    }
  }

  return {
    required: reasons.length > 0,
    reasons,
    headline: reasons[0] ?? 'Brak przesłanek do wykonania testu narkotykowego',
  };
}

// ============================================================================
// 4. POLISH NUMBER TO WORDS & MANDAT KARNY ISSUANCE / REFUSAL TO COURT
// ============================================================================

export function amountToPolishWords(amount: number): string {
  const n = Math.max(0, Math.round(amount));
  if (n === 0) return 'zero złotych 00/100';

  const units = ['', 'jeden', 'dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem', 'osiem', 'dziewięć'];
  const teens = [
    'dziesięć',
    'jedenaście',
    'dwanaście',
    'trzynaście',
    'czternaście',
    'piętnaście',
    'szesnaście',
    'siedemnaście',
    'osiemnaście',
    'dziewiętnaście',
  ];
  const tens = [
    '',
    'dziesięć',
    'dwadzieścia',
    'trzydzieści',
    'czterdzieści',
    'pięćdziesiąt',
    'sześćdziesiąt',
    'siedemdziesiąt',
    'osiemdziesiąt',
    'dziewięćdziesiąt',
  ];
  const hundreds = [
    '',
    'sto',
    'dwieście',
    'trzysta',
    'czterysta',
    'pięćset',
    'sześćset',
    'siedemset',
    'osiemset',
    'dziewięćset',
  ];

  const convertHundreds = (num: number): string => {
    const h = Math.floor(num / 100);
    const t = Math.floor((num % 100) / 10);
    const u = num % 10;
    const parts: string[] = [];
    if (h > 0) parts.push(hundreds[h]);
    if (t === 1) {
      parts.push(teens[u]);
    } else {
      if (t > 1) parts.push(tens[t]);
      if (u > 0) parts.push(units[u]);
    }
    return parts.join(' ');
  };

  const th = Math.floor(n / 1000);
  const rest = n % 1000;
  const parts: string[] = [];

  if (th > 0) {
    if (th === 1) {
      parts.push('jeden tysiąc');
    } else {
      const thMod100 = th % 100;
      const thMod10 = th % 10;
      const wordTh =
        thMod10 >= 2 && thMod10 <= 4 && !(thMod100 >= 12 && thMod100 <= 14) ? 'tysiące' : 'tysięcy';
      parts.push(`${convertHundreds(th)} ${wordTh}`);
    }
  }
  if (rest > 0) {
    parts.push(convertHundreds(rest));
  }

  const nMod100 = n % 100;
  const nMod10 = n % 10;
  const zlotychWord =
    n === 1
      ? 'złoty'
      : nMod10 >= 2 && nMod10 <= 4 && !(nMod100 >= 12 && nMod100 <= 14)
        ? 'złote'
        : 'złotych';

  return `${parts.join(' ').trim()} ${zlotychWord} 00/100`;
}

export interface IssueGraphicalMandatInput {
  offenseKey: string;
  carId: string;
  carBrandModel: string;
  carData: string;
  plateNumber: string;
  offenseDescription: string;
  location: string;
  amountPln: number;
  penaltyPoints: number;
  officerName: string;
  paymentType: 'kredytowany' | 'gotówkowy';
  cashOrBankSource?: 'cash' | 'bank';
  radar?: PoliceRadarEvidence;
  breathTests?: PoliceBreathTestRecord[];
  drugTest?: PoliceDrugTestRecord;
}

export function normalizeMandatReason(description: string): string {
  return description
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function deduplicateMandatOffenses(
  offenses: BundledMandatOffenseInput[]
): BundledMandatOffenseInput[] {
  const seenKeys = new Set<string>();
  const seenReasons = new Set<string>();
  const result: BundledMandatOffenseInput[] = [];

  for (const off of offenses) {
    const cleanKey = (off.offenseKey || '').trim();
    const cleanReason = normalizeMandatReason(off.offenseDescription || '');
    if (cleanKey && seenKeys.has(cleanKey)) continue;
    if (cleanReason && seenReasons.has(cleanReason)) continue;
    if (cleanKey) seenKeys.add(cleanKey);
    if (cleanReason) seenReasons.add(cleanReason);
    result.push(off);
  }

  return result;
}

export function issueGraphicalMandat(
  state: SaveGame,
  input: IssueGraphicalMandatInput
): {
  nextState: SaveGame;
  mandat: IssuedMandatDocument;
  alreadyIssued: boolean;
  error?: string;
} {
  const ps = getPoliceSystemState(state);
  const timeLabel = formatTimeMinutesClock(state.currentTimeMinutes);
  const normalizedReason = normalizeMandatReason(input.offenseDescription || '');

  // Deduplication: do not issue multiple tickets for the same offense key or same offense reason in the same control/minute
  const existing = ps.issuedMandaty.find(
    (m) =>
      m.offenseKey === input.offenseKey ||
      (normalizedReason.length > 0 &&
        m.issuedDate === state.currentDate &&
        m.issuedTime === timeLabel &&
        m.plateNumber === input.plateNumber &&
        normalizeMandatReason(m.offenseDescription) === normalizedReason)
  );
  if (existing) {
    return {
      nextState: state,
      mandat: existing,
      alreadyIssued: true,
    };
  }

  const amountPln = Math.max(50, Math.round(input.amountPln));
  const penaltyPoints = Math.max(0, Math.round(input.penaltyPoints));
  const housing = getAdulthoodHousingState(state);
  const series = 'PL';
  const serialNum = String(1000000 + Math.floor(Math.random() * 8999999));
  const fullNumber = `${series} ${serialNum}`;
  const fineId = pUid('fine');

  // Parse rank from officerName if prefixed
  const parts = input.officerName.split(' ');
  const officerRank = parts.length > 2 ? parts.slice(0, parts.length - 2).join(' ') : 'WRD Policja';
  const officerBadge = `WRD-${1020 + ((serialNum.charCodeAt(0) + serialNum.charCodeAt(1)) % 890)}`;

  let next = state;
  let paidImmediately = false;
  let paidMethod: 'bank' | 'cash' | undefined;
  let paymentInfo = 'Mandat kredytowany — płatność w terminie 7/14 dni w mObywatel lub na Komendzie Policji';

  if (input.paymentType === 'gotówkowy') {
    const source = input.cashOrBankSource ?? 'cash';
    if (source === 'cash') {
      if ((state.cashBalance || 0) >= amountPln) {
        next = { ...next, cashBalance: round2((state.cashBalance || 0) - amountPln) };
        paidImmediately = true;
        paidMethod = 'cash';
        paymentInfo = `Mandat gotówkowy — opłacono na miejscu gotówką (${formatPLN(amountPln)})`;
      } else {
        // Fallback to kredytowany if player lacks cash at hand
        paymentInfo = 'Brak wystarczającej gotówki — wystawiono jako mandat kredytowany (14 dni)';
      }
    } else {
      const bankBal = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
      if (bankBal >= amountPln) {
        next = appendBankDebitLocal(next, `Mandat karny ${fullNumber}`, 'Komenda Miejska Policji / Urząd Skarbowy', amountPln);
        paidImmediately = true;
        paidMethod = 'bank';
        paymentInfo = `Mandat opłacony kartą / terminalem POS w radiowozie (${formatPLN(amountPln)})`;
      } else {
        paymentInfo = 'Brak środków na karcie — wystawiono jako mandat kredytowany (14 dni)';
      }
    }
  }

  const effectivePaymentType: 'kredytowany' | 'gotówkowy' = paidImmediately ? 'gotówkowy' : 'kredytowany';

  const mandat: IssuedMandatDocument = {
    id: pUid('mnd'),
    offenseKey: input.offenseKey,
    series,
    number: serialNum,
    issuedDate: state.currentDate,
    issuedTime: timeLabel,
    playerName: state.playerName,
    pesel: state.pesel || '00000000000',
    address: housing.currentAddress || 'ul. Główna 12, Warszawa',
    vehicleData: input.carData || 'Samochód osobowy Kat. B',
    vehicleBrandModel: input.carBrandModel,
    plateNumber: input.plateNumber || 'WA 00000',
    offenseDescription: input.offenseDescription,
    location: input.location,
    amountPln,
    amountWords: amountToPolishWords(amountPln),
    penaltyPoints,
    paymentType: effectivePaymentType,
    paymentInfo,
    officerName: input.officerName,
    officerRank,
    officerBadge,
    status: 'PRZYJĘTY',
    savedToDocuments: false,
    linkedFineId: fineId,
  };

  const courtFine: CourtFine = {
    id: fineId,
    reason: `${input.offenseDescription} (${input.carBrandModel} · ${input.plateNumber})`,
    amount: amountPln,
    issuedDate: state.currentDate,
    dueDate: addDaysISO(state.currentDate, 14),
    paid: paidImmediately,
    paidDate: paidImmediately ? state.currentDate : undefined,
    paymentMethod: paidMethod,
    authority: `Policja · ${input.officerName}`,
    ticketNumber: fullNumber,
    penaltyPoints,
    location: input.location,
  };

  const prevLegal = next.legal;
  const nextFines = [courtFine, ...(prevLegal.courtFines || [])];
  const nextTotalPoints = nextFines.reduce((s, f) => s + (f.penaltyPoints || 0), 0);

  // If player exceeds 24 penalty points -> administrative suspension for 3 months
  const shouldSuspendForPoints = nextTotalPoints >= 24 && Boolean(next.hasDrivingLicense);
  const nextSuspensionUntil = shouldSuspendForPoints
    ? addDaysISO(state.currentDate, 90)
    : prevLegal.licenseSuspensionUntilDate;

  const updatedLegalBase: LegalState = {
    ...prevLegal,
    courtFines: nextFines,
    licenseSuspensionUntilDate: nextSuspensionUntil,
    licenseSuspensionReason: shouldSuspendForPoints
      ? `Przekroczenie limitu 24 punktów karnych (${nextTotalPoints} pkt)`
      : prevLegal.licenseSuspensionReason,
    lastLegalNotice: {
      id: pUid('ln'),
      date: state.currentDate,
      tone: paidImmediately ? 'info' : 'warning',
      text: shouldSuspendForPoints
        ? `🚨 MANDAT ${fullNumber}: ${formatPLN(amountPln)} (+${penaltyPoints} pkt). Łącznie ${nextTotalPoints}/24 pkt — zatrzymano prawo jazdy!`
        : `📄 Przyjęto mandat ${fullNumber}: ${formatPLN(amountPln)}${penaltyPoints > 0 ? ` (+${penaltyPoints} pkt karnych)` : ''}.`,
    },
  };

  const controlEntry: PoliceControlHistoryEntry = {
    id: pUid('pctrl'),
    offenseKey: input.offenseKey,
    date: state.currentDate,
    timeLabel,
    locationLabel: input.location,
    officerName: input.officerName,
    carLabel: input.carBrandModel,
    plateNumber: input.plateNumber,
    reason: input.offenseDescription,
    radar: input.radar,
    breathTests: input.breathTests || [],
    drugTest: input.drugTest,
    mandatId: mandat.id,
    resolution: 'mandat_accepted',
    summaryText: `Przyjęto mandat ${fullNumber} (${formatPLN(amountPln)}, +${penaltyPoints} pkt).`,
  };

  const logEntry: DrivingControlLogEntry = {
    id: pUid('ctrl'),
    date: state.currentDate,
    reason: input.radar ? 'speeding' : 'no_lights',
    carLabel: input.carBrandModel,
    speedKmh: input.radar?.measuredSpeedKmh ?? 50,
    fineAmount: amountPln,
    towed: false,
    sentToCourt: false,
  };

  const stationLog: PoliceStationInterventionLog = {
    id: pUid('slog'),
    date: state.currentDate,
    timeLabel,
    roomId: 'officers_office',
    category: 'dokumentacja',
    title: `Wystawiono mandat karny ${fullNumber}`,
    details: `${input.offenseDescription} · ${formatPLN(amountPln)} (+${penaltyPoints} pkt) · ${effectivePaymentType.toUpperCase()}.`,
    officerName: input.officerName,
  };

  next = {
    ...next,
    hasDrivingLicense: shouldSuspendForPoints ? false : next.hasDrivingLicense,
    drivingControlHistory: [logEntry, ...(next.drivingControlHistory || [])].slice(0, 60),
    legal: {
      ...updatedLegalBase,
      status: deriveLocalLegalStatus(updatedLegalBase, state.currentDate),
    },
    policeSystem: {
      ...ps,
      issuedMandaty: [mandat, ...ps.issuedMandaty].slice(0, 80),
      controlHistory: [controlEntry, ...ps.controlHistory].slice(0, 80),
      stationLogs: [stationLog, ...ps.stationLogs].slice(0, 100),
      commander: {
        ...ps.commander,
        stats: {
          ...ps.commander.stats,
          stopsCount: ps.commander.stats.stopsCount + 1,
          ticketsIssued: ps.commander.stats.ticketsIssued + 1,
        },
      },
    },
  };

  next = appendLifeEventLocal(next, {
    title: `Mandat karny ${fullNumber} (${formatPLN(amountPln)})`,
    description: `${input.offenseDescription} · ${input.location} · ${paymentInfo}.`,
    tone: 'warning',
    amount: paidImmediately ? -amountPln : undefined,
  });

  return {
    nextState: next,
    mandat,
    alreadyIssued: false,
  };
}

export function saveMandatToDocuments(
  state: SaveGame,
  mandatId: string
): { nextState: SaveGame; saved: boolean; message: string } {
  const ps = getPoliceSystemState(state);
  const exists = ps.issuedMandaty.some((m) => m.id === mandatId);
  if (!exists) {
    return { nextState: state, saved: false, message: 'Nie znaleziono dokumentu mandatu.' };
  }

  const target = ps.issuedMandaty.find((m) => m.id === mandatId)!;
  const updated = ps.issuedMandaty.map((m) => (m.id === mandatId ? { ...m, savedToDocuments: true } : m));

  let next: SaveGame = {
    ...state,
    policeSystem: {
      ...ps,
      issuedMandaty: updated,
    },
  };
  if (!target.savedToDocuments) {
    next = appendLifeEventLocal(next, {
      title: `Zapisano mandat ${target.series} ${target.number} w dokumentach`,
      description: `Dokument mandatu karnego (${formatPLN(target.amountPln)}) został zarchiwizowany w teczce dokumentów postaci i mObywatel.`,
      tone: 'neutral',
    });
  }
  return {
    nextState: next,
    saved: true,
    message: `Zapisano mandat ${target.series} ${target.number} w dokumentach postaci.`,
  };
}

export function refuseMandatToCourt(
  state: SaveGame,
  input: {
    offenseKey: string;
    carBrandModel: string;
    plateNumber: string;
    offenseDescription: string;
    location: string;
    proposedAmountPln: number;
    penaltyPoints: number;
    officerName: string;
    playerStatement: string;
    radar?: PoliceRadarEvidence;
    breathTests?: PoliceBreathTestRecord[];
    drugTest?: PoliceDrugTestRecord;
  }
): { nextState: SaveGame; courtCase: CourtCaseRecord } {
  const ps = getPoliceSystemState(state);
  const timeLabel = formatTimeMinutesClock(state.currentTimeMinutes);
  const caseNumber = `II W ${100 + Math.floor(Math.random() * 899)}/${state.currentDate.slice(2, 4)}`;

  const evidenceItems: string[] = [
    `Notatka urzędowa funkcjonariusza (${input.officerName}) z miejsca kontroli: ${input.location}`,
  ];
  if (input.radar) {
    evidenceItems.push(
      `Pomiar ręcznym radarem: ${input.radar.measuredSpeedKmh} km/h przy limicie ${input.radar.limitKmh} km/h (${input.radar.photos.length} zdj.)`
    );
  }
  if (input.breathTests && input.breathTests.length > 0) {
    evidenceItems.push(
      `Pomiary alkomatem iBlow: ${input.breathTests.map((b) => `#${b.measurementNumber}: ${b.formatted}‰ (${b.timeLabel})`).join(', ')}`
    );
  }
  if (input.drugTest) {
    const posKeys = (Object.keys(input.drugTest.results) as PoliceDrugSubstanceCode[]).filter(
      (k) => input.drugTest!.results[k] === 'POS'
    );
    evidenceItems.push(
      `Test śliny WipeAlyser: wynik ${input.drugTest.overallOutcome}${posKeys.length ? ` (${posKeys.join(', ')})` : ''}`
    );
  }

  const allPhotosUnreadable =
    Boolean(input.radar?.photos.length) && input.radar!.photos.every((p) => p.unreadable);

  const courtCase: CourtCaseRecord = {
    id: pUid('case'),
    caseNumber,
    charges: [
      `Wniosek o ukaranie za odmowę przyjęcia mandatu: ${input.offenseDescription}`,
    ],
    summary: `Kierujący pojazdem ${input.carBrandModel} (${input.plateNumber}) odmówił przyjęcia mandatu karnego (${formatPLN(input.proposedAmountPln)}) w rejonie ${input.location}. Wyjaśnienia obwinionego: „${input.playerStatement || 'Odmawiam przyjęcia mandatu i wnoszę o rozpoznanie sprawy przez Sąd.'}”`,
    evidenceItems,
    evidenceStrength: allPhotosUnreadable ? 'weak' : 'strong',
    severity:
      input.breathTests?.some((b) => b.promile >= 0.2) || input.drugTest?.overallOutcome === 'POS'
        ? 'dui'
        : 'no_license',
    filedDate: state.currentDate,
    basePrisonDays: 0,
    baseFineAmount: Math.max(200, Math.round(input.proposedAmountPln)),
    lawyerHired: false,
    status: 'awaiting_plea',
    ownVersionText: input.playerStatement || undefined,
    policeEvidencePhotos: input.radar?.photos,
    policeBreathReadings: input.breathTests?.map((b) => `${b.formatted}‰ (${b.timeLabel})`),
    policeDrugSummary: input.drugTest
      ? `${input.drugTest.overallOutcome}: ${(Object.keys(input.drugTest.results) as PoliceDrugSubstanceCode[])
          .map((k) => `${k}=${input.drugTest!.results[k]}`)
          .join(', ')}`
      : undefined,
    policeOffenseKey: input.offenseKey,
  };

  const controlEntry: PoliceControlHistoryEntry = {
    id: pUid('pctrl'),
    offenseKey: input.offenseKey,
    date: state.currentDate,
    timeLabel,
    locationLabel: input.location,
    officerName: input.officerName,
    carLabel: input.carBrandModel,
    plateNumber: input.plateNumber,
    reason: input.offenseDescription,
    radar: input.radar,
    breathTests: input.breathTests || [],
    drugTest: input.drugTest,
    courtCaseId: courtCase.id,
    resolution: 'mandat_refused_court',
    summaryText: `Odmowa mandatu (${formatPLN(input.proposedAmountPln)}) — skierowano wniosek do sądu mSĄD (${caseNumber}).`,
  };

  const stationLog: PoliceStationInterventionLog = {
    id: pUid('slog'),
    date: state.currentDate,
    timeLabel,
    roomId: 'officers_office',
    category: 'dokumentacja',
    title: `Wniosek o ukaranie do mSĄD (${caseNumber})`,
    details: `Odmowa przyjęcia mandatu na miejscu. Zabezpieczono zdjęcia radarowe, wyniki urządzeń oraz wyjaśnienia strony.`,
    officerName: input.officerName,
  };

  const prevLegal = state.legal;
  const updatedLegalBase: LegalState = {
    ...prevLegal,
    pendingCourtCases: [courtCase, ...(prevLegal.pendingCourtCases || [])],
    lastLegalNotice: {
      id: pUid('ln'),
      date: state.currentDate,
      tone: 'warning',
      text: `⚖️ Odmówiłeś przyjęcia mandatu — sprawa ${caseNumber} wraz z dowodami trafiła do sądu mSĄD!`,
    },
  };

  let next: SaveGame = {
    ...state,
    legal: {
      ...updatedLegalBase,
      status: deriveLocalLegalStatus(updatedLegalBase, state.currentDate),
    },
    policeSystem: {
      ...ps,
      controlHistory: [controlEntry, ...ps.controlHistory].slice(0, 80),
      stationLogs: [stationLog, ...ps.stationLogs].slice(0, 100),
      commander: {
        ...ps.commander,
        stats: {
          ...ps.commander.stats,
          stopsCount: ps.commander.stats.stopsCount + 1,
        },
      },
    },
  };

  next = appendLifeEventLocal(next, {
    title: `Odmowa mandatu — sprawa w sądzie mSĄD (${caseNumber})`,
    description: `Sprawa o wykroczenie (${input.offenseDescription}) przekazana do sądu wraz z materiałem dowodowym.`,
    tone: 'warning',
  });

  return { nextState: next, courtCase };
}

export interface BundledMandatOffenseInput {
  offenseKey: string;
  offenseDescription: string;
  amountPln: number;
  penaltyPoints: number;
  category?: 'speeding' | 'no_lights' | 'no_license' | 'no_ac' | 'drift_dangerous' | 'collision_accident' | 'tech_admin';
}

export interface PoliceAdministrativeSanctionsInput {
  detainRegistration?: boolean;
  detainRegistrationReason?: string;
  seizeLicense?: boolean;
  seizeLicenseReason?: string;
  prohibitDriving?: boolean;
  prohibitDrivingReason?: string;
  impoundVehicle?: boolean;
  impoundReason?: string;
  techCheckFailed?: boolean;
}

export function issueMultipleGraphicalMandaty(
  state: SaveGame,
  input: {
    baseOffenseKey: string;
    carId: string;
    carBrandModel: string;
    carData: string;
    plateNumber: string;
    location: string;
    officerName: string;
    paymentType: 'kredytowany' | 'gotówkowy';
    cashOrBankSource?: 'cash' | 'bank';
    offenses: BundledMandatOffenseInput[];
    radar?: PoliceRadarEvidence;
    breathTests?: PoliceBreathTestRecord[];
    drugTest?: PoliceDrugTestRecord;
    sanctions?: PoliceAdministrativeSanctionsInput;
  }
): {
  nextState: SaveGame;
  mandaty: IssuedMandatDocument[];
  totalAmountPln: number;
  totalPointsAdded: number;
  totalPointsAfter: number;
  licenseSuspendedByPoints: boolean;
} {
  let working = state;
  const issuedList: IssuedMandatDocument[] = [];
  let totalAmountPln = 0;
  let totalPointsAdded = 0;
  const uniqueOffenses = deduplicateMandatOffenses(input.offenses);

  // Issue each distinct offense ticket once so the player never receives duplicate mandaty for the same reason
  for (let i = 0; i < uniqueOffenses.length; i++) {
    const off = uniqueOffenses[i];
    const single = issueGraphicalMandat(working, {
      offenseKey: off.offenseKey,
      carId: input.carId,
      carBrandModel: input.carBrandModel,
      carData: input.carData,
      plateNumber: input.plateNumber,
      offenseDescription: off.offenseDescription,
      location: input.location,
      amountPln: off.amountPln,
      penaltyPoints: off.penaltyPoints,
      officerName: input.officerName,
      paymentType: input.paymentType,
      cashOrBankSource: input.cashOrBankSource,
      radar: i === 0 ? input.radar : undefined,
      breathTests: i === 0 ? input.breathTests : undefined,
      drugTest: i === 0 ? input.drugTest : undefined,
    });
    working = single.nextState;
    if (!single.alreadyIssued) {
      issuedList.push(single.mandat);
      totalAmountPln += single.mandat.amountPln;
      totalPointsAdded += single.mandat.penaltyPoints;
    }
  }

  // Apply administrative sanctions (registration detention, license seizure, driving prohibition)
  const sanctions = input.sanctions;
  if (sanctions?.detainRegistration || sanctions?.prohibitDriving) {
    working = {
      ...working,
      ownedCars: (working.ownedCars || []).map((c) =>
        c.id === input.carId
          ? {
              ...c,
              registrationDetained: sanctions.detainRegistration ? true : c.registrationDetained,
              registrationDetainedReason: sanctions.detainRegistration
                ? sanctions.detainRegistrationReason || 'Niesprawność techniczna / zagrożenie w ruchu'
                : c.registrationDetainedReason,
              registrationDetainedDate: sanctions.detainRegistration
                ? working.currentDate
                : c.registrationDetainedDate,
              drivingProhibited: sanctions.prohibitDriving ? true : c.drivingProhibited,
              drivingProhibitedReason: sanctions.prohibitDriving
                ? sanctions.prohibitDrivingReason || 'Zakaz dalszej jazdy wydany przez patrol WRD'
                : c.drivingProhibitedReason,
            }
          : c
      ),
    };
  }

  if (sanctions?.seizeLicense && working.hasDrivingLicense) {
    const prevLegal = working.legal;
    working = {
      ...working,
      hasDrivingLicense: false,
      legal: {
        ...prevLegal,
        licenseSuspensionUntilDate: addDaysISO(working.currentDate, 90),
        licenseSuspensionReason:
          sanctions.seizeLicenseReason || 'Zatrzymanie prawa jazdy przez patrol WRD podczas kontroli',
      },
    };
  }

  const totalPointsAfter = (working.legal.courtFines || []).reduce(
    (sum, f) => sum + (f.penaltyPoints || 0),
    0
  );
  const licenseSuspendedByPoints = Boolean(state.hasDrivingLicense) && !working.hasDrivingLicense;

  // Update the top PoliceControlHistoryEntry with bundle/sanction summary if multiple tickets or sanctions applied
  const psNow = getPoliceSystemState(working);
  if (psNow.controlHistory.length > 0 && (issuedList.length > 1 || sanctions)) {
    const [latest, ...restHistory] = psNow.controlHistory;
    const sanctionTags: string[] = [];
    if (sanctions?.detainRegistration) sanctionTags.push('zatrzymano dowód rej.');
    if (sanctions?.seizeLicense || licenseSuspendedByPoints) sanctionTags.push('zatrzymano prawo jazdy');
    if (sanctions?.prohibitDriving) sanctionTags.push('zakaz dalszej jazdy');
    if (sanctions?.impoundVehicle) sanctionTags.push('parking policyjny');

    working = {
      ...working,
      policeSystem: {
        ...psNow,
        controlHistory: [
          {
            ...latest,
            reason:
              issuedList.length > 1
                ? `${issuedList.length} wykroczenia podczas kontroli (${issuedList.map((m) => m.offenseDescription).join('; ')})`
                : latest.reason,
            additionalMandatIds: issuedList.slice(1).map((m) => m.id),
            totalFinePln: totalAmountPln,
            totalPoints: totalPointsAdded,
            registrationDetained: Boolean(sanctions?.detainRegistration),
            licenseSeized: Boolean(sanctions?.seizeLicense || licenseSuspendedByPoints),
            vehicleImpounded: Boolean(sanctions?.impoundVehicle),
            drivingProhibited: Boolean(sanctions?.prohibitDriving),
            techCheckFailed: Boolean(sanctions?.techCheckFailed),
            summaryText: `Wystawiono ${issuedList.length} mandat(y) łącznie na ${formatPLN(totalAmountPln)} (+${totalPointsAdded} pkt)${sanctionTags.length > 0 ? ` · ${sanctionTags.join(', ')}` : ''}.`,
          },
          ...restHistory,
        ],
      },
    };
  }

  return {
    nextState: working,
    mandaty: issuedList,
    totalAmountPln,
    totalPointsAdded,
    totalPointsAfter,
    licenseSuspendedByPoints,
  };
}

export function refuseMultipleMandatyToCourt(
  state: SaveGame,
  input: {
    offenseKey: string;
    carId: string;
    carBrandModel: string;
    plateNumber: string;
    location: string;
    offenses: BundledMandatOffenseInput[];
    officerName: string;
    playerStatement: string;
    radar?: PoliceRadarEvidence;
    breathTests?: PoliceBreathTestRecord[];
    drugTest?: PoliceDrugTestRecord;
    sanctions?: PoliceAdministrativeSanctionsInput;
  }
): { nextState: SaveGame; courtCase: CourtCaseRecord } {
  const uniqueOffenses = deduplicateMandatOffenses(input.offenses);
  const totalProposed = uniqueOffenses.reduce((s, o) => s + Math.max(50, o.amountPln), 0);
  const totalPts = uniqueOffenses.reduce((s, o) => s + Math.max(0, o.penaltyPoints), 0);
  const combinedDesc = uniqueOffenses
    .map((o) => `${o.offenseDescription} (${formatPLN(o.amountPln)}, +${o.penaltyPoints} pkt)`)
    .join('; ');

  const baseCourt = refuseMandatToCourt(state, {
    offenseKey: input.offenseKey,
    carBrandModel: input.carBrandModel,
    plateNumber: input.plateNumber,
    offenseDescription: combinedDesc || 'Wykroczenia w ruchu drogowym',
    location: input.location,
    proposedAmountPln: Math.max(200, totalProposed),
    penaltyPoints: totalPts,
    officerName: input.officerName,
    playerStatement: input.playerStatement,
    radar: input.radar,
    breathTests: input.breathTests,
    drugTest: input.drugTest,
  });

  let working = baseCourt.nextState;
  const sanctions = input.sanctions;

  if (sanctions?.detainRegistration || sanctions?.prohibitDriving) {
    working = {
      ...working,
      ownedCars: (working.ownedCars || []).map((c) =>
        c.id === input.carId
          ? {
              ...c,
              registrationDetained: sanctions.detainRegistration ? true : c.registrationDetained,
              registrationDetainedReason: sanctions.detainRegistration
                ? sanctions.detainRegistrationReason || 'Niesprawność techniczna'
                : c.registrationDetainedReason,
              registrationDetainedDate: sanctions.detainRegistration
                ? working.currentDate
                : c.registrationDetainedDate,
              drivingProhibited: sanctions.prohibitDriving ? true : c.drivingProhibited,
              drivingProhibitedReason: sanctions.prohibitDriving
                ? sanctions.prohibitDrivingReason || 'Zakaz dalszej jazdy'
                : c.drivingProhibitedReason,
            }
          : c
      ),
    };
  }

  if (sanctions?.seizeLicense && working.hasDrivingLicense) {
    working = {
      ...working,
      hasDrivingLicense: false,
      legal: {
        ...working.legal,
        licenseSuspensionUntilDate: addDaysISO(working.currentDate, 90),
        licenseSuspensionReason:
          sanctions.seizeLicenseReason || 'Zatrzymanie prawa jazdy przez patrol WRD podczas kontroli',
      },
    };
  }

  const psNow = getPoliceSystemState(working);
  if (psNow.controlHistory.length > 0 && sanctions) {
    const [latest, ...rest] = psNow.controlHistory;
    working = {
      ...working,
      policeSystem: {
        ...psNow,
        controlHistory: [
          {
            ...latest,
            totalFinePln: totalProposed,
            totalPoints: totalPts,
            registrationDetained: Boolean(sanctions.detainRegistration),
            licenseSeized: Boolean(sanctions.seizeLicense),
            vehicleImpounded: Boolean(sanctions.impoundVehicle),
            drivingProhibited: Boolean(sanctions.prohibitDriving),
            techCheckFailed: Boolean(sanctions.techCheckFailed),
          },
          ...rest,
        ],
      },
    };
  }

  return { nextState: working, courtCase: baseCourt.courtCase };
}

export function logControlWarningOrEvent(
  state: SaveGame,
  entry: Omit<PoliceControlHistoryEntry, 'id' | 'date' | 'timeLabel'>
): SaveGame {
  const ps = getPoliceSystemState(state);
  const full: PoliceControlHistoryEntry = {
    ...entry,
    id: pUid('pctrl'),
    date: state.currentDate,
    timeLabel: formatTimeMinutesClock(state.currentTimeMinutes),
  };
  return {
    ...state,
    policeSystem: {
      ...ps,
      controlHistory: [full, ...ps.controlHistory].slice(0, 80),
      commander: {
        ...ps.commander,
        stats: {
          ...ps.commander.stats,
          stopsCount: ps.commander.stats.stopsCount + 1,
        },
      },
    },
  };
}

// ============================================================================
// 5. POLICE STATION DETENTION, INTERROGATION, LAWYER & RELEASE WORKFLOW
// ============================================================================

export function startStationDetentionSession(
  state: SaveGame,
  params: {
    reason: string;
    arrestingOfficer: string;
    carLabel?: string;
    plateNumber?: string;
    breathReadingLabel?: string;
    drugSummaryLabel?: string;
  }
): SaveGame {
  const ps = getPoliceSystemState(state);
  const timeLabel = formatTimeMinutesClock(state.currentTimeMinutes);
  const session: PoliceStationDetentionSession = {
    id: pUid('det'),
    startedDate: state.currentDate,
    startedTime: timeLabel,
    reason: params.reason,
    arrestingOfficer: params.arrestingOfficer,
    carLabel: params.carLabel,
    plateNumber: params.plateNumber,
    identityVerified: false,
    documentationDrafted: false,
    interrogated: false,
    lawyerContacted: false,
    breathReadingLabel: params.breathReadingLabel,
    drugSummaryLabel: params.drugSummaryLabel,
    resolved: false,
  };
  const log: PoliceStationInterventionLog = {
    id: pUid('slog'),
    date: state.currentDate,
    timeLabel,
    roomId: 'reception',
    category: 'zatrzymanie',
    title: 'Doprowadzenie zatrzymanego do Komendy Miejskiej Policji',
    details: `Powód: ${params.reason}. Funkcjonariusz doprowadzający: ${params.arrestingOfficer}.`,
    officerName: params.arrestingOfficer,
  };
  return {
    ...state,
    policeSystem: {
      ...ps,
      activeDetentionSession: session,
      stationLogs: [log, ...ps.stationLogs].slice(0, 100),
      commander: {
        ...ps.commander,
        stats: {
          ...ps.commander.stats,
          arrestsCount: ps.commander.stats.arrestsCount + 1,
        },
      },
    },
  };
}

export function verifyStationIdentity(state: SaveGame): { nextState: SaveGame; message: string } {
  const ps = getPoliceSystemState(state);
  const timeLabel = formatTimeMinutesClock(state.currentTimeMinutes);
  const log: PoliceStationInterventionLog = {
    id: pUid('slog'),
    date: state.currentDate,
    timeLabel,
    roomId: 'reception',
    category: 'weryfikacja',
    title: `Weryfikacja tożsamości w KSIP / PESEL (${state.playerName})`,
    details: `Potwierdzono dane: PESEL ${state.pesel}, status w KSIP: ${state.legal.status}.`,
    officerName: 'st. sierż. Dawid Kaczmarek (Dyżurny)',
  };
  const nextSession = ps.activeDetentionSession
    ? { ...ps.activeDetentionSession, identityVerified: true }
    : null;
  return {
    nextState: {
      ...state,
      currentTimeMinutes: (state.currentTimeMinutes + 5) % 1440,
      policeSystem: {
        ...ps,
        activeDetentionSession: nextSession,
        stationLogs: [log, ...ps.stationLogs].slice(0, 100),
      },
    },
    message: `Zweryfikowano tożsamość (${state.playerName}, PESEL ${state.pesel}) w systemie KSIP.`,
  };
}

export function draftStationDocumentation(state: SaveGame): { nextState: SaveGame; message: string } {
  const ps = getPoliceSystemState(state);
  const timeLabel = formatTimeMinutesClock(state.currentTimeMinutes);
  const log: PoliceStationInterventionLog = {
    id: pUid('slog'),
    date: state.currentDate,
    timeLabel,
    roomId: 'officers_office',
    category: 'dokumentacja',
    title: 'Sporządzenie protokołu zatrzymania i karty czynności',
    details: 'Zabezpieczono wydruki z AlcoSensor / WipeAlyser oraz załączono do akt interwencji.',
    officerName: ps.activeDetentionSession?.arrestingOfficer || 'asp. Tomasz Zieliński',
  };
  const nextSession = ps.activeDetentionSession
    ? { ...ps.activeDetentionSession, documentationDrafted: true }
    : null;
  return {
    nextState: {
      ...state,
      currentTimeMinutes: (state.currentTimeMinutes + 10) % 1440,
      policeSystem: {
        ...ps,
        activeDetentionSession: nextSession,
        stationLogs: [log, ...ps.stationLogs].slice(0, 100),
      },
    },
    message: 'Sporządzono pełną dokumentację służbową i protokół z czynności.',
  };
}

export function submitStationInterrogation(
  state: SaveGame,
  statement: string
): { nextState: SaveGame; message: string } {
  const ps = getPoliceSystemState(state);
  const timeLabel = formatTimeMinutesClock(state.currentTimeMinutes);
  const cleanStmt = statement.trim() || 'Korzystam z prawa do odmowy składania wyjaśnień na tym etapie.';
  const log: PoliceStationInterventionLog = {
    id: pUid('slog'),
    date: state.currentDate,
    timeLabel,
    roomId: 'interrogation',
    category: 'przesluchanie',
    title: 'Przesłuchanie w pokoju przesłuchań',
    details: `Protokół wyjaśnień: „${cleanStmt}”`,
    officerName: 'mł. asp. Michał Wiśniewski',
  };
  const nextSession = ps.activeDetentionSession
    ? { ...ps.activeDetentionSession, interrogated: true, interrogationStatement: cleanStmt }
    : null;

  // Cooperation reduces stress slightly and gives a small mitigation note on pending cases
  const updatedPending = (state.legal.pendingCourtCases || []).map((c, idx) =>
    idx === 0 ? { ...c, ownVersionText: cleanStmt, pleaDealBonusPct: Math.min(40, (c.pleaDealBonusPct || 0) + 10) } : c
  );

  return {
    nextState: {
      ...state,
      currentTimeMinutes: (state.currentTimeMinutes + 15) % 1440,
      legal: {
        ...state.legal,
        pendingCourtCases: updatedPending,
      },
      policeSystem: {
        ...ps,
        activeDetentionSession: nextSession,
        stationLogs: [log, ...ps.stationLogs].slice(0, 100),
      },
    },
    message: 'Wyjaśnienia zostały zaprotokołowane w pokoju przesłuchań.',
  };
}

export function contactStationLawyer(
  state: SaveGame,
  mode: 'public_duty' | 'private_counsel'
): { nextState: SaveGame; error?: string; message?: string } {
  const ps = getPoliceSystemState(state);
  const timeLabel = formatTimeMinutesClock(state.currentTimeMinutes);
  let next = state;
  let lawyerName = 'adw. Piotr Dębski (Obrońca z urzędu)';
  const fee = mode === 'private_counsel' ? 1200 : 0;

  if (fee > 0) {
    const bankBal = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
    if ((state.cashBalance || 0) >= fee) {
      next = { ...next, cashBalance: round2((state.cashBalance || 0) - fee) };
    } else if (bankBal >= fee) {
      next = appendBankDebitLocal(next, 'Honorarium adwokata na Komendzie', 'Kancelaria Adwokacka', fee);
    } else {
      return {
        nextState: state,
        error: `Brak środków na adwokata z wyboru (${formatPLN(fee)}). Możesz skorzystać z bezpłatnego obrońcy dyżurnego.`,
      };
    }
    lawyerName = 'mec. Katarzyna Morawska (Kancelaria Karna)';
  }

  const bonus = mode === 'private_counsel' ? 22 : 10;
  const updatedPending = (next.legal.pendingCourtCases || []).map((c, idx) =>
    idx === 0 ? { ...c, lawyerHired: true, pleaDealBonusPct: Math.min(50, (c.pleaDealBonusPct || 0) + bonus) } : c
  );

  const log: PoliceStationInterventionLog = {
    id: pUid('slog'),
    date: state.currentDate,
    timeLabel,
    roomId: 'interrogation',
    category: 'adwokat',
    title: `Kontakt z adwokatem: ${lawyerName}`,
    details:
      mode === 'private_counsel'
        ? `Obrońca stawił się na przesłuchaniu (honorarium ${formatPLN(fee)}). Złożono wniosek o zwolnienie bez tymczasowego aresztu.`
        : 'Dyżurny adwokat udzielił porady prawnej telefonicznie i uczestniczy w czynnościach.',
    officerName: lawyerName,
  };

  const nextSession = ps.activeDetentionSession
    ? { ...ps.activeDetentionSession, lawyerContacted: true, lawyerName }
    : null;

  next = {
    ...next,
    currentTimeMinutes: (next.currentTimeMinutes + 10) % 1440,
    legal: {
      ...next.legal,
      pendingCourtCases: updatedPending,
    },
    policeSystem: {
      ...ps,
      activeDetentionSession: nextSession,
      stationLogs: [log, ...ps.stationLogs].slice(0, 100),
    },
  };

  return {
    nextState: next,
    message: `${lawyerName} włączony do sprawy — przygotowano linię obrony.`,
  };
}

export function resolveStationDetentionDecision(
  state: SaveGame,
  decision: 'released_warning' | 'released_bail' | 'released_mandat' | 'detained_custody'
): { nextState: SaveGame; error?: string; message: string } {
  const ps = getPoliceSystemState(state);
  const timeLabel = formatTimeMinutesClock(state.currentTimeMinutes);
  const session = ps.activeDetentionSession;
  let next = state;
  let msg = '';
  let details = '';

  if (decision === 'released_bail') {
    const bail = 1500;
    const bankBal = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
    if ((state.cashBalance || 0) >= bail) {
      next = { ...next, cashBalance: round2((state.cashBalance || 0) - bail) };
    } else if (bankBal >= bail) {
      next = appendBankDebitLocal(next, 'Poręczenie majątkowe na Komendzie', 'Komenda Miejska Policji', bail);
    } else {
      return {
        nextState: state,
        error: `Brak ${formatPLN(bail)} na wpłatę poręczenia majątkowego.`,
        message: '',
      };
    }
    details = `Zastosowano poręczenie majątkowe (${formatPLN(bail)}) i zwolniono podejrzanego do czasu rozprawy.`;
    msg = `Wpłacono poręczenie ${formatPLN(bail)} — opuszczasz Komendę pod dozorem do rozprawy w mSĄD.`;
  } else if (decision === 'released_mandat') {
    details = 'Czyn zakwalifikowano jako wykroczenie — zwolnienie po zakończeniu dokumentacji mandatowej.';
    msg = 'Czynności zakończone zwolnieniem po sporządzeniu dokumentacji.';
  } else if (decision === 'released_warning') {
    details = 'Brak podstaw do dalszego zatrzymania (lub korzystna opinia obrońcy) — zwolnienie z Komendy.';
    msg = 'Dyżurny wydał decyzję o zwolnieniu — możesz opuścić Komendę Policji.';
  } else {
    // detained_custody: hold in pretrial detention for 1 in-game day
    const detentionHours = session?.lawyerContacted ? 12 : 24;
    const nextLegalBase: LegalState = {
      ...next.legal,
      wantedByPolice: false,
      wantedReason: null,
      pretrialDetention: next.legal.pretrialDetention || {
        reason: session?.reason || 'Zatrzymanie do dyspozycji Prokuratora po doprowadzeniu na Komendę',
        startedDate: next.currentDate,
        totalMinutes: detentionHours * 60,
        remainingMinutes: detentionHours * 60,
        baseVerdictDays: 30,
        baseVerdictFine: 2500,
        lawyerHired: Boolean(session?.lawyerContacted),
        lawyerFee: 0,
        caseNumber: `PR Ds ${110 + Math.floor(Math.random() * 880)}/26`,
      },
    };
    next = {
      ...next,
      legal: {
        ...nextLegalBase,
        status: deriveLocalLegalStatus(nextLegalBase, next.currentDate),
      },
    };
    details = `Wydano postanowienie o dalszym zatrzymaniu (${detentionHours}h do dyspozycji Prokuratora).`;
    msg = `Decyzja o dalszym zatrzymaniu (${detentionHours}h) — przewieziono do celi aresztu.`;
  }

  const log: PoliceStationInterventionLog = {
    id: pUid('slog'),
    date: next.currentDate,
    timeLabel,
    roomId: 'commander_office',
    category: 'decyzja',
    title:
      decision === 'detained_custody'
        ? 'Decyzja: dalsze zatrzymanie w PDOZ'
        : 'Decyzja: zwolnienie po czynnościach',
    details,
    officerName: ps.career.isCommander ? `${ps.career.rankLabel} ${state.playerName}` : 'Komendant Dyżurny',
  };

  next = {
    ...next,
    policeSystem: {
      ...ps,
      activeDetentionSession: session ? { ...session, decision, resolved: true } : null,
      stationLogs: [log, ...ps.stationLogs].slice(0, 100),
    },
  };

  next = appendLifeEventLocal(next, {
    title: decision === 'detained_custody' ? 'Zatrzymanie na Komendzie Policji' : 'Zwolnienie z Komendy Policji',
    description: details,
    tone: decision === 'detained_custody' ? 'negative' : 'neutral',
  });

  return { nextState: next, message: msg };
}

// ============================================================================
// 6. POLICE CAREER, PROMOTION & COMMANDER UNIT MANAGEMENT
// ============================================================================

export function joinPoliceCareer(state: SaveGame): { nextState: SaveGame; error?: string; message?: string } {
  const ps = getPoliceSystemState(state);
  if (ps.career.enrolled) {
    return { nextState: state, message: 'Jesteś już w służbie Policji.' };
  }
  const hasConvictions = (state.legal.verdicts || []).some((v) => v.isConviction);
  if (hasConvictions) {
    return {
      nextState: state,
      error: 'Kandydat do służby w Policji musi posiadać nieposzlakowaną opinię i czystą kartę KRK.',
    };
  }
  const badgeNumber = `POL-${1000 + Math.floor(Math.random() * 8999)}`;
  const timeLabel = formatTimeMinutesClock(state.currentTimeMinutes);
  const career: PoliceCareerState = {
    enrolled: true,
    rankId: 'posterunkowy',
    rankLabel: 'Posterunkowy',
    badgeNumber,
    xp: 20,
    isCommander: false,
    joinedDate: state.currentDate,
    shiftsCompleted: 0,
  };
  const log: PoliceStationInterventionLog = {
    id: pUid('slog'),
    date: state.currentDate,
    timeLabel,
    roomId: 'commander_office',
    category: 'dowodzenie',
    title: `Przyjęcie do służby w Policji (${badgeNumber})`,
    details: `${state.playerName} złożył ślubowanie i objął stanowisko: Posterunkowy.`,
    officerName: state.playerName,
  };
  let next: SaveGame = {
    ...state,
    policeSystem: {
      ...ps,
      career,
      stationLogs: [log, ...ps.stationLogs].slice(0, 100),
    },
  };
  next = ensureActiveCareerEntry(next, {
    jobId: 'police_service',
    title: `Posterunkowy (Odznaka: ${badgeNumber})`,
    employer: 'Komenda Miejska Policji',
    employmentType: 'police',
    contractLabel: 'Stosunek służbowy — Funkcjonariusz Policji',
    startDate: state.currentDate,
    monthlyNetPln: POLICE_RANK_LADDER[1].dailyPayPln * 22,
  });
  next = appendLifeEventLocal(next, {
    title: `Wstąpienie do Policji (${badgeNumber})`,
    description: 'Zostałeś zaprzysiężony jako Posterunkowy. Zdobywaj doświadczenie i awansuj na Przełożonego Komendy!',
    tone: 'positive',
  });
  return { nextState: next, message: `Przyjęto do służby! Twoja odznaka: ${badgeNumber} (Posterunkowy).` };
}

export function performPoliceDutyShift(state: SaveGame): {
  nextState: SaveGame;
  error?: string;
  message?: string;
} {
  const ps = getPoliceSystemState(state);
  if (!ps.career.enrolled) {
    return { nextState: state, error: 'Najpierw wstąp do służby w Biurze Kadr Komendy.' };
  }
  if (state.energy < 18) {
    return { nextState: state, error: 'Masz zbyt mało Energii (<18%), aby wyjść na służbę.' };
  }
  const rankSpec = POLICE_RANK_LADDER.find((r) => r.id === ps.career.rankId) || POLICE_RANK_LADDER[1];
  const pay = rankSpec.dailyPayPln;
  const gainedXp = 95 + Math.floor(Math.random() * 45);
  const nextXp = ps.career.xp + gainedXp;

  // Check auto-promotion eligibility
  let nextRank = rankSpec;
  for (const r of POLICE_RANK_LADDER) {
    if (r.id !== 'brak' && nextXp >= r.requiredXp) {
      nextRank = r;
    }
  }
  const promoted = nextRank.id !== ps.career.rankId;
  const timeLabel = formatTimeMinutesClock(state.currentTimeMinutes);

  let next = appendBankCreditLocal(
    state,
    `Dodatek za służbę policyjną (${nextRank.label})`,
    'Komenda Miejska Policji — Płace',
    pay
  );
  const shiftLog: PoliceStationInterventionLog = {
    id: pUid('slog'),
    date: next.currentDate,
    timeLabel,
    roomId: 'officers_office',
    category: 'dowodzenie',
    title: promoted
      ? `Awans służbowy: ${nextRank.label}!`
      : `Zakończono służbę patrolową (+${formatPLN(pay)})`,
    details: `Zdobyto +${gainedXp} pkt służby (łącznie ${nextXp} XP). Wypłata ${formatPLN(pay)} na konto.`,
    officerName: state.playerName,
  };
  next = {
    ...next,
    energy: clamp(round2(next.energy - 16), 0, 100),
    stress: clamp(round2(next.stress + 6), 0, 100),
    currentTimeMinutes: (next.currentTimeMinutes + 90) % 1440,
    policeSystem: {
      ...ps,
      career: {
        ...ps.career,
        rankId: nextRank.id,
        rankLabel: nextRank.label,
        xp: nextXp,
        isCommander: nextRank.unlocksCommand,
        shiftsCompleted: ps.career.shiftsCompleted + 1,
      },
      stationLogs: [shiftLog, ...ps.stationLogs].slice(0, 100),
    },
  };

  next = recordCareerEarnings(next, {
    jobId: 'police_service',
    title: `${nextRank.label} (Odznaka: ${ps.career.badgeNumber || 'POL'})`,
    employer: 'Komenda Miejska Policji',
    employmentType: 'police',
    contractLabel: 'Stosunek służbowy — Funkcjonariusz Policji',
    date: next.currentDate,
    netPln: pay,
    grossPln: round2(pay / 0.76),
    addShifts: 1,
    monthlyNetPln: nextRank.dailyPayPln * 22,
  });

  const msg = promoted
    ? `🎖️ Awans na stopień: ${nextRank.label}! (+${formatPLN(pay)}${nextRank.unlocksCommand ? ' — odblokowano Panel Przełożonego Komendy!' : ''})`
    : `🚔 Zakończono służbę: +${formatPLN(pay)}, +${gainedXp} XP (${nextXp} XP).`;
  return { nextState: next, message: msg };
}

export function passCommandersExamPromotion(state: SaveGame): {
  nextState: SaveGame;
  error?: string;
  message?: string;
} {
  const ps = getPoliceSystemState(state);
  const hasConvictions = (state.legal.verdicts || []).some((v) => v.isConviction);
  if (hasConvictions) {
    return {
      nextState: state,
      error: 'Wpis w KRK blokuje objęcie stanowiska Przełożonego Komendy.',
    };
  }
  const fee = 500;
  const bankBal = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
  if (bankBal < fee && (state.cashBalance || 0) < fee) {
    return { nextState: state, error: `Opłata egzaminu oficerskiego wynosi ${formatPLN(fee)}.` };
  }
  let next = (state.cashBalance || 0) >= fee
    ? { ...state, cashBalance: round2((state.cashBalance || 0) - fee) }
    : appendBankDebitLocal(state, 'Egzamin Oficerski WSPol Szczytno', 'Komenda Główna Policji', fee);

  const badgeNumber = ps.career.badgeNumber || `KMD-${100 + Math.floor(Math.random() * 899)}`;
  const timeLabel = formatTimeMinutesClock(next.currentTimeMinutes);

  const examLog: PoliceStationInterventionLog = {
    id: pUid('slog'),
    date: next.currentDate,
    timeLabel,
    roomId: 'commander_office',
    category: 'dowodzenie',
    title: 'Nominacja na Przełożonego Komendy Miejskiej Policji',
    details: `${state.playerName} zdał egzamin oficerski i objął dowodzenie jednostką (${badgeNumber}).`,
    officerName: state.playerName,
  };
  next = {
    ...next,
    policeSystem: {
      ...ps,
      career: {
        enrolled: true,
        rankId: 'przelozony_komendy',
        rankLabel: 'Nadkomisarz — Przełożony Komendy',
        badgeNumber,
        xp: Math.max(ps.career.xp, 650),
        isCommander: true,
        joinedDate: ps.career.joinedDate || next.currentDate,
        shiftsCompleted: Math.max(1, ps.career.shiftsCompleted),
      },
      stationLogs: [examLog, ...ps.stationLogs].slice(0, 100),
    },
  };
  next = ensureActiveCareerEntry(next, {
    jobId: 'police_service',
    title: `Nadkomisarz — Przełożony Komendy (Odznaka: ${badgeNumber})`,
    employer: 'Komenda Miejska Policji',
    employmentType: 'police',
    contractLabel: 'Stosunek służbowy — Funkcjonariusz Policji',
    startDate: ps.career.joinedDate || next.currentDate,
    monthlyNetPln: (POLICE_RANK_LADDER[POLICE_RANK_LADDER.length - 1]?.dailyPayPln || 950) * 22,
  });
  next = appendLifeEventLocal(next, {
    title: 'Mianowanie na Przełożonego Komendy Policji',
    description: 'Odblokowano Komputer Przełożonego: zarządzanie patrolami, przydzielanie zadań, raporty i skargi.',
    tone: 'positive',
  });
  return {
    nextState: next,
    message: '⭐ Zdano egzamin oficerski! Objąłeś stanowisko Przełożonego Komendy — komputer dowodzenia odblokowany.',
  };
}

export function assignOfficerDispatchTask(
  state: SaveGame,
  params: {
    officerId: string;
    title: string;
    zoneLabel: string;
    targetX: number;
    targetY: number;
    priority: 'niski' | 'sredni' | 'wysoki';
  }
): { nextState: SaveGame; message: string } {
  const ps = getPoliceSystemState(state);
  const timeLabel = formatTimeMinutesClock(state.currentTimeMinutes);
  const officer = ps.commander.officers.find((o) => o.id === params.officerId);
  const taskId = pUid('ptask');

  const newTask: PoliceDispatchTask = {
    id: taskId,
    title: params.title.trim() || 'Patrol i kontrola drogowa w sektorze',
    zoneLabel: params.zoneLabel,
    targetX: params.targetX,
    targetY: params.targetY,
    assignedOfficerId: params.officerId,
    priority: params.priority,
    status: 'w_trakcie',
    progressPct: 10,
    createdTimeLabel: timeLabel,
  };

  const nextOfficers = ps.commander.officers.map((o) =>
    o.id === params.officerId
      ? {
          ...o,
          dutyStatus: 'interwencja' as const,
          zoneLabel: params.zoneLabel,
          assignedTaskId: taskId,
          activeIncidentLabel: newTask.title,
        }
      : o
  );

  const log: PoliceStationInterventionLog = {
    id: pUid('slog'),
    date: state.currentDate,
    timeLabel,
    roomId: 'commander_office',
    category: 'dowodzenie',
    title: `Rozkaz dla ${officer?.callsign || 'patrolu'}: ${newTask.title}`,
    details: `Strefa: ${params.zoneLabel} · Priorytet: ${params.priority.toUpperCase()}.`,
    officerName: state.playerName,
  };

  return {
    nextState: {
      ...state,
      policeSystem: {
        ...ps,
        stationLogs: [log, ...ps.stationLogs].slice(0, 100),
        commander: {
          ...ps.commander,
          officers: nextOfficers,
          tasks: [newTask, ...ps.commander.tasks].slice(0, 30),
        },
      },
    },
    message: `Wysłano patrol ${officer?.callsign || ''} (${officer?.fullName || ''}) do: ${params.zoneLabel}.`,
  };
}

export function approvePoliceReport(
  state: SaveGame,
  reportId: string,
  approve: boolean
): { nextState: SaveGame; message: string } {
  const ps = getPoliceSystemState(state);
  const timeLabel = formatTimeMinutesClock(state.currentTimeMinutes);
  const target = ps.commander.reports.find((r) => r.id === reportId);
  const nextReports = ps.commander.reports.map((r) =>
    r.id === reportId
      ? { ...r, status: approve ? ('zatwierdzony' as const) : ('odrzucony' as const) }
      : r
  );
  const log: PoliceStationInterventionLog = {
    id: pUid('slog'),
    date: state.currentDate,
    timeLabel,
    roomId: 'commander_office',
    category: 'dowodzenie',
    title: `${approve ? 'Zatwierdzono' : 'Zwrócono'} raport: ${target?.title || reportId}`,
    details: `Autor raportu: ${target?.officerName || 'Funkcjonariusz'} (${target?.callsign || ''}).`,
    officerName: state.playerName,
  };
  return {
    nextState: {
      ...state,
      policeSystem: {
        ...ps,
        stationLogs: [log, ...ps.stationLogs].slice(0, 100),
        commander: {
          ...ps.commander,
          reports: nextReports,
          stats: {
            ...ps.commander.stats,
            reportsApproved: approve ? ps.commander.stats.reportsApproved + 1 : ps.commander.stats.reportsApproved,
          },
        },
      },
    },
    message: approve ? 'Raport zatwierdzony i zarchiwizowany.' : 'Raport odrzucony do uzupełnienia.',
  };
}

export function resolvePoliceComplaint(
  state: SaveGame,
  complaintId: string,
  resolution: 'wyjasniona' | 'upomnienie' | 'odrzucona',
  commanderNote: string
): { nextState: SaveGame; message: string } {
  const ps = getPoliceSystemState(state);
  const timeLabel = formatTimeMinutesClock(state.currentTimeMinutes);
  const target = ps.commander.complaints.find((c) => c.id === complaintId);
  const nextComplaints = ps.commander.complaints.map((c) =>
    c.id === complaintId
      ? { ...c, status: resolution, commanderNote: commanderNote.trim() || 'Rozpatrzono przez Przełożonego Komendy.' }
      : c
  );
  const log: PoliceStationInterventionLog = {
    id: pUid('slog'),
    date: state.currentDate,
    timeLabel,
    roomId: 'commander_office',
    category: 'dowodzenie',
    title: `Rozpatrzono skargę na ${target?.officerName || 'funkcjonariusza'}`,
    details: `Decyzja: ${resolution.toUpperCase()} · ${commanderNote.trim() || 'Wpisano do akt.'}`,
    officerName: state.playerName,
  };
  return {
    nextState: {
      ...state,
      policeSystem: {
        ...ps,
        stationLogs: [log, ...ps.stationLogs].slice(0, 100),
        commander: {
          ...ps.commander,
          complaints: nextComplaints,
          stats: {
            ...ps.commander.stats,
            complaintsResolved: ps.commander.stats.complaintsResolved + 1,
          },
        },
      },
    },
    message: 'Skarga rozpatrzona i odnotowana w rejestrze wewnętrznym.',
  };
}

export function holdPoliceBriefing(
  state: SaveGame,
  focusLabel: string,
  notes: string
): { nextState: SaveGame; message: string } {
  const ps = getPoliceSystemState(state);
  const timeLabel = formatTimeMinutesClock(state.currentTimeMinutes);
  const entry: PoliceBriefingEntry = {
    id: pUid('pbr'),
    date: state.currentDate,
    timeLabel,
    commanderName: `${ps.career.rankLabel} ${state.playerName}`,
    focusLabel: focusLabel.trim() || 'Kontrole prędkości i trzeźwości w mieście',
    notes: notes.trim() || 'Przeprowadzić wzmożone kontrole radarowe oraz badania urządzeniem WipeAlyser.',
  };
  // Set idle/break officers back to patrol
  const nextOfficers = ps.commander.officers.map((o) =>
    o.unitType !== 'Dyżurny' && (o.dutyStatus === 'przerwa' || o.dutyStatus === 'na_komendzie')
      ? { ...o, dutyStatus: 'na_patrolu' as const, activeIncidentLabel: `Realizacja wytycznych odprawy: ${entry.focusLabel}` }
      : o
  );
  return {
    nextState: {
      ...state,
      policeSystem: {
        ...ps,
        commander: {
          ...ps.commander,
          officers: nextOfficers,
          briefings: [entry, ...ps.commander.briefings].slice(0, 20),
        },
      },
    },
    message: `Przeprowadzono odprawę zmiany — wytyczne przekazane wszystkim patrolom.`,
  };
}

// ============================================================================
// 7. AUTONOMOUS POLICE PATROL TICK (CALLED FROM advanceGameMinutes)
// ============================================================================

export function tickPoliceUnitOperations(state: SaveGame, minutesElapsed: number): SaveGame {
  if (!state.policeSystem || minutesElapsed <= 0) return state;
  const ps = getPoliceSystemState(state);
  const cmd = ps.commander;
  const timeLabel = formatTimeMinutesClock(state.currentTimeMinutes);

  let stopsInc = 0;
  let ticketsInc = 0;
  const newReports: PoliceOfficerReport[] = [];

  const updatedTasks = cmd.tasks.map((task) => {
    if (task.status !== 'w_trakcie') return task;
    const step = Math.max(4, Math.round(minutesElapsed * (task.priority === 'wysoki' ? 5 : 3.2)));
    const nextPct = Math.min(100, task.progressPct + step);
    if (nextPct >= 100) {
      const officer = cmd.officers.find((o) => o.id === task.assignedOfficerId);
      stopsInc += 1;
      ticketsInc += 1;
      newReports.push({
        id: pUid('prep'),
        officerName: officer?.fullName || 'Patrol WRD',
        callsign: officer?.callsign || 'Alfa',
        date: state.currentDate,
        timeLabel,
        title: `Raport z zadania: ${task.title}`,
        summary: `Patrol zakończył działania w strefie ${task.zoneLabel}. Skontrolowano kierowców i zabezpieczono rejon.`,
        fineAmountPln: 300 + Math.floor(Math.random() * 5) * 100,
        status: 'oczekuje',
      });
      return { ...task, progressPct: 100, status: 'zakonczone' as const };
    }
    return { ...task, progressPct: nextPct };
  });

  const nextOfficers = cmd.officers.map((o, idx) => {
    if (o.unitType === 'Dyżurny') return o;
    const assignedTask = updatedTasks.find((t) => t.id === o.assignedTaskId && t.status === 'w_trakcie');
    if (assignedTask) {
      const dx = assignedTask.targetX - o.x;
      const dy = assignedTask.targetY - o.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 15) {
        const moveStep = Math.min(dist, minutesElapsed * 28);
        return {
          ...o,
          x: Math.round(o.x + (dx / dist) * moveStep),
          y: Math.round(o.y + (dy / dist) * moveStep),
          dutyStatus: 'interwencja' as const,
        };
      }
      return { ...o, dutyStatus: 'kontrola_drogowa' as const };
    }

    // Autonomous patrol movement between city zones
    const targetZone = POLICE_PATROL_ZONES[(idx + Math.floor(state.currentTimeMinutes / 20)) % POLICE_PATROL_ZONES.length];
    const dx = targetZone.x - o.x;
    const dy = targetZone.y - o.y;
    const dist = Math.hypot(dx, dy);
    const moveStep = Math.min(dist, minutesElapsed * 18);
    const nextX = dist > 8 ? Math.round(o.x + (dx / dist) * moveStep) : o.x;
    const nextY = dist > 8 ? Math.round(o.y + (dy / dist) * moveStep) : o.y;
    const justCompleted = o.assignedTaskId && updatedTasks.some((t) => t.id === o.assignedTaskId && t.status === 'zakonczone');
    return {
      ...o,
      x: nextX,
      y: nextY,
      zoneLabel: dist < 120 ? targetZone.label : o.zoneLabel,
      assignedTaskId: justCompleted ? null : o.assignedTaskId,
      dutyStatus: justCompleted ? ('na_patrolu' as const) : o.dutyStatus,
      stopsToday: justCompleted ? o.stopsToday + 1 : o.stopsToday,
    };
  });

  return {
    ...state,
    policeSystem: {
      ...ps,
      commander: {
        ...cmd,
        officers: nextOfficers,
        tasks: updatedTasks,
        reports: [...newReports, ...cmd.reports].slice(0, 30),
        stats: {
          ...cmd.stats,
          stopsCount: cmd.stats.stopsCount + stopsInc,
          ticketsIssued: cmd.stats.ticketsIssued + ticketsInc,
        },
      },
    },
  };
}
