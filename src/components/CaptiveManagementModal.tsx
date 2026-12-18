import React from 'react';
import { Home, Link2, Skull, Unlock, UserCheck, X } from 'lucide-react';
import { OwnedCar } from '../game/cars';
import {
  extortCaptiveInSave,
  getAllCaptives,
  getCaptiveLocationLabel,
  getRestraintLabel,
  moveCaptiveLocationInSave,
  releaseOrKillCaptiveInSave,
  updateCaptiveRestraintInSave,
} from '../game/captiveSystem';
import { getPlayerWeaponCapabilities, UNARMED_FISTS_WEAPON } from '../game/carjackingSystem';
import { playLiveSfx, SecludedLocationInfo } from '../game/liveWorld';
import { RestrainedCaptiveRecord, RestraintMode, SaveGame } from '../game/types';

interface CaptiveManagementModalProps {
  save: SaveGame;
  activeOwnedCar: OwnedCar | null;
  carIsNearPlayerOrHome: boolean;
  isInsideHome: boolean;
  isNearHomeEntrance: boolean;
  homePropertyId: string;
  homeLabel: string;
  secludedInfo: SecludedLocationInfo;
  locationLabel: string;
  onUpdateSave: (next: SaveGame) => void;
  onPoliceAlert: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onClose: () => void;
}

