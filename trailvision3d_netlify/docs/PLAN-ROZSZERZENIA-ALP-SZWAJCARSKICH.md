# Plan rozszerzenia Alp Szwajcarskich

Stan źródeł: 23.10.2026. To plan dalszych etapów, nie informacja o wdrożonej już szerszej siatce szlaków.

## Punkt wyjścia

Pilot obejmuje lokalny graf tras Jungfrau, Grindelwald–Lauterbrunnen, z 83 130 węzłami i 3 538 odcinkami źródłowymi. Usługi mapowe swisstopo są już skonfigurowane dla obszaru całej Szwajcarii, ale to nie rozszerza zasięgu planowania. Obecny graf, jego manifest i komunikaty ograniczają trasowanie do małego prostokąta pilota.

swissTLM3D 2.4 jest dostępny dla całej Szwajcarii i Liechtensteinu. Zawiera sygnalizowaną sieć szlaków w kategoriach „Wanderweg”, „Bergwanderweg”, „Alpinwanderweg” i „andere”. Dane standardowe swisstopo udostępnia jako Open Government Data bez opłat, również do wykorzystania komercyjnego, pod warunkiem atrybucji i przestrzegania fair use usług.

## Kolejność rozbudowy

1. **Berneński Oberland** — rozszerzyć istniejący Jungfrau o sąsiednie doliny i połączenia w kierunku Kandersteg, Adelboden i Meiringen. Granicę wyznaczyć dopiero po analizie kompletności danych, a nie prostokątem obejmującym puste lub niezweryfikowane obszary.
2. **Valais** — osobne porcje danych wokół Aletsch i Zermatt/Matterhorn. Oddzielne przygotowanie i testy topologii dla każdej części.
3. **Centralna Szwajcaria i Gryzonia** — etap po zebraniu wyników wydajności i obserwacji z użytkowania poprzednich obszarów.
4. **Ticino i pozostałe pasma** — dopiero po weryfikacji lokalnych warstw, kategorii, zasad dostępu oraz pokrycia wysokości.

## Zasady techniczne

- Pobierać źródłowy swissTLM3D Wanderwege jako plik geodanych do przygotowania grafu. Nie odpytywać Overpass ani GeoAdmin o trasę podczas korzystania z aplikacji.
- Budować osobne, wersjonowane grafy obszarów z manifestem, sumą SHA-256, granicą rzeczywistego pokrycia, liczbą węzłów i odcinków oraz datą źródła. Nie powiększać istniejącego manifestu bez nowych danych.
- Ładować graf wybranego obszaru na żądanie w Workerze; nie pobierać wszystkich regionów przy starcie i nie łączyć niezależnych grafów bez zachowania zgodności ich węzłów na granicach.
- Zachować geometrię oraz połączenia źródłowe. Nie łączyć dróg przez skrzyżowania, nie dosztukowywać przerw i nie traktować przecięcia linii jako przejścia.
- Domyślnie dopuszczać szlaki piesze i górskie. Szlaki alpejskie, nieznana kategoria, ograniczenie dostępu, budowa oraz lodowiec pozostają wyłączone, dopóki osobna weryfikacja nie uzasadni inaczej.
- Kategorie swisstopo nie są stopniami trudności SAC. Aktualne otwarcie, kierunkowość piesza, dostęp z psem, śnieg i bezpieczeństwo pozostają „nieznane”, jeśli źródło nie potwierdza tych danych.
- Warstwy SWISSIMAGE i teren 3D pozostają dociągane kaflami. Warstwa szlaków jest opcjonalna, bez pobrania przy starcie. Zachować atrybucję swisstopo oraz limity fair use.
- Każdą porcję sprawdzić w testach Workerów: znana trasa w obrębie regionu, przejście przez połączenie między dolinami, granica, brak połączenia, wysokości i odrzucenie uszkodzonego grafu. Dodatkowo sprawdzić rozmiar pobieranych plików i zachowanie warstw w przeglądarce.

