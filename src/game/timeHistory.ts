import { addMonthsISO, diffDaysISO, formatShortDatePL } from './catalog';
import { rewindDays } from './engine';
import type { SaveGame, SlotId } from './types';

const TIME_HISTORY_STORAGE_KEY = 'kapital_zycia_time_history_v1';
const MAX_MEMORY_CHECKPOINTS_PER_SLOT = 45;
const MAX_STORAGE_CHECKPOINTS_PER_SLOT = 14;

export interface TimeCheckpointEntry {
  date: string;
  savedAt: string;
  snapshot: SaveGame;
}

type HistoryStoreMap = Partial<Record<SlotId, TimeCheckpointEntry[]>>;

const memoryStore: HistoryStoreMap = {};
let storageHydrated = false;

function stripHeavyFieldsForStorage(save: SaveGame): SaveGame {
  const {
    customVehicleScenery: _scenery,
    galleryPhotos: _photos,
    ...rest
  } = save;
  return rest as SaveGame;
}

function hydrateHeavyFieldsFromCurrent(snapshot: SaveGame, current: SaveGame): SaveGame {
  return {
    ...snapshot,
    customVehicleScenery:
      snapshot.customVehicleScenery ?? current.customVehicleScenery,
    galleryPhotos:
      Array.isArray(snapshot.galleryPhotos)
        ? snapshot.galleryPhotos
        : current.galleryPhotos,
  };
}

function hydrateFromStorageOnce(): void {
  if (storageHydrated) return;
  storageHydrated = true;
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(TIME_HISTORY_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as HistoryStoreMap;
    if (!parsed || typeof parsed !== 'object') return;
    ([1, 2, 3] as SlotId[]).forEach((slotId) => {
      const list = parsed[slotId];
      if (Array.isArray(list)) {
        memoryStore[slotId] = list.filter(
          (item): item is TimeCheckpointEntry =>
            Boolean(
              item &&
                typeof item.date === 'string' &&
                item.snapshot &&
                typeof item.snapshot.currentDate === 'string'
            )
        );
      }
    });
  } catch {
    // Ignore malformed localStorage cache
  }
}

