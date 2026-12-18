import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileBadge2,
  Lock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import { formatDatePL, formatGameTime, formatPLN } from '../../game/catalog';
import {
  bookMordExam,
  checkMordBookingEligibility,
  collectMordLicenseDocument,
  DRIVING_LICENSE_CATEGORIES,
  DRIVING_LICENSE_CATEGORY_ORDER,
  evaluateLicenseAgeEligibility,
  formatExactAgePL,
  formatLicenseCategoryCode,
  generateAvailableMordSlots,
  getAllMordDocuments,
  getDaysUntilIso,
  getMordDocumentForCategory,
  getMordDocumentMinutesRemaining,
  getMordPracticalFeePln,
  getMordState,
  getUnreadMordNotificationsCount,
  isBookingDueOrReady,
  markAllMordNotificationsRead,
  MORD_CENTER_NAME,
  MordLicenseCategory,
  MordSlotOption,
  syncMordDocumentIssuanceTimer,
} from '../../game/mordSystem';
import { SaveGame } from '../../game/types';

interface PhoneMordAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onAdvanceTime?: (days: number, label: string) => void;
}

type MordAppTab = 'book' | 'bookings' | 'results' | 'notifications';

export const MORD_APP_ICON_SRC =
  '/assets/aistudio/IMG_75f22255-0309-45a2-b357-ecf9fc97029a_ccb4d779.webp';

function bookingStatusLabel(status: string): string {
  switch (status) {
    case 'scheduled':
      return 'ZAREZERWOWANY';
    case 'checked_in':
      return 'ZAMELDOWANY W RECEPCJI';
    case 'called':
      return 'WYWOŁANY DO SALI / NA PLAC';
    case 'in_progress':
      return 'W TRAKCIE';
    case 'passed':
      return 'ZDANY';
    case 'failed':
      return 'NIEZDANY';
    default:
      return status.toUpperCase();
  }
}

