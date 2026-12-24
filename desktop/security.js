/* Wspólne reguły bezpieczeństwa procesu głównego Electrona. */
const EXTERNAL_HOSTS = new Set([
  'github.com',
  'gumakulka.github.io',
  'genshin-impact-map.appsample.com',
  'act.hoyolab.com',
  'yuanshen.site',
  'game8.co',
  'genshin.gg',
  'genshin-impact.fandom.com',
  'gi.yatta.moe',
  'enka.network'
]);

const PAGE_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' https://enka.network https://gi.yatta.moe; frame-src https://genshin-impact-map.appsample.com; connect-src https://genshin-proxy.klaun970.workers.dev https://raw.githubusercontent.com; object-src 'none'; base-uri 'none'; form-action 'self'";

function safeExternal(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (!EXTERNAL_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed.href;
  } catch (error) {
    return null;
  }
}

function isAllowedHost(hostHeader, port) {
  return typeof hostHeader === 'string' && Number.isInteger(port) && port > 0 && hostHeader === '127.0.0.1:' + port;
}

module.exports = { EXTERNAL_HOSTS, PAGE_CSP, safeExternal, isAllowedHost };
