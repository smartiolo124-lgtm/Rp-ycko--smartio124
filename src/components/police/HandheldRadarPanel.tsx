import React, { useEffect, useState } from 'react';
import { gameAudio } from '../../game/audio';
import { evaluateRadarContestOutcome } from '../../game/policeSystem';
import { PoliceRadarEvidence, PoliceRadarPhoto } from '../../game/types';

interface HandheldRadarPanelProps {
  evidence: PoliceRadarEvidence;
  carLabel: string;
  onAcceptMeasurement: () => void;
  onContestResolved: (result: {
    accepted: boolean;
    note: string;
    discountMult: number;
    updatedEvidence: PoliceRadarEvidence;
  }) => void;
  onRefuseMandat: () => void;
}

function RadarPhotoCard({
  photo,
  selected,
  onSelect,
}: {
  photo: PoliceRadarPhoto;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative overflow-hidden rounded-xl border text-left transition ${
        selected
          ? 'border-sky-400 bg-slate-900 ring-2 ring-sky-400/40'
          : 'border-slate-700 bg-slate-900/90 hover:border-slate-500'
      }`}
    >
      {/* Dynamic wideorejestrator / laser cam frame */}
      <div className="relative h-36 w-full overflow-hidden bg-gradient-to-b from-slate-800 via-slate-700 to-slate-900">
        {/* Perspective asphalt road */}
        <svg viewBox="0 0 320 150" className="h-full w-full">
          <defs>
            <linearGradient id={`sky-${photo.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
          </defs>
          <rect width="320" height="72" fill={`url(#sky-${photo.id})`} />
          <polygon points="0,72 320,72 320,150 0,150" fill="#1e293b" />
          <polygon points="105,72 215,72 295,150 25,150" fill="#273244" />
          <line x1="160" y1="74" x2="160" y2="150" stroke="#e2e8f0" strokeWidth="2.5" strokeDasharray="8 6" />

          {/* Vehicle rear/front silhouette */}
          <g transform="translate(114, 78)">
            <rect x="6" y="18" width="80" height="24" rx="6" fill={photo.carColor || '#3b82f6'} />
            <polygon points="18,18 28,4 64,4 74,18" fill={photo.carColor || '#3b82f6'} opacity="0.92" />
            <polygon points="22,16 30,7 62,7 70,16" fill="#0f172a" opacity="0.8" />
            {/* Taillights */}
            <rect x="9" y="23" width="12" height="5" rx="1.5" fill="#ef4444" />
            <rect x="71" y="23" width="12" height="5" rx="1.5" fill="#ef4444" />
            {/* Wheels */}
            <rect x="10" y="39" width="14" height="7" rx="2" fill="#020617" />
            <rect x="68" y="39" width="14" height="7" rx="2" fill="#020617" />
            {/* License plate */}
            <rect x="30" y="31" width="32" height="8" rx="1.5" fill="#f8fafc" stroke="#0f172a" strokeWidth="0.8" />
            <text
              x="46"
              y="37"
              textAnchor="middle"
              fontSize="5.6"
              fontWeight="800"
              fontFamily="monospace"
              fill={photo.unreadable ? '#64748b' : '#0f172a'}
            >
              {photo.plateNumber}
            </text>
          </g>

          {/* Laser reticle */}
          <circle cx="160" cy="103" r="14" fill="none" stroke="#ef4444" strokeWidth="1.2" strokeDasharray="4 2" />
          <line x1="142" y1="103" x2="178" y2="103" stroke="#ef4444" strokeWidth="1" />
          <line x1="160" y1="85" x2="160" y2="121" stroke="#ef4444" strokeWidth="1" />
        </svg>

        {/* Unreadable photo glare / raindrop smudge overlay */}
        {photo.unreadable && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-200/20 backdrop-blur-[2.5px]">
            <div className="rounded-md border border-amber-400/70 bg-slate-950/85 px-2.5 py-1 text-center">
              <div className="text-[10px] font-extrabold uppercase tracking-wide text-amber-300">
                Ujęcie nieczytelne
              </div>
              <div className="text-[10px] text-slate-300">{photo.unreadableReason}</div>
            </div>
          </div>
        )}

        {/* Top wideorejestrator OSD bar */}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-slate-950/80 px-2.5 py-1 font-mono text-[10px] text-emerald-300">
          <span>CAM #{photo.photoIndex} · {photo.dateStr} {photo.timeStr}</span>
          <span className="font-bold text-rose-400 tabular-nums">
            {photo.measuredSpeedKmh} / {photo.limitKmh} km/h
          </span>
        </div>

        {/* Bottom plate & location bar */}
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-slate-950/85 px-2.5 py-1 text-[10px] text-slate-200">
          <span className="truncate font-medium">{photo.locationLabel}</span>
          <span className="ml-2 shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono font-bold text-white">
            {photo.plateNumber}
          </span>
        </div>
      </div>
    </button>
  );
}

