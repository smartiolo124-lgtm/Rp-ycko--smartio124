import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CarFront,
  CheckCircle2,
  AlertTriangle,
  Upload,
  X,
} from 'lucide-react';
import { resolveCarDescriptiveNames, type OwnedCar } from '../game/cars';
import type { CustomVehicleSceneryConfig, SaveGame } from '../game/types';
import {
  getCachedVehicleSceneryMedia,
  processVehiclePhotoFile,
  saveVehiclePhoto,
  type VehiclePhotoSlot,
} from '../game/vehiclePhotosDb';
import { VehicleCameraCaptureModal } from './VehicleCameraCaptureModal';

interface MissingVehiclePhotosPromptModalProps {
  save: SaveGame;
  car: OwnedCar;
  hasCockpitPhoto: boolean;
  hasTopDownPhoto: boolean;
  onUpdateSave: (next: SaveGame) => void;
  onPhotosUpdated: () => void;
  onClose: () => void;
}

const DEFAULT_SCENERY_CFG: CustomVehicleSceneryConfig = {
  cockpitApplied: false,
  topDownApplied: false,
  topDownRotationDeg: 0,
};

export const MissingVehiclePhotosPromptModal: React.FC<MissingVehiclePhotosPromptModalProps> = ({
  save,
  car,
  hasCockpitPhoto,
  hasTopDownPhoto,
  onUpdateSave,
  onPhotosUpdated,
  onClose,
}) => {
  const descriptive = useMemo(() => resolveCarDescriptiveNames(car.config), [car.config]);

  const initialMedia = useMemo(
    () =>
      getCachedVehicleSceneryMedia(car.id) ??
      (car.parentsVehicleId ? getCachedVehicleSceneryMedia(car.parentsVehicleId) : undefined),
    [car.id, car.parentsVehicleId]
  );

  const [brand, setBrand] = useState(car.config.brand || '');
  const [modelName, setModelName] = useState(car.config.modelName || '');
  const [yearInput, setYearInput] = useState(String(car.year || ''));
  const [colorName, setColorName] = useState(descriptive.paintName || '');
  const [colorHex, setColorHex] = useState(car.config.paintHex || '#334155');

  const [cockpitPreview, setCockpitPreview] = useState<string | null>(
    initialMedia?.cockpitDataUrl ?? null
  );
  const [topDownPreview, setTopDownPreview] = useState<string | null>(
    initialMedia?.topDownDataUrl ?? null
  );
  const [uploadingSlot, setUploadingSlot] = useState<'cockpit' | 'top_down' | null>(null);
  const [captureSlot, setCaptureSlot] = useState<'cockpit' | 'top_down' | null>(null);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const cockpitInputRef = useRef<HTMLInputElement | null>(null);
  const topDownInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setBrand(car.config.brand || '');
    setModelName(car.config.modelName || '');
    setYearInput(String(car.year || ''));
    setColorName(descriptive.paintName || '');
    setColorHex(car.config.paintHex || '#334155');
    const media =
      getCachedVehicleSceneryMedia(car.id) ??
      (car.parentsVehicleId ? getCachedVehicleSceneryMedia(car.parentsVehicleId) : undefined);
    setCockpitPreview(media?.cockpitDataUrl ?? null);
    setTopDownPreview(media?.topDownDataUrl ?? null);
  }, [car.id, car.parentsVehicleId, car.config.brand, car.config.modelName, car.year, car.config.paintHex, descriptive.paintName]);

  const effectiveHasCockpit = hasCockpitPhoto || Boolean(cockpitPreview);
  const effectiveHasTopDown = hasTopDownPhoto || Boolean(topDownPreview);
  const allPhotosPresent = effectiveHasCockpit && effectiveHasTopDown;

  const trimmedBrand = brand.trim();
  const trimmedModel = modelName.trim();
  const parsedYear = Number(yearInput.trim());
  const validYear =
    yearInput.trim().length === 4 &&
    Number.isInteger(parsedYear) &&
    parsedYear >= 1950 &&
    parsedYear <= 2035;
  const trimmedColor = colorName.trim();

  const missingMetaFields: string[] = [];
  if (!trimmedBrand) missingMetaFields.push('marka');
  if (!trimmedModel) missingMetaFields.push('model');
  if (!validYear) missingMetaFields.push('rocznik');
  if (!trimmedColor) missingMetaFields.push('kolor');

  const applyVehicleMetadataToSave = (
    baseSave: SaveGame,
    sceneryPatch?: Partial<CustomVehicleSceneryConfig>
  ): SaveGame => {
    const nextYear = validYear ? parsedYear : car.year;
    const nextBrand = trimmedBrand || car.config.brand;
    const nextModel = trimmedModel || car.config.modelName;
    const nextColor = trimmedColor || descriptive.paintName;

    const nextOwnedCars = (baseSave.ownedCars || []).map((c) => {
      if (c.id !== car.id) return c;
      return {
        ...c,
        year: nextYear,
        config: {
          ...c.config,
          brand: nextBrand,
          modelName: nextModel,
          paintName: nextColor,
          paintHex: colorHex || c.config.paintHex,
        },
      };
    });

    const prevCfg: CustomVehicleSceneryConfig =
      baseSave.customVehicleScenery?.[car.id] ?? { ...DEFAULT_SCENERY_CFG };
    const nextCustomScenery = sceneryPatch
      ? {
          ...(baseSave.customVehicleScenery || {}),
          [car.id]: {
            ...prevCfg,
            ...sceneryPatch,
            savedPermanentlyAt: Date.now(),
          },
        }
      : baseSave.customVehicleScenery;

    return {
      ...baseSave,
      ownedCars: nextOwnedCars,
      customVehicleScenery: nextCustomScenery,
    };
  };

  const handleUpload = async (slot: 'cockpit' | 'top_down', file: File | undefined | null) => {
    if (!file) return;
    setUploadingSlot(slot);
    setNotice(null);
    try {
      const processed = await processVehiclePhotoFile(file);
      await saveVehiclePhoto({
        vehicleId: car.id,
        slot: slot as VehiclePhotoSlot,
        dataUrl: processed.dataUrl,
        fileName: processed.fileName,
        width: processed.width,
        height: processed.height,
      });

      const autoRot: 0 | 90 | 180 | 270 =
        processed.height > processed.width ? 90 : 0;

      if (slot === 'cockpit') {
        setCockpitPreview(processed.dataUrl);
      } else {
        setTopDownPreview(processed.dataUrl);
      }

      const nextSave = applyVehicleMetadataToSave(
        save,
        slot === 'cockpit'
          ? { cockpitPhotoSaved: true, cockpitApplied: true }
          : {
              topDownPhotoSaved: true,
              topDownApplied: true,
              topDownRotationDeg:
                save.customVehicleScenery?.[car.id]?.topDownRotationDeg ?? autoRot,
            }
      );
      onUpdateSave(nextSave);
      onPhotosUpdated();

      setNotice({
        tone: 'ok',
        text:
          slot === 'cockpit'
            ? 'Zapisano prywatne zdjęcie z kokpitu — zostanie wyświetlone w widoku kierowcy.'
            : 'Zapisano prywatne zdjęcie od góry 2D — zostanie użyte na drodze podczas jazdy.',
      });
    } catch (err) {
      setNotice({
        tone: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Nie udało się zapisać zdjęcia. Spróbuj innego pliku JPG, PNG lub WebP.',
      });
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSaveAndContinue = () => {
    if (missingMetaFields.length > 0) {
      setNotice({
        tone: 'err',
        text: `Uzupełnij wymagane dane pojazdu: ${missingMetaFields.join(', ')}.`,
      });
      return;
    }
    const nextSave = applyVehicleMetadataToSave(save);
    onUpdateSave(nextSave);
    onPhotosUpdated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[150] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
      <div className="w-full max-w-2xl max-h-[92vh] rounded-2xl border border-amber-500/50 bg-slate-900 text-slate-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-slate-950 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                allPhotosPresent
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
              }`}
            >
              {allPhotosPresent ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <Camera className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-white leading-snug">
                {allPhotosPresent
                  ? 'Prywatne zdjęcia pojazdu gotowe'
                  : 'Dodaj prywatne zdjęcia pojazdu'}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 leading-snug">
                {allPhotosPresent
                  ? 'Zarówno zdjęcie z kokpitu, jak i od góry 2D są zapisane.'
                  : 'Ten pojazd nie ma zapisanego prywatnego zdjęcia z kokpitu oraz zdjęcia od góry 2D. Dodaj je poniżej i sprawdź dane pojazdu.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij komunikat"
            className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {notice && (
            <div
              className={`rounded-xl border px-3 py-2 text-xs flex items-center gap-2 ${
                notice.tone === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-950/40 text-rose-200'
              }`}
            >
              {notice.tone === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{notice.text}</span>
            </div>
          )}

          {/* Required Vehicle Info (Brand / Model / Year / Color) */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                <CarFront className="w-4 h-4 text-sky-400 shrink-0" />
                <span>Informacje o pojeździe</span>
              </div>
              <span className="text-[11px] font-semibold text-rose-400">*wymagane</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-300 font-medium block">
                  Marka samochodu <span className="text-rose-400">*wymagane</span>
                </span>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="np. Audi, BMW, Toyota..."
                  className={`w-full min-h-[40px] rounded-lg border bg-slate-900 px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 ${
                    !trimmedBrand
                      ? 'border-rose-500/70 focus:ring-rose-400'
                      : 'border-slate-700 focus:border-sky-400 focus:ring-sky-400'
                  }`}
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-300 font-medium block">
                  Model <span className="text-rose-400">*wymagane</span>
                </span>
                <input
                  type="text"
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  placeholder="np. A4, Seria 3, Corolla..."
                  className={`w-full min-h-[40px] rounded-lg border bg-slate-900 px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 ${
                    !trimmedModel
                      ? 'border-rose-500/70 focus:ring-rose-400'
                      : 'border-slate-700 focus:border-sky-400 focus:ring-sky-400'
                  }`}
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-300 font-medium block">
                  Rocznik <span className="text-rose-400">*wymagane</span>
                </span>
                <input
                  type="number"
                  min={1950}
                  max={2035}
                  value={yearInput}
                  onChange={(e) => setYearInput(e.target.value)}
                  placeholder="np. 2018"
                  className={`w-full min-h-[40px] rounded-lg border bg-slate-900 px-3 font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 ${
                    !validYear
                      ? 'border-rose-500/70 focus:ring-rose-400'
                      : 'border-slate-700 focus:border-sky-400 focus:ring-sky-400'
                  }`}
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-300 font-medium block">
                  Kolor <span className="text-rose-400">*wymagane</span>
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    aria-label="Wybierz odcień koloru"
                    className="h-[40px] w-11 rounded-lg border border-slate-700 bg-slate-900 p-1 cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={colorName}
                    onChange={(e) => setColorName(e.target.value)}
                    placeholder="np. Czarny metalik, Biały..."
                    className={`flex-1 min-h-[40px] rounded-lg border bg-slate-900 px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 ${
                      !trimmedColor
                        ? 'border-rose-500/70 focus:ring-rose-400'
                        : 'border-slate-700 focus:border-sky-400 focus:ring-sky-400'
                    }`}
                  />
                </div>
              </label>
            </div>

            {car.plateNumber && (
              <p className="text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800/80">
                Rejestracja: <span className="text-slate-200 font-bold">{car.plateNumber}</span>
              </p>
            )}
          </div>

          {/* Photo upload slots */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Slot 1: Cockpit photo */}
            <div
              className={`rounded-xl border p-3.5 space-y-2.5 flex flex-col justify-between ${
                effectiveHasCockpit
                  ? 'border-emerald-500/40 bg-emerald-950/15'
                  : 'border-amber-500/40 bg-slate-950/80'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-white">Zdjęcie z kokpitu</p>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      effectiveHasCockpit
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {effectiveHasCockpit ? 'Zapisane' : '*wymagane'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Widok wnętrza / kierownicy podczas jazdy z kokpitu.
                </p>
              </div>

              <div className="h-28 rounded-lg border border-dashed border-slate-700 bg-slate-900/90 overflow-hidden flex items-center justify-center">
                {cockpitPreview ? (
                  <img
                    src={cockpitPreview}
                    alt="Podgląd zdjęcia z kokpitu"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center text-[11px] text-slate-500 px-2">
                    <Camera className="w-6 h-6 mx-auto mb-1 opacity-60" />
                    Brak zdjęcia z kokpitu
                  </div>
                )}
              </div>

              <input
                ref={cockpitInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  void handleUpload('cockpit', e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={uploadingSlot === 'cockpit'}
                  onClick={() => setCaptureSlot('cockpit')}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-2.5 text-xs font-bold text-white cursor-pointer transition-colors"
                >
                  <Camera className="w-4 h-4 shrink-0" />
                  Zrób zdjęcie
                </button>
                <button
                  type="button"
                  disabled={uploadingSlot === 'cockpit'}
                  onClick={() => cockpitInputRef.current?.click()}
                  className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold cursor-pointer transition-colors ${
                    effectiveHasCockpit
                      ? 'border border-emerald-500/50 bg-emerald-950/50 hover:bg-emerald-900/60 text-emerald-200'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  {uploadingSlot === 'cockpit'
                    ? 'Zapis...'
                    : effectiveHasCockpit
                      ? 'Plik'
                      : 'Dodaj plik'}
                </button>
              </div>
            </div>

            {/* Slot 2: Top-down 2D photo */}
            <div
              className={`rounded-xl border p-3.5 space-y-2.5 flex flex-col justify-between ${
                effectiveHasTopDown
                  ? 'border-emerald-500/40 bg-emerald-950/15'
                  : 'border-amber-500/40 bg-slate-950/80'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-white">Zdjęcie od góry 2D</p>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      effectiveHasTopDown
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {effectiveHasTopDown ? 'Zapisane' : '*wymagane'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Widok auta z lotu ptaka do kamery 2D na mapie.
                </p>
              </div>

              <div className="h-28 rounded-lg border border-dashed border-slate-700 bg-slate-900/90 overflow-hidden flex items-center justify-center">
                {topDownPreview ? (
                  <img
                    src={topDownPreview}
                    alt="Podgląd zdjęcia od góry 2D"
                    className="w-full h-full object-contain p-1"
                  />
                ) : (
                  <div className="text-center text-[11px] text-slate-500 px-2">
                    <CarFront className="w-6 h-6 mx-auto mb-1 opacity-60" />
                    Brak zdjęcia od góry 2D
                  </div>
                )}
              </div>

              <input
                ref={topDownInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  void handleUpload('top_down', e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={uploadingSlot === 'top_down'}
                  onClick={() => setCaptureSlot('top_down')}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-2.5 text-xs font-bold text-white cursor-pointer transition-colors"
                >
                  <Camera className="w-4 h-4 shrink-0" />
                  Zrób zdjęcie
                </button>
                <button
                  type="button"
                  disabled={uploadingSlot === 'top_down'}
                  onClick={() => topDownInputRef.current?.click()}
                  className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold cursor-pointer transition-colors ${
                    effectiveHasTopDown
                      ? 'border border-emerald-500/50 bg-emerald-950/50 hover:bg-emerald-900/60 text-emerald-200'
                      : 'bg-sky-600 hover:bg-sky-500 text-white'
                  }`}
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  {uploadingSlot === 'top_down'
                    ? 'Zapis...'
                    : effectiveHasTopDown
                      ? 'Plik'
                      : 'Dodaj plik'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-slate-800 bg-slate-950 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 text-xs font-semibold text-slate-300 cursor-pointer"
          >
            Później (jedź na domyślnych)
          </button>
          <button
            type="button"
            onClick={handleSaveAndContinue}
            className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-bold cursor-pointer ${
              allPhotosPresent && missingMetaFields.length === 0
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-sky-600 hover:bg-sky-500 text-white'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {allPhotosPresent ? 'Gotowe — jedźmy!' : 'Zapisz dane i jedź'}
          </button>
        </div>
      </div>

      {captureSlot && (
        <VehicleCameraCaptureModal
          slot={captureSlot}
          carLabel={`${trimmedBrand || car.config.brand} ${trimmedModel || car.config.modelName}`}
          onCaptureFile={(file) => {
            const slotToSave = captureSlot;
            setCaptureSlot(null);
            void handleUpload(slotToSave, file);
          }}
          onClose={() => setCaptureSlot(null)}
        />
      )}
    </div>
  );
};
