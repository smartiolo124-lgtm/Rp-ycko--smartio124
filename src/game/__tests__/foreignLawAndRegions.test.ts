import { describe, expect, it } from 'vitest';
import {
  COUNTRY_LAW_PROFILES,
  EUR_TO_PLN,
  calculateForeignSpeedingFine,
  getCountryAtWorldPoint,
  getCountryLawAtWorldPoint,
} from '../foreignLawSystem';
import {
  DE_DX,
  FOREIGN_BRAND_BUILDINGS,
  GERMANY_ROAD_RECTS,
  NORTH_DY,
  SEA_WATER_Y_TOP,
  SK_D1_CENTER_Y,
  SK_DX,
  SK_DY,
  SLOVAKIA_REGION_BOUNDS,
  SLOVAKIA_ROAD_RECTS,
  WORLD_SETTLEMENTS,
  worldPxToKm,
} from '../worldRegionData';
import {
  POLISH_CONFIRMATION_BOARDS,
  POLISH_EXTRA_VERTICAL_SIGNS,
} from '../polishRoadDetails';
import {
  LIVE_LOCATIONS,
  WORLD_SPEED_CAMERAS,
  getRoadZoneInfoAtPoint,
  isShopOrZabkaBuilding,
} from '../liveWorld';

describe('foreignLawSystem (PL / DE StVO / SK ZDP)', () => {
  it('classifies world (x, y) coordinates into DE (west), PL (center), and SK (south) accurately', () => {
    expect(getCountryAtWorldPoint(-3800 + DE_DX, 22080)).toBe('DE');
    expect(getCountryAtWorldPoint(7999, 22080)).toBe('DE');
    expect(getCountryAtWorldPoint(8000, 22080)).toBe('PL');
    expect(getCountryAtWorldPoint(34000, 22080)).toBe('PL');
    expect(getCountryAtWorldPoint(67999, 45999)).toBe('PL');
    expect(getCountryAtWorldPoint(38000, 46000)).toBe('SK');
    expect(getCountryAtWorldPoint(38000, SK_D1_CENTER_Y)).toBe('SK');
    expect(SEA_WATER_Y_TOP).toBeLessThan(NORTH_DY);
    expect(SLOVAKIA_REGION_BOUNDS.y).toBe(46000);
  });

  it('matches extended target distances from Warszawa (~350 km north, ~850 km west, ~200 km south)', () => {
    const warszawa = WORLD_SETTLEMENTS.find((s) => s.id === 'warszawa')!;
    const north = WORLD_SETTLEMENTS.find((s) => s.id === 'miasto_polnocne')!;
    const berlin = WORLD_SETTLEMENTS.find((s) => s.id === 'de_berlin')!;
    const bratyslawa = WORLD_SETTLEMENTS.find((s) => s.id === 'sk_bratyslawa')!;

    const northKm = worldPxToKm(Math.abs(warszawa.y - north.y));
    const westKm = worldPxToKm(Math.abs(warszawa.x - berlin.x));
    const southKm = worldPxToKm(Math.abs(bratyslawa.y - warszawa.y));

    expect(northKm).toBeGreaterThanOrEqual(330);
    expect(northKm).toBeLessThanOrEqual(370);
    expect(westKm).toBeGreaterThanOrEqual(820);
    expect(westKm).toBeLessThanOrEqual(880);
    expect(southKm).toBeGreaterThanOrEqual(185);
    expect(southKm).toBeLessThanOrEqual(215);
  });

  it('defines authentic German StVO and Slovak ZDP legal parameters', () => {
    const de = COUNTRY_LAW_PROFILES.DE;
    expect(de.currencyCode).toBe('EUR');
    expect(de.alcoholLimitPromille).toBe(0.5);
    expect(de.motorwayHasUnlimitedSections).toBe(true);
    expect(de.speedLimitRuralKmh).toBe(100);
    expect(de.seatbeltFineLocal).toBe(30);
    expect(de.seatbeltFinePln).toBe(Math.round(30 * EUR_TO_PLN));

    const sk = COUNTRY_LAW_PROFILES.SK;
    expect(sk.currencyCode).toBe('EUR');
    expect(sk.alcoholLimitPromille).toBe(0.0);
    expect(sk.lights24hMandatory).toBe(true);
    expect(sk.tollName).toContain('eZnámka');
    expect(sk.seatbeltFineLocal).toBe(50);

    expect(getCountryLawAtWorldPoint(-3800 + DE_DX, 22080).code).toBe('DE');
    expect(getCountryLawAtWorldPoint(38000, SK_D1_CENTER_Y).code).toBe('SK');
  });

  it('calculates German Bußgeldkatalog fines with EUR->PLN conversion and Flensburg points', () => {
    const smallInnerorts = calculateForeignSpeedingFine('DE', 62, 50, true);
    expect(smallInnerorts.country).toBe('DE');
    expect(smallInnerorts.currency).toBe('EUR');
    expect(smallInnerorts.fineEur).toBeGreaterThan(0);
    expect(smallInnerorts.finePln).toBe(Math.round(smallInnerorts.fineEur * EUR_TO_PLN));

    const severe = calculateForeignSpeedingFine('DE', 105, 50, true);
    expect(severe.fineEur).toBeGreaterThan(smallInnerorts.fineEur);
    expect(severe.points).toBeGreaterThanOrEqual(1);
    expect(severe.authority.toLowerCase()).toContain('bußgeld');
  });

  it('calculates Slovak Polícia SR fines with EUR->PLN conversion', () => {
    const mild = calculateForeignSpeedingFine('SK', 64, 50, true);
    expect(mild.country).toBe('SK');
    expect(mild.currency).toBe('EUR');
    expect(mild.fineEur).toBeGreaterThan(0);
    expect(mild.finePln).toBe(Math.round(mild.fineEur * EUR_TO_PLN));

    const fast = calculateForeignSpeedingFine('SK', 180, 130, false);
    expect(fast.fineEur).toBeGreaterThan(mild.fineEur);
    expect(fast.authority).toContain('Polícia SR');
  });
});

