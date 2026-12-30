# INNOWACJE.md — propozycje kart funkcji i innowacji

Zestaw 7 kart nowych funkcji dla *Genshin Build Card*, ułożonych wg stosunku wartości do
wysiłku. Każda karta opisuje problem gracza, rozwiązanie, potrzebne dane, ryzyko i koszt
(small / med / big) oraz sposób weryfikacji. Na końcu lista źródeł inspiracji.

Zakres: nowa funkcja albo wyraźne ulepszenie istniejącej. Pomiary i porównanie postaci z
innym graczem już istnieją i nie powielają ich.

Nagłówek `Źródła inspiracji` (na końcu): karta NIE musi go powielać — to referencje dla
całego dokumentu.

- `Koszt`: small = jeden plik + testy; med = nowy moduł/panel + testy; big = nowa
  infrastrukturza (API, worker, schema).
- `Dane`: `Enka/API przez worker` (dane z gabloty Enka, istniejące API) lub `czysty client`
  (dane z formularza / zapisane lokalnie, bez nowego API).
- `Źródło inspiracji`: nazwa narzędzia/konsultacji, z której wynika karta.
- `Weryfikacja`: testy i/lub scenariusz manualny w przeglądarce.
- `Ryzyko`: co może pójść nie tak i co robić.

## Spis treści

