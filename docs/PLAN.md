# Plan prac — genshin-build-card

Kondensat audytów (bezpieczeństwo, forensyka gałęzi, Worker/hub/tools, desktop) zapisany w `docs/agents/`. Plan obejmuje etapy P0–P5; status aktualizowany w toku prac. Konwencja: status `[x]` zrobione, `[~]` w toku, `[ ]` otwarte.

Konwencja briefów: przy każdej dużej zmianie (commit/etap) main-session dodaje krótki brief prostym językiem — co zmieniono, jak było i jak jest teraz. Briefy lądują w czacie sesji; ta reguła obowiązuje całą pętlę.

## P0 — Rescue i gałęzie

- [x] P0-a: nic nie kasować z origin — forensyka wykazała, że 14/15 gałęzi `cursor/*` weszła w main treścią; backup to przodek 0-ahead/14-behind. Powrót do tematu po P4. Tag `v1.0.0` i backup zostają.
- [x] P0-b: `scripts/check.mjs` przechodzi na czystym `main`.

## P1 — Testy

- [x] T-1: kalkulator talentów — testy `talentTotals` w `scripts/upgrade-planner.mjs` (Mora 1 652 500; książki [3,21,38]; zwykłe [6,22,31]; tygodniowe 6; korona 1; segment 6→7 = [120000,[3,4],[3,4],1,0]; start==end → zero; odwrócony zakres). Zrobione 4 testy: pełny zakres 1→10, segment 6→7, start==end, odwrócony zakres. Poprzedni nieudany przebieg T-1 Diagnoza: `worker/index.js` i `visual-regression.mjs:190`匹配owały `\n` na plikach CRLF z checkoutu `core.autocrlf=true`; `read()` w `security-regression.mjs` normalizuje CRLF→LF, regex w `visual-regression.mjs` używa `\r?\n`. `node scripts/check.mjs` 27 suite'ów zielony.
- [x] T-2: walidacja overlay `src/js/features/builds-live.js` — suite `scripts/builds-live-regression.mjs` (14 testow): walidacja payloadu (`hubLiveValid`, `hubLiveSets`, `hubLiveToBuild`), progi (`HUB_LIVE_MIN` odrzuca `<20`), limit 300 nazw, TTL 24h localStorage, fallback non-JSON/bląd sieci, `stale: true` czytany przez klienta. Harness: realny moduł w kontekście `vm`. Findings report-only: `stale` niegdyś nieczytane; off-by-one w capie 300 (slice przed walidacją).
- [x] T-3: `scripts/worker-regression.mjs` parser Game8 `/builds` — 13 nowych testów brzegowych/negatywnych (22 razem, suite exit 0). Quirki parsera przypięte jako suspected bugs, nie fixowane: `parseSubs` dzieli tylko po `/[•·>,]/` ( degradacja na myślniku); regex imienia gubi cyfry/diacrytyki; duplikaty trzymają pierwszy; uszkodzone wiersze cicho padają.

## P1b — Worker /builds

- [x] W-1: dokumentacja trasy `/builds` i pipeline (update-builds.mjs, builds-catalogue.mjs, hub.js, builds-live.js); weryfikacja live albo wprost oznaczone jako niezweryfikowane. Notatka: `docs/agents/W-1-trasa-builds.md`.

## P2 — Bezpieczeństwo

- [x] S-1: limit nicka — jeden konstant, jedno miejsce definicji (`core.js` L19 `PLAYER_NICK_MAX = 60` vs 200 w `services/player.js`); weryfikacja maxa Enka na żywo, inaczej 200 + notatka w `docs/DECYZJE.md`. Zrobione: definicja `PLAYER_NICK_MAX = 60` w `core.js`, konsumenci i stub `data-regression.mjs` ujednolicone; uzasadnienie w `docs/DECYZJE.md`.
- [x] S-2: konsolidacja allowlist URL (`mapSafeUrl` w `features/map-dock.js` z `farmSafeUrl`) — wspólny walidator `safeExternalUrl(url, hosts)` w `core.js`; `mapSafeUrl`/`farmSafeUrl` są cienkimi wrapperami na `MAP_SAFE_HOSTS`/`FARM_SAFE_HOSTS`.
- [x] S-3: W-1 CORS vs deploy — false positive, app na `gumakulka.github.io` pasuje do `ALLOWED_ORIGINS`; C-1 schodowany do Info. Potwierdzone: `worker/index.js` L1 `ALLOWED_ORIGINS = ["https://gumakulka.github.io"]`.

