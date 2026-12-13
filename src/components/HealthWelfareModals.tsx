import React, { useMemo, useRef, useState } from 'react';
import {
  BedDouble,
  Building2,
  CalendarClock,
  CheckCircle2,
  FileCheck2,
  HeartHandshake,
  MessageSquareText,
  Pill,
  Search,
  Send,
  ShieldAlert,
  ShowerHead,
  Sparkles,
  Stethoscope,
  Utensils,
  WashingMachine,
  X,
} from 'lucide-react';
import { addDaysISO, formatPLN, getExactAge } from '../game/catalog';
import {
  applyAiDoctorResponse,
  bookClinicAppointment,
  buyPharmacyMedication,
  CLINIC_AVAILABLE_HOURS,
  CLINIC_DOCTORS,
  CLINIC_QA_BANK,
  getActivePrescriptionForMed,
  getHealthAndWelfareState,
  getPharmacyStockForDay,
  getShelterDailyCapacity,
  isPlayerHomelessForWelfare,
  MEDICATION_CATEGORIES,
  MedicationCategoryId,
  MEDICATIONS_CATALOG,
  MopsCaseRecord,
  MopsCaseType,
  performShelterAction,
  recordPresetDoctorTurn,
  ShelterActionId,
  SpecialistType,
  submitMopsApplication,
} from '../game/healthWelfare';
import { MAX_BACKPACK_CAPACITY } from '../game/realEstate';
import { SaveGame } from '../game/types';

interface ModalCommonProps {
  save: SaveGame;
  onUpdateSave: (updater: (prev: SaveGame) => SaveGame) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onClose: () => void;
}

// ============================================================================
// 1. APTEKA MIEJSKA "ZDROWIE 24H"
// ============================================================================

