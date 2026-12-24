import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = vm.createContext({
  console,
  Date,
  URL,
  state: { lang: 'en' },
  loadSetting: (_key, fallback) => fallback,
  saveSetting() {},
  loadJsonSetting: (_key, fallback) => fallback,
  saveJsonSetting() {}
});
vm.runInContext(readFileSync(resolve(root, 'src/js/features/farm.js'), 'utf8'), ctx);
const run = (source) => vm.runInContext(source, ctx);
const plain = (value) => JSON.parse(JSON.stringify(value));

let passed = 0;
function test(name, check) {
  check();
  passed += 1;
  console.log('OK ' + name);
}

test('Monday is talent/weapon group 0', () => {
  const monday = Date.UTC(2026, 11, 21, 5, 0, 0);
  assert.equal(run(`farmGameDay(${monday}, 'eu')`), 1);
  assert.equal(run('farmGroupOf(1)'), 0);
  assert.equal(run('farmIsOpen(0, 1)'), true);
  assert.equal(run('farmIsOpen(1, 1)'), false);
});

test('Sunday opens every series', () => {
  const sunday = Date.UTC(2026, 11, 27, 10, 0, 0);
  assert.equal(run(`farmGameDay(${sunday}, 'eu')`), 0);
  assert.equal(run('farmGroupOf(0)'), -1);
  assert.equal(run('farmIsOpen(0, 0)'), true);
  assert.equal(run('farmIsOpen(1, 0)'), true);
  assert.equal(run('farmIsOpen(2, 0)'), true);
});

test('EU day stays Sunday before 4:00 server time', () => {
  const beforeReset = Date.UTC(2026, 11, 21, 2, 0, 0);
  assert.equal(run(`farmGameDay(${beforeReset}, 'eu')`), 0);
});

test('TW server shares Asia offset', () => {
  assert.equal(run("farmServer('tw').offset"), 8);
  assert.equal(run("farmServer('asia').offset"), 8);
});

test('3 to 1 alchemy crafts leftover tiers upward', () => {
  const books = plain(run('farmAlchemyCraft([9, 0, 0])'));
  assert.deepEqual(books.crafted, [0, 3, 1]);
  assert.deepEqual(books.result, [0, 0, 1]);
  const gems = plain(run('farmAlchemyCraft([9, 0, 0, 0])'));
  assert.deepEqual(gems.result, [0, 0, 1, 0]);
});

test('alchemy missing uses inventory value', () => {
  assert.deepEqual(plain(run('farmAlchemyMissing([0, 0, 1], [9, 0, 0])')), [0, 0, 0]);
  assert.deepEqual(plain(run('farmAlchemyMissing([1, 0, 0, 6], [0, 0, 0, 2])')), [1, 0, 0, 4]);
});

test('character 1 to 90 matches known totals', () => {
  const plan = plain(run('farmCharacterPlan(1, 0, 90, 6)'));
  assert.equal(plan.exp, 8362650);
  assert.equal(plan.books, 419);
  assert.equal(plan.mora, 2092530);
  assert.deepEqual(plan.gems, [1, 9, 9, 6]);
  assert.equal(plan.boss, 46);
  assert.equal(plan.specialty, 168);
  assert.deepEqual(plan.common, [18, 30, 36]);
});

test('5-star weapon 1 to 90 matches known totals', () => {
  const plan = plain(run('farmWeaponPlan(5, 1, 0, 90, 6)'));
  assert.equal(plan.exp, 9064450);
  assert.equal(plan.ores, 907);
  assert.equal(plan.mora, 1131445);
  assert.deepEqual(plan.mats, [5, 14, 14, 6]);
  assert.deepEqual(plan.elite, [23, 27, 41]);
  assert.deepEqual(plan.common, [15, 23, 27]);
});

