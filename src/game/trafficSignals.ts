import {
  CROSS_STREET_1_RECT,
  CROSS_STREET_2_RECT,
  CROSS_STREET_3_RECT,
  EAST_CITY_ARTERIAL_1_RECT,
  EAST_CITY_ARTERIAL_2_RECT,
  FAR_SOUTH_Y_BOTTOM,
  FAR_SOUTH_Y_TOP,
  FORMER_ROUNDABOUT_JUNCTIONS,
  SOUTH_BLVD_Y_BOTTOM,
  SOUTH_BLVD_Y_TOP,
  STREET_Y_BOTTOM,
  STREET_Y_TOP,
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
  },
  // All 15 former roundabouts converted into full Polish signalized intersections
  ...FORMER_ROUNDABOUT_JUNCTIONS.map((jn, idx): CityTrafficIntersection => {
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
