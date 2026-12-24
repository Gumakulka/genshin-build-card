/* Panel narzędzi: żywioły, postacie, wskazówki buildów. Logo nie otwiera już tego panelu. */
const HUB_ELEMENTS = ['Fire', 'Water', 'Grass', 'Electric', 'Ice', 'Wind', 'Rock'];
const HUB_ELEMENT_NAMES = {
  Fire: 'Pyro', Water: 'Hydro', Grass: 'Dendro', Electric: 'Electro', Ice: 'Cryo', Wind: 'Anemo', Rock: 'Geo'
};
const HUB_GAME8_URL = 'https://game8.co/games/Genshin-Impact/archives/530535';
const HUB_GENSHINGG_URL = 'https://genshin.gg/builds/';
const BUILD_MODE_KEY = 'buildMode';
const BUILD_PICK_KEY = 'buildPick';

const HUB_STATS = {
  AT: ['ATK%', 'ATK%'],
  HP: ['HP%', 'HP%'],
  DF: ['DEF%', 'DEF%'],
  AF: ['ATK', 'ATK'],
  HF: ['HP', 'HP'],
  DFF: ['DEF', 'DEF'],
  EM: ['Biegłość żywiołów', 'Elemental Mastery'],
  ER: ['Regeneracja energii', 'Energy Recharge'],
  CR: ['Szansa na kryt.', 'CRIT Rate'],
  CD: ['Obrażenia kryt.', 'CRIT DMG'],
  HB: ['Bonus leczenia', 'Healing Bonus'],
  ED: ['Bonus obrażeń żywiołu', 'Elemental DMG Bonus'],
  PD: ['Bonus obrażeń fizycznych', 'Physical DMG Bonus']
};

const HUB_PROPS = {
  AT: 'FIGHT_PROP_ATTACK_PERCENT',
  HP: 'FIGHT_PROP_HP_PERCENT',
  DF: 'FIGHT_PROP_DEFENSE_PERCENT',
  AF: 'FIGHT_PROP_ATTACK',
  HF: 'FIGHT_PROP_HP',
  DFF: 'FIGHT_PROP_DEFENSE',
  EM: 'FIGHT_PROP_ELEMENT_MASTERY',
  ER: 'FIGHT_PROP_CHARGE_EFFICIENCY',
  CR: 'FIGHT_PROP_CRITICAL',
  CD: 'FIGHT_PROP_CRITICAL_HURT',
  HB: 'FIGHT_PROP_HEAL_ADD',
  PD: 'FIGHT_PROP_PHYSICAL_ADD_HURT'
};

const HUB_ROLES = {
  DPS: ['Główny DPS', 'Main DPS'],
  'Sub-DPS': ['Poboczny DPS', 'Sub-DPS'],
  Support: ['Wsparcie', 'Support']
};

const HUB_SLOTS = [
  ['EQUIP_SHOES', 'Piaski eonu', 'Sands'],
  ['EQUIP_RING', 'Kielich eonu', 'Goblet'],
  ['EQUIP_DRESS', 'Diadem logosu', 'Circlet']
];

const TRAVELER_AVATARS = { 10000005: true, 10000007: true };

/* Zgodność ze starszym overlayem /builds: nazwa -> [rola, zestawy, mainy, suby]. */
const HUB_BUILDS = {};

const hub = { open: false, root: null, body: null, title: null, back: null, view: { type: 'home' }, seq: 0 };
const buildPick = sanitizeObject(loadJsonSetting(BUILD_PICK_KEY, {}));
const buildCustom = {
  rvStats: sanitizeList(loadJsonSetting('rvStats', DEFAULT_RV), DEFAULT_RV).slice(),
  targets: Object.assign({}, DEFAULT_TARGETS, sanitizeObject(loadJsonSetting('targets', {})))
};

function hubText(pl, en) {
  return state.lang === 'pl' ? pl : en;
}

function hubStatName(token) {
  const pair = HUB_STATS[token];
  return pair ? hubText(pair[0], pair[1]) : token;
}

function hubStatList(group, joiner) {
  const tokens = Array.isArray(group) ? group : String(group || '').split('/');
  return tokens.map(hubStatName).join(joiner);
}

