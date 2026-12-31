/* Zbierz pełny zestaw — planarny kolekcjoner+ kreator artefaktów pod cele 2-pc i 4-pc. */
const setCollector = {
  view: null,
  seq: 0,
  pieces: [],
  target: 4,
  counts: Object.create(null),
  selected: null,
  filters: { crit: false, em: false, er: false, hp: false },
  sort: null,
  lastTarget: null,
  lastTargetSet: null,
  lastTargetMissing: null,
  lastMissing: null,
  lastSuggestions: null,
  lastBurn: null,
  lastBurnKey: null,
  burnMsg: null,
  burnTimer: null
};

const SETCOLLECTOR_TARGETS = [
  { value: 2, pl: '2-pc', en: '2-pc' },
  { value: 4, pl: '4-pc', en: '4-pc' }
];

const SETCOLLECTOR_FILTERS = [
  ['crit', 'Kryt', 'Crit'],
  ['em', 'Moc', 'EM'],
  ['er', 'ER', 'ER'],
  ['hp', 'HP%', 'HP%']
];

const SETCOLLECTOR_MAINS = ['hpPct', 'atkPct', 'atkFlat', 'hpFlat', 'defPct', 'defFlat', 'critRate', 'critDmg', 'em', 'elecdmg', 'physdmg'];

const SETCOLLECTOR_STAT_LABELS = {
  hpPct: ['HP%', 'HP%'],
  atkPct: ['ATK%', 'ATK%'],
  atkFlat: ['ATK', 'ATK'],
  hpFlat: ['HP', 'HP'],
  defPct: ['DEF%', 'DEF%'],
  defFlat: ['DEF', 'DEF'],
  critRate: ['Kryt', 'CRIT Rate'],
  critDmg: ['Kryt. obrażenia', 'CRIT DMG'],
  em: ['Moc stylu', 'EM'],
  elecdmg: ['Obraż. elementalne', 'Elemental DMG'],
  physdmg: ['Obraż. fiz.', 'Physical DMG'],
  er: ['Regeneracja ER', 'Energy Recharge'],
  heal: ['Bonus leczenia', 'Healing Bonus'],
  cdmg: ['Kryt. obrażenia', 'CRIT DMG']
};

const SETCOLLECTOR_SLOTS = {
  flower: ['kwiat', 'flower'],
  feather: ['pióro', 'sakeshi'],
  head: ['głowa', 'head'],
  body: ['torso', 'body'],
  feet: ['buty', 'sands'],
  circlet: ['korona', 'circlet']
};

const SETCOLLECTOR_STAT_SET = Object.create(null);
SETCOLLECTOR_STAT_SET.critRate = true;
SETCOLLECTOR_STAT_SET.critDmg = true;
SETCOLLECTOR_STAT_SET.cdmg = true;
SETCOLLECTOR_STAT_SET.em = true;
SETCOLLECTOR_STAT_SET.er = true;
SETCOLLECTOR_STAT_SET.hpPct = true;

function setCollectorText(pl, en) {
  const lang = typeof enkaState !== 'undefined' && enkaState && typeof enkaState.getLang === 'function'
    ? enkaState.getLang()
    : (typeof state !== 'undefined' && state ? state.lang : 'pl');
  const value = lang === 'en' ? en : pl;
  if (typeof langText === 'function') return langText(value);
  return value;
}

function setCollectorLabel(map, key) {
  const entry = map && map[key];
  if (!entry) return String(key || '');
  return setCollectorText(entry[0], entry[1]);
}

function setCollectorNum(value, fallback) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function setCollectorSlot(slot) {
  const raw = String(slot || '').toLowerCase();
  const map = { flower: 'flower', feather: 'feather', head: 'head', body: 'body', feet: 'sands', circlet: 'circlet', sands: 'sands' };
  return map[raw] || raw;
}

function setCollectorStatKey(stat) {
  return String(stat || '').toLowerCase();
}

function setCollectorSubs(piece) {
  const list = Array.isArray(piece.subs) ? piece.subs : [];
  const out = [];
  list.forEach((sub) => {
    if (!sub) return;
    out.push({ stat: sub.stat || '', value: setCollectorNum(sub.value, 0) });
  });
  return out;
}

