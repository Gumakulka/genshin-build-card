/* Ostatnio sprawdzani i ulubieni gracze. */
/* Ten sam limit co przy wczytywaniu ulubionych z pliku (MENU_MAX_IMPORT w menu.js), żeby dodanie jednego gracza nie kasowało reszty. */
const FAVORITES_LIMIT = 200;

function rememberPlayer(uid, nickname) {
  const before = state.recent.map((item) => item.uid);
  /* Defense in depth: the caller already sanitizes, but the cap must hold even if a future caller forgets. */
  const clean = String(nickname || '').slice(0, PLAYER_NICK_MAX);
  state.recent = [{ uid, nickname: clean }].concat(state.recent.filter((item) => item.uid !== uid)).slice(0, RECENT_LIMIT);
  state.favorites.forEach((item) => {
    if (item.uid === uid) item.nickname = clean;
  });
  saveJsonSetting('recent', state.recent);
  saveJsonSetting('favorites', state.favorites);
  before.forEach((oldUid) => {
    const keep = state.recent.some((item) => item.uid === oldUid) || isFavorite(oldUid);
    if (!keep) removeKey('offline-' + oldUid);
  });
  renderRecent();
  renderFavorites();
}

function playerChip(item, prefix) {
  const button = el('button', 'chip recent-chip', prefix + (item.nickname || '?') + ' · ' + item.uid);
  button.type = 'button';
  button.addEventListener('click', () => {
    input.value = item.uid;
    search(item.uid);
  });
  return button;
}

function renderRecent() {
  recentBox.textContent = '';
  const items = state.recent.filter((item) => item && /^\d{9}$/.test(String(item.uid)));
  if (!items.length) return;
  recentBox.append(el('span', 'recent-label', t('recent')));
  items.forEach((item) => recentBox.append(playerChip(item, '')));
}

function isFavorite(uid) {
  return state.favorites.some((item) => item.uid === uid);
}

function toggleFavorite(data) {
  const uid = data.uid;
  if (isFavorite(uid)) {
    state.favorites = state.favorites.filter((item) => item.uid !== uid);
  } else {
    state.favorites = state.favorites.concat({ uid, nickname: data.playerInfo.nickname }).slice(-FAVORITES_LIMIT);
  }
  saveJsonSetting('favorites', state.favorites);
  renderFavorites();
}

function renderFavorites() {
  favoritesBox.textContent = '';
  const items = state.favorites.filter((item) => item && /^\d{9}$/.test(String(item.uid)));
  if (!items.length) return;
  favoritesBox.append(el('span', 'recent-label', t('favorites')));
  items.forEach((item) => favoritesBox.append(playerChip(item, '⭐ ')));
}
