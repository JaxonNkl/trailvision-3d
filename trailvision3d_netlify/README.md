# TRAILVISION 5.8.0 Atlas — wygodniejsze planowanie TEST

Aplikacja Cesium z terenem 3D, modelami, trzema podkładami i planowaniem tras
po lokalnej sieci Karkonoszy i Gór Izerskich (Polska i Czechy).

## Podsumowanie wyprawy — 5.8.0

Po wyznaczeniu trasy panel przewija się do karty „Twoja wyprawa”. Karta pokazuje start i cel, łączny szacowany czas z przerwami oraz orientacyjną godzinę dotarcia. Dystans, podejścia i zejścia oraz trzy główne działania pozostają w dolnym podsumowaniu: podgląd 3D, zapis i GPX.

W „Godzina wyjścia i przerwy” podaj godzinę lokalną i pełne minuty przerw (0–1440). Domyślne wartości: 08:00 i 0 minut. Dotarcie po północy ma oznaczenie kolejnego dnia. Godziny są orientacyjne, bez wyboru daty, stref czasowych i uwzględnienia zmiany czasu. Przerwy dotyczą całej wyprawy; etapy nadal pokazują sam czas marszu. Przy brakujących wysokościach czas pomija podejścia i jest tak opisany. Błędne lub puste wartości nie dają fikcyjnej godziny dotarcia. Godzina i przerwy dotyczą bieżącej sesji; Moje trasy i GPX nadal przechowują dotychczasowy plan/dane trasy, bez harmonogramu.

Profil wysokości oraz lista etapów są zwinięte do rozwinięcia na żądanie. „Zapisz trasę” otwiera Moje trasy i ustawia kursor w nazwie; zapis potwierdza się tam, z zachowaniem zabezpieczenia przed duplikatami 5.7.1. Zmiana godziny/przerw nie uruchamia ponownie planera sieci.

125 testów automatycznych i npm run build: PASS. W lokalnej przeglądarce sprawdzono trasę Stóg Izerski → Śnieżka, zmianę godziny i przerw, dotarcie następnego dnia, rozwijanie etapów, skrót do zapisu i nieaktywny przycisk po zapisie. Obejrzano układ komputera i 390×844. Brak nowego testu fizycznego telefonu, rzeczywistych wysokości z tokenem, FPS/RAM i pełnej dostępności. Podkład lokalnie: Esri, bez tokenu terenu. ZIP jest aktualizacją dla pełnego repozytorium z danymi i modelami 5.3.1 lub nowszego.

## Ochrona przed powtórnym zapisem — 5.7.1

Po zapisaniu przycisk pokazuje „Trasa zapisana” i jest nieaktywny dla tego samego planu i nazwy. Zmiana nazwy pozwala utworzyć świadomą kopię, a zmiana punktów pozwala zapisać nowy wariant. Warstwa zapisu dodatkowo sprawdza istniejące rekordy — powtórne wywołanie nie tworzy duplikatu ani nie zmienia wcześniejszego zapisu. Działa też po odświeżeniu, bez limitu czasowego. Nie usuwa wcześniejszych kopii; import kopii zachowuje dotychczasowe działanie.

Weryfikacja 5.7.1: 118 testów automatycznych i kompilacja. Nowa poprawka sprawdzona w adapterze interfejsu i pamięci; bez nowego testu na fizycznym telefonie ani w przeglądarce.

## Wygodniejsze planowanie — 5.7.0

- Start i cel wybrane podczas pierwszego wczytywania sieci są zachowywane w kolejności. Wpisywanie kolejnego miejsca nie kasuje poprzedniego wyboru. Widać komunikat oczekiwania.
- Na telefonie formularz jest od razu rozwinięty; przycisk „Zobacz mapę” odsłania mapę. Większe przyciski i czytelniejsze opisy.
- Wyszukiwarka pokazuje typ miejsca, wysokość i pobliską miejscowość. Zapytanie wpisane przed wczytaniem katalogu uzupełnia wyniki automatycznie.
- Podstawowe warstwy są zebrane razem. Dodatkowe opcje są zwinięte. Szlaki nadal domyślnie wyłączone.
- Puste podsumowanie i pusty profil nie obciążają pierwszego ekranu. Odtwarzanie ma jasną nazwę „Zobacz trasę w 3D”, a długie czasy są podane w godzinach i minutach.

Aktualizacja wymaga istniejących danych i modeli 5.3.1 lub nowszych. Wgraj całą rozpakowaną zawartość paczki do głównego katalogu repozytorium, zachowując pozostałe pliki. Build: npm run build; publikowany katalog: dist.

