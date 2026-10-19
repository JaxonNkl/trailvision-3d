# Wysokości tras — test 19.10.2026

Zakres: istniejący graf Karkonoszy i Izerów PL/CZ, bez zmiany zdjęć/terenu Cesium, modelu czasu, biblioteki lub GPX importu. Gałąź codex/baked-route-elevations, baza main f67bf96b5e0b783697508415eccd58b7a3d8796a. Przed pracą wszystkie śledzone pliki lokalnej aplikacji porównano sumami Git z main.

## Źródła i licencje

- [Copernicus GLO-30 Public / AWS](https://registry.opendata.aws/copernicus-dem/) — dostęp bez konta, wydanie 2021. [Licencja GLO-30-F](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf), art. 4–6: kopiowanie, dystrybucja i adaptacja bez opłat, z oznaczeniem i obowiązkami dalszej dystrybucji. Wymagane oznaczenia i odpowiedzialność są w public/data/elevation-license.txt, dostępne z mapy. Nie utożsamiać z płatnym/ograniczonym widokiem GLO-30 w innych usługach CDSE ani EEA-10.
- [Podręcznik produktu](https://dataspace.copernicus.eu/sites/default/files/media/files/2024-06/geo1988-copernicusdem-spe-002_producthandbook_i5.0.pdf) — DSM i EGM2008 EPSG:3855. Około 30 m siatki; lokalne różnice, roślinność i zabudowa wpływają na profil. Nie deklarujemy poprawy dokładności względem poprzedniego modelu.
- [Opis COG](https://copernicus-dem-30m.s3.amazonaws.com/readme.html) — środki pikseli i zmienny odstęp długości geograficznej, usunięte skrajne wiersze/kolumny. Bilinear względem transformacji rastra, bez zgadywania położenia próbek.
- [EGM2008 PROJ-data](https://github.com/OSGeo/PROJ-data/blob/master/us_nga/us_nga_README.txt) — Public Domain, NGA/GeographicLib. Wysokości kamery h=H+N; oddzielone od profilu i GPX.
- OSM: graf i identyfikatory węzłów nadal ODbL, źródła pozostawione bez zmian.

## Dane i kontrola

588 693 / 588 693 węzłów z danymi, brak luk. H: 220,31–1602,99 m, N: 42,19–43,93 m. Plik runtime 2 354 772 B, gzip 1 512 209 B. Hashe oryginalnego DEM i geoidy, transformacje rastrów, data pobrania/przygotowania, hashe powiązanego grafu i części pakietu w elevation-sources/index.json. Data przygotowania nie jest datą pomiarów satelitarnych.

Przy niepełnym pokryciu przygotowanie przerywa się; na poziomie runtime sentinel jest stanem nieznanym. Brak lub błąd danych nie blokuje grafu: planer korzysta z istniejącego awaryjnego pobrania Cesium, a bez providerów pokazuje brak wysokości. Cache wysokości ma osobną bazę, żeby czyszczenie grafu nie usuwało tego pakietu. Rozpakowanie ograniczone rozmiarem manifestu; hash po rozkodowaniu także po odczycie cache.

## Wykonana weryfikacja

- npm run check: 245/245, TypeScript, build, SEO, rzeczywisty bundle Workera z wysokościami i Pages Functions.
- 3 testy Python: środki pikseli, liniowa interpolacja, brak danych/zasięgu i prawidłowe zero.
- Test całego grafu: zachowane identyfikatory/dystans i kierunki, znane punkty górskie w przedziałach, wszystkie wysokości i geoidy w zakresach.
- Chrome headless z zablokowanymi usługami zewnętrznymi: Stóg Izerski → Szrenica, 22,04 km, podejście 674 m / zejście 427 m; profil i odtwarzanie dostępne. Pierwszy plan: 5 plików CSR z wysokościami, po odświeżeniu 0. Bez błędów JS. Widok 390×844 bez poziomego przepełnienia. To test viewportu, nie fizycznego telefonu.
- GPX eksportuje H, nie H+N; test braków nie daje fałszywego zera. Import GPX nie jest uzupełniany tym modelem.

Nie wykonano pomiaru terenowego, porównania z geodezyjnym DTM ani testu całej mapy offline. Dotychczasowy wzór czasu pozostaje bez zmian. Produkcja nie jest wdrażana w ramach tego etapu.
