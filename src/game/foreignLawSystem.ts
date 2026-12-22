// =========================================================================
// FOREIGN TRAFFIC LAW & JURISDICTION SYSTEM
// Poland (PL - PoRD), Germany (DE - StVO / Bußgeldkatalog), Slovakia (SK - ZDP)
// =========================================================================

import { MAIN_REGION_X_MIN, MAIN_REGION_Y_MAX } from './worldRegionData';

export type WorldCountryCode = 'PL' | 'DE' | 'SK';

export const EUR_TO_PLN = 4.3;

export interface CountryLawProfile {
  code: WorldCountryCode;
  flag: string;
  namePl: string;
  localName: string;
  trafficActName: string;
  policeName: string;
  emergencyNumber: string;
  currencyCode: 'PLN' | 'EUR';
  alcoholLimitPromille: number;
  alcoholNote: string;
  speedLimitCityKmh: number;
  speedLimitRuralKmh: number;
  speedLimitExpressKmh: number;
  speedLimitMotorwayKmh: number;
  motorwayHasUnlimitedSections: boolean;
  motorwayNote: string;
  lights24hMandatory: boolean;
  tollName: string;
  seatbeltFineLocal: number;
  seatbeltFinePln: number;
  mandatoryItems: string[];
  specialLawSummary: string;
  hudTag: string;
}

export const COUNTRY_LAW_PROFILES: Record<WorldCountryCode, CountryLawProfile> = {
  PL: {
    code: 'PL',
    flag: '🇵🇱',
    namePl: 'Polska',
    localName: 'Polska',
    trafficActName: 'Prawo o ruchu drogowym (PoRD)',
    policeName: 'Policja',
    emergencyNumber: '112 / 997',
    currencyCode: 'PLN',
    alcoholLimitPromille: 0.2,
    alcoholNote: '0,2 ‰ (powyżej: stan po użyciu)',
    speedLimitCityKmh: 50,
    speedLimitRuralKmh: 90,
    speedLimitExpressKmh: 120,
    speedLimitMotorwayKmh: 140,
    motorwayHasUnlimitedSections: false,
    motorwayNote: 'Autostrada A2: 140 km/h (e-TOLL / bramki)',
    lights24hMandatory: true,
    tollName: 'e-TOLL',
    seatbeltFineLocal: 100,
    seatbeltFinePln: 100,
    mandatoryItems: ['Gaśnica', 'Trójkąt ostrzegawczy'],
    specialLawSummary: 'Światła mijania 24h, pieszy ma pierwszeństwo przed pasami, max 24 pkt karne.',
    hudTag: '🇵🇱 PoRD · PLN · 0.2‰',
  },
  DE: {
    code: 'DE',
    flag: '🇩🇪',
    namePl: 'Niemcy',
    localName: 'Deutschland',
    trafficActName: 'Straßenverkehrs-Ordnung (StVO)',
    policeName: 'Polizei',
    emergencyNumber: '110 / 112',
    currencyCode: 'EUR',
    alcoholLimitPromille: 0.5,
    alcoholNote: '0,5 ‰ (0,0 ‰ do 21 lat / Probezeit)',
    speedLimitCityKmh: 50,
    speedLimitRuralKmh: 100,
    speedLimitExpressKmh: 100,
    speedLimitMotorwayKmh: 130,
    motorwayHasUnlimitedSections: true,
    motorwayNote: 'Autobahn A2: Richtgeschwindigkeit 130 km/h (odcinki ∞ bez limitu!)',
    lights24hMandatory: false,
    tollName: 'LKW-Maut (PKW frei)',
    seatbeltFineLocal: 30,
    seatbeltFinePln: Math.round(30 * EUR_TO_PLN),
    mandatoryItems: ['Verbandskasten (Apteczka)', 'Warndreieck', 'Warnweste', 'Grüne Umweltplakette (Berlin)'],
    specialLawSummary: 'Umweltzone w Berlinie, system punktów Flensburg (max 8 pkt), surowe kary za telefon i odstęp.',
    hudTag: '🇩🇪 StVO · € · 0.5‰ · A2 ∞',
  },
  SK: {
    code: 'SK',
    flag: '🇸🇰',
    namePl: 'Słowacja',
    localName: 'Slovensko',
    trafficActName: 'Zákon o cestnej premávke (ZDP)',
    policeName: 'Polícia SR',
    emergencyNumber: '158 / 112',
    currencyCode: 'EUR',
    alcoholLimitPromille: 0.0,
    alcoholNote: '0,0 ‰ (absolutny zakaz alkoholu!)',
    speedLimitCityKmh: 50,
    speedLimitRuralKmh: 90,
    speedLimitExpressKmh: 130,
    speedLimitMotorwayKmh: 130,
    motorwayHasUnlimitedSections: false,
    motorwayNote: 'Diaľnica D1/E30: 130 km/h (obowiązkowa eZnámka)',
    lights24hMandatory: true,
    tollName: 'eZnámka (winieta)',
    seatbeltFineLocal: 50,
    seatbeltFinePln: Math.round(50 * EUR_TO_PLN),
    mandatoryItems: ['eZnámka (winieta)', 'Lekárnička', 'Trojuholník', 'Reflexná vesta w kabinie'],
    specialLawSummary: 'Zero tolerancji alkoholu (0,0 ‰), obowiązkowa winieta eZnámka i światła 24h.',
    hudTag: '🇸🇰 ZDP · € · 0.0‰ · eZnámka',
  },
};

