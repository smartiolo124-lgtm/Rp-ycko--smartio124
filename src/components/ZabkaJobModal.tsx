import React, { useState } from 'react';
import { formatPLN } from '../game/catalog';
import {
  acceptZabkaJobOffer,
  askZabkaBossForRaise,
  askZabkaBossForVacation,
  completeZabkaShift,
  getInteractiveJobsState,
  getZabkaCurrentShiftPay,
  JobPayoutMethod,
  quitZabkaJob,
  recordZabkaRejection,
  requestZabkaSickLeaveL4,
  resolveZabkaCriminalRecordAnswer,
  startZabkaInterview,
  ZABKA_REGULAR_SHIFT_PAY_PLN,
  ZABKA_TRIAL_SHIFT_PAY_PLN,
  ZABKA_TRIAL_SHIFTS_REQUIRED,
  ZabkaInterviewOutcome,
  ZabkaShiftType,
} from '../game/interactiveJobs';
import { SaveGame } from '../game/types';
import { Workplace2DResult } from '../game/workplace2dBlueprints';
import { Workplace2DShiftModal } from './Workplace2DShiftModal';

interface ZabkaJobModalProps {
  storeId: string;
  storeName: string;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
}

export const ZabkaJobModal: React.FC<ZabkaJobModalProps> = ({
  storeId,
  storeName,
  save,
  onUpdateSave,
  onClose,
  onToast,
}) => {
  const jobs = getInteractiveJobsState(save);
  const zabka = jobs.zabka;
  const { isTrial, trialShiftsLeft, shiftPayPln } = getZabkaCurrentShiftPay(zabka);

  const hasConviction = (save.criminalRecordCount ?? 0) > 0;

  // Interview state (when not employed)
  const [interviewOutcome, setInterviewOutcome] = useState<ZabkaInterviewOutcome | null>(null);

  // Employed tabs & controls
  const [activeTab, setActiveTab] = useState<'shift' | 'boss'>('shift');
  const [shiftType, setShiftType] = useState<ZabkaShiftType>('day');
  const [payoutMethod, setPayoutMethod] = useState<JobPayoutMethod>('bank');
  const [playing2DShift, setPlaying2DShift] = useState<boolean>(false);

  // Boss requests state
  const [vacationDays, setVacationDays] = useState<number>(3);
  const [l4Days, setL4Days] = useState<number>(2);
  const [bossReply, setBossReply] = useState<string | null>(null);

  const hasActiveLeave =
    zabka.activeLeaveType !== 'none' &&
    !!zabka.leaveUntilDate &&
    zabka.leaveUntilDate >= save.currentDate;

  const handleAskForJob = () => {
    const outcome = startZabkaInterview(save, storeId, storeName);
    setInterviewOutcome(outcome);
    if (outcome.status === 'rejected') {
      onUpdateSave(recordZabkaRejection(save, storeId));
    }
  };

  const handleCriminalAnswer = (answer: 'honest' | 'hide') => {
    const outcome = resolveZabkaCriminalRecordAnswer(hasConviction, answer);
    setInterviewOutcome(outcome);
    if (outcome.status === 'rejected') {
      onUpdateSave(recordZabkaRejection(save, storeId));
    }
  };

  const handleAcceptOffer = () => {
    const { nextState, message } = acceptZabkaJobOffer(save, storeId, storeName);
    onUpdateSave(nextState);
    onToast('ok', message);
    setInterviewOutcome(null);
  };

  const handleDeclineOffer = () => {
    onToast('ok', `Odmówiłeś oferty pracy w ${storeName}. Zawsze możesz zapytać ponownie.`);
    onClose();
  };

  const handleFinishShift = (result?: Workplace2DResult) => {
    const { nextState, message } = completeZabkaShift(save, {
      storeId,
      storeName,
      shiftType,
      payoutMethod,
      bonusPct: result?.bonusPct ?? 0,
      knowledgeBonus: result?.knowledgeBonus ?? 0,
      stressReliefPct: result?.stressReliefPct ?? 0,
      played2D: result?.played2D ?? false,
    });
    onUpdateSave(nextState);
    onToast('ok', message);
    setPlaying2DShift(false);
  };

  const handleAskRaise = () => {
    const res = askZabkaBossForRaise(save);
    onUpdateSave(res.nextState);
    setBossReply(res.message);
    onToast(res.approved ? 'ok' : 'err', res.message);
  };

  const handleAskVacation = () => {
    const res = askZabkaBossForVacation(save, vacationDays);
    onUpdateSave(res.nextState);
    setBossReply(res.message);
    onToast(res.approved ? 'ok' : 'err', res.message);
  };

  const handleRequestL4 = () => {
    const res = requestZabkaSickLeaveL4(save, l4Days);
    onUpdateSave(res.nextState);
    setBossReply(res.message);
    onToast('ok', res.message);
  };

  const handleQuit = () => {
    const res = quitZabkaJob(save);
    onUpdateSave(res.nextState);
    onToast('ok', res.message);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border-2 border-emerald-500/70 bg-slate-900 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-emerald-400/30 bg-gradient-to-r from-emerald-700 via-emerald-600 to-green-600 px-5 py-3.5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-xl shadow">
              🐸
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight sm:text-lg">
                Praca w Żabce · {storeName}
              </h2>
              <p className="text-xs font-semibold text-emerald-100/90">
                5 dni okresu próbnego ({ZABKA_TRIAL_SHIFT_PAY_PLN} zł) → Pełna stawka{' '}
                {ZABKA_REGULAR_SHIFT_PAY_PLN} zł / zmiana (dzień lub noc)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-black/20 px-3 py-1.5 text-sm font-black text-white hover:bg-black/35"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {!zabka.employed ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-500/35 bg-slate-800/80 p-4">
                <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  🧑‍💼 Kierownik sklepu ({storeName})
                </div>
                <p className="text-sm leading-relaxed text-slate-100">
                  {interviewOutcome
                    ? interviewOutcome.managerLine
                    : '„Cześć! Wpadłeś na zakupy czy może szukasz pracy za kasą? W naszych Żabkach często potrzebujemy ludzi na zmiany dzienne i nocne.”'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-3">
                  <div className="text-[11px] text-slate-400">Okres próbny (5 zmian)</div>
                  <div className="text-base font-black text-amber-300">
                    {ZABKA_TRIAL_SHIFT_PAY_PLN} zł / zmiana
                  </div>
                </div>
                <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-3">
                  <div className="text-[11px] text-slate-400">Po okresie próbnym</div>
                  <div className="text-base font-black text-emerald-300">
                    {ZABKA_REGULAR_SHIFT_PAY_PLN} zł / zmiana
                  </div>
                </div>
                <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-3">
                  <div className="text-[11px] text-slate-400">Grafik i dodatki</div>
                  <div className="text-sm font-black text-slate-100">
                    Dzień / Noc · Podwyżki · L4
                  </div>
                </div>
              </div>

              {!interviewOutcome && (
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleAskForJob}
                    className="flex-1 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:bg-emerald-400"
                  >
                    💼 Zapytaj Kierownika o pracę w tej Żabce
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-bold text-slate-300 hover:bg-slate-700"
                  >
                    Tylko zakupy
                  </button>
                </div>
              )}

              {interviewOutcome?.status === 'ask_criminal_record' && (
                <div className="space-y-2.5 rounded-xl border border-amber-400/40 bg-amber-950/25 p-3.5">
                  <div className="text-xs font-bold text-amber-300">
                    ⚖️ Rzadkie pytanie o karalność ({hasConviction ? 'Masz wpis w kartotece' : 'Czysta kartoteka'})
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleCriminalAnswer('honest')}
                      className="flex-1 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-black text-slate-950 hover:bg-emerald-400"
                    >
                      {hasConviction
                        ? '🗣️ Powiedz szczerze (miałem wyrok, chcę uczciwie pracować)'
                        : '✅ Odpowiedz szczerze (nie byłem karany)'}
                    </button>
                    {hasConviction && (
                      <button
                        type="button"
                        onClick={() => handleCriminalAnswer('hide')}
                        className="flex-1 rounded-xl border border-amber-400/50 bg-amber-500/20 px-4 py-2.5 text-xs font-black text-amber-200 hover:bg-amber-500/30"
                      >
                        🤫 Powiedz, że wszystko masz czyste
                      </button>
                    )}
                  </div>
                </div>
              )}

              {interviewOutcome?.status === 'offer' && (
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleAcceptOffer}
                    className="flex-1 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:bg-emerald-400"
                  >
                    ✅ Przyjmij pracę w Żabce
                  </button>
                  <button
                    type="button"
                    onClick={handleDeclineOffer}
                    className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-5 py-3 text-sm font-bold text-rose-200 hover:bg-rose-500/25"
                  >
                    ❌ Odmów
                  </button>
                </div>
              )}

              {interviewOutcome?.status === 'rejected' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-bold text-slate-200 hover:bg-slate-700"
                  >
                    Rozumiem, sprawdzę inną Żabkę
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Employment Status Banner */}
              <div className="rounded-xl border border-emerald-500/35 bg-slate-800/75 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-emerald-300">
                      {isTrial
                        ? `📋 Okres próbny: ${zabka.trialShiftsCompleted}/${ZABKA_TRIAL_SHIFTS_REQUIRED} zmian (jeszcze ${trialShiftsLeft})`
                        : '⭐ Pełny etat · Pracownik Żabki'}
                    </div>
                    <div className="text-xs text-slate-400">
                      Przepracowano zmian: <strong className="text-slate-100">{zabka.totalShiftsCompleted}</strong> ·
                      Zarobiono łącznie: <strong className="text-emerald-300">{formatPLN(zabka.totalEarnedPln)}</strong>
                    </div>
                  </div>
                  <div className="rounded-xl bg-emerald-500/20 px-3 py-1.5 text-right">
                    <div className="text-[10px] uppercase tracking-wider text-emerald-200">Twoja stawka</div>
                    <div className="text-base font-black text-emerald-300">
                      {formatPLN(shiftPayPln)} / zmiana
                    </div>
                  </div>
                </div>

                {/* Trial progress bar */}
                {isTrial && (
                  <div className="mt-2.5">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-950">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
                        style={{
                          width: `${Math.min(100, (zabka.trialShiftsCompleted / ZABKA_TRIAL_SHIFTS_REQUIRED) * 100)}%`,
                        }}
                      />
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      Po ukończeniu 5 zmian stawka automatycznie rośnie z {ZABKA_TRIAL_SHIFT_PAY_PLN} zł do{' '}
                      <strong className="text-emerald-300">{ZABKA_REGULAR_SHIFT_PAY_PLN} zł</strong>!
                    </div>
                  </div>
                )}

                {hasActiveLeave && (
                  <div className="mt-2.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200">
                    {zabka.activeLeaveType === 'l4'
                      ? `🏥 Aktywne zwolnienie L4 (do ${zabka.leaveUntilDate}) — możesz odpoczywać albo mimo to wejść na zmianę.`
                      : `🏖️ Aktywny urlop wypoczynkowy (do ${zabka.leaveUntilDate}) — możesz odpocząć albo wrócić wcześniej na zmianę.`}
                  </div>
                )}
              </div>

              {/* Navigation Tabs */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('shift')}
                  className={`rounded-xl px-4 py-2.5 text-xs font-black transition ${
                    activeTab === 'shift'
                      ? 'bg-emerald-500 text-slate-950 shadow'
                      : 'border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  🧾 Rozpocznij zmianę (Dzień / Noc)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('boss')}
                  className={`rounded-xl px-4 py-2.5 text-xs font-black transition ${
                    activeTab === 'boss'
                      ? 'bg-emerald-500 text-slate-950 shadow'
                      : 'border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  🧑‍💼 Szef: Podwyżka · Urlop · L4
                </button>
              </div>

              {activeTab === 'shift' ? (
                <div className="space-y-3.5">
                  {/* Day vs Night shift selector */}
                  <div>
                    <div className="mb-1.5 text-xs font-bold text-slate-300">
                      1. Wybierz rodzaj zmiany:
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShiftType('day')}
                        className={`rounded-xl border p-3 text-left transition ${
                          shiftType === 'day'
                            ? 'border-amber-400 bg-amber-400/15 text-amber-100'
                            : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <div className="text-sm font-black">☀️ Zmiana dzienna</div>
                        <div className="text-[11px] text-slate-400">06:00 – 14:00 · mniejsze zmęczenie</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShiftType('night')}
                        className={`rounded-xl border p-3 text-left transition ${
                          shiftType === 'night'
                            ? 'border-indigo-400 bg-indigo-500/20 text-indigo-100'
                            : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <div className="text-sm font-black">🌙 Zmiana nocna</div>
                        <div className="text-[11px] text-slate-400">22:00 – 06:00 · spokojny sklep nocą</div>
                      </button>
                    </div>
                  </div>

                  {/* Payout method */}
                  <div>
                    <div className="mb-1.5 text-xs font-bold text-slate-300">
                      2. Forma wypłaty po skończonej zmianie:
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setPayoutMethod('bank')}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          payoutMethod === 'bank'
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                            : 'border-slate-700 bg-slate-800/60 text-slate-300'
                        }`}
                      >
                        🏦 Przelew na konto (mBank)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPayoutMethod('cash')}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          payoutMethod === 'cash'
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-slate-700 bg-slate-800/60 text-slate-300'
                        }`}
                      >
                        💵 Gotówka z kasy do ręki
                      </button>
                    </div>
                  </div>

                  {/* Interactive 2D Store Shift Launch (Default) + Quick Shift Option */}
                  <div className="rounded-xl border border-emerald-500/35 bg-slate-950/65 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-emerald-300">
                        3. Rozpocznij zmianę we wnętrzu sklepu 2D
                      </span>
                      <span className="font-mono text-[11px] font-bold text-amber-300">
                        Premia 2D: do +25%
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Wejdź na salę sklepową 2D i obsługuj 4 stanowiska: Kasę fiskalną, Żabka Café (Hot-Dogi), Lodówki oraz Zaplecze.
                    </p>
                    <button
                      type="button"
                      onClick={() => setPlaying2DShift(true)}
                      className="w-full rounded-xl bg-emerald-500 px-5 py-3.5 text-sm font-black text-slate-950 shadow-lg transition hover:bg-emerald-400 cursor-pointer"
                    >
                      🎮 Wejdź na salę Żabki 2D ({shiftType === 'night' ? 'Noc' : 'Dzień'} · {formatPLN(shiftPayPln)} + premia)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFinishShift()}
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-xs font-bold text-slate-300 transition hover:bg-slate-700 hover:text-white cursor-pointer"
                    >
                      ⚡ Szybka zmiana (pomiń 2D · bazowe {formatPLN(shiftPayPln)})
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {bossReply && (
                    <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/35 p-3 text-xs leading-relaxed text-emerald-100">
                      {bossReply}
                    </div>
                  )}

                  {/* Raise request */}
                  <div className="rounded-xl border border-slate-700 bg-slate-800/70 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-black text-slate-100">📈 Zapytaj szefa o podwyżkę</div>
                        <div className="text-xs text-slate-400">
                          Obecny bonus z podwyżek: +{formatPLN(zabka.raiseBonusPln)}/zmianę (dostępne po 5 zmianach próbnych)
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleAskRaise}
                        className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 hover:bg-amber-300"
                      >
                        Poproś o podwyżkę
                      </button>
                    </div>
                  </div>

                  {/* Vacation request */}
                  <div className="rounded-xl border border-slate-700 bg-slate-800/70 p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-black text-slate-100">🏖️ Poproś o urlop wypoczynkowy</div>
                        <div className="text-xs text-slate-400">
                          Regeneruje energię i obniża stres bez utraty etatu
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 5].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setVacationDays(d)}
                            className={`rounded-lg px-2.5 py-1 text-xs font-black ${
                              vacationDays === d
                                ? 'bg-sky-400 text-slate-950'
                                : 'bg-slate-900 text-slate-300'
                            }`}
                          >
                            {d}d
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleAskVacation}
                      className="w-full rounded-xl bg-sky-500 px-4 py-2 text-xs font-black text-slate-950 hover:bg-sky-400"
                    >
                      Złóż wniosek o {vacationDays}-dniowy urlop
                    </button>
                  </div>

                  {/* Sick leave L4 */}
                  <div className="rounded-xl border border-slate-700 bg-slate-800/70 p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-black text-slate-100">🏥 Zgłoś zwolnienie lekarskie L4</div>
                        <div className="text-xs text-slate-400">
                          80% zasiłku chorobowego ({formatPLN(Math.round(shiftPayPln * 0.8))}) od razu na konto + regeneracja
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setL4Days(d)}
                            className={`rounded-lg px-2.5 py-1 text-xs font-black ${
                              l4Days === d
                                ? 'bg-emerald-400 text-slate-950'
                                : 'bg-slate-900 text-slate-300'
                            }`}
                          >
                            {d}d
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRequestL4}
                      className="w-full rounded-xl bg-emerald-500/90 px-4 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400"
                    >
                      Prześlij L4 ({l4Days} dni) i odbierz zasiłek 80%
                    </button>
                  </div>

                  {/* Quit job */}
                  <div className="flex items-center justify-between border-t border-slate-800 pt-2.5">
                    <span className="text-[11px] text-slate-400">
                      Możesz pracować na zmianach w dowolnej Żabce w mieście!
                    </span>
                    <button
                      type="button"
                      onClick={handleQuit}
                      className="text-xs font-bold text-rose-400 hover:text-rose-300"
                    >
                      🚪 Złóż wypowiedzenie
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {playing2DShift && (
        <Workplace2DShiftModal
          jobId="zabka_2d"
          customTitle={`Żabka · ${shiftType === 'night' ? 'Zmiana nocna' : 'Zmiana dzienna'}`}
          customEmployer={storeName}
          basePayPln={shiftPayPln}
          payUnitLabel="za zmianę"
          scheduleLabel={shiftType === 'night' ? '22:00 → 06:00 (8 godz.)' : '06:00 → 14:00 (8 godz.)'}
          postCompleteHint={`Wypłata zostanie przekazana ${payoutMethod === 'bank' ? 'przelewem na konto mBank' : 'gotówką z kasy do portfela'}.`}
          onFinish={(result) => handleFinishShift(result)}
          onCancel={() => setPlaying2DShift(false)}
        />
      )}
    </div>
  );
};
