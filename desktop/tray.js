/* Ikona w zasobniku systemowym i menu pulpitu. */
const { Tray, Menu, nativeImage } = require('electron');

function trayImage(iconPath) {
  const image = nativeImage.createFromPath(iconPath);
  if (image.isEmpty()) return nativeImage.createEmpty();
  return image.resize({ width: 16, height: 16 });
}

function createTray(options) {
  const tray = new Tray(trayImage(options.iconPath));
  tray.setToolTip('Genshin Build Card');

  function rebuild() {
    const state = options.getState();
    const visible = Boolean(state.visible);
    const template = [
      {
        label: visible ? 'Hide Window' : 'Show Window',
        click: () => options.onAction(visible ? 'hide-window' : 'show-window')
      },
      {
        label: 'Always on Top',
        type: 'checkbox',
        checked: Boolean(state.alwaysOnTop),
        click: (item) => options.onAction('toggle-always-on-top', item.checked)
      },
      {
        label: 'Compact Overlay Mode',
        type: 'checkbox',
        checked: Boolean(state.compactMode),
        click: (item) => options.onAction('toggle-compact', item.checked)
      },
      {
        label: 'Refresh Active UID',
        click: () => options.onAction('refresh-uid')
      },
      {
        label: 'Desktop / Live Panel',
        click: () => options.onAction('open-desktop-panel')
      },
      { type: 'separator' },
      {
        label: 'Quit',
        click: () => options.onAction('quit')
      }
    ];
    tray.setContextMenu(Menu.buildFromTemplate(template));
  }

  tray.on('click', () => options.onAction('show-window'));
  rebuild();
  return {
    tray,
    rebuild,
    destroy() {
      tray.destroy();
    }
  };
}

module.exports = { createTray };
