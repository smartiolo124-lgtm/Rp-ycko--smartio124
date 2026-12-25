import React, { useEffect, useState } from 'react';
import { Banknote, Calendar, Clock, Handshake, Receipt, RotateCcw } from 'lucide-react';
import { formatPLN } from '../game/catalog';
import { calculateJobPayroll } from '../game/engine';
import {
  calculateMonthlyWorkExpenses,
  calculateOvertimePreview,
  getActiveOvertimeAgreement,
  negotiateOvertimeWithEmployer,
} from '../game/jobHiringAndExpenses';
import { JobOffer, SaveGame } from '../game/types';

interface EmployerOvertimePanelProps {
  save: SaveGame;
  job: JobOffer;
  onUpdateSave: (next: SaveGame) => void;
  onNotice: (notice: { type: 'ok' | 'err'; text: string }) => void;
}

export const EmployerOvertimePanel: React.FC<EmployerOvertimePanelProps> = ({
  save,
  job,
  onUpdateSave,
  onNotice,
}) => {
  const activeAgreement = getActiveOvertimeAgreement(save, job.id);
  const [extraHours, setExtraHours] = useState<number>(activeAgreement.extraHoursPerShift);
  const [workSat, setWorkSat] = useState<boolean>(activeAgreement.workSaturday);
  const [workSun, setWorkSun] = useState<boolean>(activeAgreement.workSunday);

  useEffect(() => {
    const ag = getActiveOvertimeAgreement(save, job.id);
    setExtraHours(ag.extraHoursPerShift);
    setWorkSat(ag.workSaturday);
    setWorkSun(ag.workSunday);
  }, [job.id, save.overtimeAgreement]);

  const payroll = calculateJobPayroll(save, job);
  const preview = calculateOvertimePreview(job, payroll.netPay, {
    extraHoursPerShift: extraHours,
    workSaturday: workSat,
    workSunday: workSun,
  });
  const expenses = calculateMonthlyWorkExpenses(save, job, {
    commuteMode: save.workCommuteMode ?? 'walk',
  });

  const shiftOptions = [
    { extra: 0, label: `Standard (${job.shiftHours}h)` },
    { extra: 2, label: `${job.shiftHours + 2}h (+2h)` },
    { extra: 4, label: `${job.shiftHours + 4}h (+4h)` },
    { extra: 6, label: `${job.shiftHours + 6}h (+6h)` },
  ];

  const satAlreadyInSchedule = job.workDays.includes(6);
  const sunAlreadyInSchedule = job.workDays.includes(0);

  const hasUncommittedChanges =
    extraHours !== activeAgreement.extraHoursPerShift ||
    workSat !== activeAgreement.workSaturday ||
    workSun !== activeAgreement.workSunday;

  const isAgreementActive =
    activeAgreement.extraHoursPerShift > 0 ||
    activeAgreement.workSaturday ||
    activeAgreement.workSunday;

  const handleSaveAgreement = () => {
    const res = negotiateOvertimeWithEmployer(save, job, payroll.netPay, {
      extraHoursPerShift: extraHours,
      workSaturday: workSat,
      workSunday: workSun,
    });
    if (res.ok) {
      onUpdateSave(res.nextState);
    }
    onNotice({ type: res.ok ? 'ok' : 'err', text: res.message });
  };

  const handleResetStandard = () => {
    setExtraHours(0);
    setWorkSat(false);
    setWorkSun(false);
    const res = negotiateOvertimeWithEmployer(save, job, payroll.netPay, {
      extraHoursPerShift: 0,
      workSaturday: false,
      workSunday: false,
    });
    onUpdateSave(res.nextState);
    onNotice({ type: 'ok', text: res.message });
  };

  return (
    <section className="rounded-xl border border-amber-300/70 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/25 p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Handshake className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Dogadaj się z pracodawcą — nadgodziny (10h / 12h+) i weekendy „pod stołem”
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Możesz ustalić z szefem dłuższe zmiany (powyżej 10 godz.) oraz pracę w soboty i niedziele.
            Godziny ponad normę niezgodne z umową pracodawca wypłaca <strong>gotówką „pod stołem”</strong> prosto do portfela.
          </p>
        </div>
        {isAgreementActive && (
          <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/60 bg-amber-500/20 px-2 py-1 text-[11px] font-bold text-amber-900 dark:text-amber-200 whitespace-nowrap">
            <Banknote className="w-3.5 h-3.5" />
            Aktywna umowa „pod stołem”
          </span>
        )}
      </div>

      {/* Shift length buttons + weekend toggles */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            Długość zmiany
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {shiftOptions.map((opt) => {
              const active = extraHours === opt.extra;
              return (
                <button
                  key={opt.extra}
                  type="button"
                  onClick={() => setExtraHours(opt.extra)}
                  className={`rounded-lg border px-2 py-2 text-[11px] font-bold transition-colors cursor-pointer ${
                    active
                      ? 'border-amber-500 bg-amber-500 text-slate-950 shadow-sm'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-amber-400'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-amber-500" />
            Praca w weekendy (nadgodziny gotówkowe)
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={satAlreadyInSchedule}
              onClick={() => setWorkSat((v) => !v)}
              className={`rounded-lg border px-2.5 py-2 text-[11px] font-bold transition-colors ${
                satAlreadyInSchedule
                  ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/50 text-slate-400 cursor-not-allowed'
                  : workSat
                    ? 'border-emerald-500 bg-emerald-600 text-white cursor-pointer'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-emerald-400 cursor-pointer'
              }`}
            >
              {satAlreadyInSchedule ? 'Sobota (w grafiku)' : workSat ? '✅ Soboty (+gotówka)' : 'Dodaj soboty'}
            </button>
            <button
              type="button"
              disabled={sunAlreadyInSchedule}
              onClick={() => setWorkSun((v) => !v)}
              className={`rounded-lg border px-2.5 py-2 text-[11px] font-bold transition-colors ${
                sunAlreadyInSchedule
                  ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/50 text-slate-400 cursor-not-allowed'
                  : workSun
                    ? 'border-emerald-500 bg-emerald-600 text-white cursor-pointer'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-emerald-400 cursor-pointer'
              }`}
            >
              {sunAlreadyInSchedule ? 'Niedziela (w grafiku)' : workSun ? '✅ Niedziele (+gotówka)' : 'Dodaj niedziele'}
            </button>
          </div>
        </div>
      </div>

      {/* Live Financial & Expense Breakdown */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 p-3 space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Oficjalna wypłata netto (mies.)</span>
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              +{formatPLN(payroll.netPay)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-amber-800 dark:text-amber-300 font-semibold">
              💵 „Pod stołem” (nadgodziny / weekendy)
            </span>
            <span className="font-mono font-black text-amber-700 dark:text-amber-300 tabular-nums">
              +{formatPLN(preview.underTableCashMonthlyPln)} gotówką
            </span>
          </div>
          <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
            <span>Koszt zmęczenia za nadgodziny</span>
            <span className="font-mono tabular-nums">
              Energia -{preview.extraEnergyCost}% · Stres +{preview.extraStressGain}
            </span>
          </div>
          {preview.warningLabel && (
            <p className="text-[10.5px] font-medium text-amber-800 dark:text-amber-200/90 leading-snug pt-0.5">
              {preview.warningLabel}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 p-3 space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-100 dark:border-slate-800">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
              <Receipt className="w-3.5 h-3.5 text-rose-500" />
              Szac. drobne wydatki w miesiącu
            </span>
            <span className="font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
              -{formatPLN(expenses.totalPln)}
            </span>
          </div>
          <div className="space-y-1">
            {expenses.items.map((it) => (
              <div key={it.id} className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                <span className="truncate">
                  {it.icon} {it.label}
                </span>
                <span className="font-mono tabular-nums shrink-0 ml-2">-{formatPLN(it.amountPln)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleSaveAgreement}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs font-black text-slate-950 shadow cursor-pointer transition-colors"
        >
          <Handshake className="w-3.5 h-3.5" />
          {hasUncommittedChanges ? 'Zatwierdź nowe warunki z szefem' : 'Ustal / odśwież warunki z szefem'}
        </button>
        {isAgreementActive && (
          <button
            type="button"
            onClick={handleResetStandard}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Wróć do standardu
          </button>
        )}
      </div>
    </section>
  );
};
