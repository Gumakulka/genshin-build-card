# Audyt dostępności (A-1)

Audit dostępności aplikacji Genshin Build Card: ARIA i role, zarządzanie fokusem,
kontrasty WCAG, formularze, nawigacja klawiaturowa, tekst alternatywny,
`prefers-reduced-motion` oraz i11y. Dokument opisowy — nie zmienia kodu;
naprawy wyłącznie w formie rekomendacji i planu P0–P3.

Stan audytu: branch `eng/testy-talenty`, HEAD `7a90ae4`.

## Metoda

- Skan CSS pod kątem zmiennych fokusu (`--focus-ring`, `--glow`), reguł
  `:focus-visible`, bloków `prefers-reduced-motion` i palet kolorów
  (`base.css` — dark i light).
- Licznik kontrastów (skrypt `contrast-a11y.mjs`, wzór WCAG 2.x relative
  luminance) na parach tekst i tło z palet `base.css`, oraz na akcentach
  non-text (border, focus ring, glow).
- Grep ARIA w `index.html` (5 atrybutów statycznych) i w `src/js` (ok. 64
  trafień — semantyka tworzona w JS), z odczytem miejsca tworzonych fragmentów
  (`hub.js`, `farm.js`, `desktop.js`, `menu.js`, `detail-tabs.js`).
- Weryfikacja łańcucha fokusu: `system.css:16` (`--focus-ring: var(--accent)`),
  `system.css:159` (`outline: 2px solid var(--focus-ring)`), `desktop.css:13-17`
  (`outline: none` na `.desktop-launch:focus-visible`), `effects.css:114-122`.
- Odczyt formularza UID: `index.html:57-59`, `app.js:265-270`, `compare.js`
  (budowa sekcji porównania), `texts.js` (`uidTitle`, `uidLength`).

## Wyniki pomiarów kontrastu

Tekst (pass WCAG AA 4.5:1):

| Para | Dark | Light |
| --- | --- | --- |
| muted na bg | 7.07 | 5.66 |
| muted na card | 6.48 | 5.16 |
| muted na card-2 | 6.01 | 4.77 |
| fg na bg | 17.58 | 18.85 |
| fg na card | 16.11 | 17.17 |
| accent na bg / na card | 12.10 / 11.09 | 5.85 (accent-text) / 5.52 (el-fire-text) |

Non-text (próg 3:1 wg WCAG 1.4.11):

| Para | Dark | Light | Ocena |
| --- | --- | --- | --- |
| accent (focus ring, border inputa) na bg / card | 12.10 / 11.09 | 2.17 / 1.97 | light poniżej 3:1 |
| border na bg | 1.39 | 1.36 | dekoracyjny (karty) |
| glow ring (0 0 0 3px `--glow`) na bg / card | 1.24–1.28 | ok. 1.2 | poniżej 3:1 |

Wniosek: cały tekst przechodzi AA w obu motywach. Problem non-text to akcent
na jasnym tle (focus ring 1.97–2.17:1) oraz glow ring (ok. 1.2:1).

## Findingi

### A11-1 — Focus ring w motywie jasnym ma 2.17:1 (serious)

Plik: `src/css/system.css:16` i `:159`, paleta `src/css/base.css:29` i `:39`.

Opis: `--focus-ring: var(--accent)` — na jasnym motywie `--accent` to `#d9a93f`,
czyli 2.17:1 na `--bg` i 1.97:1 na `--card`, poniżej progu 3:1 dla
indywidualzacji stanów (WCAG 1.4.11) i granicznego 2.4.7. Reguła
`outline: 2px solid var(--focus-ring)` (system.css:159) obejmuje ok. 30
selektorów (`:focus-visible`). W dark mode ten sam pierścień ma 11.09–12.10:1,
więc problem dotyczy wyłącznie trybu jasnego.

Rekomendacja: osobna zmienna `--focus-ring` per motyw (jasny: ciemny odcień
akcentu lub fg), np. `--focus-ring: #8a6a14` w light i `var(--accent)` w dark,
albo `outline: 2px solid var(--fg)` z `outline-offset` i podwójnym pierścieniem.

### A11-2 — Glow ring focus inputów ma 1.2:1 (serious)

Plik: `src/css/system.css:167-182`, paleta `src/css/base.css:30` i `:40`.

