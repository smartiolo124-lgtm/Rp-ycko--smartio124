export type PlayerStopPresetCategory =
  | 'polite'
  | 'explain'
  | 'rights'
  | 'nervous'
  | 'humor'
  | 'confrontational';

export type OfficerStopPresetCategory =
  | 'greeting'
  | 'calm_reply'
  | 'formal'
  | 'warning_firm'
  | 'suspicious'
  | 'closing';

export interface PlayerPoliceStopPreset {
  id: string;
  category: PlayerStopPresetCategory;
  text: string;
  suspicionDelta: number;
  officerHint: OfficerStopPresetCategory;
}

export interface OfficerPoliceStopPreset {
  id: string;
  category: OfficerStopPresetCategory;
  text: string;
}

export const PLAYER_PRESET_CATEGORIES: Array<{
  id: PlayerStopPresetCategory | 'all';
  label: string;
}> = [
  { id: 'all', label: 'Wszystkie' },
  { id: 'polite', label: 'Kulturalne' },
  { id: 'explain', label: 'Tłumaczenia' },
  { id: 'rights', label: 'Prawa i dowody' },
  { id: 'nervous', label: 'Stres' },
  { id: 'humor', label: 'Luźne' },
  { id: 'confrontational', label: 'Ostre' },
];

export const OFFICER_PRESET_CATEGORIES: Array<{
  id: OfficerStopPresetCategory | 'all';
  label: string;
}> = [
  { id: 'all', label: 'Wszystkie' },
  { id: 'greeting', label: 'Powitanie' },
  { id: 'calm_reply', label: 'Spokojne' },
  { id: 'formal', label: 'Formalne' },
  { id: 'warning_firm', label: 'Stanowcze' },
  { id: 'suspicious', label: 'Podejrzliwe' },
  { id: 'closing', label: 'Zakończenie' },
];

