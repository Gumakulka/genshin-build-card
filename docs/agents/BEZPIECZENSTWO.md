# Audyt bezpieczeństwa i jakości — Genshin Build Card

Read-only security/quality audit. Zakres: wszystkie pliki źródłowe (`index.html`, `src/js/**` 24 plików, `worker/index.js`). Metoda: pełne odczytanie każdego celu, sweep sinków (`innerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`), walidacja URL, klucze localStorage, CORS/rate-limit Workera, zgodność CSP, postMessage, emoji-ikony, prototyping-pollution. Raport bez modyfikacji plików.

## Scope i metodologia

**Dowody kotwic (werifikowane grepem przed emitowaniem):**

- `worker/index.js:1` — `const ALLOWED_ORIGINS = ["https://gumakulka.github.io"];`
- `worker/index.js:128` — `return ALLOWED_ORIGINS.includes(origin) || LOCAL_ORIGIN.test(origin);`
- `map-dock.js:3` — `const MAP_HOME = 'https://genshin-impact-map.appsample.com/';`
- `map-dock.js:5` — `const MAP_HOYOLAB = 'https://act.hoyolab.com/ys/app/interactive-map/index.html';`
- `map-dock.js:8` — `['Kongying Tavern', 'https://yuanshen.site/'],`
- `map-dock.js:45–47` — allowlista hostów; `:50` — `function mapSafeUrl(url)`; `:57` — `return mapSafeUrl(url) || MAP_HOME;`
- `core.js:13` — `const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);`
- `core.js:19` — `const PLAYER_NICK_MAX = 60;`
- `core.js:22` — `const JSON_SETTING_MAX = 500000;`
- `core.js:92` — `if (UNSAFE_KEYS.has(key) || key.length > 40) return;`
- `player.js:18` — `if (typeof info.nickname !== 'string' || info.nickname.length > PLAYER_NICK_MAX) return false;`
- `player.js:195` — `const HISTORY_RAW_MAX = 20000;`

**Audit targets (wszystkie w pełni przeczytane):**

**Audit targets (wszystkie w pełni przeczytane):**

| Plik | Rola |
|---|---|
| `index.html` | CSP meta (L7), kolejność skryptów, `uid-input` pattern `[0-9]{9}` |
| `src/js/core.js` | helpers localStorage + sanitize* family |
| `src/js/app.js` | flow search/showPlayer, `?uid=`, race-guard `searchSequence` |
| `src/js/services/{store,amber,player}.js` | cachedFetch, normIcon, sanitizacja rekordu gracza |
| `src/js/data/{texts,constants}.js` | stringi PL/EN, WORKER_URL/STORE_URL/IMG_URL, DEFAULT_RV/TARGETS |
| `src/js/ui/*.js` | render DOM-only przez `el()`, helpers, export-card (PNG) |
| `src/js/features/{guide,farm,swipe,map-dock}.js` | guide (URL-y HoYoLAB/appsample), farm (2333 linie, farmSanitize*), swipe, map-dock (3 iframe) |
| `worker/index.js` | 808 linii: routy, CORS, rate limit, parser GAME8 (cap 6 MB), security headers |

**Sweep sinków:** zero `innerHTML` / `document.write` / `eval` / `new Function` w całym `src/js`. Trafienia `innerHTML` w `farm.js` okazały się benign `createElement`. `map-dock.js` zredukowany do 3 iframe'ów (L99, L111, `createElement('iframe')` L82). Cała rendering-path idzie przez helper `el()` (createElement + textContent).

## XSS sinks i rendering DOM

Wynik: **brak findingów Critical/High**. Warstwa sanitizacji jest solidna — sinki URL-i i klucze object są walidowane przed użyciem.

- **Dom-only rendering** — `el()` w `src/js/ui/helpers.js` tworzy elementy przez `createElement` i ustawia tekst przez `textContent`; `createImage` dodatkowo gate'uje URL regexem `/^[A-Za-z0-9_]+$/` (tylko nazwy plików ikon).
- **`map-dock.js`** — jedyne sinki `iframe.src` (L99 `MAP_HOME`, L111 iframe custom URL) przechodzą przez `mapSafeUrl(url)` z allowlistą hostów (L45–47: `genshin-impact-map.appsample.com`, `act.hoyolab.com`, `yuanshen.site`) plus fallback `|| MAP_HOME`.
- **`farm.js`** — `farmSafeUrl` + `farmSanitize*` family filtrują URL-e artifacts; sinki to `createElement`, nie innerHTML.
- **`?uid=` i input UID** — gate'owane `/^\d{9}$/` w `app.js` i `index.html` (pattern). UID trafia do worker/API jako cyfrowy identyfikator, nigdy jako HTML.
- **`store.js` normIcon** — whitelista nazw ikon + `Object.create(null)` w normalizerach (brak proto-chain na obiektach słownikowych).

