import assert from 'node:assert/strict';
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
  assert.ok(cacheStore.has('https://genshin-proxy.invalid/builds-v1'));
  assert.ok(cacheStore.has('https://genshin-proxy.invalid/builds-last-good-v1'));
});

await test('failed Game8 fetch returns last-good with stale true', async () => {
  cacheStore.delete('https://genshin-proxy.invalid/builds-v1');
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

console.log('Passed ' + passed + ' worker regression tests.');
