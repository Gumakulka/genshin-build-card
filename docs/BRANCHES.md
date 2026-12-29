# Gałęzie repozytorium

Tabela wszystkich gałęzi (lokalnych i na `origin`) ze stanem na 29 grudnia 2026.
Gałęzie na `origin` istniały jeszcze jako działające PR-y i zostały scążone do `main`,
dlatego `git merge-base --is-ancestor` nie jest tu wystarczającym testem "czy scalona" —
testujemy przód gałęzi (`git merge-base --is-ancestor origin/<gałąź> main` = 0 oznacza,
że tip w całości leży w historii `main`).

Statusy:

- `aktywna` — bieżaca praca,
- `scalona` — tip w całości w historii `main` (scążony PR lub fast-forward),
- `archiwalna/do decyzji` — zachowana bez użycia, decyzja o usunięciu odłożona (usunięcie
  gałęzi jest osobno zablokowane zasadami trybu autonomicznego).

| Gałąź | Tip | Data tipa | Scalona do main | Status |
|---|---|---|---|---|
| `main` | `4b8366f` | 2026-12-24 | — (główna) | aktywna |
| `eng/testy-talenty` | `5a67223` | 2026-12-29 | nie (5 commitów ponad `main`) | aktywna |
| `origin/backup-przed-agentem-2026-12-16` | `5287d09` | 2026-10-22 | tak (tip = starszy commit `main`) | do decyzji właściciela |
| `origin/cursor/build-catalogue-planner-a825` | `5a5aa2c` | 2026-12-24 | nie | do decyzji właściciela |
| `origin/cursor/core-parser-store-profile-dbed` | `781686e` | 2026-12-24 | nie | do decyzji właściciela |
| `origin/cursor/electron-desktop-phase1-500f` | `ce8d86e` | 2026-12-24 | nie | do decyzji właściciela |
| `origin/cursor/farming-tools-hub-7544` | `b6728ae` | 2026-12-24 | nie | do decyzji właściciela |
| `origin/cursor/farming-wave2-polish-0677` | `84c1a99` | 2026-12-24 | nie | do decyzji właściciela |
| `origin/cursor/fix-b4-detail-refresh-1c76` | `4415559` | 2026-12-24 | nie | do decyzji właściciela |
| `origin/cursor/good-export-whatif-00c3` | `d79f581` | 2026-12-24 | nie | do decyzji właściciela |
| `origin/cursor/resilient-builds-cache-ui-f150` | `2130a78` | 2026-12-24 | nie | do decyzji właściciela |

## Notatki forensics

- Wszystkie gałęzie `cursor/*` mają tipy z tego samego dnia (2026-12-24) co tip `main`
  (`#16`), a każdy tip ma 1–3 commity ponad wspólnego przodka z `main`. Te treści trafiły
  do `main` przez squash/rebase merge'ów PR-ów `#3`–`#12` (np. `#5` = `f0ea40a` zawiera treść
  gałęi `build-catalogue-planner`), dlatego same commity nie są przodkami `main`, mimo że
  funkcjonalnie są scalone.
- Weryfikacja "funkcjonalnie w main" dla `cursor/build-catalogue-planner-a825`:
  `git log --oneline origin/main..f0ea40a` nie wypisuje już nic z treści gałęzi, a PR `#5`
  (`f0ea40a`) jest przodkiem `main`.
- `origin/backup-przed-agentem-2026-12-16` (`5287d09`) to tip sprzed wprowadzenia agenta; jest przodkiem
  `main` (starszy commit `#10`), pełna historia jest zachowana. Tag `v1.0.0` wskazuje na
  `main` i nie był dotąd ruszany.
- Zgodnie z zasadami trybu autonomicznego gałęzie i tagi NIE są usuwane; kolumna "do decyzji
  właściciela" oznacza, że ewentualne usunięcie wymaga osobnej decyzji (patrz
  `docs/agents/DO-ZATWIERDZENIA.md`).

## Komendy weryfikujące

```powershell
git branch -vv --no-color
git branch -r -v --no-color
git tag -l
git merge-base --is-ancestor origin/<gałąź> main; $LASTEXITCODE
git log --oneline origin/main..origin/<gałąź>
git log -1 --format="%h %cs %s" origin/<gałąź>
```