export function getCountryAtWorldPoint(x: number, y: number): WorldCountryCode {
  if (x < MAIN_REGION_X_MIN) return 'DE';
  if (y >= MAIN_REGION_Y_MAX) return 'SK';
  return 'PL';
}

export function getCountryLawAtWorldPoint(x: number, y: number): CountryLawProfile {
  return COUNTRY_LAW_PROFILES[getCountryAtWorldPoint(x, y)];
}

export function getCountryAtWorldX(x: number, y?: number): WorldCountryCode {
  if (x < MAIN_REGION_X_MIN) return 'DE';
  if (typeof y === 'number' && y >= MAIN_REGION_Y_MAX) return 'SK';
  return 'PL';
}

export function getCountryLawAtWorldX(x: number, y?: number): CountryLawProfile {
  return COUNTRY_LAW_PROFILES[getCountryAtWorldX(x, y)];
}

export interface ForeignSpeedingFineResult {
  country: WorldCountryCode;
  currency: 'PLN' | 'EUR';
  fineEur: number;
  finePln: number;
  points: number;
  pointsLabel: string;
  drivingBanMonths: number;
  authority: string;
  summaryText: string;
}

/**
 * Computes realistic speeding penalties matching German Bußgeldkatalog (EUR + Flensburg)
 * or Slovak Sadzobník pokút (EUR + Polícia SR).
 */