Opis: inputy/selecty/textarea w `:focus-visible` dostają `border-color:
var(--accent)` plus `box-shadow: 0 0 0 3px var(--glow)`. Glow to
rgba(232,200,114,0.12) w dark i rgba(0.14) w light — zmieszany z tłem daje
1.24–1.28:1 (dark) i ok. 1.2:1 (light), czyli poniżej 3:1. W light bordery
inputów (akcent 2.17:1) również wypadają poniżej progu.

Rekomendacja: ring jako osobna warstwa z wyższym kontrastem (np. `box-shadow: 0
0 0 3px color-mix(in srgb, var(--accent) 55%, var(--bg))` lub pierścień `--fg`),
a `--glow` zostawić do dekoracji (card hover), nie do focus.

### A11-3 — `.desktop-launch` suppressuje outline, ale ring jest słaby (serious)

Plik: `src/css/desktop.css:13-17`, `src/js/features/desktop.js:262-277`.

Opis: `.desktop-launch:hover, .desktop-launch:focus-visible { border-color:
var(--accent); outline: none; }` zeruje outline, a jedynym wskaźnikiem zostaje
border w akcent (light 1.97–2.17:1). Ponieważ `desktop.css` (index.html:30)
jest ładowany przed `system.css` (index.html:31), reguła z system.css:156 i
:159 (`outline: 2px solid var(--focus-ring)`) wygrywa kaskadę i ring faktycznie
się pojawia — suppression w desktop.css jest martwym kodem. Efekt końcowy w
light to pierścień akcentu 2.17:1, czyli ten sam problem co A11-1, tylko
nieświadomy (ktoś liczy, że ring zniknął).

Rekomendacja: usunąć `outline: none` z desktop.css:16 (albo zostawić tylko
`:hover`), żeby kaskada była jednoznaczna; ring poprawić globalnie wg A11-1.

### A11-4 — Dialog pulpitu: brak trapa fokusu i brak przywrócenia (serious)

Plik: `src/js/features/desktop.js:262-301` (`setPanelOpen` :239-242).

Opis: panel ma `role=dialog` i `aria-label`, przycisk `aria-haspopup=dialog` +
`aria-expanded` (aktualizowane w `setPanelOpen`), Escape zamyka (:286) i
outside-click zamyka (:283). Brak przeniesienia fokusu na panel przy otwarciu
oraz trapu Tab — fokus zostaje na przycisku, więc AT nie ogłasza dialogu, a
Tab przechodzi po elementach pod panelem. Brak też `aria-modal`.

Rekomendacja: przy `setPanelOpen(true)` wykonać `panel.focus()` (tabindex=-1)
albo przenieść fokus na pierwszy element wewnątrz; przy zamknięciu wrócić do
`ui.button`; dodać `aria-modal="true"` i pętlę Tab wewnątrz panela (wzorzec:
hub.js ma `hub.close.focus()` przy otwarciu).

### A11-5 — Dialog farm: brak fokusu przy otwarciu i zamknięciu (serious)

Plik: `src/js/features/farm.js:2423-2437`.

Opis: `farm.dialog` ma `role=dialog`, `aria-modal=true`, `aria-labelledby`,
Escape zamyka (:2435) i outside-click (:2432). Brak `focus()` przy otwarciu i
brak zapisu/przywrócenia fokusu otwierającego elementu; trap Tab nie ma
obsługi. Focus wylądowaliby gdziekolwiek w DOM po `document.body`.

Rekomendacja: w `farmOpen` zapisać `document.activeElement`, ustawić fokus na
dialogu lub pierwszym kontrolu w nim, w `farmClose` wrócić do zapisanego
elementu; dodać trap Tab (wzorzec farm.js:2361+ dla tablist jest już dobry).

### A11-6 — Panel pulpitu bez `aria-modal` i bez fokusu (moderate)

Plik: `src/js/features/desktop.js:272-301`.

Opis: panel desktop jest jedynym z trzech dialogów bez `aria-modal` (hub i farm
mają). `aria-expanded` na przycisku jest poprawnie aktualizowane (:242), ale
sam panel nie jest semanticzno-otworowany dla AT — po otwarciu focus i mowa
AT zostają na przycisku.

Rekomendacja: `ui.panel.setAttribute('aria-modal', 'true')` przy tworzeniu
plus focus przy otwarciu (łącznie z A11-4).

### A11-7 — Zakładki huba bez roving tabindex i aria-controls (moderate)

