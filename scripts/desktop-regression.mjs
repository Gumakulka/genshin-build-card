import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { startLocalServer } = require(resolve(root, 'desktop/server.js'));
const {
  decodePngDataUrl,
  isTrustedSenderUrl,
  isTrustedSender,
  sanitizePrefs,
  sanitizeRendererPrefs,
  sanitizeDefaultName,
  savePrefs,
  DEFAULT_PREFS,
  MAX_PNG_BYTES
} = require(resolve(root, 'desktop/ipc.js'));
const {
  parseGoodText,
  validateGoodData,
  summarizeGood,
  readGoodFile,
  listGoodSummaries,
  GOOD_MAX_BYTES,
  GOOD_SCAN_MAX_BYTES
} = require(resolve(root, 'desktop/watcher.js'));

let passed = 0;
async function test(name, run) {
  await run();
  passed++;
  console.log('OK ' + name);
}

function request(port, path, headers = {}) {
  return new Promise((resolveRequest, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path, headers }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolveRequest({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
  });
}

const TINY_PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082', 'hex');
const TINY_PNG_URL = 'data:image/png;base64,' + TINY_PNG.toString('base64');

const server = await startLocalServer({
  root,
  assets: resolve(root, 'build'),
  preferredPort: 0
});
assert.ok(server, 'local server failed to start');

try {
  await test('Host header must match 127.0.0.1 and the actual port', async () => {
    const ok = await request(server.port, '/', { Host: '127.0.0.1:' + server.port });
    assert.equal(ok.status, 200);
    const badHost = await request(server.port, '/', { Host: 'localhost:' + server.port });
    assert.equal(badHost.status, 403);
    const evil = await request(server.port, '/', { Host: 'evil.example:' + server.port });
    assert.equal(evil.status, 403);
  });

  await test('path traversal and unknown files are rejected', async () => {
    const host = { Host: '127.0.0.1:' + server.port };
    const traversal = await request(server.port, '/../package.json', host);
    assert.equal(traversal.status, 404);
    const encoded = await request(server.port, '/%2e%2e/package.json', host);
    assert.equal(encoded.status, 404);
    const desktop = await request(server.port, '/desktop/main.js', host);
    assert.equal(desktop.status, 404);
    const missing = await request(server.port, '/src/js/does-not-exist.js', host);
    assert.equal(missing.status, 404);
  });

  await test('local responses keep CSP and Referrer-Policy', async () => {
    const response = await request(server.port, '/', { Host: '127.0.0.1:' + server.port });
    assert.equal(response.status, 200);
    assert.equal(String(response.headers['referrer-policy']), 'no-referrer');
    assert.match(String(response.headers['content-security-policy']), /frame-ancestors 'none'/);
    assert.match(String(response.headers['content-security-policy']), /default-src 'none'/);
    assert.equal(response.headers['x-content-type-options'], 'nosniff');
  });

  await test('static assets use ETag and 304 caching', async () => {
    const host = { Host: '127.0.0.1:' + server.port };
    const first = await request(server.port, '/src/fonts/cinzel.css', host);
    assert.equal(first.status, 200);
    assert.ok(first.headers.etag);
    assert.equal(first.headers['cache-control'], 'no-cache');
    const second = await request(server.port, '/src/fonts/cinzel.css', { ...host, 'If-None-Match': first.headers.etag });
    assert.equal(second.status, 304);
    const font = await request(server.port, '/src/fonts/files/cinzel-latin-wght-normal.woff2', host);
    assert.equal(font.status, 200);
    assert.equal(font.headers['cache-control'], 'public, max-age=3600');
    const icon = await request(server.port, '/src/icons/menu.svg', host);
    assert.equal(icon.status, 200);
    assert.equal(icon.headers['cache-control'], 'public, max-age=3600');
    const favicon = await request(server.port, '/build/favicon.png', host);
    assert.equal(favicon.status, 200);
    assert.equal(favicon.headers['cache-control'], 'public, max-age=3600');
  });
} finally {
  await server.close();
}

await test('PNG data URLs are validated and size-bounded', () => {
  assert.equal(decodePngDataUrl(TINY_PNG_URL).ok, true);
  const fourByteFake = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.from('not-png')]);
  assert.equal(decodePngDataUrl('data:image/png;base64,' + fourByteFake.toString('base64')).ok, false);
  assert.equal(decodePngDataUrl('data:image/jpeg;base64,aaaa').ok, false);
  assert.equal(decodePngDataUrl('https://example/x.png').ok, false);
  assert.equal(decodePngDataUrl('data:image/png;base64,@@@@').ok, false);
  const huge = 'data:image/png;base64,' + Buffer.alloc(MAX_PNG_BYTES + 32, 1).toString('base64');
  const oversized = decodePngDataUrl(huge);
  assert.equal(oversized.ok, false);
  assert.equal(oversized.error, 'size');
  assert.equal(sanitizeDefaultName('../evil.png'), 'evil.png');
  assert.equal(sanitizeDefaultName('..\\evil.png'), 'evil.png');
  assert.equal(sanitizeDefaultName('card'), 'card.png');
});

