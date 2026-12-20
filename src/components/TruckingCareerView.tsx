import React, { useEffect, useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  ClipboardList,
  Clock,
  GraduationCap,
  History,
  Package,
  ShieldAlert,
  Truck,
  Wallet,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import { getTruckingState } from '../game/truckingEngine';
import { TruckingSubTab } from '../game/truckingTypes';
import { SaveGame } from '../game/types';
import { TruckingCredentialsTab, TruckingSchoolTab } from './trucking/TruckingCredentialsAndSchool';
import {
  TruckingCompanyTab,
  TruckingDealershipTab,
  TruckingHistoryTab,
  TruckingItdTab,
} from './trucking/TruckingFleetItdCompany';
import {
  TruckingExchangeTab,
  TruckingJobsTab,
  TruckingOrdersTab,
} from './trucking/TruckingJobsAndFreight';
import { TruckingTachographTab } from './trucking/TruckingTachographTab';
import { VanFreightTab } from './trucking/VanFreightTab';

interface TruckingCareerViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  requestedSubTab?: TruckingSubTab | null;
  requestedSubTabNonce?: number;
}

const SUB_TABS: Array<{
  id: TruckingSubTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'credentials', label: 'Moje uprawnienia', icon: Award },
  { id: 'school', label: 'Szkoła jazdy', icon: GraduationCap },
  { id: 'tachograph', label: 'Tachograf', icon: Clock },
  { id: 'jobs', label: 'Oferty pracy', icon: Briefcase },
  { id: 'exchange', label: 'Giełda transportowa', icon: Package },
  { id: 'vans', label: 'Furgony do 3,5 t', icon: Truck },
  { id: 'orders', label: 'Moje zlecenia', icon: ClipboardList },
  { id: 'trucks', label: 'Ciężarówki', icon: Truck },
  { id: 'itd', label: 'Kontrole ITD', icon: ShieldAlert },
  { id: 'history', label: 'Historia pracy', icon: History },
  { id: 'company', label: 'Moja firma', icon: Building2 },
];

