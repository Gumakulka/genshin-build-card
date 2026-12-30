import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Emoji do wykrycia: pełny blok emoji (U+1F000+), przedział 2300–2BFF (⭐ U+2B50
// itd.) oraz selektory wariantów (U+FE0F), z wyciętą gwiazdą U+2605 — ★ w
// notacji rzadkości ("5★") jest symbolem typograficznym jak ELEMENT_EMOJI i
// zostaje w kodzie jako dana.
const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2300}-\u{2604}\u{2606}-\u{2BFF}\u{FE00}-\u{FE0F}]/u;

const CLEANED_FILES = [
  'src/js/data/texts.js',
  'src/js/ui/compare.js',
  'src/js/features/guide.js'
];

let passed = 0;
function test(name, check) {
  check();
  passed += 1;
  console.log('OK ' + name);
}

function assertNoEmoji(file) {
  const src = readFileSync(resolve(root, file), 'utf8');
  const bad = EMOJI_RE.exec(src);
  if (bad) {
    const context = src.slice(Math.max(0, bad.index - 30), bad.index + 30);
    assert.fail(file + ': emoji ' + JSON.stringify(bad[0]) + ' na pozycji ' + bad.index + ' → ' + JSON.stringify(context));
  }
}

test('emoji regex catches real emoji but allows the rarity star', () => {
  assert.match('\u2B50', EMOJI_RE); // ⭐
  assert.match('\u{1F5FA}\uFE0F', EMOJI_RE); // 🗺️
  assert.match('\u{2138}\uFE0F', EMOJI_RE); // ℹ️
  assert.match('\u26A0\uFE0F', EMOJI_RE); // ⚠️
  assert.match('\u2705', EMOJI_RE); // ✅
  assert.doesNotMatch('5\u2605', EMOJI_RE); // 5★ — notacja rzadkości
  assert.doesNotMatch('4\u2605 weapon', EMOJI_RE);
});

test('texts.js has no emoji in UI strings', () => {
  assertNoEmoji('src/js/data/texts.js');
});

test('compare.js has no emoji in UI strings', () => {
  assertNoEmoji('src/js/ui/compare.js');
});

test('guide.js has no emoji in UI strings', () => {
  assertNoEmoji('src/js/features/guide.js');
});

test('ELEMENT_EMOJI stays in constants.js as data (out of cleanup scope)', () => {
  const src = readFileSync(resolve(root, 'src/js/data/constants.js'), 'utf8');
  assert.ok(src.includes('ELEMENT_EMOJI'), 'ELEMENT_EMOJI zniknął z constants.js');
});

console.log(passed + ' testów przeszło.');