import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Building2,
  CheckCircle2,
  Coffee,
  PhoneCall,
  ShieldCheck,
  Truck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { formatDatePL, formatGameTime, formatPLN } from '../game/catalog';
import {
  buyMordCafeItem,
  callMordBookingInWaitingRoom,
  checkInMordBookingAtReception,
  collectMordLicenseDocument,
  DRIVING_LICENSE_CATEGORIES,
  evaluateLicenseAgeEligibility,
  formatExactAgePL,
  formatLicenseCategoryCode,
  getAllMordDocuments,
  getDaysUntilIso,
  getMordDocumentMinutesRemaining,
  getMordState,
  isBookingDueOrReady,
  MORD_CAFE_MENU,
  MORD_CENTER_NAME,
  MordExamBooking,
  MordLicenseCategory,
  MordRoomId,
  syncMordDocumentIssuanceTimer,
} from '../game/mordSystem';
import { SaveGame } from '../game/types';

interface MordFacilityModalProps {
  save: SaveGame;
  initialRoom: MordRoomId;
  onClose: () => void;
  onUpdateSave: (next: SaveGame) => void;
  onStartPracticalExam: (booking: MordExamBooking) => void;
  onOpenMordPhoneApp?: () => void;
}

const ROOM_TABS: Array<{
  id: MordRoomId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'reception', label: 'Recepcja', shortLabel: 'Recepcja', icon: PhoneCall },
  { id: 'waiting_room', label: 'Poczekalnia', shortLabel: 'Poczekalnia', icon: Users },
  { id: 'mini_restaurant', label: 'Mini Restauracja', shortLabel: 'Bistro', icon: Coffee },
  { id: 'admin_office', label: 'Biuro Administracyjne', shortLabel: 'Biuro', icon: Briefcase },
];

