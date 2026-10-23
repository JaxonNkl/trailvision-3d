# TRAILVISION — plan pilota Szwajcarii

Stan weryfikacji: 22.10.2026. Zakres: region Jungfrau, Grindelwald–Lauterbrunnen. Praca na odizolowanej gałęzi testowej; bez wdrożenia na trailvision.pl. Lokalna kopia robocza w /tmp jest zgodna sumami wszystkich 414 śledzonych plików aktualnego main 3eee8ff7767036d49004c93e938d983795ce5ea9. Oryginalny folder i dane użytkownika pozostają bez zmian.

## Kolejność

1. Zweryfikować prawa, rzeczywiste endpointy, CORS, kafelkowanie i limity: wykonane dla SWISSIMAGE, swissTLM3D Wanderwege i oficjalnej usługi Terrain 3D. Zamknięcia ASTRA mają osobne metadane i ograniczony zakres; brak zgłoszenia nie oznacza otwarcia.
2. Zbudować osobną stronę /pilot-szwajcaria/ z noindex. Bez dodawania Szwajcarii do produkcyjnego wyboru pasm, sitemap ani planera.
3. Pierwszy podgląd: prawdziwy szwajcarski teren 3D + SWISSIMAGE Produkt current, trzy kadry Grindelwald/Lauterbrunnen/Jungfrau, opcjonalna oficjalna warstwa kategorii szlaków, przełączanie jakości, źródła i jawny stan dostępności. Bez modeli budynków/lasów i bez automatycznego przelotu. Ma pozwolić ocenić obraz i płynność, zanim przygotujemy duży graf.
4. Sprawdzić kompilację, oddzielny przebieg w przeglądarce desktop/pion/poziom, błędy źródeł, wyłączone warstwy i liczbę żądań. Zmierzyć czasy z próby; nie utożsamiać budżetu plików z FPS.
5. Dostarczyć PR i podgląd Cloudflare z ograniczeniami i wynikami. Akceptacja jakości obrazu poprzedza rozbudowę szwajcarskiego routingu.
6. Następny etap: pobrać regionalną sieć z oficjalnych plików do pobrania, sprawdzić topologię, kierunkowość, kategorie i uprawnienia. Graf w Workerze, bez runtime Overpass. Widoczne kategorie Wanderweg/Bergwanderweg/Alpinwanderweg nie są automatycznie oceną SAC T1–T6 ani potwierdzeniem bezpieczeństwa. Nie wyznaczać najkrótszej trasy przez lodowce, via ferraty lub niezweryfikowane połączenia.
7. Dopiero po testach grafu: zamknięcia ASTRA jako odrębne, aktualizowane dane z datami i źródłami; brak danych, zima, śnieg i zasady psów pozostają nieznane, dopóki nie zostaną sprawdzone. Pełny offline oraz polski pilot HD pozostają odłożone.

## Źródła i warunki

