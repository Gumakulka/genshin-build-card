import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
function test(name, run) {
  run();
  passed += 1;
  console.log('OK ' + name);
}

function node() {
  return {
    children: [],
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    style: { setProperty() {} },
    setAttribute() {},
    addEventListener() {},
    append() {},
    replaceChildren() {},
    removeAttribute() {}
  };
}

const saved = {};
const ctx = vm.createContext({
  console,
  state: { lang: 'en', last: null, selectedId: null, rvStats: [], targets: {} },
  DEFAULT_RV: ['FIGHT_PROP_CRITICAL', 'FIGHT_PROP_CRITICAL_HURT', 'FIGHT_PROP_ATTACK_PERCENT'],
  DEFAULT_TARGETS: { critRate: 70, critDmg: 140, er: 100 },
  MAX_ROLLS: {
    FIGHT_PROP_CRITICAL: 3.9,
    FIGHT_PROP_CRITICAL_HURT: 7.8,
    FIGHT_PROP_ATTACK_PERCENT: 5.8,
    FIGHT_PROP_HP_PERCENT: 5.8,
    FIGHT_PROP_DEFENSE_PERCENT: 7.3,
    FIGHT_PROP_CHARGE_EFFICIENCY: 6.5,
    FIGHT_PROP_ELEMENT_MASTERY: 23,
    FIGHT_PROP_ATTACK: 19,
    FIGHT_PROP_HP: 299,
    FIGHT_PROP_DEFENSE: 23
  },
  document: {
    body: { append() {}, classList: { add() {}, remove() {} }, addEventListener() {} },
    addEventListener() {},
    createTextNode: (text) => ({ textContent: text }),
    getElementById: () => node()
  },
  languageHooks: [],
  el: () => node(),
  icon: () => node(),
  loadSetting: (key, fallback) => (saved[key] !== undefined ? saved[key] : fallback),
  saveSetting: (key, value) => { saved[key] = value; },
  loadJsonSetting: (key, fallback) => (saved[key] !== undefined ? saved[key] : fallback),
  saveJsonSetting: (key, value) => { saved[key] = value; },
  sanitizeList: (value, fallback) => (Array.isArray(value) ? value : fallback),
  sanitizeObject: (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {}),
  sanitizeRvStats: (value) => (Array.isArray(value) ? value : ['FIGHT_PROP_CRITICAL', 'FIGHT_PROP_CRITICAL_HURT', 'FIGHT_PROP_ATTACK_PERCENT']),
  sanitizeTargets: (value) => Object.assign({ critRate: 70, critDmg: 140, er: 100 }, value && typeof value === 'object' ? value : {}),
  sanitizeBuildPick: (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {}),
  findDetails: () => null
});

vm.runInContext(readFileSync(resolve(root, 'src/js/data/builds.js'), 'utf8'), ctx);
vm.runInContext(readFileSync(resolve(root, 'src/js/ui/helpers.js'), 'utf8'), ctx);
vm.runInContext(readFileSync(resolve(root, 'src/js/features/hub.js'), 'utf8'), ctx);
const run = (source) => vm.runInContext(source, ctx);

const furina = run('BUILD_CATALOGUE.characters["10000089"].builds[0]');
const nahida = run('BUILD_CATALOGUE.characters["10000073"].builds[0]');
const zhongli = run('BUILD_CATALOGUE.characters["10000030"].builds[0]');

