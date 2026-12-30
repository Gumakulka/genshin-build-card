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
  state: { lang: 'en', last: null, selectedId: null, detailBox: null }
});
vm.runInContext(readFileSync(resolve(root, 'src/js/ui/helpers.js'), 'utf8'), ctx);
vm.runInContext(readFileSync(resolve(root, 'src/js/features/whatif.js'), 'utf8'), ctx);
const run = (source) => vm.runInContext(source, ctx);

const hutaoStats = {
  level: 90,
  baseHp: 15552,
  baseAtk: 800,
  baseDef: 876,
  hp: 32000,
  atk: 2100,
  def: 900,
  critRate: 0.7,
  critDmg: 1.4,
  em: 120,
  er: 1.1,
  dmgBonus: 0.616
};

ctx.stats = hutaoStats;
ctx.options = { scaling: 'HP', mv: 1, enemyLevel: 90, enemyRes: 0.1, reaction: 'none', resShred: 0 };

test('average crit multiplier uses 1 + clamp(CR) * CD', () => {
  const ratio = run('whatifCritRatio(stats)');
  assert.equal(Number(ratio.avgMult.toFixed(3)), 1.98);
  assert.equal(Number(ratio.ratio.toFixed(2)), 2);
  assert.equal(ratio.balanced, true);
});

test('CRIT Rate above 100% is clamped in the average multiplier', () => {
  ctx.over = Object.assign({}, hutaoStats, { critRate: 1.2, critDmg: 1.5 });
  const ratio = run('whatifCritRatio(over)');
  assert.equal(Number(ratio.avgMult.toFixed(3)), 2.5);
});

test('Lv 90 vs Lv 90 with 10% RES produces expected DEF and RES multipliers', () => {
  const damage = run('whatifDamage(stats, options)');
  const def = 190 / (190 + 190);
  const res = 0.9;
  const expected = 32000 * 1 * 1.616 * def * res;
  assert.ok(Math.abs(damage.nonCrit - expected) < 0.01);
  assert.ok(Math.abs(damage.avg - expected * 1.98) < 0.01);
});

test('HP scaling makes HP% rolls more valuable than ATK%', () => {
  const rolls = run('whatifNextRolls(stats, options)');
  const hp = rolls.find((item) => item.id === 'hpPct');
  const atk = rolls.find((item) => item.id === 'atkPct');
  assert.ok(hp.gain > atk.gain);
  assert.equal(atk.gain, 0);
});

test('ATK scaling ranks CRIT and ATK% above unused HP%', () => {
  ctx.atkOptions = { scaling: 'ATK', mv: 1, enemyLevel: 90, enemyRes: 0.1, reaction: 'none', resShred: 0 };
  const rolls = run('whatifNextRolls(stats, atkOptions)');
  const atk = rolls.find((item) => item.id === 'atkPct');
  const hp = rolls.find((item) => item.id === 'hpPct');
  assert.ok(atk.gain > 0);
  assert.equal(hp.gain, 0);
  assert.ok(rolls[0].gain >= rolls[1].gain);
});

test('vaporize makes EM rolls gain damage', () => {
  ctx.vape = { scaling: 'ATK', mv: 1, enemyLevel: 90, enemyRes: 0.1, reaction: 'vape20', resShred: 0 };
  const none = run("whatifNextRolls(stats, { scaling: 'ATK', mv: 1, enemyLevel: 90, enemyRes: 0.1, reaction: 'none' })");
  const rolls = run('whatifNextRolls(stats, vape)');
  const emNone = none.find((item) => item.id === 'em');
  const emVape = rolls.find((item) => item.id === 'em');
  assert.equal(emNone.gain, 0);
  assert.ok(emVape.gain > 0);
});

test('build sands detect HP, DEF and EM scaling', () => {
  assert.equal(run("whatifDetectScaling({ sands: ['HP'], goblet: ['ED'], circlet: ['CD'], substats: ['CR', 'CD', 'HP'] })"), 'HP');
  assert.equal(run("whatifDetectScaling({ sands: ['DF'], goblet: ['DF'], circlet: ['DF'], substats: ['DF'] })"), 'DEF');
  assert.equal(run("whatifDetectScaling({ sands: ['EM'], goblet: ['EM'], circlet: ['EM'], substats: ['EM', 'CR'] })"), 'EM');
  assert.equal(run("whatifDetectScaling({ sands: ['AT'], goblet: ['ED'], circlet: ['CD'], substats: ['CR', 'CD', 'AT'] })"), 'ATK');
});

test('what-if ATK% buff increases average damage', () => {
  ctx.buffed = run("whatifApplyBuffs(stats, { atkPct: 20, flatAtk: 0, hpPct: 0, defPct: 0, dmgPct: 0, critRate: 0, critDmg: 0, em: 0 })");
  assert.ok(ctx.buffed.atk > hutaoStats.atk);
  ctx.atkOptions = { scaling: 'ATK', mv: 1, enemyLevel: 90, enemyRes: 0.1, reaction: 'none', resShred: 0 };
  const base = run('whatifDamage(stats, atkOptions).avg');
  const next = run('whatifDamage(buffed, atkOptions).avg');
  assert.ok(next > base);
});

test('live Enka fight props are read as decimals and totals', () => {
  ctx.details = {
    propMap: { 4001: { val: 90 } },
    fightPropMap: {
      1: 10000, 4: 800, 7: 700,
      3: 0.5, 6: 0.4, 9: 0.2,
      2000: 30000, 2001: 2000, 2002: 1000,
      20: 0.65, 22: 1.3, 23: 1.2, 28: 80, 40: 0.466
    }
  };
  ctx.character = { Element: 'Fire' };
  const stats = run('whatifReadStats(details, character)');
  assert.equal(stats.hp, 30000);
  assert.equal(stats.atk, 2000);
  assert.equal(stats.baseAtk, 800);
  assert.equal(stats.critRate, 0.65);
  assert.equal(stats.dmgBonus, 0.466);
});

test('English buff labels keep ATK%, HP% and DEF% names', () => {
  const labels = run('WHATIF_BUFFS.map((row) => row[2]).join(",")');
  assert.equal(labels.includes('ATK%'), true);
  assert.equal(labels.includes('HP%'), true);
  assert.equal(labels.includes('DEF%'), true);
  assert.equal(labels.split(',').includes('%'), false);
});

test('talent hits include a 100% fallback and parsed codex multipliers', () => {
  ctx.codex = {
    talents: [{
      active: true,
      key: '0',
      skillId: 1,
      name: 'Normal Attack',
      labels: ['1-Hit DMG|{param1:F1P}'],
      levels: { 9: { p: [0.836] } }
    }]
  };
  ctx.details = { skillLevelMap: { 1: 9 }, proudSkillExtraLevelMap: {} };
  ctx.character = { SkillOrder: [1], ProudMap: { 1: 1 } };
  vm.runInContext(`
    function codexLevels(data, details, character) {
      return [{ talent: data.talents[0], base: 9, bonus: 0 }];
    }
    function codexRows() { return []; }
  `, ctx);
  const hits = run('whatifTalentHits(codex, details, character)');
  assert.equal(hits[0].mv, 1);
  assert.equal(hits[1].mv, 0.836);
});

console.log('Passed ' + passed + ' What-If calculator tests.');
