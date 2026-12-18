import { OwnedCar } from './cars';
import {
  addDaysISO,
  DRIVING_LICENSE_CATEGORIES,
  DRIVING_LICENSE_CATEGORY_ORDER,
  DrivingLicenseCategoryCode,
  evaluateLicenseAgeEligibility,
  formatDatePL,
  formatExactAgePL,
  formatGameTime,
  formatLicenseCategoryCode,
  formatPLN,
} from './catalog';
import { BankTransaction, SaveGame } from './types';
import { MC_DX, MC_DY } from './worldRegionData';

// ============================================================================
// MORD — WOJEWÓDZKI OŚRODEK RUCHU DROGOWEGO (NOWE MIASTO BURSZTYNOWE)
// ============================================================================

export type MordLicenseCategory = DrivingLicenseCategoryCode;
export {
  DRIVING_LICENSE_CATEGORIES,
  DRIVING_LICENSE_CATEGORY_ORDER,
  evaluateLicenseAgeEligibility,
  formatExactAgePL,
  formatLicenseCategoryCode,
};
export type MordExamType = 'theory' | 'practical';
export type MordBookingStatus =
  | 'scheduled'
  | 'checked_in'
  | 'called'
  | 'in_progress'
  | 'passed'
  | 'failed';

export type MordDocumentStatus = 'none' | 'processing' | 'ready_for_pickup' | 'issued';

export type MordRoomId =
  | 'reception'
  | 'waiting_room'
  | 'mini_restaurant'
  | 'admin_office';

export const MORD_CENTER_NAME = 'MORD · Ośrodek Egzaminowania Kierowców (Nowe Miasto Bursztynowe)';
export const MORD_THEORY_FEE_PLN = 55;
export const MORD_PRACTICAL_FEE_PLN = 222;
export const MORD_PRACTICAL_FEES_BY_CATEGORY: Record<MordLicenseCategory, number> = {
  AM: 140,
  A1: 180,
  A2: 200,
  A: 200,
  B: 222,
  C: 1450,
  CE: 1980,
  D: 1200,
};

export function getMordPracticalFeePln(category: MordLicenseCategory): number {
  return MORD_PRACTICAL_FEES_BY_CATEGORY[category] ?? 222;
}
export const MORD_LICENSE_ISSUANCE_MINUTES = 30;
export const MORD_THEORY_MIN_PASS_SCORE = 8; // out of 10 questions (7 basic + 3 extended)

export interface MordExaminerProfile {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  badgeNumber: string;
  personality: 'rzeczowy' | 'surowy' | 'zyczliwy';
  personalityLabel: string;
  greetingLine: string;
  mistakeWarningLine: string;
  passLine: string;
  failLine: string;
}

export type MordYardTaskId =
  | 'luk_curve'
  | 'yard_park_skew'
  | 'yard_hill_start'
  | 'yard_ramp_reverse'
  | 'yard_trailer_coupling';

export interface MordYardTaskDefinition {
  id: MordYardTaskId;
  category: MordLicenseCategory[];
  title: string;
  shortLabel: string;
  description: string;
  targetZoneLabel: string;
}

export const MORD_YARD_TASK_DEFINITIONS: Record<MordYardTaskId, MordYardTaskDefinition> = {
  luk_curve: {
    id: 'luk_curve',
    category: ['AM', 'A1', 'A2', 'A', 'B', 'C', 'CE', 'D'],
    title: 'Jazda pasem ruchu do przodu i do tyłu (łuk WORD)',
    shortLabel: 'Jazda po łuku (przód i tył)',
    description:
      'Przejazd pasem ruchu po łuku do przodu do Koperty B (zatrzymanie), a następnie cofanie po łuku wyłącznie z wnętrza pojazdu z obserwacją lusterek do Koperty A — bez potrącenia pachołków i najeżdżania na linie.',
    targetZoneLabel: 'Pas ruchu po łuku (Koperta A ↔ Koperta B)',
  },
  yard_park_skew: {
    id: 'yard_park_skew',
    category: ['C', 'CE', 'D'],
    title: 'Parkowanie skośne w zatoce placu manewrowego',
    shortLabel: 'Parkowanie skośne na placu',
    description:
      'Precyzyjny wjazd ciężarówką, autobusem lub zestawem członowym na stanowisko parkowania skośnego na placu WORD i pełne zatrzymanie równolegle w obrysie linii bez naruszenia obrysu.',
    targetZoneLabel: 'Stanowisko Parkowania Skośnego (Plac WORD)',
  },
  yard_hill_start: {
    id: 'yard_hill_start',
    category: ['C'],
    title: 'Ruszanie z miejsca do przodu na wzniesieniu (górka ciężarówką)',
    shortLabel: 'Ruszanie na wzniesieniu (górka)',
    description:
      'Wjazd ciężarówką na wzniesienie na placu manewrowym, zatrzymanie pojazdu, zaciągnięcie hamulca postojowego (Spacja / przycisk) i płynne ruszenie pod górę bez stoczenia pojazdu do tyłu.',
    targetZoneLabel: 'Wzniesienie egzaminacyjne (Górka WORD)',
  },
  yard_ramp_reverse: {
    id: 'yard_ramp_reverse',
    category: ['C', 'CE'],
    title: 'Cofanie po prostej i dokowanie tyłem pod rampę załadunkową',
    shortLabel: 'Cofanie i dokowanie pod rampę',
    description:
      'Precyzyjne cofanie pojazdem ciężarowym (kat. C — solówka) lub zestawem z naczepą (kat. C+E) i zatrzymanie tylnej krawędzi dokładnie przy odbojnikach rampy na placu WORD — bez uderzenia w ścianę rampy.',
    targetZoneLabel: 'Stanowisko Rampy / Dokowania (Plac WORD)',
  },
  yard_trailer_coupling: {
    id: 'yard_trailer_coupling',
    category: ['CE'],
    title: 'Sprzęganie ciągnika siodłowego z naczepą na placu WORD',
    shortLabel: 'Sprzęganie ciągnika z naczepą',
    description:
      'Podjazd tyłem rozłączonym ciągnikiem siodłowym dokładnie pod sworzeń królewski naczepy, zamknięcie siodła, podłączenie przewodów pneumatycznych i ABS oraz podniesienie podpór przed dalszymi manewrami.',
    targetZoneLabel: 'Stanowisko Sprzęgania Naczepy (Plac WORD)',
  },
};

export function drawMordYardTasksForCategory(category: MordLicenseCategory): MordYardTaskId[] {
  if (
    category === 'AM' ||
    category === 'A1' ||
    category === 'A2' ||
    category === 'A' ||
    category === 'B'
  ) {
    // Kategorie jednośladowe oraz B: łuk na placu manewrowym + krótka trasa egzaminacyjna po mieście
    return ['luk_curve'];
  }
  if (category === 'D') {
    // Kat. D (autobus): łuk + parkowanie skośne w zatoce na placu WORD + krótka trasa egzaminacyjna
    return ['luk_curve', 'yard_park_skew'];
  }
  if (category === 'C') {
    // Kat. C (ciężarówka solówka — rozłączona): plac manewrowy + krótka trasa egzaminacyjna
    return ['luk_curve', 'yard_hill_start', 'yard_park_skew', 'yard_ramp_reverse'];
  }
  // Kat. C+E: sprzęganie ciągnika z naczepą + manewry zestawem + krótka trasa egzaminacyjna
  return ['yard_trailer_coupling', 'luk_curve', 'yard_park_skew', 'yard_ramp_reverse'];
}

export interface MordExamRouteWaypoint {
  id: string;
  x: number;
  y: number;
  radius: number;
  speedLimitKmh: number;
  label: string;
  examinerInstruction: string;
  requiresFullStop?: boolean;
  isFinalFinish?: boolean;
}

export function buildMordExamRouteForCategory(
  category: MordLicenseCategory
): MordExamRouteWaypoint[] {
  const streetLimit = category === 'AM' ? 45 : 50;
  const catCode = formatLicenseCategoryCode(category);
  const vehWord =
    category === 'AM'
      ? 'motorowerem'
      : category === 'A1' || category === 'A2' || category === 'A'
        ? 'motocyklem'
        : category === 'C'
          ? 'ciężarówką'
          : category === 'CE'
            ? 'zestawem C+E'
            : category === 'D'
              ? 'autobusem'
              : 'samochodem';

  return [
    {
      id: 'wp_exit_yard',
      x: MC_DX + 24640,
      y: MC_DY + 1845,
      radius: 54,
      speedLimitKmh: 30,
      label: 'Wyjazd z placu MORD',
      examinerInstruction: `Wyjedź ${vehWord} przez bramę placu MORD na Aleję Nadmorską i skręć w prawo (zachowaj ostrożność i obserwuj lusterka).`,
    },
    {
      id: 'wp_east_turn',
      x: MC_DX + 25540,
      y: MC_DY + 1780,
      radius: 64,
      speedLimitKmh: streetLimit,
      label: 'Skręt w lewo · Obwodnica Wsch.',
      examinerInstruction: `Jedź Aleją Nadmorską (kat. ${catCode}, limit ${streetLimit} km/h). Na skrzyżowaniu skręć w lewo w Obwodnicę Wschodnią.`,
    },
    {
      id: 'wp_north_turn',
      x: MC_DX + 25560,
      y: MC_DY + 1110,
      radius: 64,
      speedLimitKmh: streetLimit,
      label: 'Skręt w lewo · Bulwar Centralny',
      examinerInstruction:
        'Jedź prosto Obwodnicą Wschodnią do Bulwaru Centralnego i skręć w lewo na zachód.',
    },
    {
      id: 'wp_mid_check',
      x: MC_DX + 24400,
      y: MC_DY + 1070,
      radius: 58,
      speedLimitKmh: streetLimit,
      requiresFullStop: category === 'D',
      label: category === 'D' ? 'Przystanek · Zatrzymaj autobus' : 'Punkt kontrolny · Bulwar',
      examinerInstruction:
        category === 'D'
          ? 'Zbliżasz się do przystanku na Bulwarze Centralnym — zatrzymaj autobus płynnie w punkcie kontrolnym.'
          : `Utrzymuj płynny tor jazdy Bulwarem Centralnym (limit ${streetLimit} km/h) i kontroluj sytuację w lusterkach.`,
    },
    {
      id: 'wp_west_turn',
      x: MC_DX + 23260,
      y: MC_DY + 1106,
      radius: 64,
      speedLimitKmh: streetLimit,
      label: 'Skręt w lewo · Aleja Wschodnia',
      examinerInstruction:
        'Na skrzyżowaniu z Aleją Wschodnią skręć w lewo na południe w stronę ośrodka MORD.',
    },
    {
      id: 'wp_south_turn',
      x: MC_DX + 23245,
      y: MC_DY + 1775,
      radius: 64,
      speedLimitKmh: streetLimit,
      label: 'Skręt w lewo · Powrót do MORD',
      examinerInstruction:
        'Skręć w lewo w Aleję Nadmorską i kieruj się prosto do bramy wjazdowej MORD.',
    },
    {
      id: 'wp_return_mord',
      x: MC_DX + 24640,
      y: MC_DY + 1905,
      radius: 58,
      speedLimitKmh: 30,
      requiresFullStop: true,
      isFinalFinish: true,
      label: 'META · Plac MORD (Zatrzymaj)',
      examinerInstruction:
        'Wjedź na teren ośrodka MORD i zatrzymaj pojazd całkowicie w strefie końcowej, aby zakończyć trasę egzaminacyjną.',
    },
  ];
}

export function buildMordExamVehicle(category: MordLicenseCategory): OwnedCar {
  const isMoto = category === 'AM' || category === 'A1' || category === 'A2' || category === 'A';
  const isTruck = category === 'C' || category === 'CE';
  const isBus = category === 'D';
  const motoMaxKmh = category === 'AM' ? 45 : category === 'A1' ? 115 : category === 'A2' ? 165 : 210;
  const motoHp = category === 'AM' ? 4 : category === 'A1' ? 15 : category === 'A2' ? 47 : 75;
  const motoCc = category === 'AM' ? 49 : category === 'A1' ? 125 : category === 'A2' ? 471 : 689;

  return {
    id: `mord-exam-veh-${category}`,
    year: 2025,
    mileageKm: 18420,
    purchasePrice: 0,
    currentValue: 0,
    monthlyUpkeep: 0,
    acquiredDate: '2025-01-01',
    source: 'showroom',
    scenery: 'street',
    plateNumber: `WORD-${category}`,
    fuelType: isMoto ? 'Benzyna' : isTruck || isBus ? 'Diesel' : 'Hybryda',
    fuelPct: 100,
    techPct: 100,
    cleanlinessPct: 100,
    doorsCount: isMoto ? 0 : isBus ? 3 : isTruck ? 2 : 5,
    seatsCount: isMoto ? 2 : isBus ? 42 : isTruck ? 2 : 5,
    ...(isMoto
      ? {
          motoSpec: {
            modelId: `mord_${category.toLowerCase()}`,
            storeSource: 'motocenter' as const,
            motoCategory: (category === 'AM' ? 'motorcycle_budget' : 'motorcycle_brand') as
              | 'motorcycle_budget'
              | 'motorcycle_brand',
            isElectric: false,
            displacementCc: motoCc,
            strokeType: '4T' as const,
            hp: motoHp,
            kw: Math.round(motoHp * 0.735),
            torqueNm: category === 'AM' ? 4 : category === 'A1' ? 12 : category === 'A2' ? 39 : 68,
            topSpeedKmh: motoMaxKmh,
            fuelConsumptionLabel: category === 'AM' ? '2.2 l/100km' : '3.8 l/100km',
            weightKg: category === 'AM' ? 92 : category === 'A1' ? 140 : 182,
            hasHomologation: true,
            homologationCategory: category === 'AM' ? 'L1e' : 'L3e',
            canRegisterInPoland: true,
            requiredLicense: category as 'AM' | 'A1' | 'A2' | 'A',
            documentsIssued: ['Dowód rejestracyjny L', 'OC WORD'],
            colorName: 'WORD Niebieski L',
            colorHex: '#1d4ed8',
            equipmentPackIds: [],
            equipmentPackNames: [],
          },
        }
      : {}),
    isTruckCatC: isTruck || isBus,
    config: {
      brand: isMoto ? 'Yamaha' : isTruck ? 'MAN' : isBus ? 'Solaris' : 'Toyota',
      modelId: `mord_${category.toLowerCase()}`,
      modelName:
        category === 'AM'
          ? 'Neos 50 „L”'
          : category === 'A1'
            ? 'MT-125 „L”'
            : category === 'A2'
              ? 'MT-03 „L”'
              : category === 'A'
                ? 'MT-07 „L”'
                : category === 'C'
                  ? 'TGL 12.250 „L”'
                  : category === 'CE'
                    ? 'TGX 18.480 + Naczepa „L”'
                    : category === 'D'
                      ? 'Urbino 12 „L”'
                      : 'Yaris Hybrid „L”',
      bodyType: 'hatchback',
      trimLevel: 1,
      trimName: `WORD Egzamin Kat. ${formatLicenseCategoryCode(category)}`,
      engineId: 'mord_engine',
      engineLabel: isMoto
        ? `${motoCc} cm³ (${motoHp} KM)`
        : isTruck
          ? 'D08/D26 Diesel'
          : isBus
            ? 'DAF/Cummins Euro 6'
            : '1.5 Hybrid e-CVT',
      drive: isTruck || isBus || isMoto ? 'RWD' : 'FWD',
      hp: isMoto ? motoHp : isTruck ? (category === 'CE' ? 480 : 250) : isBus ? 310 : 116,
      paintId: 'word_blue',
      paintName: 'WORD Niebieski L',
      paintHex: '#1d4ed8',
      paintMetalness: 0.35,
      paintRoughness: 0.35,
      wheelId: 'std',
      wheelHex: '#94a3b8',
      wheelStyle: 'classic',
      blackPack: false,
      caliperId: 'std',
      caliperHex: '#64748b',
      interiorId: 'cloth',
      interiorHex: '#1e293b',
      interiorAccentHex: '#38bdf8',
      isTruckCatC: isTruck || isBus,
      requiredLicenseCategory: category === 'CE' ? 'CE' : category === 'C' ? 'C' : undefined,
      hasTrailer: category === 'CE',
    },
  };
}

export interface MordExamBooking {
  id: string;
  category: MordLicenseCategory;
  examType: MordExamType;
  bookedAtDate: string;
  examDate: string; // YYYY-MM-DD
  examTimeMinutes: number; // e.g. 9*60 + 30
  queueNumber: string; // e.g. "T-042" or "P-117"
  waitDays: number;
  feePaidPln: number;
  centerName: string;
  status: MordBookingStatus;
  /** Assigned desk 1..8 once checked in / called for theory */
  assignedStationNumber: number | null;
  /** Assigned examiner profile for practical exam */
  examiner: MordExaminerProfile | null;
  identityVerified: boolean;
  /** Drawn practical tasks executed exclusively on the maneuvering yard */
  yardTasks?: MordYardTaskId[];
}

