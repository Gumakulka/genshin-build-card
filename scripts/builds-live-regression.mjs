// Regression tests for the live builds layer (src/js/features/builds-live.js).
//
// Scopes: payload validation (hubLiveValid / hubLiveSets / hubLiveToBuild),
// merge thresholds and the 300-name cap, catalogue vs Worker priority order,
// the stale field, 24h TTL caching, and network-error fallback behaviour.
//
// The real module source is executed inside a vm context so every assertion
// exercises the production code, not a reimplementation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const passed = [];
const failed = [];

function test(name, run) {
  try {
    run();
    passed.push(name);
    console.log('OK ' + name);
  } catch (error) {
    failed.push(name + ' -> ' + (error && error.message));
    console.log('FAIL ' + name + ' -> ' + (error && error.message));
  }
}

const asyncTests = [];
function testAsync(name, run) {
  asyncTests.push((async () => {
    try {
      await run();
      passed.push(name);
      console.log('OK ' + name);
    } catch (error) {
      failed.push(name + ' -> ' + (error && error.message));
      console.log('FAIL ' + name + ' -> ' + (error && error.message));
    }
  })());
}

function flush() {
  return new Promise((done) => setTimeout(done, 0));
}

const plain = (value) => JSON.parse(JSON.stringify(value));
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function genName(i) {
  return LETTERS[i % 26] + LETTERS[Math.floor(i / 26) % 26];
}

// Real hubLiveValid entry shape: a 4-item array [role, sets, mains, subs].
const VALID_ENTRY = ['DPS', '2+2', 'AT|HP|DF', 'CR,CD,HP'];

function validBuilds(count) {
  const builds = {};
  for (let i = 0; i < count; i += 1) builds[genName(i)] = VALID_ENTRY.slice();
  return builds;
}

function hubLiveSource() {
  return readFileSync(resolve(root, 'src/js/features/builds-live.js'), 'utf8');
}

function buildContext(options) {
  const opts = options || {};
  const context = {};
  const fetchLog = [];
  const warns = [];
  context.HUB_ROLES = { DPS: ['Main DPS', 'DPS'], 'Sub-DPS': ['Sub-DPS'], Support: ['Support'] };
  context.HUB_BUILDS = {};
  context.BUILD_CATALOGUE = opts.catalogue || { byName: {}, characters: {}, travelers: {} };
  context.catalogueReady = opts.catalogueReady || (() => true);
  if (opts.hub !== undefined) context.hub = opts.hub;
  context.state = opts.state || { last: null };
  if (opts.hubRender !== undefined) context.hubRender = opts.hubRender;
  if (opts.renderDetail !== undefined) context.renderDetail = opts.renderDetail;
  context.loadJsonSetting = opts.loadJsonSetting !== undefined ? opts.loadJsonSetting : () => null;
  context.saveJsonSetting = opts.saveJsonSetting || (() => {});
  const fetchImpl = opts.fetchImpl;
  context.fetch = (url, init) => {
    fetchLog.push({ url, init });
    if (fetchImpl) return fetchImpl(url, init);
    return new Promise(() => {});
  };
  context.hubSourceNote = opts.hubSourceNote || (() => ({ firstChild: { textContent: '' } }));
  context.hubText = (pl, en) => en;
  context.formatDate = (value) => String(value);
  context.console = opts.console !== undefined ? opts.console : { warn: (...args) => warns.push(args) };
  vm.createContext(context);
  context.fetchLog = fetchLog;
  context.warns = warns;
  return context;
}

function runModule(context) {
  const source = hubLiveSource() + '\n;globalThis.__hubLiveApi = {'
    + ' hubLiveValid, hubLiveSets, hubLiveToBuild, hubLiveFindEntry,'
    + ' hubLiveMerge, hubLiveApply, hubLiveLoad, hubLive,'
    + ' HUB_LIVE_MIN, HUB_LIVE_TTL };';
  vm.runInContext(source, context, { filename: 'src/js/features/builds-live.js' });
  return context;
}
const loadModule = (options) => runModule(buildContext(options));

