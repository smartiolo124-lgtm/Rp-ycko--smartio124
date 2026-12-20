import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Grid3X3,
  Heart,
  ImagePlus,
  LayoutList,
  MapPin,
  MessageCircle,
  Moon,
  Pencil,
  Plus,
  ShieldAlert,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { formatGameTime, formatPLN, formatShortDatePL } from '../../game/catalog';
import {
  acceptSchoolFriendCarCrewOffer,
  deleteInstagramPost,
  getInstagramState,
  getSchoolFriendCarCrewState,
  publishInstagramPost,
  toggleInstagramPostLike,
  updateInstagramAvatar,
  updateInstagramBio,
} from '../../game/engine';
import {
  compressExternalImageFile,
  generateBuiltInSnapshotDataUrl,
  getBuiltInSnapshotTemplates,
  INSTAGRAM_DETAIL_SPECS,
  INSTAGRAM_HASHTAG_PRESETS,
  INSTAGRAM_LOCATION_TAGS,
  INSTAGRAM_MOTIFS,
} from '../../game/instagram';
import { consumePendingInstagramShare } from '../../game/phoneCameraBridge';
import { getHappinessStageInfo } from '../../game/happiness';
import {
  InstagramDetailId,
  InstagramFaceVisibility,
  InstagramMotifId,
  InstagramPost,
  InstagramPostSource,
  InstagramTimeOfDay,
  SaveGame,
} from '../../game/types';
import { CharacterAvatarThumb } from '../MeCharacterView';

interface PhoneInstagramAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
}

function SafePostImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-900 text-slate-400 ${className || ''}`}
      >
        <Camera className="w-7 h-7 opacity-60 mb-1" />
        <span className="text-[11px] font-medium">Podgląd niedostępny</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
      draggable={false}
    />
  );
}

export const PhoneInstagramApp: React.FC<PhoneInstagramAppProps> = ({
  save,
  onUpdateSave,
}) => {
  const ig = getInstagramState(save);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const postFileInputRef = useRef<HTMLInputElement | null>(null);

  const [viewMode, setViewMode] = useState<'feed' | 'grid'>('feed');
  const [selectedPostModal, setSelectedPostModal] = useState<InstagramPost | null>(null);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showOsintDrawer, setShowOsintDrawer] = useState(false);
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(ig.bio);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'ok' | 'warning' | 'danger';
    text: string;
  } | null>(null);

  // Composer / 3-Step Context Wizard state
  const [composerOpen, setComposerOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<0 | 1 | 2 | 3>(0); // 0 = pick image, 1 = motifs, 2 = details, 3 = caption
  const [compressingImg, setCompressingImg] = useState(false);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [draftImage, setDraftImage] = useState<string>('');
  const [draftSource, setDraftSource] = useState<InstagramPostSource>('external_upload');
  const [draftMotifs, setDraftMotifs] = useState<InstagramMotifId[]>([]);
  const [draftDetails, setDraftDetails] = useState<InstagramDetailId[]>([]);
  const [showAllDetails, setShowAllDetails] = useState(false);
  const [draftFace, setDraftFace] = useState<InstagramFaceVisibility>('face_visible');
  const [draftTimeOfDay, setDraftTimeOfDay] = useState<InstagramTimeOfDay>(
    save.currentTimeMinutes >= 20 * 60 || save.currentTimeMinutes < 5 * 60 ? 'night' : 'day'
  );
  const [draftLocation, setDraftLocation] = useState<string>('Centrum');
  const [draftCaption, setDraftCaption] = useState<string>('');
  const [draftHashtags, setDraftHashtags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState<string>('');

  const builtInSnapshots = useMemo(() => getBuiltInSnapshotTemplates(save), [save]);
  const galleryPhotos = save.galleryPhotos || [];

  // Auto-load a photo/video just sent from Aparat or Galeria
  useEffect(() => {
    const incoming = consumePendingInstagramShare();
    if (!incoming) return;
    setDraftImage(incoming.photo.dataUrl);
    setDraftSource('game_gallery');
    setDraftMotifs(incoming.suggestedMotifs);
    setDraftDetails(incoming.suggestedDetails);
    setDraftLocation(incoming.location || 'Centrum');
    setDraftCaption(incoming.suggestedCaption);
    setDraftTimeOfDay(
      incoming.photo.scenery.toLowerCase().includes('noc') ? 'night' : 'day'
    );
    setComposerError(null);
    setComposerOpen(true);
    setWizardStep(3);
  }, []);

  const surveillancePct = Math.max(0, Math.min(100, ig.policeSurveillanceLevel || 0));
  const surveillanceLabel =
    surveillancePct >= 65
      ? 'Krytyczna'
      : surveillancePct >= 28
        ? 'Podwyższona'
        : 'Niska';

  const resetComposer = () => {
    setComposerOpen(false);
    setWizardStep(0);
    setCompressingImg(false);
    setComposerError(null);
    setDraftImage('');
    setDraftSource('external_upload');
    setDraftMotifs([]);
    setDraftDetails([]);
    setShowAllDetails(false);
    setDraftFace('face_visible');
    setDraftTimeOfDay(
      save.currentTimeMinutes >= 20 * 60 || save.currentTimeMinutes < 5 * 60 ? 'night' : 'day'
    );
    setDraftLocation('Centrum');
    setDraftCaption('');
    setDraftHashtags([]);
    setCustomTagInput('');
  };

  const handleAvatarFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCompressingImg(true);
    setComposerError(null);
    try {
      const compressed = await compressExternalImageFile(file, 220, 0.72);
      onUpdateSave(updateInstagramAvatar(save, 'custom', compressed));
      setShowAvatarModal(false);
      setFeedbackBanner({
        tone: 'ok',
        text: 'Zaktualizowano własne zdjęcie profilowe na Instagramie.',
      });
    } catch (err) {
      setFeedbackBanner({
        tone: 'danger',
        text: err instanceof Error ? err.message : 'Nie udało się wgrać zdjęcia.',
      });
    } finally {
      setCompressingImg(false);
    }
  };

  const handleExternalPostFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCompressingImg(true);
    setComposerError(null);
    try {
      const compressed = await compressExternalImageFile(file, 480, 0.7);
      setDraftImage(compressed);
      setDraftSource('external_upload');
      setWizardStep(1);
    } catch (err) {
      setComposerError(
        err instanceof Error ? err.message : 'Nie udało się przetworzyć pliku obrazu.'
      );
    } finally {
      setCompressingImg(false);
    }
  };

  const toggleMotif = (id: InstagramMotifId) => {
    setDraftMotifs((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleDetail = (id: InstagramDetailId) => {
    setDraftDetails((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleHashtag = (tag: string) => {
    const normalized = tag.startsWith('#') ? tag : `#${tag}`;
    setDraftHashtags((prev) =>
      prev.includes(normalized)
        ? prev.filter((x) => x !== normalized)
        : prev.length < 10
          ? [...prev, normalized]
          : prev
    );
  };

  const handleAddCustomHashtag = () => {
    const clean = customTagInput.trim().replace(/[^a-zA-Z0-9_ąćęłńóśźżĄĆĘŁŃÓŚŹŻ#]/g, '');
    if (!clean) return;
    const tag = clean.startsWith('#') ? clean : `#${clean}`;
    if (!draftHashtags.includes(tag) && draftHashtags.length < 10) {
      setDraftHashtags((prev) => [...prev, tag]);
    }
    setCustomTagInput('');
  };

  const relevantDetails = useMemo(() => {
    if (showAllDetails || draftMotifs.length === 0) return INSTAGRAM_DETAIL_SPECS;
    const motifSet = new Set(draftMotifs);
    const matched = INSTAGRAM_DETAIL_SPECS.filter((d) =>
      d.relatedMotifs.some((m) => motifSet.has(m))
    );
    return matched.length > 0 ? matched : INSTAGRAM_DETAIL_SPECS;
  }, [draftMotifs, showAllDetails]);

  const liveOsintWarningText = useMemo(() => {
    const warnings: string[] = [];
    if (draftDetails.includes('visible_plates')) {
      warnings.push('Widoczne tablice auta mogą powiązać kradzież lub zakaz z Twoim kontem!');
    }
    if (draftDetails.includes('speed_200')) {
      warnings.push('Licznik 200+ km/h zwiększa ryzyko namierzenia przez drogówkę.');
    }
    if (
      draftFace === 'face_visible' &&
      (draftDetails.includes('cash_wads') ||
        draftDetails.includes('cash_bag') ||
        draftDetails.includes('masked_balaclava') ||
        draftMotifs.includes('cash'))
    ) {
      warnings.push('Widoczna twarz + gotówka/kominiarka tworzy twarde dowody OSINT do mSĄD.');
    }
    return warnings.join(' ');
  }, [draftDetails, draftFace, draftMotifs]);

  const handlePublishPost = () => {
    if (!draftImage) return;
    const finalMotifs: InstagramMotifId[] =
      draftMotifs.length > 0 ? draftMotifs : ['fitness_chill'];

    const res = publishInstagramPost(save, {
      imageDataUrl: draftImage,
      source: draftSource,
      motifs: finalMotifs,
      details: draftDetails,
      faceVisibility: draftFace,
      timeOfDay: draftTimeOfDay,
      locationTag: draftLocation,
      caption:
        draftCaption.trim() ||
        `${INSTAGRAM_MOTIFS.find((m) => m.id === finalMotifs[0])?.shortLabel || 'Nowy post'} · ${draftLocation}`,
      hashtags: draftHashtags,
    });
    onUpdateSave(res.nextState);
    resetComposer();
    setViewMode('feed');

    if (res.schoolFriendTriggered && res.schoolFriendMessage) {
      setFeedbackBanner({
        tone: res.policeSeverity === 'danger' ? 'danger' : 'ok',
        text: res.policeFeedback
          ? `${res.policeFeedback} · ${res.schoolFriendMessage}`
          : res.schoolFriendMessage,
      });
    } else if (res.policeFeedback) {
      setFeedbackBanner({
        tone: res.policeSeverity === 'danger' ? 'danger' : 'warning',
        text: res.policeFeedback,
      });
    } else {
      setFeedbackBanner({
        tone: 'ok',
        text: `Opublikowano post! Zasięg rośnie (${res.post.likesCount} polubień).`,
      });
    }
  };

  const renderDetailLabelList = (post: InstagramPost) => {
    const motifNames = post.motifs
      .map((id) => INSTAGRAM_MOTIFS.find((m) => m.id === id)?.shortLabel)
      .filter(Boolean);
    const detailNames = post.details
      .map((id) => INSTAGRAM_DETAIL_SPECS.find((d) => d.id === id)?.riskTag)
      .filter(Boolean);
    const items = [
      ...motifNames,
      ...detailNames,
      post.faceVisibility === 'face_hidden' ? 'Twarz zasłonięta' : 'Twarz widoczna',
      post.timeOfDay === 'night' ? 'Noc' : 'Dzień',
    ];
    return items.join(' · ');
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden relative">
      {/* Hidden File Inputs */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleAvatarFileSelected}
      />
      <input
        ref={postFileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleExternalPostFileSelected}
      />

      {/* Sticky Header */}
      <div className="sticky top-0 z-20 px-3.5 py-2.5 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
        {composerOpen ? (
          <>
            <button
              type="button"
              onClick={() => {
                if (wizardStep > 1) {
                  setWizardStep((s) => (s - 1) as 0 | 1 | 2 | 3);
                } else if (wizardStep === 1) {
                  setWizardStep(0);
                } else {
                  resetComposer();
                }
              }}
              className="min-h-[44px] inline-flex items-center gap-1 px-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              {wizardStep === 0 ? 'Anuluj' : 'Wróć'}
            </button>
            <p className="text-xs font-bold truncate">
              {wizardStep === 0
                ? 'Nowy post · Wybór zdjęcia'
                : `Krok ${wizardStep}/3 · Szczegóły posta`}
            </p>
            <button
              type="button"
              onClick={resetComposer}
              aria-label="Zamknij kreator"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-7 w-7 rounded-lg bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white flex items-center justify-center shrink-0">
                <Camera className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-extrabold tracking-tight leading-none truncate">
                  Instagram
                </p>
                <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {ig.handle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowOsintDrawer((v) => !v)}
                className={`min-h-[44px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer tabular-nums transition-colors ${
                  surveillancePct >= 65
                    ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200'
                    : surveillancePct >= 28
                      ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                      : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
                title="Obserwacja Policji OSINT z ukrycia"
              >
                <Eye className="w-3.5 h-3.5" />
                {surveillancePct}%
              </button>
              <button
                type="button"
                onClick={() => {
                  setComposerOpen(true);
                  setWizardStep(0);
                  setComposerError(null);
                }}
                className="min-h-[44px] px-3 rounded-xl bg-gradient-to-r from-[#dd2a7b] to-[#8134af] hover:opacity-95 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                Dodaj post
              </button>
            </div>
          </>
        )}
      </div>

      {/* ============================================================ */}
      {/* COMPOSER & 3-STEP WIZARD */}
      {/* ============================================================ */}
      {composerOpen ? (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
          {composerError && (
            <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 p-3 text-xs text-rose-800 dark:text-rose-200">
              {composerError}
            </div>
          )}

          {wizardStep === 0 && (
            <div className="space-y-4">
              {/* External Upload CTA */}
              <div className="rounded-2xl border-2 border-dashed border-fuchsia-400/70 dark:border-fuchsia-700 bg-fuchsia-50/50 dark:bg-fuchsia-950/20 p-4 text-center space-y-2.5">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white flex items-center justify-center mx-auto">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-bold">Wgraj własne zdjęcie z urządzenia</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    Wybierz dowolne zdjęcie z dysku lub telefonu — automatycznie dopasujemy rozmiar i uruchomimy kreator tagów posta.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={compressingImg}
                  onClick={() => postFileInputRef.current?.click()}
                  className="w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-90 disabled:opacity-50"
                >
                  <ImagePlus className="w-4 h-4" />
                  {compressingImg ? 'Przetwarzanie obrazu...' : 'Wybierz zdjęcie z galerii / dysku'}
                </button>
              </div>

              {/* Game Gallery 3D Photos */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Twoja Galeria z gry ({galleryPhotos.length})
                </p>
                {galleryPhotos.length === 0 ? (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 rounded-xl border border-slate-200 dark:border-slate-800 p-3">
                    Brak zdjęć 3D — możesz zrobić je w Garażu lub Salonach, albo użyć gotowych screenów poniżej.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {galleryPhotos.map((gp) => (
                      <button
                        key={gp.id}
                        type="button"
                        onClick={() => {
                          setDraftImage(gp.dataUrl);
                          setDraftSource('game_gallery');
                          setDraftMotifs(
                            gp.carLabel || gp.isSportsCar || gp.isDrivingCapture
                              ? ['fast_cars']
                              : ['fitness_chill']
                          );
                          setDraftDetails(
                            (gp.speedKmh ?? 0) >= 140 ? ['speed_200'] : []
                          );
                          setDraftLocation(gp.locationLabel || 'Centrum');
                          setWizardStep(1);
                        }}
                        className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-left cursor-pointer hover:border-fuchsia-500 transition-colors"
                      >
                        <div className="relative">
                          <SafePostImage
                            src={gp.dataUrl}
                            alt={gp.title}
                            className="w-full h-24 object-cover"
                          />
                          {gp.mediaType === 'video' && (
                            <span className="absolute top-1 left-1 rounded bg-rose-600/95 px-1.5 py-0.5 text-[8px] font-black text-white">
                              FILM {gp.durationSec ?? 1}s
                            </span>
                          )}
                          {typeof gp.speedKmh === 'number' && gp.speedKmh > 0 && (
                            <span className="absolute bottom-1 right-1 rounded bg-slate-950/85 px-1 py-0.5 text-[8px] font-mono font-bold text-amber-300">
                              {gp.speedKmh} km/h
                            </span>
                          )}
                        </div>
                        <p className="p-2 text-[11px] font-semibold truncate">{gp.title}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Built-in Snapshots (Casino / Trading / Garage / Night) */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Gotowe screeny z wydarzeń w grze
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {builtInSnapshots.map((tpl) => {
                    const previewUrl = generateBuiltInSnapshotDataUrl(tpl.id, save);
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          setDraftImage(previewUrl);
                          setDraftSource('game_snapshot');
                          setDraftMotifs(tpl.defaultMotifs);
                          setDraftDetails(tpl.defaultDetails);
                          setDraftLocation(tpl.defaultLocation);
                          setWizardStep(1);
                        }}
                        className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-left cursor-pointer hover:border-fuchsia-500 transition-colors"
                      >
                        <SafePostImage
                          src={previewUrl}
                          alt={tpl.title}
                          className="w-full h-20 object-cover"
                        />
                        <div className="p-2 space-y-0.5">
                          <p className="text-[11px] font-bold leading-tight truncate">
                            {tpl.title}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {tpl.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {wizardStep > 0 && (
            <div className="space-y-4">
              {/* Thumbnail + Step Progress Indicator */}
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-2.5">
                <SafePostImage
                  src={draftImage}
                  alt="Wybrane zdjęcie"
                  className="w-16 h-16 rounded-xl object-cover shrink-0 bg-slate-900"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-bold leading-tight">
                    🔍 Opisz szczegóły zdjęcia
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Krok {wizardStep} z 3 · Tagi decydują o lajkach i analizie Policji OSINT
                  </p>
                  <div className="grid grid-cols-3 gap-1 pt-0.5">
                    {[1, 2, 3].map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full ${
                          wizardStep >= step
                            ? 'bg-gradient-to-r from-[#dd2a7b] to-[#8134af]'
                            : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* STEP 1: Motifs */}
              {wizardStep === 1 && (
                <div className="space-y-3">
                  <div>
                    <h3 className="text-sm font-extrabold">
                      Krok 1: Główny motyw zdjęcia
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Zaznacz 1 lub więcej kategorii widocznych na fotografii.
                    </p>
                  </div>

                  <div className="space-y-2">
                    {INSTAGRAM_MOTIFS.map((motif) => {
                      const active = draftMotifs.includes(motif.id);
                      return (
                        <button
                          key={motif.id}
                          type="button"
                          onClick={() => toggleMotif(motif.id)}
                          className={`w-full min-h-[48px] rounded-xl border p-3 text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                            active
                              ? 'border-fuchsia-500 bg-fuchsia-50 dark:bg-fuchsia-950/35 text-slate-950 dark:text-white'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <span className="text-lg leading-none mt-0.5 shrink-0">
                            {motif.emoji}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold leading-snug">{motif.label}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                              {motif.description}
                            </p>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                              active
                                ? 'bg-fuchsia-600 border-fuchsia-600 text-white'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {active && <Check className="w-3.5 h-3.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={draftMotifs.length === 0}
                    onClick={() => setWizardStep(2)}
                    className="w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    Dalej: Szczegóły na zdjęciu
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* STEP 2: Specific Details, Face, Day/Night & Location */}
              {wizardStep === 2 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold">
                        Krok 2: Co dokładnie widać na zdjęciu?
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Zaznacz widoczne detale oraz swój wizerunek.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAllDetails((v) => !v)}
                      className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
                    >
                      {showAllDetails ? 'Dopasowane' : 'Wszystkie tagi'}
                    </button>
                  </div>

                  {/* Dynamic Detail Checkboxes */}
                  <div className="space-y-2">
                    {relevantDetails.map((detail) => {
                      const active = draftDetails.includes(detail.id);
                      return (
                        <button
                          key={detail.id}
                          type="button"
                          onClick={() => toggleDetail(detail.id)}
                          className={`w-full min-h-[44px] rounded-xl border px-3 py-2.5 text-left flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                            active
                              ? 'border-fuchsia-500 bg-fuchsia-50 dark:bg-fuchsia-950/35'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                          }`}
                        >
                          <span className="text-xs font-medium leading-snug">{detail.label}</span>
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-fuchsia-600 border-fuchsia-600 text-white'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {active && <Check className="w-3.5 h-3.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Face Visibility */}
                  <div className="space-y-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
                    <p className="text-xs font-bold">Wizerunek twarzy w kadrze</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDraftFace('face_visible')}
                        className={`min-h-[44px] rounded-xl border px-2.5 py-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                          draftFace === 'face_visible'
                            ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <UserCheck className="w-4 h-4 shrink-0" />
                        <span className="truncate">Widać moją twarz</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDraftFace('face_hidden')}
                        className={`min-h-[44px] rounded-xl border px-2.5 py-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                          draftFace === 'face_hidden'
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <UserX className="w-4 h-4 shrink-0" />
                        <span className="truncate">Twarz zasłonięta</span>
                      </button>
                    </div>
                  </div>

                  {/* Time of Day */}
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold">Pora wykonania zdjęcia</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDraftTimeOfDay('day')}
                        className={`min-h-[44px] rounded-xl border px-2.5 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                          draftTimeOfDay === 'day'
                            ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-100'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <Sun className="w-4 h-4" />
                        Zdjęcie w dzień
                      </button>
                      <button
                        type="button"
                        onClick={() => setDraftTimeOfDay('night')}
                        className={`min-h-[44px] rounded-xl border px-2.5 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                          draftTimeOfDay === 'night'
                            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-100'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <Moon className="w-4 h-4" />
                        Zdjęcie w nocy
                      </button>
                    </div>
                  </div>

                  {/* City Location Tag */}
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold">Oznaczona lokalizacja w mieście</p>
                    <div className="flex flex-wrap gap-1.5">
                      {INSTAGRAM_LOCATION_TAGS.map((loc) => (
                        <button
                          key={loc}
                          type="button"
                          onClick={() => setDraftLocation(loc)}
                          className={`min-h-[38px] rounded-xl border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                            draftLocation === loc
                              ? 'border-fuchsia-500 bg-fuchsia-600 text-white'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {loc}
                        </button>
                      ))}
                    </div>
                  </div>

                  {liveOsintWarningText && (
                    <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/45 p-2.5 flex items-start gap-2 text-[11px] text-amber-900 dark:text-amber-200">
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>{liveOsintWarningText}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setWizardStep(3)}
                    className="w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    Dalej: Podpis i publikacja
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* STEP 3: Caption, Hashtags & Publish */}
              {wizardStep === 3 && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-extrabold">
                      Krok 3: Własny podpis i hashtagi
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Dodaj opis do zdjęcia i kliknij hashtagi, aby podbić zasięg.
                    </p>
                  </div>

                  <textarea
                    rows={3}
                    value={draftCaption}
                    onChange={(e) => setDraftCaption(e.target.value)}
                    placeholder="Napisz podpis pod zdjęciem (np. Nocny przelot bez limitów 🔥)..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-xs focus:outline-none focus:ring-2 focus:ring-fuchsia-500 resize-none"
                  />

                  {(() => {
                    const moodInfo = getHappinessStageInfo(save.happiness, save.substances);
                    const moodLine = `${moodInfo.emoji} Nastrój dnia: ${moodInfo.displayLabel} (${moodInfo.value}%)`;
                    return (
                      <button
                        type="button"
                        onClick={() =>
                          setDraftCaption((prev) =>
                            prev.includes(moodInfo.displayLabel)
                              ? prev
                              : prev.trim()
                                ? `${prev.trim()} · ${moodLine}`
                                : moodLine
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <span>{moodInfo.emoji}</span>
                        <span>
                          Wstaw aktualny nastrój: {moodInfo.displayLabel} ({moodInfo.value}%)
                        </span>
                      </button>
                    );
                  })()}

                  <div className="space-y-2">
                    <p className="text-xs font-bold">Popularne hashtagi (kliknij, aby dodać)</p>
                    <div className="flex flex-wrap gap-1.5">
                      {INSTAGRAM_HASHTAG_PRESETS.map((tag) => {
                        const active = draftHashtags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => toggleHashtag(tag)}
                            className={`min-h-[36px] rounded-xl border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                              active
                                ? 'border-fuchsia-500 bg-fuchsia-600 text-white'
                                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customTagInput}
                        onChange={(e) => setCustomTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomHashtag();
                          }
                        }}
                        placeholder="Własny #hashtag..."
                        className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-xs focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomHashtag}
                        className="min-h-[44px] px-3.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                      >
                        Dodaj
                      </button>
                    </div>
                  </div>

                  {liveOsintWarningText && (
                    <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/45 p-3 flex items-start gap-2 text-[11px] text-rose-900 dark:text-rose-200">
                      <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      <span>
                        <strong>Uwaga OSINT:</strong> {liveOsintWarningText}
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handlePublishPost}
                    className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-md cursor-pointer hover:opacity-95"
                  >
                    <Sparkles className="w-4 h-4" />
                    Opublikuj post na Instagramie
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* ============================================================ */
        /* MAIN INSTAGRAM PROFILE + FEED / GRID VIEW */
        /* ============================================================ */
        <div className="flex-1 overflow-y-auto">
          {/* Feedback Alert */}
          {feedbackBanner && (
            <div
              className={`mx-3 mt-3 rounded-xl border p-2.5 flex items-start justify-between gap-2 text-xs ${
                feedbackBanner.tone === 'danger'
                  ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-100'
                  : feedbackBanner.tone === 'warning'
                    ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-100'
                    : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-100'
              }`}
            >
              <span className="leading-snug font-medium">{feedbackBanner.text}</span>
              <button
                type="button"
                onClick={() => setFeedbackBanner(null)}
                className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
                aria-label="Zamknij komunikat"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* School Friend Car Crew SMS Banner (Triggered by boasting with a sports car) */}
          {(() => {
            const crew = getSchoolFriendCarCrewState(save);
            if (!crew.unlocked) return null;
            return (
              <div className="mx-3 mt-3 rounded-2xl border border-emerald-400/70 dark:border-emerald-700 bg-emerald-50/90 dark:bg-emerald-950/40 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                    📱 SMS od kolegi ze szkoły: Kacper „Kapi”
                  </span>
                  <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white uppercase shrink-0">
                    {crew.unreadOffer ? 'Nowa propozycja' : 'Wspólnik dziupli'}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-900 dark:text-emerald-100/90 leading-snug">
                  „Siema mordo! Widziałem Twojego posta na Insta ({crew.triggeredCarLabel || 'sportowa fura'}) — skąd masz tyle pieniędzy?! Chcę pracować z Tobą: Ty włamujesz się do aut, a ja odwożę je do dziupli i wypłacam Ci od ręki <strong>80% działki w gotówce</strong> (biorę 20% prowizji i zmniejszam ryzyko wpadki o <strong>50%</strong>).”
                </p>
                {crew.unreadOffer ? (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateSave(acceptSchoolFriendCarCrewOffer(save));
                      setFeedbackBanner({
                        tone: 'ok',
                        text: '🤝 Przyjąłeś układ z Kapim! Podczas włamań do aut możesz teraz wezwać kolegę, który odstawi auto do dziupli i wypłaci Ci 80% gotówki od ręki (-50% ryzyka).',
                      });
                    }}
                    className="w-full min-h-[38px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px] px-3 py-2 cursor-pointer transition-colors"
                  >
                    🤝 Przyjmij układ z Kapim (80% gotówki od ręki · -50% ryzyka)
                  </button>
                ) : (
                  <div className="flex items-center justify-between text-[10px] font-mono font-bold text-emerald-800 dark:text-emerald-300 pt-1 border-t border-emerald-200 dark:border-emerald-800/60">
                    <span>Układ aktywny (-50% ryzyka · 80% wypłaty)</span>
                    <span>
                      Auta: {crew.carsDeliveredCount} · Zarobek: {formatPLN(crew.totalEarnedPln)}
                    </span>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Expandable Police OSINT Surveillance Drawer */}
          {showOsintDrawer && (
            <div className="mx-3 mt-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-rose-500 shrink-0" />
                  <p className="text-xs font-extrabold">
                    Obserwacja Policji z ukrycia (OSINT)
                  </p>
                </div>
                <span className="font-mono text-xs font-bold tabular-nums">
                  {surveillancePct}% · {surveillanceLabel}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    surveillancePct >= 65
                      ? 'bg-rose-500'
                      : surveillancePct >= 28
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${surveillancePct}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                Publiczne zdjęcia aut, tablic, prędkości 200+ km/h i plików gotówki (szczególnie bez legalnego etatu) przyciągają wydział cyberprzestępczości, przyspieszają patrole w mieście i trafiają do akt mSĄD.
              </p>
              {ig.osintNotes.length > 0 && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Zebrane ślady cyfrowe ({ig.osintNotes.length})
                  </p>
                  <ul className="space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
                    {ig.osintNotes.slice(0, 5).map((note, idx) => (
                      <li key={idx} className="leading-snug">
                        • {note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Profile Header Section */}
          <div className="p-3.5 space-y-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3.5">
              {/* Circular Avatar */}
              <div className="p-[2.5px] rounded-full bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] shrink-0">
                <div className="p-[2px] rounded-full bg-white dark:bg-slate-950">
                  {ig.avatarMode === 'custom' && ig.customAvatarDataUrl ? (
                    <SafePostImage
                      src={ig.customAvatarDataUrl}
                      alt={save.playerName}
                      className="w-16 h-16 rounded-full object-cover bg-slate-900"
                    />
                  ) : (
                    <CharacterAvatarThumb save={save} className="w-16 h-16" />
                  )}
                </div>
              </div>

              {/* Counts */}
              <div className="flex-1 grid grid-cols-3 gap-1 text-center">
                <div>
                  <p className="font-mono text-sm font-extrabold tabular-nums">
                    {ig.posts.length}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">Posty</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-extrabold tabular-nums">
                    {ig.followersCount}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">Obserwujący</p>
                </div>
                <div>
                  <p
                    className={`font-mono text-sm font-extrabold tabular-nums ${
                      surveillancePct >= 65
                        ? 'text-rose-600 dark:text-rose-400'
                        : surveillancePct >= 28
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {surveillancePct}%
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">OSINT</p>
                </div>
              </div>
            </div>

            {/* Name, Bio & Profile Photo Action */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <p className="text-xs font-extrabold truncate">{save.playerName}</p>
                  {(() => {
                    const moodInfo = getHappinessStageInfo(save.happiness, save.substances);
                    return (
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${moodInfo.badgeBorderClass} ${moodInfo.badgeBgClass} ${moodInfo.badgeTextClass}`}
                        title={moodInfo.description}
                      >
                        <span>{moodInfo.emoji}</span>
                        <span>
                          {moodInfo.displayLabel} ({moodInfo.value}%)
                        </span>
                      </span>
                    );
                  })()}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBioDraft(ig.bio);
                    setEditingBio((v) => !v);
                  }}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Pencil className="w-3 h-3" />
                  Bio
                </button>
              </div>

              {editingBio ? (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={bioDraft}
                    onChange={(e) => setBioDraft(e.target.value)}
                    maxLength={140}
                    className="flex-1 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateSave(updateInstagramBio(save, bioDraft));
                      setEditingBio(false);
                    }}
                    className="min-h-[38px] px-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    OK
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                  {ig.bio}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAvatarModal(true)}
                  className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Zmień zdjęcie profilowe
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setComposerOpen(true);
                    setWizardStep(0);
                  }}
                  className="min-h-[44px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 hover:opacity-90 px-2.5 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Dodaj post
                </button>
              </div>
            </div>
          </div>

          {/* Feed vs Grid Tabs */}
          <div className="grid grid-cols-2 border-b border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('feed')}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
                viewMode === 'feed'
                  ? 'border-slate-900 dark:border-white text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-500'
              }`}
            >
              <LayoutList className="w-4 h-4" />
              Tablica ({ig.posts.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
                viewMode === 'grid'
                  ? 'border-slate-900 dark:border-white text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-500'
              }`}
            >
              <Grid3X3 className="w-4 h-4" />
              Siatka
            </button>
          </div>

          {/* Posts Feed or Grid */}
          {ig.posts.length === 0 ? (
            <div className="p-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-900 text-slate-500 flex items-center justify-center mx-auto">
                <Camera className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold">Twój profil nie ma jeszcze postów</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Wgraj własne zdjęcie z telefonu lub komputera, opisz co na nim widać i sprawdź reakcje obserwujących oraz czujność policji.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setComposerOpen(true);
                  setWizardStep(0);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-[#dd2a7b] to-[#8134af] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <ImagePlus className="w-4 h-4" />
                Dodaj pierwszy post
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-3 gap-0.5 p-0.5">
              {ig.posts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => setSelectedPostModal(post)}
                  className="relative aspect-square overflow-hidden bg-slate-900 cursor-pointer group"
                >
                  <SafePostImage
                    src={post.imageDataUrl}
                    alt={post.caption || 'Post'}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-1.5 py-1 flex items-center justify-between text-[10px] text-white font-mono tabular-nums">
                    <span>❤️ {post.likesCount}</span>
                    {post.osintRiskDelta >= 15 && <span>👁️</span>}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {ig.posts.map((post) => (
                <article key={post.id} className="py-3.5 space-y-2.5">
                  {/* Post Author Row */}
                  <div className="px-3.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {ig.avatarMode === 'custom' && ig.customAvatarDataUrl ? (
                        <SafePostImage
                          src={ig.customAvatarDataUrl}
                          alt={save.playerName}
                          className="w-8 h-8 rounded-full object-cover shrink-0 bg-slate-900"
                        />
                      ) : (
                        <CharacterAvatarThumb save={save} className="w-8 h-8" />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{ig.handle}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
                          <MapPin className="w-2.5 h-2.5 shrink-0" />
                          {post.locationTag} · {formatShortDatePL(post.createdDate)}{' '}
                          {formatGameTime(post.createdTimeMinutes)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onUpdateSave(deleteInstagramPost(save, post.id))}
                      title="Usuń post z profilu"
                      aria-label="Usuń post"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Post Media */}
                  <div className="bg-slate-950">
                    <SafePostImage
                      src={post.imageDataUrl}
                      alt={post.caption || 'Zdjęcie z posta'}
                      className="w-full max-h-[270px] object-cover block"
                    />
                  </div>

                  {/* Action Bar */}
                  <div className="px-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onUpdateSave(toggleInstagramPostLike(save, post.id))}
                          className={`min-h-[38px] inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer tabular-nums ${
                            post.likedByMe
                              ? 'text-rose-500'
                              : 'text-slate-700 dark:text-slate-200 hover:text-rose-500'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${post.likedByMe ? 'fill-current' : ''}`} />
                          {post.likesCount}
                        </button>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                          <MessageCircle className="w-4 h-4" />
                          {post.comments.length}
                        </span>
                      </div>

                      {post.osintRiskDelta > 0 && (
                        <span
                          className={`text-[10px] font-mono font-bold tabular-nums ${
                            post.osintRiskDelta >= 20
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          👁️ +{post.osintRiskDelta}% OSINT
                        </span>
                      )}
                    </div>

                    {/* Caption + Hashtags */}
                    <p className="text-xs leading-relaxed">
                      <span className="font-bold mr-1.5">{ig.handle}</span>
                      {post.caption}
                      {post.hashtags.length > 0 && (
                        <span className="text-sky-600 dark:text-sky-400 ml-1.5 font-medium">
                          {post.hashtags.join(' ')}
                        </span>
                      )}
                    </p>

                    {/* Quiet Tag Metadata */}
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                      {renderDetailLabelList(post)}
                    </p>

                    {/* Comments */}
                    {post.comments.length > 0 && (
                      <div className="pt-1.5 space-y-1 border-t border-slate-100 dark:border-slate-900">
                        {post.comments.map((cmt) => (
                          <p
                            key={cmt.id}
                            className={`text-[11px] leading-snug ${
                              cmt.tone === 'police_warning'
                                ? 'text-rose-700 dark:text-rose-300'
                                : 'text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <span className="font-bold mr-1.5">{cmt.authorHandle}</span>
                            {cmt.text}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* PROFILE PHOTO PICKER MODAL */}
      {/* ============================================================ */}
      {showAvatarModal && (
        <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <div className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-extrabold">📷 Zmień zdjęcie profilowe</p>
              <button
                type="button"
                onClick={() => setShowAvatarModal(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  onUpdateSave(updateInstagramAvatar(save, 'character'));
                  setShowAvatarModal(false);
                  setFeedbackBanner({
                    tone: 'ok',
                    text: 'Ustawiono awatar postaci z zakładki 👤 JA jako zdjęcie profilowe.',
                  });
                }}
                className={`w-full min-h-[52px] rounded-xl border p-3 flex items-center gap-3 text-left cursor-pointer ${
                  ig.avatarMode === 'character'
                    ? 'border-fuchsia-500 bg-fuchsia-50 dark:bg-fuchsia-950/35'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <CharacterAvatarThumb save={save} className="w-10 h-10" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold">Użyj awatara postaci z zakładki 👤 JA</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Odzwierciedla aktualny strój i kominiarkę Twojej postaci
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={compressingImg}
                onClick={() => avatarInputRef.current?.click()}
                className={`w-full min-h-[52px] rounded-xl border p-3 flex items-center gap-3 text-left cursor-pointer ${
                  ig.avatarMode === 'custom'
                    ? 'border-fuchsia-500 bg-fuchsia-50 dark:bg-fuchsia-950/35'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0">
                  <Upload className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold">
                    {compressingImg ? 'Wgrywanie zdjęcia...' : '📁 Wgraj własne zdjęcie z urządzenia'}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Dowolny obrazek z dysku/telefonu — zapisywany trwale w stanie gry
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* GRID POST PREVIEW MODAL */}
      {/* ============================================================ */}
      {selectedPostModal && (
        <div className="absolute inset-0 z-30 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="w-full max-h-[90%] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-y-auto shadow-2xl">
            <div className="p-2.5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="text-xs font-bold">{ig.handle}</span>
              <button
                type="button"
                onClick={() => setSelectedPostModal(null)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <SafePostImage
              src={selectedPostModal.imageDataUrl}
              alt={selectedPostModal.caption}
              className="w-full max-h-56 object-cover bg-slate-950"
            />
            <div className="p-3 space-y-2">
              <p className="text-xs font-bold">
                ❤️ {selectedPostModal.likesCount} · {selectedPostModal.locationTag}
              </p>
              <p className="text-xs">{selectedPostModal.caption}</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                {renderDetailLabelList(selectedPostModal)}
              </p>
              <div className="space-y-1 pt-1 border-t border-slate-100 dark:border-slate-800">
                {selectedPostModal.comments.map((c) => (
                  <p key={c.id} className="text-[11px]">
                    <span className="font-bold mr-1">{c.authorHandle}</span>
                    {c.text}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
