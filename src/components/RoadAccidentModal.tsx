import React from 'react';
import {
  AlertTriangle,
  Ambulance,
  Car,
  CheckCircle2,
  Flame,
  Footprints,
  HeartPulse,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Wrench,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import {
  ACCIDENT_SEVERITY_LABELS,
  ActiveRoadAccidentScene,
  OBSTACLE_LABELS,
} from '../game/roadAccidentSystem';

interface RoadAccidentModalProps {
  scene: ActiveRoadAccidentScene;
  onCallPolice: () => void;
  onCallAmbulance: () => void;
  onCallFire: () => void;
  onResolveStay: () => void;
  onFleeCar: () => void;
  onFleeFoot: () => void;
}

export const RoadAccidentModal: React.FC<RoadAccidentModalProps> = ({
  scene,
  onCallPolice,
  onCallAmbulance,
  onCallFire,
  onResolveStay,
  onFleeCar,
  onFleeFoot,
}) => {
  const { damageState: dmg, playerInjury, passengerInjury, pedestrian, fault } = scene;
  const needsUrgentAid =
    scene.severity === 'catastrophic' ||
    playerInjury.hospitalDays > 0 ||
    Boolean(pedestrian && (pedestrian.injury === 'serious' || pedestrian.injury === 'unconscious' || pedestrian.injury === 'critical' || pedestrian.injury === 'fatal'));

  const verdictTone =
    fault.verdict === 'no_driver_fault' || fault.verdict === 'pedestrian_fault'
      ? 'border-emerald-500/45 bg-emerald-950/40 text-emerald-200'
      : fault.verdict === 'shared_fault'
        ? 'border-amber-500/45 bg-amber-950/40 text-amber-200'
        : 'border-rose-500/45 bg-rose-950/40 text-rose-200';

  const damageFlags: string[] = [];
  if (dmg.frontCrushPct >= 15) damageFlags.push(`Zgnieciony przód (${dmg.frontCrushPct}%)`);
  if (dmg.rearCrushPct >= 15) damageFlags.push(`Zgnieciony tył (${dmg.rearCrushPct}%)`);
  if (dmg.sideCrushPct >= 15) damageFlags.push(`Wgnieciony bok (${dmg.sideCrushPct}%)`);
  if (dmg.engineDisabled) damageFlags.push('Uszkodzony / unieruchomiony silnik');
  if (dmg.wheelsDamaged) damageFlags.push('Uszkodzone koła i zawieszenie');
  if (dmg.windowsBroken) damageFlags.push('Wybite szyby');
  if (dmg.bodyDeformed) damageFlags.push('Deformacja karoserii');
  if (dmg.rolledOver) damageFlags.push('Dachowanie');
  if (dmg.offRoad) damageFlags.push('Wypadnięcie z drogi');
  if (dmg.immobilized) damageFlags.push('POJAZD UNIERUCHOMIONY');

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
                    MMI · ALERT SYSTEMOWY
                  </span>
                </div>
                <h2 className="font-display text-2xl font-black tracking-[0.12em] text-white leading-none">
                  WYPADEK
                </h2>
                <p className="mt-1 truncate text-xs text-rose-100/90">
                  {ACCIDENT_SEVERITY_LABELS[scene.severity]} · {OBSTACLE_LABELS[scene.obstacleType]} · {scene.locationLabel}
                </p>
              </div>
            </div>
            <div className="shrink-0 text-right font-mono tabular-nums">
              <div className="text-xl font-black text-amber-300">{scene.relativeSpeedKmh} km/h</div>
              <div className="text-[10px] text-rose-200">
                {dmg.immobilized ? 'JAZDA ZABLOKOWANA' : 'TRYB AWARYJNY'}
              </div>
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

          {/* Vehicle Damage Breakdown */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
                Uszkodzenia pojazdu ({scene.plateNumber})
              </span>
              {dmg.needsFireBrigade && (
                <span className="font-mono text-[10px] font-bold text-orange-300 animate-pulse">
                  WYMAGANA STRAŻ POŻARNA
                </span>
              )}
            </div>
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
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                  <HeartPulse className="w-4 h-4 text-rose-400 shrink-0" />
                  Kierowca (Ty)
                </span>
                <span className={`font-mono text-[10px] font-bold ${playerInjury.severity === 'none' ? 'text-emerald-400' : 'text-rose-300'}`}>
                  {playerInjury.label}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">{playerInjury.description}</p>
              {(playerInjury.hospitalDays > 0 || playerInjury.recoveryDays > 0) && (
                <p className="text-[11px] font-mono text-amber-300 tabular-nums pt-0.5">
                  Szpital: {playerInjury.hospitalDays} d · Rekonwalescencja: {playerInjury.recoveryDays} d · Koszt: {formatPLN(playerInjury.treatmentCostPln)}
                </p>
              )}
            </div>

            {passengerInjury && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-200">
                    Pasażer ({passengerInjury.seatbeltFastened ? 'pasy zapięte' : 'bez pasów'})
                  </span>
                  <span className={`font-mono text-[10px] font-bold ${passengerInjury.severity === 'none' ? 'text-emerald-400' : 'text-rose-300'}`}>
                    {passengerInjury.label}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">{passengerInjury.description}</p>
              </div>
            )}
          </div>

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

          {/* Emergency Services Dispatch Buttons */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Służby ratunkowe (możesz wezwać przed zakończeniem sytuacji)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onCallPolice}
                disabled={scene.policeCalled}
                className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer disabled:cursor-default ${
                  scene.policeCalled
                    ? 'border-sky-500/50 bg-sky-950/60 text-sky-200'
                    : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100'
                }`}
              >
                <Siren className="w-4 h-4 shrink-0 text-sky-400" />
                {scene.policeCalled ? 'Policja w drodze' : 'Wezwij Policję'}
              </button>

              <button
                type="button"
                onClick={onCallAmbulance}
                disabled={scene.ambulanceCalled}
                className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer disabled:cursor-default ${
                  scene.ambulanceCalled
                    ? 'border-emerald-500/50 bg-emerald-950/60 text-emerald-200'
                    : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100'
                }`}
              >
                <Ambulance className="w-4 h-4 shrink-0 text-emerald-400" />
                {scene.ambulanceCalled ? 'Pogotowie w drodze' : 'Wezwij Pogotowie'}
              </button>

              <button
                type="button"
                onClick={onCallFire}
                disabled={scene.fireCalled}
                className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer disabled:cursor-default ${
                  scene.fireCalled
                    ? 'border-orange-500/50 bg-orange-950/60 text-orange-200'
                    : dmg.needsFireBrigade
                      ? 'border-orange-500 bg-orange-600/25 hover:bg-orange-600/40 text-orange-100'
                      : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100'
                }`}
              >
                <Flame className="w-4 h-4 shrink-0 text-orange-400" />
                {scene.fireCalled ? 'Straż w drodze' : 'Wezwij Straż Pożarną'}
              </button>
            </div>
          </div>

          {/* Evidence & Preliminary Fault Analysis */}
          <div className={`rounded-xl border p-3.5 space-y-2 ${verdictTone}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-white">
                <Scale className="w-4 h-4 shrink-0" />
                Wstępne ustalenie winy (Policja / Biegły)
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
              <span>Mandat: <strong>{formatPLN(fault.recommendedFinePln)}</strong></span>
              <span>Punkty: <strong>+{fault.recommendedPenaltyPoints}</strong></span>
              {fault.retainLicense && <span className="text-rose-200 font-bold">ZATRZYMANIE PRAWA JAZDY</span>}
              {fault.criminalCase && <span className="text-rose-200 font-bold">POSTĘPOWANIE KARNE</span>}
            </div>
          </div>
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
            Ucieczka z miejsca zdarzenia (szczególnie z rannymi) uruchamia poszukiwania, monitoring i sprawę karną.
          </p>
        </div>
      </div>
    </div>
  );
};
