import React, { useEffect, useRef, useState } from 'react';
import {
  RobberyTensionBar,
  type ExecutingTensionState,
  type TensionParticleBurstKind,
} from './RobberyTensionBar';
import {
  AlertTriangle,
  Banknote,
  Footprints,
  ShieldAlert,
  Skull,
  Siren,
  Volume2,
  X,
} from 'lucide-react';
import {
  ShopRobberyAction,
  ShopRobberySession,
} from '../game/shopRobberySystem';

interface ShopRobberyModalProps {
  session: ShopRobberySession;
  onAction: (action: ShopRobberyAction) => void;
  onCompleteAndExit: () => void;
}

export const ShopRobberyModal: React.FC<ShopRobberyModalProps> = ({
  session,
  onAction,
  onCompleteAndExit,
}) => {
  const isGun = session.weapon.kind === 'firearm';
  const isUnarmed = session.weapon.kind === 'unarmed';
  const hasRealGun = Boolean(session.capabilities.lethalFirearmName);
  const hasKnife = Boolean(session.capabilities.knifeName);

  const fearColor =
    session.fearLevel >= 80
      ? 'bg-emerald-500'
      : session.fearLevel >= 50
        ? 'bg-amber-400'
        : 'bg-rose-500';

  const [executing, setExecuting] = useState<ExecutingTensionState | null>(null);
  const [burstSignal, setBurstSignal] = useState<{ id: number; kind: TensionParticleBurstKind } | null>(null);
  const execTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (execTimerRef.current !== null) window.clearInterval(execTimerRef.current);
    };
  }, []);

  const triggerBurst = (kind: TensionParticleBurstKind) => {
    setBurstSignal({ id: Date.now() + Math.random(), kind });
  };

  const handleActionWithFx = (action: ShopRobberyAction) => {
    if (executing) return;
    const isViolentExec =
      action === 'kill_firearm' ||
      action === 'kill_knife' ||
      action === 'kill_beating' ||
      action === 'threaten_kill';
    if (!isViolentExec) {
      if (action === 'show_weapon' || action === 'threaten_verbal') {
        triggerBurst(isGun ? 'gunshot' : isUnarmed ? 'punch' : 'knife');
      } else if (action === 'demand_all_cash') {
        triggerBurst('cash');
      }
      onAction(action);
      return;
    }

    const kind: TensionParticleBurstKind =
      action === 'kill_firearm'
        ? 'gunshot'
        : action === 'kill_knife'
          ? 'knife'
          : action === 'kill_beating'
            ? 'punch'
            : isGun
              ? 'gunshot'
              : 'knife';
    const label =
      action === 'kill_firearm'
        ? '🔫 Wykonywanie strzału...'
        : action === 'kill_knife'
          ? '🔪 Wykonywanie ataku nożem...'
          : action === 'kill_beating'
            ? '🥊 Brutalne obezwładnienie...'
            : '⚡ Eskalacja groźby z bronią...';

    const startMs = performance.now();
    const durationMs = 580;
    setExecuting({ label, progress: 8, kind });
    triggerBurst(kind);
    execTimerRef.current = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((performance.now() - startMs) / durationMs) * 100));
      if (pct >= 100) {
        if (execTimerRef.current !== null) {
          window.clearInterval(execTimerRef.current);
          execTimerRef.current = null;
        }
        setExecuting(null);
        triggerBurst(kind);
        onAction(action);
      } else {
        setExecuting({ label, progress: pct, kind });
      }
    }, 35);
  };

  const liveTensionPct = Math.min(
    100,
    Math.round(
      18 +
        (session.weaponShown ? 22 : 0) +
        (session.deathThreatened ? 24 : 0) +
        (session.silentAlarmTriggered ? 28 : 0) +
        Math.min(18, session.witnessesCount * 6) +
        (session.clerkKilled ? 15 : 0) +
        (executing ? 20 : 0)
    )
  );

  const fearLabel = session.clerkKilled
    ? '💀 OFIARA NIE ŻYJE'
    : session.fearLevel >= 80
      ? 'SPARALIŻOWANY STRACHEM (odda całą kasę!)'
      : session.fearLevel >= 55
        ? 'Wystraszony'
        : session.fearLevel >= 30
          ? 'Zdenerwowany'
          : 'Jeszcze nie uległ';

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-rose-500/60 bg-slate-950 text-slate-100 shadow-2xl">
        {/* Top Dramatic Header */}
        <div className="flex items-start justify-between gap-3 border-b border-rose-500/30 bg-gradient-to-r from-rose-950 via-slate-950 to-red-950 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded bg-rose-600 px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-white">
                <ShieldAlert className="h-3.5 w-3.5" />
                {session.clerkKilled ? 'ZABÓJSTWO I RABUNEK W SKLEPIE' : 'NAPAD NA SKLEP'}
              </span>
              {session.silentAlarmTriggered && (
                <span className="inline-flex items-center gap-1 rounded border border-red-400/60 bg-red-600/30 px-2 py-0.5 text-[11px] font-black text-red-200 animate-pulse">
                  <Siren className="h-3.5 w-3.5" />
                  ALARM 112 AKTYWNY!
                </span>
              )}
            </div>
            <h2 className="mt-1 truncate text-lg font-black text-white">
              {session.shopName}
            </h2>
            <p className="text-xs text-rose-200/80">
              {session.clerk.roleLabel}:{' '}
              <strong className="text-white">{session.clerk.name}</strong> ·{' '}
              {session.clerkKilled ? '💀 Brak pulsu' : session.clerk.personalityLabel}
            </p>
          </div>

          {!session.weaponShown && !session.finished && (
            <button
              type="button"
              onClick={() => onAction('flee')}
              className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer"
              aria-label="Wycofaj się"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Status Bar: Weapon, Balaclava, Witnesses */}
        <div className="grid grid-cols-3 gap-2 border-b border-slate-800 bg-slate-900/90 px-5 py-2.5 text-[11px]">
          <div className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1.5">
            <div className="text-slate-400">Twoje wyposażenie</div>
            <div className="truncate font-extrabold text-amber-300">
              {session.weapon.icon} {session.weapon.name}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1.5">
            <div className="text-slate-400">Kominiarka / CCTV</div>
            <div
              className={`font-extrabold ${
                session.hasBalaclava ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {session.hasBalaclava ? '🎭 Zakryta twarz' : '⚠️ BRAK (nagra Cię!)'}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1.5">
            <div className="text-slate-400">Świadkowie w sklepie</div>
            <div className="font-extrabold text-sky-300">
              {session.witnessesCount === 0
                ? 'Brak (pusto)'
                : `${session.witnessesCount} os.`}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Clerk Fear / Compliance Meter */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-extrabold uppercase tracking-wide text-slate-300">
                Poziom zastraszenia kasjera
              </span>
              <span className="font-mono font-black text-white">
                {session.fearLevel}% · {fearLabel}
              </span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-300 ${fearColor} ${
                  session.fearLevel >= 95
                    ? 'w-full'
                    : session.fearLevel >= 85
                      ? 'w-11/12'
                      : session.fearLevel >= 75
                        ? 'w-10/12'
                        : session.fearLevel >= 65
                          ? 'w-9/12'
                          : session.fearLevel >= 55
                            ? 'w-8/12'
                            : session.fearLevel >= 45
                              ? 'w-6/12'
                              : session.fearLevel >= 35
                                ? 'w-5/12'
                                : session.fearLevel >= 25
                                  ? 'w-4/12'
                                  : session.fearLevel >= 15
                                    ? 'w-2/12'
                                    : 'w-1/12'
                }`}
              />
            </div>
            <div className="mt-2.5 rounded-lg border border-rose-500/25 bg-slate-950/90 px-3 py-2 text-sm font-bold italic text-amber-100">
              {session.clerkDialogue}
            </div>
          </div>

          {/* Live Tension Meter + Particle Burst FX */}
          <RobberyTensionBar
            tensionPct={liveTensionPct}
            title="Napięcie napadu i eskalacja"
            executing={executing}
            burstSignal={burstSignal}
          />

          {/* Loot Collected Celebration Box */}
          {session.stage === 'loot_collected' && session.cashTaken > 0 && (
            <div className="rounded-xl border-2 border-emerald-400/70 bg-emerald-950/50 p-4 text-center">
              <div className="text-xs font-black uppercase tracking-wider text-emerald-300">
                {session.clerkKilled
                  ? '💀 Kasjer zlikwidowany · Kasa opróżniona do zera!'
                  : 'Kasa fiskalna opróżniona do zera!'}
              </div>
              <div className="mt-1 font-mono text-3xl font-black text-emerald-400">
                +{session.cashTaken.toLocaleString('pl-PL')} zł
              </div>
              <p className="mt-1 text-xs text-emerald-100/90">
                Gotówka trafiła prosto do Twojego portfela. Uciekaj ze sklepu!
              </p>
            </div>
          )}

          {/* Action Log */}
          <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs">
            {session.actionLog.map((entry) => (
              <div
                key={entry.id}
                className={
                  entry.actor === 'player'
                    ? 'font-bold text-rose-300'
                    : entry.actor === 'clerk'
                      ? 'text-amber-100'
                      : 'font-semibold text-sky-300'
                }
              >
                {entry.actor === 'player'
                  ? '▶ TY: '
                  : entry.actor === 'system'
                    ? '⚡ '
                    : '💬 '}
                {entry.text}
              </div>
            ))}
          </div>

          {/* Status Guidance */}
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>{session.statusNote}</span>
          </div>

          {/* Interactive Robbery Commands */}
          {!session.finished ? (
            <div className="space-y-3">
              <div className="grid gap-2.5 sm:grid-cols-2">
                {/* Step 1: Show Weapon / Fists */}
                {!session.weaponShown && (
                  <button
                    type="button"
                    disabled={Boolean(executing)}
                    onClick={() => handleActionWithFx('show_weapon')}
                    className="sm:col-span-2 flex items-center justify-center gap-2 rounded-xl border-2 border-amber-400 bg-amber-600 px-4 py-3.5 text-sm font-black text-white shadow-lg transition hover:bg-amber-500 disabled:opacity-50 cursor-pointer"
                  >
                    <span>{session.weapon.icon}</span>
                    <span>
                      {isGun
                        ? '1. Wyciągnij i pokaż pistolet („TO JEST NAPAD!”)'
                        : isUnarmed
                          ? '1. Zaciśnij pięści i zażądaj kasy („TO JEST NAPAD!”)'
                          : '1. Wyciągnij i pokaż nóż („TO JEST NAPAD!”)'}
                    </span>
                  </button>
                )}

                {/* Step 2: Threaten to Kill */}
                {session.weaponShown && (
                  <button
                    type="button"
                    onClick={() => handleActionWithFx('threaten_kill')}
                    disabled={session.deathThreatened || Boolean(executing)}
                    className={`flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-black shadow-lg transition cursor-pointer ${
                      session.deathThreatened || executing
                        ? 'border-slate-700 bg-slate-900 text-slate-500 cursor-not-allowed'
                        : 'border-rose-400 bg-rose-700 text-white hover:bg-rose-600 animate-pulse'
                    }`}
                  >
                    <Skull className="h-4 w-4 shrink-0" />
                    <span>
                      {session.deathThreatened
                        ? 'Zagrożono zabiciem ✓'
                        : isGun
                          ? 'Groź zabiciem („Otwieraj albo strzelam!”)'
                          : isUnarmed
                            ? 'Groź pobiciem („Otwieraj albo Cię zatłukę!”)'
                            : 'Groź zabiciem („Dawaj kasę albo Cię zarżnę!”)'}
                    </span>
                  </button>
                )}

                {/* Step 3: Demand ALL cash from the register */}
                {session.weaponShown && (
                  <button
                    type="button"
                    disabled={Boolean(executing)}
                    onClick={() => handleActionWithFx('demand_all_cash')}
                    className="flex items-center justify-center gap-2 rounded-xl border-2 border-emerald-400 bg-emerald-600 px-4 py-3 text-sm font-black text-white shadow-lg transition hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                  >
                    <Banknote className="h-4 w-4 shrink-0" />
                    <span>Każ oddać WSZYSTKIE pieniądze z kasy!</span>
                  </button>
                )}

                {/* Secondary: Verbal Shout */}
                <button
                  type="button"
                  disabled={Boolean(executing)}
                  onClick={() => handleActionWithFx('threaten_verbal')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
                >
                  <Volume2 className="h-4 w-4 shrink-0 text-amber-400" />
                  <span>Krzycz i uderz w ladę</span>
                </button>

                {/* Abort / Flee */}
                <button
                  type="button"
                  disabled={Boolean(executing)}
                  onClick={() => onAction('flee')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  <Footprints className="h-4 w-4 shrink-0" />
                  <span>Przerwij i ucieknij</span>
                </button>
              </div>

              {/* Lethal Murder Options */}
              <div className="rounded-xl border border-red-500/45 bg-red-950/35 p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-red-300">
                  <span>💀 Zabójstwo kasjera (natychmiastowe przejęcie kasy)</span>
                  <span className="text-[10px] font-semibold text-red-200/75 normal-case">
                    Art. 148 / 156 § 3 KK
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    disabled={!hasRealGun || Boolean(executing)}
                    onClick={() => handleActionWithFx('kill_firearm')}
                    title={
                      hasRealGun
                        ? `Użyj ${session.capabilities.lethalFirearmName}`
                        : 'Wymaga ostrej broni palnej ze strony .onion'
                    }
                    className={`rounded-xl border px-2.5 py-2 text-xs font-black transition cursor-pointer ${
                      hasRealGun
                        ? 'border-red-400/80 bg-red-700 hover:bg-red-600 text-white shadow'
                        : 'border-slate-800 bg-slate-900/70 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <div>🔫 Zastrzel (broń palna)</div>
                    <div className="text-[10px] font-normal opacity-80 truncate">
                      {hasRealGun
                        ? session.capabilities.lethalFirearmName
                        : session.capabilities.hasGasPistolOnly
                          ? 'Gazowy nie zabija (.onion)'
                          : 'Kup broń na .onion'}
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={!hasKnife || Boolean(executing)}
                    onClick={() => handleActionWithFx('kill_knife')}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-black transition cursor-pointer ${
                      hasKnife
                        ? 'border-rose-400/80 bg-rose-700 hover:bg-rose-600 text-white shadow'
                        : 'border-slate-800 bg-slate-900/70 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <div>🔪 Zadźgaj nożem</div>
                    <div className="text-[10px] font-normal opacity-80 truncate">
                      {hasKnife ? session.capabilities.knifeName : 'Brak noża w plecaku'}
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(executing)}
                    onClick={() => handleActionWithFx('kill_beating')}
                    className="rounded-xl border border-orange-400/80 bg-orange-700 hover:bg-orange-600 disabled:opacity-50 px-2.5 py-2 text-xs font-black text-white shadow transition cursor-pointer"
                  >
                    <div>🥊 Pobij na śmierć</div>
                    <div className="text-[10px] font-normal opacity-80 truncate">
                      Gołe pięści (-14% Energii)
                    </div>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={onCompleteAndExit}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3.5 text-sm font-black text-white shadow-lg transition hover:bg-rose-500 cursor-pointer"
            >
              <Footprints className="h-4 w-4" />
              {session.cashTaken > 0
                ? `🏃 Uciekaj ze sklepu z łupem (+${session.cashTaken.toLocaleString('pl-PL')} zł)!`
                : '🏃 Wybiegnij ze sklepu'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