Jedyne realne „sinky" do treści usera (nick) są tekstowe: `textContent` + `.slice(0, PLAYER_NICK_MAX)`.

## Sanitizacja, localStorage i URL-e

- **`core.js`** — `UNSAFE_KEYS = new Set(['__proto__','constructor','prototype'])` (L13) checkowany w `hasUnsafeKeys` (rekurencyjnie, L47: `Object.keys(value).some((key) => UNSAFE_KEYS.has(key) || hasUnsafeKeys(value[key], (depth || 0) + 1))`); klucze localStorage odrzucane gdy `UNSAFE_KEYS.has(key) || key.length > 40` (L92). `JSON_SETTING_MAX = 500000` (L22) — limit 500 KB na parse settings; `if (!raw || raw.length > JSON_SETTING_MAX) return fallback;` (L143) — za dlugie raw-a odpadają do fallbacku zamiast parse (ochrona przed parse-bomb z localStorage).
- **`player.js`** — walidacja nicka: `typeof info.nickname !== 'string' || info.nickname.length > PLAYER_NICK_MAX` (L18); historia capped (`HISTORY_RAW_MAX = 20000`, `readHistoryNumber(entry.characters, 0, 200)` L205).
- **Niespójność limitów nicka (D-2)** — `core.js` L19: `PLAYER_NICK_MAX = 60`, ale normalizacja w `player.js` akceptuje do 200 znaków w innym path-u. Nie jest to security issue sam w sobie (obudzie nick i tak idzie do `textContent`), ale dwie normative = ryzyko dryfu: jeden path utnie, drugi nie.
- **Prototyping-pollution** — `Object.create(null)` w normalizerach `store.js` + `UNSAFE_KEYS` w core. Brak sinków typu `obj[key] = ...` z user-controlled `key` poza already-filterowanymi. Klucze (`__proto__` itp.) są odrzucane przy read **i** write.
- **URL-e** — stałe w `constants.js` (WORKER_URL, STORE_URL, IMG_URL) + walidacja per-sink jak wyżej. Zero URL-i budowanych z concat-ów user-input bez walidatora; `?uid=` gate'owany regexem przed wejściem do builda URL-a.
- **Sekrety / postMessage** — grep po plikach: brak hardcoded tokenów/api-key (publiczne endpointy enka/yatta/hoyolab), brak `postMessage` handlerów poza iframe'ami map (te są read-only src=, bez `contentWindow` handshakeów).

## Worker i CSP

- **W-1 (Medium) — CORS vs `connect-src` rozjazd.** `worker/index.js` L1: `const ALLOWED_ORIGINS = ["https://gumakulka.github.io"]`, z `LOCAL_ORIGIN.test(origin)` dla dev (L128). Ale CSP `connect-src` w `index.html` (L7) pozwala connect na origin deployowy. Jeśli app jest serwowana z innej origin-y niż `gumakulka.github.io` (np. localhost preview bez LOCAL_ORIGIN match, lub inny hosting), fetchy do Workera przechodzą walidację CSP, ale worker odrzuca CORS → cichy failure w runtime. Exploit-ability: niska (to availability/config issue, nie injection), ale user-visible failure. Fix: zsynchronizować listę (dodać origin deployowy do `ALLOWED_ORIGINS` albo ustawić CSP per-origin).
- **C-1 (Medium) — `mapSafeUrl` vs `frame-src`.** `map-dock.js` L45–47 allowuje 3 hosty (`genshin-impact-map.appsample.com`, `act.hoyolab.com`, `yuanshen.site`), ale `frame-src` CSP pozwala **tylko** `genshin-impact-map.appsample.com`. Iframe z `act.hoyolab.com` lub `yuanshen.site` przejdzie walidację JS, ale zostanie zablokowany przez CSP → pusty iframe zamiast mapy (cichy failure, bez komunikatu). Fix: albo dopisać 2 hosty do `frame-src`, albo zredukować `mapSafeUrl` do hosta appsample.
- **CSP cross-check (przejechane):** `enka.network`, `gi.yatta.moe`, `raw.githubusercontent.com`, worker URL, appsample iframes — wszystkie matchują `img-src` / `connect-src` / `frame-src`. Jednolinijkowe iframe'y w `map-dock.js` (L99, L111) są jedynymi iframe'ami w app; `createElement('iframe')` (L82) dziedziczy ten sam walidator.
- **Rate limit Workera** — per-IP, scope note D-1: limit jest globalny per IP, nie per-uid — single NAT (szkoła/internat, kawiarnia z jednym Wi-Fi) może go wycerpować i zablokować wszystkich userów za jednym firewall-em. Nie jest to obchodny vektor (trudny do weaponizacji), raczej operacyjny.
- **Worker parser GAME8** — cap 6 MB na response (chroni przed memory-exhaust przy parse cudzych UID-ów), `withSecurityHeaders()` dokłada nosniff/referrer-policy itd. Headers są wystarczające dla JSON API (brak HTML output).