function setCollectorMain(piece) {
  if (!piece) return '';
  if (piece.main) return String(piece.main);
  if (piece.mainProp) return String(piece.mainProp);
  return '';
}

function setCollectorHasSubs(subs, flags) {
  const list = [];
  (subs || []).forEach((sub) => list.push(setCollectorStatKey(sub.stat)));
  const hit = [];
  SETCOLLECTOR_FILTERS.forEach((row) => {
    if (!flags || !flags[row[0]]) return;
    let ok = false;
    if (row[0] === 'crit') ok = list.indexOf('critrate') >= 0 || list.indexOf('crit') >= 0 || list.indexOf('cdmg') >= 0;
    if (row[0] === 'em') ok = list.indexOf('em') >= 0 || list.indexOf('masteries') >= 0;
    if (row[0] === 'er') ok = list.indexOf('er') >= 0;
    if (row[0] === 'hp') ok = list.indexOf('hp') >= 0 || list.indexOf('hppercent') >= 0 || list.indexOf('hppercentbonus') >= 0;
    if (ok) hit.push(row[0]);
  });
  return { hit: hit, all: hit.length === SETCOLLECTOR_FILTERS.length };
}

function setCollectorSetKey(piece) {
  const raw = piece && (piece.setKey || piece.setName);
  const text = String(raw || '').toLowerCase();
  if (!text) return '';
  const normalized = text.replace(/[’']/g, '').replace(/\s+/g, '');
  if (typeof optNormSet === 'function') {
    const opt = optNormSet(text);
    if (opt) return opt;
  }
  return normalized;
}

function setCollectorCounts(pieces) {
  const counts = Object.create(null);
  (pieces || []).forEach((piece) => {
    const key = setCollectorSetKey(piece);
    if (!key) return;
    counts[key] = setCollectorNum(counts[key], 0) + 1;
  });
  return counts;
}

function setCollectorSets() {
  const registry = (typeof OPT_SET_BY_ID !== 'undefined' && OPT_SET_BY_ID) || {};
  const out = [];
  Object.keys(registry).forEach((key) => {
    const entry = registry[key];
    if (!entry) return;
    const norm = setCollectorSetKey({ setKey: key });
    out.push({ key: norm, id: entry.id != null ? entry.id : key, name: entry.name || key, icon: entry.icon || '' });
  });
  return out;
}

function setCollectorSetsById() {
  const registry = (typeof OPT_SET_BY_ID !== 'undefined' && OPT_SET_BY_ID) || {};
  const map = Object.create(null);
  Object.keys(registry).forEach((raw) => {
    const entry = registry[raw];
    if (!entry) return;
    const norm = setCollectorSetKey({ setKey: raw });
    map[norm] = { id: entry.id != null ? entry.id : raw, name: entry.name || raw, icon: entry.icon || '' };
  });
  return map;
}

function setCollectorFindMissing(pieces, target, counts) {
  const targetSets = Object.create(null);
  const targetOrder = [];
  const targetCounts = counts || setCollectorCounts(pieces);
  (pieces || []).forEach((piece) => {
    const key = setCollectorSetKey(piece);
    if (!key) return;
    if (!targetSets[key]) targetSets[key] = { key: key, count: 0 };
    targetSets[key].count += 1;
  });
  Object.keys(targetSets).forEach((key) => {
    const count = targetSets[key].count;
    if (count >= target) {
      targetOrder.push({ key: key, count: count });
    }
  });
  targetOrder.sort((a, b) => b.count - a.count);
  const missing = [];
  targetOrder.forEach((entry) => {
    const byId = setCollectorSetsById();
    const info = byId[entry.key];
    const slots = Object.create(null);
    (pieces || []).forEach((piece) => {
      const key = setCollectorSetKey(piece);
      if (key !== entry.key) return;
      const slot = setCollectorSlot(piece.slot);
      if (!slots[slot]) slots[slot] = 1;
    });
    const gaps = [];
    Object.keys(SETCOLLECTOR_SLOTS).forEach((slot) => {
      const have = slots[slot] ? slots[slot] : 0;
      const need = Math.max(0, Math.ceil(target / 2) - have);
      if (need > 0) gaps.push({ slot: slot, need: need });
    });
    missing.push({
      key: entry.key,
      name: info ? info.name : entry.key,
      count: entry.count,
      slots: slots,
      gaps: gaps
    });
  });
  return missing;
}

function setCollectorSuggestions(pieces, target) {
  const counts = setCollectorCounts(pieces);
  const keys = Object.keys(counts);
  const best = [];
  keys.forEach((key) => {
    const count = counts[key];
    if (count >= target) return;
    const need = Math.max(0, Math.ceil(target / 2) - count);
    best.push({ key: key, count: count, need: need });
  });
  best.sort((a, b) => b.need - a.need);
  return best.slice(0, 3);
}

function setCollectorBurn(pieces, target) {
  const counts = setCollectorCounts(pieces);
  const keys = Object.keys(counts);
  let best = null;
  keys.forEach((key) => {
    const count = counts[key];
    const gap = Math.max(0, Math.ceil(target / 2) - count);
    const score = gap * 10 - count;
    if (!best || score > best.score) best = { key: key, count: count, score: score };
  });
  return best;
}

function setCollectorRoster(pieces) {
  const list = [];
  (pieces || []).forEach((piece) => {
    if (!piece) return;
    const main = setCollectorMain(piece);
    const subs = setCollectorSubs(piece);
    const slot = setCollectorSlot(piece.slot);
    list.push({
      setKey: setCollectorSetKey(piece),
      setName: piece.setName || '',
      slot: slot,
      rarity: piece.rarity || 5,
      level: piece.level || 21,
      main: main,
      subs: subs,
      score: piece.score || 0
    });
  });
  return list;
}

function setCollectorFilterPieces(pieces, filters) {
  const flags = filters || {};
  const out = [];
  (pieces || []).forEach((piece) => {
    const subs = setCollectorSubs(piece);
    const main = setCollectorMain(piece);
    const allMain = SETCOLLECTOR_STAT_SET[setCollectorStatKey(main)] || false;
    let ok = true;
    SETCOLLECTOR_FILTERS.forEach((row) => {
      if (!flags[row[0]]) return;
      if (row[0] === 'crit') {
        const has = subs.some((sub) => setCollectorStatKey(sub.stat) === 'critrate')
          || subs.some((sub) => setCollectorStatKey(sub.stat) === 'cdmg')
          || allMain;
        if (!has) ok = false;
      }
      if (row[0] === 'em') {
        const has = subs.some((sub) => setCollectorStatKey(sub.stat) === 'em') || allMain;
        if (!has) ok = false;
      }
      if (row[0] === 'er') {
        const has = subs.some((sub) => setCollectorStatKey(sub.stat) === 'er') || allMain;
        if (!has) ok = false;
      }
      if (row[0] === 'hp') {
        const has = subs.some((sub) => setCollectorStatKey(sub.stat) === 'hp')
          || subs.some((sub) => setCollectorStatKey(sub.stat) === 'hppercent')
          || allMain;
        if (!has) ok = false;
      }
    });
    if (ok) out.push(piece);
  });
  return out;
}

function setCollectorSortPieces(pieces, sort) {
  const list = (pieces || []).slice();
  if (!sort || sort === 'none') return list;
  list.sort((a, b) => {
    const scoreA = setCollectorNum(a.score, 0);
    const scoreB = setCollectorNum(b.score, 0);
    const levelA = setCollectorNum(a.level, 0);
    const levelB = setCollectorNum(b.level, 0);
    if (sort === 'score') return scoreB - scoreA;
    if (sort === 'level') return levelB - levelA;
    return 0;
  });
  return list;
}

function setCollectorSlotLabel(slot) {
  const entry = SETCOLLECTOR_SLOTS[slot];
  if (!entry) return slot;
  return setCollectorText(entry[0], entry[1]);
}

function setCollectorStatLabel(stat) {
  const key = setCollectorStatKey(stat);
  const map = SETCOLLECTOR_STAT_LABELS;
  for (const k in map) {
    if (setCollectorStatKey(k) === key) return setCollectorText(map[k][0], map[k][1]);
  }
  return stat;
}

function setCollectorRosterRow(piece) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'scRosterRow';
  const setKey = setCollectorSetKey(piece);
  const byId = setCollectorSetsById();
  const info = byId[setKey];
  const name = info ? info.name : (piece.setName || setKey);
  const slot = setCollectorSlotLabel(setCollectorSlot(piece.slot));
  const main = setCollectorStatLabel(setCollectorMain(piece));
  const subs = setCollectorSubs(piece);
  row.addEventListener('click', () => {
    const next = piece;
    setCollector.select(next);
  });
  const icon = document.createElement('span');
  icon.className = 'scRosterIcon';
  if (info && info.icon) {
    const img = document.createElement('img');
    img.src = info.icon;
    icon.appendChild(img);
  }
  row.appendChild(icon);
  const mid = document.createElement('span');
  mid.className = 'scRosterMid';
  const title = document.createElement('span');
  title.className = 'scRosterTitle';
  title.textContent = name + ' · ' + slot;
  mid.appendChild(title);
  const sub = document.createElement('span');
  sub.className = 'scRosterSub';
  const subText = [main];
  subs.forEach((item) => {
    subText.push(setCollectorStatLabel(item.stat) + ' +' + item.value);
  });
  sub.textContent = subText.join(' · ');
  mid.appendChild(sub);
  row.appendChild(mid);
  const badge = document.createElement('span');
  badge.className = 'scRosterBadge';
  badge.textContent = 'L' + piece.level;
  row.appendChild(badge);
  return row;
}

function setCollectorPanel() {
  const panel = document.createElement('section');
  panel.className = 'scPanel';
  const head = document.createElement('div');
  head.className = 'scPanelHead';
  const title = document.createElement('h3');
  title.textContent = setCollectorText('Zbierz pełny zestaw', 'Collect full set');
  head.appendChild(title);
  const targets = document.createElement('div');
  targets.className = 'scTargets';
  SETCOLLECTOR_TARGETS.forEach((option) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'scTarget' + (setCollector.target === option.value ? ' on' : '');
    button.textContent = setCollectorText(option.pl, option.en);
    button.addEventListener('click', () => {
      setCollector.setTarget(option.value);
    });
    targets.appendChild(button);
  });
  head.appendChild(targets);
  panel.appendChild(head);
  const filters = document.createElement('div');
  filters.className = 'scFilters';
  SETCOLLECTOR_FILTERS.forEach((row) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'scFilter' + (setCollector.filters[row[0]] ? ' on' : '');
    button.textContent = setCollectorText(row[1], row[2]);
    button.addEventListener('click', () => {
      setCollector.toggleFilter(row[0]);
    });
    filters.appendChild(button);
  });
  panel.appendChild(filters);
  const counts = setCollectorCounts(setCollector.pieces);
  const keys = Object.keys(counts);
  const grid = document.createElement('div');
  grid.className = 'scGrid';
  keys.sort();
  keys.forEach((key) => {
    const byId = setCollectorSetsById();
    const info = byId[key];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'scCard' + (setCollector.selected && setCollectorSetKey(setCollector.selected) === key ? ' on' : '');
    const count = counts[key];
    const name = document.createElement('span');
    name.className = 'scCardName';
    name.textContent = info ? info.name : key;
    card.appendChild(name);
    const dots = document.createElement('span');
    dots.className = 'scCardDots';
    const target = setCollector.target;
    const need = Math.max(0, Math.ceil(target / 2) - Math.min(count, Math.ceil(target / 2)));
    for (let i = 0; i < Math.min(count, Math.ceil(target / 2)); i += 1) {
      const dot = document.createElement('span');
      dot.className = 'scDot on';
      dots.appendChild(dot);
    }
    card.appendChild(dots);
    const count2 = document.createElement('span');
    count2.className = 'scCardCount';
    count2.textContent = count + '/' + target;
    card.appendChild(count2);
    card.addEventListener('click', () => {
      setCollector.selectSet(key);
    });
    grid.appendChild(card);
  });
  panel.appendChild(grid);
  return panel;
}

