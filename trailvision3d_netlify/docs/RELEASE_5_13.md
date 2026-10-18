# 5.13.0 — propozycje wycieczek i odprawa

## Przebieg

W planerze wybierz „Znajdź wycieczkę dla mnie”, bazę (Karpacz, Szklarska Poręba lub Świeradów-Zdrój), czas, kondycję i przerwy. Dla każdej bazy są trzy propozycje powrotu i trzy regionalne warianty A → B. Od 10 godzin wyszukiwarka uwzględnia także przejścia między miejscowościami/szczytami; dostępne limity do 20 godzin. Można ograniczyć wybór do powrotu albo A → B. Część powrotów odbywa się tą samą drogą. Dojazd nie jest wliczony. Karpacz rozpoczyna się przy Wang — nazwa dokładnego startu jest na karcie.

Aplikacja oblicza rzeczywisty przebieg po lokalnej sieci OSM przez istniejącego Workera, a następnie próbuje pobrać wysokości (do 180 próbek na propozycję). Pokazuje do trzech wariantów mieszczących się w czasie i limitach wysiłku; przy braku dopasowania nie przedstawia dłuższego wariantu jako mieszczącego się w limicie. Brak wysokości wyklucza propozycję z dopasowania zamiast oznaczać zerowe podejścia.

Czas: 4 km/h + godzina na 600 m podejścia + wybrane przerwy. Kondycja ogranicza dystans i sumę podejść. Nie jest oceną trudności technicznej ani gwarancją bezpieczeństwa. Karty i tabela porównują dystans, podejścia, czas oraz liczbę wskazanych punktów programu. Propozycje nie mają audytu terenowego.

Wybrany wariant otwiera się w zwykłym planerze. Można edytować punkty, cofnąć zmianę, zmienić wyjście/przerwy, zapisać trasę i eksportować GPX. Podgląd propozycji nie zastępuje istniejącego planu; otwarcie zatwierdza wszystkie punkty dopiero po ich dopasowaniu. Późniejsza edycja unieważnia opóźnione otwarcie.

## Odprawa

Dla gotowego planu dostępna jest rozwijana „Odprawa przed wyjściem”: czas i powrót na dziś, przybliżony zachód słońca (czas polski), zapas światła, wysokości i informacja o nachyleniu modelu terenu, pogoda z okolic trasy oraz sprawdzenie warstwy zamknięć KPN.

Pogoda korzysta z istniejących pomiarów IMGW i oznaczonych prognoz MET Norway; pokazuje godziny poszczególnych wartości. To dane na teraz w konkretnych punktach, nie prognoza dla całej przyszłej wycieczki.

KPN: publiczna warstwa „Szlaki zamknięte i obejścia — Zamknięte szlaki”, podlinkowana z https://kpn.gov.pl/komunikat-turystyczny. Dane pobierane przez /api/trail-status, z pamięcią podręczną 5 min i limitem czasu. Błąd, niepełne wyniki i niewłaściwy układ współrzędnych oznaczają brak potwierdzenia, nie pustą listę zamknięć. Dopasowanie do przebiegu jest orientacyjne (80 m). Warstwa nie obejmuje wszystkich zarządców, całych Izerów ani pełnych ograniczeń czeskich. Dostępne są linki do KPN, KRNAP, Nadleśnictwa Świeradów i IMGW. Zamknięcia nie są automatycznie omijane w ręcznym planerze.

Propozycja blisko zamknięcia zgłoszonego w warstwie KPN nie jest oferowana. Brak takiego dopasowania nigdy nie jest przedstawiany jako potwierdzenie otwarcia trasy.

## Podkład

Usunięto Mapbox i odwołania do jego tokenu, logo oraz adresów kafli. Przywrócono Cesium World Imagery AERIAL i Cesium World Terrain. OSM pozostaje wybieralny i jest podkładem zastępczym przy niedostępności zdjęć Cesium. Wymagany dostęp do World Imagery i World Terrain w koncie/tokenie Cesium ion. Nie zmieniono konta, planu ani uprawnień usług. Warunki udostępniania danych pozostają zależne od usługodawców.

Ładowanie zdjęć nie blokuje uruchomienia mapy i planera. Propozycje są ładowane na żądanie. Nie wraca przelot filmowy, modele schronisk ani domyślnie włączone szlaki. Graf routingu i duże modele pozostają bez zmian.

## Weryfikacja

Weryfikacja katalogu na pełnym lokalnym grafie: 18/18 tras poprawnych, największe dopasowanie punktu 22 m. Pełny check obejmuje testy, strict TypeScript, dane, build, Workera oraz bundlowanie obu funkcji Pages. Podgląd Cloudflare: propozycje Karpacza, wariant Stóg Izerski → Szrenica i Świeradów → Szklarska, otwarcie w edytowalnym planerze, odprawa z pomiarami/prognozami i odpowiedzią KPN, teren 3D i zdjęcia Cesium; rozmiar 390×844 bez poziomego przewijania. Dalsze szczegóły w opisie PR. Bez deklaracji FPS, testu fizycznego telefonu ani audytu terenowego.

Trasy A → B mają osobno wskazany start i metę. Podejście do szczytu startowego, zejście ze szczytu końcowego oraz transport powrotny nie są wliczone, jeśli nie stanowią części zaplanowanego przebiegu. Bardzo długie przejścia mogą wymagać podziału na etapy; aplikacja nie rezerwuje noclegu ani transportu. Odprawa ostrzega o powrocie po zachodzie słońca.

Formularz propozycji pozwala wybrać godzinę wyjścia dzisiaj; początkowo używa aktualnej godziny polskiej. Odprawa sygnalizuje, gdy ustawiona godzina na dziś już minęła. Czas i logistyka trasy A → B nie obejmują transportu powrotnego.

Weryfikacja rozszerzenia: podgląd z limitem 10 h pokazuje Stóg → Szrenica i Świeradów → Szklarska. Przy 20 h i odpowiednim limicie wysiłku pojawia się Świeradów → Karpacz (~47,6 km); po otwarciu odprawa poprawnie rozpoznaje powrót następnego dnia i po zachodzie. Rozmiary 390×844 oraz 844×390 bez poziomego przewijania. Brak błędów konsoli w tej próbie. Pogoda obejmuje wszystkie z sześciu punktów źródłowych znajdujące się do 8 km od przebiegu, także przy długiej trasie.
