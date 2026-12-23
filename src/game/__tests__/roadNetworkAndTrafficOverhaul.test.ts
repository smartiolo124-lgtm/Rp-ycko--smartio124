import { describe, expect, it } from 'vitest';
import {
  A2_Y_TOP,
  buildRoadDrivePath,
  getPedestrianRoadBarrierSpeedMultiplier,
  isPointCrossingRoadBarrier,
  isPointOnDrivableRoadOrLot,
  LivePedestrianNpc,
  LiveTrafficCar,
  MC_DX,
  MC_DY,
  ROAD_BARRIER_CROSSING_SPEED_MULT,
  S7_X_LEFT,
  S8_Y_TOP,
  WORLD_ROUNDABOUTS,
} from '../liveWorld';
import {
  CITY_TRAFFIC_INTERSECTIONS,
  getApproachSignalState,
  POLISH_CROSSWALKS,
} from '../trafficSignals';
import {
  CORRIDOR_BY_ID,
  ROAD_CONTROLLED_APPROACHES,
  ROAD_JUNCTION_TOPOLOGIES,
} from '../roadTopology';
import {
  metersToDrivingPx,
  normalizeAngleRad,
} from '../roadGeometryCurves';
import {
  computePhysicsApproachTargetSpeedPx,
  computePhysicsStoppingDistancePx,
  evaluateAiCrosswalkHazard,
  evaluateAiStopSignControl,
  getTrafficVehicleBrakingProfile,
  isTrafficLightRedForMovement,
  maybePlanAiTurnAtJunction,
  shouldAiYieldForTurnConflict,
  stepAiTurnPlanMotion,
  stepAmbientPedestrianCrosswalk,
} from '../roadTrafficAi';
import {
  detectAheadRoadHazards,
  evaluatePlayerStopSignCompliance,
  PlayerStopComplianceState,
} from '../roadHazardDetection';

function makeTestCar(overrides: Partial<LiveTrafficCar>): LiveTrafficCar {
  return {
    id: 'test_car_1',
    roadId: 'main',
    axis: 'ew',
    lane: 1,
    x: 0,
    y: 0,
    speed: 180,
    maxSpeed: 200,
    braking: false,
    length: 44,
    width: 22,
    paintHex: '#2563eb',
    carClass: 'sedan',
    vehicleKind: 'car',
    ...overrides,
  };
}

