/* Narzędzia w menu głównym: kalkulator talentów oraz żywica z odliczaniem do resetów serwera.
   Dodaje kafelki do ekranu startowego menu i własne widoki. Wszystko liczy się w przeglądarce. Ładowany po hub.js. */
const RESIN_MAX = 200;
const RESIN_MS = 8 * 60 * 1000;
const RESIN_KEY = 'resin';
const SERVER_KEY = 'server';
const SERVERS = [
  ['Europe', 'Europa', 1],
  ['America', 'Ameryka', -5],
  ['Asia', 'Azja', 8],
  ['TW', 'TW, HK, MO', 8]
];

/* Koszt wejścia na dany poziom talentu: [mora, książki, zwykłe materiały, tygodniowe, korona].
   Książki i materiały mają postać [poziom jakości, ilość]. */
const TALENT_COSTS = {
  2: [12500, [1, 3], [1, 6], 0, 0],
  3: [17500, [2, 2], [2, 3], 0, 0],
  4: [25000, [2, 4], [2, 4], 0, 0],
  5: [30000, [2, 6], [2, 6], 0, 0],
  6: [37500, [2, 9], [2, 9], 0, 0],
  7: [120000, [3, 4], [3, 4], 1, 0],
  8: [260000, [3, 6], [3, 6], 1, 0],
  9: [450000, [3, 12], [3, 9], 2, 0],
  10: [700000, [3, 16], [3, 12], 2, 1]
};

const tools = { timer: null, talents: [[1, 10], [1, 10], [1, 10]], planSeq: 0 };
const PLAN_KEY = 'upgradePlan';
const PLAN_ASCENSIONS = [70, 80, 90];
const PLAN_TALENTS = [6, 8, 9, 10];
const PLAN_PROMOTE = { 70: 4, 80: 5, 90: 6 };
const PLAN_GROUPS = [
  ['books', 'Książki talentów', 'Talent books'],
  ['boss', 'Materiały z bossów', 'Boss drops'],
  ['weekly', 'Materiały z bossów tygodniowych', 'Weekly boss drops'],
  ['local', 'Lokalne specjalności', 'Local specialties'],
  ['enemy', 'Materiały wrogów', 'Enemy drops'],
  ['gems', 'Klejnoty żywiołów', 'Elemental gems'],
  ['crown', 'Korona wiedzy', 'Crown of Insight'],
  ['other', 'Pozostałe', 'Other']
];

function talentTotals(ranges) {
  const total = { mora: 0, books: [0, 0, 0], common: [0, 0, 0], weekly: 0, crown: 0 };
  ranges.forEach(([from, to]) => {
    for (let level = from + 1; level <= to; level += 1) {
      const cost = TALENT_COSTS[level];
      total.mora += cost[0];
      total.books[cost[1][0] - 1] += cost[1][1];
      total.common[cost[2][0] - 1] += cost[2][1];
      total.weekly += cost[3];
      total.crown += cost[4];
    }
  });
  return total;
}

function toolsNumber(value) {
  return formatNumber(value);
}

function toolsLevelSelect(value) {
  const select = document.createElement('select');
  for (let level = 1; level <= 10; level += 1) {
    const option = document.createElement('option');
    option.value = String(level);
    option.textContent = String(level);
    select.append(option);
  }
  select.value = String(value);
  return select;
}

function renderTalentResult(box) {
  const total = talentTotals(tools.talents);
  box.replaceChildren(el('h5', '', hubText('Potrzebne materiały', 'Materials needed')));
  const rows = [
    [hubText('Mora', 'Mora'), toolsNumber(total.mora)],
    [hubText('Nauki (2★)', 'Teachings (2★)'), toolsNumber(total.books[0])],
    [hubText('Wskazówki (3★)', 'Guides (3★)'), toolsNumber(total.books[1])],
    [hubText('Filozofie (4★)', 'Philosophies (4★)'), toolsNumber(total.books[2])],
    [hubText('Materiały wrogów, poziom 1', 'Enemy drops, tier 1'), toolsNumber(total.common[0])],
    [hubText('Materiały wrogów, poziom 2', 'Enemy drops, tier 2'), toolsNumber(total.common[1])],
    [hubText('Materiały wrogów, poziom 3', 'Enemy drops, tier 3'), toolsNumber(total.common[2])],
    [hubText('Materiał z bossa tygodniowego', 'Weekly boss material'), toolsNumber(total.weekly)],
    [hubText('Korona wiedzy', 'Crown of Insight'), toolsNumber(total.crown)]
  ];
  rows.forEach(([name, value]) => box.append(statRow(name, value)));
}

