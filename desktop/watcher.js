/* Bezpieczne obserwowanie folderów użytkownika: GOOD JSON i zrzuty ekranu. Bez ingerencji w proces gry. */
const fs = require('fs');
const path = require('path');

const GOOD_MAX_BYTES = 4 * 1024 * 1024;
const GOOD_SCAN_MAX_BYTES = 20 * 1024 * 1024;
const GOOD_VERSIONS = new Set([1, 2, 3, '1', '2', '3']);
const SCREENSHOT_EXT = new Set(['.png', '.jpg', '.jpeg']);
const DEBOUNCE_MS = 400;
const MAX_SCAN_FILES = 200;

function isSafeWatchDir(dir) {
  if (typeof dir !== 'string') return false;
  const trimmed = dir.trim();
  if (!trimmed || trimmed.length > 500 || trimmed.includes('\0')) return false;
  const resolved = path.resolve(trimmed);
  if (resolved === path.parse(resolved).root) return false;
  try {
    return fs.statSync(resolved).isDirectory();
  } catch (error) {
    return false;
  }
}

function isInsideWatchDir(filePath, dir) {
  try {
    const resolvedDir = fs.realpathSync(dir);
    const resolvedFile = fs.realpathSync(filePath);
    const relative = path.relative(resolvedDir, resolvedFile);
    return Boolean(relative) && !relative.startsWith('..') && !path.isAbsolute(relative);
  } catch (error) {
    return false;
  }
}

function inspectWatchedFile(filePath, watchDir) {
  let stat;
  try {
    stat = fs.lstatSync(filePath);
  } catch (error) {
    return { ok: false, error: 'missing' };
  }
  if (stat.isSymbolicLink() || !stat.isFile()) return { ok: false, error: 'invalid', stat };
  if (watchDir && !isInsideWatchDir(filePath, watchDir)) return { ok: false, error: 'invalid', stat };
  return { ok: true, stat };
}

function safeFilename(name) {
  return path.basename(String(name || '')).replace(/[\u0000-\u001f]/g, '').slice(0, 200);
}

function countList(value) {
  return Array.isArray(value) ? value.length : 0;
}

function countMaterials(value) {
  if (Array.isArray(value)) return value.length;
  if (value && typeof value === 'object') return Object.keys(value).length;
  return 0;
}

function validateGoodData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: 'invalid' };
  if (data.format !== 'GOOD') return { ok: false, error: 'format' };
  if (!GOOD_VERSIONS.has(data.version)) return { ok: false, error: 'version' };
  return { ok: true };
}

function summarizeGood(data, filename, timestamp) {
  return {
    version: Number(data.version),
    source: typeof data.source === 'string' ? data.source.slice(0, 80) : '',
    characterCount: countList(data.characters),
    artifactCount: countList(data.artifacts),
    weaponCount: countList(data.weapons),
    materialCount: countMaterials(data.materials),
    timestamp: Number.isFinite(timestamp) ? timestamp : Date.now(),
    filename: safeFilename(filename)
  };
}

function parseGoodText(text, filename, timestamp) {
  if (typeof text !== 'string') return { ok: false, error: 'invalid' };
  if (Buffer.byteLength(text, 'utf8') > GOOD_MAX_BYTES) return { ok: false, error: 'size' };
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    return { ok: false, error: 'json' };
  }
  const valid = validateGoodData(data);
  if (!valid.ok) return valid;
  return { ok: true, summary: summarizeGood(data, filename, timestamp) };
}

function readGoodFile(filePath, watchDir) {
  const filename = safeFilename(filePath);
  const inspected = inspectWatchedFile(filePath, watchDir);
  if (!inspected.ok) return { ok: false, error: inspected.error, filename };
  const stat = inspected.stat;
  if (stat.size > GOOD_MAX_BYTES) return { ok: false, error: 'size', filename };
  let text;
  try {
    text = fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    return { ok: false, error: 'read', filename };
  }
  const parsed = parseGoodText(text, filename, stat.mtimeMs);
  parsed.filename = filename;
  parsed.bytes = stat.size;
  return parsed;
}