- OGD swisstopo: https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices — wykorzystanie, przetwarzanie i publikacja, również komercyjna; obowiązkowe wskazanie źródła. Dane nie są kodem open source. Usługi mogą ograniczyć nadmierne wykorzystanie. Nie używać demonstracyjnych plików sample data jako zasobu produktu.
- SWISSIMAGE: https://www.swisstopo.admin.ch/de/orthobilder-swissimage-10-cm . Produkt ma zdjęcia źródłowe 10 cm na części kraju i 25 cm w Alpach; rozdzielczość danych do pobrania nie jest obietnicą rozdzielczości ekranu. Pilot używa ch.swisstopo.swissimage-product/current, ograniczonego do Szwajcarii, a nie ch.swisstopo.swissimage, którego otoczenie Szwajcarii obejmuje również historyczne SPOT 5 Airbus. Metadane produktu: stan 20260910; data publikacji warstwy nie oznacza daty wykonania wszystkich zdjęć.
- WMTS: https://docs.geo.admin.ch/visualize-data/wmts.html . Definicje pobrane z https://wmts.geo.admin.ch/EPSG/3857/1.0.0/WMTSCapabilities.xml . SWISSIMAGE Produkt ma macierz 3857_20, JPEG; szlaki 3857_18, PNG; current jest aktualnym domyślnym wymiarem czasu. Zakres pilota to jedynie wnętrze Szwajcarii.
- Terrain 3D: https://docs.geo.admin.ch/visualize-data/terrain-service.html . https://3d.geo.admin.ch/ch.swisstopo.terrain.3d/v1/layer.json — quantized-mesh-1.0, EPSG:4326, TMS, metadane dostępności, maxzoom 18. 22.10.2026 wskazuje rewizję kafli 20250101 / version 1.43646.0. Potwierdzono odczyt przez CesiumTerrainProvider oraz próbki wysokości, nie tylko HTTP 200. Źródło powiązania z swissALTI3D: https://www.swisstopo.admin.ch/en/3d-viewer-update-data . Usługa łączy również swissTLM3D i swissALTIRegio; nie deklarujemy dokładności 0,5 m całego streamu. Warunki dodatkowych źródeł i ich wskazania trzeba zachować.
- Szlaki: https://api3.geo.admin.ch/rest/services/api/MapServer/ch.swisstopo.swisstlm3d-wanderwege/legend — ©swisstopo, współpraca ASTRA/FEDRO, Schweizer Wanderwege, SchweizMobil i kantonów. Stan metadanych 28.07.2026. Raster służy wizualizacji kategorii, nie jest grafem routingu.
- Zamknięcia: https://api3.geo.admin.ch/rest/services/api/MapServer/ch.astra.wanderland-sperrungen_umleitungen/legend . Dane zgłoszone do Schweizer Wanderwege i kantonów, zarządcy: ASTRA/FEDRO, swisstopo, Schweizer Wanderwege, SchweizMobil i kantony. Zakres oraz aktualność nie są gwarantowane: https://www.schweizer-wanderwege.ch/de/hinweis-zur-unvollstaendigkeit-der-daten/note-on-the-comprehensiveness-of-the-data . Składnia odnośnika: https://docs.geo.admin.ch/map-viewer/url-parameters.html — warstwy rozdzielone średnikiem. Na etapie obrazu link do oficjalnej mapy, bez kosztownej, wielokafelkowej warstwy WMS i bez pozornego komunikatu „otwarte”.

## Koszty i wydajność

Źródło: https://www.geo.admin.ch/en/general-terms-of-use-fsdi , warunki od 01.01.2025. Usługi bez rejestracji i opłat w ramach fair use; bez gwarancji nieprzerwanej dostępności.

- WMTS: 1 200 żądań/min i 631 mln/rok.
- REST ogólne: 40 żądań/min i 21 mln/rok.
- WMS: 20 żądań/min dla obrazu 360 000 pikseli; limit roczny 10,5 mln i 1,7 TB. To powód, by nie dodawać na szybko kafelkowanego WMS zamknięć do kamery 3D.
- Dla streamu Terrain 3D tabela nie podaje osobnej pozycji. Nie zakładamy, że limit WMTS obejmuje również 3D. Pilot pozostaje małym testem; przed większą publikacją trzeba wyjaśnić dopuszczalny profil ruchu dla 3D. Nie wysyłamy zapytań do administratorów bez zgody użytkownika.
- Nie potrzeba klucza Google, Mapbox ani tokenu Cesium ion do wybranych bezpośrednich źródeł. Istniejąca infrastruktura hostingu ma własne limity i nie jest objęta obietnicą darmowego swisstopo.
- Render na żądanie, ograniczona rozdzielczość renderowania, mała pamięć podręczna kafli, brak warstw szlaków na starcie. Retry ograniczone, błąd nie staje się stanem 3D aktywny.

## Weryfikacja lokalna

