import React from 'react';
import {
  AlertTriangle,
  BedDouble,
  Clock,
  Coffee,
  CreditCard,
  Gauge,
  Hammer,
  Play,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import { formatGameTime } from '../../game/catalog';
import { EU_TACHO_LIMITS } from '../../game/truckingCatalog';
import {
  formatMinutesHHMM,
  getTruckingState,
  setTachographMode,
  simulateTachographRest,
  toggleTachographCard,
} from '../../game/truckingEngine';
import { TachographMode } from '../../game/truckingTypes';
import { SaveGame } from '../../game/types';

interface TachographTabProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onNotify: (type: 'ok' | 'err', text: string) => void;
}

const MODE_LABELS: Record<TachographMode, string> = {
  driving: 'Jazda',
  other_work: 'Inna praca',
  availability: 'Dyspozycyjność',
  rest: 'Odpoczynek',
};

export const TruckingTachographTab: React.FC<TachographTabProps> = ({
  save,
  onUpdateSave,
  onNotify,
}) => {
  const t = getTruckingState(save);
  const tacho = t.tachograph;
  const cred = t.credentials;
  const liveScenery = t.livePlayerScenery;
  const displayedSpeedKmh =
    liveScenery?.isTruckCatC && (liveScenery.mode === 'manual_drive' || liveScenery.mode === 'auto_drive')
      ? liveScenery.speedKmh
      : tacho.currentSpeedKmh;

  const dailyLimitMin =
    tacho.extendedDaysUsedThisWeek < EU_TACHO_LIMITS.MAX_EXTENDED_DAYS_PER_WEEK
      ? EU_TACHO_LIMITS.DAILY_DRIVE_EXT_MIN
      : EU_TACHO_LIMITS.DAILY_DRIVE_STD_MIN;

  const remContinuous = Math.max(0, EU_TACHO_LIMITS.CONTINUOUS_DRIVE_MAX_MIN - tacho.continuousDrivingMin);
  const remDaily = Math.max(0, dailyLimitMin - tacho.dailyDrivingMin);
  const remWeekly = Math.max(0, EU_TACHO_LIMITS.WEEKLY_DRIVE_MAX_MIN - tacho.weeklyDrivingMin);
  const remBiweekly = Math.max(
    0,
    EU_TACHO_LIMITS.BIWEEKLY_DRIVE_MAX_MIN - (tacho.weeklyDrivingMin + tacho.previousWeekDrivingMin)
  );
  const effectiveRemDrive = Math.min(remContinuous, remDaily, remWeekly, remBiweekly);

  const handleToggleCard = () => {
    const res = toggleTachographCard(save);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleMode = (mode: TachographMode) => {
    const res = setTachographMode(save, mode);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleRest = (minutes: number, label: string) => {
    const res = simulateTachographRest(save, minutes, label);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  return (
    <div className="space-y-6">
      {/* Hardware Digital Tachograph Display Unit */}
      <div className="rounded-2xl border-2 border-slate-700 bg-slate-950 p-5 sm:p-6 text-slate-100 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-amber-400">
              Cyfrowy Tachograf DTCO 4.1 · Rozporządzenie (WE) nr 561/2006
            </p>
            <h2 className="text-lg font-bold text-white flex items-center gap-2 font-mono tabular-nums">
              <span>{save.currentDate}</span>
              <span>·</span>
              <span>{formatGameTime(save.currentTimeMinutes)}</span>
              <span>·</span>
              <span className="text-emerald-400">{Math.round(displayedSpeedKmh)} km/h</span>
            </h2>
            {liveScenery?.isTruckCatC && (
              <p className="text-[11px] text-emerald-300/90 font-mono">
                Sceneria na żywo: {liveScenery.vehicleName || 'Ciężarówka'} · {liveScenery.locationLabel}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleToggleCard}
            className={`min-h-[44px] inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              tacho.cardInserted
                ? 'border-emerald-500/60 bg-emerald-950/60 text-emerald-300 hover:bg-emerald-900/60'
                : 'border-amber-500/60 bg-amber-950/60 text-amber-200 hover:bg-amber-900/60'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            {cred.hasDriverCard
              ? tacho.cardInserted
                ? `Slot 1: Karta włożona (${cred.driverCardNumber?.slice(-6)}) · Wyjmij`
                : 'Slot 1: Brak karty · Włóż Kartę Kierowcy'
              : 'Brak Karty Kierowcy (wyrób w „Moje uprawnienia”)'}
          </button>
        </div>

        {/* Authentic High-Contrast Green/Amber LCD Matrix */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 rounded-xl border border-emerald-900/60 bg-[#071A12] p-4 font-mono tabular-nums">
          <div>
            <p className="text-[11px] text-emerald-400/75">Aktywny tryb pracy</p>
            <p className="mt-1 text-base font-bold text-emerald-300">
              {MODE_LABELS[tacho.mode]}
            </p>
            <p className="text-[11px] text-emerald-400/75 mt-0.5">
              Prędkość: {Math.round(tacho.currentSpeedKmh)} km/h
            </p>
          </div>
          <div>
            <p className="text-[11px] text-emerald-400/75">Jazda ciągła / max 04h30m</p>
            <p className={`mt-1 text-base font-bold ${remContinuous <= 30 ? 'text-amber-300' : 'text-emerald-300'}`}>
              {formatMinutesHHMM(tacho.continuousDrivingMin)}
            </p>
            <p className="text-[11px] text-emerald-400/75 mt-0.5">
              Pozostało: {formatMinutesHHMM(effectiveRemDrive)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-emerald-400/75">Jazda dzienna / praca</p>
            <p className="mt-1 text-base font-bold text-emerald-300">
              {formatMinutesHHMM(tacho.dailyDrivingMin)} / {dailyLimitMin / 60}h
            </p>
            <p className="text-[11px] text-emerald-400/75 mt-0.5">
              Czas pracy dziś: {formatMinutesHHMM(tacho.dailyWorkMin)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-emerald-400/75">Odpoczynek / Tydzień (56h)</p>
            <p className="mt-1 text-base font-bold text-emerald-300">
              {formatMinutesHHMM(tacho.currentRestBlockMin)} ciągły
            </p>
            <p className="text-[11px] text-emerald-400/75 mt-0.5">
              Tydzień: {formatMinutesHHMM(tacho.weeklyDrivingMin)} / 56h · 2 tyg: {formatMinutesHHMM(tacho.weeklyDrivingMin + tacho.previousWeekDrivingMin)} / 90h
            </p>
          </div>
        </div>

        {/* Active Infringement Banners */}
        {tacho.activeInfringements.length > 0 && (
          <div className="rounded-xl border border-rose-500/70 bg-rose-950/70 p-4 space-y-1.5">
            <p className="flex items-center gap-2 text-xs font-bold text-rose-200">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              Ostrzeżenie o naruszeniu przepisów UE 561/2006:
            </p>
            {tacho.activeInfringements.map((inf) => (
              <p key={inf} className="text-xs text-rose-200/90 pl-6">
                · {inf}
              </p>
            ))}
          </div>
        )}

        {/* Mode Switcher Controls */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-400">
            Ręczny przełącznik aktywności tachografu (automatycznie rejestruje jazdę podczas trasy):
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {([
              ['driving', 'Jazda', Play],
              ['other_work', 'Inna praca', Hammer],
              ['availability', 'Dyspozycyjność', Clock],
              ['rest', 'Odpoczynek', BedDouble],
            ] as const).map(([modeKey, label, Icon]) => {
              const active = tacho.mode === modeKey;
              return (
                <button
                  key={modeKey}
                  type="button"
                  onClick={() => handleMode(modeKey)}
                  className={`min-h-[46px] flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'border-emerald-400 bg-emerald-600 text-white'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* EU Statutory Breaks & Rest Simulation Controls */}
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <p className="text-xs font-semibold text-slate-400">
            Wykonaj przepisową przerwę lub odpoczynek na parkingu MOP (przesuwa zegar gry i zeruje liczniki):
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => handleRest(15, 'Pauza dzielona część I (15 min)')}
              className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <Coffee className="w-4 h-4 text-amber-400" />
              Przerwa 15 min (cz. 1)
            </button>
            <button
              type="button"
              onClick={() => handleRest(45, 'Obowiązkowa pauza 45 min po 4,5h jazdy')}
              className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-lg border border-sky-600/60 bg-sky-950/60 hover:bg-sky-900/70 px-3 py-2 text-xs font-bold text-sky-200 cursor-pointer"
            >
              <Timer className="w-4 h-4 text-sky-400" />
              Pauza 45 min (reset 4,5h)
            </button>
            <button
              type="button"
              onClick={() => handleRest(660, 'Regularny odpoczynek dzienny (11h)')}
              className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-lg border border-emerald-600/60 bg-emerald-950/60 hover:bg-emerald-900/70 px-3 py-2 text-xs font-bold text-emerald-200 cursor-pointer"
            >
              <BedDouble className="w-4 h-4 text-emerald-400" />
              Odpoczynek dzienny 11h
            </button>
            <button
              type="button"
              onClick={() => handleRest(2700, 'Regularny odpoczynek tygodniowy (45h)')}
              className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-lg border border-indigo-500/60 bg-indigo-950/60 hover:bg-indigo-900/70 px-3 py-2 text-xs font-bold text-indigo-200 cursor-pointer"
            >
              <Gauge className="w-4 h-4 text-indigo-400" />
              Odpoczynek tyg. 45h
            </button>
          </div>
        </div>
      </div>

      {/* EU Rules Cheat Sheet & Chronological Tachograph Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Normy czasu pracy kierowcy (UE)
          </h3>
          <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
            <p>· Maks. jazda ciągła: 4h 30m</p>
            <p>· Wymagana przerwa: 45 min (lub 15m + 30m)</p>
            <p>· Limit dzienny: 9h (2×/tyg. wydłużenie do 10h)</p>
            <p>· Limit tygodniowy: 56h · Dwutygodniowy: 90h</p>
            <p>· Odpoczynek dzienny: 11h (skrócony 9h)</p>
            <p>· Odpoczynek tygodniowy: 45h (skrócony 24h)</p>
            <p className="pt-1 text-slate-800 dark:text-slate-200 font-semibold">
              Dni 10h w tym tygodniu: {tacho.extendedDaysUsedThisWeek} / 2 · Część 15m zaliczona: {tacho.splitBreakFirstPartDone ? 'TAK (brakuje 30m)' : 'NIE'}
            </p>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Historia zapisów na karcie kierowcy ({tacho.activityLog.length})
            </h3>
            {tacho.warnings.length > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                <AlertTriangle className="w-3.5 h-3.5" />
                Ostrzeżeń: {tacho.warnings.length}
              </span>
            )}
          </div>
          {tacho.activityLog.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Brak zarejestrowanych wpisów — włącz tryb pracy lub wyrusz w trasę, aby tachograf zaczął zapisywać aktywność.
            </p>
          ) : (
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {tacho.activityLog.slice(0, 20).map((log) => (
                <div key={log.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {MODE_LABELS[log.mode]} · {log.note}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {log.date} · {formatGameTime(log.startTimeMinutes)} – {formatGameTime(log.endTimeMinutes)}
                    </p>
                  </div>
                  <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                    {formatMinutesHHMM(log.durationMinutes)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
