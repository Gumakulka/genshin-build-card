/* Panel mapy: osobna karta z pełną mapą Teyvatu i osobna karta do szukania znaczników.
   Wyszukiwanie nie zmienia już głównej mapy. */
const MAP_HOME = 'https://genshin-impact-map.appsample.com/';
const MAP_BASE = MAP_HOME + 'location?names=';
const MAP_HOYOLAB = 'https://act.hoyolab.com/ys/app/interactive-map/index.html';
const MAP_OTHER = [
  ['HoYoLAB', MAP_HOYOLAB],
  ['Kongying Tavern', 'https://yuanshen.site/'],
  ['AppSample', MAP_HOME]
];
const MAP_PRESETS = [
  { id: 'artifacts', pl: 'Fodder artefaktów', en: 'Artifact fodder', names: 'Artifact' },
  { id: 'ore', pl: 'Kryształy i ruda', en: 'Crystal ore', names: 'Crystal Chunk,Magical Crystal Chunk,White Iron Chunk,Iron Chunk' },
  { id: 'specialties', pl: 'Specjały lokalne', en: 'Local specialties', names: 'Jueyun Chili,Calla Lily,Qingxin,Small Lamp Grass,Violetgrass,Cecilia,Silk Flower,Dandelion Seed,Glaze Lily,Philanemo Mushroom,Cor Lapis,Wolfhook,Noctilucous Jade,Windwheel Aster,Valberry,Starconch,Crystal Marrow,Sea Ganoderma,Naku Weed,Dendrobium,Sakura Bloom,Amakumo Fruit,Sango Pearl,Onikabuto,Fluorescent Fungus,Nilotpala Lotus,Kalpalata Lotus,Rukkhashava Mushrooms,Padisarah' },
  { id: 'bosses', pl: 'Bossowie', en: 'Bosses', names: 'Anemo Hypostasis,Cryo Regisvine,Electro Hypostasis,Oceanid,Pyro Regisvine,Geo Hypostasis,Primo Geovishap,Cryo Hypostasis,Maguu Kenki,Pyro Hypostasis,Perpetual Mechanical Array,Hydro Hypostasis,Electro Regisvine,Thunder Manifestation,Aeonblight Drake,Dendro Hypostasis,Setekh Wenut' },
  { id: 'domains', pl: 'Domeny', en: 'Domains', names: 'Domain' }
];

const SPECIALTY_NAMES = [
  'Jueyun Chili', 'Calla Lily', 'Qingxin', 'Small Lamp Grass', 'Violetgrass', 'Cecilia', 'Silk Flower',
  'Dandelion Seed', 'Glaze Lily', 'Philanemo Mushroom', 'Cor Lapis', 'Wolfhook', 'Noctilucous Jade',
  'Windwheel Aster', 'Valberry', 'Starconch', 'Crystal Marrow', 'Sea Ganoderma', 'Naku Weed', 'Dendrobium',
  'Sakura Bloom', 'Amakumo Fruit', 'Sango Pearl', 'Onikabuto', 'Fluorescent Fungus', 'Lumenspar',
  'Nilotpala Lotus', 'Kalpalata Lotus', 'Rukkhashava Mushroom', 'Padisarah', 'Viparyas', 'Zaytun Peach',
  'Sumeru Rose', 'Mist Flower Corolla', 'Flaming Flower Stamen', 'Electro Crystal', 'Starsilver',
  'Strange Tooth', 'Crimson Agate', 'Scarlet Quartz', 'Amethyst Lump', 'Ores', 'Iron Chunk',
  'White Iron Chunk', 'Crystal Chunk', 'Magical Crystal Chunk'
];

const dock = {
  open: false,
  wide: false,
  mode: 'home',
  searchNames: '',
  preset: '',
  loadedHome: false,
  loadedSearch: '',
  timer: null,
  built: false
};

const dockNodes = {};