function trustedSenderEvent(url, extras = {}) {
  const frame = {
    url,
    isDestroyed: extras.destroyed ? () => true : () => false
  };
  const mainFrame = extras.subframe ? { url, isDestroyed: () => false } : frame;
  const sender = extras.sender || { mainFrame };
  return {
    senderFrame: extras.nullFrame ? null : frame,
    sender
  };
}

await test('IPC sender origin must be the local server', () => {
  assert.equal(isTrustedSenderUrl('http://127.0.0.1:5500/', 5500), true);
  assert.equal(isTrustedSenderUrl('http://127.0.0.1:5500/index.html', 5500), true);
  assert.equal(isTrustedSenderUrl('http://127.0.0.1:5501/', 5500), false);
  assert.equal(isTrustedSenderUrl('http://localhost:5500/', 5500), false);
  assert.equal(isTrustedSenderUrl('https://gumakulka.github.io/genshin-build-card/', 5500), false);
  const trusted = trustedSenderEvent('http://127.0.0.1:5500/');
  assert.equal(isTrustedSender(trusted, 5500), true);
  assert.equal(isTrustedSender(trustedSenderEvent('https://evil.example/'), 5500), false);
  assert.equal(isTrustedSender({}, 5500), false);
  assert.equal(isTrustedSender(trustedSenderEvent('http://127.0.0.1:5500/', { nullFrame: true }), 5500), false);
  assert.equal(isTrustedSender(trustedSenderEvent('http://127.0.0.1:5500/', { destroyed: true }), 5500), false);
  assert.equal(isTrustedSender(trustedSenderEvent('http://127.0.0.1:5500/', { subframe: true }), 5500), false);
  const mainWindow = { webContents: trusted.sender, isDestroyed: () => false };
  assert.equal(isTrustedSender(trusted, 5500, mainWindow), true);
  assert.equal(isTrustedSender(trusted, 5500, { webContents: {}, isDestroyed: () => false }), false);
  assert.equal(isTrustedSender(trusted, 5500, { webContents: trusted.sender, isDestroyed: () => true }), false);
});

await test('desktop prefs sanitization keeps a strict schema', () => {
  const clean = sanitizePrefs({
    minimizeToTray: true,
    globalShortcut: 'yes',
    autoRefreshUid: true,
    goodWatchDir: 'C:/exports',
    screenshotWatchDir: 12,
    extra: true
  }, DEFAULT_PREFS);
  assert.equal(clean.minimizeToTray, true);
  assert.equal(clean.globalShortcut, true);
  assert.equal(clean.autoRefreshUid, true);
  assert.equal(clean.goodWatchDir, 'C:/exports');
  assert.equal(clean.screenshotWatchDir, null);
  assert.equal(Object.prototype.hasOwnProperty.call(clean, 'extra'), false);
  const cleared = sanitizePrefs({ goodWatchDir: null }, clean);
  assert.equal(cleared.goodWatchDir, null);
});

await test('renderer set-prefs ignores watch directories and keeps boolean keys', () => {
  const patch = sanitizeRendererPrefs({
    minimizeToTray: true,
    globalShortcut: false,
    autoRefreshUid: true,
    goodWatchDir: 'C:/secret',
    screenshotWatchDir: 'C:/shots',
    extra: true
  });
  assert.deepEqual(patch, {
    minimizeToTray: true,
    globalShortcut: false,
    autoRefreshUid: true
  });
  const merged = sanitizePrefs(patch, { ...DEFAULT_PREFS, goodWatchDir: 'C:/exports', screenshotWatchDir: 'C:/shots' });
  assert.equal(merged.minimizeToTray, true);
  assert.equal(merged.globalShortcut, false);
  assert.equal(merged.autoRefreshUid, true);
  assert.equal(merged.goodWatchDir, 'C:/exports');
  assert.equal(merged.screenshotWatchDir, 'C:/shots');
  const ipcSource = readFileSync(resolve(root, 'desktop/ipc.js'), 'utf8');
  assert.equal(ipcSource.includes("handle('gbc:set-prefs', async (_event, patch) => deps.setPrefs(sanitizeRendererPrefs(patch)));"), true);
});

