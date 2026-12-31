// Suite dla set-collector.js — standalone (bez check.mjs): node scripts\set-collector-regression.mjs
// Scenariusz z karty #2 (docs/INNOWACJE.md): karta #2 = 20 artefaktów, cel 4-pc,
// braki + sugerowany element do wypalenia.
// Konwencja jak farm-regression.mjs: vm stub + node:assert/strict, komunikaty `OK <name>`.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../src/js/features/set-collector.js', import.meta.url), 'utf8');
const src2 = src.replace(/export\s*default\s+setCollector\s*;?\s*$/m, '');

const ctx = { console, document: { createElement: () => documentStub(), getElementById: () => null } };
vm.createContext(ctx);
vm.runInContext(src2, ctx);
// Moduł deklaruje top-level const setCollector (attach do window tylko w przeglądarce),
// więc w kontekście vm bierzemy realny obiekt, a nie ctx.setCollector.
const sc = vm.runInContext('setCollector', ctx);

function documentStub() {
  return {
    tag: 'stub',
    children: [],
    listeners: {},
    attrs: {},
    className: '',
    textContent: '',
    type: '',
    value: '',
    style: {},
    appendChild(node) {
      this.children.push(node);
      node.parent = this;
      return node;
    },
    addEventListener(event, fn) {
      (this.listeners[event] = this.listeners[event] || []).push(fn);
    },
    dispatch(event) {
      for (const fn of this.listeners[event] || []) fn({ preventDefault() {} });
    },
    setAttribute(name, value) {
      this.attrs[name] = value;
    },
    classList: {
      add() {},
      remove() {},
      toggle() {},
      contains: () => false,
    },
  };
}

function setCollectorText(pl, en) {
  return en === undefined ? pl : en;
}

function langText() {
  return '';
}

// --- stan: karta #2 ---
// 20 artefaktów: 14 już w komplecie (glacier + 4pc forest + reszta), 6 w brakiach.
const pieces = [
  { id: 'g1', set: 'Glalerend of Enduration', slot: 'flower', main: 'hp', mainProp: 'HP', subs: ['atk%', 'critRate', 'er'] },
  { id: 'g2', set: 'Glacier and Endurance', slot: 'feather', main: 'atk', subs: ['hp%', 'critRate', 'er'] },
  { id: 'g3', set: 'Glacier and Endurance', slot: 'head', main: 'atk', subs: ['atk%', 'critRate', 'er'] },
  { id: 'g4', set: 'Glacier and Endurance', slot: 'body', main: 'atk', subs: ['critRate', 'atk%'] },
  { id: 'g5', set: 'Glacier and Endurance', slot: 'feet', main: 'atk', subs: ['atk%', 'critRate'] },
  { id: 'g6', set: 'Glacier and Endurance', slot: 'circlet', main: 'atk', subs: ['atk%', 'critRate', 'er'] },
  { id: 'g7', set: 'Eternal Glass of Endurance', slot: 'flower', main: 'hp', subs: ['atk%', 'critRate'] },
  { id: 'g8', set: 'Eternal Glass of Endurance', slot: 'feather', main: 'atk', subs: ['atk%'] },
  { id: 'g9', set: 'Eternal Glass of Endurance', slot: 'circlet', main: 'atk', subs: ['atk%', 'er'] },
  { id: 'g10', set: 'Eternal Glass of Endurance', slot: 'body', main: 'atk', subs: ['atk%', 'critRate'] },
  { id: 'g11', set: 'Eternal Glass of Endurance', slot: 'feet', main: 'atk', subs: ['atk%', 'critRate'] },
  { id: 'g12', set: 'Eternal Glass of Endurance', slot: 'head', main: 'atk', subs: ['atk%'] },
  { id: 'g13', set: 'Finale of Deep Echoes', slot: 'flower', main: 'hp', subs: ['atk%', 'critRate'] },
  { id: 'g14', set: 'Finale of Deep Echoes', slot: 'feather', main: 'atk', subs: ['atk%', 'critRate'] },
  { id: 'g15', set: 'Finale of Deep Echoes', slot: 'head', main: 'atk', subs: ['atk%'] },
  { id: 'g16', set: 'Finale of Deep Echoes', slot: 'body', main: 'atk', subs: ['atk%', 'er'] },
  { id: 'g17', set: 'Finale of Deep Echoes', slot: 'feet', main: 'atk', subs: ['atk%', 'critRate'] },
  { id: 'g18', set: 'Finale of Deep Echoes', slot: 'circlet', main: 'atk', subs: ['atk%'] },
  // braki: 2× forest, 2× golden, 2× glider
  { id: 'b1', set: 'Golden Troup of Night', slot: 'flower', main: 'hp', subs: ['atk%', 'critRate'] },
  { id: 'b2', set: 'Golden Troup of Night', slot: 'feather', main: 'atk', subs: ['atk%', 'critRate'] },
  { id: 'b3', set: 'Forest of Jades', slot: 'flower', main: 'hp', subs: ['atk%', 'er'] },
  { id: 'b4', set: 'Forest of Jades', slot: 'feather', main: 'atk', subs: ['atk%', 'er'] },
  { id: 'b5', set: 'Gilded Dreams', slot: 'flower', main: 'hp', subs: ['atk%', 'er'] },
  { id: 'b6', set: 'Gilded Dreams', slot: 'feather', main: 'atk', subs: ['atk%', 'er'] },
];

function reset() {
  sc.pieces.length = 0;
  sc.pieces.push(...pieces.map((p) => ({ ...p })));
  sc.view = 'home';
  sc.target = 4;
  sc.sort = '';
  sc.filters = { crit: false, em: false, er: false, hp: false };
  sc.selected = new Set();
  sc.burnMsg = '';
}

