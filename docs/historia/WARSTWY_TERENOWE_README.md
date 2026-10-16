# TRAILVISION 4.0 Beta — warstwy terenowe (eksperymentalne)

Dodano: wizualizację nachylenia zboczy i ekspozycji, poziomice co 20 m, odcinki OSM z tagiem surface, odcinki z tagami trailblazed / osmc:symbol oraz punkty tourism=viewpoint. Warstwy OSM można przełączać niezależnie.

## Ograniczenia
- Cesium globe.material wyświetla tylko jeden materiał jednocześnie. Nachylenie i ekspozycja są trybami alternatywnymi; poziomice są ukrywane podczas aktywnego kolorowania terenu. Interfejs wyświetla to ograniczenie. Pełne równoczesne nakładanie tych trzech warstw wymaga dodatkowego shadera lub danych rastrowych.
- OSM wymaga internetu, może być niekompletne, zapytania Overpass mogą się nie udać. Zapytanie obejmuje obszar wokół aktualnej trasy w chwili pierwszego włączenia; po zmianie GPX odśwież stronę, aby pobrać dane dla nowego obszaru.
- Oznaczenia szlaków są pokazywane tylko dla odcinków mających odpowiednie tagi OSM, nie obejmują wszystkich relacji szlakowych.
- Kod nie przeszedł pełnej kompilacji ani testu w przeglądarce w tym środowisku. Przetestuj wyłącznie w gałęzi testowej.
