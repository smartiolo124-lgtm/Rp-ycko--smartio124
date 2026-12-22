import React, { useMemo, useState } from 'react';
import {
  BriefcaseBusiness,
  FileSignature,
  Hammer,
  Settings2,
  Store,
  X,
} from 'lucide-react';
import { formatPLN } from '../../game/catalog';
import { ensureCustomPropertyState } from '../../game/customPropertiesEngine';
import type { BusinessPlotId, SaveGame } from '../../game/types';
import { AnimatedNoticeBanner, AnimatedViewTransition } from '../ui/AnimatedFinancialModal';
import { CompanyDocumentsSection } from './myCompany/CompanyDocumentsSection';
import { CompanyLandBuilderSection } from './myCompany/CompanyLandBuilderSection';
import { CompanyManagementSection } from './myCompany/CompanyManagementSection';
import { CompanyReadyPremisesSection } from './myCompany/CompanyReadyPremisesSection';

type MyCompanyTabId = 'dokumenty' | 'gotowe_miejsca' | 'dzialka_budowa' | 'zarzadzanie';

interface PhoneMyCompanyAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  playerPos?: { x: number; y: number } | null;
}

const TABS: Array<{
  id: MyCompanyTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dokumenty', label: 'Dokumenty', icon: FileSignature },
  { id: 'gotowe_miejsca', label: 'Gotowe miejsca', icon: Store },
  { id: 'dzialka_budowa', label: 'Działka i budowa', icon: Hammer },
  { id: 'zarzadzanie', label: 'Zarządzanie', icon: Settings2 },
];

export const PhoneMyCompanyApp: React.FC<PhoneMyCompanyAppProps> = ({
  save,
  onUpdateSave,
  playerPos,
}) => {
  const biz = save.business;
  const propState = useMemo(() => ensureCustomPropertyState(save), [save]);
  const [activeTab, setActiveTab] = useState<MyCompanyTabId>(() => {
    if (biz?.status === 'active' || propState.plots.length > 0) {
      return 'zarzadzanie';
    }
    return 'dokumenty';
  });
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [focusedPlotId, setFocusedPlotId] = useState<BusinessPlotId | null>(null);
  const [manageInitialSubTab, setManageInitialSubTab] = useState<
    'pulpit' | 'lokale' | 'budynki' | undefined
  >(undefined);

  const personalBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const bizBalance = biz?.businessBalance || 0;

  const notify = (ok: boolean, text: string) => {
    setNotice({ ok, text });
  };

  return (
    <div className="flex flex-col h-full bg-[#F1F5F9] dark:bg-slate-950 text-slate-900 dark:text-slate-100 select-none">
      {/* Executive App Header */}
      <div className="px-3 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <BriefcaseBusiness className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <h2 className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                Moja Firma
                {biz?.companyName ? ` · ${biz.companyName}` : ''}
              </h2>
            </div>
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate font-mono tabular-nums mt-0.5">
              {biz?.status === 'active'
                ? `Firmowe ${formatPLN(bizBalance)} · Osobiste ${formatPLN(personalBank)}`
                : biz?.status === 'pending_branch_signing'
                  ? `Dokumenty do podpisu · Osobiste ${formatPLN(personalBank)}`
                  : `Brak zarejestrowanej firmy · Osobiste ${formatPLN(personalBank)}`}
            </p>
          </div>
        </div>

        {/* Top Navigation Strip */}
        <div className="mt-2 flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[38px] px-2.5 rounded-xl text-[11px] font-bold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback Banner */}
      <AnimatedNoticeBanner
        show={Boolean(notice)}
        bannerKey={notice?.text || 'my-company-notice'}
        className={`mx-3 mt-2 rounded-xl border px-3 py-2 text-[11px] font-semibold flex items-center justify-between gap-2 shrink-0 ${
          notice?.ok
            ? 'border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
            : 'border-rose-500/45 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200'
        }`}
      >
        <span>{notice?.text}</span>
        <button
          type="button"
          onClick={() => setNotice(null)}
          className="p-1 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          aria-label="Zamknij komunikat"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </AnimatedNoticeBanner>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-3">
        <AnimatedViewTransition viewKey={activeTab}>
          {activeTab === 'dokumenty' && (
            <CompanyDocumentsSection
              save={save}
              onUpdateSave={onUpdateSave}
              onNotify={notify}
              onGoToReadyPremises={() => setActiveTab('gotowe_miejsca')}
              onGoToLandBuilder={() => setActiveTab('dzialka_budowa')}
            />
          )}

          {activeTab === 'gotowe_miejsca' && (
            <CompanyReadyPremisesSection
              save={save}
              onUpdateSave={onUpdateSave}
              onNotify={notify}
              onGoToDocuments={() => setActiveTab('dokumenty')}
              onManagePlot={(plotId) => {
                setFocusedPlotId(plotId);
                setManageInitialSubTab('lokale');
                setActiveTab('zarzadzanie');
              }}
            />
          )}

          {activeTab === 'dzialka_budowa' && (
            <CompanyLandBuilderSection
              save={save}
              onUpdateSave={onUpdateSave}
              onNotify={notify}
              playerPos={playerPos}
              onBuiltSuccess={() => {
                setManageInitialSubTab('budynki');
                setActiveTab('zarzadzanie');
              }}
            />
          )}

          {activeTab === 'zarzadzanie' && (
            <CompanyManagementSection
              save={save}
              onUpdateSave={onUpdateSave}
              onNotify={notify}
              focusedPlotId={focusedPlotId}
              initialSubTab={manageInitialSubTab}
              onGoToDocuments={() => setActiveTab('dokumenty')}
              onGoToReadyPremises={() => setActiveTab('gotowe_miejsca')}
              onGoToLandBuilder={() => setActiveTab('dzialka_budowa')}
            />
          )}
        </AnimatedViewTransition>
      </div>
    </div>
  );
};
