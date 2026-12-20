import React, { useState } from 'react';
import { Globe, MapPin, RefreshCw, ShieldAlert, Truck } from 'lucide-react';
import { SaveGame } from '../../game/types';
import {
  acceptTransportMission,
  advanceTransportMissionStep,
  declineTransportMission,
  ensurePsychoactiveState,
  refreshTransportMissions,
} from '../../game/psychoactiveEngine';

interface PhoneTransportMissionsPanelProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  compact?: boolean;
}

const RISK_STYLE: Record<string, string> = {
  niskie: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  średnie: 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  wysokie: 'border-orange-500/60 bg-orange-500/10 text-orange-700 dark:text-orange-300',
  ekstremalne: 'border-rose-500/70 bg-rose-500/15 text-rose-700 dark:text-rose-300',
};

export const PhoneTransportMissionsPanel: React.FC<PhoneTransportMissionsPanelProps> = ({
  save,
  onUpdateSave,
  compact = false,
}) => {
  const [notice, setNotice] = useState<string | null>(null);
  const [scopeFilter, setScopeFilter] = useState<'all' | 'krajowy' | 'międzynarodowy'>('all');

  const p = ensurePsychoactiveState(save);
  const tr = p.transport;

  const filtered = tr.missions.filter((m) => (scopeFilter === 'all' ? true : m.scope === scopeFilter));
  const activeMission = tr.missions.find(
    (m) => m.status === 'accepted' || m.status === 'in_transit' || m.status === 'checkpoint'
  );

  return (
    <div className="space-y-2.5 text-xs">
      {/* Header stats */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/60">
        <div>
          <div className="flex items-center gap-1.5 font-extrabold text-slate-900 dark:text-slate-100">
            <Truck className="h-4 w-4" />
            Zlecenia transportu nielegalnego (kraj i granica)
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            Oddzielna kategoria od legalnego transportu • Fikcyjna mechanika gry
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onUpdateSave(refreshTransportMissions(save));
            setNotice('Odświeżono listę zleceń.');
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:hover:bg-slate-800"
        >
          <RefreshCw className="h-3 w-3" /> Odśwież
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
        <div className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">
          <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{tr.completedCount}</div>
          <div className="text-[10px] text-slate-500">Ukończone</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">
          <div className="font-mono font-bold text-rose-600 dark:text-rose-400">{tr.failedCount}</div>
          <div className="text-[10px] text-slate-500">Wpadki</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">
          <div className="font-mono font-bold">{tr.reputation}/100</div>
          <div className="text-[10px] text-slate-500">Reputacja</div>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-amber-400/60 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
          {notice}
        </div>
      )}

      {/* Active mission card */}
      {activeMission && (
        <div className="rounded-xl border border-amber-500/70 bg-amber-50/70 p-3 dark:border-amber-600 dark:bg-amber-950/30">
          <div className="flex items-center justify-between gap-2 font-bold">
            <span>
              Aktywne: {activeMission.code} — {activeMission.origin} → {activeMission.destination}
            </span>
            <span className="font-mono text-emerald-700 dark:text-emerald-300">
              +{activeMission.payoutPln.toLocaleString('pl-PL')} zł
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-700 dark:text-slate-300">
            Ładunek: {activeMission.cargoCategoryLabel} ({activeMission.cargoWeightLabel}) • Trasa:{' '}
            {activeMission.countryLabel} ({activeMission.distanceKm} km)
          </p>
          {activeMission.checkpointSummary && (
            <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-rose-500/60 bg-rose-50 p-2 text-[11px] font-semibold text-rose-800 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{activeMission.checkpointSummary}</span>
            </div>
          )}
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                const res = advanceTransportMissionStep(save, activeMission.id);
                onUpdateSave(res.nextState);
                setNotice(res.message);
              }}
              className="flex-1 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
            >
              {activeMission.status === 'accepted'
                ? 'Rozpocznij przejazd'
                : activeMission.status === 'checkpoint'
                  ? 'Przejdź przez kontrolę (test ryzyka)'
                  : 'Dowieź przesyłkę do celu'}
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateSave(declineTransportMission(save, activeMission.id));
                setNotice('Zrezygnowano ze zlecenia.');
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800"
            >
              Odrzuć
            </button>
          </div>
        </div>
      )}

      {/* Filter pills */}
      <div className="flex gap-1.5 text-[11px]">
        {[
          { id: 'all' as const, label: 'Wszystkie' },
          { id: 'krajowy' as const, label: 'Krajowe' },
          { id: 'międzynarodowy' as const, label: 'Międzynarodowe' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setScopeFilter(f.id)}
            className={`rounded-lg border px-2.5 py-1 font-semibold ${
              scopeFilter === f.id
                ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Mission cards */}
      <div className={compact ? 'space-y-2' : 'grid gap-2 sm:grid-cols-2'}>
        {filtered
          .filter((m) => m.id !== activeMission?.id)
          .map((m) => {
            const isClosed =
              m.status === 'completed' ||
              m.status === 'failed_confiscated' ||
              m.status === 'failed_arrested' ||
              m.status === 'declined';
            return (
              <div
                key={m.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {m.scope === 'międzynarodowy' ? (
                        <Globe className="mr-1 inline h-3.5 w-3.5" />
                      ) : (
                        <MapPin className="mr-1 inline h-3.5 w-3.5" />
                      )}
                      {m.title}
                    </div>
                    <span className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold ${RISK_STYLE[m.riskLevel]}`}>
                      {m.riskLevel}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                    {m.origin} → {m.destination} ({m.distanceKm} km • {m.countryLabel})
                  </div>
                  <div className="mt-1 flex flex-wrap justify-between gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                    <span>Ryzyko kontroli: {m.checkpointChancePct}%</span>
                    <span>Grzywna: {m.fineIfCaughtPln.toLocaleString('pl-PL')} zł / {m.prisonDaysIfCaught} dni</span>
                  </div>
                  <div className="mt-1 font-mono text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                    Wypłata: {m.payoutPln.toLocaleString('pl-PL')} zł (gotówka)
                  </div>
                  {m.outcomeNote && (
                    <div className="mt-1 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                      {m.outcomeNote}
                    </div>
                  )}
                </div>

                {!isClosed && (
                  <div className="mt-2 flex gap-1.5">
                    <button
                      type="button"
                      disabled={Boolean(activeMission)}
                      onClick={() => {
                        const res = acceptTransportMission(save, m.id);
                        onUpdateSave(res.nextState);
                        setNotice(res.message);
                      }}
                      className="flex-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900"
                    >
                      Przyjmij
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateSave(declineTransportMission(save, m.id));
                        setNotice(`Odrzucono zlecenie ${m.code}.`);
                      }}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] font-semibold hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
                    >
                      Odrzuć
                    </button>
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
};
