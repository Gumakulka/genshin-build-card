import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
function test(name, run) { run(); passed++; console.log('OK ' + name); }
const document = { activeElement: null };
class Node {
  constructor(tag, className = '', text = '') {
    this.tagName = tag;
    this.className = className;
    this.children = [];
    this.parentNode = null;
    this.dataset = {};
    this.attributes = {};
    this.events = {};
    this.hidden = false;
    this._text = text;
    this.style = { setProperty() {} };
    this.classList = {
      contains: (name) => this.className.split(' ').includes(name),
      add: (name) => { if (!this.classList.contains(name)) this.className = (this.className + ' ' + name).trim(); },
      remove: (name) => { this.className = this.className.split(' ').filter((item) => item !== name).join(' '); },
      toggle: (name, force) => force ? this.classList.add(name) : this.classList.remove(name)
    };
  }
  get textContent() { return this._text + this.children.map((child) => child.textContent).join(''); }
  set textContent(value) { this._text = value; this.children.forEach((child) => { child.parentNode = null; }); this.children = []; }
  append(...nodes) { nodes.forEach((node) => { node.remove(); node.parentNode = this; this.children.push(node); }); }
  replaceChildren(...nodes) { this.textContent = ''; this.append(...nodes); }
  prepend(node) { node.remove(); node.parentNode = this; this.children.unshift(node); }
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter((node) => node !== this); this.parentNode = null; }
  before(node) { const parent = this.parentNode; node.remove(); const index = parent.children.indexOf(this); node.parentNode = parent; parent.children.splice(index, 0, node); }
  after(node) { const parent = this.parentNode; node.remove(); const index = parent.children.indexOf(this); node.parentNode = parent; parent.children.splice(index + 1, 0, node); }
  setAttribute(key, value) { this.attributes[key] = value; }
  addEventListener(key, fn) { (this.events[key] ||= []).push(fn); }
  fire(key, extra = {}) { const event = { key: '', prevented: false, preventDefault() { this.prevented = true; }, ...extra }; (this.events[key] || []).forEach((fn) => fn(event)); return event; }
  focus() { document.activeElement = this; }
  get isConnected() {
    let node = this;
    const seen = new Set();
    while (node) {
      if (seen.has(node)) return false;
      seen.add(node);
      if (!node.parentNode) return node !== this;
      node = node.parentNode;
    }
    return false;
  }
  matches(selector) {
    if (!selector) return false;
    if (selector.includes(',')) return selector.split(',').some((part) => this.matches(part.trim()));
    if (selector.startsWith('#')) return this.id === selector.slice(1);
    const attr = selector.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
    if (attr) {
      const key = attr[1].startsWith('data-') ? attr[1].slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase()) : attr[1];
      const value = attr[1].startsWith('data-') ? this.dataset[key] : this.attributes[attr[1]];
      return attr[2] === undefined ? value !== undefined : String(value) === attr[2];
    }
    const parts = selector.split(/(?=\.|\[)/).filter(Boolean);
    return parts.every((part) => {
      if (part.startsWith('.')) return this.classList.contains(part.slice(1));
      return this.matches(part);
    });
  }
  querySelector(selector) {
    for (const child of this.children) {
      if (child.matches(selector) || (selector.startsWith('.') && child.classList.contains(selector.slice(1))) || (selector.startsWith('#') && child.id === selector.slice(1))) return child;
      const descendant = child.querySelector(selector);
      if (descendant) return descendant;
    }
    return null;
  }
  querySelectorAll(selector) {
    const found = [];
    const visit = (node) => {
      node.children.forEach((child) => {
        if (child.matches(selector) || (selector.startsWith('.') && child.classList.contains(selector.slice(1))) || (selector.startsWith('#') && child.id === selector.slice(1))) found.push(child);
        visit(child);
      });
    };
    visit(this);
    return found;
  }
  closest(selector) {
    let node = this;
    while (node) {
      if (node.matches && node.matches(selector)) return node;
      node = node.parentNode;
    }
    return null;
  }
  replaceWith(node) {
    if (!this.parentNode) return;
    const parent = this.parentNode;
    node.remove();
    const index = parent.children.indexOf(this);
    node.parentNode = parent;
    parent.children.splice(index, 1, node);
    this.parentNode = null;
  }
  setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; }
}
const state = { lang: 'pl', last: null, detailBox: new Node('div') };
const saved = {};
let includeArtifacts = true;
function baseRender() {
  state.detailBox.textContent = '';
  const panel = new Node('div', 'detail');
  panel.append(new Node('div', 'detail-head'), new Node('section', 'sc'), new Node('section', 'codex'), new Node('p', 'hint', 'Visible warning'), new Node('div', 'detail-grid'), new Node('details', 'guide'));
  if (includeArtifacts) {
    const wrapper = new Node('div', 'panel');
    wrapper.append(new Node('div', 'artifacts'));
    panel.append(new Node('div', 'hint'), wrapper);
  }
  state.detailBox.append(panel);
}
const ctx = vm.createContext({ document, state, renderDetail: baseRender, el: (tag, cls, text) => new Node(tag, cls, text), loadSetting: (key, fallback) => saved[key] || fallback, saveSetting: (key, value) => { saved[key] = value; } });
vm.runInContext(readFileSync(resolve(root, 'src/js/ui/helpers.js'), 'utf8'), ctx);
vm.runInContext(readFileSync(resolve(root, 'src/js/ui/detail-tabs.js'), 'utf8'), ctx);
const run = (source) => vm.runInContext(source, ctx);
const panel = (id) => state.detailBox.querySelector('#detail-panel-' + id);
const button = (id) => state.detailBox.querySelector('#detail-tab-' + id);
run('renderDetail()');
test('default card visible', () => assert.equal(panel('card').hidden, false));
test('analysis starts hidden', () => assert.equal(panel('analysis').hidden, true));
test('warning does not move analysis to artifacts', () => assert.ok(panel('analysis').querySelector('.detail-grid')));
test('artifacts have own panel', () => assert.ok(panel('artifacts').querySelector('.artifacts')));
test('all four buttons exist', () => assert.equal(state.detailBox.querySelector('.detail-tabs').children.length, 4));
test('tab controls panel id', () => assert.equal(button('talents').attributes['aria-controls'], panel('talents').id));
test('panel labelled by tab', () => assert.equal(panel('talents').attributes['aria-labelledby'], button('talents').id));
button('analysis').fire('click');
test('click selects analysis', () => assert.equal(panel('analysis').hidden, false));
test('card hidden after selection', () => assert.equal(panel('card').hidden, true));
test('selected tab saved', () => assert.equal(saved.detailTab, 'analysis'));
test('roving tabIndex', () => { assert.equal(button('analysis').tabIndex, 0); assert.equal(button('card').tabIndex, -1); });
const right = button('analysis').fire('keydown', { key: 'ArrowRight' });
test('right arrow selects next', () => assert.equal(panel('artifacts').hidden, false));
test('arrow prevents default', () => assert.equal(right.prevented, true));
test('arrow moves focus', () => assert.equal(document.activeElement, button('artifacts')));
button('artifacts').fire('keydown', { key: 'Home' });
test('Home selects card', () => assert.equal(panel('card').hidden, false));
button('card').fire('keydown', { key: 'ArrowLeft' });
test('left arrow wraps', () => assert.equal(panel('artifacts').hidden, false));
run('renderDetail()');
test('selection survives rerender', () => assert.equal(panel('artifacts').hidden, false));
test('no duplicate tab bar after rerender', () => assert.equal(state.detailBox.children[0].children.filter((node) => node.classList.contains('detail-tabs')).length, 1));
includeArtifacts = false;
run('renderDetail()');
test('missing artifacts falls back to card', () => assert.equal(panel('card').hidden, false));
test('missing artifacts tab omitted', () => assert.equal(button('artifacts'), null));
state.lang = 'en';
run('renderDetail()');
test('English labels on rerender', () => assert.equal(button('talents').textContent, 'Talents and materials'));

