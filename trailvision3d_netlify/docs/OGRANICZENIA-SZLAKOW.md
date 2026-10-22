# Ograniczenia szlaków i pies — zakres pierwszej wersji

## Zachowanie

- Kompaktowa karta „Ograniczenia na trasie” w planerze i podglądzie importowanego GPX. Przełącznik „Idę z psem”, data sprawdzenia, źródła i czas odczytu.
- Dane pobierane dopiero przy planowaniu lub otwarciu karty. Brak zapytań Overpass. Warstwa mapy wyłączona domyślnie, do 500 ścieżek / 25 000 wierzchołków, jeden GroundPolylinePrimitive; usuwana po wyłączeniu lub utracie aktualności.
- KPN: oficjalna warstwa zamknięć. TPN: oficjalna warstwa odcinków zamkniętych i utrudnień. Kod 3 TPN oznacza utrudnienie, a nie zamknięcie; nie blokuje planowania. Planowane zamknięcie bez daty i złożony harmonogram wymagają ręcznej weryfikacji.
- Ostrzeżenia porównują cały przebieg w sąsiedztwie 80 m. Omijanie ma osobny algorytm: dopasowanie w odległości do 6 m, zgodny kierunek, odrzucenie niejednoznacznych równoległych dróg. To dopasowanie geometryczne, nie identyfikator administracyjny szlaku. Nie wszystkie zgłoszenia mogą być pominięte automatycznie.
- Przy braku objazdu nie powstaje prosta linia ani trasa przez dopasowaną blokadę. Użytkownik otrzymuje komunikat o braku połączenia.
- GPX jest wyłącznie sprawdzany. Jego punkty, wysokości, zapis i tożsamość duplikatu pozostają oryginalne.
- Odświeżenie na żądanie. Dane bieżące ważne maksymalnie 10 minut; błędy nie zwracają pustej warstwy jako informacji o otwarciu. Obecny odczyt nie potwierdza dostępności w przyszłości; automatyczne omijanie komunikatów dotyczy dzisiejszego dnia w Europe/Warsaw. Daty końca są włączne.

## Pies

Małe pliki `dog-access.json` są generowane z istniejących danych OSM przy przygotowaniu danych. Zawierają wyłącznie jawne `dog=no`, związane z wersją sieci. Filtr używa tożsamości współrzędnych istniejących krawędzi, nie bufora 80 m. Nie zmienia kierunkowości ani samego grafu. Brak tagu, brak pliku lub brak trafienia NIE oznacza zgody na przejście z psem.

Przełącznik pokazuje też opracowane informacje i oficjalne linki do zasad KPN, TPN i BdPN. Wyjątki opisano osobno od zwykłych szlaków. Nie ma pełnej, aktualnej klasyfikacji każdego odcinka parku ani automatycznej walidacji granic obszarów ochrony. Dotyczy to zwłaszcza Izerów, rezerwatów, czeskiej i słowackiej strony oraz Bieszczad, gdzie obecna kopia sieci nie zawiera tagów dog=no. Nigdy nie pojawia się zielone potwierdzenie „cała trasa dozwolona”. Psy asystujące i ratownicze mają osobne zasady; przełącznik dotyczy zwykłego psa turysty.

Ustawienia sprawdzenia obowiązują w bieżącej sesji. Biblioteka zachowuje format 3, a otwarcie planu ponownie wyznacza go na aktualnej sieci z ustawieniami bieżącej sesji. Ustawienia nie są certyfikatem legalności zapisanej trasy.

## Źródła i ponowne wykorzystanie

Weryfikacja opisów i metadanych: 22.10.2026. Godzina odczytu API nie jest datą publikacji komunikatu.

- KPN: https://kpn.gov.pl/komunikat-turystyczny i https://kpn.gov.pl/z-psem-na-szlak ; istniejąca w aplikacji publiczna warstwa `Turystyka/Szlaki_zamknięte_i_obejścia/FeatureServer/0`. Źródło przypisane do KPN; nie oznaczamy usługi jako open source ani ODbL. Opisy zasad są opracowaniem, nie kopią mapy z obrazka.
- TPN: https://geoportaltatry.pl/ i https://tpn.gov.pl/zakaz-wprowadzania-psow-do-tpn . Publiczna mapa `1c7db852df01413f86aa5aee4280a9d8` wskazuje usługę `INFORMACJA_TURYSTYCZNA/Zamknięcia_i_utrudnienia__end2/MapServer/7`. Metadane domeny ZAMK_UTRUD: 1 zamknięcie, 2 planowane zamknięcie, 3 utrudnienie, 4 brak. Regulamin https://geoportaltatry.pl/regulamin.pdf (zarządzenie 37/2022), §2 ust.1 dopuszcza publikację materiałów z informacją o źródle. Interfejs wskazuje „Tatrzański Park Narodowy · Geoportal TATRY”. Nie kopiujemy podkładu ani logo.
- BdPN: https://bdpn.gov.pl/komunikat-turystyczny i https://bdpn.gov.pl/pies-w-parku . Brak zintegrowanego, zweryfikowanego maszynowego źródła geometrii aktualnych zamknięć. W tej wersji jawny stan niepotwierdzony i link do komunikatu, bez pozornego raportu „brak zamknięć”.
- OSM: istniejące regionalne kopie danych z października 2026, wersja widoczna w karcie, © OpenStreetMap contributors, ODbL: https://www.openstreetmap.org/copyright . Dane historyczne, nie bieżąca interpretacja przepisów parku.
- Czechy: https://www.krnap.cz/faq/ ; Słowacja: https://www.tanap.sk/pesia-turistika/ ; czasowe zakazy leśne: https://zakazywstepu.bdl.lasy.gov.pl/zakazy/ . Odnośniki, bez deklaracji pełnego automatycznego pokrycia.

## Sprawdzenie

`npm run check` obejmuje kontrolę typów, testy dat, nieznanych/brakujących danych, adapterów parków, kierunkowości, niejednoznacznego dopasowania, GPX, wersji danych psów i izolacji regionów; następnie build, trzy skompilowane Workery i wszystkie trzy Pages Functions.

Scenariusz przeglądarkowy `tools/check_restrictions_browser.mjs`: panel PL/EN/DE, GPX z niezmienionymi punktami, włączenie psa, zmiana języka, ponowne wyznaczenie planu, data przyszła i rozmiary 1440×900, 390×844, 844×390. Wymaga zewnętrznego Playwright i Chrome, jak `check_languages_browser.mjs`. Test rozmiaru okna nie jest testem fizycznego telefonu; scenariusze zamknięć korzystają z jawnych danych testowych. Rzeczywiste publiczne API sprawdzane osobno.
