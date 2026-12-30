/**
 * symbols.mjs — skanier martwych symboli (R-1).
 *
 * Zakres (report-only, nic nie usuwa):
 *   - index.html
 *   - src/js/**  (JS aplikacji)
 *   - src/css/** (CSS)
 *   - worker/**, desktop/** (Node/Electron)
 *   - scripts/** (testy i skrypty — liczą się jako referencje)
 *
 * Co zbiera:
 *   - deklaracje JS (function, class, const/let/var, window.X =) i ich referencje
 *   - id i klasy w HTML vs CSS/JS
 *   - atrybuty data-* vs odczyty w JS/CSS
 *   - selektory klas i custom properties w CSS vs HTML/JS
 *   - nazwy obecne tylko w stringach / tylko w scripts/** (wątpliwe)
 *
 * Metoda heurystyczna (regex + tokeny), nic nie wykonuje plików.
 * Uruchomienie: node scripts/dev/symbols.mjs   (z korzenia repo)
 */

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..', '..');

/* -------------------------------------------------------------------------- */
/* zbieranie plików                                                            */
/* -------------------------------------------------------------------------- */

const JS_DIRS = ['src/js', 'worker', 'desktop', 'scripts'];
const CSS_DIRS = ['src/css'];

function walk(dir, out, exts) {
  let entries;
  try {
    entries = readdirSync(join(ROOT, dir));
  } catch {
    return;
  }
  for (const entry of entries) {
    const rel = join(dir, entry);
    const full = join(ROOT, rel);
    if (entry === '.' || entry.startsWith('.') || entry === 'node_modules') continue;
    const st = readStat(full);
    if (st.isDirectory()) {
      walk(rel, out, exts);
    } else if (exts.some((e) => rel.endsWith(e))) {
      out.push(rel);
    }
  }
}

function readStat(full) {
  // stat bez importu statSync: wystarcza readdirSync z withFileTypes
  return readStatCache.get(full) ?? readStatCacheSet(full);
}
const readStatCache = new Map();
function readStatCacheSet(full) {
  const st = statSync(full);
  readStatCache.set(full, st);
  return st;
}
import { statSync } from 'node:fs';

const jsFiles = [];
const cssFiles = [];
for (const dir of JS_DIRS) walk(dir, jsFiles, ['.js', '.mjs', '.cjs']);
for (const dir of CSS_DIRS) walk(dir, cssFiles, ['.css']);

const fileKind = new Map();
for (const f of jsFiles) fileKind.set(f, 'js');
for (const f of cssFiles) fileKind.set(f, 'css');
fileKind.set('index.html', 'html');

const allFiles = ['index.html', ...jsFiles, ...cssFiles];

/* -------------------------------------------------------------------------- */
/* skanowanie znak po znaku: komentarze -> spacje, stringi -> osobno           */
/* -------------------------------------------------------------------------- */

function scanJs(text) {
  const strings = [];
  const chunks = [];
  const n = text.length;
  let i = 0;
  while (i < n) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '/') {
      let j = text.indexOf('\n', i);
      if (j < 0) j = n;
      chunks.push(' '.repeat(j - i));
      i = j;
      continue;
    }
    if (c === '/' && text[i + 1] === '*') {
      let j = text.indexOf('*/', i + 2);
      if (j < 0) j = n;
      else j += 2;
      chunks.push(text.slice(i, j).replace(/[^\n]/g, ' '));
      i = j;
      continue;
    }
    if (c === '"' || c === "'") {
      const q = c;
      let j = i + 1;
      let content = '';
      while (j < n && text[j] !== q && text[j] !== '\n') {
        if (text[j] === '\\') {
          content += text[j] + text[j + 1];
          j += 2;
        } else {
          content += text[j];
          j += 1;
        }
      }
      strings.push(content);
      chunks.push(q + q);
      i = j + 1;
      continue;
    }
    if (c === '`') {
      let j = i + 1;
      let content = '';
      while (j < n) {
        const d = text[j];
        if (d === '\\') {
          content += text.slice(j, j + 2);
          j += 2;
          continue;
        }
        if (d === '`') break;
        if (d === '$' && text[j + 1] === '{') {
          let depth = 1;
          let k = j + 2;
          while (k < n && depth > 0) {
            const e = text[k];
            if (e === '{') depth += 1;
            else if (e === '}') depth -= 1;
            else if (e === '"' || e === "'") {
              const qq = e;
              k += 1;
              while (k < n && text[k] !== qq) {
                if (text[k] === '\\') k += 1;
                k += 1;
              }
            }
            k += 1;
          }
          chunks.push(text.slice(j, k));
          j = k;
          continue;
        }
        content += d;
        j += 1;
      }
      strings.push(content);
      chunks.push('``');
      i = j + 1;
      continue;
    }
    i += 1;
  }
  return { code: chunks.join(''), strings };
}

