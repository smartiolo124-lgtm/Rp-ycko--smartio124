import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  MapPin,
  Plus,
  RefreshCw,
  RotateCw,
  Save,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import { formatPLN } from '../../game/catalog';
import {
  buildUnifiedMyVehiclesList,
  findNearestParkingSpotForPlayer,
  MyVehicleCategory,
  MyVehicleEntry,
  summonVehicleToNearestParking,
} from '../../game/myVehiclesService';
import { CustomVehicleSceneryConfig, SaveGame } from '../../game/types';
import {
  deleteVehiclePhoto,
  ensureVehiclePhotosPersisted,
  getAllVehiclePhotoSummaries,
  getVehiclePhotos,
  processVehiclePhotoFile,
  saveVehiclePhoto,
  VehiclePhotoRecord,
  VehiclePhotoSlot,
  VehiclePhotoSummary,
} from '../../game/vehiclePhotosDb';

interface PhoneMyVehiclesAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onAfterSummonToParking?: () => void;
}

type FilterTab = 'all' | MyVehicleCategory;

const FILTER_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: 'Wszystkie' },
  { id: 'purchased', label: 'Kupione' },
  { id: 'motorcycle', label: 'Motory' },
  { id: 'family', label: 'Rodzinne' },
  { id: 'stolen', label: 'Przejęte' },
];

function getCategoryLabel(cat: MyVehicleCategory): string {
  switch (cat) {
    case 'purchased':
      return 'Kupiony';
    case 'motorcycle':
      return 'Motocykl';
    case 'family':
      return 'Rodzinny';
    case 'stolen':
      return 'Przejęty';
  }
}

const VehiclePaintSilhouette: React.FC<{ paintHex: string; isMoto: boolean }> = ({
  paintHex,
  isMoto,
}) => (
  <svg
    viewBox="0 0 48 48"
    className="w-9 h-9 shrink-0"
    aria-hidden="true"
  >
    {isMoto ? (
      <g>
        <rect x="20" y="6" width="8" height="36" rx="4" fill="#1e293b" />
        <rect x="18" y="13" width="12" height="17" rx="5" fill={paintHex} stroke="#e2e8f0" strokeWidth="1.5" />
        <rect x="13" y="11" width="22" height="3" rx="1.5" fill="#94a3b8" />
        <rect x="21" y="21" width="6" height="8" rx="2" fill="#0f172a" />
      </g>
    ) : (
      <g>
        <rect x="12" y="5" width="24" height="38" rx="7" fill={paintHex} stroke="#cbd5e1" strokeWidth="1.5" />
        <rect x="15" y="13" width="18" height="8" rx="2.5" fill="#0f172a" fillOpacity="0.85" />
        <rect x="16" y="29" width="16" height="6" rx="2" fill="#0f172a" fillOpacity="0.8" />
        <rect x="16" y="21" width="16" height="7" rx="1.5" fill="#ffffff" fillOpacity="0.18" />
      </g>
    )}
  </svg>
);

