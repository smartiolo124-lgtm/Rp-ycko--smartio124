import React, { useState } from 'react';
import { formatPLN } from '../../game/catalog';
import { getLegalState, payCourtFine, recoverImpoundedCar, resolvePoliceArrest } from '../../game/engine';
import { PoliceInteriorRoomId } from '../../game/liveWorld';
import {
  approvePoliceReport,
  assignOfficerDispatchTask,
  contactStationLawyer,
  draftStationDocumentation,
  getPoliceSystemState,
  holdPoliceBriefing,
  joinPoliceCareer,
  passCommandersExamPromotion,
  performPoliceDutyShift,
  POLICE_PATROL_ZONES,
  POLICE_RANK_LADDER,
  resolvePoliceComplaint,
  resolveStationDetentionDecision,
  saveMandatToDocuments,
  startStationDetentionSession,
  submitStationInterrogation,
  verifyStationIdentity,
} from '../../game/policeSystem';
import { recoverDetainedRegistration } from '../../game/trafficOffenses';
import { IssuedMandatDocument, PoliceTheftKind, SaveGame } from '../../game/types';
import { reportRobberyToPolice } from '../../game/nightMuggingAndSafes';
import { formatTimeMinutesClock, submitPoliceTheftReport } from '../../game/vehicleTheftSystem';
import { MandatDocumentModal } from './MandatDocumentModal';

interface PoliceStationModalProps {
  save: SaveGame;
  initialRoom?: PoliceInteriorRoomId;
  onUpdateSave: (next: SaveGame) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onClose: () => void;
}

const ROOM_TABS: Array<{ id: PoliceInteriorRoomId; label: string; short: string }> = [
  { id: 'reception', label: 'Recepcja i Dyżurny', short: 'Recepcja' },
  { id: 'waiting_room', label: 'Poczekalnia', short: 'Poczekalnia' },
  { id: 'interrogation', label: 'Pokój Przesłuchań', short: 'Przesłuchania' },
  { id: 'officers_office', label: 'Biura Funkcjonariuszy', short: 'Biura i Kariera' },
  { id: 'commander_office', label: 'Gabinet Przełożonego', short: 'Panel Przełożonego' },
];

