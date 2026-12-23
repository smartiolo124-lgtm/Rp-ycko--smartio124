import {
  CROSS_STREET_1_RECT,
  CROSS_STREET_2_RECT,
  CROSS_STREET_3_RECT,
  EAST_CITY_ARTERIAL_1_RECT,
  EAST_CITY_ARTERIAL_2_RECT,
  EAST_CITY_WEST_X,
  FAR_SOUTH_Y_BOTTOM,
  FAR_SOUTH_Y_TOP,
  FORMER_ROUNDABOUT_JUNCTIONS,
  MC_DX,
  MC_DY,
  SOUTH_BLVD_Y_BOTTOM,
  SOUTH_BLVD_Y_TOP,
  STREET_Y_BOTTOM,
  STREET_Y_TOP,
  VILLAGE2_STREET_RECT,
  VILLAGE3_STREET_RECT,
  VILLAGE_STREET_RECT,
  WORLD_ROUNDABOUTS,
} from './liveWorld';

export interface CityTrafficIntersection {
  id: string;
  label: string;
  xCenter: number;
  xLeft: number;
  xRight: number;
  yTop: number;
  yBot: number;
  yCenter: number;
  /** Offset in seconds so adjacent intersections create realistic green-wave timing */
  phaseOffsetSec: number;
  /** Whether conditional right-turn green arrow (S-2) is installed */
  hasS2RightArrow: boolean;
  /** Whether directional arrows (S-3) are displayed on green */
  hasS3DirectionalArrows: boolean;
  /** Whether an overhead cantilevered horizontal S-1 gantry is mounted */
  hasOverheadGantry?: boolean;
  /** Whether S-5 pedestrian lights feature a digital countdown timer */
  hasPedestrianCountdown?: boolean;
}

export type SignalColor = 'green' | 'yellow' | 'red' | 'red_yellow';

export interface IntersectionSignalState {
  ew: SignalColor;
  ns: SignalColor;
  /** Conditional green right-turn arrow (S-2) when EW is red */
  ewS2RightArrow: boolean;
  /** Conditional green right-turn arrow (S-2) when NS is red */
  nsS2RightArrow: boolean;
  /** Directional S-3 green arrows (↑ ← →) active when phase is green */
  ewS3Green: boolean;
  nsS3Green: boolean;
  /** Seconds remaining until the next phase change (for visual polish) */
  cycleSec: number;
}

export type PedestrianSignalColor = 'red' | 'green' | 'green_blink';

export interface PedestrianSignalState {
  color: PedestrianSignalColor;
  countdownSec: number;
  pushButtonQueued: boolean;
}

export type IntersectionApproach = 'W' | 'E' | 'N' | 'S';

export interface ApproachMovementSignalState {
  approach: IntersectionApproach;
  straight: SignalColor;
  left: SignalColor;
  right: SignalColor;
  s2RightArrow: boolean;
  pedestrian: PedestrianSignalState;
  stopBar: {
    axis: 'ew' | 'ns';
    dir: 1 | -1;
    stopCoord: number;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  };
}

export type PolishCrosswalkKind =
  | 'signalized' // Przejście z sygnalizacją S-1 / S-5 z odliczaniem i przyciskiem
  | 'unsignalized_classic' // Klasyczne przejście niesygnalizowane (D-6 na żółtej tablicy)
  | 'unsignalized_smart' // Inteligentne aktywne przejście (czerwone tło, LEDy, radar, wysepka, poduszki)
  | 'school'; // Przejście przy szkole (biało-żółte pasy P-10, D-6 SZKOŁA)

export interface PolishCrosswalkSpec {
  id: string;
  label: string;
  kind: PolishCrosswalkKind;
  orientation: 'ns' | 'ew'; // 'ns' = pedestrian walks N<->S across an E-W road
  x: number;
  yTop: number;
  yBot: number;
  width: number;
  phaseOffsetSec: number;
  hasRefugeIsland: boolean;
  hasSpeedCushions: boolean;
  hasRadarBeacons: boolean;
  hasLedStuds: boolean;
  hasPushButton: boolean;
  isSchoolZone?: boolean;
}

export interface CrosswalkSignalRuntimeState {
  vehicleSignal: SignalColor;
  s3Arrow: boolean;
  s2RightArrow: boolean;
  ped: PedestrianSignalState;
  activeDetection: boolean;
}

const CYCLE_SEC = 18.0;

/**
 * Shared city intersection definitions used by both Canvas rendering and
 * traffic AI / player red-light enforcement.
 */
