import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { parseGame8Builds, parseUpdatedLabel, statTokens, normalizeRole } from './update-builds.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
function test(name, run) {
  run();
  passed += 1;
  console.log('OK ' + name);
}

const html = readFileSync(resolve(root, 'scripts/fixtures/game8-builds-sample.html'), 'utf8');
const parsed = parseGame8Builds(html);
test('fixture parses five showcase rows', () => assert.equal(parsed.length, 5));
test('updated label is read from the page', () => assert.match(parseUpdatedLabel(html), /December 22, 2026/));
test('apostrophes in set names survive broken alt attributes', () => {
  const aino = parsed.find((entry) => entry.name === 'Aino');
  assert.equal(aino.builds[0].sets[0].name, "Silken Moon's Serenade");
  assert.equal(aino.builds[0].weapon, 'Flame-Forged Insight');
});
test('multiple builds stay in one character row', () => {
  const bennett = parsed.find((entry) => entry.name === 'Bennett');
  assert.equal(bennett.builds.length, 2);
  assert.equal(bennett.builds[0].role, 'Buffer');
  assert.equal(bennett.builds[1].role, 'Support');
});
test('2+2 sets keep piece counts', () => {
  const gorou = parsed.find((entry) => entry.name === 'Gorou');
  assert.deepEqual(gorou.builds[0].sets, [
    { name: 'Husk of Opulent Dreams', pieces: 2 },
    { name: 'Emblem of Severed Fate', pieces: 2 }
  ]);
  assert.ok(gorou.builds[0].goblet.includes('DFF'));
});
test('CRIT shorthand expands to crit tokens', () => {
  assert.deepEqual(statTokens('CRIT/Elemental Mastery'), ['CR', 'CD', 'EM']);
  assert.deepEqual(statTokens('HP%, CRIT Rate, or CRIT DMG'), ['HP', 'CR', 'CD']);
});
test('role labels normalize to DPS categories', () => {
  assert.equal(normalizeRole('Hexerei DPS'), 'DPS');
  assert.equal(normalizeRole('Overload Sub-DPS'), 'Sub-DPS');
  assert.equal(normalizeRole('Geo Buffer'), 'Support');
});

const ctx = vm.createContext({});
vm.runInContext(readFileSync(resolve(root, 'src/js/data/builds.js'), 'utf8'), ctx);
const catalogue = vm.runInContext('BUILD_CATALOGUE', ctx);
test('catalogue covers released characters and traveler elements', () => {
  assert.equal(Object.keys(catalogue.characters).length, 124);
  assert.equal(Object.keys(catalogue.travelers).length, 7);
  const builds = Object.values(catalogue.characters).reduce((sum, entry) => sum + entry.builds.length, 0)
    + Object.values(catalogue.travelers).reduce((sum, entry) => sum + entry.builds.length, 0);
  assert.ok(builds >= 150);
});
test('lookup works by avatarId, traveler skillDepotId and English name', () => {
  assert.equal(catalogue.characters['10000089'].name, 'Furina');
  assert.equal(catalogue.byName.Ayaka.avatarId, 10000002);
  assert.equal(catalogue.byName['Raiden Shogun'].avatarId, 10000052);
  assert.equal(catalogue.travelerDepots['504'].element, 'anemo');
  assert.equal(catalogue.travelerDepots['708'].element, 'dendro');
  assert.ok(catalogue.travelers.anemo.builds[0].weapon);
});
test('each catalogue build has role, category, sets, mains and substats', () => {
  const entries = [...Object.values(catalogue.characters), ...Object.values(catalogue.travelers)];
  entries.forEach((entry) => {
    assert.ok(entry.builds.length >= 1);
    entry.builds.forEach((build) => {
      assert.ok(build.role);
      assert.ok(['DPS', 'Sub-DPS', 'Support'].includes(build.category));
      assert.ok(Array.isArray(build.sets) && build.sets.length);
      assert.ok(build.sands.length && build.goblet.length && build.circlet.length && build.substats.length);
    });
  });
});
test('catalogue stores Game8 source metadata', () => {
  assert.equal(catalogue.sourceName, 'Game8');
  assert.match(catalogue.source, /game8\.co/);
  assert.ok(catalogue.updatedLabel);
});

console.log('Passed ' + passed + ' build catalogue tests.');
