# Mapa Mapy.com

Mapa turystyczna Mapy.com (`outdoor`, kafelki Retina 512 px) jest domyślnym podkładem do planowania z góry. Po przechyleniu do 3D i w podglądzie trasy 3D ten sam wybór pokazuje zdjęcia lotnicze Mapy.com (`aerial`, 256 px). W Alpach Szwajcarskich zdjęcia pochodzą ze swisstopo (SWISSIMAGE). Teren 3D pochodzi bez zmian z Cesium World Terrain / swisstopo; Mapy.com nie dostarcza danych wysokościowych.

## Konfiguracja

- Zmienna `VITE_MAPY_KEY` w Cloudflare Pages, osobno dla Production i Preview. Zmiana wymaga nowego wdrożenia.
- Klucz jest widoczny w przeglądarce (jak token Cesium). Ogranicz go do domen strony w panelu developer.mapy.com i nie zapisuj w repozytorium.
- Bez klucza (lub z nieprawidłowym) mapa używa OSM i naszej warstwy szlaków, a opcja Mapy.com znika z listy.

## Atrybucja

Wymagania Mapy.com: klikalne logo (`https://api.mapy.com/img/api/logo.svg` → `https://mapy.com/`) widoczne nad mapą oraz „© Seznam.cz a.s. a další” z odnośnikiem do `https://api.mapy.com/copyright`. Logo i podpis pojawiają się tylko, gdy widoczne są kafelki Mapy.com.

## Awaria i limity

Odpowiedź 401/403/429 (zły klucz, brak uprawnień dla domeny, wyczerpane kredyty) przełącza mapę na OSM i włącza warstwę szlaków OSM. Każdy kafelek kosztuje 1 kredyt; cennik i limity: https://developer.mapy.com/pricing/. Liczbę kafelków na sesję mierzy `tools/check_map_sharpness_browser.mjs`.

## Uwagi o jakości

- Nazwy są częścią kafelków; w widoku 3D rozciągałyby się na zboczach, dlatego 3D pokazuje zdjęcia.
- Trasa liczona jest na sieci OSM, a mapa Mapy.com rysuje ścieżki ze swoich danych; miejscami linia trasy może przebiegać kilka metrów obok ścieżki.
