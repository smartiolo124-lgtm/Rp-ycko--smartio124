import {
  ACTIVE_TRAFFIC_CORRIDORS,
  ActiveTrafficCorridor,
  CROSS_STREET_1_RECT,
  CROSS_STREET_2_RECT,
  CROSS_STREET_3_RECT,
  DK50_RECT,
  DK92_RECT,
  EAST_CITY_ARTERIAL_1_RECT,
  EAST_CITY_ARTERIAL_2_RECT,
  EAST_CITY_ARTERIAL_3_RECT,
  EAST_CITY_WEST_RING_RECT,
  EAST_SIDE_STREET_RECT,
  FAR_SOUTH_Y_BOTTOM,
  FAR_SOUTH_Y_TOP,
  INDUSTRIAL_AVE_RECT,
  MC_DX,
  MC_DY,
  PRISON_ACCESS_ROAD_RECT,
  S7_X_LEFT,
  S7_X_RIGHT,
  S8_X_LEFT,
  S8_Y_BOTTOM,
  S8_Y_TOP,
  SOUTH_BLVD_Y_BOTTOM,
  SOUTH_BLVD_Y_TOP,
  STREET_Y_BOTTOM,
  STREET_Y_TOP,
  TrafficRoadId,
  VILLAGE2_FEEDER_RECT,
  VILLAGE2_STREET_RECT,
  VILLAGE3_STREET_RECT,
  VILLAGE_FEEDER_RECT,
  VILLAGE_STREET_RECT,
  WEST_RING_RECT,
  WEST_SIDE_STREET_RECT,
  WORLD_ROUNDABOUTS,
  WorldRoundaboutSpec,
} from './liveWorld';
import { CITY_TRAFFIC_INTERSECTIONS } from './trafficSignals';
import { projectPointOntoSegment } from './roadGeometryCurves';

export type IntersectionTopologyKind =
  | 'four_way_signalized'
  | 't_junction'
  | 'y_junction'
  | 'skewed_junction'
  | 'rounded_curb'
  | 'channelized_island'
  | 'roundabout'
  | 'unsignalized_priority'
  | 'grade_separated_ramp';

export interface RoadJunctionTopology {
  id: string;
  label: string;
  kind: IntersectionTopologyKind;
  x: number;
  y: number;
  halfW: number;
  halfH: number;
  cornerRadiusPx: number;
  hasTrafficSignals: boolean;
  hasChannelizingIsland?: boolean;
  skewAngleDeg?: number;
  priorityAxis?: 'ew' | 'ns' | 'none';
  roundaboutSpec?: WorldRoundaboutSpec;
  arms: Array<'W' | 'E' | 'N' | 'S' | 'NW' | 'NE' | 'SW' | 'SE'>;
}

export interface RoadControlledApproach {
  id: string;
  junctionId: string;
  label: string;
  signKind: 'stop_b20' | 'yield_a7' | 'priority_d1';
  corridorRoadId?: TrafficRoadId;
  axis: 'ew' | 'ns';
  /** Travel direction along axis: ew (+1 = East, -1 = West), ns (+1 = South, -1 = North) */
  dir: 1 | -1;
  /** World coordinate of the P-12 / P-13 stop/yield bar */
  stopX: number;
  stopY: number;
  /** Scalar coordinate along travel axis where stop bar sits */
  stopBarCoord: number;
  /** Perpendicular corridor bounds where this approach applies */
  perpMin: number;
  perpMax: number;
}

export const CORRIDOR_BY_ID: ReadonlyMap<string, ActiveTrafficCorridor> = new Map(
  ACTIVE_TRAFFIC_CORRIDORS.map((c) => [c.roadId, c])
);

