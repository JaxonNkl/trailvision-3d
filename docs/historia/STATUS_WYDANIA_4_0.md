# TRAILVISION 4.0 — status kontroli (15.10.2026)

## Potwierdzone lokalnie
- 29 plików GLB jest czytelnych przez bibliotekę trimesh.
- Każde z 29 odwołań do `/models/*.glb` w `src/main.ts` ma odpowiadający plik w `public/models`.
- Wszystkie modele mają niezerowe, skończone wymiary geometrii (szczegóły: `KONTROLA_4_0.json`).

## Niepotwierdzone
- Pełny build Vite: `npm install` nie zakończył się w limicie czasu środowiska.
- Renderowanie i orientacja modeli w Cesium, geolokalizacja i dopasowanie do podkładu satelitarnego.
- Fotorealizm: modele teksturowane proceduralnie nie są wiernymi rekonstrukcjami ze zdjęć.
- Kompletność katalogu wszystkich schronisk polskich i czeskich Karkonoszy.

## Decyzja wydawnicza
Nie wdrażać jako produkcyjnego 4.0 bez builda i testów w przeglądarce. Pozostawić `main` bez zmian.
