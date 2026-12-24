# Wersja desktopowa (Windows)

Aplikacja w Electronie, która uruchamia tę samą stronę w osobnym oknie, bez przeglądarki.

## Jak to działa

- Przy starcie aplikacja uruchamia lokalny serwer na `127.0.0.1:5500` i serwuje tylko `index.html`, pliki z folderu `src/` (skrypty, style, czcionki i ikony) oraz logo i favicon z folderu `build/`. Wszystko inne, także ścieżki z `..`, dostaje błąd 404. Żądania z innym nagłówkiem `Host` niż `127.0.0.1:<aktualny port>` dostają błąd 403. Odpowiedzi mają nagłówki `X-Content-Type-Options: nosniff`, `Content-Security-Policy` (jak w `index.html`, plus `frame-ancestors 'none'`) i `Referrer-Policy: no-referrer`.
- Pliki statyczne dostają `ETag`. Przy ponownym żądaniu serwer może zwrócić `304 Not Modified`. Czcionki, ikony i obrazki z `build/` mają `Cache-Control: public, max-age=3600`. HTML, JS i CSS używają `no-cache` z walidacją ETag.
- Jeśli port 5500 jest zajęty (np. przez Live Server w VS Code), aplikacja bierze wolny port wybrany przez system i nadal uruchamia lokalną wersję. Panel **Pulpit / Live** pokazuje wtedy ostrzeżenie, bo `localStorage` jest przypisany do origin z portem. Wersja z GitHub Pages służy tylko jako ostateczna awaria, gdy lokalny serwer w ogóle nie wystartuje.
- Worker na Cloudflare dopuszcza adresy `http://127.0.0.1:<port>` i `http://localhost:<port>` na dowolnym porcie, więc zapytania o gracza działają także przy porcie innym niż 5500.
- Program pamięta rozmiar i położenie okna (plik `window.json` w folderze danych programu) oraz ustawienia pulpitu (`desktop-prefs.json`).
- Linki zewnętrzne (wiki, pełne mapy) otwierają się w domyślnej przeglądarce tylko wtedy, gdy adres jest `https:` i host jest na liście domen używanych przez aplikację. Panel mapy z prawej strony jest osadzony w ramce wewnątrz okna i przesuwa resztę interfejsu.
- Okno działa z `contextIsolation`, bez `nodeIntegration` i w sandboxie. Strona dostaje wyłącznie zamrożone API `window.gbcDesktop`. Każde IPC sprawdza origin `http://127.0.0.1:<port>`, ramkę główną okna i argumenty. Foldery obserwowane ustawia wyłącznie natywny wybór folderu.

## Funkcje pulpitu

Przycisk **Pulpit** na górnym pasku otwiera panel **Pulpit / Live** (PL/EN):

- **Zawsze na wierzchu** i **tryb kompaktowy** (mniejsze okno, wygodne obok gry).
- **Skrót globalny** `Ctrl+Shift+G` pokazuje albo ukrywa okno. Jeśli skrót jest już zajęty przez inny program, aplikacja go pomija.
- **Minimalizuj do zasobnika przy zamknięciu** jest domyślnie wyłączone, więc zwykłe zamknięcie działa jak dotychczas.
- **Auto-odświeżanie UID** czeka na wygaśnięcie TTL z Enka i działa tylko przy widocznym oknie oraz połączeniu z siecią.
- **Folder GOOD JSON** obserwuje eksporty Inventory Kamera / Artiscan. Aplikacja sprawdza rozmiar (maks. 4 MB na plik, 20 MB na skan folderu), pomija dowiązania symboliczne i schemat GOOD v1/v2/v3, potem pokazuje krótkie podsumowanie. Można też wczytać jeden plik ręcznie.
- **Folder zrzutów ekranu** zgłasza nowe pliki `.png` / `.jpg` / `.jpeg`.
- Diagnostyka pokazuje wersję, Electron, platformę i lokalny port.

Zasobnik systemowy ma menu: pokaż/ukryj okno, zawsze na wierzchu, tryb kompaktowy, odśwież aktywne UID, panel pulpitu i zakończ.

Eksport karty PNG otwiera natywne okno zapisu. W panelu szczegółów jest też **Kopiuj PNG**, które wkłada obraz do schowka.

Integracje są zgodne z zasadami HoYoverse: aplikacja nie czyta pamięci gry, nie wstrzykuje DLL, nie hookuje DirectX i nie podsłuchuje pakietów. Korzysta tylko z folderów wskazanych przez użytkownika oraz z publicznego API Enka przez istniejący Worker.

## Budowanie plików .exe

Pliki buduje GitHub Actions na maszynie z Windows:

1. Wejdź w zakładkę **Actions** w repozytorium.
2. Wybierz workflow **Build Windows exe** i kliknij **Run workflow**.
3. Po kilku minutach otwórz zakończone uruchomienie i pobierz artefakt `genshin-build-card-windows`.

W artefakcie są dwa pliki:

- `Genshin Build Card Setup.exe` — instalator NSIS (skróty w menu Start i na pulpicie, bez rozpakowywania przy każdym starcie, przygotowany pod przyszłe auto-aktualizacje).
- `Genshin Build Card.exe` — wersja przenośna, bez instalacji.

Workflow instaluje zależności przez `npm ci` (dokładne wersje z `package-lock.json`), korzysta z cache npm i przed budowaniem uruchamia `npm run check`. Przy tagu `v*` te same pliki trafiają do GitHub Releases.

Ikona programu pochodzi z `build/icon.ico`, a logo i favicon są kopiowane do programu przez ustawienie `extraResources` w `package.json`.

## Budowanie lokalnie

Wymagany jest Node.js w wersji 22.12 lub nowszej. W folderze projektu uruchom:

```
npm ci
npm run check
npm start
npm run dist
```

`npm run check` sprawdza składnię plików JS, odwołania z `index.html` oraz testy regresji, w tym `scripts/desktop-regression.mjs`. `npm start` otwiera aplikację, a `npm run dist` tworzy instalator i wersję przenośną w folderze `dist`.

## Uwagi

Pliki `.exe` nie są podpisane certyfikatem, więc Windows SmartScreen może pokazać ostrzeżenie przy pierwszym uruchomieniu.
