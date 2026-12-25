import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, Car, Check, Home, KeyRound, MapPin, Send, ShieldAlert, Users, X } from 'lucide-react';
import {
  ASSETS_IMAGES,
  formatPLN,
  formatShortDatePL,
  getEducationOption,
  getExactAge,
  getFamilyRelationOption,
  getFriendsRelationOption,
  getParentsWealthOption,
  JOBS_CATALOG,
} from '../game/catalog';
import {
  FAMILY_RESIDENCE_ZONE_META,
  FAMILY_WEALTH_TIER_META,
  getParentsAvailableVehicles,
  PARENT_EMPLOYMENT_STATUS_LABELS,
} from '../game/familySystem';
import {
  appendTransaction,
  borrowFamilyCar,
  getMaxFamilyLoanLimit,
  getTotalBankDebt,
  getTotalFamilyDebt,
  repayFamilyLoan,
  requestFamilyLoan,
  returnFamilyCarEarly,
} from '../game/engine';
import { getAdulthoodHousingState } from '../game/adulthoodHousing';
import { ChatMessage, ParentMoneyOffer, SaveGame } from '../game/types';

interface ParentsViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
}

const LOAN_REASONS = [
  'Podręczniki i materiały do szkoły',
  'Kurs online / rozwój umiejętności',
  'Wyjście ze znajomymi / kino',
  'Drobny wydatek na sprzęt / ubrania',
  'Na start pierwszej inwestycji',
  'Pilne podreperowanie budżetu',
];

