# TRAILVISION 5.9.2 — próba na telefonie i z nowymi użytkownikami

To scenariusz do wykonania, nie raport z przeprowadzonych badań. Testy w przeglądarce na komputerze nie zastępują fizycznego telefonu ani opinii osób, które pierwszy raz widzą aplikację.

## Telefon — pełna ścieżka (około 10–15 minut)

Zanotuj model telefonu, system, przeglądarkę, wersję 5.9.2 oraz Wi-Fi/LTE/5G.

1. Otwórz stronę w nowej karcie. Sprawdź, czy pojawia się ekran uruchamiania, mapa oraz nazwy miejscowości. Szlaki powinny być wyłączone.
2. Zaplanuj Stóg Izerski → Śnieżka, dodaj Samotnię jako przystanek. Sprawdź linię, trzy punkty i dwa etapy.
3. Zmień kolejność punktów i użyj Cofnij. Sprawdź przywrócenie planu.
4. Ustaw wyjście 07:15 i 40 minut przerw. Zapisz wyprawę. Dotknij zapisu kilka razy — licznik powinien wzrosnąć tylko raz.
5. Odśwież stronę, otwórz zapis. Porównaj punkty, godzinę, przerwy i orientacyjne dotarcie.
6. Uruchom podgląd 3D, pauzę, suwak i powrót do planowania. Pobierz GPX i sprawdź, czy telefon oferuje otwarcie/zapis pliku.
7. Obróć telefon; zamknij/otwórz klawiaturę przy nazwie i godzinie. Sprawdź możliwość dotarcia do formularza i przycisków. Nie oceniaj tego tylko w podglądzie rozmiaru na komputerze.
8. Duplikuj trasę, potwierdź, zmień kopię i sprawdź, że oryginał pozostał bez zmian. Pobierz kopię JSON biblioteki.
9. Włącz i wyłącz szlaki, również szybko jedno po drugim. Sprawdź płynność i stan końcowy przełącznika.
10. Przy błędzie planowania, jeśli pojawi się „Ponów wyznaczanie trasy”, sprawdź zachowanie punktów po ponowieniu. Nie czyść danych swojej przeglądarki bez kopii zapisów.

## Wydajność — osobna próba

Na tym samym urządzeniu i w tym samym miejscu mapy wykonaj dwa pomiary przez „Sprawdź płynność mapy”: szlaki wyłączone oraz włączone. Zaczekaj na przygotowanie warstw. Przez 15 sekund poruszaj kamerą podobnie. Nie zmieniaj w trakcie warstw, wielkości okna ani karty. Pobierz oba wyniki. Pomiar JS heap nie pokazuje całego RAM ani pamięci GPU.

Czas uruchomienia zmierz osobno na Wi-Fi i sieci komórkowej. Zapisz, czy był to pierwszy start czy powtórne otwarcie, ponieważ pamięć podręczna wpływa na wynik. Raport rozmiarów paczek nie jest pomiarem szybkości.

## 3–5 nowych osób — bez instrukcji obsługi

Każdej osobie daj te same zadania, bez pokazywania przycisków:

- Zaplanuj wycieczkę z jednym przystankiem.
- Zmień kolejność odwiedzanych miejsc.
- Zapisz wyprawę, zamknij stronę i odszukaj ją ponownie.
- Obejrzyj trasę w 3D i pobierz GPX.

Obserwuj, gdzie osoba się zatrzymuje, wraca lub prosi o pomoc. Zapisuj faktyczne pomyłki, nie samą ocenę wyglądu. Nie dopisuj wyników przed wykonaniem próby.

| Próba | Urządzenie / przeglądarka | Zadanie ukończone samodzielnie? | Miejsce trudności | Co osoba próbowała zrobić? |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |

## Zgłoszenie błędu

Wersja, urządzenie, przeglądarka, sieć, konkretne punkty trasy, wykonane kroki, oczekiwany i rzeczywisty efekt, częstotliwość oraz ewentualny zrzut. Nie przesyłaj tokenu Cesium ani prywatnych danych z innych aplikacji.