function renderTalents() {
  hub.title.textContent = hubText('Kalkulator talentów', 'Talent calculator');
  const wrapper = el('div', 'tool');
  wrapper.append(el('p', 'hub-intro', hubText(
    'Wybierz obecny i docelowy poziom każdego talentu. Koszty dotyczą jednej postaci.',
    'Pick the current and target level of each talent. Costs are for one character.'
  )));
  const names = [
    hubText('Atak zwykły', 'Normal attack'),
    hubText('Umiejętność żywiołu', 'Elemental skill'),
    hubText('Wybuch żywiołu', 'Elemental burst')
  ];
  const result = el('div', 'panel');
  const inputs = el('div', 'panel');
  inputs.append(el('h5', '', hubText('Poziomy talentów', 'Talent levels')));
  names.forEach((name, index) => {
    const row = el('div', 'tool-row');
    const from = toolsLevelSelect(tools.talents[index][0]);
    const to = toolsLevelSelect(tools.talents[index][1]);
    const sync = () => {
      tools.talents[index] = [Number(from.value), Math.max(Number(from.value), Number(to.value))];
      to.value = String(tools.talents[index][1]);
      renderTalentResult(result);
    };
    from.addEventListener('change', sync);
    to.addEventListener('change', sync);
    from.setAttribute('aria-label', name + ' ' + hubText('od', 'from'));
    to.setAttribute('aria-label', name + ' ' + hubText('do', 'to'));
    row.append(el('span', 'tool-name', name), from, el('span', 'tool-arrow', '→'), to);
    inputs.append(row);
  });
  renderTalentResult(result);
  wrapper.append(inputs, result);
  hub.body.replaceChildren(wrapper);
}

function resinSaved() {
  const saved = loadJsonSetting(RESIN_KEY, null);
  if (!saved || typeof saved.value !== 'number' || typeof saved.at !== 'number') return null;
  return saved;
}

function resinNow(saved) {
  return Math.min(RESIN_MAX, saved.value + Math.max(0, Math.floor((Date.now() - saved.at) / RESIN_MS)));
}

function resinSet(value) {
  const clean = Math.max(0, Math.min(RESIN_MAX, Math.round(value)));
  saveJsonSetting(RESIN_KEY, { value: clean, at: Date.now() });
}

function resinAdjust(delta) {
  const saved = resinSaved();
  if (!saved) return;
  const current = resinNow(saved);
  const next = Math.max(0, Math.min(RESIN_MAX, current + delta));
  const keepProgress = current < RESIN_MAX && next < RESIN_MAX;
  const at = keepProgress ? Date.now() - ((Date.now() - saved.at) % RESIN_MS) : Date.now();
  saveJsonSetting(RESIN_KEY, { value: next, at });
}

function toolsSpan(ms) {
  const minutes = Math.max(0, Math.ceil(ms / 60000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const rest = minutes % 60;
  const parts = [];
  if (days) parts.push(days + (state.lang === 'pl' ? ' d' : ' d'));
  parts.push(hours + ' h', rest + ' min');
  return parts.join(' ');
}

function toolsNextReset(offsetHours, weekly) {
  const now = Date.now() + offsetHours * 3600000;
  const date = new Date(now);
  let target;
  if (weekly) {
    const ahead = (8 - date.getUTCDay()) % 7;
    target = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + ahead, 4);
    if (target <= now) target += 7 * 86400000;
  } else {
    target = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 4);
    if (target <= now) target += 86400000;
  }
  return target - now;
}

