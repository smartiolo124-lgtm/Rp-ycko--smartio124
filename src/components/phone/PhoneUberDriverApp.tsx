import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  MapPin,
  Navigation,
  Car,
  Clock,
  Star,
  Wallet,
  History,
  CheckCircle2,
  X,
  RefreshCw,
  ArrowRight,
  Compass,
  UserCheck,
  Flag,
  ChevronRight,
  Map as MapIcon,
  Zap,
  ShieldCheck,
  AlertTriangle,
  Stethoscope,
  Brain,
  Award,
  Power,
  LogOut,
  Fuel,
  Wrench,
  Sparkles,
  Sun,
  Moon,
  FileCheck2,
  Building2,
} from 'lucide-react';
import { SaveGame } from '../../game/types';
import { formatPLN } from '../../game/catalog';
import {
  getActivePhoneMaxChargeCap,
  getEffectivePhoneChargeSource,
  isPlayerInPrison,
  setPhoneChargingState,
  syncPlayerLocationState,
} from '../../game/engine';
import {
  CITY_ROAD_RECTS,
  MC_DX,
  MC_DY,
  WORLD_W,
  WORLD_H,
  Vec2,
} from '../../game/liveWorld';
import {
  UberMapAddress,
  UberMapRegionId,
  UberServiceTier,
  UberPassengerOrder,
  UBER_REGION_LABELS,
  UBER_FLEET_PARTNERS,
  UBER_COSTS,
  isUberNightTime,
  formatTimeClock,
  getActivePlayerUberCar,
  evaluateCarUberEligibility,
  getUberDriverQualificationStatus,
  performUberMedicalExam,
  performUberPsychExam,
  obtainUberTaxiLicense,
  joinUberFleetPartner,
  verifyAndActivateUberDriver,
  setUberDriverOnlineStatus,
  endUberDriverWorkShift,
  washUberCar,
  renewUberCarOc,
  performUberCarInspection,
  refuelUberCarByPlayer,
  repairUberCarByPlayer,
  getRealMapAddresses,
  findNearestMapAddress,
  createCustomAddressUberOrder,
  generateUberPassengerOrders,
  ensureUberDriverState,
  startUberDriverRide,
  pickupUberPassenger,
  completeUberDriverRide,
  cancelUberDriverRide,
} from '../../game/uberDriverSystem';

const formatPln = (val: number) =>
  `${Math.round(val).toLocaleString('pl-PL')} PLN`;

interface PhoneUberDriverAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClosePhone?: () => void;
  onOpenDriverPortal?: () => void;
  onOpenUberCarRental?: () => void;
}

type UberTabId = 'status' | 'navigate' | 'requests' | 'earnings';

const REGION_VIEWPORTS: Record<
  UberMapRegionId | 'all',
  { minX: number; minY: number; w: number; h: number }
> = {
  main_city: { minX: MC_DX - 150, minY: MC_DY - 100, w: 3900, h: 3100 },
  new_city: { minX: MC_DX - 100, minY: MC_DY + 8500, w: 4200, h: 3200 },
  villages: { minX: MC_DX - 7200, minY: MC_DY - 500, w: 15500, h: 7200 },
  torun_slask: { minX: 11500, minY: 16500, w: 18500, h: 17000 },
  coast: { minX: 4000, minY: 500, w: 28000, h: 5500 },
  mountains: { minX: 4000, minY: 36500, w: 28000, h: 8000 },
  all: { minX: 0, minY: 0, w: WORLD_W, h: WORLD_H },
};

function computeUberMiniMapViewport(
  selectedRegion: UberMapRegionId | 'all',
  mapPickerOpen: boolean,
  activeRide: UberPassengerOrder | null,
  customOrderPreview: UberPassengerOrder | null,
  playerApproxPos: Vec2
): { minX: number; minY: number; w: number; h: number } {
  if (activeRide) {
    const minX = Math.min(playerApproxPos.x, activeRide.pickupX, activeRide.dropoffX) - 450;
    const maxX = Math.max(playerApproxPos.x, activeRide.pickupX, activeRide.dropoffX) + 450;
    const minY = Math.min(playerApproxPos.y, activeRide.pickupY, activeRide.dropoffY) - 450;
    const maxY = Math.max(playerApproxPos.y, activeRide.pickupY, activeRide.dropoffY) + 450;
    return {
      minX,
      minY,
      w: Math.max(1600, maxX - minX),
      h: Math.max(1200, maxY - minY),
    };
  }
  if (!mapPickerOpen && customOrderPreview) {
    const minX = Math.min(customOrderPreview.pickupX, customOrderPreview.dropoffX) - 420;
    const maxX = Math.max(customOrderPreview.pickupX, customOrderPreview.dropoffX) + 420;
    const minY = Math.min(customOrderPreview.pickupY, customOrderPreview.dropoffY) - 420;
    const maxY = Math.max(customOrderPreview.pickupY, customOrderPreview.dropoffY) + 420;
    return {
      minX,
      minY,
      w: Math.max(1500, maxX - minX),
      h: Math.max(1100, maxY - minY),
    };
  }
  if (mapPickerOpen && selectedRegion === 'all') {
    return REGION_VIEWPORTS.all;
  }
  return REGION_VIEWPORTS[selectedRegion === 'all' ? 'main_city' : selectedRegion];
}