describe('Expanded Berlin (DE) and Bratysława (SK) regions, signs & branded services', () => {
  it('expands Berlin and Bratysława street grids beyond original small cross', () => {
    expect(GERMANY_ROAD_RECTS.length).toBeGreaterThanOrEqual(13);
    expect(SLOVAKIA_ROAD_RECTS.length).toBeGreaterThanOrEqual(12);
  });

  it('registers all 22 German & Slovak branded buildings as playable WORLD_LOCATIONS', () => {
    expect(FOREIGN_BRAND_BUILDINGS.filter((b) => b.country === 'DE').length).toBe(11);
    expect(FOREIGN_BRAND_BUILDINGS.filter((b) => b.country === 'SK').length).toBe(11);
    for (const fb of FOREIGN_BRAND_BUILDINGS) {
      const loc = LIVE_LOCATIONS.find((l) => l.id === fb.id);
      expect(loc, `missing LIVE_LOCATION for ${fb.id}`).toBeDefined();
    }
    expect(isShopOrZabkaBuilding('de_aldi_berlin', 'zabka', 'zabka')).toBe(true);
    expect(isShopOrZabkaBuilding('sk_kaufland_bratyslawa', 'zabka', 'zabka')).toBe(true);
  });

  it('includes German StVO and Slovak ZDP signage, motorway confirmation boards, and speed cameras', () => {
    expect(POLISH_EXTRA_VERTICAL_SIGNS.some((s) => s.kind === 'de_ortstafel')).toBe(true);
    expect(POLISH_EXTRA_VERTICAL_SIGNS.some((s) => s.kind === 'de_umweltzone')).toBe(true);
    expect(POLISH_EXTRA_VERTICAL_SIGNS.some((s) => s.kind === 'de_autobahn_blue')).toBe(true);
    expect(POLISH_EXTRA_VERTICAL_SIGNS.some((s) => s.kind === 'sk_obec')).toBe(true);
    expect(POLISH_EXTRA_VERTICAL_SIGNS.some((s) => s.kind === 'sk_dialnica_d1')).toBe(true);
    expect(POLISH_CONFIRMATION_BOARDS.some((b) => b.roadCode === 'D1')).toBe(true);

    expect(WORLD_SPEED_CAMERAS.some((c) => c.id.startsWith('cam_de_'))).toBe(true);
    expect(WORLD_SPEED_CAMERAS.some((c) => c.id.startsWith('cam_sk_'))).toBe(true);
  });

  it('reports authentic zone info across expanded Berlin and Bratysława streets', () => {
    const berlin = getRoadZoneInfoAtPoint(-6800 + DE_DX, 20750);
    expect(berlin.badge).toBe('D');
    expect(berlin.inBuiltUpArea).toBe(true);
    expect(berlin.roadName).toContain('Berlin');

    const a2de = getRoadZoneInfoAtPoint(2000, 22080);
    expect(a2de.badge).toBe('D/∞');

    const brat = getRoadZoneInfoAtPoint(77200 + SK_DX, 20750 + SK_DY);
    expect(brat.badge).toBe('SK');
    expect(brat.inBuiltUpArea).toBe(true);
    expect(brat.roadName).toContain('Bratislava');

    const d1sk = getRoadZoneInfoAtPoint(34000, SK_D1_CENTER_Y);
    expect(d1sk.badge).toBe('SK/D1');
    expect(d1sk.speedLimitKmh).toBe(130);
  });
});