const HUB_URL_LOCAL = 'https://genshin-proxy.klaun970.workers.dev/builds';
const HUB_TTL_LOCAL = 86400000;

// Scope 1: payload validation (hubLiveValid / hubLiveSets / hubLiveToBuild).
test('hubLiveValid checks name shape, entry length, role, sets length, slots and tokens', () => {
  const api = loadModule({}).__hubLiveApi;
  assert.ok(api.hubLiveValid('Kazuha', VALID_ENTRY));
  assert.ok(api.hubLiveValid('Kazuha', ['Sub-DPS', '2+2', 'AT|HP|DF', 'CR,CD,HP']));
  assert.equal(api.hubLiveValid('1Bad', VALID_ENTRY), false, 'digit-leading name');
  assert.equal(api.hubLiveValid('A', VALID_ENTRY), false, 'single-character name');
  assert.equal(api.hubLiveValid('Kazuha', ['DPS', '2+2', 'AT|HP|DF']), false, '3-item entry');
  assert.equal(api.hubLiveValid('Kazuha', 'not-an-array'), false, 'non-array entry');
  assert.equal(api.hubLiveValid('Kazuha', ['Tank', '2+2', 'AT|HP|DF', 'CR']), false, 'unknown role');
  assert.equal(api.hubLiveValid('Kazuha', ['DPS', 'a'.repeat(141), 'AT|HP|DF', 'CR']), false, 'sets over 140 chars');
  assert.ok(api.hubLiveValid('Kazuha', ['DPS', 'x'.repeat(140), 'AT|HP|DF', 'CR']), 'sets of exactly 140 chars');
  assert.equal(api.hubLiveValid('Kazuha', ['DPS', '2+2', 'AT|HP|DF', '']), false, 'empty subs');
  assert.equal(api.hubLiveValid('Kazuha', ['DPS', '2+2', 'AT|HP', 'CR']), false, 'two main slots');
  assert.equal(api.hubLiveValid('Kazuha', ['DPS', '2+2', 'AT|HP|DF|ER', 'CR']), false, 'four main slots');
  assert.equal(api.hubLiveValid('Kazuha', ['DPS', '2+2', 'AT|HP|QQ', 'CR']), false, 'bad main token');
  assert.equal(api.hubLiveValid('Kazuha', ['DPS', '2+2', 'AT|HP|DF', 'CR,QQ']), false, 'bad sub token');
});

test('hubLiveSets parses + combos, piece counts and plain 4-piece sets', () => {
  const api = loadModule({}).__hubLiveApi;
  assert.deepEqual(plain(api.hubLiveSets('')), []);
  assert.deepEqual(plain(api.hubLiveSets('   ')), []);
  assert.deepEqual(plain(api.hubLiveSets('2+2')), [
    { name: '2', pieces: 2 },
    { name: '2', pieces: 2 }
  ]);
  assert.deepEqual(plain(api.hubLiveSets('Emblem(2)+2')), [
    { name: 'Emblem', pieces: 2 },
    { name: '2', pieces: 2 }
  ]);
  assert.deepEqual(plain(api.hubLiveSets('Gilded (4)')), [{ name: 'Gilded', pieces: 4 }]);
  assert.deepEqual(plain(api.hubLiveSets('2+')), [{ name: '2', pieces: 2 }]);
});