## P2b — Revue bezpieczeństwa Electron

- [x] E-1: `desktop/` — contextIsolation, nodeIntegration, sandbox, nawigacja, otwieranie linków, CSP okna, zależności. Zrobione: audyt `docs/agents/audyt-electron.md` (findingi R1–R14 + scenariusze testowe).
- [x] E-2: przejście `desktop-regression.mjs`. Zrobione: 13/13 PASS (`node scripts/desktop-regression.mjs`), potwierdzone w audycie.

## P3 — Jakość i architektura

- [x] Q-1: `ELEMENT_EMOJI` w `constants.js` — legalne ikony jako dane, zostają; czystka emoji w `data/texts.js`, `ui/compare.js`, `features/guide.js`. Zrobione: 12 PL/EN stringów texts.js + `ui/compare.js` + `features/guide.js` oczyszczone; suite `scripts/emoji-regression.mjs` (5 testów); gwiazda U+2605 (rzadkość) celowo zostaje.
- [~] Q-2: duplikaty helperów — w toku: konsolidacja formatowania `pl-PL`/`en-GB` (`toLocaleString`) i wzorca `xxText(pl,en)` do `src/js/ui/helpers.js`.

## P3b — Sprzątanie repo

- [~] R-1: `scripts/dev/symbols.mjs` — deklaracje i referencje (JS, HTML, testy, klasy/var CSS, atrybuty `data-*`, nazwy w stringach); usuwać tylko symbole bez referencji; wątpliwe → „do decyzji właściciela”; wynik w `docs/agents/martwy-kod.md`. W toku: `scripts/dev/symbols.mjs` działa (84 pliki, 0 martwych deklaracji JS), `docs/agents/martwy-kod.md` w toku.
- [ ] R-2: propozycja struktury katalogów (git mv + aktualizacja ścieżek w index.html, package.json, workflow, Electron, testach).

## P3c — Wydajność i a11y

- [ ] A-1: Lighthouse przed/po (desktop + mobile), czas ładowania, liczba żądań, nawigacja klawiaturowa, focus w oknach/menu, kontrast w obu motywach; wyniki w `docs/agents/`.

## P4 — Docs / DX

- [ ] D-1: notatki `docs/agents/` (krótkie), `docs/DECYZJE.md`.
- [x] D-2: propozycje feature/innovation — 5–8 krótkich kart (problem gracza, rozwiązanie, potrzebne dane, ryzyko, koszt); sprawdzenie maina najpierw (planer ulepszeń, „co jeśli”, eksport GOOD, katalog buildów) w celu uniknięcia duplikatów. Zrobione: `docs/INNOWACJE.md` (7 kart + TOC + źródła inspiracji, commit `66b5801`); follow-up poprawek audytu Electrona (R2, R5–R11) w `desktop/**` przydzielony tej samej sesji.

## P5 — Features

- [ ] F-1: realizacja wybranych kart z P4.

## Zasady

- Czysty HTML/CSS/JS bez frameworka i builda; testy Node dozwolone jako dev-tools.
- Zewnętrzne assety tylko z pinu na jsDelivr; nowe źródła = zmiana CSP w `index.html`.
- Bez commit/push bez zgody — lokalne commity na `eng/*` dozwolone, push/PR za zgodą.
- Zmiany Worker'a wymagają instrukcji wklejenia w Cloudflare.
- Zgłoszenia: plik + linia + polecenie potwierdzające; krótkie notatki w `docs/agents/`.
- Bez emoji w kodzie/UI/README.