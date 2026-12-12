import React, { useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  FileText,
  Gavel,
  Lock,
  Plus,
  Scale,
  ShieldAlert,
  Siren,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { formatGameTime, formatPLN } from '../game/catalog';
import {
  advanceHeavyArrestStep,
  HEAVY_ARREST_STEP_TITLES,
} from '../game/justiceSystem';
import {
  CourtDefensePlea,
  HeavyArrestProcedureState,
  HeavyArrestStep,
  SaveGame,
} from '../game/types';

interface HeavyArrestProcedureModalProps {
  save: SaveGame;
  procedure: HeavyArrestProcedureState;
  onUpdateSave: (next: SaveGame) => void;
}

const PRESET_WITNESSES = [
  'Świadek alibi (sąsiad z bloku)',
  'Współpracownik potwierdzający pobyt',
  'Osoba postronna obecna w pobliżu',
];

const PRESET_DEFENSE_EVIDENCE = [
  'Historia lokalizacji GPS ze smartfona',
  'Potwierdzenia transakcji kartą / mBank',
  'Nagranie z prywatnej kamerki / monitoringu',
];

const JUDGE_STYLE_BADGE: Record<string, string> = {
  lagodny: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  umiarkowany: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  surowy: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
};

const PLEA_LABELS: Record<CourtDefensePlea, string> = {
  guilty: 'Przyznanie się do winy',
  not_guilty: 'Nieprzyznanie się do winy',
  refuse_testimony: 'Odmowa składania wyjaśnień (art. 175 § 1 KPK)',
  own_version: 'Przedstawienie własnej wersji wydarzeń',
};

export const HeavyArrestProcedureModal: React.FC<HeavyArrestProcedureModalProps> = ({
  save,
  procedure,
  onUpdateSave,
}) => {
  const [selectedPlea, setSelectedPlea] = useState<CourtDefensePlea>(
    procedure.selectedPlea ?? 'not_guilty'
  );
  const [ownVersionText, setOwnVersionText] = useState<string>(
    procedure.ownVersionText ?? ''
  );
  const [indicatedWitnesses, setIndicatedWitnesses] = useState<string[]>(
    procedure.indicatedWitnesses ?? []
  );
  const [customWitness, setCustomWitness] = useState('');
  const [presentedEvidence, setPresentedEvidence] = useState<string[]>(
    procedure.presentedEvidence ?? []
  );
  const [customEvidence, setCustomEvidence] = useState('');
  const [wantLawyer, setWantLawyer] = useState<boolean>(
    Boolean(procedure.lawyerRequested)
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const step = procedure.currentStep;
  const stepMeta = HEAVY_ARREST_STEP_TITLES[step];
  const bankBalance = save.bankBalance ?? save.balance ?? 0;
  const cashBalance = save.cashBalance ?? 0;
  const canAffordLawyer = bankBalance >= 4500 || cashBalance >= 4500;

  const toggleItem = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    item: string
  ) => {
    if (list.includes(item)) {
      setList(list.filter((x) => x !== item));
    } else {
      setList([...list, item]);
    }
  };

  const addCustomItem = (
    val: string,
    setVal: React.Dispatch<React.SetStateAction<string>>,
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (!list.includes(trimmed)) {
      setList([...list, trimmed]);
    }
    setVal('');
  };

  const handleAdvance = () => {
    setErrorMsg(null);
    if (step === 4) {
      if (selectedPlea === 'own_version' && ownVersionText.trim().length < 10) {
        setErrorMsg('Opisz krótko swoją wersję wydarzeń (minimum 10 znaków) do protokołu przesłuchania.');
        return;
      }
      if (wantLawyer && !procedure.lawyerRequested && !canAffordLawyer) {
        setErrorMsg('Brak 4 500 zł w banku lub portfelu na ustanowienie obrońcy z wyboru.');
        return;
      }
      const next = advanceHeavyArrestStep(save, {
        selectedPlea,
        ownVersionText: ownVersionText.trim(),
        indicatedWitnesses,
        presentedEvidence,
        lawyerRequested: wantLawyer,
        hireLawyerWithCashOrBank: wantLawyer && !procedure.lawyerRequested,
      });
      onUpdateSave(next);
      return;
    }

    const next = advanceHeavyArrestStep(save);
    onUpdateSave(next);
  };

  const steps: HeavyArrestStep[] = [1, 2, 3, 4, 5, 6, 7];

  return (
    <div className="fixed inset-0 z-[95] bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-[94vh] flex flex-col overflow-hidden rounded-2xl border border-red-500/50 bg-[#080d1a] text-slate-100 shadow-2xl">
        {/* TOP HEADER BANNER */}
        <div className="shrink-0 border-b border-slate-800 bg-gradient-to-r from-red-950/80 via-slate-950 to-blue-950/75 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl border border-red-500/40 bg-red-950/70 flex items-center justify-center shrink-0">
                {step >= 6 ? (
                  <Gavel className="w-5 h-5 text-amber-400" />
                ) : (
                  <Siren className="w-5 h-5 text-red-400 animate-pulse" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-red-300">
                  PROCEDURA ZATRZYMANIA · ART. 244 KPK · ETAP {step} / 7
                </p>
                <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                  {stepMeta.title}
                </h2>
                <p className="text-xs text-slate-300 truncate">{stepMeta.subtitle}</p>
              </div>
            </div>
            <div className="text-right shrink-0 font-mono text-[11px] text-slate-300">
              <div className="font-bold text-amber-300">{procedure.caseNumber}</div>
              <div className="text-slate-400">{procedure.protocolNumber}</div>
              <div className="text-[10px] text-slate-500">
                {save.currentDate} · {formatGameTime(save.currentTimeMinutes)}
              </div>
            </div>
          </div>

          {/* 7-STEP PROGRESS BAR */}
          <div className="mt-3.5 grid grid-cols-7 gap-1.5">
            {steps.map((s) => (
              <div key={s} className="space-y-1">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    s < step
                      ? 'bg-emerald-500'
                      : s === step
                        ? 'bg-amber-400 animate-pulse'
                        : 'bg-slate-800'
                  }`}
                />
                <div
                  className={`text-[9px] font-mono text-center truncate ${
                    s === step
                      ? 'text-amber-300 font-bold'
                      : s < step
                        ? 'text-emerald-400'
                        : 'text-slate-500'
                  }`}
                >
                  0{s}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* BODY CONTENT */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* STEP 1: ZATRZYMANIE */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-red-500/45 bg-red-950/35 p-4 space-y-2">
                <div className="flex items-center gap-2 text-red-300 font-bold text-xs uppercase tracking-wider">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  Natychmiastowe zatrzymanie — ciężkie przestępstwo
                </div>
                <p className="text-sm font-bold text-white">{procedure.crimeTitle}</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Funkcjonariusze Policji dokonali zatrzymania na gorącym uczynku / na podstawie mocnego materiału dowodowego. Dalsza swobodna gra jest zablokowana do czasu zakończenia czynności na komisariacie, decyzji prokuratora i posiedzenia sądu.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Wstępna kwalifikacja i zarzuty:
                </p>
                <ul className="space-y-1.5 text-xs text-slate-200">
                  {procedure.charges.map((ch, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>{ch}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-sky-500/30 bg-sky-950/25 p-3.5 text-xs text-sky-200 leading-relaxed">
                <strong>Pouczenie o prawach zatrzymanego (Art. 244 § 2 KPK):</strong> Przysługuje Ci prawo do niezwłocznego kontaktu z adwokatem, prawo do złożenia lub odmowy składania wyjaśnień, przedstawienia własnej wersji oraz złożenia zażalenia do sądu.
              </div>
            </div>
          )}

          {/* STEP 2: KONTROLA I ZABEZPIECZENIE DOWODÓW */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Kontrola osobista i zabezpieczenie dowodów rzeczowych
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Technicy kryminalistyki oraz patrol sporządzili spis zabezpieczonych przedmiotów, nagrań i śladów. Materiał został zaplombowany jako dowód rzeczowy w sprawie <span className="font-mono text-white">{procedure.caseNumber}</span>.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200">Zabezpieczony materiał dowodowy:</span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase border ${
                      procedure.evidenceStrength === 'strong'
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    }`}
                  >
                    Siła dowodów: {procedure.evidenceStrength === 'strong' ? 'MOCNE' : 'POSZLAKI'}
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-200">
                  {procedure.seizedEvidence.map((ev, idx) => (
                    <li
                      key={idx}
                      className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 flex items-start gap-2"
                    >
                      <FileText className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                      <span>{ev}</span>
                    </li>
                  ))}
                </ul>
                {procedure.confiscatedCash > 0 && (
                  <p className="text-xs text-rose-300 font-semibold pt-1">
                    Zabezpieczona gotówka do depozytu dowodowego: {formatPLN(procedure.confiscatedCash)}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: KONWÓJ NA KOMISARIAT */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-blue-500/40 bg-blue-950/35 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-blue-300 font-bold text-xs uppercase tracking-wider">
                  <Siren className="w-4 h-4 animate-pulse" />
                  Konwój radiowozem — Komenda Miejska Policji (PDOZ)
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  Zostałeś przewieziony w kajdankach do Pomieszczenia dla Osób Zatrzymanych (PDOZ) w Komendzie Miejskiej Policji. Pobrano odciski palców (daktyloskopia), wykonano zdjęcia sygnalityczne oraz zabezpieczono telefon w depozycie.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
                  <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                    <span className="text-slate-400 block">Status w rejestrze:</span>
                    <strong className="text-rose-300 font-mono">ZATRZYMANY (PDOZ)</strong>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                    <span className="text-slate-400 block">Następna czynność:</span>
                    <strong className="text-amber-300">Przesłuchanie w pokoju śledczym</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: ROZBUDOWANE PRZESŁUCHANIE */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 text-xs text-slate-300 leading-relaxed">
                <strong className="text-white">Przesłuchanie podejrzanego:</strong> Wybierz swoje stanowisko procesowe, wskaż ewentualnych świadków lub dowody obrony i zdecyduj, czy wzywasz obrońcę. Samo przyznanie się lub zaprzeczenie nie przesądza o wyroku — sąd oceni całokształt dowodów.
              </div>

              {/* 4 Plea Options */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  1. Stanowisko procesowe podejrzanego:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(
                    [
                      {
                        id: 'guilty' as const,
                        title: 'Przyznaję się do winy',
                        desc: 'Umiarkowana okoliczność łagodząca — nie zastępuje oceny dowodów i karalności.',
                      },
                      {
                        id: 'not_guilty' as const,
                        title: 'Nie przyznaję się do winy',
                        desc: 'Kwestionujesz zarzuty — wniosek o pełną weryfikację dowodów przed sądem.',
                      },
                      {
                        id: 'refuse_testimony' as const,
                        title: 'Odmawiam składania wyjaśnień',
                        desc: 'Art. 175 § 1 KPK — nie odpowiadasz na pytania śledczych.',
                      },
                      {
                        id: 'own_version' as const,
                        title: 'Przedstawiam własną wersję',
                        desc: 'Składasz szczegółowe wyjaśnienia do protokołu przesłuchania.',
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedPlea(opt.id)}
                      className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                        selectedPlea === opt.id
                          ? 'border-amber-400 bg-amber-950/40 text-white'
                          : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-bold">{opt.title}</div>
                      <div className="text-[10.5px] text-slate-400 mt-0.5 leading-snug">
                        {opt.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Own version textarea */}
              {(selectedPlea === 'own_version' || selectedPlea === 'not_guilty') && (
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Treść wyjaśnień do protokołu {selectedPlea === 'own_version' ? '(wymagane)' : '(opcjonalne)'}:
                  </label>
                  <textarea
                    value={ownVersionText}
                    onChange={(e) => setOwnVersionText(e.target.value)}
                    rows={3}
                    placeholder="Np. W tym czasie przebywałem w innym miejscu, przedmiot nie należał do mnie..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              )}

              {/* Witnesses */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-sky-400" />
                  2. Wskaż świadków obrony ({indicatedWitnesses.length}):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_WITNESSES.map((w) => {
                    const active = indicatedWitnesses.includes(w);
                    return (
                      <button
                        key={w}
                        type="button"
                        onClick={() => toggleItem(indicatedWitnesses, setIndicatedWitnesses, w)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                          active
                            ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                            : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {w}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customWitness}
                    onChange={(e) => setCustomWitness(e.target.value)}
                    placeholder="Dodaj własnego świadka..."
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addCustomItem(
                        customWitness,
                        setCustomWitness,
                        indicatedWitnesses,
                        setIndicatedWitnesses
                      )
                    }
                    className="rounded-lg border border-sky-500/50 bg-sky-600/80 hover:bg-sky-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Dodaj
                  </button>
                </div>
              </div>

              {/* Defense Evidence */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-emerald-400" />
                  3. Przedstaw dowody na swoją obronę ({presentedEvidence.length}):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_DEFENSE_EVIDENCE.map((ev) => {
                    const active = presentedEvidence.includes(ev);
                    return (
                      <button
                        key={ev}
                        type="button"
                        onClick={() => toggleItem(presentedEvidence, setPresentedEvidence, ev)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                          active
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                            : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {ev}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customEvidence}
                    onChange={(e) => setCustomEvidence(e.target.value)}
                    placeholder="Dodaj własny dowód rzeczowy / alibi..."
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addCustomItem(
                        customEvidence,
                        setCustomEvidence,
                        presentedEvidence,
                        setPresentedEvidence
                      )
                    }
                    className="rounded-lg border border-emerald-500/50 bg-emerald-600/80 hover:bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Dodaj
                  </button>
                </div>
              </div>

              {/* Defense Lawyer */}
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 p-3.5 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-amber-400" />
                    Ustanów obrońcę (Adwokat na przesłuchanie i posiedzenie aresztowe)
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Koszt: <strong className="font-mono text-white">4 500 zł</strong> · Obniża ryzyko tymczasowego aresztowania i pomaga w sądzie. (Dostępne: {formatPLN(bankBalance)} bank / {formatPLN(cashBalance)} gotówka)
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!canAffordLawyer && !wantLawyer}
                  onClick={() => setWantLawyer((v) => !v)}
                  className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold border cursor-pointer transition-colors disabled:opacity-40 ${
                    wantLawyer
                      ? 'bg-emerald-600 border-emerald-400 text-white'
                      : 'bg-slate-900 border-amber-500/50 text-amber-200 hover:bg-amber-900/40'
                  }`}
                >
                  {wantLawyer ? '✓ Obrońca ustanowiony' : 'Wezwij Adwokata'}
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: PROTOKÓŁ ZATRZYMANIA */}
          {step === 5 && (
            <div className="space-y-3.5">
              <div className="rounded-xl border border-slate-700 bg-slate-900/90 p-4 space-y-3 font-mono text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-white">PROTOKÓŁ ZATRZYMANIA OSOBY</span>
                  <span className="text-amber-300">{procedure.protocolNumber}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-400">Zatrzymany:</span>{' '}
                    <span className="text-white font-bold">{save.playerName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Sygnatura akt:</span>{' '}
                    <span className="text-white font-bold">{procedure.caseNumber}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Stanowisko:</span>{' '}
                    <span className="text-sky-300">
                      {PLEA_LABELS[procedure.selectedPlea ?? 'not_guilty']}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Obrońca:</span>{' '}
                    <span className={procedure.lawyerRequested ? 'text-emerald-300' : 'text-slate-400'}>
                      {procedure.lawyerRequested ? 'Adwokat ustanowiony' : 'Brak obrońcy'}
                    </span>
                  </div>
                </div>
                {procedure.ownVersionText && (
                  <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 text-[11px] font-sans text-slate-200">
                    <span className="text-slate-400 block text-[10px] uppercase mb-1">
                      Zapisane wyjaśnienia podejrzanego:
                    </span>
                    „{procedure.ownVersionText}”
                  </div>
                )}
                {(procedure.indicatedWitnesses?.length || 0) > 0 && (
                  <div className="text-[11px] font-sans text-sky-200">
                    <strong>Świadkowie obrony w protokole:</strong>{' '}
                    {procedure.indicatedWitnesses?.join(', ')}
                  </div>
                )}
                {(procedure.presentedEvidence?.length || 0) > 0 && (
                  <div className="text-[11px] font-sans text-emerald-200">
                    <strong>Dowody złożone przez obronę:</strong>{' '}
                    {procedure.presentedEvidence?.join(', ')}
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Po podpisaniu i zamknięciu protokołu Policja niezwłocznie przekazuje akta dyżurnemu prokuratorowi.
              </p>
            </div>
          )}

          {/* STEP 6: POWIADOMIENIE PROKURATURY */}
          {step === 6 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-500/45 bg-amber-950/30 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Scale className="w-4 h-4" />
                    Postanowienie Prokuratury
                  </span>
                  <span className="text-[11px] font-mono text-slate-300">{procedure.caseNumber}</span>
                </div>
                <p className="text-xs font-bold text-white">{procedure.prosecutorName}</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Prokurator zapoznał się z protokołem <span className="font-mono">{procedure.protocolNumber}</span>, materiałem dowodowym oraz wyjaśnieniami podejrzanego.
                  {procedure.prosecutorMotionForDetention
                    ? ' Z uwagi na wagę czynu i przesłanki z art. 258 KPK Prokuratura kieruje do Sądu WNIOSEK O TYMCZASOWE ARESZTOWANIE.'
                    : ' Prokuratura rozważa zastosowanie wolnościowych środków zapobiegawczych.'}
                </p>
              </div>

              {procedure.prosecutorMotionForDetention && (
                <div className="rounded-xl border border-rose-500/35 bg-rose-950/25 p-4 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                    Przesłanki wniosku prokuratora o areszt:
                  </p>
                  <ul className="space-y-1.5 text-xs text-rose-100/90">
                    {procedure.prosecutorMotionGrounds.map((g, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                        <span>{g}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 text-xs text-slate-300">
                Sprawę przekazano na posiedzenie aresztowe do sędziego dyżurnego:{' '}
                <strong className="text-white">{procedure.judgeProfile.name}</strong>.
              </div>
            </div>
          )}

          {/* STEP 7: POSIEDZENIE SĄDU ARESZTOWEGO */}
          {step === 7 && (
            <div className="space-y-4">
              {/* Assigned Judge Profile */}
              <div className="rounded-xl border border-slate-700 bg-slate-900/85 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Gavel className="w-4 h-4 text-amber-400" />
                    <span className="text-sm font-extrabold text-white">
                      {procedure.judgeProfile.name}
                    </span>
                  </div>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${
                      JUDGE_STYLE_BADGE[procedure.judgeProfile.style] ||
                      'bg-slate-800 text-slate-200 border-slate-700'
                    }`}
                  >
                    Styl orzekania: {procedure.judgeProfile.styleLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-400">{procedure.judgeProfile.description}</p>
              </div>

              {procedure.detentionDecision === 'applied' ? (
                <div className="rounded-xl border border-red-500/60 bg-red-950/45 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-red-300 font-extrabold text-sm">
                    <Lock className="w-4 h-4 shrink-0" />
                    POSTANOWIENIE: ZASTOSOWANO TYMCZASOWE ARESZTOWANIE
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    Sąd uwzględnił wniosek prokuratora i zastosował wobec Ciebie <strong>tymczasowe aresztowanie na okres {procedure.detentionDaysApplied || 5} dni</strong> w Areszcie Śledczym „Czarny Bór”. W trakcie aresztu możesz złożyć wniosek o uchylenie aresztu lub zamianę na poręczenie majątkowe oraz przygotować obronę w aplikacji mSĄD.
                  </p>
                  <div className="text-[11px] font-mono text-red-200">
                    Status sprawy: OSKARŻONY · Automatyczny transport do Aresztu Śledczego
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-500/50 bg-emerald-950/35 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-emerald-300 font-extrabold text-sm">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    POSTANOWIENIE: ODMOWA ARESZTU — ŚRODKI WOLNOŚCIOWE
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    Sąd uznał, że do zabezpieczenia prawidłowego toku postępowania wystarczą wolnościowe środki zapobiegawcze. Zostajesz zwolniony z PDOZ, lecz sprawa karna (<span className="font-mono">{procedure.caseNumber}</span>) o statusie <strong>OSKARŻONY</strong> oczekuje na rozprawę w aplikacji mSĄD.
                  </p>
                  <ul className="space-y-1 text-xs text-emerald-200">
                    {(procedure.preventiveMeasuresApplied || []).map((m, idx) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/50 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200 flex items-center justify-between gap-2">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-rose-300 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* FOOTER ACTION */}
        <div className="shrink-0 border-t border-slate-800 bg-slate-950/95 px-5 py-3.5 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            ⏱️ Tempo gry zablokowane (1x) — nie można pominąć procedury zatrzymania.
          </span>
          <button
            type="button"
            onClick={handleAdvance}
            className={`min-h-[42px] rounded-xl px-5 py-2 text-xs font-extrabold text-white shadow-lg cursor-pointer transition-colors ${
              step === 7
                ? procedure.detentionDecision === 'applied'
                  ? 'bg-red-600 hover:bg-red-500'
                  : 'bg-emerald-600 hover:bg-emerald-500'
                : 'bg-amber-600 hover:bg-amber-500'
            }`}
          >
            {step === 1 && 'Przejdź do kontroli i zabezpieczenia dowodów →'}
            {step === 2 && 'Konwój na Komisariat Policji (KMP) →'}
            {step === 3 && 'Rozpocznij przesłuchanie →'}
            {step === 4 && 'Zatwierdź wyjaśnienia i sporządź protokół →'}
            {step === 5 && 'Przekaż akta Prokuraturze →'}
            {step === 6 && 'Doprowadź na posiedzenie sądu aresztowego →'}
            {step === 7 &&
              (procedure.detentionDecision === 'applied'
                ? '⛓️ Wykonaj postanowienie — Areszt Śledczy'
                : '⚖️ Opuść KMP pod dozorem Policji (do mSĄD)')}
          </button>
        </div>
      </div>
    </div>
  );
};