test('hubLiveToBuild maps mains and substats and inherits id, role and weapon from previous', () => {
  const api = loadModule({}).__hubLiveApi;
  const fresh = plain(api.hubLiveToBuild(['DPS', '2+2', 'AT/ER|HP|DF', 'CR,CD']));
  assert.equal(fresh.id, 'live');
  assert.equal(fresh.role, 'DPS');
  assert.equal(fresh.category, 'DPS');
  assert.equal(fresh.weapon, '');
  assert.deepEqual(fresh.sets, [{ name: '2', pieces: 2 }, { name: '2', pieces: 2 }]);
  assert.deepEqual(fresh.sands, ['AT', 'ER']);
  assert.deepEqual(fresh.goblet, ['HP']);
  assert.deepEqual(fresh.circlet, ['DF']);
  assert.deepEqual(fresh.substats, ['CR', 'CD']);
  const kept = plain(api.hubLiveToBuild(['DPS', '2+2', 'AT|HP|DF', 'CR'], { id: 'kazuha-1', role: 'Sub-DPS', weapon: 'sword' }));
  assert.equal(kept.id, 'kazuha-1');
  assert.equal(kept.role, 'Sub-DPS');
  assert.equal(kept.category, 'DPS');
  assert.equal(kept.weapon, 'sword');
});

// Scope 2: merge thresholds and the 300-name cap.
test('hubLiveMerge rejects payloads with fewer than HUB_LIVE_MIN valid names', () => {
  const ctx = loadModule({});
  const api = ctx.__hubLiveApi;
  assert.equal(api.HUB_LIVE_MIN, 20, 'HUB_LIVE_MIN is 20');
  assert.equal(api.hubLiveMerge(validBuilds(19)), 0, '19 valid names is below the minimum');
  assert.equal(Object.keys(ctx.HUB_BUILDS).length, 0, 'nothing merged below the minimum');
  const ctx2 = loadModule({});
  assert.equal(ctx2.__hubLiveApi.hubLiveMerge(validBuilds(20)), 20, 'exactly HUB_LIVE_MIN names merge');
  assert.equal(Object.keys(ctx2.HUB_BUILDS).length, 20, 'all 20 names land in HUB_BUILDS');
});

test('hubLiveMerge caps the payload at 300 names before validation', () => {
  const ctx = loadModule({});
  assert.equal(ctx.__hubLiveApi.hubLiveMerge(validBuilds(300)), 300, '300 valid names merge');
  assert.equal(Object.keys(ctx.HUB_BUILDS).length, 300);
  const ctx2 = loadModule({});
  const builds = validBuilds(301);
  builds[genName(5)] = ['DPS', '2+2', 'AT|HP|DF', ''];
  const merged = ctx2.__hubLiveApi.hubLiveMerge(builds);
  assert.equal(merged, 299, 'the invalid name consumes a cap slot, so only 299 merge');
  assert.equal(Object.keys(ctx2.HUB_BUILDS).length, 299);
  assert.ok(!ctx2.HUB_BUILDS[genName(300)], 'the 301st name is dropped even though it is valid');
});

// Scope 3: catalogue vs Worker priority order.
test('Worker builds override the catalogue entry but inherit id, role and weapon from the previous build', () => {
  const catalogue = {
    byName: { Kazuha: { type: 'character', avatarId: 10000047 } },
    characters: { '10000047': { builds: [{ id: 'old', role: 'Sub-DPS', weapon: 'sword' }] } },
    travelers: {}
  };
  const builds = validBuilds(19);
  builds.Kazuha = VALID_ENTRY.slice();
  const ctx = loadModule({ catalogue });
  assert.equal(ctx.__hubLiveApi.hubLiveMerge(builds), 20);
  const replaced = catalogue.characters['10000047'].builds[0];
  assert.equal(replaced.id, 'old');
  assert.equal(replaced.role, 'Sub-DPS');
  assert.equal(replaced.weapon, 'sword');
  assert.equal(replaced.category, 'DPS');
  assert.deepEqual(plain(replaced.sets), [{ name: '2', pieces: 2 }, { name: '2', pieces: 2 }]);
  const ctx2 = loadModule({ catalogue, catalogueReady: () => false });
  assert.equal(ctx2.__hubLiveApi.hubLiveMerge(builds), 20, 'without catalogueReady every valid name still merges');
  assert.deepEqual(plain(ctx2.HUB_BUILDS.Kazuha), VALID_ENTRY);
  assert.equal(Object.keys(ctx2.HUB_BUILDS).length, 20);
});

