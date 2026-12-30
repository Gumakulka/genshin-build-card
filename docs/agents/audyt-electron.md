# Audyt warstwy Electron (desktop)

Data: 2026-12-30. Audyt statyczny 5 plików w `desktop/` (server 176, ipc 249, watcher 258, main 465, security 33 linii) plus mapowanie na 13 testów `scripts/desktop-regression.mjs`.

Threat model: lokalny serwer HTTP na `127.0.0.1` (atakujący = strona w przeglądarce / proces lokalny), złośliwy content JSON/screenshot z folderu `good/`, oraz złośliwy renderer (devtools CSP obchodzony → IPC).

## 1. Przegląd

### `desktop/security.js` (33 linii)
- `PAGE_CSP` — Content-Security-Policy wstrzykiwany do `index.html` (meta + nagłówek).
- `safeExternal(url, fn)` — guard `shell.openExternal` / `openPath`: akceptuje tylko protokoły `http(s)`, `file`, `mailto` po znormalizowaniu URL.
- `isAllowedHost(hostHeader, port)` — ścisła równość `hostHeader === '127.0.0.1:' + port` (linie 29–31). Cel: obrona przed DNS-rebind / atakiem z innej domeny na serwer lokalny.

### `desktop/server.js` (176 linii)
Lokalny serwer HTTP na `127.0.0.1:5500` (`preferredPort: 0` w testach).
- `etagFor` / `matchesEtag` (30–41) — ETag per-file na podstawie `mtimeMs`+`size`; `If-None-Match` z akceptacją `*` i prefiksu `W/` → 304.
- `isInside` (43–47) — check belong containment po `path.normalize` (bez realpath — patrz ryzyka).
- `resolveFile` (49–65) — pathname → kandydat w `root` lub `build`; odrzucanie `..`, `\`, `\0`; allowlisty: `index.html`, `src/` (extension→MIME TYPES), `build/` (ASSET_FILES: `logo.jpg`, `favicon.png`). Brak cap na `fs.readFile` (121).
- Handler (90+): kolejność `isAllowedHost` → 403 (95–98), metoda GET/HEAD → 405 (99–102), `new URL(req.url).pathname` + `decodeURIComponent` (105–106) **przed** `resolveFile` — więc `%2e%2e%2f` jest wyłapany przez check `..`.
- Nagłówki: CSP, `X-Content-Type-Options: nosniff`, cache `no-cache` + ETag.

### `desktop/ipc.js` (249 linii)
Warstwa IPC renderer↔main.
- `isTrustedSender` (49–63) — `event.senderFrame` musi mieć URL beginWith `http://127.0.0.1:PORT/` **lub** fallback: jeśli `mainWindow` jeszcze nie istnieje / brak `senderFrame`, sprawdzany `sender` (branże: race w teardDown).
- `decodePng` — PNG z buffer, cap 8 MB, walidacja nagłówka/signature.
- `sanitizePrefs` (101–115) — dla prefs z **dysku**: typy, limity długości stringów.
- `sanitizeRendererPrefs` (117–125) — dla `gbc:set-prefs` z renderera: przepuszcza **tylko 3 klucze boolean** (alwaysOnTop, compactMode, + jeden pozostały).
- `isWatchKind` (127+) — walidator kind folderu good.
- `registerIpc` (163–227) — wrapper asertujący per-channel, że sender trusted (165–170). Kanały: `gbc:get-info`, `gbc:get-prefs`, `gbc:set-prefs` (183–202), `gbc:set-always-on-top`, `gbc:set-compact-mode`, `gbc:save-png` (suffix `.png` wymuszany na 195), `gbc:copy-png` (203–215), `gbc:select-watch-folder` (216–219), `gbc:clear-watch-folder` (220–223), `gbc:get-watch-state` (224), `gbc:scan-good-folder` (225), `gbc:pick-good-file` (226).