export interface MordExamHistoryRecord {
  id: string;
  category: MordLicenseCategory;
  examType: MordExamType;
  date: string;
  timeMinutes: number;
  passed: boolean;
  correctCount?: number;
  wrongCount?: number;
  totalQuestions?: number;
  examinerName?: string;
  summaryNote: string;
}

export interface MordNotification {
  id: string;
  date: string;
  timeMinutes: number;
  title: string;
  body: string;
  read: boolean;
  kind: 'booking' | 'exam' | 'document' | 'info';
}

export interface MordDocumentRecord {
  status: MordDocumentStatus;
  category: MordLicenseCategory;
  passedDate: string | null;
  passedTimeMinutes: number | null;
  examinerName: string | null;
  /** Absolute game-clock minute stamp when passed */
  startedTotalMinutes: number | null;
  /** Absolute game-clock minute stamp when ready (started + 30 min) */
  readyTotalMinutes: number | null;
  issuedDate: string | null;
  pickedUpInOffice: boolean;
}

export interface MordState {
  activeBookings: MordExamBooking[];
  theoryPassedCategories: MordLicenseCategory[];
  practicalPassedCategories: MordLicenseCategory[];
  earnedCategories: MordLicenseCategory[];
  history: MordExamHistoryRecord[];
  notifications: MordNotification[];
  documentB: MordDocumentRecord;
  documents?: Partial<Record<MordLicenseCategory, MordDocumentRecord>>;
  /** Optional driving-school / road-safety prep flag (informational & C/C+E readiness) */
  drivingSchoolCompleted: boolean;
  /** Categories already auto-granted via new-profile auto-license preference */
  autoGrantedCategories?: MordLicenseCategory[];
}

export interface MordTheoryQuestion {
  id: string;
  tier: 'basic' | 'extended';
  /** Categories this question applies to; if omitted, applies to all categories (B, C, CE) */
  categories?: MordLicenseCategory[];
  topic:
    | 'znaki'
    | 'pierwszenstwo'
    | 'skrzyzowania'
    | 'predkosc'
    | 'bezpieczenstwo'
    | 'piesi_rowerzysci'
    | 'awaria'
    | 'pierwsza_pomoc'
    | 'przepisy';
  topicLabel: string;
  visualType:
    | 'sign_stop'
    | 'sign_yield'
    | 'sign_no_overtake'
    | 'sign_speed_50'
    | 'sign_priority_road'
    | 'sign_pedestrian'
    | 'intersection_equal'
    | 'intersection_tram'
    | 'roundabout'
    | 'crosswalk_cyclist'
    | 'highway_corridor'
    | 'emergency_triangle'
    | 'first_aid_cpr'
    | 'rain_braking'
    | 'tunnel_lights';
  question: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
}

export type VehicleCheckElementId =
  | 'engine_oil'
  | 'coolant'
  | 'brake_fluid'
  | 'washer_fluid'
  | 'headlights'
  | 'horn'
  | 'wipers';

export interface MordVehicleCheckTask {
  id: VehicleCheckElementId;
  area: 'under_hood' | 'cockpit_lights';
  examinerPrompt: string;
  title: string;
  verificationHint: string;
}

export interface MordCafeMenuItem {
  id: string;
  name: string;
  pricePln: number;
  energyGain: number;
  stressRelief: number;
  category: 'napoj' | 'przekaska';
}

export const MORD_CAFE_MENU: MordCafeMenuItem[] = [
  { id: 'mord_espresso', name: 'Espresso z ekspresu', pricePln: 9, energyGain: 14, stressRelief: 4, category: 'napoj' },
  { id: 'mord_latte', name: 'Kawa Caffe Latte', pricePln: 13, energyGain: 16, stressRelief: 8, category: 'napoj' },
  { id: 'mord_water', name: 'Woda mineralna z lodówki 0.5L', pricePln: 6, energyGain: 6, stressRelief: 6, category: 'napoj' },
  { id: 'mord_juice', name: 'Sok pomarańczowy świeży', pricePln: 11, energyGain: 12, stressRelief: 7, category: 'napoj' },
  { id: 'mord_panini', name: 'Panini z kurczakiem na ciepło', pricePln: 18, energyGain: 26, stressRelief: 10, category: 'przekaska' },
  { id: 'mord_croissant', name: 'Croissant maślany i czekolada', pricePln: 10, energyGain: 15, stressRelief: 9, category: 'przekaska' },
];

export const MORD_EXAMINERS_POOL: MordExaminerProfile[] = [
  {
    id: 'ex_kowalski',
    firstName: 'Marek',
    lastName: 'Kowalski',
    fullName: 'Marek Kowalski',
    badgeNumber: 'EGN-412',
    personality: 'rzeczowy',
    personalityLabel: 'Rzeczowy i profesjonalny',
    greetingLine:
      'Dzień dobry, nazywam się Marek Kowalski, jestem egzaminatorem państwowym MORD. Poproszę dokument tożsamości. Sprawdzimy obsługę pojazdu, wykonamy zadania na placu manewrowym z wnętrza pojazdu, a następnie krótką trasę egzaminacyjną po mieście.',
    mistakeWarningLine:
      'Uwaga — popełniono błąd na pierwszej próbie (najechanie na linię lub brak właściwej obserwacji w lusterkach). Przysługuje druga próba — proszę ponownie ustawić pojazd na starcie i wykonać cały łuk od początku.',
    passLine:
      'Zadanie wykonane prawidłowo. Zapraszam do dalszej części egzaminu.',
    failLine:
      'Niestety błąd zakończył się wynikiem negatywnym (druga nieudana próba lub potrącenie pachołka). Egzamin zostaje przerwany.',
  },
  {
    id: 'ex_nowakowska',
    firstName: 'Agnieszka',
    lastName: 'Nowakowska',
    fullName: 'Agnieszka Nowakowska',
    badgeNumber: 'EGN-289',
    personality: 'zyczliwy',
    personalityLabel: 'Spokojna i życzliwa',
    greetingLine:
      'Dzień dobry! Agnieszka Nowakowska, egzaminator MORD. Proszę się nie stresować — zweryfikujemy tożsamość, sprawdzimy element pojazdu, przejedziemy plac manewrowy z widokiem z kabiny i lusterek oraz krótką pętlę po mieście.',
    mistakeWarningLine:
      'Spokojnie, ten błąd w pierwszej próbie pozwala na powtórzenie zadania. Wracamy do koperty startowej i wykonujemy cały łuk od początku — proszę pilnować linii w lusterkach podczas cofania.',
    passLine:
      'Zadanie wykonane prawidłowo. Zapraszam do dalszej części egzaminu.',
    failLine:
      'Przykro mi, ale przy drugim błędzie lub po potrąceniu pachołka egzamin zostaje przerwany z wynikiem negatywnym.',
  },
  {
    id: 'ex_zielinski',
    firstName: 'Tomasz',
    lastName: 'Zieliński',
    fullName: 'Tomasz Zieliński',
    badgeNumber: 'EGN-104',
    personality: 'surowy',
    personalityLabel: 'Surowy formalista',
    greetingLine:
      'Dzień dobry. Tomasz Zieliński, egzaminator nadzorujący. Okazujemy dowód tożsamości. Egzamin praktyczny odbywa się z wnętrza pojazdu: najpierw plac manewrowy, a potem krótka trasa miejska pod moim nadzorem.',
    mistakeWarningLine:
      'Błąd w pierwszej próbie kwalifikujący do powtórki. Umożliwiam drugą próbę — proszę ustawić pojazd w polu startowym i wykonać zadanie od początku bez najmniejszego naruszenia.',
    passLine:
      'Zadanie wykonane prawidłowo. Zapraszam do dalszej części egzaminu.',
    failLine:
      'Błąd skutkujący wynikiem negatywnym. Egzamin zostaje natychmiast przerwany.',
  },
  {
    id: 'ex_mazur',
    firstName: 'Krzysztof',
    lastName: 'Mazur',
    fullName: 'Krzysztof Mazur',
    badgeNumber: 'EGN-531',
    personality: 'rzeczowy',
    personalityLabel: 'Doświadczony i opanowany',
    greetingLine:
      'Witam, Krzysztof Mazur, egzaminator państwowy. Sprawdzę dane w systemie MORD, przy pojeździe wylosujemy element kontrolny, a następnie wykonamy manewry na placu i krótką trasę egzaminacyjną po mieście.',
    mistakeWarningLine:
      'Pierwsza próba z błędem pozwalającym na powtórzenie. Proszę ponownie ustawić pojazd w kopercie startowej i przejechać cały łuk od początku.',
    passLine:
      'Zadanie wykonane prawidłowo. Zapraszam do dalszej części egzaminu.',
    failLine:
      'Niestety, doszło do błędu kończącego egzamin wynikiem negatywnym. Proszę zatrzymać pojazd.',
  },
  {
    id: 'ex_kaminska',
    firstName: 'Joanna',
    lastName: 'Kamińska',
    fullName: 'Joanna Kamińska',
    badgeNumber: 'EGN-618',
    personality: 'zyczliwy',
    personalityLabel: 'Konkretna i wspierająca',
    greetingLine:
      'Dzień dobry, Joanna Kamińska, egzaminator MORD. Potwierdzimy tożsamość, sprawdzimy jedno zagadnienie przy pojeździe i wykonamy egzamin praktyczny na placu manewrowym.',
    mistakeWarningLine:
      'W pierwszej próbie wystąpił błąd podlegający powtórce. Proszę wrócić na stanowisko startowe i w drugiej próbie wykonać cały łuk od początku.',
    passLine:
      'Zadanie wykonane prawidłowo. Zapraszam do dalszej części egzaminu.',
    failLine:
      'Niestety zadanie na placu manewrowym zakończyło się wynikiem negatywnym. Egzamin zostaje przerwany.',
  },
];

export const MORD_VEHICLE_CHECK_TASKS: MordVehicleCheckTask[] = [
  {
    id: 'engine_oil',
    area: 'under_hood',
    title: 'Poziom oleju silnikowego',
    examinerPrompt:
      'Proszę wskazać pod maską element służący do sprawdzenia poziomu oleju silnikowego (bagnet / wskaźnik oleju).',
    verificationHint: 'Prawidłowy poziom oleju sprawdzamy na równej nawierzchni przy wyłączonym silniku — między znakami MIN a MAX na bagnecie.',
  },
  {
    id: 'coolant',
    area: 'under_hood',
    title: 'Poziom płynu chłodniczego',
    examinerPrompt:
      'Proszę wskazać pod maską zbiornik wyrównawczy płynu chłodniczego.',
    verificationHint: 'Poziom płynu chłodniczego odczytujemy na zimnym silniku pomiędzy oznaczeniami MIN i MAX na przezroczystym zbiorniku.',
  },
  {
    id: 'brake_fluid',
    area: 'under_hood',
    title: 'Poziom płynu hamulcowego',
    examinerPrompt:
      'Proszę wskazać pod maską zbiornik płynu hamulcowego.',
    verificationHint: 'Zbiornik płynu hamulcowego znajduje się przy podszybiu po stronie kierowcy — poziom musi mieścić się między MIN i MAX.',
  },
  {
    id: 'washer_fluid',
    area: 'under_hood',
    title: 'Płyn do spryskiwaczy',
    examinerPrompt:
      'Proszę wskazać pod maską wlew zbiornika płynu do spryskiwaczy szyb.',
    verificationHint: 'Wlew płynu do spryskiwaczy oznaczony jest niebieskim korkiem z symbolem szyby i strumienia wody.',
  },
  {
    id: 'headlights',
    area: 'cockpit_lights',
    title: 'Sprawdzenie działania świateł',
    examinerPrompt:
      'Proszę uruchomić i sprawdzić działanie świateł mijania oraz kierunkowskazów w samochodzie egzaminacyjnym.',
    verificationHint: 'Światła mijania włącza się pokrętłem po lewej stronie kierownicy — kontrolka zielona na desce potwierdza włączenie.',
  },
  {
    id: 'horn',
    area: 'cockpit_lights',
    title: 'Sprawdzenie sygnału dźwiękowego',
    examinerPrompt:
      'Proszę sprawdzić działanie sygnału dźwiękowego (klaksonu) pojazdu.',
    verificationHint: 'Sygnał dźwiękowy uruchamiamy naciskając środkową część kierownicy z symbolem trąbki.',
  },
  {
    id: 'wipers',
    area: 'cockpit_lights',
    title: 'Sprawdzenie działania wycieraczek',
    examinerPrompt:
      'Proszę uruchomić i sprawdzić prawidłowe działanie wycieraczek przedniej szyby.',
    verificationHint: 'Wycieraczki obsługuje prawa dźwignia przy kierownicy — sprawdzamy płynność pracy piór na szybie.',
  },
];

// ============================================================================
// LARGE RANDOMIZED STATE THEORY QUESTION BANK (72 REALISTIC 3-OPTION QUESTIONS)
// Covers: Podstawowe zasady ruchu drogowego, Znaki i sygnalizacja, Pierwszeństwo,
// Ograniczenia prędkości, Bezpieczne zachowanie, Podstawowa wiedza o pojazdach,
// Sytuacje drogowe na mapie gry, oraz zasady kategorii B, C i C+E.
// ============================================================================

