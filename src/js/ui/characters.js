/* Lista postaci z gabloty oraz panele szczegółów wybranej postaci. */
function findDetails(data, avatarId) {
  const list = data.avatarInfoList || [];
  return list.find((item) => String(item.avatarId) === String(avatarId)) || null;
}

function selectCharacter(id) {
  state.selectedId = id;
  result.querySelectorAll('.character').forEach((node) => {
    node.classList.toggle('selected', node.dataset.avatarId === String(id));
  });
  renderDetail();
}

function replaceDetailNode(oldNode, newNode) {
  if (!oldNode || !newNode) return;
  if (typeof oldNode.replaceWith === 'function') {
    oldNode.replaceWith(newNode);
    return;
  }
  if (oldNode.parentNode && typeof oldNode.before === 'function') {
    oldNode.before(newNode);
    oldNode.remove();
  }
}

function currentDetailContext() {
  if (!state.last || state.selectedId === null || state.selectedId === undefined || !state.detailBox) return null;
  const details = findDetails(state.last.data, state.selectedId);
  if (!details) return null;
  const store = state.last.store;
  const character = typeof resolveCharacter === 'function'
    ? resolveCharacter(store, details.avatarId, details.skillDepotId)
    : (store.characters ? store.characters[details.avatarId] : null);
  return { details, store, character };
}

function targetFieldKeys() {
  const fields = ['critRate', 'critDmg', 'er'];
  if (state.targets.em !== undefined) fields.push('em');
  if (state.targets.hp !== undefined) fields.push('hp');
  if (state.targets.atk !== undefined) fields.push('atk');
  if (state.targets.def !== undefined) fields.push('def');
  return fields;
}

function syncModeToggles() {
  if (!state.detailBox || typeof state.detailBox.querySelectorAll !== 'function') return;
  state.detailBox.querySelectorAll('[data-mode]').forEach((button) => {
    button.classList.toggle('on', typeof buildMode === 'function' && buildMode() === button.dataset.mode);
  });
}

function syncRvToggles() {
  if (!state.detailBox || typeof state.detailBox.querySelectorAll !== 'function') return;
  state.detailBox.querySelectorAll('[data-rv]').forEach((button) => {
    button.classList.toggle('on', state.rvStats.includes(button.dataset.rv));
  });
}

function syncTargetInputs() {
  const panel = state.detailBox && state.detailBox.querySelector('.targets-panel');
  if (!panel || typeof panel.querySelectorAll !== 'function') return false;
  const inputs = Array.from(panel.querySelectorAll('.target-input'));
  const keys = targetFieldKeys();
  if (inputs.map((input) => input.dataset.target).join() !== keys.join()) return false;
  inputs.forEach((input) => {
    if (typeof document !== 'undefined' && document.activeElement === input) return;
    const key = input.dataset.target;
    input.value = String(state.targets[key] !== undefined ? state.targets[key] : 0);
  });
  return true;
}

function refreshShowcaseBuild(details, character, store) {
  const card = state.detailBox && state.detailBox.querySelector('.sc');
  if (!card || typeof getArtifacts !== 'function' || typeof artifactRv !== 'function') return;
  const pieces = getArtifacts(details.equipList || []);
  const rows = typeof card.querySelectorAll === 'function' ? Array.from(card.querySelectorAll('.sc-art')) : [];
  if (!pieces.length || rows.length !== pieces.length) return;
  const scores = pieces.map((item) => artifactRv(item.flat));
  const top = Math.max(...scores);
  const bottom = Math.min(...scores);
  const ranked = pieces.length >= 3 && top > bottom;
  const wanted = typeof showcaseWantedProps === 'function' ? showcaseWantedProps(character, store) : new Set(state.rvStats || []);
  rows.forEach((row, position) => {
    if (typeof row.querySelectorAll === 'function') {
      row.querySelectorAll('.sc-tag').forEach((tag) => tag.remove());
    }
    row.classList.remove('best');
    row.classList.remove('weak');
    if (ranked && scores[position] === top) {
      row.classList.add('best');
      row.append(el('span', 'sc-tag', typeof showcaseText === 'function' ? showcaseText('Najlepszy', 'Best') : 'Best'));
    } else if (ranked && scores[position] === bottom) {
      row.classList.add('weak');
      row.append(el('span', 'sc-tag', typeof showcaseText === 'function' ? showcaseText('Do poprawy', 'Weakest') : 'Weakest'));
    }
    const rv = row.querySelector('.sc-rv');
    if (rv) rv.textContent = 'RV ' + scores[position].toFixed(0) + '%';
    const subs = pieces[position].flat.reliquarySubstats || [];
    const cells = typeof row.querySelectorAll === 'function' ? Array.from(row.querySelectorAll('.sc-sub')) : [];
    cells.forEach((cell, index) => {
      const stat = typeof statLine === 'function' ? statLine(subs[index]) : null;
      if (!stat || !stat.prop) return;
      cell.className = 'sc-sub' + (typeof showcaseSubClass === 'function' ? showcaseSubClass(stat.prop, wanted) : '');
    });
  });
}