function stripBlockComments(text) {
  let out = '';
  let i = 0;
  const n = text.length;
  while (i < n) {
    const at = text.indexOf('/*', i);
    if (at < 0) {
      out += text.slice(i);
      break;
    }
    let end = text.indexOf('*/', at + 2);
    if (end < 0) end = n;
    else end += 2;
    out += text.slice(i, at);
    out += text.slice(at, end).replace(/[^\n]/g, ' ');
    i = end;
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/* indeks linii (dla numerów linii)                                           */
/* -------------------------------------------------------------------------- */

function makeLineIndex(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '\n') starts.push(i + 1);
  }
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

/* -------------------------------------------------------------------------- */
/* czytanie plików                                                            */
/* -------------------------------------------------------------------------- */

const files = new Map(); // rel -> { kind, code, raw, lineOf, tokens, props, stringTokens }
const exactStrings = new Map(); // treść stringa -> liczba

for (const rel of allFiles) {
  const kind = fileKind.get(rel);
  let text = readFileSync(join(ROOT, rel), 'utf8');
  text = text.replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const lineOf = makeLineIndex(text);
  if (kind === 'js') {
    const { code, strings } = scanJs(text);
    const tokens = countWords(code, /(?<![.\w$])([A-Za-z_$][\w$]*)/g);
    files.set(rel, {
      kind, code, raw: text, lineOf, strings, tokens,
      props: countProps(code),
      stringTokens: countStringTokens(strings, exactStrings),
    });
  } else if (kind === 'css') {
    const code = stripBlockComments(text);
    files.set(rel, { kind, code, raw: text, lineOf, strings: [], tokens: new Map(), props: new Map(), stringTokens: new Map() });
  } else {
    // html
    const code = text.replace(/<!--[\s\S]*?-->/g, (m) => ' '.repeat(m.length));
    files.set(rel, { kind, code, raw: text, lineOf, strings: [], tokens: new Map(), props: new Map(), stringTokens: new Map() });
  }
}

function countWords(text, re) {
  const map = new Map();
  for (const m of text.matchAll(re)) {
    map.set(m[1], (map.get(m[1]) || 0) + 1);
  }
  return map;
}

function countProps(code) {
  const map = new Map();
  for (const m of code.matchAll(/\.([A-Za-z_$][\w$]*)/g)) {
    map.set(m[1], (map.get(m[1]) || 0) + 1);
  }
  return map;
}

function countStringTokens(strings, exact) {
  const map = new Map();
  for (const s of strings) {
    exact.set(s, (exact.get(s) || 0) + 1);
    // myślniki zostają: 'chip-label' to jeden token (nazwy klas CSS bywają w stringach)
    for (const w of s.match(/[A-Za-z0-9_$]+(?:-[A-Za-z0-9_$]+)*/g) || []) {
      map.set(w, (map.get(w) || 0) + 1);
    }
  }
  return map;
}

/* -------------------------------------------------------------------------- */
/* sumy globalne                                                               */
/* -------------------------------------------------------------------------- */

const tokensTotal = new Map();
const propsTotal = new Map();
const stringTotal = new Map();

for (const [rel, f] of files) {
  for (const [k, v] of f.tokens) tokensTotal.set(k, (tokensTotal.get(k) || 0) + v);
  for (const [k, v] of f.props) propsTotal.set(k, (propsTotal.get(k) || 0) + v);
  for (const [k, v] of f.stringTokens) stringTotal.set(k, (stringTotal.get(k) || 0) + v);
}

/* -------------------------------------------------------------------------- */
/* deklaracje JS                                                              */
/* -------------------------------------------------------------------------- */

const JS_DECL_RE = [
  [/(?:^|\n)[ \t]*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/g, 'plain'],
  [/(?:^|\n)[ \t]*(?:export\s+)?class\s+([A-Za-z_$][\w$]*)/g, 'plain'],
  [/(?:^|\n)[ \t]*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)/g, 'plain'],
  [/(?:^|\n)[ \t]*(?:window|globalThis)\.([A-Za-z_$][\w$]*)\s*=(?!=)/g, 'window'],
];

