import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Film,
  Gauge,
  Image as ImageIcon,
  Instagram,
  RefreshCw,
  Sparkles,
  Square,
  Zap,
  ZapOff,
} from 'lucide-react';
import { GalleryPhoto, SaveGame } from '../../game/types';
import { saveVehiclePhoto } from '../../game/vehiclePhotosDb';
import {
  CAMERA_ANGLE_META,
  CameraAngleMode,
  generateStudioFallbackPhoto,
  getPhoneCameraLiveContext,
  getSessionVideoUrl,
  PhoneCameraLiveContext,
  queueInstagramShare,
  requestPhoneCameraCapture,
  storeSessionVideoUrl,
  triggerPhoneCameraBrightFlash,
} from '../../game/phoneCameraBridge';

interface PhoneCameraAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onOpenInstagram: () => void;
  onOpenGallery: () => void;
}

const ANGLE_ORDER: CameraAngleMode[] = [
  'auto_bright',
  'front_34',
  'side_profile',
  'cockpit_speed',
  'cockpit_shot',
  'top_down_2d',
  'wide',
];

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function makePhotoId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
}

export const PhoneCameraApp: React.FC<PhoneCameraAppProps> = ({
  save,
  onUpdateSave,
  onOpenInstagram,
  onOpenGallery,
}) => {
  const [mode, setMode] = useState<'photo' | 'video'>('photo');
  const [angle, setAngle] = useState<CameraAngleMode>('auto_bright');
  const [flash, setFlash] = useState<boolean>(true);
  const [showSpeedOverlay, setShowSpeedOverlay] = useState<boolean>(true);
  const [liveCtx, setLiveCtx] = useState<PhoneCameraLiveContext>(() => getPhoneCameraLiveContext());
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recSec, setRecSec] = useState<number>(0);
  const [flashAnim, setFlashAnim] = useState<boolean>(false);
  const [brightNotice, setBrightNotice] = useState<string | null>(null);
  const [capturedItem, setCapturedItem] = useState<GalleryPhoto | null>(null);
  const [vehicleAssignNotice, setVehicleAssignNotice] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recChunksRef = useRef<Blob[]>([]);
  const recStartMsRef = useRef<number>(0);
  const recIntervalRef = useRef<number | null>(null);
  const lastThumbRef = useRef<string>('');
  const maxRecSec = 15;

  const activeGarageCar = useMemo(() => {
    const cars = save.ownedCars || [];
    if (cars.length === 0) return null;
    const activeId = save.activeDrive?.carId;
    return (activeId ? cars.find((c) => c.id === activeId) : undefined) ?? cars[0];
  }, [save.ownedCars, save.activeDrive?.carId]);

  const fallbackCarLabel = activeGarageCar
    ? `${activeGarageCar.config.brand} ${activeGarageCar.config.modelName}`
    : 'Kadr uliczny';

  const isNightFallback = save.currentTimeMinutes >= 20 * 60 || save.currentTimeMinutes < 5 * 60;

  // Poll live context & auto-switch to cockpit_speed when driving if user hasn't picked a manual angle
  useEffect(() => {
    let rafId = 0;
    let lastDrawMs = 0;

    const tick = (now: number) => {
      if (now - lastDrawMs >= 110) {
        lastDrawMs = now;
        const ctxNow = getPhoneCameraLiveContext();
        setLiveCtx(ctxNow);

        // Render live viewfinder preview straight from game canvas (or sleek fallback)
        const pv = previewCanvasRef.current;
        if (pv && ctxNow.inLiveScene && ctxNow.canvas && ctxNow.canvas.width > 0 && ctxNow.canvas.height > 0) {
          const pctx = pv.getContext('2d');
          if (pctx) {
            const src = ctxNow.canvas;
            const outW = pv.width;
            const outH = pv.height;
            const cropScale =
              angle === 'wide' || angle === 'top_down_2d'
                ? 0.88
                : angle === 'cockpit_speed' || angle === 'cockpit_shot'
                  ? 0.74
                  : 0.56;
            const cropW = Math.min(src.width, Math.round(src.width * cropScale));
            const cropH = Math.min(src.height, Math.round(cropW * (outH / outW)));

            let cx = src.width / 2;
            let cy = src.height / 2;
            if (ctxNow.targetScreenX !== undefined && ctxNow.targetScreenY !== undefined) {
              const rect = src.getBoundingClientRect();
              const dprX = src.width / Math.max(1, rect.width);
              const dprY = src.height / Math.max(1, rect.height);
              cx = (ctxNow.targetScreenX - rect.left) * dprX;
              cy = (ctxNow.targetScreenY - rect.top) * dprY;
            }
            const sx = Math.max(0, Math.min(src.width - cropW, Math.round(cx - cropW / 2)));
            const sy = Math.max(0, Math.min(src.height - cropH, Math.round(cy - cropH / 2)));
            try {
              pctx.drawImage(src, sx, sy, cropW, cropH, 0, 0, outW, outH);
              // Brighter angle exposure lift preview
              const lift = CAMERA_ANGLE_META[angle].exposureLift + (flash ? 0.08 : 0);
              const grad = pctx.createRadialGradient(
                outW * 0.45,
                outH * 0.42,
                10,
                outW * 0.5,
                outH * 0.5,
                outW * 0.7
              );
              grad.addColorStop(0, `rgba(255, 252, 232, ${lift})`);
              grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
              pctx.fillStyle = grad;
              pctx.fillRect(0, 0, outW, outH);
            } catch {
              // ignore tainted canvas edge cases
            }
          }
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [angle, flash]);

  useEffect(() => {
    return () => {
      if (recIntervalRef.current) window.clearInterval(recIntervalRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const saveMediaToGallery = (item: GalleryPhoto) => {
    const existing = save.galleryPhotos || [];
    const nextPhotos = [item, ...existing].slice(0, 40);
    onUpdateSave({
      ...save,
      galleryPhotos: nextPhotos,
    });
  };

  const handleTakePhoto = () => {
    setVehicleAssignNotice(null);
    const angleMeta = CAMERA_ANGLE_META[angle];
    const hasCarContext = liveCtx.hasNearbyCar || liveCtx.isDriving || Boolean(activeGarageCar);

    setFlashAnim(true);
    window.setTimeout(() => setFlashAnim(false), 260);
    setBrightNotice(
      hasCarContext
        ? `Kamera złapała jaśniejszy kąt (${angleMeta.shortLabel})`
        : 'Zapisano ujęcie scenerii'
    );
    window.setTimeout(() => setBrightNotice(null), 2200);

    // Highlight bright angle directly on the live scenery canvas
    if (liveCtx.inLiveScene) {
      triggerPhoneCameraBrightFlash({
        angleLabel: angleMeta.label,
        hasCar: liveCtx.hasNearbyCar || liveCtx.isDriving,
        durationMs: 1100,
      });
    }

    const captured = requestPhoneCameraCapture({
      angle,
      flash,
      includeSpeedHud: showSpeedOverlay && liveCtx.isDriving,
    });

    if (captured) {
      const carName = captured.carLabel || (liveCtx.hasNearbyCar ? fallbackCarLabel : undefined);
      const speedVal = Math.round(captured.speedKmh || 0);
      const title = captured.isDriving && speedVal >= 10
        ? `${carName || 'Jazda'} · ${speedVal} km/h`
        : carName
          ? `${carName} (${angleMeta.shortLabel})`
          : `Sceneria · ${captured.locationLabel}`;

      const photo: GalleryPhoto = {
        id: makePhotoId('cam_photo'),
        title,
        date: save.currentDate,
        scenery: `${captured.isNight ? 'Nocna sceneria' : 'Dzienna sceneria'} · ${angleMeta.label}`,
        dataUrl: captured.dataUrl,
        mediaType: 'photo',
        usedFlash: flash,
        cameraModel: 'Aparat w telefonie',
        carLabel: carName,
        carHp: captured.carHp ?? activeGarageCar?.config.hp,
        isSportsCar: Boolean((captured.carHp ?? activeGarageCar?.config.hp ?? 0) >= 320),
        speedKmh: speedVal > 0 ? speedVal : undefined,
        carAngleLabel: angleMeta.label,
        locationLabel: captured.locationLabel,
        isDrivingCapture: captured.isDriving,
      };
      saveMediaToGallery(photo);
      setCapturedItem(photo);
      return;
    }

    // Fallback outside LiveSceneView using active garage car
    const fallbackUrl = generateStudioFallbackPhoto({
      carLabel: fallbackCarLabel,
      paintHex: activeGarageCar?.config.paintHex,
      angle,
      flash,
      isNight: isNightFallback,
      locationLabel: liveCtx.locationLabel || 'Garaż / Miasto',
      dateLabel: save.currentDate,
      speedKmh: angle === 'cockpit_speed' ? 118 : 0,
    });
    const photo: GalleryPhoto = {
      id: makePhotoId('cam_photo'),
      title: `${fallbackCarLabel} (${angleMeta.shortLabel})`,
      date: save.currentDate,
      scenery: `${isNightFallback ? 'Nocna sceneria' : 'Dzienna sceneria'} · ${angleMeta.label}`,
      dataUrl: fallbackUrl,
      mediaType: 'photo',
      usedFlash: flash,
      cameraModel: 'Aparat w telefonie',
      carLabel: activeGarageCar ? fallbackCarLabel : undefined,
      carHp: activeGarageCar?.config.hp,
      isSportsCar: Boolean((activeGarageCar?.config.hp ?? 0) >= 320),
      carAngleLabel: angleMeta.label,
      locationLabel: 'Centrum',
      isDrivingCapture: angle === 'cockpit_speed',
    };
    saveMediaToGallery(photo);
    setCapturedItem(photo);
  };

  const stopRecording = () => {
    if (recIntervalRef.current) {
      window.clearInterval(recIntervalRef.current);
      recIntervalRef.current = null;
    }
    setIsRecording(false);

    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
      return;
    }

    // Fallback video record entry (when MediaRecorder isn't available)
    const duration = Math.max(1, Math.round((Date.now() - recStartMsRef.current) / 1000));
    const angleMeta = CAMERA_ANGLE_META[angle];
    const thumb =
      lastThumbRef.current ||
      generateStudioFallbackPhoto({
        carLabel: liveCtx.carLabel || fallbackCarLabel,
        paintHex: activeGarageCar?.config.paintHex,
        angle,
        flash,
        isNight: liveCtx.isNight,
        locationLabel: liveCtx.locationLabel,
        dateLabel: save.currentDate,
        speedKmh: liveCtx.speedKmh,
        isVideo: true,
      });

    const item: GalleryPhoto = {
      id: makePhotoId('cam_vid'),
      title: liveCtx.isDriving
        ? `Film z jazdy${liveCtx.speedKmh > 5 ? ` · ${Math.round(liveCtx.speedKmh)} km/h` : ''}`
        : `Film · ${liveCtx.carLabel || fallbackCarLabel}`,
      date: save.currentDate,
      scenery: `${liveCtx.isNight ? 'Nocne nagranie' : 'Dzienne nagranie'} · ${angleMeta.label}`,
      dataUrl: thumb,
      mediaType: 'video',
      durationSec: duration,
      usedFlash: flash,
      cameraModel: 'Aparat w telefonie (Wideo)',
      carLabel: liveCtx.carLabel || (activeGarageCar ? fallbackCarLabel : undefined),
      carHp: liveCtx.carHp ?? activeGarageCar?.config.hp,
      speedKmh: Math.round(liveCtx.speedKmh) || undefined,
      carAngleLabel: angleMeta.label,
      locationLabel: liveCtx.locationLabel,
      isDrivingCapture: liveCtx.isDriving,
    };
    saveMediaToGallery(item);
    setCapturedItem(item);
  };

  const handleToggleRecording = () => {
    if (isRecording) {
      stopRecording();
      return;
    }

    const angleMeta = CAMERA_ANGLE_META[angle];
    const ctxNow = getPhoneCameraLiveContext();
    recStartMsRef.current = Date.now();
    setRecSec(0);
    setIsRecording(true);
    setBrightNotice('Nagrywanie w toku — uchwyć jazdę lub prędkość!');
    window.setTimeout(() => setBrightNotice(null), 1800);

    // Grab initial thumbnail right away
    const initCap = requestPhoneCameraCapture({
      angle,
      flash,
      includeSpeedHud: showSpeedOverlay && ctxNow.isDriving,
    });
    lastThumbRef.current =
      initCap?.dataUrl ||
      generateStudioFallbackPhoto({
        carLabel: ctxNow.carLabel || fallbackCarLabel,
        paintHex: activeGarageCar?.config.paintHex,
        angle,
        flash,
        isNight: ctxNow.isNight,
        locationLabel: ctxNow.locationLabel,
        dateLabel: save.currentDate,
        speedKmh: ctxNow.speedKmh,
        isVideo: true,
      });

    const startSpeed = Math.round(ctxNow.speedKmh || 0);
    const startCar = ctxNow.carLabel || (ctxNow.hasNearbyCar || activeGarageCar ? fallbackCarLabel : undefined);
    const startDriving = ctxNow.isDriving;
    const startLoc = ctxNow.locationLabel;
    const startNight = ctxNow.isNight;

    // Try real canvas MediaRecorder if live scenery canvas is present
    const srcCanvas = ctxNow.canvas;
    if (
      srcCanvas &&
      typeof srcCanvas.captureStream === 'function' &&
      typeof MediaRecorder !== 'undefined'
    ) {
      try {
        recChunksRef.current = [];
        const stream = srcCanvas.captureStream(20);
        const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
          ? 'video/webm;codecs=vp8'
          : MediaRecorder.isTypeSupported('video/webm')
            ? 'video/webm'
            : '';
        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1_200_000 })
          : new MediaRecorder(stream);

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            recChunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = () => {
          const duration = Math.max(1, Math.round((Date.now() - recStartMsRef.current) / 1000));
          const endCtx = getPhoneCameraLiveContext();
          const peakSpeed = Math.max(startSpeed, Math.round(endCtx.speedKmh || 0));
          const id = makePhotoId('cam_vid');
          let blobUrl: string | undefined;
          if (recChunksRef.current.length > 0) {
            const blob = new Blob(recChunksRef.current, { type: mimeType || 'video/webm' });
            blobUrl = URL.createObjectURL(blob);
            storeSessionVideoUrl(id, blobUrl);
          }

          const item: GalleryPhoto = {
            id,
            title:
              startDriving && peakSpeed >= 10
                ? `Film z jazdy · ${peakSpeed} km/h`
                : `Film · ${startCar || startLoc}`,
            date: save.currentDate,
            scenery: `${startNight ? 'Nocne nagranie' : 'Dzienne nagranie'} · ${angleMeta.label}`,
            dataUrl: lastThumbRef.current,
            mediaType: 'video',
            videoDataUrl: blobUrl,
            durationSec: duration,
            usedFlash: flash,
            cameraModel: 'Aparat w telefonie (Wideo)',
            carLabel: startCar,
            carHp: ctxNow.carHp ?? activeGarageCar?.config.hp,
            isSportsCar: Boolean((ctxNow.carHp ?? activeGarageCar?.config.hp ?? 0) >= 320),
            speedKmh: peakSpeed > 0 ? peakSpeed : undefined,
            carAngleLabel: angleMeta.label,
            locationLabel: startLoc,
            isDrivingCapture: startDriving,
          };
          saveMediaToGallery(item);
          setCapturedItem(item);
          recorderRef.current = null;
        };

        recorderRef.current = recorder;
        recorder.start(400);
      } catch {
        recorderRef.current = null;
      }
    }

    recIntervalRef.current = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - recStartMsRef.current) / 1000);
      setRecSec(elapsed);
      if (elapsed >= maxRecSec) {
        stopRecording();
      }
    }, 250);
  };

  const handleShareInstagram = (item: GalleryPhoto) => {
    queueInstagramShare(item);
    onOpenInstagram();
  };

  const handleAssignPhotoToActiveVehicle = async (slot: 'cockpit' | 'top_down') => {
    if (!capturedItem || !activeGarageCar) return;
    try {
      await saveVehiclePhoto({
        vehicleId: activeGarageCar.id,
        slot,
        dataUrl: capturedItem.dataUrl,
        fileName: `${slot}_${Date.now()}.jpg`,
        width: 640,
        height: 360,
      });
      const prevCfg = save.customVehicleScenery?.[activeGarageCar.id] ?? {
        cockpitApplied: false,
        topDownApplied: false,
        topDownRotationDeg: 0 as const,
      };
      onUpdateSave({
        ...save,
        customVehicleScenery: {
          ...(save.customVehicleScenery || {}),
          [activeGarageCar.id]: {
            ...prevCfg,
            cockpitApplied: slot === 'cockpit' ? true : prevCfg.cockpitApplied,
            cockpitPhotoSaved: slot === 'cockpit' ? true : prevCfg.cockpitPhotoSaved,
            topDownApplied: slot === 'top_down' ? true : prevCfg.topDownApplied,
            topDownPhotoSaved: slot === 'top_down' ? true : prevCfg.topDownPhotoSaved,
            savedPermanentlyAt: Date.now(),
          },
        },
      });
      setVehicleAssignNotice(
        slot === 'cockpit'
          ? `Ustawiono jako kokpit w: ${fallbackCarLabel}`
          : `Ustawiono jako widok 2D z góry w: ${fallbackCarLabel}`
      );
    } catch {
      setVehicleAssignNotice('Nie udało się przypisać zdjęcia do pojazdu.');
    }
  };

  // Post-capture review sheet
  if (capturedItem) {
    const playableUrl =
      capturedItem.mediaType === 'video'
        ? getSessionVideoUrl(capturedItem.id, capturedItem.videoDataUrl)
        : undefined;

    return (
      <div className="h-full bg-slate-950 text-white flex flex-col">
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-800 shrink-0">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-white truncate">
              {capturedItem.mediaType === 'video' ? '🎬 Nagrano film!' : '📸 Zrobiono zdjęcie!'}
            </p>
            <p className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
              <Check className="w-3 h-3" /> Zapisano w Galerii
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCapturedItem(null)}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" /> Nowe
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-black">
            {playableUrl ? (
              <video
                src={playableUrl}
                poster={capturedItem.dataUrl}
                controls
                autoPlay
                loop
                muted
                playsInline
                className="w-full max-h-56 object-contain bg-black"
              />
            ) : (
              <img
                src={capturedItem.dataUrl}
                alt={capturedItem.title}
                className="w-full h-52 object-cover"
              />
            )}
            <div className="absolute top-2 left-2 flex flex-wrap gap-1">
              {capturedItem.mediaType === 'video' && (
                <span className="rounded bg-rose-600/95 px-1.5 py-0.5 text-[9px] font-black uppercase">
                  FILM {capturedItem.durationSec ?? 1}s
                </span>
              )}
              {typeof capturedItem.speedKmh === 'number' && capturedItem.speedKmh > 0 && (
                <span className="rounded bg-slate-950/90 border border-amber-400/50 px-1.5 py-0.5 text-[9px] font-mono font-bold text-amber-300">
                  {capturedItem.speedKmh} km/h
                </span>
              )}
              {capturedItem.carAngleLabel && (
                <span className="rounded bg-sky-500/85 px-1.5 py-0.5 text-[9px] font-bold text-white">
                  {capturedItem.carAngleLabel}
                </span>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 space-y-1 text-[11px]">
            <p className="font-bold text-white truncate">{capturedItem.title}</p>
            <p className="text-slate-400">
              {capturedItem.locationLabel || 'Centrum'} · {capturedItem.scenery}
            </p>
          </div>

          {capturedItem.mediaType === 'photo' && activeGarageCar && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2.5 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Użyj dla pojazdu: {fallbackCarLabel}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleAssignPhotoToActiveVehicle('cockpit')}
                  className="min-h-[38px] rounded-xl border border-sky-500/50 bg-sky-950/60 hover:bg-sky-900/70 px-2 text-[10px] font-bold text-sky-200 cursor-pointer"
                >
                  🚗 Ustaw jako kokpit auta
                </button>
                <button
                  type="button"
                  onClick={() => void handleAssignPhotoToActiveVehicle('top_down')}
                  className="min-h-[38px] rounded-xl border border-emerald-500/50 bg-emerald-950/60 hover:bg-emerald-900/70 px-2 text-[10px] font-bold text-emerald-200 cursor-pointer"
                >
                  🛰️ Ustaw jako 2D z góry auta
                </button>
              </div>
              {vehicleAssignNotice && (
                <p className="text-[10px] font-semibold text-emerald-300">{vehicleAssignNotice}</p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => handleShareInstagram(capturedItem)}
            className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-lg hover:brightness-110 active:scale-[0.98] transition cursor-pointer"
          >
            <Instagram className="w-4 h-4" />
            Wyślij na Instagram (pochwal się!)
          </button>

          <button
            type="button"
            onClick={onOpenGallery}
            className="w-full min-h-[40px] rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Otwórz Galerię
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-black text-white flex flex-col select-none relative overflow-hidden">
      {/* Shutter / Bright Angle Flash Overlay */}
      {flashAnim && (
        <div className="pointer-events-none absolute inset-0 z-30 bg-white/85 transition-opacity" />
      )}

      {/* Top camera bar */}
      <div className="flex items-center justify-between px-3 py-2 bg-black/80 border-b border-slate-900 z-10 shrink-0">
        <button
          type="button"
          onClick={() => setFlash((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold border cursor-pointer ${
            flash
              ? 'border-amber-400/70 bg-amber-500/20 text-amber-300'
              : 'border-slate-700 bg-slate-900 text-slate-400'
          }`}
        >
          {flash ? <Zap className="w-3 h-3" /> : <ZapOff className="w-3 h-3" />}
          {flash ? 'Flash ON' : 'OFF'}
        </button>

        <div className="flex items-center gap-1.5">
          {isRecording && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-mono font-black animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              REC {formatTimer(recSec)}
            </span>
          )}
          {liveCtx.isDriving && (
            <button
              type="button"
              onClick={() => setShowSpeedOverlay((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-mono font-bold border cursor-pointer ${
                showSpeedOverlay
                  ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
              title="Pokaż prędkość km/h na nagraniu/zdjęciu"
            >
              <Gauge className="w-3 h-3" />
              {Math.round(liveCtx.speedKmh)} km/h
            </button>
          )}
        </div>
      </div>

      {/* Viewfinder */}
      <div className="relative flex-1 min-h-0 bg-slate-950 overflow-hidden flex items-center justify-center">
        {liveCtx.inLiveScene ? (
          <canvas
            ref={previewCanvasRef}
            width={420}
            height={280}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-b from-slate-900 to-black">
            <div className="w-14 h-14 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center mb-2.5">
              <Camera className="w-7 h-7 text-amber-300" />
            </div>
            <p className="text-xs font-bold text-slate-100">{fallbackCarLabel}</p>
            <p className="text-[10px] text-slate-400 mt-1 leading-snug">
              Wejdź do zakładki „Na żywo”, aby nagrywać jazdę, prędkość i robić zdjęcia w realnej scenerii. Teraz zrobisz ujęcie studyjne swojego auta.
            </p>
          </div>
        )}

        {/* Rule-of-thirds light grid */}
        <div className="pointer-events-none absolute inset-0 opacity-20">
          <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white" />
          <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white" />
          <div className="absolute top-1/3 left-0 right-0 h-px bg-white" />
          <div className="absolute top-2/3 left-0 right-0 h-px bg-white" />
        </div>

        {/* Bright-angle car lock reticle */}
        {(liveCtx.hasNearbyCar || liveCtx.isDriving) && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="w-28 h-20 rounded-xl border-2 border-amber-300/80 shadow-[0_0_24px_rgba(252,211,77,0.35)] relative">
              <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/75 border border-amber-300/50 px-2 py-0.5 text-[9px] font-bold text-amber-200 inline-flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5" />
                {CAMERA_ANGLE_META[angle].shortLabel}
              </span>
            </div>
          </div>
        )}

        {/* Live HUD telemetry watermark */}
        {liveCtx.inLiveScene && (
          <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2 text-[9px] font-mono">
            <span className="rounded bg-black/70 px-1.5 py-0.5 text-slate-200 truncate">
              {liveCtx.carLabel || liveCtx.locationLabel}
            </span>
            {liveCtx.isDriving && showSpeedOverlay && (
              <span className="rounded bg-black/80 border border-cyan-400/50 px-1.5 py-0.5 text-cyan-200 font-bold shrink-0">
                {Math.round(liveCtx.speedKmh)} km/h
              </span>
            )}
          </div>
        )}

        {brightNotice && (
          <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 rounded-full bg-amber-400/95 text-slate-950 px-3 py-1 text-[10px] font-extrabold shadow-lg whitespace-nowrap">
            {brightNotice}
          </div>
        )}
      </div>

      {/* Angle selector strip */}
      <div className="bg-black/95 border-t border-slate-900 px-2 py-1.5 overflow-x-auto flex items-center gap-1.5 shrink-0">
        {ANGLE_ORDER.map((aId) => {
          const active = angle === aId;
          return (
            <button
              key={aId}
              type="button"
              onClick={() => setAngle(aId)}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold transition cursor-pointer ${
                active
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-600'
              }`}
            >
              {CAMERA_ANGLE_META[aId].shortLabel}
            </button>
          );
        })}
      </div>

      {/* Mode toggle + Shutter controls */}
      <div className="bg-black px-3 pt-2 pb-3 space-y-2.5 shrink-0">
        <div className="flex items-center justify-center gap-4 text-[11px] font-extrabold">
          <button
            type="button"
            disabled={isRecording}
            onClick={() => setMode('photo')}
            className={`inline-flex items-center gap-1 cursor-pointer transition ${
              mode === 'photo' ? 'text-amber-300' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Camera className="w-3.5 h-3.5" /> ZDJĘCIE
          </button>
          <button
            type="button"
            disabled={isRecording}
            onClick={() => setMode('video')}
            className={`inline-flex items-center gap-1 cursor-pointer transition ${
              mode === 'video' ? 'text-rose-400' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Film className="w-3.5 h-3.5" /> FILM
          </button>
        </div>

        <div className="flex items-center justify-between px-3">
          <button
            type="button"
            onClick={onOpenGallery}
            className="w-10 h-10 rounded-xl border border-slate-700 bg-slate-900 overflow-hidden flex items-center justify-center cursor-pointer hover:border-slate-500"
            title="Galeria"
          >
            {(save.galleryPhotos || [])[0]?.dataUrl ? (
              <img
                src={save.galleryPhotos[0].dataUrl}
                alt="Ostatnie zdjęcie"
                className="w-full h-full object-cover"
              />
            ) : (
              <ImageIcon className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {mode === 'photo' ? (
            <button
              type="button"
              onClick={handleTakePhoto}
              aria-label="Zrób zdjęcie"
              className="w-16 h-16 rounded-full border-4 border-white p-1 flex items-center justify-center active:scale-95 transition cursor-pointer"
            >
              <span className="w-full h-full rounded-full bg-white hover:bg-amber-100 transition" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleToggleRecording}
              aria-label={isRecording ? 'Zatrzymaj nagrywanie' : 'Nagraj film'}
              className="w-16 h-16 rounded-full border-4 border-white p-1 flex items-center justify-center active:scale-95 transition cursor-pointer"
            >
              {isRecording ? (
                <Square className="w-7 h-7 fill-rose-500 text-rose-500 rounded-sm" />
              ) : (
                <span className="w-full h-full rounded-full bg-rose-600 hover:bg-rose-500 transition" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const latest = (save.galleryPhotos || [])[0];
              if (latest) {
                handleShareInstagram(latest);
              } else {
                onOpenInstagram();
              }
            }}
            className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] flex items-center justify-center text-white shadow cursor-pointer hover:brightness-110"
            title="Instagram"
          >
            <Instagram className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