export const CITY_TRAFFIC_INTERSECTIONS: CityTrafficIntersection[] = [
  {
    id: 'int_main_c1',
    label: 'Aleja Salonów × Przecznica Centrum',
    xCenter: CROSS_STREET_1_RECT.x + CROSS_STREET_1_RECT.w / 2,
    xLeft: CROSS_STREET_1_RECT.x,
    xRight: CROSS_STREET_1_RECT.x + CROSS_STREET_1_RECT.w,
    yTop: STREET_Y_TOP,
    yBot: STREET_Y_BOTTOM,
    yCenter: (STREET_Y_TOP + STREET_Y_BOTTOM) / 2,
    phaseOffsetSec: 0,
    hasS2RightArrow: true,
    hasS3DirectionalArrows: true,
    hasOverheadGantry: true,
    hasPedestrianCountdown: true,
  },
  {
    id: 'int_main_c2',
    label: 'Aleja Wschodnia × Przecznica Marina',
    xCenter: CROSS_STREET_2_RECT.x + CROSS_STREET_2_RECT.w / 2,
    xLeft: CROSS_STREET_2_RECT.x,
    xRight: CROSS_STREET_2_RECT.x + CROSS_STREET_2_RECT.w,
    yTop: STREET_Y_TOP,
    yBot: STREET_Y_BOTTOM,
    yCenter: (STREET_Y_TOP + STREET_Y_BOTTOM) / 2,
    phaseOffsetSec: 3.5,
    hasS2RightArrow: true,
    hasS3DirectionalArrows: true,
    hasOverheadGantry: true,
    hasPedestrianCountdown: true,
  },
  {
    id: 'int_main_c3',
    label: 'Aleja Szpitalna × Przecznica Wschodnia',
    xCenter: CROSS_STREET_3_RECT.x + CROSS_STREET_3_RECT.w / 2,
    xLeft: CROSS_STREET_3_RECT.x,
    xRight: CROSS_STREET_3_RECT.x + CROSS_STREET_3_RECT.w,
    yTop: STREET_Y_TOP,
    yBot: STREET_Y_BOTTOM,
    yCenter: (STREET_Y_TOP + STREET_Y_BOTTOM) / 2,
    phaseOffsetSec: 7.0,
    hasS2RightArrow: true,
    hasS3DirectionalArrows: true,
    hasOverheadGantry: true,
    hasPedestrianCountdown: true,
  },
  {
    id: 'int_south_c1',
    label: 'Bulwar Południowy × Przecznica Centrum',
    xCenter: CROSS_STREET_1_RECT.x + CROSS_STREET_1_RECT.w / 2,
    xLeft: CROSS_STREET_1_RECT.x,
    xRight: CROSS_STREET_1_RECT.x + CROSS_STREET_1_RECT.w,
    yTop: SOUTH_BLVD_Y_TOP,
    yBot: SOUTH_BLVD_Y_BOTTOM,
    yCenter: (SOUTH_BLVD_Y_TOP + SOUTH_BLVD_Y_BOTTOM) / 2,
    phaseOffsetSec: 9.0,
    hasS2RightArrow: true,
    hasS3DirectionalArrows: true,
    hasOverheadGantry: false,
    hasPedestrianCountdown: true,
  },
  {
    id: 'int_south_c2',
    label: 'Bulwar Południowy × Przecznica Marina',
    xCenter: CROSS_STREET_2_RECT.x + CROSS_STREET_2_RECT.w / 2,
    xLeft: CROSS_STREET_2_RECT.x,
    xRight: CROSS_STREET_2_RECT.x + CROSS_STREET_2_RECT.w,
    yTop: SOUTH_BLVD_Y_TOP,
    yBot: SOUTH_BLVD_Y_BOTTOM,
    yCenter: (SOUTH_BLVD_Y_TOP + SOUTH_BLVD_Y_BOTTOM) / 2,
    phaseOffsetSec: 12.5,
    hasS2RightArrow: true,
    hasS3DirectionalArrows: true,
    hasOverheadGantry: true,
    hasPedestrianCountdown: true,
  },
  {
    id: 'int_south_c3',
    label: 'Bulwar Wschodni × Przecznica Wschodnia',
    xCenter: CROSS_STREET_3_RECT.x + CROSS_STREET_3_RECT.w / 2,
    xLeft: CROSS_STREET_3_RECT.x,
    xRight: CROSS_STREET_3_RECT.x + CROSS_STREET_3_RECT.w,
    yTop: SOUTH_BLVD_Y_TOP,
    yBot: SOUTH_BLVD_Y_BOTTOM,
    yCenter: (SOUTH_BLVD_Y_TOP + SOUTH_BLVD_Y_BOTTOM) / 2,
    phaseOffsetSec: 1.5,
    hasS2RightArrow: true,
    hasS3DirectionalArrows: true,
    hasOverheadGantry: false,
    hasPedestrianCountdown: true,
  },
  {
    id: 'int_farsouth_c1',
    label: 'Aleja Parkowa × Przecznica Centrum',
    xCenter: CROSS_STREET_1_RECT.x + CROSS_STREET_1_RECT.w / 2,
    xLeft: CROSS_STREET_1_RECT.x,
    xRight: CROSS_STREET_1_RECT.x + CROSS_STREET_1_RECT.w,
    yTop: FAR_SOUTH_Y_TOP,
    yBot: FAR_SOUTH_Y_BOTTOM,
    yCenter: (FAR_SOUTH_Y_TOP + FAR_SOUTH_Y_BOTTOM) / 2,
    phaseOffsetSec: 5.0,
    hasS2RightArrow: true,
    hasS3DirectionalArrows: true,
    hasOverheadGantry: false,
    hasPedestrianCountdown: true,
  },
  {
    id: 'int_farsouth_c2',
    label: 'Aleja Parkowa × Przecznica Marina',
    xCenter: CROSS_STREET_2_RECT.x + CROSS_STREET_2_RECT.w / 2,
    xLeft: CROSS_STREET_2_RECT.x,
    xRight: CROSS_STREET_2_RECT.x + CROSS_STREET_2_RECT.w,
    yTop: FAR_SOUTH_Y_TOP,
    yBot: FAR_SOUTH_Y_BOTTOM,
    yCenter: (FAR_SOUTH_Y_TOP + FAR_SOUTH_Y_BOTTOM) / 2,
    phaseOffsetSec: 11.0,
    hasS2RightArrow: true,
    hasS3DirectionalArrows: true,
    hasOverheadGantry: false,
    hasPedestrianCountdown: true,
  },
  {
    id: 'int_east_a1',
    label: 'Nowe Miasto × Aleja Zachodnia',
    xCenter: EAST_CITY_ARTERIAL_1_RECT.x + EAST_CITY_ARTERIAL_1_RECT.w / 2,
    xLeft: EAST_CITY_ARTERIAL_1_RECT.x,
    xRight: EAST_CITY_ARTERIAL_1_RECT.x + EAST_CITY_ARTERIAL_1_RECT.w,
    yTop: STREET_Y_TOP,
    yBot: STREET_Y_BOTTOM,
    yCenter: (STREET_Y_TOP + STREET_Y_BOTTOM) / 2,
    phaseOffsetSec: 2.0,
    hasS2RightArrow: true,
    hasS3DirectionalArrows: true,
    hasOverheadGantry: true,
    hasPedestrianCountdown: true,
  },
  {
    id: 'int_east_a2',
    label: 'Nowe Miasto × Aleja Wschodnia',
    xCenter: EAST_CITY_ARTERIAL_2_RECT.x + EAST_CITY_ARTERIAL_2_RECT.w / 2,
    xLeft: EAST_CITY_ARTERIAL_2_RECT.x,
    xRight: EAST_CITY_ARTERIAL_2_RECT.x + EAST_CITY_ARTERIAL_2_RECT.w,
    yTop: STREET_Y_TOP,
    yBot: STREET_Y_BOTTOM,
    yCenter: (STREET_Y_TOP + STREET_Y_BOTTOM) / 2,
    phaseOffsetSec: 8.5,
    hasS2RightArrow: true,
    hasS3DirectionalArrows: true,
    hasOverheadGantry: true,
    hasPedestrianCountdown: true,
  },
  // Flat signalized former roundabout junctions (active WORLD_ROUNDABOUTS are NEVER given traffic lights)
  ...FORMER_ROUNDABOUT_JUNCTIONS.filter(
    (jn) => !WORLD_ROUNDABOUTS.some((r) => r.id === jn.id)
  ).map((jn, idx): CityTrafficIntersection => {
    const half = Math.round(jn.outerRadius * 0.78);
    return {
      id: jn.id,
      label: jn.name,
      xCenter: jn.x,
      xLeft: jn.x - half,
      xRight: jn.x + half,
      yTop: jn.y - half,
      yBot: jn.y + half,
      yCenter: jn.y,
      phaseOffsetSec: (idx * 2.7) % 18,
      hasS2RightArrow: true,
      hasS3DirectionalArrows: true,
      hasOverheadGantry: idx % 2 === 0,
      hasPedestrianCountdown: true,
    };
  }),
];

