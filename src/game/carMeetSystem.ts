import { CarBodyType, OwnedCar, SHOWROOM_MODELS } from './cars';
import { ALL_PORTAL_OFFERS } from './automotiveWebPortals';
import { createInitialInstagramState } from './instagram';
import {
  CAR_MEET_ACCESS_ROAD_RECT,
  CAR_MEET_PARKING_RECT,
  LiveCarClass,
  LiveParkedCar,
  LivePedestrianNpc,
  MC_DX,
  MC_DY,
  isPointInCarMeetLot,
  isSportyCarSpec,
} from './liveWorld';
import {
  CarMeetContactRecord,
  CarMeetPrestigeTier,
  CarMeetState,
  SaveGame,
} from './types';

export { CAR_MEET_ACCESS_ROAD_RECT, CAR_MEET_PARKING_RECT, isPointInCarMeetLot };

export type CarMeetPhaseId = 'daytime' | 'weekday_meet' | 'weekend_peak';

export interface CarMeetScheduleInfo {
  phase: CarMeetPhaseId;
  title: string;
  subtitle: string;
  badgeLabel: string;
  isActiveMeet: boolean;
  isWeekendPeak: boolean;
  weekdayLabel: string;
  hoursLabel: string;
  targetCarsCount: number;
  targetSpottersCount: number;
  targetAttendeesCount: number;
}

export interface CarMeetBaySpec {
  spotIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
  facingAngle: number;
  isVipCenterRow?: boolean;
}

export const CAR_MEET_PLAYER_VIP_SPOT = {
  x: MC_DX + 8610,
  y: MC_DY + 555,
  angle: -Math.PI / 2,
};

export const CAR_MEET_BAY_SPECS: CarMeetBaySpec[] = (() => {
  const bays: CarMeetBaySpec[] = [];
  let idx = 1000;
  // Row 1 (North wall row: facing South, 10 bays)
  for (let c = 0; c < 10; c++) {
    bays.push({
      spotIndex: idx++,
      x: MC_DX + 8115 + c * 108,
      y: MC_DY + 265,
      w: 44,
      h: 82,
      facingAngle: Math.PI / 2,
    });
  }
  // Row 2 (Upper center island: facing North, 8 bays, skipping center entrance aisle)
  for (let c = 0; c < 10; c++) {
    if (c === 4 || c === 5) continue;
    bays.push({
      spotIndex: idx++,
      x: MC_DX + 8115 + c * 108,
      y: MC_DY + 430,
      w: 44,
      h: 82,
      facingAngle: -Math.PI / 2,
      isVipCenterRow: c >= 2 && c <= 7,
    });
  }
  // Row 3 (Lower showcase island: facing South, 7 bays, leaving center showcase pad open for player!)
  for (let c = 0; c < 10; c++) {
    if (c === 4 || c === 5) continue;
    bays.push({
      spotIndex: idx++,
      x: MC_DX + 8115 + c * 108,
      y: MC_DY + 575,
      w: 44,
      h: 82,
      facingAngle: Math.PI / 2,
      isVipCenterRow: c >= 2 && c <= 7,
    });
  }
  // Row 4 (South edge flanking entrance: 6 bays)
  for (let c = 0; c < 10; c++) {
    if (c >= 3 && c <= 6) continue;
    bays.push({
      spotIndex: idx++,
      x: MC_DX + 8115 + c * 108,
      y: MC_DY + 825,
      w: 44,
      h: 82,
      facingAngle: -Math.PI / 2,
    });
  }
  return bays;
})();

const CAR_MEET_SPOT_SET = new Set<number>(CAR_MEET_BAY_SPECS.map((b) => b.spotIndex));

export function isCarMeetSpotIndex(spotIndex: number): boolean {
  return CAR_MEET_SPOT_SET.has(spotIndex);
}

const WEEKDAY_LABELS_PL = [
  'niedziela',
  'poniedziałek',
  'wtorek',
  'środa',
  'czwartek',
  'piątek',
  'sobota',
] as const;

export function getGameWeekdayIndex(dateIso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateIso || '').trim());
  if (!m) return 5;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return dt.getUTCDay(); // 0=Sun .. 6=Sat
}

/**
 * Schedule:
 * - Daytime: empty or just a few ordinary daily cars (4-6)
 * - Weekdays (Mon-Thu nights + early Friday evening): 18:00–01:00 -> Car Meet
 * - Weekends (Fri/Sat/Sun nights): 19:00–03:00 -> Peak Car Meet (huge crowd, exotic cars, lots of spotters)
 *   (Also 18:00-19:00 on Fri/Sat/Sun warms up as weekday_meet before peak explodes at 19:00!)
 */
export function getCarMeetScheduleState(
  currentDate: string,
  currentTimeMinutes: number
): CarMeetScheduleInfo {
  const min = ((Math.floor(currentTimeMinutes) % 1440) + 1440) % 1440;
  const day = getGameWeekdayIndex(currentDate);
  const weekdayLabel = WEEKDAY_LABELS_PL[day] ?? 'piątek';

  // Late night rollover after midnight belongs to the evening that just started:
  // Sat 00:00-03:00 (from Fri night), Sun 00:00-03:00 (from Sat night), Mon 00:00-03:00 (from Sun night)
  const isWeekendPeakEvening = (day === 5 || day === 6 || day === 0) && min >= 1140; // 19:00–23:59
  const isWeekendPeakAfterMidnight = (day === 6 || day === 0 || day === 1) && min < 180; // 00:00–03:00

  if (isWeekendPeakEvening || isWeekendPeakAfterMidnight) {
    return {
      phase: 'weekend_peak',
      title: 'WEEKENDOWY MEGA ZLOT S8',
      subtitle: 'Pełny plac grubych fur, supercarów, spotterów i nocnych wyścigów!',
      badgeLabel: '🔥 MEGA ZLOT',
      isActiveMeet: true,
      isWeekendPeak: true,
      weekdayLabel,
      hoursLabel: 'Weekend 19:00–03:00',
      targetCarsCount: 28,
      targetSpottersCount: 8,
      targetAttendeesCount: 13,
    };
  }

  const isWeekdayEvening = min >= 1080; // 18:00–23:59 (includes 18-19 warm-up on weekends)
  const isWeekdayAfterMidnight = (day >= 2 && day <= 5) && min < 60; // Tue-Fri 00:00–01:00 (from Mon-Thu nights)

  if (isWeekdayEvening || isWeekdayAfterMidnight) {
    return {
      phase: 'weekday_meet',
      title: 'WIECZORNY ZLOT SAMOCHODOWY S8',
      subtitle: 'Tuningowane auta, spotterzy i ustawki na nocny przelot po mieście.',
      badgeLabel: '🏁 ZLOT S8',
      isActiveMeet: true,
      isWeekendPeak: false,
      weekdayLabel,
      hoursLabel: 'Dni robocze 18:00–01:00',
      targetCarsCount: 17,
      targetSpottersCount: 3,
      targetAttendeesCount: 7,
    };
  }

  return {
    phase: 'daytime',
    title: 'Wielki Parking Podmiejski S8',
    subtitle: 'W dzień stoi tu tylko kilka zwykłych aut. Zloty ruszają od 18:00 (weekend 19:00–03:00).',
    badgeLabel: '🅿️ SPOKÓJ',
    isActiveMeet: false,
    isWeekendPeak: false,
    weekdayLabel,
    hoursLabel: 'Zlot: 18:00–01:00 (wknd 19:00–03:00)',
    targetCarsCount: 5,
    targetSpottersCount: 0,
    targetAttendeesCount: 1,
  };
}

interface MeetCarPreset {
  brand: string;
  modelId: string;
  modelName: string;
  bodyType: CarBodyType;
  carClass: LiveCarClass;
  hp: number;
  baseValue: number;
  year: number;
  paintHex: string;
  tier: 'ordinary' | 'tuned' | 'exotic';
}

const ORDINARY_DAY_CARS: MeetCarPreset[] = [
  { brand: 'Škoda', modelId: 'used_skoda_octavia', modelName: 'Octavia II 1.9 TDI', bodyType: 'sedan', carClass: 'sedan', hp: 105, baseValue: 18500, year: 2008, paintHex: '#94a3b8', tier: 'ordinary' },
  { brand: 'Volkswagen', modelId: 'used_vw_golf5', modelName: 'Golf V 1.6', bodyType: 'hatchback', carClass: 'compact', hp: 102, baseValue: 16500, year: 2007, paintHex: '#334155', tier: 'ordinary' },
  { brand: 'Opel', modelId: 'used_opel_astra', modelName: 'Astra H Kombi', bodyType: 'hatchback', carClass: 'compact', hp: 110, baseValue: 14900, year: 2009, paintHex: '#475569', tier: 'ordinary' },
  { brand: 'Ford', modelId: 'used_ford_focus', modelName: 'Focus Mk2', bodyType: 'hatchback', carClass: 'compact', hp: 115, baseValue: 15800, year: 2008, paintHex: '#1d4ed8', tier: 'ordinary' },
  { brand: 'Renault', modelId: 'used_renault_megane', modelName: 'Mégane III', bodyType: 'hatchback', carClass: 'compact', hp: 110, baseValue: 21500, year: 2011, paintHex: '#64748b', tier: 'ordinary' },
  { brand: 'Toyota', modelId: 'toyota_corolla', modelName: 'Corolla 1.8 Hybrid', bodyType: 'sedan', carClass: 'sedan', hp: 140, baseValue: 74000, year: 2021, paintHex: '#e2e8f0', tier: 'ordinary' },
];

