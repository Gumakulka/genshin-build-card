/* Aktualne buildy pobierane przez Worker ze strony Game8. Katalog src/js/data/builds.js zostaje źródłem podstawowym.
   Overlay z sieci jest opcjonalny: gdy Worker nie odpowie albo dane są podejrzane, UI korzysta wyłącznie z katalogu.
   Dane z sieci są sprawdzane przed użyciem i trafiają do interfejsu tylko przez textContent. Ładowany po hub.js. */
const HUB_LIVE_URL = 'https://genshin-proxy.klaun970.workers.dev/builds';
const HUB_LIVE_KEY = 'builds-live';
const HUB_LIVE_TTL = 24 * 60 * 60 * 1000;
const HUB_LIVE_MIN = 20;
const HUB_LIVE_TOKEN = /^(AT|HP|DF|EM|ER|CR|CD|HB|ED|PD|AF|HF|DFF)$/;
const hubLive = { updated: null };

function hubLiveValid(name, entry) {
  if (!/^[A-Za-z][A-Za-z' .-]{1,39}$/.test(name) || !Array.isArray(entry) || entry.length !== 4) return false;
  const [role, sets, mains, subs] = entry;
  if (!Object.prototype.hasOwnProperty.call(HUB_ROLES, role)) return false;
  if (typeof sets !== 'string' || sets.length > 140) return false;
  if (typeof mains !== 'string' || typeof subs !== 'string' || !subs) return false;
  const slots = mains.split('|');
  if (slots.length !== 3) return false;
  const mainsOk = slots.every((slot) => slot.split('/').every((token) => HUB_LIVE_TOKEN.test(token)));
  return mainsOk && subs.split(',').every((token) => HUB_LIVE_TOKEN.test(token));
}

function hubLiveSets(label) {
  const text = String(label || '').trim();
  if (!text) return [];
  if (text.includes('+')) {
    return text.split('+').map((part) => {
      const match = /^(.*?)\s*\((\d)\)\s*$/.exec(part.trim());
      return match ? { name: match[1].trim(), pieces: Number(match[2]) } : { name: part.trim(), pieces: 2 };
    }).filter((item) => item.name);
  }
  return [{ name: text.replace(/\s*\(\d\)\s*$/, ''), pieces: 4 }];
}

function hubLiveToBuild(entry, previous) {
  const [role, sets, mains, subs] = entry;
  const [sands, goblet, circlet] = mains.split('|');
  return {
    id: previous && previous.id ? previous.id : 'live',
    role: previous && previous.role ? previous.role : role,
    category: role,
    weapon: previous && previous.weapon ? previous.weapon : '',
    sets: hubLiveSets(sets),
    sands: sands.split('/').filter(Boolean),
    goblet: goblet.split('/').filter(Boolean),
    circlet: circlet.split('/').filter(Boolean),
    substats: subs.split(',').filter(Boolean)
  };
}

function hubLiveFindEntry(name) {
  if (!catalogueReady()) return null;
  const mapped = BUILD_CATALOGUE.byName[name];
  if (mapped && mapped.type === 'character') return BUILD_CATALOGUE.characters[String(mapped.avatarId)] || null;
  if (mapped && mapped.type === 'traveler') return BUILD_CATALOGUE.travelers[mapped.element] || null;
  const key = Object.keys(BUILD_CATALOGUE.byName).find((candidate) => name === candidate || name.endsWith(' ' + candidate) || name.startsWith(candidate + ' '));
  if (!key) return null;
  const found = BUILD_CATALOGUE.byName[key];
  if (found.type === 'traveler') return BUILD_CATALOGUE.travelers[found.element] || null;
  return BUILD_CATALOGUE.characters[String(found.avatarId)] || null;
}

function hubLiveMerge(builds) {
  const valid = Object.keys(builds).slice(0, 300).filter((name) => hubLiveValid(name, builds[name]));
  if (valid.length < HUB_LIVE_MIN) return 0;
  valid.forEach((name) => {
    HUB_BUILDS[name] = builds[name].slice();
    const entry = hubLiveFindEntry(name);
    if (!entry || !entry.builds || !entry.builds.length) return;
    entry.builds[0] = hubLiveToBuild(builds[name], entry.builds[0]);
  });
  return valid.length;
}

function hubLiveRefresh() {
  if (typeof hub !== 'undefined' && hub.open) hubRender();
  if (state.last && typeof renderDetail === 'function') renderDetail();
}

function hubLiveApply(data) {
  if (!data || typeof data !== 'object' || !data.builds || typeof data.builds !== 'object') return false;
  if (!hubLiveMerge(data.builds)) return false;
  hubLive.updated = typeof data.updated === 'number' ? data.updated : Date.now();
  hubLiveRefresh();
  return true;
}

async function hubLiveLoad() {
  const cached = loadJsonSetting(HUB_LIVE_KEY, null);
  const fresh = cached && typeof cached.savedAt === 'number' && Date.now() - cached.savedAt < HUB_LIVE_TTL;
  if (fresh && hubLiveApply(cached.data)) return;
  try {
    const response = await fetch(HUB_LIVE_URL, { credentials: 'omit' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    if (hubLiveApply(data)) saveJsonSetting(HUB_LIVE_KEY, { savedAt: Date.now(), data });
  } catch (error) {
    console.warn('Live builds unavailable, using the built-in catalogue.', error);
    if (cached && cached.data) hubLiveApply(cached.data);
  }
}

const hubStaticNote = hubSourceNote;
hubSourceNote = function () {
  const note = hubStaticNote();
  if (!hubLive.updated || !note.firstChild) return note;
  note.firstChild.textContent = hubText(
    'Katalog Game8 z opcjonalną aktualizacją ' + formatDate(hubLive.updated) + '. Pełny poradnik: ',
    'Game8 catalogue with an optional live update from ' + formatDate(hubLive.updated) + '. Full guide: '
  );
  return note;
};

hubLiveLoad();
