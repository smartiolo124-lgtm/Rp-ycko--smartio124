import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Ambulance,
  HeartPulse,
  Hospital,
  Syringe,
  Users,
  Wind,
} from 'lucide-react';
import { SaveGame } from '../game/types';
import {
  administerNaloxone,
  advanceEmergencyRescue,
  callEmergencyAmbulance,
  ensurePsychoactiveState,
  treatInHospitalAndRecover,
  triggerBystanderIntervention,
} from '../game/psychoactiveEngine';

interface OverdoseEmergencyModalProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
}

export const OverdoseEmergencyModal: React.FC<OverdoseEmergencyModalProps> = ({
  save,
  onUpdateSave,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const p = ensurePsychoactiveState(save);
  const od = p.activeOverdose;
  const stay = p.activeHospitalStay;

  if (!od && !stay) return null;

  if (od) {
    const riskBand =
      od.survivalChancePct >= 68
        ? 'Umiarkowane szanse przeżycia (wymagana szybka pomoc)'
        : od.survivalChancePct >= 45
          ? 'Poważne zagrożenie życia — wynik niepewny'
          : 'SKRAJNE ZAGROŻENIE ŻYCIA — bardzo wysokie ryzyko zgonu';

    return (
      <div
        className="fixed inset-0 z-[1500] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm"
        role="alertdialog"
        aria-modal="true"
        aria-label="Krytyczne przedawkowanie"
      >
        <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-rose-500/80 bg-white text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-slate-100">
          <div className="flex items-center gap-3 border-b border-rose-500/40 bg-rose-600 px-4 py-3 text-white">
            <AlertTriangle className="h-6 w-6 shrink-0" />
            <div>
              <h2 className="text-base font-black tracking-tight">
                {od.severity === 'krytyczne' ? 'STAN KRYTYCZNY — ZATRUCIE / PRZEDAWKOWANIE' : 'OSTRE PRZEDAWKOWANIE'}
              </h2>
              <p className="text-xs opacity-90">{od.causeSummary}</p>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs sm:text-sm">
            {/* Live crisis vitals */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-rose-300 bg-rose-50 p-2.5 text-center dark:border-rose-800 dark:bg-rose-950/40">
                <Wind className="mx-auto h-4 w-4 text-rose-600 dark:text-rose-300" />
                <div className="mt-1 font-mono text-base font-black">{od.respirationPct}%</div>
                <div className="text-[10px] opacity-80">Oddech</div>
              </div>
              <div className="rounded-xl border border-rose-300 bg-rose-50 p-2.5 text-center dark:border-rose-800 dark:bg-rose-950/40">
                <HeartPulse className="mx-auto h-4 w-4 text-rose-600 dark:text-rose-300" />
                <div className="mt-1 font-mono text-base font-black">{od.heartRateBpm} bpm</div>
                <div className="text-[10px] opacity-80">Tętno</div>
              </div>
              <div className="rounded-xl border border-rose-300 bg-rose-50 p-2.5 text-center dark:border-rose-800 dark:bg-rose-950/40">
                <Activity className="mx-auto h-4 w-4 text-rose-600 dark:text-rose-300" />
                <div className="mt-1 font-mono text-base font-black">{od.consciousnessPct}%</div>
                <div className="text-[10px] opacity-80">Świadomość</div>
              </div>
            </div>

            <div className="rounded-xl border border-amber-400/70 bg-amber-50 p-2.5 text-xs font-semibold text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
              {riskBand}. Przeżycie nie jest gwarantowane.
            </div>

            {/* Symptoms */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/50">
              <div className="mb-1 font-bold">Objawy:</div>
              <ul className="space-y-0.5 text-rose-700 dark:text-rose-300">
                {od.symptoms.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
                {od.seizures && <li>• Drgawki i utrata kontroli nad ciałem</li>}
              </ul>
            </div>

            {/* Diagnostics (if reached hospital) */}
            {od.diagnosticsResults.length > 0 && (
              <div className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700">
                <div className="mb-1 font-bold">Wyniki diagnostyki szpitalnej:</div>
                <ul className="space-y-0.5 text-slate-600 dark:text-slate-300">
                  {od.diagnosticsResults.map((d, i) => (
                    <li key={i}>• {d}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Action log */}
            <div className="max-h-32 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[11px] dark:border-slate-700 dark:bg-slate-950/60">
              {od.logMessages.map((msg, i) => (
                <div key={i} className="mb-0.5">
                  {msg}
                </div>
              ))}
            </div>

            {feedback && (
              <div className="rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-xs font-semibold dark:border-slate-600 dark:bg-slate-800">
                {feedback}
              </div>
            )}

            {/* Action buttons */}
            <div className="grid gap-2 sm:grid-cols-2">
              {!od.naloxoneAdministered && (
                <button
                  type="button"
                  disabled={(p.naloxoneCount || 0) <= 0}
                  onClick={() => {
                    const res = administerNaloxone(save);
                    onUpdateSave(res.nextState);
                    setFeedback(res.message);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/60 bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Syringe className="h-4 w-4" />
                  Podaj Nalokson ({p.naloxoneCount || 0} szt.)
                </button>
              )}

              {!od.bystanderAttempted && od.stage === 'crisis' && (
                <button
                  type="button"
                  onClick={() => {
                    const res = triggerBystanderIntervention(save);
                    onUpdateSave(res.nextState);
                    setFeedback(res.message);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-900 hover:bg-slate-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                >
                  <Users className="h-4 w-4" />
                  Czekaj na reakcję świadków
                </button>
              )}

              {!od.ambulanceCalled && (
                <button
                  type="button"
                  onClick={() => {
                    const res = callEmergencyAmbulance(save);
                    onUpdateSave(res.nextState);
                    setFeedback(res.message);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-rose-700 sm:col-span-2"
                >
                  <Ambulance className="h-4 w-4" />
                  Wezwij pogotowie ratunkowe (112)
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const res = advanceEmergencyRescue(save);
                  onUpdateSave(res.nextState);
                  setFeedback(res.message);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-bold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 sm:col-span-2"
              >
                <Hospital className="h-4 w-4" />
                {od.stage === 'diagnostics'
                  ? 'Przeprowadź leczenie szpitalne (test przeżycia)'
                  : od.ambulanceCalled
                    ? 'Przyjazd karetki i przewóz do szpitala'
                    : 'Przeczekaj (ryzyko pogorszenia bez 112)'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Active hospital stay view
  return (
    <div
      className="fixed inset-0 z-[1450] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Hospitalizacja"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
        <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/70">
          <Hospital className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <div>
            <h2 className="text-base font-extrabold">HOSPITALIZACJA — SZPITAL MIEJSKI</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{stay!.reason}</p>
          </div>
        </div>

        <div className="space-y-3 overflow-y-auto p-4 text-xs sm:text-sm">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
            <div className="mb-1 text-xs font-bold">Diagnostyka:</div>
            <ul className="space-y-0.5 text-xs text-slate-600 dark:text-slate-300">
              {stay!.diagnostics.map((d, i) => (
                <li key={i}>• {d}</li>
              ))}
            </ul>
            <div className="mt-2 text-xs font-bold">Leczenie:</div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{stay!.treatmentPlan}</p>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-amber-400/60 bg-amber-50/70 px-3 py-2 text-xs font-semibold text-amber-900 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100">
            <span>Szacowany koszt leczenia: {stay!.billPln.toLocaleString('pl-PL')} zł</span>
            <span>Ryzyko powikłań: {stay!.riskOfPermanentDamagePct}%</span>
          </div>

          {feedback && (
            <div className="rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-xs font-semibold dark:border-slate-600 dark:bg-slate-800">
              {feedback}
            </div>
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                const res = treatInHospitalAndRecover(save, false);
                onUpdateSave(res.nextState);
                setFeedback(res.message);
              }}
              className="rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              Zakończ pełne leczenie i wypis
            </button>
            <button
              type="button"
              onClick={() => {
                const res = treatInHospitalAndRecover(save, true);
                onUpdateSave(res.nextState);
                setFeedback(res.message);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700"
            >
              Wypis na własne żądanie
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
