import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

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
  return readFileSync(resolve(root, rel), 'utf8');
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
        const source = readFileSync(path, 'utf8');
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

function uidRequest(ip = '203.0.113.10') {
  return new Request('https://genshin-proxy.example/uid/760720445', {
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
  const response = await worker.fetch(uidRequest('198.51.100.2'), {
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
  const response = await worker.fetch(uidRequest('198.51.100.3'), {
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

console.log('Passed ' + passed + ' security regression tests.');
