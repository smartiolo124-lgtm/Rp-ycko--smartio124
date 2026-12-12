import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  Gauge,
  ShieldAlert,
  ShieldCheck,
  Siren,
  UserCheck,
  Wind,
} from 'lucide-react';
import { OwnedCar } from '../game/cars';
import { formatPLN } from '../game/catalog';
import {
  calculateSpeedingTicket2026,
  computeBreathalyzerPromile,
  getActiveDrivingBan,
  getLegalState,
  getSubstancesState,
  InteractiveTrafficStopOutcomeKind,
  InteractiveTrafficStopReason,
  resolveInteractiveTrafficStop,
} from '../game/engine';
import { SaveGame } from '../game/types';

export interface ActivePoliceStopContext {
  carId: string;
  carLabel: string;
  carColor: string;
  carHp: number;
  reason: InteractiveTrafficStopReason;
  speedKmh: number;
  speedLimitKmh: number;
  inBuiltUpArea: boolean;
  lightingContext?: 'day' | 'night' | 'tunnel';
  locationLabel: string;
  isNight: boolean;
  isHighway: boolean;
  carX: number;
  carY: number;
  carAngle: number;
}

interface PoliceStopModalProps {
  save: SaveGame;
  car: OwnedCar | null;
  stopCtx: ActivePoliceStopContext;
  onComplete: (result: {
    nextState: SaveGame;
    message: string;
    shouldExitCar: boolean;
    severity: 'ok' | 'warn' | 'crit';
  }) => void;
}

type StopStage = 'approach' | 'documents' | 'cepik_scan' | 'sobriety' | 'breath_scan' | 'outcome';
type AttitudeChoice = 'calm' | 'explain' | 'hostile' | 'escape';
type DocumentActionChoice =
  | 'show_valid'
  | 'forgot_cepik'
  | 'admit_no_license'
  | 'admit_suspended'
  | 'admit_ban'
  | 'bluff'
  | 'bribe'
  | 'none';

const OFFICER_NAMES = [
  'sierż. szt. Marek Kowalski',
  'asp. Tomasz Zieliński',
  'mł. asp. Piotr Nowakowski',
  'st. sierż. Michał Wiśniewski',
];

function getReasonHeadline(ctx: ActivePoliceStopContext): string {
  switch (ctx.reason) {
    case 'speeding':
      return `Przekroczenie prędkości (${ctx.speedKmh} / ${ctx.speedLimitKmh} km/h)`;
    case 'no_lights':
      return ctx.lightingContext === 'tunnel'
        ? 'Jazda bez świateł mijania w tunelu'
        : ctx.lightingContext === 'night'
          ? 'Brak wymaganych świateł w porze nocnej'
          : 'Brak wymaganych świateł w dzień';
    case 'dui':
      return 'Podejrzenie prowadzenia pojazdu po alkoholu';
    case 'drug_dui':
      return 'Podejrzenie jazdy pod wpływem środków odurzających';
    case 'stolen':
      return 'Alarm KSIP — pojazd bez legalnej rejestracji';
    case 'no_ac':
      return 'Kontrola polisy ubezpieczeniowej i dokumentów pojazdu';
    case 'no_license':
    default:
      return 'Rutynowa kontrola drogowa i weryfikacja uprawnień';
  }
}

