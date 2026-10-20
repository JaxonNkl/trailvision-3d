# Pasma: zdjęcia i wybór przed mapą

Strony `/karkonosze/`, `/izery/`, `/tatry/`, `/bieszczady/` mają fotografie właściwych pasm i delikatny ruch przy przewijaniu, tak jak strona główna. Fotografia to jedna warstwa; bez ciągłej pętli animacji, z uwzględnieniem `prefers-reduced-motion`. Licencje, autorzy, źródła i zmienione pliki: `ZDJECIA-PASM.md`.

Ogólne `/mapa/`, także start PWA, pokazuje okno „Dokąd ruszamy?” z czterema pasmami. Silnik Cesium i dane mapy nie są ładowane do czasu wyboru. Escape zamyka okno i przenosi fokus na przycisk ponownego otwarcia; link zamknięcia prowadzi do strony głównej. Tab i Shift+Tab pozostają w otwartym oknie.

Adresy z prawidłowym `region`, linki do konkretnych tras oraz starsze `?trasa=...` i `?saved=...` otwierają planer bez dodatkowego pytania. Nieznany identyfikator regionu pokazuje wybór. Izery korzystają ze wspólnego grafu z Karkonoszami, ale `pasmo=izery` ustawia początkową kamerę nad Stogiem Izerskim. Trasy, grafy, klucze zapisu i tożsamość PWA pozostają zgodne z poprzednią wersją.

Weryfikacja lokalna 20 października 2026:

- `npm run check`: 274 testy, strict TypeScript, build, 24 strony SEO, skompilowane Workery trzech regionów oraz Pages Functions — zaliczone.
- 20 scenariuszy Chrome: cztery strony pasm przy 1440×900, 390×844 i 844×390; jeden pobrany wariant fotografii, brak silnika mapy na stronie, ruch po przewinięciu i brak ruchu przy ustawieniu systemowym; wybór i klawiatura w trzech rozmiarach; wczytanie wszystkich czterech pasm po wyborze — zaliczone.
- 4 wejścia z opisu trasy do gotowego planu, Tatry i Bieszczady przy 1440×900 i 390×844 — zaliczone. Dystanse i przewyższenia bez zmian, brak błędów JavaScript.
- Po ostatecznej zmianie kadru zdjęcia Bieszczadów ponownie wygenerowano strony i sprawdzono SEO oraz scenariusze przeglądarkowe.

Sprawdzenie rozmiarów okna przeglądarki nie jest testem fizycznego telefonu. Nie wykonywano pomiaru FPS ani RAM. Publikacja produkcyjna pozostaje osobnym krokiem.
