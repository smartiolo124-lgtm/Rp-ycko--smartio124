import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Car, Check, Send, X } from 'lucide-react';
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
  appendTransaction,
  borrowFamilyCar,
  getMaxFamilyLoanLimit,
  getTotalBankDebt,
  getTotalFamilyDebt,
  repayFamilyLoan,
  requestFamilyLoan,
  returnFamilyCarEarly,
} from '../game/engine';
import { getAdulthoodHousingState, LIVING_STATUS_LABELS } from '../game/adulthoodHousing';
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

export const ParentsView: React.FC<ParentsViewProps> = ({ save, onUpdateSave }) => {
  const [loanAmount, setLoanAmount] = useState(100);
  const [loanReason, setLoanReason] = useState(LOAN_REASONS[0]);
  const [loanDays, setLoanDays] = useState(30);
  const [lenderChoice, setLenderChoice] = useState<'Mama' | 'Tata' | 'Rodzice'>('Rodzice');
  const [loanNotice, setLoanNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Chat state
  const [activeParent, setActiveParent] = useState<'Rodzice' | 'Mama' | 'Tata'>('Rodzice');
  const [inputMsg, setInputMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const chatInFlightRef = useRef(false);
  const lastChatKeyRef = useRef<string | null>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [save.chatHistory.length, sending]);

  const activeLoans = save.familyLoans.filter((l) => !l.repaid);
  const overdueCount = activeLoans.filter((l) => l.overdue).length;
  const totalFamilyDebt = getTotalFamilyDebt(save);
  const maxFamilyLimit = getMaxFamilyLoanLimit(save);
  const sliderMax = Math.max(500, Math.min(35000, maxFamilyLimit));
  const eduOpt = getEducationOption(save.startPreferences?.education);
  const famOpt = getFamilyRelationOption(save.startPreferences?.familyRelation);
  const wealthOpt = getParentsWealthOption(save.startPreferences?.parentsWealth);
  const friendsOpt = getFriendsRelationOption(save.startPreferences?.friendsRelation);
  const ah = getAdulthoodHousingState(save);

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

  const sendChatMessage = async (textOverride?: string) => {
    const text = (textOverride ?? inputMsg).trim();
    if (!text || sending || chatInFlightRef.current) return;

    const dedupeKey = `${activeParent}|${save.currentDate}|${text.toLowerCase()}`;
    if (lastChatKeyRef.current === dedupeKey) {
      setChatError('Wysłano już przed chwilą tę samą wiadomość.');
      return;
    }

    chatInFlightRef.current = true;
    lastChatKeyRef.current = dedupeKey;
    setChatError(null);
    setInputMsg('');

    const playerMsg: ChatMessage = {
      id: `msg_${Date.now()}_p`,
      role: 'player',
      senderName: save.playerName,
      text,
      date: save.currentDate,
    };

    const withPlayerMsg: SaveGame = {
      ...save,
      chatHistory: [...save.chatHistory, playerMsg].slice(-60),
    };
    onUpdateSave(withPlayerMsg);
    setSending(true);

    try {
      const age = getExactAge(save.birthDate, save.currentDate);
      const activeJob = JOBS_CATALOG.find((j) => j.id === save.currentJobId);
      const response = await fetch('/api/parents-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: save.chatHistory.slice(-14),
          context: {
            playerName: save.playerName,
            ageYears: age.years,
            ageMonths: age.months,
            currentDate: save.currentDate,
            balance: save.balance,
            familyDebt: totalFamilyDebt,
            overdueFamilyLoans: overdueCount,
            bankDebt: getTotalBankDebt(save),
            overdueBankLoans: save.bankLoans.filter((l) => l.status === 'overdue' || l.status === 'collection').length,
            trust: save.trust,
            grades: save.grades,
            inSchool: save.inSchool,
            schoolYear: save.schoolYear,
            knowledge: save.knowledge,
            stress: save.stress,
            energy: save.energy,
            jobTitle: activeJob ? activeJob.title : null,
            housing: `${save.housing} (${LIVING_STATUS_LABELS[ah.livingStatus]}, ${ah.currentAddress})`,
            allowance: 0,
            savingsBalance: save.savingsBalance,
            ownedCars: save.ownedCars.map((c) => `${c.config.brand} ${c.config.modelName} (${c.year})`),
            casinoNetProfit: save.casinoWon - save.casinoWagered,
            recentTransactions: save.transactions.slice(0, 6).map((t) => ({
              date: t.date,
              title: t.title,
              amount: t.amount,
              category: t.category,
            })),
            recentEvents: save.events.slice(0, 5).map((e) => `${e.date}: ${e.title}`),
            activeParent,
            educationLabel: eduOpt.label,
            familyRelationLabel: famOpt.label,
            parentsWealthLabel: wealthOpt.label,
            friendsRelationLabel: friendsOpt.label,
            maxFamilyLoan: maxFamilyLimit,
            parentsVehicleLabel: save.parentsVehicle?.hasCar
              ? `${save.parentsVehicle.label} (${save.parentsVehicle.paintName})`
              : 'Brak samochodu w domu',
            secondarySchoolProgramName: save.secondarySchoolProgramName || null,
            secondarySchoolTrack: save.secondarySchoolTrack || null,
            schoolEnrollmentPending: Boolean(save.schoolEnrollmentPending),
            parentCarPromise: save.parentCarPromise?.offered
              ? {
                  status: save.parentCarPromise.status,
                  speaker: save.parentCarPromise.speaker,
                  promisedTierLabel: save.parentCarPromise.promisedTierLabel,
                  requiredGrades: save.parentCarPromise.requiredGrades,
                  requiredKnowledge: save.parentCarPromise.requiredKnowledge,
                }
              : null,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || `Błąd serwera (${response.status})`);
      }

      const replies: string[] = Array.isArray(data.messages) ? data.messages : [];
      const senderName: string = data.sender || 'Mama';
      const trustDelta: number = Number(data.trustDelta) || 0;
      const offer: ParentMoneyOffer | undefined = data.offer || undefined;

      const newMessages: ChatMessage[] = replies.map((replyText, idx) => ({
        id: `msg_${Date.now()}_r_${idx}`,
        role: 'parent',
        senderName,
        text: replyText,
        date: save.currentDate,
        offer: idx === replies.length - 1 ? offer : undefined,
      }));

      const nextTrust = Math.max(0, Math.min(100, withPlayerMsg.trust + trustDelta));
      onUpdateSave({
        ...withPlayerMsg,
        trust: nextTrust,
        chatHistory: [...withPlayerMsg.chatHistory, ...newMessages].slice(-60),
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Błąd połączenia z AI.';
      setChatError(errMsg);
      lastChatKeyRef.current = null;
    } finally {
      chatInFlightRef.current = false;
      setSending(false);
    }
  };

  const handleOfferDecision = (msgId: string, accept: boolean) => {
    const targetMsg = save.chatHistory.find((m) => m.id === msgId);
    if (!targetMsg?.offer || targetMsg.offer.accepted || targetMsg.offer.declined) return;

    const offer = targetMsg.offer;
    let next: SaveGame = {
      ...save,
      chatHistory: save.chatHistory.map((m) =>
        m.id === msgId && m.offer
          ? { ...m, offer: { ...m.offer, accepted: accept, declined: !accept } }
          : m
      ),
    };

    if (accept) {
      if (offer.type === 'gift') {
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
          targetMsg.senderName === 'Tata' ? 'Tata' : 'Mama'
        );
        if (res.approved) {
          next = res.nextState;
          setLoanNotice({ type: 'ok', text: res.feedback });
        } else {
          setLoanNotice({ type: 'err', text: res.feedback });
        }
      }
    }

    onUpdateSave(next);
  };

  const quickPrompts = [
    'Hej, jak tam w domu? Miałem dziś intensywny dzień',
    'Mogę pożyczyć 100 zł na kurs? Oddam w przyszłym miesiącu',
    'Chciałem pogadać o moich finansach i planach',
    'Trochę się stresuję szkołą i ocenami...',
  ];

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
      {/* Left Column: Family Loans & Trust */}
      <div className="xl:col-span-5 space-y-6">
        {/* Relationship Overview */}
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
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">Mama i Tata</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Relacje: <span className="text-slate-800 dark:text-slate-200 font-medium">{famOpt.shortLabel}</span> · Status: <span className="text-slate-800 dark:text-slate-200 font-medium">{wealthOpt.shortLabel}</span> · Limit: <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{formatPLN(maxFamilyLimit)}</span>
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">Zaufanie rodziców</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">{save.trust} / 100</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all ${save.trust < 35 ? 'bg-red-600' : 'bg-emerald-600'}`}
                style={{ width: `${save.trust}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div>
              <p className="text-slate-500 dark:text-slate-400">Limit pożyczki rodzinnej</p>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatPLN(maxFamilyLimit)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Dług wobec rodziny</p>
              <p className={`mt-0.5 font-mono font-semibold tabular-nums ${totalFamilyDebt > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-100'}`}>
                {formatPLN(totalFamilyDebt)}
              </p>
            </div>
            <div className="col-span-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-slate-500 dark:text-slate-400">Adres zamieszkania</p>
              <p className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                {ah.currentAddress} · {ah.livingStatus === 'parents' ? 'Mieszkacie razem (ul. Słoneczna 12)' : 'Dom Rodziców: ul. Słoneczna 12'}
              </p>
            </div>
            <div className="col-span-2 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-slate-500 dark:text-slate-400">Pojazd rodziców</p>
                {save.parentsVehicle?.hasCar && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                      (save.ownedCars || []).some((c) => c.isFamilyLoaner)
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}
                  >
                    {(save.ownedCars || []).some((c) => c.isFamilyLoaner) ? 'Pożyczony przez Ciebie' : 'W garażu rodziców'}
                  </span>
                )}
              </div>
              {save.parentsVehicle?.hasCar ? (
                (() => {
                  const pv = save.parentsVehicle;
                  const activeLoaner = (save.ownedCars || []).find((c) => c.isFamilyLoaner);
                  const liveMileage = activeLoaner ? activeLoaner.mileageKm : (pv.mileageKm ?? 0);
                  const liveFuel = activeLoaner ? (activeLoaner.fuelPct ?? 100) : (pv.fuelPct ?? 84);
                  const liveTech = activeLoaner ? (activeLoaner.techPct ?? 100) : (pv.techPct ?? 95);
                  return (
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0"
                            style={{ backgroundColor: pv.paintHex }}
                          />
                          <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {pv.label}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                          ~{formatPLN(pv.estimatedValuePln)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                        <span className="truncate">Silnik: {pv.engineLabel || '—'} ({pv.hp ?? '—'} KM)</span>
                        <span className="truncate">Skrzynia: {pv.gearbox || '—'}</span>
                        <span className="truncate">Napęd: {pv.drive || '—'} · {pv.paintName}</span>
                        <span className="font-mono tabular-nums truncate">Przebieg: {Math.round(liveMileage).toLocaleString('pl-PL')} km</span>
                        <span className="font-mono tabular-nums">Paliwo: {Math.round(liveFuel)}%</span>
                        <span className="font-mono tabular-nums">Stan tech.: {Math.round(liveTech)}%</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                          {pv.plateNumber ? `Tablice: ${pv.plateNumber}` : `ID: ${pv.vehicleId || pv.id}`}
                        </span>
                        {activeLoaner ? (
                          <button
                            type="button"
                            onClick={() => {
                              const res = returnFamilyCarEarly(save);
                              setLoanNotice({ type: res.ok ? 'ok' : 'err', text: res.feedback });
                              if (res.ok) onUpdateSave(res.nextState);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer shrink-0"
                          >
                            <Car className="h-3.5 w-3.5" />
                            Zwróć auto
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const res = borrowFamilyCar(save, 'Rodzice');
                              setLoanNotice({ type: res.ok ? 'ok' : 'err', text: res.feedback });
                              if (res.ok) onUpdateSave(res.nextState);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-500 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer shrink-0"
                          >
                            <Car className="h-3.5 w-3.5" />
                            Pożycz samochód
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()
              ) : (
                <p className="mt-0.5 font-medium text-slate-700 dark:text-slate-300">
                  Rodzice nie posiadają obecnie samochodu, który można pożyczyć.
                </p>
              )}
              {save.parentsVehicle?.note && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {save.parentsVehicle.note}
                </p>
              )}
            </div>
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
                <label className="font-medium text-slate-700 dark:text-slate-300" htmlFor="famLoanRange">Kwota pożyczki</label>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">{formatPLN(loanAmount)}</span>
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
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="lenderSelect">Kogo pytasz</label>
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
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="dueDaysSelect">Termin zwrotu</label>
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
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="reasonSelect">Cel pożyczki</label>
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

      {/* Right Column: Messenger-style AI Chat with Parents */}
      <section className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-[680px] overflow-hidden">
        {/* Chat Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={ASSETS_IMAGES.parentsAvatar}
              alt="Rodzice"
              referrerPolicy="no-referrer"
              className="h-10 w-10 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Czat rodzinny (AI)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Rodzice znają Twój wiek, oceny, długi, auta i ostatnie wydatki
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

        {/* Messages Stream */}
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

                {/* Optional interactive transfer offer from AI parent */}
                {msg.offer && (
                  <div className="mt-2 max-w-[82%] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3.5 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {msg.offer.type === 'gift' ? 'Propozycja wsparcia' : 'Propozycja pożyczki'} od: {msg.senderName}
                      </span>
                      <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        +{formatPLN(msg.offer.amount)}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      {msg.offer.reason}
                      {msg.offer.type === 'loan' ? ` · zwrot w ${msg.offer.dueDays} dni` : ' · bez zwrotu'}
                    </p>
                    {msg.offer.accepted ? (
                      <p className="font-medium text-emerald-700 dark:text-emerald-400">Zaakceptowano — przelew zaksięgowany na koncie.</p>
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
                          Przyjmij przelew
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

          {sending && (
            <div className="flex items-start">
              <div className="rounded-2xl rounded-bl-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs text-slate-500 dark:text-slate-400">
                {activeParent === 'Tata' ? 'Tata pisze...' : activeParent === 'Mama' ? 'Mama pisze...' : 'Rodzice piszą...'}
              </div>
            </div>
          )}

          {chatError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 p-3 text-xs text-red-800 dark:text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{chatError}</span>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Quick prompts + Input bar */}
        <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={sending}
                onClick={() => sendChatMessage(prompt)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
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
              disabled={sending}
              onChange={(e) => setInputMsg(e.target.value)}
              placeholder={`Napisz wiadomość do: ${activeParent}...`}
              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-slate-900 dark:focus:border-slate-400 focus:outline-none disabled:bg-slate-50 dark:disabled:bg-slate-900"
            />
            <button
              type="submit"
              disabled={sending || !inputMsg.trim()}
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
