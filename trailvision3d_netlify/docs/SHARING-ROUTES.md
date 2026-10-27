# Udostępnianie planu

W szczegółach gotowej trasy przycisk „Udostępnij trasę” otwiera link, kopiowanie,
kod QR i systemowe udostępnianie tam, gdzie przeglądarka je obsługuje.
Kod QR powstaje lokalnie (qrcode-generator 2.0.4, MIT), w osobnym module
ładowanym dopiero po otwarciu okna. jsQR jest wyłącznie zależnością testów.

Format 1 w fragmencie #plan zawiera do 12 punktów, region/pasmo, godzinę,
przerwy, tempo i kategorię szwajcarską. Nie zawiera identyfikatora lokalnego
zapisu, statystyk ani danych GPS. To plan do ponownego obliczenia, nie zapis
niezmiennego przebiegu. Każdy z linkiem może odczytać jego punkty i ustawienia.
Fragment nie jest wysyłany w żądaniu HTTP; nie stanowi szyfrowania.

Odbiorca musi potwierdzić zastąpienie szkicu. Trasy w bibliotece nie są
nadpisywane. Istniejące obliczenia grafu i Cofnij pozostają w użyciu. Odrzucamy
niedostępne regiony, niezgodne parametry regionu/pasma, niepoprawne współrzędne,
godziny i nadmierne dane. Nie pobieramy żadnych obcych URL z zawartości linku.

GPX nadal udostępniamy jako pobrany plik, nie kodujemy tysięcy punktów w URL.
Długi, poprawny link może przekroczyć pojemność QR: wtedy pozostaje kopiowanie
linku i jawny komunikat. Nie ma kont, synchronizacji, skracacza ani serwera tras.

Testy okien przeglądarki nie zastępują skanowania aparatem fizycznego telefonu.
