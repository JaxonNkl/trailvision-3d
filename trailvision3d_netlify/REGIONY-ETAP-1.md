# Regiony — etap 1: przygotowanie planera

Zmiana nie powiększa jeszcze zasięgu danych. Dostępne pozostają Karkonosze i Góry Izerskie. Nie dodaje przycisku wyboru niegotowych regionów i nie zmienia podkładu ani źródła terenu Cesium.

## Zmiany

- `src/regionCatalog.mjs` zawiera katalog dostępnych regionów, granice, wersję grafu i oddzielne przestrzenie pamięci podręcznej. Dotychczasowy region zachowuje dotychczasowe nazwy cache.
- Worker ładuje moduł manifestów wybranego regionu przez jawny import. Manifesty nadal są związane z kompilacją i weryfikowane sumami kontrolnymi. Nieznany region jest odrzucany przed pobraniem grafu.
- Jedna sesja Workera obsługuje jeden region. Nie wolno podmienić jej grafu i używać starych indeksów punktów. Klient udostępnia `dispose` oraz sygnał przerwania, który zatrzymuje Workera i oczekujące operacje.
- Plany i ostatni szkic zapisują `regionId`. Starsze zapisy bez tego pola oznaczają dotychczasowy region. Przy otwieraniu plany są przyciągane ponownie po współrzędnych do aktualnej sieci, jak wcześniej.
- Kopie zapasowe zachowują identyfikatory regionów z nowszej wersji aplikacji. Niedostępnego regionu nie otwieramy na innej sieci; zapis i bieżący plan pozostają zachowane.
- Format biblioteki nadal ma numer 3 i odczytuje wersje 1–3. Powtórny zapis starego planu w domyślnym regionie nie tworzy duplikatu. Pełne ślady GPX pozostają niezależne od grafu i zachowują oryginalne punkty.

## Zakres następnego etapu

Katalogi miejsc, warstwy wizualne, wyszukiwanie i interfejs nadal dotyczą obecnego obszaru. Przed dodaniem Sudetów trzeba przenieść również te zasoby do obsługi regionów, przygotować dane z zachowaniem topologii OSM, uzupełnić wysokości i zmierzyć wydajność. Nie wystarczy dopisanie nazwy do katalogu.

Przed produkcją: pełne `npm run check`, próba uszkodzonego grafu, test przeglądarkowy wyznaczenia i ponownego otwarcia planu, a następnie podgląd Cloudflare. Faktyczne wyniki w opisie PR; lista powyżej nie jest deklaracją wykonania testów.
