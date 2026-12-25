import React from 'react';
import {
  BedDouble,
  Film,
  Flame,
  Handshake,
  Heart,
  Home,
  MessageSquareHeart,
  Moon,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { getExactAge } from '../../game/catalog';
import {
  canInviteHome,
  DATING_HOME_ACTION_SPECS,
  endHomeVisit,
  ensureDatingPortalState,
  getDatingProfileById,
  getEffectiveNpcPhotos,
  performHomeInteraction,
  type DatingHomeActionId,
} from '../../game/datingPortal';
import type { SaveGame } from '../../game/types';
import { DatingPhotoSurface } from './DatingAvatar';

interface DatingHomeVisitModalProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
}

const ACTION_ICONS: Record<DatingHomeActionId, React.FC<{ className?: string }>> = {
  hold_hands: Handshake,
  watch_tv: Film,
  sofa_talk: MessageSquareHeart,
  cook_eat: Utensils,
  hug_kiss: Heart,
  massage_romance: Sparkles,
  sleep_together: BedDouble,
  seductive_tease: Sparkles,
  intense_arousal_home: Flame,
  adult_intimacy: Flame,
};

export const DatingHomeVisitModal: React.FC<DatingHomeVisitModalProps> = ({
  save,
  onUpdateSave,
  onClose,
}) => {
  const dp = ensureDatingPortalState(save);
  const visit = dp.activeHomeVisit;
  if (!visit || !visit.active) return null;

  const profile = getDatingProfileById(visit.profileId, dp.extraSeed);
  const partnerPhotos = getEffectiveNpcPhotos(dp, profile);
  const homeInfo = canInviteHome(save);
  const playerAge = getExactAge(save.birthDate, save.currentDate).years;
  const bothAdults = playerAge >= 18 && (profile?.age ?? 18) >= 18;

  const handleAction = (actionId: DatingHomeActionId) => {
    const res = performHomeInteraction(save, actionId);
    onUpdateSave(res.nextState);
  };

  const handleEndVisit = () => {
    onUpdateSave(endHomeVisit(save));
    onClose();
  };

  const roomBg =
    visit.currentRoom === 'sypialnia'
      ? 'from-indigo-950 via-purple-950 to-slate-950'
      : visit.currentRoom === 'kuchnia'
        ? 'from-amber-950 via-stone-900 to-slate-950'
        : 'from-slate-900 via-rose-950/80 to-slate-950';

  const roomTitle =
    visit.currentRoom === 'sypialnia'
      ? 'Sypialnia'
      : visit.currentRoom === 'kuchnia'
        ? 'Kuchnia i jadalnia'
        : 'Salon z kanapą i TV';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2.5">
      <div className="w-full max-w-md max-h-[90vh] rounded-2xl bg-slate-900 text-slate-100 border border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {profile && (
              <div className="h-9 w-9 rounded-xl overflow-hidden border border-rose-400/50 shrink-0">
                <DatingPhotoSurface
                  url={partnerPhotos[0]?.url}
                  palette={profile.avatarPalette}
                  isMale={profile.gender === 'man'}
                  alt={profile.name}
                  className="w-full h-full"
                />
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-bold flex items-center gap-1.5 truncate">
                <Home className="w-4 h-4 text-rose-400 shrink-0" />
                Wizyta w domu: {profile?.name || 'Gość'}
              </h3>
              <p className="text-[11px] text-slate-400 truncate">{homeInfo.addressLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-lg border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
            title="Schowaj panel (wizyta trwa nadal)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs">
          {/* Animated 2D Scene Viewport */}
          <div
            key={visit.animationToken}
            className={`relative h-48 rounded-2xl bg-gradient-to-br ${roomBg} border border-white/10 overflow-hidden p-3 flex flex-col justify-between`}
          >
            <div className="flex items-center justify-between gap-2 relative z-10">
              <span className="rounded-md bg-black/45 backdrop-blur-xs px-2 py-0.5 text-[10px] font-semibold text-white">
                {roomTitle}
              </span>
              <span className="rounded-md bg-black/45 backdrop-blur-xs px-2 py-0.5 text-[10px] font-mono tabular-nums text-rose-200">
                Nastrój {visit.partnerMood}% · Zgoda i zaufanie {visit.consentWarmth}%
              </span>
            </div>

            {/* Animated SVG Room & Couple */}
            <svg viewBox="0 0 320 120" className="w-full h-28 mx-auto relative z-10" aria-hidden="true">
              {visit.currentRoom === 'salon' && (
                <>
                  {/* TV Glow */}
                  <rect x="112" y="8" width="96" height="10" rx="3" fill="#38bdf8" opacity="0.55" />
                  {/* Sofa */}
                  <rect x="65" y="64" width="190" height="38" rx="10" fill="#475569" />
                  <rect x="58" y="58" width="16" height="44" rx="6" fill="#334155" />
                  <rect x="246" y="58" width="16" height="44" rx="6" fill="#334155" />
                </>
              )}
              {visit.currentRoom === 'kuchnia' && (
                <>
                  {/* Kitchen counter & warm pan steam */}
                  <rect x="55" y="68" width="210" height="36" rx="6" fill="#78350f" opacity="0.85" />
                  <circle cx="160" cy="60" r="12" fill="#f59e0b" opacity="0.45" />
                  <path d="M154,48 Q150,36 158,28 M166,48 Q170,34 162,24" stroke="#fde68a" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7" />
                </>
              )}
              {visit.currentRoom === 'sypialnia' && (
                <>
                  {/* Bed & Lamp Glow */}
                  <circle cx="66" cy="34" r="18" fill="#fb7185" opacity="0.22" />
                  <rect x="62" y="60" width="196" height="44" rx="10" fill="#312e81" />
                  <rect x="74" y="54" width="46" height="16" rx="5" fill="#e2e8f0" opacity="0.85" />
                  <rect x="200" y="54" width="46" height="16" rx="5" fill="#e2e8f0" opacity="0.85" />
                </>
              )}

              {/* Player & Partner Characters Animated Closer Based on Warmth */}
              <g
                className="transition-transform duration-700"
                transform={`translate(${visit.consentWarmth >= 55 ? 12 : 0}, 0)`}
              >
                <circle cx="132" cy="48" r="11" fill="#f1c2a0" />
                <path d="M116,86 C117,64 147,64 148,86 Z" fill="#2563eb" />
              </g>
              <g
                className="transition-transform duration-700"
                transform={`translate(${visit.consentWarmth >= 55 ? -12 : 0}, 0)`}
              >
                <circle cx="188" cy="48" r="11" fill={profile?.avatarPalette.skin || '#f6d1b8'} />
                <path d="M172,86 C173,64 203,64 204,86 Z" fill={profile?.avatarPalette.outfit || '#e11d48'} />
              </g>

              {visit.lastReactionAccepted && (
                <g className="animate-bounce">
                  <path
                    d="M160,30 C160,24 151,24 151,30 C151,36 160,41 160,41 C160,41 169,36 169,30 C169,24 160,24 160,30 Z"
                    fill="#fb7185"
                  />
                </g>
              )}
            </svg>

            <p className="text-[11px] font-medium text-white/95 text-center relative z-10 truncate">
              {visit.currentActivityLabel}
            </p>
          </div>

          {/* Reaction Feedback Box */}
          <div
            className={`rounded-xl border px-3 py-2.5 text-xs leading-relaxed ${
              visit.lastReactionAccepted
                ? 'border-rose-500/40 bg-rose-950/35 text-rose-100'
                : 'border-amber-500/40 bg-amber-950/40 text-amber-100'
            }`}
          >
            {visit.lastReactionText}
          </div>

          {/* Home Interaction Buttons */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Wspólny czas w mieszkaniu
            </p>
            <div className="grid grid-cols-1 gap-2">
              {DATING_HOME_ACTION_SPECS.map((act) => {
                const Icon = ACTION_ICONS[act.id] || Moon;
                const disabledAdult = Boolean(act.requiresAdultConsent && !bothAdults);
                return (
                  <button
                    key={act.id}
                    type="button"
                    disabled={disabledAdult}
                    onClick={() => handleAction(act.id)}
                    className="w-full text-left rounded-xl border border-slate-800 bg-slate-950/70 hover:border-rose-500/60 hover:bg-slate-800/80 disabled:opacity-40 p-2.5 flex items-start gap-2.5 transition-colors cursor-pointer"
                  >
                    <div className="h-8 w-8 rounded-lg bg-rose-600/20 text-rose-400 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">{act.label}</span>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          +{act.durationMinutes} min
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">{act.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={handleEndVisit}
            className="flex-1 rounded-xl border border-slate-700 hover:bg-slate-800 py-2.5 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Odprowadź do drzwi (Zakończ wizytę)
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-500 py-2.5 text-xs font-bold text-white cursor-pointer"
          >
            Wróć do telefonu
          </button>
        </div>
      </div>
    </div>
  );
};