function persistToStorage(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const compactPayload: HistoryStoreMap = {};
  ([1, 2, 3] as SlotId[]).forEach((slotId) => {
    const entries = memoryStore[slotId];
    if (entries && entries.length > 0) {
      compactPayload[slotId] = entries
        .slice(-MAX_STORAGE_CHECKPOINTS_PER_SLOT)
        .map((entry) => ({
          date: entry.date,
          savedAt: entry.savedAt,
          snapshot: stripHeavyFieldsForStorage(entry.snapshot),
        }));
    }
  });

  // Try saving; if quota is tight, progressively trim oldest snapshots
  for (let limit = MAX_STORAGE_CHECKPOINTS_PER_SLOT; limit >= 2; limit -= 3) {
    try {
      const trimmed: HistoryStoreMap = {};
      ([1, 2, 3] as SlotId[]).forEach((slotId) => {
        const list = compactPayload[slotId];
        if (list && list.length > 0) {
          trimmed[slotId] = list.slice(-limit);
        }
      });
      window.localStorage.setItem(TIME_HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
      return;
    } catch {
      // Retry with smaller checkpoint retention
    }
  }
}

export function clearSlotTimeCheckpoints(slotId: SlotId): void {
  hydrateFromStorageOnce();
  delete memoryStore[slotId];
  persistToStorage();
}

export function recordTimeCheckpoint(slotId: SlotId, save: SaveGame): void {
  if (!save || save.careerEnded || !save.currentDate) return;
  hydrateFromStorageOnce();

  const existing = memoryStore[slotId] ? [...memoryStore[slotId]!] : [];
  const filtered = existing.filter((entry) => entry.date !== save.currentDate);
  filtered.push({
    date: save.currentDate,
    savedAt: new Date().toISOString(),
    snapshot: save,
  });
  filtered.sort((a, b) => a.date.localeCompare(b.date));
  memoryStore[slotId] = filtered.slice(-MAX_MEMORY_CHECKPOINTS_PER_SLOT);
  persistToStorage();
}

export function rewindWithSyncedHistory(
  slotId: SlotId,
  currentSave: SaveGame,
  unit: 'day' | 'month',
  reasonLabel?: string
): {
  nextSave: SaveGame;
  restoredFromSnapshot: boolean;
} {
  hydrateFromStorageOnce();
  if (currentSave.careerEnded) {
    return { nextSave: currentSave, restoredFromSnapshot: false };
  }

  const fallbackRewound = rewindDays(currentSave, unit, reasonLabel);
  if (fallbackRewound === currentSave) {
    return { nextSave: currentSave, restoredFromSnapshot: false };
  }

  const targetDate = fallbackRewound.currentDate;
  const entries = memoryStore[slotId] || [];

  // 1. Exact checkpoint match for targetDate
  let matched = entries.find((e) => e.date === targetDate);

  // 2. For monthly rewind right after a "+30 dni" skip, match the exact pre-skip date
  if (
    !matched &&
    unit === 'month' &&
    currentSave.lastSummary &&
    currentSave.lastSummary.toDate === currentSave.currentDate &&
    currentSave.lastSummary.daysAdvanced >= 28 &&
    currentSave.lastSummary.daysAdvanced <= 31
  ) {
    matched = entries.find((e) => e.date === currentSave.lastSummary!.fromDate);
  }

  // 3. For monthly rewind, accept closest checkpoint within ±2 calendar days of targetDate
  if (!matched && unit === 'month') {
    const targetMinus2 = addMonthsISO(currentSave.currentDate, -1);
    const candidates = entries.filter((e) => {
      if (e.date >= currentSave.currentDate) return false;
      const diff = Math.abs(diffDaysISO(targetMinus2, e.date));
      return diff <= 2;
    });
    if (candidates.length > 0) {
      candidates.sort(
        (a, b) =>
          Math.abs(diffDaysISO(targetMinus2, a.date)) -
          Math.abs(diffDaysISO(targetMinus2, b.date))
      );
      matched = candidates[0];
    }
  }

  if (!matched) {
    return { nextSave: fallbackRewound, restoredFromSnapshot: false };
  }

  const restoredBase = hydrateHeavyFieldsFromCurrent(matched.snapshot, currentSave);
  const restoredDate = restoredBase.currentDate;
  const daysRewound = Math.max(1, diffDaysISO(restoredDate, currentSave.currentDate));
  const currentTotalLiquid =
    (typeof currentSave.bankBalance === 'number'
      ? currentSave.bankBalance
      : currentSave.balance) + (currentSave.cashBalance || 0);
  const restoredTotalLiquid =
    (typeof restoredBase.bankBalance === 'number'
      ? restoredBase.bankBalance
      : restoredBase.balance) + (restoredBase.cashBalance || 0);
  const netCashChange = Math.round((restoredTotalLiquid - currentTotalLiquid) * 100) / 100;

  // Prune checkpoints strictly newer than the restored date so future timeline stays clean
  memoryStore[slotId] = entries.filter((e) => e.date <= restoredDate);
  persistToStorage();

  const label =
    reasonLabel ||
    (unit === 'month'
      ? 'Cofnięcie czasu: -1 miesiąc'
      : 'Cofnięcie czasu: -1 dzień');

  const nextSave: SaveGame = {
    ...restoredBase,
    slotId,
    lastSummary: {
      fromDate: currentSave.currentDate,
      toDate: restoredDate,
      daysAdvanced: -daysRewound,
      reasonLabel: label,
      netCashChange,
      highlights: [
        `Zsynchronizowano stan konta, gotówki, pożyczek, giełdy, postępów i wydarzeń do stanu z dnia ${formatShortDatePL(restoredDate)}.`,
      ],
    },
    lastSavedAt: new Date().toISOString(),
  };

  return { nextSave, restoredFromSnapshot: true };
}
