/**
 * Ledger entry definitions for financial & asset transaction history.
 */

export interface LedgerEntry {
  id: string;
  date: string;
  type: 'income' | 'expense';
  category: string;
  title: string;
  amount: number;
  paymentMethod: 'cash' | 'bank';
  note?: string;
}

export function createLedgerEntry(
  entry: Omit<LedgerEntry, 'id'> & { id?: string }
): LedgerEntry {
  return {
    id:
      entry.id ||
      `ledger_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    date: entry.date,
    type: entry.type,
    category: entry.category,
    title: entry.title,
    amount: entry.amount,
    paymentMethod: entry.paymentMethod,
    note: entry.note,
  };
}
