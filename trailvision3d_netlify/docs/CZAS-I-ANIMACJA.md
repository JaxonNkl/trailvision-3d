# Wspólny czas marszu i szybszy podgląd 3D

Gałąź testowa codex/unified-walking-time-faster-preview. Baza main 73f4613b90c9f8fb0f433161572f8c9ac7137af0 (PR21 już na produkcji). Bez merge/wdrożenia produkcyjnego w ramach tego zadania.

## Czas marszu

Jedno źródło obliczeń: src/walkingTime.mjs. Model produktu, nie zweryfikowana terenowo norma: (dystans / 4 km/h + podejście / 600 m/h + zejście / 1000 m/h) × współczynnik tempa. Spokojne: 1,25; standardowe: 1; żwawe: 0,8. Współczynnik dotyczy całego marszu. Przerwy doliczane raz, po zaokrągleniu marszu do minut. Etapy pokazują czas marszu bez przypisywania przerw. Zaokrąglanie etapów może dawać różnicę minuty względem sumy całej trasy.

Planer, podsumowanie/odprawa, Moje trasy, profil/etapy oraz filtr i porównanie propozycji używają tego samego modelu. Propozycje wykorzystują gotowe wysokości grafu i takie samo wygładzanie jak planer. Cesium jest tylko dotychczasowym fallbackiem wysokości; propozycje nie wymagają już aktywnego providera przy gotowych danych. W fallbacku liczba próbek i analiza są zgodne z planerem. Warunki, transport i trudności techniczne pozostają poza modelem. Kondycja nadal ogranicza dystans/podejścia niezależnie od wybranego tempa.

Brak podejść lub zejść pozostaje nieznany, a nie zerowy; czas z niepełnych danych jest jawnie opisany. Propozycje z niepełnymi wysokościami nie są reklamowane jako mieszczące się w budżecie czasu. Odprawa/zachód używają nowej godziny dotarcia. Czas to szacunek, nie gwarancja.

Tempo zapisuje się jako opcjonalne schedule.pace. Normalne tempo jest kanonicznie pomijane, więc dawne zapisy i nowe standardowe plany zachowują ochronę przed duplikatami. Format biblioteki 3, odczyt 1/2/3, limit 50 i oryginalne GPX pozostają bez zmian. Eksport/import kopii i przywracanie szkicu zachowują wolne/żwawe tempo. Zmiana tempa nie uruchamia ponownego routingu ani pobierania wysokości. Czasy dawnych zapisów wyświetlane są według nowego modelu; źródłowe statystyki nie są migrowane.

## Animacja

src/playbackTiming.mjs: ×1 = 300 s dla całego śladu. Domyślnie ×2 = 150 s (poprzednio 1800 s), opcje ×1/2/4/8/16. ×16 = 18,75 s. Pozostały czas podawany w minutach i sekundach. Zmiana mnożnika nie resetuje pozycji. Prędkość wizualizacji jest niezależna od marszu, tempa i przerw. Zachowano istniejącą interpolację kamery, ograniczenie kroku i renderowanie na żądanie; nie deklarujemy zwiększenia FPS. Przy bardzo szybkiej animacji widok pokonuje znacznie większą odległość w jednej klatce.

## Wykonane sprawdzenia

npm run check: 252/252, strict TypeScript, źródła/manifesty, build, SEO, bundle Workera i Pages Functions. Ostrzeżenia o dużym Cesium pozostają. Nowe testy obejmują zejścia/tempa/przerwy, niepełne dane, zgodność trzech konsumentów, brak reroutingu, legacy i backup biblioteki, walidację mnożnika oraz zachowanie pozycji.

Chrome headless, rzeczywisty graf i wysokości, zablokowane usługi zewnętrzne i API warunków: propozycja Śnieżka → Szrenica 6 h 24 min z przerwami przy żwawym tempie, po otwarciu identycznie w planerze. Zmiana na spokojne: 9 h 42 min, zapis i ponowne otwarcie zachowują wynik i tempo. Domyślna animacja i ×16 przesuwały pozycję; pauza zatrzymała ją. Viewporty 390×844 i 844×390 bez poziomego przepełnienia. Bez błędów JS. To nie test fizycznego telefonu ani pomiar płynności kamery na rzeczywistym terenie.
