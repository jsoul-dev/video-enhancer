const YOUTUBE_ROOT_HOSTS = new Set(['youtube.com', 'youtube-nocookie.com']);

export function isTopFrame(): boolean {
  try {
    return window.top === window.self;
  } catch {
    return false;
  }
}

export function normalizeHost(raw: string): string | null {
  let value = raw.trim().toLowerCase();
  if (!value) return null;

  // Strip wildcard prefixes users often paste from adblockers or browser rules.
  value = value.replace(/^\*\./, '');

  try {
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`;
    const parsed = new URL(withScheme);
    value = parsed.hostname.toLowerCase();
  } catch {
    value = value.split(/[/?#]/)[0]?.replace(/:\d+$/, '') ?? '';
  }

  value = value.replace(/^www\./, '').replace(/\.+$/, '');
  if (!value || value.length > 253) return null;
  if (!/^[a-z0-9.-]+$/.test(value) && !/^\[[0-9a-f:]+\]$/.test(value)) return null;
  if (value.includes('..') || value.startsWith('.') || value.startsWith('-')) return null;

  return value;
}

export function parseHostList(input: string): string[] {
  const tokens = input.split(/[\s,;]+/);
  const seen = new Set<string>();
  const out: string[] = [];

  for (const token of tokens) {
    const normalized = normalizeHost(token);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(normalized);
  }

  return out;
}

export function isYouTubeHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  for (const root of YOUTUBE_ROOT_HOSTS) {
    if (host === root || host.endsWith(`.${root}`)) return true;
  }
  return false;
}

export function isYouTubeEmbedPath(pathname: string): boolean {
  return pathname.toLowerCase().startsWith('/embed/');
}

export function isYouTubeEmbedFrame(): boolean {
  return isYouTubeHost(location.hostname) && isYouTubeEmbedPath(location.pathname);
}

export function isYouTubeRegularPage(): boolean {
  return isYouTubeHost(location.hostname) && !isYouTubeEmbedPath(location.pathname);
}

export function getEmbedParentHost(): string | null {
  try {
    const origins = location.ancestorOrigins;
    if (origins && origins.length > 0) {
      const topOrigin = origins[origins.length - 1];
      if (topOrigin && topOrigin !== 'null') {
        return normalizeHost(topOrigin);
      }
    }
  } catch {
    // ancestorOrigins is unavailable in Firefox or opaque origins.
  }

  if (document.referrer) {
    return normalizeHost(document.referrer);
  }

  return null;
}

export function getCurrentSiteHost(): string {
  return normalizeHost(location.hostname) ?? location.hostname.toLowerCase();
}

export function getEffectiveHost(): string {
  if (isYouTubeEmbedFrame()) {
    return getEmbedParentHost() ?? getCurrentSiteHost();
  }
  return getCurrentSiteHost();
}

export function isHostExcluded(hostname: string, excludedHosts: readonly string[]): boolean {
  const target = normalizeHost(hostname);
  if (!target) return false;

  return excludedHosts.some((entry) => {
    const rule = normalizeHost(entry);
    if (!rule) return false;
    return target === rule || target.endsWith(`.${rule}`);
  });
}

export function shouldRunMediaFeatures(excludedHosts: readonly string[]): boolean {
  if (isYouTubeRegularPage()) return false;
  if (isYouTubeEmbedFrame()) {
    const parentHost = getEmbedParentHost();
    if (parentHost && isHostExcluded(parentHost, excludedHosts)) return false;
    return true;
  }
  return !isHostExcluded(location.hostname, excludedHosts);
}
