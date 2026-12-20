import React, { useMemo, useState } from 'react';
import {
  Camera,
  Crown,
  Flame,
  Flag,
  MessageCircle,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { OwnedCar } from '../game/cars';
import {
  CarMeetScheduleInfo,
  STREET_RACE_RIVALS,
  STREET_RACE_ROUTES,
  StreetRaceRivalSpec,
  StreetRaceRouteSpec,
  evaluatePlayerVehicleForCarMeet,
  getCarMeetAppealSummary,
  getOrCreateCarMeetState,
} from '../game/carMeetSystem';
import type { LivePedestrianNpc } from '../game/liveWorld';
import type { SaveGame } from '../game/types';

interface CarMeetModalProps {
  save: SaveGame;
  activeOwnedCar: OwnedCar | null;
  schedule: CarMeetScheduleInfo;
  meetNpcs: LivePedestrianNpc[];
  meetParkedCarsCount: number;
  activeRaceRunning: boolean;
  onInteractNpc: (npc: LivePedestrianNpc) => void;
  onStartStreetRace: (
    route: StreetRaceRouteSpec,
    rival: StreetRaceRivalSpec,
    stakePln: number
  ) => void;
  onClose: () => void;
}

const STAKE_OPTIONS = [1000, 2500, 5000, 10000, 25000] as const;

export const CarMeetModal: React.FC<CarMeetModalProps> = ({
  save,
  activeOwnedCar,
  schedule,
  meetNpcs,
  meetParkedCarsCount,
  activeRaceRunning,
  onInteractNpc,
  onStartStreetRace,
  onClose,
}) => {
  const [tab, setTab] = useState<'crowd' | 'races'>('crowd');
  const [selectedRouteId, setSelectedRouteId] = useState<StreetRaceRouteSpec['id']>(
    STREET_RACE_ROUTES[0].id
  );
  const [selectedRivalId, setSelectedRivalId] = useState<string>(STREET_RACE_RIVALS[0].id);
  const [stakePln, setStakePln] = useState<number>(2500);

  const carMeetState = getOrCreateCarMeetState(save);
  const vehEval = useMemo(
    () => evaluatePlayerVehicleForCarMeet(activeOwnedCar, save),
    [activeOwnedCar, save]
  );
  const appealSummary = useMemo(
    () => getCarMeetAppealSummary(activeOwnedCar, save),
    [activeOwnedCar, save]
  );
  const spottersCount = meetNpcs.filter((n) => n.kind === 'spotter').length;
  const attendeesCount = meetNpcs.length;
  const cashAvail = save.cashBalance ?? save.cash ?? 0;

  const selectedRoute =
    STREET_RACE_ROUTES.find((r) => r.id === selectedRouteId) ?? STREET_RACE_ROUTES[0];
  const selectedRival =
    STREET_RACE_RIVALS.find((r) => r.id === selectedRivalId) ?? STREET_RACE_RIVALS[0];

  const canRaceNow =
    !activeRaceRunning &&
    Boolean(activeOwnedCar) &&
    (activeOwnedCar?.fuelPct ?? 100) > 2 &&
    cashAvail >= stakePln;

  const evalToneClasses =
    vehEval.crowdAttentionMode === 'all_eyes'
      ? 'border-amber-400/70 bg-gradient-to-r from-amber-950/75 via-yellow-950/40 to-slate-900 text-amber-100'
      : vehEval.crowdAttentionMode === 'admire_envy'
        ? 'border-violet-400/65 bg-gradient-to-r from-violet-950/70 to-slate-900 text-violet-100'
        : vehEval.crowdAttentionMode === 'respect'
          ? 'border-emerald-400/60 bg-emerald-950/45 text-emerald-100'
          : vehEval.crowdAttentionMode === 'shame'
            ? 'border-rose-500/70 bg-rose-950/60 text-rose-100'
            : 'border-slate-600/70 bg-slate-900/90 text-slate-200';

  return (
    <div className="fixed inset-0 z-[125] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-700/80 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div
          className={`flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3.5 ${
            schedule.isWeekendPeak
              ? 'bg-gradient-to-r from-amber-950/70 via-slate-900 to-rose-950/50'
              : schedule.isActiveMeet
                ? 'bg-gradient-to-r from-sky-950/70 via-slate-900 to-indigo-950/50'
                : 'bg-slate-900'
          }`}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-wide uppercase ${
                  schedule.isWeekendPeak
                    ? 'bg-amber-500 text-slate-950'
                    : schedule.isActiveMeet
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-700 text-slate-200'
                }`}
              >
                {schedule.badgeLabel}
              </span>
              <span className="text-[11px] font-semibold text-slate-300 capitalize">
                {schedule.weekdayLabel} · {schedule.hoursLabel}
              </span>
            </div>
            <h2 className="mt-1 text-base sm:text-lg font-black tracking-tight text-white">
              {schedule.title}
            </h2>
            <p className="text-[11px] text-slate-300 leading-snug">{schedule.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij panel zlotu"
            className="shrink-0 rounded-xl border border-white/15 bg-slate-900/90 p-2 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Telemetry & Stats Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 border-b border-white/10 bg-slate-900/60 px-4 py-2.5 text-xs">
          <div className="rounded-lg border border-white/10 bg-slate-950/70 px-2.5 py-1.5">
            <div className="text-[10px] text-slate-400">Aut na placu</div>
            <div className="font-mono font-black text-white">
              {meetParkedCarsCount} {schedule.isWeekendPeak ? '🔥' : ''}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-slate-950/70 px-2.5 py-1.5">
            <div className="text-[10px] text-slate-400">Spotterzy & Ludzie</div>
            <div className="font-mono font-black text-sky-300">
              {attendeesCount} ({spottersCount} 📸)
            </div>
          </div>
          <div className="rounded-lg border border-amber-400/30 bg-amber-950/25 px-2.5 py-1.5">
            <div className="text-[10px] text-amber-200/80">Atrakcyjność Zlotowa</div>
            <div className="font-mono font-black text-amber-300 tabular-nums">
              {appealSummary.score}/100
              <span className="ml-1 text-[9px] font-semibold text-emerald-300">
                +{appealSummary.relationshipBonusPct}% rel.
              </span>
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-slate-950/70 px-2.5 py-1.5">
            <div className="text-[10px] text-slate-400">Reputacja Zlotowa</div>
            <div className="font-mono font-black text-amber-300">
              ⭐ {carMeetState.reputation} pkt
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-slate-950/70 px-2.5 py-1.5">
            <div className="text-[10px] text-slate-400">Wyścigi (W / P)</div>
            <div className="font-mono font-black text-emerald-300">
              {carMeetState.racesWon} / {carMeetState.racesLost}
            </div>
          </div>
        </div>

        {/* Crowd Reaction to Player Car */}
        <div className="px-4 pt-3">
          <div className={`rounded-xl border px-3.5 py-2.5 ${evalToneClasses}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {vehEval.crowdAttentionMode === 'all_eyes' ? (
                  <Crown className="h-4 w-4 text-amber-300 shrink-0" />
                ) : vehEval.crowdAttentionMode === 'admire_envy' ? (
                  <Flame className="h-4 w-4 text-violet-300 shrink-0" />
                ) : (
                  <Zap className="h-4 w-4 shrink-0" />
                )}
                <span className="text-xs font-black">
                  Twoje auto: {vehEval.carLabel} — {vehEval.headline}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {vehEval.isRental && (
                  <span className="rounded-full bg-rose-500/25 border border-rose-400/50 px-2 py-0.5 text-[10px] font-black tracking-wide text-rose-100">
                    🔑 WYNAJEM{vehEval.rentalPortalName ? ` · ${vehEval.rentalPortalName}` : ''}
                  </span>
                )}
                <span className="rounded-full bg-black/35 px-2.5 py-0.5 text-[10px] font-black tracking-wide">
                  {vehEval.badge}
                </span>
              </div>
            </div>
            <p className="mt-1 text-[11px] opacity-90 leading-snug">
              {vehEval.crowdAttentionMode === 'shame'
                ? 'Uwaga: ludzie ignorują słabe auta, odmawiają rozmowy i wyśmiewają Cię przy wyjeździe z placu!'
                : vehEval.crowdAttentionMode === 'all_eyes'
                  ? vehEval.isRental
                    ? 'Flesze aparatów nie gasną, a cały plac schodzi się wokół Twojego auta! Mimo że jest wypożyczone, robi absolutny szał i wzbudza zazdrość.'
                    : 'Flesze aparatów nie gasną — cała uwaga zlotu i spotterów skupia się na Tobie! Masz pełny szacunek oraz zazdrość konkurencji.'
                  : vehEval.crowdAttentionMode === 'admire_envy'
                    ? vehEval.isRental
                      ? 'Ludzie odwracają głowy i podchodzą bliżej podziwiać wypożyczone sportowe auto. Spotterzy non stop robią zdjęcia!'
                      : 'Wzbudzasz podziw i zazdrość. Wszyscy chętnie rozmawiają, a spotterzy kręcą rolki z Twoją furą.'
                    : vehEval.crowdAttentionMode === 'respect'
                      ? vehEval.isRental
                        ? 'Wypożyczone auto robi dobre wrażenie — ludzie się oglądają, możesz poznawać ekipę i wyzywać kierowców na wyścigi.'
                        : 'Dobry odbiór na placu — możesz poznawać ludzi, rozmawiać z ekipą i wyzywać kierowców na wyścigi uliczne.'
                      : 'Przyjedź własnym lub wypożyczonym sportowym autem wieczorem (18:00–01:00) lub w weekend (19:00–03:00), aby zwrócić uwagę tłumu.'}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-4 pt-3">
          <button
            type="button"
            onClick={() => setTab('crowd')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black cursor-pointer transition ${
              tab === 'crowd'
                ? 'bg-sky-500 text-slate-950 shadow'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-white/10'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Ludzie na zlocie & Kontakty ({attendeesCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('races')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black cursor-pointer transition ${
              tab === 'races'
                ? 'bg-rose-500 text-white shadow'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-white/10'
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            <span>Wyścigi po ulicach</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
          {tab === 'crowd' ? (
            <>
              {!schedule.isActiveMeet ? (
                <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 text-center space-y-1.5">
                  <div className="text-sm font-black text-slate-100">
                    🅿️ W dzień na parkingu jest prawie pusto
                  </div>
                  <p className="text-xs text-slate-400">
                    Stoi tu tylko kilka zwykłych aut przejezdnych. Wróć wieczorem między{' '}
                    <strong className="text-sky-300">18:00 a 01:00</strong> w dni robocze albo w{' '}
                    <strong className="text-amber-300">weekend od 19:00 do 03:00</strong>, kiedy
                    zjeżdża się mnóstwo sportowych fur i tłum spotterów!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {meetNpcs.map((npc) => {
                    const isSpotter = npc.kind === 'spotter';
                    const roleBadge =
                      npc.meetRole === 'spotter'
                        ? '📸 Spotter'
                        : npc.meetRole === 'street_racer'
                          ? '🏁 Ścigant'
                          : npc.meetRole === 'vip_owner'
                            ? '👑 VIP'
                            : npc.meetRole === 'tuner'
                              ? '🔧 Tuner'
                              : '👀 Widz';
                    return (
                      <div
                        key={npc.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/85 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                              {roleBadge}
                            </span>
                            <span className="truncate text-xs font-extrabold text-white">
                              {npc.name}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-slate-400">
                            {isSpotter ? (
                              <span className="inline-flex items-center gap-1 text-sky-300">
                                <Camera className="h-3 w-3" /> {npc.meetCarLabel}
                              </span>
                            ) : (
                              <span>
                                🚘 {npc.meetCarLabel}
                                {npc.meetCarHp ? ` (${npc.meetCarHp} KM)` : ''}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onInteractNpc(npc)}
                          className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-sky-400/50 bg-sky-950/80 hover:bg-sky-800 px-2.5 py-1.5 text-[11px] font-bold text-sky-100 cursor-pointer"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>Zagadaj</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Saved Meet Contacts */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between text-xs font-black text-slate-200">
                  <span>📇 Poznani ludzie na zlotach ({carMeetState.metContacts.length})</span>
                  <span className="text-[10px] font-normal text-slate-400">
                    Zapisane kontakty i relacje
                  </span>
                </div>
                {carMeetState.metContacts.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Nikogo jeszcze nie poznałeś. Przyjedź dobrym autem wieczorem i zagadaj do uczestników!
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {carMeetState.metContacts.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-white truncate">{c.name}</span>
                          <span className="font-mono text-[10px] font-bold text-emerald-300">
                            Relacja {c.trustLevel}%
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-300 truncate">{c.carLabel}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{c.notes}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              {/* Route Selection */}
              <div>
                <div className="text-xs font-black text-slate-200 mb-2">
                  1. Wybierz trasę nielegalnego wyścigu ulicznego
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {STREET_RACE_ROUTES.map((route) => {
                    const active = route.id === selectedRouteId;
                    return (
                      <button
                        key={route.id}
                        type="button"
                        onClick={() => setSelectedRouteId(route.id)}
                        className={`text-left rounded-xl border p-3 cursor-pointer transition ${
                          active
                            ? 'border-rose-400 bg-rose-950/45 shadow'
                            : 'border-white/10 bg-slate-900/75 hover:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-black text-white">
                            🏁 {route.name}
                          </span>
                          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                            {route.distanceLabel} · {route.difficultyLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-300">{route.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rival Selection */}
              <div>
                <div className="text-xs font-black text-slate-200 mb-2">
                  2. Wybierz rywala na kreskę
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {STREET_RACE_RIVALS.map((rival) => {
                    const active = rival.id === selectedRivalId;
                    return (
                      <button
                        key={rival.id}
                        type="button"
                        onClick={() => {
                          setSelectedRivalId(rival.id);
                          setStakePln(rival.recommendedStakePln);
                        }}
                        className={`text-left rounded-xl border p-2.5 cursor-pointer transition ${
                          active
                            ? 'border-amber-400 bg-amber-950/40'
                            : 'border-white/10 bg-slate-900/75 hover:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-white">{rival.driverName}</span>
                          <span className="font-mono text-[10px] font-bold text-rose-300">
                            {rival.hp} KM · Vmax {rival.topSpeedKmh} km/h
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-300 mt-0.5">
                          🏎️ {rival.carLabel}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Zalecana moc: min. {rival.minPlayerHpHint} KM
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stake & Start */}
              <div className="rounded-xl border border-white/10 bg-slate-900/80 p-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-white">3. Stawka gotówkowa wyścigu</div>
                    <div className="text-[11px] text-slate-400">
                      Gotówka w portfelu:{' '}
                      <strong className="text-emerald-300">
                        {cashAvail.toLocaleString('pl-PL')} PLN
                      </strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {STAKE_OPTIONS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setStakePln(amt)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-mono font-bold cursor-pointer ${
                          stakePln === amt
                            ? 'border-emerald-400 bg-emerald-600 text-white'
                            : 'border-white/15 bg-slate-950 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {amt.toLocaleString('pl-PL')} zł
                      </button>
                    ))}
                  </div>
                </div>

                {!activeOwnedCar && (
                  <div className="text-xs text-rose-300 font-semibold">
                    ⚠️ Musisz mieć wybrane własne auto, żeby wystartować w wyścigu.
                  </div>
                )}
                {activeOwnedCar && (activeOwnedCar.fuelPct ?? 100) <= 2 && (
                  <div className="text-xs text-rose-300 font-semibold">
                    ⛽ Zbyt mało paliwa w baku — zatankuj przed wyścigiem!
                  </div>
                )}
                {cashAvail < stakePln && (
                  <div className="text-xs text-rose-300 font-semibold">
                    💸 Brakuje gotówki w portfelu na tę stawkę (wypłać z bankomatu lub wybierz niższą).
                  </div>
                )}

                <button
                  type="button"
                  disabled={!canRaceNow}
                  onClick={() => onStartStreetRace(selectedRoute, selectedRival, stakePln)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 disabled:opacity-45 disabled:cursor-not-allowed px-4 py-2.5 text-sm font-black text-white shadow-lg cursor-pointer"
                >
                  <Trophy className="h-4 w-4" />
                  <span>
                    Wyjedź na start: {selectedRoute.name} vs {selectedRival.driverName} (
                    {stakePln.toLocaleString('pl-PL')} PLN)
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
