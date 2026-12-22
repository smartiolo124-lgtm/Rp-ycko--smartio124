import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Car,
  Check,
  Delete,
  KeyRound,
  MessageCircle,
  Phone,
  PhoneCall,
  PhoneOff,
  X,
} from 'lucide-react';
import { formatPLN, formatShortDatePL } from '../../game/catalog';
import { reportRobberyToPolice } from '../../game/nightMuggingAndSafes';
import { SHOWROOM_MODELS } from '../../game/cars';
import { MOTO_CATALOG } from '../../game/motoCatalog';
import { PHONES_CATALOG } from '../../game/phones';
import { getParentsAvailableVehicles } from '../../game/familySystem';
import {
  acceptSchoolFriendCarCrewOffer,
  borrowFamilyCar,
  deliverParentMotoGift,
  deliverParentPhoneGift,
  deliverParentShowroomCar,
  deliverParentUsedCar,
  getLegalState,
  getSchoolFriendCarCrewState,
  grantParentLicensePermission,
  grantParentSupportGift,
  requestFamilyLoan,
  resolvePoliceArrest,
  returnFamilyCarEarly,
  SCHOOL_FRIEND_CONTACT_ID,
  SCHOOL_FRIEND_CONTACT_NAME,
  SCHOOL_FRIEND_PHONE_NUMBER,
  sendSupportMoneyToParents,
  toggleSchoolFriendCarCrewActive,
  updateOlxListingPrice,
} from '../../game/engine';
import {
  evaluatePresetPhoneMessage,
  getUsedCarChoices,
  OTHER_CONTACT_PRESETS,
  PARENT_MESSAGE_PRESETS,
  PARENT_PRESET_CATEGORIES,
  ParentPresetCategoryId,
  PresetMessageDef,
} from '../../game/phonePresets';
import {
  DATING_DATE_SPECS,
  getDatingProfileById,
  getPersonalitySpec,
  getRelationshipStageLabel,
  proposeDateFromComms,
  respondToDateInvite,
  sendDatingMessage,
} from '../../game/datingPortal';
import { AiContactThread, ChatMessage, ParentMoneyOffer, PhoneCallRecord, SaveGame } from '../../game/types';

export interface ActiveContactTarget {
  id: string;
  contactName: string;
  phoneNumber: string;
  role:
    | 'parent'
    | 'olx_seller'
    | 'dealer'
    | 'bank_advisor'
    | 'emergency_112'
    | 'random_number'
    | 'school_friend'
    | 'rental_agency'
    | 'dating_contact';
  listingId?: string;
  rentalContractId?: string;
  datingProfileId?: string;
}

interface PhoneCommsAppProps {
  mode: 'phone' | 'messages';
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  initialTarget?: ActiveContactTarget | null;
  onClearInitialTarget?: () => void;
}

const STATIC_CONTACTS: ActiveContactTarget[] = [
  { id: 'parent_mama', contactName: 'Mama', phoneNumber: '+48 601 234 510', role: 'parent' },
  { id: 'parent_tata', contactName: 'Tata', phoneNumber: '+48 602 891 440', role: 'parent' },
  { id: 'bank_advisor', contactName: 'Doradca mBank', phoneNumber: '+48 22 500 90 10', role: 'bank_advisor' },
  { id: 'dealer_salon', contactName: 'Salon Aut Premium (Doradca)', phoneNumber: '+48 22 888 41 00', role: 'dealer' },
  { id: 'emergency_112', contactName: 'Numer Alarmowy 112', phoneNumber: '112', role: 'emergency_112' },
];

const QUICK_AMOUNTS = [100, 250, 500, 1000, 2500, 5000, 15000];

const SORTED_SHOWROOM_MODELS = [...SHOWROOM_MODELS].sort((a, b) => a.basePrice - b.basePrice);
const SORTED_PHONES_CATALOG = [...PHONES_CATALOG].sort((a, b) => a.price - b.price);
const SORTED_MOTO_CATALOG = [...MOTO_CATALOG].sort(
  (a, b) => (a.promoPrice ?? a.basePrice) - (b.promoPrice ?? b.basePrice)
);

function getOfferHeadline(offer: ParentMoneyOffer): string {
  switch (offer.type) {
    case 'gift':
      return `Wsparcie bez oddawania: +${formatPLN(offer.amount)}`;
    case 'loan':
      return `Pożyczka rodzinna (${offer.dueDays || 30} dni): +${formatPLN(offer.amount)}`;
    case 'family_car_loan':
      return `Auto rodzinne (${offer.dueDays || 2} dni): ${offer.carLabel || 'Samochód rodzinny'}`;
    case 'help_parents':
      return `Przelew wsparcia dla rodziców: -${formatPLN(offer.amount)}`;
    case 'car_showroom':
      return `Nowe auto z salonu: ${offer.carLabel || 'Pojazd'}`;
    case 'car_used':
      return `Auto używane od rodziców: ${offer.carLabel || 'Pojazd'}`;
    case 'phone_gift':
      return `Nowy smartfon od rodziców: ${offer.phoneLabel || 'Telefon'}`;
    case 'moto_gift':
      return `Skuter / motocykl od rodziców: ${offer.motoLabel || 'Jednoślad'}`;
    case 'license_permission':
      return offer.amount > 0
        ? `Zgoda na kat. ${offer.licenseCategory || 'AM'} + ${formatPLN(offer.amount)}`
        : `Zgoda rodziców na prawo jazdy kat. ${offer.licenseCategory || 'AM'}`;
    default:
      return `Propozycja: ${formatPLN(offer.amount)}`;
  }
}

function getOfferAcceptLabel(offer: ParentMoneyOffer): string {
  switch (offer.type) {
    case 'family_car_loan':
      return 'Odbierz kluczyki';
    case 'help_parents':
      return 'Wyślij wsparcie';
    case 'car_showroom':
      return 'Odbierz z salonu';
    case 'car_used':
      return 'Odbierz auto';
    case 'phone_gift':
      return 'Odbierz telefon';
    case 'moto_gift':
      return 'Odbierz pojazd';
    case 'license_permission':
      return offer.amount > 0 ? 'Przyjmij zgodę i środki' : 'Zapisz zgodę';
    default:
      return 'Przyjmij';
  }
}

