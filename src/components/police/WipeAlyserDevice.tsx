import React, { useEffect, useRef, useState } from 'react';
import { gameAudio } from '../../game/audio';
import { evaluateWipeAlyserDrugTest } from '../../game/policeSystem';
import {
  PoliceDrugStripOutcome,
  PoliceDrugSubstanceCode,
  PoliceDrugTestRecord,
  SaveGame,
} from '../../game/types';

interface WipeAlyserDeviceProps {
  save: SaveGame;
  onComplete: (record: PoliceDrugTestRecord) => void;
}

const SUBSTANCES: Array<{ code: PoliceDrugSubstanceCode; label: string; detail: string }> = [
  { code: 'AMP', label: 'Amfetaminy', detail: 'Amfetamina, MDMA' },
  { code: 'MET', label: 'Metamfetaminy', detail: 'Metamfetamina' },
  { code: 'THC', label: 'THC', detail: 'Marihuana, haszysz' },
  { code: 'COC', label: 'Kokaina', detail: 'Kokaina i jej metabolity' },
  { code: 'OPI', label: 'Opiaty', detail: 'Morfina i pochodne opium' },
  { code: 'BZO', label: 'Benzodiazepiny', detail: 'np. alprazolam' },
  { code: 'KET', label: 'Ketamina', detail: 'Ketamina' },
  { code: 'MTD', label: 'Metadon', detail: 'Metadon' },
];

