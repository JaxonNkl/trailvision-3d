# Porządki w repozytorium — 20 października 2026

Zmiana porządkuje pliki bez zmiany logiki planowania, wyglądu, zapisów, danych szlaków, wysokości ani dostawców map.

- 39 plików przeniesiono z katalogu aplikacji i `public/` do dokumentacji albo jej archiwum. Stare instrukcje i raporty są w `docs/historia/`, obecna dokumentacja w `docs/`, dawna ilustracja strony w `docs/design/`.
- Usunięto 42 nieużywane lub zdublowane pliki: modele schronisk, dwie kopie dawnej Samotni poza `public/`, starsze zdjęcia tła, zdublowany GPX oraz dokumenty identyczne z zachowanymi w archiwum. Model Śnieżki, jego podgląd i demonstracyjny `/route.gpx` pozostają dostępne.
- Pakiet publikowany przez Vite jest mniejszy o 12 416 587 B (około 11,84 MiB) dzięki usunięciu nieużywanych modeli i zdjęć oraz przeniesieniu dawnej ilustracji poza `public/`.
- Usunięte pliki są możliwe do odzyskania z historii Git. Nie przepisujemy historii i nie zmieniamy konfiguracji Cloudflare ani nazwy katalogu aplikacji.
- `check_public_assets.mjs` podczas każdego budowania kontroluje zgodność modeli z odwołaniami w kodzie, poprawność i publikację GLB, limit wielkości pliku oraz brak dokumentacji, logów i plików środowiskowych w paczce.

Nie ma tu `node_modules`, `dist`, ZIP-ów ani lokalnych tokenów zapisanych w Git. Pakiety `regional-sources/`, `elevation-sources/` oraz źródłowe pliki OSM są potrzebne do powtarzalnego budowania i dalszego udostępniania danych; pozostają wraz z licencjami.

Mniejszy katalog wdrożenia nie oznacza automatycznie większego FPS ani krótszego pierwszego wczytania: usunięte modele nie były pobierane przez aktualną aplikację. Dokumentacja poza `public/` nie trafiała do strony. Ta zmiana usuwa zbędny ciężar repozytorium i hostingu, a nie zastępuje pomiaru wydajności mapy.
