# Źródła pilota otwartych map TRAILVISION

Pilot przygotowany 19.10.2026. Wyłącznie dwa małe wycinki: Giewont i polska strona Śnieżnych Kotłów. Data pobrania/przygotowania nie jest datą nalotu ani pomiaru; roczniki tych wycinków nie zostały jeszcze potwierdzone. To nie jest produkt do nawigacji ani opis obecnych warunków.

## Zdjęcia i teren

Ortofotomapa i numeryczny model terenu: **GUGiK / PZGiK**, dane przetworzone na potrzeby pilota TRAILVISION. Karty produktów dopuszczają pobieranie i dowolne wykorzystanie, z wymaganym wskazaniem źródła przy publikacji. Nie oznaczamy tych produktów zbiorczo jako CC0 ani nie obejmujemy tym wszystkich warstw Geoportalu.

- https://www.geoportal.gov.pl/pl/dane/ortofotomapa-orto/
- https://www.geoportal.gov.pl/pl/dane/numeryczny-model-terenu-nmt/
- https://www.geoportal.gov.pl/pl/o-geoportalu/regulamin/
- https://www.geoportal.gov.pl/pl/usluga/uslugi-pobierania-wcs/

Pobrano wcześniej po jednym ograniczonym rastrze ortofoto 2048 × 2048 i terenu 257 × 257 dla każdego obszaru. Obraz zreprojektowany przez WCS do EPSG:4326, przygotowany jako 21 kafelków WebP na trzech poziomach. Wynikowa gęstość wizualizacji jest niższa od potencjalnej dokładności oryginalnego NMT. Próbki NMT są środkami komórek, od północy do południa. W niewielu punktach oryginał zwrócił 0: interpolowano tylko pojedyncze luki z sąsiednich próbek w promieniu do trzech komórek, bez wygładzania całej rzeźby. Limit dopuszczalnych luk: 0,1%. Liczby, zasięgi, adresy zapytań, sumy źródeł i plików wynikowych zawiera manifest.json.

## Układ wysokości

NMT PL-KRON86-NH (EPSG:9650) przeliczono do wysokości elipsoidalnych ETRF2000-PL oficjalną siatką GUGiK geoid2011 dostarczaną przez OSGeo PROJ-data. Układ geograficzny danych WCS: WGS84. Nie wykonano transformacji epoki o dokładności geodezyjnej; pilot służy wizualizacji.

Siatka: **© Główny Urząd Geodezji i Kartografii**, przetworzenie OSGeo PROJ-data, **CC BY 4.0**:

- https://github.com/OSGeo/PROJ-data/blob/master/pl_gugik/pl_gugik_README.txt
- https://cdn.proj.org/pl_gugik_geoid2011-PL-KRON86-NH.tif
- https://creativecommons.org/licenses/by/4.0/

Siatka nie jest ładowana przez przeglądarkę; jej korekty uwzględniono w przygotowanych wysokościach. Dziesiętne części metra w pliku binarnym ograniczają rozmiar reprezentacji i nie deklarują takiej dokładności pomiaru.

## Silnik i przygotowanie

CesiumJS: Apache-2.0, https://github.com/CesiumGS/cesium/blob/main/LICENSE.md . Zachowane informacje bibliotek. Pilot nie korzysta z ion, Bing, Mapbox ani serwera kafelków OSM. Logo domyślnego widżetu Cesium nie oznacza użycia usługi ion.

Narzędzia offline: Rasterio (BSD-3-Clause), GDAL (MIT/X), NumPy (BSD-3-Clause), pyproj i PROJ (MIT), Pillow (HPND). Narzędzia i ich zależności nie są dołączane do pakietu przeglądarkowego; siatka danych ma odrębne warunki opisane wyżej. Odtworzenie: tools/prepare_map_pilot.py. Nie dodawać dużych źródłowych GeoTIFF, środowiska Python ani zależności do repozytorium.

EOX 2016, Copernicus DEM, TPN i słowackie ortofoto nie są częścią tych paczek. Brak pokrycia poza wycinkami jest celowy. Brak danych nie uruchamia automatycznie dostawcy o niepotwierdzonych uprawnieniach.