// Scope 4: hubLiveApply gate and the stale field.
test('hubLiveApply gates on valid builds, sets updated and refreshes the UI', () => {
  const renders = [];
  const ctx = loadModule({
    hub: { open: true },
    hubRender: () => renders.push('render'),
    renderDetail: () => renders.push('detail'),
    state: { last: {} }
  });
  const api = ctx.__hubLiveApi;
  assert.equal(api.hubLiveApply(null), false, 'null payload');
  assert.equal(api.hubLiveApply({}), false, 'payload without builds');
  assert.equal(api.hubLiveApply({ builds: 'nope' }), false, 'builds must be an object');
  assert.equal(api.hubLive.updated, null, 'updated untouched while apply keeps failing');
  assert.equal(api.hubLiveApply({ builds: validBuilds(19) }), false, 'below the minimum');
  assert.equal(api.hubLiveApply({ updated: 4242, builds: validBuilds(20) }), true);
  assert.equal(api.hubLive.updated, 4242, 'numeric updated is kept');
  assert.deepEqual(renders, ['render', 'detail']);
  assert.equal(api.hubLiveApply({ builds: validBuilds(20) }), true);
  assert.equal(typeof api.hubLive.updated, 'number', 'missing updated falls back to Date.now()');
});

testAsync('the Worker stale flag is ignored: a stale payload is applied as if it were fresh', async () => {
  const ctx = loadModule({
    fetchImpl: () => Promise.resolve({
      ok: true,
      json: () => Promise.resolve({ updated: 1234567890, source: 'game8', builds: validBuilds(20), stale: true })
    })
  });
  await flush();
  assert.equal(ctx.fetchLog.length, 1, 'one fetch after module load');
  assert.equal(Object.keys(ctx.HUB_BUILDS).length, 20, 'stale payload merged into HUB_BUILDS');
  assert.equal(ctx.__hubLiveApi.hubLive.updated, 1234567890, 'updated taken from the payload');
});

// Scope 5: TTL 24h.
testAsync('a fresh cache skips the fetch entirely', async () => {
  const store = new Map();
  store.set('builds-live', { savedAt: Date.now() - 1000, data: { updated: 555, builds: validBuilds(20) } });
  const ctx = loadModule({
    loadJsonSetting: (key) => store.get(key) ?? null,
    saveJsonSetting: (key, value) => store.set(key, value)
  });
  await flush();
  assert.equal(ctx.fetchLog.length, 0, 'no fetch fired with a fresh cache');
  assert.deepEqual(Object.keys(ctx.HUB_BUILDS).sort(), Object.keys(validBuilds(20)).sort());
});

testAsync('an expired cache triggers a refetch and re-saves the payload', async () => {
  const store = new Map();
  store.set('builds-live', { savedAt: Date.now() - HUB_TTL_LOCAL, data: { updated: 555, builds: validBuilds(20) } });
  const ctx = loadModule({
    loadJsonSetting: (key) => store.get(key) ?? null,
    saveJsonSetting: (key, value) => store.set(key, value),
    fetchImpl: () => Promise.resolve({
      ok: true,
      json: () => Promise.resolve({ updated: 987654321, builds: validBuilds(20) })
    })
  });
  await flush();
  assert.equal(ctx.fetchLog.length, 1, 'expired cache refetches');
  assert.equal(ctx.fetchLog[0].url, HUB_URL_LOCAL, 'fetched from the live builds URL');
  assert.deepEqual(plain(ctx.fetchLog[0].init), { credentials: 'omit' }, 'credentials omitted');
  assert.equal(ctx.__hubLiveApi.hubLive.updated, 987654321, 'refetched payload applied');
  assert.equal(typeof store.get('builds-live').savedAt, 'number', 'cache re-saved after refetch');
});

