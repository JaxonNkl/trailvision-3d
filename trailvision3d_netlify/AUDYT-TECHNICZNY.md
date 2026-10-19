# Stan przeglądu technicznego — 19.10.2026

Zmiany bazują na PR 20, niezależnie od odłożonego pilota HD (draft PR 19). Bez merge do main ani wdrożenia produkcyjnego.

## Przygotowane w tym PR

| Punkt z przeglądu | Zakres zmiany |
| --- | --- |
| Zawyżone przewyższenia GPX | Okno 50 m, próg 2 m, zwężanie okna na końcach, zachowanie oryginalnego śladu. |
| Snapping do odłączonych fragmentów | Preferencja największej składowej w tym samym limicie 250 m; bez nowych krawędzi lub odwracania kierunków. |
| Warstwa nawierzchni | Usunięto tworzenie Entity na każdy z 90 174 obiektów. Statyczne LOD dla jawnych tagów nawierzchni, jeden zbiorczy element widocznej geometrii, limit 12 000 punktów i zwalnianie po OFF. Szeroki widok pobiera ok. 0,7 MB JSON. Lokalny katalog ma ok. 6,5 MB; dalsze kafelkowanie pozostaje możliwym usprawnieniem. |
| Nieprawidłowe kolory nawierzchni | `unpaved` nie jest już dopasowywane jako `paved`; brak tagu nie jest zgadywany. |
| Pamięć grafu | Zwarte tablice CSR i współrzędne Float64 w pamięci. Bez tablic obiektów dla każdego sąsiada. Wszystkie 588 693 punkty i 1 221 088 skierowanych połączeń pozostają zachowane. |
| Ładowanie i cache | Cztery pliki gzip, kodowanie bez utraty dokładności, brak parsowania JSON grafu podczas otwierania planera. IndexedDB z kontrolą wersji/sum, naprawą uszkodzonego cache, odtwarzaniem kosztów połączeń i awaryjnym odczytem z sieci. |
| Powtarzana trygonometria A* | Wstępnie liczone cosinusy szerokości; brak tworzenia tablic punktów w heurystyce. Nie wprowadzono jeszcze wyszukiwania dwukierunkowego. |
| Ciągłe renderowanie i druga pętla | Cesium requestRenderMode, jawne odświeżanie przy zmianach i poprawne dokończenie startu/warstw; pętla odtwarzania nie działa w pauzie. |
| Profil przy odtwarzaniu | Stała część profilu jest buforowana; ruch kursora nie przelicza wszystkich wysokości i nie rysuje ponownie całej polilinii. |
| Rozbieżne numery wersji | Numer UI, GPX i diagnostyki z package.json; README opisuje obecny projekt. Metadata ostatniego wydania w public/release.json nie jest bieżącym raportem CI. |
| Nagłówki | Referrer-Policy, nosniff i minimalny CSP. Pełna polityka script/connect wymaga osobnej kontroli usług Cesium i funkcji. |
| Pozostałości Netlify | Usunięto nieużywany netlify.toml. Historyczna nazwa folderu pozostaje ze względu na skonfigurowany katalog Cloudflare. |

## Następne odrębne etapy

1. Wysokości zapisane w grafie: pozyskać pełne pokrycie PL/CZ, zweryfikować układy wysokości i licencje, przygotować sumy danych. Nie zastępować braku wysokości zerami. Dopiero potem profil bez ion i model trudności/nachyleń.
2. Podkład mapy: decyzja po ocenie otwartych źródeł. Pilot na razie odłożony; bieżący dostawca nie został zmieniony. Limity/uprawnienia konta ion pozostają osobną kontrolą.
3. Pełny offline: osobno zaprojektować pobieranie regionu, aktualizację i usuwanie pakietów, koszty/prawa do podkładów oraz status gotowości. Cache grafu nie oznacza dostępności mapy offline. Bez automatycznego masowego pobierania kafelków publicznego OSM.
4. POI: przestrzenny indeks i kolekcje punktów/etykiet zamiast tysięcy Entity. W tym PR zachowano obecny dobór i dodano dokończenie odświeżenia etykiet po zatrzymaniu kamery przy renderowaniu na żądanie.
5. Kolory nachyleń GPX: jedna zbiorcza polilinia zamiast Entity na odcinek; osobne testy kolejności, anulowania i dostępności informacji o nachyleniu.
6. Wspólny model czasu i tempa: wydzielić obliczenia, dodać zejścia oraz porównać wynik z dotychczasowym harmonogramem i asystentem. Nadal szacunki, bez deklaracji pomiaru marszu.
7. Import GPX powyżej 12 tys. punktów i brakujące wysokości: oddzielić pełny oryginał od geometrii wyświetlania; zachować stan nieznany oraz informację o uzupełnieniach. Zmiana limitów wymaga zgodności biblioteki i kopii danych.
8. Eksport GPX: dodać punkty pośrednie i zachowanie rzeczywistych znaczników czasu z importu; nie wymyślać czasów dla planowanych punktów.
9. Biblioteka tras w IndexedDB: migracja formatu 1/2/3 bez usuwania źródła przed weryfikacją, konflikty między kartami, ochrona przed quota i test odzyskania kopii.
10. Materiał terenu: połączyć poziomice z nachyleniem/ekspozycją w materiale złożonym oraz sprawdzić wynik na rzeczywistym terenie.
11. Pozostały podział main.ts: stopniowe wydzielanie modułów po ustabilizowaniu powyższych zmian.

Konta, synchronizacja, linki udostępniania, GPS/ostrzeżenia poza szlakiem i wersje językowe są propozycjami produktu, nie naprawami gotowymi w tym PR. Nie deklarujemy ich jako wykonanych.

## Sprawdzanie

Uruchom `npm run check` i `node tools/check_built_worker.mjs --tamper`. Po pierwszym planowaniu, przy ponownym uruchomieniu tego samego podglądu, sprawdź brak pobierania plików routing-csr w panelu Network. Włącz/wyłącz nawierzchnie również w trakcie pobierania, porównaj szeroki i bliski widok, uruchom/pauzuj GPX i zmień rozmiar okna. Test telefonu wymaga fizycznego urządzenia.

Nagłówki plików gzip muszą działać także w Preview: [Cloudflare Pages — headers](https://developers.cloudflare.com/pages/configuration/headers/). Finalne wyniki i pomiary należy podawać osobno od samego przygotowania kodu.