function captureBuildFocus() {
  const node = typeof document !== 'undefined' ? document.activeElement : null;
  if (!node || node === document.body) return null;
  return {
    node,
    target: node.dataset && node.dataset.target,
    rv: node.dataset && node.dataset.rv,
    mode: node.dataset && node.dataset.mode,
    start: typeof node.selectionStart === 'number' ? node.selectionStart : null,
    end: typeof node.selectionEnd === 'number' ? node.selectionEnd : null
  };
}

function restoreBuildFocus(snap) {
  if (!snap || !state.detailBox) return;
  if (snap.node && snap.node.isConnected !== false && document.activeElement === snap.node) return;
  let next = null;
  if (snap.node && snap.node.isConnected) next = snap.node;
  else if (snap.target) next = state.detailBox.querySelector('.target-input[data-target="' + snap.target + '"]');
  else if (snap.rv) next = state.detailBox.querySelector('[data-rv="' + snap.rv + '"]');
  else if (snap.mode) next = state.detailBox.querySelector('[data-mode="' + snap.mode + '"]');
  if (!next || typeof next.focus !== 'function') return;
  next.focus({ preventScroll: true });
  if (snap.start !== null && typeof next.setSelectionRange === 'function') {
    try { next.setSelectionRange(snap.start, snap.end); } catch (error) { /* number inputs may reject caret restore */ }
  }
}

function refreshBuildPanels() {
  const focusSnap = captureBuildFocus();
  const scrollX = typeof window !== 'undefined' ? window.scrollX || 0 : 0;
  const scrollY = typeof window !== 'undefined' ? window.scrollY || 0 : 0;
  if (typeof syncBuildAwareState === 'function') syncBuildAwareState();
  const ctx = currentDetailContext();
  if (!ctx || !state.detailBox.querySelector('.detail')) {
    renderDetail();
    restoreBuildFocus(focusSnap);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo(scrollX, scrollY);
    return;
  }

  const stats = state.detailBox.querySelector('.stats-panel');
  if (stats) replaceDetailNode(stats, buildStatsPanel(ctx.details));

  if (!syncTargetInputs()) {
    const targets = state.detailBox.querySelector('.targets-panel');
    if (targets) replaceDetailNode(targets, buildTargetsPanel());
  }

  syncModeToggles();
  syncRvToggles();

  const artifactsGrid = state.detailBox.querySelector('.artifacts');
  const artifactsPanel = artifactsGrid && typeof artifactsGrid.closest === 'function'
    ? artifactsGrid.closest('.panel')
    : (artifactsGrid ? artifactsGrid.parentNode : null);
  if (artifactsPanel && typeof buildArtifacts === 'function') {
    const nextArtifacts = buildArtifacts(ctx.details.equipList || [], ctx.store);
    if (nextArtifacts) replaceDetailNode(artifactsPanel, nextArtifacts);
  }

  const advice = state.detailBox.querySelector('.advice');
  if (advice && typeof buildAdvicePanel === 'function') {
    const nextAdvice = buildAdvicePanel(ctx.character, ctx.store, ctx.details);
    if (nextAdvice) replaceDetailNode(advice, nextAdvice);
  }

  refreshShowcaseBuild(ctx.details, ctx.character, ctx.store);
  restoreBuildFocus(focusSnap);
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo(scrollX, scrollY);
}