const MAIN_CENTER_Y = (STREET_Y_TOP + STREET_Y_BOTTOM) / 2;
const BLVD_CENTER_Y = (SOUTH_BLVD_Y_TOP + SOUTH_BLVD_Y_BOTTOM) / 2;
const PARK_CENTER_Y = (FAR_SOUTH_Y_TOP + FAR_SOUTH_Y_BOTTOM) / 2;
const IND_CENTER_Y = INDUSTRIAL_AVE_RECT.y + INDUSTRIAL_AVE_RECT.h / 2;
const S8_CENTER_Y = (S8_Y_TOP + S8_Y_BOTTOM) / 2;
const VIL_CENTER_Y = VILLAGE_STREET_RECT.y + VILLAGE_STREET_RECT.h / 2;
const VIL2_CENTER_Y = VILLAGE2_STREET_RECT.y + VILLAGE2_STREET_RECT.h / 2;
const VIL3_CENTER_Y = VILLAGE3_STREET_RECT.y + VILLAGE3_STREET_RECT.h / 2;

/**
 * Unified topological registry combining signalized city intersections, genuine operational
 * roundabouts, T-junctions, Y/skewed junctions, channelized islands, and grade-separated interchanges.
 */
export const ROAD_JUNCTION_TOPOLOGIES: RoadJunctionTopology[] = [
  // 1. Operational Roundabouts (Ronda C-12 + A-7)
  ...WORLD_ROUNDABOUTS.map(
    (rbt): RoadJunctionTopology => ({
      id: rbt.id,
      label: rbt.name,
      kind: 'roundabout',
      x: rbt.x,
      y: rbt.y,
      halfW: rbt.outerRadius,
      halfH: rbt.outerRadius,
      cornerRadiusPx: rbt.outerRadius,
      hasTrafficSignals: false,
      priorityAxis: 'none',
      roundaboutSpec: rbt,
      arms: ['W', 'E', 'N', 'S'],
    })
  ),

  // 2. Signalized Urban Intersections (with rounded curbs & channelized splitter aprons)
  ...CITY_TRAFFIC_INTERSECTIONS.map((jn): RoadJunctionTopology => {
    const isChannelized = jn.id === 'int_main_c2' || jn.id === 'int_east_a1';
    return {
      id: jn.id,
      label: jn.label,
      kind: isChannelized ? 'channelized_island' : 'four_way_signalized',
      x: jn.xCenter,
      y: jn.yCenter,
      halfW: (jn.xRight - jn.xLeft) / 2,
      halfH: (jn.yBot - jn.yTop) / 2,
      cornerRadiusPx: 26,
      hasTrafficSignals: true,
      hasChannelizingIsland: isChannelized,
      priorityAxis: 'ew',
      arms: ['W', 'E', 'N', 'S'],
    };
  }),

  // 3. T-Junctions (Skrzyżowania typu T — bez sygnalizacji, D-1 / B-20 / A-7)
  {
    id: 't_main_west_ring',
    label: 'Aleja Główna × Obwodnica Zachodnia',
    kind: 't_junction',
    x: WEST_RING_RECT.x + WEST_RING_RECT.w / 2,
    y: MAIN_CENTER_Y,
    halfW: 54,
    halfH: 76,
    cornerRadiusPx: 28,
    hasTrafficSignals: false,
    priorityAxis: 'ew',
    arms: ['E', 'S'],
  },
  {
    id: 't_blvd_west_ring',
    label: 'Bulwar Południowy × Obwodnica Zachodnia',
    kind: 't_junction',
    x: WEST_RING_RECT.x + WEST_RING_RECT.w / 2,
    y: BLVD_CENTER_Y,
    halfW: 54,
    halfH: 64,
    cornerRadiusPx: 24,
    hasTrafficSignals: false,
    priorityAxis: 'ns',
    arms: ['E', 'N', 'S'],
  },
  {
    id: 't_park_west_ring',
    label: 'Aleja Parkowa × Obwodnica Zachodnia',
    kind: 't_junction',
    x: WEST_RING_RECT.x + WEST_RING_RECT.w / 2,
    y: PARK_CENTER_Y,
    halfW: 54,
    halfH: 64,
    cornerRadiusPx: 24,
    hasTrafficSignals: false,
    priorityAxis: 'ns',
    arms: ['E', 'N', 'S'],
  },
  {
    id: 't_blvd_west_side',
    label: 'Bulwar Południowy × Ulica Zachodnia',
    kind: 'unsignalized_priority',
    x: WEST_SIDE_STREET_RECT.x + WEST_SIDE_STREET_RECT.w / 2,
    y: BLVD_CENTER_Y,
    halfW: 48,
    halfH: 62,
    cornerRadiusPx: 22,
    hasTrafficSignals: false,
    priorityAxis: 'ew',
    arms: ['W', 'E', 'S'],
  },
  {
    id: 't_main_east_side',
    label: 'Aleja Szpitalna × Ulica Wschodnia',
    kind: 't_junction',
    x: EAST_SIDE_STREET_RECT.x + EAST_SIDE_STREET_RECT.w / 2,
    y: MAIN_CENTER_Y,
    halfW: 48,
    halfH: 76,
    cornerRadiusPx: 24,
    hasTrafficSignals: false,
    priorityAxis: 'ew',
    arms: ['W', 'E', 'S'],
  },
  {
    id: 't_park_c3',
    label: 'Aleja Willowa × Przecznica Wschodnia',
    kind: 'unsignalized_priority',
    x: CROSS_STREET_3_RECT.x + CROSS_STREET_3_RECT.w / 2,
    y: PARK_CENTER_Y,
    halfW: 58,
    halfH: 62,
    cornerRadiusPx: 26,
    hasTrafficSignals: false,
    priorityAxis: 'ew',
    arms: ['W', 'E', 'N', 'S'],
  },
  {
    id: 't_s8_lipowa',
    label: 'S8 × Dojazd do Wsi Lipowa',
    kind: 't_junction',
    x: VILLAGE_FEEDER_RECT.x + VILLAGE_FEEDER_RECT.w / 2,
    y: S8_CENTER_Y,
    halfW: 64,
    halfH: 88,
    cornerRadiusPx: 30,
    hasTrafficSignals: false,
    priorityAxis: 'ew',
    arms: ['W', 'E', 'N'],
  },
  {
    id: 't_s8_brzozowka',
    label: 'S8 × Dojazd do Wsi Brzozówka',
    kind: 't_junction',
    x: VILLAGE2_FEEDER_RECT.x + VILLAGE2_FEEDER_RECT.w / 2,
    y: S8_CENTER_Y,
    halfW: 64,
    halfH: 88,
    cornerRadiusPx: 30,
    hasTrafficSignals: false,
    priorityAxis: 'ew',
    arms: ['W', 'E', 'N'],
  },
  {
    id: 't_vil3_dk50',
    label: 'DK-50 × Wieś Słoneczna',
    kind: 't_junction',
    x: DK50_RECT.x + DK50_RECT.w / 2,
    y: VIL3_CENTER_Y,
    halfW: 58,
    halfH: 52,
    cornerRadiusPx: 22,
    hasTrafficSignals: false,
    priorityAxis: 'ns',
    arms: ['E', 'N', 'S'],
  },
  {
    id: 't_ec_vil3',
    label: 'Aleja Zachodnia × Wieś Słoneczna',
    kind: 't_junction',
    x: EAST_CITY_ARTERIAL_1_RECT.x + EAST_CITY_ARTERIAL_1_RECT.w / 2,
    y: VIL3_CENTER_Y,
    halfW: 62,
    halfH: 52,
    cornerRadiusPx: 24,
    hasTrafficSignals: false,
    priorityAxis: 'ns',
    arms: ['W', 'N', 'S'],
  },
  {
    id: 't_dk92_lipowa',
    label: 'DK-92 × Wieś Lipowa / Brzozówka',
    kind: 'unsignalized_priority',
    x: DK92_RECT.x + DK92_RECT.w / 2,
    y: VIL_CENTER_Y,
    halfW: 58,
    halfH: 52,
    cornerRadiusPx: 22,
    hasTrafficSignals: false,
    priorityAxis: 'ns',
    arms: ['W', 'E', 'N', 'S'],
  },
  {
    id: 't_dk50_brzozowka',
    label: 'DK-50 × Wieś Brzozówka',
    kind: 't_junction',
    x: DK50_RECT.x + DK50_RECT.w / 2,
    y: VIL2_CENTER_Y,
    halfW: 58,
    halfH: 52,
    cornerRadiusPx: 22,
    hasTrafficSignals: false,
    priorityAxis: 'ns',
    arms: ['W', 'N', 'S'],
  },
  {
    id: 't_dw400_prison',
    label: 'DW-400 × Dojazd do Zakładu Karnego',
    kind: 't_junction',
    x: PRISON_ACCESS_ROAD_RECT.x + PRISON_ACCESS_ROAD_RECT.w / 2,
    y: 31800,
    halfW: 64,
    halfH: 60,
    cornerRadiusPx: 26,
    hasTrafficSignals: false,
    priorityAxis: 'ew',
    arms: ['W', 'E', 'N'],
  },
  {
    id: 't_ind_s5',
    label: 'Aleja Przemysłowa × Łącznik S5',
    kind: 't_junction',
    x: CROSS_STREET_3_RECT.x + CROSS_STREET_3_RECT.w / 2,
    y: IND_CENTER_Y,
    halfW: 64,
    halfH: 62,
    cornerRadiusPx: 28,
    hasTrafficSignals: false,
    priorityAxis: 'ns',
    arms: ['W', 'N', 'S'],
  },

  // 4. Skewed & Y-Junctions (Skrzyżowania skośne i typu Y)
  {
    id: 'y_s8_east_entry',
    label: 'Rozjazd S8 / Nowe Miasto',
    kind: 'y_junction',
    x: S8_X_LEFT + 700,
    y: S8_CENTER_Y,
    halfW: 96,
    halfH: 88,
    cornerRadiusPx: 36,
    hasTrafficSignals: false,
    hasChannelizingIsland: true,
    skewAngleDeg: 28,
    priorityAxis: 'ew',
    arms: ['W', 'E', 'SE'],
  },
  {
    id: 'skew_dw544_bend1',
    label: 'Węzeł skośny DW-544 Północ',
    kind: 'skewed_junction',
    x: 32360,
    y: 8360,
    halfW: 78,
    halfH: 78,
    cornerRadiusPx: 42,
    hasTrafficSignals: false,
    skewAngleDeg: 34,
    priorityAxis: 'ew',
    arms: ['W', 'N', 'S'],
  },
  {
    id: 'skew_s8_west_corner',
    label: 'Łuk S8 Zachód (Górskie)',
    kind: 'skewed_junction',
    x: 18580,
    y: 25060,
    halfW: 84,
    halfH: 84,
    cornerRadiusPx: 48,
    hasTrafficSignals: false,
    skewAngleDeg: 40,
    priorityAxis: 'ew',
    arms: ['E', 'S'],
  },
  {
    id: 'y_dk28_tatra',
    label: 'Rozwidlenie Tatrzańskie DK-28 (Y)',
    kind: 'y_junction',
    x: 40980,
    y: 40700,
    halfW: 88,
    halfH: 72,
    cornerRadiusPx: 38,
    hasTrafficSignals: false,
    hasChannelizingIsland: true,
    skewAngleDeg: 32,
    priorityAxis: 'ew',
    arms: ['W', 'E', 'SE'],
  },

  // 5. Grade-Separated Interchanges (Węzły zjazdowe / wjazdowe S7 / S8 / A2 / S11 / S17)
  {
    id: 'ramp_s7_s8',
    label: 'Węzeł S7 × S8',
    kind: 'grade_separated_ramp',
    x: (S7_X_LEFT + S7_X_RIGHT) / 2,
    y: S8_CENTER_Y,
    halfW: 112,
    halfH: 108,
    cornerRadiusPx: 38,
    hasTrafficSignals: false,
    hasChannelizingIsland: true,
    priorityAxis: 'ew',
    arms: ['W', 'E', 'N', 'S'],
  },
];

