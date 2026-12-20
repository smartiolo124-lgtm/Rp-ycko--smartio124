import React, { useEffect, useRef, useState } from 'react';
import {
  CloudRain,
  CloudSnow,
  Instagram,
  Plus,
  Radio,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { getAudioChannelGain, subscribeAudioVolumeSettings } from '../../game/audioSettings';
import { formatDatePL, formatPLN, getExactAge } from '../../game/catalog';
import { getSessionVideoUrl, queueInstagramShare } from '../../game/phoneCameraBridge';
import { SaveGame } from '../../game/types';
import { GsmShopPanel } from './GsmShopPanel';

// --- 1. SMARTPHONE STORE & GSM SERVICE APP ---
export const PhoneStoreApp: React.FC<{
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  initialTab?: 'shop' | 'service';
}> = ({ save, onUpdateSave, initialTab = 'shop' }) => {
  return (
    <GsmShopPanel
      save={save}
      onUpdateSave={onUpdateSave}
      variant="phone"
      initialTab={initialTab}
    />
  );
};

// --- 2. WEATHER APP (synced with in-game calendar) ---
export const PhoneWeatherApp: React.FC<{ save: SaveGame }> = ({ save }) => {
  const month = Number(save.currentDate.split('-')[1]) || 9;
  const day = Number(save.currentDate.split('-')[2]) || 1;
  const seed = (month * 31 + day) % 7;

  const isWinter = month === 12 || month <= 2;
  const isSpring = month >= 3 && month <= 5;
  const isSummer = month >= 6 && month <= 8;

  const temp = isWinter
    ? -4 + seed
    : isSpring
      ? 11 + seed
      : isSummer
        ? 23 + seed
        : 9 + seed;

  const condition = isWinter
    ? seed % 2 === 0
      ? 'Lekki śnieg i mróz'
      : 'Pochmurno, zimowo'
    : isSummer
      ? seed % 3 === 0
        ? 'Przelotna burza letnia'
        : 'Słonecznie i ciepło'
      : seed % 2 === 0
        ? 'Przelotny deszcz i wiatr'
        : 'Częściowe zachmurzenie';

  return (
    <div className="h-full bg-gradient-to-b from-slate-900 to-slate-800 text-white p-5 flex flex-col justify-between">
      <div className="space-y-1">
        <p className="text-xs text-slate-300">Polska · {formatDatePL(save.currentDate)}</p>
        <p className="font-display text-xl font-semibold">Pogoda lokalna</p>
      </div>

      <div className="text-center space-y-2 py-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
          {isWinter ? (
            <CloudSnow className="w-8 h-8 text-sky-300" />
          ) : isSummer ? (
            <Sun className="w-8 h-8 text-amber-300" />
          ) : seed % 2 === 0 ? (
            <CloudRain className="w-8 h-8 text-sky-300" />
          ) : (
            <Wind className="w-8 h-8 text-slate-200" />
          )}
        </div>
        <p className="font-mono text-5xl font-bold tabular-nums">{temp}°C</p>
        <p className="text-sm text-slate-200">{condition}</p>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/10 p-3 text-center text-xs">
        <div>
          <p className="text-slate-400 text-[10px]">Odczuwalna</p>
          <p className="font-mono font-semibold">{temp - 2}°C</p>
        </div>
        <div>
          <p className="text-slate-400 text-[10px]">Wiatr</p>
          <p className="font-mono font-semibold">{10 + seed * 3} km/h</p>
        </div>
        <div>
          <p className="text-slate-400 text-[10px]">Pora roku</p>
          <p className="font-semibold">{isWinter ? 'Zima' : isSpring ? 'Wiosna' : isSummer ? 'Lato' : 'Jesień'}</p>
        </div>
      </div>
    </div>
  );
};

// --- 3. CALCULATOR APP ---
export const PhoneCalculatorApp: React.FC = () => {
  const [display, setDisplay] = useState('0');
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [fresh, setFresh] = useState(true);

  const pressDigit = (d: string) => {
    if (fresh) {
      setDisplay(d === '.' ? '0.' : d);
      setFresh(false);
    } else {
      if (d === '.' && display.includes('.')) return;
      setDisplay((v) => (v === '0' && d !== '.' ? d : v + d).slice(0, 12));
    }
  };

  const compute = (a: number, b: number, operator: string) => {
    if (operator === '+') return a + b;
    if (operator === '-') return a - b;
    if (operator === '*') return a * b;
    if (operator === '/') return b === 0 ? 0 : a / b;
    return b;
  };

  const pressOp = (nextOp: string) => {
    const val = parseFloat(display) || 0;
    if (acc === null) {
      setAcc(val);
    } else if (op && !fresh) {
      const res = compute(acc, val, op);
      setAcc(res);
      setDisplay(String(Number(res.toFixed(4))));
    }
    setOp(nextOp);
    setFresh(true);
  };

  const pressEq = () => {
    if (acc === null || !op) return;
    const val = parseFloat(display) || 0;
    const res = compute(acc, val, op);
    setDisplay(String(Number(res.toFixed(4))));
    setAcc(null);
    setOp(null);
    setFresh(true);
  };

  const clear = () => {
    setDisplay('0');
    setAcc(null);
    setOp(null);
    setFresh(true);
  };

  return (
    <div className="h-full bg-slate-950 text-white p-4 flex flex-col justify-between">
      <div className="pt-8 pb-4 text-right space-y-1">
        <p className="text-xs font-mono text-slate-400 h-4">{acc !== null && op ? `${acc} ${op}` : ''}</p>
        <p className="font-mono text-4xl font-semibold tabular-nums truncate">{display}</p>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {[
          { l: 'C', fn: clear, cls: 'bg-slate-700 text-white' },
          { l: '+/-', fn: () => setDisplay((v) => String(-(parseFloat(v) || 0))), cls: 'bg-slate-700' },
          { l: '%', fn: () => setDisplay((v) => String((parseFloat(v) || 0) / 100)), cls: 'bg-slate-700' },
          { l: '÷', fn: () => pressOp('/'), cls: 'bg-amber-600' },
          { l: '7', fn: () => pressDigit('7'), cls: 'bg-slate-800' },
          { l: '8', fn: () => pressDigit('8'), cls: 'bg-slate-800' },
          { l: '9', fn: () => pressDigit('9'), cls: 'bg-slate-800' },
          { l: '×', fn: () => pressOp('*'), cls: 'bg-amber-600' },
          { l: '4', fn: () => pressDigit('4'), cls: 'bg-slate-800' },
          { l: '5', fn: () => pressDigit('5'), cls: 'bg-slate-800' },
          { l: '6', fn: () => pressDigit('6'), cls: 'bg-slate-800' },
          { l: '-', fn: () => pressOp('-'), cls: 'bg-amber-600' },
          { l: '1', fn: () => pressDigit('1'), cls: 'bg-slate-800' },
          { l: '2', fn: () => pressDigit('2'), cls: 'bg-slate-800' },
          { l: '3', fn: () => pressDigit('3'), cls: 'bg-slate-800' },
          { l: '+', fn: () => pressOp('+'), cls: 'bg-amber-600' },
          { l: '0', fn: () => pressDigit('0'), cls: 'col-span-2 bg-slate-800' },
          { l: '.', fn: () => pressDigit('.'), cls: 'bg-slate-800' },
          { l: '=', fn: pressEq, cls: 'bg-emerald-600' },
        ].map((b) => (
          <button
            key={b.l}
            type="button"
            onClick={b.fn}
            className={`rounded-xl py-3.5 font-mono text-base font-semibold hover:opacity-85 cursor-pointer ${b.cls}`}
          >
            {b.l}
          </button>
        ))}
      </div>
    </div>
  );
};

// --- 4. RADIO / MUSIC APP (procedural Web Audio ambient chords) ---
const RADIO_STATIONS = [
  { id: 'lofi', name: 'Lo-Fi Nauka & Chill', freq: [220, 261.63, 329.63], desc: 'Spokojne akordy do nauki i planowania budżetu' },
  { id: 'jazz', name: 'Warszawa Jazz FM', freq: [196, 246.94, 293.66], desc: 'Wieczorny klimat finansowej stolicy' },
  { id: 'synth', name: 'Nocna Trasa Synth', freq: [146.83, 220, 293.66], desc: 'Puls elektroniki do nocnej przejażdżki autem' },
];

export const PhoneRadioApp: React.FC = () => {
  const [activeStation, setActiveStation] = useState<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const oscsRef = useRef<OscillatorNode[]>([]);

  const stopAudio = () => {
    oscsRef.current.forEach((o) => {
      try {
        o.stop();
        o.disconnect();
      } catch {
        // ignore
      }
    });
    oscsRef.current = [];
    masterGainRef.current = null;
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setActiveStation(null);
  };

  useEffect(() => {
    const unsub = subscribeAudioVolumeSettings(() => {
      if (masterGainRef.current && audioCtxRef.current) {
        try {
          masterGainRef.current.gain.setTargetAtTime(
            0.04 * getAudioChannelGain('music'),
            audioCtxRef.current.currentTime,
            0.03
          );
        } catch {
          // ignore
        }
      }
    });
    return () => {
      unsub();
      stopAudio();
    };
  }, []);

  const playStation = (id: string, freqs: number[]) => {
    if (activeStation === id) {
      stopAudio();
      return;
    }
    stopAudio();
    try {
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = 0.04 * getAudioChannelGain('music');
      master.connect(ctx.destination);
      masterGainRef.current = master;

      const oscs = freqs.map((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        osc.connect(master);
        osc.start();
        return osc;
      });
      audioCtxRef.current = ctx;
      oscsRef.current = oscs;
      setActiveStation(id);
    } catch {
      setActiveStation(id);
    }
  };

  return (
    <div className="h-full bg-slate-950 text-white p-4 space-y-4 overflow-y-auto">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-display text-base font-semibold">Muzyka i Radio</p>
          <p className="text-[11px] text-slate-400">Ambientowy syntezator tła</p>
        </div>
        {activeStation ? (
          <button type="button" onClick={stopAudio} className="rounded-lg bg-red-600 p-2 cursor-pointer" title="Wyłącz">
            <VolumeX className="w-4 h-4" />
          </button>
        ) : (
          <Radio className="w-5 h-5 text-slate-400" />
        )}
      </div>

      <div className="space-y-2.5">
        {RADIO_STATIONS.map((st) => {
          const playing = activeStation === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => playStation(st.id, st.freq)}
              className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                playing ? 'border-emerald-500 bg-emerald-950/60' : 'border-slate-800 bg-slate-900 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">{st.name}</span>
                {playing && <Volume2 className="w-4 h-4 text-emerald-400" />}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">{st.desc}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// --- 5. NOTES APP ---
export const PhoneNotesApp: React.FC<{
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
}> = ({ save, onUpdateSave }) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const addNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;
    const note = {
      id: `note_${Date.now().toString(36)}`,
      title: title.trim() || 'Bez tytułu',
      content: content.trim(),
      updatedDate: save.currentDate,
    };
    onUpdateSave({
      ...save,
      phoneNotes: [note, ...(save.phoneNotes || [])].slice(0, 30),
    });
    setTitle('');
    setContent('');
  };

  const removeNote = (id: string) => {
    onUpdateSave({
      ...save,
      phoneNotes: (save.phoneNotes || []).filter((n) => n.id !== id),
    });
  };

  return (
    <div className="h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-3.5 space-y-3 overflow-y-auto">
      <p className="font-display text-sm font-semibold">Notatki</p>

      <form onSubmit={addNote} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Tytuł notatki..."
          className="w-full text-xs font-medium bg-transparent border-b border-slate-100 dark:border-slate-800 pb-1.5 focus:outline-none"
        />
        <textarea
          rows={2}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Zapisz cel, kwotę lub numer..."
          className="w-full text-xs bg-transparent focus:outline-none resize-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 dark:bg-slate-100 px-3 py-1.5 text-xs font-medium text-white dark:text-slate-900 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Zapisz notatkę
        </button>
      </form>

      <div className="space-y-2">
        {(save.phoneNotes || []).map((n) => (
          <div key={n.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold">{n.title}</p>
              <button type="button" onClick={() => removeNote(n.id)} className="text-slate-400 hover:text-red-500 cursor-pointer">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap">{n.content}</p>
            <p className="text-[10px] font-mono text-slate-400">{n.updatedDate}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- 6. GALLERY APP ---
export const PhoneGalleryApp: React.FC<{
  save: SaveGame;
  onUpdateSave?: (next: SaveGame) => void;
  onOpenInstagram?: () => void;
}> = ({ save, onUpdateSave, onOpenInstagram }) => {
  const photos = save.galleryPhotos || [];
  const totalSpotted = save.electronics?.spottedPhotosCount ?? 0;

  const handleDelete = (photoId: string) => {
    if (!onUpdateSave) return;
    onUpdateSave({
      ...save,
      galleryPhotos: (save.galleryPhotos || []).filter((p) => p.id !== photoId),
    });
  };

  return (
    <div className="h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-3.5 space-y-3 overflow-y-auto">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-display text-sm font-semibold">Galeria ({photos.length})</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Zdjęcia i filmy z aplikacji Aparat, Garażu 3D i Salonów.
          </p>
        </div>
        {totalSpotted > 0 && (
          <span className="shrink-0 rounded-md bg-amber-500/15 border border-amber-500/35 px-1.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
            {totalSpotted} ujęć
          </span>
        )}
      </div>

      {photos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
          Brak zapisanych zdjęć i filmów. Otwórz aplikację Aparat w telefonie, aby zrobić zdjęcie lub nagrać jazdę i wysłać na Instagram.
        </div>
      ) : (
        <div className="space-y-3">
          {photos.map((p) => {
            const videoUrl =
              p.mediaType === 'video' ? getSessionVideoUrl(p.id, p.videoDataUrl) : undefined;
            return (
              <div
                key={p.id}
                className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <div className="relative bg-black">
                  {videoUrl ? (
                    <video
                      src={videoUrl}
                      poster={p.dataUrl}
                      controls
                      playsInline
                      className="w-full h-36 object-contain bg-black"
                    />
                  ) : (
                    <img src={p.dataUrl} alt={p.title} className="w-full h-36 object-cover" />
                  )}
                  <div className="absolute top-1.5 left-1.5 flex items-center gap-1 flex-wrap pointer-events-none">
                    {p.mediaType === 'video' && (
                      <span className="rounded bg-rose-600/95 px-1.5 py-0.5 text-[9px] font-black text-white shadow">
                        FILM {p.durationSec ? `${p.durationSec}s` : ''}
                      </span>
                    )}
                    {typeof p.speedKmh === 'number' && p.speedKmh > 0 && (
                      <span className="rounded bg-slate-950/85 px-1.5 py-0.5 text-[9px] font-mono font-bold text-cyan-200 shadow">
                        {p.speedKmh} km/h
                      </span>
                    )}
                    {p.isSportsCar && (
                      <span className="rounded bg-rose-600/90 px-1.5 py-0.5 text-[9px] font-black text-white shadow">
                        SPORT
                      </span>
                    )}
                    {p.usedFlash && (
                      <span className="rounded bg-amber-400/95 px-1.5 py-0.5 text-[9px] font-black text-slate-950 shadow">
                        FLASH
                      </span>
                    )}
                    {typeof p.photoRating === 'number' && p.photoRating > 0 && (
                      <span className="rounded bg-slate-950/80 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                        {'★'.repeat(Math.min(5, Math.max(1, p.photoRating)))}
                      </span>
                    )}
                  </div>
                  {onUpdateSave && (
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="absolute top-1.5 right-1.5 rounded bg-slate-950/75 hover:bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold text-white cursor-pointer transition"
                      title="Usuń plik"
                    >
                      Usuń
                    </button>
                  )}
                </div>
                <div className="p-2.5 space-y-1.5 text-[11px]">
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-semibold truncate">{p.title}</span>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0">{p.date}</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-slate-500 dark:text-slate-400 gap-2">
                    <span className="truncate">
                      {p.carAngleLabel || p.cameraModel || p.scenery}
                    </span>
                    {(p.spotterRewardPln ?? 0) > 0 && (
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                        +{p.spotterRewardPln} zł
                      </span>
                    )}
                  </div>
                  {onOpenInstagram && (
                    <button
                      type="button"
                      onClick={() => {
                        queueInstagramShare(p);
                        onOpenInstagram();
                      }}
                      className="w-full rounded-lg bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white py-1.5 text-[10px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-110 transition"
                    >
                      <Instagram className="w-3 h-3" />
                      Wyślij na Instagram
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// --- 7. SOCIAL / NEWS FEED APP ---
export const PhoneNewsApp: React.FC<{ save: SaveGame }> = ({ save }) => {
  const age = getExactAge(save.birthDate, save.currentDate).years;
  const spy = save.market.find((m) => m.symbol === 'SPY');
  const usableCars = (save.ownedCars || []).filter((c) => !c.confiscatedByPolice);
  const playerNews = Array.isArray(save.newsArticles) ? save.newsArticles : [];

  const items = [
    {
      source: 'Puls Finansów PL',
      title: `ETF S&P 500 na poziomie ${spy ? formatPLN(spy.currentPrice) : '2 150 zł'} — stabilny popyt na giełdzie`,
      body: 'Analitycy wskazują na stabilny trend na szerokim rynku akcji i obligacji skarbowych dla inwestorów długoterminowych.',
    },
    {
      source: 'AutoMoto Polska',
      title: 'Ceny aut używanych na OLX stabilizują się — warto negocjować ze sprzedawcami',
      body: 'Kupujący, którzy zadają konkretne pytania o historię serwisową, uzyskują średnio 7–12% rabatu.',
    },
    ...(usableCars.length > 0
      ? [
          {
            source: 'Twoje Social Media',
            title: `${save.playerName} pochwalił(a) się autem: ${usableCars[0].config.brand} ${usableCars[0].config.modelName}!`,
            body: 'Znajomi zostawili 48 polubień i pytają, kiedy przejażdżka po mieście.',
          },
        ]
      : []),
    {
      source: 'Poradnik Młodego Inwestora',
      title: age < 18 ? 'Jak przygotować budżet przed 18. urodzinami?' : 'Scoring BIK a kredyt na pierwsze auto',
      body:
        age < 18
          ? 'Regularne oszczędzanie na koncie 4,5% i budowanie zaufania u rodziców daje świetny start w dorosłość.'
          : `Indeks S&P 500 wyceniany na ${spy ? formatPLN(spy.currentPrice) : '540 zł'}. Terminowa spłata rat szybko podnosi scoring BIK.`,
    },
  ];

  return (
    <div className="h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-3.5 space-y-3 overflow-y-auto">
      <div className="flex items-center justify-between">
        <p className="font-display text-sm font-semibold">Newsy i Social</p>
        {playerNews.length > 0 && (
          <span className="rounded-full bg-red-600 px-2 py-0.5 text-[9px] font-extrabold text-white uppercase tracking-wide">
            PILNE ({playerNews.length})
          </span>
        )}
      </div>

      {/* Breaking Police / Media Articles about the Player (always at the very top!) */}
      {playerNews.length > 0 && (
        <div className="space-y-2.5">
          {playerNews.map((art) => (
            <article
              key={art.id}
              className="rounded-xl border-2 border-red-500/70 bg-gradient-to-b from-red-50 to-white dark:from-red-950/50 dark:to-slate-900 p-3 space-y-1.5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-black text-white uppercase tracking-wider">
                  🚨 PILNE · {art.source}
                </span>
                <span className="font-mono text-[9px] text-slate-500 dark:text-slate-400">
                  {art.date}
                </span>
              </div>
              <h4 className="text-xs font-extrabold leading-snug text-red-950 dark:text-red-100">
                {art.title}
              </h4>
              <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                {art.body}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-red-200/80 dark:border-red-900/60 text-[10px]">
                {typeof art.promile === 'number' && (
                  <span className="rounded bg-red-100 dark:bg-red-900/60 px-1.5 py-0.5 font-mono font-bold text-red-800 dark:text-red-200">
                    Alkomat: {art.promile.toFixed(2).replace('.', ',')}‰
                  </span>
                )}
                {art.carLabel && (
                  <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-semibold text-slate-700 dark:text-slate-200">
                    🚔 Zarekwirowano: {art.carLabel}
                  </span>
                )}
                <span className="text-rose-700 dark:text-rose-300 font-semibold">
                  📉 Reputacja obniżona (utrudnia dobrze płatny etat)
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="space-y-2.5">
        {items.map((it, idx) => (
          <article key={idx} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1">
            <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">{it.source}</p>
            <h4 className="text-xs font-semibold leading-snug">{it.title}</h4>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">{it.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
};
