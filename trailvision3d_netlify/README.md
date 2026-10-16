# TRAILVISION Karkonosze — 5.2.1 ATLAS — KARKONOSZE I IZERY TEST

Planowanie po lokalnej sieci szlaków i dróg pieszych, z zachowaniem Cesium,
trzech podkładów, modeli 3D, wyszukiwania, kart obiektów i symulacji z 4.1.
Kod źródłowy i gotowa kompilacja dist są w tej paczce.

## Poprawka 5.2.1: spokojne ładowanie mapy

Obiekty OSM powstają z entity.show=false i label.show=false. Dopiero filtr
widoczności odsłania wybrane obiekty; żaden etap ładowania przyrody nie pokazuje
wszystkich nazw. Poprzednio etykiety miały domyślną widoczność aż do końca
wczytywania kategorii, mimo przerw między partiami.

W widoku całego regionu szczegółowe POI są ukryte, pozostają nazwy miejscowości.
Przyroda pojawia się dopiero przy wysokości kamery do 6500 m i odległości do
4500 m: maksymalnie 3 etykiety (6 przy wyłączonych inteligentnych etykietach).
Skały, drobne osady i obiekty noclegowe mają również progi zbliżenia i limity.
Nazwy przyrody mają neutralny jasny kolor zamiast jaskrawej zieleni.
Wyszukiwanie, punkty planu i warstwy zachowują swoje funkcje.

27 testów automatycznych i build przechodzą. Nowy test wykonuje produkcyjną
funkcję dodawania POI z adapterem Cesium/DOM i sprawdza ukrycie wszystkich
181 obiektów na granicach trzech asynchronicznych partii ładowania.
Nie wykonano testu wizualnego w przeglądarce. Nagrania MOV nie udało się
zdekodować w środowisku; diagnoza opiera się na kodzie i testach regresji.

## Wersja 5.2: orientacja i Góry Izerskie

Widok startowy obejmuje cały region Karkonoszy i Gór Izerskich. Nazwy głównych
miejscowości są osobną lekką warstwą: Świeradów-Zdrój, Szklarska Poręba,
Karpacz, Jelenia Góra, Harrachov, Liberec i inne. Działają również na Satelicie.
Przełącznik „Miejscowości” je wyłącza. Wioski pojawiają się bliżej; nazwy mają
własny budżet i nie konkurują z kilkoma najbliższymi skałami/schroniskami.
Przycisk „Region” przywraca widok całości. Na telefonie karta jest początkowo
zwinięta, aby odsłonić mapę. Nazwę miejscowości można wybrać do planowania.

Zakres danych i routingu: 15.00–15.90 E, 50.60–51.00 N. Nowe dane pochodzą
z publicznych plików Geofabrik Dolnego Śląska i kraju libereckiego, stan
OSM 15.10.2026 20:21 UTC. Starszy wycinek czeskich Karkonoszy zachowany.
Suma kontrolna i pochodzenie: public/data/manifest.json. Źródła:
https://download.geofabrik.de/europe/poland/dolnoslaskie.html
https://download.geofabrik.de/europe/czech-republic/liberecky.html
Dane © OpenStreetMap contributors, ODbL 1.0.

Sieć: 588 693 węzły, 1 221 088 skierowanych krawędzi; znane ograniczenia
foot/access i dostęp warunkowy wykluczane. To nie jest baza bieżących zamknięć.
Testy połączeń: Świeradów → Stóg Izerski około 3.66 km, Smrk 6.23 km,
Jizerka 14.30 km, Szklarska Poręba 18.51 km (najkrótsze trasy lokalnej sieci).

Obliczenia i odczyt dużego grafu w Workerze, poza wątkiem mapy. Sieć pobierana
dopiero przy planowaniu, bez wywołań Overpass w aplikacji. Graf i opcjonalne
nawierzchnie podzielone na pliki poniżej limitu Pages 25 MiB. Nie usuwaj części
routing-nodes-*, routing-links-* ani surface-elements-*. Kolorowe szlaki nadal
wyłączone na starcie; łączenie odcinków zmniejszyło ich liczbę do 924 linii.

Odtworzenie danych (pliki PBF pobierz oddzielnie, nie są potrzebne do npm build):
python3 tools/extract_region_pbf.py /sciezka/dolnoslaskie-latest.osm.pbf /sciezka/liberecky-latest.osm.pbf
python3 tools/merge_trail_lines.py
python3 tools/build_routing.py
python3 tools/split_catalogues.py

25 testów automatycznych i build przechodzą. Kontrola wizualna nowego widoku
w przeglądarce, fizycznego telefonu i pomiary FPS pozostają do wykonania.

## Poprawki 5.1.1

- „Odtwórz” z planowania wybiera aktualny plan z mapy, również po imporcie GPX.
  Niekompletny plan pozostawia planowanie otwarte zamiast odtwarzać stary GPX.
