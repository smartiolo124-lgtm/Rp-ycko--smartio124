import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Car,
  CheckCircle2,
  ChevronLeft,
  Lock,
  RefreshCw,
  Send,
  ShieldAlert,
  Truck,
  XCircle,
} from 'lucide-react';
import { formatPLN, getExactAge } from '../../game/catalog';
import { isOwnedCarRental } from '../../game/automotiveWebPortals';
import {
  acceptSmugglingOfferRate,
  ensureInitialSmugglingOffer,
  generateSmugglingOffer,
  getSmugglingState,
  isPlayerInPrison,
  markSmugglingOfferRead,
  negotiateSmugglingOffer,
  rejectSmugglingOffer,
  startSmugglingRun,
} from '../../game/engine';
import {
  getCarSmugglingProfile,
  getSmugglingBaronById,
  isCarFullyPaidOffOwned,
  SMUGGLING_BARONS,
  SMUGGLING_MAX_PAYOUT_PLN,
  SMUGGLING_MIN_PAYOUT_PLN,
} from '../../game/smuggling';
import { SaveGame, SmugglingOffer } from '../../game/types';

interface PhoneEncryptedChatAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onRunStarted?: () => void;
}

export const PhoneEncryptedChatApp: React.FC<PhoneEncryptedChatAppProps> = ({
  save,
  onUpdateSave,
  onRunStarted,
}) => {
  const age = getExactAge(save.birthDate, save.currentDate).years;
  const inPrison = isPlayerInPrison(save);
  const sm = getSmugglingState(save);

  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [counterPln, setCounterPln] = useState<number>(30000);
  const [selectedCarId, setSelectedCarId] = useState<string>('');
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  // Ensure an initial tempting message from a stranger appears when 18+ opens the app
  useEffect(() => {
    if (age < 18 || inPrison) return;
    const ensured = ensureInitialSmugglingOffer(save);
    if (ensured !== save) {
      onUpdateSave(ensured);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [age, inPrison]);

  const selectedOffer: SmugglingOffer | null = useMemo(() => {
    if (!selectedOfferId) return null;
    return sm.offers.find((o) => o.id === selectedOfferId) ?? null;
  }, [sm.offers, selectedOfferId]);

  useEffect(() => {
    if (!selectedOffer) return;
    setCounterPln(
      Math.min(
        SMUGGLING_MAX_PAYOUT_PLN,
        Math.max(SMUGGLING_MIN_PAYOUT_PLN, selectedOffer.currentOfferPln + 10000)
      )
    );
  }, [selectedOffer?.id, selectedOffer?.currentOfferPln]);

  const carsAnalysis = useMemo(() => {
    return (save.ownedCars || []).map((car) => {
      const own = isCarFullyPaidOffOwned(save, car);
      const profile = getCarSmugglingProfile(car);
      const fitsCargo = selectedOffer ? selectedOffer.cargoKg <= profile.maxKg : true;
      const hasFuel = (car.fuelPct ?? 100) >= 25;
      const canUse = own.eligible && fitsCargo && hasFuel;
      let blockReason = '';
      if (!own.eligible) blockReason = own.reason || 'Wymagane auto spłacone w 100%.';
      else if (!fitsCargo && selectedOffer)
        blockReason = `Za mała ładowność: auto mieści ${profile.maxKg} kg, a towar waży ${selectedOffer.cargoKg} kg.`;
      else if (!hasFuel) blockReason = 'Za mało paliwa (<25%). Zatankuj pojazd przed trasą.';
      return { car, own, profile, fitsCargo, hasFuel, canUse, blockReason };
    });
  }, [save, selectedOffer]);

  useEffect(() => {
    if (!selectedOffer || selectedOffer.status !== 'agreed') return;
    const firstValid = carsAnalysis.find((c) => c.canUse);
    if (firstValid && !carsAnalysis.some((c) => c.car.id === selectedCarId && c.canUse)) {
      setSelectedCarId(firstValid.car.id);
    }
  }, [selectedOffer?.id, selectedOffer?.status, carsAnalysis, selectedCarId]);

  const handleOpenOffer = (offer: SmugglingOffer) => {
    setFeedback(null);
    setSelectedOfferId(offer.id);
    if (offer.status === 'unread') {
      onUpdateSave(markSmugglingOfferRead(save, offer.id));
    }
  };

  const handleSearchNewContact = () => {
    setFeedback(null);
    const res = generateSmugglingOffer(save);
    if (res.error) {
      setFeedback({ text: res.error, tone: 'err' });
      return;
    }
    onUpdateSave(res.nextState);
    if (res.offer) {
      setSelectedOfferId(res.offer.id);
      setFeedback({
        text: `Otrzymano nową zaszyfrowaną ofertę od ${res.offer.baronAlias}!`,
        tone: 'ok',
      });
    }
  };

  const handleAcceptRate = () => {
    if (!selectedOffer) return;
    const res = acceptSmugglingOfferRate(save, selectedOffer.id);
    if (res.error) {
      setFeedback({ text: res.error, tone: 'err' });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ text: res.message || 'Stawka ustalona.', tone: 'ok' });
  };

  const handleSendCounter = () => {
    if (!selectedOffer) return;
    const res = negotiateSmugglingOffer(save, selectedOffer.id, counterPln);
    if (res.error) {
      setFeedback({ text: res.error, tone: 'err' });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ text: res.message || 'Wysłano kontrofertę.', tone: 'ok' });
  };

  const handleRejectOffer = () => {
    if (!selectedOffer) return;
    const res = rejectSmugglingOffer(save, selectedOffer.id);
    onUpdateSave(res.nextState);
    setFeedback({ text: res.message, tone: 'ok' });
  };

  const handleStartRun = () => {
    if (!selectedOffer || !selectedCarId) {
      setFeedback({ text: 'Wybierz własne spłacone auto albo wynajęty pojazd (np. busa) o odpowiedniej ładowności.', tone: 'err' });
      return;
    }
    const res = startSmugglingRun(save, selectedOffer.id, selectedCarId);
    if (res.error) {
      setFeedback({ text: res.error, tone: 'err' });
      return;
    }
    onUpdateSave(res.nextState);
    onRunStarted?.();
  };

  if (age < 18) {
    return (
      <div className="h-full bg-[#090d12] text-slate-100 p-4 flex flex-col items-center justify-center text-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center">
          <Lock className="w-6 h-6 text-emerald-400" />
        </div>
        <h3 className="text-sm font-bold text-white">Szyfrowany Czat (18+)</h3>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          Kanał szyfrowany i zlecenia międzynarodowe od baronów odblokują się po ukończeniu 18 lat (masz obecnie {age} lat).
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[#080d11] text-slate-100 overflow-hidden">
      {/* Top Header */}
      <div className="px-3 py-2.5 bg-[#0d151c] border-b border-emerald-500/25 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {selectedOffer ? (
            <button
              type="button"
              onClick={() => {
                setSelectedOfferId(null);
                setFeedback(null);
              }}
              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              title="Wróć do listy czatów"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          ) : (
            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-bold text-emerald-300 truncate">
              {selectedOffer ? selectedOffer.baronAlias : 'Szyfrowany Czat E2E'}
            </p>
            <p className="text-[9px] text-slate-400 truncate">
              {selectedOffer
                ? `${selectedOffer.routeLabel} · ${selectedOffer.cargoKg} kg`
                : `Kursy: ${sm.completedRunsCount} · Zarobiono: ${formatPLN(sm.totalCashEarned)}`}
            </p>
          </div>
        </div>

        {!selectedOffer && !inPrison && (
          <button
            type="button"
            onClick={handleSearchNewContact}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/45 px-2 py-1 text-[10px] font-bold text-emerald-300 cursor-pointer shrink-0"
            title="Sprawdź nowe szyfrowane zlecenia przewozu"
          >
            <RefreshCw className="w-3 h-3" />
            Szukaj
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`px-3 py-1.5 text-[10px] font-medium border-b shrink-0 ${
            feedback.tone === 'err'
              ? 'bg-rose-950/90 border-rose-700/60 text-rose-200'
              : 'bg-emerald-950/90 border-emerald-700/60 text-emerald-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* INBOX VIEW */}
      {!selectedOffer ? (
        <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
          {/* Tempting fast-cash banner */}
          <div className="rounded-xl border border-emerald-500/35 bg-gradient-to-br from-emerald-950/60 to-slate-900 p-2.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
              <Banknote className="w-3.5 h-3.5 shrink-0" />
              Szybka gotówka za granicą: 15 000 – 250 000 zł
            </div>
            <p className="text-[10px] text-slate-300 leading-snug">
              Dostępne dla <strong className="text-white">własnych spłaconych aut</strong> oraz{' '}
              <strong className="text-sky-300">pojazdów wynajętych</strong> (np. busa / furgonu z AutoLokale lub VanMarket): małe auto od <strong className="text-emerald-300">200 kg</strong>, sedan/SUV od <strong className="text-emerald-300">450 kg</strong>, bus / dostawczak od <strong className="text-emerald-300">900 kg+</strong>.
            </p>
            <p className="text-[9px] text-amber-300/90">
              ⚠️ Wpadka podczas kontroli patrolu = natychmiastowy areszt i auto na Parkingu Policyjnym!
            </p>
          </div>

          {/* Blocked barons notice */}
          {sm.blockedBaronIds.length > 0 && (
            <div className="rounded-lg border border-rose-500/35 bg-rose-950/40 px-2.5 py-2 space-y-1">
              <p className="text-[10px] font-bold text-rose-300 flex items-center gap-1">
                <ShieldAlert className="w-3 h-3" />
                Zablokowane kontakty (wydani policji):
              </p>
              <div className="flex flex-wrap gap-1">
                {sm.blockedBaronIds.map((bid) => (
                  <span
                    key={bid}
                    className="rounded bg-rose-900/60 border border-rose-700/50 px-1.5 py-0.5 text-[9px] font-semibold text-rose-200"
                  >
                    {getSmugglingBaronById(bid).alias}
                  </span>
                ))}
              </div>
              {sm.blockedBaronIds.length < SMUGGLING_BARONS.length && (
                <p className="text-[9px] text-slate-400">
                  Pozostali baronowie nadal mogą wysyłać Ci oferty przewozu.
                </p>
              )}
            </div>
          )}

          {/* Offer threads list */}
          {sm.offers.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-center space-y-2">
              <p className="text-xs font-semibold text-slate-300">Brak wiadomości na skrzynce</p>
              <p className="text-[10px] text-slate-400">
                Kliknij „Szukaj” u góry lub poczekaj kilka dni, aż nieznajomy odezwie się z ofertą przewozu.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {sm.offers.map((offer) => {
                const isBlocked = sm.blockedBaronIds.includes(offer.baronId);
                const isUnread = offer.status === 'unread' && !isBlocked;
                const statusBadge = isBlocked
                  ? { text: 'ZABLOKOWANY', cls: 'bg-rose-900/80 text-rose-200' }
                  : offer.status === 'unread'
                    ? { text: 'NOWA OFERTA', cls: 'bg-emerald-500 text-slate-950' }
                    : offer.status === 'negotiating'
                      ? { text: 'NEGOCJACJE', cls: 'bg-amber-500/25 text-amber-300 border border-amber-500/40' }
                      : offer.status === 'agreed'
                        ? { text: 'GOTOWY DO TRASY', cls: 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40' }
                        : offer.status === 'completed'
                          ? { text: 'WYPŁACONO', cls: 'bg-sky-500/20 text-sky-300' }
                          : offer.status === 'busted'
                            ? { text: 'WPADKA', cls: 'bg-rose-600/30 text-rose-300' }
                            : { text: 'ODRZUCONA', cls: 'bg-slate-800 text-slate-400' };

                return (
                  <button
                    key={offer.id}
                    type="button"
                    onClick={() => handleOpenOffer(offer)}
                    className={`w-full text-left rounded-xl border p-2.5 transition-all cursor-pointer ${
                      isUnread
                        ? 'border-emerald-400/70 bg-emerald-950/35 hover:bg-emerald-950/55 shadow-sm shadow-emerald-500/10'
                        : 'border-slate-800 bg-slate-900/70 hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                          {isUnread && (
                            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
                          )}
                          {offer.baronAlias}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate mt-0.5">
                          {offer.routeLabel} · {offer.cargoKg} kg
                        </p>
                      </div>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold shrink-0 ${statusBadge.cls}`}>
                        {statusBadge.text}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[10px]">
                      <span className="font-mono font-bold text-emerald-400">
                        💵 {formatPLN(offer.currentOfferPln)} gotówki
                      </span>
                      <span className="text-slate-500">
                        {offer.requiredTier === 'van'
                          ? 'Bus / Dostawczak'
                          : offer.requiredTier === 'medium'
                            ? 'Większe / Bus'
                            : 'Małe lub większe'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* THREAD & NEGOTIATION / CAR PICKER VIEW */
        <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
          {/* Contract summary */}
          <div className="rounded-xl border border-emerald-500/30 bg-slate-900/90 p-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                Aktualna stawka
              </span>
              <span className="font-mono text-sm font-black text-emerald-400">
                {formatPLN(selectedOffer.currentOfferPln)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              <div className="rounded-lg bg-slate-950/80 px-2 py-1 border border-slate-800">
                <span className="text-slate-400 block text-[9px]">Ładunek</span>
                <span className="font-bold text-white">{selectedOffer.cargoKg} kg</span>
              </div>
              <div className="rounded-lg bg-slate-950/80 px-2 py-1 border border-slate-800">
                <span className="text-slate-400 block text-[9px]">Kierunek</span>
                <span className="font-bold text-white">{selectedOffer.country} ({selectedOffer.distanceKm} km)</span>
              </div>
            </div>
          </div>

          {/* Chat messages */}
          <div className="space-y-1.5">
            {selectedOffer.messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-xl px-2.5 py-2 text-[11px] leading-snug ${
                  msg.sender === 'player'
                    ? 'ml-6 bg-emerald-700/30 border border-emerald-500/40 text-emerald-50'
                    : 'mr-4 bg-slate-800/90 border border-slate-700/80 text-slate-100'
                }`}
              >
                <p className="text-[9px] font-bold opacity-70 mb-0.5">
                  {msg.sender === 'player' ? 'Ty' : selectedOffer.baronAlias}
                </p>
                <p>{msg.text}</p>
              </div>
            ))}
          </div>

          {/* NEGOTIATION CONTROLS */}
          {(selectedOffer.status === 'unread' || selectedOffer.status === 'negotiating') &&
            !sm.blockedBaronIds.includes(selectedOffer.baronId) && (
              <div className="rounded-xl border border-amber-500/35 bg-slate-900/95 p-2.5 space-y-2.5">
                <p className="text-[11px] font-bold text-amber-300">
                  Negocjacja stawki za przewóz ({selectedOffer.cargoKg} kg)
                </p>

                <button
                  type="button"
                  onClick={handleAcceptRate}
                  className="w-full rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs py-2 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Zgadzam się na {formatPLN(selectedOffer.currentOfferPln)}
                </button>

                <div className="border-t border-slate-800 pt-2 space-y-2">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-300 font-semibold">Zaproponuj swoją stawkę:</span>
                    <span className="font-mono font-bold text-amber-300">
                      {formatPLN(counterPln)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={SMUGGLING_MIN_PAYOUT_PLN}
                    max={SMUGGLING_MAX_PAYOUT_PLN}
                    step={1000}
                    value={counterPln}
                    onChange={(e) => setCounterPln(Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                  <div className="flex items-center justify-between gap-1 text-[9px] text-slate-400 font-mono">
                    <span>15 000 zł</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setCounterPln((v) => Math.min(SMUGGLING_MAX_PAYOUT_PLN, v + 5000))
                        }
                        className="rounded bg-slate-800 hover:bg-slate-700 px-1.5 py-0.5 text-slate-200 cursor-pointer"
                      >
                        +5k
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCounterPln((v) => Math.min(SMUGGLING_MAX_PAYOUT_PLN, v + 15000))
                        }
                        className="rounded bg-slate-800 hover:bg-slate-700 px-1.5 py-0.5 text-slate-200 cursor-pointer"
                      >
                        +15k
                      </button>
                    </div>
                    <span>250 000 zł</span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={handleSendCounter}
                      className="rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] py-1.5 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Kontroferta
                    </button>
                    <button
                      type="button"
                      onClick={handleRejectOffer}
                      className="rounded-lg bg-slate-800 hover:bg-rose-900/70 text-rose-300 border border-rose-500/30 font-bold text-[11px] py-1.5 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Odrzuć
                    </button>
                  </div>
                </div>
              </div>
            )}

          {/* AGREED: VEHICLE SELECTION & LAUNCH */}
          {selectedOffer.status === 'agreed' && !sm.blockedBaronIds.includes(selectedOffer.baronId) && (
            <div className="rounded-xl border border-emerald-500/45 bg-emerald-950/25 p-2.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5" />
                  Wybierz własne auto lub wynajęty pojazd (min. {selectedOffer.cargoKg} kg)
                </p>
              </div>

              {carsAnalysis.length === 0 ? (
                <div className="rounded-lg border border-amber-500/35 bg-amber-950/40 p-2.5 text-[10px] text-amber-200 space-y-1">
                  <p className="font-bold flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Brak pojazdu w Garażu!
                  </p>
                  <p>
                    Kup własny samochód na OLX / w Salonie albo wynajmij busa lub dostawczaka w wypożyczalni (AutoLokale / VanMarket — np. Fiat Ducato, Toyota Proace 9-os., MB Sprinter), aby przewozić paczki za granicę.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {carsAnalysis.map(({ car, profile, canUse, blockReason }) => {
                    const isRental = isOwnedCarRental(save, car);
                    return (
                      <button
                        key={car.id}
                        type="button"
                        disabled={!canUse}
                        onClick={() => setSelectedCarId(car.id)}
                        className={`w-full text-left rounded-lg border p-2 transition-all ${
                          !canUse
                            ? 'border-slate-800 bg-slate-900/50 opacity-65 cursor-not-allowed'
                            : selectedCarId === car.id
                              ? 'border-emerald-400 bg-emerald-900/35 cursor-pointer'
                              : 'border-slate-700 bg-slate-900/80 hover:border-emerald-500/50 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[11px] font-bold text-white truncate flex items-center gap-1.5">
                            <span className="truncate">{car.config.brand} {car.config.modelName}</span>
                            {isRental && (
                              <span className="rounded bg-sky-500/25 border border-sky-400/40 px-1 py-0.5 text-[8.5px] font-extrabold text-sky-300 shrink-0">
                                WYNAJĘTY
                              </span>
                            )}
                          </span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                              canUse
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {profile.shortTierLabel}
                          </span>
                        </div>
                        <p className="text-[9px] text-slate-400 mt-0.5">
                          Tablice: {car.plateNumber} · Paliwo: {Math.round(car.fuelPct ?? 100)}%
                          {isRental && car.rentalEndDate ? ` · Wynajem do ${car.rentalEndDate}` : ''}
                        </p>
                        {!canUse && blockReason && (
                          <p className="text-[9px] text-rose-300 mt-1 leading-tight">{blockReason}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                disabled={!selectedCarId || !carsAnalysis.some((c) => c.car.id === selectedCarId && c.canUse)}
                onClick={handleStartRun}
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-black text-xs py-2.5 flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                <Truck className="w-4 h-4" />
                Wyrusz w trasę ({formatPLN(selectedOffer.currentOfferPln)} gotówki)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
