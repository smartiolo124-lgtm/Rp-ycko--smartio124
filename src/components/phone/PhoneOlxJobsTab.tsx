import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquare,
  Search,
  Send,
  ShieldAlert,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  formatJobScheduleHours,
  formatPLN,
  getExactAge,
  JOBS_CATALOG,
} from '../../game/catalog';
import {
  calculateJobPayroll,
  getDuiMediaJobPenalty,
  hasCriminalConviction,
  hireForJob,
  isPlayerInPrison,
  quitCurrentJob,
} from '../../game/engine';
import {
  acceptInPostJob,
  acceptZabkaJobOffer,
  getInteractiveJobsState,
  quitInPostJob,
  quitZabkaJob,
  ZABKA_REGULAR_SHIFT_PAY_PLN,
  ZABKA_TRIAL_SHIFT_PAY_PLN,
  ZABKA_TRIAL_SHIFTS_REQUIRED,
} from '../../game/interactiveJobs';
import type { JobOffer, SaveGame } from '../../game/types';
import { PhoneOlxChauffeurSection } from './PhoneOlxChauffeurSection';

interface PhoneOlxJobsTabProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
}

type OlxJobKind = 'etat' | 'dorywcza' | 'map';
type JobFilterType = 'all' | 'etat' | 'dorywcza' | 'map' | 'eligible' | 'chauffeur';

interface InterviewOption {
  id: string;
  label: string;
  passes: boolean;
  employerReply: string;
}

interface InterviewPrompt {
  recruiterName: string;
  question: string;
  options: InterviewOption[];
}

interface UnifiedOlxJob {
  id: string;
  kind: OlxJobKind;
  title: string;
  employer: string;
  city: string;
  payLabel: string;
  paySubLabel: string;
  sortSalary: number;
  scheduleLabel: string;
  contractLabel: string;
  payoutChannel: string;
  description: string;
  minAge: number;
  minKnowledge: number;
  minCreditScore?: number;
  requiresCleanKrk: boolean;
  catalogJob?: JobOffer;
  mapJobType?: 'zabka' | 'inpost';
  interview: InterviewPrompt;
}

const JOB_CITY_MAP: Record<string, string> = {
  flyers: 'Metropolia Centralna',
  car_wash: 'Metropolia Centralna',
  cafe_helper: 'Stare Miasto',
  tutor: 'Zdalnie / Centrum',
  warehouse_casual: 'Żerań-Logistyk',
  construction_helper: 'Nowe Miasto',
  freelance_media: 'Zdalnie (Online)',
  shop_clerk: 'Centrum Handlowe',
  company_driver: 'Żerań-Logistyk',
  logistics: 'Strefa Cargo',
  customer_ops: 'Dzielnica Biurowa',
  financial_analyst: 'Centrum Finansowe',
  software_dev: 'Park Technologiczny / Hybrydowo',
  investment_director: 'Centrum Finansowe',
  map_zabka: 'Żabka Centrum (na mapie)',
  map_inpost: 'Sortownia InPost (na mapie)',
};

