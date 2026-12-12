import React, { useMemo, useState } from 'react';
import {
  BatteryCharging,
  BookOpen,
  Briefcase,
  Check,
  Dumbbell,
  Gamepad2,
  Laptop,
  Package,
  X,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import {
  getBestPlayerComputer,
  getGameAbsoluteMinutes,
  getHomeGymItemById,
  getOnlineOrderStatusSummary,
  getPlayerElectronics,
  getPlayerHomeGym,
  getPlayerPowerBankMaxCapacityPct,
  HOME_GYM_CATALOG,
  performHomeComputerActivity,
  performHomeGymSession,
  pickupHomeOnlineOrders,
  rechargePowerBankAtHome,
} from '../game/mallAndWardrobe';
import type { SaveGame } from '../game/types';

interface ModalBaseProps {
  isOpen: boolean;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
}

// ============================================================================
// 1. HOME ONLINE DELIVERY PICKUP MODAL (ODBIÓR PACZEK W DOMU)
// ============================================================================
export const HomeDeliveryPickupModal: React.FC<ModalBaseProps> = ({
  isOpen,
  save,
  onUpdateSave,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const summary = useMemo(() => getOnlineOrderStatusSummary(save), [save]);
  const nowAbs = getGameAbsoluteMinutes(save);

  if (!isOpen) return null;

  const handlePickup = (orderId?: string) => {
    const res = pickupHomeOnlineOrders(save, orderId);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) setFeedback({ type: 'ok', text: res.message });
  };

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 select-none">
      <div className="w-full max-w-lg rounded-2xl border border-amber-500/40 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-black text-white">Przesyłki i Paczki w Domu</h3>
              <p className="text-[11px] text-slate-400">
                Odbierz zamówienia ze sklepów internetowych z przeglądarki
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 max-h-[70vh] overflow-y-auto">
          {feedback && (
            <div
              className={`px-3 py-2 rounded-xl border text-xs font-semibold ${
                feedback.type === 'ok'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {summary.readyAtHome.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-300">
                  Czekają pod drzwiami ({summary.readyAtHome.length})
                </span>
                {summary.readyAtHome.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handlePickup()}
                    className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    Odbierz wszystkie
                  </button>
                )}
              </div>

              {summary.readyAtHome.map((ord) => (
                <div
                  key={ord.id}
                  className="p-3 rounded-xl border border-emerald-500/35 bg-emerald-950/15 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {ord.items.map((i) => i.name).join(', ')}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {ord.storeName} · <span className="font-mono tabular-nums">{formatPLN(ord.totalPaid)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePickup(ord.id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    Odbierz
                  </button>
                </div>
              ))}
            </div>
          )}

          {summary.inTransit.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-amber-300">
                W drodze do domu ({summary.inTransit.length})
              </div>
              {summary.inTransit.map((ord) => {
                const minsLeft = Math.max(1, ord.deliverAtTotalMinutes - nowAbs);
                return (
                  <div
                    key={ord.id}
                    className="p-3 rounded-xl border border-slate-800 bg-slate-950/70 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-200 truncate">
                        {ord.items.map((i) => i.name).join(', ')}
                      </div>
                      <div className="text-[11px] text-slate-400">{ord.storeName}</div>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-bold text-amber-300 shrink-0">
                      ~{minsLeft} min
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {summary.readyAtHome.length === 0 && summary.inTransit.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-400">
              Brak aktywnych przesyłek. Zamów elektronikę, sprzęt siłowni lub ubrania w przeglądarce
              telefonu, aby odebrać je tutaj!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. HOME GYM WORKOUT MODAL (WŁASNA SIŁOWNIA W DOMU)
// ============================================================================
export const HomeGymModal: React.FC<ModalBaseProps> = ({
  isOpen,
  save,
  onUpdateSave,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const homeGym = useMemo(() => getPlayerHomeGym(save), [save]);
  const ownedEquipment = useMemo(
    () =>
      homeGym.ownedIds
        .map((id) => getHomeGymItemById(id))
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [homeGym.ownedIds]
  );

  if (!isOpen) return null;

  const workoutsToday =
    homeGym.lastWorkoutDate === save.currentDate ? homeGym.workoutsToday ?? 0 : 0;

  const handleTrain = (eqId: string) => {
    const res = performHomeGymSession(save, eqId);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) setFeedback({ type: 'ok', text: res.message });
  };

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 select-none">
      <div className="w-full max-w-2xl rounded-2xl border border-amber-500/40 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-2.5">
            <Dumbbell className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-black text-white">Twoja Domowa Siłownia</h3>
              <p className="text-[11px] text-slate-400">
                Darmowe treningi w domu · Sprzęt: {ownedEquipment.length}/{HOME_GYM_CATALOG.length} ·
                Treningi dziś: {workoutsToday}/3
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2 border-b border-slate-800 bg-slate-950/50 flex flex-wrap items-center gap-4 text-xs text-slate-300">
          <span>
            Forma fizyczna:{' '}
            <strong className="font-mono tabular-nums text-emerald-300">
              {Math.round(save.fitnessLevel ?? 35)}%
            </strong>
          </span>
          <span>
            Energia:{' '}
            <strong className="font-mono tabular-nums text-sky-300">
              {Math.round(save.energy ?? 80)}%
            </strong>
          </span>
          <span>
            Stres:{' '}
            <strong className="font-mono tabular-nums text-amber-300">
              {Math.round(save.stress ?? 20)}%
            </strong>
          </span>
        </div>

        <div className="p-4 space-y-3 max-h-[70vh] overflow-y-auto">
          {feedback && (
            <div
              className={`px-3 py-2 rounded-xl border text-xs font-semibold ${
                feedback.type === 'ok'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {ownedEquipment.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm font-bold text-slate-200">
                Nie masz jeszcze sprzętu do domowej siłowni
              </p>
              <p className="text-xs text-slate-400">
                Kup drążek do podciągania, hantle, ławkę lub bieżnię w Galerii Amber Mall (Nowe
                Miasto) albo zamów online na DomowaSiła.pl!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ownedEquipment.map((eq) => (
                <div
                  key={eq.id}
                  className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/75 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xl">{eq.icon}</span>
                      <span className="font-mono tabular-nums text-[11px] text-slate-400">
                        {eq.durationMin} min · 0 zł
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-white mt-1">{eq.workoutTitle}</h4>
                    <p className="text-[11px] text-slate-400">{eq.shortName}</p>
                    <p className="text-[11px] font-semibold text-emerald-300 mt-1">
                      {eq.isRecovery
                        ? `+${Math.abs(eq.energyCost)}% energii · ${eq.stressDelta}% stresu · +${eq.happinessDelta}% humoru`
                        : `+${eq.fitnessGain}% formy · ${eq.stressDelta}% stresu · -${eq.energyCost}% energii`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTrain(eq.id)}
                    className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    {eq.isRecovery ? 'Rozpocznij regenerację' : 'Trenuj teraz (Darmowy)'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {ownedEquipment.length < HOME_GYM_CATALOG.length && (
            <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400">
              Możesz rozbudować siłownię o kolejne {HOME_GYM_CATALOG.length - ownedEquipment.length}{' '}
              sprzęty w Galerii Amber Mall lub na stronie <strong>DomowaSiła.pl</strong>.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. HOME COMPUTER DESK & POWERBANK CHARGER MODAL (LAPTOP / PC W DOMU)
// ============================================================================
export const HomeComputerDeskModal: React.FC<ModalBaseProps> = ({
  isOpen,
  save,
  onUpdateSave,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const electronics = useMemo(() => getPlayerElectronics(save), [save]);
  const bestComp = useMemo(() => getBestPlayerComputer(save), [save]);
  const maxPbCap = useMemo(
    () => getPlayerPowerBankMaxCapacityPct(electronics.ownedIds),
    [electronics.ownedIds]
  );

  if (!isOpen) return null;

  const gigsToday =
    electronics.lastRemoteGigDate === save.currentDate ? electronics.remoteGigsToday ?? 0 : 0;
  const hasErgoDesk = electronics.ownedIds.includes('acc_ergo_desk');

  const handleActivity = (mode: 'remote_gig' | 'relax_gaming' | 'study_skill') => {
    const res = performHomeComputerActivity(save, mode);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) setFeedback({ type: 'ok', text: res.message });
  };

  const handleRechargePb = () => {
    const res = rechargePowerBankAtHome(save);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) setFeedback({ type: 'ok', text: res.message });
  };

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 select-none">
      <div className="w-full max-w-xl rounded-2xl border border-sky-500/40 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-2.5">
            <Laptop className="w-5 h-5 text-sky-400" />
            <div>
              <h3 className="text-sm font-black text-white">Stanowisko Komputerowe & Elektronika</h3>
              <p className="text-[11px] text-slate-400">
                {bestComp ? `Aktywny sprzęt: ${bestComp.name}` : 'Ładowanie powerbanku i elektronika domowa'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 max-h-[72vh] overflow-y-auto">
          {feedback && (
            <div
              className={`px-3 py-2 rounded-xl border text-xs font-semibold ${
                feedback.type === 'ok'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {maxPbCap > 0 && (
            <div className="p-3.5 rounded-xl border border-emerald-500/35 bg-emerald-950/15 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <BatteryCharging className="w-4 h-4" />
                  <span>Powerbank Przenośny</span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5 font-mono tabular-nums">
                  Zapas: {electronics.powerBankChargePct}% / {maxPbCap}% baterii telefonu
                </p>
              </div>
              {electronics.powerBankChargePct >= maxPbCap ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                  <Check className="w-3.5 h-3.5" /> Pełny
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleRechargePb}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
                >
                  Naładuj (0 zł)
                </button>
              )}
            </div>
          )}

          {bestComp ? (
            <div className="grid grid-cols-1 gap-2.5">
              <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/75 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-sky-400" />
                    <span>Zlecenie zdalne online ({gigsToday}/3 dziś)</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Zarobek:{' '}
                    <strong className="font-mono tabular-nums text-emerald-300">
                      {formatPLN(Math.round((bestComp.remoteMinPay ?? 140) * (hasErgoDesk ? 1.2 : 1)))} –{' '}
                      {formatPLN(Math.round((bestComp.remoteMaxPay ?? 260) * (hasErgoDesk ? 1.2 : 1)))}
                    </strong>{' '}
                    · 55 min {hasErgoDesk ? '· Bonus Biurka +20%' : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleActivity('remote_gig')}
                  className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Wykonaj
                </button>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/75 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Gamepad2 className="w-4 h-4 text-violet-400" />
                    <span>Relaks, Gry & Filmy</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    40 min · Stres -{bestComp.relaxStressDrop ?? 14}% · Humor +
                    {bestComp.relaxHappinessGain ?? 9}%
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleActivity('relax_gaming')}
                  className="px-3 py-1.5 rounded-lg bg-violet-500 hover:bg-violet-400 text-slate-950 text-xs font-black cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Zrelaksuj się
                </button>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/75 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-amber-400" />
                    <span>Kurs Online i Rozwój</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    45 min · Reputacja +{bestComp.computeTier ?? 1} · Stres -5%
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleActivity('study_skill')}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Ucz się
                </button>
              </div>
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-slate-400">
              Kup laptopa lub komputer PC w Galerii Amber Mall albo na <strong>ElectroNet.pl</strong>,
              aby odblokować zlecenia zdalne, kursy i gaming w domu!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