- `npm run check`: 312 testów bez błędów, TypeScript, produkcyjny build, kontrola 72 stron SEO, wszystkie trzy zbudowane Workery routingu oraz trzy Pages Functions przeszły.
- Chrome/WebGL: rzeczywisty szwajcarski teren 3D potwierdzony dwiema próbkami wysokości; udane kafle terenu i SWISSIMAGE. Przed przyciskiem otwarcia nie było żądań geodanych. Przed włączeniem szlaków nie było żądań tej warstwy; przełącznik i trzy języki działają.
- Sprawdzono widoki przeglądarki 1440×900, 390×844 i 844×390; bez poziomego przepełnienia. To emulowane rozmiary, nie test na fizycznym telefonie. W panelu na małym ekranie dostępne jest przewijanie.
- Symulowana awaria źródła terenu (HTTP 503) pokazuje „Teren 3D niedostępny. Wyświetlamy płaski podkład.”, zamiast fałszywego komunikatu aktywnego 3D.
- Nie wykonano pomiaru FPS, testu obciążenia ani pełnej walidacji terenowej. Czas pierwszego opróżnienia kolejki kafli nie potwierdza pełnej docelowej jakości widoku.
- Istniejące ostrzeżenie Vite o wielkości Cesium pozostaje. Główny pakiet mapy nie urósł: raport 4 473 018 B; pilot ładuje współdzielony silnik dopiero po otwarciu.

## Etap planowania — 22.10.2026

Akceptacja obrazu przez użytkownika uruchomiła etap regionalnego routingu. Nadal jest to osobny podgląd w PR #32, bez zmiany regionów produkcyjnego planera.

- Obszar grafu: 7.85–8.13°E / 46.55–46.70°N, doliny Grindelwaldu i Lauterbrunnen z okolicami Kleine Scheidegg, Wengen, Mürren, Männlichen i First. To nie cała Szwajcaria ani cała panorama Jungfrau. Punkty z mapy poza obszarem zwracają jawny komunikat.
- Oficjalny GeoPackage Wanderwege, opublikowany 28.07.2026: https://data.geo.admin.ch/ch.swisstopo.swisstlm3d-wanderwege/swisstlm3d-wanderwege/swisstlm3d-wanderwege_2056_5728.gpkg.zip . SHA-256 archiwum w audycie. Pobrane pełne źródło nie jest publikowane w aplikacji.
- Katalog obiektów swissTLM3D 2.4, luty 2026: https://www.swisstopo.admin.ch/dam/de/sd-web/A3kQ2dAgenqG/2025-03 . `richtungsgetrennt` opisuje kierunki ruchu pojazdów, a nie potwierdzone piesze ograniczenia kierunkowe. Pilot przyjmuje dwukierunkowość szlaków i informuje o tym. `stufe` opisuje pionowy poziom skrzyżowań, nie trudność.
- GLAMOS (2026), Swiss Glacier Inventory 2023, release 2026: https://doi.glamos.ch/data/inventory/inventory_sgi2023_r2026.html . Licencja CC BY 4.0: https://creativecommons.org/licenses/by/4.0/ . Obrysy z lat 2021–2024 przetworzono w maskę wyłączeń z buforem 20 m. Jest to ostrożnościowe wyłączenie, nie aktualny stan lodu i śniegu ani potwierdzenie braku zagrożeń. Źródło, przetworzenie i licencja są wskazane w panelu i eksporcie GPX.
- Sieć zawiera 83 130 węzłów i 3538 geometrii źródłowych. Pobierany skompresowany plik ma 1 300 504 B; rozpakowany 3 458 212 B. Ładowanie następuje dopiero przy kompletnym wyborze startu i celu, w oddzielnym Workerze z kontrolą sumy i limitu rozpakowania.
- Bez upraszczania źródłowej geometrii. Łączą się wyłącznie tożsame końce XYZ z kluczem milimetrowym. Nie dodajemy skrzyżowań płaskich, prostych łączników ani mostów przez przerwy. Dwa tryby grafu: piesze, lub piesze + górskie (domyślnie, jawnie pokazane). Szlaki alpejskie, nieznane kategorie, ograniczenia inne niż `Keine`, drogi w budowie i niezweryfikowane typy jak `Markierte Spur` są wyłączone. Brak połączenia po filtracji jest poprawnym wynikiem, nie powodem do dodania skrótu.
- Wysokości są oryginalne w układzie LN02 / EPSG:5728; nie oznaczamy ich jako EGM2008 ani elipsoidalnych. Statystyki używają współdzielonego wygładzania 50 m i modelu czasu z produkcyjnej aplikacji. Renderowana linia jest przyklejona do terenu; wysokości źródłowe nie są bezpośrednio traktowane jako wysokości elipsoidalne Cesium.
- UI PL/EN/DE: 2–8 punktów, katalog miejsc z oficjalnego SearchServer gazetteer (weryfikacja 22.10.2026, nazwy miejsc nie są gwarancją dokładnego wejścia na peron), wybór na mapie, zmiana kolejności, kategorie, dystans, podejście/zejście, tempo, osobne przerwy i eksport GPX z właściwymi źródłami. Dopasowania do szlaku do 250 m są jawnie pokazane.
- Brak potwierdzonych danych zamknięć, kierunkowości pieszej, SAC i zasad psów. Nie zapisujemy jeszcze szwajcarskich planów do produkcyjnego formatu Moich tras, nie dodajemy Szwajcarii do katalogu publicznego ani SEO, nie publikujemy automatycznie.
- Reprodukcja: `tools/prepare_swiss_pilot.py`, pyproj 3.6.1 i shapely 2.0.7; dwa sprawdzone archiwa oraz rozpakowane GeoPackage w katalogu źródeł. Wyniki i zasady filtracji: `docs/SWISS-GRAPH-AUDIT.json`.

