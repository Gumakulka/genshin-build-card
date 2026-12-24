/* Walidacja IPC i bezpieczne handlery pulpitu. Walidatory są czyste, żeby testy nie wymagały Electrona. */
const fs = require('fs');
const path = require('path');

const PNG_PREFIX = 'data:image/png;base64,';
const PNG_DATA_URL = /^data:image\/png;base64,/;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_PNG_BYTES = 8 * 1024 * 1024;
const MAX_PNG_DATA_URL_CHARS = Math.ceil(MAX_PNG_BYTES * 4 / 3) + PNG_PREFIX.length + 16;
const MAX_NAME_LENGTH = 120;
const WATCH_KINDS = new Set(['good', 'screenshots']);
const PREF_KEYS = ['minimizeToTray', 'globalShortcut', 'autoRefreshUid', 'goodWatchDir', 'screenshotWatchDir'];
const RENDERER_PREF_KEYS = ['minimizeToTray', 'globalShortcut', 'autoRefreshUid'];
const DEFAULT_PREFS = Object.freeze({
  minimizeToTray: false,
  globalShortcut: true,
  autoRefreshUid: false,
  goodWatchDir: null,
  screenshotWatchDir: null
});

function isTrustedSenderUrl(url, port) {
  if (typeof url !== 'string' || !Number.isInteger(port) || port <= 0) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' && parsed.hostname === '127.0.0.1' && parsed.port === String(port) && !parsed.username && !parsed.password;
  } catch (error) {
    return false;
  }
}

function senderUrl(event) {
  try {
    if (event && event.senderFrame && typeof event.senderFrame.url === 'string') return event.senderFrame.url;
  } catch (error) {
    return '';
  }
  return '';
}

function isDestroyedFrame(frame) {
  try {
    return Boolean(frame && typeof frame.isDestroyed === 'function' && frame.isDestroyed());
  } catch (error) {
    return true;
  }
}

function isTrustedSender(event, port, mainWindow) {
  try {
    if (!event || !event.senderFrame) return false;
    if (isDestroyedFrame(event.senderFrame)) return false;
    const sender = event.sender;
    if (!sender || event.senderFrame !== sender.mainFrame) return false;
    if (mainWindow) {
      if (typeof mainWindow.isDestroyed === 'function' && mainWindow.isDestroyed()) return false;
      if (sender !== mainWindow.webContents) return false;
    }
    return isTrustedSenderUrl(senderUrl(event), port);
  } catch (error) {
    return false;
  }
}

function decodePngDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') return { ok: false, error: 'invalid' };
  if (dataUrl.length > MAX_PNG_DATA_URL_CHARS) return { ok: false, error: 'size' };
  if (!PNG_DATA_URL.test(dataUrl)) return { ok: false, error: 'invalid' };
  const payload = dataUrl.slice(PNG_PREFIX.length);
  if (!payload || payload.length % 4 !== 0 || /[^A-Za-z0-9+/=]/.test(payload)) return { ok: false, error: 'invalid' };
  let buffer;
  try {
    buffer = Buffer.from(payload, 'base64');
  } catch (error) {
    return { ok: false, error: 'invalid' };
  }
  if (!buffer.length) return { ok: false, error: 'invalid' };
  if (buffer.length > MAX_PNG_BYTES) return { ok: false, error: 'size' };
  if (buffer.length < PNG_SIGNATURE.length || !buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    return { ok: false, error: 'invalid' };
  }
  return { ok: true, buffer };
}

function sanitizeDefaultName(name) {
  const raw = typeof name === 'string' ? name : 'genshin-card.png';
  const base = path.basename(raw.replace(/\\/g, '/')).replace(/[<>:"|?*\u0000-\u001f]/g, '').trim() || 'genshin-card.png';
  const clipped = base.slice(0, MAX_NAME_LENGTH);
  return clipped.toLowerCase().endsWith('.png') ? clipped : clipped + '.png';
}

function sanitizeWatchDir(value) {
  if (value === null) return null;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) return undefined;
  if (trimmed.includes('\0')) return undefined;
  return trimmed;
}

function sanitizePrefs(input, current) {
  const next = { ...DEFAULT_PREFS, ...(current && typeof current === 'object' ? current : {}) };
  if (!input || typeof input !== 'object' || Array.isArray(input)) return next;
  PREF_KEYS.forEach((key) => {
    if (!Object.prototype.hasOwnProperty.call(input, key)) return;
    const value = input[key];
    if (key === 'minimizeToTray' || key === 'globalShortcut' || key === 'autoRefreshUid') {
      if (typeof value === 'boolean') next[key] = value;
      return;
    }
    const dir = sanitizeWatchDir(value);
    if (dir !== undefined) next[key] = dir;
  });
  return next;
}

function sanitizeRendererPrefs(input) {
  const next = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) return next;
  RENDERER_PREF_KEYS.forEach((key) => {
    if (!Object.prototype.hasOwnProperty.call(input, key)) return;
    if (typeof input[key] === 'boolean') next[key] = input[key];
  });
  return next;
}

