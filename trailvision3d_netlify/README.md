# TRAILVISION 5.5.0 Atlas — Moje trasy TEST

Aplikacja Cesium z terenem 3D, modelami, trzema podkładami i planowaniem tras
po lokalnej sieci Karkonoszy i Gór Izerskich (Polska i Czechy).

## Moje trasy — 5.5.0

Nad polami startu i celu znajduje się rozwijana biblioteka „Moje trasy”.

- Do 50 nazwanych planów lokalnie w przeglądarce, każdy do 12 punktów.
- Zapisz jako nową: zapis bieżącego, poprawnie wyznaczonego planu pod nazwą.
- Otwórz: przyciągnięcie punktów do aktualnej sieci, przeliczenie trasy
  i dopasowanie kamery po uzyskaniu przebiegu. Nie zapisujemy wielkiej
  geometrii trasy ani modeli. Katalog nie pobiera sieci szlaków przy starcie.
- Edytuj punkty normalnymi narzędziami planera. „Aktualizuj otwartą” zastępuje
  wybrany zapis wraz z nazwą; „Zapisz jako nową” tworzy osobną kopię.
- Zmiany mapy nie nadpisują biblioteki automatycznie. Widać informację
  o niezapisanych zmianach. Otworzenie innego planu jest odwracalne przez Cofnij.
- Usuń: potwierdzenie wewnątrz listy. Usunięcie zapisu nie usuwa bieżącego
  planu z mapy. Biblioteka ma oddzielny klucz od automatycznego szkicu.
- Pobierz kopię: cały katalog jako JSON. Wczytaj kopię: sprawdzony plik JSON
  do 1 MB; dopisuje plany pod nowymi identyfikatorami, bez nadpisywania wpisów.
  Ponowny import tej samej kopii tworzy duplikaty, zgodnie z tym zachowaniem.
- Błędy lub brak miejsca w localStorage są komunikowane; aplikacja nie
  potwierdza nieudanego zapisu. Nieprawidłowe dane nie są automatycznie kasowane.
  Typowe nieaktualne próby aktualizacji/usuwania z innej karty są odrzucane.

Dane są przypisane do urządzenia, profilu przeglądarki i adresu strony
(origin). Inna domena/podgląd Cloudflare ma oddzielną bibliotekę.
Nie ma kont ani automatycznej synchronizacji. Czyszczenie danych przeglądarki
lub zakończenie sesji prywatnej może usunąć zapisy. Przenoszenie na telefon
odbywa się przez pobraną kopię JSON. GPX nadal eksportuje aktualną trasę,
zaś kopia JSON przechowuje nazwane plany i ich punkty. Przebieg otwieranej
trasy może zmienić się wraz z aktualizacją danych sieci.

### Sprawdzenie Moich tras po wdrożeniu

1. Wyznacz trasę, rozwiń Moje trasy, nadaj nazwę, kliknij Zapisz jako nową.
2. Odśwież stronę na tym samym adresie. Otwórz zapis; sprawdź punkty i linię.
3. Zmień przystanek. Sprawdź, że biblioteka nie zmieniła się sama; następnie
   kliknij Aktualizuj otwartą i otwórz wpis ponownie.
4. Zmień nazwę i użyj Zapisz jako nową; powinny istnieć dwa osobne zapisy.
5. Sprawdź Anuluj i Usuń zapis. Bieżący plan powinien pozostać na mapie.
6. Pobierz kopię JSON i wczytaj ją na telefonie, na tym samym lub innym
   urządzeniu. Import dopisuje trasy. Sprawdź odtwarzanie i GPX otwartego planu.

95 testów automatycznych i kompilacja zakończone powodzeniem. Testy biblioteki
obejmują walidację, zapis/odczyt, aktualizację, konflikty, usuwanie, limity,
kopie i integrację z produkcyjnym planerem przez adapter DOM/Cesium.
Brak nowego testu w rzeczywistej przeglądarce lub na telefonie.

## Poprawka 5.4.1: start i kolejne miejsca z kart obiektów

„Dodaj do trasy” na karcie miejsca dopisuje punkt na końcu planu, zgodnie
z kolejnością kliknięć. Ostatnie dodane miejsce staje się celem. Po drugim
punkcie uruchamia się wyznaczanie po sieci; po jego powodzeniu pojawia się
linia i staje się dostępne odtwarzanie/GPX. Podczas liczenia widoczny jest
komunikat. Przystanki dodawane polem „Dodaj przystanek” nadal trafiają
przed wcześniej ustalony cel — to odrębne pole do punktów pośrednich.

Po usunięciu celu poprzedni punkt staje się celem, jeżeli pozostają przynajmniej
dwa miejsca. Przywrócenie starszego, wielopunktowego planu bez flagi celu
również uruchamia jego przeliczenie. Więcej opcji → Przywróć ostatni szkic
pozwala odzyskać plan z poprzedniej wersji.

Trzy nowe testy wykonują rzeczywiste procedury przycisków z kart miejsc,
sprawdzając konfigurację linii, kolejność, dostępność odtwarzania, GPX,
cofanie, przywracanie starego planu i usunięcie celu. Są to testy z adapterem
DOM/Cesium, nie test w prawdziwej przeglądarce.

## Funkcje odziedziczone z 5.4.0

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

95 testów automatycznych przeszło; npm run build zakończone powodzeniem.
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
Konta, synchronizacja w chmurze, warianty widokowe i migracja silnika nie są częścią tej wersji.