1. [Porównywarka artefaktów w porywach (co najszybciej wypalić)](#1-porównywarka-artefaktów-w-porywach)
2. [Zbierz pełny zestaw (brakujące elementy do kompletu)](#2-zbierz-pełny-zestaw)
3. [Symulator błędów z gabloty (co wypadnie)](#3-symulator-błędów-z-gabloty)
4. [Eksport i import planu ulepszeń (GOOD + kod)](#4-eksport-i-import-planu-ulepszeń)
5. [Dni żywe (rekomendowany plan farmienia 30 dni)](#5-dni-żywe)
6. [Karta postaci z live-teamem (widok gracza)](#6-karta-postaci-z-live-temem)
7. [Dziki: syndykat budżeta (budżet na 4 postaci + szacunek DPS)](#7-dziki-syndykat-budżeta)

---

## 1. Porównywarka artefaktów w porywach

- **Problem:** gracze z 100+ artefaktami nie wiedzą, które 5-6 najlepszych do wypalenia i
  jak wypada każdy z nich po wgraniu w slot. Optymalizator (artifacts-optimizer) wybiera
  top-k, ale nie porywa artefaktów po jednym i nie pokazuje kosztu/brutu.
- **Rozwiązanie:** po wyborze celu i zestawu docelowego pokazuje listę „co wypalić najpierw"
  — kandydaci z gabloty (ocena slotu, RV, jak zmieni się build po podmianie) oraz porównanie
  artefaktów head-to-head (dwa artefakty obok siebie).
- **Dane:** Enka/API przez worker (gabloty już są w store); zero nowego API.
- **Ryzyko:** za dużo wariantów (5 slotów × set rules × top-k) — UI przytłoczone;
  trzeba pokazywać tylko top 6-10 i zwijać resztę.
- **Koszt:** med (panel w features/ + czysta logika w artifacts-optimizer, testy w
  tests/upgrade-planner lub nowym pliku).
- **Źródło inspiracji:** Genshin Optimizer (ranking artefaktów), irrisoria (katalog buildów).
- **Weryfikacja:** testy jednostkowe (ranking po ocenie slotu, porównanie dwóch artefaktów) +
  scenariusz: cel 4-pc, 60 artefaktów, top 6 czytelny w UI.

---

## 2. Zbierz pełny zestaw (brakujące elementy do kompletu)

- **Problem:** gracz widzi, że coś mu brakuje do 4-pc / 2+2, ale nie wie, które artefakty
  z gabloty są „brakujące" (nie ma ich w inwentarzu) i co z nich wypalić.
- **Rozwiązanie:** licznik „brakujących" elementów do wybranego zestawu (4-pc / 2+2 / keep),
  z listą artefaktów z gabloty, które wypełniają lukę (ocena slotu +RV + koszt wypalenia).
  Click na element → podświetlenie w gablocie i propozycja „wypal ten".
- **Dane:** Enka/API przez worker (gabloty) + reguły zestawów (już w OPT_SET_RULES).
- **Ryzyko:** duplikacja z #1 (karty są blisko) — różnica: #1 porównuje i wybiera, #2 liczy luki.
  Trzymać jako jeden panel z dwoma trybami albo wyraźnie rozdzielić UI.
- **Koszt:** med (logika luki + UI, testy).
- **Źródło inspiracji:** akaddp.com (team builder + eksport), irrisoria (katalog buildów).
- **Weryfikacja:** testy (liczba brakujących dla zadanego zestawu), scenariusz: 20 artefaktów,
  cel 4-pc, lista brakujących + sugerowany element do wypalenia.

---

## 3. Symulator błędów z gabloty

- **Problem:** „co jeśli ten artefakt miał lepszy główny stat" — gracz chce zobaczyć, czy zmiana
  jednego artefaktu (albo jednego rzutu) przeskoczy próg RV / CV. Optymalizator pokazuje
  top-k, ale nie „a gdybym podmienił kwiat na inny".
- **Rozwiązanie:** symulator na artefaktach: klik na artefakt z gabloty → podmiana slotu w
  buildu na celu i przeliczenie statystyk + RV/CV + różnica vs obecny. Porównanie z
  existing-artifacts. Rozszerzenie whatif.js o tryb „artefakt" (rzut substatu już jest).
- **Dane:** Enka/API przez worker (gabloty + statystyki) + formuły whatif.
- **Ryzyko:** za dużo wariantów (każdy artefakt × każdy slot) — liczyć tylko top N kandydatów;
  uwzględnić, że podmiana zmienia też bonusy 2/4-pc.
- **Koszt:** med (rozszerzenie whatif + panel, testy).
- **Źródło inspiracji:** whatif.js (bilans CRIT), Genshin Optimizer (ranking slotów).
- **Weryfikacja:** testy (podmiana slotu przelicza RV/CV, różnica), scenariusz: 10 artefaktów,
  podmiana kwiatu, widoczna różnica RV.

---

## 4. Eksport i import planu ulepszeń (GOOD + kod)

- **Problem:** planer ulepszeń (tools.js, PLAN_KEY) zapisuje postępy lokalnie, ale gracz nie
  może tego zabrać na inne urządzenie ani wysłać znajomemu.
- **Rozwiązanie:** eksport planu do tekstu/GOOD-owego kodu (jak GOOD export z gabloty) i
  import z powrotem — kod wklejany, albo QR/skrócona forma. Budżet: eksport = tekst + kod;
  import = walidacja + scalenie z istniejącym planem.
- **Dane:** czysty client (lokalny plan z PLAN_KEY) — zero nowego API.
- **Ryzyko:** kolizje kluczy przy scalenie (ten sam cel, inny postęp) — potrzebna strategia
  (keep newer / newest-wins) + walidacja formatu (import cudzego/zaślepianego pliku).
- **Koszt:** med (eksport + import + walidacja, testy w tests/upgrade-planner).
- **Źródło inspiracji:** good-export.js (GOOD v2), akaddp.com (team share code).
- **Weryfikacja:** testy (roundtrip eksport→import zachowuje plan, scalenie keep-newer),
  scenariusz: eksport planu, wyczyszczenie PLAN_KEY, import → plan wraca.

---

## 5. Dni żywe (rekomendowany plan farmienia 30 dni)

- **Problem:** gracz wie, że brakuje mu X artefaktów / Y talentów / Z resinu, ale nie ma
  planu „co farmić w który dzień" — resin i specialty z farm.js (48h) są osobno.
- **Rozwiązanie:** panel „30 dni": na podstawie celu (build, broń, tropy) wylicza dzienny
  plan (ile resinu, które domeny, ile talent materials) i pokazuje kolumnę dni + sumę
  resinu/specialty. Wykorzystuje istniejące: farm.js (domeny/resin/specialty), tools.js
  (upgrade planner, cele), er-calc (brakujące ER).
- **Dane:** czysty client (cele z planu + config farmu) — zero nowego API; opcjonalnie
  Enka/API przez worker (docelowa gablota celu), ale nie wymagane.
- **Ryzyko:** zakładanie cen/48h specialty (modyfikowalne) — trzymać w configu i walidować;
  liczba kombinacji (postać × broń × talent) rośnie — startować od jednego celu.
- **Koszt:** med (nowy panel planu + logika dni, testy).
- **Źródło inspiracji:** farm.js (hub farm), genshin.builds.com (todo list farmingu).
- **Weryfikacja:** testy (30 dni × dzienny resin = suma, liczba dni do celu), scenariusz:
  cel build + broń, plan 30 dni czytelny, liczby się sumują.

---

## 6. Karta postaci z live-temem (widok gracza)

- **Problem:** karta buildu (docs/PLAN.md D-2) jest statyczna — gracz chce zobaczyć, jak
  wygląda karta jego postaci Z JEZ WOJSKA i artefaktami z gabloty, bez wychodzenia na inną stronę.
- **Rozwiązanie:** karta postaci z live-tem: portret + zestaw 4-pc + broń + talenty + ER/
  CV z gabloty, w trybie „moja postać" (z inwentarza) — jedna karta na cel, można ją
  zapisać/faworytować i porównać z inną postacią w zespole.
- **Dane:** Enka/API przez worker (główna postać + 3 towarzysze) + store (faworyty).
- **Ryzyko:** nawiązywanie do 4 postaci + artefaktów = dużo fetchy; caching (jak map-dock
  cache) i limit (np. 4 towarzyszy). Duplikacja z compare (UID compare) — różnica: compare
  = tabela statów dwóch graczy, karta = pełna karta z live-tem.
- **Koszt:** big (nowa karta + składanie live-tem + cache, testy).
- **Źródło inspiracji:** docs/PLAN.md (F-1 karta buildu), irrisoria (katalog buildów).
- **Weryfikacja:** testy (składanie karty z 4 postaci + artefaktów, limit towarzyszy),
  scenariusz: cel + 3 towarzyszy, karta renderuje się z gabloty.

---

## 7. Dziki: syndykat budżeta (budżet na 4 postaci + szacunek DPS)

- **Problem:** gracz planuje pull/4-postaci i chce wiedzieć, czy jego 4 postacie dadzą radę
  w abisomie/lobby — bez liczenia ręcznie co 10% DMG.
- **Rozwiązanie:** „syndykat budżeta" — budżet 4 postaci: każdy wkład (artefakty z gabloty,
  broń, talenty) + szacunek DPS (formuła whatif: ATK/HP/DEF + multiplikatory + reakcje).
  Panel pokazuje sumaryczny „budżet" i to, na której postaci marginalny zysk DPS jest
  największy. Dzikie, bo łączy farm + optimizer + whatif + team w jeden „budżet" zamiast
  4 osobnych kalkulatorów.
- **Dane:** Enka/API przez worker (główna postać + 3 towarzysze, broń, talenty) + formuły
  whatif/dps (już w code).
- **Ryzyko:** formuła DPS to najwięcej zastrzyków (elementy, reakcje, pasywa) — zacząć od
  szacunku „atk/hp/def × multi" i oznaczyć jako przybliżenie; 4 postacie × artefakty = dużo
  fetchy (cache jak #6). Ryzyko duplikacji z compare (UID) — różnica: compare = dwa UID,
  syndykat = 4 postacie + budżet inwestycji.
- **Koszt:** big (nowy panel + formuła + cache + testy).
- **Źródło inspiracji:** akaddp.com (team builder + share), Genshin Optimizer (team damage),
  stellar-optimizer (team optimize), whatif.js.
- **Weryfikacja:** testy (formuła DPS na znanych wartościach, sumowanie 4 postaci, marginalny
  zysk), scenariusz: 4 postacie z gabloty, panel pokazuje sumę i top-1 marginalny.

---

## Źródła inspiracji

| Karta | Źródło |
|---|---|
| 1. Porównywarka artefaktów | Genshin Optimizer (ranking), irrisoria (katalog) |
| 2. Zbierz pełny zestaw | akaddp.com (team builder), irrisoria (katalog) |
| 3. Symulator błędów z gabloty | whatif.js (bilans CRIT), Genshin Optimizer |
| 4. Eksport/import planu | good-export.js (GOOD v2), akaddp.com (share code) |
| 5. Dni żywe | farm.js (hub farm), genshin.builds.com (todo farming) |
| 6. Karta z live-tem | docs/PLAN.md (F-1 karta buildu), irrisoria |
| 7. Syndykat budżeta | akaddp.com, Genshin Optimizer, stellar-optimizer, whatif.js |

Pierwsze 4 to karty o wartości „co wypalić / co brakuje / co_if" (bliskie istniejącym
feature'om, ale ich nie duplikują). 5 to plan farmienia (łączy farm + tools). 6 i 7 to
nowe widoki (karta live + team budżet) — 7 jest dzika.

Karty #1, #2 i #3 celowo nie wymagają nowego API (Enka/API przez worker + formuły już w
code); #4 i #5 to czysty client (zero API); #6 i #7 potrzebują Enka/API przez worker
(dane 4 postaci), ale bez zewnętrznego API.