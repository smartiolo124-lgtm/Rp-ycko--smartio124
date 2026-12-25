import React, { useRef, useState } from 'react';
import { Camera, Lock, RotateCcw, Star, Trash2, Upload, X } from 'lucide-react';
import { compressExternalImageFile } from '../../game/instagram';
import {
  addCustomNpcPhoto,
  deleteCustomNpcPhoto,
  ensureDatingPortalState,
  getCustomNpcPhotos,
  resetCustomNpcPhotos,
  setMainCustomNpcPhoto,
  type DatingProfile,
} from '../../game/datingPortal';
import type { SaveGame } from '../../game/types';
import { DatingPhotoCropperModal } from './DatingPhotoCropperModal';

interface DatingNpcPhotoManagerModalProps {
  save: SaveGame;
  profile: DatingProfile;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
}

export const DatingNpcPhotoManagerModal: React.FC<DatingNpcPhotoManagerModalProps> = ({
  save,
  profile,
  onUpdateSave,
  onClose,
}) => {
  const dp = ensureDatingPortalState(save);
  const customPhotos = getCustomNpcPhotos(dp, profile.id);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [caption, setCaption] = useState('');
  const [makeMain, setMakeMain] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingCropSrc, setPendingCropSrc] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const prepared = await compressExternalImageFile(file, 1100, 0.9);
      setPendingCropSrc(prepared);
    } catch {
      setError('Nie udało się wczytać zdjęcia. Wybierz plik JPG, PNG lub WebP.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmCropped = (croppedDataUrl: string) => {
    const next = addCustomNpcPhoto(save, profile.id, {
      dataUrl: croppedDataUrl,
      caption: caption.trim() || `${profile.name} — prywatne`,
      makeMain,
    });
    onUpdateSave(next);
    setCaption('');
    setPendingCropSrc(null);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="w-full max-w-md max-h-[86vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Camera className="w-4 h-4 text-rose-500 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-bold truncate">Prywatne zdjęcia: {profile.name}</h3>
              <p className="text-[10px] text-slate-500 truncate">
                Widoczne tylko w Twoim zapisie gry
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* Upload Private Photo Card */}
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-700 dark:text-rose-300">
              <Lock className="w-3.5 h-3.5" />
              Wybierz własne prywatne zdjęcie z urządzenia
            </div>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={44}
              placeholder={`Podpis (np. ${profile.name} na spacerze)`}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs focus:outline-none focus:border-rose-500"
            />
            <label className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={makeMain}
                onChange={(e) => setMakeMain(e.target.checked)}
                className="rounded border-slate-300"
              />
              Ustaw jako główne zdjęcie profilowe (awatar i okładka)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 py-2.5 text-xs font-bold text-white cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              {uploading ? 'Przetwarzanie zdjęcia...' : 'Dodaj prywatne zdjęcie z galerii / dysku'}
            </button>
            {error && <p className="text-[11px] text-rose-600 dark:text-rose-400">{error}</p>}
          </div>

          {/* Saved Custom Photos List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Twoje wybrane zdjęcia ({customPhotos.length}/8)
              </span>
              {customPhotos.length > 0 && (
                <button
                  type="button"
                  onClick={() => onUpdateSave(resetCustomNpcPhotos(save, profile.id))}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Przywróć domyślne
                </button>
              )}
            </div>

            {customPhotos.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-[11px] text-slate-500">
                Nie dodano jeszcze prywatnych zdjęć dla {profile.name}. Po wgraniu pojawią się jako główne zdjęcia w Odkrywaj, Parach, Czacie i podczas wizyty w domu.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {customPhotos.map((ph) => (
                  <div
                    key={ph.id}
                    className={`rounded-xl overflow-hidden border ${
                      ph.isMain
                        ? 'border-rose-500 ring-1 ring-rose-500/40'
                        : 'border-slate-200 dark:border-slate-800'
                    } bg-slate-50 dark:bg-slate-950 flex flex-col`}
                  >
                    <div className="relative h-28 bg-slate-900">
                      <img
                        src={ph.url}
                        alt={ph.caption}
                        className="w-full h-full object-cover"
                      />
                      {ph.isMain && (
                        <span className="absolute top-1.5 left-1.5 rounded-md bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold text-white inline-flex items-center gap-0.5">
                          <Star className="w-2.5 h-2.5 fill-white" /> Główne
                        </span>
                      )}
                    </div>
                    <div className="p-2 space-y-1.5">
                      <p className="text-[10px] font-medium truncate">{ph.caption}</p>
                      <div className="flex items-center gap-1">
                        {!ph.isMain && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSave(setMainCustomNpcPhoto(save, profile.id, ph.id))
                            }
                            className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 py-1 text-[10px] font-semibold hover:border-rose-400 cursor-pointer"
                          >
                            Ustaw główne
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSave(deleteCustomNpcPhoto(save, profile.id, ph.id))
                          }
                          aria-label="Usuń zdjęcie"
                          className="h-6 w-6 rounded-md border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-rose-600 cursor-pointer ml-auto"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-2 text-xs font-bold cursor-pointer"
          >
            Gotowe
          </button>
        </div>
      </div>

      {pendingCropSrc && (
        <DatingPhotoCropperModal
          imageSrc={pendingCropSrc}
          targetName={profile.name}
          onConfirm={handleConfirmCropped}
          onCancel={() => setPendingCropSrc(null)}
        />
      )}
    </div>
  );
};
