#!/usr/bin/env node
/* Pobiera listę buildów z Game8, mapuje postacie na identyfikatory Enki i zapisuje src/js/data/builds.js.
   Uruchomienie: node scripts/update-builds.mjs */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const GAME8_URL = 'https://game8.co/games/Genshin-Impact/archives/530535';
const ENKA_AVATARS = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi/avatars.json';
const ENKA_LOCS = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi/locs.json';
const YATTA_AVATARS = 'https://gi.yatta.moe/api/v2/en/avatar';
const OUT_FILE = resolve(ROOT, 'src/js/data/builds.js');
const USER_AGENT = 'Mozilla/5.0 (compatible; genshin-build-card/1.0; +https://github.com/Gumakulka/genshin-build-card)';
const MIN_CHARACTERS = 80;
const MIN_BUILDS = 80;

const TRAVELER_IDS = { 10000005: 'boy', 10000007: 'girl' };
const TRAVELER_DEPOTS = {
  502: { element: 'pyro', avatarId: 10000005 },
  503: { element: 'hydro', avatarId: 10000005 },
  504: { element: 'anemo', avatarId: 10000005 },
  505: { element: 'cryo', avatarId: 10000005 },
  506: { element: 'geo', avatarId: 10000005 },
  507: { element: 'electro', avatarId: 10000005 },
  508: { element: 'dendro', avatarId: 10000005 },
  702: { element: 'pyro', avatarId: 10000007 },
  703: { element: 'hydro', avatarId: 10000007 },
  704: { element: 'anemo', avatarId: 10000007 },
  705: { element: 'cryo', avatarId: 10000007 },
  706: { element: 'geo', avatarId: 10000007 },
  707: { element: 'electro', avatarId: 10000007 },
  708: { element: 'dendro', avatarId: 10000007 }
};
const TRAVELER_ELEMENT_DEPOTS = {
  pyro: [502, 702],
  hydro: [503, 703],
  anemo: [504, 704],
  cryo: [505, 705],
  geo: [506, 706],
  electro: [507, 707],
  dendro: [508, 708]
};
const ELEMENT_FROM_LABEL = {
  Anemo: 'anemo', Cryo: 'cryo', Dendro: 'dendro', Electro: 'electro',
  Geo: 'geo', Hydro: 'hydro', Pyro: 'pyro'
};

const HTML_ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", rsquo: "'", lsquo: "'" };

export function decodeEntities(text) {
  return String(text || '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, name) => {
      const key = name.toLowerCase();
      if (key.startsWith('#x')) return String.fromCharCode(parseInt(key.slice(2), 16));
      if (key.startsWith('#')) return String.fromCharCode(Number(key.slice(1)));
      return Object.prototype.hasOwnProperty.call(HTML_ENTITIES, key) ? HTML_ENTITIES[key] : match;
    })
    .replace(/[\u2018\u2019]/g, "'");
}

