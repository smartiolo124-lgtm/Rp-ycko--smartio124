import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  Building2,
  CarFront,
  CheckCircle2,
  CreditCard,
  DoorOpen,
  Eye,
  Flame,
  Gauge,
  Globe,
  KeyRound,
  Lock,
  MessageSquare,
  Power,
  ShieldAlert,
  Sparkles,
  Unlock,
  UserCheck,
  X,
} from 'lucide-react';
import { calculateMonthlyInstallment, formatPLN, getExactAge } from '../game/catalog';
import {
  askOwnerPermissionToSitInside,
  AUTO_LOTS,
  type AutoLotId,
  buyKomisVehicleCash,
  ensureUsedCarMarketState,
  type KomisLotVehicle,
  submitKomisOnlineInstallments,
} from '../game/usedCarMarketSystem';
import {
  buildCarKeyProfile,
  getCarKeyDisplayGraphicUrl,
  type CarKeyProfile,
} from '../game/carKeys';
import type { OwnedCar } from '../game/cars';
import type { LiveVehiclePosition, SaveGame } from '../game/types';
import { Car2DThumbnail, Car2DViewer } from './Car2DViewer';
import { playEngineRevAudio, playKeyFobChirpAudio } from './DrivingCockpitAndTouchHUD';

const KEY_AUTO_HIDE_MS = 12000;

function resolveKomisKeyProfile(v: KomisLotVehicle, currentDate: string): CarKeyProfile {
  const pseudoCar: OwnedCar = {
    id: `komis_${v.id}`,
    config: v.config,
    year: v.year,
    mileageKm: v.mileageKm,
    purchasePrice: v.cashPricePln,
    currentValue: v.cashPricePln,
    monthlyUpkeep: 0,
    acquiredDate: currentDate,
    source: 'komis',
    scenery: 'street',
    plateNumber: v.plateNumber,
    equipment: v.config.extraIds || [],
    fuelPct: 55,
    techPct: 80,
  };
  return buildCarKeyProfile(pseudoCar, {
    provenanceOverride: 'borrowed',
    initialLocked: true,
  });
}

interface KomisAndLotInspectorModalProps {
  save: SaveGame;
  lotId: AutoLotId;
  initialVehicleId?: string | null;
  parkPos?: LiveVehiclePosition;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
}