const WEEKDAY_MEET_CARS: MeetCarPreset[] = [
  { brand: 'Volkswagen', modelId: 'vw_golf_gti', modelName: 'Golf VIII GTI Clubsport', bodyType: 'hatchback', carClass: 'sport', hp: 300, baseValue: 185000, year: 2024, paintHex: '#dc2626', tier: 'tuned' },
  { brand: 'BMW', modelId: 'bmw_m340i', modelName: 'M340i xDrive Stage 2', bodyType: 'sedan', carClass: 'sport', hp: 460, baseValue: 310000, year: 2023, paintHex: '#1e3a8a', tier: 'tuned' },
  { brand: 'Audi', modelId: 'audi_rs3', modelName: 'RS 3 Sportback', bodyType: 'hatchback', carClass: 'sport', hp: 400, baseValue: 325000, year: 2024, paintHex: '#16a34a', tier: 'tuned' },
  { brand: 'Toyota', modelId: 'toyota_gr_supra', modelName: 'GR Supra 3.0', bodyType: 'coupe', carClass: 'sport', hp: 340, baseValue: 295000, year: 2023, paintHex: '#eab308', tier: 'tuned' },
  { brand: 'Mercedes-AMG', modelId: 'amg_a45s', modelName: 'A45 S 4MATIC+', bodyType: 'hatchback', carClass: 'sport', hp: 421, baseValue: 285000, year: 2023, paintHex: '#64748b', tier: 'tuned' },
  { brand: 'Ford', modelId: 'ford_mustang_gt', modelName: 'Mustang GT V8 5.0', bodyType: 'coupe', carClass: 'sport', hp: 450, baseValue: 245000, year: 2022, paintHex: '#0284c7', tier: 'tuned' },
  { brand: 'Honda', modelId: 'honda_civic_typer', modelName: 'Civic Type R FL5', bodyType: 'hatchback', carClass: 'sport', hp: 329, baseValue: 235000, year: 2024, paintHex: '#f8fafc', tier: 'tuned' },
  { brand: 'BMW', modelId: 'used_bmw_e92', modelName: '335i E92 Bi-Turbo', bodyType: 'coupe', carClass: 'sport', hp: 410, baseValue: 92000, year: 2010, paintHex: '#0f172a', tier: 'tuned' },
  { brand: 'Nissan', modelId: 'nissan_370z', modelName: '370Z Nismo', bodyType: 'coupe', carClass: 'sport', hp: 344, baseValue: 145000, year: 2019, paintHex: '#f43f5e', tier: 'tuned' },
  { brand: 'Audi', modelId: 'audi_s5', modelName: 'S5 Coupé Black Pack', bodyType: 'coupe', carClass: 'sport', hp: 354, baseValue: 268000, year: 2022, paintHex: '#334155', tier: 'tuned' },
];

const WEEKEND_EXOTIC_MEET_CARS: MeetCarPreset[] = [
  { brand: 'Porsche', modelId: 'porsche_911_gt3rs', modelName: '911 GT3 RS Weissach', bodyType: 'supercar', carClass: 'sport', hp: 525, baseValue: 1580000, year: 2025, paintHex: '#e2e8f0', tier: 'exotic' },
  { brand: 'Lamborghini', modelId: 'lambo_revuelto', modelName: 'Revuelto V12 Hybrid', bodyType: 'supercar', carClass: 'sport', hp: 1015, baseValue: 2890000, year: 2026, paintHex: '#f59e0b', tier: 'exotic' },
  { brand: 'Ferrari', modelId: 'ferrari_sf90', modelName: 'SF90 Stradale', bodyType: 'supercar', carClass: 'sport', hp: 1000, baseValue: 2450000, year: 2025, paintHex: '#dc2626', tier: 'exotic' },
  { brand: 'BMW', modelId: 'bmw_m5_cs', modelName: 'M5 CS Carbon', bodyType: 'sedan', carClass: 'sport', hp: 635, baseValue: 790000, year: 2024, paintHex: '#064e3b', tier: 'exotic' },
  { brand: 'Audi', modelId: 'audi_rs6', modelName: 'RS 6 Avant Performance', bodyType: 'hatchback', carClass: 'sport', hp: 630, baseValue: 740000, year: 2025, paintHex: '#1e293b', tier: 'exotic' },
  { brand: 'Nissan', modelId: 'nissan_gtr_r35', modelName: 'GT-R R35 Track Edition 900KM', bodyType: 'coupe', carClass: 'sport', hp: 900, baseValue: 680000, year: 2021, paintHex: '#2563eb', tier: 'exotic' },
  { brand: 'Mercedes-AMG', modelId: 'amg_gt_63_pro', modelName: 'GT 63 PRO Motorsport', bodyType: 'coupe', carClass: 'sport', hp: 612, baseValue: 1080000, year: 2025, paintHex: '#0f172a', tier: 'exotic' },
  { brand: 'Porsche', modelId: 'porsche_911_turbo_s', modelName: '911 Turbo S Cabrio', bodyType: 'supercar', carClass: 'sport', hp: 650, baseValue: 1320000, year: 2025, paintHex: '#38bdf8', tier: 'exotic' },
  { brand: 'McLaren', modelId: 'mclaren_750s', modelName: '750S Spider', bodyType: 'supercar', carClass: 'sport', hp: 750, baseValue: 1850000, year: 2025, paintHex: '#ea580c', tier: 'exotic' },
  { brand: 'BMW', modelId: 'bmw_m4_csl', modelName: 'M4 Competition CSL', bodyType: 'coupe', carClass: 'sport', hp: 550, baseValue: 695000, year: 2024, paintHex: '#7c3aed', tier: 'exotic' },
  ...WEEKDAY_MEET_CARS,
];

function buildMeetParkedCar(bay: CarMeetBaySpec, preset: MeetCarPreset, idx: number): LiveParkedCar {
  const isHoriz = Math.abs(Math.cos(bay.facingAngle)) > 0.7;
  const w = isHoriz ? 58 : 30;
  const h = isHoriz ? 30 : 58;
  const isShow = preset.tier !== 'ordinary';
  return {
    id: `car_meet_bay_${bay.spotIndex}_${preset.modelId}_${idx}`,
    spotIndex: bay.spotIndex,
    x: bay.x,
    y: bay.y,
    w,
    h,
    facingAngle: bay.facingAngle,
    carClass: preset.carClass,
    classLabel: preset.tier === 'exotic' ? 'Supercar VIP' : preset.tier === 'tuned' ? 'Projekt Zlotowy' : 'Zwykłe Auto',
    difficulty: preset.tier === 'exotic' ? 'Trudny' : preset.tier === 'tuned' ? 'Średni' : 'Łatwy',
    minigameType: preset.tier === 'exotic' ? 'lockpick' : 'pry_noise',
    brand: preset.brand,
    modelId: preset.modelId,
    modelName: preset.modelName,
    carLabel: `${preset.brand} ${preset.modelName}`,
    bodyType: preset.bodyType,
    paintHex: preset.paintHex,
    year: preset.year,
    hp: preset.hp,
    marketValue: preset.baseValue,
    lootAmount: preset.tier === 'exotic' ? 3500 : preset.tier === 'tuned' ? 1400 : 350,
    fencePayout: Math.round(preset.baseValue * 0.25),
    fineAmount: preset.tier === 'exotic' ? 14000 : 4500,
    looted: false,
    alarmUntilMs: 0,
    isCarMeetCar: true,
    isCarMeetShowCar: isShow,
    cameraCount: isShow ? 4 : 0,
    detectionRiskBonus: isShow ? 0.35 : 0,
  };
}

export function syncCarMeetParkedCars(
  existing: LiveParkedCar[],
  currentDate: string,
  currentTimeMinutes: number,
  lockedCarId?: string | null
): LiveParkedCar[] {
  const sched = getCarMeetScheduleState(currentDate, currentTimeMinutes);
  const nonMeetCars = existing.filter((c) => !c.isCarMeetCar);
  const existingMeetCars = existing.filter((c) => c.isCarMeetCar);

  const expectedShowRatio =
    sched.phase === 'weekend_peak' ? 0.9 : sched.phase === 'weekday_meet' ? 0.6 : 0;
  const currentCount = existingMeetCars.length;
  const currentShowCount = existingMeetCars.filter((c) => c.isCarMeetShowCar).length;

  // Keep existing meet cars if they already match the active schedule phase closely
  const countMatches = Math.abs(currentCount - sched.targetCarsCount) <= 2;
  const tierMatches =
    sched.phase === 'daytime'
      ? currentShowCount === 0
      : currentCount > 0 && currentShowCount / currentCount >= expectedShowRatio - 0.15;

  if (countMatches && tierMatches) {
    return existing;
  }

  const lockedMeetCar = lockedCarId
    ? existingMeetCars.find((c) => c.id === lockedCarId)
    : undefined;

  const pool =
    sched.phase === 'weekend_peak'
      ? WEEKEND_EXOTIC_MEET_CARS
      : sched.phase === 'weekday_meet'
        ? WEEKDAY_MEET_CARS
        : ORDINARY_DAY_CARS;

  const sortedBays = [...CAR_MEET_BAY_SPECS].sort((a, b) => {
    if (sched.phase === 'daytime') {
      return (a.isVipCenterRow ? 1 : 0) - (b.isVipCenterRow ? 1 : 0);
    }
    return (b.isVipCenterRow ? 1 : 0) - (a.isVipCenterRow ? 1 : 0);
  });

  const nextMeetCars: LiveParkedCar[] = [];
  if (lockedMeetCar) nextMeetCars.push(lockedMeetCar);

  let bayCursor = 0;
  for (let i = 0; i < sortedBays.length && nextMeetCars.length < sched.targetCarsCount; i++) {
    const bay = sortedBays[i];
    if (lockedMeetCar && lockedMeetCar.spotIndex === bay.spotIndex) continue;
    const preset = pool[(bayCursor * 3 + Math.floor(bay.spotIndex)) % pool.length];
    nextMeetCars.push(buildMeetParkedCar(bay, preset, bayCursor));
    bayCursor++;
  }

  return [...nonMeetCars, ...nextMeetCars];
}

