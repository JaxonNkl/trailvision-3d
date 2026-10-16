# TRAILVISION 5.3.1 — paczka do GitHub / Cloudflare Pages

Ta paczka zawiera 99 plików potrzebnych do kompilacji i działania aplikacji.
Pełna paczka źródłowa z testami i dokumentacją została dostarczona oddzielnie.
Folder dist, zależności node_modules, testy i materiały projektowe nie są tu potrzebne.

1. Rozpakuj ZIP na komputerze. Nie wgrywaj ZIP-a do repozytorium.
2. Otwórz rozpakowany folder. W GitHub wejdź do głównego katalogu repozytorium.
3. Add file → Upload files. Przeciągnij ZAWARTOŚĆ rozpakowanego folderu:
   src, public, tools oraz pliki leżące obok package.json.
   Nie przeciągaj folderu nadrzędnego, aby nie utworzyć dodatkowego podkatalogu.
4. Zatwierdź Commit changes. package.json musi leżeć w głównym katalogu repozytorium.
5. Cloudflare: npm run build, folder wynikowy dist. Zachowaj VITE_CESIUM_TOKEN.
   Kompilacja utworzy dist i sprawdzi zgodność kompletu danych Izerów.
6. Po wdrożeniu otwórz stronę w prywatnej karcie. Tytuł strony: TRAILVISION 5.3.1.

Każdy plik jest mniejszy niż 25 MiB; paczka ma mniej niż 100 plików.
Sam ZIP może przekraczać 25 MiB — służy do pobrania i rozpakowania, nie do uploadu.
Nie kopiuj do tej paczki starszych plików routing.json, surface.json ani starego dist.

Źródło limitów GitHub:
https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