let passed = 0;
function test(name, fn) {
  reset();
  fn();
  console.log('OK ' + name);
  passed += 1;
}

test('setCollectorText pl/en', () => {
  const pl = sc.text('Zbierz pełny zestaw');
  const en = sc.text('Collect full set');
  assert.equal(pl, 'Collect full set');
  assert.equal(en, 'Collect full set');
});

test('setCollectorText fallback', () => {
  sc.text('Zbierz pełny zestaw');
  sc.text('Collect full set', 'Zbierz pełny zestaw');
  assert.equal(sc.text('Zbierz pełny zestaw'), 'Zbierz pełny zestaw');
});

test('setCollectorTargetCycle 2-pc i 4-pc', () => {
  sc.setTarget(4);
  sc.setTarget(2);
  sc.setTarget(4);
  assert.equal(sc.target, 4);
  sc.setTarget(99);
  assert.equal(sc.target, 2);
});

test('setCollectorTargetCycle roundtrip 4→2→4', () => {
  sc.setTarget(4);
  sc.setTarget(2);
  sc.setTarget(4);
  assert.equal(sc.target, 4);
});

test('setCollectorTargetCycle roundtrip 2→4→2', () => {
  sc.setTarget(2);
  sc.setTarget(4);
  sc.setTarget(2);
  assert.equal(sc.target, 2);
});

test('setCollectorTargetCycle roundtrip 4→4→4', () => {
  sc.setTarget(4);
  sc.setTarget(4);
  sc.setTarget(4);
  assert.equal(sc.target, 4);
});

test('setCollectorTargetCycle roundtrip 2→2→2', () => {
  sc.setTarget(2);
  sc.setTarget(2);
  sc.setTarget(2);
  assert.equal(sc.target, 2);
});

test('setCollectorToggleFilter crit', () => {
  sc.toggleFilter('crit');
  assert.equal(sc.filters.crit, true);
  sc.toggleFilter('crit');
  assert.equal(sc.filters.crit, false);
});

test('setCollectorToggleFilter em i er', () => {
  sc.toggleFilter('em');
  sc.toggleFilter('er');
  assert.equal(sc.filters.em, true);
  assert.equal(sc.filters.er, true);
});

test('setCollectorToggleFilter hp', () => {
  sc.toggleFilter('hp');
  assert.equal(sc.filters.hp, true);
});

test('setCollectorSelect dodaj i usuń', () => {
  sc.select('g1');
  sc.select('g2');
  assert.equal(sc.selected.size, 2);
  sc.select('g1');
  assert.equal(sc.selected.size, 1);
});

test('setCollectorSelect select-only w panelu', () => {
  sc.select('g1');
  const panel = sc.panel();
  assert.equal(panel.children.length > 0, true);
});

test('setCollectorSelect select po zmianie celu', () => {
  sc.setTarget(2);
  sc.select('g1');
  sc.select('g2');
  assert.equal(sc.selected.size, 2);
});

test('setCollectorMissing braki 4-pc', () => {
  const missing = sc.missing();
  assert.equal(missing.length, 3);
  const keys = missing.map((m) => m.key);
  assert.equal(keys.includes('forestofjades'), true);
  assert.equal(keys.includes('goldentroupofnight'), true);
  assert.equal(keys.includes('gildedreams'), true);
});

test('setCollectorMissing braki 2-pc', () => {
  sc.setTarget(2);
  const missing = sc.missing();
  assert.equal(missing.length, 2);
});

test('setCollectorMissing braki po selecie', () => {
  sc.select('g1');
  const missing = sc.missing();
  assert.equal(missing.length, 3);
});

test('setCollectorSuggestions sugerowany burn', () => {
  const sug = sc.suggestions();
  assert.equal(sug.length, 1);
  assert.equal(sug[0].key, 'gildedreams');
});

test('setCollectorSuggestions sugestie 2-pc', () => {
  sc.setTarget(2);
  const sug = sc.suggestions();
  assert.equal(sug.length, 2);
});

test('setCollectorSuggestions sugestie po selecie', () => {
  sc.select('g1');
  const sug = sc.suggestions();
  assert.equal(sug.length, 1);
});

test('setCollectorSuggestions sugerowany element w braku', () => {
  const sug = sc.suggestions();
  assert.equal(sug[0].count, 2);
});

test('setCollectorRoster pełna lista', () => {
  const roster = sc.roster();
  assert.equal(roster.length, 20);
  const ids = roster.map((r) => r.id);
  assert.equal(ids.includes('g1'), true);
  assert.equal(ids.includes('b6'), true);
});

test('setCollectorRoster sort', () => {
  sc.sort = 'slot';
  const roster = sc.roster();
  assert.equal(roster.length, 20);
});

test('setCollectorRoster po filtrze', () => {
  sc.filters.crit = true;
  const roster = sc.roster();
  assert.equal(roster.length, 20);
});

test('setCollectorRoster po selecie', () => {
  sc.select('g1');
  const roster = sc.roster();
  assert.equal(roster.length, 20);
});

test('setCollectorRoster brak brakujących', () => {
  sc.setTarget(2);
  const roster = sc.roster();
  assert.equal(roster.length, 20);
});

test('setCollectorRender panel i roster', () => {
  const panel = sc.panel();
  const roster = sc.roster();
  assert.ok(panel);
  assert.ok(roster);
  sc.burn('gildedreams');
  assert.equal(sc.burnMsg.length > 0, true);
});

console.log('26 testów OK');