interface MeetAttendeeBlueprint {
  id: string;
  name: string;
  role: 'spotter' | 'tuner' | 'vip_owner' | 'street_racer' | 'spectator';
  roleLabel: string;
  carLabel: string;
  carHp: number;
  minPrestige: CarMeetPrestigeTier;
  shirtHex: string;
  accentHex: string;
  relX: number;
  relY: number;
  weekendOnly?: boolean;
  linesHigh: string[];
  linesLow: string[];
}

const CAR_MEET_ATTENDEE_BLUEPRINTS: MeetAttendeeBlueprint[] = [
  {
    id: 'meet_spotter_kacper',
    name: 'Kacper · NightShots (Sony A7 IV)',
    role: 'spotter',
    roleLabel: 'Spotter Nocny · Reels / IG',
    carLabel: 'Obiektyw 70–200 GM f/2.8',
    carHp: 0,
    minPrestige: 'none',
    shirtHex: '#0ea5e9',
    accentHex: '#38bdf8',
    relX: 8530,
    relY: 505,
    linesHigh: [
      '„Stary, Twój wóz robi absolutną furorę pod latarniami! Zrobiłem już 30 kadrów!”',
      '„Wszyscy tu odwracają głowy jak przejeżdżasz! Wrzucam Cię na główną!”',
    ],
    linesLow: [
      '„Sorki mordo, na zlocie polujemy głównie na grube projekty albo drogie sportówki.”',
      '„Jak wrócisz czymś szybszym albo droższym, od razu robimy nocną sesję!”',
    ],
  },
  {
    id: 'meet_spotter_zuzia',
    name: 'Zuzia · WarsawNightSpotting',
    role: 'spotter',
    roleLabel: 'Spotterka VIP',
    carLabel: 'Canon EOS R5',
    carHp: 0,
    minPrestige: 'none',
    shirtHex: '#ec4899',
    accentHex: '#f472b6',
    relX: 8695,
    relY: 515,
    linesHigh: [
      '„Ale specyfikacja! Cały zlot patrzy tylko na Twoje auto!”',
      '„Możesz zrobić lekki przegaz do rolki? Zbiorę na tym pół miliona wyświetleń!”',
    ],
    linesLow: [
      '„Hej! Fajnie że wpadłeś popatrzeć, ale fotografujemy tu raczej egzotyki i mocne fury.”',
    ],
  },
  {
    id: 'meet_racer_szymon',
    name: 'Szymon „Turbo” · M340i 460KM',
    role: 'street_racer',
    roleLabel: 'Ścigant S8 · Organizator Ustawek',
    carLabel: 'BMW M340i Stage 2',
    carHp: 460,
    minPrestige: 'respect',
    shirtHex: '#ef4444',
    accentHex: '#fca5a5',
    relX: 8420,
    relY: 635,
    linesHigh: [
      '„Konkretna maszyna! Ustawiamy kreskę na S8 — wchodzisz w wyścig o grubą stawkę?”',
      '„Szanuję taki projekt. Jak chcesz sprawdzić czasy, wciśnij przycisk wyścigu na zlocie!”',
    ],
    linesLow: [
      '„Nie no, bez jaj... Z takim autem nie masz czego szukać na starcie. Wróć z czymś poważnym.”',
    ],
  },
  {
    id: 'meet_tuner_bartek',
    name: 'Bartek · Garage48 Tuners',
    role: 'tuner',
    roleLabel: 'Tuner & Mechanik Wyścigowy',
    carLabel: 'Volkswagen Golf VIII GTI',
    carHp: 300,
    minPrestige: 'respect',
    shirtHex: '#f59e0b',
    accentHex: '#fde047',
    relX: 8290,
    relY: 365,
    linesHigh: [
      '„Ładnie siedzi! Widać że nie żałujesz na auto. Zawsze dobrze pogadać z kimś z branży.”',
      '„Dobry dolot, porządne heble — takie fury buduje się z pasją!”',
    ],
    linesLow: [
      '„Stary, nie rozśmieszaj chłopaków... Tanim dupowozem tutaj nikomu nie zaimponujesz.”',
    ],
  },
  {
    id: 'meet_vip_maks',
    name: 'Maksymilian · GT3 RS Crew',
    role: 'vip_owner',
    roleLabel: 'Kolekcjoner Supercarów',
    carLabel: 'Porsche 911 GT3 RS',
    carHp: 525,
    minPrestige: 'envy_admire',
    shirtHex: '#8b5cf6',
    accentHex: '#c4b5fd',
    relX: 8785,
    relY: 365,
    linesHigh: [
      '„No proszę, wreszcie ktoś podjechał furą na poziomie! Przybij piątkę, z chęcią porównam osiągi.”',
      '„Pół placu zazdrości Ci tego auta. W weekendy tworzymy tu ścisłą ekipę VIP!”',
    ],
    linesLow: [
      '„Sorry kolego, rozmawiam tylko z właścicielami konkretnych sportowych albo luksusowych fur.”',
    ],
  },
  {
    id: 'meet_racer_wiktor',
    name: 'Wiktor „V10” · Pętla Lipowa',
    role: 'street_racer',
    roleLabel: 'Kierowca Nocnych Pętli',
    carLabel: 'Audi RS 6 Avant Performance',
    carHp: 630,
    minPrestige: 'respect',
    shirtHex: '#10b981',
    accentHex: '#6ee7b7',
    relX: 8890,
    relY: 645,
    linesHigh: [
      '„Pętla przez Lipową i DK-92 czeka! Masz wystarczająco szybkie auto żeby ze mną stanąć?”',
      '„Dobry kierowca + szybka fura = czysta adrenalina po zmroku.”',
    ],
    linesLow: [
      '„Bracie, zanim staniesz na starcie, kup chociaż coś szybszego od skutera wodnego...”',
    ],
  },
  {
    id: 'meet_spectator_olaf',
    name: 'Olaf · Fan Motoryzacji',
    role: 'spectator',
    roleLabel: 'Bywalec Zlotów',
    carLabel: 'Pieszy obserwator',
    carHp: 0,
    minPrestige: 'budget',
    shirtHex: '#475569',
    accentHex: '#cbd5e1',
    relX: 8220,
    relY: 510,
    linesHigh: [
      '„Człowieku, jak wyjeżdżasz z tego placu, wszyscy wyciągają telefony! Mega szacunek!”',
      '„W weekendy od 19 do 3 w nocy robi się tu prawdziwy raj dla fanów motoryzacji.”',
    ],
    linesLow: [
      '„Szczerze? Jak przyjeżdżasz tanim gruzem na taki zlot, ludzie od razu podśmiechują się pod nosem...”',
    ],
  },
  // Weekend Peak extras (huge crowd + more spotters!)
  {
    id: 'meet_spotter_igor',
    name: 'Igor · Drift & Rollers',
    role: 'spotter',
    roleLabel: 'Spotter Weekendowy',
    carLabel: 'Sony FX3 Gimbal',
    carHp: 0,
    minPrestige: 'none',
    shirtHex: '#0284c7',
    accentHex: '#7dd3fc',
    relX: 8460,
    relY: 365,
    weekendOnly: true,
    linesHigh: [
      '„W weekend między 19 a 3 zawsze poluję na takie bestie jak Twoja! Złoty kadr!”',
    ],
    linesLow: [
      '„Dzisiaj w nocy podjechało tyle Lambo i Porsche, że nawet nie patrzę na zwykłe auta.”',
    ],
  },
  {
    id: 'meet_spotter_maja',
    name: 'Maja · FlashHunter',
    role: 'spotter',
    roleLabel: 'Fotografka Motorsport',
    carLabel: 'Nikon Z9',
    carHp: 0,
    minPrestige: 'none',
    shirtHex: '#d946ef',
    accentHex: '#f0abfc',
    relX: 8740,
    relY: 645,
    weekendOnly: true,
    linesHigh: [
      '„Wszyscy spotterzy są teraz wokół Twojego auta — pełen szał na placu!”',
    ],
    linesLow: [
      '„Tłum spotterów poluje dzisiaj na auta 300+ KM i drogie egzotyki.”',
    ],
  },
  {
    id: 'meet_spotter_patryk',
    name: 'Patryk · Supercar Poland',
    role: 'spotter',
    roleLabel: 'Spotter VIP',
    carLabel: 'Leica Q3',
    carHp: 0,
    minPrestige: 'none',
    shirtHex: '#2563eb',
    accentHex: '#93c5fd',
    relX: 8960,
    relY: 505,
    weekendOnly: true,
    linesHigh: [
      '„Niesamowite auto! Cała uwaga na weekendowym zlocie jest skupiona na Tobie!”',
    ],
    linesLow: [
      '„Przyjechałeś na najgrubszy weekendowy zlot w regionie — tu liczą się moc i styl!”',
    ],
  },
  {
    id: 'meet_spotter_ola',
    name: 'Ola · NightMeet Reels',
    role: 'spotter',
    roleLabel: 'Twórczyni Wideo',
    carLabel: 'iPhone Pro Rig',
    carHp: 0,
    minPrestige: 'none',
    shirtHex: '#f43f5e',
    accentHex: '#fda4af',
    relX: 8360,
    relY: 730,
    weekendOnly: true,
    linesHigh: ['„Twoje wejście na parking ma już 400 polubień na relacji!”'],
    linesLow: ['„Nagrywam tylko najdroższe i najszybsze maszyny na zlocie!”'],
  },
  {
    id: 'meet_spotter_filip',
    name: 'Filip · CarbonLens',
    role: 'spotter',
    roleLabel: 'Spotter Hypercarów',
    carLabel: 'Sony A1',
    carHp: 0,
    minPrestige: 'none',
    shirtHex: '#0d9488',
    accentHex: '#5eead4',
    relX: 8190,
    relY: 365,
    weekendOnly: true,
    linesHigh: ['„Ostrość złapana w punkt — wygląda obłędnie na nocnym asfalcie!”'],
    linesLow: ['„Dzisiaj stoi tu z 30 pięknych fur, kolejka po zdjęcia jest długa.”'],
  },
  {
    id: 'meet_vip_lorenzo',
    name: 'Damian „Lambo” · Revuelto V12',
    role: 'vip_owner',
    roleLabel: 'Właściciel Hypercara V12',
    carLabel: 'Lamborghini Revuelto',
    carHp: 1015,
    minPrestige: 'envy_admire',
    shirtHex: '#eab308',
    accentHex: '#fef08a',
    relX: 8650,
    relY: 365,
    weekendOnly: true,
    linesHigh: [
      '„Szacunek za maszynę! Nawet przy moim V12 ludzie podziwiają Twoje cacko!”',
    ],
    linesLow: [
      '„Haha, serio podjechałeś tutaj tym autem? Nie mam o czym z Tobą gadać, mały.”',
    ],
  },
  {
    id: 'meet_racer_nikodem',
    name: 'Nikodem · GT-R 900KM',
    role: 'street_racer',
    roleLabel: 'Król Królewskiego Przelotu',
    carLabel: 'Nissan GT-R R35 900KM',
    carHp: 900,
    minPrestige: 'respect',
    shirtHex: '#6366f1',
    accentHex: '#a5b4fc',
    relX: 8830,
    relY: 740,
    weekendOnly: true,
    linesHigh: [
      '„Chcesz spróbować Królewskiego Przelotu przez Aleję Główną? Kasa leży na masce!”',
    ],
    linesLow: [
      '„Zejdź z linii startu kolego, tutaj ścigają się prawdziwe potwory.”',
    ],
  },
  {
    id: 'meet_tuner_kuba',
    name: 'Kuba · ExhaustLab',
    role: 'tuner',
    roleLabel: 'Specjalista od Wydechów',
    carLabel: 'BMW M4 Competition CSL',
    carHp: 550,
    minPrestige: 'respect',
    shirtHex: '#f97316',
    accentHex: '#fdba74',
    relX: 8160,
    relY: 645,
    weekendOnly: true,
    linesHigh: ['„Brzmienie Twojego auta niesie się aż pod S8! Złota robota!”'],
    linesLow: ['„Ten wydech brzmi jak odkurzacz... Bez urazy, ale wpadnij jak zrobisz projekt.”'],
  },
  {
    id: 'meet_vip_natalka',
    name: 'Natalia · Ferrari Club',
    role: 'vip_owner',
    roleLabel: 'VIP Weekendowy',
    carLabel: 'Ferrari SF90 Stradale',
    carHp: 1000,
    minPrestige: 'envy_admire',
    shirtHex: '#dc2626',
    accentHex: '#fca5a5',
    relX: 9010,
    relY: 635,
    weekendOnly: true,
    linesHigh: ['„Elegancki wóz! Miło widzieć tu kogoś z klasą — zazdrość w tłumie gwarantowana!”'],
    linesLow: ['„Przykro mi, ale nawet nie kojarzę żebyś miał tu godne auto na rozmowę.”'],
  },
];

