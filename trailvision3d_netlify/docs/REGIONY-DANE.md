# Przygotowanie danych kolejnych regionów

Historyczny etap Sudetów poniżej dotyczy przygotowania offline i nie aktywuje całych Sudetów. Tatry oraz polskie Bieszczady mają osobną integrację opisaną w `TATRY-BIESZCZADY.md`. Surowe PBF i baza SQLite pozostają poza `public/` i poza repozytorium. Nie są pobierane podczas otwierania mapy, budowania Cloudflare ani testów CI.

## Powtarzalny proces offline

W osobnym środowisku Python zainstaluj `tools/region-preparation-requirements.txt`. Następnie, z katalogu aplikacji, podając własne ścieżki poza `public/`:

```sh
python tools/download_region_sources.py --config tools/regions/sudety.json --output /path/to/sources
python tools/prepare_region_osm.py --config tools/regions/sudety.json --inputs /path/to/sources --output /path/to/new-staging
python tools/audit_region_osm.py /path/to/new-staging
```

Folder wynikowy przygotowania musi być nowy. Pobieranie zapisuje SHA-256, rozmiary, źródłowe adresy i czas pobrania. Ponowne użycie pliku wymaga zgodności z zapisaną sumą. Przygotowanie wymaga jednakowych znaczników replikacji OSM wszystkich wejść; nie miesza wycinków z różnych stanów danych. Adresy `latest` zmieniają zawartość — konkretny zestaw identyfikują manifest i zachowane pliki o podanych sumach, nie sama nazwa URL.

## Co zachowujemy

- Tożsamość węzłów OSM, także na granicach państw i wycinków. Identyczne współrzędne różnych węzłów nie tworzą nowego skrzyżowania.
- Kolejność węzłów drogi. Brakujący węzeł przerywa połączenie; jego sąsiadów nie łączymy prostą linią.
- Kierunki `oneway:foot` i ograniczenia dostępu. Oznaczenie drogi kolorem szlaku nie przywraca wykluczonego połączenia. Warunkowe ograniczenia są wykluczane zachowawczo; to jeszcze nie obsługa sezonów ani bieżących zamknięć.
- Relacje piesze i kolory, w tym relacje zagnieżdżone. Cykle nie powodują nieskończonego przetwarzania. Nierozwiązane relacje są raportowane.
- Pełne, nieupraszczane połączenia. Osobno audytujemy rozmiar i możliwość dopasowania do formatu działającej aplikacji.

Nowy proces stosuje jawne zasady ruchu pieszego i nie scala starego katalogu do nowego wycinka. Obecne dane produkcyjne nie są przez niego nadpisywane. Zmiana procesu przygotowania nie oznacza jeszcze zatwierdzenia nowej sieci do użytku.

## Wyniki i ograniczenia

`source-manifest.json` zawiera źródła, sumy, znacznik czasu i liczniki. `connectivity-audit.json` opisuje spójność, próby połączeń i wielkości tablic. Czas algorytmu w SciPy jest pomiarem offline, a liczba bajtów tablic nie jest pomiarem pamięci przeglądarki. Test połączenia nie potwierdza dostępności szlaku w terenie ani jakości proponowanej wycieczki.

Roboczy prostokąt `[14.4,49.65,18.1,51.1]` obejmuje też otoczenie gór i niziny. Audyt punktów nie dowodzi kompletności każdego pasma. Przed aktywacją potrzebne są przegląd zasięgu, wysokości, ograniczeń, katalogów miejsc, warstw oraz test wydajności i długich tras w przeglądarce.

## Przebieg z 20.10.2026

Ten historyczny audyt wykonano według zasad dostępu v1. Nowsze zasady v2 uwzględniają również lokalne drogi tertiary bez zakazu ruchu pieszego oraz wykluczają motorroad=yes; wcześniejszych statystyk Sudetów nie przeliczano.

Dziesięć wycinków (1 104 470 229 bajtów PBF) ma wspólny znacznik OSM `2026-10-18T20:25:06Z`. Otrzymano 5 126 231 węzłów uczestniczących w połączeniach oraz 10 631 370 skierowanych krawędzi. Największy słabo spójny komponent obejmuje 3 477 367 węzłów; pozostałych komponentów nie należy automatycznie uznawać za dostępne połączenia z główną siecią.

Osiem prób zakończyło się znalezieniem połączenia: Świeradów–Stóg, Szrenica–Śnieżka, Śnieżka–Wielka Sowa, Szczeliniec–Śnieżnik, Śnieżnik–Pradziad, Pradziad–Biskupia Kopa, Oybin–Świeradów oraz Świeradów–Prudnik. Wszystkie te ścieżki mieszczą się w limicie 12 000 oryginalnych punktów. To test sieci pieszej, nie wyznaczenie przebiegu Głównego Szlaku Sudeckiego ani zalecenie przejścia tych odległości podczas jednej wycieczki.

Jeden graf wymagałby 291 615 836 bajtów samych tablic roboczych. Tablice współrzędnych, celów krawędzi i pochodnych długości przekraczają obecne limity walidatora. Ta liczba nie obejmuje struktur wyszukiwania, przejściowych buforów, mapy ani interfejsu.

Audyt podziału na komórki 0,5° wskazał 23 niepuste części i 7574 skierowane połączenia między częściami. Przypisanie według węzła początkowego zachowało wszystkie krawędzie; osobno policzono graniczne węzły docelowe. Największa pojedyncza tablica części ma 6 577 632 bajty. Wszystkie badane części mieszczą się w limicie tablic, ale nie jest to pomiar zużycia pamięci całego planera.

Podział jest na etapie audytu. Kolejny etap to zapis paczek części, ładowanie na żądanie i algorytm wyznaczający trasy między nimi z zachowaniem globalnych identyfikatorów OSM. Następnie potrzebne są wysokości, katalogi miejsc i warstwy wizualne. Statystyki zagnieżdżonych relacji obejmują też nierozwiązane odwołania; kolory wymagają przeglądu przed aktywacją.

Szczegółowe wyniki: `tools/regions/sudety-sources-2026-10-20.json` i `tools/regions/sudety-audit-2026-10-20.json`. Pliki te są raportem przygotowania, a nie nową warstwą mapy. Surowe dane i SQLite zachowano lokalnie poza aplikacją.

## Źródła i testy

Dane OSM: © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), pobrane z [Geofabrik](https://download.geofabrik.de/europe.html). Warunki udostępnienia pochodnej bazy trzeba zachować również przy późniejszym publikowaniu paczek regionalnych. Nie dotyczą one automatycznie kodu aplikacji.

Odczyt PBF: [PyOsmium](https://osmcode.org/pyosmium/) (narzędzie offline na BSD-2-Clause). Testy zasad budowania sieci używają samej biblioteki standardowej Python i są częścią `npm run check`. Nie wymagają pobierania PBF ani instalowania narzędzi GIS w CI.

Po zainstalowaniu zależności offline dodatkowy test rzeczywistego importera i podziału uruchamia `python -m unittest discover -s tools -p test_region_osm_integration.py`. Te dwa testy wymagają PyOsmium i NumPy; nie są częścią CI bez narzędzi GIS.