function mapSafeUrl(url) {
  try {
    const parsed = new URL(String(url));
    if (parsed.protocol !== 'https:') return '';
    const host = parsed.hostname.toLowerCase();
    if (host !== 'genshin-impact-map.appsample.com' && host !== 'act.hoyolab.com' && host !== 'yuanshen.site') return '';
    if (parsed.username || parsed.password) return '';
    return parsed.href;
  } catch (error) {
    return '';
  }
}

function mapUrl(names) {
  const clean = cleanSearch(names);
  const url = clean ? MAP_BASE + encodeURIComponent(clean) : MAP_HOME;
  return mapSafeUrl(url) || MAP_HOME;
}

function cleanSearch(value) {
  return String(value).replace(/[^A-Za-z0-9 ,'\-().:+&!]/g, '').replace(/\s+/g, ' ').trim().slice(0, 480);
}

function mapPreset(id) {
  return MAP_PRESETS.find((item) => item.id === id) || null;
}

function mapPresetUrl(id) {
  const preset = mapPreset(id);
  return preset ? mapUrl(preset.names) : '';
}

function mapDockText(pl, en) {
  if (typeof gt === 'function') return gt(pl, en);
  return typeof state !== 'undefined' && state.lang === 'pl' ? pl : en;
}

function createMapFrame(title) {
  const frame = document.createElement('iframe');
  frame.title = title;
  frame.referrerPolicy = 'no-referrer';
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox');
  return frame;
}

function markFrameReady(container) {
  container.classList.add('ready');
  clearTimeout(dock.timer);
}

function loadHomeMap() {
  if (dock.loadedHome) return;
  dock.loadedHome = true;

  dockNodes.homeFrame.classList.remove('ready');
  dockNodes.homeIframe.src = MAP_HOME;

  dock.timer = setTimeout(() => {
    if (!dockNodes.homeFrame.classList.contains('ready')) dockNodes.note.classList.add('warn');
  }, 12000);
}

function loadSearchMap() {
  if (dock.loadedSearch === dock.searchNames) return;
  dock.loadedSearch = dock.searchNames;

  dockNodes.searchFrame.classList.remove('ready');
  dockNodes.searchIframe.src = mapUrl(dock.searchNames);

  dock.timer = setTimeout(() => {
    if (!dockNodes.searchFrame.classList.contains('ready')) dockNodes.note.classList.add('warn');
  }, 12000);
}

function setMapMode(mode) {
  dock.mode = mode;
  if (mode === 'home') dock.preset = '';

  dockNodes.homeFrame.hidden = mode !== 'home';
  dockNodes.searchFrame.hidden = mode !== 'search';
  dockNodes.searchForm.hidden = mode !== 'search';

  dockNodes.homeTab.classList.toggle('active', mode === 'home');
  dockNodes.searchTab.classList.toggle('active', mode === 'search');

  renderDock();

  if (mode === 'home') loadHomeMap();
  else loadSearchMap();
}

function mapDockApplyPreset(id) {
  const preset = mapPreset(id);
  if (!preset) return false;
  const url = mapPresetUrl(preset.id);
  if (!url) return false;
  dock.preset = preset.id;
  dock.searchNames = cleanSearch(preset.names);
  if (dockNodes.input) dockNodes.input.value = preset.names.slice(0, 80);
  setMapMode('search');
  return true;
}

function mapDockOpenPreset(id) {
  if (!dock.built) return false;
  if (!mapPreset(id)) return false;
  setDockOpen(true);
  return mapDockApplyPreset(id);
}

function renderDock() {
  if (!dock.built) return;

  setLabel(dockNodes.title, 'map', dock.mode === 'home' ? mapDockText('Mapa Teyvatu', 'Teyvat map') : mapDockText('Szukaj znaczników', 'Marker search'));
  setLabel(dockNodes.close, 'x', mapDockText('Zamknij', 'Close'));
  dockNodes.size.replaceChildren(icon(dock.wide ? 'minimize-2' : 'maximize-2'));
  dockNodes.size.title = dock.wide ? mapDockText('Węższy panel', 'Narrower panel') : mapDockText('Szerszy panel', 'Wider panel');
  setLabel(dockNodes.launcher, 'map', mapDockText('Mapa', 'Map'));

  dockNodes.homeTab.textContent = mapDockText('Mapa Teyvatu', 'Teyvat map');
  dockNodes.searchTab.textContent = mapDockText('Szukaj znaczników', 'Marker search');

  if (dockNodes.presets) {
    dockNodes.presets.replaceChildren();
    MAP_PRESETS.forEach((preset) => {
      const chip = el('button', 'dock-chip' + (dock.preset === preset.id ? ' active' : ''), mapDockText(preset.pl, preset.en));
      chip.type = 'button';
      chip.addEventListener('click', () => mapDockApplyPreset(preset.id));
      dockNodes.presets.append(chip);
    });
  }

  if (dock.mode === 'home') {
    dockNodes.hint.textContent = mapDockText('Pełna mapa Teyvatu. Szybkie trasy farmienia są na chipach poniżej.', 'Full Teyvat map. Farming route chips are below.');
    dockNodes.note.textContent = mapDockText('Mapa pochodzi z AppSample. Jeśli się nie pokazuje, otwórz ją w nowej karcie.', 'The map comes from AppSample. If it does not show, open it in a new tab.');
    dockNodes.open.href = mapSafeUrl(MAP_HOME) || MAP_HOME;
  } else {
    dockNodes.hint.textContent = mapDockText('Wpisz angielską nazwę znacznika albo wybierz preset farmienia.', 'Enter an English marker name or pick a farming preset.');
    dockNodes.input.placeholder = mapDockText('Szukaj znacznika, np. Jueyun Chili', 'Search a marker, e.g. Jueyun Chili');
    dockNodes.note.textContent = mapDockText('Wyniki wyszukiwania pochodzą z AppSample. Baza znaczników kończy się na Sumeru.', 'Search results come from AppSample. The marker database ends at Sumeru.');
    dockNodes.open.href = mapUrl(dock.searchNames);
  }

  dockNodes.searchButton.textContent = mapDockText('Szukaj', 'Search');
  dockNodes.homeSkeleton.textContent = mapDockText('Ładowanie mapy...', 'Loading the map...');
  dockNodes.searchSkeleton.textContent = mapDockText('Ładowanie wyników...', 'Loading results...');
  setLabel(dockNodes.open, 'external-link', mapDockText('Otwórz w nowej karcie', 'Open in a new tab'));
}

function setDockOpen(open) {
  dock.open = open;
  dockNodes.dock.classList.toggle('open', open);
  dockNodes.launcher.classList.toggle('hidden', open);
  dockNodes.dock.setAttribute('aria-hidden', String(!open));
  document.body.classList.toggle('map-open', open);
}

function mapDockOpen(preset) {
  if (!dock.built) return;
  setDockOpen(true);
  if (preset && preset !== 'search' && mapDockApplyPreset(preset)) return;
  if (preset === 'search' && dock.searchNames) {
    setMapMode('search');
    return;
  }
  setMapMode('home');
}

function closeDock() {
  setDockOpen(false);
}

function toggleDockWidth() {
  dock.wide = !dock.wide;
  saveSetting('dockWide', dock.wide ? '1' : '0');
  document.body.classList.toggle('map-wide', dock.wide);
  renderDock();
}

function buildDockHeader() {
  const header = el('div', 'dock-header');
  dockNodes.title = el('span', 'dock-title');

  const actions = el('div', 'dock-actions');
  dockNodes.size = el('button', 'dock-size');
  dockNodes.size.type = 'button';
  dockNodes.size.addEventListener('click', toggleDockWidth);

  dockNodes.close = el('button', 'dock-close');
  dockNodes.close.type = 'button';
  dockNodes.close.addEventListener('click', closeDock);

  actions.append(dockNodes.size, dockNodes.close);
  header.append(dockNodes.title, actions);
  return header;
}

function buildMapTabs() {
  const tabs = el('div', 'dock-tabs');

  dockNodes.homeTab = el('button', 'dock-tab active');
  dockNodes.homeTab.type = 'button';
  dockNodes.homeTab.addEventListener('click', () => setMapMode('home'));

  dockNodes.searchTab = el('button', 'dock-tab');
  dockNodes.searchTab.type = 'button';
  dockNodes.searchTab.addEventListener('click', () => setMapMode('search'));

  tabs.append(dockNodes.homeTab, dockNodes.searchTab);
  return tabs;
}

function buildDockBody() {
  const body = el('div', 'dock-body');
  dockNodes.hint = el('p', 'dock-hint');

  dockNodes.searchForm = el('form', 'dock-search');
  dockNodes.searchForm.hidden = true;
  dockNodes.input = document.createElement('input');
  dockNodes.input.type = 'text';
  dockNodes.input.maxLength = 80;
  dockNodes.input.setAttribute('list', 'dock-names');

  const datalist = document.createElement('datalist');
  datalist.id = 'dock-names';
  SPECIALTY_NAMES.forEach((name) => {
    const option = document.createElement('option');
    option.value = name;
    datalist.append(option);
  });

  dockNodes.searchButton = el('button', 'action-button');
  dockNodes.searchButton.type = 'submit';

  dockNodes.searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    dock.preset = '';
    dock.searchNames = cleanSearch(dockNodes.input.value);
    renderDock();
    setMapMode('search');
  });

  dockNodes.searchForm.append(dockNodes.input, dockNodes.searchButton, datalist);
  dockNodes.presets = el('div', 'dock-chips');
  dockNodes.presets.setAttribute('role', 'group');
  dockNodes.presets.setAttribute('aria-label', 'Farming map presets');
  body.append(buildMapTabs(), dockNodes.hint, dockNodes.presets, dockNodes.searchForm);
  return body;
}

