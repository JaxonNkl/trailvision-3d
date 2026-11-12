# Lżejszy start strony i planera

Zmiana bazuje na main 799b5bb. Produkcyjny pomiar przed zmianą: około 3,49 MB zdjęć bez przewijania w profilu 390×844/DPR3, w tym 2,90 MB kart pasm; 82 żądania kafelków Mapy.com dla 41 URL-i oraz automatyczne ładowanie terenu po odsłonięciu płaskiej mapy. To pomiar laboratoryjny bez spowalniania CPU/sieci, nie fizyczny telefon.

## Zdjęcia strony głównej

Karty mają warianty WebP 480/960/1440 px z istniejących fotografii. Pełnowymiarowe zdjęcia tła i ich licencje pozostają. Metadane i SHA-256 nowych plików zawiera site/region-card-assets.json; źródła to te same zdjęcia opisane w dokumentacji i stopce. To kadrowanie i kompresja pod tymi samymi licencjami, bez generowania krajobrazów.

region-images.js przypisuje sieciowy src/srcset dopiero w odległości 240 px od viewportu. Obsługuje brak IntersectionObserver. Noscript zawiera prawdziwe zdjęcie, a tekst i linki pozostają w statycznym HTML. Wymiary i dotychczasowy rozmiar kart zapobiegają zmianom układu. Nowy skrypt jest wersjonowany treścią tak jak reszta publicznych assetów. Budżet HTML strony głównej pozostaje 100 kB dla każdego języka.

Przygotowanie zdjęć jest oddzielną operacją offline: tools/prepare_region_cards.mjs, ze sharp lub wskazanym modułem TRAILVISION_SHARP_MODULE. Wyniki są commitowane. Build Cloudflare nie instaluje sharp i nie rekompresuje fotografii.

## Wyszukiwanie

prepare:data generuje planning-places.json dla każdego polskiego regionu, po rozpakowaniu jego źródeł. Indeks zawiera rzeczywiste nazwy, współrzędne, kategorie i opcjonalne wysokości z istniejących katalogów OSM. Brak wysokości pozostaje nieznany. Nie zmienia grafu routingu, podpowiedzi nie zależą już od utworzenia Entity w Cesium. Szwajcaria używa katalogów już obecnych w swoim regionalnym module.

Indeks startuje zaraz po wczytaniu regionalnych assetów. searchStartMs/searchReadyMs mierzą ten etap osobno od catalogStartMs/catalogReadyMs, które nadal opisują oznaczenia mapy. Jeśli indeksu nie da się pobrać lub zweryfikować, dotychczasowy katalog Entity wciąż dostarcza wyniki. Te generowane indeksy nie są przechowywane w Git i powstają automatycznie podczas CI/build.

## Teren na żądanie

Płaska mapa nie uruchamia providera DEM po mapReady. Wczytanie następuje po przycisku 3D, ręcznym przechyleniu mapy lub wejściu do podglądu 3D. Powtórne żądania w trakcie korzystają z istniejącej obietnicy activateTerrain; gotowy provider jest zachowany. Pozostają walidacja rzeczywistych wysokości i możliwość ponowienia po błędzie. Nowy stan oczekiwania na wybór 3D jest przetłumaczony na PL/EN/DE.

Planowanie i profil korzystają nadal ze zweryfikowanych wysokości grafu; nie trzeba pobierać kafelków 3D, aby obliczyć trasę. Poprawka przeciągania linii przed załadowaniem DEM pozostaje. Nie zmieniono formatu zapisów, PWA, dostawców map ani ich atrybucji.

Testy regresji obejmują odraczanie zdjęć, fallback bez obserwatora, kompletne strony PL/EN/DE, hashe/budżety obrazów, przygotowanie indeksów wszystkich polskich regionów, wyszukiwanie bez Entity i niewłaściwe dane. Kontrole integracji zachowują start płaski i aktywację terenu dla widoków 3D. Wyniki przeglądarkowe i CI należy raportować z faktycznie wykonanego przebiegu; sam build nie potwierdza FPS ani działania fizycznego iPhone’a.

## Pomiar podglądu f8d7e49

Izolowany profil Brave 390×844/DPR3, bez ograniczenia CPU/sieci, pojedynczy przebieg: na wejściu strona pobrała tylko zdjęcie główne, bez dziewięciu zdjęć kart (około 2,90 MB mniej niż baza). Płaska mapa: 41 żądań Mapy.com / 41 unikalnych URL-i, zero żądań .terrain; baza miała 82 / 41 i 41 plików terenu. Liczba żądań nie jest pomiarem bajtów na łączu ani naliczeń dostawcy.

mapReady: 1944 ms vs 2210 ms; searchReady: 752 ms, dekoracyjny katalog: 2883 ms. To pojedyncza obserwacja laboratoryjna, nie gwarancja przyspieszenia ani test fizycznego telefonu. Brak pomiaru FPS i Core Web Vitals. Trasa Karpacz–Szrenica została wyznaczona przed aktywacją DEM; przycisk podglądu uruchomił rzeczywisty teren 3D.

Kontrola DE wykryła także istniejącą kolizję tłumaczenia słowa start z wewnętrzną rolą pola formularza. Transformacja źródła zachowuje teraz małe tokeny ASCII; teksty widoczne nadal tłumaczą jawne t() i obserwator DOM. Test regresji wykonuje wiązanie pól we wszystkich trzech językach, zachowując te same identyfikatory DOM.
