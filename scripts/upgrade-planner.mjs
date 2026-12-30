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

const ctx = vm.createContext({
  console,
  state: { lang: 'en', last: null },
  FARM_REGIONS: [
    { name: 'Fontaine', books: ['Equity', 'Justice', 'Order'] }
  ],
  FARM_GROUP_DAYS: [[1, 4], [2, 5], [3, 6]],
  farmGameDay: () => 2,
  farmDayName: (day) => String(day),
  hubHome() {},
  hubRender() {},
  closeHub() {},
  hubButton() { return {}; },
  hubGo() {},
  hubText: (pl, en) => en,
  el: () => ({ append() {}, addEventListener() {} }),
  loadSetting: (key, fallback) => fallback,
  saveSetting() {},
  loadJsonSetting: (key, fallback) => fallback,
  saveJsonSetting() {},
  sanitizeObject: (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {}),
  document: { createElement: () => ({ append() {} }) },
  renderDetail() {}
});

vm.runInContext(readFileSync(resolve(root, 'src/js/ui/helpers.js'), 'utf8'), ctx);
vm.runInContext(readFileSync(resolve(root, 'src/js/ui/codex.js'), 'utf8'), ctx);
vm.runInContext(readFileSync(resolve(root, 'src/js/features/tools.js'), 'utf8'), ctx);
const run = (source) => vm.runInContext(source, ctx);

const furina = {
  items: {
    202: { name: 'Mora' },
    101238: { name: 'Lakelight Lily' },
    104341: { name: 'Teachings of Justice' },
    104342: { name: 'Guide to Justice' },
    104343: { name: 'Philosophies of Justice' },
    112038: { name: 'Whopperflower Nectar' },
    113056: { name: 'Lightless Mass' },
    113057: { name: 'Water That Failed To Transcend' },
    104319: { name: 'Crown of Insight' }
  },
  promote: [
    { level: 0, max: 20, c: {}, m: 0 },
    { level: 1, max: 40, c: { 101238: 3 }, m: 20000 },
    { level: 6, max: 90, c: { 101238: 60, 113057: 20 }, m: 120000 }
  ],
  talents: [{
    active: true,
    key: '0',
    skillId: 1,
    levels: {
      9: { c: { 104343: 12, 112038: 9, 113056: 2 }, m: 450000 },
      10: { c: { 104319: 1, 104343: 16, 113056: 2 }, m: 700000 }
    }
  }]
};

test('codexMissing honours a talent target below 10', () => {
  ctx.data = furina;
  ctx.details = { propMap: { 1002: { val: 5 } }, skillLevelMap: { 1: 8 } };
  ctx.entries = [{ talent: furina.talents[0], base: 8, bonus: 0 }];
  const missing = run('codexMissing(data, details, entries, { talentTarget: 9, promoteTarget: 6 })');
  assert.equal(missing.talents.items['104343'], 12);
  assert.equal(missing.talents.items['104319'], undefined);
  assert.equal(missing.ascension.items['101238'], 60);
});
test('codexMissing default still goes to talent 10 and last ascension', () => {
  const missing = run('codexMissing(data, details, entries)');
  assert.equal(missing.talents.items['104319'], 1);
  assert.equal(missing.ascension.mora, 120000);
});
test('planner groups materials by type', () => {
  ctx.kinds = run('plannerCodexKinds(data)');
  assert.equal(run('plannerItemGroup(104343, { name: "Philosophies of Justice" }, kinds)'), 'books');
  assert.equal(run('plannerItemGroup(113057, { name: "Water That Failed To Transcend" }, kinds)'), 'boss');
  assert.equal(run('plannerItemGroup(113056, { name: "Lightless Mass" }, kinds)'), 'weekly');
  assert.equal(run('plannerItemGroup(101238, { name: "Lakelight Lily" }, kinds)'), 'local');
  assert.equal(run('plannerItemGroup(112038, { name: "Whopperflower Nectar" }, kinds)'), 'enemy');
});
test('planner aggregation sums mora and items across characters', () => {
  ctx.rows = [
    { data: furina, missing: { ascension: { items: { 101238: 60 }, mora: 120000 }, talents: { items: { 104343: 12 }, mora: 450000 } } },
    { data: furina, missing: { ascension: { items: { 101238: 3 }, mora: 20000 }, talents: { items: { 104343: 4 }, mora: 120000 } } }
  ];
  const aggregate = run('plannerAggregate(rows)');
  assert.equal(aggregate.mora, 710000);
  assert.equal(aggregate.items['101238'].count, 63);
  assert.equal(aggregate.groups.books[0].count, 16);
  assert.equal(aggregate.groups.local[0].count, 63);
});
test('Justice books map to Tuesday/Friday and the next open day', () => {
  const schedule = run('plannerBookDays("Justice")');
  assert.deepEqual(schedule.days, [2, 5]);
  assert.equal(schedule.todayOpen, true);
  assert.equal(schedule.next, 2);
});
test('resin estimate grows with book, boss and weekly costs', () => {
  ctx.aggregate = {
    groups: {
      books: [{ name: 'Philosophies of Justice', count: 16 }],
      boss: [{ name: 'Water That Failed To Transcend', count: 20 }],
      gems: [],
      weekly: [{ name: 'Lightless Mass', count: 2 }]
    }
  };
  const resin = run('plannerResin(aggregate)');
  assert.ok(resin.books > 0);
  assert.ok(resin.bosses > 0);
  assert.equal(resin.weekly, 30);
  assert.equal(resin.total, resin.books + resin.bosses + resin.weekly);
});

test('talentTotals liczy pełny zakres 1 do 10', () => {
  const total = run('talentTotals([[1, 10]])');
  assert.equal(total.mora, 1652500);
  assert.deepEqual(Array.from(total.books), [3, 21, 38]);
  assert.deepEqual(Array.from(total.common), [6, 22, 31]);
  assert.equal(total.weekly, 6);
  assert.equal(total.crown, 1);
});
test('talentTotals dla pojedynczego segmentu 6 na 7', () => {
  const total = run('talentTotals([[6, 7]])');
  assert.equal(total.mora, 120000);
  assert.deepEqual(Array.from(total.books), [0, 0, 4]);
  assert.deepEqual(Array.from(total.common), [0, 0, 4]);
  assert.equal(total.weekly, 1);
  assert.equal(total.crown, 0);
});
test('talentTotals dla startu równego końcowi zwraca zera', () => {
  const total = run('talentTotals([[1, 1], [5, 5]])');
  assert.equal(total.mora, 0);
  assert.deepEqual(Array.from(total.books), [0, 0, 0]);
  assert.deepEqual(Array.from(total.common), [0, 0, 0]);
  assert.equal(total.weekly, 0);
  assert.equal(total.crown, 0);
});
test('talentTotals traktuje odwrócony zakres jako pusty', () => {
  const total = run('talentTotals([[9, 2]])');
  assert.equal(total.mora, 0);
  assert.deepEqual(Array.from(total.books), [0, 0, 0]);
  assert.deepEqual(Array.from(total.common), [0, 0, 0]);
  assert.equal(total.weekly, 0);
  assert.equal(total.crown, 0);
});

console.log('Passed ' + passed + ' upgrade planner tests.');
