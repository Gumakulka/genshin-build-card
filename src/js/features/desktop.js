/* Ulepszenia tylko dla Electrona. W przeglądarce i na GitHub Pages skrypt nic nie robi. */
(function () {
  if (!window.gbcDesktop) return;

  const desktop = window.gbcDesktop;
  const ui = {
    button: null,
    panel: null,
    toast: null,
    info: null,
    prefs: null,
    watch: null,
    refreshTimer: 0,
    refreshing: false
  };

  function text(pl, en) {
    return typeof state !== 'undefined' && state.lang === 'pl' ? pl : en;
  }

  function showToast(message) {
    if (!ui.toast) {
      ui.toast = document.createElement('div');
      ui.toast.className = 'desktop-toast';
      ui.toast.setAttribute('role', 'status');
      document.body.append(ui.toast);
    }
    ui.toast.textContent = message;
    ui.toast.hidden = false;
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => {
      if (ui.toast) ui.toast.hidden = true;
    }, 4200);
  }

  function activeUid() {
    if (typeof state !== 'undefined' && state.last && state.last.data && /^\d{9}$/.test(String(state.last.data.uid))) {
      return String(state.last.data.uid);
    }
    if (typeof state !== 'undefined' && state.cacheUid && /^\d{9}$/.test(String(state.cacheUid))) return String(state.cacheUid);
    const field = document.getElementById('uid-input');
    return field && /^\d{9}$/.test(field.value.trim()) ? field.value.trim() : '';
  }

  function refreshActiveUid(force) {
    const uid = activeUid();
    if (!uid || typeof search !== 'function') return Promise.resolve();
    if (!force && typeof getCacheMeta === 'function' && getCacheMeta(uid).valid) return Promise.resolve();
    return Promise.resolve(search(uid));
  }

  function setCompactClass(enabled) {
    document.body.classList.toggle('desktop-compact', Boolean(enabled));
  }

  function summaryText(summary) {
    if (!summary) return text('Brak wczytanego pliku GOOD.', 'No GOOD file loaded yet.');
    return text(
      summary.filename + ' · v' + summary.version + ' · ' + (summary.source || 'GOOD') + ' · postacie ' + summary.characterCount + ', artefakty ' + summary.artifactCount + ', bronie ' + summary.weaponCount + ', materiały ' + summary.materialCount,
      summary.filename + ' · v' + summary.version + ' · ' + (summary.source || 'GOOD') + ' · characters ' + summary.characterCount + ', artifacts ' + summary.artifactCount + ', weapons ' + summary.weaponCount + ', materials ' + summary.materialCount
    );
  }

  function toggleRow(id, label, checked, onChange) {
    const row = document.createElement('label');
    row.className = 'desktop-toggle';
    const span = document.createElement('span');
    span.textContent = label;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = id;
    input.checked = Boolean(checked);
    input.addEventListener('change', () => onChange(input.checked));
    row.append(span, input);
    return row;
  }

  function actionButton(label, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'action-button';
    button.textContent = label;
    button.addEventListener('click', onClick);
    return button;
  }

  async function savePref(patch) {
    const next = await desktop.setPrefs(patch);
    if (!next || next.ok === false) {
      showToast(text('Nie udało się zapisać ustawień.', 'Could not save settings.'));
      return;
    }
    ui.prefs = next;
    renderPanel();
  }

  function renderPanel() {
    if (!ui.panel || !ui.info || !ui.prefs) return;
    const info = ui.info;
    const prefs = ui.prefs;
    const watch = ui.watch || { good: {}, screenshots: {} };
    ui.panel.replaceChildren();

    const title = document.createElement('h2');
    title.textContent = text('Pulpit / Live', 'Desktop / Live');
    ui.panel.append(title);

    if (info.fallbackPortWarning) {
      const warning = document.createElement('p');
      warning.className = 'desktop-warning';
      warning.textContent = text(
        'Port 5500 był zajęty. Aplikacja działa na porcie ' + info.port + ', więc zapisane dane z portu 5500 mogą być niewidoczne.',
        'Port 5500 was busy. The app is using port ' + info.port + ', so data saved on port 5500 may be missing.'
      );
      ui.panel.append(warning);
    }

    const windowSection = document.createElement('section');
    windowSection.className = 'desktop-section';
    const windowTitle = document.createElement('h3');
    windowTitle.textContent = text('Okno', 'Window');
    windowSection.append(
      windowTitle,
      toggleRow('desktop-always-on-top', text('Zawsze na wierzchu', 'Always on top'), info.alwaysOnTop, async (enabled) => {
        await desktop.setAlwaysOnTop(enabled);
        ui.info = await desktop.getInfo();
        renderPanel();
      }),
      toggleRow('desktop-compact', text('Tryb kompaktowy', 'Compact overlay'), info.compactMode, async (enabled) => {
        await desktop.setCompactMode(enabled);
        ui.info = await desktop.getInfo();
        setCompactClass(ui.info.compactMode);
        renderPanel();
      }),
      toggleRow('desktop-shortcut', text('Skrót globalny Ctrl+Shift+G', 'Global shortcut Ctrl+Shift+G'), prefs.globalShortcut, (enabled) => savePref({ globalShortcut: enabled })),
      toggleRow('desktop-tray', text('Minimalizuj do zasobnika przy zamknięciu', 'Minimize to tray on close'), prefs.minimizeToTray, (enabled) => savePref({ minimizeToTray: enabled }))
    );
    ui.panel.append(windowSection);

    const liveSection = document.createElement('section');
    liveSection.className = 'desktop-section';
    const liveTitle = document.createElement('h3');
    liveTitle.textContent = text('Na żywo', 'Live');
    liveSection.append(
      liveTitle,
      toggleRow('desktop-auto-refresh', text('Auto-odświeżanie UID po TTL Enka', 'Auto-refresh UID after Enka TTL'), prefs.autoRefreshUid, (enabled) => savePref({ autoRefreshUid: enabled }))
    );
    const liveNote = document.createElement('p');
    liveNote.className = 'desktop-note';
    liveNote.textContent = text(
      'Odświeża aktywne UID tylko gdy okno jest widoczne, jest sieć i minął TTL z Enka.',
      'Refreshes the active UID only when the window is visible, the app is online, and Enka TTL has expired.'
    );
    liveSection.append(liveNote);
    ui.panel.append(liveSection);

    const goodSection = document.createElement('section');
    goodSection.className = 'desktop-section';
    const goodTitle = document.createElement('h3');
    goodTitle.textContent = text('Folder GOOD JSON', 'GOOD JSON folder');
    const goodMeta = document.createElement('p');
    goodMeta.className = 'desktop-meta';
    goodMeta.textContent = watch.good && watch.good.dir ? watch.good.dir : text('Nie wybrano folderu.', 'No folder selected.');
    const goodSummary = document.createElement('p');
    goodSummary.className = 'desktop-summary';
    goodSummary.textContent = summaryText(watch.good && watch.good.lastSummary);
    const goodRow = document.createElement('div');
    goodRow.className = 'desktop-row';
    goodRow.append(
      actionButton(text('Wybierz folder', 'Choose folder'), async () => {
        await desktop.selectWatchFolder('good');
        ui.watch = await desktop.getWatchState();
        ui.prefs = await desktop.getPrefs();
        renderPanel();
      }),
      actionButton(text('Skanuj', 'Scan'), async () => {
        const list = await desktop.scanGoodFolder();
        if (list && list[0]) showToast(summaryText(list[0]));
        ui.watch = await desktop.getWatchState();
        renderPanel();
      }),
      actionButton(text('Wczytaj plik', 'Import file'), async () => {
        const picked = await desktop.pickGoodFile();
        if (picked && picked.summary) showToast(summaryText(picked.summary));
        else if (picked && picked.error) showToast(text('Niepoprawny plik GOOD.', 'Invalid GOOD file.'));
      }),
      actionButton(text('Wyczyść', 'Clear'), async () => {
        await desktop.clearWatchFolder('good');
        ui.watch = await desktop.getWatchState();
        ui.prefs = await desktop.getPrefs();
        renderPanel();
      })
    );
    goodSection.append(goodTitle, goodMeta, goodSummary, goodRow);
    ui.panel.append(goodSection);

    const shotSection = document.createElement('section');
    shotSection.className = 'desktop-section';
    const shotTitle = document.createElement('h3');
    shotTitle.textContent = text('Folder zrzutów ekranu', 'Screenshot folder');
    const shotMeta = document.createElement('p');
    shotMeta.className = 'desktop-meta';
    shotMeta.textContent = watch.screenshots && watch.screenshots.dir ? watch.screenshots.dir : text('Nie wybrano folderu.', 'No folder selected.');
    const shotLast = document.createElement('p');
    shotLast.className = 'desktop-summary';
    shotLast.textContent = watch.screenshots && watch.screenshots.lastFile
      ? watch.screenshots.lastFile.filename
      : text('Brak nowych zrzutów.', 'No new screenshots yet.');
    const shotRow = document.createElement('div');
    shotRow.className = 'desktop-row';
    shotRow.append(
      actionButton(text('Wybierz folder', 'Choose folder'), async () => {
        await desktop.selectWatchFolder('screenshots');
        ui.watch = await desktop.getWatchState();
        ui.prefs = await desktop.getPrefs();
        renderPanel();
      }),
      actionButton(text('Wyczyść', 'Clear'), async () => {
        await desktop.clearWatchFolder('screenshots');
        ui.watch = await desktop.getWatchState();
        ui.prefs = await desktop.getPrefs();
        renderPanel();
      })
    );
    shotSection.append(shotTitle, shotMeta, shotLast, shotRow);
    ui.panel.append(shotSection);

    const diag = document.createElement('section');
    diag.className = 'desktop-section';
    const diagTitle = document.createElement('h3');
    diagTitle.textContent = text('Diagnostyka', 'Diagnostics');
    const diagMeta = document.createElement('p');
    diagMeta.className = 'desktop-meta';
    diagMeta.textContent = 'v' + info.version + ' · Electron ' + info.electron + ' · ' + info.platform + ' · 127.0.0.1:' + (info.port || '—');
    diag.append(diagTitle, diagMeta);
    ui.panel.append(diag);
  }

  function setPanelOpen(open) {
    if (!ui.panel || !ui.button) return;
    ui.panel.hidden = !open;
    ui.button.setAttribute('aria-expanded', String(open));
    if (open) renderPanel();
  }

  function ensureCopyButton() {
    const head = document.querySelector('.detail-head');
    if (!head || head.querySelector('.desktop-copy-png')) return;
    const exportButton = head.querySelector('.action-button.push-right');
    if (!exportButton || typeof copyCard !== 'function') return;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'action-button desktop-copy-png';
    copy.textContent = text('Kopiuj PNG', 'Copy PNG');
    copy.addEventListener('click', async () => {
      const result = await copyCard();
      showToast(result && result.ok ? text('Skopiowano kartę PNG.', 'PNG card copied.') : text('Nie udało się skopiować PNG.', 'Could not copy PNG.'));
    });
    exportButton.after(copy);
  }

  function mountUi() {
    const controls = document.querySelector('.controls');
    if (!controls || ui.button) return;
    ui.button = document.createElement('button');
    ui.button.type = 'button';
    ui.button.className = 'desktop-launch';
    ui.button.id = 'desktop-launch';
    ui.button.setAttribute('aria-haspopup', 'dialog');
    ui.button.setAttribute('aria-expanded', 'false');
    ui.button.textContent = text('Pulpit', 'Desktop');
    ui.panel = document.createElement('div');
    ui.panel.className = 'desktop-panel';
    ui.panel.id = 'desktop-panel';
    ui.panel.hidden = true;
    ui.panel.setAttribute('role', 'dialog');
    ui.panel.setAttribute('aria-label', text('Pulpit / Live', 'Desktop / Live'));
    ui.button.addEventListener('click', (event) => {
      event.stopPropagation();
      setPanelOpen(ui.panel.hidden);
    });
    document.addEventListener('click', (event) => {
      if (!ui.panel.hidden && !ui.panel.contains(event.target) && !ui.button.contains(event.target)) setPanelOpen(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && ui.panel && !ui.panel.hidden) setPanelOpen(false);
    });
    controls.append(ui.button);
    document.body.append(ui.panel);
    if (typeof languageHooks !== 'undefined') {
      languageHooks.push(() => {
        if (ui.button) ui.button.textContent = text('Pulpit', 'Desktop');
        if (ui.panel && !ui.panel.hidden) renderPanel();
        const copy = document.querySelector('.desktop-copy-png');
        if (copy) copy.textContent = text('Kopiuj PNG', 'Copy PNG');
      });
    }
  }

  function startAutoRefresh() {
    if (ui.refreshTimer) return;
    ui.refreshTimer = setInterval(() => {
      if (!ui.prefs || !ui.prefs.autoRefreshUid) return;
      if (document.hidden || !navigator.onLine || ui.refreshing) return;
      const uid = activeUid();
      if (!uid || typeof getCacheMeta !== 'function') return;
      if (getCacheMeta(uid).valid) return;
      ui.refreshing = true;
      Promise.resolve(refreshActiveUid(false)).finally(() => {
        ui.refreshing = false;
      });
    }, 5000);
  }

  async function boot() {
    mountUi();
    ui.info = await desktop.getInfo();
    ui.prefs = ui.info.prefs || await desktop.getPrefs();
    ui.watch = await desktop.getWatchState();
    setCompactClass(ui.info.compactMode);
    renderPanel();
    startAutoRefresh();
    ensureCopyButton();

    const result = document.getElementById('result');
    if (result && typeof MutationObserver === 'function') {
      new MutationObserver(() => ensureCopyButton()).observe(result, { childList: true, subtree: true });
    }

    desktop.onWatchEvent((event) => {
      if (!event || typeof event !== 'object') return;
      if (event.kind === 'good' && event.summary) {
        showToast(summaryText(event.summary));
      } else if (event.kind === 'screenshot') {
        showToast(text('Nowy zrzut: ', 'New screenshot: ') + event.filename);
      } else if (event.kind === 'good-error') {
        showToast(text('Pominięto niepoprawny plik GOOD.', 'Skipped an invalid GOOD file.'));
      }
      desktop.getWatchState().then((state) => {
        ui.watch = state;
        if (ui.panel && !ui.panel.hidden) renderPanel();
      }).catch((error) => console.error(error));
    });

    desktop.onDesktopAction(async (action) => {
      if (action === 'refresh-uid') refreshActiveUid(true);
      if (action === 'toggle-compact' || action === 'toggle-always-on-top') {
        ui.info = await desktop.getInfo();
        setCompactClass(ui.info.compactMode);
        if (ui.panel && !ui.panel.hidden) renderPanel();
      }
      if (action === 'open-desktop-panel') setPanelOpen(true);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { boot().catch((error) => console.error(error)); });
  else boot().catch((error) => console.error(error));
})();
