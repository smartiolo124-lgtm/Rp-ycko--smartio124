import React from 'react';
import { AlertTriangle, HeartHandshake, ShieldAlert, Wrench } from 'lucide-react';
import { CriticalSituationOutcome } from '../game/trafficOffenses';

interface CollisionConsequenceModalProps {
  carLabel: string;
  locationLabel: string;
  outcome: CriticalSituationOutcome;
  onChoose: (choice: 'stay_and_help' | 'flee_scene' | 'ignore_aid') => void;
}

export const CollisionConsequenceModal: React.FC<CollisionConsequenceModalProps> = ({
  carLabel,
  locationLabel,
  outcome,
  onChoose,
}) => {
  const isPedestrianOrSerious =
    outcome.crashTarget === 'pedestrian' || outcome.crashTarget === 'serious_accident';

  return (
    <div className="fixed inset-0 z-[76] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-lg rounded-2xl border border-rose-500/50 bg-[#0b1120] text-slate-100 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-5 py-3.5 bg-rose-950/60 border-b border-rose-500/30">
          <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
              Zdarzenie drogowe · {locationLabel}
            </div>
            <h3 className="text-base font-extrabold text-white">{outcome.title}</h3>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-200 leading-relaxed">{outcome.description}</p>

          <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-center font-mono text-xs tabular-nums">
            <div>
              <span className="block text-[10px] text-slate-400">Pojazd</span>
              <strong className="text-slate-100 truncate block">{carLabel}</strong>
            </div>
            <div>
              <span className="block text-[10px] text-slate-400">Stan tech.</span>
              <strong className="text-rose-400">-{outcome.techDamagePct}%</strong>
            </div>
            <div>
              <span className="block text-[10px] text-slate-400">Zużycie opon</span>
              <strong className="text-amber-300">-{outcome.tireDamagePct}%</strong>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-300">
              Jak reagujesz bezpośrednio po zdarzeniu?
            </div>

            <button
              type="button"
              onClick={() => onChoose('stay_and_help')}
              className="min-h-[48px] w-full text-left rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 px-4 py-3 transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-emerald-200 flex items-center gap-2">
                  <HeartHandshake className="w-4 h-4 shrink-0" />
                  {isPedestrianOrSerious
                    ? 'Zatrzymaj się, udziel pomocy i wezwij służby'
                    : 'Zatrzymaj się i spisz oświadczenie / poczekaj na patrol'}
                </span>
                <span className="text-[11px] text-emerald-300">Zgodnie z prawem</span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Unikniesz dodatkowego mandatu do 5 000 zł i +15 pkt za ucieczkę z miejsca zdarzenia.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onChoose('flee_scene')}
              className="min-h-[48px] w-full text-left rounded-xl border border-rose-500/45 bg-rose-500/10 hover:bg-rose-500/20 px-4 py-3 transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-rose-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {outcome.crashTarget === 'parked_car'
                    ? 'Odjedź szybko zanim właściciel wróci'
                    : 'Wciśnij gaz i ucieknij z miejsca kolizji'}
                </span>
                <span className="text-[11px] font-mono text-rose-300">
                  {outcome.crashTarget === 'parked_car' ? '2 000 zł / 12 pkt' : '5 000 zł / 15 pkt'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Jeśli patrol lub monitoring namierzy tablice rejestracyjne, dojdą ciężkie zarzuty.
              </p>
            </button>

            {isPedestrianOrSerious && (
              <button
                type="button"
                onClick={() => onChoose('ignore_aid')}
                className="min-h-[48px] w-full text-left rounded-xl border border-amber-500/45 bg-amber-500/10 hover:bg-amber-500/20 px-4 py-3 transition cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-amber-200 flex items-center gap-2">
                    <Wrench className="w-4 h-4 shrink-0" />
                    Zignoruj obowiązek udzielenia pomocy poszkodowanemu
                  </span>
                  <span className="text-[11px] font-mono text-amber-300">5 000 zł + pościg</span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Brak reakcji na rannego to osobne, bardzo surowe wykroczenie / przestępstwo.
                </p>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
