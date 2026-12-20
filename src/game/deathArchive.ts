/**
 * Permanent character death archive and tamper-resistant lock registry.
 * Stored separately from the active save slots so that even if a player
 * tries to reset/re-import an old backup JSON, a permanently deceased
 * character cannot be resurrected.
 */

export type PermanentDeathReason =
  | 'fatal_car_crash'
  | 'murdered_in_robbery'
  | 'substance_overdose'
  | 'organ_failure'
  | 'medical_complication';

export interface ArchivedDeathRecord {
  id: string;
  pesel: string;
  playerName: string;
  createdAt: string;
  birthDate: string;
  deathDate: string;
  deathTimeMinutes: number;
  ageYears: number;
  ageMonths: number;
  reason: PermanentDeathReason;
  causeLabel: string;
  summary: string;
  lifeSummary: string;
  achievements: string[];
  lastEvents: string[];
  netWorthAtDeath: number;
  overdoseCount: number;
  hospitalizationsCount: number;
  archivedAtIso: string;
}

const DEATH_ARCHIVE_KEY = 'kapital_zycia_death_archive_v1';

function computeCharacterLockKey(pesel: string, playerName: string, createdAt: string): string {
  const p = (pesel || '').trim();
  const n = (playerName || '').trim().toLowerCase();
  const c = (createdAt || '').trim();
  return `${p}|${n}|${c}`;
}

export function loadDeathArchive(): ArchivedDeathRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DEATH_ARCHIVE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is ArchivedDeathRecord =>
        Boolean(r && typeof r.id === 'string' && typeof r.playerName === 'string' && typeof r.deathDate === 'string')
    );
  } catch {
    return [];
  }
}

function saveDeathArchive(records: ArchivedDeathRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEATH_ARCHIVE_KEY, JSON.stringify(records.slice(0, 100)));
  } catch {
    // ignore storage quota errors
  }
}

export function archiveDeceasedCharacter(record: Omit<ArchivedDeathRecord, 'id' | 'archivedAtIso'>): ArchivedDeathRecord {
  const existing = loadDeathArchive();
  const lockKey = computeCharacterLockKey(record.pesel, record.playerName, record.createdAt);
  const found = existing.find(
    (r) =>
      computeCharacterLockKey(r.pesel, r.playerName, r.createdAt) === lockKey ||
      (record.pesel && r.pesel === record.pesel)
  );
  if (found) return found;

  const entry: ArchivedDeathRecord = {
    ...record,
    id: `death_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    archivedAtIso: new Date().toISOString(),
  };
  saveDeathArchive([entry, ...existing]);
  return entry;
}

export function isCharacterLockedDead(
  pesel: string | undefined,
  playerName: string | undefined,
  createdAt: string | undefined
): ArchivedDeathRecord | null {
  const archive = loadDeathArchive();
  if (archive.length === 0) return null;
  const p = (pesel || '').trim();
  const n = (playerName || '').trim().toLowerCase();
  const c = (createdAt || '').trim();

  for (const rec of archive) {
    if (p && rec.pesel && rec.pesel === p) return rec;
    if (n && c && rec.playerName.trim().toLowerCase() === n && rec.createdAt.trim() === c) {
      return rec;
    }
  }
  return null;
}

export function getDeathReasonLabelPL(reason: PermanentDeathReason): string {
  switch (reason) {
    case 'substance_overdose':
      return 'Śmiertelne przedawkowanie / zatrucie substancjami';
    case 'organ_failure':
      return 'Niewydolność narządowa po ciężkim zatruciu';
    case 'medical_complication':
      return 'Powikłania medyczne / zatrzymanie krążenia';
    case 'murdered_in_robbery':
      return 'Nocny napad rabunkowy';
    case 'fatal_car_crash':
    default:
      return 'Śmiertelny wypadek komunikacyjny';
  }
}
