# Odkryj Sudety — etap przygotowania, 26.10.2026

## Wynik

Przygotowano od nowa cztery niezależne grafy piesze z zachowanych plików PBF
Geofabrik. Wszystkie źródła mają wspólny znacznik OSM **18.10.2026 20:25:06 UTC**.
To data danych, nie bieżąca informacja o otwarciu szlaków.

| Obszar | Węzły routingu | Skierowane krawędzie | Sprawdzone połączenia |
|---|---:|---:|---:|
| Rudawy Janowickie | 97 258 | 201 638 | 3/3 |
| Góry Sowie | 222 657 | 463 970 | 3/3 |
| Góry Stołowe | 225 252 | 466 892 | 3/3 |
| Masyw Śnieżnika | 124 968 | 255 442 | 3/3 |

Wszystkie grafy mieszczą się w obecnym limicie rozmiaru pojedynczych tablic.
Żadna sprawdzana trasa nie przekroczyła 12 000 punktów.
Nie jest to pomiar pamięci, FPS ani czasu Workera w przeglądarce.
Prostokąty przygotowania obejmują też miejscowości i otoczenie pasm, nie są
urzędowymi granicami geograficznymi. Nie zapewniają przejść między paczkami.

Przykłady audytu: Janowice Wielkie–Skalnik, Sokolik–Krzyżna Góra,
Sokolec–Wielka Sowa, Przełęcz Jugowska–Kalenica, Karłów–Szczeliniec,
Pasterka–Szczeliniec, Międzygórze–Śnieżnik, Puchaczówka–Czarna Góra.
Audyt bada skierowane połączenia po zastosowaniu filtrów dostępności z OSM.
Nie potwierdza zalecanego przebiegu wycieczki, warunków terenowych ani zamknięć.

## Co trafia do aplikacji w tym PR

Menu „Góry” grupuje **obecnie dostępne** pasma w Sudety, Karpaty i Alpy,
z nazwami PL/EN/DE i przewijaniem panelu na niskich ekranach.
Nowe cztery obszary mają status `preparation-only`; nie dodano do menu
pozornie działających map ani nowych źródeł ładowanych przy starcie aplikacji.

## Odtworzenie przygotowania

Narzędzia: Python z `tools/region-preparation-requirements.txt`.
Pliki PBF ze wszystkich adresów w wybranym configu muszą być w katalogu INPUTS.
Importer sprawdza wspólny znacznik czasu i zapisuje sumy SHA-256 źródeł.
Raporty `*-sources-2026-10-26.json` pozwalają sprawdzić dokładny użyty snapshot;
adresy `latest` w przyszłości będą wskazywać inne dane.

Przykład dla Rudaw (analogicznie `gory-sowie`, `gory-stolowe`, `masyw-snieznika`):

```sh
python tools/prepare_region_osm.py \
  --config tools/regions/rudawy-janowickie.json \
  --inputs /path/to/INPUTS --output /path/to/NEW-STAGING
python tools/audit_region_osm.py /path/to/NEW-STAGING
```

Duże SQLite i PBF pozostają poza repozytorium oraz `public/`.
Do repozytorium trafiają configi, manifesty źródeł i wyniki audytu.
Dane sieci: © OpenStreetMap contributors, ODbL-1.0; adres licencji znajduje się
w każdym manifeście. Nie dodano nowych zdjęć ani innych podkładów mapowych.

## Rudawy — gotowy kandydat danych

`prepared-regions/rudawy-janowickie/` zawiera 33 zasoby w sprawdzanej paczce
4 309 773 B. Paczka obejmuje dokładny graf (97 258 węzłów / 201 638 skierowanych
krawędzi), wysokości, katalogi miejsc oraz trzy poziomy szczegółowości szlaków
i nawierzchni. Nie jest dołączana do ładowania aplikacji ani do `public/`.

Wysokości przygotowano z Copernicus GLO-30 Public (DSM), kafle N50 E015 i E016,
ze sprawdzeniem sum źródeł oraz poprawką geoidy EGM2008. Pokrycie: 97 258/97 258
węzłów, bez uzupełniania braków zerem. To model powierzchni, nie dokładny pomiar
wysokości ścieżki. Raport źródeł i pokrycia: plik
`tools/regions/rudawy-janowickie-elevations-2026-10-26.json`.
Wymagane oznaczenia źródeł znajdują się też w `NOTICE.txt` wewnątrz paczki.
Nie zmieniono dostawcy wyświetlanego terenu Cesium.

Test ładuje binarny graf i wysokości kodem aplikacji, porównuje **każdy** węzeł
oraz skierowaną krawędź z eksportem źródłowym i przelicza trzy audytowane trasy.
Weryfikuje również sumy warstw LOD, budżet 12 000 punktów przeglądowych,
odrzucenie uszkodzonej paczki i ochronę `public/` przed zapisem stagingowym.
To lokalny test silnika w Node, nie test Workera ani renderowania nowego regionu
w przeglądarce.

Dalsze odtworzenie po imporcie PBF i audycie:

```sh
python tools/prepare_region_elevations.py /path/to/STAGING --dem-cache /path/to/DEM
python tools/export_region_runtime.py /path/to/STAGING \
  --config tools/regions/rudawy-janowickie.json \
  --inputs /path/to/INPUTS --output /path/to/NEW-RUNTIME
node tools/build_routing_binary.mjs --staging /path/to/NEW-RUNTIME --config tools/regions/rudawy-janowickie.json
node tools/build_trail_display.mjs --staging /path/to/NEW-RUNTIME --config tools/regions/rudawy-janowickie.json
node tools/build_surface_display.mjs --staging /path/to/NEW-RUNTIME --config tools/regions/rudawy-janowickie.json
```

Do katalogu NEW-RUNTIME należy dodać `NOTICE.txt` z oznaczeniami użytych źródeł,
a następnie spakować go do **nowego** katalogu kandydata:

```sh
node tools/region_candidate.mjs /path/to/NEW-RUNTIME /path/to/NEW-CANDIDATE tools/regions/rudawy-janowickie.json
node --test tests/regionCandidate.test.mjs
```

## Pozostało przed udostępnieniem Rudaw

1. Podłączyć paczkę do procesu przygotowania runtime, loadera Workera i katalogu
   regionów. Zachować izolację danych i zapisów między regionami.
2. Zintegrować wyszukiwanie, kamerę, zapis/odczyt tras, pogodę i właściwy zakres
   ostrzeżeń. Nie przenosić pogody Karkonoszy.
3. Przygotować stronę PL/EN/DE, zdjęcie z udokumentowaną licencją i propozycje
   wycieczek obliczone na nowym grafie.
4. Sprawdzić rzeczywisty Worker oraz planowanie, GPX i 3D w podglądzie,
   na komputerze i w mobilnych rozmiarach. Dopiero wtedy udostępnić region.

Nie wdrożono nowych regionów na produkcję. Pilot HD i pełny offline nie są
częścią tego etapu.