const heroIcons = new Node('div');
const hero = { hidden: false };
let mobile = false;
let chosen = { icon: 'UI_AvatarIcon_Furina_Circle', element: 'Water' };
const nav = { connection: {} };
const heroContext = vm.createContext({ IMG_URL: 'https://enka.network/ui/', navigator: nav, window: { matchMedia: () => ({ matches: mobile }) }, hero, heroIcons, heroCurrent: () => chosen, setHeroBanner() {}, showcaseSetElement() {}, el: (tag, cls) => new Node(tag, cls), codexImage: (urls, alt, cls) => { const image = new Node('img', cls); image.urls = urls; return image; } });
vm.runInContext(readFileSync(resolve(root, 'src/js/features/hero-art.js'), 'utf8'), heroContext);
const heroRun = (source) => vm.runInContext(source, heroContext);
test('Circle suffix stripped', () => assert.equal(heroRun("heroArtName('UI_AvatarIcon_Furina_Circle')"), 'Furina'));
test('Side icon accepted', () => assert.equal(heroRun("heroArtName('UI_AvatarIcon_Side_Navia')"), 'Navia'));
test('unsafe name rejected', () => assert.equal(heroRun("heroArtName('../../x')"), null));
test('hero URL excludes Circle', () => assert.ok(heroIcons.querySelector('.hero-art-img').urls[0].endsWith('_Furina.png')));
heroIcons.querySelector('.hero-art-img').fire('load');
test('image load marks banner ready', () => assert.equal(heroIcons.querySelector('.hero-art').classList.contains('ready'), true));
const failed = heroIcons.querySelector('.hero-art-img');
failed.classList.add('missing');
failed.fire('error');
test('final image error removes empty banner', () => assert.equal(heroIcons.classList.contains('has-art'), false));
heroRun('setHeroBanner()');
heroRun('setHeroBanner()');
test('only one hero art layer', () => assert.equal(heroIcons.children.length, 1));
mobile = true;
heroRun('setHeroBanner()');
test('no large art on mobile', () => assert.equal(heroIcons.children.length, 0));
mobile = false;
nav.connection.saveData = true;
heroRun('setHeroBanner()');
test('no large art with data saver', () => assert.equal(heroIcons.children.length, 0));
nav.connection.saveData = false;
hero.hidden = true;
heroRun('setHeroBanner()');
test('hidden start screen does not load art', () => assert.equal(heroIcons.children.length, 0));