function renderResin() {
  hub.title.textContent = hubText('Żywica i resety', 'Resin and resets');
  const wrapper = el('div', 'tool');

  const resinPanel = el('div', 'panel');
  resinPanel.append(el('h5', '', hubText('Żywica', 'Resin')));
  const big = el('div', 'tool-big');
  const eta = el('div', 'item-meta');
  const controls = el('div', 'tool-controls');
  const field = document.createElement('input');
  field.type = 'number';
  field.min = '0';
  field.max = String(RESIN_MAX);
  field.inputMode = 'numeric';
  field.placeholder = hubText('Aktualna żywica', 'Current resin');
  const setButton = el('button', 'action-button', hubText('Ustaw', 'Set'));
  setButton.type = 'button';
  controls.append(field, setButton);
  const quick = el('div', 'tool-controls');
  [-20, -40, -60, 60].forEach((delta) => {
    const button = el('button', 'action-button', (delta > 0 ? '+' : '−') + Math.abs(delta));
    button.type = 'button';
    button.addEventListener('click', () => {
      resinAdjust(delta);
      update();
    });
    quick.append(button);
  });
  resinPanel.append(big, eta, controls, quick);

  const resetPanel = el('div', 'panel');
  resetPanel.append(el('h5', '', hubText('Resety serwera', 'Server resets')));
  const select = document.createElement('select');
  SERVERS.forEach(([id, plName, offset]) => {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = state.lang === 'pl' ? plName : id === 'Europe' ? 'Europe' : id === 'America' ? 'America' : id === 'Asia' ? 'Asia' : 'TW, HK, MO';
    option.dataset.offset = String(offset);
    select.append(option);
  });
  select.value = SERVERS.some((server) => server[0] === loadSetting(SERVER_KEY, 'Europe')) ? loadSetting(SERVER_KEY, 'Europe') : 'Europe';
  select.setAttribute('aria-label', hubText('Serwer', 'Server'));
  const daily = el('div');
  const weekly = el('div');
  resetPanel.append(select, daily, weekly);

  function update() {
    const saved = resinSaved();
    if (!saved) {
      big.textContent = '– / ' + RESIN_MAX;
      eta.textContent = hubText('Wpisz aktualną ilość żywicy.', 'Enter your current resin.');
    } else {
      const current = resinNow(saved);
      big.textContent = current + ' / ' + RESIN_MAX;
      if (current >= RESIN_MAX) {
        eta.textContent = hubText('Żywica jest pełna.', 'Resin is full.');
      } else {
        const left = saved.at + (RESIN_MAX - saved.value) * RESIN_MS - Date.now();
        const time = new Date(Date.now() + left).toLocaleTimeString(state.lang === 'pl' ? 'pl-PL' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
        eta.textContent = hubText('Pełna za ', 'Full in ') + toolsSpan(left) + hubText(' (o ', ' (at ') + time + ')';
      }
    }
    const offset = Number(select.selectedOptions[0].dataset.offset);
    daily.textContent = hubText('Reset dzienny za ', 'Daily reset in ') + toolsSpan(toolsNextReset(offset, false));
    weekly.textContent = hubText('Reset tygodniowy za ', 'Weekly reset in ') + toolsSpan(toolsNextReset(offset, true));
  }

  setButton.addEventListener('click', () => {
    if (field.value === '') return;
    resinSet(Number(field.value));
    field.value = '';
    update();
  });
  select.addEventListener('change', () => {
    saveSetting(SERVER_KEY, select.value);
    update();
  });

  wrapper.append(resinPanel, resetPanel);
  hub.body.replaceChildren(wrapper);
  update();
  tools.timer = setInterval(update, 30000);
}

function plannerSaved() {
  const saved = sanitizeObject(loadJsonSetting(PLAN_KEY, {}));
  return {
    selected: sanitizeObject(saved.selected),
    ascension: PLAN_ASCENSIONS.includes(Number(saved.ascension)) ? Number(saved.ascension) : 90,
    talents: PLAN_TALENTS.includes(Number(saved.talents)) ? Number(saved.talents) : 9,
    checked: sanitizeObject(saved.checked)
  };
}

function plannerStore(next) {
  saveJsonSetting(PLAN_KEY, next);
}

function plannerCodexKinds(data) {
  const weekly = {};
  const boss = {};
  ((data && data.talents) || []).forEach((talent) => {
    Object.keys(talent.levels || {}).forEach((level) => {
      if (Number(level) < 7) return;
      Object.keys((talent.levels[level] && talent.levels[level].c) || {}).forEach((id) => {
        if (String(id).indexOf('113') === 0) weekly[id] = true;
      });
    });
  });
  ((data && data.promote) || []).forEach((step) => {
    Object.keys(step.c || {}).forEach((id) => {
      if (String(id).indexOf('113') === 0) boss[id] = true;
    });
  });
  return { weekly, boss };
}

function plannerItemGroup(id, item, kinds) {
  const n = Number(id);
  const name = item && item.name ? item.name : '';
  if (n === 202) return 'mora';
  if (n === 104319 || /Crown of Insight/i.test(name)) return 'crown';
  if (/^(Teachings of|Guide to|Philosophies of)\s+/i.test(name)) return 'books';
  if (kinds && kinds.weekly[id]) return 'weekly';
  if (kinds && kinds.boss[id]) return 'boss';
  if (n >= 113000 && n < 114000) return 'boss';
  if (n >= 112000 && n < 113000) return 'enemy';
  if (n >= 100000 && n < 102000) return 'local';
  if (n >= 104100 && n < 104300) return 'gems';
  return 'other';
}

function plannerBookSeries(name) {
  const match = /^(?:Teachings of|Guide to|Philosophies of)\s+(.+)$/i.exec(String(name || ''));
  return match ? match[1] : null;
}

function plannerBookDays(series) {
  let group = -1;
  FARM_REGIONS.forEach((region) => {
    const index = region.books.indexOf(series);
    if (index >= 0) group = index;
  });
  if (group < 0) return null;
  const days = FARM_GROUP_DAYS[group].slice();
  const today = typeof farmGameDay === 'function' ? farmGameDay() : new Date().getDay();
  let next = today;
  for (let ahead = 0; ahead < 7; ahead += 1) {
    const day = (today + ahead) % 7;
    if (day === 0 || days.includes(day)) {
      next = day;
      break;
    }
  }
  return { days, next, todayOpen: today === 0 || days.includes(today), weekdays: days.concat(0) };
}

function plannerAddItems(target, items, data) {
  Object.keys(items || {}).forEach((id) => {
    if (!target[id]) target[id] = { id, count: 0, name: (data.items[id] && data.items[id].name) || id, icon: (data.items[id] && data.items[id].icon) || '' };
    target[id].count += items[id];
    if (data.items[id]) {
      target[id].name = data.items[id].name;
      target[id].icon = data.items[id].icon;
    }
  });
}

function plannerAggregate(rows) {
  const items = {};
  const kinds = { weekly: {}, boss: {} };
  let mora = 0;
  rows.forEach((row) => {
    mora += (row.missing.ascension.mora || 0) + (row.missing.talents.mora || 0);
    plannerAddItems(items, row.missing.ascension.items, row.data);
    plannerAddItems(items, row.missing.talents.items, row.data);
    const rowKinds = plannerCodexKinds(row.data);
    Object.keys(rowKinds.weekly).forEach((id) => { kinds.weekly[id] = true; });
    Object.keys(rowKinds.boss).forEach((id) => { kinds.boss[id] = true; });
  });
  const groups = {};
  PLAN_GROUPS.forEach(([key]) => { groups[key] = []; });
  Object.keys(items).forEach((id) => {
    const group = plannerItemGroup(id, items[id], kinds);
    if (group === 'mora') return;
    (groups[group] || groups.other).push(items[id]);
  });
  Object.keys(groups).forEach((key) => groups[key].sort((a, b) => a.name.localeCompare(b.name)));
  return { items, groups, mora };
}

function plannerResin(aggregate) {
  let teachings = 0;
  aggregate.groups.books.forEach((item) => {
    const rank = /Philosophies/i.test(item.name) ? 9 : /Guide/i.test(item.name) ? 3 : 1;
    teachings += item.count * rank;
  });
  const bookRuns = teachings ? Math.ceil(teachings / 8) : 0;
  const bossCount = aggregate.groups.boss.concat(aggregate.groups.gems).reduce((sum, item) => sum + item.count, 0);
  const weeklyCount = aggregate.groups.weekly.reduce((sum, item) => sum + item.count, 0);
  return {
    books: bookRuns * 20,
    bosses: Math.ceil(bossCount / 2) * 40,
    weekly: Math.ceil(weeklyCount / 2) * 30,
    total: bookRuns * 20 + Math.ceil(bossCount / 2) * 40 + Math.ceil(weeklyCount / 2) * 30
  };
}

function plannerShowcase() {
  if (!state.last || !state.last.data) return [];
  const data = state.last.data;
  const store = state.last.store;
  return (data.playerInfo.showAvatarInfoList || []).map((avatar) => {
    const details = findDetails(data, avatar.avatarId);
    const character = store.characters[avatar.avatarId];
    return {
      avatarId: avatar.avatarId,
      details,
      character,
      name: getCharacterName(character, store)
    };
  }).filter((entry) => entry.details);
}

async function renderPlanner() {
  const seq = ++tools.planSeq;
  hub.title.textContent = hubText('Planer ulepszeń', 'Upgrade planner');
  const wrapper = el('div', 'tool tool-wide');
  wrapper.append(el('p', 'hub-intro', hubText(
    'Zaznacz postacie z aktualnej gabloty, wybierz cel wzniesienia i talentów, a planer zsumuje brakujące materiały i wskaże dni farmienia książek.',
    'Tick characters from the current showcase, pick ascension and talent targets, and the planner totals missing materials and talent-book farming days.'
  )));

  const roster = plannerShowcase();
  if (!roster.length) {
    wrapper.append(el('p', 'hub-intro', hubText(
      'Najpierw wyszukaj gracza z publiczną gablotą. Planer korzysta z postaci widocznych w wizytówce.',
      'Search a player with a public showcase first. The planner uses the characters shown on the profile.'
    )));
    hub.body.replaceChildren(wrapper);
    return;
  }

  const saved = plannerSaved();
  if (!Object.keys(saved.selected).length) {
    roster.forEach((entry) => { saved.selected[String(entry.avatarId)] = true; });
  }

  const controls = el('div', 'panel');
  controls.append(el('h5', '', hubText('Cele', 'Targets')));
  const asc = document.createElement('select');
  PLAN_ASCENSIONS.forEach((level) => {
    const option = document.createElement('option');
    option.value = String(level);
    option.textContent = hubText('Wzniesienie do Lv. ', 'Ascend to Lv. ') + level;
    asc.append(option);
  });
  asc.value = String(saved.ascension);
  const talents = document.createElement('select');
  PLAN_TALENTS.forEach((level) => {
    const option = document.createElement('option');
    option.value = String(level);
    option.textContent = hubText('Talenty do ', 'Talents to ') + level;
    talents.append(option);
  });
  talents.value = String(saved.talents);
  const persist = () => {
    saved.ascension = Number(asc.value);
    saved.talents = Number(talents.value);
    plannerStore(saved);
    renderPlanner();
  };
  asc.addEventListener('change', persist);
  talents.addEventListener('change', persist);
  const targetRow = el('div', 'tool-row');
  targetRow.append(asc, talents);
  controls.append(targetRow);

  const list = el('div', 'panel');
  list.append(el('h5', '', hubText('Postacie z gabloty', 'Showcase characters')));
  roster.forEach((entry) => {
    const row = el('label', 'plan-char');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = saved.selected[String(entry.avatarId)] !== false;
    box.addEventListener('change', () => {
      saved.selected[String(entry.avatarId)] = box.checked;
      plannerStore(saved);
      renderPlanner();
    });
    row.append(box, el('span', '', entry.name + ' · Lv. ' + ((entry.details.propMap && entry.details.propMap['4001'] && entry.details.propMap['4001'].val) || '?')));
    list.append(row);
  });

  const status = el('p', 'hint', hubText('Ładowanie kosztów postaci...', 'Loading character costs...'));
  const result = el('div');
  wrapper.append(controls, list, status, result);
  hub.body.replaceChildren(wrapper);

  const chosen = roster.filter((entry) => saved.selected[String(entry.avatarId)] !== false);
  const rows = [];
  for (let index = 0; index < chosen.length; index += 1) {
    if (seq !== tools.planSeq) return;
    status.textContent = hubText('Ładowanie ', 'Loading ') + chosen[index].name + ' (' + (index + 1) + '/' + chosen.length + ')';
    const data = await loadCodex(chosen[index].avatarId);
    if (seq !== tools.planSeq) return;
    if (!data) continue;
    const entries = codexLevels(data, chosen[index].details, chosen[index].character);
    const missing = codexMissing(data, chosen[index].details, entries, {
      talentTarget: saved.talents,
      promoteTarget: PLAN_PROMOTE[saved.ascension]
    });
    rows.push({ data, missing, name: chosen[index].name });
  }

  if (seq !== tools.planSeq) return;
  status.remove();
  const aggregate = plannerAggregate(rows);
  const resin = plannerResin(aggregate);
  const summary = el('div', 'panel');
  summary.append(el('h5', '', hubText('Suma braków', 'Missing totals')));
  summary.append(statRow(hubText('Mora', 'Mora'), toolsNumber(aggregate.mora)));
  summary.append(statRow(hubText('Przybliżona żywica', 'Approximate resin'), toolsNumber(resin.total)));
  summary.append(el('div', 'item-meta', hubText(
    'Żywica: książki ' + resin.books + ', bossowie ' + resin.bosses + ', tygodniowi ' + resin.weekly + '. To szacunek, nie dokładny drop.',
    'Resin: books ' + resin.books + ', bosses ' + resin.bosses + ', weekly ' + resin.weekly + '. This is an estimate, not an exact drop table.'
  )));
  result.append(summary);

  PLAN_GROUPS.forEach(([key, pl, en]) => {
    const items = aggregate.groups[key];
    if (!items.length) return;
    const panel = el('div', 'panel');
    panel.append(el('h5', '', hubText(pl, en)));
    items.forEach((item) => {
      const row = el('label', 'plan-item');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = Boolean(saved.checked[item.id]);
      box.addEventListener('change', () => {
        saved.checked[item.id] = box.checked;
        plannerStore(saved);
        row.classList.toggle('done', box.checked);
      });
      if (box.checked) row.classList.add('done');
      const text = el('span', '', item.name + ' ×' + toolsNumber(item.count));
      row.append(box, text);
      if (key === 'books') {
        const series = plannerBookSeries(item.name);
        const schedule = series ? plannerBookDays(series) : null;
        if (schedule) {
          const days = schedule.days.map((day) => farmDayName(day, 'short')).join(' / ') + ' / ' + farmDayName(0, 'short');
          const next = schedule.todayOpen
            ? hubText('dziś dostępne', 'available today')
            : hubText('najbliżej: ', 'next: ') + farmDayName(schedule.next, 'long');
          row.append(el('span', 'item-meta', series + ' · ' + days + ' · ' + next));
        }
      }
      panel.append(row);
    });
    result.append(panel);
  });
}

const toolsBaseHome = hubHome;
hubHome = function () {
  toolsBaseHome();
  const tiles = hub.body.querySelector('.hub-tiles');
  if (!tiles) return;
  tiles.append(
    hubButton('hub-tile', hubText('Kalkulator talentów', 'Talent calculator'), 'calculator', () => hubGo({ type: 'tool', id: 'talents' })),
    hubButton('hub-tile', hubText('Żywica i resety', 'Resin and resets'), 'timer', () => hubGo({ type: 'tool', id: 'resin' })),
    hubButton('hub-tile', hubText('Planer ulepszeń', 'Upgrade planner'), 'book-open', () => hubGo({ type: 'tool', id: 'planner' })),
    hubButton('hub-tile', hubText('Eksport GOOD', 'GOOD Export'), 'download', () => hubGo({ type: 'tool', id: 'good' })),
    hubButton('hub-tile', hubText('What-If i następny rzut', 'What-If and next roll'), 'trending-up', () => hubGo({ type: 'tool', id: 'whatif' })),
    hubButton('hub-tile', hubText('Optymalizator artefaktów', 'Artifact Optimizer'), 'sparkles', () => hubGo({ type: 'tool', id: 'optimizer' })),
    hubButton('hub-tile', hubText('Kalkulator ER% i drużyny', 'ER% & Team Synergy'), 'timer', () => hubGo({ type: 'tool', id: 'ercalc' })),
    hubButton('hub-tile', hubText('Kolekcjoner zestawów', 'Set Collector'), 'layers', () => hubGo({ type: 'tool', id: 'setcollector' }))
  );
};

const toolsBaseRender = hubRender;
hubRender = function () {
  clearInterval(tools.timer);
  if (hub.view.type !== 'tool') {
    toolsBaseRender();
    return;
  }
  hub.seq += 1;
  hub.root.removeAttribute('data-element');
  hub.back.hidden = false;
  hub.close.replaceChildren(icon('x'), document.createTextNode(hubText('Zamknij', 'Close')));
  hub.back.replaceChildren(icon('arrow-left'), document.createTextNode(hubText('Wróć', 'Back')));
  if (hub.view.id === 'talents') renderTalents();
  else if (hub.view.id === 'planner') renderPlanner();
  else if (hub.view.id === 'good' && typeof renderGoodExport === 'function') renderGoodExport();
  else if (hub.view.id === 'whatif' && typeof renderWhatIf === 'function') renderWhatIf();
  else if (hub.view.id === 'optimizer' && typeof renderArtifactOptimizer === 'function') renderArtifactOptimizer();
  else if (hub.view.id === 'ercalc' && typeof renderErCalc === 'function') renderErCalc();
  else if (hub.view.id === 'setcollector' && typeof renderSetCollector === 'function') renderSetCollector();
  else renderResin();
  hub.body.scrollTop = 0;
};

const toolsBaseClose = closeHub;
closeHub = function () {
  clearInterval(tools.timer);
  tools.planSeq += 1;
  if (typeof whatif !== 'undefined') whatif.seq += 1;
  if (typeof opt !== 'undefined') opt.seq += 1;
  if (typeof er !== 'undefined') er.seq += 1;
  if (typeof setCollector !== 'undefined') setCollector.seq += 1;
  toolsBaseClose();
};