function setCollectorDetail(piece) {
  const box = document.createElement('div');
  box.className = 'scDetail';
  if (!piece) {
    const empty = document.createElement('div');
    empty.className = 'scEmpty';
    empty.textContent = setCollectorText('Wybierz artefakt z listy', 'Select an artifact from the list');
    box.appendChild(empty);
    return box;
  }
  const setKey = setCollectorSetKey(piece);
  const byId = setCollectorSetsById();
  const info = byId[setKey];
  const title = document.createElement('div');
  title.className = 'scDetailTitle';
  title.textContent = (info ? info.name : piece.setName || setKey)
    + ' · ' + setCollectorSlotLabel(setCollectorSlot(piece.slot));
  box.appendChild(title);
  const main = document.createElement('div');
  main.className = 'scDetailMain';
  main.textContent = setCollectorStatLabel(setCollectorMain(piece));
  box.appendChild(main);
  const subs = setCollectorSubs(piece);
  const list = document.createElement('div');
  list.className = 'scDetailSubs';
  subs.forEach((sub) => {
    const row = document.createElement('span');
    row.className = 'scSubRow';
    row.textContent = setCollectorStatLabel(sub.stat) + ' +' + sub.value;
    list.appendChild(row);
  });
  box.appendChild(list);
  return box;
}