const showcaseState = { lang: 'pl', last: null, detailBox: new Node('div'), rvStats: ['FIGHT_PROP_CRITICAL', 'FIGHT_PROP_CRITICAL_HURT', 'FIGHT_PROP_ATTACK_PERCENT'] };
let hoverCapable = true;
const showcaseCtx = vm.createContext({
  console,
  state: showcaseState,
  window: { matchMedia: (query) => ({ matches: hoverCapable && String(query).includes('hover: hover') }) },
  document: { documentElement: { dataset: {} } },
  el: (tag, cls, text) => new Node(tag, cls, text),
  icon: () => new Node('span', 'ico'),
  loadSetting: (key, fallback) => fallback,
  saveSetting() {},
  IMG_URL: 'https://enka.network/ui/',
  MAX_ROLLS: { FIGHT_PROP_CRITICAL: 3.9, FIGHT_PROP_ATTACK_PERCENT: 5.8, FIGHT_PROP_ELEMENT_MASTERY: 23 },
  HUB_PROPS: { AT: 'FIGHT_PROP_ATTACK_PERCENT', EM: 'FIGHT_PROP_ELEMENT_MASTERY', CR: 'FIGHT_PROP_CRITICAL', CD: 'FIGHT_PROP_CRITICAL_HURT', ER: 'FIGHT_PROP_CHARGE_EFFICIENCY', HP: 'FIGHT_PROP_HP_PERCENT' },
  hubFindBuild: () => ['Support', 'Deepwood Memories', 'HP|HP|HP', 'EM,ER,HP'],
  formatStat: (prop, value) => String(value),
  renderDetail() {},
  menuHome() {},
  getArtifacts: (items) => items,
  artifactRv: () => 0,
  statLine: (stat) => stat,
  getStatLines: () => [],
  findWeapon: () => null,
  getCharacterName: () => 'Nahida',
  GUIDE_CAPS: [20, 40, 50, 60, 70, 80, 90],
  GUIDE_LOW_WEAPON_CAPS: [20, 40, 50, 60, 70],
  codexMarkup: (text) => new Node('span', '', text),
  loadCodex: async () => null
});
vm.runInContext(readFileSync(resolve(root, 'src/js/data/constants.js'), 'utf8'), showcaseCtx);
vm.runInContext(readFileSync(resolve(root, 'src/js/ui/helpers.js'), 'utf8'), showcaseCtx);
vm.runInContext(readFileSync(resolve(root, 'src/js/ui/showcase.js'), 'utf8'), showcaseCtx);
const showcaseRun = (source) => vm.runInContext(source, showcaseCtx);
test('CRIT substats keep crit class', () => assert.equal(showcaseRun("showcaseSubClass('FIGHT_PROP_CRITICAL', new Set())"), ' crit'));
test('relevant EM substat gets useful class', () => assert.equal(showcaseRun("showcaseSubClass('FIGHT_PROP_ELEMENT_MASTERY', new Set(['FIGHT_PROP_ELEMENT_MASTERY']))"), ' useful'));
test('unrelated substat stays unmarked', () => assert.equal(showcaseRun("showcaseSubClass('FIGHT_PROP_DEFENSE_PERCENT', new Set(['FIGHT_PROP_ELEMENT_MASTERY']))"), ''));
test('wanted props include RV stats and character build stats', () => {
  const wanted = showcaseRun("showcaseWantedProps({ NameTextMapHash: 1 }, { loc: { en: { 1: 'Nahida' } } })");
  assert.equal(wanted.has('FIGHT_PROP_ATTACK_PERCENT'), true);
  assert.equal(wanted.has('FIGHT_PROP_ELEMENT_MASTERY'), true);
  assert.equal(wanted.has('FIGHT_PROP_CHARGE_EFFICIENCY'), true);
});
test('pip tooltip is explicit in Polish', () => {
  const box = showcaseRun("showcasePips('FIGHT_PROP_CRITICAL', 7.8)");
  assert.match(box.title, /Szacunek: około 2 ulepszenia/);
  assert.match(box.title, /maks\. rzut/);
});
showcaseState.lang = 'en';
test('pip tooltip is explicit in English', () => {
  const box = showcaseRun("showcasePips('FIGHT_PROP_CRITICAL', 3.9)");
  assert.match(box.title, /Estimate: about 1 roll/);
});
showcaseState.lang = 'pl';
const refs = { consts: [], talents: [], info: new Node('div', 'sc-info'), pinned: null, previewing: null };
refs.info.hidden = true;
showcaseCtx.refs = refs;
const talent = showcaseRun('showcaseButton("sc-talent", "Talent", { title: "Talent", meta: "Lv. 8", text: "Opis", rows: [] }, refs)');
refs.talents.push(talent);
test('desktop hover previews talent info', () => {
  talent.fire('mouseenter');
  assert.equal(refs.info.hidden, false);
  assert.equal(talent.classList.contains('active'), true);
  assert.equal(refs.pinned, null);
});
test('leaving hover hides unpinned preview', () => {
  talent.fire('mouseleave');
  assert.equal(refs.info.hidden, true);
});
test('click pins the info panel', () => {
  talent.fire('click');
  assert.equal(refs.pinned, talent);
  assert.equal(talent.classList.contains('pinned'), true);
  assert.equal(refs.info.hidden, false);
});
test('second click unpins the info panel', () => {
  talent.fire('click');
  assert.equal(refs.pinned, null);
  assert.equal(refs.info.hidden, true);
});
hoverCapable = false;
const touchConst = showcaseRun('showcaseButton("sc-const", "C1", { title: "C1", meta: "locked", text: "", rows: [] }, refs)');
refs.consts.push(touchConst);
test('touch devices ignore hover preview', () => {
  touchConst.fire('mouseenter');
  assert.equal(refs.info.hidden, true);
  touchConst.fire('click');
  assert.equal(refs.info.hidden, false);
  touchConst.fire('click');
  assert.equal(refs.info.hidden, true);
});

