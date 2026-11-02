# Start mapy na telefonie — 2 listopada 2026

## Zmiany

1. **Gwiazdy (sky box) po starcie.** Sześć obrazów gwiazd Cesium (ok. 850 KB, 35% danych pobieranych przed pokazaniem mapy) ładowało się w pierwszej klatce i konkurowało z terenem 3D. Przy ziemi dzienna atmosfera i tak je zasłania. Viewer tworzy własny sky box, który jest odłączany przed pierwszym rysowaniem i przywracany po gotowym katalogu miejsc albo wcześniej, gdy kamera wzniesie się powyżej 150 km (`src/deferredSkyBox.mjs`). Słońce, Księżyc i atmosfera bez zmian.
2. **Katalog miejsc.** Skały, miejscowości i przyroda pobierają się równolegle, a są dodawane w dotychczasowej kolejności. Usuwanie duplikatów korzysta z indeksu nazw zamiast porównywania każdego obiektu z wszystkimi wcześniejszymi (dla 3876 obiektów przyrody w Tatrach ok. 7,5 mln porównań). Te same progi odległości i reguła rodzaju dla Szwajcarii (`src/nearbyNames.mjs`; test porównuje wynik z poprzednim algorytmem).
3. **Znacznik `catalogStartMs`** obok istniejących znaczników startu.
4. **Pomiar w GitHub Actions** (`.github/workflows/benchmark.yml`): push do gałęzi `perf/**` porównuje produkcję z podglądem Cloudflare danego commita (dwie serie naprzemiennie); można go też uruchomić ręcznie z adresem. `tools/benchmark_browser.mjs` dostał wybór profili, profil telefonu na zwykłym 4G (9 Mb/s, 80 ms, CPU ×4, dotyk) i zasoby pobrane przed każdym etapem.

## Wyniki (GitHub Actions, emulacja, nie fizyczny telefon)

Tatry, profil „wolne łącze” (1,6 Mb/s, 150 ms, CPU ×4, 390×844), produkcja vs podgląd z tymi zmianami, po dwie serie:

| | Produkcja | Podgląd |
| --- | ---: | ---: |
| Dane pobrane przed pokazaniem mapy | 2390 KB | 1542 KB |
| `layer.json` terenu gotowy po | 13,4–14,3 s | 10,4 s |
| Czas pobierania `layer.json` | 3,9–5,8 s | 1,9 s |
| Mapa widoczna | 20,3–21,1 s | 20,4 s |

Mniej danych przed mapą we wszystkich profilach (−35%). Czas pokazania mapy w Actions się nie zmienił: maszyny GitHub nie mają GPU, WebGL jest renderowany programowo, a długie zadania głównego wątku (50–120 s łącznie) przesłaniają zysk sieciowy. Z tego samego powodu w Actions katalog startuje 60–120 s po mapie (`requestIdleCallback` nie dostaje bezczynności); w przeglądarce z GPU było to 0,25 s. **Czasy zależne od renderowania z Actions nie opisują telefonu; wiarygodne są bajty, kolejność i czasy pobierania.**

Przeglądarka desktopowej aplikacji Claude (komputer z GPU, viewport 375×812, bez ograniczania łącza): podgląd Tatr — mapa 2,8 s, start katalogu 3,0 s, katalog 3,6 s, gwiazdy pobrane w 3,57 s, bez błędów w konsoli; obraz otwarcia identyczny z produkcją. To jeden pomiar z nierównym cache, nie porównanie wydajności.

## Do sprawdzenia

- Pomiar z GPU i ograniczeniem łącza: `node tools/benchmark_browser.mjs <adres> <etykieta> <plik.json>` z `TRAILVISION_AUDIT_PROFILES=mobile-slow,mobile-4g` na komputerze z Chrome i Playwright, dla produkcji i podglądu.
- Fizyczny telefon (średni Android, starszy iPhone) na 4G.
- Następne kandydatki: kontrola terenu pobiera najdokładniejsze kafelki przy Śnieżce także dla Tatr i Bieszczad; koszt tysięcy obiektów Entity dla POI (punkt 4 audytu technicznego).
