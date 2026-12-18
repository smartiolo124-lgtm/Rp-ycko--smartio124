import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  drawMordYardTasksForCategory,
  drawRandomMordExaminer,
  drawRandomVehicleCheckTask,
  MORD_YARD_TASK_DEFINITIONS,
  MordExamBooking,
  MordExaminerProfile,
  VehicleCheckElementId,
} from '../game/mordSystem';
import { SaveGame } from '../game/types';

interface MordPracticalVehicleCheckModalProps {
  save: SaveGame;
  booking: MordExamBooking;
  onProceedToManeuveringYard: (examiner: MordExaminerProfile) => void;
  onFailVehicleCheck: (examiner: MordExaminerProfile, reason: string) => void;
  onCancel: () => void;
}

export const MordPracticalVehicleCheckModal: React.FC<
  MordPracticalVehicleCheckModalProps
> = ({
  save,
  booking,
  onProceedToManeuveringYard,
  onFailVehicleCheck,
  onCancel,
}) => {
  const examiner = useMemo(
    () => booking.examiner || drawRandomMordExaminer(),
    [booking.id]
  );
  const task = useMemo(() => drawRandomVehicleCheckTask(), [booking.id]);
  const drawnYardTaskIds = useMemo(
    () =>
      booking.yardTasks && booking.yardTasks.length > 0
        ? booking.yardTasks
        : drawMordYardTasksForCategory(booking.category),
    [booking.id, booking.category, booking.yardTasks]
  );
  const drawnYardTasks = useMemo(
    () =>
      drawnYardTaskIds
        .map((id) => MORD_YARD_TASK_DEFINITIONS[id])
        .filter((def): def is NonNullable<typeof def> => Boolean(def)),
    [drawnYardTaskIds]
  );

  const [step, setStep] = useState<'greeting' | 'vehicle_check' | 'passed_check' | 'failed_check'>(
    'greeting'
  );
  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const [lastClickedId, setLastClickedId] = useState<VehicleCheckElementId | null>(null);
  const [examinerComment, setExaminerComment] = useState<string | null>(null);

  const handleSelectComponent = (clickedId: VehicleCheckElementId) => {
    if (step !== 'vehicle_check') return;
    setLastClickedId(clickedId);

    if (clickedId === task.id) {
      const nextAreaLabel =
        booking.category === 'C'
          ? 'kabiny ciężarówki egzaminacyjnej „L” (bez naczepy — widok z wnętrza i lusterek)'
          : booking.category === 'CE'
            ? 'kabiny ciągnika siodłowego „L” (widok z wnętrza i lusterek)'
            : booking.category === 'D'
              ? 'kabiny autobusu egzaminacyjnego „L” (widok z wnętrza i lusterek)'
              : booking.category === 'AM' ||
                  booking.category === 'A1' ||
                  booking.category === 'A2' ||
                  booking.category === 'A'
                ? 'pojazdu jednośladowego „L” (widok zza kierownicy z lusterkami)'
                : 'wnętrza samochodu egzaminacyjnego „L” (widok z kabiny i lusterek)';
      setExaminerComment(
        `„Bardzo dobrze! Prawidłowo wskazano i sprawdzono: ${task.title.toLowerCase()}. ${task.verificationHint} Proszę wsiąść do ${nextAreaLabel}.”`
      );
      setStep('passed_check');
      return;
    }

    const nextAttempts = attemptsUsed + 1;
    setAttemptsUsed(nextAttempts);

    if (nextAttempts < 2) {
      setExaminerComment(
        '„To nie ten element. Proszę się spokojnie zastanowić — ma Pan jeszcze jedną próbę wskazania właściwego elementu.”'
      );
    } else {
      setExaminerComment(
        `„Niestety, dwukrotnie wskazano błędny element (${task.title}). Zgodnie z przepisami egzamin praktyczny zostaje zakończony wynikiem negatywnym.”`
      );
      setStep('failed_check');
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-white text-slate-900 shadow-2xl border-2 border-[#0d3b8e] overflow-hidden">
        {/* Header */}
        <div className="bg-[#0d3b8e] text-white px-4 py-3 flex items-center justify-between gap-3 border-b-4 border-[#facc15] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Car className="w-5 h-5 text-[#facc15] shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                Państwowy Egzamin Praktyczny · Kat. {booking.category} · Kolejka {booking.queueNumber}
              </p>
              <h2 className="text-sm font-black truncate">
                Egzaminator: {examiner.fullName} ({examiner.badgeNumber})
              </h2>
            </div>
          </div>
          <span className="text-[11px] font-bold text-blue-100 shrink-0">
            {examiner.personalityLabel}
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* STEP 1: EXAMINER GREETING & ID CHECK */}
          {step === 'greeting' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl bg-[#0d3b8e] text-white font-black text-base flex items-center justify-center shrink-0">
                    {examiner.firstName[0]}
                    {examiner.lastName[0]}
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">{examiner.fullName}</h3>
                    <p className="text-xs text-slate-500">
                      Egzaminator Państwowy MORD · Legitymacja {examiner.badgeNumber} ·{' '}
                      {examiner.personalityLabel}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-slate-800 leading-relaxed italic">
                  „{examiner.greetingLine}”
                </p>
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Tożsamość kandydata <strong>{save.playerName}</strong> potwierdzona w systemie MORD.
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-3.5 text-xs text-slate-700 space-y-1.5">
                <p className="font-extrabold text-[#0d3b8e]">
                  Przebieg egzaminu praktycznego kat. {booking.category} (tylko z wnętrza pojazdu + lusterka):
                </p>
                <p>
                  1. <strong>Obsługa pojazdu</strong> — losowe pytanie przy pojeździe (wskazanie właściwego elementu bez podpowiedzi).
                </p>
                {booking.category === 'AM' ||
                booking.category === 'A1' ||
                booking.category === 'A2' ||
                booking.category === 'A' ||
                booking.category === 'B' ? (
                  <p>
                    2. <strong>Plac manewrowy (łuk WORD)</strong> — jazda{' '}
                    {booking.category === 'AM'
                      ? 'motorowerem'
                      : booking.category === 'A1' || booking.category === 'A2' || booking.category === 'A'
                        ? 'motocyklem'
                        : 'samochodem'}{' '}
                    wyłącznie z widoku wnętrza i lusterek przodem do Koperty B, zatrzymanie oraz cofanie po łuku do Koperty A.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    <p>
                      2.{' '}
                      <strong>
                        {booking.category === 'C'
                          ? 'Plac manewrowy kat. C (ciężarówka solówka — widok z kabiny i lusterek):'
                          : booking.category === 'D'
                            ? 'Plac manewrowy kat. D (autobus miejski — widok z kabiny i lusterek):'
                            : 'Plac manewrowy kat. C+E (sprzęganie ciągnika z naczepą + manewry zestawem):'}
                      </strong>
                    </p>
                    <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                      {drawnYardTasks.map((yt) => (
                        <li key={yt.id}>
                          <strong>{yt.title}</strong> — {yt.description}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <p>
                  3. <strong>Krótka trasa egzaminacyjna po mieście</strong> — wyjazd z placu MORD, pętla ulicami Nowego Miasta Bursztynowego z zachowaniem limitów prędkości, kontrolą lusterek i powrót do bramy MORD.
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={onCancel}
                  className="min-h-[42px] px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Wróć do budynku
                </button>
                <button
                  type="button"
                  onClick={() => setStep('vehicle_check')}
                  className="min-h-[44px] px-5 rounded-xl bg-[#0d3b8e] hover:bg-[#092b69] text-white text-xs font-black cursor-pointer"
                >
                  {booking.category === 'AM'
                    ? 'Podejdź do motoroweru egzaminacyjnego „L” →'
                    : booking.category === 'A1' || booking.category === 'A2' || booking.category === 'A'
                      ? `Podejdź do motocykla kat. ${booking.category} „L” →`
                      : booking.category === 'B'
                        ? 'Podejdź do samochodu egzaminacyjnego „L” →'
                        : booking.category === 'C'
                          ? 'Podejdź do ciężarówki „L” (rozłączonej) →'
                          : booking.category === 'D'
                            ? 'Podejdź do autobusu egzaminacyjnego „L” →'
                            : 'Podejdź do ciągnika siodłowego „L” (C+E) →'}
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: INTERACTIVE VEHICLE CHECK (UNLABELED HOTSPOTS — NO SPOILERS!) */}
          {(step === 'vehicle_check' || step === 'passed_check' || step === 'failed_check') && (
            <div className="space-y-4">
              <div className="rounded-xl bg-blue-50 border border-blue-200 p-3.5 space-y-1">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0d3b8e]">
                  Zadanie 1 · Obsługa pojazdu ({task.area === 'under_hood' ? 'Pod maską silnika' : 'W kabinie kierowcy'})
                </p>
                <p className="text-sm font-black text-slate-900">
                  „{task.examinerPrompt}”
                </p>
                <p className="text-[11px] text-slate-600">
                  Kliknij właściwy element na schemacie pojazdu poniżej (bez etykiet podpowiedzi).
                </p>
              </div>

              {/* Interactive SVG Schematic WITHOUT spoiler labels */}
              <div className="rounded-2xl bg-slate-900 border-2 border-slate-700 p-2 overflow-hidden">
                {task.area === 'under_hood' ? (
                  <svg viewBox="0 0 520 260" className="w-full h-auto">
                    {/* Engine bay metal chassis */}
                    <rect x="0" y="0" width="520" height="260" fill="#1e293b" />
                    <rect x="22" y="18" width="476" height="224" rx="18" fill="#0f172a" stroke="#475569" strokeWidth="3" />
                    {/* Windshield cowl at top */}
                    <rect x="24" y="18" width="472" height="24" rx="8" fill="#334155" />
                    {/* Front radiator grille at bottom */}
                    <rect x="90" y="220" width="340" height="16" rx="4" fill="#475569" />
                    {/* Central engine block */}
                    <rect x="166" y="72" width="188" height="122" rx="14" fill="#334155" stroke="#64748b" strokeWidth="3" />
                    <rect x="192" y="88" width="136" height="44" rx="6" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
                    <line x1="206" y1="104" x2="314" y2="104" stroke="#64748b" strokeWidth="3" />
                    <line x1="206" y1="118" x2="314" y2="118" stroke="#64748b" strokeWidth="3" />
                    {/* Battery box on left */}
                    <rect x="44" y="130" width="88" height="66" rx="8" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
                    <rect x="56" y="140" width="14" height="14" rx="2" fill="#dc2626" />
                    <rect x="106" y="140" width="14" height="14" rx="2" fill="#2563eb" />
                    {/* Air intake hoses */}
                    <path d="M132 104 Q152 104 166 108" stroke="#475569" strokeWidth="14" fill="none" />
                    <path d="M354 114 Q388 114 404 134" stroke="#475569" strokeWidth="12" fill="none" />

                    {/* CLICKABLE 1: BRAKE FLUID RESERVOIR (top-left near firewall) */}
                    <g
                      onClick={() => handleSelectComponent('brake_fluid')}
                      className={step === 'vehicle_check' ? 'cursor-pointer hover:opacity-90' : ''}
                    >
                      <rect
                        x="64"
                        y="52"
                        width="64"
                        height="52"
                        rx="10"
                        fill="#e2e8f0"
                        stroke={
                          lastClickedId === 'brake_fluid'
                            ? task.id === 'brake_fluid'
                              ? '#22c55e'
                              : '#ef4444'
                            : '#94a3b8'
                        }
                        strokeWidth="4"
                      />
                      <rect x="74" y="72" width="44" height="22" rx="4" fill="#fde047" opacity="0.75" />
                      <circle cx="96" cy="64" r="11" fill="#0f172a" stroke="#facc15" strokeWidth="2" />
                      <circle cx="96" cy="64" r="5" fill="none" stroke="#facc15" strokeWidth="1.5" />
                    </g>

                    {/* CLICKABLE 2: ENGINE OIL DIPSTICK (yellow pull ring on front of engine) */}
                    <g
                      onClick={() => handleSelectComponent('engine_oil')}
                      className={step === 'vehicle_check' ? 'cursor-pointer hover:opacity-90' : ''}
                    >
                      <rect
                        x="228"
                        y="146"
                        width="64"
                        height="54"
                        rx="10"
                        fill="#1e293b"
                        stroke={
                          lastClickedId === 'engine_oil'
                            ? task.id === 'engine_oil'
                              ? '#22c55e'
                              : '#ef4444'
                            : '#f59e0b'
                        }
                        strokeWidth="3"
                      />
                      {/* Dipstick metal shaft + iconic yellow pull loop */}
                      <line x1="260" y1="176" x2="260" y2="194" stroke="#cbd5e1" strokeWidth="4" />
                      <circle cx="260" cy="166" r="12" fill="none" stroke="#facc15" strokeWidth="6" />
                    </g>

                    {/* CLICKABLE 3: COOLANT EXPANSION TANK (spherical translucent tank with pink liquid, top-right) */}
                    <g
                      onClick={() => handleSelectComponent('coolant')}
                      className={step === 'vehicle_check' ? 'cursor-pointer hover:opacity-90' : ''}
                    >
                      <circle
                        cx="426"
                        cy="88"
                        r="36"
                        fill="#f1f5f9"
                        stroke={
                          lastClickedId === 'coolant'
                            ? task.id === 'coolant'
                              ? '#22c55e'
                              : '#ef4444'
                            : '#94a3b8'
                        }
                        strokeWidth="4"
                      />
                      <path d="M394 94 A33 33 0 0 0 458 94 Z" fill="#fb7185" opacity="0.85" />
                      <circle cx="426" cy="76" r="13" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2" />
                      {/* Small thermometer-like wave icon */}
                      <path d="M420 76 L432 76" stroke="#f8fafc" strokeWidth="2" />
                    </g>

                    {/* CLICKABLE 4: WASHER FLUID FILLER CAP (blue cap with windshield spray icon, bottom-right) */}
                    <g
                      onClick={() => handleSelectComponent('washer_fluid')}
                      className={step === 'vehicle_check' ? 'cursor-pointer hover:opacity-90' : ''}
                    >
                      <circle
                        cx="434"
                        cy="182"
                        r="28"
                        fill="#0284c7"
                        stroke={
                          lastClickedId === 'washer_fluid'
                            ? task.id === 'washer_fluid'
                              ? '#22c55e'
                              : '#ef4444'
                            : '#bae6fd'
                        }
                        strokeWidth="4"
                      />
                      {/* Windshield spray pictogram */}
                      <path d="M420 186 Q434 170 448 186" fill="none" stroke="#ffffff" strokeWidth="2.5" />
                      <line x1="434" y1="194" x2="434" y2="174" stroke="#ffffff" strokeWidth="2" strokeDasharray="3 2" />
                      <circle cx="428" cy="172" r="2" fill="#ffffff" />
                      <circle cx="440" cy="172" r="2" fill="#ffffff" />
                    </g>
                  </svg>
                ) : (
                  /* COCKPIT CONTROLS SCHEMATIC (UNLABELED) */
                  <svg viewBox="0 0 520 250" className="w-full h-auto">
                    <rect x="0" y="0" width="520" height="250" fill="#0f172a" />
                    {/* Dashboard top arc */}
                    <path d="M24 90 Q260 20 496 90 L496 236 L24 236 Z" fill="#1e293b" stroke="#475569" strokeWidth="3" />
                    {/* Gauge cluster */}
                    <rect x="172" y="54" width="176" height="72" rx="14" fill="#020617" stroke="#475569" strokeWidth="2" />
                    <circle cx="218" cy="90" r="24" fill="none" stroke="#38bdf8" strokeWidth="2" />
                    <circle cx="302" cy="90" r="24" fill="none" stroke="#38bdf8" strokeWidth="2" />
                    <line x1="218" y1="90" x2="206" y2="76" stroke="#ef4444" strokeWidth="2.5" />
                    <line x1="302" y1="90" x2="294" y2="78" stroke="#ef4444" strokeWidth="2.5" />

                    {/* CLICKABLE 1: HEADLIGHTS ROTARY SWITCH (left of steering wheel) */}
                    <g
                      onClick={() => handleSelectComponent('headlights')}
                      className={step === 'vehicle_check' ? 'cursor-pointer hover:opacity-90' : ''}
                    >
                      <rect
                        x="48"
                        y="112"
                        width="86"
                        height="76"
                        rx="12"
                        fill="#0f172a"
                        stroke={
                          lastClickedId === 'headlights'
                            ? task.id === 'headlights'
                              ? '#22c55e'
                              : '#ef4444'
                            : '#64748b'
                        }
                        strokeWidth="3.5"
                      />
                      <circle cx="91" cy="150" r="22" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
                      <line x1="91" y1="150" x2="104" y2="138" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
                      {/* Tiny bulb rays pictogram */}
                      <circle cx="72" cy="128" r="4" fill="#22c55e" />
                      <line x1="62" y1="126" x2="66" y2="127" stroke="#22c55e" strokeWidth="2" />
                      <line x1="62" y1="131" x2="66" y2="130" stroke="#22c55e" strokeWidth="2" />
                    </g>

                    {/* Steering wheel outer rim */}
                    <circle cx="260" cy="166" r="66" fill="none" stroke="#334155" strokeWidth="14" />
                    <line x1="198" y1="166" x2="322" y2="166" stroke="#334155" strokeWidth="12" />
                    <line x1="260" y1="166" x2="260" y2="228" stroke="#334155" strokeWidth="12" />

                    {/* CLICKABLE 2: HORN PAD (center of steering wheel) */}
                    <g
                      onClick={() => handleSelectComponent('horn')}
                      className={step === 'vehicle_check' ? 'cursor-pointer hover:opacity-90' : ''}
                    >
                      <circle
                        cx="260"
                        cy="166"
                        r="30"
                        fill="#1e293b"
                        stroke={
                          lastClickedId === 'horn'
                            ? task.id === 'horn'
                              ? '#22c55e'
                              : '#ef4444'
                            : '#94a3b8'
                        }
                        strokeWidth="4"
                      />
                      {/* Trumpet pictogram */}
                      <polygon points="248,166 266,158 266,174" fill="#e2e8f0" />
                      <rect x="266" y="156" width="5" height="20" rx="2" fill="#e2e8f0" />
                    </g>

                    {/* CLICKABLE 3: WIPER STALK (right stalk behind steering wheel) */}
                    <g
                      onClick={() => handleSelectComponent('wipers')}
                      className={step === 'vehicle_check' ? 'cursor-pointer hover:opacity-90' : ''}
                    >
                      <rect
                        x="348"
                        y="126"
                        width="118"
                        height="44"
                        rx="12"
                        fill="#0f172a"
                        stroke={
                          lastClickedId === 'wipers'
                            ? task.id === 'wipers'
                              ? '#22c55e'
                              : '#ef4444'
                            : '#64748b'
                        }
                        strokeWidth="3.5"
                      />
                      <rect x="356" y="142" width="66" height="12" rx="6" fill="#475569" />
                      {/* Wiper arc pictogram */}
                      <path d="M432 152 Q444 134 456 152" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
                      <line x1="444" y1="154" x2="450" y2="140" stroke="#ffffff" strokeWidth="2.5" />
                    </g>
                  </svg>
                )}
              </div>

              {/* Examiner Live Feedback */}
              {examinerComment && (
                <div
                  className={`rounded-xl p-3.5 border text-xs leading-relaxed flex items-start gap-2.5 ${
                    step === 'passed_check'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : step === 'failed_check'
                      ? 'bg-rose-50 border-rose-300 text-rose-950'
                      : 'bg-amber-50 border-amber-300 text-amber-950'
                  }`}
                >
                  {step === 'passed_check' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : step === 'failed_check' ? (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-black">{examiner.fullName}:</p>
                    <p className="mt-0.5">{examinerComment}</p>
                  </div>
                </div>
              )}

              {/* Step Actions */}
              {step === 'passed_check' && (
                <button
                  type="button"
                  onClick={() => onProceedToManeuveringYard(examiner)}
                  className="w-full min-h-[46px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {booking.category === 'AM'
                    ? 'Wsiądź na motorower „L” i rozpocznij jazdę (widok zza kierownicy z lusterkami) →'
                    : booking.category === 'A1' || booking.category === 'A2' || booking.category === 'A'
                      ? `Wsiądź na motocykl kat. ${booking.category} „L” i rozpocznij jazdę z lusterkami →`
                      : booking.category === 'C'
                        ? 'Wsiądź do kabiny ciężarówki „L” (kat. C) i rozpocznij egzamin →'
                        : booking.category === 'D'
                          ? 'Wsiądź do kabiny autobusu „L” (kat. D) i rozpocznij egzamin →'
                          : booking.category === 'CE'
                            ? 'Wsiądź do kabiny ciągnika „L” (kat. C+E) i rozpocznij egzamin →'
                            : 'Wsiądź do wnętrza pojazdu „L” i rozpocznij egzamin z lusterkami →'}
                </button>
              )}

              {step === 'failed_check' && (
                <button
                  type="button"
                  onClick={() =>
                    onFailVehicleCheck(
                      examiner,
                      `Nie zaliczono obsługi pojazdu (${task.title}).`
                    )
                  }
                  className="w-full min-h-[46px] rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs sm:text-sm font-black cursor-pointer"
                >
                  Zakończ egzamin (wynik negatywny)
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
