# TRAILVISION — atlas i planer tras 3D

Aplikacja Vite + TypeScript + Cesium dla Karkonoszy i Gór Izerskich (Polska i Czechy). Zawiera statyczną stronę główną i katalog tras oraz osobny planer pod `/mapa/`. Wersja aplikacji pochodzi z `package.json`; ten sam numer trafia do GPX i raportów diagnostycznych. `public/release.json` pozostaje metadanymi ostatniego wydania, a nie bieżącym wynikiem CI.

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

Stan punktów z przeglądu kodu: `AUDYT-TECHNICZNY.md`. Pełne mapy offline, wysokości zapisane w grafie, nowy dostawca podkładu, konta i synchronizacja nie są częścią tej zmiany. Pilot nowych map jest odłożony i pozostaje osobną gałęzią.