Weryfikacja 5.7.0: 114 testów automatycznych, kompilacja i próba skompilowanego Workera. Lokalnie sprawdzono w przeglądarce plan Stóg Izerski → Śnieżka, szybki wybór punktów, wyszukiwanie przy starcie i układ w rozmiarze telefonu oraz komputera. Nie testowano fizycznego telefonu, rzeczywistych wysokości Cesium z tokenem ani FPS/RAM. Lokalny test mapy korzystał z podkładu Esri bez tokenu terenu.

## Profil i odcinki — 5.6.0

W planowaniu, pod listą punktów, znajduje się sekcja „Przebieg wyprawy”.

- Po wyznaczeniu trasy widać odcinki między kolejnymi przystankami, ich
  dystanse i szacowane czasy. Granice odcinków pochodzą z planera, dlatego
  działają również dla pętli, powrotów tą samą drogą i powtórzonych punktów.
- Po uzyskaniu wysokości pojawiają się wykres, najniższy i najwyższy punkt
  modelu terenu, podejścia i zejścia dla każdego odcinka. Całkowite podejścia
  i zejścia są widoczne także w dotychczasowym podsumowaniu.
- Wskaż wykres myszą lub dotknij go: odpowiadający punkt zostanie oznaczony
  na mapie. Kliknięcie/puszczenie palca przybliża kamerę do tego miejsca.
  Suwak pod wykresem działa też z klawiatury. Nie zmienia przebiegu trasy.
- Brak wysokości jest pokazany wprost. Nie rysujemy płaskiego fikcyjnego
  profilu i nie wyświetlamy zerowych przewyższeń. Odległości i odtwarzanie
  nadal działają, zaś czas jest opisany jako nieuwzględniający podejść.
- Przy błędzie można ponowić pobieranie wysokości bez ponownego wyznaczania
  trasy. Gdy teren 3D stanie się dostępny później, profil uzupełnia się sam.
- Wysokości próbkowane są w istniejących punktach trasy, według dystansu,
  z zachowaniem granic odcinków. Limit 1200 próbek; interpolacja według
  odległości, nie numerów wierzchołków. Oczekiwanie ograniczone do 25 s;
  spóźniona odpowiedź nie aktualizuje nowszej trasy. Samo upłynięcie limitu
  nie anuluje wszystkich wewnętrznych żądań sieciowych dostawcy terenu.
- Wykres ma najwyżej 600 punktów wizualizacji z zachowaniem ekstremów
  w przedziałach. To ograniczenie dotyczy wykresu, nie danych planowania.
- Dane po uzyskaniu wysokości trafiają również do GPX i odtwarzania
  uruchamianego po ich pobraniu. Moje trasy nadal zapisują lekki plan
  punktów; otwieranie przelicza trasę i pobiera aktualne wysokości.

Wysokości pochodzą z modelu terenu. Nie są niezależnie zweryfikowanymi
wysokościami n.p.m. i mogą różnić się od oznaczeń mapowych. Profil,
przewyższenia i czas są przybliżone; nie uwzględniają warunków i przerw.
Bez terenu 3D (VITE_CESIUM_TOKEN i dostęp do usługi) profil nie będzie
wypełniony. Dostępność samego podkładu satelitarnego nie potwierdza
pobrania wysokości.

### Sprawdzenie profilu po wdrożeniu

1. Wyznacz trasę z przynajmniej jednym przystankiem. Sprawdź, że odcinki
   mają właściwe nazwy i ich dystanse sumują się do całej trasy.
2. Poczekaj na profil; porównaj sumę podejść/zejść odcinków z podsumowaniem
   całkowitym (zaokrąglenia poszczególnych wartości mogą dać drobną różnicę).
3. Wskaż różne miejsca wykresu i użyj suwaka. Sprawdź znacznik na mapie,
   etykietę dystansu/wysokości oraz przybliżenie po kliknięciu.
4. Powtórz na telefonie i za pomocą klawiatury.
5. Zmień kolejność punktów lub otwórz Moje trasy; wykres powinien dotyczyć
   nowego planu, a znacznik starego profilu zniknąć.
6. Przy braku wysokości sprawdź komunikat i dostępność odtwarzania/GPX.
   Po odzyskaniu dostępu do terenu użyj ponawiania.
7. Sprawdź eksport GPX po uzyskaniu wysokości oraz odtwarzanie planu.

106 testów automatycznych, kompilacja i próba skompilowanego Workera
w adapterze Node zakończone powodzeniem. Testy UI wykorzystują adapter
DOM/Cesium. Brak potwierdzenia wyglądu i obsługi w prawdziwej przeglądarce
oraz na telefonie; nie pobrano rzeczywistych wysokości z tokenem.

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

106 testów automatycznych i kompilacja zakończone powodzeniem. Testy biblioteki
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

106 testów automatycznych przeszło; npm run build zakończone powodzeniem.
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
