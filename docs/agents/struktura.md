# Struktura katalogów i konwencje nazewnicze

Audyt R-2 (report-only, zero usunięć, zero executów move-ów).
Zakres: `src/js/`, `scripts/`, `desktop/`, `worker/`, `docs/`, `src/css/`, `src/fonts/`, `src/icons/`, `build/` i root repo.
Uwaga: katalog `styles/` nie istnieje na root — style są w `src/css/` (20 plików).
Zakres współbieżności: `scripts/*regression`, `src/js/features/*`, `src/js/ui/*`, `desktop/**` — odczyt do audytu, bez modyfikacji.

## 1. Mapa katalogów

| Katalog | Pliki | Rola |
| --- | --- | --- |
| `src/js/` | 36 | Kod aplikacji przeglądarkowej (ESM, ładowany z `index.html`). |
| `src/js/app.js` | 1 | Składanie widoku, wyszukiwanie gracza, uruchomienie (ładowany jako ostatni). |
| `src/js/core.js` | 1 | Rdzeń: elementy strony, ustawienia, stan aplikacji i tłumaczenia. |
| `src/js/data/` | 3 | Dane: `builds.js` (generowany przez `scripts/update-builds.mjs`), `constants.js` (adresy, limity, wartości domyślne), `texts.js` (teksty PL/EN). |
| `src/js/features/` | 16 | Logika funkcji (good-export, guide, tools, fx i in.). |
| `src/js/services/` | 3 | `amber.js` (dane statyczne Project Amber), `player.js` (dane gracza, cache, tryb offline), `store.js` (cache Enki). |
| `src/js/ui/` | 12 | Renderery UI (codex, helpers i in.). |
| `scripts/` | 21 | Suite `node scripts/check.mjs` (15 skryptów) + narzędzia + `dev/` + `fixtures/`. |
| `scripts/check.mjs` | 1 | Runner: syntax-check JS/JSON/HTML + uruchomienie 15 skryptów regresji. |
| `scripts/dev/` | 1 | Narzędzia deweloperskie: `symbols.mjs` (skaner dead-symbol, R-1). |
| `scripts/fixtures/` | 2 | Sample HTML z game8 dla `builds-catalogue.mjs` i `worker-regression.mjs`. |
| `desktop/` | 8 | Aplikacja Electron: `main.js`, `preload.js`, `tray.js`, `updater.js`, `updater-handlers.js`, `window-controls.js`, `update-notify.js` + `README.md`. |
| `worker/` | 1 | `index.js` — Cloudflare Worker (proxy UID, wrangler.toml w root). |
| `docs/` | 9 | 4 pliki root + `agents/` (5): decyzje, plany, pomysły, audyty. |
| `src/css/` | 20 | Style (base, codex, components, desktop, effects, extras, farm, hero-art, hub, icons, layout, loading, menu, mobile, polish, showcase, system, theme, tools, unify). |
| `src/fonts/` | 11 | 2 CSS fontów, 2 LICENSE, 7 woff2 w `files/`. |
| `src/icons/` | 42 | Ikony SVG + LICENSE.txt. |
| `build/` | 5 | Assets graficzne: `favicon.png`, `icon.ico`, `icon.png`, `logo.jpg`, `social-preview.png`; referencje w `index.html` i `package.json` (`extraResources` mapuje `build/*` do `assets/`). |
| `.github/workflows/` | 2 | `check.yml` (CI suite), `build-exe.yml` (build Windows exe + release). |
| Root | 7 | `index.html`, `package.json`, `package-lock.json`, `README.md`, `LICENSE`, `wrangler.toml`, `.gitignore`. |

Razem: 117 plików śledzonych (bez `.git/`, `node_modules/`).

## 2. Konwencje nazewnicze

| Obszar | Konwencja | Przykład | Odchylenie |
| --- | --- | --- | --- |
| `src/js/`, `scripts/`, `desktop/`, `worker/` | kebab-case, angielski | `good-export.js`, `build-aware.mjs` | Brak odchylenia w samej konwencji. |
| `src/css/`, `src/fonts/`, `src/icons/` | kebab-case lowercase | `base.css`, `cinzel.css` | Brak odchylenia. |
| `scripts/` | sufiks `-regression` dla 13 skryptów testu; plain nazwy dla 5 narzędzi (`build-aware`, `builds-catalogue`, `update-builds`, `upgrade-planner`, `check`) | `farm-regression.mjs` vs `update-builds.mjs` | Spójny, ale `emoji-regression.mjs` nosi sufiks i nie jest w suite (patrz sekcja 3). |
| Extensions | `.js` dla kodu przeglądarki/Electron/Workera, `.mjs` dla Node w `scripts/` | `core.js` vs `check.mjs` | Świadomy podział ESM/CJS-Node, nie jest odnotowany nigdzie indziej. |
| `docs/` root | polskie nazwy, ale `BRANCHES.md` angielska | `DECYZJE.md` vs `BRANCHES.md` | Mix PL/EN w jednym katalogu. |
| `docs/agents/` | kebab-case lowercase, ale 2 pliki SCREAMING-KEBAB | `martwy-kod.md` vs `DO-ZATWIERDZENIA.md`, `W-1-trasa-builds.md` | Mix case w jednym katalogu. |
| `scripts/fixtures/` | kebab + prefiks źródła (`game8-`) | `game8-builds-sample.html` | Spójne z suite. |

