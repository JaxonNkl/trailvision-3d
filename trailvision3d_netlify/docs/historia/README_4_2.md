# TRAILVISION Karkonosze — Hybryda 4.2 TEST

Kompletna paczka źródłowa oraz gotowy folder `dist` do testów. Zachowano Cesium,
29 plików modeli GLB, ślad GPX, profil wysokości, import GPX, animację i kamery.

## Nowy model obserwatorium — 4.2

Podmieniono public/models/sniezka-obserwatorium.glb. Nowa, oryginalna rekonstrukcja
na podstawie zdjęć i rysunków użytkownika: trzy połączone spodki, pasy okien,
ramy, świetliki, blaszane dachy ze szwami, balustrady, maszt i instrumenty.
43732 trójkąty, 2 tekstury osadzone w GLB, około 1.8 MB. Standard glTF Y-up,
jednostki w metrach. Pozostałe 28 modeli zachowano.
Nie jest to skan ani model ze Sketchfab. Wymiary, detale niewidocznych stron,
materiały i usytuowanie geograficzne są przybliżone. Nie odtworzono otoczenia,
całego tarasu ani każdego elementu technicznego.
Przebudowany model zastępuje starą bryłę pod tą samą ścieżką; dotychczasowe
współrzędne i kierunek osadzenia w mapie pozostają bez pomiarowej weryfikacji.
Podgląd bez terenu i bez tokenu: /model-preview.html (trzy kierunki kamery).
Generator do dalszych zmian: tools/build_observatory.py; wymaga numpy i Pillow,
ale nie jest potrzebny do zwykłej kompilacji ani działania aplikacji.

## Najszybszy test

W Cloudflare Pages wybierz Direct Upload i wgraj zawartość folderu `dist`.
Ta gotowa kompilacja nie zawiera tokenu: używa satelity Esri i elipsoidy,
bez rzeźby terenu. Aby zachować górski teren 3D, użyj wdrożenia z GitHub
z dotychczasowym publicznym tokenem Cesium ion (poniżej).
Nie otwieraj index.html przez file:// — potrzebny jest serwer HTTP.

## GitHub + Cloudflare Pages z terenem 3D

1. Wgraj pliki źródłowe z głównego katalogu paczki do repozytorium.
   Plik package.json musi być w katalogu głównym projektu.
2. Cloudflare Pages: polecenie kompilacji `npm run build`, katalog wynikowy `dist`,
   Node.js 22. Katalog główny pozostaw pusty, jeżeli package.json leży w głównym.
3. Zachowaj/ustaw zmienną `VITE_CESIUM_TOKEN` z własnym publicznym tokenem
   Cesium ion uprawnionym do World Terrain i World Imagery. Ogranicz token
   do domen swojego hostingu. Wartość VITE jest widoczna w kodzie przeglądarki.
4. Uruchom nowe wdrożenie. Zmiana tokenu wymaga ponownej kompilacji.

## Lokalnie

Node.js 22: `npm ci`, następnie `npm run dev`.
Dla terenu 3D skopiuj .env.example do .env.local i wpisz publiczny token Cesium.
Kompilacja: `npm run build`. Podgląd kompilacji: `npm run preview`.

## Tryby i warstwy

- Hybryda: satelita z lokalnymi szlakami i nazwami OSM.
- Satelita: zdjęcia, z zachowaniem dotychczasowych modeli i oznaczeń 3D;
  dodatkowe nakładki OSM są ukryte, ustawienia przełączników pozostają zachowane.
- Mapa OSM: standardowy podkład OSM i te same niezależne nakładki lokalne.
- Osobne przełączniki szlaków, nawierzchni, punktów widokowych, skał,
  miejscowości, przyrody, schronisk, wyciągów i szczytów.
- Nazwy i modele podlegają dotychczasowym limitom odległości/inteligentnym etykietom.
- Przycisk Pokaż/Ukryj panel ułatwia obsługę na telefonie.

## Dane OSM

Dane są w public/data i po kompilacji w dist/data. Aplikacja nie wykonuje
zapytań Overpass. Wycinek pobrano 15.10.2026 przez publiczny serwer Overpass;
metadane, zakres i liczby obiektów są w public/data/manifest.json.
Zakres: 15.35–15.90 E, 50.60–50.85 N, polskie i czeskie Karkonosze.
381 połączonych ciągów szlaków w pięciu kolorach, 257 punktów widokowych,
138 nazwanych skał/formacji, 199 miejscowości, 1643 obiekty przyrody/atrakcji.
Katalog noclegów/wyciągów zawiera również nienazwane elementy, które nie są
wyświetlane. Powtarzające się bliskie nazwy POI są filtrowane.
Nawierzchnie (10211 odcinków) są wczytywane dopiero po włączeniu.

Kolory pochodzą z osmc:symbol/colour/color OSM. Nie oznaczają weryfikacji
przez PTTK. Braki i nakładające się kolory zależą od danych OSM; na wspólnym
przebiegu górna linia może zasłaniać inną. Geometria szlaków jest przycięta
do zakresu. Nie zweryfikowano w terenie każdego punktu ani przebiegu.
Obiekty powierzchniowe mają etykiety w centrum wyznaczonym przez OSM.
Import GPX poza zakresem nie pobiera nowych danych regionalnych.
Podkłady i teren nadal wymagają internetu; paczka nie jest mapą offline.

## Ograniczenia i licencje

Dane: © OpenStreetMap contributors, ODbL 1.0:
https://www.openstreetmap.org/copyright
https://opendatacommons.org/licenses/odbl/1-0/
Publiczne standardowe kafelki OSM są przeznaczone do umiarkowanych testów:
https://operations.osmfoundation.org/policies/tiles/
Satelita zastępcza: Esri World Imagery z atrybucją w Cesium.
Modele i pozostałe materiały zachowano z projektu użytkownika.
Modele są uproszczone. Kamera turysty nie ma detekcji kolizji.
Nachylenie i ekspozycja są wzajemnie wykluczające; po włączeniu kolorowania
poziomice ustępują mu zgodnie z ograniczeniem dotychczasowej implementacji.
Bez terenu 3D warstwy DEM nie dają miarodajnego wyniku.
Prototyp nie jest przeznaczony do nawigacji ani oceny bezpieczeństwa szlaków.

## Sprawdzenie tej paczki

Wynik kompilacji i zakres kontroli: WERYFIKACJA.txt.
Notatki poprzednich wersji przeniesiono do docs/historia i mogą być nieaktualne.
