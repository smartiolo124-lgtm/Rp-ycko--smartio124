import React, { useState } from 'react';
import {
  Award,
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Clock,
  FastForward,
  FileCheck2,
  Fuel,
  MapPin,
  Navigation,
  PackageCheck,
  Pause,
  RefreshCw,
  ShieldAlert,
  Snowflake,
  Truck,
  XCircle,
  Zap,
} from 'lucide-react';
import { TruckingLiveRouteModal } from './TruckingLiveRouteModal';
import { formatPLN } from '../../game/catalog';
import { advanceGameMinutes } from '../../game/engine';
import { CARGO_CATALOG, getOnTimeStreakTier, TRUCK_JOB_OFFERS } from '../../game/truckingCatalog';
import {
  acceptFreightOrder,
  applyForTruckJob,
  calculateDeliveryBonusPreview,
  cancelActiveOrder,
  checkJobOfferRequirements,
  completeActiveOrderDelivery,
  formatMinutesHHMM,
  getTruckingState,
  hasPlayerCatCELicense,
  hasPlayerCatCLicense,
  refreshFreightExchange,
  resignTruckJob,
  secureActiveOrderCargo,
  toggleActiveOrderDriving,
  toggleActiveOrderReefer,
  verifyActiveOrderCmr,
} from '../../game/truckingEngine';
import { CargoTypeId, TruckingSubTab } from '../../game/truckingTypes';
import { SaveGame } from '../../game/types';
import { FleetFuelAndOcStatusCard } from '../FleetFuelAndOcStatusCard';

interface SharedTabProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onNotify: (type: 'ok' | 'err', text: string) => void;
  onSwitchSubTab: (tab: TruckingSubTab) => void;
}

const CARGO_FILTER_OPTIONS: Array<{ id: CargoTypeId | 'all'; label: string }> = [
  { id: 'all', label: 'Wszystkie ładunki' },
  { id: 'food', label: 'Żywność' },
  { id: 'construction', label: 'Budowlanka' },
  { id: 'cars', label: 'Autotransporter' },
  { id: 'containers', label: 'Kontenery' },
  { id: 'fuel', label: 'Paliwa (ADR)' },
  { id: 'hazmat', label: 'Chemikalia ADR' },
  { id: 'machinery', label: 'Maszyny / Gabaryty' },
  { id: 'refrigerated', label: 'Chłodnia' },
];

