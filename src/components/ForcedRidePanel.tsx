import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  ActiveForcedRideState,
  computeForcedRideStealthMetrics,
  computeRobberyPoliceReportDelay,
  FORCED_RIDE_DRIVING_STYLES,
  ForcedRideDestinationOption,
  ForcedRideDrivingStyle,
  getForcedRideStyleMeta,
} from '../game/carjackingSystem';
import { SecludedLocationInfo } from '../game/liveWorld';

interface ForcedRidePanelProps {
  ride: ActiveForcedRideState;
  destinations: ForcedRideDestinationOption[];
  secludedInfo: SecludedLocationInfo;
  hasBalaclava: boolean;
  distanceToTargetPx: number | null;
  nearbyBankSpot?: ForcedRideDestinationOption | null;
  onSelectDestination: (dest: ForcedRideDestinationOption) => void;
  onChangeDrivingStyle: (style: ForcedRideDrivingStyle) => void;
  onStealPhone: () => void;
  onDemandCash: (amount: number) => void;
  onDemandBlik: (amount: number) => void;
  onDriveToNearestBank?: () => void;
  onForceBankCash?: () => void;
  onForceBankLoan?: () => void;
  onOpenVictimPhone: () => void;
  onOrderDriverExit: (stealPhoneToo: boolean) => void;
  onTakeDriverWheel: () => void;
  onAbortExit: () => void;
}