export const PoliceStopModal: React.FC<PoliceStopModalProps> = ({
  save,
  car,
  stopCtx,
  onComplete,
}) => {
  const [stage, setStage] = useState<StopStage>('approach');
  const [officerArrived, setOfficerArrived] = useState(false);
  const [attitude, setAttitude] = useState<AttitudeChoice>('calm');
  const [suspicion, setSuspicion] = useState<number>(() =>
    stopCtx.reason === 'dui' || stopCtx.reason === 'drug_dui' || stopCtx.reason === 'stolen'
      ? 72
      : stopCtx.reason === 'speeding' && stopCtx.speedKmh - stopCtx.speedLimitKmh > 35
        ? 45
        : 22
  );
  const [docAction, setDocAction] = useState<DocumentActionChoice>('none');
  const [refusedSobriety, setRefusedSobriety] = useState(false);
  const [officerLine, setOfficerLine] = useState<string>('');
  const [cepikNotes, setCepikNotes] = useState<string[]>([]);
  const [escapeVisual, setEscapeVisual] = useState<'none' | 'escaping' | 'blocked'>('none');
  const [finalResult, setFinalResult] = useState<{
    nextState: SaveGame;
    message: string;
    shouldExitCar: boolean;
    fineTotal: number;
    pointsAdded: number;
    severity: 'ok' | 'warn' | 'crit';
    outcomeTitle: string;
    outcomeSubtitle: string;
  } | null>(null);

  const officerName = useMemo(() => {
    const idx = Math.abs(Math.floor(stopCtx.carX + stopCtx.speedKmh)) % OFFICER_NAMES.length;
    return OFFICER_NAMES[idx];
  }, [stopCtx.carX, stopCtx.speedKmh]);

  const legal = useMemo(() => getLegalState(save), [save]);
  const activeBan = useMemo(() => getActiveDrivingBan(save), [save]);
  const substances = useMemo(() => getSubstancesState(save), [save]);
  const hasSuspendedLicense = Boolean(
    legal.licenseSuspensionUntilDate && legal.licenseSuspensionUntilDate > save.currentDate
  );
  const hasValidLicense = Boolean(save.hasDrivingLicense && !activeBan && !hasSuspendedLicense);
  const hasAlcohol = (save.intoxicationLevel || 0) >= 10;
  const hasDrugs =
    substances.cannabisPhaseMinutesLeft > 0 || substances.powderPhaseMinutesLeft > 0;
  const breathInfo = useMemo(
    () => (hasAlcohol ? computeBreathalyzerPromile(save.intoxicationLevel || 0) : null),
    [hasAlcohol, save.intoxicationLevel]
  );

  const overSpeed = Math.max(0, stopCtx.speedKmh - stopCtx.speedLimitKmh);
  const speedTicketPreview = useMemo(
    () =>
      stopCtx.reason === 'speeding'
        ? calculateSpeedingTicket2026(overSpeed, false, stopCtx.inBuiltUpArea)
        : null,
    [stopCtx.reason, overSpeed, stopCtx.inBuiltUpArea]
  );

  const escapeChancePct = useMemo(() => {
    const hpBonus = Math.min(34, Math.max(0, Math.round((stopCtx.carHp - 130) / 14)));
    const roadBonus = stopCtx.isHighway ? 14 : 0;
    const riskPenalty = stopCtx.reason === 'stolen' ? 12 : 0;
    return Math.min(72, Math.max(18, 24 + hpBonus + roadBonus - riskPenalty));
  }, [stopCtx.carHp, stopCtx.isHighway, stopCtx.reason]);

  const bribeAmount = stopCtx.reason === 'speeding' && overSpeed > 40 ? 2500 : 1500;
  const canAttemptBribe =
    stopCtx.reason !== 'stolen' &&
    (save.cashBalance || 0) >= bribeAmount;

  // Trigger smooth officer walk-up animation right after modal opens
  useEffect(() => {
    setOfficerLine(
      `Dzień dobry, ${officerName}, Wydział Ruchu Drogowego. Powód zatrzymania: ${getReasonHeadline(stopCtx)}. Proszę zgasić silnik i położyć ręce na kierownicy.`
    );
    const t = window.setTimeout(() => setOfficerArrived(true), 120);
    return () => window.clearTimeout(t);
  }, [officerName, stopCtx]);

  const finalizeStop = (opts: {
    outcome: InteractiveTrafficStopOutcomeKind;
    chosenAttitude: AttitudeChoice;
    chosenDoc: DocumentActionChoice;
    refusedTest?: boolean;
    fineModifierMult?: number;
    outcomeTitle: string;
    outcomeSubtitle: string;
    closingLine: string;
  }) => {
    const resolved = resolveInteractiveTrafficStop(save, {
      carId: stopCtx.carId,
      reason:
        hasAlcohol && (stopCtx.reason === 'dui' || opts.chosenAttitude === 'hostile' || opts.chosenDoc === 'bluff' || opts.refusedTest || stage === 'sobriety' || stage === 'breath_scan')
          ? 'dui'
          : hasDrugs && (stopCtx.reason === 'drug_dui' || opts.chosenAttitude === 'hostile' || opts.chosenDoc === 'bluff' || opts.refusedTest || stage === 'sobriety' || stage === 'breath_scan')
            ? 'drug_dui'
            : !hasValidLicense && (stopCtx.reason === 'no_license' || opts.chosenDoc === 'admit_no_license' || opts.chosenDoc === 'admit_suspended' || opts.chosenDoc === 'admit_ban' || opts.chosenDoc === 'bluff' || opts.chosenDoc === 'forgot_cepik')
              ? 'no_license'
              : stopCtx.reason,
      outcome: opts.outcome,
      attitude: opts.chosenAttitude,
      documentAction: opts.chosenDoc,
      refusedSobriety: opts.refusedTest,
      fineModifierMult: opts.fineModifierMult,
      bribeCashAmount: bribeAmount,
      meta: {
        speedKmh: stopCtx.speedKmh,
        speedLimitKmh: stopCtx.speedLimitKmh,
        inBuiltUpArea: stopCtx.inBuiltUpArea,
        lightingContext: stopCtx.lightingContext,
        locationLabel: stopCtx.locationLabel,
      },
    });
    setOfficerLine(opts.closingLine);
    setFinalResult({
      ...resolved,
      outcomeTitle: opts.outcomeTitle,
      outcomeSubtitle: opts.outcomeSubtitle,
    });
    setStage('outcome');
  };

  // ETAP 1: Wybór zachowania kierowcy
  const handleAttitudeChoice = (choice: AttitudeChoice) => {
    setAttitude(choice);

    if (choice === 'escape') {
      const success = Math.random() * 100 < escapeChancePct;
      setEscapeVisual(success ? 'escaping' : 'blocked');
      window.setTimeout(() => {
        if (success) {
          finalizeStop({
            outcome: 'escape_success',
            chosenAttitude: 'escape',
            chosenDoc: 'none',
            outcomeTitle: 'Udało się odjechać patrolowi!',
            outcomeSubtitle: 'Wcisnąłeś gaz i zniknąłeś w ruchu zanim radiowóz zdążył zablokować pas.',
            closingLine: '„Uwaga centrala! Kierujący oddalił się z miejsca kontroli — przekazuję rysopis pojazdu!”',
          });
        } else {
          finalizeStop({
            outcome: 'escape_failed',
            chosenAttitude: 'escape',
            chosenDoc: 'none',
            fineModifierMult: 1.25,
            outcomeTitle: 'Radiowóz zablokował ucieczkę — Art. 178b KK',
            outcomeSubtitle: 'Próba ucieczki zakończyła się natychmiastowym zatrzymaniem i surowymi konsekwencjami.',
            closingLine: '„Natychmiast wysiadać z pojazdu! Ręce na dach! Próba ucieczki z kontroli to przestępstwo z art. 178b KK!”',
          });
        }
      }, 950);
      return;
    }

    if (choice === 'calm') {
      setSuspicion((s) => Math.max(8, s - 16));
      setOfficerLine(
        'Dziękuję za spokój i współpracę. Przejdźmy do formalności — proszę okazać prawo jazdy lub mObywatel oraz dokumenty pojazdu.'
      );
    } else if (choice === 'explain') {
      setSuspicion((s) => Math.max(14, s - 4));
      setOfficerLine(
        'Rozumiem pośpiech, ale przepisy obowiązują każdego. Najpierw zweryfikuję Pana uprawnienia i dane w systemie CEPIK.'
      );
    } else {
      setSuspicion((s) => Math.min(98, s + 40));
      setOfficerLine(
        'Proszę zachować spokój i nie utrudniać czynności służbowych. W tej sytuacji przeprowadzę pełną kontrolę w KSIP/CEPIK oraz badanie alkomatem.'
      );
    }
    setStage('documents');
  };

  // ETAP 2: Dokumenty i CEPIK
  const handleDocumentChoice = (choice: DocumentActionChoice) => {
    setDocAction(choice);

    if (choice === 'bribe') {
      const lowOffense =
        (stopCtx.reason === 'speeding' && overSpeed <= 35) ||
        stopCtx.reason === 'no_lights' ||
        stopCtx.reason === 'no_ac';
      const bribeSuccessChance = lowOffense && suspicion < 40 && !hasAlcohol && !hasDrugs ? 0.28 : 0.08;
      if (Math.random() < bribeSuccessChance) {
        finalizeStop({
          outcome: 'bribe_success',
          chosenAttitude: attitude,
          chosenDoc: 'bribe',
          outcomeTitle: 'Kontrola zakończona bez mandatu',
          outcomeSubtitle: `Zapłacono ${formatPLN(bribeAmount)} w gotówce bez wystawiania protokołu.`,
          closingLine: '„Dobra... dzisiaj przymknę oko, ale niech Cię tu więcej nie widzę z taką jazdą. Odjeżdżaj.”',
        });
      } else {
        finalizeStop({
          outcome: 'bribe_caught',
          chosenAttitude: attitude,
          chosenDoc: 'bribe',
          outcomeTitle: 'Zarzut próby wręczenia łapówki (Art. 229 KK)',
          outcomeSubtitle: 'Funkcjonariusz miał włączoną kamerę nasobną — sprawa została skierowana do mSĄD.',
          closingLine: '„Kamera nasobna rejestruje całą rozmowę! Zaproponował Pan korzyść majątkową — jest Pan zatrzymany z art. 229 KK!”',
        });
      }
      return;
    }

    // Animated CEPIK scan phase (900ms)
    const nextSuspicion =
      choice === 'bluff'
        ? Math.min(100, suspicion + 38)
        : choice === 'admit_no_license' || choice === 'admit_suspended' || choice === 'admit_ban'
          ? Math.max(15, suspicion - 12)
          : suspicion;
    setSuspicion(nextSuspicion);

    const notes: string[] = [];
    if (hasValidLicense) {
      notes.push('CEPIK: Prawo jazdy Kat. B — AKTYWNE');
    } else if (activeBan) {
      notes.push(`KSIP ALARM: Aktywny sądowy zakaz prowadzenia (${activeBan.caseNumber})`);
    } else if (hasSuspendedLicense) {
      notes.push(`CEPIK: Prawo jazdy ZATRZYMANE do ${legal.licenseSuspensionUntilDate}`);
    } else {
      notes.push('CEPIK: BRAK uprawnień do kierowania pojazdami Kat. B');
    }
    if (car?.isStolenUnregistered) {
      notes.push('KSIP ALARM: Pojazd bez ważnej rejestracji / podejrzenie kradzieży!');
    } else if (car && car.acPolicyActive === false) {
      notes.push('UFG: Brak aktywnej polisy AC dla pojazdu');
    } else {
      notes.push('UFG / CEPIK: Dane pojazdu i polisy zweryfikowane');
    }
    setCepikNotes(notes);
    setStage('cepik_scan');

    window.setTimeout(() => {
      const needsSobrietyCheck =
        stopCtx.reason === 'dui' ||
        stopCtx.reason === 'drug_dui' ||
        hasAlcohol ||
        hasDrugs ||
        attitude === 'hostile' ||
        choice === 'bluff' ||
        nextSuspicion >= 60;

      if (needsSobrietyCheck) {
        setOfficerLine(
          choice === 'bluff'
            ? 'System CEPIK wykazał niezgodność z tym, co Pan mówił! Proszę przygotować się jeszcze do badania alkomatem.'
            : choice === 'admit_no_license' || choice === 'admit_suspended' || choice === 'admit_ban'
              ? 'Doceniam szczerość przed weryfikacją w CEPIK — odnotuję to w protokole. Wykonamy jeszcze standardowe badanie trzeźwości.'
              : 'Dane w CEPIK sprawdzone. Teraz proszę dmuchnąć w alkomat — standardowa procedura.'
        );
        setStage('sobriety');
        return;
      }

      // Compute final decision directly when sobriety check is not required
      computeAndFinishDecision(choice, false);
    }, 950);
  };

  const computeAndFinishDecision = (chosenDoc: DocumentActionChoice, refusedTest: boolean) => {
    // Warning (Pouczenie) eligible for minor speeding (<=18 km/h) or daytime no_lights with valid license, calm/explain attitude, and clean sobriety
    const minorSpeeding = stopCtx.reason === 'speeding' && overSpeed <= 18;
    const minorLights = stopCtx.reason === 'no_lights' && stopCtx.lightingContext !== 'tunnel';
    const eligibleForWarning =
      hasValidLicense &&
      !hasAlcohol &&
      !hasDrugs &&
      !refusedTest &&
      !car?.isStolenUnregistered &&
      (minorSpeeding || minorLights) &&
      (attitude === 'calm' || attitude === 'explain');

    const warningChance = attitude === 'calm' ? 0.65 : 0.35;
    if (eligibleForWarning && Math.random() < warningChance) {
      finalizeStop({
        outcome: 'warning',
        chosenAttitude: attitude,
        chosenDoc,
        refusedTest,
        outcomeTitle: 'Zakończono pouczeniem (0 zł · 0 pkt)',
        outcomeSubtitle: 'Funkcjonariusz odstąpił od wypisania mandatu ze względu na współpracę i czyste dokumenty.',
        closingLine: '„Dokumenty są w porządku, zachował się Pan z kulturą — dzisiaj kończymy na pouczeniu. Proszę uważać na drodze!”',
      });
      return;
    }

    // Calculate modifier based on attitude, honesty, bluffing, and sobriety cooperation
    let modifier = 1.0;
    if (attitude === 'calm') modifier -= 0.1;
    if (
      chosenDoc === 'admit_no_license' ||
      chosenDoc === 'admit_suspended' ||
      chosenDoc === 'admit_ban'
    ) {
      modifier -= 0.15;
    }
    if (attitude === 'hostile') modifier += 0.2;
    if (chosenDoc === 'bluff') modifier += 0.22;
    if (refusedTest) modifier += 0.25;

    const isSerious =
      stopCtx.reason === 'dui' ||
      stopCtx.reason === 'drug_dui' ||
      hasAlcohol ||
      hasDrugs ||
      !hasValidLicense ||
      Boolean(car?.isStolenUnregistered);

    const title =
      hasAlcohol || stopCtx.reason === 'dui'
        ? `Alkomat wykazał ${breathInfo?.formatted ?? '0.50'}‰ — Zatrzymanie i konfiskata`
        : hasDrugs || stopCtx.reason === 'drug_dui'
          ? 'Pozytywny narkotest — Zatrzymanie pojazdu i sprawa karna'
          : activeBan
            ? 'Złamanie sądowego zakazu prowadzenia (Art. 244 KK)'
            : hasSuspendedLicense
              ? 'Jazda na zatrzymanym prawie jazdy — Odholowanie i mandat'
              : !hasValidLicense
                ? 'Kierowanie bez prawa jazdy Kat. B — Mandat i laweta'
                : stopCtx.reason === 'stolen'
                  ? 'Pojazd zabezpieczony przez Policję'
                  : stopCtx.reason === 'speeding'
                    ? `Mandat za przekroczenie prędkości (+${overSpeed} km/h)`
                    : 'Mandat karny z kontroli drogowej';

    const subtitle =
      chosenDoc === 'admit_no_license' || chosenDoc === 'admit_suspended' || chosenDoc === 'admit_ban'
        ? 'Szczere przyznanie się zostało odnotowane w protokole — zastosowano łagodniejszy wymiar mandatu.'
        : chosenDoc === 'bluff' || attitude === 'hostile' || refusedTest
          ? 'Brak współpracy podczas kontroli wpłynął na zaostrzenie wymiaru kary.'
          : isSerious
            ? 'Funkcjonariusz sporządził protokół i przekazał sprawę do dalszych czynności.'
            : 'Mandat został dopisany do Twojego konta w aplikacji mObywatel (Moje mandaty).';

    const closing =
      chosenDoc === 'admit_no_license' || chosenDoc === 'admit_suspended' || chosenDoc === 'admit_ban'
        ? '„Doceniam, że od razu powiedział Pan prawdę. Obniżyłem stawkę mandatu, ale dalszej jazdy bez ważnych uprawnień nie mogę dopuścić.”'
        : isSerious
          ? '„W świetle ujawnionych naruszeń pojazd zostaje wyłączony z ruchu. Protokół trafił do systemu i mObywatela.”'
          : '„Mandat został wystawiony elektronicznie w mObywatelu. Proszę stosować się do przepisów — może Pan ostrożnie włączyć się do ruchu.”';

    finalizeStop({
      outcome: 'standard',
      chosenAttitude: attitude,
      chosenDoc,
      refusedTest,
      fineModifierMult: modifier,
      outcomeTitle: title,
      outcomeSubtitle: subtitle,
      closingLine: closing,
    });
  };

  // ETAP 3: Alkomat / Narkotest
  const handleSobrietyChoice = (cooperate: boolean) => {
    setRefusedSobriety(!cooperate);
    if (!cooperate) {
      computeAndFinishDecision(docAction, true);
      return;
    }
    setStage('breath_scan');
    window.setTimeout(() => {
      computeAndFinishDecision(docAction, false);
    }, 1050);
  };

  // Step index for editorial progress bar
  const activeStepNum =
    stage === 'approach'
      ? 1
      : stage === 'documents' || stage === 'cepik_scan'
        ? 2
        : stage === 'sobriety' || stage === 'breath_scan'
          ? 3
          : 4;

  // Officer X position inside SVG scene (0..640)
  const officerSvgX =
    escapeVisual === 'escaping'
      ? 210
      : stage === 'approach' && !officerArrived
        ? 205
        : stage === 'outcome' && finalResult?.severity === 'ok'
          ? 328
          : 382;

  const playerCarOffsetX = escapeVisual === 'escaping' ? 240 : 0;

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0b1120] text-slate-100 shadow-2xl">
        {/* TOP ANIMATED ROADSIDE POLICE STOP SCENE */}
        <div className="relative h-44 sm:h-48 w-full shrink-0 overflow-hidden border-b border-slate-800 bg-slate-950">
          <svg
            viewBox="0 0 640 190"
            className="w-full h-full block select-none"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <linearGradient id="stopSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={stopCtx.isNight ? '#040814' : '#1e3a5f'} />
                <stop offset="100%" stopColor={stopCtx.isNight ? '#0f172a' : '#334155'} />
              </linearGradient>
              <radialGradient id="blueGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="redGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Sky & background */}
            <rect x="0" y="0" width="640" height="82" fill="url(#stopSky)" />
            {/* Distant skyline / trees */}
            <path
              d="M0 82 L0 56 L36 56 L36 42 L74 42 L74 60 L122 60 L122 36 L168 36 L168 62 L240 62 L240 48 L292 48 L292 64 L380 64 L380 44 L434 44 L434 62 L515 62 L515 40 L578 40 L578 58 L640 58 L640 82 Z"
              fill={stopCtx.isNight ? '#091022' : '#1e293b'}
            />
            {/* Guardrail / roadside verge */}
            <rect x="0" y="76" width="640" height="16" fill={stopCtx.isNight ? '#111d16' : '#1e3a29'} />
            <rect x="0" y="84" width="640" height="4" fill="#64748b" />
            {/* Asphalt road & shoulder */}
            <rect x="0" y="90" width="640" height="100" fill="#1e2430" />
            <line x1="0" y1="94" x2="640" y2="94" stroke="#e2e8f0" strokeWidth="2" strokeOpacity="0.65" />
            <line
              x1="0"
              y1="146"
              x2="640"
              y2="146"
              stroke="#cbd5e1"
              strokeWidth="2"
              strokeDasharray="24 18"
              strokeOpacity="0.45"
            />
            <line x1="0" y1="186" x2="640" y2="186" stroke="#94a3b8" strokeWidth="2" strokeOpacity="0.35" />

            {/* Streetlight posts */}
            {[95, 315, 535].map((lx) => (
              <g key={lx}>
                <rect x={lx} y="24" width="3" height="60" fill="#475569" />
                <rect x={lx} y="24" width="16" height="3" fill="#64748b" />
                {stopCtx.isNight && (
                  <ellipse cx={lx + 14} cy="34" rx="22" ry="12" fill="#fde68a" opacity="0.18" />
                )}
              </g>
            ))}

            {/* Animated Red & Blue Siren Glows on Asphalt */}
            <ellipse cx="176" cy="118" rx="95" ry="44" fill="url(#blueGlow)">
              <animate attributeName="opacity" values="0.85;0.08;0.85" dur="0.55s" repeatCount="indefinite" />
            </ellipse>
            <ellipse cx="196" cy="118" rx="95" ry="44" fill="url(#redGlow)">
              <animate attributeName="opacity" values="0.08;0.85;0.08" dur="0.55s" repeatCount="indefinite" />
            </ellipse>

            {/* POLICE CRUISER (POLICJA) */}
            <g transform="translate(88, 102)">
              {/* Headlight cones */}
              <polygon points="154,10 245,-4 245,42 154,32" fill="#fef9c3" opacity={stopCtx.isNight ? '0.24' : '0.1'} />
              {/* Chassis */}
              <rect x="0" y="6" width="156" height="38" rx="10" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
              {/* Police blue side stripe */}
              <rect x="6" y="21" width="144" height="10" rx="2" fill="#1d4ed8" />
              {/* Windshield & cabin */}
              <rect x="34" y="10" width="76" height="28" rx="6" fill="#0f172a" />
              <rect x="44" y="13" width="52" height="22" rx="4" fill="#e2e8f0" />
              {/* POLICJA label */}
              <text
                x="70"
                y="27"
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="800"
                letterSpacing="1"
                fill="#1e3a8a"
                fontFamily="monospace"
              >
                POLICJA
              </text>
              {/* Lightbar (Koguty) */}
              <rect x="64" y="13" width="6" height="11" rx="2" fill="#3b82f6">
                <animate attributeName="opacity" values="1;0.25;1" dur="0.55s" repeatCount="indefinite" />
              </rect>
              <rect x="70" y="13" width="6" height="11" rx="2" fill="#ef4444">
                <animate attributeName="opacity" values="0.25;1;0.25" dur="0.55s" repeatCount="indefinite" />
              </rect>
              {/* Headlights */}
              <rect x="150" y="10" width="5" height="8" rx="2" fill="#fef08a" />
              <rect x="150" y="30" width="5" height="8" rx="2" fill="#fef08a" />
            </g>

            {/* PLAYER CAR ON SHOULDER */}
            <g
              style={{
                transform: `translate(${340 + playerCarOffsetX}px, 101px)`,
                transition: 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Tire smoke when escaping */}
              {escapeVisual === 'escaping' && (
                <g opacity="0.6">
                  <circle cx="-14" cy="14" r="10" fill="#cbd5e1" />
                  <circle cx="-26" cy="24" r="13" fill="#94a3b8" />
                  <circle cx="-12" cy="34" r="9" fill="#cbd5e1" />
                </g>
              )}
              {/* Car shadow */}
              <rect x="4" y="10" width="160" height="40" rx="12" fill="#020617" opacity="0.45" />
              {/* Car body */}
              <rect
                x="0"
                y="5"
                width="162"
                height="40"
                rx="11"
                fill={stopCtx.carColor || '#38bdf8'}
                stroke="#0f172a"
                strokeWidth="1.5"
              />
              {/* Cabin & glass */}
              <rect x="34" y="10" width="84" height="30" rx="7" fill="#0f172a" opacity="0.86" />
              <rect x="52" y="13" width="46" height="24" rx="4" fill={stopCtx.carColor || '#38bdf8'} opacity="0.88" />
              {/* Flashing amber hazard lights (Światła awaryjne) */}
              <circle cx="4" cy="11" r="3.5" fill="#f59e0b">
                <animate attributeName="opacity" values="1;0.1;1" dur="0.7s" repeatCount="indefinite" />
              </circle>
              <circle cx="4" cy="39" r="3.5" fill="#f59e0b">
                <animate attributeName="opacity" values="1;0.1;1" dur="0.7s" repeatCount="indefinite" />
              </circle>
              <circle cx="158" cy="11" r="3.5" fill="#f59e0b">
                <animate attributeName="opacity" values="1;0.1;1" dur="0.7s" repeatCount="indefinite" />
              </circle>
              <circle cx="158" cy="39" r="3.5" fill="#f59e0b">
                <animate attributeName="opacity" values="1;0.1;1" dur="0.7s" repeatCount="indefinite" />
              </circle>
            </g>

            {/* ANIMATED POLICE OFFICER WALKING TO WINDOW */}
            <g
              style={{
                transform: `translate(${officerSvgX}px, 86px)`,
                transition: 'transform 750ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Subtle flashlight / tablet glow */}
              {(stage === 'cepik_scan' || stage === 'documents') && (
                <ellipse cx="12" cy="16" rx="18" ry="11" fill="#38bdf8" opacity="0.28">
                  <animate attributeName="opacity" values="0.16;0.42;0.16" dur="0.9s" repeatCount="indefinite" />
                </ellipse>
              )}
              {(stage === 'sobriety' || stage === 'breath_scan') && (
                <ellipse cx="14" cy="16" rx="18" ry="11" fill="#facc15" opacity="0.32">
                  <animate attributeName="opacity" values="0.18;0.5;0.18" dur="0.65s" repeatCount="indefinite" />
                </ellipse>
              )}
              {/* Shoulders / high-vis vest */}
              <rect x="-8" y="4" width="16" height="12" rx="5" fill="#1e3a8a" stroke="#0f172a" strokeWidth="1" />
              <rect x="-6" y="6" width="12" height="8" rx="3" fill="#eab308" />
              {/* Cap / head */}
              <circle cx="0" cy="8" r="5.5" fill="#0f172a" />
              <circle cx="0" cy="7.5" r="4" fill="#1d4ed8" />
              {/* Tablet or AlcoBlow device in hand */}
              {(stage === 'documents' || stage === 'cepik_scan') && (
                <rect x="6" y="11" width="7" height="5" rx="1" fill="#38bdf8" />
              )}
              {(stage === 'sobriety' || stage === 'breath_scan') && (
                <rect x="6" y="11" width="9" height="4" rx="1.5" fill="#facc15" />
              )}
            </g>
          </svg>

          {/* Clean overlaid scene caption (no pills) */}
          <div className="absolute top-3 left-4 right-4 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-white drop-shadow">
              <Siren className="w-4 h-4 text-sky-400 animate-pulse shrink-0" />
              <span>Kontrola Drogowa Policji</span>
            </div>
            <div className="text-[11px] font-mono text-slate-200/90 truncate drop-shadow">
              {stopCtx.locationLabel}
            </div>
          </div>
        </div>

        {/* EDITORIAL STEP INDICATOR BAR */}
        <div className="px-5 py-2.5 border-b border-slate-800/90 bg-slate-900/60 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 text-slate-400">
            <span className={activeStepNum === 1 ? 'text-sky-300 font-semibold' : activeStepNum > 1 ? 'text-emerald-400' : ''}>
              01. Zatrzymanie
            </span>
            <span aria-hidden="true">·</span>
            <span className={activeStepNum === 2 ? 'text-sky-300 font-semibold' : activeStepNum > 2 ? 'text-emerald-400' : ''}>
              02. Dokumenty i CEPIK
            </span>
            <span aria-hidden="true">·</span>
            <span className={activeStepNum === 3 ? 'text-sky-300 font-semibold' : activeStepNum > 3 ? 'text-emerald-400' : ''}>
              03. Badanie stanu
            </span>
            <span aria-hidden="true">·</span>
            <span className={activeStepNum === 4 ? 'text-sky-300 font-semibold' : ''}>
              04. Decyzja
            </span>
          </div>
          <div className="font-mono text-slate-400">
            {stopCtx.carLabel} · {stopCtx.speedKmh} km/h
          </div>
        </div>

        {/* BODY CONTENT */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Officer speech & live status metadata */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span className="font-semibold text-slate-200">{officerName}</span>
              <span>
                Nastawienie:{' '}
                <strong
                  className={
                    suspicion < 30
                      ? 'text-emerald-400'
                      : suspicion < 60
                        ? 'text-amber-300'
                        : 'text-rose-400'
                  }
                >
                  {suspicion < 30 ? 'Spokojne' : suspicion < 60 ? 'Uważne' : 'Podejrzliwe / Stanowcze'}
                </strong>
              </span>
            </div>
            <p className="text-sm sm:text-[15px] leading-relaxed text-slate-100 bg-slate-900/70 border border-slate-800 rounded-xl px-4 py-3">
              „{officerLine}”
            </p>
          </div>

          {/* Quiet factual metadata line about player's real legal/document status */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 border-b border-slate-800/80 pb-3">
            <span>
              Kierowca: <strong className="text-slate-200">{save.playerName}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Prawo jazdy:{' '}
              <strong
                className={
                  hasValidLicense
                    ? 'text-emerald-400'
                    : activeBan
                      ? 'text-rose-400'
                      : 'text-amber-300'
                }
              >
                {hasValidLicense
                  ? 'Aktywne Kat. B'
                  : activeBan
                    ? 'Sądowy zakaz prowadzenia'
                    : hasSuspendedLicense
                      ? `Zatrzymane do ${legal.licenseSuspensionUntilDate}`
                      : 'Brak uprawnień'}
              </strong>
            </span>
            {speedTicketPreview && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  Pomiar: <strong className="text-amber-300">{stopCtx.speedKmh}/{stopCtx.speedLimitKmh} km/h</strong>
                </span>
              </>
            )}
          </div>

          {/* STAGE 1: APPROACH / BEHAVIOR CHOICES */}
          {stage === 'approach' && (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-300">
                Wybierz jak reagujesz na podejście policjanta:
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={escapeVisual !== 'none'}
                  onClick={() => handleAttitudeChoice('calm')}
                  className="min-h-[48px] w-full text-left rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 px-4 py-3 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-emerald-200 flex items-center gap-2">
                      <UserCheck className="w-4 h-4 shrink-0" />
                      Zachowaj spokój i pełną kulturę
                    </span>
                    <span className="text-[11px] text-emerald-300/90">Szansa na pouczenie / -10% mandatu</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    „Dzień dobry, Panie sierżancie — silnik zgaszony, pełna współpraca.”
                  </p>
                </button>

                <button
                  type="button"
                  disabled={escapeVisual !== 'none'}
                  onClick={() => handleAttitudeChoice('explain')}
                  className="min-h-[48px] w-full text-left rounded-xl border border-slate-700 bg-slate-900/70 hover:bg-slate-800/90 px-4 py-3 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-100">
                      Wytłumacz sytuację i poproś o łagodność
                    </span>
                    <span className="text-[11px] text-slate-400">Neutralne</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    „Przepraszam, śpieszę się — czy możemy zakończyć na pouczeniu?”
                  </p>
                </button>

                <button
                  type="button"
                  disabled={escapeVisual !== 'none'}
                  onClick={() => handleAttitudeChoice('hostile')}
                  className="min-h-[48px] w-full text-left rounded-xl border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 px-4 py-3 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-amber-200 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Podważaj kontrolę / odpowiadaj nerwowo
                    </span>
                    <span className="text-[11px] text-amber-300/90">Ryzyko pełnej kontroli i +20% kary</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    „Z jakiej racji mnie zatrzymujecie?! Nie popełniłem żadnego wykroczenia!”
                  </p>
                </button>

                <button
                  type="button"
                  disabled={escapeVisual !== 'none'}
                  onClick={() => handleAttitudeChoice('escape')}
                  className="min-h-[48px] w-full text-left rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 px-4 py-3 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-rose-200 flex items-center gap-2">
                      <Gauge className="w-4 h-4 shrink-0" />
                      Wciśnij gaz i uciekaj z kontroli!
                    </span>
                    <span className="text-[11px] font-mono text-rose-300">
                      Szansa ucieczki: ~{escapeChancePct}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Porażka oznacza zarzut Art. 178b KK (+3 000 zł, +15 pkt karnych).
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* STAGE 2: DOCUMENTS & CEPIK CHOICES */}
          {stage === 'documents' && (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-300">
                Etap dokumentów — wybierz co robisz:
              </div>
              <div className="grid grid-cols-1 gap-2">
                {hasValidLicense ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleDocumentChoice('show_valid')}
                      className="min-h-[48px] w-full text-left rounded-xl border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 px-4 py-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-sky-200 flex items-center gap-2">
                          <FileCheck2 className="w-4 h-4 shrink-0" />
                          Pokaż prawo jazdy / mObywatel i dowód rejestracyjny
                        </span>
                        <span className="text-[11px] text-emerald-300">Dokumenty ważne</span>
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Przekazujesz komplet dokumentów do szybkiej weryfikacji w systemie CEPIK.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDocumentChoice('forgot_cepik')}
                      className="min-h-[48px] w-full text-left rounded-xl border border-slate-700 bg-slate-900/70 hover:bg-slate-800/90 px-4 py-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-100">
                          „Nie mam przy sobie dokumentów — proszę sprawdzić w CEPIK”
                        </span>
                        <span className="text-[11px] text-slate-400">Weryfikacja po PESEL</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Policjant weryfikuje Twoje uprawnienia elektronicznie w bazie danych.
                      </p>
                    </button>
                  </>
                ) : (
                  <>
                    {activeBan ? (
                      <button
                        type="button"
                        onClick={() => handleDocumentChoice('admit_ban')}
                        className="min-h-[48px] w-full text-left rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-4 py-3 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-amber-200">
                            Przyznaj się szczerze: „Mam sądowy zakaz prowadzenia”
                          </span>
                          <span className="text-[11px] text-emerald-300">-15% grzywny za współpracę</span>
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5">
                          Od razu informujesz patrol o aktywnym zakazie ({activeBan.caseNumber}) przed sprawdzeniem w KSIP.
                        </p>
                      </button>
                    ) : hasSuspendedLicense ? (
                      <button
                        type="button"
                        onClick={() => handleDocumentChoice('admit_suspended')}
                        className="min-h-[48px] w-full text-left rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-4 py-3 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-amber-200">
                            Przyznaj się: „Mam zatrzymane prawo jazdy”
                          </span>
                          <span className="text-[11px] text-emerald-300">-15% mandatu za szczerość</span>
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5">
                          Informujesz policjanta o zatrzymaniu dokumentu do {legal.licenseSuspensionUntilDate}.
                        </p>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDocumentChoice('admit_no_license')}
                        className="min-h-[48px] w-full text-left rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-4 py-3 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-amber-200">
                            Przyznaj się szczerze: „Nie mam prawa jazdy”
                          </span>
                          <span className="text-[11px] text-emerald-300">-15% mandatu za współpracę</span>
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5">
                          Nie kręcisz — od razu informujesz funkcjonariusza, że nie posiadasz uprawnień Kat. B.
                        </p>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDocumentChoice('bluff')}
                      className="min-h-[48px] w-full text-left rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 px-4 py-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-rose-200">
                          Próbuj ukryć brak uprawnień („Zapomniałem portfela w domu”)
                        </span>
                        <span className="text-[11px] text-rose-300">CEPIK wykryje · +22% kary</span>
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Funkcjonariusz sprawdzi bazę CEPIK i wykryje wprowadzanie w błąd.
                      </p>
                    </button>
                  </>
                )}

                {canAttemptBribe && (
                  <button
                    type="button"
                    onClick={() => handleDocumentChoice('bribe')}
                    className="min-h-[48px] w-full text-left rounded-xl border border-slate-700 bg-slate-900/70 hover:bg-slate-800/90 px-4 py-3 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-200">
                        Zaproponuj „dogadanie się” ({formatPLN(bribeAmount)} w gotówce)
                      </span>
                      <span className="text-[11px] text-rose-300">Wysokie ryzyko Art. 229 KK</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Ryzykowna próba uniknięcia mandatu — w przypadku kamery nasobnej grozi sprawa karna.
                    </p>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* MICRO-STAGE: ANIMATED CEPIK / KSIP DATABASE CHECK */}
          {stage === 'cepik_scan' && (
            <div className="rounded-xl border border-sky-500/35 bg-sky-950/30 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-sky-300">
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 animate-pulse" />
                  Sprawdzanie danych w systemie KSIP / CEPIK...
                </span>
                <span className="font-mono">ŁĄCZENIE</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-sky-400 rounded-full animate-pulse w-3/4" />
              </div>
              <div className="space-y-1 text-xs font-mono text-slate-300">
                {cepikNotes.map((note, idx) => (
                  <div key={idx}>{note}</div>
                ))}
              </div>
            </div>
          )}

          {/* STAGE 3: SOBRIETY / BREATHALYZER */}
          {stage === 'sobriety' && (
            <div className="space-y-3">
              {cepikNotes.length > 0 && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-xs font-mono text-slate-300 space-y-1">
                  {cepikNotes.map((note, idx) => (
                    <div key={idx}>{note}</div>
                  ))}
                </div>
              )}
              <div className="text-xs font-semibold text-slate-300">
                Etap kontroli trzeźwości (Alkomat AlcoBlow / Narkotest):
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => handleSobrietyChoice(true)}
                  className="min-h-[48px] w-full text-left rounded-xl border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 px-4 py-3 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-sky-200 flex items-center gap-2">
                      <Wind className="w-4 h-4 shrink-0" />
                      Dmuchnij w alkomat (współpracuj)
                    </span>
                    <span className="text-[11px] text-slate-300">
                      {hasAlcohol || hasDrugs ? 'Wykryje obecność!' : 'Wynik będzie 0,00‰'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Poddajesz się szybkiemu badaniu trzeźwości przy radiowozie.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleSobrietyChoice(false)}
                  className="min-h-[48px] w-full text-left rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 px-4 py-3 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-rose-200">
                      Odmów badania alkomatem na miejscu
                    </span>
                    <span className="text-[11px] text-rose-300">Eskalacja · +25% kary</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Policjant odnotowuje odmowę i kieruje na przymusową weryfikację.
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* MICRO-STAGE: ANIMATED BREATHALYZER MEASUREMENT */}
          {stage === 'breath_scan' && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-950/25 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-amber-200">
                <span className="flex items-center gap-2">
                  <Wind className="w-4 h-4 animate-pulse" />
                  Pomiar alkomatem AlcoBlow / testem śliny...
                </span>
                <span className="font-mono text-sm">
                  {hasAlcohol ? `${breathInfo?.formatted ?? '0.50'} ‰` : hasDrugs ? 'POZYTYWNY' : '0.00 ‰'}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full animate-pulse w-4/5 ${
                    hasAlcohol || hasDrugs ? 'bg-rose-500' : 'bg-emerald-400'
                  }`}
                />
              </div>
            </div>
          )}

          {/* STAGE 4: FINAL OUTCOME SUMMARY */}
          {stage === 'outcome' && finalResult && (
            <div className="space-y-4">
              <div
                className={`rounded-xl border p-4 space-y-2 ${
                  finalResult.severity === 'ok'
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : finalResult.severity === 'warn'
                      ? 'border-amber-500/40 bg-amber-500/10'
                      : 'border-rose-500/45 bg-rose-500/10'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {finalResult.severity === 'ok' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        finalResult.severity === 'warn' ? 'text-amber-300' : 'text-rose-400'
                      }`}
                    />
                  )}
                  <div className="space-y-1 min-w-0">
                    <div className="text-sm sm:text-base font-bold text-white">
                      {finalResult.outcomeTitle}
                    </div>
                    <p className="text-xs text-slate-200/90 leading-relaxed">
                      {finalResult.outcomeSubtitle}
                    </p>
                  </div>
                </div>

                {(finalResult.fineTotal > 0 || finalResult.pointsAdded > 0) && (
                  <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-4 text-xs font-mono">
                    {finalResult.fineTotal > 0 && (
                      <span>
                        Kwota:{' '}
                        <strong className="text-rose-300">{formatPLN(finalResult.fineTotal)}</strong>
                      </span>
                    )}
                    {finalResult.pointsAdded > 0 && (
                      <span>
                        Punkty karne:{' '}
                        <strong className="text-amber-300">+{finalResult.pointsAdded} pkt</strong>
                      </span>
                    )}
                    {refusedSobriety && (
                      <span className="text-rose-300">Odmowa badania alkomatem</span>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  onComplete({
                    nextState: finalResult.nextState,
                    message: finalResult.message,
                    shouldExitCar: finalResult.shouldExitCar,
                    severity: finalResult.severity,
                  })
                }
                className="min-h-[46px] w-full rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm px-5 py-2.5 transition-colors cursor-pointer"
              >
                {finalResult.shouldExitCar
                  ? 'Zakończ kontrolę (opuść pojazd)'
                  : 'Zakończ kontrolę i kontynuuj jazdę'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
