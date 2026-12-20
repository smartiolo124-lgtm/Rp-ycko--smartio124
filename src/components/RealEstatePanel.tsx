import React, { useState } from 'react';
import {
  AlertTriangle,
  BedDouble,
  Building2,
  Car,
  CheckCircle2,
  Crown,
  Eye,
  Home,
  KeyRound,
  MapPin,
  Package,
  ShieldCheck,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { formatPLN, getExactAge } from '../game/catalog';
import {
  RelocationSummary,
  bookLuxuryHotelStay,
  buyProperty,
  getGarageCapacity,
  getRealEstateState,
  moveIntoOwnedProperty,
  rentProperty,
} from '../game/engine';
import {
  HOTELS_CATALOG,
  PROPERTIES_CATALOG,
  PropertyBuildingKind,
  calculateMovingFee,
} from '../game/realEstate';
import { getAdulthoodHousingState } from '../game/adulthoodHousing';
import { HotelId, PropertyId, SaveGame } from '../game/types';
import { PropertyPreviewModal } from './PropertyPreviewModal';

interface RealEstatePanelProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  compact?: boolean;
  allowCashPayment?: boolean;
  initialFilter?: 'all' | 'rent' | 'buy';
  initialSection?: 'properties' | 'hotels';
  highlightPropertyIds?: PropertyId[];
  buildingBannerTitle?: string;
  onHotelBooked?: (info: { hotelName: string; subtitle: string; costPaid: number }) => void;
  onNavigateToLive?: () => void;
  onClose?: () => void;
}

