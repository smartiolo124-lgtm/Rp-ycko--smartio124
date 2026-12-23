import { describe, expect, it } from 'vitest';
import {
  CITY_TRAFFIC_INTERSECTIONS,
  findNearestCrosswalkPushButton,
  getCrosswalkSignalState,
  getIntersectionPedestrianSignalState,
  isPointOnPolishCrosswalk,
  POLISH_CROSSWALKS,
} from '../trafficSignals';
import { POLISH_PAVEMENT_MARKINGS } from '../polishRoadDetails';
import {
  createInitialCityPedestriansAndSpotters,
  getTargetPedestrianCap,
  isChildPedestrian,
  isChildrenOutHours,
  isDeepNightForPedestrians,
  spawnLivePedestrianNpc,
} from '../liveWorld';

describe('Polish pavement markings, traffic signals, crosswalks & pedestrians', () => {
  it('provides full Polish horizontal pavement markings catalog', () => {
    const kinds = new Set(POLISH_PAVEMENT_MARKINGS.map((m) => m.kind));
    expect(kinds.has('bus_lane')).toBe(true);
    expect(kinds.has('no_stopping_yellow')).toBe(true);
    expect(kinds.has('disabled_koperta')).toBe(true);
    expect(kinds.has('hatch_diagonal')).toBe(true);
    expect(kinds.has('hatch_vertical')).toBe(true);
    expect(kinds.has('island_wedge')).toBe(true);
    expect(kinds.has('island_rounded')).toBe(true);
    expect(kinds.has('speed_bump')).toBe(true);
    expect(kinds.has('yield_triangles')).toBe(true);
    expect(kinds.has('double_dashed')).toBe(true);
    expect(kinds.has('temp_yellow')).toBe(true);
  });

  it('includes signalized, unsignalized classic, smart LED, and school Polish crosswalks', () => {
    const kinds = new Set(POLISH_CROSSWALKS.map((c) => c.kind));
    expect(kinds.has('signalized')).toBe(true);
    expect(kinds.has('unsignalized_classic')).toBe(true);
    expect(kinds.has('unsignalized_smart')).toBe(true);
    expect(kinds.has('school')).toBe(true);

    const smart = POLISH_CROSSWALKS.find((c) => c.kind === 'unsignalized_smart')!;
    expect(smart.hasLedStuds).toBe(true);
    expect(smart.hasRadarBeacons).toBe(true);
    expect(isPointOnPolishCrosswalk(smart.x, (smart.yTop + smart.yBot) / 2)?.id).toBe(smart.id);
    expect(isPointOnPolishCrosswalk(-99999, -99999)).toBeNull();
  });

  it('supports push-button pedestrian priority on signalized Polish crosswalks & S-5 countdowns', () => {
    const sigCw = POLISH_CROSSWALKS.find((c) => c.kind === 'signalized' && c.hasPushButton)!;
    const poleX = sigCw.x - sigCw.width / 2 - 14;
    const poleY = sigCw.yTop - 16;
    const nearest = findNearestCrosswalkPushButton(poleX + 4, poleY + 4, 80);
    expect(nearest?.kind).toBe('midblock');
    expect(nearest?.id).toBe(sigCw.id);

    // At 0.6s after button press -> vehicle slows on yellow with queued indicator
    const sYellow = getCrosswalkSignalState(sigCw, 100.6, 100);
    expect(sYellow.vehicleSignal).toBe('yellow');
    expect(sYellow.ped.color).toBe('red');
    expect(sYellow.ped.pushButtonQueued).toBe(true);

    // At 3.0s after button press -> vehicle stopped on red, pedestrian green S-5 with countdown
    const sWalk = getCrosswalkSignalState(sigCw, 103.0, 100);
    expect(sWalk.vehicleSignal).toBe('red');
    expect(sWalk.ped.color).toBe('green');
    expect(sWalk.ped.countdownSec).toBeGreaterThan(0);

    // Intersection S-5 pedestrian signals match opposite vehicle axis
    const jn = CITY_TRAFFIC_INTERSECTIONS[0];
    const pedEw = getIntersectionPedestrianSignalState(jn, 12.0, 'ew');
    const pedNs = getIntersectionPedestrianSignalState(jn, 12.0, 'ns');
    expect(pedEw.color === 'green' || pedEw.color === 'green_blink').toBe(true);
    expect(pedNs.color).toBe('red');
  });

  it('keeps pedestrians sparse at night (<=4, zero children), spawns walking children during daytime, and respects toggle', () => {
    expect(isDeepNightForPedestrians(2 * 60)).toBe(true);
    expect(isDeepNightForPedestrians(13 * 60)).toBe(false);
    expect(isChildrenOutHours(2 * 60)).toBe(false);
    expect(isChildrenOutHours(14 * 60)).toBe(true);

    const nightCap = getTargetPedestrianCap(2 * 60);
    const dayCap = getTargetPedestrianCap(13 * 60);
    expect(nightCap).toBeLessThanOrEqual(4);
    expect(dayCap).toBeGreaterThan(nightCap * 3);

    // Disabled toggle never spawns pedestrians
    expect(spawnLivePedestrianNpc([], 13 * 60, undefined, { pedestriansEnabled: false })).toBeNull();

    // Night spawns never exceed nightCap and never create children
    const nightList = [];
    for (let i = 0; i < 60; i++) {
      const npc = spawnLivePedestrianNpc(nightList, 2 * 60);
      if (npc) {
        expect(isChildPedestrian(npc)).toBe(false);
        nightList.push(npc);
      }
    }
    expect(nightList.length).toBeLessThanOrEqual(nightCap);

    // Initial city population includes daytime walking children with backpacks
    const initial = createInitialCityPedestriansAndSpotters();
    const initialKids = initial.filter((p) => isChildPedestrian(p));
    expect(initialKids.length).toBeGreaterThan(0);
    for (const kid of initialKids) {
      expect(typeof kid.backpackHex).toBe('string');
      expect((kid.childScale ?? 1) < 1).toBe(true);
    }
  });
});