function setCollectorSuggestions() {
  const box = document.createElement('div');
  box.className = 'scSuggest';
  const title = document.createElement('div');
  title.className = 'scSuggestTitle';
  title.textContent = setCollectorText('Sugerowane cele', 'Suggested targets');
  box.appendChild(title);
  const rows = setCollectorSuggestions(setCollector.pieces, setCollector.target);
  if (!rows.length) {
    const empty = document.createElement('div');
    empty.className = 'scEmpty';
    empty.textContent = setCollectorText('Brak sugerowanych celów', 'No suggested targets');
    box.appendChild(empty);
    return box;
  }
  rows.forEach((row) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'scSuggestRow';
    const byId = setCollectorSetsById();
    const info = byId[row.key];
    const name = document.createElement('span');
    name.className = 'scSuggestName';
    name.textContent = info ? info.name : row.key;
    item.appendChild(name);
    const count = document.createElement('span');
    count.className = 'scSuggestCount';
    count.textContent = row.count + ' / ' + Math.ceil(setCollector.target / 2)
      + ' · +' + row.need;
    item.appendChild(count);
    item.addEventListener('click', () => {
      setCollector.selectSet(row.key);
    });
    box.appendChild(item);
  });
  return box;
}

function setCollectorMissing() {
  const box = document.createElement('div');
  box.className = 'scMissing';
  const title = document.createElement('div');
  title.className = 'scMissingTitle';
  title.textContent = setCollectorText('Braki do celu', 'Gaps to target');
  box.appendChild(title);
  const missing = setCollectorFindMissing(setCollector.pieces, setCollector.target);
  setCollector.lastMissing = missing;
  if (!missing.length) {
    const empty = document.createElement('div');
    empty.className = 'scEmpty';
    empty.textContent = setCollectorText('Komplet', 'Complete');
    box.appendChild(empty);
    return box;
  }
  missing.forEach((entry) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'scMissingRow';
    const byId = setCollectorSetsById();
    const info = byId[entry.key];
    const name = document.createElement('span');
    name.className = 'scMissingName';
    name.textContent = info ? info.name : entry.key;
    row.appendChild(name);
    const gaps = document.createElement('span');
    gaps.className = 'scMissingGaps';
    const labels = [];
    entry.gaps.forEach((gap) => {
      labels.push(setCollectorSlotLabel(gap.slot) + ' +' + gap.need);
    });
    gaps.textContent = labels.join(' · ');
    row.appendChild(gaps);
    row.addEventListener('click', () => {
      setCollector.selectSet(entry.key);
    });
    box.appendChild(row);
  });
  return box;
}