/**
 * Controlled minor-road STOP (B-20) and YIELD (A-7) approaches plus Priority (D-1) markers.
 * IMPORTANT RULE:
 *   `stop_b20` applies ONLY to a driver approaching along the exact matching `(axis, dir)` minor street!
 *   Drivers travelling on the priority main road NEVER receive a STOP warning.
 */
export const ROAD_CONTROLLED_APPROACHES: RoadControlledApproach[] = [
  // 1. Ulica Zachodnia (NS) -> STOP B-20 before Bulwar Południowy (EW priority D-1)
  {
    id: 'stop_west_side_nb_blvd',
    junctionId: 't_blvd_west_side',
    label: 'Bulwar Południowy (Ulica Zachodnia)',
    signKind: 'stop_b20',
    corridorRoadId: 'south_blvd', // minor feeder enters south_blvd at x=MC_DX+555
    axis: 'ns',
    dir: -1,
    stopX: WEST_SIDE_STREET_RECT.x + WEST_SIDE_STREET_RECT.w / 2,
    stopY: SOUTH_BLVD_Y_BOTTOM + 14,
    stopBarCoord: SOUTH_BLVD_Y_BOTTOM + 14,
    perpMin: WEST_SIDE_STREET_RECT.x - 14,
    perpMax: WEST_SIDE_STREET_RECT.x + WEST_SIDE_STREET_RECT.w + 14,
  },
  // 2. Ulica Wschodnia (NS) -> STOP B-20 northbound onto Aleja Szpitalna (EW priority)
  {
    id: 'stop_east_side_nb_main',
    junctionId: 't_main_east_side',
    label: 'Aleja Szpitalna (Ulica Wschodnia)',
    signKind: 'stop_b20',
    axis: 'ns',
    dir: -1,
    stopX: EAST_SIDE_STREET_RECT.x + EAST_SIDE_STREET_RECT.w / 2,
    stopY: STREET_Y_BOTTOM + 14,
    stopBarCoord: STREET_Y_BOTTOM + 14,
    perpMin: EAST_SIDE_STREET_RECT.x - 14,
    perpMax: EAST_SIDE_STREET_RECT.x + EAST_SIDE_STREET_RECT.w + 14,
  },
  // 3. Aleja Przemysłowa (EW eastbound) -> STOP B-20 before Przecznica Wschodnia / Łącznik S5 (NS)
  {
    id: 'stop_ind_ave_eb_s5',
    junctionId: 't_ind_s5',
    label: 'Łącznik S5 (Aleja Przemysłowa)',
    signKind: 'stop_b20',
    corridorRoadId: 'industrial_ave',
    axis: 'ew',
    dir: 1,
    stopX: CROSS_STREET_3_RECT.x - 14,
    stopY: IND_CENTER_Y + 26,
    stopBarCoord: CROSS_STREET_3_RECT.x - 14,
    perpMin: INDUSTRIAL_AVE_RECT.y - 12,
    perpMax: INDUSTRIAL_AVE_RECT.y + INDUSTRIAL_AVE_RECT.h + 12,
  },
  // 4. Wieś Słoneczna (EW westbound) -> STOP B-20 before DK-50 (NS priority)
  {
    id: 'stop_vil3_wb_dk50',
    junctionId: 't_vil3_dk50',
    label: 'DK-50 (Wieś Słoneczna)',
    signKind: 'stop_b20',
    corridorRoadId: 'village3',
    axis: 'ew',
    dir: -1,
    stopX: DK50_RECT.x + DK50_RECT.w + 16,
    stopY: VIL3_CENTER_Y - 22,
    stopBarCoord: DK50_RECT.x + DK50_RECT.w + 16,
    perpMin: VILLAGE3_STREET_RECT.y - 12,
    perpMax: VILLAGE3_STREET_RECT.y + VILLAGE3_STREET_RECT.h + 12,
  },
  // 5. Wieś Słoneczna (EW eastbound) -> STOP B-20 before Nowe Miasto Aleja Zachodnia (NS priority)
  {
    id: 'stop_vil3_eb_ecart1',
    junctionId: 't_ec_vil3',
    label: 'Nowe Miasto · Aleja Zachodnia (Wieś Słoneczna)',
    signKind: 'stop_b20',
    corridorRoadId: 'village3',
    axis: 'ew',
    dir: 1,
    stopX: EAST_CITY_ARTERIAL_1_RECT.x - 16,
    stopY: VIL3_CENTER_Y + 22,
    stopBarCoord: EAST_CITY_ARTERIAL_1_RECT.x - 16,
    perpMin: VILLAGE3_STREET_RECT.y - 12,
    perpMax: VILLAGE3_STREET_RECT.y + VILLAGE3_STREET_RECT.h + 12,
  },
  // 6. Droga dojazdowa do Zakładu Karnego (NS northbound) -> STOP B-20 before DW-400 (EW priority)
  {
    id: 'stop_prison_nb_dw400',
    junctionId: 't_dw400_prison',
    label: 'DW-400 (Wyjazd z Zakładu Karnego)',
    signKind: 'stop_b20',
    axis: 'ns',
    dir: -1,
    stopX: PRISON_ACCESS_ROAD_RECT.x + PRISON_ACCESS_ROAD_RECT.w / 2,
    stopY: 31874,
    stopBarCoord: 31874,
    perpMin: PRISON_ACCESS_ROAD_RECT.x - 14,
    perpMax: PRISON_ACCESS_ROAD_RECT.x + PRISON_ACCESS_ROAD_RECT.w + 14,
  },
  // 7. Przecznica Wschodnia (NS northbound) -> STOP B-20 at Aleja Willowa (EW)
  {
    id: 'stop_c3_nb_park',
    junctionId: 't_park_c3',
    label: 'Aleja Willowa (Przecznica Wschodnia)',
    signKind: 'stop_b20',
    axis: 'ns',
    dir: -1,
    stopX: CROSS_STREET_3_RECT.x + CROSS_STREET_3_RECT.w * 0.72,
    stopY: FAR_SOUTH_Y_BOTTOM + 14,
    stopBarCoord: FAR_SOUTH_Y_BOTTOM + 14,
    perpMin: CROSS_STREET_3_RECT.x - 14,
    perpMax: CROSS_STREET_3_RECT.x + CROSS_STREET_3_RECT.w + 14,
  },
  // 8. Przecznica Wschodnia (NS southbound) -> STOP B-20 at Aleja Willowa (EW)
  {
    id: 'stop_c3_sb_park',
    junctionId: 't_park_c3',
    label: 'Aleja Willowa (Przecznica Wschodnia)',
    signKind: 'stop_b20',
    axis: 'ns',
    dir: 1,
    stopX: CROSS_STREET_3_RECT.x + CROSS_STREET_3_RECT.w * 0.28,
    stopY: FAR_SOUTH_Y_TOP - 14,
    stopBarCoord: FAR_SOUTH_Y_TOP - 14,
    perpMin: CROSS_STREET_3_RECT.x - 14,
    perpMax: CROSS_STREET_3_RECT.x + CROSS_STREET_3_RECT.w + 14,
  },
  // Yield (A-7) approaches onto roundabouts (every roundabout entry yields to circulating traffic)
  ...WORLD_ROUNDABOUTS.flatMap((rbt): RoadControlledApproach[] => [
    {
      id: `yield_rbt_${rbt.id}_w`,
      junctionId: rbt.id,
      label: rbt.name,
      signKind: 'yield_a7',
      axis: 'ew',
      dir: 1,
      stopX: rbt.x - rbt.outerRadius - 10,
      stopY: rbt.y + 34,
      stopBarCoord: rbt.x - rbt.outerRadius - 10,
      perpMin: rbt.y - 68,
      perpMax: rbt.y + 68,
    },
    {
      id: `yield_rbt_${rbt.id}_e`,
      junctionId: rbt.id,
      label: rbt.name,
      signKind: 'yield_a7',
      axis: 'ew',
      dir: -1,
      stopX: rbt.x + rbt.outerRadius + 10,
      stopY: rbt.y - 34,
      stopBarCoord: rbt.x + rbt.outerRadius + 10,
      perpMin: rbt.y - 68,
      perpMax: rbt.y + 68,
    },
    {
      id: `yield_rbt_${rbt.id}_n`,
      junctionId: rbt.id,
      label: rbt.name,
      signKind: 'yield_a7',
      axis: 'ns',
      dir: 1,
      stopX: rbt.x - 34,
      stopY: rbt.y - rbt.outerRadius - 10,
      stopBarCoord: rbt.y - rbt.outerRadius - 10,
      perpMin: rbt.x - 68,
      perpMax: rbt.x + 68,
    },
    {
      id: `yield_rbt_${rbt.id}_s`,
      junctionId: rbt.id,
      label: rbt.name,
      signKind: 'yield_a7',
      axis: 'ns',
      dir: -1,
      stopX: rbt.x + 34,
      stopY: rbt.y + rbt.outerRadius + 10,
      stopBarCoord: rbt.y + rbt.outerRadius + 10,
      perpMin: rbt.x - 68,
      perpMax: rbt.x + 68,
    },
  ]),
];