/**
 * Computes exact Polish signal phase for an intersection at a given monotonic clock (seconds).
 * Cycle (18s):
 *   0.0 -  7.2s: EW GREEN (S-3 ↑→←), NS RED (+ S-2 conditional right arrow during 1.0 - 6.8s)
 *   7.2 -  8.6s: EW YELLOW, NS RED
 *   8.6 -  9.4s: EW RED, NS RED+YELLOW (clearance & prep)
 *   9.4 - 16.0s: EW RED (+ S-2 conditional right arrow during 10.2 - 15.6s), NS GREEN (S-3 ↑→←)
 *  16.0 - 17.2s: EW RED, NS YELLOW
 *  17.2 - 18.0s: EW RED+YELLOW, NS RED (clearance & prep)
 */
export function getIntersectionSignalState(
  jn: CityTrafficIntersection,
  nowSec: number
): IntersectionSignalState {
  const t = (((nowSec + jn.phaseOffsetSec) % CYCLE_SEC) + CYCLE_SEC) % CYCLE_SEC;

  if (t < 7.2) {
    return {
      ew: 'green',
      ns: 'red',
      ewS2RightArrow: false,
      nsS2RightArrow: jn.hasS2RightArrow && t >= 1.0 && t <= 6.8,
      ewS3Green: jn.hasS3DirectionalArrows,
      nsS3Green: false,
      cycleSec: t,
    };
  }
  if (t < 8.6) {
    return {
      ew: 'yellow',
      ns: 'red',
      ewS2RightArrow: false,
      nsS2RightArrow: false,
      ewS3Green: false,
      nsS3Green: false,
      cycleSec: t,
    };
  }
  if (t < 9.4) {
    return {
      ew: 'red',
      ns: 'red_yellow',
      ewS2RightArrow: false,
      nsS2RightArrow: false,
      ewS3Green: false,
      nsS3Green: false,
      cycleSec: t,
    };
  }
  if (t < 16.0) {
    return {
      ew: 'red',
      ns: 'green',
      ewS2RightArrow: jn.hasS2RightArrow && t >= 10.2 && t <= 15.6,
      nsS2RightArrow: false,
      ewS3Green: false,
      nsS3Green: jn.hasS3DirectionalArrows,
      cycleSec: t,
    };
  }
  if (t < 17.2) {
    return {
      ew: 'red',
      ns: 'yellow',
      ewS2RightArrow: false,
      nsS2RightArrow: false,
      ewS3Green: false,
      nsS3Green: false,
      cycleSec: t,
    };
  }
  return {
    ew: 'red_yellow',
    ns: 'red',
    ewS2RightArrow: false,
    nsS2RightArrow: false,
    ewS3Green: false,
    nsS3Green: false,
    cycleSec: t,
  };
}

