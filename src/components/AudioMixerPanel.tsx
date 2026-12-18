import React, { useEffect, useState } from 'react';
import {
  CarFront,
  Music,
  Radio,
  RotateCcw,
  SlidersHorizontal,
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
  subscribeAudioVolumeSettings,
  toggleAudioChannelMute,
} from '../game/audioSettings';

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

  useEffect(() => {
    setSettings(getAudioVolumeSettings());
    return subscribeAudioVolumeSettings((next) => setSettings(next));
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
    </div>
  );
};