const profileCtx = vm.createContext({
  state: { lang: 'pl' },
  el: (tag, cls, text) => new Node(tag, cls, text),
  t: (key) => ({
    profileUnavailableTitle: 'Profil niedostępny',
    profileUnavailable: 'Profil tego gracza jest niedostępny. Gra nie zwróciła danych konta, ale gablota postaci nadal może być widoczna.',
    avatarAlt: 'Awatar gracza',
    adventureRank: 'Poziom przygód',
    worldLevel: 'Poziom świata',
    achievements: 'Osiągnięcia',
    region: 'Region'
  }[key] || key),
  createImage: () => new Node('img'),
  getNamecardIcon: () => null,
  getProfileIcon: () => 'UI_AvatarIcon_PlayerBoy',
  HANDLED_KEYS: ['nickname', 'level', 'worldLevel', 'finishAchievementNum'],
  codexChip: (iconName, label, value) => {
    const chip = new Node('span', 'chip', String(label) + ' ' + String(value));
    return chip;
  }
});
vm.runInContext(readFileSync(resolve(root, 'src/js/ui/profile.js'), 'utf8'), profileCtx);
const profileRun = (source) => vm.runInContext(source, profileCtx);
test('unavailable profile shows a notice instead of placeholder nickname', () => {
  const profile = profileRun("buildProfile({ uid: '700000001', profileUnavailable: true, playerInfo: { nickname: '???', level: 1 } }, { namecards: {}, pfps: {}, characters: {} })");
  assert.match(profile.textContent, /Profil niedostępny/);
  assert.match(profile.textContent, /gablota postaci nadal może być widoczna/);
  assert.equal(profile.textContent.includes('???'), false);
});
test('unavailable profile chips keep UID and hide placeholder stats', () => {
  const chips = profileRun("buildChips({ uid: '700000001', profileUnavailable: true, playerInfo: { nickname: '???', level: 1, worldLevel: 0, finishAchievementNum: 0 } })");
  assert.match(chips.textContent, /700000001/);
  assert.equal(chips.textContent.includes('Poziom przygód'), false);
});
profileCtx.state.lang = 'en';
profileCtx.t = (key) => ({
  profileUnavailableTitle: 'Profile unavailable',
  profileUnavailable: 'This player profile is unavailable. The game did not return account details, but the character showcase may still be visible.',
  avatarAlt: 'Player avatar'
}[key] || key);
test('unavailable profile notice is localized in English', () => {
  const profile = profileRun("buildProfile({ uid: '700000001', profileUnavailable: true, playerInfo: { nickname: '???', level: 1 } }, { namecards: {}, pfps: {}, characters: {} })");
  assert.match(profile.textContent, /Profile unavailable/);
  assert.match(profile.textContent, /character showcase may still be visible/);
});

