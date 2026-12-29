import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
function test(name, run) { run(); passed++; console.log('OK ' + name); }
function read(path) { return readFileSync(resolve(root, path), 'utf8'); }

function lin(channel) {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}
function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}
function contrast(a, b) {
  const first = luminance(a);
  const second = luminance(b);
  const [hi, lo] = first > second ? [first, second] : [second, first];
  return (hi + 0.05) / (lo + 0.05);
}
function token(css, name) {
  const match = css.match(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ':\\s*(#[0-9a-fA-F]{6})'));
  return match ? match[1] : null;
}

const html = read('index.html');
const base = read('src/css/base.css');
const showcase = read('src/css/showcase.css');
const hub = read('src/css/hub.css');
const farm = read('src/css/farm.css');
const mobile = read('src/css/mobile.css');
const unify = read('src/css/unify.css');
const theme = read('src/css/theme.css');
const system = read('src/css/system.css');
const effects = read('src/css/effects.css');
const app = read('src/js/app.js');
const exportCard = read('src/js/ui/export-card.js');
const detailTabs = read('src/js/ui/detail-tabs.js');
const desktop = read('desktop/main.js');

test('viewport-fit=cover is set', () => {
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1\.0, viewport-fit=cover">/);
});

test('canonical element tokens exist', () => {
  ['fire', 'water', 'grass', 'electric', 'ice', 'wind', 'rock'].forEach((name) => {
    assert.ok(token(base, '--el-' + name), 'missing --el-' + name);
    assert.ok(token(base, '--el-' + name + '-text'), 'missing --el-' + name + '-text');
  });
});

