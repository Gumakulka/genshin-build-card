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
  state: { lang: 'en', last: null }
});
vm.runInContext(readFileSync(resolve(root, 'src/js/data/constants.js'), 'utf8'), ctx);
vm.runInContext(readFileSync(resolve(root, 'src/js/ui/helpers.js'), 'utf8'), ctx);
ctx.getCharacterName = (character, store) => {
  if (!character || !character.SideIconName) return 'Unknown';
  const raw = character.SideIconName.replace('UI_AvatarIcon_Side_', '');
  const table = (store && store.loc && store.loc[ctx.state.lang]) || (store && store.loc && store.loc.en) || {};
  const value = table[String(character.NameTextMapHash)];
  return typeof value === 'string' ? value : raw;
};
vm.runInContext(readFileSync(resolve(root, 'src/js/features/er-calc.js'), 'utf8'), ctx);
const run = (source) => vm.runInContext(source, ctx);

test('burst cost is read from the slim codex energy field', () => {
  ctx.codex = { talents: [{ key: '1', energy: 0 }, { key: '3', energy: 60, name: 'Burst' }] };
  assert.equal(run('erBurstCost(codex)'), 60);
});

test('on-field Favonius proc is 6 energy and off-field is 3.6', () => {
  assert.equal(run("erFavoniusEnergy(1, 'onfield')"), 6);
  assert.equal(run("erFavoniusEnergy(1, 'offield')"), 3.6);
  assert.equal(Number(run("erFavoniusEnergy(1, 'quickswap')").toFixed(1)), 4.8);
});

test('particle catch efficiency follows on-field, quickswap and off-field shares', () => {
  assert.equal(run("erCatch('onfield')"), 1);
  assert.equal(run("erCatch('quickswap')"), 0.8);
  assert.equal(run("erCatch('offield')"), 0.6);
});

test('required ER% is burst cost divided by energy gained at 100% ER', () => {
  const estimate = run(`erEstimate({
    field: 'onfield', skillUses: 1, particles: 3, battery: 0, favonius: 0,
    enemy: 'standard', refund: 0, burstCost: 60, currentEr: 100, element: 'Water', resonances: []
  })`);
  assert.equal(estimate.gained, 1 * 3 * 3 * 1 + 8);
  assert.equal(Number(estimate.required.toFixed(1)), Number(((60 / 17) * 100).toFixed(1)));
});

test('flat refund lowers required ER and 5.5% rolls measure the gap', () => {
  const estimate = run(`erEstimate({
    field: 'onfield', skillUses: 1, particles: 3, battery: 3, favonius: 1,
    enemy: 'standard', refund: 10, burstCost: 80, currentEr: 140, element: 'Fire', resonances: []
  })`);
  assert.equal(estimate.need, 70);
  assert.ok(estimate.required > 100);
  assert.equal(Number(((estimate.current - estimate.required) / 5.5).toFixed(4)), Number(estimate.rolls.toFixed(4)));
});

test('off-field share reduces particle energy before ER is solved', () => {
  const onfield = run(`erEstimate({
    field: 'onfield', skillUses: 1, particles: 3, battery: 0, favonius: 0,
    enemy: 'boss', refund: 0, burstCost: 40, currentEr: 100, element: 'Ice', resonances: []
  })`);
  const offield = run(`erEstimate({
    field: 'offield', skillUses: 1, particles: 3, battery: 0, favonius: 0,
    enemy: 'boss', refund: 0, burstCost: 40, currentEr: 100, element: 'Ice', resonances: []
  })`);
  assert.ok(offield.gained < onfield.gained);
  assert.ok(offield.required > onfield.required);
});

test('Pyro, Hydro, Cryo, Geo and Canopy resonances match the party', () => {
  const pyro = run("erResonances(['Fire', 'Fire', 'Water', 'Ice'])");
  assert.ok(pyro.some((row) => row.id === 'pyro' && row.buffs.atkPct === 25));
  const hydro = run("erResonances(['Water', 'Water', 'Fire', 'Ice'])");
  assert.ok(hydro.some((row) => row.id === 'hydro' && row.buffs.hpPct === 25));
  const cryo = run("erResonances(['Ice', 'Ice', 'Fire', 'Water'])");
  assert.ok(cryo.some((row) => row.id === 'cryo' && row.buffs.critRate === 15));
  const geo = run("erResonances(['Rock', 'Rock', 'Fire', 'Water'])");
  assert.ok(geo.some((row) => row.id === 'geo' && row.buffs.dmgPct === 15 && row.buffs.resShred === 20));
  const canopy = run("erResonances(['Fire', 'Water', 'Ice', 'Electric'])");
  assert.ok(canopy.some((row) => row.id === 'canopy'));
});

test('Dendro resonance scales EM with reaction partners', () => {
  assert.equal(run("erResonances(['Grass', 'Grass', 'Rock', 'Wind']).find((row) => row.id === 'dendro').buffs.em"), 50);
  assert.equal(run("erResonances(['Grass', 'Grass', 'Fire', 'Rock']).find((row) => row.id === 'dendro').buffs.em"), 80);
  assert.equal(run("erResonances(['Grass', 'Grass', 'Fire', 'Water']).find((row) => row.id === 'dendro').buffs.em"), 100);
});

test('Electro resonance adds particles that raise rotation energy', () => {
  const resonances = run("erResonances(['Electric', 'Electric', 'Fire', 'Water'])");
  assert.ok(resonances.some((row) => row.id === 'electro'));
  const plain = run(`erEstimate({
    field: 'onfield', skillUses: 1, particles: 3, battery: 0, favonius: 0,
    enemy: 'standard', refund: 0, burstCost: 80, currentEr: 100, element: 'Electric', resonances: []
  })`);
  ctx.resonances = resonances;
  const boosted = run(`erEstimate({
    field: 'onfield', skillUses: 1, particles: 3, battery: 0, favonius: 0,
    enemy: 'standard', refund: 0, burstCost: 80, currentEr: 100, element: 'Electric', resonances
  })`);
  assert.ok(boosted.gained > plain.gained);
});

test('What-If buff mapping keeps resonance ATK, HP, CRIT, EM and Geo shred', () => {
  const buffs = run("erResonanceBuffs(erResonances(['Fire', 'Fire', 'Water', 'Water']))");
  assert.equal(buffs.atkPct, 25);
  assert.equal(buffs.hpPct, 25);
  const geo = run("erResonanceBuffs(erResonances(['Rock', 'Rock', 'Wind', 'Ice']))");
  assert.equal(geo.dmgPct, 15);
  assert.equal(geo.resShred, 20);
});

test('live Enka ER% is read from fightPropMap 23', () => {
  ctx.data = {
    avatarInfoList: [{
      avatarId: 10000089,
      fightPropMap: { 23: 1.65 },
      equipList: [{ itemId: 11401, flat: { itemType: 'ITEM_WEAPON' } }]
    }]
  };
  ctx.store = { characters: { 10000089: { Element: 'Water', SideIconName: 'UI_AvatarIcon_Side_Furina' } } };
  const roster = run('erRoster(data, store)');
  assert.equal(Number(roster[0].er.toFixed(1)), 165);
  assert.equal(roster[0].favonius, true);
});

console.log('Passed ' + passed + ' ER calculator tests.');
