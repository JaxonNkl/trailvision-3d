# TRAILVISION 5.10.1 — Mapbox Satellite

Zdjęcia Mapbox Satellite zastępują podkład Cesium ion imagery / Esri. Zachowano Hybrydę, Satelitę i OSM, teren Cesium ion, modele, planowanie, GPX i Moje trasy. Usunięto oznaczenia testu i noindex, przywrócono nazwę PWA.

## Wdrożenie

- Cloudflare Production: `VITE_MAPBOX_TOKEN` = publiczny token `pk.…`; `VITE_CESIUM_TOKEN` dla terenu 3D.
- Jeśli token Mapbox ma ograniczenia adresów, dopuść `https://trailvision-3d.pages.dev/*` i używane domeny własne. Zachowaj dostęp do potrzebnych adresów Preview.
- Zmienne VITE są wbudowywane podczas kompilacji. Po ich zmianie ponów wdrożenie.
- Przy braku lub niewłaściwym formacie tokenu działa OSM z komunikatem diagnostycznym. Błąd autoryzacji Mapbox przełącza na OSM.

## Sprawdzenia przed publikacją

W podglądzie potwierdzono zdjęcia Mapbox, aktywny teren 3D, przełączanie trzech podkładów i przybliżenie Samotni. Kontrola lokalna obejmuje 146 testów, strict TypeScript, weryfikację danych, kompilację i skompilowany Worker.

Nie wykonano pomiarów porównawczych FPS/RAM ani testu na fizycznym telefonie. Zdjęcia przy mocnym przybliżeniu mogą być miękkie. Ostrzeżenie o dużych paczkach Cesium pozostaje. Wynik kontroli produkcji po wdrożeniu należy raportować osobno.

## Powrót do poprzedniej wersji

W razie problemu można przywrócić poprzednie udane wdrożenie Production w Cloudflare Pages. Nie usuwa to zapisanych lokalnie tras. Poprzedni kod main: `a256b570b91a629ce83a14ac8bb5451eace9f7ec`.

Mapbox rozlicza żądania kafelków zgodnie z kontem. Warunki terenu Cesium ion pozostają osobne. To wydanie nie potwierdza licencji całego produktu.
