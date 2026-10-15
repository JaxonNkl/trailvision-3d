# Kontrola ręczna release 4.1

Uruchom npm run dev lub npm run preview po kompilacji.

- Wyszukaj Słonecznik i obserwatorium, wybierz wynik, sprawdź kartę i zbliżenie.
- W karcie obserwatorium zmień trzy suwaki, odśwież stronę, sprawdź zapis, zresetuj.
- Zaimportuj fixtures/short-route.gpx. Widok powinien objąć około 90 m,
  a suwak na końcu pokazać 100% i 1606 m. Sprawdź odtwarzanie i pauzę.
- Zaimportuj fixtures/invalid-coordinates.gpx. Poprzednia trasa ma pozostać.
- Zaimportuj fixtures/missing-elevation.gpx. Profil ma być niedostępny,
  wysokość ma wynosić „—”, a kolory nachylenia mają być wyłączone.
- Zmień trzy podkłady, sprawdź zachowanie przełączników szlaków i kategorii.
- Przy szerokości 390 px wybierz obiekt: panel powinien się schować.
- Z tokenem wykonaj dodatkowo wizualną kontrolę DEM, położenia modelu,
  poziomic, ekspozycji i nachylenia. Tej części nie wykonano w tym środowisku.

Wyniki rzeczywiście wykonanych kontroli są w WERYFIKACJA.txt.
