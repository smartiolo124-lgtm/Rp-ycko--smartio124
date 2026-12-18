import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Backpack,
  Banknote,
  BedDouble,
  Coffee,
  CreditCard,
  FastForward,
  Lock,
  Moon,
  Scale,
  ShieldAlert,
  Siren,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { OwnedCar } from '../game/cars';
import { formatGameTime, formatPLN } from '../game/catalog';
import {
  canUsePrivateGarageCarSleep,
  CarSleepOutcome,
  cooperateWithPoliceInPretrial,
  formatLegalRemainingTime,
  getPendingCourtCases,
  getSubstancesState,
  hireDefenseLawyer,
  isNightCarSleepWindow,
  resolveCarPoliceStopAction,
  sleepInCarNight,
  sleepInHomeBed,
} from '../game/engine';
import { submitTemporaryDetentionReleaseMotion } from '../game/justiceSystem';
import { playLiveSfx } from '../game/liveWorld';
import { CAR_SLEEP_TERRAINS } from '../game/realEstate';
import {
  CarSleepTerrainId,
  PretrialDetention,
  SaveGame,
  SubstanceUseHidingPlace,
} from '../game/types';
import { InventoryPanel } from './InventoryView';
import { drawRoundedRect, drawTopDownCar } from './liveSceneCanvas';

function getCarClassFromBody(bodyType: string): 'compact' | 'sedan' | 'suv' | 'sport' {
  if (bodyType === 'suv' || bodyType === 'boxy_suv') return 'suv';
  if (bodyType === 'coupe' || bodyType === 'supercar') return 'sport';
  if (bodyType === 'hatchback') return 'compact';
  return 'sedan';
}

// ============================================================================
// 1. HOME BED SLEEP MODAL
// ============================================================================

interface HomeBedSleepModalProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
}

export const HomeBedSleepModal: React.FC<HomeBedSleepModalProps> = ({
  save,
  onUpdateSave,
  onClose,
  onToast,
}) => {
  const restLevel = Math.round(typeof save.restLevel === 'number' ? save.restLevel : 92);
  const sub = getSubstancesState(save);
  const hasPowderSleepPenalty =
    sub.powderPhaseMinutesLeft > 0 || sub.powderComedownMinutesLeft > 0;

  const handleSleep = (opt: 'nap2h' | 'short5h' | 'full8h') => {
    const res = sleepInHomeBed(save, opt);
    onUpdateSave(res.nextState);
    onToast(hasPowderSleepPenalty ? 'err' : 'ok', res.message);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-indigo-500/40 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <BedDouble className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Łóżko w sypialni
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Godzina: {formatGameTime(save.currentTimeMinutes)} · ⚡ Wypoczęcie:{' '}
                <strong className={restLevel < 40 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                  {restLevel}%
                </strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {hasPowderSleepPenalty && (
          <div className="rounded-xl border border-amber-500/50 bg-amber-50 dark:bg-amber-950/45 px-3 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span>
              Masz biały proszek w organizmie ({sub.powderPhaseMinutesLeft > 0 ? 'faza pobudzenia' : 'zjazd'}). Sen przywróci maksymalnie <strong>45–55%</strong> wypoczęcia, a obudzisz się niewyspany i przygnębiony!
            </span>
          </div>
        )}

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => handleSleep('nap2h')}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-indigo-400/60 hover:bg-slate-100 dark:hover:bg-slate-800/80 p-3.5 text-left flex items-center justify-between transition-colors cursor-pointer"
          >
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Drzemka 2h</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Szybka regeneracja w ciągu dnia</p>
            </div>
            <span className="rounded-lg bg-indigo-500/15 dark:bg-indigo-500/20 border border-indigo-500/40 px-2.5 py-1 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
              +25% ⚡
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSleep('short5h')}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-sky-400/60 hover:bg-slate-100 dark:hover:bg-slate-800/80 p-3.5 text-left flex items-center justify-between transition-colors cursor-pointer"
          >
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Krótki sen 5h</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Solidny odpoczynek i redukcja stresu</p>
            </div>
            <span className="rounded-lg bg-sky-500/15 dark:bg-sky-500/20 border border-sky-500/40 px-2.5 py-1 font-mono text-xs font-bold text-sky-700 dark:text-sky-300">
              +60% ⚡
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSleep('full8h')}
            className="w-full rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 p-3.5 text-left flex items-center justify-between transition-colors cursor-pointer"
          >
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Pełny sen 8h</p>
              <p className="text-xs text-emerald-700 dark:text-emerald-200/80">
                {hasPowderSleepPenalty ? 'Płytki sen (maks. 45–55% przez stymulant)' : 'Pełna regeneracja do 100% wypoczęcia'}
              </p>
            </div>
            <span className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
              {hasPowderSleepPenalty ? '≤55% ⚡' : '100% ⚡'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. INVENTORY MODAL (🎒 EKWIPUNEK)
// ============================================================================

interface InventoryModalProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  hidingPlace?: SubstanceUseHidingPlace;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  save,
  onUpdateSave,
  onClose,
  onToast,
  hidingPlace,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-amber-500/40 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Backpack className="w-5 h-5 text-amber-500 dark:text-amber-400" />
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                🎒 Ekwipunek gracza
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Użyj przedmiotów z Żabki lub substancji w ukryciu
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <InventoryPanel
          save={save}
          onUpdateSave={onUpdateSave}
          onToast={onToast}
          hidingPlace={hidingPlace}
          compact
        />
      </div>
    </div>
  );
};

