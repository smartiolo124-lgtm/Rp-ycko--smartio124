import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  MessageSquareWarning,
  Send,
  Smartphone,
  Trash2,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { gameAudio } from '../game/audio';
import {
  resolveStolenVictimPhoneDisposal,
  sendUrgentMoneyRequestFromVictimPhone,
  URGENT_PHONE_PRETEXTS,
  UrgentPhonePretextOption,
} from '../game/carjackingSystem';
import { SaveGame, StolenVictimPhoneRecord, VictimRelativeContact } from '../game/types';

interface StolenVictimPhoneModalProps {
  save: SaveGame;
  initialPhoneId?: string | null;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onToast?: (type: 'ok' | 'err', text: string) => void;
}

const QUICK_AMOUNTS = [200, 500, 800, 1200, 2000];

export const StolenVictimPhoneModal: React.FC<StolenVictimPhoneModalProps> = ({
  save,
  initialPhoneId = null,
  onUpdateSave,
  onClose,
  onToast,
}) => {
  const activePhones = useMemo(
    () => (save.stolenVictimPhones || []).filter((p) => p.disposedStatus === 'active'),
    [save.stolenVictimPhones]
  );

  const [selectedPhoneId, setSelectedPhoneId] = useState<string>(
    initialPhoneId && activePhones.some((p) => p.id === initialPhoneId)
      ? initialPhoneId
      : activePhones[0]?.id || ''
  );

  useEffect(() => {
    if (initialPhoneId && activePhones.some((p) => p.id === initialPhoneId)) {
      setSelectedPhoneId(initialPhoneId);
    } else if (!activePhones.some((p) => p.id === selectedPhoneId)) {
      setSelectedPhoneId(activePhones[0]?.id || '');
    }
  }, [initialPhoneId, activePhones, selectedPhoneId]);

  const activePhone: StolenVictimPhoneRecord | null =
    activePhones.find((p) => p.id === selectedPhoneId) ?? activePhones[0] ?? null;

  const [selectedRelativeId, setSelectedRelativeId] = useState<string>(
    activePhone?.relatives[0]?.id || ''
  );

  useEffect(() => {
    if (!activePhone) return;
    if (!activePhone.relatives.some((r) => r.id === selectedRelativeId)) {
      const nextIdle = activePhone.relatives.find((r) => !r.contacted) ?? activePhone.relatives[0];
      setSelectedRelativeId(nextIdle?.id || '');
    }
  }, [activePhone, selectedRelativeId]);

  const selectedRelative: VictimRelativeContact | null =
    activePhone?.relatives.find((r) => r.id === selectedRelativeId) ??
    activePhone?.relatives[0] ??
    null;

  const [amountInput, setAmountInput] = useState<number>(500);
  const [amountDraft, setAmountDraft] = useState<string>('500');
  const [pretextId, setPretextId] = useState<UrgentPhonePretextOption['id']>('breakdown');
  const [messageDraft, setMessageDraft] = useState<string>('');
  const [isCustomEdited, setIsCustomEdited] = useState<boolean>(false);

  const currentPretext =
    URGENT_PHONE_PRETEXTS.find((p) => p.id === pretextId) ?? URGENT_PHONE_PRETEXTS[0];

  useEffect(() => {
    if (!activePhone || isCustomEdited) return;
    const victimFirstName = activePhone.victimName.split(/\s+/)[0] || activePhone.victimName;
    setMessageDraft(
      currentPretext.buildMessage({
        victimFirstName,
        vehicleLabel: activePhone.vehicleLabel,
        amount: amountInput,
      })
    );
  }, [activePhone, currentPretext, amountInput, isCustomEdited]);

  const handleSelectAmount = (val: number) => {
    const clean = Math.max(50, Math.min(4000, Math.round(val || 50)));
    setAmountInput(clean);
    setAmountDraft(String(clean));
    setIsCustomEdited(false);
  };

  const handleAmountDraftChange = (raw: string) => {
    setAmountDraft(raw);
    const parsed = Number(raw);
    if (raw.trim() !== '' && Number.isFinite(parsed) && parsed >= 50) {
      setAmountInput(Math.min(4000, Math.round(parsed)));
      setIsCustomEdited(false);
    }
  };

  const commitAmountDraft = (): number => {
    const parsed = Number(amountDraft);
    const clean = Math.max(50, Math.min(4000, Math.round(Number.isFinite(parsed) && parsed > 0 ? parsed : amountInput || 50)));
    setAmountInput(clean);
    setAmountDraft(String(clean));
    return clean;
  };

  const handleSelectPretext = (id: UrgentPhonePretextOption['id']) => {
    setPretextId(id);
    setIsCustomEdited(false);
  };

  const handleSendSms = () => {
    if (!activePhone || !selectedRelative) return;
    const finalAmount = commitAmountDraft();
    const res = sendUrgentMoneyRequestFromVictimPhone(save, {
      phoneId: activePhone.id,
      relativeId: selectedRelative.id,
      requestedAmount: finalAmount,
      pretextId,
      customMessage: messageDraft,
    });
    if (res.error) {
      onToast?.('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (res.accepted) {
      gameAudio.playCash?.();
      onToast?.('ok', res.message);
    } else {
      gameAudio.playClick?.();
      onToast?.(res.policeTraceTriggered ? 'err' : 'ok', res.message);
    }
  };

  const handleDispose = (action: 'sell' | 'discard') => {
    if (!activePhone) return;
    const res = resolveStolenVictimPhoneDisposal(save, activePhone.id, action);
    if (res.error) {
      onToast?.('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (action === 'sell') {
      gameAudio.playCash?.();
    } else {
      gameAudio.playClick?.();
    }
    onToast?.('ok', res.message);
    const remaining = (res.nextState.stolenVictimPhones || []).filter(
      (p) => p.disposedStatus === 'active'
    );
    if (remaining.length === 0) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-lg rounded-2xl border border-amber-500/45 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-gradient-to-r from-amber-950/60 via-slate-900 to-slate-950 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-white truncate">
                Telefon ofiary — wiadomości do bliskich
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {activePhone
                  ? `${activePhone.phoneModel} · Właściciel: ${activePhone.victimName}`
                  : 'Brak aktywnych aparatów'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Zamknij"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!activePhone ? (
          <div className="p-6 text-center space-y-3">
            <p className="text-sm font-bold text-slate-200">
              Nie masz przy sobie żadnego aktywnego telefonu ofiary.
            </p>
            <p className="text-xs text-slate-400">
              Możesz zabrać smartfon kierowcy podczas napadu na auto lub jazdy pod przymusem.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-800 hover:bg-slate-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              Zamknij
            </button>
          </div>
        ) : (
          <div className="p-3.5 space-y-3 overflow-y-auto">
            {/* Switch between multiple stolen victim phones */}
            {activePhones.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {activePhones.map((ph) => (
                  <button
                    key={ph.id}
                    type="button"
                    onClick={() => {
                      setSelectedPhoneId(ph.id);
                      setIsCustomEdited(false);
                    }}
                    className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                      ph.id === activePhone.id
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    📱 {ph.phoneModel} ({ph.victimName.split(' ')[0]})
                  </button>
                ))}
              </div>
            )}

            {/* Device & Trace Info Strip */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="text-slate-300">
                Auto ofiary:{' '}
                <strong className="text-white">{activePhone.vehicleLabel}</strong>{' '}
                <span className="font-mono text-[10px] rounded bg-white/90 text-slate-950 px-1 font-black">
                  {activePhone.plateNumber}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {activePhone.policeTraceTriggered && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/60 bg-rose-950/80 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                    <AlertTriangle className="w-3 h-3" />
                    Ślad SIM / Policji!
                  </span>
                )}
                <span className="font-mono font-bold text-emerald-400">
                  Skup GSM: ~{activePhone.phoneValuePln.toLocaleString('pl-PL')} zł
                </span>
              </div>
            </div>

            {/* Contacts / Relatives */}
            <div className="space-y-1.5">
              <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                1. Wybierz bliską osobę z książki kontaktów
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                {activePhone.relatives.map((rel) => {
                  const selected = selectedRelative?.id === rel.id;
                  return (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => setSelectedRelativeId(rel.id)}
                      className={`rounded-xl border p-2 text-left transition cursor-pointer ${
                        selected
                          ? 'border-sky-400 bg-sky-950/55 shadow'
                          : 'border-slate-800 bg-slate-900/70 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-black text-white truncate">
                          {rel.name}
                        </span>
                        {rel.status === 'accepted' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : rel.status === 'rejected' ? (
                          <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        ) : (
                          <UserCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {rel.relation} · {rel.phoneHint}
                      </div>
                      <div className="mt-1 text-[10px] font-bold">
                        {rel.status === 'accepted' ? (
                          <span className="text-emerald-400">
                            +{rel.receivedAmount?.toLocaleString('pl-PL')} zł BLIK
                          </span>
                        ) : rel.status === 'rejected' ? (
                          <span className="text-rose-400">Odmowa</span>
                        ) : (
                          <span className="text-amber-300">
                            Limit wsparcia: ~{rel.maxAmount.toLocaleString('pl-PL')} zł
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Conversation or Composer */}
            {selectedRelative && selectedRelative.contacted ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Historia SMS z: {selectedRelative.name}
                </div>
                <div className="ml-auto max-w-[88%] rounded-2xl rounded-tr-sm bg-sky-600 px-3 py-2 text-xs text-white shadow">
                  <div className="text-[9px] text-sky-100/80 mb-0.5 font-semibold">
                    Wysłano jako {activePhone.victimName} (prośba o{' '}
                    {selectedRelative.requestedAmount?.toLocaleString('pl-PL')} zł)
                  </div>
                  {selectedRelative.sentText}
                </div>
                <div
                  className={`mr-auto max-w-[88%] rounded-2xl rounded-tl-sm border px-3 py-2 text-xs shadow ${
                    selectedRelative.status === 'accepted'
                      ? 'border-emerald-500/50 bg-emerald-950/75 text-emerald-100'
                      : 'border-rose-500/50 bg-rose-950/75 text-rose-100'
                  }`}
                >
                  <div className="text-[9px] opacity-75 mb-0.5 font-semibold">
                    {selectedRelative.name}
                  </div>
                  {selectedRelative.replyText}
                </div>
              </div>
            ) : selectedRelative ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-2.5">
                <div className="space-y-1">
                  <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                    2. Kwota pilnego przelewu BLIK
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {QUICK_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => handleSelectAmount(amt)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                          amountInput === amt
                            ? 'border-emerald-400 bg-emerald-600 text-white'
                            : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {amt} zł
                      </button>
                    ))}
                    <div className="flex items-center gap-1 ml-auto">
                      <input
                        type="number"
                        min={50}
                        max={4000}
                        step={50}
                        value={amountDraft}
                        onChange={(e) => handleAmountDraftChange(e.target.value)}
                        onBlur={() => commitAmountDraft()}
                        className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-right font-mono text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
                      />
                      <span className="text-[11px] font-bold text-slate-400">zł</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                    3. Powód pilnej wiadomości
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {URGENT_PHONE_PRETEXTS.map((pr) => (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => handleSelectPretext(pr.id)}
                        className={`rounded-lg border px-2 py-1.5 text-left text-[11px] font-bold cursor-pointer truncate ${
                          pretextId === pr.id
                            ? 'border-amber-400 bg-amber-950/70 text-amber-100'
                            : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {pr.icon} {pr.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    <span>4. Treść SMS do: {selectedRelative.name}</span>
                    {isCustomEdited && (
                      <button
                        type="button"
                        onClick={() => setIsCustomEdited(false)}
                        className="text-sky-400 hover:underline normal-case font-semibold cursor-pointer"
                      >
                        Przywróć szablon
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    maxLength={260}
                    value={messageDraft}
                    onChange={(e) => {
                      setMessageDraft(e.target.value);
                      setIsCustomEdited(true);
                    }}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-100 leading-relaxed focus:outline-none focus:border-sky-400"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-[10px] text-amber-200/85 bg-amber-950/30 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                  <MessageSquareWarning className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>
                    Przelew trafi od razu na konto mBank. Zbyt wysokie lub kolejne żądania mogą wzbudzić podejrzenia i wywołać ślad policyjny.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleSendSms}
                  className="w-full min-h-[38px] rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs px-3 py-2 cursor-pointer shadow-lg inline-flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    Wyślij pilny SMS do {selectedRelative.name} (prośba o {amountInput.toLocaleString('pl-PL')} zł)
                  </span>
                </button>
              </div>
            ) : null}

            {/* Disposal / Fence Footer */}
            <div className="pt-1 border-t border-slate-800 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDispose('sell')}
                className="min-h-[34px] rounded-xl border border-emerald-500/60 bg-emerald-950/70 hover:bg-emerald-900 px-2.5 py-1.5 text-[11px] font-bold text-emerald-100 cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Banknote className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Sprzedaj paserowi (+{activePhone.phoneValuePln} zł)</span>
              </button>
              <button
                type="button"
                onClick={() => handleDispose('discard')}
                className="min-h-[34px] rounded-xl border border-rose-500/50 bg-rose-950/60 hover:bg-rose-900 px-2.5 py-1.5 text-[11px] font-bold text-rose-200 cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>Wyrzuć telefon (zniszcz dowód)</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