// ============================================================================
// 4. OFERTY PRACY (7 SPECIALIZED TRUCKING ROLES)
// ============================================================================
export const TruckingJobsTab: React.FC<SharedTabProps> = ({
  save,
  onUpdateSave,
  onNotify,
  onSwitchSubTab,
}) => {
  const t = getTruckingState(save);
  const emp = t.activeEmployment;

  const handleApply = (offerId: string) => {
    const res = applyForTruckJob(save, offerId);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleResign = () => {
    const res = resignTruckJob(save);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  return (
    <div className="space-y-6">
      {/* Active Employment Banner */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        {emp ? (
          <>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Aktywna umowa o pracę · Zatrudniony od {emp.hiredDate}
                </p>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {emp.roleTitle} · {emp.companyName}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                  Pensja stała (1. dnia mies.): {formatPLN(emp.monthlySalaryNet)} · Premia za kurs na czas: +{emp.perOrderBonusPct}% · Pojazd służbowy: {emp.truckModelName} · Zarobiono: {formatPLN(emp.totalEarnedInJob)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onSwitchSubTab('exchange')}
                  className="min-h-[44px] rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap"
                >
                  Pobierz zlecenie z Giełdy
                </button>
                <button
                  type="button"
                  onClick={handleResign}
                  className="min-h-[44px] rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 px-4 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 cursor-pointer whitespace-nowrap"
                >
                  Zrezygnuj z etatu
                </button>
              </div>
            </div>

            {/* Monthly Punctuality & Streak Bonus Progress for Employed Drivers */}
            {(() => {
              const mOrders = emp.monthlyOrdersCount ?? 0;
              const mOnTime = emp.monthlyOnTimeCount ?? 0;
              const mRate = mOrders > 0 ? Math.round((mOnTime / mOrders) * 100) : 100;
              const jobStreak = emp.onTimeStreakInJob ?? 0;
              const globalStreak = t.onTimeStreak ?? 0;
              const streakTier = getOnTimeStreakTier(globalStreak);
              const projectedMonthlyBonus =
                mOrders >= 2 && mRate === 100
                  ? Math.round(emp.monthlySalaryNet * 0.2)
                  : mOrders >= 2 && mRate >= 85
                    ? Math.round(emp.monthlySalaryNet * 0.12)
                    : 0;
              return (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 text-xs">
                  <div>
                    <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" /> Terminowość w tym miesiącu
                    </p>
                    <p className="mt-1 font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {mOnTime} / {mOrders} kursów na czas ({mOrders > 0 ? `${mRate}%` : 'brak kursów'})
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Min. 2 kursy: 85% → +12% pensji · 100% → +20% pensji
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5" /> Seria i ranga punktualności
                    </p>
                    <p className="mt-1 font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      Seria w firmie: {jobStreak} · Ogólna: {globalStreak} ({streakTier.label})
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Mnożnik premii terminowej: +{streakTier.bonusPct}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                      Prognozowany bonus 1. dnia mies.
                    </p>
                    <p className="mt-1 font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {projectedMonthlyBonus > 0 ? `+${formatPLN(projectedMonthlyBonus)}` : 'Wymagane min. 2 kursy'}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                      Suma premii w firmie: {formatPLN(emp.totalPunctualityBonusesEarned ?? 0)}
                    </p>
                  </div>
                </div>
              );
            })()}
          </>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Brak aktywnego etatu w firmie transportowej
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Zatrudnij się u jednego z przewoźników poniżej, aby jeździć tirami służbowymi, zdobywać premie za terminowe dostawy (ekspres +10%, bez szkód +6%, seria do +50%) oraz miesięczny bonus terminowości do +20% pensji.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Job Offers Grid (All 7 Roles) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {TRUCK_JOB_OFFERS.map((offer) => {
          const req = checkJobOfferRequirements(save, offer.id);
          const isCurrent = emp?.offerId === offer.id;
          const reqItems = [
            offer.requiredCatC && { label: 'Kat. C', met: hasPlayerCatCLicense(save) },
            offer.requiredCatCE && { label: 'Kat. C+E', met: hasPlayerCatCELicense(save) },
            offer.requiredKod95 && { label: 'Kod 95', met: t.credentials.hasKod95 },
            offer.requiredDriverCard && { label: 'Karta Kierowcy', met: t.credentials.hasDriverCard },
            offer.requiredAdr && { label: 'ADR', met: t.credentials.hasAdr },
          ].filter(Boolean) as Array<{ label: string; met: boolean }>;

          return (
            <div
              key={offer.id}
              className={`rounded-xl border p-5 flex flex-col justify-between gap-4 bg-white dark:bg-slate-900 ${
                isCurrent
                  ? 'border-emerald-500 ring-1 ring-emerald-500/30'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      {offer.companyName} · {offer.transportTypeLabel}
                    </p>
                    <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
                      {offer.roleTitle}
                    </h3>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatPLN(offer.monthlySalaryNet)}/mies.
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      +{offer.perOrderBonusPct}% premii za terminowy kurs
                    </p>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {offer.description}
                </p>

                <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 text-xs">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Przydzielony pojazd</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {offer.truckModelName}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Typowa trasa i limit czasu</p>
                    <p className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                      {offer.typicalDistanceKm} km · {offer.deliveryDeadlineHours}h
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Kierunki załadunku / rozładunku</p>
                    <p className="font-medium text-slate-700 dark:text-slate-300">
                      {offer.sampleLoadCity} → {offer.sampleUnloadCity}
                    </p>
                  </div>
                  <div className="col-span-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-emerald-800 dark:text-emerald-300 font-medium">
                    <span>✓ Bonus mies. 100% terminowości: +{formatPLN(Math.round(offer.monthlySalaryNet * 0.2))}</span>
                    <span>· Ekspres (≥25% zapasu): +10%</span>
                    <span>· Bez szkód: +6%</span>
                  </div>
                </div>

                {/* Required Credentials */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">Wymagania:</span>
                  {reqItems.map((item) => (
                    <span
                      key={item.label}
                      className={`inline-flex items-center gap-1 font-medium ${
                        item.met
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {item.met ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                      {item.label}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                {isCurrent ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    <Briefcase className="w-4 h-4" /> Twoje obecne stanowisko
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {req.ok ? 'Spełniasz wszystkie wymagania' : `Brakuje: ${req.missing[0]}`}
                  </span>
                )}
                <button
                  type="button"
                  disabled={!req.ok || isCurrent}
                  onClick={() => handleApply(offer.id)}
                  className={`min-h-[44px] rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap transition ${
                    isCurrent
                      ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 cursor-default'
                      : req.ok
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 cursor-pointer'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {isCurrent ? 'Zatrudniony' : 'Aplikuj na stanowisko'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 5. GIEŁDA TRANSPORTOWA (DYNAMIC FREIGHT ORDERS)
// ============================================================================
export const TruckingExchangeTab: React.FC<SharedTabProps> = ({
  save,
  onUpdateSave,
  onNotify,
  onSwitchSubTab,
}) => {
  const t = getTruckingState(save);
  const [cargoFilter, setCargoFilter] = useState<CargoTypeId | 'all'>('all');

  const filteredOrders =
    cargoFilter === 'all'
      ? t.freightBoard
      : t.freightBoard.filter((o) => o.cargoType === cargoFilter);

  const handleRefresh = () => {
    const next = refreshFreightExchange(save);
    onUpdateSave(next);
    onNotify('ok', 'Odświeżono oferty frachtowe na Giełdzie Transportowej (10 aktualnych zleceń).');
  };

  const handleAccept = (orderId: string) => {
    const res = acceptFreightOrder(save, orderId);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
    if (res.ok) {
      onSwitchSubTab('orders');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Ogólnopolska i Europejska Giełda Transportowa ({t.freightBoard.length} ładunków)
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {t.activeOrder
              ? 'Masz aktywne zlecenie w realizacji — dokończ je przed podjęciem kolejnego frachtu.'
              : t.ownedTrucks.length > 0
                ? 'Jeździsz na własny rachunek (100% stawki frachtu minus myto i 12% podatku).'
                : t.activeEmployment
                  ? `Jeździsz na etacie (${t.activeEmployment.companyName}) — otrzymujesz 38% frachtu + ${t.activeEmployment.perOrderBonusPct}% premii bez kosztów paliwa i bramek.`
                  : 'Aby przyjąć ładunek, zatrudnij się w „Oferty pracy” lub kup własną ciężarówkę w „Ciężarówki”.'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-4 h-4" />
          Odśwież giełdę ładunków
        </button>
      </div>

      {/* Cargo Type Filter Bar */}
      <div className="flex flex-wrap gap-2">
        {CARGO_FILTER_OPTIONS.map((opt) => {
          const active = cargoFilter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setCargoFilter(opt.id)}
              className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                active
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Freight Listings */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Brak aktualnych zleceń w wybranej kategorii ładunku.
          </p>
          <button
            type="button"
            onClick={handleRefresh}
            className="min-h-[44px] rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            Wygeneruj nową listę zleceń
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredOrders.map((order) => {
            const hasCatC = hasPlayerCatCLicense(save);
            const hasCatCE = hasPlayerCatCELicense(save);
            const activeOwnedTruck =
              (t.activeTruckUid
                ? t.ownedTrucks.find((tr) => tr.uid === t.activeTruckUid) ?? t.ownedTrucks[0]
                : t.ownedTrucks[0]) ?? null;
            const activeIsSoloRigid = Boolean(activeOwnedTruck?.isSoloRigidTruck) && !t.activeEmployment;
            const blockedBySoloRigid = activeIsSoloRigid && order.requiresCatCE;

            const missingCreds: string[] = [];
            if (!hasCatC) missingCreds.push('Kat. C');
            if (!t.credentials.hasKod95) missingCreds.push('Kod 95');
            if (order.requiresCatCE && !hasCatCE) missingCreds.push('Kat. C+E');
            if (order.requiresAdr && !t.credentials.hasAdr) missingCreds.push('ADR');
            const hasVehicle = t.ownedTrucks.length > 0 || Boolean(t.activeEmployment);
            const canTake = !t.activeOrder && missingCreds.length === 0 && hasVehicle && !blockedBySoloRigid;
            const cargoSpec = CARGO_CATALOG[order.cargoType];

            return (
              <div
                key={order.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Zleceniodawca: {order.clientCompany}
                        </p>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            order.requiresCatCE
                              ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                              : 'bg-blue-600/15 text-blue-700 dark:text-blue-300'
                          }`}
                        >
                          {order.requiresCatCE ? 'Kat. C+E · Ciągnik z naczepą' : 'Kat. C · Solówka (bez naczepy)'}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            order.scope === 'miedzynarodowe'
                              ? 'bg-indigo-600/15 text-indigo-700 dark:text-indigo-300'
                              : 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {order.countryPairLabel || (order.scope === 'miedzynarodowe' ? 'Międzynarodowe' : 'Krajowe')}
                        </span>
                      </div>
                      <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span className="truncate">
                          {order.originCity} → {order.destinationCity}
                        </span>
                      </h3>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatPLN(order.payoutPln)}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                        +{formatPLN(order.onTimeBonusPln)} termin · +{formatPLN(Math.round(order.payoutPln * 0.16))} maks. bonusy
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 text-xs">
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Ładunek ({order.weightTons} t)</p>
                      <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {order.cargoLabel}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {order.requiresCatCE ? 'Naczepa' : 'Zabudowa (bez naczepy)'}
                      </p>
                      <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {order.trailerLabel}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Dystans i limit czasu</p>
                      <p className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                        {order.distanceKm} km · {order.deadlineHours}h
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    <span>Stawka: ~{cargoSpec.ratePerKm.toFixed(1)} zł/km</span>
                    <span>·</span>
                    <span>Szacowane myto: {formatPLN(order.estimatedTollPln)}</span>
                    {order.reeferTargetTempC !== null && (
                      <>
                        <span>·</span>
                        <span className="text-sky-600 dark:text-sky-400 font-semibold">
                          Wymagana temp.: {order.reeferTargetTempC}°C
                        </span>
                      </>
                    )}
                    {order.requiresCatCE ? (
                      <>
                        <span>·</span>
                        <span className={hasCatCE ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400 font-semibold'}>
                          Wymaga C+E
                        </span>
                      </>
                    ) : (
                      <>
                        <span>·</span>
                        <span className={hasCatC ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400 font-semibold'}>
                          Wymaga Kat. C (bez naczepy)
                        </span>
                      </>
                    )}
                    {order.requiresAdr && (
                      <>
                        <span>·</span>
                        <span className={t.credentials.hasAdr ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400 font-semibold'}>
                          Wymaga ADR
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                    {missingCreds.length > 0
                      ? `Brak uprawnień: ${missingCreds.join(', ')}`
                      : !hasVehicle
                        ? 'Brak ciężarówki lub zatrudnienia'
                        : blockedBySoloRigid
                          ? 'Aktywna solówka kat. C nie obsługuje naczep C+E — wybierz zlecenie kat. C'
                          : t.activeOrder
                            ? 'Najpierw ukończ bieżący kurs'
                            : ''}
                  </span>
                  <button
                    type="button"
                    disabled={!canTake}
                    onClick={() => handleAccept(order.id)}
                    className={`min-h-[44px] rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap transition ${
                      canTake
                        ? 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Przyjmij zlecenie
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Fleet Fuel & OC Insurance Status Section for Freight Exchange */}
      <FleetFuelAndOcStatusCard
        save={save}
        onUpdateSave={onUpdateSave}
        title="Flota i ciągniki — Stan paliwa i polisy OC"
        description="Sprawdź stan paliwa oraz ważność polis OC pojazdów przed podjęciem frachtu z giełdy."
        onSelectCar={(carId) => {
          onUpdateSave({
            ...save,
            selectedCarId: carId,
          });
        }}
      />
    </div>
  );
};

// ============================================================================
// 6. MOJE ZLECENIA (ACTIVE HAUL COMMAND & LIVE ROUTE PROGRESS)
// ============================================================================
export const TruckingOrdersTab: React.FC<SharedTabProps> = ({
  save,
  onUpdateSave,
  onNotify,
  onSwitchSubTab,
}) => {
  const [showLiveRoute, setShowLiveRoute] = useState(false);
  const t = getTruckingState(save);
  const ord = t.activeOrder;
  const activeTruck = ord?.truckUid
    ? t.ownedTrucks.find((x) => x.uid === ord.truckUid) ?? null
    : null;

  if (!ord) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
        <Truck className="w-10 h-10 text-slate-400 mx-auto" />
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Brak aktywnego zlecenia transportowego
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Przejdź do Giełdy transportowej, wybierz ładunek i ruszaj w trasę. Wszystkie przejechane kilometry, paliwo oraz zapisy tachografu działają w czasie rzeczywistym gry.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={() => onSwitchSubTab('exchange')}
            className="min-h-[44px] rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
          >
            Przejdź do Giełdy transportowej
          </button>
          <button
            type="button"
            onClick={() => onSwitchSubTab('jobs')}
            className="min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Zobacz oferty pracy na etat
          </button>
        </div>
      </div>
    );
  }

  const progressPct = Math.min(100, Math.round((ord.distanceCompletedKm / ord.distanceKm) * 100));
  const remainingKm = Math.max(0, Math.round((ord.distanceKm - ord.distanceCompletedKm) * 10) / 10);
  const arrived = ord.distanceCompletedKm >= ord.distanceKm;
  const deadlineMinutes = ord.deadlineHours * 60;
  const timeLeftMin = deadlineMinutes - ord.elapsedMinutes;
  const isLate = timeLeftMin < 0;

  const handleSecureCargo = () => {
    const res = secureActiveOrderCargo(save);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleVerifyCmr = () => {
    const res = verifyActiveOrderCmr(save);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleToggleReefer = () => {
    const res = toggleActiveOrderReefer(save);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleToggleDriving = () => {
    const res = toggleActiveOrderDriving(save);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
    if (res.ok && !ord.isDrivingNow) {
      setShowLiveRoute(true);
    }
  };

  const handleOpenLiveDrive = () => {
    if (!ord.isDrivingNow) {
      const res = toggleActiveOrderDriving(save);
      onUpdateSave(res.nextState);
      onNotify(res.ok ? 'ok' : 'err', res.message);
      if (res.ok) {
        setShowLiveRoute(true);
      }
      return;
    }
    setShowLiveRoute(true);
  };

  const handleStepDrive = (minutes: number) => {
    if (!ord.isDrivingNow) {
      onNotify('err', 'Najpierw kliknij „Ruszaj w trasę”, aby przyspieszyć przejazd.');
      return;
    }
    const next = advanceGameMinutes(save, minutes);
    onUpdateSave(next);
    const nextT = getTruckingState(next);
    if (nextT.pendingInspection) {
      onNotify('err', 'Uwaga! Zostałeś zatrzymany do kontroli drogowej ITD / Policji na trasie!');
    } else if (nextT.activeOrder && nextT.activeOrder.distanceCompletedKm >= nextT.activeOrder.distanceKm) {
      onNotify('ok', 'Dotarłeś do miejsca rozładunku! Możesz teraz potwierdzić dostawę.');
    }
  };

  const handleCompleteDelivery = () => {
    const res = completeActiveOrderDelivery(save);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleCancel = () => {
    const res = cancelActiveOrder(save);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  return (
    <div className="space-y-6">
      {/* Pending Inspection Interruption Alert */}
      {t.pendingInspection && (
        <div className="rounded-xl border border-rose-500/70 bg-rose-50 dark:bg-rose-950/50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-rose-900 dark:text-rose-200">
                Pojazd zatrzymany do kontroli ({t.pendingInspection.agency}) — {t.pendingInspection.location}
              </p>
              <p className="text-xs text-rose-800 dark:text-rose-300">
                Dalsza jazda jest zablokowana do czasu zakończenia kontroli dokumentów, tachografu i ładunku.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSwitchSubTab('itd')}
            className="min-h-[44px] rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap shrink-0"
          >
            Otwórz protokół kontroli ITD
          </button>
        </div>
      )}

      {/* Active Route Progress Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              {ord.clientCompany} · {ord.truckName}
              {t.livePlayerScenery?.isTruckCatC
                ? ` · Sceneria: ${t.livePlayerScenery.locationLabel} (${t.livePlayerScenery.speedKmh} km/h)`
                : activeTruck?.currentLocationLabel
                  ? ` · ${activeTruck.currentLocationLabel}`
                  : ''}
            </p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {ord.originCity} → {ord.destinationCity}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Ładunek: <strong>{ord.cargoLabel}</strong> ({ord.weightTons} t) · Naczepa: {ord.trailerLabel}
            </p>
          </div>
          <div className="text-left lg:text-right font-mono tabular-nums shrink-0">
            <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
              {formatPLN(ord.payoutPln)}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Premia terminowa: +{formatPLN(ord.onTimeBonusPln)}
            </p>
          </div>
        </div>

        {/* Route Distance Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="font-bold text-slate-900 dark:text-slate-100">
              Postęp trasy: {ord.distanceCompletedKm.toFixed(1)} / {ord.distanceKm} km ({progressPct}%)
            </span>
            <span className="text-slate-600 dark:text-slate-400">
              Pozostało: {remainingKm} km
            </span>
          </div>
          <div className="h-3 w-full rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${arrived ? 'bg-emerald-500' : 'bg-blue-600'}`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Live Telemetry Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
          <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Czas do terminu
            </p>
            <p className={`mt-1 text-sm font-bold ${isLate ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'}`}>
              {isLate ? `Spóźnienie ${formatMinutesHHMM(Math.abs(timeLeftMin))}` : formatMinutesHHMM(timeLeftMin)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Uszkodzenie ładunku</p>
            <p className={`mt-1 text-sm font-bold ${ord.cargoDamagePct > 2 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
              {ord.cargoDamagePct.toFixed(1)}%
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Fuel className="w-3.5 h-3.5" /> Paliwo
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              {activeTruck
                ? `${Math.round(activeTruck.fuelLiters)} / ${activeTruck.fuelTankLiters} L`
                : `Zużyto ${ord.fuelUsedLiters.toFixed(1)} L`}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Tachograf · Ciągła</p>
            <p className={`mt-1 text-sm font-bold ${t.tachograph.activeInfringements.length > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'}`}>
              {formatMinutesHHMM(t.tachograph.continuousDrivingMin)} / 04h 30m
            </p>
          </div>
        </div>

        {/* Live On-Time Delivery Bonus Breakdown Calculator */}
        {(() => {
          const preview = calculateDeliveryBonusPreview(save, ord);
          return (
            <div
              className={`rounded-xl border p-4 space-y-2.5 ${
                preview.isExpress
                  ? 'border-emerald-400/70 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/25'
                  : preview.onTime
                    ? 'border-blue-300/70 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20'
                    : 'border-rose-300/80 bg-rose-50/60 dark:border-rose-800 dark:bg-rose-950/25'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold">
                  <Award
                    className={`w-4 h-4 ${
                      preview.onTime
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  />
                  <span className="text-slate-900 dark:text-slate-100">
                    System premii za terminową dostawę:{' '}
                    {preview.isExpress
                      ? `Strefa EKSPRES (+${preview.timeReservePct}% zapasu czasu)`
                      : preview.onTime
                        ? `W terminie (+${preview.timeReservePct}% zapasu czasu)`
                        : 'Przekroczony termin (utrata premii i kara -22%)'}
                  </span>
                </div>
                <span className="font-mono text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  Prognoza netto: {formatPLN(preview.netPayout)}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px] font-mono tabular-nums">
                <div className="rounded-lg bg-white/80 dark:bg-slate-900/70 px-2.5 py-1.5 border border-slate-200/70 dark:border-slate-800">
                  <span className="font-sans text-[10px] text-slate-500 block">Stawka bazowa</span>
                  <strong className="text-slate-900 dark:text-slate-100">{formatPLN(preview.baseShare)}</strong>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-slate-900/70 px-2.5 py-1.5 border border-slate-200/70 dark:border-slate-800">
                  <span className="font-sans text-[10px] text-slate-500 block">Premia terminowa</span>
                  <strong className={preview.baseOnTimeBonus > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'}>
                    +{formatPLN(preview.baseOnTimeBonus)}
                  </strong>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-slate-900/70 px-2.5 py-1.5 border border-slate-200/70 dark:border-slate-800">
                  <span className="font-sans text-[10px] text-slate-500 block">Ekspres (≥25% zapasu)</span>
                  <strong className={preview.expressBonus > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'}>
                    +{formatPLN(preview.expressBonus)}
                  </strong>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-slate-900/70 px-2.5 py-1.5 border border-slate-200/70 dark:border-slate-800">
                  <span className="font-sans text-[10px] text-slate-500 block">Jakość (Pasy+CMR+0%)</span>
                  <strong className={preview.qualityBonus > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'}>
                    +{formatPLN(preview.qualityBonus)}
                  </strong>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-slate-900/70 px-2.5 py-1.5 border border-slate-200/70 dark:border-slate-800">
                  <span className="font-sans text-[10px] text-slate-500 block">
                    Seria #{preview.streakAtDelivery} (+{preview.streakTier.bonusPct}%)
                  </span>
                  <strong className={preview.streakBonus > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'}>
                    +{formatPLN(preview.streakBonus)}
                  </strong>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-slate-900/70 px-2.5 py-1.5 border border-slate-200/70 dark:border-slate-800">
                  <span className="font-sans text-[10px] text-slate-500 block">
                    {t.activeEmployment ? 'Premia pracodawcy' : preview.hasCompanyJitBonus ? 'Bonus JIT firmy' : 'Łączne premie'}
                  </span>
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    +{formatPLN(
                      t.activeEmployment
                        ? preview.jobBonus
                        : preview.hasCompanyJitBonus
                          ? preview.companyJitBonus
                          : preview.totalBonus
                    )}
                  </strong>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Pre-trip Checklist & Reefer Control */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            disabled={ord.cargoSecured}
            onClick={handleSecureCargo}
            className={`min-h-[48px] rounded-lg border px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 transition ${
              ord.cargoSecured
                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 cursor-default'
                : 'border-amber-400 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 hover:bg-amber-100 cursor-pointer'
            }`}
          >
            <span className="flex items-center gap-2">
              <PackageCheck className="w-4 h-4 shrink-0" />
              {ord.cargoSecured ? 'Ładunek zabezpieczony pasami' : 'Zabezpiecz ładunek (+10 min)'}
            </span>
            {ord.cargoSecured && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          </button>

          <button
            type="button"
            disabled={ord.cmrVerified}
            onClick={handleVerifyCmr}
            className={`min-h-[48px] rounded-lg border px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 transition ${
              ord.cmrVerified
                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 cursor-default'
                : 'border-amber-400 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 hover:bg-amber-100 cursor-pointer'
            }`}
          >
            <span className="flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 shrink-0" />
              {ord.cmrVerified ? 'Dokument CMR podbity' : 'Sprawdź list CMR'}
            </span>
            {ord.cmrVerified && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          </button>

          {ord.reeferTargetTempC !== null ? (
            <button
              type="button"
              onClick={handleToggleReefer}
              className={`min-h-[48px] rounded-lg border px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 transition cursor-pointer ${
                ord.reeferUnitOn
                  ? 'border-sky-400 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-200'
                  : 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
              }`}
            >
              <span className="flex items-center gap-2">
                <Snowflake className="w-4 h-4 shrink-0" />
                Agregat: {ord.reeferUnitOn ? 'WŁĄCZONY' : 'WYŁĄCZONY'}
              </span>
              <span className="font-mono tabular-nums">
                {(ord.reeferCurrentTempC ?? ord.reeferTargetTempC).toFixed(1)}°C / {ord.reeferTargetTempC}°C
              </span>
            </button>
          ) : (
            <div className="min-h-[48px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-4 py-2.5 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>Naczepa standardowa</span>
              <button
                type="button"
                onClick={() => onSwitchSubTab('tachograph')}
                className="font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Otwórz Tachograf
              </button>
            </div>
          )}
        </div>

        {/* Road Hazard Warnings */}
        {(!ord.cargoSecured || !ord.cmrVerified || t.tachograph.activeInfringements.length > 0) && !arrived && (
          <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 p-3.5 text-xs text-amber-900 dark:text-amber-200 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" /> Uwagi przed/podczas trasy:
            </p>
            {!ord.cargoSecured && <p>· Niezabezpieczony ładunek ulega uszkodzeniu z każdym kilometrem jazdy i grozi mandatem ITD.</p>}
            {!ord.cmrVerified && <p>· Brak podpisanego listu przewozowego CMR skutkuje mandatem podczas kontroli drogowej.</p>}
            {t.tachograph.activeInfringements.map((inf) => (
              <p key={inf}>· Tachograf: {inf}</p>
            ))}
          </div>
        )}

        {/* Primary Haul Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap gap-2.5">
            {!arrived ? (
              <>
                <button
                  type="button"
                  disabled={Boolean(t.pendingInspection)}
                  onClick={handleOpenLiveDrive}
                  className={`min-h-[46px] inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-bold text-white transition ${
                    t.pendingInspection
                      ? 'bg-slate-400 cursor-not-allowed'
                      : 'bg-emerald-600 hover:bg-emerald-700 cursor-pointer'
                  }`}
                >
                  <Navigation className="w-4 h-4" />
                  {ord.isDrivingNow ? 'Jedź w trasę (scenariusz na żywo)' : 'Jedź w trasę'}
                </button>

                {ord.isDrivingNow && !t.pendingInspection && (
                  <>
                    <button
                      type="button"
                      onClick={handleToggleDriving}
                      className="min-h-[46px] inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-amber-700 transition cursor-pointer"
                    >
                      <Pause className="w-4 h-4" />
                      Zatrzymaj zestaw na parkingu
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepDrive(30)}
                      className="min-h-[46px] inline-flex items-center gap-1.5 rounded-lg border border-blue-600 bg-blue-50 dark:bg-blue-950/40 px-4 py-2 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950/70 cursor-pointer"
                    >
                      <FastForward className="w-4 h-4" />
                      Jedź +30 min (~40 km)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepDrive(60)}
                      className="min-h-[46px] inline-flex items-center gap-1.5 rounded-lg border border-blue-600 bg-blue-50 dark:bg-blue-950/40 px-4 py-2 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950/70 cursor-pointer"
                    >
                      <FastForward className="w-4 h-4" />
                      Jedź +1 godz. (~80 km)
                    </button>
                  </>
                )}
              </>
            ) : (
              <button
                type="button"
                disabled={Boolean(t.pendingInspection)}
                onClick={handleCompleteDelivery}
                className="min-h-[46px] inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Potwierdź rozładunek i odbierz wypłatę
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {activeTruck && activeTruck.fuelLiters < activeTruck.fuelTankLiters * 0.25 && (
              <button
                type="button"
                onClick={() => onSwitchSubTab('trucks')}
                className="min-h-[44px] rounded-lg border border-amber-400 px-3.5 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer"
              >
                Zatankuj w zakładce Ciężarówki
              </button>
            )}
            <button
              type="button"
              onClick={handleCancel}
              className="min-h-[44px] rounded-lg border border-rose-300 dark:border-rose-800 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              Anuluj zlecenie (kara 350 zł)
            </button>
          </div>
        </div>
      </div>

      {showLiveRoute && (
        <TruckingLiveRouteModal
          save={save}
          onUpdateSave={onUpdateSave}
          onNotify={onNotify}
          onSwitchSubTab={onSwitchSubTab}
          onClose={() => setShowLiveRoute(false)}
        />
      )}
    </div>
  );
};
