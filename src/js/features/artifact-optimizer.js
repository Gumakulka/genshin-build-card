/* Optymalizator artefaktów z gabloty Enka: Top 3 loadouty oraz audyt najsłabszych slotów.
   Korzysta wyłącznie z założonych artefaktów (do 12 postaci / 60 sztuk). Ładowany po whatif.js. */
const OPT_SLOTS = ['EQUIP_BRACER', 'EQUIP_NECKLACE', 'EQUIP_SHOES', 'EQUIP_RING', 'EQUIP_DRESS'];
const OPT_SLOT_LABELS = {
  EQUIP_BRACER: ['Kwiat życia', 'Flower of Life'],
  EQUIP_NECKLACE: ['Pióro śmierci', 'Plume of Death'],
  EQUIP_SHOES: ['Piaski eonu', 'Sands of Eon'],
  EQUIP_RING: ['Kielich eonu', 'Goblet of Eonothem'],
  EQUIP_DRESS: ['Diadem logosu', 'Circlet of Logos']
};
const OPT_OBJECTIVES = [
  ['rv', 'RV ważone buildem', 'Build-Weighted RV'],
  ['cv', 'Crit Value', 'Crit Value'],
  ['dmg', 'Zbalansowane oczekiwane DMG', 'Balanced Expected DMG']
];
const OPT_SET_RULES = [
  ['any', 'Dowolne (najlepsze statystyki)', 'Any (best stats)'],
  ['four', 'Zalecane 4-części', 'Recommended 4-pc'],
  ['flex', 'Zalecane 2+2 / 4-części', 'Recommended 2+2 / 4-pc'],
  ['keep', 'Zachowaj obecny zestaw', 'Keep current set']
];
const OPT_TOP_K = 6;
const OPT_PERCENT = /PERCENT|CRITICAL|CHARGE_EFFICIENCY|HEAL_ADD|ADD_HURT/;
const OPT_SET_BONUS = {
  "gladiators finale": { 2: { atkPct: 18 } },
  'shimenawas reminiscence': { 2: { atkPct: 18 } },
  'echoes of an offering': { 2: { atkPct: 18 } },
  'vermillion hereafter': { 2: { atkPct: 18 } },
  'nighttime whispers in the echoing woods': { 2: { atkPct: 18 } },
  'fragment of harmonic whimsy': { 2: { atkPct: 18 } },
  'unfinished reverie': { 2: { atkPct: 18 } },
  'a day carved from rising winds': { 2: { atkPct: 18 } },
  'emblem of severed fate': { 2: { er: 20 } },
  'silken moons serenade': { 2: { er: 20 } },
  'crimson witch of flames': { 2: { pyro: 15 } },
  'blizzard strayer': { 2: { cryo: 15 }, 4: { critRate: 20 } },
  'heart of depth': { 2: { hydro: 15 } },
  'thundering fury': { 2: { electro: 15 } },
  'viridescent venerer': { 2: { anemo: 15 } },
  'archaic petra': { 2: { geo: 15 } },
  'deepwood memories': { 2: { dendro: 15 } },
  'pale flame': { 2: { phys: 25 } },
  'bloodstained chivalry': { 2: { phys: 25 } },
  'wanderers troupe': { 2: { em: 80 } },
  instructor: { 2: { em: 80 } },
  'gilded dreams': { 2: { em: 80 } },
  'flower of paradise lost': { 2: { em: 80 } },
  'night of the skys unveiling': { 2: { em: 80 } },
  'tenacity of the millelith': { 2: { hpPct: 20 } },
  'vourukashas glow': { 2: { hpPct: 20 } },
  'husk of opulent dreams': { 2: { defPct: 30 } },
  'defenders will': { 2: { defPct: 30 } },
  'golden troupe': { 2: { skill: 20 } },
  'marechaussee hunter': { 2: { na: 15 } },
  'obsidian codex': { 2: { dmg: 15 } },
  'scroll of the hero of cinder city': { 2: { er: 0 } },
  'finale of the deep galleries': { 2: { cryo: 15 } },
  'long nights oath': { 2: { plunge: 25 } },
  'aubade of morningstar and moon': { 2: { em: 80 } }
};
const OPT_DMG_PROP = {
  Fire: 'pyro', Water: 'hydro', Grass: 'dendro', Electric: 'electro',
  Ice: 'cryo', Wind: 'anemo', Rock: 'geo'
};
const OPT_HURT_PROP = {
  FIGHT_PROP_FIRE_ADD_HURT: 'Fire',
  FIGHT_PROP_WATER_ADD_HURT: 'Water',
  FIGHT_PROP_GRASS_ADD_HURT: 'Grass',
  FIGHT_PROP_ELEC_ADD_HURT: 'Electric',
  FIGHT_PROP_ICE_ADD_HURT: 'Ice',
  FIGHT_PROP_WIND_ADD_HURT: 'Wind',
  FIGHT_PROP_ROCK_ADD_HURT: 'Rock',
  FIGHT_PROP_PHYSICAL_ADD_HURT: 'Physical'
};
const OPT_SET_BY_ID = {
  10001: "Resolution of Sojourner", 10002: "Brave Heart", 10003: "Defender's Will", 10004: "Tiny Miracle",
  10005: "Berserker", 10006: "Martial Artist", 10007: "Instructor", 10008: "Gambler", 10009: "The Exile",
  10010: "Adventurer", 10011: "Lucky Dog", 10012: "Scholar", 10013: "Traveling Doctor",
  14001: "Blizzard Strayer", 14002: "Thundersoother", 14003: "Lavawalker", 14004: "Maiden Beloved",
  15001: "Gladiator's Finale", 15002: "Viridescent Venerer", 15003: "Wanderer's Troupe", 15005: "Thundering Fury",
  15006: "Crimson Witch of Flames", 15007: "Noblesse Oblige", 15008: "Bloodstained Chivalry",
  15014: "Archaic Petra", 15015: "Retracing Bolide", 15016: "Heart of Depth", 15017: "Tenacity of the Millelith",
  15018: "Pale Flame", 15019: "Shimenawa's Reminiscence", 15020: "Emblem of Severed Fate", 15021: "Husk of Opulent Dreams",
  15022: "Ocean-Hued Clam", 15023: "Vermillion Hereafter", 15024: "Echoes of an Offering", 15025: "Deepwood Memories",
  15026: "Gilded Dreams", 15027: "Desert Pavilion Chronicle", 15028: "Flower of Paradise Lost", 15029: "Nymph's Dream",
  15030: "Vourukasha's Glow", 15031: "Marechaussee Hunter", 15032: "Golden Troupe", 15033: "Song of Days Past",
  15034: "Nighttime Whispers in the Echoing Woods", 15035: "Fragment of Harmonic Whimsy", 15036: "Unfinished Reverie",
  15037: "Scroll of the Hero of Cinder City", 15038: "Obsidian Codex", 15039: "Long Night's Oath",
  15040: "Finale of the Deep Galleries", 15041: "Night of the Sky's Unveiling", 15042: "Silken Moon's Serenade",
  15043: "Aubade of Morningstar and Moon", 15044: "A Day Carved from Rising Winds", 15045: "Celestial Gift",
  15046: "Disenchantment in Deep Shadow", 15047: "Scarlet Proof", 15048: "Heart of the Furnace",
  15049: "Epochal Advent", 15050: "Empyrean Sojourn"
};