export const HandheldRadarPanel: React.FC<HandheldRadarPanelProps> = ({
  evidence,
  carLabel,
  onAcceptMeasurement,
  onContestResolved,
  onRefuseMandat,
}) => {
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
  const [contestNote, setContestNote] = useState<string | null>(evidence.contestNote ?? null);
  const [contested, setContested] = useState(Boolean(evidence.contested));
  const [scanning, setScanning] = useState(true);

  useEffect(() => {
    gameAudio.playRadarBeep();
    const t = window.setTimeout(() => {
      setScanning(false);
      gameAudio.playCameraShutter();
    }, 650);
    return () => window.clearTimeout(t);
  }, []);

  const overSpeed = Math.max(0, evidence.measuredSpeedKmh - evidence.limitKmh);
  const activePhoto = evidence.photos[selectedPhotoIdx] || evidence.photos[0];

  const handleContest = () => {
    if (contested) return;
    const outcome = evaluateRadarContestOutcome(evidence);
    setContested(true);
    setContestNote(outcome.note);
    const updatedEvidence: PoliceRadarEvidence = {
      ...evidence,
      contested: true,
      contestAccepted: outcome.accepted,
      contestNote: outcome.note,
    };
    onContestResolved({ ...outcome, updatedEvidence });
  };

  return (
    <div className="space-y-3 rounded-2xl border border-sky-500/35 bg-slate-950/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
            Ręczny Radar Laserowy WRD · TruCAM / Iskra-1
          </p>
          <h4 className="text-sm font-bold text-white">
            Pomiar prędkości pojazdu: {carLabel}
          </h4>
        </div>
        <span
          className={`rounded-md px-2.5 py-1 text-xs font-extrabold tabular-nums ${
            overSpeed > 0
              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
          }`}
        >
          {overSpeed > 0 ? `+${overSpeed} km/h ponad limit` : 'W normie'}
        </span>
      </div>

      {/* Handheld Radar Gun SVG + LCD Telemetry */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[180px_1fr] items-center rounded-xl border border-slate-800 bg-slate-900/90 p-3">
        <div className="flex flex-col items-center justify-center rounded-lg bg-slate-950 p-3 border border-slate-800">
          <svg viewBox="0 0 180 110" className="h-24 w-40">
            {/* Radar body */}
            <rect x="24" y="18" width="122" height="44" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            {/* Front lens barrel */}
            <rect x="142" y="24" width="22" height="32" rx="4" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
            <circle cx="164" cy="40" r="8" fill="#0284c7" opacity="0.7" />
            {/* Laser beam pulse */}
            <line
              x1="168"
              y1="40"
              x2="180"
              y2="40"
              stroke="#ef4444"
              strokeWidth="2.5"
              strokeDasharray="3 2"
            />
            {/* Handle */}
            <polygon points="48,62 76,62 66,102 42,102" fill="#0f172a" stroke="#334155" strokeWidth="2" />
            {/* Rear LCD display */}
            <rect x="34" y="25" width="76" height="28" rx="4" fill="#052e16" stroke="#22c55e" strokeWidth="1.2" />
            <text
              x="72"
              y="43"
              textAnchor="middle"
              fontSize="16"
              fontWeight="900"
              fontFamily="monospace"
              fill={overSpeed > 0 ? '#fca5a5' : '#4ade80'}
            >
              {scanning ? '---' : `${evidence.measuredSpeedKmh}`}
            </text>
            <text x="101" y="49" textAnchor="end" fontSize="6.5" fill="#86efac" fontFamily="monospace">
              km/h
            </text>
            {/* Status LED */}
            <circle cx="122" cy="34" r="4" fill={overSpeed > 0 ? '#ef4444' : '#22c55e'} />
          </svg>
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Laser zsynchronizowany · Zasięg 180 m
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
            <div className="text-[11px] text-slate-400">Zmierzona prędkość</div>
            <div className="mt-0.5 text-xl font-black text-rose-400 tabular-nums">
              {evidence.measuredSpeedKmh} km/h
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
            <div className="text-[11px] text-slate-400">Limit na odcinku</div>
            <div className="mt-0.5 text-xl font-black text-white tabular-nums">
              {evidence.limitKmh} km/h
            </div>
          </div>
          <div className="col-span-2 rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-[11px] text-slate-300">
            Dokumentacja zdjęciowa: <strong className="text-white">{evidence.photos.length}</strong>{' '}
            {evidence.photos.length === 1 ? 'zdjęcie z rejestratora' : 'zdjęcia z rejestratora'} •{' '}
            {activePhoto?.dateStr} {activePhoto?.timeStr} • Tablica:{' '}
            <span className="font-mono font-bold text-sky-300">{activePhoto?.plateNumber}</span>
          </div>
        </div>
      </div>

      {/* Generated 1-2 Radar Photos */}
      <div className={`grid gap-2.5 ${evidence.photos.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
        {evidence.photos.map((photo, idx) => (
          <RadarPhotoCard
            key={photo.id}
            photo={photo}
            selected={idx === selectedPhotoIdx}
            onSelect={() => {
              setSelectedPhotoIdx(idx);
              gameAudio.playCameraShutter();
            }}
          />
        ))}
      </div>

      {contestNote && (
        <div
          className={`rounded-xl border px-3 py-2.5 text-xs ${
            evidence.contestAccepted
              ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
              : 'border-amber-500/40 bg-amber-950/40 text-amber-200'
          }`}
        >
          {contestNote}
        </div>
      )}

      {/* Player actions on radar measurement & evidence */}
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={onAcceptMeasurement}
          className="flex-1 whitespace-nowrap rounded-xl bg-sky-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-sky-500"
        >
          Przyjmuję pomiar i mandat
        </button>
        <button
          type="button"
          disabled={contested}
          onClick={handleContest}
          className="whitespace-nowrap rounded-xl border border-amber-500/50 bg-amber-500/15 px-3 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {contested ? 'Pomiar zakwestionowany' : 'Zakwestionuj pomiar i dowody'}
        </button>
        <button
          type="button"
          onClick={onRefuseMandat}
          className="whitespace-nowrap rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-2.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25"
        >
          Odmów mandatu (Sąd)
        </button>
      </div>
    </div>
  );
};
