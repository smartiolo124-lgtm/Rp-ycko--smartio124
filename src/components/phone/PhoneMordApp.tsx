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
import { formatDatePL, formatGameTime, formatPLN, getExactAge } from '../../game/catalog';
import {
  bookMordExam,
  checkMordBookingEligibility,
  collectMordLicenseDocument,
  generateAvailableMordSlots,
  getDaysUntilIso,
  getMordDocumentMinutesRemaining,
  getMordState,
  getUnreadMordNotificationsCount,
  isBookingDueOrReady,
  markAllMordNotificationsRead,
  MORD_CENTER_NAME,
  MORD_PRACTICAL_FEE_PLN,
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
  const [selectedCategory, setSelectedCategory] = useState<MordLicenseCategory>('B');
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
  const ageYears = getExactAge(save.birthDate, save.currentDate).years;
  const bankBalance = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;

  const hasLicenseB = Boolean(save.hasDrivingLicense) || mord.earnedCategories.includes('B');
  const hasLicenseC =
    mord.earnedCategories.includes('C') || Boolean(save.trucking?.credentials?.hasCatC);
  const hasLicenseCE =
    mord.earnedCategories.includes('CE') || Boolean(save.trucking?.credentials?.hasCatCE);

  const practicalPassedSelected =
    mord.practicalPassedCategories.includes(selectedCategory) ||
    (selectedCategory === 'B' && hasLicenseB) ||
    (selectedCategory === 'C' && hasLicenseC) ||
    (selectedCategory === 'CE' && hasLicenseCE);

  const hasSelectedLicense =
    (selectedCategory === 'B' && hasLicenseB) ||
    (selectedCategory === 'C' && hasLicenseC) ||
    (selectedCategory === 'CE' && hasLicenseCE);

  const practicalEligibility = useMemo(
    () => checkMordBookingEligibility(save, 'practical', selectedCategory),
    [save, selectedCategory]
  );

  const availableSlots: MordSlotOption[] = useMemo(
    () => generateAvailableMordSlots(save.currentDate, 'practical', slotSeed),
    [save.currentDate, slotSeed]
  );

  const minutesRemaining = getMordDocumentMinutesRemaining(save);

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

  const handleSyncToWallet = () => {
    const res = collectMordLicenseDocument(save, 'wallet');
    onUpdateSave(res.nextState);
    setFeedback({ ok: true, text: res.message });
  };

  const activeEligibility = practicalEligibility;
  const activeFee = MORD_PRACTICAL_FEE_PLN;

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
                Nowe Miasto Bursztynowe · Kat. B / C / C+E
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

            {/* Document status banner if practical passed */}
            {mord.documentB.status === 'processing' && (
              <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 space-y-1">
                <div className="flex items-center justify-between text-xs font-extrabold text-amber-900">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-700" />
                    Generowanie Prawa Jazdy kat. B
                  </span>
                  <span className="font-mono tabular-nums">{minutesRemaining} min</span>
                </div>
                <p className="text-[11px] text-amber-800">
                  Egzamin zdany pozytywnie! Dokument zostanie wydany automatycznie za{' '}
                  <strong className="font-mono">{minutesRemaining} min</strong> czasu w grze.
                </p>
              </div>
            )}

            {mord.documentB.status === 'ready_for_pickup' && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-300 p-3 space-y-2">
                <p className="text-xs font-black text-emerald-900">
                  DOKUMENT GOTOWY DO ODBIORU — Prawo Jazdy kat. B
                </p>
                <p className="text-[11px] text-emerald-800">
                  Uprawnienia są już aktywne w systemie. Możesz je zsynchronizować w mObywatelu lub odebrać blankiet w Biurze MORD.
                </p>
                <button
                  type="button"
                  onClick={handleSyncToWallet}
                  className="w-full min-h-[42px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                >
                  Potwierdź odbiór w portfelu mObywatel
                </button>
              </div>
            )}

            {/* Category Selector Tabs: B / C / C+E */}
            <div className="grid grid-cols-3 gap-1.5 bg-white border border-slate-200 rounded-xl p-1">
              {(
                [
                  { id: 'B', label: 'Kat. B', sub: 'Samochód osob.' },
                  { id: 'C', label: 'Kat. C', sub: 'Ciężarówka >3.5t' },
                  { id: 'CE', label: 'Kat. C+E', sub: 'Zestaw TIR' },
                ] as const
              ).map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setFeedback(null);
                    }}
                    className={`rounded-lg py-2 px-2 text-center transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0d3b8e] text-white'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <p className="text-[11px] font-black leading-none">{cat.label}</p>
                    <p
                      className={`text-[9px] mt-0.5 truncate ${
                        active ? 'text-blue-200' : 'text-slate-500'
                      }`}
                    >
                      {cat.sub}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Category Card */}
            <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-3.5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#0d3b8e]">
                    {selectedCategory === 'B'
                      ? 'Kategoria B · Samochód osobowy (wyłącznie łuk na placu)'
                      : selectedCategory === 'C'
                      ? 'Kategoria C · Samochód ciężarowy (manewry na placu WORD)'
                      : 'Kategoria C+E · Ciągnik siodłowy z naczepą (plac WORD)'}
                  </p>
                  <p className="text-xs font-bold text-slate-900 mt-0.5">
                    Wiek: <span className="font-mono tabular-nums">{ageYears} lat</span> ·{' '}
                    {hasSelectedLicense
                      ? 'Uprawnienia aktywne'
                      : practicalPassedSelected
                      ? 'Egzamin na placu zdany'
                      : 'Wymagany wyłącznie plac manewrowy'}
                  </p>
                </div>
                <ShieldCheck
                  className={`w-5 h-5 shrink-0 ${
                    hasSelectedLicense ? 'text-emerald-600' : 'text-[#0d3b8e]'
                  }`}
                />
              </div>

              <div className="rounded-xl bg-blue-50 border border-blue-200 px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-black text-[#0d3b8e]">
                    Egzamin praktyczny kat. {selectedCategory} — wyłącznie plac manewrowy WORD
                  </p>
                  <span className="font-mono text-[11px] font-black text-[#0d3b8e] shrink-0">
                    {formatPLN(MORD_PRACTICAL_FEE_PLN)}
                  </span>
                </div>
                <p className="text-[10px] text-slate-600 mt-0.5">
                  {selectedCategory === 'B'
                    ? 'Bez testów teoretycznych i bez jazdy po mieście! Egzamin kat. B obejmuje wyłącznie jazdę po łuku na placu manewrowym WORD (przodem i tyłem).'
                    : selectedCategory === 'C'
                    ? 'Bez testów teoretycznych! Egzamin kat. C obejmuje wyłącznie zadania na placu manewrowym WORD (łuk oraz parkowanie skośne, ruszanie na wzniesieniu lub cofanie pod rampę).'
                    : 'Bez testów teoretycznych! Egzamin kat. C+E obejmuje sprzęganie naczepy, jazdę po łuku oraz cofanie zestawem pod rampę na placu manewrowym.'}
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
                  Twoje uprawnienia w MORD (Kat. B, C, C+E)
                </p>
              </div>
              <div className="divide-y divide-slate-100 text-[11px]">
                <div className="py-1.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-800">Kategoria B (Samochody osobowe)</p>
                    <p className="text-[10px] text-slate-500">Egzamin praktyczny: wyłącznie łuk</p>
                  </div>
                  <span
                    className={`text-[10px] font-bold shrink-0 ${
                      hasLicenseB ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {hasLicenseB ? 'AKTYWNA' : 'Dostępna od 18 lat'}
                  </span>
                </div>
                <div className="py-1.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-800">Kategoria C (Ciężarówki)</p>
                    <p className="text-[10px] text-slate-500">Wymagane: kat. B oraz 21 lat · Plac WORD</p>
                  </div>
                  <span
                    className={`text-[10px] font-bold shrink-0 ${
                      hasLicenseC ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {hasLicenseC
                      ? 'AKTYWNA'
                      : hasLicenseB && ageYears >= 21
                      ? 'Gotowa do zapisu'
                      : 'Wymaga kat. B i 21 lat'}
                  </span>
                </div>
                <div className="py-1.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-800">Kategoria C+E (Zestawy TIR)</p>
                    <p className="text-[10px] text-slate-500">Wymagane: kat. C · Sprzęganie i plac WORD</p>
                  </div>
                  <span
                    className={`text-[10px] font-bold shrink-0 ${
                      hasLicenseCE ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {hasLicenseCE ? 'AKTYWNA' : hasLicenseC ? 'Gotowa do zapisu' : 'Wymaga kat. C'}
                  </span>
                </div>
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
            {/* Document Status Card */}
            <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#0d3b8e]">
                Status dokumentu — Prawo Jazdy kat. B
              </p>
              {mord.documentB.status === 'none' && !hasLicenseB && (
                <p className="text-xs text-slate-600">
                  Brak wniosku w realizacji. Zdaj egzamin na placu manewrowym w ośrodku MORD.
                </p>
              )}
              {mord.documentB.status === 'processing' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-black text-amber-800">
                    <span>W TRAKCIE GENEROWANIA</span>
                    <span className="font-mono tabular-nums">{minutesRemaining} min</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[#0d3b8e] transition-all"
                      style={{
                        width: `${Math.max(
                          6,
                          Math.min(100, Math.round(((30 - minutesRemaining) / 30) * 100))
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="text-[10px] text-slate-600">
                    Zdano: {mord.documentB.passedDate ? formatDatePL(mord.documentB.passedDate) : '—'}{' '}
                    · Egzaminator: {mord.documentB.examinerName || 'MORD'}
                  </p>
                </div>
              )}
              {mord.documentB.status === 'ready_for_pickup' && (
                <div className="space-y-2">
                  <p className="text-xs font-black text-emerald-700">
                    DOKUMENT GOTOWY DO ODBIORU
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Prawo jazdy kat. B jest aktywne w mObywatelu i gotowe do fizycznego odbioru w Biurze Administracyjnym MORD.
                  </p>
                  <button
                    type="button"
                    onClick={handleSyncToWallet}
                    className="w-full min-h-[40px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                  >
                    Oznacz jako odebrane w portfelu
                  </button>
                </div>
              )}
              {(mord.documentB.status === 'issued' || hasLicenseB) &&
                mord.documentB.status !== 'ready_for_pickup' &&
                mord.documentB.status !== 'processing' && (
                  <div className="space-y-1 text-xs">
                    <p className="font-black text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      WYDANY I AKTYWNY (Kat. {mord.earnedCategories.join(', ') || 'B'})
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Data wydania:{' '}
                      <span className="font-mono font-bold">
                        {formatDatePL(
                          mord.documentB.issuedDate || save.drivingLicenseDate || save.currentDate
                        )}
                      </span>
                      {mord.documentB.examinerName
                        ? ` · Egzaminator: ${mord.documentB.examinerName}`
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