const CockpitEmptyIllustration: React.FC = () => (
  <svg viewBox="0 0 120 72" className="w-20 h-12 text-slate-400 dark:text-slate-500" aria-hidden="true">
    <path
      d="M12 58 C18 28, 102 28, 108 58"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <circle cx="42" cy="48" r="14" fill="none" stroke="currentColor" strokeWidth="3" />
    <circle cx="42" cy="48" r="4" fill="currentColor" />
    <path d="M29 48 H55 M42 48 V61" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <rect x="68" y="39" width="28" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="M73 46 H86 M73 50 H81" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const TopDownEmptyIllustration: React.FC<{ paintHex: string }> = ({ paintHex }) => (
  <svg viewBox="0 0 120 72" className="w-20 h-12 text-slate-400 dark:text-slate-500" aria-hidden="true">
    <rect
      x="22"
      y="16"
      width="76"
      height="40"
      rx="13"
      fill={paintHex}
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="2.2"
    />
    <rect x="40" y="21" width="14" height="30" rx="3" fill="currentColor" fillOpacity="0.22" />
    <rect x="74" y="22" width="10" height="28" rx="2.5" fill="currentColor" fillOpacity="0.22" />
    <rect x="55" y="22" width="17" height="28" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export const PhoneMyVehiclesApp: React.FC<PhoneMyVehiclesAppProps> = ({
  save,
  onUpdateSave,
  onAfterSummonToParking,
}) => {
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [photoSummaries, setPhotoSummaries] = useState<Record<string, VehiclePhotoSummary>>({});
  const [vehiclePhotos, setVehiclePhotos] = useState<VehiclePhotoRecord[]>([]);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<VehiclePhotoSlot | null>(null);
  const [statusNotice, setStatusNotice] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<VehiclePhotoRecord | null>(null);

  const cockpitInputRef = useRef<HTMLInputElement | null>(null);
  const topDownInputRef = useRef<HTMLInputElement | null>(null);
  const extraInputRef = useRef<HTMLInputElement | null>(null);

  const fleet = useMemo(() => buildUnifiedMyVehiclesList(save), [save]);
  const nearestSpot = useMemo(() => findNearestParkingSpotForPlayer(save), [save]);

  const filteredFleet = useMemo(() => {
    if (activeFilter === 'all') return fleet;
    return fleet.filter((v) => v.category === activeFilter);
  }, [fleet, activeFilter]);

  const selectedVehicle = useMemo(
    () => (selectedVehicleId ? fleet.find((v) => v.id === selectedVehicleId) ?? null : null),
    [fleet, selectedVehicleId]
  );

  const refreshSummaries = async () => {
    const map = await getAllVehiclePhotoSummaries();
    setPhotoSummaries(map);
  };

  useEffect(() => {
    void refreshSummaries();
  }, [fleet.length]);

  useEffect(() => {
    if (!selectedVehicleId) {
      setVehiclePhotos([]);
      return;
    }
    let cancelled = false;
    setPhotosLoading(true);
    void getVehiclePhotos(selectedVehicleId).then((items) => {
      if (!cancelled) {
        setVehiclePhotos(items);
        setPhotosLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedVehicleId]);

  const cockpitPhoto = useMemo(
    () => vehiclePhotos.find((p) => p.slot === 'cockpit') ?? null,
    [vehiclePhotos]
  );
  const topDownPhoto = useMemo(
    () => vehiclePhotos.find((p) => p.slot === 'top_down') ?? null,
    [vehiclePhotos]
  );
  const extraPhotos = useMemo(
    () => vehiclePhotos.filter((p) => p.slot === 'extra'),
    [vehiclePhotos]
  );

  const selectedSceneryConfig: CustomVehicleSceneryConfig = useMemo(() => {
    if (!selectedVehicle) {
      return { cockpitApplied: false, topDownApplied: false, topDownRotationDeg: 0 };
    }
    return (
      save.customVehicleScenery?.[selectedVehicle.id] ?? {
        cockpitApplied: false,
        topDownApplied: false,
        topDownRotationDeg: 0,
      }
    );
  }, [save.customVehicleScenery, selectedVehicle]);

  const updateSelectedSceneryConfig = (
    vehicleId: string,
    updater: (prev: CustomVehicleSceneryConfig) => CustomVehicleSceneryConfig
  ) => {
    const prev = save.customVehicleScenery?.[vehicleId] ?? {
      cockpitApplied: false,
      topDownApplied: false,
      topDownRotationDeg: 0,
    };
    const nextCfg = updater(prev);
    onUpdateSave({
      ...save,
      customVehicleScenery: {
        ...(save.customVehicleScenery || {}),
        [vehicleId]: nextCfg,
      },
    });
  };

  const handleSummon = (entry: MyVehicleEntry) => {
    const res = summonVehicleToNearestParking(save, entry);
    if (!res.ok) {
      setStatusNotice({
        tone: 'err',
        text: res.error || 'Nie można podstawić tego pojazdu na parking.',
      });
      return;
    }
    onUpdateSave(res.nextState);
    if (res.nextState.selectedCarId) {
      setSelectedVehicleId((prev) =>
        prev === entry.id ? res.nextState.selectedCarId || prev : prev
      );
    }
    setStatusNotice({
      tone: 'ok',
      text:
        res.message ||
        `Pojazd ${entry.brand} ${entry.modelName} podstawiono na najbliższy parking.`,
    });
    onAfterSummonToParking?.();
  };

  const handleUploadFile = async (slot: VehiclePhotoSlot, file: File | undefined | null) => {
    if (!file || !selectedVehicle) return;
    setUploadingSlot(slot);
    setStatusNotice(null);
    try {
      const processed = await processVehiclePhotoFile(file);
      await saveVehiclePhoto({
        vehicleId: selectedVehicle.id,
        slot,
        dataUrl: processed.dataUrl,
        fileName: processed.fileName,
        width: processed.width,
        height: processed.height,
      });
      const updated = await getVehiclePhotos(selectedVehicle.id);
      setVehiclePhotos(updated);
      await refreshSummaries();

      if (slot === 'cockpit' || slot === 'top_down') {
        const autoRot: 0 | 90 | 180 | 270 =
          processed.height > processed.width ? 90 : 0;
        updateSelectedSceneryConfig(selectedVehicle.id, (prev) => ({
          ...prev,
          cockpitPhotoSaved: slot === 'cockpit' ? true : prev.cockpitPhotoSaved,
          topDownPhotoSaved: slot === 'top_down' ? true : prev.topDownPhotoSaved,
          topDownApplied: slot === 'top_down' ? true : prev.topDownApplied,
          topDownRotationDeg:
            slot === 'top_down' ? prev.topDownRotationDeg ?? autoRot : prev.topDownRotationDeg,
          savedPermanentlyAt: Date.now(),
        }));
      }

      const slotName =
        slot === 'cockpit'
          ? 'kokpitu'
          : slot === 'top_down'
            ? 'widoku z góry'
            : 'dodatkowe';
      setStatusNotice({
        tone: 'ok',
        text:
          slot === 'top_down'
            ? `Zapisano na stałe zdjęcie z góry dla ${selectedVehicle.brand} ${selectedVehicle.modelName}. Domyślny pojazd w scenerii został zastąpiony pojazdem ze zdjęcia.`
            : `Dodano i zapisano na stałe zdjęcie ${slotName} dla ${selectedVehicle.brand} ${selectedVehicle.modelName}. Kliknij „Zaimplementuj w scenerii”, aby użyć go podczas gry.`,
      });
    } catch (err) {
      setStatusNotice({
        tone: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Nie udało się zapisać zdjęcia. Spróbuj wybrać inny plik JPG, PNG lub WebP.',
      });
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSavePermanently = async () => {
    if (!selectedVehicle) return;
    await ensureVehiclePhotosPersisted(selectedVehicle.id);
    updateSelectedSceneryConfig(selectedVehicle.id, (prev) => ({
      ...prev,
      cockpitPhotoSaved: Boolean(cockpitPhoto),
      topDownPhotoSaved: Boolean(topDownPhoto),
      topDownApplied: Boolean(topDownPhoto) ? true : prev.topDownApplied,
      savedPermanentlyAt: Date.now(),
    }));
    setStatusNotice({
      tone: 'ok',
      text: topDownPhoto
        ? `Zapisano na stałe zdjęcia pojazdu ${selectedVehicle.brand} ${selectedVehicle.modelName} i zastąpiono domyślny model w scenerii pojazdem ze zdjęcia.`
        : `Zapisano na stałe wszystkie zdjęcia pojazdu ${selectedVehicle.brand} ${selectedVehicle.modelName} w pamięci gry i przeglądarki.`,
    });
  };

  const handleImplementInScenery = async () => {
    if (!selectedVehicle) return;
    if (!cockpitPhoto && !topDownPhoto) {
      setStatusNotice({
        tone: 'err',
        text: 'Dodaj najpierw zdjęcie kokpitu lub zdjęcie od góry pojazdu.',
      });
      return;
    }
    await ensureVehiclePhotosPersisted(selectedVehicle.id);
    updateSelectedSceneryConfig(selectedVehicle.id, (prev) => ({
      ...prev,
      cockpitApplied: Boolean(cockpitPhoto),
      topDownApplied: Boolean(topDownPhoto),
      cockpitPhotoSaved: Boolean(cockpitPhoto),
      topDownPhotoSaved: Boolean(topDownPhoto),
      savedPermanentlyAt: Date.now(),
    }));
    setStatusNotice({
      tone: 'ok',
      text: selectedVehicle.isSelectedActive
        ? `Zapisano i zaimplementowano w scenerii dla ${selectedVehicle.brand} ${selectedVehicle.modelName}! Wygląd pojazdu w grze został zaktualizowany.`
        : `Zapisano i zaimplementowano w scenerii! Kliknij poniżej „Postaw na najbliższym parkingu”, aby zobaczyć ${selectedVehicle.brand} ${selectedVehicle.modelName} w świecie gry.`,
    });
  };

  const handleToggleSlotScenery = async (slot: 'cockpit' | 'top_down') => {
    if (!selectedVehicle) return;
    await ensureVehiclePhotosPersisted(selectedVehicle.id);
    const nextCockpit =
      slot === 'cockpit' ? !selectedSceneryConfig.cockpitApplied : selectedSceneryConfig.cockpitApplied;
    const nextTopDown =
      slot === 'top_down' ? !selectedSceneryConfig.topDownApplied : selectedSceneryConfig.topDownApplied;
    updateSelectedSceneryConfig(selectedVehicle.id, (prev) => ({
      ...prev,
      cockpitApplied: slot === 'cockpit' ? nextCockpit : prev.cockpitApplied,
      topDownApplied: slot === 'top_down' ? nextTopDown : prev.topDownApplied,
      cockpitPhotoSaved: Boolean(cockpitPhoto),
      topDownPhotoSaved: Boolean(topDownPhoto),
      savedPermanentlyAt: Date.now(),
    }));
    const turnedOn = slot === 'cockpit' ? nextCockpit : nextTopDown;
    const slotLabel = slot === 'cockpit' ? 'Kokpit' : 'Widok od góry';
    setStatusNotice({
      tone: 'ok',
      text: turnedOn
        ? `${slotLabel} został zapisany i włączony w scenerii gry.`
        : `${slotLabel} został wyłączony w scenerii (zdjęcie pozostaje zapisane w galerii).`,
    });
  };

  const handleRotateTopDown = () => {
    if (!selectedVehicle) return;
    const cur = selectedSceneryConfig.topDownRotationDeg ?? 0;
    const next = (((cur + 90) % 360) as 0 | 90 | 180 | 270);
    updateSelectedSceneryConfig(selectedVehicle.id, (prev) => ({
      ...prev,
      topDownRotationDeg: next,
      savedPermanentlyAt: Date.now(),
    }));
  };

  const handleDeletePhoto = async (photo: VehiclePhotoRecord) => {
    if (!selectedVehicle) return;
    await deleteVehiclePhoto(photo.id);
    const updated = await getVehiclePhotos(selectedVehicle.id);
    setVehiclePhotos(updated);
    await refreshSummaries();
    if (photo.slot === 'cockpit' || photo.slot === 'top_down') {
      updateSelectedSceneryConfig(selectedVehicle.id, (prev) => ({
        ...prev,
        cockpitApplied: photo.slot === 'cockpit' ? false : prev.cockpitApplied,
        topDownApplied: photo.slot === 'top_down' ? false : prev.topDownApplied,
        cockpitPhotoSaved: photo.slot === 'cockpit' ? false : prev.cockpitPhotoSaved,
        topDownPhotoSaved: photo.slot === 'top_down' ? false : prev.topDownPhotoSaved,
        savedPermanentlyAt: Date.now(),
      }));
    }
    if (previewPhoto?.id === photo.id) {
      setPreviewPhoto(null);
    }
    setStatusNotice({
      tone: 'ok',
      text: 'Usunięto zdjęcie z galerii pojazdu.',
    });
  };

  const openPickerForSlot = (slot: VehiclePhotoSlot) => {
    if (slot === 'cockpit') cockpitInputRef.current?.click();
    else if (slot === 'top_down') topDownInputRef.current?.click();
    else extraInputRef.current?.click();
  };

  return (
    <div className="relative h-full flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Compact Sticky Top App Bar (~52px) */}
      <header className="sticky top-0 z-20 shrink-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 py-2.5">
        <div className="flex items-center justify-between gap-2 min-h-[32px]">
          {selectedVehicle ? (
            <button
              type="button"
              onClick={() => {
                setSelectedVehicleId(null);
                setPreviewPhoto(null);
              }}
              className="inline-flex items-center gap-1 min-h-[36px] pr-2 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:opacity-80 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              Lista aut
            </button>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <Car className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <h2 className="text-sm font-bold tracking-tight truncate">Moje Pojazdy</h2>
            </div>
          )}

          {selectedVehicle ? (
            <p className="text-xs font-semibold truncate text-slate-700 dark:text-slate-200">
              {selectedVehicle.brand} {selectedVehicle.modelName}
            </p>
          ) : (
            <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
              {fleet.length} szt.
            </span>
          )}
        </div>

        {/* Category Filter Tabs (only on list screen) */}
        {!selectedVehicle && (
          <div className="mt-2 flex items-center gap-1 overflow-x-auto pb-0.5">
            {FILTER_TABS.map((tab) => {
              const count =
                tab.id === 'all'
                  ? fleet.length
                  : fleet.filter((v) => v.category === tab.id).length;
              const isActive = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label} ({count})
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
        {/* Feedback Notice */}
        {statusNotice && (
          <div
            className={`rounded-xl border px-3 py-2 text-[11px] leading-snug flex items-start justify-between gap-2 ${
              statusNotice.tone === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
            }`}
          >
            <span>{statusNotice.text}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              aria-label="Zamknij komunikat"
              className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Nearest Parking Summary Line */}
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center gap-2 text-[11px]">
          <MapPin className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
              Najbliższy parking: {nearestSpot.label}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Odległość od Twojej pozycji: ~{nearestSpot.distanceMeters} m
            </p>
          </div>
        </div>

        {/* LIST SCREEN */}
        {!selectedVehicle && (
          <>
            {filteredFleet.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-2">
                <Car className="w-8 h-8 mx-auto text-slate-400" />
                <p className="text-sm font-semibold">Brak pojazdów w tej kategorii</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Kup auto w salonie lub na OLX, pożycz auto rodzinne albo przejmij pojazd na mieście, aby zarządzać nim tutaj.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 pb-4">
                {filteredFleet.map((entry) => {
                  const summary = photoSummaries[entry.id];
                  const isDisabled = Boolean(entry.unavailableReason);
                  return (
                    <div
                      key={entry.id}
                      className={`rounded-2xl border bg-white dark:bg-slate-900 overflow-hidden transition-colors ${
                        entry.isSelectedActive
                          ? 'border-sky-500/80 dark:border-sky-500/70'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setStatusNotice(null);
                          setSelectedVehicleId(entry.id);
                        }}
                        className="w-full text-left p-3 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer min-h-[68px]"
                      >
                        <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                          {summary?.previewDataUrl ? (
                            <img
                              src={summary.previewDataUrl}
                              alt={`${entry.brand} ${entry.modelName}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <VehiclePaintSilhouette
                              paintHex={entry.paintHex}
                              isMoto={entry.category === 'motorcycle'}
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold truncate text-slate-900 dark:text-white">
                              {entry.brand} {entry.modelName}
                            </p>
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </div>

                          {/* Zero-pill metadata line */}
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                            {entry.year} · {entry.plateNumber} · {getCategoryLabel(entry.category)}
                          </p>
                          <p className="text-[10.5px] text-slate-600 dark:text-slate-300 font-mono tabular-nums truncate">
                            Paliwo {entry.fuelPct}% · Stan {entry.techPct}% · {entry.hp} KM
                            {summary && summary.total > 0 ? ` · Zdjęcia: ${summary.total}` : ''}
                            {(save.customVehicleScenery?.[entry.id]?.cockpitApplied ||
                              save.customVehicleScenery?.[entry.id]?.topDownApplied)
                              ? ' · W scenerii'
                              : ''}
                          </p>
                          <p
                            className={`text-[10.5px] font-medium truncate ${
                              isDisabled
                                ? 'text-rose-600 dark:text-rose-400'
                                : entry.isSelectedActive
                                  ? 'text-sky-700 dark:text-sky-400'
                                  : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {entry.statusText}
                          </p>
                        </div>
                      </button>

                      {/* Divider + Quick Summon Action Button (>= 44px touch hitbox) */}
                      <div className="border-t border-slate-100 dark:border-slate-800 px-3 py-2 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/60">
                        <button
                          type="button"
                          onClick={() => {
                            setStatusNotice(null);
                            setSelectedVehicleId(entry.id);
                          }}
                          className="min-h-[40px] px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          Galeria zdjęć
                        </button>

                        <button
                          type="button"
                          disabled={isDisabled}
                          onClick={() => handleSummon(entry)}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          {entry.isSelectedActive ? 'Przestaw na parking' : 'Postaw na parkingu'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* DETAIL & PHOTO GALLERY SCREEN */}
        {selectedVehicle && (
          <div className="space-y-3 pb-2">
            {/* Vehicle Summary Card */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                  <VehiclePaintSilhouette
                    paintHex={selectedVehicle.paintHex}
                    isMoto={selectedVehicle.category === 'motorcycle'}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold truncate">
                    {selectedVehicle.brand} {selectedVehicle.modelName}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                    {selectedVehicle.year} · {selectedVehicle.plateNumber} · {selectedVehicle.bodyTypeLabel}
                  </p>
                  <p className="text-[11px] text-sky-700 dark:text-sky-400 font-medium truncate">
                    {selectedVehicle.statusText}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
                <div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">Paliwo</p>
                  <p className="text-xs font-mono font-bold tabular-nums">{selectedVehicle.fuelPct}%</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">Stan tech.</p>
                  <p className="text-xs font-mono font-bold tabular-nums">{selectedVehicle.techPct}%</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">Wartość</p>
                  <p className="text-xs font-mono font-bold tabular-nums">
                    {formatPLN(selectedVehicle.valuePln)}
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums text-center">
                Moc: {selectedVehicle.hp} KM · Przebieg: {selectedVehicle.mileageKm.toLocaleString('pl-PL')} km
              </p>
            </div>

            {/* Hidden File Inputs for JPG / PNG / WebP Device Uploads */}
            <input
              ref={cockpitInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                void handleUploadFile('cockpit', file);
              }}
            />
            <input
              ref={topDownInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                void handleUploadFile('top_down', file);
              }}
            />
            <input
              ref={extraInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                void handleUploadFile('extra', file);
              }}
            />

            {/* Vehicle Photo Gallery Section */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    Galeria zdjęć pojazdu
                  </h4>
                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    Dodaj własne zdjęcia z urządzenia (JPG, PNG, WebP)
                  </p>
                </div>
                {photosLoading && (
                  <span className="text-[10px] font-mono text-slate-400">Wczytywanie...</span>
                )}
              </div>

              {/* Dedicated Slot 1: Cockpit View */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Zdjęcie kokpitu
                  </span>
                  {cockpitPhoto && (
                    <span className="text-[10px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      Zapisano na stałe ·{' '}
                      {selectedSceneryConfig.cockpitApplied ? 'W scenerii ✓' : 'Galeria'}
                    </span>
                  )}
                </div>

                {cockpitPhoto ? (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-100 dark:bg-slate-950">
                    <button
                      type="button"
                      onClick={() => setPreviewPhoto(cockpitPhoto)}
                      className="relative block w-full h-36 cursor-pointer group"
                    >
                      <img
                        src={cockpitPhoto.dataUrl}
                        alt={`Kokpit: ${selectedVehicle.brand} ${selectedVehicle.modelName}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-2 right-2 rounded-lg bg-slate-950/75 text-white px-2 py-1 text-[10px] font-medium inline-flex items-center gap-1">
                        <ZoomIn className="w-3 h-3" />
                        Powiększ
                      </span>
                    </button>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-2 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                      <button
                        type="button"
                        onClick={() => void handleToggleSlotScenery('cockpit')}
                        className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          selectedSceneryConfig.cockpitApplied
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            : 'bg-sky-600 hover:bg-sky-500 text-white'
                        }`}
                      >
                        {selectedSceneryConfig.cockpitApplied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            W scenerii (Wyłącz)
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            Zastosuj w scenerii
                          </>
                        )}
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={uploadingSlot === 'cockpit'}
                          onClick={() => openPickerForSlot('cockpit')}
                          className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Zmień
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeletePhoto(cockpitPhoto)}
                          aria-label="Usuń zdjęcie kokpitu"
                          className="min-h-[38px] px-2.5 py-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={uploadingSlot === 'cockpit'}
                    onClick={() => openPickerForSlot('cockpit')}
                    className="w-full min-h-[112px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-800/70 p-3 flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer"
                  >
                    <CockpitEmptyIllustration />
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                      <ImagePlus className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      {uploadingSlot === 'cockpit'
                        ? 'Zapisywanie na stałe...'
                        : 'Dodaj zdjęcie kokpitu'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Deska rozdzielcza, kierownica i wnętrze
                    </span>
                  </button>
                )}
              </div>

              {/* Dedicated Slot 2: Top-Down View */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Zdjęcie od góry pojazdu
                  </span>
                  {topDownPhoto && (
                    <span className="text-[10px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      Zapisano na stałe ·{' '}
                      {selectedSceneryConfig.topDownApplied ? 'W scenerii ✓' : 'Galeria'}
                    </span>
                  )}
                </div>

                {topDownPhoto ? (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-100 dark:bg-slate-950">
                    <button
                      type="button"
                      onClick={() => setPreviewPhoto(topDownPhoto)}
                      className="relative block w-full h-36 cursor-pointer overflow-hidden bg-slate-200 dark:bg-slate-900"
                    >
                      <img
                        src={topDownPhoto.dataUrl}
                        alt={`Widok z góry: ${selectedVehicle.brand} ${selectedVehicle.modelName}`}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-contain transition-transform ${
                          (selectedSceneryConfig.topDownRotationDeg ?? 0) === 90
                            ? 'rotate-90'
                            : (selectedSceneryConfig.topDownRotationDeg ?? 0) === 180
                              ? 'rotate-180'
                              : (selectedSceneryConfig.topDownRotationDeg ?? 0) === 270
                                ? '-rotate-90'
                                : ''
                        }`}
                      />
                      <span className="absolute bottom-2 right-2 rounded-lg bg-slate-950/75 text-white px-2 py-1 text-[10px] font-medium inline-flex items-center gap-1">
                        <ZoomIn className="w-3 h-3" />
                        Powiększ
                      </span>
                    </button>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-2 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                      <button
                        type="button"
                        onClick={() => void handleToggleSlotScenery('top_down')}
                        className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          selectedSceneryConfig.topDownApplied
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            : 'bg-sky-600 hover:bg-sky-500 text-white'
                        }`}
                      >
                        {selectedSceneryConfig.topDownApplied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            W scenerii (Wyłącz)
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            Zastosuj w scenerii
                          </>
                        )}
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={handleRotateTopDown}
                          title="Obróć kierunek jazdy auta na mapie"
                          className="min-h-[38px] px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-mono inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                          {selectedSceneryConfig.topDownRotationDeg ?? 0}°
                        </button>
                        <button
                          type="button"
                          disabled={uploadingSlot === 'top_down'}
                          onClick={() => openPickerForSlot('top_down')}
                          className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Zmień
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeletePhoto(topDownPhoto)}
                          aria-label="Usuń zdjęcie od góry"
                          className="min-h-[38px] px-2.5 py-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={uploadingSlot === 'top_down'}
                    onClick={() => openPickerForSlot('top_down')}
                    className="w-full min-h-[112px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-800/70 p-3 flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer"
                  >
                    <TopDownEmptyIllustration paintHex={selectedVehicle.paintHex} />
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                      <ImagePlus className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      {uploadingSlot === 'top_down'
                        ? 'Zapisywanie na stałe...'
                        : 'Dodaj zdjęcie od góry'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Rzut dachu i sylwetki pojazdu z góry
                    </span>
                  </button>
                )}
              </div>

              {/* Save Permanently & Implement in Scenery Action Box */}
              {(cockpitPhoto || topDownPhoto) && (
                <div className="rounded-xl border border-sky-200 dark:border-sky-900/70 bg-sky-50/75 dark:bg-sky-950/35 p-3 space-y-2.5">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Zapis i wdrożenie w scenerii
                    </p>
                    <p className="text-[10.5px] text-slate-600 dark:text-slate-300 leading-snug">
                      Zdjęcia przypisane do tego pojazdu zapisują się na stałe. Wdróż je w scenerii, aby zobaczyć kokpit lub widok od góry podczas jazdy i parkowania.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSavePermanently()}
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Save className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>Zapisz na stałe</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleImplementInScenery()}
                      className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>Zaimplementuj w scenerii</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Additional Custom Photos Grid */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Dodatkowe ujęcia ({extraPhotos.length})
                  </span>
                  <button
                    type="button"
                    disabled={uploadingSlot === 'extra'}
                    onClick={() => openPickerForSlot('extra')}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Dodaj ujęcie
                  </button>
                </div>

                {extraPhotos.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {extraPhotos.map((ph) => (
                      <div
                        key={ph.id}
                        className="relative rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 aspect-square bg-slate-100 dark:bg-slate-950"
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewPhoto(ph)}
                          className="w-full h-full cursor-pointer"
                        >
                          <img
                            src={ph.dataUrl}
                            alt={ph.fileName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeletePhoto(ph)}
                          aria-label="Usuń zdjęcie"
                          className="absolute top-1 right-1 w-6 h-6 rounded-md bg-slate-950/75 text-white flex items-center justify-center hover:bg-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sticky Thumb-Zone Primary CTA on Vehicle Detail View */}
      {selectedVehicle && (
        <div className="shrink-0 p-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800">
          {selectedVehicle.unavailableReason ? (
            <p className="text-[11px] text-rose-600 dark:text-rose-400 text-center py-2">
              {selectedVehicle.unavailableReason}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => handleSummon(selectedVehicle)}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 active:scale-[0.99] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <MapPin className="w-4 h-4 shrink-0" />
              <span className="truncate">
                Postaw na najbliższym parkingu ({nearestSpot.distanceMeters} m)
              </span>
            </button>
          )}
        </div>
      )}

      {/* Fullscreen In-Phone Photo Lightbox */}
      {previewPhoto && (
        <div className="absolute inset-0 z-40 bg-slate-950/95 flex flex-col text-white">
          <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-800">
            <span className="text-xs font-semibold truncate">
              {previewPhoto.slot === 'cockpit'
                ? 'Zdjęcie kokpitu'
                : previewPhoto.slot === 'top_down'
                  ? 'Zdjęcie od góry pojazdu'
                  : previewPhoto.fileName}
            </span>
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              aria-label="Zamknij podgląd"
              className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 min-h-0 p-3 flex items-center justify-center">
            <img
              src={previewPhoto.dataUrl}
              alt={previewPhoto.fileName}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-full rounded-xl object-contain"
            />
          </div>
          <div className="p-3 border-t border-slate-800 flex items-center justify-between gap-2">
            {previewPhoto.slot !== 'extra' ? (
              <button
                type="button"
                onClick={() => {
                  const s = previewPhoto.slot;
                  setPreviewPhoto(null);
                  openPickerForSlot(s);
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Zmień zdjęcie
              </button>
            ) : (
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                {previewPhoto.width}×{previewPhoto.height}
              </span>
            )}
            <button
              type="button"
              onClick={() => void handleDeletePhoto(previewPhoto)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Usuń zdjęcie
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