export const MORD_THEORY_QUESTION_BANK: MordTheoryQuestion[] = [
  // --- PODSTAWOWE ZASADY RUCHU DROGOWEGO & ZNAKI I SYGNALIZACJA ---
  {
    id: 'b_stop_1',
    tier: 'basic',
    topic: 'znaki',
    topicLabel: 'Znaki drogowe',
    visualType: 'sign_stop',
    question: 'Zbliżasz się do skrzyżowania ze znakiem B-20 „STOP”, ale na drodze poprzecznej nic nie jedzie. Jak musisz się zachować?',
    options: [
      'Zwolnić do 10 km/h i przejechać bez zatrzymania',
      'Bezwzględnie zatrzymać pojazd przed linią zatrzymania lub w miejscu dobrej widoczności',
      'Zatrzymać się tylko wtedy, gdy nadjeżdża pojazd z prawej strony',
    ],
    correctIndex: 1,
    explanation: 'Znak B-20 „STOP” nakazuje bezwzględne zatrzymanie pojazdu przed wjazdem na skrzyżowanie nawet przy pustej drodze.',
  },
  {
    id: 'b_yield_2',
    tier: 'basic',
    topic: 'znaki',
    topicLabel: 'Znaki drogowe',
    visualType: 'sign_yield',
    question: 'Co oznacza żółty trójkątny znak A-7 ustawiony wierzchołkiem w dół przed skrzyżowaniem?',
    options: [
      'Ustąp pierwszeństwa pojazdom jadącym drogą z pierwszeństwem',
      'Droga z pierwszeństwem przejazdu',
      'Zakaz wjazdu wszystkich pojazdów',
    ],
    correctIndex: 0,
    explanation: 'Znak A-7 oznacza obowiązek ustąpienia pierwszeństwa uczestnikom ruchu na drodze z pierwszeństwem.',
  },
  {
    id: 'b_speed_3',
    tier: 'basic',
    topic: 'predkosc',
    topicLabel: 'Ograniczenia prędkości',
    visualType: 'sign_speed_50',
    question: 'Jaka jest dopuszczalna prędkość samochodu osobowego w obszarze zabudowanym w Polsce przez całą dobę (jeśli znaki nie stanowią inaczej)?',
    options: ['50 km/h w dzień i 60 km/h w nocy', '50 km/h przez całą dobę', '60 km/h przez całą dobę'],
    correctIndex: 1,
    explanation: 'W obszarze zabudowanym obowiązuje limit 50 km/h przez całą dobę.',
  },
  {
    id: 'b_equal_4',
    tier: 'basic',
    topic: 'skrzyzowania',
    topicLabel: 'Pierwszeństwo przejazdu',
    visualType: 'intersection_equal',
    question: 'Na skrzyżowaniu równorzędnym (brak znaków pierwszeństwa i sygnalizacji) jedziesz prosto, a z Twojej prawej strony nadjeżdża samochód. Kto ma pierwszeństwo?',
    options: [
      'Ty, ponieważ jedziesz prosto',
      'Pojazd nadjeżdżający z Twojej prawej strony',
      'Ten, kto porusza się szybciej',
    ],
    correctIndex: 1,
    explanation: 'Na skrzyżowaniu równorzędnym obowiązuje zasada prawej ręki — ustępujesz pojazdowi nadjeżdżającemu z prawej strony.',
  },
  {
    id: 'b_pedestrian_5',
    tier: 'basic',
    topic: 'piesi_rowerzysci',
    topicLabel: 'Piesi i rowerzyści',
    visualType: 'sign_pedestrian',
    question: 'Pieszy właśnie wchodzi na oznakowane przejście dla pieszych w centrum Miasta Głównego. Jak masz obowiązek postąpić?',
    options: [
      'Użyć sygnału dźwiękowego, aby pieszy poczekał na chodniku',
      'Zmniejszyć prędkość i ustąpić pierwszeństwa pieszemu wchodzącemu na przejście',
      'Przyspieszyć, aby zdążyć przejechać przed pieszym',
    ],
    correctIndex: 1,
    explanation: 'Kierujący ma obowiązek ustąpić pierwszeństwa pieszemu znajdującemu się na przejściu oraz wchodzącemu na to przejście.',
  },
  {
    id: 'b_overtake_6',
    tier: 'basic',
    topic: 'znaki',
    topicLabel: 'Znaki drogowe',
    visualType: 'sign_no_overtake',
    question: 'Za znakiem B-25 „Zakaz wyprzedzania” na drodze koło Wsi Lipowa jedzie przed Tobą ciągnik rolniczy. Czy możesz go wyprzedzić?',
    options: [
      'Tak, jeśli nie przekroczysz dozwolonej prędkości',
      'Nie — znak B-25 zabrania wyprzedzania pojazdów silnikowych wielośladowych',
      'Tak, pod warunkiem włączenia świateł awaryjnych',
    ],
    correctIndex: 1,
    explanation: 'Znak B-25 zakazuje wyprzedzania pojazdów silnikowych wielośladowych (w tym ciągników rolniczych).',
  },
  {
    id: 'b_priority_7',
    tier: 'basic',
    topic: 'pierwszenstwo',
    topicLabel: 'Pierwszeństwo przejazdu',
    visualType: 'sign_priority_road',
    question: 'Widzisz żółty romb w białej obwódce (znak D-1). O czym informuje ten znak?',
    options: [
      'Informuje o końcu drogi z pierwszeństwem',
      'Oznacza początek lub kontynuację drogi z pierwszeństwem przejazdu',
      'Nakazuje jazdę prosto na najbliższym skrzyżowaniu',
    ],
    correctIndex: 1,
    explanation: 'Znak D-1 oznacza drogę z pierwszeństwem przejazdu.',
  },
  {
    id: 'b_roundabout_8',
    tier: 'basic',
    topic: 'skrzyzowania',
    topicLabel: 'Skrzyżowania i ronda',
    visualType: 'roundabout',
    question: 'Wjeżdżasz na rondo w Gryfowie oznakowane wspólnie znakami C-12 („Ruch okrężny”) oraz A-7 („Ustąp pierwszeństwa”). Komu ustępujesz?',
    options: [
      'Nikomu — wjeżdżający na rondo ma zawsze pierwszeństwo',
      'Pojazdom znajdującym się już na obwiedni ronda',
      'Wyłącznie pojazdom ciężarowym',
    ],
    correctIndex: 1,
    explanation: 'Znak A-7 przed rondem C-12 zobowiązuje wjeżdżającego do ustąpienia pierwszeństwa pojazdom poruszającym się po rondzie.',
  },
  {
    id: 'b_cyclist_9',
    tier: 'basic',
    topic: 'piesi_rowerzysci',
    topicLabel: 'Piesi i rowerzyści',
    visualType: 'crosswalk_cyclist',
    question: 'Skręcasz w prawo w drogę poprzeczną i przecinasz drogę dla rowerów, po której jedzie rowerzysta prosto. Kto ma pierwszeństwo?',
    options: [
      'Rowerzysta jadący na wprost po drodze dla rowerów',
      'Samochód jako pojazd silnikowy',
      'Kierowca samochodu, jeśli wcześniej włączył kierunkowskaz',
    ],
    correctIndex: 0,
    explanation: 'Kierujący pojazdem skręcając w drogę poprzeczną jest obowiązany ustąpić pierwszeństwa rowerzyście jadącemu na wprost.',
  },
  {
    id: 'b_rain_10',
    tier: 'basic',
    topic: 'bezpieczenstwo',
    topicLabel: 'Bezpieczne zachowanie',
    visualType: 'rain_braking',
    question: 'Podczas intensywnego deszczu na trasie nadmorskiej do Zatoki Bursztynowej jezdnia jest mokra i śliska. Co powinieneś zrobić?',
    options: [
      'Gwałtownie hamować przed każdym zakrętem',
      'Zmniejszyć prędkość, zwiększyć odstęp i unikać gwałtownych ruchów kierownicą',
      'Przyspieszyć, aby opony szybciej odprowadzały wodę',
    ],
    correctIndex: 1,
    explanation: 'Na mokrej nawierzchni droga hamowania znacznie rośnie, dlatego należy zwolnić i zachować większy odstęp.',
  },
  {
    id: 'b_lights_11',
    tier: 'basic',
    topic: 'przepisy',
    topicLabel: 'Podstawowe zasady ruchu',
    visualType: 'tunnel_lights',
    question: 'W jakich godzinach kierujący pojazdem w Polsce ma obowiązek używać świateł mijania (lub świateł do jazdy dziennej przy dobrej przejrzystości powietrza w dzień)?',
    options: [
      'Tylko od zmierzchu do świtu',
      'Przez całą dobę przez cały rok',
      'Wyłącznie w okresie jesienno-zimowym',
    ],
    correctIndex: 1,
    explanation: 'W Polsce obowiązuje całoroczny, całodobowy obowiązek jazdy z włączonymi światłami.',
  },
  {
    id: 'b_phone_12',
    tier: 'basic',
    topic: 'bezpieczenstwo',
    topicLabel: 'Bezpieczne zachowanie',
    visualType: 'sign_speed_50',
    question: 'Czy podczas kierowania pojazdem wolno trzymać telefon w dłoni, aby sprawdzić mapę lub wiadomości?',
    options: [
      'Tak, jeśli jedziesz wolniej niż 40 km/h',
      'Nie — korzystanie z telefonu wymagające trzymania go w ręku podczas jazdy jest zabronione',
      'Tak, jeśli jedziesz prostym odcinkiem poza miastem',
    ],
    correctIndex: 1,
    explanation: 'Podczas jazdy telefon może być obsługiwany wyłącznie przez zestaw głośnomówiący lub w uchwycie bez trzymania w dłoni.',
  },
  {
    id: 'b_seatbelt_13',
    tier: 'basic',
    topic: 'bezpieczenstwo',
    topicLabel: 'Bezpieczne zachowanie',
    visualType: 'rain_braking',
    question: 'Czy pasażerowie siedzący na tylnych siedzeniach samochodu osobowego mają obowiązek zapinania pasów bezpieczeństwa?',
    options: [
      'Tak — obowiązek zapinania pasów dotyczy wszystkich miejsc wyposażonych w pasy bezpieczeństwa',
      'Nie, na tylnej kanapie pasy są dobrowolne',
      'Tylko podczas jazdy po autostradzie lub drodze ekspresowej',
    ],
    correctIndex: 0,
    explanation: 'Kierujący i wszyscy pasażerowie muszą mieć zapięte pasy bezpieczeństwa niezależnie od zajmowanego miejsca.',
  },
  {
    id: 'b_overtake_crosswalk_14',
    tier: 'basic',
    topic: 'piesi_rowerzysci',
    topicLabel: 'Bezpieczeństwo pieszych',
    visualType: 'sign_pedestrian',
    question: 'Samochód na sąsiednim pasie zatrzymał się przed przejściem dla pieszych w Nowym Mieście Bursztynowym. Czy wolno Ci go ominąć?',
    options: [
      'Tak, jeśli na Twoim pasie nie widać pieszego',
      'Bezwzględnie nie — omijanie pojazdu, który zatrzymał się w celu ustąpienia pierwszeństwa pieszemu, jest zabronione',
      'Tak, ale z prędkością do 20 km/h',
    ],
    correctIndex: 1,
    explanation: 'Omijanie pojazdu ustępującego pierwszeństwa pieszemu na przejściu lub wyprzedzanie na przejściu jest surowo zabronione.',
  },
  {
    id: 'b_highway_speed_15',
    tier: 'basic',
    categories: ['B'],
    topic: 'predkosc',
    topicLabel: 'Ograniczenia prędkości (Kat. B)',
    visualType: 'highway_corridor',
    question: 'Jaka jest maksymalna dopuszczalna prędkość samochodu osobowego (do 3,5 t) na autostradzie A1/A2 w Polsce?',
    options: ['120 km/h', '130 km/h', '140 km/h'],
    correctIndex: 2,
    explanation: 'Na polskich autostradach dopuszczalna prędkość samochodu osobowego wynosi 140 km/h.',
  },
  {
    id: 'b_alcohol_16',
    tier: 'basic',
    topic: 'przepisy',
    topicLabel: 'Podstawowe zasady ruchu',
    visualType: 'sign_stop',
    question: 'Od jakiego stężenia alkoholu we krwi prowadzenie pojazdu w Polsce stanowi już wykroczenie (stan po użyciu alkoholu)?',
    options: ['Od 0,2 promila', 'Od 0,5 promila', 'Od 0,8 promila'],
    correctIndex: 0,
    explanation: 'Stan po użyciu alkoholu wynosi od 0,2 do 0,5 promila (wykroczenie), a powyżej 0,5 promila to stan nietrzeźwości (przestępstwo).',
  },
  {
    id: 'b_triangle_17',
    tier: 'basic',
    topic: 'awaria',
    topicLabel: 'Sytuacje awaryjne',
    visualType: 'emergency_triangle',
    question: 'W jakiej odległości za uszkodzonym pojazdem na autostradzie lub drodze ekspresowej należy ustawić ostrzegawczy trójkąt odblaskowy?',
    options: ['10–20 metrów za pojazdem', '30–50 metrów za pojazdem', '100 metrów za pojazdem'],
    correctIndex: 2,
    explanation: 'Na autostradzie i drodze ekspresowej trójkąt ostrzegawczy ustawia się 100 m za pojazdem i włącza światła awaryjne.',
  },
  {
    id: 'b_first_aid_18',
    tier: 'basic',
    topic: 'pierwsza_pomoc',
    topicLabel: 'Pierwsza pomoc',
    visualType: 'first_aid_cpr',
    question: 'Jaki jest prawidłowy stosunek uciśnięć klatki piersiowej do oddechów ratowniczych podczas resuscytacji osoby dorosłej?',
    options: ['15 uciśnięć i 2 oddechy', '30 uciśnięć i 2 oddechy', '40 uciśnięć i 4 oddechy'],
    correctIndex: 1,
    explanation: 'Podczas RKO u osoby dorosłej wykonuje się cykle 30 uciśnięć klatki piersiowej i 2 oddechów ratowniczych.',
  },
  {
    id: 'b_bike_gap_19',
    tier: 'basic',
    topic: 'piesi_rowerzysci',
    topicLabel: 'Piesi i rowerzyści',
    visualType: 'crosswalk_cyclist',
    question: 'Jaki minimalny odstęp boczny musisz zachować podczas wyprzedzania rowerzysty lub motorowerzysty?',
    options: ['Co najmniej 0,5 metra', 'Co najmniej 1 metr', 'Co najmniej 2,5 metra'],
    correctIndex: 1,
    explanation: 'Przepisy wymagają zachowania odstępu nie mniejszego niż 1 metr od wyprzedzanego jednośladu.',
  },
  {
    id: 'b_traffic_side_20',
    tier: 'basic',
    topic: 'przepisy',
    topicLabel: 'Podstawowe zasady ruchu',
    visualType: 'highway_corridor',
    question: 'Którą stroną jezdni dwukierunkowej ma obowiązek poruszać się kierujący pojazdem w Polsce?',
    options: [
      'Blisko prawej krawędzi jezdni (ruch prawostronny)',
      'Środkiem jezdni niezależnie od liczby pasów',
      'Lewym pasem ruchu przez cały czas',
    ],
    correctIndex: 0,
    explanation: 'W Polsce obowiązuje ruch prawostronny — kierujący jest obowiązany jechać możliwie blisko prawej krawędzi jezdni.',
  },
  {
    id: 'b_green_arrow_21',
    tier: 'basic',
    topic: 'znaki',
    topicLabel: 'Sygnalizacja świetlna',
    visualType: 'sign_stop',
    question: 'Na sygnalizatorze S-2 świeci się sygnał czerwony wraz z zieloną strzałką do skrętu w prawo. Pod jakim warunkiem możesz skręcić?',
    options: [
      'Możesz przejechać płynnie bez zatrzymywania się',
      'Musisz najpierw bezwzględnie zatrzymać się przed sygnalizatorem i upewnić się, że nie utrudnisz ruchu pieszym ani pojazdom',
      'Możesz skręcić tylko wtedy, gdy za Tobą stoi inny samochód',
    ],
    correctIndex: 1,
    explanation: 'Zielona strzałka warunkowa wymaga całkowitego zatrzymania pojazdu przed sygnalizatorem i ustąpienia pierwszeństwa pieszym oraz pojazdom.',
  },
  {
    id: 'b_yellow_blink_22',
    tier: 'basic',
    topic: 'znaki',
    topicLabel: 'Sygnalizacja świetlna',
    visualType: 'intersection_equal',
    question: 'Dojeżdżasz wieczorem do skrzyżowania w Mieście Głównym, na którym sygnalizator nadaje pulsacyjny sygnał żółty. Co to oznacza?',
    options: [
      'Bezwzględny nakaz zatrzymania się przed skrzyżowaniem',
      'Sygnalizacja jest wyłączona — zachowaj szczególną ostrożność i stosuj się do znaków drogowych (lub reguły prawej ręki)',
      'Masz bezwzględne pierwszeństwo przejazdu ze wszystkich kierunków',
    ],
    correctIndex: 1,
    explanation: 'Migający sygnał żółty ostrzega o niebezpieczeństwie i informuje, że pierwszeństwo regulują znaki drogowe lub zasady ogólne.',
  },
  {
    id: 'b_solid_line_23',
    tier: 'basic',
    topic: 'znaki',
    topicLabel: 'Znaki poziome',
    visualType: 'sign_no_overtake',
    question: 'Czy podczas jazdy wolno najeżdżać na podwójną linię ciągłą (znak P-4) rozdzielającą pasy ruchu?',
    options: [
      'Tak, jeśli wyprzedzasz powolny samochód osobowy',
      'Nie — przekraczanie i najeżdżanie na podwójną linię ciągłą jest zabronione',
      'Tak, jeśli z naprzeciwka nic nie jedzie',
    ],
    correctIndex: 1,
    explanation: 'Znak poziomy P-4 (linia podwójna ciągła) bezwzględnie zakazuje przejeżdżania przez tę linię i najeżdżania na nią.',
  },
  {
    id: 'b_living_zone_24',
    tier: 'basic',
    topic: 'predkosc',
    topicLabel: 'Ograniczenia prędkości',
    visualType: 'sign_pedestrian',
    question: 'Wjeżdżasz na osiedle oznaczone niebieskim znakiem D-40 „Strefa zamieszkania”. Jaka maksymalna prędkość tam obowiązuje i kto ma pierwszeństwo?',
    options: [
      'Maksymalnie 20 km/h, a piesi mogą korzystać z całej szerokości drogi i mają pierwszeństwo przed pojazdami',
      'Maksymalnie 50 km/h, a piesi mogą chodzić tylko po wyznaczonych pasach',
      'Maksymalnie 40 km/h, a samochody mają pierwszeństwo przed pieszymi',
    ],
    correctIndex: 0,
    explanation: 'W strefie zamieszkania dopuszczalna prędkość to 20 km/h, a pieszy ma zawsze pierwszeństwo przed pojazdem.',
  },
  {
    id: 'b_left_turn_25',
    tier: 'basic',
    topic: 'pierwszenstwo',
    topicLabel: 'Pierwszeństwo przejazdu',
    visualType: 'intersection_equal',
    question: 'Zamierzasz skręcić w lewo na skrzyżowaniu, a z naprzeciwka jedzie samochód jadący prosto (oboje macie zielone światło). Kto jedzie pierwszy?',
    options: [
      'Ty, ponieważ skręt w lewo ma pierwszeństwo',
      'Pojazd jadący z naprzeciwka na wprost (oraz skręcający w prawo) ma pierwszeństwo przed skręcającym w lewo',
      'Ten, kto pierwszy wjedzie na środek skrzyżowania',
    ],
    correctIndex: 1,
    explanation: 'Kierujący skręcający w lewo ma obowiązek ustąpić pierwszeństwa pojazdowi jadącemu z kierunku przeciwnego na wprost lub skręcającemu w prawo.',
  },
  {
    id: 'b_joining_traffic_26',
    tier: 'basic',
    topic: 'pierwszenstwo',
    topicLabel: 'Włączanie się do ruchu',
    visualType: 'sign_yield',
    question: 'Wyjeżdżasz z parkingu pod sklepem Żabka lub ze stacji paliw Orlen na drogę publiczną. Jakie obowiązki na Tobie ciążą?',
    options: [
      'Włączasz się do ruchu — musisz zachować szczególną ostrożność i ustąpić pierwszeństwa wszystkim uczestnikom ruchu na drodze',
      'Masz pierwszeństwo przed pojazdami nadjeżdżającymi z lewej strony',
      'Wystarczy włączyć kierunkowskaz, aby inni musieli Cię wpuścić',
    ],
    correctIndex: 0,
    explanation: 'Wyjazd z nieruchomości, parkingu lub stacji paliw na drogę jest włączaniem się do ruchu i wymaga ustąpienia pierwszeństwa wszystkim innym uczestnikom.',
  },
  {
    id: 'b_emergency_veh_27',
    tier: 'basic',
    topic: 'bezpieczenstwo',
    topicLabel: 'Pojazd uprzywilejowany',
    visualType: 'highway_corridor',
    question: 'Słyszysz sygnał dźwiękowy i widzisz niebieskie światła błyskowe nadjeżdżającego radiowozu lub karetki. Co masz obowiązek zrobić?',
    options: [
      'Kontynuować jazdę ze stałą prędkością, jeśli masz zielone światło',
      'Ułatwić przejazd pojazdowi uprzywilejowanemu, w szczególności poprzez niezwłoczne usunięcie się z jego drogi, a w razie potrzeby zatrzymanie się',
      'Przyspieszyć, aby jechać przed karetką',
    ],
    correctIndex: 1,
    explanation: 'Uczestnik ruchu jest obowiązany ułatwić przejazd pojazdu uprzywilejowanego ustępując mu drogi.',
  },
  {
    id: 'b_rural_speed_28',
    tier: 'basic',
    categories: ['B'],
    topic: 'predkosc',
    topicLabel: 'Ograniczenia prędkości (Kat. B)',
    visualType: 'sign_speed_50',
    question: 'Jaka jest dopuszczalna prędkość samochodu osobowego poza obszarem zabudowanym na jednojezdniowej drodze dwukierunkowej (np. między Miastem Głównym a Wsią Brzozówka)?',
    options: ['70 km/h', '90 km/h', '110 km/h'],
    correctIndex: 1,
    explanation: 'Na drodze jednojezdniowej dwukierunkowej poza obszarem zabudowanym limit dla samochodu osobowego wynosi 90 km/h.',
  },
  {
    id: 'b_expressway_speed_29',
    tier: 'basic',
    categories: ['B'],
    topic: 'predkosc',
    topicLabel: 'Ograniczenia prędkości (Kat. B)',
    visualType: 'highway_corridor',
    question: 'Jaka jest maksymalna dopuszczalna prędkość samochodu osobowego na dwujezdniowej drodze ekspresowej (np. trasie S7 lub S8 na mapie)?',
    options: ['100 km/h', '120 km/h', '140 km/h'],
    correctIndex: 1,
    explanation: 'Na drodze ekspresowej dwujezdniowej dopuszczalna prędkość samochodu osobowego wynosi 120 km/h.',
  },
  {
    id: 'b_reversing_30',
    tier: 'basic',
    topic: 'bezpieczenstwo',
    topicLabel: 'Manewr cofania',
    visualType: 'roundabout',
    question: 'O czym musisz pamiętać wykonując manewr cofania pojazdem (zarówno na placu manewrowym WORD, jak i w ruchu)?',
    options: [
      'Podczas cofania masz pierwszeństwo przed pieszymi',
      'Musisz ustąpić pierwszeństwa innemu pojazdowi lub uczestnikowi ruchu oraz sprawdzić w lusterkach i przez szybę, czy za pojazdem nie ma przeszkody',
      'Podczas cofania należy patrzeć wyłącznie przed maskę pojazdu',
    ],
    correctIndex: 1,
    explanation: 'Przy cofaniu należy zachować szczególną ostrożność, obserwować otoczenie przez lusterka i tylną szybę oraz ustąpić pierwszeństwa.',
  },
  {
    id: 'b_no_reverse_31',
    tier: 'basic',
    topic: 'przepisy',
    topicLabel: 'Podstawowe zasady ruchu',
    visualType: 'tunnel_lights',
    question: 'W których z wymienionych miejsc cofanie pojazdem jest bezwzględnie zabronione?',
    options: [
      'Na parkingu pod sklepem oraz w garażu',
      'W tunelu, na moście, wiadukcie, autostradzie oraz drodze ekspresowej',
      'Na każdej drodze poza obszarem zabudowanym',
    ],
    correctIndex: 1,
    explanation: 'Przepisy kategorycznie zabraniają cofania w tunelach, na mostach, wiaduktach, autostradach i drogach ekspresowych.',
  },
  {
    id: 'b_veh_tire_32',
    tier: 'basic',
    topic: 'bezpieczenstwo',
    topicLabel: 'Podstawowa wiedza o pojazdach',
    visualType: 'rain_braking',
    question: 'Jaka jest minimalna dopuszczalna przepisami głębokość bieżnika opony w pojeździe (jeśli opona nie ma wskaźnika TWI na innej wysokości)?',
    options: ['0,5 mm', '1,6 mm', '4,0 mm'],
    correctIndex: 1,
    explanation: 'Minimalna dopuszczalna głębokość rzeźby bieżnika opony wynosi 1,6 mm.',
  },
  {
    id: 'b_veh_oil_light_33',
    tier: 'basic',
    topic: 'awaria',
    topicLabel: 'Podstawowa wiedza o pojazdach',
    visualType: 'emergency_triangle',
    question: 'Podczas jazdy na desce rozdzielczej zapala się czerwona kontrolka z symbolem olejarki (ciśnienie oleju silnikowego). Co należy zrobić?',
    options: [
      'Jechać dalej do najbliższego miasta i sprawdzić olej wieczorem',
      'Niezwłocznie zatrzymać pojazd w bezpiecznym miejscu i wyłączyć silnik, aby nie dopuścić do jego zatarcia',
      'Włączyć wycieraczki i dolać płynu do spryskiwaczy',
    ],
    correctIndex: 1,
    explanation: 'Czerwona kontrolka oleju oznacza brak właściwego ciśnienia smarowania — dalsza praca silnika grozi jego natychmiastowym zniszczeniem.',
  },
  {
    id: 'b_veh_mirrors_34',
    tier: 'basic',
    topic: 'bezpieczenstwo',
    topicLabel: 'Podstawowa wiedza o pojazdach',
    visualType: 'sign_speed_50',
    question: 'Kiedy kierowca powinien wyregulować fotel, zagłówek oraz lusterka wsteczne w pojeździe?',
    options: [
      'Przed ruszeniem z miejsca, jeszcze na postoju',
      'W trakcie jazdy po osiągnięciu prędkości 50 km/h',
      'Tylko przed jazdą nocną',
    ],
    correctIndex: 0,
    explanation: 'Prawidłową pozycję za kierownicą oraz ustawienie lusterek reguluje się zawsze przed rozpoczęciem jazdy.',
  },
  {
    id: 'b_veh_extinguisher_35',
    tier: 'basic',
    topic: 'awaria',
    topicLabel: 'Podstawowa wiedza o pojazdach',
    visualType: 'emergency_triangle',
    question: 'Jakie elementy wyposażenia bezpieczeństwa muszą obowiązkowo znajdować się w każdym zarejestrowanym w Polsce samochodzie?',
    options: [
      'Sprawna gaśnica oraz trójkąt ostrzegawczy ze znakiem homologacji',
      'Komplet łańcuchów śniegowych przez cały rok oraz lina holownicza',
      'Zapasowy akumulator i dwa lewarki hydrauliczne',
    ],
    correctIndex: 0,
    explanation: 'Obowiązkowym wyposażeniem pojazdu w Polsce są gaśnica umieszczona w łatwo dostępnym miejscu oraz trójkąt ostrzegawczy.',
  },
  {
    id: 'b_map_mountain_36',
    tier: 'basic',
    topic: 'bezpieczenstwo',
    topicLabel: 'Sytuacje drogowe na mapie gry',
    visualType: 'tunnel_lights',
    question: 'Zjeżdżasz długim, stromym odcinkiem górskiej drogi DK-28 na północy mapy. Jak powinieneś bezpiecznie utrzymywać prędkość pojazdu?',
    options: [
      'Wrzucić bieg jałowy („luz”) lub wcisnąć sprzęgło i cały czas trzymać nogę na hamulcu',
      'Hamować silnikiem, redukując bieg na niższy, i wspomagać się hamulcem roboczym',
      'Wyłączyć zapłon silnika, aby zaoszczędzić paliwo na zjeździe',
    ],
    correctIndex: 1,
    explanation: 'Na długich zjazdach górskich należy hamować silnikiem na niższym biegu, aby nie przegrzać układu hamulcowego.',
  },
  {
    id: 'b_map_rail_37',
    tier: 'basic',
    topic: 'znaki',
    topicLabel: 'Znaki drogowe',
    visualType: 'sign_stop',
    question: 'Zbliżasz się do przejazdu kolejowego, przed którym pulsuje czerwone światło na sygnalizatorze, ale zapory jeszcze nie zaczęły opadać. Czy możesz wjechać?',
    options: [
      'Tak, dopóki rogatki są w górze',
      'Bezwzględnie nie — wjazd na przejazd przy migającym czerwonym sygnale jest surowo zabroniony',
      'Tak, jeśli nie widać nadjeżdżającego pociągu',
    ],
    correctIndex: 1,
    explanation: 'Czerwony sygnał migający na przejeździe kolejowym bezwzględnie zakazuje wjazdu za sygnalizator.',
  },
  {
    id: 'b_cat_b_dmc_38',
    tier: 'basic',
    categories: ['B'],
    topic: 'przepisy',
    topicLabel: 'Uprawnienia kategorii B',
    visualType: 'sign_speed_50',
    question: 'Jaką maksymalną dopuszczalną masę całkowitą (DMC) może mieć samochód osobowy lub dostawczy prowadzony na podstawie prawa jazdy kategorii B?',
    options: ['Do 2,5 tony', 'Do 3,5 tony', 'Do 7,5 tony'],
    correctIndex: 1,
    explanation: 'Prawo jazdy kategorii B uprawnia do kierowania pojazdem samochodowym o dopuszczalnej masie całkowitej nieprzekraczającej 3,5 t.',
  },
  {
    id: 'b_cat_b_trailer_39',
    tier: 'basic',
    categories: ['B'],
    topic: 'przepisy',
    topicLabel: 'Uprawnienia kategorii B',
    visualType: 'sign_speed_50',
    question: 'Jaką przyczepę lekką wolno ciągnąć samochodem osobowym posiadając wyłącznie prawo jazdy kategorii B?',
    options: [
      'Przyczepę lekką o dopuszczalnej masie całkowitej (DMC) do 750 kg',
      'Każdą naczepę ciężarową do 24 ton',
      'Na kategorii B nie wolno ciągnąć żadnej przyczepy',
    ],
    correctIndex: 0,
    explanation: 'Kategoria B zawsze uprawnia do ciągnięcia przyczepy lekkiej o DMC do 750 kg.',
  },

  // --- PYTANIA PODSTAWOWE DLA KATEGORII C ORAZ C+E ---
  {
    id: 'c_speed_highway_40',
    tier: 'basic',
    categories: ['C', 'CE'],
    topic: 'predkosc',
    topicLabel: 'Ograniczenia prędkości (Kat. C / C+E)',
    visualType: 'highway_corridor',
    question: 'Jaka jest maksymalna dopuszczalna prędkość samochodu ciężarowego powyżej 3,5 t (lub zespołu z naczepą) na autostradzie A1/A2 i drodze ekspresowej S7/S8 w Polsce?',
    options: ['80 km/h', '100 km/h', '120 km/h'],
    correctIndex: 0,
    explanation: 'Samochód ciężarowy o DMC powyżej 3,5 t oraz zespół pojazdów może poruszać się po autostradzie i drodze ekspresowej maksymalnie 80 km/h.',
  },
  {
    id: 'c_speed_rural_41',
    tier: 'basic',
    categories: ['C', 'CE'],
    topic: 'predkosc',
    topicLabel: 'Ograniczenia prędkości (Kat. C / C+E)',
    visualType: 'sign_speed_50',
    question: 'Jaka jest maksymalna dopuszczalna prędkość samochodu ciężarowego powyżej 3,5 t na zwykłej jednojezdniowej drodze poza obszarem zabudowanym?',
    options: ['70 km/h', '90 km/h', '100 km/h'],
    correctIndex: 0,
    explanation: 'Poza obszarem zabudowanym na drodze jednojezdniowej pojazd ciężarowy powyżej 3,5 t obowiązuje limit 70 km/h.',
  },
  {
    id: 'c_tacho_break_42',
    tier: 'basic',
    categories: ['C', 'CE'],
    topic: 'przepisy',
    topicLabel: 'Czas pracy kierowcy (Kat. C / C+E)',
    visualType: 'highway_corridor',
    question: 'Po jakim maksymalnym czasie ciągłego prowadzenia samochodu ciężarowego kierowca musi zrobić przerwę trwającą co najmniej 45 minut?',
    options: ['Po 4,5 godziny jazdy', 'Po 7 godzinach jazdy', 'Po 9 godzinach jazdy'],
    correctIndex: 0,
    explanation: 'Zgodnie z przepisami o czasie pracy kierowców po 4,5 godziny jazdy wymagana jest co najmniej 45-minutowa przerwa (lub 15 + 30 min).',
  },
  {
    id: 'c_sign_b5_43',
    tier: 'basic',
    categories: ['C', 'CE'],
    topic: 'znaki',
    topicLabel: 'Znaki dla ciężarówek (Kat. C / C+E)',
    visualType: 'sign_no_overtake',
    question: 'Przed wjazdem do centrum miasta stoi okrągły znak B-5 z symbolem ciężarówki i napisem „10 t”. Co on oznacza?',
    options: [
      'Zakaz wjazdu samochodów ciężarowych o dopuszczalnej masie całkowitej przekraczającej 10 ton',
      'Nakaz jazdy z prędkością minimum 10 km/h',
      'Parking przeznaczony na 10 ciężarówek',
    ],
    correctIndex: 0,
    explanation: 'Znak B-5 z wartością w tonach zabrania wjazdu samochodom ciężarowym o DMC przekraczającej podaną wartość.',
  },
  {
    id: 'c_blind_spot_44',
    tier: 'basic',
    categories: ['C', 'CE'],
    topic: 'bezpieczenstwo',
    topicLabel: 'Bezpieczeństwo ciężarówek (Kat. C / C+E)',
    visualType: 'roundabout',
    question: 'Na co musi zwrócić szczególną uwagę kierowca samochodu ciężarowego podczas skrętu w prawo na skrzyżowaniu w mieście?',
    options: [
      'Na martwe pole z prawej strony kabiny (rowerzystów i pieszych) oraz zachodzenie tylnej osi na zakręcie',
      'Wyłącznie na wskaźnik temperatury płynu chłodzącego',
      'Na włączenie świateł drogowych podczas skrętu',
    ],
    correctIndex: 0,
    explanation: 'Wysoka kabina i długi rozstaw osi powodują duże martwe pole z prawej strony oraz ścinanie zakrętu przez tylne koła/naczepę.',
  },
  {
    id: 'c_pneumatic_brakes_45',
    tier: 'basic',
    categories: ['C', 'CE'],
    topic: 'bezpieczenstwo',
    topicLabel: 'Wiedza o pojeździe ciężarowym',
    visualType: 'emergency_triangle',
    question: 'Dlaczego przed ruszeniem samochodem ciężarowym po dłuższym postoju należy sprawdzić ciśnienie powietrza w układzie pneumatycznym?',
    options: [
      'Ponieważ przy zbyt niskim ciśnieniu powietrza układ hamulcowy nie zwolni hamulców sprężynowych i nie zapewni skutecznego hamowania',
      'Ciśnienie powietrza służy wyłącznie do działania radia w kabinie',
      'Układ pneumatyczny nie ma wpływu na hamulce w ciężarówce',
    ],
    correctIndex: 0,
    explanation: 'Samochody ciężarowe wykorzystują pneumatyczny układ hamulcowy — do bezpiecznej jazdy wymagane jest odpowiednie ciśnienie robocze w zbiornikach.',
  },
  {
    id: 'ce_coupling_check_46',
    tier: 'basic',
    categories: ['CE'],
    topic: 'bezpieczenstwo',
    topicLabel: 'Sprzęganie naczepy (Kat. C+E)',
    visualType: 'emergency_triangle',
    question: 'Co należy obowiązkowo wykonać po zapięciu sworznia królewskiego naczepy w siodle ciągnika siodłowego na placu manewrowym?',
    options: [
      'Zabezpieczyć zamek siodła, podłączyć przewody pneumatyczne i elektryczne, podnieść podpory naczepy oraz sprawdzić działanie świateł',
      'Od razu wyjechać na drogę bez podnoszenia łap podporowych naczepy',
      'Podłączyć wyłącznie przewód świateł bez przewodów hamulcowych',
    ],
    correctIndex: 0,
    explanation: 'Prawidłowe sprzęgnięcie wymaga zabezpieczenia siodła, podpięcia pneumatyki i elektryki, złożenia podpór oraz kontroli świateł i hamulców.',
  },
  {
    id: 'ce_reverse_trailer_47',
    tier: 'basic',
    categories: ['CE'],
    topic: 'bezpieczenstwo',
    topicLabel: 'Manewrowanie zestawem (Kat. C+E)',
    visualType: 'roundabout',
    question: 'Podczas cofania ciągnikiem siodłowym z naczepą po łuku chcesz, aby tył naczepy skręcił w lewą stronę. W którą stronę musisz początkowo obrócić kierownicę ciągnika?',
    options: [
      'W prawą stronę (przeciwnie do pożądanego kierunku łamania naczepy), a następnie podążać ciągnikiem za naczepą',
      'Zawsze w lewą stronę do pełnego oporu przez cały manewr',
      'Kierownica nie ma wpływu na kierunek cofania naczepy',
    ],
    correctIndex: 0,
    explanation: 'W zestawie przegubowym obrót kierownicy w prawo kieruje tył ciągnika w prawo, co wypycha tył naczepy w lewą stronę.',
  },
  {
    id: 'c_overtake_ban_sign_48',
    tier: 'basic',
    categories: ['C', 'CE'],
    topic: 'znaki',
    topicLabel: 'Znaki drogowe (Kat. C / C+E)',
    visualType: 'sign_no_overtake',
    question: 'Co oznacza znak B-26 (czerwony symbol ciężarówki obok czarnego samochodu osobowego w białym kole z czerwoną obwódką)?',
    options: [
      'Zakaz wyprzedzania przez samochody ciężarowe o dopuszczalnej masie całkowitej przekraczającej 3,5 t',
      'Nakaz jazdy prawym pasem dla samochodów osobowych',
      'Zakaz wjazdu dla autobusów',
    ],
    correctIndex: 0,
    explanation: 'Znak B-26 zakazuje kierującym samochodami ciężarowymi powyżej 3,5 t wyprzedzania pojazdów silnikowych wielośladowych.',
  },

  // --- EXTENDED / SITUATIONAL QUESTIONS (WSZYSTKIE KATEGORIE + MAPA GRY) ---
  {
    id: 'e_tram_1',
    tier: 'extended',
    topic: 'pierwszenstwo',
    topicLabel: 'Skrzyżowania z tramwajem',
    visualType: 'intersection_tram',
    question: 'Na skrzyżowaniu równorzędnym (bez znaków i sygnalizacji) tramwaj nadjeżdża z Twojej lewej strony. Kto przejeżdża pierwszy?',
    options: [
      'Ty, ponieważ masz tramwaj po lewej stronie',
      'Tramwaj — na skrzyżowaniu równorzędnym pojazd szynowy ma pierwszeństwo niezależnie od strony, z której nadjeżdża',
      'Pojazd, który jedzie szybciej',
    ],
    correctIndex: 1,
    explanation: 'Na skrzyżowaniu równorzędnym tramwaj ma zawsze pierwszeństwo przed innymi pojazdami bez względu na kierunek jazdy.',
  },
  {
    id: 'e_corridor_2',
    tier: 'extended',
    topic: 'awaria',
    topicLabel: 'Korytarz życia na autostradzie',
    visualType: 'highway_corridor',
    question: 'Na autostradzie A2 między Miastem Głównym a Nowym Miastem tworzy się zator, a z tyłu nadjeżdża straż pożarna na sygnale. Jak kierowcy tworzą korytarz życia?',
    options: [
      'Wszyscy zjeżdżają na lewą stronę',
      'Pojazdy na skrajnym lewym pasie zjeżdżają do lewej krawędzi, a pojazdy na pozostałych pasach do prawej krawędzi',
      'Kierowcy zatrzymują się na środku swoich pasów',
    ],
    correctIndex: 1,
    explanation: 'Tworząc korytarz życia: skrajny lewy pas zjeżdża w lewo, a wszystkie pozostałe pasy w prawo.',
  },
  {
    id: 'e_tunnel_3',
    tier: 'extended',
    topic: 'bezpieczenstwo',
    topicLabel: 'Jazda w tunelu (DK-28)',
    visualType: 'tunnel_lights',
    question: 'Zatrzymałeś się z powodu zatoru w tunelu drogowym na górskiej trasie DK-28. Jaki minimalny odstęp od poprzedzającego pojazdu musisz zachować?',
    options: [
      'Co najmniej 5 metrów od poprzedzającego pojazdu',
      'Można podjechać na odległość 30 centymetrów',
      'Należy natychmiast zawrócić i wyjechać z tunelu pod prąd',
    ],
    correctIndex: 0,
    explanation: 'Podczas zatrzymania w tunelu kierujący jest obowiązany zachować odstęp co najmniej 5 metrów od poprzedzającego pojazdu.',
  },
  {
    id: 'e_first_aid_4',
    tier: 'extended',
    topic: 'pierwsza_pomoc',
    topicLabel: 'Bezpieczeństwo w miejscu wypadku',
    visualType: 'first_aid_cpr',
    question: 'Najeżdżasz na świeży wypadek drogowy na drodze krajowej. Od jakiej czynności zaczynasz działania ratunkowe?',
    options: [
      'Od zadbania o własne bezpieczeństwo, bezpiecznego ustawienia pojazdu z włączonymi światłami awaryjnymi i zabezpieczenia miejsca zdarzenia',
      'Od biegu środkiem jezdni bez rozglądania się',
      'Od robienia zdjęć telefonem komórkowym',
    ],
    correctIndex: 0,
    explanation: 'Podstawową zasadą pierwszej pomocy jest zadbanie o bezpieczeństwo własne i zabezpieczenie miejsca wypadku przed kolejnym najechaniem.',
  },
  {
    id: 'e_distance_5',
    tier: 'extended',
    topic: 'predkosc',
    topicLabel: 'Bezpieczny odstęp na autostradzie',
    visualType: 'highway_corridor',
    question: 'Poruszasz się drogą ekspresową S8 z prędkością 100 km/h. Jaki jest minimalny wymagany przepisami odstęp od poprzedzającego pojazdu?',
    options: ['20 metrów', '50 metrów', '100 metrów'],
    correctIndex: 1,
    explanation: 'Na autostradach i drogach ekspresowych minimalny odstęp w metrach wynosi połowę aktualnej prędkości w km/h (100 / 2 = 50 m).',
  },
  {
    id: 'e_fog_6',
    tier: 'extended',
    topic: 'przepisy',
    topicLabel: 'Światła przeciwmgłowe',
    visualType: 'rain_braking',
    question: 'W jakich warunkach atmosferycznych kierującemu wolno włączyć tylne światła przeciwmgłowe?',
    options: [
      'Podczas każdego opadu deszczu w nocy',
      'Wyłącznie gdy zmniejszona przejrzystość powietrza (np. gęsta mgła) ogranicza widoczność na odległość mniejszą niż 50 metrów',
      'Zawsze podczas jazdy po lesie',
    ],
    correctIndex: 1,
    explanation: 'Tylnych świateł przeciwmgłowych wolno używać wyłącznie wtedy, gdy widoczność spadnie poniżej 50 metrów.',
  },
  {
    id: 'e_zipper_7',
    tier: 'extended',
    topic: 'przepisy',
    topicLabel: 'Jazda na suwak',
    visualType: 'intersection_equal',
    question: 'W miejscu robót drogowych dwa pasy ruchu zwężają się do jednego i tworzy się korek. Jak działa zasada jazdy na suwak?',
    options: [
      'Pojazdy z pasa kontynuowanego wpuszczają naprzemiennie po jednym pojeździe z pasa kończącego się bezpośrednio przed zwężeniem',
      'Kierowcy z pasa kończącego się nie mają prawa zmienić pasa',
      'Pierwszeństwo mają wyłącznie samochody jadące szybciej',
    ],
    correctIndex: 0,
    explanation: 'Jazda na suwak polega na naprzemiennym wjeżdżaniu po jednym pojeździe z każdego pasa tuż przed miejscem zwężenia.',
  },
  {
    id: 'e_abs_8',
    tier: 'extended',
    topic: 'bezpieczenstwo',
    topicLabel: 'Hamowanie awaryjne z ABS',
    visualType: 'emergency_triangle',
    question: 'Musisz gwałtownie zahamować przed przeszkodą w pojeździe wyposażonym w system ABS. Jak prawidłowo operujesz pedałem hamulca?',
    options: [
      'Naciskasz i puszczasz hamulec pulsacyjnie',
      'Wciskasz pedał hamulca mocno do oporu i utrzymujesz nacisk, dzięki czemu ABS pozwala ominąć przeszkodę kierownicą',
      'Hamujesz wyłącznie hamulcem ręcznym',
    ],
    correctIndex: 1,
    explanation: 'System ABS sam moduluje ciśnienie przy kołach — kierowca powinien wcisnąć pedał hamulca zdecydowanie do oporu.',
  },
  {
    id: 'e_priority_turn_9',
    tier: 'extended',
    topic: 'skrzyzowania',
    topicLabel: 'Łamane pierwszeństwo (T-6a)',
    visualType: 'sign_priority_road',
    question: 'Dojeżdżasz do skrzyżowania ze znakiem D-1 („Droga z pierwszeństwem”) oraz tabliczką T-6a wskazującą, że droga z pierwszeństwem skręca w lewo. Z Twojej lewej strony (również po drodze z pierwszeństwem) nadjeżdża inne auto. Kto jedzie pierwszy?',
    options: [
      'Pojazd z dróg podporządkowanych',
      'Ty masz pierwszeństwo przed pojazdem z lewej strony, ponieważ oboje jesteście na drodze z pierwszeństwem i rozstrzyga zasada prawej ręki',
      'Pojazd z lewej strony ma pierwszeństwo',
    ],
    correctIndex: 1,
    explanation: 'Gdy dwa pojazdy znajdują się na drodze z pierwszeństwem o przebiegu łamanym, pierwszeństwo między nimi ustala zasada prawej ręki.',
  },
  {
    id: 'e_mop_highway_10',
    tier: 'extended',
    topic: 'bezpieczenstwo',
    topicLabel: 'Włączanie się z MOP na autostradę',
    visualType: 'highway_corridor',
    question: 'Wyjeżdżasz ze stacji paliw na Miejscu Obsługi Podróżnych (MOP) z powrotem na autostradę A1. Jak powinieneś wykorzystać pas rozbiegowy?',
    options: [
      'Zatrzymać się na początku pasa rozbiegowego i wjechać na lewy pas z prędkością 20 km/h',
      'Rozpędzić pojazd na pasie rozbiegowym do prędkości zbliżonej do ruchu na autostradzie i płynnie zmienić pas, ustępując pojazdom na autostradzie',
      'Wymusić pierwszeństwo na ciężarówkach jadących prawym pasem',
    ],
    correctIndex: 1,
    explanation: 'Pas rozbiegowy służy do nabrania prędkości przed bezpiecznym włączeniem się na pas ruchu autostrady z ustąpieniem pierwszeństwa.',
  },
  {
    id: 'e_highbeam_11',
    tier: 'extended',
    topic: 'przepisy',
    topicLabel: 'Używanie świateł drogowych',
    visualType: 'tunnel_lights',
    question: 'Jedziesz w nocy nieoświetloną drogą wojewódzką z włączonymi światłami drogowymi („długimi”) i widzisz nadjeżdżający z naprzeciwka pojazd. Co musisz zrobić?',
    options: [
      'Odpowiednio wcześniej zmienić światła drogowe na światła mijania, aby nie oślepić kierowcy z naprzeciwka',
      'Pozostawić światła drogowe włączone aż do minięcia się pojazdów',
      'Wyłączyć całkowicie wszystkie światła na czas mijania',
    ],
    correctIndex: 0,
    explanation: 'W razie zbliżania się pojazdu z naprzeciwka (lub jazdy tuż za innym pojazdem) należy przełączyć światła drogowe na mijania.',
  },
  {
    id: 'e_bus_stop_12',
    tier: 'extended',
    topic: 'przepisy',
    topicLabel: 'Autobus w obszarze zabudowanym',
    visualType: 'sign_yield',
    question: 'W obszarze zabudowanym w Mieście Głównym autobus komunikacji miejskiej sygnalizuje kierunkowskazem zamiar wyjazdu z zatoki przystankowej. Jak powinieneś postąpić?',
    options: [
      'Przyspieszyć i ominąć autobus, zanim wyjedzie z zatoki',
      'Zmniejszyć prędkość, a w razie potrzeby zatrzymać się, aby umożliwić autobusowi włączenie się do ruchu',
      'Użyć sygnału dźwiękowego',
    ],
    correctIndex: 1,
    explanation: 'W obszarze zabudowanym kierujący jest obowiązany umożliwić autobusowi wyjazd z zatoki przystankowej.',
  },
  {
    id: 'e_c_load_securing_13',
    tier: 'extended',
    categories: ['C', 'CE'],
    topic: 'bezpieczenstwo',
    topicLabel: 'Zabezpieczenie ładunku (Kat. C / C+E)',
    visualType: 'emergency_triangle',
    question: 'Kto ponosi odpowiedzialność za sprawdzenie prawidłowego rozmieszczenia i zamocowania ładunku pasami transportowymi przed wyjazdem ciężarówki w trasę?',
    options: [
      'Kierujący pojazdem przed ruszeniem w drogę musi upewnić się, że ładunek jest właściwie zabezpieczony i nie zagraża bezpieczeństwu',
      'Ładunek w zamkniętej naczepie nie wymaga żadnego mocowania',
      'Pasy transportowe zakłada się tylko przy ładunkach powyżej 30 ton',
    ],
    correctIndex: 0,
    explanation: 'Ładunek na pojeździe musi być zabezpieczony przed zmianą położenia, a kierowca odpowiada za kontrolę jego zamocowania przed jazdą.',
  },
  {
    id: 'e_c_height_bridge_14',
    tier: 'extended',
    categories: ['C', 'CE'],
    topic: 'znaki',
    topicLabel: 'Skrajnia pionowa i wiadukty (Kat. C / C+E)',
    visualType: 'sign_no_overtake',
    question: 'Prowadzisz zestaw ciężarowy o wysokości 4,0 m i zbliżasz się do wiaduktu oznaczonego znakiem B-16 z wartością „3,6 m”. Jak musisz się zachować?',
    options: [
      'Nie wolno wjechać pod wiadukt — znak B-16 zakazuje wjazdu pojazdom wyższym niż 3,6 m',
      'Przejechać powoli środkiem jezdni pod wiaduktem',
      'Spuścić trochę powietrza z opon i zaryzykować przejazd',
    ],
    correctIndex: 0,
    explanation: 'Znak B-16 oznacza zakaz wjazdu pojazdów o wysokości (z ładunkiem lub bez) większej niż wartość podana na znaku.',
  },
  {
    id: 'e_ce_jackknife_15',
    tier: 'extended',
    categories: ['CE'],
    topic: 'bezpieczenstwo',
    topicLabel: 'Stabilność zestawu (Kat. C+E)',
    visualType: 'rain_braking',
    question: 'Czym grozi gwałtowne hamowanie i szarpnięcie kierownicą ciągnikiem siodłowym z naczepą na śliskim zakręcie?',
    options: [
      'Zjawiskiem „złożenia się zestawu” (tzw. scyzoryk), w którym naczepa wypycha tył ciągnika i prowadzi do utraty panowania nad zestawem',
      'Zmniejszeniem zużycia opon na osi napędowej',
      'Automatycznym skróceniem drogi hamowania o połowę',
    ],
    correctIndex: 0,
    explanation: 'Na śliskiej nawierzchni gwałtowne manewry zestawem członowym grożą jego złamaniem („scyzorykiem”), dlatego prędkość należy redukować przed zakrętem.',
  },
];