const opt = {
  mode: 'loadout',
  avatarId: null,
  buildId: null,
  objective: 'rv',
  setRule: 'any',
  erFloor: 100,
  borrow: true,
  locked: {},
  auditMetric: 'rv',
  boardMetric: 'cv',
  seq: 0
};

function optText(pl, en) {
  return state.lang === 'pl' ? pl : en;
}

function optNum(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function optClamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function optNormSet(name) {
  const raw = typeof normalizeSetName === 'function'
    ? normalizeSetName(name)
    : String(name || '').toLowerCase().replace(/['’]/g, '').replace(/\s+/g, ' ').trim();
  return raw.replace(/\s+/g, '');
}

function optPrettySet(name) {
  return String(name || '').replace(/([a-z])([A-Z])/g, '$1 $2');
}

function optSetName(flat, store) {
  const hash = flat && (flat.setNameTextMapHash !== undefined ? flat.setNameTextMapHash : flat.setNameTextHashMap);
  const english = optEnglishHash(hash, store);
  if (english) return english;
  const local = typeof localized === 'function' ? localized(hash, store) : '';
  if (local) return local;
  const setId = flat && (flat.setId || flat.setID);
  if (setId && OPT_SET_BY_ID[setId]) return OPT_SET_BY_ID[setId];
  if (typeof GOOD_SET_BY_ID === 'object' && setId && GOOD_SET_BY_ID[setId]) return optPrettySet(GOOD_SET_BY_ID[setId]);
  const icon = flat && flat.icon ? String(flat.icon) : '';
  const match = /UI_RelicIcon_(\d+)_/.exec(icon);
  if (match && OPT_SET_BY_ID[match[1]]) return OPT_SET_BY_ID[match[1]];
  return '';
}

function optEnglishHash(hash, store) {
  if (typeof englishHash === 'function') return englishHash(hash, store);
  const table = store && store.loc ? store.loc.en : null;
  const value = table && hash !== undefined ? table[String(hash)] : null;
  return typeof value === 'string' ? value : null;
}

function optSlotLabel(slot) {
  const pair = OPT_SLOT_LABELS[slot];
  return pair ? optText(pair[0], pair[1]) : slot;
}

function optStatLine(stat) {
  if (typeof statLine === 'function') return statLine(stat);
  if (!stat) return null;
  const prop = stat.appendPropId || stat.appendPropID || stat.mainPropId;
  const value = stat.statValue !== undefined ? stat.statValue : stat.propValue;
  return { prop, value };
}

function optEmptyStats() {
  return {
    hp: 0, hpPct: 0, atk: 0, atkPct: 0, def: 0, defPct: 0,
    em: 0, er: 0, critRate: 0, critDmg: 0, dmgBonus: 0,
    hurt: { Fire: 0, Water: 0, Grass: 0, Electric: 0, Ice: 0, Wind: 0, Rock: 0, Physical: 0 }
  };
}

function optAddProp(stats, prop, raw) {
  if (!prop) return;
  let value = optNum(raw, 0);
  if (OPT_PERCENT.test(prop) && Math.abs(value) > 1.5) value /= 100;
  if (prop === 'FIGHT_PROP_HP') stats.hp += value;
  else if (prop === 'FIGHT_PROP_HP_PERCENT') stats.hpPct += value;
  else if (prop === 'FIGHT_PROP_ATTACK') stats.atk += value;
  else if (prop === 'FIGHT_PROP_ATTACK_PERCENT') stats.atkPct += value;
  else if (prop === 'FIGHT_PROP_DEFENSE') stats.def += value;
  else if (prop === 'FIGHT_PROP_DEFENSE_PERCENT') stats.defPct += value;
  else if (prop === 'FIGHT_PROP_ELEMENT_MASTERY') stats.em += value;
  else if (prop === 'FIGHT_PROP_CHARGE_EFFICIENCY') stats.er += value;
  else if (prop === 'FIGHT_PROP_CRITICAL') stats.critRate += value;
  else if (prop === 'FIGHT_PROP_CRITICAL_HURT') stats.critDmg += value;
  else if (OPT_HURT_PROP[prop]) stats.hurt[OPT_HURT_PROP[prop]] += value;
  else if (prop === 'FIGHT_PROP_HEAL_ADD') stats.dmgBonus += 0;
}

function optHurtFor(stats, element) {
  if (!stats || !stats.hurt) return stats && stats.dmgBonus ? stats.dmgBonus : 0;
  return (stats.hurt[element] || 0) + (stats.hurt.Physical || 0);
}

function optPieceStats(flat) {
  const stats = optEmptyStats();
  const main = optStatLine(flat && flat.reliquaryMainstat);
  if (main) optAddProp(stats, main.prop, main.value);
  ((flat && flat.reliquarySubstats) || []).forEach((raw) => {
    const line = optStatLine(raw);
    if (line) optAddProp(stats, line.prop, line.value);
  });
  return stats;
}

function optPieceCv(flat) {
  let cv = 0;
  ((flat && flat.reliquarySubstats) || []).forEach((raw) => {
    const line = optStatLine(raw);
    if (!line) return;
    const value = optNum(line.value, 0);
    const points = Math.abs(value) > 1.5 ? value : value * 100;
    if (line.prop === 'FIGHT_PROP_CRITICAL') cv += 2 * points;
    if (line.prop === 'FIGHT_PROP_CRITICAL_HURT') cv += points;
  });
  return cv;
}

function optPieceRv(flat, props) {
  if (typeof artifactRvFor === 'function' && props) return artifactRvFor(flat, props);
  if (flat && flat.rankLevel !== undefined && flat.rankLevel !== 5) return 0;
  const wanted = props && props.length ? props : (typeof DEFAULT_RV !== 'undefined' ? DEFAULT_RV : []);
  const rolls = typeof MAX_ROLLS !== 'undefined' ? MAX_ROLLS : {};
  let total = 0;
  ((flat && flat.reliquarySubstats) || []).forEach((raw) => {
    const line = optStatLine(raw);
    if (line && line.prop && wanted.includes(line.prop) && rolls[line.prop]) {
      total += (optNum(line.value, 0) / rolls[line.prop]) * 100;
    }
  });
  return total;
}

function optSetCounts(pieces) {
  const counts = {};
  (pieces || []).forEach((piece) => {
    const key = optNormSet(piece.setKey || piece.setName);
    if (!key) return;
    counts[key] = (counts[key] || 0) + 1;
  });
  return counts;
}

const OPT_SET_BONUS_NORM = {};
Object.keys(OPT_SET_BONUS).forEach((name) => {
  OPT_SET_BONUS_NORM[String(name).toLowerCase().replace(/['’]/g, '').replace(/\s+/g, '')] = OPT_SET_BONUS[name];
});

function optSetBonus(key) {
  return OPT_SET_BONUS_NORM[optNormSet(key)] || null;
}

function optApplySetBonus(stats, counts, element) {
  Object.keys(counts || {}).forEach((key) => {
    const bonus = optSetBonus(key);
    if (!bonus) return;
    const apply = (pack) => {
      if (!pack) return;
      if (pack.atkPct) stats.atkPct += pack.atkPct / 100;
      if (pack.hpPct) stats.hpPct += pack.hpPct / 100;
      if (pack.defPct) stats.defPct += pack.defPct / 100;
      if (pack.er) stats.er += pack.er / 100;
      if (pack.em) stats.em += pack.em;
      if (pack.critRate) stats.critRate += pack.critRate / 100;
      const elem = OPT_DMG_PROP[element];
      if (elem && pack[elem]) stats.dmgBonus += pack[elem] / 100;
      if (pack.phys) stats.dmgBonus += pack.phys / 100;
      if (pack.dmg) stats.dmgBonus += pack.dmg / 100;
      if (pack.skill) stats.dmgBonus += pack.skill / 100;
      if (pack.na) stats.dmgBonus += pack.na / 100;
      if (pack.plunge) stats.dmgBonus += pack.plunge / 100;
    };
    if (counts[key] >= 2) apply(bonus[2]);
    if (counts[key] >= 4) apply(bonus[4]);
  });
  return stats;
}

function optSetSummary(pieces, store) {
  const counts = {};
  const names = {};
  (pieces || []).forEach((piece) => {
    const key = piece.setKey || optNormSet(piece.setName);
    if (!key) return;
    counts[key] = (counts[key] || 0) + 1;
    names[key] = piece.setName || key;
  });
  return Object.keys(counts)
    .filter((key) => counts[key] >= 2)
    .map((key) => (names[key] || key) + ' (' + counts[key] + ')')
    .join(', ') || optText('Brak bonusu zestawu', 'No set bonus');
}

function optRoster(data, store) {
  const list = (data && data.avatarInfoList) || [];
  return list.map((details) => {
    const character = typeof resolveCharacter === 'function'
      ? resolveCharacter(store, details.avatarId, details.skillDepotId)
      : (store && store.characters ? store.characters[details.avatarId] : null);
    return {
      avatarId: details.avatarId,
      details,
      character,
      name: typeof getCharacterName === 'function' ? getCharacterName(character, store) : String(details.avatarId)
    };
  });
}

function optCollectPieces(data, store) {
  const pieces = [];
  optRoster(data, store).forEach((entry) => {
    const items = (entry.details && entry.details.equipList) || [];
    items.forEach((item, index) => {
      if (!item || !item.flat || item.flat.itemType !== 'ITEM_RELIQUARY') return;
      const flat = item.flat;
      const setName = optSetName(flat, store);
      const id = String(entry.avatarId) + ':' + String(flat.equipType || index);
      pieces.push({
        id,
        ownerId: entry.avatarId,
        ownerName: entry.name,
        slot: flat.equipType,
        setName,
        setKey: optNormSet(setName),
        icon: flat.icon || '',
        flat,
        stats: optPieceStats(flat),
        cv: optPieceCv(flat),
        level: item.reliquary && item.reliquary.level ? item.reliquary.level - 1 : 0
      });
    });
  });
  return pieces;
}

function optBuildsFor(entry, store) {
  if (!entry) return [];
  if (typeof catalogueBuilds === 'function') return catalogueBuilds(entry.character, store, entry.details) || [];
  if (typeof BUILD_CATALOGUE === 'object' && BUILD_CATALOGUE.characters) {
    const row = BUILD_CATALOGUE.characters[String(entry.avatarId)];
    return row && Array.isArray(row.builds) ? row.builds : [];
  }
  return [];
}

function optActiveBuild(entry, store, buildId) {
  const builds = optBuildsFor(entry, store);
  if (buildId) {
    const picked = builds.find((item) => item.id === buildId);
    if (picked) return picked;
  }
  if (typeof resolveActiveBuild === 'function' && entry) {
    const active = resolveActiveBuild(entry.character, store, entry.details);
    if (active && active.build) return active.build;
  }
  return builds[0] || null;
}

function optRvProps(build) {
  if (typeof buildRvProps === 'function') return buildRvProps(build);
  return typeof DEFAULT_RV !== 'undefined' ? DEFAULT_RV.slice() : [];
}

function optErTarget(build) {
  if (typeof buildDerivedTargets === 'function' && build) {
    const targets = buildDerivedTargets(build);
    if (targets && targets.er) return targets.er;
  }
  return 100;
}

function optCurrentPieces(pieces, avatarId) {
  return (pieces || []).filter((piece) => String(piece.ownerId) === String(avatarId));
}

function optGobletFits(piece, element) {
  if (!piece || piece.slot !== 'EQUIP_RING' || !element) return true;
  const main = optStatLine(piece.flat && piece.flat.reliquaryMainstat);
  if (!main || !OPT_HURT_PROP[main.prop]) return true;
  const hurt = OPT_HURT_PROP[main.prop];
  return hurt === 'Physical' || hurt === element;
}

function optPool(pieces, avatarId, borrow, locked) {
  return (pieces || []).filter((piece) => {
    if (String(piece.ownerId) === String(avatarId)) return true;
    if (!borrow) return false;
    return !locked || !locked[String(piece.ownerId)];
  });
}

function optKeepSignature(currentPieces) {
  const counts = optSetCounts(currentPieces);
  const fours = Object.keys(counts).filter((key) => counts[key] >= 4);
  if (fours.length) return { type: 'four', sets: [fours[0]] };
  const twos = Object.keys(counts).filter((key) => counts[key] >= 2).sort();
  if (twos.length >= 2) return { type: 'flex', sets: twos.slice(0, 2) };
  if (twos.length === 1) return { type: 'two', sets: twos };
  return { type: 'any', sets: [] };
}

function optSetRuleOk(rule, pieces, build, currentPieces) {
  if (!rule || rule === 'any') return true;
  const counts = optSetCounts(pieces);
  if (rule === 'keep') {
    const signature = optKeepSignature(currentPieces);
    if (signature.type === 'any') return true;
    if (signature.type === 'four') return (counts[signature.sets[0]] || 0) >= 4;
    if (signature.type === 'two') return (counts[signature.sets[0]] || 0) >= 2;
    return (counts[signature.sets[0]] || 0) >= 2 && (counts[signature.sets[1]] || 0) >= 2;
  }
  const wanted = (build && build.sets) || [];
  if (!wanted.length) return true;
  if (rule === 'four') {
    const four = wanted.find((item) => item.pieces === 4) || wanted[0];
    return (counts[optNormSet(four.name)] || 0) >= 4;
  }
  if (rule === 'flex') {
    if (wanted.length >= 2 && wanted.every((item) => item.pieces === 2)) {
      const a = counts[optNormSet(wanted[0].name)] || 0;
      const b = counts[optNormSet(wanted[1].name)] || 0;
      return (a >= 2 && b >= 2) || a >= 4 || b >= 4;
    }
    const four = wanted.find((item) => item.pieces === 4) || wanted[0];
    const key = optNormSet(four.name);
    const n = counts[key] || 0;
    if (n >= 4) return true;
    if (n >= 2) return Object.keys(counts).some((other) => other !== key && counts[other] >= 2);
    return false;
  }
  return true;
}

function optLiveBase(details, character, currentPieces) {
  const props = (details && details.fightPropMap) || {};
  const live = typeof whatifReadStats === 'function'
    ? whatifReadStats(details, character)
    : {
      level: 90,
      baseHp: optNum(props[1], 10000),
      baseAtk: optNum(props[4], 800),
      baseDef: optNum(props[7], 700),
      hp: optNum(props[2000], 20000),
      atk: optNum(props[2001], 1500),
      def: optNum(props[2002], 800),
      critRate: optNum(props[20], 0.05),
      critDmg: optNum(props[22], 0.5),
      em: optNum(props[28], 0),
      er: optNum(props[23], 1),
      dmgBonus: 0
    };
  const artifact = optEmptyStats();
  (currentPieces || []).forEach((piece) => {
    const stats = piece.stats || optPieceStats(piece.flat);
    Object.keys(artifact).forEach((key) => {
      if (key === 'hurt') return;
      artifact[key] += stats[key] || 0;
    });
    artifact.dmgBonus += optHurtFor(stats, character && character.Element);
  });
  const setStats = optEmptyStats();
  optApplySetBonus(setStats, optSetCounts(currentPieces), character && character.Element);
  const hpPct = optNum(props[3], Math.max(0, live.hp / Math.max(1, live.baseHp) - 1));
  const atkPct = optNum(props[6], Math.max(0, live.atk / Math.max(1, live.baseAtk) - 1));
  const defPct = optNum(props[9], Math.max(0, live.def / Math.max(1, live.baseDef) - 1));
  return {
    level: live.level,
    baseHp: live.baseHp,
    baseAtk: live.baseAtk,
    baseDef: live.baseDef,
    hpPct: hpPct - artifact.hpPct - setStats.hpPct,
    atkPct: atkPct - artifact.atkPct - setStats.atkPct,
    defPct: defPct - artifact.defPct - setStats.defPct,
    hpFlat: live.hp - live.baseHp * (1 + hpPct),
    atkFlat: live.atk - live.baseAtk * (1 + atkPct),
    defFlat: live.def - live.baseDef * (1 + defPct),
    critRate: live.critRate - artifact.critRate - setStats.critRate,
    critDmg: live.critDmg - artifact.critDmg - setStats.critDmg,
    em: live.em - artifact.em - setStats.em,
    er: live.er - artifact.er - setStats.er,
    dmgBonus: live.dmgBonus - artifact.dmgBonus - setStats.dmgBonus
  };
}

function optLoadoutStats(base, pieces, element) {
  const added = optEmptyStats();
  (pieces || []).forEach((piece) => {
    const stats = piece.stats || optPieceStats(piece.flat);
    Object.keys(added).forEach((key) => {
      if (key === 'hurt') return;
      added[key] += stats[key] || 0;
    });
    added.dmgBonus += optHurtFor(stats, element);
  });
  optApplySetBonus(added, optSetCounts(pieces), element);
  const hpPct = base.hpPct + added.hpPct;
  const atkPct = base.atkPct + added.atkPct;
  const defPct = base.defPct + added.defPct;
  return {
    level: base.level,
    baseHp: base.baseHp,
    baseAtk: base.baseAtk,
    baseDef: base.baseDef,
    hp: base.baseHp * (1 + hpPct) + base.hpFlat + added.hp,
    atk: base.baseAtk * (1 + atkPct) + base.atkFlat + added.atk,
    def: base.baseDef * (1 + defPct) + base.defFlat + added.def,
    critRate: base.critRate + added.critRate,
    critDmg: base.critDmg + added.critDmg,
    em: base.em + added.em,
    er: base.er + added.er,
    dmgBonus: Math.max(0, base.dmgBonus + added.dmgBonus),
    cv: (pieces || []).reduce((sum, piece) => sum + (piece.cv || 0), 0)
  };
}

function optScaling(build) {
  if (typeof whatifDetectScaling === 'function') return whatifDetectScaling(build);
  return 'ATK';
}

function optDamage(stats, build) {
  const scaling = optScaling(build);
  if (typeof whatifDamage === 'function') {
    return whatifDamage(stats, {
      scaling,
      mv: 1,
      enemyLevel: 90,
      enemyRes: 0.1,
      reaction: 'none',
      resShred: 0
    }).avg;
  }
  const scale = scaling === 'HP' ? stats.hp : scaling === 'DEF' ? stats.def : scaling === 'EM' ? stats.em : stats.atk;
  const crit = 1 + optClamp(stats.critRate, 0, 1) * stats.critDmg;
  return scale * (1 + stats.dmgBonus) * crit;
}

function optScoreLoadout(pieces, objective, build, base, element, rvProps) {
  const stats = optLoadoutStats(base, pieces, element);
  const rv = (pieces || []).reduce((sum, piece) => sum + (piece.rv !== undefined ? piece.rv : optPieceRv(piece.flat, rvProps)), 0);
  const cv = stats.cv;
  const dmg = optDamage(stats, build);
  let score = rv;
  if (objective === 'cv') score = cv;
  if (objective === 'dmg') score = dmg;
  return { score, rv, cv, dmg, stats };
}

function optPrepPieces(pieces, rvProps) {
  (pieces || []).forEach((piece) => {
    if (!piece.stats) piece.stats = optPieceStats(piece.flat);
    if (piece.cv === undefined) piece.cv = optPieceCv(piece.flat);
    piece.rv = optPieceRv(piece.flat, rvProps);
    piece.setKey = optNormSet(piece.setKey || piece.setName);
    piece.setBonus = optSetBonus(piece.setKey);
  });
  return pieces;
}

function optFastStats(base, combo, element) {
  let hp = 0;
  let hpPct = 0;
  let atk = 0;
  let atkPct = 0;
  let def = 0;
  let defPct = 0;
  let em = 0;
  let er = 0;
  let critRate = 0;
  let critDmg = 0;
  let dmgBonus = 0;
  let cv = 0;
  let rv = 0;
  const counts = {};
  for (let index = 0; index < combo.length; index += 1) {
    const piece = combo[index];
    const stats = piece.stats;
    hp += stats.hp;
    hpPct += stats.hpPct;
    atk += stats.atk;
    atkPct += stats.atkPct;
    def += stats.def;
    defPct += stats.defPct;
    em += stats.em;
    er += stats.er;
    critRate += stats.critRate;
    critDmg += stats.critDmg;
    dmgBonus += optHurtFor(stats, element);
    cv += piece.cv || 0;
    rv += piece.rv || 0;
    if (piece.setKey || piece.setName) {
      const key = optNormSet(piece.setKey || piece.setName);
      counts[key] = (counts[key] || 0) + 1;
    }
  }
  const setStats = optEmptyStats();
  optApplySetBonus(setStats, counts, element);
  hpPct += base.hpPct + setStats.hpPct;
  atkPct += base.atkPct + setStats.atkPct;
  defPct += base.defPct + setStats.defPct;
  return {
    stats: {
      level: base.level,
      baseHp: base.baseHp,
      baseAtk: base.baseAtk,
      baseDef: base.baseDef,
      hp: base.baseHp * (1 + hpPct) + base.hpFlat + hp + setStats.hp,
      atk: base.baseAtk * (1 + atkPct) + base.atkFlat + atk + setStats.atk,
      def: base.baseDef * (1 + defPct) + base.defFlat + def + setStats.def,
      critRate: base.critRate + critRate + setStats.critRate,
      critDmg: base.critDmg + critDmg + setStats.critDmg,
      em: base.em + em + setStats.em,
      er: base.er + er + setStats.er,
      dmgBonus: Math.max(0, base.dmgBonus + dmgBonus + setStats.dmgBonus),
      cv
    },
    rv,
    cv,
    counts
  };
}

function optFastScore(base, combo, objective, build, element, erFloor) {
  const packed = optFastStats(base, combo, element);
  if (erFloor > 0 && packed.stats.er * 100 + 1e-6 < erFloor) return null;
  let score = packed.rv;
  let dmg = 0;
  if (objective === 'cv') score = packed.cv;
  if (objective === 'dmg') {
    dmg = optDamage(packed.stats, build);
    score = dmg;
  }
  return { score, rv: packed.rv, cv: packed.cv, dmg, stats: packed.stats };
}

function optComboScore(base, combo, objective, build, element, erFloor, scaling) {
  let hp = 0;
  let hpPct = base.hpPct;
  let atk = 0;
  let atkPct = base.atkPct;
  let def = 0;
  let defPct = base.defPct;
  let em = base.em;
  let er = base.er;
  let critRate = base.critRate;
  let critDmg = base.critDmg;
  let dmgBonus = base.dmgBonus;
  let cv = 0;
  let rv = 0;
  let setA = '';
  let setB = '';
  let countA = 0;
  let countB = 0;
  let setC = '';
  let countC = 0;
  for (let index = 0; index < 5; index += 1) {
    const piece = combo[index];
    const stats = piece.stats;
    hp += stats.hp;
    hpPct += stats.hpPct;
    atk += stats.atk;
    atkPct += stats.atkPct;
    def += stats.def;
    defPct += stats.defPct;
    em += stats.em;
    er += stats.er;
    critRate += stats.critRate;
    critDmg += stats.critDmg;
    dmgBonus += optHurtFor(stats, element);
    cv += piece.cv || 0;
    rv += piece.rv || 0;
    const key = piece.setKey;
    if (!key) continue;
    if (key === setA) countA += 1;
    else if (key === setB) countB += 1;
    else if (key === setC) countC += 1;
    else if (!setA) { setA = key; countA = 1; }
    else if (!setB) { setB = key; countB = 1; }
    else if (!setC) { setC = key; countC = 1; }
  }
  const apply = (key, count) => {
    const bonus = OPT_SET_BONUS_NORM[key] || null;
    if (!bonus || count < 2) return;
    const pack = bonus[2];
    if (pack) {
      if (pack.atkPct) atkPct += pack.atkPct / 100;
      if (pack.hpPct) hpPct += pack.hpPct / 100;
      if (pack.defPct) defPct += pack.defPct / 100;
      if (pack.er) er += pack.er / 100;
      if (pack.em) em += pack.em;
      if (pack.critRate) critRate += pack.critRate / 100;
      const elem = OPT_DMG_PROP[element];
      if (elem && pack[elem]) dmgBonus += pack[elem] / 100;
      if (pack.phys) dmgBonus += pack.phys / 100;
      if (pack.dmg) dmgBonus += pack.dmg / 100;
      if (pack.skill) dmgBonus += pack.skill / 100;
      if (pack.na) dmgBonus += pack.na / 100;
      if (pack.plunge) dmgBonus += pack.plunge / 100;
    }
    if (count >= 4 && bonus[4]) {
      if (bonus[4].critRate) critRate += bonus[4].critRate / 100;
      if (bonus[4].atkPct) atkPct += bonus[4].atkPct / 100;
    }
  };
  apply(setA, countA);
  apply(setB, countB);
  apply(setC, countC);
  if (erFloor > 0 && er * 100 + 1e-6 < erFloor) return null;
  if (objective === 'cv') return { score: cv, rv, cv, er };
  if (objective !== 'dmg') return { score: rv, rv, cv, er };
  const liveHp = base.baseHp * (1 + hpPct) + base.hpFlat + hp;
  const liveAtk = base.baseAtk * (1 + atkPct) + base.atkFlat + atk;
  const liveDef = base.baseDef * (1 + defPct) + base.defFlat + def;
  const scale = scaling === 'HP' ? liveHp : scaling === 'DEF' ? liveDef : scaling === 'EM' ? em : liveAtk;
  const crit = 1 + optClamp(critRate, 0, 1) * critDmg;
  const dmg = scale * (1 + Math.max(0, dmgBonus)) * crit;
  return { score: dmg, rv, cv, er, dmg };
}

function optPieceRank(piece, objective, rvProps) {
  if (objective === 'cv') return piece.cv || 0;
  return optPieceRv(piece.flat, rvProps);
}

function optPruneSlot(list, objective, rvProps, build) {
  if (list.length <= OPT_TOP_K) return list.slice();
  const wanted = {};
  ((build && build.sets) || []).forEach((item) => { wanted[optNormSet(item.name)] = true; });
  const ranked = list.slice().sort((a, b) => optPieceRank(b, objective, rvProps) - optPieceRank(a, objective, rvProps));
  const keep = [];
  const seen = {};
  ranked.forEach((piece) => {
    if (keep.length < OPT_TOP_K || wanted[piece.setKey]) {
      if (!seen[piece.id]) {
        seen[piece.id] = true;
        keep.push(piece);
      }
    }
  });
  return keep;
}

function optSearch(options) {
  const started = Date.now();
  const pieces = options.pieces || [];
  const avatarId = options.avatarId;
  const borrow = options.borrow !== false;
  const locked = options.locked || {};
  const objective = options.objective || 'rv';
  const setRule = options.setRule || 'any';
  const erFloor = optNum(options.erFloor, 0);
  const build = options.build || null;
  const element = options.element || null;
  const current = optCurrentPieces(pieces, avatarId);
  const rvProps = optRvProps(build);
  optPrepPieces(pieces, rvProps);
  const base = options.base || optLiveBase(options.details, options.character, current);
  const pool = optPool(pieces, avatarId, borrow, locked);
  const fitted = pool.filter((piece) => optGobletFits(piece, element));
  const usable = fitted.some((piece) => piece.slot === 'EQUIP_RING') ? fitted : pool;
  const bySlot = OPT_SLOTS.map((slot) => optPruneSlot(usable.filter((piece) => piece.slot === slot), objective, rvProps, build));
  optPrepPieces(pool, rvProps);
  if (bySlot.some((list) => !list.length)) {
    return { loadouts: [], ms: Date.now() - started, current: null, examined: 0 };
  }

  const currentScore = current.length === 5
    ? optScoreLoadout(current, objective, build, base, element, rvProps)
    : null;
  const top = [];
  let examined = 0;
  const combo = [null, null, null, null, null];
  const scaling = optScaling(build);
  const checkSets = setRule && setRule !== 'any';

  function remember(scored) {
    const packed = optFastStats(base, combo, element);
    const entry = {
      pieces: combo.slice(),
      score: scored.score,
      rv: packed.rv,
      cv: packed.cv,
      dmg: scored.dmg || optDamage(packed.stats, build),
      stats: packed.stats
    };
    let inserted = false;
    for (let index = 0; index < top.length; index += 1) {
      if (entry.score > top[index].score) {
        top.splice(index, 0, entry);
        inserted = true;
        break;
      }
    }
    if (!inserted && top.length < 3) top.push(entry);
    if (top.length > 3) top.pop();
  }

  for (let a = 0; a < bySlot[0].length; a += 1) {
    combo[0] = bySlot[0][a];
    for (let b = 0; b < bySlot[1].length; b += 1) {
      combo[1] = bySlot[1][b];
      for (let c = 0; c < bySlot[2].length; c += 1) {
        combo[2] = bySlot[2][c];
        for (let d = 0; d < bySlot[3].length; d += 1) {
          combo[3] = bySlot[3][d];
          for (let e = 0; e < bySlot[4].length; e += 1) {
            combo[4] = bySlot[4][e];
            examined += 1;
            if (checkSets && !optSetRuleOk(setRule, combo, build, current)) continue;
            const scored = optComboScore(base, combo, objective, build, element, erFloor, scaling);
            if (!scored) continue;
            if (top.length === 3 && scored.score <= top[2].score) continue;
            remember(scored);
          }
        }
      }
    }
  }

  top.forEach((entry) => {
    entry.sets = optSetSummary(entry.pieces);
  });

  return {
    loadouts: top,
    ms: Date.now() - started,
    current: currentScore,
    examined
  };
}

function optWeakestSlots(data, store, metric) {
  const pieces = optCollectPieces(data, store);
  return optRoster(data, store).map((entry) => {
    const owned = optCurrentPieces(pieces, entry.avatarId);
    const build = optActiveBuild(entry, store, null);
    const props = optRvProps(build);
    if (!owned.length) return null;
    let weakest = owned[0];
    let weakestScore = metric === 'cv' ? weakest.cv : optPieceRv(weakest.flat, props);
    owned.slice(1).forEach((piece) => {
      const score = metric === 'cv' ? piece.cv : optPieceRv(piece.flat, props);
      if (score < weakestScore) {
        weakest = piece;
        weakestScore = score;
      }
    });
    return {
      avatarId: entry.avatarId,
      name: entry.name,
      slot: weakest.slot,
      piece: weakest,
      score: weakestScore,
      metric: metric === 'cv' ? 'cv' : 'rv',
      build
    };
  }).filter(Boolean);
}

function optLeaderboard(data, store, metric) {
  const pieces = optCollectPieces(data, store);
  const roster = optRoster(data, store);
  const propsByOwner = {};
  roster.forEach((entry) => {
    propsByOwner[String(entry.avatarId)] = optRvProps(optActiveBuild(entry, store, null));
  });
  return pieces.map((piece) => {
    const rv = optPieceRv(piece.flat, propsByOwner[String(piece.ownerId)]);
    return {
      piece,
      cv: piece.cv,
      rv,
      score: metric === 'rv' ? rv : piece.cv
    };
  }).sort((a, b) => b.score - a.score);
}

function optSelect(options, value, onChange) {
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

function optNumber(value, min, max, step, onChange) {
  const field = document.createElement('input');
  field.type = 'number';
  field.min = String(min);
  field.max = String(max);
  field.step = String(step);
  field.value = String(value);
  field.addEventListener('change', () => onChange(Number(field.value)));
  return field;
}

function optPct(value) {
  return (value * 100).toFixed(1) + '%';
}

function optImprovement(after, before) {
  if (!before || before <= 0) return after > 0 ? 100 : 0;
  return ((after - before) / before) * 100;
}

function optPrimary(stats, build) {
  const scaling = optScaling(build);
  if (scaling === 'HP') return ['HP', Math.round(stats.hp)];
  if (scaling === 'DEF') return ['DEF', Math.round(stats.def)];
  if (scaling === 'EM') return ['EM', Math.round(stats.em)];
  return ['ATK', Math.round(stats.atk)];
}

function optRenderPiece(piece, targetId) {
  const row = el('div', 'opt-piece');
  if (piece.icon && typeof createImage === 'function') row.append(createImage(piece.icon, piece.setName || ''));
  const text = el('div');
  text.append(el('div', 'item-name', (piece.setName || optSlotLabel(piece.slot)) + ' · +' + piece.level));
  const main = optStatLine(piece.flat && piece.flat.reliquaryMainstat);
  if (main && main.prop && typeof propName === 'function' && typeof formatStat === 'function') {
    text.append(el('div', 'item-meta', optSlotLabel(piece.slot) + ' · ' + propName(main.prop) + ' ' + formatStat(main.prop, main.value)));
  } else {
    text.append(el('div', 'item-meta', optSlotLabel(piece.slot)));
  }
  const borrowed = String(piece.ownerId) !== String(targetId);
  const pill = el('span', 'opt-pill' + (borrowed ? ' opt-pill-borrow' : ' opt-pill-own'), borrowed
    ? optText('Pożyczony od ', 'Borrowed from ') + piece.ownerName
    : optText('Już założony', 'Already equipped'));
  text.append(pill);
  row.append(text);
  return row;
}

function optFillLoadouts(box, result, targetId, build, objective) {
  box.replaceChildren();
  if (!result.loadouts.length) {
    box.append(el('p', 'hub-intro', optText(
      'Brak loadoutu spełniającego zasady zestawu i próg ER%. Poluzuj ograniczenia albo odblokuj więcej postaci.',
      'No loadout meets the set rule and ER% floor. Loosen the constraints or unlock more characters.'
    )));
    return;
  }
  const before = result.current;
  result.loadouts.forEach((loadout, index) => {
    const panel = el('div', 'panel opt-loadout');
    const head = el('div', 'opt-loadout-head');
    head.append(el('h5', '', optText('Rekomendacja ', 'Recommendation ') + (index + 1)));
    const beforeScore = before ? (objective === 'cv' ? before.cv : objective === 'dmg' ? before.dmg : before.rv) : 0;
    const afterScore = objective === 'cv' ? loadout.cv : objective === 'dmg' ? loadout.dmg : loadout.rv;
    const gain = optImprovement(afterScore, beforeScore);
    head.append(el('span', 'opt-badge' + (gain >= 0 ? ' opt-badge-up' : ' opt-badge-down'), (gain >= 0 ? '+' : '') + gain.toFixed(1) + '%'));
    panel.append(head);
    panel.append(el('div', 'item-meta', optText('Zestaw: ', 'Sets: ') + loadout.sets));
    const beforeStats = before ? before.stats : loadout.stats;
    const rows = [
      ['CV', beforeStats.cv.toFixed(1), loadout.stats.cv.toFixed(1)],
      ['RV%', before ? before.rv.toFixed(0) + '%' : '–', loadout.rv.toFixed(0) + '%'],
      [optText('Szansa kryt.', 'CRIT Rate'), optPct(beforeStats.critRate), optPct(loadout.stats.critRate)],
      [optText('Obrażenia kryt.', 'CRIT DMG'), optPct(beforeStats.critDmg), optPct(loadout.stats.critDmg)],
      ['ER%', optPct(beforeStats.er), optPct(loadout.stats.er)]
    ];
    [['ATK', 'atk'], ['HP', 'hp'], ['DEF', 'def'], ['EM', 'em']].forEach(([label, key]) => {
      rows.push([label, String(Math.round(beforeStats[key])), String(Math.round(loadout.stats[key]))]);
    });
    rows.forEach(([name, from, to]) => {
      if (typeof statRow === 'function') panel.append(statRow(name, from + ' → ' + to));
      else panel.append(el('div', 'item-meta', name + ': ' + from + ' → ' + to));
    });
    loadout.pieces.forEach((piece) => panel.append(optRenderPiece(piece, targetId)));
    box.append(panel);
  });
  box.append(el('div', 'item-meta', optText(
    'Przeszukano ' + result.examined + ' kombinacji w ' + result.ms + ' ms.',
    'Searched ' + result.examined + ' combinations in ' + result.ms + ' ms.'
  )));
}

function optRenderAudit(wrapper, data, store) {
  const metricRow = el('div', 'tool-row');
  metricRow.append(el('span', 'tool-name', optText('Słaby slot według', 'Weak slot by')));
  metricRow.append(optSelect(
    [['rv', optText('RV ważone buildem', 'Build-Weighted RV')], ['cv', 'CV', 'CV']],
    opt.auditMetric,
    (value) => { opt.auditMetric = value; renderArtifactOptimizer(); }
  ));
  wrapper.append(metricRow);

  const weakPanel = el('div', 'panel');
  weakPanel.append(el('h5', '', optText('Najsłabsze sloty gabloty', 'Weakest showcase slots')));
  optWeakestSlots(data, store, opt.auditMetric).forEach((row) => {
    const line = el('div', 'opt-weak');
    line.append(el('span', 'opt-weak-name', row.name));
    line.append(el('span', 'item-meta', optSlotLabel(row.slot) + ' · ' + (row.metric === 'cv' ? 'CV ' + row.score.toFixed(1) : 'RV ' + row.score.toFixed(0) + '%')));
    weakPanel.append(line);
  });
  wrapper.append(weakPanel);

  const boardHead = el('div', 'tool-row');
  boardHead.append(el('span', 'tool-name', optText('Ranking artefaktów', 'Artifact leaderboard')));
  boardHead.append(optSelect(
    [['cv', 'CV', 'CV'], ['rv', 'RV', 'RV']],
    opt.boardMetric,
    (value) => { opt.boardMetric = value; renderArtifactOptimizer(); }
  ));
  wrapper.append(boardHead);

  const board = el('div', 'panel');
  optLeaderboard(data, store, opt.boardMetric).forEach((row, index) => {
    const line = el('div', 'opt-leader');
    line.append(el('span', 'opt-rank', String(index + 1)));
    if (row.piece.icon && typeof createImage === 'function') line.append(createImage(row.piece.icon, row.piece.setName || ''));
    const text = el('div');
    text.append(el('div', 'item-name', row.piece.setName || optSlotLabel(row.piece.slot)));
    text.append(el('div', 'item-meta', row.piece.ownerName + ' · ' + optSlotLabel(row.piece.slot) + ' · CV ' + row.cv.toFixed(1) + ' · RV ' + row.rv.toFixed(0) + '%'));
    line.append(text);
    board.append(line);
  });
  wrapper.append(board);
}

function renderArtifactOptimizer() {
  const seq = ++opt.seq;
  hub.title.textContent = optText('Optymalizator artefaktów', 'Artifact Optimizer');
  const wrapper = el('div', 'tool tool-wide');
  wrapper.append(el('p', 'hub-intro', optText(
    'Przeszukaj założone artefakty z aktualnej gabloty Enka. Tryb loadoutu zwraca Top 3 kombinacje, a audyt wskazuje najsłabszy slot każdej postaci.',
    'Search equipped artifacts from the current Enka showcase. Loadout mode returns the Top 3 combinations, and the audit highlights each character\'s weakest slot.'
  )));

  if (!state.last || !state.last.data || !(state.last.data.avatarInfoList || []).length) {
    wrapper.append(el('p', 'hub-intro', optText(
      'Najpierw wyszukaj gracza z publiczną gablotą.',
      'Search a player with a public showcase first.'
    )));
    hub.body.replaceChildren(wrapper);
    return;
  }

  const data = state.last.data;
  const store = state.last.store;
  const roster = optRoster(data, store);
  const pieces = optCollectPieces(data, store);

  const modeRow = el('div', 'tool-controls');
  [['loadout', optText('Optymalizacja loadoutu', 'Loadout Optimizer')], ['audit', optText('Audyt i ranking', 'Audit and leaderboard')]].forEach(([id, label]) => {
    const button = el('button', 'action-button' + (opt.mode === id ? ' on' : ''), label);
    button.type = 'button';
    button.addEventListener('click', () => { opt.mode = id; renderArtifactOptimizer(); });
    modeRow.append(button);
  });
  wrapper.append(modeRow);

  if (opt.mode === 'audit') {
    optRenderAudit(wrapper, data, store);
    hub.body.replaceChildren(wrapper);
    return;
  }

  if (!roster.some((entry) => String(entry.avatarId) === String(opt.avatarId))) {
    opt.avatarId = roster[0].avatarId;
  }
  const current = roster.find((entry) => String(entry.avatarId) === String(opt.avatarId)) || roster[0];
  const builds = optBuildsFor(current, store);
  if (!builds.some((item) => item.id === opt.buildId)) {
    const active = optActiveBuild(current, store, null);
    opt.buildId = active && active.id ? active.id : (builds[0] && builds[0].id) || '';
  }
  const build = optActiveBuild(current, store, opt.buildId);
  if (opt._erOwner !== String(current.avatarId) + ':' + String(opt.buildId)) {
    opt.erFloor = optErTarget(build);
    opt._erOwner = String(current.avatarId) + ':' + String(opt.buildId);
  }

  const controls = el('div', 'panel');
  controls.append(el('h5', '', optText('Ustawienia', 'Settings')));

  const charRow = el('div', 'tool-row');
  charRow.append(el('span', 'tool-name', optText('Postać', 'Character')));
  charRow.append(optSelect(roster.map((entry) => [String(entry.avatarId), entry.name]), String(current.avatarId), (value) => {
    opt.avatarId = Number(value);
    opt.buildId = null;
    renderArtifactOptimizer();
  }));
  controls.append(charRow);

  const buildRow = el('div', 'tool-row');
  buildRow.append(el('span', 'tool-name', optText('Build', 'Build')));
  const buildOptions = builds.length
    ? builds.map((item) => [item.id, (item.role || item.category || item.id) + (item.sets && item.sets[0] ? ' · ' + item.sets.map((set) => set.name).join(' + ') : '')])
    : [['', optText('Brak katalogu buildów', 'No build catalogue')]];
  buildRow.append(optSelect(buildOptions, opt.buildId || '', (value) => {
    opt.buildId = value;
    renderArtifactOptimizer();
  }));
  controls.append(buildRow);

  const objRow = el('div', 'tool-row');
  objRow.append(el('span', 'tool-name', optText('Cel', 'Objective')));
  objRow.append(optSelect(OPT_OBJECTIVES.map(([id, pl, en]) => [id, optText(pl, en)]), opt.objective, (value) => {
    opt.objective = value;
    renderArtifactOptimizer();
  }));
  controls.append(objRow);

  const setRow = el('div', 'tool-row');
  setRow.append(el('span', 'tool-name', optText('Zasada zestawu', 'Set rule')));
  setRow.append(optSelect(OPT_SET_RULES.map(([id, pl, en]) => [id, optText(pl, en)]), opt.setRule, (value) => {
    opt.setRule = value;
    renderArtifactOptimizer();
  }));
  controls.append(setRow);

  const erRow = el('div', 'tool-row');
  erRow.append(el('span', 'tool-name', optText('Minimalne ER%', 'Minimum ER%')));
  erRow.append(optNumber(opt.erFloor, 100, 400, 1, (value) => {
    opt.erFloor = optClamp(optNum(value, 100), 0, 400);
    renderArtifactOptimizer();
  }));
  controls.append(erRow);

  const borrowRow = el('label', 'plan-char');
  const borrowBox = document.createElement('input');
  borrowBox.type = 'checkbox';
  borrowBox.checked = opt.borrow;
  borrowBox.addEventListener('change', () => {
    opt.borrow = borrowBox.checked;
    renderArtifactOptimizer();
  });
  borrowRow.append(borrowBox, el('span', '', optText('Pozwól pożyczać artefakty od innych postaci z gabloty', 'Allow borrowing artifacts from other showcase characters')));
  controls.append(borrowRow);

  if (opt.borrow) {
    const lockPanel = el('div', 'opt-locks');
    lockPanel.append(el('div', 'item-meta', optText('Zablokuj postacie, których artefaktów nie wolno pożyczać:', 'Lock characters whose artifacts must not be borrowed:')));
    roster.forEach((entry) => {
      if (String(entry.avatarId) === String(current.avatarId)) return;
      const row = el('label', 'plan-char');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = Boolean(opt.locked[String(entry.avatarId)]);
      box.addEventListener('change', () => {
        opt.locked[String(entry.avatarId)] = box.checked;
        renderArtifactOptimizer();
      });
      row.append(box, el('span', '', entry.name));
      lockPanel.append(row);
    });
    controls.append(lockPanel);
  }
  wrapper.append(controls);

  const results = el('div', 'opt-results');
  wrapper.append(results);
  hub.body.replaceChildren(wrapper);
  if (seq !== opt.seq) return;

  const search = optSearch({
    pieces,
    avatarId: current.avatarId,
    details: current.details,
    character: current.character,
    borrow: opt.borrow,
    locked: opt.locked,
    objective: opt.objective,
    setRule: opt.setRule,
    erFloor: opt.erFloor,
    build,
    element: current.character && current.character.Element
  });
  optFillLoadouts(results, search, current.avatarId, build, opt.objective);
}

if (typeof closeHub === 'function') {
  const optBaseClose = closeHub;
  closeHub = function () {
    opt.seq += 1;
    optBaseClose();
  };
}
