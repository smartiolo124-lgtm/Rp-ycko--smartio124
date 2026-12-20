import React, { useMemo, useState } from 'react';
import {
  Search,
  Filter,
  Calendar,
  Car,
  Truck,
  Crown,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Clock,
  RotateCcw,
  Sparkles,
  KeyRound,
  ChevronRight,
  Package,
  DollarSign,
  Lock,
} from 'lucide-react';
import { SaveGame } from '../../game/types';
import { addDaysISO, formatPLN, getExactAge } from '../../game/catalog';
import {
  AutomotivePortalKey,
  AutomotivePortalOffer,
  AUTOLOKALE_CATEGORIES,
  VANMARKET_BRANDS,
  VANMARKET_CATEGORIES,
  TRUCKMARKET_BRANDS,
  TRUCKMARKET_CATEGORIES,
  AUTOGIELDA_BRANDS,
  AUTOGIELDA_CATEGORIES,
  PREMIUMMOTORS_BRANDS,
  PREMIUMMOTORS_CATEGORIES,
  SPORTRENT_CATEGORIES,
  getOffersForPortal,
  ensureAutomotivePortalsState,
  hasRequiredDrivingLicense,
  calculateRentalCostForDays,
  rentPortalVehicle,
  returnRentedVehicle,
  payRentalDamageBill,
  buyPortalVehicle,
  sellPlayerTruckOnPortal,
  isOwnedCarRental,
} from '../../game/automotiveWebPortals';
import { ActiveContactTarget } from './PhoneCommsApp';

interface PhoneAutomotivePortalsViewProps {
  portalKey: AutomotivePortalKey;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onNavigatePortal: (key: AutomotivePortalKey | null) => void;
  initialCategory?: string;
  onOpenContact?: (target: ActiveContactTarget, callMode: boolean) => void;
}

const PORTAL_THEMES: Record<
  AutomotivePortalKey,
  {
    name: string;
    domain: string;
    tagline: string;
    badgeText: string;
    headerBg: string;
    accentBg: string;
    accentText: string;
    accentBorder: string;
    pillActive: string;
    darkTheme?: boolean;
  }
> = {
  __autolokale__: {
    name: 'AutoLokale.pl',
    domain: 'autolokale.pl',
    tagline: 'Ogólnopolska Wypożyczalnia Samochodów Osobowych i Dostawczych 24/7',
    badgeText: 'WYNAJEM KRÓTKO- I DŁUGOTERMINOWY',
    headerBg: 'bg-gradient-to-r from-sky-700 via-cyan-700 to-teal-700',
    accentBg: 'bg-sky-600 hover:bg-sky-500',
    accentText: 'text-sky-600',
    accentBorder: 'border-sky-500',
    pillActive: 'bg-sky-600 text-white border-sky-600',
  },
  __vanmarket__: {
    name: 'VanMarket.pl',
    domain: 'vanmarket.pl',
    tagline: 'Największa Giełda Samochodów Dostawczych – Zakup i Wynajem Flotowy',
    badgeText: 'DOSTAWCZE • KURIERSKIE • ELEKTRYCZNE',
    headerBg: 'bg-gradient-to-r from-orange-600 via-amber-600 to-slate-900',
    accentBg: 'bg-orange-600 hover:bg-orange-500',
    accentText: 'text-orange-600',
    accentBorder: 'border-orange-500',
    pillActive: 'bg-orange-600 text-white border-orange-600',
  },
  __truckmarket__: {
    name: 'TruckMarket.pl',
    domain: 'truckmarket.pl',
    tagline: 'Polski Rynek Ciężarówek Kat. C oraz C+E – Zakup, Sprzedaż i Wynajem',
    badgeText: 'TRANSPORT CIĘŻKI • KONTENERY • CHŁODNIE • CIĄGNIKI',
    headerBg: 'bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900',
    accentBg: 'bg-blue-700 hover:bg-blue-600',
    accentText: 'text-blue-700',
    accentBorder: 'border-blue-600',
    pillActive: 'bg-blue-700 text-white border-blue-700',
  },
  __autogielda__: {
    name: 'AutoGiełda.pl',
    domain: 'autogielda.pl',
    tagline: 'Ogłoszenia Motoryzacyjne – Samochody Osobowe Nowe i Używane',
    badgeText: 'SPRAWDZONE OGŁOSZENIA Z CAŁEJ POLSKI',
    headerBg: 'bg-gradient-to-r from-emerald-700 via-teal-700 to-slate-900',
    accentBg: 'bg-emerald-600 hover:bg-emerald-500',
    accentText: 'text-emerald-600',
    accentBorder: 'border-emerald-500',
    pillActive: 'bg-emerald-600 text-white border-emerald-600',
  },
  __premiummotors__: {
    name: 'PREMIUM MOTORS',
    domain: 'premiummotors.pl',
    tagline: 'Exclusive Supercar & Luxury Showroom • VIP Concierge & Rental',
    badgeText: 'LUXURY • SUPERCARS • COLLECTOR EDITION',
    headerBg: 'bg-gradient-to-r from-neutral-950 via-amber-950 to-neutral-950',
    accentBg: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
    accentText: 'text-amber-500',
    accentBorder: 'border-amber-500',
    pillActive: 'bg-amber-500 text-slate-950 border-amber-500',
    darkTheme: true,
  },
  __sportrent__: {
    name: 'SportRent18.pl',
    domain: 'sportrent18.pl',
    tagline: 'Supersamochody i auta sportowe od 18 lat · Bez wymogu 21+ · Wysoka kaucja i wynajem',
    badgeText: '18+ • SUPERCARS • BEZ LIMITU 21 LAT',
    headerBg: 'bg-gradient-to-r from-rose-950 via-red-900 to-neutral-950',
    accentBg: 'bg-rose-600 hover:bg-rose-500 text-white',
    accentText: 'text-rose-500',
    accentBorder: 'border-rose-500',
    pillActive: 'bg-rose-600 text-white border-rose-600',
    darkTheme: true,
  },
};

