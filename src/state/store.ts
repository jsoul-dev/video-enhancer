import { GM_addValueChangeListener, GM_getValue, GM_setValue } from '$';
import {
  APP_VERSION,
  DEFAULT_EXCLUDED_HOSTS,
  DEFAULT_SETTINGS,
  PLAYER_MODE_OPTIONS,
  QUALITY_OPTIONS,
  SETTLE_MS_MAX,
  SETTLE_MS_MIN,
  STORAGE_KEYS,
} from '@/const';
import type {
  ExportBundle,
  ImportMode,
  ImportResult,
  PlayerMode,
  QualityTarget,
  Settings,
} from '@/typings';
import { normalizeHost, parseHostList } from '@/utils/host';

const VALID_PLAYER_MODES = new Set<PlayerMode>(PLAYER_MODE_OPTIONS.map((o) => o.value));
const VALID_QUALITIES = new Set<QualityTarget>(QUALITY_OPTIONS.map((o) => o.value));

type SettingsListener = (next: Settings, prev: Settings) => void;
const listeners = new Set<SettingsListener>();

function normalizeExcludedHosts(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [...DEFAULT_EXCLUDED_HOSTS];
  const seen = new Set<string>();
  const out: string[] = [];

  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const host = normalizeHost(item);
    if (!host || seen.has(host)) continue;
    seen.add(host);
    out.push(host);
  }

  return out;
}

export function normalizeSettings(raw: unknown): Settings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SETTINGS, excludedHosts: [...DEFAULT_EXCLUDED_HOSTS] };
  }

  const input = raw as Record<string, unknown>;
  const settleRaw = Number(input.settleMs);
  const settleMs = Number.isFinite(settleRaw)
    ? Math.min(SETTLE_MS_MAX, Math.max(SETTLE_MS_MIN, Math.round(settleRaw)))
    : DEFAULT_SETTINGS.settleMs;

  const quality = VALID_QUALITIES.has(input.youtubeEmbedQuality as QualityTarget)
    ? (input.youtubeEmbedQuality as QualityTarget)
    : DEFAULT_SETTINGS.youtubeEmbedQuality;

  const playerMode = VALID_PLAYER_MODES.has(input.playerMode as PlayerMode)
    ? (input.playerMode as PlayerMode)
    : DEFAULT_SETTINGS.playerMode;

  return {
    autoMute: typeof input.autoMute === 'boolean' ? input.autoMute : DEFAULT_SETTINGS.autoMute,
    settleMs,
    youtubeEmbedQuality: quality,
    playerMode,
    excludedHosts:
      input.excludedHosts === undefined
        ? [...DEFAULT_EXCLUDED_HOSTS]
        : normalizeExcludedHosts(input.excludedHosts),
    debug: typeof input.debug === 'boolean' ? input.debug : DEFAULT_SETTINGS.debug,
  };
}

function readStoredSettings(): Settings {
  try {
    if (typeof GM_getValue === 'function') {
      const stored = GM_getValue(STORAGE_KEYS.settings, null);
      if (stored != null) return normalizeSettings(stored);
    }
  } catch {
    // Fall back to defaults when storage is blocked in sandboxed frames.
  }
  return normalizeSettings(null);
}

let currentSettings: Settings = readStoredSettings();

function notifyListeners(next: Settings, prev: Settings): void {
  for (const listener of listeners) {
    try {
      listener(next, prev);
    } catch {}
  }
}

export function getSettings(): Settings {
  return currentSettings;
}

export function updateSettings(patch: Partial<Settings>): Settings {
  const prev = currentSettings;
  const next = normalizeSettings({ ...prev, ...patch });
  currentSettings = next;

  try {
    if (typeof GM_setValue === 'function') {
      GM_setValue(STORAGE_KEYS.settings, next);
    }
  } catch {}

  notifyListeners(next, prev);
  return next;
}

export function addExcludedHosts(rawInput: string): { added: string[]; total: number } {
  const parsed = parseHostList(rawInput);
  if (parsed.length === 0) return { added: [], total: currentSettings.excludedHosts.length };

  const existing = new Set(currentSettings.excludedHosts);
  const added: string[] = [];
  for (const host of parsed) {
    if (existing.has(host)) continue;
    existing.add(host);
    added.push(host);
  }

  if (added.length > 0) {
    updateSettings({ excludedHosts: Array.from(existing) });
  }

  return { added, total: currentSettings.excludedHosts.length };
}

export function removeExcludedHost(host: string): boolean {
  const target = normalizeHost(host) ?? host.toLowerCase();
  const next = currentSettings.excludedHosts.filter((h) => h !== target);
  if (next.length === currentSettings.excludedHosts.length) return false;
  updateSettings({ excludedHosts: next });
  return true;
}

export function toggleHostExcluded(hostname: string): boolean {
  const host = normalizeHost(hostname);
  if (!host) return false;

  const exists = currentSettings.excludedHosts.includes(host);
  if (exists) {
    removeExcludedHost(host);
    return false;
  }

  addExcludedHosts(host);
  return true;
}

