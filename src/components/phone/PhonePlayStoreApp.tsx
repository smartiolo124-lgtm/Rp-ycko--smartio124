import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { SaveGame } from '../../game/types';

export type PlayStoreCategory =
  | 'all'
  | 'komunikacja'
  | 'finanse'
  | 'moto_urzedy'
  | 'rozrywka'
  | 'installed';

export interface PlayStoreAppEntry {
  id: string;
  label: string;
  developer: string;
  category: Exclude<PlayStoreCategory, 'all' | 'installed'>;
  categoryLabel: string;
  description: string;
  sizeMb: string;
  rating: string;
  downloads: string;
  ageRating: string;
  icon: React.ComponentType<{ className?: string }>;
  tileBg: string;
  imageIconSrc?: string;
}

interface PhonePlayStoreAppProps {
  save: SaveGame;
  catalog: PlayStoreAppEntry[];
  highlightAppId?: string | null;
  unreadCountsByApp?: Record<string, number>;
  onClearHighlight?: () => void;
  onUpdateSave: (next: SaveGame) => void;
  onOpenApp: (appId: string) => void;
}

const CATEGORY_TABS: Array<{ id: PlayStoreCategory; label: string }> = [
  { id: 'all', label: 'Wszystkie' },
  { id: 'komunikacja', label: 'Komunikacja' },
  { id: 'moto_urzedy', label: 'Auto i Urzędy' },
  { id: 'finanse', label: 'Finanse' },
  { id: 'rozrywka', label: 'Rozrywka' },
  { id: 'installed', label: 'Zainstalowane' },
];