### Wyniki etapu planowania

- `npm run check`: 320/320 testów, strict TypeScript, build, kontrola 72 stron SEO i trzech dotychczasowych zbudowanych Workerów oraz Pages Functions przeszły. Główny pakiet mapy 4 473 278 B; pozostaje dotychczasowe ostrzeżenie Cesium, nie jest to pomiar pamięci ani FPS.
- Osobny zbudowany Swiss Worker: trasa Grindelwald–Lauterbrunnen 22 968 m, odczyt wysokości LN02, błąd poza obszarem i odrzucenie uszkodzonego gzip — poprawne.
- Regresja przygotowania danych: przecięcie maski lodowca, kategoria alpejska, wspinaczka i niezweryfikowany typ drogi są odrzucane.
- Chrome/WebGL: start/cel, 23 km między dolinami, dodanie i zmiana kolejności przystanku, wybór punktu na mapie, kategorie, tempo/przerwy, GPX, usunięcie trasy, trzy języki i brak połączenia bez starej linii — poprawne. Graf został pobrany jeden raz podczas całej sesji, a przed dwoma punktami nie był pobierany. Jedna linia i dwa znaczniki dla trasy bez przystanków, zwalniane po wyczyszczeniu.
- Rozmiary 1440×900, 390×844 i 844×390: poprawne przewijanie panelu, dostęp do GPX, brak poziomego przepełnienia i kadrowanie w widocznej części mapy. Są to rozmiary przeglądarki, nie fizyczne telefony.
- Nie wykonano audytu terenowego, nie potwierdzono otwarcia szlaków ani prawnych pieszych reguł kierunkowych. Planowanie ma charakter testowy i nie jest rekomendacją bezpieczeństwa.


## Integracja na gałęzi testowej — 23.10.2026

