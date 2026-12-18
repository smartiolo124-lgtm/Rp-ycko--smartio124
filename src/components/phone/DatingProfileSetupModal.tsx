import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  Edit3,
  ImagePlus,
  RefreshCw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { compressExternalImageFile } from '../../game/instagram';
import {
  addPlayerDatingPhoto,
  createOrUpdatePlayerProfile,
  DATING_CITY_SUGGESTIONS,
  DATING_GOAL_SPECS,
  DATING_INTEREST_CHIPS,
  DATING_MAX_AGE,
  DATING_MIN_AGE,
  DATING_PHOTO_CATEGORIES,
  DATING_STATUS_SPECS,
  deletePlayerDatingPhoto,
  deletePlayerDatingProfile,
  ensureDatingPortalState,
  getAvailableGamePhotoSources,
  movePlayerDatingPhoto,
  setMainPlayerDatingPhoto,
  togglePlayerDatingInterest,
  updatePlayerDatingPhoto,
  type DatingPhotoCategoryId,
  type DatingPhotoVisibility,
  type DatingProfilePhoto,
  type GamePhotoSourceItem,
} from '../../game/datingPortal';
import type { SaveGame } from '../../game/types';

interface PhotoStudioModalProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  editingPhoto?: DatingProfilePhoto | null;
  replacingPhotoId?: string | null;
  onClose: () => void;
}

