import React, { useMemo, useState } from 'react';
import { AlertTriangle, ShieldAlert, Skull, Sparkles } from 'lucide-react';
import { formatPLN } from '../game/catalog';
import {
  computeMuggingDefenseFactors,
  resolveMuggingAction,
  type ActiveMuggingEncounter,
  type MuggingAction,
  type MuggingResolutionResult,
} from '../game/nightMuggingAndSafes';
import type { SaveGame } from '../game/types';

interface NightMuggingModalProps {
  save: SaveGame;
  encounter: ActiveMuggingEncounter;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
}

export const NightMuggingModal: React.FC<NightMuggingModalProps> = ({
  save,
  encounter,
  onUpdateSave,
  onClose,
  onToast,
}) => {
  const [result, setResult] = useState<MuggingResolutionResult | null>(null);
  const factors = useMemo(
    () => computeMuggingDefenseFactors(save, encounter),
    [save, encounter]
  );

  const handleChoose = (action: MuggingAction) => {
    const res = resolveMuggingAction(save, encounter, action);
    setResult(res);
    onUpdateSave(res.nextState);
    if (!res.fatal) {
      if (res.outcomeKind === 'defended_success' || res.outcomeKind === 'escaped_success' || res.outcomeKind === 'spray_repelled' || res.outcomeKind === 'talked_down') {
        onToast('ok', res.headline);
      } else {
        onToast('err', res.headline);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/85 backdrop-blur-sm p-3 sm:p-4 select-none">
      <div className="w-full max-w-lg rounded-2xl border border-rose-500/60 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden">
        {/* Dramatic Top Header */}
        <div className="border-b border-rose-500/30 bg-gradient-to-r from-rose-950/90 via-slate-950 to-amber-950/60 px-5 py-4 flex items-start gap-3">
          <div className="shrink-0 w-11 h-11 rounded-xl bg-rose-500/20 border border-rose-500/50 flex items-center justify-center text-2xl">
            {encounter.weapon === 'firearm' ? '🔫' : '🔪'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-rose-400">
              {result ? (result.fatal ? 'Tragiczny finał' : 'Wynik zdarzenia') : 'Nocny napad!'}
            </p>
            <h2 className="text-lg font-black text-white leading-tight mt-0.5">
              {result ? result.headline : encounter.robbersDesc}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {encounter.locationLabel} · {encounter.groupSize === 1 ? '1 osoba' : `Grupa ${encounter.groupSize} osób`}
            </p>
          </div>
        </div>

        {!result ? (
          <div className="p-5 space-y-4">
            {/* Robber Quote */}
            <div className="rounded-xl border border-rose-500/35 bg-rose-950/30 px-4 py-3">
              <p className="text-sm font-semibold italic text-rose-100 leading-relaxed">
                {encounter.demandLine}
              </p>
              <div className="mt-2.5 flex items-center justify-between text-xs">
                <span className="text-slate-400">Gotówka w portfelu:</span>
                <span className="font-mono font-black text-amber-300 text-sm">
                  {formatPLN(encounter.cashAtRisk)}
                </span>
              </div>
            </div>

            {/* Player Readiness Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-2">
                <span className="block text-slate-400">Kondycja / Siłownia</span>
                <span className="font-bold text-slate-100">
                  {factors.fitnessLevel}/100 {factors.homeGymCount > 0 ? `(+${factors.homeGymCount * 2}%)` : ''}
                </span>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-2">
                <span className="block text-slate-400">Energia</span>
                <span className={`font-bold ${factors.energyLevel >= 60 ? 'text-emerald-300' : factors.energyLevel >= 35 ? 'text-amber-300' : 'text-rose-400'}`}>
                  {factors.energyLevel}%
                </span>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-2">
                <span className="block text-slate-400">Leki / Używki</span>
                <span className={`font-bold ${factors.hasImpairment ? 'text-rose-400' : 'text-emerald-300'}`}>
                  {factors.hasImpairment ? 'Osłabiony' : 'Czysty'}
                </span>
              </div>
            </div>

            {factors.hasImpairment && factors.impairmentReason && (
              <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                <span>{factors.impairmentReason} — obniżona szansa obrony i ucieczki.</span>
              </div>
            )}

            {/* 5 Action Buttons */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleChoose('hand_over')}
                className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2.5 text-left transition cursor-pointer"
              >
                <div>
                  <span className="block text-xs font-bold text-white">💸 Oddaj gotówkę ({formatPLN(encounter.cashAtRisk)})</span>
                  <span className="block text-[11px] text-slate-400">Najbezpieczniejsze — możesz potem zgłosić napad na policję</span>
                </div>
                <span className="shrink-0 text-[10px] font-bold text-emerald-300">Bezpiecznie</span>
              </button>

              <button
                type="button"
                onClick={() => handleChoose('negotiate')}
                className="w-full flex items-center justify-between gap-3 rounded-xl border border-sky-500/40 bg-sky-950/35 hover:bg-sky-900/45 px-3.5 py-2.5 text-left transition cursor-pointer"
              >
                <div>
                  <span className="block text-xs font-bold text-sky-100">🗣️ Ostrożnie porozmawiaj / negocjuj</span>
                  <span className="block text-[11px] text-sky-200/70">Zły rabuś może się wściec i zranić albo zabić</span>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-bold text-sky-300">{factors.negotiateChancePct}%</span>
              </button>

              <button
                type="button"
                onClick={() => handleChoose('defend')}
                className="w-full flex items-center justify-between gap-3 rounded-xl border border-amber-500/45 bg-amber-950/35 hover:bg-amber-900/45 px-3.5 py-2.5 text-left transition cursor-pointer"
              >
                <div>
                  <span className="block text-xs font-bold text-amber-100">💪 Broń się fizycznie</span>
                  <span className="block text-[11px] text-amber-200/70">Zależy od siłowni, energii i braku leków/używek</span>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-bold text-amber-300">{factors.defenseChancePct}%</span>
              </button>

              <button
                type="button"
                onClick={() => handleChoose('flee')}
                className="w-full flex items-center justify-between gap-3 rounded-xl border border-emerald-500/45 bg-emerald-950/35 hover:bg-emerald-900/45 px-3.5 py-2.5 text-left transition cursor-pointer"
              >
                <div>
                  <span className="block text-xs font-bold text-emerald-100">🏃 Uciekaj sprintem</span>
                  <span className="block text-[11px] text-emerald-200/70">Szansa wyrwania się przed pościgiem w ciemności</span>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-bold text-emerald-300">{factors.escapeChancePct}%</span>
              </button>

              <button
                type="button"
                disabled={!factors.hasPepperSpray}
                onClick={() => handleChoose('pepper_spray')}
                className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                  factors.hasPepperSpray
                    ? 'border-fuchsia-500/50 bg-fuchsia-950/35 hover:bg-fuchsia-900/45 cursor-pointer'
                    : 'border-slate-800 bg-slate-900/40 opacity-50 cursor-not-allowed'
                }`}
              >
                <div>
                  <span className="block text-xs font-bold text-fuchsia-100">
                    🧴 {factors.hasPepperSpray ? `Psiknij gazem pieprzowym (${factors.pepperSprayLabel})` : 'Gaz pieprzowy (brak w ekwipunku)'}
                  </span>
                  <span className="block text-[11px] text-fuchsia-200/70">
                    {factors.hasPepperSpray
                      ? `Może odpędzić (${factors.pepperSuccessPct}%) albo rozwścieczyć (${factors.pepperEnragePct}%)`
                      : 'Kup w sklepie Militaria, aby móc się bronić'}
                  </span>
                </div>
                {factors.hasPepperSpray && (
                  <span className="shrink-0 font-mono text-[11px] font-bold text-fuchsia-300">{factors.pepperSuccessPct}%</span>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            <div
              className={`rounded-xl border p-4 text-sm leading-relaxed flex items-start gap-3 ${
                result.fatal
                  ? 'border-rose-500/60 bg-rose-950/50 text-rose-100'
                  : result.injured
                    ? 'border-amber-500/50 bg-amber-950/35 text-amber-100'
                    : result.cashLost === 0
                      ? 'border-emerald-500/50 bg-emerald-950/35 text-emerald-100'
                      : 'border-slate-700 bg-slate-900 text-slate-200'
              }`}
            >
              {result.fatal ? (
                <Skull className="w-6 h-6 shrink-0 text-rose-400 mt-0.5" />
              ) : result.injured ? (
                <ShieldAlert className="w-6 h-6 shrink-0 text-amber-400 mt-0.5" />
              ) : (
                <Sparkles className="w-6 h-6 shrink-0 text-emerald-400 mt-0.5" />
              )}
              <div className="space-y-1.5">
                <p>{result.description}</p>
                {result.cashLost > 0 && !result.fatal && (
                  <p className="text-xs font-bold text-rose-300">
                    Stracona gotówka: -{formatPLN(result.cashLost)}
                  </p>
                )}
                {result.reportCreated && !result.fatal && (
                  <p className="text-xs text-sky-300 font-semibold">
                    💡 Zadzwoń pod 112 w telefonie albo idź na Komendę Policji, aby zgłosić napad.
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className={`w-full rounded-xl px-4 py-2.5 text-sm font-black transition cursor-pointer ${
                result.fatal
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-slate-100 hover:bg-white text-slate-950'
              }`}
            >
              {result.fatal ? 'Zakończ karierę' : 'Zamknij'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