export const RealEstatePanel: React.FC<RealEstatePanelProps> = ({
  save,
  onUpdateSave,
  compact = false,
  allowCashPayment = true,
  initialFilter = 'all',
  initialSection = 'properties',
  highlightPropertyIds,
  buildingBannerTitle,
  onHotelBooked,
  onNavigateToLive,
  onClose,
}) => {
  const [section, setSection] = useState<'properties' | 'hotels'>(initialSection);
  const [filter, setFilter] = useState<'all' | 'rent' | 'buy'>(initialFilter);
  const [kindFilter, setKindFilter] = useState<'all' | PropertyBuildingKind>('all');
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');
  const [hotelNights, setHotelNights] = useState<number>(1);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [previewPropertyId, setPreviewPropertyId] = useState<PropertyId | null>(null);
  const [relocationSummary, setRelocationSummary] = useState<RelocationSummary | null>(null);

  const effectivePayMethod: 'bank' | 'cash' =
    !allowCashPayment && payMethod === 'cash' ? 'bank' : payMethod;

  const re = getRealEstateState(save);
  const ah = getAdulthoodHousingState(save);
  const age = getExactAge(save.birthDate, save.currentDate).years;
  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = save.cashBalance ?? 0;
  const garageCap = getGarageCapacity(save);
  const ownedCarsCount = (save.ownedCars || []).filter((c) => !c.confiscatedByPolice).length;

  const selectedBalance = effectivePayMethod === 'cash' ? cashBal : bankBal;

  const handleRent = (propertyId: PropertyId) => {
    const res = rentProperty(save, propertyId, effectivePayMethod);
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ type: 'ok', text: res.message || 'Wynajęto nieruchomość.' });
    if (res.relocation) setRelocationSummary(res.relocation);
  };

  const handleBuy = (propertyId: PropertyId) => {
    const res = buyProperty(save, propertyId, effectivePayMethod);
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ type: 'ok', text: res.message || 'Kupiono nieruchomość na własność.' });
    if (res.relocation) setRelocationSummary(res.relocation);
  };

  const handleMove = (propertyId: PropertyId) => {
    const res = moveIntoOwnedProperty(save, propertyId, effectivePayMethod);
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ type: 'ok', text: res.message || 'Przeprowadzono pod nowy adres.' });
    if (res.relocation) setRelocationSummary(res.relocation);
  };

  const handleBookHotel = (hotelId: HotelId) => {
    const res = bookLuxuryHotelStay(save, hotelId, hotelNights, effectivePayMethod);
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ type: 'ok', text: res.message || 'Zarezerwowano nocleg w hotelu.' });
    const hotelSpec = HOTELS_CATALOG.find((h) => h.id === hotelId);
    if (hotelSpec && onHotelBooked) {
      onHotelBooked({
        hotelName: hotelSpec.name,
        subtitle: `${hotelNights} ${hotelNights === 1 ? 'noc' : hotelNights < 5 ? 'noce' : 'nocy'} · Siły 100%, Stres -${hotelSpec.stressRelief}%`,
        costPaid: Math.round(hotelSpec.pricePerNight * hotelNights),
      });
    }
  };

  const previewProperty = previewPropertyId
    ? PROPERTIES_CATALOG.find((p) => p.id === previewPropertyId) ?? null
    : null;

  const evictionWarnings = re.evictionWarnings ?? 0;

  const content = (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {/* Portal Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3
              className={`font-display font-bold text-slate-900 dark:text-slate-100 truncate ${
                compact ? 'text-sm' : 'text-lg'
              }`}
            >
              Domy.pl — Nieruchomości i Przeprowadzki
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              18 unikalnych lokali z własnym adresem, wnętrzem i podjazdem na mapie miasta
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            aria-label="Zamknij"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {ah.livingStatus === 'homeless' && (
        <div className="rounded-xl border border-amber-400 bg-amber-50 dark:border-amber-700/80 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100">
          <p className="font-bold">⚠️ Status: BEZDOMNY — szukasz nowego miejsca zamieszkania</p>
          <p className="mt-0.5 text-[11px] opacity-90">
            Wynajmij mieszkanie lub kup nieruchomość poniżej, aby zamieszkać pod nowym adresem. Tymczasowo możesz też wykupić nocleg w zakładce <strong>Hotele VIP</strong>.
          </p>
        </div>
      )}

      {ah.livingStatus === 'rented' && evictionWarnings > 0 && (
        <div className="rounded-xl border border-red-400 bg-red-50 dark:border-red-800 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-950 dark:text-red-100 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">
              Zaległy czynsz — Ostrzeżenie eksmisyjne ({evictionWarnings}/2)
            </p>
            <p className="mt-0.5 text-[11px] opacity-90">
              {evictionWarnings === 1
                ? 'Nie opłaciłeś ostatniego czynszu. Zapewnij środki na koncie przed kolejnym miesiącem, inaczej otrzymasz drugie ostrzeżenie lub eksmisję.'
                : 'Ostatnie ostrzeżenie przed eksmisją! Kolejny nieopłacony czynsz rozwiąże umowę najmu i ustawi status BEZDOMNY.'}
            </p>
          </div>
        </div>
      )}

      {/* Top Section Tabs: Mieszkania & Wille vs Luksusowe Hotele */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setSection('properties')}
          className={`rounded-xl border px-3 py-2 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            section === 'properties'
              ? 'border-emerald-500 bg-emerald-600 text-white shadow-sm'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Home className="w-4 h-4 shrink-0" />
          <span>Mieszkania i Wille ({PROPERTIES_CATALOG.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSection('hotels')}
          className={`rounded-xl border px-3 py-2 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            section === 'hotels'
              ? 'border-amber-500 bg-amber-600 text-white shadow-sm'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Crown className="w-4 h-4 shrink-0" />
          <span>Hotele VIP (do 250k/noc)</span>
        </button>
      </div>

      {/* Balances, Residence & Garage Capacity */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-2.5 py-2">
          <span className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400 block">
            Bank (mBank)
          </span>
          <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatPLN(bankBal)}
          </span>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-2.5 py-2">
          <span className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400 block">
            {allowCashPayment ? `Portfel · Garaż ${ownedCarsCount}/${garageCap}` : `Pojemność garażu`}
          </span>
          <span className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {allowCashPayment ? formatPLN(cashBal) : `${ownedCarsCount} / ${garageCap} aut`}
          </span>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-2.5 py-2 min-w-0">
          <span className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400 block">
            Aktualny adres
          </span>
          <span className="font-semibold text-slate-900 dark:text-slate-100 truncate block">
            {ah.livingStatus === 'homeless' ? 'Brak (BEZDOMNY)' : ah.currentAddress}
          </span>
        </div>
      </div>

      {/* Mode Filter & Payment Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {section === 'properties' ? (
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 p-0.5 bg-slate-100 dark:bg-slate-900 text-[11px] font-semibold">
            {([
              ['all', `Wszystkie (${PROPERTIES_CATALOG.length})`],
              ['rent', 'Wynajem'],
              ['buy', 'Kupno'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  filter === key
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            <BedDouble className="w-3.5 h-3.5 text-amber-500" />
            <span>Liczba nocy:</span>
            {[1, 2, 3, 7].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setHotelNights(n)}
                className={`px-2 py-0.5 rounded border text-[11px] font-bold cursor-pointer ${
                  hotelNights === n
                    ? 'border-amber-500 bg-amber-500 text-slate-950'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {n} {n === 1 ? 'noc' : n < 5 ? 'noce' : 'nocy'}
              </button>
            ))}
          </div>
        )}

        <div className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400">
          <Wallet className="w-3.5 h-3.5" />
          <span>Płatność:</span>
          <button
            type="button"
            onClick={() => setPayMethod('bank')}
            className={`px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer ${
              effectivePayMethod === 'bank'
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-300 dark:border-slate-700'
            }`}
          >
            Bank
          </button>
          {allowCashPayment && (
            <button
              type="button"
              onClick={() => setPayMethod('cash')}
              className={`px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer ${
                effectivePayMethod === 'cash'
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              Gotówka
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-lg border px-3 py-2 text-xs font-medium ${
            notice.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-800 dark:text-red-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {section === 'properties' ? (
        <div className="space-y-3">
          {buildingBannerTitle && highlightPropertyIds && highlightPropertyIds.length > 0 && (
            <div className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs text-sky-900 dark:text-sky-200 flex items-center justify-between gap-2">
              <span>
                Oglądasz budynek na mapie: <strong>{buildingBannerTitle}</strong> — oferta lokalu została wyróżniona na górze listy.
              </span>
            </div>
          )}

          {/* Building kind filter */}
          <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
            {([
              ['all', `Wszystkie (${PROPERTIES_CATALOG.length})`],
              ['block', `Bloki (${PROPERTIES_CATALOG.filter((p) => p.buildingKind === 'block').length})`],
              ['apartment', `Apartamenty (${PROPERTIES_CATALOG.filter((p) => p.buildingKind === 'apartment').length})`],
              ['house', `Domy (${PROPERTIES_CATALOG.filter((p) => p.buildingKind === 'house').length})`],
              ['villa', `Wille i Pałace (${PROPERTIES_CATALOG.filter((p) => p.buildingKind === 'villa').length})`],
            ] as const).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setKindFilter(k)}
                className={`px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                  kindFilter === k
                    ? 'border-emerald-500 bg-emerald-600 text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {[...PROPERTIES_CATALOG]
            .filter((p) => kindFilter === 'all' || p.buildingKind === kindFilter)
            .sort((a, b) => {
              const aHl = highlightPropertyIds?.includes(a.id) ? 1 : 0;
              const bHl = highlightPropertyIds?.includes(b.id) ? 1 : 0;
              return bHl - aHl;
            })
            .map((prop) => {
              const isCurrent =
                (ah.livingStatus === 'owned' || ah.livingStatus === 'rented') &&
                re.propertyId === prop.id;
              const isOwned = re.ownedPropertyIds.includes(prop.id);
              const isRentActiveHere =
                isCurrent && (ah.livingStatus === 'rented' || re.mode === 'rent');
              const isHighlighted = Boolean(highlightPropertyIds?.includes(prop.id));
              const moving = calculateMovingFee(save, prop.id);
              const rentTotalDue = prop.rentMonthly + moving.totalFee;
              const buyTotalDue = prop.buyPrice + moving.totalFee;
              const canAffordBuy = age >= 18 && selectedBalance >= buyTotalDue;
              const canAffordRent = selectedBalance >= rentTotalDue;
              const canAffordMove = selectedBalance >= moving.totalFee;

              const kindLabel =
                prop.buildingKind === 'block'
                  ? 'Blok'
                  : prop.buildingKind === 'apartment'
                    ? 'Apartament'
                    : prop.buildingKind === 'house'
                      ? 'Dom'
                      : 'Willa';

              const availabilityText = isCurrent
                ? isOwned
                  ? 'Twoje obecne miejsce zamieszkania (Własność)'
                  : 'Obecny wynajem'
                : isOwned
                  ? 'Nieruchomość na Twoją własność — gotowa do wprowadzenia'
                  : 'Dostępna do wynajmu i zakupu';

              return (
                <div
                  key={prop.id}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    isHighlighted
                      ? 'border-sky-500 ring-2 ring-sky-500/20 bg-sky-50/40 dark:bg-sky-950/20'
                      : isCurrent
                        ? 'border-emerald-500/70 bg-emerald-50/40 dark:bg-emerald-950/20'
                        : prop.tier >= 7
                          ? 'border-amber-500/40 bg-amber-50/20 dark:bg-slate-900'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: prop.accentHex }}
                        />
                        <h4 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                          {prop.name}
                        </h4>
                      </div>
                      <p className="mt-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span className="inline-flex items-center gap-1 text-slate-800 dark:text-slate-200 font-semibold">
                          <MapPin className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          {prop.address}
                        </span>
                        <span>·</span>
                        <span>{prop.district}</span>
                        <span>·</span>
                        <span>
                          {kindLabel} (Poz. {prop.tier})
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        {prop.subtitle}
                      </p>
                    </div>

                    {(() => {
                      const partnerMeta = re.partnerOwnedProperties?.[prop.id];
                      return (
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {isCurrent ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 text-white px-2 py-0.5 text-[10px] font-bold uppercase shrink-0">
                              <CheckCircle2 className="w-3 h-3" />
                              {isOwned ? 'Twój dom' : 'Wynajmujesz'}
                            </span>
                          ) : isOwned ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-sky-600 text-white px-2 py-0.5 text-[10px] font-bold uppercase shrink-0">
                              <ShieldCheck className="w-3 h-3" />
                              Własność
                            </span>
                          ) : isHighlighted ? (
                            <span className="inline-flex items-center rounded-md bg-sky-500/15 text-sky-700 dark:text-sky-300 px-2 py-0.5 text-[10px] font-bold shrink-0">
                              Wybrany budynek
                            </span>
                          ) : null}
                          {partnerMeta && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                                partnerMeta.saleApproved
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                              }`}
                            >
                              {partnerMeta.saleApproved ? '✓' : '🔒'}{' '}
                              {partnerMeta.ownershipType === 'rent' ? 'Najem partnera' : 'Majątek partnera'}:{' '}
                              {partnerMeta.ownerName}
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Key structural specs & availability inline */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-700 dark:text-slate-300">
                    <span className="font-mono tabular-nums font-semibold">
                      {prop.areaSqm} m²
                    </span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">
                      {prop.roomsCount} {prop.roomsCount === 1 ? 'pokój' : prop.roomsCount < 5 ? 'pokoje' : 'pokoi'}
                    </span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">
                      Garaż: {prop.garageSlots} {prop.garageSlots === 1 ? 'auto' : prop.garageSlots < 5 ? 'auta' : 'aut'}
                    </span>
                    {prop.hasGarden && (
                      <>
                        <span>·</span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                          Ogród
                        </span>
                      </>
                    )}
                    {prop.hasDriveway && (
                      <>
                        <span>·</span>
                        <span>Prywatny podjazd</span>
                      </>
                    )}
                    {prop.hasPool && (
                      <>
                        <span>·</span>
                        <span className="text-sky-700 dark:text-sky-400 font-medium">
                          Basen
                        </span>
                      </>
                    )}
                  </div>

                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Status: <span className="font-medium text-slate-700 dark:text-slate-300">{availabilityText}</span>
                    {prop.features.length > 0 && ` · ${prop.features.join(' · ')}`}
                  </p>

                  {/* Prices + Moving Fee */}
                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-2.5 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                        Wynajem (kaucja 1×)
                      </span>
                      <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatPLN(prop.rentMonthly)} / mies.
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                        Zakup (media {formatPLN(prop.utilitiesMonthly)}/m.)
                      </span>
                      <span className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatPLN(prop.buyPrice)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                        Przeprowadzka & transport
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                        {isCurrent
                          ? 'Mieszkasz tutaj'
                          : moving.totalFee > 0
                            ? `+${formatPLN(moving.totalFee)}`
                            : '0 zł (gratis)'}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewPropertyId(prop.id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 px-3 py-2 text-xs font-semibold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      Obejrzyj nieruchomość
                    </button>

                    {isOwned ? (
                      isCurrent ? (
                        <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 ml-1">
                          <Home className="w-3.5 h-3.5" />
                          Mieszkasz tutaj na własność — płacisz tylko media ({formatPLN(prop.utilitiesMonthly)}/mies.).
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAffordMove}
                          onClick={() => handleMove(prop.id)}
                          className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                            canAffordMove
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          Przeprowadź się ({moving.totalFee > 0 ? `przeprowadzka ${formatPLN(moving.totalFee)}` : '0 zł — Twoja własność'})
                        </button>
                      )
                    ) : (
                      <>
                        {(filter === 'all' || filter === 'rent') && (
                          <button
                            type="button"
                            disabled={isRentActiveHere || !canAffordRent}
                            onClick={() => handleRent(prop.id)}
                            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                              isRentActiveHere || !canAffordRent
                                ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                            }`}
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            {isRentActiveHere
                              ? 'Aktualny wynajem'
                              : `Wynajmij (${formatPLN(rentTotalDue)})`}
                          </button>
                        )}

                        {(filter === 'all' || filter === 'buy') && (
                          <button
                            type="button"
                            disabled={!canAffordBuy}
                            onClick={() => handleBuy(prop.id)}
                            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                              canAffordBuy
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                            title={age < 18 ? 'Wymagane 18 lat' : undefined}
                          >
                            <Home className="w-3.5 h-3.5" />
                            {age < 18 ? 'Kup (od 18 lat)' : `Kup (${formatPLN(buyTotalDue)})`}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      ) : (
        /* Luxury Hotels Catalog */
        <div className="space-y-3">
          {HOTELS_CATALOG.map((hotel) => {
            const totalCost = hotel.pricePerNight * hotelNights;
            const canAfford = selectedBalance >= totalCost;
            const stressRelief = Math.min(
              100,
              Math.round(hotel.stressRelief * (1 + (hotelNights - 1) * 0.35))
            );
            const happinessBoost = Math.min(
              100,
              Math.round(hotel.happinessGain * (1 + (hotelNights - 1) * 0.3))
            );

            return (
              <div
                key={hotel.id}
                className={`rounded-xl border p-3.5 transition-colors ${
                  hotel.pricePerNight >= 100000
                    ? 'border-amber-500/60 bg-amber-50/40 dark:bg-amber-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 text-[10px] font-bold">
                        {'★'.repeat(Math.min(5, hotel.stars))} {hotel.stars}★
                      </span>
                      <h4 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                        {hotel.icon} {hotel.name}
                      </h4>
                    </div>
                    <p className="mt-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      {hotel.roomTypeLabel}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {hotel.subtitle}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="block font-mono text-sm font-black text-amber-600 dark:text-amber-400 tabular-nums">
                      {formatPLN(hotel.pricePerNight)}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">za 1 noc</span>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold">
                  <span className="text-emerald-700 dark:text-emerald-400">
                    ⚡ 100% Energii
                  </span>
                  <span>·</span>
                  <span className="text-sky-700 dark:text-sky-400">
                    🧘 Stres -{stressRelief}%
                  </span>
                  <span>·</span>
                  <span className="text-amber-700 dark:text-amber-400">
                    ✨ Szczęście +{happinessBoost}%
                  </span>
                </div>

                {hotel.perks.length > 0 && (
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {hotel.perks.join(' · ')}
                  </p>
                )}

                <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                  <div className="text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      Razem ({hotelNights} {hotelNights === 1 ? 'noc' : hotelNights < 5 ? 'noce' : 'nocy'}):{' '}
                    </span>
                    <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatPLN(totalCost)}
                    </strong>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => handleBookHotel(hotel.id)}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                      canAfford
                        ? 'bg-amber-600 hover:bg-amber-500 text-white cursor-pointer shadow-sm'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Zamelduj się ({formatPLN(totalCost)})
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive Property Preview Modal */}
      {previewProperty && (() => {
        const isCurrent =
          (ah.livingStatus === 'owned' || ah.livingStatus === 'rented') &&
          re.propertyId === previewProperty.id;
        const isOwned = re.ownedPropertyIds.includes(previewProperty.id);
        const isRentActiveHere =
          isCurrent && (ah.livingStatus === 'rented' || re.mode === 'rent');
        const moving = calculateMovingFee(save, previewProperty.id);
        const canAffordRent = selectedBalance >= previewProperty.rentMonthly + moving.totalFee;
        const canAffordBuy =
          age >= 18 && selectedBalance >= previewProperty.buyPrice + moving.totalFee;
        const canAffordMove = selectedBalance >= moving.totalFee;

        return (
          <PropertyPreviewModal
            property={previewProperty}
            save={save}
            isCurrent={isCurrent}
            isOwned={isOwned}
            canAffordRent={canAffordRent}
            canAffordBuy={canAffordBuy}
            canAffordMove={canAffordMove}
            age={age}
            isRentActiveHere={isRentActiveHere}
            onRent={handleRent}
            onBuy={handleBuy}
            onMoveHere={handleMove}
            onClose={() => setPreviewPropertyId(null)}
          />
        );
      })()}

      {/* Post-Relocation Confirmation Modal */}
      {relocationSummary && (
        <div className="fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-emerald-500/50 bg-white dark:bg-slate-950 p-5 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Przeprowadzka zakończona!
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Zamieszkałeś w nowej lokalizacji i zaktualizowano Twój adres w systemie.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3 space-y-2 text-xs">
              <div>
                <span className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400 block">
                  Nowa nieruchomość
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {relocationSummary.toPropertyName}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1 text-[11px]">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Poprzedni adres: </span>
                  <span className="line-through text-slate-600 dark:text-slate-400">
                    {relocationSummary.fromAddress}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Aktualny adres: </span>
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    {relocationSummary.toAddress} ({relocationSummary.toDistrict})
                  </strong>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between font-semibold text-slate-800 dark:text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  Przeniesione mienie & pojazdy
                </span>
                <span className="font-mono tabular-nums">
                  {relocationSummary.movingFeePaid > 0
                    ? formatPLN(relocationSummary.movingFeePaid)
                    : '0 zł'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 flex flex-wrap gap-x-2 gap-y-0.5">
                <span>Lodówka: {relocationSummary.movedFridgeCount} szt.</span>
                <span>·</span>
                <span>Skrytka: {relocationSummary.movedStashCount} poz.</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Car className="w-3 h-3" /> Auta na podjeździe: {relocationSummary.movedCarsCount}
                </span>
                <span>·</span>
                <span>Rowery: {relocationSummary.movedBikesCount}</span>
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Dom Rodziców przy ul. Słonecznej 12 nadal pozostaje na mapie — możesz ich odwiedzać w każdej chwili.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {onNavigateToLive && (
                <button
                  type="button"
                  onClick={() => {
                    setRelocationSummary(null);
                    onNavigateToLive();
                  }}
                  className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-3 py-2 text-xs font-semibold cursor-pointer"
                >
                  Przejdź pod nowy dom na mapie
                </button>
              )}
              <button
                type="button"
                onClick={() => setRelocationSummary(null)}
                className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                OK, rozumiem
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (compact) return content;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 sm:p-5 shadow-2xl">
        {content}
      </div>
    </div>
  );
};