## Podsumowanie, dead code i duplicate helpers

**Tabela top findings:**

| ID | Sev | Plik | Kern |
|---|---|---|---|
| W-1 | Medium | `worker/index.js` L1 | CORS `gumakulka.github.io` vs `connect-src` deployment origin |
| C-1 | Medium | `map-dock.js` L45–47 vs `index.html` L7 | `mapSafeUrl` 3 hosty, `frame-src` tylko appsample |
| D-2 | Low | `core.js` L19 vs `player.js` L18/200 | nick cap 60 vs 200 — dwie normative |
| D-1 | Low | `worker/index.js` | rate limit per-IP, nie per-uid (scope note) |
| E-1 | Info | `ui/export-card.js` L5 | canvas CORS przy `gi.yatta.moe` ikonie (taint przy eksporcie PNG) |
| X-1 | Info | `data/texts.js`, `ui/compare.js`, `features/guide.js` | emoji-ikony jako litery (`'⭐ ' + t('abyss')`) |

**Weronikt:** zero Critical/High — solidna warstwa sanitizacji (DOM-only `el()`, `mapSafeUrl`/`farmSafeUrl`, `UNSAFE_KEYS`, whitelisty ikon). Top findings to rozjazdy konfiguracji (CORS↔CSP, allowlist↔frame-src), nie exploity. threat-model wnioskując: atacker kontrolujący UID (9 cyfr, input usera) i nick (60–200 znaków) ma jedyne wektory: (a) nick → `textContent` (safe), (b) UID → endpoint API (rate limit + regex), (c) key localStorage → `UNSAFE_KEYS` + długość 40. Wszystkie trzy pokryte.

**Sektor po sektorze:**

| Obszar | Ocena |
|---|---|
| XSS sinks (`innerHTML`/`document.write`/`eval`) | zero sinków w `src/js` |
| Rendering (`el()`, iframe, image) | DOM-only + allowlisty URL-i |
| localStorage (klucze, parse, capy) | `UNSAFE_KEYS`, 40-char key cap, 500 KB parse cap |
| Worker (CORS, rate limit, parser) | poprawa config (W-1), 6 MB parse cap |
| CSP (meta L7) | zgodny poza C-1 (`frame-src` ⚡ `mapSafeUrl`) |

**Dead / duplicate code:**

- `mapSafeUrl` vs `farmSafeUrl` — dwie niezależne allowlisty URL-i w `map-dock.js` i `farm.js`; do ujednolicenia w jednym helperze.
- Zduplikowana normalizacja nicka w `core.js` i `player.js` (ten sam cel, różne limity → D-2).
- Gałęzie HoYoLAB / `yuanshen.site` w guide/map — potencjalnie dead jeśli CSP `frame-src` je blokuje (patrz C-1): albo CSP je allows, albo te gałęzie są unreachable.

**Kolejność fixów (gdybyś kontynuował):** W-1 → C-1 → D-2, emoji cleanup opcjonalny.

**Nota Methods:** sweep sinków grep po `src/js` (`innerHTML|insertAdjacentHTML|document.write|eval|new Function|postMessage`); CSP z meta `index.html` L7 porównany z każdym sinkiem URL-a (`img-src`/`connect-src`/`frame-src`); CORS Workera z `worker/index.js` L1/L128; limity nicka z `core.js:19` i `player.js:18`. Raport bez modyfikacji plików — sam deliverable, bez commita i pusha (po kompaktacji sesji).