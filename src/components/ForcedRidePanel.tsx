import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  RobberyTensionBar,
  type ExecutingTensionState,
  type TensionParticleBurstKind,
} from './RobberyTensionBar';
import {
  ActiveForcedRideState,
  computeForcedRideStealthMetrics,
  FORCED_RIDE_DRIVING_STYLES,
  ForcedRideDestinationOption,
  ForcedRideDrivingStyle,
  getForcedRideStyleMeta,
  MurderMethod,
} from '../game/carjackingSystem';
import { getRestraintLabel } from '../game/captiveSystem';
import { LiveAtmKiosk, SecludedLocationInfo, Vec2 } from '../game/liveWorld';
import { RestraintMode } from '../game/types';

interface ForcedRidePanelProps {
  ride: ActiveForcedRideState;
  destinations: ForcedRideDestinationOption[];
  secludedInfo: SecludedLocationInfo;
  hasBalaclava: boolean;
  distanceToTargetPx: number | null;
  carPos?: Vec2 | null;
  nearbyAtm?: LiveAtmKiosk | null;
  initialDestTab?: 'secluded' | 'atm' | 'addresses';
  isNearPlayerHome?: boolean;
  onSelectDestination: (dest: ForcedRideDestinationOption) => void;
  onChangeDrivingStyle: (style: ForcedRideDrivingStyle) => void;
  onStealPhone: () => void;
  onDemandCash: () => void;
  onDemandBlik: () => void;
  onTextFamilyBlik: () => void;
  onAskBankBalance: () => void;
  onWithdrawAtAtm: () => void;
  onTakeOnlineLoan: (payoutMode: 'driver_bank' | 'direct_blik') => void;
  onRestrainDriver: (mode: RestraintMode) => void;
  onPlaceRestrainedDriver: (location: 'backseat' | 'trunk' | 'home') => void;
  onOrderDriverExit: (stealPhoneToo: boolean) => void;
  onMurderDriver: (method: MurderMethod) => void;
  onTakeDriverWheel: () => void;
  onAbortExit: () => void;
  timeSpeed?: number;
  onSetTimeSpeed?: (speed: number) => void;
}