// Dokładnie 100 gotowych, różnorodnych odpowiedzi zatrzymanego (gracza)
export const PLAYER_POLICE_STOP_PRESETS: PlayerPoliceStopPreset[] = [
  // --- polite (20) ---
  { id: 'pl_01', category: 'polite', text: 'Dzień dobry, Panie władzo — silnik już zgaszony, pełna współpraca.', suspicionDelta: -8, officerHint: 'calm_reply' },
  { id: 'pl_02', category: 'polite', text: 'Słucham Pana, trzymam ręce na kierownicy i czekam na polecenia.', suspicionDelta: -7, officerHint: 'calm_reply' },
  { id: 'pl_03', category: 'polite', text: 'Rozumiem powód zatrzymania, dziękuję za profesjonalne podejście.', suspicionDelta: -6, officerHint: 'calm_reply' },
  { id: 'pl_04', category: 'polite', text: 'Już otwieram mObywatela i podaję wszystkie wymagane dokumenty.', suspicionDelta: -6, officerHint: 'formal' },
  { id: 'pl_05', category: 'polite', text: 'Przepraszam, rzeczywiście nie dopilnowałem tego — moja wina.', suspicionDelta: -8, officerHint: 'calm_reply' },
  { id: 'pl_06', category: 'polite', text: 'Oczywiście, mogę od razu dmuchnąć w alkomat, nie mam nic do ukrycia.', suspicionDelta: -9, officerHint: 'calm_reply' },
  { id: 'pl_07', category: 'polite', text: 'Ma Pan rację, powinienem był jechać ostrożniej na tym odcinku.', suspicionDelta: -7, officerHint: 'calm_reply' },
  { id: 'pl_08', category: 'polite', text: 'Bardzo proszę, tutaj jest dowód osobisty i dane pojazdu.', suspicionDelta: -5, officerHint: 'formal' },
  { id: 'pl_09', category: 'polite', text: 'Wyłączam radio i światła awaryjne, żebyśmy mogli spokojnie porozmawiać.', suspicionDelta: -6, officerHint: 'calm_reply' },
  { id: 'pl_10', category: 'polite', text: 'Czy mogę sięgnąć do schowka po dokumenty? Wolę najpierw zapytać.', suspicionDelta: -8, officerHint: 'calm_reply' },
  { id: 'pl_11', category: 'polite', text: 'Zawsze staram się szanować pracę policji — słucham uważnie.', suspicionDelta: -6, officerHint: 'calm_reply' },
  { id: 'pl_12', category: 'polite', text: 'Wiem, że robią Państwo swoje dla bezpieczeństwa na drodze.', suspicionDelta: -5, officerHint: 'calm_reply' },
  { id: 'pl_13', category: 'polite', text: 'Jeśli trzeba, zjadę jeszcze trochę bardziej na pobocze, żeby nie blokować pasa.', suspicionDelta: -6, officerHint: 'calm_reply' },
  { id: 'pl_14', category: 'polite', text: 'Tak jest, nie piję i nie prowadzę po alkoholu — zapraszam do badania.', suspicionDelta: -7, officerHint: 'formal' },
  { id: 'pl_15', category: 'polite', text: 'Proszę mnie poinformować, jakie kroki będziemy teraz wykonywać.', suspicionDelta: -4, officerHint: 'formal' },
  { id: 'pl_16', category: 'polite', text: 'Zgadzam się na spokojne sprawdzenie stanu technicznego pojazdu.', suspicionDelta: -6, officerHint: 'formal' },
  { id: 'pl_17', category: 'polite', text: 'Na przyszłość na pewno zwrócę na to większą uwagę, dziękuję za zwrócenie uwagi.', suspicionDelta: -6, officerHint: 'closing' },
  { id: 'pl_18', category: 'polite', text: 'Czy wystarczy, że podam numer PESEL do weryfikacji w systemie?', suspicionDelta: -4, officerHint: 'formal' },
  { id: 'pl_19', category: 'polite', text: 'Rozumiem konsekwencje i biorę odpowiedzialność za swój błąd.', suspicionDelta: -7, officerHint: 'calm_reply' },
  { id: 'pl_20', category: 'polite', text: 'Dziękuję za kulturalną kontrolę, Panie funkcjonariuszu.', suspicionDelta: -6, officerHint: 'closing' },

  // --- explain (20) ---
  { id: 'pl_21', category: 'explain', text: 'Przepraszam, zagapiłem się na nawigację i nie zauważyłem znaku.', suspicionDelta: -2, officerHint: 'warning_firm' },
  { id: 'pl_22', category: 'explain', text: 'Śpieszę się do pracy, miałem dziś opóźnienie — ale wiem, że to nie usprawiedliwienie.', suspicionDelta: -1, officerHint: 'warning_firm' },
  { id: 'pl_23', category: 'explain', text: 'Dopiero co wsiadłem do tego auta i jeszcze nie przyzwyczaiłem się do licznika.', suspicionDelta: 1, officerHint: 'formal' },
  { id: 'pl_24', category: 'explain', text: 'Nie zauważyłem, że przejechałem już znak terenu zabudowanego.', suspicionDelta: 0, officerHint: 'warning_firm' },
  { id: 'pl_25', category: 'explain', text: 'Jechałem z górki i auto samo nabrało prędkości, już zwalniałem.', suspicionDelta: 1, officerHint: 'formal' },
  { id: 'pl_26', category: 'explain', text: 'To samochód pożyczony od znajomego — nie wiedziałem o tej usterce.', suspicionDelta: 3, officerHint: 'suspicious' },
  { id: 'pl_27', category: 'explain', text: 'Myślałem, że światła dzienne włączyły się automatycznie z czujnika.', suspicionDelta: -2, officerHint: 'calm_reply' },
  { id: 'pl_28', category: 'explain', text: 'Wracam po bardzo długiej zmianie i po prostu na chwilę się rozkojarzyłem.', suspicionDelta: 0, officerHint: 'calm_reply' },
  { id: 'pl_29', category: 'explain', text: 'Jechałem tak płynnie, jak reszta kolumny przede mną.', suspicionDelta: 2, officerHint: 'warning_firm' },
  { id: 'pl_30', category: 'explain', text: 'Wiozę ważną rzecz dla rodziny i bardzo mi zależy na czasie.', suspicionDelta: 0, officerHint: 'warning_firm' },
  { id: 'pl_31', category: 'explain', text: 'Właśnie jechałem prosto do warsztatu, żeby to naprawić.', suspicionDelta: 1, officerHint: 'formal' },
  { id: 'pl_32', category: 'explain', text: 'Wyprzedzałem wolny pojazd i musiałem na chwilę przyspieszyć.', suspicionDelta: 0, officerHint: 'formal' },
  { id: 'pl_33', category: 'explain', text: 'Sprawdzam nowy tempomat i chyba ustawiłem go o trochę za wysoko.', suspicionDelta: 1, officerHint: 'warning_firm' },
  { id: 'pl_34', category: 'explain', text: 'Miałem dziś trudną sytuację prywatną i nie skupiłem się w stu procentach na drodze.', suspicionDelta: -2, officerHint: 'calm_reply' },
  { id: 'pl_35', category: 'explain', text: 'Żarówka musiała przepalić się dopiero po drodze — rano wszystko świeciło.', suspicionDelta: -1, officerHint: 'formal' },
  { id: 'pl_36', category: 'explain', text: 'Kierowca za mną siedział mi na zderzaku i chciałem mu ustąpić drogi.', suspicionDelta: -1, officerHint: 'calm_reply' },
  { id: 'pl_37', category: 'explain', text: 'Pierwszy raz jadę tą trasą i nie znałem dokładnych ograniczeń.', suspicionDelta: 0, officerHint: 'warning_firm' },
  { id: 'pl_38', category: 'explain', text: 'Musiałem gwałtownie ominąć dziurę w asfalcie — stąd taki manewr.', suspicionDelta: 0, officerHint: 'calm_reply' },
  { id: 'pl_39', category: 'explain', text: 'Naprawdę wydawało mi się, że jadę zgodnie z przepisami.', suspicionDelta: 1, officerHint: 'formal' },
  { id: 'pl_40', category: 'explain', text: 'Proszę wziąć pod uwagę, że mam czyste konto i rzadko dostaję mandaty.', suspicionDelta: -3, officerHint: 'calm_reply' },

  // --- rights (20) ---
  { id: 'pl_41', category: 'rights', text: 'Czy mogę prosić o podanie imienia, nazwiska, stopnia oraz jednostki?', suspicionDelta: 2, officerHint: 'formal' },
  { id: 'pl_42', category: 'rights', text: 'Chciałbym zobaczyć dokładny wynik pomiaru z urządzenia oraz czas wykonania.', suspicionDelta: 2, officerHint: 'formal' },
  { id: 'pl_43', category: 'rights', text: 'Czy urządzenie pomiarowe posiada aktualne świadectwo legalizacji?', suspicionDelta: 4, officerHint: 'formal' },
  { id: 'pl_44', category: 'rights', text: 'Na jakiej podstawie prawnej chcą Państwo przeprowadzić dalsze czynności?', suspicionDelta: 3, officerHint: 'formal' },
  { id: 'pl_45', category: 'rights', text: 'Czy mogę najpierw spokojnie zapoznać się z pouczeniem o moich prawach?', suspicionDelta: 1, officerHint: 'formal' },
  { id: 'pl_46', category: 'rights', text: 'Czy kamera nasobna jest włączona i rejestruje przebieg kontroli?', suspicionDelta: 2, officerHint: 'formal' },
  { id: 'pl_47', category: 'rights', text: 'Wolałbym otrzymać wszystko na piśmie, żebym mógł to dokładnie przeanalizować.', suspicionDelta: 2, officerHint: 'formal' },
  { id: 'pl_48', category: 'rights', text: 'Czy mogę nagrywać przebieg tej interwencji własnym telefonem?', suspicionDelta: 3, officerHint: 'formal' },
  { id: 'pl_49', category: 'rights', text: 'Proszę o okazanie zdjęcia lub nagrania z wideorejestratora.', suspicionDelta: 2, officerHint: 'formal' },
  { id: 'pl_50', category: 'rights', text: 'Czy mogę skorzystać z prawa do odmowy przyjęcia mandatu i wyjaśnić to w sądzie?', suspicionDelta: 4, officerHint: 'warning_firm' },
  { id: 'pl_51', category: 'rights', text: 'Proszę o zapisanie mojego oświadczenia w protokole kontroli.', suspicionDelta: 1, officerHint: 'formal' },
  { id: 'pl_52', category: 'rights', text: 'Czy mam obowiązek wysiadać z samochodu w tej sytuacji?', suspicionDelta: 2, officerHint: 'formal' },
  { id: 'pl_53', category: 'rights', text: 'Czy badanie alkomatem przeprowadzimy z użyciem nowego, zapakowanego ustnika?', suspicionDelta: 0, officerHint: 'formal' },
  { id: 'pl_54', category: 'rights', text: 'Z jakiego artykułu Kodeksu wykroczeń wynika ta kwalifikacja?', suspicionDelta: 2, officerHint: 'formal' },
  { id: 'pl_55', category: 'rights', text: 'Czy mogę zadzwonić do adwokata przed podjęciem decyzji?', suspicionDelta: 5, officerHint: 'suspicious' },
  { id: 'pl_56', category: 'rights', text: 'Proszę upewnić się, że w systemie CEPIK sprawdzają Państwo aktualne dane.', suspicionDelta: 1, officerHint: 'formal' },
  { id: 'pl_57', category: 'rights', text: 'Chciałbym poznać dokładną liczbę punktów karnych przypisaną do tego wykroczenia.', suspicionDelta: 0, officerHint: 'formal' },
  { id: 'pl_58', category: 'rights', text: 'Czy istnieje możliwość pouczenia zamiast mandatu, skoro to drobna sprawa?', suspicionDelta: -1, officerHint: 'calm_reply' },
  { id: 'pl_59', category: 'rights', text: 'Na pewno w tym miejscu nie było innego ograniczenia prędkości?', suspicionDelta: 2, officerHint: 'formal' },
  { id: 'pl_60', category: 'rights', text: 'Proszę o wydruk lub podsumowanie wyniku badania po zakończeniu.', suspicionDelta: 0, officerHint: 'formal' },

  // --- nervous (15) ---
  { id: 'pl_61', category: 'nervous', text: 'Przepraszam, aż się cały trzęsę — to moja pierwsza kontrola od dawna.', suspicionDelta: 3, officerHint: 'calm_reply' },
  { id: 'pl_62', category: 'nervous', text: 'Trochę się zestresowałem jak zobaczyłem koguty za sobą...', suspicionDelta: 2, officerHint: 'calm_reply' },
  { id: 'pl_63', category: 'nervous', text: 'O rany, naprawdę aż tak źle to wygląda? Zaraz dostanę zawału...', suspicionDelta: 4, officerHint: 'suspicious' },
  { id: 'pl_64', category: 'nervous', text: 'Przepraszam, serce mi bije jak szalone — już szukam dokumentów.', suspicionDelta: 3, officerHint: 'suspicious' },
  { id: 'pl_65', category: 'nervous', text: 'Błagam, nie zabierajcie mi prawa jazdy, potrzebuję auta codziennie!', suspicionDelta: 5, officerHint: 'warning_firm' },
  { id: 'pl_66', category: 'nervous', text: 'Nie wiem, jak ja to teraz zapłacę... mam naprawdę ciężki miesiąc.', suspicionDelta: 0, officerHint: 'calm_reply' },
  { id: 'pl_67', category: 'nervous', text: 'Kurczę, czy rodzice się o tym dowiedzą?', suspicionDelta: 3, officerHint: 'warning_firm' },
  { id: 'pl_68', category: 'nervous', text: 'Chyba zostawiłem portfel w domu, ale zaraz poszukam w telefonie...', suspicionDelta: 4, officerHint: 'suspicious' },
  { id: 'pl_69', category: 'nervous', text: 'Przepraszam, mówię szybko bo naprawdę stresują mnie niebieskie światła.', suspicionDelta: 2, officerHint: 'calm_reply' },
  { id: 'pl_70', category: 'nervous', text: 'Czy na pewno pójdzie to w punkty? Mam już ich trochę na koncie...', suspicionDelta: 4, officerHint: 'formal' },
  { id: 'pl_71', category: 'nervous', text: 'Mogę się napić łyka wody? Zaschnęło mi w gardle ze stresu.', suspicionDelta: 2, officerHint: 'calm_reply' },
  { id: 'pl_72', category: 'nervous', text: 'Nie chciałem żadnych kłopotów, przysięgam, że po prostu wyszło jak wyszło.', suspicionDelta: 3, officerHint: 'suspicious' },
  { id: 'pl_73', category: 'nervous', text: 'Aż mi ręce drżą przy odpinaniu pasa — dajcie mi sekundę.', suspicionDelta: 4, officerHint: 'suspicious' },
  { id: 'pl_74', category: 'nervous', text: 'Długo to jeszcze potrwa? Spóźnię się na ważne spotkanie...', suspicionDelta: 2, officerHint: 'warning_firm' },
  { id: 'pl_75', category: 'nervous', text: 'Wiem, że narobiłem sobie problemu... czy da się to jakoś łagodnie rozwiązać?', suspicionDelta: 1, officerHint: 'warning_firm' },

  // --- humor (10) ---
  { id: 'pl_76', category: 'humor', text: 'Czyli dziś nie wygram pucharu za wzorową jazdę, co?', suspicionDelta: 1, officerHint: 'calm_reply' },
  { id: 'pl_77', category: 'humor', text: 'Dobrze, że przynajmniej auto mam dziś czyste do zdjęcia na radarze.', suspicionDelta: 2, officerHint: 'warning_firm' },
  { id: 'pl_78', category: 'humor', text: 'Mój licznik chyba jest optymistą — albo ja trochę za bardzo!', suspicionDelta: 2, officerHint: 'calm_reply' },
  { id: 'pl_79', category: 'humor', text: 'Wiedziałem, że jak tylko pomyślę „ale pusta droga”, to się spotkamy.', suspicionDelta: 0, officerHint: 'calm_reply' },
  { id: 'pl_80', category: 'humor', text: 'Spokojnie, nie przewożę żadnych skarbów — najwyżej ciepłego kebaba na fotelu.', suspicionDelta: 1, officerHint: 'calm_reply' },
  { id: 'pl_81', category: 'humor', text: 'To przez ten silny wiatr w plecy — dodał mi z dwadzieścia koni!', suspicionDelta: 2, officerHint: 'warning_firm' },
  { id: 'pl_82', category: 'humor', text: 'Przynajmniej sprawdziłem, czy hamulce dobrze biorą — i biorą świetnie.', suspicionDelta: 2, officerHint: 'warning_firm' },
  { id: 'pl_83', category: 'humor', text: 'Czy za uśmiech i pełną współpracę przysługuje rabat na punkty?', suspicionDelta: 2, officerHint: 'warning_firm' },
  { id: 'pl_84', category: 'humor', text: 'Żona/dziewczyna nie uwierzy, że naprawdę zatrzymała mnie policja, a nie korki.', suspicionDelta: 0, officerHint: 'calm_reply' },
  { id: 'pl_85', category: 'humor', text: 'No dobra, przyznaję — to był najdroższy przejazd tym odcinkiem w tym roku.', suspicionDelta: 0, officerHint: 'closing' },

  // --- confrontational (15) ---
  { id: 'pl_86', category: 'confrontational', text: 'Z jakiej racji mnie zatrzymujecie? Inni jechali dużo szybciej!', suspicionDelta: 10, officerHint: 'warning_firm' },
  { id: 'pl_87', category: 'confrontational', text: 'Nie popełniłem żadnego wykroczenia, to jakaś pomyłka!', suspicionDelta: 8, officerHint: 'warning_firm' },
  { id: 'pl_88', category: 'confrontational', text: 'Nie macie poważniejszych spraw w mieście niż czepianie się kierowców?', suspicionDelta: 14, officerHint: 'warning_firm' },
  { id: 'pl_89', category: 'confrontational', text: 'Ten radar na pewno źle zmierzył, niemożliwe żebym tyle jechał!', suspicionDelta: 8, officerHint: 'suspicious' },
  { id: 'pl_90', category: 'confrontational', text: 'Wystawiajcie co chcecie, szkoda mojego czasu na gadanie.', suspicionDelta: 11, officerHint: 'warning_firm' },
  { id: 'pl_91', category: 'confrontational', text: 'Ja płacę podatki i na pewno nie zamierzam się z niczego tłumaczyć.', suspicionDelta: 13, officerHint: 'warning_firm' },
  { id: 'pl_92', category: 'confrontational', text: 'Czy nie widzicie, że jestem trzeźwy? Po co ta cała szopka z alkomatem?', suspicionDelta: 12, officerHint: 'suspicious' },
  { id: 'pl_93', category: 'confrontational', text: 'Od razu mówię, że tego mandatu na pewno nie przyjmę!', suspicionDelta: 9, officerHint: 'warning_firm' },
  { id: 'pl_94', category: 'confrontational', text: 'Nie będę się zgadzał na żadne wymyślone testy bez powodu.', suspicionDelta: 12, officerHint: 'suspicious' },
  { id: 'pl_95', category: 'confrontational', text: 'Zróbcie to szybko, bo nie zamierzam tu stać pół godziny.', suspicionDelta: 9, officerHint: 'warning_firm' },
  { id: 'pl_96', category: 'confrontational', text: 'Mój znajomy jest prawnikiem, zaraz się zdziwicie!', suspicionDelta: 11, officerHint: 'warning_firm' },
  { id: 'pl_97', category: 'confrontational', text: 'To jest bezsensowna kontrola i zwykłe nękanie kierowców.', suspicionDelta: 14, officerHint: 'suspicious' },
  { id: 'pl_98', category: 'confrontational', text: 'Nie mam zamiaru rozmawiać w takim tonie — proszę zmienić nastawienie.', suspicionDelta: 10, officerHint: 'warning_firm' },
  { id: 'pl_99', category: 'confrontational', text: 'Widzę, że po prostu musicie wyrobić dzienny limit mandatów.', suspicionDelta: 15, officerHint: 'warning_firm' },
  { id: 'pl_100', category: 'confrontational', text: 'Róbcie swoje i dajcie mi wreszcie święty spokój.', suspicionDelta: 11, officerHint: 'closing' },
];

