import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardPaste,
  FileSignature,
  FileText,
  Landmark,
  ShieldCheck,
  X,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import type { EmployerWorkScheduleRules } from '../game/olxWorkShift';

export interface SignedEmploymentTermsPayload {
  shiftMode: 'single' | 'two_shift' | 'three_shift' | 'fixed';
  shiftModeLabel: string;
  workStartHour: number;
  workEndHour: number;
  dailyHours: number;
  noticePeriodLabel: string;
  bankAccountIban: string;
  signerName: string;
}

export interface SignedVehicleTermsPayload {
  bankAccountIban?: string;
  signerName: string;
}

export type LegalDocumentModalProps =
  | {
      kind: 'employment_etat';
      documentNumber?: string;
      dateISO: string;
      playerName: string;
      playerPesel: string;
      playerIban: string;
      employerName: string;
      jobTitle: string;
      monthlyGrossPln: number;
      monthlyNetPln: number;
      workDaysLabel: string;
      rules: EmployerWorkScheduleRules;
      onConfirm: (payload: SignedEmploymentTermsPayload) => void;
      onCancel: () => void;
    }
  | {
      kind: 'vehicle_private_sale';
      documentNumber?: string;
      dateISO: string;
      playerName: string;
      playerPesel: string;
      playerIban: string;
      sellerName: string;
      sellerCity: string;
      vehicleLabel: string;
      vehicleYear: number;
      vehicleMileageKm: number;
      vehicleEngineLabel?: string;
      vehicleVin: string;
      pricePln: number;
      paymentMethodLabel: string;
      onConfirm: (payload: SignedVehicleTermsPayload) => void;
      onCancel: () => void;
    }
  | {
      kind: 'vehicle_installment' | 'vehicle_leasing';
      documentNumber?: string;
      dateISO: string;
      playerName: string;
      playerPesel: string;
      playerIban: string;
      dealerOrBankName: string;
      vehicleLabel: string;
      vehicleYear: number;
      vehicleVin: string;
      totalPricePln: number;
      downPaymentPln: number;
      financedAmountPln: number;
      months: number;
      monthlyInstallmentPln: number;
      aprPct?: number;
      buyoutPln?: number;
      onConfirm: (payload: SignedVehicleTermsPayload) => void;
      onCancel: () => void;
    };

function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, '0');
}

function normalizeIban(raw: string): string {
  return raw.replace(/\s+/g, '').toUpperCase();
}

