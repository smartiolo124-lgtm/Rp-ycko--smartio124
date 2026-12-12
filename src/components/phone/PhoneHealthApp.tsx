import React, { useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  HeartPulse,
  Home,
  Pill,
  ShieldAlert,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { addDaysISO, formatDatePL, formatPLN } from '../../game/catalog';
import {
  bookClinicAppointment,
  CLINIC_AVAILABLE_HOURS,
  CLINIC_DOCTORS,
  getHealthAndWelfareState,
  getMedicationById,
  getMedicationDosesUsedToday,
  getShelterDailyCapacity,
  isPlayerHomelessForWelfare,
  MEDICATION_CATEGORIES,
  SpecialistType,
} from '../../game/healthWelfare';
import { getPlayerBackpack } from '../../game/engine';
import { SaveGame } from '../../game/types';

interface PhoneHealthAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
}

type HealthTabId = 'visits' | 'rx' | 'status' | 'welfare';

const SPECIALIST_ORDER: SpecialistType[] = ['gp', 'psychologist', 'psychiatrist'];

export const PhoneHealthApp: React.FC<PhoneHealthAppProps> = ({ save, onUpdateSave }) => {
  const [tab, setTab] = useState<HealthTabId>('visits');
  const [specialistType, setSpecialistType] = useState<SpecialistType>('gp');
  const [selectedDate, setSelectedDate] = useState<string>(save.currentDate);
  const [selectedHour, setSelectedHour] = useState<string>(CLINIC_AVAILABLE_HOURS[1]);
  const [paymentMethod, setPaymentMethod] = useState<'bank' | 'cash'>('bank');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const hw = useMemo(() => getHealthAndWelfareState(save), [save]);
  const shelterCap = useMemo(() => getShelterDailyCapacity(save), [save]);
  const isHomeless = useMemo(() => isPlayerHomelessForWelfare(save), [save]);

  const bankBalance = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBalance = typeof save.cashBalance === 'number' ? save.cashBalance : 0;

  const quickDateOptions = useMemo(
    () => [
      { value: save.currentDate, label: 'Dzisiaj' },
      { value: addDaysISO(save.currentDate, 1), label: 'Jutro' },
      { value: addDaysISO(save.currentDate, 2), label: '+2 dni' },
      { value: addDaysISO(save.currentDate, 3), label: '+3 dni' },
    ],
    [save.currentDate]
  );

  const effectiveDate = selectedDate >= save.currentDate ? selectedDate : save.currentDate;
  const selectedDoctor = CLINIC_DOCTORS[specialistType];

  const activeRxList = useMemo(
    () => hw.prescriptions.filter((r) => r.status === 'active' && r.expiresDate >= save.currentDate),
    [hw.prescriptions, save.currentDate]
  );

  const scheduledVisitsCount = useMemo(
    () => hw.appointments.filter((a) => a.status === 'scheduled').length,
    [hw.appointments]
  );

  const backpackMeds = useMemo(() => {
    return getPlayerBackpack(save)
      .map((stack) => {
        const med = getMedicationById(stack.itemId);
        if (!med) return null;
        return { stack, med, dosesToday: getMedicationDosesUsedToday(save, med.id) };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  }, [save]);

  const usedDosesTodayList = useMemo(() => {
    if (hw.dailyMedicationDoses.date !== save.currentDate) return [];
    return Object.entries(hw.dailyMedicationDoses.counts)
      .filter(([, count]) => count > 0)
      .map(([medId, count]) => ({
        medId,
        count,
        med: getMedicationById(medId),
      }))
      .filter((x) => Boolean(x.med));
  }, [hw.dailyMedicationDoses, save.currentDate]);

  const handleBookOnline = () => {
    const res = bookClinicAppointment(save, {
      specialistType,
      date: effectiveDate,
      hour: selectedHour,
      source: 'phone',
      paymentMethod,
    });
    if (res.error) {
      setFeedback({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({
      ok: true,
      text:
        res.message ||
        `Zarezerwowano wizytę: ${selectedDoctor.specialistLabel} (${effectiveDate}, ${selectedHour}).`,
    });
  };

  return (
    <div className="h-full flex flex-col bg-[#F1F5F9] dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-700 to-emerald-700 px-3.5 py-2.5 text-white shrink-0 border-b border-emerald-500/30">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 shrink-0">
              <HeartPulse className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs font-extrabold tracking-tight truncate">Zdrowie i pomoc</h2>
              <p className="text-[10px] text-emerald-100 truncate">
                Przychodnia · e-Recepty · MOPS · Schronisko
              </p>
            </div>
          </div>
          <span className="rounded-lg bg-white/15 px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums shrink-0">
            {hw.activeSymptoms.length > 0 ? `${hw.activeSymptoms.length} obj.` : 'Zdrowy'}
          </span>
        </div>

        {/* Sub-navigation */}
        <div className="mt-2.5 grid grid-cols-4 gap-1">
          {[
            { id: 'visits' as const, label: `Wizyty (${scheduledVisitsCount})` },
            { id: 'rx' as const, label: `Recepty (${activeRxList.length})` },
            { id: 'status' as const, label: 'Zdrowie' },
            { id: 'welfare' as const, label: 'MOPS' },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setFeedback(null);
                }}
                className={`rounded-lg px-1.5 py-1.5 text-[10px] font-bold transition-colors cursor-pointer truncate ${
                  active
                    ? 'bg-white text-teal-800 shadow-xs'
                    : 'bg-white/10 text-emerald-50 hover:bg-white/20'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {feedback && (
          <div
            className={`rounded-xl border px-3 py-2 text-[11px] font-medium flex items-start gap-2 ${
              feedback.ok
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700/70 dark:bg-emerald-950/60 dark:text-emerald-200'
                : 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-700/70 dark:bg-rose-950/60 dark:text-rose-200'
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            )}
            <span className="leading-snug">{feedback.text}</span>
          </div>
        )}

        {/* TAB 1: WIZYTY ONLINE */}
        {tab === 'visits' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold flex items-center gap-1.5 text-slate-900 dark:text-white">
                  <Stethoscope className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  Umów wizytę prywatną online
                </h3>
                <span className="font-mono text-[11px] font-bold text-teal-700 dark:text-teal-300 tabular-nums">
                  {formatPLN(selectedDoctor.visitPrice)}
                </span>
              </div>

              {/* Specialist selector */}
              <div className="space-y-1.5">
                {SPECIALIST_ORDER.map((sp) => {
                  const doc = CLINIC_DOCTORS[sp];
                  const active = specialistType === sp;
                  return (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSpecialistType(sp)}
                      className={`w-full text-left rounded-xl border p-2.5 transition-colors cursor-pointer ${
                        active
                          ? 'border-teal-600 bg-teal-50/70 dark:border-teal-500 dark:bg-teal-950/40'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-900 dark:text-white">
                          {doc.specialistLabel}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatPLN(doc.visitPrice)}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-600 dark:text-slate-300 mt-0.5">
                        {doc.doctorName} · {doc.roomLabel}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {doc.canIssueRx
                          ? 'Wystawia e-Recepty i prowadzi konsultacje'
                          : 'Konsultacje psychologiczne i psychoterapia (bez recept)'}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Date selector */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300">
                  Data wizyty
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {quickDateOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSelectedDate(opt.value)}
                      className={`rounded-lg border py-1.5 text-[10px] font-bold cursor-pointer transition-colors ${
                        effectiveDate === opt.value
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <input
                  type="date"
                  min={save.currentDate}
                  value={effectiveDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-slate-900 dark:text-white"
                />
              </div>

              {/* Hour selector */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300">
                  Godzina przyjęcia
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {CLINIC_AVAILABLE_HOURS.map((hr) => (
                    <button
                      key={hr}
                      type="button"
                      onClick={() => setSelectedHour(hr)}
                      className={`rounded-lg border py-1.5 font-mono text-[10px] font-bold tabular-nums cursor-pointer transition-colors ${
                        selectedHour === hr
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {hr}
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment method */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('bank')}
                  className={`rounded-lg border px-2 py-1.5 text-[10px] font-bold cursor-pointer transition-colors ${
                    paymentMethod === 'bank'
                      ? 'border-teal-600 bg-teal-600/15 text-teal-800 dark:text-teal-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Konto ({formatPLN(bankBalance)})
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={`rounded-lg border px-2 py-1.5 text-[10px] font-bold cursor-pointer transition-colors ${
                    paymentMethod === 'cash'
                      ? 'border-teal-600 bg-teal-600/15 text-teal-800 dark:text-teal-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Gotówka ({formatPLN(cashBalance)})
                </button>
              </div>

              <button
                type="button"
                onClick={handleBookOnline}
                className="w-full min-h-[38px] rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer transition-colors shadow-xs"
              >
                Potwierdź rezerwację ({formatPLN(selectedDoctor.visitPrice)})
              </button>
            </div>

            {/* Appointments List */}
            <div className="space-y-2">
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-0.5">
                Twoje rezerwacje w Przychodni ({hw.appointments.length})
              </h4>
              {hw.appointments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
                  Brak umówionych wizyt. Po rezerwacji wejdź do gabinetu w Przychodni Miejskiej.
                </div>
              ) : (
                hw.appointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                        {appt.specialistLabel} · {appt.doctorName}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase shrink-0 ${
                          appt.status === 'scheduled'
                            ? 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300'
                            : appt.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                              : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {appt.status === 'scheduled'
                          ? 'Zaplanowana'
                          : appt.status === 'completed'
                            ? 'Odbyta'
                            : 'Nieobecność'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                        {formatDatePL(appt.date)} · {appt.hour}
                      </span>
                      <span>
                        {appt.source === 'phone' ? 'Online' : 'Recepcja'} · {formatPLN(appt.price)}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">{appt.roomLabel}</p>
                    {appt.summaryNote && (
                      <p className="text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg px-2 py-1">
                        {appt.summaryNote}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 2: e-RECEPTY */}
        {tab === 'rx' && (
          <div className="space-y-2.5">
            <div className="rounded-xl border border-teal-200 dark:border-teal-800/60 bg-teal-50/80 dark:bg-teal-950/35 p-2.5 text-[11px] text-teal-900 dark:text-teal-200">
              Ważne e-Recepty zrealizujesz osobiście w budynku <strong>Apteka Miejska „Zdrowie 24h”</strong> w Mieście Głównym.
            </div>

            {hw.prescriptions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-5 text-center space-y-1.5">
                <FileText className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Brak wystawionych e-Recept
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Skonsultuj się z lekarzem rodzinnym lub psychiatrą w Przychodni, aby otrzymać receptę na silniejsze leki.
                </p>
              </div>
            ) : (
              hw.prescriptions.map((rx) => {
                const isActive = rx.status === 'active' && rx.expiresDate >= save.currentDate;
                return (
                  <div
                    key={rx.id}
                    className={`rounded-xl border p-3 space-y-1.5 ${
                      isActive
                        ? 'border-emerald-300 bg-white dark:border-emerald-700/60 dark:bg-slate-900'
                        : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/60 opacity-80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight">
                          {rx.medicationName}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {rx.categoryLabel} · {rx.doctorName}
                        </p>
                      </div>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase shrink-0 ${
                          isActive
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                            : rx.status === 'used'
                              ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300'
                        }`}
                      >
                        {isActive ? 'Aktywna' : rx.status === 'used' ? 'Zrealizowana' : 'Wygasła'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      <span>
                        Pozostało: <strong>{rx.refillsRemaining}/{rx.maxRefills}</strong> op.
                      </span>
                      <span>Ważna do: {formatDatePL(rx.expiresDate)}</span>
                    </div>
                    {rx.clinicalNote && (
                      <p className="text-[10px] text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-950 rounded-lg px-2 py-1">
                        {rx.clinicalNote}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: ZDROWIE, OBJAWY I DAWKI */}
        {tab === 'status' && (
          <div className="space-y-3">
            {/* Core metrics */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5">
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">
                  Stres / Lęk
                </p>
                <p className="font-mono text-xs font-extrabold tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {Math.round(save.stress)}% / {Math.round(save.anxietyLevel ?? 0)}%
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5">
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">
                  Energia / Wypocz.
                </p>
                <p className="font-mono text-xs font-extrabold tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {Math.round(save.energy)}% / {Math.round(save.restLevel ?? 92)}%
                </p>
              </div>
            </div>

            {/* Active symptoms */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
              <h4 className="text-xs font-extrabold flex items-center gap-1.5 text-slate-900 dark:text-white">
                <Activity className="w-3.5 h-3.5 text-rose-500" />
                Aktualne objawy ({hw.activeSymptoms.length})
              </h4>
              {hw.activeSymptoms.length === 0 ? (
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                  Brak aktywnych dolegliwości — Twój stan fizyczny jest stabilny.
                </p>
              ) : (
                <div className="space-y-2">
                  {hw.activeSymptoms.map((sym) => {
                    const meta = MEDICATION_CATEGORIES.find((c) => c.symptomId === sym.id);
                    return (
                      <div key={sym.id} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {meta?.icon || '🩺'} {sym.label}
                          </span>
                          <span className="font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                            {Math.round(sym.severity)}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-rose-500 rounded-full"
                            style={{ width: `${Math.min(100, Math.round(sym.severity))}%` }}
                          />
                        </div>
                        {meta && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            Zalecana kategoria w Aptece: <strong>{meta.label}</strong>
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Active daily effects */}
            {hw.activeMedicationEffects.length > 0 && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/60 dark:bg-emerald-950/30 p-3 space-y-1.5">
                <h4 className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
                  Działające leki dzisiaj
                </h4>
                {hw.activeMedicationEffects.map((eff) => (
                  <div
                    key={eff.medicationId}
                    className="flex items-center justify-between gap-2 text-[11px] text-emerald-800 dark:text-emerald-200"
                  >
                    <span className="font-semibold truncate">{eff.medicationName}</span>
                    <span className="text-[10px] opacity-85 shrink-0">{eff.effectLabel}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Backpack meds & daily dose limits */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
              <h4 className="text-xs font-extrabold flex items-center gap-1.5 text-slate-900 dark:text-white">
                <Pill className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                Leki w plecaku i limity dobowe
              </h4>
              {backpackMeds.length === 0 && usedDosesTodayList.length === 0 ? (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Brak leków w plecaku. Możesz je zażywać z poziomu Ekwipunku (🎒).
                </p>
              ) : (
                <div className="space-y-1.5">
                  {backpackMeds.map(({ stack, med, dosesToday }) => (
                    <div
                      key={med.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white truncate">
                          {med.icon} {med.name} (×{stack.quantity})
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {med.effectSummary}
                        </p>
                      </div>
                      <span className="font-mono text-[10px] font-bold tabular-nums shrink-0 text-teal-700 dark:text-teal-300">
                        {dosesToday}/{med.dailyDoseLimit} dziś
                      </span>
                    </div>
                  ))}
                  {usedDosesTodayList
                    .filter((u) => !backpackMeds.some((b) => b.med.id === u.medId))
                    .map(({ medId, count, med }) => (
                      <div
                        key={medId}
                        className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-[11px]"
                      >
                        <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                          {med?.icon} {med?.name} (zużyte)
                        </span>
                        <span className="font-mono text-[10px] font-bold tabular-nums shrink-0 text-slate-600 dark:text-slate-400">
                          {count}/{med?.dailyDoseLimit ?? '?'} dziś
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: MOPS & SCHRONISKO */}
        {tab === 'welfare' && (
          <div className="space-y-3">
            {/* Shelter Status Card */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-extrabold flex items-center gap-1.5 text-slate-900 dark:text-white">
                  <Home className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  Schronisko „Przystań” dziś
                </h4>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                    shelterCap.playerHasBedToday
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                      : shelterCap.isFullForPlayer
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300'
                        : 'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300'
                  }`}
                >
                  {shelterCap.occupiedBeds}/{shelterCap.totalBeds} łóżek
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                {shelterCap.playerHasBedToday
                  ? 'Masz dziś przydzielone łóżko, ciepły posiłek, prysznic i pralnię.'
                  : shelterCap.isFullForPlayer
                    ? `Brak wolnych miejsc. Placówka zastępcza: ${shelterCap.backupFacilityName} (${shelterCap.backupFacilityAddress}).`
                    : `Wolne miejsca noclegowe: ${shelterCap.freeBeds}. Zgłoś się na miejscu przy ul. Dworcowej.`}
              </p>
              <div className="grid grid-cols-3 gap-1.5 text-[10px] font-semibold text-center">
                <div className="rounded-lg bg-slate-100 dark:bg-slate-950 py-1 px-1.5">
                  Posiłek: {hw.shelter.lastMealDate === save.currentDate ? 'Wydany' : 'Dostępny'}
                </div>
                <div className="rounded-lg bg-slate-100 dark:bg-slate-950 py-1 px-1.5">
                  Prysznic: {hw.shelter.lastShowerDate === save.currentDate ? 'Użyty' : 'Dostępny'}
                </div>
                <div className="rounded-lg bg-slate-100 dark:bg-slate-950 py-1 px-1.5">
                  Pralnia: {hw.shelter.lastLaundryDate === save.currentDate ? 'Użyta' : 'Dostępna'}
                </div>
              </div>
            </div>

            {/* MOPS Status Card */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-extrabold flex items-center gap-1.5 text-slate-900 dark:text-white">
                  <Building2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  Kartoteka MOPS
                </h4>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    isHomeless
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {isHomeless ? 'Kryzys bezdomności' : 'Stały adres'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div className="rounded-lg bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5">
                  <span className="text-slate-500 dark:text-slate-400 block">Rejestr bezdomności</span>
                  <strong className="text-slate-900 dark:text-white">
                    {hw.mops.homelessnessRegistered ? 'Aktywny' : 'Nie zgłoszono'}
                  </strong>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5">
                  <span className="text-slate-500 dark:text-slate-400 block">Skierowanie do schroniska</span>
                  <strong className="text-slate-900 dark:text-white font-mono tabular-nums">
                    {hw.mops.shelterReferralUntilDate &&
                    hw.mops.shelterReferralUntilDate >= save.currentDate
                      ? `Do ${formatDatePL(hw.mops.shelterReferralUntilDate)}`
                      : 'Brak'}
                  </strong>
                </div>
              </div>
              {hw.mops.totalFinancialAidReceived > 0 && (
                <p className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  Łączna pomoc finansowa MOPS: {formatPLN(hw.mops.totalFinancialAidReceived)}
                </p>
              )}
            </div>

            {/* MOPS Cases History */}
            <div className="space-y-2">
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 px-0.5">
                <ClipboardList className="w-3.5 h-3.5" />
                Historia spraw MOPS ({hw.mops.casesHistory.length})
              </h4>
              {hw.mops.casesHistory.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center space-y-1">
                  <ShieldAlert className="w-5 h-5 text-slate-400 mx-auto" />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Brak złożonych wniosków. Odwiedź budynek MOPS w Mieście Głównym, aby załatwić sprawę.
                  </p>
                </div>
              ) : (
                hw.mops.casesHistory.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        {item.caseNumber} · {formatDatePL(item.date)}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                          item.decision === 'Przyznano' || item.decision === 'Zarejestrowano'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300'
                        }`}
                      >
                        {item.decision}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-snug">
                      {item.summary}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
