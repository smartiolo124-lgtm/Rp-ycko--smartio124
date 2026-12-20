import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Brain,
  Heart,
  Hospital,
  ShieldAlert,
  Stethoscope,
  Syringe,
  Thermometer,
  Wind,
  X,
} from 'lucide-react';
import { SaveGame } from '../game/types';
import {
  PSYCHOACTIVE_CATALOG,
  PHASE_LABELS_PL,
  SIDE_EFFECT_LABELS,
} from '../game/psychoactiveCatalog';
import {
  attendAddictionTreatment,
  buyNaloxone,
  callEmergencyAmbulance,
  computeLiveHealthVitals,
  ensurePsychoactiveState,
} from '../game/psychoactiveEngine';

interface MyHealthPanelModalProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onOpenSubstancesPhone?: () => void;
}

function fmtTime(minutes: number): string {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export const MyHealthPanelModal: React.FC<MyHealthPanelModalProps> = ({
  save,
  onUpdateSave,
  onClose,
  onOpenSubstancesPhone,
}) => {
  const [notice, setNotice] = useState<{ text: string; tone: 'ok' | 'warn' } | null>(null);
  const [tab, setTab] = useState<'vitals' | 'help' | 'history'>('vitals');

  const p = ensurePsychoactiveState(save);
  const v = computeLiveHealthVitals(save);

  const threatBadgeClass =
    v.currentThreatLevel === 'krytyczny'
      ? 'border-rose-500/70 bg-rose-500/15 text-rose-700 dark:text-rose-200'
      : v.currentThreatLevel === 'wysoki'
        ? 'border-amber-500/70 bg-amber-500/15 text-amber-800 dark:text-amber-200'
        : v.currentThreatLevel === 'podwyższony'
          ? 'border-amber-400/60 bg-amber-500/10 text-amber-800 dark:text-amber-200'
          : v.currentThreatLevel === 'niski'
            ? 'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            : 'border-emerald-400/60 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200';

  const healthBarColor =
    v.overallHealthPct >= 70
      ? 'bg-emerald-500'
      : v.overallHealthPct >= 45
        ? 'bg-amber-500'
        : 'bg-rose-600';

  const handleAction = (res: { nextState: SaveGame; message: string }, tone: 'ok' | 'warn' = 'ok') => {
    onUpdateSave(res.nextState);
    setNotice({ text: res.message, tone });
  };

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-950/70 p-2 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Moje zdrowie"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight">MOJE ZDROWIE</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aktualny stan organizmu • {save.currentDate} • {fmtTime(save.currentTimeMinutes)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Zamknij panel zdrowia"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation tabs */}
        <div className="flex gap-1 border-b border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold dark:border-slate-800 dark:bg-slate-900">
          {[
            { id: 'vitals' as const, label: 'Parametry na żywo' },
            { id: 'help' as const, label: 'Pomoc i leczenie' },
            {
              id: 'history' as const,
              label: `Historia (${p.poisoningHistory.length + p.hospitalizationHistory.length})`,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3 py-1.5 transition ${
                tab === t.id
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3 overflow-y-auto p-3.5 sm:p-4 text-xs sm:text-sm">
          {notice && (
            <div
              className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                notice.tone === 'warn'
                  ? 'border-amber-400/70 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200'
                  : 'border-emerald-400/70 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200'
              }`}
            >
              {notice.text}
            </div>
          )}

          {/* Overall threat banner */}
          <div className={`rounded-xl border p-3 ${threatBadgeClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{v.currentThreatLabel}</span>
              </div>
              <span className="font-mono text-xs font-extrabold">
                Zdrowie: {v.overallHealthPct}% ({v.healthStatusLabel})
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div className={`h-full transition-all duration-300 ${healthBarColor}`} style={{ width: `${v.overallHealthPct}%` }} />
            </div>
            <p className="mt-1.5 text-[11px] opacity-90">{v.recommendedAction}</p>
            {v.maxHealthCapPct < 100 && (
              <p className="mt-1 text-[11px] font-semibold">
                Maksymalna wydolność ograniczona trwałymi powikłaniami do {v.maxHealthCapPct}%.
              </p>
            )}
          </div>

          {tab === 'vitals' && (
            <>
              {/* Key metrics grid */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <MetricCard
                  icon={<Activity className="h-4 w-4" />}
                  label="Kondycja fizyczna"
                  value={`${v.physicalConditionPct}%`}
                  sub={`Obciążenie narządów: ${v.organDamagePct}%`}
                />
                <MetricCard
                  icon={<Brain className="h-4 w-4" />}
                  label="Stan psychiczny"
                  value={`${v.mentalConditionPct}%`}
                  sub={`Stres: ${Math.round(save.stress || 0)}% • Lęk: ${Math.round(save.anxietyLevel || 0)}%`}
                />
                <MetricCard
                  icon={<Heart className="h-4 w-4" />}
                  label="Tętno"
                  value={`${v.heartRateBpm} bpm`}
                  sub={v.heartRateBpm >= 115 ? 'Przyspieszone' : v.heartRateBpm <= 54 ? 'Spowolnione' : 'W normie'}
                  alert={v.heartRateBpm >= 125 || v.heartRateBpm <= 50}
                />
                <MetricCard
                  icon={<Wind className="h-4 w-4" />}
                  label="Oddech / saturacja"
                  value={`${v.respirationPct}%`}
                  sub={v.respirationPct < 70 ? 'Zagrożenie depresją!' : 'Wydolny'}
                  alert={v.respirationPct < 72}
                />
                <MetricCard
                  icon={<Thermometer className="h-4 w-4" />}
                  label="Temperatura"
                  value={`${v.temperatureC.toFixed(1)}°C`}
                  sub={`Świadomość: ${v.consciousnessPct}%`}
                  alert={v.temperatureC >= 38.5 || v.consciousnessPct < 65}
                />
                <MetricCard
                  icon={<AlertTriangle className="h-4 w-4" />}
                  label="Wyczerpanie"
                  value={`${v.exhaustionPct}%`}
                  sub={`Prowadzenie auta: -${v.drivingImpairmentPct}%`}
                  alert={v.exhaustionPct >= 75}
                />
              </div>

              {/* Mixing warning */}
              {v.interaction.warnings.length > 0 && (
                <div className="rounded-xl border border-rose-500/60 bg-rose-50 p-3 text-rose-900 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-100">
                  <div className="mb-1 text-xs font-extrabold uppercase tracking-wide">
                    Interakcje substancji: {v.interaction.summaryLabel}
                  </div>
                  <ul className="space-y-1 text-xs">
                    {v.interaction.warnings.map((w, i) => (
                      <li key={i}>• {w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Active substances & phases */}
              {p.activeSessions.length > 0 && (
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                      Aktywne substancje i fazy działania
                    </span>
                    {onOpenSubstancesPhone && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenSubstancesPhone();
                        }}
                        className="text-[11px] font-semibold underline hover:opacity-80"
                      >
                        Otwórz w telefonie
                      </button>
                    )}
                  </div>
                  <div className="space-y-2">
                    {p.activeSessions.map((ses) => {
                      const spec = PSYCHOACTIVE_CATALOG[ses.substanceId];
                      const phaseInfo = spec.phases[ses.currentPhase];
                      return (
                        <div
                          key={ses.id}
                          className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800/60"
                        >
                          <div className="flex items-center justify-between gap-2 font-bold">
                            <span>
                              {spec.icon} {spec.name} ({ses.doseUnits} {spec.unitLabel})
                            </span>
                            <span className="font-mono text-[11px]">
                              {PHASE_LABELS_PL[ses.currentPhase]} ({ses.phaseProgressPct}%)
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                            {phaseInfo.mentalEffect} {phaseInfo.physicalEffect}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Poisoning symptoms & side effects */}
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <div className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                    Objawy zatrucia i ostrzeżenia
                  </div>
                  {v.poisoningSymptoms.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">Brak aktywnych objawów zatrucia.</p>
                  ) : (
                    <ul className="space-y-1 text-xs font-medium text-rose-700 dark:text-rose-300">
                      {v.poisoningSymptoms.map((s, i) => (
                        <li key={i}>• {s}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <div className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                    Aktywne skutki uboczne
                  </div>
                  {v.activeSideEffects.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">Brak istotnych skutków ubocznych.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {v.activeSideEffects.map((id) => (
                        <span
                          key={id}
                          className="rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-[11px] font-medium dark:border-slate-600 dark:bg-slate-800"
                        >
                          {SIDE_EFFECT_LABELS[id]}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Permanent consequences */}
              {p.permanentConsequences.length > 0 && (
                <div className="rounded-xl border border-amber-400/60 bg-amber-50/70 p-3 dark:border-amber-700 dark:bg-amber-950/30">
                  <div className="mb-1 text-xs font-extrabold uppercase tracking-wide text-amber-900 dark:text-amber-200">
                    Trwałe konsekwencje zdrowotne
                  </div>
                  <ul className="space-y-1 text-xs text-amber-900 dark:text-amber-100">
                    {p.permanentConsequences.map((c) => (
                      <li key={c.id}>
                        • {c.label} ({c.date}, limit zdrowia -{c.healthCapPenalty}%)
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          {tab === 'help' && (
            <div className="space-y-2.5">
              {/* Emergency & Naloxone */}
              <div className="rounded-xl border border-rose-300 bg-rose-50/70 p-3 dark:border-rose-800 dark:bg-rose-950/30">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-rose-900 dark:text-rose-200">
                      Ratownictwo medyczne i Nalokson
                    </div>
                    <p className="text-[11px] text-rose-800/90 dark:text-rose-200/80">
                      Posiadane zestawy Naloksonu: <strong>{p.naloxoneCount || 0} szt.</strong> (odwraca zatrucie opioidami)
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAction(buyNaloxone(save, 1, 'bank'), 'ok')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <Syringe className="h-3.5 w-3.5" /> Kup Nalokson (95 zł)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(callEmergencyAmbulance(save), 'warn')}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                    >
                      <Hospital className="h-3.5 w-3.5" /> Wezwij 112 / SOR
                    </button>
                  </div>
                </div>
              </div>

              {/* Specialist visits */}
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  {
                    mode: 'gp' as const,
                    title: 'Lekarz rodzinny (POZ)',
                    cost: '180 zł',
                    desc: 'Diagnostyka ogólna, zmniejszenie obciążenia narządów i konsultacja.',
                  },
                  {
                    mode: 'psychologist' as const,
                    title: 'Psycholog uzależnień',
                    cost: '260 zł',
                    desc: 'Praca nad lękiem, nastrojem, stresem i uzależnieniem psychicznym.',
                  },
                  {
                    mode: 'psychiatrist' as const,
                    title: 'Psychiatra',
                    cost: '340 zł',
                    desc: 'Leczenie objawów depresyjnych, bezsenności i napadów paranoi.',
                  },
                  {
                    mode: 'detox_inpatient' as const,
                    title: 'Ośrodek leczenia uzależnień / Detoks',
                    cost: '2 400 zł',
                    desc: 'Silna redukcja uzależnienia fizycznego i psychicznego, przerwanie ciągu.',
                  },
                ].map((opt) => (
                  <div
                    key={opt.mode}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span className="inline-flex items-center gap-1.5">
                          <Stethoscope className="h-3.5 w-3.5" />
                          {opt.title}
                        </span>
                        <span className="font-mono">{opt.cost}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">{opt.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAction(attendAddictionTreatment(save, opt.mode), 'ok')}
                      className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:hover:bg-slate-800"
                    >
                      Umów i zrealizuj wizytę
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="mb-2 text-xs font-extrabold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  Historia zatruć i przedawkowań ({p.poisoningHistory.length})
                </div>
                {p.poisoningHistory.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">Brak odnotowanych zatruć.</p>
                ) : (
                  <div className="space-y-2">
                    {p.poisoningHistory.map((h) => (
                      <div
                        key={h.id}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs dark:border-slate-700 dark:bg-slate-800/60"
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span>{h.cause}</span>
                          <span className="font-mono text-[11px]">{h.date}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                          Substancje: {h.substances.join(', ')} • Wynik: {h.outcome}
                          {h.naloxoneUsed ? ' • Użyto Naloksonu' : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="mb-2 text-xs font-extrabold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  Historia hospitalizacji ({p.hospitalizationHistory.length})
                </div>
                {p.hospitalizationHistory.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">Brak pobytów w szpitalu.</p>
                ) : (
                  <div className="space-y-2">
                    {p.hospitalizationHistory.map((h) => (
                      <div
                        key={h.id}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs dark:border-slate-700 dark:bg-slate-800/60"
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span>{h.reason}</span>
                          <span className="font-mono text-[11px]">{h.admittedDate}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                          Wynik: {h.outcome} • Rachunek: {h.billPln} zł
                          {h.sequelae ? ` • Powikłanie: ${h.sequelae}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const MetricCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  alert?: boolean;
}> = ({ icon, label, value, sub, alert }) => (
  <div
    className={`rounded-xl border p-2.5 ${
      alert
        ? 'border-rose-400 bg-rose-50/70 text-rose-900 dark:border-rose-700 dark:bg-rose-950/35 dark:text-rose-100'
        : 'border-slate-200 bg-slate-50/80 text-slate-900 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-100'
    }`}
  >
    <div className="flex items-center gap-1.5 text-[11px] font-semibold opacity-80">
      {icon}
      <span>{label}</span>
    </div>
    <div className="mt-1 font-mono text-base font-extrabold">{value}</div>
    <div className="text-[10px] opacity-75">{sub}</div>
  </div>
);
