# W-1. Trasa danych buildów persons

Audyt gałęzi `eng/testy-talenty` (HEAD `af7d646`): jak buildy person docierają od źródła (Game8) przez Workera i skrypty generujące, aż do UI huba.

## 1. Worker: route `/builds` i handler

Plik `worker/index.js` (808 linii, `main` z `wrangler.toml` linia 2).

**Route matching.** Dokładny match pathname, bez query params i bez regexów:

- linia 778: `if (url.pathname === "/builds") {`
- linia 780: `return handleBuilds(cors, ctx);`

Sąsiadujące trasy dla kontekstu: `/avatars` (783–786), `/character/(\d{5,9})` (788–793), `/uid/(\d{9})` (795–801), 404 + `withSecurityHeaders` (797, 804–808).

**Endpoint.** Pełny URL: `GET https://genshin-proxy.klaun970.workers.dev/builds`. Bez query params. Obsługa CORS: `ALLOWED_ORIGINS = ["https://gumakulka.github.io"]` (stała na początku pliku) plus `LOCAL_ORIGIN`; sprawdzanie w `isAllowedOrigin` (linie 127–129), nagłówek `Access-Control-Allow-Origin` doklejany przy dozwolonym Origin. Rate limit 60 żądań / 60 s per klucz przez binding `RATE_LIMITER` z `wrangler.toml` (linie 7–13), `tooManyRequests` zwraca `Retry-After: 60` (linie 358–360).

**Handler `handleBuilds` (linie 362–419).** Kolejność:

1. Memo in-memory `builds` z TTL `BUILDS_TTL_MS` = 1 h.
2. Edge cache key `builds-v2`.
3. Przy braku: fetch do Game8 — `GAME8_URL = "https://game8.co/games/Genshin-Impact/archives/530535"` (linia 4), custom User-Agent, timeout `GAME8_TIMEOUT_MS` = 20000 ms, limit rozmiaru `GAME8_MAX_HTML` = 6 000 000 znaków.
4. Scraping przez `htmlToBuildLines` + `parseLine` (linie 265–284): każda linia to tablica `[role, sets, mains, subs]`, gdzie `mains` to `sands|goblet|circlet`, a `subs` lista oddstatów.
5. Walidacja `MIN_BUILDS` = 20 — za mało entry oznacza awarię parsowania.
6. Ciało odpowiedzi: `{ updated, source, builds }`, gdzie `builds` to mapa nazwa -> lista `[role, sets, mains, subs]`.
7. Zapis: memoSet + `storeLastGoodBuilds` + `cache.put("builds-v2", ...)`.

**Caching i fallback.**

- Edge cache `builds-v2`, nagłówki `BUILDS_HEADERS` max-age=3600 (linie 29–40).
- Last-good: `readLastGoodBuilds` (95–109) czyta memo `builds-last-good` z cache API pod kluczem `https://genshin-proxy.invalid/builds-last-good-v1`, `storeLastGoodBuilds` (111–119) zapisuje po udanym scrapie; TTL `BUILDS_LAST_GOOD_TTL_MS` = 30 dni, nagłówki `BUILDS_LAST_GOOD_HEADERS` max-age=2592000.
- Przy błędzie scrape'a (i wyczerpaniu fallbacków wg `fallbackAllowed`, linie 289–301): `staleBuildsResponse` (86–93) zwraca 200 z `stale: true` z ostatniego dobrego payloadu, nagłówki `BUILDS_STALE_HEADERS` max-age=60; `buildsFailure` (121–125) obsługuje brak last-good.

## 2. Strona: katalog statyczny i live overlay

**Dane commitowane.** `src/js/data/builds.js` — globalny `BUILD_CATALOGUE`, wygenerowany (nagłówek linia 1: "Wygenerowane przez scripts/update-builds.mjs"). Ładowany w `index.html` linia 74 (`?v=1`). Zawiera `source` (URL Game8), `updated`, `updatedLabel`, `travelerDepots`, `characters`, `travelers`, `byName`.

**Skrypt generujący `scripts/update-builds.mjs` (438 linii).** Uruchamiany ręcznie (`node scripts/update-builds.mjs`), wywołanie przez `process.argv` na dole (linie 432–438):

- Źródła (linie 9–12): Game8 archives/530535, Enka `gi/avatars.json` i `gi/locs.json`, fallback Yatta `gi.yatta.moe/api/v2/en/avatar` gdy Enka nie da min. 80 postaci (`MIN_CHARACTERS`, linia 15).
- `buildCatalogue` (386–418): równoległe fetchy, `parseGame8Builds(html)`, mapowanie nazw na avatarId Enki, walidacja pokrycia (`MIN_CHARACTERS` = 80, `MIN_BUILDS` = 80, 7 elementów podróży, brak unmatched — inaczej throw, linie 411–416).
- `serializeCatalogue` (372–374) + `main` (420–430): zapis do `src/js/data/builds.js`.

