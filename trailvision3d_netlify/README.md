# TRAILVISION 5.4.0 Atlas — edycja planu i pomiar płynności TEST

Aplikacja Cesium z terenem 3D, modelami, trzema podkładami i planowaniem tras
po lokalnej sieci Karkonoszy i Gór Izerskich (Polska i Czechy).

## Nowości

- Kliknij nazwę punktu na liście, aby zastąpić go miejscem z wyszukiwarki
  albo wskazać nową lokalizację na mapie. Działa również dla startu i celu.
- Przeciągnij uchwyt z numerem punktu, aby zmienić kolejność. Strzałki
  pozostają dostępne dla klawiatury i jako alternatywa dla przeciągania.
- Cofnij i Ponów: do 40 zmian w bieżącej sesji. Obejmuje dodanie, zastąpienie,
  usunięcie, przestawienie, odwrócenie, zamknięcie pętli, przywrócenie
  zapisanego planu oraz wyczyszczenie planu. Historia nie zapisuje geometrii
  tras ani danych terenu i nie utrzymuje się po przeładowaniu strony.
- Zmiany przeliczają trasę i aktualizują zapis planu w przeglądarce.
  Nowa zmiana usuwa możliwość ponowienia poprzednio cofniętych operacji.
- Spóźnione wyniki wyboru miejsca nie nadpisują nowszego planu.
- Warstwy → Sprawdź płynność mapy: pomiar klatek przez 15 s na żądanie,
  opcjonalna pamięć JS i pobranie wyników JSON. Wyniki pozostają lokalne.
  Zmiana warstw, rozmiaru mapy lub ukrycie karty przerywa pomiar.
- Zawiera optymalizację szlaków z 5.3.3: poziomy szczegółowości, wybór obszaru,
  limit 12 000 wejściowych punktów na batch, usuwanie geometrii po wyłączeniu,
  osobne dane punktów widokowych. Dane planera pozostają dokładne.

## Aktualizacja istniejącego repozytorium

ZIP aktualizacyjny wymaga pełnych danych i modeli z wersji 5.3.1 lub nowszej.
Rozpakuj i wgraj całą zawartość do głównego katalogu repozytorium,
zachowując ścieżki. Nie usuwaj pozostałych plików i katalogów.
Nie przesyłaj samego ZIP-a. Jeśli wcześniejszy projekt jest wgrywany
w pięciu częściach, najpierw dokończ wszystkie części.

Nie wystarczy samo src: nowe katalogi public/data/trail-display*.json
oraz trail-viewpoints*.json i tools/verify_build.mjs są wymagane.

Cloudflare Pages: npm run build, katalog dist. Zachowaj skonfigurowane
VITE_CESIUM_TOKEN dla danych terenu Cesium ion. Nie umieszczaj tokenu w ZIP-ie.
Paczka aktualizacji nie zawiera dist, node_modules, tokenów ani dużych
części danych planera i modeli, które pozostają w istniejącym repozytorium.

## Weryfikacja

78 testów automatycznych przeszło; npm run build zakończone powodzeniem.
Testy obsługi edytora i renderera wykonano z adapterami DOM/Cesium,
a nie w prawdziwej przeglądarce. Kompilacja sprawdza sumy kontrolne grafu
oraz nowych katalogów szlaków. Vite zgłasza znane ostrzeżenie o dużej
bibliotece Cesium; kompilacja nie kończy się błędem.

Lokalny podgląd został zablokowany przez środowisko (listen EPERM).
Nie przeprowadzono rzeczywistego testu UI na komputerze/telefonie,
profilowania GPU ani porównania FPS/RAM. Narzędzie pomiarowe umożliwia
zebranie wyników po wdrożeniu; samo jego dodanie nie dowodzi wzrostu FPS.

## Test po wdrożeniu

1. Wybierz Stóg Izerski → Przełęcz Okraj i dodaj przystanek.
2. Kliknij nazwę przystanku; zastąp go wyszukanym miejscem, następnie mapą.
3. Przeciągnij numer na początek listy, a potem użyj Cofnij i Ponów.
4. Usuń punkt i wyczyść plan; cofnij obie zmiany. Sprawdź Start/Cel.
5. Uruchom odtwarzanie i eksport GPX; porównaj z bieżącym planem.
6. Powtórz edycję na telefonie. Przeciąganie działa za uchwyt; reszta listy
   pozostaje przewijalna. Strzałki są dostępne, jeśli przeciąganie zawodzi.
7. Warstwy → Sprawdź płynność mapy. Przy tej samej kamerze i rozmiarze okna
   wykonaj dwa pomiary: szlaki OFF oraz ON. Poczekaj na wczytanie danych
   przed każdym pomiarem; obracaj mapę w podobny sposób.
8. Pobierz wynik JSON. Pamięć JS może być niedostępna; nie jest to całkowite
   zużycie RAM/GPU. Wykonaj osobne porównanie na komputerze i telefonie.

Planowanie nadal wybiera najkrótsze połączenia między kolejnymi punktami.
Moje trasy, konta, warianty widokowe i migracja silnika nie są częścią tej wersji.