export const ForcedRidePanel: React.FC<ForcedRidePanelProps> = ({
  ride,
  destinations,
  secludedInfo,
  hasBalaclava,
  distanceToTargetPx,
  carPos = null,
  nearbyAtm = null,
  initialDestTab = 'secluded',
  isNearPlayerHome = false,
  onSelectDestination,
  onChangeDrivingStyle,
  onStealPhone,
  onDemandCash,
  onDemandBlik,
  onTextFamilyBlik,
  onAskBankBalance,
  onWithdrawAtAtm,
  onTakeOnlineLoan,
  onRestrainDriver,
  onPlaceRestrainedDriver,
  onOrderDriverExit,
  onMurderDriver,
  onTakeDriverWheel,
  onAbortExit,
  timeSpeed = 1,
  onSetTimeSpeed,
}) => {
  const hasRealGun = Boolean(
    ride.capabilities ? ride.capabilities.lethalFirearmName : ride.weapon.isLethalFirearm
  );
  const hasKnife = Boolean(
    ride.capabilities ? ride.capabilities.knifeName : ride.weapon.kind === 'knife'
  );
  const hasGasPistolOnly = Boolean(ride.capabilities?.hasGasPistolOnly);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [destTab, setDestTab] = useState<'secluded' | 'atm' | 'addresses'>(initialDestTab);
  const [addressQuery, setAddressQuery] = useState('');
  const [showDestPicker, setShowDestPicker] = useState<boolean>(
    ride.phase === 'choosing_address'
  );
  const [executing, setExecuting] = useState<ExecutingTensionState | null>(null);
  const [burstSignal, setBurstSignal] = useState<{ id: number; kind: TensionParticleBurstKind } | null>(null);
  const execTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (execTimerRef.current !== null) window.clearInterval(execTimerRef.current);
    };
  }, []);

  const triggerBurst = (kind: TensionParticleBurstKind) => {
    setBurstSignal({ id: Date.now() + Math.random(), kind });
  };

  const runWithTension = (
    label: string,
    kind: TensionParticleBurstKind,
    fn: () => void
  ) => {
    if (execTimerRef.current !== null) window.clearInterval(execTimerRef.current);
    const startMs = performance.now();
    const durationMs = 540;
    setExecuting({ label, progress: 10, kind });
    triggerBurst(kind);
    execTimerRef.current = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((performance.now() - startMs) / durationMs) * 100));
      if (pct >= 100) {
        if (execTimerRef.current !== null) {
          window.clearInterval(execTimerRef.current);
          execTimerRef.current = null;
        }
        setExecuting(null);
        triggerBurst(kind);
        fn();
      } else {
        setExecuting({ label, progress: pct, kind });
      }
    }, 35);
  };

  const liveTensionPct = Math.min(
    100,
    Math.round(
      26 +
        ride.fearLevel * 0.45 +
        (ride.driverRestraint ? 14 : 0) +
        (ride.drivingStyle === 'reckless'
          ? 16
          : ride.drivingStyle === 'dynamic'
            ? 9
            : ride.drivingStyle === 'calm'
              ? -6
              : 3) +
        (executing ? 18 : 0)
    )
  );

  const styleMeta = getForcedRideStyleMeta(ride.drivingStyle);
  const stealth = useMemo(
    () =>
      computeForcedRideStealthMetrics({
        secluded: secludedInfo,
        phoneStolen: ride.phoneStolen,
        hasBalaclava,
        drivingStyle: ride.drivingStyle,
      }),
    [secludedInfo, ride.phoneStolen, hasBalaclava, ride.drivingStyle]
  );

  const secludedList = useMemo(
    () =>
      destinations.filter(
        (d) => d.category === 'secluded_forest' || d.category === 'secluded_village'
      ),
    [destinations]
  );

  const atmList = useMemo(() => {
    const q = addressQuery.trim().toLowerCase();
    const list = destinations.filter((d) => d.category === 'atm');
    const filtered = q
      ? list.filter(
          (d) =>
            d.label.toLowerCase().includes(q) ||
            d.shortLabel.toLowerCase().includes(q) ||
            d.subtitle.toLowerCase().includes(q)
        )
      : list;
    if (!carPos) return filtered;
    return [...filtered].sort(
      (a, b) =>
        Math.hypot(a.pos.x - carPos.x, a.pos.y - carPos.y) -
        Math.hypot(b.pos.x - carPos.x, b.pos.y - carPos.y)
    );
  }, [destinations, addressQuery, carPos]);

  const addressList = useMemo(() => {
    const q = addressQuery.trim().toLowerCase();
    const list = destinations.filter(
      (d) => d.category === 'city_address' || d.category === 'hideout'
    );
    if (!q) return list;
    return list.filter(
      (d) =>
        d.label.toLowerCase().includes(q) ||
        d.shortLabel.toLowerCase().includes(q) ||
        d.subtitle.toLowerCase().includes(q)
    );
  }, [destinations, addressQuery]);

  const distLabel =
    distanceToTargetPx !== null
      ? distanceToTargetPx >= 1000
        ? `${(distanceToTargetPx / 420).toFixed(1)} km`
        : `${Math.max(10, Math.round(distanceToTargetPx / 4.2))} m`
      : null;

  const phoneName = ride.driver.phoneModel || 'Smartfon kierowcy';
  const activeAtmDailyLimit =
    nearbyAtm?.dailyLimit ?? ride.destination?.atmMeta?.dailyLimit ?? 8000;
  const activeAtmName =
    nearbyAtm?.name ?? ride.destination?.atmMeta?.name ?? 'Bankomat';
  const activeAtmLoc =
    nearbyAtm?.locationLabel ?? ride.destination?.atmMeta?.locationLabel ?? 'przy drodze';
  const isAtAtmNow =
    Boolean(nearbyAtm) || (ride.destination?.category === 'atm' && ride.phase === 'arrived');
  const maxAtmWithdrawNow = Math.min(ride.driverBankBalancePln, activeAtmDailyLimit);

  const seatHeaderTitle =
    ride.seatId === 'rear_left'
      ? 'Tył za kierowcą · Groźba kierowcy'
      : ride.seatId === 'rear_right'
        ? 'Tył prawy · Groźba kierowcy'
        : ride.seatId === 'rear_center'
          ? 'Tył środek · Groźba kierowcy'
          : 'Fotel z przodu · Groźba kierowcy';

  return (
    <div className="pointer-events-auto w-full max-w-[445px] rounded-2xl border border-rose-500/70 bg-slate-950/94 text-slate-100 shadow-2xl backdrop-blur-md overflow-hidden">
      {/* Header */}
      <div
        className={`flex items-center justify-between gap-2 bg-gradient-to-r from-rose-950/90 via-slate-900 to-slate-950 px-3 py-2 ${
          isCollapsed ? '' : 'border-b border-rose-500/35'
        }`}
      >
        <button
          type="button"
          onClick={() => setIsCollapsed((prev) => !prev)}
          className="min-w-0 flex-1 text-left cursor-pointer"
          aria-expanded={!isCollapsed}
          title={isCollapsed ? 'Rozwiń panel' : 'Zwiń panel'}
        >
          <div className="flex items-center gap-1.5 text-[11px] font-black text-rose-300">
            <span>{ride.weapon.icon}</span>
            <span className="truncate">{seatHeaderTitle}</span>
          </div>
          <div className="text-[10px] text-slate-300 truncate">
            {isCollapsed && ride.destination ? (
              <>
                {ride.destination.icon} {ride.destination.shortLabel}
                {distLabel ? ` · ${ride.phase === 'arrived' ? '✅ Na miejscu' : distLabel}` : ''}
              </>
            ) : (
              <>
                {ride.driver.brand} {ride.driver.modelName}{' '}
                <span className="ml-1 rounded bg-white px-1 font-mono text-[9px] font-black text-slate-950">
                  {ride.driver.plateNumber}
                </span>{' '}
                · {ride.driver.name}
              </>
            )}
          </div>
        </button>
        <div className="shrink-0 flex items-center gap-1.5">
          <div className="rounded-md border border-amber-400/50 bg-amber-950/70 px-1.5 py-0.5 text-[10px] font-black text-amber-200 whitespace-nowrap">
            {ride.driverKilled
              ? '💀 Kierowca nie żyje'
              : ride.phase === 'driving'
                ? `${styleMeta.icon} ${styleMeta.displayKmh} km/h`
                : ride.phase === 'driver_ejected'
                  ? '🚪 Kierowca wysiadł'
                  : ride.phase === 'arrived'
                    ? '✅ Na miejscu'
                    : '🛑 Stoi'}
          </div>
          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="min-h-[30px] rounded-lg border border-slate-700 bg-slate-900/90 hover:bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-200 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            aria-label={isCollapsed ? 'Rozwiń panel' : 'Zwiń panel'}
            aria-expanded={!isCollapsed}
          >
            {isCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Rozwiń</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Zwiń</span>
              </>
            )}
          </button>
        </div>
      </div>

      {onSetTimeSpeed && (
        <div className="flex items-center justify-between gap-2 border-b border-rose-500/25 bg-slate-900/90 px-3 py-1.5">
          <span className="text-[10px] font-bold text-slate-300">
            ⏱️ Tempo jazdy (max 5x)
          </span>
          <div className="inline-flex items-center gap-1" role="group" aria-label="Przyspieszenie czasu w pojeździe">
            {[1, 2, 3, 5].map((spd) => {
              const active = Math.min(5, Math.max(1, Math.round(timeSpeed))) === spd;
              return (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onSetTimeSpeed(spd)}
                  className={`min-w-[28px] h-6 px-1.5 rounded-md border font-mono text-[10px] font-black cursor-pointer transition-all active:scale-95 ${
                    active
                      ? 'border-rose-300/75 bg-rose-600 text-white shadow'
                      : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {spd}x
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!isCollapsed && (
      <div className="p-2.5 space-y-2 max-h-[68vh] overflow-y-auto">
        {/* Driver reaction */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-[11px] text-amber-100 leading-snug">
          <span className="font-bold text-rose-300 mr-1">
            {ride.driver.gender === 'female' ? '👩' : '👨'} {ride.driver.name}:
          </span>
          {ride.driverDialogue}
        </div>

        <RobberyTensionBar
          compact
          tensionPct={liveTensionPct}
          title="Napięcie w kabinie"
          executing={executing}
          burstSignal={burstSignal}
        />

        {/* If driver already exited -> show summary & take wheel CTA */}
        {ride.phase === 'driver_ejected' && ride.ejectionSummary ? (
          <div className="space-y-2">
            <div
              className={`rounded-xl border p-2.5 text-[11px] leading-relaxed ${
                ride.ejectionSummary.reportedToPolice
                  ? 'border-rose-500/70 bg-rose-950/60 text-rose-100'
                  : 'border-emerald-500/70 bg-emerald-950/60 text-emerald-100'
              }`}
            >
              {ride.ejectionSummary.message}
            </div>
            <button
              type="button"
              onClick={onTakeDriverWheel}
              className="w-full min-h-[38px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs px-3 py-2 cursor-pointer shadow-lg"
            >
              🔑 Przesiądź się za kierownicę i odjedź autem
            </button>
          </div>
        ) : (
          <>
            {/* Current Destination Summary + Toggle */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[9px] uppercase tracking-wider font-bold text-slate-400">
                    Wskazany adres / cel jazdy
                  </div>
                  <div className="text-[11px] font-bold text-white truncate">
                    {ride.destination
                      ? `${ride.destination.icon} ${ride.destination.label}`
                      : 'Wybierz adres lub ustronne miejsce...'}
                  </div>
                  {ride.destination && distLabel && (
                    <div className="text-[10px] text-sky-300 font-semibold">
                      {ride.phase === 'arrived'
                        ? '✅ Dojechano na miejsce — możesz kazać kierowcy wysiąść'
                        : `🧭 Dystans do celu: ~${distLabel}`}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowDestPicker((prev) => !prev)}
                  className="shrink-0 rounded-lg border border-sky-500/50 bg-sky-950/70 hover:bg-sky-900/80 px-2 py-1 text-[10px] font-bold text-sky-200 cursor-pointer"
                >
                  {showDestPicker ? 'Zwiń listę' : ride.destination ? 'Zmień adres' : 'Wybierz cel'}
                </button>
              </div>

              {showDestPicker && (
                <div className="pt-1.5 border-t border-slate-800 space-y-1.5">
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => setDestTab('secluded')}
                      className={`rounded-lg px-1.5 py-1 text-[10px] font-bold cursor-pointer ${
                        destTab === 'secluded'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      🌲 Las / Wieś
                    </button>
                    <button
                      type="button"
                      onClick={() => setDestTab('atm')}
                      className={`rounded-lg px-1.5 py-1 text-[10px] font-bold cursor-pointer ${
                        destTab === 'atm'
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      🏧 Bankomaty
                    </button>
                    <button
                      type="button"
                      onClick={() => setDestTab('addresses')}
                      className={`rounded-lg px-1.5 py-1 text-[10px] font-bold cursor-pointer ${
                        destTab === 'addresses'
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      📍 Adresy
                    </button>
                  </div>

                  {(destTab === 'addresses' || destTab === 'atm') && (
                    <input
                      type="text"
                      value={addressQuery}
                      onChange={(e) => setAddressQuery(e.target.value)}
                      placeholder={
                        destTab === 'atm'
                          ? 'Szukaj bankomatu lub dzielnicy...'
                          : 'Szukaj adresu, sklepu, miasta...'
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                    />
                  )}

                  <div className="max-h-[145px] overflow-y-auto space-y-1 pr-0.5">
                    {(destTab === 'secluded'
                      ? secludedList
                      : destTab === 'atm'
                        ? atmList
                        : addressList
                    ).map((dest) => {
                      const active = ride.destination?.id === dest.id;
                      const pxDist =
                        dest.category === 'atm' && carPos
                          ? Math.hypot(dest.pos.x - carPos.x, dest.pos.y - carPos.y)
                          : null;
                      const atmDistStr =
                        pxDist !== null
                          ? pxDist >= 1000
                            ? `${(pxDist / 420).toFixed(1)} km`
                            : `${Math.max(10, Math.round(pxDist / 4.2))} m`
                          : null;
                      return (
                        <button
                          key={dest.id}
                          type="button"
                          onClick={() => {
                            onSelectDestination(dest);
                            setShowDestPicker(false);
                          }}
                          className={`w-full text-left rounded-lg border px-2 py-1.5 transition cursor-pointer ${
                            active
                              ? 'border-emerald-400 bg-emerald-950/70'
                              : dest.category === 'atm'
                                ? 'border-teal-800/70 bg-slate-950/85 hover:border-teal-500/80'
                                : 'border-slate-800 bg-slate-950/80 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5 text-[11px] font-bold text-white">
                            <span className="truncate">
                              {dest.icon} {dest.label}
                            </span>
                            <div className="shrink-0 flex items-center gap-1">
                              {atmDistStr && (
                                <span className="text-[9px] font-bold text-teal-300">
                                  ~{atmDistStr}
                                </span>
                              )}
                              {active && (
                                <span className="text-[9px] font-black text-emerald-300">
                                  CEL
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="text-[9px] text-slate-400 truncate">{dest.subtitle}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Driving Style Selector */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2 space-y-1">
              <div className="flex items-center justify-between text-[9px] uppercase tracking-wider font-bold text-slate-400">
                <span>Styl jazdy kierowcy</span>
                <span className="text-amber-300 normal-case font-semibold">{styleMeta.desc}</span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {FORCED_RIDE_DRIVING_STYLES.map((st) => {
                  const selected = ride.drivingStyle === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onChangeDrivingStyle(st.id)}
                      className={`rounded-lg border px-1.5 py-1.5 text-center transition cursor-pointer ${
                        selected
                          ? 'border-rose-400 bg-rose-950/80 text-white shadow-sm'
                          : 'border-slate-800 bg-slate-950/80 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="text-xs leading-none">{st.icon}</div>
                      <div className="text-[10px] font-bold mt-0.5 truncate">{st.shortLabel}</div>
                      <div className="text-[8px] text-slate-400">{st.displayKmh} km/h</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Environment / Police Stealth Telemetry */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2 space-y-1">
              <div className="flex flex-wrap items-center gap-1 text-[9px] font-bold">
                <span
                  className={`rounded-md px-1.5 py-0.5 ${
                    secludedInfo.isSecluded
                      ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/40'
                      : 'bg-amber-950/80 text-amber-200 border border-amber-500/40'
                  }`}
                >
                  {secludedInfo.terrainLabel}
                </span>
                <span
                  className={`rounded-md px-1.5 py-0.5 ${
                    secludedInfo.isNight
                      ? 'bg-indigo-950/90 text-indigo-200 border border-indigo-500/40'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {secludedInfo.isNight ? '🌙 Noc (+osłona)' : secludedInfo.isDuskOrNight ? '🌆 Zmierzch/Świt' : '☀️ Dzień'}
                </span>
                <span
                  className={`rounded-md px-1.5 py-0.5 ${
                    secludedInfo.isLowTraffic
                      ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40'
                      : 'bg-rose-950/80 text-rose-200 border border-rose-500/40'
                  }`}
                >
                  {secludedInfo.isLowTraffic ? '🚗 Mały ruch' : `🚕 Ruch (${secludedInfo.nearbyTrafficCount} aut)`}
                </span>
                <span
                  className={`rounded-md px-1.5 py-0.5 ${
                    ride.phoneStolen
                      ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/40'
                      : 'bg-rose-950/90 text-rose-200 border border-rose-500/40'
                  }`}
                >
                  {ride.phoneStolen ? '📱 Telefon zabrany' : '📱 Ma telefon (112!)'}
                </span>
              </div>

              <div className="flex items-center justify-between text-[10px] pt-0.5">
                <span className="text-slate-300">
                  Cicha ucieczka bez szybkiego zgłoszenia na 112:
                </span>
                <span
                  className={`font-black ${
                    stealth.cleanEscapePct >= 75
                      ? 'text-emerald-400'
                      : stealth.cleanEscapePct >= 45
                        ? 'text-amber-300'
                        : 'text-rose-400'
                  }`}
                >
                  {stealth.cleanEscapePct}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    stealth.cleanEscapePct >= 75
                      ? 'bg-emerald-500'
                      : stealth.cleanEscapePct >= 45
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                  }`}
                  style={{ width: `${stealth.cleanEscapePct}%` }}
                />
              </div>
            </div>

            {/* Action Controls */}
            <div className="space-y-1.5">
              {/* Bank Balance Inquiry & Live Account Telemetry */}
              {!ride.bankBalanceAsked ? (
                <button
                  type="button"
                  onClick={onAskBankBalance}
                  className="w-full min-h-[34px] rounded-xl border border-teal-500/70 bg-teal-950/85 hover:bg-teal-900 px-2.5 py-1.5 text-[10px] font-black text-teal-100 cursor-pointer"
                >
                  💬 Zapytaj ile ma pieniędzy w banku (i zdolność na pożyczkę)
                </button>
              ) : (
                <div className="rounded-xl border border-teal-500/45 bg-teal-950/35 px-2.5 py-1.5 space-y-1 text-[10px]">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-bold text-teal-200">
                      🏦 Konto kierowcy:{' '}
                      <strong className="text-white">
                        {ride.driverBankBalancePln.toLocaleString('pl-PL')} zł
                      </strong>
                    </span>
                    <span className="text-sky-200 font-semibold">
                      {ride.onlineLoanTaken
                        ? `✅ Pożyczka wzięta (+${ride.onlineLoanTakenPln.toLocaleString('pl-PL')} zł)`
                        : `📱 Zdolność pożyczki: +${ride.driver.onlineLoanMaxPln.toLocaleString('pl-PL')} zł`}
                    </span>
                  </div>
                  {ride.atmWithdrawnTotalPln > 0 && (
                    <div className="text-[9px] text-emerald-300 font-bold">
                      🏧 Wypłacono łącznie w bankomatach: +{ride.atmWithdrawnTotalPln.toLocaleString('pl-PL')} zł
                    </div>
                  )}
                </div>
              )}

              {/* Cash & BLIK */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={ride.cashTaken}
                  onClick={onDemandCash}
                  className={`min-h-[34px] rounded-xl border px-2 py-1.5 text-[10px] font-bold cursor-pointer ${
                    ride.cashTaken
                      ? 'border-slate-800 bg-slate-900 text-slate-500 cursor-not-allowed'
                      : 'border-amber-500/60 bg-amber-950/85 hover:bg-amber-900 text-amber-100'
                  }`}
                >
                  💵 Zażądaj gotówki {ride.cashTaken ? '(Pusta)' : ''}
                </button>
                <button
                  type="button"
                  disabled={ride.blikDemanded}
                  onClick={onDemandBlik}
                  className={`min-h-[34px] rounded-xl border px-2 py-1.5 text-[10px] font-bold cursor-pointer ${
                    ride.blikDemanded
                      ? 'border-slate-800 bg-slate-900 text-slate-500 cursor-not-allowed'
                      : 'border-sky-500/60 bg-sky-950/85 hover:bg-sky-900 text-sky-100'
                  }`}
                >
                  💳 Zażądaj BLIK {ride.blikDemanded ? '(Wysłany)' : ''}
                </button>
              </div>

              {/* ATM Withdrawal & Online Loan Coercion */}
              <div className="rounded-xl border border-teal-500/40 bg-slate-900/80 p-2 space-y-1.5">
                <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-wider text-teal-300">
                  <span>🏧 Bankomat & Pożyczka internetowa</span>
                  {isAtAtmNow && (
                    <span className="text-emerald-300 normal-case font-bold truncate max-w-[170px]">
                      📍 {activeAtmName} ({activeAtmLoc})
                    </span>
                  )}
                </div>

                {isAtAtmNow ? (
                  <button
                    type="button"
                    disabled={ride.driverBankBalancePln < 50}
                    onClick={onWithdrawAtAtm}
                    className={`w-full min-h-[34px] rounded-xl border px-2 py-1.5 text-[10px] font-black cursor-pointer ${
                      ride.driverBankBalancePln < 50
                        ? 'border-slate-800 bg-slate-900 text-slate-500 cursor-not-allowed'
                        : 'border-emerald-400/80 bg-emerald-700 hover:bg-emerald-600 text-white shadow'
                    }`}
                  >
                    {ride.driverBankBalancePln < 50
                      ? '🏧 Konto kierowcy przy bankomacie puste (weź pożyczkę online!)'
                      : `🏧 Wypłać z bankomatu do ${maxAtmWithdrawNow.toLocaleString('pl-PL')} zł (gotówka)`}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setDestTab('atm');
                      setShowDestPicker(true);
                    }}
                    className="w-full min-h-[32px] rounded-xl border border-teal-500/60 bg-teal-950/75 hover:bg-teal-900 px-2 py-1 text-[10px] font-bold text-teal-100 cursor-pointer"
                  >
                    🏧 Jedź do bankomatu (wskaż bankomat na trasie)
                  </button>
                )}

                {!ride.onlineLoanTaken ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onTakeOnlineLoan('driver_bank')}
                      className="min-h-[34px] rounded-xl border border-cyan-500/65 bg-cyan-950/85 hover:bg-cyan-900 px-2 py-1 text-[10px] font-bold text-cyan-100 cursor-pointer leading-tight"
                      title="Kierowca bierze pożyczkę online na swoje konto — wypłacisz ją czysto w bankomacie"
                    >
                      📱🏦 Pożyczka online → konto kierowcy
                      <span className="block text-[8px] text-cyan-300 font-semibold">
                        (+{ride.driver.onlineLoanMaxPln.toLocaleString('pl-PL')} zł pod bankomat)
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onTakeOnlineLoan('direct_blik')}
                      className="min-h-[34px] rounded-xl border border-indigo-500/65 bg-indigo-950/85 hover:bg-indigo-900 px-2 py-1 text-[10px] font-bold text-indigo-100 cursor-pointer leading-tight"
                      title="Kierowca bierze pożyczkę online i od razu przelewa na Twoje konto (wyższe ryzyko śladu)"
                    >
                      📱💳 Pożyczka online → przelew do Ciebie
                      <span className="block text-[8px] text-indigo-300 font-semibold">
                        (+{ride.driver.onlineLoanMaxPln.toLocaleString('pl-PL')} zł od razu)
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="rounded-lg border border-slate-800 bg-slate-950/70 px-2 py-1 text-[9px] font-semibold text-slate-400 text-center">
                    ✅ Pożyczka internetowa została już zaciągnięta (+
                    {ride.onlineLoanTakenPln.toLocaleString('pl-PL')} zł)
                  </div>
                )}
              </div>

              {ride.phoneStolen && (
                <button
                  type="button"
                  disabled={ride.familyBlikTexted}
                  onClick={onTextFamilyBlik}
                  className={`w-full min-h-[34px] rounded-xl border px-2 py-1.5 text-[10px] font-black cursor-pointer ${
                    ride.familyBlikTexted
                      ? 'border-slate-800 bg-slate-900 text-slate-500 cursor-not-allowed'
                      : 'border-purple-500/70 bg-purple-950/90 hover:bg-purple-900 text-purple-100 shadow'
                  }`}
                >
                  📱💬 Napisz do bliskich SMS z prośbą o pilny przelew BLIK {ride.familyBlikTexted ? '(Wysłano)' : ''}
                </button>
              )}

              {!ride.phoneStolen && (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={onStealPhone}
                    className="min-h-[34px] rounded-xl border border-amber-500/60 bg-amber-950/85 hover:bg-amber-900 px-2 py-1.5 text-[10px] font-bold text-amber-100 cursor-pointer"
                  >
                    📱 Ukradnij telefon ({phoneName})
                  </button>
                  <button
                    type="button"
                    onClick={() => onOrderDriverExit(true)}
                    className="min-h-[34px] rounded-xl border border-emerald-500/70 bg-emerald-700 hover:bg-emerald-600 px-2 py-1.5 text-[10px] font-black text-white cursor-pointer"
                  >
                    🚪📱 Wyrzuć kierowcę i ukradnij telefon
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onOrderDriverExit(false)}
                  className={`min-h-[34px] rounded-xl px-2.5 py-1.5 text-[11px] font-black cursor-pointer ${
                    secludedInfo.isSecluded && ride.phoneStolen
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'border border-rose-500/70 bg-rose-900/85 hover:bg-rose-800 text-white'
                  }`}
                >
                  🚪 Każ kierowcy opuścić pojazd
                </button>
                <button
                  type="button"
                  onClick={onAbortExit}
                  className="min-h-[34px] rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 cursor-pointer"
                >
                  ✋ Wysiądź i odpuść
                </button>
              </div>

              {/* Restraint & Placement Block */}
              <div className="rounded-xl border border-amber-500/45 bg-amber-950/25 p-2 space-y-1.5">
                <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-wider text-amber-300">
                  <span>🔗 Skrępowanie i umieszczenie osoby</span>
                  {ride.driverRestraint && (
                    <span className="text-emerald-300 normal-case font-bold">
                      ✓ {getRestraintLabel(ride.driverRestraint)}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => onRestrainDriver('hands')}
                    className={`min-h-[30px] rounded-lg border px-1.5 py-1 text-[10px] font-bold cursor-pointer ${
                      ride.driverRestraint === 'hands'
                        ? 'border-amber-400 bg-amber-600 text-white'
                        : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
                    }`}
                  >
                    🤲 Zwiąż ręce
                  </button>
                  <button
                    type="button"
                    onClick={() => onRestrainDriver('legs')}
                    className={`min-h-[30px] rounded-lg border px-1.5 py-1 text-[10px] font-bold cursor-pointer ${
                      ride.driverRestraint === 'legs'
                        ? 'border-amber-400 bg-amber-600 text-white'
                        : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
                    }`}
                  >
                    🦵 Zwiąż nogi
                  </button>
                  <button
                    type="button"
                    onClick={() => onRestrainDriver('hands_and_legs')}
                    className={`min-h-[30px] rounded-lg border px-1.5 py-1 text-[10px] font-bold cursor-pointer ${
                      ride.driverRestraint === 'hands_and_legs'
                        ? 'border-amber-400 bg-amber-600 text-white'
                        : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
                    }`}
                  >
                    🔒 Ręce i nogi
                  </button>
                </div>

                <div className={`grid gap-1.5 ${isNearPlayerHome ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  <button
                    type="button"
                    disabled={Boolean(executing)}
                    onClick={() =>
                      runWithTension('🔗 Skrępowanie i przeniesienie na tył...', 'stealth', () =>
                        onPlaceRestrainedDriver('backseat')
                      )
                    }
                    className="min-h-[32px] rounded-xl border border-sky-500/65 bg-sky-900/80 hover:bg-sky-800 disabled:opacity-45 px-2 py-1 text-[10px] font-black text-white cursor-pointer leading-tight"
                  >
                    💺 Z tyłu i prowadź
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(executing)}
                    onClick={() =>
                      runWithTension('🔗 Skrępowanie i wrzucenie do bagażnika...', 'stealth', () =>
                        onPlaceRestrainedDriver('trunk')
                      )
                    }
                    className="min-h-[32px] rounded-xl border border-amber-500/65 bg-amber-800/85 hover:bg-amber-700 disabled:opacity-45 px-2 py-1 text-[10px] font-black text-white cursor-pointer leading-tight"
                  >
                    🧳 Do bagażnika i jedź
                  </button>
                  {isNearPlayerHome && (
                    <button
                      type="button"
                      disabled={Boolean(executing)}
                      onClick={() =>
                        runWithTension('🔗 Ciche wprowadzenie do domu...', 'stealth', () =>
                          onPlaceRestrainedDriver('home')
                        )
                      }
                      className="min-h-[32px] rounded-xl border border-emerald-500/65 bg-emerald-800/85 hover:bg-emerald-700 disabled:opacity-45 px-2 py-1 text-[10px] font-black text-white cursor-pointer leading-tight"
                    >
                      🏠 Do domu
                    </button>
                  )}
                </div>
              </div>

              {/* Lethal Murder Options inside Vehicle */}
              <div className="rounded-xl border border-red-500/45 bg-red-950/35 p-2 space-y-1.5">
                <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-wider text-red-300">
                  <span>💀 Zabójstwo kierowcy (zabierasz łup i auto)</span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    disabled={!hasRealGun || Boolean(executing)}
                    onClick={() =>
                      runWithTension('🔫 Oddanie strzału w kabinie...', 'gunshot', () =>
                        onMurderDriver('firearm')
                      )
                    }
                    title={
                      hasRealGun
                        ? 'Zastrzel kierowcę'
                        : hasGasPistolOnly
                          ? 'Gazowy nie zabija — kup ostrą broń na .onion'
                          : 'Kup ostrą broń na .onion'
                    }
                    className="min-h-[32px] rounded-xl border border-red-500/75 bg-red-800/90 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed px-1.5 py-1 text-[10px] font-black text-white cursor-pointer text-center leading-tight"
                  >
                    🔫 Zastrzel
                    {!hasRealGun && (
                      <span className="block text-[8px] font-normal text-red-200/80">
                        (.onion)
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={!hasKnife || Boolean(executing)}
                    onClick={() =>
                      runWithTension('🔪 Atak nożem w kabinie...', 'knife', () =>
                        onMurderDriver('knife')
                      )
                    }
                    className="min-h-[32px] rounded-xl border border-rose-500/75 bg-rose-800/90 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed px-1.5 py-1 text-[10px] font-black text-white cursor-pointer text-center leading-tight"
                  >
                    🔪 Zadźgaj
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(executing)}
                    onClick={() =>
                      runWithTension('🥊 Brutalne pobicie kierowcy...', 'punch', () =>
                        onMurderDriver('beating')
                      )
                    }
                    className="min-h-[32px] rounded-xl border border-orange-500/75 bg-orange-800/90 hover:bg-orange-700 disabled:opacity-45 px-1.5 py-1 text-[10px] font-black text-white cursor-pointer text-center leading-tight"
                  >
                    🥊 Pobij na śmierć
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      )}
    </div>
  );
};
