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
