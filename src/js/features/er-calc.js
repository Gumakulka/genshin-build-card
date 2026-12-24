/* Kalkulator ER% i rezonansów drużyny. Czyta żywe ER z Enka, koszt burstu z księgi postaci i wysyła buffy do What-If. */
const ER_COSTS = [40, 60, 70, 80, 90];
const ER_ROLL = 5.5;
const ER_ELEMENTS = [
  ['Fire', 'Pyro', 'Pyro'],
  ['Water', 'Hydro', 'Hydro'],
  ['Grass', 'Dendro', 'Dendro'],
  ['Electric', 'Electro', 'Electro'],
  ['Ice', 'Cryo', 'Cryo'],
  ['Wind', 'Anemo', 'Anemo'],
  ['Rock', 'Geo', 'Geo']
];
const ER_FIELD = [
  ['onfield', 'DPS na polu', 'On-field DPS', 1],
  ['quickswap', 'Quickswap', 'Quickswap', 0.8],
  ['offield', 'Poza polem', 'Off-field', 0.6]
];
const ER_ENEMY = [
  ['boss', 'Boss / mało energii', 'Boss / Low', 4],
  ['standard', 'Standard', 'Standard', 8],
  ['aoe', 'AoE / dużo energii', 'AoE / High', 14]
];
const ER_FAVONIUS_IDS = { 11401: true, 12401: true, 13407: true, 14401: true, 15401: true };

const er = {
  avatarId: null,
  burstCost: 60,
  costTouched: false,
  mates: [
    { source: 'none', avatarId: null, element: 'Fire', favonius: false },
    { source: 'none', avatarId: null, element: 'Water', favonius: false },
    { source: 'none', avatarId: null, element: 'Electric', favonius: false }
  ],
  rotation: 20,
  skillUses: 1,
  particles: 3,
  field: 'onfield',
  battery: 0,
  favonius: 0,
  favoniusTouched: false,
  enemy: 'standard',
  refund: 0,
  seq: 0
};

function erText(pl, en) {
  return state.lang === 'pl' ? pl : en;
}

