import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  Gauge,
  ShieldAlert,
  ShieldCheck,
  Siren,
  UserCheck,
} from 'lucide-react';
import { OwnedCar } from '../game/cars';
import { formatPLN } from '../game/catalog';
import {
  calculateSpeedingTicket2026,
  getActiveDrivingBan,
  getLegalState,
  getSubstancesState,
  InteractiveTrafficStopOutcomeKind,
  InteractiveTrafficStopReason,
  resolveInteractiveTrafficStop,
} from '../game/engine';
import {
  evaluateDrugTestGrounds,
  generateRadarEvidence,
  getPoliceSystemState,
  issueGraphicalMandat,
  logControlWarningOrEvent,
  refuseMandatToCourt,
} from '../game/policeSystem';
import {
  IssuedMandatDocument,
  PoliceBreathTestRecord,
  PoliceDrugTestRecord,
  PoliceRadarEvidence,
  SaveGame,
} from '../game/types';
import { AlcoSensorDevice } from './police/AlcoSensorDevice';
import { HandheldRadarPanel } from './police/HandheldRadarPanel';
import { MandatDocumentModal } from './police/MandatDocumentModal';
import { WipeAlyserDevice } from './police/WipeAlyserDevice';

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
  initialEscapeFailed?: boolean;
  erraticDriving?: boolean;
}

interface PoliceStopModalProps {
  save: SaveGame;
  car: OwnedCar | null;
  stopCtx: ActivePoliceStopContext;
  onAdvanceGameMinutes?: (minutes: number) => void;
  onTransportToStation?: (params: {
    nextState: SaveGame;
    reason: string;
    officerName: string;
    handcuffed: boolean;
    carLabel: string;
    plateNumber: string;
    breathReadingLabel?: string;
    drugSummaryLabel?: string;
  }) => void;
  onComplete: (result: {
    nextState: SaveGame;
    message: string;
    shouldExitCar: boolean;
    severity: 'ok' | 'warn' | 'crit';
  }) => void;
}

