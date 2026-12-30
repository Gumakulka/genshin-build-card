import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const paths = {
  store: 'src/js/services/store.js', player: 'src/js/services/player.js',
  tabs: 'src/js/ui/detail-tabs.js', hero: 'src/js/features/hero-art.js', farm: 'src/js/features/farm.js'
};
function context(extra = {}) {
  return vm.createContext({ console: { warn() {}, error() {} }, Headers, Response, AbortController, setTimeout, clearTimeout, setInterval, clearInterval, PLAYER_NICK_MAX: 60, state: { lang: 'pl', last: null }, loadSetting: (key, fallback) => fallback, loadJsonSetting: (key, fallback) => fallback, saveJsonSetting() {}, saveSetting() {}, sanitizeList: (value, fallback) => Array.isArray(value) ? value : fallback, ...extra });
}
function load(name, ctx, transform = (s) => s) {
  vm.runInContext(transform(readFileSync(resolve(root, paths[name]), 'utf8')), ctx);
}
let passed = 0;
async function test(name, run) {
  await run();
  passed++;
  console.log('OK ' + name);
}

const s = context({ STORE_URL: 'https://example.test/', fetch: async () => new Response('{"ok":true}') });
load('store', s);
await test('safe normal icon', () => assert.equal(vm.runInContext("normIcon('/ui/UI_X.png')", s), 'UI_X'));
await test('unsafe image path', () => assert.equal(vm.runInContext("normIcon('../secret')", s), ''));
await test('non-string icon', () => assert.equal(vm.runInContext('normIcon({})', s), ''));
await test('prototype keys dropped', () => {
  const out = vm.runInContext(`normalizePfps(JSON.parse('{"__proto__":{"evil":true},"7400":{"iconPath":"/ui/X.png"}}'))`, s);
  assert.equal(Object.getPrototypeOf(out), null);
  assert.deepEqual(Object.keys(out), ['7400']);
});
await test('array costume ids validated', () => {
  const out = vm.runInContext(`normalizeCostumes([{id:'__proto__',icon:'X'},{id:200301,icon:'Y'}])`, s);
  assert.deepEqual(Object.keys(out), ['200301']);
});
await test('avatar variants stay out of the base character map', () => {
  const characters = vm.runInContext(`normalizeAvatars({'10000007-502':{Element:'Fire',SideIconName:'/ui/UI_AvatarIcon_Side_PlayerGirl.png'},'10000091':{}})`, s);
  assert.equal(Object.keys(characters).includes('10000007-502'), false);
  assert.equal(Boolean(characters['10000091']), true);
  assert.equal(characters['10000007'].Element, 'Fire');
});
await test('Manekin and Manekina bases are filled from dash-keyed variants', () => {
  const parsed = vm.runInContext(`normalizeAvatarData({
    '10000117-11702': { Element: 'Fire', SideIconName: '/ui/UI_AvatarIcon_Side_MannequinBoy.png', SkillOrder: [11171, 11172, 111751] },
    '10000118-11803': { Element: 'Water', SideIconName: '/ui/UI_AvatarIcon_Side_MannequinGirl.png', SkillOrder: [11171, 11172, 111752] }
  })`, s);
  assert.equal(parsed.characters['10000117'].SideIconName, 'UI_AvatarIcon_Side_MannequinBoy');
  assert.equal(parsed.characters['10000118'].SideIconName, 'UI_AvatarIcon_Side_MannequinGirl');
  assert.equal(parsed.characterVariants['10000117-11702'].Element, 'Fire');
  assert.equal(parsed.characterVariants['10000118-11803'].Element, 'Water');
});
await test('Traveler depot resolution uses skillDepotId', () => {
  s.travelerStore = vm.runInContext(`(() => {
    const parsed = normalizeAvatarData({
      '10000005': { Element: 'None', SideIconName: '/ui/UI_AvatarIcon_Side_PlayerBoy.png', SkillOrder: [100540, 10067, 10068] },
      '10000005-502': { Element: 'Fire', SideIconName: '/ui/UI_AvatarIcon_Side_PlayerBoy.png', SkillOrder: [100541, 10097, 10098] },
      '10000007': { Element: 'None', SideIconName: '/ui/UI_AvatarIcon_Side_PlayerGirl.png', SkillOrder: [100550, 10067, 10068] },
      '10000007-708': { Element: 'Grass', SideIconName: '/ui/UI_AvatarIcon_Side_PlayerGirl.png', SkillOrder: [100557, 10117, 10118] }
    });
    return { characters: parsed.characters, characterVariants: parsed.characterVariants };
  })()`, s);
  const pyro = vm.runInContext(`resolveCharacter(travelerStore, 10000005, 502)`, s);
  const dendro = vm.runInContext(`resolveCharacter(travelerStore, '10000007', 708)`, s);
  const fallback = vm.runInContext(`resolveCharacter(travelerStore, 10000005, 999)`, s);
  assert.equal(pyro.Element, 'Fire');
  assert.equal(JSON.stringify(pyro.SkillOrder), JSON.stringify([100541, 10097, 10098]));
  assert.equal(dendro.Element, 'Grass');
  assert.equal(fallback.Element, 'None');
});
s.caches = { open: async () => { throw Error('denied'); } };
await test('cache open denied still fetches', async () => assert.equal((await (await vm.runInContext("cachedFetch('https://example.test/data')", s)).json()).ok, true));
s.caches = { open: async () => ({ match: async () => null, put: async () => { throw Error('quota'); } }) };
await test('cache write denied keeps network data', async () => assert.equal((await (await vm.runInContext("cachedFetch('https://example.test/data')", s)).json()).ok, true));
s.caches = { open: async () => ({ match: async () => new Response('{"old":true}', { headers: { 'x-fetched-at': '1' } }) }) };
s.fetch = async () => { throw Error('offline'); };
await test('offline uses stale store cache', async () => assert.equal((await (await vm.runInContext("cachedFetch('https://example.test/data')", s)).json()).old, true));
s.caches = undefined;
s.fetch = async () => new Response('[]');
await test('JSON arrays rejected for store', async () => assert.equal(await vm.runInContext("fetchJson('avatars.json')", s), null));

