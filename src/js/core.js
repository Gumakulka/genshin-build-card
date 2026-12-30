/* Rdzeń: elementy strony, ustawienia w przeglądarce, stan aplikacji i tłumaczenia. */
const form = document.getElementById('uid-form');
const input = document.getElementById('uid-input');
const result = document.getElementById('result');
const hero = document.getElementById('hero');
const heroIcons = document.getElementById('hero-icons');
const recentBox = document.getElementById('recent');
const favoritesBox = document.getElementById('favorites');
const langButton = document.getElementById('lang-toggle');
const themeButton = document.getElementById('theme-toggle');
const languageHooks = [];

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const TARGET_KEYS = ['critRate', 'critDmg', 'er'];
const TARGET_OPTIONAL_KEYS = ['em', 'hp', 'atk', 'def'];
const TARGET_MIN = 0;
const TARGET_MAX = 9999;
const SETTING_PLAYER_UID = /^\d{9}$/;
const PLAYER_NICK_MAX = 60;
const RECENT_LIMIT = 5;
const FAVORITES_STORE_LIMIT = 200;
const JSON_SETTING_MAX = 500000;
const RV_STATS_MAX = 10;

const EXTERNAL_SAFE_PROTOCOL = 'https:';

function safeExternalUrl(url, hosts) {
  try {
    const parsed = new URL(String(url));
    if (parsed.protocol !== EXTERNAL_SAFE_PROTOCOL) return '';
    if (parsed.username || parsed.password) return '';
    if (!hosts.has(parsed.hostname.toLowerCase())) return '';
    return parsed.href;
  } catch (error) {
    return '';
  }
}

function isPlainRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasUnsafeKeys(value, depth) {
  if (value === null || typeof value !== 'object') return false;
  if ((depth || 0) > 6) return true;
  if (Array.isArray(value)) return value.some((item) => hasUnsafeKeys(item, (depth || 0) + 1));
  return Object.keys(value).some((key) => UNSAFE_KEYS.has(key) || hasUnsafeKeys(value[key], (depth || 0) + 1));
}

function sanitizeList(value, fallback) {
  return Array.isArray(value) ? value : fallback;
}

function readFiniteNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function sanitizePlayer(item) {
  if (!isPlainRecord(item)) return null;
  const uid = String(item.uid);
  if (!SETTING_PLAYER_UID.test(uid)) return null;
  let nickname = '';
  if (typeof item.nickname === 'string') nickname = item.nickname.slice(0, PLAYER_NICK_MAX);
  else if (typeof item.nickname === 'number' && Number.isFinite(item.nickname)) nickname = String(item.nickname).slice(0, PLAYER_NICK_MAX);
  return { uid, nickname };
}

function sanitizePlayers(value, limit) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const clean = [];
  const max = Number.isInteger(limit) && limit > 0 ? limit : FAVORITES_STORE_LIMIT;
  for (const item of value) {
    const entry = sanitizePlayer(item);
    if (!entry || seen.has(entry.uid)) continue;
    seen.add(entry.uid);
    clean.push(entry);
    if (clean.length >= max) break;
  }
  return clean;
}

function sanitizeObject(value) {
  if (!isPlainRecord(value)) return {};
  const clean = Object.create(null);
  Object.keys(value).forEach((key) => {
    if (UNSAFE_KEYS.has(key) || key.length > 40) return;
    clean[key] = value[key];
  });
  return clean;
}

function sanitizeTargets(value) {
  const clean = { critRate: DEFAULT_TARGETS.critRate, critDmg: DEFAULT_TARGETS.critDmg, er: DEFAULT_TARGETS.er };
  if (!isPlainRecord(value)) return clean;
  TARGET_KEYS.concat(TARGET_OPTIONAL_KEYS).forEach((key) => {
    if (!Object.prototype.hasOwnProperty.call(value, key)) return;
    const parsed = readFiniteNumber(value[key]);
    if (parsed === null || parsed < TARGET_MIN || parsed > TARGET_MAX) return;
    clean[key] = parsed;
  });
  return clean;
}