- Główny wybór regionów zawiera Alpy Szwajcarskie (wyłącznie zakres Grindelwald–Lauterbrunnen z manifestu). Ten region korzysta bezpośrednio z SWISSIMAGE i Terrain 3D swisstopo, bez tokenu ion. Pozostałe regiony zachowują swoich dostawców.
- Współdzielony Swiss Worker obsługuje główny planer. Stabilne identyfikatory węzłów źródłowych pozwalają zmieniać kategorię bez pomylenia węzłów między grafami. Oryginalny pilot pozostaje dostępny.
- Moje trasy zachowują region i kategorię. Opcjonalne pole routingOptions.swissCategory jest zgodne z formatem 3; domyślne mountain jest kanonizowane do braku pola, aby zachować deduplikację. Nie zmieniono klucza localStorage, limitu ani importu starszych formatów.
- Plan można zapisać, otworzyć i odtworzyć w dotychczasowym podglądzie 3D. Wysokości LN02 opisują profil; kamera i znaczniki używają terenu Cesium, bez traktowania LN02 jako wysokości elipsoidalnej. Przy braku próbek terenu kamera pozostaje wysoko.
- Kategorie piesze/górskie i zakres pilota są jawne. Zamknięcia, piesza kierunkowość, SAC i zasady psów nadal są nieznane. Nie uruchamiamy polskich danych parkowych ani pogody dla regionu szwajcarskiego. Oficjalny link do komunikatów i pełna atrybucja są dostępne z mapy.
- Strona główna i strona /swiss-alps/ prowadzą do zintegrowanego planera. Strona regionu ma lekkie responsywne zdjęcie Lauterbrunnen (Oleg.o.lyamin, CC BY-SA 4.0; szczegóły w SWISS-PHOTO.json) i istniejący efekt ruchu tła. Cesium nadal nie ładuje się na stronach katalogu.
- Kontrole: 326/326 testów Node, strict TypeScript, build, 75 stron SEO, trzy dotychczasowe zbudowane Workery i trzy Pages Functions oraz Swiss built Worker przeszły. Ostrzeżenie rozmiaru silnika Cesium pozostaje; nie mierzono FPS ani RAM.
- Chrome/WebGL: strona główna → region → planer → Grindelwald–Lauterbrunnen (22.97 km) → zapis → ponowne otwarcie → podgląd 3D. Zapis kategorii pieszej i odtworzenie wyboru po otwarciu, PL/EN/DE oraz 1440×900, 390×844 i 844×390 — poprawne; zero błędów JS/HTTP w tym przebiegu i jedno pobranie grafu. Test rozmiaru okna nie zastępuje fizycznego telefonu.
- Poprzedni pilot (punkty, kolejność, GPX, mapa, języki) przeszedł regresję. Test kamery dotychczasowego regionu przy ×2 i ×16: po 28 próbek, zero utraty znacznika z ekranu.
- Publikacja tylko do podglądu PR32. Brak merge i zmian produkcji.


## Skrócenie pierwszego planu — 23.10.2026

- Przybliżony prostokątny zasięg danych można wyświetlić i objąć kamerą; opis wyraźnie nazywa go zasięgiem orientacyjnym. Punkty poza obwiednią odpadają przed zmianą trasy i podają komunikat, gdzie planowanie działa. Najbliższy szlak nadal musi spełnić limit dopasowania 250 m.
- Start można wskazać jednym dotknięciem dla Grindelwaldu, Lauterbrunnen lub Wengen. Po pierwszym zapisie wybiera się cel; przycisk blokuje się podczas zapisu punktu, aby szybkie podwójne dotknięcie nie nadpisało startu. Po skompletowaniu dwóch punktów skróty chowają się.
- Krótki opis kategorii wyjaśnia zakres szlaków pieszych i górskich. Przypomina, że kategorie nie są stopniem SAC ani gwarancją łatwości; treść zmienia się wraz z językiem. Szczegółowy zakres i niepotwierdzone warunki pozostały w rozwijanej informacji.
- Sprawdzenie: dodatkowy test granic bbox oraz pełny przebieg Chrome/WebGL z granicą, szybkim start/cel, ochroną planu przy próbie dodania punktu poza obszarem, przełączeniem objaśnień PL/EN/DE, zapisem i podglądem 3D. Ostateczny wynik opisany przy kolejnym zatwierdzonym buildzie.