### `desktop/watcher.js` (258 linii)
Watcher folderu `good/` (JSON buildów + screenshoty).
- `inspectWatchedFile` (39–45) — `lstat`: odrzut symlinków i non-files.
- `isInsideWatchDir` (25–34) — `realpathSync` po obu stronach + porównanie prefiksu.
- `safeFilename` (48–50) — strip control characters + cap 200 znaków.
- `readGoodFile` (101+) — `stat.size > GOOD_MAX_BYTES` (4 MB) **przed** `readFile`.
- `listGoodSummaries` (114–135) — cap 200 plików / 20 MB skan.
- Debounce + event emit do renderera; `startWatchers`/`stopWatchers`; eksporty 246–256.

### `desktop/main.js` (465 linii)
Wiring: okno (state: frameless, alwaysOnTop, compactMode), tray, skrót klawiszowy, single-instance lock, pref'y persystowane (`persistPrefs` → `savePrefs(userDataPath(), next)`), crash-reload cap `MAX_CRASH_RELOADS` (342), cleanup w will-quit (shortcut → watchers → tray → server, 450–459), `safeExternal` guards na `openExternal`/`openPath` (348–367), `select-watch-folder` walidowany `isSafeWatchDir` (240–249), `pickGoodFile` z dialogu (259–266 → `inspectGoodFile`).

## 2. Ataki / ryzyka