function hubEnglishName(character, store) {
  const table = store && store.loc ? store.loc.en : null;
  const value = table ? table[String(character.NameTextMapHash)] : null;
  return typeof value === 'string' ? value : null;
}

function catalogueReady() {
  return typeof BUILD_CATALOGUE === 'object' && BUILD_CATALOGUE && BUILD_CATALOGUE.characters;
}

function hubSetsLabel(sets) {
  if (!Array.isArray(sets) || !sets.length) return '';
  if (sets.length === 1 && sets[0].pieces === 4) return sets[0].name;
  return sets.map((item) => item.name + ' (' + item.pieces + ')').join(' + ');
}

function hubMainsKey(build) {
  return [build.sands, build.goblet, build.circlet].map((slot) => (slot || []).join('/')).join('|');
}

function hubLegacyFromBuild(build) {
  return [build.category, hubSetsLabel(build.sets), hubMainsKey(build), (build.substats || []).join(',')];
}

function rebuildHubBuildsIndex() {
  Object.keys(HUB_BUILDS).forEach((key) => delete HUB_BUILDS[key]);
  if (!catalogueReady()) return;
  Object.keys(BUILD_CATALOGUE.characters).forEach((id) => {
    const entry = BUILD_CATALOGUE.characters[id];
    if (entry && entry.builds && entry.builds[0]) {
      HUB_BUILDS[entry.game8Name || entry.name] = hubLegacyFromBuild(entry.builds[0]);
    }
  });
  Object.keys(BUILD_CATALOGUE.travelers || {}).forEach((element) => {
    const entry = BUILD_CATALOGUE.travelers[element];
    if (entry && entry.builds && entry.builds[0]) HUB_BUILDS[entry.name] = hubLegacyFromBuild(entry.builds[0]);
  });
}

function catalogueEntryFor(avatarId, skillDepotId, englishName) {
  if (!catalogueReady()) return null;
  const id = Number(avatarId);
  if (TRAVELER_AVATARS[id]) {
    const depot = BUILD_CATALOGUE.travelerDepots && BUILD_CATALOGUE.travelerDepots[String(skillDepotId)];
    if (depot && BUILD_CATALOGUE.travelers[depot.element]) return BUILD_CATALOGUE.travelers[depot.element];
  }
  if (BUILD_CATALOGUE.characters[String(avatarId)]) return BUILD_CATALOGUE.characters[String(avatarId)];
  const name = englishName || '';
  const mapped = name && BUILD_CATALOGUE.byName ? BUILD_CATALOGUE.byName[name] : null;
  if (mapped && mapped.type === 'character') return BUILD_CATALOGUE.characters[String(mapped.avatarId)] || null;
  if (mapped && mapped.type === 'traveler') return BUILD_CATALOGUE.travelers[mapped.element] || null;
  if (!name) return null;
  const key = Object.keys(BUILD_CATALOGUE.byName || {}).find((candidate) => name === candidate || name.endsWith(' ' + candidate) || name.startsWith(candidate + ' '));
  if (!key) return null;
  const found = BUILD_CATALOGUE.byName[key];
  if (found.type === 'traveler') return BUILD_CATALOGUE.travelers[found.element] || null;
  return BUILD_CATALOGUE.characters[String(found.avatarId)] || null;
}

function catalogueBuilds(character, store, details) {
  const avatarId = details && details.avatarId !== undefined ? details.avatarId : (character && character.avatarId);
  const skillDepotId = details && details.skillDepotId;
  const name = character ? hubEnglishName(character, store) : null;
  const entry = catalogueEntryFor(avatarId || (store && character ? Object.keys(store.characters || {}).find((id) => store.characters[id] === character) : null), skillDepotId, name);
  return entry && Array.isArray(entry.builds) ? entry.builds : [];
}

function hubCompatBuild(build) {
  if (!build) return null;
  const compat = hubLegacyFromBuild(build);
  Object.keys(build).forEach((key) => {
    compat[key] = build[key];
  });
  return compat;
}