function isWatchKind(kind) {
  return WATCH_KINDS.has(kind);
}

function prefsPath(userData) {
  return path.join(userData, 'desktop-prefs.json');
}

function loadPrefs(userData) {
  try {
    const raw = JSON.parse(fs.readFileSync(prefsPath(userData), 'utf8'));
    return sanitizePrefs(raw, DEFAULT_PREFS);
  } catch (error) {
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs(userData, prefs) {
  const clean = sanitizePrefs(prefs, DEFAULT_PREFS);
  try {
    fs.writeFileSync(prefsPath(userData), JSON.stringify(clean, null, 2));
    return clean;
  } catch (error) {
    return { ok: false, error: 'save_failed' };
  }
}

function assertSender(event, getPort, getWindow) {
  const mainWindow = typeof getWindow === 'function' ? getWindow() : undefined;
  if (!isTrustedSender(event, getPort(), mainWindow)) {
    const error = new Error('Unauthorized IPC sender');
    error.code = 'UNAUTHORIZED';
    throw error;
  }
}

function registerIpc(deps) {
  const { ipcMain, dialog, nativeImage, clipboard } = require('electron');
  const handle = (channel, fn) => {
    ipcMain.handle(channel, async (event, ...args) => {
      assertSender(event, deps.getPort, deps.getWindow);
      return fn(event, ...args);
    });
  };

  handle('gbc:get-info', async () => deps.getInfo());
  handle('gbc:get-prefs', async () => deps.getPrefs());
  handle('gbc:set-prefs', async (_event, patch) => deps.setPrefs(sanitizeRendererPrefs(patch)));
  handle('gbc:set-always-on-top', async (_event, enabled) => {
    if (typeof enabled !== 'boolean') return { ok: false, error: 'invalid' };
    return deps.setAlwaysOnTop(enabled);
  });
  handle('gbc:set-compact-mode', async (_event, enabled) => {
    if (typeof enabled !== 'boolean') return { ok: false, error: 'invalid' };
    return deps.setCompactMode(enabled);
  });
  handle('gbc:save-png', async (_event, payload) => {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return { saved: false, error: 'invalid' };
    const decoded = decodePngDataUrl(payload.dataUrl);
    if (!decoded.ok) return { saved: false, error: decoded.error };
    const defaultName = sanitizeDefaultName(payload.defaultName);
    const win = deps.getWindow();
    const result = await dialog.showSaveDialog(win && !win.isDestroyed() ? win : undefined, {
      defaultPath: defaultName,
      filters: [{ name: 'PNG', extensions: ['png'] }]
    });
    if (result.canceled || !result.filePath) return { saved: false, canceled: true };
    let filePath = result.filePath;
    if (!filePath.toLowerCase().endsWith('.png')) filePath += '.png';
    try {
      await fs.promises.writeFile(filePath, decoded.buffer);
      return { saved: true, path: filePath };
    } catch (error) {
      return { saved: false, error: 'write' };
    }
  });
  handle('gbc:copy-png', async (_event, payload) => {
    const dataUrl = payload && typeof payload === 'object' ? payload.dataUrl : payload;
    const decoded = decodePngDataUrl(dataUrl);
    if (!decoded.ok) return { ok: false, error: decoded.error };
    try {
      const image = nativeImage.createFromDataURL(PNG_PREFIX + decoded.buffer.toString('base64'));
      if (!image || image.isEmpty()) return { ok: false, error: 'invalid' };
      clipboard.writeImage(image);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: 'clipboard' };
    }
  });
  handle('gbc:select-watch-folder', async (_event, kind) => {
    if (!isWatchKind(kind)) return { canceled: true, error: 'invalid' };
    return deps.selectWatchFolder(kind);
  });
  handle('gbc:clear-watch-folder', async (_event, kind) => {
    if (!isWatchKind(kind)) return { ok: false, error: 'invalid' };
    return deps.clearWatchFolder(kind);
  });
  handle('gbc:get-watch-state', async () => deps.getWatchState());
  handle('gbc:scan-good-folder', async () => deps.scanGoodFolder());
  handle('gbc:pick-good-file', async () => deps.pickGoodFile());
}

module.exports = {
  PNG_PREFIX,
  PNG_SIGNATURE,
  MAX_PNG_BYTES,
  MAX_PNG_DATA_URL_CHARS,
  DEFAULT_PREFS,
  PREF_KEYS,
  RENDERER_PREF_KEYS,
  isTrustedSenderUrl,
  isTrustedSender,
  senderUrl,
  decodePngDataUrl,
  sanitizeDefaultName,
  sanitizePrefs,
  sanitizeRendererPrefs,
  sanitizeWatchDir,
  isWatchKind,
  loadPrefs,
  savePrefs,
  registerIpc
};
