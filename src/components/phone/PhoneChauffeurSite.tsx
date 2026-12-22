import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Car,
  Check,
  Clock,
  Crown,
  MapPin,
  Shield,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { SaveGame } from '../../game/types';
import { formatPLN } from '../../game/catalog';
import {
  AGENCY_FLEET_CARS,
  AgencyFleetCarId,
  CHAUFFEUR_AGENCY_PACKAGES,
  ChauffeurHours,
  ChauffeurMode,
  computeCustomAgencyMonthlyPrice,
  ensureChauffeurState,
  getChauffeurLuxuryWarning,
  hireAgencyChauffeur,
  terminateChauffeurContract,
  updateChauffeurContractSettings,
} from '../../game/chauffeurSystem';

interface PhoneChauffeurSiteProps {
  save: SaveGame;
  onUpdateSave?: (next: SaveGame) => void;
}

export const PhoneChauffeurSite: React.FC<PhoneChauffeurSiteProps> = ({ save, onUpdateSave }) => {
  const [tab, setTab] = useState<'packages' | 'configurator' | 'contract'>(() =>
    ensureChauffeurState(save).activeContract ? 'contract' : 'packages'
  );
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Custom configurator state
  const [customMode, setCustomMode] = useState<ChauffeurMode>('on_call');
  const [customVehicleSource, setCustomVehicleSource] = useState<'agency_car' | 'own_car'>('agency_car');
  const [customFleetId, setCustomFleetId] = useState<AgencyFleetCarId>('e_class');
  const [customPlayerCarId, setCustomPlayerCarId] = useState<string>(save.ownedCars?.[0]?.id || '');
  const [customHours, setCustomHours] = useState<ChauffeurHours>('day');
  const [withNda, setWithNda] = useState<boolean>(true);
  const [withEnglish, setWithEnglish] = useState<boolean>(false);
  const [withSecurity, setWithSecurity] = useState<boolean>(false);

  const chState = ensureChauffeurState(save);
  const activeContract = chState.activeContract;
  const ownedCars = save.ownedCars || [];

  const customMonthlyPrice = useMemo(
    () =>
      computeCustomAgencyMonthlyPrice({
        mode: customMode,
        vehicleSource: customVehicleSource,
        fleetCarId: customFleetId,
        hours: customHours,
        withNda,
        withSecurity,
        withEnglish,
      }),
    [customMode, customVehicleSource, customFleetId, customHours, withNda, withSecurity, withEnglish]
  );

  const luxuryWarning = useMemo(
    () => getChauffeurLuxuryWarning(save, tab === 'configurator' ? customMonthlyPrice : 5500),
    [save, tab, customMonthlyPrice]
  );

  const handleHirePackage = (pkgId: string) => {
    const pkg = CHAUFFEUR_AGENCY_PACKAGES.find((p) => p.id === pkgId);
    if (!pkg || !onUpdateSave) return;
    const res = hireAgencyChauffeur(save, {
      title: `Royale Chauffeur · ${pkg.name}`,
      driverName: pkg.driverName,
      monthlyPricePln: pkg.monthlyPricePln,
      mode: pkg.mode,
      vehicleSource: pkg.vehicleSource,
      carLabel: pkg.defaultCarLabel,
      carPaintHex: pkg.carPaintHex,
      playerCarId: ownedCars[0]?.id ?? null,
      hours: pkg.hours,
      hasSecurityTraining: pkg.id === 'presidential_maybach',
    });
    setNotice({ ok: res.ok, text: res.message });
    if (res.ok) {
      onUpdateSave(res.nextState);
      setTab('contract');
    }
  };

  const handleHireCustom = () => {
    if (!onUpdateSave) return;
    const fleet = AGENCY_FLEET_CARS.find((c) => c.id === customFleetId) ?? AGENCY_FLEET_CARS[0];
    const res = hireAgencyChauffeur(save, {
      title: `Royale Chauffeur · Konfiguracja indywidualna`,
      driverName: withSecurity ? 'Bartłomiej Krawczyk (SOP)' : 'Radosław Zawadzki',
      monthlyPricePln: customMonthlyPrice,
      mode: customMode,
      vehicleSource: customVehicleSource,
      carLabel: fleet.label,
      carPaintHex: fleet.paintHex,
      playerCarId: customVehicleSource === 'own_car' ? customPlayerCarId || ownedCars[0]?.id || null : null,
      hours: customHours,
      hasSecurityTraining: withSecurity,
    });
    setNotice({ ok: res.ok, text: res.message });
    if (res.ok) {
      onUpdateSave(res.nextState);
      setTab('contract');
    }
  };

  const handleToggleMode = (mode: ChauffeurMode) => {
    if (!onUpdateSave || !activeContract) return;
    const next = updateChauffeurContractSettings(save, { mode });
    onUpdateSave(next);
    setNotice({
      ok: true,
      text:
        mode === 'always_nearby'
          ? 'Tryb zmieniony: Szofer będzie teraz stale dyżurował blisko Ciebie.'
          : 'Tryb zmieniony: Szofer będzie podjeżdżał dopiero na wezwanie.',
    });
  };

  const handleSwitchVehicleSource = (source: 'agency_car' | 'own_car') => {
    if (!onUpdateSave || !activeContract) return;
    if (source === 'own_car' && ownedCars.length === 0) {
      setNotice({ ok: false, text: 'Nie masz własnego samochodu w garażu.' });
      return;
    }
    const next = updateChauffeurContractSettings(
      save,
      source === 'own_car'
        ? { vehicleSource: 'own_car', playerCarId: ownedCars[0]?.id ?? null }
        : {
            vehicleSource: 'agency_car',
            playerCarId: null,
            carLabel: 'Mercedes-Benz S 580 Obsidian',
            carPaintHex: '#0f172a',
          }
    );
    onUpdateSave(next);
    setNotice({
      ok: true,
      text:
        source === 'own_car'
          ? 'Szofer przesiądzie się do Twojego samochodu.'
          : 'Szofer będzie jeździł firmową limuzyną.',
    });
  };

  const handleTerminate = () => {
    if (!onUpdateSave || !activeContract) return;
    onUpdateSave(terminateChauffeurContract(save));
    setNotice({ ok: true, text: 'Umowa z szoferem została zakończona.' });
    setTab('packages');
  };

  return (
    <div className="flex-1 overflow-y-auto bg-zinc-950 text-zinc-100 pb-6">
      {/* Luxury Hero Header */}
      <div className="bg-gradient-to-br from-black via-zinc-900 to-amber-950/60 border-b border-amber-500/30 p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 to-amber-600 text-zinc-950 flex items-center justify-center shadow-lg shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black tracking-wide text-amber-200 truncate">
                ROYALE CHAUFFEUR
              </h2>
              <p className="text-[10px] text-zinc-400 truncate">
                Prywatni szoferzy VIP · Abonament 5 000 – 30 000 zł/mies.
              </p>
            </div>
          </div>
          {activeContract && (
            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/40 shrink-0">
              AKTYWNY
            </span>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 gap-1 pt-1 text-[10px] font-bold">
          {(
            [
              ['packages', 'Pakiety'],
              ['configurator', 'Konfigurator'],
              ['contract', activeContract ? 'Moja umowa' : 'Status'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-lg py-1.5 border cursor-pointer transition-colors ${
                tab === id
                  ? 'bg-amber-400 text-zinc-950 border-amber-300'
                  : 'bg-zinc-900/80 text-zinc-300 border-zinc-700 hover:border-amber-500/50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3 space-y-3">
        {/* Luxury Reality Check Banner */}
        <div
          className={`rounded-xl border p-2.5 flex items-start gap-2 text-[11px] ${
            luxuryWarning.isWealthyEnough
              ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
              : 'border-amber-500/45 bg-amber-950/35 text-amber-100'
          }`}
        >
          <AlertTriangle
            className={`w-4 h-4 shrink-0 mt-0.5 ${
              luxuryWarning.isWealthyEnough ? 'text-emerald-400' : 'text-amber-400'
            }`}
          />
          <div className="space-y-0.5">
            <div className="font-bold">{luxuryWarning.label}</div>
            <div className="text-[10px] opacity-90 leading-snug">{luxuryWarning.detail}</div>
          </div>
        </div>

        {notice && (
          <div
            className={`rounded-xl border px-3 py-2 text-[11px] flex items-center justify-between gap-2 ${
              notice.ok
                ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200'
                : 'border-rose-500/50 bg-rose-950/40 text-rose-200'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-[10px] font-bold opacity-80 hover:opacity-100 cursor-pointer shrink-0"
            >
              OK
            </button>
          </div>
        )}

        {/* TAB 1: READY-MADE PACKAGES */}
        {tab === 'packages' && (
          <div className="space-y-2.5">
            <p className="text-[10px] text-zinc-400 leading-relaxed">
              Stały abonament miesięczny (0 zł za każdy kurs w mieście i poza nim). Po wynajęciu wezwiesz szofera bezpośrednio z <strong>Nawigacji (Transport → Szofer)</strong>.
            </p>
            {CHAUFFEUR_AGENCY_PACKAGES.map((pkg) => (
              <div
                key={pkg.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-3 space-y-2 shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block text-[9px] font-black tracking-wider px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/35 mb-1">
                      {pkg.badge}
                    </span>
                    <h3 className="text-xs font-extrabold text-white">{pkg.name}</h3>
                    <p className="text-[10px] text-zinc-400">{pkg.subtitle}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-black font-mono text-amber-300 tabular-nums">
                      {formatPLN(pkg.monthlyPricePln)}
                    </div>
                    <div className="text-[9px] text-zinc-500">/ miesiąc</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[9.5px] text-zinc-300">
                  <span className="inline-flex items-center gap-1 rounded-md bg-zinc-800 px-1.5 py-0.5">
                    <MapPin className="w-3 h-3 text-amber-400" />
                    {pkg.mode === 'always_nearby' ? 'Zawsze blisko Ciebie' : 'Na wezwanie'}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-zinc-800 px-1.5 py-0.5">
                    <Car className="w-3 h-3 text-sky-400" />
                    {pkg.vehicleSource === 'own_car' ? 'Twoje auto' : pkg.defaultCarLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-zinc-800 px-1.5 py-0.5">
                    <Clock className="w-3 h-3 text-emerald-400" />
                    {pkg.hours === 'full_24_7' ? '24/7' : '06:00–22:00'}
                  </span>
                </div>

                <ul className="space-y-1 text-[10px] text-zinc-300">
                  {pkg.features.map((f) => (
                    <li key={f} className="flex items-start gap-1.5">
                      <Check className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => handleHirePackage(pkg.id)}
                  className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-black text-[11px] cursor-pointer transition-all"
                >
                  Wynajmij pakiet · {formatPLN(pkg.monthlyPricePln)}/mies.
                </button>
              </div>
            ))}
          </div>
        )}

        {/* TAB 2: CUSTOM CONFIGURATOR */}
        {tab === 'configurator' && (
          <div className="rounded-2xl border border-amber-500/35 bg-zinc-900/95 p-3 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-200">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Konfigurator umowy VIP
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-zinc-400">Tryb obecności</label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setCustomMode('on_call')}
                  className={`rounded-xl border p-2 text-left text-[10px] cursor-pointer ${
                    customMode === 'on_call'
                      ? 'border-amber-400 bg-amber-500/15 text-white'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  <div className="font-bold">Na wezwanie</div>
                  <div className="text-[9px] opacity-80">Przyjeżdża gdy zamówisz</div>
                </button>
                <button
                  type="button"
                  onClick={() => setCustomMode('always_nearby')}
                  className={`rounded-xl border p-2 text-left text-[10px] cursor-pointer ${
                    customMode === 'always_nearby'
                      ? 'border-amber-400 bg-amber-500/15 text-white'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  <div className="font-bold">Zawsze blisko (+4 800 zł)</div>
                  <div className="text-[9px] opacity-80">Czeka obok na krawężniku</div>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-zinc-400">Pojazd</label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setCustomVehicleSource('agency_car')}
                  className={`rounded-xl border p-2 text-left text-[10px] cursor-pointer ${
                    customVehicleSource === 'agency_car'
                      ? 'border-amber-400 bg-amber-500/15 text-white'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  <div className="font-bold">Flota agencji</div>
                  <div className="text-[9px] opacity-80">Paliwo & serwis w cenie</div>
                </button>
                <button
                  type="button"
                  onClick={() => setCustomVehicleSource('own_car')}
                  className={`rounded-xl border p-2 text-left text-[10px] cursor-pointer ${
                    customVehicleSource === 'own_car'
                      ? 'border-amber-400 bg-amber-500/15 text-white'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  <div className="font-bold">Twoje własne auto</div>
                  <div className="text-[9px] opacity-80">Tańszy abonament</div>
                </button>
              </div>

              {customVehicleSource === 'agency_car' ? (
                <select
                  value={customFleetId}
                  onChange={(e) => setCustomFleetId(e.target.value as AgencyFleetCarId)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-[11px] text-white"
                >
                  {AGENCY_FLEET_CARS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label} (+{formatPLN(c.priceAddPln)}/mies.)
                    </option>
                  ))}
                </select>
              ) : ownedCars.length > 0 ? (
                <select
                  value={customPlayerCarId || ownedCars[0].id}
                  onChange={(e) => setCustomPlayerCarId(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-[11px] text-white"
                >
                  {ownedCars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.config.brand} {c.config.modelName} ({c.plateNumber})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-[10px] text-rose-300">Brak własnych aut w garażu — wybierz flotę agencji.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-zinc-400">Godziny i dodatki</label>
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => setCustomHours(customHours === 'day' ? 'full_24_7' : 'day')}
                  className={`rounded-lg border px-2 py-1.5 text-left cursor-pointer ${
                    customHours === 'full_24_7'
                      ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  24/7 (+2 200 zł)
                </button>
                <button
                  type="button"
                  onClick={() => setWithNda((v) => !v)}
                  className={`rounded-lg border px-2 py-1.5 text-left cursor-pointer ${
                    withNda
                      ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  Umowa NDA (+1 200 zł)
                </button>
                <button
                  type="button"
                  onClick={() => setWithEnglish((v) => !v)}
                  className={`rounded-lg border px-2 py-1.5 text-left cursor-pointer ${
                    withEnglish
                      ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  J. angielski (+900 zł)
                </button>
                <button
                  type="button"
                  onClick={() => setWithSecurity((v) => !v)}
                  className={`rounded-lg border px-2 py-1.5 text-left cursor-pointer flex items-center gap-1 ${
                    withSecurity
                      ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  <Shield className="w-3 h-3 shrink-0" />
                  Ochrona (+2 500 zł)
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
              <span className="text-[11px] text-zinc-400">Abonament miesięczny:</span>
              <span className="text-base font-black font-mono text-amber-300 tabular-nums">
                {formatPLN(customMonthlyPrice)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleHireCustom}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-black text-xs cursor-pointer"
            >
              Podpisz umowę i opłać 1. miesiąc
            </button>
          </div>
        )}

        {/* TAB 3: ACTIVE CONTRACT MANAGEMENT */}
        {tab === 'contract' && (
          activeContract ? (
            <div className="rounded-2xl border border-amber-500/40 bg-zinc-900 p-3 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-white">{activeContract.driverName}</div>
                    <div className="text-[10px] text-zinc-400">
                      {activeContract.source === 'olx' ? 'Rekrutacja OLX' : 'Royale Chauffeur'} · {activeContract.carLabel}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-black font-mono text-amber-300">
                    {formatPLN(activeContract.monthlyPricePln)}
                  </div>
                  <div className="text-[9px] text-zinc-500">/ mies.</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px] bg-zinc-950/70 rounded-xl p-2 border border-zinc-800">
                <div>
                  <span className="text-zinc-500 block">Zatrudniony od:</span>
                  <span className="font-semibold text-zinc-200">{activeContract.hiredDate}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Wykonanych kursów:</span>
                  <span className="font-semibold text-zinc-200">{activeContract.ridesCompleted}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase text-zinc-400">Tryb gotowości</div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => handleToggleMode('on_call')}
                    className={`rounded-lg border py-1.5 font-bold cursor-pointer ${
                      activeContract.mode === 'on_call'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                    }`}
                  >
                    Na wezwanie
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleMode('always_nearby')}
                    className={`rounded-lg border py-1.5 font-bold cursor-pointer ${
                      activeContract.mode === 'always_nearby'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                    }`}
                  >
                    Zawsze blisko
                  </button>
                </div>
              </div>

              {activeContract.source === 'agency' && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase text-zinc-400">Pojazd szofera</div>
                  <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => handleSwitchVehicleSource('agency_car')}
                      className={`rounded-lg border py-1.5 font-bold cursor-pointer ${
                        activeContract.vehicleSource === 'agency_car'
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                      }`}
                    >
                      Flota agencji
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchVehicleSource('own_car')}
                      className={`rounded-lg border py-1.5 font-bold cursor-pointer ${
                        activeContract.vehicleSource === 'own_car'
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                      }`}
                    >
                      Moje auto
                    </button>
                  </div>
                </div>
              )}

              <p className="text-[10px] text-emerald-300 bg-emerald-950/30 border border-emerald-500/30 rounded-lg p-2">
                Aby pojechać z szoferem, otwórz <strong>Nawigację na żywo</strong> i wybierz tryb transportu <strong>Szofer (0 zł)</strong>.
              </p>

              <button
                type="button"
                onClick={handleTerminate}
                className="w-full py-2 rounded-xl border border-rose-500/50 bg-rose-950/40 hover:bg-rose-900/50 text-rose-200 font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                Wypowiedz umowę
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 text-center space-y-2">
              <Crown className="w-8 h-8 text-zinc-600 mx-auto" />
              <div className="text-xs font-bold text-zinc-300">Brak aktywnego szofera</div>
              <p className="text-[10px] text-zinc-500">
                Wybierz gotowy pakiet lub skonfiguruj własną umowę w zakładkach powyżej. Możesz też dodać ogłoszenie „Szukam szofera” w aplikacji OLX.
              </p>
            </div>
          )
        )}
      </div>
    </div>
  );
};
