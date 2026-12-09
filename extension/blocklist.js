const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function normalizeEntry(value) {
  const input = value.trim();
  const scheme = input.match(/^[a-z][a-z0-9+.-]*:\/\//i)?.[0];
  const authority = input.slice(scheme?.length ?? 0).split(/[/?]/, 1)[0];
  let url;
  try {
    if (!authority || authority.endsWith(':') || /[\s\\#]/.test(input)) throw new Error();
    url = new URL(scheme ? input : `https://${input}`);
    if (!['http:', 'https:'].includes(url.protocol) ||
        url.username || url.password || url.hostname.includes('*')) throw new Error();
  } catch {
    throw new Error('Enter a domain or HTTP(S) URL without a fragment, like example.org/news.');
  }

  const hostname = url.hostname.replace(/\.$/, '');
  const path = url.pathname === '/' && !url.search ? '' : url.pathname + url.search;
  const explicitPort = authority.match(/:(\d+)$/)?.[1];
  const port = explicitPort === undefined ? '' : String(Number(explicitPort));
  return { value: hostname + (port ? `:${port}` : '') + path, hostname, port, path };
}

export function entryPattern({ hostname, port, path }) {
  const includeSubdomains = !path && !port && !hostname.startsWith('[') && !/^\d+(\.\d+){3}$/.test(hostname);
  const subdomains = includeSubdomains ? '(?:[^./:@]+\\.)*' : '';
  const authority = `(?:[^/?#]*@)?${subdomains}${escapeRegex(hostname)}\\.?`;
  const origin = port === '80' || port === '443'
    ? `(?:https?://${authority}:${port}|${port === '80' ? 'http' : 'https'}://${authority})`
    : `https?://${authority}${port ? `:${port}` : '(?::[0-9]+)?'}`;
  return `^${origin}` +
    (path ? escapeRegex(path) + '.*' : '(?:[/?#].*|$)');
}

export function makeBlockRule(entry, id, blockedPage) {
  return {
    id,
    action: { type: 'redirect', redirect: { regexSubstitution: `${blockedPage}#\\0` } },
    condition: {
      regexFilter: entryPattern(entry),
      isUrlFilterCaseSensitive: true,
      resourceTypes: ['main_frame'],
    },
  };
}
