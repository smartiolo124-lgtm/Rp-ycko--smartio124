import React, { useState } from 'react';
import { Baby, Car, CheckCircle2, Heart, Home, Lock, Stethoscope, X } from 'lucide-react';
import { formatPLN } from '../../game/catalog';
import {
  advancePregnancyCheckup,
  askPartnerForAssetSaleConsent,
  DATING_CHILD_CARE_ACTIONS,
  deliverBaby,
  ensureDatingPortalState,
  getChildAgeStageLabel,
  getRandomChildName,
  performChildCareAction,
} from '../../game/datingPortal';
import type { SaveGame } from '../../game/types';

interface DatingFamilyPanelProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
}

function MiniBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-slate-500 dark:text-slate-400">{label}</span>
        <span className="font-mono tabular-nums font-bold">{value}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(2, value)}%` }} />
      </div>
    </div>
  );
}

export const DatingFamilyPanel: React.FC<DatingFamilyPanelProps> = ({
  save,
  onUpdateSave,
  onClose,
}) => {
  const dp = ensureDatingPortalState(save);
  const pregnancy = dp.pregnancy?.active ? dp.pregnancy : null;
  const children = Array.isArray(dp.children) ? dp.children : [];
  const partnerCars = (save.ownedCars || []).filter((c) => Boolean(c.sharedPartnerProfileId));
  const partnerProps = Object.entries(save.realEstate?.partnerOwnedProperties || {});
  const [babyNameInput, setBabyNameInput] = useState<string>(
    pregnancy ? getRandomChildName(pregnancy.babyGender) : ''
  );
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2.5">
      <div className="w-full max-w-md max-h-[90vh] rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Baby className="w-4 h-4 text-rose-500 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-bold truncate">Rodzina, dzieci i majątek</h3>
              <p className="text-[10px] text-slate-500 truncate">
                Wychowywanie dzieci, ciąża i wspólne mieszkania / auta
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs">
          {feedback && (
            <div
              className={`rounded-xl border px-3 py-2 text-[11px] font-medium ${
                feedback.ok
                  ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                  : 'border-amber-300 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Active Pregnancy Card */}
          {pregnancy && (
            <div className="rounded-2xl border border-pink-300 dark:border-pink-800 bg-pink-50/70 dark:bg-pink-950/30 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-pink-700 dark:text-pink-300 flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 fill-pink-500" />
                  Ciąża ({pregnancy.parentName})
                </span>
                <span className="font-mono text-[11px] font-bold text-pink-700 dark:text-pink-300">
                  {pregnancy.week}/36 tydz.
                </span>
              </div>
              <div className="h-2 rounded-full bg-pink-200 dark:bg-pink-900 overflow-hidden">
                <div
                  className="h-full bg-pink-500 rounded-full transition-all"
                  style={{ width: `${Math.min(100, Math.round((pregnancy.week / 36) * 100))}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Płeć maluszka: <strong>{pregnancy.babyGender === 'boy' ? 'Chłopczyk 👦' : 'Dziewczynka 👧'}</strong> · Wizyty USG: {pregnancy.doctorVisits}
              </p>

              {pregnancy.week < 36 ? (
                <button
                  type="button"
                  onClick={() => {
                    const res = advancePregnancyCheckup(save, 8);
                    onUpdateSave(res.nextState);
                    setFeedback({ ok: true, text: res.feedback });
                    if (res.readyForBirth) {
                      setBabyNameInput(getRandomChildName(pregnancy.babyGender));
                    }
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-pink-600 hover:bg-pink-500 py-2 text-[11px] font-bold text-white cursor-pointer"
                >
                  <Stethoscope className="w-3.5 h-3.5" />
                  Wizyta USG i postęp ciąży (+8 tydz., 250 zł)
                </button>
              ) : (
                <div className="space-y-2 pt-1">
                  <input
                    type="text"
                    value={babyNameInput}
                    onChange={(e) => setBabyNameInput(e.target.value)}
                    placeholder={`Imię dla ${pregnancy.babyGender === 'boy' ? 'synka' : 'córeczki'}`}
                    maxLength={24}
                    className="w-full rounded-lg border border-pink-300 dark:border-pink-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const res = deliverBaby(save, babyNameInput);
                      onUpdateSave(res.nextState);
                      setFeedback({ ok: true, text: res.feedback });
                    }}
                    className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2.5 text-xs font-bold text-white cursor-pointer"
                  >
                    🎉 Przywitaj dziecko na świecie!
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Children List */}
          <div className="space-y-2.5">
            <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Twoje dzieci ({children.length})
            </h4>
            {children.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-[11px] text-slate-500">
                Nie masz jeszcze dzieci. Wejdź w profil swojej dziewczyny/chłopaka lub żony/męża i kliknij „Postarajcie się o dziecko”.
              </div>
            ) : (
              children.map((child) => (
                <div
                  key={child.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold">
                        {child.gender === 'boy' ? '👦' : '👧'} {child.name}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {getChildAgeStageLabel(child.ageYears, child.ageMonths)} · Rodzic: {child.parentName}
                      </p>
                    </div>
                    <span className="rounded-md bg-rose-100 dark:bg-rose-950/60 px-2 py-0.5 text-[10px] font-mono font-bold text-rose-700 dark:text-rose-300">
                      Ur. {child.birthDate}
                    </span>
                  </div>

                  {child.lastCareNote && (
                    <p className="text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-lg px-2 py-1">
                      {child.lastCareNote}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                    <MiniBar label="Zdrowie" value={child.health} color="bg-emerald-500" />
                    <MiniBar label="Szczęście" value={child.happiness} color="bg-amber-500" />
                    <MiniBar label="Najedzenie" value={child.hunger} color="bg-sky-500" />
                    <MiniBar label="Więź z Tobą" value={child.bond} color="bg-rose-500" />
                    <MiniBar label="Rozwój / Nauka" value={child.education} color="bg-indigo-500" />
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {DATING_CHILD_CARE_ACTIONS.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => {
                          const res = performChildCareAction(save, child.id, act.id);
                          onUpdateSave(res.nextState);
                          setFeedback({ ok: !res.feedback.includes('Za mało'), text: res.feedback });
                        }}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-rose-400 px-2 py-1.5 text-left text-[10px] font-semibold flex items-center justify-between gap-1 cursor-pointer"
                      >
                        <span className="truncate">
                          {act.emoji} {act.label}
                        </span>
                        {act.costPln > 0 && (
                          <span className="font-mono text-[9px] text-slate-500 shrink-0">
                            {formatPLN(act.costPln)}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Shared Partner Assets & Sale Consent */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Wspólny majątek partnera / małżonka ({partnerProps.length + partnerCars.length})
            </h4>
            {partnerProps.length === 0 && partnerCars.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-3 text-center text-[11px] text-slate-500">
                Gdy zamieszkacie na stałe lub weźmiecie ślub, mieszkanie (własne/wynajmowane) i samochód partnera automatycznie trafią do Twoich zasobów.
              </div>
            ) : (
              <div className="space-y-2">
                {partnerProps.map(([pid, meta]) => (
                  <div
                    key={pid}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold flex items-center gap-1 truncate">
                        <Home className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        {meta.propertyName || pid}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">
                        {meta.ownershipType === 'owned' ? 'Własność' : 'Wynajem'} · Właściciel: {meta.ownerName}
                      </p>
                    </div>
                    {meta.saleApproved ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Zgoda ✓
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const res = askPartnerForAssetSaleConsent(save, meta.profileId, 'property', pid);
                          onUpdateSave(res.nextState);
                          setFeedback({ ok: res.approved, text: res.feedback });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-500 px-2 py-1 text-[10px] font-bold text-white shrink-0 cursor-pointer"
                      >
                        <Lock className="w-3 h-3" /> Poproś o zgodę
                      </button>
                    )}
                  </div>
                ))}

                {partnerCars.map((car) => (
                  <div
                    key={car.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold flex items-center gap-1 truncate">
                        <Car className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                        {car.config.brand} {car.config.modelName} ({car.year})
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">
                        {car.plateNumber} · Właściciel: {car.sharedPartnerName}
                      </p>
                    </div>
                    {car.partnerSaleApproved ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Zgoda ✓
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const res = askPartnerForAssetSaleConsent(
                            save,
                            car.sharedPartnerProfileId!,
                            'car',
                            car.id
                          );
                          onUpdateSave(res.nextState);
                          setFeedback({ ok: res.approved, text: res.feedback });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-500 px-2 py-1 text-[10px] font-bold text-white shrink-0 cursor-pointer"
                      >
                        <Lock className="w-3 h-3" /> Poproś o zgodę
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-4 py-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-2 text-xs font-bold cursor-pointer"
          >
            Zamknij panel rodziny
          </button>
        </div>
      </div>
    </div>
  );
};