export const PharmacyModal: React.FC<ModalCommonProps> = ({
  save,
  onUpdateSave,
  onToast,
  onClose,
}) => {
  const [selectedCat, setSelectedCat] = useState<'all' | MedicationCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');
  const [showRxDrawer, setShowRxDrawer] = useState(false);

  const hw = useMemo(() => getHealthAndWelfareState(save), [save]);
  const backpackCount = useMemo(
    () => (save.backpack || []).reduce((s, b) => s + Math.max(0, b.quantity), 0),
    [save.backpack]
  );

  const activeRxList = useMemo(
    () =>
      hw.prescriptions.filter(
        (rx) => rx.status === 'active' && rx.refillsRemaining > 0 && rx.expiresDate >= save.currentDate
      ),
    [hw.prescriptions, save.currentDate]
  );

  const filteredMeds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MEDICATIONS_CATALOG.filter((m) => {
      if (selectedCat !== 'all' && m.category !== selectedCat) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.effectSummary.toLowerCase().includes(q)
      );
    });
  }, [selectedCat, searchQuery]);

  const handleBuy = (medId: string) => {
    let errorMsg: string | undefined;
    let successMsg: string | undefined;
    onUpdateSave((prev) => {
      const res = buyPharmacyMedication(prev, medId, 1, payMethod);
      errorMsg = res.error;
      successMsg = res.message;
      return res.nextState;
    });
    if (errorMsg) {
      onToast('err', errorMsg);
    } else if (successMsg) {
      onToast('ok', successMsg);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-emerald-500/40 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-800 bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
              <Pill className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white truncate">
                Apteka Miejska „Zdrowie 24h”
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Farmaceuta: mgr Dorota Nowak · Leki OTC i realizacja e-Recept ({MEDICATIONS_CATALOG.length} preparatów)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowRxDrawer((v) => !v)}
              className="min-h-[38px] rounded-xl border border-emerald-500/50 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-1.5 text-xs font-semibold text-emerald-200 cursor-pointer inline-flex items-center gap-1.5 transition-colors duration-150"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>e-Recepty ({activeRxList.length})</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zamknij aptekę"
              className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer transition-colors duration-150"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status & Payment Bar */}
        <div className="px-4 py-2.5 border-b border-slate-800/90 bg-slate-900/50 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-3 text-slate-300 tabular-nums">
            <span>
              Konto: <strong className="text-white">{formatPLN(save.bankBalance ?? save.balance)}</strong>
            </span>
            <span>
              Gotówka: <strong className="text-emerald-300">{formatPLN(save.cashBalance ?? 0)}</strong>
            </span>
            <span>
              Plecak:{' '}
              <strong className={backpackCount >= MAX_BACKPACK_CAPACITY ? 'text-rose-400' : 'text-white'}>
                {backpackCount}/{MAX_BACKPACK_CAPACITY} szt.
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 mr-1">Płatność:</span>
            {(['bank', 'cash'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPayMethod(m)}
                className={`min-h-[32px] rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors duration-150 ${
                  payMethod === m
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {m === 'bank' ? 'Karta / Konto' : 'Gotówka'}
              </button>
            ))}
          </div>
        </div>

        {/* Optional e-Recepty Drawer */}
        {showRxDrawer && (
          <div className="px-4 py-3 border-b border-slate-800 bg-emerald-950/25 space-y-2 shrink-0 max-h-44 overflow-y-auto">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-emerald-300">
                Aktywne e-Recepty gotowe do realizacji w tej aptece:
              </p>
              <button
                type="button"
                onClick={() => setShowRxDrawer(false)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Ukryj
              </button>
            </div>
            {activeRxList.length === 0 ? (
              <p className="text-xs text-slate-400">
                Brak ważnych e-Recept. Leki oznaczone „Wymagana recepta” wymagają konsultacji w Przychodni (Lekarz rodzinny lub Psychiatra).
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeRxList.map((rx) => (
                  <div
                    key={rx.id}
                    className="rounded-xl border border-emerald-500/35 bg-slate-900/90 px-3 py-2 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate">{rx.medicationName}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {rx.doctorName} · ważna do {rx.expiresDate}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-300 tabular-nums shrink-0">
                      {rx.refillsRemaining}/{rx.maxRefills} op.
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Search & 7 Category Tabs */}
        <div className="p-3.5 border-b border-slate-800 space-y-2.5 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Szukaj leku po nazwie, objawie lub działaniu..."
              className="w-full min-h-[40px] rounded-xl border border-slate-700 bg-slate-900 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCat('all')}
              className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors duration-150 ${
                selectedCat === 'all'
                  ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                  : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
              }`}
            >
              Wszystkie ({MEDICATIONS_CATALOG.length})
            </button>
            {MEDICATION_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCat(cat.id)}
                className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 transition-colors duration-150 ${
                  selectedCat === cat.id
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Medications Grid */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredMeds.map((med) => {
            const stockLeft = getPharmacyStockForDay(save, med.id);
            const rx = med.requiresPrescription ? getActivePrescriptionForMed(save, med.id) : null;
            const lockedByRx = med.requiresPrescription && !rx;
            const outOfStock = stockLeft <= 0;

            return (
              <div
                key={med.id}
                className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="text-xl leading-none shrink-0 mt-0.5">{med.icon}</span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-white leading-snug">{med.name}</h3>
                        <p className="text-[11px] text-slate-400">{med.categoryLabel}</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-emerald-300 tabular-nums shrink-0">
                      {formatPLN(med.price)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{med.description}</p>
                  <p className="text-[11px] font-medium text-teal-300">{med.effectSummary}</p>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <div className="text-[11px] space-y-0.5 tabular-nums">
                    <p className={outOfStock ? 'text-rose-400 font-semibold' : 'text-slate-400'}>
                      Magazyn dziś: <strong className="text-slate-200">{stockLeft} szt.</strong> · limit {med.dailyDoseLimit}/dobę
                    </p>
                    {med.requiresPrescription ? (
                      rx ? (
                        <p className="text-emerald-400 font-semibold">
                          Aktywna e-Recepta ({rx.refillsRemaining} op.)
                        </p>
                      ) : (
                        <p className="text-amber-400 font-semibold">
                          Wymagana recepta ({med.prescriberTypes.includes('psychiatrist') && !med.prescriberTypes.includes('gp') ? 'Psychiatra' : 'Lekarz'})
                        </p>
                      )
                    ) : (
                      <p className="text-slate-400">Bez recepty (OTC)</p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={lockedByRx || outOfStock || backpackCount >= MAX_BACKPACK_CAPACITY}
                    onClick={() => handleBuy(med.id)}
                    className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold shrink-0 transition-colors duration-150 ${
                      lockedByRx || outOfStock || backpackCount >= MAX_BACKPACK_CAPACITY
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                    }`}
                  >
                    {outOfStock
                      ? 'Brak w aptece'
                      : lockedByRx
                        ? 'Brak recepty'
                        : 'Kup do plecaka'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. PRZYCHODNIA MIEJSKA & PSYCHIATRA (HYBRYDOWY AI + 36+ PYTAŃ)
// ============================================================================

interface ClinicModalProps extends ModalCommonProps {
  initialRoom?: 'reception' | 'waiting_room' | SpecialistType | null;
}

export const ClinicModal: React.FC<ClinicModalProps> = ({
  save,
  onUpdateSave,
  onToast,
  onClose,
  initialRoom,
}) => {
  const defaultTab: 'reception' | 'waiting' | 'consult' =
    initialRoom === 'waiting_room'
      ? 'waiting'
      : initialRoom === 'gp' || initialRoom === 'psychologist' || initialRoom === 'psychiatrist'
        ? 'consult'
        : 'reception';

  const defaultSpec: SpecialistType =
    initialRoom === 'gp' || initialRoom === 'psychologist' || initialRoom === 'psychiatrist'
      ? initialRoom
      : 'psychiatrist';

  const [activeTab, setActiveTab] = useState<'reception' | 'waiting' | 'consult'>(defaultTab);
  const [selectedSpecialist, setSelectedSpecialist] = useState<SpecialistType>(defaultSpec);
  const [bookingDate, setBookingDate] = useState<string>(save.currentDate);
  const [bookingHour, setBookingHour] = useState<string>(CLINIC_AVAILABLE_HOURS[2]);
  const [bookingPayMethod, setBookingPayMethod] = useState<'bank' | 'cash'>('bank');
  const [activeApptId, setActiveApptId] = useState<string | null>(null);
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [customInput, setCustomInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [suggestedChips, setSuggestedChips] = useState<string[]>([]);
  const doctorAiInFlightRef = useRef(false);
  const lastDoctorQueryKeyRef = useRef<string | null>(null);

  const hw = useMemo(() => getHealthAndWelfareState(save), [save]);
  const doctor = CLINIC_DOCTORS[selectedSpecialist];
  const memory = hw.consultationMemories[selectedSpecialist];

  const specialistQuestions = useMemo(
    () => CLINIC_QA_BANK.filter((q) => q.specialists.includes(selectedSpecialist)),
    [selectedSpecialist]
  );

  const currentQuestion = specialistQuestions[questionIndex % specialistQuestions.length];

  const scheduledTodayOrFuture = useMemo(
    () => hw.appointments.filter((a) => a.status === 'scheduled' && a.date >= save.currentDate),
    [hw.appointments, save.currentDate]
  );

  const handleBookPrivate = () => {
    let err: string | undefined;
    let msg: string | undefined;
    let createdId: string | null = null;
    onUpdateSave((prev) => {
      const res = bookClinicAppointment(prev, {
        specialistType: selectedSpecialist,
        date: bookingDate,
        hour: bookingHour,
        source: 'reception',
        paymentMethod: bookingPayMethod,
      });
      err = res.error;
      msg = res.message;
      createdId = res.appointment?.id ?? null;
      return res.nextState;
    });
    if (err) {
      onToast('err', err);
    } else {
      onToast('ok', msg || 'Zarezerwowano wizytę.');
      if (createdId) setActiveApptId(createdId);
      setActiveTab('waiting');
    }
  };

  const handlePresetOptionClick = (optIdx: number) => {
    if (!currentQuestion) return;
    let issuedName: string | null = null;
    onUpdateSave((prev) => {
      const res = recordPresetDoctorTurn(prev, {
        specialistType: selectedSpecialist,
        questionId: currentQuestion.id,
        optionIndex: optIdx,
        appointmentId: activeApptId,
      });
      issuedName = res.issuedRx?.medicationName ?? null;
      return res.nextState;
    });
    setQuestionIndex((idx) => (idx + 1) % specialistQuestions.length);
    setSuggestedChips([]);
    setAiError(null);
    if (issuedName) {
      onToast('ok', `Wystawiono e-Receptę: ${issuedName}. Zrealizujesz ją w Aptece 24h.`);
    }
  };

  const submitCustomConsultation = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || aiLoading || doctorAiInFlightRef.current) return;
    const dedupeKey = `${selectedSpecialist}|${save.currentDate}|${clean.toLowerCase()}`;
    if (lastDoctorQueryKeyRef.current === dedupeKey) {
      setAiError('To samo pytanie zostało już przed chwilą wysłane.');
      return;
    }
    doctorAiInFlightRef.current = true;
    lastDoctorQueryKeyRef.current = dedupeKey;
    setAiLoading(true);
    setAiError(null);

    try {
      const age = getExactAge(save.birthDate, save.currentDate);
      const rxCatalog = MEDICATIONS_CATALOG.filter((m) => m.requiresPrescription).map((m) => ({
        id: m.id,
        name: m.name,
        category: m.categoryLabel,
        prescribers: m.prescriberTypes,
      }));

      const res = await fetch('/api/doctor-consultation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          specialistType: selectedSpecialist,
          doctorName: doctor.doctorName,
          specialistLabel: doctor.specialistLabel,
          patientMessage: clean,
          transcript: memory.transcript.slice(-10),
          memory: {
            visitsCount: memory.visitsCount,
            lastVisitDate: memory.lastVisitDate,
            rememberedTopics: memory.rememberedTopics,
            rememberedSymptoms: memory.rememberedSymptoms,
            lastSummary: memory.lastSummary,
            therapyRecommendation: memory.therapyRecommendation,
          },
          context: {
            playerName: save.playerName,
            ageYears: age.years,
            currentDate: save.currentDate,
            stress: save.stress,
            anxietyLevel: save.anxietyLevel ?? 0,
            energy: save.energy,
            restLevel: save.restLevel ?? 90,
            homeless: isPlayerHomelessForWelfare(save),
            legalStatus: save.legal?.status || 'CZYSTY',
            balance: save.bankBalance ?? save.balance,
            activeSymptoms: hw.activeSymptoms.map((s) => `${s.label} (${s.severity}%)`),
            activePrescriptions: hw.prescriptions
              .filter((r) => r.status === 'active')
              .map((r) => r.medicationName),
            rxCatalog,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Błąd połączenia z gabinetem AI.');
      }

      let rxNames: string[] = [];
      onUpdateSave((prev) => {
        const applied = applyAiDoctorResponse(prev, {
          specialistType: selectedSpecialist,
          patientMessage: clean,
          doctorReply: data.reply,
          detectedTopics: Array.isArray(data.detectedTopics) ? data.detectedTopics : [],
          clinicalSummary: data.clinicalSummary || '',
          therapyRecommendation: data.therapyRecommendation || '',
          prescribeMedicationIds: Array.isArray(data.prescribeMedicationIds)
            ? data.prescribeMedicationIds
            : [],
          recommendFollowUp: Boolean(data.recommendFollowUp),
          appointmentId: activeApptId,
        });
        rxNames = applied.issuedPrescriptions.map((r) => r.medicationName);
        return applied.nextState;
      });

      setCustomInput('');
      setSuggestedChips(Array.isArray(data.suggestedResponses) ? data.suggestedResponses : []);
      if (rxNames.length > 0) {
        onToast('ok', `Lekarz wystawił e-Receptę: ${rxNames.join(', ')}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Nie udało się wysłać wiadomości do lekarza.';
      lastDoctorQueryKeyRef.current = null;
      setAiError(msg);
      onToast('err', msg);
    } finally {
      doctorAiInFlightRef.current = false;
      setAiLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-teal-500/40 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-800 bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-500/40 flex items-center justify-center text-teal-400 shrink-0">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white truncate">
                Przychodnia Miejska & Psychiatria
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Recepcja, Poczekalnia i 3 Gabinety Specjalistyczne · Konsultacje z pamięcią wywiadu
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij przychodnię"
            className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer transition-colors duration-150"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-900/50 flex flex-wrap gap-2 shrink-0">
          {[
            { id: 'reception' as const, label: 'Recepcja & Rejestracja' },
            { id: 'waiting' as const, label: `Poczekalnia & Wizyty (${scheduledTodayOrFuture.length})` },
            { id: 'consult' as const, label: 'Gabinety i Konsultacja' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`min-h-[36px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors duration-150 ${
                activeTab === t.id
                  ? 'border-teal-500 bg-teal-500/20 text-teal-200'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {activeTab === 'reception' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 text-xs text-slate-300">
                <p className="font-semibold text-white mb-1">Rejestratorka Medyczna (Recepcja):</p>
                <p>
                  „Dzień dobry! Może Pan umówić wizytę prywatną u Lekarza rodzinnego, Psychologa albo Psychiatry na wybrany dzień i godzinę — lub przejść bezpośrednio do wybranego gabinetu.”
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(['gp', 'psychologist', 'psychiatrist'] as const).map((sp) => {
                  const prof = CLINIC_DOCTORS[sp];
                  const selected = selectedSpecialist === sp;
                  return (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSelectedSpecialist(sp)}
                      className={`text-left rounded-xl border p-3.5 space-y-2 cursor-pointer transition-colors duration-150 ${
                        selected
                          ? 'border-teal-500 bg-teal-500/12'
                          : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-white">{prof.specialistLabel}</span>
                        <span className="text-xs font-bold text-teal-300 tabular-nums">
                          {formatPLN(prof.visitPrice)}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-teal-200/90">{prof.doctorName}</p>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{prof.bio}</p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Data wizyty
                  </label>
                  <select
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white"
                  >
                    {[0, 1, 2, 3, 5, 7, 10, 14].map((offset) => {
                      const d = addDaysISO(save.currentDate, offset);
                      return (
                        <option key={d} value={d}>
                          {offset === 0 ? `${d} (Dzisiaj)` : offset === 1 ? `${d} (Jutro)` : `${d} (+${offset} dni)`}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Godzina wizyty
                  </label>
                  <select
                    value={bookingHour}
                    onChange={(e) => setBookingHour(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white"
                  >
                    {CLINIC_AVAILABLE_HOURS.map((hr) => (
                      <option key={hr} value={hr}>
                        {hr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Metoda płatności
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['bank', 'cash'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setBookingPayMethod(m)}
                        className={`min-h-[40px] rounded-xl border text-xs font-semibold cursor-pointer ${
                          bookingPayMethod === m
                            ? 'border-teal-500 bg-teal-500/20 text-teal-200'
                            : 'border-slate-700 bg-slate-950 text-slate-400'
                        }`}
                      >
                        {m === 'bank' ? 'Konto' : 'Gotówka'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleBookPrivate}
                  className="flex-1 min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-500 px-4 py-2 text-xs font-bold text-white cursor-pointer inline-flex items-center justify-center gap-2 transition-colors duration-150"
                >
                  <CalendarClock className="w-4 h-4" />
                  <span>
                    Umów wizytę prywatną ({doctor.specialistLabel} · {formatPLN(doctor.visitPrice)})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('consult')}
                  className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  Przejdź bezpośrednio do gabinetu
                </button>
              </div>
            </div>
          )}

          {activeTab === 'waiting' && (
            <div className="space-y-3">
              {hw.appointments.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 text-center text-xs text-slate-400">
                  Brak zarejestrowanych wizyt w karcie pacjenta. Umów wizytę w zakładce „Recepcja” lub online w telefonie.
                </div>
              ) : (
                hw.appointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{appt.specialistLabel}</span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                            appt.status === 'scheduled'
                              ? 'bg-teal-500/20 text-teal-300'
                              : appt.status === 'completed'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {appt.status === 'scheduled'
                            ? 'Zaplanowana'
                            : appt.status === 'completed'
                              ? 'Zakończona'
                              : 'Nieobecność'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">
                        {appt.doctorName} · {appt.roomLabel}
                      </p>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        Termin: {appt.date} godz. {appt.hour} · Rejestracja:{' '}
                        {appt.source === 'phone' ? 'Online (Telefon)' : 'Recepcja'} · {formatPLN(appt.price)}
                      </p>
                      {appt.summaryNote && (
                        <p className="text-[11px] text-teal-300">{appt.summaryNote}</p>
                      )}
                    </div>

                    {appt.status === 'scheduled' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSpecialist(appt.specialistType);
                          setActiveApptId(appt.id);
                          setActiveTab('consult');
                        }}
                        className="min-h-[40px] rounded-xl bg-teal-600 hover:bg-teal-500 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        Wejdź do gabinetu
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'consult' && (
            <div className="space-y-3.5">
              {/* Specialist Switcher */}
              <div className="grid grid-cols-3 gap-2">
                {(['gp', 'psychologist', 'psychiatrist'] as const).map((sp) => {
                  const prof = CLINIC_DOCTORS[sp];
                  return (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => {
                        setSelectedSpecialist(sp);
                        setQuestionIndex(0);
                        setSuggestedChips([]);
                        setAiError(null);
                      }}
                      className={`min-h-[42px] rounded-xl border px-3 py-2 text-left cursor-pointer transition-colors duration-150 ${
                        selectedSpecialist === sp
                          ? 'border-teal-500 bg-teal-500/20 text-white'
                          : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <p className="text-xs font-bold truncate">{prof.specialistLabel}</p>
                      <p className="text-[11px] text-slate-400 truncate">{prof.doctorName}</p>
                    </button>
                  );
                })}
              </div>

              {/* Persistent Doctor Memory Card */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-xs space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-teal-300">
                    Karta pamięci konsultacji · {doctor.roomLabel}
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    Wizyty: {memory.visitsCount} {memory.lastVisitDate ? `(ost. ${memory.lastVisitDate})` : '(pierwsza wizyta)'}
                  </span>
                </div>
                {memory.rememberedTopics.length > 0 && (
                  <p className="text-[11px] text-slate-300">
                    Zapamiętane wątki: <strong className="text-white">{memory.rememberedTopics.join(' · ')}</strong>
                  </p>
                )}
                {memory.therapyRecommendation && (
                  <p className="text-[11px] text-emerald-300">
                    Zalecenie: {memory.therapyRecommendation}
                  </p>
                )}
                {memory.followUpSuggested && (
                  <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-amber-300">
                      Specjalista sugeruje kolejną kontrolę za ok. {memory.followUpDaysHint} dni.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setBookingDate(addDaysISO(save.currentDate, memory.followUpDaysHint));
                        setActiveTab('reception');
                      }}
                      className="rounded-lg border border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 px-2.5 py-1 text-[11px] font-semibold text-amber-200 cursor-pointer"
                    >
                      Umów wizytę kontrolną
                    </button>
                  </div>
                )}
              </div>

              {/* Transcript Window */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 space-y-2.5 max-h-60 overflow-y-auto">
                {memory.transcript.length === 0 ? (
                  <div className="text-xs text-slate-400 space-y-1">
                    <p className="font-semibold text-slate-200">{doctor.doctorName}:</p>
                    <p>
                      „Dzień dobry {save.playerName.split(' ')[0]}. Zapraszam, proszę usiąść. Jak się ostatnio czujesz i z czym do mnie przychodzisz?”
                    </p>
                  </div>
                ) : (
                  memory.transcript.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                        msg.role === 'doctor'
                          ? 'bg-slate-800/90 text-slate-100 border border-slate-700/70'
                          : 'bg-teal-950/60 text-teal-100 border border-teal-500/35 ml-6'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5 text-[10px] text-slate-400">
                        <strong className={msg.role === 'doctor' ? 'text-teal-300' : 'text-emerald-300'}>
                          {msg.senderName}
                        </strong>
                        <span className="tabular-nums">{msg.date}</span>
                      </div>
                      <p>{msg.text}</p>
                    </div>
                  ))
                )}
              </div>

              {/* Quick Structured Q&A Bank (36+ clinical questions) */}
              {currentQuestion && (
                <div className="rounded-xl border border-teal-500/35 bg-slate-900/85 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-teal-300 flex items-center gap-1.5">
                      <MessageSquareText className="w-3.5 h-3.5" />
                      <span>Wywiad lekarski · Pytanie {(questionIndex % specialistQuestions.length) + 1}/{specialistQuestions.length}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuestionIndex((i) => (i + 1) % specialistQuestions.length)}
                      className="text-[11px] font-semibold text-slate-400 hover:text-white cursor-pointer"
                    >
                      Inne pytanie →
                    </button>
                  </div>
                  <p className="text-sm font-bold text-white">„{currentQuestion.question}”</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {currentQuestion.options.map((opt, idx) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => handlePresetOptionClick(idx)}
                        className="text-left min-h-[42px] rounded-xl border border-slate-700 bg-slate-950 hover:border-teal-500 hover:bg-teal-950/40 px-3 py-2 text-xs text-slate-200 cursor-pointer transition-colors duration-150"
                      >
                        <p className="font-semibold text-white">{opt.label}</p>
                        <p className="text-[11px] text-slate-400 line-clamp-2">{opt.text}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Suggested Follow-up Chips from AI */}
              {suggestedChips.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {suggestedChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => submitCustomConsultation(chip)}
                      disabled={aiLoading}
                      className="rounded-lg border border-teal-500/40 bg-teal-500/10 hover:bg-teal-500/20 px-2.5 py-1.5 text-[11px] text-teal-200 cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}

              {aiError && (
                <div className="rounded-xl border border-rose-500/50 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
                  {aiError}
                </div>
              )}

              {/* Custom Patient Input -> /api/doctor-consultation */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitCustomConsultation(customInput);
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  disabled={aiLoading}
                  placeholder={`Wpisz własną odpowiedź do specjalisty (${doctor.specialistLabel})...`}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-500"
                />
                <button
                  type="submit"
                  disabled={aiLoading || !customInput.trim()}
                  className="min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-500 disabled:bg-slate-800 disabled:text-slate-500 px-4 py-2 text-xs font-bold text-white cursor-pointer inline-flex items-center justify-center gap-2 shrink-0 transition-colors duration-150"
                >
                  <Send className="w-4 h-4" />
                  <span>{aiLoading ? 'Lekarz analizuje...' : 'Wyślij (AI)'}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. MOPS — MIEJSKI OŚRODEK POMOCY SPOŁECZNEJ
// ============================================================================

const MOPS_ACTIONS: Array<{
  type: MopsCaseType;
  title: string;
  desc: string;
}> = [
  {
    type: 'report_homeless',
    title: 'Zgłoszenie bezdomności',
    desc: 'Wpis do rejestru osób w kryzysie bezdomności (otwiera dostęp do skierowań i świadczeń).',
  },
  {
    type: 'financial_aid',
    title: 'Wniosek o pomoc finansową',
    desc: 'Zasiłek celowy 550 zł (bezdomni) lub 350 zł (niskie środki <= 800 zł). Limit co 14 dni.',
  },
  {
    type: 'food_aid',
    title: 'Pomoc żywnościowa',
    desc: 'Paczka żywnościowa (woda + ciepły posiłek) lub posiłek na miejscu. Limit co 4 dni.',
  },
  {
    type: 'shelter_referral',
    title: 'Skierowanie do schroniska',
    desc: '7-dniowe skierowanie do Schroniska „Przystań” (daje priorytetowe łóżko rezerwowe).',
  },
  {
    type: 'housing_help',
    title: 'Pomoc w znalezieniu mieszkania',
    desc: 'Jednorazowa dopłata 600 zł do kaucji dla osób bezdomnych + wykaz taniego najmu. Limit 30 dni.',
  },
  {
    type: 'job_help',
    title: 'Pomoc w znalezieniu pracy',
    desc: 'Konsultacja z doradcą zawodowym, przygotowanie CV i skierowanie na oferty. Limit co 7 dni.',
  },
];

export const MopsModal: React.FC<ModalCommonProps> = ({
  save,
  onUpdateSave,
  onToast,
  onClose,
}) => {
  const [payoutMethod, setPayoutMethod] = useState<'cash' | 'bank'>('cash');
  const [lastDecision, setLastDecision] = useState<MopsCaseRecord | null>(null);

  const hw = useMemo(() => getHealthAndWelfareState(save), [save]);
  const homeless = useMemo(() => isPlayerHomelessForWelfare(save), [save]);
  const totalFunds = (save.bankBalance ?? save.balance ?? 0) + (save.cashBalance ?? 0);

  const handleSubmitCase = (caseType: MopsCaseType) => {
    let rec: MopsCaseRecord | null = null;
    onUpdateSave((prev) => {
      const res = submitMopsApplication(prev, caseType, payoutMethod);
      rec = res.caseRecord;
      return res.nextState;
    });
    if (rec) {
      const resolved: MopsCaseRecord = rec;
      setLastDecision(resolved);
      onToast(resolved.decision === 'Odmowa' ? 'err' : 'ok', `${resolved.caseNumber}: ${resolved.decision} — ${resolved.summary}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-amber-500/40 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-800 bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white truncate">
                MOPS — Miejski Ośrodek Pomocy Społecznej
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Starszy pracownik socjalny: Barbara Wiśniewska · Weryfikacja sytuacji bytowej i świadczenia
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij MOPS"
            className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer transition-colors duration-150"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Bar */}
        <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-900/50 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-3 text-slate-300 tabular-nums">
            <span>
              Status zamieszkania:{' '}
              <strong className={homeless ? 'text-amber-300' : 'text-emerald-300'}>
                {homeless ? 'Osoba w kryzysie bezdomności' : 'Posiada miejsce zamieszkania'}
              </strong>
            </span>
            <span>
              Rejestr MOPS:{' '}
              <strong className="text-white">
                {hw.mops.homelessnessRegistered ? 'Aktywny' : 'Nie zarejestrowano'}
              </strong>
            </span>
            <span>
              Łączne środki: <strong className="text-white">{formatPLN(totalFunds)}</strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Wypłata:</span>
            {(['cash', 'bank'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPayoutMethod(m)}
                className={`min-h-[32px] rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  payoutMethod === m
                    ? 'border-amber-500 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                {m === 'cash' ? 'Gotówka' : 'Przelew'}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {lastDecision && (
            <div
              className={`rounded-xl border p-3.5 text-xs space-y-1 ${
                lastDecision.decision === 'Odmowa'
                  ? 'border-rose-500/50 bg-rose-950/35 text-rose-100'
                  : 'border-emerald-500/50 bg-emerald-950/35 text-emerald-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm">
                  Decyzja {lastDecision.caseNumber}: {lastDecision.decision}
                </strong>
                <span className="text-[11px] opacity-80 tabular-nums">{lastDecision.date}</span>
              </div>
              <p className="leading-relaxed">{lastDecision.summary}</p>
            </div>
          )}

          {/* 6 Case Application Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {MOPS_ACTIONS.map((item) => (
              <div
                key={item.type}
                className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSubmitCase(item.type)}
                  className="w-full min-h-[40px] rounded-xl bg-amber-600 hover:bg-amber-500 px-3 py-2 text-xs font-bold text-white cursor-pointer transition-colors duration-150"
                >
                  Złóż wniosek w okienku
                </button>
              </div>
            ))}
          </div>

          {/* Cases History */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Historia załatwionych spraw w MOPS ({hw.mops.casesHistory.length})
            </h3>
            {hw.mops.casesHistory.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-xs text-slate-400">
                Brak wcześniejszych wniosków w dokumentacji MOPS.
              </div>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {hw.mops.casesHistory.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 text-xs flex flex-wrap items-start justify-between gap-2"
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-slate-400">{c.caseNumber}</span>
                        <span className="font-bold text-white">{c.title}</span>
                      </div>
                      <p className="text-slate-300 leading-relaxed">{c.summary}</p>
                    </div>
                    <div className="text-right shrink-0 space-y-0.5 tabular-nums">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${
                          c.decision === 'Odmowa'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {c.decision}
                      </span>
                      <p className="text-[11px] text-slate-500">{c.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. SCHRONISKO DLA DOROSŁYCH "PRZYSTAŃ"
// ============================================================================

export const ShelterModal: React.FC<ModalCommonProps> = ({
  save,
  onUpdateSave,
  onToast,
  onClose,
}) => {
  const [staffNote, setStaffNote] = useState<string>(
    '„Dobry wieczór, jestem Marek z dyżurki. Jeśli mamy wolne miejsca lub skierowanie z MOPS, od razu przydzielimy łóżko, ciepły posiłek i dostęp do prysznica oraz pralni.”'
  );

  const hw = useMemo(() => getHealthAndWelfareState(save), [save]);
  const cap = useMemo(() => getShelterDailyCapacity(save), [save]);

  const handleAction = (action: ShelterActionId) => {
    let err: string | undefined;
    let msg = '';
    onUpdateSave((prev) => {
      const res = performShelterAction(prev, action);
      err = res.error;
      msg = res.message;
      return res.nextState;
    });
    if (err) {
      setStaffNote(err);
      onToast('err', err);
    } else if (msg) {
      setStaffNote(msg);
      onToast('ok', msg);
    }
  };

  const mealUsed = hw.shelter.lastMealDate === save.currentDate;
  const showerUsed = hw.shelter.lastShowerDate === save.currentDate;
  const laundryUsed = hw.shelter.lastLaundryDate === save.currentDate;
  const sleptToday = hw.shelter.lastSleptNightDate === save.currentDate;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl border border-orange-500/40 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-800 bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/40 flex items-center justify-center text-orange-400 shrink-0">
              <BedDouble className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white truncate">
                Schronisko dla Dorosłych „Przystań”
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Opiekun dyżurny: Marek Zieliński · Noclegownia, stołówka, łaźnia i pralnia
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij schronisko"
            className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer transition-colors duration-150"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Occupancy Meter */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-white">
                Obłożenie placówki dziś ({save.currentDate})
              </span>
              <span className="font-bold tabular-nums text-orange-300">
                Zajęte: {cap.occupiedBeds}/{cap.totalBeds} łóżek · Wolne: {cap.freeBeds}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${
                  cap.isFullForPlayer ? 'bg-rose-500' : 'bg-orange-500'
                }`}
                style={{ width: `${Math.min(100, Math.round((cap.occupiedBeds / cap.totalBeds) * 100))}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className={cap.hasMopsReferral ? 'text-emerald-400 font-semibold' : 'text-slate-400'}>
                {cap.hasMopsReferral
                  ? `Aktywne skierowanie MOPS (do ${hw.mops.shelterReferralUntilDate}) — priorytet przydziału`
                  : 'Brak skierowania MOPS (możesz uzyskać je w budynku MOPS obok Przychodni)'}
              </span>
              {cap.playerHasBedToday && (
                <span className="text-emerald-300 font-bold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Masz łóżko na dziś
                </span>
              )}
            </div>
            {cap.isFullForPlayer && (
              <div className="rounded-xl border border-amber-500/45 bg-amber-950/35 p-3 text-xs text-amber-100 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Brak wolnych łóżek w „Przystani” na dzisiejszą dobę.</p>
                  <p className="text-[11px] text-amber-200/90 mt-0.5">
                    Placówka zastępcza wskazana przez pracownika: <strong>{cap.backupFacilityName}</strong> ({cap.backupFacilityAddress}).
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Staff Dialogue */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/65 p-3.5 text-xs text-slate-200 leading-relaxed">
            {staffNote}
          </div>

          {/* 6 Shelter Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleAction('request_bed')}
              className="min-h-[60px] rounded-xl border border-orange-500/45 bg-orange-500/15 hover:bg-orange-500/25 p-3.5 text-left cursor-pointer flex items-center gap-3 transition-colors duration-150"
            >
              <BedDouble className="w-5 h-5 text-orange-400 shrink-0" />
              <div>
                <p className="text-sm font-bold text-white">
                  {cap.playerHasBedToday ? 'Łóżko przydzielone na dziś' : 'Zgłoś się po nocleg i łóżko'}
                </p>
                <p className="text-[11px] text-slate-300">
                  Meldunek w dyżurce i przydział szafki nocnej
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleAction('sleep_night')}
              disabled={!cap.playerHasBedToday || sleptToday}
              className={`min-h-[60px] rounded-xl border p-3.5 text-left flex items-center gap-3 transition-colors duration-150 ${
                !cap.playerHasBedToday || sleptToday
                  ? 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                  : 'border-slate-700 bg-slate-900 hover:border-orange-500 cursor-pointer text-white'
              }`}
            >
              <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <p className="text-sm font-bold">
                  {sleptToday ? 'Nocleg wykorzystany dziś' : 'Prześpij noc na swoim łóżku'}
                </p>
                <p className="text-[11px] text-slate-400">
                  Regeneracja +55% Wypoczęcia, +45 Energii, -14 Stresu
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleAction('hot_meal')}
              disabled={mealUsed}
              className={`min-h-[60px] rounded-xl border p-3.5 text-left flex items-center gap-3 transition-colors duration-150 ${
                mealUsed
                  ? 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                  : 'border-slate-700 bg-slate-900 hover:border-orange-500 cursor-pointer text-white'
              }`}
            >
              <Utensils className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <p className="text-sm font-bold">
                  {mealUsed ? 'Posiłek już wydany dziś' : 'Gorący posiłek (Stołówka)'}
                </p>
                <p className="text-[11px] text-slate-400">Bezpłatna zupa i ciepłe danie (+28 Energii)</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleAction('shower')}
              disabled={showerUsed}
              className={`min-h-[60px] rounded-xl border p-3.5 text-left flex items-center gap-3 transition-colors duration-150 ${
                showerUsed
                  ? 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                  : 'border-slate-700 bg-slate-900 hover:border-orange-500 cursor-pointer text-white'
              }`}
            >
              <ShowerHead className="w-5 h-5 text-sky-400 shrink-0" />
              <div>
                <p className="text-sm font-bold">
                  {showerUsed ? 'Prysznic wykorzystany dziś' : 'Prysznic i higiena'}
                </p>
                <p className="text-[11px] text-slate-400">Gorący prysznic i środki czystości (-10 Stresu, +9 Nastroju)</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleAction('laundry')}
              disabled={laundryUsed}
              className={`min-h-[60px] rounded-xl border p-3.5 text-left flex items-center gap-3 transition-colors duration-150 ${
                laundryUsed
                  ? 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                  : 'border-slate-700 bg-slate-900 hover:border-orange-500 cursor-pointer text-white'
              }`}
            >
              <WashingMachine className="w-5 h-5 text-indigo-400 shrink-0" />
              <div>
                <p className="text-sm font-bold">
                  {laundryUsed ? 'Pralnia użyta dziś' : 'Skorzystaj z pralni'}
                </p>
                <p className="text-[11px] text-slate-400">Pranie i suszenie odzieży (-6 Stresu, +6 Nastroju)</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleAction('job_housing_advice')}
              className="min-h-[60px] rounded-xl border border-slate-700 bg-slate-900 hover:border-orange-500 p-3.5 text-left cursor-pointer flex items-center gap-3 text-white transition-colors duration-150"
            >
              <HeartHandshake className="w-5 h-5 text-teal-400 shrink-0" />
              <div>
                <p className="text-sm font-bold">Pomoc w pracy i mieszkaniu</p>
                <p className="text-[11px] text-slate-400">
                  Rozmowa z opiekunem o wyjściu z kryzysu i programie MOPS
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
