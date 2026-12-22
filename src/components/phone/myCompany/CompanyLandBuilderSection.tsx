import React, { useMemo, useState } from 'react';
import { Hammer, MapPin, RotateCw } from 'lucide-react';
import { formatPLN } from '../../../game/catalog';
import {
  BUILDING_BLUEPRINTS,
  BuildingBlueprintId,
  BuildingCategory,
  BuildingCustomizationConfig,
  buyLandPlot,
  computeConstructionQuote,
  CURATED_LAND_OFFERS,
  demolishPlotRuin,
  ensureCustomPropertyState,
  GateStyle,
  LandPlacementCheckResult,
  startBuildingConstruction,
  SurfaceKind,
  WindowStyle,
} from '../../../game/customPropertiesEngine';
import type { SaveGame } from '../../../game/types';
import { TopDownMapBuilderCanvas } from '../../TopDownMapBuilderCanvas';

interface CompanyLandBuilderSectionProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onNotify: (ok: boolean, text: string) => void;
  playerPos?: { x: number; y: number } | null;
  onBuiltSuccess: () => void;
}

const PLOT_PRESET_SIZES = [
  { id: 's', label: 'Mała 240×170', w: 240, h: 170 },
  { id: 'm', label: 'Średnia 290×200', w: 290, h: 200 },
  { id: 'l', label: 'Duża 340×235', w: 340, h: 235 },
] as const;

const FACADE_PALETTE = ['#e2e8f0', '#cbd5e1', '#fef3c7', '#1e293b', '#334155', '#fee2e2'];
const ROOF_PALETTE = ['#334155', '#0f172a', '#1e3a8a', '#b91c1c', '#065f46', '#ca8a04'];

