import React, { useEffect } from 'react';
import { gameAudio } from '../../game/audio';
import { IssuedMandatDocument } from '../../game/types';

interface MandatDocumentModalProps {
  mandat: IssuedMandatDocument;
  playStampSound?: boolean;
  onSaveToDocuments?: (mandatId: string) => void;
  onClose: () => void;
}

export const MandatDocumentModal: React.FC<MandatDocumentModalProps> = ({
  mandat,
  playStampSound = false,
  onSaveToDocuments,
  onClose,
}) => {
  useEffect(() => {
    if (playStampSound) {
      gameAudio.playStampPaper();
    }
  }, [playStampSound]);

  const peselChars = (mandat.pesel || '00000000000').padEnd(11, '0').slice(0, 11).split('');
  const [year = '2026', month = '09', day = '01'] = (mandat.issuedDate || '2026-09-01').split('-');

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm">
      <div className="w-full max-w-4xl rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              Oficjalny Dokument Państwowy · Mandat Karny
            </p>
            <h3 className="text-sm font-bold text-white">
              Seria {mandat.series} nr {mandat.number} · Status: {mandat.status}
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="rounded-md border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 font-bold text-rose-300 tabular-nums">
              +{mandat.penaltyPoints} pkt karnych
            </span>
            <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 font-bold text-emerald-300">
              {mandat.paymentType === 'gotówkowy' ? 'Gotówkowy / opłacony' : 'Kredytowany'}
            </span>
          </div>
        </div>

        {/* Graphical Paper Mandat Form overlay */}
        <div className="relative mx-auto w-full aspect-[3/2] overflow-hidden rounded-lg border border-stone-400 bg-[#f7f2e7] shadow-xl select-text">
          <img
            src="/assets/aistudio/file_0000000022b4821090804b7c33ea27cc_546702b6.png"
            alt="Mandat Karny"
            className="h-full w-full object-fill"
          />

          <div className="pointer-events-none absolute left-[35%] top-[5%] -rotate-6 rounded border-2 border-emerald-700/80 bg-emerald-50/65 px-2.5 py-0.5 text-center font-mono text-[10px] sm:text-xs font-black uppercase tracking-widest text-emerald-800">
            MANDAT {mandat.status}
          </div>

          <div className="absolute left-[69.2%] top-[4.4%] w-[6%] text-center font-mono text-[11px] sm:text-sm font-black text-slate-900">
            {mandat.series}
          </div>
          <div className="absolute left-[79.2%] top-[4.2%] w-[16%] font-mono text-[11px] sm:text-base font-black tracking-wider text-slate-900">
            {mandat.number}
          </div>

          <div className="absolute left-[45.3%] top-[19.8%] w-[14.8%] text-center font-mono text-xs sm:text-lg font-black text-slate-950 tabular-nums">
            {mandat.amountPln}
          </div>
          <div className="absolute left-[70.8%] top-[22.1%] w-[24.2%] truncate font-serif text-[8px] sm:text-[11px] font-bold italic text-slate-900">
            {mandat.amountWords}
          </div>

          <div className="absolute left-[5.4%] top-[28.1%] w-[2.4%] text-center font-mono text-xs sm:text-base font-black text-slate-950">
            ✕
          </div>

          <div className="absolute left-[62.1%] top-[28.0%] flex w-[32.8%] items-center justify-between">
            {peselChars.map((ch, idx) => (
              <span
                key={idx}
                className="flex-1 text-center font-mono text-[9px] sm:text-sm font-black text-slate-950"
              >
                {ch}
              </span>
            ))}
          </div>

          <div className="absolute left-[5.2%] top-[36.6%] w-[89%] truncate font-serif text-[10px] sm:text-sm font-bold text-slate-950">
            {mandat.playerName}
          </div>

          <div className="absolute left-[5.2%] top-[43.6%] w-[89%] truncate font-serif text-[9px] sm:text-xs font-bold text-slate-900">
            {mandat.address}
          </div>

          <div className="absolute left-[5.2%] top-[51.7%] w-[27.5%] truncate font-serif text-[9px] sm:text-xs font-bold text-slate-900">
            {mandat.vehicleData}
          </div>
          <div className="absolute left-[35.2%] top-[51.7%] w-[27.5%] truncate font-serif text-[9px] sm:text-xs font-bold text-slate-900">
            {mandat.vehicleBrandModel}
          </div>
          <div className="absolute left-[65.2%] top-[51.4%] w-[29%] truncate font-mono text-[9px] sm:text-sm font-black text-slate-950">
            {mandat.plateNumber}
          </div>

          <div className="absolute left-[5.2%] top-[60.2%] w-[89.5%] text-[8.5px] sm:text-xs font-serif font-bold leading-[1.75] text-slate-950">
            {mandat.offenseDescription} (+{mandat.penaltyPoints} pkt karnych)
          </div>

          <div className="absolute left-[5.2%] top-[77.3%] w-[24.5%] font-mono text-[8.5px] sm:text-xs font-bold text-slate-950">
            {day} / {month} / {year} · {mandat.issuedTime}
          </div>
          <div className="absolute left-[31.2%] top-[77.3%] w-[24%] truncate font-serif text-[8.5px] sm:text-xs font-bold text-slate-950">
            {mandat.location}
          </div>

          <div className="absolute left-[57.6%] top-[76.8%] w-[37%] truncate font-serif text-[9px] sm:text-xs font-bold italic text-blue-950">
            {mandat.officerName} ({mandat.officerBadge})
          </div>

          <div className="absolute left-[5.2%] top-[87.6%] w-[49%] truncate font-serif text-[9px] sm:text-xs font-bold italic text-slate-900">
            {mandat.playerName} · [{mandat.paymentType.toUpperCase()}]
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-400">
            {mandat.paymentInfo} • Punkty karne doliczono do konta kierowcy.
          </p>
          <div className="flex flex-wrap gap-2">
            {onSaveToDocuments && (
              <button
                type="button"
                disabled={mandat.savedToDocuments}
                onClick={() => onSaveToDocuments(mandat.id)}
                className={`whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold transition ${
                  mandat.savedToDocuments
                    ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 cursor-default'
                    : 'bg-sky-600 text-white hover:bg-sky-500'
                }`}
              >
                {mandat.savedToDocuments
                  ? '✓ Zapisano w dokumentach postaci'
                  : 'Zapisz w dokumentach postaci'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="whitespace-nowrap rounded-xl bg-slate-700 px-5 py-2 text-xs font-bold text-white transition hover:bg-slate-600"
            >
              Zamknij mandat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
