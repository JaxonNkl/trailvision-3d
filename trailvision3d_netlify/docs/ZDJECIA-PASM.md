# Zdjęcia pasm

Własne lokalne warianty WebP, pobierany tylko jeden wariant na odwiedzaną stronę. Źródła i licencje sprawdzono 20 października 2026. Wszystkie poniższe zmienione fotografie są udostępniane na tej samej licencji co oryginały. Zmiany: zmniejszenie rozdzielczości, kompresja WebP, kadrowanie wersji telefonicznej. Bez zmiany przedstawianego terenu.

| Pasmo | Autor / źródło | Licencja |
| --- | --- | --- |
| Karkonosze — Śnieżne Kotły | [Jacek Halicki](https://commons.wikimedia.org/wiki/File:2018_%C5%9Anie%C5%BCne_Kot%C5%82y_01.jpg), istniejące zdjęcie strony głównej | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Izery — Jizerka | [Mars 2002](https://commons.wikimedia.org/wiki/File:Jizerka-Panorama-2008.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| Tatry — widok z Rysów | [Michal Klajban](https://commons.wikimedia.org/wiki/File:Vysok%C3%A9_Tatry,_v%C3%BDhled_z_vrcholu_Rysy,_z%C3%A1%C5%99%C3%AD_2011_(30).JPG) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| Bieszczady — Połonina Caryńska z Małej Rawki | [Lech_Darski](https://commons.wikimedia.org/wiki/File:Bieszczady._Widok_na_Po%C5%82onin%C4%99_Cary%C5%84sk%C4%85_z_Po%C5%82oniny_Ma%C5%82ej_Rawki._-_panoramio.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |

Atrybucja, link do źródła, licencji i pobrania zmienionego zdjęcia są widoczne w stopce każdej strony. Fotografie nie przedstawiają aktualnych warunków. Licencje fotografii nie zmieniają licencji kodu aplikacji.

`site/photography.mjs` zawiera przypisanie pasm do zdjęć. `site/photo-assets.json` zapisuje sumy SHA-256 źródeł i gotowych plików. Regeneracja: `python tools/build_region_photos.py /katalog/oryginalow` z Pillow; nie jest częścią budowania aplikacji ani nie wymaga dostępu do Wikimedia podczas wdrożenia.

## Rudawy Janowickie

Pudelek, „Rudawy Janowickie, widok z Sokolika 01.jpg”, 29.07.2017.
Źródło: https://commons.wikimedia.org/wiki/File:Rudawy_Janowickie,_widok_z_Sokolika_01.jpg
Licencja: CC BY 3.0, https://creativecommons.org/licenses/by/3.0/
Zmiany: skalowanie, kompresja WebP i kadrowanie mobilne. Oznaczenie autora, źródła i licencji zachowano przy zdjęciu.

## Góry Sowie

Fallaner, „Przelecz Jugowska view 2016 P01 Wielka Sowa.jpg”, 22.05.2016.
Źródło: https://commons.wikimedia.org/wiki/File:Przelecz_Jugowska_view_2016_P01_Wielka_Sowa.jpg
Licencja CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/
Zmiany: skalowanie, kompresja WebP i kadrowanie mobilne. Autor, źródło i licencja pozostają przy zdjęciu, wersje po zmianach na tej samej licencji.

## Góry Stołowe i Masyw Śnieżnika — 26.10.2026

- Góry Stołowe: Arkadiusz Martyniak, [Szczeliniec Panorama na Karłów.jpg](https://commons.wikimedia.org/wiki/File:Szczeliniec_Panorama_na_Kar%C5%82%C3%B3w.jpg), CC BY 3.0. Kompresja WebP i kadr pionowy; źródło 6772×3809.
- Masyw Śnieżnika: Jacek Halicki, [2016 Panorama ze Śnieżnika.jpg](https://commons.wikimedia.org/wiki/File:2016_Panorama_ze_%C5%9Anie%C5%BCnika.jpg), CC BY-SA 4.0. Centralny kadr 5184×2187 ze źródła 12268×2187, kompresja WebP i kadr pionowy. Wersje zmienione na CC BY-SA 4.0.

Rozmiary i SHA-256 źródeł oraz wszystkich sześciu plików zapisano w `site/photo-assets.json`. Źródła i licencje pozostają dostępne w podpisach zdjęć.

## Beskid Śląski i Beskid Żywiecki — 24.11.2026

- Beskid Śląski: Jakub Hałun, [Widok na Skrzyczne ze szlaku na Klimczok w Beskidzie Śląskim, 20251004 1015 4818.jpg](https://commons.wikimedia.org/wiki/File:Widok_na_Skrzyczne_ze_szlaku_na_Klimczok_w_Beskidzie_%C5%9Al%C4%85skim,_20251004_1015_4818.jpg), CC BY 4.0. Źródło 5336×3544, kompresja WebP i kadr pionowy.
- Beskid Żywiecki: Jakub Hałun, [Babia Góra, 20230304 0651 3162.jpg](https://commons.wikimedia.org/wiki/File:Babia_G%C3%B3ra,_20230304_0651_3162.jpg), CC BY-SA 4.0. Źródło 5253×3507, kompresja WebP i kadr pionowy. Wersje zmienione na CC BY-SA 4.0.

Oryginały pobrał workflow `region-photos.yml` przez API Wikimedia Commons; licencje, autorzy i SHA-256 źródeł są w `tools/regions/photo-sources.json`, a pliki wynikowe w `site/photo-assets.json`.