function listGoodSummaries(dir) {
  if (!isSafeWatchDir(dir)) return [];
  const resolved = path.resolve(dir);
  let names;
  try {
    names = fs.readdirSync(resolved);
  } catch (error) {
    return [];
  }
  const summaries = [];
  let scannedBytes = 0;
  const candidates = names.slice(0, MAX_SCAN_FILES);
  for (let index = 0; index < candidates.length; index += 1) {
    const name = candidates[index];
    if (!name.toLowerCase().endsWith('.json')) continue;
    const filePath = path.join(resolved, name);
    const inspected = inspectWatchedFile(filePath, resolved);
    if (!inspected.ok) continue;
    if (scannedBytes + inspected.stat.size > GOOD_SCAN_MAX_BYTES) break;
    scannedBytes += inspected.stat.size;
    const parsed = readGoodFile(filePath, resolved);
    if (parsed.ok) summaries.push(parsed.summary);
  }
  summaries.sort((a, b) => b.timestamp - a.timestamp);
  return summaries;
}

function createWatchers(options) {
  const emit = typeof options.onEvent === 'function' ? options.onEvent : () => {};
  const state = {
    good: { dir: null, watcher: null, timer: 0, lastSummary: null, lastError: null },
    screenshots: { dir: null, watcher: null, timer: 0, lastFile: null }
  };

  function stop(kind) {
    const slot = state[kind];
    if (!slot) return;
    if (slot.timer) {
      clearTimeout(slot.timer);
      slot.timer = 0;
    }
    if (slot.watcher) {
      try { slot.watcher.close(); } catch (error) { /* already closed */ }
      slot.watcher = null;
    }
    slot.dir = null;
  }

  function handleGoodFile(filePath) {
    const parsed = readGoodFile(filePath, state.good.dir);
    if (!parsed.ok) {
      state.good.lastError = { filename: parsed.filename, error: parsed.error, timestamp: Date.now() };
      emit({ kind: 'good-error', filename: parsed.filename, error: parsed.error, timestamp: Date.now() });
      return;
    }
    state.good.lastSummary = parsed.summary;
    state.good.lastError = null;
    emit({ kind: 'good', summary: parsed.summary });
  }

  function handleScreenshot(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    if (!SCREENSHOT_EXT.has(ext)) return;
    const inspected = inspectWatchedFile(filePath, state.screenshots.dir);
    if (!inspected.ok) return;
    const stat = inspected.stat;
    const payload = { kind: 'screenshot', filename: safeFilename(filePath), timestamp: stat.mtimeMs || Date.now() };
    state.screenshots.lastFile = payload;
    emit(payload);
  }

  function watchDir(kind, dir, onChange) {
    stop(kind);
    if (!dir) return { ok: true, dir: null };
    if (!isSafeWatchDir(dir)) return { ok: false, error: 'invalid' };
    const resolved = path.resolve(dir);
    const slot = state[kind];
    slot.dir = resolved;
    try {
      slot.watcher = fs.watch(resolved, { persistent: true }, (_event, filename) => {
        if (!filename) return;
        const target = path.join(resolved, path.basename(String(filename)));
        if (slot.timer) clearTimeout(slot.timer);
        slot.timer = setTimeout(() => {
          slot.timer = 0;
          onChange(target);
        }, DEBOUNCE_MS);
      });
      slot.watcher.on('error', (error) => {
        emit({ kind: kind + '-error', error: 'watch', timestamp: Date.now() });
        console.error(error);
      });
    } catch (error) {
      slot.dir = null;
      return { ok: false, error: 'watch' };
    }
    return { ok: true, dir: resolved };
  }

  return {
    setGoodDir(dir) {
      const result = watchDir('good', dir, (filePath) => {
        if (filePath.toLowerCase().endsWith('.json')) handleGoodFile(filePath);
      });
      if (result.ok && result.dir) {
        const latest = listGoodSummaries(result.dir)[0] || null;
        state.good.lastSummary = latest;
      }
      return result;
    },
    setScreenshotDir(dir) {
      return watchDir('screenshots', dir, handleScreenshot);
    },
    scanGood() {
      return listGoodSummaries(state.good.dir);
    },
    inspectGoodFile(filePath) {
      return readGoodFile(filePath);
    },
    getState() {
      return {
        good: { dir: state.good.dir, lastSummary: state.good.lastSummary, lastError: state.good.lastError },
        screenshots: { dir: state.screenshots.dir, lastFile: state.screenshots.lastFile }
      };
    },
    stopAll() {
      stop('good');
      stop('screenshots');
    }
  };
}

module.exports = {
  GOOD_MAX_BYTES,
  GOOD_SCAN_MAX_BYTES,
  isSafeWatchDir,
  isInsideWatchDir,
  inspectWatchedFile,
  validateGoodData,
  summarizeGood,
  parseGoodText,
  readGoodFile,
  listGoodSummaries,
  createWatchers
};