test('4-star weapon 1 to 90 matches known totals', () => {
  const plan = plain(run('farmWeaponPlan(4, 1, 0, 90, 6)'));
  assert.equal(plan.exp, 6042650);
  assert.equal(plan.ores, 605);
  assert.deepEqual(plan.mats, [3, 9, 9, 4]);
  assert.deepEqual(plan.elite, [15, 18, 27]);
  assert.deepEqual(plan.common, [10, 15, 18]);
});

test('48 hour specialty timer becomes ready', () => {
  const start = 1_000_000;
  const waiting = run(`farmTimerState(${start}, FARM_SPECIALTY_MS, ${start + 47 * 3600000})`);
  const ready = run(`farmTimerState(${start}, FARM_SPECIALTY_MS, ${start + 48 * 3600000})`);
  assert.equal(waiting.ready, false);
  assert.equal(ready.ready, true);
});

test('parametric cooldown is 6 days 22 hours', () => {
  const duration = run('FARM_PARAMETRIC_MS');
  assert.equal(duration, (6 * 24 + 22) * 3600000);
  const start = 5_000_000;
  const waiting = run(`farmTimerState(${start}, ${duration}, ${start + duration - 1})`);
  const ready = run(`farmTimerState(${start}, ${duration}, ${start + duration})`);
  assert.equal(waiting.ready, false);
  assert.equal(ready.ready, true);
});

test('daily and weekly keys follow server reset', () => {
  const mondayAfter = Date.UTC(2026, 11, 21, 5, 0, 0);
  const mondayBefore = Date.UTC(2026, 11, 21, 2, 0, 0);
  assert.equal(run(`farmDailyKey(${mondayAfter}, 'eu')`), '2026-12-21');
  assert.equal(run(`farmDailyKey(${mondayBefore}, 'eu')`), '2026-12-20');
  assert.equal(run(`farmWeeklyKey(${mondayAfter}, 'eu')`), '2026-12-21');
  assert.equal(run(`farmWeeklyKey(${mondayBefore}, 'eu')`), '2026-12-14');
});

test('weekly discount tracks 3 half-cost claims', () => {
  assert.deepEqual(plain(run('farmWeeklyDiscount(0)')), { claimed: 0, discountedLeft: 3, spent: 0, nextCost: 30 });
  assert.deepEqual(plain(run('farmWeeklyDiscount(3)')), { claimed: 3, discountedLeft: 0, spent: 90, nextCost: 60 });
  assert.deepEqual(plain(run('farmWeeklyDiscount(4)')), { claimed: 4, discountedLeft: 0, spent: 150, nextCost: 60 });
});

test('resin ETA uses 8 minutes per original resin', () => {
  const now = 10_000_000;
  const plan = run(`farmResinPlan({ original: 80, condensed: 1, fragile: 1, transient: 0, target: 160 }, ${now})`);
  assert.equal(plan.total, 80 + 40 + 60);
  assert.equal(plan.originalMissing, 80);
  assert.equal(plan.etaMs, 80 * 8 * 60 * 1000);
  assert.equal(plan.readyAt, now + plan.etaMs);
  assert.equal(plan.remaining, 0);
  assert.equal(plan.reached, true);
});

test('unsafe URLs are rejected', () => {
  assert.equal(run("farmSafeUrl('javascript:alert(1)')"), '');
  assert.equal(run("farmSafeUrl('http://example.com')"), '');
  assert.ok(run("farmSafeUrl('https://genshin-impact-map.appsample.com/')").startsWith('https://'));
});

test('pinned ids stay limited to known regions', () => {
  assert.equal(run("farmParsePin('t:Mondstadt:0').label"), 'Freedom');
  assert.equal(run("farmParsePin('w:Natlan:0').label"), 'Blazing Heart');
  assert.equal(run("farmParsePin('t:Nowhere:0')"), null);
  assert.deepEqual(plain(run("farmSanitizePins(['t:Liyue:1', 't:Liyue:1', 'bad'])")), ['t:Liyue:1']);
});

console.log('Passed ' + passed + ' farm regression tests.');
