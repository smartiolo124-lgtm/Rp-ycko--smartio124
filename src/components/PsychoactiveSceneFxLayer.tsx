import React, { useEffect, useRef } from 'react';
import { SaveGame } from '../game/types';
import { computePsychoactiveSceneFx } from '../game/psychoactiveVisuals';
import { evaluateSubstanceInteractions } from '../game/psychoactiveCatalog';
import {
  renderPsychoactiveVisions,
  VISION_CAPTION_BY_STYLE,
} from './psychoactiveVisionsRenderer';
import { renderTripVisualMode } from './tripWorldRenderer';
import {
  clearPsychedelicAudioState,
  updatePsychedelicAudioState,
} from '../game/psychoactiveAudio';

interface PsychoactiveSceneFxLayerProps {
  save: SaveGame;
  compact?: boolean;
  showPhaseBanner?: boolean;
}

/**
 * Real-time procedural overlay rendering per-substance visual effects, melting
 * scenery displacement filter, other-dimensional portals, sunlit soft-pink
 * paradise worlds (mountains, forest, sea), and apparitions directly over the
 * live game scenario canvas, plus a live phase & sub-phase banner.
 */
export const PsychoactiveSceneFxLayer: React.FC<PsychoactiveSceneFxLayerProps> = ({
  save,
  compact = false,
  showPhaseBanner = true,
}) => {
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const meltTurbRef = useRef<SVGFETurbulenceElement | null>(null);
  const meltDispRef = useRef<SVGFEDisplacementMapElement | null>(null);
  const saveRef = useRef<SaveGame>(save);
  saveRef.current = save;

  const hasSessions = (save.psychoactive?.activeSessions?.length || 0) > 0;

  useEffect(() => {
    if (!hasSessions) {
      if (!compact) clearPsychedelicAudioState();
      return;
    }
    const canvas = fxCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const startTs = performance.now();

    const draw = (now: number) => {
      const parent = canvas.parentElement;
      const w = Math.max(1, parent?.clientWidth || 320);
      const h = Math.max(1, parent?.clientHeight || 200);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const nowSec = Math.max(0, (now - startTs) / 1000);
      const s = saveRef.current;
      const fx = computePsychoactiveSceneFx(s, nowSec, reducedMotion);
      ctx.clearRect(0, 0, w, h);

      // Animate SVG liquid melting filter used directly on the live game canvas
      if (meltTurbRef.current && meltDispRef.current && !compact) {
        if (!reducedMotion && fx.hasActive && fx.meltStrength > 0.14) {
          const bfX = (0.008 + 0.007 * Math.sin(nowSec * 0.65)).toFixed(4);
          const bfY = (0.014 + 0.012 * Math.cos(nowSec * 0.48)).toFixed(4);
          const dispScale = (fx.meltStrength * 34).toFixed(1);
          meltTurbRef.current.setAttribute('baseFrequency', `${bfX} ${bfY}`);
          meltDispRef.current.setAttribute('scale', dispScale);
        } else {
          meltDispRef.current.setAttribute('scale', '0');
        }
      }

      if (!fx.hasActive || !fx.dominantProfile || !fx.dominantSession) {
        if (!compact) clearPsychedelicAudioState();
        rafId = requestAnimationFrame(draw);
        return;
      }

      // Sync real-time psychedelic audio filters & ambient soundscapes from main live view
      if (!compact) {
        updatePsychedelicAudioState(fx, nowSec);
      }

      const prof = fx.dominantProfile;
      const phase = fx.dominantSession.currentPhase;
      const strength = Math.min(1, fx.effectiveStrength);
      const isActivePhase = phase === 'onset' || phase === 'peak' || phase === 'offset';
      const isComedown = phase === 'comedown';
      const isParadise = fx.paradiseStrength > 0.25 && isActivePhase;
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.hypot(cx, cy);
      const speed = reducedMotion ? 0.25 : 1.0;

      // 1. Tunnel / luminous rose-gold wash (bright sunlit edge glow during paradise modes)
      if (isParadise) {
        const sunVig = ctx.createRadialGradient(
          cx,
          cy,
          Math.max(0.5, maxR * 0.25),
          cx,
          cy,
          Math.max(1, maxR)
        );
        sunVig.addColorStop(0, 'rgba(255, 251, 235, 0)');
        sunVig.addColorStop(1, `rgba(251, 207, 232, ${(0.34 * fx.paradiseStrength).toFixed(3)})`);
        ctx.save();
        ctx.fillStyle = sunVig;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      } else {
        const vigAlpha = Math.min(
          0.92,
          (isActivePhase ? prof.tunnelStrength : 0.35) * Math.max(0.25, strength)
        );
        const vig = ctx.createRadialGradient(
          cx,
          cy,
          Math.max(
            0.5,
            maxR *
              (isActivePhase
                ? Math.max(0.18, 0.56 - prof.tunnelStrength * 0.32 * strength)
                : 0.38)
          ),
          cx,
          cy,
          Math.max(1, maxR)
        );
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, prof.vignetteColor);
        ctx.save();
        ctx.globalAlpha = vigAlpha;
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // 2. Active trip world transformation (melting curtains, other dimensions, sunlit pink paradise)
      if (isActivePhase && fx.tripMode !== 'none') {
        renderTripVisualMode({
          ctx,
          w,
          h,
          nowSec,
          speed,
          mode: fx.tripMode,
          meltStrength: fx.meltStrength,
          dimensionStrength: fx.dimensionStrength,
          paradiseStrength: fx.paradiseStrength,
          pinkSunGlow: fx.pinkSunGlow,
          accentHex: fx.tripAccentHex || prof.accentHex,
          secondaryHex: fx.tripSecondaryHex || prof.secondaryHex,
          compact,
        });
      }

      // 3. Per-substance procedural visions & hallucinations layered gently on top
      if ((isActivePhase || isComedown) && prof.hallucinationStrength > 0.05) {
        const phaseVisionBoost = isComedown ? 0.32 : isParadise ? 0.42 : 1.0;
        const hs = prof.hallucinationStrength * Math.max(0.3, strength) * phaseVisionBoost;
        ctx.save();
        renderPsychoactiveVisions({
          ctx,
          w,
          h,
          nowSec,
          speed,
          hs,
          compact,
          reducedMotion,
          prof,
        });
        ctx.restore();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      if (meltDispRef.current) {
        meltDispRef.current.setAttribute('scale', '0');
      }
      if (!compact) {
        clearPsychedelicAudioState();
      }
    };
  }, [hasSessions, compact]);

  const craving = save.psychoactive?.unfulfilledCraving ?? null;
  if (!hasSessions && !craving) return null;

  const fxNow = computePsychoactiveSceneFx(save, 0, false);
  const interaction = evaluateSubstanceInteractions(
    (save.psychoactive?.activeSessions || []).map((s) => s.substanceId),
    save.intoxicationLevel || 0
  );
  const activePhaseNow = fxNow.dominantSession?.currentPhase;
  const showVisionLine =
    fxNow.dominantProfile &&
    (activePhaseNow === 'onset' || activePhaseNow === 'peak' || activePhaseNow === 'offset');
  const activeAccent = fxNow.tripAccentHex || fxNow.dominantProfile?.accentHex || '#f472b6';
  const hasMultipleStages = fxNow.tripStagesForPhase.length > 1;
  const isLightPinkParadise = fxNow.paradiseStrength > 0.45;

  return (
    <>
      {hasSessions && !compact && (
        <svg
          aria-hidden="true"
          className="pointer-events-none fixed h-0 w-0 overflow-hidden"
          style={{ position: 'fixed', width: 0, height: 0, pointerEvents: 'none' }}
        >
          <defs>
            <filter id="psy-live-melt" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence
                ref={meltTurbRef}
                type="fractalNoise"
                baseFrequency="0.01 0.018"
                numOctaves="2"
                seed="7"
                result="noise"
              />
              <feDisplacementMap
                ref={meltDispRef}
                in="SourceGraphic"
                in2="noise"
                scale="0"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}

      {hasSessions && (
        <canvas
          ref={fxCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[15] block h-full w-full"
        />
      )}

      {showPhaseBanner && craving && !hasSessions && (
        <div className="pointer-events-none absolute bottom-16 left-2 right-2 z-[25] flex flex-col items-center gap-1 sm:bottom-20">
          <div className="w-full max-w-md rounded-xl border border-slate-400/70 bg-slate-950/88 px-3 py-2 text-slate-200 shadow-xl backdrop-blur-sm">
            <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-slate-100">
              <span className="truncate">
                🌫️ Silny głód: {craving.icon} {craving.substanceName}
              </span>
              <span className="shrink-0 font-mono text-[10px] text-slate-400">
                Szarość {fxNow.cravingGrayscalePct}%
              </span>
            </div>
            <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
              {craving.reason}
            </p>
          </div>
        </div>
      )}

      {showPhaseBanner && fxNow.dominantSession && fxNow.dominantProfile && (
        <div className="pointer-events-none absolute bottom-16 left-2 right-2 z-[25] flex flex-col items-center gap-1 sm:bottom-20">
          <div
            className={`w-full max-w-md rounded-xl border px-3 py-2 shadow-xl backdrop-blur-sm ${
              isLightPinkParadise
                ? 'bg-rose-950/68 text-rose-50'
                : 'bg-slate-950/80 text-slate-100'
            }`}
            style={{ borderColor: `${activeAccent}bb` }}
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
              <span className="truncate">
                {fxNow.activeList[0]?.icon} {fxNow.activeList[0]?.name}
                {fxNow.activeList.length > 1 ? ` +${fxNow.activeList.length - 1}` : ''} •{' '}
                <span style={{ color: activeAccent }}>
                  {fxNow.dominantPhaseLabel}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[10px] text-rose-100/90">
                {fxNow.dominantSession.phaseProgressPct}%
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800/80">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${Math.max(4, fxNow.dominantSession.phaseProgressPct)}%`,
                  backgroundColor: activeAccent,
                }}
              />
            </div>

            {fxNow.tripSubPhaseLabel && showVisionLine && (
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span
                  className="truncate text-[10px] font-extrabold tracking-tight"
                  style={{ color: activeAccent }}
                >
                  {fxNow.tripSubPhaseLabel}
                </span>
                {hasMultipleStages && (
                  <div className="flex shrink-0 items-center gap-1">
                    {fxNow.tripStagesForPhase.map((st, idx) => (
                      <span
                        key={st.id}
                        className="h-1.5 rounded-full transition-all"
                        style={{
                          width: idx === fxNow.activeTripStageIndex ? 14 : 6,
                          backgroundColor:
                            idx === fxNow.activeTripStageIndex
                              ? activeAccent
                              : 'rgba(255,255,255,0.28)',
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            <p className="mt-0.5 text-[10px] leading-snug text-slate-100/95">
              {fxNow.tripSubPhaseCaption && showVisionLine
                ? fxNow.tripSubPhaseCaption
                : fxNow.dominantCaption}
            </p>
            {showVisionLine && !fxNow.tripSubPhaseLabel && (
              <p
                className="mt-0.5 text-[10px] font-semibold leading-snug"
                style={{ color: activeAccent }}
              >
                {VISION_CAPTION_BY_STYLE[fxNow.dominantProfile.style]}
              </p>
            )}
            {interaction.severityScore >= 70 && (
              <p className="mt-1 text-[10px] font-bold text-rose-300">
                ⚠️ {interaction.summaryLabel}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
};