- Osobne przyciski „Odtwórz plan z mapy”, „Odtwórz wgrany GPX”, „Usuń GPX”.
  Usunięcie aktywnego GPX zatrzymuje symulację i usuwa ślad oraz znaczniki.
  Usunięcie zapamiętanego GPX podczas odtwarzania planu nie przerywa planu.
- Polski przycisk „Wybierz plik GPX”. Język okna systemowego zależy od urządzenia.
- Oznaczenia szlaków domyślnie wyłączone. Dane wizualizacji szlaków i punktów
  widokowych wczytywane na żądanie. Sieć routingu nadal działa niezależnie.
- POI tworzone partiami; etykiety nie są przeliczane przy nieruchomej kamerze,
  chyba że zmieniły się dane/teren. Ukryta trasa demonstracyjna nie tworzy linii przy starcie.
- Opóźnione pobranie wysokości planu nie odsłania jego podglądu w innym trybie.

18 testów automatycznych i build przechodzą. Pięć testów regresji odtwarzania
uruchamia kod produkcyjnych handlerów z adapterem DOM/Cesium w Node.
Nie zastępuje to testu przeglądarki/WebGL. Brak pomiarów czasu startu i FPS
na telefonie; nie gwarantujemy całkowitego braku przycięć.

## Nowy interfejs Atlas

Grafit, ciepła biel, turkus i fiolet planowanej trasy. Własny zestaw ikon SVG,
bez zewnętrznych fontów i bibliotek interfejsu. Obsługa ograniczenia animacji
prefers-reduced-motion i widoczne stany fokusu klawiatury.

Górna nawigacja: Odkrywaj / Zaplanuj / Odtwórz. Domyślnie otwarte planowanie.
Wyszukiwanie startu i celu bezpośrednio w formularzu, osobne pole przystanku,
podpowiedzi obsługiwane klawiaturą (strzałki, Enter, Escape). Cel można wybrać przed startem. Wyszukiwanie
obsługuje pominięcie polskich i czeskich znaków i priorytetyzuje dokładną nazwę.

Podsumowanie dystansu, przewyższeń i eksportu pozostaje u dołu karty.
Warstwy mapy mają osobny przycisk na mapie. Profile, import GPX i kamery są
w Odtwórz. Trasa demonstracyjna nie zasłania mapy w trybie planowania.
Karty miejsc zachowują wybór startu/celu i dodanie punktu pośredniego.

Telefon: dolna karta, której wysokość można przełączać uchwytem (kliknięcie
lub gest w górę/dół). Wybieranie na mapie zwija kartę. Strzałka lub Pokaż kartę
przywraca formularz. Warstwy mają osobny panel. Uwzględniono safe-area.

Plansza docs/design/ATLAS_DESIGN_BOARD.png przedstawia projekt wizualny.
Nie jest zrzutem aplikacji ani potwierdzeniem poprawnego renderowania CSS.
Mapa na planszy jest schematem. W aplikacji nadal używany jest Cesium.

## Planowanie trasy

1. Wybierz tryb „Zaplanuj” i wyszukaj start oraz cel w osobnych polach.
2. Możesz użyć ikon mapy przy polach lub „Wybierz na mapie”. Pierwszy punkt jest startem,
   ostatni celem, a pozostałe punktami pośrednimi. Klikaj powierzchnię mapy.
   Na telefonie panel schowa się, aby odsłonić mapę. Zakończ wybieranie przyciskiem
   nad mapą; panel przywrócisz przyciskiem w prawym górnym rogu.
3. Możesz też wyszukać obiekt, otworzyć jego kartę i użyć „Start tutaj”,
   „Cel tutaj” albo „Dodaj do trasy”. Najprościej zacząć od startu.
4. Fioletowa linia jest podglądem planu. Turkusowa pozostaje trasą symulacji.
   Plan można odwrócić, zamknąć w pętlę, usunąć dowolny punkt lub cofnąć ostatni.
5. „Odtwórz trasę” przenosi plan do odtwarzania, profilu i kamer.
   „GPX” pobiera plik z przebiegiem planu. Maksymalnie 12 punktów planu
   i 12000 punktów geometrii trasy.
6. Plan zapisuje się w tej przeglądarce. Po ponownym otwarciu kliknij
   „Przywróć zapisany plan”. Wyczyść plan usuwa ten lokalny zapis.

Punkty są przyciągane do najbliższego wierzchołka sieci w promieniu 250 m.
Lista pokazuje przesunięcie. Dystans obejmuje przebieg po sieci, bez dojścia
od klikniętego miejsca do przyciągniętego punktu.
Brak połączenia daje komunikat, nigdy prostą linię zastępującą szlak.
Najkrótszy przebieg jest liczony po długości sieci; brak wyboru wariantu
krajobrazowego, trudności, dostępności dla wózka czy preferowanego koloru szlaku.