function hubFindBuild(character, store, details) {
  const builds = catalogueBuilds(character, store, details);
  if (builds.length) return hubCompatBuild(builds[0]);
  const name = hubEnglishName(character, store);
  if (!name) return null;
  const key = Object.keys(HUB_BUILDS).find((candidate) => name === candidate || name.endsWith(' ' + candidate) || name.startsWith(candidate + ' '));
  if (!key) return null;
  const legacy = HUB_BUILDS[key];
  const [sands, goblet, circlet] = String(legacy[2] || '').split('|');
  return hubCompatBuild({
    id: 'legacy',
    role: legacy[0],
    category: legacy[0],
    weapon: '',
    sets: legacy[1] ? [{ name: legacy[1], pieces: 4 }] : [],
    sands: (sands || '').split('/').filter(Boolean),
    goblet: (goblet || '').split('/').filter(Boolean),
    circlet: (circlet || '').split('/').filter(Boolean),
    substats: String(legacy[3] || '').split(',').filter(Boolean)
  });
}

function hubTokenMatches(token, propId) {
  if (token === 'ED') return /_ADD_HURT$/.test(propId) && propId !== HUB_PROPS.PD;
  return HUB_PROPS[token] === propId;
}

function hubPropLabel(propId) {
  const token = Object.keys(HUB_PROPS).find((key) => HUB_PROPS[key] === propId);
  if (token) return hubStatName(token);
  if (/_ADD_HURT$/.test(propId)) return hubStatName('ED');
  return propId;
}

function hubEquippedMain(equipList, equipType) {
  const item = (equipList || []).find((entry) => entry && entry.flat && entry.flat.equipType === equipType && entry.flat.reliquaryMainstat);
  return item ? item.flat.reliquaryMainstat.mainPropId : null;
}

function englishHash(hash, store) {
  const table = store && store.loc ? store.loc.en : null;
  const value = table && hash !== undefined ? table[String(hash)] : null;
  return typeof value === 'string' ? value : null;
}

