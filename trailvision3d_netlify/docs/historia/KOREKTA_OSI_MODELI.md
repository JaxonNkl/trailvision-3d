# TRAILVISION 4.0 Beta — korekta osi modeli

Zmiana: wszystkie pliki `public/models/*.glb` przekształcono z geometrii Z-up do Y-up (obrót -90° wokół osi X), aby były zgodne z konwencją glTF i orientacją w Cesium. Zachowano tekstury i materiały w zakresie obsługiwanym przez eksport trimesh.

Testy: pliki GLB zostały ponownie odczytane po eksporcie i zweryfikowano ich wymiary. Nie wykonano testu renderowania w przeglądarce.

Uwaga: zmiana naprawia orientację osi, nie poprawia niedokładnej bryły ani fotorealizmu schronisk.

Netlify: testuj na gałęzi roboczej, nie na main.
