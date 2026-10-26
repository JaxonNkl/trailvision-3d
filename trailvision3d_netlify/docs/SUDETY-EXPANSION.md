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
Rudawy Janowickie, Góry Sowie, Góry Stołowe i Masyw Śnieżnika są podłączone do planera, katalogu tras i menu. Źródłowe configi staging zachowują status `preparation-only`; aktywacja jest osobną, jawną rejestracją zweryfikowanych paczek.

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
i nawierzchni. Podczas budowania aplikacji sprawdzana paczka jest rozpakowywana do `public/data/rudawy-janowickie/`. Dane grafu są ładowane przez osobny moduł tylko po wybraniu tego regionu.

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

## Integracja Rudaw

Podłączono loader Workera, warstwy, wyszukiwanie, kamerę, zapisy regionalne i dane psów z OSM. Dodano dwie propozycje: Skalnik oraz Sokolik z Krzyżną Górą, obie z Janowic Wielkich i z powrotem. Dystanse obliczono na grafie.

Rudawy mają własne prognozy MET Norway dla Janowic, Skalnika i Sokolika, wyraźnie oznaczone jako prognozy, oraz administracyjny zakres ostrzeżeń IMGW dla powiatów karkonoskiego i kamiennogórskiego. Nie ma automatycznej warstwy zamknięć szlaków Rudaw. Brak komunikatu nie oznacza dostępności.

Strona, katalog tras, menu oraz wybór planera obsługują PL/EN/DE. Zdjęcie Pudelek, widok z Sokolika, CC BY 3.0 — szczegóły w ZDJECIA-PASM.md. Graf Rudaw pozostaje oddzielny od Karkonoszy; nie ma planowania między tymi paczkami.

Pilot HD i pełny offline nie są częścią tego etapu.

## Góry Sowie — integracja

Kompletny graf obejmuje 222 657 węzłów i 463 970 skierowanych krawędzi. Wysokości Copernicus GLO-30 DSM z kafla N50 E016 pokrywają wszystkie węzły, bez zastępowania braków zerem. Paczka ma 41 zasobów; sumy źródeł i pokrycie znajdują się w `tools/regions/gory-sowie-elevations-2026-10-26.json`.

Trzy propozycje z powrotem do startu: Wielka Sowa z Sokolca (6,80 km), Wielka Sowa z Przełęczy Jugowskiej (8,91 km), Kalenica z Przełęczy Jugowskiej (4,68 km). Dystanse policzono na grafie, a dostępność wież i usług nie jest potwierdzana.

Prognozy MET Norway dla Sokolca, Wielkiej Sowy i Kalenicy mają własne współrzędne. Ostrzeżenia IMGW obejmują administracyjny obszar powiatów dzierżoniowskiego, kłodzkiego, świdnickiego, wałbrzyskiego i ząbkowickiego — nie granice szlaków. Identyfikatory powiatów: https://dziennikustaw.gov.pl/DU/2025/1451/D2025000145101.pdf oraz https://stat.gov.pl/obszary-tematyczne/ludnosc/prognoza-ludnosci/prognoza-dla-powiatow-i-miast-na-prawie-powiatu-oraz-podregionow-na-lata-2011-2035-opracowana-2011-r-,5,4.html . Klucz cache IMGW zawiera pełny zestaw powiatów, aby starszy snapshot o węższym zakresie nie udawał braku nowych ostrzeżeń.

Brak automatycznej warstwy zamknięć tego pasma jest jawnie opisany. Nie ma planowania między osobnymi grafami Sudetów. Źródło zdjęcia: Fallaner, widok z Przełęczy Jugowskiej, CC BY-SA 4.0; atrybucja na stronie i w ZDJECIA-PASM.md.

Podczas budowania `tools/activate_prepared_regions.mjs` weryfikuje i rozpakowuje cztery jawnie zarejestrowane pakiety. Nie skanuje katalogu kandydujących regionów i nie aktywuje automatycznie pozostałych danych.

## Aktywacja Gór Stołowych i Masywu Śnieżnika — 26.10.2026

Oba pasma są jawnie zarejestrowane w planerze, Workerze, katalogu tras, pogodzie i stronach PL/EN/DE. To osobne grafy: nie wyznaczamy tras między oddzielnymi regionami Sudetów.

| Region | Węzły | Skierowane połączenia | Wysokości | Propozycje publiczne |
|---|---:|---:|---:|---:|
| Góry Stołowe | 225252 | 466892 | 225252, bez braków | 3 |
| Masyw Śnieżnika | 124968 | 255442 | 124968, bez braków | 3 |

OSM: migawka 18.10.2026, ODbL; polityka piesza v2. Grafy zachowują każdy węzeł i skierowany odcinek źródłowego eksportu. Copernicus GLO-30 DSM + EGM2008 z pełnym NOTICE w pakiecie; N50E016 dla Stołowych, N50E016/E017 dla Śnieżnika. To model powierzchni o siatce około 30 m, a nie pomiar terenowy szlaku. Raporty wysokości w `tools/regions/*-elevations-2026-10-26.json`.

Pogoda: lokalne punkty MET Norway z oznaczeniem prognozy, bez podszywania się pod pomiary IMGW. Ostrzeżenia IMGW dotyczą powiatu kłodzkiego 0208 po polskiej stronie, nie całego pogranicza PL/CZ. Zamknięcia obu regionów pozostają niepotwierdzone — brak automatycznej integracji.

Zweryfikowane źródła PNGS: https://pngs.gov.pl/komunikat-turystyczny oraz https://pngs.gov.pl/pies-w-parku . Komunikat wymaga sprawdzenia biletów i limitów; psy nie są wpuszczane na trasy skalnych labiryntów Szczelińca i Błędnych Skał. Katalog nie gwarantuje przejścia całego labiryntu. Nie wnioskujemy o dozwolonym wejściu z psem z braku tagu OSM.

Przed scaleniem wymagane pełne `npm run check`, testy widoków oraz podgląd Cloudflare; nie jest to audyt terenowy ani test fizycznego telefonu.
