import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Upload,
  Sparkles,
  Check,
  Car,
  Image as ImageIcon,
  RefreshCw,
  AlertCircle,
  Eye,
  ShieldCheck,
  Star,
  Sliders,
  Download,
  Trash2,
  Plus,
  Layers,
  ChevronDown,
} from 'lucide-react';
import {
  CarPerspectiveItem,
  CarPerspectiveType,
  ImportedCarBoardResult,
  PERSPECTIVE_LABELS_PL,
  processCarPerspectiveBoard,
  removeBackgroundToTransparentPng,
  saveImportedBoardResult,
  applyImportedPerspectivesToSave,
} from '../game/carPerspectiveImporter';
import { SHOWROOM_MODELS } from '../game/cars';
import { CAR_SHEET_URLS } from '../assets/cars/carAssetsRegistry';
import { SaveGame } from '../game/types';

interface CarPerspectiveImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  save?: SaveGame;
  onUpdateSave?: ((next: SaveGame) => void) | ((updater: (prev: SaveGame) => SaveGame) => void);
  onImportSuccess: (result: ImportedCarBoardResult) => void;
  initialCarModelId?: string;
}

export const CarPerspectiveImportModal: React.FC<CarPerspectiveImportModalProps> = ({
  isOpen,
  onClose,
  save,
  onUpdateSave,
  onImportSuccess,
  initialCarModelId,
}) => {
  const [step, setStep] = useState<'upload' | 'processing' | 'preview'>('upload');
  const [selectedImageUrl, setSelectedImageUrl] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<ImportedCarBoardResult | null>(null);
  const [editingItems, setEditingItems] = useState<CarPerspectiveItem[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string>(initialCarModelId || 'lam_urus_s');
  const [bgPreviewMode, setBgPreviewMode] = useState<'checkered' | 'dark' | 'light'>('checkered');

  // Fine-tuning modal / item editor
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editTolerance, setEditTolerance] = useState<number>(30);
  const [editBgRemoval, setEditBgRemoval] = useState<boolean>(true);
  const [editPadding, setEditPadding] = useState<number>(0);

  const sourceImageRef = useRef<HTMLImageElement | null>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (initialCarModelId) {
      setSelectedModelId(initialCarModelId);
    }
  }, [initialCarModelId]);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const result = evt.target?.result as string;
      if (result) {
        setSelectedImageUrl(result);
        runAiProcessing(result, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePresetSelect = (presetUrl: string, name: string) => {
    setSelectedImageUrl(presetUrl);
    setFileName(name);
    runAiProcessing(presetUrl, name);
  };

  const runAiProcessing = async (url: string, name: string) => {
    setStep('processing');
    setLoadingError(null);
    try {
      // 1. Preload image onto hidden canvas for live interactive re-slicing
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Nie udało się załadować pliku planszy.'));
        img.src = url;
      });
      sourceImageRef.current = img;

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        sourceCanvasRef.current = canvas;
      }

      // 2. Run automated detection, cropping & background removal
      const res = await processCarPerspectiveBoard(url, name);
      setImportResult(res);
      setEditingItems([...res.items]);
      if (res.matchedModelId) {
        setSelectedModelId(res.matchedModelId);
      }
      setStep('preview');
    } catch (err: any) {
      setLoadingError(err?.message || 'Wystąpił błąd podczas analizy planszy.');
      setStep('upload');
    }
  };

  const handleUpdateItemPerspective = (itemId: string, nextPerspective: CarPerspectiveType) => {
    setEditingItems((prev) =>
      prev.map((it) =>
        it.id === itemId
          ? {
              ...it,
              perspective: nextPerspective,
              label: PERSPECTIVE_LABELS_PL[nextPerspective],
            }
          : it
      )
    );
  };

  const handleSetMainPhoto = (itemId: string) => {
    setEditingItems((prev) =>
      prev.map((it) => ({
        ...it,
        isMain: it.id === itemId,
      }))
    );
  };

  const handleDeleteItem = (itemId: string) => {
    setEditingItems((prev) => {
      const next = prev.filter((it) => it.id !== itemId);
      // Ensure at least one is main
      if (next.length > 0 && !next.some((it) => it.isMain)) {
        next[0].isMain = true;
      }
      return next;
    });
  };

  const handleOpenItemEditor = (item: CarPerspectiveItem) => {
    setEditingItemId(item.id);
    setEditTolerance(30);
    setEditBgRemoval(true);
    setEditPadding(0);
  };

  const handleApplyItemTuning = () => {
    if (!editingItemId || !sourceCanvasRef.current) {
      setEditingItemId(null);
      return;
    }
    const canvas = sourceCanvasRef.current;
    const item = editingItems.find((it) => it.id === editingItemId);
    if (!item) {
      setEditingItemId(null);
      return;
    }

    const [rawSx, rawSy, rawSw, rawSh] = item.box;
    const pad = editPadding;
    const sx = Math.max(0, rawSx - pad);
    const sy = Math.max(0, rawSy - pad);
    const sw = Math.min(canvas.width - sx, rawSw + pad * 2);
    const sh = Math.min(canvas.height - sy, rawSh + pad * 2);

    const newPng = removeBackgroundToTransparentPng(
      canvas,
      sx,
      sy,
      sw,
      sh,
      editTolerance,
      editBgRemoval
    );

    setEditingItems((prev) =>
      prev.map((it) =>
        it.id === editingItemId
          ? {
              ...it,
              dataUrl: newPng,
              width: Math.round(sw),
              height: Math.round(sh),
              box: [sx, sy, sw, sh],
            }
          : it
      )
    );

    setEditingItemId(null);
  };

  const handleDownloadSinglePng = (item: CarPerspectiveItem) => {
    const link = document.createElement('a');
    link.href = item.dataUrl;
    link.download = `${importResult?.brand || 'Car'}_${importResult?.modelName || 'Model'}_${item.perspective}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadAllPngs = () => {
    editingItems.forEach((item, idx) => {
      setTimeout(() => {
        handleDownloadSinglePng(item);
      }, idx * 250);
    });
  };

  const handleConfirmAndSave = () => {
    if (!importResult) return;

    const matchedSpec = SHOWROOM_MODELS.find((m) => m.id === selectedModelId);
    const finalBrand = matchedSpec?.brand || importResult.brand;
    const finalModelName = matchedSpec?.model || importResult.modelName;
    const finalVersionName = matchedSpec?.powertrain || importResult.versionName;

    // Front photo or active main photo
    const mainItem = editingItems.find((it) => it.isMain) || editingItems[0];
    const mainPhotoUrl = mainItem ? mainItem.dataUrl : importResult.mainPhotoDataUrl;

    const finalResult: ImportedCarBoardResult = {
      ...importResult,
      brand: finalBrand,
      modelName: finalModelName,
      versionName: finalVersionName,
      matchedModelId: selectedModelId,
      mainPhotoDataUrl: mainPhotoUrl,
      items: editingItems,
    };

    // Update in-memory & storage
    saveImportedBoardResult(finalResult);

    // If game state updater is available, apply directly to player's vehicle
    if (save && onUpdateSave) {
      const updated = applyImportedPerspectivesToSave(save, finalResult);
      (onUpdateSave as any)(updated);
    }

    onImportSuccess(finalResult);
    onClose();
  };

  const currentEditingItem = editingItems.find((it) => it.id === editingItemId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-6xl max-h-[94vh] flex flex-col bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between bg-slate-900/90 backdrop-blur-sm">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-sky-600 to-indigo-600 text-white shadow-lg shadow-sky-600/25">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
                  Automatyczny import zdjęć samochodów z plansz
                </h2>
                <span className="rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-semibold">
                  PNG Transparent
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Wykrywanie pojazdu, wycinanie perspektyw bez przycinania krawędzi, usuwanie tła i przypisanie do modelu.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {step === 'upload' && (
            <div className="space-y-6 max-w-3xl mx-auto py-4">
              {loadingError && (
                <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-rose-950/60 border border-rose-900 text-rose-200 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{loadingError}</span>
                </div>
              )}

              {/* Drag & Drop Upload */}
              <div className="border-2 border-dashed border-slate-700 hover:border-sky-500/80 rounded-3xl p-8 sm:p-12 text-center bg-slate-800/30 hover:bg-slate-800/50 transition-all group">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="board-file-input"
                />
                <label htmlFor="board-file-input" className="cursor-pointer flex flex-col items-center gap-4">
                  <div className="p-4 rounded-2xl bg-sky-500/15 text-sky-400 group-hover:scale-110 transition-transform">
                    <Upload className="w-9 h-9" />
                  </div>
                  <div>
                    <p className="text-sm sm:text-base font-bold text-white">
                      Przeciągnij planszę lub <span className="text-sky-400 underline underline-offset-4">wybierz plik z dysku</span>
                    </p>
                    <p className="text-xs text-slate-400 mt-1.5 max-w-md mx-auto">
                      Obsługuje plansze studyjne, arkusze z wieloma kątami (PNG / JPG). Wykrywanie marki, modelu, wycinanie perspektyw i usuwanie tła nastąpi automatycznie.
                    </p>
                  </div>
                </label>
              </div>

              {/* Quick Presets (Lamborghini Urus S attached sheets) */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-sky-400" />
                    <span>Gotowe plansze testowe z polecenia (Lamborghini Urus S)</span>
                  </p>
                  <span className="text-[11px] text-slate-500">Super-SUV Urus · Carbon · 666 KM</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() =>
                      handlePresetSelect(
                        CAR_SHEET_URLS.lam_urus_s,
                        'Lamborghini_Urus_S_Arkusz_1_Perspektywy.png'
                      )
                    }
                    className="flex items-center gap-3.5 p-3.5 rounded-2xl border border-slate-800 bg-slate-800/40 hover:bg-slate-800 hover:border-sky-500/60 transition-all text-left cursor-pointer group"
                  >
                    <div className="w-20 h-14 rounded-xl bg-slate-900 overflow-hidden shrink-0 border border-slate-700/60 flex items-center justify-center">
                      <img
                        src={CAR_SHEET_URLS.lam_urus_s}
                        alt="Urus S Arkusz 1"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-white group-hover:text-sky-300 transition-colors truncate">
                        Lamborghini Urus S · Arkusz 1
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                        Widoki 3/4, przód, boki, tył, góra, kokpit i fotele
                      </p>
                      <span className="inline-block text-[10px] text-sky-400 font-semibold mt-1">
                        1536 × 1024 px · 12 perspektyw
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handlePresetSelect(
                        CAR_SHEET_URLS.lam_urus_s_sheet2,
                        'Lamborghini_Urus_S_Arkusz_2_Kolory.png'
                      )
                    }
                    className="flex items-center gap-3.5 p-3.5 rounded-2xl border border-slate-800 bg-slate-800/40 hover:bg-slate-800 hover:border-sky-500/60 transition-all text-left cursor-pointer group"
                  >
                    <div className="w-20 h-14 rounded-xl bg-slate-900 overflow-hidden shrink-0 border border-slate-700/60 flex items-center justify-center">
                      <img
                        src={CAR_SHEET_URLS.lam_urus_s_sheet2}
                        alt="Urus S Arkusz 2"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-white group-hover:text-sky-300 transition-colors truncate">
                        Lamborghini Urus S · Arkusz 2
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                        Warianty lakierów, wnętrza, reflektory, felgi, wydech
                      </p>
                      <span className="inline-block text-[10px] text-sky-400 font-semibold mt-1">
                        1536 × 1024 px · 12 perspektyw
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 'processing' && (
            <div className="py-20 flex flex-col items-center justify-center text-center space-y-5">
              <div className="relative">
                <div className="w-20 h-20 rounded-full border-4 border-sky-500/20 border-t-sky-400 animate-spin" />
                <Sparkles className="absolute inset-0 m-auto w-8 h-8 text-sky-400 animate-pulse" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <h3 className="text-base font-bold text-white">
                  Przetwarzanie planszy przez AI Vision...
                </h3>
                <p className="text-xs text-slate-400">
                  1. Rozpoznawanie marki, modelu i wersji wyposażenia<br />
                  2. Wykrywanie wszystkich osobnych zdjęć pojazdu<br />
                  3. Wycinanie bez przycinania elementów nadwozia<br />
                  4. Całkowite usuwanie tła do przezroczystości PNG<br />
                  5. Klasyfikacja 12 perspektyw i wyznaczenie zdjęcia głównego
                </p>
              </div>
            </div>
          )}

          {step === 'preview' && importResult && (
            <div className="space-y-6">
              {/* Top Bar: Target Car Model Selection & Transparency Controls */}
              <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="p-3 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30 shrink-0">
                    <Car className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-sky-400 font-bold uppercase tracking-wider">
                        Rozpoznany model pojazdu (Przypisanie)
                      </span>
                      <span className="text-[10px] bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded-md font-semibold">
                        Główne foto: Przód
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <select
                        value={selectedModelId}
                        onChange={(e) => setSelectedModelId(e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-sm font-extrabold text-white focus:outline-none focus:border-sky-500 cursor-pointer"
                      >
                        {SHOWROOM_MODELS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.brand} {m.model} ({m.segment})
                          </option>
                        ))}
                      </select>
                      <span className="text-xs text-slate-400 hidden sm:inline">
                        {importResult.versionName}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Background preview switch */}
                  <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-700/80 p-1 rounded-xl text-xs">
                    <span className="text-[11px] text-slate-400 px-2">Tło podglądu:</span>
                    <button
                      type="button"
                      onClick={() => setBgPreviewMode('checkered')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        bgPreviewMode === 'checkered'
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Szachownica
                    </button>
                    <button
                      type="button"
                      onClick={() => setBgPreviewMode('dark')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        bgPreviewMode === 'dark'
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Czarne
                    </button>
                    <button
                      type="button"
                      onClick={() => setBgPreviewMode('light')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        bgPreviewMode === 'light'
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Białe
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadAllPngs}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Pobierz wszystkie PNG</span>
                  </button>
                </div>
              </div>

              {/* Editable Sliced Perspectives Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Wszystkie wycięte zdjęcia ({editingItems.length}) · Ręczna korekta perspektyw
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Kliknij gwiazdkę, aby zmienić główne zdjęcie. Każde zdjęcie posiada przezroczyste tło.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {editingItems.map((item, idx) => (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-3.5 flex flex-col justify-between transition-all ${
                        item.isMain
                          ? 'border-sky-500 bg-sky-950/20 shadow-lg shadow-sky-500/10'
                          : 'border-slate-800 bg-slate-800/40 hover:border-slate-700'
                      }`}
                    >
                      {/* Image Preview Box */}
                      <div
                        className={`relative aspect-[16/10] rounded-xl overflow-hidden flex items-center justify-center border border-slate-700/60 ${
                          bgPreviewMode === 'dark'
                            ? 'bg-slate-950'
                            : bgPreviewMode === 'light'
                            ? 'bg-white'
                            : 'bg-slate-900'
                        }`}
                      >
                        {bgPreviewMode === 'checkered' && (
                          <div
                            className="absolute inset-0 opacity-20 pointer-events-none"
                            style={{
                              backgroundImage: `linear-gradient(45deg, #64748b 25%, transparent 25%), linear-gradient(-45deg, #64748b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #64748b 75%), linear-gradient(-45deg, transparent 75%, #64748b 75%)`,
                              backgroundSize: '14px 14px',
                              backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0px',
                            }}
                          />
                        )}
                        <img
                          src={item.dataUrl}
                          alt={item.label}
                          className="relative z-10 max-h-full max-w-full object-contain p-1 drop-shadow-md"
                        />

                        {/* Badges */}
                        <div className="absolute top-2 left-2 z-20 flex items-center gap-1.5">
                          {item.isMain ? (
                            <span className="flex items-center gap-1 rounded-md bg-sky-600 text-white px-2 py-0.5 text-[10px] font-bold shadow-md">
                              <Star className="w-3 h-3 fill-current" />
                              Główne zdjęcie
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetMainPhoto(item.id)}
                              className="rounded-md bg-slate-900/80 hover:bg-sky-600 text-slate-300 hover:text-white px-2 py-0.5 text-[10px] font-semibold border border-slate-700 backdrop-blur-sm transition-colors cursor-pointer"
                              title="Ustaw to zdjęcie jako główne zdjęcie modelu"
                            >
                              Ustaw jako główne
                            </button>
                          )}
                        </div>

                        {/* Resolution badge */}
                        <span className="absolute bottom-1.5 right-1.5 z-20 rounded bg-slate-950/70 text-slate-400 px-1.5 py-0.5 text-[9px] font-mono">
                          {item.width}×{item.height} px
                        </span>
                      </div>

                      {/* Controls */}
                      <div className="space-y-2.5 mt-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-400 flex items-center justify-between">
                            <span>Perspektywa:</span>
                            <span className="text-[10px] text-sky-400">{item.label}</span>
                          </label>
                          <select
                            value={item.perspective}
                            onChange={(e) =>
                              handleUpdateItemPerspective(
                                item.id,
                                e.target.value as CarPerspectiveType
                              )
                            }
                            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-sky-500 cursor-pointer"
                          >
                            {Object.entries(PERSPECTIVE_LABELS_PL).map(([pKey, pLabel]) => (
                              <option key={pKey} value={pKey}>
                                {pLabel}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
                          <button
                            type="button"
                            onClick={() => handleOpenItemEditor(item)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                            <span>Dostosuj kadr</span>
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDownloadSinglePng(item)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                              title="Pobierz ten kadr jako przezroczyste PNG"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(item.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors cursor-pointer"
                              title="Usuń ten kadr"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Fine-Tuning Modal / Popover */}
        {editingItemId && currentEditingItem && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-sky-400" />
                  <h3 className="text-sm font-bold text-white">
                    Korekta kadru i przezroczystości ({currentEditingItem.label})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingItemId(null)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4">
                {/* Background Removal Toggle */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-white">Usuwanie tła (Alpha PNG)</p>
                    <p className="text-[11px] text-slate-400">
                      Wycina tło studyjne i szachownicę, zachowując lakier i bryłę auta.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={editBgRemoval}
                    onChange={(e) => setEditBgRemoval(e.target.checked)}
                    className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 cursor-pointer"
                  />
                </div>

                {/* Tolerance slider */}
                {editBgRemoval && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Czułość usuwania tła:</span>
                      <span className="font-mono text-sky-400">{editTolerance}</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="75"
                      value={editTolerance}
                      onChange={(e) => setEditTolerance(Number(e.target.value))}
                      className="w-full cursor-pointer accent-sky-500"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Delikatne (mniej)</span>
                      <span>Agresywne (więcej)</span>
                    </div>
                  </div>
                )}

                {/* Margin expander */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Dodatkowy margines kadru (Safety Margin):</span>
                    <span className="font-mono text-sky-400">+{editPadding} px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="50"
                    value={editPadding}
                    onChange={(e) => setEditPadding(Number(e.target.value))}
                    className="w-full cursor-pointer accent-sky-500"
                  />
                  <p className="text-[10px] text-slate-500">
                    Zwiększ, aby nie przycinać spojlerów, lusterek lub kół pojazdu.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingItemId(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                >
                  Anuluj
                </button>
                <button
                  type="button"
                  onClick={handleApplyItemTuning}
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-md cursor-pointer"
                >
                  Przelicz i zaktualizuj kadr
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-slate-800/80 bg-slate-900/90 flex flex-col sm:flex-row items-center justify-between gap-3">
          {step === 'preview' ? (
            <>
              <button
                type="button"
                onClick={() => setStep('upload')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Zaimportuj inną planszę</span>
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleConfirmAndSave}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white px-6 py-2.5 text-xs font-bold shadow-lg shadow-sky-600/30 transition-all cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Zatwierdź i przypisz do pojazdu</span>
                </button>
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-400">
              System automatycznie przypisze wycięte perspektywy z przezroczystym tłem do wybranego modelu pojazdu.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
