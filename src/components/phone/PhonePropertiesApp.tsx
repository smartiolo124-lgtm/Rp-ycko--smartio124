import React, { useMemo, useState } from 'react';
import {
  Building2,
  Car,
  Coins,
  Compass,
  DoorOpen,
  Hammer,
  MapPin,
  Package,
  ParkingCircle,
  RotateCw,
  Trash2,
  Users,
  Warehouse,
  Wrench,
} from 'lucide-react';
import { formatPLN } from '../../game/catalog';
import {
  acceptConsignmentInAutokomis,
  BUILDING_BLUEPRINTS,
  BuildingBlueprintId,
  BuildingCategory,
  BuildingCustomizationConfig,
  buyDealerStockCar,
  buyLandPlot,
  buyWalkInSellerCar,
  buyWarehouseEquipmentOrUpgrade,
  computeConstructionQuote,
  CURATED_LAND_OFFERS,
  demolishPlotRuin,
  EMPLOYEE_ROLE_SPECS,
  enableAutokomisFinancing,
  ensureCustomPropertyState,
  firePropertyEmployee,
  GateStyle,
  hirePropertyEmployee,
  LandPlacementCheckResult,
  listPlayerCarInAutokomis,
  PropertyEmployeeRole,
  renovateBuilding,
  repayPropertyInvestmentLoan,
  respondToAutokomisOffer,
  resumePausedConstruction,
  sellCustomProperty,
  setAutokomisListingPrice,
  signWarehouseContract,
  startBuildingConstruction,
  storeWarehouseGoods,
  SurfaceKind,
  takePropertyInvestmentLoan,
  toggleLeaseOutProperty,
  togglePropertyGate,
  updateParkingRates,
  upgradeBuildingLevel,
  WindowStyle,
} from '../../game/customPropertiesEngine';
import type { SaveGame } from '../../game/types';
import { TopDownMapBuilderCanvas } from '../TopDownMapBuilderCanvas';

type PropertyTabId =
  | 'buy_land'
  | 'builder'
  | 'my_properties'
  | 'autokomis'
  | 'warehouse'
  | 'parking'
  | 'staff'
  | 'finance';

interface PhonePropertiesAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  playerPos?: { x: number; y: number } | null;
}

const TABS: Array<{ id: PropertyTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'buy_land', label: 'Kup działkę', icon: MapPin },
  { id: 'builder', label: 'Tryb budowania', icon: Hammer },
  { id: 'my_properties', label: 'Moje obiekty', icon: Building2 },
  { id: 'autokomis', label: 'Autokomisy', icon: Car },
  { id: 'warehouse', label: 'Magazyny', icon: Warehouse },
  { id: 'parking', label: 'Parkingi', icon: ParkingCircle },
  { id: 'staff', label: 'Pracownicy', icon: Users },
  { id: 'finance', label: 'Finanse', icon: Coins },
];

const FACADE_PALETTE = ['#e2e8f0', '#cbd5e1', '#fef3c7', '#1e293b', '#334155', '#fee2e2'];
const ROOF_PALETTE = ['#334155', '#0f172a', '#1e3a8a', '#b91c1c', '#065f46', '#ca8a04'];

const DEALER_BUY_CATALOG = [
  { idx: 0, label: 'Volkswagen Golf VII 1.6 TDI', wholesale: 42000, market: 54000 },
  { idx: 1, label: 'Audi A4 B9 2.0 TDI', wholesale: 78000, market: 96000 },
  { idx: 2, label: 'BMW Seria 3 G20 320d', wholesale: 112000, market: 138000 },
  { idx: 3, label: 'Toyota Corolla 1.8 Hybrid', wholesale: 68000, market: 84000 },
  { idx: 4, label: 'Mercedes-Benz E 220d W213', wholesale: 129000, market: 158000 },
  { idx: 5, label: 'Renault Clio V 1.0 TCe', wholesale: 36000, market: 47000 },
  { idx: 6, label: 'Porsche Cayenne E-Hybrid', wholesale: 285000, market: 349000 },
  { idx: 7, label: 'Skoda Octavia RS 2.0 TSI', wholesale: 98000, market: 126000 },
];

const PLOT_PRESET_SIZES = [
  { id: 's', label: 'Mała 240×170', w: 240, h: 170 },
  { id: 'm', label: 'Średnia 290×200', w: 290, h: 200 },
  { id: 'l', label: 'Duża 340×235', w: 340, h: 235 },
] as const;

