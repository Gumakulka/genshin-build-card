const { app, BrowserWindow, Menu, shell, session, dialog, globalShortcut } = require('electron');
const fs = require('fs');
const path = require('path');
const { safeExternal } = require('./security');
const { startLocalServer, PREFERRED_PORT } = require('./server');
const { loadPrefs, savePrefs, sanitizePrefs, registerIpc } = require('./ipc');
const { createWatchers, isSafeWatchDir } = require('./watcher');
const { createTray } = require('./tray');

const ROOT = path.join(__dirname, '..');
const ASSETS = app.isPackaged ? path.join(process.resourcesPath, 'assets') : path.join(ROOT, 'build');
const HOSTED_URL = 'https://gumakulka.github.io/genshin-build-card/';
const HIDE_SCROLLBAR_CSS = 'html { scrollbar-width: none; } ::-webkit-scrollbar { display: none; }';
const BACKGROUND_COLOR = '#0b0b0f';
const SHOW_FALLBACK_MS = 4000;
const MAX_CRASH_RELOADS = 3;
const DEFAULT_SIZE = { width: 1200, height: 850 };
const COMPACT_SIZE = { width: 440, height: 760 };
const SHORTCUT = 'CommandOrControl+Shift+G';

let mainWindow = null;
let trayApi = null;
let watchers = null;
let prefs = null;
let localServer = null;
let serverPort = 0;
let fallbackPortWarning = false;
let alwaysOnTop = false;
let compactMode = false;
let shortcutRegistered = false;
let quitting = false;
let normalBounds = null;
let ignoreBoundsCapture = false;

function userDataPath() {
  return app.getPath('userData');
}

function boundsFile() {
  return path.join(userDataPath(), 'window.json');
}

function readWindowState() {
  try {
    const saved = JSON.parse(fs.readFileSync(boundsFile(), 'utf8'));
    return saved && typeof saved === 'object' ? saved : {};
  } catch (error) {
    return {};
  }
}

function writeWindowState(patch) {
  try {
    const current = readWindowState();
    fs.writeFileSync(boundsFile(), JSON.stringify({ ...current, ...patch }));
  } catch (error) {
    console.error(error);
  }
}

function loadSize() {
  const saved = readWindowState();
  const width = Number(saved.width);
  const height = Number(saved.height);
  const size = {
    width: width >= 480 ? width : DEFAULT_SIZE.width,
    height: height >= 600 ? height : DEFAULT_SIZE.height
  };
  if (Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
    size.x = saved.x;
    size.y = saved.y;
  }
  return size;
}

function currentContentBounds(win) {
  return win.getContentBounds();
}

function applyContentBounds(win, bounds) {
  const next = {
    width: bounds.width,
    height: bounds.height
  };
  if (Number.isFinite(bounds.x) && Number.isFinite(bounds.y)) {
    next.x = bounds.x;
    next.y = bounds.y;
  }
  win.setContentBounds(next);
}

function rememberNormalBounds(win) {
  if (!win || win.isDestroyed() || compactMode || ignoreBoundsCapture) return;
  normalBounds = currentContentBounds(win);
  writeWindowState({
    width: normalBounds.width,
    height: normalBounds.height,
    x: normalBounds.x,
    y: normalBounds.y
  });
}

function saveSize(win) {
  if (!win || win.isDestroyed()) return;
  try {
    const bounds = compactMode && normalBounds ? normalBounds : (normalBounds || currentContentBounds(win));
    writeWindowState({
      width: bounds.width,
      height: bounds.height,
      x: bounds.x,
      y: bounds.y,
      alwaysOnTop,
      compactMode,
      compactBounds: compactMode ? win.getBounds() : readWindowState().compactBounds
    });
  } catch (error) {
    console.error(error);
  }
}

function iconPath() {
  const packaged = path.join(ASSETS, 'favicon.png');
  if (fs.existsSync(packaged)) return packaged;
  return path.join(ROOT, 'build', 'favicon.png');
}

function sendToRenderer(channel, payload) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send(channel, payload);
}

function emitDesktopAction(action) {
  sendToRenderer('gbc:desktop-action', action);
}

function showWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
  refreshTray();
}

function hideWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.hide();
  refreshTray();
}

function toggleWindowVisibility() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isVisible() && mainWindow.isFocused()) hideWindow();
  else showWindow();
}

function applyAlwaysOnTop(enabled) {
  alwaysOnTop = Boolean(enabled);
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.setAlwaysOnTop(alwaysOnTop);
  writeWindowState({ alwaysOnTop });
  refreshTray();
  return { ok: true, alwaysOnTop };
}