function buildCharacters(data, store) {
  const info = data.playerInfo;
  const avatars = info.showAvatarInfoList || [];
  if (!avatars.length) return null;
  const wrapper = el('section');
  wrapper.append(el('h3', 'section-title', t('characters')));
  const list = el('div', 'characters');

  if (avatars.length > 4) {
    const filter = document.createElement('input');
    filter.type = 'search';
    filter.className = 'character-filter';
    filter.placeholder = t('filterPlaceholder');
    filter.addEventListener('input', () => {
      const query = filter.value.trim().toLowerCase();
      list.querySelectorAll('.character').forEach((node) => {
        node.hidden = query !== '' && !node.dataset.search.includes(query);
      });
    });
    wrapper.append(filter);
  }

  avatars.forEach((avatar) => {
    const character = store.characters[avatar.avatarId];
    const card = el('button', 'character ' + getRarityClass(character));
    card.type = 'button';
    card.dataset.avatarId = String(avatar.avatarId);
    if (String(avatar.avatarId) === String(state.selectedId)) card.classList.add('selected');

    const name = getCharacterName(character, store);
    card.dataset.search = (name + ' ' + (character && character.Element ? character.Element : '')).toLowerCase();
    card.append(createImage(getCharacterIcon(character, avatar.costumeId), name));
    card.append(el('div', 'name', name));
    let meta = 'Lv. ' + avatar.level;
    if (info.isShowAvatarTalent) meta += ' · C' + (avatar.talentLevel || 0);
    const metaRow = el('div', 'meta');
    metaRow.append(elementIcon(character && character.Element), document.createTextNode(meta));
    card.append(metaRow);

    card.addEventListener('click', () => selectCharacter(avatar.avatarId));
    list.append(card);
  });

  wrapper.append(list);
  return wrapper;
}

function getStatLines(details) {
  const props = details.fightPropMap || {};
  const lines = [
    { name: t('hp'), text: String(Math.round(props[2000] || 0)) },
    { name: t('atk'), text: String(Math.round(props[2001] || 0)) },
    { name: t('def'), text: String(Math.round(props[2002] || 0)) },
    { key: 'em', name: t('em'), number: props[28] || 0, suffix: '' },
    { key: 'critRate', name: t('critRate'), number: (props[20] || 0) * 100 },
    { key: 'critDmg', name: t('critDmg'), number: (props[22] || 0) * 100 },
    { key: 'er', name: t('er'), number: (props[23] || 0) * 100 }
  ];
  if (state.targets.hp) lines.push({ key: 'hp', name: t('hpPercent'), number: (props[3] || 0) * 100 });
  if (state.targets.atk) lines.push({ key: 'atk', name: t('atkPercent'), number: (props[6] || 0) * 100 });
  if (state.targets.def) lines.push({ key: 'def', name: t('defPercent'), number: (props[9] || 0) * 100 });
  if (props[26]) lines.push({ name: t('healing'), number: props[26] * 100 });

  let bestKey = null;
  Object.keys(DMG_PROPS).forEach((key) => {
    if ((props[key] || 0) > 0 && (bestKey === null || props[key] > props[bestKey])) bestKey = key;
  });
  if (bestKey !== null) lines.push({ name: propName(DMG_PROPS[bestKey]), number: props[bestKey] * 100 });

  lines.forEach((line) => {
    if (line.text === undefined) line.text = line.suffix === '' ? String(Math.round(line.number)) : line.number.toFixed(1) + '%';
  });
  return lines;
}