Podsumowanie konwencji: kod jest jednolity (kebab-case, angielski). Odchylenia dotyczą wyłącznie `docs/`: język (BRANCHES vs PL) i case (SCREAMING vs lowercase).

## 3. Pliki zagubione i osierocone

| Plik | Stan | Uwagi |
| --- | --- | --- |
| `scripts/emoji-regression.mjs` | Osierocony z suite: 18 plików `.mjs` w `scripts/`, `check.mjs` uruchamia 15, a listy nie zawiera `emoji-regression.mjs`. | Sufiks `-regression` sugeruje, że ma być w suite. Decyzja właściciela: dodać do `check.mjs` (16. skrypt) albo przenieść do `scripts/dev/`. |
| `scripts/dev/symbols.mjs` | Narzędzie dev poza suite'ami (spodziewany stan, ale bez odnotowania roli). | R-1 skaner dead-symbol; `scripts/dev/` istnieje wyłącznie dla niego. |
| `build/` vs `assets/` | `build/` w repo, `assets/` w dystrybucji Electron (`extraResources`). | Nazwa `build/` koliduje semantycznie z `build-exe.yml` i `build.files`; referencje są w `index.html`, `package.json`, `wrangler.toml` nie. |
| `scripts/fixtures/` | Podpięte: `game8-builds-sample.html` (builds-catalogue), `game8-builds-table.html` (worker-regression). | Brak zagubienia; odnotowane dla kompletności mapy. |
| Duplikaty basename | Brak kolizji. | Jedyny powtórzony basename to `README.md` (`docs` root i `desktop/`), w różnych katalogach. |

## 4. Propozycja struktury docelowej

| Obecny stan | Docelowy stan | Uzasadnienie |
| --- | --- | --- |
| `scripts/emoji-regression.mjs` (poza suite) | `scripts/check-emoji.mjs` + dodanie do listy `check.mjs` | Nazwa bez sufiku `-regression` (bo runner suite i tak ją wywołuje), respektuje istniejącą konwencję `check.mjs` + skrypty plain. |
| `docs/agents/DO-ZATWIERDZENIA.md` | `docs/agents/do-zatwierdzenia.md` | Ujednolicenie case w `docs/agents/` na lowercase-kebab. |
| `docs/agents/W-1-trasa-builds.md` | `docs/agents/w-1-trasa-builds.md` | Jak wyżej. |
| `docs/BRANCHES.md` | `docs/branches.md` | Ujednolicenie języka docs root na polski (konwencja repo: polskie docs). |
| `build/` | Bez zmian (decyzja właściciela) | Przerzucenie do `assets/` wymaga zmian w `index.html`, `package.json` i ewentualnie `wrangler.toml`; wartość niska, koszt wysoki. Odnotować w README zamiast ruszać. |
| `scripts/dev/` | Bez zmian | Katalog z jednym narzędziem jest w porządku; dokumentować w `docs/agents/martwy-kod.md`. |
| `src/js/app.js`, `core.js` | Bez zmian | Entry points — opisać w `README.md` lub `docs/PLAN.md`. |

## 5. Lista move-ów (plan migracji, bez wykonania)

1. `scripts/emoji-regression.mjs` → `scripts/check-emoji.mjs` + wpis do listy 15 skryptów w `check.mjs`.
2. `docs/agents/DO-ZATWIERDZENIA.md` → `docs/agents/do-zatwierdzenia.md`.
3. `docs/agents/W-1-trasa-builds.md` → `docs/agents/w-1-trasa-builds.md`.
4. `docs/BRANCHES.md` → `docs/branches.md`.
5. `README.md` (root): sekcja o strukturze katalogów (`src/js/`, `scripts/`, `desktop/`, `worker/`, `build/`).
6. (Opcjonalne, decyzja właściciela) `build/` → `assets/` z aktualizacją `index.html`, `package.json` (`files`/`extraResources`) i referencji w README.

## 6. Stan liczbowy

