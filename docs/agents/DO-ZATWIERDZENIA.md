# DO-ZATWIERDZENIA.md

Akcje zablokowane regułą: agent nie publikuje na zewnątrz ani nie pushuje/amend-uje
pushowanych commitów bez wyraźnej zgody. Tu lądują rzeczy przygotowane agentem,
a uruchamia je człowiek.

## Zasada
- Agent: przygotuje akcję, wpis na tę listę, commit + push gałęzi `eng/*` OK.
- Człowiek: wykonuje akcję albo ją odrzuca (wpis -> sekcja Odrzucone).

## Oczekujące

### W1. Pull request `eng/testy-talenty` -> `main`
- Gałąź ~17 commitów przed `main` (stan na 2026-12-30, `0c13ae9`).
- URL: https://github.com/Gumakulka/genshin-build-card/pull/new/eng/testy-talenty
- Warunki: `node scripts/check.mjs` exit 0 na HEAD gałęzi (zweryfikowane przy ostatnim puszhu).

### W2. Deploy Workera (`genshin-proxy`)
- Trasa `/builds` + rate limiting są gotowe w `worker/index.js`, ale deploy jest ręczny
  (paste w dashboard Workera). `ALLOWED_ORIGINS = ["https://gumakulka.github.io"]`
  + `LOCAL_ORIGIN` dla dev.
- Akcja: wkleić `worker/index.js` w dashboard Workera, zweryfikować `/builds` na live.

### W3. Regeneracja katalogu buildów w CI (idea-only)
- Notatka: `docs/agents/pomysly-ci-katalog-buildow.md`.
- Wymaga GitHub Actions (workflow + secrets `CLOUDFLARE_*`) -> publikacja na zewnątrz.
- Akcja: dodać workflow, gdy decyzja "tak".

## Odrzucone
- (pusto)