import React, { useState } from 'react';
import {
  X,
  Download,
  Eye,
  Star,
  Sparkles,
  Layers,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
} from 'lucide-react';
import {
  CarPerspectiveItem,
  CarPerspectiveType,
  getCustomPerspectivesGallery,
  PERSPECTIVE_LABELS_PL,
  saveImportedBoardResult,
} from '../game/carPerspectiveImporter';
import { OwnedCar } from '../game/cars';
import { SaveGame } from '../game/types';

interface CarPerspectiveGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  car: OwnedCar;
  save?: SaveGame;
  onUpdateSave?: ((next: SaveGame) => void) | ((updater: (prev: SaveGame) => SaveGame) => void);
  onOpenImporter?: () => void;
}

export const CarPerspectiveGalleryModal: React.FC<CarPerspectiveGalleryModalProps> = ({
  isOpen,
  onClose,
  car,
  save,
  onUpdateSave,
  onOpenImporter,
}) => {
  const [selectedPerspectiveIndex, setSelectedPerspectiveIndex] = useState<number>(0);
  const [bgMode, setBgMode] = useState<'checkered' | 'dark' | 'light'>('checkered');

  if (!isOpen) return null;

  // Retrieve perspective photos for this car
  const customGalleryMap = getCustomPerspectivesGallery();
  const importedResult = customGalleryMap[car.config.modelId] ?? null;

  const items: CarPerspectiveItem[] =
    (car as any).customPerspectives ||
    importedResult?.items ||
    [];

  const activeItem = items[selectedPerspectiveIndex] ?? items[0] ?? null;

  const handleSetAsMain = (item: CarPerspectiveItem) => {
    if (!onUpdateSave || !save) return;
    const updatedCars = (save.ownedCars || []).map((c) => {
      if (c.id === car.id) {
        return {
          ...c,
          config: {
            ...c.config,
            photoUrl: item.dataUrl,
          },
        };
      }
      return c;
    });
    const nextSave = {
      ...save,
      ownedCars: updatedCars,
    };
    (onUpdateSave as any)(nextSave);
  };

  const handleDownload = (item: CarPerspectiveItem) => {
    const a = document.createElement('a');
    a.href = item.dataUrl;
    a.download = `${car.config.brand}_${car.config.modelName}_${item.perspective}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between bg-slate-900/90 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-sky-500/15 text-sky-400 border border-sky-500/30">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  Galeria perspektyw: {car.config.brand} {car.config.modelName}
                </h2>
                <span className="text-[10px] bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded-md font-semibold border border-sky-500/30">
                  {items.length} rzutów PNG
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Wszystkie zdjęcia zapisane w wysokiej rozdzielczości z przezroczystym tłem (brak tła).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenImporter && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenImporter();
                }}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 text-xs font-semibold text-sky-400 hover:bg-sky-500/20 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Zaimportuj nową planszę</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-slate-800 border border-slate-700 mx-auto flex items-center justify-center text-slate-500">
                <Layers className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">Brak zaimportowanej planszy perspektyw</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Dla tego pojazdu nie zaimportowano jeszcze planszy z wieloma kątami. Użyj automatycznego importera AI, aby wyciąć 12 perspektyw.
                </p>
              </div>
              {onOpenImporter && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenImporter();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-lg shadow-sky-600/30 transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Otwórz importer plansz (AI)</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Main HD Stage */}
              <div className="relative rounded-2xl overflow-hidden border border-slate-800 flex flex-col items-center justify-center">
                {/* Backdrop Toolbar */}
                <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5 bg-slate-900/80 border border-slate-700/80 backdrop-blur-md p-1 rounded-xl text-xs">
                  <span className="text-[10px] text-slate-400 px-1.5">Tło:</span>
                  <button
                    type="button"
                    onClick={() => setBgMode('checkered')}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      bgMode === 'checkered' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Szachownica
                  </button>
                  <button
                    type="button"
                    onClick={() => setBgMode('dark')}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      bgMode === 'dark' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Ciemne
                  </button>
                  <button
                    type="button"
                    onClick={() => setBgMode('light')}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      bgMode === 'light' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Jasne
                  </button>
                </div>

                {/* Perspective Badge */}
                {activeItem && (
                  <div className="absolute top-3 left-3 z-30 flex items-center gap-2">
                    <span className="bg-slate-900/85 border border-slate-700/80 text-white backdrop-blur-md px-3 py-1 rounded-xl text-xs font-bold">
                      {activeItem.label}
                    </span>
                    {activeItem.dataUrl === car.config.photoUrl && (
                      <span className="flex items-center gap-1 bg-emerald-600 text-white px-2 py-0.5 rounded-lg text-[10px] font-bold shadow">
                        <Check className="w-3 h-3" />
                        Główne foto
                      </span>
                    )}
                  </div>
                )}

                {/* Image Canvas Container */}
                <div
                  className={`w-full h-80 sm:h-96 flex items-center justify-center p-6 relative ${
                    bgMode === 'dark'
                      ? 'bg-slate-950'
                      : bgMode === 'light'
                      ? 'bg-white'
                      : 'bg-slate-900'
                  }`}
                >
                  {bgMode === 'checkered' && (
                    <div
                      className="absolute inset-0 opacity-20 pointer-events-none"
                      style={{
                        backgroundImage: `linear-gradient(45deg, #64748b 25%, transparent 25%), linear-gradient(-45deg, #64748b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #64748b 75%), linear-gradient(-45deg, transparent 75%, #64748b 75%)`,
                        backgroundSize: '16px 16px',
                        backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                      }}
                    />
                  )}
                  {activeItem && (
                    <img
                      src={activeItem.dataUrl}
                      alt={activeItem.label}
                      className="relative z-10 max-h-full max-w-full object-contain drop-shadow-2xl transition-all duration-200"
                    />
                  )}
                </div>

                {/* Bottom Bar: Action buttons on active photo */}
                {activeItem && (
                  <div className="w-full px-4 py-3 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between">
                    <div className="text-xs text-slate-400">
                      Wymiary: <span className="text-white font-mono">{activeItem.width} × {activeItem.height} px</span> · Format: <span className="text-emerald-400 font-semibold">PNG z przezroczystością</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSetAsMain(activeItem)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/30 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5 fill-current" />
                        <span>Ustaw jako główne foto pojazdu</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownload(activeItem)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Pobierz PNG</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Angle Thumbnails Carousel */}
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Wszystkie kąty i detale pojazdu
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                  {items.map((item, idx) => {
                    const isSelected = idx === selectedPerspectiveIndex;
                    const isMain = item.dataUrl === car.config.photoUrl;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedPerspectiveIndex(idx)}
                        className={`rounded-2xl border p-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'border-sky-500 bg-sky-950/40 ring-1 ring-sky-500'
                            : 'border-slate-800 bg-slate-800/40 hover:border-slate-700'
                        }`}
                      >
                        <div className="aspect-[16/10] rounded-xl bg-slate-900 border border-slate-700/60 overflow-hidden flex items-center justify-center p-1 relative">
                          <img
                            src={item.dataUrl}
                            alt={item.label}
                            className="max-h-full max-w-full object-contain"
                          />
                          {isMain && (
                            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400 shadow" />
                          )}
                        </div>
                        <div className="mt-1.5">
                          <p className="text-[11px] font-bold text-white truncate">
                            {item.label}
                          </p>
                          <p className="text-[9px] text-slate-400 font-mono">
                            {item.perspective}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
