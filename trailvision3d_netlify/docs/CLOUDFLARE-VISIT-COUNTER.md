# Uruchomienie licznika odwiedzin

Licznik zapisuje w bazie D1 wyłącznie wspólną sumę i sumy dzienne. Przeglądarka wysyła jedno zliczenie na kartę i sesję; w D1 nie są zapisywane adresy IP, identyfikatory ani historia poszczególnych stron. Bez skonfigurowanej bazy licznik pozostaje ukryty, a reszta strony działa normalnie.

1. W Cloudflare otwórz **Workers & Pages → D1 SQL Database** i utwórz bazę, np. `trailvision-visits`.
2. Otwórz konsolę SQL tej bazy i wykonaj zawartość pliku `migrations/0001_site_visit_counter.sql`.
3. Otwórz projekt Pages `trailvision-3d` → **Settings → Functions → D1 database bindings**. Dodaj binding o nazwie `VISITS_DB` i wybierz właśnie utworzoną bazę.
4. Zapisz ustawienia i wykonaj wdrożenie nowego commitu. Po wdrożeniu sprawdź `/api/visits`; odpowiedź powinna zawierać np. `{"visits":0}`.

Nazwę bindingu `VISITS_DB` trzeba zachować dokładnie. Nie wklejaj żadnych tokenów; binding D1 nie wymaga sekretu aplikacji.

## Ochrona przed zawyżaniem

- Boty, podglądy linków, przeglądarki headless, skrypty (`curl`, `python` itd.) i żądania bez User-Agent dostają aktualną sumę z `"counted":false`, bez zliczenia. Skrypt strony nie wysyła zliczenia, gdy `navigator.webdriver` jest włączone (testy automatyczne).
- Jeden adres sieciowy jest liczony najwyżej raz na 30 minut. Funkcja zapisuje w pamięci podręcznej Cloudflare (nie w D1) tylko skrót SHA-256 z adresu i bieżącej daty, który wygasa po 30 minutach. Pamięć podręczna działa osobno w każdym centrum danych i tylko na własnej domenie, nie na `*.pages.dev`, więc to ograniczenie najlepszej staranności. Kilka osób za jednym adresem (np. ta sama sieć Wi‑Fi) w ciągu 30 minut liczy się jako jedna wizyta.
- Twardszy limit można ustawić bez zmian w kodzie: **Security → WAF → Rate limiting rules**, ścieżka `/api/visits`, metoda `POST`, np. 5 żądań na minutę na IP, akcja Block.

## Sumy dzienne

`GET /api/visits?days=30` zwraca `{"visits":…,"days":30,"daily":[{"day":"2026-12-01","visits":…}]}` (maksymalnie 90 dni). Dni bez wizyt nie występują na liście. Bez parametru odpowiedź pozostaje `{"visits":…}`.
