/* Dane gracza: zapytania, ograniczony cache, tryb offline i historia konta. */
const FETCH_TIMEOUT_MS = 15000;
const MIN_TTL_S = 15;
const MAX_TTL_S = 3600;
const CACHE_KEEP = 10;
const CACHE_MIN_KEEP = 3;
const CACHE_INDEX = 'player-index';
const PLAYER_UID = /^\d{9}$/;
const inFlight = new Map();

function playerRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasPlayerInfo(data) {
  if (!playerRecord(data) || !playerRecord(data.playerInfo)) return false;
  const info = data.playerInfo;
  if (typeof info.nickname !== 'string' || info.nickname.length > PLAYER_NICK_MAX) return false;
  if (info.showAvatarInfoList !== undefined && (!Array.isArray(info.showAvatarInfoList) || !info.showAvatarInfoList.every((entry) => playerRecord(entry) && Number.isInteger(entry.avatarId)))) return false;
  if (data.avatarInfoList !== undefined) {
    if (!Array.isArray(data.avatarInfoList)) return false;
    for (const entry of data.avatarInfoList) {
      if (!playerRecord(entry) || !Number.isInteger(entry.avatarId)) return false;
      if (entry.equipList !== undefined && (!Array.isArray(entry.equipList) || !entry.equipList.every((item) => playerRecord(item) && playerRecord(item.flat)))) return false;
    }
  }
  return true;
}

function playerRemove(key) {
  try { localStorage.removeItem(key); } catch (error) { /* Pamięć może być zablokowana. */ }
}

function cacheIndex() {
  return [...new Set(sanitizeList(loadJsonSetting(CACHE_INDEX, []), []).filter((uid) => typeof uid === 'string' && PLAYER_UID.test(uid)))];
}

function cacheDrop(list) {
  list.filter((uid) => typeof uid === 'string' && PLAYER_UID.test(uid)).forEach((uid) => {
    playerRemove('player-' + uid);
    playerRemove('offline-' + uid);
  });
}

function cacheTouch(uid) {
  if (!PLAYER_UID.test(String(uid))) return;
  const list = cacheIndex().filter((item) => item !== String(uid));
  list.unshift(String(uid));
  cacheDrop(list.splice(CACHE_KEEP));
  saveJsonSetting(CACHE_INDEX, list);
}

function cacheMigrate() {
  try {
    if (localStorage.getItem(CACHE_INDEX) !== null) return;
    const found = Object.create(null);
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i) || '';
      const match = /^(?:player|offline)-(\d{9})$/.exec(key);
      if (!match) continue;
      let stamp = 0;
      try {
        const item = JSON.parse(localStorage.getItem(key));
        stamp = Number(item && (item.savedAt || item.expires)) || 0;
      } catch (error) { stamp = 0; }
      found[match[1]] = Math.max(found[match[1]] || 0, stamp);
    }
    const ordered = Object.keys(found).sort((a, b) => found[b] - found[a]);
    cacheDrop(ordered.splice(CACHE_KEEP));
    saveJsonSetting(CACHE_INDEX, ordered);
  } catch (error) { /* Brak pamięci nie blokuje aplikacji. */ }
}

function storeEntry(uid, key, payload) {
  if (!PLAYER_UID.test(String(uid))) return;
  let text;
  try { text = JSON.stringify(payload); } catch (error) { return; }
  cacheTouch(uid);
  try { localStorage.setItem(key, text); return; } catch (error) { /* Jedna próba po sprzątaniu. */ }
  const list = cacheIndex();
  cacheDrop(list.splice(CACHE_MIN_KEEP));
  saveJsonSetting(CACHE_INDEX, list);
  try { localStorage.setItem(key, text); } catch (error) { /* Zapis jest opcjonalny. */ }
}

function readCacheEntry(uid) {
  try {
    const raw = localStorage.getItem('player-' + uid);
    if (!raw) return null;
    const cached = JSON.parse(raw);
    if (cached && Number.isFinite(cached.expires) && hasPlayerInfo(cached.data)) return cached;
  } catch (error) { /* Uszkodzony lub niedostępny cache. */ }
  return null;
}

function getCacheMeta(uid) {
  const empty = { valid: false, expiresAt: 0, remaining: 0 };
  if (!PLAYER_UID.test(String(uid))) return empty;
  const cached = readCacheEntry(uid);
  if (!cached) return empty;
  const remainingMs = cached.expires - Date.now();
  if (remainingMs <= 0) return empty;
  return { valid: true, expiresAt: cached.expires, remaining: Math.max(0, Math.ceil(remainingMs / 1000)) };
}

function getCache(uid) {
  const cached = readCacheEntry(uid);
  if (cached && Date.now() < cached.expires) {
    cacheTouch(uid);
    return cached.data;
  }
  playerRemove('player-' + uid);
  return null;
}

function setCache(uid, data) {
  const requested = Number(data.ttl);
  const seconds = Number.isFinite(requested) ? requested : 60;
  const ttl = Math.min(MAX_TTL_S, Math.max(MIN_TTL_S, seconds)) * 1000;
  storeEntry(uid, 'player-' + uid, { expires: Date.now() + ttl, data });
}