export function calculateForeignSpeedingFine(
  country: WorldCountryCode,
  speedKmh: number,
  limitKmh: number,
  inBuiltUpArea: boolean
): ForeignSpeedingFineResult {
  const excess = Math.max(0, Math.round(speedKmh - limitKmh));

  if (country === 'DE') {
    // German Bußgeldkatalog (innerorts slightly stricter than außerorts)
    let fineEur = 0;
    let points = 0;
    let ban = 0;
    if (excess <= 0) {
      fineEur = 0;
    } else if (excess <= 10) {
      fineEur = inBuiltUpArea ? 30 : 20;
    } else if (excess <= 15) {
      fineEur = inBuiltUpArea ? 50 : 40;
    } else if (excess <= 20) {
      fineEur = inBuiltUpArea ? 70 : 60;
    } else if (excess <= 25) {
      fineEur = inBuiltUpArea ? 115 : 100;
      points = 1;
    } else if (excess <= 30) {
      fineEur = inBuiltUpArea ? 180 : 150;
      points = 1;
      ban = inBuiltUpArea ? 1 : 0;
    } else if (excess <= 40) {
      fineEur = inBuiltUpArea ? 260 : 200;
      points = inBuiltUpArea ? 2 : 1;
      ban = 1;
    } else if (excess <= 50) {
      fineEur = inBuiltUpArea ? 400 : 320;
      points = 2;
      ban = 1;
    } else if (excess <= 60) {
      fineEur = inBuiltUpArea ? 560 : 480;
      points = 2;
      ban = 2;
    } else if (excess <= 70) {
      fineEur = inBuiltUpArea ? 700 : 600;
      points = 2;
      ban = 3;
    } else {
      fineEur = inBuiltUpArea ? 800 : 700;
      points = 2;
      ban = 3;
    }
    const finePln = Math.round(fineEur * EUR_TO_PLN);
    return {
      country: 'DE',
      currency: 'EUR',
      fineEur,
      finePln,
      points,
      pointsLabel: points > 0 ? `+${points} pkt Flensburg` : '0 pkt Flensburg',
      drivingBanMonths: ban,
      authority: 'Polizei · Bußgeldkatalog (StVO)',
      summaryText:
        ban > 0
          ? `Bußgeldbescheid: ${fineEur} € (~${finePln} zł), +${points} pkt Flensburg, Fahrverbot ${ban} mies.`
          : `Bußgeldbescheid: ${fineEur} € (~${finePln} zł)${points > 0 ? `, +${points} pkt Flensburg` : ''}`,
    };
  }

  if (country === 'SK') {
    // Slovak Sadzobník pokút (strict EUR penalties)
    let fineEur = 0;
    let points = 0;
    let ban = 0;
    if (excess <= 0) {
      fineEur = 0;
    } else if (excess <= 10) {
      fineEur = inBuiltUpArea ? 40 : 20;
    } else if (excess <= 20) {
      fineEur = inBuiltUpArea ? 80 : 50;
    } else if (excess <= 30) {
      fineEur = inBuiltUpArea ? 150 : 100;
      points = 2;
    } else if (excess <= 40) {
      fineEur = inBuiltUpArea ? 250 : 180;
      points = 4;
    } else if (excess <= 50) {
      fineEur = inBuiltUpArea ? 400 : 300;
      points = 6;
      ban = 1;
    } else if (excess <= 60) {
      fineEur = inBuiltUpArea ? 600 : 450;
      points = 8;
      ban = 2;
    } else {
      fineEur = inBuiltUpArea ? 800 : 650;
      points = 10;
      ban = 3;
    }
    const finePln = Math.round(fineEur * EUR_TO_PLN);
    return {
      country: 'SK',
      currency: 'EUR',
      fineEur,
      finePln,
      points,
      pointsLabel: points > 0 ? `+${points} pkt karnych (SK)` : '0 pkt',
      drivingBanMonths: ban,
      authority: 'Polícia SR · Sadzobník pokút (ZDP)',
      summaryText: `Pokuta Polícia SR: ${fineEur} € (~${finePln} zł)${points > 0 ? `, +${points} pkt` : ''}${ban > 0 ? `, zákaz jazdy ${ban} mies.` : ''}`,
    };
  }

  // Fallback PL estimate
  const pln =
    excess <= 0
      ? 0
      : excess <= 15
        ? 100
        : excess <= 20
          ? 200
          : excess <= 25
            ? 300
            : excess <= 30
              ? 400
              : excess <= 40
                ? 800
                : excess <= 50
                  ? 1000
                  : excess <= 60
                    ? 1500
                    : excess <= 70
                      ? 2000
                      : 2500;
  const pts =
    excess <= 0
      ? 0
      : excess <= 15
        ? 2
        : excess <= 20
          ? 3
          : excess <= 25
            ? 5
            : excess <= 30
              ? 7
              : excess <= 40
                ? 9
                : excess <= 50
                  ? 11
                  : excess <= 60
                    ? 13
                    : excess <= 70
                      ? 14
                      : 15;
  return {
    country: 'PL',
    currency: 'PLN',
    fineEur: +(pln / EUR_TO_PLN).toFixed(0),
    finePln: pln,
    points: pts,
    pointsLabel: `+${pts} pkt karnych`,
    drivingBanMonths: excess > 50 && inBuiltUpArea ? 3 : 0,
    authority: 'CANARD / Policja (PoRD)',
    summaryText: `Mandat: ${pln} zł (+${pts} pkt karnych)`,
  };
}
