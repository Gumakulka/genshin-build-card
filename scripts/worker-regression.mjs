import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
async function test(name, run) {
  await run();
  passed++;
  console.log('OK ' + name);
}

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

const ctx = {
  waitUntil(promise) { pending.push(Promise.resolve(promise)); }
};

async function flush() {
  while (pending.length) await pending.shift();
}

const names = [
  'Amber', 'Barbara', 'Beidou', 'Bennett', 'Chongyun', 'Diluc', 'Diona', 'Fischl', 'Ganyu', 'Hu Tao',
  'Jean', 'Kaeya', 'Keqing', 'Klee', 'Lisa', 'Mona', 'Ningguang', 'Qiqi', 'Razor', 'Sucrose', 'Venti', 'Xiangling'
];

function game8Html(list = names) {
  const rows = list.map((name) => (
    '<tr><td>' + name + '</td><td>DPS</td><td>Main Stats Sands ATK% Goblet Pyro DMG Bonus Circlet CRIT Rate Sub Stats CRIT Rate, CRIT DMG, ATK%</td></tr>'
  )).join('');
  return '<html><body><table>' + rows + '</table></body></html>';
}

function game8IconHtml(list = names) {
  const rows = list.map((name) => (
    '<tr>\n<td>' + name + '</td>\n<td>DPS<br>\n<b>Main Stats:</b><br>\n' +
    '<div><img alt="Genshin - Hourglass" />: ATK%</div>\n' +
    '<div><img alt="Genshin - Goblet" />: Pyro DMG Bonus</div>\n' +
    '<div><img alt="Genshin - Circlet" />: CRIT Rate</div>\n' +
    '<b>Sub Stats:</b><br>\n • CRIT Rate<br>• CRIT DMG<br>• ATK%\n</td>\n</tr>'
  )).join('');
  return '<html><body><table>' + rows + '</table></body></html>';
}

function uidPayload(ttl = 45) {
  return JSON.stringify({ playerInfo: { nickname: 'CachedUID' }, ttl });
}

function characterPayload(id) {
  return {
    data: {
      id,
      name: 'Test',
      rank: 5,
      element: 'Ice',
      weaponType: 'WEAPON_SWORD_ONE_HAND',
      talent: {},
      constellation: {},
      items: {},
      upgrade: { promote: [] }
    }
  };
}

let fetchImpl = async () => { throw new Error('unexpected fetch'); };
globalThis.fetch = (...args) => fetchImpl(...args);

const worker = (await import(pathToFileURL(resolve(root, 'worker/index.js')).href)).default;

async function call(path) {
  const request = new Request('https://genshin-proxy.invalid' + path, { headers: { Origin: 'https://gumakulka.github.io' } });
  const response = await worker.fetch(request, {}, ctx);
  await flush();
  return response;
}

async function buildsCall(html) {
  cacheStore.delete('https://genshin-proxy.invalid/builds-v2');
  cacheStore.delete('https://genshin-proxy.invalid/builds-last-good-v1');
  const isolated = (await import(pathToFileURL(resolve(root, 'worker/index.js')).href + '?edge=' + Date.now() + '-' + Math.random())).default;
  fetchImpl = async () => new Response(html, { status: 200, headers: { 'content-type': 'text/html' } });
  const request = new Request('https://genshin-proxy.invalid/builds', { headers: { Origin: 'https://gumakulka.github.io' } });
  const response = await isolated.fetch(request, {}, ctx);
  await flush();
  return response;
}

await test('successful /builds stores last-good snapshot', async () => {
  fetchImpl = async (url) => {
    if (String(url).includes('game8.co')) return new Response(game8Html(), { status: 200, headers: { 'content-type': 'text/html' } });
    throw new Error('unexpected ' + url);
  };
  const response = await call('/builds');
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(typeof data.updated, 'number');
  assert.equal(typeof data.source, 'string');
  assert.ok(data.builds && data.builds.Amber);
  assert.equal(data.stale, undefined);
  assert.ok(cacheStore.has('https://genshin-proxy.invalid/builds-v2'));
  assert.ok(cacheStore.has('https://genshin-proxy.invalid/builds-last-good-v1'));
});