const declSites = []; // { name, file, line, kind }
const declCount = new Map();
const windowDeclCount = new Map();

for (const [rel, f] of files) {
  if (f.kind !== 'js') continue;
  for (const [re, kind] of JS_DECL_RE) {
    for (const m of f.code.matchAll(re)) {
      const name = m[1];
      declSites.push({ name, file: rel, line: f.lineOf(m.index), kind });
      declCount.set(name, (declCount.get(name) || 0) + 1);
      if (kind === 'window') windowDeclCount.set(name, (windowDeclCount.get(name) || 0) + 1);
    }
  }
}

/* -------------------------------------------------------------------------- */
/* HTML: id, klasy, data-*                                                    */
/* -------------------------------------------------------------------------- */

const htmlCode = files.get('index.html').code;
const htmlIds = [];
for (const m of htmlCode.matchAll(/\bid=(?:"([^"]+)"|'([^']+)')/g)) {
  htmlIds.push({ id: m[1] || m[2], line: files.get('index.html').lineOf(m.index) });
}
const htmlClasses = new Set();
for (const m of htmlCode.matchAll(/\bclass=(?:"([^"]+)"|'([^']+)')/g)) {
  for (const cls of (m[1] || m[2]).split(/\s+/)) if (cls) htmlClasses.add(cls);
}
const dataAttrs = [];
for (const m of htmlCode.matchAll(/\b(data-[\w-]+)=(?:"[^"]*"|'[^']*')/g)) {
  dataAttrs.push({ attr: m[1], line: files.get('index.html').lineOf(m.index) });
}

function camelCase(name) {
  return name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
}

/* -------------------------------------------------------------------------- */
/* CSS: klasy i custom properties                                             */
/* -------------------------------------------------------------------------- */

const cssClasses = [];
const cssProps = [];
const cssVarRefs = new Set();
let cssConcat = '';

for (const [rel, f] of files) {
  if (f.kind !== 'css') continue;
  cssConcat += f.code + '\n';
  for (const m of f.code.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)) {
    cssClasses.push({ name: m[1], file: rel, line: f.lineOf(m.index) });
  }
  for (const m of f.code.matchAll(/(--[\w-]+)\s*:/g)) {
    cssProps.push({ name: m[1], file: rel, line: f.lineOf(m.index) });
  }
}
for (const m of cssConcat.matchAll(/var\(\s*(--[\w-]+)/g)) {
  cssVarRefs.add(m[1]);
}

let jsCodeConcat = '';
let jsRawConcat = '';
for (const [rel, f] of files) {
  if (f.kind === 'js') {
    jsCodeConcat += f.code + '\n';
    jsRawConcat += f.raw + '\n';
  }
}

/* -------------------------------------------------------------------------- */
/* ocena                                                                     */
/* -------------------------------------------------------------------------- */

const dead = [];        // JS bez referencji
const stringOnly = [];  // JS tylko w stringach
const testsOnly = [];   // JS referencje tylko w scripts/**
const deadIds = [];
const deadData = [];
const deadCssClasses = [];
const deadCssProps = [];

function refFilesOf(name) {
  const out = [];
  for (const [rel, f] of files) {
    const c = (f.tokens.get(name) || 0) + (f.props.get(name) || 0);
    if (c > 0) out.push(rel);
  }
  return out;
}

for (const site of declSites) {
  const name = site.name;
  const plain = tokensTotal.get(name) || 0;
  const props = propsTotal.get(name) || 0;
  const codeRefs = plain - (declCount.get(name) || 0) + props - (windowDeclCount.get(name) || 0);
  const stringRefs = stringTotal.get(name) || 0;
  const entry = { name, file: site.file, line: site.line };
  if (codeRefs > 0) {
    const refFiles = refFilesOf(name);
    if (refFiles.every((r) => r.startsWith('scripts' + sep) || r.startsWith('scripts/'))) {
      testsOnly.push({ ...entry, refs: codeRefs });
    }
  } else if (stringRefs > 0) {
    stringOnly.push({ ...entry, refs: stringRefs });
  } else {
    dead.push(entry);
  }
}

for (const { id, line } of htmlIds) {
  const refs =
    (exactStrings.get(id) || 0) +
    (exactStrings.get('#' + id) || 0) +
    (cssConcat.includes('#' + id) ? 1 : 0);
  if (refs === 0) deadIds.push({ id, line });
}

for (const { attr, line } of dataAttrs) {
  const camel = camelCase(attr);
  const refs =
    (exactStrings.get(attr) || 0) +
    (exactStrings.get('[' + attr + ']') || 0) +
    (tokensTotal.get(camel) || 0) +
    (propsTotal.get(camel) || 0) +
    (jsCodeConcat.includes(attr) ? 1 : 0) +
    (jsRawConcat.includes(attr) ? 1 : 0) +
    (cssConcat.includes('[' + attr) ? 1 : 0);
  if (refs === 0) deadData.push({ attr, line });
}

for (const { name, file, line } of cssClasses) {
  const refs =
    (htmlClasses.has(name) ? 1 : 0) +
    (tokensTotal.get(name) || 0) +
    (stringTotal.get(name) || 0);
  if (refs === 0) deadCssClasses.push({ name, file, line });
}

for (const { name, file, line } of cssProps) {
  if (!cssVarRefs.has(name)) deadCssProps.push({ name, file, line });
}

/* -------------------------------------------------------------------------- */
/* raport                                                                     */
/* -------------------------------------------------------------------------- */

const out = [];
const push = (s) => out.push(s);
const h = (s) => push('\n== ' + s + ' ==');

push('# symbole.mjs — skanier martwych symboli (report-only)');
push('Pliki: ' + allFiles.length + '  js: ' + jsFiles.length + '  css: ' + cssFiles.length + '  + index.html');

push('## 1. JS — deklaracje bez referencji (' + dead.length + ')');
for (const d of dead) push('  ' + d.name + '  ' + d.file + ':' + d.line);

push('## 2. JS — wątpliwe: nazwa tylko w stringach (' + stringOnly.length + ')');
for (const d of stringOnly) push('  ' + d.name + '  ' + d.file + ':' + d.line + '  (refs w stringach: ' + d.refs + ')');

push('## 3. JS — wątpliwe: referencje tylko w scripts/** (' + testsOnly.length + ')');
for (const d of testsOnly) push('  ' + d.name + '  ' + d.file + ':' + d.line + '  (refs: ' + d.refs + ')');

push('## 4. HTML id — brak referencji (' + deadIds.length + ')');
for (const d of deadIds) push('  #' + d.id + '  index.html:' + d.line);

push('## 5. data-* — nigdy odczytane (' + deadData.length + ')');
for (const d of deadData) push('  ' + d.attr + '  index.html:' + d.line);

push('## 6. CSS klasy — nieużywane (' + deadCssClasses.length + ')');
for (const d of deadCssClasses) push('  .' + d.name + '  ' + d.file + ':' + d.line);

push('## 7. CSS custom properties — nieużywane (' + deadCssProps.length + ')');
for (const d of deadCssProps) push('  ' + d.name + '  ' + d.file + ':' + d.line);

push('## PODSUMOWANIE');
push('  martwe JS: ' + dead.length);
push('  tylko w stringach: ' + stringOnly.length);
push('  tylko w scripts/**: ' + testsOnly.length);
push('  martwe id HTML: ' + deadIds.length);
push('  martwe data-*: ' + deadData.length);
push('  martwe klasy CSS: ' + deadCssClasses.length);
push('  martwe custom properties: ' + deadCssProps.length);

console.log(out.join('\n'));