/**
 * Returns the Polish S-5 pedestrian signal state (red / green / blinking green + countdown)
 * for pedestrians crossing the given vehicle direction axis at an intersection.
 */
export function getIntersectionPedestrianSignalState(
  jn: CityTrafficIntersection,
  nowSec: number,
  crossingVehicleAxis: 'ew' | 'ns',
  pushButtonPressedAtSec?: number | null
): PedestrianSignalState {
  const sig = getIntersectionSignalState(jn, nowSec);
  const t = sig.cycleSec;
  const queued =
    typeof pushButtonPressedAtSec === 'number' &&
    nowSec >= pushButtonPressedAtSec &&
    nowSec - pushButtonPressedAtSec < 12;

  if (crossingVehicleAxis === 'ew') {
    // Pedestrians crossing E-W street walk during NS green (9.4..16.0s)
    if (t >= 9.4 && t < 16.0) {
      const rem = Math.max(1, Math.ceil(16.0 - t));
      return {
        color: rem <= 2 ? 'green_blink' : 'green',
        countdownSec: rem,
        pushButtonQueued: false,
      };
    }
    const wait = t < 9.4 ? 9.4 - t : CYCLE_SEC - t + 9.4;
    return {
      color: 'red',
      countdownSec: Math.max(1, Math.ceil(wait)),
      pushButtonQueued: queued,
    };
  }

  // Pedestrians crossing N-S street walk during EW green (0..7.2s)
  if (t >= 0 && t < 7.2) {
    const rem = Math.max(1, Math.ceil(7.2 - t));
    return {
      color: rem <= 2 ? 'green_blink' : 'green',
      countdownSec: rem,
      pushButtonQueued: false,
    };
  }
  const wait = CYCLE_SEC - t;
  return {
    color: 'red',
    countdownSec: Math.max(1, Math.ceil(wait)),
    pushButtonQueued: queued,
  };
}

/**
 * Computes unambiguous, 100% conflict-free per-approach directional signal states
 * (straight, left turn, right turn, conditional S-2 right arrow, pedestrian S-5, and exact P-12 stop bar).
 * Protected split inside each phase ensures opposing straight and left-turn movements NEVER hold green simultaneously.
 */
export function getApproachSignalState(
  jn: CityTrafficIntersection,
  nowSec: number,
  approach: IntersectionApproach,
  pushButtonPressedAtSec?: number | null
): ApproachMovementSignalState {
  const sig = getIntersectionSignalState(jn, nowSec);
  const t = sig.cycleSec;
  const isEw = approach === 'W' || approach === 'E';

  let straight: SignalColor = 'red';
  let left: SignalColor = 'red';
  let right: SignalColor = 'red';
  let s2RightArrow = false;

  if (isEw) {
    if (t < 4.8) {
      straight = 'green';
      right = 'green';
      left = 'red';
    } else if (t < 5.4) {
      straight = 'yellow';
      right = 'green';
      left = 'red_yellow';
    } else if (t < 7.2) {
      straight = 'red';
      right = 'green';
      left = 'green';
    } else if (t < 8.6) {
      straight = 'red';
      right = 'yellow';
      left = 'yellow';
    } else if (t >= 17.2) {
      straight = 'red_yellow';
      right = 'red_yellow';
      left = 'red';
    } else if (t >= 10.2 && t <= 15.6 && jn.hasS2RightArrow) {
      s2RightArrow = true;
    }
  } else {
    if (t >= 8.6 && t < 9.4) {
      straight = 'red_yellow';
      right = 'red_yellow';
      left = 'red';
    } else if (t >= 9.4 && t < 13.8) {
      straight = 'green';
      right = 'green';
      left = 'red';
    } else if (t >= 13.8 && t < 14.4) {
      straight = 'yellow';
      right = 'green';
      left = 'red_yellow';
    } else if (t >= 14.4 && t < 16.0) {
      straight = 'red';
      right = 'green';
      left = 'green';
    } else if (t >= 16.0 && t < 17.2) {
      straight = 'red';
      right = 'yellow';
      left = 'yellow';
    } else if (t >= 1.0 && t <= 6.8 && jn.hasS2RightArrow) {
      s2RightArrow = true;
    }
  }

  const pedestrian = getIntersectionPedestrianSignalState(
    jn,
    nowSec,
    isEw ? 'ns' : 'ew',
    pushButtonPressedAtSec
  );

  const stopBar =
    approach === 'W'
      ? {
          axis: 'ew' as const,
          dir: 1 as const,
          stopCoord: jn.xLeft - 14,
          x1: jn.xLeft - 14,
          y1: jn.yTop + 8,
          x2: jn.xLeft - 14,
          y2: jn.yCenter - 4,
        }
      : approach === 'E'
        ? {
            axis: 'ew' as const,
            dir: -1 as const,
            stopCoord: jn.xRight + 14,
            x1: jn.xRight + 14,
            y1: jn.yCenter + 4,
            x2: jn.xRight + 14,
            y2: jn.yBot - 8,
          }
        : approach === 'N'
          ? {
              axis: 'ns' as const,
              dir: 1 as const,
              stopCoord: jn.yTop - 14,
              x1: jn.xLeft + 8,
              y1: jn.yTop - 14,
              x2: jn.xCenter - 4,
              y2: jn.yTop - 14,
            }
          : {
              axis: 'ns' as const,
              dir: -1 as const,
              stopCoord: jn.yBot + 14,
              x1: jn.xCenter + 4,
              y1: jn.yBot + 14,
              x2: jn.xRight - 8,
              y2: jn.yBot + 14,
            };

  return {
    approach,
    straight,
    left,
    right,
    s2RightArrow,
    pedestrian,
    stopBar,
  };
}