export const PhoneMordApp: React.FC<PhoneMordAppProps> = ({
  save,
  onUpdateSave,
  onAdvanceTime,
}) => {
  const [tab, setTab] = useState<MordAppTab>('book');
  const [selectedCategory, setSelectedCategory] = useState<MordLicenseCategory>(() => {
    const canB = evaluateLicenseAgeEligibility(save.birthDate, save.currentDate, 18).canEnrollAndTakeExam;
    if (canB) return 'B';
    const canA1 = evaluateLicenseAgeEligibility(save.birthDate, save.currentDate, 16).canEnrollAndTakeExam;
    if (canA1) return 'A1';
    return 'AM';
  });
  const [slotSeed, setSlotSeed] = useState<number>(() => Date.now());
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Sync 30-min issuance timer whenever the MORD app opens or clock updates
  useEffect(() => {
    const sync = syncMordDocumentIssuanceTimer(save);
    if (sync.changed) {
      onUpdateSave(sync.nextState);
    }
  }, [save.currentDate, save.currentTimeMinutes]);

  const mord = useMemo(() => getMordState(save), [save]);
  const unreadCount = useMemo(() => getUnreadMordNotificationsCount(save), [save]);
  const ageLabel = useMemo(
    () => formatExactAgePL(save.birthDate, save.currentDate),
    [save.birthDate, save.currentDate]
  );
  const bankBalance = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;

  const hasCategoryLicense = (cat: MordLicenseCategory): boolean => {
    if (mord.earnedCategories.includes(cat)) return true;
    if (cat === 'B' && Boolean(save.hasDrivingLicense)) return true;
    if (cat === 'C' && Boolean(save.trucking?.credentials?.hasCatC)) return true;
    if (cat === 'CE' && Boolean(save.trucking?.credentials?.hasCatCE)) return true;
    return false;
  };

  const hasSelectedLicense = hasCategoryLicense(selectedCategory);
  const practicalPassedSelected =
    mord.practicalPassedCategories.includes(selectedCategory) || hasSelectedLicense;

  const selectedSpec = DRIVING_LICENSE_CATEGORIES[selectedCategory];
  const selectedAgeCheck = useMemo(
    () =>
      evaluateLicenseAgeEligibility(
        save.birthDate,
        save.currentDate,
        selectedSpec.minAgeYears,
        selectedSpec.earlyExamMonths
      ),
    [save.birthDate, save.currentDate, selectedSpec.minAgeYears, selectedSpec.earlyExamMonths]
  );

  const practicalEligibility = useMemo(
    () => checkMordBookingEligibility(save, 'practical', selectedCategory),
    [save, selectedCategory]
  );

  const availableSlots: MordSlotOption[] = useMemo(
    () => generateAvailableMordSlots(save.currentDate, 'practical', slotSeed),
    [save.currentDate, slotSeed]
  );

  const allDocs = useMemo(() => getAllMordDocuments(mord), [mord]);
  const processingDocs = useMemo(
    () => allDocs.filter((d) => d.status === 'processing'),
    [allDocs]
  );
  const readyDocs = useMemo(
    () => allDocs.filter((d) => d.status === 'ready_for_pickup'),
    [allDocs]
  );
  const selectedDoc = useMemo(
    () => getMordDocumentForCategory(mord, selectedCategory),
    [mord, selectedCategory]
  );
  const selectedDocMinutesRemaining = getMordDocumentMinutesRemaining(save, selectedCategory);

  const handleSelectTab = (nextTab: MordAppTab) => {
    setTab(nextTab);
    setFeedback(null);
    if (nextTab === 'notifications' && unreadCount > 0) {
      onUpdateSave(markAllMordNotificationsRead(save));
    }
  };

  const handleBookSlot = (slot: MordSlotOption) => {
    const res = bookMordExam(save, {
      examType: 'practical',
      category: selectedCategory,
      slot,
    });
    if (!res.ok) {
      setFeedback({ ok: false, text: res.message });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ ok: true, text: res.message });
    setTab('bookings');
  };

  const handleSyncToWallet = (category: MordLicenseCategory) => {
    const res = collectMordLicenseDocument(save, 'wallet', category);
    onUpdateSave(res.nextState);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const activeEligibility = practicalEligibility;
  const activeFee = getMordPracticalFeePln(selectedCategory);

  return (
    <div className="h-full flex flex-col bg-[#f4f7fb] text-slate-900 overflow-hidden">
      {/* Official Blue MORD Header */}
      <div className="bg-[#0d3b8e] text-white px-3.5 py-2.5 shrink-0 border-b-2 border-[#facc15]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={MORD_APP_ICON_SRC}
              alt="MORD"
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-lg object-cover border border-white/30 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-black tracking-tight leading-none">MORD</h2>
                <span className="text-[10px] font-semibold text-blue-200 truncate">
                  System Egzaminacyjny
                </span>
              </div>
              <p className="text-[10px] text-blue-100/85 truncate mt-0.5">
                Nowe Miasto Bursztynowe · Kat. AM / A1 / B / C / C+E
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[9px] uppercase tracking-wider text-blue-200">mBank</p>
            <p className="font-mono text-[11px] font-bold tabular-nums leading-tight">
              {formatPLN(bankBalance)}
            </p>
          </div>
        </div>
      </div>

      {/* Top Navigation Tabs (44px touch targets) */}
      <div className="grid grid-cols-4 bg-white border-b border-slate-200 shrink-0">
        {(
          [
            { id: 'book', label: 'Zapisy', icon: ClipboardCheck },
            {
              id: 'bookings',
              label: `Terminy${mord.activeBookings.length > 0 ? ` (${mord.activeBookings.length})` : ''}`,
              icon: CalendarClock,
            },
            { id: 'results', label: 'Wyniki', icon: FileBadge2 },
            { id: 'notifications', label: 'Alerty', icon: Bell },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors cursor-pointer border-b-2 ${
                active
                  ? 'border-[#0d3b8e] text-[#0d3b8e] bg-blue-50/60'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="truncate max-w-full px-1">{item.label}</span>
              {item.id === 'notifications' && unreadCount > 0 && (
                <span className="absolute top-1 right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-600 text-[9px] font-extrabold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {feedback && (
          <div
            className={`rounded-xl px-3 py-2 text-[11px] font-semibold border flex items-start gap-2 ${
              feedback.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* TAB 1: BOOK EXAMS */}
        {tab === 'book' && (
          <div className="space-y-3">
            {/* Mandatory physical attendance rule */}
            <div className="rounded-xl bg-[#0d3b8e]/8 border border-[#0d3b8e]/20 px-3 py-2.5 text-[11px] text-slate-800 flex items-start gap-2">
              <Building2 className="w-4 h-4 text-[#0d3b8e] shrink-0 mt-0.5" />
              <p className="leading-snug">
                Aplikacja <strong>MORD</strong> służy wyłącznie do zapisów, sprawdzania kolejki i wyników.{' '}
                <strong>Egzaminu państwowego nie można zdawać na telefonie</strong> — w wyznaczonym dniu przyjdź do budynku MORD w Nowym Mieście Bursztynowym.
              </p>
            </div>

            {/* Document status banners if practical passed */}
            {processingDocs.map((doc) => {
              const docLabel = formatLicenseCategoryCode(doc.category);
              const remMin = getMordDocumentMinutesRemaining(save, doc.category);
              return (
                <div key={`proc-${doc.category}`} className="rounded-xl bg-amber-50 border border-amber-300 p-3 space-y-1">
                  <div className="flex items-center justify-between text-xs font-extrabold text-amber-900">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-700" />
                      Generowanie Prawa Jazdy kat. {docLabel}
                    </span>
                    <span className="font-mono tabular-nums">{remMin} min</span>
                  </div>
                  <p className="text-[11px] text-amber-800">
                    Egzamin zdany pozytywnie! Blankiet będzie gotowy za{' '}
                    <strong className="font-mono">{remMin} min</strong> czasu w grze.
                  </p>
                </div>
              );
            })}

            {readyDocs.map((doc) => {
              const docSpec = DRIVING_LICENSE_CATEGORIES[doc.category];
              const docLabel = formatLicenseCategoryCode(doc.category);
              const docAgeCheck = evaluateLicenseAgeEligibility(
                save.birthDate,
                save.currentDate,
                docSpec.minAgeYears,
                docSpec.earlyExamMonths
              );
              return docAgeCheck.canPickupDocument ? (
                <div key={`ready-${doc.category}`} className="rounded-xl bg-emerald-50 border border-emerald-300 p-3 space-y-2">
                  <p className="text-xs font-black text-emerald-900">
                    DOKUMENT GOTOWY DO ODBIORU — Prawo Jazdy kat. {docLabel}
                  </p>
                  <p className="text-[11px] text-emerald-800">
                    Uprawnienia są już aktywne w systemie. Możesz je zsynchronizować w mObywatelu lub odebrać blankiet w Biurze MORD.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSyncToWallet(doc.category)}
                    className="w-full min-h-[42px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                  >
                    Potwierdź odbiór w portfelu mObywatel (kat. {docLabel})
                  </button>
                </div>
              ) : (
                <div key={`wait-age-${doc.category}`} className="rounded-xl bg-amber-50 border border-amber-300 p-3 space-y-2">
                  <p className="text-xs font-black text-amber-900">
                    BLANKIET GOTOWY (ODBIÓR OD {docSpec.minAgeYears} LAT) — Kat. {docLabel}
                  </p>
                  <p className="text-[11px] text-amber-800 leading-snug">
                    Egzamin kat. {docLabel} zdany w oknie 3 mies. przed wymaganym wiekiem! Odbiór gotowego dokumentu i aktywacja uprawnień będą możliwe od{' '}
                    <strong className="font-mono">{formatDatePL(docAgeCheck.fullMinAgeDate)}</strong> (pozostało {docAgeCheck.daysUntilFullAge} dni).
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSyncToWallet(doc.category)}
                    className="w-full min-h-[40px] rounded-xl bg-amber-700/90 hover:bg-amber-800 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Odbierz dokument (wymagane ukończenie {docSpec.minAgeYears} lat)
                  </button>
                </div>
              );
            })}

            {/* Category Selector Tabs: AM / A1 / A2 / A / B / C / C+E / D */}
            <div className="grid grid-cols-4 gap-1 bg-white border border-slate-200 rounded-xl p-1">
              {DRIVING_LICENSE_CATEGORY_ORDER.map((catId) => {
                const spec = DRIVING_LICENSE_CATEGORIES[catId];
                const active = selectedCategory === catId;
                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(catId);
                      setFeedback(null);
                    }}
                    className={`rounded-lg py-2 px-1 text-center transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0d3b8e] text-white'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <p className="text-[10px] font-black leading-none">{spec.shortLabel}</p>
                    <p
                      className={`text-[9px] mt-0.5 truncate ${
                        active ? 'text-blue-200' : 'text-slate-500'
                      }`}
                    >
                      od {spec.minAgeYears} lat
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Category Card */}
            <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-3.5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#0d3b8e]">
                    {selectedSpec.title} · {selectedSpec.vehicleLabel}
                  </p>
                  <p className="text-xs font-bold text-slate-900 mt-0.5">
                    Wiek: <span className="font-mono tabular-nums">{ageLabel}</span> ·{' '}
                    {hasSelectedLicense
                      ? 'Uprawnienia aktywne'
                      : practicalPassedSelected
                      ? selectedAgeCheck.canPickupDocument
                        ? 'Egzamin zdany — gotowy do odbioru'
                        : `Egzamin zdany · odbiór od ${selectedSpec.minAgeYears} lat`
                      : `Odbiór od ${selectedSpec.minAgeYears} lat`}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {selectedSpec.earlyExamMonths > 0
                      ? `Zapis i egzamin od ${selectedAgeCheck.enrollMinAgeLabel} (${selectedSpec.earlyExamMonths} mies. przed ${selectedSpec.minAgeYears}. urodzinami)`
                      : selectedSpec.prerequisiteCategory
                        ? `Wymagane ukończone ${selectedSpec.minAgeYears} lat oraz posiadanie kat. ${formatLicenseCategoryCode(selectedSpec.prerequisiteCategory)}`
                        : `Wymagane ukończone ${selectedSpec.minAgeYears} lat`}
                  </p>
                </div>
                <ShieldCheck
                  className={`w-5 h-5 shrink-0 ${
                    hasSelectedLicense ? 'text-emerald-600' : 'text-[#0d3b8e]'
                  }`}
                />
              </div>

              {selectedAgeCheck.isInEarlyWindow && !practicalPassedSelected && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] text-emerald-900">
                  <strong>Okno wcześniejszego zapisu (-3 mies.):</strong> możesz już zapisać się i zdać egzamin kat. {selectedSpec.displayCode}. Odbiór gotowego prawa jazdy nastąpi po ukończeniu {selectedSpec.minAgeYears} lat (od <strong className="font-mono">{formatDatePL(selectedAgeCheck.fullMinAgeDate)}</strong>).
                </div>
              )}

              <div className="rounded-xl bg-blue-50 border border-blue-200 px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-black text-[#0d3b8e]">
                    Egzamin praktyczny kat. {selectedSpec.displayCode} — plac manewrowy + krótka trasa po mieście
                  </p>
                  <span className="font-mono text-[11px] font-black text-[#0d3b8e] shrink-0">
                    {formatPLN(activeFee)}
                  </span>
                </div>
                <p className="text-[10px] text-slate-600 mt-0.5">
                  {selectedSpec.description}
                </p>
              </div>

              {/* Eligibility Check or Available Slots */}
              {!activeEligibility.ok ? (
                <div className="rounded-xl bg-slate-100 border border-slate-200 p-3 text-[11px] text-slate-700 flex items-start gap-2">
                  <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  <span>{activeEligibility.reason}</span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Wolne terminy na plac (5–50 dni)
                    </span>
                    <button
                      type="button"
                      onClick={() => setSlotSeed((s) => s + 137)}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0d3b8e] hover:underline cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Odśwież terminy
                    </button>
                  </div>

                  <div className="space-y-2">
                    {availableSlots.map((slot) => (
                      <div
                        key={slot.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 font-mono tabular-nums">
                            {formatDatePL(slot.examDate)} · {formatGameTime(slot.examTimeMinutes)}
                          </p>
                          <p className="text-[10px] text-slate-600 mt-0.5">
                            Za <strong className="font-mono">{slot.waitDays} dni</strong> · Kolejka{' '}
                            <strong className="font-mono text-[#0d3b8e]">{slot.queuePreview}</strong>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleBookSlot(slot)}
                          className="min-h-[40px] px-3 rounded-xl bg-[#0d3b8e] hover:bg-[#092b69] text-white text-[11px] font-bold shrink-0 cursor-pointer"
                        >
                          Zapisz ({formatPLN(activeFee)})
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Summary of All Categories */}
            <div className="rounded-2xl bg-white border border-slate-200 p-3 space-y-2">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#0d3b8e] shrink-0" />
                <p className="text-xs font-extrabold text-slate-900">
                  Twoje uprawnienia w MORD (Kat. AM, A1, A2, A, B, C, C+E, D)
                </p>
              </div>
              <div className="divide-y divide-slate-100 text-[11px]">
                {DRIVING_LICENSE_CATEGORY_ORDER.map((catCode) => {
                  const catSpec = DRIVING_LICENSE_CATEGORIES[catCode];
                  const hasCat = hasCategoryLicense(catCode);
                  const passedCat = mord.practicalPassedCategories.includes(catCode);
                  const catAge = evaluateLicenseAgeEligibility(
                    save.birthDate,
                    save.currentDate,
                    catSpec.minAgeYears,
                    catSpec.earlyExamMonths
                  );
                  const catElig = checkMordBookingEligibility(save, 'practical', catCode);
                  let statusLabel = `Zapis od ${catAge.enrollMinAgeLabel} · odbiór ${catSpec.minAgeYears} lat`;
                  let statusColor = 'text-slate-500';
                  if (hasCat) {
                    statusLabel = 'AKTYWNA';
                    statusColor = 'text-emerald-700';
                  } else if (passedCat && !catAge.canPickupDocument) {
                    statusLabel = `Odbiór od ${catSpec.minAgeYears} lat`;
                    statusColor = 'text-amber-700';
                  } else if (passedCat) {
                    statusLabel = 'Do odbioru w MORD';
                    statusColor = 'text-emerald-700';
                  } else if (catElig.ok) {
                    statusLabel = 'Gotowa do zapisu';
                    statusColor = 'text-[#0d3b8e]';
                  } else if (catSpec.prerequisiteCategory && !hasCategoryLicense(catSpec.prerequisiteCategory)) {
                    statusLabel = `Wymaga kat. ${formatLicenseCategoryCode(catSpec.prerequisiteCategory)}`;
                  }

                  return (
                    <div key={catCode} className="py-1.5 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-800">
                          {catSpec.title} ({catSpec.vehicleLabel})
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {catSpec.earlyExamMonths > 0
                            ? `Odbiór od ${catSpec.minAgeYears} lat · zapis na ${catSpec.earlyExamMonths} mies. przed (${catAge.enrollMinAgeLabel})`
                            : `Od ${catSpec.minAgeYears} lat${catSpec.prerequisiteCategory ? ` (po uzyskaniu kat. ${formatLicenseCategoryCode(catSpec.prerequisiteCategory)})` : ''}`}
                        </p>
                      </div>
                      <span className={`text-[10px] font-bold shrink-0 text-right ${statusColor}`}>
                        {statusLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ACTIVE BOOKINGS & QUEUE */}
        {tab === 'bookings' && (
          <div className="space-y-3">
            {mord.activeBookings.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-5 text-center space-y-2">
                <CalendarClock className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">Brak aktywnych rezerwacji</p>
                <p className="text-[11px] text-slate-500">
                  Przejdź do zakładki „Zapisy”, aby wybrać wolny termin egzaminu w MORD.
                </p>
              </div>
            ) : (
              mord.activeBookings.map((bk) => {
                const isDue = isBookingDueOrReady(save, bk);
                const daysLeft = getDaysUntilIso(save.currentDate, bk.examDate);
                return (
                  <div
                    key={bk.id}
                    className="rounded-2xl bg-white border border-slate-200 shadow-xs p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0d3b8e]">
                          Plac manewrowy WORD · Kat. {bk.category}
                        </p>
                        <p className="text-sm font-black font-mono tabular-nums text-slate-900 mt-0.5">
                          Kolejka {bk.queueNumber}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-extrabold ${
                          isDue ? 'text-emerald-700' : 'text-[#0d3b8e]'
                        }`}
                      >
                        {bookingStatusLabel(bk.status)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] border-t border-b border-slate-100 py-2">
                      <div>
                        <span className="text-[10px] text-slate-500 block">Data egzaminu</span>
                        <span className="font-mono font-bold text-slate-900">
                          {formatDatePL(bk.examDate)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">Godzina</span>
                        <span className="font-mono font-bold text-slate-900">
                          {formatGameTime(bk.examTimeMinutes)}
                        </span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-[10px] text-slate-500 block">Ośrodek</span>
                        <span className="font-semibold text-slate-800">{bk.centerName}</span>
                      </div>
                      {bk.examiner && bk.status !== 'scheduled' && (
                        <div className="col-span-2">
                          <span className="text-[10px] text-slate-500 block">Egzaminator</span>
                          <span className="font-bold text-slate-900">
                            {bk.examiner.fullName} ({bk.examiner.badgeNumber})
                          </span>
                        </div>
                      )}
                    </div>

                    {isDue ? (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 text-[11px] text-emerald-900 flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          <strong>Twój egzamin jest dziś!</strong> Przyjedź do budynku{' '}
                          <strong>MORD</strong> w Centrum Nowego Miasta Bursztynowego, wejdź do środka i podejdź do <strong>Recepcji</strong>.
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-[11px] text-slate-600">
                          Do terminu pozostało{' '}
                          <strong className="font-mono text-slate-900">{daysLeft} dni</strong>. W dniu egzaminu staw się osobiście w recepcji MORD.
                        </p>
                        {onAdvanceTime && daysLeft > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              onAdvanceTime(
                                daysLeft,
                                `Oczekiwanie na egzamin MORD (${formatDatePL(bk.examDate)})`
                              )
                            }
                            className="w-full min-h-[40px] rounded-xl border border-[#0d3b8e]/30 bg-blue-50 hover:bg-blue-100 text-[#0d3b8e] text-[11px] font-bold cursor-pointer"
                          >
                            Przewiń czas do dnia egzaminu (+{daysLeft} dni)
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: RESULTS & DOCUMENT STATUS */}
        {tab === 'results' && (
          <div className="space-y-3">
            {/* Document Status Card for selected / active categories */}
            <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#0d3b8e]">
                Status dokumentu — {selectedSpec.title} ({selectedSpec.shortLabel})
              </p>
              {selectedDoc.status === 'none' && !hasSelectedLicense && (
                <p className="text-xs text-slate-600">
                  Brak wniosku w realizacji dla kat. {selectedSpec.displayCode}. Zdaj egzamin na placu manewrowym w ośrodku MORD.
                </p>
              )}
              {selectedDoc.status === 'processing' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-black text-amber-800">
                    <span>W TRAKCIE GENEROWANIA (KAT. {selectedSpec.displayCode})</span>
                    <span className="font-mono tabular-nums">{selectedDocMinutesRemaining} min</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[#0d3b8e] transition-all"
                      style={{
                        width: `${Math.max(
                          6,
                          Math.min(100, Math.round(((30 - selectedDocMinutesRemaining) / 30) * 100))
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="text-[10px] text-slate-600">
                    Zdano: {selectedDoc.passedDate ? formatDatePL(selectedDoc.passedDate) : '—'}{' '}
                    · Egzaminator: {selectedDoc.examinerName || 'MORD'}
                  </p>
                </div>
              )}
              {selectedDoc.status === 'ready_for_pickup' && (
                <div className="space-y-2">
                  {selectedAgeCheck.canPickupDocument ? (
                    <>
                      <p className="text-xs font-black text-emerald-700">
                        DOKUMENT GOTOWY DO ODBIORU — KAT. {selectedSpec.displayCode}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Prawo jazdy kat. {selectedSpec.displayCode} jest gotowe do odbioru w Biurze Administracyjnym MORD oraz aktywne w mObywatelu.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleSyncToWallet(selectedCategory)}
                        className="w-full min-h-[40px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                      >
                        Oznacz jako odebrane w portfelu
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="text-xs font-black text-amber-800">
                        BLANKIET WYDRUKOWANY — ODBIÓR PO UKOŃCZENIU {selectedSpec.minAgeYears} LAT
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Dokument kat. {selectedSpec.displayCode} czeka w MORD, ale odbiór jest możliwy dopiero od{' '}
                        <strong className="font-mono">{formatDatePL(selectedAgeCheck.fullMinAgeDate)}</strong> (pozostało {selectedAgeCheck.daysUntilFullAge} dni).
                      </p>
                      <button
                        type="button"
                        onClick={() => handleSyncToWallet(selectedCategory)}
                        className="w-full min-h-[40px] rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold cursor-pointer"
                      >
                        Odbierz dokument (wymagane {selectedSpec.minAgeYears} lat)
                      </button>
                    </>
                  )}
                </div>
              )}
              {(selectedDoc.status === 'issued' || hasSelectedLicense) &&
                selectedDoc.status !== 'ready_for_pickup' &&
                selectedDoc.status !== 'processing' && (
                  <div className="space-y-1 text-xs">
                    <p className="font-black text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      WYDANY I AKTYWNY (Posiadane kat.:{' '}
                      {mord.earnedCategories.map((c) => formatLicenseCategoryCode(c)).join(', ') ||
                        selectedSpec.displayCode}
                      )
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Data wydania:{' '}
                      <span className="font-mono font-bold">
                        {formatDatePL(
                          selectedDoc.issuedDate || save.drivingLicenseDate || save.currentDate
                        )}
                      </span>
                      {selectedDoc.examinerName
                        ? ` · Egzaminator: ${selectedDoc.examinerName}`
                        : ''}
                    </p>
                  </div>
                )}
            </div>

            {/* History list */}
            <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Historia egzaminów państwowych ({mord.history.length})
              </p>
              {mord.history.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  Nie przystąpiłeś jeszcze do żadnego egzaminu w MORD.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {mord.history.map((item) => (
                    <div key={item.id} className="py-2 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {item.examType === 'theory' ? 'Teoria' : 'Praktyka'} kat. {item.category}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-black ${
                            item.passed ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {item.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          {item.passed ? 'ZDANY' : 'NIEZDANY'}
                        </span>
                      </div>
                      <p className="text-[10px] font-mono text-slate-500">
                        {formatDatePL(item.date)} · {formatGameTime(item.timeMinutes)}
                        {item.examinerName ? ` · ${item.examinerName}` : ''}
                      </p>
                      <p className="text-[11px] text-slate-700 leading-snug">{item.summaryNote}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: NOTIFICATIONS */}
        {tab === 'notifications' && (
          <div className="space-y-2">
            {mord.notifications.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-5 text-center space-y-1.5">
                <Bell className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">Brak powiadomień MORD</p>
                <p className="text-[11px] text-slate-500">
                  Tutaj pojawią się potwierdzenia rezerwacji, wyniki egzaminów i status wydania prawa jazdy.
                </p>
              </div>
            ) : (
              mord.notifications.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl bg-white border border-slate-200 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-[#0d3b8e] leading-snug">{n.title}</p>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                      {formatDatePL(n.date)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-700 leading-snug">{n.body}</p>
                </div>
              ))
            )}
          </div>
        )}

        {/* Footer center note */}
        <p className="text-[10px] text-center text-slate-400 pb-1">{MORD_CENTER_NAME}</p>
      </div>
    </div>
  );
};