// ============================================================================
// 3. NIGHT CAR SLEEP (5 SCENERIES) + POLICE PATROL STOP MODAL
// ============================================================================

interface NightCarSleepModalProps {
  save: SaveGame;
  car: OwnedCar;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onAfterOutcome: (outcome: 'peaceful' | 'escaped' | 'busted') => void;
}

export const NightCarSleepModal: React.FC<NightCarSleepModalProps> = ({
  save,
  car,
  onUpdateSave,
  onClose,
  onToast,
  onAfterOutcome,
}) => {
  const [selectedTerrain, setSelectedTerrain] = useState<CarSleepTerrainId>('alley');
  const [stage, setStage] = useState<'pick' | 'police_stop' | 'summary'>('pick');
  const [outcome, setOutcome] = useState<CarSleepOutcome | null>(null);
  const [policeActionResult, setPoliceActionResult] = useState<{
    escaped: boolean;
    message: string;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canGarage = canUsePrivateGarageCarSleep(save);
  const nightWindowOk = isNightCarSleepWindow(save.currentTimeMinutes);
  const sub = getSubstancesState(save);
  const hasPowderSleepPenalty =
    sub.powderPhaseMinutesLeft > 0 || sub.powderComedownMinutesLeft > 0;

  // Render live 2D Night Scenery Canvas matching selected terrain & Police stop state
  useEffect(() => {
    let rafId = 0;
    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const tSec = now / 1000;

          ctx.clearRect(0, 0, w, h);

          // Base Night Sky / Ground per terrain
          if (selectedTerrain === 'forest') {
            ctx.fillStyle = '#07170d';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#14331d';
            for (const [tx, ty, tr] of [
              [42, 34, 24],
              [96, 26, 20],
              [315, 34, 26],
              [355, 118, 22],
              [48, 128, 23],
            ]) {
              ctx.beginPath();
              ctx.arc(tx, ty, tr, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#292524';
            drawRoundedRect(ctx, 110, 52, 180, 58, 18);
            ctx.fill();
          } else if (selectedTerrain === 'roadside') {
            ctx.fillStyle = '#14261c';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(0, 28, w, 66);
            ctx.fillStyle = '#475569';
            ctx.fillRect(0, 94, w, 34); // gravel shoulder
            ctx.strokeStyle = 'rgba(248,250,252,0.6)';
            ctx.setLineDash([18, 14]);
            ctx.beginPath();
            ctx.moveTo(0, 61);
            ctx.lineTo(w, 61);
            ctx.stroke();
            ctx.setLineDash([]);
            // Passing truck headlights
            const passX = ((tSec * 230) % (w + 180)) - 90;
            ctx.fillStyle = 'rgba(254, 249, 195, 0.22)';
            ctx.beginPath();
            ctx.arc(passX, 46, 28, 0, Math.PI * 2);
            ctx.fill();
          } else if (selectedTerrain === 'gas_station') {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#f8fafc';
            drawRoundedRect(ctx, 20, 12, 130, 52, 6);
            ctx.fill();
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(20, 12, 130, 14);
            ctx.fillStyle = '#0f172a';
            ctx.font = 'bold 11px sans-serif';
            ctx.fillText('ORLEN 24H', 48, 44);
            // Warm parking floodlight
            const g = ctx.createRadialGradient(255, 76, 8, 255, 76, 120);
            g.addColorStop(0, 'rgba(253, 224, 140, 0.35)');
            g.addColorStop(1, 'rgba(253, 224, 140, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
          } else if (selectedTerrain === 'garage') {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#334155';
            drawRoundedRect(ctx, 85, 18, 230, 124, 10);
            ctx.fill();
            ctx.strokeStyle = '#34d399';
            ctx.lineWidth = 2;
            ctx.strokeRect(95, 28, 210, 104);
            ctx.fillStyle = 'rgba(253, 224, 140, 0.18)';
            ctx.fillRect(100, 32, 200, 96);
          } else {
            // Alley
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(14, 12, 92, 132);
            ctx.fillRect(294, 12, 92, 132);
            ctx.fillStyle = '#27303f';
            ctx.fillRect(114, 0, 172, h);
          }

          // Player's parked car
          drawTopDownCar(ctx, {
            x: stage === 'police_stop' ? 235 : 200,
            y: 84,
            length: 76,
            width: 36,
            angle: 0,
            paintHex: car.config.paintHex || '#2563eb',
            carClass: getCarClassFromBody(car.config.bodyType),
            headlightsOn: stage === 'police_stop',
            braking: false,
            plateNumber: car.plateNumber,
          });

          // Flashing Police Cruiser behind player's car during control!
          if (stage === 'police_stop') {
            const px = 112;
            const py = 84;
            const flashRed = Math.floor(tSec * 9) % 2 === 0;
            drawTopDownCar(ctx, {
              x: px,
              y: py,
              length: 76,
              width: 34,
              angle: 0,
              paintHex: '#e2e8f0',
              carClass: 'sedan',
              headlightsOn: true,
              braking: true,
            });
            const glow = ctx.createRadialGradient(px, py, 4, px, py, 64);
            glow.addColorStop(
              0,
              flashRed ? 'rgba(239, 68, 68, 0.58)' : 'rgba(59, 130, 246, 0.58)'
            );
            glow.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(px, py, 64, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Sleep "Zzz" floating indicator
            ctx.fillStyle = '#c7d2fe';
            ctx.font = 'bold 14px sans-serif';
            ctx.fillText('Zzz', 208 + Math.sin(tSec * 2) * 4, 52 - ((tSec * 12) % 14));
          }
        }
      }
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [selectedTerrain, stage, car]);

  const handleConfirmSleep = () => {
    const res = sleepInCarNight(save, selectedTerrain, car.id);
    if (res.error) {
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    setOutcome(res);
    if (res.policeIntercepted) {
      playLiveSfx('alarm');
      setStage('police_stop');
    } else {
      setStage('summary');
    }
  };

  const handlePoliceAction = (action: 'surrender' | 'flee') => {
    const res = resolveCarPoliceStopAction(save, car.id, action);
    onUpdateSave(res.nextState);
    setPoliceActionResult({ escaped: res.escaped, message: res.message });
    onToast(res.escaped ? 'ok' : 'err', res.message);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl border border-indigo-500/40 bg-slate-950 text-slate-100 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            {stage === 'police_stop' ? (
              <Siren className="w-5 h-5 text-red-500 animate-pulse" />
            ) : (
              <Moon className="w-5 h-5 text-indigo-400" />
            )}
            <div>
              <h3 className="font-display text-base font-bold text-white">
                {stage === 'police_stop'
                  ? '🚨 KONTROLA NOCNA POLICJI!'
                  : 'Nocleg w samochodzie (23:00–05:00)'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {car.config.brand} {car.config.modelName} ({car.plateNumber}) · Godz.{' '}
                {formatGameTime(save.currentTimeMinutes)}
              </p>
            </div>
          </div>
          {stage === 'pick' && (
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Live 2D Night Scenery Preview Canvas */}
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
          <canvas ref={canvasRef} width={400} height={156} className="w-full h-36 object-cover" />
        </div>

        {stage === 'pick' && (
          <>
            {!nightWindowOk && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/50 px-3 py-2 text-xs text-amber-200">
                Spanie w aucie jest dostępne wyłącznie między 23:00 a 05:00.
              </div>
            )}

            {hasPowderSleepPenalty && (
              <div className="rounded-xl border border-rose-500/50 bg-rose-950/55 px-3 py-2 text-xs text-rose-200 leading-snug">
                ❄️ <strong>Ostrzeżenie:</strong> Jesteś pod wpływem lub na zjeździe po białym proszku — sen w aucie da tylko <strong>45–55% wypoczęcia</strong> i obudzisz się przygnębiony.
              </div>
            )}

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Wybierz miejsce postoju na noc:
              </p>
              {CAR_SLEEP_TERRAINS.map((ter) => {
                const locked = Boolean(ter.requiresHomeProperty && !canGarage);
                const active = selectedTerrain === ter.id;
                return (
                  <button
                    key={ter.id}
                    type="button"
                    disabled={locked}
                    onClick={() => setSelectedTerrain(ter.id)}
                    className={`w-full rounded-xl border p-3 text-left transition-colors ${
                      locked
                        ? 'border-slate-800/60 bg-slate-900/40 opacity-50 cursor-not-allowed'
                        : active
                          ? 'border-indigo-400 bg-indigo-950/60 cursor-pointer'
                          : 'border-slate-800 bg-slate-900/75 hover:border-slate-700 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        {ter.emoji} {ter.title}
                      </span>
                      <div className="flex items-center gap-1.5 text-[10px] font-mono shrink-0">
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-300">
                          +{ter.restPerHour}%/h
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 ${
                            ter.policeRiskPct === 0
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : ter.policeRiskPct >= 50
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          Patrol {ter.policeRiskPct}%
                        </span>
                      </div>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{ter.description}</p>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={!nightWindowOk}
              onClick={handleConfirmSleep}
              className="w-full min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold cursor-pointer"
            >
              🚗💤 Zaśnij w samochodzie (do 05:00)
            </button>
          </>
        )}

        {stage === 'summary' && outcome && (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-3.5 text-xs text-emerald-100 leading-relaxed">
              {outcome.message}
            </div>
            <button
              type="button"
              onClick={() => onAfterOutcome('peaceful')}
              className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              Obudź się ({outcome.wokeHourLabel})
            </button>
          </div>
        )}

        {stage === 'police_stop' && outcome && (
          <div className="space-y-3">
            {!policeActionResult ? (
              <>
                <div className="rounded-xl border border-red-500/50 bg-red-950/60 p-3.5 space-y-1.5 text-xs">
                  <p className="font-bold text-red-200">
                    Godz. {outcome.interceptHourLabel} — Błysk niebieskich kogutów budzi Cię w kabinie!
                  </p>
                  <p className="text-red-100/90">
                    Policjant świeci latarką w szybę i sprawdza dokumenty oraz numery VIN.
                  </p>
                  <ul className="list-disc pl-4 text-rose-300 text-[11px] space-y-0.5">
                    {outcome.interceptReasons.map((r, i) => (
                      <li key={i}>Powód kontroli: {r}</li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handlePoliceAction('surrender')}
                    className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    🙌 Poddaj się
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePoliceAction('flee')}
                    className="min-h-[44px] rounded-xl bg-red-600 hover:bg-red-500 px-3 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    💨 Próba ucieczki autem
                  </button>
                </div>
              </>
            ) : (
              <>
                <div
                  className={`rounded-xl border p-3.5 text-xs leading-relaxed ${
                    policeActionResult.escaped
                      ? 'border-amber-500/50 bg-amber-950/50 text-amber-100'
                      : 'border-red-500/50 bg-red-950/60 text-red-100'
                  }`}
                >
                  {policeActionResult.message}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onAfterOutcome(policeActionResult.escaped ? 'escaped' : 'busted')
                  }
                  className="w-full min-h-[42px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
                >
                  Kontynuuj
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 4. PRE-TRIAL DETENTION OVERLAY CARD (ARESZT ŚLEDCZY)
// ============================================================================

interface PretrialDetentionCardProps {
  save: SaveGame;
  pretrial: PretrialDetention;
  onUpdateSave: (next: SaveGame) => void;
  onAdvanceTime?: (days: number, label: string) => void;
  onOpenMSad?: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
}

export const PretrialDetentionCard: React.FC<PretrialDetentionCardProps> = ({
  save,
  pretrial,
  onUpdateSave,
  onAdvanceTime,
  onOpenMSad,
  onToast,
}) => {
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');
  const [releaseMotionOpen, setReleaseMotionOpen] = useState(false);
  const [releaseJustification, setReleaseJustification] = useState('');
  const [offerBail, setOfferBail] = useState(true);
  const hasPendingMSad = getPendingCourtCases(save).length > 0;
  const bailAmountEstimate = Math.max(4000, Math.round(pretrial.baseVerdictFine * 0.45));

  const handleHireLawyer = () => {
    const res = hireDefenseLawyer(save, payMethod);
    if (res.error) {
      onToast('err', res.error);
    } else {
      onUpdateSave(res.nextState);
      onToast('ok', res.message || 'Wynajęto Adwokata!');
    }
  };

  const handleCooperateWithPolice = () => {
    const res = cooperateWithPoliceInPretrial(save);
    if (res.error) {
      onToast('err', res.error);
    } else {
      onUpdateSave(res.nextState);
      onToast('ok', res.message || 'Zatwierdzono współpracę z policją!');
    }
  };

  const handleSubmitReleaseMotion = () => {
    const res = submitTemporaryDetentionReleaseMotion(
      save,
      releaseJustification.trim() || 'Wnoszę o uchylenie tymczasowego aresztowania i zastosowanie wolnościowych środków zapobiegawczych.',
      offerBail
    );
    onUpdateSave(res.nextState);
    onToast(res.approved ? 'ok' : 'err', res.message);
    setReleaseMotionOpen(false);
  };

  return (
    <div className="pointer-events-auto absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[min(94vw,460px)] max-h-[calc(100vh-10rem)] overflow-y-auto rounded-2xl border border-red-500/60 bg-slate-950/95 backdrop-blur px-4 py-4 text-white shadow-2xl space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-red-400">
          <Lock className="w-4 h-4 shrink-0" />
          <span className="text-xs font-bold uppercase tracking-wider">
            ARESZT ŚLEDCZY · Tymczasowe aresztowanie
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('mll:replay-police-transport'))}
            title="Odtwórz animację konwoju radiowozem"
            className="rounded-lg border border-blue-500/50 bg-blue-950/80 hover:bg-blue-900 px-2 py-0.5 text-[10px] font-bold text-blue-200 cursor-pointer"
          >
            🚔 Konwój
          </button>
          <span className="font-mono text-xs font-bold tabular-nums text-red-300 whitespace-nowrap">
            {formatLegalRemainingTime(pretrial.remainingMinutes)}
          </span>
        </div>
      </div>

      <p className="text-xs text-slate-300 leading-relaxed">
        Zarzut: <strong className="text-white">{pretrial.reason}</strong>.
      </p>

      {/* Court & Prosecutor Pretrial Dossier Metadata */}
      {(pretrial.judgeProfile || pretrial.prosecutorName || pretrial.protocolNumber) && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 space-y-1 text-[10.5px]">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            {pretrial.protocolNumber && (
              <span className="font-mono text-[10px] text-slate-300">
                Protokół: <strong className="text-white">{pretrial.protocolNumber}</strong>
              </span>
            )}
            <span className="rounded bg-indigo-500/20 border border-indigo-400/35 px-1.5 py-0.5 text-[9.5px] font-bold text-indigo-200">
              Kontrola okresu aresztu: #{pretrial.periodReviewCount ?? 0}
            </span>
          </div>
          {pretrial.prosecutorName && (
            <p className="text-slate-400">
              Prokurator: <strong className="text-slate-200">{pretrial.prosecutorName}</strong>
            </p>
          )}
          {pretrial.judgeProfile && (
            <p className="text-slate-400">
              Sąd aresztowy:{' '}
              <strong className="text-amber-300">
                {pretrial.judgeProfile.name} ({pretrial.judgeProfile.styleLabel})
              </strong>
            </p>
          )}
          {pretrial.detentionGrounds && pretrial.detentionGrounds.length > 0 && (
            <ul className="list-disc pl-4 text-[10px] text-rose-300/90 space-y-0.5 pt-0.5">
              {pretrial.detentionGrounds.slice(0, 2).map((g, i) => (
                <li key={i}>{g}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Motion to Revoke Temporary Detention / Bail (Wniosek o uchylenie aresztu) */}
      <div className="rounded-xl border border-sky-500/40 bg-sky-950/30 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-sky-300">
            📄 Wniosek o uchylenie tymczasowego aresztowania
          </span>
          {pretrial.releaseMotionSubmitted && (
            <span className="rounded bg-rose-500/20 border border-rose-400/40 px-1.5 py-0.5 text-[9.5px] font-bold text-rose-300">
              Oddalony w tym okresie
            </span>
          )}
        </div>

        {pretrial.releaseMotionSubmitted ? (
          <p className="text-[10.5px] text-slate-300 leading-snug">
            {pretrial.releaseMotionNote ||
              'Sąd utrzymał tymczasowe aresztowanie. Nowy wniosek odblokuje się po kolejnej okresowej kontroli sądu (co 3 dni).'}
          </p>
        ) : !releaseMotionOpen ? (
          <div className="space-y-1.5">
            <p className="text-[10.5px] text-slate-300 leading-snug">
              Możesz złożyć do sądu wniosek o zwolnienie z aresztu i zamianę na wolnościowe środki zapobiegawcze (dozór Policji, zakaz opuszczania kraju lub poręczenie majątkowe).
            </p>
            <button
              type="button"
              onClick={() => setReleaseMotionOpen(true)}
              className="w-full min-h-[36px] rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
            >
              ⚖️ Złóż wniosek o uchylenie aresztu / kaucję
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <textarea
              value={releaseJustification}
              onChange={(e) => setReleaseJustification(e.target.value)}
              rows={2}
              placeholder="Uzasadnienie wniosku (np. stałe miejsce zamieszkania, brak ryzyka ucieczki, gotowość stawiania się na wezwania)..."
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] text-white placeholder:text-slate-500"
            />
            <label className="flex items-center gap-2 text-[11px] text-sky-200 cursor-pointer">
              <input
                type="checkbox"
                checked={offerBail}
                onChange={(e) => setOfferBail(e.target.checked)}
                className="accent-sky-500"
              />
              <span>
                Zaproponuj poręczenie majątkowe (kaucja:{' '}
                <strong className="font-mono text-white">{formatPLN(bailAmountEstimate)}</strong> — zwiększa szansę zgody)
              </span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setReleaseMotionOpen(false)}
                className="min-h-[36px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-300 cursor-pointer"
              >
                Anuluj
              </button>
              <button
                type="button"
                onClick={handleSubmitReleaseMotion}
                className="min-h-[36px] rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
              >
                Wyślij do sądu
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
            <Scale className="w-4 h-4" />
            Obrona przed sądem (Adwokat)
          </span>
          <span className="font-mono font-bold text-white">
            {formatPLN(pretrial.lawyerFee)}
          </span>
        </div>

        {pretrial.lawyerHired ? (
          <p className="text-[11px] font-semibold text-emerald-400 inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            Adwokat opłacony — wyrok i grzywna zostaną obniżone o ~42%!
          </p>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Płatność:</span>
              <div className="inline-flex rounded-lg border border-slate-700 p-0.5">
                <button
                  type="button"
                  onClick={() => setPayMethod('bank')}
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold cursor-pointer ${
                    payMethod === 'bank' ? 'bg-sky-600 text-white' : 'text-slate-400'
                  }`}
                >
                  <CreditCard className="w-3 h-3" />
                  Bank
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod('cash')}
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold cursor-pointer ${
                    payMethod === 'cash' ? 'bg-emerald-600 text-white' : 'text-slate-400'
                  }`}
                >
                  <Banknote className="w-3 h-3" />
                  Portfel
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={handleHireLawyer}
              className="w-full min-h-[38px] rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <Scale className="w-3.5 h-3.5" />
              ⚖️ Wynajmij Adwokata ({formatPLN(pretrial.lawyerFee)})
            </button>
          </div>
        )}
      </div>

      {/* Drug Smuggling Police Cooperation (Art. 60 KK — Confess & Name Baron) */}
      {pretrial.smugglingBaronId && (
        <div className="rounded-xl border border-emerald-500/45 bg-emerald-950/35 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-emerald-300">
              🤝 Współpraca z policją (wydaj barona)
            </span>
            <span className="font-mono text-[11px] font-bold text-slate-300">
              ~{Math.max(1, Math.round(pretrial.baseVerdictDays / 30))} mies.
            </span>
          </div>

          {pretrial.cooperatedWithPolice ? (
            <p className="text-[11px] font-semibold text-emerald-300 leading-snug">
              ✅ Przyznałeś się i wskazałeś źródło towaru ({pretrial.smugglingBaronAlias || 'baron'}). Wyrok i grzywna zostały znacznie złagodzone! Ten baron zablokował kolejne zlecenia dla Ciebie.
            </p>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-300 leading-snug">
                Przyznaj się do winy i ujawnij, od kogo miałeś towar (
                <strong className="text-white">{pretrial.smugglingBaronAlias || 'baron'}</strong>
                ). Skróci to wyrok o ok. <strong className="text-emerald-300">58%</strong> i obniży grzywnę o ok.{' '}
                <strong className="text-emerald-300">45%</strong>. Konsekwencja: tylko ten baron zablokuje Ci przyszłe zlecenia.
              </p>
              <button
                type="button"
                onClick={handleCooperateWithPolice}
                className="w-full min-h-[38px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                🤝 Przyznaj się i współpracuj z policją
              </button>
            </div>
          )}
        </div>
      )}

      {onOpenMSad && hasPendingMSad && (
        <button
          type="button"
          onClick={onOpenMSad}
          className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0d1b3e] hover:bg-[#162957] border border-[#eab308]/50 px-3 py-2 text-xs font-bold text-[#fde047] cursor-pointer"
        >
          <Scale className="w-4 h-4" />
          ⚖️ Otwórz mSĄD i wybierz linię obrony
        </button>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900/85 p-2.5 space-y-2 text-[11px] text-slate-400">
        <p>
          ⏱️ Czas w areszcie śledczym płynie w tempie <strong className="text-amber-300">1x</strong> — możesz też pominąć czas aresztu:
        </p>
        {onAdvanceTime && (
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { days: 1, label: '+1 dzień', reason: 'Areszt śledczy (+1 dzień)' },
                { days: 30, label: '+1 miesiąc', reason: 'Areszt śledczy (+1 miesiąc)' },
                { days: 365, label: '+1 rok', reason: 'Areszt śledczy (+1 rok)' },
              ] as const
            ).map((preset) => {
              const remainingDays = Math.max(
                1,
                Math.ceil((pretrial.remainingMinutes ?? 0) / 1440)
              );
              const daysToSkip = Math.min(preset.days, remainingDays);
              return (
                <button
                  key={preset.days}
                  type="button"
                  onClick={() => {
                    playLiveSfx('turn_tick');
                    onAdvanceTime(daysToSkip, preset.reason);
                  }}
                  className="min-h-[34px] inline-flex items-center justify-center gap-1 rounded-xl border border-amber-500/45 bg-amber-950/60 hover:bg-amber-900/70 px-2 py-1.5 text-[11px] font-extrabold text-amber-200 cursor-pointer transition-colors"
                >
                  <FastForward className="w-3 h-3 shrink-0" />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
