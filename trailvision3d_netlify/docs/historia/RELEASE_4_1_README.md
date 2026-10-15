# TRAILVISION Karkonosze — Release 4.1

Pakiet zawiera kod źródłowy oraz gotową kompilację w `dist`.
Numer 4.1 oznacza wydanie aplikacji; wcześniejsza paczka „4.2 Obserwatorium”
była roboczym wariantem modelu. Wszystkie jego funkcje są w tym wydaniu.

## Co zmieniono

- Trzy tryby: Satelita, OSM, Hybryda. Dane szlaków i obiektów są lokalne;
  aplikacja nie wysyła zapytań do Overpass.
- Turkusowa trasa GPX z ciemnym obrysem i wyższą kolejnością rysowania.
  Szlaki OSM zachowują pięć kolorów i biały obrys, również dla czarnego szlaku.
- Wyszukiwanie obiektów, karty z kategorią, dostępną wysokością, źródłem
  oraz przyciskiem zbliżenia. Karty działają też po kliknięciu obiektu na mapie.
- Ograniczenie nakładania etykiet na ekranie przy włączonych inteligentnych nazwach.
- Zwijane sekcje panelu, większe przyciski i automatyczne chowanie panelu
  po wyborze obiektu na małym ekranie.
- Widok całej trasy dopasowany do jej rozmiaru; pauza przy przejściu do tego
  widoku; anulowanie lotu kamery przy zmianie trybu, profilu i odtwarzania.
  Kamera pozostaje wygładzana w każdej klatce, profil odświeża się do 10 razy/s.
- Import GPX aktualizuje nazwę i przechodzi do widoku całej trasy. Brakujące
  współrzędne nie stają się zerami. Błędny import zachowuje poprzednią trasę.
  Przy całkowitym braku wysokości profil i kolory nachylenia są wyłączone;
  częściowe braki są uzupełniane sąsiednią wysokością z komunikatem.
- Informacja o dostępności terenu. Warstwy nachylenia, ekspozycji i poziomic
  są niedostępne bez DEM. Błąd uzyskania dostępu do zdjęć Cesium uruchamia Esri.

## Obserwatorium

Nowy GLB ma 43732 trójkąty i dwie osadzone tekstury. Pozostałe 28 modeli
zachowano. To autorska rekonstrukcja na podstawie zdjęć i rysunków użytkownika,
nie skan ani plik ze Sketchfab. Wymiary i materiały pozostają przybliżone.

Poprzedni punkt leżał przy oznaczeniu szczytu. Model przeniesiono na środek
okrągłego obrysu OSM 367760210: 50.7363626 N, 15.7397073 E.
Układ spodków poprawiono według zespołu obrysów OSM (367760209/210/211).
Źródłowy wycinek obrysu: public/data/observatory-footprint.geojson.
To dopasowanie do danych OSM, a nie pomiar geodezyjny.

Karta obserwatorium zawiera suwaki obrotu, wysokości względem terenu i skali.
Ustawienia zapisują się tylko w bieżącej przeglądarce. Dla innego urządzenia
lub domeny ustaw je ponownie. Nie zmieniają pliku GLB ani repozytorium.
Dokładnego osadzenia na World Terrain nie potwierdzono bez tokenu.
Podgląd samego modelu jest dostępny pod /model-preview.html.
Generator: tools/build_observatory.py (numpy i Pillow; zbędny do zwykłego builda).

## GitHub → Cloudflare Pages

1. Rozpakuj ZIP i wgraj jego zawartość do repozytorium. package.json powinien
   być w katalogu głównym projektu; folder dist możesz pominąć przy GitHub.
2. Cloudflare Pages: Build command `npm run build`, Output directory `dist`.
   Node.js 22. Root directory: katalog zawierający package.json.
3. Zachowaj `VITE_CESIUM_TOKEN` dla World Terrain i World Imagery w środowisku
   Cloudflare. Token powinien być publicznym tokenem do aplikacji webowej,
   z dostępem do tych zasobów i ograniczeniem do własnych domen.
4. Uruchom nowe wdrożenie. Zmiany zmiennych VITE wymagają ponownej kompilacji.

Bez tokenu gotowe dist używa satelity Esri i elipsoidy, bez rzeźby terenu.
Direct Upload: wgraj zawartość dist. Dopisanie tokenu do konfiguracji samego
Direct Upload nie przebuduje dostarczonych plików.
Nie otwieraj index.html przez file:// — aplikacja wymaga serwera HTTP.

## Lokalnie

Node.js 22: `npm ci`, potem `npm run dev`.
Dla terenu skopiuj .env.example do .env.local i ustaw VITE_CESIUM_TOKEN.
`npm run build` tworzy dist; `npm run preview` uruchamia gotową kompilację.
Fixture GPX do ręcznej kontroli są w tests/fixtures. Wyniki kontroli: WERYFIKACJA.txt.

## Dane i ograniczenia

Wycinek OSM z 15.10.2026: 15.35–15.90 E i 50.60–50.85 N.
381 ciągów szlaków, 257 punktów widokowych, 138 wpisów skał, 199 miejscowości,
1643 wpisy przyrody/atrakcji. Bliskie powtórzenia nazw są filtrowane w aplikacji.
Noclegi i wyciągi: 2492 rekordy źródłowe, wyświetlane są nazwane obiekty.
Nawierzchnie: 10211 odcinków, wczytywane na żądanie.
Metadane: public/data/manifest.json. Szukanie działa w tym lokalnym katalogu;
wyniki pojawiają się po jego wczytaniu. Import GPX nie pobiera nowych regionów.

Podkłady i teren wymagają internetu. To nie jest aplikacja offline.
Kolory szlaków pochodzą z OSM, bez weryfikacji przez PTTK. Współdzielone
przebiegi mogą zasłaniać inny kolor. Nie ma routingu ani wyznaczania tras.
GPX z wieloma segmentami jest prezentowany jako jeden ciąg; przed użyciem
sprawdź odcinki pomiędzy segmentami. Czas odtwarzania jest czasem symulacji,
a nie prognozą rzeczywistej wędrówki. Kamera turysty nie ma detekcji kolizji.
Nachylenie i ekspozycja są wzajemnie wykluczające; poziomice ustępują kolorowaniu.
Nie zweryfikowano każdego POI, przebiegu ani modelu w terenie.

Dane: © OpenStreetMap contributors, ODbL 1.0:
https://www.openstreetmap.org/copyright
https://opendatacommons.org/licenses/odbl/1-0/
Kafelki standardowe OSM: https://operations.osmfoundation.org/policies/tiles/
Satelita zastępcza Esri World Imagery z atrybucją w Cesium.
Materiały i modele zachowane z projektu użytkownika zachowują dotychczasowe prawa.
Starsze notatki w docs/historia mogą być nieaktualne.