function buildDockFooter() {
  const footer = el('div', 'dock-footer');
  dockNodes.note = el('p', 'map-note');

  dockNodes.open = el('a', 'guide-link');
  dockNodes.open.target = '_blank';
  dockNodes.open.rel = 'noopener noreferrer';

  footer.append(dockNodes.note, dockNodes.open);

  MAP_OTHER.forEach(([label, url]) => {
    const href = mapSafeUrl(url);
    if (!href) return;
    const link = el('a', 'guide-link', label);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    footer.append(link);
  });

  return footer;
}

function buildDock() {
  const panel = el('aside', 'map-dock');
  panel.setAttribute('aria-label', 'Map');
  panel.setAttribute('aria-hidden', 'true');

  dockNodes.homeFrame = el('div', 'dock-frame');
  dockNodes.homeSkeleton = el('div', 'map-skeleton');
  dockNodes.homeIframe = createMapFrame('Genshin Impact map');
  dockNodes.homeIframe.addEventListener('load', () => markFrameReady(dockNodes.homeFrame));
  dockNodes.homeFrame.append(el('div', 'dock-loader'), dockNodes.homeSkeleton, dockNodes.homeIframe);

  dockNodes.searchFrame = el('div', 'dock-frame');
  dockNodes.searchFrame.hidden = true;
  dockNodes.searchSkeleton = el('div', 'map-skeleton');
  dockNodes.searchIframe = createMapFrame('Genshin Impact marker search');
  dockNodes.searchIframe.addEventListener('load', () => markFrameReady(dockNodes.searchFrame));
  dockNodes.searchFrame.append(el('div', 'dock-loader'), dockNodes.searchSkeleton, dockNodes.searchIframe);

  panel.append(buildDockHeader(), buildDockBody(), dockNodes.homeFrame, dockNodes.searchFrame, buildDockFooter());
  dockNodes.dock = panel;

  dockNodes.launcher = el('button', 'map-launcher');
  dockNodes.launcher.type = 'button';
  dockNodes.launcher.addEventListener('click', () => mapDockOpen());

  document.body.append(panel, dockNodes.launcher);

  dock.wide = loadSetting('dockWide', '0') === '1';
  document.body.classList.toggle('map-wide', dock.wide);
  dock.built = true;
  renderDock();
}

if (typeof document !== 'undefined' && typeof el === 'function' && typeof languageHooks !== 'undefined') {
  languageHooks.push(renderDock);
  buildDock();
}
