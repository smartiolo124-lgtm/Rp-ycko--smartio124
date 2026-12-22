import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  PlusCircle,
  Star,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { SaveGame } from '../../game/types';
import { formatPLN } from '../../game/catalog';
import {
  CHAUFFEUR_REQUIREMENT_OPTIONS,
  ChauffeurMode,
  ensureChauffeurState,
  estimateChauffeurMarketSalary,
  getChauffeurLuxuryWarning,
  hireFromOlxListing,
  postChauffeurOlxListing,
  rejectOlxChauffeurCandidate,
  removeChauffeurOlxListing,
} from '../../game/chauffeurSystem';

interface PhoneOlxChauffeurSectionProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
}

export const PhoneOlxChauffeurSection: React.FC<PhoneOlxChauffeurSectionProps> = ({
  save,
  onUpdateSave,
}) => {
  const chState = ensureChauffeurState(save);
  const ownedCars = save.ownedCars || [];

  const [title, setTitle] = useState('Szukam prywatnego szofera VIP');
  const [conditionsText, setConditionsText] = useState(
    'Dowóz po mieście i na spotkania biznesowe, punktualność i kultura jazdy.'
  );
  const [customReq, setCustomReq] = useState('');
  const [selectedReqIds, setSelectedReqIds] = useState<string[]>(['kat_b_5y', 'suit']);
  const [vehicleSource, setVehicleSource] = useState<'own_car' | 'driver_car'>(
    ownedCars.length > 0 ? 'own_car' : 'driver_car'
  );
  const [selectedCarId, setSelectedCarId] = useState<string>(ownedCars[0]?.id || '');
  const [mode, setMode] = useState<ChauffeurMode>('on_call');
  const [salaryPln, setSalaryPln] = useState<number>(8500);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const marketEst = useMemo(
    () =>
      estimateChauffeurMarketSalary({
        mode,
        vehicleSource,
        selectedRequirementIds: selectedReqIds,
      }),
    [mode, vehicleSource, selectedReqIds]
  );

  const luxuryWarn = useMemo(
    () => getChauffeurLuxuryWarning(save, salaryPln),
    [save, salaryPln]
  );

  const toggleReq = (id: string) => {
    setSelectedReqIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handlePublish = () => {
    const res = postChauffeurOlxListing(save, {
      title,
      conditionsText,
      customRequirementsText: customReq,
      selectedRequirementIds: selectedReqIds,
      monthlySalaryPln: salaryPln,
      vehicleSource,
      playerCarId: vehicleSource === 'own_car' ? selectedCarId || ownedCars[0]?.id || null : null,
      mode,
    });
    setNotice({ ok: res.ok, text: res.message });
    if (res.ok) {
      onUpdateSave(res.nextState);
    }
  };

  const handleHire = (listingId: string, candId: string) => {
    const res = hireFromOlxListing(save, listingId, candId);
    setNotice({ ok: res.ok, text: res.message });
    if (res.ok) onUpdateSave(res.nextState);
  };

  return (
    <div className="space-y-3 pb-6">
      {notice && (
        <div
          className={`rounded-xl border px-3 py-2 text-[11px] flex items-center justify-between gap-2 ${
            notice.ok
              ? 'border-emerald-400/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
              : 'border-rose-400/50 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-[10px] font-bold cursor-pointer shrink-0"
          >
            OK
          </button>
        </div>
      )}

      {/* Reality check */}
      <div
        className={`rounded-xl border p-2.5 flex items-start gap-2 text-[11px] ${
          luxuryWarn.isWealthyEnough
            ? 'border-emerald-400/40 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
            : 'border-amber-400/50 bg-amber-50 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200'
        }`}
      >
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
        <div className="space-y-0.5">
          <div className="font-bold">Ogłoszenie OLX · {luxuryWarn.label}</div>
          <div className="text-[10px] opacity-90">{luxuryWarn.detail}</div>
        </div>
      </div>

      {/* Create Listing Form */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
          <PlusCircle className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          Dodaj ogłoszenie: Szukam szofera
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
            Tytuł ogłoszenia
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-[11px]"
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setVehicleSource('own_car')}
            className={`rounded-xl border p-2 text-left text-[10px] cursor-pointer ${
              vehicleSource === 'own_car'
                ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200 font-bold'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
            }`}
          >
            <Car className="w-3.5 h-3.5 mb-0.5" />
            Udostępniam moje auto
          </button>
          <button
            type="button"
            onClick={() => setVehicleSource('driver_car')}
            className={`rounded-xl border p-2 text-left text-[10px] cursor-pointer ${
              vehicleSource === 'driver_car'
                ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200 font-bold'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
            }`}
          >
            <Car className="w-3.5 h-3.5 mb-0.5" />
            Szofer z własnym autem
          </button>
        </div>

        {vehicleSource === 'own_car' && (
          ownedCars.length > 0 ? (
            <select
              value={selectedCarId || ownedCars[0].id}
              onChange={(e) => setSelectedCarId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-[11px]"
            >
              {ownedCars.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.config.brand} {c.config.modelName} ({c.plateNumber})
                </option>
              ))}
            </select>
          ) : (
            <p className="text-[10px] text-rose-500">
              Brak auta w garażu — wybierz opcję „Szofer z własnym autem”.
            </p>
          )
        )}

        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
          <button
            type="button"
            onClick={() => setMode('on_call')}
            className={`rounded-lg border py-1.5 font-semibold cursor-pointer ${
              mode === 'on_call'
                ? 'border-teal-500 bg-teal-600 text-white'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            Na wezwanie
          </button>
          <button
            type="button"
            onClick={() => setMode('always_nearby')}
            className={`rounded-lg border py-1.5 font-semibold cursor-pointer ${
              mode === 'always_nearby'
                ? 'border-teal-500 bg-teal-600 text-white'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            Zawsze blisko mnie
          </button>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px]">
            <label className="font-bold text-slate-600 dark:text-slate-300">
              Wynagrodzenie miesięczne (zł)
            </label>
            <span className="font-mono text-teal-700 dark:text-teal-400">
              Rynek: ~{formatPLN(marketEst)}
            </span>
          </div>
          <input
            type="number"
            min={2500}
            max={60000}
            step={500}
            value={salaryPln}
            onChange={(e) => setSalaryPln(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-[11px] font-mono font-bold"
          />
          {salaryPln < marketEst * 0.65 && (
            <p className="text-[10px] text-rose-600 dark:text-rose-400">
              Bardzo niska stawka jak na szofera — większość kandydatów odrzuci ofertę (stawka etatowa nie wystarczy).
            </p>
          )}
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
            Warunki pracy
          </label>
          <textarea
            rows={2}
            value={conditionsText}
            onChange={(e) => setConditionsText(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-[11px] resize-none"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
            Wymagania (zaznacz — wpływają na oczekiwania płacowe)
          </label>
          <div className="flex flex-wrap gap-1">
            {CHAUFFEUR_REQUIREMENT_OPTIONS.map((req) => {
              const active = selectedReqIds.includes(req.id);
              return (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => toggleReq(req.id)}
                  className={`rounded-md border px-2 py-1 text-[9.5px] cursor-pointer transition-colors ${
                    active
                      ? 'border-teal-500 bg-teal-600 text-white font-semibold'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {req.label}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            value={customReq}
            onChange={(e) => setCustomReq(e.target.value)}
            placeholder="Własne wymagania (opcjonalnie)..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-[10.5px] mt-1"
          />
        </div>

        <button
          type="button"
          onClick={handlePublish}
          className="w-full py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-[11px] cursor-pointer"
        >
          Opublikuj ogłoszenie na OLX
        </button>
      </div>

      {/* Published Listings & Candidate Responses */}
      {chState.olxListings.length > 0 && (
        <div className="space-y-2.5">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-0.5">
            Twoje ogłoszenia „Szukam szofera” ({chState.olxListings.length})
          </h4>
          {chState.olxListings.map((listing) => (
            <div
              key={listing.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {listing.title}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Oferta: <strong>{formatPLN(listing.monthlySalaryPln)}/mies.</strong> ·{' '}
                    {listing.vehicleSource === 'own_car'
                      ? `Twoje auto (${listing.playerCarLabel || 'brak'})`
                      : 'Własne auto szofera'}{' '}
                    · {listing.mode === 'always_nearby' ? 'Zawsze blisko' : 'Na wezwanie'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateSave(removeChauffeurOlxListing(save, listing.id))}
                  title="Usuń ogłoszenie"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {listing.conditionsText && (
                <p className="text-[10px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 rounded-lg p-2">
                  {listing.conditionsText}
                  {listing.customRequirementsText ? ` · Wymagania: ${listing.customRequirementsText}` : ''}
                </p>
              )}

              <div className="space-y-1.5">
                {listing.candidates.map((cand) => (
                  <div
                    key={cand.id}
                    className={`rounded-xl border p-2 text-[10px] space-y-1 ${
                      cand.status === 'accepted'
                        ? 'border-emerald-500/50 bg-emerald-50/70 dark:bg-emerald-950/30'
                        : cand.status === 'rejected'
                          ? 'border-slate-200 dark:border-slate-800 opacity-55'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-teal-500" />
                        {cand.fullName} ({cand.age} l., {cand.yearsExp} l. dośw.)
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold">
                        <Star className="w-3 h-3 fill-amber-400" />
                        {cand.rating}
                      </span>
                    </div>
                    {cand.carLabel && (
                      <div className="text-[9.5px] text-sky-600 dark:text-sky-400">
                        Auto: {cand.carLabel}
                      </div>
                    )}
                    <div className="text-slate-600 dark:text-slate-300 italic">„{cand.reactionText}”</div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                        Stawka: {formatPLN(cand.askedSalaryPln)}/mies.
                      </span>
                      {cand.status === 'pending' && listing.status === 'active' && (
                        <div className="flex gap-1">
                          {cand.salaryResponse !== 'reject' && (
                            <button
                              type="button"
                              onClick={() => handleHire(listing.id, cand.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2 py-1 font-bold cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              Zatrudnij
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSave(rejectOlxChauffeurCandidate(save, listing.id, cand.id))
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-1 font-semibold cursor-pointer"
                          >
                            <XCircle className="w-3 h-3" />
                            Odrzuć
                          </button>
                        </div>
                      )}
                      {cand.status === 'accepted' && (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          Zatrudniony ✓
                        </span>
                      )}
                      {cand.status === 'rejected' && (
                        <span className="text-slate-400">Odrzucony</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
