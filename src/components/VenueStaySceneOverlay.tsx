import React, { useState } from 'react';

export interface VenueStaySceneData {
  kind: 'nightclub' | 'hotel';
  title: string;
  subtitle: string;
  costPaid: number;
  characterName: string;
  characterAvatarUrl?: string;
}

interface Props {
  scene: VenueStaySceneData;
  onClose: () => void;
}

export const VenueStaySceneOverlay: React.FC<Props> = ({ scene, onClose }) => {
  const [activeMoment, setActiveMoment] = useState<number>(0);

  const isClub = scene.kind === 'nightclub';

  const clubMoments = [
    {
      label: '🍾 Loża VIP & Zimne Ognie',
      caption:
        'Kelnerki wnoszą schłodzone butelki szampana z zimnymi ogniami prosto do Twojej loży VIP! Cały klub patrzy w Waszą stronę.',
      badge: 'PRESTIŻ VIP MAX',
    },
    {
      label: '💃 Środek Parkietu & Lasery',
      caption:
        'Wchodzisz w sam środek pulsującego parkietu! Bas dudni w klatce piersiowej, a zielono-fioletowe lasery przecinają dym nad tłumem.',
      badge: 'ENERGIA KLUBU 100%',
    },
    {
      label: '🎧 Konsola DJ-a & Pozdrowienia',
      caption:
        'DJ puszcza Twój ulubiony kawałek i pozdrawia Twoją ekipę przez mikrofon! Znajomi nagrywają relacje na telefonach.',
      badge: 'KRÓL NOCY',
    },
  ];

  const hotelMoments = [
    {
      label: '🛁 Jacuzzi na Tarasie z Panoramą Miasta',
      caption:
        'Zanurzasz się w gorącym jacuzzi z hydromasażem na najwyższym piętrze. Przez panoramiczną szybę widać światła całego nocnego miasta.',
      badge: 'RELAKS 7★',
    },
    {
      label: '🍽️ Room Service & Kolacja VIP',
      caption:
        'Prywatny kamerdyner podaje kolację przy świecach i schłodzone napoje na marmurowy stół w apartamencie.',
      badge: 'APARTAMENT PREZYDENCKI',
    },
    {
      label: '🛌 Łóżko King-Size & Jedwabna Pościel',
      caption:
        'Pełna regeneracja sił w wyciszonym apartamencie z widokiem na rozgwieżdżone niebo i wieżowce.',
      badge: 'ENERGIA 100% + PRESTIŻ',
    },
  ];

  const moments = isClub ? clubMoments : hotelMoments;
  const current = moments[activeMoment] ?? moments[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-4xl rounded-3xl border-2 overflow-hidden shadow-[0_25px_90px_rgba(0,0,0,0.95)] ${
          isClub
            ? 'border-fuchsia-500/60 bg-gradient-to-b from-fuchsia-950 via-zinc-950 to-black'
            : 'border-amber-400/60 bg-gradient-to-b from-amber-950/90 via-slate-950 to-black'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Górny pasek scenerii */}
        <div className="px-5 py-3.5 border-b border-white/15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">{isClub ? '🪩' : '🏨'}</span>
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full border ${
                    isClub
                      ? 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                  }`}
                >
                  {isClub ? 'NA ŻYWO W KLUBIE NOCNYM' : 'POBYT W APARTAMENCIE HOTELOWYM'}
                </span>
                <span className="text-xs font-bold text-zinc-400">
                  Opłacono: {scene.costPaid.toLocaleString('pl-PL')} zł
                </span>
              </div>
              <h3 className="text-base sm:text-xl font-black text-white mt-0.5">
                {scene.title}
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-black transition-all cursor-pointer"
          >
            ✕ Wróć na mapę miasta
          </button>
        </div>

        {/* Wizualna sceneria 2D z animowanym wnętrzem klubu albo apartamentu 7★ */}
        <div className="relative h-[340px] sm:h-[390px] w-full overflow-hidden select-none">
          {isClub ? (
            /* SCENERIA KLUBU NOCNEGO VIP */
            <div className="absolute inset-0 bg-gradient-to-b from-[#1a042b] via-[#0d0517] to-[#07030c]">
              {/* Wiązki laserów klubowych */}
              <div
                className="absolute -top-10 left-1/4 w-1.5 h-[460px] bg-gradient-to-b from-fuchsia-400 via-fuchsia-500/40 to-transparent rotate-[24deg] animate-pulse"
              />
              <div
                className="absolute -top-10 left-1/2 w-1.5 h-[460px] bg-gradient-to-b from-cyan-400 via-cyan-500/40 to-transparent -rotate-[18deg] animate-pulse"
              />
              <div
                className="absolute -top-10 right-1/4 w-1.5 h-[460px] bg-gradient-to-b from-emerald-400 via-emerald-500/40 to-transparent rotate-[-28deg] animate-pulse"
              />

              {/* Kula dyskotekowa i neony pod sufitem */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center">
                <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-zinc-400 via-white to-fuchsia-300 shadow-[0_0_40px_rgba(232,121,249,0.9)] flex items-center justify-center text-2xl animate-bounce">
                  🪩
                </div>
                <div className="mt-2 px-4 py-1 rounded-full bg-fuchsia-950/90 border border-fuchsia-400/60 text-[11px] font-black tracking-widest text-fuchsia-200 shadow-[0_0_20px_rgba(217,70,239,0.6)]">
                  ★ VIP CLUB EUPHORIA • DJ LIVE SET ★
                </div>
              </div>

              {/* Konsola DJ-a w tle */}
              <div className="absolute top-24 left-1/2 -translate-x-1/2 w-64 h-20 rounded-2xl bg-zinc-900/90 border-2 border-cyan-400/60 shadow-[0_0_30px_rgba(34,211,238,0.35)] flex flex-col items-center justify-center">
                <div className="text-xs font-black text-cyan-300 tracking-widest">
                  🎧 DJ BOOTH • BASS STAGE
                </div>
                <div className="flex items-end gap-1 mt-1.5 h-6">
                  {[65, 95, 50, 100, 75, 90, 60, 100, 80, 95, 55, 85].map((h, i) => (
                    <div
                      key={i}
                      className="w-2 rounded-t bg-gradient-to-t from-fuchsia-500 via-cyan-400 to-emerald-300 animate-pulse"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>

              {/* Szachownica świecącego parkietu */}
              <div className="absolute bottom-0 inset-x-0 h-44 bg-gradient-to-t from-fuchsia-950/80 via-indigo-950/60 to-transparent border-t border-fuchsia-500/40">
                <div className="grid grid-cols-8 h-full opacity-35">
                  {Array.from({ length: 24 }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`border border-white/10 ${
                        idx % 2 === 0 ? 'bg-fuchsia-500/30' : 'bg-cyan-500/25'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Tańczący ludzie i znajomi na parkiecie */}
              <div className="absolute bottom-14 left-8 sm:left-16 flex items-center gap-4">
                <div className="flex flex-col items-center animate-bounce">
                  <div className="text-3xl">💃</div>
                  <span className="text-[10px] font-bold text-fuchsia-200 bg-black/60 px-2 py-0.5 rounded-full">
                    Ola
                  </span>
                </div>
                <div className="flex flex-col items-center animate-pulse">
                  <div className="text-3xl">🕺</div>
                  <span className="text-[10px] font-bold text-cyan-200 bg-black/60 px-2 py-0.5 rounded-full">
                    Dawid „DJ”
                  </span>
                </div>
              </div>

              {/* Centralna Loża VIP z postacią gracza i szampanami */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center">
                <div className="mb-2 px-3 py-1 rounded-full bg-amber-400 text-zinc-950 text-[11px] font-black shadow-lg animate-bounce">
                  ✨ {current.badge} ✨
                </div>
                <div className="flex items-center gap-4 px-6 py-3 rounded-3xl bg-zinc-950/90 border-2 border-fuchsia-400 shadow-[0_0_35px_rgba(232,121,249,0.5)]">
                  <div className="text-3xl animate-pulse">🍾✨</div>
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 rounded-full border-2 border-amber-300 overflow-hidden bg-zinc-800 shadow-lg flex items-center justify-center">
                      {scene.characterAvatarUrl ? (
                        <img
                          src={scene.characterAvatarUrl}
                          alt={scene.characterName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-3xl">😎</span>
                      )}
                    </div>
                    <span className="text-xs font-black text-white mt-1">
                      {scene.characterName} (TY - LOŻA VIP)
                    </span>
                  </div>
                  <div className="text-3xl animate-pulse">🥂🎇</div>
                </div>
              </div>

              {/* Prawa strona loży */}
              <div className="absolute bottom-14 right-8 sm:right-16 flex items-center gap-4">
                <div className="flex flex-col items-center animate-bounce">
                  <div className="text-3xl">🥂</div>
                  <span className="text-[10px] font-bold text-amber-200 bg-black/60 px-2 py-0.5 rounded-full">
                    Wiktoria
                  </span>
                </div>
                <div className="flex flex-col items-center">
                  <div className="text-3xl">🕺</div>
                  <span className="text-[10px] font-bold text-emerald-200 bg-black/60 px-2 py-0.5 rounded-full">
                    Kapi
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* SCENERIA LUKSUSOWEGO APARTAMENTU HOTELOWEGO 7★ */
            <div className="absolute inset-0 bg-gradient-to-b from-[#061024] via-[#0c1930] to-[#1a1410]">
              {/* Panoramiczne okno z widokiem na nocną panoramę wieżowców i gwiazdy */}
              <div className="absolute top-4 inset-x-6 h-44 rounded-2xl border-2 border-amber-300/40 bg-gradient-to-b from-[#040917] via-[#0b1b3d] to-[#1d2847] overflow-hidden shadow-inner">
                {/* Księżyc i gwiazdy */}
                <div className="absolute top-4 right-10 text-3xl">🌙</div>
                <div className="absolute top-5 left-12 text-xs text-amber-200/80">✦ ✧ ★ ✦</div>
                <div className="absolute top-8 left-1/3 text-xs text-sky-200/80">✧ ★ ✦</div>

                {/* Sylwetki oświetlonych wieżowców za oknem */}
                <div className="absolute bottom-0 inset-x-0 flex items-end justify-around px-4 opacity-90">
                  {[95, 130, 80, 145, 110, 135, 90, 125, 100].map((h, i) => (
                    <div
                      key={i}
                      className="w-10 sm:w-14 bg-slate-900 border-t border-x border-amber-400/30 flex flex-wrap gap-1 p-1.5 justify-center"
                      style={{ height: `${h}px` }}
                    >
                      {Array.from({ length: 8 }).map((_, wIdx) => (
                        <div
                          key={wIdx}
                          className={`w-1.5 h-2 rounded-xs ${
                            (i + wIdx) % 2 === 0 ? 'bg-amber-300/80' : 'bg-sky-300/40'
                          }`}
                        />
                      ))}
                    </div>
                  ))}
                </div>

                <div className="absolute top-3 left-4 px-3 py-1 rounded-full bg-black/60 border border-amber-400/50 text-[10px] font-black text-amber-300 uppercase tracking-wider">
                  🌆 PANORAMA MIASTA Z 45. PIĘTRA • PENTHOUSE SUITE
                </div>
              </div>

              {/* Taras z podświetlanym Jacuzzi & Łóżkiem King-Size */}
              <div className="absolute bottom-6 inset-x-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                {/* Strefa Jacuzzi Infinity */}
                <div className="px-4 py-3 rounded-2xl bg-cyan-950/80 border-2 border-cyan-400/60 shadow-[0_0_25px_rgba(34,211,238,0.35)] flex items-center gap-3">
                  <span className="text-3xl animate-pulse">🛁🫧</span>
                  <div>
                    <div className="text-xs font-black text-cyan-200">
                      PRYWATNE JACUZZI & SPA
                    </div>
                    <div className="text-[10px] text-cyan-300/80">
                      Hydromasaż 38°C na tarasie widokowym
                    </div>
                  </div>
                </div>

                {/* Postać gracza w szlafroku / apartamencie VIP */}
                <div className="flex flex-col items-center">
                  <div className="mb-1.5 px-3 py-0.5 rounded-full bg-amber-400 text-zinc-950 text-[10px] font-black shadow">
                    ✨ {current.badge} ✨
                  </div>
                  <div className="flex items-center gap-3 px-5 py-2.5 rounded-3xl bg-zinc-950/90 border-2 border-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.4)]">
                    <span className="text-2xl">🥂</span>
                    <div className="w-14 h-14 rounded-full border-2 border-amber-300 overflow-hidden bg-zinc-800 flex items-center justify-center">
                      {scene.characterAvatarUrl ? (
                        <img
                          src={scene.characterAvatarUrl}
                          alt={scene.characterName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-2xl">👑</span>
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-black text-white">
                        {scene.characterName}
                      </div>
                      <div className="text-[10px] text-amber-300 font-bold">
                        Gość VIP • Apartament 7★
                      </div>
                    </div>
                  </div>
                </div>

                {/* Łóżko King-Size & Room Service */}
                <div className="px-4 py-3 rounded-2xl bg-amber-950/70 border-2 border-amber-400/50 flex items-center gap-3">
                  <span className="text-3xl">🛌🍾</span>
                  <div>
                    <div className="text-xs font-black text-amber-200">
                      KING-SIZE BED & ROOM SERVICE
                    </div>
                    <div className="text-[10px] text-amber-300/80">
                      Szampan, owoce i pełna regeneracja
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dolny panel interakcji w scenerii */}
        <div className="p-4 sm:p-5 bg-zinc-950 border-t border-white/15 space-y-4">
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                {current.label}
              </div>
              <p className="text-xs sm:text-sm text-zinc-200 mt-1">{current.caption}</p>
            </div>
            <span className="shrink-0 text-xs font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 rounded-xl">
              {scene.subtitle}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {moments.map((m, idx) => (
                <button
                  key={m.label}
                  onClick={() => setActiveMoment(idx)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer border ${
                    activeMoment === idx
                      ? isClub
                        ? 'bg-fuchsia-500 text-zinc-950 border-fuchsia-300 shadow-lg'
                        : 'bg-amber-400 text-zinc-950 border-amber-200 shadow-lg'
                      : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-xs sm:text-sm cursor-pointer shadow-lg"
            >
              ✅ Zakończ i wróć do miasta
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