/**
 * Unified registry of Polish mid-block pedestrian crosswalks (signalized + unsignalized classic +
 * smart active LED crossings + yellow-white school crossings) spaced at realistic Polish urban intervals
 * across Main City, Nowe Miasto & Polish villages (intersections already include P-10 crosswalks).
 */
export const POLISH_CROSSWALKS: PolishCrosswalkSpec[] = [
  // 1. Aleja Salonów / Wschodnia / Szpitalna (4 well-spaced mid-block crosswalks, ~1100–1350 px apart)
  {
    id: 'cw_main_zabka',
    label: 'Aktywne przejście LED (Pasaż Żabka)',
    kind: 'unsignalized_smart',
    orientation: 'ns',
    x: 1640 + MC_DX,
    yTop: STREET_Y_TOP,
    yBot: STREET_Y_BOTTOM,
    width: 56,
    phaseOffsetSec: 3.1,
    hasRefugeIsland: true,
    hasSpeedCushions: true,
    hasRadarBeacons: true,
    hasLedStuds: true,
    hasPushButton: false,
  },
  {
    id: 'cw_main_park',
    label: 'Przejście z sygnalizacją S-5 (Park Miejski)',
    kind: 'signalized',
    orientation: 'ns',
    x: 2980 + MC_DX,
    yTop: STREET_Y_TOP,
    yBot: STREET_Y_BOTTOM,
    width: 52,
    phaseOffsetSec: 6.2,
    hasRefugeIsland: false,
    hasSpeedCushions: false,
    hasRadarBeacons: false,
    hasLedStuds: false,
    hasPushButton: true,
  },
  {
    id: 'cw_main_skyline',
    label: 'Przejście D-6 bez sygnalizacji (Skyline Tower)',
    kind: 'unsignalized_classic',
    orientation: 'ns',
    x: 4050 + MC_DX,
    yTop: STREET_Y_TOP,
    yBot: STREET_Y_BOTTOM,
    width: 52,
    phaseOffsetSec: 9.3,
    hasRefugeIsland: false,
    hasSpeedCushions: false,
    hasRadarBeacons: false,
    hasLedStuds: false,
    hasPushButton: false,
  },
  {
    id: 'cw_main_hospital',
    label: 'Przejście z sygnalizacją S-5 (Szpital & KMP)',
    kind: 'signalized',
    orientation: 'ns',
    x: 4920 + MC_DX,
    yTop: STREET_Y_TOP,
    yBot: STREET_Y_BOTTOM,
    width: 52,
    phaseOffsetSec: 12.4,
    hasRefugeIsland: false,
    hasSpeedCushions: false,
    hasRadarBeacons: false,
    hasLedStuds: false,
    hasPushButton: true,
  },

  // 2. Bulwar Południowy (3 well-spaced mid-block crosswalks, ~1700–1940 px apart, clear of tunnel)
  {
    id: 'cw_south_cafe',
    label: 'Przejście D-6 bez sygnalizacji (Bulwar Południowy)',
    kind: 'unsignalized_classic',
    orientation: 'ns',
    x: 1280 + MC_DX,
    yTop: SOUTH_BLVD_Y_TOP,
    yBot: SOUTH_BLVD_Y_BOTTOM,
    width: 48,
    phaseOffsetSec: 4.5,
    hasRefugeIsland: false,
    hasSpeedCushions: false,
    hasRadarBeacons: false,
    hasLedStuds: false,
    hasPushButton: false,
  },
  {
    id: 'cw_south_casino',
    label: 'Aktywne przejście LED (Kasyno & Parking VIP)',
    kind: 'unsignalized_smart',
    orientation: 'ns',
    x: 2980 + MC_DX,
    yTop: SOUTH_BLVD_Y_TOP,
    yBot: SOUTH_BLVD_Y_BOTTOM,
    width: 48,
    phaseOffsetSec: 9.3,
    hasRefugeIsland: true,
    hasSpeedCushions: true,
    hasRadarBeacons: true,
    hasLedStuds: true,
    hasPushButton: false,
  },
  {
    id: 'cw_south_civic',
    label: 'Przejście D-6 bez sygnalizacji (Bulwar Wschodni)',
    kind: 'unsignalized_classic',
    orientation: 'ns',
    x: 4920 + MC_DX,
    yTop: SOUTH_BLVD_Y_TOP,
    yBot: SOUTH_BLVD_Y_BOTTOM,
    width: 48,
    phaseOffsetSec: 14.1,
    hasRefugeIsland: false,
    hasSpeedCushions: false,
    hasRadarBeacons: false,
    hasLedStuds: false,
    hasPushButton: false,
  },

  // 3. Aleja Parkowa & Willowa + Strefa Szkolna (3 well-spaced crossings)
  {
    id: 'cw_farsouth_west',
    label: 'Przejście D-6 bez sygnalizacji (Aleja Parkowa)',
    kind: 'unsignalized_classic',
    orientation: 'ns',
    x: 1640 + MC_DX,
    yTop: FAR_SOUTH_Y_TOP,
    yBot: FAR_SOUTH_Y_BOTTOM,
    width: 48,
    phaseOffsetSec: 2.0,
    hasRefugeIsland: false,
    hasSpeedCushions: false,
    hasRadarBeacons: false,
    hasLedStuds: false,
    hasPushButton: false,
  },
  {
    id: 'cw_farsouth_east',
    label: 'Aktywne przejście LED (Aleja Willowa)',
    kind: 'unsignalized_smart',
    orientation: 'ns',
    x: 3980 + MC_DX,
    yTop: FAR_SOUTH_Y_TOP,
    yBot: FAR_SOUTH_Y_BOTTOM,
    width: 48,
    phaseOffsetSec: 7.8,
    hasRefugeIsland: false,
    hasSpeedCushions: true,
    hasRadarBeacons: true,
    hasLedStuds: true,
    hasPushButton: false,
  },
  {
    id: 'cw_school_gate',
    label: 'Główne Przejście Szkolne „Agatka”',
    kind: 'school',
    orientation: 'ns',
    x: 5950 + MC_DX,
    yTop: FAR_SOUTH_Y_TOP,
    yBot: FAR_SOUTH_Y_BOTTOM,
    width: 62,
    phaseOffsetSec: 1.5,
    hasRefugeIsland: true,
    hasSpeedCushions: true,
    hasRadarBeacons: true,
    hasLedStuds: true,
    hasPushButton: false,
    isSchoolZone: true,
  },

  // 4. Nowe Miasto „Bursztynowe” (realistic spacing across the eastern district)
  {
    id: 'cw_east_amber_1',
    label: 'Przejście z sygnalizacją S-5 (Galeria Amber)',
    kind: 'signalized',
    orientation: 'ns',
    x: EAST_CITY_WEST_X + 1280,
    yTop: STREET_Y_TOP,
    yBot: STREET_Y_BOTTOM,
    width: 56,
    phaseOffsetSec: 3.0,
    hasRefugeIsland: false,
    hasSpeedCushions: false,
    hasRadarBeacons: false,
    hasLedStuds: false,
    hasPushButton: true,
  },
  {
    id: 'cw_east_amber_3',
    label: 'Przejście z sygnalizacją S-5 (Titan Fitness)',
    kind: 'signalized',
    orientation: 'ns',
    x: EAST_CITY_WEST_X + 3580,
    yTop: STREET_Y_TOP,
    yBot: STREET_Y_BOTTOM,
    width: 54,
    phaseOffsetSec: 9.0,
    hasRefugeIsland: false,
    hasSpeedCushions: false,
    hasRadarBeacons: false,
    hasLedStuds: false,
    hasPushButton: true,
  },
  {
    id: 'cw_east_blvd_1',
    label: 'Przejście D-6 (Park Bursztynowy)',
    kind: 'unsignalized_classic',
    orientation: 'ns',
    x: EAST_CITY_WEST_X + 1850,
    yTop: SOUTH_BLVD_Y_TOP,
    yBot: SOUTH_BLVD_Y_BOTTOM,
    width: 50,
    phaseOffsetSec: 0,
    hasRefugeIsland: false,
    hasSpeedCushions: false,
    hasRadarBeacons: false,
    hasLedStuds: false,
    hasPushButton: false,
  },
  {
    id: 'cw_east_mord_1',
    label: 'Aktywne przejście LED (Ośrodek MORD)',
    kind: 'unsignalized_smart',
    orientation: 'ns',
    x: 23940 + MC_DX,
    yTop: FAR_SOUTH_Y_TOP,
    yBot: FAR_SOUTH_Y_BOTTOM,
    width: 54,
    phaseOffsetSec: 0,
    hasRefugeIsland: false,
    hasSpeedCushions: true,
    hasRadarBeacons: true,
    hasLedStuds: true,
    hasPushButton: false,
  },

  // 5. Polish Village Crosswalks (Lipowa, Brzozówka, Słoneczna)
  {
    id: 'cw_village_lipowa',
    label: 'Przejście szkolne D-6 (Wieś Lipowa)',
    kind: 'school',
    orientation: 'ns',
    x: VILLAGE_STREET_RECT.x + 860,
    yTop: VILLAGE_STREET_RECT.y + 8,
    yBot: VILLAGE_STREET_RECT.y + VILLAGE_STREET_RECT.h - 8,
    width: 46,
    phaseOffsetSec: 0,
    hasRefugeIsland: false,
    hasSpeedCushions: true,
    hasRadarBeacons: true,
    hasLedStuds: false,
    hasPushButton: false,
    isSchoolZone: true,
  },
  {
    id: 'cw_village_brzozowka',
    label: 'Aktywne przejście LED (Wieś Brzozówka)',
    kind: 'unsignalized_smart',
    orientation: 'ns',
    x: VILLAGE2_STREET_RECT.x + 980,
    yTop: VILLAGE2_STREET_RECT.y + 8,
    yBot: VILLAGE2_STREET_RECT.y + VILLAGE2_STREET_RECT.h - 8,
    width: 46,
    phaseOffsetSec: 0,
    hasRefugeIsland: false,
    hasSpeedCushions: true,
    hasRadarBeacons: true,
    hasLedStuds: true,
    hasPushButton: false,
  },
  {
    id: 'cw_village_sloneczna',
    label: 'Przejście D-6 (Wieś Słoneczna)',
    kind: 'unsignalized_classic',
    orientation: 'ns',
    x: VILLAGE3_STREET_RECT.x + 1140,
    yTop: VILLAGE3_STREET_RECT.y + 8,
    yBot: VILLAGE3_STREET_RECT.y + VILLAGE3_STREET_RECT.h - 8,
    width: 46,
    phaseOffsetSec: 0,
    hasRefugeIsland: false,
    hasSpeedCushions: false,
    hasRadarBeacons: false,
    hasLedStuds: false,
    hasPushButton: false,
  },

  // 6. North-South Cross-Street Pedestrian Crosswalks (EW orientation across vertical roads)
  {
    id: 'cw_ns_centrum',
    label: 'Przejście D-6 (Przecznica Centrum)',
    kind: 'unsignalized_smart',
    orientation: 'ew',
    x: CROSS_STREET_1_RECT.x + CROSS_STREET_1_RECT.w / 2,
    yTop: (STREET_Y_BOTTOM + SOUTH_BLVD_Y_TOP) / 2 - 24,
    yBot: (STREET_Y_BOTTOM + SOUTH_BLVD_Y_TOP) / 2 + 24,
    width: CROSS_STREET_1_RECT.w - 16,
    phaseOffsetSec: 1.8,
    hasRefugeIsland: false,
    hasSpeedCushions: false,
    hasRadarBeacons: true,
    hasLedStuds: true,
    hasPushButton: false,
  },
  {
    id: 'cw_ns_marina',
    label: 'Przejście z sygnalizacją S-5 (Przecznica Marina)',
    kind: 'signalized',
    orientation: 'ew',
    x: CROSS_STREET_2_RECT.x + CROSS_STREET_2_RECT.w / 2,
    yTop: (SOUTH_BLVD_Y_BOTTOM + FAR_SOUTH_Y_TOP) / 2 - 24,
    yBot: (SOUTH_BLVD_Y_BOTTOM + FAR_SOUTH_Y_TOP) / 2 + 24,
    width: CROSS_STREET_2_RECT.w - 16,
    phaseOffsetSec: 4.5,
    hasRefugeIsland: false,
    hasSpeedCushions: false,
    hasRadarBeacons: false,
    hasLedStuds: false,
    hasPushButton: true,
  },
  {
    id: 'cw_ns_east_art1',
    label: 'Przejście D-6 (Nowe Miasto · Aleja Zachodnia)',
    kind: 'unsignalized_classic',
    orientation: 'ew',
    x: EAST_CITY_ARTERIAL_1_RECT.x + EAST_CITY_ARTERIAL_1_RECT.w / 2,
    yTop: (STREET_Y_BOTTOM + SOUTH_BLVD_Y_TOP) / 2 - 24,
    yBot: (STREET_Y_BOTTOM + SOUTH_BLVD_Y_TOP) / 2 + 24,
    width: EAST_CITY_ARTERIAL_1_RECT.w - 16,
    phaseOffsetSec: 0,
    hasRefugeIsland: false,
    hasSpeedCushions: false,
    hasRadarBeacons: false,
    hasLedStuds: false,
    hasPushButton: false,
  },
];