export function syncCarMeetNpcs(
  existingPeds: LivePedestrianNpc[],
  currentDate: string,
  currentTimeMinutes: number
): LivePedestrianNpc[] {
  const sched = getCarMeetScheduleState(currentDate, currentTimeMinutes);
  const nonMeetPeds = existingPeds.filter((p) => !p.isCarMeetNpc);
  const currentMeetPeds = existingPeds.filter((p) => p.isCarMeetNpc);

  const desiredBlueprints =
    sched.phase === 'daytime'
      ? []
      : sched.phase === 'weekend_peak'
        ? CAR_MEET_ATTENDEE_BLUEPRINTS
        : CAR_MEET_ATTENDEE_BLUEPRINTS.filter((b) => !b.weekendOnly);

  if (currentMeetPeds.length === desiredBlueprints.length) {
    return existingPeds;
  }

  const nextMeetPeds: LivePedestrianNpc[] = desiredBlueprints.map((bp, idx) => {
    const existing = currentMeetPeds.find((p) => p.meetAttendeeId === bp.id);
    if (existing) return existing;
    const isSpotter = bp.role === 'spotter';
    return {
      id: `ped_meet_${bp.id}`,
      kind: isSpotter ? 'spotter' : 'citizen',
      archetypeId: isSpotter ? 'car_spotter' : 'citizen',
      name: bp.name,
      subtitle: `${bp.roleLabel} · ${bp.carLabel}`,
      x: MC_DX + bp.relX,
      y: MC_DY + bp.relY,
      baseY: MC_DY + bp.relY,
      direction: idx % 2 === 0 ? 1 : -1,
      speedPxPerSec: isSpotter ? 26 + (idx % 3) * 5 : 18 + (idx % 3) * 4,
      shirtHex: bp.shirtHex,
      headHex: '#eac096',
      accentHex: bp.accentHex,
      speechLines: [...bp.linesHigh, ...bp.linesLow],
      currentSpeech: bp.linesHigh[0] ?? null,
      speechTimerSec: 6.5,
      erraticPhase: idx * 0.7,
      interacted: false,
      photoFlashTimerSec: 0,
      photoPoseTimerSec: 0,
      photoCooldownSec: isSpotter ? 3.5 + idx * 1.4 : undefined,
      isCarMeetNpc: true,
      meetAttendeeId: bp.id,
      meetRole: bp.role,
      meetCarLabel: bp.carLabel,
      meetCarHp: bp.carHp,
      meetMinPrestige: bp.minPrestige,
    };
  });

  return [...nonMeetPeds, ...nextMeetPeds];
}

export interface CarMeetVehicleEvaluation {
  tier: CarMeetPrestigeTier;
  score: number;
  carLabel: string;
  headline: string;
  badge: string;
  entryBannerTitle: string;
  entryBannerText: string;
  exitBannerTitle: string;
  exitBannerText: string;
  crowdAttentionMode: 'ignored' | 'shame' | 'respect' | 'admire_envy' | 'all_eyes';
  isRental: boolean;
  isSportsOrExotic: boolean;
  effectiveValuePln: number;
  effectiveHp: number;
  rentalPortalName?: string;
  entryHappinessDelta: number;
  entryStressDelta: number;
  entryRepDelta: number;
  exitHappinessDelta: number;
  exitStressDelta: number;
  exitRepDelta: number;
}