Plik: `src/js/features/hub.js:392-405` (`buildTabs`).

Opis: `buildTabs` tworzy `role=tablist`, `role=tab` i `aria-selected`, ale nie
nadaje `aria-controls`/`id` panelom, nie obsługuje strzałek (Home/End, lewo/
prawo) i nie zarządza tabindex roving. Referencyjnie poprawny wzorzec jest w
tym samym repo: `farm.js:2361+` (pełna implementacja strzałek + aria-controls)
oraz `ui/detail-tabs.js:74-102`.

Rekomendacja: przenieść implementację tablist z farm.js/do detail-tabs.js do
wspólnego helpera albo skopiować wzorzec do `buildTabs` (roving tabindex,
strzałki, aria-controls na `role=tabpanel`).

### A11-8 — Input UID bez formalnego labela (moderate)

Plik: `index.html:57-59`, `src/js/data/texts.js` (`uidTitle`).

Opis: `#uid-input` nie ma `<label>` ani `aria-label` — etykiety funkcjonalne
są `data-i18n-placeholder="placeholder"` i `data-i18n-title="uidTitle"`, czyli
placeholder + tooltip. Nazwa dostępna inputa to placeholder (znika przy wpisie)
oraz title (ograniczona obsługa AT). Komunikaty błędu (`app.js:265-270` →
`#result` z `aria-live=polite`) są ogłaszane, ale samo pole pozostaje bez nazwy.

Rekomendacja: dodać `<label for="uid-input" class="visually-hidden">` (tekst z
`uidTitle`/nowego klucza) albo `aria-label` na inpucie; placeholder zostawić
jako podpowiedź wizualną.

### A11-9 — Input UID w porównywaniu: bez nazwy i bez announce błędów (moderate)

Plik: `src/js/ui/compare.js:104-124` (`buildCompareSection`), `:86`, `:100`.

Opis: drugi input UID (sekcja porównania) tworzony w JS ma tylko placeholder —
bez `id`/`name`/labela, więc jest jeszcze słabszy niż `#uid-input`. Błędy
(:86 `uidLength`, :100) lądują w `compareBox`, który nie ma `aria-live`, więc
AT nie ogłasza komunikatu błędu.

Rekomendacja: `aria-label` na inpucie + `aria-live="polite"` na kontenerze
komunikatów (albo osobny `<output>`), spójnie z `#result` w main.

### A11-10 — Komunikat błędu UID jako pełny summary w `#result` (minor)

Plik: `index.html:65` (`#result` `aria-live="polite"`), `src/js/app.js:265-270`.

Opis: `#result` ogłasza całą treść po wyszukiwaniu (summary wyników), a przy
błędzie długości UID — komunikat błędu. `aria-live` na kontenerze, który
wymienia całą zawartość, oznacza podwójne ogłoszenie komunikatów. To jednak
jedyny mechanizm announce dla błędów UID — do czasu dodania `role=alert`/
`aria-live` na wyselekcjonowanym bloku błędu jest uzasadniony.

Rekomendacja: wydzielić `#result-msg` (`role=status`, krótkie komunikaty)
oddzielony od `#result-summary` (liczba wyników), albo zostawić i zhierarchizować
nagłówki sekcji.

### A11-11 — FX liczbowe animowane przez rAF bez gate'a reduced-motion (minor)

Plik: `src/js/features/fx.js:37` i `:40`, `:56`, `:82`.

Opis: `requestAnimationFrame` kręci wartości liczbowe i setTimeout(800) chowa
spoty/boxy. CSS-owa warstwa ma bloki reduce (`effects.css:272`,
`loading.css:26`, `system.css:524`), ale warstwa JS nie sprawdza
`matchMedia('(prefers-reduced-motion: reduce)')` — dla użytkownika z
ograniczoną animacją fx nadal animuje liczby.

Rekomendacja: w `fx.js` na wejściu sprawdzić media query i przy reduce ustawiać
wartości finalne natychmiast (pominąć animację rAF).

### A11-12 — Granice dekoracyjne 1.36–1.39:1 bez znaczenia 3:1 (minor, nota)

Plik: paleta `src/css/base.css` (`--border`).

Opis: bordery kart/docków mają 1.39:1 (dark) i 1.36:1 (light) na `--bg`.
1.4.11 dotyczy granic tylko gdy border jest potrzebny do identyfikacji
elementu; karty i docki mają własny kontrast tła/cienia, więc border jest
dekoracyjny. Zapisane jako nota graniczna, nie osobny naprawczy finding.

