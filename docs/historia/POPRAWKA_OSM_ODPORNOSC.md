# TRAILVISION 4.0 Beta — stabilność warstw OSM

- Osobne pobieranie formacji skalnych, miejscowości oraz atrakcji przyrodniczych.
- Trzy alternatywne instancje Overpass API z limitem czasu; w razie niedostępności jednej próbowana jest kolejna.
- Cache przeglądarki dla każdej kategorii (7 dni), aby ograniczyć liczbę zapytań i obciążenie serwerów.
- Informacja o liczbie pobranych obiektów oraz przycisk ponowienia pobierania nieudanych kategorii.
- Poprawiona odporność pobierania szlaków/nawierzchni i dodatkowych etykiet schronisk.

**Ograniczenia:** OSM nie jest gwarantowanym źródłem 100% obiektów. Pierwsze pobranie wymaga sieci i sprawnego serwera Overpass. Przy dużym obciążeniu wszystkich serwerów warstwy mogą pozostać puste; ponów później. Nie przeprowadzono lokalnej kompilacji, bo zależności npm nie są dostępne offline. Testuj build na Netlify.
