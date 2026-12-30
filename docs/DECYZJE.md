# Decyzje

## Limit długości nicku gracza (`PLAYER_NICK_MAX`)

Problem: długość nicku była ograniczana w trzech miejscach, każdy z innym limitem:

- `src/js/core.js` — `PLAYER_NICK_MAX = 60`, używane przez `sanitizePlayer`
  (przycinanie nicku przy odczycie danych z `localStorage`/plist),
- `src/js/services/player.js` — `hasPlayerInfo` odrzucało odpowiedź API z nickiem
  dłuższym niż `200` znaków (zahardkodowane, prawdopodobnie zgadywanka
  limitu Enka Network),
- `src/js/ui/lists.js` — `rememberPlayer` nie miał własnego limitu; opierał się
  na tym, że wywołujący (`app.js`) przekazuje nick już sanityzowany
  (`data.playerInfo.nickname` albo `String(uid)`).

Decyzja: jedno miejsce definicji — `PLAYER_NICK_MAX = 60` w `src/js/core.js`.
Pliki ładowane w `index.html` (`constants.js` → `core.js` → `player.js` →
`lists.js`) dzielą globalny scope, więc stała jest widoczna w `player.js` i
`lists.js` w czasie wywołań — nie potrzebne są eksporty ani duplikowanie
definicji. Konsumpcja:

- `sanitizePlayer` (core.js) — przycinanie do 60 znaków (limit magazynowania);
  zostaje, bo dane w `localStorage`/plistach mogły pochodzić ze starej wersji,
- `hasPlayerInfo` (player.js) — walidacja odpowiedzi sieciowej odrzuca nick
  dłuższy niż 60 znaków zamiast 200,
- `rememberPlayer` (lists.js) — jawne przycięcie `String(nickname || '')`
  do 60 znaków jako warstwa obronna (defense in depth), nawet jeśli
  przyszły wywołownik zapomni sanityzować; dotychczasowy wywołujący i tak
  przekazywał nick już przycięty.

Limit walidacji nie różni się od limitu magazynowania: jeden limit 60 obowiązuje
w całym łańcuchu (sieć → pamięć → UI). Enka nie ma publicznego dokumentu
potwierdzającego 200 jako swój limit; starsze 200 w `hasPlayerInfo` było
brakiem dokumentacji, nie twardym ograniczeniem protokołu. Nicki dłuższe niż 60
znaków z Enka i tak byłyby przycinane przy zapisie, więc walidacja i przycinanie
używają teraz tej samej granicy.

`index.html` nie wymaga `maxlength` dla nicku — jedynym polem z `maxlength`
jest input UID (`maxlength="9"`); nick przychodzi z API, nie z formularza.

Odnotowane na koniec tego audytu (do osobnych commitów):

- `src/js/ui/lists.js` — literał `slice(0, 5)` w `rememberPlayer` zastąpiony
  stałą `RECENT_LIMIT` z `core.js` (ten sam cel commitu co S-1/S-2).
- `src/js/ui/lists.js` — `toggleFavorite` nie ma limitu długości listy
  ulubionych (akceptowalne: ulubione rosną tylko ręcznie, bez limitu górnego).
