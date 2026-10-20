# TRAILVISION — atlas i planer tras 3D

Aplikacja Vite + TypeScript + Cesium dla Karkonoszy, Gór Izerskich, Tatr i polskich Bieszczadów. Zawiera statyczną stronę główną i katalog tras oraz osobny planer pod `/mapa/`. Wersja aplikacji pochodzi z `package.json`; ten sam numer trafia do GPX i raportów diagnostycznych. `public/release.json` pozostaje metadanymi ostatniego wydania, a nie bieżącym wynikiem CI.

## Układ projektu

- `src/` — aplikacja, planer i Worker tras.
- `site/`, `mapa/`, `index.html` — źródła publicznych stron i wejścia do mapy.
- `public/` — pliki publikowane bezpośrednio: dane, zdjęcia, ikony i używany model Śnieżki.
- `regional-sources/`, `elevation-sources/` — zweryfikowane pakiety potrzebne do odtwarzania danych podczas budowania; nie są zbędnymi kopiami.
- `server/`, `functions/` — usługi pogody i komunikatów Cloudflare Pages.
- `tools/`, `tests/` — przygotowanie danych, kontrola budowania i testy.
- [docs/](docs/README.md) — dokumentacja techniczna, instrukcje i historia wydań; materiały projektowe w `docs/design/`.

Folder aplikacji zachowuje nazwę `trailvision3d_netlify`, ponieważ jest ustawiony jako katalog główny budowania w Cloudflare. Zmiana tej nazwy wymagałaby osobnej aktualizacji hostingu.

## Praca lokalna

Wymagany Node.js 22. Uruchom `npm ci`, a następnie `npm run dev -- --host 127.0.0.1`. `VITE_CESIUM_TOKEN` ustaw lokalnie lub w odpowiednim środowisku Cloudflare; nie zapisuj tokenów w repozytorium. Brak działającego dostawcy terenu oznacza brak wysokości, a nie zerowe przewyższenie.

- `npm run check`: testy, strict TypeScript, kontrola danych, build, SEO, skompilowany Worker i funkcje Pages.
- `npm run preview -- --host 127.0.0.1`: podgląd skompilowanego `dist`.
- `npm run prepare:data`: przygotowanie danych binarnych planera i katalogów nawierzchni z istniejących danych OSM. Bez API i kluczy. Uruchamiane automatycznie przed dev, testami i kontrolą typów.
- `node tools/check_built_worker.mjs --tamper`: sprawdzenie odrzucenia uszkodzonego pliku sieci.

Liczba testów i wyniki są w bieżącym wyjściu `npm run check` oraz GitHub Actions. Testy adapterów DOM/Cesium nie są testami przeglądarki. Symulowany rozmiar ekranu nie zastępuje fizycznego telefonu.

## Dane i wydajność

Źródłowe części grafu `public/data/routing-*.json` i katalogi OSM pozostają wersjonowane. Generator zachowuje wszystkie współrzędne i skierowane połączenia w zwartej reprezentacji CSR. Współrzędne koduje jako liczby całkowite tylko po sprawdzeniu dokładnego odtworzenia każdej wartości; dla bardziej precyzyjnego źródła zachowuje Float64. Koszty połączeń liczy Worker i opcjonalnie zapamiętuje.

Cztery skompresowane pliki sieci powstają przy budowie. `routing-binary.json` wiąże je z wersją i sumami źródeł. Przeglądarka sprawdza sumy także po odczycie z IndexedDB. Uszkodzony cache jest naprawiany pobraniem danych; odmowa dostępu do pamięci nie blokuje planowania. Cache jest ograniczany do aktualnego kompletu. To pamięć podręczna grafu, nie pełny tryb offline.

`Content-Encoding: gzip` dla `routing-csr-*.bin.gz` jest wymagany: ustawiają go `public/_headers` na Cloudflare oraz wtyczka `tools/runtime_data_headers.mjs` w lokalnym Vite. Przy innym hostingu należy zachować tę konfigurację. Generowane pliki są ignorowane w Git i odtwarzane podczas budowy.

Szlaki i nawierzchnie są domyślnie wyłączone. Obie warstwy mają dobór obszaru/LOD, limit 12 000 wierzchołków, anulowanie nieaktualnych operacji i zbiorcze renderowanie. Nawierzchnie pokazują wyłącznie jawne tagi OSM; z daleka jest to próbka przeglądowa, a nie pełna siatka dróg. Widok lokalny pobiera dokładniejszy katalog na żądanie. Wyłączenie warstwy zwalnia jej katalog i geometrię. Oryginalny graf tras nie jest upraszczany.

Mapa renderuje na żądanie; odtwarzanie uruchamia dodatkową animację tylko podczas ruchu. Stała część profilu wysokości jest rasteryzowana raz i używana ponownie przy przesuwaniu kursora. Raporty FPS i sterty JS nie opisują całego RAM/GPU. Ostrzeżenia Vite o wielkości Cesium pozostają widoczne.

## Zapisane trasy i GPX