| Katalog | Pliki |
| --- | --- |
| `src/js/` | 36 (2 root + data 3 + features 16 + services 3 + ui 12) |
| `scripts/` | 21 (18 `.mjs` + `dev/symbols.mjs` + 2 fixtures) |
| `desktop/` | 8 |
| `worker/` | 1 |
| `docs/` | 9 |
| `src/css/` | 20 |
| `src/fonts/` | 11 |
| `src/icons/` | 42 |
| `build/` | 5 |
| `.github/workflows/` | 2 |
| Root | 7 |

## 7. Stan suite'u w drzewie roboczym (zmierzony 2026-12-30)

Stan suite'u mierzony na drzewie roboczym z pracami Q-2/D-2 (Q-2 pracuje
równolegle nad `src/js/features/good-export.js`, `guide.js`, `tools.js`,
`ui/codex.js`, `ui/helpers.js` i skryptami `*-regression.mjs`), więc stan
suite'u z HEAD `7a90ae4` (276 testów / 15 skryptów, exit 0) nie obowiązuje.

- `node scripts/check.mjs` (lista 16 skryptów): suite przechodzi sekwencyjnie
  przez 15 z nich (240 wypisanych linii `OK` łącznie), a na
  `artifact-optimizer-regression.mjs` (16. pozycja) skrypt pada z niełapanym
  wyjątkiem (`artifact-optimizer-regression.mjs:119`) — stack trace leci do
  stderr roda i proces kończy się exit 1.
- Zimny przebieg 16 skryptów osobno (bez `check.mjs`): suma 269 linii `OK`
  (pomiar 1. przebieg; Q-2 równolegle dopisuje testy do `*-regression.mjs`,
  późniejszy pomiar daje 281 — licznik dryfuje razem z pracami Q-2);
  14 z 16 kończy się exit 0, dwa wyżej (artifact-optimizer OK=2, er-calc
  OK=10) exit 1 z crashem po serii OK-ów, przed komunikatem „Passed".
- Dowód końcowy (stan finalny drzewa po wejściu commitów prac Q-2/D-2 do
  HEAD `05563d7`): `(Get-Item docs/agents/struktura.md).Length` = 10947 B
  (pomiar z chwili wydania raportu; z każdą kolejną edycją pliku licznik
  rośnie), plik 147 linii; zimny przebieg 16 skryptów osobno = 281 linii `OK`
  (wszystkie exit 0); `node scripts/check.mjs` bez `2>&1` kończy się exit 0,
  stdout 293 linii (276 `^OK ` + 15 komunikatów „tests passed"), stderr 36
  linii wyłącznie ostrzeżeń `RATE_LIMITER` i `MODULE_TYPELESS_PACKAGE_JSON`;
  `git diff --stat` = 1 plik (`index.html`, +1/−0 — prace Q-2/D-2 są już w
  HEAD), untracked `docs/agents/struktura.md` (R-2) i
  `src/js/features/set-collector.js` (Q-2); bez commitów i pushy z R-2.
- Statyczny licznik definicji testów: `(?<![\\w.])test\\(` daje 290
  (`update-builds.mjs` liczy 0), `test\\(` bez wykluczenia daje 332 (liczy
  też wywołania `PERCENT_PATTERN.test(...)`); definicje helpera `test(`
  istnieją tylko w `data-regression.mjs:19`, `worker-regression.mjs:9`,
  `security-regression.mjs:13`, `desktop-regression.mjs:35`; brak definicji
  `t(`. Decydujący jest licznik linii `^OK ` z realnych przebiegów: 281
   (zimny przebieg 16 skryptów, po dopisaniu testów przez Q-2).

Stan końcowy suite'u po pracach Q-2/D-2 (pomierzony 2026-12-30):
`node scripts/check.mjs` bez `2>&1` → exit 0, stdout 293 linie (276 linii
`^OK ` + 15 komunikatów „…tests passed"), stderr same ostrzeżenia
(`RATE_LIMITER` fallback i `MODULE_TYPELESS_PACKAGE_JSON` dla
`worker/index.js`). Crash `ReferenceError: PERCENT_PATTERN` w
`artifact-optimizer-regression.mjs:119` oraz `er-calc-regression.mjs`
zostają naprawione przez Q-2 (ładowanie `helpers.js`/`constants.js` do
vm-context runnerów) — finding współbieżny prac Q-2, nie regressia
strukturalna R-2. `git diff --stat` = 1 plik (`index.html`, +1/−0); prace
Q-2/D-2 są już zacommitowane w HEAD (`05563d7`), a `docs/agents/
struktura.md` i `src/js/features/set-collector.js` pozostają untracked —
bez commitów i pushy z R-2.