export const PoliceStationModal: React.FC<PoliceStationModalProps> = ({
  save,
  initialRoom = 'reception',
  onUpdateSave,
  onToast,
  onClose,
}) => {
  const [activeRoom, setActiveRoom] = useState<PoliceInteriorRoomId>(initialRoom);
  const [receptionSubTab, setReceptionSubTab] = useState<'kartoteka' | 'kradziez'>('kartoteka');
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');
  const [confirmSurrender, setConfirmSurrender] = useState(false);

  // Interrogation & Documentation state
  const [interrogationInput, setInterrogationInput] = useState('');
  const [previewMandat, setPreviewMandat] = useState<IssuedMandatDocument | null>(null);

  // Commander dispatch & briefing inputs
  const [selectedOfficerId, setSelectedOfficerId] = useState<string>('off_alfa11');
  const [selectedZoneIdx, setSelectedZoneIdx] = useState<number>(0);
  const [taskTitleInput, setTaskTitleInput] = useState('Kontrola radarowa i badanie trzeźwości');
  const [taskPriority, setTaskPriority] = useState<'niski' | 'sredni' | 'wysoki'>('sredni');
  const [briefingFocus, setBriefingFocus] = useState('Wzmożone kontrole prędkości i testy WipeAlyser');
  const [briefingNotes, setBriefingNotes] = useState(
    'Patrole WRD mają kontrolować główne arterie, a kryminalni monitorować punkty podwyższonego ryzyka.'
  );
  const [complaintNote, setComplaintNote] = useState('Zweryfikowano zapis z kamery nasobnej.');

  // Preserved Theft Report Form
  const reportableVehicles = [
    ...(save.ownedCars || [])
      .filter((c) => c.vehicleStatus === 'skradziony' || Boolean(c.lastContentsTheft))
      .map((c) => ({
        vehicleId: c.id,
        label: `${c.config.brand} ${c.config.modelName} (${c.plateNumber})${c.vehicleStatus === 'skradziony' ? ' — SKRADZIONY' : ' — Kradzież zawartości'}`,
        kind: (c.vehicleStatus === 'skradziony'
          ? 'caly_pojazd'
          : c.lastContentsTheft && c.lastContentsTheft.stolenCashPln > 0 && c.lastContentsTheft.stolenItemsSummary.length > 0
            ? 'zawartosc_i_gotowka'
            : c.lastContentsTheft && c.lastContentsTheft.stolenCashPln > 0
              ? 'gotowka_ze_schowka'
              : 'przedmioty_z_bagaznika') as PoliceTheftKind,
        brand: c.config.brand,
        model: c.config.modelName,
        plateNumber: c.plateNumber,
        color: c.config.paintName || 'Czarny',
        location: c.stolenLocation || c.lastContentsTheft?.location || c.parkedAtZoneLabel || 'Miasto',
        approxTime:
          typeof c.stolenTimeMinutes === 'number'
            ? formatTimeMinutesClock(c.stolenTimeMinutes)
            : c.lastContentsTheft
              ? formatTimeMinutesClock(c.lastContentsTheft.timeMinutes)
              : formatTimeMinutesClock(save.currentTimeMinutes),
        itemsDesc:
          c.vehicleStatus === 'skradziony'
            ? [
                c.lastContentsTheft ? '' : 'Cały pojazd',
                c.stashedCash ? `Gotówka w schowku: ${formatPLN(c.stashedCash)}` : '',
                c.trunkItems?.length ? `Przedmioty w bagażniku (${c.trunkItems.length} poz.)` : '',
              ]
                .filter(Boolean)
                .join(', ')
            : [
                c.lastContentsTheft?.stolenCashPln ? `Gotówka: ${formatPLN(c.lastContentsTheft.stolenCashPln)}` : '',
                c.lastContentsTheft?.stolenItemsSummary || '',
              ]
                .filter(Boolean)
                .join('; '),
      })),
    ...(save.parentsVehicles || [])
      .filter((pv) => pv.vehicleStatus === 'skradziony')
      .map((pv) => ({
        vehicleId: pv.id,
        label: `[Rodzice] ${pv.brand} ${pv.modelName} (${pv.plateNumber || 'BRAK'}) — SKRADZIONY`,
        kind: 'caly_pojazd' as PoliceTheftKind,
        brand: pv.brand,
        model: pv.modelName,
        plateNumber: pv.plateNumber || 'BRAK',
        color: pv.colorName || pv.paintName || 'Srebrny',
        location: pv.stolenLocation || 'Miasto',
        approxTime: formatTimeMinutesClock(save.currentTimeMinutes),
        itemsDesc: 'Pojazd rodziców skradziony z postoju',
      })),
  ];

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(reportableVehicles[0]?.vehicleId || '');
  const [theftKind, setTheftKind] = useState<PoliceTheftKind>(reportableVehicles[0]?.kind || 'caly_pojazd');
  const [brandInput, setBrandInput] = useState<string>(reportableVehicles[0]?.brand || '');
  const [modelInput, setModelInput] = useState<string>(reportableVehicles[0]?.model || '');
  const [plateInput, setPlateInput] = useState<string>(reportableVehicles[0]?.plateNumber || '');
  const [colorInput, setColorInput] = useState<string>(reportableVehicles[0]?.color || '');
  const [locationInput, setLocationInput] = useState<string>(reportableVehicles[0]?.location || '');
  const [timeInput, setTimeInput] = useState<string>(
    reportableVehicles[0]?.approxTime || formatTimeMinutesClock(save.currentTimeMinutes)
  );
  const [itemsInput, setItemsInput] = useState<string>(reportableVehicles[0]?.itemsDesc || '');

  const applyAutofillVehicle = (vehId: string) => {
    setSelectedVehicleId(vehId);
    const match = reportableVehicles.find((v) => v.vehicleId === vehId);
    if (match) {
      setTheftKind(match.kind);
      setBrandInput(match.brand);
      setModelInput(match.model);
      setPlateInput(match.plateNumber);
      setColorInput(match.color);
      setLocationInput(match.location);
      setTimeInput(match.approxTime);
      setItemsInput(match.itemsDesc);
    }
  };

  const ps = getPoliceSystemState(save);
  const legal = getLegalState(save);
  const unpaidFines = (legal.courtFines || []).filter((f) => !f.paid);
  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = save.cashBalance ?? 0;
  const theftReports = save.policeTheftReports || [];
  const detention = ps.activeDetentionSession;
  const cmd = ps.commander;
  const career = ps.career;

  const statusLabel: Record<string, string> = {
    na_patrolu: 'Na patrolu',
    kontrola_drogowa: 'Kontrola drogowa',
    interwencja: 'Interwencja',
    na_komendzie: 'Na komendzie',
    przerwa: 'Przerwa',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-2xl border border-sky-500/60 bg-slate-950 text-slate-100 p-4 sm:p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-lg font-black text-white">Komenda Miejska Policji</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Aleja Szpitalna · 5 stref komendy, zatrzymania, dokumentacja i dowodzenie jednostką
            </p>
          </div>
          <div className="flex items-center gap-2">
            {career.enrolled && (
              <span className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                {career.rankLabel} ({career.badgeNumber})
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
            >
              Zamknij
            </button>
          </div>
        </div>

        {/* 5 Walkable Room Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {ROOM_TABS.map((rt) => {
            const isActive = activeRoom === rt.id;
            const lockedCommander = rt.id === 'commander_office' && !career.isCommander;
            return (
              <button
                key={rt.id}
                type="button"
                onClick={() => setActiveRoom(rt.id)}
                className={`whitespace-nowrap rounded-xl px-3 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                  isActive
                    ? rt.id === 'commander_office'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-sky-600 text-white'
                    : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
                }`}
              >
                {rt.short}
                {rt.id === 'interrogation' && detention && !detention.resolved ? ' (!)' : ''}
                {lockedCommander ? ' (Zablok.)' : ''}
              </button>
            );
          })}
        </div>

        {/* ROOM 1: RECEPCJA I STANOWISKO DYŻURNEGO */}
        {activeRoom === 'reception' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setReceptionSubTab('kartoteka')}
                className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer transition-colors ${
                  receptionSubTab === 'kartoteka'
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
                }`}
              >
                Kartoteka, weryfikacja i mandaty
              </button>
              <button
                type="button"
                onClick={() => setReceptionSubTab('kradziez')}
                className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer transition-colors ${
                  receptionSubTab === 'kradziez'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
                }`}
              >
                Zgłoś kradzież ({theftReports.length})
              </button>
            </div>

            {receptionSubTab === 'kartoteka' ? (
              <div className="space-y-4">
                {/* Identity verification + active detention banner */}
                <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-slate-400 uppercase font-bold">Status w bazie KSIP</div>
                      <div
                        className={`text-base font-black mt-0.5 ${
                          legal.status === 'POSZUKIWANY' || legal.status === 'SKAZANY'
                            ? 'text-rose-400'
                            : legal.status === 'PODEJRZANY' || legal.status === 'GRZYWNA_DO_ZAPLATY'
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                        }`}
                      >
                        {legal.status === 'POSZUKIWANY'
                          ? 'POSZUKIWANY LISTEM GOŃCZYM'
                          : legal.status === 'SKAZANY'
                            ? 'SKAZANY PRAWOMOCNYM WYROKIEM'
                            : legal.status === 'PODEJRZANY'
                              ? 'PODEJRZANY W POSTĘPOWANIU'
                              : legal.status === 'GRZYWNA_DO_ZAPLATY'
                                ? 'ZALEGŁA GRZYWNA DO ZAPŁATY'
                                : 'CZYSTA KARTOTEKA'}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const res = verifyStationIdentity(save);
                          onUpdateSave(res.nextState);
                          onToast('ok', res.message);
                        }}
                        className="rounded-xl border border-sky-500/40 bg-sky-500/15 hover:bg-sky-500/25 px-3 py-2 text-xs font-bold text-sky-200 cursor-pointer"
                      >
                        Weryfikuj tożsamość (KSIP)
                      </button>
                      {legal.status === 'POSZUKIWANY' && !confirmSurrender && (
                        <button
                          type="button"
                          onClick={() => setConfirmSurrender(true)}
                          className="rounded-xl bg-sky-600 hover:bg-sky-500 px-3.5 py-2 text-xs font-black text-white cursor-pointer"
                        >
                          Zgłoś się dobrowolnie
                        </button>
                      )}
                    </div>
                  </div>

                  {legal.status === 'POSZUKIWANY' && confirmSurrender && (
                    <div className="rounded-xl border border-sky-500/50 bg-sky-950/40 p-3 space-y-2.5 text-xs">
                      <p className="font-bold text-sky-200">
                        Potwierdzenie dobrowolnego stawiennictwa na Komendzie Policji
                      </p>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Złożysz wyjaśnienia bez zatrzymania siłą — list gończy zostanie zdjęty, zachowasz gotówkę z portfela, a w aktach mSĄD pojawi się okoliczność łagodząca (+35% szansy na ugodę).
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const arrest = resolvePoliceArrest(save, 'surrender', 'station');
                            onUpdateSave(arrest.nextState);
                            onToast('ok', arrest.message);
                            onClose();
                          }}
                          className="rounded-xl bg-sky-600 hover:bg-sky-500 px-3 py-2 text-xs font-black text-white cursor-pointer"
                        >
                          Potwierdź i złóż wyjaśnienia
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmSurrender(false)}
                          className="rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-bold text-slate-200 cursor-pointer"
                        >
                          Anuluj
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Unpaid fines */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-black uppercase tracking-wider text-sky-300">
                      Nieopłacone mandaty i grzywny ({unpaidFines.length})
                    </h4>
                    <div className="flex gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setPayMethod('bank')}
                        className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
                          payMethod === 'bank' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        Bank ({formatPLN(bankBal)})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPayMethod('cash')}
                        className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
                          payMethod === 'cash' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        Gotówka ({formatPLN(cashBal)})
                      </button>
                    </div>
                  </div>

                  {unpaidFines.length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-center text-xs text-slate-400">
                      Brak nieopłaconych grzywien i mandatów do uregulowania.
                    </div>
                  ) : (
                    unpaidFines.map((fine) => (
                      <div
                        key={fine.id}
                        className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{fine.reason}</div>
                          <div className="text-[11px] text-slate-400">Termin płatności: {fine.dueDate}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = payCourtFine(save, fine.id, payMethod);
                            if (res.error) {
                              onToast('err', res.error);
                            } else {
                              onUpdateSave(res.nextState);
                              onToast('ok', res.message || 'Opłacono grzywnę na komendzie.');
                            }
                          }}
                          className="shrink-0 rounded-xl bg-sky-600 hover:bg-sky-500 px-3.5 py-2 text-xs font-black text-white cursor-pointer"
                        >
                          Opłać ({formatPLN(fine.amount)})
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Zatrzymane dowody rejestracyjne & zakazy jazdy */}
                {(save.ownedCars || []).some((c) => c.registrationDetained || c.drivingProhibited) && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-black uppercase tracking-wider text-amber-300">
                      Zatrzymane dowody rejestracyjne i zakazy jazdy
                    </h4>
                    {(save.ownedCars || [])
                      .filter((c) => c.registrationDetained || c.drivingProhibited)
                      .map((car) => (
                        <div
                          key={car.id}
                          className="rounded-xl border border-amber-500/40 bg-amber-950/25 p-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="text-xs font-extrabold text-amber-200">
                              {car.config.brand} {car.config.modelName} ({car.plateNumber})
                            </div>
                            <div className="text-[11px] text-slate-300">
                              {car.registrationDetained ? 'Zatrzymany dowód rejestracyjny' : 'Zakaz dalszej jazdy'}
                              {car.registrationDetainedReason || car.drivingProhibitedReason
                                ? ` · ${car.registrationDetainedReason || car.drivingProhibitedReason}`
                                : ''}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400">
                              Stan tech.: {Math.round(car.techPct ?? 100)}% · Opony: {Math.round(car.tireHealthPct ?? 100)}%
                            </div>
                          </div>
                          {car.registrationDetained ? (
                            <button
                              type="button"
                              onClick={() => {
                                const res = recoverDetainedRegistration(save, car.id, payMethod);
                                if (res.error) {
                                  onToast('err', res.error);
                                } else {
                                  onUpdateSave(res.nextState);
                                  onToast('ok', res.message || 'Odebrano zatrzymany dowód rejestracyjny.');
                                }
                              }}
                              className="shrink-0 min-h-[40px] rounded-xl bg-amber-600 hover:bg-amber-500 px-3.5 py-2 text-xs font-black text-white cursor-pointer"
                            >
                              Odbierz dowód (250 zł)
                            </button>
                          ) : (
                            <span className="text-[11px] font-bold text-amber-300">
                              Wymagana naprawa w ASO/warsztacie (min. 75%)
                            </span>
                          )}
                        </div>
                      ))}
                  </div>
                )}

                {/* Parking Policyjny — Pojazdy odholowane */}
                {(save.impoundedCars || []).length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-black uppercase tracking-wider text-rose-300">
                      Parking Policyjny — Pojazdy odholowane ({(save.impoundedCars || []).length})
                    </h4>
                    {(save.impoundedCars || []).map((imp) => (
                      <div
                        key={imp.id}
                        className="rounded-xl border border-rose-500/40 bg-rose-950/25 p-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="text-xs font-extrabold text-white">
                            {imp.car.config.brand} {imp.car.config.modelName}{' '}
                            <span className="font-mono text-rose-300">({imp.car.plateNumber})</span>
                          </div>
                          <div className="text-[11px] text-slate-300">{imp.reason}</div>
                          <div className="text-[10px] font-mono text-slate-400">
                            Odholowano: {imp.impoundedDate}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = recoverImpoundedCar(save, imp.id, payMethod);
                            if (res.error) {
                              onToast('err', res.error);
                            } else {
                              onUpdateSave(res.nextState);
                              onToast('ok', res.message || 'Wykupiono pojazd z Parkingu Policyjnego.');
                            }
                          }}
                          className="shrink-0 min-h-[40px] rounded-xl bg-rose-600 hover:bg-rose-500 px-3.5 py-2 text-xs font-black text-white cursor-pointer"
                        >
                          Wykup pojazd ({formatPLN(imp.releaseFee)})
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* Preserved Zgłoszenie Kradzieży + Nocne Napady Rabunkowe */
              <div className="space-y-4">
                {(save.robberyReports || []).length > 0 && (
                  <div className="rounded-xl border border-rose-500/45 bg-rose-950/20 p-3.5 space-y-2.5">
                    <div className="text-xs font-black text-rose-300 uppercase tracking-wider">
                      Zgłoszenia nocnych napadów rabunkowych ({(save.robberyReports || []).length})
                    </div>
                    <div className="space-y-2">
                      {(save.robberyReports || []).map((rep) => (
                        <div
                          key={rep.id}
                          className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <p className="font-bold text-white">
                              {rep.caseNumber ? `[${rep.caseNumber}] ` : ''}
                              {rep.locationLabel} · -{formatPLN(rep.cashStolen)}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {rep.date} · {rep.robbersDesc}
                              {rep.playerInjured ? ' · Z obrażeniami' : ''}
                            </p>
                            {rep.resolutionNote && (
                              <p className="text-[11px] text-emerald-300 font-semibold">{rep.resolutionNote}</p>
                            )}
                          </div>
                          {!rep.reportedToPolice ? (
                            <button
                              type="button"
                              onClick={() => {
                                const res = reportRobberyToPolice(save, rep.id, 'komisariat');
                                if (res.error) {
                                  onToast('err', res.error);
                                  return;
                                }
                                onUpdateSave(res.nextState);
                                onToast('ok', res.message || 'Zgłoszenie przyjęte!');
                              }}
                              className="shrink-0 rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-[11px] font-black text-white cursor-pointer"
                            >
                              Zgłoś napad
                            </button>
                          ) : (
                            <span
                              className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-black uppercase ${
                                rep.status === 'zatrzymano_sprawce'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                  : rep.status === 'umorzono'
                                    ? 'bg-slate-800 text-slate-400 border border-slate-700'
                                    : 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                              }`}
                            >
                              {rep.status === 'zatrzymano_sprawce'
                                ? 'Sprawca zatrzymany'
                                : rep.status === 'umorzono'
                                  ? 'Umorzono'
                                  : 'Poszukiwania w toku'}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-3">
                  <div className="text-xs font-black text-rose-300 uppercase tracking-wider">
                    Formularz przyjęcia zawiadomienia o kradzieży
                  </div>
                  {reportableVehicles.length > 0 && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Wykryte zdarzenia do zgłoszenia (auto-uzupełnianie)
                      </label>
                      <select
                        value={selectedVehicleId}
                        onChange={(e) => applyAutofillVehicle(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      >
                        <option value="">-- Wpisz dane ręcznie --</option>
                        {reportableVehicles.map((rv) => (
                          <option key={rv.vehicleId} value={rv.vehicleId}>
                            {rv.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Rodzaj kradzieży</label>
                      <select
                        value={theftKind}
                        onChange={(e) => setTheftKind(e.target.value as PoliceTheftKind)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      >
                        <option value="caly_pojazd">Kradzież całego pojazdu</option>
                        <option value="zawartosc_i_gotowka">Kradzież gotówki i przedmiotów</option>
                        <option value="gotowka_ze_schowka">Kradzież gotówki ze schowka</option>
                        <option value="przedmioty_z_bagaznika">Kradzież przedmiotów z bagażnika</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Nr rejestracyjny</label>
                      <input
                        type="text"
                        value={plateInput}
                        onChange={(e) => setPlateInput(e.target.value)}
                        placeholder="np. WA 4829K"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Marka</label>
                      <input
                        type="text"
                        value={brandInput}
                        onChange={(e) => setBrandInput(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Model</label>
                      <input
                        type="text"
                        value={modelInput}
                        onChange={(e) => setModelInput(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Kolor</label>
                      <input
                        type="text"
                        value={colorInput}
                        onChange={(e) => setColorInput(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Przybliżony czas</label>
                      <input
                        type="text"
                        value={timeInput}
                        onChange={(e) => setTimeInput(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    value={locationInput}
                    onChange={(e) => setLocationInput(e.target.value)}
                    placeholder="Miejsce zdarzenia"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <textarea
                    rows={2}
                    value={itemsInput}
                    onChange={(e) => setItemsInput(e.target.value)}
                    placeholder="Opis skradzionych rzeczy / gotówki"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const res = submitPoliceTheftReport(save, {
                        reportChannel: 'komisariat',
                        theftKind,
                        vehicleId: selectedVehicleId || undefined,
                        brand: brandInput,
                        modelName: modelInput,
                        plateNumber: plateInput,
                        colorName: colorInput,
                        incidentLocation: locationInput,
                        incidentTimeLabel: timeInput,
                        stolenDescription: itemsInput,
                      });
                      if (res.error) {
                        onToast('err', res.error);
                        return;
                      }
                      onUpdateSave(res.nextState);
                      onToast('ok', res.message || 'Złożono zawiadomienie o kradzieży.');
                    }}
                    className="w-full min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 text-xs font-black text-white cursor-pointer"
                  >
                    Złóż zawiadomienie na Komendzie
                  </button>
                </div>

                {theftReports.map((rep) => (
                  <div key={rep.id} className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-black text-sky-300">{rep.caseNumber}</span>
                      <span className="text-[11px] font-bold text-amber-300 uppercase">{rep.status}</span>
                    </div>
                    <div className="font-bold text-white">
                      {rep.brand} {rep.modelName} ({rep.plateNumber})
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {rep.incidentLocation} · {rep.filedDate} {rep.incidentTimeLabel}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ROOM 2: POCZEKALNIA */}
        {activeRoom === 'waiting_room' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-2.5">
              <h4 className="text-sm font-bold text-white">Poczekalnia Komendy Miejskiej Policji</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Oczekujący na wezwanie na przesłuchanie, odebranie dokumentów lub złożenie wyjaśnień przed oficerem dyżurnym.
              </p>
              {detention && !detention.resolved ? (
                <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-3 text-xs space-y-2">
                  <div className="font-bold text-amber-300">
                    Aktywne zatrzymanie: {detention.reason}
                  </div>
                  <div className="text-slate-300">
                    Funkcjonariusz prowadzący: {detention.arrestingOfficer} · Rozpoczęto: {detention.startedTime}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveRoom('interrogation')}
                    className="rounded-xl bg-amber-500 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
                  >
                    Przejdź na wezwanie do Pokoju Przesłuchań
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-400">
                  Obecnie nie toczy się żadne aktywne zatrzymanie z Twoim udziałem.
                </div>
              )}
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-xs text-slate-300 space-y-1">
              <div className="font-bold text-sky-300">Pouczenie o prawach zatrzymanego (Art. 244 KPK):</div>
              <div>• Prawo do informacji o przyczynie zatrzymania oraz bycia wysłuchanym.</div>
              <div>• Prawo do niezwłocznego kontaktu z adwokatem lub radcą prawnym.</div>
              <div>• Prawo do złożenia wyjaśnień lub odmowy składania oświadczeń.</div>
            </div>
          </div>
        )}

        {/* ROOM 3: POMIESZCZENIE PRZESŁUCHAŃ */}
        {activeRoom === 'interrogation' && (
          <div className="space-y-4">
            {!detention || detention.resolved ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-3 text-xs">
                <h4 className="text-sm font-bold text-white">Pokój Przesłuchań (Sala 104)</h4>
                <p className="text-slate-300">
                  Brak otwartego protokołu zatrzymania. Możesz dobrowolnie zgłosić się do złożenia wyjaśnień w sprawie toczących się postępowań.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const next = startStationDetentionSession(save, {
                      reason: 'Dobrowolne stawiennictwo i złożenie wyjaśnień',
                      arrestingOfficer: 'mł. asp. Michał Wiśniewski',
                    });
                    onUpdateSave(next);
                    onToast('ok', 'Otwarto kartę czynności w pokoju przesłuchań.');
                  }}
                  className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500"
                >
                  Rozpocznij czynności wyjaśniające
                </button>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-rose-500/35 bg-slate-900/90 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase text-rose-400">
                      Czynności z zatrzymanym · {detention.startedDate} {detention.startedTime}
                    </p>
                    <h4 className="text-sm font-bold text-white">{detention.reason}</h4>
                  </div>
                  <span className="rounded bg-slate-800 px-2.5 py-1 font-mono text-[11px] text-slate-300">
                    {detention.arrestingOfficer}
                  </span>
                </div>

                {/* Checklist status */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div className={`rounded-lg border p-2 ${detention.identityVerified ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300' : 'border-slate-800 bg-slate-950 text-slate-400'}`}>
                    1. Tożsamość: {detention.identityVerified ? 'OK' : 'Oczekuje'}
                  </div>
                  <div className={`rounded-lg border p-2 ${detention.documentationDrafted ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300' : 'border-slate-800 bg-slate-950 text-slate-400'}`}>
                    2. Dokumentacja: {detention.documentationDrafted ? 'OK' : 'Oczekuje'}
                  </div>
                  <div className={`rounded-lg border p-2 ${detention.interrogated ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300' : 'border-slate-800 bg-slate-950 text-slate-400'}`}>
                    3. Przesłuchanie: {detention.interrogated ? 'OK' : 'Oczekuje'}
                  </div>
                  <div className={`rounded-lg border p-2 ${detention.lawyerContacted ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300' : 'border-slate-800 bg-slate-950 text-slate-400'}`}>
                    4. Adwokat: {detention.lawyerContacted ? detention.lawyerName : 'Brak'}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={detention.identityVerified}
                    onClick={() => {
                      const res = verifyStationIdentity(save);
                      onUpdateSave(res.nextState);
                      onToast('ok', res.message);
                    }}
                    className="rounded-xl bg-sky-600 px-3 py-2 font-bold text-white hover:bg-sky-500 disabled:opacity-50"
                  >
                    Weryfikuj tożsamość
                  </button>
                  <button
                    type="button"
                    disabled={detention.documentationDrafted}
                    onClick={() => {
                      const res = draftStationDocumentation(save);
                      onUpdateSave(res.nextState);
                      onToast('ok', res.message);
                    }}
                    className="rounded-xl bg-sky-600 px-3 py-2 font-bold text-white hover:bg-sky-500 disabled:opacity-50"
                  >
                    Sporządź dokumentację
                  </button>
                  <button
                    type="button"
                    disabled={detention.lawyerContacted}
                    onClick={() => {
                      const res = contactStationLawyer(save, 'public_duty');
                      onUpdateSave(res.nextState);
                      onToast('ok', res.message || 'Adwokat z urzędu wezwany.');
                    }}
                    className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
                  >
                    Adwokat z urzędu (0 zł)
                  </button>
                  <button
                    type="button"
                    disabled={detention.lawyerContacted}
                    onClick={() => {
                      const res = contactStationLawyer(save, 'private_counsel');
                      if (res.error) {
                        onToast('err', res.error);
                      } else {
                        onUpdateSave(res.nextState);
                        onToast('ok', res.message || 'Prywatny obrońca wezwany.');
                      }
                    }}
                    className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 font-bold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"
                  >
                    Prywatny adwokat (1 200 zł)
                  </button>
                </div>

                {/* Interrogation statement */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <label className="block font-bold text-slate-300">Protokół przesłuchania:</label>
                  <textarea
                    rows={2}
                    value={interrogationInput}
                    onChange={(e) => setInterrogationInput(e.target.value)}
                    placeholder="Złóż wyjaśnienia do protokołu..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const res = submitStationInterrogation(save, interrogationInput);
                      onUpdateSave(res.nextState);
                      onToast('ok', res.message);
                    }}
                    className="rounded-xl bg-slate-800 px-3 py-2 font-bold text-white hover:bg-slate-700"
                  >
                    Zapisz wyjaśnienia w protokole przesłuchania
                  </button>
                </div>

                {/* Release or Custody decision */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="font-bold text-slate-200">Decyzja końcowa dyżurnego / komendanta:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const res = resolveStationDetentionDecision(save, 'released_warning');
                        onUpdateSave(res.nextState);
                        onToast('ok', res.message);
                      }}
                      className="rounded-xl bg-emerald-600 px-3 py-2 font-bold text-white hover:bg-emerald-500"
                    >
                      Zwolnienie po czynnościach
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = resolveStationDetentionDecision(save, 'released_bail');
                        if (res.error) onToast('err', res.error);
                        else {
                          onUpdateSave(res.nextState);
                          onToast('ok', res.message);
                        }
                      }}
                      className="rounded-xl bg-sky-600 px-3 py-2 font-bold text-white hover:bg-sky-500"
                    >
                      Zwolnienie za poręczeniem (1 500 zł)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = resolveStationDetentionDecision(save, 'released_mandat');
                        onUpdateSave(res.nextState);
                        onToast('ok', res.message);
                      }}
                      className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 font-bold text-slate-200 hover:bg-slate-700"
                    >
                      Zakończ mandatem i zwolnij
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = resolveStationDetentionDecision(save, 'detained_custody');
                        onUpdateSave(res.nextState);
                        onToast('err', res.message);
                      }}
                      className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-2 font-bold text-rose-200 hover:bg-rose-500/25"
                    >
                      Dalsze zatrzymanie (PDOZ)
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ROOM 4: BIURA FUNKCJONARIUSZY (HISTORIA, MANDATY, KARIERA) */}
        {activeRoom === 'officers_office' && (
          <div className="space-y-4">
            {/* Police Career & Promotion Path to Commander */}
            <div className="rounded-xl border border-amber-500/35 bg-slate-900/90 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase text-amber-400">Kariera i Awanse w Policji</p>
                  <h4 className="text-sm font-bold text-white">
                    {career.enrolled
                      ? `${career.rankLabel} (${career.badgeNumber}) · ${career.xp} XP`
                      : 'Cywil — Możliwość wstąpienia do służby'}
                  </h4>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!career.enrolled && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = joinPoliceCareer(save);
                        if (res.error) onToast('err', res.error);
                        else {
                          onUpdateSave(res.nextState);
                          onToast('ok', res.message || 'Przyjęto do Policji.');
                        }
                      }}
                      className="rounded-xl bg-sky-600 px-3 py-2 font-bold text-white hover:bg-sky-500"
                    >
                      Wstąp do Policji
                    </button>
                  )}
                  {career.enrolled && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = performPoliceDutyShift(save);
                        if (res.error) onToast('err', res.error);
                        else {
                          onUpdateSave(res.nextState);
                          onToast('ok', res.message || 'Zakończono służbę.');
                        }
                      }}
                      className="rounded-xl bg-emerald-600 px-3 py-2 font-bold text-white hover:bg-emerald-500"
                    >
                      Odbyj służbę (+XP, +wypłata)
                    </button>
                  )}
                  {!career.isCommander && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = passCommandersExamPromotion(save);
                        if (res.error) onToast('err', res.error);
                        else {
                          onUpdateSave(res.nextState);
                          onToast('ok', res.message || 'Awans na Przełożonego!');
                        }
                      }}
                      className="rounded-xl bg-amber-500 px-3 py-2 font-extrabold text-slate-950 hover:bg-amber-400"
                    >
                      Egzamin Oficerski na Przełożonego (500 zł)
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                {POLICE_RANK_LADDER.filter((r) => r.id !== 'brak').map((r) => (
                  <span
                    key={r.id}
                    className={`rounded px-2 py-0.5 font-semibold ${
                      career.rankId === r.id
                        ? 'bg-amber-500 text-slate-950'
                        : career.xp >= r.requiredXp && career.enrolled
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {r.label} ({r.requiredXp} XP)
                  </span>
                ))}
              </div>
            </div>

            {/* Graphical Mandaty Karne Archive */}
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-sky-300">
                Wystawione Mandaty Karne ({ps.issuedMandaty.length})
              </h4>
              {ps.issuedMandaty.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-xs text-slate-400">
                  Brak wystawionych mandatów w rejestrze.
                </div>
              ) : (
                ps.issuedMandaty.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">
                        Mandat {m.series} {m.number} · {formatPLN(m.amountPln)} (+{m.penaltyPoints} pkt)
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {m.issuedDate} {m.issuedTime} · {m.offenseDescription}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewMandat(m)}
                      className="rounded-xl bg-sky-600 px-3 py-1.5 font-bold text-white hover:bg-sky-500"
                    >
                      Otwórz dokument
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Full Control History (Radar, AlcoSensor 1+2, WipeAlyser) */}
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
                Historia kontroli drogowych ({ps.controlHistory.length})
              </h4>
              {ps.controlHistory.slice(0, 10).map((ctrl) => (
                <div key={ctrl.id} className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{ctrl.reason}</span>
                    <span className="font-mono text-[11px] text-slate-400">{ctrl.date} {ctrl.timeLabel}</span>
                  </div>
                  <div className="text-[11px] text-slate-300">{ctrl.summaryText}</div>
                  {ctrl.breathTests.length > 0 && (
                    <div className="text-[11px] font-mono text-amber-300">
                      AlcoSensor: {ctrl.breathTests.map((b) => `#${b.measurementNumber}: ${b.formatted}‰ (${b.timeLabel})`).join(' | ')}
                    </div>
                  )}
                  {ctrl.drugTest && (
                    <div className="text-[11px] font-mono text-sky-300">
                      WipeAlyser: {ctrl.drugTest.overallOutcome}
                      {(() => {
                        const posCodes = Object.entries(ctrl.drugTest.results)
                          .filter(([, out]) => out === 'POS')
                          .map(([code]) => code);
                        return posCodes.length > 0 ? ` (${posCodes.join(', ')})` : '';
                      })()}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Station Intervention Logs */}
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
                Historia interwencji i dokumentacji ({ps.stationLogs.length})
              </h4>
              {ps.stationLogs.slice(0, 12).map((log) => (
                <div key={log.id} className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-100">{log.title}</span>
                    <span className="font-mono text-[10px] text-slate-400">{log.date} {log.timeLabel}</span>
                  </div>
                  <div className="text-[11px] text-slate-400">{log.details}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ROOM 5: GABINET PRZEŁOŻONEGO (COMMANDER PANEL) */}
        {activeRoom === 'commander_office' && (
          <div className="space-y-4">
            {!career.isCommander ? (
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 p-5 text-center space-y-3">
                <h4 className="text-sm font-black text-amber-300">
                  Komputer Przełożonego Komendy — Dostęp Zastrzeżony
                </h4>
                <p className="text-xs text-slate-300 max-w-lg mx-auto">
                  Aby odblokować zarządzanie jednostką, podległymi patrolami, zatwierdzanie raportów i rozpatrywanie skarg, uzyskaj stopień Komisarza lub zdaj Egzamin Oficerski w zakładce Biura Funkcjonariuszy.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveRoom('officers_office')}
                  className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
                >
                  Przejdź do Biura Funkcjonariuszy (Kariera / Egzamin)
                </button>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                {/* Unit Statistics */}
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  {[
                    ['Patrole akt.', cmd.officers.filter((o) => o.dutyStatus === 'na_patrolu' || o.dutyStatus === 'interwencja').length],
                    ['Kontrole', cmd.stats.stopsCount],
                    ['Mandaty', cmd.stats.ticketsIssued],
                    ['Zatrzymania', cmd.stats.arrestsCount],
                    ['Raporty OK', cmd.stats.reportsApproved],
                    ['Skargi zamk.', cmd.stats.complaintsResolved],
                  ].map(([lbl, val]) => (
                    <div key={String(lbl)} className="rounded-xl border border-slate-800 bg-slate-900 p-2.5 text-center">
                      <div className="text-[10px] uppercase text-slate-400">{lbl}</div>
                      <div className="text-base font-black text-amber-300 tabular-nums">{val}</div>
                    </div>
                  ))}
                </div>

                {/* Officer Roster & Live Patrols */}
                <div className="space-y-2">
                  <h4 className="font-black uppercase tracking-wider text-sky-300">
                    Lista funkcjonariuszy i aktywne patrole ({cmd.officers.length})
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {cmd.officers.map((off) => (
                      <div key={off.id} className="rounded-xl border border-slate-800 bg-slate-900/90 p-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-white">
                            {off.callsign} · {off.fullName}
                          </span>
                          <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                            {statusLabel[off.dutyStatus] || off.dutyStatus}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {off.rankLabel} ({off.badgeNumber}) · Sektor: {off.zoneLabel}
                        </div>
                        {off.activeIncidentLabel && (
                          <div className="text-[11px] text-amber-300">{off.activeIncidentLabel}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Dispatch Task Assignment */}
                <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-2.5">
                  <h4 className="font-black uppercase tracking-wider text-amber-300">
                    Przydziel zadanie patrolowi (na żywo na mapie)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={selectedOfficerId}
                      onChange={(e) => setSelectedOfficerId(e.target.value)}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white"
                    >
                      {cmd.officers.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.callsign} — {o.fullName}
                        </option>
                      ))}
                    </select>
                    <select
                      value={selectedZoneIdx}
                      onChange={(e) => setSelectedZoneIdx(Number(e.target.value))}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white"
                    >
                      {POLICE_PATROL_ZONES.map((z, idx) => (
                        <option key={z.label} value={idx}>
                          {z.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value as 'niski' | 'sredni' | 'wysoki')}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white"
                    >
                      <option value="niski">Priorytet: Niski</option>
                      <option value="sredni">Priorytet: Średni</option>
                      <option value="wysoki">Priorytet: Wysoki</option>
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={taskTitleInput}
                      onChange={(e) => setTaskTitleInput(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const zone = POLICE_PATROL_ZONES[selectedZoneIdx] || POLICE_PATROL_ZONES[0];
                        const res = assignOfficerDispatchTask(save, {
                          officerId: selectedOfficerId,
                          title: taskTitleInput,
                          zoneLabel: zone.label,
                          targetX: zone.x,
                          targetY: zone.y,
                          priority: taskPriority,
                        });
                        onUpdateSave(res.nextState);
                        onToast('ok', res.message);
                      }}
                      className="shrink-0 rounded-lg bg-amber-500 px-4 py-2 font-extrabold text-slate-950 hover:bg-amber-400"
                    >
                      Wyślij patrol
                    </button>
                  </div>
                </div>

                {/* Reports approval & Citizen complaints */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <h4 className="font-black uppercase tracking-wider text-slate-300">
                      Raporty do zatwierdzenia
                    </h4>
                    {cmd.reports.map((rep) => (
                      <div key={rep.id} className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">{rep.title}</span>
                          <span className="text-[10px] font-bold uppercase text-amber-300">{rep.status}</span>
                        </div>
                        <p className="text-[11px] text-slate-400">{rep.summary}</p>
                        {rep.status === 'oczekuje' && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const res = approvePoliceReport(save, rep.id, true);
                                onUpdateSave(res.nextState);
                                onToast('ok', res.message);
                              }}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1.5 font-bold text-white hover:bg-emerald-500"
                            >
                              Zatwierdź
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = approvePoliceReport(save, rep.id, false);
                                onUpdateSave(res.nextState);
                                onToast('ok', res.message);
                              }}
                              className="rounded-lg bg-rose-600/80 px-2.5 py-1.5 font-bold text-white hover:bg-rose-500"
                            >
                              Odrzuć
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-black uppercase tracking-wider text-slate-300">
                      Skargi na funkcjonariuszy
                    </h4>
                    <input
                      type="text"
                      value={complaintNote}
                      onChange={(e) => setComplaintNote(e.target.value)}
                      placeholder="Notatka rozstrzygnięcia..."
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                    {cmd.complaints.map((cmp) => (
                      <div key={cmp.id} className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">{cmp.officerName}</span>
                          <span className="text-[10px] font-bold uppercase text-sky-300">{cmp.status}</span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          Zgłaszający: {cmp.citizenName} — {cmp.reason}
                        </p>
                        {cmp.status === 'nowa' && (
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const res = resolvePoliceComplaint(save, cmp.id, 'upomnienie', complaintNote);
                                onUpdateSave(res.nextState);
                                onToast('ok', res.message);
                              }}
                              className="rounded-lg bg-amber-600 px-2.5 py-1 font-bold text-white"
                            >
                              Upomnienie
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = resolvePoliceComplaint(save, cmp.id, 'wyjasniona', complaintNote);
                                onUpdateSave(res.nextState);
                                onToast('ok', res.message);
                              }}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white"
                            >
                              Wyjaśniona
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = resolvePoliceComplaint(save, cmp.id, 'odrzucona', complaintNote);
                                onUpdateSave(res.nextState);
                                onToast('ok', res.message);
                              }}
                              className="rounded-lg bg-slate-700 px-2.5 py-1 font-bold text-slate-200"
                            >
                              Odrzuć
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Briefings */}
                <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-2">
                  <h4 className="font-black uppercase tracking-wider text-sky-300">Odprawa zmiany</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={briefingFocus}
                      onChange={(e) => setBriefingFocus(e.target.value)}
                      placeholder="Priorytet odprawy"
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={briefingNotes}
                      onChange={(e) => setBriefingNotes(e.target.value)}
                      placeholder="Wytyczne dla patroli"
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = holdPoliceBriefing(save, briefingFocus, briefingNotes);
                      onUpdateSave(res.nextState);
                      onToast('ok', res.message);
                    }}
                    className="rounded-lg bg-sky-600 px-4 py-2 font-bold text-white hover:bg-sky-500"
                  >
                    Ogłoś odprawę i wyślij patrole w miasto
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Reopen graphical Mandat Karny modal from Komenda archive */}
      {previewMandat && (
        <MandatDocumentModal
          mandat={previewMandat}
          onSaveToDocuments={(mId) => {
            const res = saveMandatToDocuments(save, mId);
            onUpdateSave(res.nextState);
            setPreviewMandat({ ...previewMandat, savedToDocuments: true });
            onToast('ok', 'Zapisano mandat w dokumentach postaci.');
          }}
          onClose={() => setPreviewMandat(null)}
        />
      )}
    </div>
  );
};
