import React, { useEffect, useState } from 'react';
import {
  CarFront,
  Music,
  Radio,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import {
  AudioChannelId,
  AudioVolumeSettings,
  getAudioVolumeSettings,
  resetAudioVolumeSettings,
  setAudioChannelVolume,
  setPsychedelicFilterIntensity,
  setPsychedelicFiltersEnabled,
  subscribeAudioVolumeSettings,
  toggleAudioChannelMute,
} from '../game/audioSettings';
import {
  getPsychoactiveAudioState,
  subscribePsychoactiveAudioState,
  triggerPsychedelicAudioPreview,
  type PsychoactiveAudioStateSnapshot,
} from '../game/psychoactiveAudio';

export interface AudioChannelMeta {
  id: AudioChannelId;
  label: string;
  hint: string;
  accentClass: string;
  icon: React.FC<{ className?: string }>;
}

export const AUDIO_CHANNEL_ROWS: AudioChannelMeta[] = [
  {
    id: 'master',
    label: 'Ogólna (Master)',
    hint: 'Wszystkie dźwięki w grze',
    accentClass: 'accent-sky-400',
    icon: Volume2,
  },
  {
    id: 'ambient',
    label: 'Otoczenie i natura',
    hint: 'Ruch uliczny, wiatr, fale, ptaki, szum opon',
    accentClass: 'accent-emerald-400',
    icon: Trees,
  },
  {
    id: 'engine',
    label: 'Silnik i wydech',
    hint: 'Praca silnika, rozrusznik, turbo, wydech',
    accentClass: 'accent-orange-400',
    icon: CarFront,
  },
  {
    id: 'sfx',
    label: 'Efekty (SFX)',
    hint: 'Kroki, drzwi, klakson, alkomat, UI',
    accentClass: 'accent-violet-400',
    icon: Waves,
  },
  {
    id: 'radio',
    label: 'Radio samochodowe',
    hint: 'Stacje FM w aucie',
    accentClass: 'accent-cyan-400',
    icon: Radio,
  },
  {
    id: 'music',
    label: 'Muzyka w tle',
    hint: 'Ścieżka tła i radio w telefonie',
    accentClass: 'accent-pink-400',
    icon: Music,
  },
  {
    id: 'psychedelic',
    label: 'Efekty psychodeliczne',
    hint: 'Tła dźwiękowe wizji: góry, las, morze, wymiary',
    accentClass: 'accent-fuchsia-400',
    icon: Sparkles,
  },
];

interface AudioMixerPanelProps {
  variant?: 'hud' | 'theme';
  compact?: boolean;
  channels?: AudioChannelId[];
  title?: string;
  onClose?: () => void;
  onAfterInteract?: () => void;
}

function getChannelPct(s: AudioVolumeSettings, id: AudioChannelId): number {
  switch (id) {
    case 'master':
      return s.masterPct;
    case 'ambient':
      return s.ambientPct;
    case 'engine':
      return s.enginePct;
    case 'sfx':
      return s.sfxPct;
    case 'music':
      return s.musicPct;
    case 'radio':
      return s.radioPct;
    case 'psychedelic':
      return s.psychedelicPct;
  }
}

function isChannelMuted(s: AudioVolumeSettings, id: AudioChannelId): boolean {
  switch (id) {
    case 'master':
      return s.masterMuted;
    case 'ambient':
      return s.ambientMuted;
    case 'engine':
      return s.engineMuted;
    case 'sfx':
      return s.sfxMuted;
    case 'music':
      return s.musicMuted;
    case 'radio':
      return s.radioMuted;
    case 'psychedelic':
      return s.psychedelicMuted;
  }
}

export const AudioMixerPanel: React.FC<AudioMixerPanelProps> = ({
  variant = 'hud',
  compact = false,
  channels,
  title = 'Mikser głośności',
  onClose,
  onAfterInteract,
}) => {
  const [settings, setSettings] = useState<AudioVolumeSettings>(() => getAudioVolumeSettings());
  const [psyAudio, setPsyAudio] = useState<PsychoactiveAudioStateSnapshot>(() =>
    getPsychoactiveAudioState()
  );

  useEffect(() => {
    setSettings(getAudioVolumeSettings());
    const unsubVol = subscribeAudioVolumeSettings((next) => setSettings(next));
    setPsyAudio(getPsychoactiveAudioState());
    const unsubPsy = subscribePsychoactiveAudioState((next) => setPsyAudio(next));
    return () => {
      unsubVol();
      unsubPsy();
    };
  }, []);

  const visibleRows = channels
    ? AUDIO_CHANNEL_ROWS.filter((row) => channels.includes(row.id))
    : AUDIO_CHANNEL_ROWS;

  const isHud = variant === 'hud';

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      <div
        className={`flex items-center justify-between gap-2 pb-1.5 border-b ${
          isHud ? 'border-[#273646]' : 'border-[#E2E8F0] dark:border-slate-800'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <SlidersHorizontal
            className={`w-3.5 h-3.5 shrink-0 ${
              isHud ? 'text-sky-400' : 'text-sky-600 dark:text-sky-400'
            }`}
          />
          <span
            className={`text-[11px] font-extrabold truncate ${
              isHud ? 'text-white' : 'text-[#0F172A] dark:text-white'
            }`}
          >
            {title}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              resetAudioVolumeSettings();
              onAfterInteract?.();
            }}
            title="Przywróć domyślną głośność"
            className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer transition-colors ${
              isHud
                ? 'bg-[#1f2d3c] text-slate-300 hover:bg-[#2a3b4e] hover:text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>Domyślne</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Zamknij mikser głośności"
              className={`rounded-md p-1 cursor-pointer transition-colors ${
                isHud
                  ? 'text-slate-400 hover:bg-[#233242] hover:text-white'
                  : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
        {visibleRows.map((row) => {
          const Icon = row.icon;
          const pct = getChannelPct(settings, row.id);
          const selfMuted = isChannelMuted(settings, row.id);
          const masterBlocked = row.id !== 'master' && settings.masterMuted;
          const effectiveZero = selfMuted || masterBlocked || pct === 0;

          return (
            <div key={row.id} className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      toggleAudioChannelMute(row.id);
                      onAfterInteract?.();
                    }}
                    title={selfMuted ? `Odcisz: ${row.label}` : `Wycisz: ${row.label}`}
                    aria-label={selfMuted ? `Odcisz ${row.label}` : `Wycisz ${row.label}`}
                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      effectiveZero
                        ? isHud
                          ? 'bg-rose-950/70 text-rose-400 hover:bg-rose-900/80'
                          : 'bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400'
                        : isHud
                          ? 'bg-[#1e2c3b] text-slate-200 hover:bg-[#293b4f]'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {effectiveZero ? (
                      <VolumeX className="w-3 h-3" />
                    ) : (
                      <Icon className="w-3 h-3" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <div
                      className={`text-[11px] font-bold leading-tight truncate ${
                        effectiveZero
                          ? isHud
                            ? 'text-slate-400 line-through'
                            : 'text-slate-400 line-through'
                          : isHud
                            ? 'text-slate-100'
                            : 'text-[#0F172A] dark:text-slate-100'
                      }`}
                    >
                      {row.label}
                    </div>
                    {!compact && (
                      <div
                        className={`text-[9.5px] leading-tight truncate ${
                          isHud ? 'text-slate-400' : 'text-[#475569] dark:text-slate-400'
                        }`}
                      >
                        {row.hint}
                      </div>
                    )}
                  </div>
                </div>

                <span
                  className={`font-mono text-[10.5px] font-bold tabular-nums shrink-0 ${
                    effectiveZero
                      ? 'text-rose-400'
                      : isHud
                        ? 'text-sky-300'
                        : 'text-sky-600 dark:text-sky-400'
                  }`}
                >
                  {selfMuted ? 'WYC.' : `${pct}%`}
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={pct}
                aria-label={`Głośność: ${row.label}`}
                onChange={(e) => {
                  setAudioChannelVolume(row.id, Number(e.target.value));
                  onAfterInteract?.();
                }}
                className={`w-full h-1.5 rounded-full cursor-pointer ${row.accentClass}`}
              />
            </div>
          );
        })}
      </div>

      {(!channels || channels.includes('psychedelic')) && (
        <div
          className={`mt-2 rounded-lg border px-2.5 py-2 space-y-1.5 ${
            psyAudio.profile.active
              ? isHud
                ? 'border-fuchsia-400/50 bg-fuchsia-950/35'
                : 'border-fuchsia-300 dark:border-fuchsia-500/50 bg-fuchsia-50/80 dark:bg-fuchsia-950/35'
              : isHud
                ? 'border-[#273646] bg-[#16222f]/80'
                : 'border-[#E2E8F0] dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles
                className="w-3 h-3 shrink-0"
                style={{ color: psyAudio.profile.active ? psyAudio.profile.accentHex : '#e879f9' }}
              />
              <span
                className={`text-[10.5px] font-extrabold truncate ${
                  isHud ? 'text-slate-100' : 'text-[#0F172A] dark:text-slate-100'
                }`}
              >
                Filtry audio substancji
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  triggerPsychedelicAudioPreview();
                  onAfterInteract?.();
                }}
                title="Odsłuchaj krótki podgląd filtrów i tła psychodelicznego"
                className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-bold cursor-pointer transition-colors ${
                  psyAudio.previewActive
                    ? 'bg-fuchsia-500 text-white'
                    : isHud
                      ? 'bg-[#213142] text-fuchsia-200 hover:bg-[#2c4057]'
                      : 'bg-fuchsia-100 dark:bg-fuchsia-950/70 text-fuchsia-700 dark:text-fuchsia-200 hover:bg-fuchsia-200'
                }`}
              >
                {psyAudio.previewActive ? 'Gra...' : 'Testuj'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPsychedelicFiltersEnabled(!settings.psychedelicFiltersEnabled);
                  onAfterInteract?.();
                }}
                aria-pressed={settings.psychedelicFiltersEnabled}
                className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold cursor-pointer transition-colors ${
                  settings.psychedelicFiltersEnabled
                    ? 'bg-fuchsia-500 text-white hover:bg-fuchsia-400'
                    : isHud
                      ? 'bg-[#1f2d3c] text-slate-400 hover:text-slate-200'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {settings.psychedelicFiltersEnabled ? 'Wł.' : 'Wył.'}
              </button>
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="flex items-center justify-between text-[9.5px]">
              <span className={isHud ? 'text-slate-300' : 'text-[#475569] dark:text-slate-300'}>
                Intensywność filtrów (LP / Phaser / Echo)
              </span>
              <span className="font-mono font-bold tabular-nums text-fuchsia-400">
                {settings.psychedelicFiltersEnabled
                  ? `${settings.psychedelicFilterIntensityPct}%`
                  : 'WYŁ.'}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={settings.psychedelicFilterIntensityPct}
              aria-label="Intensywność filtrów audio substancji"
              onChange={(e) => {
                setPsychedelicFilterIntensity(Number(e.target.value));
                onAfterInteract?.();
              }}
              className="w-full h-1.5 rounded-full cursor-pointer accent-fuchsia-400"
            />
          </div>

          <div className="pt-0.5">
            {psyAudio.profile.active ? (
              <div className="space-y-0.5">
                <div className="flex items-center justify-between gap-2 text-[9.5px]">
                  <span
                    className="font-bold truncate"
                    style={{ color: psyAudio.profile.accentHex }}
                  >
                    {psyAudio.profile.activeLabelPL}
                  </span>
                  <span
                    className={`shrink-0 font-mono text-[9px] ${
                      isHud ? 'text-slate-300' : 'text-slate-500 dark:text-slate-300'
                    }`}
                  >
                    {Math.round(psyAudio.profile.strength * 100)}%
                  </span>
                </div>
                <div
                  className={`text-[9px] leading-tight truncate ${
                    isHud ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {psyAudio.profile.soundSignatureLabelPL && (
                    <span
                      className={`font-semibold ${
                        isHud ? 'text-fuchsia-300' : 'text-fuchsia-700 dark:text-fuchsia-300'
                      }`}
                    >
                      Brzmienie: {psyAudio.profile.soundSignatureLabelPL} •{' '}
                    </span>
                  )}
                  {psyAudio.profile.activeFilterSummaryPL}
                </div>
              </div>
            ) : (
              <div
                className={`text-[9px] leading-tight ${
                  isHud ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Brak aktywnej fazy — filtry włączą się automatycznie podczas działania substancji.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