// ============================================================================
// STATE HELPERS & GAME-CLOCK UTILITIES
// ============================================================================

export function createEmptyMordDocument(
  category: MordLicenseCategory
): MordDocumentRecord {
  return {
    status: 'none',
    category,
    passedDate: null,
    passedTimeMinutes: null,
    examinerName: null,
    startedTotalMinutes: null,
    readyTotalMinutes: null,
    issuedDate: null,
    pickedUpInOffice: false,
  };
}

export function createInitialMordState(): MordState {
  return {
    activeBookings: [],
    theoryPassedCategories: [],
    practicalPassedCategories: [],
    earnedCategories: [],
    history: [],
    notifications: [],
    documentB: createEmptyMordDocument('B'),
    documents: {},
    drivingSchoolCompleted: false,
    autoGrantedCategories: [],
  };
}

function resolveSyncedSummaryDocument(
  documents: Partial<Record<MordLicenseCategory, MordDocumentRecord>>,
  fallbackDocB: MordDocumentRecord
): MordDocumentRecord {
  const orderedDocs = DRIVING_LICENSE_CATEGORY_ORDER.map((c) => documents[c]).filter(
    (d): d is MordDocumentRecord => Boolean(d)
  );
  const processingDoc = orderedDocs.find((d) => d.status === 'processing');
  if (processingDoc) return processingDoc;
  const readyDoc = orderedDocs.find((d) => d.status === 'ready_for_pickup');
  if (readyDoc) return readyDoc;
  if (documents.B && documents.B.status !== 'none') return documents.B;
  const issuedDoc = orderedDocs.find((d) => d.status === 'issued');
  if (issuedDoc) return issuedDoc;
  return fallbackDocB;
}

