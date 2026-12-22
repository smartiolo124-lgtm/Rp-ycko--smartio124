import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Lock, ShieldCheck, X } from 'lucide-react';
import { formatPLN } from '../game/catalog';
import {
  buyOrUpgradeSafe,
  depositCashToSafe,
  getOwnedSafeSpec,
  getPlayerSafeState,
  SAFE_CATALOG,
  withdrawCashFromSafe,
} from '../game/nightMuggingAndSafes';
import type { SafeTierId, SaveGame } from '../game/types';
import { AnimatedFinancialModal } from './ui/AnimatedFinancialModal';

interface SafeModalProps {
  isOpen: boolean;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onClose: () => void;
}

export const SafeModal: React.FC<SafeModalProps> = ({
  isOpen,
  save,
  onUpdateSave,
  onToast,
  onClose,
}) => {
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');
  const [amountInput, setAmountInput] = useState('1000');

  const safeState = getPlayerSafeState(save);
  const ownedSpec = getOwnedSafeSpec(save);
  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = Math.max(0, Math.floor(save.cashBalance ?? 0));
  const usedPct = ownedSpec
    ? Math.min(100, Math.round((safeState.storedCash / ownedSpec.maxCashCapacity) * 100))
    : 0;

  const handleBuy = (id: SafeTierId) => {
    const res = buyOrUpgradeSafe(save, id, payMethod);
    if (res.error) {
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) onToast('ok', res.message);
  };

  const handleDeposit = (amt: number) => {
    const res = depositCashToSafe(save, amt);
    if (res.error) {
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) onToast('ok', res.message);
  };

  const handleWithdraw = (amt: number) => {
    const res = withdrawCashFromSafe(save, amt);
    if (res.error) {
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) onToast('ok', res.message);
  };

  const parsedAmount = Math.max(0, Math.floor(Number(amountInput) || 0));

  return (
    <AnimatedFinancialModal
      isOpen={isOpen}
      onClose={onClose}
      zIndexClass="z-[90]"
      backdropClassName="bg-slate-950/85 backdrop-blur-sm p-3 sm:p-4"
      panelClassName="w-full max-w-2xl rounded-2xl border border-emerald-500/45 bg-slate-950 text-slate-100 shadow-2xl max-h-[90vh] overflow-y-auto"
      ariaLabel="Sejf domowy i ochrona gotówki"
    >
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center">
              <Lock className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white">Sejf domowy i ochrona gotówki</h3>
              <p className="text-xs text-slate-400">
                Gotówka schowana w sejfie jest bezpieczna podczas nocnych spacerów i napadów.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Active Safe Storage Controls */}
          {ownedSpec ? (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/20 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                    Twój sejf · {ownedSpec.classLabel}
                  </p>
                  <p className="text-base font-black text-white">
                    {ownedSpec.icon} {ownedSpec.name}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-slate-400">W sejfie</p>
                  <p className="font-mono text-lg font-black text-emerald-300">
                    {formatPLN(safeState.storedCash)}
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Zapełnienie sejfu ({usedPct}%)</span>
                  <span className="font-mono">Limit: {formatPLN(ownedSpec.maxCashCapacity)}</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all"
                    style={{ width: `${usedPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg bg-slate-900/70 border border-slate-800 px-3 py-2">
                <span className="text-slate-400">Wolna gotówka w portfelu:</span>
                <span className="font-mono font-bold text-amber-300">{formatPLN(cashBal)}</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="number"
                  min={1}
                  step={100}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-mono text-white"
                  placeholder="Kwota w PLN"
                />
                <button
                  type="button"
                  onClick={() => handleDeposit(parsedAmount)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-black text-white cursor-pointer"
                >
                  <ArrowDownLeft className="w-4 h-4" />
                  Schowaj
                </button>
                <button
                  type="button"
                  onClick={() => handleWithdraw(parsedAmount)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/50 bg-amber-950/40 hover:bg-amber-900/50 px-4 py-2 text-xs font-black text-amber-200 cursor-pointer"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  Wyjmij
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[1000, 5000, 10000, 50000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAmountInput(String(v))}
                    className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-[11px] font-mono text-slate-300 cursor-pointer"
                  >
                    {formatPLN(v)}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleDeposit(Math.min(cashBal, Math.max(0, ownedSpec.maxCashCapacity - safeState.storedCash)))}
                  className="rounded-lg border border-emerald-500/50 bg-emerald-950/40 hover:bg-emerald-900/60 px-2.5 py-1 text-[11px] font-bold text-emerald-300 cursor-pointer"
                >
                  Schowaj max
                </button>
                <button
                  type="button"
                  onClick={() => handleWithdraw(safeState.storedCash)}
                  className="rounded-lg border border-amber-500/40 bg-amber-950/30 hover:bg-amber-900/50 px-2.5 py-1 text-[11px] font-bold text-amber-300 cursor-pointer"
                >
                  Wyjmij wszystko
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-950/25 px-4 py-3 text-xs text-amber-100">
              <ShieldCheck className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
              <p>
                Nie masz jeszcze sejfu. Wolna gotówka w portfelu ({formatPLN(cashBal)}) może być zagrożona, gdy idziesz nocą pieszo po ciemnych uliczkach miasta. Kup sejf poniżej, aby bezpiecznie przechowywać gotówkę!
              </p>
            </div>
          )}

          {/* Safe Shop / Upgrades */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
                Sklep z sejfami i ulepszenia
              </h4>
              <div className="flex items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPayMethod('bank')}
                  className={`rounded-lg px-2.5 py-1 font-bold cursor-pointer ${
                    payMethod === 'bank'
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}
                >
                  Konto ({formatPLN(bankBal)})
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod('cash')}
                  className={`rounded-lg px-2.5 py-1 font-bold cursor-pointer ${
                    payMethod === 'cash'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}
                >
                  Gotówka ({formatPLN(cashBal)})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SAFE_CATALOG.map((s) => {
                const isOwned = ownedSpec?.id === s.id;
                const isLower = ownedSpec ? s.maxCashCapacity < ownedSpec.maxCashCapacity : false;
                return (
                  <div
                    key={s.id}
                    className={`rounded-xl border ${s.accentClass} bg-slate-900/70 p-3.5 flex flex-col justify-between gap-3`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-black text-white">
                          {s.icon} {s.name}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">{s.classLabel}</span>
                      </div>
                      <p className="text-xs font-mono font-bold text-emerald-300">
                        Pojemność: do {formatPLN(s.maxCashCapacity)}
                      </p>
                      <p className="text-[11px] text-slate-400 leading-snug">{s.description}</p>
                    </div>
                    <button
                      type="button"
                      disabled={isOwned || isLower}
                      onClick={() => handleBuy(s.id)}
                      className={`w-full rounded-xl px-3 py-2 text-xs font-black transition ${
                        isOwned
                          ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 cursor-default'
                          : isLower
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                      }`}
                    >
                      {isOwned
                        ? 'Posiadasz'
                        : isLower
                          ? 'Masz większy sejf'
                          : ownedSpec
                            ? `Ulepsz · ${formatPLN(s.price)}`
                            : `Kup sejf · ${formatPLN(s.price)}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
    </AnimatedFinancialModal>
  );
};
