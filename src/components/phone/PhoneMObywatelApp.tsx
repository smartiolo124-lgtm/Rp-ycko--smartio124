import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  ChevronLeft,
  Copy,
  CreditCard,
  FileText,
  Gavel,
  IdCard,
  Landmark,
  Lock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Siren,
} from 'lucide-react';
import {
  DRIVING_LICENSE_CATEGORIES,
  DRIVING_LICENSE_CATEGORY_ORDER,
  evaluateLicenseAgeEligibility,
  formatDatePL,
  formatExactAgePL,
  formatLicenseCategoryCode,
  formatPLN,
  formatShortDatePL,
  getExactAge,
} from '../../game/catalog';
import {
  clearJudicialDrivingBanAndCase,
  formatLegalRemainingTime,
  formatPrisonDurationDaysPL,
  formatProbationRemainingTime,
  getActiveDrivingBan,
  getActiveLicenseSuspension,
  getCriminalConvictionCount,
  getLegalState,
  getLegalVerdicts,
  getPendingCourtCases,
  getSuspendedSentences,
  getTotalPenaltyPoints,
  hasCriminalConviction,
  hasMultipleSentencesToMerge,
  mergeMultipleLegalSentences,
  payAllCourtFines,
  payCourtFine,
  recoverImpoundedCar,
} from '../../game/engine';
import {
  getAllMordDocuments,
  getMordDocumentMinutesRemaining,
  getMordState,
} from '../../game/mordSystem';
import { getAdulthoodHousingState, LIVING_STATUS_LABELS } from '../../game/adulthoodHousing';
import { ensureUniqueProfilePesel, isValidPesel } from '../../game/pesel';
import { getPoliceSystemState, saveMandatToDocuments } from '../../game/policeSystem';
import { recoverDetainedRegistration } from '../../game/trafficOffenses';
import { SaveCharacterAvatar } from '../PlayerCharacterSprite';
import {
  CourtFine,
  IssuedMandatDocument,
  PoliceTheftKind,
  SaveGame,
  VerdictTabStatus,
} from '../../game/types';
import { formatTimeMinutesClock, submitPoliceTheftReport } from '../../game/vehicleTheftSystem';
import { MandatDocumentModal } from '../police/MandatDocumentModal';
import { VehicleTheftInsurancePanel } from '../VehicleTheftInsurancePanel';

export type MObywatelView = 'home' | 'fines' | 'vehicles' | 'verdicts' | 'license' | 'theft_report' | 'theft_insurance';

interface PhoneMObywatelAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onOpenMordApp?: () => void;
}

const MOBYWATEL_ICON_SRC = '/assets/aistudio/IMG_4e73fbf4-6ec6-4d54-93e7-42e3a3e5604c_0b227a51.png';

function getPaymentMethodLabel(method?: CourtFine['paymentMethod']): string {
  if (method === 'cash') return 'Gotówka (Portfel)';
  if (method === 'arrest_converted') return 'Zamiana na karę aresztu';
  return 'Przelew / BLIK (Bank)';
}

