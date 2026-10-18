# Test podkładu GUGiK + ČÚZK

Gałąź: `test/geoportal-imagery`. Nie scalać przed oceną zdjęć i usług. Główna aplikacja pozostaje na dotychczasowym podkładzie.

## Zmiana

- Polska: GUGiK/Geoportal, WMTS StandardResolution, ORTOFOTOMAPA, EPSG:3857, poziomy 0–19, JPEG.
- Czechy: ČÚZK, ORTOFOTO_WM, WMTS default028mm z globalnym początkiem siatki Web Mercator, poziomy 6–20 (serwis zwraca HTTP 400 dla próbowanych niższych poziomów). Kafelki jpgpng zachowują przezroczystość braku danych i są nakładane nad Polską.
- Brak pobierania obrazowania Bing/ion i brak fallbacku Esri. Teren Cesium World Terrain i jego token pozostają bez zmian — ten test nie usuwa zależności licencyjnej terenu.
- Zdjęcia ograniczono do prostokąta 14.7–16.3 E, 50.3–51.3 N. Poza nim neutralne tło; dostępna pozostaje Mapa OSM. Neutralna warstwa bazowa zapobiega rozciąganiu ostatnich kafelków na globie.
- Tryby zdjęciowe przełączają obie ortofotomapy razem. Mapę OSM można wybrać osobno. Daty, kolory i lokalny zasięg zdjęć mogą się różnić przy granicy.
- ČÚZK zwraca HTTP 400/404 również dla brakujących kafelków poza pokryciem kraju. W takim przypadku czeski kafelek jest przezroczysty, pozostawiając polski podkład. Błędy sieci, autoryzacji i serwera nie są w ten sposób ukrywane.
- Błędy źródeł są sygnalizowane w ustawieniach warstw; brak przełączenia na innego dostawcę o niepotwierdzonych warunkach. Nie pobieramy archiwum map i nie dodajemy proxy ani cache offline.
- Oznaczenie TEST ORTO w nagłówku, tytule i nazwie PWA. Meta robots noindex,nofollow dla podglądu. Zapisane trasy pod innym adresem Cloudflare nie są wspólne z produkcją.

## Sprawdzenia

Przed publikacją gałęzi wykonano sześć pojedynczych odczytów kafelków w okolicy Samotni, Śnieżki i Pecu, sprawdzając status HTTP, typ obrazu i nagłówki CORS. Potwierdzono również kanał alfa PNG zwróconego przez ČÚZK przy granicy. To nie jest test wydajności ani SLA dostawców.

Do ręcznego porównania: Śnieżka, Samotnia, Stóg Izerski, Pec pod Sněžkou; zbliżenia i widok regionu; zdjęcia ↔ OSM; komputer, 390×844 i fizyczny telefon. Sprawdź ostrość po zakończeniu ładowania, szwy kolorów, czas oczekiwania i komunikaty błędów. Odtwarzanie oraz routing powinny zachować istniejące zachowanie.

## Pochodzenie i warunki

- GUGiK: https://www.geoportal.gov.pl/pl/dane/ortofotomapa-orto/ — bezpłatne pobranie i dowolne wykorzystanie ortofotomapy; oficjalne adresy WMS/WMTS.
- ČÚZK: https://www.cuzk.gov.cz/Predpisy/Podminky-poskytovani-prostor-dat-a-sitovych-sluzeb/Podminky-poskytovani-prostorovych-dat-CUZK.aspx — CC BY 4.0, podanie źródła, aktualności i informacji o zmianach.
- Produkt ČÚZK: https://geoportal.cuzk.gov.cz/Default.aspx?lng=CZ&metadataID=CZ-CUZK-ORTOFOTO-R&metadataXSL=Full&mode=TextMeta&side=ortofoto — oficjalna strona wskazuje aktualność 2024–2025 w dniu przygotowania testu (18.10.2026). Usługa jest aktualizowana; oznaczenia należy sprawdzić ponownie przed późniejszą publikacją.
- Obrazy nie są kolorystycznie modyfikowane; Cesium wyświetla je na terenie i łączy ich pokrycie. Prawa do danych nie oznaczają gwarancji nieograniczonego hostingu usług.