export function resetExcludedHosts(): void {
  updateSettings({ excludedHosts: [...DEFAULT_EXCLUDED_HOSTS] });
}

export function exportConfigBundle(): ExportBundle {
  return {
    schema: 'video-enhancer-config',
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    settings: {
      ...currentSettings,
      excludedHosts: [...currentSettings.excludedHosts],
    },
  };
}

export function exportHostsText(): string {
  return currentSettings.excludedHosts.join('\n');
}

export function importConfigText(rawText: string, mode: ImportMode): ImportResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      ok: false,
      message: 'Paste JSON or a list of hostnames first.',
      addedHosts: 0,
      totalHosts: currentSettings.excludedHosts.length,
      settingsUpdated: false,
    };
  }

  const beforeSet = new Set(currentSettings.excludedHosts);

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return {
        ok: false,
        message: 'Invalid JSON syntax. Check brackets and quotes.',
        addedHosts: 0,
        totalHosts: currentSettings.excludedHosts.length,
        settingsUpdated: false,
      };
    }

    if (Array.isArray(parsed)) {
      const hosts = normalizeExcludedHosts(parsed);
      if (hosts.length === 0) {
        return {
          ok: false,
          message: 'JSON array contained no valid hostnames.',
          addedHosts: 0,
          totalHosts: currentSettings.excludedHosts.length,
          settingsUpdated: false,
        };
      }
      const nextHosts =
        mode === 'replace'
          ? hosts
          : Array.from(new Set([...currentSettings.excludedHosts, ...hosts]));
      const addedHosts = nextHosts.filter((h) => !beforeSet.has(h)).length;
      updateSettings({ excludedHosts: nextHosts });
      return {
        ok: true,
        message:
          mode === 'replace'
            ? `Replaced excluded hosts with ${nextHosts.length} host${nextHosts.length === 1 ? '' : 's'}.`
            : `Imported ${addedHosts} new host${addedHosts === 1 ? '' : 's'} (${nextHosts.length} total).`,
        addedHosts,
        totalHosts: nextHosts.length,
        settingsUpdated: false,
      };
    }

    if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      const rawSettings =
        obj.settings && typeof obj.settings === 'object'
          ? (obj.settings as Record<string, unknown>)
          : obj;

      const hasSettingsFields =
        'autoMute' in rawSettings ||
        'settleMs' in rawSettings ||
        'youtubeEmbedQuality' in rawSettings ||
        'playerMode' in rawSettings ||
        'excludedHosts' in rawSettings;

      if (!hasSettingsFields) {
        return {
          ok: false,
          message: 'JSON object does not contain Video Enhancer settings or excludedHosts.',
          addedHosts: 0,
          totalHosts: currentSettings.excludedHosts.length,
          settingsUpdated: false,
        };
      }

      const incoming = normalizeSettings(rawSettings);
      const nextHosts =
        mode === 'replace'
          ? incoming.excludedHosts
          : Array.from(new Set([...currentSettings.excludedHosts, ...incoming.excludedHosts]));
      const addedHosts = nextHosts.filter((h) => !beforeSet.has(h)).length;

      updateSettings({
        ...incoming,
        excludedHosts: nextHosts,
      });

      return {
        ok: true,
        message:
          mode === 'replace'
            ? `Imported settings and replaced list with ${nextHosts.length} host${nextHosts.length === 1 ? '' : 's'}.`
            : `Imported settings and merged ${addedHosts} new host${addedHosts === 1 ? '' : 's'} (${nextHosts.length} total).`,
        addedHosts,
        totalHosts: nextHosts.length,
        settingsUpdated: true,
      };
    }
  }

  const hosts = parseHostList(trimmed);
  if (hosts.length === 0) {
    return {
      ok: false,
      message: 'No valid hostnames or URLs found.',
      addedHosts: 0,
      totalHosts: currentSettings.excludedHosts.length,
      settingsUpdated: false,
    };
  }

  const nextHosts =
    mode === 'replace' ? hosts : Array.from(new Set([...currentSettings.excludedHosts, ...hosts]));
  const addedHosts = nextHosts.filter((h) => !beforeSet.has(h)).length;
  updateSettings({ excludedHosts: nextHosts });

  return {
    ok: true,
    message:
      mode === 'replace'
        ? `Replaced excluded hosts with ${nextHosts.length} host${nextHosts.length === 1 ? '' : 's'}.`
        : `Merged ${addedHosts} new host${addedHosts === 1 ? '' : 's'} (${nextHosts.length} total).`,
    addedHosts,
    totalHosts: nextHosts.length,
    settingsUpdated: false,
  };
}

export function subscribeSettings(listener: SettingsListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function initCrossTabSync(): void {
  if (typeof GM_addValueChangeListener !== 'function') return;
  try {
    GM_addValueChangeListener(STORAGE_KEYS.settings, (_key, _oldVal, newVal, remote) => {
      if (!remote) return;
      const prev = currentSettings;
      const next = normalizeSettings(newVal);
      currentSettings = next;
      notifyListeners(next, prev);
    });
  } catch {}
}
