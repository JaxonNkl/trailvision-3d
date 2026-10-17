# Stała praca nad TRAILVISION

## Układ

Repozytorium: https://github.com/JaxonNkl/trailvision-3d

Aplikacja: `trailvision3d_netlify/`. Workflow GitHub Actions musi leżeć w głównym katalogu repozytorium: `.github/workflows/ci.yml`, a nie wewnątrz aplikacji.

Po uzyskaniu dostępu pobierz repozytorium z jego historią. Porównaj je z lokalnym źródłem 5.9.2; dopiero po tym przenieś potrzebne zmiany na osobną gałąź. Nie inicjuj nowej historii Git w katalogu ze starymi ZIP-ami. Nie kopiuj całego checkoutu ani jego plików `.git` na starszy projekt.

## Jedna komenda kontroli

W katalogu aplikacji:

```sh
npm ci
npm run check
```

Node.js 22 wskazuje `.nvmrc`. `check` uruchamia testy, build z kontrolą typów i danych, raport paczek oraz próbę skompilowanego Workera. Część testów UI używa adapterów i wymaga osobnego sprawdzenia w przeglądarce.

Lokalne uruchomienie: `npm run dev -- --host 127.0.0.1`. Po buildzie: `npm run preview -- --host 127.0.0.1`. Do próby na fizycznym telefonie w tej samej sieci potrzebna jest dostępna z telefonu konfiguracja podglądu; samo 127.0.0.1 dotyczy komputera.

## Przebieg poprawki

1. Odtwórz problem i zanotuj warunki.
2. Utwórz gałąź od rzeczywistej aktualnej bazy repozytorium.
3. Popraw kod i dodaj test regresji właściwy do zmiany.
4. Uruchom `npm run check` i odpowiedni test przeglądarkowy.
5. Przejrzyj różnice i przygotuj commit/PR z krótkim opisem problemu oraz wynikami.
6. Sprawdź wersję testową przed wdrożeniem na głównej stronie.

## GitHub Actions

Przygotowany workflow uruchamia się dla push, pull request i ręcznie. Używa Node 22, `npm ci` i `npm run check` w podfolderze aplikacji. Nie wymaga tokenu Cesium do kompilacji ani tokenów wdrożeniowych. Nie publikuje strony.

Samo dodanie workflow nie włącza wymaganych kontroli przed scaleniem. Po pierwszym udanym uruchomieniu można ustawić regułę gałęzi wymagającą zadania `Kontrola aplikacji`. Konfigurację wdrożeń Cloudflare trzeba sprawdzić osobno; istniejące automatyczne wdrożenia mogą reagować na push niezależnie od wyniku CI.

## Baza integracji

Konfigurację przygotowano na bazie wersji 5.9.2 i commita `4a88f65b6a235a78eaca54cde9d64fb07e32a6c8`. Porównanie sum plików potwierdziło zgodność kodu aplikacji i głównych danych z lokalną wersją. Dodatkowe starsze pliki w repozytorium zachowano. Zmiana konfiguracji pracy nie stanowi nowego wydania produktu.

Połączenie aplikacji GitHub w Codex daje dostęp przez konektor; nie konfiguruje automatycznie uwierzytelnienia lokalnego polecenia `git`. Do lokalnego checkoutu z historią potrzebne jest osobne działające uwierzytelnienie Git. Nie zastępuj go tworzeniem nowego repozytorium w folderze roboczym ze starymi paczkami.
