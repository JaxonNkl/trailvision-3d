# Odkryj Sudety — etap przygotowania, 26.10.2026

## Wynik

Przygotowano od nowa cztery niezależne grafy piesze z zachowanych plików PBF
Geofabrik. Wszystkie źródła mają wspólny znacznik OSM **18.10.2026 20:25:06 UTC**.
To data danych, nie bieżąca informacja o otwarciu szlaków.

| Obszar | Węzły routingu | Skierowane krawędzie | Sprawdzone połączenia |
|---|---:|---:|---:|
| Rudawy Janowickie | 97 258 | 201 638 | 3/3 |
| Góry Sowie | 222 657 | 463 970 | 3/3 |
| Góry Stołowe | 225 252 | 466 892 | 3/3 |
| Masyw Śnieżnika | 124 968 | 255 442 | 3/3 |

Wszystkie grafy mieszczą się w obecnym limicie rozmiaru pojedynczych tablic.
Żadna sprawdzana trasa nie przekroczyła 12 000 punktów.
Nie jest to pomiar pamięci, FPS ani czasu Workera w przeglądarce.
Prostokąty przygotowania obejmują też miejscowości i otoczenie pasm, nie są
urzędowymi granicami geograficznymi. Nie zapewniają przejść między paczkami.

Przykłady audytu: Janowice Wielkie–Skalnik, Sokolik–Krzyżna Góra,
Sokolec–Wielka Sowa, Przełęcz Jugowska–Kalenica, Karłów–Szczeliniec,
Pasterka–Szczeliniec, Międzygórze–Śnieżnik, Puchaczówka–Czarna Góra.
Audyt bada skierowane połączenia po zastosowaniu filtrów dostępności z OSM.
Nie potwierdza zalecanego przebiegu wycieczki, warunków terenowych ani zamknięć.

## Co trafia do aplikacji w tym PR

Menu „Góry” grupuje **obecnie dostępne** pasma w Sudety, Karpaty i Alpy,
z nazwami PL/EN/DE i przewijaniem panelu na niskich ekranach.
Nowe cztery obszary mają status `preparation-only`; nie dodano do menu
pozornie działających map ani nowych źródeł ładowanych przy starcie aplikacji.

## Odtworzenie przygotowania

Narzędzia: Python z `tools/region-preparation-requirements.txt`.
Pliki PBF ze wszystkich adresów w wybranym configu muszą być w katalogu INPUTS.
Importer sprawdza wspólny znacznik czasu i zapisuje sumy SHA-256 źródeł.
Raporty `*-sources-2026-10-26.json` pozwalają sprawdzić dokładny użyty snapshot;
adresy `latest` w przyszłości będą wskazywać inne dane.

Przykład dla Rudaw (analogicznie `gory-sowie`, `gory-stolowe`, `masyw-snieznika`):

```sh
python tools/prepare_region_osm.py \
  --config tools/regions/rudawy-janowickie.json \
  --inputs /path/to/INPUTS --output /path/to/NEW-STAGING
python tools/audit_region_osm.py /path/to/NEW-STAGING
```

Duże SQLite i PBF pozostają poza repozytorium oraz `public/`.
Do repozytorium trafiają configi, manifesty źródeł i wyniki audytu.
Dane sieci: © OpenStreetMap contributors, ODbL-1.0; adres licencji znajduje się
w każdym manifeście. Nie dodano nowych zdjęć ani innych podkładów mapowych.

## Następny etap — Rudawy jako pierwszy kompletny region

1. Przygotować wysokości powiązane z identyfikatorami węzłów i zweryfikować
   pokrycie oraz źródła. Brakujących wysokości nie zastępować zerem.
2. Wyeksportować paczkę runtime, binarny graf, katalog POI i warstwy LOD;
   sprawdzić manifesty, sumy kontrolne i limity hostingu.
3. Podłączyć katalog regionów, wyszukiwanie, kamerę, zapis/odczyt tras,
   pogodę i właściwy zakres ostrzeżeń. Nie przenosić pogody Karkonoszy.
4. Przygotować stronę PL/EN/DE, zdjęcie z udokumentowaną licencją i propozycje
   wycieczek obliczone na nowym grafie.
5. Sprawdzić rzeczywisty Worker oraz planowanie, GPX i 3D w podglądzie,
   na komputerze i w mobilnych rozmiarach. Dopiero wtedy udostępnić region.

Nie wdrożono nowych regionów na produkcję. Pilot HD i pełny offline nie są
częścią tego etapu.
