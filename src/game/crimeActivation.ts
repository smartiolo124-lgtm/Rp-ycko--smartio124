import { getExactAge } from './catalog';
import type { SaveGame } from './types';

export type CrimeSeverityColor =
  | 'yellow'
  | 'orange'
  | 'red'
  | 'yellow_orange'
  | 'orange_red';

export interface CrimeRegulationItem {
  id: number;
  paragraph: string;
  title: string;
  severity: CrimeSeverityColor;
  severityBadge: string;
  severityLabel: string;
  consequences: string;
  keywords: string[];
  ageRestricted18Plus?: boolean;
}

export interface CrimeSystemActivationState {
  enabled: boolean;
  termsAccepted: boolean;
  acceptedAt: string | null;
  declinedAt: string | null;
}

export const CAR_THEFT_MIN_AGE = 18;
export const CAR_THEFT_UNDERAGE_MESSAGE =
  'Ta aktywność jest dostępna dopiero po ukończeniu 18 lat';
export const CRIME_DISABLED_MESSAGE =
  'System przestępstw jest wyłączony. Kliknij przycisk „Kradzieże” i zaakceptuj regulamin, aby aktywować tę mechanikę.';

export const DEFAULT_CRIME_SYSTEM_STATE: CrimeSystemActivationState = {
  enabled: false,
  termsAccepted: false,
  acceptedAt: null,
  declinedAt: null,
};

export const CRIME_REGULATIONS: CrimeRegulationItem[] = [
  {
    id: 1,
    paragraph: '§1',
    title: 'Kradzieże sklepowe',
    severity: 'yellow',
    severityBadge: '🟡 ŻÓŁTY',
    severityLabel: 'lekkie przewinienie',
    consequences: 'mandat, zatrzymanie, grzywna, zakaz wstępu do sklepu.',
    keywords: ['sklep', 'żabka', 'zabka', 'kradzież', 'towar', 'kasa', 'wykroczenie'],
  },
  {
    id: 2,
    paragraph: '§2',
    title: 'Włamania i kradzieże z budynków',
    severity: 'orange',
    severityBadge: '🟠 POMARAŃCZOWY',
    severityLabel: 'poważne przewinienie',
    consequences: 'zatrzymanie, grzywna, więzienie.',
    keywords: ['włamanie', 'budynek', 'mieszkanie', 'dom', 'kradzież', 'sejf'],
  },
  {
    id: 3,
    paragraph: '§3',
    title: 'Rozboje i napady',
    severity: 'red',
    severityBadge: '🔴 CZERWONY',
    severityLabel: 'bardzo poważne przestępstwo',
    consequences: 'wysoka grzywna, zatrzymanie, więzienie, wpis do rejestru karnego.',
    keywords: ['rozbój', 'napad', 'broń', 'nóż', 'pistolet', 'groźba', 'kradzież', '280'],
  },
  {
    id: 4,
    paragraph: '§4',
    title: 'Kradzieże samochodów',
    severity: 'red',
    severityBadge: '🔴 CZERWONY',
    severityLabel: 'bardzo poważne przestępstwo · wymagane 18 lat',
    consequences: 'zatrzymanie, odzyskanie lub konfiskata pojazdu, więzienie.',
    keywords: ['samochód', 'auto', 'pojazd', 'kradzież', 'walizka', 'carjacking', '18'],
    ageRestricted18Plus: true,
  },
  {
    id: 5,
    paragraph: '§5',
    title: 'Jazda skradzionym pojazdem',
    severity: 'orange',
    severityBadge: '🟠 POMARAŃCZOWY',
    severityLabel: 'poważne przewinienie',
    consequences: 'zatrzymanie, grzywna, konfiskata pojazdu.',
    keywords: ['skradziony', 'jazda', 'auto', 'samochód', 'pojazd', 'tablice'],
  },
  {
    id: 6,
    paragraph: '§6',
    title: 'Ucieczka przed policją',
    severity: 'orange_red',
    severityBadge: '🟠 POMARAŃCZOWY / 🔴 CZERWONY',
    severityLabel: 'poważne / bardzo poważne przestępstwo',
    consequences: 'pościg, zatrzymanie, dodatkowe zarzuty.',
    keywords: ['ucieczka', 'pościg', 'policja', 'kontrola', 'radiowóz', '178b'],
  },
  {
    id: 7,
    paragraph: '§7',
    title: 'Spowodowanie wypadku pod wpływem alkoholu lub narkotyków',
    severity: 'red',
    severityBadge: '🔴 CZERWONY',
    severityLabel: 'bardzo poważne przestępstwo',
    consequences: 'zatrzymanie, utrata prawa jazdy, sąd, więzienie.',
    keywords: ['wypadek', 'alkohol', 'pijany', 'narkotyki', 'promile', 'kolizja'],
  },
  {
    id: 8,
    paragraph: '§8',
    title: 'Spowodowanie śmiertelnego wypadku pod wpływem',
    severity: 'red',
    severityBadge: '🔴 CZERWONY',
    severityLabel: 'bardzo poważne przestępstwo',
    consequences: 'poważne zarzuty, proces sądowy, wieloletnie więzienie.',
    keywords: ['śmiertelny', 'wypadek', 'zgon', 'śmierć', 'alkohol', 'narkotyki'],
  },
  {
    id: 9,
    paragraph: '§9',
    title: 'Pobicia i uszkodzenia ciała',
    severity: 'orange_red',
    severityBadge: '🟠 POMARAŃCZOWY / 🔴 CZERWONY',
    severityLabel: 'poważne / bardzo poważne przestępstwo',
    consequences: 'zatrzymanie, grzywna, więzienie.',
    keywords: ['pobicie', 'uszkodzenie', 'cios', 'przemoc', 'atak', 'obezwładnienie'],
  },
  {
    id: 10,
    paragraph: '§10',
    title: 'Niszczenie mienia i wandalizm',
    severity: 'yellow_orange',
    severityBadge: '🟡 ŻÓŁTY / 🟠 POMARAŃCZOWY',
    severityLabel: 'lekkie / poważne przewinienie',
    consequences: 'mandat, odszkodowanie, grzywna.',
    keywords: ['wandalizm', 'zniszczenie', 'mienie', 'uszkodzenie', 'szkoda'],
  },
  {
    id: 11,
    paragraph: '§11',
    title: 'Posiadanie nielegalnych substancji',
    severity: 'orange_red',
    severityBadge: '🟠 POMARAŃCZOWY / 🔴 CZERWONY',
    severityLabel: 'poważne / bardzo poważne przestępstwo',
    consequences: 'zatrzymanie, konfiskata substancji, zarzuty.',
    keywords: ['narkotyki', 'substancje', 'posiadanie', 'marihuana', 'proszek', 'kontrabanda'],
  },
  {
    id: 12,
    paragraph: '§12',
    title: 'Handel nielegalnymi substancjami',
    severity: 'red',
    severityBadge: '🔴 CZERWONY',
    severityLabel: 'bardzo poważne przestępstwo',
    consequences: 'zatrzymanie, konfiskata, wysokie kary finansowe, więzienie.',
    keywords: ['handel', 'dilowanie', 'przemyt', 'narkotyki', 'substancje', 'sprzedaż'],
  },
  {
    id: 13,
    paragraph: '§13',
    title: 'Prowadzenie pojazdu bez uprawnień',
    severity: 'yellow_orange',
    severityBadge: '🟡 ŻÓŁTY / 🟠 POMARAŃCZOWY',
    severityLabel: 'lekkie / poważne przewinienie',
    consequences: 'mandat, zakaz dalszej jazdy, odholowanie pojazdu.',
    keywords: ['bez uprawnień', 'prawo jazdy', 'zakaz', 'prowadzenie', 'auto'],
  },
  {
    id: 14,
    paragraph: '§14',
    title: 'Ucieczka z miejsca wypadku',
    severity: 'red',
    severityBadge: '🔴 CZERWONY',
    severityLabel: 'bardzo poważne przestępstwo',
    consequences: 'zatrzymanie, dodatkowe zarzuty, sąd.',
    keywords: ['ucieczka', 'wypadek', 'miejsce zdarzenia', 'kolizja', 'sąd'],
  },
  {
    id: 15,
    paragraph: '§15',
    title: 'Próba przekupstwa funkcjonariusza',
    severity: 'red',
    severityBadge: '🔴 CZERWONY',
    severityLabel: 'bardzo poważne przestępstwo',
    consequences: 'zatrzymanie, zarzuty karne, więzienie.',
    keywords: ['łapówka', 'przekupstwo', 'funkcjonariusz', 'policjant', 'korupcja'],
  },
];