export function getMordDocumentForCategory(
  mord: MordState,
  category: MordLicenseCategory
): MordDocumentRecord {
  if (mord.documents?.[category]) {
    return mord.documents[category]!;
  }
  if (mord.documentB && mord.documentB.category === category && mord.documentB.status !== 'none') {
    return mord.documentB;
  }
  if (mord.earnedCategories.includes(category)) {
    return {
      ...createEmptyMordDocument(category),
      status: 'issued',
      issuedDate: mord.documentB?.issuedDate || null,
    };
  }
  return createEmptyMordDocument(category);
}

export function getAllMordDocuments(mord: MordState): MordDocumentRecord[] {
  return DRIVING_LICENSE_CATEGORY_ORDER.map((cat) => getMordDocumentForCategory(mord, cat));
}

export function getMordState(save: SaveGame): MordState {
  const base = createInitialMordState();
  const raw = save.mord;
  const truckingCreds = save.trucking?.credentials;

  if (!raw) {
    const initialEarned: MordLicenseCategory[] = [];
    if (save.hasDrivingLicense) initialEarned.push('B');
    if (truckingCreds?.hasCatC) initialEarned.push('C');
    if (truckingCreds?.hasCatCE) initialEarned.push('CE');

    if (initialEarned.length > 0) {
      const docs: Partial<Record<MordLicenseCategory, MordDocumentRecord>> = {};
      initialEarned.forEach((cat) => {
        docs[cat] = {
          ...createEmptyMordDocument(cat),
          status: 'issued',
          issuedDate: save.drivingLicenseDate || save.currentDate,
          pickedUpInOffice: cat === 'B' ? Boolean(save.hasDrivingLicense) : true,
        };
      });
      return {
        ...base,
        theoryPassedCategories: [...initialEarned],
        practicalPassedCategories: [...initialEarned],
        earnedCategories: [...initialEarned],
        documentB: docs.B || createEmptyMordDocument('B'),
        documents: docs,
      };
    }
    return base;
  }

  const earned = Array.isArray(raw.earnedCategories) ? [...raw.earnedCategories] : [];
  if (save.hasDrivingLicense && !earned.includes('B')) {
    earned.push('B');
  }
  if (truckingCreds?.hasCatC && !earned.includes('C')) {
    earned.push('C');
  }
  if (truckingCreds?.hasCatCE && !earned.includes('CE')) {
    earned.push('CE');
  }

  const rawBookings = Array.isArray(raw.activeBookings)
    ? raw.activeBookings.filter((b) => b.examType === 'practical')
    : [];

  const normalizedDocs: Partial<Record<MordLicenseCategory, MordDocumentRecord>> = {};
  for (const cat of DRIVING_LICENSE_CATEGORY_ORDER) {
    const fromMap = raw.documents?.[cat];
    if (fromMap) {
      normalizedDocs[cat] = {
        ...createEmptyMordDocument(cat),
        ...fromMap,
        category: cat,
      };
    }
  }
  if (raw.documentB && raw.documentB.status !== 'none') {
    const docBCat = raw.documentB.category || 'B';
    if (!normalizedDocs[docBCat] || normalizedDocs[docBCat]!.status === 'none') {
      normalizedDocs[docBCat] = {
        ...createEmptyMordDocument(docBCat),
        ...raw.documentB,
        category: docBCat,
      };
    }
  }
  for (const cat of earned) {
    if (!normalizedDocs[cat] || normalizedDocs[cat]!.status === 'none') {
      normalizedDocs[cat] = {
        ...createEmptyMordDocument(cat),
        status: 'issued',
        issuedDate: save.drivingLicenseDate || save.currentDate,
        pickedUpInOffice: true,
      };
    }
  }

  const fallbackDocB: MordDocumentRecord = {
    ...base.documentB,
    ...(raw.documentB || {}),
  };

  return {
    ...base,
    ...raw,
    activeBookings: rawBookings,
    theoryPassedCategories: Array.isArray(raw.theoryPassedCategories) ? raw.theoryPassedCategories : [],
    practicalPassedCategories: Array.isArray(raw.practicalPassedCategories) ? raw.practicalPassedCategories : [],
    earnedCategories: earned,
    history: Array.isArray(raw.history) ? raw.history : [],
    notifications: Array.isArray(raw.notifications) ? raw.notifications : [],
    documents: normalizedDocs,
    documentB: resolveSyncedSummaryDocument(normalizedDocs, fallbackDocB),
    autoGrantedCategories: Array.isArray(raw.autoGrantedCategories)
      ? raw.autoGrantedCategories
      : [],
  };
}