## Dystans, czas i wysokości

Dystans jest długością wyznaczonego przebiegu na powierzchni kuli.
Czas jest orientacyjnym obliczeniem przy 4 km/h. Gdy są wysokości, dodawana
jest 1 godzina na każde 600 m podejścia. To nie jest rzeczywisty czas użytkownika.
Wysokości wymagają działającego Cesium World Terrain. Próbkowanych jest
maksymalnie około 1200 pozycji; pośrednie wysokości są interpolowane.
Przewyższenia i profil są przybliżeniem z DEM, nie pomiarem terenowym.
Bez wysokości wartości podejść i zejść pozostają „—”, profil jest niedostępny,
a GPX nie zawiera elementów ele. Eksportuj po zakończeniu pobierania wysokości,
jeżeli chcesz zawrzeć je w pliku. Błąd wysokości nie blokuje planu ani eksportu.

## Zakres sieci i ograniczenia

Karkonosze i Izery: 15.00–15.90 E, 50.60–51.00 N. Dane z 15.10.2026.
Sieć ma 101342 wierzchołki i 204316 skierowanych połączeń.
Źródło: dołączone surface.json oraz trails.json; graf: public/data/routing.json.
Narzędzie odtworzenia grafu: tools/build_routing.py (standardowy Python 3).
Wykluczono znane odcinki foot=no/private, access=no/private bez jawnego
zezwolenia pieszego i warunkowe ograniczenia z dostępnego źródła.
Uwzględniono kierunkowość oneway:foot. Dla części kolorowych szlaków nie ma
pełnych metadanych dostępu. Sieć łączy wspólne współrzędne wierzchołków;
nie tworzy skrótów przez samo przecięcie linii na rysunku.
Nie wszystkie drogi OSM są w tym wycinku. Mogą występować braki połączeń,
nieaktualne ograniczenia i błędy topologii. Nie ma bieżącej bazy zamknięć,
warunków sezonowych, pogody ani zagrożeń. Przed wędrówką sprawdź dostępność
wybranych szlaków. Aplikacja jest prototypem planera, nie nawigacją terenową.

Aplikacja nie odpytuje Overpass podczas działania. Sieć i POI są lokalne,
ale kafelki satelitarne/OSM i teren 3D wymagają internetu. Nie jest to pełny offline.

## GitHub i Cloudflare Pages

Rozpakuj ZIP i wgraj zawartość do repozytorium. package.json powinien być
w katalogu głównym projektu. Cloudflare: npm run build, output dist, Node.js 22.
Folder dist możesz pominąć w repozytorium przy kompilacji przez GitHub.
Zachowaj VITE_CESIUM_TOKEN do World Terrain i World Imagery. To publiczny
webowy token, widoczny w przeglądarce; ogranicz go do własnych domen.
Po zmianie tokenu wykonaj kompilację. Gotowe dist z tej paczki nie zawiera
tokenu: działa z satelitą Esri i elipsoidą, bez rzeźby terenu i przewyższeń.
Direct Upload: wgraj zawartość dist. Nie otwieraj plików przez file://.

Lokalnie: npm ci, npm run dev. Dla DEM użyj .env.local na wzór .env.example.
Testy algorytmu: npm test. Kompilacja: npm run build. Podgląd: npm run preview.

## Zachowane funkcje

Satelita / OSM / Hybryda, niezależne kategorie, wyszukiwarka, karty obiektów,
inteligentne etykiety, import GPX, kamery drona i turysty, profil oraz regulacja
modelu obserwatorium. Pozycja modelu oparta na obrysie OSM, detale przybliżone.
29 modeli zachowano z release 4.1. Podgląd modelu: /model-preview.html.
Kamera turysty nie ma detekcji kolizji. Warstwy nachylenia/ekspozycji są
wzajemnie wykluczające i zastępują poziomice. Dostępne tylko z terenem 3D.

## Weryfikacja

Kompilacja oraz trzynaście testów routingu, wyszukiwania i wyboru punktów przeszły pomyślnie.
Nie wykonano kontroli interfejsu Atlas w przeglądarce: środowisko zablokowało
lokalny serwer, a polityka przeglądarki odmówiła otwarcia lokalnego HTML.
Nie sprawdzono funkcji wysokościowych z tokenem, telefonu fizycznego ani wdrożenia.
Dokładny zakres: WERYFIKACJA.txt. Nie przenosimy wyników wcześniejszych testów UI na Atlas.

Dane: © OpenStreetMap contributors, ODbL 1.0:
https://www.openstreetmap.org/copyright
https://opendatacommons.org/licenses/odbl/1-0/
Kafelki OSM: https://operations.osmfoundation.org/policies/tiles/
Satelita zastępcza Esri World Imagery z atrybucją w Cesium.
Starsze instrukcje i podglądy są w docs/historia i mogą być nieaktualne.