/**
 * Computes runtime signal state for any mid-block Polish crosswalk.
 * - Signalized crosswalks support real S-1 vehicle phases + S-5 pedestrian green with digital countdown,
 *   plus responsive push-button priority (when pressed, shortens remaining vehicle green to <= 1.8s).
 * - Unsignalized / smart crosswalks have active radar/LED detection flashing when a pedestrian or child approaches.
 */
export function getCrosswalkSignalState(
  cw: PolishCrosswalkSpec,
  nowSec: number,
  pushButtonPressedAtSec?: number | null,
  pedestrianNearby = false
): CrosswalkSignalRuntimeState {
  if (cw.kind !== 'signalized') {
    const pulse = cw.hasRadarBeacons && (pedestrianNearby || Math.sin(nowSec * 4.5 + cw.phaseOffsetSec) > 0.15);
    return {
      vehicleSignal: 'green',
      s3Arrow: false,
      s2RightArrow: false,
      ped: {
        color: 'green',
        countdownSec: 0,
        pushButtonQueued: false,
      },
      activeDetection: Boolean(pulse),
    };
  }

  // Push-button priority override window:
  // 0.0..1.5s after press -> vehicle yellow
  // 1.5..2.0s -> all-red clearance
  // 2.0..9.0s -> pedestrian GREEN (7s) with countdown
  // 9.0..9.8s -> all-red / vehicle red+yellow
  if (typeof pushButtonPressedAtSec === 'number' && nowSec >= pushButtonPressedAtSec) {
    const elapsed = nowSec - pushButtonPressedAtSec;
    if (elapsed < 1.5) {
      return {
        vehicleSignal: 'yellow',
        s3Arrow: false,
        s2RightArrow: false,
        ped: { color: 'red', countdownSec: 2, pushButtonQueued: true },
        activeDetection: true,
      };
    }
    if (elapsed < 2.0) {
      return {
        vehicleSignal: 'red',
        s3Arrow: false,
        s2RightArrow: false,
        ped: { color: 'red', countdownSec: 1, pushButtonQueued: true },
        activeDetection: true,
      };
    }
    if (elapsed < 9.0) {
      const rem = Math.max(1, Math.ceil(9.0 - elapsed));
      return {
        vehicleSignal: 'red',
        s3Arrow: false,
        s2RightArrow: cw.hasRadarBeacons,
        ped: {
          color: rem <= 2 ? 'green_blink' : 'green',
          countdownSec: rem,
          pushButtonQueued: false,
        },
        activeDetection: true,
      };
    }
    if (elapsed < 9.8) {
      return {
        vehicleSignal: 'red_yellow',
        s3Arrow: false,
        s2RightArrow: false,
        ped: { color: 'red', countdownSec: 10, pushButtonQueued: false },
        activeDetection: false,
      };
    }
  }

  // Standard 18s mid-block cycle:
  //  0.0..10.2s: Vehicle GREEN, Ped RED
  // 10.2..11.6s: Vehicle YELLOW, Ped RED
  // 11.6..12.2s: All RED clearance
  // 12.2..17.0s: Vehicle RED, Ped GREEN (with countdown 5..1)
  // 17.0..18.0s: Vehicle RED+YELLOW, Ped RED
  const t = (((nowSec + cw.phaseOffsetSec) % CYCLE_SEC) + CYCLE_SEC) % CYCLE_SEC;
  if (t < 10.2) {
    return {
      vehicleSignal: 'green',
      s3Arrow: false,
      s2RightArrow: false,
      ped: { color: 'red', countdownSec: Math.max(1, Math.ceil(12.2 - t)), pushButtonQueued: false },
      activeDetection: false,
    };
  }
  if (t < 11.6) {
    return {
      vehicleSignal: 'yellow',
      s3Arrow: false,
      s2RightArrow: false,
      ped: { color: 'red', countdownSec: Math.max(1, Math.ceil(12.2 - t)), pushButtonQueued: false },
      activeDetection: false,
    };
  }
  if (t < 12.2) {
    return {
      vehicleSignal: 'red',
      s3Arrow: false,
      s2RightArrow: false,
      ped: { color: 'red', countdownSec: 1, pushButtonQueued: false },
      activeDetection: false,
    };
  }
  if (t < 17.0) {
    const rem = Math.max(1, Math.ceil(17.0 - t));
    return {
      vehicleSignal: 'red',
      s3Arrow: false,
      s2RightArrow: false,
      ped: {
        color: rem <= 2 ? 'green_blink' : 'green',
        countdownSec: rem,
        pushButtonQueued: false,
      },
      activeDetection: true,
    };
  }
  return {
    vehicleSignal: 'red_yellow',
    s3Arrow: false,
    s2RightArrow: false,
    ped: { color: 'red', countdownSec: Math.max(1, Math.ceil(18.0 - t + 12.2)), pushButtonQueued: false },
    activeDetection: false,
  };
}