const p = context({ WORKER_URL: 'https://example.test/uid/', t: (key) => key === 'errors' ? {} : key, localStorage: { getItem() { throw Error('denied'); }, removeItem() { throw Error('denied'); }, setItem() { throw Error('denied'); } }, fetch: async () => new Response('{"playerInfo":{"nickname":"Test"}}') });
load('player', p);
await test('getCache survives denied storage', () => assert.equal(vm.runInContext("getCache('760720445')", p), null));
await test('network works with denied storage', async () => assert.equal((await vm.runInContext("fetchPlayer('760720445')", p)).playerInfo.nickname, 'Test'));
await test('array profile rejected', () => assert.equal(vm.runInContext('hasPlayerInfo({playerInfo:[]})', p), false));
await test('null avatar entry rejected', () => assert.equal(vm.runInContext("hasPlayerInfo({playerInfo:{nickname:'x'},avatarInfoList:[null]})", p), false));
await test('valid empty showcase accepted', () => assert.equal(vm.runInContext("hasPlayerInfo({playerInfo:{nickname:'x'},avatarInfoList:[]})", p), true));
await test('invalid UID rejected before fetch', async () => {
  let calls = 0;
  p.fetch = async () => { calls++; throw Error('unexpected fetch'); };
  await assert.rejects(vm.runInContext("fetchPlayer('../bad')", p));
  assert.equal(calls, 0);
});
p.fetch = async () => new Response('invalid JSON');
await test('interrupted/invalid JSON allows offline fallback', async () => {
  await assert.rejects(vm.runInContext("fetchPlayer('760720445')", p), (error) => error.network === true);
});

const memory = new Map();
p.localStorage = {
  getItem(key) { return memory.has(key) ? memory.get(key) : null; },
  setItem(key, value) { memory.set(key, String(value)); },
  removeItem(key) { memory.delete(key); },
  key(index) { return [...memory.keys()][index] || null; },
  get length() { return memory.size; }
};
p.loadJsonSetting = (key, fallback) => {
  try { return memory.has(key) ? JSON.parse(memory.get(key)) : fallback; } catch (error) { return fallback; }
};
p.saveJsonSetting = (key, value) => { memory.set(key, JSON.stringify(value)); };

