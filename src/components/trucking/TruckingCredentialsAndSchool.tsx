import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  GraduationCap,
  HeartPulse,
  Lock,
  RotateCcw,
  ShieldCheck,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { evaluateLicenseAgeEligibility, formatDatePL, formatPLN } from '../../game/catalog';
import {
  MEDICAL_EXAM_PRICE,
  PSYCH_EXAM_PRICE,
  DRIVER_CARD_FEE,
  TRUCKING_COURSES,
  TRUCKING_COURSE_ORDER,
  drawRandomizedTruckingPracticalTasks,
} from '../../game/truckingCatalog';
import {
  checkCoursePrerequisites,
  collectTruckingCourseCredential,
  completeCourseLesson,
  enrollTruckingCourse,
  getTruckingState,
  orderDriverCard,
  performTruckMedicalExam,
  performTruckPsychExam,
  playerHasCatB,
  submitCoursePracticalExam,
  triggerManualRoadsideInspection,
} from '../../game/truckingEngine';
import { TruckingCourseId } from '../../game/truckingTypes';
import { SaveGame } from '../../game/types';

function isCourseCredentialIssued(
  t: ReturnType<typeof getTruckingState>,
  courseId: TruckingCourseId
): boolean {
  if (courseId === 'cat_c') return t.credentials.hasCatC;
  if (courseId === 'cat_ce') return t.credentials.hasCatCE;
  if (courseId === 'kod_95') return t.credentials.hasKod95;
  return t.credentials.hasAdr;
}

interface TabProps {
  save: SaveGame;
  payMethod: 'bank' | 'cash';
  onUpdateSave: (next: SaveGame) => void;
  onNotify: (type: 'ok' | 'err', text: string) => void;
  onSwitchSubTab: (tab: any) => void;
}