export const LegalDocumentModal: React.FC<LegalDocumentModalProps> = (props) => {
  const [accepted, setAccepted] = useState(false);
  const [signerName, setSignerName] = useState(props.playerName);
  const [ibanInput, setIbanInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Employment-specific state
  const [shiftModeId, setShiftModeId] = useState<'single' | 'two_shift' | 'three_shift' | 'fixed'>(
    props.kind === 'employment_etat' ? props.rules.allowedShiftModes[0].id : 'single'
  );
  const [startHour, setStartHour] = useState(
    props.kind === 'employment_etat' ? props.rules.defaultStartHour : 8
  );
  const [endHour, setEndHour] = useState(
    props.kind === 'employment_etat' ? props.rules.defaultEndHour : 16
  );
  const [noticePeriodLabel, setNoticePeriodLabel] = useState(
    props.kind === 'employment_etat' ? props.rules.noticePeriodOptions[1] : ''
  );

  const docNo = useMemo(() => {
    if (props.documentNumber) return props.documentNumber;
    const prefix =
      props.kind === 'employment_etat'
        ? 'UOP'
        : props.kind === 'vehicle_private_sale'
          ? 'UKS'
          : props.kind === 'vehicle_leasing'
            ? 'UL'
            : 'UKR';
    const stamp = props.dateISO.replace(/-/g, '').slice(2);
    const tail = Math.abs(
      props.playerPesel.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)
    )
      .toString()
      .slice(-4)
      .padStart(4, '0');
    return `${prefix}/${stamp}/${tail}`;
  }, [props.documentNumber, props.kind, props.dateISO, props.playerPesel]);

  const dailyHours = Math.max(0, endHour - startHour);
  const minHoursOk =
    props.kind !== 'employment_etat' ||
    (startHour >= props.rules.minStartHour &&
      endHour <= props.rules.maxEndHour &&
      dailyHours >= props.rules.minDailyHours &&
      dailyHours <= props.rules.maxDailyHours);

  const handlePasteOwnIban = () => {
    setIbanInput(props.playerIban);
    setFormError(null);
  };

  const handlePasteFromClipboard = async () => {
    try {
      const txt = await navigator.clipboard.readText();
      if (txt && txt.trim()) {
        setIbanInput(txt.trim());
        setFormError(null);
        return;
      }
    } catch {
      // Fallback to player's known IBAN inside the iframe
    }
    setIbanInput(props.playerIban);
    setFormError(null);
  };

  const handleSign = () => {
    const cleanSigner = signerName.trim();
    if (cleanSigner.length < 3) {
      setFormError('Wpisz swoje imię i nazwisko, aby podpisać dokument.');
      return;
    }
    if (!accepted) {
      setFormError('Zaznacz potwierdzenie warunków umowy przed podpisaniem.');
      return;
    }

    if (props.kind === 'employment_etat') {
      if (!minHoursOk) {
        setFormError(
          `Wybierz godziny w oknie pracodawcy (${props.rules.employerWindowLabel}) — minimum ${props.rules.minDailyHours} godz. dziennie (maks. ${props.rules.maxDailyHours} godz.).`
        );
        return;
      }
      const cleanIban = normalizeIban(ibanInput);
      if (cleanIban.length < 16) {
        setFormError('Wpisz lub wklej prawidłowy numer konta bankowego (NRB/IBAN), na który trafi wynagrodzenie.');
        return;
      }
      const shiftMeta =
        props.rules.allowedShiftModes.find((m) => m.id === shiftModeId) ??
        props.rules.allowedShiftModes[0];

      props.onConfirm({
        shiftMode: shiftMeta.id,
        shiftModeLabel: shiftMeta.label,
        workStartHour: startHour,
        workEndHour: endHour,
        dailyHours,
        noticePeriodLabel,
        bankAccountIban: ibanInput.trim(),
        signerName: cleanSigner,
      });
      return;
    }

    if (props.kind === 'vehicle_installment' || props.kind === 'vehicle_leasing') {
      const cleanIban = normalizeIban(ibanInput);
      if (cleanIban.length < 16) {
        setFormError('Wpisz lub wklej numer konta bankowego (NRB/IBAN) do obsługi rat / leasingu.');
        return;
      }
      props.onConfirm({
        bankAccountIban: ibanInput.trim(),
        signerName: cleanSigner,
      });
      return;
    }

    props.onConfirm({
      signerName: cleanSigner,
    });
  };

  const titleLabel =
    props.kind === 'employment_etat'
      ? 'UMOWA O PRACĘ — POTWIERDZENIE WARUNKÓW'
      : props.kind === 'vehicle_private_sale'
        ? 'UMOWA KUPNA-SPRZEDAŻY POJAZDU'
        : props.kind === 'vehicle_leasing'
          ? 'UMOWA LEASINGU OPERACYJNEGO POJAZDU'
          : 'UMOWA SPRZEDAŻY RATALNEJ I KREDYTU SAMOCHODOWEGO';

  const startHourOptions = useMemo(() => {
    if (props.kind !== 'employment_etat') return [];
    const list: number[] = [];
    for (let h = props.rules.minStartHour; h <= props.rules.maxEndHour - props.rules.minDailyHours; h++) {
      list.push(h);
    }
    return list;
  }, [props]);

  const endHourOptions = useMemo(() => {
    if (props.kind !== 'employment_etat') return [];
    const list: number[] = [];
    const minEnd = Math.min(props.rules.maxEndHour, startHour + props.rules.minDailyHours);
    const maxEnd = Math.min(props.rules.maxEndHour, startHour + props.rules.maxDailyHours);
    for (let h = minEnd; h <= maxEnd; h++) {
      list.push(h);
    }
    return list;
  }, [props, startHour]);

  return (
    <div
      className="fixed inset-0 z-[210] bg-slate-950/80 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={titleLabel}
    >
      <div className="w-full max-w-2xl max-h-[94vh] flex flex-col rounded-2xl border border-slate-300 dark:border-slate-700 bg-[#fdfcf8] dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden">
        {/* Official document header */}
        <div className="shrink-0 flex items-start justify-between gap-3 border-b border-slate-300 dark:border-slate-800 bg-slate-900 text-white px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-amber-300">
              <FileText className="w-3.5 h-3.5" />
              <span>Dokument nr {docNo} · Data: {props.dateISO}</span>
            </div>
            <h3 className="font-display font-extrabold text-sm sm:text-base leading-snug mt-0.5">
              {titleLabel}
            </h3>
          </div>
          <button
            type="button"
            onClick={props.onCancel}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
            aria-label="Zamknij dokument"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Document body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs leading-relaxed">
          {/* Parties box */}
          <div className="grid sm:grid-cols-2 gap-2.5 rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400">
                {props.kind === 'employment_etat'
                  ? 'Pracodawca'
                  : props.kind === 'vehicle_private_sale'
                    ? 'Sprzedający (osoba prywatna)'
                    : 'Finansujący / Salon'}
              </p>
              <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                {props.kind === 'employment_etat'
                  ? props.employerName
                  : props.kind === 'vehicle_private_sale'
                    ? `${props.sellerName} (${props.sellerCity})`
                    : props.dealerOrBankName}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400">
                {props.kind === 'employment_etat' ? 'Pracownik' : 'Kupujący / Klient'}
              </p>
              <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                {props.playerName}
              </p>
              <p className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400">
                PESEL: {props.playerPesel}
              </p>
            </div>
          </div>

          {/* EMPLOYMENT CONTRACT BODY */}
          {props.kind === 'employment_etat' && (
            <>
              <div className="rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                <p className="font-bold text-slate-900 dark:text-white">
                  §1. Stanowisko i wynagrodzenie
                </p>
                <p className="text-slate-700 dark:text-slate-300">
                  Pracodawca zatrudnia Pracownika na stanowisku <strong>{props.jobTitle}</strong> w ramach umowy o pracę (etat) za wynagrodzeniem{' '}
                  <strong className="font-mono">{formatPLN(props.monthlyGrossPln)} brutto</strong> (ok.{' '}
                  <strong className="font-mono text-emerald-700 dark:text-emerald-400">
                    {formatPLN(props.monthlyNetPln)} netto / mies.
                  </strong>
                  ). Dni pracy: <strong>{props.workDaysLabel}</strong>.
                </p>
              </div>

              {/* Shift mode & employer minimum hours */}
              <div className="rounded-xl border border-sky-300 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/30 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-sky-950 dark:text-sky-200">
                    §2. System zmianowy i godziny pracy
                  </p>
                  <span className="text-[10px] font-mono font-bold text-sky-800 dark:text-sky-300">
                    Minimum pracodawcy: {props.rules.minDailyHours}h · okno {props.rules.employerWindowLabel}
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-1.5">
                  {props.rules.allowedShiftModes.map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setShiftModeId(mode.id)}
                      className={`text-left rounded-lg border px-2.5 py-2 cursor-pointer transition-colors ${
                        shiftModeId === mode.id
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="block font-bold text-[11px]">{mode.label}</span>
                      <span
                        className={`block text-[9.5px] mt-0.5 ${
                          shiftModeId === mode.id ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {mode.description}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-1">
                    <span className="block text-[10px] font-bold text-slate-600 dark:text-slate-300">
                      Od godziny
                    </span>
                    <select
                      value={startHour}
                      onChange={(e) => {
                        const nextStart = Number(e.target.value);
                        setStartHour(nextStart);
                        if (endHour - nextStart < props.rules.minDailyHours) {
                          setEndHour(
                            Math.min(props.rules.maxEndHour, nextStart + props.rules.minDailyHours)
                          );
                        } else if (endHour - nextStart > props.rules.maxDailyHours) {
                          setEndHour(nextStart + props.rules.maxDailyHours);
                        }
                      }}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 font-mono text-xs"
                    >
                      {startHourOptions.map((h) => (
                        <option key={h} value={h}>
                          {pad2(h)}:00
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[10px] font-bold text-slate-600 dark:text-slate-300">
                      Do godziny
                    </span>
                    <select
                      value={endHour}
                      onChange={(e) => setEndHour(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 font-mono text-xs"
                    >
                      {endHourOptions.map((h) => (
                        <option key={h} value={h}>
                          {pad2(h)}:00
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="space-y-1">
                    <span className="block text-[10px] font-bold text-slate-600 dark:text-slate-300">
                      Wymiar dzienny
                    </span>
                    <div
                      className={`rounded-lg border px-2 py-1.5 font-mono text-xs font-bold text-center ${
                        minHoursOk
                          ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                          : 'border-rose-400 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {dailyHours} godz.
                    </div>
                  </div>
                </div>
              </div>

              {/* Notice period */}
              <div className="rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                <p className="font-bold text-slate-900 dark:text-white">
                  §3. Okres wypowiedzenia (Kodeks pracy)
                </p>
                <select
                  value={noticePeriodLabel}
                  onChange={(e) => setNoticePeriodLabel(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs font-semibold"
                >
                  {props.rules.noticePeriodOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {/* PRIVATE VEHICLE SALE CONTRACT BODY */}
          {props.kind === 'vehicle_private_sale' && (
            <div className="rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
              <p className="font-bold text-slate-900 dark:text-white">
                §1. Przedmiot umowy
              </p>
              <div className="grid sm:grid-cols-2 gap-1.5 text-[11px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5">
                <div>Pojazd: <strong>{props.vehicleLabel}</strong></div>
                <div>Rok produkcji: <strong className="font-mono">{props.vehicleYear}</strong></div>
                <div>Przebieg: <strong className="font-mono">{props.vehicleMileageKm.toLocaleString('pl-PL')} km</strong></div>
                <div>Nr VIN: <strong className="font-mono">{props.vehicleVin}</strong></div>
                {props.vehicleEngineLabel && (
                  <div className="sm:col-span-2">Silnik / wersja: <strong>{props.vehicleEngineLabel}</strong></div>
                )}
              </div>
              <p className="font-bold text-slate-900 dark:text-white pt-1">
                §2. Cena i płatność
              </p>
              <p className="text-slate-700 dark:text-slate-300">
                Ustalona cena sprzedaży pojazdu wynosi{' '}
                <strong className="font-mono text-emerald-700 dark:text-emerald-400">
                  {formatPLN(props.pricePln)}
                </strong>
                . Forma rozliczenia: <strong>{props.paymentMethodLabel}</strong>.
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                §3. Sprzedający oświadcza, że pojazd stanowi jego wyłączną własność, jest wolny od wad prawnych i praw osób trzecich, a wskazany przebieg jest zgodny ze stanem faktycznym. §4. Kupujący potwierdza zapoznanie się ze stanem technicznym pojazdu i odbiór kompletu dokumentów (dowód rejestracyjny, polisa OC, kluczyki).
              </p>
            </div>
          )}

          {/* VEHICLE INSTALLMENT / LEASING CONTRACT BODY */}
          {(props.kind === 'vehicle_installment' || props.kind === 'vehicle_leasing') && (
            <div className="rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
              <p className="font-bold text-slate-900 dark:text-white">
                §1. Przedmiot finansowania i harmonogram płatności
              </p>
              <div className="grid sm:grid-cols-2 gap-1.5 text-[11px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5">
                <div>Pojazd: <strong>{props.vehicleLabel} ({props.vehicleYear})</strong></div>
                <div>Nr VIN: <strong className="font-mono">{props.vehicleVin}</strong></div>
                <div>Wartość całkowita: <strong className="font-mono">{formatPLN(props.totalPricePln)}</strong></div>
                <div>
                  {props.kind === 'vehicle_leasing' ? 'Opłata wstępna:' : 'Wkład własny:'}{' '}
                  <strong className="font-mono">{formatPLN(props.downPaymentPln)}</strong>
                </div>
                <div>Kwota finansowana: <strong className="font-mono">{formatPLN(props.financedAmountPln)}</strong></div>
                <div>Okres spłaty: <strong className="font-mono">{props.months} mies.</strong></div>
                <div className="sm:col-span-2 text-emerald-700 dark:text-emerald-400">
                  Miesięczna rata:{' '}
                  <strong className="font-mono text-sm">
                    {formatPLN(props.monthlyInstallmentPln)} / mies.
                  </strong>
                  {props.aprPct !== undefined ? ` (RRSO ~${props.aprPct.toFixed(1)}%)` : ''}
                  {props.buyoutPln !== undefined ? ` · Wykup końcowy: ${formatPLN(props.buyoutPln)}` : ''}
                </div>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                §2. Klient zobowiązuje się do terminowego regulowania rat miesięcznych na rachunek finansującego zgodnie z harmonogramem spłaty. Brak spłaty może skutkować naliczeniem odsetek karnych lub wypowiedzeniem umowy. §3. Klient potwierdza odbiór egzemplarza umowy, harmonogramu oraz formularza informacyjnego.
              </p>
            </div>
          )}

          {/* Bank account input (employment + vehicle installment/leasing) */}
          {(props.kind === 'employment_etat' ||
            props.kind === 'vehicle_installment' ||
            props.kind === 'vehicle_leasing') && (
            <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-bold text-emerald-950 dark:text-emerald-200 inline-flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {props.kind === 'employment_etat'
                      ? '§4. Numer konta bankowego do wypłaty wynagrodzenia'
                      : '§4. Numer konta bankowego (NRB / IBAN) do obsługi rat'}
                  </span>
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handlePasteOwnIban}
                    className="rounded-md border border-emerald-500/60 bg-white dark:bg-slate-900 hover:bg-emerald-100 dark:hover:bg-emerald-900 px-2 py-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 cursor-pointer"
                  >
                    Użyj mojego konta
                  </button>
                  <button
                    type="button"
                    onClick={handlePasteFromClipboard}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <ClipboardPaste className="w-3 h-3" />
                    Wklej
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={ibanInput}
                onChange={(e) => {
                  setIbanInput(e.target.value);
                  setFormError(null);
                }}
                placeholder={`Wpisz lub wklej np. ${props.playerIban}`}
                className="w-full rounded-lg border border-emerald-400 dark:border-emerald-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs text-slate-900 dark:text-white"
              />
              <p className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">
                Twój aktywny rachunek w mBank: <strong>{props.playerIban}</strong>
              </p>
            </div>
          )}

          {/* Confirmation & signature */}
          <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 space-y-2.5">
            <label className="flex items-start gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => {
                  setAccepted(e.target.checked);
                  setFormError(null);
                }}
                className="mt-0.5 accent-emerald-600 w-4 h-4 shrink-0"
              />
              <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                {props.kind === 'employment_etat'
                  ? 'Potwierdzam warunki umowy o pracę, system zmianowy, minimalne godziny pracy, okres wypowiedzenia oraz podany numer rachunku bankowego.'
                  : props.kind === 'vehicle_private_sale'
                    ? 'Potwierdzam zapoznanie się ze stanem pojazdu i warunkami umowy kupna-sprzedaży oraz wyrażam zgodę na finalizację zakupu.'
                    : 'Potwierdzam warunki umowy finansowania, harmonogram rat miesięcznych i zobowiązuję się do terminowej spłaty.'}
              </span>
            </label>

            <div className="grid sm:grid-cols-2 gap-2.5 pt-1">
              <label className="space-y-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Czytelny podpis (Imię i nazwisko)
                </span>
                <input
                  type="text"
                  value={signerName}
                  onChange={(e) => {
                    setSignerName(e.target.value);
                    setFormError(null);
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 font-serif italic text-sm text-slate-900 dark:text-white"
                />
              </label>
              <div className="flex items-end">
                <div className="w-full rounded-lg border border-dashed border-slate-400 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-[10px] text-slate-600 dark:text-slate-400 inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Podpis elektroniczny · {props.dateISO}
                  </span>
                </div>
              </div>
            </div>

            {formError && (
              <div className="rounded-lg border border-rose-400 bg-rose-50 dark:bg-rose-950/60 px-3 py-2 text-[11px] font-semibold text-rose-700 dark:text-rose-200">
                {formError}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex flex-wrap items-center justify-end gap-2 border-t border-slate-300 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 px-4 py-3">
          <button
            type="button"
            onClick={props.onCancel}
            className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            Anuluj
          </button>
          <button
            type="button"
            onClick={handleSign}
            className="min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white inline-flex items-center gap-1.5 shadow cursor-pointer"
          >
            <FileSignature className="w-4 h-4" />
            <span>
              {props.kind === 'employment_etat'
                ? 'Podpisz umowę i rozpocznij pracę'
                : props.kind === 'vehicle_private_sale'
                  ? 'Podpisz umowę i kup pojazd'
                  : props.kind === 'vehicle_leasing'
                    ? 'Podpisz leasing i odbierz pojazd'
                    : 'Podpisz umowę ratalną i odbierz pojazd'}
            </span>
            <CheckCircle2 className="w-3.5 h-3.5 opacity-90" />
          </button>
        </div>
      </div>
    </div>
  );
};