test('Furina RV uses HP and ER instead of fixed CRIT+ATK', () => {
  const props = run('buildRvProps(BUILD_CATALOGUE.characters["10000089"].builds[0])');
  assert.ok(props.includes('FIGHT_PROP_HP_PERCENT'));
  assert.ok(props.includes('FIGHT_PROP_CHARGE_EFFICIENCY'));
  assert.ok(props.includes('FIGHT_PROP_CRITICAL'));
});
test('Nahida RV prioritizes EM', () => {
  const props = run('buildRvProps(BUILD_CATALOGUE.characters["10000073"].builds[0])');
  assert.equal(props[0], 'FIGHT_PROP_ELEMENT_MASTERY');
});
test('support HP build gets HP and ER targets rather than 70/140/100 only', () => {
  const targets = run('buildDerivedTargets(BUILD_CATALOGUE.characters["10000030"].builds[0])');
  assert.ok(targets.hp);
  assert.ok(targets.er >= 100);
  assert.ok(targets.critRate < 70);
});
test('EM carry gets an EM target', () => {
  const targets = run('buildDerivedTargets(BUILD_CATALOGUE.characters["10000073"].builds[0])');
  assert.equal(targets.em, 800);
});
test('4-pc set match succeeds when four recommended pieces are equipped', () => {
  ctx.store = { loc: { en: { 11: 'Golden Troupe' } } };
  ctx.details = {
    equipList: [0, 1, 2, 3].map(() => ({ flat: { itemType: 'ITEM_RELIQUARY', setNameTextMapHash: 11 } }))
  };
  const match = run('buildSetMatch(BUILD_CATALOGUE.characters["10000089"].builds[0], details.equipList, store)');
  assert.equal(match.ok, true);
});
test('2+2 set match requires both recommended sets', () => {
  ctx.store = { loc: { en: { 21: 'Husk of Opulent Dreams', 22: 'Emblem of Severed Fate', 23: 'Noblesse Oblige' } } };
  const good = [
    { flat: { itemType: 'ITEM_RELIQUARY', setNameTextMapHash: 21 } },
    { flat: { itemType: 'ITEM_RELIQUARY', setNameTextMapHash: 21 } },
    { flat: { itemType: 'ITEM_RELIQUARY', setNameTextMapHash: 22 } },
    { flat: { itemType: 'ITEM_RELIQUARY', setNameTextMapHash: 22 } }
  ];
  const bad = good.map((item, index) => (index < 2 ? item : { flat: { itemType: 'ITEM_RELIQUARY', setNameTextMapHash: 23 } }));
  ctx.good = good;
  ctx.bad = bad;
  assert.equal(run('buildSetMatch(BUILD_CATALOGUE.characters["10000055"].builds[0], good, store).ok'), true);
  assert.equal(run('buildSetMatch(BUILD_CATALOGUE.characters["10000055"].builds[0], bad, store).ok'), false);
});
test('best-fit scoring prefers the build whose main stats and set match', () => {
  ctx.store = { loc: { en: { 31: 'Noblesse Oblige', 32: 'Maiden Beloved' } } };
  ctx.details = {
    avatarId: 10000032,
    skillDepotId: 3201,
    fightPropMap: { 20: 0.4, 22: 0.8, 23: 1.8 },
    equipList: [
      { flat: { itemType: 'ITEM_RELIQUARY', equipType: 'EQUIP_SHOES', setNameTextMapHash: 31, reliquaryMainstat: { mainPropId: 'FIGHT_PROP_HP_PERCENT' }, reliquarySubstats: [{ appendPropId: 'FIGHT_PROP_HP_PERCENT', statValue: 5.8 }] } },
      { flat: { itemType: 'ITEM_RELIQUARY', equipType: 'EQUIP_RING', setNameTextMapHash: 31, reliquaryMainstat: { mainPropId: 'FIGHT_PROP_HP_PERCENT' } } },
      { flat: { itemType: 'ITEM_RELIQUARY', equipType: 'EQUIP_DRESS', setNameTextMapHash: 31, reliquaryMainstat: { mainPropId: 'FIGHT_PROP_HEAL_ADD' } } },
      { flat: { itemType: 'ITEM_RELIQUARY', setNameTextMapHash: 31 } }
    ]
  };
  ctx.character = { NameTextMapHash: 1 };
  const picked = run('resolveActiveBuild(character, store, details).build.role');
  assert.equal(picked, 'Support');
});
test('traveler lookup uses skillDepotId', () => {
  const entry = run('catalogueEntryFor(10000005, 504, "Traveler")');
  assert.equal(entry.element, 'anemo');
});
test('hubFindBuild stays compatible with the showcase tuple reader', () => {
  ctx.character = { NameTextMapHash: 1 };
  ctx.store = { loc: { en: { 1: 'Nahida' } }, characters: {} };
  const build = run('hubFindBuild(character, store)');
  assert.equal(typeof build[3], 'string');
  assert.match(build[3], /EM/);
  assert.equal(build.category, 'Sub-DPS');
});

console.log('Passed ' + passed + ' build-aware tests.');
void furina;
void nahida;
void zhongli;
