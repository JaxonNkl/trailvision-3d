# Pomiary i walidacja zmian wydajności — 19.10.2026

## Sprawdzenia automatyczne

`npm run check`: 241/241 testów, strict TypeScript, kontrola źródeł regionalnych, build, SEO, zbudowany Worker oraz funkcje Pages przeszły. `node tools/check_built_worker.mjs --tamper`: uszkodzone dane odrzucone. Zachowano ostrzeżenia Vite o dużych fragmentach Cesium. JS mapy nadal ma około 4,48 MB; ta zmiana nie usuwa kosztu pobierania silnika.

Test pełnego grafu sprawdza każdą współrzędną i każdą skierowaną krawędź względem źródłowych JSON. Nie uproszczono grafu routingu. Testy obejmują też awarię pamięci podręcznej, niewłaściwe wersje/sumy, wyłączenie warstwy podczas pobierania i zatrzymanie pętli odtwarzania.

Dodatkowo odtworzono czyste budowanie przy wyłączonych automatycznych hookach npm (`--ignore-scripts`): brak wygenerowanych manifestów powodował TS2307. Przygotowanie danych jest teraz jawnym krokiem skryptów dev/test/typecheck. Budowanie w tym trybie po usunięciu obu manifestów zakończyło się powodzeniem.

Dodatkowo odtworzono błąd starszego kompilatora esbuild 0.17.19: `Expected ";" but found "with"` w module wersji importowanym pośrednio przez funkcję statusu szlaków. Czystą geometrię przeniesiono do geoDistance.mjs; funkcje nie importują UI ani grafu. Kontrola bundlowania sprawdza tę granicę zależności.

Podgląd Cloudflare ujawnił dodatkową kompresję zasobów .gz: po rozpakowaniu transportu fetch nadal zwracał zawartość oryginalnego pliku gzip. Loader obsługuje teraz oba warianty, ogranicza rozpakowanie do rozmiaru z manifestu i sprawdza końcowy SHA-256 przed zapisaniem w cache. Dodano regresję dla kompresji CDN, przekroczenia rozmiaru i uszkodzonych danych.

## Osobny proces Node — graf

Porównanie wcześniejszej implementacji z PR20 ae5ef58 i nowego loadera, ten sam komputer i trasa Stóg Izerski → Sowia Przełęcz. Każdy wariant w osobnym procesie; po załadowaniu wymuszono GC. Liczono zachowaną stertę JS i ArrayBuffers, nie cały RAM, RSS, aplikację ani GPU.

| Pomiar jednej próby | Wcześniej | Teraz |
| --- | ---: | ---: |
| Sterta JS + ArrayBuffers | 235,08 MiB | 40,30 MiB |
| Przygotowanie z lokalnego systemu plików | 683 ms | 230 ms |
| Wyznaczenie badanej trasy | 85 ms | 29 ms |
| Dystans | 45 424,462563 m | 45 424,462563 m |
| Liczba punktów | 1939 | 1939 |

To nie porównanie czasu wczytywania przez internet ani rozkład wyników na urządzeniach użytkowników. Przygotowane cztery pliki gzip mają 6 336 861 B. Kompresja gzip dotychczasowych części JSON w tym samym narzędziu dała 8 659 909 B; nie porównywano z algorytmem Brotli Cloudflare.

## Chrome headless — kontrolowane testy przeglądarkowe

Zewnętrzne podkłady, teren i pogoda były blokowane w tych lokalnych testach. Sprawdzano kod aplikacji, a nie dostępność usług dostawców.

- Start nie pobierał nawierzchni. Po włączeniu szerokiego widoku pobrano tylko katalog przeglądowy 685 083 B i pokazano zbiorczą geometrię. Wyłączenie warstwy przebiegło poprawnie.
- Przy nieruchomym, ustabilizowanym widoku licznik wywołań rysowania WebGL nie wzrósł przez 1,2 s. To wynik jednej kontrolowanej sesji; rzeczywiste doczytywanie zdjęć/terenu może wywoływać kolejne klatki.
- Pierwsze planowanie pobrało cztery części CSR; po przeładowaniu strony plan działał bez pobrania tych plików. Następnie uszkodzono w lokalnym IndexedDB jeden bufor współrzędnych; kolejna próba pobrała tylko ten plik i poprawnie wyznaczyła trasę. Bez błędów JS.
- GPX 5001 punktów: odtwarzanie przesuwało trasę, pauza zatrzymywała postęp, a przesuwanie kursora nie przebudowywało polilinii profilu. Zapis zachował wszystkie 5001 punktów.
- Układy 390×844 i 844×390: brak poziomego przepełnienia, działające przyciski odtwarzania i profil. Nie testowano fizycznego telefonu.

## Granice tej zmiany

Nawierzchnie są tylko wizualizacją opisanych tagów OSM. W oddaleniu stosuje się próbkowany widok; bliski katalog ma około 6,5 MB i można go w przyszłości podzielić na mniejsze kafelki. Jednocześnie mogą istnieć stara widoczna partia i nowa partia w przygotowaniu. Dane są zwalniane po wyłączeniu.

Cache grafu nie jest pełnym trybem offline, nie migruje Moich tras do IndexedDB i nie dodaje wysokości do grafu. Nie zmieniono dostawcy zdjęć ani terenu. Pilot HD pozostaje odłożony. Pozostałe propozycje opisuje AUDYT-TECHNICZNY.md.
