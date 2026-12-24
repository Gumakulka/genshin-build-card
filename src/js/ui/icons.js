/* Ikony z biblioteki Lucide (licencja ISC), hostowane lokalnie w src/icons/. Kolor bierze się z CSS (maska),
   więc ikona dopasowuje się do motywu i do koloru tekstu. */
const ICON_BASE = new URL('src/icons/', document.baseURI).href;
const ICON_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function icon(name, className) {
  const node = document.createElement('span');
  node.className = className ? 'ico ' + className : 'ico';
  node.setAttribute('aria-hidden', 'true');
  if (ICON_NAME.test(name)) node.style.setProperty('--ico', 'url("' + ICON_BASE + name + '.svg")');
  return node;
}

function setLabel(node, iconName, text) {
  node.replaceChildren(icon(iconName), document.createTextNode(text));
}
