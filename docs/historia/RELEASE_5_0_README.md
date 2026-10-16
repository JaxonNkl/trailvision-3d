# TRAILVISION Karkonosze — Release 5.0 TEST

Planowanie po lokalnej sieci szlaków i dróg pieszych, z zachowaniem Cesium,
trzech podkładów, modeli 3D, wyszukiwania, kart obiektów i symulacji z 4.1.
Kod źródłowy i gotowa kompilacja dist są w tej paczce.

## Planowanie trasy

1. Rozwiń „Zaplanuj trasę · 5.0”.
2. Włącz dodawanie punktów kliknięciem mapy. Pierwszy punkt jest startem,
   ostatni celem, a pozostałe punktami pośrednimi. Klikaj powierzchnię mapy.
   Na telefonie panel schowa się, aby odsłonić mapę. Zakończ wybieranie przyciskiem
   nad mapą; panel przywrócisz przyciskiem w prawym górnym rogu.
3. Możesz też wyszukać obiekt, otworzyć jego kartę i użyć „Ustaw start”,
   „Ustaw cel” albo „Dodaj punkt pośredni”. Najprościej zacząć od startu.
4. Fioletowa linia jest podglądem planu. Turkusowa pozostaje trasą symulacji.
   Plan można odwrócić, zamknąć w pętlę, usunąć dowolny punkt lub cofnąć ostatni.
5. „Użyj w symulacji” przenosi plan do odtwarzania, profilu i kamer.
   „Eksport GPX” pobiera plik z przebiegiem planu. Maksymalnie 12 punktów planu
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

Karkonosze: 15.35–15.90 E, 50.60–50.85 N. Wycinek danych z 15.10.2026.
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

Kompilacja i osiem testów algorytmu przeszły pomyślnie. Nie wykonano kontroli
interfejsu 5.0 w przeglądarce: środowisko zablokowało lokalny serwer podglądu.
Nie sprawdzono funkcji wysokościowych z tokenem, telefonu fizycznego ani wdrożenia.
Dokładny zakres: WERYFIKACJA.txt. Nie przenosimy wyników testów UI 4.1 na 5.0.

Dane: © OpenStreetMap contributors, ODbL 1.0:
https://www.openstreetmap.org/copyright
https://opendatacommons.org/licenses/odbl/1-0/
Kafelki OSM: https://operations.osmfoundation.org/policies/tiles/
Satelita zastępcza Esri World Imagery z atrybucją w Cesium.
Starsze instrukcje i podglądy są w docs/historia i mogą być nieaktualne.