export function evaluatePlayerVehicleForCarMeet(
  car: OwnedCar | null,
  save?: SaveGame
): CarMeetVehicleEvaluation {
  if (!car) {
    return {
      tier: 'none',
      score: 0,
      carLabel: 'Pieszo / Rower',
      headline: 'Przyszedłeś bez własnego auta',
      badge: '🚶 PIESZO',
      entryBannerTitle: '🚶 Jesteś na zlocie pieszo',
      entryBannerText:
        'Możesz rozejrzeć się po placu, ale bez konkretnego samochodu mało kto chce gadać i nie wystartujesz w wyścigach.',
      exitBannerTitle: '🚶 Opuszczasz zlot pieszo',
      exitBannerText: 'Wróć tu swoim autem, żeby wzbudzić podziw lub stanąć na kresce.',
      crowdAttentionMode: 'ignored',
      isRental: false,
      isSportsOrExotic: false,
      effectiveValuePln: 0,
      effectiveHp: 0,
      entryHappinessDelta: 0,
      entryStressDelta: 0,
      entryRepDelta: 0,
      exitHappinessDelta: 0,
      exitStressDelta: 0,
      exitRepDelta: 0,
    };
  }

  const modelId = car.config.modelId ?? '';
  const modelSpec = modelId
    ? SHOWROOM_MODELS.find((m) => m.id === modelId)
    : undefined;
  const portalOffer = modelId
    ? ALL_PORTAL_OFFERS.find((o) => o.id === modelId)
    : undefined;
  const isRental = Boolean(
    car.isRental ||
      car.isTrackRentalCar ||
      car.rentalContractId ||
      save?.automotivePortals?.activeRentals?.some(
        (r) => r.carId === car.id && r.status === 'active'
      )
  );
  const rentalPortalName =
    car.rentalPortalName ||
    (portalOffer?.portalKey === '__sportrent__'
      ? 'SportRent18.pl'
      : portalOffer?.portalKey === '__premiummotors__'
        ? 'Premium Motors'
        : portalOffer?.portalKey === '__autolokale__'
          ? 'AutoLokale.pl'
          : undefined);

  const cleanModelName = (car.config.modelName ?? modelSpec?.model ?? '')
    .replace(/\s*\(Wynajem\)\s*/gi, '')
    .trim();
  const carLabel = `${car.config.brand} ${cleanModelName}${isRental ? ' (Wynajem)' : ''}`;

  const hp = Math.max(
    car.config.hp ?? 0,
    modelSpec?.baseHp ?? 0,
    portalOffer?.powerHp ?? 0
  );

  const portalEstimatedValue = portalOffer
    ? portalOffer.purchasePricePln ||
      (portalOffer.rentalTerms ? portalOffer.rentalTerms.dailyRatePln * 380 : 0)
    : 0;
  const isLuxuryBrand =
    car.config.brand === 'Ferrari' ||
    car.config.brand === 'Lamborghini' ||
    car.config.brand === 'Porsche' ||
    car.config.brand === 'Rolls-Royce' ||
    car.config.brand === 'Maserati' ||
    car.config.brand === 'McLaren' ||
    car.config.brand === 'Aston Martin' ||
    car.config.brand === 'Bugatti' ||
    car.config.brand === 'Mercedes-AMG';

  const isSporty = isSportyCarSpec({
    brand: car.config.brand,
    modelName: cleanModelName,
    trimName: car.config.trimName,
    bodyType: car.config.bodyType,
    series: modelSpec?.series,
    pkg: car.config.package,
  });
  const isSportsOrExotic =
    isSporty ||
    isLuxuryBrand ||
    car.config.bodyType === 'supercar' ||
    car.config.bodyType === 'coupe' ||
    hp >= 260 ||
    portalOffer?.portalKey === '__sportrent__' ||
    portalOffer?.portalKey === '__premiummotors__';

  // Rental cars store purchasePrice=0 / currentValue=0, so fall back to real portal value or HP/class estimate
  const rentalFallbackValue = isRental
    ? car.config.bodyType === 'supercar' || hp >= 500
      ? Math.max(950_000, hp * 2100)
      : isSportsOrExotic || hp >= 260
        ? Math.max(320_000, hp * 1050)
        : Math.max(95_000, hp * 750)
    : 0;

  const value = Math.max(
    car.currentValue ?? 0,
    car.purchasePrice ?? 0,
    modelSpec?.basePrice ?? 0,
    portalEstimatedValue,
    rentalFallbackValue
  );

  const techPct = car.techPct ?? 100;
  const cleanPct = car.cleanlinessPct ?? 100;
  const isUsed =
    !isRental &&
    (car.source === 'olx' || modelId.startsWith('used_'));
  const hasVisualMods = Boolean(
    (car.config.spoilerStyle && car.config.spoilerStyle !== 'none') ||
      car.config.aeroBodyKit ||
      car.config.isLowered ||
      (car.config.chipTuningStage ?? 0) > 0
  );

  let score = Math.round(value / 10000) + Math.round(hp / 10);
  if (hasVisualMods) score += 22;
  if (isLuxuryBrand) score += 40;
  if (isSportsOrExotic) score += 18;
  if (isRental && isSportsOrExotic) score += 12;
  if (!isUsed && car.year >= 2023) score += 14;
  if (techPct < 55) score -= 22;
  if (cleanPct < 35) score -= 18;

  // Tier 1: GRUZ / Cheap beater (never classify a modern rental or sports car as gruz!)
  if (
    !isRental &&
    !isSportsOrExotic &&
    (value < 26_000 ||
      (hp < 120 && value < 45_000) ||
      techPct < 45 ||
      (cleanPct < 20 && value < 120_000))
  ) {
    return {
      tier: 'gruz',
      score: Math.max(1, score),
      carLabel,
      headline: 'Tani „gruz” — tłum Cię ignoruje i drwi',
      badge: '😬 GRUZ / WSTYD',
      entryBannerTitle: `😬 Wjazd gruzem: ${carLabel}`,
      entryBannerText:
        'Kilka osób odwraca wzrok i śmieje się pod nosem. Spotterzy nawet nie podnoszą aparatów — prawie nikt nie chce z Tobą rozmawiać!',
      exitBannerTitle: `😳 WSTYD PRZY WYJEŹDZIE! (${carLabel})`,
      exitBannerText:
        'Gdy wyjeżdżasz tym tanim autem obok Porsche i M-ek, słyszysz śmiechy, gwizdy i docinki z placu. Czujesz spory wstyd!',
      crowdAttentionMode: 'shame',
      isRental,
      isSportsOrExotic,
      effectiveValuePln: value,
      effectiveHp: hp,
      rentalPortalName,
      entryHappinessDelta: -2,
      entryStressDelta: 4,
      entryRepDelta: 0,
      exitHappinessDelta: -5,
      exitStressDelta: 6,
      exitRepDelta: -1,
    };
  }

  // Tier 5: Showstopper (Exotic / Supercar / Ultra-luxury / >= 520 HP or >= 650k, including rented supercars!)
  if (
    value >= 650_000 ||
    hp >= 520 ||
    (isLuxuryBrand && value >= 400_000) ||
    (isRental && portalOffer?.portalKey === '__sportrent__' && hp >= 480)
  ) {
    return {
      tier: 'showstopper',
      score,
      carLabel,
      headline: isRental
        ? 'CAŁA UWAGA NA TOBIE! Wypożyczona bestia robi show'
        : 'CAŁA UWAGA NA TOBIE! Król Zlotu',
      badge: isRental ? '👑 WYNAJEM · SZAŁ NA PLACU' : '👑 CAŁA UWAGA NA MNIE',
      entryBannerTitle: `👑 CAŁA UWAGA SKONCENTROWANA NA TOBIE! (${carLabel})`,
      entryBannerText: isRental
        ? `Plac zamiera, flesze aparatów błyskają bez przerwy! Tłum od razu się schodzi — nikomu nie przeszkadza, że to wypożyczone auto${rentalPortalName ? ` (${rentalPortalName})` : ''}, bo ${hp} KM robi absolutny szał!`
        : 'Plac zamiera, flesze aparatów błyskają bez przerwy! Wszyscy spotterzy i kierowcy patrzą na Twoje auto — jedni z zachwytem, drudzy z czystą zazdrością!',
      exitBannerTitle: `📸👑 Królewski wyjazd ze zlotu! (${carLabel})`,
      exitBannerText: isRental
        ? 'Tłum nagrywa telefonami każdy metr Twojego wyjazdu — wejście wypożyczonym supersamochodem zostawiło mocne wrażenie!'
        : 'Tłum nagrywa telefonami każdy metr Twojego wyjazdu. Podziw, respekt i zazdrość rywali aż kipią na parkingu!',
      crowdAttentionMode: 'all_eyes',
      isRental,
      isSportsOrExotic,
      effectiveValuePln: value,
      effectiveHp: hp,
      rentalPortalName,
      entryHappinessDelta: 7,
      entryStressDelta: -6,
      entryRepDelta: isRental ? 4 : 5,
      exitHappinessDelta: 6,
      exitStressDelta: -5,
      exitRepDelta: isRental ? 2 : 3,
    };
  }

  // Tier 4: Envy & Admiration (>= 260k, >= 300 HP, OR any rented sports car!)
  if (value >= 260_000 || hp >= 300 || (isRental && isSportsOrExotic)) {
    return {
      tier: 'envy_admire',
      score,
      carLabel,
      headline: isRental
        ? 'Tłum się ogląda! Wypożyczone sportowe auto przyciąga wzrok'
        : 'Podziw, szacunek i zazdrość na placu!',
      badge: isRental ? '🔥 SPORT Z WYNAJMU' : '🔥 PODZIW I ZAZDROŚĆ',
      entryBannerTitle: isRental
        ? `🔥 Wszystkie głowy odwracają się za wypożyczonym ${cleanModelName}! (${hp} KM)`
        : `🔥 Podziw i zazdrość! (${carLabel} · ${hp} KM)`,
      entryBannerText: isRental
        ? `Spotterzy natychmiast wyciągają aparaty, a ludzie podchodzą bliżej podziwiać ${car.config.brand} ${cleanModelName}${rentalPortalName ? ` z ${rentalPortalName}` : ''}. Zero nudy na placu!`
        : 'Spotterzy od razu wycelowali obiektywy, a tunerzy podchodzą z uznaniem. Widać też zazdrosne spojrzenia rywali!',
      exitBannerTitle: `🔥 Głośny wyjazd w blasku fleszy! (${carLabel})`,
      exitBannerText:
        'Ludzie odprowadzają Twój samochód wzrokiem pełnym podziwu i zazdrości. Świetny występ na zlocie!',
      crowdAttentionMode: 'admire_envy',
      isRental,
      isSportsOrExotic,
      effectiveValuePln: value,
      effectiveHp: hp,
      rentalPortalName,
      entryHappinessDelta: 4,
      entryStressDelta: -4,
      entryRepDelta: isRental ? 2 : 3,
      exitHappinessDelta: 4,
      exitStressDelta: -3,
      exitRepDelta: isRental ? 1 : 2,
    };
  }

  // Tier 2: Budget ordinary daily (only if not sporty & low value/HP)
  if (value < 85_000 && hp < 190 && !hasVisualMods && !isSportsOrExotic) {
    return {
      tier: 'budget',
      score,
      carLabel,
      headline: 'Zwykłe budżetowe auto — mały szacunek',
      badge: '😐 BUDŻETOWE',
      entryBannerTitle: `😐 Wjazd zwykłym autem: ${carLabel}`,
      entryBannerText:
        'Zwykły samochód nie robi tu wrażenia. Większość ekip Cię ignoruje i odmawia rozmowy, dopóki nie przyjedziesz czymś mocniejszym.',
      exitBannerTitle: `😳 Krępujący wyjazd (${carLabel})`,
      exitBannerText:
        'Wyjazd budżetowym autem ze zlotu sportowych fur wzbudza politowanie i lekki wstyd wśród widzów.',
      crowdAttentionMode: 'shame',
      isRental,
      isSportsOrExotic,
      effectiveValuePln: value,
      effectiveHp: hp,
      rentalPortalName,
      entryHappinessDelta: -1,
      entryStressDelta: 2,
      entryRepDelta: 0,
      exitHappinessDelta: -2,
      exitStressDelta: 3,
      exitRepDelta: 0,
    };
  }

  // Tier 3: Respectable project / warm hatch / tuned build / nice rental
  return {
    tier: 'respect',
    score,
    carLabel,
    headline: isRental
      ? 'Ładne wypożyczone auto — ludzie zwracają uwagę i chętnie zagadują'
      : 'Fajne auto — ekipa chętnie gada i zaprasza na kreskę',
    badge: isRental ? '✅ WYNAJEM · RESPEKT' : '✅ RESPEKT EKIPY',
    entryBannerTitle: `🏁 Dobry wjazd na zlot! (${carLabel} · ${hp} KM)`,
    entryBannerText: isRental
      ? 'Ludzie oglądają się za Twoim autem z wypożyczalni — możesz swobodnie poznawać ekipę i ustawiać przejazdy!'
      : 'Masz solidną furę — ekipa przybija piątkę, możesz normalnie poznawać ludzi i ustawiać wyścigi uliczne!',
    exitBannerTitle: `🏁 Udany wyjazd ze zlotu (${carLabel})`,
    exitBannerText: 'Zostawiasz po sobie dobre wrażenie na parkingu przy S8.',
    crowdAttentionMode: 'respect',
    isRental,
    isSportsOrExotic,
    effectiveValuePln: value,
    effectiveHp: hp,
    rentalPortalName,
    entryHappinessDelta: 2,
    entryStressDelta: -2,
    entryRepDelta: 1,
    exitHappinessDelta: 1,
    exitStressDelta: -1,
    exitRepDelta: 1,
  };
}