async function fetchPlayerNetwork(uid) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    let response;
    try {
      response = await fetch(WORKER_URL + uid, { signal: controller.signal, credentials: 'omit' });
    } catch (error) {
      error.network = true;
      throw error;
    }
    let data = null;
    try {
      data = await response.json();
    } catch (error) {
      if (!response.ok) {
        const failure = new Error(t('errors')[response.status] || t('generic') + response.status);
        failure.status = response.status;
        throw failure;
      }
      const failure = new Error(t('generic') + 'JSON');
      failure.network = true;
      throw failure;
    }
    if (!response.ok) {
      const code = data && typeof data === 'object' ? data.code : '';
      let message = t('errors')[response.status] || t('generic') + response.status;
      if (response.status === 404 && code === 'profile_unavailable') message = t('profileUnavailableError');
      if (response.status === 504 || code === 'upstream_timeout') message = t('errors')[504] || t('upstreamTimeout');
      const failure = new Error(message);
      failure.status = response.status;
      failure.code = code;
      throw failure;
    }
    if (!hasPlayerInfo(data)) throw new Error(t('generic') + 'data');
    setCache(uid, data);
    return data;
  } catch (error) {
    if (controller.signal.aborted) error.network = true;
    throw error;
  } finally { clearTimeout(timer); }
}

async function fetchPlayer(uid) {
  if (!PLAYER_UID.test(String(uid))) throw new Error(t('uidLength'));
  const key = String(uid);
  const cached = getCache(key);
  if (cached) return cached;
  if (inFlight.has(key)) return inFlight.get(key);
  const pending = fetchPlayerNetwork(key).finally(() => { inFlight.delete(key); });
  inFlight.set(key, pending);
  return pending;
}

function saveOffline(uid, data) {
  if (hasPlayerInfo(data)) storeEntry(uid, 'offline-' + uid, { savedAt: Date.now(), data });
}

function loadOffline(uid) {
  try {
    const raw = localStorage.getItem('offline-' + uid);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    return saved && Number.isFinite(saved.savedAt) && hasPlayerInfo(saved.data) ? saved : null;
  } catch (error) { return null; }
}

function snapshotOf(info) {
  return { t: Date.now(), level: info.level, worldLevel: info.worldLevel, achievements: info.finishAchievementNum, abyss: info.towerFloorIndex ? info.towerFloorIndex + '-' + info.towerLevelIndex : '-', stars: info.towerStarIndex || 0, characters: (info.showAvatarInfoList || []).length };
}

const HISTORY_MAX = 20;
const HISTORY_RAW_MAX = 20000;
const HISTORY_ABYSS = /^(?:-|\d{1,2}-\d{1,2})$/;

function sanitizeHistoryEntry(entry) {
  if (!playerRecord(entry)) return null;
  const t = readHistoryNumber(entry.t, 0, 1e15);
  const level = readHistoryNumber(entry.level, 0, 100);
  const worldLevel = readHistoryNumber(entry.worldLevel, 0, 20);
  const achievements = readHistoryNumber(entry.achievements, 0, 100000);
  const stars = readHistoryNumber(entry.stars, 0, 100);
  const characters = readHistoryNumber(entry.characters, 0, 200);
  if ([t, level, worldLevel, achievements, stars, characters].some((value) => value === null)) return null;
  let abyss = '-';
  if (typeof entry.abyss === 'string') abyss = entry.abyss.slice(0, 16);
  else if (typeof entry.abyss === 'number' && Number.isFinite(entry.abyss)) abyss = String(entry.abyss).slice(0, 16);
  if (!HISTORY_ABYSS.test(abyss) && abyss !== '-') abyss = '-';
  return { t, level, worldLevel, achievements, abyss, stars, characters };
}

function readHistoryNumber(value, min, max) {
  const parsed = typeof value === 'number' ? value : (typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null;
  return parsed;
}

function loadHistory(uid) {
  if (!PLAYER_UID.test(String(uid))) return [];
  try {
    const raw = localStorage.getItem('history-' + uid);
    if (!raw || raw.length > HISTORY_RAW_MAX) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizeHistoryEntry).filter(Boolean).slice(-HISTORY_MAX);
  } catch (error) {
    return [];
  }
}

function updateHistory(uid, info) {
  const key = 'history-' + uid;
  const list = loadHistory(uid);
  const current = snapshotOf(info);
  const previous = list.length ? list[list.length - 1] : null;
  const changes = [];
  if (previous) {
    [['adventureRank', 'level'], ['worldLevel', 'worldLevel'], ['achievements', 'achievements'], ['abyss', 'abyss'], ['stars', 'stars'], ['characters', 'characters']].forEach(([label, field]) => {
      if (previous[field] !== current[field]) changes.push({ label, from: previous[field], to: current[field] });
    });
  }
  if (!previous || changes.length) {
    list.push(current);
    saveJsonSetting(key, list.slice(-HISTORY_MAX));
  }
  return { previous, changes };
}

cacheMigrate();