function erNum(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function erClamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function erRoster(data, store) {
  const list = (data && data.avatarInfoList) || [];
  return list.map((details) => {
    const character = typeof resolveCharacter === 'function'
      ? resolveCharacter(store, details.avatarId, details.skillDepotId)
      : (store && store.characters ? store.characters[details.avatarId] : null);
    return {
      avatarId: details.avatarId,
      details,
      character,
      name: typeof getCharacterName === 'function' ? getCharacterName(character, store) : String(details.avatarId),
      element: character && character.Element ? character.Element : null,
      er: erNum(details.fightPropMap && details.fightPropMap[23], 1) * 100,
      favonius: erHasFavonius(details)
    };
  });
}

function erHasFavonius(details) {
  const items = (details && details.equipList) || [];
  return items.some((item) => {
    if (!item) return false;
    if (ER_FAVONIUS_IDS[item.itemId] || ER_FAVONIUS_IDS[item.itemID]) return true;
    const flat = item.flat || {};
    const name = String(flat.nameTextMapHash || '') + ' ' + String(item.itemId || '');
    return /Favonius/i.test(name);
  });
}

function erBuildTarget(entry, store) {
  if (!entry) return 100;
  let build = null;
  if (typeof resolveActiveBuild === 'function') {
    const active = resolveActiveBuild(entry.character, store, entry.details);
    if (active && active.build) build = active.build;
  }
  if (!build && typeof catalogueBuilds === 'function') {
    const builds = catalogueBuilds(entry.character, store, entry.details) || [];
    build = builds[0] || null;
  }
  if (build && typeof buildDerivedTargets === 'function') {
    const targets = buildDerivedTargets(build);
    if (targets && targets.er) return targets.er;
  }
  return 100;
}

function erBurstCost(codex) {
  const talents = (codex && Array.isArray(codex.talents)) ? codex.talents : [];
  const burst = talents.find((talent) => talent && Number(talent.energy) > 0)
    || talents.find((talent) => String(talent.key) === '3' || String(talent.key) === '2')
    || null;
  const cost = burst ? Number(burst.energy) : 0;
  return cost > 0 ? cost : 0;
}

function erCatch(field) {
  const row = ER_FIELD.find((item) => item[0] === field);
  return row ? row[3] : 1;
}

function erEnemyEnergy(profile) {
  const row = ER_ENEMY.find((item) => item[0] === profile);
  return row ? row[3] : 8;
}

function erFavoniusEnergy(procs, field) {
  const count = erClamp(Math.round(erNum(procs, 0)), 0, 4);
  const onField = field === 'offield' ? 3.6 : 6;
  const catchRate = field === 'quickswap' ? 0.8 : 1;
  return count * onField * catchRate;
}

function erParticleEnergy(sameElement, field) {
  const base = sameElement ? 3 : 1;
  const off = field === 'offield' ? 0.6 : 1;
  return base * off;
}

function erPartyElements(targetElement, mates) {
  const list = [];
  if (targetElement) list.push(targetElement);
  (mates || []).forEach((mate) => {
    if (mate && mate.element) list.push(mate.element);
  });
  return list;
}

function erCountElements(elements) {
  const counts = { Fire: 0, Water: 0, Grass: 0, Electric: 0, Ice: 0, Wind: 0, Rock: 0 };
  (elements || []).forEach((element) => {
    if (counts[element] !== undefined) counts[element] += 1;
  });
  return counts;
}

function erResonances(elements) {
  const counts = erCountElements(elements);
  const unique = Object.keys(counts).filter((key) => counts[key] > 0);
  const active = [];
  if (unique.length === 4 && (elements || []).length >= 4) {
    active.push({
      id: 'canopy',
      pl: 'Ochronny baldachim: +15% odporności na wszystkie żywioły',
      en: 'Protective Canopy: +15% All Elemental RES',
      buffs: {}
    });
  }
  if (counts.Fire >= 2) {
    active.push({ id: 'pyro', pl: 'Pyro: +25% ATK', en: 'Pyro: +25% ATK', buffs: { atkPct: 25 } });
  }
  if (counts.Water >= 2) {
    active.push({ id: 'hydro', pl: 'Hydro: +25% HP', en: 'Hydro: +25% HP', buffs: { hpPct: 25 } });
  }
  if (counts.Ice >= 2) {
    active.push({ id: 'cryo', pl: 'Cryo: +15% szansy kryt.', en: 'Cryo: +15% CRIT Rate', buffs: { critRate: 15 } });
  }
  if (counts.Grass >= 2) {
    const reactors = (counts.Fire > 0 ? 1 : 0) + (counts.Electric > 0 ? 1 : 0) + (counts.Water > 0 ? 1 : 0);
    const em = reactors >= 2 ? 100 : reactors === 1 ? 80 : 50;
    active.push({
      id: 'dendro',
      pl: 'Dendro: +' + em + ' biegłości żywiołów',
      en: 'Dendro: +' + em + ' Elemental Mastery',
      buffs: { em }
    });
  }
  if (counts.Rock >= 2) {
    active.push({
      id: 'geo',
      pl: 'Geo: +15% obrażeń, -20% Geo RES wroga przy tarczy',
      en: 'Geo: +15% DMG, -20% enemy Geo RES while shielded',
      buffs: { dmgPct: 15, resShred: 20 }
    });
  }
  if (counts.Electric >= 2) {
    active.push({
      id: 'electro',
      pl: 'Electro: dodatkowe cząsteczki energii przy reakcjach Electro',
      en: 'Electro: extra energy particles from Electro reactions',
      buffs: {},
      particles: 2
    });
  }
  if (counts.Wind >= 2) {
    active.push({
      id: 'anemo',
      pl: 'Anemo: -5% czasu odnowienia, +10% szybkości ruchu',
      en: 'Anemo: -5% skill CD, +10% movement SPD',
      buffs: {}
    });
  }
  return active;
}

function erResonanceBuffs(resonances) {
  const buffs = { atkPct: 0, flatAtk: 0, hpPct: 0, defPct: 0, dmgPct: 0, critRate: 0, critDmg: 0, em: 0, resShred: 0 };
  (resonances || []).forEach((row) => {
    Object.keys(row.buffs || {}).forEach((key) => {
      buffs[key] = (buffs[key] || 0) + row.buffs[key];
    });
  });
  return buffs;
}

function erEstimate(options) {
  const field = options.field || 'onfield';
  const catchRate = erCatch(field);
  const skillUses = erClamp(Math.round(erNum(options.skillUses, 1)), 1, 3);
  const particles = erClamp(Math.round(erNum(options.particles, 3)), 0, 5);
  const battery = erClamp(Math.round(erNum(options.battery, 0)), 0, 12);
  const refund = Math.max(0, erNum(options.refund, 0));
  const burstCost = Math.max(0, erNum(options.burstCost, 60));
  const resonances = options.resonances || [];
  const electro = resonances.find((row) => row.id === 'electro');
  const electroParticles = electro ? electro.particles || 2 : 0;
  const targetElectro = options.element === 'Electric';

  const skillEnergy = skillUses * particles * erParticleEnergy(true, field) * catchRate;
  const batteryEnergy = battery * erParticleEnergy(true, field) * catchRate;
  const electroEnergy = electroParticles * erParticleEnergy(targetElectro, field) * catchRate;
  const favEnergy = erFavoniusEnergy(options.favonius, field);
  const enemyEnergy = erEnemyEnergy(options.enemy) * catchRate;
  const gained = skillEnergy + batteryEnergy + electroEnergy + favEnergy + enemyEnergy;
  const need = Math.max(0, burstCost - refund);
  const required = gained > 0 ? (need / gained) * 100 : (need > 0 ? 999 : 100);
  const current = erNum(options.currentEr, 100);
  const delta = current - required;
  const rolls = delta / ER_ROLL;
  return {
    skillEnergy,
    batteryEnergy,
    electroEnergy,
    favEnergy,
    enemyEnergy,
    gained,
    need,
    required,
    current,
    delta,
    rolls,
    ok: current + 1e-6 >= required,
    catchRate
  };
}

function erMateFromState(mate, roster) {
  if (!mate || mate.source === 'none') return null;
  if (mate.source === 'showcase') {
    const found = roster.find((entry) => String(entry.avatarId) === String(mate.avatarId));
    if (!found) return null;
    return { element: found.element, favonius: Boolean(mate.favonius || found.favonius), name: found.name };
  }
  return { element: mate.element, favonius: Boolean(mate.favonius), name: mate.element };
}

function erSelect(options, value, onChange) {
  const select = document.createElement('select');
  options.forEach(([id, label]) => {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = label;
    select.append(option);
  });
  select.value = value;
  select.addEventListener('change', () => onChange(select.value));
  return select;
}

function erNumber(value, min, max, step, onChange) {
  const field = document.createElement('input');
  field.type = 'number';
  field.min = String(min);
  field.max = String(max);
  field.step = String(step);
  field.value = String(value);
  field.addEventListener('change', () => onChange(Number(field.value)));
  return field;
}

function erSendToWhatIf(avatarId, resonances) {
  if (typeof whatif === 'undefined') return;
  const buffs = erResonanceBuffs(resonances);
  Object.keys(whatif.buffs).forEach((key) => { whatif.buffs[key] = 0; });
  Object.keys(buffs).forEach((key) => {
    if (whatif.buffs[key] !== undefined) whatif.buffs[key] = buffs[key];
  });
  if (typeof whatifOpen === 'function') whatifOpen(avatarId);
}

function erFillResults(box, estimate, resonances, target) {
  box.replaceChildren();
  const status = el('div', 'panel');
  status.append(el('h5', '', erText('Wymagane ER%', 'Required ER%')));
  status.append(statRow(erText('Szacowane wymagane ER%', 'Estimated Required ER%'), estimate.required.toFixed(1) + '%'));
  status.append(statRow(erText('Aktualne ER% z Enka', 'Current Enka ER%'), estimate.current.toFixed(1) + '%'));
  const badge = el('div', 'er-status ' + (estimate.ok ? 'er-ok' : 'er-short'));
  if (estimate.ok) {
    badge.append(icon('check'), document.createTextNode(' ' + erText('OK / Nadwyżka', 'OK / Surplus')));
  } else {
    badge.append(icon('x'), document.createTextNode(' ' + erText('Brakuje ', 'Missing ') + Math.abs(estimate.delta).toFixed(1) + erText('% ER', '% ER')));
  }
  status.append(badge);
  const rolls = Math.abs(estimate.rolls);
  status.append(el('div', 'item-meta', estimate.ok
    ? erText('Nadwyżka ok. ', 'Surplus of about ') + rolls.toFixed(1) + erText(' średnich rzutów ER 5★ (1 rzut = 5.5%).', ' average 5★ ER rolls (1 roll = 5.5%).')
    : erText('Brakuje ok. ', 'Short by about ') + rolls.toFixed(1) + erText(' średnich rzutów ER 5★ (1 rzut = 5.5%).', ' average 5★ ER rolls (1 roll = 5.5%).')));
  status.append(el('div', 'item-meta', erText(
    'Energia na rotację przy 100% ER: ' + estimate.gained.toFixed(1) + '. Cel buildu: ' + (target || 100) + '% ER.',
    'Energy per rotation at 100% ER: ' + estimate.gained.toFixed(1) + '. Build target: ' + (target || 100) + '% ER.'
  )));
  box.append(status);

  const reso = el('div', 'panel');
  reso.append(el('h5', '', erText('Aktywne rezonanse żywiołów', 'Active Elemental Resonances')));
  if (!resonances.length) {
    reso.append(el('p', 'item-meta', erText(
      'Dodaj sojuszników, żeby policzyć rezonanse. Pełna drużyna to 4 postacie.',
      'Add teammates to compute resonances. A full party has 4 characters.'
    )));
  } else {
    resonances.forEach((row) => {
      const line = el('div', 'er-reso');
      line.append(icon('sparkles'), document.createTextNode(' ' + erText(row.pl, row.en)));
      reso.append(line);
    });
  }
  const send = el('button', 'action-button');
  send.type = 'button';
  send.append(icon('trending-up'), document.createTextNode(erText('Wyślij rezonanse drużyny do What-If', 'Send team resonances to What-If')));
  send.addEventListener('click', () => erSendToWhatIf(er.avatarId, resonances));
  reso.append(send);
  box.append(reso);
}

async function renderErCalc() {
  const seq = ++er.seq;
  hub.title.textContent = erText('Kalkulator ER% i drużyny', 'ER% & Team Synergy');
  const wrapper = el('div', 'tool tool-wide');
  wrapper.append(el('p', 'hub-intro', erText(
    'Policz wymagane ER% dla rotacji i zobacz rezonanse drużyny. Aktualne ER pochodzi z gabloty Enka, a koszt burstu z księgi postaci, gdy jest dostępny.',
    'Estimate required ER% for a rotation and inspect team resonances. Current ER comes from the Enka showcase, and burst cost comes from the character codex when available.'
  )));

  if (!state.last || !state.last.data || !(state.last.data.avatarInfoList || []).length) {
    wrapper.append(el('p', 'hub-intro', erText(
      'Najpierw wyszukaj gracza z publiczną gablotą.',
      'Search a player with a public showcase first.'
    )));
    hub.body.replaceChildren(wrapper);
    return;
  }

  const store = state.last.store;
  const roster = erRoster(state.last.data, store);
  if (!roster.some((entry) => String(entry.avatarId) === String(er.avatarId))) {
    er.avatarId = roster[0].avatarId;
    er.costTouched = false;
    er.favoniusTouched = false;
  }
  const current = roster.find((entry) => String(entry.avatarId) === String(er.avatarId)) || roster[0];
  const buildEr = erBuildTarget(current, store);

  const controls = el('div', 'panel');
  controls.append(el('h5', '', erText('Postać i koszt burstu', 'Character and burst cost')));
  const charRow = el('div', 'tool-row');
  charRow.append(el('span', 'tool-name', erText('Postać', 'Character')));
  charRow.append(erSelect(roster.map((entry) => [String(entry.avatarId), entry.name]), String(current.avatarId), (value) => {
    er.avatarId = Number(value);
    er.costTouched = false;
    er.favoniusTouched = false;
    renderErCalc();
  }));
  controls.append(charRow);
  const elementNames = { Fire: ['Pyro', 'Pyro'], Water: ['Hydro', 'Hydro'], Grass: ['Dendro', 'Dendro'], Electric: ['Electro', 'Electro'], Ice: ['Cryo', 'Cryo'], Wind: ['Anemo', 'Anemo'], Rock: ['Geo', 'Geo'] };
  const elementLabel = current.element && elementNames[current.element] ? erText(elementNames[current.element][0], elementNames[current.element][1]) : (current.element || '–');
  controls.append(statRow(erText('Żywioł', 'Element'), elementLabel));
  controls.append(statRow(erText('Aktualne ER%', 'Current ER%'), current.er.toFixed(1) + '%'));
  controls.append(statRow(erText('Cel ER% z buildu', 'Build ER% target'), buildEr + '%'));

  const costRow = el('div', 'tool-row');
  costRow.append(el('span', 'tool-name', erText('Koszt energii burstu', 'Burst energy cost')));
  costRow.append(erSelect(ER_COSTS.map((cost) => [String(cost), String(cost)]), String(ER_COSTS.includes(er.burstCost) ? er.burstCost : 60), (value) => {
    er.burstCost = Number(value);
    er.costTouched = true;
    renderErCalc();
  }));
  controls.append(costRow);
  wrapper.append(controls);

  const team = el('div', 'panel');
  team.append(el('h5', '', erText('Sojusznicy (do 3)', 'Teammates (up to 3)')));
  er.mates.forEach((mate, index) => {
    const row = el('div', 'er-mate');
    row.append(el('span', 'tool-name', erText('Sojusznik ', 'Teammate ') + (index + 1)));
    const sourceOptions = [['none', erText('Brak', 'None')], ['element', erText('Żywioł ręcznie', 'Element by hand')]]
      .concat(roster.filter((entry) => String(entry.avatarId) !== String(current.avatarId)).map((entry) => ['id:' + entry.avatarId, entry.name]));
    const sourceValue = mate.source === 'showcase' ? 'id:' + mate.avatarId : mate.source;
    row.append(erSelect(sourceOptions, sourceValue, (value) => {
      if (value === 'none' || value === 'element') {
        mate.source = value;
        mate.avatarId = null;
      } else {
        mate.source = 'showcase';
        mate.avatarId = Number(value.slice(3));
        const found = roster.find((entry) => String(entry.avatarId) === String(mate.avatarId));
        if (found) {
          mate.element = found.element;
          mate.favonius = found.favonius;
        }
      }
      er.favoniusTouched = false;
      renderErCalc();
    }));
    if (mate.source === 'element') {
      row.append(erSelect(ER_ELEMENTS.map(([id, pl, en]) => [id, erText(pl, en)]), mate.element, (value) => {
        mate.element = value;
        renderErCalc();
      }));
    }
    if (mate.source !== 'none') {
      const fav = el('label', 'plan-char');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = Boolean(mate.favonius);
      box.addEventListener('change', () => {
        mate.favonius = box.checked;
        er.favoniusTouched = false;
        renderErCalc();
      });
      fav.append(box, el('span', '', erText('Favonius', 'Favonius')));
      row.append(fav);
    }
    team.append(row);
  });
  wrapper.append(team);

  const resolvedMates = er.mates.map((mate) => erMateFromState(mate, roster)).filter(Boolean);
  if (!er.favoniusTouched) {
    er.favonius = erClamp(resolvedMates.filter((mate) => mate.favonius).length + (current.favonius ? 1 : 0), 0, 4);
  }

  const rotation = el('div', 'panel');
  rotation.append(el('h5', '', erText('Rotacja', 'Rotation')));
  const addNum = (label, value, min, max, step, apply) => {
    const row = el('div', 'tool-row');
    row.append(el('span', 'tool-name', label));
    row.append(erNumber(value, min, max, step, (next) => {
      apply(next);
      renderErCalc();
    }));
    rotation.append(row);
  };
  addNum(erText('Długość rotacji (s)', 'Rotation length (s)'), er.rotation, 15, 25, 1, (value) => {
    er.rotation = erClamp(Math.round(erNum(value, 20)), 15, 25);
  });
  addNum(erText('Użycia skillu na rotację', 'Skill uses per rotation'), er.skillUses, 1, 3, 1, (value) => {
    er.skillUses = erClamp(Math.round(erNum(value, 1)), 1, 3);
  });
  addNum(erText('Cząsteczki ze skillu', 'Skill particle count'), er.particles, 0, 5, 1, (value) => {
    er.particles = erClamp(Math.round(erNum(value, 3)), 0, 5);
  });
  const fieldRow = el('div', 'tool-row');
  fieldRow.append(el('span', 'tool-name', erText('Czas na polu', 'On-field share')));
  fieldRow.append(erSelect(ER_FIELD.map(([id, pl, en]) => [id, erText(pl, en)]), er.field, (value) => {
    er.field = value;
    renderErCalc();
  }));
  rotation.append(fieldRow);
  addNum(erText('Cząsteczki baterii tego samego żywiołu', 'Same-element battery particles'), er.battery, 0, 12, 1, (value) => {
    er.battery = erClamp(Math.round(erNum(value, 0)), 0, 12);
  });
  addNum(erText('Proce Favonius na rotację', 'Favonius procs per rotation'), er.favonius, 0, 4, 1, (value) => {
    er.favonius = erClamp(Math.round(erNum(value, 0)), 0, 4);
    er.favoniusTouched = true;
  });
  const enemyRow = el('div', 'tool-row');
  enemyRow.append(el('span', 'tool-name', erText('Profil energii wroga', 'Enemy energy profile')));
  enemyRow.append(erSelect(ER_ENEMY.map(([id, pl, en]) => [id, erText(pl, en)]), er.enemy, (value) => {
    er.enemy = value;
    renderErCalc();
  }));
  rotation.append(enemyRow);
  addNum(erText('Płaski zwrot energii', 'Flat energy refund'), er.refund, 0, 90, 1, (value) => {
    er.refund = Math.max(0, erNum(value, 0));
  });
  wrapper.append(rotation);

  const results = el('div', 'er-results');
  const loading = el('p', 'hint', erText('Odczyt kosztu burstu...', 'Reading burst cost...'));
  wrapper.append(loading, results);
  hub.body.replaceChildren(wrapper);

  if (!er.costTouched && typeof loadCodex === 'function') {
    const cached = typeof codexCache !== 'undefined' && codexCache.get(String(current.avatarId));
    const data = cached || await loadCodex(current.avatarId);
    if (seq !== er.seq) return;
    const cost = erBurstCost(data);
    if (cost > 0 && cost !== er.burstCost) {
      er.burstCost = cost;
      renderErCalc();
      return;
    }
    if (cost > 0) er.burstCost = cost;
  }
  if (seq !== er.seq) return;
  loading.remove();

  const elements = erPartyElements(current.element, resolvedMates);
  const resonances = erResonances(elements);
  const estimate = erEstimate({
    field: er.field,
    skillUses: er.skillUses,
    particles: er.particles,
    battery: er.battery,
    favonius: er.favonius,
    enemy: er.enemy,
    refund: er.refund,
    burstCost: er.burstCost,
    currentEr: current.er,
    element: current.element,
    resonances
  });
  erFillResults(results, estimate, resonances, buildEr);
}

if (typeof closeHub === 'function') {
  const erBaseClose = closeHub;
  closeHub = function () {
    er.seq += 1;
    erBaseClose();
  };
}