## Źródła

- [swisstopo swissTLM3D](https://www.swisstopo.admin.ch/en/landscape-model-swisstlm3d) — pokrycie, wersja 2.4, kategorie danych, formaty i układ LV95/LN02.
- [swisstopo terms for geodata](https://www.swisstopo.admin.ch/en/conditions-geodata) — Open Government Data i pobieranie danych.
- [swisstopo fair-use terms](https://www.geo.admin.ch/en/general-terms-of-use-fsdi) — warunki usług geo.admin.ch.
- [Warstwa swissTLM3D Wanderwege](https://api3.geo.admin.ch/rest/services/api/MapServer/ch.swisstopo.swisstlm3d-wanderwege/legend) — opis warstwy, wydawcy i data publikacji danych.
- [Oficjalne usługi WMTS](https://docs.geo.admin.ch/visualize-data/wmts.html) i [Terrain 3D](https://docs.geo.admin.ch/visualize-data/terrain-service.html) — formaty usług i konfiguracja z Cesium.

## Warunek rozpoczęcia pierwszego grafu

Wykorzystać aktualne oficjalne archiwum źródłowe oraz jego sumę kontrolną, wydzielić ciągły zasięg Berneńskiego Oberlandu i sprawdzić w GeoPackage atrybuty, układ wysokości, przerwy oraz liczbę obiektów. Dopiero po tych pomiarach ustalić rozmiar grafu i granice pierwszej paczki. Dotychczasowy folder roboczy nie zawiera archiwum źródłowego; bez niego nie da się uczciwie wygenerować ani zatwierdzić nowego grafu.

Pilot i jego obecny routing pozostają ograniczone do Jungfrau do czasu przejścia powyższej weryfikacji. Ten plan nie zmienia produkcji.

## Pierwszy etap wykonany lokalnie — Berneński Oberland

23.10.2026 przygotowano rozszerzony graf z tej samej zweryfikowanej paczki swissTLM3D Wanderwege (28.07.2026) i maski ostrożnościowej GLAMOS SGI2023. Zasięg grafu: 7.45–8.45°E / 46.35–46.82°N. Stary graf Jungfrau zastąpiono jednym plikiem, a jego nieużywaną kopię usunięto z `public/`, żeby nie wysyłać jej przy wdrożeniu.

Nowe punkty planera: Kandersteg, Adelboden i Meiringen. Weryfikacja grafu wykazała rzeczywiste trasy Kandersteg–Adelboden (kategoria piesza i górska) oraz Meiringen–Grindelwald (górska). Połączenia Kandersteg–Interlaken i Meiringen–Interlaken nie mają w tym zbiorze szlaku blisko wskazanego punktu; nie dodano ich do szybkich wyborów. Graf nie łączy przerw linią prostą.

Dodano granicę zasięgu w katalogu regionów, panoramiczne otwarcie, widoki Kandersteg/Adelboden/Meiringen, opisy PL/EN/DE oraz testy nowego grafu. Dane są wczytywane przez istniejący mechanizm routingu na żądanie. Skondensowany plik ma 13 166 388 B (około 12.6 MiB), poniżej limitu pojedynczego pliku Cloudflare Pages 25 MiB. To nie jest pomiar transferu ani pamięci na telefonie.

Ograniczenia: graf wyklucza 629 obiektów przecinających granicę ramki, 350 typów ścieżek niezweryfikowanych/alpejskich, 660 z ograniczeniami albo nieznanym dostępem, a także 2 odcinki przecinające bufor GLAMOS. Wynik ma jawne luki tam, gdzie sieć źródłowa nie zapewnia połączenia. Bieżąca dostępność, zamknięcia, kierunkowość dla pieszych, stopnie SAC i zasady psów pozostają niepotwierdzone. Nie wdrażano na produkcję.
