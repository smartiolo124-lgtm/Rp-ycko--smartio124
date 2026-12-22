import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Globe,
  History,
  Hospital,
  Pill,
  Stethoscope,
  Syringe,
  Truck,
} from 'lucide-react';
import { SaveGame } from '../../game/types';
import {
  PSYCHOACTIVE_CATALOG,
  PSYCHOACTIVE_CATEGORIES,
  PHASE_LABELS_PL,
  SIDE_EFFECT_LABELS,
  PsychoactiveCategoryId,
  PsychoactiveId,
  getPsychoactiveListByCategory,
  getTotalPhaseMinutes,
} from '../../game/psychoactiveCatalog';
import {
  attendAddictionTreatment,
  buyNaloxone,
  callEmergencyAmbulance,
  computeLiveHealthVitals,
  dismissAutoDoseNotice,
  ensurePsychoactiveState,
  takeMoreCravedSubstance,
  takePsychoactiveDose,
} from '../../game/psychoactiveEngine';
import { PhoneTransportMissionsPanel } from './PhoneTransportMissionsPanel';

interface PhoneSubstancesAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onBack: () => void;
  onOpenAnonMarket: () => void;
  onOpenHealthPanel?: () => void;
}

export const PhoneSubstancesApp: React.FC<PhoneSubstancesAppProps> = ({
  save,
  onUpdateSave,
  onBack,
  onOpenAnonMarket,
  onOpenHealthPanel,
}) => {
  const [tab, setTab] = useState<'active' | 'catalog' | 'transport' | 'health' | 'history'>('active');
  const [cat, setCat] = useState<PsychoactiveCategoryId>('opioids');
  const [notice, setNotice] = useState<string | null>(null);

  const p = ensurePsychoactiveState(save);
  const vitals = computeLiveHealthVitals(save);
  const inventoryItems = (Object.entries(p.inventory) as Array<[PsychoactiveId, number]>).filter(
    ([, qty]) => qty > 0
  );

  const handleUse = (id: PsychoactiveId) => {
    const res = takePsychoactiveDose(save, id);
    onUpdateSave(res.nextState);
    setNotice(
      res.triggeredOverdose
        ? res.message
        : `${res.message} Efekty fazy są widoczne na żywo w scenariuszu.`
    );
  };

  return (
    <div className="flex h-full flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg border border-slate-200 p-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            aria-label="Wróć"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="truncate text-xs font-extrabold">Substancje i uzależnienia</div>
            <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
              Zdrowie: {vitals.overallHealthPct}% • Uzależnienie: {Math.round(save.addictionLevel || 0)}%
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenAnonMarket}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-slate-900 px-2 py-1 text-[10px] font-bold text-white hover:bg-slate-800 dark:border-slate-700"
        >
          <Globe className="h-3 w-3" /> CichyRynek
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-2 py-1.5 text-[11px] dark:border-slate-800 dark:bg-slate-900">
        {[
          { id: 'active' as const, label: 'Stan i ekwipunek', icon: <Pill className="h-3 w-3" /> },
          { id: 'catalog' as const, label: 'Baza (22)', icon: <Activity className="h-3 w-3" /> },
          { id: 'transport' as const, label: 'Transport', icon: <Truck className="h-3 w-3" /> },
          { id: 'health' as const, label: 'Leczenie', icon: <Stethoscope className="h-3 w-3" /> },
          { id: 'history' as const, label: 'Historia', icon: <History className="h-3 w-3" /> },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 font-semibold ${
              tab === t.id
                ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="mx-2.5 mt-2 rounded-lg border border-amber-400/70 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
          {notice}
        </div>
      )}

      {p.autoDoseNotice && (
        <div className="mx-2.5 mt-2 flex items-center justify-between gap-2 rounded-lg border border-fuchsia-400/70 bg-fuchsia-950/90 px-2.5 py-1.5 text-[11px] text-fuchsia-100">
          <span className="min-w-0 leading-snug">
            {p.autoDoseNotice.icon} Zażyto małą dawkę: <strong>{p.autoDoseNotice.substanceName}</strong> ({p.autoDoseNotice.doseUnits} {p.autoDoseNotice.unitLabel})
            {p.autoDoseNotice.costPln > 0 ? ` · Zakup -${p.autoDoseNotice.costPln} zł` : ''}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                const res = takeMoreCravedSubstance(save, p.autoDoseNotice!.substanceId);
                onUpdateSave(res.nextState);
                setNotice(res.message);
              }}
              className="rounded-md bg-rose-600 px-2 py-1 text-[10px] font-extrabold text-white hover:bg-rose-500 cursor-pointer"
            >
              Zażyj więcej
            </button>
            <button
              type="button"
              onClick={() => onUpdateSave(dismissAutoDoseNotice(save))}
              className="rounded px-1 text-[11px] opacity-75 hover:opacity-100 cursor-pointer"
              aria-label="Zamknij"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {p.unfulfilledCraving && (
        <div className="mx-2.5 mt-2 rounded-lg border border-slate-400/70 bg-slate-900/90 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200">
          🌫️ Silny głód ({p.unfulfilledCraving.icon} {p.unfulfilledCraving.substanceName}): {p.unfulfilledCraving.reason}
        </div>
      )}

      {/* Body */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-2.5 text-xs">
        {tab === 'active' && (
          <>
            {/* Mixing warning */}
            {vitals.interaction.warnings.length > 0 && (
              <div className="rounded-xl border border-rose-500/70 bg-rose-50 p-2.5 text-rose-900 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-100">
                <div className="flex items-center gap-1 text-[11px] font-extrabold">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {vitals.interaction.summaryLabel}
                </div>
                {vitals.interaction.warnings.map((w, i) => (
                  <p key={i} className="mt-0.5 text-[10px]">
                    • {w}
                  </p>
                ))}
              </div>
            )}

            {/* Active sessions with 5-phase progress */}
            <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Aktywne fazy działania ({p.activeSessions.length})
              </div>
              {p.activeSessions.length === 0 ? (
                <p className="text-[11px] text-slate-500">Brak aktywnych substancji w organizmie.</p>
              ) : (
                <div className="space-y-2">
                  {p.activeSessions.map((ses) => {
                    const spec = PSYCHOACTIVE_CATALOG[ses.substanceId];
                    const phaseInfo = spec.phases[ses.currentPhase];
                    const st = p.stats[ses.substanceId];
                    return (
                      <div key={ses.id} className="rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800/60">
                        <div className="flex items-center justify-between font-bold">
                          <span>
                            {spec.icon} {spec.name}
                          </span>
                          <span className="font-mono text-[10px]">
                            {PHASE_LABELS_PL[ses.currentPhase]} ({ses.phaseProgressPct}%)
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div className="h-full bg-amber-500" style={{ width: `${ses.phaseProgressPct}%` }} />
                        </div>
                        <p className="mt-1 text-[10px] text-slate-600 dark:text-slate-300">
                          {phaseInfo.mentalEffect} {phaseInfo.physicalEffect}
                        </p>
                        {st && (
                          <div className="mt-1 text-[10px] text-slate-500">
                            Tolerancja: {Math.round(st.tolerance)}% • Fiz.: {Math.round(st.physicalAddiction)}% • Psych.:{' '}
                            {Math.round(st.psychAddiction)}%
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Inventory */}
            <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Posiadane substancje ({inventoryItems.length})
                </span>
                <button
                  type="button"
                  onClick={onOpenAnonMarket}
                  className="text-[10px] font-bold underline"
                >
                  Otwórz CichyRynek
                </button>
              </div>
              {inventoryItems.length === 0 ? (
                <p className="text-[11px] text-slate-500">
                  Brak substancji w ekwipunku. Fikcyjne zamówienia można śledzić przez przeglądarkę (CichyRynek).
                </p>
              ) : (
                <div className="space-y-1.5">
                  {inventoryItems.map(([id, qty]) => {
                    const spec = PSYCHOACTIVE_CATALOG[id];
                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800/50"
                      >
                        <div>
                          <div className="font-bold">
                            {spec.icon} {spec.name} ({qty} {spec.unitLabel})
                          </div>
                          <div className="text-[10px] text-slate-500">
                            Czas: {Math.round(getTotalPhaseMinutes(spec) / 60)} godz. • Ryzyko {spec.dangerLevel}/5
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleUse(id)}
                          className="shrink-0 rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                        >
                          Użyj ({spec.defaultDose})
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {vitals.activeSideEffects.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-1 text-[11px] font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Aktywne skutki uboczne
                </div>
                <div className="flex flex-wrap gap-1">
                  {vitals.activeSideEffects.map((se) => (
                    <span
                      key={se}
                      className="rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-[10px] dark:border-slate-600 dark:bg-slate-800"
                    >
                      {SIDE_EFFECT_LABELS[se]}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {tab === 'catalog' && (
          <>
            <div className="flex gap-1 overflow-x-auto pb-1">
              {PSYCHOACTIVE_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCat(c.id)}
                  className={`shrink-0 rounded-md border px-2 py-1 text-[10px] font-semibold ${
                    cat === c.id
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {c.icon} {c.shortLabel}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {getPsychoactiveListByCategory(cat).map((spec) => {
                const st = p.stats[spec.id];
                const isActive = p.activeSessions.some((s) => s.substanceId === spec.id);
                return (
                  <div
                    key={spec.id}
                    className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span>
                        {spec.icon} {spec.name}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500">
                        {isActive ? '● AKTYWNA' : `Ryzyko ${spec.dangerLevel}/5`}
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] text-slate-600 dark:text-slate-300">{spec.summary}</p>
                    <div className="mt-1.5 grid grid-cols-3 gap-1 rounded bg-slate-50 p-1.5 text-center text-[10px] dark:bg-slate-800/60">
                      <div>
                        <div className="font-mono font-bold">{Math.round(st?.tolerance || 0)}%</div>
                        <div className="text-slate-500">Tolerancja</div>
                      </div>
                      <div>
                        <div className="font-mono font-bold">{Math.round(st?.physicalAddiction || 0)}%</div>
                        <div className="text-slate-500">Uzal. fiz.</div>
                      </div>
                      <div>
                        <div className="font-mono font-bold">{Math.round(st?.psychAddiction || 0)}%</div>
                        <div className="text-slate-500">Uzal. psych.</div>
                      </div>
                    </div>
                    {st?.withdrawalActive && (
                      <p className="mt-1 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                        ⚠️ Aktywne objawy odstawienne ({Math.round(st.withdrawalSeverity)}%)
                      </p>
                    )}
                    <p className="mt-1 text-[10px] text-slate-500">
                      Fazy (łącznie {getTotalPhaseMinutes(spec)} min): Początek → Szczyt → Schodzenie → Zjazd → Regeneracja
                    </p>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === 'transport' && (
          <PhoneTransportMissionsPanel save={save} onUpdateSave={onUpdateSave} compact />
        )}

        {tab === 'health' && (
          <div className="space-y-2">
            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Stan zdrowia: {vitals.overallHealthPct}%</span>
                <span>Tętno: {vitals.heartRateBpm} bpm</span>
              </div>
              <p className="mt-1 text-[10px] text-slate-500">{vitals.currentThreatLabel}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {onOpenHealthPanel && (
                  <button
                    type="button"
                    onClick={onOpenHealthPanel}
                    className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-white dark:bg-slate-100 dark:text-slate-900"
                  >
                    Otwórz MOJE ZDROWIE
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const res = buyNaloxone(save, 1, 'bank');
                    onUpdateSave(res.nextState);
                    setNotice(res.message);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] font-bold dark:border-slate-600"
                >
                  <Syringe className="h-3 w-3" /> Nalokson (95 zł) • masz {p.naloxoneCount || 0}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = callEmergencyAmbulance(save);
                    onUpdateSave(res.nextState);
                    setNotice(res.message);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white"
                >
                  <Hospital className="h-3 w-3" /> 112 / Szpital
                </button>
              </div>
            </div>

            {[
              { mode: 'gp' as const, label: 'Lekarz rodzinny (POZ)', price: '180 zł' },
              { mode: 'psychologist' as const, label: 'Psycholog uzależnień', price: '260 zł' },
              { mode: 'psychiatrist' as const, label: 'Psychiatra', price: '340 zł' },
              { mode: 'detox_inpatient' as const, label: 'Ośrodek leczenia / Detoks', price: '2 400 zł' },
            ].map((item) => (
              <button
                key={item.mode}
                type="button"
                onClick={() => {
                  const res = attendAddictionTreatment(save, item.mode);
                  onUpdateSave(res.nextState);
                  setNotice(res.message);
                }}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-semibold hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
              >
                <span>{item.label}</span>
                <span className="font-mono text-[11px]">{item.price}</span>
              </button>
            ))}
          </div>
        )}

        {tab === 'history' && (
          <div className="space-y-2.5">
            <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-1 text-[11px] font-extrabold uppercase text-slate-500">
                Użycia ({p.usageHistory.length})
              </div>
              {p.usageHistory.length === 0 ? (
                <p className="text-[11px] text-slate-500">Brak historii użycia.</p>
              ) : (
                p.usageHistory.slice(0, 20).map((u) => (
                  <div key={u.id} className="border-b border-slate-100 py-1 text-[10px] last:border-0 dark:border-slate-800">
                    <strong>{u.substanceName}</strong> ({u.doseUnits}) • {u.date}
                    {u.wasMixed ? ' • MIESZANE' : ''}
                  </div>
                ))
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-1 text-[11px] font-extrabold uppercase text-slate-500">
                Przedawkowania ({p.poisoningHistory.length})
              </div>
              {p.poisoningHistory.length === 0 ? (
                <p className="text-[11px] text-slate-500">Brak przedawkowań.</p>
              ) : (
                p.poisoningHistory.map((h) => (
                  <div key={h.id} className="border-b border-slate-100 py-1 text-[10px] last:border-0 dark:border-slate-800">
                    <strong>{h.cause}</strong> • {h.date} • {h.outcome}
                  </div>
                ))
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-1 text-[11px] font-extrabold uppercase text-slate-500">
                Hospitalizacje ({p.hospitalizationHistory.length})
              </div>
              {p.hospitalizationHistory.length === 0 ? (
                <p className="text-[11px] text-slate-500">Brak hospitalizacji.</p>
              ) : (
                p.hospitalizationHistory.map((h) => (
                  <div key={h.id} className="border-b border-slate-100 py-1 text-[10px] last:border-0 dark:border-slate-800">
                    <strong>{h.reason}</strong> • {h.admittedDate} • {h.outcome}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