export interface OutgoingTurnCandidate {
  turnKind: 'straight' | 'left' | 'right' | 'roundabout';
  targetRoadId: TrafficRoadId;
  targetAxis: 'ew' | 'ns';
  targetLane: 0 | 1;
  entryPoint: { x: number; y: number };
  exitPoint: { x: number; y: number };
  exitLaneCoord: number;
}

/**
 * Finds valid connected perpendicular or roundabout exit corridors at a junction `(jx, jy)`
 * for an AI vehicle travelling along `(roadId, axis, lane)`.
 */
export function findConnectedOutgoingTurns(
  roadId: TrafficRoadId,
  axis: 'ew' | 'ns',
  lane: 0 | 1,
  jx: number,
  jy: number,
  isRoundabout = false
): OutgoingTurnCandidate[] {
  const dir = lane === 0 ? -1 : 1;
  const perpAxis: 'ew' | 'ns' = axis === 'ew' ? 'ns' : 'ew';
  const out: OutgoingTurnCandidate[] = [];

  const curCorridor = CORRIDOR_BY_ID.get(roadId);
  if (curCorridor) {
    // Straight continuation if current corridor extends past the junction center
    const curScalar = axis === 'ew' ? jx : jy;
    const canContinueStraight =
      dir === 1 ? curScalar + 140 < curCorridor.max : curScalar - 140 > curCorridor.min;
    if (canContinueStraight) {
      const targetList = lane === 0 ? curCorridor.lane0Coords : curCorridor.lane1Coords;
      const laneCoord = targetList[0] ?? (axis === 'ew' ? jy : jx);
      out.push({
        turnKind: isRoundabout ? 'roundabout' : 'straight',
        targetRoadId: roadId,
        targetAxis: axis,
        targetLane: lane,
        entryPoint: axis === 'ew' ? { x: jx - dir * 105, y: laneCoord } : { x: laneCoord, y: jy - dir * 105 },
        exitPoint: axis === 'ew' ? { x: jx + dir * 115, y: laneCoord } : { x: laneCoord, y: jy + dir * 115 },
        exitLaneCoord: laneCoord,
      });
    }
  }

  // Find intersecting perpendicular corridors near (jx, jy)
  const crossScalar = axis === 'ew' ? jx : jy;
  const alongCrossAxis = axis === 'ew' ? jy : jx;

  for (const cand of ACTIVE_TRAFFIC_CORRIDORS) {
    if (cand.axis !== perpAxis) continue;
    if (alongCrossAxis < cand.min - 115 || alongCrossAxis > cand.max + 115) continue;

    // Check if cand's lane center lies within 95px of crossScalar
    const allLaneCoords = [...cand.lane0Coords, ...cand.lane1Coords];
    const centerCoord =
      allLaneCoords.reduce((sum, v) => sum + v, 0) / Math.max(1, allLaneCoords.length);
    if (Math.abs(centerCoord - crossScalar) > 95) continue;

    // Determine which outgoing direction(s) (targetLane 0 or 1) actually have drivable road past (jx, jy)
    const testTurn = (targetLane: 0 | 1) => {
      const tDir = targetLane === 0 ? -1 : 1;
      const hasArm = tDir === 1 ? alongCrossAxis + 120 < cand.max : alongCrossAxis - 120 > cand.min;
      if (!hasArm) return;

      const laneList = targetLane === 0 ? cand.lane0Coords : cand.lane1Coords;
      const laneCoord = laneList[0];
      if (typeof laneCoord !== 'number') return;

      // Cross product of incoming velocity and outgoing velocity in Y-down screen space:
      // incoming vector: axis==='ew' ? (dir, 0) : (0, dir)
      // outgoing vector: perpAxis==='ew' ? (tDir, 0) : (0, tDir)
      const inX = axis === 'ew' ? dir : 0;
      const inY = axis === 'ew' ? 0 : dir;
      const outX = perpAxis === 'ew' ? tDir : 0;
      const outY = perpAxis === 'ew' ? 0 : tDir;
      const crossZ = inX * outY - inY * outX;
      // In Y-down canvas: positive crossZ = turning RIGHT; negative crossZ = turning LEFT
      const turnKind: 'left' | 'right' = crossZ > 0 ? 'right' : 'left';

      const curLaneCoords = curCorridor
        ? lane === 0
          ? curCorridor.lane0Coords
          : curCorridor.lane1Coords
        : [axis === 'ew' ? jy : jx];
      const curLaneCoord = curLaneCoords[0] ?? (axis === 'ew' ? jy : jx);

      out.push({
        turnKind: isRoundabout ? 'roundabout' : turnKind,
        targetRoadId: cand.roadId as TrafficRoadId,
        targetAxis: perpAxis,
        targetLane,
        entryPoint:
          axis === 'ew'
            ? { x: jx - dir * 105, y: curLaneCoord }
            : { x: curLaneCoord, y: jy - dir * 105 },
        exitPoint:
          perpAxis === 'ew'
            ? { x: jx + tDir * 115, y: laneCoord }
            : { x: laneCoord, y: jy + tDir * 115 },
        exitLaneCoord: laneCoord,
      });
    };

    testTurn(0);
    testTurn(1);
  }

  return out;
}

