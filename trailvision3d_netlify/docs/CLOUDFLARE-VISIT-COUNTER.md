# Uruchomienie licznika odwiedzin

Licznik zapisuje wyłącznie jedną wspólną sumę w bazie D1. Przeglądarka wysyła jedno zliczenie na kartę i sesję; nie są zapisywane adresy IP, identyfikatory ani historia poszczególnych stron. Bez skonfigurowanej bazy licznik pozostaje ukryty, a reszta strony działa normalnie.

1. W Cloudflare otwórz **Workers & Pages → D1 SQL Database** i utwórz bazę, np. `trailvision-visits`.
2. Otwórz konsolę SQL tej bazy i wykonaj zawartość pliku `migrations/0001_site_visit_counter.sql`.
3. Otwórz projekt Pages `trailvision-3d` → **Settings → Functions → D1 database bindings**. Dodaj binding o nazwie `VISITS_DB` i wybierz właśnie utworzoną bazę.
4. Zapisz ustawienia i wykonaj wdrożenie nowego commitu. Po wdrożeniu sprawdź `/api/visits`; odpowiedź powinna zawierać np. `{"visits":0}`.

Nazwę bindingu `VISITS_DB` trzeba zachować dokładnie. Nie wklejaj żadnych tokenów; binding D1 nie wymaga sekretu aplikacji.
