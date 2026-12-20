import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, MapPin, Search, X } from 'lucide-react';
import {
  BUSINESS_PLOTS_CATALOG,
  type BusinessPlotSpec,
  getBusinessIndustryById,
} from '../game/business';
import { BUILDING_BLUEPRINTS, ensureCustomPropertyState } from '../game/customPropertiesEngine';
import type { LiveLocationSpec } from '../game/liveWorld';
import type { SaveGame } from '../game/types';

interface NavDestinationPickerProps {
  save: SaveGame;
  locations: LiveLocationSpec[];
  playerPos: { x: number; y: number };
  selectedTarget: { id: string; label: string } | null;
  hideoutSummary: string;
  onSelectLocation: (loc: LiveLocationSpec) => void;
  onSelectBusinessPlot: (bp: BusinessPlotSpec) => void;
  onOpenHideout: () => void;
}

interface LocationWithDist {
  loc: LiveLocationSpec;
  distM: number;
}

interface LocationGroup {
  key: string;
  label: string;
  emoji: string;
  items: LocationWithDist[]; // sorted nearest-first
}

const PL_DIACRITICS_MAP: Record<string, string> = {
  ą: 'a',
  ć: 'c',
  ę: 'e',
  ł: 'l',
  ń: 'n',
  ó: 'o',
  ś: 's',
  ź: 'z',
  ż: 'z',
};

function normalizePl(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ąćęłńóśźż]/g, (ch) => PL_DIACRITICS_MAP[ch] ?? ch)
    .trim();
}

function formatDistM(distM: number): string {
  if (distM >= 1000) return `${(distM / 1000).toFixed(1)} km`;
  return `${Math.max(10, Math.round(distM / 10) * 10)} m`;
}

function getLocationEmoji(loc: LiveLocationSpec): string {
  if (loc.category === 'home') return '🏠';
  if (loc.id === 'real_estate') return '🏢';
  if (loc.id.startsWith('zabka')) return '🛒';
  if (loc.id.startsWith('gas_station')) return '⛽';
  if (loc.id === 'casino_royal') return '🎰';
  if (loc.id === 'nbp_bank') return '🏛️';
  if (loc.id === 'hospital') return '🏥';
  if (loc.id === 'police_station') return '🚔';
  if (loc.id === 'pharmacy') return '💊';
  if (loc.id === 'clinic') return '🩺';
  if (loc.id === 'mops') return '🏛️';
  if (loc.id === 'shelter') return '🛏️';
  if (loc.id.startsWith('restaurant_') || loc.id.startsWith('cafe_')) return '🍽️';
  if (loc.id.startsWith('komis_')) return '🏬';
  if (loc.id === 'big_car_parking') return '🅿️';
  if (loc.category === 'dealership') return '🚘';
  return '📍';
}

function detectChainGroup(loc: LiveLocationSpec): { key: string; label: string; emoji: string } | null {
  const nName = normalizePl(`${loc.id} ${loc.name} ${loc.shortName}`);
  if (loc.id.startsWith('zabka') || nName.includes('zabka')) {
    return { key: 'zabka', label: 'Żabka', emoji: '🛒' };
  }
  if (loc.id.startsWith('gas_station') || nName.includes('stacja paliw')) {
    return { key: 'gas_station', label: 'Stacja paliw', emoji: '⛽' };
  }
  if (loc.id.startsWith('restaurant_') || loc.id.startsWith('cafe_')) {
    return { key: 'food', label: 'Restauracja / Kawiarnia', emoji: '🍽️' };
  }
  if (loc.id.startsWith('komis_')) {
    return { key: 'komis', label: 'Auto Komis (Używane)', emoji: '🏬' };
  }
  if (loc.id === 'big_car_parking') {
    return null;
  }
  if (loc.category === 'dealership') {
    return { key: 'dealership', label: 'Salon samochodowy', emoji: '🚘' };
  }
  return null;
}