/**
 * Checks whether a world coordinate lies on ANY Polish crosswalk (intersection approach zebra
 * OR mid-block / school / Nowe Miasto / village crosswalk).
 */
export function isPointOnPolishCrosswalk(
  x: number,
  y: number,
  marginPx = 22
): PolishCrosswalkSpec | null {
  for (const cw of POLISH_CROSSWALKS) {
    if (
      Math.abs(x - cw.x) <= cw.width / 2 + marginPx &&
      y >= cw.yTop - marginPx &&
      y <= cw.yBot + marginPx
    ) {
      return cw;
    }
  }
  return null;
}

/**
 * Finds the nearest signalized crosswalk or signalized intersection push-button
 * within reach of an on-foot player (returns null if outside range).
 */
export function findNearestCrosswalkPushButton(
  x: number,
  y: number,
  maxDistPx = 92
):
  | { kind: 'midblock'; id: string; label: string; crosswalk: PolishCrosswalkSpec; buttonX: number; buttonY: number }
  | { kind: 'intersection'; id: string; label: string; intersection: CityTrafficIntersection; axis: 'ew' | 'ns'; buttonX: number; buttonY: number }
  | null {
  let bestDist = maxDistPx;
  let best:
    | { kind: 'midblock'; id: string; label: string; crosswalk: PolishCrosswalkSpec; buttonX: number; buttonY: number }
    | { kind: 'intersection'; id: string; label: string; intersection: CityTrafficIntersection; axis: 'ew' | 'ns'; buttonX: number; buttonY: number }
    | null = null;

  for (const cw of POLISH_CROSSWALKS) {
    if (!cw.hasPushButton) continue;
    const poles: Array<[number, number]> =
      cw.orientation === 'ew'
        ? [
            [cw.x - cw.width / 2 - 14, cw.yTop - 12],
            [cw.x + cw.width / 2 + 14, cw.yBot + 12],
          ]
        : [
            [cw.x - cw.width / 2 - 14, cw.yTop - 16],
            [cw.x + cw.width / 2 + 14, cw.yBot + 16],
          ];
    for (const [bx, by] of poles) {
      const d = Math.hypot(x - bx, y - by);
      if (d < bestDist) {
        bestDist = d;
        best = {
          kind: 'midblock',
          id: cw.id,
          label: cw.label,
          crosswalk: cw,
          buttonX: bx,
          buttonY: by,
        };
      }
    }
  }

  for (const jn of CITY_TRAFFIC_INTERSECTIONS) {
    const corners: Array<{ bx: number; by: number; axis: 'ew' | 'ns' }> = [
      { bx: jn.xLeft - 18, by: jn.yTop - 18, axis: 'ew' },
      { bx: jn.xRight + 18, by: jn.yTop - 18, axis: 'ns' },
      { bx: jn.xRight + 18, by: jn.yBot + 18, axis: 'ew' },
      { bx: jn.xLeft - 18, by: jn.yBot + 18, axis: 'ns' },
    ];
    for (const c of corners) {
      const d = Math.hypot(x - c.bx, y - c.by);
      if (d < bestDist) {
        bestDist = d;
        best = {
          kind: 'intersection',
          id: `${jn.id}_${c.axis}`,
          label: jn.label,
          intersection: jn,
          axis: c.axis,
          buttonX: c.bx,
          buttonY: c.by,
        };
      }
    }
  }

  return best;
}