| # | Ryzyko | Gdzie | Severity |
|---|--------|-------|-----------|
| R1 | **Path traversal na serwerze** — `..`, `\`, `\0` w pathname; decode URL *przed* resolveFile, więc `%2e%2e%2f` wyłapany; allowlisty (index.html / src ext / build ASSET_FILES) zamknięte | server.js:49–65, 105–106, 111 | **brak (obrona poprawna)** |
| R2 | **Host header / DNS-rebind** — ścisła równość `127.0.0.1:port`; `localhost:5500` → 403 (świadome, test potwierdza) | security.js:29–31; server.js:95–98 | **brak (UX note: `localhost` odrzucone)** |
| R3 | **Symlink w `good/`** — `lstat` odrzuca symlink/non-file przed `readFile`; `isInsideWatchDir` na realpath po obu stronach | watcher.js:25–34, 39–45 | **brak (obrona obecna)** |
| R4 | **Byte caps na watcherze** — 4 MB per-plik (check przed read), 200 plików / 20 MB na skan; `safeFilename` strip control chars + cap 200 | watcher.js:48–50, 101, 114–135 | **brak (obrona obecna)** |
| R5 | **Złośliwy renderer → IPC** — `gbc:set-prefs` filtrowany `sanitizeRendererPrefs` (3 boole'y), `select-watch-folder` walidowany `isSafeWatchDir`, `save-png` z wymuszonym `.png`, per-channel sender assert | ipc.js:117–125, 163–227; main.js:240–249 | **brak (obrona obecna)** |
| R6 | **`sanitizeWatchDir` słaby** — trim, ≤500, no `\0`, ale bez restrykcji absolute/existence | ipc.js:92–99 | **minor / out-of-threat-model** — realny reach: prefs z dysku (renderer nie ma drogi; `sanitizeRendererPrefs` przepuszcza tylko 3 boole'y). Głównie strzeże prefs wczytanych z dysku |
| R7 | **`isTrustedSender` fallback URL-only** gdy `mainWindow`/`senderFrame` niedostępne (teardown race) | ipc.js:49–63 | **minor** — okno jest frameless z jednego URL; exploatable tylko w race przy starcie/zamknięciu |
| R8 | **ETag `matchesEtag` akceptuje `*` i `W/`-prefiks** | server.js:35–41 | **minor (correctness)** — `*` w If-None-Match to match-all w RFC; W/ prefix semantycznie weak. Efekt: potencjalnie zbyt chętny 304 |
| R9 | **Brak cap na `fs.readFile` serwera** — pliki z allowlist (`src/`, `build/` assets) czytane w całości | server.js:121 | **minor** — allowlist ogranicza do plików aplikacji; Duży bundled asset = raz na żądanie w pamięci |
| R10 | **TOCTOU stat→read w watcherze** — `inspectWatchedFile` (lstat) a potem `readFile`; lokalny atakujący mógłby podmienić plik między check a read | watcher.js:39–45, 101 | **minor** — model: lokalny process z write access do `good/`; i tak Caps + JSON parse chronią przed OOM |
| R11 | **`isInside` bez realpath** — check na `path.normalize` | server.js:43–47 | **minor** — pathname przychodzi z `new URL` + decode; junction/symlink attack wymagałby write w `root`/`build` (self-owned) |
| R12 | **CSP page** — `PAGE_CSP` w meta + nagłówku | security.js:15 | **obrona obecna; do potwierdzenia testem** — patrz sekcja 3 |
| R13 | **Crash-reload loop** — cap `MAX_CRASH_RELOADS` (342) hamuje pętlę restartów po crash renderera | main.js:342 | **brak (obrona obecna)** |
| R14 | **`safeExternal` na openExternal/openPath** — protokoły whitelistowane po normalizacji | main.js:348–367; security.js:17–27 | **brak (obrona obecna)** |

### Konsumpcja (co znaczy "minor")
- **brak** — obrona zaimplementowana i pokryta testem lub trywialnie lokalna.
- **minor** — znany deficyt, ale realny impact mały: reachable głównie przez lokalnego atakującego z write access, albo race'y lifecycle.

## 3. Pokrycie testami (`scripts/desktop-regression.mjs`, 13 testów)

Harness (1–63): custom `test()` z licznikiem (35–39), helper `request()` (41–51), fixture TINY_PNG (53–54), serwer startowany z `root`/`build` na `preferredPort: 0` (56–60).

| Test | Linia | Pokrywa |
|------|-------|----------|
| Host header must match 127.0.0.1 and the actual port | 64 | R2 — 200 dla `127.0.0.1:port`, 403 dla `localhost:port` i `evil.example:port` |
| path traversal and unknown files are rejected | 73 | R1 — `/../package.json`, `/%2e%2e/package.json`, `/desktop/main.js`, brakujący plik w `src/js/` → 404 |
| local responses keep CSP and Referrer-Policy | 85 | R12 — nagłówek CSP + Referrer-Policy na odpowiedziach lokalnych |
| static assets use ETag and 304 caching | 94 | R8 (częściowo) — ETag + 304 na If-None-Match; nie testuje `*` / `W/` |
| PNG data URLs are validated and size-bounded | 116 | `decodePng` / walidacja PNG — happy path + bounds |
| IPC sender origin must be the local server | 145 | R7 — `isTrustedSender`: akceptacja/odrzucenie wg sender URL |
| desktop prefs sanitization keeps a strict schema | 164 | `sanitizePrefs` (prefs z dysku) — schema strict |
| renderer set-prefs ignores watch directories and keeps boolean keys | 183 | R5/R6 — `sanitizeRendererPrefs`: tylko 3 klucze boolean, ignore watch dirs |
| savePrefs returns save_failed without leaking filesystem paths | 207 | `persistPrefs` — błąd zapisu bez leak ścieżek |
| GOOD JSON schema validation and summary extraction | 223 | `listGoodSummaries` / schemat JSON + ekstrakcja summary |
| oversized and invalid GOOD files are rejected | 253 | R4 — 4 MB cap + invalid JSON → omit |
| watcher skips symlink JSON files and respects the per-scan byte cap | 279 | R3/R4 — symlink skip + byte cap per-scan |
| desktop.js is a no-op without window.gbcDesktop | 317 | Strona bez bridge'a nie wywala się |

**Pokryte:** R1 (traversal), R2 (host), R3+R4 (symlink + caps watcher), R5/R6 (sanitizePrefs/sanitizeRendererPrefs), R7 (isTrustedSender), R12 (CSP nagłówek), plus savePrefs error, GOOD schema, no-op bez bridge'a.

**Nie pokryte / słabo pokryte:**
- ETag `matchesEtag` `*` / `W/`-prefiks (R8) — test 94 tylko happy-path 304.
- `safeExternal` (protocol whitelist) — brak testu na `javascript:` / `file://` inject przez `openExternal`.
- `isInside` bez realpath (R11) — nie testowane.
- TOCTOU watcher stat→read (R10) — nie testowalne w praktyce.
- Cleanup will-quit order, crash-reload cap (R13) — lifecycle, wymagałoby spawnu Electrona (akceptowalne).