function buildInterviewPrompt(jobId: string, kind: OlxJobKind, employer: string): InterviewPrompt {
  if (jobId === 'map_zabka') {
    return {
      recruiterName: 'Kierownik Żabki',
      question:
        'Cześć! Dziękujemy za zgłoszenie na OLX. Jak poradzisz sobie, gdy w sklepie ustawi się kolejka po hot-dogi i paczki jednocześnie?',
      options: [
        {
          id: 'calm',
          label: 'Spokojnie obsługuję po kolei, skanuję sprawnie i dbam o uśmiech.',
          passes: true,
          employerReply: 'Super podejście! Dokładnie takiej osoby szukamy za ladę.',
        },
        {
          id: 'fast',
          label: 'Szybko ogarniam kasę i od razu informuję klientów o czasie oczekiwania.',
          passes: true,
          employerReply: 'Świetna komunikacja — zapraszamy na pierwszą zmianę!',
        },
        {
          id: 'rude',
          label: 'Jak jest kolejka to robię przerwę na telefon, niech poczekają.',
          passes: false,
          employerReply: 'Niestety, przy takim podejściu nie możemy Cię przyjąć do sklepu.',
        },
      ],
    };
  }

  if (jobId === 'map_inpost') {
    return {
      recruiterName: 'Koordynator InPost',
      question:
        'Hej! Dzięki za wiadomość z OLX. Zależy nam na terminowym dowozie paczek do Paczkomatów. Jesteś gotowy ruszyć w trasę?',
      options: [
        {
          id: 'ready',
          label: 'Tak! Znam topografię miasta i dowiozę każdą paczkę na czas.',
          passes: true,
          employerReply: 'Brzmi świetnie — taśma już na Ciebie czeka w sortowni!',
        },
        {
          id: 'flex',
          label: 'Jestem dyspozycyjny i mogę odbierać kolejne zlecenia z taśmy od razu.',
          passes: true,
          employerReply: 'Super, aktywuję Twój dostęp kurierski od zaraz.',
        },
        {
          id: 'lazy',
          label: 'Zobaczymy, jak mi się nie będzie chciało to zostawię paczki w bagażniku.',
          passes: false,
          employerReply: 'Paczki muszą trafić do klientów — spróbuj ponownie, jak będziesz gotowy.',
        },
      ],
    };
  }

  if (kind === 'dorywcza') {
    return {
      recruiterName: `Rekruter · ${employer}`,
      question:
        'Dzień dobry! Otrzymaliśmy Twoje zgłoszenie z OLX. Kiedy możesz zacząć i jak podchodzisz do punktualności na zmianach?',
      options: [
        {
          id: 'punctual',
          label: 'Mogę zacząć od najbliższej zmiany, zawsze przychodzę przed czasem.',
          passes: true,
          employerReply: 'Konkretna odpowiedź! Wpisujemy Cię w grafik i witamy w ekipie.',
        },
        {
          id: 'reliable',
          label: 'Jestem słowny i zależy mi na rzetelnie wykonanej robocie.',
          passes: true,
          employerReply: 'Takich ludzi potrzebujemy — możesz zaczynać!',
        },
        {
          id: 'flaky',
          label: 'Będę wpadać tylko wtedy, jak akurat wyśpię się po imprezie.',
          passes: false,
          employerReply: 'Potrzebujemy kogoś, na kim można polegać. Zgłoś się, gdy zmienisz podejście.',
        },
      ],
    };
  }

  return {
    recruiterName: `Dział HR · ${employer}`,
    question:
      'Dzień dobry! Dziękujemy za aplikację przez OLX. Dlaczego chcesz dołączyć do naszego zespołu na pełny etat?',
    options: [
      {
        id: 'growth',
        label: 'Szukam stabilnej pracy, chcę rozwijać kompetencje i sumiennie realizować cele.',
        passes: true,
        employerReply: 'Świetna motywacja i wysokie dopasowanie — z przyjemnością składamy ofertę!',
      },
      {
        id: 'team',
        label: 'Cenię profesjonalizm, dobrze pracuję w zespole i jestem gotów na pełne zaangażowanie.',
        passes: true,
        employerReply: 'Bardzo dobre wrażenie na rozmowie — witamy na pokładzie!',
      },
      {
        id: 'skip',
        label: 'W sumie tylko po to, żeby pobierać pensję i robić absolutne minimum.',
        passes: false,
        employerReply: 'Dziękujemy za szczerość, ale na tym etacie szukamy większego zaangażowania.',
      },
    ],
  };
}

