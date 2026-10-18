# Test Mapbox Satellite — bez zmiany produkcji

Historia testu: gałąź `test/mapbox-satellite`, baza 5.10.0, bez eksperymentu GUGiK/ČÚZK. Po akceptacji wyglądu przygotowano wydanie 5.10.1 do scalenia z `main`; konfigurację produkcji opisuje `WYDANIE-5.10.1.md`.

## Konfiguracja Cloudflare Pages

1. Mapbox Account → Access tokens → utwórz dedykowany publiczny token `pk.…` z odczytem kafelków; bez tajnych uprawnień. Token trafia do przeglądarki i nie jest sekretem.
2. W dozwolonych adresach tokenu dodaj `https://test-mapbox-satellite.trailvision-3d.pages.dev/*`. Jeśli korzystasz z konkretnego adresu podglądu commita, dodaj również ten dokładny adres. Nie dopuszczaj wszystkich domen. Lokalny test wymaga osobnego dopuszczenia localhost.
3. Cloudflare → Workers & Pages → trailvision-3d → Settings → Variables and Secrets → Preview: `VITE_MAPBOX_TOKEN` = publiczny token. Pozostaw `VITE_CESIUM_TOKEN` dla terenu 3D.
4. Deployments → wdrożenie gałęzi testowej → Retry deployment. Zmiana zmiennej wymaga nowej kompilacji, nie samego odświeżenia strony.
5. Warstwy → komunikat powinien wskazywać Mapbox Satellite. Gdy token jest nieobecny lub ma zły prefiks, aplikacja wyświetla OSM i informuje o konfiguracji. Nie uznawaj wtedy zdjęć za przetestowane.

## Jakość i obciążenie

Jedno źródło globalnych zdjęć, bez oczekiwania na Cesium ion imagery i bez automatycznej zamiany na Esri. Teren nadal pochodzi z Cesium ion; zmiana zdjęć nie rozwiązuje licencji terenu.

JPEG 90; komputer: kafelki 512×512 (`@2x`), mały ekran lub urządzenie dotykowe: 256×256. RGB bez niepotrzebnej przezroczystości i bez zapytań o obiekty w zdjęciach. Maksymalny poziom 19 ogranicza dalsze pobieranie, ale nie gwarantuje natywnej rozdzielczości zdjęć w regionie. Zachowano zalecaną rozdzielczość renderowania Cesium i wyłączone pobieranie sąsiednich kafelków poza widokiem (ustawienia zgodne z domyślnymi Cesium). Szlaki pozostają domyślnie wyłączone. Brak własnego masowego pobierania i cache offline.

Nie ma gwarancji jednolitego koloru ani płynności. Porównaj rzeczywiste zdjęcia i obciążenie przed scaleniem.

## Porównanie

Na tym samym komputerze/telefonie, połączeniu i wielkości okna sprawdź produkcję oraz podgląd:

- Śnieżka, Samotnia, Stóg Izerski i przejście granicy PL/CZ: daleki widok, bliski widok, obrót kamery.
- Pierwsze otwarcie i ponowne otwarcie, opóźnienie do czytelnego obrazu, doczytywanie po zatrzymaniu kamery.
- Zaplanowana trasa i podgląd jej odtwarzania; następnie identyczna próba z oznaczeniami szlaków.
- Panel wydajności: taki sam czas pomiaru i ruch kamery; porównaj FPS/opóźnienia, nie same rozmiary paczek.
- Telefon: gesty, czytelność, temperatura urządzenia; symulacja rozmiaru okna nie zastępuje fizycznego telefonu.
- Przełączanie Satelita/Hybryda/OSM, widoczne logo Mapbox i dostępne źródła mapy.

## Rozliczenie i źródła

Raster Tiles API rozlicza żądania kafelków, nie użytkowników ani sesje Cesium. Sprawdź aktualny cennik, zużycie i warunki swojego konta przed publicznym ruchem. To osobny test; nie jest potwierdzeniem bezkosztowej licencji całej aplikacji.

- https://docs.mapbox.com/api/maps/raster-tiles/
- https://docs.mapbox.com/help/dive-deeper/attribution/
- https://www.mapbox.com/pricing

Logo w `public/mapbox-logo.svg` pochodzi z oficjalnego przykładu atrybucji Mapbox i pozostaje niezmienione.
