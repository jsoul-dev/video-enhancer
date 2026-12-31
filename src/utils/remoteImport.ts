import { GM_xmlhttpRequest } from '$';

const RAW_FILE_HOSTS = new Set(['raw.githubusercontent.com', 'gist.githubusercontent.com']);

export function isRemoteConfigUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!/^https?:\/\/\S+$/i.test(trimmed)) return false;

  try {
    const parsed = new URL(trimmed);
    const path = parsed.pathname.toLowerCase();
    if (path.endsWith('.txt') || path.endsWith('.json')) return true;
    return RAW_FILE_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function fetchRemoteText(rawUrl: string): Promise<string> {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return Promise.reject(new Error('Enter a valid http:// or https:// URL.'));
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return Promise.reject(new Error('Only http:// and https:// URLs are supported.'));
  }

  if (typeof GM_xmlhttpRequest === 'function') {
    return new Promise<string>((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url: parsed.href,
        timeout: 15000,
        onload: (res) => {
          if (res.status >= 200 && res.status < 300) {
            resolve(res.responseText ?? '');
          } else {
            reject(new Error(`Server returned HTTP ${res.status}.`));
          }
        },
        onerror: () => reject(new Error('Network request failed. Check the URL or connection.')),
        ontimeout: () => reject(new Error('Request timed out after 15 seconds.')),
      });
    });
  }

  return fetch(parsed.href).then(async (res) => {
    if (!res.ok) throw new Error(`Server returned HTTP ${res.status}.`);
    return res.text();
  });
}
