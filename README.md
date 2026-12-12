# Kapitał Życia (Real Life RPG Simulator)

Kompletny, zaawansowany symulator dorastania, życia, pracy, motoryzacji, finansów i relacji w Polsce od 17. roku życia, stworzony w React 19, TypeScript, Tailwind CSS, Vite, Express i Gemini API.

---

## 🚀 Jak uruchomić projekt na innym koncie Google AI Studio

### Metoda 1: Nowy projekt w Google AI Studio (Zalecana)
1. Zaloguj się na swoje drugie konto w **Google AI Studio** (sekcja *Build* / *Applets*).
2. Utwórz nowy projekt (React + TypeScript + Vite / Full-stack Node.js).
3. Rozpakuj zawartość tego archiwum ZIP bezpośrednio do głównego katalogu nowego projektu (zastępując pliki startowe).
4. Wszystkie zależności są zdefiniowane w `package.json`. AI Studio zainstaluje je automatycznie lub wpisz w terminalu:
   ```bash
   npm install
   ```
5. Podłącz swój klucz **GEMINI_API_KEY** w panelu **Settings > Secrets** (wymagany do inteligentnego czatu z rodzicami, AI doradców OLX/Banku oraz automatycznego wycinania zdjęć aut z plansz).
6. Uruchom aplikację:
   ```bash
   npm run dev
   ```

### Metoda 2: Uruchomienie lokalne (Node.js na własnym komputerze)
1. Upewnij się, że masz zainstalowany Node.js (wersja >= 20.x).
2. Wypakuj archiwum ZIP do wybranego folderu.
3. W terminalu przejdź do folderu i zainstaluj pakiety:
   ```bash
   npm install
   ```
4. Skopiuj `.env.example` do pliku `.env` i wpisz swój klucz Gemini:
   ```env
   GEMINI_API_KEY=twoj_klucz_gemini
   PORT=3000
   ```
5. Uruchom serwer developerski:
   ```bash
   npm run dev
   ```
6. Otwórz w przeglądarce: `http://localhost:3000`

---

## 🔑 Wymagane Klucze API i Zmienne Środowiskowe

| Zmienna | Wymagana? | Opis |
|---------|-----------|------|
| `GEMINI_API_KEY` | **Tak (dla funkcji AI)** | Klucz do modeli Gemini (`gemini-4-hydrogen`, `gemini-3.1-flash-lite-image`). Używany w `server.ts` po stronie backendu (bezpieczny, niewidoczny dla klienta). |
| `PORT` | Opcjonalna (domyślnie `3000`) | Port serwera Express. |
| Firebase Firestore | Opcjonalna | Konfiguracja w `firebase-applet-config.json` oraz `firestore.rules`. Projekt działa w pełni lokalnie ze stanem w `localStorage` (3 sloty zapisu) oraz posiada opcjonalną synchronizację w chmurze. |

---

## 🎮 Pełna Zawartość i Systemy Gry

- **Codzienne życie i rozwój:** Wiek od 17 lat (pełnoletność po 18. urodzinach), relacje z rodzicami (interaktywny Messenger AI), zaufanie, kieszonkowe, szkoła, oceny, MORD (egzaminy na prawo jazdy kat. B i C), przychodnia zdrowia i leki Rx.
- **System Uzależnień:** Pasek uzależnienia (0–100%) z dynamicznymi wskazówkami, wpływ kasyna, alkoholu, nikotyny i substancji ulicznych, detoks w szpitalu miejskim.
- **Pojazdy i Transport:**
  - Salony samochodowe 3D (Lamborghini, Ferrari, Porsche, Rolls-Royce, Maserati, Toyota i inne).
  - Giełda OLX z negocjacjami AI z właścicielami aut.
  - Wynajem i leasing aut (zniesiony wymóg wieku dla aut zwykłych, zachowany wiek dla luksusowych > 600 000 zł).
  - Autostop, wybór siedzenia pasażera, jazda z kierowcą, Uber, transport kurierski i kariera kierowcy tira (TIR Freight).
  - Kradzieże pojazdów, pościgi policyjne, dziupla samochodowa i rozbieranie na części.
  - Automatyczny importer plansz i wycinanie perspektyw samochodów do przezroczystych PNG z wykrywaniem przez AI.
- **Praca i Finanse:**
  - Prace dorywcze (Żabka, ulotki) oraz pełnoetatowe kariery (korporacja, IT, logistyka, własny biznes).
  - Pełny system bankowy: konta bieżące i oszczędnościowe, system AML, wiarygodność BIK, kredyty, giełda i fundusze ETF.
- **Kasyno 18+:**
  - Automaty / Sloty z unikalnymi motywami, dźwiękami i Jackpotem.
  - Gry stołowe: Ruletka, Blackjack.
- **Prawo i Sprawiedliwość:**
  - Policja, mandaty, punkty karne, kontrole drogowe, nakazy przeszukania domu, 7-etapowa procedura aresztowania, adwokaci, sądownictwo i odsiadka w więzieniu.
- **Mieszkania i Nieruchomości:**
  - Mieszkanie z rodzicami, wyprowadzka, portale Domy.pl, wynajem kawalerek, apartamentów oraz ryzyko bezdomności.
- **Smartfon z Ekosystemem Aplikacji:**
  - Bank Polski, OLX Samochody, Domy.pl, Instagram (KapitałGram), MORD Egzaminy, mSąd, Uber Driver, Zdrowie NFZ, Aparat i Galeria zdjęć.
- **Zapisy Gry (3 Sloty):**
  - Trzy niezależne sloty zapisu z możliwością eksportu/importu do plików JSON oraz pełnego backupu.