export const TruckingCareerView: React.FC<TruckingCareerViewProps> = ({
  save,
  onUpdateSave,
  requestedSubTab,
  requestedSubTabNonce,
}) => {
  const [subTab, setSubTab] = useState<TruckingSubTab>(requestedSubTab || 'credentials');
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (requestedSubTab) {
      setSubTab(requestedSubTab);
    }
  }, [requestedSubTab, requestedSubTabNonce]);

  const t = getTruckingState(save);
  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = save.cashBalance ?? 0;
  const unpaidCount = t.finesHistory.filter((f) => !f.paid).length;
  const liveScenery = t.livePlayerScenery;
  const activeCompanyDispatches = t.company.activeDispatches || [];
  const activeSceneryCar = (save.ownedCars || []).find((c) => c.id === save.selectedCarId) ?? null;
  const activeTruck =
    t.ownedTrucks.find((tr) => tr.uid === t.activeTruckUid) ||
    t.ownedTrucks.find((tr) => tr.linkedOwnedCarId === save.selectedCarId) ||
    null;
  const sceneryModeLabel =
    liveScenery?.mode === 'manual_drive'
      ? `Jazda ręczna (${liveScenery.speedKmh} km/h)`
      : liveScenery?.mode === 'auto_drive'
        ? `Autopilot (${liveScenery.speedKmh} km/h)`
        : liveScenery?.mode === 'passenger'
          ? 'Pasażer w pojeździe'
          : liveScenery?.mode === 'inside'
            ? 'Wewnątrz budynku'
            : 'Pieszo w mieście';

  const handleNotify = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
  };

  return (
    <div className="space-y-6">
      {/* Top Career Header & Payment Switcher */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              System Kariery Kierowcy Zawodowego & Transportu Ciężarowego
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Praca – Transport ciężarowy
            </h1>
            <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
              Konto bankowe: <strong className="text-slate-900 dark:text-slate-100">{formatPLN(bankBal)}</strong> · Gotówka: <strong className="text-slate-900 dark:text-slate-100">{formatPLN(cashBal)}</strong> · Przebieg: {Math.round(t.totalDrivenKm)} km · {t.experiencePoints} XP
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
              <Wallet className="w-4 h-4" />
              Płatności w transporcie:
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5">
              <button
                type="button"
                onClick={() => setPayMethod('bank')}
                className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  payMethod === 'bank'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Konto bankowe
              </button>
              <button
                type="button"
                onClick={() => setPayMethod('cash')}
                className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  payMethod === 'cash'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Gotówka
              </button>
            </div>
          </div>
        </div>

        {/* Live Scenery Synchronization Bar */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 px-4 py-2.5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 text-xs">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 block">
              Stan w scenerii na żywo
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">
              {sceneryModeLabel}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 block">
              Aktualna lokalizacja
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-100 truncate block">
              {liveScenery?.locationLabel || activeTruck?.currentLocationLabel || activeSceneryCar?.parkedAtZoneLabel || 'Miasto / Baza Żerań-CARGO'}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 block">
              Wybrany pojazd w scenerii
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-100 truncate block">
              {activeTruck
                ? `${activeTruck.brand} ${activeTruck.model} (${Math.round(activeTruck.fuelLiters)}/${activeTruck.fuelTankLiters} L · ${Math.round(activeTruck.conditionPct)}%)`
                : activeSceneryCar
                  ? `${activeSceneryCar.config.brand} ${activeSceneryCar.config.modelName} (${Math.round(activeSceneryCar.fuelPct ?? 100)}%)`
                  : 'Brak wybranego pojazdu'}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 block">
              Flota na mapie świata
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">
              {t.ownedTrucks.length} TIR-ów ({activeCompanyDispatches.length} w trasie · {Math.max(0, t.ownedTrucks.length - activeCompanyDispatches.length)} postój)
            </span>
          </div>
        </div>
      </div>

      {/* Persistent Alert for Active Roadside Inspection */}
      {t.pendingInspection && subTab !== 'itd' && (
        <div className="rounded-xl border border-rose-500 bg-rose-50 dark:bg-rose-950/50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-bold text-rose-900 dark:text-rose-200">
            <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>
              Trwa aktywna kontrola drogowa ({t.pendingInspection.agency}) w lokalizacji: {t.pendingInspection.location}!
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSubTab('itd')}
            className="min-h-[40px] rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer shrink-0 whitespace-nowrap"
          >
            Przejdź do Kontrole ITD
          </button>
        </div>
      )}

      {/* Action Feedback Banner */}
      {notice && (
        <div
          className={`rounded-xl border p-4 flex items-center justify-between gap-3 text-xs font-semibold ${
            notice.type === 'ok'
              ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
              : 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs underline opacity-80 hover:opacity-100 cursor-pointer shrink-0"
          >
            Zamknij
          </button>
        </div>
      )}

      {/* 10 Mandatory Navigation Sub-Tabs */}
      <nav aria-label="Sekcje transportu ciężarowego" className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          const showDot =
            (tab.id === 'itd' && (Boolean(t.pendingInspection) || unpaidCount > 0)) ||
            (tab.id === 'orders' && Boolean(t.activeOrder)) ||
            (tab.id === 'company' && ((t.company.unreadSettlementIds?.length ?? 0) > 0 || (t.company.activeDispatches?.length ?? 0) > 0));
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`min-h-[44px] flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
              {showDot && (
                <span
                  className={`h-2 w-2 rounded-full shrink-0 ${
                    tab.id === 'itd' ? 'bg-rose-500' : 'bg-emerald-500'
                  }`}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Sub-Tab Viewport */}
      <div>
        {subTab === 'credentials' && (
          <TruckingCredentialsTab
            save={save}
            payMethod={payMethod}
            onUpdateSave={onUpdateSave}
            onNotify={handleNotify}
            onSwitchSubTab={setSubTab}
          />
        )}
        {subTab === 'school' && (
          <TruckingSchoolTab
            save={save}
            payMethod={payMethod}
            onUpdateSave={onUpdateSave}
            onNotify={handleNotify}
            onSwitchSubTab={setSubTab}
          />
        )}
        {subTab === 'tachograph' && (
          <TruckingTachographTab
            save={save}
            onUpdateSave={onUpdateSave}
            onNotify={handleNotify}
          />
        )}
        {subTab === 'jobs' && (
          <TruckingJobsTab
            save={save}
            onUpdateSave={onUpdateSave}
            onNotify={handleNotify}
            onSwitchSubTab={setSubTab}
          />
        )}
        {subTab === 'exchange' && (
          <TruckingExchangeTab
            save={save}
            onUpdateSave={onUpdateSave}
            onNotify={handleNotify}
            onSwitchSubTab={setSubTab}
          />
        )}
        {subTab === 'vans' && (
          <VanFreightTab
            save={save}
            onUpdateSave={onUpdateSave}
            onNotify={handleNotify}
          />
        )}
        {subTab === 'orders' && (
          <TruckingOrdersTab
            save={save}
            onUpdateSave={onUpdateSave}
            onNotify={handleNotify}
            onSwitchSubTab={setSubTab}
          />
        )}
        {subTab === 'trucks' && (
          <TruckingDealershipTab
            save={save}
            payMethod={payMethod}
            onUpdateSave={onUpdateSave}
            onNotify={handleNotify}
            onSwitchSubTab={setSubTab}
          />
        )}
        {subTab === 'itd' && (
          <TruckingItdTab
            save={save}
            payMethod={payMethod}
            onUpdateSave={onUpdateSave}
            onNotify={handleNotify}
            onSwitchSubTab={setSubTab}
          />
        )}
        {subTab === 'history' && <TruckingHistoryTab save={save} />}
        {subTab === 'company' && (
          <TruckingCompanyTab
            save={save}
            payMethod={payMethod}
            onUpdateSave={onUpdateSave}
            onNotify={handleNotify}
            onSwitchSubTab={setSubTab}
          />
        )}
      </div>
    </div>
  );
};