function applyCompactMode(enabled) {
  compactMode = Boolean(enabled);
  const win = mainWindow;
  if (win && !win.isDestroyed()) {
    if (compactMode) {
      if (!normalBounds) {
        normalBounds = currentContentBounds(win);
        writeWindowState(normalBounds);
      }
      ignoreBoundsCapture = true;
      win.setMinimumSize(360, 520);
      const origin = normalBounds || currentContentBounds(win);
      applyContentBounds(win, { x: origin.x, y: origin.y, width: COMPACT_SIZE.width, height: COMPACT_SIZE.height });
      setTimeout(() => { ignoreBoundsCapture = false; }, 250);
    } else {
      const saved = normalBounds || readWindowState();
      ignoreBoundsCapture = true;
      win.setMinimumSize(480, 600);
      applyContentBounds(win, {
        x: saved.x,
        y: saved.y,
        width: Number(saved.width) >= 480 ? Number(saved.width) : DEFAULT_SIZE.width,
        height: Number(saved.height) >= 600 ? Number(saved.height) : DEFAULT_SIZE.height
      });
      setTimeout(() => { ignoreBoundsCapture = false; }, 250);
    }
  }
  writeWindowState({ compactMode });
  refreshTray();
  return { ok: true, compactMode };
}

function persistPrefs(next) {
  const saved = savePrefs(userDataPath(), next);
  if (!saved || saved.ok === false) return { ok: false, error: 'save_failed' };
  prefs = saved;
  applyShortcut();
  if (watchers) {
    watchers.setGoodDir(prefs.goodWatchDir);
    watchers.setScreenshotDir(prefs.screenshotWatchDir);
  }
  return prefs;
}

function applyShortcut() {
  if (shortcutRegistered) {
    globalShortcut.unregister(SHORTCUT);
    shortcutRegistered = false;
  }
  if (!prefs || !prefs.globalShortcut) return;
  try {
    shortcutRegistered = globalShortcut.register(SHORTCUT, () => toggleWindowVisibility());
  } catch (error) {
    shortcutRegistered = false;
    console.error(error);
  }
}

function refreshTray() {
  if (trayApi) trayApi.rebuild();
}

function getInfo() {
  return {
    version: app.getVersion(),
    platform: process.platform,
    electron: process.versions.electron,
    port: serverPort || null,
    fallbackPortWarning,
    alwaysOnTop,
    compactMode,
    prefs: { ...prefs }
  };
}

async function selectWatchFolder(kind) {
  const win = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
  const result = await dialog.showOpenDialog(win, {
    properties: ['openDirectory']
  });
  if (result.canceled || !result.filePaths[0]) return { canceled: true };
  const dir = result.filePaths[0];
  if (!isSafeWatchDir(dir)) return { canceled: false, error: 'invalid' };
  const key = kind === 'good' ? 'goodWatchDir' : 'screenshotWatchDir';
  const persisted = persistPrefs({ ...prefs, [key]: dir });
  if (!persisted || persisted.ok === false) return { canceled: false, error: 'save_failed' };
  return { canceled: false, dir, state: watchers.getState() };
}

function clearWatchFolder(kind) {
  const key = kind === 'good' ? 'goodWatchDir' : 'screenshotWatchDir';
  const persisted = persistPrefs({ ...prefs, [key]: null });
  if (!persisted || persisted.ok === false) return { ok: false, error: 'save_failed' };
  return { ok: true, state: watchers.getState() };
}

async function pickGoodFile() {
  const win = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
  const result = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [{ name: 'GOOD JSON', extensions: ['json'] }]
  });
  if (result.canceled || !result.filePaths[0]) return { canceled: true };
  const parsed = watchers.inspectGoodFile(result.filePaths[0]);
  if (!parsed.ok) return { canceled: false, error: parsed.error, filename: parsed.filename };
  return { canceled: false, summary: parsed.summary };
}

function handleTrayAction(action, checked) {
  if (action === 'show-window') showWindow();
  else if (action === 'hide-window') hideWindow();
  else if (action === 'toggle-always-on-top') {
    applyAlwaysOnTop(typeof checked === 'boolean' ? checked : !alwaysOnTop);
    emitDesktopAction('toggle-always-on-top');
  } else if (action === 'toggle-compact') {
    applyCompactMode(typeof checked === 'boolean' ? checked : !compactMode);
    emitDesktopAction('toggle-compact');
  } else if (action === 'refresh-uid') {
    showWindow();
    emitDesktopAction('refresh-uid');
  } else if (action === 'open-desktop-panel') {
    showWindow();
    emitDesktopAction('open-desktop-panel');
  } else if (action === 'quit') {
    quitting = true;
    app.quit();
  }
}