export const KomisAndLotInspectorModal: React.FC<KomisAndLotInspectorModalProps> = ({
  save,
  lotId,
  initialVehicleId = null,
  parkPos,
  onUpdateSave,
  onClose,
}) => {
  const [activeLotId, setActiveLotId] = useState<AutoLotId>(lotId);
  const market = useMemo(() => ensureUsedCarMarketState(save), [save]);
  const lot = useMemo(
    () => AUTO_LOTS.find((l) => l.id === activeLotId) ?? AUTO_LOTS[0],
    [activeLotId]
  );
  const lotVehicles = useMemo(
    () => (market.lots[activeLotId] || []).filter((v) => !v.sold),
    [market, activeLotId]
  );

  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(
    initialVehicleId ?? lotVehicles[0]?.id ?? null
  );
  const [viewMode, setViewMode] = useState<'exterior' | 'interior' | 'online_installments'>(
    'exterior'
  );
  const [ignitionTested, setIgnitionTested] = useState(false);
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [termMonths, setTermMonths] = useState<12 | 24 | 36 | 48>(36);
  const [downPaymentMethod, setDownPaymentMethod] = useState<'cash' | 'bank'>('cash');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Interactive komis key fob state (shown briefly after owner grants access)
  const [dealerKeyVisible, setDealerKeyVisible] = useState(false);
  const [keyDoorLocked, setKeyDoorLocked] = useState(false);
  const [keyHazardFlash, setKeyHazardFlash] = useState<'lock' | 'unlock' | null>(null);
  const [keyAutoHidePaused, setKeyAutoHidePaused] = useState(false);
  const [keyRemainingMs, setKeyRemainingMs] = useState(KEY_AUTO_HIDE_MS);
  const [warmupActive, setWarmupActive] = useState(false);
  const [warmupPct, setWarmupPct] = useState(0);
  const [enginePrepared, setEnginePrepared] = useState(false);
  const [keyActionNote, setKeyActionNote] = useState<string | null>(null);

  const warmupTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  const clearWarmupTimer = useCallback(() => {
    if (warmupTimerRef.current !== null) {
      window.clearInterval(warmupTimerRef.current);
      warmupTimerRef.current = null;
    }
  }, []);

  const resetVehicleInteractionState = useCallback(() => {
    clearWarmupTimer();
    setIgnitionTested(false);
    setWarmupActive(false);
    setWarmupPct(0);
    setEnginePrepared(false);
    setDealerKeyVisible(false);
    setKeyDoorLocked(false);
    setKeyHazardFlash(null);
    setKeyActionNote(null);
    setKeyRemainingMs(KEY_AUTO_HIDE_MS);
  }, [clearWarmupTimer]);

  useEffect(() => {
    return () => {
      clearWarmupTimer();
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, [clearWarmupTimer]);

  useEffect(() => {
    if (!lotVehicles.some((v) => v.id === selectedVehicleId)) {
      setSelectedVehicleId(lotVehicles[0]?.id ?? null);
      setViewMode('exterior');
      resetVehicleInteractionState();
    }
  }, [lotVehicles, selectedVehicleId, resetVehicleInteractionState]);

  // Brief auto-hide countdown for the handed-over key fob (paused on hover or during warmup)
  useEffect(() => {
    if (!dealerKeyVisible || keyAutoHidePaused || warmupActive) return;
    const stepMs = 100;
    const id = window.setInterval(() => {
      setKeyRemainingMs((prev) => {
        if (prev <= stepMs) {
          setDealerKeyVisible(false);
          return 0;
        }
        return prev - stepMs;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [dealerKeyVisible, keyAutoHidePaused, warmupActive]);

  const activeVehicle: KomisLotVehicle | null =
    lotVehicles.find((v) => v.id === selectedVehicleId) ?? lotVehicles[0] ?? null;

  const activeKeyProfile = useMemo(
    () => (activeVehicle ? resolveKomisKeyProfile(activeVehicle, save.currentDate) : null),
    [activeVehicle, save.currentDate]
  );

  const triggerHazardFlash = useCallback((kind: 'lock' | 'unlock') => {
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    setKeyHazardFlash(kind);
    flashTimerRef.current = window.setTimeout(() => {
      setKeyHazardFlash(null);
    }, 550);
  }, []);

  const revealDealerKey = useCallback((note?: string) => {
    setKeyAutoHidePaused(false);
    setKeyRemainingMs(KEY_AUTO_HIDE_MS);
    setDealerKeyVisible(true);
    if (note) setKeyActionNote(note);
  }, []);

  const handleLockCar = () => {
    setKeyDoorLocked(true);
    setKeyRemainingMs(KEY_AUTO_HIDE_MS);
    playKeyFobChirpAudio(true);
    triggerHazardFlash('lock');
    if (ignitionTested || warmupActive) {
      clearWarmupTimer();
      setWarmupActive(false);
      setWarmupPct(0);
      setIgnitionTested(false);
      setEnginePrepared(false);
    }
    if (viewMode === 'interior') {
      setViewMode('exterior');
    }
    setKeyActionNote('Auto zablokowane. Odblokuj je kluczykiem, aby wejść do środka.');
  };

  const handleUnlockCar = () => {
    setKeyDoorLocked(false);
    setKeyRemainingMs(KEY_AUTO_HIDE_MS);
    playKeyFobChirpAudio(false);
    triggerHazardFlash('unlock');
    setKeyActionNote('Auto odblokowane. Możesz wejść do kokpitu lub odpalić silnik.');
  };

  const handleEnterCockpitFromKey = () => {
    if (keyDoorLocked) {
      setKeyRemainingMs(KEY_AUTO_HIDE_MS);
      triggerHazardFlash('lock');
      setKeyActionNote('Drzwi są zablokowane — najpierw kliknij „Odblokuj”.');
      return;
    }
    setDealerKeyVisible(false);
    setViewMode('interior');
  };

  const handleStartAndPrepare = () => {
    if (keyDoorLocked) {
      setKeyDoorLocked(false);
      playKeyFobChirpAudio(false);
      triggerHazardFlash('unlock');
    }
    clearWarmupTimer();
    setIgnitionTested(true);
    setEnginePrepared(false);
    setWarmupActive(true);
    setWarmupPct(8);
    setKeyRemainingMs(KEY_AUTO_HIDE_MS);
    setKeyActionNote('Odpalanie i przygotowanie pojazdu (rozgrzewanie silnika)...');
    playEngineRevAudio(1650, 7000, false);

    let progress = 8;
    warmupTimerRef.current = window.setInterval(() => {
      progress = Math.min(100, progress + 12);
      setWarmupPct(progress);
      if (progress === 44 || progress === 68) {
        playEngineRevAudio(progress === 44 ? 1250 : 920, 7000, false);
      }
      if (progress >= 100) {
        clearWarmupTimer();
        setWarmupActive(false);
        setEnginePrepared(true);
        setKeyRemainingMs(KEY_AUTO_HIDE_MS);
        setKeyActionNote('Silnik rozgrzany i gotowy do jazdy (780 RPM · 90°C).');
      }
    }, 260);
  };

  const age = getExactAge(save.birthDate, save.currentDate).years;
  const isAdult = age >= 18;
  const cashBal = Math.round((save.cashBalance || 0) * 100) / 100;
  const bankBal =
    Math.round((typeof save.bankBalance === 'number' ? save.bankBalance : save.balance) * 100) /
    100;
  const bikScore = save.creditScore || 0;
  const estApr = bikScore >= 680 ? 9.9 : bikScore >= 540 ? 11.9 : 13.9;

  const handleAskPermission = (v: KomisLotVehicle) => {
    const res = askOwnerPermissionToSitInside(save, activeLotId, v.id);
    onUpdateSave(res.nextState);
    setFeedback({ ok: res.allowed, text: res.reply });
    if (res.allowed) {
      clearWarmupTimer();
      setIgnitionTested(false);
      setWarmupActive(false);
      setWarmupPct(0);
      setEnginePrepared(false);
      setKeyDoorLocked(true);
      setKeyHazardFlash(null);
      setViewMode('exterior');
      revealDealerKey(`Właściciel (${v.ownerName}) udostępnił Ci kluczyk.`);
    }
  };

  const handleBuyCashOrBank = (v: KomisLotVehicle, method: 'cash' | 'bank') => {
    const res = buyKomisVehicleCash(save, activeLotId, v.id, method, parkPos);
    if (res.error) {
      setFeedback({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ ok: true, text: res.message || 'Pojazd zakupiony!' });
    setViewMode('exterior');
  };

  const handleSubmitInstallments = (v: KomisLotVehicle) => {
    const res = submitKomisOnlineInstallments(save, activeLotId, v.id, {
      downPaymentPct,
      termMonths,
      downPaymentMethod,
      parkPos,
    });
    if (res.error) {
      setFeedback({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ ok: true, text: res.message || 'Raty uruchomione!' });
    setViewMode('exterior');
  };

  const downPaymentPln = activeVehicle
    ? Math.round((activeVehicle.cashPricePln * downPaymentPct) / 100)
    : 0;
  const financedPln = activeVehicle
    ? Math.max(1000, activeVehicle.cashPricePln - downPaymentPln)
    : 0;
  const monthlyRatePln = calculateMonthlyInstallment(financedPln, estApr, termMonths);

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-6xl max-h-[94vh] rounded-2xl border border-slate-700/80 bg-slate-900 text-slate-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-slate-950 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{lot.isPublicParkingLot ? '🅿️ Duży Parking Miejski' : '🏬 Komis Samochodowy'}</span>
              <span>·</span>
              <span className="truncate">{lot.districtLabel}</span>
            </div>
            <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
              {lot.name}
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:block text-right font-mono text-xs tabular-nums">
              <p className="text-emerald-400">Gotówka: {formatPLN(cashBal)}</p>
              <p className="text-sky-400">mBank: {formatPLN(bankBal)}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zamknij plac"
              className="min-h-[42px] min-w-[42px] rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 flex items-center justify-center text-slate-300 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Lot Switcher Bar */}
        <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-900/90 flex items-center gap-2 overflow-x-auto">
          {AUTO_LOTS.map((l) => {
            const count = (market.lots[l.id] || []).filter((c) => !c.sold).length;
            const active = l.id === activeLotId;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  setActiveLotId(l.id);
                  setViewMode('exterior');
                  setFeedback(null);
                  resetVehicleInteractionState();
                }}
                className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'border-sky-400 bg-sky-500/20 text-white'
                    : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
                }`}
              >
                {l.isPublicParkingLot ? '🅿️ ' : '🏬 '}
                {l.shortName} ({count})
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            className={`mx-4 mt-3 rounded-xl border px-3.5 py-2.5 text-xs flex items-center justify-between gap-2 ${
              feedback.ok
                ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                : 'border-amber-500/40 bg-amber-950/40 text-amber-200'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-slate-400 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Vehicles on the lot */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Pojazdy na placu ({lotVehicles.length})</span>
              <span>Wszystkie &gt; 1 rok · używane</span>
            </div>
            <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
              {lotVehicles.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
                  Wszystkie auta na tym placu zostały już sprzedane.
                </div>
              ) : (
                lotVehicles.map((v) => {
                  const selected = v.id === activeVehicle?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVehicleId(v.id);
                        setViewMode('exterior');
                        resetVehicleInteractionState();
                        setFeedback(null);
                      }}
                      className={`w-full rounded-xl border p-2.5 text-left transition-all cursor-pointer flex items-center gap-3 ${
                        selected
                          ? 'border-sky-400 bg-sky-500/15'
                          : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-24 h-14 rounded-lg bg-white shrink-0 p-1">
                        <Car2DThumbnail config={v.config} className="w-full h-full" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-xs font-bold text-white truncate">
                            {v.brand} {v.modelName}
                          </p>
                          <span className="font-mono text-xs font-bold text-emerald-400 tabular-nums shrink-0">
                            {v.forSale ? formatPLN(v.cashPricePln) : 'Prywatny'}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-400 tabular-nums truncate">
                          {v.year} · {v.mileageKm.toLocaleString('pl-PL')} km · {v.config.hp} KM
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">
                          Właściciel: {v.ownerName}
                          {v.permissionToSitStatus === 'granted'
                            ? ' · Wnętrze otwarte'
                            : v.permissionToSitStatus === 'denied'
                              ? ' · Brak wstępu'
                              : ''}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Detailed Inspection, Interior Permission & Purchase */}
          <div className="lg:col-span-7 space-y-4">
            {!activeVehicle ? (
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-8 text-center text-sm text-slate-400">
                Wybierz pojazd z listy obok, aby rozpocząć oględziny.
              </div>
            ) : (
              <>
                {/* Action Mode Tabs */}
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
                  <button
                    type="button"
                    onClick={() => setViewMode('exterior')}
                    className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer ${
                      viewMode === 'exterior'
                        ? 'bg-sky-600 text-white'
                        : 'border border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Eye className="w-4 h-4" />
                    Oględziny zewnętrzne
                  </button>

                  {activeVehicle.permissionToSitStatus === 'granted' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          if (keyDoorLocked) {
                            revealDealerKey('Auto jest zablokowane — najpierw otwórz je kluczykiem.');
                            return;
                          }
                          setViewMode('interior');
                        }}
                        className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer ${
                          viewMode === 'interior'
                            ? 'bg-emerald-600 text-white'
                            : 'border border-emerald-500/50 bg-emerald-950/40 text-emerald-200 hover:bg-emerald-900/50'
                        }`}
                      >
                        <DoorOpen className="w-4 h-4" />
                        {keyDoorLocked ? 'Wsiądź (Zamknięte)' : 'Wsiądź do wnętrza (Otwarte)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (dealerKeyVisible) {
                            setDealerKeyVisible(false);
                          } else {
                            revealDealerKey();
                          }
                        }}
                        className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer border transition-colors ${
                          dealerKeyVisible
                            ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                            : 'border-slate-700 bg-slate-950 text-amber-300 hover:bg-slate-800'
                        }`}
                      >
                        <KeyRound className="w-4 h-4" />
                        Kluczyk
                        <span
                          className={`w-2 h-2 rounded-full ${
                            keyDoorLocked ? 'bg-rose-400' : 'bg-emerald-400'
                          }`}
                        />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={activeVehicle.permissionToSitStatus === 'denied'}
                      onClick={() => handleAskPermission(activeVehicle)}
                      className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold ${
                        activeVehicle.permissionToSitStatus === 'denied'
                          ? 'border border-rose-500/40 bg-rose-950/30 text-rose-300 cursor-not-allowed'
                          : 'border border-amber-400/70 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 cursor-pointer'
                      }`}
                    >
                      {activeVehicle.permissionToSitStatus === 'denied' ? (
                        <Lock className="w-4 h-4" />
                      ) : (
                        <MessageSquare className="w-4 h-4" />
                      )}
                      {activeVehicle.permissionToSitStatus === 'denied'
                        ? 'Właściciel odmówił wejścia'
                        : 'Zapytaj właściciela o wejście do środka'}
                    </button>
                  )}

                  {activeVehicle.acceptsOnlineInstallments && activeVehicle.forSale && (
                    <button
                      type="button"
                      onClick={() => setViewMode('online_installments')}
                      className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer ${
                        viewMode === 'online_installments'
                          ? 'bg-indigo-600 text-white'
                          : 'border border-indigo-500/50 bg-indigo-950/40 text-indigo-200 hover:bg-indigo-900/50'
                      }`}
                    >
                      <Globe className="w-4 h-4" />
                      Raty przez stronę ({lot.websiteDomain})
                    </button>
                  )}
                </div>

                {/* MODE 1: EXTERIOR INSPECTION */}
                {viewMode === 'exterior' && (
                  <div className="space-y-4">
                    <Car2DViewer
                      config={activeVehicle.config}
                      scenery="street"
                      year={activeVehicle.year}
                      plateNumber={activeVehicle.plateNumber}
                    />

                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <h3 className="font-display text-lg font-bold text-white">
                            {activeVehicle.brand} {activeVehicle.modelName} ({activeVehicle.year})
                          </h3>
                          <p className="text-xs text-slate-400">
                            {activeVehicle.config.trimName} · {activeVehicle.fuelType} · {activeVehicle.gearbox} · {activeVehicle.config.drive}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] text-slate-400">
                            {activeVehicle.forSale ? 'Cena zakupu' : 'Status pojazdu'}
                          </p>
                          <p className="font-mono text-lg font-bold text-emerald-400 tabular-nums">
                            {activeVehicle.forSale
                              ? formatPLN(activeVehicle.cashPricePln)
                              : 'Nie na sprzedaż'}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-800 text-xs">
                        <div>
                          <p className="text-slate-400">Przebieg</p>
                          <p className="font-mono font-bold text-white tabular-nums">
                            {activeVehicle.mileageKm.toLocaleString('pl-PL')} km
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400">Wiek pojazdu</p>
                          <p className="font-mono font-bold text-white tabular-nums">
                            {activeVehicle.year} ({activeVehicle.monthsOld} mies.)
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400">Stan tech. / wiz.</p>
                          <p className="font-semibold text-slate-200">
                            {activeVehicle.technicalCondition} / {activeVehicle.visualCondition}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400">Właściciel</p>
                          <p className="font-semibold text-slate-200 truncate">
                            {activeVehicle.ownerName}
                          </p>
                        </div>
                      </div>

                      <div className="text-xs text-slate-300 border-t border-slate-800 pt-2.5 space-y-1">
                        <p>
                          <span className="text-slate-400">VIN / Tablica:</span>{' '}
                          <span className="font-mono">{activeVehicle.vin} · {activeVehicle.plateNumber}</span>
                        </p>
                        <p>
                          <span className="text-slate-400">Historia i serwis:</span> {activeVehicle.serviceNote}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* MODE 2: INTERIOR / COCKPIT EXPERIENCE (REQUIRES OWNER PERMISSION) */}
                {viewMode === 'interior' && activeVehicle.permissionToSitStatus === 'granted' && (
                  <div className="rounded-2xl border border-emerald-500/40 bg-slate-950 p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <UserCheck className="w-5 h-5 text-emerald-400" />
                        <div>
                          <h3 className="font-display text-base font-bold text-white">
                            Wnętrze i kokpit: {activeVehicle.brand} {activeVehicle.modelName}
                          </h3>
                          <p className="text-xs text-emerald-300">
                            Siedzisz za kierownicą za zgodą właściciela ({activeVehicle.ownerName})
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => revealDealerKey()}
                          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 text-xs font-semibold text-amber-300 cursor-pointer"
                        >
                          <KeyRound className="w-4 h-4" />
                          Kluczyk
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (ignitionTested || warmupActive) {
                              clearWarmupTimer();
                              setWarmupActive(false);
                              setWarmupPct(0);
                              setIgnitionTested(false);
                              setEnginePrepared(false);
                            } else {
                              handleStartAndPrepare();
                            }
                          }}
                          className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold cursor-pointer ${
                            ignitionTested
                              ? warmupActive
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-emerald-500 text-slate-950'
                              : 'border border-amber-400/70 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                          }`}
                        >
                          {warmupActive ? (
                            <Flame className="w-4 h-4" />
                          ) : (
                            <Power className="w-4 h-4" />
                          )}
                          {warmupActive
                            ? `Przygotowywanie (${warmupPct}%)`
                            : ignitionTested
                              ? enginePrepared
                                ? 'Gotowy (780 obr/min) · Zgaś'
                                : 'Silnik pracuje (780 obr/min)'
                              : 'Odpal i przygotuj'}
                        </button>
                      </div>
                    </div>

                    {/* Visual Cockpit & Instrument Cluster */}
                    <div
                      className="rounded-xl border border-slate-800 p-4 space-y-4"
                      style={{
                        background:
                          'radial-gradient(circle at 50% 0%, rgba(15,23,42,0.95), rgba(2,6,23,1))',
                      }}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                        {/* Steering Wheel */}
                        <div className="flex flex-col items-center gap-2">
                          <div
                            className="w-28 h-28 rounded-full border-[10px] border-slate-700 flex items-center justify-center relative shadow-inner"
                            style={{
                              boxShadow: `inset 0 0 14px ${activeVehicle.config.interiorAccentHex}55`,
                            }}
                          >
                            <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-[10px] font-bold text-slate-200">
                              {activeVehicle.brand.slice(0, 4).toUpperCase()}
                            </div>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            Kierownica · Przeszycia{' '}
                            <span
                              className="inline-block w-2.5 h-2.5 rounded-full align-middle border border-slate-500"
                              style={{ backgroundColor: activeVehicle.config.interiorAccentHex }}
                            />
                          </span>
                        </div>

                        {/* Digital/Analog Cluster */}
                        <div className="sm:col-span-2 rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400 flex items-center gap-1.5">
                              <Gauge className="w-4 h-4 text-sky-400" />
                              Zestaw wskaźników (Licznik)
                            </span>
                            <span
                              className={`font-mono text-[11px] font-bold ${
                                warmupActive
                                  ? 'text-amber-300'
                                  : ignitionTested
                                    ? 'text-emerald-400'
                                    : 'text-slate-400'
                              }`}
                            >
                              {warmupActive
                                ? `ROZGRZEWANIE · ${warmupPct}%`
                                : ignitionTested
                                  ? enginePrepared
                                    ? 'GOTOWY DO JAZDY · 90°C'
                                    : 'ZAPŁON WŁĄCZONY · OK'
                                  : 'TRYB POSTOJU'}
                            </span>
                          </div>
                          {warmupActive && (
                            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-200"
                                style={{ width: `${warmupPct}%` }}
                              />
                            </div>
                          )}
                          <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-center">
                            <div className="rounded-lg bg-slate-950 border border-slate-800 p-2">
                              <p className="text-[10px] text-slate-400 font-sans">Przebieg</p>
                              <p className="text-xs sm:text-sm font-bold text-white">
                                {activeVehicle.mileageKm.toLocaleString('pl-PL')} km
                              </p>
                            </div>
                            <div className="rounded-lg bg-slate-950 border border-slate-800 p-2">
                              <p className="text-[10px] text-slate-400 font-sans">Obroty</p>
                              <p
                                className={`text-xs sm:text-sm font-bold ${
                                  warmupActive
                                    ? 'text-amber-300'
                                    : ignitionTested
                                      ? 'text-emerald-300'
                                      : 'text-slate-400'
                                }`}
                              >
                                {warmupActive
                                  ? `${Math.round(1180 - warmupPct * 4)} RPM`
                                  : ignitionTested
                                    ? '780 RPM'
                                    : '0 RPM'}
                              </p>
                            </div>
                            <div className="rounded-lg bg-slate-950 border border-slate-800 p-2">
                              <p className="text-[10px] text-slate-400 font-sans">Paliwo / Temp.</p>
                              <p className="text-xs sm:text-sm font-bold text-emerald-300">
                                55% ·{' '}
                                {warmupActive
                                  ? `${Math.round(35 + warmupPct * 0.55)}°C`
                                  : enginePrepared
                                    ? '90°C'
                                    : '12.6V'}
                              </p>
                            </div>
                          </div>
                          <div className="text-xs text-slate-300 space-y-1 pt-1">
                            <p className="flex items-center gap-2">
                              <span
                                className="w-4 h-4 rounded border border-slate-600 shrink-0"
                                style={{ backgroundColor: activeVehicle.config.interiorHex }}
                              />
                              <span>Tapicerka: {activeVehicle.interiorSummary}</span>
                            </p>
                            <p className="text-slate-400">{activeVehicle.dashboardCondition}</p>
                            <p className="text-slate-400">{activeVehicle.scentNote}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* MODE 3: KOMIS ONLINE INSTALLMENTS PORTAL ("raty przez stronę") */}
                {viewMode === 'online_installments' &&
                  activeVehicle.acceptsOnlineInstallments &&
                  activeVehicle.forSale && (
                    <div className="rounded-2xl border border-indigo-500/40 bg-slate-950 p-4 sm:p-5 space-y-4">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                        <div className="flex items-center gap-2">
                          <Globe className="w-5 h-5 text-indigo-400" />
                          <div>
                            <p className="text-[11px] font-mono text-indigo-300">
                              https://{lot.websiteDomain}/raty-online
                            </p>
                            <h3 className="font-display text-base font-bold text-white">
                              Wniosek ratalny online — {activeVehicle.brand} {activeVehicle.modelName}
                            </h3>
                          </div>
                        </div>
                        <span className="font-mono text-xs text-slate-300 tabular-nums">
                          BIK: {bikScore} pkt
                        </span>
                      </div>

                      <div className="space-y-3 text-xs">
                        <div className="space-y-1.5">
                          <div className="flex justify-between">
                            <span className="text-slate-300">Wpłata własna ({downPaymentPct}%)</span>
                            <span className="font-mono font-bold text-white tabular-nums">
                              {formatPLN(downPaymentPln)}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={5}
                            max={60}
                            step={5}
                            value={downPaymentPct}
                            onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                            className="w-full accent-indigo-400 cursor-pointer"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <p className="text-slate-400">Okres spłaty</p>
                            <div className="grid grid-cols-4 gap-1.5">
                              {([12, 24, 36, 48] as const).map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => setTermMonths(m)}
                                  className={`min-h-[40px] rounded-lg font-mono font-bold cursor-pointer ${
                                    termMonths === m
                                      ? 'bg-indigo-600 text-white'
                                      : 'border border-slate-700 bg-slate-900 text-slate-300'
                                  }`}
                                >
                                  {m}m
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <p className="text-slate-400">Sposób wpłaty własnej</p>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => setDownPaymentMethod('cash')}
                                className={`min-h-[40px] rounded-lg font-semibold cursor-pointer ${
                                  downPaymentMethod === 'cash'
                                    ? 'bg-emerald-600 text-white'
                                    : 'border border-slate-700 bg-slate-900 text-slate-300'
                                }`}
                              >
                                Gotówka
                              </button>
                              <button
                                type="button"
                                onClick={() => setDownPaymentMethod('bank')}
                                className={`min-h-[40px] rounded-lg font-semibold cursor-pointer ${
                                  downPaymentMethod === 'bank'
                                    ? 'bg-sky-600 text-white'
                                    : 'border border-slate-700 bg-slate-900 text-slate-300'
                                }`}
                              >
                                Przelew mBank
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/25 p-3.5 flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums">
                          <div>
                            <p className="text-[11px] font-sans text-slate-400">
                              Kwota kredytu: {formatPLN(financedPln)} · RRSO {estApr}%
                            </p>
                            <p className="text-base font-bold text-indigo-300">
                              Rata: {formatPLN(monthlyRatePln)} / mies.
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={!isAdult}
                            onClick={() => handleSubmitInstallments(activeVehicle)}
                            className={`min-h-[44px] rounded-xl px-4 text-xs font-sans font-bold cursor-pointer ${
                              isAdult
                                ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {isAdult
                              ? `Kup na raty przez stronę (wpłata ${formatPLN(downPaymentPln)})`
                              : 'Dostępne od 18 lat'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                {/* Purchase Actions Footer (Cash / Bank / Online Installments shortcut) */}
                {activeVehicle.forSale ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      disabled={!isAdult || cashBal < activeVehicle.cashPricePln}
                      onClick={() => handleBuyCashOrBank(activeVehicle, 'cash')}
                      className={`min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-3.5 text-xs font-bold transition-colors ${
                        isAdult && cashBal >= activeVehicle.cashPricePln
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Banknote className="w-4 h-4 shrink-0" />
                      <span>Kup za gotówkę</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isAdult || bankBal < activeVehicle.cashPricePln}
                      onClick={() => handleBuyCashOrBank(activeVehicle, 'bank')}
                      className={`min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-3.5 text-xs font-bold transition-colors ${
                        isAdult && bankBal >= activeVehicle.cashPricePln
                          ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <CreditCard className="w-4 h-4 shrink-0" />
                      <span>Kup przelewem</span>
                    </button>

                    {activeVehicle.acceptsOnlineInstallments ? (
                      <button
                        type="button"
                        onClick={() => setViewMode('online_installments')}
                        className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-400/70 bg-indigo-600/20 hover:bg-indigo-600/35 px-3.5 text-xs font-bold text-indigo-200 cursor-pointer"
                      >
                        <Globe className="w-4 h-4 shrink-0" />
                        <span>Raty przez stronę</span>
                      </button>
                    ) : (
                      <div className="min-h-[46px] rounded-xl border border-slate-800 bg-slate-950/70 px-3 flex items-center justify-center text-[11px] text-slate-400 text-center">
                        Prywatna sprzedaż (bez rat)
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 text-xs text-slate-400 flex items-center gap-2.5">
                    <CarFront className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>
                      Auto należy do osoby prywatnej zaparkowanej na placu ({activeVehicle.ownerName}) i nie jest wystawione na sprzedaż.
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Floating Interactive Komis Car Key Fob Overlay */}
      {dealerKeyVisible &&
        activeVehicle &&
        activeVehicle.permissionToSitStatus === 'granted' &&
        activeKeyProfile && (
          <div className="fixed inset-x-0 bottom-3 sm:bottom-6 z-[140] flex justify-center px-3 pointer-events-none">
            <div
              onMouseEnter={() => setKeyAutoHidePaused(true)}
              onMouseLeave={() => setKeyAutoHidePaused(false)}
              onTouchStart={() => setKeyRemainingMs(KEY_AUTO_HIDE_MS)}
              className={`pointer-events-auto relative w-full max-w-md rounded-2xl border bg-slate-950/95 backdrop-blur-md shadow-2xl overflow-hidden transition-all ${
                keyHazardFlash === 'lock'
                  ? 'border-rose-400 ring-2 ring-rose-400/50'
                  : keyHazardFlash === 'unlock'
                    ? 'border-emerald-400 ring-2 ring-emerald-400/50'
                    : 'border-slate-700/90'
              }`}
            >
              {/* Top header */}
              <div className="px-4 pt-3 pb-2 flex items-start justify-between gap-3 border-b border-slate-800/80">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-16 rounded-xl bg-slate-900 border border-slate-700/80 flex items-center justify-center p-1 shrink-0 relative">
                    <img
                      src={getCarKeyDisplayGraphicUrl(activeKeyProfile)}
                      alt={`Kluczyk ${activeVehicle.brand}`}
                      className={`w-full h-full object-contain transition-transform duration-200 ${
                        keyHazardFlash ? 'scale-110' : ''
                      }`}
                    />
                    <span
                      className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${
                        keyHazardFlash === 'lock'
                          ? 'bg-rose-400 shadow-[0_0_8px_#fb7185]'
                          : keyHazardFlash === 'unlock'
                            ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                            : keyDoorLocked
                              ? 'bg-rose-500/80'
                              : 'bg-emerald-400/80'
                      }`}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] text-amber-300 font-semibold">
                      <KeyRound className="w-3.5 h-3.5 shrink-0" />
                      <span>Kluczyk z komisu · {activeVehicle.plateNumber}</span>
                    </div>
                    <p className="font-display text-sm font-bold text-white truncate">
                      {activeVehicle.brand} {activeVehicle.modelName} ({activeVehicle.year})
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] font-mono font-bold">
                      <span
                        className={`px-1.5 py-0.5 rounded ${
                          keyDoorLocked
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        }`}
                      >
                        {keyDoorLocked ? 'ZAMKNIĘTE' : 'OTWARTE'}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded ${
                          warmupActive
                            ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                            : enginePrepared
                              ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
                              : ignitionTested
                                ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40'
                                : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}
                      >
                        {warmupActive
                          ? `ROZGRZEWANIE ${warmupPct}%`
                          : enginePrepared
                            ? 'GOTOWY · 780 RPM'
                            : ignitionTested
                              ? 'ODPALONY'
                              : 'SILNIK OFF'}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDealerKeyVisible(false)}
                  aria-label="Schowaj kluczyk"
                  className="min-h-[34px] min-w-[34px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Status note & warmup bar */}
              <div className="px-4 py-2 space-y-1.5">
                {keyActionNote && (
                  <p className="text-[11px] text-slate-300 leading-snug">{keyActionNote}</p>
                )}
                {warmupActive && (
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-200"
                      style={{ width: `${warmupPct}%` }}
                    />
                  </div>
                )}
              </div>

              {/* 4 Key Fob Action Buttons */}
              <div className="px-4 pb-3.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleLockCar}
                  className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold cursor-pointer transition-colors ${
                    keyDoorLocked
                      ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                      : 'border-slate-700 bg-slate-900 hover:bg-rose-950/50 hover:border-rose-500/60 text-slate-200'
                  }`}
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  Zablokuj
                </button>

                <button
                  type="button"
                  onClick={handleUnlockCar}
                  className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold cursor-pointer transition-colors ${
                    !keyDoorLocked
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                      : 'border-slate-700 bg-slate-900 hover:bg-emerald-950/50 hover:border-emerald-500/60 text-slate-200'
                  }`}
                >
                  <Unlock className="w-4 h-4 shrink-0" />
                  Odblokuj
                </button>

                <button
                  type="button"
                  onClick={handleEnterCockpitFromKey}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold cursor-pointer transition-colors ${
                    keyDoorLocked
                      ? 'border border-slate-700 bg-slate-900/70 text-slate-400 hover:border-amber-500/60'
                      : 'bg-sky-600 hover:bg-sky-500 text-white'
                  }`}
                >
                  <DoorOpen className="w-4 h-4 shrink-0" />
                  Wejdź do kokpitu
                </button>

                <button
                  type="button"
                  onClick={handleStartAndPrepare}
                  disabled={warmupActive}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors ${
                    warmupActive
                      ? 'bg-amber-500/30 border border-amber-400/60 text-amber-100 cursor-wait'
                      : enginePrepared
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                  }`}
                >
                  {warmupActive ? (
                    <Flame className="w-4 h-4 shrink-0" />
                  ) : (
                    <Power className="w-4 h-4 shrink-0" />
                  )}
                  {warmupActive
                    ? 'Przygotowuję...'
                    : enginePrepared
                      ? 'Gotowy (Odpal znów)'
                      : 'Odpal i przygotuj'}
                </button>
              </div>

              {/* Subtle auto-hide countdown strip */}
              <div className="h-1 w-full bg-slate-900">
                <div
                  className={`h-full transition-all duration-100 ${
                    warmupActive ? 'bg-amber-400/80' : 'bg-sky-400/70'
                  }`}
                  style={{
                    width: `${warmupActive ? 100 : Math.max(0, Math.min(100, (keyRemainingMs / KEY_AUTO_HIDE_MS) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        )}
    </div>
  );
};