function setCollectorBurnPanel() {
  const box = document.createElement('div');
  box.className = 'scBurn';
  const title = document.createElement('div');
  title.className = 'scBurnTitle';
  title.textContent = setCollectorText('Wypal element', 'Burn element');
  box.appendChild(title);
  const best = setCollectorBurn(setCollector.pieces, setCollector.target);
  setCollector.lastBurn = best;
  if (!best) {
    const empty = document.createElement('div');
    empty.className = 'scEmpty';
    empty.textContent = setCollectorText('Brak danych', 'No data');
    box.appendChild(empty);
    return box;
  }
  const byId = setCollectorSetsById();
  const info = byId[best.key];
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'scBurnRow';
  const name = document.createElement('span');
  name.className = 'scBurnName';
  name.textContent = info ? info.name : best.key;
  row.appendChild(name);
  const count = document.createElement('span');
  count.className = 'scBurnCount';
  count.textContent = setCollectorText(
    'najsłabszy: ' + best.count + ' szt.',
    'weakest: ' + best.count + ' pcs'
  );
  row.appendChild(count);
  row.addEventListener('click', () => {
    setCollector.burn(best.key);
  });
  box.appendChild(row);
  if (setCollector.burnMsg) {
    const msg = document.createElement('div');
    msg.className = 'scBurnMsg';
    msg.textContent = setCollector.burnMsg;
    box.appendChild(msg);
  }
  return box;
}