function createWindow(url) {
  const size = loadSize();
  const win = new BrowserWindow({
    width: size.width,
    height: size.height,
    x: size.x,
    y: size.y,
    minWidth: 480,
    minHeight: 600,
    useContentSize: true,
    show: false,
    backgroundColor: BACKGROUND_COLOR,
    autoHideMenuBar: true,
    title: 'Genshin Build Card',
    icon: iconPath(),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  const origin = new URL(url).origin;
  let crashReloads = 0;

  const showTimer = setTimeout(() => {
    if (!win.isDestroyed() && !win.isVisible()) win.show();
  }, SHOW_FALLBACK_MS);
  win.once('ready-to-show', () => {
    clearTimeout(showTimer);
    if (!win.isDestroyed()) win.show();
  });

  win.on('resize', () => rememberNormalBounds(win));
  win.on('move', () => rememberNormalBounds(win));
  win.on('close', (event) => {
    saveSize(win);
    if (!quitting && prefs && prefs.minimizeToTray) {
      event.preventDefault();
      win.hide();
      refreshTray();
    }
  });
  win.on('closed', () => clearTimeout(showTimer));
  win.on('show', refreshTray);
  win.on('hide', refreshTray);

  win.webContents.on('did-finish-load', () => {
    win.webContents.insertCSS(HIDE_SCROLLBAR_CSS).catch((error) => console.error(error));
  });

  win.webContents.on('render-process-gone', (event, details) => {
    console.error('Render process gone:', details.reason);
    if (details.reason !== 'clean-exit' && crashReloads < MAX_CRASH_RELOADS && !win.isDestroyed()) {
      crashReloads += 1;
      win.reload();
    }
  });

  win.webContents.setWindowOpenHandler(({ url: target }) => {
    const safe = safeExternal(target);
    if (safe) shell.openExternal(safe);
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, target) => {
    let targetOrigin;
    try {
      targetOrigin = new URL(target).origin;
    } catch (error) {
      event.preventDefault();
      return;
    }
    if (targetOrigin !== origin) {
      event.preventDefault();
      const safe = safeExternal(target);
      if (safe) shell.openExternal(safe);
    }
  });

  win.loadURL(url);
  return win;
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showWindow();
  });

  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => callback(false));
    session.defaultSession.setPermissionCheckHandler(() => false);

    prefs = loadPrefs(userDataPath());
    const savedWindow = readWindowState();
    alwaysOnTop = Boolean(savedWindow.alwaysOnTop);
    compactMode = Boolean(savedWindow.compactMode);
    if (Number(savedWindow.width) >= 480 && Number(savedWindow.height) >= 600) {
      normalBounds = {
        width: Number(savedWindow.width),
        height: Number(savedWindow.height),
        x: savedWindow.x,
        y: savedWindow.y
      };
    }

    watchers = createWatchers({
      onEvent: (payload) => sendToRenderer('gbc:watch-event', payload)
    });
    watchers.setGoodDir(prefs.goodWatchDir);
    watchers.setScreenshotDir(prefs.screenshotWatchDir);

    const started = await startLocalServer({
      root: ROOT,
      assets: ASSETS,
      preferredPort: PREFERRED_PORT,
      logError: (error) => console.error(error)
    });
    localServer = started;
    serverPort = started ? started.port : 0;
    fallbackPortWarning = Boolean(started && started.fallbackPortWarning);

    registerIpc({
      getPort: () => serverPort,
      getWindow: () => mainWindow,
      getInfo,
      getPrefs: () => ({ ...prefs }),
      setPrefs: (patch) => persistPrefs(sanitizePrefs(patch, prefs)),
      setAlwaysOnTop: applyAlwaysOnTop,
      setCompactMode: applyCompactMode,
      selectWatchFolder,
      clearWatchFolder,
      getWatchState: () => watchers.getState(),
      scanGoodFolder: () => watchers.scanGood(),
      pickGoodFile
    });

    mainWindow = createWindow(started ? started.url : HOSTED_URL);
    if (alwaysOnTop) mainWindow.setAlwaysOnTop(true);
    if (compactMode) applyCompactMode(true);

    trayApi = createTray({
      iconPath: iconPath(),
      getState: () => ({
        visible: Boolean(mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible()),
        alwaysOnTop,
        compactMode
      }),
      onAction: handleTrayAction
    });

    applyShortcut();
  });

  app.on('before-quit', () => {
    quitting = true;
  });

  app.on('will-quit', () => {
    if (shortcutRegistered) {
      globalShortcut.unregister(SHORTCUT);
      shortcutRegistered = false;
    }
    globalShortcut.unregisterAll();
    if (watchers) watchers.stopAll();
    if (trayApi) trayApi.destroy();
    if (localServer && localServer.server) localServer.server.close();
  });

  app.on('window-all-closed', () => {
    if (prefs && prefs.minimizeToTray && !quitting) return;
    app.quit();
  });
}
