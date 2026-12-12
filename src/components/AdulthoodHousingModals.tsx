import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Cake,
  CheckCircle2,
  Home,
  KeyRound,
  LogOut,
  MapPin,
  ShieldAlert,
  X,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import {
  chooseMoveOutFromParents,
  chooseStayWithParents,
  dismissHomelessWarning,
  dismissKickedOutNotice,
  getAdulthoodHousingState,
  getPlayerAvailableMoveOutProperties,
  PARENTS_HOME_ADDRESS,
  PARENTS_RETURN_MIN_TRUST,
} from '../game/adulthoodHousing';
import { PropertyId, SaveGame } from '../game/types';

interface AdulthoodHousingModalsProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onNotify?: (msg: string, tone?: 'info' | 'positive' | 'negative') => void;
  onOpenRealEstateOffers?: () => void;
  /** Optional manual trigger when user clicks "Wyprowadź się" from Overview while living with parents */
  manualMoveOutOpen?: boolean;
  onCloseManualMoveOut?: () => void;
}

export const AdulthoodHousingModals: React.FC<AdulthoodHousingModalsProps> = ({
  save,
  onUpdateSave,
  onNotify,
  onOpenRealEstateOffers,
  manualMoveOutOpen = false,
  onCloseManualMoveOut,
}) => {
  const ah = useMemo(() => getAdulthoodHousingState(save), [save]);
  const availableProps = useMemo(() => getPlayerAvailableMoveOutProperties(save), [save]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<PropertyId | undefined>(
    availableProps[0]?.propertyId
  );

  useEffect(() => {
    if (availableProps.length > 0) {
      if (!selectedPropertyId || !availableProps.some((p) => p.propertyId === selectedPropertyId)) {
        setSelectedPropertyId(availableProps[0].propertyId);
      }
    } else {
      setSelectedPropertyId(undefined);
    }
  }, [availableProps, selectedPropertyId]);

  const showBirthdayChoice = ah.adulthoodChoicePending;
  const showManualChoice = !showBirthdayChoice && manualMoveOutOpen && ah.livingStatus === 'parents';
  const showEvictionNotice = !showBirthdayChoice && ah.kickedOutNoticePending;
  const showHomelessWarning =
    !showBirthdayChoice && !showEvictionNotice && ah.homelessWarningPending;

  if (!showBirthdayChoice && !showManualChoice && !showEvictionNotice && !showHomelessWarning) {
    return null;
  }

  // 1. 18th Birthday Choice OR Manual Move-Out Choice Modal
  if (showBirthdayChoice || showManualChoice) {
    const handleStay = () => {
      if (showBirthdayChoice) {
        const res = chooseStayWithParents(save);
        onUpdateSave(res.nextState);
        onNotify?.(res.message, 'positive');
      } else {
        onCloseManualMoveOut?.();
      }
    };

    const handleMoveOut = () => {
      const res = chooseMoveOutFromParents(save, selectedPropertyId);
      onUpdateSave(res.nextState);
      onCloseManualMoveOut?.();
      onNotify?.(res.message, res.becameHomeless ? 'negative' : 'positive');
    };

    return (
      <div
        className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="adulthood-choice-title"
      >
        <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
          {/* Top Accent Header */}
          <div className="border-b border-slate-200 bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-600 px-6 py-5 text-white dark:border-slate-800">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                  {showBirthdayChoice ? (
                    <Cake className="h-6 w-6 text-amber-200" />
                  ) : (
                    <LogOut className="h-6 w-6 text-white" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-sky-100">
                    {showBirthdayChoice ? 'Pełnoletność · 18 lat' : 'Decyzja mieszkaniowa'}
                  </p>
                  <h2 id="adulthood-choice-title" className="mt-0.5 text-xl font-extrabold tracking-tight">
                    {showBirthdayChoice
                      ? 'Ukończyłeś 18 lat — wybierz swoją drogę'
                      : 'Wyprowadzka z domu rodzinnego'}
                  </h2>
                </div>
              </div>
              {showManualChoice && onCloseManualMoveOut && (
                <button
                  type="button"
                  onClick={onCloseManualMoveOut}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
                  aria-label="Zamknij okno"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-5 p-6">
            {/* Exact required 18th birthday message */}
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm leading-relaxed text-slate-800 dark:border-indigo-900/60 dark:bg-indigo-950/35 dark:text-slate-100">
              {showBirthdayChoice ? (
                <p className="font-semibold">
                  🎂 Gratulacje! Ukończyłeś 18 lat. Od dziś jesteś osobą pełnoletnią. Możesz
                  zdecydować, jak będzie wyglądać Twoje dalsze życie.
                </p>
              ) : (
                <p className="font-medium">
                  Mieszkasz obecnie za darmo w domu rodzinnym ({PARENTS_HOME_ADDRESS}). Możesz
                  zostać z rodzicami bez kosztów albo rozpocząć samodzielne życie.
                </p>
              )}
            </div>

            {/* Real estate status check preview */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <span>Stan Twoich nieruchomości przed wyprowadzką</span>
                <span className="tabular-nums">
                  {availableProps.length > 0
                    ? `${availableProps.length} dostępny lokal`
                    : 'Brak własnego lokalu'}
                </span>
              </div>

              {availableProps.length > 0 ? (
                <div className="space-y-2">
                  {availableProps.map((prop) => {
                    const isSelected = selectedPropertyId === prop.propertyId;
                    return (
                      <button
                        key={prop.propertyId}
                        type="button"
                        onClick={() => setSelectedPropertyId(prop.propertyId)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-600/20 dark:border-blue-500 dark:bg-blue-950/40'
                            : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <KeyRound className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                            <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                              {prop.name}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            {prop.mode === 'owned' ? 'Własność' : 'Aktywny najem'} · {prop.address}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                            {formatPLN(prop.monthlyCost)}/mies.
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {prop.mode === 'owned' ? 'media' : 'czynsz'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div>
                    <p className="font-bold">Nie posiadasz jeszcze własnego mieszkania ani umowy najmu.</p>
                    <p className="mt-0.5">
                      Jeśli teraz wybierzesz wyprowadzkę, opuścisz dom rodzinny bez przydzielonego
                      lokalu i otrzymasz status <strong>BEZDOMNY</strong>, dopóki nie wynajmiesz lub
                      nie kupisz nieruchomości.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Two large decision buttons */}
            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleStay}
                className="flex min-h-[64px] flex-col items-start justify-center rounded-xl border-2 border-emerald-600 bg-emerald-600 px-4 py-3 text-left text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
              >
                <span className="flex items-center gap-2 text-sm font-extrabold tracking-wide">
                  <Home className="h-4 w-4 shrink-0" />
                  ZOSTAJĘ Z RODZICAMI
                </span>
                <span className="mt-1 text-xs font-medium text-emerald-100">
                  0 zł czynszu · darmowe mieszkanie · wyprowadzka kiedy chcesz
                </span>
              </button>

              <button
                type="button"
                onClick={handleMoveOut}
                className={`flex min-h-[64px] flex-col items-start justify-center rounded-xl border-2 px-4 py-3 text-left text-white shadow-sm transition active:scale-[0.99] ${
                  availableProps.length > 0
                    ? 'border-blue-600 bg-blue-600 hover:bg-blue-700'
                    : 'border-rose-600 bg-rose-600 hover:bg-rose-700'
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-extrabold tracking-wide">
                  <LogOut className="h-4 w-4 shrink-0" />
                  WYPROWADZAM SIĘ
                </span>
                <span className="mt-1 text-xs font-medium text-white/90">
                  {availableProps.length > 0
                    ? 'Przeprowadzka do wybranej nieruchomości'
                    : 'Opuszczasz dom rodzinny (status: BEZDOMNY)'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Parents Auto-Eviction Notice Modal
  if (showEvictionNotice) {
    const isNowHomeless = ah.livingStatus === 'homeless';

    const handleCloseEviction = () => {
      onUpdateSave(dismissKickedOutNotice(save));
    };

    const handleOpenOffersFromEviction = () => {
      let next = dismissKickedOutNotice(save);
      if (next.adulthoodHousing?.homelessWarningPending) {
        next = dismissHomelessWarning(next);
      }
      onUpdateSave(next);
      onOpenRealEstateOffers?.();
    };

    return (
      <div
        className="fixed inset-0 z-[96] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="parents-eviction-title"
      >
        <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-rose-300 bg-white shadow-2xl dark:border-rose-900 dark:bg-slate-900">
          <div className="border-b border-rose-200 bg-rose-600 px-6 py-4 text-white dark:border-rose-900">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <ShieldAlert className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-rose-100">
                  Decyzja rodziców
                </p>
                <h2 id="parents-eviction-title" className="text-lg font-extrabold">
                  Rodzice wyrzucili Cię z domu rodzinnego
                </h2>
              </div>
            </div>
          </div>

          <div className="space-y-4 p-6">
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {ah.kickedOutReason ||
                'Relacje rodzinne uległy poważnemu pogorszeniu i rodzice kazali Ci opuścić dom.'}
            </p>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-800/60">
              <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                <MapPin className="h-4 w-4 shrink-0 text-rose-500" />
                <span>
                  Aktualny status: {isNowHomeless ? 'BEZDOMNY' : ah.currentAddress}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Możesz wrócić do domu rodzinnego później, gdy odbudujesz zaufanie rodziców do min.{' '}
                <strong className="tabular-nums">{PARENTS_RETURN_MIN_TRUST}%</strong> (i nie będziesz
                odbywać kary więzienia).
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
              {onOpenRealEstateOffers && (
                <button
                  type="button"
                  onClick={handleOpenOffersFromEviction}
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
                >
                  <Building2 className="h-4 w-4" />
                  Przeglądaj oferty mieszkań
                </button>
              )}
              <button
                type="button"
                onClick={handleCloseEviction}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                Rozumiem
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. Mandatory Homeless Warning Modal (Exact Polish Text)
  const handleDismissHomeless = () => {
    onUpdateSave(dismissHomelessWarning(save));
  };

  const handleBrowseRealEstate = () => {
    onUpdateSave(dismissHomelessWarning(save));
    onOpenRealEstateOffers?.();
  };

  return (
    <div
      className="fixed inset-0 z-[97] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="homeless-warning-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border-2 border-amber-500 bg-white shadow-2xl dark:border-amber-500/80 dark:bg-slate-900">
        <div className="border-b border-amber-200 bg-gradient-to-r from-amber-500 to-rose-600 px-6 py-4 text-white dark:border-amber-900/60">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black/20">
              <AlertTriangle className="h-6 w-6 text-amber-100" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-100">
                Status mieszkaniowy: BEZDOMNY
              </p>
              <h2 id="homeless-warning-title" className="text-lg font-extrabold tracking-tight">
                ⚠️ NIE MASZ MIEJSCA ZAMIESZKANIA
              </h2>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-6">
          <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-sm leading-relaxed text-slate-900 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-50">
            <p className="font-semibold">
              Wyprowadziłeś się z domu rodzinnego, ale nie posiadasz własnej nieruchomości ani
              aktywnej umowy najmu.
            </p>
            <p className="font-extrabold text-rose-700 dark:text-rose-400">
              Jesteś teraz na ulicy.
            </p>
            <p>
              Musisz znaleźć mieszkanie, wynająć pokój lub kupić własną nieruchomość.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
            <p className="font-semibold text-slate-800 dark:text-slate-100">
              Konsekwencje statusu BEZDOMNY:
            </p>
            <p className="mt-1">
              Brak dostępu do domu rodziców · codzienny spadek nastroju i wzrost stresu · nocleg
              tylko w samochodzie lub hotelu, dopóki nie wynajmiesz albo nie kupisz lokalu.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            {onOpenRealEstateOffers && (
              <button
                type="button"
                onClick={handleBrowseRealEstate}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
              >
                <Building2 className="h-4 w-4 shrink-0" />
                Oferty wynajmu i zakupu (Domy.pl)
              </button>
            )}
            <button
              type="button"
              onClick={handleDismissHomeless}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Rozumiem
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
