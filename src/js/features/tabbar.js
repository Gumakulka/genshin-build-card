/* Dolny pasek nawigacji na telefonie: szybki dostęp kciukiem do wyszukiwania, karty postaci, narzędzi i mapy.
   Na komputerze jest ukryty w CSS. Ładowany na końcu. */
const tabbar = { nav: null, buttons: [], detailId: null };

function tabbarText(pl, en) {
  return state.lang === 'pl' ? pl : en;
}

function tabbarSearch() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
  input.focus({ preventScroll: true });
}

function tabbarCard() {
  if (typeof detailTabsShow === 'function') detailTabsShow('card');
  const target = result.querySelector('.sc') || result.querySelector('.characters');
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

const TABBAR_ITEMS = [
  { id: 'search', icon: 'search', pl: 'Szukaj', en: 'Search', run: tabbarSearch },
  { id: 'card', icon: 'user', pl: 'Postać', en: 'Character', run: tabbarCard, enabled: () => Boolean(state.last) },
  { id: 'tools', icon: 'layout-grid', pl: 'Narzędzia', en: 'Tools', run: () => { if (typeof openHub === 'function') openHub(); } },
  { id: 'map', icon: 'map', pl: 'Mapa', en: 'Map', run: () => {
    if (typeof closeHub === 'function') closeHub();
    if (typeof mapDockOpen === 'function') mapDockOpen();
  } }
];

function tabbarRefresh() {
  tabbar.buttons.forEach(({ item, node }) => {
    if (item.enabled) node.disabled = !item.enabled();
  });
}

function tabbarRender() {
  tabbar.nav.setAttribute('aria-label', tabbarText('Szybka nawigacja', 'Quick navigation'));
  tabbar.buttons.forEach(({ item, node }) => {
    node.replaceChildren(icon(item.icon), el('span', 'tabbar-label', tabbarText(item.pl, item.en)));
  });
}

function tabbarDismissPopovers() {
  if (typeof document.querySelectorAll !== 'function') return;
  document.querySelectorAll('.sc-info').forEach((info) => {
    info.hidden = true;
    if (typeof info.replaceChildren === 'function') info.replaceChildren();
  });
  document.querySelectorAll('.sc-const').forEach((node) => {
    node.classList.remove('pinned');
    node.classList.remove('active');
    if (typeof node.setAttribute === 'function') node.setAttribute('aria-expanded', 'false');
  });
  document.querySelectorAll('.sc-talent').forEach((node) => {
    node.classList.remove('pinned');
    node.classList.remove('active');
    if (typeof node.setAttribute === 'function') node.setAttribute('aria-expanded', 'false');
  });
}

function tabbarCurrentTab() {
  try {
    return typeof detailTab === 'string' ? detailTab : 'card';
  } catch (error) {
    return 'card';
  }
}

function tabbarCaptureFocus() {
  const node = document.activeElement;
  if (!node || node === document.body || node === document.documentElement) return null;
  const snap = {
    id: node.id || '',
    className: node.className || '',
    target: node.dataset && node.dataset.target,
    rv: node.dataset && node.dataset.rv,
    mode: node.dataset && node.dataset.mode,
    advice: Boolean(node.classList && node.classList.contains('advice-tab')),
    text: node.textContent || '',
    start: typeof node.selectionStart === 'number' ? node.selectionStart : null,
    end: typeof node.selectionEnd === 'number' ? node.selectionEnd : null
  };
  if (snap.mode && typeof document.querySelectorAll === 'function') {
    snap.modeIndex = Array.from(document.querySelectorAll('[data-mode="' + snap.mode + '"]')).indexOf(node);
  }
  return snap;
}

function tabbarFindControl(snap) {
  if (!snap || typeof document.querySelector !== 'function') return null;
  if (snap.target) return document.querySelector('.target-input[data-target="' + snap.target + '"]');
  if (snap.rv) return document.querySelector('[data-rv="' + snap.rv + '"]');
  if (snap.mode && typeof document.querySelectorAll === 'function') {
    const nodes = document.querySelectorAll('[data-mode="' + snap.mode + '"]');
    return nodes[snap.modeIndex] || nodes[0] || null;
  }
  if (snap.advice && typeof document.querySelectorAll === 'function') {
    return Array.from(document.querySelectorAll('.advice-tab')).find((node) => node.textContent === snap.text) || null;
  }
  if (snap.id && typeof document.getElementById === 'function') return document.getElementById(snap.id);
  return null;
}

function tabbarRestoreFocus(snap) {
  const node = tabbarFindControl(snap);
  if (!node || typeof node.focus !== 'function') return;
  node.focus({ preventScroll: true });
  if (snap.start !== null && typeof node.setSelectionRange === 'function') {
    try { node.setSelectionRange(snap.start, snap.end); } catch (error) { /* number inputs may reject caret restore */ }
  }
}

function tabbarRestoreScroll(x, y) {
  if (typeof window.scrollTo !== 'function') return;
  window.scrollTo(x, y);
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => window.scrollTo(x, y));
  }
}