export const DatingPhotoStudioModal: React.FC<PhotoStudioModalProps> = ({
  save,
  onUpdateSave,
  editingPhoto,
  replacingPhotoId,
  onClose,
}) => {
  const sources = useMemo(() => getAvailableGamePhotoSources(save), [save]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedDataUrl, setSelectedDataUrl] = useState<string>(
    editingPhoto?.dataUrl || sources[0]?.dataUrl || ''
  );
  const [title, setTitle] = useState<string>(
    editingPhoto?.title || sources[0]?.title || 'Moje zdjęcie'
  );
  const [sourceKind, setSourceKind] = useState<DatingProfilePhoto['source']>(
    editingPhoto?.source || sources[0]?.source || 'preset'
  );
  const [metaTag, setMetaTag] = useState<string | undefined>(
    editingPhoto?.metaTag || sources[0]?.metaTag
  );
  const [carId, setCarId] = useState<string | undefined>(
    editingPhoto?.carId || sources[0]?.carId
  );
  const [propertyId, setPropertyId] = useState<string | undefined>(
    editingPhoto?.propertyId || sources[0]?.propertyId
  );
  const [categories, setCategories] = useState<DatingPhotoCategoryId[]>(
    editingPhoto?.categories || sources[0]?.defaultCategories || ['selfie_portrait']
  );
  const [description, setDescription] = useState<string>(
    editingPhoto?.description || sources[0]?.defaultDescription || ''
  );
  const [visibility, setVisibility] = useState<DatingPhotoVisibility>(
    editingPhoto?.visibility || 'public'
  );
  const [makeMain, setMakeMain] = useState<boolean>(Boolean(editingPhoto?.isMain));
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handlePickGameSource = (item: GamePhotoSourceItem) => {
    setSelectedDataUrl(item.dataUrl);
    setSourceKind(item.source);
    setMetaTag(item.metaTag);
    setCarId(item.carId);
    setPropertyId(item.propertyId);
    if (!editingPhoto) {
      setTitle(item.title);
      setCategories(item.defaultCategories);
      setDescription(item.defaultDescription);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const compressed = await compressExternalImageFile(file, 480, 0.74);
      setSelectedDataUrl(compressed);
      setSourceKind('upload');
      if (!editingPhoto) {
        setTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 28) || 'Zdjęcie z urządzenia');
      }
    } catch {
      setUploadError('Nie udało się wczytać pliku graficznego. Wybierz inny obraz JPG/PNG.');
    } finally {
      setUploading(false);
    }
  };

  const toggleCategory = (catId: DatingPhotoCategoryId) => {
    setCategories((prev) => {
      if (prev.includes(catId)) {
        return prev.length > 1 ? prev.filter((c) => c !== catId) : prev;
      }
      return [...prev, catId];
    });
  };

  const handleSave = () => {
    if (!selectedDataUrl) return;
    if (replacingPhotoId) {
      const next = updatePlayerDatingPhoto(save, replacingPhotoId, {
        dataUrl: selectedDataUrl,
        title,
        categories,
        description,
        visibility,
        source: sourceKind,
        metaTag,
      });
      onUpdateSave(next);
      onClose();
      return;
    }
    if (editingPhoto) {
      let next = updatePlayerDatingPhoto(save, editingPhoto.id, {
        dataUrl: selectedDataUrl,
        title,
        categories,
        description,
        visibility,
        source: sourceKind,
        metaTag,
      });
      if (makeMain && !editingPhoto.isMain) {
        next = setMainPlayerDatingPhoto(next, editingPhoto.id);
      }
      onUpdateSave(next);
      onClose();
      return;
    }
    const next = addPlayerDatingPhoto(save, {
      dataUrl: selectedDataUrl,
      title,
      categories,
      description,
      visibility,
      source: sourceKind,
      metaTag,
      carId,
      propertyId,
      makeMain,
    });
    onUpdateSave(next);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="w-full max-w-md max-h-[88vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Camera className="w-4 h-4 text-rose-500 shrink-0" />
            <h3 className="text-sm font-bold truncate">
              {replacingPhotoId
                ? 'Wymień zdjęcie'
                : editingPhoto
                  ? 'Szczegóły i kategorie zdjęcia'
                  : 'Dodaj zdjęcie do profilu'}
            </h3>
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
          {/* Preview + Upload */}
          <div className="flex gap-3 items-start">
            <div className="w-24 h-28 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
              {selectedDataUrl ? (
                <img
                  src={selectedDataUrl}
                  alt={title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400">
                  <ImagePlus className="w-6 h-6" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Tytuł fotografii
                </span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={36}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs focus:outline-none"
                />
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Wczytywanie...' : 'Wgraj własny plik z dysku'}
              </button>
              {uploadError && <p className="text-[11px] text-rose-500">{uploadError}</p>}
            </div>
          </div>

          {/* Game gallery / cars / apartment picker */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Prywatna galeria telefonu i zasoby gry (auta, mieszkanie, styl):
            </p>
            <div className="grid grid-cols-3 gap-2">
              {sources.map((src) => {
                const active = selectedDataUrl === src.dataUrl && title === src.title;
                return (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => handlePickGameSource(src)}
                    className={`rounded-xl border overflow-hidden text-left transition-all cursor-pointer ${
                      active
                        ? 'border-rose-500 ring-2 ring-rose-500/30'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <div className="h-16 bg-slate-100 dark:bg-slate-800">
                      <img
                        src={src.dataUrl}
                        alt={src.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="px-1.5 py-1 text-[10px] font-medium truncate bg-white dark:bg-slate-950">
                      {src.title}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Multi-category 9 checkboxes */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Kategorie zdjęcia (możesz wybrać kilka jednocześnie):
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {DATING_PHOTO_CATEGORIES.map((cat) => {
                const checked = categories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] cursor-pointer ${
                      checked
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/35 text-rose-900 dark:text-rose-100 font-semibold'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border ${
                        checked
                          ? 'bg-rose-600 border-rose-600 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Własny opis zawartości zdjęcia
            </span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={160}
              placeholder="Opisz miejsce, kontekst, auto lub wydarzenie na zdjęciu..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs focus:outline-none"
            />
          </label>

          {/* Visibility & Main */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Widoczność fotografii
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'public', label: 'Publiczne' },
                  { id: 'matches_only', label: 'Tylko pary' },
                  { id: 'private', label: 'Ukryte' },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVisibility(v.id)}
                  className={`rounded-lg border py-2 text-[11px] font-semibold cursor-pointer ${
                    visibility === v.id
                      ? 'border-slate-900 dark:border-white bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            {!replacingPhotoId && (
              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={makeMain}
                  onChange={(e) => setMakeMain(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span className="text-[11px] font-medium">Ustaw jako główne zdjęcie profilowe</span>
              </label>
            )}
          </div>
        </div>

        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold cursor-pointer"
          >
            Anuluj
          </button>
          <button
            type="button"
            disabled={!selectedDataUrl}
            onClick={handleSave}
            className="rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            Zapisz zdjęcie
          </button>
        </div>
      </div>
    </div>
  );
};

interface PlayerProfileTabProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
}

export const DatingPlayerProfileTab: React.FC<PlayerProfileTabProps> = ({ save, onUpdateSave }) => {
  const dp = ensureDatingPortalState(save);
  const p = dp.playerProfile;
  const [studioState, setStudioState] = useState<{
    open: boolean;
    editingPhoto?: DatingProfilePhoto | null;
    replacingPhotoId?: string | null;
  }>({ open: false });
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!p.isActive) {
    return (
      <div className="p-4 space-y-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-center space-y-3">
          <h3 className="text-base font-bold">Załóż profil na Blisko.pl</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Twój profil został usunięty lub jeszcze nie jest aktywny. Wypełnij podstawowe dane, wybierz kogo szukasz i dodaj od 1 do 10 zdjęć, aby przeglądać profile i otrzymywać polubienia.
          </p>
          <button
            type="button"
            onClick={() => onUpdateSave(createOrUpdatePlayerProfile(save, { isActive: true }))}
            className="w-full rounded-xl bg-rose-600 hover:bg-rose-500 py-3 text-xs font-bold text-white cursor-pointer"
          >
            Aktywuj i utwórz mój profil randkowy
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 space-y-4 pb-8">
      {/* Photo Gallery 1-10 Manager */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Moja galeria ({p.photos.length}/10 zdjęć)
            </h3>
            <p className="text-[11px] text-slate-500">
              Dodawaj z gry (auta, mieszkanie, galeria) lub z dysku, ustawiaj kolejność i widoczność.
            </p>
          </div>
          <button
            type="button"
            disabled={p.photos.length >= 10}
            onClick={() => setStudioState({ open: true })}
            className="inline-flex items-center gap-1 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 px-3 py-2 text-[11px] font-bold text-white shrink-0 cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            Dodaj
          </button>
        </div>

        {p.photos.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
            Brak zdjęć na profilu. Dodaj min. 1 zdjęcie, aby zwiększyć dopasowania.
          </p>
        ) : (
          <div className="space-y-2.5">
            {p.photos.map((photo, idx) => (
              <div
                key={photo.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2.5 flex gap-2.5"
              >
                <div className="relative w-16 h-20 rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0">
                  <img
                    src={photo.dataUrl}
                    alt={photo.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {photo.isMain && (
                    <span className="absolute top-1 left-1 rounded bg-rose-600 px-1 py-0.5 text-[9px] font-bold text-white">
                      Główne
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-1">
                    <p className="text-xs font-bold truncate">{photo.title}</p>
                    <span className="text-[10px] font-mono text-slate-500 shrink-0">
                      {photo.visibility === 'public'
                        ? 'Publiczne'
                        : photo.visibility === 'matches_only'
                          ? 'Dla par'
                          : 'Ukryte'}
                    </span>
                  </div>
                  <p className="text-[10px] text-rose-600 dark:text-rose-400 truncate">
                    {photo.categories
                      .map((cid) => DATING_PHOTO_CATEGORIES.find((c) => c.id === cid)?.shortLabel || cid)
                      .join(' · ')}
                  </p>
                  {photo.description && (
                    <p className="text-[10px] text-slate-600 dark:text-slate-300 line-clamp-2">
                      {photo.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-1 pt-1">
                    {!photo.isMain && (
                      <button
                        type="button"
                        onClick={() => onUpdateSave(setMainPlayerDatingPhoto(save, photo.id))}
                        className="inline-flex items-center gap-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1 text-[10px] font-semibold cursor-pointer"
                        title="Ustaw jako główne"
                      >
                        <Star className="w-3 h-3 text-amber-500" /> Główne
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onUpdateSave(movePlayerDatingPhoto(save, photo.id, 'up'))}
                      className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 disabled:opacity-35 cursor-pointer"
                      title="Przesuń wyżej"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === p.photos.length - 1}
                      onClick={() => onUpdateSave(movePlayerDatingPhoto(save, photo.id, 'down'))}
                      className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 disabled:opacity-35 cursor-pointer"
                      title="Przesuń niżej"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudioState({ open: true, editingPhoto: photo })}
                      className="inline-flex items-center gap-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1 text-[10px] cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" /> Edytuj
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setStudioState({ open: true, editingPhoto: photo, replacingPhotoId: photo.id })
                      }
                      className="inline-flex items-center gap-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1 text-[10px] cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" /> Wymień
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateSave(deletePlayerDatingPhoto(save, photo.id))}
                      className="inline-flex items-center gap-0.5 rounded-md border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-1.5 py-1 text-[10px] text-rose-600 cursor-pointer"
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

      {/* Basic Info & Seeking */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-3 text-xs">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Dane profilu i kogo szukasz
        </h3>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Imię / Nick</span>
            <input
              type="text"
              value={p.displayName}
              maxLength={28}
              onChange={(e) =>
                onUpdateSave(createOrUpdatePlayerProfile(save, { displayName: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Wiek</span>
            <input
              type="number"
              min={DATING_MIN_AGE}
              max={DATING_MAX_AGE}
              value={p.age}
              onChange={(e) =>
                onUpdateSave(
                  createOrUpdatePlayerProfile(save, { age: Number(e.target.value) || DATING_MIN_AGE })
                )
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Płeć profilu</span>
            <select
              value={p.gender}
              onChange={(e) =>
                onUpdateSave(
                  createOrUpdatePlayerProfile(save, {
                    gender: e.target.value as 'man' | 'woman' | 'other',
                  })
                )
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
            >
              <option value="man">Mężczyzna</option>
              <option value="woman">Kobieta</option>
              <option value="other">Inna / Nie podaję</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Szukam</span>
            <select
              value={p.seekingGender}
              onChange={(e) =>
                onUpdateSave(
                  createOrUpdatePlayerProfile(save, {
                    seekingGender: e.target.value as 'women' | 'men' | 'any',
                  })
                )
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
            >
              <option value="women">Dziewczyny</option>
              <option value="men">Chłopaka</option>
              <option value="any">Dowolnej osoby</option>
            </select>
          </label>
        </div>

        <div className="space-y-1">
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Miasto</span>
          <input
            type="text"
            value={p.city}
            maxLength={28}
            onChange={(e) => onUpdateSave(createOrUpdatePlayerProfile(save, { city: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
          />
          <div className="flex flex-wrap gap-1 pt-0.5">
            {DATING_CITY_SUGGESTIONS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onUpdateSave(createOrUpdatePlayerProfile(save, { city: c }))}
                className={`rounded-md px-2 py-0.5 text-[10px] border cursor-pointer ${
                  p.city === c
                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/35 text-rose-700 dark:text-rose-200 font-semibold'
                    : 'border-slate-200 dark:border-slate-800 text-slate-500'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Cel na Blisko.pl</span>
            <select
              value={p.goal}
              onChange={(e) =>
                onUpdateSave(
                  createOrUpdatePlayerProfile(save, {
                    goal: e.target.value as typeof p.goal,
                  })
                )
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
            >
              {DATING_GOAL_SPECS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Status życiowy</span>
            <select
              value={p.relationshipStatus}
              onChange={(e) =>
                onUpdateSave(
                  createOrUpdatePlayerProfile(save, {
                    relationshipStatus: e.target.value as typeof p.relationshipStatus,
                  })
                )
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
            >
              {DATING_STATUS_SPECS.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Nagłówek / zajęcie</span>
          <input
            type="text"
            value={p.headline}
            maxLength={58}
            onChange={(e) =>
              onUpdateSave(createOrUpdatePlayerProfile(save, { headline: e.target.value }))
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Opis o sobie</span>
          <textarea
            rows={3}
            value={p.bio}
            maxLength={320}
            onChange={(e) => onUpdateSave(createOrUpdatePlayerProfile(save, { bio: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
          />
        </label>

        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Zainteresowania (max 6)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {DATING_INTEREST_CHIPS.map((chip) => {
              const active = p.interests.includes(chip);
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => onUpdateSave(togglePlayerDatingInterest(save, chip))}
                  className={`rounded-lg border px-2 py-1 text-[11px] cursor-pointer ${
                    active
                      ? 'border-rose-500 bg-rose-600 text-white font-semibold'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {chip}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Public info visibility & status showcase */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2 text-xs">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Publiczne informacje i prezentacja majątku
        </h3>
        {(
          [
            { key: 'showCity', label: 'Pokazuj miasto na profilu' },
            { key: 'showAge', label: 'Pokazuj mój wiek' },
            { key: 'showHeadline', label: 'Pokazuj zawód / nagłówek' },
            { key: 'showCarShowcase', label: 'Pochwal się posiadanym autem na profilu' },
            { key: 'showHomeShowcase', label: 'Pochwal się własnym / wynajętym mieszkaniem' },
            { key: 'showWealthBadge', label: 'Pokaż status finansowy i osiągnięcia' },
          ] as const
        ).map((item) => (
          <label key={item.key} className="flex items-center justify-between gap-2 py-1 cursor-pointer">
            <span className="text-[11px] text-slate-700 dark:text-slate-200">{item.label}</span>
            <input
              type="checkbox"
              checked={Boolean(p[item.key])}
              onChange={(e) =>
                onUpdateSave(createOrUpdatePlayerProfile(save, { [item.key]: e.target.checked }))
              }
              className="rounded border-slate-300"
            />
          </label>
        ))}
      </div>

      {/* Delete profile */}
      <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/20 p-3.5 space-y-2">
        {confirmDelete ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-rose-800 dark:text-rose-200">
              Czy na pewno chcesz dezaktywować i usunąć swój profil randkowy? Będziesz mógł go założyć ponownie w każdej chwili.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onUpdateSave(deletePlayerDatingProfile(save));
                }}
                className="flex-1 rounded-lg bg-rose-600 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Potwierdź usunięcie
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 text-xs font-semibold cursor-pointer"
              >
                Anuluj
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="w-full rounded-lg border border-rose-300 dark:border-rose-800 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 cursor-pointer"
          >
            Usuń mój profil randkowy
          </button>
        )}
      </div>

      {studioState.open && (
        <DatingPhotoStudioModal
          save={save}
          onUpdateSave={onUpdateSave}
          editingPhoto={studioState.editingPhoto}
          replacingPhotoId={studioState.replacingPhotoId}
          onClose={() => setStudioState({ open: false })}
        />
      )}
    </div>
  );
};