document.body = document.body || new Node('body');
document.documentElement = document.documentElement || new Node('html');
document.createElement = (tag) => new Node(tag);
if (!document.body.classList) document.body.classList = new Node('body').classList;

const b4Saved = {};
const b4State = {
  lang: 'en',
  last: null,
  selectedId: 10000021,
  detailBox: new Node('div'),
  targets: { critRate: 70, critDmg: 140, er: 100 },
  rvStats: ['FIGHT_PROP_CRITICAL', 'FIGHT_PROP_CRITICAL_HURT', 'FIGHT_PROP_ATTACK_PERCENT']
};
let b4Mode = 'custom';
const travelerStore = {
  characters: {
    10000021: { Element: 'Fire', SideIconName: 'UI_AvatarIcon_Side_Ambor', NameTextMapHash: 1, QualityType: 'QUALITY_PURPLE' },
    10000005: { Element: 'None', SideIconName: 'UI_AvatarIcon_Side_PlayerBoy', NameTextMapHash: 2, QualityType: 'QUALITY_ORANGE' },
    10000117: { Element: 'Fire', SideIconName: 'UI_AvatarIcon_Side_MannequinBoy', NameTextMapHash: 3, QualityType: 'QUALITY_ORANGE' }
  },
  characterVariants: {
    '10000005-502': { Element: 'Fire', SideIconName: 'UI_AvatarIcon_Side_PlayerBoy', NameTextMapHash: 2, SkillOrder: [100541, 10097, 10098] },
    '10000117-11702': { Element: 'Fire', SideIconName: 'UI_AvatarIcon_Side_MannequinBoy', NameTextMapHash: 3, SkillOrder: [11171, 11172, 111751] }
  },
  loc: { en: { 1: 'Amber', 2: 'Traveler', 3: 'Manekin' } }
};
b4State.last = {
  store: travelerStore,
  data: {
    playerInfo: { nickname: 'Tester', showAvatarInfoList: [{ avatarId: 10000021, level: 90 }, { avatarId: 10000005, level: 80 }, { avatarId: 10000117, level: 70 }] },
    avatarInfoList: [
      { avatarId: 10000021, skillDepotId: 2101, fightPropMap: { 2000: 12000, 2001: 1800, 2002: 700, 20: 0.5, 22: 1.2, 23: 1.1, 28: 40 }, equipList: [] },
      { avatarId: 10000005, skillDepotId: 502, fightPropMap: { 2000: 11000, 2001: 1500, 2002: 600, 20: 0.4, 22: 0.8, 23: 1.3, 28: 80 }, equipList: [] },
      { avatarId: 10000117, skillDepotId: 11702, fightPropMap: { 2000: 10000, 2001: 1400, 2002: 650, 20: 0.3, 22: 0.7, 23: 1.0, 28: 20 }, equipList: [] }
    ]
  }
};

