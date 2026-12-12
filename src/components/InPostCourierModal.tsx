import React, { useMemo, useState } from 'react';
import { formatPLN } from '../game/catalog';
import {
  acceptInPostJob,
  claimInPostRoutePayout,
  evaluateInPostInterview,
  generateInPostAvailableParcels,
  getInteractiveJobsState,
  INPOST_MAX_PARCEL_PAY_PLN,
  INPOST_MIN_PARCEL_PAY_PLN,
  InPostParcelItem,
  JobPayoutMethod,
  quitInPostJob,
  startInPostParcelRoute,
  validateInPostBatchForSave,
} from '../game/interactiveJobs';
import { SaveGame } from '../game/types';
import { getOwnedCarCargoProfile } from '../game/vanFreight';
import { Workplace2DResult } from '../game/workplace2dBlueprints';
import { Workplace2DShiftModal } from './Workplace2DShiftModal';

interface InPostCourierModalProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onNavigateToParcel?: (parcel: InPostParcelItem, parcelIndex: number, startAutopilot: boolean) => void;
  onStartAutopilotExtra?: () => void;
  isAutopilotExtraActive?: boolean;
}

export const InPostCourierModal: React.FC<InPostCourierModalProps> = ({
  save,
  onUpdateSave,
  onClose,
  onToast,
  onNavigateToParcel,
  onStartAutopilotExtra,
  isAutopilotExtraActive = false,
}) => {
  const jobs = getInteractiveJobsState(save);
  const inpost = jobs.inpost;

  // Recruitment state
  const [interviewStep, setInterviewStep] = useState<'idle' | 'offer' | 'retry'>('idle');
  const [coordinatorLine, setCoordinatorLine] = useState<string>(
    'Witamy w Centrum Logistycznym InPost (za miastem)! Szukasz pewnej roboty na kurierce? Rozwozisz wybrane paczki po pinezkach — 5 do 8 zł za każdą paczkę. Nie pytamy o karalność.'
  );

  // Selectable parcel batch on the sorting belt
  const [batchSeed, setBatchSeed] = useState<number>(() => Date.now());
  const availableParcels = useMemo(() => generateInPostAvailableParcels(batchSeed), [batchSeed]);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    availableParcels.filter((p) => p.zoneTag === 'Miasto').slice(0, 5).map((p) => p.id)
  );
  const [playing2DSorting, setPlaying2DSorting] = useState<boolean>(false);
  const ownedCars = save.ownedCars || [];
  const [selectedCarId, setSelectedCarId] = useState<string>(() => {
    const firstVan = ownedCars.find((c) => getOwnedCarCargoProfile(c).isDeliveryVan);
    return firstVan?.id ?? ownedCars[0]?.id ?? '';
  });

  const activeParcels = inpost.activeParcels || [];
  const deliveredCount = activeParcels.filter((p) => p.delivered).length;
  const remainingCount = activeParcels.length - deliveredCount;
  const allActiveDelivered = activeParcels.length > 0 && remainingCount === 0;
  const activeTotalPln = activeParcels.reduce((s, p) => s + p.payoutPln, 0);

  const selectedParcels = useMemo(
    () => availableParcels.filter((p) => selectedIds.includes(p.id)),
    [availableParcels, selectedIds]
  );
  const selectedTotalPln = useMemo(
    () => selectedParcels.reduce((s, p) => s + p.payoutPln, 0),
    [selectedParcels]
  );
  const batchValidation = useMemo(
    () => validateInPostBatchForSave(save, selectedParcels, selectedCarId),
    [save, selectedParcels, selectedCarId]
  );

  const handleAskForJob = () => {
    const res = evaluateInPostInterview();
    setCoordinatorLine(res.coordinatorLine);
    setInterviewStep(res.accepted ? 'offer' : 'retry');
  };

  const handleAcceptOffer = () => {
    const { nextState, message } = acceptInPostJob(save);
    onUpdateSave(nextState);
    onToast('ok', message);
    setInterviewStep('idle');
  };

  const handleDeclineOffer = () => {
    onToast('ok', 'Podziękowałeś koordynatorowi InPost. Zawsze możesz wrócić po paczki.');
    onClose();
  };

  const toggleParcel = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectPreset = (mode: 'city5' | 'cityAll' | 'all' | 'clear') => {
    if (mode === 'clear') {
      setSelectedIds([]);
      return;
    }
    if (mode === 'all') {
      setSelectedIds(availableParcels.map((p) => p.id));
      return;
    }
    const cityOnly = availableParcels.filter((p) => p.zoneTag === 'Miasto');
    setSelectedIds((mode === 'city5' ? cityOnly.slice(0, 5) : cityOnly).map((p) => p.id));
  };

  const handleRefreshBelt = () => {
    const nextSeed = Date.now() + Math.floor(Math.random() * 9999);
    setBatchSeed(nextSeed);
    const fresh = generateInPostAvailableParcels(nextSeed);
    setSelectedIds(fresh.filter((p) => p.zoneTag === 'Miasto').slice(0, 5).map((p) => p.id));
  };

  const handleStartRoute = (result?: Workplace2DResult) => {
    if (selectedParcels.length === 0) {
      onToast('err', 'Wybierz przynajmniej jedną paczkę z taśmy, aby ruszyć w trasę.');
      return;
    }
    if (!batchValidation.eligible) {
      onToast(
        'err',
        batchValidation.reasons[0] ||
          'Wybrany pojazd nie spełnia wymagań wymiarowych dla paczek XL / palet.'
      );
      return;
    }
    const { nextState, message } = startInPostParcelRoute(
      save,
      selectedParcels,
      result
        ? {
            bonusPct: result.bonusPct,
            knowledgeBonus: result.knowledgeBonus,
            played2D: result.played2D,
          }
        : undefined
    );
    onUpdateSave(nextState);
    onToast('ok', message);
    setPlaying2DSorting(false);
    onClose();
  };

  const handleStartRouteWithAutopilotExtra = () => {
    if (selectedParcels.length === 0) {
      onToast('err', 'Wybierz przynajmniej jedną paczkę z taśmy.');
      return;
    }
    if (!batchValidation.eligible) {
      onToast(
        'err',
        batchValidation.reasons[0] ||
          'Wybrany pojazd nie spełnia wymagań wymiarowych dla paczek XL / palet.'
      );
      return;
    }
    const { nextState, message } = startInPostParcelRoute(save, selectedParcels);
    onUpdateSave(nextState);
    onToast('ok', `${message} Załadowano i uruchomiono Autopilota EXTRA!`);
    setPlaying2DSorting(false);
    onClose();
    onStartAutopilotExtra?.();
  };

  const handleClaimPayout = (method: JobPayoutMethod) => {
    const { nextState, message } = claimInPostRoutePayout(save, method);
    onUpdateSave(nextState);
    onToast('ok', message);
  };

  const handleCancelCurrentRoute = () => {
    const currentJobs = getInteractiveJobsState(save);
    onUpdateSave({
      ...save,
      interactiveJobs: {
        ...currentJobs,
        inpost: {
          ...currentJobs.inpost,
          activeParcels: [],
        },
      },
    });
    onToast('ok', 'Zwrócono nierozwiezione paczki na sortownię InPost. Możesz wybrać nową trasę.');
  };

  const handleQuit = () => {
    const { nextState, message } = quitInPostJob(save);
    onUpdateSave(nextState);
    onToast('ok', message);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-yellow-400/70 bg-slate-900 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-yellow-400/30 bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 px-5 py-3.5 text-slate-950">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-xl shadow">
              📦
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight">InPost · Centrum Logistyczne</h2>
              <p className="text-xs font-bold text-slate-900/80">
                Sortownia poza miastem (S8) · {INPOST_MIN_PARCEL_PAY_PLN}–{INPOST_MAX_PARCEL_PAY_PLN} zł za każdą paczkę
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-950/15 px-3 py-1.5 text-sm font-black text-slate-950 hover:bg-slate-950/25"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {!inpost.employed ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-yellow-400/35 bg-slate-800/80 p-4">
                <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-yellow-300">
                  <span>👷 Koordynator Sortowni InPost</span>
                  <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-300">
                    Bez pytania o karalność
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-slate-100">{coordinatorLine}</p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-3">
                  <div className="text-xs text-slate-400">Stawka za paczkę</div>
                  <div className="text-base font-black text-yellow-300">
                    {INPOST_MIN_PARCEL_PAY_PLN} – {INPOST_MAX_PARCEL_PAY_PLN} zł / szt.
                  </div>
                </div>
                <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-3">
                  <div className="text-xs text-slate-400">Wybór trasy</div>
                  <div className="text-base font-black text-slate-100">Sam wybierasz paczki</div>
                </div>
                <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-3">
                  <div className="text-xs text-slate-400">Wypłata po trasie</div>
                  <div className="text-base font-black text-emerald-300">Przelew lub Gotówka</div>
                </div>
              </div>

              {interviewStep === 'idle' || interviewStep === 'retry' ? (
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleAskForJob}
                    className="flex-1 rounded-xl bg-yellow-400 px-5 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:bg-yellow-300"
                  >
                    📦 Zapytaj o pracę kuriera InPost
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-bold text-slate-300 hover:bg-slate-700"
                  >
                    Wróć
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleAcceptOffer}
                    className="flex-1 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:bg-emerald-400"
                  >
                    ✅ Przyjmij pracę w InPost
                  </button>
                  <button
                    type="button"
                    onClick={handleDeclineOffer}
                    className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-5 py-3 text-sm font-bold text-rose-200 hover:bg-rose-500/25"
                  >
                    ❌ Odmów
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Courier stats */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-slate-700 bg-slate-800/70 p-3">
                  <div className="text-[11px] text-slate-400">Status kuriera</div>
                  <div className="text-sm font-black text-yellow-300">Aktywny · InPost</div>
                </div>
                <div className="rounded-xl border border-slate-700 bg-slate-800/70 p-3">
                  <div className="text-[11px] text-slate-400">Dostarczone paczki</div>
                  <div className="text-sm font-black text-slate-100">
                    {inpost.totalParcelsDelivered} szt. ({inpost.completedRoutesCount} tras)
                  </div>
                </div>
                <div className="rounded-xl border border-slate-700 bg-slate-800/70 p-3">
                  <div className="text-[11px] text-slate-400">Łączne zarobki</div>
                  <div className="text-sm font-black text-emerald-300">
                    {formatPLN(inpost.totalEarnedPln)}
                  </div>
                </div>
              </div>

              {/* Case 1: All parcels delivered -> payout selector */}
              {allActiveDelivered && (
                <div className="rounded-xl border-2 border-emerald-400/70 bg-emerald-950/40 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-black text-emerald-300">
                        🎉 Wszystkie paczki ({activeParcels.length} szt.) dostarczone!
                      </h3>
                      <p className="text-xs text-slate-300">
                        Wybierz formę wypłaty za rozwiezione przesyłki:
                      </p>
                    </div>
                    <div className="rounded-xl bg-emerald-500/20 px-3.5 py-2 text-lg font-black text-emerald-200">
                      +{formatPLN(activeTotalPln)}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => handleClaimPayout('bank')}
                      className="rounded-xl bg-emerald-500 px-4 py-3 text-sm font-black text-slate-950 shadow transition hover:bg-emerald-400"
                    >
                      🏦 Przelew na konto (mBank) · +{formatPLN(activeTotalPln)}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClaimPayout('cash')}
                      className="rounded-xl bg-yellow-400 px-4 py-3 text-sm font-black text-slate-950 shadow transition hover:bg-yellow-300"
                    >
                      💵 Odbierz gotówką · +{formatPLN(activeTotalPln)}
                    </button>
                  </div>
                </div>
              )}

              {/* Case 2: Active route still in progress */}
              {activeParcels.length > 0 && !allActiveDelivered && (
                <div className="space-y-3 rounded-xl border border-yellow-400/40 bg-slate-800/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black text-yellow-300">
                        🚚 Aktywna trasa kurierska ({deliveredCount}/{activeParcels.length} dostarczono)
                      </h3>
                      <p className="text-xs text-slate-300">
                        Żółte pinezki pokazują punkty dostawy na mapie 2D. Podjedź lub podejdź do pinezki i kliknij „Dostarcz paczkę”.
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-slate-400">Wypłata po trasie</div>
                      <div className="text-base font-black text-emerald-300">
                        {formatPLN(activeTotalPln)}
                      </div>
                    </div>
                  </div>

                  <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                    {activeParcels.map((p: InPostParcelItem, idx: number) => (
                      <div
                        key={p.id}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                          p.delivered
                            ? 'border-emerald-500/30 bg-emerald-950/30 text-emerald-200 line-through opacity-75'
                            : 'border-slate-700 bg-slate-900/70 text-slate-100'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <span className="mr-2 font-black text-yellow-300">
                            {p.delivered ? '✅' : `📍 #${idx + 1}`}
                          </span>
                          <span className="font-bold">{p.locationLabel}</span>
                          <span className="ml-2 text-slate-400">
                            ({p.code} · {p.recipientName} · {p.size})
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {!p.delivered && onNavigateToParcel && (
                            <>
                              <button
                                type="button"
                                onClick={() => onNavigateToParcel(p, idx, false)}
                                className="rounded bg-sky-500/20 border border-sky-400/50 px-2 py-0.5 text-[10px] font-bold text-sky-200 hover:bg-sky-500/35 cursor-pointer"
                              >
                                🧭 GPS
                              </button>
                              <button
                                type="button"
                                onClick={() => onNavigateToParcel(p, idx, true)}
                                className="rounded bg-yellow-400 px-2 py-0.5 text-[10px] font-black text-slate-950 hover:bg-yellow-300 cursor-pointer"
                              >
                                🤖 Autopilot
                              </button>
                            </>
                          )}
                          <span className="rounded bg-yellow-400/20 px-2 py-0.5 font-black text-yellow-300">
                            {p.payoutPln} zł
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {onNavigateToParcel && (() => {
                        const nextIdx = activeParcels.findIndex((p) => !p.delivered);
                        if (nextIdx < 0) return null;
                        const nextParcel = activeParcels[nextIdx];
                        return (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onNavigateToParcel(nextParcel, nextIdx, true)}
                              className="rounded-xl bg-yellow-400 px-4 py-2.5 text-xs font-black text-slate-950 hover:bg-yellow-300 cursor-pointer"
                            >
                              🤖 Autopilot pod następną (#{nextIdx + 1})
                            </button>
                            {onStartAutopilotExtra && (
                              <button
                                type="button"
                                onClick={() => {
                                  onStartAutopilotExtra();
                                  onClose();
                                }}
                                className={`rounded-xl px-4 py-2.5 text-xs font-black cursor-pointer transition flex items-center gap-1.5 ${
                                  isAutopilotExtraActive
                                    ? 'bg-amber-300 text-slate-950 shadow-lg shadow-amber-400/40 animate-pulse'
                                    : 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 hover:brightness-110 shadow'
                                }`}
                              >
                                <span>⚡</span>
                                <span>{isAutopilotExtraActive ? 'Autopilot EXTRA: WŁĄCZONY' : 'Uruchom Autopilot EXTRA (cała trasa)'}</span>
                              </button>
                            )}
                          </div>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-yellow-400/50 bg-yellow-400/15 px-4 py-2.5 text-xs font-black text-yellow-200 hover:bg-yellow-400/25 cursor-pointer"
                      >
                        🗺️ Wróć na mapę do pinezek
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelCurrentRoute}
                      className="rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-slate-700 cursor-pointer"
                    >
                      Zwróć paczki na sortownię
                    </button>
                  </div>
                </div>
              )}

              {/* Case 3: Pick packages from the conveyor belt */}
              {activeParcels.length === 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black text-yellow-300">
                        📦 Wybierz paczki z taśmy do rozwiezienia
                      </h3>
                      <p className="text-xs text-slate-400">
                        Zaznacz ile chcesz paczek (5–8 zł/szt.). Każda pojawi się jako żółta pinezka na mapie!
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRefreshBelt}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
                    >
                      🔄 Nowa partia
                    </button>
                  </div>

                  {/* Quick presets */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => selectPreset('city5')}
                      className="rounded-lg border border-yellow-400/40 bg-yellow-400/15 px-2.5 py-1 text-xs font-bold text-yellow-200 hover:bg-yellow-400/25"
                    >
                      Miasto (5 szt.)
                    </button>
                    <button
                      type="button"
                      onClick={() => selectPreset('cityAll')}
                      className="rounded-lg border border-yellow-400/40 bg-yellow-400/15 px-2.5 py-1 text-xs font-bold text-yellow-200 hover:bg-yellow-400/25"
                    >
                      Wszystkie w mieście
                    </button>
                    <button
                      type="button"
                      onClick={() => selectPreset('all')}
                      className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      Pełna trasa (14 szt.)
                    </button>
                    <button
                      type="button"
                      onClick={() => selectPreset('clear')}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-300 hover:bg-slate-700"
                    >
                      Wyczyść
                    </button>
                  </div>

                    {ownedCars.length > 0 && (
                      <div className="rounded-xl border border-slate-700/80 bg-slate-950/60 p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-slate-300">
                            🚐 Pojazd przypisany do paczek XL / Palet:
                          </span>
                          <span className="text-slate-400">
                            Małe paczki A/B/C rozwozisz dowolnym autem lub pieszo
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {ownedCars.map((car) => {
                            const prof = getOwnedCarCargoProfile(car);
                            const isSel = selectedCarId === car.id;
                            return (
                              <button
                                key={car.id}
                                type="button"
                                onClick={() => setSelectedCarId(car.id)}
                                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                                  isSel
                                    ? 'border-yellow-400 bg-yellow-400/20 text-yellow-200'
                                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                                }`}
                              >
                                {car.config.brand} {car.config.modelName}{' '}
                                {prof.isPassengerVariant
                                  ? '(Wersja osobowa 🚫)'
                                  : prof.isDeliveryVan
                                    ? `(${prof.isElectric ? '⚡ EV · ' : ''}${prof.cargoVolumeM3.toFixed(1).replace('.', ',')} m³)`
                                    : '(Osobowe 🚫)'}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Selectable parcel list */}
                    <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
                      {availableParcels.map((p) => {
                        const checked = selectedIds.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => toggleParcel(p.id)}
                            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                              checked
                                ? 'border-yellow-400 bg-yellow-400/15 text-slate-50'
                                : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs font-black ${
                                  checked
                                    ? 'border-yellow-300 bg-yellow-400 text-slate-950'
                                    : 'border-slate-500 bg-slate-900 text-transparent'
                                }`}
                              >
                                ✓
                              </span>
                              <div className="min-w-0">
                                <div className="truncate text-xs font-extrabold">
                                  {p.locationLabel}{' '}
                                  {p.requiresDeliveryVan && (
                                    <span className="ml-1 rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                                      Furgon
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {p.code} · {p.recipientName} · {p.size}
                                  {p.requiresDeliveryVan && p.requiredVolumeM3 && p.requiredLengthM && p.requiredWidthM && p.requiredHeightM
                                    ? ` (${p.requiredVolumeM3.toFixed(1).replace('.', ',')} m³ · ${p.requiredLengthM.toFixed(2).replace('.', ',')}×${p.requiredWidthM.toFixed(2).replace('.', ',')}×${p.requiredHeightM.toFixed(2).replace('.', ',')} m)`
                                    : ''}{' '}
                                  ·{' '}
                                  <span
                                    className={
                                      p.zoneTag === 'Okolica'
                                        ? 'font-semibold text-amber-300'
                                        : 'text-sky-300'
                                    }
                                  >
                                    {p.zoneTag}
                                  </span>
                                </div>
                              </div>
                            </div>
                          <span className="ml-2 shrink-0 rounded-lg bg-slate-950/70 px-2.5 py-1 text-xs font-black text-yellow-300">
                            +{p.payoutPln} zł
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Launch button: 2D Sorting Hub (Default) + Quick Load */}
                  <div className="space-y-2.5 rounded-xl border border-yellow-400/30 bg-slate-950/70 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs text-slate-400">
                          Wybrano paczek: <strong className="text-slate-100">{selectedParcels.length}</strong>
                        </div>
                        <div className="text-base font-black text-emerald-300">
                          Zarobek za trasę: {formatPLN(selectedTotalPln)}
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold text-yellow-300">
                        Sortownia 2D: +premia za załadunek
                      </span>
                    </div>
                    {!batchValidation.eligible && (
                      <div className="rounded-xl border border-rose-500/50 bg-rose-950/50 p-2.5 text-xs text-rose-200 space-y-1">
                        <div className="font-bold">🚫 Załadunek paczek furgonowych zablokowany:</div>
                        {batchValidation.reasons.map((r, i) => (
                          <div key={i} className="text-[11px]">
                            • {r}
                          </div>
                        ))}
                      </div>
                    )}
                    {batchValidation.eligible && batchValidation.evAdvantageNote && (
                      <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-2 text-[11px] font-semibold text-emerald-200">
                        {batchValidation.evAdvantageNote}
                      </div>
                    )}
                    <div className="flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        disabled={selectedParcels.length === 0 || !batchValidation.eligible}
                        onClick={() => setPlaying2DSorting(true)}
                        className="flex-1 rounded-xl bg-yellow-400 px-5 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                      >
                        🎮 Sortownia i załadunek 2D (+premia + pinezki)
                      </button>
                      <button
                        type="button"
                        disabled={selectedParcels.length === 0 || !batchValidation.eligible}
                        onClick={() => handleStartRoute()}
                        className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-xs font-bold text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                      >
                        ⚡ Szybki załadunek
                      </button>
                    </div>
                    {onStartAutopilotExtra && (
                      <button
                        type="button"
                        disabled={selectedParcels.length === 0 || !batchValidation.eligible}
                        onClick={() => handleStartRouteWithAutopilotExtra()}
                        className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 px-5 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer flex items-center justify-center gap-2"
                      >
                        <span>⚡</span>
                        <span>Załaduj i włącz Autopilot EXTRA (automatyczny dowóz & nowa trasa)</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Footer quit option */}
              <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                <span className="text-[11px] text-slate-400">
                  Tip: Możesz rozwozić paczki własnym autem, rowerem albo pieszo!
                </span>
                <button
                  type="button"
                  onClick={handleQuit}
                  className="text-xs font-bold text-rose-400 hover:text-rose-300"
                >
                  Zakończ pracę w InPost
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {playing2DSorting && (
        <Workplace2DShiftModal
          jobId="inpost_2d"
          save={save}
          onUpdateSave={onUpdateSave}
          customTitle={`InPost · Sortownia i Załadunek (${selectedParcels.length} paczek)`}
          basePayPln={selectedTotalPln + 60}
          payUnitLabel="wartość partii i załadunku"
          postCompleteHint="Po zakończeniu załadunku premia trafi od razu do portfela, a żółte pinezki dostaw pojawią się na mapie 2D."
          onFinish={(result) => handleStartRoute(result)}
          onCancel={() => setPlaying2DSorting(false)}
        />
      )}
    </div>
  );
};
