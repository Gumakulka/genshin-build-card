# Atywka Exa — konkurencja i UX build calculatorów

Zapytania przez API Exa (`api.exa.ai/search`, type `auto`, 8 wyników na
zapytanie, `contents.text` maxWords 1000). Surowy digest: 4 zapytania × 8
wyników. Cel: Findings dla `genshin-build-card` — co robią konkurenty i co
mówi literatura UX o build calculatorach.

## 1. Zapytania

1. `Genshin Impact build calculator website tool` — konkurencja Genshin.
2. `Genshin Impact build calculator website tool` (druga runda, shufflowa) —
   dodatkowe wyniki tej samej niszy.
3. `best practices character build calculator UX game tool` — UX/literatura.
4. `game build calculator shareable URL stats planner` — shareable state i
   planowanie (wyniki nakładały się z 3., sygnatura: Point Buy, soft caps).

## 2. Konkurenci Genshin (zapytania 1–2)

| Narzędzie | URL | Co robi | Wzmianka dla nas |
|---|---|---|---|
| Genshin Optimizer | frzyc.github.io/genshin-optimizer | Pełen symulator: inwentarz artifactów/bronii/postaci, optymalizacja buildi po zespołach | Ciężki grand; my celowo jesteśmy lekki — nie doganiać, tylko保留 prostoty |
| Genshin Damage | damage.paimon.app | Kalkulator dmg + zarządzanie buildami/artifactami; buffy party/broni/4pc; graficzne porównanie outputów | Wzorzec: porównanie buildi obok siebie + buffy jako jawne inputy |
| Genshin Build Planner (qxuken/gbp) | genshinbuild.app | Jedna karta na postać: level, konsele, talenty, broń, sety, zespoły, **co zostało dofar­mi­ować**; SQLite, self-host docker | Najbliższy strukturalnie rywal: karta + lista farm; u nas karta statyczna bez inwentarza |
| Teyvat.me | teyvat.me | Tracker konta: snapshoty w czasie (postacie, arte, primogemy), planner "co far­mi­ować dalej"; applau­ncapture Windows/Android | Wzorzec snapshotów czasowych — my mamy jeden stan builda, nie historię konta |
| Mobalytics planner | mobalytics.gg/genshin-impact/planner | Edytor buildi z notatkami, BiS/F2P slotami, talentami, passywami | Wzorzec content-write'a w karcie (1000 znaków na sekcję) |
| gacha-build-planner (afrasso) | github.com/afrasso/... | Planer Genshin + HSR: inwentarz, scoring kawałków pod cel, import/export, opcjonalny sync w chmurze | Wzorzec: scoring "jak dobrze to pasuje na cel" zamiast czystego kalkulatora |
| PSouza-10/Genshin-Build | github.com/PSouza-10 | Stary (2020) planner artifactów, real-time staty, save/share | Potwierdza, że nisza ma się ok. 6 lat i nie ma konsolidacji — our niche still open |
| Genshin Impact Database | genshindb.com | Baza + narzędzia: Party/Ascension/Artifact Roll/planner | Wzorzec asortymentu narzędzi hub-style (nasz hub tools.js jest zbliżony) |

Wniosek z niszy: dominują (a) ciężkie symulatory z inwentarzem, (b) trackery
konta, (c) plannery kart per postać. Niewielkie, staticzne, shareable karty
builda z liczonymi statami i talentami to rzadki format — nasze occupied
position to "lekki build-card z talentami i nickami", nie symulator.

## 3. UX / literatura (zapytania 3–4)

1. **"Calculator page is a trust problem before it is a math problem"** (DEV,
   Andy Stanly, 2026-10) — najważniejszy find: użytkownik nie ufa liczbie,
   której nie potrafi sprawdzić. Wzorzec: **breakdown** — damage base,
   multipliers, wartości pośrednie w kolejce formuły. Jedna liczba bez
   wyjaśnienia ginie po pierwszym sporze z własnym testem gracza.
   → Dla nas: karta builda powinna pokazywać skąd liczba (staty bazowe →
   multi → sub), nie tylko wynik.
2. **Character Creation, Position Is Everything** (2026-05) — builder to trzy
   rzeczy: rules engine, UI flow, data model przetrwający update'y. Nasza
   karta: engine w `calc.js`, ale walidacja/normalizacja live (nick cap,
   URL) jest dziś rozproszona — S-1/S-2 częściowo już to upięły.
3. **Roll20 Character Builder redesign** (2023) — builder bez onboardingu
   gubi nowych; wzorzec: progressywne kroki, domyślne wartości, hinty.
   Nasza karta jest single-screen — kandydat na "co dalej" hint przy pustym
   polu.
4. **Progression Planner, Hexsheet** (2026-04) — planning bez commit: gracz
   planuje future builda bez zobowiązań. → Tryb "plan" (co jeśli dam 6
   konsele?) jako czytnik scenariuszy, nie edytor stanu.
5. **Modeling a Game Build Planner** (DEV, 2026-12) — soft caps i shareable
   state: wartości przeterminujące się powyżej progów; stan builda jako
   współdzielony URL. → Nasze URL-sharing już jest; kandydat: oznaczenie
   soft-cap w paskach statów.
6. **Point Buy Calculator design, Bongthom** (2026-09) — edge-case'y reguł,
   modyfikatory, UI clarity. Dla nas analogia: talenty 6↔7 (reguła ksiąg,
   segment [0,0,4]) — udowadnia że walidacja reguł gry to osobny front testów
   (mamy: talent totals T-1).
7. TechYorker build-calculator — SEO-ish, brak wartości; odnotowany i
   odrzucony (uczciwy negative sample dla sygnalizacji Exa).

## 4. Akcyjne findingsy (kandydaty feature/UX)

| # | Findings | Źródło | Koszt |
|---|---|---|---|
| X1 | Breakdown liczby: pokaż skąd stat (base → multi → sub) | DEV trust problem | Średni |
| X2 | Porównanie dwóch buildi obok siebie | paimon.app | Średni |
| X3 | "Co far­mi­ować dalej" na karcie (lista brakujących材料) | genshinbuild.app, Teyvat.me | Średni |
| X4 | Scenariusze planu ("co jeśli konse 6?") bez commit | Hexsheet | Niski |
| X5 | Oznaczenie soft-cap w paskach statów | DEV modeling | Niski |
| X6 | Scoring "jak dobrze build pasuje na cel" (预设 goal) | gacha-build-planner | Średni |
| X7 | Hub narzędzi jako asortyment (party/ascension/roll) | genshindb.com | Już mamy (tools.js) |

Rekomendacja priorytetu: X1 (wiarygodność liczby = rdzeń zaufania kalkulatora,
najtaniejszy absolutny win), potem X3 (różnicownik vs statyczne karty), reszta
wg uznania.

## 5. Źródła (ponzei 8 na zapytanie, wybrane cytowane)

- frzyc.github.io/genshin-optimizer
- damage.paimon.app/en/
- genshinbuild.app (github.com/qxuken/gbp)
- teyvat.me
- mobalytics.gg/genshin-impact/planner/characters
- github.com/afrasso/gacha-build-planner
- github.com/PSouza-10/Genshin-Build
- genshindb.com
- dev.to/andystanly — "A calculator page is a trust problem…" (2026-10)
- positioniseverything.net — Character Creation (2026-05)
- blog.roll20.net — Redesigning the Roll20 Character Builder (2023)
- hexsheet.com — Progression Planner (2026-04)
- dev.to/mujahidwork — Modeling a Game Build Planner (2026-12)
- blog.bongthom.com — Point Buy Calculator (2026-09)
- techyorker.com/build-calculator (negative sample)