/* Minimalne, zamrożone API pulpitu. Preload działa w sandboxie i nie dostaje Node poza IPC. */
const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  if (typeof callback !== 'function') return () => {};
  const listener = (_event, payload) => {
    try {
      callback(payload);
    } catch (error) {
      console.error(error);
    }
  };
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

const api = Object.freeze({
  getInfo: () => ipcRenderer.invoke('gbc:get-info'),
  savePng: (payload) => ipcRenderer.invoke('gbc:save-png', payload),
  copyPng: (payload) => ipcRenderer.invoke('gbc:copy-png', payload),
  setAlwaysOnTop: (enabled) => ipcRenderer.invoke('gbc:set-always-on-top', enabled),
  setCompactMode: (enabled) => ipcRenderer.invoke('gbc:set-compact-mode', enabled),
  getPrefs: () => ipcRenderer.invoke('gbc:get-prefs'),
  setPrefs: (patch) => ipcRenderer.invoke('gbc:set-prefs', patch),
  selectWatchFolder: (kind) => ipcRenderer.invoke('gbc:select-watch-folder', kind),
  clearWatchFolder: (kind) => ipcRenderer.invoke('gbc:clear-watch-folder', kind),
  getWatchState: () => ipcRenderer.invoke('gbc:get-watch-state'),
  scanGoodFolder: () => ipcRenderer.invoke('gbc:scan-good-folder'),
  pickGoodFile: () => ipcRenderer.invoke('gbc:pick-good-file'),
  onWatchEvent: (callback) => subscribe('gbc:watch-event', callback),
  onDesktopAction: (callback) => subscribe('gbc:desktop-action', callback)
});

contextBridge.exposeInMainWorld('gbcDesktop', api);