test('showcase and hub use element tokens', () => {
  assert.match(showcase, /--accent:\s*var\(--el-fire\)/);
  assert.match(hub, /--c:\s*var\(--el-fire\)/);
  assert.doesNotMatch(hub, /#ff7a4d/);
  assert.doesNotMatch(showcase, /--accent:\s*#ff7a45/);
});

test('hero colors read CSS tokens with fallback', () => {
  assert.match(app, /getComputedStyle\(document\.documentElement\)\.getPropertyValue\(token\)/);
  assert.match(app, /HERO_ELEMENT_COLORS/);
  const ctx = vm.createContext({
    document: { documentElement: {} },
    getComputedStyle: () => ({ getPropertyValue: (name) => name === '--el-fire' ? ' #d9531e ' : '' })
  });
  vm.runInContext(app.slice(app.indexOf('const HERO_ELEMENT_TOKENS'), app.indexOf('const HERO_FALLBACK_ELEMENTS')), ctx);
  assert.equal(vm.runInContext("heroElementColor('Fire')", ctx), '#d9531e');
  assert.equal(vm.runInContext("heroElementColor('Unknown')", ctx), 'var(--accent)');
});

test('light accent text meets WCAG AA on light surfaces', () => {
  const light = base.slice(base.indexOf(":root[data-theme='light']"));
  const surfaces = ['#ffffff', '#f4f4f7', '#ebebf0'];
  const texts = [
    token(light, '--accent-text'),
    token(light, '--el-fire-text'),
    token(light, '--el-water-text'),
    token(light, '--el-grass-text'),
    token(light, '--el-electric-text'),
    token(light, '--el-ice-text'),
    token(light, '--el-wind-text'),
    token(light, '--el-rock-text')
  ];
  texts.forEach((color) => {
    assert.ok(color, 'missing light text token');
    surfaces.forEach((surface) => {
      assert.ok(contrast(color, surface) >= 4.5, color + ' on ' + surface + ' is ' + contrast(color, surface).toFixed(2));
    });
  });
});

test('accent text is used for listed labels', () => {
  const components = read('src/css/components.css');
  const polish = read('src/css/polish.css');
  const codex = read('src/css/codex.css');
  assert.match(components, /\.rv-line \{[\s\S]*color:\s*var\(--accent-text\)/);
  assert.match(components, /\.guide summary \{[\s\S]*color:\s*var\(--accent-text\)/);
  assert.match(components, /\.guide-link \{[\s\S]*color:\s*var\(--accent-text\)/);
  assert.match(codex, /\.codex-level \{[\s\S]*color:\s*var\(--accent-text\)/);
  assert.match(hub, /\.advice-tag \{[\s\S]*color:\s*var\(--accent-text\)/);
  assert.match(polish, /\.codex-source a \{[\s\S]*color:\s*var\(--accent-text\)/);
  assert.match(read('src/css/unify.css'), /table\.compare td\.better \{[\s\S]*color:\s*var\(--accent-text\)/);
});

test('mobile map launcher does not cover card content', () => {
  assert.match(farm, /@media \(max-width: 760px\) \{[\s\S]*\.map-launcher \{\s*display:\s*none;/);
  assert.match(mobile, /\.map-launcher \{\s*display:\s*none;/);
  assert.match(read('src/css/components.css'), /\.map-launcher\.hidden/);
  assert.match(read('src/css/effects.css'), /\.map-launcher \{ animation: fx-ring/);
  assert.match(html, /viewport-fit=cover/);
});

test('mobile detail tabs use a 2x2 grid with 40px targets', () => {
  assert.match(unify, /grid-template-columns:\s*1fr 1fr/);
  assert.match(farm, /\.detail-tab \{[\s\S]*min-height:\s*40px/);
});

test('system.css loads last and stale load-order comments are gone', () => {
  const sheets = [...html.matchAll(/href="(src\/css\/[^"?]+\.css)/g)].map((match) => match[1]);
  assert.equal(sheets.at(-1), 'src/css/system.css');
  assert.ok(sheets.indexOf('src/css/mobile.css') < sheets.indexOf('src/css/unify.css'));
  assert.ok(sheets.indexOf('src/css/theme.css') < sheets.indexOf('src/css/farm.css'));
  assert.ok(sheets.indexOf('src/css/desktop.css') < sheets.indexOf('src/css/system.css'));
  assert.doesNotMatch(mobile, /Ładowany jako ostatni arkusz/);
  assert.doesNotMatch(theme, /Ładowany jako ostatni arkusz/);
  assert.doesNotMatch(unify, /Ładowany jako ostatni/);
  assert.match(system, /Ładowany jako ostatni arkusz/);
});

test('tabular numbers cover stats, crit, resin, and material counts', () => {
  [
    '.stat-value',
    '.sc-cv',
    '.sc-rv',
    '.rv-line',
    '.tool-big',
    '.farm-reset',
    '.farm-stat b',
    '.codex-mat-count',
    '.cache-banner',
    '.whatif-roll',
    '.opt-rank'
  ].forEach((selector) => {
    assert.match(system, new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\s\\S]*font-variant-numeric:\\s*tabular-nums'));
  });
});

test('keyboard focus rings follow the active accent', () => {
  assert.match(system, /:focus-visible/);
  assert.match(system, /outline:\s*2px solid var\(--focus-ring\)/);
  assert.match(system, /--focus-ring:\s*var\(--accent\)/);
  assert.match(system, /\.character:focus-visible/);
  assert.match(system, /\.detail-tab:focus-visible/);
  assert.match(system, /\.farm-tab:focus-visible/);
  assert.match(system, /summary:focus-visible/);
});

test('elemental polish stays motion-safe and GPU-friendly', () => {
  assert.match(system, /\.sc::before/);
  assert.match(system, /\.character\.selected/);
  assert.match(system, /\.detail-tab-panel\.is-entering/);
  assert.match(system, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(system, /animation:\s*none/);
  assert.match(effects, /prefers-reduced-motion: reduce/);
  assert.match(detailTabs, /is-entering/);
  assert.match(system, /transform:/);
});

test('desktop scrollbars follow the theme and Electron no longer hides them', () => {
  assert.match(system, /scrollbar-color:\s*var\(--scroll-thumb\) var\(--scroll-track\)/);
  assert.match(system, /::-webkit-scrollbar-thumb/);
  assert.doesNotMatch(desktop, /scrollbar-width:\s*none/);
  assert.doesNotMatch(desktop, /HIDE_SCROLLBAR_CSS/);
});

test('winning mobile rules from the layout pass still apply after system.css', () => {
  assert.match(system, /@media \(max-width: 760px\) \{[\s\S]*\.map-launcher \{\s*display:\s*none;/);
  assert.match(system, /grid-template-columns:\s*1fr 1fr/);
  assert.match(system, /\.detail-tab \{[\s\S]*min-height:\s*40px/);
  assert.match(farm, /@media \(max-width: 760px\) \{[\s\S]*\.map-launcher \{\s*display:\s*none;/);
});

test('tinted RV toggles keep foreground text instead of on-accent ink', () => {
  assert.match(system, /\.rv-toggle\.on \{[\s\S]*color:\s*var\(--fg\)/);
  assert.doesNotMatch(system, /\.rv-toggle\.on,\r?\n\.dock-chip\.active/);
});

test('narrow planner and header rules keep tools inside the viewport', () => {
  assert.match(system, /\.tool-row \{[\s\S]*flex-wrap:\s*wrap/);
  assert.match(system, /\.tool select,[\s\S]*min-width:\s*0/);
  assert.match(system, /@media \(max-width: 360px\) \{[\s\S]*\.controls button/);
  assert.match(system, /grid-template-columns:\s*repeat\(7, minmax\(0, 1fr\)\)/);
  assert.match(system, /\.detail-grid \.column,[\s\S]*animation-name:\s*fx-rise/);
  assert.match(system, /\.tool-row \{[\s\S]*flex-direction:\s*column/);
});

test('light Electro filled controls keep readable on-accent text', () => {
  assert.match(system, /--on-accent:\s*#15110b/);
  assert.match(system, /:root\[data-theme='light'\]\[data-element='Electric'\] \{\s*--on-accent:\s*#ffffff;/);
  const light = base.slice(base.indexOf(":root[data-theme='light']"));
  assert.ok(contrast('#ffffff', token(light, '--el-electric')) >= 4.5);
  assert.ok(contrast('#15110b', token(light, '--accent')) >= 4.5);
});

test('PNG export matches showcase rendering constraints', () => {
  assert.match(exportCard, /document\.fonts\.ready/);
  assert.match(exportCard, /Cinzel Variable/);
  assert.match(exportCard, /Nunito Variable/);
  assert.match(exportCard, /EXPORT_SCALE = 2/);
  assert.match(exportCard, /crossOrigin = 'anonymous'/);
  assert.match(exportCard, /showcaseCritValue/);
  assert.match(exportCard, /showcaseWantedProps/);
  assert.match(exportCard, /showcaseSubClass/);
  assert.match(exportCard, /UI_Buff_Element_/);
  assert.match(exportCard, /getImageData/);
  assert.doesNotMatch(exportCard, /ELEMENT_EMOJI/);
  assert.match(exportCard, /EXPORT_FONT_BODY/);
});

console.log('Passed ' + passed + ' visual regression tests.');
