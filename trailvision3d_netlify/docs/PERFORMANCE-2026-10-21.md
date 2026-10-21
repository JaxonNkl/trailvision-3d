# Pomiar i ograniczenie kosztu etykiet — 21 października 2026

## Pierwszy pomiar produkcji przed zmianą

Chrome headless na komputerze macOS, widok 1440×900. Osobny kontekst przeglądarki dla każdego regionu, wyłączony cache HTTP. Dodatkowo Tatry przy 390×844, CPU ×4 oraz 1,6 Mb/s pobierania, 0,8 Mb/s wysyłania i 150 ms opóźnienia (symulacja, nie fizyczny telefon).

| Region / warunki | Widoczna mapa | Gotowy katalog miejsc | Sterta JS po katalogu |
| --- | ---: | ---: | ---: |
| Karkonosze i Izery | 3,23 s | 4,49 s | 166 MiB |
| Tatry | 3,09 s | 4,22 s | 169 MiB |
| Bieszczady | 3,05 s | 3,67 s | 99 MiB |
| Tatry, ograniczone łącze i CPU | 19,07 s | 35,75 s | 175 MiB |

W Tatrach ruch kamery przez 15 s: bez szlaków 60,0 FPS / p95 odstępu 18,1 ms, z włączonymi szlakami 59,9 FPS / p95 18,0 ms. To pojedyncza seria na jednym komputerze, nie gwarancja FPS ani uniwersalna ocena telefonów.

## Przyczyny i zmiana

Katalog tworzył etykiety Cesium dla tysięcy obiektów, choć selekcja widoku dopuszcza tylko kilka nazw. `createDeferredLabels` przechowuje opcje etykiety w WeakMap, tworzy jej właściwości Cesium dopiero po wyborze widocznego napisu i usuwa je po ukryciu. Obiekty, współrzędne, wyszukiwanie, punkty i dane do planowania pozostają dostępne. Kolizje nazw nadal sprawdzają tekst przed utworzeniem grafiki; ręcznie przygotowane etykiety zachowują dotychczasową obsługę.

Podczas startu callback renderowania wymuszał natychmiast kolejną klatkę do czasu ustabilizowania zdjęć i terenu. Zastąpiono to jednym łączonym sprawdzeniem co 100 ms; żądania wywołane przez nowe kafelki pozostają niezależne. Po odsłonięciu mapy timer jest usuwany. Zachowano 450 ms stabilizacji i 12 s granicy oczekiwania; jakość zdjęć, ustawienia LOD, rozdzielczość renderowania i providerzy nie są obniżane. Ograniczenie pracy podczas oczekiwania nie skraca czasu pobierania zdjęć przez wolne łącze.

## Powtarzanie pomiaru

Opcjonalny skrypt `tools/benchmark_browser.mjs` wymaga Playwright i zainstalowanego Google Chrome; nie dodaje tych zależności do budowania Cloudflare. Uruchomienie:

```
node tools/benchmark_browser.mjs https://adres-podgladu BASELINE /tmp/trailvision-performance.json
```

Gdy Playwright jest zainstalowany poza projektem, `TRAILVISION_PLAYWRIGHT_MODULE` może wskazywać jego moduł ESM. Skrypt otwiera świeże konteksty, mierzy kamienie milowe ładowania i długie zadania głównego wątku oraz używa istniejącego narzędzia pomiarowego Cesium do klatek. Zapisuje JSON na urządzeniu. Nie zmienia produkcji, biblioteki tras ani ustawień użytkownika.

Sterta JS to odczyt `performance.memory` w Chrome, nie całkowita pamięć RAM/GPU ani osobny pomiar Workera. Wielkości zasobów innych domen mogą być zerowe z powodu Timing-Allow-Origin; nie służą do obliczania całkowitego transferu zdjęć. Porównania czasu i pamięci wymagają powtórzeń i podobnego widoku, sprzętu oraz stanu cache; pojedynczy odczyt zależy też od chwili GC i dostępności providerów.

Testy jednostkowe obejmują brak alokacji etykiet dla 5000 nieaktywnych wpisów, alokację tylko dla wybranych, zwalnianie po ukryciu, zgodność pozostałych etykiet oraz łączenie/anulowanie timera startu. Oddzielne próby przeglądarkowe sprawdzają wyszukiwanie, warstwy i gotowe plany w trzech rozmiarach okna.