/** Converts save's YYYY-MM-DD + currentTimeMinutes into a single comparable minute counter */
export function getSaveTotalMinutes(currentDate: string, currentTimeMinutes: number): number {
  const parsed = Date.parse(`${currentDate}T00:00:00Z`);
  const days = Number.isFinite(parsed) ? Math.floor(parsed / 86400000) : 0;
  return days * 1440 + Math.floor(currentTimeMinutes || 0);
}

export function getDaysUntilIso(fromDate: string, toDate: string): number {
  const a = Date.parse(`${fromDate}T00:00:00Z`);
  const b = Date.parse(`${toDate}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86400000);
}

export function getUnreadMordNotificationsCount(save: SaveGame): number {
  const mord = getMordState(save);
  return mord.notifications.filter((n) => !n.read).length;
}

export function drawRandomMordExaminer(): MordExaminerProfile {
  return MORD_EXAMINERS_POOL[Math.floor(Math.random() * MORD_EXAMINERS_POOL.length)];
}

export function drawRandomVehicleCheckTask(): MordVehicleCheckTask {
  return MORD_VEHICLE_CHECK_TASKS[Math.floor(Math.random() * MORD_VEHICLE_CHECK_TASKS.length)];
}

/**
 * Shuffles the 3 answer options of a question and remaps `correctIndex`
 * so every exam attempt presents answers in a fresh randomized order.
 */
export function shuffleQuestionOptions(q: MordTheoryQuestion): MordTheoryQuestion {
  const indexed = q.options.map((text, idx) => ({
    text,
    isCorrect: idx === q.correctIndex,
  }));
  for (let i = indexed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }
  const newOptions: [string, string, string] = [
    indexed[0].text,
    indexed[1].text,
    indexed[2].text,
  ];
  const newCorrectIdx = Math.max(
    0,
    indexed.findIndex((item) => item.isCorrect)
  ) as 0 | 1 | 2;

  return {
    ...q,
    options: newOptions,
    correctIndex: newCorrectIdx,
  };
}

/**
 * Generates an exam set of EXACTLY 10 randomized questions for the requested category:
 * - Filters universal questions + category-specific questions (`B`, `C`, or `CE`).
 * - Draws 7 basic questions + 3 extended questions without duplicates.
 * - Shuffles both the question order AND the 3 answer options of each question!
 */
export function generateMordTheoryExamQuestions(
  category: MordLicenseCategory = 'B'
): MordTheoryQuestion[] {
  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const applicable = MORD_THEORY_QUESTION_BANK.filter(
    (q) => !q.categories || q.categories.includes(category)
  );
  const catSpecificBasics = shuffle(
    applicable.filter((q) => q.tier === 'basic' && q.categories?.includes(category))
  );
  const generalBasics = shuffle(
    applicable.filter((q) => q.tier === 'basic' && !q.categories)
  );

  // Include up to 3 category-specific basic questions first (for C/CE or B), then fill to 7 with general basics
  const pickedCatBasics = catSpecificBasics.slice(0, Math.min(3, catSpecificBasics.length));
  const remainingBasicSlots = 7 - pickedCatBasics.length;
  const basics = shuffle([
    ...pickedCatBasics,
    ...generalBasics.slice(0, remainingBasicSlots),
  ]);

  const catSpecificExtended = shuffle(
    applicable.filter((q) => q.tier === 'extended' && q.categories?.includes(category))
  );
  const generalExtended = shuffle(
    applicable.filter((q) => q.tier === 'extended' && !q.categories)
  );
  const pickedCatExt = catSpecificExtended.slice(0, Math.min(1, catSpecificExtended.length));
  const extended = shuffle([
    ...pickedCatExt,
    ...generalExtended.slice(0, 3 - pickedCatExt.length),
  ]);

  return [...basics, ...extended].map(shuffleQuestionOptions);
}

// ============================================================================
// ELIGIBILITY & BOOKING (APP ONLY — NO EXAM ON PHONE)
// ============================================================================

export function checkMordBookingEligibility(
  save: SaveGame,
  examType: MordExamType,
  category: MordLicenseCategory = 'B'
): { ok: boolean; reason?: string } {
  const mord = getMordState(save);
  const spec = DRIVING_LICENSE_CATEGORIES[category];
  const ageCheck = evaluateLicenseAgeEligibility(
    save.birthDate,
    save.currentDate,
    spec.minAgeYears,
    spec.earlyExamMonths
  );
  const catDisplay = formatLicenseCategoryCode(category);

  if (!ageCheck.canEnrollAndTakeExam) {
    return {
      ok: false,
      reason:
        spec.earlyExamMonths > 0
          ? `Kategoria ${catDisplay} wymaga ukończenia ${spec.minAgeYears} lat do odbioru dokumentu — zapis na kurs i egzamin jest możliwy na ${spec.earlyExamMonths} miesiące wcześniej (od ${ageCheck.enrollMinAgeLabel}, tj. od ${formatDatePL(ageCheck.enrollEligibleDate)}). Obecny wiek: ${ageCheck.currentAgeLabel} (pozostało ${ageCheck.daysUntilEnroll} dni).`
          : `Kategoria ${catDisplay} wymaga ukończenia ${spec.minAgeYears} lat (od ${formatDatePL(ageCheck.enrollEligibleDate)}). Obecny wiek: ${ageCheck.currentAgeLabel} (pozostało ${ageCheck.daysUntilEnroll} dni).`,
    };
  }

  const hasCatB = mord.earnedCategories.includes('B') || Boolean(save.hasDrivingLicense);
  const hasCatC =
    mord.earnedCategories.includes('C') || Boolean(save.trucking?.credentials?.hasCatC);

  if ((category === 'C' || category === 'D') && !hasCatB) {
    return {
      ok: false,
      reason: `Kategoria ${catDisplay} wymaga wcześniejszego uzyskania i odbioru dokumentu prawa jazdy kat. B.`,
    };
  }
  if (category === 'CE' && !hasCatC) {
    return {
      ok: false,
      reason:
        'Kategoria C+E wymaga wcześniejszego uzyskania i odbioru dokumentu prawa jazdy kat. C.',
    };
  }

  // Check active court driving ban or police suspension
  const ban = save.legal?.drivingBan;
  const hasDrivingBan = Boolean(
    ban && ban.active && (ban.lifetime || !ban.untilDate || save.currentDate < ban.untilDate)
  );
  if (hasDrivingBan) {
    return {
      ok: false,
      reason: 'Masz aktywny sądowy zakaz prowadzenia pojazdów — zapisy w MORD są zablokowane.',
    };
  }
  const hasSuspension = Boolean(
    save.legal?.licenseSuspensionUntilDate &&
      save.currentDate < save.legal.licenseSuspensionUntilDate
  );
  if (hasSuspension) {
    return {
      ok: false,
      reason: 'Twoje uprawnienia są czasowo zatrzymane przez Policję.',
    };
  }

  if ((save.hasDrivingLicense || mord.earnedCategories.includes('B')) && category === 'B') {
    return {
      ok: false,
      reason: 'Posiadasz już ważne prawo jazdy kategorii B.',
    };
  }
  if (mord.earnedCategories.includes(category)) {
    return {
      ok: false,
      reason: `Posiadasz już ważne uprawnienia kategorii ${catDisplay}.`,
    };
  }

  const hasDuplicate = mord.activeBookings.some(
    (b) =>
      b.category === category &&
      b.examType === examType &&
      b.status !== 'passed' &&
      b.status !== 'failed'
  );
  if (hasDuplicate) {
    return {
      ok: false,
      reason: `Masz już aktywną rezerwację na egzamin ${examType === 'theory' ? 'teoretyczny' : 'praktyczny'} kat. ${catDisplay}.`,
    };
  }

  if (examType === 'theory') {
    return {
      ok: false,
      reason: 'Egzaminy teoretyczne zostały wyłączone — na prawo jazdy obowiązuje wyłącznie plac manewrowy.',
    };
  }

  if (mord.practicalPassedCategories.includes(category)) {
    const doc = getMordDocumentForCategory(mord, category);
    if (!ageCheck.canPickupDocument) {
      return {
        ok: false,
        reason: `Masz już zdany egzamin praktyczny kat. ${catDisplay}! Odbiór gotowego dokumentu w Biurze MORD odblokuje się po ukończeniu ${spec.minAgeYears} lat (od ${formatDatePL(ageCheck.fullMinAgeDate)}, pozostało ${ageCheck.daysUntilFullAge} dni).`,
      };
    }
    if (doc.status === 'processing') {
      return {
        ok: false,
        reason: `Masz już zdany egzamin kat. ${catDisplay} — trwa drukowanie dokumentu.`,
      };
    }
    return {
      ok: false,
      reason: `Masz już pozytywnie zdany egzamin praktyczny na placu manewrowym kat. ${catDisplay} — odbierz dokument w Biurze MORD lub mObywatelu.`,
    };
  }
  const practicalFee = getMordPracticalFeePln(category);
  const bankBal = save.bankBalance ?? save.balance ?? 0;
  if (bankBal < practicalFee) {
    return {
      ok: false,
      reason: `Niewystarczające środki na koncie mBank (opłata za egzamin na placu manewrowym: ${formatPLN(practicalFee)}).`,
    };
  }

  return { ok: true };
}

export interface MordSlotOption {
  id: string;
  examDate: string;
  examTimeMinutes: number;
  waitDays: number;
  queuePreview: string;
}

/**
 * Generates 3 available booking slots:
 * - Theory: 1 to 15 in-game days ahead
 * - Practical: 5 to 50 in-game days ahead
 */
export function generateAvailableMordSlots(
  currentDate: string,
  examType: MordExamType,
  seed = Date.now()
): MordSlotOption[] {
  const minDays = examType === 'theory' ? 1 : 5;
  const maxDays = examType === 'theory' ? 15 : 50;
  const span = maxDays - minDays;
  const prefix = examType === 'theory' ? 'T' : 'P';

  const d1 = minDays + (Math.abs(seed) % Math.max(1, Math.floor(span * 0.35)));
  const d2 = Math.min(
    maxDays,
    d1 + 1 + (Math.abs(seed * 7) % Math.max(1, Math.floor(span * 0.35)))
  );
  const d3 = Math.min(
    maxDays,
    d2 + 1 + (Math.abs(seed * 13) % Math.max(1, Math.floor(span * 0.3)))
  );

  const times = [9 * 60, 11 * 60 + 30, 14 * 60];
  return [d1, d2, d3].map((days, idx) => {
    const qNum = 10 + ((Math.abs(seed) + idx * 37) % 89);
    return {
      id: `slot-${examType}-${days}-${idx}`,
      examDate: addDaysISO(currentDate, days),
      examTimeMinutes: times[idx % times.length],
      waitDays: days,
      queuePreview: `${prefix}-${String(qNum).padStart(3, '0')}`,
    };
  });
}

export function bookMordExam(
  save: SaveGame,
  params: {
    examType: MordExamType;
    category?: MordLicenseCategory;
    slot: MordSlotOption;
  }
): { ok: boolean; nextState: SaveGame; booking?: MordExamBooking; message: string } {
  const category = params.category ?? 'B';
  const check = checkMordBookingEligibility(save, params.examType, category);
  if (!check.ok) {
    return { ok: false, nextState: save, message: check.reason || 'Nie spełniasz warunków zapisu.' };
  }

  const fee = params.examType === 'theory' ? MORD_THEORY_FEE_PLN : getMordPracticalFeePln(category);
  const currentBank = save.bankBalance ?? save.balance ?? 0;
  const nextBank = Math.round((currentBank - fee) * 100) / 100;

  const booking: MordExamBooking = {
    id: `mord-bk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    category,
    examType: params.examType,
    bookedAtDate: save.currentDate,
    examDate: params.slot.examDate,
    examTimeMinutes: params.slot.examTimeMinutes,
    queueNumber: params.slot.queuePreview,
    waitDays: params.slot.waitDays,
    feePaidPln: fee,
    centerName: MORD_CENTER_NAME,
    status: 'scheduled',
    assignedStationNumber: null,
    examiner: params.examType === 'practical' ? drawRandomMordExaminer() : null,
    identityVerified: false,
    yardTasks: params.examType === 'practical' ? drawMordYardTasksForCategory(category) : undefined,
  };

  const tx: BankTransaction = {
    id: `tx-mord-${Date.now()}`,
    date: save.currentDate,
    title:
      params.examType === 'theory'
        ? `Opłata MORD — Egzamin teoretyczny kat. ${category}`
        : `Opłata MORD — Egzamin praktyczny kat. ${category}`,
    counterparty: 'MORD Nowe Miasto Bursztynowe',
    category: 'education',
    amount: -fee,
    balanceAfter: nextBank,
  };

  const mord = getMordState(save);
  const notif: MordNotification = {
    id: `mord-notif-${Date.now()}`,
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    title:
      params.examType === 'theory'
        ? `Zarezerwowano egzamin teoretyczny (kat. ${category})`
        : `Zarezerwowano egzamin praktyczny na placu manewrowym (kat. ${category})`,
    body: `Termin: ${formatDatePL(booking.examDate)}, godz. ${formatGameTime(booking.examTimeMinutes)} · Kolejka ${booking.queueNumber} · ${MORD_CENTER_NAME}. W dniu egzaminu przyjdź do recepcji MORD.`,
    read: false,
    kind: 'booking',
  };

  const nextState: SaveGame = {
    ...save,
    bankBalance: nextBank,
    balance: nextBank,
    transactions: [tx, ...(save.transactions || [])].slice(0, 200),
    mord: {
      ...mord,
      activeBookings: [booking, ...mord.activeBookings],
      notifications: [notif, ...mord.notifications].slice(0, 40),
    },
  };

  return {
    ok: true,
    nextState,
    booking,
    message: `Zarezerwowano egzamin ${params.examType === 'theory' ? 'teoretyczny' : 'praktyczny (plac manewrowy)'} kat. ${category} na ${formatDatePL(booking.examDate)} (${booking.queueNumber}). Pobrano ${formatPLN(fee)} z konta.`,
  };
}

