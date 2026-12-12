import React, { useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Banknote,
  Bike,
  Car,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Vault,
  Wallet,
  Warehouse,
  X,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import {
  buyHideout,
  depositCashToHideout,
  getGarageCapacity,
  getHideoutState,
  getHideoutTotalCapacity,
  getPrisonState,
  retrieveBikeFromHideout,
  retrieveCarFromHideout,
  sellBikeFromHideoutToFence,
  sellCarFromHideoutToFence,
  setActiveHideout,
  storeBikeInHideout,
  storeCarInHideout,
  withdrawCashFromHideout,
} from '../game/engine';
import { getHideoutById, HIDEOUTS_CATALOG } from '../game/realEstate';
import { HideoutId, SaveGame } from '../game/types';

type HideoutTab = 'catalog' | 'vault' | 'cars' | 'bikes';

interface HideoutViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  compact?: boolean;
  allowCashPayment?: boolean;
  onClose?: () => void;
}

export const HideoutView: React.FC<HideoutViewProps> = ({
  save,
  onUpdateSave,
  compact = false,
  allowCashPayment = true,
  onClose,
}) => {
  const hideout = getHideoutState(save);
  const cap = getHideoutTotalCapacity(save);
  const hasHideout = hideout.ownedHideoutIds.length > 0;
  const activeSpec = getHideoutById(hideout.activeHideoutId);

  const [activeTab, setActiveTab] = useState<HideoutTab>(hasHideout ? 'vault' : 'catalog');
  const [payMethod, setPayMethod] = useState<'cash' | 'bank'>(allowCashPayment ? 'cash' : 'bank');
  const [fenceDest, setFenceDest] = useState<'hideout' | 'wallet'>('hideout');
  const [cashInput, setCashInput] = useState<string>('5000');
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const effectivePayMethod: 'cash' | 'bank' = allowCashPayment ? payMethod : 'bank';

  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = Math.max(0, Math.round((save.cashBalance || 0) * 100) / 100);
  const cityGarageCap = getGarageCapacity(save);
  const kosaBonus = getPrisonState(save).kosaContactUnlocked;

  const cityCars = [...(save.ownedCars || [])].sort(
    (a, b) => Number(Boolean(b.isStolenUnregistered)) - Number(Boolean(a.isStolenUnregistered))
  );
  const cityBikes = [...(save.ownedBikes || [])].sort(
    (a, b) => Number(Boolean(b.isStolen)) - Number(Boolean(a.isStolen))
  );

  const parsedCash = Number(cashInput.replace(',', '.').replace(/\s+/g, '').trim());
  const cashFillPct = cap.cashLimit > 0 ? Math.min(100, (hideout.storedCash / cap.cashLimit) * 100) : 0;

  const handleBuy = (id: HideoutId) => {
    const res = buyHideout(save, id, effectivePayMethod);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Kupiono dziuplę poza miastem.' });
  };

  const handleSetActive = (id: HideoutId) => {
    const res = setActiveHideout(save, id);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Zmieniono aktywną dziuplę.' });
  };

  const handleDepositCash = (explicit?: number) => {
    const amount = typeof explicit === 'number' ? explicit : parsedCash;
    const res = depositCashToHideout(save, amount);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Schowano gotówkę w dziupli.' });
  };

  const handleWithdrawCash = (explicit?: number) => {
    const amount = typeof explicit === 'number' ? explicit : parsedCash;
    const res = withdrawCashFromHideout(save, amount);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Wyjęto gotówkę ze skrytki w dziupli.' });
  };

  const handleStoreCar = (carId: string) => {
    const res = storeCarInHideout(save, carId);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Schowano auto w dziupli.' });
  };

  const handleRetrieveCar = (carId: string) => {
    const res = retrieveCarFromHideout(save, carId);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Wyprowadzono auto do garażu.' });
  };

  const handleSellCar = (carId: string) => {
    const res = sellCarFromHideoutToFence(save, carId, fenceDest);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Sprzedano auto u pasera.' });
  };

  const handleStoreBike = (bikeId: string) => {
    const res = storeBikeInHideout(save, bikeId);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Schowano rower w dziupli.' });
  };

  const handleRetrieveBike = (bikeId: string) => {
    const res = retrieveBikeFromHideout(save, bikeId);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Wyjęto rower do Rowerowni.' });
  };

  const handleSellBike = (bikeId: string) => {
    const res = sellBikeFromHideoutToFence(save, bikeId, fenceDest);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Sprzedano rower u pasera.' });
  };

  const freeCashSpace = Math.max(0, Math.round((cap.cashLimit - hideout.storedCash) * 100) / 100);
  const maxDepositNow = Math.min(cashBal, freeCashSpace);

  const innerContent = (
    <div className={compact ? 'space-y-3' : 'space-y-5'}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-600/15 border border-amber-500/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Warehouse className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className={`font-display font-bold text-slate-900 dark:text-white truncate ${compact ? 'text-base' : 'text-xl'}`}>
              Dziuple Poza Miastem
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeSpec
                ? `Baza: ${activeSpec.name} (${activeSpec.locationLabel})`
                : 'Kup ukrytą dziuplę poza miastem na skradzione auta, rowery i gotówkę'}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
            aria-label="Zamknij dziuplę"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Summary Stats Row */}
      <div className={`grid gap-2.5 ${compact ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'}`}>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Warehouse className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            Posiadane dziuple
          </p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
            {hideout.ownedHideoutIds.length} / {HIDEOUTS_CATALOG.length}
          </p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
            Pojemności wszystkich dziupli sumują się
          </p>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/25 p-3">
          <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
            <Vault className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            Gotówka w dziupli
          </p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
            {formatPLN(hideout.storedCash)}
          </p>
          <p className="text-[10px] text-emerald-700/80 dark:text-emerald-300/75 font-mono tabular-nums truncate">
            Limit sejfu: {formatPLN(cap.cashLimit)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Car className="w-3.5 h-3.5 text-sky-500 shrink-0" />
            Garaż (skradzione auta)
          </p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
            {hideout.storedCars.length} / ∞
          </p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
            W garażu miejskim: {(save.ownedCars || []).length}/{cityGarageCap}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Bike className="w-3.5 h-3.5 text-violet-500 shrink-0" />
            Magazyn rowerów
          </p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
            {hideout.storedBikes.length} / {cap.bikeSlots}
          </p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
            W Rowerowni: {(save.ownedBikes || []).length} szt.
          </p>
        </div>
      </div>

      {/* Feedback Banner */}
      {notice && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            notice.ok
              ? 'border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
              : 'border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2.5">
        {([
          { id: 'catalog', label: `🏚️ Kup Dziuple (${hideout.ownedHideoutIds.length}/${HIDEOUTS_CATALOG.length})` },
          { id: 'vault', label: `💵 Skrytka (${formatPLN(hideout.storedCash)})` },
          { id: 'cars', label: `🚗 Auta (${hideout.storedCars.length}/${cap.carSlots})` },
          { id: 'bikes', label: `🚲 Rowery (${hideout.storedBikes.length}/${cap.bikeSlots})` },
        ] as Array<{ id: HideoutTab; label: string }>).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: BUY & UPGRADE HIDEOUTS OUTSIDE THE CITY */}
      {activeTab === 'catalog' && (
        <div className="space-y-3.5">
          {/* Payment method selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3">
            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
              <p className="font-semibold text-slate-900 dark:text-white">
                Metoda płatności za zakup dziupli poza miastem
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {allowCashPayment && (
                  <>
                    Portfel: <strong className="font-mono text-emerald-700 dark:text-emerald-400">{formatPLN(cashBal)}</strong> ·{' '}
                  </>
                )}
                mBank:{' '}
                <strong className="font-mono text-slate-900 dark:text-white">{formatPLN(bankBal)}</strong>
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-0.5 text-[11px] font-semibold">
              {allowCashPayment && (
                <button
                  type="button"
                  onClick={() => setPayMethod('cash')}
                  className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer ${
                    effectivePayMethod === 'cash'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  💵 Gotówka (bez śladu)
                </button>
              )}
              <button
                type="button"
                onClick={() => setPayMethod('bank')}
                className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer ${
                  effectivePayMethod === 'bank'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                🏦 Przelew mBank
              </button>
            </div>
          </div>

          {/* Hideouts Catalog Grid */}
          <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
            {HIDEOUTS_CATALOG.map((spec) => {
              const isOwned = hideout.ownedHideoutIds.includes(spec.id);
              const isActive = hideout.activeHideoutId === spec.id;
              const availableFunds = effectivePayMethod === 'cash' ? cashBal : bankBal;
              const canAfford = availableFunds >= spec.buyPrice;

              return (
                <div
                  key={spec.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                    isActive
                      ? 'border-amber-500 bg-amber-50/40 dark:bg-amber-950/20'
                      : isOwned
                        ? 'border-emerald-500/50 bg-emerald-50/30 dark:bg-emerald-950/15'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                          Poziom {spec.tier} · Poza miastem
                        </span>
                        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                          {spec.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {spec.locationLabel}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                          {formatPLN(spec.buyPrice)}
                        </p>
                        {isOwned && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3 h-3" />
                            {isActive ? 'Główna baza' : 'Kupiona'}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {spec.subtitle}
                    </p>

                    {/* Capacity Badges */}
                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-1.5 px-1">
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400">Auta</span>
                        <strong className="font-mono text-xs text-slate-900 dark:text-white">
                          +{spec.carSlots} szt.
                        </strong>
                      </div>
                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-1.5 px-1">
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400">Rowery</span>
                        <strong className="font-mono text-xs text-slate-900 dark:text-white">
                          +{spec.bikeSlots} szt.
                        </strong>
                      </div>
                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-1.5 px-1">
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400">Sejf</span>
                        <strong className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                          +{(spec.cashLimit / 1000).toLocaleString('pl-PL')}k zł
                        </strong>
                      </div>
                    </div>

                    <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                      {spec.features.map((f) => (
                        <li key={f} className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {isOwned ? (
                    <button
                      type="button"
                      disabled={isActive}
                      onClick={() => handleSetActive(spec.id)}
                      className={`w-full rounded-xl py-2.5 text-xs font-bold transition-colors ${
                        isActive
                          ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 cursor-default'
                          : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 cursor-pointer'
                      }`}
                    >
                      {isActive ? '✓ Aktualna główna dziupla' : 'Ustaw jako główną bazę'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleBuy(spec.id)}
                      className={`w-full rounded-xl py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                        canAfford
                          ? 'bg-amber-600 hover:bg-amber-500 text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {canAfford
                        ? `Kup dziuplę za ${formatPLN(spec.buyPrice)} (${effectivePayMethod === 'cash' ? 'gotówką' : 'mBank'})`
                        : `Brak środków — potrzebujesz ${formatPLN(spec.buyPrice)}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: CASH VAULT IN HIDEOUT */}
      {activeTab === 'vault' && (
        <div className="space-y-4">
          {!hasHideout ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
              <Vault className="w-9 h-9 mx-auto text-amber-500" />
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Nie posiadasz jeszcze żadnej dziupli poza miastem
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Kup swoją pierwszą dziuplę (już od 38 000 zł), aby bezpiecznie chować w niej gotówkę z dala od policji i Urzędu Skarbowego oraz przechowywać skradzione auta i rowery.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('catalog')}
                className="rounded-xl bg-amber-600 hover:bg-amber-500 text-white px-4 py-2.5 text-xs font-bold cursor-pointer"
              >
                Przejdź do zakupu dziupli
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-amber-500/35 bg-amber-50 dark:bg-amber-950/25 p-3.5">
                  <p className="text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                    <Wallet className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    Gotówka przy sobie (Portfel)
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatPLN(cashBal)}
                  </p>
                  <p className="mt-1 text-[11px] text-amber-800/80 dark:text-amber-200/75">
                    Ryzyko konfiskaty podczas zatrzymania przez patrol policji.
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/25 p-3.5">
                  <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Skrytka / Sejf w Dziupli
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                    {formatPLN(hideout.storedCash)}
                  </p>
                  <div className="mt-2 space-y-1">
                    <div className="h-2 rounded-full bg-emerald-200/70 dark:bg-emerald-950 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all"
                        style={{ width: `${cashFillPct}%` }}
                      />
                    </div>
                    <p className="text-[10px] font-mono text-emerald-800/80 dark:text-emerald-300/80">
                      Zapełnienie: {formatPLN(hideout.storedCash)} / {formatPLN(cap.cashLimit)} (wolne: {formatPLN(freeCashSpace)})
                    </p>
                  </div>
                </div>
              </div>

              {/* Amount Input + Quick Presets */}
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Kwota do schowania lub wyjęcia (PLN)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="number"
                    min={1}
                    step={100}
                    value={cashInput}
                    onChange={(e) => setCashInput(e.target.value)}
                    placeholder="np. 5000"
                    className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 font-mono text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[1000, 5000, 25000, 100000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setCashInput(String(preset))}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-2.5 py-2 text-[11px] font-mono font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        {preset.toLocaleString('pl-PL')}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Primary Deposit / Withdraw Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={cashBal <= 0 || !Number.isFinite(parsedCash) || parsedCash <= 0 || freeCashSpace <= 0}
                    onClick={() => handleDepositCash()}
                    className="min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-4 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <ArrowDownToLine className="w-4 h-4" />
                    Schowaj w Dziupli
                  </button>
                  <button
                    type="button"
                    disabled={hideout.storedCash <= 0 || !Number.isFinite(parsedCash) || parsedCash <= 0}
                    onClick={() => handleWithdrawCash()}
                    className="min-h-[44px] rounded-xl bg-slate-900 dark:bg-slate-100 hover:opacity-90 disabled:opacity-50 text-white dark:text-slate-900 px-4 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <ArrowUpFromLine className="w-4 h-4" />
                    Wyjmij do portfela
                  </button>
                </div>

                {/* All-in shortcuts */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={maxDepositNow <= 0}
                    onClick={() => handleDepositCash(maxDepositNow)}
                    className="rounded-lg border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 disabled:opacity-45 px-3 py-2 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 cursor-pointer"
                  >
                    Schowaj WSZYSTKO ({formatPLN(maxDepositNow)})
                  </button>
                  <button
                    type="button"
                    disabled={hideout.storedCash <= 0}
                    onClick={() => handleWithdrawCash(hideout.storedCash)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 px-3 py-2 text-[11px] font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    Wyjmij WSZYSTKO ({formatPLN(hideout.storedCash)})
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: STOLEN CARS GARAGE IN HIDEOUT */}
      {activeTab === 'cars' && (
        <div className="space-y-4">
          {!hasHideout ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
              <Car className="w-9 h-9 mx-auto text-sky-500" />
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Kup dziuplę, aby przechowywać skradzione auta poza miastem
              </h3>
              <button
                type="button"
                onClick={() => setActiveTab('catalog')}
                className="rounded-xl bg-amber-600 hover:bg-amber-500 text-white px-4 py-2.5 text-xs font-bold cursor-pointer"
              >
                Zobacz dostępne dziuple
              </button>
            </div>
          ) : (
            <>
              {/* Fence Payout Destination Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-3.5 py-2.5 text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  Wypłata ze sprzedaży paserowi z dziupli:
                </span>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setFenceDest('hideout')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      fenceDest === 'hideout'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Prosto do sejfu dziupli
                  </button>
                  <button
                    type="button"
                    onClick={() => setFenceDest('wallet')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      fenceDest === 'wallet'
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Do portfela
                  </button>
                </div>
              </div>

              {/* Cars currently stored in Hideout */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Auta ukryte w Garażu Dziupli ({hideout.storedCars.length} szt. · bez limitu ∞)
                  </h3>
                </div>

                {hideout.storedCars.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                    Garaż w dziupli jest pusty. Możesz tu schować skradzione auta z Garażu miejskiego albo odwozić je prosto z akcji!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {hideout.storedCars.map((car) => {
                      const baseFence = Math.max(800, Math.round((car.currentValue || 12000) * 0.65));
                      const fenceVal = kosaBonus ? Math.round((baseFence * 1.15) / 10) * 10 : baseFence;
                      return (
                        <div
                          key={car.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="w-3 h-3 rounded-full border border-slate-400/50 shrink-0"
                                style={{ backgroundColor: car.config.paintHex }}
                              />
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {car.config.brand} {car.config.modelName} ({car.year})
                              </p>
                              {car.isStolenUnregistered && (
                                <span className="rounded px-1.5 py-0.5 text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                                  SKRADZIONE
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                              Tablica: {car.plateNumber} · Wartość: {formatPLN(car.currentValue)} · {car.config.hp} KM
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleRetrieveCar(car.id)}
                              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                            >
                              Wyprowadź do miasta
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSellCar(car.id)}
                              className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Banknote className="w-3.5 h-3.5" />
                              Paser (+{formatPLN(fenceVal)})
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Move Cars from City Garage to Hideout */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Schowaj auto z Garażu miejskiego do Dziupli ({cityCars.length})
                </h3>
                {cityCars.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Nie masz obecnie żadnych aut w miejskim garażu.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {cityCars.map((car) => (
                      <div
                        key={car.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="w-3 h-3 rounded-full border border-slate-400/50 shrink-0"
                              style={{ backgroundColor: car.config.paintHex }}
                            />
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {car.config.brand} {car.config.modelName} ({car.year})
                            </p>
                            {car.isStolenUnregistered && (
                              <span className="rounded px-1.5 py-0.5 text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                                SKRADZIONE
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                            Tablica: {car.plateNumber} · Wartość: {formatPLN(car.currentValue)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleStoreCar(car.id)}
                          className="rounded-lg bg-amber-600 hover:bg-amber-500 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          Schowaj w Dziupli (∞)
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 4: STOLEN BIKES STORAGE IN HIDEOUT */}
      {activeTab === 'bikes' && (
        <div className="space-y-4">
          {!hasHideout ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
              <Bike className="w-9 h-9 mx-auto text-violet-500" />
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Kup dziuplę, aby przechowywać skradzione rowery poza miastem
              </h3>
              <button
                type="button"
                onClick={() => setActiveTab('catalog')}
                className="rounded-xl bg-amber-600 hover:bg-amber-500 text-white px-4 py-2.5 text-xs font-bold cursor-pointer"
              >
                Zobacz dostępne dziuple
              </button>
            </div>
          ) : (
            <>
              {/* Fence Payout Destination Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-3.5 py-2.5 text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  Wypłata ze sprzedaży roweru paserowi:
                </span>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setFenceDest('hideout')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      fenceDest === 'hideout'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Prosto do sejfu dziupli
                  </button>
                  <button
                    type="button"
                    onClick={() => setFenceDest('wallet')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      fenceDest === 'wallet'
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Do portfela
                  </button>
                </div>
              </div>

              {/* Bikes currently stored in Hideout */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Rowery ukryte w Dziupli ({hideout.storedBikes.length}/{cap.bikeSlots})
                  </h3>
                  {hideout.storedBikes.length >= cap.bikeSlots && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('catalog')}
                      className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                    >
                      + Kup większą dziuplę
                    </button>
                  )}
                </div>

                {hideout.storedBikes.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                    Magazyn rowerowy w dziupli jest pusty. Schowaj tu skradzione rowery z Rowerowni lub kieruj je prosto tutaj podczas kradzieży w trybie „Na żywo”.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {hideout.storedBikes.map((bike) => {
                      const baseFence = Math.max(150, bike.fenceValue || Math.round(bike.price * 0.45));
                      const fenceVal = kosaBonus ? Math.round((baseFence * 1.15) / 10) * 10 : baseFence;
                      return (
                        <div
                          key={bike.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="w-3 h-3 rounded-full border border-slate-400/50 shrink-0"
                                style={{ backgroundColor: bike.frameColor }}
                              />
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {bike.name}
                              </p>
                              {bike.isStolen && (
                                <span className="rounded px-1.5 py-0.5 text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                                  SKRADZIONY
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                              {bike.categoryLabel} · {bike.speedKmh} km/h · Wartość: {formatPLN(bike.price)}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleRetrieveBike(bike.id)}
                              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                            >
                              Wyjmij do Rowerowni
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSellBike(bike.id)}
                              className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Banknote className="w-3.5 h-3.5" />
                              Paser (+{formatPLN(fenceVal)})
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Move Bikes from City Rowerownia to Hideout */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Schowaj rower z Rowerowni do Dziupli ({cityBikes.length})
                </h3>
                {cityBikes.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Nie masz obecnie żadnych rowerów w miejskiej Rowerowni.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {cityBikes.map((bike) => (
                      <div
                        key={bike.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="w-3 h-3 rounded-full border border-slate-400/50 shrink-0"
                              style={{ backgroundColor: bike.frameColor }}
                            />
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {bike.name}
                            </p>
                            {bike.isStolen && (
                              <span className="rounded px-1.5 py-0.5 text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                                SKRADZIONY
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                            {bike.categoryLabel} · {bike.speedKmh} km/h · Wartość: {formatPLN(bike.price)}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={hideout.storedBikes.length >= cap.bikeSlots}
                          onClick={() => handleStoreBike(bike.id)}
                          className="rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-45 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          Schowaj w Dziupli
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );

  if (onClose) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/65 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
        <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-4 sm:p-5 shadow-2xl">
          {innerContent}
        </div>
      </div>
    );
  }

  return innerContent;
};