export const PhoneCommsApp: React.FC<PhoneCommsAppProps> = ({
  mode,
  save,
  onUpdateSave,
  initialTarget,
  onClearInitialTarget,
}) => {
  const [phoneTab, setPhoneTab] = useState<'contacts' | 'keypad' | 'recent'>('contacts');
  const [dialValue, setDialValue] = useState('');
  const [activeTarget, setActiveTarget] = useState<ActiveContactTarget | null>(initialTarget ?? null);
  const [inCallMode, setInCallMode] = useState(mode === 'phone' && Boolean(initialTarget));
  const [parentCategory, setParentCategory] = useState<ParentPresetCategoryId>('all');
  const [selectedAmountInput, setSelectedAmountInput] = useState<string>('500');
  const [selectedShowroomId, setSelectedShowroomId] = useState<string>(SORTED_SHOWROOM_MODELS[0]?.id || 'renault_clio');
  const [selectedPhoneId, setSelectedPhoneId] = useState<string>(SORTED_PHONES_CATALOG[0]?.id || 'redmi_a3');
  const [selectedMotoId, setSelectedMotoId] = useState<string>(SORTED_MOTO_CATALOG[0]?.id || '');
  const [selectedUsedCarKey, setSelectedUsedCarKey] = useState<string>('');
  const [selectedParentVehicleId, setSelectedParentVehicleId] = useState<string>('');
  const [loanCarDays, setLoanCarDays] = useState<number>(2);
  const [keyHandoffNotice, setKeyHandoffNotice] = useState<{
    carLabel: string;
    plateNumber: string;
    keyId: string;
    lender: string;
    dueDate: string;
  } | null>(null);
  const [statusNotice, setStatusNotice] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [show112SurrenderConfirm, setShow112SurrenderConfirm] = useState(false);
  const [datingSmsText, setDatingSmsText] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const legal = getLegalState(save);
  const isWantedByPolice = legal.status === 'POSZUKIWANY';
  const usedCarChoices = useMemo(() => getUsedCarChoices(save), [save]);
  const parentsVehiclesList = useMemo(
    () => getParentsAvailableVehicles(save).filter((v) => v.hasCar && v.vehicleStatus !== 'skradziony'),
    [save]
  );

  useEffect(() => {
    if (!selectedUsedCarKey || !usedCarChoices.some((u) => u.key === selectedUsedCarKey)) {
      if (usedCarChoices.length > 0) {
        setSelectedUsedCarKey(usedCarChoices[0].key);
      }
    }
  }, [usedCarChoices, selectedUsedCarKey]);

  useEffect(() => {
    if (
      !selectedParentVehicleId ||
      !parentsVehiclesList.some((v) => (v.vehicleId || `parents_veh_${v.id}`) === selectedParentVehicleId)
    ) {
      if (parentsVehiclesList.length > 0) {
        setSelectedParentVehicleId(parentsVehiclesList[0].vehicleId || `parents_veh_${parentsVehiclesList[0].id}`);
      } else {
        setSelectedParentVehicleId('');
      }
    }
  }, [parentsVehiclesList, selectedParentVehicleId]);

  useEffect(() => {
    if (initialTarget) {
      setActiveTarget(initialTarget);
      setInCallMode(mode === 'phone' || initialTarget.role === 'emergency_112');
      setStatusNotice(null);
      setShow112SurrenderConfirm(false);
      onClearInitialTarget?.();
    }
  }, [initialTarget, mode, onClearInitialTarget]);

  const currentThread: AiContactThread | null =
    activeTarget && activeTarget.role !== 'parent' ? save.aiThreads?.[activeTarget.id] ?? null : null;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [save.chatHistory.length, currentThread?.messages.length]);

  const olxContacts: ActiveContactTarget[] = (save.olxListings || [])
    .filter((l) => !l.isPlayerListing)
    .slice(0, 6)
    .map((l) => ({
      id: `olx_${l.id}`,
      contactName: `${l.sellerName} (${l.config.brand} ${l.config.modelName})`,
      phoneNumber: l.sellerPhone,
      role: 'olx_seller',
      listingId: l.id,
    }));

  const datingContacts: Array<ActiveContactTarget & { stageLabel: string }> = useMemo(() => {
    const dp = save.datingPortal;
    if (!dp || !Array.isArray(dp.matches)) return [];
    return dp.matches
      .filter((m) => m.phoneNumberExchanged && !m.blocked && m.stage !== 'broken_up')
      .map((m) => {
        const prof = getDatingProfileById(m.profileId, dp.extraSeed);
        return {
          id: `dating_${m.profileId}`,
          contactName: prof ? `${prof.name} (${prof.city})` : m.profileId,
          phoneNumber: m.phoneNumber || prof?.phoneNumber || '+48 500 123 456',
          role: 'dating_contact' as const,
          datingProfileId: m.profileId,
          stageLabel: getRelationshipStageLabel(m.stage),
        };
      });
  }, [save.datingPortal]);

  const parsedAmount = useMemo(() => {
    const num = Number(selectedAmountInput.replace(',', '.').replace(/\s+/g, ''));
    if (!Number.isFinite(num)) return 500;
    return Math.max(20, Math.min(5_000_000, Math.round(num)));
  }, [selectedAmountInput]);

  const activeShowroomModel = useMemo(
    () => SORTED_SHOWROOM_MODELS.find((m) => m.id === selectedShowroomId) ?? SORTED_SHOWROOM_MODELS[0],
    [selectedShowroomId]
  );

  const activeUsedCar = useMemo(
    () => usedCarChoices.find((u) => u.key === selectedUsedCarKey) ?? usedCarChoices[0],
    [usedCarChoices, selectedUsedCarKey]
  );

  const activePhoneModel = useMemo(
    () => SORTED_PHONES_CATALOG.find((p) => p.id === selectedPhoneId) ?? SORTED_PHONES_CATALOG[0],
    [selectedPhoneId]
  );

  const activeMotoModel = useMemo(
    () => SORTED_MOTO_CATALOG.find((m) => m.id === selectedMotoId) ?? SORTED_MOTO_CATALOG[0],
    [selectedMotoId]
  );

  const activeParentVehicle = useMemo(
    () =>
      parentsVehiclesList.find(
        (v) => (v.vehicleId || `parents_veh_${v.id}`) === selectedParentVehicleId
      ) ??
      parentsVehiclesList[0] ??
      null,
    [parentsVehiclesList, selectedParentVehicleId]
  );

  const logCall = (state: SaveGame, target: ActiveContactTarget, summary: string): SaveGame => {
    const rec: PhoneCallRecord = {
      id: `call_${Date.now().toString(36)}`,
      contactId: target.id,
      contactName: target.contactName,
      phoneNumber: target.phoneNumber,
      role: target.role,
      date: state.currentDate,
      summary: summary.slice(0, 80),
      listingId: target.listingId,
    };
    return {
      ...state,
      callHistory: [rec, ...(state.callHistory || [])].slice(0, 30),
    };
  };

  const handleDialNumber = (rawNum: string) => {
    const clean = rawNum.trim();
    if (!clean) return;
    setStatusNotice(null);
    if (clean === '112' || clean === '997' || clean === '998' || clean === '999') {
      setActiveTarget(STATIC_CONTACTS[4]);
      setInCallMode(true);
      return;
    }
    const existingStatic = STATIC_CONTACTS.find((c) => c.phoneNumber.replace(/\s+/g, '') === clean.replace(/\s+/g, ''));
    if (existingStatic) {
      setActiveTarget(existingStatic);
      setInCallMode(true);
      return;
    }
    const existingOlx = olxContacts.find((c) => c.phoneNumber.replace(/\s+/g, '') === clean.replace(/\s+/g, ''));
    if (existingOlx) {
      setActiveTarget(existingOlx);
      setInCallMode(true);
      return;
    }
    const existingDating = datingContacts.find((c) => c.phoneNumber.replace(/\s+/g, '') === clean.replace(/\s+/g, ''));
    if (existingDating) {
      setActiveTarget(existingDating);
      setInCallMode(true);
      return;
    }
    setActiveTarget({
      id: `rand_${clean.replace(/\D/g, '') || '000'}`,
      contactName: `Nieznany numer (${clean})`,
      phoneNumber: clean,
      role: 'random_number',
    });
    setInCallMode(true);
  };

  const handleConfirmSurrenderVia112 = () => {
    if (!activeTarget || activeTarget.role !== 'emergency_112' || !inCallMode || !isWantedByPolice) return;
    setStatusNotice(null);
    setShow112SurrenderConfirm(false);

    const prevThread: AiContactThread = save.aiThreads?.[activeTarget.id] ?? {
      id: activeTarget.id,
      contactName: activeTarget.contactName,
      phoneNumber: activeTarget.phoneNumber,
      role: activeTarget.role,
      messages: [],
    };

    const playerItem = {
      id: `am_${Date.now()}_p`,
      sender: 'player' as const,
      senderName: save.playerName,
      text: 'Dzień dobry, jestem osobą poszukiwaną przez policję. Chcę się dobrowolnie zgłosić i złożyć wyjaśnienia — podaję swoją lokalizację i czekam na patrol.',
      date: save.currentDate,
    };

    const replyItem = {
      id: `am_${Date.now()}_r`,
      sender: 'ai' as const,
      senderName: activeTarget.contactName,
      text: 'Operator 112: Zgłoszenie dobrowolnego stawiennictwa zostało przyjęte. Patrol odebrał wyjaśnienia bez użycia siły, list gończy został zdjęty, a do akt w mSĄD dopisano okoliczność łagodzącą (+35% do ugody).',
      date: save.currentDate,
    };

    let next: SaveGame = {
      ...save,
      aiThreads: {
        ...(save.aiThreads || {}),
        [activeTarget.id]: {
          ...prevThread,
          messages: [...prevThread.messages, playerItem, replyItem].slice(-40),
        },
      },
    };
    next = logCall(next, activeTarget, '112: Dobrowolne zgłoszenie (POSZUKIWANY)');

    const arrestRes = resolvePoliceArrest(next, 'surrender', '112');
    onUpdateSave(arrestRes.nextState);
    setStatusNotice({ tone: 'ok', text: arrestRes.message });
  };

  const handleSendPreset = (preset: PresetMessageDef) => {
    if (!activeTarget || !activeShowroomModel || !activeUsedCar) return;
    if (activeTarget.role === 'emergency_112' && preset.id === 'e112_voluntary_surrender') {
      if (inCallMode && isWantedByPolice) {
        setShow112SurrenderConfirm(true);
      }
      return;
    }
    if (activeTarget.role === 'emergency_112' && preset.id === 'e112_report_robbery') {
      const unreported = (save.robberyReports || []).find((r) => !r.reportedToPolice);
      if (!unreported) {
        setStatusNotice({ tone: 'err', text: 'Brak niezgłoszonych napadów rabunkowych do przyjęcia.' });
        return;
      }
      const repRes = reportRobberyToPolice(save, unreported.id, 'telefon_112');
      if (repRes.error) {
        setStatusNotice({ tone: 'err', text: repRes.error });
        return;
      }
      const updated = logCall(repRes.nextState, activeTarget, '112: Zgłoszenie nocnego napadu rabunkowego');
      onUpdateSave(updated);
      setStatusNotice({ tone: 'ok', text: repRes.message || 'Policja przyjęła zgłoszenie!' });
      return;
    }
    setStatusNotice(null);

    const listing = activeTarget.listingId
      ? (save.olxListings || []).find((l) => l.id === activeTarget.listingId)
      : undefined;

    const renderedText = preset.renderText({
      amount: parsedAmount,
      showroomModel: activeShowroomModel,
      usedCar: activeUsedCar,
      listing,
      parentVehicle: activeParentVehicle,
      loanCarDays,
      phoneModel: activePhoneModel,
      motoModel: activeMotoModel,
    });

    if (activeTarget.role === 'parent') {
      const playerMsg: ChatMessage = {
        id: `msg_${Date.now()}_p`,
        role: 'player',
        senderName: save.playerName,
        text: renderedText,
        date: save.currentDate,
      };
      let next: SaveGame = {
        ...save,
        chatHistory: [...save.chatHistory, playerMsg].slice(-60),
      };
      if (inCallMode) next = logCall(next, activeTarget, `Rozmowa: ${renderedText}`);

      const evalRes = evaluatePresetPhoneMessage(next, {
        preset,
        contactRole: 'parent',
        contactName: activeTarget.contactName,
        amount: parsedAmount,
        showroomModel: activeShowroomModel,
        usedCar: activeUsedCar,
        parentVehicleId: activeParentVehicle
          ? activeParentVehicle.vehicleId || `parents_veh_${activeParentVehicle.id}`
          : undefined,
        loanCarDays,
        phoneModel: activePhoneModel,
        motoModel: activeMotoModel,
      });

      if (evalRes.nextStatePatch) {
        next = { ...next, ...evalRes.nextStatePatch };
      }

      const replyMsg: ChatMessage = {
        id: `msg_${Date.now()}_r`,
        role: 'parent',
        senderName: evalRes.senderName,
        text: evalRes.replyText,
        date: next.currentDate,
        offer: evalRes.offer,
      };

      const finalState: SaveGame = {
        ...next,
        trust: Math.max(0, Math.min(100, next.trust + (evalRes.trustDelta ?? 0))),
        chatHistory: [...next.chatHistory, replyMsg].slice(-60),
      };

      if (evalRes.feedbackToast) {
        setStatusNotice({ tone: 'ok', text: evalRes.feedbackToast });
      }
      onUpdateSave(finalState);
      return;
    }

    // Non-parent contacts (OLX, Kapi, Doradca mBank, Salon, 112, Nieznany numer)
    const prevThread: AiContactThread = save.aiThreads?.[activeTarget.id] ?? {
      id: activeTarget.id,
      contactName: activeTarget.contactName,
      phoneNumber: activeTarget.phoneNumber,
      role: activeTarget.role,
      listingId: activeTarget.listingId,
      messages: [],
    };

    const playerItem = {
      id: `am_${Date.now()}_p`,
      sender: 'player' as const,
      senderName: save.playerName,
      text: renderedText,
      date: save.currentDate,
    };

    let next: SaveGame = {
      ...save,
      aiThreads: {
        ...(save.aiThreads || {}),
        [activeTarget.id]: {
          ...prevThread,
          messages: [...prevThread.messages, playerItem].slice(-40),
        },
      },
    };
    if (inCallMode) next = logCall(next, activeTarget, `Połączenie: ${renderedText}`);

    if (activeTarget.role === 'school_friend') {
      const crew = getSchoolFriendCarCrewState(next);
      let kapiReply =
        'Jestem pod telefonem 24/7 mordo! Jak tylko otworzysz zamek w jakimś aucie na mieście albo przejmiesz sygnał na walizkę, kliknij „Wezwij Kapiego”. Podjeżdżam, zabieram furę prosto do dziupli, biorę 20% działki, a dla Ciebie leci 80% gotówki od ręki i -50% ryzyka przypału!';
      if (preset.id === 'kapi_cut') {
        kapiReply =
          'Układ jest prosty i uczciwy: za każde auto, do którego się włamiesz, paser w dziupli daje stawkę, ja biorę z tego 20% za ryzyko przewozu i dostawę do dziupli, a Ty dostajesz od ręki 80% w czystej gotówce do portfela.';
      } else if (preset.id === 'kapi_accept') {
        kapiReply =
          'I to mi się podoba! 🤝 Układ klepnięty. Wbijaj na miasto w zakładce „Na żywo” albo bierz walizkę w „Pracy”, włamuj się do aut i dawaj znać — ja zajmuję się resztą!';
      } else if (preset.id === 'kapi_safety') {
        kapiReply =
          'Dokładnie tak — ja przejmuję ryzykowny transport do dziupli, więc szansa wpadki z policją spada o pełne 50%!';
      }

      const kapiMsg = {
        id: `am_${Date.now()}_kapi`,
        sender: 'ai' as const,
        senderName: 'Kacper „Kapi”',
        text: kapiReply,
        date: next.currentDate,
      };
      next = {
        ...next,
        schoolFriendCarCrew: {
          ...crew,
          unlocked: true,
          active: true,
          unreadOffer: false,
        },
        aiThreads: {
          ...(next.aiThreads || {}),
          [activeTarget.id]: {
            ...prevThread,
            messages: [...prevThread.messages, playerItem, kapiMsg].slice(-40),
          },
        },
      };
      onUpdateSave(next);
      return;
    }

    if (activeTarget.role === 'dating_contact') {
      return;
    }

    const evalRes = evaluatePresetPhoneMessage(next, {
      preset,
      contactRole: activeTarget.role,
      contactName: activeTarget.contactName,
      listing,
      amount: parsedAmount,
      showroomModel: activeShowroomModel,
      usedCar: activeUsedCar,
    });

    const replyItem = {
      id: `am_${Date.now()}_r`,
      sender: 'ai' as const,
      senderName: evalRes.senderName,
      text: evalRes.replyText,
      date: next.currentDate,
      negotiatedPrice: evalRes.negotiatedPrice,
    };

    let updated: SaveGame = {
      ...next,
      aiThreads: {
        ...(next.aiThreads || {}),
        [activeTarget.id]: {
          ...prevThread,
          messages: [...prevThread.messages, playerItem, replyItem].slice(-40),
        },
      },
    };

    if (evalRes.negotiatedPrice && activeTarget.listingId) {
      updated = updateOlxListingPrice(updated, activeTarget.listingId, evalRes.negotiatedPrice);
    }

    onUpdateSave(updated);
  };

  const handleParentOffer = (msgId: string, accept: boolean) => {
    const targetMsg = save.chatHistory.find((m) => m.id === msgId);
    if (!targetMsg?.offer || targetMsg.offer.accepted || targetMsg.offer.declined) return;
    const offer = targetMsg.offer;
    const senderParent: 'Mama' | 'Tata' = targetMsg.senderName === 'Tata' ? 'Tata' : 'Mama';

    if (!accept) {
      onUpdateSave({
        ...save,
        chatHistory: save.chatHistory.map((m) =>
          m.id === msgId && m.offer ? { ...m, offer: { ...m.offer, accepted: false, declined: true } } : m
        ),
      });
      setStatusNotice(null);
      return;
    }

    let nextState = save;
    let success = false;
    let feedbackMsg = '';

    if (offer.type === 'gift') {
      const res = grantParentSupportGift(save, offer.amount, offer.reason, senderParent);
      success = res.ok;
      feedbackMsg = res.feedback;
      if (res.ok) nextState = res.nextState;
    } else if (offer.type === 'loan') {
      const res = requestFamilyLoan(save, offer.amount, offer.reason, offer.dueDays || 30, senderParent);
      success = res.approved;
      feedbackMsg = res.feedback;
      if (res.approved) nextState = res.nextState;
    } else if (offer.type === 'family_car_loan') {
      const res = borrowFamilyCar(save, senderParent, offer.vehicleId, offer.dueDays || 2);
      success = res.ok;
      feedbackMsg = res.feedback;
      if (res.ok) {
        nextState = res.nextState;
        setKeyHandoffNotice({
          carLabel: res.carLabel || offer.carLabel || 'Auto rodzinne',
          plateNumber: res.plateNumber || '—',
          keyId: res.keyId || `key_${res.vehicleId || 'family'}`,
          lender: senderParent,
          dueDate: res.dueDate || offer.dueDate || '',
        });
      }
    } else if (offer.type === 'help_parents') {
      const res = sendSupportMoneyToParents(save, offer.amount, senderParent);
      success = res.ok;
      feedbackMsg = res.feedback;
      if (res.ok) nextState = res.nextState;
    } else if (offer.type === 'car_showroom') {
      const res = deliverParentShowroomCar(save, offer.carModelId || SORTED_SHOWROOM_MODELS[0].id, senderParent);
      success = res.ok;
      feedbackMsg = res.feedback;
      if (res.ok) nextState = res.nextState;
    } else if (offer.type === 'car_used') {
      const res = deliverParentUsedCar(
        save,
        { listingId: offer.listingId, usedModelId: offer.carModelId },
        senderParent
      );
      success = res.ok;
      feedbackMsg = res.feedback;
      if (res.ok) nextState = res.nextState;
    } else if (offer.type === 'phone_gift') {
      const res = deliverParentPhoneGift(save, offer.phoneId || SORTED_PHONES_CATALOG[0].id, senderParent);
      success = res.ok;
      feedbackMsg = res.feedback;
      if (res.ok) nextState = res.nextState;
    } else if (offer.type === 'moto_gift') {
      const res = deliverParentMotoGift(save, offer.motoModelId || SORTED_MOTO_CATALOG[0].id, senderParent);
      success = res.ok;
      feedbackMsg = res.feedback;
      if (res.ok) nextState = res.nextState;
    } else if (offer.type === 'license_permission') {
      const res = grantParentLicensePermission(
        save,
        offer.licenseCategory || 'AM',
        offer.amount || 0,
        senderParent
      );
      success = res.ok;
      feedbackMsg = res.feedback;
      if (res.ok) nextState = res.nextState;
    }

    if (!success) {
      setStatusNotice({ tone: 'err', text: feedbackMsg || 'Nie udało się zrealizować tej propozycji.' });
      return;
    }

    const updatedSave: SaveGame = {
      ...nextState,
      chatHistory: nextState.chatHistory.map((m) =>
        m.id === msgId && m.offer ? { ...m, offer: { ...m.offer, accepted: true, declined: false } } : m
      ),
    };
    setStatusNotice({ tone: 'ok', text: feedbackMsg });
    onUpdateSave(updatedSave);
  };

  // --- ACTIVE CALL OR CHAT CONVERSATION VIEW ---
  if (activeTarget) {
    const isParent = activeTarget.role === 'parent';
    const listing = activeTarget.listingId
      ? (save.olxListings || []).find((l) => l.id === activeTarget.listingId)
      : undefined;

    const familyLoanerCar = isParent
      ? (save.ownedCars || []).find((c) => c.isFamilyLoaner && c.vehicleStatus !== 'skradziony')
      : undefined;

    const visibleParentPresets =
      parentCategory === 'all'
        ? PARENT_MESSAGE_PRESETS
        : PARENT_MESSAGE_PRESETS.filter((p) => p.category === parentCategory);

    const showAmountControl =
      isParent &&
      (parentCategory === 'all' ||
        parentCategory === 'loan' ||
        parentCategory === 'gift' ||
        parentCategory === 'need_money');

    const showFamilyCarSelector = isParent && parentCategory === 'family_car';
    const showCarSelectors = isParent && parentCategory === 'buy_car';
    const showPhoneSelector = isParent && parentCategory === 'buy_phone';
    const showMotoSelector = isParent && parentCategory === 'buy_moto';

    const otherPresets: PresetMessageDef[] =
      activeTarget.role !== 'parent' && activeTarget.role !== 'dating_contact'
        ? (OTHER_CONTACT_PRESETS[activeTarget.role] ?? []).filter((p) => {
            if (p.id === 'e112_voluntary_surrender') {
              return activeTarget.role === 'emergency_112' && inCallMode && isWantedByPolice;
            }
            if (p.id === 'e112_report_robbery') {
              return (
                activeTarget.role === 'emergency_112' &&
                (save.robberyReports || []).some((r) => !r.reportedToPolice)
              );
            }
            return true;
          })
        : [];

    const sendDatingSmsText = (rawText: string) => {
      const txt = rawText.trim();
      if (!txt || !activeTarget.datingProfileId) return;
      setDatingSmsText('');
      const afterDating = sendDatingMessage(save, activeTarget.datingProfileId, txt, { instant: true });
      const latestMatch = afterDating.datingPortal?.matches.find((m) => m.profileId === activeTarget.datingProfileId);
      const lastNpcMsg = [...(latestMatch?.messages || [])].reverse().find((m) => m.sender === 'girl');
      const prevThread: AiContactThread = save.aiThreads?.[activeTarget.id] ?? {
        id: activeTarget.id,
        contactName: activeTarget.contactName,
        phoneNumber: activeTarget.phoneNumber,
        role: 'dating_contact',
        messages: [],
      };
      const msgs = [
        ...prevThread.messages,
        { id: `am_${Date.now()}_p`, sender: 'player' as const, senderName: save.playerName, text: txt, date: save.currentDate },
        ...(lastNpcMsg
          ? [{ id: `am_${Date.now()}_r`, sender: 'ai' as const, senderName: activeTarget.contactName, text: lastNpcMsg.text, date: save.currentDate }]
          : []),
      ].slice(-40);
      let finalSave: SaveGame = {
        ...afterDating,
        aiThreads: { ...(afterDating.aiThreads || {}), [activeTarget.id]: { ...prevThread, messages: msgs } },
      };
      if (inCallMode) finalSave = logCall(finalSave, activeTarget, `Rozmowa: ${txt}`);
      onUpdateSave(finalSave);
    };

    return (
      <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {/* Active Call / Chat Header */}
        <div
          className={`px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0 ${
            inCallMode
              ? 'bg-emerald-900 text-white'
              : 'bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate">{activeTarget.contactName}</p>
            <p className={`text-[10px] font-mono ${inCallMode ? 'text-emerald-200' : 'text-slate-500 dark:text-slate-400'}`}>
              {inCallMode ? `Połączenie głosowe · ${activeTarget.phoneNumber}` : activeTarget.phoneNumber}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {inCallMode ? (
              <button
                type="button"
                onClick={() => {
                  setInCallMode(false);
                  setActiveTarget(null);
                  setStatusNotice(null);
                  setShow112SurrenderConfirm(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-red-700 cursor-pointer"
              >
                <PhoneOff className="w-3.5 h-3.5" />
                Rozłącz
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setInCallMode(true)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  title="Zadzwoń"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTarget(null);
                    setStatusNotice(null);
                  }}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-medium cursor-pointer"
                >
                  Wróć
                </button>
              </>
            )}
          </div>
        </div>

        {/* Live OLX Price Bar if negotiating */}
        {listing && (
          <div className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 flex items-center justify-between text-[11px] shrink-0">
            <span className="truncate font-medium text-amber-900 dark:text-amber-200">
              {listing.config.brand} {listing.config.modelName} ({listing.year})
            </span>
            <span className="font-mono font-semibold text-amber-900 dark:text-amber-100 shrink-0">
              Cena: {formatPLN(listing.currentPrice)}
            </span>
          </div>
        )}

        {/* Active Family Loaner Car Banner */}
        {familyLoanerCar && (
          <div className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/40 border-b border-indigo-200 dark:border-indigo-900/60 flex items-center justify-between gap-2 text-[10px] shrink-0">
            <span className="truncate font-medium text-indigo-950 dark:text-indigo-200 flex items-center gap-1">
              <Car className="w-3 h-3 shrink-0" />
              Pożyczone: {familyLoanerCar.config.brand} {familyLoanerCar.config.modelName} [{familyLoanerCar.plateNumber}] (do{' '}
              {familyLoanerCar.familyLoanerDueDate})
            </span>
            <button
              type="button"
              onClick={() => {
                const res = returnFamilyCarEarly(save, familyLoanerCar.id);
                setStatusNotice({ tone: res.ok ? 'ok' : 'err', text: res.feedback });
                if (res.ok) {
                  setKeyHandoffNotice(null);
                  onUpdateSave(res.nextState);
                }
              }}
              className="rounded bg-indigo-600 hover:bg-indigo-700 text-white px-2 py-0.5 font-semibold shrink-0 cursor-pointer"
            >
              Zwróć auto
            </button>
          </div>
        )}

        {/* Key Handoff Animation Banner */}
        {keyHandoffNotice && (
          <div className="px-3 py-2 bg-emerald-50 dark:bg-emerald-950/50 border-b border-emerald-300 dark:border-emerald-800 flex items-center justify-between gap-2 text-[10px] shrink-0 animate-pulse">
            <div className="flex items-center gap-2 min-w-0">
              <KeyRound className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="font-bold text-emerald-900 dark:text-emerald-200 truncate">
                  Przekazano kluczyk: {keyHandoffNotice.carLabel} ({keyHandoffNotice.plateNumber})
                </p>
                <p className="text-emerald-700 dark:text-emerald-300 truncate">
                  Od: {keyHandoffNotice.lender} · Kluczyk przypisany · Zwrot do {keyHandoffNotice.dueDate}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setKeyHandoffNotice(null)}
              className="text-emerald-700 dark:text-emerald-300 font-bold px-1 cursor-pointer"
              aria-label="Zamknij"
            >
              ✕
            </button>
          </div>
        )}

        {/* Emergency 112 Voluntary Surrender Panel (only when calling 112 while POSZUKIWANY) */}
        {activeTarget.role === 'emergency_112' && inCallMode && isWantedByPolice && (
          <div className="px-3 py-2.5 bg-red-50 dark:bg-red-950/50 border-b border-red-200 dark:border-red-900/70 space-y-2 text-[11px] shrink-0">
            <div className="space-y-0.5">
              <p className="font-extrabold text-red-900 dark:text-red-200">
                🚨 Połączenie 112 — status POSZUKIWANY
              </p>
              <p className="text-[10px] text-red-800/90 dark:text-red-200/85 leading-snug">
                Możesz zgłosić się dobrowolnie operatorowi 112. List gończy zostanie zdjęty, zachowasz gotówkę i otrzymasz +35% do ugody w mSĄD.
              </p>
            </div>
            {show112SurrenderConfirm ? (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleConfirmSurrenderVia112}
                  className="rounded-lg bg-red-600 hover:bg-red-500 px-2.5 py-1.5 text-[10px] font-extrabold text-white cursor-pointer"
                >
                  Potwierdź zgłoszenie
                </button>
                <button
                  type="button"
                  onClick={() => setShow112SurrenderConfirm(false)}
                  className="rounded-lg border border-red-300 dark:border-red-800 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-[10px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Anuluj
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShow112SurrenderConfirm(true)}
                className="w-full rounded-lg bg-red-600 hover:bg-red-500 px-3 py-1.5 text-[11px] font-extrabold text-white cursor-pointer"
              >
                📞 Zgłoś się dobrowolnie przez 112 (+35% do ugody)
              </button>
            )}
          </div>
        )}

        {/* School Friend Car Crew Deal Banner */}
        {activeTarget.role === 'school_friend' &&
          (() => {
            const crew = getSchoolFriendCarCrewState(save);
            return (
              <div className="px-3 py-2 bg-emerald-50 dark:bg-emerald-950/50 border-b border-emerald-200 dark:border-emerald-800/70 space-y-1 text-[11px] shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-emerald-950 dark:text-emerald-200">
                    🤝 Układ: Włamania do aut + przewóz do Dziupli
                  </span>
                  <span className="font-mono text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                    80% / -50% ryzyka
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-emerald-800 dark:text-emerald-300">
                    Auta: <strong>{crew.carsDeliveredCount}</strong> · Zarobek:{' '}
                    <strong>{formatPLN(crew.totalEarnedPln)}</strong>
                  </span>
                  {crew.unreadOffer || !crew.active ? (
                    <button
                      type="button"
                      onClick={() => onUpdateSave(acceptSchoolFriendCarCrewOffer(save))}
                      className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1 text-[10px] font-extrabold text-white cursor-pointer shrink-0"
                    >
                      Potwierdź układ
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onUpdateSave(toggleSchoolFriendCarCrewActive(save, !crew.active))}
                      className="rounded-lg border border-emerald-400/70 bg-white/80 dark:bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 cursor-pointer shrink-0"
                    >
                      Aktywny ✓
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

        {/* Messages Stream */}
        <div className="flex-1 min-h-[140px] overflow-y-auto p-3 space-y-2.5">
          {isParent ? (
            save.chatHistory.length === 0 ? (
              <div className="text-center text-xs text-slate-500 dark:text-slate-400 py-6 px-3">
                Wybierz jedną z {PARENT_MESSAGE_PRESETS.length} gotowych wiadomości poniżej, aby porozmawiać z {activeTarget.contactName}.
              </div>
            ) : (
              save.chatHistory.map((m) => {
                const mine = m.role === 'player';
                return (
                  <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                    <span className="text-[10px] text-slate-400 mb-0.5 px-1">{m.senderName}</span>
                    <div
                      className={`max-w-[88%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                        mine
                          ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-br-sm'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-bl-sm'
                      }`}
                    >
                      {m.text}
                    </div>
                    {m.offer && (
                      <div className="mt-1.5 max-w-[88%] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-[11px] space-y-1.5 shadow-xs">
                        <p className="font-semibold">{getOfferHeadline(m.offer)}</p>
                        <p className="text-slate-500 dark:text-slate-400">{m.offer.reason}</p>
                        {m.offer.accepted ? (
                          <p className="text-emerald-600 font-semibold">Zrealizowano ✓</p>
                        ) : m.offer.declined ? (
                          <p className="text-slate-400">Odrzucono</p>
                        ) : (
                          <div className="flex gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => handleParentOffer(m.id, true)}
                              className="inline-flex items-center gap-1 rounded bg-emerald-700 hover:bg-emerald-600 px-2.5 py-1 text-white font-medium cursor-pointer"
                            >
                              <Check className="w-3 h-3" /> {getOfferAcceptLabel(m.offer)}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleParentOffer(m.id, false)}
                              className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 px-2 py-1 cursor-pointer"
                            >
                              <X className="w-3 h-3" /> Odrzuć
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )
          ) : (
            <>
              {(!currentThread || currentThread.messages.length === 0) && (
                <div className="text-center text-xs text-slate-500 dark:text-slate-400 py-6 px-3">
                  {inCallMode
                    ? `Połączono z: ${activeTarget.contactName}. Wybierz kwestię z listy poniżej.`
                    : `Wybierz gotową wiadomość do: ${activeTarget.contactName}.`}
                </div>
              )}
              {(currentThread?.messages || []).map((m) => {
                const mine = m.sender === 'player';
                return (
                  <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                    <span className="text-[10px] text-slate-400 mb-0.5 px-1">{m.senderName}</span>
                    <div
                      className={`max-w-[88%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                        mine
                          ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-br-sm'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-bl-sm'
                      }`}
                    >
                      {m.text}
                    </div>
                    {m.negotiatedPrice && (
                      <span className="mt-1 text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                        Cena w ogłoszeniu OLX obniżona do {formatPLN(m.negotiatedPrice)}!
                      </span>
                    )}
                  </div>
                );
              })}
            </>
          )}

          {statusNotice && (
            <div
              className={`flex items-start gap-1.5 rounded-lg border p-2 text-[11px] ${
                statusNotice.tone === 'ok'
                  ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                  : 'border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span className="flex-1">{statusNotice.text}</span>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                className="text-[10px] opacity-70 hover:opacity-100 cursor-pointer"
                aria-label="Zamknij"
              >
                ✕
              </button>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Preset Picker Panel (NO free-text input, NO AI) */}
        <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-2 space-y-2 shrink-0 max-h-[52%] flex flex-col">
          {isParent ? (
            <>
              {/* Category Tabs */}
              <div className="flex gap-1 overflow-x-auto pb-0.5 shrink-0">
                {PARENT_PRESET_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setParentCategory(cat.id)}
                    className={`rounded-md px-2 py-1 text-[10px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      parentCategory === cat.id
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                        : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Dynamic Amount / Family Car / Buy Car / Phone / Moto Selectors */}
              {(showAmountControl || showFamilyCarSelector || showCarSelectors || showPhoneSelector || showMotoSelector) && (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-2 space-y-1.5 shrink-0">
                  {showAmountControl && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                          Kwota (zł):
                        </label>
                        <input
                          type="number"
                          min={20}
                          max={5000000}
                          step={50}
                          value={selectedAmountInput}
                          onChange={(e) => setSelectedAmountInput(e.target.value)}
                          className="w-24 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-0.5 text-[11px] font-mono font-semibold focus:outline-none"
                        />
                        <span className="text-[10px] font-mono text-slate-500 truncate">
                          ({formatPLN(parsedAmount)})
                        </span>
                      </div>
                      <div className="flex gap-1 overflow-x-auto">
                        {QUICK_AMOUNTS.map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setSelectedAmountInput(String(amt))}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-mono whitespace-nowrap shrink-0 cursor-pointer ${
                              parsedAmount === amt
                                ? 'bg-emerald-600 text-white font-semibold'
                                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {amt >= 1000 ? `${amt / 1000}k` : amt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {showFamilyCarSelector && (
                    <div className="space-y-1.5">
                      {parentsVehiclesList.length === 0 ? (
                        <p className="text-[10px] text-amber-700 dark:text-amber-300">
                          Rodzice nie mają obecnie żadnego dostępnego auta w garażu.
                        </p>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 w-16 shrink-0">
                              Auto:
                            </span>
                            <select
                              value={selectedParentVehicleId}
                              onChange={(e) => setSelectedParentVehicleId(e.target.value)}
                              className="flex-1 min-w-0 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1 text-[10px] focus:outline-none"
                            >
                              {parentsVehiclesList.map((pv) => {
                                const vid = pv.vehicleId || `parents_veh_${pv.id}`;
                                return (
                                  <option key={vid} value={vid}>
                                    {pv.brand} {pv.modelName} ({pv.year}) · {pv.plateNumber}
                                    {pv.isLoanedToPlayer ? ' [Pożyczone]' : ''}
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 w-16 shrink-0">
                              Zwrot za:
                            </span>
                            <div className="flex gap-1">
                              {[1, 2, 3, 5].map((d) => (
                                <button
                                  key={d}
                                  type="button"
                                  onClick={() => setLoanCarDays(d)}
                                  className={`rounded px-2 py-0.5 text-[10px] font-mono cursor-pointer ${
                                    loanCarDays === d
                                      ? 'bg-sky-600 text-white font-semibold'
                                      : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  {d === 1 ? '1 dzień' : `${d} dni`}
                                </button>
                              ))}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {showCarSelectors && (
                    <div className="grid grid-cols-1 gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 w-16 shrink-0">
                          Salonowe:
                        </span>
                        <select
                          value={selectedShowroomId}
                          onChange={(e) => setSelectedShowroomId(e.target.value)}
                          className="flex-1 min-w-0 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1 text-[10px] focus:outline-none"
                        >
                          {SORTED_SHOWROOM_MODELS.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.brand} {m.model} — {formatPLN(m.basePrice)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 w-16 shrink-0">
                          Używane:
                        </span>
                        <select
                          value={activeUsedCar?.key || ''}
                          onChange={(e) => setSelectedUsedCarKey(e.target.value)}
                          className="flex-1 min-w-0 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1 text-[10px] focus:outline-none"
                        >
                          {usedCarChoices.map((u) => (
                            <option key={u.key} value={u.key}>
                              {u.label} — {formatPLN(u.price)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {showPhoneSelector && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 w-16 shrink-0">
                        Telefon:
                      </span>
                      <select
                        value={selectedPhoneId}
                        onChange={(e) => setSelectedPhoneId(e.target.value)}
                        className="flex-1 min-w-0 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1 text-[10px] focus:outline-none"
                      >
                        {SORTED_PHONES_CATALOG.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} — {formatPLN(p.price)}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {showMotoSelector && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 w-16 shrink-0">
                        Pojazd:
                      </span>
                      <select
                        value={selectedMotoId}
                        onChange={(e) => setSelectedMotoId(e.target.value)}
                        className="flex-1 min-w-0 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1 text-[10px] focus:outline-none"
                      >
                        {SORTED_MOTO_CATALOG.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.brand} {m.modelName} ({m.categoryLabel}) — {formatPLN(m.promoPrice ?? m.basePrice)}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              {/* Scrollable List of Curated Parent Messages */}
              <div className="overflow-y-auto space-y-1.5 pr-0.5 flex-1">
                {visibleParentPresets.map((preset) => {
                  const preview =
                    activeShowroomModel && activeUsedCar
                      ? preset.renderText({
                          amount: parsedAmount,
                          showroomModel: activeShowroomModel,
                          usedCar: activeUsedCar,
                          parentVehicle: activeParentVehicle,
                          loanCarDays,
                          phoneModel: activePhoneModel,
                          motoModel: activeMotoModel,
                        })
                      : preset.badge;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSendPreset(preset)}
                      className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 py-1.5 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="text-[9px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                          {preset.badge}
                        </span>
                        <span className="text-[9px] text-slate-400">Wyślij →</span>
                      </div>
                      <p className="text-[11px] leading-snug text-slate-800 dark:text-slate-100">{preview}</p>
                    </button>
                  );
                })}
              </div>
            </>
          ) : activeTarget.role === 'dating_contact' && activeTarget.datingProfileId ? (() => {
            const profId = activeTarget.datingProfileId;
            const dProf = getDatingProfileById(profId, save.datingPortal?.extraSeed ?? 0);
            const dMatch = save.datingPortal?.matches.find((m) => m.profileId === profId);
            const pSpec = getPersonalitySpec(dProf?.personalityType);
            const pendingInv = dMatch?.pendingDateInvite;

            const pushThreadLines = (nextSave: SaveGame, playerLine: string | null, npcLine: string) => {
              const prevThread: AiContactThread = nextSave.aiThreads?.[activeTarget.id] ?? {
                id: activeTarget.id,
                contactName: activeTarget.contactName,
                phoneNumber: activeTarget.phoneNumber,
                role: 'dating_contact',
                messages: [],
              };
              const additions = [
                ...(playerLine
                  ? [{ id: `am_${Date.now()}_p`, sender: 'player' as const, senderName: nextSave.playerName, text: playerLine, date: nextSave.currentDate }]
                  : []),
                { id: `am_${Date.now()}_r`, sender: 'ai' as const, senderName: activeTarget.contactName, text: npcLine, date: nextSave.currentDate },
              ];
              let updated: SaveGame = {
                ...nextSave,
                aiThreads: {
                  ...(nextSave.aiThreads || {}),
                  [activeTarget.id]: { ...prevThread, messages: [...prevThread.messages, ...additions].slice(-40) },
                },
              };
              if (inCallMode) updated = logCall(updated, activeTarget, playerLine || npcLine);
              onUpdateSave(updated);
            };

            return (
            <div className="space-y-2">
              {/* Personality & Affinity Micro-Bar */}
              {dProf && dMatch && (
                <div className="flex items-center justify-between gap-2 text-[10px] px-1">
                  <span className="font-bold text-rose-700 dark:text-rose-300 truncate">
                    {pSpec.emoji} {pSpec.label} · ❤️ {Math.round(dMatch.stats.interest)}%
                  </span>
                  <span className="text-slate-500 shrink-0">
                    {inCallMode ? '📞 Decyzja o randce podczas rozmowy' : '💬 SMS · Umów randkę'}
                  </span>
                </div>
              )}

              {/* Pending Date Invite from NPC */}
              {pendingInv && (() => {
                const spec = DATING_DATE_SPECS.find((d) => d.id === pendingInv.dateType);
                return (
                  <div className="rounded-xl border border-rose-400/80 bg-rose-50 dark:bg-rose-950/45 p-2.5 space-y-1.5 text-[11px]">
                    <p className="font-bold text-rose-800 dark:text-rose-200">
                      📅 {activeTarget.contactName} proponuje randkę: {spec?.label || pendingInv.dateType}
                    </p>
                    <p className="text-[10px] text-slate-700 dark:text-slate-200">{pendingInv.message}</p>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const res = respondToDateInvite(save, profId, true);
                          pushThreadLines(
                            res.nextState,
                            `Zgadzam się na randkę (${spec?.label || pendingInv.dateType})!`,
                            res.summaryText
                          );
                        }}
                        className="flex-1 rounded-lg bg-rose-600 hover:bg-rose-500 py-1.5 text-[10px] font-bold text-white cursor-pointer"
                      >
                        Przyjmij randkę ❤️
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = respondToDateInvite(save, profId, false);
                          pushThreadLines(res.nextState, 'Tym razem nie dam rady się spotkać.', res.summaryText);
                        }}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-[10px] font-semibold cursor-pointer"
                      >
                        Odrzuć
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Bidirectional Date Proposal Bar */}
              <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 p-2 space-y-1.5">
                <p className="text-[10px] font-bold text-rose-800 dark:text-rose-200">
                  {inCallMode ? '📞 Umów randkę przez telefon:' : '📅 Zaproponuj randkę przez SMS:'}
                </p>
                <div className="flex flex-wrap gap-1">
                  {DATING_DATE_SPECS.map((ds) => (
                    <button
                      key={ds.id}
                      type="button"
                      onClick={() => {
                        const res = proposeDateFromComms(
                          save,
                          profId,
                          ds.id,
                          inCallMode ? 'call' : 'sms',
                          'player'
                        );
                        pushThreadLines(
                          res.nextState,
                          `Idziemy na randkę: ${ds.label}?`,
                          res.npcReply
                        );
                      }}
                      className="rounded-md border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 hover:bg-rose-100 dark:hover:bg-rose-900/40 px-2 py-1 text-[10px] font-semibold text-rose-800 dark:text-rose-200 cursor-pointer"
                    >
                      {ds.label} {ds.costPln > 0 ? `(${ds.costPln} zł)` : '(0 zł)'}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const res = proposeDateFromComms(
                        save,
                        profId,
                        'npc_choice',
                        inCallMode ? 'call' : 'sms',
                        'npc'
                      );
                      pushThreadLines(
                        res.nextState,
                        `Zdecyduj gdzie idziemy — dopasuję się!`,
                        res.npcReply
                      );
                    }}
                    className="rounded-md bg-gradient-to-r from-rose-600 to-fuchsia-600 hover:from-rose-500 hover:to-fuchsia-500 px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                  >
                    🎲 Niech {activeTarget.contactName} zdecyduje
                  </button>
                </div>
              </div>

              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={datingSmsText}
                  onChange={(e) => setDatingSmsText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && datingSmsText.trim()) {
                      e.preventDefault();
                      sendDatingSmsText(datingSmsText);
                    }
                  }}
                  placeholder={inCallMode ? 'Powiedz coś podczas rozmowy...' : 'Napisz wiadomość SMS...'}
                  className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!datingSmsText.trim()}
                  onClick={() => sendDatingSmsText(datingSmsText)}
                  className="rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 px-3 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Wyślij
                </button>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 px-0.5">
                  Szybkie odpowiedzi (kliknij, aby wysłać):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Jadę po Ciebie!',
                    'Mam korki, spóźnię się',
                    'Zaraz będę na miejscu',
                    'Co powiesz na randkę dzisiaj?',
                    'Zdecyduj gdzie idziemy, dopasuję się!',
                    'Bardzo mi się podobasz.',
                  ].map((quick) => (
                    <button
                      key={quick}
                      type="button"
                      onClick={() => sendDatingSmsText(quick)}
                      className="rounded-md border border-rose-200 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30 px-2 py-1 text-[10px] font-medium text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors cursor-pointer"
                    >
                      {quick}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            );
          })() : (
            <div className="space-y-1.5 overflow-y-auto pr-0.5">
              <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 px-0.5">
                Wybierz gotową wiadomość (kliknij aby wysłać):
              </p>
              {otherPresets.map((preset) => {
                const preview =
                  activeShowroomModel && activeUsedCar
                    ? preset.renderText({
                        amount: parsedAmount,
                        showroomModel: activeShowroomModel,
                        usedCar: activeUsedCar,
                        listing,
                      })
                    : preset.badge;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSendPreset(preset)}
                    className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 py-1.5 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-[9px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                        {preset.badge}
                      </span>
                      <span className="text-[9px] text-slate-400">Wyślij →</span>
                    </div>
                    <p className="text-[11px] leading-snug text-slate-800 dark:text-slate-100">{preview}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- CONTACTS / KEYPAD / RECENT VIEW ---
  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="px-3.5 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
        <p className="font-display text-sm font-semibold">
          {mode === 'phone' ? 'Telefon' : `Wiadomości (${PARENT_MESSAGE_PRESETS.length} gotowych tekstów)`}
        </p>
        {mode === 'phone' && (
          <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 text-[11px] font-medium">
            {[
              { id: 'contacts' as const, label: 'Kontakty' },
              { id: 'keypad' as const, label: 'Klawiatura' },
              { id: 'recent' as const, label: 'Historia' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPhoneTab(t.id)}
                className={`rounded-md py-1 cursor-pointer ${
                  phoneTab === t.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {mode === 'phone' && phoneTab === 'keypad' ? (
          <div className="space-y-3 py-1">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-3 text-center">
              <p className="font-mono text-xl font-semibold min-h-[28px] tracking-wider">
                {dialValue || 'Wpisz numer...'}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                {isWantedByPolice
                  ? '🚨 Jesteś poszukiwany — wpisz 112, aby zadzwonić i zgłosić się dobrowolnie'
                  : 'Spróbuj 112 lub dowolny losowy polski numer (np. 501234567)'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => setDialValue((v) => (v + digit).slice(0, 14))}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-3 font-mono text-base font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {digit}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  setDialValue(
                    `+48 ${500 + Math.floor(Math.random() * 399)} ${100 + Math.floor(Math.random() * 899)} ${100 + Math.floor(Math.random() * 899)}`
                  )
                }
                className="rounded-xl border border-slate-200 dark:border-slate-700 py-2.5 text-[11px] font-medium cursor-pointer"
              >
                Losowy nr
              </button>
              <button
                type="button"
                disabled={!dialValue.trim()}
                onClick={() => handleDialNumber(dialValue)}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
              >
                <Phone className="w-4 h-4" />
                Zadzwoń
              </button>
              <button
                type="button"
                onClick={() => setDialValue((v) => v.slice(0, -1))}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 py-2.5 cursor-pointer"
                aria-label="Usuń cyfrę"
              >
                <Delete className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : mode === 'phone' && phoneTab === 'recent' ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
            {(save.callHistory || []).length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-500">Brak historii połączeń.</p>
            ) : (
              save.callHistory.map((call) => (
                <button
                  key={call.id}
                  type="button"
                  onClick={() => {
                    setActiveTarget({
                      id: call.contactId,
                      contactName: call.contactName,
                      phoneNumber: call.phoneNumber,
                      role: call.role,
                      listingId: call.listingId,
                    });
                    setInCallMode(true);
                  }}
                  className="w-full text-left px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
                >
                  <div className="flex justify-between text-xs font-medium">
                    <span className="truncate">{call.contactName}</span>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0">{formatShortDatePL(call.date)}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">{call.summary}</p>
                </button>
              ))
            )}
          </div>
        ) : (
          <>
            {(() => {
              const crew = getSchoolFriendCarCrewState(save);
              const kapiThread = save.aiThreads?.[SCHOOL_FRIEND_CONTACT_ID];
              if (!crew.unlocked && !kapiThread) return null;
              const kapiTarget: ActiveContactTarget = {
                id: SCHOOL_FRIEND_CONTACT_ID,
                contactName: SCHOOL_FRIEND_CONTACT_NAME,
                phoneNumber: SCHOOL_FRIEND_PHONE_NUMBER,
                role: 'school_friend',
              };
              const lastMsg = kapiThread?.messages?.[kapiThread.messages.length - 1];
              return (
                <div className="rounded-xl border-2 border-emerald-500/70 bg-emerald-50/70 dark:bg-emerald-950/35 overflow-hidden shadow-xs">
                  <div className="px-3 py-2 bg-emerald-600/15 border-b border-emerald-500/30 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-emerald-900 dark:text-emerald-200">
                      🤝 Wspólnik z Instagrama (Włamania do aut i Dziupla)
                    </span>
                    <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase">
                      {crew.unreadOffer ? 'Nowy SMS!' : '80% wypłaty · -50% ryzyka'}
                    </span>
                  </div>
                  <div className="p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{kapiTarget.contactName}</p>
                        <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          {kapiTarget.phoneNumber} · Prowizja 20% · Odbiór aut do dziupli
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTarget(kapiTarget);
                            setInCallMode(false);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Otwórz SMS
                        </button>
                      </div>
                    </div>
                    {lastMsg && (
                      <p className="text-[11px] text-slate-700 dark:text-slate-200 bg-white/80 dark:bg-slate-900/80 rounded-lg px-2.5 py-1.5 border border-emerald-500/25 line-clamp-2">
                        „{lastMsg.text}”
                      </p>
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <p className="px-3 py-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                Główne kontakty
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {STATIC_CONTACTS.map((c) => {
                  const resolvedName =
                    c.id === 'parent_mama' && save.familyProfile?.mama?.firstName
                      ? `Mama (${save.familyProfile.mama.firstName})`
                      : c.id === 'parent_tata' && save.familyProfile?.tata?.firstName
                        ? `Tata (${save.familyProfile.tata.firstName})`
                        : c.contactName;
                  const resolvedTarget = { ...c, contactName: resolvedName };
                  return (
                  <div key={c.id} className="px-3 py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-medium truncate">{resolvedName}</p>
                        {c.role === 'emergency_112' && isWantedByPolice && (
                          <span className="rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase shrink-0">
                            Zgłoś się
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        {c.role === 'emergency_112' && isWantedByPolice
                          ? `${c.phoneNumber} · Dobrowolne zgłoszenie`
                          : c.phoneNumber}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTarget(resolvedTarget);
                          setInCallMode(true);
                          setShow112SurrenderConfirm(false);
                        }}
                        className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700 cursor-pointer"
                        title="Zadzwoń"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </button>
                      {c.role !== 'emergency_112' && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTarget(resolvedTarget);
                            setInCallMode(false);
                          }}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          title="Napisz"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
            </div>

            {datingContacts.length > 0 && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-900 overflow-hidden">
                <p className="px-3 py-2 text-[11px] font-semibold text-rose-600 dark:text-rose-400 border-b border-rose-100 dark:border-rose-900/40">
                  Kontakty z Blisko.pl ❤️
                </p>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {datingContacts.map((c) => (
                    <div key={c.id} className="px-3 py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">{c.contactName}</p>
                        <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          {c.phoneNumber} · {c.stageLabel}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTarget(c);
                            setInCallMode(true);
                          }}
                          className="rounded-lg bg-emerald-600 p-1.5 text-white cursor-pointer"
                          title="Zadzwoń"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTarget(c);
                            setInCallMode(false);
                          }}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 cursor-pointer"
                          title="Napisz SMS"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {olxContacts.length > 0 && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <p className="px-3 py-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                  Sprzedawcy OLX (Negocjacja)
                </p>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {olxContacts.map((c) => (
                    <div key={c.id} className="px-3 py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">{c.contactName}</p>
                        <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">{c.phoneNumber}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTarget(c);
                            setInCallMode(true);
                          }}
                          className="rounded-lg bg-emerald-600 p-1.5 text-white cursor-pointer"
                          title="Zadzwoń"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTarget(c);
                            setInCallMode(false);
                          }}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 cursor-pointer"
                          title="Czat OLX"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