function buildLocalParentReply(
  save: SaveGame,
  text: string,
  speakerChoice: 'Rodzice' | 'Mama' | 'Tata',
  selectedVehicleId: string,
  carLoanDays: number
): {
  senderName: string;
  replyText: string;
  trustDelta: number;
  offer?: ParentMoneyOffer;
} {
  const fam = getFamilyRelationOption(save.startPreferences?.familyRelation);
  const wealth = getParentsWealthOption(save.startPreferences?.parentsWealth);
  const mamaName = save.familyProfile?.mama?.firstName || 'Mama';
  const tataName = save.familyProfile?.tata?.firstName || 'Tata';
  const senderLabel: 'Mama' | 'Tata' = speakerChoice === 'Tata' ? 'Tata' : 'Mama';
  const displaySender =
    speakerChoice === 'Tata'
      ? `Tata (${tataName})`
      : speakerChoice === 'Mama'
        ? `Mama (${mamaName})`
        : `${mamaName} i ${tataName}`;

  if (!fam.allowsParentSupport) {
    return {
      senderName: displaySender,
      replyText:
        'Nie utrzymujemy bliższego kontaktu i od dawna funkcjonujesz na własny rachunek. Trzymaj się z dala od naszych spraw.',
      trustDelta: 0,
    };
  }

  const lower = text.toLowerCase();
  const age = getExactAge(save.birthDate, save.currentDate);
  const activeJob = JOBS_CATALOG.find((j) => j.id === save.currentJobId);
  const totalFamDebt = getTotalFamilyDebt(save);
  const totalBankDebt = getTotalBankDebt(save);

  // 1) Car borrowing intent
  if (
    lower.includes('auto') ||
    lower.includes('samochód') ||
    lower.includes('samochod') ||
    lower.includes('kluczyk') ||
    lower.includes('pożyczyć auto') ||
    lower.includes('pożyczysz auto') ||
    lower.includes('pożyczycie auto')
  ) {
    const existingLoaner = (save.ownedCars || []).find(
      (c) => c.isFamilyLoaner && c.vehicleStatus !== 'skradziony'
    );
    if (existingLoaner) {
      return {
        senderName: displaySender,
        replyText: `Masz już obecnie pożyczone nasze ${existingLoaner.config.brand} ${existingLoaner.config.modelName} [${existingLoaner.plateNumber}] do ${existingLoaner.familyLoanerDueDate}. Oddaj je najpierw, zanim weźmiesz kolejne.`,
        trustDelta: 0,
      };
    }

    const res = borrowFamilyCar(save, senderLabel, selectedVehicleId || undefined, carLoanDays);
    if (!res.ok) {
      return {
        senderName: displaySender,
        replyText: res.feedback,
        trustDelta: 0,
      };
    }

    return {
      senderName: displaySender,
      replyText: `W porządku, zgadzamy się pożyczyć ${res.carLabel} [${res.plateNumber}] na ${carLoanDays === 1 ? '1 dzień' : `${carLoanDays} dni`} (zwrot do ${res.dueDate}). Odbierz kluczyk poniżej!`,
      trustDelta: 1,
      offer: {
        type: 'family_car_loan',
        amount: 0,
        reason: `Pożyczenie auta rodzinnego: ${res.carLabel} (${res.plateNumber})`,
        dueDays: carLoanDays,
        vehicleId: res.vehicleId,
        carLabel: res.carLabel,
        dueDate: res.dueDate,
      },
    };
  }

  // 2) Money / loan intent
  const numMatch = text.match(/(\d[\d\s]{1,7})/);
  if (lower.includes('pożycz') || lower.includes('pozycz') || lower.includes('kas') || lower.includes('zł')) {
    const requestedAmt = numMatch ? Math.max(50, Math.min(25000, Number(numMatch[1].replace(/\s+/g, '')) || 200)) : 200;
    const maxLim = getMaxFamilyLoanLimit(save);
    if (wealth.maxFamilyLoanBase <= 0 || maxLim < 50) {
      return {
        senderName: displaySender,
        replyText:
          'W domu bardzo pilnujemy budżetu i nie damy rady teraz pożyczyć dodatkowej gotówki. Spróbuj odłożyć z dorywczej pracy.',
        trustDelta: 0,
      };
    }
    const offeredAmt = Math.min(requestedAmt, Math.max(50, maxLim - totalFamDebt));
    if (offeredAmt < 50) {
      return {
        senderName: displaySender,
        replyText: `Masz już u nas ${formatPLN(totalFamDebt)} długu przy limicie ${formatPLN(maxLim)}. Spłać najpierw bieżące zobowiązania.`,
        trustDelta: -1,
      };
    }
    return {
      senderName: displaySender,
      replyText: `Dobrze, możemy pożyczyć Ci ${formatPLN(offeredAmt)} bez odsetek na 30 dni. Potwierdź przelew poniżej.`,
      trustDelta: 0,
      offer: {
        type: 'loan',
        amount: offeredAmt,
        reason: 'Pożyczka ustalona w rozmowie z rodzicami',
        dueDays: 30,
      },
    };
  }

  // 3) School & stress
  if (lower.includes('szkoł') || lower.includes('ocen') || lower.includes('stres') || lower.includes('egzamin')) {
    if (save.inSchool) {
      return {
        senderName: displaySender,
        replyText:
          save.grades >= 4.2
            ? `Twoja średnia ${save.grades.toFixed(2)} wygląda naprawdę solidnie! Nie przemęczaj się ponad siły, wyśpij się i trzymaj ten kurs.`
            : `Widzimy, że masz średnią ${save.grades.toFixed(2)} i stres ${save.stress}/100. Skup się na najważniejszych lekcjach, odpocznij w domu i nie zostawiaj wszystkiego na ostatnią chwilę.`,
        trustDelta: 1,
      };
    }
    return {
      senderName: displaySender,
      replyText: `Szkołę masz już za sobą — w wieku ${age.years} lat najważniejsze jest teraz stabilne zajęcie i mądre zarządzanie czasem.`,
      trustDelta: 1,
    };
  }

  // 4) Finances / career / businesses
  if (lower.includes('finans') || lower.includes('plan') || lower.includes('prac') || lower.includes('firm')) {
    const bizCount = save.familyProfile?.businesses.length ?? 0;
    const bizNote =
      bizCount > 0
        ? ` Wiesz jak prowadzimy własną działalność (${save.familyProfile!.businesses.map((b) => b.name).join(', ')}) — najważniejsza jest rezerwa gotówki.`
        : '';
    return {
      senderName: displaySender,
      replyText: `${activeJob ? `Dobrze, że pracujesz jako ${activeJob.title}. ` : ''}Masz obecnie ${formatPLN(save.bankBalance + save.cashBalance)} płynnych środków${totalBankDebt > 0 ? ` i ${formatPLN(totalBankDebt)} kredytów bankowych` : ''}.${bizNote} Odkładaj regularnie na konto oszczędnościowe.`,
      trustDelta: 1,
    };
  }

  // 5) Default warm/realistic reply
  return {
    senderName: displaySender,
    replyText:
      save.trust >= 60
        ? `U nas w domu przy ${save.familyProfile?.residence.address || 'ul. Słonecznej 12'} wszystko spokojnie. Zawsze pamiętaj, że w ważnych sprawach możesz na nas liczyć!`
        : `Mamy sporo obowiązków na głowie, ale doceniamy że się odzywasz. Dbaj o swoje sprawy, oceny i relacje w domu (zaufanie: ${save.trust}/100).`,
    trustDelta: 1,
  };
}

