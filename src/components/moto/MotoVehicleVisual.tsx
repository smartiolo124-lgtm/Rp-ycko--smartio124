import React, { useEffect, useState } from 'react';
import { getImmediateMotoPhotoUrl, MotoPhotoAngle, resolveMotoPhotoUrl } from '../../assets/moto/motoPhotoRegistry';
import { getMotoModelById } from '../../game/motoCatalog';
import type { MotoVehicleCategory } from '../../game/types';

interface MotoStudioSvgProps {
  category: MotoVehicleCategory;
  brand: string;
  modelName: string;
  accentHex: string;
  angle: MotoPhotoAngle;
  isElectric: boolean;
}

const MotoStudioVectorView: React.FC<MotoStudioSvgProps> = ({
  category,
  brand,
  modelName,
  accentHex,
  angle,
  isElectric,
}) => {
  const isScooter = category === 'escooter';
  const isQuad = category === 'quad';
  const isOffroad =
    category === 'electric_cross' ||
    category === 'cross_budget' ||
    category === 'motocross' ||
    category === 'enduro';

  return (
    <svg
      viewBox="0 0 360 220"
      className="w-full h-full select-none"
      role="img"
      aria-label={`${brand} ${modelName} (${angle})`}
    >
      <defs>
        <linearGradient id={`bg_${angle}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="80%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <radialGradient id="floorGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(15,23,42,0.22)" />
          <stop offset="100%" stopColor="rgba(15,23,42,0)" />
        </radialGradient>
      </defs>

      <rect width="360" height="220" fill={`url(#bg_${angle})`} />
      <ellipse cx="180" cy="186" rx="115" ry="16" fill="url(#floorGlow)" />

      {/* Studio badge */}
      <g opacity="0.72">
        <rect x="12" y="10" width="124" height="20" rx="5" fill="#0f172a" />
        <text x="20" y="24" fill="#f8fafc" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">
          {angle === 'side'
            ? 'STUDIO · BOK'
            : angle === 'three_quarter'
              ? 'WIDOK 3/4'
              : angle === 'front'
                ? 'WIDOK PRZÓD'
                : angle === 'rear'
                  ? 'WIDOK TYŁ'
                  : 'DETALE / NAPĘD'}
        </text>
      </g>

      {angle === 'front' ? (
        <g transform="translate(180, 114)">
          {isQuad ? (
            <>
              <rect x="-78" y="14" width="32" height="58" rx="9" fill="#1e293b" stroke="#0f172a" strokeWidth="3" />
              <rect x="46" y="14" width="32" height="58" rx="9" fill="#1e293b" stroke="#0f172a" strokeWidth="3" />
              <path d="M-56,16 L56,16 L46,-26 L-46,-26 Z" fill={accentHex} stroke="#0f172a" strokeWidth="2.5" />
              <rect x="-42" y="-18" width="22" height="12" rx="4" fill="#fef08a" stroke="#0f172a" strokeWidth="1.5" />
              <rect x="20" y="-18" width="22" height="12" rx="4" fill="#fef08a" stroke="#0f172a" strokeWidth="1.5" />
              <path d="M-44,-48 L44,-48" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
              <rect x="-24" y="24" width="48" height="18" rx="3" fill="#475569" />
            </>
          ) : isScooter ? (
            <>
              <rect x="-12" y="22" width="24" height="52" rx="10" fill="#1e293b" />
              <line x1="0" y1="24" x2="0" y2="-62" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" />
              <line x1="-38" y1="-60" x2="38" y2="-60" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" />
              <circle cx="0" cy="-42" r="7" fill="#fef08a" stroke={accentHex} strokeWidth="2.5" />
              <rect x="-24" y="54" width="48" height="12" rx="5" fill={accentHex} />
            </>
          ) : (
            <>
              <rect x="-15" y="12" width="30" height="62" rx="11" fill="#1e293b" stroke="#0f172a" strokeWidth="2.5" />
              <line x1="-22" y1="-34" x2="-16" y2="38" stroke="#cbd5e1" strokeWidth="6" />
              <line x1="22" y1="-34" x2="16" y2="38" stroke="#cbd5e1" strokeWidth="6" />
              <path d="M-30,-44 L30,-44 L22,2 L-22,2 Z" fill={accentHex} stroke="#0f172a" strokeWidth="2.5" />
              <polygon points="-14,-28 14,-28 9,-12 -9,-12" fill="#fef9c3" stroke="#0f172a" strokeWidth="1.5" />
              <line x1="-54" y1="-48" x2="54" y2="-48" stroke="#1e293b" strokeWidth="5.5" strokeLinecap="round" />
              <ellipse cx="-44" cy="-60" rx="10" ry="6" fill="#0f172a" />
              <ellipse cx="44" cy="-60" rx="10" ry="6" fill="#0f172a" />
            </>
          )}
        </g>
      ) : angle === 'rear' ? (
        <g transform="translate(180, 114)">
          {isQuad ? (
            <>
              <rect x="-82" y="10" width="36" height="62" rx="9" fill="#1e293b" stroke="#0f172a" strokeWidth="3" />
              <rect x="46" y="10" width="36" height="62" rx="9" fill="#1e293b" stroke="#0f172a" strokeWidth="3" />
              <path d="M-54,12 L54,12 L42,-28 L-42,-28 Z" fill={accentHex} stroke="#0f172a" strokeWidth="2.5" />
              <rect x="-32" y="-12" width="16" height="8" rx="3" fill="#ef4444" />
              <rect x="16" y="-12" width="16" height="8" rx="3" fill="#ef4444" />
              <circle cx="34" cy="24" r="9" fill="#64748b" stroke="#0f172a" strokeWidth="2" />
              <rect x="-18" y="18" width="36" height="20" rx="2" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
            </>
          ) : isScooter ? (
            <>
              <rect x="-12" y="22" width="24" height="52" rx="10" fill="#1e293b" />
              <path d="M-24,42 L24,42 L18,58 L-18,58 Z" fill={accentHex} />
              <rect x="-8" y="28" width="16" height="6" rx="2" fill="#ef4444" />
              <line x1="0" y1="22" x2="0" y2="-56" stroke="#334155" strokeWidth="7" strokeLinecap="round" />
              <line x1="-34" y1="-56" x2="34" y2="-56" stroke="#0f172a" strokeWidth="5.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <rect x="-20" y="10" width="40" height="64" rx="14" fill="#1e293b" stroke="#0f172a" strokeWidth="2.5" />
              <path d="M-26,-36 L26,-36 L14,4 L-14,4 Z" fill={accentHex} stroke="#0f172a" strokeWidth="2.5" />
              <rect x="-14" y="-20" width="28" height="8" rx="3" fill="#ef4444" />
              <rect x="-16" y="4" width="32" height="18" rx="2" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
              {!isElectric && <ellipse cx="32" cy="18" rx="8" ry="12" fill="#64748b" stroke="#0f172a" strokeWidth="2" />}
            </>
          )}
        </g>
      ) : angle === 'detail' ? (
        <g transform="translate(180, 114)">
          <rect x="-120" y="-44" width="240" height="106" rx="14" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
          <circle cx="-55" cy="12" r="34" fill="#1e293b" stroke={accentHex} strokeWidth="6" />
          <circle cx="-55" cy="12" r="14" fill="#94a3b8" />
          <rect x="8" y="-26" width="94" height="72" rx="10" fill="#0f172a" />
          <path d="M22,20 L55,-8 L88,20" fill="none" stroke={accentHex} strokeWidth="5" strokeLinecap="round" />
          <text x="55" y="4" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700" fontFamily="sans-serif">
            {isElectric ? 'BMS EV DRIVE' : 'SILNIK / UKŁAD'}
          </text>
          <text x="55" y="34" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="sans-serif">
            {brand.toUpperCase()} SPEC
          </text>
        </g>
      ) : (
        /* Side or 3/4 view — scaleX slight perspective shift for 3/4 */
        <g transform={`translate(180, 126) ${angle === 'three_quarter' ? 'scale(0.94, 1) skewX(-6)' : ''}`}>
          {isScooter ? (
            <>
              <circle cx="-64" cy="36" r="22" fill="#1e293b" stroke="#0f172a" strokeWidth="3" />
              <circle cx="-64" cy="36" r="10" fill={accentHex} />
              <circle cx="66" cy="36" r="22" fill="#1e293b" stroke="#0f172a" strokeWidth="3" />
              <circle cx="66" cy="36" r="10" fill="#64748b" />
              <rect x="-56" y="28" width="114" height="13" rx="6" fill="#0f172a" />
              <rect x="-48" y="25" width="96" height="5" rx="2.5" fill={accentHex} />
              <line x1="60" y1="32" x2="36" y2="-66" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" />
              <line x1="20" y1="-66" x2="54" y2="-66" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" />
              <circle cx="42" cy="-54" r="5" fill="#fef08a" />
            </>
          ) : isQuad ? (
            <>
              <circle cx="-68" cy="32" r="28" fill="#1e293b" stroke="#0f172a" strokeWidth="4" />
              <circle cx="-68" cy="32" r="13" fill="#64748b" />
              <circle cx="68" cy="32" r="28" fill="#1e293b" stroke="#0f172a" strokeWidth="4" />
              <circle cx="68" cy="32" r="13" fill="#64748b" />
              <path d="M-84,8 L-30,-22 L38,-22 L88,4 L70,22 L-66,22 Z" fill={accentHex} stroke="#0f172a" strokeWidth="2.5" />
              <path d="M-42,-22 L8,-22 L18,-36 L-36,-36 Z" fill="#0f172a" />
              <line x1="42" y1="-22" x2="56" y2="-52" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
              <line x1="44" y1="-52" x2="70" y2="-52" stroke="#0f172a" strokeWidth="5.5" strokeLinecap="round" />
              <rect x="-26" y="-8" width="52" height="26" rx="4" fill="#334155" />
            </>
          ) : isOffroad ? (
            <>
              <circle cx="-74" cy="30" r="32" fill="#1e293b" stroke="#0f172a" strokeWidth="4" strokeDasharray="7 3" />
              <circle cx="-74" cy="30" r="19" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
              <circle cx="76" cy="30" r="32" fill="#1e293b" stroke="#0f172a" strokeWidth="4" strokeDasharray="7 3" />
              <circle cx="76" cy="30" r="19" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
              <line x1="76" y1="30" x2="40" y2="-48" stroke="#cbd5e1" strokeWidth="7" strokeLinecap="round" />
              <path d="M-76,-12 L-14,-28 L42,-24 L68,-34 L34,-8 L-32,8 Z" fill={accentHex} stroke="#0f172a" strokeWidth="2.5" />
              <path d="M-48,-24 L6,-28 L12,-18 L-44,-14 Z" fill="#0f172a" />
              <rect x="-22" y="-10" width="44" height="32" rx="6" fill={isElectric ? '#0f172a' : '#475569'} stroke="#1e293b" strokeWidth="2" />
              {isElectric ? (
                <text x="0" y="10" textAnchor="middle" fill="#22d3ee" fontSize="10" fontWeight="800" fontFamily="sans-serif">EV</text>
              ) : (
                <path d="M-18,10 L-70,-8 L-74,0 L-22,18 Z" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.5" />
              )}
              <line x1="36" y1="-48" x2="54" y2="-56" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
            </>
          ) : (
            /* Road motorcycle */
            <>
              <circle cx="-72" cy="32" r="29" fill="#1e293b" stroke="#0f172a" strokeWidth="4" />
              <circle cx="-72" cy="32" r="17" fill="none" stroke={accentHex} strokeWidth="2.5" />
              <circle cx="74" cy="32" r="29" fill="#1e293b" stroke="#0f172a" strokeWidth="4" />
              <circle cx="74" cy="32" r="17" fill="none" stroke={accentHex} strokeWidth="2.5" />
              <line x1="74" y1="32" x2="44" y2="-44" stroke="#cbd5e1" strokeWidth="6.5" strokeLinecap="round" />
              <path d="M-76,-8 L-28,-22 L28,-36 L68,-26 L56,4 L-26,12 Z" fill={accentHex} stroke="#0f172a" strokeWidth="2.5" />
              <path d="M-44,-18 L2,-22 L10,-12 L-40,-8 Z" fill="#0f172a" />
              <polygon points="44,-36 68,-26 56,-48" fill="#0f172a" opacity="0.7" />
              <rect x="-24" y="-8" width="46" height="34" rx="7" fill="#334155" stroke="#0f172a" strokeWidth="2" />
              <path d="M-20,18 L-68,6 L-64,20 L-16,28 Z" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.5" />
            </>
          )}
        </g>
      )}
    </svg>
  );
};

interface MotoVehicleVisualProps {
  modelId: string;
  colorHex?: string;
  showAngles?: boolean;
  className?: string;
  imgClassName?: string;
}

export const MotoVehicleVisual: React.FC<MotoVehicleVisualProps> = ({
  modelId,
  colorHex,
  showAngles = false,
  className = '',
  imgClassName = '',
}) => {
  const model = getMotoModelById(modelId);
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(() => getImmediateMotoPhotoUrl(modelId));
  const [imgFailed, setImgFailed] = useState(false);
  const [angle, setAngle] = useState<MotoPhotoAngle>('side');

  useEffect(() => {
    setImgFailed(false);
    setAngle('side');
    const imm = getImmediateMotoPhotoUrl(modelId);
    setResolvedUrl(imm);
    if (!imm) {
      let alive = true;
      resolveMotoPhotoUrl(modelId).then((url) => {
        if (alive && url) setResolvedUrl(url);
      });
      return () => {
        alive = false;
      };
    }
  }, [modelId]);

  const accent = colorHex || '#ef4444';
  const showPhoto = angle === 'side' && Boolean(resolvedUrl) && !imgFailed;

  return (
    <div className={`relative flex flex-col bg-white overflow-hidden ${className}`}>
      <div className="relative flex-1 min-h-0 flex items-center justify-center bg-white">
        {showPhoto ? (
          <img
            src={resolvedUrl!}
            alt={model ? `${model.brand} ${model.modelName}` : modelId}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-contain p-1.5 ${imgClassName}`}
          />
        ) : (
          <MotoStudioVectorView
            category={model?.category || 'motorcycle_brand'}
            brand={model?.brand || 'MOTO'}
            modelName={model?.modelName || modelId}
            accentHex={accent}
            angle={angle}
            isElectric={Boolean(model?.isElectric)}
          />
        )}
        {colorHex && angle === 'side' && showPhoto && (
          <span
            title="Wybrany lakier"
            className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 rounded-full border border-slate-900/40 shadow-sm"
            style={{ backgroundColor: colorHex }}
          />
        )}
      </div>

      {showAngles && (
        <div className="flex flex-wrap gap-1 p-1.5 bg-slate-900/90 border-t border-slate-800 justify-center">
          {(
            [
              { id: 'side', label: 'Bok' },
              { id: 'three_quarter', label: '3/4' },
              { id: 'front', label: 'Przód' },
              { id: 'rear', label: 'Tył' },
              { id: 'detail', label: 'Detale' },
            ] as const
          ).map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setAngle(a.id)}
              className={`px-2 py-1 text-[10px] font-bold rounded transition ${
                angle === a.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
