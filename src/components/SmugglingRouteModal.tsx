import React from 'react';
import {
  AlertTriangle,
  Banknote,
  Car,
  CheckCircle2,
  Compass,
  Flame,
  HeartPulse,
  Lock,
  MapPin,
  ShieldAlert,
  Siren,
  Truck,
  Wine,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import {
  advanceSmugglingRunStage,
  closeResolvedSmugglingRun,
  SmugglingStageChoiceId,
} from '../game/engine';
import { getIntoxicationBadge } from '../game/realEstate';
import { getStressBadge } from '../game/smuggling';
import { SaveGame, SmugglingActiveRun } from '../game/types';

interface SmugglingRouteModalProps {
  save: SaveGame;
  run: SmugglingActiveRun;
  onUpdateSave: (next: SaveGame) => void;
}

const STAGE_STEPS = [
  { id: 1, label: 'Załadunek' },
  { id: 2, label: 'Tranzyt' },
  { id: 3, label: 'Kontrola graniczna' },
  { id: 4, label: 'Rozładunek i Gotówka' },
] as const;

export const SmugglingRouteModal: React.FC<SmugglingRouteModalProps> = ({
  save,
  run,
  onUpdateSave,
}) => {
  const stressBadge = getStressBadge(save.stress);
  const intoxBadge = getIntoxicationBadge(save.intoxicationLevel || 0);

  const handleChoice = (choiceId: SmugglingStageChoiceId) => {
    const res = advanceSmugglingRunStage(save, choiceId);
    onUpdateSave(res.nextState);
  };

  const handleClose = () => {
    onUpdateSave(closeResolvedSmugglingRun(save));
  };

  return (
    <div className="fixed inset-0 z-[105] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl border border-emerald-500/35 bg-[#0a1016] text-slate-100 shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#0d1922] via-[#0e1726] to-[#131122] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/45 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-black text-white truncate">
                  Przewóz Międzynarodowy · {run.country}
                </h2>
                <span className="rounded-md bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300 font-mono">
                  +{formatPLN(run.agreedPayoutPln)} gotówki
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {run.baronAlias} · {run.routeLabel} · {run.cargoKg} kg · {run.carLabel}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1 text-[10px] font-bold text-slate-300">
            <Lock className="w-3 h-3 text-emerald-400" />
            Etap {run.stage} / 4
          </span>
        </div>

        {/* 4-Stage Stepper */}
        <div className="px-4 sm:px-5 py-2.5 bg-slate-900/70 border-b border-slate-800/80">
          <div className="grid grid-cols-4 gap-1.5">
            {STAGE_STEPS.map((st) => {
              const active = run.stage === st.id && !run.resolvedOutcome;
              const done =
                run.stage > st.id ||
                (run.resolvedOutcome === 'success' && st.id <= 4) ||
                (run.resolvedOutcome === 'busted' && st.id < 3);
              const bustedHere = run.resolvedOutcome === 'busted' && st.id === 3;
              return (
                <div
                  key={st.id}
                  className={`rounded-lg px-2 py-1.5 border text-center transition-colors ${
                    bustedHere
                      ? 'bg-rose-950/80 border-rose-500 text-rose-200'
                      : active
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : done
                          ? 'bg-slate-800/90 border-emerald-600/40 text-emerald-300'
                          : 'bg-slate-950/60 border-slate-800 text-slate-500'
                  }`}
                >
                  <p className="text-[10px] font-extrabold leading-tight truncate">
                    {st.id}. {st.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Telemetry Bar: Stress, Sobriety, Patrol Search Risk */}
        <div className="px-4 sm:px-5 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-[#0c131a] border-b border-slate-800/80">
          {/* Stress */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5">
            <div className="flex items-center justify-between text-[10px] mb-1">
              <span className="font-bold text-slate-300 flex items-center gap-1">
                <HeartPulse className="w-3.5 h-3.5 text-rose-400" />
                Stres kierowcy
              </span>
              <span
                className={`font-mono font-extrabold ${
                  stressBadge.status === 'panic'
                    ? 'text-rose-400'
                    : stressBadge.status === 'stressed'
                      ? 'text-amber-400'
                      : stressBadge.status === 'tense'
                        ? 'text-yellow-300'
                        : 'text-emerald-400'
                }`}
              >
                {stressBadge.label} ({stressBadge.level}%)
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  stressBadge.status === 'panic'
                    ? 'bg-rose-500'
                    : stressBadge.status === 'stressed'
                      ? 'bg-amber-500'
                      : stressBadge.status === 'tense'
                        ? 'bg-yellow-400'
                        : 'bg-emerald-500'
                }`}
                style={{ width: `${stressBadge.barPct}%` }}
              />
            </div>
          </div>

          {/* Sobriety */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5">
            <div className="flex items-center justify-between text-[10px] mb-1">
              <span className="font-bold text-slate-300 flex items-center gap-1">
                <Wine className="w-3.5 h-3.5 text-sky-400" />
                Trzeźwość
              </span>
              <span className="font-mono font-extrabold text-sky-300">
                {intoxBadge.shortLabel}
              </span>
            </div>
            <p className="text-[9px] text-slate-400 leading-tight">
              {(save.intoxicationLevel || 0) > 0
                ? 'Alkohol obniża skok stresu, ale silne upojenie zwiększa szansę kontroli!'
                : 'Pełna trzeźwość za kółkiem.'}
            </p>
          </div>

          {/* Detection Risk */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5">
            <div className="flex items-center justify-between text-[10px] mb-1">
              <span className="font-bold text-slate-300 flex items-center gap-1">
                <Siren className="w-3.5 h-3.5 text-amber-400" />
                Ryzyko przeszukania
              </span>
              <span
                className={`font-mono font-extrabold ${
                  run.detectionRiskPct >= 45
                    ? 'text-rose-400'
                    : run.detectionRiskPct >= 26
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                }`}
              >
                {Math.round(run.detectionRiskPct)}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  run.detectionRiskPct >= 45
                    ? 'bg-rose-500'
                    : run.detectionRiskPct >= 26
                      ? 'bg-amber-400'
                      : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(5, run.detectionRiskPct))}%` }}
              />
            </div>
          </div>
        </div>

        {/* Main Content Body */}
        <div className="p-4 sm:p-5 space-y-4">
          {/* RESOLVED OUTCOME PANEL */}
          {run.resolvedOutcome === 'success' && (
            <div className="rounded-2xl border border-emerald-400/60 bg-emerald-950/45 p-4 space-y-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-7 h-7 text-emerald-400 shrink-0" />
                <div>
                  <h3 className="text-base font-black text-emerald-300">
                    Przewóz zakończony sukcesem! +{formatPLN(run.agreedPayoutPln)} gotówki
                  </h3>
                  <p className="text-xs text-emerald-100/90 mt-0.5 leading-relaxed">
                    {run.resolvedSummary}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm py-2.5 cursor-pointer"
              >
                Odbierz gotówkę i wróć do gry
              </button>
            </div>
          )}

          {run.resolvedOutcome === 'busted' && (
            <div className="rounded-2xl border border-rose-500/70 bg-rose-950/55 p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-7 h-7 text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-base font-black text-rose-300">
                    🚨 ZATRZYMANIE PRZEZ PATROL — TRAFIASZ DO ARESZTU!
                  </h3>
                  <p className="text-xs text-rose-100/90 leading-relaxed">
                    {run.resolvedSummary}
                  </p>
                  <p className="text-[11px] font-bold text-amber-300 pt-1">
                    💡 Wskazówka: W panelu Aresztu Śledczego możesz przyznać się i współpracować z policją (wskazać barona), aby skrócić wyrok nawet o ponad połowę!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="w-full rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm py-2.5 cursor-pointer"
              >
                Przejdź do Aresztu Śledczego
              </button>
            </div>
          )}

          {/* ACTIVE STAGE DECISION CARDS */}
          {!run.resolvedOutcome && run.stage === 1 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                <MapPin className="w-4 h-4" />
                Etap 1: Punkt załadunku pod miastem ({run.cargoKg} kg · {run.cargoLabel})
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Ludzie {run.baronAlias} czekają w opuszczonym hangarze z {run.cargoKg} kg próżniowo pakowanego towaru. Jak pakujecie ładunek do Twojego {run.carLabel}?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleChoice('s1_hidden_compartments')}
                  className="text-left rounded-xl border border-emerald-500/45 bg-emerald-950/30 hover:bg-emerald-950/55 p-3 space-y-1 cursor-pointer transition-colors"
                >
                  <p className="text-xs font-extrabold text-emerald-300">
                    🔧 Ukryj w skrytkach i podwójnej podłodze
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Zajmuje więcej czasu i podbija adrenalinę, ale zmniejsza ryzyko wykrycia przez patrol o <strong className="text-emerald-300">-6%</strong>.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleChoice('s1_quick_load')}
                  className="text-left rounded-xl border border-amber-500/40 bg-amber-950/25 hover:bg-amber-950/45 p-3 space-y-1 cursor-pointer transition-colors"
                >
                  <p className="text-xs font-extrabold text-amber-300">
                    ⚡ Szybki załadunek do bagażnika
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Mniej stresu przy pakowaniu, ale przy otwarciu bagażnika towar jest słabiej zamaskowany (<strong className="text-rose-300">+7% ryzyka</strong>).
                  </p>
                </button>
              </div>
            </div>
          )}

          {!run.resolvedOutcome && run.stage === 2 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                <Compass className="w-4 h-4" />
                Etap 2: Tranzyt w stronę granicy ({run.routeLabel})
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Auto jest cięższe o {run.cargoKg} kg. Przed Tobą kilkaset kilometrów drogi do granicy z {run.country}. Który wariant przejazdu wybierasz?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleChoice('s2_backroads_night')}
                  className="text-left rounded-xl border border-emerald-500/45 bg-emerald-950/30 hover:bg-emerald-950/55 p-3 space-y-1 cursor-pointer"
                >
                  <p className="text-xs font-extrabold text-emerald-300">🌙 Boczne drogi nocą</p>
                  <p className="text-[10px] text-slate-300">
                    Mniej kamer ANPR i patroli (-5% ryzyka), nieco większe zużycie paliwa i stresu.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleChoice('s2_highway_calm')}
                  className="text-left rounded-xl border border-sky-500/45 bg-sky-950/30 hover:bg-sky-950/55 p-3 space-y-1 cursor-pointer"
                >
                  <p className="text-xs font-extrabold text-sky-300">🛣️ Spokojna autostrada</p>
                  <p className="text-[10px] text-slate-300">
                    Jazda przepisowo w tłumie aut (-1% ryzyka), najmniejsze spalanie paliwa.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleChoice('s2_fast_convoy')}
                  className="text-left rounded-xl border border-amber-500/45 bg-amber-950/25 hover:bg-amber-950/45 p-3 space-y-1 cursor-pointer"
                >
                  <p className="text-xs font-extrabold text-amber-300">🔥 Szybka jazda 160 km/h</p>
                  <p className="text-[10px] text-slate-300">
                    Błyskawiczny przejazd, ale przyciągasz uwagę patroli drogówki (+9% ryzyka).
                  </p>
                </button>
              </div>
            </div>
          )}

          {!run.resolvedOutcome && run.stage === 3 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <Siren className="w-4 h-4 text-rose-400 animate-pulse" />
                Etap 3: KONTROLA GRANICZNA — PATROL NA TRASIE!
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Przed przejściem do {run.country} stoi wspólny patrol Policji i Straży Granicznej. Wyrywkowo kierują pojazdy do szczegółowego przeszukania!
                {save.stress >= 80 && (
                  <span className="block mt-1 text-rose-300 font-bold">
                    ⚠️ UWAGA: Twój poziom stresu jest ekstremalny ({Math.round(save.stress)}%) — nerwowe zachowanie podczas rozmowy może wzbudzić podejrzenia!
                  </span>
                )}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleChoice('s3_stay_calm')}
                  className="text-left rounded-xl border border-sky-500/45 bg-sky-950/35 hover:bg-sky-950/55 p-3 space-y-1 cursor-pointer"
                >
                  <p className="text-xs font-extrabold text-sky-300">🧊 Zatrzymaj się na chłodno</p>
                  <p className="text-[10px] text-slate-300">
                    Spokój (stres ≤45%) obniża ryzyko o -7%, ale panika (≥80%) je zwiększa (+14%)!
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleChoice('s3_detour_checkpoint')}
                  className="text-left rounded-xl border border-emerald-500/45 bg-emerald-950/30 hover:bg-emerald-950/55 p-3 space-y-1 cursor-pointer"
                >
                  <p className="text-xs font-extrabold text-emerald-300">🌲 Lokalne przejście + czekanie</p>
                  <p className="text-[10px] text-slate-300">
                    Odbijasz na małe przejście i czekasz na zmianę warty (-4% ryzyka przeszukania).
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleChoice('s3_bribe_attempt')}
                  className="text-left rounded-xl border border-rose-500/45 bg-rose-950/30 hover:bg-rose-950/50 p-3 space-y-1 cursor-pointer"
                >
                  <p className="text-xs font-extrabold text-rose-300">🎭 Pewny siebie blef</p>
                  <p className="text-[10px] text-slate-300">
                    Ryzykowne zagranie: albo od razu Cię puszczą (-14%), albo wezmą na szczegółową rewizję (+18%)!
                  </p>
                </button>
              </div>
            </div>
          )}

          {!run.resolvedOutcome && run.stage === 4 && (
            <div className="rounded-2xl border border-emerald-500/50 bg-emerald-950/35 p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-black text-emerald-300">
                <Banknote className="w-5 h-5" />
                Etap 4: Punkt rozładunku w {run.country} — droga czysta!
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">
                Minąłeś kontrolę graniczną bez wpadki! Jesteś pod magazynem odbiorcy {run.baronAlias}. Na stole leży gotówka: <strong className="text-emerald-300">{formatPLN(run.agreedPayoutPln)}</strong>.
              </p>
              <button
                type="button"
                onClick={() => handleChoice('s4_finish_payout')}
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm py-3 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Banknote className="w-5 h-5" />
                Rozładuj {run.cargoKg} kg i odbierz +{formatPLN(run.agreedPayoutPln)} w gotówce
              </button>
            </div>
          )}

          {/* Route Event Log */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 space-y-2 max-h-44 overflow-y-auto">
            <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              Dziennik trasy ({run.carLabel})
            </p>
            <div className="space-y-1.5">
              {run.log.map((entry, idx) => (
                <div
                  key={`${entry.stage}-${idx}`}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] border ${
                    entry.tone === 'danger'
                      ? 'bg-rose-950/60 border-rose-700/60 text-rose-200'
                      : entry.tone === 'positive'
                        ? 'bg-emerald-950/50 border-emerald-700/50 text-emerald-200'
                        : entry.tone === 'warning'
                          ? 'bg-amber-950/40 border-amber-700/50 text-amber-200'
                          : 'bg-slate-900/90 border-slate-800 text-slate-300'
                  }`}
                >
                  <p className="font-bold text-[11px]">{entry.title}</p>
                  <p className="text-[10px] opacity-90 mt-0.5 leading-snug">{entry.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
            <span className="flex items-center gap-1">
              <Car className="w-3 h-3" />
              Pojazd: {run.carLabel}
            </span>
            <span className="flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 text-amber-500" />
              Wpadka = natychmiastowy areszt + Parking Policyjny
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