## 4. Rekomendacje

1. **(minor → fix tani)** `matchesEtag`: odrzucić `*` i traktować `W/` poprawnie albo usunąć obsługę `W/` (server.js:35–41). RFC 9110: If-None-Match z `*` matchuje zawsze — warto świadomie zdecydować.
2. **(minor)** Cap na `readFile` serwera (np. 10 MB, tak jak `GOOD_MAX_BYTES` ×2.5) — defense in depth, tani warunek przed `readFile` na allowliście (server.js:121).
3. **(minor)** `isTrustedSender` (ipc.js:49–63): zamiast fallbacku URL-only, fail-closed gdy `senderFrame` niedostępny *po* utworzeniu mainWindow, albo walidacja `webContents.getURL()` contents. Race okno jest małe, ale to jedyna droga "obcy sender = trusted".
4. **(test)** Dosiąd biggest gap to ETag corner cases: dodać do testu 94 (`static assets use ETag`) warianty `If-None-Match: *` i `W/...`. `decodePng` oversize i CSP nagłówek są już coverowane (testy 116, 85) — zostaje sprawdzić, czy test 116 faktycznie przekracza bound (cross-boundary), a nie tylko waliduje poprawny PNG.
5. **(test)** Watcher: test 279 coveruje symlink + byte cap per-scan; brakuje (a) pliku single >4 MB (`GOOD_MAX_BYTES`) jako odrębnego case'a, jeśli test 253 nie obejmuje `readGoodFile` path.
6. **(UX note)** `isAllowedHost` (security.js:29–31): jeśli kiedyś `localhost:5500` ma działać (dev), dorzucić exact `localhost:` + port obok `127.0.0.1:` — dziś świadome 403, warto adnotować w kodzie, żeby ktoś nie "naprawił" testu.
7. **(minor)** TOCTOU watcher stat→read: `fs.open` + `fstat` na deskryptorze zamiast stat-then-read, jeśli kiedyś `good/` będzie narażony na lokalny write (dzisiaj n.p. na user-driven folderach — accept).

Kolejność pracy: 1+2 (tanie fixy w serwerze) → 4+5 (dopełnienie testów) → 3 (fail-closed sender) → reszta.

## Stan weryfikacji

- [x] Pełny odczyt 5 plików `desktop/` (chunked) + `scripts/desktop-regression.mjs` (340 linii, 13 testów).
- [x] Potwierdzenie braku kanału `gbc:inspect-good-file` — istnieje tylko `gbc:pick-good-file` (ipc.js:226); dialog path → `inspectGoodFile` (main.js:259–266 → watcher.js:230).
- [x] Weryfikacja `isAllowedHost` strict equality (security.js:29–31) i bind `127.0.0.1` (server.js:86).
- [x] Weryfikacja kolejności decode → resolveFile (server.js:105–106, 111).
- [x] `node scripts/desktop-regression.mjs` — zielony run 13/13 (2026-12-30).

## Komendy potwierdzające

```powershell
# rozmiary plików
Get-ChildItem desktop\*.js | ForEach-Object { "$($_.Name): $((Get-Content $_.FullName).Count)" }

# kanały IPC
Select-String -Path desktop\ipc.js -Pattern "gbc:" | Select-Object LineNumber, Line

# testy regression
Select-String -Path scripts\desktop-regression.mjs -Pattern "await test\(" | Select-Object LineNumber, Line
```