function normalizeSetName(name) {
  return String(name || '').toLowerCase().replace(/['’]/g, '').replace(/\s+/g, ' ').trim();
}

function equippedSetCounts(equipList, store) {
  const counts = {};
  (equipList || []).forEach((item) => {
    if (!item || !item.flat || item.flat.itemType !== 'ITEM_RELIQUARY') return;
    const hash = item.flat.setNameTextMapHash !== undefined ? item.flat.setNameTextMapHash : item.flat.setNameTextHashMap;
    const name = englishHash(hash, store);
    if (!name) return;
    const key = normalizeSetName(name);
    counts[key] = (counts[key] || 0) + 1;
  });
  return counts;
}

function buildSetMatch(build, equipList, store) {
  const wanted = (build && build.sets) || [];
  if (!wanted.length) return { ok: false, label: hubText('brak zalecanego zestawu', 'no recommended set') };
  const counts = equippedSetCounts(equipList, store);
  const missing = wanted.filter((item) => (counts[normalizeSetName(item.name)] || 0) < item.pieces);
  return {
    ok: missing.length === 0,
    label: hubSetsLabel(wanted),
    missing: missing.map((item) => item.name)
  };
}

function buildMainMatchCount(build, equipList) {
  const wanted = [build.sands, build.goblet, build.circlet];
  let ok = 0;
  HUB_SLOTS.forEach((slot, index) => {
    const equipped = hubEquippedMain(equipList, slot[0]);
    if (equipped && (wanted[index] || []).some((token) => hubTokenMatches(token, equipped))) ok += 1;
  });
  return ok;
}

function buildRvProps(build) {
  const props = [];
  (build && build.substats ? build.substats : []).forEach((token) => {
    const prop = HUB_PROPS[token];
    if (prop && MAX_ROLLS[prop] && !props.includes(prop)) props.push(prop);
  });
  return props.length ? props : DEFAULT_RV.slice();
}

function buildDerivedTargets(build) {
  const tokens = new Set([].concat(build.substats || [], build.sands || [], build.goblet || [], build.circlet || []));
  const category = build.category || 'DPS';
  const crit = tokens.has('CR') || tokens.has('CD');
  const targets = {
    critRate: crit ? (category === 'Support' ? 40 : 70) : 20,
    critDmg: crit ? (category === 'Support' ? 80 : 140) : 50,
    er: 100
  };
  if (tokens.has('ER') || (build.sands || []).includes('ER')) {
    targets.er = category === 'Support' ? 180 : ((build.substats || [])[0] === 'ER' ? 140 : 120);
  }
  if (tokens.has('EM') && ((build.sands || []).includes('EM') || (build.goblet || []).includes('EM') || (build.substats || [])[0] === 'EM')) {
    targets.em = 800;
  } else if (tokens.has('EM')) {
    targets.em = 200;
  }
  if ((build.sands || []).includes('HP') || (build.goblet || []).includes('HP') || (build.circlet || []).includes('HP')) targets.hp = 50;
  if ((build.sands || []).includes('AT') || (build.goblet || []).includes('AT')) targets.atk = 50;
  if ((build.sands || []).includes('DF') || (build.goblet || []).includes('DF') || (build.circlet || []).includes('DF')) targets.def = 50;
  return targets;
}

function artifactRvFor(flat, props) {
  if (flat.rankLevel !== undefined && flat.rankLevel !== 5) return 0;
  let total = 0;
  (flat.reliquarySubstats || []).forEach((raw) => {
    const prop = raw.appendPropId || raw.appendPropID;
    const value = raw.statValue !== undefined ? raw.statValue : raw.propValue;
    if (prop && props.includes(prop) && MAX_ROLLS[prop]) total += (Number(value) / MAX_ROLLS[prop]) * 100;
  });
  return total;
}

function scoreBuildFit(build, details, store) {
  if (!details) return 0;
  const equipList = details.equipList || [];
  const mains = buildMainMatchCount(build, equipList);
  const sets = buildSetMatch(build, equipList, store);
  const props = buildRvProps(build);
  let rv = 0;
  equipList.forEach((item) => {
    if (item && item.flat && item.flat.itemType === 'ITEM_RELIQUARY') rv += artifactRvFor(item.flat, props);
  });
  return mains * 40 + (sets.ok ? 50 : 0) + rv / 10;
}

function buildPickId(details, character) {
  const avatarId = details && details.avatarId !== undefined ? details.avatarId : '';
  const depot = details && details.skillDepotId ? details.skillDepotId : '';
  return String(avatarId) + ':' + String(depot);
}

function showcaseDetails(details) {
  return Boolean(details && Array.isArray(details.equipList));
}

function resolveActiveBuild(character, store, details) {
  const builds = catalogueBuilds(character, store, details);
  if (!builds.length) {
    const fallback = hubFindBuild(character, store, details);
    return { builds: fallback ? [fallback] : [], build: fallback, auto: true, score: 0 };
  }
  const live = showcaseDetails(details);
  const pick = live ? buildPick[buildPickId(details, character)] : (hub.view && hub.view.buildId);
  const picked = pick ? builds.find((item) => item.id === pick) : null;
  if (picked) return { builds, build: picked, auto: false, score: live ? scoreBuildFit(picked, details, store) : 0 };
  if (!live) return { builds, build: builds[0], auto: true, score: 0 };
  let best = builds[0];
  let bestScore = scoreBuildFit(best, details, store);
  builds.slice(1).forEach((item) => {
    const score = scoreBuildFit(item, details, store);
    if (score > bestScore) {
      best = item;
      bestScore = score;
    }
  });
  return { builds, build: best, auto: true, score: bestScore };
}

function buildMode() {
  return loadSetting(BUILD_MODE_KEY, 'auto') === 'custom' ? 'custom' : 'auto';
}

function setBuildMode(mode) {
  saveSetting(BUILD_MODE_KEY, mode === 'custom' ? 'custom' : 'auto');
}

function rememberCustomStats() {
  buildCustom.rvStats = state.rvStats.slice();
  buildCustom.targets = Object.assign({}, state.targets);
  saveJsonSetting('rvStats', buildCustom.rvStats);
  saveJsonSetting('targets', buildCustom.targets);
}

function syncBuildAwareState() {
  if (!state.last || state.selectedId === null || state.selectedId === undefined) return;
  if (buildMode() !== 'auto') {
    state.rvStats = buildCustom.rvStats.slice();
    state.targets = Object.assign({}, DEFAULT_TARGETS, buildCustom.targets);
    return;
  }
  const details = findDetails(state.last.data, state.selectedId);
  if (!details) return;
  const character = state.last.store.characters[details.avatarId];
  const active = resolveActiveBuild(character, state.last.store, details);
  if (!active.build) return;
  state.rvStats = buildRvProps(active.build);
  state.targets = Object.assign({}, DEFAULT_TARGETS, buildDerivedTargets(active.build));
}

function switchToCustomMode() {
  if (buildMode() === 'custom') return;
  setBuildMode('custom');
  rememberCustomStats();
}

function hubRow(label, value) {
  const row = el('div', 'advice-row');
  row.append(el('span', 'advice-label', label), el('span', 'advice-value', value));
  return row;
}

function hubSourceNote() {
  const note = el('p', 'advice-note');
  const updated = catalogueReady() && BUILD_CATALOGUE.updated
    ? formatDate(BUILD_CATALOGUE.updated)
    : (catalogueReady() ? BUILD_CATALOGUE.updatedLabel : '');
  const prefix = updated
    ? hubText('Katalog Game8, aktualizacja ' + updated + '. Pełny poradnik: ', 'Game8 catalogue, updated ' + updated + '. Full guide: ')
    : hubText('Katalog buildów Game8. Pełny poradnik: ', 'Game8 build catalogue. Full guide: ');
  note.append(document.createTextNode(prefix));
  [['Game8', HUB_GAME8_URL], ['genshin.gg', HUB_GENSHINGG_URL]].forEach(([label, url], index) => {
    if (index) note.append(document.createTextNode(', '));
    const link = el('a', '', label);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    note.append(link);
  });
  return note;
}

function buildTabs(builds, active, onPick) {
  if (!builds || builds.length < 2) return null;
  const tabs = el('div', 'advice-tabs');
  tabs.setAttribute('role', 'tablist');
  builds.forEach((build) => {
    const button = el('button', 'advice-tab' + (build.id === active.id ? ' on' : ''), build.role);
    button.type = 'button';
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', String(build.id === active.id));
    button.addEventListener('click', () => onPick(build.id));
    tabs.append(button);
  });
  return tabs;
}

function buildFitSummary(build, details, store, autoPicked) {
  const box = el('div', 'advice-fit');
  box.append(el('div', 'item-meta', hubText('Dopasowanie do buildu', 'Build fit')));
  if (autoPicked) {
    box.append(el('div', 'item-meta', hubText('Wybrano najlepiej pasujący build spośród dostępnych.', 'The best-fitting available build was selected.')));
  }
  const mains = buildMainMatchCount(build, details.equipList || []);
  const sets = buildSetMatch(build, details.equipList || [], store);
  const props = buildRvProps(build);
  let rv = 0;
  (details.equipList || []).forEach((item) => {
    if (item && item.flat && item.flat.itemType === 'ITEM_RELIQUARY') rv += artifactRvFor(item.flat, props);
  });
  const targets = buildDerivedTargets(build);
  const fight = details.fightPropMap || {};
  const targetBits = [];
  if (targets.critRate) targetBits.push(hubText('kryt. ', 'CRIT ') + ((fight[20] || 0) * 100).toFixed(0) + '/' + targets.critRate);
  if (targets.critDmg) targetBits.push(hubText('obr. kryt. ', 'CDMG ') + ((fight[22] || 0) * 100).toFixed(0) + '/' + targets.critDmg);
  if (targets.er) targetBits.push('ER ' + ((fight[23] || 0) * 100).toFixed(0) + '/' + targets.er);
  if (targets.em) targetBits.push('EM ' + Math.round(fight[28] || 0) + '/' + targets.em);

  const rows = [
    [hubText('Główne statystyki', 'Main stats'), mains + '/3'],
    [hubText('Zestaw artefaktów', 'Artifact set'), sets.ok ? hubText('pasuje', 'matches') : hubText('nie pasuje', 'does not match')],
    [hubText('RV na subach buildu', 'RV on build substats'), rv.toFixed(0) + '%'],
    [hubText('Cele', 'Targets'), targetBits.join(' · ')]
  ];
  rows.forEach(([label, value]) => box.append(hubRow(label, value)));
  return box;
}

function buildAdvicePanel(character, store, details) {
  if (!character) return null;
  const panel = el('div', 'panel advice');
  panel.append(el('h5', '', hubText('Polecany build artefaktów', 'Recommended artifact build')));
  const active = resolveActiveBuild(character, store, details);
  const build = active.build;

  if (!build) {
    panel.append(el('p', 'hint', hubText(
      'Tej postaci nie ma jeszcze w zestawieniu. Ogólna zasada: DPS buduj pod ATK% (lub HP%/DEF%/EM, zależnie od skalowania), bonus obrażeń żywiołu i CRIT w proporcji około 1:2, a wsparcie pod regenerację energii.',
      'This character is not in the list yet. Rule of thumb: build damage dealers around their scaling stat (ATK%, HP%, DEF% or EM), element DMG and CRIT at about 1:2, and supports around Energy Recharge.'
    )));
    panel.append(hubSourceNote());
    return panel;
  }

  const tabs = buildTabs(active.builds, build, (id) => {
    if (showcaseDetails(details)) {
      buildPick[buildPickId(details, character)] = id;
      saveJsonSetting(BUILD_PICK_KEY, buildPick);
      if (typeof renderDetail === 'function') renderDetail();
    } else {
      hub.view = Object.assign({}, hub.view, { buildId: id });
      hubRender();
    }
  });
  if (tabs) panel.append(tabs);

  const scaling = (build.sands && build.sands[0]) || 'AT';
  const tags = el('div', 'advice-tags');
  const categoryLabel = hubText(HUB_ROLES[build.category][0], HUB_ROLES[build.category][1]);
  tags.append(el('span', 'advice-tag', build.role));
  if (build.role !== build.category && build.role !== categoryLabel) {
    tags.append(el('span', 'advice-tag', categoryLabel));
  }
  tags.append(el('span', 'advice-tag', hubText('Skaluje się z: ', 'Scales with: ') + hubStatName(scaling === 'ER' ? 'ER' : scaling)));
  panel.append(tags);
  if (build.weapon) panel.append(hubRow(hubText('Broń', 'Weapon'), build.weapon));
  panel.append(hubRow(hubText('Zestaw', 'Set'), hubSetsLabel(build.sets)));
  panel.append(hubRow(hubText('Piaski', 'Sands'), hubStatList(build.sands, hubText(' lub ', ' or '))));
  panel.append(hubRow(hubText('Kielich', 'Goblet'), hubStatList(build.goblet, hubText(' lub ', ' or '))));
  panel.append(hubRow(hubText('Diadem', 'Circlet'), hubStatList(build.circlet, hubText(' lub ', ' or '))));
  panel.append(hubRow(hubText('Podstatystyki', 'Substats'), (build.substats || []).map(hubStatName).join(' > ')));

  if (details && details.equipList) {
    const check = el('div', 'advice-check');
    check.append(el('div', 'item-meta', hubText('Twoje główne statystyki', 'Your main stats')));
    HUB_SLOTS.forEach((slot, index) => {
      const equipped = hubEquippedMain(details.equipList, slot[0]);
      const row = el('div', 'advice-row');
      row.append(el('span', 'advice-label', hubText(slot[1], slot[2])));
      const value = el('span', 'advice-value');
      if (!equipped) {
        value.textContent = hubText('brak artefaktu', 'nothing equipped');
      } else {
        const wanted = [build.sands, build.goblet, build.circlet][index] || [];
        const ok = wanted.some((token) => hubTokenMatches(token, equipped));
        value.className = 'advice-value ' + (ok ? 'match-ok' : 'match-bad');
        value.append(icon(ok ? 'check' : 'x'), document.createTextNode(' ' + hubPropLabel(equipped)));
      }
      row.append(value);
      check.append(row);
    });
    const sets = buildSetMatch(build, details.equipList, store);
    const setRow = el('div', 'advice-row');
    setRow.append(el('span', 'advice-label', hubText('Zestaw', 'Set')));
    const setValue = el('span', 'advice-value ' + (sets.ok ? 'match-ok' : 'match-bad'));
    setValue.append(icon(sets.ok ? 'check' : 'x'), document.createTextNode(' ' + (sets.ok ? hubText('zgodny z buildem', 'matches the build') : hubText('inny niż zalecany', 'different from the recommendation'))));
    setRow.append(setValue);
    check.append(setRow);
    panel.append(check);
    panel.append(buildFitSummary(build, details, store, active.auto && active.builds.length > 1));
  }
  panel.append(hubSourceNote());
  return panel;
}

function hubButton(className, label, iconName, onClick) {
  const button = el('button', className);
  button.type = 'button';
  if (iconName) button.append(icon(iconName));
  button.append(document.createTextNode(label));
  button.addEventListener('click', onClick);
  return button;
}

function hubCharactersOf(element, store) {
  const seen = new Set();
  const list = [];
  Object.keys(store.characters || {}).forEach((id) => {
    const character = store.characters[id];
    if (!character || character.Element !== element || !character.SideIconName || !character.QualityType) return;
    if (character.NameTextMapHash === undefined || /PlayerBoy|PlayerGirl/.test(character.SideIconName)) return;
    const name = getCharacterName(character, store);
    if (seen.has(name)) return;
    seen.add(name);
    list.push({ id, character, name, five: getRarityClass(character) === 'rarity-5' });
  });
  const locale = state.lang === 'pl' ? 'pl' : 'en';
  return list.sort((a, b) => (a.five === b.five ? a.name.localeCompare(b.name, locale) : a.five ? -1 : 1));
}

function hubHome() {
  hub.root.removeAttribute('data-element');
  hub.title.textContent = hubText('Narzędzia', 'Tools');
  hub.back.hidden = true;
  const wrapper = el('div');
  wrapper.append(el('p', 'hub-intro', hubText(
    'Wybierz żywioł, żeby zobaczyć postacie z aktualnych danych Enka i dostępne wskazówki buildów artefaktów.',
    'Pick an element to see characters from the current Enka data and available artifact-build guidance.'
  )));
  const grid = el('div', 'hub-elements');
  HUB_ELEMENTS.forEach((element, index) => {
    const button = el('button', 'hub-element');
    button.type = 'button';
    button.dataset.element = element;
    button.style.setProperty('--i', String(index));
    button.append(elementIcon(element), el('span', '', HUB_ELEMENT_NAMES[element]));
    button.addEventListener('click', () => hubGo({ type: 'element', element }));
    grid.append(button);
  });
  const tiles = el('div', 'hub-tiles');
  tiles.append(
    hubButton('hub-tile', hubText('Szukaj gracza', 'Find a player'), 'search', () => { closeHub(); menuHome(); }),
    hubButton('hub-tile', hubText('Mapa', 'Map'), 'map', () => { closeHub(); mapDockOpen(); }),
    hubButton('hub-tile', hubText('Plan farmienia', 'Farming plan'), 'calendar-days', () => { closeHub(); farmOpen(); })
  );
  const favorites = hubButton('hub-tile', hubText('Ulubieni gracze', 'Favorite players'), 'star', () => { closeHub(); menuScrollTo(favoritesBox); });
  favorites.disabled = state.favorites.length === 0;
  tiles.append(favorites);
  wrapper.append(grid, tiles);
  hub.body.replaceChildren(wrapper);
}

async function hubElement(element, seq) {
  hub.root.dataset.element = element;
  hub.title.textContent = HUB_ELEMENT_NAMES[element];
  hub.back.hidden = false;
  hub.body.replaceChildren(loadingNode(hubText('Ładowanie postaci...', 'Loading characters...')));
  const store = await loadStore();
  if (seq !== hub.seq) return;
  const list = hubCharactersOf(element, store);
  if (!list.length) {
    hub.body.replaceChildren(el('p', 'hint', hubText('Nie udało się pobrać listy postaci. Spróbuj ponownie za chwilę.', 'Could not load the character list. Try again in a moment.')));
    return;
  }
  const wrapper = el('div');
  wrapper.append(el('h3', 'hub-section', hubText('Postacie: ', 'Characters: ') + list.length));
  const grid = el('div', 'hub-chars');
  list.forEach((entry, index) => {
    const button = el('button', 'character ' + getRarityClass(entry.character));
    button.type = 'button';
    button.style.setProperty('--i', String(index));
    button.append(createImage(getCharacterIcon(entry.character), entry.name));
    button.append(el('div', 'name', entry.name));
    const build = hubFindBuild(entry.character, store, { avatarId: entry.id });
    button.append(el('div', 'meta', build ? hubText(HUB_ROLES[build.category][0], HUB_ROLES[build.category][1]) : ''));
    button.addEventListener('click', () => hubGo({ type: 'character', element, id: entry.id }));
    grid.append(button);
  });
  wrapper.append(grid);
  hub.body.replaceChildren(wrapper);
}

async function hubCharacter(element, id, seq) {
  hub.root.dataset.element = element;
  hub.back.hidden = false;
  const store = await loadStore();
  if (seq !== hub.seq) return;
  const character = store.characters ? store.characters[id] : null;
  if (!character) {
    hubGo({ type: 'element', element });
    return;
  }
  const name = getCharacterName(character, store);
  hub.title.textContent = name;
  const wrapper = el('div');
  const head = el('div', 'hub-char-head');
  head.append(createImage(getCharacterIcon(character), name, 'portrait'));
  const text = el('div');
  text.append(el('h3', '', name));
  const meta = el('div', 'item-meta');
  meta.append(elementIcon(character.Element), document.createTextNode(HUB_ELEMENT_NAMES[character.Element] || ''));
  text.append(meta);
  head.append(text);
  wrapper.append(head, buildAdvicePanel(character, store, { avatarId: id }));
  hub.body.replaceChildren(wrapper);
}

function hubRender() {
  hub.seq += 1;
  const seq = hub.seq;
  const view = hub.view;
  if (view.type === 'element') hubElement(view.element, seq);
  else if (view.type === 'character') hubCharacter(view.element, view.id, seq);
  else hubHome();
  hub.body.scrollTop = 0;
  hub.close.replaceChildren(icon('x'), document.createTextNode(hubText('Zamknij', 'Close')));
  hub.back.replaceChildren(icon('arrow-left'), document.createTextNode(hubText('Wróć', 'Back')));
}

function hubGo(view) {
  hub.view = view;
  hubRender();
}

function hubBack() {
  if (hub.view.type === 'character') hubGo({ type: 'element', element: hub.view.element });
  else hubGo({ type: 'home' });
}

function openHub() {
  hub.open = true;
  hub.view = { type: 'home' };
  hub.root.classList.add('open');
  hub.root.setAttribute('aria-hidden', 'false');
  document.body.classList.add('hub-open');
  hubRender();
  hub.close.focus();
}

function closeHub() {
  if (!hub.open) return;
  hub.open = false;
  hub.seq += 1;
  hub.root.classList.remove('open');
  hub.root.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('hub-open');
}

function buildHub() {
  hub.root = el('div', 'hub');
  hub.root.setAttribute('role', 'dialog');
  hub.root.setAttribute('aria-modal', 'true');
  hub.root.setAttribute('aria-hidden', 'true');
  hub.root.setAttribute('aria-label', 'Narzędzia');

  const header = el('div', 'hub-header');
  hub.back = el('button', 'hub-back');
  hub.back.type = 'button';
  hub.back.hidden = true;
  hub.back.addEventListener('click', hubBack);
  hub.title = el('h2', 'hub-title');
  hub.close = el('button', 'hub-close');
  hub.close.type = 'button';
  hub.close.addEventListener('click', closeHub);
  header.append(hub.back, hub.title, hub.close);

  hub.body = el('div', 'hub-body');
  hub.root.append(header, hub.body);
  hub.root.addEventListener('click', (event) => {
    if (event.target === hub.root) closeHub();
  });
  document.body.append(hub.root);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && hub.open) closeHub();
  });

  languageHooks.push(() => {
    if (hub.open) hubRender();
  });
}

rebuildHubBuildsIndex();
buildHub();