await test('savePrefs returns save_failed without leaking filesystem paths', () => {
  const dir = mkdtempSync(join(tmpdir(), 'gbc-prefs-'));
  try {
    const blocker = join(dir, 'not-a-dir');
    writeFileSync(blocker, 'x');
    const failed = savePrefs(blocker, DEFAULT_PREFS);
    assert.deepEqual(failed, { ok: false, error: 'save_failed' });
    assert.equal(JSON.stringify(failed).includes(blocker), false);
    const saved = savePrefs(dir, { ...DEFAULT_PREFS, minimizeToTray: true, goodWatchDir: dir });
    assert.equal(saved.minimizeToTray, true);
    assert.equal(saved.goodWatchDir, dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

await test('GOOD JSON schema validation and summary extraction', () => {
  const good = {
    format: 'GOOD',
    version: 2,
    source: 'InventoryKamera',
    characters: [{ key: 'Furina' }],
    artifacts: [{}, {}],
    weapons: [{}],
    materials: { Mora: 1, Dust: 2 }
  };
  assert.equal(validateGoodData(good).ok, true);
  assert.equal(validateGoodData({ format: 'OTHER', version: 1 }).ok, false);
  assert.equal(validateGoodData({ format: 'GOOD', version: 9 }).ok, false);
  const parsed = parseGoodText(JSON.stringify(good), 'export.json', 123);
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.summary, {
    version: 2,
    source: 'InventoryKamera',
    characterCount: 1,
    artifactCount: 2,
    weaponCount: 1,
    materialCount: 2,
    timestamp: 123,
    filename: 'export.json'
  });
  assert.equal(parseGoodText('{', 'bad.json').ok, false);
  assert.equal(parseGoodText(JSON.stringify({ format: 'GOOD', version: 1 }), 'v1.json').ok, true);
  assert.equal(summarizeGood({ format: 'GOOD', version: '3', characters: [] }, 'x.json', 1).version, 3);
});

await test('oversized and invalid GOOD files are rejected', () => {
  const dir = mkdtempSync(join(tmpdir(), 'gbc-good-'));
  try {
    const validPath = join(dir, 'ok.json');
    writeFileSync(validPath, JSON.stringify({ format: 'GOOD', version: 1, artifacts: [] }));
    assert.equal(readGoodFile(validPath).ok, true);
    const invalidPath = join(dir, 'bad.json');
    writeFileSync(invalidPath, '{"format":"NOPE"}');
    assert.equal(readGoodFile(invalidPath).ok, false);
    const hugePath = join(dir, 'huge.json');
    writeFileSync(hugePath, 'x'.repeat(GOOD_MAX_BYTES + 10));
    const huge = readGoodFile(hugePath);
    assert.equal(huge.ok, false);
    assert.equal(huge.error, 'size');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function paddedGoodJson(size) {
  const prefix = '{"format":"GOOD","version":2,"source":"';
  const suffix = '","artifacts":[]}';
  const pad = Math.max(0, size - prefix.length - suffix.length);
  return prefix + 'a'.repeat(pad) + suffix;
}

await test('watcher skips symlink JSON files and respects the per-scan byte cap', () => {
  const outside = mkdtempSync(join(tmpdir(), 'gbc-good-out-'));
  const watch = mkdtempSync(join(tmpdir(), 'gbc-good-watch-'));
  try {
    const secret = join(outside, 'secret.json');
    writeFileSync(secret, JSON.stringify({ format: 'GOOD', version: 2, artifacts: [{ leaked: true }] }));
    symlinkSync(secret, join(watch, 'link.json'));
    const realPath = join(watch, 'real.json');
    writeFileSync(realPath, JSON.stringify({ format: 'GOOD', version: 2, source: 'watch', artifacts: [] }));
    const skipped = readGoodFile(join(watch, 'link.json'), watch);
    assert.equal(skipped.ok, false);
    const listed = listGoodSummaries(watch);
    assert.equal(listed.length, 1);
    assert.equal(listed[0].filename, 'real.json');
    assert.equal(listed[0].source, 'watch');
  } finally {
    rmSync(outside, { recursive: true, force: true });
    rmSync(watch, { recursive: true, force: true });
  }

  const capDir = mkdtempSync(join(tmpdir(), 'gbc-good-cap-'));
  try {
    const fileSize = Math.floor(3.5 * 1024 * 1024);
    assert.ok(fileSize <= GOOD_MAX_BYTES);
    assert.ok(fileSize * 5 <= GOOD_SCAN_MAX_BYTES);
    assert.ok(fileSize * 6 > GOOD_SCAN_MAX_BYTES);
    for (let index = 1; index <= 6; index += 1) {
      writeFileSync(join(capDir, String(index).padStart(2, '0') + '.json'), paddedGoodJson(fileSize));
    }
    const capped = listGoodSummaries(capDir);
    assert.ok(capped.length < 6, 'scan should stop before reading every oversized folder');
    assert.ok(capped.length >= 1);
    assert.ok(capped.length * fileSize <= GOOD_SCAN_MAX_BYTES);
  } finally {
    rmSync(capDir, { recursive: true, force: true });
  }
});

await test('desktop.js is a no-op without window.gbcDesktop', () => {
  const source = readFileSync(resolve(root, 'src/js/features/desktop.js'), 'utf8');
  assert.match(source, /if \(!window\.gbcDesktop\) return;/);
  const appended = [];
  const context = {
    window: {},
    document: {
      readyState: 'complete',
      body: { append: (node) => appended.push(node), classList: { toggle() {} } },
      querySelector: () => null,
      getElementById: () => null,
      addEventListener() {},
      createElement: () => {
        throw new Error('desktop.js should not touch the DOM on the web');
      }
    },
    console
  };
  vm.runInNewContext(source, context);
  assert.equal(appended.length, 0);
  assert.equal(context.window.gbcDesktop, undefined);
});

console.log('Passed ' + passed + ' desktop regression tests.');
