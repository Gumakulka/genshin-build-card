# Pomysł: CI regeneracja katalogu buildów zamiast ręcznych commitów

Zapis pomysłu (bez implementacji, do osobnej decyzji). Stan faktyczny: `scripts/update-builds.mjs`
generuje `src/js/data/builds.js` z zacyklowanych archiwów Game8 i jest odpalany ręcznie
(brak wpisu w `scripts` package.json, brak workflow w `.github/workflows`, grep `builds|catalogue`
po workflows = 0 matchów). Katalog w repo ma datę 22 Dec 2026, live Worker z 29 Dec 2026 —
dryf już widać.

## Propozycja

Scheduled GitHub Actions workflow (np. tydzieńowo, `workflow_dispatch` jako override), który:

1. Uruchamia `node scripts/update-builds.mjs`.
2. Jeśli `src/js/data/builds.js` zmienił się, otwiera PR z diffem zamiast commitować wprost na branch.

## Ryzyka i zabezpieczenia do oceny

- **Terms Game8** — scrapowanie raz na tydzień z CI runnera GitHuba to inny profil ruchu niż
  ręczna regeneracja lokalnie; perluje z limitem 6 MB i UA, ewentualnie jitter harmonogramu.
- **Jakość danych** — parser może przełapać zmianę markupu Game8 i wyplesnąć śmieci lub
  niepełny katalog; diff w PR to pierwsza linia obrony, ale wymaga czytającego rewertora.
- **Ciche wprowadzanie złych danych** — bez PR review commit na branchu wbiłby złe buildy
  w UI z trombonem (UI nie waliduje katalogu poza `hubLiveValid` dla overlaya live, nie dla
  wbudowanego katalogu).
- **Wymagane safeguardsy przed implementacją**:
  - walidator post-generacji (`scripts/builds-catalogue.mjs` jako check fixture) uruchamiany
    w tym samym jobcie po generowaniu, fail = fail workflow zamiast PR-a ze śmieciami;
  - próg różnicy (np. limit zmiany liczby buildów na raz) jako alert, nie twarda blokada;
  - `workflow_dispatch` z inputem "wymuś regardless";
  - pinowanie action do SHA i minimalne uprawnienia (`contents: write`, `pull-requests: write`);
  - decision: bot jako author PR-a vs PAT/`secrets.GITHUB_TOKEN` z ograniczeniem kolicy.

## Komendy potwierdzające

```powershell
cd "C:\Users\Michał Gawron\Documents\Open code projekty\Genshin opencode"
rg -n 'builds|catalogue' .github/workflows/*.yml
rg -n 'update-builds' scripts/*.mjs .github/workflows/*.yml
```