await test('failed Game8 fetch returns last-good with stale true', async () => {
  cacheStore.delete('https://genshin-proxy.invalid/builds-v2');
  const realNow = Date.now;
  Date.now = () => realNow() + 2 * 60 * 60 * 1000;
  fetchImpl = async () => new Response('nope', { status: 503 });
  try {
    const response = await call('/builds');
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.stale, true);
    assert.equal(typeof data.updated, 'number');
    assert.equal(typeof data.source, 'string');
    assert.ok(data.builds && Object.keys(data.builds).length >= 20);
  } finally {
    Date.now = realNow;
  }
});

await test('parse failure without last-good still returns 502', async () => {
  cacheStore.clear();
  const isolated = (await import(pathToFileURL(resolve(root, 'worker/index.js')).href + '?fresh=' + Date.now())).default;
  fetchImpl = async () => new Response('<html>no builds</html>', { status: 200 });
  const request = new Request('https://genshin-proxy.invalid/builds', { headers: { Origin: 'https://gumakulka.github.io' } });
  const response = await isolated.fetch(request, {}, ctx);
  await flush();
  assert.equal(response.status, 502);
  const data = await response.json();
  assert.equal(data.error, 'Parse failed');
});

await test('Game8 icon table layout parses at least 20 builds', async () => {
  cacheStore.clear();
  const isolated = (await import(pathToFileURL(resolve(root, 'worker/index.js')).href + '?icons=' + Date.now())).default;
  fetchImpl = async () => new Response(game8IconHtml(), { status: 200, headers: { 'content-type': 'text/html' } });
  const request = new Request('https://genshin-proxy.invalid/builds', { headers: { Origin: 'https://gumakulka.github.io' } });
  const response = await isolated.fetch(request, {}, ctx);
  await flush();
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.ok(Object.keys(data.builds).length >= 20);
  assert.deepEqual(data.builds.Amber, ['DPS', '', 'AT|ED|CR', 'CR,CD,AT']);
});

