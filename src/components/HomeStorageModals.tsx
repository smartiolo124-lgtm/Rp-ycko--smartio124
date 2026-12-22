import React, { useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Backpack,
  Banknote,
  BedDouble,
  Car,
  Refrigerator,
  Shield,
  ShieldCheck,
  Utensils,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { AnimatedFinancialModal } from './ui/AnimatedFinancialModal';
import { OwnedCar } from '../game/cars';
import { formatPLN } from '../game/catalog';
import {
  consumeFridgeItem,
  depositCashInCar,
  depositCashUnderBed,
  depositItemInCarTrunk,
  getBackpackCount,
  getCarStashedCash,
  getCarTrunkItemCount,
  getCarTrunkItems,
  getEnergolUsageToday,
  getFridgeCount,
  getPlayerBackpack,
  getPlayerFridge,
  getSubstancesState,
  getTableCash,
  getUnderBedCash,
  getUnderBedGear,
  getUnderBedGearCount,
  MAX_CAR_STASH_CASH,
  MAX_CAR_TRUNK_ITEMS,
  MAX_UNDER_BED_CASH,
  moveBackpackItemToFridge,
  moveFridgeItemToBackpack,
  moveMilitariaGearToUnderBed,
  moveUnderBedGearToBackpack,
  placeCashOnTable,
  takeCashFromTable,
  transferSubstanceStash,
  withdrawCashFromCar,
  withdrawCashFromUnderBed,
  withdrawItemFromCarTrunk,
} from '../game/engine';
import { playLiveSfx } from '../game/liveWorld';
import {
  getIntoxicationBadge,
  getZabkaItemById,
  isFridgeStorableItem,
  isUnderBedStorableGear,
  MAX_BACKPACK_CAPACITY,
  MAX_FRIDGE_CAPACITY,
  MAX_UNDER_BED_GEAR_CAPACITY,
} from '../game/realEstate';
import { formatGramsPL, getTotalCarriedDrugGrams } from '../game/substances';
import { SaveGame, StreetSubstanceId } from '../game/types';
import { dispatchInventoryUsedEffect } from './InventoryView';

export function HomeFridgeModal({
  save,
  onUpdateSave,
  onClose,
  onToast,
}: {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
}) {
  const [mobileTab, setMobileTab] = useState<'fridge' | 'backpack'>('fridge');
  const fridgeStacks = getPlayerFridge(save);
  const fridgeCount = getFridgeCount(save);
  const backpackStacks = getPlayerBackpack(save);
  const backpackCount = getBackpackCount(save);
  const restPct = Math.round(typeof save.restLevel === 'number' ? save.restLevel : 92);
  const intoxBadge = getIntoxicationBadge(save.intoxicationLevel || 0);
  const energolToday = getEnergolUsageToday(save);

  const handleConsumeFromFridge = (itemId: string) => {
    const res = consumeFridgeItem(save, itemId);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (res.usedSpec && res.bubbleText) {
      dispatchInventoryUsedEffect(res.usedSpec, res.bubbleText);
    }
    playLiveSfx('cash');
    onToast('ok', res.message ?? 'Skonsumowano produkt z lodówki.');
  };

  const handleMoveToBackpack = (itemId: string, qty: number) => {
    const res = moveFridgeItemToBackpack(save, itemId, qty);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('cash');
    onToast('ok', res.message ?? 'Przeniesiono do Ekwipunku.');
  };

  const handleMoveToFridge = (itemId: string, qty: number) => {
    const res = moveBackpackItemToFridge(save, itemId, qty);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('cash');
    onToast('ok', res.message ?? 'Schowano do lodówki.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-3xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/35 dark:border-cyan-400/40 flex items-center justify-center shrink-0">
              <Refrigerator className="w-5 h-5 text-cyan-600 dark:text-cyan-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Lodówka w mieszkaniu — Zapasy
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Przechowuj jedzenie, napoje, kawę i alkohol poza ograniczonym plecakiem
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Zamknij lodówkę"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Bar */}
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3 font-mono tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-cyan-700 dark:text-cyan-300 font-bold">
              <Refrigerator className="w-3.5 h-3.5" />
              Lodówka: {fridgeCount}/{MAX_FRIDGE_CAPACITY}
            </span>
            <span className="text-slate-400 dark:text-slate-600">·</span>
            <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-bold">
              <Backpack className="w-3.5 h-3.5" />
              Plecak: {backpackCount}/{MAX_BACKPACK_CAPACITY}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span
              className={`font-mono tabular-nums font-bold ${
                restPct < 40 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              <Zap className="w-3 h-3 inline mr-0.5" />
              Wypoczęcie: {restPct}%
            </span>
            <span className="text-slate-400 dark:text-slate-600">·</span>
            <span className="text-slate-700 dark:text-slate-300 font-semibold">{intoxBadge.label}</span>
          </div>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="md:hidden grid grid-cols-2 gap-1.5 p-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40">
          <button
            type="button"
            onClick={() => setMobileTab('fridge')}
            className={`min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              mobileTab === 'fridge'
                ? 'bg-cyan-600 text-white'
                : 'bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Refrigerator className="w-3.5 h-3.5" />
            W lodówce ({fridgeCount})
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('backpack')}
            className={`min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              mobileTab === 'backpack'
                ? 'bg-amber-600 text-white'
                : 'bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Backpack className="w-3.5 h-3.5" />
            Włóż z plecaka ({backpackCount})
          </button>
        </div>

        {/* Dual Pane Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left Pane: Inside Fridge */}
          <div
            className={`space-y-2.5 ${
              mobileTab === 'fridge' ? 'block' : 'hidden md:block'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                🧊 Zawartość lodówki ({fridgeCount}/{MAX_FRIDGE_CAPACITY})
              </p>
            </div>

            {fridgeStacks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/40 p-6 text-center space-y-1.5">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Lodówka jest pusta
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Kup jedzenie, napoje, kawę lub alkohol w Żabce i przenieś je tutaj z plecaka.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {fridgeStacks.map((stack) => {
                  const spec = getZabkaItemById(stack.itemId);
                  if (!spec) return null;
                  const energolBlocked = spec.id === 'energol' && energolToday >= 3;
                  return (
                    <div
                      key={spec.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-2.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xl shrink-0">{spec.icon}</span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {spec.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {spec.effectSummary}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono tabular-nums text-xs font-bold text-cyan-700 dark:text-cyan-300 shrink-0">
                          ×{stack.quantity}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={energolBlocked}
                          onClick={() => handleConsumeFromFridge(spec.id)}
                          className="min-h-[38px] flex-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 px-2.5 py-1.5 text-[11px] font-bold text-white inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Utensils className="w-3 h-3" />
                          {energolBlocked ? 'Limit 3/doba' : spec.actionVerb}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveToBackpack(spec.id, 1)}
                          className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <ArrowUpFromLine className="w-3 h-3 text-amber-600 dark:text-amber-300" />
                          Zabierz 1
                        </button>
                        {stack.quantity > 1 && (
                          <button
                            type="button"
                            onClick={() => handleMoveToBackpack(spec.id, stack.quantity)}
                            className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-2 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 cursor-pointer whitespace-nowrap"
                          >
                            Wszystkie
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Pane: Move from Backpack */}
          <div
            className={`space-y-2.5 ${
              mobileTab === 'backpack' ? 'block' : 'hidden md:block'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                🎒 Twój Ekwipunek ({backpackCount}/{MAX_BACKPACK_CAPACITY})
              </p>
            </div>

            {backpackStacks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/40 p-6 text-center space-y-1.5">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Plecak jest pusty
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Możesz zabrać produkty z lodówki po lewej lub zrobić zakupy w Żabce.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {backpackStacks.map((stack) => {
                  const spec = getZabkaItemById(stack.itemId);
                  if (!spec) return null;
                  const canStore = isFridgeStorableItem(spec);
                  return (
                    <div
                      key={spec.id}
                      className={`rounded-xl border p-2.5 space-y-2 ${
                        canStore
                          ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70'
                          : 'border-slate-200/70 dark:border-slate-800/60 bg-slate-100/70 dark:bg-slate-950/35 opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xl shrink-0">{spec.icon}</span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {spec.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {canStore
                                ? spec.effectSummary
                                : 'Wyroby nikotynowe zostają w plecaku'}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono tabular-nums text-xs font-bold text-amber-700 dark:text-amber-300 shrink-0">
                          ×{stack.quantity}
                        </span>
                      </div>

                      {canStore && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleMoveToFridge(spec.id, 1)}
                            className="min-h-[38px] flex-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 px-2.5 py-1.5 text-[11px] font-bold text-cyan-800 dark:text-cyan-200 inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <ArrowDownToLine className="w-3 h-3" />
                            Schowaj 1
                          </button>
                          {stack.quantity > 1 && (
                            <button
                              type="button"
                              onClick={() => handleMoveToFridge(spec.id, stack.quantity)}
                              className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                            >
                              Schowaj wszystkie ({stack.quantity})
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function UnderBedCashModal({
  isOpen = true,
  save,
  onUpdateSave,
  onClose,
  onToast,
}: {
  isOpen?: boolean;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
}) {
  const [stashTab, setStashTab] = useState<'cash' | 'substances' | 'gear'>('cash');
  const walletCash = Math.max(0, Math.round((save.cashBalance || 0) * 100) / 100);
  const underBedCash = getUnderBedCash(save);
  const sub = getSubstancesState(save);
  const carriedTotalGrams = getTotalCarriedDrugGrams(sub.backpack);
  const stashedTotalGrams = getTotalCarriedDrugGrams(sub.underBedStash);
  const underBedGearStacks = getUnderBedGear(save);
  const underBedGearCount = getUnderBedGearCount(save);
  const backpackCount = getBackpackCount(save);
  const backpackGearStacks = getPlayerBackpack(save).filter((stack) => {
    const spec = getZabkaItemById(stack.itemId);
    return Boolean(spec && isUnderBedStorableGear(spec) && stack.quantity > 0);
  });
  const equippedGear = save.equippedGear;

  const [amountInput, setAmountInput] = useState<string>(
    walletCash > 0 ? String(Math.floor(walletCash)) : underBedCash > 0 ? String(Math.floor(underBedCash)) : '500'
  );

  const parsedAmount = Number(amountInput.replace(',', '.').trim());

  const handleDeposit = (explicitAmount?: number) => {
    const val = typeof explicitAmount === 'number' ? explicitAmount : parsedAmount;
    const res = depositCashUnderBed(save, val);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('cash');
    onToast('ok', res.message ?? 'Schowano gotówkę pod łóżkiem.');
  };

  const handleWithdraw = (explicitAmount?: number) => {
    const val = typeof explicitAmount === 'number' ? explicitAmount : parsedAmount;
    const res = withdrawCashFromUnderBed(save, val);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('cash');
    onToast('ok', res.message ?? 'Wyjęto gotówkę ze skrytki.');
  };

  const handleSubstanceTransfer = (
    id: StreetSubstanceId,
    direction: 'to_bed' | 'to_backpack',
    grams: number
  ) => {
    const res = transferSubstanceStash(save, id, direction, grams);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('cash');
    onToast('ok', res.message ?? 'Przeniesiono towar.');
  };

  const handleMoveGearToBed = (itemId: string, quantity = 1) => {
    const res = moveMilitariaGearToUnderBed(save, itemId, quantity);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('cash');
    onToast('ok', res.message ?? 'Schowano sprzęt pod łóżkiem.');
  };

  const handleMoveGearToBackpack = (itemId: string, quantity = 1) => {
    const res = moveUnderBedGearToBackpack(save, itemId, quantity);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('cash');
    onToast('ok', res.message ?? 'Zabrano sprzęt do Ekwipunku.');
  };

  return (
    <AnimatedFinancialModal
      isOpen={isOpen}
      onClose={onClose}
      zIndexClass="z-50"
      backdropClassName="bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm p-4"
      panelClassName="w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      ariaLabel="Skrytka pod łóżkiem w sypialni"
    >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950/60 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <BedDouble className="w-5 h-5 text-emerald-600 dark:text-emerald-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Skrytka pod łóżkiem w sypialni
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Bezpieczna przed patrolami policji na mieście
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Zamknij skrytkę"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Three-Tab Switcher */}
        <div className="grid grid-cols-3 gap-1.5 p-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 shrink-0">
          <button
            type="button"
            onClick={() => setStashTab('cash')}
            className={`min-h-[40px] rounded-xl px-2 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              stashTab === 'cash'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Banknote className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Gotówka</span>
          </button>
          <button
            type="button"
            onClick={() => setStashTab('substances')}
            className={`min-h-[40px] rounded-xl px-2 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              stashTab === 'substances'
                ? 'bg-slate-900 dark:bg-amber-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Backpack className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Towar ({formatGramsPL(stashedTotalGrams)})</span>
          </button>
          <button
            type="button"
            onClick={() => setStashTab('gear')}
            className={`min-h-[40px] rounded-xl px-2 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              stashTab === 'gear'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Sprzęt ({underBedGearCount})</span>
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto">
          {stashTab === 'cash' ? (() => {
            const freeSpace = Math.max(0, MAX_UNDER_BED_CASH - underBedCash);
            const fillCap = Math.min(walletCash, freeSpace);
            const bedPct = Math.min(100, Math.round((underBedCash / MAX_UNDER_BED_CASH) * 100));
            return (
              <>
                {/* Two Distinct Cash Pools */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-amber-500/35 bg-amber-50 dark:bg-amber-950/25 p-3">
                    <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      Gotówka przy sobie
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatPLN(walletCash)}
                    </p>
                    <p className="mt-0.5 text-[10px] text-amber-800/80 dark:text-amber-200/75 leading-snug">
                      Portfel w górnym pasku. Przepada przy złapaniu przez patrol.
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-500/35 bg-emerald-50 dark:bg-emerald-950/25 p-3">
                    <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      Skrytka pod łóżkiem
                    </p>
                    <p className="mt-1 font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                      {formatPLN(underBedCash)}{' '}
                      <span className="text-[11px] font-medium text-emerald-700/75 dark:text-emerald-300/75">
                        / {formatPLN(MAX_UNDER_BED_CASH)}
                      </span>
                    </p>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-emerald-200 dark:bg-emerald-950 overflow-hidden">
                      <div
                        className={`h-full transition-all ${bedPct >= 100 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                        style={{ width: `${bedPct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[10px] text-emerald-800/80 dark:text-emerald-200/75 leading-snug">
                      Limit 40 000 zł. Nadmiar schowaj w aucie (do 100 tys.) lub połóż na stole w salonie.
                    </p>
                  </div>
                </div>

                {/* Amount Input + Quick Presets */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="under-bed-amount"
                      className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                      Kwota transferu (PLN)
                    </label>
                    <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                      Wolne miejsce: {formatPLN(freeSpace)}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="under-bed-amount"
                      type="number"
                      min={1}
                      step="10"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 pr-14 font-mono text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                      placeholder="Wpisz kwotę..."
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-slate-400">
                      PLN
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[500, 1000, 5000, 10000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAmountInput(String(preset))}
                        className="min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200 cursor-pointer tabular-nums"
                      >
                        {preset.toLocaleString('pl-PL')} zł
                      </button>
                    ))}
                    {walletCash > 0 && freeSpace > 0 && (
                      <button
                        type="button"
                        onClick={() => handleDeposit(fillCap)}
                        className="min-h-[36px] rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 cursor-pointer whitespace-nowrap"
                      >
                        {walletCash <= freeSpace
                          ? `Schowaj WSZYSTKO (${formatPLN(walletCash)})`
                          : `Dopełnij do limitu (+${formatPLN(fillCap)})`}
                      </button>
                    )}
                    {underBedCash > 0 && (
                      <button
                        type="button"
                        onClick={() => handleWithdraw(underBedCash)}
                        className="min-h-[36px] rounded-lg border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-200 cursor-pointer whitespace-nowrap"
                      >
                        Wyjmij WSZYSTKO ({formatPLN(underBedCash)})
                      </button>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={
                      walletCash <= 0 ||
                      freeSpace <= 0 ||
                      !Number.isFinite(parsedAmount) ||
                      parsedAmount <= 0 ||
                      parsedAmount > freeSpace
                    }
                    onClick={() => handleDeposit()}
                    className="min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 px-3 py-2 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowDownToLine className="w-4 h-4 shrink-0" />
                    <span>{freeSpace <= 0 ? 'Limit 40 000 zł osiągnięty' : 'Schowaj pod łóżko'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={underBedCash <= 0 || !Number.isFinite(parsedAmount) || parsedAmount <= 0}
                    onClick={() => handleWithdraw()}
                    className="min-h-[46px] rounded-xl border border-amber-500/50 bg-amber-500/15 dark:bg-amber-600/25 hover:bg-amber-500/25 dark:hover:bg-amber-600/40 disabled:border-slate-200 dark:disabled:border-slate-800 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 px-3 py-2 text-xs font-bold text-amber-900 dark:text-amber-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Banknote className="w-4 h-4 shrink-0" />
                    <span>Wyjmij do portfela</span>
                  </button>
                </div>
              </>
            );
          })() : stashTab === 'substances' ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-[11px] text-emerald-900 dark:text-emerald-200 leading-snug">
                Patrol na mieście może przeszukać wyłącznie Twój <strong>Ekwipunek (przy sobie: {formatGramsPL(carriedTotalGrams)})</strong>. Zapasy schowane pod łóżkiem (<strong>{formatGramsPL(stashedTotalGrams)}</strong>) pozostają bezpieczne w mieszkaniu.
              </div>

              {(
                [
                  {
                    id: 'cannabis' as const,
                    icon: '🌿',
                    label: 'Susz konopny (Marihuana)',
                    bag: sub.backpack.cannabisGrams,
                    bed: sub.underBedStash.cannabisGrams,
                  },
                  {
                    id: 'white_powder' as const,
                    icon: '❄️',
                    label: 'Biały proszek',
                    bag: sub.backpack.whitePowderGrams,
                    bed: sub.underBedStash.whitePowderGrams,
                  },
                ]
              ).map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {entry.icon} {entry.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-lg border border-amber-500/30 bg-amber-50 dark:bg-amber-950/25 px-2.5 py-1.5">
                      <span className="block text-[10px] text-amber-700 dark:text-amber-300">W Ekwipunku</span>
                      <strong className="font-mono text-sm tabular-nums text-slate-900 dark:text-white">
                        {formatGramsPL(entry.bag)}
                      </strong>
                    </div>
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/25 px-2.5 py-1.5">
                      <span className="block text-[10px] text-emerald-700 dark:text-emerald-300">Pod łóżkiem</span>
                      <strong className="font-mono text-sm tabular-nums text-emerald-700 dark:text-emerald-300">
                        {formatGramsPL(entry.bed)}
                      </strong>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={entry.bag < 0.5}
                      onClick={() => handleSubstanceTransfer(entry.id, 'to_bed', Math.min(1, entry.bag))}
                      className="min-h-[38px] rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                    >
                      Schowaj {entry.bag > 0 && entry.bag < 1 ? formatGramsPL(entry.bag) : '1g'}
                    </button>
                    <button
                      type="button"
                      disabled={entry.bag <= 0}
                      onClick={() => handleSubstanceTransfer(entry.id, 'to_bed', entry.bag)}
                      className="min-h-[38px] rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-40 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 cursor-pointer"
                    >
                      Schowaj wszystko
                    </button>
                    <button
                      type="button"
                      disabled={entry.bed < 0.5}
                      onClick={() => handleSubstanceTransfer(entry.id, 'to_backpack', Math.min(1, entry.bed))}
                      className="min-h-[38px] rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                    >
                      Zabierz {entry.bed > 0 && entry.bed < 1 ? formatGramsPL(entry.bed) : '1g'}
                    </button>
                    <button
                      type="button"
                      disabled={entry.bed <= 0}
                      onClick={() => handleSubstanceTransfer(entry.id, 'to_backpack', entry.bed)}
                      className="min-h-[38px] rounded-lg border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-40 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 dark:text-amber-200 cursor-pointer"
                    >
                      Zabierz wszystko
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-[11px] text-emerald-900 dark:text-emerald-200 leading-snug">
                Patrol na mieście przeszukuje tylko Twój <strong>Ekwipunek</strong>. Kominiarki, rękawiczki i noże schowane pod łóżkiem (<strong>{underBedGearCount}/{MAX_UNDER_BED_GEAR_CAPACITY} szt.</strong>) nie zostaną znalezione przy kontroli ulicznej.
              </div>

              {/* Stashed Gear Under Bed */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    🛏️ Schowane pod łóżkiem ({underBedGearCount}/{MAX_UNDER_BED_GEAR_CAPACITY})
                  </h4>
                </div>
                {underBedGearStacks.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-3 text-center text-[11px] text-slate-500 dark:text-slate-400">
                    Brak schowanych kominiarek, rękawiczek ani noży.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {underBedGearStacks.map((stack) => {
                      const spec = getZabkaItemById(stack.itemId);
                      if (!spec) return null;
                      const slotLabel =
                        spec.militariaSlot === 'balaclava'
                          ? 'Kominiarka'
                          : spec.militariaSlot === 'gloves'
                            ? 'Rękawiczki'
                            : 'Nóż';
                      return (
                        <div
                          key={`bed-${stack.itemId}`}
                          className="rounded-xl border border-emerald-500/35 bg-emerald-50/70 dark:bg-emerald-950/20 p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {spec.icon} {spec.name}{' '}
                              <span className="font-mono text-emerald-700 dark:text-emerald-300">
                                ×{stack.quantity}
                              </span>
                            </p>
                            <p className="text-[10px] text-slate-600 dark:text-slate-400 truncate">
                              {slotLabel}
                              {spec.isPack && typeof stack.packUnitsLeft === 'number'
                                ? ` · ${stack.packUnitsLeft}/${spec.packSize || 10} par w paczce`
                                : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={backpackCount >= MAX_BACKPACK_CAPACITY}
                              onClick={() => handleMoveGearToBackpack(stack.itemId, 1)}
                              className="min-h-[34px] rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                            >
                              Zabierz 1
                            </button>
                            {stack.quantity > 1 && (
                              <button
                                type="button"
                                disabled={backpackCount >= MAX_BACKPACK_CAPACITY}
                                onClick={() => handleMoveGearToBackpack(stack.itemId, stack.quantity)}
                                className="min-h-[34px] rounded-lg border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-40 px-2 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-200 cursor-pointer"
                              >
                                Wszystkie
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Storable Gear in Backpack */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    🎒 W Ekwipunku ({backpackCount}/{MAX_BACKPACK_CAPACITY})
                  </h4>
                </div>
                {backpackGearStacks.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-3 text-center text-[11px] text-slate-500 dark:text-slate-400">
                    Nie masz w Ekwipunku kominiarek, rękawiczek ani noży ze Sklepu Militaria.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {backpackGearStacks.map((stack) => {
                      const spec = getZabkaItemById(stack.itemId);
                      if (!spec) return null;
                      const isEquipped =
                        equippedGear?.balaclavaId === spec.id ||
                        equippedGear?.glovesId === spec.id ||
                        equippedGear?.weaponId === spec.id;
                      const slotLabel =
                        spec.militariaSlot === 'balaclava'
                          ? 'Kominiarka'
                          : spec.militariaSlot === 'gloves'
                            ? 'Rękawiczki'
                            : 'Nóż';
                      return (
                        <div
                          key={`bag-${stack.itemId}`}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {spec.icon} {spec.name}{' '}
                              <span className="font-mono text-amber-700 dark:text-amber-300">
                                ×{stack.quantity}
                              </span>
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                              {slotLabel}
                              {isEquipped ? ' · ⚡ Aktualnie założone (schowanie zdejmie z postaci)' : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={underBedGearCount >= MAX_UNDER_BED_GEAR_CAPACITY}
                              onClick={() => handleMoveGearToBed(stack.itemId, 1)}
                              className="min-h-[34px] rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                            >
                              Schowaj 1
                            </button>
                            {stack.quantity > 1 && (
                              <button
                                type="button"
                                disabled={underBedGearCount >= MAX_UNDER_BED_GEAR_CAPACITY}
                                onClick={() => handleMoveGearToBed(stack.itemId, stack.quantity)}
                                className="min-h-[34px] rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-40 px-2 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 cursor-pointer"
                              >
                                Wszystkie
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
    </AnimatedFinancialModal>
  );
}

export function CarCashStashModal({
  isOpen = true,
  save,
  car: carProp,
  onUpdateSave,
  onClose,
  onToast,
}: {
  isOpen?: boolean;
  save: SaveGame;
  car: OwnedCar | null;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
}) {
  const lastCarRef = useRef<OwnedCar | null>(carProp);
  if (carProp) {
    lastCarRef.current = carProp;
  }
  const car = carProp ?? lastCarRef.current;

  const [activeTab, setActiveTab] = useState<'cash' | 'trunk'>('cash');
  const walletCash = Math.max(0, save.cashBalance || 0);
  const carStash = car ? getCarStashedCash(car) : 0;
  const freeSpace = Math.max(0, MAX_CAR_STASH_CASH - carStash);
  const fillCap = Math.min(walletCash, freeSpace);
  const stashPct = Math.min(100, Math.round((carStash / MAX_CAR_STASH_CASH) * 100));
  const trunkItems = car ? getCarTrunkItems(car) : [];
  const trunkCount = car ? getCarTrunkItemCount(car) : 0;
  const backpackStacks = getPlayerBackpack(save);
  const isVehicleUnlocked = !car?.keyProfile?.isLocked;

  const [amountInput, setAmountInput] = useState<string>(
    fillCap > 0 ? String(Math.floor(fillCap)) : carStash > 0 ? String(Math.floor(carStash)) : '2000'
  );
  const parsedAmount = Number(amountInput.replace(',', '.').trim());

  const handleDeposit = (explicitAmount?: number) => {
    if (!car) return;
    const val = typeof explicitAmount === 'number' ? explicitAmount : parsedAmount;
    const res = depositCashInCar(save, car.id, val);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('cash');
    onToast('ok', res.message ?? 'Schowano gotówkę w samochodzie.');
  };

  const handleWithdraw = (explicitAmount?: number) => {
    if (!car) return;
    const val = typeof explicitAmount === 'number' ? explicitAmount : parsedAmount;
    const res = withdrawCashFromCar(save, car.id, val);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('cash');
    onToast('ok', res.message ?? 'Wyjęto gotówkę ze schowka auta.');
  };

  if (!car) return null;

  return (
    <AnimatedFinancialModal
      isOpen={Boolean(isOpen && carProp)}
      onClose={onClose}
      zIndexClass="z-50"
      backdropClassName="bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm p-4"
      panelClassName="w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      ariaLabel="Schowek i bagażnik auta"
    >
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950/60 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/40 flex items-center justify-center shrink-0">
              <Car className="w-5 h-5 text-sky-600 dark:text-sky-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Schowek i bagażnik auta
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {car.config.brand} {car.config.modelName} · Bagażnik {trunkCount}/{MAX_CAR_TRUNK_ITEMS}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Zamknij schowek w aucie"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 pt-3 flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5 bg-slate-50/70 dark:bg-slate-950/30">
          <button
            type="button"
            onClick={() => setActiveTab('cash')}
            className={`flex-1 min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
              activeTab === 'cash'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            💵 Schowek ({formatPLN(carStash)})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('trunk')}
            className={`flex-1 min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
              activeTab === 'trunk'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            🧳 Bagażnik ({trunkCount}/{MAX_CAR_TRUNK_ITEMS})
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto">
          {isVehicleUnlocked && (
            <div className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/35 px-3 py-2 text-[11px] text-rose-800 dark:text-rose-200 leading-snug">
              <strong>⚠️ Auto niezabezpieczone:</strong> drzwi pojazdu są otwarte! Zostawienie gotówki lub przedmiotów w otwartym samochodzie zwiększa ryzyko kradzieży.
            </div>
          )}

          {activeTab === 'cash' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-amber-500/35 bg-amber-50 dark:bg-amber-950/25 p-3">
                  <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    Portfel przy sobie
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatPLN(walletCash)}
                  </p>
                  <p className="mt-0.5 text-[10px] text-amber-800/80 dark:text-amber-200/75 leading-snug">
                    Gotówka noszona przy sobie podczas chodzenia po mieście.
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-500/35 bg-emerald-50 dark:bg-emerald-950/25 p-3">
                  <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    Schowek auta
                  </p>
                  <p className="mt-1 font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                    {formatPLN(carStash)}{' '}
                    <span className="text-[11px] font-medium text-emerald-700/75 dark:text-emerald-300/75">
                      / {formatPLN(MAX_CAR_STASH_CASH)}
                    </span>
                  </p>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-emerald-200 dark:bg-emerald-950 overflow-hidden">
                    <div
                      className={`h-full transition-all ${stashPct >= 100 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                      style={{ width: `${stashPct}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[10px] text-emerald-800/80 dark:text-emerald-200/75 leading-snug">
                    Ukryty schowek pod podłogą bagażnika (przypisany do tego auta).
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-200 leading-snug">
                <strong>Uwaga:</strong> gotówka ukryta w aucie wraca przy sprzedaży, ale w przypadku konfiskaty pojazdu przez policję lub kradzieży auta zostaje utracona razem z zawartością.
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="car-stash-amount"
                    className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Kwota transferu (PLN)
                  </label>
                  <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                    Wolne miejsce: {formatPLN(freeSpace)}
                  </span>
                </div>
                <div className="relative">
                  <input
                    id="car-stash-amount"
                    type="number"
                    min={1}
                    step="100"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 pr-14 font-mono text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    placeholder="Wpisz kwotę..."
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-slate-400">
                    PLN
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[500, 2000, 10000, 25000, 50000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmountInput(String(preset))}
                      className="min-h-[34px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200 cursor-pointer tabular-nums"
                    >
                      {preset.toLocaleString('pl-PL')} zł
                    </button>
                  ))}
                  {walletCash > 0 && freeSpace > 0 && (
                    <button
                      type="button"
                      onClick={() => handleDeposit(fillCap)}
                      className="min-h-[34px] rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 cursor-pointer whitespace-nowrap"
                    >
                      {walletCash <= freeSpace
                        ? `Schowaj WSZYSTKO (${formatPLN(walletCash)})`
                        : `Dopełnij do 100 tys. (+${formatPLN(fillCap)})`}
                    </button>
                  )}
                  {carStash > 0 && (
                    <button
                      type="button"
                      onClick={() => handleWithdraw(carStash)}
                      className="min-h-[34px] rounded-lg border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-200 cursor-pointer whitespace-nowrap"
                    >
                      Wyjmij WSZYSTKO ({formatPLN(carStash)})
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={
                    walletCash <= 0 ||
                    freeSpace <= 0 ||
                    !Number.isFinite(parsedAmount) ||
                    parsedAmount <= 0 ||
                    parsedAmount > freeSpace
                  }
                  onClick={() => handleDeposit()}
                  className="min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 px-3 py-2 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowDownToLine className="w-4 h-4 shrink-0" />
                  <span>{freeSpace <= 0 ? 'Limit 100 000 zł osiągnięty' : 'Schowaj w aucie'}</span>
                </button>
                <button
                  type="button"
                  disabled={carStash <= 0 || !Number.isFinite(parsedAmount) || parsedAmount <= 0}
                  onClick={() => handleWithdraw()}
                  className="min-h-[46px] rounded-xl border border-amber-500/50 bg-amber-500/15 dark:bg-amber-600/25 hover:bg-amber-500/25 dark:hover:bg-amber-600/40 disabled:border-slate-200 dark:disabled:border-slate-800 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 px-3 py-2 text-xs font-bold text-amber-900 dark:text-amber-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Banknote className="w-4 h-4 shrink-0" />
                  <span>Wyjmij do portfela</span>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Przedmioty w bagażniku ({trunkCount}/{MAX_CAR_TRUNK_ITEMS})
                </p>
                {trunkItems.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-center text-xs text-slate-500">
                    Bagażnik jest pusty.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {trunkItems.map((stack) => {
                      const spec = getZabkaItemById(stack.itemId);
                      return (
                        <div
                          key={stack.itemId}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {spec?.icon ?? '📦'} {spec?.name ?? stack.itemId}
                            </p>
                            <p className="text-[10px] text-slate-500 font-mono">
                              Ilość w bagażniku: {stack.quantity} szt.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const res = withdrawItemFromCarTrunk(save, car.id, stack.itemId, 1);
                              if (res.error) {
                                playLiveSfx('lock_miss');
                                onToast('err', res.error);
                              } else {
                                onUpdateSave(res.nextState);
                                playLiveSfx('cash');
                                onToast('ok', res.message || 'Wyjęto przedmiot z bagażnika.');
                              }
                            }}
                            className="shrink-0 rounded-lg bg-amber-600 hover:bg-amber-500 px-2.5 py-1.5 text-[11px] font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ArrowUpFromLine className="w-3.5 h-3.5" />
                            <span>Do plecaka</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Przenieś z plecaka ({backpackStacks.reduce((s, i) => s + i.quantity, 0)} szt.)
                </p>
                {backpackStacks.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-center text-xs text-slate-500">
                    Twój plecak jest pusty.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {backpackStacks.map((stack) => {
                      const spec = getZabkaItemById(stack.itemId);
                      return (
                        <div
                          key={stack.itemId}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {spec?.icon ?? '📦'} {spec?.name ?? stack.itemId}
                            </p>
                            <p className="text-[10px] text-slate-500 font-mono">
                              W plecaku: {stack.quantity} szt.
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={trunkCount >= MAX_CAR_TRUNK_ITEMS}
                            onClick={() => {
                              const res = depositItemInCarTrunk(save, car.id, stack.itemId, 1);
                              if (res.error) {
                                playLiveSfx('lock_miss');
                                onToast('err', res.error);
                              } else {
                                onUpdateSave(res.nextState);
                                playLiveSfx('cash');
                                onToast('ok', res.message || 'Schowano przedmiot w bagażniku.');
                              }
                            }}
                            className="shrink-0 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-400 px-2.5 py-1.5 text-[11px] font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ArrowDownToLine className="w-3.5 h-3.5" />
                            <span>Do bagażnika</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
    </AnimatedFinancialModal>
  );
}

export function HomeTableCashModal({
  isOpen = true,
  save,
  onUpdateSave,
  onClose,
  onToast,
}: {
  isOpen?: boolean;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
}) {
  const walletCash = Math.max(0, save.cashBalance || 0);
  const tableCash = getTableCash(save);

  const pileTierLabel =
    tableCash <= 0
      ? 'Pusty blat'
      : tableCash < 1000
        ? 'Kilka luźnych banknotów'
        : tableCash < 5000
          ? 'Pierwsze pliki banknotów'
          : tableCash < 25000
            ? 'Grube paczki z banderolą'
            : tableCash < 100000
              ? 'Dywan z gotówki na stole'
              : tableCash < 500000
                ? 'Forteca z paczek gotówki'
                : 'Góra gotówki VIP';

  const [amountInput, setAmountInput] = useState<string>(
    walletCash > 0 ? String(Math.floor(walletCash)) : tableCash > 0 ? String(Math.floor(tableCash)) : '1000'
  );
  const parsedAmount = Number(amountInput.replace(',', '.').trim());

  const handlePlace = (explicitAmount?: number) => {
    const val = typeof explicitAmount === 'number' ? explicitAmount : parsedAmount;
    const res = placeCashOnTable(save, val);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('cash');
    onToast('ok', res.message ?? 'Położono gotówkę na stole w salonie.');
  };

  const handleTake = (explicitAmount?: number) => {
    const val = typeof explicitAmount === 'number' ? explicitAmount : parsedAmount;
    const res = takeCashFromTable(save, val);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('cash');
    onToast('ok', res.message ?? 'Zabrano gotówkę ze stołu.');
  };

  return (
    <AnimatedFinancialModal
      isOpen={isOpen}
      onClose={onClose}
      zIndexClass="z-50"
      backdropClassName="bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm p-4"
      panelClassName="w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      ariaLabel="Stół w salonie — gotówka na widoku"
    >
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950/60 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shrink-0">
              <Banknote className="w-5 h-5 text-amber-600 dark:text-amber-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Stół w salonie — gotówka na widoku
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Bez limitu kwoty · {pileTierLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Zamknij widok stołu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 p-3">
              <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                Gotówka przy sobie
              </p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {formatPLN(walletCash)}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                Portfel noszony w mieście.
              </p>
            </div>

            <div className="rounded-xl border border-amber-500/45 bg-amber-50 dark:bg-amber-950/30 p-3">
              <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                <Banknote className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                Na stole w salonie
              </p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-amber-700 dark:text-amber-300">
                {formatPLN(tableCash)}
              </p>
              <p className="mt-0.5 text-[10px] font-semibold text-amber-800/85 dark:text-amber-200/80 leading-snug">
                Stan wizualny: {pileTierLabel}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/75 dark:bg-emerald-950/20 px-3 py-2 text-[11px] text-emerald-900 dark:text-emerald-200 leading-snug">
            Możesz położyć tu <strong>dowolną ilość gotówki</strong> — im wyższa kwota leży na stole, tym większa sterta i paczki banknotów widoczne są bezpośrednio w salonie w grze. (Uwaga: podczas sądowego przeszukania mieszkania policja może zabezpieczyć leżącą na widoku gotówkę.)
          </div>

          <div className="space-y-2">
            <label
              htmlFor="home-table-amount"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              Kwota do położenia lub zabrania (PLN)
            </label>
            <div className="relative">
              <input
                id="home-table-amount"
                type="number"
                min={1}
                step="100"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 pr-14 font-mono text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                placeholder="Wpisz kwotę..."
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-slate-400">
                PLN
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[100, 1000, 5000, 20000, 50000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmountInput(String(preset))}
                  className="min-h-[34px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200 cursor-pointer tabular-nums"
                >
                  {preset.toLocaleString('pl-PL')} zł
                </button>
              ))}
              {walletCash > 0 && (
                <button
                  type="button"
                  onClick={() => handlePlace(walletCash)}
                  className="min-h-[34px] rounded-lg border border-amber-500/45 bg-amber-500/15 hover:bg-amber-500/25 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-200 cursor-pointer whitespace-nowrap"
                >
                  Połóż WSZYSTKO ({formatPLN(walletCash)})
                </button>
              )}
              {tableCash > 0 && (
                <button
                  type="button"
                  onClick={() => handleTake(tableCash)}
                  className="min-h-[34px] rounded-lg border border-emerald-500/45 bg-emerald-500/15 hover:bg-emerald-500/25 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 cursor-pointer whitespace-nowrap"
                >
                  Zabierz WSZYSTKO ({formatPLN(tableCash)})
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              disabled={walletCash <= 0 || !Number.isFinite(parsedAmount) || parsedAmount <= 0}
              onClick={() => handlePlace()}
              className="min-h-[46px] rounded-xl bg-amber-600 hover:bg-amber-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 px-3 py-2 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowDownToLine className="w-4 h-4 shrink-0" />
              <span>Połóż na stół</span>
            </button>
            <button
              type="button"
              disabled={tableCash <= 0 || !Number.isFinite(parsedAmount) || parsedAmount <= 0}
              onClick={() => handleTake()}
              className="min-h-[46px] rounded-xl border border-emerald-500/50 bg-emerald-500/15 dark:bg-emerald-600/25 hover:bg-emerald-500/25 dark:hover:bg-emerald-600/40 disabled:border-slate-200 dark:disabled:border-slate-800 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 px-3 py-2 text-xs font-bold text-emerald-900 dark:text-emerald-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowUpFromLine className="w-4 h-4 shrink-0" />
              <span>Zabierz do portfela</span>
            </button>
          </div>
        </div>
    </AnimatedFinancialModal>
  );
}