Rekomendacja: brak akcji P0–P3; jeśli border ma identyfikować pola inputów,
podbić go do 3:1 (spójne z A11-1/A11-2).

## Co przeszło audyt (pozytywy)

- Tekst AA we wszystkich parach (dark i light) — patrz tabela pomiarów.
- `#result` z `aria-live=polite` — komunikaty błędów UID ogłaszane.
- `menu.js` — `role=menu` + `role=menuitem`, `aria-haspopup`, `aria-expanded`,
  `aria-controls`, Escape zamyka i przywraca fokus (`menu.button.focus()` :240).
- `farm.js:2361+` i `ui/detail-tabs.js:74-102` — referencyjne tablisty
  (aria-controls, roving, strzałki).
- `desktop.js` — `aria-haspopup=dialog` + aktualizowane `aria-expanded`
  (:242), Escape i outside-click zamykają panel.
- `lang` dynamiczny: `document.documentElement.lang = state.lang` (`core.js:235`)
  + `lang="pl"` startowe w `index.html:2`.
- `prefers-reduced-motion` w CSS: bloki reduce w `effects.css:272`,
  `loading.css:26`, `system.css:524` oraz scoped w `base.css:245`,
  `theme.css:252`, `hub.css:330`, `icons.css:62`, `polish.css:271`,
  `farm.css:535`.
- Atrybuty dekoracyjne: `aside aria-hidden` (index.html:34-35), `elements
  aria-hidden` (:51), `#hero-icons` wypełniany w `core.js:6`.

## Tabela findingów

| ID | Serious | Plik | Krótko |
| --- | --- | --- | --- |
| A11-1 | serious | system.css:16,159; base.css:29,39 | focus ring light 2.17:1 |
| A11-2 | serious | system.css:167-182; base.css:30,40 | glow ring focus 1.2:1 |
| A11-3 | serious | desktop.css:13-17; desktop.js:262-277 | outline suppress + słaby ring light |
| A11-4 | serious | desktop.js:262-301,239-242 | panel pulpitu bez trapa i restore fokusu |
| A11-5 | serious | farm.js:2423-2437 | dialog farm bez fokusu open/close |
| A11-6 | moderate | desktop.js:272-301 | panel pulpitu bez aria-modal |
| A11-7 | moderate | hub.js:392-405 | tablist huba bez roving/aria-controls |
| A11-8 | moderate | index.html:57-59; texts.js | input UID bez labela |
| A11-9 | moderate | compare.js:104-124,86,100 | input porównania bez nazwy i announce |
| A11-10 | minor | index.html:65; app.js:265-270 | verbose aria-live `#result` |
| A11-11 | minor | fx.js:37,40,56,82 | rAF bez reduced-motion gate |
| A11-12 | minor | base.css (`--border`) | dekoracyjne bordery 1.36–1.39:1 |

## Plan napraw

### P0 — focus i dialogi (blokuje dostępność klawiaturową)

1. A11-1/A11-2: `--focus-ring` per motyw i ring o kontraście >= 3:1
   (system.css:16,159,167-182).
2. A11-3: usunąć `outline: none` z desktop.css:16 po potwierdzeniu kaskady
   (desktop.css przed system.css w index.html:30-31).
3. A11-4/A11-6: desktop.js — `aria-modal`, `panel.focus()` przy open, restore do
   `ui.button` przy close, trap Tab.
4. A11-5: farm.js — focus open/close + trap Tab.

### P1 — nazwy i semantyka formularzy

1. A11-8: label/aria-label dla `#uid-input`.
2. A11-9: aria-label inputa w compare.js + `aria-live` na kontenerze błędów.

### P2 — wzorce interaktywne

1. A11-7: roving tabindex + aria-controls + strzałki w `buildTabs` (hub.js),
   wzorzec z farm.js/detail-tabs.js.
2. A11-10: rozdzielenie `#result` na msg/status i summary.

### P3 — dopracowanie

1. A11-11: gate `prefers-reduced-motion` w fx.js (matchMedia + wartości
   finalne).
2. A11-12: decyzja o borderze identyfikującym (inputy/docki) vs czysto
   dekoracyjnym — ewentualne dobicie do 3:1.