await test('getCacheMeta empty when no cache', () => {
  const meta = vm.runInContext("getCacheMeta('760720445')", p);
  assert.equal(meta.valid, false);
  assert.equal(meta.remaining, 0);
});

p.fetch = async () => new Response('{"playerInfo":{"nickname":"Cached"},"ttl":45}');
await test('fetch stores ttl cache without changing entry shape', async () => {
  const data = await vm.runInContext("fetchPlayer('760720445')", p);
  assert.equal(data.playerInfo.nickname, 'Cached');
  const raw = JSON.parse(memory.get('player-760720445'));
  assert.equal(typeof raw.expires, 'number');
  assert.equal(raw.data.playerInfo.nickname, 'Cached');
  assert.deepEqual(Object.keys(raw).sort(), ['data', 'expires']);
});
await test('getCacheMeta reports remaining ttl', () => {
  const meta = vm.runInContext("getCacheMeta('760720445')", p);
  assert.equal(meta.valid, true);
  assert.ok(meta.expiresAt > Date.now());
  assert.ok(meta.remaining > 0 && meta.remaining <= 45);
});
await test('in-flight fetches for the same UID share one request', async () => {
  memory.delete('player-760720445');
  let calls = 0;
  p.fetch = async () => {
    calls += 1;
    await new Promise((resolve) => setTimeout(resolve, 40));
    return new Response('{"playerInfo":{"nickname":"Shared"},"ttl":30}');
  };
  const first = vm.runInContext("fetchPlayer('760720445')", p);
  const second = vm.runInContext("fetchPlayer('760720445')", p);
  const [a, b] = await Promise.all([first, second]);
  assert.equal(calls, 1);
  assert.equal(a.playerInfo.nickname, 'Shared');
  assert.equal(b.playerInfo.nickname, 'Shared');
  assert.equal(vm.runInContext("inFlight.size", p), 0);
});
await test('HTTP 5xx keeps status for offline fallback', async () => {
  memory.delete('player-760720445');
  p.fetch = async () => new Response('{"error":"down"}', { status: 503 });
  await assert.rejects(vm.runInContext("fetchPlayer('760720445')", p), (error) => error.status === 503);
});
await test('profileUnavailable payload is accepted', async () => {
  memory.delete('player-760720445');
  p.fetch = async () => new Response(JSON.stringify({
    profileUnavailable: true,
    playerInfo: { nickname: '???', level: 1 },
    avatarInfoList: [{ avatarId: 10000002, equipList: [] }],
    ttl: 30
  }));
  const data = await vm.runInContext("fetchPlayer('760720445')", p);
  assert.equal(data.profileUnavailable, true);
  assert.equal(data.avatarInfoList[0].avatarId, 10000002);
});
await test('404 profile_unavailable maps to a dedicated error', async () => {
  memory.delete('player-760720445');
  p.t = (key) => key === 'errors' ? { 404: 'missing', 504: 'timeout' } : key;
  p.fetch = async () => new Response('{"code":"profile_unavailable","message":"hidden"}', { status: 404 });
  await assert.rejects(vm.runInContext("fetchPlayer('760720445')", p), (error) => error.status === 404 && error.code === 'profile_unavailable' && error.message === 'profileUnavailableError');
});
await test('504 upstream_timeout maps to a dedicated error', async () => {
  memory.delete('player-760720445');
  p.t = (key) => key === 'errors' ? { 404: 'missing', 504: 'timeout-504' } : key;
  p.fetch = async () => new Response('{"code":"upstream_timeout"}', { status: 504 });
  await assert.rejects(vm.runInContext("fetchPlayer('760720445')", p), (error) => error.status === 504 && error.message === 'timeout-504');
});

console.log('Passed ' + passed + ' regression tests. No browser rendering was tested.');