// ============================================================================
// ON-SITE MORD CHECK-IN, CALLING QUEUE & RECORDING RESULTS
// ============================================================================

export function isBookingDueOrReady(save: SaveGame, booking: MordExamBooking): boolean {
  return save.currentDate >= booking.examDate;
}

export function checkInMordBookingAtReception(
  save: SaveGame,
  bookingId: string
): { ok: boolean; nextState: SaveGame; message: string } {
  const mord = getMordState(save);
  const booking = mord.activeBookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, nextState: save, message: 'Nie znaleziono rezerwacji w systemie MORD.' };
  }
  if (!isBookingDueOrReady(save, booking)) {
    const daysLeft = getDaysUntilIso(save.currentDate, booking.examDate);
    return {
      ok: false,
      nextState: save,
      message: `Twój egzamin jest zaplanowany na ${formatDatePL(booking.examDate)} (za ${daysLeft} dni). Wróć w dniu egzaminu lub przewiń czas.`,
    };
  }

  const assignedStation =
    booking.examType === 'theory'
      ? booking.assignedStationNumber ?? (1 + Math.floor(Math.random() * 8))
      : null;

  const nextBookings = mord.activeBookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          status: 'checked_in' as MordBookingStatus,
          identityVerified: true,
          assignedStationNumber: assignedStation,
          examiner: b.examType === 'practical' ? b.examiner || drawRandomMordExaminer() : null,
          yardTasks:
            b.examType === 'practical'
              ? b.yardTasks || drawMordYardTasksForCategory(b.category)
              : undefined,
        }
      : b
  );

  const message =
    booking.examType === 'theory'
      ? `Recepcja MORD potwierdziła tożsamość (${save.playerName}). Numer ${booking.queueNumber} wpisany na tablicę — przejdź do Poczekalni i oczekuj wywołania na Stanowisko #${assignedStation}.`
      : `Recepcja MORD potwierdziła tożsamość (${save.playerName}). Numer ${booking.queueNumber} jest w kolejce — przejdź do Poczekalni na wywołanie przez egzaminatora na plac manewrowy.`;

  return {
    ok: true,
    nextState: {
      ...save,
      mord: {
        ...mord,
        activeBookings: nextBookings,
      },
    },
    message,
  };
}

export function callMordBookingInWaitingRoom(
  save: SaveGame,
  bookingId: string
): { ok: boolean; nextState: SaveGame; booking?: MordExamBooking; message: string } {
  const mord = getMordState(save);
  const booking = mord.activeBookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, nextState: save, message: 'Brak aktywnego zgłoszenia.' };
  }
  const updatedBooking: MordExamBooking = {
    ...booking,
    status: 'called',
    identityVerified: true,
    assignedStationNumber:
      booking.examType === 'theory'
        ? booking.assignedStationNumber ?? (1 + Math.floor(Math.random() * 8))
        : null,
    examiner: booking.examType === 'practical' ? booking.examiner || drawRandomMordExaminer() : null,
    yardTasks:
      booking.examType === 'practical'
        ? booking.yardTasks || drawMordYardTasksForCategory(booking.category)
        : undefined,
  };

  const nextBookings = mord.activeBookings.map((b) => (b.id === bookingId ? updatedBooking : b));
  const msg =
    updatedBooking.examType === 'theory'
      ? `Wywołano numer ${updatedBooking.queueNumber}! Przejdź do Sali Egzaminacyjnej i zajmij Stanowisko komputerowe #${updatedBooking.assignedStationNumber}.`
      : `Wywołano numer ${updatedBooking.queueNumber}! Egzaminator ${updatedBooking.examiner?.fullName} zaprasza na plac manewrowy WORD do pojazdu egzaminacyjnego (kat. ${updatedBooking.category}).`;

  return {
    ok: true,
    nextState: {
      ...save,
      mord: {
        ...mord,
        activeBookings: nextBookings,
      },
    },
    booking: updatedBooking,
    message: msg,
  };
}

export function finalizeMordTheoryExam(
  save: SaveGame,
  params: {
    bookingId: string;
    correctCount: number;
    wrongCount: number;
    totalQuestions: number;
  }
): { nextState: SaveGame; passed: boolean; message: string } {
  const mord = getMordState(save);
  const booking = mord.activeBookings.find((b) => b.id === params.bookingId);
  const category: MordLicenseCategory = booking?.category ?? 'B';
  const passed = params.correctCount >= MORD_THEORY_MIN_PASS_SCORE;

  const historyEntry: MordExamHistoryRecord = {
    id: `mord-hist-${Date.now()}`,
    category,
    examType: 'theory',
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    passed,
    correctCount: params.correctCount,
    wrongCount: params.wrongCount,
    totalQuestions: params.totalQuestions,
    summaryNote: passed
      ? `ZDANY (${params.correctCount}/${params.totalQuestions}) — odblokowano zapis na egzamin praktyczny kat. ${category} na placu manewrowym.`
      : `NIEZDANY (${params.correctCount}/${params.totalQuestions}, wymagane ${MORD_THEORY_MIN_PASS_SCORE}/${params.totalQuestions}).`,
  };

  const nextTheoryPassed =
    passed && !mord.theoryPassedCategories.includes(category)
      ? [...mord.theoryPassedCategories, category]
      : mord.theoryPassedCategories;

  const notif: MordNotification = {
    id: `mord-notif-th-${Date.now()}`,
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    title: passed
      ? `Egzamin teoretyczny kat. ${category}: ZDANY`
      : `Egzamin teoretyczny kat. ${category}: NIEZDANY`,
    body: passed
      ? `Wynik ${params.correctCount}/${params.totalQuestions}. W aplikacji MORD odblokowano opcję „Zapisz się na egzamin praktyczny – kategoria ${category} (plac manewrowy)”.`
      : `Wynik ${params.correctCount}/${params.totalQuestions}. Nie przyznano uprawnień — możesz zapisać się ponownie w aplikacji MORD (termin 1–15 dni).`,
    read: false,
    kind: 'exam',
  };

  const nextState: SaveGame = {
    ...save,
    currentTimeMinutes: (save.currentTimeMinutes + 25) % 1440,
    mord: {
      ...mord,
      activeBookings: mord.activeBookings.filter((b) => b.id !== params.bookingId),
      theoryPassedCategories: nextTheoryPassed,
      history: [historyEntry, ...mord.history].slice(0, 50),
      notifications: [notif, ...mord.notifications].slice(0, 40),
    },
  };

  return {
    nextState,
    passed,
    message: passed
      ? `Egzamin teoretyczny kat. ${category} ZDANY (${params.correctCount}/${params.totalQuestions})! Możesz zapisać się w aplikacji MORD na egzamin praktyczny kat. ${category}.`
      : `Egzamin teoretyczny kat. ${category} NIEZDANY (${params.correctCount}/${params.totalQuestions}). Zapisz się na nowy termin w aplikacji MORD.`,
  };
}

export function finalizeMordPracticalExam(
  save: SaveGame,
  params: {
    bookingId: string;
    passed: boolean;
    examinerName: string;
    reasonNote: string;
  }
): { nextState: SaveGame; message: string } {
  const mord = getMordState(save);
  const booking = mord.activeBookings.find((b) => b.id === params.bookingId);
  const category: MordLicenseCategory = booking?.category ?? 'B';
  const spec = DRIVING_LICENSE_CATEGORIES[category];
  const catLabel = formatLicenseCategoryCode(category);
  const ageCheck = evaluateLicenseAgeEligibility(
    save.birthDate,
    save.currentDate,
    spec.minAgeYears,
    spec.earlyExamMonths
  );

  const historyEntry: MordExamHistoryRecord = {
    id: `mord-hist-pr-${Date.now()}`,
    category,
    examType: 'practical',
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    passed: params.passed,
    examinerName: params.examinerName,
    summaryNote: params.reasonNote,
  };

  const nowTotalMinutes = getSaveTotalMinutes(save.currentDate, save.currentTimeMinutes);
  const readyTotalMinutes = nowTotalMinutes + MORD_LICENSE_ISSUANCE_MINUTES;

  const nextPracticalPassed =
    params.passed && !mord.practicalPassedCategories.includes(category)
      ? [...mord.practicalPassedCategories, category]
      : mord.practicalPassedCategories;

  const newDocRecord: MordDocumentRecord | null = params.passed
    ? {
        status: 'processing',
        category,
        passedDate: save.currentDate,
        passedTimeMinutes: save.currentTimeMinutes,
        examinerName: params.examinerName,
        startedTotalMinutes: nowTotalMinutes,
        readyTotalMinutes,
        issuedDate: null,
        pickedUpInOffice: false,
      }
    : null;

  const nextDocuments: Partial<Record<MordLicenseCategory, MordDocumentRecord>> = {
    ...(mord.documents || {}),
    ...(newDocRecord ? { [category]: newDocRecord } : {}),
  };

  const nextDocumentB: MordDocumentRecord = newDocRecord
    ? newDocRecord
    : mord.documentB;

  const pickupAgeNote = ageCheck.canPickupDocument
    ? `Uruchomiono procedurę wydania prawa jazdy kat. ${catLabel} — dokument będzie gotowy za 30 minut czasu w grze.`
    : `Blankiet kat. ${catLabel} zostanie wydrukowany za 30 minut czasu w grze, jednak zgodnie z przepisami jego odbiór i aktywacja uprawnień będą możliwe dopiero po ukończeniu ${spec.minAgeYears} lat (od ${formatDatePL(ageCheck.fullMinAgeDate)}).`;

  const notif: MordNotification = {
    id: `mord-notif-pr-${Date.now()}`,
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    title: params.passed
      ? `GRATULACJE! EGZAMIN PAŃSTWOWY KAT. ${catLabel} ZDANY POZYTYWNIE`
      : `Egzamin praktyczny kat. ${catLabel}: NIEZDANY`,
    body: params.passed
      ? `Egzaminator: ${params.examinerName}. ${pickupAgeNote}`
      : `Egzaminator: ${params.examinerName}. ${params.reasonNote} Możesz zapisać się ponownie w aplikacji MORD.`,
    read: false,
    kind: 'exam',
  };

  const nextState: SaveGame = {
    ...save,
    mord: {
      ...mord,
      activeBookings: mord.activeBookings.filter((b) => b.id !== params.bookingId),
      practicalPassedCategories: nextPracticalPassed,
      history: [historyEntry, ...mord.history].slice(0, 50),
      notifications: [notif, ...mord.notifications].slice(0, 40),
      documents: nextDocuments,
      documentB: nextDocumentB,
    },
  };

  return {
    nextState,
    message: params.passed
      ? `GRATULACJE! EGZAMIN PAŃSTWOWY KAT. ${catLabel} ZDANY POZYTYWNIE. ${pickupAgeNote}`
      : `Egzamin praktyczny kat. ${catLabel} zakończony wynikiem negatywnym (${params.reasonNote}).`,
  };
}

/**
 * Checks if the 30-minute in-game document issuance timer has elapsed.
 * - Transitions status to 'ready_for_pickup' once 30 minutes have passed.
 * - Enforces full minimum age before activating earned license categories or allowing pickup!
 */