function tabbarCharacterChanged(nextId) {
  return tabbar.detailId !== null && tabbar.detailId !== undefined && String(tabbar.detailId) !== String(nextId);
}

function tabbarBindDetailRender() {
  if (typeof renderDetail !== 'function' || renderDetail.tabbarBound) return;
  const baseRender = renderDetail;
  renderDetail = function () {
    const nextId = state.selectedId;
    const changed = tabbarCharacterChanged(nextId);
    const sameCharacter = tabbar.detailId !== null && tabbar.detailId !== undefined && !changed;
    const snapshot = sameCharacter ? {
      tab: tabbarCurrentTab(),
      x: window.scrollX || 0,
      y: window.scrollY || 0,
      focus: tabbarCaptureFocus()
    } : null;

    if (changed || !sameCharacter) tabbarDismissPopovers();
    if (changed) {
      try { detailTab = 'card'; } catch (error) { /* detail tabs may be unavailable in tests */ }
      if (typeof saveSetting === 'function') saveSetting('detailTab', 'card');
    }

    baseRender();

    if (changed && typeof detailTabsShow === 'function') detailTabsShow('card');
    if (snapshot) {
      if (snapshot.tab && typeof detailTabsShow === 'function') detailTabsShow(snapshot.tab);
      tabbarRestoreFocus(snapshot.focus);
      tabbarRestoreScroll(snapshot.x, snapshot.y);
    }
    tabbar.detailId = nextId;
  };
  renderDetail.tabbarBound = true;
}

function tabbarBindDetailTabs() {
  if (typeof detailTabsShow !== 'function' || detailTabsShow.tabbarBound) return;
  const baseShow = detailTabsShow;
  detailTabsShow = function (id) {
    if (tabbarCurrentTab() !== id) tabbarDismissPopovers();
    baseShow(id);
  };
  detailTabsShow.tabbarBound = true;
}

function buildTabbar() {
  tabbar.nav = el('nav', 'tabbar');

  TABBAR_ITEMS.forEach((item) => {
    const node = el('button', 'tabbar-item');
    node.type = 'button';
    node.addEventListener('click', item.run);
    tabbar.buttons.push({ item, node });
    tabbar.nav.append(node);
  });

  document.body.append(tabbar.nav);
  document.body.classList.add('has-tabbar');

  /* Gdy otwiera się klawiatura ekranowa, pasek znika, żeby nie zasłaniał pola. */
  input.addEventListener('focus', () => document.body.classList.add('typing'));
  input.addEventListener('blur', () => document.body.classList.remove('typing'));

  new MutationObserver(tabbarRefresh).observe(result, { childList: true });
  languageHooks.push(tabbarRender);
  tabbarRender();
  tabbarRefresh();
}

tabbarBindDetailRender();
tabbarBindDetailTabs();
buildTabbar();