function buildModeToggle() {
  const wrap = el('div', 'build-mode');
  wrap.append(el('div', 'item-meta', t('buildMode')));
  const row = el('div', 'rv-toggles');
  [['auto', t('buildModeAuto')], ['custom', t('buildModeCustom')]].forEach(([mode, label]) => {
    const button = el('button', 'rv-toggle' + (buildMode() === mode ? ' on' : ''), label);
    button.type = 'button';
    button.dataset.mode = mode;
    button.addEventListener('click', () => {
      if (mode === 'custom') {
        setBuildMode('custom');
        rememberCustomStats();
      } else {
        setBuildMode('auto');
      }
      refreshBuildPanels();
    });
    row.append(button);
  });
  wrap.append(row, el('div', 'item-meta', t('buildModeHint')));
  return wrap;
}

function buildStatsPanel(details) {
  const panel = el('div', 'panel stats-panel');
  panel.append(el('h5', '', t('stats')));
  getStatLines(details).forEach((line) => {
    if (line.key && state.targets[line.key] !== undefined) {
      panel.append(progressRow(line.name, line.number, state.targets[line.key], line.suffix));
    } else {
      panel.append(statRow(line.name, line.text));
    }
  });
  return panel;
}

function buildTargetsPanel() {
  const panel = el('div', 'panel targets-panel');
  panel.append(el('h5', '', t('targets')));
  panel.append(buildModeToggle());
  const fields = [['critRate', 'critRate', '%'], ['critDmg', 'critDmg', '%'], ['er', 'er', '%']];
  if (state.targets.em !== undefined) fields.push(['em', 'em', '']);
  if (state.targets.hp !== undefined) fields.push(['hp', 'hpPercent', '%']);
  if (state.targets.atk !== undefined) fields.push(['atk', 'atkPercent', '%']);
  if (state.targets.def !== undefined) fields.push(['def', 'defPercent', '%']);
  fields.forEach(([key, label, unit]) => {
    const row = el('label', 'target-row');
    row.append(el('span', 'stat-name', t(label) + (unit ? ' (' + unit + ')' : '')));
    const field = document.createElement('input');
    field.type = 'number';
    field.min = '0';
    field.max = '9999';
    field.className = 'target-input';
    field.dataset.target = key;
    field.value = String(state.targets[key] !== undefined ? state.targets[key] : 0);
    field.addEventListener('change', () => {
      const value = Math.min(9999, Math.max(0, Number(field.value) || 0));
      switchToCustomMode();
      state.targets[key] = value;
      rememberCustomStats();
      refreshBuildPanels();
    });
    row.append(field);
    panel.append(row);
  });
  return panel;
}

function buildRvPanel() {
  const panel = el('div', 'panel rv-panel');
  panel.append(el('h5', '', t('rvTitle')));
  panel.append(buildModeToggle());
  const list = el('div', 'rv-toggles');
  Object.keys(MAX_ROLLS).forEach((prop) => {
    const button = el('button', 'rv-toggle', propName(prop));
    button.type = 'button';
    button.dataset.rv = prop;
    if (state.rvStats.includes(prop)) button.classList.add('on');
    button.addEventListener('click', () => {
      switchToCustomMode();
      state.rvStats = state.rvStats.includes(prop)
        ? state.rvStats.filter((item) => item !== prop)
        : state.rvStats.concat(prop);
      rememberCustomStats();
      refreshBuildPanels();
    });
    list.append(button);
  });
  panel.append(list, el('div', 'item-meta', t('rvHint')));
  return panel;
}

function buildExtrasPanel(details, character) {
  const panel = el('div', 'panel extras-panel');
  panel.append(el('h5', '', t('talents')));
  const order = character && character.SkillOrder ? character.SkillOrder : [];
  const levels = details.skillLevelMap || {};
  const extra = details.proudSkillExtraLevelMap || {};
  const proud = (character && character.ProudMap) || {};
  const values = order.slice(0, 3).map((id) => {
    const base = levels[id];
    if (base === undefined) return '-';
    const bonus = extra[proud[id]] || 0;
    return bonus ? base + ' (+' + bonus + ')' : String(base);
  });
  if (values.length) panel.append(statRow(t('talentsValue'), values.join(' / ')));
  panel.append(statRow(t('constellations'), (details.talentIdList || []).length));
  const friendship = details.fetterInfo && details.fetterInfo.expLevel;
  if (friendship) panel.append(statRow(t('friendship'), friendship));
  return panel;
}
