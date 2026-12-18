import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Undo2,
  Zap,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import {
  createInitialBorderStats,
  getWholesaleLoads,
  getWholesaleTotals,
} from '../game/borderAndWholesale';
import { markPlayerWantedByPolice } from '../game/engine';
import { initiateHeavyArrestProcedure } from '../game/justiceSystem';
import type { SaveGame } from '../game/types';

interface BorderCheckpointModalProps {
  save: SaveGame;
  direction: 'eastbound' | 'westbound';
  onUpdateSave: (next: SaveGame) => void;
  onPassThrough: () => void;
  onTurnBack: () => void;
  onEscapeThrough: () => void;
  onToast: (tone: 'ok' | 'err', text: string) => void;
}

type ModalPhase = 'documents' | 'pullover' | 'scanning' | 'result';

export const BorderCheckpointModal: React.FC<BorderCheckpointModalProps> = ({
  save,
  direction,
  onUpdateSave,
  onPassThrough,
  onTurnBack,
  onEscapeThrough,
  onToast,
}) => {
  const [phase, setPhase] = useState<ModalPhase>('documents');
  const [scanProgress, setScanProgress] = useState(0);
  const [resultOutcome, setResultOutcome] = useState<{
    tone: 'ok' | 'warn' | 'err';
    title: string;
    detail: string;
    canPass: boolean;
    arrested?: boolean;
  } | null>(null);

  const loads = useMemo(() => getWholesaleLoads(save), [save]);
  const totals = useMemo(() => getWholesaleTotals(save), [save]);
  const hasWholesale = totals.totalKg > 0;
  const isWanted = Boolean(save.legal?.wantedByPolice);

  const bribeAmountPln = Math.max(
    25000,
    Math.min(120000, Math.round((totals.totalKg || 2) * 14000 / 5000) * 5000)
  );
  const canAffordBribe = (save.cashBalance || 0) >= bribeAmountPln;

  // Base random inspection probability:
  // Normal clean cars: 18% eastbound / 10% westbound
  // Wholesale cargo increases pull-over chance realistically based on kg!
  const pullOverChancePct = useMemo(() => {
    const base = direction === 'eastbound' ? 20 : 12;
    const bonus = direction === 'eastbound' ? totals.maxPullOverBonusPct : Math.round(totals.maxPullOverBonusPct * 0.5);
    return Math.min(82, base + bonus);
  }, [direction, totals.maxPullOverBonusPct]);

  useEffect(() => {
    if (phase !== 'scanning') return;
    setScanProgress(0);
    const start = Date.now();
    const durationMs = 3100;
    const timer = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((Date.now() - start) / durationMs) * 100));
      setScanProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        finishFullInspection();
      }
    }, 60);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const recordCrossing = (base: SaveGame): SaveGame => {
    const prev = base.borderCrossingStats || createInitialBorderStats();
    return {
      ...base,
      borderCrossingStats: {
        ...prev,
        totalCrossings: prev.totalCrossings + 1,
      },
    };
  };

  const handlePresentDocuments = () => {
    if (isWanted) {
      const next = initiateHeavyArrestProcedure(recordCrossing(save), {
        crimeKind: 'smuggling',
        crimeTitle: 'Zatrzymanie poszukiwanego na Przejściu Granicznym Wschód',
        charges: [
          'Poszukiwanie listem gończym / status POSZUKIWANY podczas kontroli granicznej',
          ...(hasWholesale ? [`Posiadanie i próba przemytu ${totals.totalKg} kg substancji nielegalnych`] : []),
        ],
        seizedEvidence: [
          'Dokumenty zatrzymane w systemie SIS / Straży Granicznej',
          ...(hasWholesale ? loads.map((l) => `${l.label} (${l.kg} kg)`) : []),
        ],
        confiscatedCash: 0,
        basePrisonDays: hasWholesale ? 240 + Math.round(totals.totalKg * 25) : 90,
        baseFineAmount: hasWholesale ? 35000 + Math.round(totals.totalKg * 9000) : 12000,
        severity: hasWholesale ? 'drug_possession_large' : 'car_theft',
        evidenceStrength: 'strong',
      });
      onUpdateSave({
        ...next,
        wholesaleContraband: [],
      });
      setResultOutcome({
        tone: 'err',
        title: 'Alarm SIS — zatrzymanie na granicy!',
        detail:
          'System Straży Granicznej wykrył, że jesteś poszukiwany przez Policję. Funkcjonariusze natychmiast zablokowali szlaban i przejęli pojazd.',
        canPass: false,
        arrested: true,
      });
      setPhase('result');
      return;
    }

    const roll = Math.random() * 100;
    if (roll < pullOverChancePct) {
      setPhase('pullover');
      return;
    }

    onUpdateSave(recordCrossing(save));
    setResultOutcome({
      tone: 'ok',
      title: 'Dokumenty sprawdzone — szlaban otwarty!',
      detail:
        direction === 'eastbound'
          ? hasWholesale
            ? `Udało się! Funkcjonariusz wbił pieczątkę i nie skierował Cię na wyrywkową rewizję. Jedź prosto 2,2 km do Magazynu Odbioru (${totals.totalKg} kg)!`
            : 'Straż Graniczna zakończyła krótką kontrolę dokumentów. Szerokiej drogi za granicą!'
          : 'Kontrola powrotna zakończona pomyślnie. Witamy z powrotem w kraju!',
      canPass: true,
    });
    setPhase('result');
  };

  const finishFullInspection = () => {
    if (!hasWholesale) {
      onUpdateSave(recordCrossing(save));
      setResultOutcome({
        tone: 'ok',
        title: 'Kontrola szczegółowa zakończona — pojazd czysty',
        detail:
          'Funkcjonariusze KAS prześwietlili bagażnik skanerem RTG i sprawdzili schowki. Brak nielegalnych towarów — możesz jechać dalej.',
        canPass: true,
      });
      setPhase('result');
      return;
    }

    const detectRoll = Math.random() * 100;
    if (detectRoll < totals.effectiveDetectionPct) {
      // CAUGHT with wholesale contraband!
      const prevStats = save.borderCrossingStats || createInitialBorderStats();
      const baseAfterStat: SaveGame = {
        ...recordCrossing(save),
        wholesaleContraband: [],
        borderCrossingStats: {
          ...prevStats,
          totalCrossings: prevStats.totalCrossings + 1,
          caughtCount: prevStats.caughtCount + 1,
        },
        events: [
          {
            id: `evt_border_caught_${Date.now()}`,
            date: save.currentDate,
            title: `🚨 WPADKA NA GRANICY: ${totals.totalKg} kg`,
            description: `Straż Graniczna i KAS ujawniły hurtowy transport (${totals.totalKg} kg) podczas wyrywkowej rewizji w Zatoce Kontroli Szczegółowej.`,
            tone: 'negative',
            amount: -totals.totalCostPln,
          },
          ...(save.events || []).slice(0, 60),
        ],
      };
      const next = initiateHeavyArrestProcedure(baseAfterStat, {
        crimeKind: 'smuggling',
        crimeTitle: `Przemyt hurtowy (${totals.totalKg} kg) — Przejście Graniczne Wschód`,
        charges: [
          `Usiłowanie przemytu hurtowego (${totals.totalKg} kg substancji nielegalnych) przez granicę państwową`,
          'Posiadanie znacznej ilości substancji zakazanych w celu wprowadzenia do obrotu',
        ],
        seizedEvidence: loads.map(
          (l) => `${l.label} (${l.kg} kg${l.concealed ? ', ukryte w podwójnym dnie' : ''})`
        ),
        confiscatedCash: 0,
        basePrisonDays: Math.min(900, 180 + Math.round(totals.totalKg * 48)),
        baseFineAmount: Math.round(30000 + totals.totalKg * 12000),
        severity: 'drug_possession_large',
        evidenceStrength: 'strong',
        smugglingCargoKg: totals.totalKg,
      });
      onUpdateSave(next);
      onToast('err', `🚨 Kontrola wykryła ${totals.totalKg} kg w bagażniku! Towar skonfiskowany.`);
      setResultOutcome({
        tone: 'err',
        title: `Wykryto ${totals.totalKg} kg kontrabandy!`,
        detail:
          'Skaner RTG i celnik znaleźli ukryty ładunek. Towar został skonfiskowany, a funkcjonariusze wszczęli ciężką procedurę karną za przemyt hurtowy.',
        canPass: false,
        arrested: true,
      });
      setPhase('result');
      return;
    }

    // CLEARED despite full search!
    onUpdateSave({
      ...recordCrossing(save),
      events: [
        {
          id: `evt_border_luck_${Date.now()}`,
          date: save.currentDate,
          title: `🍀 Cudem przeszedłeś rewizję na granicy (${totals.totalKg} kg)!`,
          description:
            'Celnik zajrzał do bagażnika i skanera, ale nie wykrył ukrytej partii. Droga do Magazynu Odbioru stoi otworem!',
          tone: 'positive',
        },
        ...(save.events || []).slice(0, 60),
      ],
    });
    setResultOutcome({
      tone: 'warn',
      title: 'Cudem nic nie znaleźli!',
      detail: `Celnik przeszukał torby i podwozie, ale${totals.allConcealed ? ' dzięki podwójnemu dnu i folii antyzapachowej' : ' przy ogromnym szczęściu'} przeoczył Twój ładunek (${totals.totalKg} kg). Jedź prosto 2,2 km do Magazynu Odbioru!`,
      canPass: true,
    });
    setPhase('result');
  };

  const handleBribe = () => {
    if (!canAffordBribe) return;
    const successChance = totals.totalKg >= 8 ? 38 : totals.totalKg >= 5 ? 48 : 56;
    const ok = Math.random() * 100 < successChance;
    const prevStats = save.borderCrossingStats || createInitialBorderStats();

    if (ok) {
      onUpdateSave({
        ...recordCrossing(save),
        cashBalance: Math.round(((save.cashBalance || 0) - bribeAmountPln) * 100) / 100,
        borderCrossingStats: {
          ...prevStats,
          totalCrossings: prevStats.totalCrossings + 1,
          bribesPaidCount: prevStats.bribesPaidCount + 1,
        },
      });
      onToast('ok', `💵 Łapówka przyjęta (-${formatPLN(bribeAmountPln)}). Szlaban podniesiony!`);
      setResultOutcome({
        tone: 'warn',
        title: 'Celnik przymknął oko',
        detail: `Dyskretna koperta (${formatPLN(bribeAmountPln)}) zadziałała. Funkcjonariusz bez słowa podniósł szlaban — szybko ruszaj do Magazynu Odbioru.`,
        canPass: true,
      });
      setPhase('result');
    } else {
      const next = initiateHeavyArrestProcedure(
        {
          ...recordCrossing(save),
          wholesaleContraband: [],
          borderCrossingStats: {
            ...prevStats,
            totalCrossings: prevStats.totalCrossings + 1,
            caughtCount: prevStats.caughtCount + 1,
          },
        },
        {
          crimeKind: 'smuggling',
          crimeTitle: `Wręczenie łapówki i przemyt hurtowy (${totals.totalKg} kg)`,
          charges: [
            `Próba przekupstwa funkcjonariusza publicznego (${formatPLN(bribeAmountPln)})`,
            `Usiłowanie przemytu hurtowego (${totals.totalKg} kg)`,
          ],
          seizedEvidence: [
            `Gotówka zabezpieczona jako dowód (${formatPLN(bribeAmountPln)})`,
            ...loads.map((l) => `${l.label} (${l.kg} kg)`),
          ],
          confiscatedCash: bribeAmountPln,
          basePrisonDays: Math.min(1000, 260 + Math.round(totals.totalKg * 55)),
          baseFineAmount: Math.round(45000 + totals.totalKg * 14000),
          severity: 'drug_possession_large',
          evidenceStrength: 'strong',
        }
      );
      onUpdateSave(next);
      setResultOutcome({
        tone: 'err',
        title: 'Łapówka odrzucona — zatrzymanie!',
        detail:
          'Funkcjonariusz natychmiast wezwał patrol i nagrał Twoją propozycję na kamerę nasobną. Towar i gotówka zostały zabezpieczone.',
        canPass: false,
        arrested: true,
      });
      setPhase('result');
    }
  };

  const handleEscape = () => {
    const prevStats = save.borderCrossingStats || createInitialBorderStats();
    let next = markPlayerWantedByPolice(
      {
        ...recordCrossing(save),
        borderCrossingStats: {
          ...prevStats,
          totalCrossings: prevStats.totalCrossings + 1,
          escapesCount: prevStats.escapesCount + 1,
        },
        events: [
          {
            id: `evt_border_escape_${Date.now()}`,
            date: save.currentDate,
            title: '🚨 PRZEBICIE SZLABANU NA GRANICY!',
            description:
              'Uciekłeś przed kontrolą Straży Granicznej, przebijając rogatkę. Służby wszczęły ogólnopolski pościg i nadały status POSZUKIWANY!',
            tone: 'negative',
          },
          ...(save.events || []).slice(0, 60),
        ],
      },
      {
        reason: 'Przebicie szlabanu i ucieczka przed kontrolą Straży Granicznej',
        severity: 'car_theft',
        estimatedFine: 45000,
        estimatedPrisonDays: 180,
      }
    );
    onUpdateSave(next);
    onToast('err', '🚨 PRZEBIŁEŚ SZLABAN! Jesteś POSZUKIWANY przez Policję i Straż Graniczną!');
    onEscapeThrough();
  };

  const scanStageText =
    scanProgress < 30
      ? 'Skanowanie podwozia i zbiornika paliwa (RTG)...'
      : scanProgress < 60
        ? 'Otwieranie bagażnika i przegląd toreb...'
        : scanProgress < 85
          ? 'Sprawdzanie schowków, koła zapasowego i boczków drzwi...'
          : 'Końcowa weryfikacja z psem służbowym KAS...';

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3">
      <div className="w-full max-w-lg rounded-2xl border border-sky-500/45 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-950 via-sky-950 to-slate-950 border-b border-sky-500/35 px-4 py-3 flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-sky-300">
              Straż Graniczna & KAS · {direction === 'eastbound' ? 'Wyjazd za granicę' : 'Powrót do kraju'}
            </p>
            <h3 className="font-display text-base font-black text-white">
              🛃 Przejście Graniczne Wschód (E30 / A2)
            </h3>
          </div>
          <span className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-2 py-1 text-[10px] font-black text-amber-200 shrink-0">
            KONTROLA
          </span>
        </div>

        <div className="p-4 space-y-3.5">
          {/* Player trunk status */}
          {hasWholesale && direction === 'eastbound' && (
            <div className="rounded-xl border border-rose-500/45 bg-rose-950/35 px-3 py-2 text-xs text-rose-100 flex items-center justify-between gap-2">
              <span className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                W bagażniku: {totals.totalKg} kg hurt (.onion)
              </span>
              <span className="font-mono text-[11px] font-black text-amber-300 shrink-0">
                Ryzyko rewizji: {pullOverChancePct}%
              </span>
            </div>
          )}

          {phase === 'documents' && (
            <div className="space-y-3">
              <p className="text-sm text-slate-200 leading-relaxed">
                Funkcjonariusz podchodzi do szyby, salutuje i prosi o{' '}
                <strong>dowód osobisty, prawo jazdy oraz dokumenty pojazdu</strong>. W kolejce
                za Tobą stoi kilkanaście samochodów i TIR-ów, a obok w zatoce trwa wyrywkowa
                kontrola szczegółowa.
              </p>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2">
                  <div className="text-slate-400">Ryzyko skierowania na rewizję</div>
                  <div className="font-mono text-sm font-black text-amber-300">{pullOverChancePct}%</div>
                </div>
                <div className="rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2">
                  <div className="text-slate-400">Ukrycie towaru</div>
                  <div className="font-mono text-sm font-black text-sky-300">
                    {!hasWholesale
                      ? 'Brak ładunku'
                      : totals.allConcealed
                        ? 'Podwójne dno ✓'
                        : 'Standardowe torby'}
                  </div>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  onClick={handlePresentDocuments}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white px-4 py-2.5 text-sm font-black cursor-pointer transition"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Pokaż dokumenty
                </button>
                <button
                  type="button"
                  onClick={onTurnBack}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2.5 text-xs font-bold cursor-pointer transition"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  Wycofaj się
                </button>
              </div>
            </div>
          )}

          {phase === 'pullover' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-500/55 bg-amber-950/35 p-3 space-y-1">
                <p className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" />
                  Wyrywkowa kontrola wszystkich rzeczy!
                </p>
                <p className="text-xs text-amber-100/90 leading-relaxed">
                  Funkcjonariusz wskazuje zjazd do <strong>Zatoki Kontroli Szczegółowej</strong>{' '}
                  po lewej stronie: <em>„Proszę zjechać pod skaner RTG, otworzyć bagażnik i wyjąć
                  wszystkie bagaże do rewizji.”</em>
                </p>
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setPhase('scanning')}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white px-4 py-2.5 text-sm font-black cursor-pointer transition"
                >
                  Zjedź na kontrolę szczegółową (rewizja)
                </button>
                {hasWholesale && (
                  <button
                    type="button"
                    disabled={!canAffordBribe}
                    onClick={handleBribe}
                    className={`w-full rounded-xl border px-4 py-2 text-xs font-bold transition ${
                      canAffordBribe
                        ? 'border-emerald-500/55 bg-emerald-950/50 hover:bg-emerald-900/60 text-emerald-200 cursor-pointer'
                        : 'border-slate-800 bg-slate-950 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    💵 Zaproponuj łapówkę ({formatPLN(bribeAmountPln)} gotówki) — duże ryzyko
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleEscape}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/60 bg-rose-950/55 hover:bg-rose-900/65 text-rose-200 px-4 py-2 text-xs font-black cursor-pointer transition"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Gaz w podłogę — przebij szlaban i uciekaj! (POSZUKIWANY)
                </button>
              </div>
            </div>
          )}

          {phase === 'scanning' && (
            <div className="space-y-3 py-2">
              <div className="flex items-center justify-between text-xs font-bold text-sky-200">
                <span>{scanStageText}</span>
                <span className="font-mono">{scanProgress}%</span>
              </div>
              <div className="h-3 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-sky-500 via-amber-400 to-rose-500 transition-all duration-75"
                  style={{ width: `${scanProgress}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-400 text-center">
                Skaner RTG i inspektorzy celni sprawdzają cały pojazd…
              </p>
            </div>
          )}

          {phase === 'result' && resultOutcome && (
            <div className="space-y-3">
              <div
                className={`rounded-xl border p-3.5 space-y-1.5 ${
                  resultOutcome.tone === 'ok'
                    ? 'border-emerald-500/55 bg-emerald-950/40 text-emerald-100'
                    : resultOutcome.tone === 'warn'
                      ? 'border-amber-500/55 bg-amber-950/40 text-amber-100'
                      : 'border-rose-500/55 bg-rose-950/45 text-rose-100'
                }`}
              >
                <p className="text-sm font-black flex items-center gap-2">
                  {resultOutcome.tone === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                  )}
                  {resultOutcome.title}
                </p>
                <p className="text-xs leading-relaxed opacity-95">{resultOutcome.detail}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (resultOutcome.canPass) onPassThrough();
                  else onTurnBack();
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white px-4 py-2.5 text-sm font-black cursor-pointer transition"
              >
                {resultOutcome.canPass ? (
                  <>
                    Jedź dalej <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  'Zamknij i przejdź do postępowania'
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
