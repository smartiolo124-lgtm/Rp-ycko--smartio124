import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ambulance,
  Banknote,
  Car,
  CheckCircle2,
  Eye,
  EyeOff,
  FileCheck2,
  Flame,
  Footprints,
  HeartPulse,
  HelpCircle,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Skull,
  UserX,
  Users,
  Wrench,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import { MurderMethod, PlayerWeaponCapabilities } from '../game/carjackingSystem';
import {
  ACCIDENT_SEVERITY_LABELS,
  ActiveRoadAccidentScene,
  isPlayerHeavilyInjured,
  OBSTACLE_LABELS,
  PlayerFaultStatementAnswer,
  VehicleDamageState,
} from '../game/roadAccidentSystem';
import type { AccidentSceneVisual } from './liveSceneCanvas';

interface RoadAccidentModalProps {
  scene: ActiveRoadAccidentScene;
  heavilyInjured?: boolean;
  liveResponders?: AccidentSceneVisual['responders'];
  robberyCapabilities?: PlayerWeaponCapabilities;
  onCallPolice: () => void;
  onCallAmbulance: () => void;
  onCallFire: () => void;
  onKillOtherDriver?: (method: MurderMethod) => void;
  onAnswerFault: (answer: PlayerFaultStatementAnswer) => void;
  onToggleDriverClaim: () => void;
  onAcknowledgeOtherClaim: () => void;
  onResolveStay: () => void;
  onFleeCar: () => void;
  onFleeFoot: () => void;
}

