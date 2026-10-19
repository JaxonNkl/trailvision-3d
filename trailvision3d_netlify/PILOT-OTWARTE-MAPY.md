# Pilot 2 otwartych map 3D — porównanie HD, bez wdrożenia produkcji

Osobna strona `/pilot/`, bez linku w publicznej stronie i bez indeksowania. Dotychczasowy `/mapa/`, routing, modele, GPX i Moje trasy pozostają bez zmian. Gałąź pilota nie służy jeszcze do połączenia z main.

## Co sprawdzamy

- Giewont: teren od około 1005 do 1894 m w źródłowym układzie wysokości, ok. 5 km².
- Śnieżne Kotły: polski fragment ze zweryfikowanym pokryciem zdjęciowym, ok. 4 km². Pierwszy szerszy wycinek miał czarny brak zdjęć przy granicy — odrzucony i ograniczony.
- Śnieżne Kotły HD: nowa ortofotomapa 8192 × 8192 z GUGiK WMTS EPSG:2180:14 (285 kafelków źródłowych), teren 1025 × 1025 próbek. Rozstaw próbek około 2 m nie oznacza takiej dokładności pomiaru. 85 kafelków WebP 1024 px w poziomach 0–3 oraz wysokości to około 23,4 MB całego pakietu HD; przeglądarka pobiera tylko potrzebne kafelki. Dane powstają z nowych pobrań, bez sztucznego powiększania starej tekstury.
- Dane pilota 1 pozostają jako porównanie: ortofotomapa 2048 × 2048, teren 257 × 257. Giewont wciąż korzysta wyłącznie z tych danych.
- Naprawiono dobór szczegółowości: zerowy błąd geometryczny na ostatnim poziomie terenu powodował wybieranie przez Cesium tekstury poziomu 0. Końcowy błąd jest teraz małą dodatnią liczbą, więc silnik może wybrać dostępne zdjęcia HD.
- Tryby HD / Dane pilota 1 / Oszczędny zmieniają źródło i maksymalny LOD terenu i zdjęć, SSE oraz skalę renderowania. Telefon domyślnie używa trybu Oszczędny. Zmiana jakości zachowuje kadr do porównania. Przełączenie 3D/płaski podkład pokazuje wpływ rzeczywistych wysokości; lasy i budynki nie są osobnymi modelami.
- Brak zapytań WMS/WCS, ion, Bing lub Mapbox przy otwieraniu i przesuwaniu mapy; wszystkie dane tego pilota serwowane z tego samego hosta. Silnik Cesium pozostaje otwarty.

## Jak porównać

1. Otwórz `/pilot/`, poczekaj na „gotowe”, obejrzyj Śnieżne Kotły HD i kliknij „Widok z góry”. Następnie „Przywróć kadr”.
2. Przyjrzyj się skałom, ścieżkom i lasom; obróć oraz przybliż widok. Krawędź wycinka jest celowa.
3. Uruchom 10-sekundowy pomiar płynności; pozostaw kartę widoczną i nie zmieniaj rozmiaru okna. Raport zawiera odstępy rzeczywiście renderowanych klatek, p95 i liczbę przerw ponad 50 ms. Długie zadania i sterta JS tylko tam, gdzie przeglądarka je udostępnia. Sterta JS nie obejmuje całej pamięci GPU/procesu.
4. Powtórz w trybie Dane pilota 1 i Oszczędny, następnie sprawdź Giewont (bez HD). Te same rozmiary okna, urządzenie i ustawienia są warunkiem sensownego porównania. Stan cache, czas gotowości i zasoby opisane w raporcie; to nie jest automatycznie test zimnego cache.
5. Pobierz raport z sesji. Nie jest wysyłany do analityki ani na serwer. Zawiera parametry przeglądarki, rozmiar ekranu, bieżące wyniki i informacje o zasobach pilota.

Rozmiar okna 390 × 844 nie zastępuje fizycznego telefonu. Brak gwarancji FPS ani przyspieszenia całej aplikacji na podstawie jednej sesji tego ograniczonego obszaru. Przed rozszerzeniem potrzebny pomiar większego zasięgu, przejść między źródłami, pamięci i urządzeń fizycznych.

## Co pozostaje otwarte

EOX 2016: licencja danych CC BY 4.0 potwierdzona w oficjalnym komunikacie, ale wskazany publiczny bucket AWS `eox-s2maps` zwrócił 404 w próbie 19.10.2026. Nie użyto zamiast niego darmowego serwisu opisanego jako niekomercyjny. Bez tej warstwy pilot nie ocenia płynnego przejścia do dalekiego tła.

Roczniki nalotów i pomiarów, dokładny koszt większego hostingu, słowacka ortofotomapa i warstwa TPN wymagają dalszej kontroli. W tym pilocie nie rozszerzono routingu na Tatry ani całe Sudety.

Źródła i licencje: `/pilot-data/SOURCES.md`, zapytania i sumy: `/pilot-data-v2/manifest.json`. Siedem paczek w `pilot-sources/hd-v2/` zawiera dane HD; `tools/unpack_map_pilot.mjs` weryfikuje sumy i rozpakowuje je przy budowie do ignorowanego katalogu `public/pilot-data-v2/`. Nie wymaga kluczy ani pobierania danych GIS przy budowie. Przygotowanie źródeł odtwarza `tools/prepare_map_pilot_hd.py` (Python z rasterio, pyproj, Pillow i numpy).

Copernicus GLO-30 jest kandydatem na model dalszego otoczenia; nie został jeszcze zintegrowany. Pilot nie używa tekstur Google ani API OpenTopography. Skrypt przygotowania nie pobiera całych państw. Brak zmian produkcji, DNS i płatnych usług.
