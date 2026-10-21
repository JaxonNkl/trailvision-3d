# Polski, angielski i niemiecki

Polski pozostaje domyślny. W publicznym katalogu dostępne są statyczne wersje `/en/` i `/de/`, łącznie 72 strony. Każda ma własny canonical, przetłumaczone metadane i JSON-LD oraz wzajemne hreflang PL/EN/DE/x-default. Zachowujemy istniejące polskie adresy i identyfikatory propozycji; obcojęzyczne strony używają tych samych slugów pod prefiksem języka.

Mapa używa `/mapa/?lang=en` lub `?lang=de`, bez osobnych originów. Najpierw stosuje poprawny jawny parametr, potem zapamiętany wybór `trailvision-language-v1`, a następnie polski. Nie zgaduje języka z ustawień przeglądarki. Niepoprawny jawny parametr daje polski. Wybór pasma zachowuje język oraz pozostałe parametry i fragment adresu. Strony katalogu mają język odpowiadający ich adresowi; odwiedzenie polskiej strony ustawia polski także dla kolejnego otwarcia mapy.

Przełączenie języka w mapie nie przeładowuje Cesium ani sesji planera. Nie zmienia geometrii, GPX, biblioteki, nazwy podanej przez użytkownika ani oryginalnych nazw miejsc. Przetłumaczone są opisy propozycji, przyciski, komunikaty i etykiety. Oficjalne komunikaty zarządców, nazwy obiektów OSM i zewnętrzny formularz zgłoszeń pozostają w języku źródła. Godziny nadal odnoszą się do miejsca wycieczki; zmiana języka nie zmienia strefy czasowej.

Manifesty PWA zachowują `id: /`, `scope: /`, ikony i magazyn tras. Odmienne `lang`, opis i parametr uruchomienia nie tworzą osobnej biblioteki. System operacyjny może odświeżyć nazwę istniejącej instalacji z opóźnieniem.

## Źródła tłumaczeń

- `src/i18n/messages.json`: polski tekst i para tłumaczeń `[angielski, niemiecki]`. Wpisy z nazwami własnymi mogą świadomie zachować oryginał.
- `src/i18n/core.mjs`: translacja literałów, HTML i szablonów z numerowanymi miejscami `{{0}}`. Wartości użytkownika są wstawiane **po** tłumaczeniu szablonu. Ta funkcja nie jest mechanizmem sanitacji HTML; istniejące wywołania `escape` nadal są wymagane.
- `src/i18n/runtime.mjs`: wybór języka, opóźnione pobranie słownika, kontrolka i jednorazowa aktualizacja istniejącego DOM przy zmianie języka. Nie ma obserwatora tłumaczącego każdą klatkę mapy. Polski start nie pobiera paczki tłumaczeń. Błąd jej pobrania podczas startu pozostawia działającą mapę po polsku.
- `tools/localize_source.mjs`: transformacja AST TypeScript w Vite. Zachowuje polskie źródła i dotychczasowe adaptery testowe. Przetwarza teksty interfejsu oraz wybrane odczyty katalogów; pomija importy, typy, identyfikatory, kanoniczne pola danych i porównania tożsamości obiektów. **Nie wolno uzależniać logiki aplikacji od przetłumaczonego tytułu panelu.** Dane regionalne i Worker routingu nie są lokalizowane.
- `site/localization.mjs`: generowanie przetłumaczonego statycznego HTML, odnośników i metadanych. Nie ładuje silnika mapy.

Przy dodawaniu komunikatu należy dodać oba tłumaczenia, zachować wszystkie miejsca `{{n}}` i sprawdzić cały rzeczywisty kontekst. `node tools/extract_messages.mjs` wypisuje kandydatów ze źródeł do przeglądu, nie nadpisuje słownika. Należy sprawdzić również krótkie etykiety ASCII i tekst składany z kilku fragmentów — lista kandydatów nie gwarantuje kompletności.

## Sprawdzanie

`npm run check` obejmuje kontrolę typów, testy, build, 72 strony, compiled Workery dla trzech regionów i Pages Functions. Testy językowe sprawdzają miejsca interpolacji, zachowanie danych użytkownika, wybór języka, zachowanie kanonicznych nazw/typów w transformacji oraz manifesty PWA.

Potrzebne są także próby **skompilowanego** interfejsu: wszystkie języki, wybór pasma, planowanie, import/zapis/ponowne otwarcie GPX, zmiana języka bez utraty planu, pogoda, warstwy, klawiatura i ekran 390×844 oraz 844×390. Adaptery testujące polskie źródła nie zastępują tych prób. Test rozmiaru okna nie jest testem fizycznego telefonu. Sprawdzenie tagów SEO nie potwierdza indeksacji przez Google.

Opcjonalny test całego zbudowanego interfejsu: `PLAYWRIGHT_MODULE=/ścieżka/do/playwright/index.mjs BROWSER_EXECUTABLE=/ścieżka/do/chrome node tools/check_languages_browser.mjs http://127.0.0.1:4173`. Wymaga działającego `npm run preview`; nie dodaje Playwright do zależności aplikacji. Sprawdza sześć układów EN/DE, polski start bez słownika, zmianę języka w gotowym planie, geometrię i nazwę GPX, deduplikację oraz ponowne otwarcie zapisu. Używa osobnych, tymczasowych kontekstów przeglądarki, bez danych użytkownika.
