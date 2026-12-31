const store = new Map();
const listeners = new Map();

export function GM_getValue(key, defaultValue) {
  return store.has(key) ? store.get(key) : defaultValue;
}

export function GM_setValue(key, value) {
  const prev = store.get(key);
  store.set(key, value);
  const fns = listeners.get(key);
  if (fns) {
    for (const fn of fns) fn(key, prev, value, false);
  }
}

export function GM_addValueChangeListener(key, callback) {
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key).add(callback);
  return `${key}:${listeners.get(key).size}`;
}

export function GM_registerMenuCommand() {
  return 1;
}

export function GM_unregisterMenuCommand() {}

export const GM_xmlhttpRequest = undefined;

export function __resetGmMock() {
  store.clear();
  listeners.clear();
}