function sanitizeBuildPick(value) {
  const source = sanitizeObject(value);
  const clean = Object.create(null);
  Object.keys(source).slice(0, 200).forEach((key) => {
    if (!/^\d{1,12}:\d{0,12}$/.test(key)) return;
    const id = source[key];
    if (typeof id === 'string' && /^[A-Za-z0-9._:-]{1,80}$/.test(id)) clean[key] = id;
  });
  return clean;
}

function sanitizeRvStats(value) {
  if (!Array.isArray(value)) return DEFAULT_RV.slice();
  const allowed = new Set(Object.keys(MAX_ROLLS));
  const clean = [];
  value.forEach((item) => {
    if (typeof item !== 'string' || !allowed.has(item) || clean.includes(item) || clean.length >= RV_STATS_MAX) return;
    clean.push(item);
  });
  return clean;
}

function loadSetting(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback;
  } catch (error) {
    return fallback;
  }
}

function loadJsonSetting(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw || raw.length > JSON_SETTING_MAX) return fallback;
    return JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

function saveSetting(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.error(error);
  }
}

function saveJsonSetting(key, value) {
  saveSetting(key, JSON.stringify(value));
}

function removeKey(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error(error);
  }
}

const savedLang = loadSetting('lang', navigator.language && navigator.language.startsWith('pl') ? 'pl' : 'en');
const savedTheme = loadSetting('theme', window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

const state = {
  lang: Object.prototype.hasOwnProperty.call(TEXT, savedLang) ? savedLang : 'en',
  theme: savedTheme === 'light' ? 'light' : 'dark',
  targets: sanitizeTargets(loadJsonSetting('targets', {})),
  rvStats: sanitizeRvStats(loadJsonSetting('rvStats', DEFAULT_RV)),
  recent: sanitizePlayers(loadJsonSetting('recent', []), RECENT_LIMIT),
  favorites: sanitizePlayers(loadJsonSetting('favorites', []), FAVORITES_STORE_LIMIT),
  diff: null,
  offline: null,
  offlineReason: null,
  fromCache: false,
  cacheUid: null,
  last: null,
  selectedId: null,
  detailBox: null,
  compareBox: null
};

function t(key) {
  return TEXT[state.lang][key];
}

function propName(prop) {
  return PROP_NAMES[state.lang][prop] || prop;
}

/* Wskaźnik ładowania. Przy wyszukiwaniu gracza pod kółkiem widać też szkielet profilu i karty, przy krótkich ładowaniach tylko kółko. */
function loadingNode(text) {
  const box = document.createElement('div');
  box.className = 'loading loading-skeleton';
  box.setAttribute('role', 'status');

  const line = document.createElement('div');
  line.className = 'loading-line';
  const spinner = document.createElement('span');
  spinner.className = 'spinner';
  spinner.setAttribute('aria-hidden', 'true');
  line.append(spinner, document.createTextNode(text));
  box.append(line);

  if (text === t('loading')) {
    const skeleton = document.createElement('div');
    skeleton.className = 'skeleton';
    skeleton.setAttribute('aria-hidden', 'true');
    ['sk-profile', 'sk-row', 'sk-card'].forEach((name) => {
      const block = document.createElement('div');
      block.className = 'sk ' + name;
      skeleton.append(block);
    });
    box.append(skeleton);
  }
  return box;
}

function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined && text !== null) element.textContent = text;
  return element;
}

function applyTexts() {
  document.documentElement.lang = state.lang;
  document.documentElement.dataset.theme = state.theme;
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(node.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
    node.placeholder = t(node.dataset.i18nPlaceholder);
  });
  document.querySelectorAll('[data-i18n-title]').forEach((node) => {
    node.title = t(node.dataset.i18nTitle);
  });
  langButton.textContent = state.lang === 'pl' ? 'EN' : 'PL';
  themeButton.replaceChildren(icon(state.theme === 'dark' ? 'sun' : 'moon'));
  themeButton.setAttribute('aria-label', state.lang === 'pl' ? 'Zmień motyw' : 'Toggle theme');
  renderRecent();
  renderFavorites();
}