function VehicleCrushSchematic({ dmg }: { dmg: VehicleDamageState }) {
  const { clippedPath, crushSummary } = useMemo(() => {
    const frontLoss = Math.min(48, (Math.max(0, dmg.frontCrushPct) / 100) * 58);
    const rearLoss = Math.min(42, (Math.max(0, dmg.rearCrushPct) / 100) * 52);
    const sideLoss = Math.min(20, (Math.max(0, dmg.sideCrushPct) / 100) * 24);
    const hitRight = dmg.sideHitSide === 'right';

    const leftX = 24 + rearLoss;
    const rightX = 196 - frontLoss;
    const topY = 18 + (!hitRight ? sideLoss : 0);
    const botY = 78 - (hitRight ? sideLoss : 0);
    const midX = (leftX + rightX) * 0.5;
    const midY = (topY + botY) * 0.5;

    const frontJag = frontLoss > 4 ? Math.min(10, frontLoss * 0.25) : 0;
    const rearJag = rearLoss > 4 ? Math.min(9, rearLoss * 0.25) : 0;
    const sideJag = sideLoss > 3 ? Math.min(8, sideLoss * 0.35) : 0;

    const pts: Array<[number, number]> = [
      [leftX + 8, topY],
      [midX - 18, topY + (!hitRight ? sideJag * 0.45 : 0)],
      [midX + 6, topY + (!hitRight ? sideJag : 0)],
      [rightX - 12, topY + frontJag * 0.3],
      [rightX, topY + 12],
      [rightX - frontJag, midY - 8],
      [rightX - frontJag * 0.5, midY + 9],
      [rightX, botY - 12],
      [rightX - 12, botY - frontJag * 0.3],
      [midX + 6, botY - (hitRight ? sideJag : 0)],
      [midX - 18, botY - (hitRight ? sideJag * 0.45 : 0)],
      [leftX + 8, botY],
      [leftX, botY - 10],
      [leftX + rearJag, midY + 6],
      [leftX + rearJag * 0.4, midY - 8],
      [leftX, topY + 10],
    ];

    const d =
      pts
        .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
        .join(' ') + ' Z';

    const maxCrush = Math.max(dmg.frontCrushPct, dmg.rearCrushPct, dmg.sideCrushPct);
    return { clippedPath: d, crushSummary: maxCrush };
  }, [dmg.frontCrushPct, dmg.rearCrushPct, dmg.sideCrushPct, dmg.sideHitSide]);

  const hullColor =
    crushSummary >= 60 ? '#991b1b' : crushSummary >= 30 ? '#b45309' : '#334155';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-3 items-center rounded-xl border border-slate-800 bg-slate-950/80 p-3">
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 220 96" className="w-[220px] h-[96px] overflow-visible">
          {/* Original intact body reference */}
          <rect
            x="24"
            y="18"
            width="172"
            height="60"
            rx="11"
            fill="none"
            stroke="#334155"
            strokeDasharray="4 3"
            strokeWidth="1.3"
          />
          {/* Remaining deformed vehicle hull after impact */}
          <path
            d={clippedPath}
            fill={hullColor}
            fillOpacity="0.88"
            stroke={dmg.immobilized ? '#fb7185' : '#cbd5e1'}
            strokeWidth="1.8"
          />
          {/* Cabin roof & windshield */}
          <rect
            x="66"
            y="26"
            width="68"
            height="44"
            rx="6"
            fill="#0f172a"
            fillOpacity="0.85"
            stroke="#64748b"
            strokeWidth="1.1"
          />
          {dmg.windowsBroken && (
            <g stroke="#e2e8f0" strokeWidth="1" opacity="0.8">
              <line x1="120" y1="29" x2="131" y2="44" />
              <line x1="131" y1="44" x2="123" y2="62" />
              <line x1="123" y1="46" x2="134" y2="54" />
            </g>
          )}
          {dmg.engineDisabled && (
            <circle cx="155" cy="48" r="8" fill="#f97316" fillOpacity="0.55" />
          )}
          <text x="26" y="11" fill="#64748b" fontSize="8" fontFamily="monospace">
            TYŁ {dmg.rearCrushPct}%
          </text>
          <text x="150" y="11" fill="#f8fafc" fontSize="8" fontFamily="monospace">
            PRZÓD {dmg.frontCrushPct}%
          </text>
        </svg>
        <span className="text-[10px] font-mono text-slate-400">
          Linia przerywana = pierwotny obrys nadwozia
        </span>
      </div>

      <div className="space-y-1.5 font-mono text-[11px] tabular-nums">
        <div>
          <div className="flex justify-between text-slate-300">
            <span>Zgniot przodu</span>
            <span className="font-bold text-amber-300">{dmg.frontCrushPct}%</span>
          </div>
          <div className="h-1.5 rounded bg-slate-800 overflow-hidden mt-0.5">
            <div
              className="h-full bg-rose-500 transition-all"
              style={{ width: `${Math.min(100, dmg.frontCrushPct)}%` }}
            />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-slate-300">
            <span>Zgniot boku ({dmg.sideHitSide === 'right' ? 'prawy' : 'lewy'})</span>
            <span className="font-bold text-amber-300">{dmg.sideCrushPct}%</span>
          </div>
          <div className="h-1.5 rounded bg-slate-800 overflow-hidden mt-0.5">
            <div
              className="h-full bg-amber-500 transition-all"
              style={{ width: `${Math.min(100, dmg.sideCrushPct)}%` }}
            />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-slate-300">
            <span>Zgniot tyłu</span>
            <span className="font-bold text-amber-300">{dmg.rearCrushPct}%</span>
          </div>
          <div className="h-1.5 rounded bg-slate-800 overflow-hidden mt-0.5">
            <div
              className="h-full bg-orange-500 transition-all"
              style={{ width: `${Math.min(100, dmg.rearCrushPct)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export const RoadAccidentModal: React.FC<RoadAccidentModalProps> = ({
  scene,
  heavilyInjured: heavilyInjuredProp,
  liveResponders,
  robberyCapabilities,
  onCallPolice,
  onCallAmbulance,
  onCallFire,
  onKillOtherDriver,
  onAnswerFault,
  onToggleDriverClaim,
  onAcknowledgeOtherClaim,
  onResolveStay,
  onFleeCar,
  onFleeFoot,
}) => {
  const [peekScene, setPeekScene] = useState(false);

  const {
    damageState: dmg,
    playerInjury,
    passengerInjury,
    pedestrian,
    otherDriver,
    fault,
    claimBreakdown,
  } = scene;

  const isHeavilyInjured = Boolean(
    heavilyInjuredProp || isPlayerHeavilyInjured(playerInjury)
  );

  const needsUrgentAid =
    scene.severity === 'catastrophic' ||
    isHeavilyInjured ||
    playerInjury.hospitalDays > 0 ||
    Boolean(
      pedestrian &&
        (pedestrian.injury === 'serious' ||
          pedestrian.injury === 'unconscious' ||
          pedestrian.injury === 'critical' ||
          pedestrian.injury === 'fatal')
    );

  const verdictTone =
    fault.verdict === 'no_driver_fault' || fault.verdict === 'pedestrian_fault'
      ? 'border-emerald-500/45 bg-emerald-950/40 text-emerald-200'
      : fault.verdict === 'shared_fault'
        ? 'border-amber-500/45 bg-amber-950/40 text-amber-200'
        : 'border-rose-500/45 bg-rose-950/40 text-rose-200';

  const isNotPlayerFault =
    fault.verdict === 'no_driver_fault' || fault.verdict === 'pedestrian_fault';
  const totalDriverClaimPln =
    claimBreakdown.playerInjuryCompPln + claimBreakdown.playerVehicleLossPln;
  const totalOtherClaimPln =
    claimBreakdown.otherInjuryCompPln + claimBreakdown.otherVehicleLossPln;

  const policeResp = liveResponders?.find((r) => r.kind === 'police');
  const ambResp = liveResponders?.find((r) => r.kind === 'ambulance');
  const fireResp = liveResponders?.find((r) => r.kind === 'fire');

  const damageFlags: string[] = [];
  if (dmg.frontCrushPct >= 10) damageFlags.push(`Zgnieciony przód (${dmg.frontCrushPct}%)`);
  if (dmg.rearCrushPct >= 10) damageFlags.push(`Zgnieciony tył (${dmg.rearCrushPct}%)`);
  if (dmg.sideCrushPct >= 10) damageFlags.push(`Wgnieciony bok (${dmg.sideCrushPct}%)`);
  if (dmg.engineDisabled) damageFlags.push('Uszkodzony / unieruchomiony silnik');
  if (dmg.wheelsDamaged) damageFlags.push('Uszkodzone koła i zawieszenie');
  if (dmg.windowsBroken) damageFlags.push('Wybite szyby');
  if (dmg.bodyDeformed) damageFlags.push('Deformacja karoserii');
  if (dmg.rolledOver) damageFlags.push('Dachowanie');
  if (dmg.offRoad) damageFlags.push('Wypadnięcie z drogi');
  if (dmg.immobilized) damageFlags.push('POJAZD UNIERUCHOMIONY');

  if (peekScene) {
    return (
      <div className="pointer-events-none fixed inset-0 z-[1200] flex items-end justify-center p-3 sm:p-5">
        <div className="pointer-events-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-rose-500/75 bg-[#090d16]/95 px-4 py-3 text-slate-100 shadow-2xl backdrop-blur-md">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-black tracking-wider text-rose-400 text-sm">WYPADEK</span>
              <span className="font-mono text-xs font-bold text-amber-300">
                {scene.relativeSpeedKmh} km/h
              </span>
              <span className="text-[11px] text-slate-300">
                · Świadkowie: {scene.witnessesCount}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {policeResp?.arrived ? 'Policja na miejscu' : 'Policja w drodze'} ·{' '}
              {ambResp?.arrived ? 'ZRM na miejscu' : 'Karetka w drodze'} ·{' '}
              {fireResp?.arrived
                ? 'Straż na miejscu'
                : scene.fireCalled
                  ? 'Straż w drodze'
                  : 'Straż w gotowości'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPeekScene(false)}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 px-3.5 py-2 text-xs font-bold text-white transition cursor-pointer"
          >
            <EyeOff className="w-4 h-4" />
            Pokaż raport wypadku
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-950/90 backdrop-blur-sm p-2.5 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Wypadek drogowy"
    >
      <div className="my-auto flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-rose-500/75 bg-[#090d16] text-slate-100 shadow-2xl">
        {/* MMI Animated WYPADEK Banner Header */}
        <div className="relative overflow-hidden border-b border-rose-500/40 bg-gradient-to-r from-rose-950 via-red-900/90 to-rose-950 px-4 py-3.5 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-300/60 bg-rose-600/30 animate-pulse">
                <AlertTriangle className="h-6 w-6 text-rose-100" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-rose-200">
                    MMI · ALERT SYSTEMOWY eCall 112
                  </span>
                </div>
                <h2 className="font-display text-2xl font-black tracking-[0.12em] text-white leading-none">
                  WYPADEK
                </h2>
                <p className="mt-1 truncate text-xs text-rose-100/90">
                  {ACCIDENT_SEVERITY_LABELS[scene.severity]} ·{' '}
                  {OBSTACLE_LABELS[scene.obstacleType]} · {scene.locationLabel}
                </p>
              </div>
            </div>
            <div className="shrink-0 flex flex-col items-end gap-1.5">
              <div className="text-right font-mono tabular-nums">
                <div className="text-xl font-black text-amber-300 leading-none">
                  {scene.relativeSpeedKmh} km/h
                </div>
                <div className="text-[10px] text-rose-200">
                  {dmg.immobilized ? 'JAZDA ZABLOKOWANA' : 'TRYB AWARYJNY'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPeekScene(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200/40 bg-slate-950/60 hover:bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-rose-100 transition cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                Podgląd scenerii
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-3.5 text-xs">
          {/* Physics & Vehicle Telemetry Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums">
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5">
              <span className="block text-[10px] text-slate-400 font-sans">Pojazd</span>
              <strong className="text-slate-100 truncate block">{scene.carLabel}</strong>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5">
              <span className="block text-[10px] text-slate-400 font-sans">Kąt / Limit</span>
              <strong className="text-slate-100">
                {scene.impactAngleDeg}° · {scene.speedLimitKmh} km/h
              </strong>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5">
              <span className="block text-[10px] text-slate-400 font-sans">Pasy kierowcy</span>
              <strong className={scene.seatbeltFastened ? 'text-emerald-400' : 'text-rose-400'}>
                {scene.seatbeltFastened ? 'ZAPIĘTE' : 'NIEZAPIĘTE'}
              </strong>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5">
              <span className="block text-[10px] text-slate-400 font-sans">Poduszki</span>
              <strong className={scene.airbagsDeployed ? 'text-amber-300' : 'text-slate-300'}>
                {scene.airbagsDeployed ? 'AKTYWOWANE' : 'Nieodpalone'}
              </strong>
            </div>
          </div>

          {/* Vehicle Damage Breakdown + Proportional Crush Visual */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
                Uszkodzenia i zgniot pojazdu ({scene.plateNumber})
              </span>
              {dmg.needsFireBrigade && (
                <span className="font-mono text-[10px] font-bold text-orange-300 animate-pulse">
                  WYMAGANA STRAŻ POŻARNA
                </span>
              )}
            </div>

            <VehicleCrushSchematic dmg={dmg} />

            {damageFlags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {damageFlags.map((flag) => (
                  <span
                    key={flag}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-medium ${
                      flag.includes('UNIERUCHOMIONY') || flag.includes('Dachowanie')
                        ? 'border-rose-500/60 bg-rose-950/60 text-rose-200'
                        : 'border-slate-700 bg-slate-950 text-slate-200'
                    }`}
                  >
                    {flag}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-slate-400">Brak krytycznych uszkodzeń mechanicznych pojazdu.</p>
            )}
          </div>

          {/* Occupant Injuries (Driver & Passenger individually) */}
          <div className={`grid grid-cols-1 ${passengerInjury ? 'sm:grid-cols-2' : ''} gap-2.5`}>
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                  <HeartPulse className="w-4 h-4 text-rose-400 shrink-0" />
                  Kierowca (Ty)
                </span>
                <span
                  className={`font-mono text-[10px] font-bold ${
                    playerInjury.severity === 'none' ? 'text-emerald-400' : 'text-rose-300'
                  }`}
                >
                  {playerInjury.label}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">{playerInjury.description}</p>
              {(playerInjury.hospitalDays > 0 || playerInjury.recoveryDays > 0) && (
                <p className="text-[11px] font-mono text-amber-300 tabular-nums pt-0.5">
                  Szpital: {playerInjury.hospitalDays} d · Rekonwalescencja:{' '}
                  {playerInjury.recoveryDays} d · Koszt: {formatPLN(playerInjury.treatmentCostPln)}
                </p>
              )}
              {playerInjury.treatmentCostPln > 0 && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/45 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                  <span>
                    Szpital i leczenie zostaną opłacone automatycznie (
                    {formatPLN(playerInjury.treatmentCostPln)}).
                  </span>
                </div>
              )}
            </div>

            {passengerInjury && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-200">
                    Pasażer ({passengerInjury.seatbeltFastened ? 'pasy zapięte' : 'bez pasów'})
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      passengerInjury.severity === 'none' ? 'text-emerald-400' : 'text-rose-300'
                    }`}
                  >
                    {passengerInjury.label}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  {passengerInjury.description}
                </p>
              </div>
            )}
          </div>

          {/* Other Vehicle Driver Card & Attack / Kill Action */}
          {otherDriver && (
            <div
              className={`rounded-xl border p-3.5 space-y-2.5 ${
                otherDriver.status === 'killed'
                  ? 'border-rose-500/75 bg-rose-950/55'
                  : 'border-slate-700 bg-slate-900/85'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-100">
                  {otherDriver.status === 'killed' ? (
                    <Skull className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : (
                    <UserX className="w-4 h-4 text-amber-400 shrink-0" />
                  )}
                  Drugi kierowca: {otherDriver.name}
                </span>
                <span
                  className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                    otherDriver.status === 'killed'
                      ? 'border-rose-400/60 bg-rose-900/70 text-rose-100'
                      : otherDriver.status === 'unconscious'
                        ? 'border-amber-400/60 bg-amber-950/60 text-amber-200'
                        : otherDriver.status === 'injured'
                          ? 'border-orange-400/50 bg-orange-950/50 text-orange-200'
                          : 'border-slate-600 bg-slate-800 text-slate-200'
                  }`}
                >
                  {otherDriver.status === 'killed'
                    ? 'ZABITY NA MIEJSCU'
                    : otherDriver.status === 'unconscious'
                      ? 'NIEPRZYTOMNY'
                      : otherDriver.status === 'injured'
                        ? 'RANNY'
                        : 'PRZYTOMNY'}
                </span>
              </div>

              <div className="text-[11px] text-slate-300 flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  Pojazd:{' '}
                  <strong className="text-slate-100">
                    {otherDriver.brand} {otherDriver.modelName}
                  </strong>
                </span>
                <span>
                  Tablice: <strong className="font-mono text-slate-100">{otherDriver.plateNumber}</strong>
                </span>
                {otherDriver.status !== 'killed' && (
                  <span className="text-amber-300">Stan: {otherDriver.injuryLabel}</span>
                )}
              </div>

              {otherDriver.status !== 'killed' && onKillOtherDriver && !isHeavilyInjured && (
                <div className="space-y-2 pt-1.5 border-t border-slate-800">
                  <p className="text-[11px] text-rose-200/90">
                    {scene.witnessesCount > 0 || policeResp?.arrived
                      ? `Uwaga: na miejscu są świadkowie (${scene.witnessesCount}) lub Policja — zabicie kierowcy natychmiast uruchomi sprawę o zabójstwo i obławę!`
                      : 'Brak bezpośrednich świadków i patrolu — możesz uciszyć drugiego kierowcę przed przyjazdem służb.'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {robberyCapabilities?.lethalFirearm && (
                      <button
                        type="button"
                        onClick={() => onKillOtherDriver('firearm')}
                        className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-rose-500/70 bg-rose-700/80 hover:bg-rose-600 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer"
                      >
                        <Skull className="w-3.5 h-3.5" />
                        Zastrzel ({robberyCapabilities.lethalFirearm.name})
                      </button>
                    )}
                    {robberyCapabilities?.knife && (
                      <button
                        type="button"
                        onClick={() => onKillOtherDriver('knife')}
                        className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-rose-500/60 bg-rose-950/70 hover:bg-rose-900 px-3 py-1.5 text-xs font-bold text-rose-100 transition cursor-pointer"
                      >
                        <Skull className="w-3.5 h-3.5" />
                        Zabij nożem ({robberyCapabilities.knife.name})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onKillOtherDriver('beating')}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-red-500/50 bg-slate-950 hover:bg-rose-950/80 px-3 py-1.5 text-xs font-semibold text-rose-200 transition cursor-pointer"
                    >
                      <Skull className="w-3.5 h-3.5" />
                      Pobij kierowcę na śmierć
                    </button>
                  </div>
                </div>
              )}

              {otherDriver.status === 'killed' && (
                <p className="text-[11px] font-semibold text-rose-200">
                  Drugi kierowca nie żyje. Zabezpieczono gotówkę/telefon przy ofierze.
                </p>
              )}
            </div>
          )}

          {/* Pedestrian Incident Card */}
          {pedestrian && (
            <div
              className={`rounded-xl border p-3.5 space-y-1.5 ${
                pedestrian.injury === 'fatal'
                  ? 'border-rose-500/70 bg-rose-950/50'
                  : 'border-amber-500/50 bg-amber-950/30'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-white">
                  Potrącony pieszy: {pedestrian.pedName}
                </span>
                <span className="font-mono text-[11px] font-black text-rose-200 uppercase">
                  {pedestrian.injuryLabel}
                </span>
              </div>
              <p className="text-[11px] text-slate-200">
                {pedestrian.onCrosswalk
                  ? 'Miejsce: wyznaczone przejście dla pieszych.'
                  : pedestrian.jaywalking
                    ? 'Miejsce: poza przejściem dla pieszych (wtargnięcie w miejscu niedozwolonym).'
                    : 'Miejsce: jezdnia miejska.'}
                {pedestrian.suddenEntry ? ' Pieszy wtargnął bezpośrednio przed pojazd.' : ''}
                {!pedestrian.visibleToDriver ? ' Widoczność była ograniczona.' : ''}
              </p>
              <p className="text-[11px] font-mono text-slate-300 tabular-nums">
                Szansa przeżycia dla prędkości {scene.speedKmh} km/h: {pedestrian.survivalChancePct}%
              </p>
            </div>
          )}

          {/* Automatic Emergency Services Dispatch & Witnesses */}
          <div className="rounded-xl border border-sky-500/35 bg-sky-950/20 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wide text-sky-200">
                Służby ratunkowe i świadkowie zdarzenia (112)
              </p>
              <span className="rounded-md bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                eCall Aktywny
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onCallPolice}
                disabled={scene.policeCalled}
                className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer disabled:cursor-default ${
                  scene.policeCalled
                    ? 'border-sky-500/50 bg-sky-950/60 text-sky-200'
                    : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Siren className="w-4 h-4 shrink-0 text-sky-400" />
                  {policeResp?.arrived ? 'Policja na miejscu' : scene.policeCalled ? 'Policja w drodze' : 'Wezwij Policję'}
                </span>
              </button>

              <button
                type="button"
                onClick={onCallAmbulance}
                disabled={scene.ambulanceCalled}
                className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer disabled:cursor-default ${
                  scene.ambulanceCalled
                    ? 'border-emerald-500/50 bg-emerald-950/60 text-emerald-200'
                    : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Ambulance className="w-4 h-4 shrink-0 text-emerald-400" />
                  {ambResp?.arrived ? 'ZRM na miejscu' : scene.ambulanceCalled ? 'Karetka w drodze' : 'Wezwij Pogotowie'}
                </span>
              </button>

              <button
                type="button"
                onClick={onCallFire}
                disabled={scene.fireCalled}
                className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer disabled:cursor-default ${
                  scene.fireCalled
                    ? 'border-orange-500/50 bg-orange-950/60 text-orange-200'
                    : dmg.needsFireBrigade
                      ? 'border-orange-500 bg-orange-600/25 hover:bg-orange-600/40 text-orange-100'
                      : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="w-4 h-4 shrink-0 text-orange-400" />
                  {fireResp?.arrived ? 'Straż na miejscu' : scene.fireCalled ? 'Straż w drodze' : 'Wezwij Straż'}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/75 px-2.5 py-2 text-[11px] text-slate-300">
              <Users className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                Świadkowie na miejscu ({scene.witnessesCount}):{' '}
                <strong className="text-slate-100">
                  {scene.witnessNames.length > 0
                    ? scene.witnessNames.join(', ')
                    : 'Brak świadków w zasięgu wzroku'}
                </strong>
              </span>
            </div>
          </div>

          {/* High Fault Risk Question (Admit / Deny / Unsure) */}
          {scene.highDriverFaultRisk && (
            <div className="rounded-xl border border-amber-500/55 bg-amber-950/30 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-amber-100">
                  <HelpCircle className="w-4 h-4 shrink-0 text-amber-400" />
                  Pytanie Policji: Czy wypadek był z Twojej winy?
                </span>
                <span className="font-mono text-[10px] font-bold text-amber-300">
                  Szac. ryzyko winy: {scene.driverFaultProbabilityPct}%
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                Okoliczności zdarzenia wskazują wysokie prawdopodobieństwo Twojej winy. Złóż oświadczenie przed spisaniem końcowego protokołu:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onAnswerFault('admit')}
                  className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    scene.playerFaultAnswer === 'admit'
                      ? 'border-rose-400 bg-rose-600 text-white shadow'
                      : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
                  }`}
                >
                  Tak, z mojej winy
                </button>
                <button
                  type="button"
                  onClick={() => onAnswerFault('deny')}
                  className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    scene.playerFaultAnswer === 'deny'
                      ? 'border-emerald-400 bg-emerald-600 text-white shadow'
                      : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
                  }`}
                >
                  Nie, nie z mojej winy
                </button>
                <button
                  type="button"
                  onClick={() => onAnswerFault('unsure')}
                  className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    scene.playerFaultAnswer === 'unsure'
                      ? 'border-amber-400 bg-amber-600 text-slate-950 shadow'
                      : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
                  }`}
                >
                  Nie wiem
                </button>
              </div>
              {scene.playerFaultStatementNote && (
                <p className="text-[11px] font-medium text-amber-200 bg-slate-950/60 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                  {scene.playerFaultStatementNote}
                </p>
              )}
            </div>
          )}

          {/* Evidence & Fault Analysis */}
          <div className={`rounded-xl border p-3.5 space-y-2 ${verdictTone}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-white">
                <Scale className="w-4 h-4 shrink-0" />
                Ustalenie winy (Policja / Biegły)
              </span>
              <span className="font-mono text-[11px] font-black uppercase">
                {fault.verdictLabel}
              </span>
            </div>
            <p className="text-[11px] leading-snug opacity-95">{fault.summary}</p>
            <div className="space-y-1 pt-1 border-t border-white/10">
              {fault.evidence.map((ev) => (
                <div key={ev.id} className="text-[11px] text-slate-200/90 flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-80" />
                  <span>
                    <strong>{ev.title}:</strong> {ev.detail}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1.5 border-t border-white/10 font-mono text-[11px] tabular-nums">
              <span>
                Mandat: <strong>{formatPLN(fault.recommendedFinePln)}</strong>
              </span>
              <span>
                Punkty: <strong>+{fault.recommendedPenaltyPoints}</strong>
              </span>
              {fault.retainLicense && (
                <span className="text-rose-200 font-bold">ZATRZYMANIE PRAWA JAZDY</span>
              )}
              {fault.criminalCase && (
                <span className="text-rose-200 font-bold">POSTĘPOWANIE KARNE</span>
              )}
            </div>
          </div>

          {/* Bidirectional Compensation & Vehicle Loss Claims */}
          {isNotPlayerFault ? (
            <div className="rounded-xl border border-emerald-500/50 bg-emerald-950/25 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-200">
                  <Banknote className="w-4 h-4 shrink-0 text-emerald-400" />
                  Wnioskowanie o zadośćuczynienie i straty pojazdu
                </span>
                <span className="font-mono text-xs font-black text-emerald-300 tabular-nums">
                  +{formatPLN(totalDriverClaimPln)}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
                <div className="rounded-lg border border-emerald-500/30 bg-slate-950/60 px-2.5 py-2">
                  <span className="block font-sans text-slate-400">
                    Zadośćuczynienie (obrażenia/stres)
                  </span>
                  <strong className="text-emerald-300">
                    +{formatPLN(claimBreakdown.playerInjuryCompPln)}
                  </strong>
                </div>
                <div className="rounded-lg border border-emerald-500/30 bg-slate-950/60 px-2.5 py-2">
                  <span className="block font-sans text-slate-400">Koszty strat pojazdu</span>
                  <strong className="text-emerald-300">
                    +{formatPLN(claimBreakdown.playerVehicleLossPln)}
                  </strong>
                </div>
              </div>
              {totalDriverClaimPln > 0 && (
                <button
                  type="button"
                  onClick={onToggleDriverClaim}
                  className={`min-h-[42px] w-full rounded-xl px-3.5 py-2 text-xs font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer ${
                    scene.driverClaimRequested
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'border border-emerald-400/60 bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-200'
                  }`}
                >
                  <FileCheck2 className="w-4 h-4 shrink-0" />
                  {scene.driverClaimRequested
                    ? `Złożono wniosek o zadośćuczynienie + straty pojazdu (+${formatPLN(totalDriverClaimPln)})`
                    : `Złóż wniosek o zadośćuczynienie + koszty strat pojazdu (+${formatPLN(totalDriverClaimPln)})`}
                </button>
              )}
            </div>
          ) : (
            totalOtherClaimPln > 0 && (
              <div className="rounded-xl border border-rose-500/45 bg-rose-950/25 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-bold text-rose-200">
                    <Banknote className="w-4 h-4 shrink-0 text-rose-400" />
                    Roszczenie poszkodowanego (z Twojej winy)
                  </span>
                  <span className="font-mono text-xs font-black text-rose-300 tabular-nums">
                    {claimBreakdown.coveredByOc
                      ? `${formatPLN(totalOtherClaimPln)} (OC)`
                      : `-${formatPLN(claimBreakdown.driverOutOfPocketOtherPln)}`}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
                  <div className="rounded-lg border border-rose-500/30 bg-slate-950/60 px-2.5 py-2">
                    <span className="block font-sans text-slate-400">
                      Zadośćuczynienie poszkodowanego
                    </span>
                    <strong className="text-rose-200">
                      {formatPLN(claimBreakdown.otherInjuryCompPln)}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-rose-500/30 bg-slate-950/60 px-2.5 py-2">
                    <span className="block font-sans text-slate-400">
                      Koszty strat pojazdu / mienia
                    </span>
                    <strong className="text-rose-200">
                      {formatPLN(claimBreakdown.otherVehicleLossPln)}
                    </strong>
                  </div>
                </div>
                <p className="text-[11px] text-slate-300">
                  {claimBreakdown.coveredByOc
                    ? 'Masz aktywne OC i jesteś trzeźwy — ubezpieczyciel pokryje zadośćuczynienie i straty pojazdu poszkodowanego (0 zł z Twojego konta).'
                    : scene.isIntoxicated
                      ? 'Jazda pod wpływem powoduje regres OC! Pełne koszty zadośćuczynienia i strat pojazdu poszkodowanego zostaną pobrane z Twojego konta.'
                      : 'Brak ważnej polisy OC — pełne koszty zadośćuczynienia i strat pojazdu poszkodowanego pokrywasz bezpośrednio.'}
                </p>
                <button
                  type="button"
                  onClick={onAcknowledgeOtherClaim}
                  className={`min-h-[40px] w-full rounded-xl px-3.5 py-2 text-xs font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer ${
                    scene.otherPartyClaimSettled
                      ? 'bg-amber-600/80 text-white'
                      : 'border border-rose-400/55 bg-rose-950/60 hover:bg-rose-900/70 text-rose-100'
                  }`}
                >
                  <FileCheck2 className="w-4 h-4 shrink-0" />
                  {scene.otherPartyClaimSettled
                    ? 'Roszczenie poszkodowanego przyjęte do rozliczenia'
                    : claimBreakdown.coveredByOc
                      ? 'Zgłoś roszczenie z mojej polisy OC (0 zł z kieszeni)'
                      : `Rozlicz zadośćuczynienie i straty poszkodowanego (-${formatPLN(claimBreakdown.driverOutOfPocketOtherPln)})`}
                </button>
              </div>
            )
          )}
        </div>

        {/* Decision Footer */}
        <div className="border-t border-slate-800 bg-slate-950 p-3.5 sm:p-4 space-y-2">
          <button
            type="button"
            onClick={onResolveStay}
            className="min-h-[48px] w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-3 text-xs sm:text-sm font-bold text-white transition cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {needsUrgentAid
                ? 'Pozostań na miejscu — przyjmij pomoc służb i spisz protokół'
                : 'Pozostań na miejscu i zakończ procedurę powypadkową'}
            </span>
          </button>

          {isHeavilyInjured ? (
            <div className="rounded-xl border border-rose-500/55 bg-rose-950/45 px-3.5 py-2.5 text-center text-xs font-semibold text-rose-100">
              <HeartPulse className="w-4 h-4 inline mr-1.5 -mt-0.5 text-rose-400" />
              Ciężkie obrażenia ({playerInjury.label}) — ucieczka z miejsca wypadku jest niemożliwa.
              Wymagana pomoc ZRM 112 i hospitalizacja.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={dmg.immobilized}
                  onClick={onFleeCar}
                  className="min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-rose-500/50 bg-rose-950/50 hover:bg-rose-900/60 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-2 text-xs font-semibold text-rose-200 transition cursor-pointer"
                >
                  <Car className="w-4 h-4 shrink-0" />
                  <span>
                    {dmg.immobilized ? 'Ucieczka autem (UNIERUCHOMIONE)' : 'Uciekaj samochodem'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onFleeFoot}
                  className="min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-amber-500/50 bg-amber-950/40 hover:bg-amber-900/50 px-3 py-2 text-xs font-semibold text-amber-200 transition cursor-pointer"
                >
                  <Footprints className="w-4 h-4 shrink-0" />
                  <span>Uciekaj pieszo (zostaw pojazd)</span>
                </button>
              </div>
              <p className="text-[10px] text-center text-slate-400">
                <ShieldAlert className="w-3 h-3 inline mr-1 -mt-0.5 text-amber-400" />
                Ucieczka z miejsca zdarzenia (szczególnie z rannymi) uruchamia poszukiwania,
                monitoring i sprawę karną.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