Biblioteka ma format 3 i czyta formaty 1/2. Zachowuje pełne ślady do 12 000 punktów, plany, harmonogram i ochronę przed duplikatami; nie usuwa danych podczas aktualizacji. Zapis jest lokalny dla przeglądarki i adresu strony. Przed zmianą urządzenia lub czyszczeniem danych pobierz kopię JSON/GPX. Biblioteka nadal używa localStorage; pełna migracja do IndexedDB jest osobnym etapem.

Podejścia/zejścia importowanego GPX są filtrowane oknem odległości 50 m z progiem 2 m. Okno zwęża się przy końcach, aby zachować krótkie podejścia. Oryginalne punkty i wysokości pozostają zapisane. Historyczne statystyki nie są automatycznie migrowane. Planowanie preferuje połączoną sieć w promieniu 250 m, zachowując kierunkowość i rzeczywiste przerwy w sieci.

## Cloudflare Pages

Repozytorium przechowuje aplikację w historycznie nazwanym folderze `trailvision3d_netlify/`; nie zmieniaj tej ścieżki bez aktualizacji konfiguracji hostingu. Aktualna platforma to Cloudflare Pages: `npm run build`, wynik `dist`, funkcje w `functions/api/`. W tym repozytorium nie ma aktywnej konfiguracji Netlify. Preview i Production mają niezależne zmienne środowiskowe.

Publiczne strony powstają z `site/render.mjs` i `site/catalog.mjs`. Cesium ładuje się dopiero w `/mapa/`; nie dodawaj go do strony głównej. Zachowaj identyfikator/scope PWA `/`, klucze zapisów oraz stare adresy ze względu na pamięć lokalną użytkowników.

## Pozostałe prace

Stan punktów z przeglądu kodu: [audyt techniczny](docs/AUDYT-TECHNICZNY.md). Pełne mapy offline, konta i synchronizacja pozostają osobnymi etapami. Pilot nowych map jest odłożony i pozostaje osobną gałęzią. Wysokości sieci są już dostępne w planerze; szczegóły poniżej oraz w dokumentacji regionów.


## Wysokości sieci tras

Dla wszystkich 588 693 węzłów przygotowano fizyczne wysokości EGM2008 z Copernicus GLO-30 Public (DSM, wydanie 2021). Profil jest szacunkiem powierzchni wraz z roślinnością/zabudową. Rozdzielczość około 30 m, nie dokładność zapisu 0,1 m. Nie jest to nowy provider terenu 3D ani pełny offline.

`elevation-sources/index.json` wiąże dane z wersją, liczbą węzłów i hashami grafu. Małe pliki base64 zawierają jeden pakiet gzip (1 512 209 B). `prepare:data` sprawdza sumy części oraz rozpakowanych danych i generuje ignorowane `public/data/routing-elevations.json` i `routing-csr-elevation-*.bin.gz`. Budowanie Cloudflare nie kontaktuje się z Copernicus, nie wymaga Pythona ani klucza. W przeglądarce pakiet pobierany jest dopiero przy korzystaniu z planera, w Workerze, i trafia do oddzielnego zweryfikowanego cache IndexedDB. W razie niedostępności pakietu nadal działa wyznaczanie trasy i dotychczasowe pobranie wysokości Cesium.

Profil/GPX używają H (EGM2008). Czwarta współrzędna wewnętrznego planu to N (geoid), wyłącznie dla ustawienia kamery h = H + N przy braku wysokości kafelka. Nie zmienia kosztów routingu ani dystansów. Statystyki planu stosują wygładzanie 50 m / próg 2 m. Nie zmieniono wysokości importowanych GPX ani schematu Moich tras.

Przygotowanie nowych źródeł jest oddzielnym zadaniem offline: Python z numpy i rasterio; pobrać adresy DEM_URL/GEOID_URL z tools/prepare_graph_elevations.py jako dem.tif i geoid.tif, uruchomić ten skrypt z --cache, potem tools/test_graph_elevation_sampling.py. Skrypt odrzuca niepełne pokrycie i niewłaściwe zakresy regionalne; rozszerzenie regionu wymaga nowych źródeł i walidacji. Nie wypełnia braków zerami. Pochodzenie, hashe źródeł i parametry rastrów zapisuje index.json. Warunki dalszej dystrybucji: public/data/elevation-license.txt. Oficjalne źródła i ograniczenia: [wysokości tras](docs/WYSOKOSCI-TRAS.md).


## Czas i prędkość podglądu

Jedno obliczenie czasu w walkingTime.mjs: dystans, podejścia, zejścia i trzy tempa. Przerwy doliczane osobno. Szczegóły i ograniczenia: [czas i animacja](docs/CZAS-I-ANIMACJA.md). Propozycje korzystają z gotowych wysokości i tego samego profilu co planer. Opcjonalne schedule.pace zachowuje zgodność kopii biblioteki. Animacja jest niezależna: domyślnie 150 s na ślad, zakres ×1–×16; ustawienie tempa marszu jej nie zmienia.