describe('Kompleksowa naprawa i modernizacja systemu dróg, skrzyżowań, sygnalizacji i ruchu AI (16 scenariuszy)', () => {
  // 1. Zwykłe skrzyżowanie 4-wlotowe
  it('Scenariusz 1: Zwykłe skrzyżowanie 4-wlotowe ma spójną geometrię bez luk i płynną kontynuację toru', () => {
    const mainJn = CITY_TRAFFIC_INTERSECTIONS[0];
    expect(mainJn).toBeDefined();
    expect(isPointOnDrivableRoadOrLot(mainJn.xCenter, mainJn.yCenter)).toBe(true);
    expect(isPointOnDrivableRoadOrLot(mainJn.xLeft - 40, mainJn.yCenter)).toBe(true);
    expect(isPointOnDrivableRoadOrLot(mainJn.xRight + 40, mainJn.yCenter)).toBe(true);
    expect(isPointOnDrivableRoadOrLot(mainJn.xCenter, mainJn.yTop - 40)).toBe(true);
    expect(isPointOnDrivableRoadOrLot(mainJn.xCenter, mainJn.yBot + 40)).toBe(true);

    const top = ROAD_JUNCTION_TOPOLOGIES.find((t) => t.id === mainJn.id);
    expect(top?.kind).toBe('four_way_signalized');
    expect(top?.arms).toEqual(['W', 'E', 'N', 'S']);
  });

  // 2. Skrzyżowanie T
  it('Scenariusz 2: Skrzyżowanie typu T wykrywa brak jazdy na wprost i planuje płynny zakręt bez wyjazdu poza jezdnię', () => {
    const westRing = CORRIDOR_BY_ID.get('west_ring')!;
    const mainCor = CORRIDOR_BY_ID.get('main')!;
    // Northbound car on west_ring approaching top T-junction end with main street
    const car = makeTestCar({
      roadId: 'west_ring',
      axis: 'ns',
      lane: 0, // northbound (-1)
      x: westRing.lane0Coords[0],
      y: westRing.min + 110,
    });
    const plan = maybePlanAiTurnAtJunction(car, { forcedTurnKind: 'right' });
    expect(plan).not.toBeNull();
    expect(plan?.targetRoadId).toBe('main');
    expect(plan?.turnKind).toBe('right');
    expect(plan?.waypoints.length).toBeGreaterThan(3);

    // Every curved waypoint stays near drivable road surfaces
    for (const wp of plan!.waypoints) {
      expect(isPointOnDrivableRoadOrLot(wp.x, wp.y, 16)).toBe(true);
    }
    expect(Math.abs(plan!.waypoints[plan!.waypoints.length - 1].y - mainCor.lane1Coords[0])).toBeLessThan(8);
  });

  // 3. Skrzyżowanie skośne / Y
  it('Scenariusz 3: Skrzyżowania skośne, Y, wyspy kanalizujące oraz węzły zjazdowe są zdefiniowane i przejezdne', () => {
    const kinds = new Set(ROAD_JUNCTION_TOPOLOGIES.map((t) => t.kind));
    expect(kinds.has('y_junction')).toBe(true);
    expect(kinds.has('skewed_junction')).toBe(true);
    expect(kinds.has('channelized_island')).toBe(true);
    expect(kinds.has('grade_separated_ramp')).toBe(true);
    expect(kinds.has('t_junction')).toBe(true);
    expect(kinds.has('roundabout')).toBe(true);

    const skewed = ROAD_JUNCTION_TOPOLOGIES.filter((t) => t.kind === 'skewed_junction' || t.kind === 'y_junction');
    expect(skewed.length).toBeGreaterThanOrEqual(4);
    for (const sk of skewed) {
      expect((sk.skewAngleDeg ?? 0) > 15).toBe(true);
    }
  });

  // 4. Skręt w lewo
  it('Scenariusz 4: Skręt w lewo tworzy łukową trajektorię, włącza lewy kierunkowskaz i ustępuje pojazdom z naprzeciwka', () => {
    const blvdCor = CORRIDOR_BY_ID.get('south_blvd')!;
    const southC1 = CITY_TRAFFIC_INTERSECTIONS.find((j) => j.id === 'int_south_c1')!;
    const car = makeTestCar({
      id: 'left_turner',
      roadId: 'south_blvd',
      axis: 'ew',
      lane: 1, // eastbound -> target northbound (-Y) onto cross_1 is a LEFT turn
      x: southC1.xCenter - 120,
      y: blvdCor.lane1Coords[0],
    });
    const plan = maybePlanAiTurnAtJunction(car, { forcedTurnKind: 'left' });
    expect(plan).not.toBeNull();
    expect(plan?.turnKind).toBe('left');
    expect(plan?.targetAxis).toBe('ns');
    car.turnPlan = plan;

    // Step closer to center to verify yield against oncoming westbound vehicle
    car.x = southC1.xCenter - 55;
    const oncoming = makeTestCar({
      id: 'oncoming_wb',
      roadId: 'south_blvd',
      axis: 'ew',
      lane: 0, // westbound (-1)
      x: southC1.xCenter + 85,
      y: blvdCor.lane0Coords[0],
      speed: 170,
    });
    expect(shouldAiYieldForTurnConflict(car, [car, oncoming])).toBe(true);

    // Once oncoming clears, left turn steps cleanly and activates left blinker
    oncoming.x = southC1.xCenter - 260;
    expect(shouldAiYieldForTurnConflict(car, [car, oncoming])).toBe(false);
    const active = stepAiTurnPlanMotion(car, 0.05);
    expect(active).toBe(true);
    expect(car.blinkerDir).toBe('left');
  });

  // 5. Skręt w prawo
  it('Scenariusz 5: Skręt w prawo podąża po łuku krawężnika i sygnalizuje prawym kierunkowskazem', () => {
    const mainCor = CORRIDOR_BY_ID.get('main')!;
    const c1 = CITY_TRAFFIC_INTERSECTIONS[0];
    const car = makeTestCar({
      id: 'right_turner',
      roadId: 'main',
      axis: 'ew',
      lane: 1, // eastbound -> southbound (+Y) is a RIGHT turn
      x: c1.xCenter - 120,
      y: mainCor.lane1Coords[0],
    });
    const plan = maybePlanAiTurnAtJunction(car, { forcedTurnKind: 'right' });
    expect(plan).not.toBeNull();
    expect(plan?.turnKind).toBe('right');
    car.turnPlan = plan;

    const firstWp = plan!.waypoints[0];
    const lastWp = plan!.waypoints[plan!.waypoints.length - 1];
    expect(lastWp.y).toBeGreaterThan(firstWp.y);

    stepAiTurnPlanMotion(car, 0.05);
    expect(car.blinkerDir).toBe('right');
  });

  // 6. Przejazd przez rondo
  it('Scenariusz 6: Przejazd przez rondo prowadzi przeciwnie do wskazówek zegara poza wyspą centralną i ustępuje pierwszeństwa (A-7/C-12)', () => {
    expect(WORLD_ROUNDABOUTS.length).toBeGreaterThanOrEqual(5);
    const rbt = WORLD_ROUNDABOUTS[0];
    const s8 = CORRIDOR_BY_ID.get('s8')!;

    // Central raised island is blocked, while circulatory ring is drivable
    expect(isPointOnDrivableRoadOrLot(rbt.x, rbt.y)).toBe(false);
    expect(isPointOnDrivableRoadOrLot(rbt.x, rbt.y + (rbt.islandRadius + rbt.outerRadius) * 0.5)).toBe(true);

    const approachCar = makeTestCar({
      id: 'rbt_entry',
      roadId: 's8',
      axis: 'ew',
      lane: 1, // eastbound
      x: rbt.x - rbt.outerRadius - 24,
      y: s8.lane1Coords[0],
    });
    const plan = maybePlanAiTurnAtJunction(approachCar, { forcedTurnKind: 'straight' });
    expect(plan).not.toBeNull();
    expect(plan?.turnKind).toBe('roundabout');
    approachCar.turnPlan = plan;

    // All waypoints along roundabout ring must stay outside central islandRadius!
    for (const wp of plan!.waypoints) {
      const distCenter = Math.hypot(wp.x - rbt.x, wp.y - rbt.y);
      if (distCenter < rbt.outerRadius + 10) {
        expect(distCenter).toBeGreaterThan(rbt.islandRadius + 12);
      }
    }

    // Circulating car inside ring approaching West entry from North-West quadrant triggers A-7 yield
    const incomingCw = makeTestCar({
      id: 'rbt_circ_nw',
      x: rbt.x - 52,
      y: rbt.y - 68,
      speed: 110,
    });
    expect(shouldAiYieldForTurnConflict(approachCar, [approachCar, incomingCw])).toBe(true);
    expect(shouldAiYieldForTurnConflict(approachCar, [approachCar])).toBe(false);

    // Also verify GPS buildRoadDrivePath routes through roundabouts cleanly around the central island
    const gpsPath = buildRoadDrivePath({ x: rbt.x - 400, y: rbt.y }, { x: rbt.x + 400, y: rbt.y });
    expect(gpsPath.length).toBeGreaterThan(4);
    for (const pt of gpsPath) {
      expect(Math.hypot(pt.x - rbt.x, pt.y - rbt.y)).toBeGreaterThan(rbt.islandRadius);
    }
  });

  // 7. Skrzyżowanie ze światłami + brak świateł na rondach
  it('Scenariusz 7: Skrzyżowania sygnalizowane mają aktywne fazy świetlne, a ronda nie mają sygnalizacji świetlnej', () => {
    const roundaboutIds = new Set(WORLD_ROUNDABOUTS.map((r) => r.id));
    for (const jn of CITY_TRAFFIC_INTERSECTIONS) {
      expect(roundaboutIds.has(jn.id)).toBe(false);
    }
    const jn = CITY_TRAFFIC_INTERSECTIONS[0];
    const sigW = getApproachSignalState(jn, 2.0, 'W');
    expect(sigW.straight).toBe('green');
    expect(sigW.left).toBe('red'); // split lead-lag protection during through phase
  });

  // 8. Poprawne przypisanie sygnalizatorów do kierunków (zero kolizyjnych faz zielonych!)
  it('Scenariusz 8: Sygnalizacja kierunkowa nigdy nie włącza kolizyjnych świateł zielonych jednocześnie w całym cyklu 18s', () => {
    const jn = CITY_TRAFFIC_INTERSECTIONS[0];
    for (let t = 0; t < 18.0; t += 0.1) {
      const w = getApproachSignalState(jn, t, 'W');
      const e = getApproachSignalState(jn, t, 'E');
      const n = getApproachSignalState(jn, t, 'N');
      const s = getApproachSignalState(jn, t, 'S');

      const ewStraightGreen = w.straight === 'green' || e.straight === 'green';
      const nsStraightGreen = n.straight === 'green' || s.straight === 'green';
      const ewLeftGreen = w.left === 'green' || e.left === 'green';
      const nsLeftGreen = n.left === 'green' || s.left === 'green';

      // Crossing axes NEVER green simultaneously
      expect(ewStraightGreen && nsStraightGreen).toBe(false);
      expect(ewLeftGreen && nsStraightGreen).toBe(false);
      expect(nsLeftGreen && ewStraightGreen).toBe(false);
      // Left turn NEVER green against opposite straight oncoming flow
      expect(w.left === 'green' && e.straight === 'green').toBe(false);
      expect(n.left === 'green' && s.straight === 'green').toBe(false);
    }
  });

  // 9. Zatrzymanie AI przed czerwonym światłem
  it('Scenariusz 9: Pojazd AI rozpoznaje czerwone światło kierunkowe dla swojego pasa i zatrzymuje się przed linią P-12', () => {
    const jn = CITY_TRAFFIC_INTERSECTIONS[0];
    // At t = 12.0s (cycle offset 0), EW straight & left are RED; NS straight is GREEN
    expect(
      isTrafficLightRedForMovement({
        jn,
        nowSec: 12.0,
        approach: 'W',
        intendedTurn: 'straight',
        distToStopPx: 80,
        speedPxPerSec: 160,
      })
    ).toBe(true);

    expect(
      isTrafficLightRedForMovement({
        jn,
        nowSec: 12.0,
        approach: 'N',
        intendedTurn: 'straight',
        distToStopPx: 80,
        speedPxPerSec: 160,
      })
    ).toBe(false);
  });

  // 10. Płynne hamowanie AI przy 50 km/h (brak nagłego zatrzymywania)
  it('Scenariusz 10: Płynne hamowanie AI przy 50 km/h (200 px/s) zaczyna zwalniać >150px przed przeszkodą i skaluje drogę do masy pojazdu', () => {
    const speed50Kmh = 200;
    const carStop = computePhysicsStoppingDistancePx(speed50Kmh, 'car');
    const truckStop = computePhysicsStoppingDistancePx(speed50Kmh, 'semi_truck');
    const motoStop = computePhysicsStoppingDistancePx(speed50Kmh, 'motorcycle');

    expect(truckStop).toBeGreaterThan(carStop);
    expect(carStop).toBeGreaterThan(motoStop);
    expect(getTrafficVehicleBrakingProfile('semi_truck').comfortDecelPxPerSec2).toBeLessThan(
      getTrafficVehicleBrakingProfile('car').comfortDecelPxPerSec2
    );

    const farApproach = computePhysicsApproachTargetSpeedPx({
      distToStopPx: 145,
      currentSpeedPx: speed50Kmh,
      maxSpeedPx: speed50Kmh,
      vehicleKind: 'car',
    });
    const midApproach = computePhysicsApproachTargetSpeedPx({
      distToStopPx: 75,
      currentSpeedPx: speed50Kmh,
      maxSpeedPx: speed50Kmh,
      vehicleKind: 'car',
    });
    const nearStop = computePhysicsApproachTargetSpeedPx({
      distToStopPx: 14,
      currentSpeedPx: 30,
      maxSpeedPx: speed50Kmh,
      vehicleKind: 'car',
    });

    // Smooth monotonic speed reduction curve rather than binary snap at 112px
    expect(farApproach.targetSpeedPx).toBeGreaterThan(midApproach.targetSpeedPx);
    expect(midApproach.targetSpeedPx).toBeGreaterThan(nearStop.targetSpeedPx);
    expect(nearStop.targetSpeedPx).toBe(0);
  });

  // 11. Zatrzymanie przed linią STOP (AI + gracz)
  it('Scenariusz 11: Znak STOP (B-20) zmusza AI do pełnego zatrzymania oraz weryfikuje zatrzymanie lub wykroczenie gracza', () => {
    const stopApp = ROAD_CONTROLLED_APPROACHES.find((a) => a.signKind === 'stop_b20')!;
    const aiCar = makeTestCar({
      id: 'ai_stop_tester',
      axis: stopApp.axis,
      lane: stopApp.dir === -1 ? 0 : 1,
      x: stopApp.axis === 'ew' ? stopApp.stopX - stopApp.dir * 55 : stopApp.stopX,
      y: stopApp.axis === 'ns' ? stopApp.stopY - stopApp.dir * 55 : stopApp.stopY,
      speed: 140,
      maxSpeed: 180,
    });
    const approachEval = evaluateAiStopSignControl(aiCar, 0.05);
    expect(approachEval.stopApproachId).toBe(stopApp.id);
    expect(approachEval.targetSpeedPx).toBeLessThan(aiCar.maxSpeed);

    // At the stop line at 0 speed -> holds cleanly before clearing
    aiCar.x = stopApp.axis === 'ew' ? stopApp.stopX - stopApp.dir * 12 : stopApp.stopX;
    aiCar.y = stopApp.axis === 'ns' ? stopApp.stopY - stopApp.dir * 12 : stopApp.stopY;
    aiCar.speed = 0;
    const holdEval = evaluateAiStopSignControl(aiCar, 0.25);
    expect(holdEval.holdingAtStop).toBe(true);
    expect(holdEval.targetSpeedPx).toBe(0);

    // Finish hold (>1.05s) -> clears STOP cleanly
    evaluateAiStopSignControl(aiCar, 1.0);
    const clearedEval = evaluateAiStopSignControl(aiCar, 0.05);
    expect(clearedEval.holdingAtStop).toBe(false);

    // Player running STOP bar without stopping triggers violation
    const compState: PlayerStopComplianceState = { satisfiedIds: {}, violatedCooldowns: {} };
    const travelAngle =
      stopApp.axis === 'ew' ? (stopApp.dir === 1 ? 0 : Math.PI) : stopApp.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    const viol = evaluatePlayerStopSignCompliance({
      x: stopApp.axis === 'ew' ? stopApp.stopX + stopApp.dir * 36 : stopApp.stopX,
      y: stopApp.axis === 'ns' ? stopApp.stopY + stopApp.dir * 36 : stopApp.stopY,
      angle: travelAngle,
      speedKmh: 38,
      nowMs: 50000,
      state: compState,
    });
    expect(viol.violatedApproach?.id).toBe(stopApp.id);
  });

  // 12. Ostrzeżenie STOP 150 m i odliczanie (oraz BRAK STOP na drodze z pierwszeństwem!)
  it('Scenariusz 12: Ostrzeżenie B-20 STOP pojawia się ok. 150 m wcześniej na drodze podporządkowanej i NIGDY na drodze z pierwszeństwem', () => {
    const stopApp = ROAD_CONTROLLED_APPROACHES.find((a) => a.id === 'stop_ind_ave_eb_s5')!;
    const dist150Px = metersToDrivingPx(150);
    const h150 = detectAheadRoadHazards({
      x: stopApp.stopBarCoord - dist150Px,
      y: stopApp.stopY,
      angle: 0,
    });
    expect(h150.stopWarning).not.toBeNull();
    expect(h150.stopWarning?.displayDistanceM).toBe(150);

    const h100 = detectAheadRoadHazards({ x: stopApp.stopBarCoord - metersToDrivingPx(100), y: stopApp.stopY, angle: 0 });
    const h50 = detectAheadRoadHazards({ x: stopApp.stopBarCoord - metersToDrivingPx(50), y: stopApp.stopY, angle: 0 });
    const h20 = detectAheadRoadHazards({ x: stopApp.stopBarCoord - metersToDrivingPx(20), y: stopApp.stopY, angle: 0 });
    expect(h100.stopWarning?.displayDistanceM).toBe(100);
    expect(h50.stopWarning?.displayDistanceM).toBe(50);
    expect(h20.stopWarning?.displayDistanceM).toBe(20);

    // Priority road (Bulwar Południowy EW eastbound passing Ulica Zachodnia) MUST NOT get STOP warning!
    const blvdCor = CORRIDOR_BY_ID.get('south_blvd')!;
    const onPriorityRoad = detectAheadRoadHazards({
      x: blvdCor.min + 120,
      y: blvdCor.lane1Coords[0],
      angle: 0,
    });
    expect(onPriorityRoad.stopWarning).toBeNull();
  });

  // 13. Ostrzeżenie przed przejściem dla pieszych 150 m oraz skrzyżowaniem / rondem
  it('Scenariusz 13: Ostrzeżenie przed przejściem (D-6) oraz skrzyżowaniem / rondem wyświetla się 150 m przed obiektem', () => {
    const cw = POLISH_CROSSWALKS.find((c) => c.orientation === 'ns')!;
    const hCw = detectAheadRoadHazards({
      x: cw.x - cw.width / 2 - metersToDrivingPx(148),
      y: (cw.yTop + cw.yBot) / 2,
      angle: 0,
    });
    expect(hCw.crosswalkWarning).not.toBeNull();
    expect(hCw.crosswalkWarning?.displayDistanceM).toBe(150);

    const rbt = WORLD_ROUNDABOUTS[0];
    const hRbt = detectAheadRoadHazards({
      x: rbt.x - rbt.outerRadius * 0.45 - metersToDrivingPx(146),
      y: rbt.y + 20,
      angle: 0,
    });
    expect(hRbt.intersectionWarning?.warningTitle).toBe('RONDO');
    expect(hRbt.intersectionWarning?.displayDistanceM).toBe(150);
  });

  // 14. Reakcja AI na pieszego na przejściu (EW & NS)
  it('Scenariusz 14: AI płynnie ustępuje pieszym NPC oraz graczowi na przejściach na drogach poziomych i pionowych', () => {
    const ewCw = POLISH_CROSSWALKS.find((c) => c.orientation === 'ns')!;
    const nsCw = POLISH_CROSSWALKS.find((c) => c.orientation === 'ew')!;

    const npcPedOnEw: LivePedestrianNpc = {
      id: 'ped_cw_test_1',
      kind: 'citizen',
      archetypeId: 'sketchy_borrower',
      name: 'Pieszy Test',
      subtitle: 'Przechodzień',
      x: ewCw.x,
      y: (ewCw.yTop + ewCw.yBot) / 2,
      baseY: ewCw.yBot + 16,
      direction: 1,
      speedPxPerSec: 36,
      shirtHex: '#38bdf8',
      headHex: '#f1c27d',
      accentHex: '#1e293b',
      speechLines: [],
      currentSpeech: null,
      speechTimerSec: 0,
      erraticPhase: 0,
      interacted: false,
    };

    const evalEw = evaluateAiCrosswalkHazard({
      x: ewCw.x - ewCw.width / 2 - 90,
      y: (ewCw.yTop + ewCw.yBot) / 2,
      axis: 'ew',
      dir: 1,
      currentSpeedPx: 180,
      maxSpeedPx: 190,
      nowSec: 1.0,
      pushButtons: {},
      pedestrians: [npcPedOnEw],
    });
    expect(evalEw.mustYield).toBe(true);
    expect(evalEw.reason).toBe('npc_pedestrian');
    expect(evalEw.targetSpeedPx).toBeLessThan(180);

    const npcPedOnNs: LivePedestrianNpc = {
      ...npcPedOnEw,
      id: 'ped_cw_test_2',
      x: nsCw.x,
      y: (nsCw.yTop + nsCw.yBot) / 2,
    };
    const evalNs = evaluateAiCrosswalkHazard({
      x: nsCw.x,
      y: nsCw.yTop - 95,
      axis: 'ns',
      dir: 1,
      currentSpeedPx: 180,
      maxSpeedPx: 190,
      nowSec: 1.0,
      pushButtons: {},
      pedestrians: [npcPedOnNs],
    });
    expect(evalNs.mustYield).toBe(true);
    expect(evalNs.reason).toBe('npc_pedestrian');

    // Verify NPC pedestrian actually advances across crosswalk when stepped
    const crossingNpc: LivePedestrianNpc = {
      ...npcPedOnEw,
      x: ewCw.x,
      y: ewCw.yTop - 16,
      baseY: ewCw.yTop - 16,
      crosswalkState: {
        crosswalkId: ewCw.id,
        phase: 'crossing',
        targetX: ewCw.x,
        targetY: ewCw.yBot + 16,
        resumeY: ewCw.yBot + 16,
        cooldownSec: 0,
      },
    };
    const yBefore = crossingNpc.y;
    const moved = stepAmbientPedestrianCrosswalk(crossingNpc, 2.0, {}, 0.5);
    expect(moved).toBe(true);
    expect(crossingNpc.y).toBeGreaterThan(yBefore + 10);
  });

  // 15. Poprawne strzałki i dynamiczne odległości + automatyczne wygaszanie po minięciu
  it('Scenariusz 15: Ostrzeżenia pokazują właściwe strzałki kierunkowe z GPS i znikają natychmiast po minięciu punktu', () => {
    const jn = CITY_TRAFFIC_INTERSECTIONS[0];
    const farPastWps = [{ x: jn.xCenter, y: jn.yTop - 400 }]; // left turn north from eastbound approach
    const before = detectAheadRoadHazards({
      x: jn.xLeft - 140,
      y: jn.yCenter + 24,
      angle: 0,
      activeGpsWaypoints: farPastWps,
    });
    expect(before.intersectionWarning?.warningTitle).toBe('SKRZYŻOWANIE ZE ŚWIATŁAMI');
    expect(before.intersectionWarning?.arrowDirection).toBe('left');

    const passed = detectAheadRoadHazards({
      x: jn.xRight + 60,
      y: jn.yCenter + 24,
      angle: 0,
      activeGpsWaypoints: farPastWps,
    });
    expect(passed.intersectionWarning?.id).not.toBe(jn.id);
  });

  // 16. Brak teleportowania i przeskoków pojazdów na skrzyżowaniach
  it('Scenariusz 16: Pełny przejazd pojazdu AI przez skrzyżowanie (łuk zakrętu i wjazd w drogę docelową) ma płynną prędkość bez teleportacji', () => {
    const mainCor = CORRIDOR_BY_ID.get('main')!;
    const c1 = CITY_TRAFFIC_INTERSECTIONS[0];
    const car = makeTestCar({
      id: 'smooth_no_teleport',
      roadId: 'main',
      axis: 'ew',
      lane: 1,
      x: c1.xCenter - 125,
      y: mainCor.lane1Coords[0],
      speed: 120,
      maxSpeed: 120,
    });
    car.turnPlan = maybePlanAiTurnAtJunction(car, { forcedTurnKind: 'right' });
    expect(car.turnPlan).not.toBeNull();

    const dt = 1 / 60;
    let prevX = car.x;
    let prevY = car.y;
    let prevAngle = 0;
    let maxStepDist = 0;
    let maxAngleDelta = 0;
    let frames = 0;

    while (car.turnPlan && frames < 600) {
      stepAiTurnPlanMotion(car, dt);
      const stepDist = Math.hypot(car.x - prevX, car.y - prevY);
      maxStepDist = Math.max(maxStepDist, stepDist);
      const curAngle = car.visualAngle ?? prevAngle;
      const dAng = Math.abs(normalizeAngleRad(curAngle - prevAngle));
      maxAngleDelta = Math.max(maxAngleDelta, dAng);
      prevX = car.x;
      prevY = car.y;
      prevAngle = curAngle;
      frames++;
    }

    expect(car.turnPlan).toBeNull();
    expect(car.axis).toBe('ns');
    expect(car.lane).toBe(1);
    // Max displacement in a single 60fps tick must never exceed speed * dt (+ floating tolerance)
    expect(maxStepDist).toBeLessThanOrEqual(car.speed * dt + 0.05);
    expect(maxAngleDelta).toBeLessThan(0.28);
  });

  // 17. Spowolnienie postaci podczas przekraczania barier drogowych
  it('Scenariusz 17: Przekraczanie barier drogowych (A2, S8, S7) wyraźnie zwalnia postać, a przejścia i ulice miejskie zachowują pełną prędkość', () => {
    // Central median barrier & outer guardrails on A2 slow the character down
    expect(isPointCrossingRoadBarrier(MC_DX + 2000, A2_Y_TOP + 160)).toBe(true);
    expect(getPedestrianRoadBarrierSpeedMultiplier(MC_DX + 2000, A2_Y_TOP + 160)).toBe(
      ROAD_BARRIER_CROSSING_SPEED_MULT
    );
    expect(ROAD_BARRIER_CROSSING_SPEED_MULT).toBeLessThan(0.5);

    // Expressway S8 central median and S7 central median also slow crossing
    expect(isPointCrossingRoadBarrier(MC_DX + 10000, S8_Y_TOP + 120)).toBe(true);
    expect(getPedestrianRoadBarrierSpeedMultiplier(MC_DX + 10000, S8_Y_TOP + 120)).toBeLessThan(1);
    expect(isPointCrossingRoadBarrier(S7_X_LEFT + 140, MC_DY + 800)).toBe(true);

    // Interchange openings, roundabouts, and normal city sidewalks/lanes stay at 1.0x speed
    const rbt = WORLD_ROUNDABOUTS[0];
    expect(isPointCrossingRoadBarrier(rbt.x, rbt.y + 80)).toBe(false);
    expect(getPedestrianRoadBarrierSpeedMultiplier(rbt.x, rbt.y + 80)).toBe(1);

    const c1 = CITY_TRAFFIC_INTERSECTIONS[0];
    expect(isPointCrossingRoadBarrier(c1.xCenter, c1.yCenter)).toBe(false);
    expect(getPedestrianRoadBarrierSpeedMultiplier(c1.xCenter, c1.yCenter)).toBe(1);
  });
});
