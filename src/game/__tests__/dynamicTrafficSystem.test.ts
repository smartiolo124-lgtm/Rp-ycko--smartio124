import { describe, expect, it } from 'vitest';
import {
  TRAFFIC_SPAWN_RADIUS_KM,
  TRAFFIC_SPAWN_RADIUS_PX,
  computeSmoothTrafficFollowTarget,
  computeTrafficVehicleLightingState,
  getActiveCorridorsWithinRadius,
  getTimeOfDayTrafficProfile,
} from '../dynamicTrafficSystem';
import {
  ACTIVE_TRAFFIC_CORRIDORS,
  DE_DX,
  NORTH_DY,
  SK_D1_CENTER_Y,
  getTrafficDensityForTime,
  seedInitialTrafficNearPlayer,
  spawnTrafficCar,
} from '../liveWorld';

describe('Dynamic 20 km radius & day/night traffic system', () => {
  it('sets the spawn radius to exactly 20 km (6000 world px)', () => {
    expect(TRAFFIC_SPAWN_RADIUS_KM).toBe(20);
    expect(TRAFFIC_SPAWN_RADIUS_PX).toBe(6000);
  });

  it('orders traffic intensity authentically across day, rush hours, evening, and night', () => {
    const deepNight = getTimeOfDayTrafficProfile(2 * 60); // 02:00
    const lateNight = getTimeOfDayTrafficProfile(23 * 60); // 23:00
    const dawn = getTimeOfDayTrafficProfile(5 * 60 + 30); // 05:30
    const daytime = getTimeOfDayTrafficProfile(12 * 60); // 12:00
    const morningRush = getTimeOfDayTrafficProfile(8 * 60); // 08:00
    const afternoonRush = getTimeOfDayTrafficProfile(17 * 60); // 17:00
    const evening = getTimeOfDayTrafficProfile(20 * 60); // 20:00

    expect(deepNight.isNightQuiet).toBe(true);
    expect(lateNight.isNightQuiet).toBe(true);
    expect(daytime.isNightQuiet).toBe(false);

    expect(deepNight.densityFactor).toBeLessThan(lateNight.densityFactor);
    expect(lateNight.densityFactor).toBeLessThan(dawn.densityFactor);
    expect(dawn.densityFactor).toBeLessThan(daytime.densityFactor);
    expect(evening.densityFactor).toBeLessThan(daytime.densityFactor);
    expect(daytime.densityFactor).toBeLessThan(morningRush.densityFactor);
    expect(afternoonRush.densityFactor).toBeGreaterThanOrEqual(morningRush.densityFactor);
  });

  it('scales maxCars and spawnIntervalSec by both time of day and road category', () => {
    const nightA2 = getTrafficDensityForTime(2 * 60, 32000, 22080);
    const dayA2 = getTrafficDensityForTime(12 * 60, 32000, 22080);
    const rushA2 = getTrafficDensityForTime(8 * 60, 32000, 22080);
    const dayVillage = getTrafficDensityForTime(12 * 60, -7000 + DE_DX, 16200);

    expect(nightA2.maxCars).toBeLessThan(dayA2.maxCars);
    expect(dayA2.maxCars).toBeLessThanOrEqual(rushA2.maxCars);
    expect(nightA2.spawnIntervalSec).toBeGreaterThan(dayA2.spawnIntervalSec);
    expect(dayVillage.maxCars).toBeLessThan(dayA2.maxCars);
  });

  it('finds active corridors within 20 km in Poland, Germany (Berlin), and Slovakia (Bratysława)', () => {
    const berlin = getActiveCorridorsWithinRadius(ACTIVE_TRAFFIC_CORRIDORS, -3800 + DE_DX, 22080);
    expect(berlin.some((c) => c.corridor.country === 'DE')).toBe(true);

    const bratyslawa = getActiveCorridorsWithinRadius(ACTIVE_TRAFFIC_CORRIDORS, 38000, SK_D1_CENTER_Y);
    expect(bratyslawa.some((c) => c.corridor.country === 'SK')).toBe(true);

    const coast = getActiveCorridorsWithinRadius(ACTIVE_TRAFFIC_CORRIDORS, 38000, 6120 + NORTH_DY);
    expect(coast.some((c) => c.corridor.roadId === 'coast_dw214_s')).toBe(true);

    const mountains = getActiveCorridorsWithinRadius(ACTIVE_TRAFFIC_CORRIDORS, 38000, 40700);
    expect(mountains.some((c) => c.corridor.roadId === 'dk28_mtn')).toBe(true);

    const warszawa = getActiveCorridorsWithinRadius(ACTIVE_TRAFFIC_CORRIDORS, 30000, 19000);
    expect(warszawa.some((c) => c.corridor.roadId === 'main')).toBe(true);
  });

  it('spawns cars strictly within 20 km with smooth initial animation and headlight state', () => {
    const spots: Array<{ label: string; x: number; y: number }> = [
      { label: 'Warszawa', x: 30000, y: 19000 },
      { label: 'Berlin', x: -3800 + DE_DX, y: 21500 },
      { label: 'Bratysława', x: 38000, y: SK_D1_CENTER_Y - 500 },
      { label: 'Bałtyk DW-214', x: 38000, y: 6120 + NORTH_DY },
      { label: 'Góry DK-28', x: 38000, y: 40700 },
    ];

    for (const spot of spots) {
      let spawnedCount = 0;
      for (let i = 0; i < 12; i++) {
        const car = spawnTrafficCar((i % 2) as 0 | 1, [], undefined, spot.x, spot.y);
        if (car) {
          spawnedCount++;
          const dist = Math.hypot(car.x - spot.x, car.y - spot.y);
          expect(dist, `${spot.label} car distance ${dist}px`).toBeLessThanOrEqual(TRAFFIC_SPAWN_RADIUS_PX + 1);
          expect(car.visualAlpha).toBeGreaterThan(0);
          expect(car.visualAlpha).toBeLessThan(0.5);
          expect(car.despawning).toBe(false);
          expect(typeof car.visualAngle).toBe('number');
          expect(car.headlightSeed).toBeGreaterThanOrEqual(0);
          expect(car.headlightSeed).toBeLessThanOrEqual(1);
        }
      }
      expect(spawnedCount, `expected traffic spawns near ${spot.label}`).toBeGreaterThan(0);
    }
  });

  it('seeds significantly more traffic near the player during daytime rush hour than deep night', () => {
    const nightCars = seedInitialTrafficNearPlayer(-3800 + DE_DX, 22080, 2 * 60, [], 0.6);
    const rushCars = seedInitialTrafficNearPlayer(-3800 + DE_DX, 22080, 8 * 60, [], 0.6);

    expect(nightCars.length).toBeGreaterThan(0);
    expect(rushCars.length).toBeGreaterThan(nightCars.length * 2);
    for (const c of [...nightCars, ...rushCars]) {
      expect(Math.hypot(c.x - (-3800 + DE_DX), c.y - 22080)).toBeLessThanOrEqual(TRAFFIC_SPAWN_RADIUS_PX + 1);
    }
  });

  it('smoothly transitions headlights, DRL, high-beams, and taillights by time of day and surroundings', () => {
    const noon = computeTrafficVehicleLightingState({
      currentTimeMinutes: 12 * 60,
      vehicleKind: 'car',
      carClass: 'sedan',
      speed: 180,
    });
    const goldenHour = computeTrafficVehicleLightingState({
      currentTimeMinutes: 18 * 60 + 30,
      vehicleKind: 'car',
      carClass: 'sedan',
      speed: 180,
    });
    const dusk = computeTrafficVehicleLightingState({
      currentTimeMinutes: 20 * 60 + 15,
      vehicleKind: 'car',
      carClass: 'sedan',
      speed: 180,
    });
    const nightDarkRoad = computeTrafficVehicleLightingState({
      currentTimeMinutes: 1 * 60 + 30,
      vehicleKind: 'car',
      carClass: 'sport',
      speed: 220,
      isLitUrbanArea: false,
      oncomingDistPx: 1400,
    });
    const nightWithOncoming = computeTrafficVehicleLightingState({
      currentTimeMinutes: 1 * 60 + 30,
      vehicleKind: 'car',
      carClass: 'sport',
      speed: 220,
      isLitUrbanArea: false,
      oncomingDistPx: 280,
    });
    const noonFog = computeTrafficVehicleLightingState({
      currentTimeMinutes: 12 * 60,
      vehicleKind: 'semi_truck',
      fogDensity: 0.7,
      speed: 160,
    });
    const truckTunnel = computeTrafficVehicleLightingState({
      currentTimeMinutes: 12 * 60,
      vehicleKind: 'semi_truck',
      isInTunnel: true,
      speed: 160,
    });
    const noonTunnel = computeTrafficVehicleLightingState({
      currentTimeMinutes: 12 * 60,
      vehicleKind: 'motorcycle',
      isInTunnel: true,
      speed: 140,
    });
    const abandoned = computeTrafficVehicleLightingState({
      currentTimeMinutes: 23 * 60,
      abandonedForPlayer: true,
    });

    expect(noon.mode).toBe('drl');
    expect(noon.drlIntensity).toBeGreaterThan(0.8);
    expect(noon.headlightIntensity).toBeLessThan(0.15);

    expect(goldenHour.headlightIntensity).toBeGreaterThan(noon.headlightIntensity);
    expect(dusk.headlightIntensity).toBeGreaterThan(goldenHour.headlightIntensity);
    expect(nightDarkRoad.headlightIntensity).toBeGreaterThan(dusk.headlightIntensity);

    // High beam active on dark open road at night, dipped cleanly near oncoming car
    expect(nightDarkRoad.mode).toBe('night_high');
    expect(nightDarkRoad.highBeamFactor).toBeGreaterThan(0.6);
    expect(nightWithOncoming.highBeamFactor).toBe(0);
    expect(nightWithOncoming.mode).toBe('night_low');

    // Fog & tunnel trigger low-beams during daytime; semi-truck throws wider/longer beam than motorcycle
    expect(noonFog.headlightIntensity).toBeGreaterThan(0.45);
    expect(noonTunnel.headlightIntensity).toBeGreaterThan(0.8);
    expect(truckTunnel.beamLengthPx).toBeGreaterThan(noonTunnel.beamLengthPx);
    expect(truckTunnel.beamHalfWidthPx).toBeGreaterThan(noonTunnel.beamHalfWidthPx);

    // Abandoned / engine-off cars turn lights off
    expect(abandoned.mode).toBe('off');
    expect(abandoned.headlightIntensity).toBe(0);
    expect(abandoned.taillightIntensity).toBe(0);
  });

  it('computes smooth adaptive car-following target speeds without abrupt cutoff', () => {
    const far = computeSmoothTrafficFollowTarget({ leadDistPx: 260, leadSpeed: 90, ownMaxSpeed: 280 });
    const mid = computeSmoothTrafficFollowTarget({ leadDistPx: 165, leadSpeed: 90, ownMaxSpeed: 280 });
    const close = computeSmoothTrafficFollowTarget({ leadDistPx: 75, leadSpeed: 90, ownMaxSpeed: 280 });

    expect(far).toBe(280);
    expect(mid).toBeGreaterThan(90 * 0.9);
    expect(mid).toBeLessThan(280);
    expect(close).toBe(0);
  });
});

