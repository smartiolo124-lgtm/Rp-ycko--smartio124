import React, { useMemo, useState } from 'react';
import {
  Award,
  Car,
  CheckCircle2,
  Clock,
  KeyRound,
  Plus,
  RefreshCw,
  Sliders,
  Star,
  Tag,
  UserCheck,
  X,
} from 'lucide-react';
import { formatPLN, formatShortDatePL } from '../game/catalog';
import {
  acceptClientRentalOffer,
  calculateSuggestedRentalRate,
  delistCarFromP2PRental,
  ensureP2PRentalState,
  listCarForP2PRental,
  refreshP2PRentalInquiries,
  rejectClientRentalOffer,
  terminateP2PRentalEarly,
} from '../game/p2pCarRentalEngine';
import { SaveGame } from '../game/types';

interface CarRentalHostModalProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  initialCarId?: string;
  initialTab?: 'inquiries' | 'offers' | 'active' | 'history';
  embedded?: boolean;
}

export const CarRentalHostModal: React.FC<CarRentalHostModalProps> = ({
  save,
  onUpdateSave,
  onClose,
  initialCarId,
  initialTab = 'inquiries',
  embedded = false,
}) => {
  const p2p = useMemo(() => ensureP2PRentalState(save), [save]);
  const [activeTab, setActiveTab] = useState<'inquiries' | 'offers' | 'active' | 'history'>(
    initialCarId ? 'offers' : initialTab
  );

  // Form state for editing/listing a car
  const [selectedCarId, setSelectedCarId] = useState<string>(
    initialCarId || save.ownedCars?.[0]?.id || ''
  );
  const [dailyRateInput, setDailyRateInput] = useState<string>('');
  const [depositInput, setDepositInput] = useState<string>('');
  const [kmLimitSelect, setKmLimitSelect] = useState<number>(250);
  const [allowUberDeliveryCheck, setAllowUberDeliveryCheck] = useState<boolean>(true);
  const [minAgeSelect, setMinAgeSelect] = useState<number>(21);

  // Local notification banner
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const selectedCar = useMemo(
    () => (save.ownedCars || []).find((c) => c.id === selectedCarId) || save.ownedCars?.[0] || null,
    [save.ownedCars, selectedCarId]
  );

  // Synchronize form when selected car changes
  React.useEffect(() => {
    if (selectedCar) {
      const existingOffer = p2p.offers[selectedCar.id];
      const { suggestedRatePln, suggestedDepositPln } = calculateSuggestedRentalRate(selectedCar);
      setDailyRateInput(String(existingOffer?.dailyRatePln || suggestedRatePln));
      setDepositInput(String(existingOffer?.depositPln || suggestedDepositPln));
      setKmLimitSelect(typeof existingOffer?.kmLimitPerDay === 'number' ? existingOffer.kmLimitPerDay : 250);
      setAllowUberDeliveryCheck(existingOffer?.allowUberDelivery ?? true);
      setMinAgeSelect(existingOffer?.minDriverAge || 21);
    }
  }, [selectedCar, p2p.offers]);

  // Summary statistics
  const totalEarnedAllTime = p2p.totalEarningsAllTime || 0;
  const listedCarsCount = Object.values(p2p.offers).filter((o) => o.isListed).length;
  const activeRentalsCount = p2p.activeRentals.filter((r) => r.status === 'active').length;
  const inquiriesCount = p2p.inquiries.length;

  const handleListOrUpdate = () => {
    if (!selectedCar) return;
    const rate = Math.max(50, Math.round(Number(dailyRateInput) || 120));
    const deposit = Math.max(300, Math.round(Number(depositInput) || 1000));

    const res = listCarForP2PRental(save, selectedCar.id, {
      dailyRatePln: rate,
      depositPln: deposit,
      kmLimitPerDay: kmLimitSelect,
      allowUberDelivery: allowUberDeliveryCheck,
      minDriverAge: minAgeSelect,
    });

    setNotice({ ok: res.ok, text: res.message });
    if (res.ok) {
      onUpdateSave(res.nextState);
    }
  };

  const handleDelist = (carId: string) => {
    const res = delistCarFromP2PRental(save, carId);
    setNotice({ ok: res.ok, text: res.message });
    if (res.ok) {
      onUpdateSave(res.nextState);
    }
  };

  const handleAcceptInquiry = (inquiryId: string) => {
    const res = acceptClientRentalOffer(save, inquiryId);
    setNotice({ ok: res.ok, text: res.message });
    if (res.ok) {
      onUpdateSave(res.nextState);
    }
  };

  const handleRejectInquiry = (inquiryId: string) => {
    const res = rejectClientRentalOffer(save, inquiryId);
    setNotice({ ok: res.ok, text: res.message });
    if (res.ok) {
      onUpdateSave(res.nextState);
    }
  };

  const handleTerminateEarly = (rentalId: string) => {
    const res = terminateP2PRentalEarly(save, rentalId);
    setNotice({ ok: res.ok, text: res.message });
    if (res.ok) {
      onUpdateSave(res.nextState);
    }
  };

  const handleRefreshInquiries = () => {
    const res = refreshP2PRentalInquiries(save);
    setNotice({ ok: res.ok, text: res.message });
    if (res.ok) {
      onUpdateSave(res.nextState);
    }
  };

  const innerCard = (
    <div
      className={
        embedded
          ? 'w-full h-full bg-white dark:bg-slate-900 flex flex-col overflow-hidden'
          : 'relative w-full max-w-5xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden'
      }
    >
        {/* Header */}
        <div className="shrink-0 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70 p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-md">
                <KeyRound className="w-6 h-6" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                    AutoShare P2P — Wynajem aut (Host)
                  </h2>
                  <span className="inline-flex items-center rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    Zarabiaj na flocie
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Wystawiaj swoje prywatne samochody na wynajem, ustalaj stawki dobowe i akceptuj zweryfikowanych klientów.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Stats Strip */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-2.5">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Zarobki łączne</span>
              <span className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatPLN(totalEarnedAllTime)}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-2.5">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Nowe zapytania</span>
              <span className="font-mono text-base font-bold text-amber-500 tabular-nums">
                {inquiriesCount} {inquiriesCount === 1 ? 'oferta' : 'ofert'}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-2.5">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Auta w trasie (klienci)</span>
              <span className="font-mono text-base font-bold text-sky-500 tabular-nums">
                {activeRentalsCount} {activeRentalsCount === 1 ? 'auto' : 'aut'}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-2.5">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Wystawione na giełdzie</span>
              <span className="font-mono text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {listedCarsCount} / {save.ownedCars.length}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="shrink-0 flex border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6 gap-2 sm:gap-6 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('inquiries')}
            className={`py-3 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
              activeTab === 'inquiries'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Otrzymane oferty najmu</span>
            {inquiriesCount > 0 && (
              <span className="rounded-full bg-amber-500 text-white font-mono text-[10px] px-1.5 py-0.2">
                {inquiriesCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('offers')}
            className={`py-3 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
              activeTab === 'offers'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Składaj oferty (Moje auta)</span>
            <span className="rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono text-[10px] px-1.5 py-0.2">
              {save.ownedCars.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('active')}
            className={`py-3 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
              activeTab === 'active'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>Flota w trasie</span>
            {activeRentalsCount > 0 && (
              <span className="rounded-full bg-sky-500 text-white font-mono text-[10px] px-1.5 py-0.2">
                {activeRentalsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-3 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
              activeTab === 'history'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Historia rozliczeń</span>
          </button>
        </div>

        {/* Notice Message */}
        {notice && (
          <div
            className={`px-6 py-2.5 text-xs flex items-center justify-between border-b ${
              notice.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="font-bold underline ml-2 cursor-pointer"
            >
              Zamknij
            </button>
          </div>
        )}

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* ===================== TAB 1: INCOMING INQUIRIES (PRZYJMOWANIE OFERT) ===================== */}
          {activeTab === 'inquiries' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Otrzymane zapytania od klientów
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Przejrzyj oferty przesłane przez zainteresowanych kierowców i zaakceptuj warunki najmu.
                  </p>
                </div>
                {listedCarsCount > 0 && (
                  <button
                    type="button"
                    onClick={handleRefreshInquiries}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Szukaj nowych zapytań</span>
                  </button>
                )}
              </div>

              {p2p.inquiries.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 p-8 text-center space-y-3">
                  <UserCheck className="mx-auto w-10 h-10 text-slate-400 opacity-60" />
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Brak oczekujących zapytań o wynajem
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    Aby klienci mogli składać oferty, upewnij się, że masz wystawione samochody w zakładce{' '}
                    <strong>„Składaj oferty (Moje auta)”</strong>. Nowe zapytania pojawiają się regularnie każdego dnia.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('offers')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Wystaw samochód na wynajem
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {p2p.inquiries.map((inq) => {
                    const car = (save.ownedCars || []).find((c) => c.id === inq.carId);
                    if (!car) return null;

                    return (
                      <div
                        key={inq.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 space-y-3.5 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                      >
                        {/* Header: Client & Car */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-xl shrink-0">
                              {inq.clientAvatarEmoji}
                            </span>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                                  {inq.clientName}
                                </h4>
                                <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/10 px-1.5 py-0.2 text-[10.5px] font-bold text-amber-600 dark:text-amber-400">
                                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                  {inq.clientRating.toFixed(2)}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {inq.clientTripsCount} odbytych wynajmów · {inq.clientAge} lat · Styl:{' '}
                                <strong className="text-slate-700 dark:text-slate-300">{inq.clientDrivingStyle}</strong>
                              </p>
                            </div>
                          </div>

                          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10.5px] font-mono text-slate-600 dark:text-slate-400">
                            Wygasa za {inq.expiresInDays} d
                          </span>
                        </div>

                        {/* Vehicle details */}
                        <div className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-950 p-2.5 border border-slate-100 dark:border-slate-800/80">
                          <div className="flex items-center gap-2">
                            <Car className="w-4 h-4 text-sky-500 shrink-0" />
                            <div>
                              <span className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                                {car.config.brand} {car.config.modelName}
                              </span>
                              <span className="ml-2 font-mono text-[10.5px] text-slate-500">
                                ({car.plateNumber})
                              </span>
                            </div>
                          </div>
                          <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            {inq.offeredDailyRatePln} PLN / doba
                          </span>
                        </div>

                        {/* Purpose & Proposal notes */}
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium">
                            <Award className="w-3.5 h-3.5 text-indigo-500" />
                            <span>Cel wynajmu:</span>
                            <span className="text-slate-900 dark:text-white font-semibold">
                              {inq.rentalPurpose}
                            </span>
                          </div>
                          <p className="text-slate-500 dark:text-slate-400 text-[11px] italic bg-slate-50/60 dark:bg-slate-950/40 p-2 rounded border border-slate-100 dark:border-slate-800/50">
                            „{inq.notes}”
                          </p>
                        </div>

                        {/* Contract terms breakdown */}
                        <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-2">
                          <div>
                            <span className="text-[10px] font-sans text-slate-400 block">Czas trwania</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {inq.durationDays} {inq.durationDays === 1 ? 'doba' : 'dni'}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-sans text-slate-400 block">Kaucja zwrotna</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {formatPLN(inq.depositPln)}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-sans text-slate-400 block">Twój zysk (z góry)</span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">
                              +{formatPLN(inq.totalPayoutPln)}
                            </span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleAcceptInquiry(inq.id)}
                            className="flex-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-3 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Przyjmij ofertę (+{formatPLN(inq.totalPayoutPln)})</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRejectInquiry(inq.id)}
                            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 text-slate-700 dark:text-slate-300 text-xs font-semibold py-2.5 px-3 transition-colors cursor-pointer"
                          >
                            Odrzuć
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ===================== TAB 2: OFFERS & LISTING CARS (SKŁADANIE OFERTY) ===================== */}
          {activeTab === 'offers' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Zarządzaj ofertami wynajmu własnych samochodów
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Wybierz pojazd, skonfiguruj stawkę dobową, kaucję oraz warunki i wystaw ofertę na giełdę AutoShare P2P.
                </p>
              </div>

              {save.ownedCars.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 p-8 text-center space-y-2">
                  <Car className="mx-auto w-10 h-10 text-slate-400 opacity-60" />
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Brak zakupionych pojazdów w garażu
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    Kup pojazd w salonie 3D, u dealera lub na OLX, aby móc zarabiać na jego podnajmowaniu innym kierowcom.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left Column: Owned Vehicles Picker */}
                  <div className="lg:col-span-5 space-y-3">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      Wybierz samochód z garażu ({save.ownedCars.length})
                    </p>

                    <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                      {save.ownedCars.map((car) => {
                        const offer = p2p.offers[car.id];
                        const isSelected = selectedCar?.id === car.id;
                        const isRented = p2p.activeRentals.some(
                          (r) => r.carId === car.id && r.status === 'active'
                        );
                        const carInquiries = p2p.inquiries.filter((inq) => inq.carId === car.id);

                        return (
                          <button
                            key={car.id}
                            type="button"
                            onClick={() => setSelectedCarId(car.id)}
                            className={`w-full text-left rounded-xl border p-3 flex items-center justify-between gap-3 transition-all cursor-pointer ${
                              isSelected
                                ? 'border-emerald-500 bg-emerald-500/[0.06] ring-1 ring-emerald-500/30'
                                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                                  {car.config.brand} {car.config.modelName}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
                                <span>{car.plateNumber}</span>
                                <span>·</span>
                                <span>{formatPLN(car.currentValue)}</span>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              {isRented ? (
                                <span className="rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 text-[10.5px] font-bold px-2 py-0.5">
                                  W trasie
                                </span>
                              ) : offer?.isListed ? (
                                <div>
                                  <span className="rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10.5px] font-bold px-2 py-0.5 block">
                                    {offer.dailyRatePln} zł/d
                                  </span>
                                  {carInquiries.length > 0 && (
                                    <span className="text-[10px] text-amber-500 font-mono mt-0.5 block">
                                      {carInquiries.length} {carInquiries.length === 1 ? 'zapytanie' : 'zapytania'}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="rounded bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10.5px] px-2 py-0.5">
                                  W garażu
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right Column: Offer Configuration Form */}
                  {selectedCar && (
                    <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5 space-y-5">
                      <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                              {selectedCar.config.brand} {selectedCar.config.modelName}
                            </h4>
                            <span className="font-mono text-xs text-slate-500">
                              ({selectedCar.year} r. · {selectedCar.plateNumber})
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Wartość rynkowa: <strong className="text-slate-800 dark:text-slate-200">{formatPLN(selectedCar.currentValue)}</strong> · Moc: {selectedCar.config.hp} KM
                          </p>
                        </div>

                        {p2p.offers[selectedCar.id]?.isListed ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-3 py-1 text-xs font-bold border border-emerald-500/30">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Oferta aktywna
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-3 py-1 text-xs font-medium">
                            Niewystawiony
                          </span>
                        )}
                      </div>

                      {/* Suggested Pricing Box */}
                      {(() => {
                        const sug = calculateSuggestedRentalRate(selectedCar);
                        return (
                          <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3 text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-emerald-800 dark:text-emerald-300">
                                💡 Sugerowana rynkowa stawka najmu ({sug.categoryLabel})
                              </span>
                              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                                ~{sug.suggestedRatePln} PLN / doba
                              </span>
                            </div>
                            <p className="text-emerald-700/80 dark:text-emerald-400/80 text-[11px]">
                              Zalecany przedział: {sug.minRatePln} – {sug.maxRatePln} PLN/doba · Kaucja:~{sug.suggestedDepositPln} PLN.
                            </p>
                          </div>
                        );
                      })()}

                      {/* Config Form Fields */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Stawka dobowa za wynajem (PLN / doba)
                          </label>
                          <input
                            type="number"
                            min={50}
                            step={10}
                            value={dailyRateInput}
                            onChange={(e) => setDailyRateInput(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Wymagana kaucja zwrotna (PLN)
                          </label>
                          <input
                            type="number"
                            min={300}
                            step={100}
                            value={depositInput}
                            onChange={(e) => setDepositInput(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Dzienny limit kilometrów
                          </label>
                          <select
                            value={kmLimitSelect}
                            onChange={(e) => setKmLimitSelect(Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
                          >
                            <option value={150}>150 km / doba (ekonomiczny)</option>
                            <option value={250}>250 km / doba (standard)</option>
                            <option value={400}>400 km / doba (dalekie trasy)</option>
                            <option value={0}>Bez limitu km (VIP)</option>
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Minimalny wiek kierowcy
                          </label>
                          <select
                            value={minAgeSelect}
                            onChange={(e) => setMinAgeSelect(Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
                          >
                            <option value={18}>18+ lat (wszyscy kierowcy)</option>
                            <option value={21}>21+ lat (min. 1 rok prawa jazdy)</option>
                            <option value={25}>25+ lat (doświadczeni kierowcy)</option>
                          </select>
                        </div>
                      </div>

                      <div className="pt-1">
                        <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                          <input
                            type="checkbox"
                            checked={allowUberDeliveryCheck}
                            onChange={(e) => setAllowUberDeliveryCheck(e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <span>Zezwalaj na pracę w przewozie osób i kurierce (Uber / Bolt / InPost)</span>
                        </label>
                      </div>

                      {/* Action buttons */}
                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={handleListOrUpdate}
                          className="flex-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-4 flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                        >
                          <Tag className="w-4 h-4" />
                          <span>
                            {p2p.offers[selectedCar.id]?.isListed
                              ? 'Zaktualizuj warunki oferty'
                              : 'Wystaw ofertę na giełdę AutoShare'}
                          </span>
                        </button>

                        {p2p.offers[selectedCar.id]?.isListed && (
                          <button
                            type="button"
                            onClick={() => handleDelist(selectedCar.id)}
                            className="rounded-lg border border-rose-300 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 font-semibold text-xs py-2.5 px-4 transition-colors cursor-pointer"
                          >
                            Wycofaj ofertę
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ===================== TAB 3: CURRENT ACTIVE RENTALS (FLOTA W TRASIE) ===================== */}
          {activeTab === 'active' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Pojazdy aktualnie w trasie u klientów
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Podgląd samochodów wypożyczonych innym kierowcom, przejechanych kilometrów i terminów zwrotu.
                </p>
              </div>

              {p2p.activeRentals.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 p-8 text-center space-y-2">
                  <KeyRound className="mx-auto w-10 h-10 text-slate-400 opacity-60" />
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Żadne Twoje auto nie jest obecnie w trasie
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    Zaakceptuj ofertę klienta w zakładce <strong>„Otrzymane oferty najmu”</strong>, aby przekazać samochód i zacząć zarabiać.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {p2p.activeRentals.map((rental) => (
                    <div
                      key={rental.id}
                      className="rounded-xl border border-sky-500/40 bg-sky-500/[0.03] dark:bg-sky-500/[0.05] p-4 space-y-3.5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 dark:bg-sky-900/40 text-xl shrink-0">
                            {rental.clientAvatarEmoji}
                          </span>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                                {rental.clientName}
                              </h4>
                              <span className="rounded bg-sky-500/20 text-sky-700 dark:text-sky-300 text-[10px] font-bold px-1.5 py-0.2">
                                W trasie
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Cel: <strong className="text-slate-700 dark:text-slate-300">{rental.rentalPurpose}</strong>
                            </p>
                          </div>
                        </div>

                        <span className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400">
                          Zwraca: {formatShortDatePL(rental.endDate)}
                        </span>
                      </div>

                      {/* Car info banner */}
                      <div className="rounded-lg bg-white dark:bg-slate-900 p-2.5 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <Car className="w-4 h-4 text-sky-500" />
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {rental.brand} {rental.model}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">({rental.plateNumber})</span>
                        </div>
                        <span className="font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          {rental.dailyRatePln} zł/doba
                        </span>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 p-2">
                        <div>
                          <span className="text-[10px] font-sans text-slate-400 block">Pozostało</span>
                          <span className="font-bold text-sky-600 dark:text-sky-400">
                            {rental.daysRemaining} {rental.daysRemaining === 1 ? 'doba' : 'dni'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] font-sans text-slate-400 block">Przejechano</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            +{rental.drivenKmSoFar} km
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] font-sans text-slate-400 block">Zarobek</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            +{formatPLN(rental.totalExpectedEarningsPln)}
                          </span>
                        </div>
                      </div>

                      {/* Early Recall Action */}
                      <button
                        type="button"
                        onClick={() => handleTerminateEarly(rental.id)}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 text-slate-700 dark:text-slate-300 text-xs font-semibold py-2 transition-colors cursor-pointer"
                      >
                        Zakończ wynajem przedwcześnie (odbierz auto)
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ===================== TAB 4: HISTORY AND EARNINGS ===================== */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Historia zrealizowanych wynajmów i rozliczeń
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Rejestr zakończonych umów, opinie klientów oraz podsumowanie wypracowanych zysków.
                </p>
              </div>

              {p2p.completedHistory.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 p-8 text-center space-y-2">
                  <Clock className="mx-auto w-10 h-10 text-slate-400 opacity-60" />
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Brak zakończonych wynajmów w historii
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Gdy klienci zwrócą pojazdy po upływie okresu najmu, ich protokoły zwrotu oraz zyski pojawią się w tym miejscu.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                  {p2p.completedHistory.map((rec) => (
                    <div key={rec.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                            {rec.brand} {rec.model}
                          </span>
                          <span className="font-mono text-xs text-slate-400">({rec.plateNumber})</span>
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-2 py-0.2 text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3 h-3" />
                            Rozliczony
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Najemca: <strong>{rec.clientName}</strong> · Cel: {rec.rentalPurpose} · {rec.durationDays} dni (+{rec.drivenKm} km)
                        </p>
                        <p className="text-[11px] text-slate-500 italic">„{rec.conditionFeedback}”</p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          +{formatPLN(rec.totalEarningsPln)}
                        </span>
                        <span className="block text-[11px] text-slate-400 font-mono">
                          {formatShortDatePL(rec.endDate)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
  );

  if (embedded) {
    return innerCard;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4 backdrop-blur-sm animate-fade-in overflow-y-auto">
      {innerCard}
    </div>
  );
};
