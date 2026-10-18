# Publiczna beta — instalacja ze strony

Adres aplikacji: https://trailvision-3d.pages.dev/
Kontakt: trailvision3d@gmail.com. Uwagi można przesłać przyciskiem „Zgłoś problem”.

## Instalacja

W aplikacji wybierz „Zainstaluj” (ikona pobierania przy narzędziach mapy).
Jeśli przeglądarka udostępnia okno instalacji, pojawi się odpowiedni przycisk.
W pozostałych przypadkach dostępna jest instrukcja:

- iPhone / Safari: udostępnij → Do ekranu początkowego → Dodaj.
- Android / Chrome: menu ⋮ → Zainstaluj aplikację lub Dodaj do ekranu głównego.

To instalacja ze strony, bez Google Play i App Store. Publikacja w sklepach jest osobnym etapem.

## Zakres

Manifest i lokalne ikony pozwalają otwierać stronę jako aplikację. Nie dodajemy service workera ani pobierania danych i map do pamięci podręcznej. Mapa i planowanie wymagają internetu. Zapisane trasy są lokalne, bez synchronizacji kont. Instalacja na innym urządzeniu lub innej domenie nie przenosi biblioteki tras; czyszczenie danych strony może ją usunąć. Eksport GPX pozwala zachować przebieg trasy, ale nie stanowi kopii całej biblioteki.

## Kontrola przed publikacją

- `npm run check` — testy, typy, dane, build i skompilowany Worker.
- Sprawdź okno instalacji i nawigację klawiaturą na komputerze, 390×844 i poziomym ekranie.
- Na fizycznym Androidzie i iPhonie: instalacja, poprawna ikona, start z ikony, planowanie, zapis, powrót po zamknięciu, otwieranie formularza.
- Sprawdź zainstalowaną aplikację po kolejnej aktualizacji strony.

Test rozmiaru okna nie zastępuje instalacji na fizycznym urządzeniu. Brak testu fizycznej instalacji należy podać w opisie wydania. Wymagania manifestu: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