export interface CarMeetAppealSummary {
  score: number; // 0..100
  rawScore: number; // 0..100
  baseScore: number; // 0..85
  drivingBonus: number; // 0..35 earned while driving sports cars
  levelLabel: string;
  tier: CarMeetPrestigeTier;
  isSportsEligible: boolean;
  isRental: boolean;
  relationshipBonusPct: number; // 0..25%
  popularityFollowersBonus: number; // total IG followers gained via appeal
  totalFollowers: number;
  popularityLabel: string;
  reputationMultiplier: number; // 1.0..1.5
  sportDriveKm: number;
}

export function getCarMeetAppealSummary(
  car: OwnedCar | null,
  save?: SaveGame
): CarMeetAppealSummary {
  const evalRes = evaluatePlayerVehicleForCarMeet(car, save);
  const meet = save?.carMeet;
  const totalFollowers = save?.instagram?.followersCount ?? 0;
  const popularityFollowersBonus = Math.max(0, Math.round(meet?.popularityBonusFollowers ?? 0));
  const sportDriveKm = Math.max(0, Math.round(meet?.totalSportDriveKm ?? 0));

  let baseScore = 0;
  if (evalRes.tier === 'showstopper') baseScore = 76;
  else if (evalRes.tier === 'envy_admire') baseScore = 58;
  else if (evalRes.tier === 'respect') baseScore = 38;
  else if (evalRes.tier === 'budget') baseScore = 18;
  else if (evalRes.tier === 'gruz') baseScore = 6;

  if (car) {
    const cleanPct = car.cleanlinessPct ?? 100;
    const techPct = car.techPct ?? 100;
    const hasVisualMods = Boolean(
      (car.config.spoilerStyle && car.config.spoilerStyle !== 'none') ||
        car.config.aeroBodyKit ||
        car.config.isLowered ||
        (car.config.chipTuningStage ?? 0) > 0
    );
    if (evalRes.tier !== 'gruz' && evalRes.tier !== 'none') {
      if (hasVisualMods) baseScore += 6;
      if (cleanPct >= 85) baseScore += 3;
      else if (cleanPct < 35) baseScore -= 6;
      if (techPct < 55) baseScore -= 6;
      if (evalRes.isSportsOrExotic && evalRes.effectiveHp >= 450) baseScore += 4;
    }
  }
  baseScore = Math.max(0, Math.min(82, Math.round(baseScore)));

  const carDriveBonus = Math.max(0, Math.min(35, car?.carMeetAppeal ?? 0));
  const carryOver =
    car && evalRes.tier !== 'gruz' && evalRes.tier !== 'none'
      ? Math.min(8, Math.round((meet?.reputation ?? 0) / 25))
      : 0;
  const drivingBonus = Number(Math.min(35, carDriveBonus).toFixed(1));
  const rawScore = Math.max(0, Math.min(100, baseScore + carDriveBonus + carryOver));
  const score = Math.round(rawScore);

  const levelLabel =
    score >= 88
      ? 'Legenda zlotów'
      : score >= 70
        ? 'Gwiazda placu'
        : score >= 50
          ? 'Przyciąga wzrok'
          : score >= 28
            ? 'Zauważalny'
            : 'Niewidoczny';

  const relationshipBonusPct =
    score >= 85 ? 25 : score >= 65 ? 18 : score >= 45 ? 10 : score >= 25 ? 4 : 0;
  const reputationMultiplier =
    score >= 85 ? 1.5 : score >= 65 ? 1.3 : score >= 45 ? 1.15 : 1.0;

  const popularityLabel =
    score >= 85 || totalFollowers >= 2500
      ? 'Ikona zlotów'
      : score >= 65 || totalFollowers >= 900
        ? 'Lokalna gwiazda IG'
        : score >= 45 || totalFollowers >= 350
          ? 'Znany w mieście'
          : 'Niska rozpoznawalność';

  return {
    score,
    rawScore,
    baseScore,
    drivingBonus,
    levelLabel,
    tier: evalRes.tier,
    isSportsEligible: evalRes.isSportsOrExotic,
    isRental: evalRes.isRental,
    relationshipBonusPct,
    popularityFollowersBonus,
    totalFollowers,
    popularityLabel,
    reputationMultiplier,
    sportDriveKm,
  };
}

export function getCarMeetCrowdReactionLine(
  evalRes: CarMeetVehicleEvaluation,
  role: LivePedestrianNpc['meetRole'],
  isMoving: boolean
): string {
  const shortName = evalRes.carLabel.replace(/\s*\(Wynajem\)\s*/gi, '').trim();
  const hpTag = evalRes.effectiveHp > 0 ? ` ${evalRes.effectiveHp} KM` : '';

  if (evalRes.crowdAttentionMode === 'all_eyes') {
    if (role === 'spotter') {
      return isMoving
        ? `„📸🔥 PRZELOT! WSZYSCY PATRZYMY NA ${shortName.toUpperCase()}!”`
        : `„📸👑 ${shortName}${hpTag}! Złoty kadr na całą relację!”`;
    }
    if (role === 'vip_owner') {
      return evalRes.isRental
        ? `„😮 Nieważne że z wypożyczalni — ${shortName} robi miazgę na placu!”`
        : `„👑 Szacunek! ${shortName} przyćmiło pół parkingu VIP!”`;
    }
    if (role === 'street_racer') {
      return `„🔥 ${shortName}${hpTag}! Odważysz się stanąć z tym na kresce?”`;
    }
    if (role === 'tuner') {
      return `„🤯 Ale dźwięk! Cały zlot odwrócił głowy jak wjechałeś!”`;
    }
    return evalRes.isRental
      ? `„👀 Nagrywaj! Ktoś podjechał wypożyczonym ${shortName}! Ale szał!”`
      : `„👀 Patrz na to ${shortName}! Zazdroszczę jak cholera!”`;
  }

  if (evalRes.crowdAttentionMode === 'admire_envy') {
    if (role === 'spotter') {
      return isMoving
        ? `„📸 Ale wjazd! ${shortName} w obiektywie!”`
        : `„📸 Super sztuka! ${shortName}${hpTag} idzie na stories!”`;
    }
    if (role === 'vip_owner') {
      return evalRes.isRental
        ? `„😏 Widzę rejestrację z wynajmu, ale ${shortName} i tak klasa!”`
        : `„👌 Konkretny wybór, wyróżnia się nawet w tym towarzystwie.”`;
    }
    if (role === 'street_racer') {
      return evalRes.isRental
        ? `„🏁 Wypożyczone ${shortName}? Zróbmy rundkę na S8, tylko bez rysy! 😄”`
        : `„🏁 Ładny sprzęt! Chcesz się sprawdzić na S8?”`;
    }
    if (role === 'tuner') {
      return `„🔧 Ale siedzi! Z bliska ${shortName} wygląda jeszcze lepiej!”`;
    }
    return evalRes.isRental
      ? `„👀 Ktoś wynajął ${shortName} na zlot! Robi robotę!”`
      : `„👀 Ale sztos fura! Wszyscy się oglądają!”`;
  }

  if (evalRes.crowdAttentionMode === 'respect') {
    if (role === 'spotter') return `„📸 Niezły wóz, ${shortName} dobrze wygląda w neonach.”`;
    if (role === 'street_racer') return `„🏁 ${shortName} — solidny sprzęt, staniesz na starcie?”`;
    return evalRes.isRental
      ? `„👀 O, ${shortName} z wypożyczalni — fajnie się prezentuje!”`
      : `„👍 Fajna fura, szanuję wjazd!”`;
  }

  return '„Haha, serio wjechał tu takim gruzem? 😂”';
}