export const PhonePlayStoreApp: React.FC<PhonePlayStoreAppProps> = ({
  save,
  catalog,
  highlightAppId,
  unreadCountsByApp = {},
  onClearHighlight,
  onUpdateSave,
  onOpenApp,
}) => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<PlayStoreCategory>('all');
  const [installingId, setInstallingId] = useState<string | null>(null);
  const [installProgress, setInstallProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const highlightRef = useRef<HTMLDivElement | null>(null);

  const installedIds = useMemo(() => {
    const raw = Array.isArray(save.installedPhoneApps) ? save.installedPhoneApps : [];
    return new Set(raw);
  }, [save.installedPhoneApps]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (highlightAppId) {
      setActiveCategory('all');
      setQuery('');
      const t = window.setTimeout(() => {
        highlightRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
      return () => window.clearTimeout(t);
    }
  }, [highlightAppId]);

  const highlightedApp = useMemo(
    () => (highlightAppId ? catalog.find((a) => a.id === highlightAppId) ?? null : null),
    [catalog, highlightAppId]
  );

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((app) => {
      if (activeCategory === 'installed' && !installedIds.has(app.id)) return false;
      if (
        activeCategory !== 'all' &&
        activeCategory !== 'installed' &&
        app.category !== activeCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        app.label.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        app.developer.toLowerCase().includes(q) ||
        app.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [catalog, activeCategory, installedIds, query]);

  const installedCount = useMemo(
    () => catalog.filter((a) => installedIds.has(a.id)).length,
    [catalog, installedIds]
  );

  const handleInstall = (appId: string) => {
    if (installingId || installedIds.has(appId)) return;
    setInstallingId(appId);
    setInstallProgress(12);
    if (timerRef.current !== null) window.clearInterval(timerRef.current);

    let progress = 12;
    timerRef.current = window.setInterval(() => {
      progress = Math.min(100, progress + 22);
      setInstallProgress(progress);
      if (progress >= 100) {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        const current = Array.isArray(save.installedPhoneApps) ? save.installedPhoneApps : [];
        const nextList = Array.from(new Set([...current, appId]));
        onUpdateSave({
          ...save,
          installedPhoneApps: nextList,
        });
        setInstallingId(null);
        setInstallProgress(0);
      }
    }, 95);
  };

  const handleUninstall = (appId: string) => {
    const current = Array.isArray(save.installedPhoneApps) ? save.installedPhoneApps : [];
    const nextList = current.filter((id) => id !== appId);
    onUpdateSave({
      ...save,
      installedPhoneApps: nextList,
    });
  };

  const handleUninstallAll = () => {
    if (installedCount === 0) return;
    const catalogSet = new Set(catalog.map((a) => a.id));
    const current = Array.isArray(save.installedPhoneApps) ? save.installedPhoneApps : [];
    onUpdateSave({
      ...save,
      installedPhoneApps: current.filter((id) => !catalogSet.has(id)),
    });
  };

  const handleInstallAll = () => {
    if (installedCount >= catalog.length) return;
    const current = Array.isArray(save.installedPhoneApps) ? save.installedPhoneApps : [];
    onUpdateSave({
      ...save,
      installedPhoneApps: Array.from(new Set([...current, ...catalog.map((a) => a.id)])),
    });
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Header + Search Bar */}
      <div className="shrink-0 px-3 pt-3 pb-2 bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 via-teal-500 to-sky-500 shadow-sm shrink-0">
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white" aria-hidden="true">
                <path d="M5.2 3.3c-.4.2-.7.7-.7 1.3v14.8c0 .6.3 1.1.7 1.3l9.2-8.7L5.2 3.3zm10.4 7.5 3-1.7-2.2-1.3-2.1 2 1.3 1zm-1.3 2.4 2.1 2 2.2-1.3-3-1.7-1.3 1zm-8 7.8 8.3-7.8-1.4-1.3-7.9 7.5c.2.6.5 1.3 1 1.6zm0-18c-.5.3-.8 1-1 1.6l7.9 7.5 1.4-1.3L6.3 3z" />
              </svg>
            </div>
            <div className="min-w-0">
              <h2 className="text-[13px] font-extrabold leading-tight tracking-tight truncate">
                Sklep Play
              </h2>
              <p className="text-[9.5px] text-slate-500 dark:text-slate-400 leading-tight tabular-nums">
                {installedCount}/{catalog.length} opcjonalnych na pulpicie
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {installedCount > 0 ? (
              <button
                type="button"
                onClick={handleUninstallAll}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 px-2 py-1 text-[9.5px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
                title="Usuń wszystkie opcjonalne aplikacje z pulpitu"
              >
                Wyczyść
              </button>
            ) : (
              <button
                type="button"
                onClick={handleInstallAll}
                className="rounded-lg border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 px-2 py-1 text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer transition-colors"
                title="Zainstaluj wszystkie aplikacje na pulpicie"
              >
                Pobierz wszystkie
              </button>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Szukaj aplikacji (np. Szyfrowany, Blisko.pl)..."
            className="w-full rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 pl-8 pr-7 py-1.5 text-[11px] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Wyczyść wyszukiwanie"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
          {CATEGORY_TABS.map((tab) => {
            const active = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
                {tab.id === 'installed' && installedCount > 0 ? ` (${installedCount})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Catalog */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5 space-y-2">
        {highlightedApp && !installedIds.has(highlightedApp.id) && (
          <div className="rounded-xl border border-amber-400/50 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-2 flex items-start justify-between gap-2 text-[10.5px]">
            <div className="flex items-start gap-1.5 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="text-amber-900 dark:text-amber-100 leading-snug">
                Aplikacja <strong>{highlightedApp.label}</strong> nie jest jeszcze zainstalowana.
                Pobierz ją poniżej, aby ją uruchomić.
              </p>
            </div>
            {onClearHighlight && (
              <button
                type="button"
                onClick={onClearHighlight}
                className="text-amber-700 dark:text-amber-300 hover:opacity-75 cursor-pointer shrink-0"
                aria-label="Zamknij komunikat"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {filteredApps.length === 0 ? (
          <div className="py-10 text-center space-y-1.5">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {activeCategory === 'installed'
                ? 'Nie masz jeszcze zainstalowanych żadnych opcjonalnych aplikacji.'
                : 'Brak aplikacji pasujących do wyszukiwania.'}
            </p>
            {activeCategory === 'installed' && (
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Przeglądaj wszystkie aplikacje
              </button>
            )}
          </div>
        ) : (
          filteredApps.map((app) => {
            const Icon = app.icon;
            const isInstalled = installedIds.has(app.id);
            const isInstalling = installingId === app.id;
            const isHighlighted = highlightAppId === app.id;
            const unread = unreadCountsByApp[app.id] || 0;

            return (
              <div
                key={app.id}
                ref={isHighlighted ? highlightRef : undefined}
                className={`rounded-2xl border p-2.5 transition-all ${
                  isHighlighted
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 ring-1 ring-emerald-500/40'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className="relative shrink-0">
                    {app.imageIconSrc ? (
                      <img
                        src={app.imageIconSrc}
                        alt={app.label}
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 rounded-xl object-cover shadow-sm bg-[#0d3b8e] border border-white/20"
                      />
                    ) : (
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl shadow-sm ${app.tileBg}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                    )}
                    {unread > 0 && (
                      <span
                        title={`${unread} nieprzeczytanych powiadomień`}
                        className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-[9px] font-extrabold text-white flex items-center justify-center shadow ring-1 ring-white dark:ring-slate-900"
                      >
                        {unread > 9 ? '9+' : unread}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-1">
                      <h3 className="text-[12px] font-bold leading-tight truncate">{app.label}</h3>
                      <span className="shrink-0 text-[9px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {app.ageRating}
                      </span>
                    </div>
                    <p className="text-[9.5px] font-medium text-emerald-700 dark:text-emerald-400 leading-tight truncate">
                      {app.developer} · {app.categoryLabel}
                    </p>
                    <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-snug line-clamp-2">
                      {app.description}
                    </p>
                    <div className="flex items-center gap-2 pt-0.5 text-[9.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span className="inline-flex items-center gap-0.5 font-semibold text-slate-700 dark:text-slate-200">
                        {app.rating}
                        <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                      </span>
                      <span>·</span>
                      <span>{app.sizeMb}</span>
                      <span>·</span>
                      <span>{app.downloads}</span>
                    </div>
                  </div>
                </div>

                {/* Actions / Download Progress */}
                <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-800/80 flex items-center justify-between gap-2">
                  {isInstalling ? (
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between text-[9.5px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        <span>Instalowanie…</span>
                        <span>{installProgress}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-100"
                          style={{ width: `${installProgress}%` }}
                        />
                      </div>
                    </div>
                  ) : isInstalled ? (
                    <>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Zainstalowano
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleUninstall(app.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 px-2 py-1 text-[10px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer transition-colors"
                          title={`Odinstaluj ${app.label} z pulpitu`}
                        >
                          <Trash2 className="w-3 h-3" />
                          Odinstaluj
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenApp(app.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer shadow-xs transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Otwórz
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        {unread > 0 ? (
                          <strong className="text-rose-600 dark:text-rose-400">
                            Masz {unread} {unread === 1 ? 'powiadomienie' : 'powiadomień'}!
                          </strong>
                        ) : (
                          'Bezpłatna'
                        )}
                      </span>
                      <button
                        type="button"
                        disabled={Boolean(installingId)}
                        onClick={() => handleInstall(app.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3 py-1.5 text-[10.5px] font-bold text-white cursor-pointer shadow-xs transition-colors"
                      >
                        <Download className="w-3 h-3" />
                        Zainstaluj
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}

        <p className="pt-1 pb-2 text-center text-[9.5px] text-slate-400 dark:text-slate-500 leading-relaxed">
          Zainstalowane aplikacje pojawiają się na pulpicie telefonu i możesz je w każdej chwili
          odinstalować, żeby utrzymać porządek.
        </p>
      </div>
    </div>
  );
};
