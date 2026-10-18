# 5.11.0 — kolory szlaków i pogoda

## Szlaki

Warstwy → Kolorowe szlaki → wybierz dowolny zestaw czerwonych, niebieskich, zielonych, żółtych i czarnych oznaczeń. Wszystkie/Żaden pozwala zmienić zaznaczenie jedną czynnością. Warstwa nadal domyślnie jest wyłączona. Filtr nie ogranicza wyznaczania tras ani wgranego GPX.

Filtrowanie następuje przed budową geometrii i kontrolą limitu wierzchołków. Zmiana wyboru anuluje starszą operację i usuwa poprzednią geometrię; ponownie używa pobranych danych bieżącego poziomu. Wyłączenie całej warstwy nadal zwalnia jej pamięć. Nie zmieniono grafu routingu ani katalogów źródłowych.

## Pogoda

Na panelu planowania dostępna jest zwijana sekcja dla Karpacza, Szklarskiej Poręby, Świeradowa-Zdroju, Szrenicy, Śnieżki i Stogu Izerskiego. Pokazuje temperaturę, wiatr w km/h i porywy, jeśli istnieje aktualny odczyt. Godziny w Europe/Warsaw.

Źródło podstawowe: publiczne API meteo IMGW-PIB. Stacje są przypisane identyfikatorami, bez zastępowania szczytów odległymi stacjami. Odczyt starszy niż 2 h, niedostępny lub nieprawidłowy nie jest wyświetlany jako bieżący. Każdy parametr zachowuje własny termin. W Świeradowie używana jest stacja ŚWIERADÓW-ZDRÓJ II.

Na Szrenicy i Stogu, gdy brakuje pomiaru temperatury i wiatru, wyświetlana jest osobno oznaczona „Prognoza na teraz · MET Norway”. Wybierany jest najbliższy termin modelu w granicach 90 minut, z aktualizacją modelu nie starszą niż doba. Prognoza nie jest pomiarem ze stacji. Braki pozostają brakami, bez zer zastępczych. EUMETSAT oceniono jako potencjalną warstwę zachmurzenia; nie został dodany jako źródło temperatury powietrza i wiatru przy szlaku.

Pogoda ładuje się po pierwszym renderze mapy z osobnego modułu, bez blokowania inicjalizacji Cesium. Klient pobiera jeden niewielki wynik z `/api/weather`; serwer pobiera katalog IMGW i, w razie potrzeby, dwie prognozy. Cloudflare Cache API przechowuje odpowiedzi dostawców, respektując Expires i Last-Modified/If-Modified-Since. Nie ma zapytań o pogodę użytkownika ani geolokalizacji.

## Cloudflare Pages

Nowość: `functions/api/weather.js` oraz `server/weatherService.mjs` są kompilowane przez Cloudflare Pages z katalogu głównego aplikacji `trailvision3d_netlify`. Nie wymagają kluczy pogodowych. `public/_routes.json` kieruje do funkcji wyłącznie `/api/weather`; zdjęcia, grafy i modele pozostają statyczne. Funkcja korzysta z limitów Workers/Pages Functions danego konta. Standardowe `vite preview` nie uruchamia Functions — lokalny podgląd zgłosi brak pogody, dopóki nie zostanie uruchomiony z Pages runtime.

`npm run check` obejmuje także bundlowanie faktycznego wejścia funkcji pogodowej. Testy dostawców używają kontrolowanych odpowiedzi; prawdziwe pobranie danych i rendering należy sprawdzić na Cloudflare Preview. Utrzymano VITE_MAPBOX_TOKEN i VITE_CESIUM_TOKEN.

## Źródła

- https://danepubliczne.imgw.pl/apiinfo
- https://danepubliczne.imgw.pl/regulations
- https://imgw.pl/edukacja/slowniki-hydrologiczno-meteorologiczne/ — UTC w bazach IMGW
- https://api.met.no/doc/TermsOfService
- https://api.met.no/doc/License
- https://api.met.no/weatherapi/locationforecast/2.0/documentation
- https://www.eumetsat.int/what-we-monitor/land

W interfejsie wskazano źródła oraz przetworzenie (przeliczenie jednostek i wybór terminów). Pogoda nie jest systemem ostrzegania ani potwierdzeniem bezpieczeństwa trasy.

## Weryfikacja wersji testowej

155 testów, kontrola typów i bundlowanie obu Workerów/funkcji przeszły. W Cloudflare Preview potwierdzono sześć kart z rzeczywistymi danymi (4 pomiary IMGW, 2 prognozy MET Norway), odświeżanie, czerwony + zielony, pojedynczy czerwony oraz pusty wybór. Wyłączenie i ponowne włączenie warstwy zachowuje wybór kolorów. Sprawdzono układ desktop, 390×844 i 844×390; nie jest to test fizycznego telefonu. Bez błędów konsoli w tej próbie. Nie wykonano pomiaru FPS/RAM.