type StopStage =
  | 'approach'
  | 'radar_check'
  | 'documents'
  | 'cepik_scan'
  | 'sobriety'
  | 'drug_scan'
  | 'mandat_offer'
  | 'outcome';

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
  onAdvanceGameMinutes,
  onTransportToStation,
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

  // New realistic police system evidence state
  const [radarEvidence, setRadarEvidence] = useState<PoliceRadarEvidence | null>(() =>
    stopCtx.reason === 'speeding'
      ? generateRadarEvidence(save, {
          speedKmh: stopCtx.speedKmh,
          limitKmh: stopCtx.speedLimitKmh,
          plateNumber: car?.plateNumber || 'WA 00000',
          carLabel: stopCtx.carLabel,
          carColor: stopCtx.carColor,
          locationLabel: stopCtx.locationLabel,
        })
      : null
  );
  const [radarDiscountMult, setRadarDiscountMult] = useState<number>(1);
  const [breathRecords, setBreathRecords] = useState<PoliceBreathTestRecord[]>([]);
  const [highestPromile, setHighestPromile] = useState<number>(0);
  const [drugRecord, setDrugRecord] = useState<PoliceDrugTestRecord | null>(null);

  // Mandat Karny proposal + graphical viewer state
  const [pendingMandatOffer, setPendingMandatOffer] = useState<{
    offenseKey: string;
    offenseDescription: string;
    amountPln: number;
    penaltyPoints: number;
    shouldExitCar: boolean;
  } | null>(null);
  const [paymentChoice, setPaymentChoice] = useState<'gotówkowy' | 'kredytowany'>('kredytowany');
  const [paymentSource, setPaymentSource] = useState<'cash' | 'bank'>('cash');
  const [refuseMode, setRefuseMode] = useState(false);
  const [playerStatement, setPlayerStatement] = useState('');
  const [issuedMandatModal, setIssuedMandatModal] = useState<{
    mandat: IssuedMandatDocument;
    nextState: SaveGame;
    shouldExitCar: boolean;
  } | null>(null);

  const [finalResult, setFinalResult] = useState<{
    nextState: SaveGame;
    message: string;
    shouldExitCar: boolean;
    fineTotal: number;
    pointsAdded: number;
    severity: 'ok' | 'warn' | 'crit';
    outcomeTitle: string;
    outcomeSubtitle: string;
    offerTransport?: boolean;
    handcuffed?: boolean;
  } | null>(null);

  const officerName = useMemo(() => {
    const idx = Math.abs(Math.floor(stopCtx.carX + stopCtx.speedKmh)) % OFFICER_NAMES.length;
    return OFFICER_NAMES[idx];
  }, [stopCtx.carX, stopCtx.speedKmh]);

  const offenseKey = useMemo(
    () =>
      `${save.currentDate}_${Math.floor(save.currentTimeMinutes)}_${stopCtx.carId}_${stopCtx.reason}_${Math.round(stopCtx.carX)}`,
    [save.currentDate, save.currentTimeMinutes, stopCtx.carId, stopCtx.reason, stopCtx.carX]
  );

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

  const drugGrounds = useMemo(
    () =>
      evaluateDrugTestGrounds(save, {
        stopReason: stopCtx.reason,
        speedKmh: stopCtx.speedKmh,
        speedLimitKmh: stopCtx.speedLimitKmh,
        inBuiltUpArea: stopCtx.inBuiltUpArea,
        attitude,
        documentAction: docAction,
        erraticDriving: stopCtx.erraticDriving,
        initialEscapeFailed: stopCtx.initialEscapeFailed,
      }),
    [save, stopCtx, attitude, docAction]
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
  const canAttemptBribe = stopCtx.reason !== 'stolen' && (save.cashBalance || 0) >= bribeAmount;

  const autoEscapeFailedTriggeredRef = useRef(false);

  useEffect(() => {
    setOfficerLine(
      `Dzień dobry, ${officerName}, Wydział Ruchu Drogowego. Powód zatrzymania: ${getReasonHeadline(stopCtx)}. Proszę zgasić silnik i przygotować dokumenty.`
    );
    const t = window.setTimeout(() => setOfficerArrived(true), 120);
    return () => window.clearTimeout(t);
  }, [officerName, stopCtx]);

  useEffect(() => {
    if (!stopCtx.initialEscapeFailed || autoEscapeFailedTriggeredRef.current) return;
    autoEscapeFailedTriggeredRef.current = true;
    finalizeStop({
      outcome: 'escape_failed',
      chosenAttitude: 'escape',
      chosenDoc: 'none',
      fineModifierMult: 1.25,
      outcomeTitle: 'Radiowóz zablokował ucieczkę — Art. 178b KK',
      outcomeSubtitle:
        'Pościg policyjny zakończył się zablokowaniem auta, zatrzymaniem i użyciem kajdanek.',
      closingLine:
        '„Zablokowany! Natychmiast wysiadać z pojazdu! Ręce na dach! Art. 178b KK!”',
      offerTransport: true,
      handcuffed: true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopCtx.initialEscapeFailed]);

  const finalizeStop = (opts: {
    outcome: InteractiveTrafficStopOutcomeKind;
    chosenAttitude: AttitudeChoice;
    chosenDoc: DocumentActionChoice;
    refusedTest?: boolean;
    fineModifierMult?: number;
    outcomeTitle: string;
    outcomeSubtitle: string;
    closingLine: string;
    offerTransport?: boolean;
    handcuffed?: boolean;
  }) => {
    const resolved = resolveInteractiveTrafficStop(save, {
      carId: stopCtx.carId,
      reason:
        hasAlcohol &&
        (stopCtx.reason === 'dui' ||
          opts.chosenAttitude === 'hostile' ||
          opts.chosenDoc === 'bluff' ||
          opts.refusedTest)
          ? 'dui'
          : drugRecord?.overallOutcome === 'POS' ||
              (stopCtx.reason === 'drug_dui' && drugRecord?.overallOutcome !== 'NEG') ||
              (hasDrugs && Boolean(opts.refusedTest))
            ? 'drug_dui'
            : !hasValidLicense &&
                (stopCtx.reason === 'no_license' ||
                  opts.chosenDoc === 'admit_no_license' ||
                  opts.chosenDoc === 'admit_suspended' ||
                  opts.chosenDoc === 'admit_ban' ||
                  opts.chosenDoc === 'bluff' ||
                  opts.chosenDoc === 'forgot_cepik')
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

    const logged = logControlWarningOrEvent(resolved.nextState, {
      offenseKey,
      locationLabel: stopCtx.locationLabel,
      officerName,
      carLabel: stopCtx.carLabel,
      plateNumber: car?.plateNumber || 'WA 00000',
      reason: getReasonHeadline(stopCtx),
      radar: radarEvidence ?? undefined,
      breathTests: breathRecords,
      drugTest: drugRecord ?? undefined,
      resolution:
        opts.outcome === 'warning'
          ? 'warning'
          : opts.outcome === 'bribe_success' || opts.outcome === 'bribe_caught'
            ? 'bribe'
            : opts.outcome === 'escape_success' || opts.outcome === 'escape_failed'
              ? 'escape'
              : 'arrest_station',
      summaryText: opts.outcomeTitle,
    });

    setOfficerLine(opts.closingLine);
    setFinalResult({
      ...resolved,
      nextState: logged,
      outcomeTitle: opts.outcomeTitle,
      outcomeSubtitle: opts.outcomeSubtitle,
      offerTransport: opts.offerTransport,
      handcuffed: opts.handcuffed,
    });
    setStage('outcome');
  };

  // ETAP 1: Reakcja kierowcy na zatrzymanie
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
            closingLine:
              '„Uwaga centrala! Kierujący oddalił się z miejsca kontroli — przekazuję rysopis pojazdu!”',
          });
        } else {
          finalizeStop({
            outcome: 'escape_failed',
            chosenAttitude: 'escape',
            chosenDoc: 'none',
            fineModifierMult: 1.25,
            outcomeTitle: 'Radiowóz zablokował ucieczkę — Art. 178b KK',
            outcomeSubtitle:
              'Próba ucieczki zakończyła się natychmiastowym zatrzymaniem i użyciem kajdanek.',
            closingLine:
              '„Natychmiast wysiadać z pojazdu! Ręce na dach! Próba ucieczki to przestępstwo z art. 178b KK!”',
            offerTransport: true,
            handcuffed: true,
          });
        }
      }, 950);
      return;
    }

    if (choice === 'calm') {
      setSuspicion((s) => Math.max(8, s - 16));
      setOfficerLine(
        stopCtx.reason === 'speeding'
          ? 'Dziękuję za współpracę. Najpierw okażę Panu pomiar z ręcznego radaru i zdjęcia z rejestratora.'
          : 'Dziękuję za spokój i współpracę. Przejdźmy do weryfikacji dokumentów i systemu CEPIK.'
      );
    } else if (choice === 'explain') {
      setSuspicion((s) => Math.max(14, s - 4));
      setOfficerLine(
        stopCtx.reason === 'speeding'
          ? 'Rozumiem tłumaczenie, ale rejestrator zapisał przekroczenie prędkości. Proszę zapoznać się z wynikiem radaru.'
          : 'Rozumiem pośpiech, ale przepisy obowiązują każdego. Zweryfikuję dokumenty w systemie CEPIK.'
      );
    } else {
      setSuspicion((s) => Math.min(98, s + 40));
      setOfficerLine(
        'Proszę zachować spokój i nie utrudniać czynności służbowych. Przeprowadzimy pełną kontrolę dokumentów, alkomat i testy!'
      );
    }

    setStage(stopCtx.reason === 'speeding' && radarEvidence ? 'radar_check' : 'documents');
  };

  // ETAP 2: Dokumenty i CEPIK
  const handleDocumentChoice = (choice: DocumentActionChoice) => {
    setDocAction(choice);

    if (choice === 'bribe') {
      const lowOffense =
        (stopCtx.reason === 'speeding' && overSpeed <= 35) ||
        stopCtx.reason === 'no_lights' ||
        stopCtx.reason === 'no_ac';
      const bribeSuccessChance =
        lowOffense && suspicion < 40 && !hasAlcohol && !hasDrugs ? 0.28 : 0.08;
      if (Math.random() < bribeSuccessChance) {
        finalizeStop({
          outcome: 'bribe_success',
          chosenAttitude: attitude,
          chosenDoc: 'bribe',
          outcomeTitle: 'Kontrola zakończona bez mandatu',
          outcomeSubtitle: `Zapłacono ${formatPLN(bribeAmount)} w gotówce bez wystawiania protokołu.`,
          closingLine:
            '„Dobra... dzisiaj przymknę oko, ale niech Cię tu więcej nie widzę z taką jazdą. Odjeżdżaj.”',
        });
      } else {
        finalizeStop({
          outcome: 'bribe_caught',
          chosenAttitude: attitude,
          chosenDoc: 'bribe',
          outcomeTitle: 'Zarzut próby wręczenia łapówki (Art. 229 KK)',
          outcomeSubtitle:
            'Funkcjonariusz miał włączoną kamerę nasobną — zatrzymanie i sprawa w mSĄD.',
          closingLine:
            '„Kamera nasobna rejestruje całą rozmowę! Jest Pan zatrzymany z art. 229 KK!”',
          offerTransport: true,
          handcuffed: true,
        });
      }
      return;
    }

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
      const latestGrounds = evaluateDrugTestGrounds(save, {
        stopReason: stopCtx.reason,
        speedKmh: stopCtx.speedKmh,
        speedLimitKmh: stopCtx.speedLimitKmh,
        inBuiltUpArea: stopCtx.inBuiltUpArea,
        attitude,
        documentAction: choice,
        erraticDriving: stopCtx.erraticDriving,
        initialEscapeFailed: stopCtx.initialEscapeFailed,
      });

      const needsAlcoholCheck =
        stopCtx.reason === 'dui' ||
        hasAlcohol ||
        attitude === 'hostile' ||
        choice === 'bluff' ||
        nextSuspicion >= 55;

      if (needsAlcoholCheck) {
        setOfficerLine(
          choice === 'bluff'
            ? 'System CEPIK wykazał niezgodność z Pana słowami! Przystępujemy do badania AlcoSensorem iBlow.'
            : 'Dane w CEPIK zweryfikowane. Proszę dmuchnąć w alkomat AlcoSensor.'
        );
        setStage('sobriety');
        return;
      }

      if (latestGrounds.required) {
        setOfficerLine(
          `Dokumenty sprawdzone. ${latestGrounds.headline} — w związku z uzasadnionym podejrzeniem proszę wykonać test śliny na urządzeniu WipeAlyser.`
        );
        setStage('drug_scan');
        return;
      }

      prepareMandatOrOutcome(choice, false, [], 0, null);
    }, 900);
  };

  // ETAP 4/5: Przygotowanie decyzji mandatowej albo zatrzymania
  const prepareMandatOrOutcome = (
    chosenDoc: DocumentActionChoice,
    refusedBreath: boolean,
    latestBreaths: PoliceBreathTestRecord[],
    maxPromile: number,
    latestDrug: PoliceDrugTestRecord | null
  ) => {
    const minorSpeeding = stopCtx.reason === 'speeding' && overSpeed <= 18;
    const minorLights = stopCtx.reason === 'no_lights' && stopCtx.lightingContext !== 'tunnel';
    const eligibleForWarning =
      radarDiscountMult === 0 ||
      (hasValidLicense &&
        maxPromile < 0.2 &&
        latestDrug?.overallOutcome !== 'POS' &&
        !refusedBreath &&
        !car?.isStolenUnregistered &&
        (minorSpeeding || minorLights) &&
        (attitude === 'calm' || attitude === 'explain') &&
        Math.random() < (attitude === 'calm' ? 0.55 : 0.3));

    if (eligibleForWarning) {
      finalizeStop({
        outcome: 'warning',
        chosenAttitude: attitude,
        chosenDoc,
        refusedTest: refusedBreath,
        outcomeTitle:
          radarDiscountMult === 0
            ? 'Odstąpiono od ukarania (nieczytelne zdjęcia radarowe)'
            : 'Zakończono pouczeniem (0 zł · 0 pkt)',
        outcomeSubtitle:
          radarDiscountMult === 0
            ? 'Funkcjonariusz uwzględnił zastrzeżenie do nieczytelnych dowodów i odstąpił od mandatu.'
            : 'Dokumenty w porządku i kulturalna postawa — zakończono na pouczeniu.',
        closingLine:
          radarDiscountMult === 0
            ? '„Faktycznie rejestracja na obu kadrach jest nieczytelna — odstępuję od ukarania. Szerokiej drogi.”'
            : '„Dokumenty się zgadzają, zachował się Pan wzorowo — dzisiaj pouczenie. Proszę zwolnić!”',
      });
      return;
    }

    // Check serious arrest/custody grounds (Alcohol >= 0.20‰, Drug POS, Ban, Stolen, Refused Sobriety)
    const isSeriousCustody =
      maxPromile >= 0.2 ||
      latestDrug?.overallOutcome === 'POS' ||
      Boolean(activeBan) ||
      Boolean(car?.isStolenUnregistered) ||
      refusedBreath;

    if (isSeriousCustody) {
      let modifier = 1.0;
      if (attitude === 'hostile') modifier += 0.2;
      if (chosenDoc === 'bluff') modifier += 0.22;
      if (refusedBreath) modifier += 0.25;
      if (chosenDoc === 'admit_ban' || chosenDoc === 'admit_suspended') modifier -= 0.15;

      const promileTxt = maxPromile >= 0.2 ? `${maxPromile.toFixed(2).replace('.', ',')}‰` : '';
      const title =
        maxPromile >= 0.2
          ? `AlcoSensor wykazał ${promileTxt} — Zatrzymanie i konwój na Komendę`
          : latestDrug?.overallOutcome === 'POS'
            ? 'Pozytywny wynik WipeAlyser — Zatrzymanie i konwój'
            : refusedBreath
              ? 'Odmowa badania alkomatem — Doprowadzenie na Komendę'
              : activeBan
                ? 'Złamanie sądowego zakazu prowadzenia (Art. 244 KK)'
                : 'Pojazd zabezpieczony — Konwój na Komendę';

      finalizeStop({
        outcome: 'standard',
        chosenAttitude: attitude,
        chosenDoc,
        refusedTest: refusedBreath,
        fineModifierMult: modifier,
        outcomeTitle: title,
        outcomeSubtitle:
          'Wobec ujawnionego czynu zabronionego pojazd zostaje zabezpieczony, a zatrzymany podlega doprowadzeniu na Komendę Policji.',
        closingLine:
          '„Proszę opuścić pojazd. Zakładam kajdanki i przewozimy Pana radiowozem na Komendę Miejską Policji.”',
        offerTransport: true,
        handcuffed: attitude === 'hostile' || refusedBreath || maxPromile >= 0.5 || Boolean(activeBan),
      });
      return;
    }

    // Standard Mandat Karny Offer -> Player chooses Przyjmuję / Nie przyjmuję!
    let mult = radarDiscountMult;
    if (attitude === 'calm') mult -= 0.1;
    if (chosenDoc === 'admit_no_license' || chosenDoc === 'admit_suspended') mult -= 0.15;
    if (attitude === 'hostile') mult += 0.2;
    if (chosenDoc === 'bluff') mult += 0.22;
    mult = Math.max(0.5, mult);

    let baseAmount = 300;
    let basePoints = 3;
    let desc = 'Wykroczenie w ruchu drogowym';
    let shouldExit = false;

    if (stopCtx.reason === 'speeding' && speedTicketPreview) {
      baseAmount = speedTicketPreview.finalFine;
      basePoints = speedTicketPreview.penaltyPoints;
      desc = `Przekroczenie dopuszczalnej prędkości o ${overSpeed} km/h (${stopCtx.speedKmh}/${stopCtx.speedLimitKmh} km/h)`;
    } else if (stopCtx.reason === 'no_lights') {
      baseAmount = stopCtx.lightingContext === 'tunnel' ? 300 : stopCtx.lightingContext === 'night' ? 300 : 100;
      basePoints = stopCtx.lightingContext === 'day' ? 2 : 6;
      desc =
        stopCtx.lightingContext === 'tunnel'
          ? 'Jazda bez wymaganych świateł w tunelu'
          : 'Jazda bez wymaganych świateł zewnętrznych';
    } else if (!hasValidLicense) {
      baseAmount = 1500;
      basePoints = 0;
      desc = hasSuspendedLicense
        ? 'Kierowanie pojazdem na zatrzymanym prawie jazdy'
        : 'Kierowanie pojazdem bez uprawnień Kat. B';
      shouldExit = true;
    } else if (stopCtx.reason === 'no_ac') {
      baseAmount = 600;
      basePoints = 0;
      desc = 'Brak wymaganych dokumentów / polisy pojazdu podczas kontroli';
    }

    // Deduplicate check: prevent issuing the same ticket twice
    const ps = getPoliceSystemState(save);
    if (ps.issuedMandaty.some((m) => m.offenseKey === offenseKey)) {
      finalizeStop({
        outcome: 'warning',
        chosenAttitude: attitude,
        chosenDoc,
        outcomeTitle: 'Mandat za to wykroczenie został już wystawiony',
        outcomeSubtitle: 'System nie zezwala na ponowne ukaranie za to samo zdarzenie.',
        closingLine: '„Ten mandat figuruje już w systemie — może Pan odjechać.”',
      });
      return;
    }

    const finalAmount = Math.max(100, Math.round((baseAmount * mult) / 50) * 50);
    setPendingMandatOffer({
      offenseKey,
      offenseDescription: desc,
      amountPln: finalAmount,
      penaltyPoints: basePoints,
      shouldExitCar: shouldExit,
    });
    setOfficerLine(
      `Za stwierdzone wykroczenie (${desc}) proponuję mandat karny w wysokości ${formatPLN(finalAmount)} oraz ${basePoints} pkt karnych. Czy przyjmuje Pan mandat?`
    );
    setStage('mandat_offer');
  };

  const handleAcceptMandat = () => {
    if (!pendingMandatOffer) return;
    const res = issueGraphicalMandat(save, {
      offenseKey: pendingMandatOffer.offenseKey,
      carId: car?.id || 'car_unknown',
      carBrandModel: stopCtx.carLabel,
      carData: car ? `${car.year} · ${car.config.hp} KM · ${car.config.engineLabel}` : 'Samochód osobowy Kat. B',
      plateNumber: car?.plateNumber || 'WA 00000',
      offenseDescription: pendingMandatOffer.offenseDescription,
      location: stopCtx.locationLabel,
      amountPln: pendingMandatOffer.amountPln,
      penaltyPoints: pendingMandatOffer.penaltyPoints,
      officerName,
      paymentType: paymentChoice,
      cashOrBankSource: paymentSource,
      radar: radarEvidence ?? undefined,
      breathTests: breathRecords,
      drugTest: drugRecord ?? undefined,
    });
    setIssuedMandatModal({
      mandat: res.mandat,
      nextState: res.nextState,
      shouldExitCar: pendingMandatOffer.shouldExitCar,
    });
  };

  const handleRefuseMandatToCourt = () => {
    const desc =
      pendingMandatOffer?.offenseDescription || getReasonHeadline(stopCtx);
    const amount =
      pendingMandatOffer?.amountPln || speedTicketPreview?.finalFine || 500;
    const points =
      pendingMandatOffer?.penaltyPoints || speedTicketPreview?.penaltyPoints || 4;

    const courtRes = refuseMandatToCourt(save, {
      offenseKey,
      carBrandModel: stopCtx.carLabel,
      plateNumber: car?.plateNumber || 'WA 00000',
      offenseDescription: desc,
      location: stopCtx.locationLabel,
      proposedAmountPln: amount,
      penaltyPoints: points,
      officerName,
      playerStatement:
        playerStatement.trim() ||
        'Nie zgadzam się z ustaleniami kontroli i odmawiam przyjęcia mandatu — wnoszę o skierowanie sprawy do sądu.',
      radar: radarEvidence ?? undefined,
      breathTests: breathRecords,
      drugTest: drugRecord ?? undefined,
    });

    setOfficerLine(
      `Przyjąłem odmowę przyjęcia mandatu. Zabezpieczyliśmy pomiary, zdjęcia i Pana wyjaśnienia — sprawa ${courtRes.courtCase.caseNumber} trafiła do sądu mSĄD.`
    );
    setFinalResult({
      nextState: courtRes.nextState,
      message: `⚖️ Odmówiłeś przyjęcia mandatu — sprawa ${courtRes.courtCase.caseNumber} wraz z dowodami trafiła do mSĄD.`,
      shouldExitCar: Boolean(pendingMandatOffer?.shouldExitCar),
      fineTotal: 0,
      pointsAdded: 0,
      severity: 'warn',
      outcomeTitle: `Wniosek o ukaranie w mSĄD (${courtRes.courtCase.caseNumber})`,
      outcomeSubtitle:
        'Mandat NIE został przyjęty. Zdjęcia, pomiary urządzeń oraz Twoje wyjaśnienia przekazano do Sądu.',
    });
    setStage('outcome');
  };

  const activeStepNum =
    stage === 'approach'
      ? 1
      : stage === 'radar_check' || stage === 'documents' || stage === 'cepik_scan'
        ? 2
        : stage === 'sobriety' || stage === 'drug_scan'
          ? 3
          : 4;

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
        <div className="relative h-40 sm:h-44 w-full shrink-0 overflow-hidden border-b border-slate-800 bg-slate-950">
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
            <rect x="0" y="0" width="640" height="82" fill="url(#stopSky)" />
            <path
              d="M0 82 L0 56 L36 56 L36 42 L74 42 L74 60 L122 60 L122 36 L168 36 L168 62 L240 62 L240 48 L292 48 L292 64 L380 64 L380 44 L434 44 L434 62 L515 62 L515 40 L578 40 L578 58 L640 58 L640 82 Z"
              fill={stopCtx.isNight ? '#091022' : '#1e293b'}
            />
            <rect x="0" y="76" width="640" height="16" fill={stopCtx.isNight ? '#111d16' : '#1e3a29'} />
            <rect x="0" y="84" width="640" height="4" fill="#64748b" />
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
            <ellipse cx="176" cy="118" rx="95" ry="44" fill="url(#blueGlow)">
              <animate attributeName="opacity" values="0.85;0.08;0.85" dur="0.55s" repeatCount="indefinite" />
            </ellipse>
            <ellipse cx="196" cy="118" rx="95" ry="44" fill="url(#redGlow)">
              <animate attributeName="opacity" values="0.08;0.85;0.08" dur="0.55s" repeatCount="indefinite" />
            </ellipse>
            <g transform="translate(88, 102)">
              <rect x="0" y="6" width="156" height="38" rx="10" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
              <rect x="6" y="21" width="144" height="10" rx="2" fill="#1d4ed8" />
              <rect x="34" y="10" width="76" height="28" rx="6" fill="#0f172a" />
              <rect x="44" y="13" width="52" height="22" rx="4" fill="#e2e8f0" />
              <text x="70" y="27" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#1e3a8a" fontFamily="monospace">
                POLICJA
              </text>
              <rect x="64" y="13" width="6" height="11" rx="2" fill="#3b82f6">
                <animate attributeName="opacity" values="1;0.25;1" dur="0.55s" repeatCount="indefinite" />
              </rect>
              <rect x="70" y="13" width="6" height="11" rx="2" fill="#ef4444">
                <animate attributeName="opacity" values="0.25;1;0.25" dur="0.55s" repeatCount="indefinite" />
              </rect>
            </g>
            <g
              style={{
                transform: `translate(${340 + playerCarOffsetX}px, 101px)`,
                transition: 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect x="4" y="10" width="160" height="40" rx="12" fill="#020617" opacity="0.45" />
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
              <rect x="34" y="10" width="84" height="30" rx="7" fill="#0f172a" opacity="0.86" />
              <rect x="52" y="13" width="46" height="24" rx="4" fill={stopCtx.carColor || '#38bdf8'} opacity="0.88" />
            </g>
            <g
              style={{
                transform: `translate(${officerSvgX}px, 86px)`,
                transition: 'transform 750ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect x="-8" y="4" width="16" height="12" rx="5" fill="#1e3a8a" stroke="#0f172a" strokeWidth="1" />
              <rect x="-6" y="6" width="12" height="8" rx="3" fill="#eab308" />
              <circle cx="0" cy="8" r="5.5" fill="#0f172a" />
              <circle cx="0" cy="7.5" r="4" fill="#1d4ed8" />
            </g>
          </svg>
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
              02. Radar i CEPIK
            </span>
            <span aria-hidden="true">·</span>
            <span className={activeStepNum === 3 ? 'text-sky-300 font-semibold' : activeStepNum > 3 ? 'text-emerald-400' : ''}>
              {drugGrounds.required ? '03. AlcoSensor / WipeAlyser' : '03. Badanie trzeźwości'}
            </span>
            <span aria-hidden="true">·</span>
            <span className={activeStepNum === 4 ? 'text-sky-300 font-semibold' : ''}>
              04. Mandat / Sąd
            </span>
          </div>
          <div className="font-mono text-slate-400">
            {stopCtx.carLabel} · {stopCtx.speedKmh} km/h
          </div>
        </div>

        {/* BODY CONTENT */}
        <div className="p-5 overflow-y-auto space-y-4">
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
            <p className="text-sm leading-relaxed text-slate-100 bg-slate-900/70 border border-slate-800 rounded-xl px-4 py-3">
              „{officerLine}”
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 border-b border-slate-800/80 pb-3">
            <span>
              Kierowca: <strong className="text-slate-200">{save.playerName}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Prawo jazdy:{' '}
              <strong
                className={
                  hasValidLicense ? 'text-emerald-400' : activeBan ? 'text-rose-400' : 'text-amber-300'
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

          {/* STAGE 1: APPROACH */}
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
                    <span className="text-[11px] text-amber-300/90">Nerwowa reakcja → AlcoSensor & WipeAlyser</span>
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
                    Porażka oznacza zarzut Art. 178b KK (+3 000 zł, +15 pkt karnych) i kajdanki.
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* STAGE 1B: HANDHELD RADAR & 1-2 PHOTO EVIDENCE */}
          {stage === 'radar_check' && radarEvidence && (
            <HandheldRadarPanel
              evidence={radarEvidence}
              carLabel={stopCtx.carLabel}
              onAcceptMeasurement={() => {
                setOfficerLine('Przyjęto pomiar z radaru. Teraz proszę o dokumenty do kontroli w CEPIK.');
                setStage('documents');
              }}
              onContestResolved={({ updatedEvidence, discountMult, note }) => {
                setRadarEvidence(updatedEvidence);
                setRadarDiscountMult(discountMult);
                setOfficerLine(note);
              }}
              onRefuseMandat={() => {
                setRefuseMode(true);
                setStage('mandat_offer');
              }}
            />
          )}

          {/* STAGE 2: DOCUMENTS & CEPIK */}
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
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleDocumentChoice(
                          activeBan
                            ? 'admit_ban'
                            : hasSuspendedLicense
                              ? 'admit_suspended'
                              : 'admit_no_license'
                        )
                      }
                      className="min-h-[48px] w-full text-left rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-4 py-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-amber-200">
                          {activeBan
                            ? 'Przyznaj się szczerze: „Mam sądowy zakaz prowadzenia”'
                            : hasSuspendedLicense
                              ? 'Przyznaj się: „Mam zatrzymane prawo jazdy”'
                              : 'Przyznaj się szczerze: „Nie mam prawa jazdy”'}
                        </span>
                        <span className="text-[11px] text-emerald-300">-15% kary za współpracę</span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDocumentChoice('bluff')}
                      className="min-h-[48px] w-full text-left rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 px-4 py-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-rose-200">
                          Próbuj ukryć brak uprawnień („Zapomniałem portfela”)
                        </span>
                        <span className="text-[11px] text-rose-300">CEPIK wykryje · +22% kary</span>
                      </div>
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
                      <span className="text-[11px] text-rose-300">Ryzyko Art. 229 KK</span>
                    </div>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* MICRO-STAGE: CEPIK SCAN */}
          {stage === 'cepik_scan' && (
            <div className="rounded-xl border border-sky-500/35 bg-sky-950/30 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-sky-300">
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 animate-pulse" />
                  Sprawdzanie danych w systemie KSIP / CEPIK...
                </span>
                <span className="font-mono">ŁĄCZENIE</span>
              </div>
              <div className="space-y-1 text-xs font-mono text-slate-300">
                {cepikNotes.map((note, idx) => (
                  <div key={idx}>{note}</div>
                ))}
              </div>
            </div>
          )}

          {/* STAGE 3A: ALCOSENSOR iBLOW */}
          {stage === 'sobriety' && (
            <div className="space-y-3">
              <AlcoSensorDevice
                intoxicationLevel={save.intoxicationLevel || 0}
                currentTimeMinutes={save.currentTimeMinutes}
                onAdvanceGameMinutes={onAdvanceGameMinutes}
                onResultReady={(records, maxProm) => {
                  setBreathRecords(records);
                  setHighestPromile(maxProm);
                }}
                onRefuseBlow={() => {
                  setRefusedSobriety(true);
                  prepareMandatOrOutcome(docAction, true, breathRecords, 0, drugRecord);
                }}
                onGoToStation={() => {
                  if (onTransportToStation) {
                    const logged = logControlWarningOrEvent(save, {
                      offenseKey,
                      locationLabel: stopCtx.locationLabel,
                      officerName,
                      carLabel: stopCtx.carLabel,
                      plateNumber: car?.plateNumber || 'WA 00000',
                      reason: 'Skierowanie na badanie na Komendzie Policji',
                      radar: radarEvidence ?? undefined,
                      breathTests: breathRecords,
                      drugTest: drugRecord ?? undefined,
                      resolution: 'arrest_station',
                      summaryText: 'Przewiezienie na Komendę na wniosek z kontroli.',
                    });
                    onTransportToStation({
                      nextState: logged,
                      reason: getReasonHeadline(stopCtx),
                      officerName,
                      handcuffed: false,
                      carLabel: stopCtx.carLabel,
                      plateNumber: car?.plateNumber || 'WA 00000',
                    });
                  } else {
                    setRefusedSobriety(true);
                    prepareMandatOrOutcome(docAction, true, breathRecords, 0, drugRecord);
                  }
                }}
              />

              {breathRecords.length > 0 && (
                <div className="space-y-2.5">
                  {drugGrounds.required ? (
                    <>
                      <div className="rounded-xl border border-amber-500/40 bg-amber-950/35 px-3 py-2 text-xs text-amber-100">
                        <strong className="text-amber-300">Przesłanka do testu WipeAlyser:</strong>{' '}
                        {drugGrounds.reasons.join(' · ')}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setOfficerLine(
                            `Wobec wyraźnych przesłanek (${drugGrounds.headline}) proszę teraz wykonać test narkotykowy śliny na urządzeniu WipeAlyser.`
                          );
                          setStage('drug_scan');
                        }}
                        className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-sky-500 cursor-pointer"
                      >
                        Przejdź do narkotestera WipeAlyser
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        prepareMandatOrOutcome(docAction, false, breathRecords, highestPromile, drugRecord)
                      }
                      className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-500 cursor-pointer"
                    >
                      Zakończ pomiary i przejdź do decyzji
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STAGE 3B: WIPEALYSER DRUG TEST (ONLY WHEN FACTUAL GROUNDS EXIST) */}
          {stage === 'drug_scan' && (
            <div className="space-y-3">
              {drugGrounds.reasons.length > 0 && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-100 space-y-1">
                  <div className="font-bold text-amber-300">
                    Uzasadnienie użycia narkotestera przez patrol:
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-amber-100/90">
                    {drugGrounds.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
              <WipeAlyserDevice
                save={save}
                onComplete={(rec) => {
                  setDrugRecord(rec);
                }}
              />
              {drugRecord && (
                <button
                  type="button"
                  onClick={() =>
                    prepareMandatOrOutcome(docAction, false, breathRecords, highestPromile, drugRecord)
                  }
                  className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-sky-500 cursor-pointer"
                >
                  Przejdź do decyzji funkcjonariusza
                </button>
              )}
            </div>
          )}

          {/* STAGE 4A: MANDAT KARNY OFFER (PRZYJMUJĘ / NIE PRZYJMUJĘ) */}
          {stage === 'mandat_offer' && (
            <div className="space-y-3 rounded-2xl border border-sky-500/40 bg-slate-900/90 p-4">
              {!refuseMode && pendingMandatOffer ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                        Rozstrzygnięcie mandatowe
                      </p>
                      <h4 className="text-sm font-bold text-white">
                        {pendingMandatOffer.offenseDescription}
                      </h4>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-lg font-black text-rose-400 tabular-nums">
                        {formatPLN(pendingMandatOffer.amountPln)}
                      </div>
                      <div className="text-[11px] text-amber-300 tabular-nums">
                        +{pendingMandatOffer.penaltyPoints} pkt karnych
                      </div>
                    </div>
                  </div>

                  {/* Payment choice */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-400">Forma mandatu:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentChoice('gotówkowy');
                        setPaymentSource('cash');
                      }}
                      className={`rounded-lg px-2.5 py-1 font-bold ${
                        paymentChoice === 'gotówkowy' && paymentSource === 'cash'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Gotówkowy ({formatPLN(save.cashBalance || 0)})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentChoice('gotówkowy');
                        setPaymentSource('bank');
                      }}
                      className={`rounded-lg px-2.5 py-1 font-bold ${
                        paymentChoice === 'gotówkowy' && paymentSource === 'bank'
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Karta / Bank ({formatPLN(typeof save.bankBalance === 'number' ? save.bankBalance : save.balance)})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentChoice('kredytowany')}
                      className={`rounded-lg px-2.5 py-1 font-bold ${
                        paymentChoice === 'kredytowany'
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Kredytowany (14 dni)
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
                    <button
                      type="button"
                      onClick={handleAcceptMandat}
                      className="rounded-xl bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white transition hover:bg-emerald-500"
                    >
                      Przyjmuję mandat
                    </button>
                    <button
                      type="button"
                      onClick={() => setRefuseMode(true)}
                      className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-3 text-xs font-extrabold text-rose-200 transition hover:bg-rose-500/25"
                    >
                      Nie przyjmuję mandatu
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
                      Odmowa przyjęcia mandatu — Postępowanie Sądowe (mSĄD)
                    </p>
                    <p className="text-xs text-slate-300 mt-1">
                      Zapisz swoje wyjaśnienia do wniosku o ukaranie. Wszystkie zdjęcia, pomiary prędkości i wyniki urządzeń trafią jako materiał dowodowy do sądu.
                    </p>
                  </div>
                  <textarea
                    rows={3}
                    value={playerStatement}
                    onChange={(e) => setPlayerStatement(e.target.value)}
                    placeholder="Wpisz swoje wyjaśnienia do protokołu sądowego..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleRefuseMandatToCourt}
                      className="flex-1 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-rose-500"
                    >
                      Potwierdź odmowę i skieruj sprawę do mSĄD
                    </button>
                    {pendingMandatOffer && (
                      <button
                        type="button"
                        onClick={() => setRefuseMode(false)}
                        className="rounded-xl bg-slate-800 px-3 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-700"
                      >
                        Wróć
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STAGE 4B: FINAL OUTCOME SUMMARY */}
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

              {finalResult.offerTransport && onTransportToStation ? (
                <button
                  type="button"
                  onClick={() =>
                    onTransportToStation({
                      nextState: finalResult.nextState,
                      reason: finalResult.outcomeTitle,
                      officerName,
                      handcuffed: Boolean(finalResult.handcuffed),
                      carLabel: stopCtx.carLabel,
                      plateNumber: car?.plateNumber || 'WA 00000',
                      breathReadingLabel:
                        breathRecords.length > 0
                          ? breathRecords.map((b) => `${b.formatted}‰`).join(' -> ')
                          : undefined,
                      drugSummaryLabel: drugRecord?.overallOutcome,
                    })
                  }
                  className="min-h-[46px] w-full rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm px-5 py-2.5 transition-colors cursor-pointer"
                >
                  Rozpocznij doprowadzenie radiowozem na Komendę Policji
                </button>
              ) : (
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
              )}
            </div>
          )}
        </div>
      </div>

      {/* Graphical Mandat Karny Document Modal when player accepts */}
      {issuedMandatModal && (
        <MandatDocumentModal
          mandat={issuedMandatModal.mandat}
          playStampSound
          onSaveToDocuments={(mId) => {
            const ps = getPoliceSystemState(issuedMandatModal.nextState);
            const updatedMandaty = ps.issuedMandaty.map((m) =>
              m.id === mId ? { ...m, savedToDocuments: true } : m
            );
            const updatedCurrent =
              issuedMandatModal.mandat.id === mId
                ? { ...issuedMandatModal.mandat, savedToDocuments: true }
                : issuedMandatModal.mandat;
            setIssuedMandatModal({
              ...issuedMandatModal,
              mandat: updatedCurrent,
              nextState: {
                ...issuedMandatModal.nextState,
                policeSystem: {
                  ...ps,
                  issuedMandaty: updatedMandaty,
                },
              },
            });
          }}
          onClose={() => {
            const done = issuedMandatModal;
            setIssuedMandatModal(null);
            onComplete({
              nextState: done.nextState,
              message: `📄 Przyjęto mandat ${done.mandat.series} ${done.mandat.number} (${formatPLN(done.mandat.amountPln)}, +${done.mandat.penaltyPoints} pkt).`,
              shouldExitCar: done.shouldExitCar,
              severity: 'warn',
            });
          }}
        />
      )}
    </div>
  );
};