testAsync('broken cache JSON does not crash the load', async () => {
  const store = new Map();
  store.set('builds-live', { savedAt: 'yesterday', data: 'not an object' });
  const ctx = loadModule({
    loadJsonSetting: (key) => store.get(key) ?? null,
    saveJsonSetting: (key, value) => store.set(key, value),
    fetchImpl: () => Promise.resolve({
      ok: true,
      json: () => Promise.resolve({ updated: 111, builds: validBuilds(20) })
    })
  });
  await flush();
  assert.equal(ctx.fetchLog.length, 1, 'broken cache is treated as expired');
  assert.equal(ctx.__hubLiveApi.hubLive.updated, 111, 'fresh payload still applied');
  assert.equal(typeof store.get('builds-live').savedAt, 'number', 'store healed after the fetch');
});

// Scope 6: network error, non-JSON, non-ok status.
testAsync('a network error keeps the built-in catalogue and warns', async () => {
  const ctx = loadModule({
    fetchImpl: () => Promise.reject(new Error('offline'))
  });
  await flush();
  assert.equal(ctx.fetchLog.length, 1, 'fetch attempted despite the rejection');
  assert.equal(ctx.warns.length, 1, 'exactly one warning');
  assert.equal(ctx.warns[0][0], 'Live builds unavailable, using the built-in catalogue.', 'warning text');
  assert.equal(ctx.warns[0][1].message, 'offline', 'original error passed through');
  assert.deepEqual(plain(ctx.HUB_BUILDS), {}, 'no cached data, catalogue untouched');
});

testAsync('a non-ok HTTP status falls back to the cached payload', async () => {
  const store = new Map();
  store.set('builds-live', { savedAt: Date.now() - HUB_TTL_LOCAL, data: { updated: 555, builds: validBuilds(20) } });
  const ctx = loadModule({
    loadJsonSetting: (key) => store.get(key) ?? null,
    saveJsonSetting: (key, value) => store.set(key, value),
    fetchImpl: () => Promise.resolve({ ok: false, status: 503 })
  });
  await flush();
  assert.equal(ctx.warns.length, 1, 'HTTP failure warns once');
  assert.equal(ctx.warns[0][0], 'Live builds unavailable, using the built-in catalogue.', 'warning text');
  assert.equal(ctx.warns[0][1].message, 'HTTP 503', 'status wrapped into an error');
  assert.deepEqual(plain(ctx.HUB_BUILDS[genName(0)]), VALID_ENTRY.slice());
  assert.equal(Object.keys(ctx.HUB_BUILDS).length, 20, 'cached data applied via fallback');
});

testAsync('a response whose json() rejects still falls back', async () => {
  const store = new Map();
  store.set('builds-live', { savedAt: Date.now() - HUB_TTL_LOCAL, data: { updated: 555, builds: validBuilds(20) } });
  const ctx = loadModule({
    loadJsonSetting: (key) => store.get(key) ?? null,
    saveJsonSetting: (key, value) => store.set(key, value),
    fetchImpl: () => Promise.resolve({ ok: true, json: () => Promise.reject(new SyntaxError('bad json')) })
  });
  await flush();
  assert.equal(ctx.warns.length, 1, 'json rejection warns once');
  assert.equal(ctx.warns[0][0], 'Live builds unavailable, using the built-in catalogue.', 'warning text');
  assert.equal(ctx.warns[0][1].message, 'bad json', 'syntax error passed through');
  assert.equal(Object.keys(ctx.HUB_BUILDS).length, 20, 'cached data applied via fallback');
});

await Promise.all(asyncTests);

const total = passed.length + failed.length;
console.log('');
console.log('builds-live regression: ' + passed.length + '/' + total + ' tests passed.');
for (const name of failed) console.log('  failed: ' + name);
if (failed.length) process.exitCode = 1;