document.querySelector = (selector) => document.body.querySelector(selector) || b4State.detailBox.querySelector(selector);
document.querySelectorAll = (selector) => document.body.querySelectorAll(selector).concat(b4State.detailBox.querySelectorAll(selector));
document.getElementById = (id) => document.querySelector('#' + id);

const b4Window = { scrollX: 0, scrollY: 640, scrollTo(x, y) { if (typeof x === 'object') { this.scrollX = x.left || 0; this.scrollY = x.top || 0; } else { this.scrollX = x; this.scrollY = y; } } };
const b4Result = new Node('div');
const b4Input = new Node('input');
const b4Ctx = vm.createContext({
  console,
  document,
  window: b4Window,
  state: b4State,
  result: b4Result,
  input: b4Input,
  languageHooks: [],
  MutationObserver: class { observe() {} },
  requestAnimationFrame: (fn) => fn(),
  el: (tag, cls, text) => new Node(tag, cls, text),
  icon: () => new Node('span', 'ico'),
  t: (key) => key,
  propName: (prop) => prop,
  progressRow: (name, value, target) => new Node('div', 'stat-bar', name + ' ' + value + ' / ' + target),
  statRow: (name, value) => new Node('div', 'stat-row', name + ' ' + value),
  loadSetting: (key, fallback) => b4Saved[key] || fallback,
  saveSetting: (key, value) => { b4Saved[key] = value; },
  saveJsonSetting() {},
  buildMode: () => b4Mode,
  setBuildMode: (mode) => { b4Mode = mode === 'custom' ? 'custom' : 'auto'; },
  rememberCustomStats() {},
  switchToCustomMode() { b4Mode = 'custom'; },
  syncBuildAwareState() {},
  resolveCharacter: (store, avatarId, skillDepotId) => (store.characterVariants && store.characterVariants[String(avatarId) + '-' + skillDepotId]) || store.characters[avatarId] || null,
  getCharacterName: (character) => (character && travelerStore.loc.en[character.NameTextMapHash]) || 'Unknown',
  renderDetail() {},
  MAX_ROLLS: { FIGHT_PROP_CRITICAL: 3.9, FIGHT_PROP_CRITICAL_HURT: 7.8, FIGHT_PROP_ATTACK_PERCENT: 5.8 },
  DMG_PROPS: {},
  DEFAULT_TARGETS: { critRate: 70, critDmg: 140, er: 100 }
});
vm.runInContext(readFileSync(resolve(root, 'src/js/ui/characters.js'), 'utf8'), b4Ctx);
vm.runInContext(`
renderDetail = function () {
  state.detailBox.textContent = '';
  const details = findDetails(state.last.data, state.selectedId);
  const character = resolveCharacter(state.last.store, details.avatarId, details.skillDepotId);
  if (!character || !character.SideIconName) throw new Error('Missing variant for ' + state.selectedId);
  const panel = el('div', 'detail');
  const head = el('div', 'detail-head');
  head.append(el('h4', '', getCharacterName(character, state.last.store)));
  panel.append(head, el('section', 'sc'), el('section', 'codex'));
  const grid = el('div', 'detail-grid');
  grid.append(buildStatsPanel(details), buildTargetsPanel(), buildRvPanel());
  const advice = el('div', 'panel advice');
  advice.append(el('button', 'advice-tab on', 'DPS'));
  grid.append(advice);
  panel.append(grid, el('details', 'guide'));
  const artifacts = el('div', 'panel');
  artifacts.append(el('div', 'artifacts'));
  panel.append(artifacts);
  state.detailBox.append(panel);
};
`, b4Ctx);
vm.runInContext(readFileSync(resolve(root, 'src/js/ui/helpers.js'), 'utf8'), b4Ctx);
b4Ctx.getCharacterName = (character) => (character && travelerStore.loc.en[character.NameTextMapHash]) || 'Unknown';
vm.runInContext(readFileSync(resolve(root, 'src/js/ui/detail-tabs.js'), 'utf8'), b4Ctx);
vm.runInContext(readFileSync(resolve(root, 'src/js/features/tabbar.js'), 'utf8'), b4Ctx);
const b4Run = (source) => vm.runInContext(source, b4Ctx);
b4Run('renderDetail()');
b4Run("detailTabsShow('analysis')");
test('B4 starts on analysis tab', () => assert.equal(b4State.detailBox.querySelector('#detail-panel-analysis').hidden, false));

