# 5.12.0 — przelot filmowy

W planerze wybierz start i cel, poczekaj na wyznaczenie trasy i naciśnij **Przelot filmowy**. Ten sam przycisk znajduje się w Podglądzie 3D i działa także dla GPX oraz trasy demonstracyjnej.

Przelot całej trasy trwa 25–100 sekund zależnie od dystansu. Kamera patrzy przed siebie, wygładza zakręty i łagodnie przyspiesza/zwalnia. Zwykłe odtwarzanie turysty i jego mnożnik prędkości pozostają osobną funkcją.

- Przycisk przelotu zmienia się w Pauzę / Wznów.
- Zakończ przelot oraz poruszenie mapą oddają kamerę użytkownikowi.
- Zmiana trasy, trybu kamery lub miejsca na profilu anuluje przelot.
- Schowanie karty przeglądarki wstrzymuje aktywny lot.
- Dodatkowe etykiety i szlaki są czasowo ukrywane; ustawienia warstw nie są nadpisywane. Obserwatorium na Śnieżce pozostaje dostępne.

## Dane i wydajność

Wymaga działającego terenu 3D i internetu. Przed lotem próbkowane są wysokości maksymalnie 320 pozycji kamery i 320 celów, w partiach po 128; limit przygotowania wysokości wynosi 25 sekund. Brak wysokości kończy przygotowanie z komunikatem. Kamera ma zapas nad terenem z sąsiednich próbek i dodatkową kontrolę wysokości widocznego terenu podczas lotu. To wizualizacja, nie narzędzie do nawigacji lotniczej.

Pierwszy widok czeka maksymalnie 4 sekundy na widoczne kafle. Kolejne zdjęcia/teren pobierane są normalnie przez Cesium; cała trasa nie jest wcześniej pobierana. Anulowanie unieważnia wyniki już rozpoczętych zapytań i zatrzymuje następne partie — API próbkowania Cesium nie udostępnia tu przerwania żądania sieciowego.

Nie dodano usług Google. Podkład nadal pochodzi z Mapbox, wysokości z Cesium ion. Nie ma gwarancji FPS ani szczegółowości identycznej z Google Earth. Pozostaje ostrzeżenie o rozmiarze paczek Cesium.

## Sprawdzenia

`npm run check`: 166 testów, strict TypeScript, weryfikacja danych, build, skompilowany Worker i bundlowanie funkcji pogodowej.

Podgląd Cloudflare: lot demonstracyjny i plan Śnieżka → Samotnia, pauza/wznowienie, zakończenie, responsywne kontrolki przy 390×844 i 844×390. To testy okna przeglądarki, bez fizycznego telefonu i bez pomiaru FPS/RAM.