**Skrypt testowy `scripts/builds-catalogue.mjs` (81 linii).** Nie generator — testy `parseGame8Builds` na fixturze `scripts/fixtures/game8-builds-sample.html` (linia 16–18), w tym przypadki typu "apostrophes in set names" i parser etykiety updated (`/December 22, 2026/`).

Brak skryptów builds/catalogue w `package.json` (grep) i brak regeneracji w CI: grep `builds|catalogue` po `.github/workflows` daje zero matchów — są tylko `build-exe.yml` i `check.yml`. Katalog odświeża ręcznie developer.

**Konsumpcja w `src/js/features/hub.js` (637 linii).** Zero fetchy w hubie (grep `fetch` — 0 matchów). `HUB_BUILDS` to legacy index nazwa -> build (linia 57), przebudowywany z `BUILD_CATALOGUE` przez `rebuildHubBuildsIndex` (104–117); `catalogueEntryFor` (119–137), `catalogueBuilds` (139–145), `hubFindBuild` (156–176), konwersja `hubLegacyFromBuild` (100–102). Linki Game8 / genshin.gg w UI (ok. linia 381) są statyczne, to nie fetch.

**Live overlay `src/js/features/builds-live.js` (114 linii).** Ładowany w `index.html` linia 94 (`?v=1`). Sam wywołuje się na dole pliku: `hubLiveLoad();` (linia 114).

- `HUB_LIVE_URL = 'https://genshin-proxy.klaun970.workers.dev/builds'` (linia 4), klucz storage `HUB_LIVE_KEY = 'builds-live'`, `HUB_LIVE_TTL` = 24 h, `HUB_LIVE_MIN` = 20.
- Walidacja `hubLiveValid` (linie 11–21): nazwa przez regex tokenów, dokładnie 3 sloty mains (`sands|goblet|circlet`), niepuste subs, ptery w `HUB_ROLES`.
- `hubLiveMerge` (63–73): pierwsze 300 nazw, tylko walidowane; wymagają min. 20 entry; nadpisują `HUB_BUILDS[name]` oraz `entry.builds[0]` (przez `hubLiveToBuild`, 35+).
- `hubLiveApply` (80–86): sprawdza kształt `{ builds }`, merguje, ustawia `hubLive.updated`, odświeża UI (`hubLiveRefresh`, 75–78 — `hubRender` i `renderDetail`).
- `hubLiveLoad` (88–101): jeśli cache `loadJsonSetting` ma `savedAt` świeższy niż 24 h i apply się uda — bez fetcha; inaczej `fetch(HUB_LIVE_URL, { credentials: 'omit' })`, JSONem, apply, zapis cache. Błąd: `console.warn` + próba użycia starego cache'a.
- `hubSourceNote` (103–112) override'owany: dopisuje "katalog Game8 z opcjonalną aktualizacją z dnia X".

Podział ról: **commitowany** JSON to `src/js/data/builds.js` (katalog bazowy z 22 grudnia), **fetchowane w runtime** to payload Workera `/builds` (nadpisanie pierwszego builda per postać). Overlay działa pomimo braku CORS z Invalidate, bo Worker zwraca `Access-Control-Allow-Origin` dla Origin `https://gumakulka.github.io`, a strona live jest na GitHub Pages.

## 3. Częstotliwość odświeżania

| Warstwa | Mechanizm | TTL / częstotliwość |
| --- | --- | --- |
| Katalog statyczny | `node scripts/update-builds.mjs` ręcznie | brak CI, brak harmonogramu |
| Worker memo `builds` | in-memory, per instancję | 1 h |
| Edge cache `builds-v2` | Cloudflare edge, max-age=3600 | 1 h |
| Last-good `builds-last-good-v1` | cache API | 30 dni retencji, odświeżany tylko udanym scrape |
| Odpowiedź stale | `stale: true`, max-age=60 | 60 s |
| Strona (localStorage) | `builds-live` z `savedAt` | 24 h |