const targetInput = b4State.detailBox.querySelector('.target-input');
targetInput.focus();
targetInput.value = '77';
targetInput.fire('change');
test('editing a target keeps the analysis tab active', () => assert.equal(b4State.detailBox.querySelector('#detail-panel-analysis').hidden, false));
test('editing a target keeps card hidden on mobile analysis', () => assert.equal(b4State.detailBox.querySelector('#detail-panel-card').hidden, true));
test('editing a target preserves focus on the input', () => assert.equal(document.activeElement && document.activeElement.dataset.target, 'critRate'));
test('editing a target keeps the same input node when refreshed in place', () => assert.equal(targetInput.isConnected, true));
test('editing a target stores the new value', () => assert.equal(b4State.targets.critRate, 77));

b4Run("detailTabsShow('analysis')");
const rvToggle = b4State.detailBox.querySelector('[data-rv="FIGHT_PROP_CRITICAL"]');
rvToggle.focus();
rvToggle.fire('click');
test('toggling an RV stat keeps the analysis tab active', () => assert.equal(b4State.detailBox.querySelector('#detail-panel-analysis').hidden, false));
test('toggling an RV stat preserves focus on the toggle', () => assert.equal(document.activeElement && document.activeElement.dataset.rv, 'FIGHT_PROP_CRITICAL'));

b4Run("detailTabsShow('artifacts')");
const preset = b4State.detailBox.querySelector('.advice-tab');
preset.focus();
b4State.targets.critRate = 55;
b4Run('renderDetail()');
test('changing a build preset keeps the artifacts tab active', () => assert.equal(b4State.detailBox.querySelector('#detail-panel-artifacts').hidden, false));
test('changing a build preset preserves focus on the preset control', () => assert.equal(document.activeElement && document.activeElement.classList.contains('advice-tab'), true));
test('same-character refresh keeps the saved mobile scroll position', () => assert.equal(b4Window.scrollY, 640));

const pinned = new Node('button', 'sc-talent pinned active', 'Talent');
const info = new Node('div', 'sc-info', ' stale talent info');
info.hidden = false;
b4State.detailBox.append(pinned, info);
b4Run("detailTabsShow('card')");
test('switching tabs dismisses a stuck showcase popover', () => assert.equal(info.hidden, true));
test('switching tabs unpins the previous talent control', () => assert.equal(pinned.classList.contains('pinned'), false));

b4Run("detailTabsShow('analysis')");
b4Run('selectCharacter(10000005)');
test('selecting Traveler resets the detail tab to card', () => assert.equal(b4State.detailBox.querySelector('#detail-panel-card').hidden, false));
test('Traveler variant renders without error', () => assert.match(b4State.detailBox.textContent, /Traveler/));
b4Run("detailTabsShow('analysis')");
b4Run('selectCharacter(10000117)');
test('selecting Manekin resets the detail tab to card', () => assert.equal(b4State.detailBox.querySelector('#detail-panel-card').hidden, false));
test('Manekin variant renders without error', () => assert.match(b4State.detailBox.textContent, /Manekin/));
test('character switch records the new selected id', () => assert.equal(String(b4State.selectedId), '10000117'));

console.log('Passed ' + passed + ' UI logic tests. DOM is simulated; browser layout is not tested.');
