import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Gauge, Power, Volume2, VolumeX, Wind } from 'lucide-react';
import {
  carEngineAudio,
  resolveVehicleAcousticProfile,
  type EngineAudioPreviewPreset,
  type ShowroomAudioSnapshot,
} from '../game/carEngineAudio';
import type { OwnedCar } from '../game/cars';

export interface EngineSoundPreviewBarProps {
  car: OwnedCar;
  venue: 'garage' | 'showroom';
  compact?: boolean;
  className?: string;
}

const PRESET_OPTIONS: Array<{
  id: EngineAudioPreviewPreset;
  label: string;
  hint: string;
}> = [
  { id: 'auto', label: 'Auto', hint: 'Oryginalny dźwięk tego auta' },
  { id: 'v8_biturbo', label: 'V8 Biturbo', hint: 'Bulgot cross-plane V8 + podwójne turbo i BOV' },
  { id: 'v8_na', label: 'V8 NA', hint: 'Czyste wolnossące V8 z głębokim wydechem' },
  { id: 'turbo_sport', label: 'Turbo Sport', hint: 'Mocny gwizd turbiny, blow-off i strzały' },
];

export const EngineSoundPreviewBar: React.FC<EngineSoundPreviewBarProps> = ({
  car,
  venue,
  compact = false,
  className = '',
}) => {
  const [preset, setPreset] = useState<EngineAudioPreviewPreset>('auto');
  const [snap, setSnap] = useState<ShowroomAudioSnapshot>(() =>
    carEngineAudio.getShowroomSnapshot()
  );
  const [holdingGas, setHoldingGas] = useState(false);
  const carIdRef = useRef(car.id);

  const baseProfile = useMemo(() => resolveVehicleAcousticProfile(car), [car]);

  useEffect(() => {
    const unsub = carEngineAudio.subscribeShowroom((next) => setSnap(next));
    return () => {
      unsub();
    };
  }, []);

  // Stop audio preview cleanly when unmounting or switching vehicles
  useEffect(() => {
    if (carIdRef.current !== car.id) {
      carIdRef.current = car.id;
      setHoldingGas(false);
      carEngineAudio.stopShowroomPreview(false);
    }
  }, [car.id]);

  useEffect(() => {
    return () => {
      carEngineAudio.stopShowroomPreview(false);
    };
  }, []);

  const isRunningHere = snap.active && snap.venue === venue;
  const rpmPct = snap.maxRpm > 0 ? Math.min(100, Math.round((snap.rpm / snap.maxRpm) * 100)) : 0;
  const maxBoostBar = snap.isBiturbo ? 1.65 : 1.25;
  const boostPct = snap.hasTurbo
    ? Math.min(100, Math.round((snap.boostBar / maxBoostBar) * 100))
    : 0;

  const engineBadge = useMemo(() => {
    if (preset === 'v8_biturbo') return 'V8 BITURBO';
    if (preset === 'v8_na') return 'V8 WOLNOSSĄCE';
    if (preset === 'turbo_sport') return 'TURBO SPORT';
    if (baseProfile.category === 'ev') return 'EV';
    const cyl = baseProfile.cylinders >= 8 ? `V${baseProfile.cylinders}` : `${baseProfile.cylinders}-cyl`;
    const fi =
      baseProfile.forcedInduction === 'biturbo'
        ? ' Biturbo'
        : baseProfile.forcedInduction === 'turbo'
          ? ' Turbo'
          : ' NA';
    return `${cyl}${fi}`;
  }, [preset, baseProfile]);

  const handleToggleEngine = () => {
    carEngineAudio.unlockFromGesture();
    if (isRunningHere) {
      setHoldingGas(false);
      carEngineAudio.stopShowroomPreview(true);
    } else {
      carEngineAudio.startShowroomIdle(car, preset, venue);
    }
  };

  const handleRevBurst = () => {
    carEngineAudio.unlockFromGesture();
    carEngineAudio.playShowroomRevBurst(car, preset, venue, 0.96);
  };

  const handlePresetChange = (next: EngineAudioPreviewPreset) => {
    setPreset(next);
    carEngineAudio.setShowroomPreset(next);
  };

  const handleGasDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    carEngineAudio.unlockFromGesture();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setHoldingGas(true);
    carEngineAudio.setShowroomHoldGas(true, car, preset, venue);
  };

  const handleGasUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!holdingGas) return;
    setHoldingGas(false);
    carEngineAudio.setShowroomHoldGas(false, car, preset, venue);
  };

  const phaseText = !isRunningHere
    ? 'Silnik wyłączony'
    : snap.phase === 'starting'
      ? 'Rozruch na zimno'
      : snap.phase === 'revving'
        ? 'Wysokie obroty'
        : snap.phase === 'bov_overrun'
          ? snap.hasTurbo
            ? 'Blow-Off / strzały'
            : 'Zejście / strzały'
          : 'Bieg jałowy';

  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 ${
        compact ? 'p-2.5 space-y-2' : 'p-3.5 space-y-2.5'
      } shadow-sm ${className}`}
    >
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-300 shrink-0">
            <Gauge className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-bold tracking-tight text-white truncate">
                Dźwięk silnika · {engineBadge}
              </p>
              <span className="hidden sm:inline text-[10px] font-mono text-slate-400">
                {venue === 'garage' ? 'Akustyka: Garaż' : 'Akustyka: Salon 3D'}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">{phaseText}</p>
          </div>
        </div>

        {/* Preset switcher */}
        <div className="flex items-center gap-1 flex-wrap">
          {PRESET_OPTIONS.map((opt) => {
            const active = preset === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                title={opt.hint}
                onClick={() => handlePresetChange(opt.id)}
                className={`h-7 px-2 rounded-lg text-[10px] font-bold transition cursor-pointer whitespace-nowrap border ${
                  active
                    ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.1]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              carEngineAudio.toggleMute();
              setSnap(carEngineAudio.getShowroomSnapshot());
            }}
            title={snap.muted ? 'Włącz dźwięk silnika' : 'Wycisz dźwięk silnika'}
            className={`h-7 w-7 rounded-lg inline-flex items-center justify-center border cursor-pointer transition ${
              snap.muted
                ? 'border-rose-500/50 bg-rose-950/60 text-rose-300'
                : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.1]'
            }`}
          >
            {snap.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Action buttons + live RPM & Turbo Boost meters */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleEngine}
            className={`h-9 px-3 rounded-lg border text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer transition active:scale-95 ${
              isRunningHere
                ? 'border-emerald-400/70 bg-emerald-600/25 text-emerald-200 hover:bg-emerald-600/35'
                : 'border-amber-400/65 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
            }`}
          >
            <Power className="w-3.5 h-3.5 shrink-0" />
            <span>{isRunningHere ? 'Zgaś' : 'Odpal'}</span>
          </button>

          <button
            type="button"
            onClick={handleRevBurst}
            className="h-9 px-3 rounded-lg border border-orange-400/60 bg-orange-500/20 hover:bg-orange-500/30 text-orange-200 text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer transition active:scale-95"
          >
            <Flame className="w-3.5 h-3.5 shrink-0" />
            <span>Przegazuj</span>
          </button>

          <button
            type="button"
            onPointerDown={handleGasDown}
            onPointerUp={handleGasUp}
            onPointerCancel={handleGasUp}
            onPointerLeave={handleGasUp}
            className={`h-9 px-3 rounded-lg border text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer select-none touch-none transition ${
              holdingGas
                ? 'border-emerald-300 bg-emerald-500 text-slate-950 scale-95 shadow-[0_0_16px_rgba(16,185,129,0.55)]'
                : 'border-sky-400/55 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200'
            }`}
            title="Przytrzymaj, aby wkręcić obroty i naładować turbo. Puść, aby usłyszeć blow-off i strzały!"
          >
            <Wind className="w-3.5 h-3.5 shrink-0" />
            <span>Trzymaj GAZ</span>
          </button>
        </div>

        {/* Live RPM & Boost Telemetry */}
        <div className="flex-1 grid grid-cols-2 gap-2 min-w-0">
          <div className="rounded-lg border border-white/10 bg-slate-900/90 px-2.5 py-1.5">
            <div className="flex items-baseline justify-between text-[10px] font-mono tabular-nums">
              <span className="text-slate-400">OBROTY</span>
              <span className={`font-bold ${rpmPct > 80 ? 'text-rose-400' : 'text-white'}`}>
                {isRunningHere ? snap.rpm.toLocaleString('pl-PL') : '0'} RPM
              </span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-[width] duration-75 ${
                  rpmPct > 82
                    ? 'bg-rose-500'
                    : rpmPct > 55
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                }`}
                style={{ width: `${isRunningHere ? rpmPct : 0}%` }}
              />
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-slate-900/90 px-2.5 py-1.5">
            <div className="flex items-baseline justify-between text-[10px] font-mono tabular-nums">
              <span className="text-slate-400">TURBO</span>
              <span className={`font-bold ${snap.boostBar > 0.6 ? 'text-cyan-300' : 'text-slate-300'}`}>
                {isRunningHere && snap.hasTurbo
                  ? `${snap.boostBar.toFixed(2)} bar`
                  : snap.hasTurbo
                    ? '0.00 bar'
                    : 'N/A'}
              </span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-cyan-400 transition-[width] duration-75"
                style={{ width: `${isRunningHere && snap.hasTurbo ? boostPct : 0}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