export const PhoneAutomotivePortalsView: React.FC<PhoneAutomotivePortalsViewProps> = ({
  portalKey,
  save,
  onUpdateSave,
  onNavigatePortal,
  initialCategory,
  onOpenContact,
}) => {
  const theme = PORTAL_THEMES[portalKey];
  const portalsState = useMemo(() => ensureAutomotivePortalsState(save), [save]);
  const playerAgeYears = useMemo(
    () => getExactAge(save.birthDate, save.currentDate).years,
    [save.birthDate, save.currentDate]
  );

  // Active sub-tab inside the portal
  const [activeTab, setActiveTab] = useState<'offers' | 'rentals' | 'sell_truck' | 'history'>('offers');

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'Wszystkie');
  const [selectedBrand, setSelectedBrand] = useState<string>('Wszystkie');
  const [conditionFilter, setConditionFilter] = useState<'all' | 'Nowy' | 'Używany'>('all');
  const [modeFilter, setModeFilter] = useState<'all' | 'buy' | 'rent'>('all');
  const [minYear, setMinYear] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Selected vehicle modal / detail sheet
  const [selectedOffer, setSelectedOffer] = useState<AutomotivePortalOffer | null>(null);
  const [rentalDays, setRentalDays] = useState<number>(3);
  const [otherDriverDeclared, setOtherDriverDeclared] = useState<boolean>(false);
  const [employeePesel, setEmployeePesel] = useState<string>('');
  const [assignToDriverId, setAssignToDriverId] = useState<string>('');
  const [feedbackBanner, setFeedbackBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [purchasePaymentMethod, setPurchasePaymentMethod] = useState<'bank' | 'cash'>('cash');

  // Reset filters when changing portal or initialCategory
  React.useEffect(() => {
    setSelectedCategory(initialCategory || 'Wszystkie');
    setSelectedBrand('Wszystkie');
    setConditionFilter('all');
    setModeFilter('all');
    setSearchQuery('');
    setMinYear('');
    setMaxPrice('');
    setSelectedOffer(null);
    setOtherDriverDeclared(false);
    setEmployeePesel('');
    setAssignToDriverId('');
    setActiveTab('offers');
  }, [portalKey, initialCategory]);

  const categoriesForPortal = useMemo<string[]>(() => {
    switch (portalKey) {
      case '__autolokale__':
        return [...AUTOLOKALE_CATEGORIES];
      case '__vanmarket__':
        return [...VANMARKET_CATEGORIES];
      case '__truckmarket__':
        return [...TRUCKMARKET_CATEGORIES];
      case '__autogielda__':
        return [...AUTOGIELDA_CATEGORIES];
      case '__premiummotors__':
        return [...PREMIUMMOTORS_CATEGORIES];
      case '__sportrent__':
        return [...SPORTRENT_CATEGORIES];
    }
  }, [portalKey]);

  const allPortalOffers = useMemo<AutomotivePortalOffer[]>(() => getOffersForPortal(portalKey), [portalKey]);

  const brandsForPortal = useMemo<string[]>(() => {
    switch (portalKey) {
      case '__vanmarket__':
        return [...VANMARKET_BRANDS];
      case '__truckmarket__':
        return [...TRUCKMARKET_BRANDS];
      case '__autogielda__':
        return [...AUTOGIELDA_BRANDS];
      case '__premiummotors__':
        return [...PREMIUMMOTORS_BRANDS];
      case '__autolokale__':
      default:
        return Array.from(new Set(allPortalOffers.map((o) => o.brand))).sort();
    }
  }, [portalKey, allPortalOffers]);

  const filteredOffers = useMemo<AutomotivePortalOffer[]>(() => {
    return allPortalOffers.filter((offer) => {
      if (selectedCategory !== 'Wszystkie' && offer.category !== selectedCategory) {
        if (portalKey === '__truckmarket__') {
          if (selectedCategory === 'Ciężarówki nowe' && offer.condition !== 'Nowy') return false;
          if (selectedCategory === 'Ciężarówki używane' && offer.condition !== 'Używany') return false;
          if (
            selectedCategory !== 'Ciężarówki nowe' &&
            selectedCategory !== 'Ciężarówki używane' &&
            offer.category !== selectedCategory
          ) {
            return false;
          }
        } else {
          return false;
        }
      }
      if (selectedBrand !== 'Wszystkie' && offer.brand.toLowerCase() !== selectedBrand.toLowerCase()) {
        return false;
      }
      if (conditionFilter !== 'all' && offer.condition !== conditionFilter) {
        return false;
      }
      if (modeFilter === 'buy' && !offer.canBuy) return false;
      if (modeFilter === 'rent' && !offer.canRent) return false;
      if (minYear.trim() !== '') {
        const y = Number(minYear);
        if (Number.isFinite(y) && offer.year < y) return false;
      }
      if (maxPrice.trim() !== '') {
        const p = Number(maxPrice);
        if (Number.isFinite(p) && p > 0) {
          const comparePrice =
            offer.canBuy && offer.purchasePricePln
              ? offer.purchasePricePln
              : offer.rentalTerms?.dailyRatePln || 0;
          if (comparePrice > p) return false;
        }
      }
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const hay = `${offer.brand} ${offer.model} ${offer.generationOrVersion} ${offer.category} ${offer.engineLabel} ${offer.fuelType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    allPortalOffers,
    selectedCategory,
    selectedBrand,
    conditionFilter,
    modeFilter,
    minYear,
    maxPrice,
    searchQuery,
    portalKey,
  ]);

  const isOfferAvailable = (offer: AutomotivePortalOffer) => {
    const purchased = offer.condition === 'Używany' && portalsState.purchasedOfferIds.includes(offer.id);
    const rentedNow = portalsState.activeRentals.some((r) => r.offerId === offer.id && r.status === 'active');
    return !purchased && !rentedNow;
  };

  const getRequiredLicenseForOffer = (offer: AutomotivePortalOffer): 'B' | 'C' | 'CE' => {
    if (offer.rentalTerms?.requiredLicense) return offer.rentalTerms.requiredLicense;
    if (offer.isTractorCatCE) return 'CE';
    if (offer.isTruckCatC) return 'C';
    return 'B';
  };

  const handleBuyOffer = (offer: AutomotivePortalOffer) => {
    const res = buyPortalVehicle(save, offer, purchasePaymentMethod);
    if (res.error) {
      setFeedbackBanner({ type: 'error', message: res.error });
    } else {
      setFeedbackBanner({ type: 'success', message: res.message || 'Kupiono pojazd!' });
      onUpdateSave(res.nextSave);
    }
  };

  const handleRentOffer = (offer: AutomotivePortalOffer) => {
    const isTruckRentalOffer = Boolean(
      offer.portalKey === '__truckmarket__' || offer.isTruckCatC || offer.isTractorCatCE
    );
    const res = rentPortalVehicle(
      save,
      offer,
      rentalDays,
      isTruckRentalOffer
        ? {
            otherDriverDeclared,
            employeePesel,
            assignToDriverId: assignToDriverId || null,
          }
        : undefined
    );
    if (res.error) {
      setFeedbackBanner({ type: 'error', message: res.error });
    } else {
      setFeedbackBanner({ type: 'success', message: res.message || 'Wynajęto pojazd!' });
      setOtherDriverDeclared(false);
      setEmployeePesel('');
      setAssignToDriverId('');
      onUpdateSave(res.nextSave);
    }
  };

  const handleReturnRental = (contractId: string) => {
    const res = returnRentedVehicle(save, contractId);
    if (res.error) {
      setFeedbackBanner({ type: 'error', message: res.error });
    } else {
      setFeedbackBanner({ type: 'success', message: res.message || 'Zwrócono pojazd i rozliczono kaucję!' });
      onUpdateSave(res.nextSave);
    }
  };

  const handleSellPlayerVehicle = (carId: string) => {
    const res = sellPlayerTruckOnPortal(save, carId);
    if (res.error) {
      setFeedbackBanner({ type: 'error', message: res.error });
    } else {
      setFeedbackBanner({ type: 'success', message: res.message || 'Sprzedano pojazd!' });
      onUpdateSave(res.nextSave);
    }
  };

  const handlePayDamageBill = (contractId: string) => {
    const res = payRentalDamageBill(save, contractId, 'bank');
    if (res.error) {
      setFeedbackBanner({ type: 'error', message: res.error });
    } else {
      setFeedbackBanner({ type: 'success', message: res.message || 'Opłacono rachunek.' });
      onUpdateSave(res.nextSave);
    }
  };

  // Player's sellable vehicles for TruckMarket
  const playerSellableVehicles = useMemo(() => {
    return (save.ownedCars || []).filter((car) => {
      return !isOwnedCarRental(save, car) && !car.confiscatedByPolice;
    });
  }, [save]);

  return (
    <div className={`min-h-full pb-12 ${theme.darkTheme ? 'bg-neutral-950 text-neutral-100' : 'bg-slate-100 text-slate-900'}`}>
      {/* Portal Top Switcher Bar */}
      <div className="bg-slate-900 text-white px-3 py-1.5 flex items-center justify-between gap-2 overflow-x-auto border-b border-slate-800 text-[11px]">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-slate-400 font-semibold">Portale:</span>
          {(
            [
              ['__sportrent__', 'SportRent 18+'],
              ['__autolokale__', 'AutoLokale'],
              ['__vanmarket__', 'VanMarket'],
              ['__truckmarket__', 'TruckMarket'],
              ['__autogielda__', 'AutoGiełda'],
              ['__premiummotors__', 'Premium Motors'],
            ] as [AutomotivePortalKey, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onNavigatePortal(key)}
              className={`px-2 py-0.5 rounded font-bold transition-colors ${
                portalKey === key
                  ? 'bg-white text-slate-900'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-emerald-400 font-bold">
            Konto: {formatPLN(save.bankBalance ?? save.balance)}
          </span>
        </div>
      </div>

      {/* Portal Brand Header */}
      <div className={`${theme.headerBg} text-white px-4 py-4 shadow-md`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-black/30 text-[10px] font-extrabold tracking-wider uppercase mb-1">
              <Sparkles className="w-3 h-3 text-amber-300" />
              {theme.badgeText}
            </div>
            <h1 className="text-xl font-black tracking-tight flex items-center gap-2">
              {(portalKey === '__premiummotors__' || portalKey === '__sportrent__') && <Crown className="w-5 h-5 text-amber-400" />}
              {portalKey === '__truckmarket__' && <Truck className="w-5 h-5 text-sky-300" />}
              {portalKey === '__vanmarket__' && <Package className="w-5 h-5 text-amber-300" />}
              {portalKey === '__autolokale__' && <KeyRound className="w-5 h-5 text-cyan-300" />}
              {portalKey === '__autogielda__' && <Car className="w-5 h-5 text-emerald-300" />}
              {theme.name}
            </h1>
            <p className="text-xs text-white/80 mt-0.5">{theme.tagline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedOffer(null);
                setActiveTab('offers');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeTab === 'offers'
                  ? 'bg-white text-slate-900 shadow'
                  : 'bg-black/25 text-white hover:bg-black/40'
              }`}
            >
              Oferty ({allPortalOffers.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedOffer(null);
                setActiveTab('rentals');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                activeTab === 'rentals'
                  ? 'bg-white text-slate-900 shadow'
                  : 'bg-black/25 text-white hover:bg-black/40'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Wynajęte ({portalsState.activeRentals.length})
            </button>
            {portalKey === '__truckmarket__' && (
              <button
                type="button"
                onClick={() => {
                  setSelectedOffer(null);
                  setActiveTab('sell_truck');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                  activeTab === 'sell_truck'
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'bg-black/25 text-white hover:bg-black/40'
                }`}
              >
                <DollarSign className="w-3.5 h-3.5" />
                Sprzedaj pojazd
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedOffer(null);
                setActiveTab('history');
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                activeTab === 'history'
                  ? 'bg-white text-slate-900 shadow'
                  : 'bg-black/25 text-white hover:bg-black/40'
              }`}
            >
              Historia
            </button>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackBanner && (
        <div
          className={`mx-3 mt-3 p-3 rounded-xl border flex items-start justify-between gap-2 text-xs font-semibold shadow-sm ${
            feedbackBanner.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500 text-emerald-100'
              : 'bg-rose-950/90 border-rose-500 text-rose-100'
          }`}
        >
          <div className="flex items-start gap-2">
            {feedbackBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            )}
            <span>{feedbackBanner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-[11px] underline opacity-80 hover:opacity-100 shrink-0"
          >
            Zamknij
          </button>
        </div>
      )}

      {/* TAB 1: ACTIVE RENTALS & EARLY RETURN */}
      {activeTab === 'rentals' && (
        <div className="p-3 space-y-3">
          <div
            className={`p-3.5 rounded-xl border ${
              theme.darkTheme ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-slate-200'
            }`}
          >
            <h2 className="text-sm font-extrabold flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-sky-500" />
              Aktywne umowy wynajmu ({portalsState.activeRentals.length})
            </h2>
            <p className="text-xs opacity-75 mt-0.5">
              Wynajęte pojazdy znajdują się w Twoim garażu — możesz nimi jeździć po mieście oraz przewozić paczki w kraju i za granicę (np. wynajętym busem lub furgonem). Możesz zwrócić pojazd w dowolnym momencie – kaucja zostanie automatycznie rozliczona i zwrócona na konto.
            </p>

            {portalsState.activeRentals.length === 0 ? (
              <div className="text-center py-8 text-xs opacity-60">
                Nie masz obecnie żadnych aktywnych umów wynajmu pojazdów.
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {portalsState.activeRentals.map((contract) => {
                  const garageCar = (save.ownedCars || []).find((c) => c.id === contract.carId);
                  const currentOdo = garageCar ? Math.round(garageCar.mileageKm || contract.startMileageKm) : contract.startMileageKm;
                  const drivenKm = Math.max(0, currentOdo - contract.startMileageKm);
                  const excessKm = Math.max(0, drivenKm - contract.totalKmLimit);

                  return (
                    <div
                      key={contract.id}
                      className={`p-3 rounded-xl border flex flex-col gap-2 ${
                        theme.darkTheme ? 'bg-neutral-950 border-neutral-800' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded bg-sky-500/15 text-sky-500 text-[10px] font-bold">
                            {contract.portalName} • Nr rej. {contract.plateNumber}
                          </span>
                          <h3 className="text-sm font-extrabold mt-1">
                            {contract.brand} {contract.model}
                          </h3>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[11px] font-bold">
                          W GARAŻU
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-black/5 p-2 rounded-lg">
                        <div>
                          <div className="opacity-60">Okres wynajmu</div>
                          <div className="font-bold">
                            {contract.startDate} → {contract.endDate} ({contract.daysRented} dni)
                          </div>
                        </div>
                        <div>
                          <div className="opacity-60">Zablokowana kaucja</div>
                          <div className="font-bold text-amber-500">{formatPLN(contract.blockedDepositPln)}</div>
                        </div>
                        <div>
                          <div className="opacity-60">Przejechane / Limit km</div>
                          <div className={`font-bold ${excessKm > 0 ? 'text-rose-500' : ''}`}>
                            {drivenKm} km / {contract.totalKmLimit} km
                          </div>
                        </div>
                        <div>
                          <div className="opacity-60">Dopłata za nadprzebieg</div>
                          <div className="font-bold">
                            {excessKm > 0
                              ? `${formatPLN(excessKm * contract.extraKmFeePln)} (${contract.extraKmFeePln} zł/km)`
                              : '0 zł (w limicie)'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleReturnRental(contract.id)}
                          className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Zwróć pojazd szybciej (rozlicz kaucję {formatPLN(contract.blockedDepositPln)})
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SELL PLAYER'S VEHICLE ON TRUCKMARKET */}
      {activeTab === 'sell_truck' && (
        <div className="p-3 space-y-3">
          <div
            className={`p-3.5 rounded-xl border ${
              theme.darkTheme ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-slate-200'
            }`}
          >
            <h2 className="text-sm font-extrabold flex items-center gap-2">
              <Truck className="w-4 h-4 text-blue-600" />
              Sprzedaj swoją ciężarówkę lub pojazd na TruckMarket.pl
            </h2>
            <p className="text-xs opacity-75 mt-0.5">
              Wystaw pojazd z garażu na natychmiastowy skup flotowy TruckMarket. Pieniądze trafiają od razu na Twoje konto bankowe.
            </p>

            {playerSellableVehicles.length === 0 ? (
              <div className="text-center py-8 text-xs opacity-60">
                Nie posiadasz obecnie żadnego własnego pojazdu na sprzedaż (pojazdy wynajęte nie podlegają sprzedaży).
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {playerSellableVehicles.map((car) => {
                  const baseVal = car.currentValue || car.purchasePrice || 120_000;
                  const techFactor = Math.max(0.5, (car.techPct ?? 95) / 100);
                  const buyoutPrice = Math.max(15_000, Math.round(baseVal * 0.88 * techFactor));

                  return (
                    <div
                      key={car.id}
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-bold text-blue-700">
                          Nr rej. {car.plateNumber} • Rocznik {car.year || 2020}
                        </div>
                        <div className="text-sm font-extrabold text-slate-900">
                          {car.config.brand} {car.config.modelName}
                        </div>
                        <div className="text-[11px] text-slate-600">
                          Przebieg: {Math.round(car.mileageKm || 0).toLocaleString('pl-PL')} km • Stan techniczny:{' '}
                          {Math.round(car.techPct ?? 95)}%
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-[10px] text-slate-500 uppercase font-bold">Wycena od ręki</div>
                          <div className="text-sm font-black text-emerald-700">{formatPLN(buyoutPrice)}</div>
                        </div>
                        {car.sharedPartnerProfileId && !car.partnerSaleApproved ? (
                          <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-amber-800">
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            <span>Wymaga zgody ({car.sharedPartnerName || 'partner'})</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSellPlayerVehicle(car.id)}
                            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow"
                          >
                            Sprzedaj teraz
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

      {/* TAB 3: HISTORY */}
      {activeTab === 'history' && (
        <div className="p-3 space-y-3">
          <div
            className={`p-3.5 rounded-xl border ${
              theme.darkTheme ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-slate-200'
            }`}
          >
            <h2 className="text-sm font-extrabold mb-2">Historia transakcji i zakończonych wynajmów</h2>
            {portalsState.purchaseHistory.length === 0 && portalsState.rentalHistory.length === 0 ? (
              <div className="text-xs opacity-60 py-6 text-center">Brak zapisanych transakcji w historii portali.</div>
            ) : (
              <div className="space-y-2 text-xs">
                {portalsState.purchaseHistory.map((item) => (
                  <div
                    key={item.id}
                    className={`p-2.5 rounded-lg border flex items-center justify-between ${
                      theme.darkTheme ? 'bg-neutral-950 border-neutral-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div>
                      <span className="font-bold">
                        [{item.kind === 'buy' ? 'ZAKUP' : 'SPRZEDAŻ'}] {item.brand} {item.model} ({item.year})
                      </span>
                      <div className="text-[11px] opacity-70">
                        {item.portalName} • Data: {item.date}
                      </div>
                    </div>
                    <div className={`font-extrabold ${item.kind === 'sell' ? 'text-emerald-500' : 'text-sky-500'}`}>
                      {item.kind === 'sell' ? '+' : '-'}
                      {formatPLN(item.pricePln)}
                    </div>
                  </div>
                ))}
                {portalsState.rentalHistory.map((rent) => {
                  const hasUnpaidBill = (rent.damageBillPln ?? 0) > 0 && !rent.damageBillPaid;
                  const threadId = rent.agencyThreadId || `rental_${rent.id}`;
                  const agencyName = rent.agencyName || `${rent.portalName} · Rozliczenie Kaucji`;
                  const agencyPhone = rent.agencyPhone || '+48 22 770 40 20';
                  return (
                    <div
                      key={rent.id}
                      className={`p-2.5 rounded-lg border space-y-2 ${
                        hasUnpaidBill
                          ? 'border-rose-500/70 bg-rose-950/20'
                          : theme.darkTheme
                            ? 'bg-neutral-950 border-neutral-800'
                            : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-bold">
                            [{rent.autoReturned ? 'AUTO-ZWROT' : 'ZWROT WYNAJMU'}] {rent.brand} {rent.model} ({rent.plateNumber})
                          </span>
                          <div className="text-[11px] opacity-75">
                            {rent.portalName} • {rent.startDate} → {rent.returnedDate || rent.endDate} • {rent.drivenKmTotal ?? 0} km • Stan: {rent.endTechPct ?? 100}%
                          </div>
                          {rent.conditionSummary && (
                            <div className="text-[10px] opacity-80 mt-0.5">{rent.conditionSummary}</div>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <div
                            className={`font-extrabold ${
                              (rent.depositRefundedPln ?? 0) >= rent.blockedDepositPln
                                ? 'text-emerald-500'
                                : (rent.depositRefundedPln ?? 0) > 0
                                  ? 'text-amber-500'
                                  : 'text-rose-500'
                            }`}
                          >
                            Zwrot kaucji: {formatPLN(rent.depositRefundedPln ?? 0)} / {formatPLN(rent.blockedDepositPln)}
                          </div>
                          {hasUnpaidBill ? (
                            <div className="text-[11px] font-black text-rose-500">
                              Rachunek do zapłaty: {formatPLN(rent.damageBillPln ?? 0)}
                            </div>
                          ) : rent.damageBillPaid && (rent.damageBillPaidPln ?? 0) > 0 ? (
                            <div className="text-[10px] text-emerald-500 font-bold">
                              Rachunek opłacony ({formatPLN(rent.damageBillPaidPln ?? 0)})
                            </div>
                          ) : (
                            <div className="text-[10px] opacity-70">Czynsz: {formatPLN(rent.rentalFeePaidPln)}</div>
                          )}
                        </div>
                      </div>
                      {(rent.depositOutcome !== 'full' || hasUnpaidBill) && (
                        <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1 border-t border-slate-500/20">
                          {onOpenContact && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenContact(
                                    {
                                      id: threadId,
                                      contactName: agencyName,
                                      phoneNumber: agencyPhone,
                                      role: 'rental_agency',
                                      rentalContractId: rent.id,
                                    },
                                    false
                                  )
                                }
                                className="px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-bold cursor-pointer"
                              >
                                💬 Dyskusja SMS
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenContact(
                                    {
                                      id: threadId,
                                      contactName: agencyName,
                                      phoneNumber: agencyPhone,
                                      role: 'rental_agency',
                                      rentalContractId: rent.id,
                                    },
                                    true
                                  )
                                }
                                className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer"
                              >
                                📞 Zadzwoń (Kaucja)
                              </button>
                            </>
                          )}
                          {hasUnpaidBill && (
                            <button
                              type="button"
                              onClick={() => handlePayDamageBill(rent.id)}
                              className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-extrabold cursor-pointer"
                            >
                              Opłać rachunek ({formatPLN(rent.damageBillPln ?? 0)})
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: DETAILED VEHICLE SHEET OR OFFERS LIST */}
      {activeTab === 'offers' && selectedOffer && (
        <div className="p-3 space-y-3">
          <button
            type="button"
            onClick={() => setSelectedOffer(null)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border ${
              theme.darkTheme
                ? 'bg-neutral-900 border-neutral-700 text-neutral-100 hover:bg-neutral-800'
                : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Wróć do listy ogłoszeń ({filteredOffers.length})
          </button>

          <div
            className={`rounded-2xl border overflow-hidden shadow-lg ${
              theme.darkTheme ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-slate-200'
            }`}
          >
            {/* Large Vehicle Photo */}
            <div className="relative h-56 sm:h-64 bg-gradient-to-b from-slate-900 to-slate-800 flex items-center justify-center overflow-hidden">
              <img
                src={selectedOffer.photoUrl}
                alt={`${selectedOffer.brand} ${selectedOffer.model}`}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                <span className="px-2.5 py-1 rounded-md bg-black/75 text-white text-[11px] font-extrabold backdrop-blur-sm">
                  {selectedOffer.category}
                </span>
                <span
                  className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold ${
                    selectedOffer.condition === 'Nowy'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-600 text-white'
                  }`}
                >
                  {selectedOffer.condition === 'Nowy' ? 'FABRYCZNIE NOWY' : 'UŻYWANY • SPRAWDZONY'}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-blue-700 text-white text-[11px] font-extrabold">
                  Prawo jazdy kat. {getRequiredLicenseForOffer(selectedOffer)}
                </span>
              </div>
            </div>

            <div className="p-4 space-y-4">
              {/* Title & Price summary */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3 border-slate-200/20">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider opacity-70">
                    {selectedOffer.brand} • Rocznik {selectedOffer.year}
                  </div>
                  <h2 className="text-xl font-black">
                    {selectedOffer.brand} {selectedOffer.model}
                  </h2>
                  <p className="text-xs opacity-80 font-medium">{selectedOffer.generationOrVersion}</p>
                </div>

                <div className="text-right">
                  {selectedOffer.canBuy && selectedOffer.purchasePricePln && (
                    <div>
                      <div className="text-[10px] uppercase font-bold opacity-60">Cena zakupu</div>
                      <div className="text-xl font-black text-emerald-500">
                        {formatPLN(selectedOffer.purchasePricePln)}
                      </div>
                    </div>
                  )}
                  {selectedOffer.canRent && selectedOffer.rentalTerms && (
                    <div className="mt-1">
                      <div className="text-[10px] uppercase font-bold opacity-60">Stawka wynajmu</div>
                      <div className="text-sm font-extrabold text-sky-400">
                        {formatPLN(selectedOffer.rentalTerms.dailyRatePln)} / doba
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <p className="text-xs leading-relaxed opacity-85">{selectedOffer.description}</p>

              {/* Full Technical Specs Grid */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider opacity-70 mb-2">
                  Dane techniczne i parametry pojazdu
                </h3>
                <div
                  className={`grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 rounded-xl border text-xs ${
                    theme.darkTheme ? 'bg-neutral-950 border-neutral-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div>
                    <span className="opacity-60 block text-[10px]">Silnik i paliwo</span>
                    <span className="font-bold">
                      {selectedOffer.engineLabel} ({selectedOffer.fuelType})
                    </span>
                  </div>
                  <div>
                    <span className="opacity-60 block text-[10px]">Moc maksymalna</span>
                    <span className="font-bold">{selectedOffer.powerHp} KM</span>
                  </div>
                  <div>
                    <span className="opacity-60 block text-[10px]">Przebieg</span>
                    <span className="font-bold">{selectedOffer.mileageKm.toLocaleString('pl-PL')} km</span>
                  </div>
                  <div>
                    <span className="opacity-60 block text-[10px]">Skrzynia biegów</span>
                    <span className="font-bold">{selectedOffer.gearbox}</span>
                  </div>
                  <div>
                    <span className="opacity-60 block text-[10px]">Napęd</span>
                    <span className="font-bold">{selectedOffer.drive}</span>
                  </div>
                  <div>
                    <span className="opacity-60 block text-[10px]">Stan techniczny</span>
                    <span className="font-bold text-emerald-500">{selectedOffer.techConditionPct}%</span>
                  </div>
                  {(selectedOffer.doorsCount || selectedOffer.seatsCount) && (
                    <div>
                      <span className="opacity-60 block text-[10px]">Nadwozie / Przewóz osób</span>
                      <span className="font-bold">
                        {selectedOffer.doorsCount ?? 5} drzwi · {selectedOffer.seatsCount ?? 5} miejsc
                      </span>
                    </div>
                  )}
                  {selectedOffer.uberCompliant && (
                    <div>
                      <span className="opacity-60 block text-[10px]">Wymogi UBER / TAXI</span>
                      <span className="font-bold text-emerald-500">
                        ✓ Rocznik ≥ 2005 · OC + Przegląd
                      </span>
                    </div>
                  )}
                  {selectedOffer.gvwKg && (
                    <div>
                      <span className="opacity-60 block text-[10px]">DMC (Dopuszczalna masa)</span>
                      <span className="font-bold">{selectedOffer.gvwKg.toLocaleString('pl-PL')} kg</span>
                    </div>
                  )}
                  {selectedOffer.payloadKg && (
                    <div>
                      <span className="opacity-60 block text-[10px]">Ładowność</span>
                      <span className="font-bold">{selectedOffer.payloadKg.toLocaleString('pl-PL')} kg</span>
                    </div>
                  )}
                  {selectedOffer.cargoVolumeM3 && (
                    <div>
                      <span className="opacity-60 block text-[10px]">Pojemność przestrzeni</span>
                      <span className="font-bold">{selectedOffer.cargoVolumeM3} m³</span>
                    </div>
                  )}
                  {selectedOffer.cargoDimensionsLabel && (
                    <div>
                      <span className="opacity-60 block text-[10px]">Wymiary paki / zabudowy</span>
                      <span className="font-bold">{selectedOffer.cargoDimensionsLabel}</span>
                    </div>
                  )}
                  {selectedOffer.truckBodyTypeLabel && (
                    <div>
                      <span className="opacity-60 block text-[10px]">Typ zabudowy</span>
                      <span className="font-bold">{selectedOffer.truckBodyTypeLabel}</span>
                    </div>
                  )}
                  <div>
                    <span className="opacity-60 block text-[10px]">Lokalizacja i sprzedawca</span>
                    <span className="font-bold">
                      {selectedOffer.locationCity} • {selectedOffer.sellerName}
                    </span>
                  </div>
                </div>
              </div>

              {/* Equipment list */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider opacity-70 mb-1.5">
                  Wyposażenie pojazdu
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {selectedOffer.equipment.map((eq: string) => (
                    <span
                      key={eq}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                        theme.darkTheme
                          ? 'bg-neutral-950 border-neutral-800 text-neutral-200'
                          : 'bg-slate-100 border-slate-200 text-slate-700'
                      }`}
                    >
                      ✓ {eq}
                    </span>
                  ))}
                </div>
              </div>

              {/* PURCHASE SECTION */}
              {selectedOffer.canBuy && selectedOffer.purchasePricePln && (
                <div
                  className={`p-3.5 rounded-xl border space-y-3 ${
                    theme.darkTheme ? 'bg-neutral-950 border-neutral-800' : 'bg-emerald-50/70 border-emerald-200'
                  }`}
                >
                  <div>
                    <div className="text-xs font-extrabold uppercase text-emerald-500">
                      Zakup pojazdu na własność
                    </div>
                    <div className="text-lg font-black">{formatPLN(selectedOffer.purchasePricePln)}</div>
                    <div className="text-[11px] opacity-75">
                      Wybierz metodę płatności za pojazd (trafia na stałe do garażu):
                    </div>
                  </div>

                  {/* Payment method selector */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPurchasePaymentMethod('bank')}
                      className={`px-3 py-2 rounded-lg text-xs font-bold border transition text-left cursor-pointer ${
                        purchasePaymentMethod === 'bank'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow'
                          : theme.darkTheme ? 'bg-neutral-900 border-neutral-800 text-neutral-300' : 'bg-white border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>Przelew mBank</span>
                        {purchasePaymentMethod === 'bank' && <span>✓</span>}
                      </div>
                      <span className="text-[10px] font-normal opacity-80 block">
                        Saldo: {formatPLN(save.bankBalance ?? save.balance)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPurchasePaymentMethod('cash')}
                      className={`px-3 py-2 rounded-lg text-xs font-bold border transition text-left cursor-pointer ${
                        purchasePaymentMethod === 'cash'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow'
                          : theme.darkTheme ? 'bg-neutral-900 border-neutral-800 text-neutral-300' : 'bg-white border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>Gotówka (Portfel)</span>
                        {purchasePaymentMethod === 'cash' && <span>✓</span>}
                      </div>
                      <span className="text-[10px] font-normal opacity-80 block">
                        Gotówka: {formatPLN(save.cashBalance ?? 0)}
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] opacity-75">
                      Płatność: <strong className="uppercase">{purchasePaymentMethod === 'bank' ? 'Przelew mBank' : 'Gotówka'}</strong>
                    </span>

                    <button
                      type="button"
                      disabled={!isOfferAvailable(selectedOffer)}
                      onClick={() => handleBuyOffer(selectedOffer)}
                      className={`px-5 py-2.5 rounded-xl text-xs font-black shadow-md transition cursor-pointer ${
                        isOfferAvailable(selectedOffer)
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'bg-slate-400 text-slate-200 cursor-not-allowed'
                      }`}
                    >
                      {isOfferAvailable(selectedOffer)
                        ? `Kup teraz (${formatPLN(selectedOffer.purchasePricePln)})`
                        : 'Pojazd już w garażu'}
                    </button>
                  </div>
                </div>
              )}


              {/* RENTAL CONFIGURATOR SECTION */}
              {selectedOffer.canRent && selectedOffer.rentalTerms && (
                <div
                  className={`p-4 rounded-xl border space-y-3 ${
                    theme.darkTheme ? 'bg-neutral-950 border-amber-500/40' : 'bg-sky-50/70 border-sky-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-black flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-sky-500" />
                        Kalkulator wynajmu krótko- i długoterminowego
                      </h3>
                      <p className="text-[11px] opacity-75">
                        Wybierz liczbę dni wynajmu. Przy wynajmie tygodniowym (7+ dni) i miesięcznym (30+ dni) naliczany jest rabat pakietowy.
                      </p>
                    </div>
                  </div>

                  {/* Rate cards */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div
                      className={`p-2 rounded-lg border ${
                        theme.darkTheme ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="text-[10px] opacity-60 font-bold">Stawka dobowa</div>
                      <div className="text-xs font-extrabold">
                        {formatPLN(selectedOffer.rentalTerms.dailyRatePln)} / dzień
                      </div>
                    </div>
                    <div
                      className={`p-2 rounded-lg border ${
                        theme.darkTheme ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="text-[10px] opacity-60 font-bold">Pakiet tydzień (7 dni)</div>
                      <div className="text-xs font-extrabold">
                        {formatPLN(selectedOffer.rentalTerms.weeklyRatePln)}
                      </div>
                    </div>
                    <div
                      className={`p-2 rounded-lg border ${
                        theme.darkTheme ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="text-[10px] opacity-60 font-bold">Pakiet miesiąc (30 dni)</div>
                      <div className="text-xs font-extrabold">
                        {formatPLN(selectedOffer.rentalTerms.monthlyRatePln)}
                      </div>
                    </div>
                  </div>

                  {/* Days selector presets + slider */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>Liczba dni wynajmu: {rentalDays} dni</span>
                      <span className="text-sky-500">
                        Zwrot do: {addDaysISO(save.currentDate, rentalDays)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[1, 2, 3, 5, 7, 14, 30, 60].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setRentalDays(d)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition ${
                            rentalDays === d
                              ? 'bg-sky-600 text-white border-sky-600'
                              : theme.darkTheme
                              ? 'bg-neutral-900 border-neutral-700 text-neutral-300'
                              : 'bg-white border-slate-300 text-slate-700'
                          }`}
                        >
                          {d === 1 ? '1 doba' : d === 7 ? '7 dni (Tydzień)' : d === 30 ? '30 dni (Miesiąc)' : `${d} dni`}
                        </button>
                      ))}
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={90}
                      value={rentalDays}
                      onChange={(e) => setRentalDays(Number(e.target.value))}
                      className="w-full accent-sky-600"
                    />
                  </div>

                  {/* Requirements & Financial breakdown */}
                  {(() => {
                    const terms = selectedOffer.rentalTerms!;
                    const calc = calculateRentalCostForDays(terms, rentalDays);
                    const isTruckRentalOffer = Boolean(
                      selectedOffer.portalKey === '__truckmarket__' ||
                        selectedOffer.isTruckCatC ||
                        selectedOffer.isTractorCatCE
                    );
                    const surchargePln =
                      isTruckRentalOffer && otherDriverDeclared
                        ? Math.round(calc.rentalFeePln * 0.5)
                        : 0;
                    const totalKmLimit = terms.dailyKmLimit * rentalDays;
                    const totalNow = calc.rentalFeePln + surchargePln + terms.depositPln;
                    const hasLicense = hasRequiredDrivingLicense(save, terms.requiredLicense);
                    const meetsAge = playerAgeYears >= terms.minDriverAge;
                    const available = isOfferAvailable(selectedOffer);
                    const companyDrivers = save.trucking?.company?.drivers || [];

                    return (
                      <div className="space-y-2.5 pt-1">
                        {isTruckRentalOffer && (
                          <div
                            className={`p-3 rounded-lg border space-y-2 text-xs ${
                              theme.darkTheme
                                ? 'bg-neutral-900 border-amber-500/40'
                                : 'bg-amber-50 border-amber-300'
                            }`}
                          >
                            <label className="flex items-start gap-2 cursor-pointer font-bold">
                              <input
                                type="checkbox"
                                checked={otherDriverDeclared}
                                onChange={(e) => setOtherDriverDeclared(e.target.checked)}
                                className="mt-0.5 accent-amber-500"
                              />
                              <span>
                                Ktoś inny będzie korzystał z ciągnika/pojazdu{' '}
                                <span className="text-amber-400">(+50% opłaty za najem)</span>
                              </span>
                            </label>
                            {otherDriverDeclared ? (
                              <div className="space-y-2 pt-1">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[10px] opacity-75 mb-1">
                                      PESEL pracownika / innego kierowcy (11 cyfr)
                                    </label>
                                    <input
                                      type="text"
                                      maxLength={11}
                                      value={employeePesel}
                                      onChange={(e) =>
                                        setEmployeePesel(e.target.value.replace(/\D/g, '').slice(0, 11))
                                      }
                                      placeholder="np. 88041205432"
                                      className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono ${
                                        theme.darkTheme
                                          ? 'bg-neutral-950 border-neutral-700 text-white'
                                          : 'bg-white border-slate-300 text-slate-900'
                                      }`}
                                    />
                                  </div>
                                  {companyDrivers.length > 0 && (
                                    <div>
                                      <label className="block text-[10px] opacity-75 mb-1">
                                        Przypisz do kierowcy firmy (opcjonalnie)
                                      </label>
                                      <select
                                        value={assignToDriverId}
                                        onChange={(e) => {
                                          const id = e.target.value;
                                          setAssignToDriverId(id);
                                          const drv = companyDrivers.find((d) => d.id === id);
                                          if (drv?.pesel && !employeePesel) {
                                            setEmployeePesel(drv.pesel);
                                          }
                                        }}
                                        className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${
                                          theme.darkTheme
                                            ? 'bg-neutral-950 border-neutral-700 text-white'
                                            : 'bg-white border-slate-300 text-slate-900'
                                        }`}
                                      >
                                        <option value="">Wybierz później w firmie</option>
                                        {companyDrivers.map((d) => (
                                          <option key={d.id} value={d.id}>
                                            {d.fullName} {d.pesel ? `(${d.pesel})` : ''}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  )}
                                </div>
                                <p className="text-[11px] text-emerald-400">
                                  ✓ Pojazd zostanie zalegalizowany do jazdy przez zgłoszonego pracownika.
                                </p>
                              </div>
                            ) : (
                              <p className="text-[11px] text-rose-400 font-semibold">
                                ⚠️ Uwaga: Wynajem dla pracownika bez zaznaczenia tej opcji i podania PESEL jest ryzykowny! Przy długim najmie występują otarcia i awarie, a kolizja niezgłoszonego pracownika grozi sprawą karną w sądzie.
                              </p>
                            )}
                          </div>
                        )}

                        <div
                          className={`grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 rounded-lg border text-xs ${
                            theme.darkTheme ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-slate-200'
                          }`}
                        >
                          <div>
                            <span className="opacity-60 block text-[10px]">
                              Czynsz za {rentalDays} dni{surchargePln > 0 ? ' (+50%)' : ''}
                            </span>
                            <span className="font-extrabold">
                              {formatPLN(calc.rentalFeePln + surchargePln)}
                            </span>
                          </div>
                          <div>
                            <span className="opacity-60 block text-[10px]">Kaucja zwrotna</span>
                            <span className="font-extrabold text-amber-500">{formatPLN(terms.depositPln)}</span>
                          </div>
                          <div>
                            <span className="opacity-60 block text-[10px]">Limit kilometrów</span>
                            <span className="font-extrabold">
                              {totalKmLimit.toLocaleString('pl-PL')} km ({terms.dailyKmLimit} km/doba)
                            </span>
                          </div>
                          <div>
                            <span className="opacity-60 block text-[10px]">Opłata za nadprzebieg</span>
                            <span className="font-extrabold">{terms.extraKmFeePln.toFixed(2)} zł / km</span>
                          </div>
                        </div>

                        {/* Verification badges: Age, License, Availability */}
                        <div className="flex flex-wrap gap-2 text-[11px]">
                          <span
                            className={`px-2.5 py-1 rounded-md font-bold ${
                              meetsAge
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : 'bg-rose-500/15 text-rose-500'
                            }`}
                          >
                            {meetsAge ? '✓' : '✗'} Wymagany wiek: min. {terms.minDriverAge} lat (Twój wiek:{' '}
                            {playerAgeYears} lat)
                          </span>
                          <span
                            className={`px-2.5 py-1 rounded-md font-bold ${
                              hasLicense || (isTruckRentalOffer && otherDriverDeclared)
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : 'bg-rose-500/15 text-rose-500'
                            }`}
                          >
                            {hasLicense
                              ? `✓ Prawo jazdy kat. ${terms.requiredLicense}`
                              : isTruckRentalOffer && otherDriverDeclared
                                ? '✓ Wynajem flotowy dla pracownika (PESEL)'
                                : `✗ Prawo jazdy kat. ${terms.requiredLicense}`}
                          </span>
                          <span
                            className={`px-2.5 py-1 rounded-md font-bold ${
                              available
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : 'bg-rose-500/15 text-rose-500'
                            }`}
                          >
                            {available ? '✓ Pojazd dostępny od ręki' : '✗ Pojazd niedostępny'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-300/30">
                          <div>
                            <div className="text-[11px] opacity-75">
                              Łącznie do pobrania teraz (czynsz + zwrotna kaucja):
                            </div>
                            <div className="text-lg font-black text-sky-500">
                              {formatPLN(totalNow)}{' '}
                              <span className="text-xs font-normal opacity-75">
                                (w tym {formatPLN(terms.depositPln)} kaucji zwrotnej)
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={!available}
                            onClick={() => handleRentOffer(selectedOffer)}
                            className={`px-5 py-2.5 rounded-xl text-xs font-black shadow-md transition ${
                              available
                                ? 'bg-sky-600 hover:bg-sky-500 text-white'
                                : 'bg-slate-400 text-slate-200 cursor-not-allowed'
                            }`}
                          >
                            Wynajmij na {rentalDays} {rentalDays === 1 ? 'dobę' : 'dni'}
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* OFFERS LIST VIEW */}
      {activeTab === 'offers' && !selectedOffer && (
        <div className="p-3 space-y-3">
          {/* Search and Filter Bar */}
          <div
            className={`p-3 rounded-xl border space-y-2.5 shadow-sm ${
              theme.darkTheme ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Szukaj na ${theme.name} (marka, model, silnik, zabudowa)...`}
                  className={`w-full pl-9 pr-3 py-2 rounded-lg text-xs border focus:outline-none ${
                    theme.darkTheme
                      ? 'bg-neutral-950 border-neutral-700 text-white'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>
              <button
                type="button"
                onClick={() => setShowAdvancedFilters((v) => !v)}
                className={`px-3 py-2 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${
                  theme.darkTheme
                    ? 'bg-neutral-950 border-neutral-700 text-neutral-200'
                    : 'bg-slate-100 border-slate-300 text-slate-700'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                Filtry
              </button>
            </div>

            {/* Category pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('Wszystkie')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border shrink-0 transition ${
                  selectedCategory === 'Wszystkie'
                    ? theme.pillActive
                    : theme.darkTheme
                    ? 'bg-neutral-950 border-neutral-800 text-neutral-300'
                    : 'bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                Wszystkie kategorie
              </button>
              {categoriesForPortal.map((cat: string) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border shrink-0 transition ${
                    selectedCategory === cat
                      ? theme.pillActive
                      : theme.darkTheme
                      ? 'bg-neutral-950 border-neutral-800 text-neutral-300'
                      : 'bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Brand pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedBrand('Wszystkie')}
                className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${
                  selectedBrand === 'Wszystkie'
                    ? 'bg-slate-800 text-white border-slate-800'
                    : theme.darkTheme
                    ? 'bg-neutral-950 border-neutral-800 text-neutral-400'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                Wszystkie marki ({brandsForPortal.length})
              </button>
              {brandsForPortal.map((brand: string) => (
                <button
                  key={brand}
                  type="button"
                  onClick={() => setSelectedBrand(brand)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${
                    selectedBrand === brand
                      ? 'bg-slate-800 text-white border-slate-800'
                      : theme.darkTheme
                      ? 'bg-neutral-950 border-neutral-800 text-neutral-400'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  {brand}
                </button>
              ))}
            </div>

            {/* Advanced filters row */}
            {showAdvancedFilters && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200/20 text-xs">
                <div>
                  <label className="block text-[10px] opacity-60 mb-0.5">Stan pojazdu</label>
                  <select
                    value={conditionFilter}
                    onChange={(e) => setConditionFilter(e.target.value as 'all' | 'Nowy' | 'Używany')}
                    className={`w-full px-2 py-1.5 rounded border text-xs ${
                      theme.darkTheme
                        ? 'bg-neutral-950 border-neutral-700 text-white'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    <option value="all">Wszystkie (Nowe i używane)</option>
                    <option value="Nowy">Tylko nowe</option>
                    <option value="Używany">Tylko używane</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] opacity-60 mb-0.5">Rodzaj oferty</label>
                  <select
                    value={modeFilter}
                    onChange={(e) => setModeFilter(e.target.value as 'all' | 'buy' | 'rent')}
                    className={`w-full px-2 py-1.5 rounded border text-xs ${
                      theme.darkTheme
                        ? 'bg-neutral-950 border-neutral-700 text-white'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    <option value="all">Zakup oraz wynajem</option>
                    <option value="buy">Tylko na sprzedaż</option>
                    <option value="rent">Tylko na wynajem</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] opacity-60 mb-0.5">Rocznik od</label>
                  <input
                    type="number"
                    placeholder="np. 2018"
                    value={minYear}
                    onChange={(e) => setMinYear(e.target.value)}
                    className={`w-full px-2 py-1.5 rounded border text-xs ${
                      theme.darkTheme
                        ? 'bg-neutral-950 border-neutral-700 text-white'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-[10px] opacity-60 mb-0.5">Cena maks. (PLN)</label>
                  <input
                    type="number"
                    placeholder="np. 200000"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className={`w-full px-2 py-1.5 rounded border text-xs ${
                      theme.darkTheme
                        ? 'bg-neutral-950 border-neutral-700 text-white'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
              </div>
            )}
          </div>

          {/* UBER Category Compliance Notice */}
          {portalKey === '__autolokale__' && selectedCategory === 'UBER' && (
            <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-950/90 text-emerald-100 text-xs space-y-1 shadow-sm">
              <div className="font-black flex items-center gap-1.5 text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Kategoria UBER — pojazdy do zarobkowego przewozu osób</span>
              </div>
              <p className="text-[11px] text-emerald-100/85 leading-relaxed">
                Wszystkie auta w tej kategorii spełniają wymogi systemowe Uber: rocznik nie starszy niż 2005, min. 4 drzwi, min. 5 miejsc siedzących, ważne ubezpieczenie OC oraz aktualny przegląd techniczny z wpisem TAXI.
              </p>
            </div>
          )}

          {/* Results Counter */}
          <div className="flex items-center justify-between px-1 text-xs">
            <span className="font-bold opacity-75">
              Znaleziono ogłoszeń: {filteredOffers.length}
            </span>
            {(selectedCategory !== 'Wszystkie' ||
              selectedBrand !== 'Wszystkie' ||
              searchQuery !== '' ||
              conditionFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Wszystkie');
                  setSelectedBrand('Wszystkie');
                  setConditionFilter('all');
                  setModeFilter('all');
                  setSearchQuery('');
                  setMinYear('');
                  setMaxPrice('');
                }}
                className="text-sky-500 font-bold underline"
              >
                Wyczyść filtry
              </button>
            )}
          </div>

          {/* Offers Grid */}
          {filteredOffers.length === 0 ? (
            <div
              className={`p-8 rounded-xl border text-center text-xs opacity-70 ${
                theme.darkTheme ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-slate-200'
              }`}
            >
              Brak pojazdów spełniających wybrane kryteria wyszukiwania.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredOffers.map((offer: AutomotivePortalOffer) => {
                const available = isOfferAvailable(offer);
                const reqLicense = getRequiredLicenseForOffer(offer);

                return (
                  <div
                    key={offer.id}
                    onClick={() => {
                      setSelectedOffer(offer);
                      setRentalDays(3);
                    }}
                    className={`cursor-pointer rounded-xl border overflow-hidden transition hover:shadow-md flex flex-col justify-between ${
                      theme.darkTheme
                        ? 'bg-neutral-900 border-neutral-800 hover:border-amber-500/50'
                        : 'bg-white border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div>
                      {/* Thumbnail */}
                      <div className="relative h-40 bg-slate-900 flex items-center justify-center overflow-hidden">
                        <img
                          src={offer.photoUrl}
                          alt={`${offer.brand} ${offer.model}`}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                          <span className="px-2 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold">
                            {offer.category}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              offer.condition === 'Nowy'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-amber-600 text-white'
                            }`}
                          >
                            {offer.condition} • {offer.year}
                          </span>
                        </div>
                        <div className="absolute bottom-2 right-2">
                          <span className="px-2 py-0.5 rounded bg-blue-900/90 text-white text-[10px] font-extrabold">
                            Kat. {reqLicense}
                          </span>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-3 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-black leading-tight">
                              {offer.brand} {offer.model}
                            </h3>
                            <p className="text-[11px] opacity-75 line-clamp-1">{offer.generationOrVersion}</p>
                          </div>
                          {!available && (
                            <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-500 text-[10px] font-extrabold shrink-0">
                              W GARAŻU
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] opacity-80 pt-1">
                          <span>• {offer.engineLabel}</span>
                          <span>• {offer.powerHp} KM</span>
                          <span>• {offer.mileageKm.toLocaleString('pl-PL')} km</span>
                          <span>• {offer.gearbox}</span>
                          {offer.uberCompliant && (
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                              • {offer.doorsCount ?? 5}d / {offer.seatsCount ?? 5}m · OC + Przegląd
                            </span>
                          )}
                          {offer.cargoVolumeM3 && <span>• Paka: {offer.cargoVolumeM3} m³</span>}
                          {offer.gvwKg && <span>• DMC: {offer.gvwKg} kg</span>}
                        </div>
                      </div>
                    </div>

                    {/* Footer Pricing & CTA */}
                    <div
                      className={`px-3 py-2.5 border-t flex items-center justify-between gap-2 ${
                        theme.darkTheme
                          ? 'bg-neutral-950/60 border-neutral-800'
                          : 'bg-slate-50 border-slate-100'
                      }`}
                    >
                      <div>
                        {offer.canBuy && offer.purchasePricePln && (
                          <div className="text-sm font-black text-emerald-500">
                            {formatPLN(offer.purchasePricePln)}
                          </div>
                        )}
                        {offer.canRent && offer.rentalTerms && (
                          <div className="text-xs font-extrabold text-sky-500">
                            Wynajem: {formatPLN(offer.rentalTerms.dailyRatePln)} / doba
                            <span className="text-[10px] font-normal opacity-75 block">
                              Kaucja: {formatPLN(offer.rentalTerms.depositPln)} • Limit {offer.rentalTerms.dailyKmLimit} km/d
                            </span>
                          </div>
                        )}
                      </div>

                      <span
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 ${theme.accentBg} text-white`}
                      >
                        Szczegóły
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
