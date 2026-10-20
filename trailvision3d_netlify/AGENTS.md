# TRAILVISION — instrukcje pracy w aplikacji

## Projekt

To aplikacja Vite + TypeScript + Cesium dla Karkonoszy i Gór Izerskich. W repozytorium GitHub aplikacja leży w `trailvision3d_netlify/`; ten plik dotyczy tego folderu. Zachowaj polski interfejs i istniejące funkcje planowania, modeli, GPX, Moich tras oraz terenu 3D.

## Zasady zmian

- Najpierw odtwórz zgłoszony błąd lub ustal jego przyczynę w kodzie. Zrób małą, kompletną zmianę i odpowiedni test regresji, jeśli dotyczy zachowania aplikacji. Nie rozbudowuj interfejsu przy drobnej poprawce.
- Pracuj na aktualnym checkoutcie repozytorium. Gdy repozytorium zostanie podłączone, rób zmiany na osobnej gałęzi; ustal bazę z istniejącej konfiguracji, nie zgaduj nazwy. Nie resetuj zmian użytkownika i nie nadpisuj zdalnej historii.
- Nie dodawaj `node_modules/`, `dist/`, lokalnych plików `.env*` ani tokenów do Git. `.env.example` może pozostać w repozytorium. Nie wypisuj wartości tokenów. Nie podmieniaj istniejącej konfiguracji Cloudflare bez potrzeby wynikającej z zadania.
- Duże dane i modele w `public/` są częścią aplikacji. Nie usuwaj ich podczas aktualizacji. Każdy publikowany plik musi mieścić się w limicie sprawdzanym przez projekt.
- Planowanie korzysta z lokalnego grafu i Workera, bez zapytań Overpass przy każdym starcie. Zmiana regionu/grafu wymaga zgodnych manifestów i sum kontrolnych. Nie upraszczaj grafu routingu w celu przyspieszenia wyświetlania szlaków.
- Szlaki są domyślnie wyłączone i ładowane na żądanie. Zachowaj budżety geometrii, anulowanie opóźnionych operacji i zwalnianie warstwy. Nie zastępuj tego tysiącami Entity.
- Biblioteka tras ma format 3 (plany oraz pełne ślady GPX) i odczytuje też formaty 1 i 2. Zachowaj harmonogram, zgodność starszych zapisów, limit 50 planów i ochronę przed duplikatami. Nie kasuj danych biblioteki w ramach testu bezpośrednio na stronie produkcyjnej.
- Brak danych wysokości jest stanem nieznanym, nie zerowym przewyższeniem. Czas i godziny dotarcia są szacunkami. Nie opisuj mapy jako posiadającej teren 3D, jeśli provider wysokości nie został sprawdzony.

## Weryfikacja

Uruchamiaj polecenia w tym folderze, z Node.js 22:

- `npm ci` — odtworzenie zależności na świeżym checkoutcie.
- `npm run dev -- --host 127.0.0.1` — lokalny podgląd.
- `npm run check` — testy, strict TypeScript, weryfikacja danych, build, raport paczek i próba skompilowanego Workera.
- `npm run preview -- --host 127.0.0.1` — sprawdzenie skompilowanego dist.

Dla zmian UI sprawdź właściwy przebieg w przeglądarce, także przy 390×844 oraz krótkim/poziomym ekranie, jeśli zmiana może go dotyczyć. Test rozmiaru okna nie jest testem fizycznego telefonu. Scenariusz prób użytkowników: `docs/TESTY-BETA-5.9.2.md`.

Nie wyłączaj kontroli typów ani ostrzeżeń o rozmiarach, aby uzyskać zielony wynik. Raport `dist/bundle-report.json` opisuje bajty, nie FPS/RAM. Nie twierdź, że wykonano pomiar lub test przeglądarkowy, jeśli sprawdzono tylko adapter Node.

## Wydania i raportowanie

Aktualizuj wersję produktu tylko przy rzeczywistym wydaniu: `package.json`, `package-lock.json`, `public/release.json`, tytuł aplikacji `mapa/index.html` (strona główna `index.html` ma tytuł SEO bez numeru wydania) i wersję raportu w `src/performancePanel.ts`. Liczby testów i flagi weryfikacji mają odpowiadać wykonanym sprawdzeniom.

Używaj Git/PR do przeglądu zmian; ZIP twórz na żądanie lub jako uzgodniony sposób dostarczenia. W opisie podaj problem, zmianę, sprawdzenia oraz materialne ograniczenia. Do użytkownika pisz krótko po polsku i jasno oddziel przygotowane pliki od zmian wysłanych na GitHub lub wdrożonych.

## Publiczne strony i SEO

- Strona główna i katalog są statycznym HTML; silnik Cesium ładuje się dopiero w `/mapa/`. Nie przenoś go do zależności strony głównej.
- `site/render.mjs` i `site/catalog.mjs` są źródłem 16 stron. Po zmianie strony głównej uruchom `node tools/build_site.mjs --source-home`. Build generuje pełny katalog, sitemap, robots i 404.
- Dystanse w `site/routes.json` obliczono na grafie z lokalnych danych. Po zmianie grafu/katalogu przelicz `node tools/prepare_site_routes.mjs`. Nie wymyślaj przewyższeń, czasu, audytu terenowego ani statusu otwarcia.
- Zachowaj id PWA `/`, scope `/` i klucz zapisów lokalnych przy zmianie ścieżki startowej. Starsze adresy pages.dev pozostają dostępne ze względu na dane przypisane do origin.
- `tools/check_site.mjs` sprawdza zbudowane strony i budżety. Search Console i rzeczywista indeksacja to osobna weryfikacja, nie wynik testów Node.