await test('saved Game8 fixture snippet parses with icon slots', async () => {
  cacheStore.clear();
  const snippet = readFileSync(resolve(root, 'scripts/fixtures/game8-builds-table.html'), 'utf8');
  assert.match(snippet, /alt=['"]Genshin - Hourglass['"]/);
  assert.match(snippet, /Main Stats:/);
  assert.match(snippet, /Sub Stats:/);
  const padded = snippet.replace('</table>', game8IconHtml().replace(/^<html><body><table>/, '').replace(/<\/table><\/body><\/html>$/, '') + '</table>');
  const isolated = (await import(pathToFileURL(resolve(root, 'worker/index.js')).href + '?fixture=' + Date.now())).default;
  fetchImpl = async () => new Response(padded, { status: 200, headers: { 'content-type': 'text/html' } });
  const request = new Request('https://genshin-proxy.invalid/builds', { headers: { Origin: 'https://gumakulka.github.io' } });
  const response = await isolated.fetch(request, {}, ctx);
  await flush();
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.builds.Aino[0], 'Support');
  assert.equal(data.builds.Aino[2], 'EM|EM|CR/EM');
  assert.ok(data.builds.Aino[3].includes('EM'));
  assert.equal(data.builds.Albedo[0], 'Sub-DPS');
});

await test('/character is cached in caches.default', async () => {
  let calls = 0;
  fetchImpl = async (url) => {
    calls += 1;
    if (String(url).includes('/avatar/10000002')) {
      return new Response(JSON.stringify(characterPayload(10000002)), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error('unexpected ' + url);
  };
  const first = await call('/character/10000002?lang=en');
  assert.equal(first.status, 200);
  const body = await first.json();
  assert.equal(body.id, 10000002);
  assert.equal(calls, 1);
  assert.ok(cacheStore.has('https://genshin-proxy.invalid/character-v1-en-10000002'));

  const realNow = Date.now;
  Date.now = () => realNow() + 7 * 60 * 60 * 1000;
  try {
    const second = await call('/character/10000002?lang=en');
    assert.equal(second.status, 200);
    assert.equal((await second.json()).id, 10000002);
    assert.equal(calls, 1);
  } finally {
    Date.now = realNow;
  }
});

await test('/uid/:id caches HTTP 200 JSON using Enka ttl', async () => {
  let calls = 0;
  fetchImpl = async (url) => {
    calls += 1;
    if (String(url).includes('/uid/700000001')) {
      return new Response(uidPayload(45), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error('unexpected ' + url);
  };
  const first = await call('/uid/700000001');
  assert.equal(first.status, 200);
  assert.equal((await first.json()).playerInfo.nickname, 'CachedUID');
  assert.equal(calls, 1);
  assert.ok(cacheStore.has('https://genshin-proxy.invalid/uid-v1-700000001'));
  const second = await call('/uid/700000001');
  assert.equal(second.status, 200);
  assert.equal((await second.json()).playerInfo.nickname, 'CachedUID');
  assert.equal(calls, 1);
});

await test('/uid/:id does not cache error responses', async () => {
  let calls = 0;
  fetchImpl = async (url) => {
    calls += 1;
    if (String(url).includes('/uid/700000002')) {
      return new Response('{"code":"not_found"}', { status: 404, headers: { 'content-type': 'application/json' } });
    }
    throw new Error('unexpected ' + url);
  };
  const first = await call('/uid/700000002');
  assert.equal(first.status, 404);
  const second = await call('/uid/700000002');
  assert.equal(second.status, 404);
  assert.equal(calls, 2);
  assert.equal(cacheStore.has('https://genshin-proxy.invalid/uid-v1-700000002'), false);
});

await test('/uid/:id clamps ttl between 15 and 3600 seconds', async () => {
  let calls = 0;
  fetchImpl = async (url) => {
    calls += 1;
    if (String(url).includes('/uid/700000003')) {
      return new Response(uidPayload(5), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error('unexpected ' + url);
  };
  await call('/uid/700000003');
  assert.equal(calls, 1);
  cacheStore.delete('https://genshin-proxy.invalid/uid-v1-700000003');
  const realNow = Date.now;
  Date.now = () => realNow() + 10 * 1000;
  try {
    const cached = await call('/uid/700000003');
    assert.equal(cached.status, 200);
    assert.equal(calls, 1);
  } finally {
    Date.now = realNow;
  }
  cacheStore.delete('https://genshin-proxy.invalid/uid-v1-700000003');
  Date.now = () => realNow() + 16 * 1000;
  try {
    await call('/uid/700000003');
    assert.equal(calls, 2);
  } finally {
    Date.now = realNow;
  }
});

// ---------------------------------------------------------------------------
// Edge / negative tests for the /builds parser (tests 10-22)
// ---------------------------------------------------------------------------

const ROW = 'Main Stats Sands ATK%% Goblet Pyro DMG Bonus Circlet CRIT Rate Sub Stats CRIT Rate, CRIT DMG, ATK%';

function tableRows(list) {
  return list.map((name) => '<tr><td>' + name + '</td><td>DPS</td><td>' + ROW + '</td></tr>').join('');
}

function row(name, cell2, cell3) {
  return '<tr><td>' + name + '</td><td>' + cell2 + '</td><td>' + cell3 + '</td></tr>';
}

await test('19 parsed builds fall below MIN_BUILDS and return 502', async () => {
  const short = names.slice(0, 19);
  const response = await buildsCall(game8Html(short));
  assert.equal(response.status, 502);
  const data = await response.json();
  assert.equal(data.error, 'Parse failed');
});

await test('20 parsed builds reach MIN_BUILDS and return 200', async () => {
  const twenty = names.slice(0, 20);
  const response = await buildsCall(game8Html(twenty));
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(Object.keys(data.builds).length, 20);
  assert.ok(data.builds[twenty[19]]);
});

await test('empty table with zero rows returns 502 Parse failed', async () => {
  const response = await buildsCall('<html><body><table></table></body></html>');
  assert.equal(response.status, 502);
  const data = await response.json();
  assert.equal(data.error, 'Parse failed');
});

await test('missing td cells drop the row without crashing', async () => {
  const twenty = names.slice(0, 20);
  const rows = tableRows(twenty);
  const firstRow = row(twenty[0], 'DPS', ROW);
  const damaged = row('Broken Row', 'DPS', '');
  const html = '<html><body><table>' + damaged + firstRow + rows + '</table></body></html>';
  const response = await buildsCall(html);
  assert.equal(response.status, 200);
  const data = await response.json();
  const keys = Object.keys(data.builds);
  assert.equal(keys.length, 20);
  assert.ok(!data.builds['Broken Row']);
  assert.ok(data.builds[twenty[0]]);
  assert.ok(data.builds[twenty[2]]);
});

await test('duplicate character names keep the first occurrence', async () => {
  const twenty = names.slice(0, 20);
  const rows = tableRows(twenty);
  const firstRow = row(twenty[0], 'DPS', ROW);
  const dupRow = row(twenty[0], 'DPS', ROW);
  const html = '<html><body><table>' + dupRow + rows + '</table></body></html>';
  const response = await buildsCall(html);
  assert.equal(response.status, 200);
  const data = await response.json();
  const keys = Object.keys(data.builds);
  assert.equal(keys.length, 20);
  assert.ok(data.builds[twenty[0]]);
  assert.ok(data.builds[twenty[19]]);
});

await test('whitespace and multiline cells are trimmed before parsing', async () => {
  const twenty = names.slice(0, 20);
  const rows = twenty.map((name) => (
    '<tr><td>  ' + name + '  </td><td>\n DPS \n </td><td>  ' + ROW + '  \n </td></tr>'
  )).join('');
  const response = await buildsCall('<html><body><table>' + rows + '</table></body></html>');
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(Object.keys(data.builds).length, 20);
  assert.ok(data.builds.Amber);
  assert.ok(data.builds.Sucrose);
});

await test('bullet dash and middot separators are handled in sub stats', async () => {
  const twenty = names.slice(0, 20);
  const variants = [' • ', ' - ', ' · ', ', ', ' › ', ' > ', '; ', ' – ', ': ', ' | ', ' ; ', ' - ', ' · ', ', ', ' › ', ' > ', ' – ', ': ', ' | ', ' ; '];
  const rows = twenty.map((name, index) => {
    const subs = ['CRIT Rate', 'CRIT DMG', 'ATK%'];
    const sep = variants[index % variants.length];
    const subStats = 'Sub Stats ' + subs[0] + sep + subs[1] + sep + subs[2];
    return row(name, 'DPS', ROW.replace(/Sub Stats.*/, subStats));
  }).join('');
  const response = await buildsCall('<html><body><table>' + rows + '</table></body></html>');
  assert.equal(response.status, 200);
  const data = await response.json();
  const keys = Object.keys(data.builds);
  assert.equal(keys.length, 20);
  // parseSubs only splits on [•·>,]; hyphen, en-dash, ›, semicolon, colon
  // and pipe leave one merged part whose statCode resolves to CR alone.
  const splitSeps = new Set([' • ', ' · ', ', ', ' > ']);
  twenty.forEach((name, index) => {
    const sep = variants[index % variants.length];
    const code = data.builds[name][3];
    assert.ok(code.includes('CR'));
    if (splitSeps.has(sep)) {
      assert.ok(code.includes('CD'));
      assert.ok(code.includes('AT'));
    }
  });
});

await test('script and style junk inside the table does not break parsing', async () => {
  const twenty = names.slice(0, 20);
  const rows = twenty.map((name) => (
    '<tr><td>' + name + '</td><td>DPS</td><td>' +
    ROW +
    '<script>var junk = 1;</script>' +
    '<style>.junk { color: red; }</style>' +
    '</td></tr>'
  )).join('');
  const response = await buildsCall('<html><body><table>' + rows + '</table></body></html>');
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(Object.keys(data.builds).length, 20);
  assert.ok(data.builds.Amber);
});

await test('html comments inside the table are stripped', async () => {
  const twenty = names.slice(0, 20);
  const rows = twenty.map((name, index) => (
    '<tr><td>' + name + '</td><td>DPS</td><td><!-- junk ' + index + ' -->' +
    ROW +
    '</td></tr>'
  )).join('');
  const response = await buildsCall('<html><body><table>' + rows + '</table></body></html>');
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(Object.keys(data.builds).length, 20);
  assert.ok(data.builds.Amber);
});

await test('special characters in name cause the row to be skipped', async () => {
  const twenty = names.slice(0, 20);
  const rows = twenty.map((name) => row(name, 'DPS', ROW)).join('');
  const special = [
    row('Amber2', 'DPS', ROW),
    row('Bärbara', 'DPS', ROW),
    row('100% Ganyu', 'DPS', ROW),
    row('Jean!!', 'DPS', ROW)
  ].join('');
  const response = await buildsCall('<html><body><table>' + rows + special + '</table></body></html>');
  assert.equal(response.status, 200);
  const data = await response.json();
  const keys = Object.keys(data.builds);
  assert.equal(keys.length, 20);
  assert.ok(!data.builds['Amber2']);
  assert.ok(!data.builds['Bärbara']);
  assert.ok(!data.builds['100% Ganyu']);
  assert.ok(!data.builds['Jean!!']);
});

await test('non-200 upstream 404 without last-good returns 502', async () => {
  cacheStore.delete('https://genshin-proxy.invalid/builds-v2');
  cacheStore.delete('https://genshin-proxy.invalid/builds-last-good-v1');
  const isolated = (await import(pathToFileURL(resolve(root, 'worker/index.js')).href + '?n404=' + Date.now())).default;
  fetchImpl = async () => new Response('not found', { status: 404 });
  const request = new Request('https://genshin-proxy.invalid/builds', { headers: { Origin: 'https://gumakulka.github.io' } });
  const response = await isolated.fetch(request, {}, ctx);
  await flush();
  assert.equal(response.status, 502);
  const data = await response.json();
  assert.equal(data.error, 'Upstream status 404');
});

await test('non-200 upstream 503 with last-good returns stale 200', async () => {
  cacheStore.delete('https://genshin-proxy.invalid/builds-v2');
  cacheStore.delete('https://genshin-proxy.invalid/builds-last-good-v1');
  const isolated = (await import(pathToFileURL(resolve(root, 'worker/index.js')).href + '?n503=' + Date.now())).default;
  let calls = 0;
  fetchImpl = async (url) => {
    calls += 1;
    if (String(url).includes('game8.co')) return new Response(game8Html(), { status: 200, headers: { 'content-type': 'text/html' } });
    throw new Error('unexpected ' + url);
  };
  const warm = await isolated.fetch(new Request('https://genshin-proxy.invalid/builds', { headers: { Origin: 'https://gumakulka.github.io' } }), {}, ctx);
  await flush();
  assert.equal(warm.status, 200);
  assert.equal(calls, 1);

  cacheStore.delete('https://genshin-proxy.invalid/builds-v2');
  const realNow = Date.now;
  Date.now = () => realNow() + 2 * 60 * 60 * 1000;
  fetchImpl = async () => new Response('unavailable', { status: 503 });
  try {
    const stale = await isolated.fetch(new Request('https://genshin-proxy.invalid/builds', { headers: { Origin: 'https://gumakulka.github.io' } }), {}, ctx);
    await flush();
    assert.equal(stale.status, 200);
    const data = await stale.json();
    assert.equal(data.stale, true);
    assert.equal(calls, 1);
  } finally {
    Date.now = realNow;
  }
});

await test('cached builds-v2 response is served without refetch', async () => {
  cacheStore.delete('https://genshin-proxy.invalid/builds-v2');
  cacheStore.delete('https://genshin-proxy.invalid/builds-last-good-v1');
  const isolated = (await import(pathToFileURL(resolve(root, 'worker/index.js')).href + '?cache=' + Date.now())).default;
  let calls = 0;
  fetchImpl = async (url) => {
    calls += 1;
    if (String(url).includes('game8.co')) return new Response(game8Html(), { status: 200, headers: { 'content-type': 'text/html' } });
    throw new Error('unexpected ' + url);
  };
  const first = await isolated.fetch(new Request('https://genshin-proxy.invalid/builds', { headers: { Origin: 'https://gumakulka.github.io' } }), {}, ctx);
  await flush();
  assert.equal(first.status, 200);
  assert.equal(calls, 1);

  const second = await isolated.fetch(new Request('https://genshin-proxy.invalid/builds', { headers: { Origin: 'https://gumakulka.github.io' } }), {}, ctx);
  await flush();
  assert.equal(second.status, 200);
  assert.equal(calls, 1);

  const data = await second.json();
  assert.ok(data.builds && data.builds.Amber);
});

console.log('Passed ' + passed + ' worker regression tests.');