export const ParentsView: React.FC<ParentsViewProps> = ({ save, onUpdateSave }) => {
  const [loanAmount, setLoanAmount] = useState(100);
  const [loanReason, setLoanReason] = useState(LOAN_REASONS[0]);
  const [loanDays, setLoanDays] = useState(30);
  const [lenderChoice, setLenderChoice] = useState<'Mama' | 'Tata' | 'Rodzice'>('Rodzice');
  const [loanNotice, setLoanNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [carLoanLender, setCarLoanLender] = useState<'Mama' | 'Tata' | 'Rodzice'>('Tata');
  const [carLoanDays, setCarLoanDays] = useState<number>(2);
  const [keyHandoffCard, setKeyHandoffCard] = useState<{
    carLabel: string;
    plateNumber: string;
    keyId: string;
    dueDate: string;
    lender: string;
  } | null>(null);

  // Local deterministic chat state (zero AI calls)
  const [activeParent, setActiveParent] = useState<'Rodzice' | 'Mama' | 'Tata'>('Rodzice');
  const [inputMsg, setInputMsg] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [save.chatHistory.length]);

  const activeLoans = save.familyLoans.filter((l) => !l.repaid);
  const totalFamilyDebt = getTotalFamilyDebt(save);
  const maxFamilyLimit = getMaxFamilyLoanLimit(save);
  const sliderMax = Math.max(500, Math.min(35000, maxFamilyLimit));
  const famOpt = getFamilyRelationOption(save.startPreferences?.familyRelation);
  const wealthOpt = getParentsWealthOption(save.startPreferences?.parentsWealth);
  const ah = getAdulthoodHousingState(save);
  const fp = save.familyProfile;
  const parentsFleet = useMemo(() => getParentsAvailableVehicles(save), [save]);

  const zoneMeta = fp ? FAMILY_RESIDENCE_ZONE_META[fp.residenceZone] : null;
  const tierMeta = fp ? FAMILY_WEALTH_TIER_META[fp.wealthTier] : null;

  const handleRequestLoan = (e: React.FormEvent) => {
    e.preventDefault();
    const res = requestFamilyLoan(save, loanAmount, loanReason, loanDays, lenderChoice);
    if (!res.approved) {
      setLoanNotice({ type: 'err', text: res.feedback });
      return;
    }
    onUpdateSave(res.nextState);
    setLoanNotice({ type: 'ok', text: res.feedback });
  };

  const handleRepay = (loanId: string) => {
    const res = repayFamilyLoan(save, loanId);
    if (res.error) {
      setLoanNotice({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setLoanNotice({ type: 'ok', text: res.message || 'Spłacono pożyczkę rodzinną.' });
  };

  const handleBorrowVehicle = (vehicleId: string, lender: 'Mama' | 'Tata' | 'Rodzice') => {
    const res = borrowFamilyCar(save, lender, vehicleId, carLoanDays);
    setLoanNotice({ type: res.ok ? 'ok' : 'err', text: res.feedback });
    if (res.ok) {
      setKeyHandoffCard({
        carLabel: res.carLabel || 'Samochód rodzinny',
        plateNumber: res.plateNumber || '—',
        keyId: res.keyId || `key_${vehicleId}`,
        dueDate: res.dueDate || '',
        lender,
      });
      onUpdateSave(res.nextState);
    }
  };

  const sendChatMessage = (textOverride?: string) => {
    const text = (textOverride ?? inputMsg).trim();
    if (!text) return;

    setChatError(null);
    setInputMsg('');

    const playerMsg: ChatMessage = {
      id: `msg_${Date.now()}_p`,
      role: 'player',
      senderName: save.playerName,
      text,
      date: save.currentDate,
    };

    const firstAvailableCarId =
      parentsFleet.find((v) => v.hasCar && !v.isLoanedToPlayer && v.vehicleStatus !== 'skradziony')
        ?.vehicleId ?? '';

    const reply = buildLocalParentReply(save, text, activeParent, firstAvailableCarId, carLoanDays);
    const parentMsg: ChatMessage = {
      id: `msg_${Date.now() + 1}_r`,
      role: 'parent',
      senderName: reply.senderName,
      text: reply.replyText,
      date: save.currentDate,
      offer: reply.offer,
    };

    const nextTrust = Math.max(0, Math.min(100, save.trust + reply.trustDelta));
    onUpdateSave({
      ...save,
      trust: nextTrust,
      chatHistory: [...save.chatHistory, playerMsg, parentMsg].slice(-60),
    });
  };

  const handleOfferDecision = (msgId: string, accept: boolean) => {
    const targetMsg = save.chatHistory.find((m) => m.id === msgId);
    if (!targetMsg?.offer || targetMsg.offer.accepted || targetMsg.offer.declined) return;

    const offer = targetMsg.offer;
    const senderLender: 'Mama' | 'Tata' = targetMsg.senderName.includes('Tata') ? 'Tata' : 'Mama';
    let next: SaveGame = {
      ...save,
      chatHistory: save.chatHistory.map((m) =>
        m.id === msgId && m.offer
          ? { ...m, offer: { ...m.offer, accepted: accept, declined: !accept } }
          : m
      ),
    };

    if (accept) {
      if (offer.type === 'family_car_loan') {
        const res = borrowFamilyCar(save, senderLender, offer.vehicleId, offer.dueDays || 2);
        if (res.ok) {
          next = {
            ...res.nextState,
            chatHistory: next.chatHistory,
          };
          setKeyHandoffCard({
            carLabel: res.carLabel || offer.carLabel || 'Auto rodzinne',
            plateNumber: res.plateNumber || '—',
            keyId: res.keyId || `key_${res.vehicleId}`,
            dueDate: res.dueDate || offer.dueDate || '',
            lender: senderLender,
          });
          setLoanNotice({ type: 'ok', text: res.feedback });
        } else {
          setLoanNotice({ type: 'err', text: res.feedback });
          return;
        }
      } else if (offer.type === 'gift') {
        next = appendTransaction(next, {
          title: `Wsparcie z rozmowy (${targetMsg.senderName}): ${offer.reason}`,
          counterparty: targetMsg.senderName,
          category: 'allowance',
          amount: offer.amount,
        });
        setLoanNotice({ type: 'ok', text: `Otrzymano ${formatPLN(offer.amount)} od: ${targetMsg.senderName}.` });
      } else {
        const res = requestFamilyLoan(
          next,
          offer.amount,
          offer.reason,
          offer.dueDays || 30,
          senderLender
        );
        if (res.approved) {
          next = res.nextState;
          setLoanNotice({ type: 'ok', text: res.feedback });
        } else {
          setLoanNotice({ type: 'err', text: res.feedback });
          return;
        }
      }
    }

    onUpdateSave(next);
  };

  const quickPrompts = [
    'Jadę po Was!',
    'Mam korki, spóźnię się',
    'Hej, jak tam w domu? Miałem dziś intensywny dzień',
    'Czy mogę pożyczyć samochód na dzisiaj?',
    'Mogę pożyczyć 200 zł na rozwój? Oddam za miesiąc',
    'Chciałem pogadać o moich finansach i planach',
    'Trochę się stresuję szkołą i ocenami...',
  ];

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
      {/* Left Column: Family Profile, Home, Businesses, Vehicles & Loans */}
      <div className="xl:col-span-5 space-y-6">
        {/* Relationship & Full Family Profile Overview */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center gap-3.5">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
              <img
                src={ASSETS_IMAGES.parentsAvatar}
                alt="Mama i Tata"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
                {fp ? `Rodzina ${fp.surname}` : 'Mama i Tata'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Relacje: <span className="text-slate-800 dark:text-slate-200 font-medium">{famOpt.shortLabel}</span> ·{' '}
                Sytuacja:{' '}
                <span className="text-slate-800 dark:text-slate-200 font-medium">
                  {tierMeta?.label ?? wealthOpt.shortLabel}
                </span>
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">Zaufanie rodziców</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {save.trust} / 100
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all ${save.trust < 35 ? 'bg-red-600' : 'bg-emerald-600'}`}
                style={{ width: `${save.trust}%` }}
              />
            </div>
          </div>

          {/* Parents Individuals & Finances */}
          {fp && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <p className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <Users className="w-3.5 h-3.5 text-indigo-500" />
                Rodzice, praca i finanse domu
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[fp.mama, fp.tata].map((p) => (
                  <div
                    key={p.role}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {p.role === 'mama' ? 'Mama' : 'Tata'}: {p.firstName}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500">{p.age} l.</span>
                    </div>
                    <p className="text-[11px] text-slate-700 dark:text-slate-300 truncate">{p.occupation || p.profession}</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {PARENT_EMPLOYMENT_STATUS_LABELS[p.employmentStatus]} · {p.employerOrCompanyName || p.employerName}
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatPLN(p.monthlySalaryPln ?? p.monthlySalaryNet ?? 0)}/mies.
                    </p>
                  </div>
                ))}
              </div>
              {Array.isArray(fp.siblings) && fp.siblings.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Rodzeństwo ({fp.siblings.length})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {fp.siblings.map((sib) => (
                      <div
                        key={sib.id}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2 space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {sib.gender === 'siostra' ? '👧 Siostra' : '🧑 Brat'}: {sib.firstName}
                          </span>
                          <span className="font-mono text-[10px] text-slate-500">{sib.age} l.</span>
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{sib.occupation}</p>
                        <p className="text-[10px] font-medium text-sky-600 dark:text-sky-400">
                          {sib.hasDrivingLicense ? '🚗 Ma prawo jazdy (może podwozić)' : 'Brak prawa jazdy'}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 p-2.5 text-[11px] font-mono tabular-nums">
                <span>Oszczędności: {formatPLN(fp.householdSavingsPln ?? 0)}</span>
                <span>Wydatki: {formatPLN(fp.totalMonthlyExpensesPln ?? 0)}/m</span>
                <span>Kredyty domu: {formatPLN(fp.householdDebtPln ?? 0)}</span>
                <span>Limit pożyczki: {formatPLN(maxFamilyLimit)}</span>
              </div>
            </div>
          )}

          {/* Residence & Property Details */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <p className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <MapPin className="w-3.5 h-3.5 text-amber-500" />
              Adres i nieruchomość rodziców {zoneMeta ? `(${zoneMeta.label})` : ''}
            </p>
            {fp ? (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5 space-y-1">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {fp.residence.propertyTypeLabel} · {fp.residence.address}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  {fp.residence.district} · {fp.residence.areaSqm} m² · {fp.residence.roomsCount} pok. · Stan:{' '}
                  {fp.residence.conditionLabel} ({fp.residence.conditionPct}%)
                </p>
                <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  Wartość: {formatPLN(fp.residence.marketValuePln ?? fp.residence.valuePln ?? 0)}
                  {fp.residence.hasMortgage
                    ? ` · Hipoteka: ${formatPLN(fp.residence.mortgageRemainingPln)} (${formatPLN(fp.residence.monthlyMortgagePln)}/m)`
                    : ' · Własność bez hipoteki'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Twój status: {ah.livingStatus === 'parents' ? 'Mieszkasz z rodzicami' : ah.currentAddress}
                </p>
              </div>
            ) : (
              <p className="font-medium text-slate-900 dark:text-slate-100">{ah.currentAddress}</p>
            )}
          </div>

          {/* Parents' Businesses */}
          {fp && fp.businesses.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <p className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <Building2 className="w-3.5 h-3.5 text-emerald-500" />
                Firmy rodziców na mapie ({fp.businesses.length})
              </p>
              <div className="space-y-2">
                {fp.businesses.map((biz) => (
                  <div
                    key={biz.id}
                    className="rounded-lg border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {biz.icon} {biz.name}
                      </span>
                      <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                        +{formatPLN(biz.ownerMonthlyIncomePln ?? biz.ownerIncomeMonthlyPln ?? 0)}/m
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      {biz.industryLabel} · Właściciel: {biz.ownerName} · {biz.employeesCount} prac.
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Lokal na mapie: {biz.address} ({biz.district}) · Przychód: {formatPLN(biz.monthlyRevenuePln ?? biz.revenueMonthlyPln ?? 0)} · Koszty: {formatPLN(biz.monthlyCostsPln ?? biz.costsMonthlyPln ?? 0)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Parents' Vehicle Fleet */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Car className="w-3.5 h-3.5 text-sky-500" />
                Samochody rodziców ({parentsFleet.length})
              </p>
              <div className="flex items-center gap-1.5">
                <select
                  value={carLoanLender}
                  onChange={(e) => setCarLoanLender(e.target.value as 'Mama' | 'Tata' | 'Rodzice')}
                  className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-0.5 text-[11px]"
                >
                  <option value="Tata">Pytaj Tatę</option>
                  <option value="Mama">Pytaj Mamę</option>
                  <option value="Rodzice">Rodzice</option>
                </select>
                <select
                  value={carLoanDays}
                  onChange={(e) => setCarLoanDays(Number(e.target.value))}
                  className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-0.5 text-[11px]"
                >
                  <option value={1}>1 dzień</option>
                  <option value={2}>2 dni</option>
                  <option value={3}>3 dni</option>
                  <option value={5}>5 dni</option>
                </select>
              </div>
            </div>

            {keyHandoffCard && (
              <div className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 p-2.5 flex items-center justify-between gap-2 animate-pulse">
                <div className="flex items-center gap-2 min-w-0">
                  <KeyRound className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0 text-[11px]">
                    <p className="font-bold text-emerald-900 dark:text-emerald-200 truncate">
                      Przekazano kluczyki: {keyHandoffCard.carLabel} [{keyHandoffCard.plateNumber}]
                    </p>
                    <p className="text-emerald-700 dark:text-emerald-300 truncate">
                      Od: {keyHandoffCard.lender} · Zwrot do {keyHandoffCard.dueDate}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setKeyHandoffCard(null)}
                  className="text-xs font-bold px-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            )}

            {parentsFleet.length === 0 ? (
              <p className="font-medium text-slate-700 dark:text-slate-300">
                Rodzice nie posiadają obecnie samochodu w gospodarstwie domowym.
              </p>
            ) : (
              <div className="space-y-2.5">
                {parentsFleet.map((pv) => {
                  const vid = pv.vehicleId || `parents_veh_${pv.id}`;
                  const activeLoaner = (save.ownedCars || []).find(
                    (c) => (c.parentsVehicleId === vid || c.id === vid) && c.isFamilyLoaner
                  );
                  const isStolen = pv.vehicleStatus === 'skradziony' || activeLoaner?.vehicleStatus === 'skradziony';
                  const liveMileage = activeLoaner ? activeLoaner.mileageKm : pv.mileageKm ?? 0;
                  const liveFuel = activeLoaner ? activeLoaner.fuelPct ?? 100 : pv.fuelPct ?? 84;
                  const liveTech = activeLoaner ? activeLoaner.techPct ?? 100 : pv.techPct ?? 95;

                  return (
                    <div
                      key={vid}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0"
                            style={{ backgroundColor: pv.paintHex }}
                          />
                          <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {pv.brand} {pv.modelName} ({pv.year})
                          </span>
                        </div>
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold shrink-0 ${
                            isStolen
                              ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                              : activeLoaner
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}
                        >
                          {isStolen ? 'Skradziony' : activeLoaner ? 'Pożyczony' : 'W domu'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                        <span className="truncate">Silnik: {pv.engineSpec || pv.engineLabel || '—'} ({pv.powerHp ?? pv.hp ?? '—'} KM)</span>
                        <span className="truncate">Skrzynia: {pv.transmission || pv.gearbox || '—'}</span>
                        <span className="truncate">Napęd: {pv.drivetrain || pv.drive || '—'} · {pv.paintName}</span>
                        <span className="font-mono tabular-nums truncate">Przebieg: {Math.round(liveMileage).toLocaleString('pl-PL')} km</span>
                        <span className="font-mono tabular-nums">Paliwo: {Math.round(liveFuel)}%</span>
                        <span className="font-mono tabular-nums">Stan: {Math.round(liveTech)}%</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                          {pv.plateNumber} · ~{formatPLN(pv.estimatedValuePln)}
                        </span>
                        {isStolen ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-red-600 dark:text-red-400">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Zgłoś kradzież na Policji
                          </span>
                        ) : activeLoaner ? (
                          <button
                            type="button"
                            onClick={() => {
                              const res = returnFamilyCarEarly(save, activeLoaner.id);
                              setLoanNotice({ type: res.ok ? 'ok' : 'err', text: res.feedback });
                              if (res.ok) {
                                setKeyHandoffCard(null);
                                onUpdateSave(res.nextState);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer shrink-0"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            Zwróć kluczyki
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleBorrowVehicle(vid, carLoanLender)}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-500 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer shrink-0"
                          >
                            <Car className="h-3.5 w-3.5" />
                            Pożycz ({carLoanDays}d)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {save.parentCarPromise?.offered && (
            <div
              className={`rounded-lg border p-3.5 text-xs space-y-2 ${
                save.parentCarPromise.status === 'fulfilled'
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40'
                  : save.parentCarPromise.status === 'missed'
                    ? 'border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30'
                    : 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Obietnica auta za szkołę ({save.parentCarPromise.speaker})
                </span>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                  {save.parentCarPromise.status === 'fulfilled'
                    ? 'Spełniona'
                    : save.parentCarPromise.status === 'missed'
                      ? 'Niespełniona'
                      : 'Aktywna'}
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                „{save.parentCarPromise.speechText}”
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
                <span>
                  Średnia: {save.grades.toFixed(2)} / {save.parentCarPromise.requiredGrades.toFixed(2)}
                </span>
                <span>
                  Wiedza: {save.knowledge} / {save.parentCarPromise.requiredKnowledge}
                </span>
              </div>
              {save.parentCarPromise.deliveredCarLabel && (
                <p className="font-medium text-emerald-800 dark:text-emerald-300">
                  Przekazane auto: {save.parentCarPromise.deliveredCarLabel}
                </p>
              )}
            </div>
          )}
        </section>

        {/* Small Family Loan Request Form */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">Pożyczka od rodziny</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Bez odsetek, ale terminowa spłata buduje zaufanie. Spóźnienie obniża relacje i blokuje kolejne pożyczki.
            </p>
          </div>

          {loanNotice && (
            <div
              className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                loanNotice.type === 'ok'
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                  : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200'
              }`}
            >
              {loanNotice.text}
            </div>
          )}

          <form onSubmit={handleRequestLoan} className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-medium text-slate-700 dark:text-slate-300" htmlFor="famLoanRange">
                  Kwota pożyczki
                </label>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatPLN(loanAmount)}
                </span>
              </div>
              <input
                id="famLoanRange"
                type="range"
                min={20}
                max={sliderMax}
                step={sliderMax > 2000 ? 50 : 10}
                value={Math.min(loanAmount, sliderMax)}
                onChange={(e) => setLoanAmount(Number(e.target.value))}
                className="w-full accent-slate-900 dark:accent-emerald-500"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 dark:text-slate-500">
                <span>20 zł</span>
                <span>Twój limit: {formatPLN(maxFamilyLimit)}</span>
                <span>{formatPLN(sliderMax)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="lenderSelect">
                  Kogo pytasz
                </label>
                <select
                  id="lenderSelect"
                  value={lenderChoice}
                  onChange={(e) => setLenderChoice(e.target.value as 'Mama' | 'Tata' | 'Rodzice')}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-slate-900 dark:focus:border-slate-400 focus:outline-none"
                >
                  <option value="Rodzice">Rodzice</option>
                  <option value="Mama">Mama</option>
                  <option value="Tata">Tata</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="dueDaysSelect">
                  Termin zwrotu
                </label>
                <select
                  id="dueDaysSelect"
                  value={loanDays}
                  onChange={(e) => setLoanDays(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-slate-900 dark:focus:border-slate-400 focus:outline-none"
                >
                  <option value={14}>Za 14 dni</option>
                  <option value={30}>Za 30 dni</option>
                  <option value={60}>Za 60 dni</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="reasonSelect">
                Cel pożyczki
              </label>
              <select
                id="reasonSelect"
                value={loanReason}
                onChange={(e) => setLoanReason(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-slate-900 dark:focus:border-slate-400 focus:outline-none"
              >
                {LOAN_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2.5 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors cursor-pointer"
            >
              Poproś o pożyczkę ({formatPLN(loanAmount)})
            </button>
          </form>
        </section>

        {/* Active Family Loans */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Aktywne pożyczki rodzinne ({activeLoans.length})
          </h3>
          {activeLoans.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Nie masz obecnie żadnych niespłaconych pożyczek u rodziny.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeLoans.map((loan) => (
                <div key={loan.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {loan.lender} · {formatPLN(loan.remaining)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {loan.reason} · Termin: {formatShortDatePL(loan.dueDate)}
                      {loan.overdue ? ' · PRZETERMINOWANA' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRepay(loan.id)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Spłać
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Right Column: Local Messenger with Parents */}
      <section className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-[720px] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={ASSETS_IMAGES.parentsAvatar}
              alt="Rodzice"
              referrerPolicy="no-referrer"
              className="h-10 w-10 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Wiadomości rodzinne
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Rozmowy z rodzicami, pożyczki oraz prośby o samochód i kluczyki
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
            {(['Rodzice', 'Mama', 'Tata'] as const).map((target) => (
              <button
                key={target}
                type="button"
                onClick={() => setActiveParent(target)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  activeParent === target
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {target}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4 bg-slate-50/50 dark:bg-slate-950/60">
          {save.chatHistory.map((msg) => {
            const isPlayer = msg.role === 'player';
            return (
              <div key={msg.id} className={`flex flex-col ${isPlayer ? 'items-end' : 'items-start'}`}>
                <span className="text-[11px] text-slate-400 dark:text-slate-500 mb-1 px-1">
                  {msg.senderName} · {formatShortDatePL(msg.date)}
                </span>
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    isPlayer
                      ? 'bg-slate-900 dark:bg-emerald-600 text-white rounded-br-sm'
                      : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.offer && (
                  <div className="mt-2 max-w-[82%] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3.5 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {msg.offer.type === 'family_car_loan'
                          ? `Kluczyki do auta (${msg.offer.carLabel || 'Auto rodzinne'})`
                          : msg.offer.type === 'gift'
                            ? 'Propozycja wsparcia'
                            : 'Propozycja pożyczki'}
                      </span>
                      {msg.offer.type !== 'family_car_loan' && (
                        <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          +{formatPLN(msg.offer.amount)}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      {msg.offer.reason}
                      {msg.offer.type === 'family_car_loan'
                        ? ` · zwrot do ${msg.offer.dueDate}`
                        : msg.offer.type === 'loan'
                          ? ` · zwrot w ${msg.offer.dueDays} dni`
                          : ' · bez zwrotu'}
                    </p>
                    {msg.offer.accepted ? (
                      <p className="font-medium text-emerald-700 dark:text-emerald-400">
                        {msg.offer.type === 'family_car_loan'
                          ? 'Odebrano kluczyki i przypisano pojazd.'
                          : 'Zaakceptowano — przelew zaksięgowany na koncie.'}
                      </p>
                    ) : msg.offer.declined ? (
                      <p className="text-slate-500 dark:text-slate-400">Odrzucono propozycję.</p>
                    ) : (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleOfferDecision(msg.id, true)}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-3 py-1.5 font-medium text-white hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {msg.offer.type === 'family_car_loan' ? 'Odbierz kluczyki' : 'Przyjmij przelew'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOfferDecision(msg.id, false)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-600 px-3 py-1.5 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                        >
                          <X className="w-3.5 h-3.5" />
                          Dzięki, nie trzeba
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {chatError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 p-3 text-xs text-red-800 dark:text-red-200">
              <span>{chatError}</span>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendChatMessage(prompt)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendChatMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
              placeholder={`Napisz wiadomość do: ${activeParent}...`}
              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-slate-900 dark:focus:border-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!inputMsg.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2.5 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              Wyślij
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
