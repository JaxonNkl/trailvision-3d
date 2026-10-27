# Engadyna — zakres testowego wydania, 27.10.2026

Oddzielny region `swiss-engadin`: St. Moritz, Pontresina, Samedan, Silvaplana i Sils. Granice 9.62–10.08 E / 46.32–46.65 N obejmują Górną Engadynę i otoczenie tych miejscowości; nie całą Gryzonię. Oberland Berneński zachowuje własny graf, wersję i zapisy. W interfejsie oba obszary należą do jednych Alp Szwajcarskich: wspólna karta strony głównej i filtr tras oraz geograficzna lista siedmiu pasm w planerze. Działające mapy opisano jako obszar Alp Berneńskich (Oberland) i Alp Retyckich (Engadyna); pozostałe pięć pozycji jest w przygotowaniu. Zobacz PODZIAL-ALP.md. Identyfikatory grafów nie są osobnymi pasmami. Produkcja nie jest objęta tym PR.

## Kolejność

1. Weryfikacja oficjalnych źródeł, warunków i dat publikacji.
2. Oddzielny lokalny graf z rzeczywistymi wysokościami i kategoriami. Bez łączenia luk, przejść przez maskę lodowców i szlaków alpejskich.
3. Planer, wybór Gór / Alpy, strona regionu, strona główna, katalog i PL/EN/DE.
4. Testy grafu, wysokości, kategoriami ograniczonego routingu, zapisów i kopii, skompilowanego Workera oraz przeglądarki na komputerze i w mobilnych viewportach.
5. PR i Cloudflare Preview. Scalenie i produkcja wyłącznie po osobnym poleceniu.

## Źródła i warunki sprawdzone

- [Warunki swisstopo](https://www.swisstopo.admin.ch/en/conditions-geodata): standardowe cyfrowe geodane są OGD, bez opłat za zwykłe pobranie i do ponownego wykorzystania z oznaczeniem źródła. Otwarte dane nie oznaczają otwartego kodu serwera.
- [Warunki FSDI](https://www.geo.admin.ch/en/general-terms-of-use-fsdi): bez rejestracji, fair use; średnio 20 000 użytkowników aplikacji dziennie mieści się w opisanej zasadzie. Przy większym ruchu kontakt z operatorem. Brak obietnicy nielimitowanego ruchu, własnego SLA lub wymyślonego limitu RPS. Budowa grafu korzysta z jednego pobrania pliku zamiast masowego odpytywania kafli.
- [Teren 3D](https://docs.geo.admin.ch/visualize-data/terrain-service.html): quantized-mesh zgodny z Cesium. Zachowany provider `ch.swisstopo.terrain.3d/v1/20250101/`. Próby wysokości odnoszą się do wybranego regionu, nie Oberlandu. Oznaczenia źródeł terenu są zachowane.
- [SWISSIMAGE](https://api3.geo.admin.ch/rest/services/api/MapServer/ch.swisstopo.swissimage-product/legend): aktualny mozaikowy produkt ortofotomapy; metadane podają 10.09.2026, co nie jest datą wykonania każdego zdjęcia. Zachowany WMTS 3857 i pobieranie według widoku, bez kopiowania całej ortofotomapy do aplikacji.
- [Wanderwege](https://api3.geo.admin.ch/rest/services/api/MapServer/ch.swisstopo.swisstlm3d-wanderwege/legend): ogólnoszwajcarskie dane swisstopo / FEDRO, Schweizer Wanderwege, SchweizMobil i kantonów. Oficjalny GPKG ma stan 28.07.2026, 197 724 080 bajtów. SHA-256 archiwum zweryfikowany z urzędowymi metadanymi i przez generator. Wynik i wykluczenia w `ENGADIN-GRAPH-AUDIT.json`.
- [GLAMOS SGI2023, release 2026](https://doi.glamos.ch/data/inventory/inventory_sgi2023_r2026.html): CC BY 4.0. Obrysy odnoszą się do lat 2021–2024. Przetworzone do maski z buforem 20 m; nie opisują dzisiejszego śniegu, lodu ani możliwości przejścia.
- Punkty miejscowości pochodzą z urzędowego SearchServer geo.admin.ch, origin `gazetteer`; Sils jest jednoznacznie opisanym punktem Sils Maria / Furtschellasbahn. To nie jest fikcyjny punkt parkingu ani stacji kolejowej. Przyciąganie do grafu ograniczone do 250 m.
- Zdjęcie strony: [Tiia Monto — Silvaplana 4.jpg](https://commons.wikimedia.org/wiki/File:Silvaplana_4.jpg), CC BY-SA 4.0. Pochodne WebP pomniejszono i wykadrowano, oznaczono autora, źródło, licencję i zmiany. Nie użyto zdjęć Google.

## Ograniczenia widoczne dla użytkownika

Dostępność, bieżące zamknięcia, kierunkowe ograniczenia piesze, zasady psów i SAC są niepotwierdzone. Kategorie źródłowe Wanderweg / Bergwanderweg nie oznaczają stopni SAC. Dwukierunkowość jest założeniem danych routingu. Wybranie kategorii tylko żółtej może nie pozwolić na wyznaczenie trasy z danego centrum miejscowości; nie zmieniamy kategorii za użytkownika. Oficjalna mapa jest podlinkowana. Nie dodano niezweryfikowanego automatycznego feedu zamknięć ani pogody spoza obsługiwanych regionów.

## Powtarzalność

Generator: `tools/prepare_swiss_pilot.py`, pyproj 3.6.1, shapely 2.0.7, sprawdzane SHA-256 obu archiwów. Uruchom z `--bounds 9.62 46.32 10.08 46.65 --version engadin-swisstlm3d-2026-07-28-v1` do oddzielnego katalogu staging. Plik manifestu przenieś jako `pilot-szwajcaria/engadin-manifest.json`; nie zastępuj manifestu Oberlandu. Surowe archiwa, venv, tokeny i lokalne `.env` nie trafiają do repozytorium.

`ENGADIN-ROUTES-AUDIT.json` zawiera obliczone próby między wszystkimi pięcioma miejscowościami. Katalog ma trzy warianty z powrotem, dystanse przeliczane `node tools/prepare_site_routes.mjs`, bez ręcznie wpisanych parametrów.