/**
 * Matches a world position (and optional travel heading) to the closest road corridor.
 */
export function findNearestTrafficCorridorForPose(
  x: number,
  y: number,
  angleRad?: number
): { corridor: ActiveTrafficCorridor; distPx: number } | null {
  let best: { corridor: ActiveTrafficCorridor; distPx: number } | null = null;
  const hx = typeof angleRad === 'number' ? Math.cos(angleRad) : 0;
  const hy = typeof angleRad === 'number' ? Math.sin(angleRad) : 0;
  const hasHeading = typeof angleRad === 'number';

  for (const c of ACTIVE_TRAFFIC_CORRIDORS) {
    const laneCoords = [...c.lane0Coords, ...c.lane1Coords];
    const minL = Math.min(...laneCoords);
    const maxL = Math.max(...laneCoords);
    const avgL = (minL + maxL) / 2;

    const seg =
      c.axis === 'ew'
        ? projectPointOntoSegment(x, y, c.min, avgL, c.max, avgL)
        : projectPointOntoSegment(x, y, avgL, c.min, avgL, c.max);

    const perpDist =
      c.axis === 'ew'
        ? Math.max(0, Math.abs(y - avgL) - (maxL - minL) * 0.5 - 32)
        : Math.max(0, Math.abs(x - avgL) - (maxL - minL) * 0.5 - 32);

    if (seg.dist > 140 && perpDist > 110) continue;

    let penalty = seg.dist;
    if (hasHeading) {
      const axisAlign = c.axis === 'ew' ? Math.abs(hx) : Math.abs(hy);
      if (axisAlign < 0.45) penalty += 140;
    }

    if (!best || penalty < best.distPx) {
      best = { corridor: c, distPx: penalty };
    }
  }
  return best;
}
