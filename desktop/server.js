/* Lokalny serwer plików dla okna Electrona. Bez zależności od Electrona, żeby dało się go testować w Node. */
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { PAGE_CSP, isAllowedHost } = require('./security');

const PREFERRED_PORT = 5500;
const ASSET_FILES = new Set(['logo.jpg', 'favicon.png']);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2'
};
const IMMUTABLE_EXT = new Set(['.woff2', '.svg', '.png', '.jpg']);
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': PAGE_CSP + "; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer'
};

function cacheControlFor(filePath) {
  return IMMUTABLE_EXT.has(path.extname(filePath)) ? 'public, max-age=3600' : 'no-cache';
}

function etagFor(stat, data) {
  const hash = crypto.createHash('sha1').update(data).digest('base64');
  return '"' + stat.size.toString(16) + '-' + hash + '"';
}

function matchesEtag(header, etag) {
  if (typeof header !== 'string' || !header) return false;
  return header.split(',').some((part) => {
    const token = part.trim();
    return token === etag || token === 'W/' + etag || token === '*';
  });
}

function isInside(parent, child) {
  const root = path.resolve(parent);
  const target = path.resolve(child);
  return target === root || target.startsWith(root + path.sep);
}

function resolveFile(name, root, assets) {
  if (typeof name !== 'string' || !name) return null;
  if (name.includes('..') || name.includes('\\') || name.includes('\0')) return null;
  if (name === 'index.html') {
    const file = path.join(root, 'index.html');
    return isInside(root, file) ? file : null;
  }
  if (name.startsWith('src/') && TYPES[path.extname(name)]) {
    const file = path.join(root, name);
    return isInside(path.join(root, 'src'), file) ? file : null;
  }
  if (name.startsWith('build/') && ASSET_FILES.has(name.slice(6))) {
    const file = path.join(assets, name.slice(6));
    return isInside(assets, file) ? file : null;
  }
  return null;
}

function send(res, status, type, body, extra) {
  res.writeHead(status, { ...SECURITY_HEADERS, 'Cache-Control': 'no-store', 'Content-Type': type, ...extra });
  res.end(body);
}

function listen(server, port, assignPort) {
  return new Promise((resolve, reject) => {
    const onError = (error) => {
      server.removeListener('listening', onListening);
      reject(error);
    };
    const onListening = () => {
      server.removeListener('error', onError);
      const actual = server.address().port;
      if (assignPort) assignPort(actual);
      resolve(actual);
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, '127.0.0.1');
  });
}

function createRequestHandler(options, getPort) {
  const root = options.root;
  const assets = options.assets;
  return (req, res) => {
    const actualPort = getPort();
    if (!isAllowedHost(req.headers.host, actualPort)) {
      send(res, 403, 'text/plain; charset=utf-8', 'Forbidden');
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      send(res, 405, 'text/plain; charset=utf-8', 'Method not allowed');
      return;
    }
    let name;
    try {
      const requested = new URL(req.url, 'http://127.0.0.1').pathname;
      name = decodeURIComponent(requested).replace(/^\/+/, '') || 'index.html';
    } catch (error) {
      send(res, 400, 'text/plain; charset=utf-8', 'Bad request');
      return;
    }
    const file = resolveFile(name, root, assets);
    if (!file) {
      send(res, 404, 'text/plain; charset=utf-8', 'Not found');
      return;
    }
    fs.stat(file, (statError, stat) => {
      if (statError || !stat.isFile()) {
        send(res, 404, 'text/plain; charset=utf-8', 'Not found');
        return;
      }
      fs.readFile(file, (error, data) => {
        if (error) {
          send(res, 404, 'text/plain; charset=utf-8', 'Not found');
          return;
        }
        const etag = etagFor(stat, data);
        const headers = {
          ...SECURITY_HEADERS,
          'Cache-Control': cacheControlFor(file),
          ETag: etag,
          'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream'
        };
        if (matchesEtag(req.headers['if-none-match'], etag)) {
          res.writeHead(304, headers);
          res.end();
          return;
        }
        headers['Content-Length'] = data.length;
        res.writeHead(200, headers);
        res.end(req.method === 'HEAD' ? undefined : data);
      });
    });
  };
}

async function startLocalServer(options) {
  const preferredPort = Number.isInteger(options.preferredPort) ? options.preferredPort : PREFERRED_PORT;
  let actualPort = 0;
  const server = http.createServer(createRequestHandler(options, () => actualPort));
  const ports = preferredPort > 0 ? [preferredPort, 0] : [0];
  for (const port of ports) {
    try {
      actualPort = await listen(server, port, (actual) => { actualPort = actual; });
      const fallbackPortWarning = preferredPort === PREFERRED_PORT && actualPort !== PREFERRED_PORT;
      return {
        server,
        port: actualPort,
        url: 'http://127.0.0.1:' + actualPort + '/',
        fallbackPortWarning,
        close: () => new Promise((resolve) => server.close(() => resolve()))
      };
    } catch (error) {
      if (options.logError) options.logError(error);
    }
  }
  return null;
}

module.exports = {
  PREFERRED_PORT,
  TYPES,
  SECURITY_HEADERS,
  resolveFile,
  cacheControlFor,
  startLocalServer
};