const PRESTIGE_ORDER: Record<CarMeetPrestigeTier, number> = {
  none: 0,
  gruz: 1,
  budget: 2,
  respect: 3,
  envy_admire: 4,
  showstopper: 5,
};

export function getOrCreateCarMeetState(save: SaveGame): CarMeetState {
  return (
    save.carMeet ?? {
      reputation: 0,
      racesWon: 0,
      racesLost: 0,
      totalMeetsVisited: 0,
      lastVisitDate: null,
      lastMeetRewardDate: null,
      metContacts: [],
    }
  );
}

export function interactWithCarMeetNpc(
  save: SaveGame,
  npc: LivePedestrianNpc,
  playerCar: OwnedCar | null
): {
  nextState: SaveGame;
  accepted: boolean;
  replyLine: string;
  moodNote: string;
  repGained: number;
} {
  const evalRes = evaluatePlayerVehicleForCarMeet(playerCar, save);
  const bp = CAR_MEET_ATTENDEE_BLUEPRINTS.find((b) => b.id === npc.meetAttendeeId);
  const minReq: CarMeetPrestigeTier = bp?.minPrestige ?? npc.meetMinPrestige ?? 'respect';
  const curState = getOrCreateCarMeetState(save);

  const playerRank = PRESTIGE_ORDER[evalRes.tier];
  const reqRank = PRESTIGE_ORDER[minReq];

  // Cheap / gruz / pedestrian rejection if below requirement (or spotters gracefully decline if gruz)
  const isRejected =
    evalRes.tier === 'gruz' ||
    (evalRes.tier === 'none' && bp?.role !== 'spotter' && bp?.role !== 'spectator') ||
    playerRank < reqRank;

  if (isRejected) {
    const lowPool = bp?.linesLow ?? ['„Sorki, wpadnij lepszym autem to pogadamy.”'];
    const replyLine = lowPool[Math.floor(Math.random() * lowPool.length)];
    const hapHit = evalRes.tier === 'gruz' ? -2 : -1;
    const strHit = evalRes.tier === 'gruz' ? 2 : 1;
    return {
      nextState: {
        ...save,
        happiness: Math.max(0, Math.min(100, (save.happiness ?? 65) + hapHit)),
        stress: Math.max(0, Math.min(100, (save.stress ?? 20) + strHit)),
      },
      accepted: false,
      replyLine,
      moodNote: `Odmowa rozmowy (auto: ${evalRes.carLabel}) · ${hapHit} Humor`,
      repGained: 0,
    };
  }

  const highPool = bp?.linesHigh ?? ['„Świetna fura! Dobrze Cię poznać na zlocie!”'];
  const replyLine =
    evalRes.isRental && (evalRes.tier === 'showstopper' || evalRes.tier === 'envy_admire')
      ? getCarMeetCrowdReactionLine(evalRes, bp?.role ?? npc.meetRole, false)
      : highPool[Math.floor(Math.random() * highPool.length)];
  const appeal = getCarMeetAppealSummary(playerCar, save);
  const baseRepGained =
    evalRes.tier === 'showstopper' ? 5 : evalRes.tier === 'envy_admire' ? 3 : 2;
  const repGained = Math.max(1, Math.round(baseRepGained * appeal.reputationMultiplier));

  const trustFirstBonus =
    (evalRes.tier === 'showstopper' ? 40 : 20) +
    Math.round(appeal.relationshipBonusPct * 0.4);
  const trustRepeatBonus =
    (evalRes.tier === 'showstopper' ? 12 : 6) +
    Math.round(appeal.relationshipBonusPct * 0.25);

  const followersGain =
    appeal.score >= 70 ? 4 : appeal.score >= 50 ? 2 : appeal.score >= 35 ? 1 : 0;

  const existingIdx = curState.metContacts.findIndex((c) => c.id === (bp?.id ?? npc.id));
  const updatedContacts: CarMeetContactRecord[] = [...curState.metContacts];
  const isFirstMeet = existingIdx === -1;

  if (isFirstMeet) {
    updatedContacts.push({
      id: bp?.id ?? npc.id,
      name: npc.name,
      roleLabel: bp?.roleLabel ?? npc.subtitle,
      carLabel: bp?.carLabel ?? npc.meetCarLabel ?? 'Uczestnik zlotu',
      carHp: bp?.carHp ?? npc.meetCarHp ?? 0,
      trustLevel: Math.min(100, trustFirstBonus),
      metDate: save.currentDate,
      lastTalkedDate: save.currentDate,
      notes:
        evalRes.tier === 'showstopper'
          ? evalRes.isRental
            ? 'Pod wrażeniem wypożyczonego supersamochodu'
            : 'Pod ogromnym wrażeniem Twojego auta'
          : 'Znajomy ze zlotów podmiejskich S8',
    });
  } else {
    const prev = updatedContacts[existingIdx];
    updatedContacts[existingIdx] = {
      ...prev,
      trustLevel: Math.min(100, prev.trustLevel + trustRepeatBonus),
      lastTalkedDate: save.currentDate,
    };
  }

  const nextInstagram =
    followersGain > 0
      ? (() => {
          const ig = save.instagram ?? createInitialInstagramState(save.playerName);
          return {
            ...ig,
            followersCount: ig.followersCount + followersGain,
          };
        })()
      : save.instagram;

  const hapGain = evalRes.tier === 'showstopper' ? 4 : 2;
  return {
    nextState: {
      ...save,
      happiness: Math.max(0, Math.min(100, (save.happiness ?? 65) + hapGain)),
      stress: Math.max(0, Math.min(100, (save.stress ?? 20) - 2)),
      instagram: nextInstagram,
      carMeet: {
        ...curState,
        reputation: curState.reputation + repGained,
        metContacts: updatedContacts,
        appealScore: Math.max(curState.appealScore ?? 0, appeal.score),
        popularityBonusFollowers:
          (curState.popularityBonusFollowers ?? 0) + followersGain,
      },
    },
    accepted: true,
    replyLine,
    moodNote: `${isFirstMeet ? 'Nowa znajomość! ' : ''}+${repGained} Rep · +${hapGain} Humor${followersGain > 0 ? ` · +${followersGain} obs.` : ''}`,
    repGained,
  };
}

export function recordCarMeetVisit(
  save: SaveGame,
  playerCar: OwnedCar | null,
  eventKind: 'enter' | 'exit',
  currentDate: string,
  currentTimeMinutes: number
): {
  nextState: SaveGame;
  evalResult: CarMeetVehicleEvaluation;
  schedule: CarMeetScheduleInfo;
} {
  const schedule = getCarMeetScheduleState(currentDate, currentTimeMinutes);
  const evalResult = evaluatePlayerVehicleForCarMeet(playerCar, save);
  const cur = getOrCreateCarMeetState(save);

  if (!schedule.isActiveMeet) {
    return { nextState: save, evalResult, schedule };
  }

  const appeal = getCarMeetAppealSummary(playerCar, save);
  const hapDelta =
    eventKind === 'enter' ? evalResult.entryHappinessDelta : evalResult.exitHappinessDelta;
  const strDelta =
    eventKind === 'enter' ? evalResult.entryStressDelta : evalResult.exitStressDelta;
  const rawRepDelta =
    eventKind === 'enter' ? evalResult.entryRepDelta : evalResult.exitRepDelta;

  // Throttle daily entry/exit reputation farming to once per date while keeping mood/shame feedback crisp
  const canRewardToday = cur.lastMeetRewardDate !== currentDate;
  const scaledRawRep =
    rawRepDelta > 0
      ? Math.max(1, Math.round(rawRepDelta * appeal.reputationMultiplier))
      : rawRepDelta;
  const repDelta =
    scaledRawRep > 0 ? (canRewardToday ? scaledRawRep : 0) : scaledRawRep;

  const visitFollowersGain =
    canRewardToday && eventKind === 'enter' && appeal.score >= 45
      ? appeal.score >= 85
        ? 10
        : appeal.score >= 65
          ? 6
          : 3
      : 0;
  const nextInstagram =
    visitFollowersGain > 0
      ? (() => {
          const ig = save.instagram ?? createInitialInstagramState(save.playerName);
          return {
            ...ig,
            followersCount: ig.followersCount + visitFollowersGain,
          };
        })()
      : save.instagram;

  const isNewDayVisit = cur.lastVisitDate !== currentDate;

  return {
    nextState: {
      ...save,
      happiness: Math.max(0, Math.min(100, (save.happiness ?? 65) + hapDelta)),
      stress: Math.max(0, Math.min(100, (save.stress ?? 20) + strDelta)),
      instagram: nextInstagram,
      carMeet: {
        ...cur,
        reputation: Math.max(0, cur.reputation + repDelta),
        totalMeetsVisited: cur.totalMeetsVisited + (eventKind === 'enter' && isNewDayVisit ? 1 : 0),
        lastVisitDate: currentDate,
        lastMeetRewardDate:
          eventKind === 'exit' && canRewardToday && rawRepDelta > 0
            ? currentDate
            : cur.lastMeetRewardDate,
        appealScore: Math.max(cur.appealScore ?? 0, appeal.score),
        popularityBonusFollowers:
          (cur.popularityBonusFollowers ?? 0) + visitFollowersGain,
      },
    },
    evalResult,
    schedule,
  };
}

