/**
 * Handcrafted 2D Top-Down Workplace Blueprints for all 16 playable jobs:
 * - 7 Casual Jobs (dorywcza)
 * - 7 Full-Time Jobs (etat)
 * - Żabka 2D Store Interior
 * - InPost 2D Sorting Hub & Loading Bay
 */

export type Workplace2DJobId =
  | 'flyers'
  | 'car_wash'
  | 'cafe_helper'
  | 'tutor'
  | 'warehouse_casual'
  | 'construction_helper'
  | 'freelance_media'
  | 'shop_clerk'
  | 'company_driver'
  | 'logistics'
  | 'customer_ops'
  | 'financial_analyst'
  | 'software_dev'
  | 'investment_director'
  | 'zabka_2d'
  | 'inpost_2d'
  | 'kiosk_clerk'
  | 'mcdonalds_crew'
  | 'cleaner_service'
  | 'security_guard';

export type FloorPattern =
  | 'asphalt_plaza'
  | 'wet_concrete'
  | 'warm_wood'
  | 'classroom_parquet'
  | 'warehouse_concrete'
  | 'construction_site'
  | 'studio_wood'
  | 'supermarket_tile'
  | 'garage_epoxy'
  | 'office_carpet'
  | 'executive_marble'
  | 'zabka_tile'
  | 'inpost_hub';

export type PropKind =
  | 'desk'
  | 'counter'
  | 'shelf'
  | 'fridge'
  | 'car'
  | 'van'
  | 'pallet'
  | 'conveyor'
  | 'coffee_bar'
  | 'table_round'
  | 'chalkboard'
  | 'scaffold'
  | 'mixer'
  | 'server_rack'
  | 'conference_table'
  | 'plant'
  | 'mailbox'
  | 'poster_pillar'
  | 'hotdog_grill'
  | 'monitor_wall'
  | 'printer'
  | 'ramp_gate'
  | 'crate_stack'
  | 'carpet_rug';

export interface WorkplaceProp {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  accent?: string;
  label?: string;
  solid: boolean;
}

export interface WorkplaceNpc {
  id: string;
  name: string;
  role: string;
  x: number;
  y: number;
  shirtColor: string;
  hairColor: string;
  line: string;
}

export type StationTaskSpec =
  | {
      kind: 'sequence';
      prompt: string;
      hint: string;
      steps: { id: string; label: string; emoji: string }[];
    }
  | {
      kind: 'choice';
      prompt: string;
      scenario: string;
      options: { id: string; label: string; correct: boolean; feedback: string }[];
    }
  | {
      kind: 'sort_items';
      prompt: string;
      bins: { id: string; label: string; color: string }[];
      items: { id: string; label: string; emoji: string; targetBinId: string }[];
    }
  | {
      kind: 'clean_spots';
      prompt: string;
      surfaceLabel: string;
      surfaceColor: string;
      spotColor: string;
      actionVerb: string;
      spotCount: number;
    }
  | {
      kind: 'timing_bar';
      prompt: string;
      targetLabel: string;
      hitsRequired: number;
      speed: number;
      zoneWidthPct: number;
    }
  | {
      kind: 'hold_action';
      prompt: string;
      actionLabel: string;
      durationMs: number;
    };

export interface WorkplaceStation {
  id: string;
  label: string;
  shortLabel: string;
  emoji: string;
  x: number;
  y: number;
  radius: number;
  task: StationTaskSpec;
}

export interface WorkplaceBlueprint {
  id: Workplace2DJobId;
  title: string;
  employer: string;
  subtitle: string;
  floorPattern: FloorPattern;
  floorBase: string;
  floorSecondary: string;
  wallColor: string;
  accentColor: string;
  playerVestColor: string;
  footstepSurface: 'wood' | 'tile' | 'concrete' | 'carpet';
  ambientLabel: string;
  spawn: { x: number; y: number };
  shiftDurationSec: number;
  props: WorkplaceProp[];
  npcs: WorkplaceNpc[];
  stations: WorkplaceStation[];
}

export interface Workplace2DResult {
  played2D: boolean;
  quickSkipped: boolean;
  tasksCompleted: number;
  totalTasks: number;
  mistakes: number;
  accuracyPct: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'SKIP';
  /** Percentage bonus pay (0..25) */
  bonusPct: number;
  /** Extra knowledge gained from attentive 2D work (0..2) */
  knowledgeBonus: number;
  /** Percentage reduction in stress gain (0..25) */
  stressReliefPct: number;
}

export const ARENA_WIDTH = 880;
export const ARENA_HEIGHT = 540;
export const WALL_THICKNESS = 28;

export function calculateWorkplace2DResult(params: {
  played2D: boolean;
  quickSkipped: boolean;
  tasksCompleted: number;
  totalTasks: number;
  mistakes: number;
  timeRemainingRatio: number;
}): Workplace2DResult {
  if (params.quickSkipped || !params.played2D) {
    return {
      played2D: false,
      quickSkipped: true,
      tasksCompleted: params.tasksCompleted,
      totalTasks: params.totalTasks,
      mistakes: params.mistakes,
      accuracyPct: 0,
      grade: 'SKIP',
      bonusPct: 0,
      knowledgeBonus: 0,
      stressReliefPct: 0,
    };
  }

  const completionRatio = params.totalTasks > 0 ? params.tasksCompleted / params.totalTasks : 1;
  const rawAccuracy = Math.max(40, Math.round(100 - params.mistakes * 14));
  const accuracyPct = Math.round(rawAccuracy * completionRatio);
  const speedBonus = params.timeRemainingRatio >= 0.35 ? 4 : params.timeRemainingRatio >= 0.15 ? 2 : 0;

  let grade: Workplace2DResult['grade'] = 'C';
  let bonusPct = 8;
  let knowledgeBonus = 1;
  let stressReliefPct = 10;

  if (completionRatio >= 1 && params.mistakes === 0) {
    grade = 'S';
    bonusPct = Math.min(25, 22 + speedBonus);
    knowledgeBonus = 2;
    stressReliefPct = 25;
  } else if (completionRatio >= 1 && params.mistakes <= 1) {
    grade = 'A';
    bonusPct = Math.min(22, 16 + speedBonus);
    knowledgeBonus = 2;
    stressReliefPct = 20;
  } else if (completionRatio >= 0.75) {
    grade = 'B';
    bonusPct = Math.min(15, 11 + speedBonus);
    knowledgeBonus = 1;
    stressReliefPct = 14;
  } else {
    grade = 'C';
    bonusPct = 6;
    knowledgeBonus = 1;
    stressReliefPct = 8;
  }

  return {
    played2D: true,
    quickSkipped: false,
    tasksCompleted: params.tasksCompleted,
    totalTasks: params.totalTasks,
    mistakes: params.mistakes,
    accuracyPct,
    grade,
    bonusPct,
    knowledgeBonus,
    stressReliefPct,
  };
}

