export type PeselGender = 'male' | 'female';

const PESEL_REGISTRY_STORAGE_KEY = 'kapital_zycia_pesel_registry_v1';
const PESEL_WEIGHTS = [1, 3, 7, 9, 1, 3, 7, 9, 1, 3] as const;

const POLISH_MALE_NAMES_ENDING_WITH_A = new Set([
  'kuba',
  'barnaba',
  'bonawentura',
  'kosma',
  'jarema',
  'dyzma',
  'zawisza',
  'saba',
  'mustafa',
  'nikita',
  'andrea',
  'luca',
  'sasza',
  'sasha',
  'misza',
  'kuzma',
]);

// In-memory mirror guarantees collision-free generation even if localStorage is temporarily restricted
const inMemoryPeselRegistry = new Set<string>();

export function computePeselChecksum(firstTenDigits: string): number {
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(firstTenDigits[i]) * PESEL_WEIGHTS[i];
  }
  return (10 - (sum % 10)) % 10;
}

export function isValidPesel(pesel: unknown): pesel is string {
  if (typeof pesel !== 'string' || !/^\d{11}$/.test(pesel)) {
    return false;
  }
  const encodedMonth = Number(pesel.slice(2, 4));
  const rawMonth = encodedMonth % 20;
  const day = Number(pesel.slice(4, 6));
  if (rawMonth < 1 || rawMonth > 12 || day < 1 || day > 31) {
    return false;
  }
  const expectedChecksum = computePeselChecksum(pesel.slice(0, 10));
  return Number(pesel[10]) === expectedChecksum;
}

export function inferPlayerGenderFromName(
  playerName?: string,
  explicitGender?: PeselGender
): PeselGender {
  if (explicitGender === 'male' || explicitGender === 'female') {
    return explicitGender;
  }
  const firstName = (playerName || '')
    .trim()
    .split(/\s+/)[0]
    ?.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (!firstName) return 'male';
  if (POLISH_MALE_NAMES_ENDING_WITH_A.has(firstName)) return 'male';
  return firstName.endsWith('a') ? 'female' : 'male';
}

function getCenturyMonthOffset(year: number): number {
  if (year >= 1800 && year <= 1899) return 80;
  if (year >= 1900 && year <= 1999) return 0;
  if (year >= 2000 && year <= 2099) return 20;
  if (year >= 2100 && year <= 2199) return 40;
  if (year >= 2200 && year <= 2299) return 60;
  return 20;
}

function parseBirthDateParts(birthDate?: string): { year: number; month: number; day: number } {
  const match = typeof birthDate === 'string' ? birthDate.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/) : null;
  if (!match) {
    return { year: 2009, month: 9, day: 1 };
  }
  const year = Math.max(1800, Math.min(2299, Number.parseInt(match[1], 10) || 2009));
  const month = Math.max(1, Math.min(12, Number.parseInt(match[2], 10) || 9));
  const maxDayInMonth = new Date(year, month, 0).getDate() || 28;
  const day = Math.max(1, Math.min(maxDayInMonth, Number.parseInt(match[3], 10) || 1));
  return { year, month, day };
}

function buildPeselFromParts(
  datePrefix6: string,
  serial3: number,
  genderDigit: number
): string {
  const serialStr = String(serial3).padStart(3, '0');
  const firstTen = `${datePrefix6}${serialStr}${genderDigit}`;
  const checksum = computePeselChecksum(firstTen);
  return `${firstTen}${checksum}`;
}

export function loadUsedPeselRegistry(): Set<string> {
  const merged = new Set<string>(inMemoryPeselRegistry);
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(PESEL_REGISTRY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const entry of parsed) {
            if (isValidPesel(entry)) {
              merged.add(entry);
              inMemoryPeselRegistry.add(entry);
            }
          }
        }
      }
    }
  } catch {
    // Ignore storage read errors and rely on inMemoryPeselRegistry
  }
  return merged;
}