export const NavDestinationPicker: React.FC<NavDestinationPickerProps> = ({
  save,
  locations,
  playerPos,
  selectedTarget,
  hideoutSummary,
  onSelectLocation,
  onSelectBusinessPlot,
  onOpenHideout,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [showBusinessPlots, setShowBusinessPlots] = useState(false);

  const normalizedQuery = normalizePl(searchQuery);

  const { groups, singles, matchedBusinessPlots } = useMemo(() => {
    const withDist: LocationWithDist[] = locations.map((loc) => ({
      loc,
      distM: Math.hypot(loc.walkPoint.x - playerPos.x, loc.walkPoint.y - playerPos.y),
    }));

    const filtered = normalizedQuery
      ? withDist.filter(({ loc }) => {
          const hay = normalizePl(`${loc.id} ${loc.name} ${loc.shortName} ${loc.category}`);
          return hay.includes(normalizedQuery);
        })
      : withDist;

    const groupMap = new Map<string, LocationGroup>();
    const singleItems: LocationWithDist[] = [];

    for (const item of filtered) {
      const chain = detectChainGroup(item.loc);
      if (chain) {
        let grp = groupMap.get(chain.key);
        if (!grp) {
          grp = { key: chain.key, label: chain.label, emoji: chain.emoji, items: [] };
          groupMap.set(chain.key, grp);
        }
        grp.items.push(item);
      } else {
        singleItems.push(item);
      }
    }

    // Sort items inside every group nearest-first
    const finalizedGroups: LocationGroup[] = [];
    for (const grp of groupMap.values()) {
      grp.items.sort((a, b) => a.distM - b.distM);
      if (grp.items.length === 1) {
        // Only 1 matching item in group -> show cleanly as single row
        singleItems.push(grp.items[0]);
      } else {
        finalizedGroups.push(grp);
      }
    }

    // Prioritize home, approved loan dealerships, then nearest
    singleItems.sort((a, b) => {
      if (a.loc.category === 'home' && b.loc.category !== 'home') return -1;
      if (b.loc.category === 'home' && a.loc.category !== 'home') return 1;
      return a.distM - b.distM;
    });

    finalizedGroups.sort((a, b) => a.items[0].distM - b.items[0].distM);

    const matchedPlots = BUSINESS_PLOTS_CATALOG.filter((bp) => {
      if (!normalizedQuery) return true;
      const owned = save.business?.ownedPlots.find((o) => o.plotId === bp.id);
      const ind = owned?.industryId ? getBusinessIndustryById(owned.industryId) : null;
      const hay = normalizePl(`${bp.name} ${bp.shortName} ${bp.district} ${ind?.name ?? ''} mbiznes firma dzialka`);
      return hay.includes(normalizedQuery);
    });

    const customLocations: LiveLocationSpec[] = ensureCustomPropertyState(save).plots.map((p) => {
      const b = p.building;
      const bp = b ? BUILDING_BLUEPRINTS.find((x) => x.id === b.blueprintId) : null;
      const label = b ? `${bp?.emoji ?? '🏢'} ${b.name}` : `📐 ${p.name}`;
      const gateX = p.rect.x + Math.round(p.rect.w / 2);
      const gateY = p.rect.y + p.rect.h;
      return {
        id: `custom_plot_${p.id}` as LiveLocationSpec['id'],
        name: label,
        shortName: b ? b.name : p.name,
        category: 'service' as const,
        side: 'north' as const,
        buildingRect: p.rect,
        icon: bp?.emoji ?? '🏢',
        walkPoint: { x: gateX, y: gateY - 12 },
        curbPoint: { x: gateX, y: gateY + 18 },
        carParkSpot: { x: gateX, y: gateY + 26, angle: -Math.PI / 2 },
      };
    });

    const filteredCustom = customLocations.filter((loc) => {
      if (!normalizedQuery) return true;
      const hay = normalizePl(`${loc.name} ${loc.shortName} dzialka budowa moj obiekt nieruchomosc`);
      return hay.includes(normalizedQuery);
    });

    for (const cLoc of filteredCustom) {
      singleItems.unshift({
        loc: cLoc,
        distM: Math.hypot(cLoc.walkPoint.x - playerPos.x, cLoc.walkPoint.y - playerPos.y),
      });
    }

    return { groups: finalizedGroups, singles: singleItems, matchedBusinessPlots: matchedPlots };
  }, [locations, playerPos.x, playerPos.y, normalizedQuery, save.business?.ownedPlots, save.customProperties?.plots]);

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderLoanBadge = (locId: string) => {
    const dealerApps = (save.carLoanApplications || []).filter((a) => a.dealershipId === locId);
    const readyOrder = (save.pendingVehicleOrders || []).some(
      (o) => o.dealershipId === locId && o.status === 'ready_for_pickup'
    );
    if (readyOrder || dealerApps.some((a) => a.status === 'approved')) {
      return (
        <span className="shrink-0 rounded bg-emerald-500 px-1 py-0.5 text-[8.5px] font-bold text-slate-950 leading-none">
          Odbiór
        </span>
      );
    }
    if (dealerApps.some((a) => a.status === 'pending')) {
      return <span className="shrink-0 text-[8.5px] font-bold text-sky-400">mBank</span>;
    }
    return null;
  };

  const bizExpanded = showBusinessPlots || (normalizedQuery.length > 0 && matchedBusinessPlots.length > 0 && groups.length === 0 && singles.length === 0);

  return (
    <div className="space-y-1.5">
      {/* Compact Search Bar */}
      <div className="relative flex items-center">
        <Search className="w-3 h-3 text-slate-400 absolute left-2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Szukaj celu (np. Żabka, paliwo, szpital)..."
          className="w-full h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-6.5 pr-6 text-[10.5px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Wyczyść wyszukiwanie"
            className="absolute right-1.5 w-4 h-4 rounded flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Scrollable Compact Destinations List */}
      <div className="max-h-[168px] overflow-y-auto space-y-1 pr-0.5">
        {/* Multi-location groups (e.g. Żabka -> nearest shown with option to expand & choose) */}
        {groups.map((grp) => {
          const nearest = grp.items[0];
          const isExpanded = Boolean(expandedGroups[grp.key]);
          const selectedInGroup = grp.items.find((i) => i.loc.id === selectedTarget?.id);
          const displayItem = selectedInGroup ?? nearest;
          const isNearestShown = displayItem.loc.id === nearest.loc.id;

          return (
            <div
              key={grp.key}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 overflow-hidden"
            >
              <div className="flex items-stretch">
                <button
                  type="button"
                  onClick={() => onSelectLocation(displayItem.loc)}
                  className={`flex-1 min-w-0 px-2 py-1 text-left text-[10.5px] font-semibold flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                    selectedInGroup
                      ? 'bg-sky-50 dark:bg-sky-500/20 text-sky-900 dark:text-white'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <span className="truncate flex items-center gap-1">
                    <span>{grp.emoji}</span>
                    <span className="truncate">{displayItem.loc.shortName.replace(/^[^\wąćęłńóśźżĄĆĘŁŃÓŚŹŻ]+\s*/, '')}</span>
                  </span>
                  <span className="shrink-0 flex items-center gap-1">
                    {isNearestShown && (
                      <span className="rounded bg-emerald-500/20 border border-emerald-500/35 px-1 py-0.5 text-[8px] font-extrabold text-emerald-700 dark:text-emerald-300 leading-none">
                        BLISKO
                      </span>
                    )}
                    <span className="font-mono text-[9.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatDistM(displayItem.distM)}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleGroup(grp.key)}
                  title={`Wybierz inną lokalizację: ${grp.label} (${grp.items.length})`}
                  className="shrink-0 px-1.5 border-l border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-[9px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-0.5 cursor-pointer"
                >
                  <span>{grp.items.length}</span>
                  {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
              </div>

              {isExpanded && (
                <div className="border-t border-slate-200 dark:border-slate-800 divide-y divide-slate-200/70 dark:divide-slate-800/70 max-h-[120px] overflow-y-auto">
                  {grp.items.map((item, idx) => {
                    const active = selectedTarget?.id === item.loc.id;
                    return (
                      <button
                        key={item.loc.id}
                        type="button"
                        onClick={() => {
                          onSelectLocation(item.loc);
                          setExpandedGroups((prev) => ({ ...prev, [grp.key]: false }));
                        }}
                        className={`w-full px-2 py-1 text-left text-[10px] flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                          active
                            ? 'bg-sky-100/80 dark:bg-sky-500/25 text-sky-950 dark:text-white font-bold'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="truncate flex items-center gap-1">
                          <MapPin className="w-2.5 h-2.5 shrink-0 opacity-60" />
                          <span className="truncate">{item.loc.name}</span>
                          {idx === 0 && (
                            <span className="shrink-0 text-[8px] font-extrabold text-emerald-600 dark:text-emerald-400">
                              (najbliższa)
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 flex items-center gap-1">
                          {renderLoanBadge(item.loc.id)}
                          <span className="font-mono text-[9px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {formatDistM(item.distM)}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Single unique locations */}
        {singles.length > 0 && (
          <div className="grid grid-cols-2 gap-1">
            {singles.map(({ loc, distM }) => {
              const active = selectedTarget?.id === loc.id;
              const cleanName = loc.shortName.replace(/^[^\wąćęłńóśźżĄĆĘŁŃÓŚŹŻ]+\s*/, '');
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => onSelectLocation(loc)}
                  className={`rounded-lg border px-1.5 py-1 text-left text-[10px] font-semibold transition-colors cursor-pointer flex items-center justify-between gap-1 min-w-0 ${
                    active
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/20 text-sky-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <span className="truncate">
                    {getLocationEmoji(loc)} {cleanName}
                  </span>
                  <span className="shrink-0 flex items-center gap-0.5">
                    {renderLoanBadge(loc.id)}
                    <span className="font-mono text-[8.5px] opacity-65 tabular-nums">
                      {formatDistM(distM)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Collapsible 10 Business Plots */}
        {matchedBusinessPlots.length > 0 && (
          <div className="pt-0.5">
            <button
              type="button"
              onClick={() => setShowBusinessPlots((v) => !v)}
              className="w-full rounded-lg border border-emerald-500/35 bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/50 px-2 py-1 text-[9.5px] font-bold text-emerald-800 dark:text-emerald-300 flex items-center justify-between cursor-pointer"
            >
              <span>🏢 Obszary firmowe mBiznes ({save.business?.ownedPlots.length || 0}/10)</span>
              {bizExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
            {bizExpanded && (
              <div className="grid grid-cols-2 gap-1 mt-1">
                {matchedBusinessPlots.map((bp) => {
                  const owned = save.business?.ownedPlots.find((o) => o.plotId === bp.id);
                  const ind = owned?.industryId ? getBusinessIndustryById(owned.industryId) : null;
                  const targetLabel = `🏢 ${bp.name} (${bp.district})`;
                  const active = selectedTarget?.label === targetLabel;
                  return (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() => onSelectBusinessPlot(bp)}
                      className={`rounded-lg border px-1.5 py-1 text-left text-[9.5px] font-semibold truncate cursor-pointer flex items-center justify-between gap-1 ${
                        active
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-950 dark:text-white'
                          : owned
                            ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="truncate">
                        {ind ? `${ind.emoji} ` : '🏗️ '}
                        {bp.shortName}
                      </span>
                      <span className="shrink-0 font-mono text-[8.5px] opacity-80">
                        {owned ? 'TWÓJ' : `${Math.round(bp.price / 1000)}k`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {groups.length === 0 && singles.length === 0 && matchedBusinessPlots.length === 0 && (
          <p className="text-[10px] text-center text-slate-400 py-2">
            Brak wyników dla „{searchQuery}”.
          </p>
        )}
      </div>

      {/* Compact Out-of-Town Hideout shortcut */}
      <button
        type="button"
        onClick={onOpenHideout}
        className="w-full rounded-lg border border-amber-500/45 bg-amber-50 dark:bg-amber-950/35 hover:bg-amber-100 dark:hover:bg-amber-950/55 px-2 py-1 text-left text-[10px] font-bold text-amber-900 dark:text-amber-200 flex items-center justify-between gap-1.5 cursor-pointer transition-colors"
      >
        <span className="truncate">🏚️ Dziupla poza miastem</span>
        <span className="font-mono text-[9px] opacity-85 shrink-0">{hideoutSummary}</span>
      </button>
    </div>
  );
};