W praktyce: strona raz na 24 h pyta Workera, Worker raz na godzinę idzie do Game8 (poza godziną między ostatnim dobrem last-good a scrape'em zwraca stale albo ostatni edge).

## 4. Weryfikacja live endpointu

Zapisać jako wyjście (PowerShell, ścieżki cytowane):

```powershell
node -e "fetch('https://genshin-proxy.klaun970.workers.dev/builds').then(async r=>{const j=await r.json(); console.log(r.status, Object.keys(j.builds).length, j.updated)})"
```

Wynik z dnia audytu: HTTP 200, ~718 ms, 9273 bajtów, `content-type: application/json; charset=utf-8`, `cache-control: public, max-age=3600`, `vary: Origin`, brak `Access-Control-Allow-Origin` bez nagłówka Origin. Klucze JSON: `updated`, `source`, `builds`; **124 buildy**, `updated: 1798563132295` (29 grudnia 2026), `source` = URL Game8 archives/530535, `stale` nieobecny (świeży payload).

Z nagłówkiem `Origin: https://gumakulka.github.io`: HTTP 200 + `access-control-allow-origin: https://gumakulka.github.io`. Bez Origin CORS nie jest wymagany dla curl/node, ale przeglądarka z innej domeny niż workers.dev wymagałaby allowlist.

Payload Workera (124 buildy, updated 29 grudnia) jest świeższy niż commitowany katalog (updatedLabel "December 22, 2026 05:28 AM", `updated: 1798073422718`) — overlay realnie nadaje.

## Stan weryfikacji

| Kwestia | Stan | Podstawa |
| --- | --- | --- |
| Route matching i handler Workera | z lektury | `worker/index.js` linie 778–781, 362–419 |
| Cache keys i TTL Workera | z lektury | linie 29–40, 75–129, 362–419 |
| Rate limit i CORS Workera | z lektury + live | `wrangler.toml` 7–13; nagłówki z fetcha z Origin |
| `hub.js` konsumpcja katalogu | z lektury | `hub.js` 55–214, grep `fetch` = 0 |
| `builds-live.js` walidacja i fetch | z lektury | linie 4, 11–21, 63–101, 114 |
| Generowanie katalogu | z lektury | `update-builds.mjs` 9–16, 386–430 |
| Brak CI regeneracji | z lektury | grep `builds|catalogue` po `.github/workflows` = 0 matchów |
| Odpowiedź live `/builds` | zweryfikowano live | fetch 200, 124 buildy, CORS z Origin |
| Zachowanie przy błędzie Workera (stale) | nie zweryfikowano | wymusiłoby zablokowanie scrape'a Game8; wniosek z `staleBuildsResponse` (86–93) i `fallbackAllowed` (289–301) |
| Wygasanie last-good po 30 dniach | nie zweryfikowano | stała `BUILDS_LAST_GOOD_TTL_MS`, bez testu czasowego |

## Wersja wdrożona a wersja w repo

Worker w Cloudflare wdrażany jest ręcznie (paste kodu do dashboarda), bez CI i bez
zgrywu z `worker/index.js` z repo. Żywy endpoint odpowiada `HTTP 200` z 124 buildami i
`updated: 1798563132295` (29 Dec 2026), ale to jedyna zewnętrzna obserwacja — nie ma
mechanizmu, który porównałby wersję wdrożoną z wersją w repo.

**Ustalenie:** spójność deploymentu Cloudflare z `worker/index.js` w repo jest
*nierozstrzygnięta zewnętrznie*. Nie ma oznaczenia wersji w odpowiedziach Workera, a
`updated` odzwierciedla świeżość scrape'u Game8, nie wersję kodu Workera.

**Propozycja (bez implementacji, do osobnej decyzji):**

1. Stała `WORKER_VERSION = "1.x.y"` w `worker/index.js`, wrzucana do każdego response'a
   jako nagłówek `X-Worker-Version`.
2. Test w `scripts/worker-regression.mjs` (lub osobny skrypt) asertujący, że
   `WORKER_VERSION` w kodzie jest obecny i ma formę semver.
3. Ewentualnie: test live (zakładając dostęp online, jak `check.mjs` dla Pages) sprawdzający, czy
   nagłówek `X-Worker-Version` z live Workera zgadza się z wartością w repo —
   wtedy drift deploy/repo wyłapie się automatycznie.

Uwaga: nagłówek custom w odpowiedzi wymaga dodania do `withSecurityHeaders` /
CORS expose list, jeśli ma być widoczny w przeglądarce (`Access-Control-Expose-Headers`).

## Komendy potwierdzające

```powershell
cd "C:\Users\Michał Gawron\Documents\Open code projekty\Genshin opencode"

# route i handler
rg -n '"/builds"|handleBuilds|BUILDS_TTL|BUILDS_LAST_GOOD' worker/index.js

# cache i fallback
rg -n 'builds-v2|builds-last-good|staleBuildsResponse|buildsFailure' worker/index.js

# CORS i rate limit
rg -n 'ALLOWED_ORIGINS|isAllowedOrigin|RATE_LIMITER|tooManyRequests' worker/index.js

# live overlay
rg -n 'HUB_LIVE_URL|hubLiveLoad|hubLiveValid|hubLiveMerge' src/js/features/builds-live.js

# katalog i generowanie
rg -n 'BUILD_CATALOGUE' src/js/features/hub.js
rg -n 'builds|catalogue' .github/workflows/*.yml

# live endpoint
node -e "fetch('https://genshin-proxy.klaun970.workers.dev/builds',{headers:{Origin:'https://gumakulka.github.io'}}).then(async r=>console.log(r.status, r.headers.get('access-control-allow-origin'), Object.keys((await r.json()).builds).length))"
```