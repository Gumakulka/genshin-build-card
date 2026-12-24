/* Kalkulator What-If: aktualne statystyki z gabloty, bilans CRIT, zysk z następnego rzutu substatu i piaskownica buffów. */
const WHATIF_ROLLS = [
  { id: 'critRate', pl: 'Szansa kryt.', en: 'CRIT Rate', apply: (stats) => { stats.critRate += 0.033; } },
  { id: 'critDmg', pl: 'Obrażenia kryt.', en: 'CRIT DMG', apply: (stats) => { stats.critDmg += 0.066; } },
  { id: 'atkPct', pl: 'ATK%', en: 'ATK%', apply: (stats) => { stats.atk += stats.baseAtk * 0.05; } },
  { id: 'hpPct', pl: 'HP%', en: 'HP%', apply: (stats) => { stats.hp += stats.baseHp * 0.05; } },
  { id: 'defPct', pl: 'DEF%', en: 'DEF%', apply: (stats) => { stats.def += stats.baseDef * 0.062; } },
  { id: 'em', pl: 'Biegłość żywiołów', en: 'Elemental Mastery', apply: (stats) => { stats.em += 19.8; } }
];
const WHATIF_REACTIONS = [
  ['none', 'Brak', 'None'],
  ['vape15', 'Odparowanie 1.5×', 'Vaporize 1.5×'],
  ['vape20', 'Odparowanie 2.0×', 'Vaporize 2.0×'],
  ['melt15', 'Stopienie 1.5×', 'Melt 1.5×'],
  ['melt20', 'Stopienie 2.0×', 'Melt 2.0×'],
  ['aggravate', 'Wzmożenie', 'Aggravate'],
  ['spread', 'Rozprzestrzenienie', 'Spread']
];
const WHATIF_SCALING = ['ATK', 'HP', 'DEF', 'EM'];
const WHATIF_DMG_PROP = {
  Fire: 40, Electric: 41, Water: 42, Grass: 43, Wind: 44, Rock: 45, Ice: 46
};
const WHATIF_LEVEL_MULT = {
  1: 17.165605, 20: 80.584775, 40: 207.382042, 50: 323.601593,
  60: 492.884888, 70: 765.640259, 80: 1077.443542, 90: 1446.853458, 100: 1674.8092
};
const WHATIF_BUFFS = [
  ['atkPct', 'ATK%', 'ATK%'],
  ['flatAtk', 'Płaski ATK', 'Flat ATK'],
  ['hpPct', 'HP%', 'HP%'],
  ['defPct', 'DEF%', 'DEF%'],
  ['dmgPct', 'Bonus obr.', 'DMG%'],
  ['critRate', 'Szansa kryt.', 'CRIT Rate'],
  ['critDmg', 'Obrażenia kryt.', 'CRIT DMG'],
  ['em', 'Biegłość', 'EM'],
  ['resShred', 'Redukcja RES %', 'RES Shred %']
];

const whatif = {
  avatarId: null,
  scaling: 'auto',
  reaction: 'none',
  enemyLevel: 90,
  enemyRes: 10,
  talentMv: 1,
  talentKey: 'norm',
  seq: 0,
  buffs: { atkPct: 0, flatAtk: 0, hpPct: 0, defPct: 0, dmgPct: 0, critRate: 0, critDmg: 0, em: 0, resShred: 0 }
};

function whatifText(pl, en) {
  return state.lang === 'pl' ? pl : en;
}

function whatifClamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function whatifNum(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function whatifLevelMult(level) {
  const lv = whatifClamp(Math.round(whatifNum(level, 90)), 1, 100);
  if (WHATIF_LEVEL_MULT[lv]) return WHATIF_LEVEL_MULT[lv];
  const keys = Object.keys(WHATIF_LEVEL_MULT).map(Number).sort((a, b) => a - b);
  let low = keys[0];
  let high = keys[keys.length - 1];
  for (let index = 0; index < keys.length; index += 1) {
    if (keys[index] <= lv) low = keys[index];
    if (keys[index] >= lv) {
      high = keys[index];
      break;
    }
  }
  if (low === high) return WHATIF_LEVEL_MULT[low];
  const t = (lv - low) / (high - low);
  return WHATIF_LEVEL_MULT[low] + (WHATIF_LEVEL_MULT[high] - WHATIF_LEVEL_MULT[low]) * t;
}

function whatifCopyStats(stats) {
  return {
    level: stats.level,
    baseHp: stats.baseHp,
    baseAtk: stats.baseAtk,
    baseDef: stats.baseDef,
    hp: stats.hp,
    atk: stats.atk,
    def: stats.def,
    critRate: stats.critRate,
    critDmg: stats.critDmg,
    em: stats.em,
    er: stats.er,
    dmgBonus: stats.dmgBonus
  };
}

function whatifReadStats(details, character) {
  const props = (details && details.fightPropMap) || {};
  const level = Number(details && details.propMap && details.propMap['4001'] && details.propMap['4001'].val) || 90;
  const hpPct = whatifNum(props[3], 0);
  const atkPct = whatifNum(props[6], 0);
  const defPct = whatifNum(props[9], 0);
  const hp = whatifNum(props[2000], 0);
  const atk = whatifNum(props[2001], 0);
  const def = whatifNum(props[2002], 0);
  const baseHp = whatifNum(props[1], hp / Math.max(0.01, 1 + hpPct));
  const baseAtk = whatifNum(props[4], atk / Math.max(0.01, 1 + atkPct));
  const baseDef = whatifNum(props[7], def / Math.max(0.01, 1 + defPct));
  const element = character && character.Element;
  const dmgId = WHATIF_DMG_PROP[element];
  let dmgBonus = dmgId ? whatifNum(props[dmgId], 0) : 0;
  if (!dmgBonus) dmgBonus = whatifNum(props[30], 0);
  if (!dmgBonus) {
    [40, 41, 42, 43, 44, 45, 46].forEach((id) => {
      if (whatifNum(props[id], 0) > dmgBonus) dmgBonus = whatifNum(props[id], 0);
    });
  }
  return {
    level,
    baseHp,
    baseAtk,
    baseDef,
    hp,
    atk,
    def,
    critRate: whatifNum(props[20], 0.05),
    critDmg: whatifNum(props[22], 0.5),
    em: whatifNum(props[28], 0),
    er: whatifNum(props[23], 1),
    dmgBonus
  };
}

function whatifDetectScaling(build) {
  if (!build) return 'ATK';
  const score = { ATK: 0, HP: 0, DEF: 0, EM: 0 };
  const add = (tokens, weight) => {
    (tokens || []).forEach((token) => {
      if (token === 'AT') score.ATK += weight;
      if (token === 'HP') score.HP += weight;
      if (token === 'DF') score.DEF += weight;
      if (token === 'EM') score.EM += weight;
    });
  };
  add(build.sands, 3);
  add(build.goblet, 2);
  add(build.circlet, 2);
  add((build.substats || []).slice(0, 3), 1);
  let best = 'ATK';
  WHATIF_SCALING.forEach((key) => {
    if (score[key] > score[best]) best = key;
  });
  return best;
}

function whatifActiveBuild(character, store, details) {
  if (typeof resolveActiveBuild === 'function' && character) {
    const active = resolveActiveBuild(character, store, details);
    if (active && active.build) return active.build;
  }
  if (typeof hubFindBuild === 'function' && character) return hubFindBuild(character, store, details);
  return null;
}

function whatifScalingStat(stats, scaling) {
  if (scaling === 'HP') return stats.hp;
  if (scaling === 'DEF') return stats.def;
  if (scaling === 'EM') return stats.em;
  return stats.atk;
}

function whatifResMult(res) {
  if (res < 0) return 1 - res / 2;
  if (res < 0.75) return 1 - res;
  return 1 / (1 + 4 * res);
}

function whatifDefMult(charLevel, enemyLevel, shred) {
  const ignore = whatifClamp(whatifNum(shred, 0), 0, 0.9);
  return (charLevel + 100) / ((charLevel + 100) + (enemyLevel + 100) * (1 - ignore));
}

function whatifReaction(stats, reaction) {
  const em = Math.max(0, stats.em);
  if (reaction === 'vape15' || reaction === 'melt15') {
    return { amp: 1.5 * (1 + (2.78 * em) / (em + 1400)), additive: 0 };
  }
  if (reaction === 'vape20' || reaction === 'melt20') {
    return { amp: 2 * (1 + (2.78 * em) / (em + 1400)), additive: 0 };
  }
  if (reaction === 'aggravate' || reaction === 'spread') {
    const coeff = reaction === 'spread' ? 1.25 : 1.15;
    return { amp: 1, additive: whatifLevelMult(stats.level) * coeff * (1 + (5 * em) / (em + 1200)) };
  }
  return { amp: 1, additive: 0 };
}

function whatifDamage(stats, options) {
  const scaling = options.scaling || 'ATK';
  const mv = whatifNum(options.mv, 1);
  const enemyLevel = whatifNum(options.enemyLevel, 90);
  const enemyRes = whatifNum(options.enemyRes, 0.1) - whatifNum(options.resShred, 0);
  const reaction = whatifReaction(stats, options.reaction || 'none');
  const talent = whatifScalingStat(stats, scaling) * mv + reaction.additive;
  const raw = talent * (1 + stats.dmgBonus) * whatifDefMult(stats.level, enemyLevel, options.defShred) * whatifResMult(enemyRes) * reaction.amp;
  const critRate = whatifClamp(stats.critRate, 0, 1);
  const critMult = 1 + critRate * stats.critDmg;
  return {
    nonCrit: raw,
    crit: raw * (1 + stats.critDmg),
    avg: raw * critMult,
    critMult
  };
}

function whatifCritRatio(stats) {
  const cr = Math.max(0, stats.critRate);
  const cd = Math.max(0, stats.critDmg);
  const ratio = cr > 0 ? cd / cr : 0;
  return {
    critRate: cr,
    critDmg: cd,
    ratio,
    ideal: 2,
    balanced: cr > 0 && Math.abs(ratio - 2) <= 0.15,
    avgMult: 1 + whatifClamp(cr, 0, 1) * cd
  };
}

function whatifApplyBuffs(stats, buffs) {
  const next = whatifCopyStats(stats);
  const b = buffs || {};
  next.atk += next.baseAtk * (whatifNum(b.atkPct, 0) / 100) + whatifNum(b.flatAtk, 0);
  next.hp += next.baseHp * (whatifNum(b.hpPct, 0) / 100);
  next.def += next.baseDef * (whatifNum(b.defPct, 0) / 100);
  next.dmgBonus += whatifNum(b.dmgPct, 0) / 100;
  next.critRate += whatifNum(b.critRate, 0) / 100;
  next.critDmg += whatifNum(b.critDmg, 0) / 100;
  next.em += whatifNum(b.em, 0);
  return next;
}

function whatifNextRolls(stats, options) {
  const base = whatifDamage(stats, options).avg;
  return WHATIF_ROLLS.map((roll) => {
    const next = whatifCopyStats(stats);
    roll.apply(next);
    const avg = whatifDamage(next, options).avg;
    const gain = base > 0 ? ((avg - base) / base) * 100 : 0;
    return { id: roll.id, pl: roll.pl, en: roll.en, gain, avg };
  }).sort((a, b) => b.gain - a.gain);
}

function whatifTalentHits(codex, details, character) {
  const hits = [{ key: 'norm', label: whatifText('Znormalizowane 100% MV', 'Normalized 100% MV'), mv: 1 }];
  if (!codex || typeof codexLevels !== 'function' || typeof codexRows !== 'function') return hits;
  const entries = codexLevels(codex, details, character);
  entries.forEach((entry) => {
    if (!entry || entry.base === null) return;
    const total = Math.min(15, entry.base + (entry.bonus || 0));
    const talent = entry.talent || {};
    const level = talent.levels && talent.levels[String(total)];
    (talent.labels || []).forEach((line, index) => {
      const cut = String(line).indexOf('|');
      if (cut < 0) return;
      const label = line.slice(0, cut);
      const format = line.slice(cut + 1);
      if (!/P/.test(format) || !/DMG|obraż|Damage|ATK|HP|DEF/i.test(label + format)) return;
      const match = /\{param(\d+):/.exec(format);
      if (!match || !level || !Array.isArray(level.p)) return;
      const value = Number(level.p[Number(match[1]) - 1]);
      if (!Number.isFinite(value) || value <= 0) return;
      hits.push({
        key: String(talent.key || talent.skillId || 't') + ':' + index,
        label: (talent.name || whatifText('Talent', 'Talent')) + ' · ' + label + ' (' + (value * 100).toFixed(1) + '%)',
        mv: value
      });
    });
  });
  return hits;
}

function whatifShowcase() {
  if (!state.last || !state.last.data) return [];
  const data = state.last.data;
  const store = state.last.store;
  return (data.avatarInfoList || []).map((details) => {
    const character = typeof resolveCharacter === 'function'
      ? resolveCharacter(store, details.avatarId, details.skillDepotId)
      : (store.characters[details.avatarId] || store.characters[String(details.avatarId)]);
    return {
      avatarId: details.avatarId,
      details,
      character,
      name: typeof getCharacterName === 'function' ? getCharacterName(character, store) : String(details.avatarId)
    };
  });
}

function whatifFormat(value) {
  return Math.round(value).toLocaleString(state.lang === 'pl' ? 'pl-PL' : 'en-GB');
}

function whatifPct(value) {
  return (value * 100).toFixed(1) + '%';
}

function whatifSelect(options, value, onChange) {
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

function whatifNumber(value, min, max, step, onChange) {
  const field = document.createElement('input');
  field.type = 'number';
  field.min = String(min);
  field.max = String(max);
  field.step = String(step);
  field.value = String(value);
  field.addEventListener('change', () => onChange(Number(field.value)));
  return field;
}

function whatifOptions(scaling) {
  return {
    scaling,
    mv: whatif.talentMv,
    enemyLevel: whatif.enemyLevel,
    enemyRes: whatif.enemyRes / 100,
    reaction: whatif.reaction,
    resShred: whatif.buffs.resShred / 100
  };
}

function whatifFillResults(box, details, character, store, hits) {
  const stats = whatifReadStats(details, character);
  const build = whatifActiveBuild(character, store, details);
  const detected = whatifDetectScaling(build);
  const scaling = whatif.scaling === 'auto' ? detected : whatif.scaling;
  if (hits && hits.length && !hits.some((hit) => hit.key === whatif.talentKey)) {
    whatif.talentKey = hits[0].key;
    whatif.talentMv = hits[0].mv;
  }
  const chosen = (hits || []).find((hit) => hit.key === whatif.talentKey);
  if (chosen) whatif.talentMv = chosen.mv;

  const options = whatifOptions(scaling);
  const live = whatifDamage(stats, options);
  const ratio = whatifCritRatio(stats);
  const rolls = whatifNextRolls(stats, options);
  const buffedStats = whatifApplyBuffs(stats, whatif.buffs);
  const buffed = whatifDamage(buffedStats, options);
  const delta = live.avg > 0 ? ((buffed.avg - live.avg) / live.avg) * 100 : 0;

  box.replaceChildren();

  const livePanel = el('div', 'panel');
  livePanel.append(el('h5', '', whatifText('Aktualne statystyki', 'Live stats')));
  livePanel.append(statRow(whatifText('Skalowanie', 'Scaling'), scaling + (whatif.scaling === 'auto' ? whatifText(' (z buildu)', ' (from build)') : '')));
  livePanel.append(statRow('HP / ATK / DEF', Math.round(stats.hp) + ' / ' + Math.round(stats.atk) + ' / ' + Math.round(stats.def)));
  livePanel.append(statRow(whatifText('Bazowe HP / ATK / DEF', 'Base HP / ATK / DEF'), Math.round(stats.baseHp) + ' / ' + Math.round(stats.baseAtk) + ' / ' + Math.round(stats.baseDef)));
  livePanel.append(statRow(whatifText('Szansa / obr. kryt.', 'CRIT Rate / DMG'), whatifPct(stats.critRate) + ' / ' + whatifPct(stats.critDmg)));
  livePanel.append(statRow(whatifText('Biegłość / ER / bonus obr.', 'EM / ER / DMG bonus'), Math.round(stats.em) + ' / ' + whatifPct(stats.er) + ' / ' + whatifPct(stats.dmgBonus)));
  box.append(livePanel);

  const dmgPanel = el('div', 'panel');
  dmgPanel.append(el('h5', '', whatifText('Szacowane obrażenia', 'Estimated damage')));
  dmgPanel.append(statRow(whatifText('Bez kryta', 'Non-Crit'), whatifFormat(live.nonCrit)));
  dmgPanel.append(statRow(whatifText('Kryt', 'Crit'), whatifFormat(live.crit)));
  dmgPanel.append(statRow(whatifText('Średnio', 'Average'), whatifFormat(live.avg)));
  dmgPanel.append(el('div', 'item-meta', whatifText(
    'Wzór: skalowanie × mnożnik talentu × bonus obr. × DEF × RES × reakcja. Wróg Lv. ' + whatif.enemyLevel + ', RES ' + whatif.enemyRes + '%.',
    'Formula: scaling × talent MV × DMG bonus × DEF × RES × reaction. Enemy Lv. ' + whatif.enemyLevel + ', RES ' + whatif.enemyRes + '%.'
  )));
  box.append(dmgPanel);

  const critPanel = el('div', 'panel');
  critPanel.append(el('h5', '', whatifText('Bilans CRIT', 'Crit Ratio Check')));
  critPanel.append(statRow(whatifText('Aktualny stosunek CR:CD', 'Current CR:CD'), '1 : ' + (ratio.critRate > 0 ? (ratio.ratio).toFixed(2) : '–')));
  critPanel.append(statRow(whatifText('Idealnie', 'Ideal'), '1 : 2'));
  critPanel.append(statRow(whatifText('Średni mnożnik kryta', 'Average Crit multiplier'), ratio.avgMult.toFixed(3)));
  critPanel.append(el('div', 'item-meta', ratio.balanced
    ? whatifText('Stosunek jest blisko 1:2.', 'The ratio is close to 1:2.')
    : (ratio.ratio < 2
      ? whatifText('CRIT DMG jest niski względem szansy kryta.', 'CRIT DMG is low relative to CRIT Rate.')
      : whatifText('Szansa kryta jest niska względem CRIT DMG.', 'CRIT Rate is low relative to CRIT DMG.'))));
  box.append(critPanel);

  const rollPanel = el('div', 'panel');
  rollPanel.append(el('h5', '', whatifText('Zysk z następnego rzutu (+1 średni rzut 5★)', 'Next Roll Gain (+1 avg 5★ roll)')));
  rolls.forEach((roll, index) => {
    const row = el('div', 'whatif-roll' + (index === 0 ? ' whatif-best' : ''));
    row.append(el('span', 'whatif-roll-name', (index === 0 ? '★ ' : '') + whatifText(roll.pl, roll.en)));
    row.append(el('span', 'whatif-roll-gain', (roll.gain >= 0 ? '+' : '') + roll.gain.toFixed(2) + '%'));
    rollPanel.append(row);
  });
  if (rolls[0]) {
    rollPanel.append(el('div', 'item-meta', whatifText(
      'Najcenniejszy rzut teraz: ',
      'Most valuable roll right now: '
    ) + whatifText(rolls[0].pl, rolls[0].en) + ' (' + rolls[0].gain.toFixed(2) + '%).'));
  }
  box.append(rollPanel);

  const compare = el('div', 'panel');
  compare.append(el('h5', '', whatifText('Baza vs What-If', 'Base vs What-If')));
  compare.append(statRow(whatifText('Średnie obrażenia bazowe', 'Base average damage'), whatifFormat(live.avg)));
  compare.append(statRow(whatifText('Średnie obrażenia What-If', 'What-If average damage'), whatifFormat(buffed.avg)));
  compare.append(statRow(whatifText('Zmiana', 'Delta'), (delta >= 0 ? '+' : '') + delta.toFixed(2) + '%'));
  compare.append(statRow(whatifText('What-If bez kryta / kryt', 'What-If Non-Crit / Crit'), whatifFormat(buffed.nonCrit) + ' / ' + whatifFormat(buffed.crit)));
  box.append(compare);
}

async function renderWhatIf() {
  const seq = ++whatif.seq;
  hub.title.textContent = whatifText('What-If i następny rzut', 'What-If and next roll');
  const wrapper = el('div', 'tool tool-wide');
  wrapper.append(el('p', 'hub-intro', whatifText(
    'Wybierz postać z gabloty, sprawdź bilans CRIT, porównaj zysk z kolejnego rzutu substatu i przetestuj buffy. Skalowanie bierzemy z aktywnego buildu, a mnożniki talentów z księgi postaci, gdy są dostępne.',
    'Pick a showcase character, check the CRIT ratio, compare the next substat roll, and try buffs. Scaling comes from the active build, and talent multipliers come from the character codex when available.'
  )));

  const roster = whatifShowcase();
  if (!roster.length) {
    wrapper.append(el('p', 'hub-intro', whatifText(
      'Najpierw wyszukaj gracza z publiczną gablotą.',
      'Search a player with a public showcase first.'
    )));
    hub.body.replaceChildren(wrapper);
    return;
  }

  if (!roster.some((entry) => String(entry.avatarId) === String(whatif.avatarId))) {
    whatif.avatarId = roster[0].avatarId;
  }
  const current = roster.find((entry) => String(entry.avatarId) === String(whatif.avatarId)) || roster[0];

  const controls = el('div', 'panel');
  controls.append(el('h5', '', whatifText('Ustawienia', 'Settings')));

  const charRow = el('div', 'tool-row');
  charRow.append(el('span', 'tool-name', whatifText('Postać', 'Character')));
  charRow.append(whatifSelect(roster.map((entry) => [String(entry.avatarId), entry.name]), String(current.avatarId), (value) => {
    whatif.avatarId = Number(value);
    whatif.talentKey = 'norm';
    whatif.talentMv = 1;
    renderWhatIf();
  }));
  controls.append(charRow);

  const detected = whatifDetectScaling(whatifActiveBuild(current.character, state.last.store, current.details));
  const scaleRow = el('div', 'tool-row');
  scaleRow.append(el('span', 'tool-name', whatifText('Skalowanie', 'Scaling')));
  scaleRow.append(whatifSelect(
    [['auto', whatifText('Auto (', 'Auto (') + detected + ')']].concat(WHATIF_SCALING.map((key) => [key, key])),
    whatif.scaling,
    (value) => { whatif.scaling = value; renderWhatIf(); }
  ));
  controls.append(scaleRow);

  const reactRow = el('div', 'tool-row');
  reactRow.append(el('span', 'tool-name', whatifText('Reakcja (EM)', 'Reaction (EM)')));
  reactRow.append(whatifSelect(WHATIF_REACTIONS.map(([id, pl, en]) => [id, whatifText(pl, en)]), whatif.reaction, (value) => {
    whatif.reaction = value;
    renderWhatIf();
  }));
  controls.append(reactRow);

  const enemyRow = el('div', 'tool-row');
  enemyRow.append(el('span', 'tool-name', whatifText('Poziom wroga', 'Enemy level')));
  enemyRow.append(whatifNumber(whatif.enemyLevel, 1, 100, 1, (value) => {
    whatif.enemyLevel = whatifClamp(Math.round(value) || 90, 1, 100);
    renderWhatIf();
  }));
  controls.append(enemyRow);

  const resRow = el('div', 'tool-row');
  resRow.append(el('span', 'tool-name', whatifText('RES wroga %', 'Enemy RES %')));
  resRow.append(whatifNumber(whatif.enemyRes, -100, 100, 1, (value) => {
    whatif.enemyRes = whatifClamp(value, -100, 100);
    renderWhatIf();
  }));
  controls.append(resRow);

  const talentRow = el('div', 'tool-row');
  talentRow.append(el('span', 'tool-name', whatifText('Trafienie talentu', 'Talent hit')));
  const talentSelect = whatifSelect([['norm', whatifText('Znormalizowane 100% MV', 'Normalized 100% MV')]], whatif.talentKey, (value) => {
    whatif.talentKey = value;
    renderWhatIf();
  });
  talentRow.append(talentSelect);
  controls.append(talentRow);

  const buffPanel = el('div', 'panel');
  buffPanel.append(el('h5', '', whatifText('Piaskownica buffów i rzutów', 'What-If Buff & Roll Sandbox')));
  WHATIF_BUFFS.forEach(([key, pl, en]) => {
    const row = el('div', 'tool-row');
    row.append(el('span', 'tool-name', '+' + whatifText(pl, en)));
    row.append(whatifNumber(whatif.buffs[key], key === 'flatAtk' || key === 'em' ? 0 : -100, 5000, key === 'flatAtk' || key === 'em' ? 1 : 0.1, (value) => {
      whatif.buffs[key] = whatifNum(value, 0);
      renderWhatIf();
    }));
    buffPanel.append(row);
  });
  const reset = el('button', 'action-button', whatifText('Wyzeruj buffy', 'Reset buffs'));
  reset.type = 'button';
  reset.addEventListener('click', () => {
    Object.keys(whatif.buffs).forEach((key) => { whatif.buffs[key] = 0; });
    renderWhatIf();
  });
  buffPanel.append(reset);

  const results = el('div', 'whatif-results');
  const status = el('p', 'hint', whatifText('Ładowanie mnożników talentów...', 'Loading talent multipliers...'));
  wrapper.append(controls, buffPanel, status, results);
  hub.body.replaceChildren(wrapper);

  let hits = whatifTalentHits(null, current.details, current.character);
  if (typeof loadCodex === 'function') {
    const cached = typeof codexCache !== 'undefined' && codexCache.get(String(current.avatarId));
    const data = cached || await loadCodex(current.avatarId);
    if (seq !== whatif.seq) return;
    hits = whatifTalentHits(data, current.details, current.character);
  }
  if (seq !== whatif.seq) return;
  talentSelect.replaceChildren();
  hits.forEach((hit) => {
    const option = document.createElement('option');
    option.value = hit.key;
    option.textContent = hit.label;
    talentSelect.append(option);
  });
  if (!hits.some((hit) => hit.key === whatif.talentKey)) whatif.talentKey = hits[0].key;
  talentSelect.value = whatif.talentKey;
  status.remove();
  whatifFillResults(results, current.details, current.character, state.last.store, hits);
}

function whatifOpen(avatarId) {
  if (avatarId !== undefined && avatarId !== null) whatif.avatarId = avatarId;
  if (typeof openHub === 'function' && typeof hub !== 'undefined' && !hub.open) openHub();
  if (typeof hubGo === 'function') hubGo({ type: 'tool', id: 'whatif' });
}

function whatifAttachDetail() {
  const box = state.detailBox;
  if (!box || !state.last) return;
  const panel = box.querySelector('.detail');
  if (!panel || panel.querySelector('.whatif-launch')) return;
  const details = typeof findDetails === 'function' ? findDetails(state.last.data, state.selectedId) : null;
  if (!details) return;
  const launch = el('div', 'panel whatif-launch');
  launch.dataset.section = 'analysis';
  launch.append(el('h5', '', whatifText('What-If i następny rzut', 'What-If and next roll')));
  launch.append(el('p', 'item-meta', whatifText(
    'Otwórz kalkulator obrażeń, bilansu CRIT i zysku z kolejnego rzutu dla tej postaci.',
    'Open the damage, CRIT ratio and next-roll calculator for this character.'
  )));
  const button = el('button', 'action-button');
  button.type = 'button';
  button.append(icon('calculator'), document.createTextNode(whatifText('Otwórz What-If', 'Open What-If')));
  button.addEventListener('click', () => whatifOpen(details.avatarId));
  launch.append(button);
  const grid = panel.querySelector('.detail-grid');
  if (grid) grid.after(launch);
  else panel.append(launch);
}

if (typeof renderDetail === 'function') {
  const whatifBaseDetail = renderDetail;
  renderDetail = function () {
    whatifBaseDetail();
    whatifAttachDetail();
  };
}

if (typeof closeHub === 'function') {
  const whatifBaseClose = closeHub;
  closeHub = function () {
    whatif.seq += 1;
    whatifBaseClose();
  };
}