export const WipeAlyserDevice: React.FC<WipeAlyserDeviceProps> = ({ save, onComplete }) => {
  const [stage, setStage] = useState<'prep' | 'waiting' | 'result'>('prep');
  const [controlLineVisible, setControlLineVisible] = useState(false);
  const [testLineVisible, setTestLineVisible] = useState(false);
  const [record, setRecord] = useState<PoliceDrugTestRecord | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleStartTest = () => {
    if (stage !== 'prep') return;
    const computed = evaluateWipeAlyserDrugTest(save);
    setRecord(computed);
    setStage('waiting');
    gameAudio.playWipeAlyserBeep(false);

    const t1 = window.setTimeout(() => {
      setControlLineVisible(true);
    }, 950);

    const t2 = window.setTimeout(() => {
      setTestLineVisible(true);
    }, 1850);

    const t3 = window.setTimeout(() => {
      setStage('result');
      gameAudio.playWipeAlyserBeep(computed.overallOutcome === 'POS');
      onComplete(computed);
    }, 2700);

    timersRef.current.push(t1, t2, t3);
  };

  const renderBadge = (val: PoliceDrugStripOutcome) => {
    if (val === 'POS') {
      return (
        <span className="rounded bg-rose-500/20 px-2 py-0.5 font-mono text-[11px] font-black text-rose-300 border border-rose-500/40">
          POS
        </span>
      );
    }
    if (val === 'INVALID') {
      return (
        <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[11px] font-black text-amber-300 border border-amber-500/40">
          INVALID
        </span>
      );
    }
    return (
      <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-[11px] font-black text-emerald-300 border border-emerald-500/40">
        NEG
      </span>
    );
  };

  const overallPos = record?.overallOutcome === 'POS';
  const overallInv = record?.overallOutcome === 'INVALID';

  return (
    <div className="space-y-3 rounded-2xl border border-sky-500/35 bg-slate-950/85 p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
            Narkotester Ślinowy · WipeAlyser® Drug Test
          </p>
          <h4 className="text-sm font-bold text-white">
            8-panelowe badanie obecności środków odurzających
          </h4>
        </div>
        {record && stage === 'result' && renderBadge(record.overallOutcome)}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[230px_1fr] items-center">
        {/* WipeAlyser blue tester graphic with progressive C / T strips */}
        <div className="relative mx-auto flex h-56 w-56 items-center justify-center rounded-xl bg-white p-2 shadow-inner">
          <div className="relative h-full w-full">
            <img
              src="/assets/aistudio/file_0000000095b0820aaa43490863dc5e32_c60c8019.png"
              alt="Narkotester WipeAlyser"
              className={`h-full w-full object-contain transition-transform duration-500 ${
                stage === 'waiting' ? 'scale-[1.03]' : ''
              }`}
            />

            {/* Liquid wick progress over absorbent pad */}
            {stage === 'waiting' && (
              <div className="pointer-events-none absolute left-[7%] top-[28%] h-[16%] w-[18%] rotate-[19deg] animate-pulse rounded bg-sky-400/35" />
            )}

            {/* Dynamic C / T reading lines aligned inside the white reading window */}
            <div
              className="pointer-events-none absolute left-[43.5%] top-[43%] h-[11%] w-[11%] rotate-[18deg] overflow-hidden rounded-[2px] bg-white/70"
            >
              {/* Control line C */}
              <div
                className={`absolute left-[18%] top-0 bottom-0 w-[2.5px] transition-opacity duration-500 ${
                  controlLineVisible && record?.overallOutcome !== 'INVALID'
                    ? 'bg-rose-600 opacity-95'
                    : 'opacity-0'
                }`}
              />
              {/* Test line T (on competitive assay or visual indicator: red highlight when POS or faint control when NEG) */}
              <div
                className={`absolute right-[20%] top-0 bottom-0 w-[2.5px] transition-opacity duration-500 ${
                  testLineVisible
                    ? overallPos
                      ? 'bg-rose-700 opacity-95'
                      : overallInv
                        ? 'opacity-0'
                        : 'bg-rose-400/50 opacity-75'
                    : 'opacity-0'
                }`}
              />
            </div>

            {stage === 'waiting' && (
              <div className="absolute bottom-2 inset-x-2 rounded bg-slate-950/90 px-2 py-1 text-center text-[10px] font-bold text-sky-300">
                Analiza pasków C / T...
              </div>
            )}
          </div>
        </div>

        {/* Controls + 6-substance panel */}
        <div className="space-y-3">
          {stage === 'prep' && (
            <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/90 p-3 text-xs text-slate-200">
              <p>
                Funkcjonariusz otwiera sterylny próbnik śliny <strong>WipeAlyser®</strong> i prosi o
                przeprowadzenie wymazu z jamy ustnej (AMP, MET, THC, COC, OPI, BZO, KET, MTD).
              </p>
              <button
                type="button"
                onClick={handleStartTest}
                className="w-full rounded-xl bg-sky-600 px-3 py-2.5 text-xs font-extrabold text-white transition hover:bg-sky-500"
              >
                Wykonaj wymaz i uruchom analizę WipeAlyser
              </button>
            </div>
          )}

          {stage === 'waiting' && (
            <div className="space-y-2 rounded-xl border border-sky-500/30 bg-sky-950/30 p-3 text-xs text-sky-200">
              <p className="font-bold">Przygotowanie kasety i migracja buforu przez strefę C/T...</p>
              <div className="flex items-center gap-3 text-[11px]">
                <span className={controlLineVisible ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
                  {controlLineVisible ? '✓ Kreska C widoczna' : '• Oczekiwanie na kreskę C'}
                </span>
                <span className={testLineVisible ? 'text-sky-300 font-bold' : 'text-slate-400'}>
                  {testLineVisible ? '✓ Odczyt linii T' : '• Odczyt strefy T'}
                </span>
              </div>
            </div>
          )}

          {record && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SUBSTANCES.map((s) => (
                <div
                  key={s.code}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-extrabold text-white">{s.code}</span>
                      <span className="text-[11px] font-semibold text-slate-200 truncate">{s.label}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">{s.detail}</div>
                  </div>
                  {stage === 'result' ? (
                    renderBadge(record.results[s.code] ?? 'NEG')
                  ) : (
                    <span className="font-mono text-[10px] text-slate-500">...</span>
                  )}
                </div>
              ))}
            </div>
          )}

          {stage === 'result' && record && record.notes.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 text-[11px] text-slate-300 space-y-1">
              {record.notes.map((n, i) => (
                <div key={i}>• {n}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
