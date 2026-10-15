# TRAILVISION 3D — Prototype 0.1

Pierwszy prototyp aplikacji 3D oparty na oryginalnym śladzie GPX Karkonoszy (1665 punktów).

## Uruchomienie

Wymagane: Node.js 20+ i połączenie z internetem.

```bash
npm install
npm run dev
```

Otwórz adres podany przez Vite. Aby udostępnić aplikację na iPhone, opublikuj projekt przez Vercel/Netlify lub uruchom serwer w lokalnej sieci.

## Ważne

- Silnik CesiumJS i Cesium World Terrain. Dostęp do Cesium World Terrain może wymagać konfiguracji tokenu Cesium ion i przestrzegania limitów/licencji. Dodaj własny token przez `Cesium.Ion.defaultAccessToken = '...'` przed utworzeniem terenu. Nie publikuj prywatnego tokenu w repozytorium.
- Podkład OpenStreetMap jest demonstracyjny. Publiczne serwery kafelków OSM nie są przeznaczone do intensywnego ruchu komercyjnego. Przed wdrożeniem wybierz licencjonowanego dostawcę map.
- Wysokości trasy są z GPX; geometria szlaku jest oryginalna. Kamera Hiker View nie ma detekcji kolizji, a DEM i ślad mogą mieć różne pionowe układy odniesienia. Nie używaj prototypu do nawigacji.
- To repozytorium jest kodem startowym, niezweryfikowanym jeszcze w docelowej przeglądarce.

## Kolejne kroki

1. Ustawić token i hosting, zweryfikować ładowanie terenu na iOS Safari.
2. Dopasować ślad do wysokości terenu i wygładzić animację kamery.
3. Dodać fotorealistyczne tekstury/warstwy i POI.
4. Testy terenowe, routing, GPS i offline w osobnym module nawigacyjnym.