export const WORKPLACE_2D_BLUEPRINTS: Record<Workplace2DJobId, WorkplaceBlueprint> = {
  // =========================================================================
  // 1. ROZNOSZENIE ULOTEK I PLAKATÓW (flyers)
  // =========================================================================
  flyers: {
    id: 'flyers',
    title: 'Roznoszenie ulotek i plakatów',
    employer: 'Lokalna Agencja Promo',
    subtitle: 'Deptak miejski i strefa osiedlowa · 4 punkty dystrybucji',
    floorPattern: 'asphalt_plaza',
    floorBase: '#d6d3cb',
    floorSecondary: '#c7c3b8',
    wallColor: '#475569',
    accentColor: '#f59e0b',
    playerVestColor: '#f59e0b',
    footstepSurface: 'concrete',
    ambientLabel: 'Plac Miejski · Strefa Promocji',
    spawn: { x: 110, y: 270 },
    shiftDurationSec: 120,
    props: [
      { id: 'stand', kind: 'counter', x: 60, y: 120, w: 110, h: 52, color: '#f59e0b', accent: '#1e293b', label: 'STOISKO PROMO', solid: true },
      { id: 'box1', kind: 'mailbox', x: 320, y: 76, w: 120, h: 46, color: '#64748b', accent: '#cbd5e1', label: 'SKRZYNKI BLOK A', solid: true },
      { id: 'pillar', kind: 'poster_pillar', x: 660, y: 120, w: 72, h: 72, color: '#334155', accent: '#38bdf8', label: 'SŁUP', solid: true },
      { id: 'box2', kind: 'mailbox', x: 560, y: 410, w: 140, h: 48, color: '#64748b', accent: '#cbd5e1', label: 'SKRZYNKI BLOK B', solid: true },
      { id: 'bench1', kind: 'desk', x: 350, y: 250, w: 110, h: 36, color: '#92400e', accent: '#b45309', label: 'ŁAWKA', solid: true },
      { id: 'tree1', kind: 'plant', x: 220, y: 410, w: 54, h: 54, color: '#15803d', accent: '#22c55e', solid: true },
      { id: 'tree2', kind: 'plant', x: 760, y: 310, w: 54, h: 54, color: '#15803d', accent: '#22c55e', solid: true },
    ],
    npcs: [
      { id: 'promo_lead', name: 'Kuba', role: 'Koordynator', x: 115, y: 196, shirtColor: '#f59e0b', hairColor: '#1e293b', line: 'Pamiętaj — nie wrzucaj ulotek tam, gdzie jest zakaz reklam!' },
      { id: 'passerby', name: 'Pani Zofia', role: 'Przechodzień', x: 465, y: 318, shirtColor: '#0284c7', hairColor: '#94a3b8', line: 'O, promocja w piekarni za rogiem? Chętnie wezmę ulotkę.' },
    ],
    stations: [
      {
        id: 'flyers_pickup',
        label: 'Odbierz pakiet ulotek w punkcie Promo',
        shortLabel: 'Pakiet ulotek',
        emoji: '🗞️',
        x: 115,
        y: 205,
        radius: 42,
        task: {
          kind: 'sort_items',
          prompt: 'Posegreguj ulotki na odpowiednie strefy dystrybucji',
          bins: [
            { id: 'osiedle', label: 'Skrzynki osiedlowe', color: '#0ea5e9' },
            { id: 'deptak', label: 'Do ręki na deptaku', color: '#f59e0b' },
          ],
          items: [
            { id: 'i1', label: 'Gazetka supermarketu', emoji: '🛒', targetBinId: 'osiedle' },
            { id: 'i2', label: 'Kupon na kawę -50%', emoji: '☕', targetBinId: 'deptak' },
            { id: 'i3', label: 'Oferta internetu światłowod.', emoji: '📡', targetBinId: 'osiedle' },
            { id: 'i4', label: 'Zaproszenie na otwarcie siłowni', emoji: '🏋️', targetBinId: 'deptak' },
          ],
        },
      },
      {
        id: 'flyers_mailboxes',
        label: 'Rozłóż gazetki w skrzynkach (Blok A)',
        shortLabel: 'Skrzynki A',
        emoji: '📬',
        x: 380,
        y: 148,
        radius: 44,
        task: {
          kind: 'choice',
          prompt: 'Weryfikacja skrzynek pocztowych w klatce A',
          scenario: 'Na 3 skrzynkach wisi wyraźna naklejka „STOP REKLAMOM — NIE WRZUCAĆ ULOTEK”. Co robisz?',
          options: [
            { id: 'a', label: 'Wrzucam tylko do skrzynek bez zakazu reklam', correct: true, feedback: 'Brawo! Zero skarg od spółdzielni i pełna premia.' },
            { id: 'b', label: 'Wpycham ulotki wszędzie po równo', correct: false, feedback: 'Mieszkańcy zgłosili skargę do agencji promo.' },
            { id: 'c', label: 'Zostawiam całą paczkę na parapecie klatki', correct: false, feedback: 'Kontroler z agencji uznał to za niewykonane zlecenie.' },
          ],
        },
      },
      {
        id: 'flyers_pillar',
        label: 'Rozklej plakaty na słupie ogłoszeniowym',
        shortLabel: 'Słup ogłoszeń',
        emoji: '📌',
        x: 695,
        y: 222,
        radius: 44,
        task: {
          kind: 'sequence',
          prompt: 'Przyklej plakat koncertowy równo i bez bąbli',
          hint: 'Kliknij kroki w prawidłowej kolejności',
          steps: [
            { id: 's1', label: 'Oczyść powierzchnię słupa', emoji: '🧽' },
            { id: 's2', label: 'Nałóż klej tapicerski', emoji: '🖌️' },
            { id: 's3', label: 'Przyłóż i wyrównaj plakat', emoji: '📄' },
            { id: 's4', label: 'Wygładź bąble powietrza', emoji: '✨' },
          ],
        },
      },
      {
        id: 'flyers_handout',
        label: 'Rozdaj kupony przechodniom (Blok B)',
        shortLabel: 'Kupony deptak',
        emoji: '🤝',
        x: 625,
        y: 365,
        radius: 44,
        task: {
          kind: 'timing_bar',
          prompt: 'Wręczaj kupony w idealnym momencie mijania przechodniów',
          targetLabel: 'Złap zielone okno 3 razy',
          hitsRequired: 3,
          speed: 1.1,
          zoneWidthPct: 26,
        },
      },
    ],
  },

  // =========================================================================
  // 2. MYJNIA SAMOCHODOWA (car_wash)
  // =========================================================================
  car_wash: {
    id: 'car_wash',
    title: 'Myjnia samochodowa',
    employer: 'AutoBłysk Ręczna',
    subtitle: 'Hala detailingowa · 2 stanowiska mycia i odkurzania',
    floorPattern: 'wet_concrete',
    floorBase: '#cbd5e1',
    floorSecondary: '#94a3b8',
    wallColor: '#1e3a5f',
    accentColor: '#0ea5e9',
    playerVestColor: '#0284c7',
    footstepSurface: 'concrete',
    ambientLabel: 'Hala Myjni · AutoBłysk',
    spawn: { x: 110, y: 270 },
    shiftDurationSec: 120,
    props: [
      { id: 'car1', kind: 'car', x: 255, y: 118, w: 190, h: 96, color: '#dc2626', accent: '#e2e8f0', label: 'STANOWISKO 1 · SEDAN', solid: true },
      { id: 'car2', kind: 'car', x: 540, y: 315, w: 200, h: 102, color: '#1d4ed8', accent: '#cbd5e1', label: 'STANOWISKO 2 · SUV', solid: true },
      { id: 'chem_rack', kind: 'shelf', x: 64, y: 68, w: 120, h: 48, color: '#0369a1', accent: '#38bdf8', label: 'CHEMIA & PIANA', solid: true },
      { id: 'vac', kind: 'counter', x: 650, y: 80, w: 150, h: 52, color: '#334155', accent: '#facc15', label: 'ODKURZACZ PRO', solid: true },
      { id: 'mat_rack', kind: 'crate_stack', x: 80, y: 405, w: 120, h: 56, color: '#475569', accent: '#94a3b8', label: 'DYWANIKI', solid: true },
    ],
    npcs: [
      { id: 'client_car', name: 'Marek', role: 'Właściciel auta', x: 170, y: 365, shirtColor: '#334155', hairColor: '#451a03', line: 'Felgi są mocno zakurzone po trasie — liczę na efekt lustra!' },
    ],
    stations: [
      {
        id: 'cw_foam',
        label: 'Nałóż aktywną pianę na sedana',
        shortLabel: 'Piana aktywna',
        emoji: '🫧',
        x: 345,
        y: 245,
        radius: 46,
        task: {
          kind: 'clean_spots',
          prompt: 'Zmyj wszystkie błotne plamy z lakieru sedana',
          surfaceLabel: 'Karoseria · Czerwony Sedan',
          surfaceColor: '#991b1b',
          spotColor: '#78350f',
          actionVerb: 'Zmyj zabrudzenie',
          spotCount: 6,
        },
      },
      {
        id: 'cw_rinse',
        label: 'Spłucz felgi i karoserię myjką ciśnieniową',
        shortLabel: 'Myjka ciśnieniowa',
        emoji: '💦',
        x: 350,
        y: 88,
        radius: 42,
        task: {
          kind: 'timing_bar',
          prompt: 'Utrzymaj optymalne ciśnienie lancy bez rysowania lakieru',
          targetLabel: 'Traf optymalne ciśnienie 3 razy',
          hitsRequired: 3,
          speed: 1.15,
          zoneWidthPct: 26,
        },
      },
      {
        id: 'cw_wax',
        label: 'Woskowanie i polerowanie SUV-a',
        shortLabel: 'Wosk & Polerka',
        emoji: '✨',
        x: 635,
        y: 280,
        radius: 46,
        task: {
          kind: 'sequence',
          prompt: 'Wykonaj pełen pakiet zabezpieczenia lakieru',
          hint: 'Zastosuj poprawną kolejność pielęgnacji',
          steps: [
            { id: 'w1', label: 'Osusz lakier ręcznikiem z mikrofibry', emoji: '🧻' },
            { id: 'w2', label: 'Nałóż wosk hydrofobowy', emoji: '🧴' },
            { id: 'w3', label: 'Wypoleruj do połysku', emoji: '✨' },
            { id: 'w4', label: 'Nałóż dressing na opony', emoji: '🛞' },
          ],
        },
      },
      {
        id: 'cw_vacuum',
        label: 'Odkurz wnętrze i dywaniki',
        shortLabel: 'Odkurzanie',
        emoji: '🧹',
        x: 710,
        y: 162,
        radius: 44,
        task: {
          kind: 'hold_action',
          prompt: 'Dokładnie odkurz dywaniki welurowe i bagażnik',
          actionLabel: 'Przytrzymaj, aby odkurzać wnętrze',
          durationMs: 2200,
        },
      },
    ],
  },

  // =========================================================================
  // 3. POMOC W KAWIARNI (cafe_helper)
  // =========================================================================
  cafe_helper: {
    id: 'cafe_helper',
    title: 'Pomoc w kawiarni',
    employer: 'Kawiarnia Poranna',
    subtitle: 'Bar kawowy, witryna cukiernicza i sala ze stolikami',
    floorPattern: 'warm_wood',
    floorBase: '#d9b99b',
    floorSecondary: '#c9a37e',
    wallColor: '#4a3222',
    accentColor: '#d97706',
    playerVestColor: '#78350f',
    footstepSurface: 'wood',
    ambientLabel: 'Kawiarnia Poranna · Sala & Bar',
    spawn: { x: 160, y: 260 },
    shiftDurationSec: 120,
    props: [
      { id: 'bar', kind: 'coffee_bar', x: 74, y: 74, w: 320, h: 66, color: '#5c3a21', accent: '#f59e0b', label: 'BAR & EKSPRES', solid: true },
      { id: 'pastry', kind: 'counter', x: 430, y: 74, w: 170, h: 62, color: '#78350f', accent: '#fde68a', label: 'WITRYNA CIAST', solid: true },
      { id: 't1', kind: 'table_round', x: 250, y: 310, w: 86, h: 86, color: '#854d0e', accent: '#fef3c7', label: 'STOLIK 1', solid: true },
      { id: 't2', kind: 'table_round', x: 470, y: 320, w: 86, h: 86, color: '#854d0e', accent: '#fef3c7', label: 'STOLIK 2', solid: true },
      { id: 't3', kind: 'table_round', x: 680, y: 270, w: 86, h: 86, color: '#854d0e', accent: '#fef3c7', label: 'STOLIK 3', solid: true },
      { id: 'plant1', kind: 'plant', x: 770, y: 86, w: 48, h: 48, color: '#15803d', accent: '#4ade80', solid: true },
      { id: 'plant2', kind: 'plant', x: 74, y: 420, w: 48, h: 48, color: '#15803d', accent: '#4ade80', solid: true },
    ],
    npcs: [
      { id: 'barista', name: 'Ola', role: 'Baristka', x: 140, y: 164, shirtColor: '#78350f', hairColor: '#292524', line: 'Mamy poranny szczyt — podwójne latte i sernik do stolika 2!' },
      { id: 'guest1', name: 'Krzysztof', role: 'Gość', x: 470, y: 425, shirtColor: '#475569', hairColor: '#1e293b', line: 'Poproszę świeżego croissanta i ciepłe cappuccino.' },
    ],
    stations: [
      {
        id: 'cafe_espresso',
        label: 'Przygotuj Cappuccino przy ekspresie',
        shortLabel: 'Ekspres kawy',
        emoji: '☕',
        x: 230,
        y: 170,
        radius: 44,
        task: {
          kind: 'sequence',
          prompt: 'Zaparz idealne Cappuccino dla gościa',
          hint: 'Wykonaj kroki baristy po kolei',
          steps: [
            { id: 'c1', label: 'Zmiel świeże ziarna arabiki', emoji: '🫘' },
            { id: 'c2', label: 'Zaparz pojedyncze espresso', emoji: '☕' },
            { id: 'c3', label: 'Spień mleko parą na mikropiankę', emoji: '🥛' },
            { id: 'c4', label: 'Wlej mleko z rozetką na pianie', emoji: '🎨' },
          ],
        },
      },
      {
        id: 'cafe_pastry',
        label: 'Wydaj wypieki z witryny cukierniczej',
        shortLabel: 'Witryna ciast',
        emoji: '🥐',
        x: 515,
        y: 168,
        radius: 44,
        task: {
          kind: 'sort_items',
          prompt: 'Rozdziel zamówienia na „Na miejscu” i „Na wynos”',
          bins: [
            { id: 'talerz', label: 'Talerzyk (Na miejscu)', color: '#d97706' },
            { id: 'torba', label: 'Torba papierowa (Wynos)', color: '#059669' },
          ],
          items: [
            { id: 'p1', label: 'Sernik do stolika nr 2', emoji: '🍰', targetBinId: 'talerz' },
            { id: 'p2', label: 'Croissant do biura', emoji: '🥐', targetBinId: 'torba' },
            { id: 'p3', label: 'Szarlotka na ciepło z lodami', emoji: '🥧', targetBinId: 'talerz' },
            { id: 'p4', label: 'Bajgiel na drogę', emoji: '🥯', targetBinId: 'torba' },
          ],
        },
      },
      {
        id: 'cafe_tables',
        label: 'Posprzątaj i przetrzyj stoliki po gościach',
        shortLabel: 'Stoliki sala',
        emoji: '🧽',
        x: 360,
        y: 355,
        radius: 46,
        task: {
          kind: 'clean_spots',
          prompt: 'Zetrzyj okruszki i ślady po filiżankach ze stołów',
          surfaceLabel: 'Blat dębowy · Strefa gości',
          surfaceColor: '#78350f',
          spotColor: '#fef3c7',
          actionVerb: 'Przetrzyj ślad',
          spotCount: 6,
        },
      },
    ],
  },

  // =========================================================================
  // 4. KOREPETYTOR SZKOLNY (tutor)
  // =========================================================================
  tutor: {
    id: 'tutor',
    title: 'Korepetytor szkolny',
    employer: 'Zlecenia indywidualne',
    subtitle: 'Pracownia edukacyjna · Tablica, biurka uczniów i biblioteczka',
    floorPattern: 'classroom_parquet',
    floorBase: '#e5d5b7',
    floorSecondary: '#d8c39e',
    wallColor: '#334155',
    accentColor: '#6366f1',
    playerVestColor: '#4f46e5',
    footstepSurface: 'wood',
    ambientLabel: 'Pracownia Korepetycji · Sala 2B',
    spawn: { x: 140, y: 270 },
    shiftDurationSec: 120,
    props: [
      { id: 'board', kind: 'chalkboard', x: 250, y: 50, w: 380, h: 38, color: '#14532d', accent: '#f8fafc', label: 'TABLICA: a² + b² = c²', solid: true },
      { id: 'd1', kind: 'desk', x: 220, y: 220, w: 130, h: 64, color: '#92400e', accent: '#e0e7ff', label: 'UCZEŃ: KACPER', solid: true },
      { id: 'd2', kind: 'desk', x: 520, y: 220, w: 130, h: 64, color: '#92400e', accent: '#e0e7ff', label: 'UCZENNICA: MAJA', solid: true },
      { id: 'books', kind: 'shelf', x: 64, y: 390, w: 170, h: 52, color: '#475569', accent: '#818cf8', label: 'ARKUSZE MATURALNE', solid: true },
      { id: 'teacher_desk', kind: 'desk', x: 630, y: 390, w: 150, h: 62, color: '#334155', accent: '#c7d2fe', label: 'BIURKO NAUCZYCIELA', solid: true },
    ],
    npcs: [
      { id: 'student1', name: 'Kacper', role: 'Uczeń 8 klasy', x: 285, y: 310, shirtColor: '#2563eb', hairColor: '#713f12', line: 'Nie rozumiem, jak szybko obliczyć 15% z 240 zł...' },
      { id: 'student2', name: 'Maja', role: 'Licealistka', x: 585, y: 310, shirtColor: '#db2777', hairColor: '#1e293b', line: 'Czy w czasie Present Perfect używamy „have” czy „did”?' },
    ],
    stations: [
      {
        id: 'tutor_board',
        label: 'Wytłumacz zadanie z procentów na tablicy',
        shortLabel: 'Tablica',
        emoji: '📐',
        x: 440,
        y: 122,
        radius: 46,
        task: {
          kind: 'choice',
          prompt: 'Zadanie na tablicy dla Kacpra',
          scenario: 'Rower kosztował 1200 zł, a w promocji obniżono jego cenę o 15%. Ile kosztuje po obniżce?',
          options: [
            { id: 'a', label: '1020 zł (15% z 1200 to 180 zł)', correct: true, feedback: 'Świetnie wyjaśnione! Kacper od razu załapał metodę.' },
            { id: 'b', label: '1050 zł', correct: false, feedback: 'Drobny błąd rachunkowy: 10% to 120 zł, a 5% to 60 zł.' },
            { id: 'c', label: '980 zł', correct: false, feedback: 'Za duża obniżka — sprawdź ponownie 15% × 1200.' },
          ],
        },
      },
      {
        id: 'tutor_english',
        label: 'Sprawdź ćwiczenia z angielskiego Mai',
        shortLabel: 'Język angielski',
        emoji: '📘',
        x: 585,
        y: 185,
        radius: 44,
        task: {
          kind: 'sort_items',
          prompt: 'Przyporządkuj zdania do poprawnego czasu gramatycznego',
          bins: [
            { id: 'past', label: 'Past Simple (przeszły zakończony)', color: '#6366f1' },
            { id: 'perfect', label: 'Present Perfect (skutek teraz)', color: '#10b981' },
          ],
          items: [
            { id: 'e1', label: 'I visited Gdańsk in 2022.', emoji: '📅', targetBinId: 'past' },
            { id: 'e2', label: 'She has already finished the test.', emoji: '✅', targetBinId: 'perfect' },
            { id: 'e3', label: 'We bought a new laptop yesterday.', emoji: '💻', targetBinId: 'past' },
            { id: 'e4', label: 'I have lived here for 5 years.', emoji: '🏠', targetBinId: 'perfect' },
          ],
        },
      },
      {
        id: 'tutor_tests',
        label: 'Sprawdź kartkówki na biurku nauczyciela',
        shortLabel: 'Kartkówki',
        emoji: '📝',
        x: 700,
        y: 348,
        radius: 44,
        task: {
          kind: 'hold_action',
          prompt: 'Oceń prace domowe i dopisz wskazówki do powtórki',
          actionLabel: 'Przytrzymaj, aby sprawdzić kartkówki',
          durationMs: 2100,
        },
      },
    ],
  },

  // =========================================================================
  // 5. MAGAZYN I ROZŁADUNEK (warehouse_casual)
  // =========================================================================
  warehouse_casual: {
    id: 'warehouse_casual',
    title: 'Magazyn i rozładunek',
    employer: 'Hala Logistyczna',
    subtitle: 'Rampa rozładunkowa, alejki regałowe A/B/C i strefa foliowania',
    floorPattern: 'warehouse_concrete',
    floorBase: '#9ca3af',
    floorSecondary: '#868e96',
    wallColor: '#374151',
    accentColor: '#f97316',
    playerVestColor: '#f97316',
    footstepSurface: 'concrete',
    ambientLabel: 'Hala Magazynowa · Rampa 4',
    spawn: { x: 110, y: 270 },
    shiftDurationSec: 120,
    props: [
      { id: 'ramp', kind: 'ramp_gate', x: 50, y: 170, w: 40, h: 190, color: '#f97316', accent: '#1f2937', label: 'RAMPA 4', solid: true },
      { id: 'rack1', kind: 'shelf', x: 260, y: 74, w: 220, h: 54, color: '#4b5563', accent: '#f97316', label: 'REGAŁ SEKTOR A', solid: true },
      { id: 'rack2', kind: 'shelf', x: 540, y: 74, w: 230, h: 54, color: '#4b5563', accent: '#38bdf8', label: 'REGAŁ SEKTOR B', solid: true },
      { id: 'rack3', kind: 'shelf', x: 260, y: 416, w: 240, h: 54, color: '#4b5563', accent: '#22c55e', label: 'REGAŁ SEKTOR C', solid: true },
      { id: 'pal1', kind: 'pallet', x: 185, y: 240, w: 74, h: 74, color: '#b45309', accent: '#fcd34d', label: 'PALETA', solid: true },
      { id: 'wrap', kind: 'counter', x: 650, y: 375, w: 140, h: 74, color: '#1f2937', accent: '#f59e0b', label: 'OWIJARKA', solid: true },
    ],
    npcs: [
      { id: 'brygadzista', name: 'Tomek', role: 'Brygadzista', x: 145, y: 140, shirtColor: '#f97316', hairColor: '#1e293b', line: 'TIR właśnie podjechał pod rampę 4 — najpierw skanuj, potem na regał!' },
    ],
    stations: [
      {
        id: 'wh_unload',
        label: 'Zdejmij towar z palety przy rampie',
        shortLabel: 'Rozładunek rampy',
        emoji: '📦',
        x: 222,
        y: 345,
        radius: 44,
        task: {
          kind: 'hold_action',
          prompt: 'Zwieź paletę paleciakiem ze strefy rozładunku',
          actionLabel: 'Przytrzymaj, aby przewieźć paletę',
          durationMs: 2200,
        },
      },
      {
        id: 'wh_sort',
        label: 'Rozmieść kartony w sektorach A / B / C',
        shortLabel: 'Sektory A/B/C',
        emoji: '🏷️',
        x: 470,
        y: 162,
        radius: 46,
        task: {
          kind: 'sort_items',
          prompt: 'Przypisz kartony do właściwego sektora magazynowego',
          bins: [
            { id: 'A', label: 'Sektor A (Elektronika)', color: '#f97316' },
            { id: 'B', label: 'Sektor B (Chemia/Dom)', color: '#0ea5e9' },
            { id: 'C', label: 'Sektor C (Spożywcze)', color: '#10b981' },
          ],
          items: [
            { id: 'w1', label: 'Monitory LED 27"', emoji: '🖥️', targetBinId: 'A' },
            { id: 'w2', label: 'Proszek do prania 10 kg', emoji: '🧴', targetBinId: 'B' },
            { id: 'w3', label: 'Zgrzewki wody mineralnej', emoji: '💧', targetBinId: 'C' },
            { id: 'w4', label: 'Klawiatury bezprzewodowe', emoji: '⌨️', targetBinId: 'A' },
          ],
        },
      },
      {
        id: 'wh_wrap',
        label: 'Zabezpiecz paletę folią stretch na owijarce',
        shortLabel: 'Owijarka stretch',
        emoji: '🌀',
        x: 715,
        y: 335,
        radius: 46,
        task: {
          kind: 'timing_bar',
          prompt: 'Zatrzymaj naciąg folii w zielonej strefie, by nie zerwać taśmy',
          targetLabel: 'Zatrzymaj naciąg 3 razy',
          hitsRequired: 3,
          speed: 1.2,
          zoneWidthPct: 25,
        },
      },
    ],
  },

  // =========================================================================
  // 6. PRACA POMOCNICZA NA BUDOWIE (construction_helper)
  // =========================================================================
  construction_helper: {
    id: 'construction_helper',
    title: 'Praca pomocnicza na budowie',
    employer: 'Brygada Remont-Bud',
    subtitle: 'Plac budowy · Betoniarka, rusztowanie, cegły i strefa BHP',
    floorPattern: 'construction_site',
    floorBase: '#bfa98e',
    floorSecondary: '#ad9476',
    wallColor: '#57534e',
    accentColor: '#eab308',
    playerVestColor: '#eab308',
    footstepSurface: 'concrete',
    ambientLabel: 'Plac Budowy · Stan Surowy',
    spawn: { x: 110, y: 270 },
    shiftDurationSec: 120,
    props: [
      { id: 'scaf', kind: 'scaffold', x: 250, y: 66, w: 320, h: 52, color: '#78716c', accent: '#eab308', label: 'RUSZTOWANIE ELEWACJI', solid: true },
      { id: 'mixer', kind: 'mixer', x: 660, y: 120, w: 96, h: 96, color: '#ea580c', accent: '#facc15', label: 'BETONIARKA', solid: true },
      { id: 'bricks', kind: 'pallet', x: 210, y: 375, w: 120, h: 74, color: '#b91c1c', accent: '#fca5a5', label: 'PALETA CEGIEŁ', solid: true },
      { id: 'tools', kind: 'counter', x: 560, y: 400, w: 170, h: 56, color: '#44403c', accent: '#f59e0b', label: 'STÓŁ CIĘCIA & BHP', solid: true },
    ],
    npcs: [
      { id: 'majster', name: 'Pan Wiesław', role: 'Kierownik brygady', x: 150, y: 150, shirtColor: '#eab308', hairColor: '#cbd5e1', line: 'Kask na głowie? Dobrze! Rozrób zaprawę 1:3 i donieś cegły pod ścianę.' },
    ],
    stations: [
      {
        id: 'con_mix',
        label: 'Przygotuj zaprawę murarską w betoniarce',
        shortLabel: 'Betoniarka',
        emoji: '🏗️',
        x: 695,
        y: 252,
        radius: 46,
        task: {
          kind: 'sequence',
          prompt: 'Załaduj składniki do betoniarki w poprawnej kolejności',
          hint: 'Zacznij od wody, aby cement nie przywarł do bębna',
          steps: [
            { id: 'm1', label: 'Wlej część wody do bębna', emoji: '💧' },
            { id: 'm2', label: 'Wsyp worek cementu', emoji: '🪨' },
            { id: 'm3', label: 'Dodaj 3 miarki piasku budowlanego', emoji: '⏳' },
            { id: 'm4', label: 'Wymieszaj na gładką konsystencję', emoji: '🔄' },
          ],
        },
      },
      {
        id: 'con_bricks',
        label: 'Przenieś cegły na rusztowanie',
        shortLabel: 'Paleta cegieł',
        emoji: '🧱',
        x: 270,
        y: 335,
        radius: 44,
        task: {
          kind: 'hold_action',
          prompt: 'Załaduj taczkę pustakami i dowieź pod ścianę',
          actionLabel: 'Przytrzymaj, aby przetransportować cegły',
          durationMs: 2300,
        },
      },
      {
        id: 'con_scaffold',
        label: 'Oczyść strefę robót pod rusztowaniem (BHP)',
        shortLabel: 'Strefa BHP',
        emoji: '⛑️',
        x: 410,
        y: 155,
        radius: 46,
        task: {
          kind: 'clean_spots',
          prompt: 'Usuń gruz i resztki zaprawy z przejścia ewakuacyjnego',
          surfaceLabel: 'Przejście robocze przy rusztowaniu',
          surfaceColor: '#78716c',
          spotColor: '#d6d3d1',
          actionVerb: 'Sprzątnij gruz',
          spotCount: 6,
        },
      },
      {
        id: 'con_cut',
        label: 'Przytnij listwy wykończeniowe na wymiar',
        shortLabel: 'Stół cięcia',
        emoji: '🪚',
        x: 645,
        y: 360,
        radius: 44,
        task: {
          kind: 'timing_bar',
          prompt: 'Wykonaj precyzyjne cięcie w linii zaznaczonej ołówkiem',
          targetLabel: 'Zrób 3 dokładne cięcia',
          hitsRequired: 3,
          speed: 1.15,
          zoneWidthPct: 24,
        },
      },
    ],
  },

  // =========================================================================
  // 7. FREELANCER — MONTAŻ I GRAFIKA (freelance_media)
  // =========================================================================
  freelance_media: {
    id: 'freelance_media',
    title: 'Freelancer — montaż i grafika',
    employer: 'Zlecenia zdalne',
    subtitle: 'Domowe studio kreatywne · Stacja montażowa, tablet graficzny i render',
    floorPattern: 'studio_wood',
    floorBase: '#2d2a3e',
    floorSecondary: '#262335',
    wallColor: '#1a1826',
    accentColor: '#a855f7',
    playerVestColor: '#9333ea',
    footstepSurface: 'wood',
    ambientLabel: 'Studio Kreatywne · Home Office',
    spawn: { x: 140, y: 270 },
    shiftDurationSec: 120,
    props: [
      { id: 'rug', kind: 'carpet_rug', x: 250, y: 170, w: 360, h: 210, color: '#3b3454', accent: '#a855f7', solid: false },
      { id: 'edit_desk', kind: 'desk', x: 220, y: 74, w: 220, h: 68, color: '#1e1b2e', accent: '#a855f7', label: 'STACJA MONTAŻU 4K', solid: true },
      { id: 'color_desk', kind: 'desk', x: 540, y: 74, w: 200, h: 68, color: '#1e1b2e', accent: '#38bdf8', label: 'TABLET & GRAFIKA', solid: true },
      { id: 'render_srv', kind: 'server_rack', x: 670, y: 345, w: 120, h: 96, color: '#1f2937', accent: '#c084fc', label: 'RENDER NODE', solid: true },
      { id: 'coffee_corner', kind: 'coffee_bar', x: 84, y: 390, w: 150, h: 62, color: '#312e81', accent: '#f59e0b', label: 'KAWA & BRIEF', solid: true },
      { id: 'plant', kind: 'plant', x: 775, y: 170, w: 48, h: 48, color: '#166534', accent: '#4ade80', solid: true },
    ],
    npcs: [
      { id: 'client_call', name: 'Klient (Online)', role: 'Agencja Video', x: 155, y: 360, shirtColor: '#a855f7', hairColor: '#e2e8f0', line: 'Potrzebujemy dynamicznej rolki 9:16 i czystej miniaturki jeszcze dziś!' },
    ],
    stations: [
      {
        id: 'fm_edit',
        label: 'Zmontuj sekwencję wideo na osi czasu',
        shortLabel: 'Montaż 4K',
        emoji: '🎬',
        x: 330,
        y: 174,
        radius: 44,
        task: {
          kind: 'sequence',
          prompt: 'Złóż materiał klienta w gotową rolkę promocyjną',
          hint: 'Ułóż etapy postprodukcji od importu po eksport',
          steps: [
            { id: 'v1', label: 'Import klipów RAW i synchronizacja audio', emoji: '🎞️' },
            { id: 'v2', label: 'Dynamiczne cięcie pod rytm muzyki', emoji: '✂️' },
            { id: 'v3', label: 'Korekta kolorów (LUT) i napisy', emoji: '🎨' },
            { id: 'v4', label: 'Eksport H.264 60 FPS dla klienta', emoji: '📤' },
          ],
        },
      },
      {
        id: 'fm_graphic',
        label: 'Zaprojektuj miniaturkę i paczkę banerów',
        shortLabel: 'Tablet graficzny',
        emoji: '🖌️',
        x: 640,
        y: 174,
        radius: 44,
        task: {
          kind: 'sort_items',
          prompt: 'Dopasuj formaty plików do kanałów publikacji klienta',
          bins: [
            { id: 'print', label: 'Druk (CMYK / PDF)', color: '#ec4899' },
            { id: 'web', label: 'Social Media (RGB / PNG)', color: '#38bdf8' },
          ],
          items: [
            { id: 'g1', label: 'Plakat A2 do druku offsetowego', emoji: '🗞️', targetBinId: 'print' },
            { id: 'g2', label: 'Miniaturka YouTube 1280×720', emoji: '▶️', targetBinId: 'web' },
            { id: 'g3', label: 'Wizytówka ze spadami 3mm', emoji: '🪪', targetBinId: 'print' },
            { id: 'g4', label: 'Logo z przezroczystym tłem', emoji: '✨', targetBinId: 'web' },
          ],
        },
      },
      {
        id: 'fm_render',
        label: 'Zsynchronizuj klatki i wyrenderuj projekt',
        shortLabel: 'Render Node',
        emoji: '⚡',
        x: 635,
        y: 390,
        radius: 46,
        task: {
          kind: 'timing_bar',
          prompt: 'Traf kluczowe znaczniki rytmu (keyframe sync)',
          targetLabel: 'Zsynchronizuj 3 klatki kluczowe',
          hitsRequired: 3,
          speed: 1.25,
          zoneWidthPct: 24,
        },
      },
    ],
  },

  // =========================================================================
  // 8. SPRZEDAWCA (shop_clerk)
  // =========================================================================
  shop_clerk: {
    id: 'shop_clerk',
    title: 'Sprzedawca',
    employer: 'Market Centrum S.A.',
    subtitle: 'Sala sprzedaży supermarketu · Kasy, regały, dział pieczywa i punkt obsługi',
    floorPattern: 'supermarket_tile',
    floorBase: '#e2e8f0',
    floorSecondary: '#cbd5e1',
    wallColor: '#1e293b',
    accentColor: '#0284c7',
    playerVestColor: '#0369a1',
    footstepSurface: 'tile',
    ambientLabel: 'Market Centrum · Sala Sprzedaży',
    spawn: { x: 115, y: 270 },
    shiftDurationSec: 120,
    props: [
      { id: 'reg1', kind: 'counter', x: 78, y: 82, w: 170, h: 58, color: '#0f172a', accent: '#38bdf8', label: 'KASA NR 1', solid: true },
      { id: 'reg2', kind: 'counter', x: 78, y: 396, w: 170, h: 58, color: '#0f172a', accent: '#38bdf8', label: 'PUNKT OBSŁUGI', solid: true },
      { id: 'aisle1', kind: 'shelf', x: 340, y: 110, w: 190, h: 52, color: '#475569', accent: '#f59e0b', label: 'ALEJKA SPOŻYWCZA', solid: true },
      { id: 'aisle2', kind: 'shelf', x: 340, y: 265, w: 190, h: 52, color: '#475569', accent: '#22c55e', label: 'ALEJKA NAPOJE', solid: true },
      { id: 'fridge_wall', kind: 'fridge', x: 640, y: 84, w: 165, h: 64, color: '#0284c7', accent: '#bae6fd', label: 'CHŁODNIE NABIAŁ', solid: true },
      { id: 'bakery', kind: 'counter', x: 625, y: 388, w: 180, h: 62, color: '#92400e', accent: '#fde68a', label: 'STREF. PIECZYWA', solid: true },
    ],
    npcs: [
      { id: 'cust_market', name: 'Pani Anna', role: 'Klientka', x: 165, y: 175, shirtColor: '#e11d48', hairColor: '#451a03', line: 'Dzień dobry! Mam kartę stałego klienta i płatność zbliżeniową.' },
      { id: 'mgr_market', name: 'Piotr', role: 'Kierownik zmiany', x: 435, y: 385, shirtColor: '#0369a1', hairColor: '#1e293b', line: 'Sprawdź ceny promocyjne na nabiale i uzupełnij alejkę!' },
    ],
    stations: [
      {
        id: 'sc_cashier',
        label: 'Obsłuż kolejkę przy Kasie nr 1',
        shortLabel: 'Kasa nr 1',
        emoji: '🧾',
        x: 165,
        y: 178,
        radius: 44,
        task: {
          kind: 'timing_bar',
          prompt: 'Skanuj kody kreskowe w optymalnym tempie bez dublowania',
          targetLabel: 'Zeskanuj poprawnie 3 koszyki',
          hitsRequired: 3,
          speed: 1.15,
          zoneWidthPct: 26,
        },
      },
      {
        id: 'sc_restock',
        label: 'Ułóż dostawę na właściwych działach',
        shortLabel: 'Alejki & Chłodnie',
        emoji: '🥛',
        x: 690,
        y: 185,
        radius: 46,
        task: {
          kind: 'sort_items',
          prompt: 'Rozłóż produkty z palety na właściwe działy',
          bins: [
            { id: 'chlodnia', label: 'Chłodnia (2–6°C)', color: '#0284c7' },
            { id: 'polka', label: 'Półka sucha', color: '#f59e0b' },
          ],
          items: [
            { id: 's1', label: 'Jogurt naturalny BIO', emoji: '🥛', targetBinId: 'chlodnia' },
            { id: 's2', label: 'Makaron pełnoziarnisty', emoji: '🍝', targetBinId: 'polka' },
            { id: 's3', label: 'Masło ekstra 82%', emoji: '🧈', targetBinId: 'chlodnia' },
            { id: 's4', label: 'Kawa ziarnista 1 kg', emoji: '☕', targetBinId: 'polka' },
          ],
        },
      },
      {
        id: 'sc_bakery',
        label: 'Uporządkuj strefę świeżego pieczywa',
        shortLabel: 'Pieczywo',
        emoji: '🥖',
        x: 705,
        y: 350,
        radius: 44,
        task: {
          kind: 'clean_spots',
          prompt: 'Zamiataj okruszki i odśwież kosze piekarnicze',
          surfaceLabel: 'Regał piekarniczy',
          surfaceColor: '#78350f',
          spotColor: '#fde68a',
          actionVerb: 'Wyczyść kosz',
          spotCount: 5,
        },
      },
      {
        id: 'sc_service',
        label: 'Rozwiąż reklamację w Punkcie Obsługi',
        shortLabel: 'Punkt Obsługi',
        emoji: '💬',
        x: 165,
        y: 358,
        radius: 44,
        task: {
          kind: 'choice',
          prompt: 'Klient zgłasza rozbieżność ceny na paragonie',
          scenario: 'Na półce widniała cena 8,99 zł, a na kasie nabiło 11,49 zł. Jak postępujesz zgodnie z prawem?',
          options: [
            { id: 'a', label: 'Zwracam różnicę 2,50 zł i natychmiast poprawiam cenówkę', correct: true, feedback: 'Wzorowo! Klient ma prawo kupić towar w cenie uwidocznionej na półce.' },
            { id: 'b', label: 'Odmawiam zwrotu, bo cena w systemie jest ważniejsza', correct: false, feedback: 'Niezgodne z prawem konsumenta — klient zgłosił skargę.' },
            { id: 'c', label: 'Ignoruję sprawę i odsyłam na infolinię', correct: false, feedback: 'Kierownik musiał interweniować za Ciebie.' },
          ],
        },
      },
    ],
  },

  // =========================================================================
  // 9. KIEROWCA FIRMOWY (company_driver)
  // =========================================================================
  company_driver: {
    id: 'company_driver',
    title: 'Kierowca firmowy',
    employer: 'ExpressKurier Flota',
    subtitle: 'Garaż flotowy i rampa · Przegląd busa, dyspozytor i załadunek',
    floorPattern: 'garage_epoxy',
    floorBase: '#64748b',
    floorSecondary: '#526075',
    wallColor: '#1e293b',
    accentColor: '#38bdf8',
    playerVestColor: '#0284c7',
    footstepSurface: 'concrete',
    ambientLabel: 'Baza Floty · ExpressKurier',
    spawn: { x: 110, y: 270 },
    shiftDurationSec: 120,
    props: [
      { id: 'van1', kind: 'van', x: 340, y: 170, w: 240, h: 112, color: '#f8fafc', accent: '#0284c7', label: 'BUS FLOTOWY #14', solid: true },
      { id: 'disp', kind: 'desk', x: 76, y: 76, w: 170, h: 64, color: '#1e293b', accent: '#38bdf8', label: 'DYSPOZYTORNIA', solid: true },
      { id: 'cargo', kind: 'pallet', x: 675, y: 125, w: 120, h: 80, color: '#b45309', accent: '#fde68a', label: 'PACZKI TRASA', solid: true },
      { id: 'fuel_bay', kind: 'counter', x: 640, y: 390, w: 165, h: 60, color: '#0f172a', accent: '#22c55e', label: 'SERWIS & CIŚNIENIE', solid: true },
      { id: 'gate', kind: 'ramp_gate', x: 76, y: 400, w: 170, h: 48, color: '#eab308', accent: '#1e293b', label: 'BRAMA WYJAZDOWA', solid: true },
    ],
    npcs: [
      { id: 'dispatcher', name: 'Grzegorz', role: 'Dyspozytor', x: 160, y: 172, shirtColor: '#0284c7', hairColor: '#334155', line: 'Masz dziś 18 punktów w centrum. Sprawdź najpierw opony i załaduj ciężkie na dół!' },
    ],
    stations: [
      {
        id: 'cd_dispatch',
        label: 'Odbierz list przewozowy i kluczyki od dyspozytora',
        shortLabel: 'Dyspozytornia',
        emoji: '📋',
        x: 160,
        y: 178,
        radius: 44,
        task: {
          kind: 'choice',
          prompt: 'Planowanie kolejności dostaw na trasie',
          scenario: 'Masz 3 pilne paczki: Szpital (okno do 9:00), Biuro (do 14:00) oraz paczkę chłodniczą (wrażliwa na temperaturę). Od czego zaczynasz?',
          options: [
            { id: 'a', label: 'Szpital + paczka chłodnicza jako priorytet, potem biuro', correct: true, feedback: 'Idealna optymalizacja trasy — zero opóźnień!' },
            { id: 'b', label: 'Najpierw biuro, reszta później', correct: false, feedback: 'Przekroczono okno czasowe szpitala!' },
            { id: 'c', label: 'Losowa kolejność bez sprawdzania godzin', correct: false, feedback: 'Dyspozytor musiał poprawiać Twój harmonogram.' },
          ],
        },
      },
      {
        id: 'cd_check',
        label: 'Przeprowadź przegląd przedwyjazdowy busa',
        shortLabel: 'Przegląd busa',
        emoji: '🚐',
        x: 460,
        y: 315,
        radius: 48,
        task: {
          kind: 'sequence',
          prompt: 'Lista kontrolna kierowcy przed wyjazdem z bazy',
          hint: 'Sprawdź kluczowe elementy bezpieczeństwa po kolei',
          steps: [
            { id: 'd1', label: 'Sprawdź stan opon i ciśnienie', emoji: '🛞' },
            { id: 'd2', label: 'Zweryfikuj światła mijania i stopu', emoji: '💡' },
            { id: 'd3', label: 'Skontroluj poziom paliwa i płynu', emoji: '⛽' },
            { id: 'd4', label: 'Zabezpiecz ładunek pasami w pace', emoji: '🔒' },
          ],
        },
      },
      {
        id: 'cd_load',
        label: 'Załaduj i rozmieść przesyłki w ładowni',
        shortLabel: 'Załadunek paki',
        emoji: '📦',
        x: 720,
        y: 242,
        radius: 46,
        task: {
          kind: 'sort_items',
          prompt: 'Rozłóż ciężar prawidłowo w przestrzeni ładunkowej',
          bins: [
            { id: 'bottom', label: 'Podłoga (ciężkie, środek osi)', color: '#334155' },
            { id: 'top', label: 'Półka górna (lekkie, kruche)', color: '#38bdf8' },
          ],
          items: [
            { id: 'l1', label: 'Skrzynka narzędziowa 28 kg', emoji: '🧰', targetBinId: 'bottom' },
            { id: 'l2', label: 'Karton „SZKŁO — OSTROŻNIE”', emoji: '🍷', targetBinId: 'top' },
            { id: 'l3', label: 'Części hamulcowe 22 kg', emoji: '⚙️', targetBinId: 'bottom' },
            { id: 'l4', label: 'Koperty z dokumentami', emoji: '✉️', targetBinId: 'top' },
          ],
        },
      },
    ],
  },

  // =========================================================================
  // 10. SPECJALISTA DS. LOGISTYKI (logistics)
  // =========================================================================
  logistics: {
    id: 'logistics',
    title: 'Specjalista ds. Logistyki',
    employer: 'PolTrans Sp. z o.o.',
    subtitle: 'Centrum spedycyjne · Tablica tras, dokumenty CMR i kontakt z flotą',
    floorPattern: 'office_carpet',
    floorBase: '#334155',
    floorSecondary: '#2d3a4d',
    wallColor: '#0f172a',
    accentColor: '#06b6d4',
    playerVestColor: '#0891b2',
    footstepSurface: 'carpet',
    ambientLabel: 'Biuro Spedycji · PolTrans',
    spawn: { x: 115, y: 270 },
    shiftDurationSec: 120,
    props: [
      { id: 'map_wall', kind: 'monitor_wall', x: 240, y: 50, w: 390, h: 44, color: '#0f172a', accent: '#06b6d4', label: 'MAPA FLOTY GPS · A1 / A2 / S8', solid: true },
      { id: 'desk_l1', kind: 'desk', x: 180, y: 215, w: 165, h: 68, color: '#475569', accent: '#22d3ee', label: 'TERMINAL SPEDYCJI', solid: true },
      { id: 'desk_l2', kind: 'desk', x: 525, y: 215, w: 165, h: 68, color: '#475569', accent: '#f59e0b', label: 'ODPRAWA CMR', solid: true },
      { id: 'printer_l', kind: 'printer', x: 645, y: 395, w: 135, h: 58, color: '#1e293b', accent: '#94a3b8', label: 'ARCHIWUM LISTÓW', solid: true },
      { id: 'plant_l', kind: 'plant', x: 86, y: 405, w: 50, h: 50, color: '#15803d', accent: '#4ade80', solid: true },
    ],
    npcs: [
      { id: 'spedytor', name: 'Karolina', role: 'Starsza spedytorka', x: 435, y: 360, shirtColor: '#0891b2', hairColor: '#78350f', line: 'Na A2 jest korek przed bramkami — przekieruj transport priorytetowy na S8!' },
    ],
    stations: [
      {
        id: 'log_gps',
        label: 'Przydziel ciężarówki na tablicy GPS',
        shortLabel: 'Tablica GPS',
        emoji: '🗺️',
        x: 435,
        y: 128,
        radius: 46,
        task: {
          kind: 'sort_items',
          prompt: 'Dopasuj ładunki do odpowiedniego typu naczepy',
          bins: [
            { id: 'chłodnia', label: 'Chłodnia (kontrola temp.)', color: '#06b6d4' },
            { id: 'firanka', label: 'Plandeka / Firanka', color: '#f59e0b' },
          ],
          items: [
            { id: 'lg1', label: 'Nabiał i świeże owoce (4°C)', emoji: '🍓', targetBinId: 'chłodnia' },
            { id: 'lg2', label: 'Palety z meblami IKEA', emoji: '🪑', targetBinId: 'firanka' },
            { id: 'lg3', label: 'Leki apteczne (kontrolowane)', emoji: '💊', targetBinId: 'chłodnia' },
            { id: 'lg4', label: 'Części stalowe w skrzyniach', emoji: '🔩', targetBinId: 'firanka' },
          ],
        },
      },
      {
        id: 'log_cmr',
        label: 'Odpraw dokumenty przewozowe CMR',
        shortLabel: 'Dokumenty CMR',
        emoji: '📑',
        x: 608,
        y: 315,
        radius: 44,
        task: {
          kind: 'sequence',
          prompt: 'Zatwierdź komplet dokumentacji międzynarodowej CMR',
          hint: 'Przejdź pełną procedurę odprawy',
          steps: [
            { id: 'r1', label: 'Sprawdź wagę brutto i liczbę palet', emoji: '⚖️' },
            { id: 'r2', label: 'Zweryfikuj numer rejestracyjny naczepy', emoji: '🚛' },
            { id: 'r3', label: 'Wprowadź plombę celną do systemu', emoji: '🔐' },
            { id: 'r4', label: 'Wyślij zlecenie na terminal kierowcy', emoji: '📲' },
          ],
        },
      },
      {
        id: 'log_crisis',
        label: 'Rozwiąż opóźnienie na trasie przy terminalu',
        shortLabel: 'Terminal Floty',
        emoji: '📞',
        x: 262,
        y: 315,
        radius: 44,
        task: {
          kind: 'choice',
          prompt: 'Alarm na trasie — korek na autostradzie A2',
          scenario: 'Kierowca ma 45 min zapasu do awizacji rozładunku, a korek na A2 wynosi 70 min. Objazd drogą S8 doda 20 min. Co decydujesz?',
          options: [
            { id: 'a', label: 'Kieruję na objazd S8 i informuję magazyn z wyprzedzeniem', correct: true, feedback: 'Transport zdążył w oknie awizacji! Klient zadowolony.' },
            { id: 'b', label: 'Zostawiam auto w korku bez powiadamiania magazynu', correct: false, feedback: 'Kara za nieawizowane spóźnienie na rampie.' },
            { id: 'c', label: 'Anuluję cały kurs i zawracam ciężarówkę', correct: false, feedback: 'Niepotrzebna strata finansowa dla firmy.' },
          ],
        },
      },
    ],
  },

  // =========================================================================
  // 11. PRACOWNIK BIUROWY / SPECJALISTA (customer_ops)
  // =========================================================================
  customer_ops: {
    id: 'customer_ops',
    title: 'Pracownik biurowy / Specjalista',
    employer: 'Nordic FinOps',
    subtitle: 'Nowoczesny open-space · Stanowisko ERP, infolinia, drukarka i sala spotkań',
    floorPattern: 'office_carpet',
    floorBase: '#3b4252',
    floorSecondary: '#343b49',
    wallColor: '#1e2430',
    accentColor: '#3b82f6',
    playerVestColor: '#2563eb',
    footstepSurface: 'carpet',
    ambientLabel: 'Biuro Nordic FinOps · Piętro 6',
    spawn: { x: 115, y: 270 },
    shiftDurationSec: 120,
    props: [
      { id: 'od1', kind: 'desk', x: 210, y: 95, w: 170, h: 68, color: '#e2e8f0', accent: '#3b82f6', label: 'STACJA ERP / FAKTURY', solid: true },
      { id: 'od2', kind: 'desk', x: 500, y: 95, w: 170, h: 68, color: '#e2e8f0', accent: '#10b981', label: 'OBSŁUGA KLIENTA', solid: true },
      { id: 'prn', kind: 'printer', x: 675, y: 365, w: 130, h: 72, color: '#1e293b', accent: '#60a5fa', label: 'DRUK & ARCHIWUM', solid: true },
      { id: 'meet', kind: 'conference_table', x: 230, y: 340, w: 220, h: 96, color: '#475569', accent: '#cbd5e1', label: 'SALA STATUSOWA', solid: true },
      { id: 'pl1', kind: 'plant', x: 760, y: 95, w: 48, h: 48, color: '#15803d', accent: '#4ade80', solid: true },
    ],
    npcs: [
      { id: 'tl', name: 'Agnieszka', role: 'Team Leader', x: 340, y: 295, shirtColor: '#2563eb', hairColor: '#92400e', line: 'Świetne tempo w tym tygodniu! Dokończ rozliczenie faktur przed 15:00.' },
    ],
    stations: [
      {
        id: 'co_erp',
        label: 'Zweryfikuj faktury kosztowe w systemie ERP',
        shortLabel: 'System ERP',
        emoji: '💻',
        x: 295,
        y: 195,
        radius: 44,
        task: {
          kind: 'sort_items',
          prompt: 'Zatwierdź poprawne faktury lub odeślij błędne do korekty',
          bins: [
            { id: 'ok', label: 'Zatwierdź do przelewu', color: '#10b981' },
            { id: 'fix', label: 'Cofnij do korekty', color: '#f43f5e' },
          ],
          items: [
            { id: 'f1', label: 'FV/2026/04 · NIP i kwota zgodne', emoji: '📄', targetBinId: 'ok' },
            { id: 'f2', label: 'FV/2026/05 · Zdublowany numer!', emoji: '⚠️', targetBinId: 'fix' },
            { id: 'f3', label: 'FV/2026/06 · Brak stawki VAT', emoji: '❌', targetBinId: 'fix' },
            { id: 'f4', label: 'FV/2026/07 · Umowa potwierdzona', emoji: '✅', targetBinId: 'ok' },
          ],
        },
      },
      {
        id: 'co_support',
        label: 'Obsłuż pilne zgłoszenie klienta biznesowego',
        shortLabel: 'Obsługa klienta',
        emoji: '🎧',
        x: 585,
        y: 195,
        radius: 44,
        task: {
          kind: 'choice',
          prompt: 'Zgłoszenie priorytetowe od klienta korporacyjnego',
          scenario: 'Klient nie otrzymał potwierdzenia księgowania przelewu sprzed 2 godzin. Jak odpowiadasz?',
          options: [
            { id: 'a', label: 'Sprawdzam status sesji Elixir, wysyłam potwierdzenie PDF i podaję godzinę księgowania', correct: true, feedback: 'Klient wystawił ocenę 5/5 za profesjonalizm!' },
            { id: 'b', label: 'Piszę tylko „proszę czekać” i zamykam ticket', correct: false, feedback: 'Klient ponownie otworzył zgłoszenie z eskalacją.' },
            { id: 'c', label: 'Wysyłam mu dane przelewu innego klienta', correct: false, feedback: 'Naruszenie RODO — konieczna interwencja przełożonego!' },
          ],
        },
      },
      {
        id: 'co_archive',
        label: 'Wydrukuj i zarchiwizuj podpisane umowy',
        shortLabel: 'Archiwum umów',
        emoji: '🖨️',
        x: 635,
        y: 398,
        radius: 46,
        task: {
          kind: 'hold_action',
          prompt: 'Zeskanuj i opisuj teczki klientów w rejestrze dokumentów',
          actionLabel: 'Przytrzymaj, aby zarchiwizować umowy',
          durationMs: 2100,
        },
      },
    ],
  },

  // =========================================================================
  // 12. JUNIOR ANALITYK FINANSOWY (financial_analyst)
  // =========================================================================
  financial_analyst: {
    id: 'financial_analyst',
    title: 'Junior Analityk Finansowy',
    employer: 'Warsaw Capital Partners',
    subtitle: 'Biuro analityczne · Ściana notowań, stacja Excel/BI i prezentacja dla zarządu',
    floorPattern: 'office_carpet',
    floorBase: '#1e293b',
    floorSecondary: '#172033',
    wallColor: '#0b1120',
    accentColor: '#10b981',
    playerVestColor: '#059669',
    footstepSurface: 'carpet',
    ambientLabel: 'Warsaw Capital Partners · Piętro 18',
    spawn: { x: 115, y: 270 },
    shiftDurationSec: 120,
    props: [
      { id: 'ticker', kind: 'monitor_wall', x: 210, y: 48, w: 460, h: 42, color: '#020617', accent: '#10b981', label: 'WIG20 +1.4% · EUR/PLN 4.28 · OBLIGACJE 5.7%', solid: true },
      { id: 'bi_desk', kind: 'desk', x: 170, y: 205, w: 195, h: 72, color: '#334155', accent: '#10b981', label: 'MODEL FINANSOWY', solid: true },
      { id: 'risk_desk', kind: 'desk', x: 520, y: 205, w: 195, h: 72, color: '#334155', accent: '#f59e0b', label: 'OCENA RYZYKA', solid: true },
      { id: 'board_tbl', kind: 'conference_table', x: 310, y: 375, w: 260, h: 82, color: '#0f172a', accent: '#34d399', label: 'STÓŁ PREZENTACYJNY', solid: true },
    ],
    npcs: [
      { id: 'sr_analyst', name: 'Michał', role: 'Senior Analyst', x: 440, y: 150, shirtColor: '#10b981', hairColor: '#0f172a', line: 'Zarząd czeka na raport EBITDA za Q3 — sprawdź szczególnie marżę operacyjną.' },
    ],
    stations: [
      {
        id: 'fa_model',
        label: 'Wykryj anomalię w modelu EBITDA',
        shortLabel: 'Model EBITDA',
        emoji: '📊',
        x: 265,
        y: 308,
        radius: 44,
        task: {
          kind: 'choice',
          prompt: 'Audyt arkusza wynikowego spółki przemysłowej',
          scenario: 'Przychody spółki wyniosły 10 mln zł, koszty operacyjne 7,5 mln zł. Ile wynosi marża operacyjna (EBIT %)?',
          options: [
            { id: 'a', label: '25% (zysk operacyjny 2,5 mln zł / 10 mln zł)', correct: true, feedback: 'Precyzyjnie! Wskaźnik zatwierdzony w modelu.' },
            { id: 'b', label: '75%', correct: false, feedback: '75% to udział kosztów, nie marża zysku.' },
            { id: 'c', label: '15%', correct: false, feedback: 'Zbyt niski wynik — sprawdź (10 - 7,5) / 10.' },
          ],
        },
      },
      {
        id: 'fa_risk',
        label: 'Sklasyfikuj aktywa według profilu ryzyka',
        shortLabel: 'Profil ryzyka',
        emoji: '⚖️',
        x: 615,
        y: 308,
        radius: 44,
        task: {
          kind: 'sort_items',
          prompt: 'Przypisz instrumenty do właściwej klasy ryzyka',
          bins: [
            { id: 'safe', label: 'Niskie ryzyko (Defensywne)', color: '#10b981' },
            { id: 'high', label: 'Wysokie ryzyko (Wzrostowe)', color: '#f59e0b' },
          ],
          items: [
            { id: 'a1', label: 'Obligacje skarbowe 10-letnie', emoji: '🏛️', targetBinId: 'safe' },
            { id: 'a2', label: 'Akcje młodego startupu AI', emoji: '🚀', targetBinId: 'high' },
            { id: 'a3', label: 'Lokata terminowa w banku', emoji: '🏦', targetBinId: 'safe' },
            { id: 'a4', label: 'Kontrakty terminowe z dźwignią', emoji: '📈', targetBinId: 'high' },
          ],
        },
      },
      {
        id: 'fa_deck',
        label: 'Złóż raport kwartalny na stół prezentacyjny',
        shortLabel: 'Raport Zarządu',
        emoji: '💼',
        x: 440,
        y: 345,
        radius: 46,
        task: {
          kind: 'timing_bar',
          prompt: 'Wyrównaj punkty prognozy na wykresie przepływów pieniężnych',
          targetLabel: 'Skalibruj 3 kwartały prognozy',
          hitsRequired: 3,
          speed: 1.2,
          zoneWidthPct: 24,
        },
      },
    ],
  },

  // =========================================================================
  // 13. PROGRAMISTA FULL-STACK (software_dev)
  // =========================================================================
  software_dev: {
    id: 'software_dev',
    title: 'Programista Full-Stack',
    employer: 'Baltic Cloud Systems',
    subtitle: 'Software house · Biurko z 3 monitorami, code review, serwerownia i ekspres',
    floorPattern: 'studio_wood',
    floorBase: '#1f2430',
    floorSecondary: '#191d27',
    wallColor: '#0f131a',
    accentColor: '#38bdf8',
    playerVestColor: '#0284c7',
    footstepSurface: 'wood',
    ambientLabel: 'Baltic Cloud Systems · Dev Floor',
    spawn: { x: 115, y: 270 },
    shiftDurationSec: 120,
    props: [
      { id: 'dev_desk', kind: 'desk', x: 185, y: 92, w: 210, h: 72, color: '#0f172a', accent: '#38bdf8', label: 'WORKSTATION · IDE', solid: true },
      { id: 'pr_desk', kind: 'desk', x: 470, y: 92, w: 185, h: 72, color: '#0f172a', accent: '#a78bfa', label: 'CODE REVIEW', solid: true },
      { id: 'srv1', kind: 'server_rack', x: 695, y: 120, w: 115, h: 155, color: '#111827', accent: '#22c55e', label: 'SERWEROWNIA PROD', solid: true },
      { id: 'srv2', kind: 'server_rack', x: 695, y: 310, w: 115, h: 135, color: '#111827', accent: '#38bdf8', label: 'CI/CD CLUSTER', solid: true },
      { id: 'coffee_dev', kind: 'coffee_bar', x: 120, y: 392, w: 175, h: 64, color: '#334155', accent: '#f59e0b', label: 'STREFA KAWY', solid: true },
      { id: 'whiteboard', kind: 'chalkboard', x: 360, y: 406, w: 230, h: 48, color: '#f8fafc', accent: '#0284c7', label: 'ARCHITEKTURA API', solid: true },
    ],
    npcs: [
      { id: 'tech_lead', name: 'Bartek', role: 'Tech Lead', x: 560, y: 196, shirtColor: '#7c3aed', hairColor: '#1e293b', line: 'Deploy na produkcję o 16:00 — sprawdź, czy wszystkie testy przechodzą na zielono!' },
    ],
    stations: [
      {
        id: 'sd_debug',
        label: 'Napraw krytyczny błąd w kodzie produkcyjnym',
        shortLabel: 'Debugowanie IDE',
        emoji: '🐛',
        x: 290,
        y: 195,
        radius: 44,
        task: {
          kind: 'choice',
          prompt: 'Bug w endpointcie płatności (TypeScript)',
          scenario: 'Funkcja oblicza rabat: `price - price * discountPct` zamiast `price * (1 - discountPct / 100)`, gdy `discountPct = 10`. Co się dzieje dla 100 zł?',
          options: [
            { id: 'a', label: 'Zwraca -900 zł zamiast 90 zł — brakuje dzielenia przez 100!', correct: true, feedback: 'Świetnie wyłapane! Test jednostkowy świeci na zielono.' },
            { id: 'b', label: 'Zwraca poprawnie 90 zł', correct: false, feedback: '100 - 100 * 10 = -900, nie 90!' },
            { id: 'c', label: 'Rzuca błąd składni TypeScript', correct: false, feedback: 'Typy się zgadzają, to błąd logiczny w formule.' },
          ],
        },
      },
      {
        id: 'sd_pr',
        label: 'Zrób Code Review zmian w repozytorium',
        shortLabel: 'Code Review',
        emoji: '🔍',
        x: 560,
        y: 198,
        radius: 44,
        task: {
          kind: 'sort_items',
          prompt: 'Zdecyduj, które commity można scalić (Merge), a które wymagają poprawy',
          bins: [
            { id: 'merge', label: 'Approve & Merge', color: '#22c55e' },
            { id: 'reject', label: 'Request Changes', color: '#ef4444' },
          ],
          items: [
            { id: 'c1', label: 'Parametryzowane zapytania SQL + testy', emoji: '🛡️', targetBinId: 'merge' },
            { id: 'c2', label: 'Wklejony klucz API na sztywno w kodzie', emoji: '🔑', targetBinId: 'reject' },
            { id: 'c3', label: 'Poprawiona paginacja i typy TS', emoji: '✨', targetBinId: 'merge' },
            { id: 'c4', label: 'Wyłączone sprawdzanie uprawnień admina', emoji: '🚨', targetBinId: 'reject' },
          ],
        },
      },
      {
        id: 'sd_deploy',
        label: 'Wdróż nową wersję w serwerowni CI/CD',
        shortLabel: 'Deploy CI/CD',
        emoji: '🚀',
        x: 650,
        y: 365,
        radius: 48,
        task: {
          kind: 'sequence',
          prompt: 'Przeprowadź bezpieczne wdrożenie bez przestoju',
          hint: 'Zachowaj kolejność potoku CI/CD',
          steps: [
            { id: 'p1', label: 'Uruchom testy automatyczne i linter', emoji: '🧪' },
            { id: 'p2', label: 'Zbuduj kontener produkcyjny', emoji: '📦' },
            { id: 'p3', label: 'Wdróż wersję na środowisko staging', emoji: '🔬' },
            { id: 'p4', label: 'Przełącz ruch produkcyjny (Blue-Green)', emoji: '🌐' },
          ],
        },
      },
    ],
  },

  // =========================================================================
  // 14. MENADŻER / DYREKTOR INWESTYCYJNY (investment_director)
  // =========================================================================
  investment_director: {
    id: 'investment_director',
    title: 'Menadżer / Dyrektor Inwestycyjny',
    employer: 'Vistula Private Wealth',
    subtitle: 'Gabinet zarządczy klasy premium · Sala negocjacyjna i terminal makro',
    floorPattern: 'executive_marble',
    floorBase: '#27272a',
    floorSecondary: '#1f1f23',
    wallColor: '#09090b',
    accentColor: '#eab308',
    playerVestColor: '#ca8a04',
    footstepSurface: 'tile',
    ambientLabel: 'Vistula Private Wealth · Gabinet 32P',
    spawn: { x: 115, y: 270 },
    shiftDurationSec: 120,
    props: [
      { id: 'rug_vip', kind: 'carpet_rug', x: 250, y: 160, w: 390, h: 240, color: '#3f3f46', accent: '#eab308', solid: false },
      { id: 'exec_desk', kind: 'desk', x: 185, y: 86, w: 225, h: 72, color: '#18181b', accent: '#eab308', label: 'BIURKO DYREKTORA', solid: true },
      { id: 'macro', kind: 'monitor_wall', x: 470, y: 50, w: 320, h: 46, color: '#09090b', accent: '#facc15', label: 'TERMINAL MAKRO & AKTYWA', solid: true },
      { id: 'vip_table', kind: 'conference_table', x: 455, y: 255, w: 280, h: 120, color: '#451a03', accent: '#eab308', label: 'SALA NEGOCJACJI VIP', solid: true },
      { id: 'p_vip1', kind: 'plant', x: 80, y: 86, w: 52, h: 52, color: '#14532d', accent: '#22c55e', solid: true },
      { id: 'p_vip2', kind: 'plant', x: 80, y: 405, w: 52, h: 52, color: '#14532d', accent: '#22c55e', solid: true },
    ],
    npcs: [
      { id: 'vip_client', name: 'Prezes Kowalczyk', role: 'Klient Private Banking', x: 595, y: 410, shirtColor: '#18181b', hairColor: '#cbd5e1', line: 'Chcę bezpiecznie ulokować 15 mln zł na 5 lat z ochroną przed inflacją.' },
    ],
    stations: [
      {
        id: 'id_alloc',
        label: 'Zatwierdź alokację portfela na terminalu makro',
        shortLabel: 'Terminal Makro',
        emoji: '📈',
        x: 630,
        y: 132,
        radius: 46,
        task: {
          kind: 'sort_items',
          prompt: 'Zbuduj zdywersyfikowany portfel klienta Private Banking',
          bins: [
            { id: 'core', label: 'Filary bezpieczne (60%)', color: '#eab308' },
            { id: 'alpha', label: 'Wzrost & Dywidendy (40%)', color: '#10b981' },
          ],
          items: [
            { id: 'id1', label: 'Obligacje indeksowane inflacją', emoji: '🛡️', targetBinId: 'core' },
            { id: 'id2', label: 'Globalny ETF na spółki dywidendowe', emoji: '🌍', targetBinId: 'alpha' },
            { id: 'id3', label: 'Złoto inwestycyjne fizyczne', emoji: '🪙', targetBinId: 'core' },
            { id: 'id4', label: 'Udziały w funduszach technologicznych', emoji: '⚡', targetBinId: 'alpha' },
          ],
        },
      },
      {
        id: 'id_vip',
        label: 'Przeprowadź negocjacje w Sali VIP',
        shortLabel: 'Negocjacje VIP',
        emoji: '🤝',
        x: 595,
        y: 222,
        radius: 46,
        task: {
          kind: 'choice',
          prompt: 'Strategiczna rozmowa z klientem o kapitale 15 mln zł',
          scenario: 'Rynek akcji spadł o 8% w tydzień i klient chce panicznie sprzedać cały portfel. Jak reaguje Dyrektor Inwestycyjny?',
          options: [
            { id: 'a', label: 'Pokazuję horyzont 5-letni, bufor obligacji i proponuję spokojny rebalancing', correct: true, feedback: 'Klient uspokojony — zwiększył zaufanie i dopłacił kolejne środki!' },
            { id: 'b', label: 'Natychmiast wyprzedaję wszystko ze stratą', correct: false, feedback: 'Klient zrealizował niepotrzebną stratę i rozważa zmianę banku.' },
            { id: 'c', label: 'Obiecuję gwarantowane +40% zysku bez ryzyka', correct: false, feedback: 'Niezgodne z regulacjami KNF!' },
          ],
        },
      },
      {
        id: 'id_sign',
        label: 'Podpisz uchwały inwestycyjne na biurku dyrektora',
        shortLabel: 'Biurko Dyrektora',
        emoji: '✒️',
        x: 295,
        y: 192,
        radius: 46,
        task: {
          kind: 'timing_bar',
          prompt: 'Zatwierdź okna transakcyjne w najlepszym momencie sesji',
          targetLabel: 'Zatwierdź 3 zlecenia instytucjonalne',
          hitsRequired: 3,
          speed: 1.25,
          zoneWidthPct: 24,
        },
      },
    ],
  },

  // =========================================================================
  // 15. ŻABKA 2D (zabka_2d)
  // =========================================================================
  zabka_2d: {
    id: 'zabka_2d',
    title: 'Sklep Żabka · Zmiana 2D',
    employer: 'Żabka Polska',
    subtitle: 'Pełne wnętrze sklepu · Kasa fiskalna, Żabka Café (Hot-Dogi), Lodówki i Zaplecze',
    floorPattern: 'zabka_tile',
    floorBase: '#ecfdf5',
    floorSecondary: '#d1fae5',
    wallColor: '#065f46',
    accentColor: '#16a34a',
    playerVestColor: '#16a34a',
    footstepSurface: 'tile',
    ambientLabel: 'Sklep Żabka · Sala Sprzedaży',
    spawn: { x: 155, y: 275 },
    shiftDurationSec: 120,
    props: [
      { id: 'z_cash', kind: 'counter', x: 74, y: 76, w: 195, h: 64, color: '#064e3b', accent: '#4ade80', label: 'KASA FISKALNA', solid: true },
      { id: 'z_cafe', kind: 'hotdog_grill', x: 310, y: 76, w: 215, h: 64, color: '#14532d', accent: '#facc15', label: 'ŻABKA CAFÉ · HOT-DOGI', solid: true },
      { id: 'z_fridge', kind: 'fridge', x: 585, y: 76, w: 220, h: 64, color: '#0284c7', accent: '#bae6fd', label: 'LODÓWKI NAPOJE', solid: true },
      { id: 'z_shelf1', kind: 'shelf', x: 255, y: 270, w: 195, h: 52, color: '#15803d', accent: '#86efac', label: 'PRZEKĄSKI & SŁODYCZE', solid: true },
      { id: 'z_shelf2', kind: 'shelf', x: 520, y: 270, w: 195, h: 52, color: '#15803d', accent: '#86efac', label: 'ART. SPOŻYWCZE', solid: true },
      { id: 'z_back', kind: 'crate_stack', x: 645, y: 400, w: 165, h: 64, color: '#78350f', accent: '#f59e0b', label: 'ZAPLECZE · DOSTAWA', solid: true },
    ],
    npcs: [
      { id: 'z_client', name: 'Kamil', role: 'Klient', x: 170, y: 185, shirtColor: '#2563eb', hairColor: '#1e293b', line: 'Poproszę hot-doga z kabanosem, sos czosnkowy i dużą kawę latte!' },
      { id: 'z_boss', name: 'Kierownik', role: 'Franczyzobiorca', x: 590, y: 428, shirtColor: '#16a34a', hairColor: '#334155', line: 'Jak obsłużysz bez błędów i dołożysz napoje, wpadnie solidna premia!' },
    ],
    stations: [
      {
        id: 'zabka_cashier',
        label: 'Obsłuż kolejkę przy Kasie Fiskalnej',
        shortLabel: 'Kasa Fiskalna',
        emoji: '🧾',
        x: 170,
        y: 176,
        radius: 44,
        task: {
          kind: 'timing_bar',
          prompt: 'Zeskanuj produkty z koszyka i nabij aplikację Żappka',
          targetLabel: 'Zeskanuj 3 zakupy bez pomyłki',
          hitsRequired: 3,
          speed: 1.15,
          zoneWidthPct: 26,
        },
      },
      {
        id: 'zabka_hotdog',
        label: 'Przygotuj gorącego Hot-Doga i kawę w Żabka Café',
        shortLabel: 'Żabka Café',
        emoji: '🌭',
        x: 418,
        y: 176,
        radius: 46,
        task: {
          kind: 'sequence',
          prompt: 'Przygotuj zamówienie: Hot-Dog kabanos z sosem czosnkowym',
          hint: 'Zrób hot-doga w idealnej kolejności',
          steps: [
            { id: 'h1', label: 'Podgrzej bułkę na opiekaczu', emoji: '🥖' },
            { id: 'h2', label: 'Wlej sos czosnkowy do środka', emoji: '🧄' },
            { id: 'h3', label: 'Włóż gorącego kabanosa z rolki', emoji: '🌭' },
            { id: 'h4', label: 'Zapakuj w serwetkę i podaj klientowi', emoji: '🛍️' },
          ],
        },
      },
      {
        id: 'zabka_fridge',
        label: 'Uzupełnij lodówki z napojami i półki',
        shortLabel: 'Lodówki & Półki',
        emoji: '🥤',
        x: 695,
        y: 176,
        radius: 46,
        task: {
          kind: 'sort_items',
          prompt: 'Rozłóż świeżą dostawę na lodówki i regały',
          bins: [
            { id: 'lodowka', label: 'Lodówka (zimne)', color: '#0284c7' },
            { id: 'regal', label: 'Regał suchy', color: '#16a34a' },
          ],
          items: [
            { id: 'z1', label: 'Napój energetyczny 250 ml', emoji: '⚡', targetBinId: 'lodowka' },
            { id: 'z2', label: 'Chipsy paprykowe', emoji: '🥔', targetBinId: 'regal' },
            { id: 'z3', label: 'Kanapka trójkątna z kurczakiem', emoji: '🥪', targetBinId: 'lodowka' },
            { id: 'z4', label: 'Baton proteinowy', emoji: '🍫', targetBinId: 'regal' },
          ],
        },
      },
      {
        id: 'zabka_backroom',
        label: 'Odbierz skrzynki z dostawy na zapleczu',
        shortLabel: 'Zaplecze',
        emoji: '📦',
        x: 725,
        y: 365,
        radius: 44,
        task: {
          kind: 'hold_action',
          prompt: 'Sprawdź listę dostawy z centrum dystrybucyjnego Żabki',
          actionLabel: 'Przytrzymaj, aby przyjąć dostawę',
          durationMs: 2000,
        },
      },
    ],
  },

  // =========================================================================
  // 16. INPOST 2D SORTOWNIA I ZAŁADUNEK (inpost_2d)
  // =========================================================================
  inpost_2d: {
    id: 'inpost_2d',
    title: 'InPost · Sortownia i Rampa 2D',
    employer: 'InPost Sp. z o.o.',
    subtitle: 'Hala sortownicza S8 · Taśma paczek, skaner, regały A/B/C i załadunek busa',
    floorPattern: 'inpost_hub',
    floorBase: '#334155',
    floorSecondary: '#293548',
    wallColor: '#0f172a',
    accentColor: '#facc15',
    playerVestColor: '#facc15',
    footstepSurface: 'concrete',
    ambientLabel: 'Centrum Logistyczne InPost · Hala S8',
    spawn: { x: 115, y: 270 },
    shiftDurationSec: 120,
    props: [
      { id: 'belt', kind: 'conveyor', x: 150, y: 78, w: 460, h: 66, color: '#1e293b', accent: '#facc15', label: 'TAŚMA SORTOWNICZA INPOST', solid: true },
      { id: 'scan_desk', kind: 'counter', x: 650, y: 78, w: 155, h: 66, color: '#0f172a', accent: '#38bdf8', label: 'SKANER ETYKIET', solid: true },
      { id: 'rack_abc', kind: 'shelf', x: 160, y: 400, w: 280, h: 58, color: '#1e293b', accent: '#facc15', label: 'REGAŁY GABARYT A · B · C', solid: true },
      { id: 'van_inpost', kind: 'van', x: 545, y: 315, w: 250, h: 124, color: '#facc15', accent: '#0f172a', label: 'BUS KURIERSKI INPOST', solid: true },
    ],
    npcs: [
      { id: 'inpost_coord', name: 'Damian', role: 'Koordynator Sortowni', x: 115, y: 175, shirtColor: '#facc15', hairColor: '#1e293b', line: 'Posortuj gabaryty A/B/C, zeskanuj etykiety i wrzucaj do żółtego busa!' },
    ],
    stations: [
      {
        id: 'ip_belt',
        label: 'Zdejmij paczki swojego rejonu z taśmy',
        shortLabel: 'Taśma sortownicza',
        emoji: '📦',
        x: 375,
        y: 178,
        radius: 48,
        task: {
          kind: 'timing_bar',
          prompt: 'Zdejmij właściwe przesyłki z poruszającej się taśmy',
          targetLabel: 'Złap 3 paczki ze swojego rejonu',
          hitsRequired: 3,
          speed: 1.2,
          zoneWidthPct: 26,
        },
      },
      {
        id: 'ip_scan',
        label: 'Zeskanuj etykiety kodów na bramce skanera',
        shortLabel: 'Skaner kodów',
        emoji: '📲',
        x: 725,
        y: 178,
        radius: 44,
        task: {
          kind: 'clean_spots',
          prompt: 'Zeskanuj wszystkie kody kreskowe paczek przed załadunkiem',
          surfaceLabel: 'Stół skanera · Partia kurierska',
          surfaceColor: '#1e293b',
          spotColor: '#facc15',
          actionVerb: 'Zeskanuj kod',
          spotCount: 6,
        },
      },
      {
        id: 'ip_sort',
        label: 'Posegreguj paczki według gabarytów A / B / C',
        shortLabel: 'Gabaryty A/B/C',
        emoji: '📐',
        x: 300,
        y: 365,
        radius: 46,
        task: {
          kind: 'sort_items',
          prompt: 'Przyporządkuj przesyłki do skrytek Paczkomatu A, B lub C',
          bins: [
            { id: 'A', label: 'Gabaryt A (małe)', color: '#38bdf8' },
            { id: 'B', label: 'Gabaryt B (średnie)', color: '#facc15' },
            { id: 'C', label: 'Gabaryt C (duże)', color: '#f97316' },
          ],
          items: [
            { id: 'ip1', label: 'Książka w kopercie bąbelkowej', emoji: '📖', targetBinId: 'A' },
            { id: 'ip2', label: 'Pudełko z butami sportowymi', emoji: '👟', targetBinId: 'B' },
            { id: 'ip3', label: 'Ekspres do kawy w kartonie', emoji: '☕', targetBinId: 'C' },
            { id: 'ip4', label: 'Etui na telefon', emoji: '📱', targetBinId: 'A' },
          ],
        },
      },
      {
        id: 'ip_load',
        label: 'Załaduj posortowaną partię na busa kurierskiego',
        shortLabel: 'Rampa busa',
        emoji: '🚚',
        x: 665,
        y: 280,
        radius: 48,
        task: {
          kind: 'hold_action',
          prompt: 'Ułóż paczki w kolejności przystanków na pace busa InPost',
          actionLabel: 'Przytrzymaj, aby załadować busa',
          durationMs: 2100,
        },
      },
    ],
  },

  // =========================================================================
  // 17. KIOSK RUCHU / PRASA & LOTTO (kiosk_clerk)
  // =========================================================================
  kiosk_clerk: {
    id: 'kiosk_clerk',
    title: 'Kiosk Ruchu · Prasa & Lotto',
    employer: 'Kiosk Ruchu Centrum',
    subtitle: 'Okienko kasowe, regał z prasą, terminal biletów/Lotto i poranna dostawa',
    floorPattern: 'supermarket_tile',
    floorBase: '#f8fafc',
    floorSecondary: '#e2e8f0',
    wallColor: '#1d4ed8',
    accentColor: '#eab308',
    playerVestColor: '#1d4ed8',
    footstepSurface: 'tile',
    ambientLabel: 'Kiosk Ruchu · Przystanek Centrum',
    spawn: { x: 185, y: 290 },
    shiftDurationSec: 110,
    props: [
      { id: 'kk_win', kind: 'counter', x: 90, y: 80, w: 260, h: 66, color: '#1e3a8a', accent: '#facc15', label: 'OKIENKO · KASA & LOTTO', solid: true },
      { id: 'kk_press', kind: 'shelf', x: 400, y: 80, w: 220, h: 66, color: '#334155', accent: '#38bdf8', label: 'PRASA & CZASOPISMA', solid: true },
      { id: 'kk_fridge', kind: 'fridge', x: 660, y: 80, w: 150, h: 66, color: '#0284c7', accent: '#bae6fd', label: 'NAPOJE CHŁODZONE', solid: true },
      { id: 'kk_crates', kind: 'crate_stack', x: 560, y: 370, w: 210, h: 72, color: '#78350f', accent: '#fbbf24', label: 'PACZKI PRASOWE', solid: true },
      { id: 'kk_desk', kind: 'desk', x: 100, y: 370, w: 180, h: 64, color: '#475569', accent: '#94a3b8', label: 'TERMINAL BILETÓW', solid: true },
    ],
    npcs: [
      { id: 'kk_c1', name: 'Pan Marek', role: 'Stały klient', x: 215, y: 185, shirtColor: '#475569', hairColor: '#94a3b8', line: 'Dzień dobry! Poproszę gazetę, bilet 40-minutowy i dwie zdrapki!' },
      { id: 'kk_boss', name: 'Kierowniczka', role: 'Nadzorca punktu', x: 505, y: 395, shirtColor: '#2563eb', hairColor: '#451a03', line: 'Bez braków w kasie i szybka obsługa kolejki — szybko dostaniesz awans!' },
    ],
    stations: [
      {
        id: 'kk_register',
        label: 'Obsłuż kolejkę przy okienku (kasa i bilety)',
        shortLabel: 'Okienko kasowe',
        emoji: '🎫',
        x: 220,
        y: 182,
        radius: 46,
        task: {
          kind: 'timing_bar',
          prompt: 'Szybko wydawaj bilety, prasę i resztę bez pomyłek',
          targetLabel: 'Obsłuż 3 klientów dokładnie w punkt',
          hitsRequired: 3,
          speed: 1.18,
          zoneWidthPct: 26,
        },
      },
      {
        id: 'kk_sort_press',
        label: 'Posegreguj poranną dostawę prasy i paczek',
        shortLabel: 'Prasa & Dostawa',
        emoji: '📰',
        x: 510,
        y: 182,
        radius: 46,
        task: {
          kind: 'sort_items',
          prompt: 'Rozłóż poranny towar na właściwe półki kiosku',
          bins: [
            { id: 'prasa', label: 'Regał z prasą', color: '#2563eb' },
            { id: 'lotto', label: 'Lotto & Bilety', color: '#ca8a04' },
            { id: 'lodowka', label: 'Chłodziarka', color: '#0284c7' },
          ],
          items: [
            { id: 'k1', label: 'Dziennik Poranny', emoji: '📰', targetBinId: 'prasa' },
            { id: 'k2', label: 'Zdrapka Milion', emoji: '🎟️', targetBinId: 'lotto' },
            { id: 'k3', label: 'Woda gazowana 0,5 l', emoji: '💧', targetBinId: 'lodowka' },
            { id: 'k4', label: 'Magazyn Moto', emoji: '📘', targetBinId: 'prasa' },
          ],
        },
      },
      {
        id: 'kk_lottery',
        label: 'Sprawdź wygraną i obsłuż reklamację klienta',
        shortLabel: 'Terminal Lotto',
        emoji: '🎰',
        x: 190,
        y: 332,
        radius: 44,
        task: {
          kind: 'choice',
          prompt: 'Klient prosi o wypłatę wygranej ze zdrapki',
          scenario: 'System terminala potwierdził wygraną 50 zł, ale klient twierdzi, że zdrapał 150 zł.',
          options: [
            { id: 'o1', label: 'Wydrukuj potwierdzenie z terminala i spokojnie pokaż kwotę 50 zł', correct: true, feedback: 'Wzór profesjonalizmu! Klient widzi oficjalny wydruk i kasa się zgadza.' },
            { id: 'o2', label: 'Wypłać 150 zł z własnej kasy dla świętego spokoju', correct: false, feedback: 'Brak 100 zł w kasie! Grozi nagana dyscyplinarna.' },
            { id: 'o3', label: 'Krzyknij na klienta i zamknij okienko', correct: false, feedback: 'Skarga do centrali i obniżenie oceny zmiany!' },
          ],
        },
      },
      {
        id: 'kk_clean',
        label: 'Przetrzyj ladę i szybę frontową kiosku',
        shortLabel: 'Porządek',
        emoji: '✨',
        x: 645,
        y: 332,
        radius: 44,
        task: {
          kind: 'clean_spots',
          prompt: 'Wyczyść ślady dłoni z okienka i lady',
          surfaceLabel: 'Szyba frontowa i lada kiosku',
          surfaceColor: '#dbeafe',
          spotColor: '#64748b',
          actionVerb: 'Przetrzyj',
          spotCount: 6,
        },
      },
    ],
  },

  // =========================================================================
  // 18. MCDONALD'S / RESTAURACJA QUICK SERVICE (mcdonalds_crew)
  // =========================================================================
  mcdonalds_crew: {
    id: 'mcdonalds_crew',
    title: "McDonald's · Zmiana 2D",
    employer: "McDonald's · Galeria & McDrive",
    subtitle: 'Grill i frytownica, składanie burgerów, kasa & McDrive oraz czystość sali',
    floorPattern: 'supermarket_tile',
    floorBase: '#fef2f2',
    floorSecondary: '#fee2e2',
    wallColor: '#991b1b',
    accentColor: '#facc15',
    playerVestColor: '#b91c1c',
    footstepSurface: 'tile',
    ambientLabel: "McDonald's · Kuchnia i Kasa",
    spawn: { x: 165, y: 295 },
    shiftDurationSec: 120,
    props: [
      { id: 'mc_grill', kind: 'hotdog_grill', x: 80, y: 76, w: 230, h: 64, color: '#7f1d1d', accent: '#f59e0b', label: 'GRILL & FRYTOWNICA', solid: true },
      { id: 'mc_line', kind: 'counter', x: 350, y: 76, w: 220, h: 64, color: '#1e293b', accent: '#facc15', label: 'LINIA BURGERÓW', solid: true },
      { id: 'mc_pos', kind: 'counter', x: 610, y: 76, w: 205, h: 64, color: '#991b1b', accent: '#fef08a', label: 'KASA & MCDRIVE', solid: true },
      { id: 'mc_t1', kind: 'table_round', x: 200, y: 375, w: 120, h: 72, color: '#b45309', accent: '#fde68a', label: 'STOLIKI SALI', solid: true },
      { id: 'mc_t2', kind: 'table_round', x: 520, y: 375, w: 140, h: 72, color: '#b45309', accent: '#fde68a', label: 'STREFA GOŚCI', solid: true },
    ],
    npcs: [
      { id: 'mc_mgr', name: 'Ola', role: 'Kierownik zmiany', x: 460, y: 245, shirtColor: '#1e293b', hairColor: '#713f12', line: 'Szykuj się na szczyt! Zero pomyłek na linii i świeże frytki — dostaniesz awans na Lidera!' },
      { id: 'mc_guest', name: 'Bartek', role: 'Gość', x: 700, y: 185, shirtColor: '#0284c7', hairColor: '#0f172a', line: 'Zestaw powiększony z dużymi frytkami i colą bez lodu, proszę!' },
    ],
    stations: [
      {
        id: 'mc_fries',
        label: 'Wysmaż złociste frytki i mięso na grillu',
        shortLabel: 'Grill & Frytki',
        emoji: '🍟',
        x: 195,
        y: 180,
        radius: 46,
        task: {
          kind: 'timing_bar',
          prompt: 'Wyjmij koszyk z frytkami dokładnie w idealnym momencie',
          targetLabel: 'Złoty kolor i idealna chrupkość (3 partie)',
          hitsRequired: 3,
          speed: 1.32,
          zoneWidthPct: 24,
        },
      },
      {
        id: 'mc_burger',
        label: 'Złóż burgera firmowego na linii wydawczej',
        shortLabel: 'Linia burgerów',
        emoji: '🍔',
        x: 460,
        y: 180,
        radius: 46,
        task: {
          kind: 'sequence',
          prompt: 'Złóż zamówienie w prawidłowej kolejności',
          hint: 'Bułka, sos, dodatki, mięso i ser!',
          steps: [
            { id: 'm1', label: 'Podpieczona bułka z sezamem', emoji: '🍞' },
            { id: 'm2', label: 'Sos firmowy i sałata lodowa', emoji: '🥬' },
            { id: 'm3', label: 'Gorący kotlet wołowy i ser cheddar', emoji: '🥩' },
            { id: 'm4', label: 'Zamknij pudełko i połóż na tacy', emoji: '📦' },
          ],
        },
      },
      {
        id: 'mc_drive',
        label: 'Wydaj zestawy na kasie i McDrive',
        shortLabel: 'Kasa & McDrive',
        emoji: '🥤',
        x: 710,
        y: 180,
        radius: 46,
        task: {
          kind: 'sort_items',
          prompt: 'Przyporządkuj pozycje do właściwych toreb',
          bins: [
            { id: 'sala', label: 'Na miejscu (taca)', color: '#ca8a04' },
            { id: 'drive', label: 'McDrive (torba)', color: '#dc2626' },
          ],
          items: [
            { id: 'd1', label: 'Duże frytki w papierze', emoji: '🍟', targetBinId: 'drive' },
            { id: 'd2', label: 'Lody w rożku (na tacę)', emoji: '🍦', targetBinId: 'sala' },
            { id: 'd3', label: 'Zestaw burgerów 2x (auto)', emoji: '🍔', targetBinId: 'drive' },
            { id: 'd4', label: 'Kawa w kubku porcelanowym', emoji: '☕', targetBinId: 'sala' },
          ],
        },
      },
      {
        id: 'mc_clean_hall',
        label: 'Wyczyść stoliki na sali po gościach',
        shortLabel: 'Czystość sali',
        emoji: '🧽',
        x: 340,
        y: 350,
        radius: 46,
        task: {
          kind: 'clean_spots',
          prompt: 'Usuń rozlany napój i okruchy ze stolików',
          surfaceLabel: 'Blat stolika w restauracji',
          surfaceColor: '#fef3c7',
          spotColor: '#78350f',
          actionVerb: 'Wytrzyj',
          spotCount: 7,
        },
      },
    ],
  },

  // =========================================================================
  // 19. SPRZĄTACZKA / SERWIS SPRZĄTAJĄCY (cleaner_service)
  // =========================================================================
  cleaner_service: {
    id: 'cleaner_service',
    title: 'CzystoPro · Serwis Sprzątający',
    employer: 'CzystoPro Facility Services',
    subtitle: 'Mycie podłóg i przeszkleń, odkurzanie biur oraz segregacja odpadów',
    floorPattern: 'office_carpet',
    floorBase: '#eff6ff',
    floorSecondary: '#dbeafe',
    wallColor: '#0f766e',
    accentColor: '#14b8a6',
    playerVestColor: '#0d9488',
    footstepSurface: 'carpet',
    ambientLabel: 'Biurowiec · Zmiana Popołudniowa',
    spawn: { x: 155, y: 290 },
    shiftDurationSec: 115,
    props: [
      { id: 'cl_d1', kind: 'desk', x: 90, y: 80, w: 200, h: 66, color: '#334155', accent: '#cbd5e1', label: 'BIURKA RECEPCJI', solid: true },
      { id: 'cl_win', kind: 'monitor_wall', x: 340, y: 80, w: 220, h: 66, color: '#0369a1', accent: '#bae6fd', label: 'PRZESZKLENIA & OKNA', solid: true },
      { id: 'cl_cab', kind: 'shelf', x: 615, y: 80, w: 195, h: 66, color: '#0f766e', accent: '#5eead4', label: 'CHEMIA & MOPY', solid: true },
      { id: 'cl_conf', kind: 'conference_table', x: 250, y: 365, w: 270, h: 76, color: '#475569', accent: '#94a3b8', label: 'SALA KONFERENCYJNA', solid: true },
      { id: 'cl_bins', kind: 'crate_stack', x: 610, y: 375, w: 185, h: 68, color: '#1e293b', accent: '#22c55e', label: 'SEGREGACJA ODPADÓW', solid: true },
    ],
    npcs: [
      { id: 'cl_boss', name: 'Pani Beata', role: 'Koordynator obiektu', x: 560, y: 245, shirtColor: '#0d9488', hairColor: '#451a03', line: 'Dokładność to podstawa! Jak biuro będzie lśnić, polecę Cię na Brygadzistę!' },
    ],
    stations: [
      {
        id: 'cl_windows',
        label: 'Umyj przeszklone witryny i lustra bez smug',
        shortLabel: 'Mycie okien',
        emoji: '🪟',
        x: 450,
        y: 182,
        radius: 48,
        task: {
          kind: 'clean_spots',
          prompt: 'Zlikwiduj wszystkie smugi i zacieki na szybach',
          surfaceLabel: 'Przeszklenie biurowe',
          surfaceColor: '#e0f2fe',
          spotColor: '#64748b',
          actionVerb: 'Wypoleruj',
          spotCount: 8,
        },
      },
      {
        id: 'cl_floor',
        label: 'Odkurz i umyj podłogę w sali konferencyjnej',
        shortLabel: 'Mop & Odkurzacz',
        emoji: '🧹',
        x: 380,
        y: 332,
        radius: 48,
        task: {
          kind: 'clean_spots',
          prompt: 'Wyczyść ślady błota i kurzu po spotkaniu zarządu',
          surfaceLabel: 'Posadzka i wykładzina biurowa',
          surfaceColor: '#f1f5f9',
          spotColor: '#57534e',
          actionVerb: 'Posprzątaj',
          spotCount: 8,
        },
      },
      {
        id: 'cl_trash',
        label: 'Posegreguj odpady z biura do pojemników',
        shortLabel: 'Segregacja',
        emoji: '♻️',
        x: 700,
        y: 335,
        radius: 46,
        task: {
          kind: 'sort_items',
          prompt: 'Wrzuć odpady do odpowiednich worków',
          bins: [
            { id: 'papier', label: 'Papier (niebieski)', color: '#2563eb' },
            { id: 'plastik', label: 'Plastik/Metal (żółty)', color: '#ca8a04' },
            { id: 'bio', label: 'Bio/Resztki (brązowy)', color: '#92400e' },
          ],
          items: [
            { id: 'c1', label: 'Zniszczone dokumenty', emoji: '📄', targetBinId: 'papier' },
            { id: 'c2', label: 'Puszka po napoju', emoji: '🥫', targetBinId: 'plastik' },
            { id: 'c3', label: 'Fusy po kawie', emoji: '☕', targetBinId: 'bio' },
            { id: 'c4', label: 'Karton po tonerze', emoji: '📦', targetBinId: 'papier' },
          ],
        },
      },
      {
        id: 'cl_chem',
        label: 'Dobierz bezpieczny środek chemiczny do marmuru',
        shortLabel: 'Środki czystości',
        emoji: '🧴',
        x: 700,
        y: 182,
        radius: 46,
        task: {
          kind: 'choice',
          prompt: 'Recepcja ma delikatną posadzkę z naturalnego marmuru',
          scenario: 'Jakiego środka użyjesz, żeby nie zniszczyć kamienia?',
          options: [
            { id: 'ok', label: 'Delikatnego płynu o neutralnym pH przeznaczonego do kamienia', correct: true, feedback: 'Idealnie! Posadzka błyszczy bez matowych plam.' },
            { id: 'bad1', label: 'Silnego kwasu do usuwania rdzy', correct: false, feedback: 'Posadzka zniszczona! Klient zgłasza reklamację.' },
            { id: 'bad2', label: 'Sama gorąca woda z octem', correct: false, feedback: 'Ocet trawi marmur i zostawia smugi!' },
          ],
        },
      },
    ],
  },

  // =========================================================================
  // 20. OCHRONIARZ OBIEKTU / CCTV (security_guard)
  // =========================================================================
  security_guard: {
    id: 'security_guard',
    title: 'Sentinel Ochrona · CCTV & Obchód',
    employer: 'Sentinel Ochrona Sp. z o.o.',
    subtitle: 'Podgląd kamer, bramka przepustek, obchód magazynu i procedury alarmowe',
    floorPattern: 'warehouse_concrete',
    floorBase: '#e2e8f0',
    floorSecondary: '#cbd5e1',
    wallColor: '#0f172a',
    accentColor: '#38bdf8',
    playerVestColor: '#1e293b',
    footstepSurface: 'concrete',
    ambientLabel: 'Centrum Ochrony · Dyżurka CCTV',
    spawn: { x: 175, y: 295 },
    shiftDurationSec: 120,
    props: [
      { id: 'sg_cctv', kind: 'monitor_wall', x: 85, y: 76, w: 265, h: 66, color: '#0f172a', accent: '#38bdf8', label: 'ŚCIANA KAMER CCTV', solid: true },
      { id: 'sg_gate', kind: 'counter', x: 400, y: 76, w: 205, h: 66, color: '#1e293b', accent: '#22c55e', label: 'BRAMKA PRZEPUSTEK', solid: true },
      { id: 'sg_srv', kind: 'server_rack', x: 660, y: 76, w: 145, h: 66, color: '#020617', accent: '#f59e0b', label: 'CENTRALA ALARMOWA', solid: true },
      { id: 'sg_ram', kind: 'ramp_gate', x: 560, y: 385, w: 220, h: 64, color: '#334155', accent: '#facc15', label: 'SZLABAN & OBCHÓD', solid: true },
    ],
    npcs: [
      { id: 'sg_boss', name: 'Dowódca Piotr', role: 'Szef zmiany', x: 250, y: 405, shirtColor: '#0f172a', hairColor: '#64748b', line: 'Czujność przede wszystkim! Za perfekcyjne zmiany szybko zostaniesz Dowódcą.' },
    ],
    stations: [
      {
        id: 'sg_cameras',
        label: 'Obserwuj kamery i wykryj ruch w strefie zakazanej',
        shortLabel: 'Monitoring CCTV',
        emoji: '📹',
        x: 215,
        y: 182,
        radius: 48,
        task: {
          kind: 'timing_bar',
          prompt: 'Zatrzymaj klatkę kamery dokładnie na intruzie w strefie B',
          targetLabel: 'Oznacz 3 zdarzenia na monitoringu',
          hitsRequired: 3,
          speed: 1.25,
          zoneWidthPct: 24,
        },
      },
      {
        id: 'sg_badges',
        label: 'Sprawdź przepustki gości na bramce',
        shortLabel: 'Kontrola przepustek',
        emoji: '🪪',
        x: 500,
        y: 182,
        radius: 46,
        task: {
          kind: 'choice',
          prompt: 'Osoba bez przepustki twierdzi, że jest „elektrykiem z firmy zewnętrznej”',
          scenario: 'Nie ma jej na liście awizacji, ale spieszy się i naciska, żebyś otworzył bramkę.',
          options: [
            { id: 'ok', label: 'Wstrzymaj wejście i potwierdź wizytę telefonicznie w recepcji', correct: true, feedback: 'Wzór procedury! Nieautoryzowane osoby nie wchodzą na obiekt.' },
            { id: 'bad1', label: 'Wpuść bez sprawdzania, bo ma kamizelkę odblaskową', correct: false, feedback: 'Poważne naruszenie bezpieczeństwa obiektu!' },
            { id: 'bad2', label: 'Wyjdź ze stanowiska i zostaw bramkę otwartą', correct: false, feedback: 'Naruszenie obowiązków dyżurnego.' },
          ],
        },
      },
      {
        id: 'sg_alarm',
        label: 'Zastosuj procedurę przy alarmie z czujnika ruchu',
        shortLabel: 'Centrala alarmowa',
        emoji: '🚨',
        x: 725,
        y: 182,
        radius: 44,
        task: {
          kind: 'sequence',
          prompt: 'Wykonaj protokół alarmowy w poprawnej kolejności',
          hint: 'Najpierw zweryfikuj, potem zabezpiecz i zaraportuj!',
          steps: [
            { id: 's1', label: 'Sprawdź sektor na kamerze CCTV', emoji: '📹' },
            { id: 's2', label: 'Zgłoś zdarzenie do dowódcy zmiany', emoji: '📻' },
            { id: 's3', label: 'Sprawdź strefę podczas obchodu z latarką', emoji: '🔦' },
            { id: 's4', label: 'Wpisz zdarzenie do książki służby', emoji: '📋' },
          ],
        },
      },
      {
        id: 'sg_patrol',
        label: 'Wykonaj nocny obchód szlabanu i drzwi',
        shortLabel: 'Obchód obiektu',
        emoji: '🔦',
        x: 660,
        y: 340,
        radius: 46,
        task: {
          kind: 'hold_action',
          prompt: 'Odbij czytnik NFC na punkcie kontrolnym i sprawdź zamki',
          actionLabel: 'Przytrzymaj, aby zatwierdzić punkt obchodu',
          durationMs: 1800,
        },
      },
    ],
  },
};

export function getWorkplaceBlueprint(jobId: string): WorkplaceBlueprint {
  if (jobId in WORKPLACE_2D_BLUEPRINTS) {
    return WORKPLACE_2D_BLUEPRINTS[jobId as Workplace2DJobId];
  }
  return WORKPLACE_2D_BLUEPRINTS.customer_ops;
}