export const PhonePropertiesApp: React.FC<PhonePropertiesAppProps> = ({
  save,
  onUpdateSave,
  playerPos,
}) => {
  const propState = useMemo(() => ensureCustomPropertyState(save), [save]);
  const [activeTab, setActiveTab] = useState<PropertyTabId>(
    propState.plots.length > 0 ? 'my_properties' : 'buy_land'
  );
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Map Land Picker State
  const [mapCenterX, setMapCenterX] = useState<number>(11280);
  const [mapCenterY, setMapCenterY] = useState<number>(11360);
  const [plotSizeIdx, setPlotSizeIdx] = useState<number>(1);
  const [rotationDeg, setRotationDeg] = useState<0 | 90 | 180 | 270>(0);
  const [customPlotName, setCustomPlotName] = useState<string>('');
  const [hasRuinFlag, setHasRuinFlag] = useState<boolean>(false);
  const [useLoanForLand, setUseLoanForLand] = useState<boolean>(false);
  const [evalRes, setEvalRes] = useState<LandPlacementCheckResult | null>(null);

  // Builder State
  const [selectedPlotId, setSelectedPlotId] = useState<string>(propState.plots[0]?.id ?? '');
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

  // Operational Sub-states
  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);
  const [selectedAkPlotId, setSelectedAkPlotId] = useState<string>('');
  const [priceEdits, setPriceEdits] = useState<Record<string, string>>({});
  const [counterEdits, setCounterEdits] = useState<Record<string, string>>({});
  const [playerCarAsk, setPlayerCarAsk] = useState<Record<string, string>>({});

  const [selectedWhPlotId, setSelectedWhPlotId] = useState<string>('');
  const [cargoName, setCargoName] = useState<string>('Części i palety handlowe');
  const [cargoPallets, setCargoPallets] = useState<string>('12');

  const [selectedPkPlotId, setSelectedPkPlotId] = useState<string>('');
  const [staffPlotId, setStaffPlotId] = useState<string>(propState.plots[0]?.id ?? '');
  const [staffRole, setStaffRole] = useState<PropertyEmployeeRole>('seller');

  const [loanAmount, setLoanAmount] = useState<number>(250000);
  const [loanPurpose, setLoanPurpose] = useState<string>('Rozbudowa działek i budowa hal');

  const bal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const activeSize = PLOT_PRESET_SIZES[plotSizeIdx] ?? PLOT_PRESET_SIZES[1];

  const notify = (res: { ok?: boolean; message: string; nextState?: SaveGame }) => {
    if (res.nextState) onUpdateSave(res.nextState);
    setNotice({ ok: res.ok ?? true, text: res.message });
  };

  const activeBlueprint =
    BUILDING_BLUEPRINTS.find((b) => b.id === selectedBlueprintId) ?? BUILDING_BLUEPRINTS[0];
  const currentQuote = useMemo(
    () => computeConstructionQuote(activeBlueprint, buildCfg),
    [activeBlueprint, buildCfg]
  );

  const autokomisPlots = useMemo(
    () => propState.plots.filter((p) => p.building?.status === 'active' && Boolean(p.building.autokomis)),
    [propState.plots]
  );
  const activeAkPlot =
    autokomisPlots.find((p) => p.id === selectedAkPlotId) ?? autokomisPlots[0] ?? null;

  const warehousePlots = useMemo(
    () => propState.plots.filter((p) => p.building?.status === 'active' && Boolean(p.building.warehouse)),
    [propState.plots]
  );
  const activeWhPlot =
    warehousePlots.find((p) => p.id === selectedWhPlotId) ?? warehousePlots[0] ?? null;

  const parkingPlots = useMemo(
    () => propState.plots.filter((p) => p.building?.status === 'active' && Boolean(p.building.parking)),
    [propState.plots]
  );
  const activePkPlot =
    parkingPlots.find((p) => p.id === selectedPkPlotId) ?? parkingPlots[0] ?? null;

  const selectedBuilderPlot =
    propState.plots.find((p) => p.id === selectedPlotId) ?? propState.plots[0] ?? null;

  const rotatePlot = () => {
    setRotationDeg((prev) => ((prev + 90) % 360) as 0 | 90 | 180 | 270);
  };

  const totalAssetValue = propState.plots.reduce((acc, p) => {
    const bVal = p.building ? Math.round(p.building.totalInvestedPln * 0.9) : 0;
    return acc + p.currentValuePln + bVal;
  }, 0);
  const totalDailyRev = propState.plots.reduce(
    (acc, p) => acc + (p.building?.lastRevenueDayPln ?? 0),
    0
  );
  const totalDailyExp = propState.plots.reduce(
    (acc, p) => acc + (p.building?.lastExpensesDayPln ?? 0),
    0
  );

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 select-none">
      {/* Header */}
      <div className="px-3 py-2.5 bg-slate-900 border-b border-slate-800 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-xs font-extrabold text-white truncate">Nieruchomości i budowa</h2>
            <p className="text-[10.5px] text-slate-400 truncate">
              {propState.plots.length} działek · Konto:{' '}
              <span className="font-mono font-bold text-emerald-400 tabular-nums">
                {formatPLN(bal)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('builder')}
            className="min-h-[36px] px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Compass className="w-3.5 h-3.5" />
            Mapa 2D
          </button>
        </div>

        {/* Horizontal 8-Tab Navigation Strip */}
        <div className="mt-2 flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[36px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors ${
                  active
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback Banner */}
      {notice && (
        <div
          className={`mx-3 mt-2 rounded-xl border px-3 py-2 text-[11px] font-semibold flex items-center justify-between gap-2 shrink-0 ${
            notice.ok
              ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200'
              : 'border-rose-500/45 bg-rose-950/50 text-rose-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* ================= 1. KUP DZIAŁKĘ ================= */}
        {activeTab === 'buy_land' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2.5">
              <h3 className="text-xs font-extrabold text-white">
                Wybierz działkę bezpośrednio na mapie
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
                        ? 'border-sky-500 bg-sky-500/20 text-white'
                        : 'border-slate-700 bg-slate-950 text-slate-300'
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
                placeholder="Nazwa Twojej działki (np. Autokomis Centrum)..."
                className="w-full min-h-[40px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white placeholder:text-slate-500"
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setHasRuinFlag((v) => !v)}
                  className={`min-h-[40px] rounded-xl border px-2 text-[11px] font-bold cursor-pointer ${
                    hasRuinFlag
                      ? 'border-amber-500 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 bg-slate-950 text-slate-300'
                  }`}
                >
                  {hasRuinFlag ? 'Teren z ruiną (-22% ceny)' : 'Pusta działka (czysta)'}
                </button>
                <button
                  type="button"
                  onClick={() => setUseLoanForLand((v) => !v)}
                  className={`min-h-[40px] rounded-xl border px-2 text-[11px] font-bold cursor-pointer ${
                    useLoanForLand
                      ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                      : 'border-slate-700 bg-slate-950 text-slate-300'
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
                    name: customPlotName || `Parcela ${evalRes?.districtLabel ?? 'Miasto'}`,
                    centerX: mapCenterX,
                    centerY: mapCenterY,
                    widthPx: activeSize.w,
                    heightPx: activeSize.h,
                    rotationDeg,
                    hasDemolitionRuin: hasRuinFlag,
                    useBankLoan: useLoanForLand,
                  });
                  notify(res);
                  if (res.ok && res.plotId) {
                    setSelectedPlotId(res.plotId);
                    setActiveTab('builder');
                  }
                }}
                className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-extrabold cursor-pointer"
              >
                {evalRes
                  ? `Kup działkę (${formatPLN(
                      useLoanForLand ? Math.round(evalRes.totalPricePln * 0.2) : evalRes.totalPricePln
                    )})`
                  : 'Kup wybraną działkę'}
              </button>
            </div>

            {/* Curated Land Zones */}
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-slate-300">
                Gotowe oferty gruntów w regionie
              </h3>
              {CURATED_LAND_OFFERS.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{offer.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {Math.round((offer.w * offer.h) / 42)} m² ·{' '}
                      {offer.hasDemolitionRuin ? 'Do rozbiórki (tańsza)' : 'Pusty grunt'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMapCenterX(offer.x);
                      setMapCenterY(offer.y);
                      setHasRuinFlag(offer.hasDemolitionRuin);
                      setCustomPlotName(offer.name);
                      setNotice({ ok: true, text: `Ustawiono podgląd na: ${offer.name}` });
                    }}
                    className="min-h-[38px] px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    Pokaż na mapie
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= 2. TRYB BUDOWANIA ================= */}
        {activeTab === 'builder' && (
          <div className="space-y-3">
            {propState.plots.length === 0 ? (
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-3 space-y-2 text-xs">
                <p className="font-bold text-amber-200">
                  Najpierw kup działkę, aby rozpocząć budowę obiektu!
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('buy_land')}
                  className="min-h-[42px] px-4 rounded-xl bg-amber-500 text-slate-950 font-extrabold cursor-pointer"
                >
                  Przejdź do zakupu działki na mapie
                </button>
              </div>
            ) : (
              <>
                {/* Plot selector */}
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2">
                  <label className="block text-[11px] font-bold text-slate-400">
                    Działka budowlana
                  </label>
                  <select
                    value={selectedBuilderPlot?.id ?? ''}
                    onChange={(e) => setSelectedPlotId(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white"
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
                      onClick={() => notify(demolishPlotRuin(save, selectedBuilderPlot.id))}
                      className="w-full min-h-[42px] rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      Wykonaj rozbiórkę starej zabudowy ({formatPLN(selectedBuilderPlot.demolitionCostPln)})
                    </button>
                  )}
                </div>

                {/* Blueprint Categories (30 Types) */}
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2.5">
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['automotive', 'Motoryzacyjne (13)'],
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
                        className={`min-h-[38px] px-1.5 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                          blueprintCategory === cat
                            ? 'bg-sky-600 text-white'
                            : 'bg-slate-950 border border-slate-800 text-slate-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 max-h-[185px] overflow-y-auto pr-1">
                    {BUILDING_BLUEPRINTS.filter((b) => b.category === blueprintCategory).map(
                      (bp) => {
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
                                ? 'border-sky-500 bg-sky-500/15'
                                : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">
                                {bp.emoji} {bp.name}
                              </div>
                              <div className="text-[10.5px] text-slate-400 truncate">
                                {bp.baseAreaM2} m² · +{formatPLN(bp.baseDailyRevenuePln)}/d · {bp.baseBuildDays} dni
                              </div>
                            </div>
                            <span className="font-mono text-xs font-bold text-amber-300 shrink-0 tabular-nums">
                              {formatPLN(bp.baseBuildCostPln)}
                            </span>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Architecture, Floors, Surface & Equipment Configurator */}
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2.5">
                  <input
                    type="text"
                    value={buildingName}
                    onChange={(e) => setBuildingName(e.target.value)}
                    placeholder={`Własna nazwa (domyślnie: ${activeBlueprint.name})`}
                    className="w-full min-h-[40px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white placeholder:text-slate-500"
                  />

                  {/* Size, Floors, Rotation */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['compact', 'standard', 'xl'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setBuildCfg((c) => ({ ...c, sizeScale: sz }))}
                        className={`min-h-[38px] rounded-lg border text-[11px] font-bold cursor-pointer ${
                          buildCfg.sizeScale === sz
                            ? 'border-sky-500 bg-sky-500/20 text-white'
                            : 'border-slate-800 bg-slate-950 text-slate-300'
                        }`}
                      >
                        {sz === 'compact' ? 'Kompakt -20%' : sz === 'xl' ? 'XL +45%' : 'Standard'}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-300 font-semibold">
                      Kondygnacje (maks. {activeBlueprint.maxFloors}):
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
                              : 'border-slate-800 bg-slate-950 text-slate-300'
                          }`}
                        >
                          {fl}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={rotatePlot}
                        className="h-9 px-2.5 rounded-lg border border-slate-700 bg-slate-950 text-amber-300 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        {rotationDeg}°
                      </button>
                    </div>
                  </div>

                  {/* Surface, Gate & Window Style */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[10px] text-slate-400 mb-1">Nawierzchnia placu</span>
                      <select
                        value={buildCfg.surface}
                        onChange={(e) =>
                          setBuildCfg((c) => ({ ...c, surface: e.target.value as SurfaceKind }))
                        }
                        className="w-full min-h-[38px] rounded-lg border border-slate-700 bg-slate-950 px-2 text-xs text-white"
                      >
                        <option value="kostka">Kostka brukowa</option>
                        <option value="asfalt">Asfalt drogowy</option>
                        <option value="beton">Płyta betonowa</option>
                        <option value="zwir">Utwardzony żwir</option>
                      </select>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400 mb-1">Rodzaj bram</span>
                      <select
                        value={buildCfg.gateStyle}
                        onChange={(e) =>
                          setBuildCfg((c) => ({ ...c, gateStyle: e.target.value as GateStyle }))
                        }
                        className="w-full min-h-[38px] rounded-lg border border-slate-700 bg-slate-950 px-2 text-xs text-white"
                      >
                        <option value="segmentowa">Brama segmentowa</option>
                        <option value="przesuwna">Brama przesuwna</option>
                        <option value="otwarta">Wjazd otwarty</option>
                      </select>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400 mb-1">Okna i witryny</span>
                      <select
                        value={buildCfg.windowStyle}
                        onChange={(e) =>
                          setBuildCfg((c) => ({
                            ...c,
                            windowStyle: e.target.value as WindowStyle,
                          }))
                        }
                        className="w-full min-h-[38px] rounded-lg border border-slate-700 bg-slate-950 px-2 text-xs text-white"
                      >
                        <option value="panoramic">Witryny panoramiczne</option>
                        <option value="industrial">Świetliki przemysłowe</option>
                        <option value="classic">Okna klasyczne</option>
                        <option value="minimal">Minimalistyczne</option>
                      </select>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400 mb-1">Wykonawca</span>
                      <select
                        value={buildCfg.contractorMode}
                        onChange={(e) =>
                          setBuildCfg((c) => ({
                            ...c,
                            contractorMode: e.target.value as 'crew' | 'turnkey',
                          }))
                        }
                        className="w-full min-h-[38px] rounded-lg border border-slate-700 bg-slate-950 px-2 text-xs text-white"
                      >
                        <option value="crew">Ekipa budowlana (taniej)</option>
                        <option value="turnkey">Pod klucz (-35% czasu)</option>
                      </select>
                    </div>
                  </div>

                  {/* Facade & Roof Colors */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[10px] text-slate-400 mb-1">Elewacja</span>
                      <div className="flex gap-1">
                        {FACADE_PALETTE.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setBuildCfg((c) => ({ ...c, facadeHex: hex }))}
                            style={{ backgroundColor: hex }}
                            className={`w-6 h-6 rounded-md border-2 cursor-pointer ${
                              buildCfg.facadeHex === hex ? 'border-sky-400 scale-110' : 'border-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400 mb-1">Dach</span>
                      <div className="flex gap-1">
                        {ROOF_PALETTE.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setBuildCfg((c) => ({ ...c, roofHex: hex }))}
                            style={{ backgroundColor: hex }}
                            className={`w-6 h-6 rounded-md border-2 cursor-pointer ${
                              buildCfg.roofHex === hex ? 'border-sky-400 scale-110' : 'border-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Infrastructure Extras */}
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    {(
                      [
                        ['hasFence', 'Ogrodzenie terenu'],
                        ['hasLighting', 'Oświetlenie placu'],
                        ['hasCctv', 'Monitoring CCTV'],
                        ['hasAutoGate', 'Automatyczna brama'],
                        ['hasSignage', 'Szyld / Reklama LED'],
                        ['hasCustomerOffice', 'Biuro obsługi klienta'],
                        ['coveredParking', 'Zadaszone miejsca'],
                        ['hasTicketMachine', 'Parkomat / Bilety'],
                        ['hasBarrier', 'Szlaban wjazdowy'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setBuildCfg((c) => ({ ...c, [key]: !c[key] }))}
                        className={`min-h-[36px] px-2 rounded-lg border text-left font-semibold cursor-pointer ${
                          buildCfg[key]
                            ? 'border-emerald-500/50 bg-emerald-950/35 text-emerald-200'
                            : 'border-slate-800 bg-slate-950 text-slate-400'
                        }`}
                      >
                        {buildCfg[key] ? '✓ ' : '+ '}
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Quote & Start CTA */}
                  <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Koszt całkowity:</span>
                      <span className="font-mono font-bold text-white tabular-nums">
                        {formatPLN(currentQuote.totalCostPln)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Zaliczka na start (40%):</span>
                      <span className="font-mono font-bold text-amber-400 tabular-nums">
                        {formatPLN(currentQuote.upfrontCostPln)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Transza dzienna: {formatPLN(currentQuote.dailyInstallmentPln)}</span>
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
                      notify(res);
                      if (res.ok) setActiveTab('my_properties');
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-extrabold cursor-pointer"
                  >
                    Rozpocznij budowę ({formatPLN(currentQuote.upfrontCostPln)})
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* ================= 3. MOJE NIERUCHOMOŚCI ================= */}
        {activeTab === 'my_properties' && (
          <div className="space-y-2.5">
            {propState.plots.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-center space-y-2">
                <p className="text-xs text-slate-400">Nie posiadasz jeszcze żadnej działki.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('buy_land')}
                  className="min-h-[42px] px-4 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
                >
                  Kup pierwszą działkę na mapie
                </button>
              </div>
            ) : (
              propState.plots.map((plot) => {
                const b = plot.building;
                const bp = b ? BUILDING_BLUEPRINTS.find((x) => x.id === b.blueprintId) : null;
                return (
                  <div
                    key={plot.id}
                    className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white truncate">
                          {bp ? `${bp.emoji} ${b?.name}` : `📐 ${plot.name}`}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {plot.districtLabel} · {plot.areaM2} m² · Droga {plot.roadAccessScore}/100
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold text-emerald-400 tabular-nums shrink-0">
                        {b ? `+${formatPLN(b.lastRevenueDayPln)}/d` : 'Wolny grunt'}
                      </span>
                    </div>

                    {!b && (
                      <div className="flex gap-2">
                        {plot.hasDemolitionRuin && (
                          <button
                            type="button"
                            onClick={() => notify(demolishPlotRuin(save, plot.id))}
                            className="min-h-[38px] flex-1 rounded-lg bg-amber-600 text-slate-950 text-[11px] font-bold cursor-pointer"
                          >
                            Rozbiórka ({formatPLN(plot.demolitionCostPln)})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPlotId(plot.id);
                            setActiveTab('builder');
                          }}
                          className="min-h-[38px] flex-1 rounded-lg bg-sky-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Zaprojektuj budynek
                        </button>
                      </div>
                    )}

                    {b && b.status !== 'active' && (
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[11px] font-semibold">
                          <span className={b.status === 'paused_funds' ? 'text-rose-400' : 'text-amber-300'}>
                            {b.status === 'paused_funds' ? 'Wstrzymana (brak środków)' : 'W budowie'}
                          </span>
                          <span className="font-mono tabular-nums">
                            {b.buildProgressDays}/{b.buildTotalDays} dni
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-amber-400"
                            style={{
                              width: `${Math.round((b.buildProgressDays / Math.max(1, b.buildTotalDays)) * 100)}%`,
                            }}
                          />
                        </div>
                        {b.status === 'paused_funds' && (
                          <button
                            type="button"
                            onClick={() => notify(resumePausedConstruction(save, plot.id))}
                            className="w-full min-h-[38px] rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Wznów budowę
                          </button>
                        )}
                      </div>
                    )}

                    {b && b.status === 'active' && (
                      <div className="space-y-2">
                        <div className="text-[11px] text-slate-300">
                          Poziom {b.level}/4 · Stan {Math.round(b.conditionPct)}% ·{' '}
                          {b.leasedOut ? 'Wynajęty najemcy' : 'Zarząd własny'}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateSave(togglePropertyGate(save, plot.id));
                              setNotice({
                                ok: true,
                                text: b.gateOpen ? 'Brama zamknięta.' : 'Brama otwarta.',
                              });
                            }}
                            className="min-h-[38px] rounded-lg border border-slate-700 bg-slate-950 text-[11px] font-bold text-slate-200 inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <DoorOpen className="w-3.5 h-3.5" />
                            {b.gateOpen ? 'Zamknij bramę' : 'Otwórz bramę'}
                          </button>
                          <button
                            type="button"
                            onClick={() => notify(upgradeBuildingLevel(save, plot.id))}
                            disabled={b.level >= 4}
                            className="min-h-[38px] rounded-lg bg-sky-600 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Rozbuduj ({b.level}/4)
                          </button>
                          <button
                            type="button"
                            onClick={() => notify(renovateBuilding(save, plot.id))}
                            className="min-h-[38px] rounded-lg border border-slate-700 bg-slate-950 text-[11px] font-bold text-amber-300 inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                            Remont ({Math.round(b.conditionPct)}%)
                          </button>
                          <button
                            type="button"
                            onClick={() => notify(toggleLeaseOutProperty(save, plot.id))}
                            className="min-h-[38px] rounded-lg border border-slate-700 bg-slate-950 text-[11px] font-bold text-slate-200 cursor-pointer"
                          >
                            {b.leasedOut ? 'Zarządzaj sam' : 'Wynajmij obiekt'}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Sell Property with 2-click confirm */}
                    <div className="pt-1 border-t border-slate-800 flex justify-end">
                      {confirmSellId === plot.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmSellId(null)}
                            className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 text-[11px] font-bold text-slate-300 cursor-pointer"
                          >
                            Anuluj
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              notify(sellCustomProperty(save, plot.id));
                              setConfirmSellId(null);
                            }}
                            className="min-h-[34px] px-2.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Potwierdź sprzedaż
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmSellId(plot.id)}
                          className="min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold text-rose-400 hover:bg-rose-950/40 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Sprzedaj nieruchomość
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ================= 4. AUTOKOMISY ================= */}
        {activeTab === 'autokomis' && (
          <div className="space-y-3">
            {!activeAkPlot || !activeAkPlot.building?.autokomis ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-center space-y-2">
                <p className="text-xs text-slate-400">
                  Nie masz jeszcze aktywnego autokomisu ani salonu. Wybuduj go w Trybie Budowania.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBlueprintCategory('automotive');
                    setSelectedBlueprintId('moto_autokomis');
                    setActiveTab('builder');
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
                >
                  Zaprojektuj Autokomis
                </button>
              </div>
            ) : (
              (() => {
                const ak = activeAkPlot.building!.autokomis!;
                return (
                  <>
                    <select
                      value={activeAkPlot.id}
                      onChange={(e) => setSelectedAkPlotId(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs text-white"
                    >
                      {autokomisPlots.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.building?.name} ({p.building?.autokomis?.listings.length}/
                          {p.building?.autokomis?.displaySpots} miejsc)
                        </option>
                      ))}
                    </select>

                    {/* Stats + Financing Toggle */}
                    <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white">
                          Sprzedane: {ak.carsSoldCount} · Obrót: {formatPLN(ak.totalSalesVolumePln)}
                        </span>
                        <span className="font-mono text-sky-400">
                          {ak.listings.length}/{ak.displaySpots} miejsc
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => notify(acceptConsignmentInAutokomis(save, activeAkPlot.id))}
                          className="min-h-[40px] rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                        >
                          + Przyjmij auto w komis (12%)
                        </button>
                        {!ak.financingEnabled ? (
                          <button
                            type="button"
                            onClick={() => notify(enableAutokomisFinancing(save, activeAkPlot.id))}
                            className="min-h-[40px] rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold cursor-pointer"
                          >
                            Włącz raty / kredyt (45k zł)
                          </button>
                        ) : (
                          <div className="min-h-[40px] rounded-lg border border-emerald-500/40 bg-emerald-950/30 text-emerald-300 text-[11px] font-bold flex items-center justify-center">
                            Finansowanie aktywne
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Buy Wholesale Dealer Stock */}
                    <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2">
                      <h4 className="text-xs font-extrabold text-white">
                        Giełda hurtowa — kup auta na plac
                      </h4>
                      <div className="space-y-1.5 max-h-[160px] overflow-y-auto">
                        {DEALER_BUY_CATALOG.map((car) => (
                          <div
                            key={car.idx}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950 p-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold truncate">{car.label}</div>
                              <div className="text-[10.5px] text-slate-400">
                                Hurt: {formatPLN(car.wholesale)} → Rynek: {formatPLN(car.market)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                notify(buyDealerStockCar(save, activeAkPlot.id, car.idx))
                              }
                              className="min-h-[36px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer shrink-0"
                            >
                              Kup
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* List Player's Own Car */}
                    {(save.ownedCars || []).length > 0 && (
                      <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2">
                        <h4 className="text-xs font-extrabold text-white">
                          Wystaw własne auto na placu
                        </h4>
                        {(save.ownedCars || []).map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 p-2 text-xs"
                          >
                            <span className="flex-1 font-semibold truncate">
                              {c.config.brand} {c.config.modelName} ({c.year})
                            </span>
                            <input
                              type="number"
                              value={playerCarAsk[c.id] ?? String(c.currentValue || c.purchasePrice)}
                              onChange={(e) =>
                                setPlayerCarAsk((prev) => ({ ...prev, [c.id]: e.target.value }))
                              }
                              className="w-24 min-h-[36px] rounded-lg border border-slate-700 bg-slate-900 px-2 font-mono text-xs"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                notify(
                                  listPlayerCarInAutokomis(
                                    save,
                                    activeAkPlot.id,
                                    c.id,
                                    Number(playerCarAsk[c.id]) || c.currentValue || 35000
                                  )
                                )
                              }
                              className="min-h-[36px] px-2.5 rounded-lg bg-sky-600 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Wystaw
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Current Cars on Lot */}
                    {ak.listings.length > 0 && (
                      <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2">
                        <h4 className="text-xs font-extrabold text-white">
                          Auta stojące aktualnie na placu ({ak.listings.length})
                        </h4>
                        {ak.listings.map((l) => (
                          <div
                            key={l.id}
                            className="rounded-lg border border-slate-800 bg-slate-950 p-2 space-y-1.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold truncate">
                                {l.brand} {l.modelName} ({l.year})
                              </span>
                              <span className="text-[10.5px] text-slate-400 shrink-0">
                                {l.source === 'consignment' ? 'Komis 12%' : `${l.mileageKm.toLocaleString('pl-PL')} km`}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                value={priceEdits[l.id] ?? String(l.askingPricePln)}
                                onChange={(e) =>
                                  setPriceEdits((prev) => ({ ...prev, [l.id]: e.target.value }))
                                }
                                className="flex-1 min-h-[36px] rounded-lg border border-slate-700 bg-slate-900 px-2 font-mono text-xs text-white"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const next = setAutokomisListingPrice(
                                    save,
                                    activeAkPlot.id,
                                    l.id,
                                    Number(priceEdits[l.id]) || l.askingPricePln
                                  );
                                  onUpdateSave(next);
                                  setNotice({ ok: true, text: 'Zaktualizowano cenę pojazdu na placu.' });
                                }}
                                className="min-h-[36px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer"
                              >
                                Zmień cenę
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Pending Client Offers & Negotiations */}
                    {ak.pendingClientOffers.length > 0 && (
                      <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2">
                        <h4 className="text-xs font-extrabold text-emerald-400">
                          Klienci zainteresowani zakupem ({ak.pendingClientOffers.length})
                        </h4>
                        {ak.pendingClientOffers.map((offer) => (
                          <div
                            key={offer.id}
                            className="rounded-lg border border-slate-800 bg-slate-950 p-2.5 space-y-1.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-white truncate">
                                {offer.clientName} · {offer.carLabel}
                              </span>
                              <span className="font-mono font-bold text-emerald-400 shrink-0">
                                {formatPLN(offer.offeredPricePln)}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400">
                              {offer.questionText}{' '}
                              {offer.financingRequested ? '(Prośba o raty)' : '(Gotówka)'}
                            </p>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  notify(
                                    respondToAutokomisOffer(
                                      save,
                                      activeAkPlot.id,
                                      offer.id,
                                      'accept'
                                    )
                                  )
                                }
                                className="min-h-[38px] px-3 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Sprzedaj
                              </button>
                              <input
                                type="number"
                                placeholder="Kontroferta"
                                value={counterEdits[offer.id] ?? ''}
                                onChange={(e) =>
                                  setCounterEdits((prev) => ({
                                    ...prev,
                                    [offer.id]: e.target.value,
                                  }))
                                }
                                className="flex-1 min-h-[38px] rounded-lg border border-slate-700 bg-slate-900 px-2 font-mono text-xs"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  notify(
                                    respondToAutokomisOffer(
                                      save,
                                      activeAkPlot.id,
                                      offer.id,
                                      'counter',
                                      Number(counterEdits[offer.id]) ||
                                        Math.round(
                                          (offer.askingPricePln + offer.offeredPricePln) / 2
                                        )
                                    )
                                  )
                                }
                                className="min-h-[38px] px-2.5 rounded-lg bg-sky-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Negocjuj
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  notify(
                                    respondToAutokomisOffer(
                                      save,
                                      activeAkPlot.id,
                                      offer.id,
                                      'reject'
                                    )
                                  )
                                }
                                className="min-h-[38px] px-2 rounded-lg bg-rose-900/60 text-rose-200 text-[11px] font-bold cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Walk-in Sellers */}
                    {ak.walkInSellers.length > 0 && (
                      <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2">
                        <h4 className="text-xs font-extrabold text-amber-300">
                          Klienci chcący sprzedać Ci auto (odkup)
                        </h4>
                        {ak.walkInSellers.map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950 p-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold truncate">
                                {s.brand} {s.modelName} ({s.year})
                              </div>
                              <div className="text-[10.5px] text-slate-400">
                                {s.sellerName} chce {formatPLN(s.sellerAskPln)} · Wycena{' '}
                                {formatPLN(s.estimatedMarketPln)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                notify(buyWalkInSellerCar(save, activeAkPlot.id, s.id))
                              }
                              className="min-h-[36px] px-3 rounded-lg bg-amber-600 text-slate-950 text-[11px] font-bold cursor-pointer shrink-0"
                            >
                              Odkup
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()
            )}
          </div>
        )}

        {/* ================= 5. MAGAZYNY I HALE ================= */}
        {activeTab === 'warehouse' && (
          <div className="space-y-3">
            {!activeWhPlot || !activeWhPlot.building?.warehouse ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-center space-y-2">
                <p className="text-xs text-slate-400">
                  Brak ukończonych magazynów i hal logistycznych.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBlueprintCategory('warehouse');
                    setSelectedBlueprintId('wh_small');
                    setActiveTab('builder');
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
                >
                  Wybuduj magazyn
                </button>
              </div>
            ) : (
              (() => {
                const wh = activeWhPlot.building!.warehouse!;
                return (
                  <>
                    <select
                      value={activeWhPlot.id}
                      onChange={(e) => setSelectedWhPlotId(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs text-white"
                    >
                      {warehousePlots.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.building?.name} ({p.building?.warehouse?.capacityM2} m²)
                        </option>
                      ))}
                    </select>

                    <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2.5 text-xs">
                      <div className="flex justify-between font-bold">
                        <span>Powierzchnia: {wh.capacityM2} m²</span>
                        <span className="text-amber-300">
                          Wózki: {wh.forklifts} · Regały: {wh.racks}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            notify(
                              buyWarehouseEquipmentOrUpgrade(save, activeWhPlot.id, 'forklift')
                            )
                          }
                          className="min-h-[40px] rounded-lg bg-slate-800 hover:bg-slate-700 font-bold cursor-pointer"
                        >
                          + Wózek widłowy (42k zł)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            notify(buyWarehouseEquipmentOrUpgrade(save, activeWhPlot.id, 'rack'))
                          }
                          className="min-h-[40px] rounded-lg bg-slate-800 hover:bg-slate-700 font-bold cursor-pointer"
                        >
                          + Regały +80m² (18.5k zł)
                        </button>
                      </div>

                      {/* Rent out m2 */}
                      <div className="space-y-1">
                        <div className="text-[11px] text-slate-400">
                          Wynajem firmom zewnętrznym: {wh.rentedOutM2}/{wh.capacityM2} m² (
                          {formatPLN(wh.rentedOutM2 * wh.rentRatePerM2Daily)}/d)
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {[0, 0.25, 0.5, 1].map((ratio) => (
                            <button
                              key={ratio}
                              type="button"
                              onClick={() =>
                                notify(
                                  buyWarehouseEquipmentOrUpgrade(
                                    save,
                                    activeWhPlot.id,
                                    'rent_m2',
                                    Math.round(wh.capacityM2 * ratio)
                                  )
                                )
                              }
                              className="min-h-[36px] rounded-lg border border-slate-700 bg-slate-950 text-[11px] font-bold cursor-pointer"
                            >
                              {Math.round(ratio * 100)}%
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Store Own Cargo */}
                    <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2 text-xs">
                      <h4 className="font-extrabold text-white inline-flex items-center gap-1.5">
                        <Package className="w-4 h-4 text-sky-400" />
                        Przechowuj własne towary ({wh.storedItems.length} partii)
                      </h4>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={cargoName}
                          onChange={(e) => setCargoName(e.target.value)}
                          className="flex-1 min-h-[38px] rounded-lg border border-slate-700 bg-slate-950 px-2"
                        />
                        <input
                          type="number"
                          value={cargoPallets}
                          onChange={(e) => setCargoPallets(e.target.value)}
                          className="w-16 min-h-[38px] rounded-lg border border-slate-700 bg-slate-950 px-2 font-mono"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            notify(
                              storeWarehouseGoods(
                                save,
                                activeWhPlot.id,
                                cargoName,
                                Math.max(1, Number(cargoPallets) || 1)
                              )
                            )
                          }
                          className="min-h-[38px] px-3 rounded-lg bg-sky-600 font-bold cursor-pointer"
                        >
                          Złóż
                        </button>
                      </div>
                    </div>

                    {/* Logistics Contracts */}
                    <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2 text-xs">
                      <h4 className="font-extrabold text-white">
                        Kontrakty logistyczne i dostawy ciężarówek
                      </h4>
                      {wh.contracts.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-lg border border-slate-800 bg-slate-950 p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-bold truncate">{c.clientCompany}</div>
                            <div className="text-[10.5px] text-slate-400 truncate">
                              {c.cargoLabel} · {formatPLN(c.dailyPayoutPln)}/d ·{' '}
                              {c.status === 'active'
                                ? `Aktywny (${c.daysCompleted}/${c.daysTotal} dni)`
                                : `${c.daysTotal} dni`}
                            </div>
                          </div>
                          {c.status === 'available' ? (
                            <button
                              type="button"
                              onClick={() =>
                                notify(signWarehouseContract(save, activeWhPlot.id, c.id))
                              }
                              className="min-h-[36px] px-3 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer shrink-0"
                            >
                              Podpisz
                            </button>
                          ) : (
                            <span className="text-[11px] font-bold text-emerald-400 shrink-0">
                              Dostawy trwa
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                );
              })()
            )}
          </div>
        )}

        {/* ================= 6. PARKINGI ================= */}
        {activeTab === 'parking' && (
          <div className="space-y-3">
            {!activePkPlot || !activePkPlot.building?.parking ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-center space-y-2">
                <p className="text-xs text-slate-400">
                  Nie posiadasz jeszcze komercyjnego parkingu ani bazy.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBlueprintCategory('automotive');
                    setSelectedBlueprintId('moto_parking_guarded');
                    setActiveTab('builder');
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
                >
                  Wybuduj parking strzeżony
                </button>
              </div>
            ) : (
              (() => {
                const pk = activePkPlot.building!.parking!;
                return (
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-3 text-xs">
                    <select
                      value={activePkPlot.id}
                      onChange={(e) => setSelectedPkPlotId(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white"
                    >
                      {parkingPlots.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.building?.name} ({p.building?.parking?.occupiedSpots}/
                          {p.building?.parking?.totalSpots})
                        </option>
                      ))}
                    </select>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg bg-slate-950 border border-slate-800 p-2">
                        <div className="text-[10px] text-slate-400">Zajętość</div>
                        <div className="font-mono font-bold text-white">
                          {pk.occupiedSpots}/{pk.totalSpots}
                        </div>
                      </div>
                      <div className="rounded-lg bg-slate-950 border border-slate-800 p-2">
                        <div className="text-[10px] text-slate-400">Godzina</div>
                        <div className="font-mono font-bold text-emerald-400">
                          {pk.hourlyRatePln} zł
                        </div>
                      </div>
                      <div className="rounded-lg bg-slate-950 border border-slate-800 p-2">
                        <div className="text-[10px] text-slate-400">Doba</div>
                        <div className="font-mono font-bold text-sky-400">{pk.dailyRatePln} zł</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {(
                        [
                          ['hourlyRatePln', 'Stawka godzinowa (zł/h)', 2],
                          ['dailyRatePln', 'Stawka dobowa (zł/doba)', 10],
                          ['monthlyRatePln', 'Abonament miesięczny (zł/mies.)', 50],
                        ] as const
                      ).map(([field, label, step]) => (
                        <div key={field} className="flex items-center justify-between gap-2">
                          <span className="text-slate-300">{label}</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSave(
                                  updateParkingRates(save, activePkPlot.id, {
                                    [field]: Math.max(step, pk[field] - step),
                                  })
                                )
                              }
                              className="w-9 h-9 rounded-lg bg-slate-800 font-bold cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-16 text-center font-mono font-bold">
                              {pk[field]} zł
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSave(
                                  updateParkingRates(save, activePkPlot.id, {
                                    [field]: pk[field] + step,
                                  })
                                )
                              }
                              className="w-9 h-9 rounded-lg bg-slate-800 font-bold cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          ['allowPassenger', 'Osobowe'],
                          ['allowVans', 'Dostawcze'],
                          ['allowTrucks', 'Ciężarówki TIR'],
                          ['is24h', 'Otwarty 24/7'],
                        ] as const
                      ).map(([k, lbl]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() =>
                            onUpdateSave(
                              updateParkingRates(save, activePkPlot.id, { [k]: !pk[k] })
                            )
                          }
                          className={`min-h-[38px] rounded-lg border font-bold cursor-pointer ${
                            pk[k]
                              ? 'border-emerald-500/50 bg-emerald-950/35 text-emerald-200'
                              : 'border-slate-800 bg-slate-950 text-slate-400'
                          }`}
                        >
                          {pk[k] ? '✓ ' : '✕ '}
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        )}

        {/* ================= 7. PRACOWNICY ================= */}
        {activeTab === 'staff' && (
          <div className="space-y-3">
            {propState.plots.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">
                Kup najpierw działkę lub obiekt, aby zatrudnić personel.
              </p>
            ) : (
              <>
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2 text-xs">
                  <select
                    value={staffPlotId || propState.plots[0].id}
                    onChange={(e) => setStaffPlotId(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-slate-700 bg-slate-950 px-3"
                  >
                    {propState.plots.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.building?.name ?? p.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value as PropertyEmployeeRole)}
                    className="w-full min-h-[40px] rounded-xl border border-slate-700 bg-slate-950 px-3"
                  >
                    {(Object.keys(EMPLOYEE_ROLE_SPECS) as PropertyEmployeeRole[]).map((role) => {
                      const sp = EMPLOYEE_ROLE_SPECS[role];
                      return (
                        <option key={role} value={role}>
                          {sp.label} ({formatPLN(sp.monthlySalaryPln)}/m · +{sp.efficiencyPct}%)
                        </option>
                      );
                    })}
                  </select>

                  <p className="text-[11px] text-slate-400">
                    {EMPLOYEE_ROLE_SPECS[staffRole].desc}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      notify(
                        hirePropertyEmployee(
                          save,
                          staffPlotId || propState.plots[0].id,
                          staffRole
                        )
                      )
                    }
                    className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold cursor-pointer"
                  >
                    Zatrudnij pracownika
                  </button>
                </div>

                <div className="space-y-1.5">
                  {propState.employees.map((emp) => {
                    const roleSpec = EMPLOYEE_ROLE_SPECS[emp.role];
                    const plot = propState.plots.find((p) => p.id === emp.propertyId);
                    return (
                      <div
                        key={emp.id}
                        className="rounded-xl border border-slate-800 bg-slate-900 p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">
                            {emp.name} · {roleSpec.label}
                          </div>
                          <div className="text-[10.5px] text-slate-400 truncate">
                            {plot?.building?.name ?? plot?.name ?? 'Obiekt'} ·{' '}
                            {formatPLN(emp.monthlySalaryPln)}/mies.
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateSave(firePropertyEmployee(save, emp.id));
                            setNotice({ ok: true, text: `Zwolniono: ${emp.name}` });
                          }}
                          className="min-h-[34px] px-2.5 rounded-lg bg-rose-900/60 text-rose-200 text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          Zwolnij
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* ================= 8. FINANSE I INWESTYCJE ================= */}
        {activeTab === 'finance' && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
                <div className="text-[10.5px] text-slate-400">Wartość portfela</div>
                <div className="font-mono text-sm font-extrabold text-white tabular-nums mt-0.5">
                  {formatPLN(totalAssetValue)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
                <div className="text-[10.5px] text-slate-400">Bilans dobowy</div>
                <div className="font-mono text-sm font-extrabold text-emerald-400 tabular-nums mt-0.5">
                  +{formatPLN(totalDailyRev)} / -{formatPLN(totalDailyExp)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
                <div className="text-[10.5px] text-slate-400">Podatki zapłacone</div>
                <div className="font-mono font-bold text-amber-300 tabular-nums mt-0.5">
                  {formatPLN(propState.totalTaxesPaidPln)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
                <div className="text-[10.5px] text-slate-400">Media i utrzymanie</div>
                <div className="font-mono font-bold text-sky-300 tabular-nums mt-0.5">
                  {formatPLN(propState.totalUtilitiesPaidPln)}
                </div>
              </div>
            </div>

            {/* Take Investment Loan */}
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-2">
              <h4 className="font-extrabold text-white">Kredyt inwestycyjny (14% / 180 dni)</h4>
              <div className="grid grid-cols-4 gap-1">
                {[100000, 250000, 500000, 1000000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setLoanAmount(amt)}
                    className={`min-h-[36px] rounded-lg border font-mono text-[11px] font-bold cursor-pointer ${
                      loanAmount === amt
                        ? 'border-sky-500 bg-sky-600 text-white'
                        : 'border-slate-800 bg-slate-950 text-slate-300'
                    }`}
                  >
                    {amt >= 1000000 ? '1M' : `${amt / 1000}k`}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={loanPurpose}
                onChange={(e) => setLoanPurpose(e.target.value)}
                className="w-full min-h-[38px] rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-xs"
              />
              <button
                type="button"
                onClick={() => notify(takePropertyInvestmentLoan(save, loanAmount, loanPurpose))}
                className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold cursor-pointer"
              >
                Weź kredyt inwestycyjny (+{formatPLN(loanAmount)})
              </button>
            </div>

            {/* Active Loans */}
            {propState.investmentLoans.length > 0 && (
              <div className="space-y-1.5">
                <h4 className="font-bold text-slate-300">Aktywne kredyty</h4>
                {propState.investmentLoans.map((loan) => (
                  <div
                    key={loan.id}
                    className="rounded-xl border border-slate-800 bg-slate-900 p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">{loan.purpose}</div>
                      <div className="text-[10.5px] text-slate-400">
                        Pozostało: {formatPLN(loan.remainingPln)} · Rata:{' '}
                        {formatPLN(loan.dailyInstallmentPln)}/d
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => notify(repayPropertyInvestmentLoan(save, loan.id))}
                      className="min-h-[36px] px-2.5 rounded-lg bg-sky-600 text-white text-[11px] font-bold cursor-pointer shrink-0"
                    >
                      Spłać
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