export const PhoneUberDriverApp: React.FC<PhoneUberDriverAppProps> = ({
  save,
  onUpdateSave,
  onClosePhone,
  onOpenDriverPortal,
  onOpenUberCarRental,
}) => {
  const uberState = useMemo(() => ensureUberDriverState(save), [save]);
  const qual = useMemo(() => getUberDriverQualificationStatus(save), [save]);
  const activeCar = useMemo(() => getActivePlayerUberCar(save), [save]);
  const allAddresses = useMemo(() => getRealMapAddresses(save), [save]);
  const isNightNow = isUberNightTime(save.currentTimeMinutes);
  const currentTimeClock = formatTimeClock(save.currentTimeMinutes);

  const playerApproxPos: Vec2 = useMemo(() => {
    if (
      save.playerLocation &&
      typeof save.playerLocation.x === 'number' &&
      typeof save.playerLocation.y === 'number' &&
      (save.playerLocation.x > 0 || save.playerLocation.y > 0)
    ) {
      return { x: save.playerLocation.x, y: save.playerLocation.y };
    }
    if (save.parkedVehiclePos) {
      return { x: save.parkedVehiclePos.x, y: save.parkedVehiclePos.y };
    }
    return { x: MC_DX + 640, y: MC_DY + 960 };
  }, [save.playerLocation, save.parkedVehiclePos]);

  const nearestPickupDefault = useMemo(
    () => findNearestMapAddress(playerApproxPos, allAddresses),
    [playerApproxPos, allAddresses]
  );

  const [activeTab, setActiveTab] = useState<UberTabId>(() =>
    qual.isActiveDriver && qual.carCheck.eligible ? 'navigate' : 'status'
  );
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState<UberMapRegionId | 'all'>('main_city');
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [mapPickerMode, setMapPickerMode] = useState<'dropoff' | 'pickup'>('dropoff');
  const [selectedTier, setSelectedTier] = useState<UberServiceTier>('UberX');

  const [selectedPickupId, setSelectedPickupId] = useState<string>(
    () => nearestPickupDefault?.id || 'mall'
  );
  const [selectedDropoffId, setSelectedDropoffId] = useState<string | null>(null);
  const [passengerSeed, setPassengerSeed] = useState(0);
  const [toast, setToast] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);

  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const selectedPickup = useMemo(
    () =>
      allAddresses.find((a) => a.id === selectedPickupId) ||
      nearestPickupDefault ||
      allAddresses[0],
    [allAddresses, selectedPickupId, nearestPickupDefault]
  );

  const selectedDropoff = useMemo(
    () =>
      selectedDropoffId
        ? allAddresses.find((a) => a.id === selectedDropoffId) || null
        : null,
    [allAddresses, selectedDropoffId]
  );

  const addressSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allAddresses
      .filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.shortName.toLowerCase().includes(q) ||
          a.streetAddress.toLowerCase().includes(q) ||
          a.districtLabel.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [allAddresses, searchQuery]);

  const filteredAddresses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allAddresses.filter((a) => {
      if (selectedRegion !== 'all' && a.regionId !== selectedRegion) {
        return false;
      }
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.shortName.toLowerCase().includes(q) ||
        a.streetAddress.toLowerCase().includes(q) ||
        a.districtLabel.toLowerCase().includes(q)
      );
    });
  }, [allAddresses, selectedRegion, searchQuery]);

  const customOrderPreview: UberPassengerOrder | null = useMemo(() => {
    if (!selectedPickup || !selectedDropoff || selectedPickup.id === selectedDropoff.id) {
      return null;
    }
    return createCustomAddressUberOrder(
      save,
      selectedPickup,
      selectedDropoff,
      selectedTier,
      passengerSeed
    );
  }, [save, selectedPickup, selectedDropoff, selectedTier, passengerSeed]);

  const activeRide = uberState.activeRide;

  const showNotice = (text: string, kind: 'ok' | 'warn' = 'ok') => {
    setToast({ kind, text });
  };

  // Interactive real-road map renderer inside the Uber app
  useEffect(() => {
    if (activeTab !== 'navigate') return;
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cw = canvas.width;
    const ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    ctx.fillStyle = '#0c0f17';
    ctx.fillRect(0, 0, cw, ch);

    const vp = computeUberMiniMapViewport(
      selectedRegion,
      mapPickerOpen,
      activeRide,
      customOrderPreview,
      playerApproxPos
    );

    const scaleX = cw / vp.w;
    const scaleY = ch / vp.h;
    const scale = Math.min(scaleX, scaleY);
    const offsetX = (cw - vp.w * scale) / 2 - vp.minX * scale;
    const offsetY = (ch - vp.h * scale) / 2 - vp.minY * scale;

    const toScreen = (wx: number, wy: number) => ({
      x: wx * scale + offsetX,
      y: wy * scale + offsetY,
    });

    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx < cw; gx += 32) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, ch);
      ctx.stroke();
    }
    for (let gy = 0; gy < ch; gy += 32) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(cw, gy);
      ctx.stroke();
    }

    ctx.fillStyle = '#1e2638';
    ctx.strokeStyle = '#2d374e';
    ctx.lineWidth = 0.8;
    for (const r of CITY_ROAD_RECTS) {
      if (
        r.x + r.w < vp.minX ||
        r.x > vp.minX + vp.w ||
        r.y + r.h < vp.minY ||
        r.y > vp.minY + vp.h
      ) {
        continue;
      }
      const p = toScreen(r.x, r.y);
      const rw = Math.max(2, r.w * scale);
      const rh = Math.max(2, r.h * scale);
      ctx.fillRect(p.x, p.y, rw, rh);
    }

    const activeWaypoints = activeRide
      ? activeRide.routeWaypoints
      : customOrderPreview
      ? customOrderPreview.routeWaypoints
      : null;

    if (activeWaypoints && activeWaypoints.length > 0) {
      const routeStart = activeRide
        ? activeRide.stage === 'to_pickup'
          ? playerApproxPos
          : { x: activeRide.pickupX, y: activeRide.pickupY }
        : {
            x: customOrderPreview!.pickupX,
            y: customOrderPreview!.pickupY,
          };

      ctx.save();
      ctx.strokeStyle =
        activeRide?.stage === 'to_pickup' ? '#38bdf8' : '#10b981';
      ctx.lineWidth = 3.5;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      const s0 = toScreen(routeStart.x, routeStart.y);
      ctx.moveTo(s0.x, s0.y);
      for (const wp of activeWaypoints) {
        const sp = toScreen(wp.x, wp.y);
        ctx.lineTo(sp.x, sp.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    for (const addr of allAddresses) {
      if (
        addr.x < vp.minX ||
        addr.x > vp.minX + vp.w ||
        addr.y < vp.minY ||
        addr.y > vp.minY + vp.h
      ) {
        continue;
      }
      const sp = toScreen(addr.x, addr.y);
      const isPickup =
        (activeRide && activeRide.pickupLocationId === addr.id) ||
        (!activeRide && selectedPickup?.id === addr.id);
      const isDropoff =
        (activeRide && activeRide.dropoffLocationId === addr.id) ||
        (!activeRide && selectedDropoff?.id === addr.id);

      ctx.beginPath();
      ctx.arc(
        sp.x,
        sp.y,
        isPickup || isDropoff ? 6 : mapPickerOpen ? 4.2 : 2.8,
        0,
        Math.PI * 2
      );
      if (isDropoff) {
        ctx.fillStyle = '#10b981';
      } else if (isPickup) {
        ctx.fillStyle = '#38bdf8';
      } else {
        ctx.fillStyle = mapPickerOpen ? '#94a3b8' : 'rgba(148,163,184,0.55)';
      }
      ctx.fill();

      if (isPickup || isDropoff) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        ctx.font = 'bold 9px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(addr.shortName, sp.x, sp.y - 9);
      }
    }

    const playerScreen = toScreen(playerApproxPos.x, playerApproxPos.y);
    ctx.beginPath();
    ctx.arc(playerScreen.x, playerScreen.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#facc15';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#09090b';
    ctx.stroke();
  }, [
    activeTab,
    allAddresses,
    selectedRegion,
    selectedPickup,
    selectedDropoff,
    customOrderPreview,
    activeRide,
    mapPickerOpen,
    playerApproxPos,
  ]);

  const handleCanvasMapClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const clickY = ((e.clientY - rect.top) / rect.height) * canvas.height;

    const cw = canvas.width;
    const ch = canvas.height;

    const vp = computeUberMiniMapViewport(
      selectedRegion,
      mapPickerOpen,
      activeRide,
      customOrderPreview,
      playerApproxPos
    );

    const scale = Math.min(cw / vp.w, ch / vp.h);
    const offsetX = (cw - vp.w * scale) / 2 - vp.minX * scale;
    const offsetY = (ch - vp.h * scale) / 2 - vp.minY * scale;

    const worldX = (clickX - offsetX) / scale;
    const worldY = (clickY - offsetY) / scale;

    const visibleAddresses = allAddresses.filter(
      (a) =>
        selectedRegion === 'all' ||
        a.regionId === selectedRegion ||
        !mapPickerOpen
    );
    const closest = findNearestMapAddress(
      { x: worldX, y: worldY },
      visibleAddresses.length > 0 ? visibleAddresses : allAddresses
    );

    if (mapPickerMode === 'pickup') {
      setSelectedPickupId(closest.id);
      if (selectedDropoffId === closest.id) {
        const alt = allAddresses.find((a) => a.id !== closest.id);
        setSelectedDropoffId(alt ? alt.id : null);
      }
      showNotice(`Wybrano miejsce odbioru: ${closest.name} (${closest.streetAddress})`);
    } else {
      setSelectedDropoffId(closest.id);
      if (selectedPickup?.id === closest.id) {
        const alt = allAddresses.find((a) => a.id !== closest.id);
        if (alt) setSelectedPickupId(alt.id);
      }
      setSearchQuery(closest.name);
      setShowSuggestions(false);
      setPassengerSeed((s) => s + 1);
      showNotice(`Wybrano adres docelowy z mapy: ${closest.name} (${closest.streetAddress})`);
    }
  };

  const handleSelectAddress = (addr: UberMapAddress) => {
    setSelectedDropoffId(addr.id);
    setSearchQuery(addr.name);
    setShowSuggestions(false);
    setPassengerSeed((s) => s + 1);
    if (addr.id === selectedPickup?.id) {
      const alternativePickup = allAddresses.find((a) => a.id !== addr.id);
      if (alternativePickup) setSelectedPickupId(alternativePickup.id);
    }
  };

  const handleStartCourse = (order: UberPassengerOrder) => {
    const res = startUberDriverRide(save, order, playerApproxPos);
    if (!res.started) {
      showNotice(res.message, 'warn');
      return;
    }
    onUpdateSave(res.nextSave);
    showNotice(res.message, 'ok');
  };

  const activeRideDistMeters = useMemo(() => {
    if (!activeRide) return 99999;
    const tx = activeRide.stage === 'to_pickup' ? activeRide.pickupX : activeRide.dropoffX;
    const ty = activeRide.stage === 'to_pickup' ? activeRide.pickupY : activeRide.dropoffY;
    return Math.round(Math.hypot(tx - playerApproxPos.x, ty - playerApproxPos.y));
  }, [activeRide, playerApproxPos]);

  const isAtActiveRideTarget = activeRideDistMeters <= 260;

  const handlePickupPassenger = () => {
    if (!activeRide) return;
    if (!isAtActiveRideTarget) {
      showNotice(
        `Podjedź autem pod punkt odbioru (${activeRide.pickupName} — pozostało ${
          activeRideDistMeters >= 1000
            ? `${(activeRideDistMeters / 1000).toFixed(1)} km`
            : `${activeRideDistMeters} m`
        }), aby zabrać pasażera.`,
        'warn'
      );
      return;
    }
    const { nextSave, message } = pickupUberPassenger(save, playerApproxPos);
    onUpdateSave(nextSave);
    showNotice(message, 'ok');
  };

  const handleCompleteCourse = () => {
    if (!activeRide) return;
    if (!isAtActiveRideTarget) {
      showNotice(
        `Dojedź pod adres docelowy (${activeRide.dropoffName} — pozostało ${
          activeRideDistMeters >= 1000
            ? `${(activeRideDistMeters / 1000).toFixed(1)} km`
            : `${activeRideDistMeters} m`
        }), aby zakończyć kurs.`,
        'warn'
      );
      return;
    }
    const { nextSave, record, message } = completeUberDriverRide(save);
    onUpdateSave(nextSave);
    showNotice(message, record?.dirtyCarPenaltyApplied ? 'warn' : 'ok');
  };

  const handleCancelCourse = () => {
    const nextSave = cancelUberDriverRide(save);
    onUpdateSave(nextSave);
    const nextAcc = nextSave.uberDriver?.acceptanceRatePct ?? 100;
    showNotice(
      `Kurs Uber został anulowany. Wskaźnik akceptacji spadł do ${nextAcc}%.`,
      'warn'
    );
  };

  const handleRefreshRandomOrders = () => {
    const nextOrders = generateUberPassengerOrders(save, 7);
    onUpdateSave({
      ...save,
      uberDriver: {
        ...uberState,
        availableOrders: nextOrders,
      },
    });
    showNotice(
      isNightNow
        ? 'Odświeżono nocne zlecenia pasażerów (+20% taryfa nocna).'
        : 'Wylosowano nowe zlecenia pasażerów z różnych części miasta.'
    );
  };

  const handleToggleOnline = () => {
    const res = setUberDriverOnlineStatus(save, !uberState.isOnline);
    if (!res.ok) {
      showNotice(res.message, 'warn');
      return;
    }
    onUpdateSave(res.nextSave);
    showNotice(res.message, 'ok');
  };

  const handleEndShift = () => {
    const res = endUberDriverWorkShift(save);
    if (!res.ok) {
      showNotice(res.message, 'warn');
      return;
    }
    onUpdateSave(res.nextSave);
    showNotice(res.message, 'ok');
  };

  const handleSelectActiveCar = (carId: string) => {
    onUpdateSave({ ...save, selectedCarId: carId });
    const car = save.ownedCars.find((c) => c.id === carId);
    if (car) {
      const check = evaluateCarUberEligibility(car, save.currentDate);
      showNotice(
        check.eligible
          ? `Wybrano auto do Ubera: ${car.config.brand} ${car.config.modelName} (${car.year}) — spełnia wszystkie wymogi.`
          : `Wybrano ${car.config.brand} ${car.config.modelName}, ale nie spełnia wymogów Uber: ${check.reasons[0]}`,
        check.eligible ? 'ok' : 'warn'
      );
    }
  };

  const acceptancePct = Math.round(uberState.acceptanceRatePct ?? 100);
  const cleanlinessPct = activeCar ? Math.round(activeCar.cleanlinessPct ?? 100) : 100;
  const fuelPct = activeCar ? Math.round(activeCar.fuelPct ?? 100) : 0;
  const techPct = activeCar ? Math.round(activeCar.techPct ?? 100) : 0;

  return (
    <div className="flex flex-col h-full bg-[#09090b] text-white select-none overflow-hidden">
      {/* Top Uber Driver Status Header */}
      <div className="px-3.5 pt-3 pb-2 bg-[#121216] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white text-black flex items-center justify-center font-black text-sm tracking-tighter shadow shrink-0">
            Uber
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-sm tracking-tight text-white">
                Uber Driver
              </span>
              <span
                className={`px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider border rounded ${
                  qual.canAcceptOrdersNow
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : qual.isActiveDriver && !uberState.isOnline
                      ? 'bg-zinc-800 text-zinc-300 border-zinc-600'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                }`}
              >
                {qual.statusBadgeLabel}
              </span>
            </div>
            <div className="text-[10px] text-zinc-400 flex items-center gap-1.5 flex-wrap mt-0.5">
              <span className="flex items-center gap-0.5 text-amber-400 font-mono font-bold">
                <Star className="w-3 h-3 fill-amber-400" />
                {uberState.driverRating.toFixed(2)}
              </span>
              <span>·</span>
              <span
                className={`font-mono font-bold ${
                  acceptancePct >= 85
                    ? 'text-emerald-400'
                    : acceptancePct >= 65
                      ? 'text-amber-400'
                      : 'text-rose-400'
                }`}
              >
                Akcept.: {acceptancePct}%
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5 text-sky-300 font-semibold">
                {isNightNow ? (
                  <>
                    <Moon className="w-2.5 h-2.5" /> Noc +20% ({currentTimeClock})
                  </>
                ) : (
                  <>
                    <Sun className="w-2.5 h-2.5 text-amber-300" /> Dzień ({currentTimeClock})
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="text-[9px] uppercase tracking-wider text-zinc-400">
            Na konto mBank
          </div>
          <div className="text-xs sm:text-sm font-black font-mono tabular-nums text-emerald-400">
            {formatPln(uberState.totalEarnedPln)}
          </div>
        </div>
      </div>

      {/* Availability Toggle + End Work Control Bar */}
      <div className="px-3 py-1.5 bg-[#16161d] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0 text-[10px]">
          <button
            type="button"
            onClick={handleToggleOnline}
            className={`px-2.5 py-1 rounded-lg font-black inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              uberState.isOnline && qual.canAcceptOrdersNow
                ? 'bg-emerald-500 hover:bg-emerald-400 text-black'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/15'
            }`}
          >
            <Power className="w-3 h-3" />
            <span>{uberState.isOnline ? 'Dostępny: ONLINE' : 'Przejdź ONLINE'}</span>
          </button>

          {(uberState.isOnline || uberState.currentShift) && (
            <button
              type="button"
              onClick={handleEndShift}
              className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
              title="Wyłącz dostępność i zakończ zmianę pracy"
            >
              <LogOut className="w-3 h-3" />
              <span>Zakończ pracę</span>
            </button>
          )}
        </div>

        {activeCar && (
          <div className="text-[10px] font-mono text-zinc-300 truncate shrink-0">
            ⛽ {fuelPct}% · 🧼 {cleanlinessPct}%
          </div>
        )}
      </div>

      {/* Uber Drive Onboarding Portal Bridge */}
      {onOpenDriverPortal && (
        <div className="px-3.5 py-1.5 bg-[#101613] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0 text-[10px]">
            {uberState.onboardingStatus === 'approved' ? (
              <span className="text-lime-400 font-semibold truncate block">
                Portal Uber Drive: zweryfikowany ({uberState.onboardingApplicationNumber || 'AKTYWNE'})
              </span>
            ) : uberState.onboardingStatus === 'action_required' ? (
              <span className="text-rose-300 font-semibold truncate block">
                Uber Drive: wymagana poprawa dokumentu
              </span>
            ) : uberState.onboardingStatus === 'pending_review' ? (
              <span className="text-amber-300 font-semibold truncate block">
                Uber Drive: weryfikacja dokumentów (24–48h)
              </span>
            ) : (
              <span className="text-zinc-400 truncate block">
                Zarejestruj dokumenty online w portalu Uber Drive
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenDriverPortal}
            className="px-2 py-0.5 rounded bg-lime-400/15 hover:bg-lime-400/25 border border-lime-400/35 text-lime-300 text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {uberState.onboardingStatus ? 'Portal Drive' : 'Rejestracja →'}
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="grid grid-cols-4 bg-[#121216] border-b border-white/10 shrink-0">
        <button
          onClick={() => setActiveTab('status')}
          className={`py-2 text-[11px] font-bold flex items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'status'
              ? 'border-emerald-400 text-white bg-white/5'
              : !qual.isActiveDriver || !qual.carCheck.eligible
                ? 'border-transparent text-amber-300 hover:text-amber-200'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Kierowca</span>
        </button>

        <button
          onClick={() => setActiveTab('navigate')}
          className={`py-2 text-[11px] font-bold flex items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'navigate'
              ? 'border-white text-white bg-white/5'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Navigation className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Mapa</span>
        </button>

        <button
          onClick={() => setActiveTab('requests')}
          className={`py-2 text-[11px] font-bold flex items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'requests'
              ? 'border-white text-white bg-white/5'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Kursy ({uberState.availableOrders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('earnings')}
          className={`py-2 text-[11px] font-bold flex items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'earnings'
              ? 'border-white text-white bg-white/5'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Wallet className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Zarobki</span>
        </button>
      </div>

      {/* Toast Feedback Banner */}
      {toast && (
        <div
          className={`mx-3 mt-2 px-3 py-2 rounded-lg border text-xs flex items-start justify-between gap-2 shrink-0 ${
            toast.kind === 'warn'
              ? 'bg-amber-950/90 border-amber-500/50 text-amber-100'
              : 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
          }`}
        >
          <span>{toast.text}</span>
          <button
            onClick={() => setToast(null)}
            className="opacity-80 hover:opacity-100 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* ACTIVE RIDE LIVE TELEMETRY CARD */}
        {activeRide && (
          <div className="rounded-xl bg-gradient-to-b from-zinc-900 to-[#121217] border border-emerald-500/50 p-3.5 space-y-3 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center font-black text-xs text-black shadow"
                  style={{ backgroundColor: activeRide.avatarColorHex }}
                >
                  {activeRide.passengerName.slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-bold text-sm text-white">
                      {activeRide.passengerName}
                    </span>
                    <span className="text-[11px] font-mono text-amber-400">
                      ★ {activeRide.passengerRating.toFixed(2)}
                    </span>
                    <span className="px-1.5 py-0.5 text-[10px] font-bold bg-white/10 text-zinc-200 rounded">
                      {activeRide.serviceTier}
                    </span>
                    {activeRide.isNightRide && (
                      <span className="px-1.5 py-0.5 text-[9px] font-bold bg-indigo-500/25 text-indigo-200 rounded">
                        🌙 Noc +20%
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-emerald-400 font-semibold">
                    {activeRide.stage === 'to_pickup'
                      ? 'Etap 1/2: Jedź odebrać pasażera (czeka na mapie 2D)'
                      : 'Etap 2/2: Pasażer w aucie — jedź do adresu docelowego'}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-black font-mono tabular-nums text-emerald-400">
                  {formatPln(activeRide.estimatedFarePln)}
                </div>
                <div className="text-[10px] font-mono text-zinc-400">
                  +{activeRide.expectedTipPln} zł napiwku
                </div>
              </div>
            </div>

            <div className="bg-black/50 rounded-lg p-2.5 border border-white/10 space-y-1.5 text-xs">
              <div className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-sky-400 mt-1 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] uppercase text-zinc-400">
                    Miejsce odbioru pasażera
                  </div>
                  <div className="font-semibold text-white truncate">
                    {activeRide.pickupName}
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    {activeRide.pickupAddress}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2 pt-1 border-t border-white/5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 mt-1 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] uppercase text-zinc-400">
                    Adres docelowy
                  </div>
                  <div className="font-semibold text-white truncate">
                    {activeRide.dropoffName}
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    {activeRide.dropoffAddress}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center bg-white/5 rounded-lg p-2 border border-white/5">
              <div>
                <div className="text-[10px] text-zinc-400">Długość trasy</div>
                <div className="text-xs font-bold font-mono tabular-nums text-white">
                  {activeRide.distanceKm.toFixed(1)} km
                </div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-400">Szacowany czas</div>
                <div className="text-xs font-bold font-mono tabular-nums text-white">
                  ~{activeRide.estimatedMinutes} min
                </div>
              </div>
            </div>

            {/* In-car USB phone charger toggle during active Uber ride */}
            {(() => {
              const maxCap = getActivePhoneMaxChargeCap(save);
              const batteryPct = Math.max(
                0,
                Math.min(maxCap, Math.round(save.phoneBatteryPct ?? maxCap))
              );
              const isInVehicle =
                save.playerLocation?.zone === 'auto' || Boolean(save.activeDrive?.isDriving);
              const isChargingAuto =
                getEffectivePhoneChargeSource(save) === 'auto' && batteryPct < maxCap;
              const isFull = batteryPct >= maxCap;

              const handleToggleUberCarCharger = () => {
                if (isPlayerInPrison(save)) {
                  showNotice('W Zakładzie Karnym ładowanie telefonu jest niedostępne.', 'warn');
                  return;
                }
                if (!isInVehicle) {
                  showNotice('Wsiądź do samochodu, aby podłączyć ładowarkę USB podczas kursu.', 'warn');
                  return;
                }
                if (!isChargingAuto && isFull) {
                  showNotice(
                    maxCap < 100
                      ? `Bateria osiągnęła limit ${maxCap}% (wymień baterię w Serwisie GSM).`
                      : 'Telefon jest już w pełni naładowany (100%).'
                  );
                  return;
                }
                const syncedLoc = syncPlayerLocationState(save, {
                  zone: 'auto',
                  x: save.playerLocation?.x ?? playerApproxPos.x,
                  y: save.playerLocation?.y ?? playerApproxPos.y,
                }).nextState;
                const nextCharging = !isChargingAuto;
                onUpdateSave(setPhoneChargingState(syncedLoc, nextCharging));
                showNotice(
                  nextCharging
                    ? 'Podłączono telefon do ładowarki USB w aucie.'
                    : 'Odłączono ładowarkę telefonu.'
                );
              };

              return (
                <button
                  type="button"
                  onClick={handleToggleUberCarCharger}
                  className={`w-full py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isChargingAuto
                      ? 'border-emerald-400/80 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200'
                      : !isInVehicle
                        ? 'border-white/10 bg-white/5 hover:bg-white/10 text-zinc-400'
                        : isFull
                          ? 'border-white/15 bg-white/5 text-zinc-300'
                          : 'border-amber-400/70 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Zap className={`w-3.5 h-3.5 shrink-0 ${isChargingAuto ? 'text-emerald-300 animate-pulse' : ''}`} />
                    <span className="truncate">
                      {isChargingAuto
                        ? `Ładowanie USB w aucie (${batteryPct}%)`
                        : !isInVehicle
                          ? `Ładowarka USB (wsiądź do auta · ${batteryPct}%)`
                          : isFull
                            ? `Bateria naładowana (${batteryPct}%)`
                            : `Podłącz ładowarkę telefonu (${batteryPct}%)`}
                    </span>
                  </span>
                  <span className="shrink-0 px-1.5 py-0.5 rounded bg-black/40 text-[10px] font-black">
                    {isChargingAuto ? 'Odłącz' : !isInVehicle ? 'Auto' : isFull ? 'OK' : 'Ładuj'}
                  </span>
                </button>
              );
            })()}

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px]">
                <span className="text-zinc-400">
                  {activeRide.stage === 'to_pickup'
                    ? 'Odległość do pasażera:'
                    : 'Odległość do celu:'}
                </span>
                <span
                  className={`font-mono font-bold ${
                    isAtActiveRideTarget ? 'text-emerald-400' : 'text-sky-300'
                  }`}
                >
                  {isAtActiveRideTarget
                    ? 'Na miejscu!'
                    : activeRideDistMeters >= 1000
                      ? `${(activeRideDistMeters / 1000).toFixed(1)} km`
                      : `${activeRideDistMeters} m`}
                </span>
              </div>

              {activeRide.stage === 'to_pickup' ? (
                <button
                  onClick={isAtActiveRideTarget ? handlePickupPassenger : onClosePhone || handlePickupPassenger}
                  className={`w-full py-2.5 px-3 rounded-lg font-black text-xs flex items-center justify-center gap-2 transition-colors shadow cursor-pointer ${
                    isAtActiveRideTarget
                      ? 'bg-sky-500 hover:bg-sky-400 text-black'
                      : 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/50'
                  }`}
                >
                  {isAtActiveRideTarget ? (
                    <>
                      <UserCheck className="w-4 h-4" />
                      <span>Odbierz pasażera ({activeRide.passengerName})</span>
                    </>
                  ) : (
                    <>
                      <Navigation className="w-4 h-4" />
                      <span>
                        Jedź do pasażera (pozostało{' '}
                        {activeRideDistMeters >= 1000
                          ? `${(activeRideDistMeters / 1000).toFixed(1)} km`
                          : `${activeRideDistMeters} m`}
                        )
                      </span>
                    </>
                  )}
                </button>
              ) : (
                <button
                  onClick={isAtActiveRideTarget ? handleCompleteCourse : onClosePhone || handleCompleteCourse}
                  className={`w-full py-2.5 px-3 rounded-lg font-black text-xs flex items-center justify-center gap-2 transition-colors shadow cursor-pointer ${
                    isAtActiveRideTarget
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-black'
                      : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/50'
                  }`}
                >
                  {isAtActiveRideTarget ? (
                    <>
                      <Flag className="w-4 h-4" />
                      <span>
                        Zakończ kurs (przelew na mBank +{activeRide.estimatedFarePln + activeRide.expectedTipPln} zł)
                      </span>
                    </>
                  ) : (
                    <>
                      <Navigation className="w-4 h-4" />
                      <span>
                        Jedź do celu (pozostało{' '}
                        {activeRideDistMeters >= 1000
                          ? `${(activeRideDistMeters / 1000).toFixed(1)} km`
                          : `${activeRideDistMeters} m`}
                        )
                      </span>
                    </>
                  )}
                </button>
              )}

              <div className="flex items-center gap-2">
                {onClosePhone && (
                  <button
                    onClick={onClosePhone}
                    className="flex-1 py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Wróć do auta / mapy</span>
                  </button>
                )}
                <button
                  onClick={handleCancelCourse}
                  className="py-2 px-3 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 font-semibold text-xs transition-colors cursor-pointer"
                  title="Anulowanie obniża wskaźnik akceptacji (-6%)"
                >
                  Anuluj (-6% akcept.)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 0: KWALIFIKACJE KIEROWCY, WERYFIKACJA POJAZDU I UTRZYMANIE AUTA */}
        {activeTab === 'status' && (
          <div className="space-y-3">
            {/* Ended Shift Summary Card */}
            {!uberState.isOnline && uberState.lastEndedShift && (
              <div className="rounded-xl bg-zinc-900 border border-white/15 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-zinc-200 flex items-center gap-1.5">
                    <LogOut className="w-3.5 h-3.5 text-amber-400" />
                    Ostatnia zakończona zmiana ({uberState.lastEndedShift.endedTimeLabel})
                  </span>
                  <span className="text-[10px] text-zinc-400">
                    {uberState.lastEndedShift.endedDate}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center bg-black/40 rounded-lg p-2 text-[11px]">
                  <div>
                    <div className="text-[9px] text-zinc-400">Kursy</div>
                    <div className="font-mono font-black text-white">
                      {uberState.lastEndedShift.ridesCompleted}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-zinc-400">Wpływ mBank</div>
                    <div className="font-mono font-black text-emerald-400">
                      +{formatPln(uberState.lastEndedShift.earnedPln)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-zinc-400">Ocena / Akcept.</div>
                    <div className="font-mono font-black text-amber-400">
                      ★{uberState.lastEndedShift.driverRating.toFixed(1)} ·{' '}
                      {Math.round(uberState.lastEndedShift.acceptanceRatePct)}%
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Payment Method Toggle */}
            <div className="rounded-xl bg-[#121216] border border-white/10 p-2.5 flex items-center justify-between text-xs">
              <span className="text-zinc-400 text-[11px]">
                Płatność za badania, licencję, paliwo i serwis:
              </span>
              <div className="inline-flex rounded-lg border border-white/15 p-0.5 bg-black/50">
                <button
                  type="button"
                  onClick={() => setPayMethod('bank')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                    payMethod === 'bank' ? 'bg-emerald-500 text-black' : 'text-zinc-400'
                  }`}
                >
                  mBank
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod('cash')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                    payMethod === 'cash' ? 'bg-emerald-500 text-black' : 'text-zinc-400'
                  }`}
                >
                  Gotówka
                </button>
              </div>
            </div>

            {/* 1. KWALIFIKACJA KIEROWCY */}
            <div className="rounded-xl bg-[#121216] border border-white/10 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-black text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>1. Kwalifikacja Kierowcy Uber</span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-black ${
                    qual.isActiveDriver
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  }`}
                >
                  {qual.isActiveDriver ? 'AKTYWNY KIEROWCA' : 'DO WERYFIKACJI'}
                </span>
              </div>

              {/* License B & Age */}
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 flex items-center justify-between text-xs">
                <span className="text-zinc-300">Prawo jazdy kat. B i wiek 18+</span>
                <span
                  className={`font-bold text-[11px] ${
                    qual.hasLicenseB && qual.isAdult ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {qual.hasLicenseB && qual.isAdult
                    ? '✓ Posiadasz Kat. B'
                    : !qual.isAdult
                      ? '✗ Wymagane 18 lat'
                      : '✗ Zdaj egzamin Kat. B w MORD'}
                </span>
              </div>

              {/* Medical Exam */}
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <Stethoscope className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>Badania lekarskie kierowcy</span>
                  </div>
                  <div className="text-[10px] text-zinc-400">
                    {qual.medicalOk
                      ? `Ważne do ${uberState.medicalExamValidUntilDate}`
                      : `Orzeczenie lekarskie do przewozu osób (${UBER_COSTS.medicalExamPln} zł)`}
                  </div>
                </div>
                {qual.medicalOk ? (
                  <span className="text-[11px] font-bold text-emerald-400 shrink-0">✓ Zaliczone</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const res = performUberMedicalExam(save, payMethod);
                      onUpdateSave(res.nextSave);
                      showNotice(res.message, res.ok ? 'ok' : 'warn');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-black font-black text-[10px] shrink-0 cursor-pointer"
                  >
                    Wykonaj ({UBER_COSTS.medicalExamPln} zł)
                  </button>
                )}
              </div>

              {/* Psychological Exam */}
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <Brain className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                    <span>Badania psychologiczne (psychotesty)</span>
                  </div>
                  <div className="text-[10px] text-zinc-400">
                    {qual.psychOk
                      ? `Ważne do ${uberState.psychExamValidUntilDate}`
                      : `Obowiązkowe psychotesty kierowcy (${UBER_COSTS.psychExamPln} zł)`}
                  </div>
                </div>
                {qual.psychOk ? (
                  <span className="text-[11px] font-bold text-emerald-400 shrink-0">✓ Zaliczone</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const res = performUberPsychExam(save, payMethod);
                      onUpdateSave(res.nextSave);
                      showNotice(res.message, res.ok ? 'ok' : 'warn');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-violet-500 hover:bg-violet-400 text-white font-black text-[10px] shrink-0 cursor-pointer"
                  >
                    Wykonaj ({UBER_COSTS.psychExamPln} zł)
                  </button>
                )}
              </div>

              {/* Taxi License OR Fleet Partner */}
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Licencja TAXI lub Partner Flotowy</span>
                  </div>
                  {qual.hasCooperationAuth && (
                    <span className="text-[10px] font-bold text-emerald-400 shrink-0">
                      ✓ Aktywne
                    </span>
                  )}
                </div>

                <div className="text-[10px] text-zinc-400">{qual.cooperationLabel}</div>

                <div className="grid grid-cols-1 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const res = obtainUberTaxiLicense(save, payMethod);
                      onUpdateSave(res.nextSave);
                      showNotice(res.message, res.ok ? 'ok' : 'warn');
                    }}
                    className={`w-full p-2 rounded-lg border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      uberState.cooperationMode === 'taxi_license'
                        ? 'border-emerald-400 bg-emerald-500/15'
                        : 'border-white/15 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-white text-[11px]">
                        📜 Własna Licencja TAXI (0% prowizji partnera)
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        Zachowujesz 100% stawki kursu na koncie mBank
                      </div>
                    </div>
                    <span className="px-2 py-1 rounded bg-amber-400 text-black font-black text-[10px] shrink-0">
                      {uberState.taxiLicenseActive ? 'Aktywuj' : `${UBER_COSTS.taxiLicensePln} zł`}
                    </span>
                  </button>

                  {UBER_FLEET_PARTNERS.map((partner) => {
                    const selected =
                      uberState.cooperationMode === 'fleet_partner' &&
                      uberState.fleetPartnerId === partner.id;
                    return (
                      <button
                        key={partner.id}
                        type="button"
                        onClick={() => {
                          const res = joinUberFleetPartner(save, partner.id);
                          onUpdateSave(res.nextSave);
                          showNotice(res.message, res.ok ? 'ok' : 'warn');
                        }}
                        className={`w-full p-2 rounded-lg border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          selected
                            ? 'border-sky-400 bg-sky-500/15'
                            : 'border-white/10 bg-white/5 hover:bg-white/10'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-white text-[11px] flex items-center gap-1.5">
                            <Building2 className="w-3 h-3 text-sky-400 shrink-0" />
                            <span className="truncate">{partner.name}</span>
                          </div>
                          <div className="text-[10px] text-zinc-400 truncate">
                            {partner.badge} · 0 zł na start
                          </div>
                        </div>
                        <span
                          className={`px-2 py-1 rounded font-black text-[10px] shrink-0 ${
                            selected ? 'bg-sky-400 text-black' : 'bg-white/10 text-zinc-200'
                          }`}
                        >
                          {selected ? 'Wybrany' : 'Dołącz (0 zł)'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 2. WERYFIKACJA POJAZDU DO PRZEWOZU OSÓB */}
            <div className="rounded-xl bg-[#121216] border border-white/10 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-black text-white flex items-center gap-1.5">
                  <Car className="w-4 h-4 text-sky-400" />
                  <span>2. Weryfikacja Samochodu (Wymogi Uber)</span>
                </div>
                {onOpenUberCarRental && (
                  <button
                    type="button"
                    onClick={onOpenUberCarRental}
                    className="px-2 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-black font-black text-[10px] shrink-0 cursor-pointer"
                  >
                    Wynajmij auto UBER →
                  </button>
                )}
              </div>

              {/* Switch active vehicle if player has multiple */}
              {save.ownedCars.length > 0 && (
                <div className="flex items-center gap-2 bg-black/40 px-2.5 py-1.5 rounded-lg border border-white/10">
                  <span className="text-[10px] text-zinc-400 shrink-0">Aktywne auto:</span>
                  <select
                    value={activeCar?.id || ''}
                    onChange={(e) => handleSelectActiveCar(e.target.value)}
                    className="flex-1 bg-transparent text-xs font-bold text-white focus:outline-none truncate"
                  >
                    {save.ownedCars.map((c) => {
                      const el = evaluateCarUberEligibility(c, save.currentDate);
                      return (
                        <option key={c.id} value={c.id} className="bg-zinc-900 text-white">
                          {el.eligible ? '✓' : '✗'} {c.config.brand} {c.config.modelName} ({c.year}) · {c.plateNumber}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              {!activeCar ? (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-2">
                  <p>
                    Nie masz obecnie żadnego samochodu w garażu. Wynajmij auto spełniające wymogi w kategorii <strong>UBER</strong> na AutoLokale.pl lub kup własne auto osobowe (≥ 2005).
                  </p>
                  {onOpenUberCarRental && (
                    <button
                      type="button"
                      onClick={onOpenUberCarRental}
                      className="w-full py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-black font-black text-xs cursor-pointer"
                    >
                      Otwórz AutoLokale.pl — Kategoria UBER
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* 5 System Checks Grid */}
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <div
                      className={`p-2 rounded-lg border ${
                        qual.carCheck.checks.yearOk
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      }`}
                    >
                      {qual.carCheck.checks.yearOk ? '✓' : '✗'} Rocznik: {qual.carCheck.year} (min. 2005)
                    </div>
                    <div
                      className={`p-2 rounded-lg border ${
                        qual.carCheck.checks.doorsOk
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      }`}
                    >
                      {qual.carCheck.checks.doorsOk ? '✓' : '✗'} Liczba drzwi: {qual.carCheck.doors} (min. 4)
                    </div>
                    <div
                      className={`p-2 rounded-lg border ${
                        qual.carCheck.checks.seatsOk
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      }`}
                    >
                      {qual.carCheck.checks.seatsOk ? '✓' : '✗'} Liczba miejsc: {qual.carCheck.seats} (min. 5)
                    </div>
                    <div
                      className={`p-2 rounded-lg border ${
                        qual.carCheck.checks.passengerTypeOk && qual.carCheck.checks.legalOk
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      }`}
                    >
                      {qual.carCheck.checks.passengerTypeOk && qual.carCheck.checks.legalOk
                        ? '✓ Osobowe / Zarejest.'
                        : '✗ Brak dopuszczenia'}
                    </div>
                    <div
                      className={`p-2 rounded-lg border flex items-center justify-between gap-1 ${
                        qual.carCheck.checks.ocOk
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      }`}
                    >
                      <span>{qual.carCheck.checks.ocOk ? '✓ OC ważne' : '✗ Brak OC'}</span>
                      {!qual.carCheck.checks.ocOk && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = renewUberCarOc(save, activeCar.id, payMethod);
                            onUpdateSave(res.nextSave);
                            showNotice(res.message, res.ok ? 'ok' : 'warn');
                          }}
                          className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-black cursor-pointer"
                        >
                          Opłać {UBER_COSTS.ocRenewalPln} zł
                        </button>
                      )}
                    </div>
                    <div
                      className={`p-2 rounded-lg border flex items-center justify-between gap-1 ${
                        qual.carCheck.checks.inspectionOk
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      }`}
                    >
                      <span>
                        {qual.carCheck.checks.inspectionOk ? '✓ Przegląd SKP' : '✗ Brak przeglądu'}
                      </span>
                      {!qual.carCheck.checks.inspectionOk && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = performUberCarInspection(save, activeCar.id, payMethod);
                            onUpdateSave(res.nextSave);
                            showNotice(res.message, res.ok ? 'ok' : 'warn');
                          }}
                          className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-black cursor-pointer"
                        >
                          Zrób {UBER_COSTS.techInspectionPln} zł
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Car Upkeep Paid by Player: Fuel, Repairs, Car Wash */}
                  <div className="p-2.5 rounded-lg bg-black/50 border border-white/10 space-y-2">
                    <div className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold">
                      Koszty eksploatacji kierowcy (Paliwo · Naprawy · Czystość)
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                      <div className="p-1.5 rounded bg-white/5">
                        <div className="text-[9px] text-zinc-400">Paliwo</div>
                        <div
                          className={`font-mono font-black ${
                            fuelPct < 15 ? 'text-rose-400' : 'text-white'
                          }`}
                        >
                          {fuelPct}%
                        </div>
                      </div>
                      <div className="p-1.5 rounded bg-white/5">
                        <div className="text-[9px] text-zinc-400">Stan tech.</div>
                        <div
                          className={`font-mono font-black ${
                            techPct < 60 ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {techPct}%
                        </div>
                      </div>
                      <div className="p-1.5 rounded bg-white/5">
                        <div className="text-[9px] text-zinc-400">Czystość</div>
                        <div
                          className={`font-mono font-black ${
                            cleanlinessPct < 55
                              ? 'text-rose-400'
                              : cleanlinessPct < 80
                                ? 'text-amber-300'
                                : 'text-sky-300'
                          }`}
                        >
                          {cleanlinessPct}%
                        </div>
                      </div>
                    </div>

                    {cleanlinessPct < 60 && (
                      <div className="text-[10px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded px-2 py-1 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>Brudne auto obniża oceny pasażerów (1–5★) i napiwki! Odwiedź myjnię.</span>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const res = refuelUberCarByPlayer(save, activeCar.id, payMethod);
                          onUpdateSave(res.nextSave);
                          showNotice(res.message, res.ok ? 'ok' : 'warn');
                        }}
                        className="py-1.5 px-2 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white font-bold text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Fuel className="w-3 h-3" />
                        <span>Zatankuj</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const res = repairUberCarByPlayer(save, activeCar.id, payMethod);
                          onUpdateSave(res.nextSave);
                          showNotice(res.message, res.ok ? 'ok' : 'warn');
                        }}
                        className="py-1.5 px-2 rounded-lg bg-amber-600/80 hover:bg-amber-500 text-white font-bold text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Wrench className="w-3 h-3" />
                        <span>Napraw</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const res = washUberCar(save, activeCar.id, payMethod);
                          onUpdateSave(res.nextSave);
                          showNotice(res.message, res.ok ? 'ok' : 'warn');
                        }}
                        className="py-1.5 px-2 rounded-lg bg-sky-600/85 hover:bg-sky-500 text-white font-bold text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Myjnia ({UBER_COSTS.carWashPln} zł)</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* 3. FINAL VERIFICATION BUTTON */}
            <div className="rounded-xl bg-[#121216] border border-white/15 p-3 space-y-2">
              {qual.isActiveDriver ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs text-emerald-300 font-bold flex items-center gap-1.5">
                    <FileCheck2 className="w-4 h-4 shrink-0" />
                    <span>
                      Status: Aktywny Kierowca Uber (zweryfikowany {uberState.verifiedDate})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('requests')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-black text-[11px] shrink-0 cursor-pointer"
                  >
                    Zlecenia →
                  </button>
                </div>
              ) : (
                <>
                  {qual.blockingReasons.length > 0 && (
                    <div className="text-[11px] text-amber-200 space-y-0.5">
                      <div className="font-bold">Wymagane do aktywacji konta kierowcy:</div>
                      {qual.blockingReasons.map((r) => (
                        <div key={r} className="text-[10px] text-amber-300/90">
                          • {r}
                        </div>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const res = verifyAndActivateUberDriver(save);
                      onUpdateSave(res.nextSave);
                      showNotice(res.message, res.ok ? 'ok' : 'warn');
                      if (res.ok) setActiveTab('requests');
                    }}
                    className={`w-full py-2.5 px-4 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                      qual.allRequirementsMet
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-lg'
                        : 'bg-zinc-800 text-zinc-400 border border-white/10'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Zweryfikuj i aktywuj status kierowcy</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 1: WYSZUKIWANIE ADRESU, MAPA I ZAMAWIANIE PRZEJAZDU */}
        {activeTab === 'navigate' && (
          <>
            {!qual.canAcceptOrdersNow && (
              <div className="rounded-xl bg-amber-950/70 border border-amber-500/40 p-3 text-xs text-amber-100 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-amber-300">
                    {qual.isActiveDriver && qual.carCheck.eligible && !uberState.isOnline
                      ? 'Jesteś obecnie OFFLINE'
                      : 'Nie można teraz przyjmować kursów'}
                  </div>
                  <div className="text-[10px] text-amber-100/80">
                    {qual.blockingReasons[0] || 'Przełącz status na ONLINE lub sprawdź kwalifikacje.'}
                  </div>
                </div>
                {qual.isActiveDriver && qual.carCheck.eligible && !uberState.isOnline ? (
                  <button
                    type="button"
                    onClick={handleToggleOnline}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-black text-[10px] shrink-0 cursor-pointer"
                  >
                    Włącz ONLINE
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab('status')}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-black text-[10px] shrink-0 cursor-pointer"
                  >
                    Kwalifikacje →
                  </button>
                )}
              </div>
            )}

            <div className="rounded-xl bg-[#121216] border border-white/10 overflow-hidden">
              <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-200">
                  <MapIcon className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Mapa świata i sieci dróg</span>
                </div>
                <button
                  onClick={() => setMapPickerOpen((v) => !v)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                    mapPickerOpen
                      ? 'bg-emerald-500 text-black'
                      : 'bg-white text-black hover:bg-zinc-200'
                  }`}
                >
                  <MapPin className="w-3 h-3" />
                  <span>
                    {mapPickerOpen ? 'Zamknij wybór z mapy' : 'Wybierz miejsce na mapie'}
                  </span>
                </button>
              </div>

              {mapPickerOpen && (
                <div className="px-3 py-1.5 bg-zinc-900/90 border-b border-white/10 flex items-center justify-between text-[11px]">
                  <span className="text-zinc-300">
                    Kliknij dowolny punkt na mapie, aby wybrać adres:
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setMapPickerMode('dropoff')}
                      className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                        mapPickerMode === 'dropoff'
                          ? 'bg-emerald-500 text-black'
                          : 'bg-white/10 text-zinc-300'
                      }`}
                    >
                      Cel (B)
                    </button>
                    <button
                      onClick={() => setMapPickerMode('pickup')}
                      className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                        mapPickerMode === 'pickup'
                          ? 'bg-sky-400 text-black'
                          : 'bg-white/10 text-zinc-300'
                      }`}
                    >
                      Odbiór (A)
                    </button>
                  </div>
                </div>
              )}

              <div className="relative">
                <canvas
                  ref={mapCanvasRef}
                  width={360}
                  height={mapPickerOpen ? 230 : 155}
                  onClick={handleCanvasMapClick}
                  className="w-full block cursor-crosshair"
                />
                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none text-[10px]">
                  <span className="px-2 py-0.5 rounded bg-black/80 text-zinc-300 border border-white/10">
                    🔵 Odbiór: {selectedPickup?.shortName}
                  </span>
                  {selectedDropoff && (
                    <span className="px-2 py-0.5 rounded bg-black/80 text-emerald-400 border border-emerald-500/30 font-semibold">
                      🟢 Cel: {selectedDropoff.shortName}
                    </span>
                  )}
                </div>
              </div>

              <div className="px-2.5 py-2 bg-[#16161c] border-t border-white/10 flex items-center gap-1.5 overflow-x-auto">
                {(
                  [
                    'main_city',
                    'new_city',
                    'villages',
                    'torun_slask',
                    'coast',
                    'mountains',
                    'all',
                  ] as const
                ).map((reg) => (
                  <button
                    key={reg}
                    onClick={() => setSelectedRegion(reg)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      selectedRegion === reg
                        ? 'bg-white text-black font-bold'
                        : 'bg-white/5 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {UBER_REGION_LABELS[reg]}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#121216] border border-white/10 p-3 space-y-2.5 relative">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Wyszukaj adres docelowy kursu</span>
                </label>
                <span className="text-[10px] text-zinc-400">
                  {allAddresses.length} miejsc na mapie
                </span>
              </div>

              <div className="flex items-center gap-2 bg-black/40 px-2.5 py-1.5 rounded-lg border border-white/10">
                <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0" />
                <span className="text-[11px] text-zinc-400 shrink-0">Odbiór:</span>
                <select
                  value={selectedPickup?.id || ''}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedPickupId(nextId);
                    if (selectedDropoffId === nextId) {
                      const alt = allAddresses.find((a) => a.id !== nextId);
                      setSelectedDropoffId(alt ? alt.id : null);
                    }
                  }}
                  className="flex-1 bg-transparent text-xs font-semibold text-white focus:outline-none truncate"
                >
                  {allAddresses.map((a) => (
                    <option key={a.id} value={a.id} className="bg-zinc-900 text-white">
                      {a.icon} {a.name} ({a.streetAddress})
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative">
                <div className="flex items-center bg-zinc-900 border border-white/20 focus-within:border-white rounded-lg px-3 py-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 mr-2.5 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onFocus={() => setShowSuggestions(true)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setShowSuggestions(true);
                    }}
                    placeholder="Dokąd jedziemy? Wpisz ulicę, budynek lub dzielnicę..."
                    className="w-full bg-transparent text-xs text-white placeholder-zinc-500 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedDropoffId(null);
                      }}
                      className="text-zinc-400 hover:text-white ml-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {showSuggestions && addressSuggestions.length > 0 && (
                  <div className="mt-1.5 rounded-lg bg-[#18181f] border border-white/20 shadow-xl divide-y divide-white/10 max-h-52 overflow-y-auto z-20">
                    <div className="px-2.5 py-1 text-[10px] uppercase tracking-wider text-zinc-400 bg-black/40">
                      Podpowiedzi adresów na mapie ({addressSuggestions.length})
                    </div>
                    {addressSuggestions.map((addr) => (
                      <button
                        key={addr.id}
                        onClick={() => handleSelectAddress(addr)}
                        className="w-full px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-base shrink-0">{addr.icon}</span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              {addr.name}
                            </div>
                            <div className="text-[11px] text-zinc-400 truncate">
                              {addr.streetAddress} · {addr.districtLabel}
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {customOrderPreview && (
              <div className="rounded-xl bg-[#14141a] border border-white/20 p-3.5 space-y-3 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold flex items-center gap-1.5">
                      <span>Wybrana trasa kursu Uber</span>
                      {customOrderPreview.isNightRide && (
                        <span className="px-1.5 py-0.5 rounded bg-indigo-500/30 text-indigo-200 text-[9px]">
                          🌙 NOC +20%
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-black text-white">
                      {customOrderPreview.pickupName} → {customOrderPreview.dropoffName}
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      {customOrderPreview.dropoffAddress}
                    </div>
                  </div>
                  <button
                    onClick={() => setPassengerSeed((s) => s + 1)}
                    title="Zmień przypisanego pasażera"
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {(['UberX', 'Uber Comfort', 'Uber Black'] as UberServiceTier[]).map(
                    (tier) => {
                      const active = selectedTier === tier;
                      return (
                        <button
                          key={tier}
                          onClick={() => setSelectedTier(tier)}
                          className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                            active
                              ? 'bg-white text-black border-white font-bold'
                              : 'bg-black/40 text-zinc-300 border-white/10 hover:border-white/30'
                          }`}
                        >
                          <div className="text-[11px] font-bold">{tier}</div>
                          <div
                            className={`text-[10px] font-mono ${
                              active ? 'text-zinc-700' : 'text-zinc-400'
                            }`}
                          >
                            {tier === 'UberX'
                              ? 'Standard'
                              : tier === 'Uber Comfort'
                                ? '+35% stawki'
                                : 'VIP +85%'}
                          </div>
                        </button>
                      );
                    }
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 bg-black/50 rounded-lg p-2.5 border border-white/10 text-center">
                  <div>
                    <div className="text-[10px] text-zinc-400">Szacowana cena</div>
                    <div className="text-sm font-black font-mono tabular-nums text-emerald-400">
                      {formatPln(customOrderPreview.estimatedFarePln)}
                    </div>
                    <div className="text-[9px] text-zinc-400 font-mono">
                      +{customOrderPreview.expectedTipPln} zł napiwek
                    </div>
                  </div>
                  <div className="border-x border-white/10">
                    <div className="text-[10px] text-zinc-400">Odległość</div>
                    <div className="text-sm font-black font-mono tabular-nums text-white">
                      {customOrderPreview.distanceKm.toFixed(1)} km
                    </div>
                    <div className="text-[9px] text-zinc-400">po drogach</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-400">Czas przejazdu</div>
                    <div className="text-sm font-black font-mono tabular-nums text-white">
                      ~{customOrderPreview.estimatedMinutes} min
                    </div>
                    <div className="text-[9px] text-zinc-400">ruch miejski</div>
                  </div>
                </div>

                <div className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2 border border-white/10">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center font-black text-xs text-black"
                      style={{ backgroundColor: customOrderPreview.avatarColorHex }}
                    >
                      {customOrderPreview.passengerName.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span>Pasażer: {customOrderPreview.passengerName}</span>
                        <span className="text-[11px] text-amber-400 font-mono">
                          ★ {customOrderPreview.passengerRating.toFixed(2)}
                        </span>
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        {customOrderPreview.passengerNote ||
                          'Czeka przy punkcie odbioru na mapie'}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleStartCourse(customOrderPreview)}
                  disabled={!qual.canAcceptOrdersNow}
                  className={`w-full py-3 px-4 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-lg ${
                    qual.canAcceptOrdersNow
                      ? 'bg-white hover:bg-zinc-200 text-black cursor-pointer'
                      : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                  }`}
                >
                  <Car className="w-4 h-4" />
                  <span>
                    {qual.canAcceptOrdersNow ? 'Rozpocznij kurs' : 'Wymagany status ONLINE i sprawne auto'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="rounded-xl bg-[#121216] border border-white/10 overflow-hidden">
              <div className="px-3 py-2.5 border-b border-white/10 flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-200">
                  Lista dostępnych adresów na mapie ({filteredAddresses.length})
                </span>
                <span className="text-[10px] text-zinc-400">
                  Kliknij, aby wybrać cel
                </span>
              </div>
              <div className="divide-y divide-white/5 max-h-64 overflow-y-auto">
                {filteredAddresses.map((addr) => {
                  const isSelected = selectedDropoff?.id === addr.id;
                  const previewMetrics = selectedPickup
                    ? createCustomAddressUberOrder(
                        save,
                        selectedPickup,
                        addr,
                        selectedTier
                      )
                    : null;

                  return (
                    <button
                      key={addr.id}
                      onClick={() => handleSelectAddress(addr)}
                      className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-500/15 border-l-2 border-emerald-400'
                          : 'hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-base shrink-0">
                          {addr.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {addr.name}
                          </div>
                          <div className="text-[11px] text-zinc-400 truncate">
                            {addr.streetAddress}
                          </div>
                          <div className="text-[10px] text-zinc-500 truncate">
                            {addr.districtLabel}
                          </div>
                        </div>
                      </div>

                      {previewMetrics && (
                        <div className="text-right shrink-0">
                          <div className="text-xs font-black font-mono tabular-nums text-emerald-400">
                            {formatPln(previewMetrics.estimatedFarePln)}
                          </div>
                          <div className="text-[10px] font-mono text-zinc-400">
                            {previewMetrics.distanceKm.toFixed(1)} km · ~
                            {previewMetrics.estimatedMinutes} min
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* TAB 2: SYSTEM PASAŻERÓW */}
        {activeTab === 'requests' && (
          <div className="space-y-3">
            {!qual.canAcceptOrdersNow && (
              <div className="rounded-xl bg-amber-950/70 border border-amber-500/40 p-3 text-xs text-amber-100 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-amber-300">
                    Zlecenia zablokowane ({qual.statusBadgeLabel})
                  </div>
                  <div className="text-[10px] text-amber-100/80">
                    {qual.blockingReasons[0] || 'Przejdź w tryb ONLINE i zweryfikuj pojazd.'}
                  </div>
                </div>
                {qual.isActiveDriver && qual.carCheck.eligible && !uberState.isOnline ? (
                  <button
                    type="button"
                    onClick={handleToggleOnline}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-black text-[10px] shrink-0 cursor-pointer"
                  >
                    Włącz ONLINE
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab('status')}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-black text-[10px] shrink-0 cursor-pointer"
                  >
                    Sprawdź wymogi →
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center justify-between bg-[#121216] p-3 rounded-xl border border-white/10">
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>Zlecenia pasażerów (24/7)</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] text-zinc-200">
                    {isNightNow ? '🌙 Taryfa nocna +20%' : '☀️ Taryfa dzienna'}
                  </span>
                </div>
                <div className="text-[11px] text-zinc-400">
                  Zarobki trafiają na konto mBank · Brudne auto obniża oceny
                </div>
              </div>
              <button
                onClick={handleRefreshRandomOrders}
                className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold text-white flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Nowe</span>
              </button>
            </div>

            {uberState.availableOrders.map((order) => (
              <div
                key={order.id}
                className="rounded-xl bg-[#121216] border border-white/10 p-3.5 space-y-2.5 hover:border-white/25 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-8 h-8 rounded-full flex items-center justify-center font-black text-xs text-black"
                      style={{ backgroundColor: order.avatarColorHex }}
                    >
                      {order.passengerName.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-white">
                          {order.passengerName}
                        </span>
                        <span className="text-[11px] font-mono text-amber-400">
                          ★ {order.passengerRating.toFixed(2)}
                        </span>
                        <span className="px-1.5 py-0.5 text-[10px] font-bold bg-white/10 text-zinc-200 rounded">
                          {order.serviceTier}
                        </span>
                        {order.isNightRide && (
                          <span className="px-1.5 py-0.5 text-[9px] font-bold bg-indigo-500/25 text-indigo-200 rounded">
                            🌙 Noc
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        {order.passengerNote || 'Oczekuje przy krawężniku'}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-sm font-black font-mono tabular-nums text-emerald-400">
                      {formatPln(order.estimatedFarePln)}
                    </div>
                    <div className="text-[10px] font-mono text-zinc-400">
                      +{order.expectedTipPln} zł napiwku
                    </div>
                  </div>
                </div>

                <div className="bg-black/40 rounded-lg p-2.5 border border-white/5 space-y-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0" />
                    <span className="text-zinc-400 text-[11px] shrink-0">Odbiór:</span>
                    <span className="font-semibold text-white truncate">
                      {order.pickupName}
                    </span>
                    <span className="text-[10px] text-zinc-500 truncate">
                      ({order.pickupAddress})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                    <span className="text-zinc-400 text-[11px] shrink-0">Cel:</span>
                    <span className="font-semibold text-white truncate">
                      {order.dropoffName}
                    </span>
                    <span className="text-[10px] text-zinc-500 truncate">
                      ({order.dropoffAddress})
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-300">
                    <span className="flex items-center gap-1">
                      <Compass className="w-3.5 h-3.5 text-sky-400" />
                      {order.distanceKm.toFixed(1)} km
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-emerald-400" />~
                      {order.estimatedMinutes} min
                    </span>
                  </div>

                  <button
                    onClick={() => handleStartCourse(order)}
                    disabled={!qual.canAcceptOrdersNow}
                    className={`px-3.5 py-2 rounded-lg font-black text-xs flex items-center gap-1.5 transition-colors ${
                      qual.canAcceptOrdersNow
                        ? 'bg-white hover:bg-zinc-200 text-black cursor-pointer'
                        : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                    }`}
                  >
                    <span>Przyjmij kurs</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: ZAROBKI I HISTORIA WYKONANYCH KURSÓW */}
        {activeTab === 'earnings' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[#121216] border border-white/10 p-3">
                <div className="text-[10px] uppercase tracking-wider text-zinc-400">
                  Przelewy na konto mBank
                </div>
                <div className="text-lg font-black font-mono tabular-nums text-emerald-400 mt-0.5">
                  {formatPln(uberState.totalEarnedPln)}
                </div>
                <div className="text-[10px] text-zinc-400 mt-0.5">
                  w tym napiwki: {formatPln(uberState.totalTipsPln)}
                </div>
              </div>

              <div className="rounded-xl bg-[#121216] border border-white/10 p-3">
                <div className="text-[10px] uppercase tracking-wider text-zinc-400">
                  Ocena i Akceptacja
                </div>
                <div className="text-lg font-black font-mono tabular-nums text-amber-400 mt-0.5">
                  ★ {uberState.driverRating.toFixed(2)} · {acceptancePct}%
                </div>
                <div className="text-[10px] text-zinc-400 mt-0.5">
                  Kursy: {uberState.totalRidesCompleted} · Anulowane:{' '}
                  {uberState.totalRidesCancelled ?? 0}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#121216] border border-white/10 p-2.5 flex items-center justify-between text-xs">
              <span className="text-zinc-400">Aktualne saldo mBank:</span>
              <span className="font-mono font-black text-white">
                {formatPLN(save.bankBalance ?? save.balance)}
              </span>
            </div>

            <div className="rounded-xl bg-[#121216] border border-white/10 overflow-hidden">
              <div className="px-3 py-2.5 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                  <History className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Historia kursów i ocen ({uberState.history.length})</span>
                </div>
              </div>

              {uberState.history.length === 0 ? (
                <div className="p-6 text-center text-xs text-zinc-500">
                  Nie wykonano jeszcze żadnego kursu Uber. Przejdź weryfikację w zakładce „Kierowca” i przyjmij pierwsze zlecenie.
                </div>
              ) : (
                <div className="divide-y divide-white/10">
                  {uberState.history.map((rec) => (
                    <div key={rec.id} className="p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span className="text-xs font-bold text-white">
                            {rec.passengerName}
                          </span>
                          <span className="px-1.5 py-0.5 text-[10px] bg-white/10 rounded text-zinc-300">
                            {rec.serviceTier}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-mono font-bold rounded ${
                              rec.ratingReceived >= 4.5
                                ? 'bg-amber-500/20 text-amber-300'
                                : rec.ratingReceived >= 3.5
                                  ? 'bg-orange-500/20 text-orange-300'
                                  : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            ★ {rec.ratingReceived.toFixed(1)}
                          </span>
                          {rec.isNightRide && (
                            <span className="text-[10px] text-indigo-300">🌙</span>
                          )}
                        </div>
                        <div className="text-xs font-black font-mono tabular-nums text-emerald-400 shrink-0">
                          +{formatPln(rec.totalEarnedPln)}
                        </div>
                      </div>

                      <div className="text-[11px] text-zinc-300">
                        {rec.pickupName} → {rec.dropoffName}
                      </div>

                      <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 flex-wrap gap-1">
                        <span>
                          {rec.date} · {rec.timeLabel} · {rec.distanceKm.toFixed(1)} km ·{' '}
                          {rec.durationMin} min
                        </span>
                        <span>
                          Kurs {rec.baseFarePln} zł + napiwek {rec.tipPln} zł
                          {rec.partnerCommissionPln
                            ? ` (-${rec.partnerCommissionPln} zł partner)`
                            : ''}
                        </span>
                      </div>

                      {rec.dirtyCarPenaltyApplied && (
                        <div className="text-[10px] text-amber-300">
                          ⚠️ Brudny samochód ({rec.carCleanlinessAtRide}%) obniżył ocenę pasażera.
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