export const MordFacilityModal: React.FC<MordFacilityModalProps> = ({
  save,
  initialRoom,
  onClose,
  onUpdateSave,
  onStartPracticalExam,
  onOpenMordPhoneApp,
}) => {
  const [activeRoom, setActiveRoom] = useState<MordRoomId>(initialRoom);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [receptionInfoOpen, setReceptionInfoOpen] = useState(false);

  useEffect(() => {
    setActiveRoom(initialRoom);
  }, [initialRoom]);

  useEffect(() => {
    const sync = syncMordDocumentIssuanceTimer(save);
    if (sync.changed) {
      onUpdateSave(sync.nextState);
    }
  }, [save.currentDate, save.currentTimeMinutes]);

  const mord = useMemo(() => getMordState(save), [save]);
  const ageLabel = useMemo(
    () => formatExactAgePL(save.birthDate, save.currentDate),
    [save.birthDate, save.currentDate]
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
  const issuedDocs = useMemo(
    () => allDocs.filter((d) => d.status === 'issued'),
    [allDocs]
  );

  const dueBookings = useMemo(
    () => mord.activeBookings.filter((b) => isBookingDueOrReady(save, b)),
    [mord.activeBookings, save]
  );
  const practicalBooking = useMemo(
    () => mord.activeBookings.find((b) => b.examType === 'practical') || null,
    [mord.activeBookings]
  );

  const handleReceptionCheckIn = (bookingId: string) => {
    const res = checkInMordBookingAtReception(save, bookingId);
    if (!res.ok) {
      setFeedback({ ok: false, text: res.message });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ ok: true, text: res.message });
  };

  const handleWaitingRoomCall = (bookingId: string) => {
    const res = callMordBookingInWaitingRoom(save, bookingId);
    if (!res.ok) {
      setFeedback({ ok: false, text: res.message });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ ok: true, text: res.message });
  };

  const handleBuyCafe = (itemId: string) => {
    const item = MORD_CAFE_MENU.find((i) => i.id === itemId);
    if (!item) return;
    const res = buyMordCafeItem(save, item);
    if (!res.ok) {
      setFeedback({ ok: false, text: res.message });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ ok: true, text: res.message });
  };

  const handleOfficePickup = (category?: MordLicenseCategory) => {
    const res = collectMordLicenseDocument(save, 'office', category);
    onUpdateSave(res.nextState);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const cashBalance = save.cashBalance ?? 0;
  const bankBalance = save.bankBalance ?? save.balance ?? 0;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-[#f5f8fc] text-slate-900 shadow-2xl border border-blue-900/20 overflow-hidden">
        {/* Header */}
        <div className="bg-[#0d3b8e] text-white px-4 py-3.5 flex items-center justify-between gap-3 border-b-4 border-[#facc15] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5 text-[#facc15]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black tracking-tight leading-tight truncate">
                MORD · Wojewódzki Ośrodek Ruchu Drogowego
              </h2>
              <p className="text-xs text-blue-100/90 truncate">
                {formatDatePL(save.currentDate)} · {formatGameTime(save.currentTimeMinutes)} ·{' '}
                {save.playerName} ({ageLabel})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Zamknij panel MORD"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4-Room Navigation Bar */}
        <div className="grid grid-cols-4 bg-white border-b border-slate-200 shrink-0">
          {ROOM_TABS.map((room) => {
            const Icon = room.icon;
            const active = activeRoom === room.id;
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => {
                  setActiveRoom(room.id);
                  setFeedback(null);
                }}
                className={`min-h-[48px] px-1.5 py-2 flex flex-col sm:flex-row items-center justify-center gap-1 text-[11px] font-bold border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0d3b8e] text-[#0d3b8e] bg-blue-50/70'
                    : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{room.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {feedback && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold border flex items-start gap-2.5 ${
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

          {/* ================= ROOM 1: RECEPCJA ================= */}
          {activeRoom === 'reception' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#0d3b8e]">
                      Stanowisko Recepcji · Weryfikacja Tożsamości i Numerki
                    </p>
                    <h3 className="text-base font-black text-slate-900 mt-0.5">
                      Recepcjonistka MORD — Pani Anna
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      „Dzień dobry! Proszę okazać dokument tożsamości i potwierdzić numer kolejki z aplikacji MORD. Po zameldowaniu zaprosimy Pana do Poczekalni.”
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReceptionInfoOpen((v) => !v)}
                    className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 shrink-0 cursor-pointer"
                  >
                    {receptionInfoOpen ? 'Ukryj informacje' : 'Info o egzaminach'}
                  </button>
                </div>

                {receptionInfoOpen && (
                  <div className="rounded-xl bg-blue-50/80 border border-blue-200 p-3 text-xs text-slate-800 space-y-1.5">
                    <p className="font-extrabold text-[#0d3b8e]">
                      Zasady zdawania prawa jazdy w MORD Nowe Miasto Bursztynowe (Kat. AM, A1, B, C, C+E):
                    </p>
                    <p>
                      1. Zapisu dokonujesz bezpośrednio w aplikacji <strong>MORD</strong> na telefonie (opłata z mBanku). Kat. <strong>AM</strong> od 13 lat i 9 mies. (odbiór od <strong>14 lat</strong>), kat. <strong>A1</strong> od 15 lat i 9 mies. (odbiór od <strong>16 lat</strong>), kat. <strong>B</strong> od 17 lat i 9 mies. (odbiór od <strong>18 lat</strong>). Po uzyskaniu kat. <strong>B</strong> można od <strong>18 lat</strong> przystąpić do egzaminu na kat. <strong>C</strong> (a po uzyskaniu kat. C — do <strong>C+E</strong>).
                    </p>
                    <p>
                      2. <strong>Wyłącznie plac manewrowy WORD (B: 222 zł · C: 1 450 zł · C+E: 1 980 zł):</strong> kat. AM, A1 oraz B obejmują rzeczywistą jazdę po łuku (przodem i tyłem). Kat. <strong>C</strong> odbywa się ciężarówką rozłączoną (4 wymagające manewry: łuk, górka, parkowanie skośne, rampa), a kat. <strong>C+E</strong> obejmuje <strong>sprzęganie ciągnika z naczepą</strong> oraz trudne manewry całym zestawem złączonym z naczepą.
                    </p>
                    <p>
                      3. Po zdaniu egzaminu na placu manewrowym dokument prawa jazdy drukuje się w <strong>30 minut czasu w grze</strong>, a odbiór gotowego dokumentu wymaga ukończenia pełnego wieku minimalnego dla danej kategorii.
                    </p>
                  </div>
                )}
              </div>

              {/* Active Bookings Check-in */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-black text-slate-900">
                    Twoje rezerwacje w systemie MORD
                  </h4>
                  {onOpenMordPhoneApp && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenMordPhoneApp();
                      }}
                      className="text-xs font-bold text-[#0d3b8e] hover:underline cursor-pointer"
                    >
                      Otwórz aplikację MORD na telefonie →
                    </button>
                  )}
                </div>

                {mord.activeBookings.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600">
                    Nie masz aktualnie żadnej aktywnej rezerwacji na egzamin. Otwórz aplikację <strong>MORD</strong> w telefonie, aby wybrać termin egzaminu.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {mord.activeBookings.map((bk) => {
                      const isDue = isBookingDueOrReady(save, bk);
                      const daysLeft = getDaysUntilIso(save.currentDate, bk.examDate);
                      return (
                        <div
                          key={bk.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-0.5">
                            <p className="text-xs font-black text-[#0d3b8e]">
                              Egzamin praktyczny kat. {bk.category} (Plac manewrowy) · Kolejka{' '}
                              <span className="font-mono">{bk.queueNumber}</span>
                            </p>
                            <p className="text-xs text-slate-700 font-mono">
                              Termin: {formatDatePL(bk.examDate)} · godz.{' '}
                              {formatGameTime(bk.examTimeMinutes)}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {bk.identityVerified
                                ? `Tożsamość zweryfikowana · Status: ${
                                    bk.status === 'called' ? 'Wywołany' : 'W poczekalni'
                                  }`
                                : isDue
                                ? 'Termin aktywny — podejdź do potwierdzenia tożsamości'
                                : `Do egzaminu pozostało ${daysLeft} dni`}
                            </p>
                          </div>

                          <div className="shrink-0">
                            {bk.status === 'scheduled' ? (
                              <button
                                type="button"
                                disabled={!isDue}
                                onClick={() => handleReceptionCheckIn(bk.id)}
                                className="min-h-[42px] px-4 rounded-xl bg-[#0d3b8e] hover:bg-[#092b69] disabled:bg-slate-300 disabled:text-slate-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <UserCheck className="w-4 h-4" />
                                {isDue ? 'Okaż dokument i zamelduj się' : `Dostępne za ${daysLeft} dni`}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setActiveRoom('waiting_room')}
                                className="min-h-[42px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                              >
                                Przejdź do Poczekalni →
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= ROOM 2: POCZEKALNIA ================= */}
          {activeRoom === 'waiting_room' && (
            <div className="space-y-4">
              {/* Digital Queue Board */}
              <div className="rounded-2xl bg-[#0b1730] text-white p-4 border-2 border-[#1e40af] space-y-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-blue-300">
                      Tablica wywołań na żywo · Poczekalnia MORD
                    </p>
                    <p className="text-sm font-black text-[#facc15]">
                      KOLEJKA EGZAMINÓW PAŃSTWOWYCH
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-lg font-black tabular-nums text-white">
                      {formatGameTime(save.currentTimeMinutes)}
                    </span>
                    <span className="block text-[10px] text-blue-300">
                      {formatDatePL(save.currentDate)}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-center justify-between font-mono text-xs">
                  <div>
                    <span className="text-[10px] text-blue-300 block">
                      PLAC MANEWROWY WORD · ŁUK I STANOWISKA
                    </span>
                    <span className="text-base font-black text-[#facc15]">
                      {practicalBooking && practicalBooking.status !== 'scheduled'
                        ? practicalBooking.queueNumber
                        : 'P-104'}
                    </span>
                  </div>
                  <span className="text-right text-blue-100">
                    {practicalBooking?.examiner && practicalBooking.status !== 'scheduled'
                      ? practicalBooking.examiner.lastName
                      : 'Stanowisko Łuk #1'}
                  </span>
                </div>
              </div>

              {/* Player Queue Status & Calling Action */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                <h4 className="text-sm font-black text-slate-900">
                  Oczekiwanie na wywołanie numeru
                </h4>

                {dueBookings.length === 0 ? (
                  <p className="text-xs text-slate-600">
                    Nie masz dziś wyznaczonego egzaminu. Jeśli posiadasz rezerwację na przyszły termin, sprawdź zakładkę „Terminy” w aplikacji MORD.
                  </p>
                ) : (
                  dueBookings.map((bk) => (
                    <div
                      key={bk.id}
                      className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-black text-[#0d3b8e]">
                            Twój numer: <span className="font-mono text-sm">{bk.queueNumber}</span> ·{' '}
                            Plac manewrowy kat. {bk.category}
                          </p>
                          <p className="text-[11px] text-slate-600 mt-0.5">
                            {bk.status === 'scheduled'
                              ? 'Najpierw podejdź do Recepcji i potwierdź swoją tożsamość.'
                              : bk.status === 'checked_in'
                              ? 'Jesteś na liście kolejkowej — poczekaj na wywołanie z głośników.'
                              : `Wywołano! Egzaminator ${bk.examiner?.fullName} czeka przy pojeździe egzaminacyjnym „L” na placu manewrowym.`}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {bk.status === 'scheduled' && (
                          <button
                            type="button"
                            onClick={() => setActiveRoom('reception')}
                            className="min-h-[42px] px-4 rounded-xl bg-[#0d3b8e] hover:bg-[#092b69] text-white text-xs font-bold cursor-pointer"
                          >
                            Wróć do Recepcji
                          </button>
                        )}
                        {bk.status === 'checked_in' && (
                          <button
                            type="button"
                            onClick={() => handleWaitingRoomCall(bk.id)}
                            className="min-h-[42px] px-4 rounded-xl bg-[#0d3b8e] hover:bg-[#092b69] text-white text-xs font-bold cursor-pointer"
                          >
                            Oczekuj na wywołanie numeru {bk.queueNumber}
                          </button>
                        )}
                        {bk.status === 'called' && (
                          <button
                            type="button"
                            onClick={() => onStartPracticalExam(bk)}
                            className="min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                          >
                            Spotkaj egzaminatora ({bk.examiner?.fullName}) i wyjdź na plac →
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}



          {/* ================= ROOM 4: MINI RESTAURACJA ================= */}
          {activeRoom === 'mini_restaurant' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                      Mini Restauracja MORD · Kawa, napoje i przekąski
                    </p>
                    <h3 className="text-base font-black text-slate-900">
                      Kawiarnia i bufet dla kandydatów na kierowców
                    </h3>
                  </div>
                  <div className="text-right text-xs font-mono">
                    <span className="text-slate-500">Gotówka: </span>
                    <strong className="text-slate-900">{formatPLN(cashBalance)}</strong>
                    <span className="text-slate-400 mx-1.5">·</span>
                    <span className="text-slate-500">Karta: </span>
                    <strong className="text-slate-900">{formatPLN(bankBalance)}</strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {MORD_CAFE_MENU.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">{item.name}</p>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          Energia +{item.energyGain} · Stres -{item.stressRelief}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleBuyCafe(item.id)}
                        className="min-h-[40px] px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold font-mono shrink-0 cursor-pointer"
                      >
                        {formatPLN(item.pricePln)}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= ROOM 5: BIURO ADMINISTRACYJNE ================= */}
          {activeRoom === 'admin_office' && (
            <div className="space-y-4">
              {/* Document Issuance & Pickup */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#0d3b8e]" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#0d3b8e]">
                      Biuro Administracyjne · Wydział Praw Jazdy
                    </p>
                    <h3 className="text-base font-black text-slate-900">
                      Odbiór dokumentów i sprawy egzaminacyjne
                    </h3>
                  </div>
                </div>

                {processingDocs.map((doc) => {
                  const docLabel = formatLicenseCategoryCode(doc.category);
                  const rem = getMordDocumentMinutesRemaining(save, doc.category);
                  return (
                    <div key={`office-proc-${doc.category}`} className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-black text-amber-900">
                        <span>Trwa drukowanie i rejestracja Prawa Jazdy kat. {docLabel}</span>
                        <span className="font-mono">Pozostało {rem} min</span>
                      </div>
                      <p className="text-xs text-amber-800">
                        Egzaminator: <strong>{doc.examinerName}</strong>. Po upływie 30 minut czasu w grze dokument zmieni status na „DOKUMENT GOTOWY DO ODBIORU”.
                      </p>
                    </div>
                  );
                })}

                {readyDocs.map((doc) => {
                  const spec = DRIVING_LICENSE_CATEGORIES[doc.category];
                  const docLabel = formatLicenseCategoryCode(doc.category);
                  const docAgeCheck = evaluateLicenseAgeEligibility(
                    save.birthDate,
                    save.currentDate,
                    spec.minAgeYears,
                    spec.earlyExamMonths
                  );
                  return (
                    <div
                      key={`office-ready-${doc.category}`}
                      className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        docAgeCheck.canPickupDocument
                          ? 'bg-emerald-50 border-emerald-300'
                          : 'bg-amber-50 border-amber-300'
                      }`}
                    >
                      <div>
                        <p
                          className={`text-xs font-black ${
                            docAgeCheck.canPickupDocument ? 'text-emerald-900' : 'text-amber-900'
                          }`}
                        >
                          {docAgeCheck.canPickupDocument
                            ? `DOKUMENT GOTOWY DO ODBIORU — Prawo Jazdy kat. ${docLabel}`
                            : `BLANKIET WYDRUKOWANY (ODBIÓR OD ${spec.minAgeYears} LAT) — Kat. ${docLabel}`}
                        </p>
                        <p
                          className={`text-xs mt-0.5 ${
                            docAgeCheck.canPickupDocument ? 'text-emerald-800' : 'text-amber-800'
                          }`}
                        >
                          {docAgeCheck.canPickupDocument
                            ? 'Blankiet czeka w okienku administracyjnym MORD. Uprawnienia działają też w mObywatelu.'
                            : `Zgodnie z przepisami odbiór gotowego dokumentu wymaga ukończenia pełnych ${spec.minAgeYears} lat (od ${formatDatePL(docAgeCheck.fullMinAgeDate)}, pozostało ${docAgeCheck.daysUntilFullAge} dni).`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOfficePickup(doc.category)}
                        className={`min-h-[42px] px-4 rounded-xl text-white text-xs font-black shrink-0 cursor-pointer ${
                          docAgeCheck.canPickupDocument
                            ? 'bg-emerald-700 hover:bg-emerald-800'
                            : 'bg-amber-700 hover:bg-amber-800'
                        }`}
                      >
                        Odbierz Prawo Jazdy kat. {docLabel}
                      </button>
                    </div>
                  );
                })}

                {issuedDocs.length > 0 && (
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 text-xs text-emerald-900 space-y-1">
                    <p>
                      <strong>Wydane i aktywne kategorie prawa jazdy:</strong>{' '}
                      <strong className="font-mono">
                        {mord.earnedCategories.map((c) => formatLicenseCategoryCode(c)).join(', ') ||
                          issuedDocs.map((d) => formatLicenseCategoryCode(d.category)).join(', ')}
                      </strong>
                    </p>
                    <p className="text-[11px] text-emerald-800">
                      Ostatnie wydanie:{' '}
                      <span className="font-mono">
                        {formatDatePL(
                          issuedDocs[issuedDocs.length - 1]?.issuedDate ||
                            save.drivingLicenseDate ||
                            save.currentDate
                        )}
                      </span>
                    </p>
                  </div>
                )}

                {processingDocs.length === 0 && readyDocs.length === 0 && issuedDocs.length === 0 && (
                  <p className="text-xs text-slate-600">
                    Brak gotowych dokumentów do odbioru. Po zdaniu egzaminu na placu manewrowym (kat. AM, A1, B, C lub C+E) tutaj odbierzesz swój dokument po osiągnięciu wymaganego wieku minimalnego.
                  </p>
                )}
              </div>

              {/* All License Categories Age Guide */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <Truck className="w-5 h-5 text-[#0d3b8e]" />
                  <h4 className="text-sm font-black text-slate-900">
                    Kategorie prawa jazdy w MORD (AM, A1, B, C, C+E)
                  </h4>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong>Kategoria AM</strong> (od 14 lat) i <strong>Kategoria A1</strong> (od 16 lat) otwierają drogę do jednośladów, <strong>kategoria B</strong> (od 18 lat) do aut osobowych, a po jej uzyskaniu od <strong>18 lat</strong> możesz ubiegać się o wymagające egzaminy zawodowe <strong>C</strong> (ciężarówka rozłączona, 1 450 zł) oraz <strong>C+E</strong> (ciągnik + sprzęganie z naczepą, 1 980 zł).
                </p>
              </div>
            </div>
          )}

          <p className="text-[11px] text-center text-slate-400">{MORD_CENTER_NAME}</p>
        </div>
      </div>
    </div>
  );
};