export const ForcedRidePanel: React.FC<ForcedRidePanelProps> = ({
  ride,
  destinations,
  secludedInfo,
  hasBalaclava,
  distanceToTargetPx,
  nearbyBankSpot,
  onSelectDestination,
  onChangeDrivingStyle,
  onStealPhone,
  onDemandCash,
  onDemandBlik,
  onDriveToNearestBank,
  onForceBankCash,
  onForceBankLoan,
  onOpenVictimPhone,
  onOrderDriverExit,
  onTakeDriverWheel,
  onAbortExit,
}) => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [destTab, setDestTab] = useState<'secluded' | 'bank_atm' | 'addresses'>('secluded');
  const [addressQuery, setAddressQuery] = useState('');
  const [demandAmount, setDemandAmount] = useState<number>(250);
  const [showDestPicker, setShowDestPicker] = useState<boolean>(
    ride.phase === 'choosing_address'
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

  const reportDelay = useMemo(
    () =>
      computeRobberyPoliceReportDelay({
        secluded: secludedInfo,
        phoneStolen: ride.phoneStolen,
        witnessCount: secludedInfo.nearbyPedCount + Math.min(2, secludedInfo.nearbyTrafficCount),
      }),
    [secludedInfo, ride.phoneStolen]
  );

  const secludedList = useMemo(
    () =>
      destinations.filter(
        (d) => d.category === 'secluded_forest' || d.category === 'secluded_village'
      ),
    [destinations]
  );

  const bankAtmList = useMemo(
    () => destinations.filter((d) => d.category === 'bank_atm'),
    [destinations]
  );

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
            {ride.phase === 'driving'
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

      {!isCollapsed && (
      <div className="p-2.5 space-y-2 max-h-[68vh] overflow-y-auto">
        {/* Driver reaction */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-[11px] text-amber-100 leading-snug">
          <span className="font-bold text-rose-300 mr-1">Kierowca:</span>
          {ride.driverDialogue}
        </div>

        {/* If driver already exited -> show summary & take wheel CTA */}
        {ride.phase === 'driver_ejected' && ride.ejectionSummary ? (
          <div className="space-y-2">
            <div
              className={`rounded-xl border p-2.5 text-[11px] leading-relaxed ${
                ride.ejectionSummary.reportedToPolice
                  ? 'border-rose-500/70 bg-rose-950/60 text-rose-100'
                  : (ride.ejectionSummary.delayedReportMinutes ?? 0) > 0
                    ? 'border-amber-500/70 bg-amber-950/60 text-amber-100'
                    : 'border-emerald-500/70 bg-emerald-950/60 text-emerald-100'
              }`}
            >
              <div>{ride.ejectionSummary.message}</div>
              {(ride.ejectionSummary.delayedReportMinutes ?? 0) > 0 && (
                <div className="mt-1.5 font-black text-amber-300">
                  ⏱️ Odliczanie zgłoszenia na 112: ~{ride.ejectionSummary.delayedReportMinutes} min
                </div>
              )}
            </div>
            {ride.phoneStolen && (
              <button
                type="button"
                onClick={onOpenVictimPhone}
                className="w-full min-h-[36px] rounded-xl border border-amber-400/70 bg-amber-950/85 hover:bg-amber-900 text-amber-100 font-black text-[11px] px-3 py-2 cursor-pointer shadow"
              >
                📱 Telefon ofiary ({phoneName}) — napisz do bliskich o pilny BLIK
              </button>
            )}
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
                      className={`rounded-lg px-1.5 py-1 text-[10px] font-bold cursor-pointer truncate ${
                        destTab === 'secluded'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      🌲 Las / Wieś
                    </button>
                    <button
                      type="button"
                      onClick={() => setDestTab('bank_atm')}
                      className={`rounded-lg px-1.5 py-1 text-[10px] font-bold cursor-pointer truncate ${
                        destTab === 'bank_atm'
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      🏦 Bank / ATM
                    </button>
                    <button
                      type="button"
                      onClick={() => setDestTab('addresses')}
                      className={`rounded-lg px-1.5 py-1 text-[10px] font-bold cursor-pointer truncate ${
                        destTab === 'addresses'
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      📍 Adresy
                    </button>
                  </div>

                  {destTab === 'addresses' && (
                    <input
                      type="text"
                      value={addressQuery}
                      onChange={(e) => setAddressQuery(e.target.value)}
                      placeholder="Szukaj adresu, sklepu, miasta..."
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                    />
                  )}

                  <div className="max-h-[145px] overflow-y-auto space-y-1 pr-0.5">
                    {(destTab === 'secluded'
                      ? secludedList
                      : destTab === 'bank_atm'
                        ? bankAtmList
                        : addressList
                    ).map((dest) => {
                      const active = ride.destination?.id === dest.id;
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
                              : 'border-slate-800 bg-slate-950/80 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5 text-[11px] font-bold text-white">
                            <span className="truncate">
                              {dest.icon} {dest.label}
                            </span>
                            {active && (
                              <span className="text-[9px] font-black text-emerald-300 shrink-0">
                                CEL
                              </span>
                            )}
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
              <div className="flex items-center justify-between gap-2 text-[10px] pt-1 border-t border-slate-800/80">
                <span className="text-slate-300">Czas powiadomienia 112:</span>
                <span
                  className={`font-black text-right ${
                    reportDelay.isDelayed ? 'text-amber-300' : 'text-rose-400'
                  }`}
                >
                  {reportDelay.isDelayed
                    ? `⏱️ za ~${reportDelay.delayMinutes} min (~${reportDelay.nearestBuildingMeters} m do domów)`
                    : '🚨 Natychmiast (blisko zabudowań)'}
                </span>
              </div>
            </div>

            {/* Money Coercion: Cash or BLIK */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[9px] uppercase tracking-wider font-bold text-slate-400">
                <span>Pieniądze od kierowcy</span>
                <span className="text-emerald-300 normal-case font-semibold">
                  {[
                    ride.cashGained ? `Gotówka +${ride.cashGained} zł` : null,
                    ride.blikGained ? `BLIK +${ride.blikGained} zł` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Wybierz kwotę i formę'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {[100, 250, 500, 1000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setDemandAmount(amt)}
                    className={`rounded-lg border py-1 text-[10px] font-bold cursor-pointer ${
                      demandAmount === amt
                        ? 'border-emerald-400 bg-emerald-600 text-white'
                        : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {amt} zł
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={Boolean(ride.cashDemanded)}
                  onClick={() => onDemandCash(demandAmount)}
                  className="min-h-[32px] rounded-xl border border-emerald-500/55 bg-emerald-950/80 hover:bg-emerald-900 disabled:opacity-45 disabled:cursor-not-allowed px-2 py-1 text-[10px] font-bold text-emerald-100 cursor-pointer"
                >
                  {ride.cashDemanded
                    ? `💵 Gotówka (+${ride.cashGained || 0} zł)`
                    : `💵 Zażądaj gotówki (${demandAmount} zł)`}
                </button>
                <button
                  type="button"
                  disabled={Boolean(ride.blikDemanded || ride.phoneStolen)}
                  onClick={() => onDemandBlik(demandAmount)}
                  title={
                    ride.phoneStolen
                      ? 'Zabrałeś już kierowcy telefon — nie ma z czego wysłać BLIKa'
                      : 'Wymuś przelew BLIK na konto mBank (zostawia ślad bankowy)'
                  }
                  className="min-h-[32px] rounded-xl border border-sky-500/55 bg-sky-950/80 hover:bg-sky-900 disabled:opacity-45 disabled:cursor-not-allowed px-2 py-1 text-[10px] font-bold text-sky-100 cursor-pointer"
                >
                  {ride.phoneStolen
                    ? '📲 Brak tel. (BLIK zabl.)'
                    : ride.blikDemanded
                      ? `📲 BLIK (+${ride.blikGained || 0} zł)`
                      : `📲 Wymuś BLIK (${demandAmount} zł)`}
                </button>
              </div>
            </div>

            {/* Bank / ATM Coercion Section (Drive to Bank -> Force Withdrawal or Loan) */}
            <div className="rounded-xl border border-amber-500/45 bg-amber-950/25 p-2 space-y-1.5">
              <div className="flex items-center justify-between gap-1.5 text-[9px] uppercase tracking-wider font-bold text-amber-300">
                <span>🏦 Wymuszenie pod Bankiem / Bankomatem</span>
                {nearbyBankSpot && (
                  <span className="normal-case text-emerald-300 font-bold truncate">
                    {nearbyBankSpot.icon} {nearbyBankSpot.shortLabel}
                  </span>
                )}
              </div>

              {nearbyBankSpot ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={Boolean(ride.bankCashWithdrawn)}
                    onClick={() => onForceBankCash?.()}
                    className="min-h-[34px] rounded-xl border border-emerald-500/60 bg-emerald-950/85 hover:bg-emerald-900 disabled:opacity-45 disabled:cursor-not-allowed px-2 py-1 text-[10px] font-bold text-emerald-100 cursor-pointer"
                  >
                    {ride.bankCashWithdrawn
                      ? `🏧 Wypłacono (+${ride.bankCashGained || 0} zł)`
                      : '🏧 Zmuś do wypłaty gotówki'}
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(
                      ride.bankLoanTaken || (!nearbyBankSpot.isBankBranch && ride.phoneStolen)
                    )}
                    onClick={() => onForceBankLoan?.()}
                    title={
                      !nearbyBankSpot.isBankBranch && ride.phoneStolen
                        ? 'Zabrałeś telefon — pożyczka wymaga podjazdu pod Oddział mBank lub NBP'
                        : 'Zmuś kierowcę do wzięcia pożyczki i oddania gotówki'
                    }
                    className="min-h-[34px] rounded-xl border border-amber-400/65 bg-amber-950/90 hover:bg-amber-900 disabled:opacity-45 disabled:cursor-not-allowed px-2 py-1 text-[10px] font-black text-amber-100 cursor-pointer"
                  >
                    {ride.bankLoanTaken
                      ? `🏦 Pożyczka (+${ride.bankLoanGained || 0} zł)`
                      : !nearbyBankSpot.isBankBranch && ride.phoneStolen
                        ? '🏦 Jedź do oddziału banku'
                        : '🏦 Zmuś do wzięcia pożyczki'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (onDriveToNearestBank) {
                      onDriveToNearestBank();
                      setShowDestPicker(false);
                    } else {
                      setDestTab('bank_atm');
                      setShowDestPicker(true);
                    }
                  }}
                  className="w-full min-h-[34px] rounded-xl border border-amber-400/60 bg-amber-950/80 hover:bg-amber-900/90 px-2.5 py-1.5 text-[10.5px] font-bold text-amber-100 cursor-pointer"
                >
                  🏦 Groź kierowcy i każ jechać pod Bank / Bankomat (wypłata lub pożyczka)
                </button>
              )}
            </div>

            {/* Action Controls */}
            <div className="space-y-1.5">
              {!ride.phoneStolen ? (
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
              ) : (
                <button
                  type="button"
                  onClick={onOpenVictimPhone}
                  className="w-full min-h-[36px] rounded-xl border border-amber-400/70 bg-gradient-to-r from-amber-950/90 to-orange-950/90 hover:from-amber-900 hover:to-orange-900 px-2.5 py-1.5 text-[11px] font-black text-amber-100 cursor-pointer shadow"
                >
                  📲 Napisz z telefonu ofiary ({phoneName}) do bliskich o pilny przelew!
                </button>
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
            </div>
          </>
        )}
      </div>
      )}
    </div>
  );
};