// ============================================================================
// 1. MOJE UPRAWNIENIA (ELECTRONIC DRIVER PROFILE)
// ============================================================================
export const TruckingCredentialsTab: React.FC<TabProps> = ({
  save,
  payMethod,
  onUpdateSave,
  onNotify,
  onSwitchSubTab,
}) => {
  const t = getTruckingState(save);
  const c = t.credentials;
  const hasCatB = playerHasCatB(save);

  const handleOrderDriverCard = () => {
    const res = orderDriverCard(save, payMethod);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleSelfVerifyItd = () => {
    const next = triggerManualRoadsideInspection(save, 'ITD');
    onUpdateSave(next);
    onNotify('ok', 'Przekazano dokumenty do sprawdzenia przez Inspekcję Transportu Drogowego.');
    onSwitchSubTab('itd');
  };

  const credentialRows = [
    {
      title: 'Prawo jazdy kat. B',
      active: hasCatB,
      issued: hasCatB ? 'Wydano w MORD' : null,
      expires: hasCatB ? 'Bezterminowe / aktywne' : null,
      hint: 'Wymagane jako podstawa przed kursem kat. C.',
    },
    {
      title: 'Prawo jazdy kat. C (powyżej 3,5 t)',
      active: c.hasCatC,
      issued: c.catCIssuedDate,
      expires: c.catCExpiresDate,
      hint: 'Uprawnia do jazdy ciężarówkami solówkami.',
    },
    {
      title: 'Prawo jazdy kat. C+E (ciągnik z naczepą)',
      active: c.hasCatCE,
      issued: c.catCEIssuedDate,
      expires: c.catCEExpiresDate,
      hint: 'Uprawnia do zestawów 40 t i wszystkich typów naczep.',
    },
    {
      title: 'Kwalifikacja zawodowa / Kod 95',
      active: c.hasKod95,
      issued: c.kod95IssuedDate,
      expires: c.kod95ExpiresDate,
      hint: 'Wymagany do zarobkowego przewozu rzeczy.',
    },
    {
      title: 'Uprawnienia ADR (Podstawowy + Cysterny)',
      active: c.hasAdr,
      issued: c.adrIssuedDate,
      expires: c.adrExpiresDate,
      hint: 'Przewóz paliw płynnych i materiałów niebezpiecznych.',
    },
    {
      title: 'Badania lekarskie (Medycyna Pracy)',
      active: c.hasMedicalExam,
      issued: c.medicalExamDate,
      expires: c.medicalExpiresDate,
      hint: 'Orzeczenie o braku przeciwwskazań zdrowotnych.',
    },
    {
      title: 'Badania psychologiczne (Psychotesty)',
      active: c.hasPsychExam,
      issued: c.psychExamDate,
      expires: c.psychExpiresDate,
      hint: 'Sprawność psychomotoryczna kierowcy zawodowego.',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Electronic Driver Profile Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Centralna Ewidencja Kierowców · Profil elektroniczny
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
              {save.playerName} · Nr prawa jazdy: <span className="font-mono tabular-nums">{c.licenseNumber}</span>
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
              Przebieg zawodowy: {Math.round(t.totalDrivenKm)} km · Zleceń: {t.completedOrders.length} · Kontroli ITD/Policji: {t.inspectionHistory.length} · Mandatów: {t.finesHistory.length}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleSelfVerifyItd}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              Weryfikacja dokumentów przez ITD / Policję
            </button>
            <button
              type="button"
              onClick={() => onSwitchSubTab('school')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap"
            >
              <GraduationCap className="w-4 h-4" />
              Przejdź do Szkoły Jazdy
            </button>
          </div>
        </div>
      </div>

      {/* Digital Driver Card Module */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Karta Kierowcy do tachografu cyfrowego
            </h3>
          </div>
          {c.hasDriverCard ? (
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
              Aktywna · Nr karty: <strong className="text-slate-900 dark:text-slate-100">{c.driverCardNumber}</strong> · Wydano: {c.driverCardIssuedDate} · Ważna do: {c.driverCardExpiresDate}
            </p>
          ) : (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Nie wydano. Wymagana do rejestrowania czasu pracy na tachografie cyfrowym (koszt wydania PWPW: {formatPLN(DRIVER_CARD_FEE)}, wymagana kat. C).
            </p>
          )}
        </div>
        {!c.hasDriverCard ? (
          <button
            type="button"
            onClick={handleOrderDriverCard}
            disabled={!c.hasCatC}
            className={`min-h-[44px] rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap ${
              c.hasCatC
                ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {c.hasCatC ? `Wyrób Kartę Kierowcy (${formatPLN(DRIVER_CARD_FEE)})` : 'Wymagana kat. C'}
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            Karta aktywna ({t.tachograph.cardInserted ? 'włożona w tachograf' : 'wyjęta'})
          </span>
        )}
      </div>

      {/* Credentials Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Wykaz uprawnień, badań i dat ważności
          </h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {credentialRows.map((row) => (
            <div
              key={row.title}
              className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{row.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{row.hint}</p>
              </div>
              <div className="sm:text-right shrink-0">
                {row.active ? (
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Aktywne</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <XCircle className="w-4 h-4 shrink-0 text-slate-400" />
                    <span>Brak uprawnień</span>
                  </div>
                )}
                {row.active && row.issued && (
                  <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                    Wydano: {row.issued} · Ważne do: {row.expires}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Summary of Fines & Employment History */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Ostatnie mandaty i kontrole ITD ({t.finesHistory.length})
          </h3>
          {t.finesHistory.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Czysta kartoteka kierowcy — brak mandatów ITD i Policji Drogowej.
            </p>
          ) : (
            <div className="space-y-2">
              {t.finesHistory.slice(0, 4).map((f) => (
                <div key={f.id} className="text-xs flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {f.agency} · {f.reason}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">{f.date}</p>
                  </div>
                  <span className={`font-mono font-bold tabular-nums shrink-0 ${f.paid ? 'text-slate-600 dark:text-slate-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {formatPLN(f.amountPln)} · {f.paid ? 'Opłacony' : 'Zaległy'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Zatrudnienie i historia pracy ({t.employmentHistory.length + (t.activeEmployment ? 1 : 0)})
          </h3>
          {t.activeEmployment ? (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs space-y-1">
              <p className="font-bold text-emerald-800 dark:text-emerald-300">
                Obecny pracodawca: {t.activeEmployment.companyName}
              </p>
              <p className="text-slate-700 dark:text-slate-300">
                {t.activeEmployment.roleTitle} · od {t.activeEmployment.hiredDate}
              </p>
              <p className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                Pensja: {formatPLN(t.activeEmployment.monthlySalaryNet)}/mies. · Kursy: {t.activeEmployment.completedOrdersInJob}
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Brak aktywnego etatu — pracujesz na własny rachunek lub szukasz oferty w „Oferty pracy”.
            </p>
          )}
          {t.employmentHistory.slice(0, 3).map((emp) => (
            <div key={emp.id} className="text-xs flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <span className="truncate text-slate-700 dark:text-slate-300">{emp.companyName} · {emp.roleTitle}</span>
              <span className="font-mono text-[11px] text-slate-500 shrink-0">{emp.startDate} – {emp.endDate}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. SZKOŁA JAZDY CIĘŻARÓWKĄ (INTERACTIVE COURSES, LESSONS & EXAMS)
// ============================================================================
export const TruckingSchoolTab: React.FC<TabProps> = ({
  save,
  payMethod,
  onUpdateSave,
  onNotify,
}) => {
  const t = getTruckingState(save);
  const [activeCourseId, setActiveCourseId] = useState<TruckingCourseId>('cat_c');
  const [practicalAnswers, setPracticalAnswers] = useState<Record<string, number>>({});
  const [examMode, setExamMode] = useState<'lessons' | 'practical'>('lessons');
  const [drawnPracticalTasks, setDrawnPracticalTasks] = useState(() =>
    drawRandomizedTruckingPracticalTasks('cat_c')
  );

  const spec = TRUCKING_COURSES[activeCourseId];
  const prog = t.courses[activeCourseId];
  const prereq = checkCoursePrerequisites(save, activeCourseId);
  const activeCredentialIssued = isCourseCredentialIssued(t, activeCourseId);
  const activeAgeCheck = evaluateLicenseAgeEligibility(
    save.birthDate,
    save.currentDate,
    spec.minAge
  );

  const refreshExamDraws = (courseId: TruckingCourseId) => {
    setDrawnPracticalTasks(drawRandomizedTruckingPracticalTasks(courseId));
    setPracticalAnswers({});
  };

  const handleMedical = () => {
    const res = performTruckMedicalExam(save, payMethod);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handlePsych = () => {
    const res = performTruckPsychExam(save, payMethod);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleEnroll = () => {
    const res = enrollTruckingCourse(save, activeCourseId, payMethod);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleLesson = () => {
    const res = completeCourseLesson(save, activeCourseId);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleSubmitPractical = () => {
    const chosen = drawnPracticalTasks.map((task) => practicalAnswers[task.id] ?? -1);
    if (chosen.some((x) => x < 0)) {
      onNotify('err', 'Wykonaj wszystkie zadania praktyczne na placu manewrowym przed oddaniem arkusza.');
      return;
    }
    const res = submitCoursePracticalExam(save, activeCourseId, chosen, payMethod, drawnPracticalTasks);
    onUpdateSave(res.nextState);
    onNotify(res.passed ? 'ok' : 'err', res.message);
    if (!res.passed) {
      setDrawnPracticalTasks(drawRandomizedTruckingPracticalTasks(activeCourseId));
      setPracticalAnswers({});
    }
  };

  const handleCollectCredential = () => {
    const res = collectTruckingCourseCredential(save, activeCourseId);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  return (
    <div className="space-y-6">
      {/* Mandatory Medical & Psychological Exams */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Badania lekarskie kierowców
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.credentials.hasMedicalExam
                ? `Orzeczenie aktualne · ważne do ${t.credentials.medicalExpiresDate}`
                : `Obowiązkowe przed kursem kat. C · koszt ${formatPLN(MEDICAL_EXAM_PRICE)}`}
            </p>
          </div>
          {t.credentials.hasMedicalExam ? (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
              <CheckCircle2 className="w-4 h-4" /> Zaliczone
            </span>
          ) : (
            <button
              type="button"
              onClick={handleMedical}
              className="min-h-[44px] rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2 text-xs font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
            >
              Wykonaj badania ({formatPLN(MEDICAL_EXAM_PRICE)})
            </button>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Badania psychologiczne (Psychotesty)
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.credentials.hasPsychExam
                ? `Orzeczenie aktualne · ważne do ${t.credentials.psychExpiresDate}`
                : `Wymagane przed zapisem na kat. C · koszt ${formatPLN(PSYCH_EXAM_PRICE)}`}
            </p>
          </div>
          {t.credentials.hasPsychExam ? (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
              <CheckCircle2 className="w-4 h-4" /> Zaliczone
            </span>
          ) : (
            <button
              type="button"
              onClick={handlePsych}
              className="min-h-[44px] rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2 text-xs font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
            >
              Wykonaj psychotesty ({formatPLN(PSYCH_EXAM_PRICE)})
            </button>
          )}
        </div>
      </div>

      {/* Course Selector Tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {TRUCKING_COURSE_ORDER.map((cid) => {
          const cSpec = TRUCKING_COURSES[cid];
          const cProg = t.courses[cid];
          const done = cProg.practicalPassed;
          const cCredIssued = isCourseCredentialIssued(t, cid);
          const isSelected = activeCourseId === cid;
          return (
            <button
              key={cid}
              type="button"
              onClick={() => {
                setActiveCourseId(cid);
                refreshExamDraws(cid);
                setExamMode('lessons');
              }}
              className={`min-h-[64px] rounded-xl border p-3.5 text-left transition cursor-pointer ${
                isSelected
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/35 ring-2 ring-blue-600/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {cSpec.shortTitle}
                </span>
                {done && cCredIssued ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : done ? (
                  <Award className="w-4 h-4 text-amber-500 shrink-0" />
                ) : cProg.enrolled ? (
                  <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                )}
              </div>
              <p className="mt-1 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {done && cCredIssued
                  ? 'Zdany i wydany'
                  : done
                    ? `Zdany · odbiór od ${cSpec.minAge} lat`
                    : `${formatPLN(cSpec.price)} · ${cProg.completedLessons}/${cSpec.totalTheoryLessons} lekcji`}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Course Detail Workspace */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="space-y-1.5">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{spec.title}</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">{spec.description}</p>
            <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Cena kursu: {formatPLN(spec.price)} · Poprawka egzaminu: {formatPLN(spec.retakeExamFee)} · Próg praktyczny (plac manewrowy): {spec.practicalPassPct}%
            </p>
            <p className="text-xs text-blue-700 dark:text-blue-400 font-medium">
              Wiek odbioru uprawnień: {spec.minAge} lat (zapis na kurs i egzamin możliwy 3 mies. wcześniej — od {activeAgeCheck.enrollMinAgeLabel}).
            </p>
          </div>
          {!prog.enrolled ? (
            <button
              type="button"
              onClick={handleEnroll}
              disabled={!prereq.ok}
              className={`min-h-[44px] rounded-lg px-5 py-2.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                prereq.ok
                  ? 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {prereq.ok ? `Zapisz się na kurs (${formatPLN(spec.price)})` : 'Niespełnione wymagania'}
            </button>
          ) : (
            <div className="text-right shrink-0 space-y-1">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 font-mono tabular-nums">
                Materiały: {prog.completedLessons}/{spec.totalTheoryLessons} · Plac manewrowy: {prog.practicalPassed ? `ZDANY (${prog.practicalBestScorePct}%)` : `${prog.practicalBestScorePct}%`}
              </p>
            </div>
          )}
        </div>

        {!prereq.ok && !prog.enrolled && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/35 p-3.5 text-xs text-amber-900 dark:text-amber-200">
            <p className="font-bold">Wymagania przed zapisem na kurs {spec.shortTitle}:</p>
            <p className="mt-1">{prereq.missing.join(' · ')}</p>
          </div>
        )}

        {prog.enrolled && (
          <>
            {/* Inner Course Navigation: Training | Practical Exam */}
            <div className="flex flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <button
                type="button"
                onClick={() => setExamMode('lessons')}
                className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                  examMode === 'lessons'
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Przygotowanie do placu ({prog.completedLessons}/{spec.totalTheoryLessons})
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawnPracticalTasks(drawRandomizedTruckingPracticalTasks(activeCourseId));
                  setPracticalAnswers({});
                  setExamMode('practical');
                }}
                className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                  examMode === 'practical'
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Egzamin praktyczny (Plac manewrowy) {prog.practicalPassed ? '✓' : ''}
              </button>
            </div>

            {examMode === 'lessons' && (
              <div className="space-y-3">
                {spec.lessons.map((lesson, idx) => {
                  const isDone = idx < prog.completedLessons;
                  const isNext = idx === prog.completedLessons;
                  return (
                    <div
                      key={lesson.title}
                      className={`rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                        isDone
                          ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40'
                      }`}
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {lesson.title}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">{lesson.summary}</p>
                        <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                          Zasada kluczowa: {lesson.keyRule}
                        </p>
                      </div>
                      <div className="shrink-0">
                        {isDone ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-4 h-4" /> Zaliczone
                          </span>
                        ) : isNext ? (
                          <button
                            type="button"
                            onClick={handleLesson}
                            className="min-h-[42px] rounded-lg bg-blue-600 text-white px-4 py-2 text-xs font-semibold hover:bg-blue-700 cursor-pointer whitespace-nowrap"
                          >
                            Ukończ lekcję
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Ukończ poprzednią</span>
                        )}
                      </div>
                    </div>
                  );
                })}
                {!prog.practicalPassed && (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawnPracticalTasks(drawRandomizedTruckingPracticalTasks(activeCourseId));
                      setPracticalAnswers({});
                      setExamMode('practical');
                    }}
                    className="min-h-[44px] rounded-lg bg-emerald-600 text-white px-5 py-2.5 text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                  >
                    Przejdź do egzaminu na placu manewrowym
                  </button>
                )}
              </div>
            )}

            {examMode === 'practical' && (
              <div className="space-y-4">
                {prog.practicalPassed ? (
                  activeCredentialIssued ? (
                    <div className="rounded-lg border border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30 p-4 flex items-center gap-2.5 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      <span>
                        Egzamin praktyczny na placu manewrowym ZDANY ({prog.practicalBestScorePct}%) · Uprawnienia {spec.shortTitle} aktywne!
                      </span>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 p-4 space-y-3 text-xs text-amber-900 dark:text-amber-200">
                      <div className="flex items-start gap-2.5">
                        <Award className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <p className="text-sm font-bold">
                            Egzamin praktyczny ZDANY ({prog.practicalBestScorePct}%) — oczekiwanie na odbiór dokumentu
                          </p>
                          <p>
                            {activeAgeCheck.canPickupDocument
                              ? `Masz już ukończone ${spec.minAge} lat — możesz odebrać i aktywować uprawnienia ${spec.shortTitle}.`
                              : `Egzamin został zdany w oknie wcześniejszego przystąpienia (-3 mies.). Wydanie dokumentu i aktywacja uprawnień ${spec.shortTitle} nastąpią po ukończeniu pełnych ${spec.minAge} lat (od ${formatDatePL(activeAgeCheck.fullMinAgeDate)}, pozostało ${activeAgeCheck.daysUntilFullAge} dni).`}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCollectCredential}
                        className={`min-h-[42px] rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
                          activeAgeCheck.canPickupDocument
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'bg-amber-200 text-amber-950 hover:bg-amber-300'
                        }`}
                      >
                        {activeAgeCheck.canPickupDocument
                          ? `Odbierz uprawnienia ${spec.shortTitle}`
                          : `Odbierz uprawnienia (wymagane ${spec.minAge} lat)`}
                      </button>
                    </div>
                  )
                ) : (
                  <>
                    <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200">
                      Egzamin praktyczny odbywa się wyłącznie na placu manewrowym (bez wyjazdu na drogi publiczne i miasto). Zadania i kolejność wariantów są losowane dla każdego podejścia.
                    </div>
                    {drawnPracticalTasks.map((task, idx) => (
                      <div key={task.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          Zadanie na placu {idx + 1}: {task.title}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">{task.scenario}</p>
                        <div className="space-y-2">
                          {task.options.map((opt, oIdx) => {
                            const selected = practicalAnswers[task.id] === oIdx;
                            return (
                              <button
                                key={opt.label}
                                type="button"
                                onClick={() => setPracticalAnswers((prev) => ({ ...prev, [task.id]: oIdx }))}
                                className={`w-full min-h-[42px] rounded-lg border px-3.5 py-2 text-left text-xs transition cursor-pointer ${
                                  selected
                                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 font-semibold text-blue-900 dark:text-blue-200'
                                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={handleSubmitPractical}
                      className="min-h-[46px] inline-flex items-center gap-2 rounded-lg bg-emerald-600 text-white px-5 py-2.5 text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {prog.practicalAttempts > 0
                        ? `Powtórz egzamin praktyczny na placu (${formatPLN(spec.retakeExamFee)})`
                        : 'Zakończ egzamin praktyczny na placu i odbierz ocenę'}
                    </button>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
