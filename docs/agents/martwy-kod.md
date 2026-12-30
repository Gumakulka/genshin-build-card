# Martwy kod — wyniki skanu (R-1)

Skanier: `scripts/dev/symbols.mjs` (report-only, nic nie usuwa).
Uruchomienie z katalogu repo: `node scripts/dev/symbols.mjs`.

Zakres skanu: `index.html`, `src/js/**`, `src/css/**`, `worker/**`, `desktop/**`, `scripts/**`
(testy liczą się jako referencje). Skan regex-based: pliki strumieniowane z `fs`,
CRLF normalizowane do LF, tokeny wyciągane z deklaracji i z konkatenacji.

## Metoda (co liczy jako referencję)

- **JS** — nazwa deklaracji (`const`/`function`/`class`/`let`) szukana w reszcie kodu;
  stringi (`'...'`, `"..."`, szablony) i komentarze są zdyferencjonowane, żeby literalne
  zderzenie z nazwą nie liczyło się jako referencję (ale patrz niżej — kategoria 2).
- **HTML id / `data-*`** — szukane w kodzie JS (łącznie z selectorami w stringach typu
  `'[data-i18n]'` — skan buduje `jsRawConcat` z nieoczyszczonym tekstem), w CSS
  (selektory `[attr=...]`) i w `index.html`.
- **CSS klasy / custom properties** — szukane w `index.html`, klasach w JS (`className`,
  `classList`, `querySelector`) i w stringach JS/CSS. Konkatynacje (`'fx-orb-' + i`)
  nie są w stanie wykryć regex — patrz sekcja „do decyzji”.

## Wyniki

Pliki: 84 (js: 63, css: 20) + `index.html`.

| Kategoria | Wynik | Uwagi |
|---|---|---|
| 1. JS — deklaracje bez referencji | **0** | po fixach false-positive |
| 2. JS — nazwa tylko w stringach | **0** | |
| 3. JS — referencje tylko w `scripts/**` | **0** | |
| 4. HTML id — brak referencji | **0** | |
| 5. `data-*` — nigdy odczytane | **0** | fix `[data-i18n]` (7→0) |
| 6. CSS klasy — nieużywane | **13** | 10 z nich to concat `fx-orb-*` (fałszywie pozytywne) |
| 7. CSS custom properties — nieużywane | **7** | `--radius-lg`, `--space-1..4`, `--shadow-card` ×2 |

## Kandydaci do usunięcia (file:line)

### Zdecydowanie martwe (pewne)

| Symbol | Plik | Linia | Uwagi |
|---|---|---|---|
| `.hero-icon` | `src/css/effects.css` | 258 | klasa tylko w CSS; JS tworzy `#hero-icons` (kontener), nie `.hero-icon` |
| `.hero-icon` | `src/css/mobile.css` | 115 | override tej samej martwej klasy |
| `--radius-lg` | `src/css/system.css` | 6 | grep potwierdza: definicja jedyna |
| `--space-1` | `src/css/system.css` | 10 | definicja jedyna |
| `--space-2` | `src/css/system.css` | 11 | definicja jedyna |
| `--space-3` | `src/css/system.css` | 12 | definicja jedyna |
| `--space-4` | `src/css/system.css` | 13 | definicja jedyna |
| `--shadow-card` | `src/css/system.css` | 17 | definicja dark |
| `--shadow-card` | `src/css/system.css` | 28 | definicja light (nadpisuje 17) |

### Do decyzji właściciela (fałszywie pozytywne / do ręki)

| Symbol | Plik:linie | Decyzja |
|---|---|---|
| `.fx-orb-1/2/3` | `src/css/effects.css:37-39`, `src/css/mobile.css:273` | klasy budowane dynamicznie: `orb.className = 'fx-orb fx-orb-' + i` (`src/js/features/fx.js:103`, pętla `i = 1..3`). Regex nie widzi konkatenacji → **fałszywie pozytywne**, zostają (albo refaktor nazewnictwa na tablicę klas) |
| `.fx-orb-2` ×7 | `src/css/showcase.css:47-53` | to samo plus **powtórzony selektor** w jednym bloku (linia 47–53) — do ręki: skalić albo scalić reguły |

## Notatki

- `fx-orb-*` to klasyczny false-positive regex-owego skanera: nazwa generowana konkatenacją.
  Skaner zgłasza, właściciel decyduje.
- `--shadow-card` apariuje 2× (definicje dark i light) — przy usuwaniu oba wiersze.
- Skanier jest **untracked** (`git status`: `?? scripts/dev/`), więc `git diff --stat`
  jest pusty — proof rozmiaru: `(Get-Item scripts/dev/symbols.mjs).Length` = 16068 B.
- Suite testów: `node scripts/check.mjs` — 276 testów przechodzi (15 skryptów regresji),
  exit code 0.
- Suite nie usuwa nic — to report-only. Kandydaci powyżej wymagają osobnej decyzji.
- Skaner liczy nazwy globalne, więc `M src/js/*` w `git status` (refaktor `langText`/`formatNumber`
  z innej taska) niczego nie zmienia — te same nazwy, zero nowych symboli do skanu.
- R-1 nie dotyka `scripts/**` (report-only) — jedyny `M` tam to dopisek innej taska
  (`scripts/good-export-regression.mjs` +1 linia: vm.runInContext helpers.js).