export function registerUsedPesel(pesel: string): void {
  if (!isValidPesel(pesel)) return;
  const registry = loadUsedPeselRegistry();
  if (registry.has(pesel)) {
    inMemoryPeselRegistry.add(pesel);
    return;
  }
  registry.add(pesel);
  inMemoryPeselRegistry.add(pesel);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PESEL_REGISTRY_STORAGE_KEY, JSON.stringify(Array.from(registry)));
    }
  } catch {
    // Ignore storage write errors (e.g., quota/private browsing)
  }
}

export interface GenerateUniquePeselOptions {
  birthDate?: string;
  playerName?: string;
  gender?: PeselGender;
  extraOccupied?: ReadonlySet<string>;
}

/**
 * Generates a mathematically valid, unique 11-digit Polish PESEL matched to birth date and gender,
 * checking against the shared used-PESEL registry before reserving and persisting it.
 */
export function generateUniquePesel(options: GenerateUniquePeselOptions): string {
  const { year, month, day } = parseBirthDateParts(options.birthDate);
  const gender = inferPlayerGenderFromName(options.playerName, options.gender);
  const genderDigits = gender === 'female' ? [0, 2, 4, 6, 8] : [1, 3, 5, 7, 9];

  const yy = String(year % 100).padStart(2, '0');
  const mm = String(month + getCenturyMonthOffset(year)).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  const datePrefix6 = `${yy}${mm}${dd}`;

  const occupied = loadUsedPeselRegistry();
  if (options.extraOccupied) {
    for (const p of options.extraOccupied) {
      occupied.add(p);
    }
  }

  // 1. Fast randomized attempts (500 draws across 5,000 gender-matched serials)
  for (let attempt = 0; attempt < 500; attempt++) {
    const serial3 = Math.floor(Math.random() * 1000);
    const genderDigit = genderDigits[Math.floor(Math.random() * genderDigits.length)];
    const candidate = buildPeselFromParts(datePrefix6, serial3, genderDigit);
    if (!occupied.has(candidate)) {
      registerUsedPesel(candidate);
      return candidate;
    }
  }

  // 2. Deterministic exhaustive fallback across all 5,000 gender-matched serials for this birth date
  for (let serial3 = 0; serial3 < 1000; serial3++) {
    for (const genderDigit of genderDigits) {
      const candidate = buildPeselFromParts(datePrefix6, serial3, genderDigit);
      if (!occupied.has(candidate)) {
        registerUsedPesel(candidate);
        return candidate;
      }
    }
  }

  // 3. Extreme exhaustion fallback: scan alternate digits if all 5,000 combinations for one day are taken
  for (let serial3 = 0; serial3 < 1000; serial3++) {
    for (let d = 0; d <= 9; d++) {
      const candidate = buildPeselFromParts(datePrefix6, serial3, d);
      if (!occupied.has(candidate)) {
        registerUsedPesel(candidate);
        return candidate;
      }
    }
  }

  // Guaranteed unreachable in practice, but keeps return type strict
  const fallback = buildPeselFromParts(datePrefix6, Math.floor(Math.random() * 1000), genderDigits[0]);
  registerUsedPesel(fallback);
  return fallback;
}

/**
 * Ensures a save profile has a permanent, unique, valid 11-digit PESEL.
 * Existing valid PESELs are preserved unchanged and registered; missing/invalid/colliding PESELs
 * are migrated once and registered permanently.
 */
export function ensureUniqueProfilePesel(
  existingPesel: unknown,
  birthDate: string | undefined,
  playerName: string | undefined,
  extraOccupied?: ReadonlySet<string>
): { pesel: string; migrated: boolean } {
  if (isValidPesel(existingPesel) && (!extraOccupied || !extraOccupied.has(existingPesel))) {
    registerUsedPesel(existingPesel);
    return { pesel: existingPesel, migrated: false };
  }
  const pesel = generateUniquePesel({
    birthDate,
    playerName,
    extraOccupied,
  });
  return { pesel, migrated: true };
}