export const CompanyLandBuilderSection: React.FC<CompanyLandBuilderSectionProps> = ({
  save,
  onUpdateSave,
  onNotify,
  playerPos,
  onBuiltSuccess,
}) => {
  const propState = useMemo(() => ensureCustomPropertyState(save), [save]);
  const [subMode, setSubMode] = useState<'buy_land' | 'build_new'>(
    propState.plots.some((p) => !p.building) ? 'build_new' : 'buy_land'
  );

  // Land purchase state
  const [mapCenterX, setMapCenterX] = useState<number>(11280);
  const [mapCenterY, setMapCenterY] = useState<number>(11360);
  const [plotSizeIdx, setPlotSizeIdx] = useState<number>(1);
  const [rotationDeg, setRotationDeg] = useState<0 | 90 | 180 | 270>(0);
  const [customPlotName, setCustomPlotName] = useState<string>('');
  const [hasRuinFlag, setHasRuinFlag] = useState<boolean>(false);
  const [useLoanForLand, setUseLoanForLand] = useState<boolean>(false);
  const [evalRes, setEvalRes] = useState<LandPlacementCheckResult | null>(null);

  // Building constructor state
  const [selectedPlotId, setSelectedPlotId] = useState<string>(
    propState.plots.find((p) => !p.building)?.id ?? propState.plots[0]?.id ?? ''
  );
  const [blueprintCategory, setBlueprintCategory] = useState<BuildingCategory>('automotive');
  const [selectedBlueprintId, setSelectedBlueprintId] = useState<BuildingBlueprintId>('moto_autokomis');
  const [buildingName, setBuildingName] = useState<string>('');
  const [buildCfg, setBuildCfg] = useState<BuildingCustomizationConfig>({
    sizeScale: 'standard',
    floors: 1,
    facadeHex: '#e2e8f0',
    roofHex: '#334155',
    gateStyle: 'segmentowa',
    windowStyle: 'panoramic',
    surface: 'kostka',
    hasFence: true,
    hasLighting: true,
    hasCctv: true,
    hasAutoGate: false,
    hasSignage: true,
    hasCustomerOffice: true,
    coveredParking: false,
    hasTicketMachine: false,
    hasBarrier: false,
    contractorMode: 'crew',
  });

  const activeSize = PLOT_PRESET_SIZES[plotSizeIdx] ?? PLOT_PRESET_SIZES[1];
  const selectedBuilderPlot =
    propState.plots.find((p) => p.id === selectedPlotId) ?? propState.plots[0] ?? null;

  const activeBlueprint =
    BUILDING_BLUEPRINTS.find((b) => b.id === selectedBlueprintId) ?? BUILDING_BLUEPRINTS[0];
  const currentQuote = useMemo(
    () => computeConstructionQuote(activeBlueprint, buildCfg),
    [activeBlueprint, buildCfg]
  );

  const rotatePlot = () => {
    setRotationDeg((prev) => ((prev + 90) % 360) as 0 | 90 | 180 | 270);
  };

  return (
    <div className="space-y-3">
      {/* Sub-mode switcher */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setSubMode('buy_land')}
          className={`min-h-[44px] rounded-xl border text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            subMode === 'buy_land'
              ? 'border-emerald-600 bg-emerald-600 text-white'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>Kup działkę</span>
        </button>
        <button
          type="button"
          onClick={() => setSubMode('build_new')}
          className={`min-h-[44px] rounded-xl border text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            subMode === 'build_new'
              ? 'border-sky-600 bg-sky-600 text-white'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
          }`}
        >
          <Hammer className="w-4 h-4" />
          <span>Zbuduj budynek</span>
        </button>
      </div>

      {/* ================= SUB-MODE 1: KUP DZIAŁKĘ NA MAPIE ================= */}
      {subMode === 'buy_land' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
              Wskaż grunt pod zabudowę firmową na mapie 2D
            </h3>

            <TopDownMapBuilderCanvas
              save={save}
              centerX={mapCenterX}
              centerY={mapCenterY}
              widthPx={activeSize.w}
              heightPx={activeSize.h}
              rotationDeg={rotationDeg}
              hasDemolitionRuin={hasRuinFlag}
              playerPos={playerPos}
              onChangePosition={(x, y) => {
                setMapCenterX(x);
                setMapCenterY(y);
              }}
              onRotate={rotatePlot}
              onEvaluationChange={setEvalRes}
              compactHeightPx={205}
            />

            <div className="grid grid-cols-3 gap-1.5">
              {PLOT_PRESET_SIZES.map((sz, idx) => (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => setPlotSizeIdx(idx)}
                  className={`min-h-[38px] rounded-lg border text-[10.5px] font-bold cursor-pointer ${
                    plotSizeIdx === idx
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/20 text-sky-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {sz.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={customPlotName}
              onChange={(e) => setCustomPlotName(e.target.value)}
              placeholder="Nazwa Twojej działki firmowej..."
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setHasRuinFlag((v) => !v)}
                className={`min-h-[40px] rounded-xl border px-2 text-[11px] font-bold cursor-pointer ${
                  hasRuinFlag
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                }`}
              >
                {hasRuinFlag ? 'Teren z ruiną (-22% ceny)' : 'Pusta działka'}
              </button>
              <button
                type="button"
                onClick={() => setUseLoanForLand((v) => !v)}
                className={`min-h-[40px] rounded-xl border px-2 text-[11px] font-bold cursor-pointer ${
                  useLoanForLand
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                }`}
              >
                {useLoanForLand ? 'Kredyt (20% wkładu)' : 'Zakup za gotówkę'}
              </button>
            </div>

            <button
              type="button"
              disabled={!evalRes?.valid}
              onClick={() => {
                const res = buyLandPlot(save, {
                  name: customPlotName || `Działka ${evalRes?.districtLabel ?? 'Firmowa'}`,
                  centerX: mapCenterX,
                  centerY: mapCenterY,
                  widthPx: activeSize.w,
                  heightPx: activeSize.h,
                  rotationDeg,
                  hasDemolitionRuin: hasRuinFlag,
                  useBankLoan: useLoanForLand,
                });
                onNotify(res.ok, res.message);
                if (res.ok) {
                  onUpdateSave(res.nextState);
                  if (res.plotId) {
                    setSelectedPlotId(res.plotId);
                    setSubMode('build_new');
                  }
                }
              }}
              className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-extrabold cursor-pointer tabular-nums"
            >
              {evalRes
                ? `Kup działkę (${formatPLN(
                    useLoanForLand ? Math.round(evalRes.totalPricePln * 0.2) : evalRes.totalPricePln
                  )})`
                : 'Kup wybraną działkę'}
            </button>
          </div>

          <div className="space-y-1.5">
            <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
              Gotowe oferty gruntów w regionie
            </h4>
            {CURATED_LAND_OFFERS.map((offer) => (
              <div
                key={offer.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {offer.name}
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    {Math.round((offer.w * offer.h) / 42)} m² ·{' '}
                    {offer.hasDemolitionRuin ? 'Do rozbiórki (taniej)' : 'Czysty teren'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMapCenterX(offer.x);
                    setMapCenterY(offer.y);
                    setHasRuinFlag(offer.hasDemolitionRuin);
                    setCustomPlotName(offer.name);
                    onNotify(true, `Ustawiono podgląd na działce: ${offer.name}`);
                  }}
                  className="min-h-[38px] px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Pokaż na mapie
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= SUB-MODE 2: ZBUDUJ NOWY BUDYNEK ================= */}
      {subMode === 'build_new' && (
        <div className="space-y-3">
          {propState.plots.length === 0 ? (
            <div className="rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-3.5 space-y-2">
              <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                Najpierw kup własną działkę na mapie, aby zaprojektować i postawić nowy budynek!
              </p>
              <button
                type="button"
                onClick={() => setSubMode('buy_land')}
                className="min-h-[42px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Przejdź do zakupu działki
              </button>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  Wybierz działkę pod inwestycję
                </label>
                <select
                  value={selectedBuilderPlot?.id ?? ''}
                  onChange={(e) => setSelectedPlotId(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white"
                >
                  {propState.plots.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.areaM2} m² ·{' '}
                      {p.building ? `zajęta: ${p.building.name}` : p.hasDemolitionRuin ? 'ruina' : 'czysta'})
                    </option>
                  ))}
                </select>

                {selectedBuilderPlot?.hasDemolitionRuin && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = demolishPlotRuin(save, selectedBuilderPlot.id);
                      onNotify(res.ok, res.message);
                      if (res.ok) onUpdateSave(res.nextState);
                    }}
                    className="w-full min-h-[42px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    Rozbiórka starej zabudowy ({formatPLN(selectedBuilderPlot.demolitionCostPln)})
                  </button>
                )}

                {selectedBuilderPlot?.building && (
                  <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    Na wybranej działce stoi już obiekt „{selectedBuilderPlot.building.name}”. Wybierz wolną działkę lub kup kolejną.
                  </p>
                )}
              </div>

              {/* Blueprint selector */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['automotive', 'Motoryzacja (13)'],
                      ['warehouse', 'Magazyny (7)'],
                      ['commercial', 'Pozostałe (10)'],
                    ] as const
                  ).map(([cat, label]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setBlueprintCategory(cat);
                        const first = BUILDING_BLUEPRINTS.find((b) => b.category === cat);
                        if (first) {
                          setSelectedBlueprintId(first.id);
                          setBuildCfg((c) => ({
                            ...c,
                            roofHex: first.defaultRoofHex,
                            facadeHex: first.defaultFacadeHex,
                            floors: 1,
                          }));
                        }
                      }}
                      className={`min-h-[38px] px-1.5 rounded-lg text-[10.5px] font-bold cursor-pointer whitespace-nowrap ${
                        blueprintCategory === cat
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-1.5 max-h-[180px] overflow-y-auto pr-0.5">
                  {BUILDING_BLUEPRINTS.filter((b) => b.category === blueprintCategory).map((bp) => {
                    const selected = bp.id === selectedBlueprintId;
                    return (
                      <button
                        key={bp.id}
                        type="button"
                        onClick={() => {
                          setSelectedBlueprintId(bp.id);
                          setBuildCfg((c) => ({
                            ...c,
                            roofHex: bp.defaultRoofHex,
                            facadeHex: bp.defaultFacadeHex,
                            floors: Math.min(c.floors, bp.maxFloors),
                          }));
                        }}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                          selected
                            ? 'border-sky-600 bg-sky-50 dark:bg-sky-500/15'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {bp.emoji} {bp.name}
                          </div>
                          <div className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400 truncate tabular-nums">
                            {bp.baseAreaM2} m² · +{formatPLN(bp.baseDailyRevenuePln)}/d · {bp.baseBuildDays} dni
                          </div>
                        </div>
                        <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-300 shrink-0 tabular-nums">
                          {formatPLN(bp.baseBuildCostPln)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Architecture & Construction Quote */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
                <input
                  type="text"
                  value={buildingName}
                  onChange={(e) => setBuildingName(e.target.value)}
                  placeholder={`Nazwa budynku (domyślnie: ${activeBlueprint.name})`}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white"
                />

                <div className="grid grid-cols-3 gap-1.5">
                  {(['compact', 'standard', 'xl'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setBuildCfg((c) => ({ ...c, sizeScale: sz }))}
                      className={`min-h-[38px] rounded-lg border text-[11px] font-bold cursor-pointer ${
                        buildCfg.sizeScale === sz
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/20 text-sky-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {sz === 'compact' ? 'Kompakt' : sz === 'xl' ? 'XL +45%' : 'Standard'}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600 dark:text-slate-300 font-semibold">
                    Piętra (maks. {activeBlueprint.maxFloors}):
                  </span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: activeBlueprint.maxFloors }, (_, i) => i + 1).map((fl) => (
                      <button
                        key={fl}
                        type="button"
                        onClick={() => setBuildCfg((c) => ({ ...c, floors: fl }))}
                        className={`w-9 h-9 rounded-lg border font-mono font-bold cursor-pointer ${
                          buildCfg.floors === fl
                            ? 'border-sky-500 bg-sky-600 text-white'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {fl}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={rotatePlot}
                      className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 text-amber-600 dark:text-amber-300 font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      {rotationDeg}°
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                      Nawierzchnia
                    </span>
                    <select
                      value={buildCfg.surface}
                      onChange={(e) =>
                        setBuildCfg((c) => ({ ...c, surface: e.target.value as SurfaceKind }))
                      }
                      className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="kostka">Kostka brukowa</option>
                      <option value="asfalt">Asfalt drogowy</option>
                      <option value="beton">Płyta betonowa</option>
                      <option value="zwir">Utwardzony żwir</option>
                    </select>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                      Brama
                    </span>
                    <select
                      value={buildCfg.gateStyle}
                      onChange={(e) =>
                        setBuildCfg((c) => ({ ...c, gateStyle: e.target.value as GateStyle }))
                      }
                      className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="segmentowa">Segmentowa</option>
                      <option value="przesuwna">Przesuwna</option>
                      <option value="otwarta">Wjazd otwarty</option>
                    </select>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                      Okna i witryny
                    </span>
                    <select
                      value={buildCfg.windowStyle}
                      onChange={(e) =>
                        setBuildCfg((c) => ({ ...c, windowStyle: e.target.value as WindowStyle }))
                      }
                      className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="panoramic">Panoramiczne</option>
                      <option value="industrial">Przemysłowe</option>
                      <option value="classic">Klasyczne</option>
                      <option value="minimal">Minimalistyczne</option>
                    </select>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                      Wykonawca
                    </span>
                    <select
                      value={buildCfg.contractorMode}
                      onChange={(e) =>
                        setBuildCfg((c) => ({
                          ...c,
                          contractorMode: e.target.value as 'crew' | 'turnkey',
                        }))
                      }
                      className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="crew">Ekipa (taniej)</option>
                      <option value="turnkey">Pod klucz (-35% dni)</option>
                    </select>
                  </div>
                </div>

                {/* Colors */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                      Elewacja
                    </span>
                    <div className="flex gap-1">
                      {FACADE_PALETTE.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setBuildCfg((c) => ({ ...c, facadeHex: hex }))}
                          style={{ backgroundColor: hex }}
                          className={`w-6 h-6 rounded-md border-2 cursor-pointer ${
                            buildCfg.facadeHex === hex ? 'border-sky-500 scale-110' : 'border-slate-400 dark:border-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                      Dach
                    </span>
                    <div className="flex gap-1">
                      {ROOF_PALETTE.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setBuildCfg((c) => ({ ...c, roofHex: hex }))}
                          style={{ backgroundColor: hex }}
                          className={`w-6 h-6 rounded-md border-2 cursor-pointer ${
                            buildCfg.roofHex === hex ? 'border-sky-500 scale-110' : 'border-slate-400 dark:border-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Extras */}
                <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                  {(
                    [
                      ['hasFence', 'Ogrodzenie'],
                      ['hasLighting', 'Oświetlenie'],
                      ['hasCctv', 'Monitoring CCTV'],
                      ['hasAutoGate', 'Auto brama'],
                      ['hasSignage', 'Szyld LED'],
                      ['hasCustomerOffice', 'Biuro klienta'],
                      ['coveredParking', 'Zadaszenie'],
                      ['hasTicketMachine', 'Parkomat'],
                      ['hasBarrier', 'Szlaban'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setBuildCfg((c) => ({ ...c, [key]: !c[key] }))}
                      className={`min-h-[36px] px-2 rounded-lg border text-left font-semibold cursor-pointer ${
                        buildCfg[key]
                          ? 'border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-200'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {buildCfg[key] ? '✓ ' : '+ '}
                      {label}
                    </button>
                  ))}
                </div>

                {/* Quote box */}
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2.5 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Koszt całkowity:</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatPLN(currentQuote.totalCostPln)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Zaliczka startowa (40%):</span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                      {formatPLN(currentQuote.upfrontCostPln)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    <span>Transza: {formatPLN(currentQuote.dailyInstallmentPln)}/d</span>
                    <span>Czas: {currentQuote.buildDays} dni</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={
                    !selectedBuilderPlot ||
                    selectedBuilderPlot.hasDemolitionRuin ||
                    Boolean(selectedBuilderPlot.building)
                  }
                  onClick={() => {
                    if (!selectedBuilderPlot) return;
                    const res = startBuildingConstruction(
                      save,
                      selectedBuilderPlot.id,
                      activeBlueprint.id,
                      buildingName || activeBlueprint.name,
                      buildCfg,
                      rotationDeg
                    );
                    onNotify(res.ok, res.message);
                    if (res.ok) {
                      onUpdateSave(res.nextState);
                      onBuiltSuccess();
                    }
                  }}
                  className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-extrabold cursor-pointer tabular-nums"
                >
                  Rozpocznij budowę ({formatPLN(currentQuote.upfrontCostPln)})
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