export function normalizeCrimeSystemState(raw: unknown): CrimeSystemActivationState {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_CRIME_SYSTEM_STATE };
  }
  const obj = raw as Partial<CrimeSystemActivationState>;
  const termsAccepted = Boolean(obj.termsAccepted);
  const enabled = termsAccepted ? Boolean(obj.enabled) : false;
  return {
    enabled,
    termsAccepted,
    acceptedAt: typeof obj.acceptedAt === 'string' ? obj.acceptedAt : null,
    declinedAt: typeof obj.declinedAt === 'string' ? obj.declinedAt : null,
  };
}

export function hasAcceptedCrimeTerms(save?: SaveGame | null): boolean {
  return Boolean(save?.crimeSystem?.termsAccepted);
}

export function isCrimeSystemEnabled(save?: SaveGame | null): boolean {
  return Boolean(save?.crimeSystem?.termsAccepted && save?.crimeSystem?.enabled);
}

export function getPlayerAgeYears(save?: SaveGame | null): number {
  if (!save?.birthDate || !save?.currentDate) return 0;
  return getExactAge(save.birthDate, save.currentDate).years;
}

export function canStealCars(save?: SaveGame | null): {
  allowed: boolean;
  reason?: string;
  isUnderage?: boolean;
  isDisabled?: boolean;
} {
  if (!isCrimeSystemEnabled(save)) {
    return {
      allowed: false,
      isDisabled: true,
      reason: CRIME_DISABLED_MESSAGE,
    };
  }
  const ageYears = getPlayerAgeYears(save);
  if (ageYears < CAR_THEFT_MIN_AGE) {
    return {
      allowed: false,
      isUnderage: true,
      reason: CAR_THEFT_UNDERAGE_MESSAGE,
    };
  }
  return { allowed: true };
}

export function filterCrimeRegulations(query: string): CrimeRegulationItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return CRIME_REGULATIONS;
  const qNormalized = q.replace(/\s+/g, ' ');
  return CRIME_REGULATIONS.filter((item) => {
    const paragraphLower = item.paragraph.toLowerCase();
    const numOnly = String(item.id);
    const hay = `${paragraphLower} ${numOnly} ${item.title} ${item.severityBadge} ${item.severityLabel} ${item.consequences} ${item.keywords.join(' ')}`.toLowerCase();
    return hay.includes(qNormalized);
  });
}