// Dokładnie 100 gotowych, różnorodnych odpowiedzi funkcjonariusza
export const OFFICER_POLICE_STOP_PRESETS: OfficerPoliceStopPreset[] = [
  // --- greeting (15) ---
  { id: 'of_01', category: 'greeting', text: 'Dzień dobry, Wydział Ruchu Drogowego. Proszę wyłączyć silnik i przygotować dokumenty.' },
  { id: 'of_02', category: 'greeting', text: 'Policja, kontrola drogowa. Czy wie Pan, dlaczego został Pan zatrzymany?' },
  { id: 'of_03', category: 'greeting', text: 'Dzień dobry, proszę pozostać w pojeździe z rękami w widocznym miejscu.' },
  { id: 'of_04', category: 'greeting', text: 'Dobry wieczór, rutynowa kontrola drogowa oraz weryfikacja stanu trzeźwości.' },
  { id: 'of_05', category: 'greeting', text: 'Proszę zjechać nieco bliżej prawej krawędzi jezdni i włączyć światła awaryjne.' },
  { id: 'of_06', category: 'greeting', text: 'Wydział Ruchu Drogowego. Zatrzymujemy Pana w związku ze stwierdzonym wykroczeniem.' },
  { id: 'of_07', category: 'greeting', text: 'Dzień dobry, czy spożywał Pan dzisiaj alkohol lub inne środki odurzające?' },
  { id: 'of_08', category: 'greeting', text: 'Proszę obniżyć szybę całkowicie i zgasić silnik na czas czynności.' },
  { id: 'of_09', category: 'greeting', text: 'Dzień dobry, poproszę o numer PESEL lub dokument tożsamości do sprawdzenia.' },
  { id: 'of_10', category: 'greeting', text: 'Czynności są rejestrowane przez kamerę nasobną. Proszę o spokojną współpracę.' },
  { id: 'of_11', category: 'greeting', text: 'Zatrzymałem Pana z powodu stylu jazdy odbiegającego od przepisów ruchu drogowego.' },
  { id: 'of_12', category: 'greeting', text: 'Dobry wieczór, czy samochód należy do Pana, czy jest pożyczony?' },
  { id: 'of_13', category: 'greeting', text: 'Proszę ściszyć radio i zapoznać się z przyczyną zatrzymania.' },
  { id: 'of_14', category: 'greeting', text: 'Dzień dobry, dziękuję za sprawne zatrzymanie pojazdu we wskazanym miejscu.' },
  { id: 'of_15', category: 'greeting', text: 'Rozpoczynamy kontrolę drogową — proszę odpowiadać krótko i zgodnie z prawdą.' },

  // --- calm_reply (20) ---
  { id: 'of_16', category: 'calm_reply', text: 'Dziękuję za kulturę i współpracę — znacznie ułatwia to nam pracę.' },
  { id: 'of_17', category: 'calm_reply', text: 'Doceniam spokojne podejście, spokojnie przejdziemy przez wszystkie etapy.' },
  { id: 'of_18', category: 'calm_reply', text: 'Proszę się nie denerwować, jeśli wszystko jest w porządku, szybko Pan pojedzie dalej.' },
  { id: 'of_19', category: 'calm_reply', text: 'Rozumiem stres, ale to standardowa procedura bezpieczeństwa.' },
  { id: 'of_20', category: 'calm_reply', text: 'Dziękuję za szczerość, zawsze bierzemy taką postawę pod uwagę.' },
  { id: 'of_21', category: 'calm_reply', text: 'Tak, proszę spokojnie sięgnąć do schowka po dokumenty.' },
  { id: 'of_22', category: 'calm_reply', text: 'Rozumiem sytuację, ale nawet w pośpiechu trzeba pilnować bezpieczeństwa.' },
  { id: 'of_23', category: 'calm_reply', text: 'Oczywiście, może Pan napić się łyka wody — ale przed badaniem odczekamy chwilę.' },
  { id: 'of_24', category: 'calm_reply', text: 'Widać, że zależy Panu na wyjaśnieniu sprawy, sprawdźmy dokładnie system.' },
  { id: 'of_25', category: 'calm_reply', text: 'Cieszę się, że nie ma tu zbędnych emocji. Przejdźmy do formalności.' },
  { id: 'of_26', category: 'calm_reply', text: 'Faktycznie ma Pan do tej pory czystą kartotekę, sprawdzę czy możemy być łagodniejsi.' },
  { id: 'of_27', category: 'calm_reply', text: 'Żart dobry, ale przepisy pozostają przepisami — wracamy do kontroli.' },
  { id: 'of_28', category: 'calm_reply', text: 'Na szczęście nikt nie ucierpiał, to najważniejsze w tej sytuacji.' },
  { id: 'of_29', category: 'calm_reply', text: 'Dziękuję, że zapytał Pan zanim sięgnął do schowka — wzorowa reakcja.' },
  { id: 'of_30', category: 'calm_reply', text: 'Rozumiem, że droga mogła być nieznana, ale znaki obowiązują każdego.' },
  { id: 'of_31', category: 'calm_reply', text: 'Spokojnie, mamy czas — proszę odetchnąć i przygotować dane.' },
  { id: 'of_32', category: 'calm_reply', text: 'Pozytywne nastawienie zawsze pomaga przy podejmowaniu decyzji o karze.' },
  { id: 'of_33', category: 'calm_reply', text: 'Zdarza się każdemu zagapić, ważne żeby wyciągnąć wnioski na przyszłość.' },
  { id: 'of_34', category: 'calm_reply', text: 'Dziękuję za cierpliwość, weryfikacja w bazie zajmie tylko moment.' },
  { id: 'of_35', category: 'calm_reply', text: 'Gdyby wszyscy kierowcy reagowali tak spokojnie, drogi byłyby bezpieczniejsze.' },

  // --- formal (20) ---
  { id: 'of_36', category: 'formal', text: 'Weryfikuję dane kierującego oraz status uprawnień w bazie CEPIK.' },
  { id: 'of_37', category: 'formal', text: 'Pomiar został wykonany legalizowanym urządzeniem, świadectwo jest ważne.' },
  { id: 'of_38', category: 'formal', text: 'Okazuję Panu wynik pomiaru, czas rejestracji oraz dane pojazdu.' },
  { id: 'of_39', category: 'formal', text: 'Ustnik do alkomatu jest nowy i zapakowany fabrycznie, otwieram przy Panu.' },
  { id: 'of_40', category: 'formal', text: 'Proszę podać aktualny adres zamieszkania do celów ewidencyjnych.' },
  { id: 'of_41', category: 'formal', text: 'Stan polisy OC/AC i przeglądu technicznego sprawdzam w systemie UFG i CEPIK.' },
  { id: 'of_42', category: 'formal', text: 'Może Pan nagrywać interwencję, proszę jedynie nie utrudniać czynności służbowych.' },
  { id: 'of_43', category: 'formal', text: 'Przedstawiłem się na początku kontroli — powtórzę stopień i numer służbowy na życzenie.' },
  { id: 'of_44', category: 'formal', text: 'Ma Pan prawo odmówić przyjęcia mandatu — wówczas sprawę rozpozna sąd.' },
  { id: 'of_45', category: 'formal', text: 'Pana oświadczenie zostanie zaprotokołowane w dokumentacji z kontroli.' },
  { id: 'of_46', category: 'formal', text: 'Kwalifikacja czynu wynika bezpośrednio z przepisów Kodeksu wykroczeń.' },
  { id: 'of_47', category: 'formal', text: 'Na ten moment proszę pozostać w pojeździe, dam znać gdyby trzeba było wysiąść.' },
  { id: 'of_48', category: 'formal', text: 'Po zakończeniu badania otrzymuje Pan pełne podsumowanie wyniku oraz decyzji.' },
  { id: 'of_49', category: 'formal', text: 'Liczba punktów karnych jest określona ustawowo według aktualnego taryfikatora.' },
  { id: 'of_50', category: 'formal', text: 'Proszę nie odjeżdżać do momentu wyraźnego zakończenia kontroli.' },
  { id: 'of_51', category: 'formal', text: 'Sprawdzam jeszcze, czy na pojeździe nie ciążą żadne zastrzeżenia w KSIP.' },
  { id: 'of_52', category: 'formal', text: 'Wszystkie czynności prowadzimy zgodnie z ustawą o Policji oraz prawem o ruchu drogowym.' },
  { id: 'of_53', category: 'formal', text: 'Proszę o potwierdzenie, czy przedstawione dane w systemie są aktualne.' },
  { id: 'of_54', category: 'formal', text: 'Jeżeli kwestionuje Pan stan techniczny, sprawdzimy ogumienie i oświetlenie.' },
  { id: 'of_55', category: 'formal', text: 'Wpisuję zdarzenie do elektronicznego rejestru kontroli drogowych.' },

  // --- warning_firm (15) ---
  { id: 'of_56', category: 'warning_firm', text: 'Proszę obniżyć ton i odpowiadać rzeczowo — emocje Panu nie pomogą.' },
  { id: 'of_57', category: 'warning_firm', text: 'Przepisy obowiązują wszystkich uczestników ruchu, niezależnie od innych kierowców.' },
  { id: 'of_58', category: 'warning_firm', text: 'W tym momencie nie dyskutujemy o tym, kto jechał przed Panem — kontroluję Pana pojazd.' },
  { id: 'of_59', category: 'warning_firm', text: 'Pośpiech nie jest żadnym usprawiedliwieniem dla łamania limitów prędkości.' },
  { id: 'of_60', category: 'warning_firm', text: 'Proszę nie utrudniać kontroli — w przeciwnym razie rozszerzymy zakres czynności.' },
  { id: 'of_61', category: 'warning_firm', text: 'To nie jest kwestia żadnego „limitu mandatów”, tylko bezpieczeństwa pieszych i kierowców.' },
  { id: 'of_62', category: 'warning_firm', text: 'Jeśli nie zgadza się Pan z pomiarem, ma Pan pełne prawo wyjaśnić to w sądzie.' },
  { id: 'of_63', category: 'warning_firm', text: 'Nie będę powtarzał poleceń. Proszę stosować się do wskazówek patrolu.' },
  { id: 'of_64', category: 'warning_firm', text: 'Takie tłumaczenie słyszę codziennie — taryfikator jasno określa konsekwencje.' },
  { id: 'of_65', category: 'warning_firm', text: 'Proszę nie wywierać presji i poczekać na zakończenie procedury.' },
  { id: 'of_66', category: 'warning_firm', text: 'Ostrzegam, że dalsze lekceważenie poleceń skończy się dodatkowymi zarzutami.' },
  { id: 'of_67', category: 'warning_firm', text: 'Skoro sprawa ma trafić do sądu, zabezpieczymy pełny materiał dowodowy z radaru i kamery.' },
  { id: 'of_68', category: 'warning_firm', text: 'Wypadki nie biorą się znikąd — właśnie po to reagujemy na takie zachowanie.' },
  { id: 'of_69', category: 'warning_firm', text: 'Proszę przestać żartować w momencie, gdy omawiamy poważne wykroczenie.' },
  { id: 'of_70', category: 'warning_firm', text: 'Jeśli zależy Panu na szybkim zakończeniu, proszę po prostu współpracować.' },

  // --- suspicious (15) ---
  { id: 'of_71', category: 'suspicious', text: 'Zauważam u Pana wyraźne zdenerwowanie — wykonamy dodatkowo badanie alkomatem.' },
  { id: 'of_72', category: 'suspicious', text: 'Czy ma Pan w pojeździe coś, o czym powinienem wiedzieć przed dalszą kontrolą?' },
  { id: 'of_73', category: 'suspicious', text: 'Pana wypowiedzi nie do końca zgadzają się z tym, co pokazuje system CEPIK.' },
  { id: 'of_74', category: 'suspicious', text: 'Proszę spojrzeć na mnie — sprawdzamy reakcję źrenic i stan psychofizyczny.' },
  { id: 'of_75', category: 'suspicious', text: 'Wyczuwam silny stres lub niepokojące zachowanie. Zapraszam do badania trzeźwości.' },
  { id: 'of_76', category: 'suspicious', text: 'Kto jest właścicielem pojazdu i od kiedy ma Pan jego kluczyki?' },
  { id: 'of_77', category: 'suspicious', text: 'Skąd Pan jedzie o tej porze i czy brał Pan dziś jakiekolwiek leki?' },
  { id: 'of_78', category: 'suspicious', text: 'Wobec uzasadnionego podejrzenia przeprowadzimy również test śliny WipeAlyser.' },
  { id: 'of_79', category: 'suspicious', text: 'Odmowa badania alkomatem oznacza konieczność przewiezienia na Komendę Policji.' },
  { id: 'of_80', category: 'suspicious', text: 'Widzę drżenie rąk i unikający wzrok — proszę położyć ręce na kierownicy.' },
  { id: 'of_81', category: 'suspicious', text: 'Ten pojazd ma nieścisłości w dokumentacji. Proszę poczekać na potwierdzenie z dyżurnego.' },
  { id: 'of_82', category: 'suspicious', text: 'Jeśli faktycznie nie ma Pan nic do ukrycia, badanie potrwa dosłownie piętnaście sekund.' },
  { id: 'of_83', category: 'suspicious', text: 'Proszę dmuchać równo i bez przerywania, aż urządzenie wyda sygnał dźwiękowy.' },
  { id: 'of_84', category: 'suspicious', text: 'Przypominam, że próba wprowadzenia funkcjonariusza w błąd tylko pogarsza sytuację.' },
  { id: 'of_85', category: 'suspicious', text: 'Wszelkie próby „dogadania się” traktujemy jak przestępstwo z art. 229 KK.' },

  // --- closing (15) ---
  { id: 'of_86', category: 'closing', text: 'Wszystkie czynności zostały zakończone. Dziękuję za współpracę i szerokiej drogi.' },
  { id: 'of_87', category: 'closing', text: 'Tym razem kończymy na pouczeniu — proszę jednak naprawdę zwolnić!' },
  { id: 'of_88', category: 'closing', text: 'Oto podsumowanie mandatu. Proszę podjąć decyzję: przyjęcie albo skierowanie do sądu.' },
  { id: 'of_89', category: 'closing', text: 'Przyjąłem odmowę — wszystkie dowody trafią do właściwego sądu rejonowego.' },
  { id: 'of_90', category: 'closing', text: 'Proszę zapiąć pasy, włączyć światła i bezpiecznie włączyć się do ruchu.' },
  { id: 'of_91', category: 'closing', text: 'Mam nadzieję, że to ostatnia nasza rozmowa na poboczu w tym roku.' },
  { id: 'of_92', category: 'closing', text: 'Dokumenty sprawdzone — oddaję wszystko i życzę spokojnej dalszej jazdy.' },
  { id: 'of_93', category: 'closing', text: 'Mandat kredytowany należy opłacić w terminie ustawowym.' },
  { id: 'of_94', category: 'closing', text: 'Proszę niezwłocznie usunąć usterki techniczne przed dalszym użytkowaniem auta.' },
  { id: 'of_95', category: 'closing', text: 'Kontrola zakończona. Może Pan odjechać po wyłączeniu naszych sygnałów.' },
  { id: 'of_96', category: 'closing', text: 'Proszę pamiętać o limicie 24 punktów karnych — jazda ostrożniejsza wyjdzie taniej.' },
  { id: 'of_97', category: 'closing', text: 'Dziękuję za kulturalną rozmowę mimo trudnej sytuacji.' },
  { id: 'of_98', category: 'closing', text: 'W razie pytań do mandatu wszystkie dane znajdzie Pan na wydruku dokumentu.' },
  { id: 'of_99', category: 'closing', text: 'Z uwagi na poważne naruszenie dalsza jazda jest niemożliwa — zabezpieczamy pojazd.' },
  { id: 'of_100', category: 'closing', text: 'Życzę bezpiecznej podróży i rozwagi za kierownicą.' },
];

export function pickOfficerPresetReply(
  hint: OfficerStopPresetCategory,
  seed: number
): OfficerPoliceStopPreset {
  const pool = OFFICER_POLICE_STOP_PRESETS.filter((o) => o.category === hint);
  const targetPool = pool.length > 0 ? pool : OFFICER_POLICE_STOP_PRESETS;
  return targetPool[Math.abs(Math.floor(seed)) % targetPool.length];
}
