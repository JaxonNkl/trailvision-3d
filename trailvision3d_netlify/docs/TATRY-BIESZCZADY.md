# Tatry i Bieszczady — podgląd regionalny

Wybór „Pasmo” otwiera osobny planer: Karkonosze i Izery, Tatry PL/SK, polskie Bieszczady. Domyślny adres `/mapa/` nadal otwiera Karkonosze. Nowe adresy to `/mapa/?region=tatry` i `/mapa/?region=bieszczady`. Całe Sudety pozostają na etapie przygotowania offline.

## Dane i działanie

OSM/Geofabrik ze wspólnego stanu `2026-10-18T20:25:06Z`. Tatry: Małopolskie + Słowacja, prostokąt `[19.45,49,20.5,49.45]`, 707658 węzłów / 1457099 skierowanych połączeń. Bieszczady: Podkarpackie, prostokąt `[22,49,22.95,49.6]`, 451968 / 924340. Zachowano geometrię i kierunki całej wybranej sieci pieszej; uproszczenia dotyczą wyłącznie wyświetlania warstw. Sieć obejmuje też dojścia drogami lokalnymi i otoczenie gór, nie tylko znakowane szlaki.

Wysokości każdego węzła: Copernicus GLO-30 Public DSM (wydanie 2021), biliniowa interpolacja z sąsiednimi kaflami na granicach stopni. Oddzielnie geoid EGM2008 z PROJ/NGA. Wysokości fizyczne są używane w profilu, czasie i GPX, a H+N w pozycjonowaniu 3D. Zakresy H: Tatry 411.1–2603.4 m, Bieszczady 272–1342.3 m. DSM przedstawia powierzchnię wraz z pokryciem, nie dokładny pomiar szczytu. Zaokrąglenie 0.1 m nie oznacza takiej dokładności.

Każdy region ma osobny Worker, moduł indeksów, cache i roboczy plan. Tylko aktywna sieć jest pobierana. „Moje trasy” są wspólne; otwarcie planu innego pasma przełącza region i odtwarza zapis. Starsze zapisy bez regionu pozostają przypisane Karkonoszom. GPX zachowuje pełne współrzędne. Katalogi POI, miejscowości, kolorowe szlaki, nawierzchnie i punkty widokowe należą do wybranego regionu. Szlaki nadal są domyślnie wyłączone. Karkonoska pogoda i katalog propozycji nie są pokazywane w pozostałych pasmach.

## Przygotowanie i budowanie

PBF i SQLite nie trafiają do aplikacji. `regional-sources/index.json` opisuje 16 części po maksymalnie 2 MiB zawierających sprawdzone źródła runtime; sumy SHA-256 części i każdego pliku są weryfikowane przy rozpakowaniu. `npm run prepare:data` odtwarza ignorowane katalogi `public/data/tatry` i `public/data/bieszczady` oraz buduje indeksy binarne i warstwy LOD. Cloudflare nie pobiera danych z Geofabrik, Copernicus ani Overpass podczas budowania. Bez narzędzi GIS można odtworzyć pełny build ze źródeł w repozytorium.

Ponowne przygotowanie wymaga narzędzi z `tools/region-preparation-requirements.txt`, identycznych snapshotów wejściowych i nowego katalogu staging. Kolejność: download_region_sources.py → prepare_region_osm.py → audit_region_osm.py → prepare_region_elevations.py → export_region_runtime.py (do nowego katalogu). Po przeglądzie danych uruchom trzy regionalne buildy i `pack_regional_sources.mjs`; nowe manifesty i części należy opublikować razem. Raporty źródeł, połączeń i wysokości są w `tools/regions/*-2026-10-20.json`.

## Licencje i dostępność

Sieć i katalogi: © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright); pochodne dane zachowują ODbL, źródłowe manifesty, atrybucję i publiczne pliki JSON. Nie jest to zmiana licencji kodu. Wysokości: [Copernicus DEM](https://registry.opendata.aws/copernicus-dem/), obowiązkowy pełny credit w `/data/elevation-license.txt`. Geoid: NGA, public domain, dystrybucja przez PROJ. Podkład zdjęciowy i teren Cesium mają dotychczasowych dostawców i zasady; ten etap nie zamienia ich na otwarte źródła. Nie użyto tekstur Google ani warstw TPN bez ustalonej licencji.

Routing respektuje jawne foot/access, oneway:foot i zakazy motorroad. Odcinki z foot/access/oneway:foot:conditional są zachowawczo pomijane niezależnie od daty. To nie jest pełny kalendarz sezonowy ani bieżąca kontrola otwarcia. OSM może nie zawierać wszystkich ograniczeń. Widoczny link kieruje do [komunikatu TPN](https://tpn.gov.pl/komunikat-turystyczny), [zasad TANAP](https://www.tanap.sk/pesia-turistika/) lub [komunikatu BdPN](https://bdpn.gov.pl/komunikat-turystyczny). Dopasowanie do sieci nie potwierdza dostępności ani trudności trasy w terenie. Rekomendacje wycieczek oraz pogoda dla nowych regionów wymagają osobnego etapu.

## Weryfikacja

Audyt offline: 5/5 par Tatry i 5/5 Bieszczady ma połączenie; współrzędne prób i wyniki zapisano w raportach. Nie jest to audyt terenowy ani pomiar wydajności przeglądarki. `npm run check` sprawdza testy, strict TypeScript, integralność, pełny build, 16 stron SEO, skompilowany Worker osobno dla wszystkich trzech regionów oraz Pages Functions. Dodatkowe testy GIS interpolacji są uruchamiane osobno, poza CI. Testy przeglądarkowe i wynik Cloudflare są opisane w raporcie zadania; rozmiar okna nie jest testem fizycznego telefonu.