export const PhoneOlxJobsTab: React.FC<PhoneOlxJobsTabProps> = ({ save, onUpdateSave }) => {
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<JobFilterType>('all');
  const [sortBy, setSortBy] = useState<'pay_desc' | 'req_asc'>('pay_desc');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [stage, setStage] = useState<'details' | 'interview' | 'result'>('details');
  const [interviewOutcome, setInterviewOutcome] = useState<{
    ok: boolean;
    chosenLabel: string;
    reply: string;
    systemMessage: string;
  } | null>(null);
  const [confirmQuitTarget, setConfirmQuitTarget] = useState<'main' | 'zabka' | 'inpost' | null>(null);
  const [bannerNotice, setBannerNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const ageYears = getExactAge(save.birthDate, save.currentDate).years;
  const inPrison = isPlayerInPrison(save);
  const convicted = hasCriminalConviction(save);
  const mediaPenalty = getDuiMediaJobPenalty(save);
  const interactiveJobs = getInteractiveJobsState(save);

  const allOffers: UnifiedOlxJob[] = useMemo(() => {
    const catalogItems: UnifiedOlxJob[] = JOBS_CATALOG.map((job) => {
      const payroll = calculateJobPayroll(save, job);
      const isEtat = job.category === 'etat';
      return {
        id: job.id,
        kind: job.category,
        title: job.title,
        employer: job.employer,
        city: JOB_CITY_MAP[job.id] || 'Metropolia Centralna',
        payLabel: `${formatPLN(payroll.netPay)} netto / mies.`,
        paySubLabel: `${formatPLN(job.grossMonthly)} brutto`,
        sortSalary: payroll.netPay,
        scheduleLabel: `${job.workDaysLabel} · ${formatJobScheduleHours(job)} (${job.shiftHours}h)`,
        contractLabel: isEtat ? 'Umowa o pracę (Etat)' : 'Praca dorywcza / Zlecenie',
        payoutChannel: isEtat ? 'Przelew na konto' : 'Gotówka do ręki',
        description: job.description,
        minAge: job.minAge,
        minKnowledge: job.minKnowledge,
        minCreditScore: job.minCreditScore,
        requiresCleanKrk: isEtat,
        catalogJob: job,
        interview: buildInterviewPrompt(job.id, job.category, job.employer),
      };
    });

    const zabkaOffer: UnifiedOlxJob = {
      id: 'map_zabka',
      kind: 'map',
      title: 'Kasjer / Sprzedawca — Żabka',
      employer: 'Żabka Centrum (praca na mapie)',
      city: JOB_CITY_MAP.map_zabka,
      payLabel: `${ZABKA_TRIAL_SHIFT_PAY_PLN}–${ZABKA_REGULAR_SHIFT_PAY_PLN} zł / zmiana`,
      paySubLabel: `Próba ${ZABKA_TRIAL_SHIFTS_REQUIRED} zmian`,
      sortSalary: ZABKA_REGULAR_SHIFT_PAY_PLN * 20,
      scheduleLabel: 'Elastyczne zmiany · wejście w sklepie na mapie',
      contractLabel: 'Praca interaktywna na mapie',
      payoutChannel: 'Wypłata od razu po zmianie',
      description:
        'Obsługa klientów, kasy i szybkich przekąsek bezpośrednio w sklepie Żabka na mapie. Możesz pracować dodatkowo obok etatu.',
      minAge: 16,
      minKnowledge: 0,
      requiresCleanKrk: false,
      mapJobType: 'zabka',
      interview: buildInterviewPrompt('map_zabka', 'map', 'Żabka Centrum'),
    };

    const inpostOffer: UnifiedOlxJob = {
      id: 'map_inpost',
      kind: 'map',
      title: 'Kurier Paczkomatów — InPost',
      employer: 'InPost Sortownia (praca na mapie)',
      city: JOB_CITY_MAP.map_inpost,
      payLabel: '5–8 zł / paczkę',
      paySubLabel: 'Własne tempo i trasy',
      sortSalary: 4200,
      scheduleLabel: 'Dowolne godziny · odbiór paczek w sortowni',
      contractLabel: 'Zlecenie terenowe na mapie',
      payoutChannel: 'Przelew lub gotówka po trasie',
      description:
        'Odbierasz wybrane paczki z taśmy w sortowni i rozwozisz do punktów na mapie. Brak wymogu zaświadczenia o niekaralności.',
      minAge: 16,
      minKnowledge: 0,
      requiresCleanKrk: false,
      mapJobType: 'inpost',
      interview: buildInterviewPrompt('map_inpost', 'map', 'InPost Sortownia'),
    };

    return [...catalogItems, zabkaOffer, inpostOffer];
  }, [save]);

  const checkEligibility = (offer: UnifiedOlxJob): { eligible: boolean; reasons: string[] } => {
    const reasons: string[] = [];
    if (inPrison) {
      reasons.push('Zatrudnienie zablokowane podczas odbywania kary więzienia.');
    }
    if (ageYears < offer.minAge) {
      reasons.push(`Wymagany wiek: min. ${offer.minAge} lat (masz ${ageYears}).`);
    }
    const effectiveMinKnowledge =
      offer.kind === 'etat' && mediaPenalty.hasScandal
        ? Math.min(100, offer.minKnowledge + mediaPenalty.extraKnowledgeRequired)
        : offer.minKnowledge;
    if (save.knowledge < effectiveMinKnowledge) {
      reasons.push(`Wymagana Wiedza: min. ${effectiveMinKnowledge} pkt (masz ${Math.round(save.knowledge)}).`);
    }
    if (offer.minCreditScore && save.creditScore < offer.minCreditScore) {
      reasons.push(`Wymagany scoring BIK: min. ${offer.minCreditScore} pkt (masz ${save.creditScore}).`);
    }
    if (offer.requiresCleanKrk && convicted) {
      reasons.push('Wymagana czysta kartoteka KRK (brak wyroków na etacie).');
    }
    if (
      offer.kind === 'etat' &&
      offer.catalogJob &&
      mediaPenalty.hasScandal &&
      offer.catalogJob.grossMonthly >= mediaPenalty.blockedGrossThreshold
    ) {
      reasons.push('Blokada reputacji w mediach dla wysokopłatnych etatów.');
    }
    return { eligible: reasons.length === 0, reasons };
  };

  const isOfferActive = (offer: UnifiedOlxJob): boolean => {
    if (offer.mapJobType === 'zabka') return interactiveJobs.zabka.employed;
    if (offer.mapJobType === 'inpost') return interactiveJobs.inpost.employed;
    return save.currentJobId === offer.id;
  };

  const filteredOffers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allOffers.filter((offer) => {
      if (filterType === 'etat' && offer.kind !== 'etat') return false;
      if (filterType === 'dorywcza' && offer.kind !== 'dorywcza') return false;
      if (filterType === 'map' && offer.kind !== 'map') return false;
      if (filterType === 'eligible' && !checkEligibility(offer).eligible) return false;
      if (!q) return true;
      return `${offer.title} ${offer.employer} ${offer.city} ${offer.contractLabel} ${offer.description}`
        .toLowerCase()
        .includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'req_asc') {
        if (a.minAge !== b.minAge) return a.minAge - b.minAge;
        return a.minKnowledge - b.minKnowledge;
      }
      return b.sortSalary - a.sortSalary;
    });
  }, [allOffers, filterType, query, sortBy, ageYears, save.knowledge, save.creditScore, convicted, inPrison]);

  const selectedOffer = useMemo(
    () => (selectedJobId ? allOffers.find((o) => o.id === selectedJobId) ?? null : null),
    [allOffers, selectedJobId]
  );

  const activeMainJob = useMemo(
    () => (save.currentJobId ? JOBS_CATALOG.find((j) => j.id === save.currentJobId) ?? null : null),
    [save.currentJobId]
  );

  const openOffer = (jobId: string) => {
    setSelectedJobId(jobId);
    setStage('details');
    setInterviewOutcome(null);
  };

  const handleSelectInterviewAnswer = (offer: UnifiedOlxJob, option: InterviewOption) => {
    if (!option.passes) {
      setInterviewOutcome({
        ok: false,
        chosenLabel: option.label,
        reply: option.employerReply,
        systemMessage: 'Aplikacja odrzucona na etapie rozmowy. Możesz spróbować ponownie z lepszą odpowiedzią.',
      });
      setStage('result');
      return;
    }

    // Execute real game hiring logic
    if (offer.mapJobType === 'zabka') {
      if (inPrison) {
        setInterviewOutcome({
          ok: false,
          chosenLabel: option.label,
          reply: 'Niestety, nie możemy zatrudnić Cię w trakcie odbywania wyroku.',
          systemMessage: 'Zatrudnienie jest zablokowane do wyjścia z więzienia.',
        });
        setStage('result');
        return;
      }
      if (ageYears < offer.minAge) {
        setInterviewOutcome({
          ok: false,
          chosenLabel: option.label,
          reply: `Musisz mieć ukończone co najmniej ${offer.minAge} lat.`,
          systemMessage: `Brak wymaganego wieku (${offer.minAge} lat).`,
        });
        setStage('result');
        return;
      }
      const res = acceptZabkaJobOffer(save, 'zabka_centrum', 'Żabka Centrum');
      onUpdateSave(res.nextState);
      setInterviewOutcome({
        ok: true,
        chosenLabel: option.label,
        reply: option.employerReply,
        systemMessage: res.message,
      });
      setStage('result');
      return;
    }

    if (offer.mapJobType === 'inpost') {
      if (inPrison) {
        setInterviewOutcome({
          ok: false,
          chosenLabel: option.label,
          reply: 'Zgłoś się po wyjściu na wolność — wtedy od razu ruszasz w trasę!',
          systemMessage: 'Zatrudnienie jest zablokowane w więzieniu.',
        });
        setStage('result');
        return;
      }
      if (ageYears < offer.minAge) {
        setInterviewOutcome({
          ok: false,
          chosenLabel: option.label,
          reply: `Do rozwożenia paczek wymagamy ukończonych ${offer.minAge} lat.`,
          systemMessage: `Brak wymaganego wieku (${offer.minAge} lat).`,
        });
        setStage('result');
        return;
      }
      const res = acceptInPostJob(save);
      onUpdateSave(res.nextState);
      setInterviewOutcome({
        ok: true,
        chosenLabel: option.label,
        reply: option.employerReply,
        systemMessage: res.message,
      });
      setStage('result');
      return;
    }

    const res = hireForJob(save, offer.id);
    if (res.error) {
      setInterviewOutcome({
        ok: false,
        chosenLabel: option.label,
        reply: 'Rozmowa poszła dobrze, ale system kadrowy wykrył niespełniony wymóg formalny.',
        systemMessage: res.error,
      });
      setStage('result');
      return;
    }

    onUpdateSave(res.nextState);
    setInterviewOutcome({
      ok: true,
      chosenLabel: option.label,
      reply: option.employerReply,
      systemMessage: res.message || `Zatrudniono na stanowisku „${offer.title}”.`,
    });
    setStage('result');
  };

  const handleConfirmQuit = (target: 'main' | 'zabka' | 'inpost') => {
    if (target === 'main') {
      const res = quitCurrentJob(save);
      onUpdateSave(res.nextState);
      setBannerNotice({ ok: true, text: res.message });
    } else if (target === 'zabka') {
      const res = quitZabkaJob(save);
      onUpdateSave(res.nextState);
      setBannerNotice({ ok: true, text: res.message });
    } else {
      const res = quitInPostJob(save);
      onUpdateSave(res.nextState);
      setBannerNotice({ ok: true, text: res.message });
    }
    setConfirmQuitTarget(null);
  };

  // =========================================================================
  // JOB OFFER DETAILS & MINI-INTERVIEW VIEW
  // =========================================================================
  if (selectedOffer) {
    const elig = checkEligibility(selectedOffer);
    const activeHere = isOfferActive(selectedOffer);
    const willReplaceMainJob =
      selectedOffer.kind !== 'map' && Boolean(activeMainJob) && activeMainJob?.id !== selectedOffer.id;

    return (
      <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {/* Top Detail Header */}
        <div className="px-3 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSelectedJobId(null);
              setStage('details');
              setInterviewOutcome(null);
            }}
            className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:opacity-80 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Wróć do ofert
          </button>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
            OLX Praca
          </span>
        </div>

        {/* Scrollable Detail Content */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3 pb-20">
          {/* Primary Job Card */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-2.5">
            <div className="space-y-1">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                <span>{selectedOffer.contractLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-0.5">
                  <MapPin className="w-3 h-3 shrink-0" />
                  {selectedOffer.city}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                {selectedOffer.title}
              </h3>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {selectedOffer.employer}
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-baseline justify-between gap-2">
              <span className="font-mono tabular-nums text-base font-extrabold text-teal-700 dark:text-teal-400">
                {selectedOffer.payLabel}
              </span>
              <span className="font-mono tabular-nums text-[10px] text-slate-500 dark:text-slate-400">
                {selectedOffer.paySubLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1.5 pt-1 text-[11px] text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{selectedOffer.scheduleLabel}</span>
              </div>
              <div className="flex items-center gap-2">
                <Wallet className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{selectedOffer.payoutChannel}</span>
              </div>
            </div>
          </div>

          {stage === 'details' && (
            <>
              {/* Description */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-1.5">
                <p className="text-xs font-bold text-slate-900 dark:text-white">Opis stanowiska</p>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {selectedOffer.description}
                </p>
              </div>

              {/* Requirements Checklist */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-2">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Wymagania i Twoje kwalifikacje
                </p>
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 dark:text-slate-300">Minimalny wiek</span>
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        ageYears >= selectedOffer.minAge
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {selectedOffer.minAge} lat {ageYears >= selectedOffer.minAge ? '✓' : `(masz ${ageYears})`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 dark:text-slate-300">Poziom Wiedzy</span>
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        save.knowledge >= selectedOffer.minKnowledge
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {selectedOffer.minKnowledge} pkt{' '}
                      {save.knowledge >= selectedOffer.minKnowledge
                        ? '✓'
                        : `(masz ${Math.round(save.knowledge)})`}
                    </span>
                  </div>
                  {selectedOffer.minCreditScore && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-600 dark:text-slate-300">Scoring BIK</span>
                      <span
                        className={`font-mono tabular-nums font-semibold ${
                          save.creditScore >= selectedOffer.minCreditScore
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {selectedOffer.minCreditScore} pkt{' '}
                        {save.creditScore >= selectedOffer.minCreditScore
                          ? '✓'
                          : `(masz ${save.creditScore})`}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 dark:text-slate-300">Zaświadczenie KRK</span>
                    <span
                      className={`font-semibold ${
                        !selectedOffer.requiresCleanKrk || !convicted
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {!selectedOffer.requiresCleanKrk
                        ? 'Niewymagane ✓'
                        : !convicted
                          ? 'Czysta kartoteka ✓'
                          : 'Wymagana niekaralność ✕'}
                    </span>
                  </div>
                </div>

                {!elig.eligible && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                    {elig.reasons.map((r, i) => (
                      <p
                        key={i}
                        className="text-[11px] text-rose-600 dark:text-rose-400 flex items-start gap-1.5"
                      >
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {willReplaceMainJob && elig.eligible && !activeHere && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 p-2.5 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Przyjęcie tej oferty zastąpi Twoją obecną pracę: <strong>{activeMainJob?.title}</strong>.
                  </span>
                </div>
              )}
            </>
          )}

          {/* MINI-INTERVIEW CHAT STEP */}
          {stage === 'interview' && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-teal-500/40 p-3 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-teal-400">
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>Rozmowa OLX · {selectedOffer.interview.recruiterName}</span>
              </div>

              {/* Employer message bubble */}
              <div className="rounded-xl rounded-tl-xs bg-slate-100 dark:bg-slate-800 px-3 py-2.5 text-xs leading-relaxed text-slate-800 dark:text-slate-100">
                {selectedOffer.interview.question}
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Wybierz swoją odpowiedź i wyślij zgłoszenie:
                </p>
                {selectedOffer.interview.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectInterviewAnswer(selectedOffer, opt)}
                    className="w-full min-h-[44px] text-left rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-teal-500 hover:bg-teal-50/60 dark:hover:bg-teal-950/40 px-3 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span>{opt.label}</span>
                    <Send className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* INTERVIEW RESULT STEP */}
          {stage === 'result' && interviewOutcome && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-3">
              <div className="rounded-xl rounded-tr-xs bg-teal-600 text-white px-3 py-2 text-xs ml-6">
                {interviewOutcome.chosenLabel}
              </div>

              <div className="rounded-xl rounded-tl-xs bg-slate-100 dark:bg-slate-800 px-3 py-2.5 text-xs text-slate-800 dark:text-slate-100 mr-4">
                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                  {selectedOffer.interview.recruiterName}
                </p>
                {interviewOutcome.reply}
              </div>

              <div
                className={`rounded-xl border p-3 text-xs space-y-1 ${
                  interviewOutcome.ok
                    ? 'border-emerald-400/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                    : 'border-rose-400/50 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  {interviewOutcome.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{interviewOutcome.ok ? 'Zatrudnienie potwierdzone!' : 'Zgłoszenie odrzucone'}</span>
                </div>
                <p className="leading-relaxed">{interviewOutcome.systemMessage}</p>
              </div>

              <div className="flex gap-2">
                {!interviewOutcome.ok && elig.eligible && (
                  <button
                    type="button"
                    onClick={() => {
                      setInterviewOutcome(null);
                      setStage('interview');
                    }}
                    className="flex-1 min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    Spróbuj ponownie
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedJobId(null);
                    setStage('details');
                    setInterviewOutcome(null);
                  }}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  Wróć do ofert pracy
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom CTA in Thumb Zone */}
        {stage === 'details' && (
          <div className="p-3 bg-white/95 dark:bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 shrink-0">
            {activeHere ? (
              <div className="w-full min-h-[44px] rounded-xl bg-emerald-600/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5">
                <UserCheck className="w-4 h-4" />
                <span>Pracujesz już na tym stanowisku</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={!elig.eligible}
                onClick={() => setStage('interview')}
                className="w-full min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold shadow-sm active:scale-[0.98] transition-[transform,background-color] flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                <Briefcase className="w-4 h-4" />
                <span>
                  {elig.eligible ? 'Aplikuj na OLX (krótka rozmowa)' : 'Nie spełniasz wymagań'}
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // MAIN OLX PRACA FEED
  // =========================================================================
  return (
    <div className="flex flex-col h-full">
      {/* Search, Sort & Category Filters */}
      <div className="px-3 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
        <div className="flex gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Stanowisko, firma, miasto..."
              className="w-full min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-2 py-1.5 text-[11px] focus:outline-none focus:border-teal-500"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-[10px] font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="pay_desc">Pensja ↓</option>
            <option value="req_asc">Wymagania ↑</option>
          </select>
        </div>

        <div className="flex gap-1 overflow-x-auto pb-0.5 text-[10px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {(
            [
              ['all', `Wszystkie (${allOffers.length})`],
              ['eligible', 'Dostępne dla mnie'],
              ['dorywcza', 'Dorywcze'],
              ['etat', 'Etaty'],
              ['map', 'Na mapie'],
              ['chauffeur', '🎩 Szukam szofera'],
            ] as [JobFilterType, string][]
          ).map(([fid, label]) => (
            <button
              key={fid}
              type="button"
              onClick={() => setFilterType(fid)}
              className={`min-h-[30px] rounded-md px-2.5 py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                filterType === fid
                  ? fid === 'chauffeur'
                    ? 'bg-amber-500 text-slate-950 font-extrabold'
                    : 'bg-teal-600 text-white font-semibold'
                  : fid === 'chauffeur'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold hover:bg-amber-500/25 border border-amber-500/30'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {bannerNotice && (
          <div
            className={`rounded-xl border px-3 py-2 text-[11px] flex items-center justify-between gap-2 ${
              bannerNotice.ok
                ? 'border-emerald-400/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                : 'border-rose-400/50 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
            }`}
          >
            <span>{bannerNotice.text}</span>
            <button
              type="button"
              onClick={() => setBannerNotice(null)}
              aria-label="Zamknij komunikat"
              className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {filterType === 'chauffeur' ? (
          <PhoneOlxChauffeurSection save={save} onUpdateSave={onUpdateSave} />
        ) : (
        <>
        {/* Active Employment Summary Card */}
        {(activeMainJob || interactiveJobs.zabka.employed || interactiveJobs.inpost.employed) && (
          <div className="rounded-xl border border-teal-500/35 bg-teal-50/70 dark:bg-teal-950/30 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-teal-800 dark:text-teal-300 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 shrink-0" />
                Twoje aktualne zatrudnienie
              </span>
            </div>

            {activeMainJob && (
              <div className="flex items-center justify-between gap-2 text-[11px] pt-1 border-t border-teal-500/15">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white truncate">
                    {activeMainJob.title}
                  </p>
                  <p className="text-[10px] text-slate-600 dark:text-slate-400 truncate">
                    {activeMainJob.employer} · {activeMainJob.workDaysLabel}
                  </p>
                </div>
                {confirmQuitTarget === 'main' ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleConfirmQuit('main')}
                      className="rounded-md bg-rose-600 hover:bg-rose-500 px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                    >
                      Potwierdź
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmQuitTarget(null)}
                      className="rounded-md bg-slate-200 dark:bg-slate-800 px-2 py-1 text-[10px] font-semibold cursor-pointer"
                    >
                      Anuluj
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmQuitTarget('main')}
                    className="shrink-0 rounded-md border border-rose-400/50 px-2 py-1 text-[10px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                  >
                    Zrezygnuj
                  </button>
                )}
              </div>
            )}

            {interactiveJobs.zabka.employed && (
              <div className="flex items-center justify-between gap-2 text-[11px] pt-1 border-t border-teal-500/15">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white truncate">
                    Kasjer — {interactiveJobs.zabka.storeName || 'Żabka'}
                  </p>
                  <p className="text-[10px] text-slate-600 dark:text-slate-400">
                    Praca interaktywna na mapie
                  </p>
                </div>
                {confirmQuitTarget === 'zabka' ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleConfirmQuit('zabka')}
                      className="rounded-md bg-rose-600 hover:bg-rose-500 px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                    >
                      Potwierdź
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmQuitTarget(null)}
                      className="rounded-md bg-slate-200 dark:bg-slate-800 px-2 py-1 text-[10px] font-semibold cursor-pointer"
                    >
                      Anuluj
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmQuitTarget('zabka')}
                    className="shrink-0 rounded-md border border-rose-400/50 px-2 py-1 text-[10px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                  >
                    Zrezygnuj
                  </button>
                )}
              </div>
            )}

            {interactiveJobs.inpost.employed && (
              <div className="flex items-center justify-between gap-2 text-[11px] pt-1 border-t border-teal-500/15">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white truncate">
                    Kurier Paczkomatów — InPost
                  </p>
                  <p className="text-[10px] text-slate-600 dark:text-slate-400">
                    Zlecenie terenowe na mapie
                  </p>
                </div>
                {confirmQuitTarget === 'inpost' ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleConfirmQuit('inpost')}
                      className="rounded-md bg-rose-600 hover:bg-rose-500 px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                    >
                      Potwierdź
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmQuitTarget(null)}
                      className="rounded-md bg-slate-200 dark:bg-slate-800 px-2 py-1 text-[10px] font-semibold cursor-pointer"
                    >
                      Anuluj
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmQuitTarget('inpost')}
                    className="shrink-0 rounded-md border border-rose-400/50 px-2 py-1 text-[10px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                  >
                    Zrezygnuj
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Job Listing Cards */}
        {filteredOffers.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
            Brak ofert pracy pasujących do wybranych filtrów.
          </div>
        ) : (
          filteredOffers.map((offer) => {
            const elig = checkEligibility(offer);
            const activeHere = isOfferActive(offer);
            return (
              <button
                key={offer.id}
                type="button"
                onClick={() => openOffer(offer.id)}
                className="w-full text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-500/70 p-3 space-y-1.5 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug truncate">
                      {offer.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {offer.employer} · {offer.city}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono tabular-nums text-xs font-extrabold text-teal-700 dark:text-teal-400">
                    {offer.payLabel}
                  </span>
                </div>

                <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                  <span>{offer.kind === 'etat' ? 'Etat' : offer.kind === 'dorywcza' ? 'Dorywcza' : 'Na mapie'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{offer.payoutChannel}</span>
                  <span aria-hidden="true">·</span>
                  <span>od {offer.minAge} lat</span>
                </div>

                <div className="pt-1 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[10px]">
                  {activeHere ? (
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      Aktualne zatrudnienie
                    </span>
                  ) : elig.eligible ? (
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      Spełniasz wymagania — możesz aplikować
                    </span>
                  ) : (
                    <span className="font-medium text-amber-600 dark:text-amber-400 truncate">
                      {elig.reasons[0]}
                    </span>
                  )}
                  <span className="shrink-0 font-semibold text-teal-700 dark:text-teal-400">
                    Szczegóły →
                  </span>
                </div>
              </button>
            );
          })
        )}
        </>
        )}
      </div>
    </div>
  );
};
