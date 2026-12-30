import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { PAGE_CSP, safeExternal, isAllowedHost } = require(resolve(root, 'desktop/security.js'));

let passed = 0;
async function test(name, run) {
  await run();
  passed++;
  console.log('OK ' + name);
}

function read(rel) {
  // Windows checkout with core.autocrlf=true gives CRLF working-tree files;
  // normalize to LF so multi-line patterns match regardless of checkout EOL.
  return readFileSync(resolve(root, rel), 'utf8').replaceAll('\r\n', '\n');
}

const html = read('index.html');
const htmlCsp = /Content-Security-Policy" content="([^"]+)"/.exec(html);
assert.ok(htmlCsp, 'index.html CSP missing');

await test('index.html CSP matches Electron PAGE_CSP', () => {
  assert.equal(htmlCsp[1], PAGE_CSP);
  assert.equal(PAGE_CSP.includes('cdn.jsdelivr.net'), false);
  assert.equal(PAGE_CSP.includes("font-src 'self'"), true);
  assert.equal(PAGE_CSP.includes("style-src 'self'"), true);
});

await test('no floating CDN font or icon versions', () => {
  const sources = [html, read('src/js/ui/icons.js'), read('desktop/main.js'), read('desktop/security.js')].join('\n');
  assert.equal(sources.includes('cdn.jsdelivr.net'), false);
  assert.equal(read('src/js/ui/icons.js').includes("new URL('src/icons/', document.baseURI).href"), true);
  assert.equal(/@fontsource-variable\/(?:cinzel|nunito)@5\b/.test(sources), false);
  assert.equal(/lucide-static@0\b/.test(sources), false);
});

await test('self-hosted font files exist', () => {
  for (const cssName of ['src/fonts/cinzel.css', 'src/fonts/nunito.css']) {
    const css = read(cssName);
    const refs = [...css.matchAll(/url\(\.\/(files\/[^)]+)\)/g)].map((match) => match[1]);
    assert.ok(refs.length >= 2, cssName + ' has no font files');
    refs.forEach((ref) => assert.equal(existsSync(resolve(root, 'src/fonts', ref)), true, ref));
  }
});

await test('every used Lucide icon is self-hosted', () => {
  const used = new Set();
  const jsRoot = resolve(root, 'src/js');
  function walk(dir) {
    for (const name of readdirSync(dir, { withFileTypes: true })) {
      const path = resolve(dir, name.name);
      if (name.isDirectory()) walk(path);
      else if (name.name.endsWith('.js')) {
        const source = read(path);
        for (const match of source.matchAll(/\bicon\(\s*['"]([a-z0-9-]+)['"]/g)) used.add(match[1]);
        for (const match of source.matchAll(/\bicon:\s*['"]([a-z0-9-]+)['"]/g)) used.add(match[1]);
        for (const match of source.matchAll(/\bsetLabel\([^,]+,\s*['"]([a-z0-9-]+)['"]/g)) used.add(match[1]);
        for (const match of source.matchAll(/\bcodexChip\(\s*['"]([a-z0-9-]+)['"]/g)) used.add(match[1]);
        for (const match of source.matchAll(/\bhubButton\([^,]+,[^,]+,\s*['"]([a-z0-9-]+)['"]/g)) used.add(match[1]);
        for (const match of source.matchAll(/icon\([^)]*\?\s*['"]([a-z0-9-]+)['"]\s*:\s*['"]([a-z0-9-]+)['"]/g)) {
          used.add(match[1]);
          used.add(match[2]);
        }
        for (const match of source.matchAll(/'(?:Fire|Water|Grass|Electric|Ice|Wind|Rock)',\s*'([a-z0-9-]+)'/g)) used.add(match[1]);
        if (/\bstar\b/.test(source) && source.includes('SIDE_RIGHT')) used.add('star');
      }
    }
  }
  walk(jsRoot);
  assert.ok(used.size >= 30, 'expected many icon names, got ' + used.size);
  used.forEach((name) => assert.equal(existsSync(resolve(root, 'src/icons', name + '.svg')), true, 'missing icon ' + name));
});

await test('farmSafeUrl allows only listed farming https hosts', () => {
  const documentStub = {
    documentElement: { lang: '', dataset: {} },
    addEventListener() {},
    body: { append() {}, appendChild() {}, classList: { toggle() {} } },
    createElement: () => ({
      appendChild() {}, append() {}, setAttribute() {}, replaceChildren() {}, addEventListener() {},
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      style: {}, dataset: {}
    })
  };
  const context = vm.createContext({
    console,
    Date,
    URL,
    document: { ...documentStub, getElementById: () => ({ addEventListener() {}, replaceChildren() {}, setAttribute() {}, textContent: '' }) },
    navigator: { language: 'en' },
    window: { matchMedia: () => ({ matches: false }), addEventListener() {} },
    loadSetting: (_key, fallback) => fallback,
    saveSetting() {},
    loadJsonSetting: (_key, fallback) => fallback,
    saveJsonSetting() {}
  });
  vm.runInContext(read('src/js/data/texts.js'), context);
  vm.runInContext(read('src/js/data/constants.js'), context);
  vm.runInContext(read('src/js/core.js'), context);
  vm.runInContext(read('src/js/ui/helpers.js'), context);
  vm.runInContext(read('src/js/features/farm.js'), context);
  const farmSafeUrl = (url) => vm.runInContext('farmSafeUrl(' + JSON.stringify(url) + ')', context);
  assert.equal(farmSafeUrl('https://genshin-impact-map.appsample.com/').startsWith('https://genshin-impact-map.appsample.com/'), true);
  assert.equal(farmSafeUrl('https://act.hoyolab.com/ys/app/interactive-map/index.html').startsWith('https://act.hoyolab.com/'), true);
  assert.equal(farmSafeUrl('https://genshin-impact.fandom.com/wiki/Character_Talent_Material').startsWith('https://genshin-impact.fandom.com/'), true);
  assert.equal(farmSafeUrl('https://genshin-impact.fandom.com/wiki/Weapon_Ascension_Material').startsWith('https://genshin-impact.fandom.com/'), true);
  assert.equal(farmSafeUrl('https://evil.example/'), '');
  assert.equal(farmSafeUrl('https://genshin-impact-map.appsample.com.evil.example/'), '');
  assert.equal(farmSafeUrl('http://genshin-impact-map.appsample.com/'), '');
  assert.equal(farmSafeUrl('javascript:alert(1)'), '');
  assert.equal(farmSafeUrl('https://user:pass@act.hoyolab.com/'), '');
});

await test('safeExternal allows only listed https hosts', () => {
  assert.equal(safeExternal('https://github.com/Gumakulka/genshin-build-card'), 'https://github.com/Gumakulka/genshin-build-card');
  assert.equal(safeExternal('https://genshin-impact-map.appsample.com/'), 'https://genshin-impact-map.appsample.com/');
  assert.equal(safeExternal('https://act.hoyolab.com/ys/app/interactive-map/index.html').startsWith('https://act.hoyolab.com/'), true);
  assert.equal(safeExternal('https://yuanshen.site/'), 'https://yuanshen.site/');
  assert.equal(safeExternal('https://game8.co/games/Genshin-Impact/archives/530535').startsWith('https://game8.co/'), true);
  assert.equal(safeExternal('https://genshin.gg/builds/'), 'https://genshin.gg/builds/');
  assert.equal(safeExternal('https://genshin-impact.fandom.com/wiki/Character_Talent_Material').startsWith('https://genshin-impact.fandom.com/'), true);
  assert.equal(safeExternal('https://gi.yatta.moe/'), 'https://gi.yatta.moe/');
  assert.equal(safeExternal('http://github.com/Gumakulka/genshin-build-card'), null);
  assert.equal(safeExternal('https://evil.example/'), null);
  assert.equal(safeExternal('https://github.com.evil.example/'), null);
  assert.equal(safeExternal('javascript:alert(1)'), null);
  assert.equal(safeExternal('https://user:pass@github.com/'), null);
});

await test('Host header must match 127.0.0.1 and the actual port', () => {
  assert.equal(isAllowedHost('127.0.0.1:5500', 5500), true);
  assert.equal(isAllowedHost('127.0.0.1:5501', 5501), true);
  assert.equal(isAllowedHost('127.0.0.1:5500', 5501), false);
  assert.equal(isAllowedHost('localhost:5500', 5500), false);
  assert.equal(isAllowedHost('evil.example:5500', 5500), false);
  assert.equal(isAllowedHost('127.0.0.1:5500', 0), false);
});

await test('Electron main uses shared validators and security headers', () => {
  const main = read('desktop/main.js');
  const server = read('desktop/server.js');
  assert.equal(main.includes('safeExternal(target)'), true);
  assert.equal(server.includes('isAllowedHost(req.headers.host, actualPort)'), true);
  assert.equal(server.includes("PAGE_CSP + \"; frame-ancestors 'none'\""), true);
  assert.equal(server.includes("'Referrer-Policy': 'no-referrer'"), true);
  assert.equal(server.includes('.svg'), true);
  assert.equal(server.includes('.woff2'), true);
  assert.equal(/openExternal\(target\)/.test(main), false);
  assert.equal(main.includes('setPermissionRequestHandler'), true);
  assert.equal(main.includes('callback(false)'), true);
  assert.equal(main.includes('setPermissionCheckHandler(() => false)'), true);
  assert.equal(main.includes('contextIsolation: true'), true);
  assert.equal(main.includes('nodeIntegration: false'), true);
  assert.equal(main.includes('sandbox: true'), true);
});

await test('wrangler.toml declares RATE_LIMITER', () => {
  const toml = read('wrangler.toml');
  assert.equal(toml.includes('name = "RATE_LIMITER"'), true);
  assert.equal(/limit\s*=\s*(3[0-9]|[4-5][0-9]|60)/.test(toml), true);
  assert.equal(toml.includes('period = 60'), true);
});

const workerSource = read('worker/index.js');
await test('worker timeouts stay armed until the body is read', () => {
  assert.equal((workerSource.match(/finally \{\n    clearTimeout\(timer\);/g) || []).length, 4);
  assert.equal(workerSource.includes('html = await upstream.text();'), true);
  assert.equal(workerSource.includes('const data = await upstream.json();'), true);
  assert.equal(workerSource.includes('const raw = await upstream.json();'), true);
  assert.equal(workerSource.includes('const text = await readLimitedText(upstream, UID_MAX_BODY);'), true);
  assert.equal(workerSource.includes('return new Response(upstream.body'), false);
});

globalThis.caches = { default: { match: async () => null, put: async () => {} } };
const worker = (await import(pathToFileURL(resolve(root, 'worker/index.js')).href)).default;
const ctx = { waitUntil() {} };

function uidRequest(ip = '203.0.113.10', uid = '760720445') {
  return new Request('https://genshin-proxy.example/uid/' + uid, {
    headers: { Origin: 'https://gumakulka.github.io', 'CF-Connecting-Ip': ip }
  });
}

await test('UID proxy returns JSON from Enka', async () => {
  globalThis.fetch = async () => new Response('{"playerInfo":{"nickname":"Test"}}', {
    status: 200,
    headers: { 'content-type': 'application/json' }
  });
  const response = await worker.fetch(uidRequest('198.51.100.1'), {
    RATE_LIMITER: { limit: async () => ({ success: true }) }
  }, ctx);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).playerInfo.nickname, 'Test');
});

await test('UID proxy rejects oversized Content-Length', async () => {
  globalThis.fetch = async () => new Response('{"ok":true}', {
    status: 200,
    headers: { 'content-type': 'application/json', 'content-length': '2000001' }
  });
  const response = await worker.fetch(uidRequest('198.51.100.2', '760720446'), {
    RATE_LIMITER: { limit: async () => ({ success: true }) }
  }, ctx);
  assert.equal(response.status, 502);
  assert.equal((await response.json()).error, 'Upstream too large');
});

await test('UID proxy rejects oversized bodies without Content-Length', async () => {
  const huge = '{"x":"' + 'a'.repeat(2000000) + '"}';
  globalThis.fetch = async () => new Response(huge, {
    status: 200,
    headers: { 'content-type': 'application/json' }
  });
  const response = await worker.fetch(uidRequest('198.51.100.3', '760720447'), {
    RATE_LIMITER: { limit: async () => ({ success: true }) }
  }, ctx);
  assert.equal(response.status, 502);
  assert.equal((await response.json()).error, 'Upstream too large');
});

await test('RATE_LIMITER.limit() errors fail closed', async () => {
  globalThis.fetch = async () => {
    throw new Error('upstream should not be called');
  };
  const response = await worker.fetch(uidRequest('198.51.100.4'), {
    RATE_LIMITER: { limit: async () => { throw new Error('limiter down'); } }
  }, ctx);
  assert.equal(response.status, 429);
});

await test('RATE_LIMITER success false returns 429', async () => {
  const response = await worker.fetch(uidRequest('198.51.100.5'), {
    RATE_LIMITER: { limit: async () => ({ success: false }) }
  }, ctx);
  assert.equal(response.status, 429);
});

await test('missing RATE_LIMITER uses in-memory fallback', async () => {
  globalThis.fetch = async () => new Response('{"playerInfo":{"nickname":"Fallback"}}', {
    status: 200,
    headers: { 'content-type': 'application/json' }
  });
  const ip = '198.51.100.6';
  let last;
  for (let i = 0; i < 60; i += 1) {
    last = await worker.fetch(uidRequest(ip), {}, ctx);
    assert.equal(last.status, 200);
  }
  last = await worker.fetch(uidRequest(ip), {}, ctx);
  assert.equal(last.status, 429);
});

const WORKER_CSP = "default-src 'none'; frame-ancestors 'none'";

function assertWorkerSecurityHeaders(response) {
  assert.equal(response.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(response.headers.get('Referrer-Policy'), 'no-referrer');
  assert.equal(response.headers.get('Content-Security-Policy'), WORKER_CSP);
}

await test('worker JSON, error, CORS preflight, and method responses send security headers', async () => {
  globalThis.fetch = async () => new Response('{"playerInfo":{"nickname":"Headers"}}', {
    status: 200,
    headers: { 'content-type': 'application/json' }
  });
  const env = { RATE_LIMITER: { limit: async () => ({ success: true }) } };
  const ok = await worker.fetch(uidRequest('198.51.100.7'), env, ctx);
  assert.equal(ok.status, 200);
  assertWorkerSecurityHeaders(ok);

  const missing = await worker.fetch(new Request('https://genshin-proxy.example/nope', {
    headers: { Origin: 'https://gumakulka.github.io' }
  }), env, ctx);
  assert.equal(missing.status, 404);
  assertWorkerSecurityHeaders(missing);

  const forbidden = await worker.fetch(new Request('https://genshin-proxy.example/uid/760720445', {
    headers: { Origin: 'https://evil.example' }
  }), env, ctx);
  assert.equal(forbidden.status, 403);
  assertWorkerSecurityHeaders(forbidden);

  const method = await worker.fetch(new Request('https://genshin-proxy.example/uid/760720445', {
    method: 'POST',
    headers: { Origin: 'https://gumakulka.github.io' }
  }), env, ctx);
  assert.equal(method.status, 405);
  assertWorkerSecurityHeaders(method);

  const preflight = await worker.fetch(new Request('https://genshin-proxy.example/uid/760720445', {
    method: 'OPTIONS',
    headers: { Origin: 'https://gumakulka.github.io' }
  }), env, ctx);
  assert.equal(preflight.status, 204);
  assertWorkerSecurityHeaders(preflight);

  const limited = await worker.fetch(uidRequest('198.51.100.8'), {
    RATE_LIMITER: { limit: async () => ({ success: false }) }
  }, ctx);
  assert.equal(limited.status, 429);
  assertWorkerSecurityHeaders(limited);
});

await test('worker cached JSON responses keep security headers', async () => {
  const cacheStore = new Map();
  const pending = [];
  globalThis.caches = {
    default: {
      async match(request) {
        const key = typeof request === 'string' ? request : request.url;
        const hit = cacheStore.get(key);
        return hit ? hit.clone() : undefined;
      },
      async put(request, response) {
        const key = typeof request === 'string' ? request : request.url;
        cacheStore.set(key, response.clone());
      }
    }
  };
  const cachedWorker = (await import(pathToFileURL(resolve(root, 'worker/index.js')).href + '?headers=' + Date.now())).default;
  const cacheCtx = { waitUntil(promise) { pending.push(Promise.resolve(promise)); } };
  globalThis.fetch = async (url) => {
    if (String(url).includes('/avatar')) {
      return new Response(JSON.stringify({
        data: {
          items: Object.fromEntries(Array.from({ length: 110 }, (_, index) => {
            const id = String(10000002 + index);
            return [id, { name: 'A' + index, rank: 5, element: 'Ice', weaponType: 'WEAPON_SWORD_ONE_HAND', icon: 'UI_AvatarIcon_Test', release: 1 }];
          }))
        }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error('unexpected ' + url);
  };
  const first = await cachedWorker.fetch(new Request('https://genshin-proxy.example/avatars?lang=en', {
    headers: { Origin: 'https://gumakulka.github.io' }
  }), { RATE_LIMITER: { limit: async () => ({ success: true }) } }, cacheCtx);
  while (pending.length) await pending.shift();
  assert.equal(first.status, 200);
  assertWorkerSecurityHeaders(first);
  globalThis.fetch = async () => { throw new Error('cache should satisfy the second request'); };
  const second = await cachedWorker.fetch(new Request('https://genshin-proxy.example/avatars?lang=en', {
    headers: { Origin: 'https://gumakulka.github.io' }
  }), { RATE_LIMITER: { limit: async () => ({ success: true }) } }, cacheCtx);
  assert.equal(second.status, 200);
  assertWorkerSecurityHeaders(second);
});

function createStorage(seed = {}) {
  const memory = new Map(Object.entries(seed));
  return {
    memory,
    localStorage: {
      getItem(key) { return memory.has(key) ? memory.get(key) : null; },
      setItem(key, value) { memory.set(key, String(value)); },
      removeItem(key) { memory.delete(key); },
      key(index) { return [...memory.keys()][index] || null; },
      get length() { return memory.size; }
    }
  };
}

function loadBrowserScripts(files, extra = {}) {
  const storage = extra.storage || createStorage(extra.seed || {});
  const document = {
    getElementById() { return { addEventListener() {}, replaceChildren() {}, setAttribute() {}, textContent: '' }; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    createElement() { return { append() {}, setAttribute() {}, addEventListener() {}, replaceChildren() {}, classList: { toggle() {} } }; },
    documentElement: { lang: '', dataset: {} },
    body: { append() {} }
  };
  const context = vm.createContext({
    console: { warn() {}, error() {}, log() {} },
    document,
    window: { matchMedia() { return { matches: false }; }, confirm() { return false; }, alert() {}, addEventListener() {}, scrollTo() {} },
    navigator: { language: 'en' },
    localStorage: storage.localStorage,
    location: { pathname: '/', search: '' },
    history: { replaceState() {} },
    URLSearchParams,
    setTimeout,
    clearTimeout,
    ...extra.globals
  });
  files.forEach((file) => vm.runInContext(read(file), context));
  context.__storage = storage;
  return context;
}

await test('targets ignore prototype keys and reject out-of-range values', () => {
  const polluted = JSON.parse('{"critRate":80,"critDmg":160,"er":120,"__proto__":{"critRate":1},"constructor":{"prototype":{"er":1}}}');
  const ctx = loadBrowserScripts(['src/js/data/texts.js', 'src/js/data/constants.js', 'src/js/core.js'], {
    seed: { targets: JSON.stringify(polluted) }
  });
  const targets = vm.runInContext('sanitizeTargets(JSON.parse(\'{"critRate":80,"critDmg":160,"er":120,"__proto__":{"critRate":1},"constructor":{"prototype":{"er":1}}}\'))', ctx);
  assert.equal(vm.runInContext('Object.getPrototypeOf(sanitizeTargets(JSON.parse(\'{"critRate":80,"__proto__":{"critRate":1}}\'))) === Object.prototype', ctx), true);
  assert.equal(targets.critRate, 80);
  assert.equal(targets.critDmg, 160);
  assert.equal(targets.er, 120);
  assert.equal(Object.prototype.critRate, undefined);
  assert.deepEqual(Object.keys(targets).sort(), ['critDmg', 'critRate', 'er']);
  assert.equal(vm.runInContext('state.targets.critRate', ctx), 80);

  const bounds = vm.runInContext('sanitizeTargets({ critRate: -1, critDmg: 10000, er: Infinity, extra: 5, em: 800, hp: 50 })', ctx);
  assert.equal(bounds.critRate, 70);
  assert.equal(bounds.critDmg, 140);
  assert.equal(bounds.er, 100);
  assert.equal(bounds.extra, undefined);
  assert.equal(bounds.em, 800);
  assert.equal(bounds.hp, 50);

  const assigned = Object.assign({}, { critRate: 70, critDmg: 140, er: 100 }, JSON.parse('{"__proto__":{"polluted":true}}'));
  assert.equal(assigned.polluted, true);
  const safe = vm.runInContext('sanitizeTargets(JSON.parse(\'{"__proto__":{"polluted":true},"critRate":55}\'))', ctx);
  assert.equal(safe.polluted, undefined);
  assert.equal(safe.critRate, 55);
  assert.equal(vm.runInContext('Object.getPrototypeOf(sanitizeTargets(JSON.parse(\'{"__proto__":{"polluted":true},"critRate":55}\'))) === Object.prototype', ctx), true);
});

await test('valid stored targets, rvStats, recent, and favorites stay compatible', () => {
  const ctx = loadBrowserScripts(['src/js/data/texts.js', 'src/js/data/constants.js', 'src/js/core.js'], {
    seed: {
      targets: JSON.stringify({ critRate: 70, critDmg: 140, er: 100 }),
      rvStats: JSON.stringify(['FIGHT_PROP_CRITICAL', 'FIGHT_PROP_CRITICAL_HURT', 'FIGHT_PROP_ATTACK_PERCENT']),
      recent: JSON.stringify([{ uid: '760720445', nickname: 'Traveler' }]),
      favorites: JSON.stringify([{ uid: '618285856', nickname: 'Friend' }])
    }
  });
  assert.equal(vm.runInContext('state.targets.critRate', ctx), 70);
  assert.equal(vm.runInContext('state.targets.critDmg', ctx), 140);
  assert.equal(vm.runInContext('state.targets.er', ctx), 100);
  assert.deepEqual([...vm.runInContext('state.rvStats', ctx)], ['FIGHT_PROP_CRITICAL', 'FIGHT_PROP_CRITICAL_HURT', 'FIGHT_PROP_ATTACK_PERCENT']);
  assert.equal(vm.runInContext('state.recent[0].uid', ctx), '760720445');
  assert.equal(vm.runInContext('state.recent[0].nickname', ctx), 'Traveler');
  assert.equal(vm.runInContext('state.favorites[0].uid', ctx), '618285856');
});

await test('rvStats keep only known artifact stat keys', () => {
  const ctx = loadBrowserScripts(['src/js/data/texts.js', 'src/js/data/constants.js', 'src/js/core.js']);
  const clean = vm.runInContext('sanitizeRvStats(["FIGHT_PROP_CRITICAL","__proto__","constructor","FIGHT_PROP_HP","not-a-stat","FIGHT_PROP_CRITICAL"])', ctx);
  assert.deepEqual([...clean], ['FIGHT_PROP_CRITICAL', 'FIGHT_PROP_HP']);
  assert.deepEqual([...vm.runInContext('sanitizeRvStats([])', ctx)], []);
  assert.deepEqual([...vm.runInContext('sanitizeRvStats("nope")', ctx)], ['FIGHT_PROP_CRITICAL', 'FIGHT_PROP_CRITICAL_HURT', 'FIGHT_PROP_ATTACK_PERCENT']);
});

await test('history entries keep typed bounded snapshots and drop prototype payloads', () => {
  const storage = createStorage({
    'history-760720445': JSON.stringify([
      { t: 1700000000000, level: 60, worldLevel: 9, achievements: 800, abyss: '12-3', stars: 36, characters: 12 },
      JSON.parse('{"t":1700000001000,"level":60,"worldLevel":9,"achievements":801,"abyss":"12-3","stars":36,"characters":12,"__proto__":{"polluted":true}}'),
      { t: 'bad', level: 60, worldLevel: 9, achievements: 1, abyss: '1-1', stars: 0, characters: 1 },
      { t: 1700000002000, level: 999, worldLevel: 9, achievements: 1, abyss: '1-1', stars: 0, characters: 1 }
    ])
  });
  const ctx = loadBrowserScripts(['src/js/data/texts.js', 'src/js/data/constants.js', 'src/js/core.js', 'src/js/services/player.js'], {
    storage,
    globals: {
      t: (key) => key,
      fetch: async () => new Response('{}')
    }
  });
  const history = vm.runInContext("loadHistory('760720445')", ctx);
  assert.equal(history.length, 2);
  assert.equal(history[0].abyss, '12-3');
  assert.equal(history[1].achievements, 801);
  assert.equal(history[1].polluted, undefined);
  assert.equal(vm.runInContext("Object.getPrototypeOf(loadHistory('760720445')[1]) === Object.prototype", ctx), true);

  storage.memory.set('history-760720445', JSON.stringify(Array.from({ length: 30 }, (_, index) => ({
    t: 1700000000000 + index, level: 50, worldLevel: 8, achievements: index, abyss: '-', stars: 0, characters: 8
  }))));
  assert.equal(vm.runInContext("loadHistory('760720445').length", ctx), 20);
});

await test('favorites import rejects prototype keys and keeps valid exports', () => {
  const ctx = loadBrowserScripts(['src/js/data/texts.js', 'src/js/data/constants.js', 'src/js/core.js', 'src/js/features/menu.js'], {
    globals: { renderFavorites() {}, renderRecent() {} }
  });
  const valid = vm.runInContext('menuImportList({ app: "genshin-build-card", favorites: [{ uid: "760720445", nickname: "Traveler" }] })', ctx);
  assert.equal(valid.length, 1);
  assert.equal(vm.runInContext('sanitizePlayers(menuImportList([{ uid: "760720445", nickname: "Traveler" }]))[0].nickname', ctx), 'Traveler');
  assert.equal(vm.runInContext('menuImportList(JSON.parse(\'{"favorites":[{"uid":"760720445","__proto__":{"x":1}}]}\'))', ctx), null);
  assert.equal(vm.runInContext('menuImportList(JSON.parse(\'{"constructor":{"prototype":{}},"favorites":[]}\'))', ctx), null);
  assert.equal(vm.runInContext('menuImportList({ app: "other-app", favorites: [] })', ctx), null);
  const cleaned = vm.runInContext('sanitizePlayer({ uid: 760720445, nickname: "A".repeat(80), extra: "<img>", "__proto__": { x: 1 } })', ctx);
  assert.equal(cleaned.uid, '760720445');
  assert.equal(cleaned.nickname.length, 60);
  assert.equal(cleaned.extra, undefined);
});

await test('GitHub Actions are SHA-pinned and least-privilege', () => {
  const files = ['.github/workflows/check.yml', '.github/workflows/build-exe.yml'];
  files.forEach((file) => {
    const source = read(file);
    const uses = [...source.matchAll(/uses:\s*([^\s#]+)/g)].map((match) => match[1]);
    assert.ok(uses.length >= 2, file + ' is missing actions');
    uses.forEach((ref) => {
      assert.match(ref, /^[^@]+@[0-9a-f]{40}$/, file + ' has unpinned action ' + ref);
    });
    assert.equal(/uses:\s*\S+@v\d/.test(source), false, file + ' still uses a floating tag');
    assert.match(source, /@[0-9a-f]{40} # v\d+\.\d+\.\d+/);
  });

  const release = read('.github/workflows/build-exe.yml');
  assert.match(release, /^permissions:\n  contents: read$/m);
  assert.equal(/permissions:\n  contents: write\n\njobs:/.test(release), false);
  const buildJob = release.split('release:')[0];
  assert.equal(buildJob.includes('contents: write'), false);
  assert.equal(buildJob.includes('npm ci'), true);
  assert.equal(buildJob.includes('npm run dist'), true);
  const releaseJob = release.slice(release.indexOf('release:'));
  assert.equal(releaseJob.includes('contents: write'), true);
  assert.equal(releaseJob.includes('npm ci'), false);
  assert.equal(releaseJob.includes('actions/download-artifact@'), true);

  const check = read('.github/workflows/check.yml');
  assert.match(check, /permissions:\n  contents: read/);
  assert.equal(check.includes('contents: write'), false);
});

console.log('Passed ' + passed + ' security regression tests.');