function setCollectorRoster() {
  const box = document.createElement('div');
  box.className = 'scRoster';
  const title = document.createElement('div');
  title.className = 'scRosterTitle';
  title.textContent = setCollectorText('Artefakty', 'Artifacts');
  box.appendChild(title);
  const list = setCollectorRoster(setCollector.pieces);
  const sort = setCollector.sort || 'none';
  const sorted = setCollectorSortPieces(setCollector.pieces, sort);
  const rows = setCollectorSortPieces(setCollector.pieces, sort);
  if (!rows.length) {
    const empty = document.createElement('div');
    empty.className = 'scEmpty';
    empty.textContent = setCollectorText('Brak artefaktów', 'No artifacts');
    box.appendChild(empty);
    return box;
  }
  const body = document.createElement('div');
  body.className = 'scRosterBody';
  sorted.forEach((piece) => {
    body.appendChild(setCollectorRosterRow(piece));
  });
  box.appendChild(body);
  return box;
}

function setCollectorRender() {
  const root = document.getElementById('scRoot') || document.getElementById('setCollectorRoot');
  if (!root) return;
  root.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'scWrap';
  const left = document.createElement('div');
  left.className = 'scLeft';
  left.appendChild(setCollectorPanel());
  left.appendChild(setCollectorSuggestions());
  left.appendChild(setCollectorMissing());
  left.appendChild(setCollectorBurnPanel());
  const right = document.createElement('div');
  right.className = 'scRight';
  right.appendChild(setCollectorDetail(setCollector.selected));
  right.appendChild(setCollectorRoster());
  wrap.appendChild(left);
  wrap.appendChild(right);
  root.appendChild(wrap);
}

setCollector.setTarget = function (value) {
  setCollector.target = value;
  setCollector.render();
};

setCollector.toggleFilter = function (key) {
  setCollector.filters[key] = !setCollector.filters[key];
  setCollector.render();
};

setCollector.select = function (piece) {
  setCollector.selected = piece;
  setCollector.render();
};

setCollector.selectSet = function (key) {
  const match = setCollector.pieces.filter((piece) => setCollectorSetKey(piece) === key);
  if (match.length) setCollector.selected = match[0];
  setCollector.render();
};

setCollector.burn = function (key) {
  const byId = setCollectorSetsById();
  const info = byId[key];
  const name = info ? info.name : key;
  setCollector.burnMsg = setCollectorText(
    'Wypalono element dla: ' + name,
    'Burned element for: ' + name
  );
  setCollector.burnKey = key;
  setCollector.render();
  if (setCollector.burnTimer) clearTimeout(setCollector.burnTimer);
  setCollector.burnTimer = setTimeout(() => {
    setCollector.burnMsg = null;
    setCollector.render();
  }, 4000);
};

setCollector.render = setCollectorRender;
setCollector.init = function () {
  setCollector.seq += 1;
  setCollectorRender();
};

if (typeof window !== 'undefined') window.setCollector = setCollector;