function stripTags(html) {
  return decodeEntities(String(html || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function extractTables(html) {
  return String(html || '').match(/<table\b[\s\S]*?<\/table>/gi) || [];
}

function extractRows(tableHtml) {
  return String(tableHtml || '').match(/<tr\b[\s\S]*?<\/tr>/gi) || [];
}

function extractCells(rowHtml) {
  return String(rowHtml || '').match(/<t[dh]\b[\s\S]*?<\/t[dh]>/gi) || [];
}

function attr(tag, name) {
  const source = String(tag || '');
  const single = new RegExp(name + "\\s*=\\s*'([\\s\\S]*?)'(?=\\s+[A-Za-z_:]|\\s*/?>)", 'i').exec(source);
  if (single) return decodeEntities(single[1]);
  const dbl = new RegExp(name + '\\s*=\\s*"([\\s\\S]*?)"(?=\\s+[A-Za-z_:]|\\s*/?>)', 'i').exec(source);
  if (dbl) return decodeEntities(dbl[1]);
  const bare = new RegExp(name + '\\s*=\\s*([^\\s>]+)', 'i').exec(source);
  return bare ? decodeEntities(bare[1]) : '';
}

function linkText(html) {
  const match = /<a\b[^>]*>([\s\S]*?)<\/a>/i.exec(html);
  return match ? stripTags(match[1]) : '';
}

function imgAlts(html) {
  return [...String(html || '').matchAll(/<img\b[^>]*>/gi)].map((match) => attr(match[0], 'alt'));
}

export function statTokens(raw) {
  const text = decodeEntities(String(raw || ''))
    .replace(/\bCrit\b/g, 'CRIT')
    .replace(/CRIT Rate%/gi, 'CRIT Rate')
    .replace(/Healing Bonus%/gi, 'Healing Bonus')
    .replace(/Energy Recharge%/gi, 'Energy Recharge')
    .replace(/CRIT Rate\s*\/\s*DMG/gi, 'CRIT Rate / CRIT DMG')
    .replace(/CRIT Rate\/DMG/gi, 'CRIT Rate / CRIT DMG')
    .replace(/CRIT\/Elemental Mastery/gi, 'CRIT Rate / CRIT DMG / Elemental Mastery')
    .replace(/\./g, ' / ');
  const codes = [];
  text.split(/\s*(?:\/|,|\bor\b)\s*/i).forEach((part) => {
    const token = statCode(part);
    if (token && !codes.includes(token)) codes.push(token);
  });
  return codes;
}

export function statCode(raw) {
  const s = String(raw || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!s) return null;
  if (/crit(?:ical)?\s*rate/.test(s)) return 'CR';
  if (/crit(?:ical)?\s*(?:dmg|damage)/.test(s)) return 'CD';
  if (/energy recharge/.test(s)) return 'ER';
  if (/elemental mastery/.test(s)) return 'EM';
  if (/healing/.test(s)) return 'HB';
  if (/physical/.test(s)) return 'PD';
  if (/(?:dmg|damage)(?:\s+bonus)?$/.test(s) || /element dmg/.test(s)) return 'ED';
  if (/^atk%$|^attack%$/.test(s) || s === 'atk %') return 'AT';
  if (/^hp%$/.test(s)) return 'HP';
  if (/^def%$/.test(s)) return 'DF';
  if (/^atk$|^attack$/.test(s)) return 'AF';
  if (/^hp$|^flat hp$/.test(s)) return 'HF';
  if (/^def$|^defense$/.test(s)) return 'DFF';
  if (s.includes('%')) {
    if (/atk|attack/.test(s)) return 'AT';
    if (/\bhp\b/.test(s)) return 'HP';
    if (/def/.test(s)) return 'DF';
  }
  return null;
}

export function normalizeRole(role) {
  const s = String(role || '').toLowerCase();
  if (/sub[\s-]?dps/.test(s)) return 'Sub-DPS';
  if (/\bdps\b/.test(s)) return 'DPS';
  if (/support|buffer|shielder|healer/.test(s)) return 'Support';
  if (/swirl|bloom|hyperbloom|burgeon/.test(s)) return 'Support';
  if (/physical|electro|anemo|cryo|pyro|hydro|geo|dendro|aggravate|melt|freeze/.test(s)) return 'DPS';
  return 'Support';
}

function slugRole(role, index) {
  const base = String(role || 'build').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'build';
  return index ? base + '-' + (index + 1) : base;
}

function parseSets(cellHtml) {
  const sets = [];
  const blocks = String(cellHtml || '').split(/<div\b[^>]*class=['"]align['"][^>]*>/i).slice(1);
  blocks.forEach((block) => {
    const piece = /\((\d)-pc\)/i.exec(block);
    if (!piece) return;
    const named = linkText(block);
    const alts = imgAlts(block);
    const setAlt = alts.find((alt) => /^Genshin\s*-\s+/i.test(alt) && !/Hourglass|Goblet|Circlet/i.test(alt));
    const name = named || (setAlt ? setAlt.replace(/^Genshin\s*-\s+/i, '').trim() : stripTags(block).replace(/\(\d-pc\)/i, '').trim());
    if (name) sets.push({ name, pieces: Number(piece[1]) });
  });
  return sets;
}

function parseWeapon(cellHtml) {
  const blocks = String(cellHtml || '').split(/<div\b[^>]*class=['"]align['"][^>]*>/i).slice(1);
  for (const block of blocks) {
    if (/\(\d-pc\)/i.test(block)) continue;
    if (/Hourglass|Goblet|Circlet/i.test(imgAlts(block).join(' '))) continue;
    const named = linkText(block);
    if (named) return named;
    const alts = imgAlts(block);
    const weaponAlt = alts.find((alt) => / Image$/i.test(alt) && !/^Genshin Impact/i.test(alt));
    if (weaponAlt) return weaponAlt.replace(/ Image$/i, '').trim();
    const text = stripTags(block);
    if (text && !/Hourglass|Goblet|Circlet|Main Stats|Sub Stats/i.test(text)) return text;
  }
  return '';
}

function slotFromAlt(alt) {
  if (/Hourglass|Sands/i.test(alt)) return 'sands';
  if (/Goblet/i.test(alt)) return 'goblet';
  if (/Circlet/i.test(alt)) return 'circlet';
  return null;
}

function parseMains(cellHtml) {
  const mains = { sands: [], goblet: [], circlet: [] };
  const blocks = String(cellHtml || '').split(/<div\b[^>]*class=['"]align['"][^>]*>/i).slice(1);
  blocks.forEach((block) => {
    const slot = imgAlts(block).map(slotFromAlt).find(Boolean);
    if (!slot) return;
    const cut = block.split(/Sub Stats/i)[0];
    const text = stripTags(cut).replace(/^:\s*/, '');
    mains[slot] = statTokens(text);
  });
  if (!mains.sands.length || !mains.goblet.length || !mains.circlet.length) {
    const labeled = stripTags(cellHtml);
    const match = /(?:Hourglass|Sands)\s*:?\s*(.*?)\s+(?:Goblet)\s*:?\s*(.*?)\s+(?:Circlet)\s*:?\s*(.*?)(?:Sub Stats|$)/i.exec(labeled);
    if (match) {
      mains.sands = statTokens(match[1]);
      mains.goblet = statTokens(match[2]);
      mains.circlet = statTokens(match[3]);
    }
  }
  return mains;
}

function parseSubs(cellHtml) {
  const html = String(cellHtml || '');
  const index = html.search(/Sub Stats/i);
  if (index < 0) return [];
  const text = stripTags(html.slice(index).replace(/Sub Stats:?/i, ' '));
  const codes = [];
  text.split(/[•·]|,(?!\s*or\b)/i).forEach((part) => {
    statTokens(part).forEach((token) => {
      if (!codes.includes(token)) codes.push(token);
    });
  });
  return codes.slice(0, 8);
}

function parseRole(cellHtml) {
  const bold = /<b\b[^>]*>([\s\S]*?)<\/b>/i.exec(cellHtml);
  return bold ? stripTags(bold[1]) : stripTags(cellHtml).split(' ')[0] || '';
}

export function parseBuildCell(cellHtml) {
  const role = parseRole(cellHtml);
  const mains = parseMains(cellHtml);
  const substats = parseSubs(cellHtml);
  if (!role || !mains.sands.length || !mains.goblet.length || !mains.circlet.length || !substats.length) return null;
  return {
    role,
    category: normalizeRole(role),
    weapon: parseWeapon(cellHtml),
    sets: parseSets(cellHtml),
    sands: mains.sands,
    goblet: mains.goblet,
    circlet: mains.circlet,
    substats
  };
}

function isBuildTable(tableHtml) {
  const rows = extractRows(tableHtml);
  if (!rows.length) return false;
  const heads = extractCells(rows[0]).map(stripTags);
  return heads[0] === 'Character' && heads.some((head) => head === 'Build');
}

export function parseGame8Builds(html) {
  const tables = extractTables(html).filter(isBuildTable);
  const table = tables.sort((a, b) => b.length - a.length)[0] || '';
  const rows = extractRows(table).slice(1);
  const characters = [];
  rows.forEach((row) => {
    const cells = extractCells(row);
    if (cells.length < 2) return;
    const name = stripTags(cells[0]);
    if (!name || /^(Character|Dendro|Geo|Cryo)$/i.test(name)) return;
    const builds = cells.slice(1).map(parseBuildCell).filter(Boolean);
    if (!builds.length) return;
    const used = {};
    builds.forEach((build) => {
      const slug = slugRole(build.role, 0);
      used[slug] = (used[slug] || 0) + 1;
      build.id = used[slug] > 1 ? slug + '-' + used[slug] : slug;
    });
    characters.push({ name, builds });
  });
  return characters;
}

export function parseUpdatedLabel(html) {
  const match = /Last updated on:\s*([^<\n]+)/i.exec(html);
  return match ? stripTags(match[1]) : '';
}

function englishNames(avatars, locs) {
  const en = (locs && locs.en) || {};
  const list = [];
  Object.keys(avatars || {}).forEach((id) => {
    if (!/^\d+$/.test(id)) return;
    const avatar = avatars[id];
    const hash = avatar && avatar.NameTextMapHash;
    const name = hash !== undefined ? en[String(hash)] : null;
    if (typeof name === 'string') list.push({ avatarId: Number(id), name, side: String(avatar.SideIconName || '') });
  });
  return list;
}

function yattaNames(yatta) {
  const items = (yatta && yatta.data && yatta.data.items) || {};
  return Object.keys(items).map((id) => ({ id, name: items[id] && items[id].name, element: items[id] && items[id].element }));
}

function matchAvatar(game8Name, roster) {
  const exact = roster.filter((entry) => entry.name === game8Name);
  if (exact.length === 1) return exact[0];
  const loose = roster.filter((entry) => entry.name === game8Name || entry.name.endsWith(' ' + game8Name) || entry.name.startsWith(game8Name + ' '));
  return loose.length === 1 ? loose[0] : null;
}

export function mapCatalogue(parsed, roster, meta) {
  const characters = {};
  const travelers = {};
  const byName = {};
  const unmatched = [];

  parsed.forEach((entry) => {
    const traveler = /^Traveler\s*\((Anemo|Cryo|Dendro|Electro|Geo|Hydro|Pyro)\)$/i.exec(entry.name);
    if (traveler) {
      const element = ELEMENT_FROM_LABEL[traveler[1][0].toUpperCase() + traveler[1].slice(1).toLowerCase()] || traveler[1].toLowerCase();
      travelers[element] = {
        name: entry.name,
        element,
        skillDepotIds: TRAVELER_ELEMENT_DEPOTS[element].slice(),
        avatarIds: [10000005, 10000007],
        builds: entry.builds
      };
      byName[entry.name] = { type: 'traveler', element };
      byName['Traveler'] = byName['Traveler'] || { type: 'traveler', element: 'anemo' };
      return;
    }
    const hit = matchAvatar(entry.name, roster);
    if (!hit) {
      unmatched.push(entry.name);
      return;
    }
    characters[String(hit.avatarId)] = {
      avatarId: hit.avatarId,
      name: hit.name,
      game8Name: entry.name,
      builds: entry.builds
    };
    byName[entry.name] = { type: 'character', avatarId: hit.avatarId };
    byName[hit.name] = { type: 'character', avatarId: hit.avatarId };
  });

  return {
    source: GAME8_URL,
    sourceName: 'Game8',
    updated: meta.updated || null,
    updatedLabel: meta.updatedLabel || '',
    generatedAt: meta.generatedAt || Date.now(),
    travelerDepots: TRAVELER_DEPOTS,
    characters,
    travelers,
    byName,
    unmatched
  };
}

function serializeCatalogue(catalogue) {
  const payload = {
    source: catalogue.source,
    sourceName: catalogue.sourceName,
    updated: catalogue.updated,
    updatedLabel: catalogue.updatedLabel,
    generatedAt: catalogue.generatedAt,
    travelerDepots: catalogue.travelerDepots,
    characters: catalogue.characters,
    travelers: catalogue.travelers,
    byName: catalogue.byName
  };
  return '/* Wygenerowane przez scripts/update-builds.mjs. Nie edytuj ręcznie. */\nconst BUILD_CATALOGUE = ' +
    JSON.stringify(payload, null, 2) + ';\n';
}

async function fetchText(url) {
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: '*/*' } });
  if (!response.ok) throw new Error(url + ' HTTP ' + response.status);
  return response.text();
}

async function fetchJson(url) {
  return JSON.parse(await fetchText(url));
}

export async function buildCatalogue() {
  const [html, avatars, locs, yatta] = await Promise.all([
    fetchText(GAME8_URL),
    fetchJson(ENKA_AVATARS).catch(() => null),
    fetchJson(ENKA_LOCS).catch(() => null),
    fetchJson(YATTA_AVATARS).catch(() => null)
  ]);
  const parsed = parseGame8Builds(html);
  let roster = englishNames(avatars || {}, locs || {});
  if (roster.length < MIN_CHARACTERS) {
    roster = yattaNames(yatta).filter((entry) => /^\d+$/.test(String(entry.id))).map((entry) => ({
      avatarId: Number(entry.id),
      name: entry.name,
      side: ''
    }));
  }
  const catalogue = mapCatalogue(parsed, roster, {
    updatedLabel: parseUpdatedLabel(html),
    updated: Date.now(),
    generatedAt: Date.now()
  });
  const characterCount = Object.keys(catalogue.characters).length;
  const travelerCount = Object.keys(catalogue.travelers).length;
  const buildCount = Object.values(catalogue.characters).reduce((sum, entry) => sum + entry.builds.length, 0) +
    Object.values(catalogue.travelers).reduce((sum, entry) => sum + entry.builds.length, 0);
  if (characterCount < MIN_CHARACTERS || travelerCount < 7 || buildCount < MIN_BUILDS) {
    throw new Error('Parse coverage too low: characters=' + characterCount + ' travelers=' + travelerCount + ' builds=' + buildCount + ' unmatched=' + catalogue.unmatched.join(','));
  }
  if (catalogue.unmatched.length) {
    throw new Error('Unmatched Game8 names: ' + catalogue.unmatched.join(', '));
  }
  return catalogue;
}

async function main() {
  const catalogue = await buildCatalogue();
  writeFileSync(OUT_FILE, serializeCatalogue(catalogue));
  const characters = Object.keys(catalogue.characters).length;
  const travelers = Object.keys(catalogue.travelers).length;
  const builds = Object.values(catalogue.characters).reduce((sum, entry) => sum + entry.builds.length, 0) +
    Object.values(catalogue.travelers).reduce((sum, entry) => sum + entry.builds.length, 0);
  console.log('Wrote ' + OUT_FILE);
  console.log('Characters: ' + characters + ', Traveler elements: ' + travelers + ', builds: ' + builds);
  console.log('Source updated: ' + (catalogue.updatedLabel || 'unknown'));
}

const invoked = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (invoked) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