export function syncMordDocumentIssuanceTimer(save: SaveGame): {
  changed: boolean;
  nextState: SaveGame;
  justBecameReady: boolean;
  readyCategory?: MordLicenseCategory;
  readyBlockedByAge?: boolean;
} {
  const mord = getMordState(save);
  const nowTotal = getSaveTotalMinutes(save.currentDate, save.currentTimeMinutes);
  const docsMap: Partial<Record<MordLicenseCategory, MordDocumentRecord>> = {
    ...(mord.documents || {}),
  };

  let changed = false;
  let justBecameReady = false;
  let readyCategory: MordLicenseCategory | undefined;
  let readyBlockedByAge = false;
  let nextEarned = [...mord.earnedCategories];
  let nextHasDrivingLicense = Boolean(save.hasDrivingLicense);
  let nextDrivingLicenseDate = save.drivingLicenseDate;
  let nextTrucking = save.trucking;
  const newNotifs: MordNotification[] = [];

  for (const cat of DRIVING_LICENSE_CATEGORY_ORDER) {
    const doc = docsMap[cat];
    if (!doc || doc.status !== 'processing' || doc.readyTotalMinutes === null) {
      continue;
    }
    if (nowTotal < doc.readyTotalMinutes) {
      continue;
    }

    const spec = DRIVING_LICENSE_CATEGORIES[cat];
    const catLabel = formatLicenseCategoryCode(cat);
    const ageCheck = evaluateLicenseAgeEligibility(
      save.birthDate,
      save.currentDate,
      spec.minAgeYears,
      spec.earlyExamMonths
    );

    changed = true;
    justBecameReady = true;
    readyCategory = cat;

    if (ageCheck.canPickupDocument) {
      docsMap[cat] = {
        ...doc,
        status: 'ready_for_pickup',
        issuedDate: save.currentDate,
      };
      if (!nextEarned.includes(cat)) {
        nextEarned = [...nextEarned, cat];
      }
      if (cat === 'B') {
        nextHasDrivingLicense = true;
        nextDrivingLicenseDate = nextDrivingLicenseDate || save.currentDate;
      }
      if (nextTrucking && (cat === 'C' || cat === 'CE')) {
        nextTrucking = {
          ...nextTrucking,
          credentials: {
            ...nextTrucking.credentials,
            hasCatC: cat === 'C' || cat === 'CE' ? true : nextTrucking.credentials.hasCatC,
            catCIssuedDate:
              cat === 'C'
                ? nextTrucking.credentials.catCIssuedDate || save.currentDate
                : nextTrucking.credentials.catCIssuedDate,
            hasCatCE: cat === 'CE' ? true : nextTrucking.credentials.hasCatCE,
            catCEIssuedDate:
              cat === 'CE'
                ? nextTrucking.credentials.catCEIssuedDate || save.currentDate
                : nextTrucking.credentials.catCEIssuedDate,
          },
        };
      }
      newNotifs.push({
        id: `mord-notif-doc-${cat}-${Date.now()}`,
        date: save.currentDate,
        timeMinutes: save.currentTimeMinutes,
        title: `DOKUMENT GOTOWY DO ODBIORU — Prawo Jazdy kat. ${catLabel}`,
        body: `Minęło 30 minut od zdania egzaminu. Twoje prawo jazdy kat. ${catLabel} zostało wygenerowane w portfelu dokumentów (mObywatel) i czeka również do odbioru w Biurze MORD.`,
        read: false,
        kind: 'document',
      });
    } else {
      readyBlockedByAge = true;
      docsMap[cat] = {
        ...doc,
        status: 'ready_for_pickup',
        issuedDate: null,
      };
      newNotifs.push({
        id: `mord-notif-doc-wait-${cat}-${Date.now()}`,
        date: save.currentDate,
        timeMinutes: save.currentTimeMinutes,
        title: `BLANKIET WYDRUKOWANY (ODBIÓR OD ${spec.minAgeYears} LAT) — Kat. ${catLabel}`,
        body: `Minęło 30 minut od zdania egzaminu kat. ${catLabel}. Gotowy dokument czeka w Biurze MORD, ale odbiór i aktywacja uprawnień będą możliwe dopiero po ukończeniu ${spec.minAgeYears} lat (od ${formatDatePL(ageCheck.fullMinAgeDate)}).`,
        read: false,
        kind: 'document',
      });
    }
  }

  if (!changed) {
    return { changed: false, nextState: save, justBecameReady: false };
  }

  const nextSummaryDoc = resolveSyncedSummaryDocument(docsMap, mord.documentB);

  const nextState: SaveGame = {
    ...save,
    hasDrivingLicense: nextHasDrivingLicense,
    drivingLicenseDate: nextDrivingLicenseDate,
    trucking: nextTrucking,
    mord: {
      ...mord,
      earnedCategories: nextEarned,
      documents: docsMap,
      documentB: nextSummaryDoc,
      notifications: [...newNotifs, ...mord.notifications].slice(0, 40),
    },
  };

  return {
    changed: true,
    nextState,
    justBecameReady,
    readyCategory,
    readyBlockedByAge,
  };
}

export function getMordDocumentMinutesRemaining(
  save: SaveGame,
  category?: MordLicenseCategory
): number {
  const mord = getMordState(save);
  const targetDoc = category
    ? getMordDocumentForCategory(mord, category)
    : getAllMordDocuments(mord).find((d) => d.status === 'processing') || mord.documentB;
  if (!targetDoc || targetDoc.status !== 'processing' || targetDoc.readyTotalMinutes === null) {
    return 0;
  }
  const nowTotal = getSaveTotalMinutes(save.currentDate, save.currentTimeMinutes);
  return Math.max(0, targetDoc.readyTotalMinutes - nowTotal);
}

export function collectMordLicenseDocument(
  save: SaveGame,
  via: 'office' | 'wallet',
  category?: MordLicenseCategory
): { ok: boolean; nextState: SaveGame; message: string } {
  const synced = syncMordDocumentIssuanceTimer(save).nextState;
  const mord = getMordState(synced);

  const docCat: MordLicenseCategory =
    category ||
    getAllMordDocuments(mord).find((d) => d.status === 'ready_for_pickup')?.category ||
    mord.documentB.category ||
    'B';

  const doc = getMordDocumentForCategory(mord, docCat);
  const spec = DRIVING_LICENSE_CATEGORIES[docCat];
  const catLabel = formatLicenseCategoryCode(docCat);

  if (doc.status === 'none') {
    return {
      ok: false,
      nextState: synced,
      message: `Brak dokumentu prawa jazdy kat. ${catLabel} gotowego do odbioru.`,
    };
  }

  if (doc.status === 'processing') {
    const rem = getMordDocumentMinutesRemaining(synced, docCat);
    return {
      ok: false,
      nextState: synced,
      message: `Dokument prawa jazdy kat. ${catLabel} jest w trakcie przygotowania (pozostało ${rem} min).`,
    };
  }

  const ageCheck = evaluateLicenseAgeEligibility(
    synced.birthDate,
    synced.currentDate,
    spec.minAgeYears,
    spec.earlyExamMonths
  );
  if (!ageCheck.canPickupDocument) {
    return {
      ok: false,
      nextState: synced,
      message: `Odbiór gotowego dokumentu prawa jazdy kat. ${catLabel} wymaga ukończenia pełnych ${spec.minAgeYears} lat (od ${formatDatePL(ageCheck.fullMinAgeDate)}, pozostało ${ageCheck.daysUntilFullAge} dni). Twój obecny wiek: ${ageCheck.currentAgeLabel}.`,
    };
  }

  const nextEarned = mord.earnedCategories.includes(docCat)
    ? mord.earnedCategories
    : [...mord.earnedCategories, docCat];

  const updatedDoc: MordDocumentRecord = {
    ...doc,
    status: 'issued',
    issuedDate: doc.issuedDate || synced.currentDate,
    pickedUpInOffice: via === 'office' ? true : doc.pickedUpInOffice,
  };

  const nextDocuments: Partial<Record<MordLicenseCategory, MordDocumentRecord>> = {
    ...(mord.documents || {}),
    [docCat]: updatedDoc,
  };

  const nextTrucking =
    synced.trucking && (docCat === 'C' || docCat === 'CE')
      ? {
          ...synced.trucking,
          credentials: {
            ...synced.trucking.credentials,
            hasCatC:
              docCat === 'C' || docCat === 'CE' ? true : synced.trucking.credentials.hasCatC,
            catCIssuedDate:
              docCat === 'C'
                ? synced.trucking.credentials.catCIssuedDate || synced.currentDate
                : synced.trucking.credentials.catCIssuedDate,
            hasCatCE: docCat === 'CE' ? true : synced.trucking.credentials.hasCatCE,
            catCEIssuedDate:
              docCat === 'CE'
                ? synced.trucking.credentials.catCEIssuedDate || synced.currentDate
                : synced.trucking.credentials.catCEIssuedDate,
          },
        }
      : synced.trucking;

  const nextState: SaveGame = {
    ...synced,
    hasDrivingLicense: docCat === 'B' ? true : synced.hasDrivingLicense,
    drivingLicenseDate:
      docCat === 'B' ? synced.drivingLicenseDate || synced.currentDate : synced.drivingLicenseDate,
    trucking: nextTrucking,
    mord: {
      ...mord,
      earnedCategories: nextEarned,
      documents: nextDocuments,
      documentB: resolveSyncedSummaryDocument(nextDocuments, updatedDoc),
    },
  };

  return {
    ok: true,
    nextState,
    message:
      via === 'office'
        ? `Odebrałeś oficjalny blankiet prawa jazdy kat. ${catLabel} w Biurze MORD! Dokument jest również aktywny w mObywatelu.`
        : `Dodano i zsynchronizowano elektroniczne prawo jazdy kat. ${catLabel} w portfelu mObywatel!`,
  };
}

export function markAllMordNotificationsRead(save: SaveGame): SaveGame {
  const mord = getMordState(save);
  if (mord.notifications.every((n) => n.read)) return save;
  return {
    ...save,
    mord: {
      ...mord,
      notifications: mord.notifications.map((n) => ({ ...n, read: true })),
    },
  };
}

export function buyMordCafeItem(
  save: SaveGame,
  item: MordCafeMenuItem
): { ok: boolean; nextState: SaveGame; message: string } {
  const cash = save.cashBalance ?? 0;
  const bank = save.bankBalance ?? save.balance ?? 0;
  let nextCash = cash;
  let nextBank = bank;
  let paidBy = 'gotówką';

  if (cash >= item.pricePln) {
    nextCash = Math.round((cash - item.pricePln) * 100) / 100;
  } else if (bank >= item.pricePln) {
    nextBank = Math.round((bank - item.pricePln) * 100) / 100;
    paidBy = 'kartą (mBank)';
  } else {
    return {
      ok: false,
      nextState: save,
      message: `Brak środków na zakup (${formatPLN(item.pricePln)}).`,
    };
  }

  return {
    ok: true,
    nextState: {
      ...save,
      cashBalance: nextCash,
      bankBalance: nextBank,
      balance: nextBank,
      energy: Math.min(100, Math.round((save.energy ?? 70) + item.energyGain)),
      stress: Math.max(0, Math.round((save.stress ?? 20) - item.stressRelief)),
    },
    message: `Zakupiono w Mini Restauracji MORD: ${item.name} (${formatPLN(item.pricePln)}, ${paidBy}). Energia +${item.energyGain}, stres -${item.stressRelief}.`,
  };
}

export function autoGrantDrivingLicenseIfEligible(save: SaveGame): {
  changed: boolean;
  nextState: SaveGame;
  grantedCategories: MordLicenseCategory[];
  targetCategory?: MordLicenseCategory;
} {
  const prefs = save.startPreferences;
  if (!prefs?.autoDrivingLicenseEnabled) {
    return { changed: false, nextState: save, grantedCategories: [] };
  }
  const targetCategory = prefs.autoDrivingLicenseCategory ?? 'B';
  const targetSpec = DRIVING_LICENSE_CATEGORIES[targetCategory];
  if (!targetSpec) {
    return { changed: false, nextState: save, grantedCategories: [] };
  }

  const mord = getMordState(save);
  const alreadyAutoGranted = mord.autoGrantedCategories || [];
  if (
    alreadyAutoGranted.includes(targetCategory) ||
    mord.earnedCategories.includes(targetCategory)
  ) {
    return { changed: false, nextState: save, grantedCategories: [] };
  }

  // Never auto-grant while player has an active court driving ban or police suspension
  const ban = save.legal?.drivingBan;
  const hasDrivingBan = Boolean(
    ban && ban.active && (ban.lifetime || !ban.untilDate || save.currentDate < ban.untilDate)
  );
  const hasSuspension = Boolean(
    save.legal?.licenseSuspensionUntilDate &&
      save.currentDate < save.legal.licenseSuspensionUntilDate
  );
  if (hasDrivingBan || hasSuspension) {
    return { changed: false, nextState: save, grantedCategories: [] };
  }

  const ageCheck = evaluateLicenseAgeEligibility(
    save.birthDate,
    save.currentDate,
    targetSpec.minAgeYears,
    targetSpec.earlyExamMonths
  );
  if (!ageCheck.canPickupDocument) {
    return { changed: false, nextState: save, grantedCategories: [] };
  }

  // Build prerequisite chain (e.g., CE -> B, C, CE; C -> B, C; D -> B, D)
  const chain: MordLicenseCategory[] = [];
  const visited = new Set<MordLicenseCategory>();
  const pushChain = (cat: MordLicenseCategory) => {
    if (visited.has(cat)) return;
    visited.add(cat);
    const prereq = DRIVING_LICENSE_CATEGORIES[cat]?.prerequisiteCategory;
    if (prereq) pushChain(prereq);
    chain.push(cat);
  };
  pushChain(targetCategory);

  const toGrant = chain.filter(
    (cat) => !mord.earnedCategories.includes(cat) && !alreadyAutoGranted.includes(cat)
  );
  if (toGrant.length === 0) {
    return { changed: false, nextState: save, grantedCategories: [] };
  }

  const nowTotalMinutes = getSaveTotalMinutes(save.currentDate, save.currentTimeMinutes);
  const nextTheory = [...mord.theoryPassedCategories];
  const nextPractical = [...mord.practicalPassedCategories];
  const nextEarned = [...mord.earnedCategories];
  const nextAutoGranted = [...alreadyAutoGranted];
  const nextDocs: Partial<Record<MordLicenseCategory, MordDocumentRecord>> = {
    ...(mord.documents || {}),
  };
  const newHistoryEntries: MordExamHistoryRecord[] = [];

  let nextHasDrivingLicense = Boolean(save.hasDrivingLicense);
  let nextDrivingLicenseDate = save.drivingLicenseDate;
  let nextTrucking = save.trucking;

  for (const cat of toGrant) {
    if (!nextTheory.includes(cat)) nextTheory.push(cat);
    if (!nextPractical.includes(cat)) nextPractical.push(cat);
    if (!nextEarned.includes(cat)) nextEarned.push(cat);
    if (!nextAutoGranted.includes(cat)) nextAutoGranted.push(cat);

    nextDocs[cat] = {
      status: 'issued',
      category: cat,
      passedDate: save.currentDate,
      passedTimeMinutes: save.currentTimeMinutes,
      examinerName: 'Automatyczne zaliczenie (profil)',
      startedTotalMinutes: nowTotalMinutes,
      readyTotalMinutes: nowTotalMinutes,
      issuedDate: save.currentDate,
      pickedUpInOffice: true,
    };

    newHistoryEntries.push({
      id: `mord-hist-auto-${cat}-${Date.now()}`,
      category: cat,
      examType: 'practical',
      date: save.currentDate,
      timeMinutes: save.currentTimeMinutes,
      passed: true,
      examinerName: 'System MORD (profil)',
      summaryNote: `Automatycznie zdano prawo jazdy kat. ${formatLicenseCategoryCode(cat)} po osiągnięciu wymaganego wieku (${DRIVING_LICENSE_CATEGORIES[cat].minAgeYears} lat).`,
    });

    if (cat === 'B') {
      nextHasDrivingLicense = true;
      nextDrivingLicenseDate = nextDrivingLicenseDate || save.currentDate;
    }

    if (nextTrucking && (cat === 'C' || cat === 'CE')) {
      nextTrucking = {
        ...nextTrucking,
        credentials: {
          ...nextTrucking.credentials,
          hasCatC: cat === 'C' || cat === 'CE' ? true : nextTrucking.credentials.hasCatC,
          catCIssuedDate:
            cat === 'C' || cat === 'CE'
              ? nextTrucking.credentials.catCIssuedDate || save.currentDate
              : nextTrucking.credentials.catCIssuedDate,
          hasCatCE: cat === 'CE' ? true : nextTrucking.credentials.hasCatCE,
          catCEIssuedDate:
            cat === 'CE'
              ? nextTrucking.credentials.catCEIssuedDate || save.currentDate
              : nextTrucking.credentials.catCEIssuedDate,
        },
      };
    }
  }

  const targetDisplay = formatLicenseCategoryCode(targetCategory);
  const grantedLabels = toGrant.map((c) => formatLicenseCategoryCode(c)).join(', ');
  const notif: MordNotification = {
    id: `mord-notif-auto-${targetCategory}-${Date.now()}`,
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    title: `AUTOMATYCZNE PRAWO JAZDY: Kat. ${targetDisplay} ZDANE!`,
    body: `Osiągnięto wymagany wiek (${targetSpec.minAgeYears} lat). Zgodnie z opcją wybraną przy tworzeniu profilu automatycznie zdano i wydano prawo jazdy: kat. ${grantedLabels}. Dokument jest już aktywny w mObywatelu.`,
    read: false,
    kind: 'document',
  };

  const nextBookings = mord.activeBookings.filter((b) => !toGrant.includes(b.category));
  const nextSummaryDoc = resolveSyncedSummaryDocument(nextDocs, mord.documentB);

  const nextState: SaveGame = {
    ...save,
    hasDrivingLicense: nextHasDrivingLicense,
    drivingLicenseDate: nextDrivingLicenseDate,
    trucking: nextTrucking,
    mord: {
      ...mord,
      activeBookings: nextBookings,
      theoryPassedCategories: nextTheory,
      practicalPassedCategories: nextPractical,
      earnedCategories: nextEarned,
      autoGrantedCategories: nextAutoGranted,
      history: [...newHistoryEntries, ...mord.history].slice(0, 50),
      notifications: [notif, ...mord.notifications].slice(0, 40),
      documents: nextDocs,
      documentB: nextSummaryDoc,
    },
  };

  return {
    changed: true,
    nextState,
    grantedCategories: toGrant,
    targetCategory,
  };
}