// ============================================================================
// STREET RACING (WYŚCIGI PO ULICACH ZE ZLOTU S8)
// ============================================================================

export type StreetRaceRouteId =
  | 's8_sprint_east'
  | 'lipowa_dk92_loop'
  | 'metropolia_midnight_run';

export interface StreetRaceRivalSpec {
  id: string;
  driverName: string;
  carLabel: string;
  hp: number;
  paintHex: string;
  carClass: LiveCarClass;
  topSpeedKmh: number;
  skillMult: number; // 0.85..1.05
  recommendedStakePln: number;
  minPlayerHpHint: number;
}

export interface StreetRaceRouteSpec {
  id: StreetRaceRouteId;
  name: string;
  subtitle: string;
  distanceLabel: string;
  difficultyLabel: 'Średni' | 'Trudny' | 'Ekstremalny';
  startPos: { x: number; y: number; angle: number };
  waypoints: Array<{ x: number; y: number; label: string }>;
}

export const STREET_RACE_RIVALS: StreetRaceRivalSpec[] = [
  {
    id: 'rival_golf_gti',
    driverName: 'Bartek „GTI”',
    carLabel: 'VW Golf VIII GTI Clubsport',
    hp: 300,
    paintHex: '#dc2626',
    carClass: 'sport',
    topSpeedKmh: 228,
    skillMult: 0.88,
    recommendedStakePln: 2000,
    minPlayerHpHint: 180,
  },
  {
    id: 'rival_m340i',
    driverName: 'Szymon „Turbo”',
    carLabel: 'BMW M340i xDrive Stage 2',
    hp: 460,
    paintHex: '#1e3a8a',
    carClass: 'sport',
    topSpeedKmh: 258,
    skillMult: 0.93,
    recommendedStakePln: 5000,
    minPlayerHpHint: 300,
  },
  {
    id: 'rival_rs6',
    driverName: 'Wiktor „V10”',
    carLabel: 'Audi RS 6 Avant Performance',
    hp: 630,
    paintHex: '#1e293b',
    carClass: 'sport',
    topSpeedKmh: 286,
    skillMult: 0.97,
    recommendedStakePln: 12000,
    minPlayerHpHint: 450,
  },
  {
    id: 'rival_gtr_900',
    driverName: 'Nikodem „Godzilla”',
    carLabel: 'Nissan GT-R R35 900KM',
    hp: 900,
    paintHex: '#2563eb',
    carClass: 'sport',
    topSpeedKmh: 318,
    skillMult: 1.0,
    recommendedStakePln: 25000,
    minPlayerHpHint: 600,
  },
];

export const STREET_RACE_ROUTES: StreetRaceRouteSpec[] = [
  {
    id: 's8_sprint_east',
    name: 'S8 Nocny Przelot (Sprint i Powrót)',
    subtitle: 'Szybka prosta S8 do węzła S7, zawrotka i finisz pod wjazdem na parking zlotowy.',
    distanceLabel: '~1.4 km (Ekspresowy)',
    difficultyLabel: 'Średni',
    startPos: { x: MC_DX + 8550, y: MC_DY + 1060, angle: Math.PI },
    waypoints: [
      { x: MC_DX + 7520, y: MC_DY + 1060, label: 'CP 1 · Wiadukt InPost S8' },
      { x: MC_DX + 6620, y: MC_DY + 1120, label: 'CP 2 · Nawrót Węzeł S7/S8' },
      { x: MC_DX + 7680, y: MC_DY + 1180, label: 'CP 3 · Prosta powrotna S8' },
      { x: MC_DX + 8600, y: MC_DY + 1180, label: 'META · Brama Zlotu S8' },
    ],
  },
  {
    id: 'lipowa_dk92_loop',
    name: 'Pętla Lipowa – DK92 – S8',
    subtitle: 'Ostre zakręty przez Wieś Lipową, zjazd na DK-92 i długi gaz po S8.',
    distanceLabel: '~2.9 km (Techniczny)',
    difficultyLabel: 'Trudny',
    startPos: { x: MC_DX + 8630, y: MC_DY + 1180, angle: 0 },
    waypoints: [
      { x: MC_DX + 9354, y: MC_DY + 1120, label: 'CP 1 · Zjazd Wieś Lipowa' },
      { x: MC_DX + 9354, y: MC_DY + 720, label: 'CP 2 · Wjazd ul. Lipowa' },
      { x: MC_DX + 10600, y: MC_DY + 720, label: 'CP 3 · Karczma Pod Dębem' },
      { x: MC_DX + 11760, y: MC_DY + 720, label: 'CP 4 · Skrzyżowanie DK-92' },
      { x: MC_DX + 11760, y: MC_DY + 1120, label: 'CP 5 · Powrót na S8' },
      { x: MC_DX + 8620, y: MC_DY + 1060, label: 'META · Parking Zlotowy S8' },
    ],
  },
  {
    id: 'metropolia_midnight_run',
    name: 'Królewski Przelot przez Centrum',
    subtitle: 'Nielegalny wyścig w serce miasta: S8 → Aleja Salonów → Bulwar Południowy → S8.',
    distanceLabel: '~5.6 km (Wielka Pętla)',
    difficultyLabel: 'Ekstremalny',
    startPos: { x: MC_DX + 8550, y: MC_DY + 1060, angle: Math.PI },
    waypoints: [
      { x: MC_DX + 6600, y: MC_DY + 1120, label: 'CP 1 · Węzeł S7/S8' },
      { x: MC_DX + 6600, y: MC_DY + 476, label: 'CP 2 · Wjazd Aleja Główna' },
      { x: MC_DX + 2340, y: MC_DY + 476, label: 'CP 3 · Aleja Salonów VIP' },
      { x: MC_DX + 2340, y: MC_DY + 1106, label: 'CP 4 · Bulwar / Kasyno Royal' },
      { x: MC_DX + 6600, y: MC_DY + 1120, label: 'CP 5 · Powrót na S8' },
      { x: MC_DX + 8560, y: MC_DY + 1180, label: 'META · Wielki Zlot S8' },
    ],
  },
];

export function resolveStreetRaceOutcome(
  save: SaveGame,
  params: {
    won: boolean;
    forfeit?: boolean;
    stakePln: number;
    rival: StreetRaceRivalSpec;
    route: StreetRaceRouteSpec;
    elapsedSec: number;
  }
): {
  nextState: SaveGame;
  summaryText: string;
  netCashDelta: number;
  repDelta: number;
} {
  const cur = getOrCreateCarMeetState(save);
  const stake = Math.max(0, Math.round(params.stakePln));
  const curCash = save.cashBalance ?? save.cash ?? 0;

  if (params.won) {
    const repGain = Math.max(8, Math.round(stake / 1000) + 6);
    const nextCash = curCash + stake;
    const nextHap = Math.min(100, (save.happiness ?? 65) + 9);
    const nextStr = Math.max(0, (save.stress ?? 20) - 6);
    return {
      nextState: {
        ...save,
        cashBalance: nextCash,
        cash: nextCash,
        happiness: nextHap,
        stress: nextStr,
        carMeet: {
          ...cur,
          reputation: cur.reputation + repGain,
          racesWon: cur.racesWon + 1,
        },
      },
      summaryText: `🏆 WYGRANA! Pokonałeś ${params.rival.driverName} (${params.rival.carLabel}) w ${params.elapsedSec.toFixed(1)}s! Zysk: +${stake.toLocaleString('pl-PL')} PLN i +${repGain} Reputacji!`,
      netCashDelta: stake,
      repDelta: repGain,
    };
  }

  const nextCash = Math.max(0, curCash - stake);
  const repLoss = params.forfeit ? 5 : 2;
  const nextHap = Math.max(0, (save.happiness ?? 65) - (params.forfeit ? 6 : 4));
  const nextStr = Math.min(100, (save.stress ?? 20) + 5);
  return {
    nextState: {
      ...save,
      cashBalance: nextCash,
      cash: nextCash,
      happiness: nextHap,
      stress: nextStr,
      carMeet: {
        ...cur,
        reputation: Math.max(0, cur.reputation - repLoss),
        racesLost: cur.racesLost + 1,
      },
    },
    summaryText: params.forfeit
      ? `🏳️ Przerwano wyścig! Tracisz stawkę ${stake.toLocaleString('pl-PL')} PLN i -${repLoss} Reputacji.`
      : `💨 PRZEGRANA! ${params.rival.driverName} (${params.rival.carLabel}) był pierwszy na mecie. Tracisz ${stake.toLocaleString('pl-PL')} PLN.`,
    netCashDelta: -stake,
    repDelta: -repLoss,
  };
}
