import React, { useEffect, useRef } from 'react';
import { SaveGame } from '../game/types';
import { computePsychoactiveSceneFx } from '../game/psychoactiveVisuals';
import { evaluateSubstanceInteractions } from '../game/psychoactiveCatalog';
import {
  renderPsychoactiveVisions,
  VISION_CAPTION_BY_STYLE,
} from './psychoactiveVisionsRenderer';

interface PsychoactiveSceneFxLayerProps {
  save: SaveGame;
  compact?: boolean;
  showPhaseBanner?: boolean;
}

/**
 * Real-time procedural overlay rendering per-substance visual effects, apparitions,
 * and hallucinations directly over the live game scenario canvas (DMT entities & portals,
 * glowing mushrooms & woodland spirits, LSD floating eyes, mescaline desert totems,
 * crystal meth shadow figures, opioid ghosts, salvia dimension cracks, ketamine K-hole
 * astral echoes, etc.) plus a compact live phase & vision banner.
 */
export const PsychoactiveSceneFxLayer: React.FC<PsychoactiveSceneFxLayerProps> = ({
  save,
  compact = false,
  showPhaseBanner = true,
}) => {
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const saveRef = useRef<SaveGame>(save);
  saveRef.current = save;

  const hasSessions = (save.psychoactive?.activeSessions?.length || 0) > 0;

  useEffect(() => {
    if (!hasSessions) return;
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

      if (!fx.hasActive || !fx.dominantProfile || !fx.dominantSession) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const prof = fx.dominantProfile;
      const phase = fx.dominantSession.currentPhase;
      const strength = Math.min(1, fx.effectiveStrength);
      const isActivePhase = phase === 'onset' || phase === 'peak' || phase === 'offset';
      const isComedown = phase === 'comedown';
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.hypot(cx, cy);

      // 1. Tunnel / vignette wash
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

      // 2. Per-substance procedural visions & hallucinations right inside the scenery
      if ((isActivePhase || isComedown) && prof.hallucinationStrength > 0.05) {
        const phaseVisionBoost = isComedown ? 0.32 : 1.0;
        const hs = prof.hallucinationStrength * Math.max(0.3, strength) * phaseVisionBoost;
        const speed = reducedMotion ? 0.25 : 1.0;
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
    return () => cancelAnimationFrame(rafId);
  }, [hasSessions, compact]);

  if (!hasSessions) return null;

  const fxNow = computePsychoactiveSceneFx(save, 0, false);
  const interaction = evaluateSubstanceInteractions(
    (save.psychoactive?.activeSessions || []).map((s) => s.substanceId),
    save.intoxicationLevel || 0
  );
  const activePhaseNow = fxNow.dominantSession?.currentPhase;
  const showVisionLine =
    fxNow.dominantProfile &&
    (activePhaseNow === 'onset' || activePhaseNow === 'peak' || activePhaseNow === 'offset');

  return (
    <>
      <canvas
        ref={fxCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[15] block h-full w-full"
      />

      {showPhaseBanner && fxNow.dominantSession && fxNow.dominantProfile && (
        <div className="pointer-events-none absolute bottom-16 left-2 right-2 z-[25] flex flex-col items-center gap-1 sm:bottom-20">
          <div
            className="w-full max-w-md rounded-xl border bg-slate-950/80 px-3 py-2 text-slate-100 shadow-xl backdrop-blur-sm"
            style={{ borderColor: `${fxNow.dominantProfile.accentHex}99` }}
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
              <span className="truncate">
                {fxNow.activeList[0]?.icon} {fxNow.activeList[0]?.name}
                {fxNow.activeList.length > 1 ? ` +${fxNow.activeList.length - 1}` : ''} •{' '}
                <span style={{ color: fxNow.dominantProfile.accentHex }}>
                  {fxNow.dominantPhaseLabel}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[10px] text-slate-300">
                {fxNow.dominantSession.phaseProgressPct}%
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${Math.max(4, fxNow.dominantSession.phaseProgressPct)}%`,
                  backgroundColor: fxNow.dominantProfile.accentHex,
                }}
              />
            </div>
            <p className="mt-1 text-[10px] leading-snug text-slate-200">
              {fxNow.dominantCaption}
            </p>
            {showVisionLine && (
              <p
                className="mt-0.5 text-[10px] font-semibold leading-snug"
                style={{ color: fxNow.dominantProfile.accentHex }}
              >
                {VISION_CAPTION_BY_STYLE[fxNow.dominantProfile.style]}
              </p>
            )}
            {interaction.severityScore >= 70 && (
              <p className="mt-1 text-[10px] font-bold text-rose-400">
                ⚠️ {interaction.summaryLabel}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
};