export const PhoneMObywatelApp: React.FC<PhoneMObywatelAppProps> = ({
  save,
  onUpdateSave,
  onOpenMordApp,
}) => {
  const [view, setView] = useState<MObywatelView>('home');
  const [finesTab, setFinesTab] = useState<'unpaid' | 'paid' | 'controls'>('unpaid');
  const [verdictsTab, setVerdictsTab] = useState<VerdictTabStatus>('new');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [previewMandat, setPreviewMandat] = useState<IssuedMandatDocument | null>(null);
  const [peselCopied, setPeselCopied] = useState(false);
  const [reportVehicleId, setReportVehicleId] = useState<string>('');
  const [reportKind, setReportKind] = useState<PoliceTheftKind>('caly_pojazd');
  const [reportBrand, setReportBrand] = useState<string>('');
  const [reportModel, setReportModel] = useState<string>('');
  const [reportPlate, setReportPlate] = useState<string>('');
  const [reportColor, setReportColor] = useState<string>('');
  const [reportLocation, setReportLocation] = useState<string>('');
  const [reportTime, setReportTime] = useState<string>('');
  const [reportItems, setReportItems] = useState<string>('');
  const copyTimerRef = useRef<number | null>(null);

  const mordState = useMemo(() => getMordState(save), [save]);
  const earnedCategories = useMemo(() => {
    const set = new Set(mordState.earnedCategories);
    if (save.hasDrivingLicense) set.add('B');
    if (save.trucking?.credentials?.hasCatC) set.add('C');
    if (save.trucking?.credentials?.hasCatCE) set.add('CE');
    return DRIVING_LICENSE_CATEGORY_ORDER.filter((cat) => set.has(cat));
  }, [
    mordState.earnedCategories,
    save.hasDrivingLicense,
    save.trucking?.credentials?.hasCatC,
    save.trucking?.credentials?.hasCatCE,
  ]);
  const hasAnyLicense = earnedCategories.length > 0;
  const allMordDocs = useMemo(() => getAllMordDocuments(mordState), [mordState]);
  const processingDocs = useMemo(
    () => allMordDocs.filter((d) => d.status === 'processing'),
    [allMordDocs]
  );
  const readyDocs = useMemo(
    () => allMordDocs.filter((d) => d.status === 'ready_for_pickup'),
    [allMordDocs]
  );
  const latestIssuedDate = useMemo(() => {
    const dates = allMordDocs
      .filter((d) => d.status === 'issued' && d.issuedDate)
      .map((d) => d.issuedDate as string)
      .sort();
    return dates[dates.length - 1] || save.drivingLicenseDate || save.currentDate;
  }, [allMordDocs, save.drivingLicenseDate, save.currentDate]);

  const legal = getLegalState(save);
  const policeState = useMemo(() => getPoliceSystemState(save), [save]);
  const activeDrivingBan = getActiveDrivingBan(save);
  const activeSuspension = getActiveLicenseSuspension(save);
  const allFines = legal.courtFines || [];
  const unpaidFines = useMemo(() => allFines.filter((f) => !f.paid), [allFines]);
  const paidFines = useMemo(() => allFines.filter((f) => f.paid), [allFines]);
  const allVerdicts = getLegalVerdicts(save);
  const pendingCourtCases = getPendingCourtCases(save);
  const suspendedSentences = getSuspendedSentences(save);
  const hasConviction = hasCriminalConviction(save);
  const convictionCount = getCriminalConvictionCount(save);
  const mergeInfo = hasMultipleSentencesToMerge(save);
  const newVerdicts = useMemo(() => allVerdicts.filter((v) => v.status === 'new'), [allVerdicts]);
  const inProgressVerdicts = useMemo(
    () => allVerdicts.filter((v) => v.status === 'in_progress'),
    [allVerdicts]
  );
  const completedVerdicts = useMemo(
    () => allVerdicts.filter((v) => v.status === 'completed'),
    [allVerdicts]
  );
  const activeProceedingsCount =
    inProgressVerdicts.length +
    pendingCourtCases.length +
    (legal.activeInvestigation ? 1 : 0) +
    (legal.wantedByPolice ? 1 : 0) +
    (legal.pretrialDetention ? 1 : 0);

  const totalUnpaidAmount = useMemo(
    () => Math.round(unpaidFines.reduce((sum, f) => sum + f.amount, 0) * 100) / 100,
    [unpaidFines]
  );
  const totalPenaltyPoints = getTotalPenaltyPoints(save);

  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const ageYears = getExactAge(save.birthDate, save.currentDate).years;
  const exactAgeLabel = formatExactAgePL(save.birthDate, save.currentDate);
  const ah = getAdulthoodHousingState(save);
  const pesel = isValidPesel(save.pesel) ? save.pesel : '';

  // Defensive safeguard: if an unmigrated legacy save ever reaches mObywatel directly, assign & persist once
  useEffect(() => {
    if (isValidPesel(save.pesel)) return;
    const { pesel: generated } = ensureUniqueProfilePesel(
      save.pesel,
      save.birthDate,
      save.playerName
    );
    onUpdateSave({
      ...save,
      pesel: generated,
    });
  }, [save, onUpdateSave]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyPesel = async () => {
    if (!pesel) return;
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(pesel);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = pesel;
        ta.setAttribute('readonly', '');
        ta.className = 'fixed opacity-0 pointer-events-none';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setPeselCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setPeselCopied(false);
      }, 2000);
    }
  };

  const handlePaySingleFine = (fineId: string) => {
    const res = payCourtFine(save, fineId, 'bank');
    if (res.error) {
      setFeedback({ ok: false, text: res.error });
    } else {
      onUpdateSave(res.nextState);
      setFeedback({ ok: true, text: res.message || 'Opłacono mandat!' });
    }
  };

  const handlePayAllFines = () => {
    const res = payAllCourtFines(save, 'bank');
    if (res.error) {
      setFeedback({ ok: false, text: res.error });
    } else {
      onUpdateSave(res.nextState);
      setFeedback({ ok: true, text: res.message || 'Opłacono wszystkie mandaty!' });
    }
  };

  const displayedFines = finesTab === 'unpaid' ? unpaidFines : paidFines;

  return (
    <div className="h-full flex flex-col bg-[#f3f5f9] text-slate-900 overflow-hidden">
      {/* Official Polish Government mObywatel Header */}
      <div className="bg-white border-b border-slate-200 px-3.5 py-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {view !== 'home' ? (
              <button
                type="button"
                onClick={() => {
                  setView('home');
                  setFeedback(null);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer shrink-0"
                aria-label="Wróć do pulpitu mObywatela"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            ) : (
              <img
                src={MOBYWATEL_ICON_SRC}
                alt="Godło Polski — mObywatel"
                className="h-8 w-8 rounded-lg object-cover border border-slate-200 shrink-0"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-black tracking-tight text-slate-900">
                  mObywatel
                </span>
                <span className="rounded bg-[#dc143c] px-1.5 py-0.5 text-[9px] font-bold text-white uppercase">
                  PL
                </span>
              </div>
              <p className="text-[10px] text-slate-500 truncate">
                {view === 'home'
                  ? 'Rzeczpospolita Polska · Usługi obywatelskie'
                  : view === 'fines'
                    ? 'Moje mandaty i grzywny'
                    : view === 'vehicles'
                      ? 'Moje pojazdy (CEPiK)'
                      : view === 'verdicts'
                        ? 'Sprawdź swoje wyroki (KRK)'
                        : 'mPrawo jazdy'}
              </p>
            </div>
          </div>

          <span
            className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide shrink-0 ${
              legal.status === 'NIEPOSZUKIWANY'
                ? 'bg-emerald-100 text-emerald-700'
                : legal.status === 'GRZYWNA_DO_ZAPLATY'
                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                  : legal.status === 'PODEJRZANY'
                    ? 'bg-amber-100 text-amber-800'
                    : legal.status === 'POSZUKIWANY'
                      ? 'bg-orange-100 text-orange-800'
                      : 'bg-red-100 text-red-700'
            }`}
          >
            {legal.status === 'GRZYWNA_DO_ZAPLATY'
              ? 'GRZYWNA DO ZAPŁATY'
              : legal.status === 'PODEJRZANY' && pendingCourtCases.some((c) => c.voluntarySurrender)
                ? 'DOZÓR POLICYJNY / OCZEKUJE NA SĄD'
                : legal.status}
          </span>
        </div>
        {/* Subtle White-Red Official Accent Ribbon */}
        <div className="mt-2 h-0.5 w-full flex rounded-full overflow-hidden">
          <span className="flex-1 bg-slate-200" />
          <span className="flex-1 bg-[#dc143c]" />
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {feedback && (
          <div
            className={`rounded-xl border px-3 py-2 text-[11px] font-medium leading-snug ${
              feedback.ok
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-rose-300 bg-rose-50 text-rose-800'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* ============================================================ */}
        {/* HOME DASHBOARD VIEW */}
        {/* ============================================================ */}
        {view === 'home' && (
          <>
            {/* mDowód Citizen Card */}
            <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <SaveCharacterAvatar
                    save={save}
                    variant="portrait"
                    hideGear
                    className="h-11 w-11 rounded-xl border border-slate-200"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 truncate">
                      {save.playerName}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <p className="text-[10px] text-slate-600 font-mono tabular-nums select-text">
                        PESEL: <span className="font-bold text-slate-900">{pesel}</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleCopyPesel()}
                        title="Skopiuj numer PESEL"
                        aria-label="Skopiuj numer PESEL"
                        className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                          peselCopied
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        {peselCopied ? (
                          <>
                            <Check className="w-2.5 h-2.5 shrink-0" />
                            <span>Skopiowano</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-2.5 h-2.5 shrink-0" />
                            <span>Kopiuj</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
                <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-[#0b4ea2] shrink-0">
                  mDowód · {ageYears} lat
                </span>
              </div>

              <div
                className={`rounded-lg border px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10px] ${
                  ah.livingStatus === 'homeless'
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                <span className="inline-flex items-center gap-1 min-w-0 truncate">
                  <MapPin className="w-3 h-3 text-[#0b4ea2] shrink-0" />
                  <strong className="truncate">{ah.currentAddress}</strong>
                </span>
                <span className="font-semibold shrink-0 text-[9px] uppercase tracking-wide opacity-80">
                  {LIVING_STATUS_LABELS[ah.livingStatus]}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100 text-center">
                <div className="rounded-lg bg-slate-50 py-1.5 px-1">
                  <p className="text-[9px] text-slate-500">Mandaty</p>
                  <p
                    className={`font-mono text-xs font-bold tabular-nums ${
                      unpaidFines.length > 0 ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {unpaidFines.length} nieopł.
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 py-1.5 px-1">
                  <p className="text-[9px] text-slate-500">Pkt karne</p>
                  <p className="font-mono text-xs font-bold text-slate-800 tabular-nums">
                    {totalPenaltyPoints} / 24
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 py-1.5 px-1">
                  <p className="text-[9px] text-slate-500">Pojazdy</p>
                  <p className="font-mono text-xs font-bold text-slate-800 tabular-nums">
                    {(save.ownedCars || []).length}
                  </p>
                </div>
              </div>

              {legal.status === 'POSZUKIWANY' && (
                <div className="pt-2 border-t border-slate-100">
                  <div className="rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-[11px] text-orange-900 leading-snug space-y-0.5">
                    <p className="font-extrabold">🚨 Aktywny status POSZUKIWANY</p>
                    <p className="text-[10px] text-orange-800">
                      Dobrowolne zgłoszenie (+35% do ugody w mSĄD) jest możliwe wyłącznie osobiście na <strong>Komendzie Policji</strong> (Na żywo) lub telefonicznie pod numerem alarmowym <strong>112</strong>.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Official 2x2 Service Tiles Grid */}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2 px-0.5">
                Usługi i dokumenty
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {/* 1. Moje pojazdy */}
                <button
                  type="button"
                  onClick={() => {
                    setView('vehicles');
                    setFeedback(null);
                  }}
                  className="rounded-2xl bg-white border border-slate-200 hover:border-blue-400 p-3 text-left shadow-xs transition-all cursor-pointer flex flex-col justify-between gap-2 min-h-[104px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#0b4ea2]">
                      <Car className="w-5 h-5" />
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                      {(save.ownedCars || []).length}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 leading-tight">Moje pojazdy</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Dane CEPiK i tablice</p>
                  </div>
                </button>

                {/* 2. Sprawdź swoje wyroki */}
                <button
                  type="button"
                  onClick={() => {
                    setView('verdicts');
                    setVerdictsTab(
                      newVerdicts.length > 0
                        ? 'new'
                        : activeProceedingsCount > 0
                          ? 'in_progress'
                          : completedVerdicts.length > 0
                            ? 'completed'
                            : 'new'
                    );
                    setFeedback(null);
                  }}
                  className="rounded-2xl bg-white border border-slate-200 hover:border-blue-400 p-3 text-left shadow-xs transition-all cursor-pointer flex flex-col justify-between gap-2 min-h-[104px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                      <Gavel className="w-5 h-5" />
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                        hasConviction
                          ? 'bg-red-100 text-red-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      KRK: {convictionCount}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 leading-tight">
                      Sprawdź swoje wyroki
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {hasConviction ? 'Brak niekaralności' : 'Rejestr karny (KRK)'}
                    </p>
                  </div>
                </button>

                {/* 3. mPrawo jazdy / Zdobądź uprawnienia */}
                <button
                  type="button"
                  onClick={() => {
                    setView('license');
                    setFeedback(null);
                  }}
                  className={`rounded-2xl border p-3 text-left shadow-xs transition-all cursor-pointer flex flex-col justify-between gap-2 min-h-[104px] ${
                    activeDrivingBan || activeSuspension
                      ? 'bg-rose-50/80 border-red-400 ring-1 ring-red-200 hover:border-red-500'
                      : 'bg-white border-slate-200 hover:border-blue-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        activeDrivingBan || activeSuspension
                          ? 'bg-red-100 text-red-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      <IdCard className="w-5 h-5" />
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                        activeDrivingBan
                          ? 'bg-red-600 text-white'
                          : activeSuspension
                            ? 'bg-amber-600 text-white'
                            : hasAnyLicense
                              ? 'bg-emerald-100 text-emerald-700'
                              : readyDocs.length > 0
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {activeDrivingBan
                        ? '🚫 COFNIĘTE'
                        : activeSuspension
                          ? '⏸️ ZATRZYMANE'
                          : hasAnyLicense
                            ? `Kat. ${earnedCategories.map((c) => formatLicenseCategoryCode(c)).join(', ')}`
                            : readyDocs.length > 0
                              ? 'Do odbioru'
                              : processingDocs.length > 0
                                ? 'Wydawanie'
                                : 'Brak'}
                    </span>
                  </div>
                  <div>
                    <p className={`text-xs font-bold leading-tight ${activeDrivingBan || activeSuspension ? 'text-red-900' : 'text-slate-900'}`}>
                      {activeDrivingBan || activeSuspension
                        ? 'mPrawo jazdy'
                        : hasAnyLicense
                          ? 'mPrawo jazdy'
                          : 'Zdobądź uprawnienia'}
                    </p>
                    <p className={`text-[10px] mt-0.5 ${activeDrivingBan || activeSuspension ? 'text-red-700 font-semibold' : 'text-slate-500'}`}>
                      {activeDrivingBan
                        ? activeDrivingBan.lifetime
                          ? 'Zakaz dożywotni'
                          : `Zakaz do ${formatShortDatePL(activeDrivingBan.untilDate || save.currentDate)}`
                        : activeSuspension
                          ? `Zatrzymane 3 mies. (do ${formatShortDatePL(activeSuspension.untilDate)})`
                          : hasAnyLicense
                            ? 'Dokument aktywny'
                            : readyDocs.length > 0
                              ? 'Sprawdź odbiór w MORD'
                              : processingDocs.length > 0
                                ? 'Trwa drukowanie'
                                : 'Kat. AM, A1, B, C, C+E'}
                    </p>
                  </div>
                </button>

                {/* 4. 🚨 Moje mandaty */}
                <button
                  type="button"
                  onClick={() => {
                    setView('fines');
                    setFinesTab(unpaidFines.length > 0 ? 'unpaid' : paidFines.length > 0 ? 'paid' : 'unpaid');
                    setFeedback(null);
                  }}
                  className={`rounded-2xl bg-white border p-3 text-left shadow-xs transition-all cursor-pointer flex flex-col justify-between gap-2 min-h-[104px] ${
                    unpaidFines.length > 0
                      ? 'border-rose-300 ring-1 ring-rose-200 hover:border-rose-400'
                      : 'border-slate-200 hover:border-blue-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        unpaidFines.length > 0
                          ? 'bg-rose-100 text-rose-600'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <Siren className="w-5 h-5" />
                    </span>
                    {unpaidFines.length > 0 ? (
                      <span className="rounded-full bg-[#dc143c] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-xs whitespace-nowrap">
                        {unpaidFines.length} nieopłacone
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-700">
                        Czyste
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 leading-tight">🚨 Moje mandaty</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {unpaidFines.length > 0
                        ? `Do zapłaty: ${formatPLN(totalUnpaidAmount)}`
                        : `Historia (${allFines.length})`}
                    </p>
                  </div>
                </button>
              </div>

              {/* 5. 🚨 Zgłoś kradzież (Policja online) */}
              <button
                type="button"
                onClick={() => {
                  setView('theft_report');
                  setFeedback(null);
                  if (!reportTime) {
                    setReportTime(formatTimeMinutesClock(save.currentTimeMinutes));
                  }
                }}
                className="w-full rounded-2xl bg-white border border-rose-200 hover:border-rose-400 p-3 text-left shadow-xs transition-all cursor-pointer flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 shrink-0">
                    <ShieldAlert className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 leading-tight truncate">
                      🚔 Zgłoś kradzież (e-Policja)
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      Zgłoszenia pojazdu, gotówki ze schowka i zawartości bagażnika
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 shrink-0">
                  {(save.policeTheftReports || []).length} spraw
                </span>
              </button>

              {/* 6. 🛡️ Nieobowiązkowe ubezpieczenie od kradzieży */}
              <button
                type="button"
                onClick={() => {
                  setView('theft_insurance');
                  setFeedback(null);
                }}
                className="w-full rounded-2xl bg-white border border-sky-200 hover:border-sky-400 p-3 text-left shadow-xs transition-all cursor-pointer flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600 shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 leading-tight truncate">
                      🛡️ Ubezpieczenie kradzieżowe
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      Polisy dobrowolne (PZU, Warta, Allianz, Link4) i zgłoszenia szkód
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700 shrink-0">
                  {(save.vehicleTheftPolicies || []).filter((p) => p.status === 'active').length} akt.
                </span>
              </button>
            </div>
          </>
        )}

        {/* ============================================================ */}
        {/* MOJE MANDATY VIEW */}
        {/* ============================================================ */}
        {view === 'fines' && (
          <div className="space-y-3">
            {/* Top Summary Banner */}
            <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Łączna kwota do zapłaty
                  </p>
                  <p
                    className={`font-mono text-lg font-black tabular-nums ${
                      totalUnpaidAmount > 0 ? 'text-[#dc143c]' : 'text-emerald-600'
                    }`}
                  >
                    {formatPLN(totalUnpaidAmount)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Punkty karne
                  </p>
                  <p className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                    {totalPenaltyPoints} / 24 pkt
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[10px] text-slate-600">
                <span>
                  Bank (mBank): <strong className="font-mono text-slate-900">{formatPLN(bankBal)}</strong>
                </span>
                <span className="font-semibold text-[#0b4ea2]">
                  Płatność: Bank / BLIK
                </span>
              </div>
            </div>

            {/* 3 Clear Tabs: Niezapłacone / Zapłacone / Kontrole */}
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200/80 p-1">
              <button
                type="button"
                onClick={() => setFinesTab('unpaid')}
                className={`rounded-lg py-2 px-1.5 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                  finesTab === 'unpaid'
                    ? 'bg-white text-[#dc143c] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                🔴 Do zapłaty ({unpaidFines.length})
              </button>
              <button
                type="button"
                onClick={() => setFinesTab('paid')}
                className={`rounded-lg py-2 px-1.5 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                  finesTab === 'paid'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ✅ Opłacone ({paidFines.length})
              </button>
              <button
                type="button"
                onClick={() => setFinesTab('controls')}
                className={`rounded-lg py-2 px-1.5 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                  finesTab === 'controls'
                    ? 'bg-white text-[#0b4ea2] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                🚔 Kontrole ({policeState.controlHistory.length})
              </button>
            </div>

            {/* Bulk Pay Card if > 1 unpaid fine */}
            {finesTab === 'unpaid' && unpaidFines.length > 1 && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-rose-900">Szybka spłata zbiorcza</span>
                  <span className="rounded-md bg-[#0b4ea2] px-2 py-0.5 text-[10px] font-bold text-white">
                    Bank / BLIK
                  </span>
                </div>
                <button
                  type="button"
                  disabled={bankBal < totalUnpaidAmount - 0.001}
                  onClick={handlePayAllFines}
                  className="w-full min-h-[40px] rounded-xl bg-[#dc143c] hover:bg-rose-700 disabled:bg-slate-300 disabled:text-slate-500 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  💳 Opłać wszystkie mandaty ({formatPLN(totalUnpaidAmount)})
                </button>
              </div>
            )}

            {/* Police Controls & Graphical Mandaty Tab */}
            {finesTab === 'controls' ? (
              <div className="space-y-3">
                {policeState.issuedMandaty.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-0.5">
                      Blankiety mandatów karnych ({policeState.issuedMandaty.length})
                    </p>
                    {policeState.issuedMandaty.map((mandat) => (
                      <div
                        key={mandat.id}
                        className="rounded-2xl bg-white border border-slate-200 shadow-xs p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-mono text-[10px] font-bold text-[#0b4ea2] bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">
                              Seria {mandat.series} nr {mandat.number}
                            </span>
                            <p className="text-xs font-bold text-slate-900 mt-1 leading-snug">
                              {mandat.offenseDescription}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {formatShortDatePL(mandat.issuedDate)} {mandat.issuedTime} · {mandat.location}
                            </p>
                          </div>
                          <span className="font-mono text-xs font-black text-slate-900 shrink-0 tabular-nums">
                            {formatPLN(mandat.amountPln)}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewMandat(mandat)}
                            className="flex-1 min-h-[34px] rounded-xl bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer whitespace-nowrap"
                          >
                            📄 Otwórz mandat
                          </button>
                          <button
                            type="button"
                            disabled={mandat.savedToDocuments}
                            onClick={() => {
                              const res = saveMandatToDocuments(save, mandat.id);
                              onUpdateSave(res.nextState);
                              setFeedback({ ok: true, text: res.message });
                            }}
                            className={`min-h-[34px] rounded-xl px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap ${
                              mandat.savedToDocuments
                                ? 'bg-emerald-50 border border-emerald-200 text-emerald-700 cursor-default'
                                : 'bg-sky-600 hover:bg-sky-700 text-white cursor-pointer'
                            }`}
                          >
                            {mandat.savedToDocuments ? '✓ W dokumentach' : 'Zapisz w dokumentach'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-0.5">
                    Historia kontroli drogowych ({policeState.controlHistory.length})
                  </p>
                  {policeState.controlHistory.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center space-y-1.5">
                      <Siren className="w-7 h-7 text-slate-400 mx-auto" />
                      <p className="text-xs font-bold text-slate-800">Brak odnotowanych kontroli</p>
                      <p className="text-[11px] text-slate-500">
                        Zarejestrowane pomiary radaru, badania AlcoSensor oraz WipeAlyser pojawią się tutaj.
                      </p>
                    </div>
                  ) : (
                    policeState.controlHistory.map((ctrl) => (
                      <div
                        key={ctrl.id}
                        className="rounded-2xl bg-white border border-slate-200 shadow-xs p-3 space-y-1.5 text-[11px]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold text-slate-700">
                            {formatShortDatePL(ctrl.date)} {ctrl.timeLabel}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                              ctrl.resolution === 'mandat_accepted'
                                ? 'bg-amber-100 text-amber-800'
                                : ctrl.resolution === 'mandat_refused_court' || ctrl.resolution === 'arrest_station'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {ctrl.resolution === 'mandat_accepted'
                              ? 'Mandat'
                              : ctrl.resolution === 'mandat_refused_court'
                                ? 'Sąd'
                                : ctrl.resolution === 'arrest_station'
                                  ? 'Zatrzymanie'
                                  : ctrl.resolution === 'warning'
                                    ? 'Pouczenie'
                                    : ctrl.resolution === 'bribe'
                                      ? 'Zamknięta'
                                      : 'Pościg'}
                          </span>
                        </div>
                        <p className="font-bold text-slate-900 leading-snug">{ctrl.summaryText}</p>
                        <p className="text-[10px] text-slate-500">
                          {ctrl.locationLabel} · {ctrl.officerName}
                        </p>
                        {ctrl.radar && (
                          <p className="text-[10px] font-mono text-sky-800 bg-sky-50 border border-sky-200 rounded-lg px-2 py-1">
                            Radar: {ctrl.radar.measuredSpeedKmh}/{ctrl.radar.limitKmh} km/h · Zdjęć: {ctrl.radar.photos.length}
                          </p>
                        )}
                        {ctrl.breathTests && ctrl.breathTests.length > 0 && (
                          <div className="text-[10px] font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 space-y-0.5">
                            {ctrl.breathTests.map((b, i) => (
                              <div key={i}>
                                AlcoSensor #{b.measurementNumber}: <strong>{b.formatted}</strong> ({b.statusLabel})
                              </div>
                            ))}
                          </div>
                        )}
                        {ctrl.drugTest && (
                          <p className="text-[10px] font-mono text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-lg px-2 py-1">
                            WipeAlyser: {ctrl.drugTest.overallOutcome} (
                            {Object.entries(ctrl.drugTest.results)
                              .map(([code, out]) => `${code}:${out}`)
                              .join(', ')}
                            )
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : displayedFines.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center space-y-2">
                <ShieldCheck className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="text-xs font-bold text-slate-800">
                  {finesTab === 'unpaid'
                    ? 'Brak nieopłaconych mandatów!'
                    : 'Brak opłaconych mandatów w historii.'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {finesTab === 'unpaid'
                    ? 'Twoje konto w rejestrze mandatów jest całkowicie uregulowane.'
                    : 'Tutaj pojawią się potwierdzenia wszystkich uregulowanych kar.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {displayedFines.map((fine) => {
                  const canPayBank = bankBal >= fine.amount - 0.001;
                  const ticketRef =
                    fine.ticketNumber || `MND/${fine.issuedDate.slice(0, 4)}/${fine.id.slice(-4).toUpperCase()}`;
                  const authority = fine.authority || 'Policja / Sąd Rejonowy';
                  const location = fine.location || 'Teren miasta / Jurysdykcja PL';
                  const pts = fine.penaltyPoints ?? 0;
                  const linkedMandat = policeState.issuedMandaty.find(
                    (m) => m.linkedFineId === fine.id || `${m.series} ${m.number}` === fine.ticketNumber
                  );

                  return (
                    <div
                      key={fine.id}
                      className="rounded-2xl bg-white border border-slate-200 shadow-xs p-3.5 space-y-2.5"
                    >
                      {/* Top row: Offense + Status */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                              {ticketRef}
                            </span>
                            {pts > 0 && (
                              <span className="font-mono text-[10px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                                +{pts} pkt karnych
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-slate-900 leading-snug pt-0.5">
                            {fine.reason}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase shrink-0 ${
                            fine.paid
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-rose-100 text-[#dc143c]'
                          }`}
                        >
                          {fine.paid ? 'Zapłacony' : 'Niezapłacony'}
                        </span>
                      </div>

                      {/* Official Ticket Metadata */}
                      <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-[10px]">
                        <div>
                          <span className="text-slate-400 block">Organ wystawiający</span>
                          <span className="font-semibold text-slate-800">{authority}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-400 block">Kwota mandatu</span>
                          <span className="font-mono text-xs font-black text-slate-900 tabular-nums">
                            {formatPLN(fine.amount)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-slate-600">
                          <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>Wystawiono: {formatShortDatePL(fine.issuedDate)}</span>
                        </div>
                        <div className="flex items-center justify-end gap-1 text-slate-600">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{location}</span>
                        </div>
                      </div>

                      {linkedMandat && (
                        <button
                          type="button"
                          onClick={() => setPreviewMandat(linkedMandat)}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-800 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#0b4ea2]" />
                          Otwórz dokument mandatu (Seria {linkedMandat.series} nr {linkedMandat.number})
                        </button>
                      )}

                      {/* Payment Footer */}
                      {!fine.paid ? (
                        <div className="space-y-1.5">
                          <p className="text-[10px] text-rose-600 font-semibold">
                            Termin płatności: {formatShortDatePL(fine.dueDate)}
                          </p>
                          <button
                            type="button"
                            disabled={!canPayBank}
                            onClick={() => handlePaySingleFine(fine.id)}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0b4ea2] hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed px-3 py-2 text-[11px] font-bold text-white cursor-pointer"
                          >
                            <Landmark className="w-3.5 h-3.5 shrink-0" />
                            Opłać przez Bank / BLIK ({formatPLN(fine.amount)})
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[10px] text-emerald-800">
                          <span className="inline-flex items-center gap-1 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            Opłacono: {formatShortDatePL(fine.paidDate || fine.issuedDate)}
                          </span>
                          <span className="font-semibold text-emerald-700">
                            {getPaymentMethodLabel(fine.paymentMethod)}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* MOJE POJAZDY VIEW */}
        {/* ============================================================ */}
        {view === 'vehicles' && (
          <div className="space-y-2.5">
            {(save.ownedCars || []).length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center space-y-2">
                <Car className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-xs font-bold text-slate-800">Brak zarejestrowanych pojazdów</p>
                <p className="text-[11px] text-slate-500">
                  Kup auto w salonie na mapie „Na żywo” lub na OLX, aby pojawiło się w CEPiK.
                </p>
              </div>
            ) : (
              (save.ownedCars || []).map((c) => (
                <div
                  key={c.id}
                  className={`rounded-2xl shadow-xs p-3.5 space-y-2 border ${
                    c.confiscatedByPolice
                      ? 'bg-red-50/70 border-red-300'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">
                        {c.config.brand} {c.config.modelName}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Rok prod. {c.year} · {c.config.hp} KM · {c.config.engineLabel}
                      </p>
                    </div>
                    <span className="rounded-md border border-slate-300 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-black text-slate-900">
                      {c.plateNumber}
                    </span>
                  </div>

                  {c.confiscatedByPolice && (
                    <div className="rounded-lg bg-red-600/10 border border-red-400 px-2.5 py-2 space-y-1.5 text-[10px] text-red-800">
                      <p className="font-extrabold">
                        🚔 ZAREKWIROWANY PRZEZ POLICJĘ (Przepadek / Dowód)
                      </p>
                      {c.confiscatedReason && (
                        <p className="text-red-700 leading-snug">{c.confiscatedReason}</p>
                      )}
                      {c.confiscatedDate && (
                        <p className="font-mono text-[9px] text-red-600">
                          Data zajęcia: {formatShortDatePL(c.confiscatedDate)} · Pojazd trwale wyłączony z użytku i sprzedaży
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const next = clearJudicialDrivingBanAndCase(save);
                          onUpdateSave(next);
                          setFeedback({
                            ok: true,
                            text: 'Anulowano sądowy zakaz i sprawę w mSĄD. Samochód wrócił do garażu, a prawo jazdy Kat. B zostało przywrócone.',
                          });
                        }}
                        className="w-full min-h-[34px] rounded-lg bg-red-700 hover:bg-red-600 text-white px-2.5 py-1.5 text-[10px] font-extrabold cursor-pointer shadow-xs transition-colors"
                      >
                        🚗 Odzyskaj samochód do garażu i anuluj zakaz
                      </button>
                    </div>
                  )}

                  {c.vehicleStatus === 'skradziony' && !c.confiscatedByPolice && (
                    <div className="rounded-lg bg-rose-100 border border-rose-400 px-2.5 py-2 space-y-1.5 text-[10px] text-rose-900">
                      <p className="font-extrabold">
                        🚨 STATUS CEPiK: SKRADZIONY {c.stolenDate ? `(${formatShortDatePL(c.stolenDate)})` : ''}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setReportVehicleId(c.id);
                          setReportKind('caly_pojazd');
                          setReportBrand(c.config.brand);
                          setReportModel(c.config.modelName);
                          setReportPlate(c.plateNumber);
                          setReportColor(c.config.paintName || 'Czarny');
                          setReportLocation(c.stolenLocation || c.parkedAtZoneLabel || 'Miasto');
                          setReportTime(
                            typeof c.stolenTimeMinutes === 'number'
                              ? formatTimeMinutesClock(c.stolenTimeMinutes)
                              : formatTimeMinutesClock(save.currentTimeMinutes)
                          );
                          setReportItems(
                            [
                              'Cały pojazd',
                              c.stashedCash ? `Gotówka: ${formatPLN(c.stashedCash)}` : '',
                              c.trunkItems?.length ? `Przedmioty (${c.trunkItems.length} poz.)` : '',
                            ]
                              .filter(Boolean)
                              .join(', ')
                          );
                          setView('theft_report');
                        }}
                        className="w-full rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1.5 text-[10px] font-extrabold cursor-pointer"
                      >
                        🚔 Zgłoś kradzież na Policję
                      </button>
                    </div>
                  )}

                  {c.isStolenUnregistered && !c.confiscatedByPolice && (
                    <div className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-[10px] font-bold text-rose-700 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      POJAZD NIEZAREJESTROWANY / POSZUKIWANY (kradziony)
                    </div>
                  )}

                  <div className="grid grid-cols-4 gap-1.5 text-[10px] bg-slate-50 rounded-xl p-2 text-center">
                    <div>
                      <span className="text-slate-400 block">Przebieg</span>
                      <span className="font-mono tabular-nums font-bold text-slate-800">
                        {Math.round(c.mileageKm).toLocaleString('pl-PL')} km
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Paliwo</span>
                      <span className="font-mono tabular-nums font-bold text-slate-800">
                        {Math.round(c.fuelPct ?? 100)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Stan tech.</span>
                      <span className="font-mono tabular-nums font-bold text-slate-800">
                        {Math.round(c.techPct ?? 100)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Opony</span>
                      <span
                        className={`font-mono tabular-nums font-bold ${
                          (c.tireHealthPct ?? 100) < 40 ? 'text-rose-600' : 'text-slate-800'
                        }`}
                      >
                        {Math.round(c.tireHealthPct ?? 100)}%
                      </span>
                    </div>
                  </div>
                  {(c.registrationDetained || c.drivingProhibited) && !c.confiscatedByPolice && (
                    <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2.5 space-y-2 text-[10px] text-amber-950">
                      <div className="font-extrabold flex items-center gap-1.5 text-amber-900">
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span>
                          {c.registrationDetained
                            ? 'ZATRZYMANY DOWÓD REJESTRACYJNY'
                            : 'ZAKAZ DALSZEJ JAZDY'}
                          {c.registrationDetained && c.drivingProhibited ? ' + ZAKAZ JAZDY' : ''}
                        </span>
                      </div>
                      {(c.registrationDetainedReason || c.drivingProhibitedReason) && (
                        <p className="text-amber-900 leading-snug">
                          {c.registrationDetainedReason || c.drivingProhibitedReason}
                        </p>
                      )}
                      {c.registrationDetained ? (
                        <button
                          type="button"
                          onClick={() => {
                            const res = recoverDetainedRegistration(save, c.id, 'bank');
                            if (res.error) {
                              setFeedback({ ok: false, text: res.error });
                            } else {
                              onUpdateSave(res.nextState);
                              setFeedback({
                                ok: true,
                                text:
                                  res.message ||
                                  'Odebrano dowód rejestracyjny i przywrócono pojazd do ruchu.',
                              });
                            }
                          }}
                          className="w-full min-h-[38px] rounded-lg bg-amber-700 hover:bg-amber-600 text-white px-2.5 py-1.5 text-[10px] font-extrabold cursor-pointer transition-colors"
                        >
                          Odbierz dowód po przeglądzie (250 zł)
                        </button>
                      ) : (
                        <p className="text-[10px] text-amber-800 font-semibold">
                          Napraw pojazd w warsztacie / ASO (min. 75% stanu tech.), aby znieść zakaz jazdy.
                        </p>
                      )}
                    </div>
                  )}
                  {!c.isStolenUnregistered && !c.confiscatedByPolice && (
                    <div
                      className={`rounded-lg px-2.5 py-1 text-[10px] font-bold flex items-center justify-between ${
                        c.acPolicyActive
                          ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                          : 'bg-rose-50 border border-rose-200 text-rose-700'
                      }`}
                    >
                      <span>
                        {c.acPolicyActive
                          ? `🛡️ Obowiązkowe AC: AKTYWNE`
                          : '⚠️ Obowiązkowe AC: BRAK (opłać w Garażu!)'}
                      </span>
                      {c.acPolicyActive && c.acPaidUntilDate && (
                        <span className="font-mono text-[9px]">
                          do {formatShortDatePL(c.acPaidUntilDate)}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}

            {(save.impoundedCars || []).length > 0 && (
              <div className="rounded-2xl bg-rose-50/70 border border-rose-300 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-rose-900 flex items-center gap-1.5">
                    <Siren className="w-4 h-4 text-rose-600 shrink-0" />
                    Parking Policyjny — Pojazdy odholowane ({(save.impoundedCars || []).length})
                  </p>
                </div>
                <div className="space-y-2">
                  {(save.impoundedCars || []).map((imp) => (
                    <div
                      key={imp.id}
                      className="rounded-xl bg-white border border-rose-200 p-2.5 space-y-1.5 text-[10px]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-extrabold text-slate-900 text-[11px]">
                            {imp.car.config.brand} {imp.car.config.modelName}
                          </p>
                          <p className="text-slate-500">
                            Odholowano: {formatShortDatePL(imp.impoundedDate)}
                          </p>
                        </div>
                        <span className="rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 font-mono font-black text-slate-800">
                          {imp.car.plateNumber}
                        </span>
                      </div>
                      <p className="text-rose-800 leading-snug">{imp.reason}</p>
                      <button
                        type="button"
                        onClick={() => {
                          const res = recoverImpoundedCar(save, imp.id, 'bank');
                          if (res.error) {
                            setFeedback({ ok: false, text: res.error });
                          } else {
                            onUpdateSave(res.nextState);
                            setFeedback({
                              ok: true,
                              text:
                                res.message ||
                                `Wykupiono pojazd ${imp.car.plateNumber} z Parkingu Policyjnego.`,
                            });
                          }
                        }}
                        className="w-full min-h-[38px] rounded-lg bg-[#0b4ea2] hover:bg-blue-800 text-white px-3 py-1.5 text-[10px] font-extrabold cursor-pointer transition-colors"
                      >
                        Wykup z Parkingu Policyjnego ({formatPLN(imp.releaseFee)})
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* ZGŁOŚ KRADZIEŻ (E-POLICJA) VIEW */}
        {/* ============================================================ */}
        {view === 'theft_report' && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-slate-900">
                  🚔 Zgłoszenie kradzieży (e-Policja)
                </p>
                <button
                  type="button"
                  onClick={() => setView('home')}
                  className="text-[11px] font-bold text-blue-600 cursor-pointer inline-flex items-center gap-0.5"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Wróć
                </button>
              </div>

              {(save.ownedCars || []).some((c) => c.vehicleStatus === 'skradziony' || Boolean(c.lastContentsTheft)) && (
                <select
                  value={reportVehicleId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setReportVehicleId(id);
                    const match = (save.ownedCars || []).find((c) => c.id === id);
                    if (match) {
                      setReportKind(match.vehicleStatus === 'skradziony' ? 'caly_pojazd' : 'zawartosc_i_gotowka');
                      setReportBrand(match.config.brand);
                      setReportModel(match.config.modelName);
                      setReportPlate(match.plateNumber);
                      setReportColor(match.config.paintName || 'Czarny');
                      setReportLocation(match.stolenLocation || match.lastContentsTheft?.location || match.parkedAtZoneLabel || 'Miasto');
                      setReportTime(
                        typeof match.stolenTimeMinutes === 'number'
                          ? formatTimeMinutesClock(match.stolenTimeMinutes)
                          : match.lastContentsTheft
                            ? formatTimeMinutesClock(match.lastContentsTheft.timeMinutes)
                            : formatTimeMinutesClock(save.currentTimeMinutes)
                      );
                      setReportItems(
                        match.vehicleStatus === 'skradziony'
                          ? 'Cały pojazd'
                          : [
                              match.lastContentsTheft?.stolenCashPln ? `Gotówka: ${formatPLN(match.lastContentsTheft.stolenCashPln)}` : '',
                              match.lastContentsTheft?.stolenItemsSummary || '',
                            ]
                              .filter(Boolean)
                              .join('; ')
                      );
                    }
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-2 text-[11px] text-slate-900"
                >
                  <option value="">-- Wybierz pojazd do auto-uzupełnienia --</option>
                  {(save.ownedCars || [])
                    .filter((c) => c.vehicleStatus === 'skradziony' || Boolean(c.lastContentsTheft))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.config.brand} {c.config.modelName} ({c.plateNumber})
                      </option>
                    ))}
                </select>
              )}

              <select
                value={reportKind}
                onChange={(e) => setReportKind(e.target.value as PoliceTheftKind)}
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-[11px] text-slate-900"
              >
                <option value="caly_pojazd">Kradzież całego pojazdu</option>
                <option value="zawartosc_i_gotowka">Kradzież gotówki i przedmiotów</option>
                <option value="gotowka_ze_schowka">Kradzież gotówki ze schowka</option>
                <option value="przedmioty_z_bagaznika">Kradzież przedmiotów z bagażnika</option>
              </select>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={reportBrand}
                  onChange={(e) => setReportBrand(e.target.value)}
                  placeholder="Marka"
                  className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900"
                />
                <input
                  type="text"
                  value={reportModel}
                  onChange={(e) => setReportModel(e.target.value)}
                  placeholder="Model"
                  className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900"
                />
                <input
                  type="text"
                  value={reportPlate}
                  onChange={(e) => setReportPlate(e.target.value)}
                  placeholder="Rejestracja"
                  className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-[11px] font-mono text-slate-900"
                />
                <input
                  type="text"
                  value={reportColor}
                  onChange={(e) => setReportColor(e.target.value)}
                  placeholder="Kolor"
                  className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={reportLocation}
                  onChange={(e) => setReportLocation(e.target.value)}
                  placeholder="Miejsce kradzieży"
                  className="col-span-2 rounded-xl border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900"
                />
                <input
                  type="text"
                  value={reportTime}
                  onChange={(e) => setReportTime(e.target.value)}
                  placeholder="Godzina"
                  className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900"
                />
              </div>

              <textarea
                rows={2}
                value={reportItems}
                onChange={(e) => setReportItems(e.target.value)}
                placeholder="Opis skradzionego mienia / gotówki..."
                className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900"
              />

              <button
                type="button"
                onClick={() => {
                  const res = submitPoliceTheftReport(save, {
                    reportChannel: 'telefon_mobywatel',
                    theftKind: reportKind,
                    vehicleId: reportVehicleId || undefined,
                    brand: reportBrand,
                    modelName: reportModel,
                    plateNumber: reportPlate,
                    colorName: reportColor,
                    incidentLocation: reportLocation,
                    incidentTimeLabel: reportTime,
                    stolenDescription: reportItems,
                  });
                  if (res.error) {
                    setFeedback({ ok: false, text: res.error });
                    return;
                  }
                  onUpdateSave(res.nextState);
                  setFeedback({
                    ok: true,
                    text: res.message || 'Złożono elektroniczne zawiadomienie o kradzieży.',
                  });
                }}
                className="w-full rounded-xl bg-[#0b4ea2] hover:bg-blue-800 px-3 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Wyślij zgłoszenie na Policję
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Rejestr zgłoszonych spraw ({(save.policeTheftReports || []).length})
              </p>
              {(save.policeTheftReports || []).length === 0 ? (
                <div className="rounded-2xl bg-white border border-slate-200 p-4 text-center text-xs text-slate-500">
                  Brak złożonych zgłoszeń kradzieży.
                </div>
              ) : (
                (save.policeTheftReports || []).map((rep) => (
                  <div
                    key={rep.id}
                    className="rounded-2xl bg-white border border-slate-200 p-3 space-y-1 text-[11px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#0b4ea2]">{rep.caseNumber}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-slate-700">
                        {rep.status === 'przyjete'
                          ? 'Przyjęte'
                          : rep.status === 'w_toku'
                            ? 'W toku'
                            : rep.status === 'odnaleziono'
                              ? 'Odnaleziono'
                              : 'Nie odnaleziono'}
                      </span>
                    </div>
                    <p className="font-bold text-slate-900">
                      {rep.brand} {rep.modelName} ({rep.plateNumber})
                    </p>
                    <p className="text-slate-500">
                      {rep.incidentLocation} · {formatShortDatePL(rep.filedDate)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* UBEZPIECZENIE OD KRADZIEŻY VIEW */}
        {/* ============================================================ */}
        {view === 'theft_insurance' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-slate-900">
                🛡️ Polisy od kradzieży i szkody
              </p>
              <button
                type="button"
                onClick={() => setView('home')}
                className="text-[11px] font-bold text-blue-600 cursor-pointer inline-flex items-center gap-0.5"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Wróć
              </button>
            </div>
            <VehicleTheftInsurancePanel
              save={save}
              onUpdateSave={onUpdateSave}
              onNotify={(ok, text) => setFeedback({ ok, text })}
              compact
            />
          </div>
        )}

        {/* ============================================================ */}
        {/* SPRAWDŹ SWOJE WYROKI VIEW */}
        {/* ============================================================ */}
        {view === 'verdicts' && (
          <div className="space-y-2.5">
            {mergeInfo.canMerge && (
              <div className="rounded-2xl border-2 border-amber-400 bg-slate-900 p-3 text-white shadow-xs space-y-2">
                <p className="text-xs font-black text-amber-300">
                  ⚖️ Wykryto kilka aktywnych wyroków ({mergeInfo.count})
                </p>
                <p className="text-[11px] text-slate-200 leading-snug">
                  {mergeInfo.summary}. Możesz połączyć je natychmiast w jeden <strong>Wyrok łączny (Art. 85 k.k.)</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    let working = save;
                    let msg = 'Połączono wszystkie aktywne wyroki w jeden wyrok łączny!';
                    for (let i = 0; i < 3; i++) {
                      const res = mergeMultipleLegalSentences(working);
                      if (!res.merged) break;
                      working = res.nextState;
                      if (res.message) msg = res.message;
                    }
                    onUpdateSave(working);
                    setFeedback({ ok: true, text: msg });
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-all cursor-pointer"
                >
                  ⚖️ Połącz wszystkie wyroki w jeden
                </button>
              </div>
            )}

            <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#0b4ea2]" />
                  Krajowy Rejestr Karny (KRK)
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                    hasConviction
                      ? 'bg-red-100 text-red-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {hasConviction ? 'Osoba karana' : 'Niekarany'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <span className="text-slate-500 block text-[10px]">Wyroki skazujące</span>
                  <span className="font-mono text-sm font-extrabold tabular-nums text-slate-900">
                    {convictionCount}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <span className="text-slate-500 block text-[10px]">Łączna odsiadka</span>
                  <span className="font-mono text-sm font-extrabold tabular-nums text-slate-900">
                    {save.jailMonthsServed || 0} mies.
                  </span>
                </div>
              </div>

              <div
                className={`rounded-xl border px-2.5 py-2 text-[11px] leading-snug ${
                  hasConviction
                    ? 'border-red-200 bg-red-50 text-red-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                {hasConviction ? (
                  <p>
                    <strong>Praca na etacie zablokowana:</strong> figurujesz w rejestrze KRK.
                    Możesz podejmować wyłącznie <strong>prace dorywcze</strong>.
                  </p>
                ) : (
                  <p>
                    <strong>Czyste zaświadczenie o niekaralności:</strong> możesz podjąć każdą
                    pracę na etacie. Zwykłe mandaty drogowe i umorzenia nie wpisują się do KRK.
                  </p>
                )}
              </div>

              {legal.status === 'POSZUKIWANY' && (
                <div className="rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-[11px] text-orange-900 leading-snug space-y-0.5">
                  <p className="font-extrabold">🚨 Aktywny status POSZUKIWANY</p>
                  <p className="text-[10px] text-orange-800">
                    Aby zgłosić się dobrowolnie (+35% do ugody w mSĄD), udaj się na <strong>Komendę Policji</strong> lub zadzwoń na numer alarmowy <strong>112</strong>.
                  </p>
                </div>
              )}
            </div>

            {/* 3 Tabs: Nowe / W toku / Zakończone */}
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200/80 p-1">
              {[
                { key: 'new' as const, label: `Nowe (${newVerdicts.length})` },
                { key: 'in_progress' as const, label: `W toku (${activeProceedingsCount})` },
                { key: 'completed' as const, label: `Zakończone (${completedVerdicts.length})` },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setVerdictsTab(t.key)}
                  className={`rounded-lg py-1.5 px-1 text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                    verdictsTab === t.key
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB 1: NOWE */}
            {verdictsTab === 'new' && (
              <div className="space-y-2">
                {newVerdicts.length === 0 ? (
                  <div className="rounded-2xl bg-white border border-slate-200 p-4 text-center space-y-1">
                    <ShieldCheck className="w-6 h-6 text-emerald-600 mx-auto" />
                    <p className="text-xs font-bold text-slate-900">Brak nowych wyroków</p>
                    <p className="text-[11px] text-slate-500">
                      Nowe prawomocne wyroki sądowe pojawiają się tutaj natychmiast po orzeczeniu kary.
                    </p>
                  </div>
                ) : (
                  newVerdicts.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-2xl bg-white border border-red-200 p-3.5 space-y-1.5 text-xs shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded">
                          {v.caseNumber}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          {formatShortDatePL(v.issuedDate)}
                        </span>
                      </div>
                      <p className="font-bold text-slate-900 leading-snug">{v.reason}</p>
                      <p className="text-[10px] text-slate-500">{v.courtName}</p>
                      <div className="flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-slate-100 text-[11px]">
                        <span className="font-semibold text-red-700">
                          Wyrok: {formatPrisonDurationDaysPL(v.prisonDays)} więzienia
                        </span>
                        {v.fineAmount && (
                          <span className="font-mono font-bold text-amber-700">
                            + grzywna {formatPLN(v.fineAmount)}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] font-semibold text-red-600">
                        Nowy wpis KRK — praca na etacie zablokowana
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 2: W TOKU */}
            {verdictsTab === 'in_progress' && (
              <div className="space-y-2">
                {pendingCourtCases.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl bg-[#0d1b3e] text-white border border-[#eab308]/50 p-3.5 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold text-[#fde047]">
                        ⚖️ mSĄD · {c.caseNumber}
                      </span>
                      <span className="text-[9px] font-bold uppercase text-amber-200">
                        {c.status === 'under_review' ? 'Analiza dowodów' : 'Oczekuje na obronę'}
                      </span>
                    </div>
                    <p className="font-bold text-white leading-snug">{c.charges[0] || c.summary}</p>
                    <p className="text-[10px] text-slate-300">
                      {c.status === 'under_review'
                        ? `Do wyroku: ${formatLegalRemainingTime(c.reviewRemainingMinutes || 0)}`
                        : 'Otwórz aplikację mSĄD w Smartfonie, aby wybrać linię obrony.'}
                    </p>
                  </div>
                ))}

                {legal.activeInvestigation && (
                  <div className="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 space-y-1 text-xs">
                    <p className="font-bold text-amber-900">🔍 Aktywne postępowanie policyjne</p>
                    <p className="text-[11px] text-amber-800">{legal.activeInvestigation.crimeLabel}</p>
                    <p className="text-[10px] font-mono text-amber-700">
                      Do zakończenia analizy:{' '}
                      {formatLegalRemainingTime(legal.activeInvestigation.remainingMinutes)}
                    </p>
                  </div>
                )}

                {legal.wantedByPolice && (
                  <div className="rounded-2xl bg-orange-50 border border-orange-300 p-3.5 space-y-1 text-xs">
                    <p className="font-bold text-orange-900">🚨 Aktywny list gończy (POSZUKIWANY)</p>
                    <p className="text-[11px] text-orange-800">
                      {legal.wantedReason || 'Zatrzymanie przez patrol grozi więzieniem.'}
                    </p>
                  </div>
                )}

                {legal.pretrialDetention && (
                  <div className="rounded-2xl bg-rose-50 border border-rose-300 p-3.5 space-y-1 text-xs">
                    <p className="font-bold text-rose-900 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      Areszt śledczy — oczekiwanie na proces
                    </p>
                    <p className="text-[11px] text-rose-800">{legal.pretrialDetention.reason}</p>
                    <p className="text-[10px] font-mono text-rose-700">
                      Do rozprawy:{' '}
                      {formatLegalRemainingTime(legal.pretrialDetention.remainingMinutes)}
                    </p>
                  </div>
                )}

                {inProgressVerdicts.map((v) => {
                  const linkedSuspended =
                    v.outcomeType === 'suspended'
                      ? suspendedSentences.find(
                          (s) => s.verdictId === v.id || s.id === v.suspendedId
                        )
                      : undefined;
                  const isSusp = v.outcomeType === 'suspended';
                  return (
                    <div
                      key={v.id}
                      className={`rounded-2xl bg-white border p-3.5 space-y-1.5 text-xs shadow-xs ${
                        isSusp ? 'border-amber-300' : 'border-rose-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${
                            isSusp
                              ? 'text-amber-800 bg-amber-50 border-amber-200'
                              : 'text-rose-700 bg-rose-50 border-rose-200'
                          }`}
                        >
                          {v.caseNumber}
                        </span>
                        <span
                          className={`text-[10px] font-bold ${
                            isSusp ? 'text-amber-800' : 'text-rose-700'
                          }`}
                        >
                          {isSusp ? 'Wyrok w zawieszeniu' : 'Odsiadka w toku'}
                        </span>
                      </div>
                      <p className="font-bold text-slate-900 leading-snug">{v.reason}</p>
                      <p className="text-[10px] text-slate-500">
                        {v.courtName} · wydano {formatShortDatePL(v.issuedDate)}
                      </p>
                      {v.appealNote && (
                        <p className="text-[10px] font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-lg px-2 py-1">
                          {v.appealNote}
                        </p>
                      )}
                      {isSusp ? (
                        <div className="space-y-0.5">
                          {v.probationLabel && (
                            <p className="text-[10px] font-semibold text-amber-900">
                              {v.probationLabel}
                            </p>
                          )}
                          {linkedSuspended && (
                            <p className="text-[10px] font-mono font-bold text-amber-800 tabular-nums">
                              Wyrok w zawieszeniu: pozostało{' '}
                              {formatProbationRemainingTime(linkedSuspended.probationRemainingMinutes)}
                            </p>
                          )}
                        </div>
                      ) : (
                        legal.prisonSentence && (
                          <p className="text-[10px] font-mono font-semibold text-rose-700">
                            Pozostało kary:{' '}
                            {formatLegalRemainingTime(legal.prisonSentence.remainingMinutes)}
                          </p>
                        )
                      )}
                    </div>
                  );
                })}

                {activeProceedingsCount === 0 && (
                  <div className="rounded-2xl bg-white border border-slate-200 p-4 text-center space-y-1">
                    <ShieldCheck className="w-6 h-6 text-emerald-600 mx-auto" />
                    <p className="text-xs font-bold text-slate-900">Brak spraw w toku</p>
                    <p className="text-[11px] text-slate-500">
                      Nie toczy się obecnie żadne postępowanie ani odbywanie kary.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: ZAKOŃCZONE */}
            {verdictsTab === 'completed' && (
              <div className="space-y-2">
                {completedVerdicts.length === 0 ? (
                  <div className="rounded-2xl bg-white border border-slate-200 p-4 text-center space-y-1">
                    <ShieldCheck className="w-6 h-6 text-emerald-600 mx-auto" />
                    <p className="text-xs font-bold text-slate-900">Brak zakończonych spraw</p>
                    <p className="text-[11px] text-slate-500">
                      Odbyte wyroki oraz umorzone dochodzenia pojawiają się w tej zakładce.
                    </p>
                  </div>
                ) : (
                  completedVerdicts.map((v) => (
                    <div
                      key={v.id}
                      className={`rounded-2xl bg-white border p-3.5 space-y-1.5 text-xs shadow-xs ${
                        v.isConviction ? 'border-rose-200' : 'border-emerald-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${
                            v.isConviction
                              ? 'text-rose-700 bg-rose-50 border-rose-200'
                              : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                          }`}
                        >
                          {v.caseNumber}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          Zakończono: {formatShortDatePL(v.completedDate || v.issuedDate)}
                        </span>
                      </div>
                      <p className="font-bold text-slate-900 leading-snug">{v.reason}</p>
                      <p className="text-[10px] text-slate-500">{v.courtName}</p>
                      {v.appealNote && (
                        <p className="text-[10px] font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-lg px-2 py-1">
                          {v.appealNote}
                        </p>
                      )}
                      {v.isConviction ? (
                        <p
                          className={`text-[10px] font-semibold pt-1 border-t border-slate-100 ${
                            v.outcomeType === 'parole' ? 'text-teal-700' : 'text-rose-700'
                          }`}
                        >
                          {v.revoked
                            ? `Wyrok w zawieszeniu odwieszony (${formatPrisonDurationDaysPL(v.prisonDays)} doliczone do odsiadki) · Wpis w KRK`
                            : v.outcomeType === 'parole'
                              ? `Wyrok odbyty warunkowo (przedterminowe zwolnienie po połowie kary · ${v.probationLabel || 'okres próby'}) · Wpis KRK`
                              : v.outcomeType === 'suspended'
                                ? `Zakończony okres próby (${v.probationLabel || `${formatPrisonDurationDaysPL(v.prisonDays)} w zawieszeniu`}) · Wpis KRK`
                                : `Wyrok odbyty (${formatPrisonDurationDaysPL(v.prisonDays)}) · Wpis w KRK nadal blokuje pracę na etacie`}
                        </p>
                      ) : (
                        <p className="text-[10px] font-semibold text-emerald-700 pt-1 border-t border-slate-100">
                          {v.outcomeType === 'acquitted'
                            ? 'Uniewinnienie w mSĄD — brak wpisu w KRK'
                            : v.outcomeType === 'fine_only'
                              ? `Zamiana kary na grzywnę sądową (${formatPLN(v.fineAmount || 0)}) — brak wpisu w KRK`
                              : 'Sprawa umorzona — nie blokuje pracy na etacie'}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* mPRAWO JAZDY / ZDOBĄDŹ UPRAWNIENIA VIEW */}
        {/* ============================================================ */}
        {view === 'license' && (
          <div className="space-y-3">
            {activeDrivingBan ? (
              <div className="space-y-3">
                <div className="rounded-2xl bg-gradient-to-br from-rose-50 via-red-50 to-rose-100 border-2 border-red-500 shadow-sm p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-red-200 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-red-700 px-1.5 py-0.5 text-[10px] font-black text-white">
                        PL
                      </span>
                      <span className="text-xs font-extrabold uppercase tracking-wide text-red-950">
                        mPrawo jazdy Kat. B
                      </span>
                    </div>
                    <span className="rounded-full bg-red-600 px-2 py-0.5 text-[9px] font-black text-white uppercase">
                      COFNIĘTE
                    </span>
                  </div>

                  {/* Official Red Judicial Driving Ban Stamp */}
                  <div className="rounded-xl border-2 border-dashed border-red-600 bg-red-600/10 px-3 py-2.5 text-center space-y-1">
                    <p className="text-[11px] font-black uppercase tracking-wide text-red-700 leading-tight">
                      🚫 COFNIĘTE — AKTYWNY SĄDOWY ZAKAZ PROWADZENIA POJAZDÓW
                    </p>
                    <p className="text-[10px] font-mono font-bold text-red-800">
                      {activeDrivingBan.lifetime
                        ? 'ZAKAZ DOŻYWOTNI'
                        : `Obowiązuje do: ${formatShortDatePL(activeDrivingBan.untilDate || save.currentDate)} (${activeDrivingBan.months} mies.)`}
                    </p>
                  </div>

                  <div className="space-y-1 text-xs">
                    <p className="text-[10px] text-red-700/80">1–2. Imię i nazwisko</p>
                    <p className="font-extrabold text-red-950">{save.playerName}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-[10px] text-red-700/80">Sygnatura mSĄD</p>
                      <p className="font-mono font-bold text-red-950">{activeDrivingBan.caseNumber}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-red-700/80">Data orzeczenia</p>
                      <p className="font-mono font-bold text-red-950">
                        {formatShortDatePL(activeDrivingBan.issuedDate)}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-white/80 border border-red-200 p-2.5 space-y-1 text-[11px] text-red-900">
                    <p className="font-bold">Podstawa cofnięcia uprawnień:</p>
                    <p className="leading-snug">{activeDrivingBan.reason}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const next = clearJudicialDrivingBanAndCase(save, activeDrivingBan.caseNumber);
                      onUpdateSave(next);
                      setFeedback({
                        ok: true,
                        text: 'Sądowy zakaz prowadzenia i sprawa w mSĄD zostały anulowane. Przywrócono prawo jazdy Kat. B i zwrócono auto do garażu.',
                      });
                    }}
                    className="w-full min-h-[40px] rounded-xl bg-red-700 hover:bg-red-600 text-white px-3 py-2 text-xs font-extrabold cursor-pointer shadow-sm transition-colors"
                  >
                    ⚖️ Anuluj sądowy zakaz i sprawę (Przywróć Kat. B i auto)
                  </button>
                </div>

                <div className="rounded-2xl bg-red-950 text-red-100 border border-red-700 p-3.5 space-y-1.5 text-[11px]">
                  <p className="font-extrabold text-red-200 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
                    Ostrzeżenie z Art. 244 KK i Art. 178a § 4 KK
                  </p>
                  <p className="leading-relaxed text-red-100/90">
                    Podczas trwania sądowego zakazu nie możesz przystąpić do egzaminu WORD ani wyrobić prawa jazdy.
                    Złamanie zakazu i ponowna jazda pod wpływem alkoholu kończy się <strong>obowiązkowym więzieniem (6 miesięcy – 3 lata)</strong> bez możliwości zawieszenia kary oraz dożywotnim zakazem!
                  </p>
                </div>
              </div>
            ) : activeSuspension ? (
              <div className="rounded-2xl bg-gradient-to-br from-amber-50 via-rose-50 to-amber-100 border-2 border-amber-500 shadow-sm p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-amber-200 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-amber-700 px-1.5 py-0.5 text-[10px] font-black text-white">
                      PL
                    </span>
                    <span className="text-xs font-extrabold uppercase tracking-wide text-amber-950">
                      mPrawo jazdy Kat. B
                    </span>
                  </div>
                  <span className="rounded-full bg-amber-600 px-2 py-0.5 text-[9px] font-black text-white uppercase">
                    ZATRZYMANE NA 3 MIES.
                  </span>
                </div>
                <div className="rounded-xl border-2 border-dashed border-amber-600 bg-amber-500/10 px-3 py-2.5 text-center space-y-1">
                  <p className="text-[11px] font-black uppercase tracking-wide text-amber-900">
                    ⏸️ ADMINISTRACYJNE ZATRZYMANIE PRAWA JAZDY (3 MIESIĄCE)
                  </p>
                  <p className="text-[10px] font-mono font-bold text-amber-800">
                    Do dnia: {formatShortDatePL(activeSuspension.untilDate)} (
                    {Math.max(
                      1,
                      Math.ceil(
                        (Date.parse(activeSuspension.untilDate) - Date.parse(save.currentDate)) /
                          86400000
                      )
                    )}{' '}
                    dni)
                  </p>
                </div>
                <p className="text-[11px] text-amber-950 leading-relaxed">
                  <strong>Powód:</strong> {activeSuspension.reason}. Uprawnienia zostaną automatycznie przywrócone po upływie 3 miesięcy. Do tego czasu nie możesz przystępować do egzaminu WORD ani legalnie prowadzić auta.
                </p>
              </div>
            ) : hasAnyLicense ? (
              <div className="rounded-2xl bg-gradient-to-br from-white via-rose-50/40 to-blue-50/60 border border-slate-300 shadow-sm p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#0b4ea2] px-1.5 py-0.5 text-[10px] font-black text-white">
                      PL
                    </span>
                    <span className="text-xs font-extrabold uppercase tracking-wide text-slate-900">
                      Prawo Jazdy
                    </span>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    WAŻNE
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <SaveCharacterAvatar
                    save={save}
                    variant="portrait"
                    hideGear
                    className="h-12 w-10 rounded-lg border border-slate-300"
                  />
                  <div className="space-y-1 text-xs min-w-0">
                    <p className="text-[10px] text-slate-500">1–2. Imię i nazwisko</p>
                    <p className="font-extrabold text-slate-900 truncate">{save.playerName}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-[10px] text-slate-500">3. Data urodzenia</p>
                    <p className="font-mono font-bold text-slate-800">
                      {formatShortDatePL(save.birthDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">4a. Data wydania</p>
                    <p className="font-mono font-bold text-slate-800">
                      {formatShortDatePL(latestIssuedDate)}
                    </p>
                  </div>
                  <div className="col-span-2 flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                    <div>
                      <p className="text-[10px] text-slate-500">4d. Numer PESEL</p>
                      <p className="font-mono font-bold tabular-nums text-slate-900 select-text">
                        {pesel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyPesel()}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                        peselCopied
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {peselCopied ? (
                        <>
                          <Check className="w-3 h-3 shrink-0" />
                          <span>Skopiowano</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 shrink-0" />
                          <span>Kopiuj</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 block">9. Kategorie</span>
                    <span className="font-mono font-black text-[#0b4ea2]">
                      {earnedCategories.map((c) => formatLicenseCategoryCode(c)).join(' · ')}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 block">Aktywne pkt karne</span>
                    <span
                      className={`font-mono font-black ${
                        totalPenaltyPoints >= 20 ? 'text-rose-600' : 'text-slate-900'
                      }`}
                    >
                      {totalPenaltyPoints} / 24 pkt
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#0b4ea2] shrink-0" />
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-900">
                      Uprawnienia kierowcy — System MORD
                    </h4>
                    <p className="text-[10px] text-slate-500">
                      Twój dokładny wiek: <strong className="text-slate-700">{exactAgeLabel}</strong>
                    </p>
                  </div>
                </div>

                {readyDocs.map((doc) => {
                  const spec = DRIVING_LICENSE_CATEGORIES[doc.category];
                  const ageCheck = evaluateLicenseAgeEligibility(
                    save.birthDate,
                    save.currentDate,
                    spec.minAgeYears
                  );
                  return (
                    <div
                      key={doc.category}
                      className={`rounded-xl border p-3 space-y-1 text-[11px] ${
                        ageCheck.canPickupDocument
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      <p className="font-extrabold">
                        {ageCheck.canPickupDocument
                          ? `Dokument kat. ${spec.displayCode} gotowy do odbioru!`
                          : `Blankiet kat. ${spec.displayCode} wydrukowany — oczekiwanie na ${spec.minAgeYears}. urodziny`}
                      </p>
                      <p>
                        {ageCheck.canPickupDocument
                          ? 'Odbierz dokument w aplikacji MORD lub w Biurze MORD, aby pojawił się w mObywatelu.'
                          : `Egzamin zdany! Odbiór gotowego dokumentu odblokuje się po ukończeniu ${spec.minAgeYears} lat (od ${formatDatePL(ageCheck.fullMinAgeDate)}, pozostało ${ageCheck.daysUntilFullAge} dni).`}
                      </p>
                    </div>
                  );
                })}

                {processingDocs.map((doc) => {
                  const minsLeft = getMordDocumentMinutesRemaining(save, doc.category);
                  const spec = DRIVING_LICENSE_CATEGORIES[doc.category];
                  return (
                    <div
                      key={doc.category}
                      className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-1 text-[11px] text-amber-900"
                    >
                      <p className="font-extrabold">
                        Trwa wydawanie dokumentu Prawa Jazdy kat. {spec.displayCode}
                      </p>
                      <p>
                        Egzamin państwowy zdany! Pozostało{' '}
                        <strong className="font-mono">{minsLeft} min</strong> czasu w grze do zakończenia druku blankietu.
                      </p>
                    </div>
                  );
                })}

                <div className="space-y-2 rounded-xl bg-slate-50 border border-slate-200 p-3 text-[11px] text-slate-700">
                  <p className="font-bold text-slate-900">
                    Zasady zapisu na kurs/egzamin (-3 miesiące przed wiekiem minimalnym):
                  </p>
                  <ul className="space-y-1 text-[10.5px] leading-snug">
                    {DRIVING_LICENSE_CATEGORY_ORDER.map((cat) => {
                      const spec = DRIVING_LICENSE_CATEGORIES[cat];
                      const ageCheck = evaluateLicenseAgeEligibility(
                        save.birthDate,
                        save.currentDate,
                        spec.minAgeYears
                      );
                      return (
                        <li key={cat} className="flex items-center justify-between gap-2">
                          <span>
                            <strong>Kat. {spec.displayCode}</strong> (od {spec.minAgeYears} lat)
                          </span>
                          <span className={ageCheck.canEnrollAndTakeExam ? 'text-emerald-700 font-bold' : 'text-slate-500'}>
                            {ageCheck.canPickupDocument
                              ? 'Pełny wiek ✓'
                              : ageCheck.canEnrollAndTakeExam
                                ? `Kurs/egzamin OK (od ${ageCheck.enrollMinAgeLabel})`
                                : `Zapis od ${ageCheck.enrollMinAgeLabel}`}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="text-[10px] text-slate-500 pt-1 border-t border-slate-200">
                    Kurs i egzamin państwowy możesz rozpocząć na 3 miesiące przed wymaganym wiekiem, a odbiór dokumentu w MORD następuje po ukończeniu pełnego wieku minimalnego.
                  </p>
                </div>

                {onOpenMordApp && (
                  <button
                    type="button"
                    onClick={onOpenMordApp}
                    className="w-full min-h-[42px] rounded-xl bg-[#0d3b8e] hover:bg-[#092b69] text-white text-xs font-bold cursor-pointer"
                  >
                    Otwórz aplikację MORD
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {previewMandat && (
        <MandatDocumentModal
          mandat={
            policeState.issuedMandaty.find((m) => m.id === previewMandat.id) || previewMandat
          }
          onSaveToDocuments={(mId) => {
            const res = saveMandatToDocuments(save, mId);
            onUpdateSave(res.nextState);
            setFeedback({ ok: true, text: res.message });
          }}
          onClose={() => setPreviewMandat(null)}
        />
      )}
    </div>
  );
};
