# Pilot otwartych map 3D — podgląd, bez wdrożenia produkcji

Osobna strona `/pilot/`, bez linku w publicznej stronie i bez indeksowania. Dotychczasowy `/mapa/`, routing, modele, GPX i Moje trasy pozostają bez zmian. Gałąź pilota nie służy jeszcze do połączenia z main.

## Co sprawdzamy

- Giewont: teren od około 1005 do 1894 m w źródłowym układzie wysokości, ok. 5 km².
- Śnieżne Kotły: polski fragment ze zweryfikowanym pokryciem zdjęciowym, ok. 4 km². Pierwszy szerszy wycinek miał czarny brak zdjęć przy granicy — odrzucony i ograniczony.
- Ortofotomapa 2048 × 2048 oraz przygotowany model terenu 257 × 257, własne kafelki o ograniczonym LOD. W sumie 42 kafelki + dwa pliki wysokości, około 4 MB bez silnika Cesium. Przeglądarka pobiera tylko wybrany wycinek i potrzebne poziomy.
- Szczegółowość Dokładny/Oszczędny zmienia maksymalny LOD terenu i zdjęć, SSE oraz skalę renderowania. Przełączenie 3D/płaski podkład pokazuje wpływ rzeczywistych wysokości; lasy i budynki nie są osobnymi modelami.
- Brak zapytań WMS/WCS, ion, Bing lub Mapbox przy otwieraniu i przesuwaniu mapy; wszystkie dane tego pilota serwowane z tego samego hosta. Silnik Cesium pozostaje otwarty.

## Jak porównać

1. Otwórz `/pilot/`, poczekaj na „gotowe”, obejrzyj Giewont i kliknij „Widok z góry”. Następnie „Przywróć kadr”.
2. Przyjrzyj się skałom, ścieżkom i lasom; obróć oraz przybliż widok. Krawędź wycinka jest celowa.
3. Uruchom 10-sekundowy pomiar płynności; pozostaw kartę widoczną i nie zmieniaj rozmiaru okna. Raport zawiera odstępy rzeczywiście renderowanych klatek, p95 i liczbę przerw ponad 50 ms. Długie zadania i sterta JS tylko tam, gdzie przeglądarka je udostępnia. Sterta JS nie obejmuje całej pamięci GPU/procesu.
4. Powtórz w trybie Oszczędny, potem w Śnieżnych Kotłach. Te same rozmiary okna, urządzenie i ustawienia są warunkiem sensownego porównania. Stan cache, czas gotowości i zasoby opisane w raporcie; to nie jest automatycznie test zimnego cache.
5. Pobierz raport z sesji. Nie jest wysyłany do analityki ani na serwer. Zawiera parametry przeglądarki, rozmiar ekranu, bieżące wyniki i informacje o zasobach pilota.

Rozmiar okna 390 × 844 nie zastępuje fizycznego telefonu. Brak gwarancji FPS ani przyspieszenia całej aplikacji na podstawie jednej sesji tego ograniczonego obszaru. Przed rozszerzeniem potrzebny pomiar większego zasięgu, przejść między źródłami, pamięci i urządzeń fizycznych.

## Co pozostaje otwarte

EOX 2016: licencja danych CC BY 4.0 potwierdzona w oficjalnym komunikacie, ale wskazany publiczny bucket AWS `eox-s2maps` zwrócił 404 w próbie 19.10.2026. Nie użyto zamiast niego darmowego serwisu opisanego jako niekomercyjny. Bez tej warstwy pilot nie ocenia płynnego przejścia do dalekiego tła.

Roczniki nalotów i pomiarów, dokładny koszt większego hostingu, słowacka ortofotomapa i warstwa TPN wymagają dalszej kontroli. W tym pilocie nie rozszerzono routingu na Tatry ani całe Sudety.

Źródła i licencje: `/pilot-data/SOURCES.md`, zapytania i sumy: `/pilot-data/manifest.json`. Skrypt przygotowania nie pobiera całych państw. Brak zmian produkcji, DNS i płatnych usług.