export const CaptiveManagementModal: React.FC<CaptiveManagementModalProps> = ({
  save,
  activeOwnedCar,
  carIsNearPlayerOrHome,
  isInsideHome,
  isNearHomeEntrance,
  homePropertyId,
  homeLabel,
  secludedInfo,
  locationLabel,
  onUpdateSave,
  onPoliceAlert,
  onToast,
  onClose,
}) => {
  const captives = getAllCaptives(save);
  const caps = getPlayerWeaponCapabilities(save);
  const hasRealGun = Boolean(caps.lethalFirearm);
  const hasKnife = Boolean(caps.knife);
  const activeWeaponName = caps.primary?.name ?? UNARMED_FISTS_WEAPON.name;

  const canPlaceInCar = Boolean(activeOwnedCar && carIsNearPlayerOrHome);
  const canPlaceInHome = Boolean(isInsideHome || isNearHomeEntrance);

  const handleRestraintChange = (cap: RestrainedCaptiveRecord, mode: RestraintMode) => {
    const res = updateCaptiveRestraintInSave(save, cap.id, mode);
    onUpdateSave(res.nextState);
    playLiveSfx('lock_hit');
    onToast('ok', res.message);
  };

  const handleMove = (
    cap: RestrainedCaptiveRecord,
    target: 'escorting' | 'backseat' | 'trunk' | 'home'
  ) => {
    if ((target === 'backseat' || target === 'trunk') && !activeOwnedCar) {
      onToast('err', 'Nie masz w pobliżu żadnego pojazdu.');
      return;
    }
    const res = moveCaptiveLocationInSave(save, cap.id, {
      location: target,
      vehicleCarId: target === 'backseat' || target === 'trunk' ? activeOwnedCar?.id : undefined,
      homePropertyId: target === 'home' ? homePropertyId : undefined,
      homeLabel: target === 'home' ? homeLabel : undefined,
    });
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('door');
    onToast('ok', res.message);
  };

  const handleExtort = (
    cap: RestrainedCaptiveRecord,
    action: 'take_cash' | 'demand_blik' | 'online_loan_blik' | 'steal_phone'
  ) => {
    const res = extortCaptiveInSave(save, cap.id, action);
    onUpdateSave(res.nextState);
    if (res.reportedToPolice) {
      onPoliceAlert();
      playLiveSfx('alarm');
    } else if (res.gainedPln > 0) {
      playLiveSfx('cash');
    }
    onToast(res.reportedToPolice ? 'err' : res.gainedPln > 0 ? 'ok' : 'err', res.message);
  };

  const handleFinish = (
    cap: RestrainedCaptiveRecord,
    mode: 'release' | 'kill_firearm' | 'kill_knife' | 'kill_beating'
  ) => {
    if (mode === 'kill_firearm' && !hasRealGun) {
      onToast('err', 'Potrzebujesz ostrej broni palnej ze strony .onion.');
      return;
    }
    if (mode === 'kill_knife' && !hasKnife) {
      onToast('err', 'Nie masz noża w plecaku.');
      return;
    }
    const weaponName =
      mode === 'kill_firearm'
        ? caps.lethalFirearm?.name || activeWeaponName
        : mode === 'kill_knife'
          ? caps.knife?.name || 'Nóż'
          : 'Gołe pięści (Pobicie)';

    if (mode === 'kill_firearm') playLiveSfx('gunshot');
    else if (mode === 'kill_knife') playLiveSfx('knife_slash');
    else if (mode === 'kill_beating') playLiveSfx('punch');
    else playLiveSfx('door');

    const res = releaseOrKillCaptiveInSave(save, cap.id, mode, {
      secluded: secludedInfo,
      locationLabel,
      weaponName,
    });
    onUpdateSave(res.nextState);
    if (res.reportedToPolice) {
      onPoliceAlert();
      playLiveSfx('alarm');
    }
    onToast(res.reportedToPolice ? 'err' : 'ok', res.message);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-rose-500/50 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 bg-gradient-to-r from-rose-950/80 via-slate-900 to-slate-950 shrink-0">
          <div className="min-w-0 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center shrink-0">
              <Link2 className="w-5 h-5 text-rose-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-white truncate">
                Skrępowane osoby ({captives.length})
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                Zarządzaj więzami (ręce / nogi / oba) oraz miejscem przetrzymywania (tył, bagażnik, dom)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Zamknij okno"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 sm:p-4 space-y-3 overflow-y-auto">
          {captives.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-6 text-center space-y-1.5">
              <p className="text-sm font-bold text-slate-200">Brak skrępowanych osób</p>
              <p className="text-xs text-slate-400">
                Możesz skrępować kierowcę w trakcie napadu lub jazdy przymusowej albo przechodnia na ulicy i umieścić go z tyłu auta, w bagażniku lub w swoim domu.
              </p>
            </div>
          ) : (
            captives.map((cap) => {
              const locBadge = getCaptiveLocationLabel(cap.location, cap.homeLabel);
              const carTitle =
                activeOwnedCar && cap.vehicleCarId === activeOwnedCar.id
                  ? ` (${activeOwnedCar.config.brand} ${activeOwnedCar.config.modelName})`
                  : '';

              return (
                <div
                  key={cap.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3 space-y-2.5"
                >
                  {/* Person Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl border border-slate-700 flex items-center justify-center text-sm font-black shrink-0"
                        style={{ backgroundColor: cap.shirtHex, color: '#ffffff' }}
                      >
                        {cap.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate">
                          {cap.name} ({cap.age} l.)
                        </div>
                        <div className="text-[10px] text-amber-300 font-semibold truncate">
                          {locBadge}
                          {carTitle}
                        </div>
                      </div>
                    </div>
                    <span className="rounded-lg border border-rose-500/45 bg-rose-950/80 px-2 py-1 text-[10px] font-black text-rose-200 shrink-0">
                      🔗 {getRestraintLabel(cap.restraint)}
                    </span>
                  </div>

                  {/* Financial / Phone Strip */}
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-[10px]">
                    <span className="text-amber-200">
                      💵 Portfel:{' '}
                      <strong>
                        {cap.cashTaken ? 'Pusty' : `${cap.cashOnHand.toLocaleString('pl-PL')} zł`}
                      </strong>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-teal-200">
                      🏦 Bank: <strong>{cap.bankBalancePln.toLocaleString('pl-PL')} zł</strong>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-sky-200">
                      📱 Pożyczka:{' '}
                      <strong>
                        {cap.onlineLoanTaken
                          ? 'Wykorzystana'
                          : `+${cap.onlineLoanMaxPln.toLocaleString('pl-PL')} zł`}
                      </strong>
                    </span>
                  </div>

                  {/* 1. Restraint Mode Selector */}
                  <div className="space-y-1">
                    <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      Skrępowanie (zmień / popraw więzy)
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'hands' as const, label: '🤲 Tylko ręce' },
                          { id: 'legs' as const, label: '🦵 Tylko nogi' },
                          { id: 'hands_and_legs' as const, label: '🔒 Ręce i nogi' },
                        ]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleRestraintChange(cap, opt.id)}
                          className={`min-h-[32px] rounded-xl border px-2 py-1 text-[10px] font-bold cursor-pointer ${
                            cap.restraint === opt.id
                              ? 'border-amber-400 bg-amber-600 text-white'
                              : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 2. Placement / Relocation */}
                  <div className="space-y-1">
                    <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      Umieść / przenieś osobę
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        disabled={!canPlaceInCar || cap.location === 'backseat'}
                        onClick={() => handleMove(cap, 'backseat')}
                        className="min-h-[32px] rounded-xl border border-sky-500/60 bg-sky-950/75 hover:bg-sky-900 disabled:opacity-40 disabled:cursor-not-allowed px-2 py-1 text-[10px] font-bold text-sky-100 cursor-pointer"
                      >
                        💺 Z tyłu auta
                      </button>
                      <button
                        type="button"
                        disabled={!canPlaceInCar || cap.location === 'trunk'}
                        onClick={() => handleMove(cap, 'trunk')}
                        className="min-h-[32px] rounded-xl border border-amber-500/60 bg-amber-950/75 hover:bg-amber-900 disabled:opacity-40 disabled:cursor-not-allowed px-2 py-1 text-[10px] font-bold text-amber-100 cursor-pointer"
                      >
                        🧳 W bagażniku
                      </button>
                      <button
                        type="button"
                        disabled={!canPlaceInHome || cap.location === 'home'}
                        onClick={() => handleMove(cap, 'home')}
                        title={
                          canPlaceInHome
                            ? `Umieść w: ${homeLabel}`
                            : 'Wejdź do domu lub zaparkuj pod swoim domem'
                        }
                        className="min-h-[32px] rounded-xl border border-emerald-500/60 bg-emerald-950/75 hover:bg-emerald-900 disabled:opacity-40 disabled:cursor-not-allowed px-2 py-1 text-[10px] font-bold text-emerald-100 cursor-pointer inline-flex items-center justify-center gap-1"
                      >
                        <Home className="w-3 h-3 shrink-0" />
                        <span>W swoim domu</span>
                      </button>
                      <button
                        type="button"
                        disabled={cap.location === 'escorting'}
                        onClick={() => handleMove(cap, 'escorting')}
                        className="min-h-[32px] rounded-xl border border-slate-600 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed px-2 py-1 text-[10px] font-bold text-slate-100 cursor-pointer inline-flex items-center justify-center gap-1"
                      >
                        <UserCheck className="w-3 h-3 shrink-0" />
                        <span>Prowadź przy sobie</span>
                      </button>
                    </div>
                  </div>

                  {/* 3. Extortion */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      disabled={cap.cashTaken}
                      onClick={() => handleExtort(cap, 'take_cash')}
                      className="min-h-[30px] rounded-lg border border-amber-500/50 bg-amber-950/70 hover:bg-amber-900 disabled:opacity-40 px-2 py-1 text-[10px] font-bold text-amber-100 cursor-pointer"
                    >
                      💵 Zabierz gotówkę
                    </button>
                    <button
                      type="button"
                      disabled={cap.phoneStolen}
                      onClick={() => handleExtort(cap, 'steal_phone')}
                      className="min-h-[30px] rounded-lg border border-slate-600 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 px-2 py-1 text-[10px] font-bold text-slate-100 cursor-pointer"
                    >
                      📱 Zabierz telefon
                    </button>
                    <button
                      type="button"
                      disabled={cap.bankBalancePln < 100}
                      onClick={() => handleExtort(cap, 'demand_blik')}
                      className="min-h-[30px] rounded-lg border border-sky-500/55 bg-sky-950/70 hover:bg-sky-900 disabled:opacity-40 px-2 py-1 text-[10px] font-bold text-sky-100 cursor-pointer"
                    >
                      💳 Wymuś BLIK
                    </button>
                    <button
                      type="button"
                      disabled={cap.onlineLoanTaken}
                      onClick={() => handleExtort(cap, 'online_loan_blik')}
                      className="min-h-[30px] rounded-lg border border-cyan-500/55 bg-cyan-950/70 hover:bg-cyan-900 disabled:opacity-40 px-2 py-1 text-[10px] font-bold text-cyan-100 cursor-pointer"
                    >
                      📱💸 Pożyczka online
                    </button>
                  </div>

                  {/* 4. Release or Eliminate */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1 border-t border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => handleFinish(cap, 'release')}
                      className="min-h-[30px] rounded-lg border border-emerald-500/60 bg-emerald-950/80 hover:bg-emerald-900 px-2 py-1 text-[10px] font-bold text-emerald-100 cursor-pointer inline-flex items-center justify-center gap-1"
                    >
                      <Unlock className="w-3 h-3 shrink-0" />
                      <span>Rozwiąż i wypuść</span>
                    </button>
                    <button
                      type="button"
                      disabled={!hasRealGun}
                      onClick={() => handleFinish(cap, 'kill_firearm')}
                      className="min-h-[30px] rounded-lg border border-red-500/70 bg-red-900/85 hover:bg-red-800 disabled:opacity-40 px-2 py-1 text-[10px] font-black text-white cursor-pointer inline-flex items-center justify-center gap-1"
                    >
                      <Skull className="w-3 h-3 shrink-0" />
                      <span>🔫 Zastrzel</span>
                    </button>
                    <button
                      type="button"
                      disabled={!hasKnife}
                      onClick={() => handleFinish(cap, 'kill_knife')}
                      className="min-h-[30px] rounded-lg border border-rose-500/70 bg-rose-900/85 hover:bg-rose-800 disabled:opacity-40 px-2 py-1 text-[10px] font-black text-white cursor-pointer"
                    >
                      🔪 Zadźgaj
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFinish(cap, 'kill_beating')}
                      className="min-h-[30px] rounded-lg border border-orange-500/70 bg-orange-900/85 hover:bg-orange-800 px-2 py-1 text-[10px] font-black text-white cursor-pointer"
                    >
                      🥊 Pobij
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
